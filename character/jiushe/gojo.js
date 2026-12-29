import { game, get, lib } from "noname";
import { showPurple } from "./effects.js";
import { together } from "./impact.js";
import { hand, has, life, side, weak } from "./strategy.js";
import { keepTriggerLocal, fx, clearPublic, moved, consume, choose, option, all, inPlay, put, pid, isTrick, parent } from "./common.js";

function adjust(p, owner, key, n, expiry) {
    p.addTempSkill(key, { global: expiry });
    const id = pid(owner), values = {...p.storage[key]};
    values[id] = (values[id] || 0) + n;
    put(p, key, values, true);
}
function distance(key) {
    return {
        charlotte:true, onremove:clearPublic, marktext:key === "syjs_approach" ? "近" : "远",
        intro:{content(values) { return all().filter(t => values?.[pid(t)]).map(t => "至" +
            get.translation(t) + "的距离 " + (values[pid(t)] > 0 ? "+" : "") + values[pid(t)]).join("<br>"); }},
        mod:{globalFrom(p, t, n) { return n + (p.storage[key]?.[pid(t)] || 0); }},
    };
}
// 标识跟随实体，离开手牌时引擎会洗掉普通 gaintag，因此用实体上的位掩码作为真值。
const hue = c => c?.syjsHue || 0;
const purple = c => hue(c) === 3;
export function setHue(c,value) {
    if (!c) return;
    c.syjsHue = value;
    for (const name of ["syjs_azure","syjs_scarlet","syjs_purple"]) c.removeGaintag(name);
    if (value) c.addGaintag(["","syjs_azure","syjs_scarlet","syjs_purple"][value]);
}
function paint(cards, bit) {
    if (bit && !lib.skill.global.includes("syjs_colors")) game.addGlobalSkill("syjs_colors");
    game.broadcastAll(function (cs, bit) {
        for (const c of cs) if(c)lib.syjs.setHue(c,bit ? (c.syjsHue || 0) | bit : 0);
    }, cards, bit);
}
function donors(t) {
    return all().filter(p => p !== t && get.distance(t,p) === 1);
}
function reversePlan(p,t) {
    const near=donors(t), from=near.filter(a=>a.countCards("he"));
    const worth=a=>side(p,a)*(hand(a)<2 ? 1.4 : 1);
    // 随机移牌只算期望值。可见的异色标记有机会合成茈，不读别人的暗手牌。
    const fusion=(a,bit)=>3*a.countCards(a===p?"he":"e",c=>hue(c)===bit)/a.countCards("he");
    const take=from.length ? from.reduce((v,a)=>v+worth(t)-worth(a)+fusion(a,2),0) : -Infinity;
    const n=Math.min(near.length,t.countCards("he"));
    const give=n ? n*(near.reduce((v,a)=>v+worth(a),0)/near.length-worth(t)+fusion(t,1)) : -Infinity;
    return {take,give,value:Math.max(take,give)};
}
function bluePlan(p) {
    // 从座次最远的可攻击敌人往回看，路径外的敌人不白送牌。
    const path=new Set(), seats=all(), sha={name:"sha",isCard:true};
    const canStrike=has(p,"sha") && p.getCardUsable("sha")>0;
    if(canStrike){
        for(let a=p.previous,i=0;a&&a!==p&&i<seats.length;a=a.previous,i++){
            if(path.size || (side(p,a)<0 && p.canUse(sha,a) && get.effect(a,sha,p,p)>0))path.add(a);
        }
    }
    const splash=[...new Set([p.previous,p.next])].filter(a=>a&&a!==p)
        .reduce((v,a)=>v-side(p,a)*(life(a)<=2?3:1),0);
    return t=>{
        if(t===p)return life(p)>1 && splash>=0 && (splash>0 || !path.size) ? 2 : 0;
        const relation=side(p,t);
        if(relation<0 && path.has(t))return life(t)<=2 ? 5 : 3;
        if(relation>0 && !path.has(t) && !t.hasMark("syjs_azure_mark") && weak(t) && !hand(t))return 1;
        return 0;
    };
}
function ban(t) {
    if (inPlay(t)) t.addTempSkill("syjs_silence",{global:"phaseAfter"});
}
// 一张【杀】的一次命中只取一次快照。波及和本人有「苍」是两段独立伤害，画面按座位合并。
function blastPlan(p,path,neighbours){
    const marked=[],hits=[],seats=new Map();
    function add(t,n,splash=false){
        if(!inPlay(t))return;
        const powers=seats.get(t)||[0,0];
        powers[splash?1:0]=n;
        seats.set(t,powers);
        hits.push({t,n:t===p?1:n});
    }
    for(const t of path){
        if(!inPlay(t))continue;
        const count=t.countMark("syjs_azure_mark");
        if(!count)continue;
        marked.push([t,count]);
        add(t,2*count);
        if(t===p)for(const other of neighbours)add(other,2*count,true);
    }
    return {marked,hits,seats};
}

