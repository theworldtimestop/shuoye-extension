// 谱尼 · 圣灵七印。所有图形使用局部空间；同一帧函数供实战、回放和缩略图使用。
// 舞台原点是施法者，1 张武将牌宽 176。时间归一化。局部序列使用三张离线绘制的透明图集，缺图时保留基本指示。
import { lib } from "noname";
import { queueSeatFx } from "./fxWarmup.js";

export const durations = {
    arrival:2080, seal:810, beam:710, hit:680, rain:1290, gate:1570, void:1020,
    element:1040, return:880, life:1210, swap:1420, rebirth:1610, infinite:1080, holy:1270,
};
const TAU=Math.PI*2, PI=Math.PI, {sin,cos,sqrt,abs,pow}=Math;
const honey="#ffbb42", white="#ffffe4", gold="#ffe995",  ink="#161329";
const tint=["#9a87ff","#ff692e","#ff4962","#56f8bd","#ffbe52","#67dfff","#fff4c0","#ffffff"];
const sealText=["虚无","元素","能量","生命","轮回","永恒","圣洁","无印"];
const sealFont='bold 23px "STSong","SimSun",serif';
const slotFont="bold 20px Georgia,serif",gateFont="bold 18px Georgia,serif";
const clamp=v=>v<=0?0:v>=1?1:v;
const ease=v=>1-pow(1-clamp(v),3);
function smooth(a,b,x){ const t=clamp((x-a)/(b-a));return t*t*(3-2*t); }
function bell(t,a,b,c,d){return smooth(a,b,t)*(1-smooth(c,d,t))}
function noise(i){const r=sin(i*71.173+1.47)*3412.753;return r-Math.floor(r)}
const seeds=Array.from({length:128},(_,i)=>[noise(i),noise(i+138),noise(i+279),noise(i+400)]);
function gradient(g,colors){colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
function metal(c,w,h=0){
    return gradient(c.createLinearGradient(-w,-h,w,h),["#6d2e0b","#e89a24","#ffffd5","#eb9424","#713309","#ffeb93","#fffedf"]);
}
function path(c,points,fill,stroke,w=1,close=true) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(close)c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
}
function line(c,x,y,u,v,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function arc(c,r,col,w=1,a=0,b=TAU,x=0,y=0){
    if(r<=0||b<=a)return;
    c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke();
}
function disc(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
function diamond(c,x,y,w,h,col,edge,l=1){path(c,[x,y-h,x+w,y,x,y+h,x-w,y],col,edge,l)}
function star(c,x,y,r,col=white,ys=1){
    const k=r*.12,m=r*ys;
    path(c,[x,y-m,x+k,y-k,x+r,y,x+k,y+k,x,y+m,x-k,y+k,x-r,y,x-k,y-k],col);
}
// 柔光贴片只创建一次。小缓存跨演出复用，避免逐粒子 shadowBlur。
// 电脑端光束逐帧读取这些小贴片。让贴片和光束用同一种 2D 缓冲，避免首次在显卡和内存之间来回复制。
const desktop2D=typeof navigator!=="undefined"&&/Electron\//i.test(navigator.userAgent)?{willReadFrequently:true}:undefined;
const cache=new Map();
function sprite(key,w,h,fn){
    if(!cache.has(key)){
        const el=document.createElement("canvas");el.width=w;el.height=h;
        const ctx=el.getContext("2d",desktop2D);ctx.translate(w*.5,h*.5);fn(ctx);cache.set(key,el);
    }
    return cache.get(key);
}
function glow(c,x,y,r,color,alpha=1,ry=r){
    if(alpha<=.001||r<.3||ry<.3)return;
    const tile=sprite("b"+color,128,128,u=>{
        const g=u.createRadialGradient(0,0,0,0,0,64);
        for(const [pos,v] of [[0,"ff"],[.1,"cb"],[.24,"7e"],[.44,"40"],[.7,"12"],[1,"00"]])g.addColorStop(pos,color+v);
        u.fillStyle=g;u.fillRect(-64,-64,128,128);
    });
    const v=c.globalAlpha;c.globalAlpha=v*clamp(alpha);
    c.drawImage(tile,x-r,y-ry,r*2,ry*2);c.globalAlpha=v;
}
function flash(c,x,y,r,color,strength=1){
    if(strength<=0)return;
    c.save();c.globalAlpha*=clamp(strength);c.globalCompositeOperation="lighter";
    glow(c,x,y,r*.9,color,.65);glow(c,x,y,r*1.45,color,1,r*.11);
    glow(c,x,y,r*.12,white,.96,r*.55);star(c,x,y,r*.78,white,.56);c.restore();
}

function motes(c,t,col,amount=46,r=182,up=false){
    c.save();c.globalCompositeOperation="lighter";
    const old=c.globalAlpha;
    for(let i=0;i<amount;i++){
        const [a,b,d,e]=seeds[i];
        const f=(t*(.62+.57*b)+e)%1,angle=TAU*a+t*(d-.5)*.65;
        const len=r*(.3+.68*f)*(.48+.52*d);
        const x=up?(a-.5)*r*1.65+9*sin(6*f+b):cos(angle)*len;
        const y=up?(1-2*f)*r:sin(angle)*len;
        const size=(.8+b*2.4)*sin(PI*f);
        c.globalAlpha=old*clamp(1.6*sin(PI*f));
        if(i%4===0){glow(c,x,y,size*4,col,.85);star(c,x,y,size*1.9,i%8?col:white,1.5)}
        else diamond(c,x,y,size*.36,size*(up?2.5:1),i%3?gold:col);
    }
    c.restore();
}
function burst(c,t,col,count=54,max=216,reverse=false){
    const u=reverse?1-t:t;
    if(u<=0||u>=1)return;
    c.save();c.globalCompositeOperation="lighter";
    const opacity=c.globalAlpha;
    for(let i=0;i<count;i++){
        const [a,b,d,e]=seeds[i];
        const f=clamp((u-e*.19)*1.25);
        if(f<=0||f>=1)continue;
        const angle=a*TAU,dist=max*(.45+.55*b)*ease(f),dx=cos(angle),dy=sin(angle);
        const h=(3+42*d)*(1-f),w=.6+1.3*e;
        c.globalAlpha=opacity*bell(f,0,.08,.36,1);
        path(c,[dx*dist,dy*dist,dx*(dist-h)-dy*w,dy*(dist-h)+dx*w,dx*(dist-h*1.4),dy*(dist-h*1.4),dx*(dist-h)+dy*w,dy*(dist-h)-dx*w],i%3?col:white);
        if(i%5===0)glow(c,dx*dist,dy*dist,9,col,.75);
    }
    c.restore();
}


// 全部为本地静态图集。只在谱尼出场后请求，解码与出牌并行，不依赖联机端的路径或时间。
const pnInline=null;
const atlases=Object.create(null);
const lightBank=["#ffe797","#9c81ff","#ffc145","#fff8c4","#5dc9ff","#4efad0","#ff4460","#76ccff","#ffcc51","#ff6174","#ffefb2","#bdfaff"];
let loading;
export function warmPuni(){
    if(!pnInline&&lib.config?.animation===false)return;
    if(loading)return loading;
    if(typeof Image==="undefined")return Promise.resolve([]);
    loading=Promise.all(["form","light","relic"].map(loadTexture));
    if(!pnInline)loading.then(()=>queueSeatFx("shuoye_puni",primeSeal));
    return loading;
}
// 解码图集不会加载印名所用的中文字体。分开准备字体和切印合成，不调用骨骼或改动印序。
function* primeSeal(c,thumb,lite){
    for(const [font,text] of [[sealFont,sealText.join("")],[slotFont,"1234567"],[gateFont,"+0123456789"]]){
        c.save();
        try{
            c.setTransform(.5,0,0,.5,0,0);
            c.font=font;
            c.fillText(text,0,28);
        }finally{c.restore()}
        thumb.drawImage(c.canvas,0,0,32,32);
        yield;
    }
    c.setTransform(1,0,0,1,0,0);
    c.clearRect(0,0,192,192);
    c.setTransform(.56,0,0,.56,96,57);
    drawPuni(c,"seal",.42,3,0,0,lite);
    thumb.drawImage(c.canvas,0,0,32,32);
    yield;
}
async function loadTexture(name){
    try{
        const src=pnInline?pnInline[name]:(lib.assetURL||"")+"extension/朔夜/image/pn-"+name+".webp";
        // 同源本地图集交给浏览器后台解码。file 协议和旧内核仍走常规的 Image 加载。
        if(typeof createImageBitmap==="function"&&typeof fetch==="function"&&
            (src.startsWith("data:")||(/^https?:$/.test(location.protocol)&&new URL(src,document.baseURI).origin===location.origin))){
            try{
                const response=await fetch(src);
                if(response.ok){
                    const texture=await createImageBitmap(await response.blob());
                    if(texture.width>1){atlases[name]=texture;return true}
                    texture.close();
                }
            }catch{}
        }
        return await new Promise(resolve=>{
            const img=new Image();
            img.decoding="async";
            img.onerror=()=>resolve(false);
            img.onload=async()=>{
                img.onload=img.onerror=null;
                try{if(img.decode)await img.decode()}catch{}
                if(img.naturalWidth>1)atlases[name]=img;
                resolve(!!atlases[name]);
            };
            img.src=src;
        });
    }catch{return false}
}
function paint(c,img,u,v,w,h,x,y,width,height,k=1,angle=0){
    if(!img||k<.003||width<=.01||height<=.01)return;
    const alpha=c.globalAlpha;
    if(k<1)c.globalAlpha=alpha*k;
    if(angle){
        c.save();c.translate(x,y);c.rotate(angle);
        c.drawImage(img,u,v,w,h,-width*.5,-height*.5,width,height);c.restore();
    }else c.drawImage(img,u,v,w,h,x-width*.5,y-height*.5,width,height);
    if(k<1)c.globalAlpha=alpha;
}
function lux(c,id,x,y,w,h=w,k=1,a=0){
    if(k<.003||w<=0||h<=0)return;
    if(!atlases.light){glow(c,x,y,w*.47,lightBank[id],k*.67,h*.47);return}
    if(id===8||id===9)paint(c,atlases.light,0,704+(id-8)*176,704,176,x,y,w,h,k,a);
    else paint(c,atlases.light,(id%4)*352,Math.floor(id/4)*352,352,352,x,y,w,h,k,a);
}
function relic(c,u,v,w,h,x,y,width,height,k=1,angle=0){
    paint(c,atlases.relic,u,v,w,h,x,y,width,height,k,angle);
}
function shade(c,r,k=1){
    const tile=sprite("shade",128,128,p=>{
        const g=p.createRadialGradient(0,0,0,0,0,64);
        g.addColorStop(0,"#07051afe");g.addColorStop(.45,"#09071be9");
        g.addColorStop(.7,"#100e2591");g.addColorStop(1,"#0d091d00");
        p.fillStyle=g;p.fillRect(-64,-64,128,128);
    });
    const alpha=c.globalAlpha;c.globalAlpha=alpha*clamp(k);
    c.drawImage(tile,-r,-r,r*2,r*2);c.globalAlpha=alpha;
}



// 六条触须从颈侧分生。外沿、乳白发光面和分叉尖端共用同一条三次曲线的控制点。
function feeler(c,index,t,spread,turn,focus,lite){
    const side=index<3?-1:1, row=index%3;
    const phase=t*6.4+row*.91+side*.45;
    const breath=sin(phase),sway=cos(phase*1.14);
    const q=1-.2*turn*side;
    const extent=(row===1?174:149)*(.18+.82*spread)*q;
    const x0=17+side*turn*5,y0=-67+row*5;
    const x=extent+7*sway-7*focus,y=y0+(row-1)*(74+9*cos(phase))*(1-.57*focus)+12*breath-4+24*(1-spread);
    const x1=x0+32*spread,y1=y0-6+7*breath+(row-1)*6;
    const x2=.69*x,y2=y0+(row-1)*39+16*sway+(row===1?17:9)+12*focus;
    const n=Math.sqrt((x-x2)*(x-x2)+(y-y2)*(y-y2))||1,nx=(y2-y)/n,ny=(x-x2)/n;
    const w=(4.5+.7*breath)*q,mid=w*1.55;
    c.save();c.scale(side,1);
    c.beginPath();c.moveTo(x0,y0-w*.6);
    c.bezierCurveTo(x1,y1-w,x2-nx*mid,y2-ny*mid,x,y);
    c.bezierCurveTo(x-6+nx*3,y+ny*3,x2+nx*mid,y2+ny*mid,x1+(x2-x1)*.24,y1+w*.94+(y2-y1)*.24);
    c.quadraticCurveTo(x1,y1+w,x0,y0+w*.5);c.closePath();
    const fill=lite?"#fffbc5":gradient(c.createLinearGradient(x0,y0,x,y),["#fffacc","#fffef4","#fff28b","#fffdd5","#fff68f"]);
    c.fillStyle=fill;c.fill();c.strokeStyle="#f5bc3a";c.lineWidth=1.45;c.stroke();
    if(!lite){
        c.beginPath();c.moveTo(x0,y0);
        c.bezierCurveTo(x1,y1-w*.3,x2-nx*mid*.67,y2-ny*mid*.67,x,y);
        c.lineWidth=1.8;c.strokeStyle="#ffffef";c.stroke();
        const r=.69+.09*sway,rx=x2+(x-x2)*r,ry=y2+(y-y2)*r;
        c.beginPath();c.moveTo(rx+nx*4,ry+ny*4);
        c.quadraticCurveTo(x2+nx*mid*1.6,y2+ny*mid*1.6,x1*.65+x2*.35,y1*.68+y2*.32+w);
        c.strokeStyle="#ffde66";c.lineWidth=1.1;c.stroke();
        c.beginPath();c.moveTo(rx+nx*5,ry+ny*5);
        c.quadraticCurveTo(x2+nx*mid*1.25,y2+ny*mid*1.25,x1*.36+x2*.64,y1*.42+y2*.58+w);
        c.strokeStyle="#fffbd5";c.lineWidth=1.65;c.stroke();
        star(c,x,y,2.5+1.4*sway,white,1.5);
    }
    c.restore();
}
// 前后两排各有两枚长叶、两枚短叶。借纵深差、错峰浮动和相互遮挡表现环抱和转身。
function leaves(c,t,turn,spread,focus,back,lite){
    for(let j=0;j<2;j++)for(let s=-1;s<=1;s+=2){
        const id=back+(j?2:0), small=j!==0;
        const phase=t*6.8+s*.8+1.7*id;
        const x=small?(back?88:36):(back?61:25), y=small?(back?110:149):(back?42:57);
        const depth=back?-.54:.76;
        const radius=x*(.36+.64*spread)*(1+.13*focus);
        const px=s*(radius*(1-.12*turn)+2*sin(phase))+turn*depth*(small?31:23);
        const py=y+3.7*cos(phase)-19*(1-spread)+(small?5:-9)*focus-8*turn*depth;
        const tilt=s*(.025*sin(phase+.7)+(small?(back?-.21:-.12):0)+(1-spread)*.22+.17*focus)-.1*turn;
        const w=73*(.86+.14*spread)*(1-(back? .17:-.08)*turn*s),h=(small?78:158)*(.75+.25*spread);
        c.save();c.translate(px,py);c.rotate(tilt);c.scale(small&&!back?-s:s,1);
        if(atlases.form){
            const sourceX=(s>0?438:0)+Math.min(id,2)*146,sourceY=id===3?768:600;
            paint(c,atlases.form,sourceX,sourceY,146,small?168:336,0,0,w,h);
        }else{
            diamond(c,0,0,small?14:16,small?30:61,"#421f15",gold,2);
            arc(c,small?8:10,white,2);
        }
        const k=clamp(.16+.4*sin(phase+1)+.85*focus);
        if(k>.14){
            const ox=back&&!small?10:0;
            glow(c,ox,back&&!small?5:1,18,honey,k*.75);
            if(k>.62&&!lite)flash(c,ox,back&&!small?5:1,k*18,paleLight,k);
        }
        c.restore();
    }
}
const paleLight="#fff2af";
function orbit(c,t,spread,front,lite){
    const a=front?0:PI;
    c.save();c.rotate(.036*sin(5*t));c.scale(1,.201+.04*sin(t*5));
    const r=147*(.46+.54*spread);
    arc(c,r,"#83eaff50",9,a,a+PI);arc(c,r,"#b7f7ffdf",2.8,a,a+PI);
    if(!lite){arc(c,r-5,"#91c3ff90",1.3,a+.1,a+PI-.35);arc(c,r+5,"#9ff8ff96",1.2,a+.6,a+PI-.07)}
    c.restore();
    if(!front){
        for(let i=-1;i<=1;i+=2){glow(c,i*r,0,22,"#5fe2ff",.68,13);star(c,i*r,0,19,"#d7fdff",.39)}
    }
}
function spirit(c,t,scale,turn,open,charge,lite,actor){
    c.save();c.scale(scale,scale);
    c.translate(-4*turn,4*cos(6*t));
    glow(c,0,-34,132,"#ffcb4b",.53,172);
    // 骨骼改在牌桌最上层独立绘制。未启用或加载失败时才画原有的分件。
    if(actor?.replacesSprite()){c.restore();return}
    orbit(c,t,open,false,lite);
    leaves(c,t,turn,open,charge,1,lite);
    for(let i=0;i<6;i++)feeler(c,i,t,open,turn,charge,lite);
    const k=Math.min(8,Math.max(0,Math.round(8*turn)));
    const n=Math.floor(t*21+turn*3)%12;
    glow(c,3*turn,-111,34,"#ffdf55",.7,76);
    if(atlases.form){
        paint(c,atlases.form,n*90,408,90,192,3.35*turn,-120,50,109,1,-.048*turn);
        paint(c,atlases.form,k*120,0,120,408,0,32,120/1.55,408/1.55);
    }else{
        diamond(c,0,26,9,124,white,gold,1.8);diamond(c,0,-64,20,23,gold,white,2);
        for(let s=-1;s<=1;s+=2)line(c,s*9,-64,s*4,-55,ink,2.7);
    }
    orbit(c,t,open,true,lite);
    leaves(c,t,turn,open,charge,0,lite);
    if(!lite){glow(c,0,26,26,honey,.43+.32*charge,45);star(c,0,27,6+charge*11,white,1.9)}
    c.restore();
}


// 共用的光羽、铭文和七枚印章。动作按事件时间寻址，跳帧不会补算粒子。
function crest(c,x,y,r,k,a=0){
    if(k<=.001||r<=0)return;
    if(atlases.relic)relic(c,640,0,544,544,x,y,2*r,2*r,k,a);
    else arc(c,r*.76,"#ffda7fa6",1.5,0,TAU,x,y);
}
function gem(c,id,x,y,r,k=1,a=0){
    if(r<.1||k<.001)return;
    id=id>=0&&id<8?id:7;
    const col=tint[id];
    glow(c,x,y,r*1.76,col,k*.58);
    if(atlases.relic)relic(c,id*160,608,160,192,x,y,r*2,r*2.4,k,a);
    else{disc(c,x,y,r*.8,ink);arc(c,r*.79,col,1.8,0,TAU,x,y);star(c,x,y,r*.47,white)}
}
function card(c,x,y,w,k,rot,id=0,turn=1){
    if(k<.003||w<.01)return;
    const h=w*2;
    if(atlases.relic)relic(c,1184,id*192,96,192,x,y,w*turn,h,k,rot);
    else diamond(c,x,y,w*.38,h*.39,ink,gold,1);
}
function prism(c,x,y,h,k,a,id=0){
    if(k<=.001||h<=.01)return;
    if(id)relic(c,608+(id-1)*160,800,160,384,x,y,h*5/12,h,k,a);
    else if(atlases.form)paint(c,atlases.form,876,600,104,336,x,y,h*104/336,h,k,a);
    else star(c,x,y,h*.12,gold,4);
}
function rings(c,t,k,w,h,y=0){
    c.save();c.translate(0,y);c.scale(1,h/w);
    lux(c,0,0,0,w,w,k,t);
    crest(c,0,0,w*.414,k*.76,-t*.5);
    c.restore();
}
function shards(c,t,r,k,lite,col=gold){
    if(t<=0||t>=1)return;
    const a=c.globalAlpha;
    for(let i=0;i<(lite?6:16);i++){
        const [x,y,z,v]=seeds[52+i],u=clamp((t-.18*y)*1.26);
        if(u<=0||u>=1)continue;
        const d=(.29+.68*z)*r*ease(u),angle=x*TAU+.32*u;
        const X=d*cos(angle),Y=d*sin(angle)+40*u*u;
        c.globalAlpha=a*k*bell(u,0,.07,.56,1);
        const w=(2+5*v)*(.36+.64*abs(cos(angle+7*u)));
        c.save();c.translate(X,Y);c.rotate(angle+u*6.2*(y>.5?-1:1));
        diamond(c,0,0,w,2+v*14,col);
        path(c,[0,-2-v*14,0,2+v*14,w,0],i%3?"#ad5a22":white);
        c.restore();
    }
    c.globalAlpha=a;
}
function arrival(c,t,id,lite,actor){
    const reveal=smooth(.061,.308,t),exit=smooth(.746,.993,t);
    const spread=ease((t-.103)*3.84);
    const y=33*(1-reveal)-19*exit;
    shade(c,218,.96);
    const orbitTime=smooth(.033,.415,t),spark=bell(t,.115,.263,.296,.418);
    const ring=107+91*orbitTime;
    lux(c,7,0,-8,419,419,.74-.21*reveal,-.39+t*.71);
    lux(c,0,0,-4,2.1*ring,2.1*ring,.53-.364*spread+.18*exit,-t*.42);
    crest(c,0,-4,ring,.89-.586*spread+.24*exit,.43*(1-spread)-.12*t);
    // 印章先环绕，再让开正面的头和六须，收束时只留下当前一印。
    const wave=bell(t,.013,.088,.191,.337);
    if(wave>0){
        for(let j=0;j<7;j++){
            const a=TAU*j/7-PI*.51+(1-orbitTime)*1.63;
            const r=ring*(.735+.247*orbitTime);
            gem(c,j,r*cos(a),r*sin(a)-4,(j===id?29:22)*(.78+.22*wave),wave);
        }
    }
    rings(c,-t*1.25,.55+.12*spark,373*reveal+1,71+18*reveal,149-6*reveal);
    shade(c,169,.29+.54*reveal);
    c.save();c.translate(0,y);c.globalAlpha*=reveal*(1-exit);
    const yaw=.57*(1-smooth(.135,.462,t))+.22+.14*smooth(.546,.819,t);
    c.rotate(.036*sin(TAU*t)*reveal);
    spirit(c,t,.47+.529*reveal+.019*sin(6*t)-.196*exit,yaw,spread,spark*.59,lite,actor);
    c.restore();
    if(!lite){
        burst(c,(t-.211)*1.9,honey,33,197);
        for(let j=0;j<7;j++){
            const a=j*TAU/7-PI*.5-.12*t,r=ring*.815,f=sin(13*t+2.7*j);
            const x=cos(a)*r,y=sin(a)*r-4;
            if(f>0)star(c,x,y,1+6*f,white,1.36);
        }
    }
    motes(c,t,gold,lite?14:38,185,true);
    lux(c,10,0,3,253,346,bell(t,.018,.131,.157,.297),-.1);
    const fold=smooth(.692,.918,t);
    if(fold>0){
        const yy=152-136*fold;
        const f=bell(t,.69,.84,.896,.997);
        lux(c,10,0,yy,214,96,f*.65);
        gem(c,id,0,yy,18+43*fold,f);
    }
}
function transition(c,t,n,lite){
    const id=n%10,slot=Math.floor(n/10),col=tint[id]||gold;
    const f=ease(t*4.5),w=99*f;
    c.save();c.translate(0,68+38*(1-f)-15*smooth(.7,1,t));
    glow(c,0,0,164,col,.57,63);
    if(!lite){
        for(let s=-1;s<=1;s+=2){
            c.save();c.scale(s,1);relic(c,224,800,384,384,86*f,-14,108*f,81,.9,.28);c.restore()
        }
    }
    const metalRim=metal(c,67,18);
    path(c,[-w,-2,-w*.7,-19,w*.7,-19,w,-2,w*.7,19,-w*.7,19],"#121024ee",metalRim,1.8);
    gem(c,id,-36*f,-2,29*f);
    if(f>.45){
        c.font=sealFont;c.fillStyle=white;
        c.textAlign="center";c.textBaseline="middle";c.fillText(sealText[id]||"无印",18,1);
    }
    for(let j=0;j<7;j++){
        const chosen=slot===j,x=(j-3)*12*f;
        if(chosen)glow(c,x,27,22,col,.86);
        diamond(c,x,27,chosen?5:2.8,chosen?8:4.4,chosen?white:ink,chosen?col:gold,1);
    }
    lux(c,10,-112+226*f,0,139,54,bell(t,0,.08,.16,.4));c.restore();
    if(!lite)motes(c,t,col,14,126,true);
}
// 两扇门各绕外侧竖轴展开，地面与门缝的光宽跟随开度，积伤数映到门前的光点。
function gate(c,t,n,lite){
    const show=ease(t*4.9),open=smooth(.158,.536,t),rise=smooth(.63,.95,t);
    c.translate(0,36*(1-show)-13*rise);
    shade(c,226,.92);
    lux(c,0,0,-12,430,430,.27+.13*open,-.36*t);
    crest(c,0,-18,187*show,.327,.2*(1-open));
    rings(c,t*.72,.75,414*show+1,98,122);
    c.save();const scale=.456+.177*show+.032*sin(PI*open);
    c.scale(scale,scale);
    relic(c,0,0,512,608,0,0,512,608);
    for(let s=-1;s<=1;s+=2){
        c.save();c.scale(s,1);
        c.translate(-106,0);c.transform(.04+.96*cos(open*1.535),.221*open,0,1+.084*open,0,0);
        relic(c,512,0,128,400,53,-17,128,400,1-.13*open);c.restore();
    }
    c.restore();
    const k=bell(t,.125,.335,.476,.718);
    lux(c,10,0,-13,90+269*open,364,k,.03);
    glow(c,0,-2,5+51*open,paleLight,.62*k,177);
    if(!lite){
        for(let j=0;j<9;j++){
            const [a,b,d]=seeds[j],x=(a-.5)*211;
            const k=bell(t,.23+b*.14,.48,.58,.87);
            if(k>0)glow(c,x,-19-109*(t-.4),2.4+3*d,white,k*.84,102+51*d);
        }
        burst(c,(t-.3)*1.65,gold,27,196);
    }
    motes(c,t,gold,lite?16:47,184,true);
    const num=Math.max(1,Math.min(n,8));
    for(let i=0;i<num;i++){
        const x=(i-(num-1)/2)*19;
        const y=131-.00136*x*x-13*rise;
        glow(c,x,y,17,honey,.99);
        diamond(c,x,y,6.1,10.8,"#57210e",gold,1.35);star(c,x,y,5.2,white,1.87);
    }
    if(n>8){
        c.textAlign="center";c.fillStyle=white;c.font=gateFont;
        c.fillText("+"+n,0,159);
    }
    if(!atlases.relic){glow(c,0,0,107,white,.81,198);arc(c,100,gold,2)}
}

// 弹道沿两名玩家的连线。光束到达只收尾，命中碎片只由单独的伤害事件创建。
function beam(c,t,x,y,reflect,lite,actor){
    const D=Math.hypot(x,y),alpha=Math.atan2(y,x),s=x<0?-1:1;
    const a=reflect? .212:.134, b=reflect? .405:.317;
    const u=ease((t-a)/(b-a)),hold=bell(t,.02,a,.401,.754);
    const col=reflect?"#ff4561":"#ffbc33",hot=reflect?"#ffb5cd":paleLight;
    const r=Math.min(D*.21,73),end=r+(D-r)*u;
    c.save();
    shade(c,167,.96*bell(t,0,.126,.49,.77));
    if(reflect){
        lux(c,6,0,0,332,332,bell(t,0,.23,.28,.74),t*1.1);
        crest(c,0,0,149,.81,-.39+t*.51);
        for(let j=0;j<4;j++){
            const theta=j*PI*.5+t*1.47;
            prism(c,cos(theta)*83,sin(theta)*83,89,.85,theta+.5*PI,2);
        }
        gem(c,2,0,0,44+11*sin(PI*hold));
    }else{
        lux(c,7,0,0,334,334,.52*hold,t*.73);
        crest(c,0,-4,157*ease(t*7),.272*(1-smooth(.49,.7,t)),.48*(1-t));
        shade(c,133,.64*hold);
        const aim=smooth(.016,.209,t),drive=bell(t,.12,.233,.25,.55);
        c.scale(s,1);c.translate(-8*drive,-6*sin(t*6));
        c.rotate(.24*aim-.105*drive);
        c.globalAlpha*=bell(t,0,.105,.529,.81);
        spirit(c,t+.1,.61+.132*aim,.37+.61*aim,.78+.19*aim,hold*.89,lite,actor);
    }
    c.restore();
    c.save();c.rotate(alpha);
    glow(c,r,0,103,col,.84*hold);
    if(!lite)burst(c,t*2.41,col,26,127,true);
    if(D>1&&u>.004){
        const from=Math.max(0,r*.36+(D-r*.36)*smooth(.461,.854,t)),l=Math.max(0,end-from);
        const power=bell(t,a,a+.047,.42,.868);
        if(l>1&&power>.001){
            const height=(reflect?113:99)*(.56+.48*power+.08*cos(36*t));
            const center=from+l*.5;
            lux(c,reflect?9:8,center,0,l,height,power);
            if(!lite)lux(c,reflect?9:8,center,0,l,height*.67,.63*power,PI);
            c.save();c.globalAlpha*=power;
            const hotcore=3+6*hold;
            path(c,[from,0,from+l*.11,-hotcore,end,0,from+l*.27,hotcore],white);
            for(let sign=-1;sign<=1;sign+=2){
                const z=sign*(38+18*sin(t*20));
                c.beginPath();c.moveTo(from,0);c.bezierCurveTo(from+l*.29,z,from+l*.59,-1.09*z,end,0);
                c.strokeStyle=hot;c.lineWidth=2.45;c.stroke();c.strokeStyle=white;c.lineWidth=.99;c.stroke();
            }
            if(!lite)for(let j=0;j<23;j++){
                const [a,b,d]=seeds[17+j],h=(a+3.8*t)%1,xx=from+l*h,yy=(b-.5)*(43+27*d)*sin(PI*h);
                line(c,xx,yy,Math.max(from,xx-17*d),yy-.4,b<.44?white:col,.63+d);
            }
            c.restore();
        }
        if(u<.98)lux(c,reflect?6:10,end,0,91,91,.83*power,t*.39);
        // 飞行前缘收为圆头，沿束线消散。此处不绘制冲击。
        const edge=Math.min(end-from,42)*.38;
        if(edge>0)glow(c,end-edge*.38,0,edge*1.6,hot,.81*power,edge*.82);
        for(let i=0;i<(lite?1:3);i++){
            const v=clamp((t-a-.066*i)*2.58);
            if(v<=0||v>=1)continue;
            const w=Math.min(D*.63,58+119*v),x0=Math.min(end,r+i*24+v*(D-r)*.56);
            c.save();c.translate(x0,0);c.scale(.27+.055*i,1);
            if(!reflect)lux(c,0,0,0,w,w,.84*sin(v*PI),v*.61);
            else arc(c,w*.326,"#ff95bbbd",2);
            if(!lite)crest(c,0,0,w*.397,.77*sin(PI*v),v);c.restore();
        }
    }
    lux(c,reflect?6:10,r,0,144+71*hold,179,hold,t*.22);
    if(D<1)glow(c,0,0,96,col,.92*hold);
    c.restore();
    if(t>.36)motes(c,t,col,lite?8:21,140,true);
}
function hit(c,t,lite){
    const u=ease(t*2.42),k=bell(t,.001,.064,.24,.755);
    shade(c,176,k*.46);
    lux(c,0,0,0,65+400*u,65+400*u,.85*bell(t,0,.12,.18,.77),t*.7);
    lux(c,2,0,0,153+284*u,179+254*u,k*.936,.1+t*.32);
    if(!lite){
        c.save();c.rotate(-.41);
        lux(c,10,0,0,407,157,k);c.restore();
        shards(c,t,215,1,false);
    }
    burst(c,t,honey,lite?20:53,218);
    flash(c,0,0,142,paleLight,bell(t,0,.058,.092,.323));
    motes(c,t,gold,lite?11:29,177,true);
}
function rain(c,t,x,y,n,lite,actor){
    const D=Math.hypot(x,y),count=Math.min(8,Math.max(1,n||1)),s=x<0?-1:1;
    if(D>1){
        c.save();const a=bell(t,0,.14,.444,.702);c.globalAlpha*=a;
        shade(c,178,.9);
        lux(c,7,0,0,347,347,.427,t*.74);
        crest(c,0,0,144,.31,.7*t);
        shade(c,148,.69);
        c.scale(s,1);c.rotate(.15*smooth(.06,.33,t));
        spirit(c,t+.37,.736,.25+.68*smooth(.061,.3,t),.85+.13*sin(PI*t),a*.65,lite,actor);
        c.restore();
        if(t<.669)for(let i=0;i<(lite?3:7);i++){
            const start=.046+.024*i,u=clamp((t-start)*2.85);
            if(u<=0||u>=1)continue;
            const ax=x*u,ay=(y-96)*u-(56+9*i)*sin(PI*u)+(i-3)*12*u;
            const dir=Math.atan2(y-96-(56+9*i)*PI*cos(PI*u),x);
            const k=bell(u,0,.24,.77,1);
            lux(c,8,ax,ay,Math.min(D,66+78*u),16+i*1.3,k,dir);
            if(!lite)star(c,ax,ay,5.6,white,1.6);
        }
    }
    c.save();c.translate(x,y);
    const cast=bell(t,.15,.337,.665,.898),spark=bell(t,.35,.48,.568,.82);
    shade(c,193,cast*.82);
    const emerge=ease((t-.14)*4.1);
    rings(c,t*1.64,cast,346*emerge+1,90,-111);
    if(!lite)rings(c,-t*1.31,spark*.81,372*emerge+1,105,86);
    // 将卡背带到光阵，穿过阵面后翻转，重铸完毕向下回落。
    for(let j=0;j<count;j++){
        const p=(j-(count-1)*.5)/Math.max(1,count-1),q=clamp((t-.202-j*.013)*1.61);
        if(q<=0||q>=1)continue;
        const x0=220*p*(.46+.54*sin(PI*q)),y0=57-131*sin(PI*q)+24*abs(p);
        const tilt=.57*p+.14*sin(PI*q*2),rot=.09+.91*abs(cos(PI*q));
        card(c,x0,y0,39,Math.min(1,1.8*sin(PI*q)),tilt,q<.5?1:0,rot);
        if(!lite&&q>.35&&q<.69)glow(c,x0,y0,30,honey,.88);
    }
    const shots=lite?6:11;
    for(let j=0;j<shots;j++){
        const f=(j%2===0?1:-1)*Math.ceil(j/2)/Math.ceil(shots/2);
        const u=clamp((t-.24-((j*3)%shots)*.027)*3.27);
        if(u<=0||u>=1)continue;
        const x0=146*f-44*(u-.15),y0=-106+230*u*u;
        // 光刃从阵面下方抽出，尾迹的上端始终留在阵内。
        const h=(98+28*sin(j*2.36))*(.12+.88*smooth(.049,.503,u));
        const k=bell(u,0,.19,.77,1);
        const trail=Math.min(126,y0+120);
        lux(c,8,x0+trail*.113,y0-trail*.467,trail,31,.86*k,-1.34);
        prism(c,x0,y0,h,k,-2.91);
        if(u>.58)lux(c,10,x0-6,y0+19,100,100,k*.83);
        else if(!lite&&u<.236)glow(c,x0,-111,21,honey,k,9);
    }
    lux(c,10,0,12,338,107,.86*spark,-.23);
    if(!lite)shards(c,(t-.401)*1.73,181,.88,false);
    motes(c,t,gold,lite?13:32,187,true);
    c.restore();
}

// 七印各自的运动。虚无将卡背吸入黑心，元素让冰与火相向交锋。
function eclipse(c,t,lite){
    const u=ease(t*4.52),close=smooth(.59,.851,t),r=396*u*(1-.904*close);
    shade(c,204,.9);
    lux(c,7,0,0,r*1.1,r*1.1,.81,-2.41*t);
    lux(c,1,0,0,r,r,1,.24-2.2*t);
    c.save();c.rotate(-.293-.24*t);c.scale(1,.34);
    crest(c,0,0,r*.49,.69,3.08*t);
    if(!lite)lux(c,7,0,0,r*1.21,r*1.21,.79,3.39*t);
    c.restore();
    // 前方的吸积盘遮住卡背下缘。
    const a=smooth(.094,.651,t),angle=-1.15+a*3.2;
    const x=136*(1-a)*cos(angle),y=103*(1-a)*sin(angle);
    card(c,x,y,60*(1-a*a)+8,1-a*a,angle*.82,1,1-.81*a);
    if(!lite&&a>.06&&a<.88){
        c.save();c.translate(x,y);c.rotate(angle);
        for(let j=0;j<7;j++){
            const q=(a*2+seeds[j][1])%1;
            const r=21+q*54;
            diamond(c,-r,(seeds[j][2]-.5)*r,1+3*(1-q),2+6*(1-q),j%2?gold:"#c5b1ff");
        }
        c.restore();
    }
    c.save();c.scale(1,.66);
    arc(c,r*.202,"#dec1ffe8",2.1,.38,3.02);
    arc(c,r*.212,"#9c91ff7c",1.1,.66,3.3);
    c.restore();
    if(!lite){
        for(let j=0;j<13;j++){
            const [v,w,b]=seeds[5+j],q=(w+t*1.2)%1;
            const rho=r*(.15+.36*q),z=v*TAU+3.28*q-t;
            const X=rho*cos(z),Y=.63*rho*sin(z);
            const h=5+11*b;
            c.save();c.translate(X,Y);c.rotate(z+.43);
            c.globalAlpha*=sin(PI*q);
            diamond(c,0,0,h*.25,h,ink,j%2?"#d6c7ff":"#8072cf",1.1);
            c.restore();
        }
    }
    lux(c,11,0,0,300,124,bell(t,.574,.726,.755,.935),-.51);
    burst(c,t,tint[0],lite?13:37,207,true);
}
function element(c,t,lite){
    const spread=ease(t*3.68),h=bell(t,.02,.38,.57,.895);
    shade(c,210,.93);lux(c,4,0,0,439*spread,439*spread,1,-.83+t*3.16);
    const ang=-.46+smooth(.09,.76,t)*3.03;
    for(let i=0;i<2;i++){
        const col=i?"#ff792b":"#4cdeff",a=ang+i*PI,r=127-43*h;
        const x=cos(a)*r,y=sin(a)*r;
        glow(c,x,y,87,col,.81);
        prism(c,x,y,114+16*h,1,a+.28,i+1);
        lux(c,i?10:11,x,y,101,110,.76,-a);
        if(!lite){
            for(let j=0;j<11;j++){
                const [u,v,w]=seeds[j+18*i];
                const theta=a-(j+1)*.158,rho=r+16*sin(u*TAU)+31*v;
                const px=rho*cos(theta),py=rho*sin(theta);
                if(j%3===0)prism(c,px,py,25+27*w,.83,theta-.4,i+1);
                else glow(c,px,py,4+15*w,col,.69);
            }
        }
    }
    gem(c,1,0,0,23+17*h,h);
    lux(c,11,0,0,331,265,bell(t,.41,.562,.59,.75),t*1.86);
    burst(c,(t-.47)*1.94,"#a8edff",lite?14:31,189);
}
// 花开与花合用同一条时间轨迹，能量沿相反方向穿过花心。
function life(c,t,n,lite){
    const up=n>=0,u=up?t:1-t,col=up?tint[3]:"#ff82ab";
    const bloom=smooth(.06,.669,u),r=122+252*bloom;
    c.save();c.translate(0,37-37*bloom);shade(c,208,.89);
    lux(c,5,0,12,r*1.134,r*1.134,(up?1:.41)*(.62+.38*bloom),u*1.04);
    if(!up)lux(c,6,0,16,r*1.05,r*1.039,.83,-u*.44);
    if(!lite)rings(c,u,.75,325+76*bloom,80,109);
    for(let j=0;j<(lite?2:3);j++){
        const count=j===0?7:j===1?9:6;
        for(let i=0;i<count;i++){
            const theta=i*TAU/count+.04+j*1.37+(j===1?1:-1)*.3*bloom;
            const phase=smooth(.016+.102*j+.05*sin(3*i),.555+.116*j+.05*sin(3*i),u);
            const len=(j===0?120:j===1?94:66)*(.36+.67*phase+.036*cos(10*u+2*i));
            const rho=(.209+.64*phase)*len;
            const x=rho*sin(theta), y=-rho*cos(theta)*(.66+.13*phase)-5*j;
            if(atlases.form)paint(c,atlases.form,980,600+(j===0||up&&j===2?0:168),100,168,x,y,len*(.36+.216*phase),len,.96,theta-.48+.56*phase);
            else star(c,x,y,len*.12,col,1.9);
        }
    }
    const y=108-u*228;
    glow(c,0,y,42,col,.91,114);
    lux(c,up?11:10,0,y,118,185,.847,u*.61);
    gem(c,3,0,-5,22+10*sqrt(bloom),.97);
    if(!lite)for(let i=0;i<14;i++){
        const [a,b,v]=seeds[10+i],p=(a+u*.77)%1;
        const x=(b-.5)*340+19*sin(PI*p),y=156-325*p;
        paint(c,atlases.form,980,600+(i%3?0:168),100,168,x,y,6+6*v,13+12*v,sin(p*PI),v*6+u*4);
    }
    motes(c,u,col,lite?12:34,178,true);
    c.restore();
}
function swap(c,t,n,lite){
    const left=Math.floor(n/10)%10,right=n%10;
    const ida=n>=1000?Math.floor(n/1000)-1:left,idb=n>=1000?Math.floor(n/100)%10-1:right;
    const step=smooth(.156,.765,t),angle=PI*step,hot=sin(PI*step);
    shade(c,211,.94);
    lux(c,7,0,0,417,417,.72,.45+angle*.7);
    crest(c,0,0,175,.8,-.16-.41*angle);
    c.save();c.rotate(.03);c.scale(1,.86);
    arc(c,99,"#ffed9c9a",1.6);arc(c,94,"#e4bb756a",1.4);
    for(let i=0;i<2;i++){
        const id=i?ida:idb;
        const a=angle+i*PI;
        arc(c,99,tint[id]||gold,4,a-.18-.75*hot,a);
        arc(c,99,white,1.8,a-.5-.49*hot,a);
    }
    c.restore();
    for(let i=0;i<2;i++){
        const x=i?98:-98,y=68;
        c.save();c.translate(x,y);
        path(c,[-22,0,-14,-13,14,-13,22,0,14,13,-14,13],"#131024",gold,1.15);
        c.fillStyle=white;c.textAlign="center";c.textBaseline="middle";c.font=slotFont;
        c.fillText(String((i?right:left)+1),0,0);c.restore();
    }
    // 中央只放交织的两股光，避免交换轮回本身时多出第三枚印章。
    c.save();c.rotate(2*angle+.46*t);
    for(let i=0;i<2;i++){
        const col=i?"#94e9ff":paleLight;
        c.rotate(PI);
        arc(c,26,col,1.64,-1.32,1.1);
        arc(c,31,col,.95,-1.02,1.62);
        glow(c,14,22,16,col,.89);
        star(c,14,22,6,col,1.4);
        path(c,[9,14,13,24,26,19,16,29],white);
    }
    star(c,0,0,10+7*hot,white,1.42);c.restore();
    for(let i=0;i<2;i++){
        const a=angle+i*PI,x=99*cos(a),y=85*sin(a);
        const id=i?ida:idb;
        gem(c,id,x,y,43+8*sin(a),1,.16*sin(a));
        if(!lite)lux(c,i?10:11,x-21,y-20,71,71,.66*hot);
    }
    lux(c,10,0,0,297,181,bell(t,.666,.767,.779,.926),-.1);
    if(!lite)burst(c,(t-.629)*2.58,gold,22,181);
}
function rebirth(c,t,lite){
    const rev=smooth(.135,.542,t),returning=smooth(.46,.78,t),w=sin(PI*rev);
    shade(c,213,.96);
    lux(c,7,0,0,392,392,.64*(1-returning),-t*.78);
    const r=299+115*rev;
    lux(c,0,0,0,r,r,.39+.43*rev,.57*t);
    crest(c,0,0,133+41*rev,.7,-1.07*rev);
    for(let s=-1;s<=1;s+=2){
        c.save();c.scale(s,1);c.translate(17,45);
        const spread=ease((t-.371)*3.39);
        c.rotate(-.46+.59*spread+.085*sin(12*t));
        const width=56+132*spread+6*sin(10*t);
        relic(c,224,800,384,384,width*.4,-width*.334,width,width,spread);
        c.restore()
    }
    c.save();c.rotate(rev*PI);c.scale(.67-.134*w,.67-.134*w);
    relic(c,0,800,224,384,0,0,224,384);
    // 两端的沙量此消彼长，金砂穿过腰口逆流。
    for(let s=-1;s<=1;s+=2){
        c.save();c.scale(1,s);
        const h=8+65*(s===1?1-returning:returning);
        const width=69-h*.48;
        c.beginPath();c.moveTo(-74,116);
        c.bezierCurveTo(-69,64,-45,48,-9,22);c.lineTo(9,22);
        c.bezierCurveTo(45,48,69,64,74,116);c.closePath();c.clip();
        const sand=lite?honey:gradient(c.createLinearGradient(-4,99-h,6,119),["#fff5c0","#ffbd3c","#b35311","#ffd373"]);
        path(c,[-79,116,-width-15,120-h,0,99-h,width+16,120-h,79,116],sand);
        path(c,[-width-7,118-h,0,99-h,width+9,118-h,0,110-h],paleLight);
        if(!lite)for(let j=0;j<26;j++){
            const [a,b,d]=seeds[j];
            const x=(a-.5)*125,y=115-h*b+(abs(x)*.18);
            if(y<114)disc(c,x,y,.5+d,white);
        }
        c.restore()
    }
    for(let j=0;j<(lite?13:32);j++){
        const [a,b,d]=seeds[19+j],u=(t*1.6+a)%1,y=198*(.5-u);
        disc(c,(b-.5)*(5+abs(y)*.173),y,1.1+1.98*d,j%4?white:honey);
    }
    glow(c,0,0,9+15*rev,honey,.91,107);
    c.restore();
    const bright=bell(t,.432,.562,.606,.746);
    lux(c,10,0,0,331,341,bright*.91,t*.22);
    if(!lite)shards(c,(t-.44)*1.92,194,.92,false);
    motes(c,t,gold,lite?14:41,190,true);
}
function infinite(c,t,n,lite){
    const r=ease(t*4.31),k=bell(t,.018,.244,.58,.84);
    shade(c,193,.87);
    lux(c,7,0,0,402,371,.9,-t*1.21);
    const w=325*r;
    relic(c,928,800,352,384,0,-16,w,w*384/352,1,-.08+.11*t);
    for(let j=0;j<(lite?5:13);j++){
        const a=TAU*(t*1.23+j/18),x=131*r*sin(a),y=-16+58*r*sin(2*a);
        const powr=1-j*.063;
        if(!j)lux(c,11,x,y,98,98,k);
        else glow(c,x,y,8+10*powr,"#96eaff",k*powr);
    }
    const count=Math.max(1,Math.min(8,n||1));
    for(let i=0;i<count;i++){
        const u=clamp((t-.054-.052*i)*2.31),g=i-(count-1)*.5;
        const x=g*31*ease(u),y=99-146*(1-u)+4*g*g+18*smooth(.61,.98,t);
        card(c,x,y,35,Math.min(1,u*2),g*.138,1,.15+.85*ease(u));
        if(!lite&&u<.86)glow(c,x,y,28,"#5ae7ff",u);
    }
    if(!lite)motes(c,t,tint[5],26,177,true);
}
function shield(c,t,n,lite){
    const open=ease(t*4.51),pulse=bell(t,.31,.434,.463,.623);
    const r=390*open+16*pulse;
    shade(c,211,.69);
    lux(c,0,0,0,r*1.139,r*1.136,.49,-.54*t);
    crest(c,0,0,176*open,.79,.39*t);
    for(let i=0;i<8;i++){
        const a=TAU*(i/8+t*.108),rho=(107+14*sin(5*t+i))*(.49+.51*open);
        const x=cos(a)*rho,y=sin(a)*rho;
        relic(c,512,400,128,176,x,y,58*open,80*open,.92,a+PI*.5);
        if(!lite)glow(c,x,y,15,honey,.66);
    }
    lux(c,3,0,0,r,r,1,-.051+t*.108);
    const angle=-.82,dx=.377*r*cos(angle),dy=.377*r*sin(angle);
    lux(c,10,dx,dy,98+139*pulse,89+65*pulse,.56+.44*pulse,.023);
    // 一张牌在即将越界时被拦下，然后回落到所属武将处。
    const travel=t<.44?smooth(.105,.44,t):1-smooth(.447,.785,t);
    if(n===1&&travel>0){
        const x=-32+travel*(dx+16),y=101+travel*(dy-73);
        const alpha=bell(t,.106,.24,.587,.791);
        card(c,x,y,44,alpha,.28+.44*travel,0,1-.35*travel);
    }
    gem(c,6,0,1,31+6*open);
    if(!lite){
        c.save();c.translate(dx,dy);burst(c,(t-.339)*2.12,honey,25,87);c.restore();
        motes(c,t,gold,41,168,true);
    }
    if(!atlases.light)arc(c,r*.38,gold,2);
}


export function drawPuni(c,key,t,n=0,x=0,y=0,lite=false,actor=null) {
    if(t<=0||t>=1||!durations[key])return;
    c.save();c.globalAlpha*=bell(t,0,key==="hit"? .04:.083,.724,1);c.lineJoin="round";
    try{
        switch(key){
            case "arrival": arrival(c,t,n,lite,actor);break;
            case "holy": shield(c,t,n,lite);break;
            case "rebirth": rebirth(c,t,lite);break;
            case "seal": transition(c,t,n,lite);break;
            case "gate": gate(c,t,n,lite);break;
            case "void": eclipse(c,t,lite);break;
            case "element": c.translate(x,y);element(c,t,lite);break;
            case "life": life(c,t,n,lite);break;
            case "swap": swap(c,t,n,lite);break;
            case "infinite": infinite(c,t,n,lite);break;
            case "beam": case "return": beam(c,t,x,y,key==="return",lite,actor);break;
            case "rain": rain(c,t,x,y,n,lite,actor);break;
            case "hit": c.translate(x,y);hit(c,t,lite);break;
        }
    }finally{c.restore()}
}

// 实战层。只在有动作时存在；不等待动画，不占用游戏事件队列。
const active=new Set();
// 圣堂把体力抬到 8 时，沿用门的开度，在同一张画布上由开门过渡到降临。
const gateSpan=780, gateLead=610;
let frame=0, lastHeavy=0, previous=0;
function drop(job){
    active.delete(job);job.el.remove();
    job.actor?.close();
}
function closeAll(){
    for(const job of active)drop(job);
    if(frame)cancelAnimationFrame(frame);
    frame=previous=0;
    document.removeEventListener("visibilitychange",visibility);
    window.removeEventListener("pagehide",closeAll);
}
function visibility(){if(document.hidden)closeAll()}
function tick(now){
    frame=0;
    const start=performance.now();
    if(previous&&now-previous>26)lastHeavy=now+650;
    previous=now;
    for(const job of active){
        const {el,p,q,c,key,n,x,y,size,ox,oy}=job;
        const t=(now-job.start)/durations[key];
        if(t>=1||!p.isConnected||!q.isConnected||!el.isConnected||document.hidden||lib.config?.animation===false){
            drop(job);continue;
        }
        if(now+(job.actor?1.6:0)<job.next||(t<=0&&!job.gate))continue;
        const lite=job.lite||active.size>2||lastHeavy>now;
        // 法阵和弹道跟随出框骨骼的 60 帧节奏，低画质只减少像素和装饰。
        if(job.actor){
            const step=1000/60;
            job.next=(job.next&&now-job.next<step?job.next:now)+step;
        }else job.next=now+(lite?31:14);
        try{
            c.resetTransform();c.clearRect(0,0,el.width,el.height);
            c.setTransform(size,0,0,size,ox,oy);
            if(job.gate){
                const phase=(now-job.gate.start)/gateSpan;
                if(phase<1){
                    c.setTransform(size,0,0,size,ox+job.gate.dx,oy+job.gate.dy);
                    drawPuni(c,"gate",phase,job.gate.n,0,0,lite);
                    c.setTransform(size,0,0,size,ox,oy);
                }
                else job.gate=null;
            }
            if(t>0)drawPuni(c,key,t,n,x,y,lite,job.actor);
        }catch(error){
            drop(job);
            console.error("[朔夜] 谱尼绘制失败",key,error);
        }
    }
    if(performance.now()-start>5.4)lastHeavy=now+640;
    if(active.size)frame=requestAnimationFrame(tick);
    else closeAll();
}
export function playPuniFx(player,key,target,n=0){
    if(!durations[key]||typeof document==="undefined"||document.hidden)return;
    // 骨骼有独立开关。关掉游戏特效只关闭粒子、印章与弹道。
    if(lib.config?.animation===false){
        try{lib.shuoyeSpine?.effect?.(player,key,n,target)}catch{}
        return;
    }
    const beamLike=key==="beam"||key==="return"||key==="rain";
    const p=beamLike?player:target||player,q=target||p;
    if(!p?.isConnected||!q?.isConnected||p.classList.contains("unseen")&&p.name2!=="shuoye_puni")return;
    try{
        warmPuni();
        // 易位广播发出前已同步新顺序，按交换后的另一位置取回原印。只读一次，演出中不访问游戏状态。
        if(key==="swap"){
            const order=p.storage?.shuoye_pn_zhenshen?.order;
            const a=Math.floor(n/10),b=n%10;
            if(order&&order[a]!=null&&order[b]!=null)n+=(order[b]+1)*1000+(order[a]+1)*100;
        }
        const now=performance.now();
        const major=key!=="seal"&&key!=="infinite";
        const eight=key==="arrival"&&n===7;
        let gate=null,landing=now;
        for(const old of active){
            // 元素替代本次魔闪光的命中特效，只延后画面，不等待或截短出框动作。
            if(key==="element" && old.key==="beam" && old.q===q && old.p===player){
                landing=Math.max(landing,old.start+durations.beam*.317);
            }
            if(key==="hit" && old.key==="beam" && old.q===q && old.p===player){
                // 极快出伤时把弹道推进至落点，不能让命中先于光束抵达。
                old.start=Math.min(old.start,now-durations.beam*.316);old.next=0;
            }
            if(old.p!==p)continue;
            if(eight&&old.key==="gate"){
                const phase=clamp((now-old.start)/durations.gate);
                if(phase<1)gate={start:now-phase*gateSpan,n:old.n};
                drop(old);
                continue;
            }
            if(eight&&old.key==="seal"){drop(old);continue}
            if(old.key===key && old.q===q){
                if(now-old.start<115 && key!=="seal" && !eight)return;
                drop(old);
            } else if(old.key==="seal" && major && now-old.start<140)drop(old);
            else if(key==="seal"&&now-old.start<210&&old.key!=="infinite")return;
        }
        const a=p.getBoundingClientRect(),b=q===p?a:q.getBoundingClientRect();
        if(a.width<2||b.width<2||a.height<2||b.height<2)return;
        const edge=Math.min(innerWidth,innerHeight);
        const compact=edge<540||Math.min(a.width,b.width)<107;
        const lite=!!lib.config?.low_performance||!!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
        const busy=now<lastHeavy;
        const narrow=lite||busy||compact&&active.size>=2;
        while(active.size>=(narrow?3:5))drop(active.values().next().value);
        const start=gate?Math.max(now,gate.start+gateLead):landing;
        let actor=null;
        try{actor=lib.shuoyeSpine?.effect?.(player,key,n,target,{start,span:durations[key]})}catch{}
        const base=Math.max(.38,Math.min(1.38,Math.min(a.width,b.width)/176));
        const unit=key==="arrival"&&actor?.size?Math.max(base,Math.min(2.2,actor.size/490)):base;
        // 光束起点跟随离开牌框的真身，终点仍对准实际目标。
        const sx=a.left+a.width*.5,sy=a.top+a.height*.5;
        const x0=actor?.x??sx,y0=actor?.y??sy;
        const dx=q===p?0:b.left+b.width*.5-x0,dy=q===p?0:b.top+b.height*.5-y0;
        if(gate){gate.dx=sx-x0;gate.dy=sy-y0;}
        const pad=(key==="seal"?159:key==="rain"?236:beamLike?184:224)*unit;
        const l=Math.max(0,Math.floor(x0+Math.min(dx,0,gate?.dx||0)-pad)),top=Math.max(0,Math.floor(y0+Math.min(dy,0,gate?.dy||0)-pad));
        const w=Math.min(innerWidth,x0+Math.max(dx,0,gate?.dx||0)+pad)-l,h=Math.min(innerHeight,y0+Math.max(dy,0,gate?.dy||0)+pad)-top;
        if(w<1||h<1)return;
        // 高分屏不能让五层全尺寸画布叠加。连发时先减分辨率，再减次要装饰。
        const budget=narrow?[187000,151000,133000][active.size]:
            [462000,345000,220000,176000,145000][active.size];
        const ratio=Math.min(devicePixelRatio||1,narrow?1:compact?1.22:1.55,sqrt(budget/(w*h)));
        const el=document.createElement("canvas");
        el.className="shuoye-pn-vfx";el.dataset.pn=key;
        el.setAttribute("aria-hidden","true");
        el.style.cssText="position:fixed;pointer-events:none;transition:none;z-index:10002;left:"+l+"px;top:"+top+"px;width:"+w+"px;height:"+h+"px";
        el.width=Math.ceil(w*ratio);el.height=Math.ceil(h*ratio);
        const beamLayer=desktop2D&&actor&&key==="beam";
        if(beamLayer)el.style.willChange="transform";
        const c=el.getContext("2d",beamLayer?desktop2D:undefined);
        if(!c)return;
        document.documentElement.appendChild(el);
        if(gate){gate.dx*=ratio;gate.dy*=ratio;}
        active.add({p,q,el,c,key,n,gate,actor,lite:lite||compact&&active.size>0,start,next:0,x:dx/unit,y:dy/unit,size:ratio*unit,ox:(x0-l)*ratio,oy:(y0-top)*ratio});
        if(!frame){
            document.addEventListener("visibilitychange",visibility);
            window.addEventListener("pagehide",closeAll);
            frame=requestAnimationFrame(tick);
        }
    }catch(error){console.error("[朔夜] 谱尼演出创建失败",key,error)}
}
