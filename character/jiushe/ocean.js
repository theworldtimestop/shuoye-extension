import { game, lib, get, ui, _status } from "noname";
import { convertCost, cost, damageAmount, hitScore, life, preferCard, side } from "./strategy.js";
import { keepTriggerLocal, clearPublic, fx, localChoice, put, saved, inPlay, choose, option, pid, artificial, all, inpile, fromLink, hasRealTarget, parent } from "./common.js";

const waters=p=>p.getExpansions("syjs_dream");
const bright=p=>waters(p).filter(c=>saved(p,"syjs_faceup").includes(c.cardid));
const drops=t=>t.getExpansions("syjs_drop");
const locked=(p,t)=>saved(t,"syjs_bound").includes(pid(p));
const owners=()=>all().filter(p=>p.hasSkill("syjs_dream"));
function protectMax(p) {
    const n=bright(p).length;
    if(p.maxHp<n){p.maxHp=n;p.update();}
}
async function water(p,n){
    // 开局和浩露倾天补水都从牌堆顶取，保留同名实体牌。
    const cs=get.cards(n);
    if(!cs.length)return;
    const add=p.addToExpansion(cs,"draw");
    add.gaintag.add("syjs_dream");await add;
    p.markSkill("syjs_dream");
    game.updateRoundNumber();
}
async function tears(p,t,cs){
    if(!inPlay(t)||!cs.length)return;
    const add=t.addToExpansion(cs,"gain2");
    add.gaintag.add("syjs_drop");
    await add;
    t.addSkill("syjs_drop");t.markSkill("syjs_drop");
    fx("tears",p,t,cs.length);
    const total=drops(t);
    if(!total.length||total.length<t.maxHp)return;
    const loseMax=side(t,p)<0 && t.maxHp>=3 && (t.hp<t.maxHp || total.length>=5);
    const n=t===p?1:await option(t,["弃置泪并交出1点体力上限","交出全部泪"],"碧海潮生：泪已达到体力上限",loseMax?0:1);
    if(n===0){
        await t.loseToDiscardpile(total);
        await t.loseMaxHp(1);
        if(inPlay(p))await p.gainMaxHp(1);
    }else if(inPlay(p)){
        await p.gain(total,"gain2");
        await p.changeHujia(1);
    }
    if(!drops(t).length)t.removeSkill("syjs_drop");
}
function opportunity(e,p){
    const name=e.card.name, shown=bright(p).filter(c=>c.name===name);
    const reveal=artificial(e)?waters(p).filter(c=>c.name===name&&!shown.includes(c)):[];
    const involved=e.player===p||e.targets?.includes(p)||e.respondTo?.[0]===p;
    const left=involved?shown.length-(p.storage.syjs_quota?.[name]||0):0;
    return {name,shown,reveal,left};
}
function windTargets(p,c,e){
    if(e?.type==="dying")return inPlay(e.dying)?[e.dying]:[];
    return all().filter(t=>hasRealTarget(p,c,t)&&(!e?.filterTarget||e.filterTarget(c,p,t)));
}
const windResponse=name=>name==="shan"||name==="wuxie";
const windReady=p=>!p.hasSkill("syjs_wind_used")&&p.countCards("hes")>0&&owners().length>0;
function windAllowed(e,p,row){
    const c=fromLink(row), response=windResponse(c.name);
    // 杀要求使用闪，万箭要求打出闪，无懈则由引擎发起专用响应。三者都不能再选角色。
    if(e.name==="chooseToRespond"&&!response)return false;
    if(response&&(e.type==="phase"||e.type==="dying"||!e.filterCard))return false;
    if(c.name==="wuxie"&&e.name!=="chooseToRespond"&&e.type!=="wuxie")return false;
    if(e.filterCard&&!e.filterCard(c,p,e))return false;
    return response||windTargets(p,c,e).length>0;
}
function windValue(p,c) {
    if(windResponse(c.name))return 5;
    // 扶摇即使转成群体牌也只有一个目标。仅持有人可以根据自己的暗水规划明置。
    const best=Math.max(0,...windTargets(p,c,_status.event.getParent("chooseToUse")).map(t=>get.effect(t,c,p,p)));
    if(!best||!p.hasSkill("syjs_dream"))return best;
    const ids=saved(p,"syjs_faceup");
    const reveal=waters(p).filter(x=>x.name===c.name&&!ids.includes(x.cardid)).length;
    return best+Math.min(6,reveal*3);
}
function reflectValue(e,p,t,response) {
    if(response)return side(p,e.player)<0 ? -4 : 0;
    const effect=get.effect(t,e.card,e.player,p);
    if(effect<=0)return effect;
    const count=new Set(e.targets).size===1 ? e.effectCount||1 : e.targets.filter(a=>a===t).length;
    if(e.card.name==="tao"&&t.maxHp-t.hp<=count)return 0;
    if(e.card.name==="shunshou"&&t.countGainableCards(e.player,"hej")<=count)return 0;
    if(e.card.name==="guohe"&&t.countDiscardableCards(e.player,"hej")<=count)return 0;
    if(get.type(e.card)==="delay")return 0;
    return effect;
}
function bindValue(p,t) {
    if(p===t || p.maxHp<=1 || locked(p,t) || side(p,t)>=0)return 0;
    const ceiling=p.maxHp-1;
    const cost=(p.hp>ceiling?3:0)+(ceiling<bright(p).length?0:2)+(ceiling===1?5:0);
    const follow=bright(p).length || p.hasCard(c=>get.tag(c,"damage") && p.canUse(c,t),"h");
    // 变更上限和绝毁的收益要扣除自己损失的上限，以及送给对手的不屈。
    return -side(p,t)*(2*(t.maxHp-ceiling)+Math.max(0,t.hp-ceiling)*2+(follow?3:0)-2)-cost;
}
function tideCount(p,t,limit) {
    let best=1, top=-Infinity;
    const missing=t.maxHp-drops(t).length;
    const endure=t.hasSkill("gzbuqu")||t.hasSkill("syjs_unyield");
    for(let n=1;n<=limit;n++){
        const amount=damageAmount(p,t,n), lethal=amount>=life(t);
        const useful=Math.min(amount,Math.max(1,life(t))+(endure?3:0));
        // 能击杀时留住其余水；打不穿时优先让泪留在目标身上，限制回复。
        const score=useful*2+(lethal&&!endure?8:0)+(n<missing?1.5:0)-n*.55;
        if(score>top){top=score;best=n;}
    }
    return best;
}
function waterCost(p,c) {
    const quota=p.storage.syjs_quota?.[c.name] || 0;
    return (["sha","shan","tao","wuxie"].includes(c.name)?4:0)+(get.value(c,p)||0)*.2-Math.min(2,quota);
}
export const ocean={
    syjs_dream:{
        trigger:{player:"enterGame",global:"phaseBefore"},forced:true,
        filter:(e,p)=>(e.name!=="phase"||game.phaseNumber===0)&&!p.storage.syjs_faceup,
        async content(event,e,p){
            put(p,"syjs_faceup",[]);
            await water(p,8);
            fx("dream",p,all(),8);
        },
        marktext:"水",
        intro:{
            markcount(v,p){return bright(p).length+"/"+waters(p).length;},
            mark(d,v,p){
                const open=bright(p),cover=waters(p).filter(c=>!open.includes(c));
                if(open.length){d.addText("明置的水");d.addSmall(open);}
                if(cover.length){d.addText("暗置的水 · "+cover.length);if(p.isUnderControl(true))d.addSmall(cover);}
            }
        },
        onremove(p){if(waters(p).length)p.loseToDiscardpile(waters(p));clearPublic(p,"syjs_faceup");},
        global:"syjs_wind",group:["syjs_reflect","syjs_floor","syjs_wind_fx"],derivation:"syjs_wind"
    },
    syjs_wind:{
        enable:["chooseToUse","chooseToRespond"],
        hiddenCard(p,name){return windResponse(name)&&lib.inpile.includes(name)&&windReady(p);},
        filter(e,p){return windReady(p)&&inpile().some(x=>windAllowed(e,p,x));},
        chooseButton:{
            dialog(e,p){return ui.create.dialog("扶摇：选择一种基本牌或普通锦囊牌",[inpile().filter(x=>windAllowed(e,p,x)),"vcard"],"hidden");},
            check:b=>windValue(_status.event.player,fromLink(b.link)),
            backup(links){
                const name=links[0][2];
                const data={position:"hes",filterCard:true,selectCard:1,popname:true,viewAs:{name,nature:links[0][3]}};
                if(!windResponse(name))data.selectTarget=1;
                return localChoice(data,{check:convertCost});
            },
            prompt(links){
                const c=fromLink(links[0]);
                const name=c.nature?get.translation({name:c.name,nature:c.nature}):get.translation(c.name);
                return "扶摇：将一张牌当【"+name+"】"+(windResponse(c.name)?"响应":"对一名角色使用");
            }
        },ai:{order:4,result:{player:1},save:true,respondShan:true,skillTagFilter(p,tag){
            if(tag==="respondShan")return lib.skill.syjs_wind.hiddenCard(p,"shan");
            if(tag==="save")return windReady(p);
        }}
    },
    syjs_wind_used:{charlotte:true},
    syjs_wind_fx:{
        // 使用或打出后才记次。取消选牌不消耗机会，多名沧岚在场也共用同一个标记。
        trigger:{global:["useCard0","respond"]},firstDo:true,forced:true,silent:true,
        filter:e=>e.skill==="syjs_wind_backup"&&!e.player.hasSkill("syjs_wind_used"),
        async content(event,e){
            e.player.addTempSkill("syjs_wind_used",{global:"roundStart"});
            fx("wind",e.player,e.targets?.length?e.targets:e.respondTo?.[0]);
        }
    },
    syjs_reflect:{
        trigger:{global:"useCard2"},forced:true,silent:true,priority:10,
        filter(e,p){const o=opportunity(e,p);return o.reveal.length>0||o.left>0;},
        async content(event,e,p){
            keepTriggerLocal(event);
            // 先拍下使用前的额度。新明置的同名牌从下一张开始计次。
            const {name,reveal,left}=opportunity(e,p);
            if(reveal.length){
                put(p,"syjs_faceup",[...saved(p,"syjs_faceup"),...reveal.map(c=>c.cardid)]);
                protectMax(p);p.markSkill("syjs_dream");
                fx("dream",p,e.player,reveal.length);
                await p.showCards(reveal,"浮生若梦：明置同名【水】");
                await p.changeHujia(1);
            }
            for(let i=0;i<left;i++){
                const response=!e.targets.length&&e.respondTo?.[0];
                const targets=response?[response]:[...new Set(e.targets)].filter(t=>inPlay(t)&&!e.excluded.includes(t));
                if(!targets.length)break;
                const values=new Map(targets.map(t=>[t,reflectValue(e,p,t,response)]));
                const [t]=await choose(p,targets,"浮生若梦：选择【"+get.translation(name)+"】的一个目标（剩余"+(left-i)+"次）",t=>Math.abs(values.get(t)));
                if(!t)break;
                const best=values.get(t)<0||response?1:0;
                const action=await option(p,["额外结算一次","令其无效"],"浮生若梦 · "+get.translation(t),best,true);
                if(action<0)break;
                p.addTempSkill("syjs_quota",{global:"phaseAfter"});
                const quota={...p.storage.syjs_quota};quota[name]=(quota[name]||0)+1;
                put(p,"syjs_quota",quota);
                p.logSkill("syjs_dream",t);fx("reflect",p,t,action+1);
                if(action===1){
                    if(response){e.all_excluded=true;e.syjsInvalid=true;break;}
                    e.excluded.add(t);
                }else if(response||new Set(e.targets).size===1)e.effectCount++;
                else e.targets.push(t);
            }
        }
    },
    syjs_quota:{charlotte:true,onremove:clearPublic},
    syjs_floor:{
        trigger:{player:"loseMaxHpBegin"},forced:true,silent:true,lastDo:true,
        filter:(e,p)=>!e.syjsLuo&&p.maxHp-e.num<bright(p).length,
        async content(event,e,p){e.num=Math.max(0,p.maxHp-bright(p).length);if(!e.num)e.cancel();}
    },
    syjs_tears:{
        trigger:{global:"damageEnd"},forced:true,
        filter:(e,p)=>e.num>0&&e.card&&bright(p).some(c=>c.name===e.card.name),
        async content(event,e,p){
            const use=parent(e,"useCard");
            const seats=[...new Set([e.player,use?.player||e.source])].filter(inPlay);
            for(let i=0;i<e.num&&inPlay(p);i++)for(const t of seats){
                if(!inPlay(t))continue;
                await t.draw();
                if(!t.countCards("he"))continue;
                const r=await preferCard(t.chooseCard("he",true,"碧海潮生：将一张牌置为【泪】"),t.getCards("he"),c=>-cost(t,c)).forResult();
                if(r.bool)await tears(p,t,r.cards);
            }
        },
        group:"syjs_tear_limit"
    },
    syjs_drop:{charlotte:true,marktext:"泪",intro:{content:"expansion",markcount:"expansion"},onremove:true},
    syjs_tear_limit:{
        trigger:{global:["recoverBefore","damageBegin4","loseHpBegin"]},forced:true,silent:true,lastDo:true,
        filter(e,p){
            if(e.name==="recover")return e.player!==p&&drops(e.player).length>0;
            const from=e.source||(e.name==="loseHp"&&e.getParent()?.player);
            return from&&from!==p&&from!==e.player&&from.getExpansions&&drops(from).length>0&&e.num>1;
        },async content(event,e){if(e.name==="recover")e.cancel();else e.num=1;}
    },
    syjs_luo:{
        trigger:{player:"phaseUseBegin"},direct:true,
        filter:(e,p)=>p.maxHp>0,
        async content(event,e,p) {
            const [t]=await choose(p,all(),"洛水惊鸿：失去1点体力上限，令一名角色获得不屈并调整上限",t=>bindValue(p,t));
            if(!t)return;
            p.logSkill("syjs_luo",t);
            fx("luo",p,t);
            await p.loseMaxHp(1).set("syjsLuo",true);
            if(!inPlay(p))return;
            const max=p.maxHp;
            if(!t.hasSkill("gzbuqu"))t.addSkill(lib.skill.gzbuqu?"gzbuqu":"syjs_unyield");
            put(t,"syjs_bound",[...new Set(saved(t,"syjs_bound").concat(pid(p)))],true);
            t.addSkill("syjs_bound");
            if(t.maxHp>max)await t.loseMaxHp(t.maxHp-max);
            else if(t.maxHp<max)await t.gainMaxHp(max-t.maxHp);
            protectMax(p);
        }
    },
    syjs_bound:{
        charlotte:true,marktext:"洛",intro:{content(v){return "无法响应"+all().filter(a=>v?.includes(pid(a))).map(t=>get.translation(t)).join("、")+"的牌，受到其伤害改为绝毁。";}},
        trigger:{global:"useCard",player:"damageBegin1"},forced:true,silent:true,firstDo:true,
        filter:(e,p)=>e.name==="useCard"?locked(e.player,p):e.source&&!e._shuoye_juehui&&e.num>0&&locked(e.source,p),
        async content(event,e,p){
            if(e.name==="useCard"){e.directHit.add(p);return;}
            const amount=e.num, from=e.source;
            e.cancel();
            // 绝毁会在本技能下另建伤害事件。使它继承原牌，明置水等按牌名判断的技能才会生效。
            event.card=e.card;
            event.cards=e.cards;
            fx("luo",from,p,2);
            await lib.shuoyeDihuang.juehui(p,amount,from);
        }
    },
    // 未载入神话再临的房间也保留老周泰的选择、护甲抵挡和逐点移创。
    syjs_unyield:{
        trigger:{player:["changeHp","recoverAfter"]},direct:true,marktext:"创",intro:{content:"expansion",markcount:"expansion"},
        filter(e,p){
            const num=p.getExpansions("syjs_unyield").length;
            if(e.name==="recover")return e.num>0&&num>0;
            return p.hp<1&&(e.num<0||e.num===0&&e.hujia>0&&num>0&&e.getParent()?.name==="damage");
        },
        async content(event,e,p){
            const wounds=()=>p.getExpansions("syjs_unyield");
            if(e.name==="recover"){
                for(let i=0;i<e.num;i++){
                    const cs=wounds();
                    if(!cs.length||cs.length+p.hp<=1)break;
                    const r=cs.length===1?null:await p.chooseButton(["不屈：移去一张「创」",cs],true)
                        .set("ai",b=>get.selectableButtons().some(x=>x!==b&&get.number(x.link)===get.number(b.link))?2:1).forResult();
                    await p.loseToDiscardpile([r?.links?.[0]||cs[0]]);
                }
            }else if(e.num<0){
                const r=await p.chooseBool("不屈：翻开牌堆顶的牌补足「创」？").set("choice",true).forResult();
                if(!r.bool)return;
                p.logSkill("syjs_unyield");
                const n=1-p.hp-wounds().length;
                if(n>0){
                    const a=p.addToExpansion(get.cards(n),"gain2");
                    a.gaintag.add("syjs_unyield");
                    await a;
                }
                await p.showCards(wounds(),"不屈");
            }
            const cs=wounds();
            if(p.hp>=1||cs.length<1-p.hp||new Set(cs.map(c=>get.number(c))).size!==cs.length)return;
            const cause=e.getParent();
            if(cause?.name==="damage"||cause?.name==="loseHp")cause.nodying=true;
            if(e.name==="recover"&&p.isDying()){
                const dying=parent(e,"dying");
                if(dying?.player===p)dying.nodying=true;
            }
        },
        ondisable:true,
        onremove(p,k){
            const cs=p.getExpansions(k);
            if(cs.length)p.loseToDiscardpile(cs);
            if(p.hp<1&&inPlay(p))p.dying({});
        }
    },
    syjs_tide:{
        enable:"phaseUse",usable:1,filter:(e,p)=>bright(p).length>0,filterTarget:true,
        async content(event,e,p){
            const t=event.target,cs=bright(p);
            if(!cs.length)return;
            const spend=tideCount(p,t,cs.length);
            const ids=cs.slice().sort((a,b)=>waterCost(p,a)-waterCost(p,b)).slice(0,spend).map(c=>c.cardid);
            const r=await p.chooseButton(["浩露倾天：弃置任意张明置【水】",cs],[1,cs.length],true)
                .set("syjsTide",ids).set("ai",b=>_status.event.syjsTide.includes(b.link.cardid)?1:0).forResult();
            if(!r.links?.length)return;
            const n=r.links.length;
            put(p,"syjs_faceup",saved(p,"syjs_faceup").filter(id=>!r.links.some(c=>c.cardid===id)));
            await p.loseToDiscardpile(r.links);
            fx("tide",p,t,n);
            await tears(p,t,get.cards(n));
            if(inPlay(t))await t.damage(n,p,"nocard");
            if(inPlay(t)&&inPlay(p))await water(p,n);
        },ai:{order:9,result:{target(p,t){
            const n=tideCount(p,t,bright(p).length);
            return -hitScore(p,t,n)/(1+.08*n);
        }}}
    }
};
