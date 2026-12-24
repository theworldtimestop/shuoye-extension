import {game,ui,get,lib,_status} from "noname";

// Host only. Keep DOM cards, players and GameEvents by identity.
function copy(x,seen=new Map()){
    if(!x || typeof x!=="object") return x;
    if(seen.has(x)) return seen.get(x);
    if(!Array.isArray(x) && Object.getPrototypeOf(x)!==Object.prototype) return x;
    const out=Array.isArray(x)?[]:{};
    seen.set(x,out);
    for(const k of Object.keys(x)) out[k]=copy(x[k],seen);
    return out;
}
export function equal(a,b,seen=new Map()){
    if(Object.is(a,b)) return true;
    if(!a||!b||typeof a!=="object"||typeof b!=="object"||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b)) return false;
    if(!Array.isArray(a)&&Object.getPrototypeOf(a)!==Object.prototype) return false;
    if(seen.has(a)) return seen.get(a)===b;
    seen.set(a,b);
    return Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k],seen));
}
function lengths(h){
    return Object.entries(h||{}).filter(([,v])=>Array.isArray(v)).map(([,v])=>[v,v.length]);
}
export function snapshot(){
    const zones=new Map(), players=new Map(), history=lengths(_status.globalHistory?.at(-1));
    function zone(owner,key,cards){
        cards.forEach((c,i)=>zones.set(c,{owner,key,i,tags:[...(c.gaintag||[])]}));
    }
    zone(null,"deck",Array.from(ui.cardPile.childNodes));
    zone(null,"discard",Array.from(ui.discardPile.childNodes));
    for(const k of ["ordering","special"]) if(ui[k]) zone(null,k,Array.from(ui[k].childNodes).filter(c=>c.classList?.contains("card")));
    for(const p of game.players.concat(game.dead)){
        for(const k of "hejxs"){
            const cards=p.getCards(k);
            zone(p,k,["e","j"].includes(k)?cards.flatMap(c=>c.isViewAsCard&&c.cards?.length?c.cards:[c]):cards);
        }
        const state={};
        for(const k of ["hp","maxHp","hujia","skills","tempSkills","awakenedSkills","disabledSkills","additionalSkills","storage","identity","group","sex","name","name1","name2"])
            state[k]=copy(p[k]);
        players.set(p,{state,stat:copy(p.getStat()),dead:p.isDead(),linked:p.isLinked(),turned:p.isTurnedOver(),
            equips:p.getVCards("e").slice(), judges:p.getVCards("j").slice()});
        history.push(...lengths(p.actionHistory.at(-1)));
    }
    return {zones,players,history,discarded:_status.discarded?.slice?.()};
}
export function seal(before){
    const after=snapshot();
    before.after=after;
    for(const h of before.history) h.push(h[0].length);
}
function place(p,key,c,i,tags){
    c.fix?.();
    c.remove();
    c.gaintag=tags.slice();
    if(key==="ordering"||key==="special"){ui[key].appendChild(c);return}
    c.classList.remove("drawinghidden","glows","removing");
    if(key==="h"||key==="s"){
        p.directgain([c],false);
        if(key==="s") c.classList.add("glows");
    }else if(key==="x") p.$addToExpansion([c],false,tags);
    else if(key==="deck"||key==="discard"){
        const node=key==="deck"?ui.cardPile:ui.discardPile;
        node.insertBefore(c,node.childNodes[i]||null);
    }
}
lib.sydPlace=place;
function restoreZones(before,after){
    const moves=[];
    // A card created by this action has no original zone.
    for(const [c,z] of after.zones){
        if(!before.zones.has(c)&&z.key!=="special"&&z.key!=="ordering"&&c.classList?.contains("card")){
            if(z.key==="deck") c.remove();
            else game.broadcastAll(card=>card.remove(),c);
        }
    }
    for(const [c,z] of before.zones){
        const end=after.zones.get(c);
        if(!end||end.owner!==z.owner||end.key!==z.key||!equal(z.tags,end.tags)) moves.push([c,z]);
    }
    // A shuffle or a top-deck exchange can also move cards within the same pile.
    const common=s=>Array.from(s.zones).filter(([c,z])=>z.key==="deck"&&before.zones.get(c)?.key==="deck"&&after.zones.get(c)?.key==="deck").map(([c])=>c);
    const a=common(before),b=common(after);
    if(a.some((c,i)=>b[i]!==c)) for(const c of a) moves.push([c,before.zones.get(c)]);
    for(const [p,s] of before.players){
        if(!after.players.has(p)) continue;
        for(const [k,remove] of [["equips","removeVirtualEquip"],["judges","removeVirtualJudge"]]){
            for(const v of after.players.get(p)[k]) if(!s[k].includes(v)&&p.vcardsMap[k].includes(v)) p[remove](v);
        }
    }
    for(const [c] of moves) c.remove();
    // Restore original indices in ascending order even after a pile shuffle.
    moves.sort((a,b)=>a[1].i-b[1].i);
    for(const [c,z] of moves){
        place(z.owner,z.key,c,z.i,z.tags);
        // Do not send the deck order to peers. Clients only need visible zone changes.
        if(z.key!=="deck"||after.zones.get(c)?.key!=="deck")
            game.broadcast((owner,key,card,i,tags)=>lib.sydPlace(owner,key,card,i,tags),z.owner,z.key==="deck"?"hidden":z.key,c,z.i,z.tags);
    }
    for(const [p,s] of before.players){
        if(!after.players.has(p)) continue;
        for(const [k,add] of [["equips","addVirtualEquip"],["judges","addVirtualJudge"]]){
            for(const v of s[k]) if(!after.players.get(p)[k].includes(v)&&!p.vcardsMap[k].includes(v)) p[add](v,v.cards||[]);
        }
    }
}
function patch(obj,a,b,keep){
    const changed=[];
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
        if(keep?.has(k)||equal(a[k],b[k])) continue;
        if(Object.hasOwn(a,k)) obj[k]=copy(a[k]);
        else delete obj[k];
        changed.push(k);
    }
    return changed;
}
export function rewind(before,owner,dirty){
    if(!before.after) seal(before);
    const after=before.after;
    for(const [p,s] of before.players){
        if(!after.players.has(p)) continue;
        if(!s.dead&&after.players.get(p)?.dead&&p.isDead()){
            p.revive(Math.max(1,s.state.hp),false);
            game.broadcast((pl,hp)=>{if(pl.isDead()) pl.revive(hp,false)},p,Math.max(1,s.state.hp));
        }
    }
    restoreZones(before,after);
    if(before.discarded&&after.discarded&&_status.discarded){
        for(const c of after.discarded) if(!before.discarded.includes(c)) _status.discarded.remove(c);
        for(const c of before.discarded) if(!after.discarded.includes(c)) _status.discarded.add(c);
    }
    for(const [p,s] of before.players){
        if(!after.players.has(p)) continue;
        const t=after.players.get(p),a=s.state,b=t.state;
        // Acquired permanent skills and their initialization survive the owner's rewind.
        const keep=new Set();
        if(p===owner){
            keep.add("syd_awake");
            keep.add("syd_time_roundcount");
            keep.add("shj_shunfa_cd");
            for(const k of p.skills) if(!a.skills.includes(k)&&!(k in p.tempSkills)) keep.add(k);
        }
        for(const k of b.skills) if(!keep.has(k)&&!a.skills.includes(k)&&p.skills.includes(k)) p.removeSkill(k);
        for(const k of a.skills) if(!b.skills.includes(k)&&!p.skills.includes(k)) p.addSkill(k);
        for(const k of ["hp","maxHp","hujia","identity","group","sex","name","name1","name2","awakenedSkills","disabledSkills","additionalSkills","tempSkills"])
            if(!equal(a[k],b[k])){
                if(p===owner&&k==="additionalSkills"){
                    const merged=copy(a[k]);
                    for(const [source,list] of Object.entries(p.additionalSkills)){
                        merged[source]=[...new Set([...(merged[source]||[]),...list])];
                    }
                    p[k]=merged;
                }else p[k]=copy(a[k]);
            }
        const changed=patch(p.storage,a.storage,b.storage,keep);
        if(dirty){
            const keys=dirty.get(p)||new Set();
            for(const k of changed) keys.add(k);
            dirty.set(p,keys);
        }
        for(const k of changed){
            if(p.storage[k]===undefined) p.unmarkSkill(k);
            else if(lib.skill[k]?.intro) p.markSkill(k);
            if(_status.connectMode && (p.storage[k]==null||typeof p.storage[k]!=="object"||get.itemtype(p.storage[k])==="cards")) p.syncStorage(k);
        }
        const stat=p.getStat();
        for(const key of ["skill","card","triggerSkill"]){
            if(!(stat[key]&&s.stat[key]&&t.stat[key])) continue;
            patch(stat[key],s.stat[key],t.stat[key]);
            delete s.stat[key];delete t.stat[key];
        }
        patch(stat,s.stat,t.stat);
        if(s.linked!==t.linked||s.turned!==t.turned){
            game.broadcastAll((pl,l,r)=>{
                pl.classList.toggle("turnedover",r);
                pl.classList.remove("linked","linked2");
                if(l) pl.classList.add(get.is.linked2(pl)?"linked2":"linked");
            },p,s.linked,s.turned);
        }
        p.update();
        p.updateMarks();
    }
    for(const [list,start,end] of before.history) if(end>start) list.splice(start,end-start);
    game.updateRoundNumber();
}
