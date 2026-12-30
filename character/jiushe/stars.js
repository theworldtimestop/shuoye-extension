import { game, get, lib, ui, _status } from "noname";
import { useScore, keepTriggerLocal, fx, choose, put, saved, all, inPlay, option, noAnswer, artificial, rewrite, cardKey } from "./common.js";
import { learnable } from "./identity.js";
import { bestIndex, cost, hand, has, life, preferCard, side, skillWorth, weak } from "./strategy.js";

const winterPrompt="使用一张牌";

const line=p=>{
    const xs=p.getExpansions("syjs_together"), ids=saved(p,"syjs_order");
    return xs.slice().sort((a,b)=>ids.indexOf(a.cardid)-ids.indexOf(b.cardid));
};
async function place(p,cards){
    if(!cards.length)return;
    const evt=p.addToExpansion(cards,"give",p);
    evt.gaintag.add("syjs_together");
    await evt;
}
function arrange(p,cs){
    put(p,"syjs_order",cs.map(c=>c.cardid));
    p.markSkill("syjs_together");
}
function linePlan(p,old,cards){
    const pool=old.concat(cards);
    const remaining=all().filter(t=>t!==p&&!t.hasSkill("syjs_first_used"));
    const allies=remaining.reduce((sum,t)=>sum+side(p,t),0);
    const own=!p.hasSkill("syjs_first_used");
    const canAttack=cards.some(c=>get.tag(c,"damage")||["guohe","shunshou"].includes(c.name));
    const canHelp=cards.some(c=>get.type(c)==="equip"||["tao","wuzhong"].includes(c.name));
    const keep=new Map(pool.map(c=>[c,cost(p,c)]));
    // 首牌既影响还没出牌的其他人，也决定自己的底牌能否借隆冬再用一次。
    const score=c=>{
        let v=-.42*keep.get(c);
        if(["shan","wuxie"].includes(c.name))v-=2*allies+(own?4:0);
        else if(["tao","wuzhong"].includes(c.name)){
            v+=allies*1.8;
            if(own&&canHelp)v+=c.name==="wuzhong"?6:p.isDamaged()?5:0;
        }else if(get.tag(c,"damage"))v+=own&&canAttack?4:0;
        else if(["guohe","shunshou"].includes(c.name))v+=own&&canAttack?3:0;
        else if(get.type(c)==="equip"||get.type(c)==="delay")v-=2;
        if(!old.includes(c)&&weak(p)&&["tao","shan","jiu"].includes(c.name))v-=6;
        return v;
    };
    const first=pool[bestIndex(pool,score)];
    const rest=pool.filter(c=>c!==first).sort((a,b)=>keep.get(a)-keep.get(b));
    return [first,...rest.slice(0,old.length-1)].map(c=>c.cardid);
}
const rows=p=>p.getExpansions("syjs_delay");
function delayDeck(){
    const piles=[...ui.cardPile.childNodes,...ui.discardPile.childNodes,...all().flatMap(t=>t.getCards("hej"))];
    return piles.filter(c=>get.type(c,false)==="delay");
}
function delayValue(t,c) {
    if(!t.canAddJudge(c))return 0;
    if(c.name==="lebu")return 3+Math.min(4,hand(t))*.6;
    if(c.name==="bingliang")return hand(t)<3?4:2;
    if(c.name==="shandian")return life(t)<=3?2:1;
    return Math.max(.1,-get.effect(t,c,t,t));
}
function delayPlan(t,queue,left) {
    const cards=queue.slice().sort((a,b)=>delayValue(t,b)-delayValue(t,a));
    const chosen=[], names=new Set();
    for(const c of cards){
        if(names.has(c.name))continue;
        chosen.push(c.cardid);names.add(c.name);
        if(chosen.length>=Math.ceil(queue.length/left))break;
    }
    return chosen;
}
async function divide(p,ts,cs){
    // 每个入选者保底一张，其余由两仪式分配，不要求全场有份。
    const queue=cs.slice();
    for(let i=0;i<ts.length;i++){
        const t=ts[i],max=queue.length-(ts.length-i-1);
        let group=queue.slice();
        if(i!==ts.length-1) {
            const r=await p.chooseButton(["空之境界：分给"+get.translation(t)+"至少一张延时锦囊",queue],[1,max],true)
                .set("syjsDelay",delayPlan(t,queue,ts.length-i))
                .set("ai",b=>_status.event.syjsDelay.includes(b.link.cardid)?1:0).forResult();
            group=r.links||[queue[0]];
        }
        queue.removeArray(group);
        if(!inPlay(t))continue;
        const add=t.addToExpansion(group,"giveAuto");
        add.gaintag.add("syjs_delay");
        await add;t.addSkill("syjs_delay");t.markSkill("syjs_delay");
    }
}
async function selectAbility(who,owner,skills,action){
    if(skills.length===1)return skills[0];
    const names=skills.map(s=>get.translation(s));
    const opts=skills.map((s,i)=>names[i]+"："+get.skillInfoTranslation(s,owner));
    const best=bestIndex(skills,s=>(who===owner?-1:1)*skillWorth(who,s));
    const r=await who.chooseControl(skills).set("choiceList",opts).set("prompt",action)
        .set("choice",best).set("ai",()=>_status.event.choice).forResult();
    return skills.includes(r.control)?r.control:skills[0];
}
function eyeChoice(e,p) {
    const t=e.player, skills=learnable(t), relation=side(p,t);
    if(!skills.length)return relation<0;
    // 对手能选择弃掉最便宜的技能回满血，残血时尤其要避免帮倒忙。
    const least=Math.min(...skills.map(s=>skillWorth(t,s)));
    const heal=t.hasSkillTag("norecover")||t.hasSkill("syjs_drop") ? 0 : t.maxHp-t.hp;
    if(relation>0)return heal>=2 && (weak(t)||least<1.5);
    return relation<0 && least>.1 && (heal===0 || least>heal*2);
}
function acquireValue(p,t) {
    const choices=learnable(t).filter(s=>!p.hasSkill(s));
    return Math.max(-Infinity,...choices.map(s=>skillWorth(p,s)));
}
function tradeSkill(p,own,others) {
    // 选择先失去体力必须有现实的自救手段，不能指望随机队友出桃。
    const safe=p.hasSkill("syjs_together") && line(p).length || p.hp===1 && (has(p,"tao")||has(p,"jiu"));
    if(!safe || p.hasSkillTag("norecover") || p.hasSkill("syjs_drop"))return 0;
    const gain=Math.max(...others.map(t=>acquireValue(p,t)));
    const loss=Math.min(...own.map(s=>skillWorth(p,s)));
    return gain>0 && gain+loss>p.maxHp+1 ? 1 : 0;
}
function petalValue(p,t,c) {
    if(side(p,t)>=0)return 0;
    const hit=get.tag(c,"damage");
    if(!hit && p.hasCard(x=>get.tag(x,"damage")&&p.canUse(x,t),"h"))return 0;
    return Math.max(0,get.effect(t,c,p,p))+(hit?3:0)+3/Math.max(1,life(t));
}
export const stars={
    syjs_together:{
        trigger:{global:"phaseBefore",player:"enterGame"},forced:true,
        filter:(e,p)=>!p.storage.syjs_order&&(e.name!=="phase"||game.phaseNumber===0),
        async content(event,e,p){
            const cs=get.cards(3);
            const next=p.addToExpansion(cs,"gain2");
            next.gaintag.add("syjs_together");await next;
            arrange(p,cs);fx("together",p,all());
        },
        onremove:true,marktext:"偕",intro:{markcount:"expansion",
            mark(dialog,v,p){const cs=line(p);if(cs.length){dialog.addText("本轮首牌 · "+get.translation(cs[0]));dialog.addSmall(cs);}else dialog.addText("已无偕行牌");}},
        group:["syjs_reorder","syjs_first","syjs_rescue","syjs_round_reset"]
    },
    syjs_reorder:{
        trigger:{player:"phaseBegin"},direct:true,
        filter:(e,p)=>line(p).length&&(line(p).length>1||p.countCards("h")),
        async content(event,e,p){
            const old=line(p),cards=p.getCards("h");
            const r=await p.chooseToMove("偕行：左起第一张决定首牌，可换牌或重排")
                .set("list",[["偕行",old],["手牌",cards]])
                .set("syjsLine",linePlan(p,old,cards))
                .set("filterMove",(from,to)=>typeof to!=="number")
                .set("processAI",list=>{
                    const pool=list[0][1].concat(list[1][1]);
                    const row=_status.event.syjsLine.map(id=>pool.find(c=>c.cardid===id));
                    return [row,pool.filter(c=>!row.includes(c))];
                }).forResult();
            if(!r.bool)return;
            const cs=r.moved[0];
            if(cs.length!==old.length)return;
            const give=cs.filter(c=>!old.includes(c)), take=old.filter(c=>!cs.includes(c));
            if(give.length!==take.length)return;
            p.logSkill("syjs_together");await place(p,give);
            if(take.length)await p.gain(take,"gain2");
            arrange(p,cs);fx("together",p,p);
        }
    },
    syjs_round_reset:{trigger:{global:"roundStart"},firstDo:true,silent:true,forced:true,
        async content(){for(const t of all())if(t.hasSkill("syjs_first_used"))t.removeSkill("syjs_first_used");}},
    syjs_first_used:{charlotte:true},
    syjs_first:{
        trigger:{global:"useCard0"},firstDo:true,priority:70,forced:true,silent:true,
        filter(e,p){return !e.player.hasSkill("syjs_first_used")&&line(p).length>0;},
        async content(event,e,p){
            const top=line(p)[0];
            e.player.addTempSkill("syjs_first_used",{global:"roundStart"});
            if(cardKey(e.card)===cardKey(top))return;
            p.logSkill("syjs_together",e.player);
            const original=e.card.name;
            rewrite(e,top);
            // 响应已交出，视为不匹配时让请求方拿到失败结果。
            if(e.syjsInvalid && ["shan","wuxie"].includes(original)) e.result={bool:false};
            fx("together",p,e.player,2);
        }
    },
    syjs_rescue:{
        trigger:{player:"dying"},forced:true,priority:15,
        filter:(e,p)=>p.hp<1&&line(p).length>0,
        async content(event,e,p){
            const cs=line(p);
            const r=await preferCard(p.chooseButton(["偕行：取回一张并将体力回复至1",cs],true),cs,
                c=>cost(p,c)+(["tao","shan","jiu"].includes(c.name)?5:0)).forResult();
            const c=r.links?.[0]||cs[0];
            arrange(p,cs.filter(a=>a!==c));
            fx("restore",p);
            await p.gain(c,"gain2");
            if(p.hp<1)await p.recover(1-p.hp);
        }
    },
    syjs_winter:{
        trigger:{player:"useCardAfter",target:"useCardToTargeted"},forced:true,
        filter(e,p,n){
            if(n==="useCardToTargeted")return artificial(e);
            return e.cards?.length&&e.cards.some(c=>cardKey(c)!==cardKey(e.syjsView||e.card));
        },
        async content(event,e,p){
            keepTriggerLocal(event);
            fx("winter",p,e.player===p?e.targets:e.player);
            if(event.triggername==="useCardToTargeted"){
                await p.draw();
                const r=await p.chooseCard("hs",winterPrompt,function(c,p){
                    return p.hasUseTarget(c,false,false);
                }).set("ai",c=>{
                    const p=_status.event.player, v=p.getUseValue(c,false,false);
                    if(!(v>0))return 0;
                    if(get.name(c,p)==="tao"&&p.hp<=2)return v+10;
                    if(get.name(c,p)==="jiu"&&p.hp<=1)return 0;
                    return v-Math.max(0,get.value(c,p)-5)*.4;
                }).forResult();
                if(r.bool)await p.chooseUseTarget(r.cards[0],true,false,"nodistance",winterPrompt).set("ai",useScore);
                return;
            }
            // 每张底牌都另视为使用。先记下各牌的牌面，追加事件不传实体，
            // 即使其已成为装备、延时锦囊或被其他技能获得，也不移动或复用实体。
            const originals=e.cards.map(({name,nature,suit,number})=>({name,nature,suit,number,isCard:true}));
            for(const original of originals){
                if(!inPlay(p))break;
                if(!p.hasUseTarget(original,null,true))continue;
                await p.chooseUseTarget(original,true,winterPrompt).set("ai",useScore);
            }
        }
    },
    syjs_petal:{
        trigger:{player:"useCard2"},direct:true,usable:1,
        filter:e=>e.targets?.some(inPlay),
        async content(event,e,p){
            keepTriggerLocal(event);
            const [t]=await choose(p,e.targets.filter(inPlay),"末那识·十六夜残花：令此牌不可响应，并选择一名目标进行【兽之七冠】判定",t=>petalValue(p,t,e.card));
            if(!t){p.getStat("triggerSkill").syjs_petal--;return;}
            p.logSkill("syjs_petal",t);noAnswer(e);
            fx("petal",p,t);
            const r=await t.judge("兽之七冠",lib.card.shuoye_shouzhizhiguan.judge).forResult();
            if(!inPlay(t))return;
            if(r.bool){if(r.card&&!get.owner(r.card))await t.gain(r.card,"gain2");}
            else await t.damage(1,"fire","nosource","nocard");
        }
    },
    syjs_eye:{
        trigger:{global:"judgeFixing"},usable:1,
        filter(e){return inPlay(e.player)&&(learnable(e.player).length||all().some(a=>a!==e.player&&learnable(a).length));},
        check:eyeChoice,
        logTarget:"player",
        async content(event,e,p){
            const t=e.player;
            const own=learnable(t),others=all().filter(a=>a!==t&&learnable(a).length);
            fx("eye",p,t);
            const n=!own.length?1:!others.length?0:await option(t,["失去技能并回满体力","失去全部体力，存活后获得技能"],"唯识·直死之魔眼：选择一项",tradeSkill(t,own,others));
            if(n===0){
                const s=await selectAbility(t,t,own,"失去一个技能");
                await t.removeSkills(s);
                if(t.isDamaged())await t.recover(t.maxHp-t.hp);
            }else {
                if(t.hp>0)await t.loseHp(t.hp);
                if(!inPlay(t))return;
                const [a]=await choose(t,all().filter(a=>a!==t&&learnable(a).some(s=>!t.hasSkill(s))),"选择获得谁的一个技能",a=>acquireValue(t,a),true);
                if(a)await t.addSkills(await selectAbility(t,a,learnable(a).filter(s=>!t.hasSkill(s)),"获得一个技能"));
            }
        }
    },
    syjs_border:{
        trigger:{player:"phaseBegin"},limited:true,direct:true,skillAnimation:true,animationColor:"water",
        filter:(e,p)=>!p.awakenedSkills.includes("syjs_border")&&delayDeck().length>0,
        async content(event,e,p){
            const cs=delayDeck();
            const ts=await choose(p,all(),"无垢识·空之境界：将"+cs.length+"张延时锦囊分给所选角色",
                t=>-side(p,t)*Math.max(...cs.map(c=>delayValue(t,c)))*(p.inRange(t)?1.5:1),false,[1,Math.min(cs.length,game.players.length)]);
            if(!ts.length)return;
            p.awakenSkill("syjs_border");
            // 本体只在房主禁用技能，客机未收到下一次选牌事件前也应立即显示已使用。
            game.broadcast(function(who){who.awakenSkill("syjs_border",true);},p);
            p.logSkill("syjs_border",ts);
            fx("border",p,ts);
            await divide(p,ts,cs);
            p.addSkill("syjs_border_use");
        }
    },
    syjs_delay:{charlotte:true,marktext:"境",intro:{content:"expansion",markcount:"expansion"},onremove:true},
    syjs_border_use:{
        // 限定技已失效，独立保留后续延时锦囊的结算，不作为第二个可获得的技能。
        charlotte:true,nopop:true,silent:true,
        trigger:{player:"useCardToPlayered"},forced:true,filter:e=>rows(e.target).some(c=>e.target.canAddJudge(c)),
        async content(event,e,p){
            const t=e.target,cs=rows(t).filter(c=>t.canAddJudge(c));
            const c=cs.length===1?cs[0]:(await preferCard(t.chooseButton(["空之境界：对自己使用一张延时锦囊",cs],true),
                cs,c=>-delayValue(t,c)).forResult()).links?.[0];
            if(c&&t.canAddJudge(c)){fx("border",p,t,1);await t.useCard(c,t,false);}
            if(!rows(t).length)t.removeSkill("syjs_delay");
        }
    }
};
