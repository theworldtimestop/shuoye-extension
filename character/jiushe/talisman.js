import { game, lib, ui, get, _status } from "noname";
import { fx, moved, localChoice, all, inPlay, choose, option, put, saved, markText, asLink, fromLink, inpile, cardMenu } from "./common.js";

// 扣置后保留原实体和 cardid。真牌面仅在结算端的 WeakMap 中，绝不写进选择事件或联机快照。
const originals=new WeakMap();
const record=p=>saved(p,"syjs_seal");
const plain=c=>c.name!=="syjs_cover";
export function setFace(c,publicInfo,declared) {
    if(!c)return;
    const id=c.cardid;
    c.init(publicInfo);
    c.cardid=id;
    c.storage??={};
    if(declared!=null){
        c.storage.syjsHidden=declared;
        c.classList.add("syjs-backed");
        c.dataset.syjsFace=declared?get.translation(declared):"符";
    }else{
        delete c.storage.syjsHidden;
        c.classList.remove("syjs-backed");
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
        enable:"phaseUse",usable:1,marktext:"符",intro:{content:v=>markText(v||[])},
        async content(event,e,p){
            await p.draw();
            const link=await cardMenu(p,inpile(["basic","trick"],false),"符蛊：声明并记录一个牌名");
            if(!link)return;
            const name=link[2];
            put(p,"syjs_seal",[...new Set(record(p).concat(name))],true);
            game.log(p,"声明了",fromLink(link));watch();
            const max=Math.min(game.countPlayer(),p.countCards("he",plain));
            if(!max)return;
            const ts=await choose(p,all(),"符蛊：选择至多"+max+"名角色，依次各交给一张扣置牌",t=>get.attitude(p,t),true,[1,max]);
            fx("seal",p,ts);
            for(const t of ts){
                if(!inPlay(t)||!p.countCards("he",plain))continue;
                const r=await p.chooseCard("he",true,"扣置交给"+get.translation(t)+"，声明为【"+get.translation(name)+"】",
                    c=>c.name!=="syjs_cover").set("ai",c=>8-get.value(c)).forResult();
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
        enable:["chooseToUse","chooseToRespond"],
        hiddenCard:(p,name)=>covers(p).some(c=>legal(p,c,name)),
        filter:(e,p)=>choices(p,e).length>0,
        chooseButton:{
            dialog(e,p){return ui.create.dialog("符蛊：选择要使用或打出的牌名",[choices(p,e),"vcard"],"hidden");},
            check(b){return _status.event.getParent().type==="phase"?_status.event.player.getUseValue({name:b.link[2]}):1;},
            backup(links){
                return localChoice({viewAs:{name:links[0][2]},position:"h",selectCard:1},{
                    filterCard(c,p){const name=lib.skill.syjs_playseal_backup.viewAs.name;
                        return c.name==="syjs_cover"&&(p.hasSkill("syjs_grudge")?p.getStorage("syjs_seal").includes(name):c.storage?.syjsHidden===name);},
                    check:()=>1});
            },
            prompt:links=>"将一张扣置牌当【"+get.translation(links[0][2])+"】使用或打出"
        },
        ai:{order:7,respondSha:true,respondShan:true,skillTagFilter:(p,tag)=>covers(p).some(c=>legal(p,c,tag==="respondSha"?"sha":"shan"))}
    },
    syjs_reseal:{
        enable:"phaseUse",filter:(e,p)=>covers(p).length>0,position:"h",
        filterCard:{name:"syjs_cover"},discard:false,lose:false,delay:false,
        async content(event,e,p){await p.recast(event.cards);},
        check(c){return c.storage?.syjsHidden?1:5;},ai:{order:1,result:{player:1}}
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
        trigger:{global:"showCardsEnd"},forced:true,init:watch,
        filter:e=>e.cards?.length>0&&e.player,
        async content(event,e,p){
            const t=e.player;
            for(const c of e.cards.slice()){
                if(!inPlay(p))break;
                const match=record(p).includes(c.name);
                fx("grudge",p,t,match?1:2);
                if(match){
                    if(!(await p.chooseBool("法怨：摸一张牌并扣置一张手牌？").set("choice",true).forResult()).bool)continue;
                    await p.draw();
                    if(p.countCards("h",plain)){
                        const r=await p.chooseCard("h",true,"扣置一张牌",c=>c.name!=="syjs_cover").set("ai",c=>7-get.value(c)).forResult();
                        if(r.bool)flip(r.cards[0],"",true);
                    }
                }else if(t===p){
                    const names=record(p);
                    if(names.length){
                        const index=await option(p,names.map(n=>get.translation(n)),"法怨：清除一条记录");
                        put(p,"syjs_seal",names.filter((_,i)=>i!==index),true);
                    }
                }else if(inPlay(t))await t.loseHp(1);
            }
        }
    }
};
