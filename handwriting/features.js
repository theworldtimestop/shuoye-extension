// Shared by the offline trainer and the player. Four unsigned directions per cell.
const side=7;
export const dimensions=side*side*4;
export function normalize(v){
    let sum=0;
    for(let i=0;i<v.length;i++)sum+=v[i]*v[i];
    const norm=Math.sqrt(sum)||1;
    for(let i=0;i<v.length;i++)v[i]/=norm;
    return v;
}
export function encode(paths){
    let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
    for(const path of paths)for(const [x,y] of path){
        l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
    }
    const span=Math.max(r-l,b-t,1);
    const w=Math.max(r-l,span*.45),h=Math.max(b-t,span*.45);
    const cells=new Float32Array(dimensions),strokes=[];
    function splat(x,y,d,mass){
        const u=x*(side-1.01),v=y*(side-1.01);
        const a=Math.floor(u),c=Math.floor(v),dx=u-a,dy=v-c;
        const index=4*(a+side*c)+d;
        cells[index]+=mass*(1-dx)*(1-dy);
        cells[index+4]+=mass*dx*(1-dy);
        cells[index+side*4]+=mass*(1-dx)*dy;
        cells[index+side*4+4]+=mass*dx*dy;
    }
    for(const path of paths){
        if(!path.length)continue;
        const points=path.map(([x,y])=>[(x-(l+r)/2)/w+.5,(y-(b+t)/2)/h+.5]);
        const dist=[0];
        for(let i=1;i<points.length;i++){
            const [x,y]=points[i-1],dx=points[i][0]-x,dy=points[i][1]-y;
            const length=Math.hypot(dx,dy);
            dist.push(dist[i-1]+length);
            const angle=Math.atan2(dy,dx)*4/Math.PI+4;
            const k=Math.floor(angle),f=angle-k,n=Math.ceil(length*18);
            for(let j=0;j<n;j++){
                const px=x+dx*(j+.5)/n,py=y+dy*(j+.5)/n;
                splat(px,py,k%4,(1-f)*length/n);
                splat(px,py,(k+1)%4,f*length/n);
            }
        }
        const total=dist[dist.length-1];
        if(total<.045)splat(...points[0],1,.065);
        // Equal arc-length samples keep the comparison independent of pointer speed.
        for(let i=0,j=0;i<5;i++){
            const goal=total*i/4;
            while(j+1<points.length&&dist[j]<goal)j++;
            const p=points[Math.max(j-1,0)],q=points[j];
            const f=j?(goal-dist[j-1])/(dist[j]-dist[j-1]||1):0;
            strokes.push(p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f);
        }
    }
    for(let i=0;i<cells.length;i++)cells[i]=Math.sqrt(cells[i]);
    return {cells:normalize(cells),strokes};
}
