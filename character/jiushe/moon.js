import { lib, game, get, ui, _status } from "noname";
import { cost, hand, preferCard, side, viewValue, weak } from "./strategy.js";
import { useScore, keepTriggerLocal, clearPublic, moved, fx, consume, localChoice, choose, all, inPlay, isTrick, basic, saved, put, linked, vcard, markForTurn, adjustHand, inpile, fromLink, hasRealTarget, option } from "./common.js";

const legalEquip=(c,t)=>get.type(c,false)==="equip"&&t.canEquip(c,true)&&t.canUse(c,t);
const equips=t=>Array.from(ui.cardPile.childNodes).filter(c=>legalEquip(c,t));
function canCraft(t,e){
    if(!t.countCards("h"))return false;
    // 牌堆只在房主。选将和联机选目标均不要求客机持有牌堆明细。
    if(e?.syjsCraftSeats)return e.syjsCraftSeats.includes(t.playerid);
    if(game.online)return false;
    return Array.prototype.some.call(ui.cardPile.childNodes,c=>legalEquip(c,t));
}
export function setCraft(card,data){
    if(!card)return;
    card.storage??={};
    if(data){card.storage.syjsCraft=data;card.addGaintag("syjs_gear");}
    else{delete card.storage.syjsCraft;card.removeGaintag("syjs_gear");}
}
function attach(c,copy){
    game.broadcastAll(function(card,data){lib.syjs.setCraft(card,data);},c,copy);
}
function engineFor(p,e){
    const name=e.sourceSkill||e.skill;
    if(!name||!inPlay(p))return;
    return p.getCards("e").find(c=>c.storage?.syjsCraft&&game.expandSkills([...(lib.card[c.name]?.skills||[])]).includes(name));
}
function adjustTargets(e,p){
    const candidates=[];
    for(const t of e.targets||[]){
        if(!inPlay(t)||!inPlay(e.player)||t===e.player)continue;
        if(t.countCards("h")===e.player.countCards("h")&&t.hp===e.player.hp)continue;
        candidates.push(t);
    }
    return candidates;
}
function batch(e,p){
    const got=e.getg?.(p)?.length||0, lost=e.getl?.(p)?.cards2?.length||0;
    return Math.max(got,lost);
}
function candidates(p) {
    return all().filter(t=>t.countCards("h")===p.countCards("h"));
}
function craftValue(p,t) {
    if(side(p,t)<=0)return 0;
    const occupied=t.countCards("e"), equipped=t.getCards("e").some(c=>c.storage?.syjsCraft);
    const choice=Math.min(3,hand(t))*.35;
    return Math.max(.1, 2+choice-occupied*.55-(equipped?1:0)+(weak(t)&&!t.getEquip(2)?1.4:0));
}
function equalValue(p,t,ref) {
    const hp=Math.min(ref.hp,t.maxHp), delta=hp-t.hp, cards=hand(ref)-hand(t);
    const hpValue=delta*(Math.min(hp,t.hp)<=1 ? 3.7 : 2.35);
    const grotto=t===p && Math.abs(cards)>=2 && p.countMark("syjs_grotto_count")<2 ? .85 : 0;
    return side(p,t)*(hpValue+cards+(hp<=0?-10:0))+grotto;
}
function grottoValue(p,t,list) {
    // 随机锦囊保留随机性，只评估当前能对该目标使用的牌的平均收益。
    const friend=side(p,t)>0;
    let total=0, count=0;
    for(const c of list){
        if(!hasRealTarget(p,c,t))continue;
        const effect=get.effect(t,c,p,p);
        if(friend && (effect<0 || get.tag(c,"damage") || get.type(c)==="delay"))return 0;
        total+=effect;
        count++;
    }
    return count ? total/count : 0;
}
function adaptPayment(c) {
    const p=_status.event.player;
    if(ui.selected.cards.length>=2)return 0;
    const value=cost(p,c);
    if(ui.selected.cards.length)return Math.max(1,30-value);
    // 第一张要看成对的总成本，避免先点了便宜牌，随后被迫交出高价值同名牌。
    const other=p.getCards("hs",{name:get.name(c,p)}).filter(x=>x!==c);
    if(!other.length)return 0;
    return Math.max(1,50-value-Math.min(...other.map(x=>cost(p,x))));
}
function adaptCards(e,p){
    if(!e.respondTo&&!["chooseToRespond"].includes(e.name)&&e.type!=="dying")return [];
    if(!p.hasCard(c=>p.countCards("hs",{name:get.name(c,p)})>=2,"hs"))return [];
    return inpile().filter(x=>e.filterCard(fromLink(x),p,e));
}
// 自带的应变效果表在未启用应变牌堆时也存在。只抽能结算的不同效果。
async function applyAdapt(e,p,n){
    const names=["draw"];
    const info=get.info(e.card);
    if(get.tag(e.card,"damage"))names.push("damage");
    if(e.targets?.some(t=>p!==t)&&!e.nowuxie)names.push("hit");
    if(e.respondTo?.[1]?.cards?.filterInD("od").length)names.push("gain");
    if(info.yingbian?.effect?.includes?.("all")||info.yingbian_all||info.defaultYingbianEffect==="all")names.push("all");
    const canAdd=info.allowMultiple!==false&&!info.multitarget&&e.targets?.length&&all().filter(t=>
        !e.targets.includes(t)&&lib.filter.targetEnabled2(e.card,p,t)&&lib.filter.targetInRange(e.card,p,t));
    if(canAdd?.length)names.push("add");
    if(e.targets?.length>1&&!info.multitarget)names.push("remove");
    const chosen=names.randomGets(Math.min(names.length,n));
    game.log(p,"发动了应变","#g"+chosen.map(k=>lib.yingbian.prompt.get(k)).join("、"));
    for(const k of chosen){
        if(k==="add"||k==="remove"){
            const [t]=await choose(p,k==="add"?canAdd:e.targets.slice(),"观玄："+lib.yingbian.prompt.get(k),
                t=>(k==="add"?1:-1)*get.effect(t,e.card,p,p),true);
            if(t)k==="add"?e.targets.add(t):e.targets.remove(t);
        }else await game.yingbianEffect(e,lib.yingbian.effect.get(k));
    }
}
export const moon={
    syjs_craft:{
        enable:"phaseUse",usable:1,
        onChooseToUse(e){
            if(_status.connectMode&&!game.online&&e.type==="phase"){
                e.set("syjsCraftSeats",all().filter(t=>canCraft(t)).map(t=>t.playerid));
            }
        },
        filter(e){return all().some(t=>canCraft(t,e));},
        filterTarget(c,p,t){return canCraft(t,_status.event);},
        async content(event,e,p){
            const t=event.target,c=equips(t).randomGet();
            if(!c)return;
            fx("craft",p,t);
            await t.gain(c,"gain2");
            if(!inPlay(t)||get.owner(c)!==t||!t.canEquip(c,true))return;
            await t.useCard(c,t,false);
            if(!t.countCards("h")||get.position(c,true)==="d")return;
            const r=await preferCard(t.chooseCard("h",true,"助械：重铸一张手牌，装备触发时可追加使用同名牌"),
                t.getCards("h"),x=>Math.min(12,Math.max(0,t.getUseValue(x)))*.8-cost(t,x)).forResult();
            const card=r.cards?.[0];
            if(!card)return;
            const copy=vcard(card.name,card.nature);
            await t.recast([card]);
            if(get.position(c,true)!=="d"){
                attach(c,copy);
                game.addGlobalSkill("syjs_motor");
                game.addGlobalSkill("syjs_rust");
                game.log(c,"附加了",copy);
            }
        },
        ai:{order:10,result:{target:craftValue},viewHandcard:true,
            skillTagFilter(p,tag,t){return !!t?.hasCard(c=>get.type(c,false)==="equip"&&!c.storage?.syjsHidden,"h");}}
    },
    syjs_motor:{
        charlotte:true,trigger:{player:["logSkill","useSkillAfter"]},direct:true,
        filter(e,p){
            if(linked(e,"syjsMachine")||linked(e.log_event,"syjsMachine"))return false;
            const c=engineFor(p,e);
            return !!c&&p.hasUseTarget(c.storage.syjsCraft,null,false);
        },
        async content(event,e,p){
            const c=engineFor(p,e);if(!c)return;
            const v={...c.storage.syjsCraft,storage:{syjsMachine:true}};
            // 把递归边界放在这一条额外用牌链上，保留青釭剑等原装备本身的触发。
            event.syjsMachine=true;
            const r=await p.chooseUseTarget(v,false,"助械："+get.translation(c)+"已触发，可额外使用"+get.translation(v))
                .set("ai",useScore).set("syjsMachine",true).forResult();
            if(r?.bool)fx("machine",p,r.targets);
        }
    },
    syjs_rust:{
        charlotte:true,forced:true,silent:true,firstDo:true,
        trigger:{global:["loseAfter","cardsDiscardAfter","loseAsyncAfter"]},
        filter(e,p){return p===game.players[0]&&moved(e).some(c=>c.storage?.syjsCraft&&get.position(c,true)==="d");},
        async content(event,e){for(const c of moved(e))if(c.storage?.syjsCraft&&get.position(c,true)==="d")attach(c,null);}
    },
    syjs_genius:{
        trigger:{global:["useCardToEnd","useCardAfter","roundStart"]},forced:true,marktext:"才",
        intro:{content:v=>"本轮已触发："+(v||[]).map(n=>get.translation(n)).join("、")},
        filter(e,p,n){
            if(n==="roundStart")return !!saved(p,"syjs_genius").length;
            if(!e.card||saved(p,"syjs_genius").includes(e.card.name)||e.all_excluded||e.syjsInvalid)return false;
            if(n==="useCardAfter"&&e.targets?.length)return false;
            return basic(e.card)||isTrick(e.card);
        },
        async content(event,e,p){
            if(event.triggername==="roundStart"){put(p,"syjs_genius",[],true);return;}
            const c=e.card;
            put(p,"syjs_genius",[...saved(p,"syjs_genius"),c.name],true);
            fx("genius",p,e.player,basic(c)?1:2);
            if(basic(c))await p.draw();
            else await p.gain(game.createCard2(c.name,get.suit(c),get.number(c),c.nature),"gain2");
        }
    },
    syjs_equal:{
        trigger:{global:"useCard2"},direct:true,
        filter(e,p){return p.countMark("syjs_equal_count")<2 && isTrick(e.card)&&(e.player===p||e.targets.includes(p))&&adjustTargets(e,p).length;},
        async content(event,e,p){
            keepTriggerLocal(event);
            const a=e.player;
            const [b]=await choose(p,adjustTargets(e,p),"墨录：选择与使用者互相参照的目标",
                t=>Math.max(equalValue(p,a,t),equalValue(p,t,a)));
            if(!b)return;
            const pair=(x,y)=>get.translation(x)+"→"+get.translation(y)+"（"+Math.min(y.hp,x.maxHp)+"体力，"+y.countCards("h")+"手牌）";
            const ab=equalValue(p,a,b),ba=equalValue(p,b,a);
            const n=await option(p,[pair(b,a),pair(a,b)],"墨录：调整箭头左侧角色",Math.max(ab,ba)<=0?2:ab>ba?1:0,true);
            if(n<0)return;
            const [t,ref]=n?[a,b]:[b,a];
            markForTurn(p,"syjs_equal_count");
            p.logSkill("syjs_equal",t);
            fx("equal",ref,t);
            const hand=ref.countCards("h");
            t.hp=Math.min(t.maxHp,ref.hp);
            t.update();
            await adjustHand(t,hand);
            if(inPlay(t)&&t.hp<1)await t.dying(e);
        }
    },
    syjs_equal_count:{charlotte:true,onremove:clearPublic},
    syjs_grotto:{
        trigger:{player:["loseAfter","gainAfter"],global:["loseAsyncAfter","equipAfter","addJudgeAfter","addToExpansionAfter"]},
        direct:true,
        filter(e,p){
            if(p.countMark("syjs_grotto_count")>=2||batch(e,p)<2||!_status.gameDrawed&&game.phaseNumber===0)return false;
            if(["lose","gain"].includes(e.name)&&["loseAsync","equip","addJudge","addToExpansion"].includes(e.getParent()?.name))return false;
            return true;
        },
        async content(event,e,p){
            const n=batch(e,p);
            const list=inpile(["trick","delay"]).map(fromLink);
            const [t]=await choose(p,candidates(p),"洞天：对一名手牌数相同的角色使用"+n+"次随机锦囊",t=>grottoValue(p,t,list));
            if(!t)return;
            markForTurn(p,"syjs_grotto_count");
            p.logSkill("syjs_grotto",t);
            fx("grotto",p,t,n);
            for(let i=0;i<n&&inPlay(t)&&inPlay(p);i++){
                const cs=inpile(["trick","delay"]).map(fromLink).filter(c=>hasRealTarget(p,c,t));
                if(!cs.length)break;
                await p.useCard(cs.randomGet(),[t],false);
            }
        }
    },
    syjs_grotto_count:{charlotte:true,onremove:clearPublic},
    syjs_adapt:{
        enable:["chooseToUse","chooseToRespond"],
        filter(e,p){return adaptCards(e,p).length>0;},
        hiddenCard(p,name){return ["basic","trick"].includes(get.type(name))&&p.hasCard(c=>p.countCards("hs",{name:get.name(c,p)})>=2,"hs");},
        chooseButton:{
            dialog(e,p){return ui.create.dialog("观玄：使用或打出至少两张同名牌响应",[adaptCards(e,p),"vcard"],"hidden");},
            check:b=>viewValue(_status.event.player,fromLink(b.link),false),
            backup(links){
                return localChoice({viewAs:{name:links[0][2],nature:links[0][3]},position:"hs",selectCard:[2,Infinity],complexCard:true},{
                    filterCard(c,p){return ui.selected.cards.length?get.name(c,p)===get.name(ui.selected.cards[0],p):p.countCards("hs",{name:get.name(c,p)})>=2;},
                    check:adaptPayment});
            },
            prompt(links){return "选择至少两张同名牌，当"+get.translation(fromLink(links[0]))+"响应";}
        },
        group:["syjs_adapt_save","syjs_adapt_fire"],
        ai:{order:2.8,result:{player:1},respondSha:true,respondShan:true,skillTagFilter:p=>p.hasCard(c=>p.countCards("hs",{name:get.name(c,p)})>=2,"hs")}
    },
    syjs_adapt_save:{forced:true,silent:true,trigger:{player:["useCardAfter","respondAfter"]},
        filter:e=>e.skill==="syjs_adapt_backup",
        async content(event,e,p){p.addMark("syjs_adapt_fire",e.cards.length,false);fx("adapt",p,p,e.cards.length);}
    },
    syjs_adapt_fire:{forced:true,silent:true,trigger:{player:"useCard1"},marktext:"玄",intro:{content:"下一张牌获得#个随机适用应变效果。"},
        filter:(e,p)=>p.hasMark("syjs_adapt_fire"),
        async content(event,e,p){
            keepTriggerLocal(event);
            const n=p.countMark("syjs_adapt_fire");consume(p,"syjs_adapt_fire");
            await applyAdapt(e,p,n);
        }
    }
};
