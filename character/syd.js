import {lib,game,ui,get,_status} from "noname";
import {snapshot,seal,rewind,equal} from "./sydHistory.js";
import {fx} from "./sydFx.js";
import {chooseDestination,destinations,isPaired} from "./pairedTargets.js";

export const titles={shuoye_sp_diyabolo:"BOSS"};
export const intros={shuoye_sp_diyabolo:"帝王是我迪亚波罗哒！"};
export const translates={
    shuoye_sp_diyabolo:"SP迪亚波罗",shuoye_sp_diyabolo_prefix:"SP",
    syd_twin:"双重人格",syd_twin_info:`隐匿技，你于回合外登场时获得${get.poptip("syd_king")}，于回合内登场时获得${get.poptip("syd_epit")}。脱离濒死或击杀一名角色后获得剩余技能以及${get.poptip("syd_time")}。`,
    syd_record:"墓志铭",syd_record_bg:"铭",
    syd_epit:"墓志铭",syd_epit_info:"持恒技，你秘密记录当回合角色使用的牌及顺序，造成的效果（至多15条）。其回合结束后清除记录。记录被清除时，可令其对你指定的合法目标依次无任何限制使用一张记录过的牌或造成一个记录过的效果",
    syd_king:"绯红之王",syd_king_info:"每回合限一次，你造成/受到伤害或弃置/获得牌时可令其-/+1。",
    syd_time:"时间删除",syd_time_info:"瞬发技，持恒技，每轮限一次，你依次取消并清除墓志铭的所有记录效果，期间所有角色免疫伤害。然后你可无任何限制使用一张牌。",
    syd_eye:"以血蒙眼",syd_eye_info:"锁定技，你受到1点伤害后，下一次使用伤害牌不可响应（可叠加）。",
    syd_boss:"帝王",syd_boss_info:"主公技，所有角色摸牌阶段可多摸一张牌，然后你观看其手牌，并令其本回合需对你指定的合法目标使用指定牌，否则其于出牌阶段结束时失去一点体力。",
    "#shuoye_sp_diyabolo:die":"你不要过来啊！！",
    "#ext:朔夜/audio/die/shuoye_sp_diyabolo1:die":"你不要过来啊！！",
};
const lines={
    twin:["嘟噜噜噜……","托比欧：Boss？","这是一次考验。","我将它理解为要我战胜过去的考验。","人的成长，就是战胜自己不成熟的过去。"],
    king:["绯红之王！","你就站在那吧，你很快就要死了。"],
    epit:["墓志铭！","我都看得见！","我都看得见！","这就是我的绯红之王·墓志铭！"],
    eye:["接招吧！","给你最后一击！","你跑不掉！"],
    time:["绯红之王！","你看到的是未来的自己。","时间跳跃吧！","这就是我绯红之王的能力！"],
    boss:["我迪亚波罗是帝王！"]
};
for(const [k,v] of Object.entries(lines)) v.forEach((line,i)=>{
    translates["#ext:朔夜/audio/skill/syd_"+k+(i+1)]=line;
    translates["#syd_"+k+(i+1)]=line;
});

// 客机重连时 init 会重设隐匿。引擎按快照移除 unseen，却保留了绘制血条用的 *_show。
// 双将共用血条，逐张按亮将状态清理。不要再调用 showCharacter 或重算主机同步的体力。
if (lib.hooks?.checkUpdate && !lib.hooks.checkUpdate.some(fn => fn.name === "shuoyeSydReveal")) {
    lib.hooks.checkUpdate.push(function shuoyeSydReveal(p) {
        if (!game.online || _status.video) return;
        if (p.name1 !== "shuoye_sp_diyabolo" && p.name2 !== "shuoye_sp_diyabolo") return;
        if (p.classList.contains("unseen_show") && !p.isUnseen(0)) {
            p.classList.remove("unseen_show");
            if (p.name === "unknown") p.name = p.name1;
        }
        if (p.name2 && p.classList.contains("unseen2_show") && !p.isUnseen(1)) {
            p.classList.remove("unseen2_show");
        }
    });
}

