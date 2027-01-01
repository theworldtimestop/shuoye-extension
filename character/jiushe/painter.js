// 单位以 960×560 的牌桌为基准，所有轨迹直接由归一化时间求值。
// 同一关键帧在房主、客机、录像及独立回放页共用同一套几何与粒子种子。
export const PI=Math.PI, TAU=2*PI, {sin,cos,pow,sqrt,abs}=Math;
export const clamp=(x,l=0,h=1)=>x<l?l:x>h?h:x;
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,t)=>{const q=clamp((t-a)/(b-a));return q*q*(3-2*q);};
export const out=t=>1-(1-clamp(t))**3;
export const bell=(t,peak,width)=>Math.exp(-(((t-peak)/width)**2));
export const frac=x=>x-Math.floor(x);
export const tint=(hex,a)=>hex+Math.round(clamp(a)*255).toString(16).padStart(2,"0");
const paths=new Map();
function shape(d){
    if(typeof d!=="string")return d;
    let p=paths.get(d);
    if(!p){p=new Path2D(d);if(paths.size<240)paths.set(d,p);}
    return p;
}
// 贴图只画一次。预绘、局部演出和万我共用本地光晕，不从加速画布同步回读。
const bulbs=new Map();
function bulb(color){
    if(bulbs.has(color))return bulbs.get(color);
    const node=document.createElement("canvas");
    node.width=node.height=160;
    const c=node.getContext("2d",{willReadFrequently:true}),g=c.createRadialGradient(80,80,0,80,80,80);
    for(const [s,k] of [[0,1],[.07,.91],[.2,.56],[.42,.23],[.68,.06],[1,0]])g.addColorStop(s,tint(color,k));
    c.fillStyle=g;c.fillRect(0,0,160,160);
    if(bulbs.size>=110)bulbs.delete(bulbs.keys().next().value);
    bulbs.set(color,node);
    return node;
}
// 按曲线法线计算笔锋。正向立即画，逆向复用一份坐标，避免每一笔都反转和拼接数组。
let back=new Float64Array(160);
export function traceSilk(path,fn,width,steps,low,edge){
    const count=low?Math.max(10,Math.floor(steps*.62)):steps;
    if(back.length<2*(count+1))back=new Float64Array(2*(count+1));
    let prev=fn(-1/count),p=fn(0);
    for(let i=0;i<=count;i++){
        const q=i/count,next=fn((i+1)/count),dx=next[0]-prev[0],dy=next[1]-prev[1];
        const half=(typeof width==="function"?width(q):width*pow(Math.max(0,sin(q*PI)),.66))/Math.max(.001,Math.hypot(dx,dy));
        const x=p[0]-dy*half,y=p[1]+dx*half;
        if(i)path.lineTo(x,y);else path.moveTo(x,y);
        if(edge)edge.push(x,y);
        back[2*i]=p[0]+dy*half;back[2*i+1]=p[1]-dx*half;
        prev=p;p=next;
    }
    for(let i=count;i>=0;i--)path.lineTo(back[2*i],back[2*i+1]);
    path.closePath();
}
export function stage(c,o,size=1){
    const {key,n=1,t,low=false,seed=314}=o;
    // 用同一倍率反算每个座位的画笔坐标，再缩放笔触。所有命中点仍在原视口坐标。
    const z=clamp(Math.min(o.w/960,o.h/560),.48,1.8)*size;
    const w=o.w/z,h=o.h/z,scale=p=>[p[0]/z,p[1]/z];
    const [ax,ay]=scale(o.a),[bx,by]=scale(o.b),targets=(o.targets||[]).map(scale);
    const length=Math.hypot(bx-ax,by-ay),angle=Math.atan2(by-ay,bx-ax);
    // 万我的牌在 95% 时已经收回。牌框与光晕同步淡出，避免在落点停留。
    const end=key==="wanwoCard"||key==="staffGain" ? .95 : 1;
    const open=smooth(0,.145,t),exit=1-smooth(.76,end,t),fade=open*exit;
    const charge=smooth(.03,.38,t),fire=smooth(.27,.53,t),impact=bell(t,.53,.089),tail=out((t-.49)/.5);
    c.scale(z,z);c.lineCap="round";c.lineJoin="round";c.globalAlpha*=fade;
    const rand=i=>{let v=Math.imul((seed^Math.imul(i|0,374761393))|0,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;};
    function at(x,y,a,s,f,sy=s){
        c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(s,sy);
        f();c.restore();
    }
    function alpha(k,f){
        if(k<.002)return;
        const a=c.globalAlpha;c.globalAlpha=a*clamp(k);f();c.globalAlpha=a;
    }
    function gradient(x,y,u,v,...colors){
        const g=c.createLinearGradient(x,y,u,v);
        for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);
        return g;
    }
    function radial(x,y,r,...colors){
        const g=c.createRadialGradient(x,y,0,x,y,Math.max(.1,r));
        for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);
        return g;
    }
    function finish(fill,stroke,width=1,p){
        if(fill){c.fillStyle=fill;p?c.fill(p):c.fill();}
        if(stroke&&width>0){c.strokeStyle=stroke;c.lineWidth=width;p?c.stroke(p):c.stroke();}
    }
    function glyph(d,fill,line,lw){finish(fill,line,lw,shape(d));}
    function poly(ps,fill,line,lw=1,close=true){
        if(!ps.length)return;
        c.beginPath();c.moveTo(ps[0],ps[1]);
        for(let i=2;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1]);
        if(close)c.closePath();finish(fill,line,lw);
    }
    const line=(x1,y1,x2,y2,color,lw=1)=>{c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);finish(null,color,lw);};
    function oval(x,y,rx,ry,fill,line,lw=1,a=0,start=0,end=TAU){
        c.beginPath();c.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),a,start,end);finish(fill,line,lw);
    }
    function ring(x,y,r,col,lw=1,s=0,e=TAU){oval(x,y,r,r,null,col,lw,0,s,e);}
    function dot(x,y,r,col){oval(x,y,r,r,col);}
    function glow(x,y,r,col,k=.7,ry=r,blend="lighter"){
        if(k<.005||r<.1||ry<.1)return;
        const a=c.globalAlpha,b=c.globalCompositeOperation;
        c.globalAlpha=a*clamp(k);c.globalCompositeOperation=blend;
        c.drawImage(bulb(col),x-r,y-ry,r*2,ry*2);
        c.globalCompositeOperation=b;c.globalAlpha=a;
    }
    function star(x,y,r,col,a=0,narrow=1){
        at(x,y,a,r,()=>{
            poly([-1,0,-.09,-.043,0,-.96,.082,-.043,1,0,.082,.043,0,.96,-.09,.043],col);
        },r*narrow);
    }
    function flare(x,y,s,col,a=0){
        at(x,y,a,s,()=>{
            glow(0,0,66,col,.86);glow(0,0,165,col,.72,7);glow(0,0,30,"#fff7f7",.85);
            star(0,0,64,"#fffefa",0,.45);star(0,0,16,"#fffefa",PI/4);
        });
    }
    function trail(x,y,u,v,col,lw,white=true){
        const d=Math.hypot(u-x,v-y);if(d<1)return;
        const nx=-(v-y)/d,ny=(u-x)/d;
        poly([x+nx*lw,y+ny*lw,u,v,x-nx*lw,y-ny*lw],gradient(x,y,u,v,col,tint(col,.03)));
        if(white)line(x,y,mix(x,u,.6),mix(y,v,.6),gradient(x,y,u,v,"#ffffff",tint(col,.01)),Math.max(.55,lw*.44));
    }
    function sparks(x,y,r,col,count=36,phase=tail,skew=1,spin=0){
        const q=clamp(phase);
        if(q<.001)return;
        const max=low?Math.ceil(count*.52):count;
        for(let i=0;i<max;i++){
            const f=rand(i+233),a=TAU*rand(i+87)+spin*(1-f);
            const v=r*(.25+f*.81)*q,px=x+cos(a)*v,py=y+sin(a)*v*skew+q*q*6;
            const stretch=1.4+rand(i+90)*r*.13*(1-q*.77);
            const col2=i%5===0?"#fff9ed":col;
            if(i%6===1){
                star(px,py,2+rand(i)*4,col2,a);if(!low)glow(px,py,12,col,.6);
            }else line(px,py,px-cos(a)*stretch,py-sin(a)*stretch*skew,tint(col2,.39+rand(i+1)*.61),.4+rand(i+50)*1.5);
        }
    }
    function thunder(x,y,u,v,col,amp=13,k=0,count=15){
        const pts=[x,y],d=Math.max(.01,Math.hypot(u-x,v-y)),nx=-(v-y)/d,ny=(u-x)/d;
        const j=Math.floor(t*19)*279+k*819;
        for(let i=1;i<count;i++){
            const f=i/count,dy=(rand(i+j)-.5)*amp*2*sin(f*PI);
            pts.push(mix(x,u,f)+nx*dy,mix(y,v,f)+ny*dy);
        }
        pts.push(u,v);
        if(!low)poly(pts,null,tint(col,.2),6,false);
        poly(pts,null,col,2.2,false);poly(pts,null,"#fffaff",.83,false);
    }
    // 带明暗两侧的带状轨迹。按曲线法线计算宽度，避免改变长宽比后笔锋变形。
    function silk(fn,width,col,steps=40,hair=null){
        const edge=hair?[]:null;
        c.beginPath();
        traceSilk(c,fn,width,steps,low,edge);
        finish(col);
        if(hair)poly(edge,null,hair,.85,false);
    }
    function text(str,x,y,size,fill,font="KaiTi, STKaiti, serif"){
        c.save();c.font="bold "+size+"px "+font;c.textAlign="center";c.textBaseline="middle";
        c.fillStyle=fill;c.fillText(str,x,y);c.restore();
    }
    function haze(x,y,r,tone="#0a0824",k=.85,ry=r){
        glow(x,y,r,tone,k,ry,"source-over");
    }
    function shock(x,y,r,col,q=tail,ry=.8){
        if(q<=0)return;
        alpha(1-q*.83,()=>{
            oval(x,y,r*q,r*ry*q,null,tint(col,.33),9*(1-q)+1);
            oval(x,y,r*q,r*ry*q,null,"#fff9ef",1.8-q);
            oval(x,y,r*q*.91,r*ry*q*.91,null,col,.93);
        });
    }
    function remote(col,mainX=bx,mainY=by){
        // 多目标列表按座次传入。主画面在发动者身上时，首名目标未必是发动者。
        for(const [x,y] of targets){
            if(x===mainX&&y===mainY)continue;
            glow(x,y,85,col,.52);ring(x,y,32+42*tail,tint(col,.74),1.2);
            sparks(x,y,70,col,10,fire,.87,t);
        }
    }
    return {c,key,n,t,low,raster:o.raster,w,h,ax,ay,bx,by,targets,length,angle,open,exit,charge,fire,impact,tail,
        rand,at,alpha,gradient,radial,glyph,poly,line,oval,ring,dot,glow,star,flare,trail,sparks,thunder,silk,text,haze,shock,remote};
}
