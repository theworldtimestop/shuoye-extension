import {lib,game,ui,get,_status} from "noname";
import {show} from "./lusijianVfx.js";
import {write} from "./lusijianWriting.js";

export const titles={shuoye_lusijian:"天地一悠游"};
export const intros={shuoye_lusijian:"神秘学家艺术品，展出于14世纪末，16世纪末，17世纪初以及20世纪90年代，参展时长未知，据称诞生于盛夏，曾展出于中国多地，现保藏于圣洛夫基金会。"};
const blessing="福，与一名角色手牌上限+1，各选择获得一张指定牌名的牌。禄：与一名角色本轮摸牌阶段摸牌数+1，出牌阶段使用杀次数+1。寿：令一名角色体力上限+2，恢复一点体力，或体力上限+1，恢复2点体力。喜：与一名角色下次受到的伤害-1，造成的伤害+1。财：与一名角色各摸三张牌。";
const army="若存在于武将池的武将名，列出其中三个，并可令至多五名角色依次选择其中一个技能获得";
function tip(id,info){
    if(!lib.poptip?.add)return "剪剪窗花";
    lib.poptip.add({id,name:"剪剪窗花",info});
    return get.poptip(id);
}
export const translates={
    shuoye_lusijian:"鹭鸶剪",lsj_bafeng:"八风顺变",lsj_dying:"八风顺变",lsj_guanqi:"观气运",lsj_yulong:"鱼龙变",lsj_finish:"鱼龙变",lsj_wujun:"一纸化五军",
    lsj_bafeng_info:"每轮限一次，出牌阶段或一名角色濒死时，你可进行["+tip("lsj_cut",blessing)+"]",
    lsj_guanqi_info:"每回合限一次，一名角色累计受到/造成伤害不小于其体力上限时，你清除记录并可令其恢复/失去一点体力。",
    lsj_yulong_info:"你受到/造成伤害时可将牌堆顶一张牌置于武将牌上称为【启】。每轮结束时，你可将一名角色所有手牌转化成【启】之一并可令其依次使用之，然后你获得所有【启】。",
    lsj_wujun_info:"限定技，你可进行【"+tip("lsj_army",army)+"】",
    lsj_fu:"福",lsj_lu:"禄",lsj_plus:"喜·攻",lsj_minus:"喜·守",lsj_fate:"气运",lsj_hurt:"受伤",
};
for(const [key,lines] of Object.entries({
    bafeng:["这便成了！","小道乐意效劳。","天地悉皆归。"],guanqi:["道存于斯。","天行有常。"],
    yulong:["存元。","起！","——好梅花！"],wujun:["撒豆成兵、挥剑成河，这等小事自然不在话下！"],hurt:["哎呀呀……","好本事！"],
}))lines.forEach((line,i)=>translates["#ext:朔夜/audio/skill/lsj_"+key+(i+1)]=line);

