import { readFileSync,writeFileSync } from "node:fs";
import { encode,dimensions,normalize } from "./features.js";
const radical="11,6 23,18;3,28 32,28 22,44 3,63;20,47 20,97;22,48 35,59;";
const skeletons={
    福:radical+"41,7 96,7;49,19 49,40;49,19 88,19 88,40;49,40 88,40;41,52 41,95;41,52 96,52 96,95;68,52 68,95;41,73 96,73;41,95 96,95",
    禄:radical+"43,8 85,8 85,38;45,23 85,23;35,38 98,38;66,38 66,96 55,91;40,49 52,61;36,85 60,66;94,47 79,61;67,53 79,72 98,86",
    寿:"14,13 87,13;19,26 82,26;6,40 95,40;51,1 46,32 36,57 20,76 3,86;26,59 97,59;71,44 71,97 58,93;36,69 49,82",
    喜:"9,9 91,9;50,1 50,21;18,21 82,21;23,30 23,45;23,30 77,30 77,45;23,45 77,45;30,48 37,60;70,48 63,60;3,61 97,61;19,72 19,95;19,72 81,72 81,95;19,95 81,95",
    财:"9,12 9,70;9,12 41,12 41,70;25,25 25,66 18,81 2,96;30,75 44,89;48,31 98,31;80,3 80,96 68,91;76,34 63,58 45,76",
    吉:"6,19 94,19;50,2 50,39;15,39 85,39;21,54 21,95;21,54 79,54 79,95;21,93 79,93",
    贯:"22,5 78,5 73,36;22,5 18,36 73,36;49,5 47,36;4,20 96,20;21,46 21,78;21,46 79,46 79,78;49,56 46,77 12,96;56,80 89,96",
    古:"5,31 95,31;50,3 50,53;20,53 20,96;20,53 80,53 80,96;20,94 80,94",
    士:"5,40 95,40;50,2 50,91;16,91 84,91",
    王:"11,8 89,8;17,47 83,47;50,8 50,92;4,92 96,92",
    杀:"75,4 52,22 13,39;23,5 84,39;6,51 96,51;50,35 50,96 37,91;32,62 8,88;66,62 91,88",
    闪:"15,3 27,15;10,22 10,97;36,11 90,11 90,96 75,91;49,27 46,53 22,79;48,48 75,78",
    乐:"82,3 22,14;22,14 13,45 91,45;52,21 52,96 38,93;32,57 8,83;68,58 93,83",
    无:"13,11 86,11;5,39 95,39;44,11 41,42 31,71 4,96;57,39 57,88 64,93 88,93 95,76",
    兵:"77,4 24,13;24,13 24,62;24,32 88,32;69,32 69,62;4,62 96,62;38,72 9,95;62,72 91,95",
    火:"15,29 10,51;86,22 65,46;52,4 48,49 37,73 6,95;50,42 64,70 94,95",
};
// Sample by distance so pointer speed and event frequency don't change the score.

