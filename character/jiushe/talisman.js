import { game, lib, ui, get, _status } from "noname";
import { observeHpLoss } from "./impact.js";
import { bestIndex, cost, hand, preferCard, recordValue, side, viewValue, weak } from "./strategy.js";
import { fx, moved, localChoice, all, inPlay, choose, option, put, saved, markText, asLink, fromLink, inpile, cardMenu } from "./common.js";

// 扣置后保留原实体和 cardid。真牌面仅在结算端的 WeakMap 中，绝不写进选择事件或联机快照。
const originals=new WeakMap();
// 沿用本体的文件名，技能页会自动匹配兵势篇的同名台词。第四句只留给法怨实际扣血时播放。
const sealVoices=[1,2,3,5].map(i=>"potfuji"+i+".mp3");
const grudgeVoices=[1,2,3,4].map(i=>"potdaozhuan"+i+".mp3");
const lossVoice="potfuji4.mp3";
function playVoice(skill,p,voices){
    // 结算端只抽一次，原生播音接口负责广播和各端的语音开关。
    const audio=Array.isArray(voices)?voices[get.rand(voices.length)]:voices;
    try {game.trySkillAudio(skill,p,true,false,{audio});}
    catch(error){console.warn("[朔夜] 于姬技能语音",error);}
}
const record=p=>saved(p,"syjs_seal");
// 红桃只在展示时满足法怨，不写入符蛊记录，也不新增可转化的牌名。
const matchesGrudge=(p,c,owner)=>record(p).includes(c.name)||get.suit(c,owner)==="heart";
const plain=c=>c.name!=="syjs_cover";
export function setFace(c,publicInfo,declared) {
    if(!c)return;
    const id=c.cardid;
    c.init(publicInfo);
    c.cardid=id;
    c.storage??={};
    c.querySelector(":scope > .syjs-declaration")?.remove();
    if(declared!=null){
        // 收到牌面时客机可能还没收到下一次选择事件的全局技能表。
        if(!lib.skill.global.includes("syjs_playseal"))game.addGlobalSkill("syjs_playseal");
        c.storage.syjsHidden=declared;
        // infohidden 沿用玩家选用的牌背；法怨另扣的牌没有声明，不能冒充某个牌名。
        c.classList.add("infohidden","syjs-backed");
        if(declared){
            const name=document.createElement("span");
            name.className="syjs-declaration";
            name.textContent=c.dataset.syjsFace=get.translation(declared);
            c.appendChild(name);
        }
        else delete c.dataset.syjsFace;
    }else{
        delete c.storage.syjsHidden;
        c.classList.remove("infohidden","syjs-backed");
        delete c.dataset.syjsFace;
    }
}
function flip(c,declaration,back){
    const face=back?["none",0,"syjs_cover"]:originals.get(c)?.face;
    if(!face)return;
    if(back)originals.set(c,{face:[c.suit,c.number,c.name,c.nature]});
    else originals.delete(c);
    // 先在房主端改牌面，发送时 get.cardInfo 也只会序列化扣置结果。
    setFace(c,face,declaration);
    game.broadcast(function(c,data,name){lib.syjs.setFace(c,data,name);},c,face,declaration);
    lib.syjs.track();
}
function legal(p,c,name) {
    return c.name==="syjs_cover"&&(p.hasSkill("syjs_grudge")?record(p).includes(name):c.storage?.syjsHidden===name);
}
function covers(p){return p.getCards("h",c=>c.name==="syjs_cover");}
function sealValue(p,c) {
    const match=record(p).includes(c.name);
    return recordValue(p,c)+(match?-7:2)+(p.hasCard(x=>x.name===c.name&&plain(x),"he")?2:0);
}
function giftPlan(p,seats) {
    // 送出的牌进入弃牌堆后才揭示，按原花色和原牌名预估，不套用当前持有者的改花色技能。
    const safe=p.countCards("he",c=>plain(c)&&matchesGrudge(p,c,false)&&cost(p,c)<8);
    const friends=seats.filter(t=>t!==p&&side(p,t)>0);
    const need=t=>side(p,t)*(1+Number(weak(t))+2/(hand(t)+1));
    friends.sort((a,b)=>need(b)-need(a));
    const recipients=friends.slice(0,safe);
    return t=>recipients.includes(t)?2+need(t):t===p?1:0;
}
function coverValue(p,c,friend) {
    const match=matchesGrudge(p,c,false);
    return (match?(friend?24:5):0)-cost(p,c);
}
function resealValue(p,c) {
    if(p.hasSkill("syjs_grudge")){
        if(record(p).some(n=>["tao","shan","wuxie"].includes(n)))return 0;
        return record(p).length ? (hand(p)>p.getHandcardLimit() ? 1 : 0) : 4;
    }
    if(game.hasPlayer(a=>a.hasSkill("syjs_grudge")) && weak(p))return 0;
    return ["tao","shan","wuxie","jiu"].includes(c.storage?.syjsHidden)?0:1;
}
function choices(p,e){
    const cards=covers(p);
    if(!cards.length)return [];
    const names=p.hasSkill("syjs_grudge")?record(p):[...new Set(cards.map(c=>c.storage?.syjsHidden).filter(Boolean))];
    return names.filter(name=>lib.card[name]&&e.filterCard({name},p,e)).map(name=>asLink({name}));
}
function watch(){
    for(const s of ["syjs_playseal","syjs_reseal","syjs_uncover","syjs_trace"])game.addGlobalSkill(s);
}
function discards(e){
    return moved(e).filter(c=>originals.has(c)&&get.position(c,true)==="d");
}
export const talisman={
    syjs_seal:{
        audio:sealVoices,logAudio:()=>false,
        enable:"phaseUse",usable:1,marktext:"符",intro:{content:v=>markText(v||[])},
        async content(event,e,p){
            playVoice("syjs_seal",p,sealVoices);
            await p.draw();
            const link=await cardMenu(p,inpile(["basic","trick"],false),"符蛊：声明并记录一个牌名",true,c=>sealValue(p,c));
            if(!link)return;
            const name=link[2];
            put(p,"syjs_seal",[...new Set(record(p).concat(name))],true);
            game.log(p,"声明了",fromLink(link));watch();
            const max=Math.min(game.countPlayer(),p.countCards("he",plain));
            if(!max)return;
            const seats=all();
            const ts=await choose(p,seats,"符蛊：选择至多"+max+"名角色，依次各交给一张扣置牌",giftPlan(p,seats),true,[1,max]);
            fx("seal",p,ts);
            for(const t of ts){
                if(!inPlay(t)||!p.countCards("he",plain))continue;
                const choice=p.chooseCard("he",true,"扣置交给"+get.translation(t)+"，声明为【"+get.translation(name)+"】",
                    c=>c.name!=="syjs_cover");
                const r=await preferCard(choice,p.getCards("he",plain),c=>coverValue(p,c,t!==p&&side(p,t)>0)).forResult();
                if(!r.bool)continue;
                const c=r.cards[0];
                // 先解除实体装备再扣置，否则 lose 无法按原装备名移除技能。
                if(get.position(c,true)==="e")await p.gain(c,"gain2");
                if(get.owner(c)!==p||!inPlay(t)||!inPlay(p))continue;
                flip(c,name,true);
                if(t!==p)await p.give(c,t,false);
                p.update();t.update();
            }
        },
        ai:{order:8,result:{player:1}},
        derivation:["syjs_playseal","syjs_reseal"]
    },
    syjs_playseal:{
        // 同击涛，点手牌直接走本体的使用、打出流程。实体仍为扣置牌，重铸与揭示按原实体判断。
        mod:{
            cardname(c){
                if(c.name==="syjs_cover"&&c.storage?.syjsHidden&&lib.card[c.storage.syjsHidden])return c.storage.syjsHidden;
            }
        },
        enable:["chooseToUse","chooseToRespond"],
        hiddenCard:(p,name)=>covers(p).some(c=>legal(p,c,name)),
        filter:(e,p)=>choices(p,e).length>0,
        chooseButton:{
            dialog(e,p){return ui.create.dialog("符蛊：选择要使用或打出的牌名",[choices(p,e),"vcard"],"hidden");},
            check(b){return viewValue(_status.event.player,fromLink(b.link),_status.event.getParent().type==="phase");},
            backup(links){
                return localChoice({viewAs:{name:links[0][2]},position:"h",selectCard:1},{
                    filterCard(c,p){const name=lib.skill.syjs_playseal_backup.viewAs.name;
                        return c.name==="syjs_cover"&&(p.hasSkill("syjs_grudge")?p.getStorage("syjs_seal").includes(name):c.storage?.syjsHidden===name);},
                    check:()=>1});
            },
            prompt:links=>"将一张扣置牌当【"+get.translation(links[0][2])+"】使用或打出"
        },
        ai:{order:7,result:{player:1},respondSha:true,respondShan:true,skillTagFilter:(p,tag)=>covers(p).some(c=>legal(p,c,tag==="respondSha"?"sha":"shan"))}
    },
    syjs_reseal:{
        enable:"phaseUse",filter:(e,p)=>covers(p).length>0,position:"h",
        filterCard:c=>c.name==="syjs_cover",discard:false,lose:false,delay:false,
        async content(event,e,p){await p.recast(event.cards);},
        check:c=>resealValue(_status.event.player,c),ai:{order:1,result:{player:1}}
    },
    syjs_trace:{
        trigger:{player:"loseBefore"},forced:true,silent:true,firstDo:true,
        filter:e=>e.cards?.some(c=>originals.has(c)),
        async content(event,e,p){for(const c of e.cards)if(originals.has(c))originals.get(c).owner=p;}
    },
    syjs_uncover:{
        trigger:{global:["loseAfter","loseAsyncAfter","cardsDiscardAfter"]},firstDo:true,priority:100,forced:true,silent:true,
        filter:(e,p)=>p===game.players[0]&&!!discards(e).length,
        async content(event,e,p){
            for(const c of discards(e)){
                const t=originals.get(c)?.owner||e.player||p;
                flip(c,null,false);
                await t.showCards([c],"符蛊：揭示进入弃牌堆的扣置牌").set("forceDie",true);
            }
        }
    },
    syjs_grudge:{
        // 技能页可逐句试听。结算时由主机确定分支，避免自动语音和扣血语音重叠。
        audio:[...grudgeVoices,lossVoice],logAudio:()=>false,
        trigger:{global:"showCardsEnd"},forced:true,init:watch,
        filter:e=>e.cards?.length>0&&e.player,
        async content(event,e,p){
            const t=e.player;
            let spoken=false;
            const speak=voices=>{
                if(spoken)return;
                spoken=true;
                playVoice("syjs_grudge",p,voices);
            };
            if(t===p||e.cards.every(c=>matchesGrudge(p,c)))speak(grudgeVoices);
            for(const c of e.cards.slice()){
                if(!inPlay(p))break;
                const match=matchesGrudge(p,c);
                fx("grudge",p,t,match?1:2);
                if(match){
                    if(!(await p.chooseBool("法怨：摸一张牌并扣置一张手牌？").set("choice",true).forResult()).bool)continue;
                    await p.draw();
                    if(p.countCards("h",plain)){
                        const r=await preferCard(p.chooseCard("h",true,"扣置一张牌",c=>c.name!=="syjs_cover"),
                            p.getCards("h",plain),c=>coverValue(p,c,false)).forResult();
                        if(r.bool)flip(r.cards[0],"",true);
                    }
                }else if(t===p){
                    const names=record(p);
                    if(names.length){
                        const index=await option(p,names.map(n=>get.translation(n)),"法怨：清除一条记录",
                            bestIndex(names,n=>-recordValue(p,{name:n,isCard:true})));
                        put(p,"syjs_seal",names.filter((_,i)=>i!==index),true);
                    }
                }else if(inPlay(t)){
                    const loss=t.loseHp(1);
                    if(spoken)await loss;
                    else await observeHpLoss(loss,()=>speak(lossVoice));
                }
            }
            if(!spoken)speak(grudgeVoices);
        }
    }
};
