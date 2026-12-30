import {game,lib,_status} from "noname";

// 引擎重连时先派发 postReconnect，再创建座位和实体牌；下一次出选择框才会发 skillState。
// 这里仅补公开的扩展状态。扣置的原面留在房主 WeakMap，快照里只包含声明。
// 在实际序列化时取值，避免每次摸牌和加减标记都扫描全场。
const ours=k=>k.startsWith("syjs_");
// 以变身后的 storage 为界，替补或新一局不会继承这项重连补充。
const ascended = new WeakSet();
export function noteAscension(p){ascended.add(p.storage);track();}
const selected=map=>Object.fromEntries(Object.entries(map||{}).filter(([k])=>ours(k)));
function snapshot(){
    const seats=[];
    for(const [id,p] of Object.entries(lib.playerOL||{})){
        const storage=selected(p.storage), skills=p.skills.filter(ours);
        const extras=(p.additionalSkills.syjs_last||[]).slice();
        const last=storage.syjs_trust;
        if(last && p.skills.includes(last))skills.add(last);
        const marks=Object.keys(p.marks).filter(ours);
        // 围笼与跃笼跨回合保留。重连补齐公开计数和附加技能，避免下一次选牌前出现短暂错误。
        if(p.storage.shuoye_weilong_caged){
            storage.shuoye_weilong_caged=storage.shuoye_weilong_mark=true;
            skills.add("shuoye_weilong_effect");
            if(p.skills.includes("shuoye_polong_other"))skills.add("shuoye_polong_other");
            marks.add("shuoye_weilong_mark");
        }
        if(p.hasSkill("shuoye_weilong")){
            storage.shuoye_weilong=lib.skill.shuoye_weilong.costNow(p);
            storage.charge=p.countCharge();
            if(p.marks.charge)marks.add("charge");
        }
        if(p.hasMark("shuoye_yuelong")){
            storage.shuoye_yuelong=p.countMark("shuoye_yuelong");
            marks.add("shuoye_yuelong");
        }
        if(skills.includes("syjs_bound")&&p.skills.includes("gzbuqu")){
            skills.add("gzbuqu");
            if(p.marks.gzbuqu)marks.add("gzbuqu");
        }
        if(ascended.has(p.storage)&&p.hasSkill("shuoye_zhongji")){
            storage.shuoye_zhongji=p.countMark("shuoye_zhongji");
            if(p.marks.shuoye_zhongji)marks.add("shuoye_zhongji");
        }
        const nuo=p.name==="syjs_nuo"||p.name2==="syjs_nuoji"&&p.sex==="female"&&skills.includes("syjs_block");
        seats.push({id,storage,skills,extras,nuo,temp:selected(p.tempSkills),marks,awakened:p.awakenedSkills.filter(ours),
            order:nuo?p.getCards("h").map(c=>c.cardid):null});
    }
    const cards=[];
    for(const [id,c] of Object.entries(lib.cardOL||{})){
        const seal=c.name==="syjs_cover"?c.storage?.syjsHidden:null;
        const craft=c.storage?.syjsCraft;
        if(!c.syjsHue && !craft && seal==null)continue;
        cards.push({id,hue:c.syjsHue||0,seal,craft:craft?{name:craft.name,nature:craft.nature,isCard:true}:null});
    }
    return {seats,cards,global:lib.skill.global.filter(ours)};
}
export function track(){
    if(!_status.connectMode || game.online || !_status.postReconnect || _status.postReconnect.syjsState)return;
    // 无名杀序列化普通对象有层数限制。数据为纯 JSON，不下发快照的构造函数。
    const data={get publicState(){return JSON.stringify(snapshot());}};
    _status.postReconnect.syjsState=[function(state){
        queueMicrotask(()=>lib.syjs?.restore?.(state.publicState));
    },data];
}
export function restore(raw){
    if(!raw)return;
    const data=JSON.parse(raw);
    lib.skill.global.addArray(data.global);
    for(const {id,hue,craft,seal} of data.cards){
        const c=lib.cardOL?.[id];
        if(!c)continue;
        if(seal!=null&&c.name==="syjs_cover")lib.syjs.setFace(c,["none",0,"syjs_cover"],seal);
        if(hue)lib.syjs.setHue(c,hue);
        if(craft)lib.syjs.setCraft(c,craft);
    }
    for(const row of data.seats){
        const p=lib.playerOL?.[row.id];
        if(!p)continue;
        p.skills.removeArray(p.skills.filter(ours));
        p.skills.addArray(row.skills);
        Object.assign(p.tempSkills,row.temp);
        Object.assign(p.storage,row.storage);
        for(const skill of row.awakened||[])p.awakenSkill(skill,true);
        if(row.extras.length)p.additionalSkills.syjs_last=row.extras;
        if(row.nuo){
            lib.syjs.renameNuo(p);
            const cards=row.order.map(id=>lib.cardOL[id]).filter(c=>c&&p.getCards("h").includes(c));
            if(cards.length===p.countCards("h"))p.sortHandcard(cards,true);
        }
        lib.syjs.trustee(p,!!row.temp.syjs_auto);
        for(const key of Object.keys(p.marks).filter(ours))if(!row.marks.includes(key))p.unmarkSkill(key,true);
        for(const key of row.marks)p.markSkill(key,null,null,true);
        p.updateMarks();
    }
}