const latin=`A:5,95 50,5 95,95;27,57 75,57
B:15,5 15,95;15,5 63,5 82,15 80,37 61,48 15,48 65,48 88,63 85,83 69,95 15,95
C:90,18 65,5 31,7 9,32 9,67 34,94 68,94 91,78
D:15,5 15,95;15,5 60,5 88,30 88,67 62,95 15,95
E:83,5 16,5 16,95 85,95;16,48 72,48
F:82,5 16,5 16,95;16,48 72,48
G:90,19 67,4 27,9 6,48 18,82 49,96 88,81 88,55 51,55
H:12,5 12,95;88,5 88,95;12,50 88,50
I:50,4 50,96
J:20,5 89,5;67,5 67,78 50,95 21,89 9,66
K:12,5 12,95;85,5 12,56;42,35 89,95
L:12,4 12,95 88,95
M:5,95 5,5 50,65 95,5 95,95
N:10,95 10,5 90,95 90,5
O:50,5 17,15 5,50 19,86 50,95 82,83 95,50 82,16 50,5
P:12,95 12,5 66,5 88,20 84,43 59,55 12,55
Q:50,5 17,15 5,50 19,86 50,95 82,83 95,50 82,16 50,5;60,65 98,97
R:12,95 12,5 66,5 88,20 84,43 59,55 12,55;48,55 92,95
S:89,16 61,5 28,8 12,23 22,42 77,57 89,75 69,93 32,95 8,80
T:4,6 96,6;50,6 50,96
U:10,5 10,68 26,90 53,95 78,87 90,67 90,5
V:5,5 50,95 95,5
W:4,5 26,95 50,30 74,95 96,5
X:5,5 95,95;95,5 5,95
Y:6,5 50,52 93,5;50,52 50,95
Z:5,5 95,5 5,95 95,95
a:84,25 53,6 18,22 7,63 29,94 59,87 84,53;84,8 84,95
b:15,5 15,95;15,55 45,39 77,46 83,75 61,95 15,89
d:82,57 53,40 22,48 16,77 37,94 82,85;82,4 82,95
e:8,48 90,43 76,11 40,6 10,31 11,71 37,93 71,89 91,72
f:88,15 61,5 43,27 41,95;13,45 78,45
g:77,26 56,5 21,16 13,44 34,61 77,47;77,8 77,82 46,96 13,82
h:12,5 12,95;12,56 49,42 82,55 82,95
i:50,6 51,8;50,33 50,96
j:65,5 66,7;65,30 65,78 45,95 18,82
m:6,96 6,6 6,25 32,5 49,26 49,96 49,26 76,6 94,27 94,96
n:12,95 12,5 12,23 50,5 85,26 85,95
p:16,6 16,96;16,16 58,5 83,28 64,56 16,53
q:83,14 45,6 15,31 39,55 83,48;83,6 83,96
r:13,5 13,95;13,34 48,6 87,15
t:49,6 49,81 67,96 92,82;13,38 87,38
y:5,5 50,60;95,5 20,96`;
const samples=[];
const seen=new Set();
for(const str of readFileSync(process.argv[2],"utf8").trim().split("\n")){
    const {character,medians}=JSON.parse(str);
    if(seen.has(character))throw Error(character);
    seen.add(character);
    samples.push([character,medians.map(line=>line.map(([x,y])=>[x,-y]))]);
}
if(seen.size!==9574)throw Error("Incomplete graphics.txt");
Object.assign(skeletons,Object.fromEntries(latin.split("\n").map(s=>s.split(":"))));
const add=(ch,text)=>samples.push([ch,text.split(";").map(line=>line.split(" ").map(pair=>pair.split(",").map(Number)))]);
for(const [ch,text] of Object.entries(skeletons))add(ch,text);
add("吉","6,19 94,19;50,2 50,39;15,39 85,39;21,54 21,94 79,94;21,54 79,54 79,94");
add("吉","3,22 97,21;49,4 50,47;11,46 89,46;24,62 24,95;24,62 77,61 77,95;24,94 77,94");
add("花","6,19 95,19;31,6 32,32;70,6 68,32;36,38 5,73;23,54 23,98;52,37 52,90 59,95 89,95 94,80;88,43 42,78");
add("寒","46,1 55,9;10,14 7,28;10,14 92,14 85,27;22,31 79,31;24,43 76,43;36,22 36,56;64,22 64,56;8,56 92,56;37,56 22,72 4,80;63,56 79,72 97,79;43,68 58,77;35,84 62,97");
let seed=937156;
function random(){seed=seed*16807%2147483647;return seed/2147483647-.5;}
const weights=[],traces=[];
for(const [ch,paths] of samples){
    const {cells,strokes}=encode(paths),mean=cells.map(n=>n*3);
    const span=Math.max(...paths.flat().map(p=>p[0]))-Math.min(...paths.flat().map(p=>p[0]));
    const size=Math.max(span,Math.max(...paths.flat().map(p=>p[1]))-Math.min(...paths.flat().map(p=>p[1])));
    for(let pass=0;pass<20;pass++){
        const slope=random()*.37,slant=random()*.40,bend=random()*.32;
        const variation=paths.map(line=>{
            const dx=random()*.065,dy=random()*.065;
            return line.map(([x,y])=>{
                x/=size;y/=size;
                return [x+slant*y+dx+random()*.027,y+slope*x+dy+random()*.027+bend*x*(1-x)];
            });
        });
        const v=encode(variation).cells;
        for(let j=0;j<dimensions;j++)mean[j]+=v[j];
    }
    weights.push(Uint8Array.from(normalize(mean),x=>Math.round(x*255)));
    traces.push(strokes.length/10);
    for(let j=0;j<strokes.length;j+=2)traces.push(Math.round(strokes[j]*15)*16+Math.round(strokes[j+1]*15));
}
const notice="// ARPHIC PUBLIC LICENSE • Copyright (C) 1999 Arphic Technology Co., Ltd. See ARPHICPL.TXT.\n// Modified "+new Date().toISOString().slice(0,10)+": derived from Make Me a Hanzi graphics.txt, augmented, trained and quantized for Shuoye.\n";
const labels=JSON.stringify(samples.map(s=>s[0]).join(""));
const bytes=Buffer.concat([...weights,Buffer.from(traces)]);
writeFileSync(new URL("model.js",import.meta.url),notice+"export const labels="+labels+";\nexport const bytes='"+bytes.toString("base64")+"';\n");
console.log(seen.size,samples.length,bytes.length);
