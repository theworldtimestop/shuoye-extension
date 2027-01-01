import {stage} from "./painter.js";
import {giftArt} from "./gifts.js";
import {gojoArt,nightArt} from "./arcana.js";

// 每组镜头的标识和技能说明来自同一张武将卡。展示页也直接调用 render。
export const tracks={
    gojo:["limit","reverse","fusion","violet","void"],
    satoru:["infinity","blue","red","burst","harvest"],
    weiyue:["swap","river"],
    laoxin:["yin","flood"],
    nuoji:["trust","morph","block"],
    hunling:["octet","return"],
    moon:["craft","machine","genius"],
    frog:["before","after","u","ascend"],
    lambda:["summon","paradise","pulse"],
    ink:["equal","grotto","adapt"],
    yuji:["seal","grudge"],
    ocean:["dream","wind","reflect","tears","luo","tide"],
    shiki:["petal","eye","border"],
    glory:["dawn","nine"],
    wukong:["transform","sky","sage","staffEquip","staffSplit","staffFocus","staffReturn","staffGain"],
    aio:["together","restore","winter"],
};
export const parentSkills={fusion:"violet",burst:"red",machine:"craft",ascend:"u",reflect:"dream",dawn:"nine",restore:"together"};
export const actNames={fusion:"苍赫相合",burst:"无限制虚式·茈",machine:"装备联动",ascend:"兽终显现",reflect:"水镜重映",dawn:"九曜同升",restore:"星光回生"};
Object.assign(actNames,{staffEquip:"金箍棒·定海",staffSplit:"金箍棒·分影",staffFocus:"金箍棒·归一",staffReturn:"金箍棒·如意回手",staffGain:"万我·金箍棒入手"});
for(const key of tracks.wukong)if(key.startsWith("staff"))parentSkills[key]="jingubang";
const scenes=Object.fromEntries(Object.entries(tracks).flatMap(([id,ks])=>ks.map(k=>[k,id])));
const long=["void","violet","nine","border","luo","ascend","tide","morph","sage","winter","return","harvest"];
const short=["yin","limit","infinity","tears","u","first","reflect","sky","machine","staffEquip","staffSplit","staffFocus","staffReturn","staffGain"];
export const duration=key=>key==="burst"?2000:key==="wanwoCard"?1120:long.includes(key)?1770:short.includes(key)?885:1260;
import {machineArt,lambdaArt,oathArt,monkeyArt} from "./forge.js";
import {starArt,phantomArt,meteorArt,crownArt} from "./celestial.js";
import {seaArt,riverArt,curseArt,scrollArt} from "./tides.js";
const draw={ocean:seaArt,weiyue:riverArt,yuji:curseArt,ink:scrollArt,aio:starArt,hunling:phantomArt,glory:meteorArt,frog:crownArt,moon:machineArt,lambda:lambdaArt,laoxin:oathArt,wukong:monkeyArt,gojo:gojoArt,satoru:gojoArt,nuoji:nightArt,shiki:nightArt};
// 实战、预绘与离线回放共用。九陨的命中贴图、金箍棒近景和现版术式另有独立取景。
export function artScale(shot){
    const id=scenes[shot.key];
    if(shot.modern||!id||id==="wukong"||shot.key==="nine"||shot.key==="burst")return 1;
    if(id==="gojo"||id==="satoru")return shot.style?1:.82;
    if(id==="yuji"||id==="laoxin")return .4;
    return .5;
}
export function render(c,shot) {
    const painter=shot.key==="wanwoCard"?giftArt:draw[scenes[shot.key]];
    if(!painter||shot.t<=0||shot.t>=1)return;
    c.save();
    try{
        const d=stage(c,shot,artScale(shot));
        if(d.exit>0)painter(d,shot.pulses,shot.style,shot.paint);
    }finally{c.restore();}
}