async function explode(event,p,plan){
    // 自己引爆必播茈，否则至少两名角色引爆。多枚标记和被波及的邻座不重复计人。
    if(!plan.seats.has(p)&&plan.marked.length===1){
        const [t,count]=plan.marked[0];
        fx("red",p,t);
        await t.damage(2*count,p,"nocard");
        consume(t,"syjs_azure_mark",Math.min(count,t.countMark("syjs_azure_mark")));
        return;
    }
    await showPurple(p,plan.seats);
    const events=plan.hits.map(({t,n})=>t.damage(n,p,"nocard").set("syjsBlast",t===p));
    await together(event,events,()=>{
        for(const [t,n] of plan.marked)consume(t,"syjs_azure_mark",Math.min(n,t.countMark("syjs_azure_mark")));
    });
}
export const gojo = {
    syjs_limit:{
        forced:true, trigger:{target:"useCardToTarget",player:"damageBegin4"},
        filter(e,p) {
            const from = e.name === "damage" ? e.source : e.player;
            return inPlay(from) && from !== p && get.distance(from,p) > 1;
        },
        async content(event,e,p) {
            const hit=e.name==="damage", from=hit?e.source:e.player;
            if (hit) e.cancel(); else e.getParent().excluded.add(p);
            adjust(from,p,"syjs_approach",-1,"roundStart");
            fx("limit",p,from);
        },
        ai:{effect:{target(c,p,t){
            if(p&&p!==t&&typeof c!=="string"&&get.distance(p,t)>1)return "zerotarget";
        }}},
    },
    syjs_approach:distance("syjs_approach"),
    syjs_reverse:{
        trigger:{player:"useCard2"}, direct:true,
        filter(e,p) {return e.targets?.some(t=>inPlay(t)&&donors(t).some(a=>a.countCards("he")||t.countCards("he")));},
        async content(event,e,p){
            keepTriggerLocal(event);
            const seats=e.targets.filter(t=>inPlay(t)&&donors(t).some(a=>a.countCards("he")||t.countCards("he")));
            const plans=new Map(seats.map(t=>[t,reversePlan(p,t)]));
            const [t]=await choose(p,seats,"反转：选择此牌的一个目标",t=>plans.get(t).value);
            if (!t) return;
            const near=donors(t), from=near.filter(a=>a.countCards("he"));
            const modes=[];
            if (from.length) modes.push("收牌·苍");
            if (t.countCards("he")) modes.push("给牌·赫");
            const plan=plans.get(t);
            const n=await option(p,modes,"反转：令"+get.translation(t)+"向距离为1的角色收牌或给牌",plan.give>plan.take?modes.length-1:0,true);
            if (n<0) return;
            const take=modes[n]==="收牌·苍";
            const pool=t.getCards("he");
            const moves=take?from.map(a=>[a,t,a.getCards("he").randomGet()]):
                near.randomGets(Math.min(pool.length,near.length)).map(a=>[t,a,pool.randomRemove()]);
            p.logSkill("syjs_reverse",t);
            fx("reverse",p,t,take?1:2);
            for (const [a,b,c] of moves) {
                if (!c || !inPlay(b) || get.owner(c)!==a) continue;
                await a.give(c,b);
                if (!get.owner(c)) continue;
                paint([c],take?1:2);
                if (purple(c) && inPlay(p) && p.hasSkill("syjs_violet")) {
                    const holder=get.owner(c);
                    fx("fusion",p,holder);
                    if (holder !== p) await p.gain(c,holder,"giveAuto");
                    if (get.owner(c)===p) paint([c],3);
                }
            }
        },
    },
    syjs_colors:{
        trigger:{global:["loseAfter","loseAsyncAfter","cardsDiscardAfter","gainAfter"]},
        forced:true, silent:true, charlotte:true,
        filter(e,p){return p===game.players[0] && moved(e).some(hue);},
        async content(event,e) {
            const list=moved(e).filter(hue);
            const gone=list.filter(c=>get.position(c,true)==="d");
            if(gone.length)paint(gone,0);
            for(const c of list) if(hue(c)&&get.position(c,true)==="h")paint([c],hue(c));
        }
    },
    syjs_violet:{
        mod:{
            cardname(c){if (purple(c)) return "sha";},
            cardnature(c){if (purple(c)) return false;},
            targetInRange(c){if (c.name==="sha" && (purple(c)||c.cards?.some(purple))) return true;}
        },
        trigger:{player:"useCard1"}, forced:true,
        filter(e){return e.card.name==="sha" && e.cards?.some(purple);},
        async content(event,e,p) {
            const x=1+p.countCards("hs",purple)+e.cards.filter(purple).length;
            e.syjsExponent=x;
            e.customArgs.default.shanRequired=x;
            fx("violet",p,e.targets,x);
            game.log(e.card,"需要",get.cnNumber(x),"张【闪】，伤害乘以","#y"+2**x);
        },
        group:"syjs_violet_hit",
    },
    syjs_violet_hit:{
        silent:true,forced:true,charlotte:true,trigger:{source:"damageBegin1"},priority:-50,
        filter(e){const u=parent(e,"useCard");return u?.syjsExponent && e.card===u.card && !e._lianhuan && !e.getParent()?.name?.includes("lianhuan");},
        async content(event,e){ e.num *= 2**parent(e,"useCard").syjsExponent; }
    },
    syjs_void:{
        enable:"phaseUse",usable:1,filterTarget:true,
        async content(event,e,p) {
            const t=event.target;
            fx("void",p,t);
            const n=t.maxHp-t.countCards("h");
            const draw=n>0?await t.draw(n).forResult():null;
            const amount=draw?.cards?.length??0;
            // 实际摸牌数决定体力流失。先禁用，使此次濒死也不能自行使用桃或酒。
            ban(t);
            if(inPlay(t)&&amount>0)await t.loseHp(amount);
        },
        ai:{order:11,result:{target(p,t){
            const n=Math.max(0,t.maxHp-hand(t));
            if(n>=t.hp)return -14;
            if(!n)return t.hasSkill("syjs_silence")||!p.hasCard(c=>get.tag(c,"damage"),"h")?0:-.6;
            return -(n+.6)/(t.hp-n);
        }}}
    },
    syjs_silence:{
        charlotte:true,mark:true,marktext:"禁",intro:{content:"本回合不能使用牌，仍可打出牌。"},
        mod:{
            cardEnabled(){return false;},
            cardSavable(){return false;},
            // 无懈询问先单独筛选有资格使用的人，避免联机时给被禁用者发空选框。
            wuxieEnabled(){return false;},
            wuxieJudgeEnabled(){return false;}
        }
    },
    syjs_infinity:{
        trigger:{target:"useCardToTarget"},forced:true,
        filter(e,p){return e.player!==p&&inPlay(e.player);},
        async content(event,e,p){
            adjust(e.player,p,"syjs_far",1,"phaseAfter");
            fx("infinity",p,e.player);
            if(get.distance(e.player,p)>e.player.getAttackRange())e.getParent().excluded.add(p);
        },
        ai:{effect:{target(c,p,t){
            if(p&&p!==t&&typeof c!=="string"&&["basic","trick","delay"].includes(get.type(c))&&
                get.distance(p,t)+1>p.getAttackRange())return "zerotarget";
        }}}
    },
    syjs_far:distance("syjs_far"),
    syjs_blue:{
        trigger:{player:"useCardToBegin"},direct:true,
        filter(e,p){return isTrick(e.card)&&!p.hasSkill("syjs_blue_used")&&!e.getParent().excluded?.includes(e.target);},
        async content(event,e,p) {
            keepTriggerLocal(event);
            const list=await choose(p,all(),"苍：令任意名角色各摸一张并获得一枚「苍」",bluePlan(p),false,[1,Infinity]);
            if(!list.length)return;
            p.addTempSkill("syjs_blue_used",{global:"phaseAfter"});
            p.logSkill("syjs_blue",list);
            fx("blue",p,list);
            for (const t of list.sortBySeat()) if(inPlay(t)){await t.draw();t.addMark("syjs_azure_mark",1,false);}
        }
    },
    syjs_blue_used:{charlotte:true},
    syjs_azure_mark:{charlotte:true,marktext:"苍",intro:{content:"逆时针路径上引爆时受到两倍于标记数的伤害。"}},
    syjs_red:{
        trigger:{source:"damageBegin1"}, forced:true,
        filter(e){return e.card?.name==="sha" && e.getParent()?.name==="sha";},
        async content(event,e){e.num++;},group:"syjs_red_path"
    },
    syjs_red_path:{
        trigger:{player:"shaHit"},forced:true,charlotte:true,
        async content(event,e,p){
            const t=e.target, path=[p];
            for(let a=p.next;a&&!path.includes(a)&&p!==t;a=a.next){path.push(a);if(a===t)break;}
            const neighbours=[...new Set([p.previous,p.next])].filter(a=>a&&a!==p);
            if(inPlay(t)&&t.countDiscardableCards(p,"he"))await p.discardPlayerCard(t,"he",true);
            const plan=blastPlan(p,path,neighbours);
            if(!plan.marked.length){fx("red",p,t);return;}
            await explode(event,p,plan);
        },
        group:"syjs_red_cap"
    },
    syjs_red_cap:{trigger:{player:"damageBegin4"},filter:e=>e.syjsBlast&&e.num>1,forced:true,silent:true,
        async content(event,e){e.num=1;}},
    syjs_harvest:{
        enable:"phaseUse",usable:1,filterTarget:true,selectTarget:[1,Infinity],multitarget:true,multiline:true,
        async content(event,e,p){
            const ts=event.targets.slice();
            fx("harvest",p,ts);
            await p.useCard({name:"wugu",isCard:true},ts.slice(),false);
            for(const t of ts)if(t!==p)ban(t);
        },
        ai:{order:12,result:{target(p,t){
            if(p===t)return 3;
            if(side(p,t)>=0||t.hasSkill("syjs_silence"))return 0;
            return has(p,"sha")&&p.inRange(t)&&life(t)<=4 ? -2 : 0;
        }}}
    },
};