async function obtain(p,test){
    if(!p.isIn())return;
    // Offer only card identities, never expose the draw pile's ordering or suits.
    const available=new Map();
    for(const pile of [ui.cardPile,ui.discardPile]){
        for(const card of pile.childNodes){
            const {name,nature}=card;
            if(!lib.card[name]||!test(name,nature))continue;
            const key=name+"|"+(nature||"");
            if(!available.has(key))available.set(key,[get.type(name),"",name,nature||""]);
        }
    }
    if(!available.size)return;
    const choices=Array.from(available.values()).sort((a,b)=>a[2].localeCompare(b[2])||a[3].localeCompare(b[3]));
    const result=await p.chooseButton(["从牌堆或弃牌堆获得一张牌",[choices,"vcard"]],true)
        .set("ai",b=>get.value({name:b.link[2],nature:b.link[3]},_status.event.player)).forResult();
    const selected=result.links?.[0];
    if(!selected||!available.has(selected[2]+"|"+(selected[3]||"")))return;
    const card=get.cardPile(c=>c.name===selected[2]&&(c.nature||"")===(selected[3]||""));
    if(card)await p.gain(card,"gain2");
}
async function cut(p,dying){
    game.broadcastAll(function(player,round){
        player.storage.lsj_round=round;
    },p,game.roundNumber);
    p.syncStorage("lsj_round");
    show(p,"","","bafeng3");
    const ch=await write(p,false,dying?"寿":"财");
    if(!ch)return;
    show(p,"seal",ch,"bafeng1");
    game.log(p,"剪出了","#y"+ch);
    const pair="福禄喜财".includes(ch);
    const effect={
        福:"双方手牌上限永久+1，各按牌名选一张牌获得",
        禄:"双方本轮摸牌阶段多摸1张，出牌阶段多用1张杀",
        寿:"体力上限+2并回血1，或上限+1并回血2",
        喜:"双方下次受伤-1、下次造成伤害+1",
        财:"双方各摸3张牌",
    }[ch]||"随机回血1、受伤1、摸2张牌或体力上限-1";
    const prompt="「"+ch+"」"+effect+"，选择一名角色"+(pair?"（可选自己，仅结算一次）":"（可选自己）");
    const result=await p.chooseTarget(prompt,true)
        .set("preferred",dying||null)
        .set("ai",t=>get.attitude(_status.event.player,t)*(t===_status.event.preferred?10:1)).forResult();
    const q=result.targets?.[0];
    if(!q)return;
    if(q!==p){p.line(q,"fire");show(q,"seal",ch,"bafeng2");await game.delay(1.6);}
    for(const t of pair&&q!==p?[p,q]:[q]){
        if(!t.isIn())continue;
        if(ch==="福"){
            t.addSkill("lsj_fu");t.addMark("lsj_fu",1);await obtain(t,()=>true);
        }else if(ch==="禄")t.addTempSkill("lsj_lu","roundStart");
        else if(ch==="寿"){
            const {index}=await p.chooseControl("上限+2，回复1","上限+1，回复2").set("ai",()=>1).forResult();
            await t.gainMaxHp(index===1?1:2);await t.recover(index===1?2:1);
        }else if(ch==="喜"){for(const skill of ["lsj_plus","lsj_minus"]){t.addSkill(skill);t.addMark(skill,1);}}
        else if(ch==="财")await t.draw(3);
        else await [()=>t.recover(),()=>t.damage(1,p),()=>t.draw(2),()=>t.loseMaxHp()][get.rand(0,3)]();
    }
    if(/^\p{Script=Han}$/u.test(ch))await obtain(p,(n,nature)=>
        get.translation(n).startsWith(ch)||(n==="sha"&&nature&&get.translation(nature).startsWith(ch)));
}
// 正常广播只更新在线座位，重连时由朔夜的建座回调恢复公开计数。
function syncFate(target){
    target.markSkill("lsj_fate",true);
    lib.shuoyeRememberSeat?.(target,"lsj_fate",target.storage.lsj_fate);
}
// Counters belong to each observer separately. Record even when this turn's use is spent.
function recordDamage(e,owner){
    const result=[];
    const key=owner.playerid||owner.dataset.position;
    for(const [p,type] of [[e.player,"damage"],[e.source,"sourceDamage"]]){
        if(!p?.isIn())continue;
        const ledger=p.storage.lsj_fate??={};
        const counts=ledger[key]??={observer:get.translation(owner),damage:0,sourceDamage:0};
        counts[type]+=e.num;
        syncFate(p);
        if(counts[type]>=p.maxHp)result.push({p,type,counts});
    }
    return result;
}
function pool(){
    // No ban, visibility, seat or death filters. Include registered character packs.
    const ids=new Set(Object.keys(lib.character));
    for(const pack of Object.values(lib.characterPack||{})){
        for(const id of Object.keys(pack))ids.add(id);
    }
    return [...ids].filter(id=>get.character(id,3)?.some(s=>lib.skill[s]));
}
async function enlist(p){
    const ids=pool();
    show(p,"","","wujun1");
    const ch=await write(p,true,ids.length?Array.from(get.translation(ids.randomGet())).find(c=>/[\p{Script=Han}a-zA-Z]/u.test(c))||"将":"将");
    if(!ch){
        p.addTempSkill("lsj_attempt",{global:"phaseBeforeStart"});
        return;
    }
    show(p,"army",ch);
    game.log(p,"剪出了","#y"+ch);
    const list=ids.filter(id=>get.translation(id).includes(ch)).randomGets(3);
    if(!list.length){
        p.addTempSkill("lsj_attempt",{global:"phaseBeforeStart"});
        p.popup("无匹配武将");return;
    }
    p.awakenSkill("lsj_wujun");
    const taken=new Set();
    game.log(p,"列出了",list);
    const r=await p.chooseTarget("一纸化五军："+get.translation(list)+"，选择至多五名角色（按选择顺序）",[1,5])
        .set("ai",t=>get.attitude(_status.event.player,t)).forResult();
    for(const t of r.targets||[]){
        if(!t.isIn())continue;
        const buttons=[];
        for(const id of list)for(const s of get.character(id,3)||[]){
            if(!lib.skill[s]||taken.has(s)||buttons.some(b=>b[0]===s))continue;
            const refresh=lib.skill[s].limited&&t.awakenedSkills.includes(s);
            if(t.hasSkill(s)&&!refresh)continue;
            buttons.push([s,get.translation(id)+" · "+get.translation(s)+(refresh?"（重置限定技）":"")+"<br>"+get.skillInfoTranslation(s,t)]);
        }
        if(!buttons.length)continue;
        const choice=await t.chooseButton(["一纸化五军：获得一项技能",[list,"character"],[buttons,"tdnodes"]],true)
            .set("allowed",buttons.map(b=>b[0])).set("filterButton",b=>_status.event.allowed.includes(b.link)).forResult();
        const s=choice.links?.[0];
        if(buttons.some(b=>b[0]===s)){
            taken.add(s);
            show(t,"seal","令");
            const refresh=lib.skill[s].limited&&t.awakenedSkills.includes(s);
            if(!t.getSkills(null,false,false).includes(s))await t.addSkills(s);
            if(refresh){
                t.restoreSkill(s);
                t.syncSkills();
            }
        }
    }
}
async function transform(p){
    const r=await p.chooseTarget("鱼龙变：选择一名角色，将其手牌转化为一种【启】",true,
        (c,p,t)=>t.countCards("h")>0).set("ai",t=>get.attitude(_status.event.player,t)).forResult();
    const t=r.targets?.[0],qi=p.getExpansions("lsj_yulong");
    if(!t||!qi.length)return;
    const res=await p.chooseButton(["鱼龙变：选择一张【启】",qi],true).forResult();
    const card=res.links?.[0];
    if(!qi.includes(card))return;
    const hand=t.getCards("h");
    if(!hand.length)return;
    // Rewrite the physical cards so the new identity survives transfer and discard.
    game.broadcastAll(function(cards,name,nature){
        for(const h of cards){
            const id=h.cardid;
            h.init([h.suit,h.number,name,nature]);
            if(id!=null)h.cardid=id;
        }
    },hand,card.name,card.nature||"");
    p.line(t,"green");show(t,"rise","", "yulong2");
    if((await p.chooseBool("令"+get.translation(t)+"依次使用转化后的手牌？").forResult()).bool){
        for(const h of hand){
            if(!t.isIn())break;
            if(!t.getCards("h").includes(h))continue;
            if(t.hasUseTarget(h,true,false))await t.chooseUseTarget(h,true,false);
        }
    }
    const left=p.getExpansions("lsj_yulong");
    if(p.isIn()&&left.length){
        show(p,"seal","梅","yulong3");await p.gain(left,"gain2");
    }
}
const audio="ext:朔夜/audio/skill:";
export const skills={
    lsj_bafeng:{
        nobracket:true,
        audio:audio+"3",enable:"phaseUse",log:false,group:["lsj_dying","lsj_hurt"],popname:true,
        filter:(e,p)=>p.storage.lsj_round!==game.roundNumber,
        async content(e,tr,p){await cut(p);},ai:{order:9,result:{player:1}},
    },
    lsj_hurt:{
        audio:audio+"2",trigger:{player:"damageEnd"},forced:true,silent:true,popup:false,firstDo:true,priority:12,
        filter:e=>e.num>0&&!e.unreal,
        async content(e,tr,p){show(p,"","","hurt"+get.rand(1,2));},
    },
    lsj_dying:{
        trigger:{global:"dying"},filter:(e,p)=>p.storage.lsj_round!==game.roundNumber,
        prompt:"是否发动【八风顺变】剪剪窗花？",check:(e,p)=>get.attitude(p,e.player)>0,
        async content(e,tr,p){await cut(p,tr.player);},
    },
    lsj_fu:{marktext:"福",intro:{content:"手牌上限+#"},mod:{maxHandcard(p,n){return n+p.countMark("lsj_fu");}}},
    lsj_lu:{
        mark:true,marktext:"禄",intro:{content:"本轮摸牌阶段多摸一张牌，出牌阶段可多使用一张杀"},
        mod:{cardUsable(c,p,n){if(c.name==="sha"&&p.isPhaseUsing())return n+1;}},
        trigger:{player:"phaseDrawBegin2"},filter:e=>!e.numFixed,forced:true,
        async content(e,tr){tr.num++;},
    },
    lsj_plus:{
        onremove:true,marktext:"攻",intro:{content:"下次造成伤害+#"},forced:true,trigger:{source:"damageBegin1"},
        async content(e,tr,p){tr.num+=p.countMark("lsj_plus");p.removeSkill("lsj_plus");},
    },
    lsj_minus:{
        onremove:true,marktext:"守",intro:{content:"下次受到伤害-#"},forced:true,trigger:{player:"damageBegin4"},
        async content(e,tr,p){tr.num=Math.max(0,tr.num-p.countMark("lsj_minus"));p.removeSkill("lsj_minus");},
    },
    lsj_fate:{
        charlotte:true,marktext:"运",
        shuoyeRestore(target,ledger){
            target.storage.lsj_fate=ledger;
            target.markSkill("lsj_fate",null,null,true);
        },
        intro:{
            markcount(storage){
                const rows=Object.values(storage||{});
                const row=rows[0];
                return rows.length===1?row.damage+"/"+row.sourceDamage:0;
            },
            content(storage){
                const rows=Object.values(storage||{});
                return rows.map(row=>(rows.length>1?row.observer+" ":"")+"受"+row.damage+" · 造"+row.sourceDamage).join("<br>");
            },
        },
    },
    lsj_guanqi:{
        nobracket:true,
        audio:audio+"2",trigger:{global:"damageAfter"},direct:true,filter:e=>e.num>0&&!e.unreal,
        async content(e,tr,p){
            const opts=recordDamage(tr,p);
            if(!opts.length||p.hasSkill("lsj_used"))return;
            // 同一次伤害可使两项同时达标。每回合只清一项，是否改变体力另行询问。
            let item=opts[0];
            if(opts.length>1){
                const choices=opts.map(o=>get.translation(o.p)+(o.type==="damage"?"的受伤记录":"的造成伤害记录"));
                const best=opts.findIndex(o=>o.type==="damage"?o.p.isDamaged()&&get.attitude(p,o.p)>0:get.attitude(p,o.p)<0);
                const fallback=Math.max(0,best);
                const r=await p.chooseControl(...choices).set("prompt","观气运：选择清除一项记录")
                    .set("choice",fallback).forResult();
                item=opts[r?.index]||opts[fallback];
            }
            p.addTempSkill("lsj_used",{global:"phaseBeforeStart"});
            lib.shuoyeRememberSeat?.(p,"lsj_used",true);
            item.counts[item.type]=0;
            syncFate(item.p);
            const heal=item.type==="damage";
            game.log(p,"清除了",item.p,heal?"的受伤记录":"的造成伤害记录");
            if(!item.p.isIn()||(heal&&!item.p.isDamaged()))return;
            const prompt="观气运：已清除记录，是否令"+get.translation(item.p)+(heal?"回复":"失去")+"1点体力？";
            const choice=get.attitude(p,item.p)*(heal?1:-1)>0;
            if(!(await p.chooseBool(prompt,choice).forResult())?.bool||!item.p.isIn())return;
            p.line(item.p,heal?"green":"fire");show(item.p,heal?"heal":"loss","",heal?"guanqi1":"guanqi2");
            if(heal)await item.p.recover();else await item.p.loseHp();
        },
    },
    lsj_used:{
        charlotte:true,
        shuoyeRestore(owner){owner.tempSkills.lsj_used={global:"phaseBeforeStart"};},
        onremove(owner){lib.shuoyeRememberSeat?.(owner,"lsj_used",null);},
    },
    lsj_yulong:{
        nobracket:true,
        // damageSource precedes damageEnd. Resolve both roles here, including two offers on self-damage.
        audio:audio+"3",group:"lsj_finish",trigger:{global:"damageEnd"},direct:true,priority:6,
        filter:(e,p)=>e.num>0&&!e.unreal&&(e.player===p||e.source===p)&&p.getExpansions("lsj_yulong").length<5,
        marktext:"启",intro:{content:"expansion",markcount:"expansion"},onremove:true,
        async content(e,tr,p){
            for(const role of ["player","source"]){
                if(tr[role]!==p||!p.isIn()||p.getExpansions("lsj_yulong").length>=5)continue;
                const reason=role==="player"?"受到伤害":"造成伤害";
                if(!(await p.chooseBool("鱼龙变（"+reason+"）：将牌堆顶一张牌置为【启】？").set("ai",()=>true).forResult()).bool)continue;
                if(!p.isIn()||p.getExpansions("lsj_yulong").length>=5)break;
                show(p,"fish","","yulong1");
                const next=p.addToExpansion(get.cards(1),"gain2","log");next.gaintag.add("lsj_yulong");await next;
            }
        },
    },
    lsj_finish:{
        trigger:{global:"roundEnd"},filter:(e,p)=>p.getExpansions("lsj_yulong").length&&game.hasPlayer(t=>t.countCards("h")),
        prompt:"鱼龙变：转化一名角色的手牌，然后获得所有【启】？",
        async content(e,tr,p){await transform(p);},
    },
    lsj_attempt:{charlotte:true},
    lsj_wujun:{
        nobracket:true,
        audio:audio+"1",enable:"phaseUse",log:false,limited:true,skillAnimation:false,
        filter:(e,p)=>!p.hasSkill("lsj_attempt"),
        async content(e,tr,p){
            await enlist(p);
        },
        ai:{order:8,result:{player:1}},
    },
};
