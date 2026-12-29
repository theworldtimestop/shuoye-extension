import { lib, game, get, _status } from "noname";
import { bestIndex, cost, hand, has, hitScore, life, preferCard, side, weak } from "./strategy.js";
import { keepTriggerLocal, clearPublic, all, inPlay, fx, choose, option, converted, markForTurn, inpile, fromLink, hasRealTarget } from "./common.js";

function exchange(from, to) {
    return {
        enable:["chooseToUse","chooseToRespond"],position:"hs",
        filterCard:{name:from},viewAs:{name:to},
        viewAsFilter(p){return p.countCards("hs",{name:from})>0;},
        prompt:"将一张"+get.translation(from)+"当"+get.translation(to)+"使用或打出",
        check(c){
            const p=_status.event.player;
            if(to==="shan" || _status.event.type!=="phase")return 15-get.value(c,p);
            // 留下的杀也能当闪。没有替代防御时，不轻易交出最后的闪。
            if(weak(p)&&p.countCards("hs","shan")===1&&!has(p,"sha")&&
                !game.hasPlayer(t=>side(p,t)<0&&life(t)<=1+p.countMark("syjs_river_boost")&&p.inRange(t)))return 0;
            return 10-get.value(c,p);
        },
        ai:{[to==="sha"?"respondSha":"respondShan"]:true,skillTagFilter(p){return p.hasCard({name:from},"hs");},
            order:to==="sha"?5.5:2,useful:-1,value:-1},
    };
}
function responded(e){
    return e.targets?.some(t=>["useCard","respond"].some(k=>t.getHistory(k,r=>r.respondTo?.[1]===e.card).length));
}
const armor=async t=>{if(inPlay(t)&&t.hujia<5)await t.changeHujia(1,"gain",5);};

