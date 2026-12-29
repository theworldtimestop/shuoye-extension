import { game, lib, get, ui, _status } from "noname";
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
    const cs=get.cards(n);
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
    const n=t===p?1:await option(t,["弃置泪并交出1点体力上限","交出全部泪"],"碧海潮生：泪已达到体力上限",t.maxHp>2&&total.length>4?0:1);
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
function windTargets(p,c){
    return all().filter(t=>hasRealTarget(p,c,t));
}
export const ocean={
    syjs_dream:{
        trigger:{player:"enterGame",global:"phaseBefore"},forced:true,
        filter:(e,p)=>(e.name!=="phase"||game.phaseNumber===0)&&!p.storage.syjs_faceup,
        async content(event,e,p){
            put(p,"syjs_faceup",[]);
            await water(p,8);
            fx("dream",p,all(),8);
            await p.viewCards("浮生若梦：暗置的八张【水】",waters(p));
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
        enable:"phaseUse",usable:1,
        filter(e,p){return owners().length>0&&p.countCards("hes")>0&&inpile().some(x=>windTargets(p,fromLink(x)).length);},
        chooseButton:{
            dialog(e,p){return ui.create.dialog("扶摇：选择一种基本牌或普通锦囊牌",[inpile().filter(x=>windTargets(p,fromLink(x)).length),"vcard"],"hidden");},
            check(b){const p=_status.event.player,c={name:b.link[2],nature:b.link[3]};return p.getUseValue(c);},
            backup(links){
                return localChoice({position:"hes",filterCard:true,selectCard:1,popname:true,
                    viewAs:{name:links[0][2],nature:links[0][3]},selectTarget:1},{
                    filterTarget(c,p,t){return lib.filter.targetEnabled(c,p,t)&&lib.filter.targetInRange(c,p,t);},
                    check:c=>7-get.value(c)
                });
            },prompt:links=>"扶摇：将一张牌当【"+get.translation(fromLink(links[0]))+"】对一名角色使用"
        },ai:{order:4,result:{player:1}}
    },
    syjs_wind_fx:{
        trigger:{global:"useCard0"},forced:true,silent:true,
        filter:e=>e.skill==="syjs_wind_backup",
        async content(event,e){fx("wind",e.player,e.targets);}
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
                const [t]=await choose(p,targets,"浮生若梦：选择【"+get.translation(name)+"】的一个目标（剩余"+(left-i)+"次）",t=>Math.abs(get.effect(t,e.card,e.player,p))+.01);
                if(!t)break;
                const best=get.effect(t,e.card,e.player,p)<0||response?1:0;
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
                const r=await t.chooseCard("he",true,"碧海潮生：将一张牌置为【泪】").set("ai",c=>7-get.value(c)).forResult();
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
            const [t]=await choose(p,all(),"洛水惊鸿：失去1点体力上限，令一名角色获得不屈并调整上限",t=>t===p||p.maxHp<2||locked(p,t)?0:-get.attitude(p,t));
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
            const r=await p.chooseButton(["浩露倾天：弃置任意张明置【水】",cs],[1,cs.length],true)
                .set("ai",()=>1).forResult();
            if(!r.links?.length)return;
            const n=r.links.length;
            put(p,"syjs_faceup",saved(p,"syjs_faceup").filter(id=>!r.links.some(c=>c.cardid===id)));
            await p.loseToDiscardpile(r.links);
            fx("tide",p,t,n);
            await tears(p,t,get.cards(n));
            if(inPlay(t))await t.damage(n,p,"nocard");
            if(inPlay(t)&&inPlay(p))await water(p,n);
        },ai:{order:9,result:{target:(p,t)=>-Math.max(1,bright(p).length)}}
    }
};
