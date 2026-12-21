import {parts} from "./components.js";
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

// Minimum-cost one-to-one matching. A dot cannot simultaneously explain
// several strokes of a component. Dummy rows/columns allow joined or split strokes.
function assign(cost,n){
    const u=new Float64Array(n+1),v=new Float64Array(n+1),best=new Float64Array(n+1);
    const row=new Int16Array(n+1),via=new Int16Array(n+1),used=new Uint8Array(n+1);
    for(let i=1;i<=n;i++){
        row[0]=i;best.fill(Infinity);used.fill(0);
        let col=0;
        do{
            used[col]=1;
            const r=row[col],start=(r-1)*n-1;
            let delta=Infinity,next=0;
            for(let j=1;j<=n;j++){
                if(used[j])continue;
                const d=cost[start+j]-u[r]-v[j];
                if(d<best[j]){best[j]=d;via[j]=col;}
                if(best[j]<delta){delta=best[j];next=j;}
            }
            for(let j=0;j<=n;j++){
                if(used[j]){u[row[j]]+=delta;v[j]-=delta;}
                else best[j]-=delta;
            }
            col=next;
        }while(row[col]);
        do{
            const previous=via[col];
            row[col]=row[previous];col=previous;
        }while(col);
    }
    return row;
}

// Compare each component after compensating for small placement differences.
// Group membership comes from the candidate, never from the input's stroke order.
function componentScore(strokes,id){
    const offset=offsets[id],m=raw[offset],n=strokes.length/10,size=Math.max(m,n);
    const layout=parts[labels[id]];
    const useParts=layout?.length===m;
    const cost=new Float32Array(size*size);
    const dx=new Float32Array(size*size),dy=new Float32Array(size*size);
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
        let x=0,y=0,a=0,b=0;
        for(let s=0;s<5;s++){
            const xy=raw[offset+5*j+1+s],tx=(xy>>4)/15,ty=(xy&15)/15;
            const k=i*10+2*s,l=i*10+8-2*s;
            const ex=strokes[k]-tx,ey=strokes[k+1]-ty;
            x+=ex;y+=ey;
            a+=ex*ex+ey*ey;
            b+=(strokes[l]-tx)**2+(strokes[l+1]-ty)**2;
        }
        const index=i*size+j;
        dx[index]=x/5;dy[index]=y/5;
        const position=(x*x+y*y)/5;
        const shape=Math.max(0,Math.min(a,b+.03)-position);
        cost[index]=1-1/(1+3*position+13*shape);
    }
    const row=assign(cost,size);
    const groups=new Map();
    for(let j=0;j<m;j++){
        const key=useParts?layout[j]:"0";
        if(!groups.has(key))groups.set(key,{x:0,y:0,count:0,score:0});
        const g=groups.get(key),i=row[j+1]-1;
        g.count++;
        if(i>=n)continue;
        const p=i*size+j;
        g.x+=dx[p];g.y+=dy[p];
    }
    let sum=0;
    for(let j=0;j<m;j++){
        const i=row[j+1]-1;
        if(i>=n)continue;
        const g=groups.get(useParts?layout[j]:"0"),p=i*size+j;
        const x=g.x/(g.count+1),y=g.y/(g.count+1);
        const correction=15*(2*dx[p]*x+2*dy[p]*y-x*x-y*y);
        const similarity=1/(1/(1-cost[p])-.72*correction);
        sum+=similarity;g.score+=similarity;
    }
    let local=0;
    for(const g of groups.values())local+=g.score/g.count;
    return .72*sum/size+.28*(local/groups.size)*m/size;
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
    for(const candidate of shortlist){
        candidate.base=.57*candidate.score+.43*shapeScore(strokes,offsets[candidate.i]);
    }
    shortlist.sort((a,b)=>b.base-a.base);
    let best=0,letter="？";
    for(const {i,base} of shortlist.slice(0,18)){
        // Reward agreement on the number of distinct strokes, without excluding cursive forms.
        const countMatch=lines.length===raw[offsets[i]];
        const value=.36*base+.64*componentScore(strokes,i)+(countMatch ? .028 : 0);
        if(value>best){best=value;letter=labels[i];}
    }
    return best>=.52?letter:"？";
}
