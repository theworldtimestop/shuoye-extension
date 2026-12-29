import {lib, game, get} from "noname";
import {choose, fx, inPlay, keepTriggerLocal} from "./common.js";
import {life} from "./strategy.js";

function repeatValue(p,t,c,count,score){
    if(count===1||score<=0)return score*count;
    let useful=count;
    if(get.tag(c,"damage")){
        const first=1+p.countMark("syjs_sky");
        useful=Math.max(1,1+life(t)-first);
    }else if(c.name==="tao")useful=Math.max(0,t.maxHp-t.hp);
    else if(c.name==="guohe")useful=t.countDiscardableCards(p,"hej");
    else if(c.name==="shunshou")useful=t.countGainableCards(p,"hej");
    else if(get.type(c)==="delay")useful=1;
    return Math.min(count,useful)*score;
}

const name = "syjs_jingubang";
export const staff = {
    fullskin:true, image:"ext:朔夜/image/card/syjs_jingubang.png",
    type:"equip", subtype:"equip1", derivation:"syjs_wukong",
    distance:{attackFrom:-1}, skills:["syjs_jingubang_skill"],
    ai:{equipValue:8}, equipDelay:false, loseDelay:false,
    async onEquip(event, trigger, player){
        lib.shuoyeEquipSync.track();
        fx("staffEquip",player,player);
    },
};

export const staffSkills = {
    syjs_jingubang_start:{
        trigger:{global:"phaseBefore",player:"enterGame"},firstDo:true,forced:true,silent:true,
        filter(e,p){
            return (e.name!=="phase"||game.phaseNumber===0)&&[p.name,p.name1,p.name2].includes("syjs_wukong")
                &&p.isIn()&&p.hasEquipableSlot(1)&&!p.getEquips(name).length;
        },
        async content(event,e,p){
            await p.equip(game.createCard2(name,"diamond",7));
        },
    },
    syjs_jingubang_skill:{
        group:"syjs_jingubang_return",
        equipSkill:true,trigger:{player:"useCard2"},direct:true,lastDo:true,
        filter(e){
            if(!e.targets?.length)return false;
            const info=get.info(e.card);
            return !info.notarget&&(e.targets.length>1||info.allowMultiple!==false);
        },
        async content(event,e,p){
            const {targets,card}=e, count=targets.length, focus=count>1;
            const choices=focus?targets.filter(inPlay):game.filterPlayer(t=>
                !targets.includes(t)&&lib.filter.targetEnabled2(card,p,t)&&lib.filter.targetInRange(card,p,t));
            if(!choices.length)return;
            const title="金箍棒 · 【"+get.translation(card.name)+"】";
            const prompt=focus?title+"改为仅对一个原目标结算"+get.cnNumber(count)+"次？":title+"额外选择一个目标？";
            const scores=new Map(choices.map(t=>[t,get.effect(t,card,p,p)]));
            const baseline=focus?choices.reduce((sum,t)=>sum+scores.get(t),0):0;
            keepTriggerLocal(event);
            const [target]=await choose(p,choices,prompt,t=>repeatValue(p,t,card,count,scores.get(t))-baseline);
            if(!choices.includes(target))return;
            p.logSkill("syjs_jingubang_skill",target);
            if(focus){
                // 只改变本次用牌的目标和结算次数，保留【破天】等按整张牌统计的事件。
                if(e.addedTargets?.length)e.addedTargets=[e.addedTargets[targets.indexOf(target)]];
                targets.splice(0,count,target);
                e.effectCount=(e.effectCount??1)*count;
                game.log(card,"改为仅对",target,"结算","#y"+get.cnNumber(count)+"次");
                fx("staffFocus",p,target,count);
            }else{
                targets.push(target);
                fx("staffSplit",p,targets);
            }
        },
    },
    syjs_jingubang_return:{
        equipSkill:true,trigger:{player:"loseBefore"},forced:true,silent:true,firstDo:true,
        filter(e,p){
            return p.isAlive()&&p.getCards("e",name).some(c=>e.cards.includes(c));
        },
        async content(event,e,p){
            // gain 本身会从装备区移出实体牌。放行这一步，其余移动在进牌堆前改道。
            if(e.type==="gain"&&e.getParent().player===p){
                fx("staffReturn",p,p);
                return;
            }
            const cards=p.getCards("e",name).filter(c=>e.cards.includes(c));
            e.cards.removeArray(cards);
            if(!e.cards.length)e.cancel();
            await p.gain(cards,"gain2");
        },
    },
};
