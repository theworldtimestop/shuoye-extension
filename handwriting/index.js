import {encode,dimensions} from "./features.js";
import {labels,bytes} from "./model.js";

// Each label has a quantized centroid followed, in a separate block, by its stroke samples.
function unpack(text){
    const binary=atob(text),array=new Uint8Array(binary.length);
    for(let i=0;i<array.length;i++)array[i]=binary.charCodeAt(i);
    return array;
}
const raw=unpack(bytes);
const offsets=new Uint32Array(labels.length);
const norms=new Float32Array(labels.length);
let pos=dimensions*labels.length;
for(let i=0;i<labels.length;i++){
    offsets[i]=pos;
    pos+=1+raw[pos]*5;
    let square=0;
    for(let j=i*dimensions;j<(i+1)*dimensions;j++)square+=raw[j]*raw[j];
    norms[i]=1/(Math.sqrt(square)||1);
}
if(pos!==raw.length)throw Error("朔夜手写模型数据不完整");

// Reduce pointer jitter without erasing corners. The tolerance scales with the written glyph.
function simplify(line,epsilon){
    const result=[line[0]];
    const stack=[[0,line.length-1]];
    while(stack.length){
        const [a,b]=stack.pop(),[x,y]=line[a],dx=line[b][0]-x,dy=line[b][1]-y;
        let max=epsilon*epsilon,split=-1;
        for(let i=a+1;i<b;i++){
            const u=line[i][0]-x,v=line[i][1]-y;
            const f=Math.min(1,Math.max(0,(dx*u+dy*v)/(dx*dx+dy*dy||1)));
            const dist=(u-dx*f)**2+(v-dy*f)**2;
            if(dist>max){max=dist;split=i;}
        }
        if(split<0){if(b>a)result.push(line[b]);}
        else stack.push([split,b],[a,split]);
    }
    return result;
}

// Compare both ways to penalize missing and extra strokes, but allow nonstandard order.
function shapeScore(strokes,offset){
    const n=strokes.length/10,m=raw[offset];
    const best=new Float32Array(m);
    let sum=0;
    for(let i=0;i<n;i++){
        let nearest=0;
        for(let j=0;j<m;j++){
            let forward=0,reverse=0;
            for(let k=0;k<5;k++){
                const xy=raw[offset+1+5*j+k],x=(xy>>4)/15,y=(xy&15)/15;
                const a=i*10+2*k,b=i*10+8-2*k;
                forward+=(strokes[a]-x)**2+(strokes[a+1]-y)**2;
                reverse+=(strokes[b]-x)**2+(strokes[b+1]-y)**2;
            }
            const sim=1/(1+5*Math.min(forward,reverse+.025));
            if(sim>nearest)nearest=sim;
            if(sim>best[j])best[j]=sim;
        }
        sum+=nearest;
    }
    let other=0;
    for(const s of best)other+=s;
    return .5*(sum/n+other/m);
}

export function recognize(paths){
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(const path of paths)for(const [x,y] of path){
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    const size=Math.max(r-l,b-t);
    if(size<4||paths.length>64)return "？";
    const lines=paths.filter(p=>p.length).map(p=>simplify(p,size*.014));
    const {cells,strokes}=encode(lines);
    const shortlist=[];
    for(let i=0;i<labels.length;i++){
        const count=raw[offsets[i]];
        if(count>2*lines.length+4||lines.length>2*count+4)continue;
        let dot=0;
        for(let k=0,j=i*dimensions;k<dimensions;k++)dot+=cells[k]*raw[j+k];
        const penalty=Math.abs(lines.length-count)/Math.max(lines.length,count);
        const score=dot*norms[i]-.15*penalty;
        if(shortlist.length===72&&score<=shortlist[71].score)continue;
        let at=shortlist.length;
        while(at>0&&shortlist[at-1].score<score)at--;
        shortlist.splice(at,0,{i,score});
        if(shortlist.length>72)shortlist.pop();
    }
    let best=0,letter="？";
    for(const {i,score} of shortlist){
        const value=.57*score+.43*shapeScore(strokes,offsets[i]);
        if(value>best){best=value;letter=labels[i];}
    }
    return best>=.52?letter:"？";
}
