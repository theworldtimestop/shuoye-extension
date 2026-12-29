import { game, lib, ui, get, _status } from "noname";
import { noteAscension } from "./state.js";
import { cost, hand, has, hitScore, preferCard, side, skillWorth, viewValue, weak } from "./strategy.js";
import { keepTriggerLocal, clearPublic, fx, consume, localChoice, put, saved, inPlay, all, markText, cardMenu, asLink, vcard, inpile, rewrite, fromLink } from "./common.js";

export function learnable(p){
    return p.getSkills(null,false).filter(s=>{
        const info=lib.skill[s];
        return info && !info.charlotte && !info.equipSkill && !info.sub && !info.ruleSkill && !info.hiddenSkill &&
            !s.startsWith("_") && lib.translate[s+"_info"];
    });
}
// 不调用全局 auto()，仅让被托管者的输入在本机与房主都走原生 AI 分支。
const controls=new WeakMap();
export function trustee(p,on) {
    if(!p)return;
    if(on && !controls.has(p)){
        const prior={};
        for(const key of ["isMine","isOnline"]){
            prior[key]=Object.getOwnPropertyDescriptor(p,key);
            Object.defineProperty(p,key,{configurable:true,writable:true,value(){return false;}});
        }
        controls.set(p,prior);
    }else if(!on && controls.has(p)){
        for(const [k,desc] of Object.entries(controls.get(p))) {
            if(desc)Object.defineProperty(p,k,desc);
            else delete p[k];
        }
        controls.delete(p);
    }
}
export function renameNuo(t) {
    t.sex="female";
    const second=t.name2==="syjs_nuoji";
    if(!second)t.name="syjs_nuo";
    const node=second?t.node.name2:t.node.name;
    if(node)node.innerHTML=get.slimName("syjs_nuo");
    t.update();
}
const record=p=>saved(p,"syjs_before");
const uCount=p=>p.countMark("syjs_u");
function acceptTrust(p,skill) {
    if(!p.hasSkill("syjs_morph")||p.countMark("syjs_morph")+1<game.countPlayer())return true;
    // 最后一次会永久留下借来的技能，同时只能使用第一张手牌。
    if(!skill || skillWorth(p,skill)<1)return false;
    const first=p.getCards("h")[0];
    if(first && hand(p)>1){
        if(["shan","wuxie"].includes(get.name(first,p)))return false;
        if(weak(p)&&has(p,"tao")&&get.name(first,p)!=="tao")return false;
    }
    return hand(p)<3 || skillWorth(p,skill)>=1.5;
}
function rewriteValue(viewer,e,c) {
    const p=e.player, info=lib.card[c.name];
    const same=e.card.name===c.name, targets=e.targets || [];
    if(["shan","wuxie"].includes(e.card.name))return same ? 5*side(viewer,p) : 0;
    if(["shan","wuxie"].includes(c.name) || (info.filterAddedTarget&&!e.addedTargets?.length))return 0;
    if(!targets.length)return info.notarget ? get.effect(p,c,p,viewer) : 0;
    let score=0;
    for(const t of targets){
        if(e.excluded?.includes(t) || !inPlay(t))continue;
        if(c.name==="guohe"&&!t.countDiscardableCards(p,"hej") || c.name==="shunshou"&&!t.countGainableCards(p,"hej") ||
            get.type(c)==="delay"&&!t.canAddJudge(c))continue;
        score+=get.effect(t,c,p,viewer);
    }
    return score;
}
const available=(e,p)=>inpile(["basic","trick","delay"]).filter(row=>{
    const c=fromLink(row);
    const n=get.cardNameLength(c);
    return n>0&&n<=Math.min(4,uCount(p))&&e.filterCard(c,p,e);
});
async function ascend(p){
    if(p.maxHp<10||!p.hasSkill("syjs_u")||!inPlay(p))return;
    const n=uCount(p);
    const from=["name1","name2","name"].find(k=>p[k]==="syjs_frog");
    if(!from)return;
    fx("ascend",p,p,n);
    consume(p,"syjs_u");
    p.reinit("syjs_frog","shuoye_u_aoerjiamali",[p.hp,p.maxHp,p.hujia]);
    if(n)p.addMark("shuoye_zhongji",n,false);
    noteAscension(p);
    game.log(p,"的武将牌改为","#yU-奥尔加玛丽");
}
export const identity={
    syjs_trust:{
        trigger:{global:"phaseBegin"},forced:true,
        mark:true,marktext:"辩",
        intro:{content(v,p){return "已托管 "+p.countMark("syjs_morph")+" / "+game.countPlayer()+" 次<br>本回合获得："+(v?lib.syjs.links.learned(v):"无");}},
        async content(event,e,p){
            p.removeAdditionalSkill("syjs_last");
            const pool=Array.from(new Set(all().filter(t=>t!==p).flatMap(learnable))).filter(s=>!p.hasSkill(s)&&s!=="syjs_trust");
            const skill=pool.randomGet();
            put(p,"syjs_trust",skill||"");
            if(skill)p.addAdditionalSkill("syjs_last",skill);
            fx("trust",p,e.player);
            const prompt=(skill?"获得【"+get.translation(skill)+"】。":"")+"是否托管到本回合结束并摸一张牌？（无法提前取消）";
            if(!(await p.chooseBool(prompt).set("choice",acceptTrust(p,skill)).forResult()).bool)return;
            p.addTempSkill("syjs_auto",{global:["phaseAfter","phaseBeforeStart"]});
            p.addMark("syjs_morph",1,false);
            await p.draw();
            if(p.hasSkill("syjs_morph")&&p.countMark("syjs_morph")>=game.countPlayer()) {
                p.logSkill("syjs_morph");fx("morph",p);
                const last=p.storage.syjs_trust;
                // 已获得的技能直接转入本体，避免 remove/add 导致储存、限定技状态重置。
                if(last)game.broadcastAll(function(t,id){
                    t.skills.add(id);
                    delete t.additionalSkills.syjs_last;
                },p,last);
                p.removeSkill("syjs_trust");
                p.removeSkill("syjs_morph");
                p.addSkill("syjs_block");
                game.broadcastAll(function(t){lib.syjs.renameNuo(t);},p);
            }
        },
    },
    syjs_auto:{
        charlotte:true,mark:true,marktext:"托",intro:{content:"本回合由AI代为操作。"},
        init(p){game.broadcastAll(function(t){lib.syjs.trustee(t,true);},p);},
        onremove(p){game.broadcastAll(function(t){lib.syjs.trustee(t,false);},p);}
    },
    syjs_morph:{marktext:"离",intro:{content:"已选择托管#次"},derivation:"syjs_block",onremove:clearPublic},
    syjs_block:{
        trigger:{player:"phaseDiscardBefore"},forced:true,
        async content(event,e,p){e.cancel();fx("block",p);},
        ai:{noSortCard:true},
        mod:{
            cardEnabled(c,p){
                if(_status.event?.name==="chooseToRespond")return;
                const hand=p.getCards("h"), cards=c.cards?.length?c.cards:[c];
                if(cards.some(x=>hand.includes(x)&&x!==hand[0]))return false;
            },
            cardSavable(c,p){const h=p.getCards("h");if((c.cards?.length?c.cards:[c]).some(x=>h.includes(x)&&x!==h[0]))return false;}
        }
    },
    syjs_before:{
        trigger:{global:"useCard"},direct:true,marktext:"前",
        intro:{content:v=>markText(v||[])},
        filter(e,p){return e.player===p.previous&&e.player!==p&&!record(p).includes(e.card.name);},
        async content(event,e,p){
            keepTriggerLocal(event);
            const a=e.player,name=e.card.name;
            const friendly=side(a,p)>0, canHit=hitScore(a,p)>0;
            const invite=friendly||canHit||hand(a)<2;
            if(!(await a.chooseBool("前有：令"+get.translation(p)+"记录【"+get.translation(name)+"】并摸一张牌，然后交给你一张牌？").set("choice",invite).forResult()).bool)return;
            p.logSkill("syjs_before",a);
            fx("before",a,p);
            put(p,"syjs_before",[...record(p),name],true);
            await p.draw();
            if(!inPlay(p)||!inPlay(a))return;
            if(p.countCards("he")){
                const r=await preferCard(p.chooseCard("he",true,"前有：交给上家一张牌"),p.getCards("he"),c=>{
                    const gift=friendly && weak(a) && !weak(p) && ["shan","tao"].includes(get.name(c,p));
                    return (gift ? 9 : 0)-cost(p,c);
                }).forResult();
                if(r.cards)await p.give(r.cards,a);
            }
            if(!(await a.chooseBool("前有：对"+get.translation(p)+"造成1点伤害，并额外获得其一张牌？").set("choice",hitScore(a,p)>0).forResult()).bool)return;
            await p.damage(a,1,"nocard");
            if(inPlay(p)&&inPlay(a)&&p.countGainableCards(a,"he"))await a.gainPlayerCard(p,"he",true);
        }
    },
    syjs_after:{
        trigger:{player:"useCard0"},direct:true,
        filter(e,p){return !e.syjsInvalid&&p.next!==p&&get.is.ordinaryCard(e.card)&&record(p).length>0;},
        async content(event,e,p){
            keepTriggerLocal(event);
            const a=p.next;
            const original=rewriteValue(a,e,e.card);
            const row=await cardMenu(a,record(p).filter(n=>lib.card[n]).map(n=>asLink({name:n})),
                "后有：将"+get.translation(p)+"的【"+get.translation(e.card)+"】改成已记录的牌？保留原目标",false,
                c=>c.name===e.card.name ? 0 : rewriteValue(a,e,c)-original+side(a,p)*.6);
            if(!row)return;
            p.logSkill("syjs_after",a);
            fx("after",a,p);
            const c=fromLink(row);
            rewrite(e,c);
            // 已选定的目标不再过距离、禁选等筛选。对象没有可操作的区域时效果落空。
            for(const t of e.targets||[]){
                if(c.name==="shunshou"&&!t.countGainableCards(p,"hej")||
                    c.name==="guohe"&&!t.countDiscardableCards(p,"hej")||
                    get.type(c)==="delay"&&!t.canAddJudge(c))e.excluded.add(t);
            }
        }
    },
    syjs_u:{
        enable:"chooseToUse",marktext:"U",intro:{content:v=>"持有"+(v||0)+"枚"+lib.syjs.links.markU+"。达到10点体力上限时变身。"},
        filter(e,p){return !p.hasSkill("syjs_u_used")&&uCount(p)>0&&available(e,p).length>0;},
        hiddenCard(p,name){return !p.hasSkill("syjs_u_used")&&get.type(name)!=="equip"&&get.cardNameLength({name})<=Math.min(4,uCount(p));},
        chooseButton:{
            dialog(e,p){return ui.create.dialog("兽终：消耗牌名字数枚【U】并增加等量体力上限",[available(e,p),"vcard"],"hidden");},
            check(b){
                const p=_status.event.player, c=fromLink(b.link), n=get.cardNameLength(c);
                const phase=_status.event.getParent()?.type==="phase", v=viewValue(p,c,phase);
                if(!(v>0))return 0;
                return v+n*.75+(p.maxHp<10&&p.maxHp+n>=10 ? 7 : 0);
            },
            backup(links){
                return localChoice({selectCard:-1,viewAs:{name:links[0][2],nature:links[0][3],isCard:true}},
                    {filterCard:()=>false});
            },
            prompt:links=>"兽终：视为使用"+get.translation(fromLink(links[0]))
        },
        group:["syjs_u_gain","syjs_u_change","syjs_u_cost"],
        ai:{order:8,result:{player:1},respondSha:true,respondShan:true,skillTagFilter:p=>uCount(p)>0&&!p.hasSkill("syjs_u_used")}
    },
    syjs_u_cost:{
        trigger:{player:"useCardBefore"},firstDo:true,silent:true,forced:true,
        filter:e=>e.skill==="syjs_u_backup",
        async content(event,e,p){
            const n=get.cardNameLength(e.card);
            if(n<1||n>4||n>uCount(p)||p.hasSkill("syjs_u_used")){e.cancel();return;}
            p.addTempSkill("syjs_u_used",{global:"phaseAfter"});
            consume(p,"syjs_u",n);
            fx("u",p,p,n);
            await p.gainMaxHp(n);
        }
    },
    syjs_u_used:{charlotte:true},
    syjs_u_gain:{
        trigger:{source:"damageBegin1",player:["damageBegin3","useCard"]},silent:true,forced:true,
        filter(e,p){return e.name==="useCard"?get.is.convertedCard(e.syjsView||e.card):e.source&&e.source!==e.player;},
        async content(event,e,p){p.addMark("syjs_u",1);fx("u",p,p,1);}
    },
    syjs_u_change:{
        trigger:{player:["gainMaxHpAfter","changeMaxHpAfter","phaseBegin","enterGame"],global:"phaseBefore"},
        forced:true,silent:true,filter:(e,p)=>p.maxHp>=10,
        async content(event,e,p){await ascend(p);}
    }
};
