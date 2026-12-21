// Usage: node evaluate.mjs graphics.txt dictionary.txt [stride] [seed]
import {readFileSync} from "node:fs";
import {recognize} from "./index.js";
const read=file=>readFileSync(file,"utf8").trim().split("\n").map(JSON.parse);
const dict=new Map(read(process.argv[3]).map(x=>[x.character,x]));
let seed=Number(process.argv[5]||4711);
function noise(){seed=seed*16807%2147483647;return seed/2147483647-.5;}
function vary(paths,matches){
    // Change the proportions of individual components and deform strokes independently.
    const groups=new Map(),slant=noise()*.43,tilt=noise()*.29;
    const variant=paths.map((line,i)=>{
        const key=matches[i]?.[0]??0;
        if(!groups.has(key))groups.set(key,[noise()*125,noise()*125,noise()*.29,noise()*.27]);
        const [x,y,a,b]=groups.get(key);
        const dx=x+noise()*65,dy=y+noise()*65;
        const start=line[0],end=line[line.length-1];
        const straight=line.length>2&&noise()>.18&&line.every(([x,y])=>Math.abs((end[0]-start[0])*(start[1]-y)-(end[1]-start[1])*(start[0]-x))<70*Math.hypot(end[0]-start[0],end[1]-start[1]));
        const pts=straight?[start,end]:line;
        return pts.map(([u,v])=>[u+(u-512)*a-slant*v+dx+noise()*24,-v-(v-380)*b+tilt*u+dy+noise()*24]);
    });
    if(noise()>.12)variant.reverse();
    return variant;
}
const summary={},fail=[],radicals=new Set(),stride=Math.max(1,Number(process.argv[4])||1);
const items=read(process.argv[2]),start=performance.now();
let hits=0,total=0;
for(let i=0;i<items.length;i+=stride){
    const {character,medians}=items[i],d=dict.get(character),structure=d.decomposition[0];
    const family="⿰⿲".includes(structure)?"左右":"⿱⿳".includes(structure)?"上下":"⿴⿵⿶⿷⿸⿹⿺".includes(structure)?"包围":structure==="⿻"?"交叠":"其他";
    const stat=summary[family]??=[0,0];
    const result=recognize(vary(medians,d.matches));
    if(result===character){hits++;stat[0]++;}else fail.push(character+result);
    stat[1]++;total++;radicals.add(d.radical);
}
console.log({summary,total,hits,radicals:radicals.size,msPerChar:((performance.now()-start)/total).toFixed(2)});
console.log("误判示例",fail.slice(0,20).join(" "));

// Hand-authored layouts, independent of the training medians.
const left={
 氵:"6,8 20,20;3,34 19,45;4,87 25,58",
 忄:"9,28 3,47;24,24 32,38;17,3 17,96",
 扌:"3,30 33,28;18,4 18,95 9,88;3,65 34,47",
 讠:"11,7 23,19;3,35 19,34 19,83 32,68",
 亻:"27,3 17,30 3,51;17,30 17,97",
 口:"3,24 4,77;3,24 30,23 30,75;4,75 30,75",
 木:"2,30 34,30;18,4 18,96;18,30 1,72;18,41 34,58",
 日:"2,13 3,86;2,13 31,12 31,86;3,48 30,48;3,85 31,85",
 土:"2,34 33,34;17,7 17,77;1,81 34,67",
 女:"17,5 3,57 34,80;29,30 25,58 18,78 1,93;1,32 35,30",
};
const pairs=[
 ["清情请晴","氵忄讠日","43,13 93,13;46,25 89,25;68,3 68,38;37,38 98,38;48,47 48,97;48,47 87,47 87,96 80,90;48,62 87,62;48,76 87,76"],
 ["池他地她","氵亻土女","37,45 91,23 90,64 80,59;68,3 68,77;49,22 49,87 57,94 89,94 97,79"],
 ["泡抱咆","氵扌口","55,3 48,19 35,36;48,19 92,19 88,73 77,69;48,37 72,37 72,56;48,56 72,56;48,36 48,87 56,93 90,93 98,80"],
 ["住注柱","亻氵木","58,5 72,18;41,28 92,28;68,28 68,89;45,57 90,57;36,90 98,90"]
];
for(const [letters,keys,right] of pairs){
 const actual=Array.from(keys,k=>recognize((left[k]+";"+right).split(";").map(line=>line.split(" ").map(point=>point.split(",").map(Number)))));
 console.log(letters,actual.join(""));
 if(letters!==actual.join(""))process.exitCode=1;
}
