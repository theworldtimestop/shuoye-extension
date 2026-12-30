import { game, lib, get, ui, _status } from "noname";
import {meteorDamage, launchMeteor} from "./impact.js";
import { bestIndex, convertCost, hand, has, hitScore, recordValue, viewValue, weak } from "./strategy.js";
import {clearPublic, fx,consume,localChoice,put,saved,choose,all,cardKey,byKey,asLink,fromLink,cardMenu,markText,parent,noAnswer,inPlay } from "./common.js";

// 筋斗变化按当前两个牌堆的并集判断。花色不细分，各属性杀分开记录。
function unseen(p){
    const seen = new Set(saved(p,"syjs_transform")), result=[];
    for(const pile of [ui.cardPile,ui.discardPile]){
        if(!pile)continue;
        for(const c of pile.childNodes){
            if(!c.name||!lib.card[c.name]||get.type(c,false)==="equip")continue;
            const key=cardKey(c);
            if(!seen.has(key)){seen.add(key);result.push(asLink(byKey(key)));}
        }
    }
    return result;
}
function refreshSage(e){
    if(!game.online&&_status.connectMode){
        const p=e.player, complete=!unseen(p).length;
        if(p.storage.syjs_known!==complete)put(p,"syjs_known",complete);
    }
}
// 联机不传牌堆或未记录明细，只传可享受大圣的判定结果。
const complete=p=>game.online?!!p.storage.syjs_known:!unseen(p).length;
function ready(e,p){
    if(!p.countCards("hes")||p.countMark("syjs_changes")>p.countMark("syjs_kills"))return [];
    return saved(p,"syjs_transform").map(byKey).filter(c=>e.filterCard(c,p,e)).map(asLink);
}
export const traits=["体力上限","体力值","出杀次数","摸牌数","护甲","攻击距离","防御距离","用牌伤害","手牌上限"];
const levels=p=>p.storage.syjs_nine||Array(9).fill(0);
const gone=(p,i)=>levels(p)[i]<0;
const add=(p,i)=>Math.max(0,levels(p)[i]);
function value(p,i){
    switch(i){
        case 0:return p.maxHp;
        case 1:return Math.max(0,p.hp);
        case 2:{
            const n=p.getCardUsable("sha",true);
            return Number.isFinite(n)?Math.max(0,n):1+add(p,2);
        }
        case 3:return 2+add(p,3);
        case 4:return p.hujia||0;
        case 5:return p.getAttackRange();
        case 6:return Math.max(0,p.getGlobalTo());
        case 7:return 1+add(p,7);
        case 8:return p.getHandcardLimit();
    }
}
// 先比较能否收掉目标，再比较永久损失。出杀和射程已去掉一项时，另一项通常也可以舍弃。
function ninePick(p,ids,amounts) {
    const foes=all().filter(t=>t!==p && get.attitude(p,t)<0);
    const reserve=hand(p)>2 ? 3 : 1.8;
    const loss=[1000,500,gone(p,5) ? .4 : 5.5,8,p.hp<=2 ? 9 : 6,gone(p,2) ? .4 : 5.5,
        weak(p)?4:2.2,9,reserve];
    const scores=new Map();
    return ids[bestIndex(ids,i=>{
        const n=amounts[i];
        if(!scores.has(n))scores.set(n,Math.max(0,...foes.map(t=>hitScore(p,t,n,true))));
        return scores.get(n)-loss[i];
    })];
}
// 沿用无限手套的文字按钮面板。用原属性编号作 link，删掉前面的属性后仍能对准本项。
async function chooseTrait(p,ids){
    if(ids.length===1)return ids[0];
    const amounts=Object.fromEntries(ids.map(i=>[i,value(p,i)]));
    const pick=ninePick(p,ids,amounts);
    const buttons=ids.map(i=>[String(i),`<div class="popup text textbutton syjs-nine-option">${traits[i]}　${amounts[i]}点</div>`]);
    const result=await p.chooseButton(["九陨 · 选择一项归零并删除，数字为伤害量",[buttons,"textbutton"]],true,1)
        .set("syjsPick",String(pick)).set("ai",b=>b.link===_status.event.syjsPick?1:0).forResult();
    const link=String(result?.links?.[0]);
    return ids.find(i=>String(i)===link)??pick;
}
async function lastHit(p,data){
    if(!data?.victim||data.done||!inPlay(data.victim))return;
    data.done=true;
    const t=data.victim;
    t.addSkill("syjs_scorch");
    try{
        const hit=t.damage(data.amount,p,"nocard").set("syjsMeteor",true).set("forceDie",true);
        await meteorDamage(hit,p,data.index+1);
    }
    finally{t.removeSkill("syjs_scorch");}
}
export const myths={
    syjs_transform:{
        mark:true,marktext:"变",intro:{content(v,p){return "每回合可变化"+(1+p.countMark("syjs_kills"))+"次，已用"+p.countMark("syjs_changes")+"次。<br>"+markText((v||[]).map(byKey));}},
        trigger:{global:"phaseBegin",source:"dieAfter"},forced:true,
        filter(e,p){return e.name==="die"||unseen(p).length>0;},
        async content(event,e,p){
            if(e.name==="die"){p.addMark("syjs_kills",1,false);p.markSkill("syjs_transform");return;}
            const own=e.player===p, known=saved(p,"syjs_transform").map(byKey);
            const row=await cardMenu(p,unseen(p),"煞变：从牌堆和弃牌堆记录一个未记录的非装备牌名",true,c=>{
                let score=recordValue(p,c);
                if(!own && !has(p,c.name) && ["shan","wuxie","tao"].includes(c.name))score+=5;
                if(own && p.hasMark("syjs_sky") && get.tag(c,"damage") && score>0)score+=3;
                if(known.some(x=>x.name===c.name))score-=6;
                return score;
            });
            if(!row)return;
            put(p,"syjs_transform",[...saved(p,"syjs_transform"),cardKey(fromLink(row))],true);
            game.log(p,"记录了",fromLink(row));
            fx("transform",p,p,p.storage.syjs_transform.length);
            if(!unseen(p).length)fx("sage",p);
        },
        group:["syjs_change","syjs_change_cost"]
    },
    syjs_kills:{charlotte:true},syjs_changes:{charlotte:true,onremove:clearPublic},
    syjs_change_cost:{
        trigger:{player:["useCardBefore","respondBefore"]},firstDo:true,silent:true,forced:true,
        filter:e=>e.skill==="syjs_change_backup",
        async content(event,e,p){
            p.addTempSkill("syjs_changes",{global:"phaseAfter"});
            p.addMark("syjs_changes",1,false);
            p.markSkill("syjs_transform");
            fx("transform",p,e.targets,2);
        }
    },
    syjs_change:{
        enable:["chooseToUse","chooseToRespond"],
        filter(e,p){return ready(e,p).length>0;},
        hiddenCard(p,name){return p.countMark("syjs_changes")<=p.countMark("syjs_kills")&&p.countCards("hes")>0&&saved(p,"syjs_transform").some(k=>byKey(k).name===name);},
        chooseButton:{
            dialog(e,p){return ui.create.dialog("煞变",[ready(e,p),"vcard"],"hidden");},
            check(b){
                const p=_status.event.player,c=fromLink(b.link),phase=_status.event.getParent()?.type==="phase";
                const v=viewValue(p,c,phase);
                if(!phase||!v)return v;
                return v+(get.tag(c,"damage")&&p.hasMark("syjs_sky")?2:0)-(has(p,c.name)?2:0);
            },
            backup(links){
                return localChoice({viewAs:{name:links[0][2],nature:links[0][3]},filterCard:true,position:"hes"},
                    {check:convertCost});
            },
            prompt:links=>"将一张牌当"+get.translation(fromLink(links[0]))+"使用或打出"
        },
        ai:{order:4,result:{player:1},respondSha:true,respondShan:true,skillTagFilter(p,tag){return lib.skill.syjs_change.hiddenCard(p,tag==="respondSha"?"sha":"shan");}}
    },
    syjs_sky:{
        init(p){if([p.name,p.name1,p.name2].includes("syjs_wukong"))lib.syjs.primeStaff();},
        group:"syjs_jingubang_start",derivation:"syjs_jingubang_skill",
        trigger:{player:["useCard","useCardAfter"],source:"damageBegin1"},forced:true,silent:true,
        marktext:"破",intro:{content:"下次造成的第一段伤害+#"},
        filter(e,p,n){return n==="damageBegin1"?p.hasMark("syjs_sky")&&e.num>0:n==="useCardAfter"||!get.is.convertedCard(e.card);},
        async content(event,e,p){
            if(e.name==="damage"){
                const n=p.countMark("syjs_sky");
                consume(p,"syjs_sky");e.num+=n;
                fx("sky",p,e.player,n);
                return;
            }
            if(event.triggername==="useCard"){
                noAnswer(e);return;
            }
            const n=p.getHistory("sourceDamage",d=>d.card===e.card&&parent(d,"useCard")===e).reduce((n,d)=>n+d.num,0);
            if(n>0){
                // 阳间模式按整张牌只给一点护甲，满甲也固定摸伤害数减一。
                const yang=lib.shuoyeIf.qumoshi();
                const shield=Math.max(0,Math.min(yang?1:n,5-p.hujia));
                const draw=n-(yang?1:shield);
                if(shield>0)await p.changeHujia(shield,"gain",5);
                if(draw>0)await p.draw(draw);
                fx("sky",p,e.targets,n);
            }else p.addMark("syjs_sky",1);
        }
    },
    syjs_sage:{
        onChooseToUse:refreshSage,onChooseToRespond:refreshSage,
        group:"syjs_known",
        mod:{
            cardUsable(c,p){if(c.name==="jiu"&&complete(p))return Infinity;},
            targetInRange(c,p){if(c.name==="sha"&&complete(p))return true;}
        },
        trigger:{player:"useCard"},silent:true,forced:true,
        filter(e,p){return ["sha","jiu"].includes(e.card.name)&&!unseen(p).length;},
        async content(event,e,p){fx("sage",p,e.targets);}
    },
    syjs_known:{
        charlotte:true,forced:true,silent:true,lastDo:true,
        trigger:{global:["cardsDiscardAfter","cardsGotoPileAfter","gainAfter","loseAfter","loseAsyncAfter","addToExpansionAfter","phaseBegin"]},
        filter:(e,p)=>_status.connectMode&&!game.online&&p.storage.syjs_known!==complete(p),
        async content(event,e,p){refreshSage({player:p});}
    },
    syjs_nine:{
        trigger:{global:"roundStart",player:"phaseBegin"},forced:true,locked:true,forceDie:true,
        mark:true,marktext:"陨",intro:{markcount:(v,p)=>levels(p).filter(x=>x>=0).length,
            content:(v,p)=>traits.map((name,i)=>gone(p,i)?"<s>"+name+"</s>":name+" · "+value(p,i)).join("<br>")},
        filter:(e,p)=>levels(p).some(n=>n>=0),
        async content(event,e,p){
            const stage=levels(p).slice();
            if(event.triggername==="roundStart"){
                put(p,"syjs_nine",stage.map(x=>x<0?-1:x+1),true);
                fx("dawn",p,p,stage.filter(x=>x>=0).length);
                if(stage[0]>=0)await p.gainMaxHp(1);
                if(stage[1]>=0)await p.recover(1);
                if(stage[4]>=0)await p.changeHujia(1);
                return;
            }
            const ids=traits.map((s,i)=>i).filter(i=>stage[i]>=0);
            const i=await chooseTrait(p,ids),amount=value(p,i);
            stage[i]=-1;
            put(p,"syjs_nine",stage,true);
            game.log(p,"删除了","#y"+traits[i],"，减少了","#y"+amount);
            const data=event.syjsFall={index:i,amount};
            if(amount){
                const [victim]=await choose(p,all(),"九陨：可对一名角色造成"+amount+"点伤害，期间其无法回复体力",
                    t=>hitScore(p,t,amount,true));
                data.victim=victim;
            }
            if(i===0)await p.loseMaxHp(amount);
            else if(i===1&&amount>0)await p.loseHp(amount);
            else if(i===4&&amount>0)await p.changeHujia(-amount);
            await lastHit(p,data);
        },
        group:["syjs_nine_caps","syjs_nine_stats","syjs_nine_last"]
    },
    // 引擎按优先级从低至高应用 mod。删除后在普通装备和外部技能之后锁定终值。
    syjs_nine_caps:{
        charlotte:true,priority:10000,
        mod:{
            cardUsable(c,p,n){if(c.name==="sha")return gone(p,2)?0:n+add(p,2);},
            cardEnabled(c,p){if(c.name==="sha"&&gone(p,2)&&p.isPhaseUsing())return false;},
            attackRangeFinal(p,n){return gone(p,5)?0:n+add(p,5);},
            globalTo(from,t,n){
                if(!gone(t,6))return n+add(t,6);
                // globalTo 之后引擎还会加坐骑修正，提前抵消。保留出牌者的距离修正。
                const base=from===t?0:game.checkMod(from,t,get.distance(from,t,"pure"),"globalFrom",from);
                const bonus=t.getVCards("e",c=>!c.cards?.some(x=>ui.selected.cards.includes(x)))
                    .reduce((s,c)=>s+(get.info(c)?.distance?.globalTo||0),0);
                return base-bonus;
            },
            maxHandcardFinal(p,n){return gone(p,8)?0:n+add(p,8);}
        }
    },
    syjs_nine_stats:{
        trigger:{player:["phaseDrawBegin2","changeHujiaBegin","gainMaxHpBegin"],source:["damageBegin1","damageBegin4"]},
        forced:true,silent:true,lastDo:true,priority:-1000,
        filter(e,p,stage){
            // 成长加伤先于「泪」及白银狮子等限伤。已删除的用牌伤害仍在最后归零。
            if(e.name==="damage")return !!e.card&&!e.syjsMeteor&&
                (stage==="damageBegin1"?add(p,7)>0:gone(p,7))&&!!parent(e,"useCard");
            if(e.name==="phaseDraw")return !e.numFixed||gone(p,3);
            return e.num>0&&gone(p,e.name==="changeHujia"?4:0);
        },
        async content(event,e,p){
            if(e.name==="damage"){if(gone(p,7))e.cancel();else e.num+=add(p,7);}
            else if(e.name==="phaseDraw")e.num=gone(p,3)?0:e.num+add(p,3);
            else e.cancel();
        }
    },
    // 引擎通常在 die 的第二步先判胜。仅为本次自陨延后该次判胜，让死亡后的落雷有机会结算。
    syjs_nine_last:{
        trigger:{player:["dieBefore","die"]},silent:true,forced:true,forceDie:true,firstDo:true,
        filter(e){const data=parent(e,"syjs_nine")?.syjsFall;return !!data?.victim&&!data.done;},
        async content(event,e,p){
            if(event.triggername==="dieBefore"){
                if(!e.noDieAfter&&p.dieAfter){e.noDieAfter=true;e.syjsJudge=true;}
            }else{
                await lastHit(p,parent(e,"syjs_nine").syjsFall);
                if(e.syjsJudge&&!_status.over)await p.dieAfter(e.source);
            }
        }
    },
    // 先处理增减伤与防伤的询问，最后才让流光起飞。沿用受击者身上的临时技能。
    syjs_scorch_flight:{
        charlotte:true,silent:true,forced:true,lastDo:true,priority:-1000,
        trigger:{player:"damageBegin4"},
        filter:e=>e.syjsMeteor&&!e.unreal&&!e._cancelled&&e.num>0,
        async content(event,e){await launchMeteor(e);}
    },
    syjs_scorch:{
        charlotte:true,mark:true,marktext:"焚",intro:{content:"此次九陨及其濒死结算期间无法回复体力。"},
        group:"syjs_scorch_flight",
        trigger:{player:"recoverBefore"},silent:true,forced:true,firstDo:true,
        async content(event,e){e.cancel();},
        mod:{cardSavable(c,p,t){if(p===t)return false;}},
        ai:{norecover:true}
    }
};