const silent={forced:true,popup:false};
const RECORD_LIMIT=15;
const eyeTargets=new WeakMap();
const books=new WeakMap(), orders=new WeakMap(), pending=new WeakMap();
function syncRound(p){
    game.broadcastAll((actor,round)=>{actor.storage.syd_time_roundcount=round},p,game.roundNumber);
    p.syncStorage('syd_time_roundcount');
}
let paused=0;
function book(p){
    if(!books.has(p)) books.set(p,[]);
    return books.get(p);
}
const random=(a,b)=>Math.random()<.5?a:b;
// Use the native mark locally without broadcasting or recording private data.
let journalView;
function journalLines(actor){
    return journalView?.actor===actor&&journalView.owner===game.me?journalView.lines:[];
}
function hideJournal(){
    if(!journalView) return;
    const {actor,timer}=journalView;
    clearInterval(timer);
    journalView=null;
    actor.marks.syd_record?.remove();
    delete actor.marks.syd_record;
    ui.updatem(actor);
}
lib.onover.push(hideJournal);
lib.sydJournal=function(owner,actor,lines){
    if(game.me!==owner) return;
    if(!actor||!lines.length){hideJournal();return}
    if(journalView?.actor!==actor||journalView.owner!==owner){
        hideJournal();
        const timer=setInterval(()=>{if(game.me!==owner||!actor.isConnected) hideJournal()},300);
        journalView={actor,owner,timer,lines};
    }
    journalView.lines=lines;
    actor.marks.syd_record??=actor.mark("syd_record",lib.skill.syd_record.intro);
    actor.updateMark("syd_record");
};
function refreshJournal(p){
    const rows=(books.get(p)||[]).slice(-RECORD_LIMIT), actor=rows[0]?.actor;
    if(game.me!==p&&!p.isOnline2?.()) return;
    const lines=rows.map(row=>{
        const name=recordTitle(row);
        const targets=(row.root.targets||[]).map(t=>get.translation(t)).join("、");
        let text=(row.skill?"技能":"用牌")+"【"+name+"】"+(targets?" → "+targets:"");
        if(row.before.after){
            const changes=[];
            for(const [target,s] of row.before.players){
                const delta=row.before.after.players.get(target)?.state.hp-s.state.hp;
                if(delta) changes.push(get.translation(target)+"体力"+(delta>0?"+":"")+delta);
            }
            if(changes.length) text+="（"+changes.join("，")+"）";
        }
        return text;
    });
    if(game.me===p) lib.sydJournal(p,actor,lines);
    else p.send((owner,target,items)=>lib.sydJournal(owner,target,items),p,actor||null,lines);
}
function targetsFor(p,c,skill,normal=false,backup){
    const info=backup||(skill?lib.skill[skill]:get.info(c));
    if(!info||(!skill&&!lib.filter.cardEnabled(c,p))) return null;
    if(info.notarget||skill&&!info.filterTarget&&!info.selectTarget) return {fixed:true,list:[]};
    const select=typeof info.selectTarget==="function"?info.selectTarget(c,p):info.selectTarget;
    const range=get.select(select).slice();
    if(!skill) game.checkMod(c,p,range,"selectTarget",p);
    const paired=!skill&&isPaired(c);
    const eligible=t=>skill?
        (typeof info.filterTarget==="function"?info.filterTarget(c,p,t):!!info.filterTarget):
        p.canUse(c,t,normal,normal)&&(!paired||destinations(c,p,t).length>0);
    const list=info.deadTarget?game.filterPlayer2(eligible):game.filterPlayer(eligible);
    if(range[1]===-1) return list.length?{fixed:true,list}:null;
    if(list.length<range[0]) return null;
    return {list,range:paired?[1,1]:range,deadTarget:!!info.deadTarget,paired};
}
async function designate(p,actor,c,skill,normal=false,row){
    let opts;
    try{
        opts=targetsFor(actor,c,skill,normal,row?.backup);
    }catch(error){
        // Some extension filters depend on the original choice dialog.
        console.error("[朔夜] 无法重新计算目标",skill||c?.name,error);
        return null;
    }
    if(!opts) return null;
    if(opts.fixed) return opts.list;
    const choice=p.chooseTarget("为"+get.translation(actor)+"指定【"+(row?.title||get.translation(skill||get.name(c,actor)))+"】的目标",opts.range,true,
        function(card,player,target){
            const list=this?.sydAllowed??_status.event?.sydAllowed??_status.event?.getParent?.("chooseTarget",true,true)?.sydAllowed;
            return Array.isArray(list)&&list.includes(target);
        })
        .set("sydAllowed",opts.list);
    // 指定的是牌时没有 skill，阵亡角色的可选状态必须来自本张牌的定义。
    if(opts.deadTarget) choice.set("deadTarget",true);
    const res=await choice.forResult();
    const picked=res.targets;
    if(!res.bool||!Array.isArray(picked)||picked.length<opts.range[0]||
        picked.length>opts.range[1]||new Set(picked).size!==picked.length||
        picked.some(target=>!opts.list.includes(target))) return null;
    if(opts.paired){
        const next=await chooseDestination(p,c,actor,picked[0]);
        return next?[picked[0],next]:null;
    }
    return picked;
}
// Ordering discard and chained skill cleanup are appended during card resolution.
function afterResolution(root,name,body){
    const task=game.createEvent(name,false);
    _status.event.next.remove(task);
    root.after.push(task);
    task.setContent(async function(){
        if(root.after.some(e=>!["sydSeal","sydQueued"].includes(e.name))){
            afterResolution(root,name,body);
            return;
        }
        await body();
    });
}
// chooseButton creates a new skill object each time, reusing the same id.
function activeSource(id){
    if(typeof id!=="string") return;
    const info=lib.skill[id];
    if(!info) return;
    const source=info.sourceSkill||(id.endsWith("_backup")?id.slice(0,-7):null);
    if(source&&lib.skill[source]?.enable) return source;
    // Explicit useSkill events may be launched by another skill with no enable field.
    if(info.enable||info.content) return id;
}
function recordTitle(row){
    return row.title||get.translation(row.skill||row.card);
}
function capture(p,e){
    const row={order:orders.has(p)?{...orders.get(p)}:null,actor:e.player,root:e,materials:[...(e.cards||[])],before:snapshot()};
    if(e.name==="useCard"){
        const c=e.card;
        row.card={name:c.name,nature:c.nature,suit:get.suit(c),number:get.number(c),isCard:c.isCard,storage:{...c.storage}};
        row.viewAs=e.skill;
        if(e.skill?.endsWith("_backup")) row.cardBackup=lib.skill[e.skill];
    }else{
        row.skill=e.skill;
        const source=activeSource(e.skill);
        if(source&&(source!==e.skill||e.skill.endsWith("_backup"))){
            // Host-local only. Keep the selected filter, effect and cost off the wire.
            row.backup=lib.skill[e.skill];
            row.title=get.translation(source);
            if(["sbxingshang","sbfangzhu"].includes(source)){
                row.effect=row.backup.effect;
                if(typeof row.effect?.prompt==="function") row.title+=" · "+row.effect.prompt();
            }
        }
    }
    const rows=book(p);
    // A pending action must not evict a valid record until it seals.
    rows.push(row);
    refreshJournal(p);
    afterResolution(e,"sydSeal",async function(){
        if(book(p).includes(row)&&!row.before.after){
            row.blocked=e.directHit?.slice?.()||[];
            seal(row.before);
            // 只记录真正产生结算变化的牌/技能。单纯打开技能、播放音效或
            // 没有改变任何牌、角色状态的技能，不应进入墓志铭记录。
            if(!recordChanged(row.before,row.before.after)){
                const list=book(p),index=list.indexOf(row);
                if(index!==-1) list.splice(index,1);
            }else if(book(p).length>RECORD_LIMIT) book(p).shift();
            refreshJournal(p);
        }
    });
}
function recordChanged(before,after){
    if(!after) return false;
    if(before.history.length!==after.history.length) return true;
    for(let i=0;i<before.history.length;i++){
        if(before.history[i][1]!==after.history[i][1]) return true;
    }
    if(before.players.size!==after.players.size||before.zones.size!==after.zones.size) return true;
    for(const [p,a] of before.players){
        const b=after.players.get(p);
        if(!b||!equal(a.state,b.state)||a.dead!==b.dead||a.linked!==b.linked||a.turned!==b.turned) return true;
        if(a.equips.length!==b.equips.length||a.judges.length!==b.judges.length) return true;
    }
    for(const [card,a] of before.zones){
        const b=after.zones.get(card);
        if(!b||b.owner!==a.owner||b.key!==a.key||b.i!==a.i||JSON.stringify(b.tags)!==JSON.stringify(a.tags)) return true;
    }
    return false;
}
async function repeat(p,row,time){
    const {actor:a,card:c,skill,materials}=row;
    if(!a.isIn()) return;
    if(skill&&!row.backup&&!lib.skill[skill]?.content){
        game.log(a,"原技能已不可用，跳过此条记录");return;
    }
    // 狂宴的目标由技能内容在体力/手牌调整后询问。它没有标准的
    // filterTarget/selectTarget，不能在这里预先按“目标技能”筛选，否则
    // 时间删除回放时会把自带选目标流程吞掉。
    const ownTargetSelection=skill==="shuoyekuangyan";
    const targets=ownTargetSelection
        ? (await p.chooseTarget("为"+get.translation(a)+"指定【狂宴】的目标",true)
            .set("ai",target=>get.effect(target,{name:"losehp"},_status.event.player,_status.event.player))
            .forResult()).targets
        : await designate(p,a,c||materials[0],skill,false,row);
    if(!targets||ownTargetSelection&&(targets.length!==1||!targets[0]?.isIn())){game.log(a,"没有合法目标，跳过此条记录");return}
    if(time){
        // A redirected draw can leave the next recorded card in the deck.
        const missing=materials.filter(m=>get.owner(m)!==a);
        if(missing.length&&missing.every(m=>m.parentNode===ui.cardPile)){
            a.directgain(missing.slice());
            game.updateRoundNumber();
        }
    }
    // useCard resolves physical materials through its own lose_map, including
    // cards redirected to another zone by an earlier mandatory replay.
    if(time&&materials.some(m=>!get.owner(m)&&!m.parentNode||!c&&get.owner(m)!==a)){
        game.log(a,"原实体牌已销毁或无法支付技能代价，跳过此条记录");
        return;
    }
    if(c){
        const play=async()=>{
            const use=a.useCard({card:{...c},cards:time?materials.slice():[],targets,addCount:false,skill:time&&lib.skill[row.viewAs]?row.viewAs:undefined});
            if(row.blocked?.length) use.directHit=row.blocked.slice();
            return await use;
        };
        if(time&&row.cardBackup) return await withBackup(row.viewAs,row.cardBackup,play);
        return await play();
    }
    // Normal Epitaph repeats the selected effect without a second payment.
    if(!time&&typeof row.effect?.content==="function"){
        return await row.effect.content(a,...targets);
    }
    if(!row.backup) return await replaySkill(a,skill,materials,targets,time);
    // Native backup content reads its own id at execution time.
    return await withBackup(skill,row.backup,()=>replaySkill(a,skill,materials,targets,time));
}
async function withBackup(skill,backup,run){
    const current=lib.skill[skill];
    lib.skill[skill]=backup;
    try{return await run()}
    finally{
        if(lib.skill[skill]===backup){
            if(current) lib.skill[skill]=current;
            else delete lib.skill[skill];
        }
    }
}
async function replaySkill(a,skill,materials,targets,time){
    if(time) return await a.useSkill(skill,materials.slice(),targets);
    const info=lib.skill[skill];
    if(!info?.content) return;
    async function stage(name,content){
        const e=game.createEvent(skill+name);
        Object.assign(e,{player:a,skill,cards:materials.slice(),targets});
        e.setContent(content);
        await e;
    }
    if(info.contentBefore) await stage("ContentBefore",info.contentBefore);
    for(const t of info.multitarget||!targets.length?[targets[0]]:targets){
        const evt=game.createEvent(skill);
        Object.assign(evt,{player:a,skill,cards:materials.slice(),targets,target:t,num:Math.max(0,targets.indexOf(t)),multitarget:info.multitarget});
        evt.setContent(info.content);
        await evt;
    }
    if(info.contentAfter) await stage("ContentAfter",info.contentAfter);
}
async function clearTurn(p){
    const rows=book(p).splice(0);
    refreshJournal(p);
    if(!rows.length) return;
    fx("epit"+(1+Math.floor(Math.random()*3)));
    const labels=rows.map((r,i)=>(i+1)+" · "+recordTitle(r));
    // dialogcontrol 点击整行即提交，不依赖全局自动确认设置。
    const res=await p.chooseControl({
        prompt:"墓志铭：选择一条记录复现",
        controls:[...labels,"取消"],
        dialogcontrol:true,
    }).forResult();
    const selected=rows[labels.indexOf(res.control)];
    if(!selected) return;
    paused++;
    try{fx("epit4");await repeat(p,selected,false)}
    finally{paused--}
}
function available(p){
    return p.isIn()&&p.hasSkill("syd_time")&&!paused&&!pending.has(p)&&p.storage.syd_time_roundcount!==game.roundNumber;
}
// The engine's syncStorage writes replay data only. Never serialize event closures.
function wireValue(x,seen=new Set()){
    if(x==null||["string","number","boolean"].includes(typeof x)) return true;
    if(typeof x!=="object"||seen.has(x)) return false;
    if(["card","player"].includes(get.itemtype(x))) return true;
    if(!Array.isArray(x)&&Object.getPrototypeOf(x)!==Object.prototype) return false;
    seen.add(x);
    const ok=Object.values(x).every(v=>wireValue(v,seen));
    seen.delete(x);
    return ok;
}
function syncRewind(dirty){
    for(const [pl,keys] of dirty){
        const state={},values={},removed=[];
        for(const key of ["skills","additionalSkills","awakenedSkills","disabledSkills","tempSkills"]){
            if(wireValue(pl[key])) state[key]=pl[key];
        }
        for(const key of keys){
            const v=pl.storage[key];
            if(v===undefined) removed.push(key);
            else if(wireValue(v)) values[key]=v;
        }
        game.broadcast((actor,fields,updates,deleted)=>{
            Object.assign(actor,fields);
            Object.assign(actor.storage,updates);
            for(const key of deleted) delete actor.storage[key];
            actor.updateMarks();
        },pl,state,values,removed);
        if(pl.isOnline2?.()&&wireValue(pl.getStat())){
            pl.send((actor,stat)=>{if(game.me===actor) actor.stat[actor.stat.length-1]=stat},pl,pl.getStat());
        }
    }
}
async function erase(p){
    pending.delete(p);
    if(!available(p)) return;
    const rows=book(p).splice(0).slice(-RECORD_LIMIT);
    refreshJournal(p);
    paused++;
    // 免伤随本次结算注册，不依赖任何角色的技能或 storage。
    const preventDamage=damage=>damage.cancel();
    try{
        game.broadcastAll(()=>game.addGlobalSkill("syd_guard"));
        // notrigger 伤害跳过 damageBefore，但仍经过引擎的 checkDamage1。
        lib.hooks.checkDamage1.push(preventDamage);
        fx("enter",p);
        await game.delay(1.1);
        const dirty=_status.connectMode?new Map():null;
        for(const row of rows.slice().reverse()){
            if(!row.before.after) row.blocked=row.root.directHit?.slice?.()||[];
            rewind(row.before,p,dirty);
        }
        if(_status.dying?.some(pl=>pl.hp>0)){
            _status.dying=_status.dying.filter(pl=>pl.hp<=0);
            game.broadcast(list=>{_status.dying=list},_status.dying);
        }
        if(rows.length){
            if(rows[0].order) orders.set(p,rows[0].order);
            else orders.delete(p);
        }
        if(dirty) syncRewind(dirty);
        syncRound(p);
        if(rows.length) fx("time2");
        for(const row of rows) await repeat(p,row,true);
    }finally{
        const hooks=lib.hooks.checkDamage1;
        const index=hooks.indexOf(preventDamage);
        if(index!==-1) hooks.splice(index,1);
        paused--;
        game.broadcastAll(()=>game.removeGlobalSkill("syd_guard"));
        fx("exit",p);
    }
    if(!p.isIn()) return;
    const cards=p.getCards("h").filter(c=>{
        try{return !!targetsFor(p,c)}
        catch(error){console.error("[朔夜] 时删手牌目标检查失败",c.name,error);return false}
    });
    if(!cards.length) return;
    const res=await p.chooseToUse("时间删除：可使用一张手牌")
        .set("sydHand",cards)
        .set("addCount",false)
        .set("filterTarget",function(card,player,target){
            const info=get.info(card);
            if(info.singleCard&&info.filterAddedTarget&&ui.selected.targets.length)
                return info.filterAddedTarget(card,player,target,ui.selected.targets[0]);
            return lib.filter.targetEnabled(card,player,target);
        })
        .set("filterCard",function(card,player,event){
            // 八卦阵等在 arrangeTrigger 中用虚拟牌探测父事件的选牌条件。
            const hand=event?.sydHand??this?.sydHand??_status.event?.sydHand??
                _status.event?.getParent?.("chooseToUse",true,true)?.sydHand;
            return Array.isArray(hand)&&hand.includes(card);
        })
        .forResult();
    if(res.bool){
        fx(random("time3","time4"));
    }
}
// Host-only. Stop the recorded branch before replaying it, never the enclosing phase.
function interruptRecord(p,current){
    const roots=new Set(book(p).filter(r=>!r.before.after).map(r=>r.root));
    const path=[];
    for(let e=current;e&&e.name!=="phase";e=e.parent){
        path.push(e);
        if(!roots.has(e)) continue;
        for(const step of path){
            if(step.name==="dying"&&step.player?.hp<=0) continue;
            step.finish();
        }
        break;
    }
}
function queue(p){
    if(game.online||!available(p)) return;
    const e=_status.event;
    const current=e?.name==="shj_shunfa_exec"?e.parent:e;
    if(!current?.after||current.name==="phase"||current.name==="phaseUse"||
       current.name==="dying"||current.name==="_save"||current.finished||
       (e===current&&!current.parent&&!["useCard","useSkill","damage","draw","loseHp"].includes(current.name))){
        interruptRecord(p,current);
        return erase(p);
    }
    const task=game.createEvent("sydQueued",false);
    e.next.remove(task);
    pending.set(p,task);
    current.after.unshift(task);
    task.setContent(async function(){
        if(pending.get(p)!==task) return;
        pending.delete(p);
        if(!available(p)) return;
        interruptRecord(p,current.parent);
        await erase(p);
    });
}
export const skills={
    syd_record:{
        charlotte:true,marktext:"铭",
        intro:{
            name:"墓志铭",
            markcount(storage,actor){return journalLines(actor).length},
            content(storage,actor){
                return journalLines(actor).map((line,i)=>(i+1)+". "+line).join("<br>");
            }
        }
    },
    syd_twin:{
        nobracket:true,
        ...silent,hiddenSkill:true,derivation:["syd_epit","syd_king","syd_time"],
        trigger:{player:["showCharacterAfter","dyingAfter"],source:"dieAfter"},
        filter(e,p){
            if(e.name==="showCharacter") return e.toShow?.includes("shuoye_sp_diyabolo")!==false;
            if(p.storage.syd_awake) return false;
            if(e.name==="die") return e.source===p&&e.player!==p&&p.isAlive();
            return e.name==="dying"&&e.player===p&&p.hp>0;
        },
        async content(event,trigger,p){
            if(trigger.name==="showCharacter"){
                // 非主公亮将时引擎跳过主公技，但本人查看技能时仍会列出 hiddenSkills。
                if(!p.isZhu2()){
                    game.broadcastAll(actor=>actor.hiddenSkills.remove("syd_boss"),p);
                }
                const own=p===_status.currentPhase;
                fx(own?"twin2":"twin1");
                await p.addSkill(own?"syd_epit":"syd_king");
            }else if(!p.storage.syd_awake){
                game.broadcastAll(actor=>{actor.storage.syd_awake=true},p);
                p.syncStorage('syd_awake');
                p.changeSkin({characterName:"shuoye_sp_diyabolo"},"shuoye_sp_diyabolo_boss");
                fx("awake");
                await p.addSkills(["syd_epit","syd_king","syd_time"].filter(s=>!p.hasSkill(s)));
            }
        }
    },
    syd_epit:{
        nobracket:true,
        ...silent,persevereSkill:true,firstDo:true,priority:1000,
        trigger:{global:["phaseBeforeStart","phaseAfter","useCardBefore","useSkillBefore"]},
        filter(e,p){
            if(paused||game.online) return false;
            if(e.name==="phase") return true;
            if(e.player!==_status.currentPhase||e.name==="useSkill"&&!activeSource(e.skill)) return false;
            return !book(p).some(r=>!r.before.after&&e.getParent(x=>x===r.root)===r.root);
        },
        async content(event,trigger,p){
            if(event.triggername==="phaseBeforeStart"){books.set(p,[]);refreshJournal(p);fx("epit"+(1+Math.floor(Math.random()*3)),p)}
            else if(event.triggername==="phaseAfter") await clearTurn(p);
            else capture(p,trigger);
        },
        onremove(p){books.delete(p);refreshJournal(p)}
    },
    syd_time:{
        nobracket:true,
        shjShunfa:true,persevereSkill:true,round:1,clickableFilter:available,doAction:queue,
        group:"syd_rescue"
    },
    syd_guard:{
        ...silent,charlotte:true,firstDo:true,priority:10000,forceDie:true,
        trigger:{player:"damageBefore"},
        async content(event,trigger){trigger.cancel()}
    },
    syd_rescue:{
        ...silent,charlotte:true,firstDo:true,priority:10000,trigger:{global:"dyingBefore"},
        filter(e,p){return e.player.hp<=0&&(pending.has(p)||e.player===p&&available(p))},
        async content(event,trigger,p){
            if(!pending.has(p)){
                if(trigger.player!==p||!(await p.chooseBool("濒死前发动【时间删除】？").forResult()).bool) return;
            }
            pending.delete(p);
            if(!available(p)) return;
            interruptRecord(p,trigger.parent);
            await erase(p);
            if(trigger.player.hp>0) trigger.cancel();
        }
    },

    syd_eye:{
        nobracket:true,
        ...silent,locked:true,marktext:"血",intro:{content:"下 # 张伤害牌不可响应"},
        trigger:{player:["damageEnd","useCard1","useCardToTargeted"]},
        filter(e,p){
            if(e.name==="useCardToTargeted"){
                const seen=eyeTargets.get(e.getParent());
                return !!seen&&!!e.target&&!seen.has(e.target)&&!e.excluded?.includes(e.target);
            }
            return e.name==="damage"?e.num>0:p.countMark("syd_eye")>0&&get.tag(e.card,"damage")>0;
        },
        async content(event,trigger,p){
            if(trigger.name==="damage"){
                p.addMark("syd_eye",trigger.num);
                fx("eye3");
            }else if(trigger.name==="useCardToTargeted"){
                eyeTargets.get(trigger.getParent()).add(trigger.target);
                fx("eyeTarget",trigger.target);
            }else{
                p.removeMark("syd_eye",1);
                trigger.directHit.addArray(game.players);
                eyeTargets.set(trigger,new Set());
                fx(random("eye1","eye2"));
            }
        }
    },
    syd_king:{
        nobracket:true,
        ...silent,trigger:{global:"damageBegin1",player:["drawBegin","gainBefore","loseBefore"]},
        filter(e,p){
            if(p.hasSkill("syd_spent")||e.sydExtra) return false;
            if(e.name==="damage") return e.num>0&&(e.source===p||e.player===p);
            if(e.name==="gain") return e.cards?.length&&e.getParent().name!=="draw";
            if(e.name==="lose") return e.type==="discard"&&e.cards?.length;
            return e.num>0;
        },
        async content(event,trigger,p){
            const e=trigger,k=e.name,options=["-1","+1","cancel2"];
            const pool=k==="lose"?p.getCards("he",c=>!e.cards.includes(c)&&lib.filter.cardDiscardable(c,p,"syd_king")):[];
            if(k==="lose"&&!pool.length) options.remove("+1");
            const label={lose:"弃置",gain:"获得",damage:"伤害",draw:"摸牌"}[k];
            const r=await p.chooseControl(options).set("prompt","绯红之王："+label+"数量").set("sydPreference",k==="lose"?"-1":k==="damage"&&(e.player===p||get.attitude(p,e.player)>0)?"-1":"+1").set("ai",()=>_status.event.sydPreference).forResult();
            if(!["-1","+1"].includes(r.control)) return;
            p.addTempSkill("syd_spent","phaseAfter");
            fx(random("king1","king2"),p);
            if(k==="damage"||k==="draw"){
                e.num+=Number(r.control);
                if(!e.num) e.cancel();
            }else if(r.control==="-1"){
                if(e.cards.length===1){e.cancel();return}
                const pick=await p.chooseButton(["选择不再"+label+"的牌",e.cards],true).forResult();
                if(pick.bool) e.cards.remove(pick.links[0]);
            }else if(k==="gain") await p.draw().set("sydExtra",true);
            else{
                const pick=await p.chooseButton(["额外弃置一张牌",pool],true).forResult();
                if(pick.bool) e.cards.push(pick.links[0]);
            }
        }
    },
    syd_spent:{charlotte:true},
    syd_boss:{
        ...silent,zhuSkill:true,trigger:{global:"phaseDrawBegin2"},group:"syd_check",
        filter(e,p){return p.isZhu2()&&p.hasZhuSkill("syd_boss")&&!e.numFixed},
        async content(event,trigger,p){
            const a=trigger.player;
            if(!(await a.chooseBool("帝王：是否多摸一张牌？"+(a===p?"":"须按主公指定用牌，否则失去1点体力")).forResult()).bool) return;
            fx("boss1",a);
            trigger.num++;
            if(a===p) return;
            const next=game.createEvent("sydOrder",false);
            event.next.remove(next);
            trigger.after.push(next);
            next.setContent(async function(){
                if(!a.isIn()||!p.isIn()||!a.countCards("h")) return;
                const hand=a.getCards("h"),valid=hand.filter(c=>targetsFor(a,c,null,true));
                if(!valid.length){await p.viewCards("帝王",hand);return}
                const pick=await p.chooseButton(["帝王：指定一张牌",hand],true)
                    .set("sydValid",valid).set("filterButton",function(b){
                        const list=this?.sydValid??_status.event?.sydValid??
                            _status.event?.getParent?.("chooseButton",true,true)?.sydValid;
                        return Array.isArray(list)&&list.includes(b.link);
                    }).forResult();
                if(!pick.bool) return;
                const card=pick.links[0],targets=await designate(p,a,card,null,true);
                if(!targets) return;
                const point=isPaired(card)?targets[1]:null;
                const main=targetsFor(a,card,null,true)?.fixed?[]:point?[targets[0]]:targets;
                orders.set(p,{actor:a,card,name:get.name(card,a),targets:main,point,done:false});
                await a.chooseControl("确定").set("prompt","帝王：使用"+get.translation(card)+
                    (main.length?"，目标为"+get.translation(main):"")+(point?"，指向"+get.translation(point):""));
            });
        }
    },
    syd_check:{
        ...silent,charlotte:true,trigger:{global:["useCard1","phaseUseEnd","phaseEnd","phaseAfter"]},
        filter(e,p){return orders.get(p)?.actor===e.player},
        async content(event,trigger,p){
            const o=orders.get(p);
            if(trigger.name==="useCard"){
                if(!lib.skill[trigger.skill]?.viewAs&&trigger.cards?.length===1&&trigger.cards[0]===o.card&&trigger.card.name===o.name&&
                    o.targets.every(t=>trigger.targets.includes(t))&&(!o.point||trigger.addedTarget===o.point)) o.done=true;
                return;
            }
            orders.delete(p);
            if(!o.done&&o.actor.isIn()) await o.actor.loseHp();
        }
    }
};
for(const [id,arr] of Object.entries(lines)) skills["syd_"+id].audio="ext:朔夜/audio/skill:"+arr.length;