function returnArmor(e,p,timing) {
    if(p.hujia>1 || p.hp>=3)return true;
    if(p.hp<=1 && !has(p,"tao") && !has(p,"jiu"))return false;
    // 还虚在回合开始能立刻多摸牌；回合末要先扛过其他人的一轮。
    if(timing==="phaseEnd")return has(p,"shan") && p.hp>1;
    return !p.hasMark("syjs_return") || has(p,"sha") || has(p,"shan");
}
function zones(p,t) {
    return ["e","h"].filter(z=>p.countCards(z)||t.countCards(z));
}
// 脉动由对方选区域。预测时用手牌数量，轮到本人选区域时才计入自己的手牌质量。
function exchangeValue(viewer,p,t,z) {
    const count=q=>q.countCards(z);
    const worth=q=>z==="h"&&q!==viewer ? count(q) :
        q.getCards(z).reduce((sum,c)=>sum+Math.min(2.5,Math.max(.2,cost(q,c)/5)),0);
    const mine=worth(p), theirs=worth(t), excess=Math.max(0,count(p)-count(t));
    const keep=excess ? mine*count(t)/count(p) : mine;
    const danger=excess*1.9+(excess>=life(t)&&excess?5:0);
    return side(viewer,p)*(theirs-mine)+side(viewer,t)*(keep-theirs-danger);
}
function pulseTarget(p,t) {
    const scores=zones(p,t).map(z=>exchangeValue(p,p,t,z));
    return side(p,t)<0 ? Math.min(...scores) : Math.max(...scores);
}
export const warriors={
    syjs_swap:{group:["syjs_as_sha","syjs_as_shan"]},
    syjs_as_sha:exchange("shan","sha"),
    syjs_as_shan:exchange("sha","shan"),
    syjs_river:{
        trigger:{player:["useCardAfter","respondAfter"]},forced:true,
        filter:converted,
        async content(event,e,p){
            keepTriggerLocal(event);
            const answered=responded(e);
            if(e.skill==="syjs_as_sha"||e.skill==="syjs_as_shan")fx("swap",p,e.targets||e.respondTo?.[0]);
            fx("river",p,answered?p:e.targets,answered?1:2);
            if(answered){await p.changeHujia(1);return;}
            await p.draw();
            markForTurn(p,"syjs_river_boost");
            await p.chooseToUse({prompt:"潇湘：可使用一张牌",filterCard:lib.filter.filterCard,filterTarget:lib.filter.filterTarget});
        }
    },
    syjs_river_boost:{
        charlotte:true,mark:true,marktext:"湘",intro:{content:"本回合造成的伤害+#"},onremove:clearPublic,
        trigger:{source:"damageBegin1"},forced:true,silent:true,
        async content(event,e,p){e.num+=p.countMark("syjs_river_boost");}
    },
    syjs_yin:{
        zhuanhuanji:true,mark:true,marktext:"☯",
        intro:{content(v){return v?"阴 · 获得牌后，对一名角色造成1点伤害。":"阳 · 受到伤害后，令一名角色摸一张牌。";}},
        trigger:{player:["damageEnd","gainAfter"],global:"loseAsyncAfter"},direct:true,
        filter(e,p){
            return e.name==="damage"?!p.storage.syjs_yin:!!p.storage.syjs_yin&&e.getg(p).length>0;
        },
        async content(event,e,p){
            const yin=!!p.storage.syjs_yin;
            const seats=all(), follow=!yin&&seats.some(t=>hitScore(p,t)>0);
            const [t]=await choose(p,seats,yin?"一念·阴：对一名角色造成1点伤害":"一念·阳：令一名角色摸一张牌",
                t=>yin?hitScore(p,t):side(p,t)*(1+Number(!hand(t))*2+Number(weak(t))+(p===t?(follow?5:.5):0)));
            if(!t)return;
            p.logSkill("syjs_yin",t);
            p.changeZhuanhuanji("syjs_yin");
            p.markSkill("syjs_yin",true);
            fx("yin",p,t,yin?2:1);
            if(yin)await t.damage(1,p,"nocard");
            else await t.draw();
        },
        ai:{maixie:true,effect:{target(c,p,t){
            if(get.tag(c,"damage")&&!t.storage.syjs_yin&&life(t)>2)return .72;
        }}}
    },
    syjs_flood:{
        trigger:{player:"phaseBegin"},forced:true,
        async content(event,e,p){
            fx("flood",p);
            const name="shuoye_lx_shuiyan";
            await p.gain(get.cardPile2(name)||game.createCard2(name),"gain2");
        },derivation:"syjs_flood_faq"
    },
    syjs_flood_faq:{charlotte:true,nopop:true},
    syjs_octet:{
        trigger:{global:["phaseBefore"],player:["enterGame","damageBegin3"],source:"damageBegin1"},forced:true,
        filter(e){return e.name!=="phase"||game.phaseNumber===0;},
        async content(event,e,p){
            if(e.name==="damage"){e.num++;return;}
            fx("octet",p,all());
            for(const a of all().sortBySeat())await armor(a);
        },group:"syjs_octet_armor",
        ai:{effect:{target(c,p,t){if(get.tag(c,"damage"))return life(t)<=2 ? 1.75 : 1.15;}}}
    },
    syjs_octet_armor:{
        trigger:{global:"damageEnd"},forced:true,silent:true,
        filter(e,p){return e.source===p||e.player===p;},
        async content(event,e,p) {
            const ts=[...new Set([e.source,e.player])].filter(inPlay);
            fx("octet",p,ts,2);
            for(const a of ts)await armor(a);
        }
    },
    syjs_return:{
        trigger:{player:["phaseBegin","phaseEnd"]},filter:(e,p)=>p.hujia>0,
        prompt2:"失去1点护甲，本局摸牌阶段摸牌数、出杀次数、造成的伤害各+1。",
        check:returnArmor,
        marktext:"虚",intro:{content:"摸牌阶段摸牌数、出杀次数、造成伤害各+#"},
        async content(event,e,p){
            await p.changeHujia(-1);
            p.addMark("syjs_return",1);
            fx("return",p,p,p.countMark("syjs_return"));
        },mod:{cardUsable(c,p,n){if(c.name==="sha")return n+p.countMark("syjs_return");}},
        group:"syjs_return_buff"
    },
    syjs_return_buff:{trigger:{source:"damageBegin1",player:"phaseDrawBegin2"},forced:true,silent:true,
        filter:(e,p)=>!e.numFixed&&p.hasMark("syjs_return"),
        async content(event,e,p){e.num+=p.countMark("syjs_return");}
    },
    syjs_summon:{
        trigger:{player:"useCardToPlayered"},filter:(e,p)=>e.card.name==="sha"&&e.target!==p,
        check:(e,p)=>side(p,e.target)<0&&get.damageEffect(e.target,e.target,p)>0,logTarget:"target",
        async content(event,e,p){
            const t=e.target;
            fx("summon",p,t);
            await t.useCard({name:"sha",isCard:true},t,false);
            if(t.getHistory("damage",d=>d.source===t).length)e.getParent().directHit.add(t);
        },
        group:["syjs_summon_ban","syjs_summon_track"],
    },
    syjs_summon_track:{trigger:{global:"damageEnd"},forced:true,silent:true,
        filter:e=>e.source===e.player,async content(event,e){e.player.addTempSkill("syjs_selfhit",{global:"phaseAfter"});}},
    syjs_selfhit:{charlotte:true,mark:true,marktext:"反",intro:{content:()=>"本回合已对自己造成伤害，不能响应"+lib.syjs.links.summon+"持有者的牌。"}},
    syjs_summon_ban:{trigger:{player:"useCard"},forced:true,silent:true,
        async content(event,e){e.directHit.addArray(all().filter(t=>t.hasSkill("syjs_selfhit")||t.getHistory("damage",d=>d.source===t).length));}},
    syjs_paradise:{
        forced:true,mod:{targetEnabled(c,from,t){if(from!==t&&!t.inRange(from))return false;}},
        trigger:{player:["phaseBegin","equipAfter"]},silent:true,
        async content(event,e,p){fx("paradise",p,p);}
    },
    syjs_pulse:{
        trigger:{player:"phaseBegin"},forced:true,
        filter:(e,p)=>game.hasPlayer(t=>t!==p&&(t.countCards("he")||p.countCards("he"))),
        async content(event,e,p){
            const [t]=await choose(p,all().filter(t=>t!==p&&(t.countCards("he")||p.countCards("he"))),
                "脉动：选择一名角色，令其选择交换的区域",t=>pulseTarget(p,t),true);
            if(!t)return;
            const areas=zones(p,t);
            const delta=z=>t.countCards(z)-p.countCards(z);
            const j=await option(t,areas.map(z=>z==="e"?"交换装备区":"交换手牌"),"脉动：与你交换后，超出其数量的牌将转化为伤害牌对自己使用",
                bestIndex(areas,z=>exchangeValue(t,p,t,z)));
            const z=areas[j];
            fx("pulse",p,t);
            if(z==="h")await p.swapHandcards(t);
            else await p.swapEquip(t);
            // 按交换后的差值依次使用，每张底牌只处理一次，避免回收同一张牌的循环。
            const pool=t.getCards(z).slice();
            while(inPlay(t)&&inPlay(p)&&delta(z)>0){
                const left=pool.filter(c=>t.getCards(z).includes(c));
                if(!left.length)break;
                const cs=inpile(["basic","trick"]).map(fromLink).filter(c=>get.tag(c,"damage")&&
                    !lib.card[c.name].filterAddedTarget && (c.name==="sha"||c.name==="juedou"||c.name==="nanman"||c.name==="wanjian"||c.name==="huogong"||hasRealTarget(t,c,t,false)));
                if(!cs.length)break;
                const r=await preferCard(t.chooseButton(["脉动：选择一张转化为随机伤害牌对自己使用",left],true),
                    left,c=>-cost(t,c)).forResult();
                const c=r.links?.[0]||left[0];
                pool.remove(c);
                const v=cs.randomGet();
                delete v.isCard;
                fx("summon",p,t,2);
                await t.useCard(v,[c],[t],false);
            }
        }
    }
};
