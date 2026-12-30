// 朔夜 · 武将技能绘制。所有长度以牌宽 160 为基准，时间由各端本地计算。
// 每一帧仅依赖归一化进度和可见参数，回放拖动与实战使用同一张画。
const {sin,cos,PI,sqrt,abs,pow,min,max,hypot,atan2}=Math, tau=PI*2;
const sat=x=>max(0,min(1,x));
const part=(t,a,b)=>sat((t-a)/(b-a));
const smooth=x=>(x=sat(x),x*x*(3-2*x));
const out=x=>1-(1-sat(x))**3;
const snap=(t,a,b)=>out(part(t,a,b));
const rise=(t,a,b)=>smooth(part(t,a,b));
const gate=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
const mix=(x,y,t)=>x+(y-x)*t;
const seed=i=>{const v=sin(73.71*i+29.321)*24781.7;return v-Math.floor(v)};
// 每束飞屑共用同一组确定性初值。只缓存粒子的参数，不缓存某一帧或某位玩家。
const particles=[];
function particle(i){
    return particles[i]??={
        start:seed(i+2)*.13,end:.62+.38*seed(i*8),
        angle:seed(i*3+4)-.5,reach:.23+seed(i+78)*.77,width:.65+seed(i+.81)*1.35,
    };
}
const pearl='#fffce9',ice='#ccffff',gold='#ffd376',ink='#090c28',white='#ffffff';
const contours=new Map(),glows=new Map(),registry=new Map();
// 牌面技能的画布很小。主画布与预绘光晕使用同一后端，避免首播才提交大量矢量笔画。
const rasterKeys=new Set(['infinity','sunLance','sunWings','moonWings','plume','ivoryDragon']);
const rasterGlows=new Map();
export function localRaster(key){return rasterKeys.has(key)||typeof key==='string'&&key.startsWith('sy:')}
function register(times,draw,glowCache=glows){
    for(const [key,duration] of Object.entries(times))
        registry.set(key,{duration,draw,glowCache:localRaster(key)?rasterGlows:glowCache});
}
// 技能与原有演出共用画笔、贴图缓存与帧调度。
export function registerSkillArt({durations,drawSkill}){
    register(durations,drawSkill);
}
function curvePath(d){
    if(typeof d!=='string')return d;
    if(!contours.has(d)){
        // 画到较晚出场的角色也能复用路径。只淘汰最早进入缓存的轮廓。
        if(contours.size>=640)contours.delete(contours.keys().next().value);
        contours.set(d,new Path2D(d));
    }
    return contours.get(d);
}
function stops(gradient,colors){
    for(let i=0;i<colors.length;i++)gradient.addColorStop(i/(colors.length-1),colors[i]);
    return gradient;
}
function glowSprite(color,cache){
    if(!cache.has(color)){
        const el=document.createElement('canvas');el.width=el.height=112;
        const ctx=el.getContext('2d',cache===glows?undefined:{willReadFrequently:true}),g=ctx.createRadialGradient(56,56,0,56,56,56);
        for(const [p,a] of [[0,'ff'],[.09,'de'],[.24,'87'],[.46,'3d'],[.72,'12'],[1,'00']])g.addColorStop(p,color+a);
        ctx.fillStyle=g;ctx.fillRect(0,0,112,112);
        if(cache.size>95)cache.delete(cache.keys().next().value);
        cache.set(color,el);
    }
    return cache.get(color);
}
// 两侧轮廓连续提交，反向一侧只需一份临时坐标。单次绘制全程同步。
let ribbonBack=new Float64Array(128);
class Brush {
    constructor(c,light,glowCache=glows){this.c=c;this.light=light;this.glowCache=glowCache}
    at(x,y,a,sx,sy,fn){
        if(abs(sx)<.0001||abs(sy)<.0001)return;
        const c=this.c;c.save();c.translate(x,y);if(a)c.rotate(a);c.scale(sx,sy);fn();c.restore();
    }
    alpha(v,fn){
        if(v<.006)return;
        const c=this.c,old=c.globalAlpha;c.globalAlpha=old*sat(v);fn();c.globalAlpha=old;
    }
    p(d,fill,stroke,w=1){
        const c=this.c,path=curvePath(d);
        if(fill){c.fillStyle=fill;c.fill(path)}
        if(stroke&&w>0){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}
    }
    line(points,col,w=1,fill=null){
        const c=this.c;c.beginPath();c.moveTo(points[0],points[1]);
        for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
        if(fill){c.closePath();c.fillStyle=fill;c.fill()}
        if(col&&w>0){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
    }
    oval(x,y,rx,ry,fill,col,w=1,a=0,start=0,end=tau){
        if(rx<=0||ry<=0)return;
        const c=this.c;c.beginPath();c.ellipse(x,y,rx,ry,a,start,end);
        if(fill){c.fillStyle=fill;c.fill()}
        if(col&&w>0){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
    }
    grad(x,y,u,v,...cols){return stops(this.c.createLinearGradient(x,y,u,v),cols)}
    rad(x,y,r,...cols){return stops(this.c.createRadialGradient(x,y,0,x,y,max(.01,r)),cols)}
    glow(x,y,w,h,col,opacity=1,add=true){
        if(w<.1||h<.1||opacity<.005)return;
        const c=this.c,mode=c.globalCompositeOperation,old=c.globalAlpha;
        if(add)c.globalCompositeOperation='lighter';
        c.globalAlpha*=sat(opacity);
        c.drawImage(glowSprite(col,this.glowCache),x-w,y-h,w*2,h*2);
        c.globalAlpha=old;c.globalCompositeOperation=mode;
    }
    star(x,y,r,col=pearl,ratio=1,angle=0){
        if(r<=.2)return;
        this.glow(x,y,r*1.35,r*1.35,col,.45);
        this.at(x,y,angle,r/20,r*ratio/20,()=>{
            this.p('M-20 0 Q-2 -1 -1 -4 L0 -20 Q1 -2 4 -1 L20 0 Q2 1 1 4 L0 20 Q-1 2 -4 1Z',col);
            this.oval(0,0,1.75,1.75,white);
        });
    }
    // 弦长取样，沿法线收尖。弯曲的光迹和实体弧刃共用一条中线。
    ribbon(fn,width,col,n=26){
        if(this.light)n=max(7,n>>1);
        if(ribbonBack.length<2*(n+1))ribbonBack=new Float64Array(2*(n+1));
        const c=this.c,back=ribbonBack;
        let [x,y]=fn(0);
        c.beginPath();
        for(let j=0;j<=n;j++){
            const u=j/n,[xx,yy]=fn((j+1)/n);
            const d=hypot(xx-x,yy-y)||1,b=width(u)/d,dx=(yy-y)*b,dy=(x-xx)*b;
            if(j)c.lineTo(x+dx,y+dy);else c.moveTo(x+dx,y+dy);
            back[2*j]=x-dx;back[2*j+1]=y-dy;x=xx;y=yy;
        }
        for(let j=n;j>=0;j--)c.lineTo(back[2*j],back[2*j+1]);
        c.closePath();c.fillStyle=col;c.fill();
    }
    arc(x,y,rx,ry,a,b,w,col,rotation=0){
        const dx=cos(rotation),dy=sin(rotation);
        this.ribbon(u=>{
            const r=mix(a,b,u),px=rx*cos(r),py=ry*sin(r);
            return [x+px*dx-py*dy,y+px*dy+py*dx];
        },u=>w*sin(PI*u),col,abs(b-a)>4?44:24);
    }
    // 可重复的飞屑。速度沿入射角分布，离开爆心后减速并受重力影响。
    sparks(t,x,y,col,count=20,span=100,angle=0,spread=tau,gravity=18){
        if(t<=0||t>=1)return;
        const c=this.c,opacity=c.globalAlpha;
        for(let i=0;i<count;i+=this.light?2:1){
            const initial=particle(i),u=part(t,initial.start,initial.end);if(!u||1-u*u<.006)continue;
            const a=angle+initial.angle*spread,v=out(u),r=initial.reach*span;
            const dx=cos(a),dy=sin(a),xx=x+r*dx*v,yy=y+r*dy*v+gravity*u*u;
            const l=(1-u)**2*r*.24+1;
            c.globalAlpha=opacity*(1-u*u);
            if(i%6===0&&!this.light)this.star(xx,yy,(1-u)*6,col,1.45,.32);
            else {
                c.beginPath();c.moveTo(xx-l*dx,yy-l*dy-u*gravity*.08);c.lineTo(xx,yy);
                c.strokeStyle=i%3?col:pearl;c.lineWidth=initial.width;c.stroke();
            }
        }
        c.globalAlpha=opacity;
    }
    flare(t,x,y,col,size=1,tilt=0){
        if(t<=0||t>=1)return;
        const u=out(t),r=size*(.37+u*.63)*(1-t);
        this.at(x,y,tilt,r,r,()=>{
            this.glow(0,0,86,67,col,.89);this.glow(0,0,130,9,col,.92);
            this.star(0,0,115,pearl,.48);this.star(0,0,32,white,1.2,.66);
        });
    }
    veil(color=ink,opacity=.82){
        this.glow(0,0,145,157,color,opacity,false);
        this.glow(0,0,132,141,color,opacity*.8,false);
    }
    many(n,fn){for(let i=0;i<n;i++)fn(i,tau*i/n)}
}
export function duration(key){return registry.get(key)?.duration||0}
export function paint(c,key,t,opt={}){
    const item=registry.get(key);if(!item)return false;
    const size=c.canvas.width,span=320*(opt.extent||1);
    c.save();
    try{
        // 万我在领牌画布内嵌入原有技能图案，沿用外层的位移、缩放和淡出。
        if(!opt.inline){
            c.setTransform(size/span,0,0,c.canvas.height/span,size/2,c.canvas.height/2);
            c.clearRect(-span/2,-span/2,span,span);
        }
        if(t<=0||t>=1)return true;
        c.lineCap='round';c.lineJoin='round';c.shadowBlur=0;
        const b=new Brush(c,!!opt.light,opt.raster?rasterGlows:item.glowCache);
        b.lean=!!opt.lean;
        if(opt.stageMs){
            const ms=t*opt.stageMs;
            if(key==='daybreak')stormHalo(b,ms,opt);
            else if(key==='petalWard'||key==='petalNova')petalField(b,key,ms,opt);
            else if(key==='bless')blessField(b,ms,opt);
            else flowerHalo(b,key,ms,opt);
            t=ms/item.duration;
            if(t>=1)return true;
        }
        c.globalAlpha=(opt.inline?c.globalAlpha:1)*gate(t,0,.064,.73,1);
        item.draw(b,key,t,opt);
        return true;
    }finally{c.restore()}
}
// 全部卡面演出共用一个本机帧循环。只轮换绘制顺序，绝不排队等待游戏事件。
// 以真实经过时间取样。拥挤或刚掉帧时错开各张牌的绘制，避免在下一帧补画积压的帧。
const drawings=new Set();
let frameId=0,lastFrame=0,backoffUntil=0,skillBackoff=0,lateFrames=0,overBudget=0;
function drawFrame(now){
    frameId=0;
    const count=drawings.size;
    if(!count)return;
    // 和手套演出相同，连续慢帧才降分辨率。短暂掉帧先降低频率，切回前台不补帧。
    const gap=now-lastFrame;
    lateFrames=lastFrame && gap>25 && gap<220 ? lateFrames+1 : 0;
    if(lateFrames)backoffUntil=now+340;
    if(lateFrames>=2)skillBackoff=now+3200;
    lastFrame=now;
    const busy=count>8||now<backoffUntil,hidden=document.hidden,slow=now<skillBackoff;
    const step=1000/(count>16?30:busy?40:60);
    const begin=performance.now();
    // 多人时每张牌最多 30 帧。平时分两批，刚掉帧时分三批。
    // 若本帧开始就已过去 6ms，临时再让出时间给出牌和界面绘制，下帧重新测量。
    const late=begin-now>6;
    const slots=count>=6?Math.ceil(count/(late?4:now<backoffUntil?3:2)):count;
    const skillBudget=late?1.6:slow?2.8:3.2;
    let painted=0,skills=0;
    for(const job of [...drawings]){
        if(!drawings.has(job)||(!hidden&&now+.95<job.next))continue;
        if(!hidden && painted>=2){
            const elapsed=performance.now()-begin;
            if(painted>=10||elapsed>5)break;
            if(job.skill&&(skills>=slots||elapsed>skillBudget))continue;
        }
        // 已绘制的放到最后。即使某一张特别耗时，下一帧也先轮到其余的牌。
        drawings.delete(job);drawings.add(job);
        // 等到首帧才确定同一批的规模，避免最先登记的几张卡吃掉整批的绘制时间。
        if((count>=6&&(!job.next||job.skill)) || (job.skill&&slow))job.light=true;
        const interval=job.light?1000/30:step;
        job.next=(now-job.next<interval*.6?job.next:now)+interval;
        try{job.draw(now,busy,job.light,slow)}catch(err){
            job.stop();drawings.delete(job);
            console.warn('[朔夜] 单层绘制中断',err);
        }
        painted++;
        if(job.skill)skills++;
    }
    overBudget=skills && !hidden && performance.now()-begin>3.2 ? overBudget+1 : 0;
    if(overBudget>=2)skillBackoff=now+3200;
    if(drawings.size&&!frameId)frameId=requestAnimationFrame(drawFrame);
}
export function schedule(draw,stop,light,skill=false){
    const job={draw,stop,light,skill,next:0};
    drawings.add(job);
    if(!frameId)frameId=requestAnimationFrame(drawFrame);
    return ()=>{
        if(!drawings.delete(job)||drawings.size)return;
        cancelAnimationFrame(frameId);
        // 同一轮相邻的连击继续沿用降载档，过期后自动恢复。
        frameId=lastFrame=backoffUntil=lateFrames=overBudget=0;
    };
}
export function lightSkills(){return performance.now()<skillBackoff}
export function crowded(){return drawings.size>=6}

// 短时间内只做一次全场舞台。后续各座位仍有精修主体，不反复叠满屏闪光和数十个光点。
let stageFree=0;
export function compactStage(count,low){
    const now=performance.now();
    if(low||count>3||crowded()||now<stageFree)return true;
    stageFree=now+320;
    return false;
}

const live=new WeakMap();
const short=new Set(['pulse','jackhit','eject','reload','parry','aftercut','fallen','night','spark','visions']);
export function play(seat,key,opt={}){
    if(!registry.has(key))return false;
    if(!seat?.isConnected||document.hidden||opt.config?.animation===false||
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return true;
    const owner=opt.owner||seat,raster=localRaster(key);
    const list=live.get(owner)||new Set(),start=performance.now();
    let reused;
    function replace(item){
        if(item.raster===raster&&item.canvas.parentNode===seat&&item.canvas.isConnected&&!reused)reused=item.canvas;
        item.stop(reused===item.canvas);
    }
    for(const item of list){
        if(!item.canvas.isConnected)item.stop();
        else if(key===item.key){
            if(item.canvas.parentNode===seat&&short.has(key)&&start-item.start<200)return true;
            replace(item);
        }
    }
    if(list.size>=2){
        if(short.has(key))return true;
        replace([...list].find(e=>short.has(e.key))||list.values().next().value);
    }
    const light=!!(opt.light||opt.config?.low_performance||crowded());
    const side=opt.side||min(seat.offsetWidth,seat.offsetHeight)||120;
    const canvas=reused||document.createElement('canvas');
    const size=min(light?300:opt.stageMs&&opt.extent>2.4?768:640,Math.ceil(side*2*(light?1:min(2,max(1.35,window.devicePixelRatio||1)))));
    if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d',raster?{willReadFrequently:true}:undefined);
    if(!ctx){canvas.remove();return false}
    if(!reused){
        canvas.className='shuoye-art';canvas.setAttribute('aria-hidden','true');
        canvas.style.cssText='position:absolute;left:50%;top:50%;margin:0;pointer-events:none;transition:none;transform:translate(-50%,-50%);z-index:100';
    }
    if(!reused||canvas.style.width!==side*2+'px')canvas.style.width=canvas.style.height=side*2+'px';
    canvas.dataset.effect=key;
    if(!reused)seat.appendChild(canvas);
    const ms=opt.stageMs||duration(key),entry={canvas,key,stop,start,raster},args={...opt,light};
    list.add(entry);live.set(owner,list);
    const timer=setTimeout(stop,ms+240);
    const cancel=schedule(tick,stop,light);
    function stop(reuse=false){
        if(!list.delete(entry))return;
        clearTimeout(timer);cancel();
        if(!reuse)canvas.remove();
        if(!list.size)live.delete(owner);
    }
    function tick(now,busy,compact){
        const t=(now-start)/ms;
        if(t>=1||!canvas.isConnected||canvas.parentNode!==seat||document.hidden||opt.config?.animation===false)return stop();
        if(compact&&!args.light){
            args.light=true;
            const pixels=min(300,Math.ceil(side*2));
            if(canvas.width>pixels)canvas.width=canvas.height=pixels;
        }
        paint(ctx,key,t,args);
    }
    return true;
}



// 花瓣两面和折痕分开受光，侧翻时仅压缩横轴。
function petal(b,x,y,a,size,turn,crimson=false){
    const sx=cos(turn);
    b.at(x,y,a,size*(sx<0?-1:1)*(.13+.87*abs(sx)),size,()=>{
        const bright=crimson?'#ff7587':'#fff3ff',shade=crimson?'#950224':'#e0528a';
        b.p('M0 7 C-5 4 -8 -5 -2 -8 L.4 -5.6 2 -8 C9 -5 5 4 0 7',
            b.grad(-4,1,5,-2,shade,sx>0?bright:crimson?'#ea143f':'#ffb6de',shade),crimson?'#ff848f':'#fff4fd',.36);
        b.p('M0 6 Q-4 -2 -2 -6 Q-5 -1 0 6 M.4 6 Q3 -4 3 -5 Q2 0 .4 6',bright);
    });
}
function blossomWind(b,t,red,mode,count=26){
    const inward=mode==='return';
    for(let i=0;i<count;i+=b.light?2:1){
        const v=part(t,seed(i+70)*.28,.69+.31*seed(i+14)),u=inward?1-v:v;
        if(v<=0||v>=1)continue;
        const a=seed(i+24)*tau+u*(red?2.75:1.36),d=(32+seed(i+34)*106)*out(u);
        const x=mode==='flow'?mix(-116,128,v)+15*sin(a):cos(a)*d;
        const y=mode==='flow'?65-111*v+sin(a)*47:sin(a)*d*.78+33*u*u-9;
        const z=.38+seed(i+111)*.81;
        b.alpha(gate(v,0,.13,.67,1),()=>petal(b,x,y,a+v*4.1,z,i*3.72+v*8,red));
    }
}
function crack(b,pts,t,col='#ff2549',scale=1){
    if(t<=0)return;
    const partPts=pts.slice(0,2),q=sat(t)*(pts.length/2-1);
    for(let i=0;i<q;i++){
        const k=i*2,v=min(1,q-i);
        partPts.push(mix(pts[k],pts[k+2],v),mix(pts[k+1],pts[k+3],v));
    }
    b.line(partPts,'#17081fcc',4.7*scale);b.line(partPts,col,2.4*scale);b.line(partPts,'#ffcfda',.55*scale);
}
function iris(b,t,six){
    const c=b.c,open=gate(t,.01,.23,.695,.955),twist=(1-snap(t,.04,.48))*.73;
    const edge=six?'#8adfff':'#4ef9ff',rim=six?'#164cd2':'#562480';
    const lid='M-91 -3 Q-42 -46 6 -40 Q57 -38 90 -5 Q45 38 1 35 Q-47 32 -91 -3Z';
    b.glow(0,0,138,77,rim,.67);
    b.at(0,-5,six?.025:-.075,1,open,()=>{
        b.p('M-116 -23 Q-97 -13 -80 -16 Q-9 -78 89 -14 L99 -20 94 -11 110 -14 Q94 -2 79 3 Q25 49 -24 35 Q-62 25 -96 -4 L-111 -13 -91 -9Z','#060720');
        b.p(lid,b.grad(0,-39,0,33,'#22304d','#89b6de','#e8feff','#758abf'),edge,1);
        c.save();c.clip(curvePath(lid));
        const r=six?36:38;
        b.at(-6+6*snap(t,.11,.34),-5,twist,1,1,()=>{
            b.oval(0,0,r+2,r+2,'#071232');
            b.oval(0,0,r,r,b.rad(0,0,r,'#03132c',six?'#195195':'#4c093f',six?'#9dfdff':'#ff305f','#469bfe','#03e2ff','#172654'));
            if(six){
                for(let i=0;i<16;i++){
                    const x=sin(i*21)*27,y=9+cos(i*11)*13;
                    b.glow(x,y,22,6+2*sin(i),ice,.41);
                }
            }
            b.many(b.light?48:96,(i,a)=>{
                const q=seed(i+18),r0=10+8*q,r1=30+seed(i+544)*6;
                b.line([cos(a)*r0,sin(a)*r0,cos(a+.04)*r1,sin(a+.04)*r1],i%3===0?'#122778ad':i%2?'#ffffff82':'#b5ffffce',i%4?.54:1.15);
            });
            b.oval(0,0,r-1,r-1,null,edge,.94);
            b.oval(0,0,r-4,r-4,null,'#94cfff',.48);
            const pupil=15-6*rise(t,.21,.37)+2*rise(t,.48,.73);
            b.oval(0,0,pupil+7,pupil+7,b.rad(0,0,pupil+7,ink,rim,six?'#d1ffff':'#ff1248','#15167500'));
            b.oval(0,0,pupil,pupil,'#00051e',six?ice:'#ff7376',1.33);
            if(six)b.many(6,(i,a)=>b.star(24*cos(a+t),24*sin(a+t),5,white,1.52,a));
            else b.oval(0,0,pupil+4,pupil+4,null,'#fb524a',1.21);
        });
        b.p('M-92 -3 Q-18 -43 93 0 L94 -62 H-97Z','#0608227a');
        b.p('M-32 -15 Q-24 -30 -12 -27 L-18 -17Z M19 16 Q29 8 31 4 Q29 17 19 16',white);
        b.oval(-12,-13,2.5,2.5,white);b.oval(15,16,1.6,1.6,ice);
        c.restore();
        b.p('M-105 -9 Q-87 -6 -71 -21 Q7 -82 95 -7 Q14 -59 -52 -22 L-76 -7Z M62 -23 L94 -20 82 -16 104 -18 89 -6Z','#090620');
        b.p('M-91 -16 Q-23 -80 67 -31 M-82 9 Q-27 54 45 30 M65 21 L99 -1',null,edge,1.3);
        b.p('M-80 -21 Q-11 -69 46 -41 M-17 39 Q29 42 72 15',null,white,.8);
        b.glow(-26,-15,15,10,edge,.88);
    });
}
function mystic(b,key,t){
    const eye=key==='eye',six=key==='sixEyes';
    b.veil('#08051f',eye||six?.96:.75);
    if(six||eye){
        if(six) {
            const q=snap(t,.05,.62);
            b.many(6,(i,a)=>{
                const z=a+.2-t*.34,r=104-26*q;
                b.arc(0,-4,r,r,z-.4,z+.44,1.2,ice);
                b.star(cos(z)*r,sin(z)*r-4,9+3*cos(i+t*7),ice,1.6,z);
            });
            b.sparks(part(t,.16,1),0,-8,'#70e6ff',26,139,0,tau,-17);
        }
        b.alpha(1-rise(t,.55,.86)*.83,()=>iris(b,t,six));
        if(six){b.flare(part(t,.31,.64),0,-3,'#218fff',.74);return}
        const focus=part(t,.23,.51);
        b.alpha(gate(t,.24,.38,.77,.99),()=>{
            const paths=[
                [-80,-113,-56,-86,-59,-51,-19,-16,-23,7,13,36,1,73,31,118],
                [-117,65,-78,51,-57,22,-23,7,7,11,38,-23,47,-65,80,-99],
                [-59,-51,-83,-48,-110,-72,-129,-78],
                [13,36,49,42,57,57,107,79,121,116],
                [38,-23,66,-12,84,-31,123,-25],
                [1,73,-29,83,-47,119,-69,125]
            ];
            paths.forEach((ps,i)=>crack(b,ps,i<2?focus*1.35:part(t,.32,.54),'#ff0048',i<2?1:.54));
            b.glow(-22,7,29,22,'#ff0641',.85);
        });
        swordTrace(b,t,.43,-.84,'#ff214b',1.1,-8);
        b.sparks(part(t,.485,.96),-12,6,'#ff4775',15,114,-.85,1.3,28);
    }else{
        const back=key==='petals',u=out(t),turn=back?-1:1;
        b.at(0,4,-.6,1,1,()=>{
            for(let i=0;i<3;i++){
                const a=i*2.1+u*turn*4,r=(back?1-u:u)*56+50+i*6;
                b.arc(0,0,r,r*.42,a,a+3,2.8-i*.62,i===0?'#ff9c9b':'#e20040');
                b.arc(0,0,r-1,r*.42-1,a,a+2.3,.64,pearl);
            }
        });
        b.alpha(gate(t,.09,.35,.72,.94),()=>b.at(0,0,turn*t,1,1,()=>{
            b.many(5,(i,a)=>{const r=back?54-33*u:13+28*u;petal(b,r*cos(a),r*sin(a),a+PI/2,2.8,cos(t*5+i),true)});
            b.star(0,0,22,pearl,1.3,.46);
        }));
        blossomWind(b,t,true,back?'return':'scatter');
        b.flare(part(t,back?.58:.19,.94),0,0,'#ff0f4d',.75,-.32);
    }
}
register({eye:1180,petals:940,fallen:765,sixEyes:980},mystic);

// 有刀锋、刀背和沿进攻轴移动的高光，收刀时留下比主刃更细的轨迹。
function swordTrace(b,t,delay,angle,col,power=1,dy=0){
    const u=part(t,delay,delay+.19),v=part(t,delay+.13,delay+.46);
    if(!u||v>=1)return;
    b.at(0,dy,angle,1,power,()=>{
        const x=mix(-139,141,smooth(u)),l=mix(-139,141,smooth(v));
        if(x<=l)return;
        b.alpha(1-v,()=>{
            const g=b.grad(l,0,x,0,col+'00',col,ice,white);
            const d=x-l;
            b.glow((l+x)/2,0,d*.62,17,col,.59);
            b.line([l,-.05,x-d*.23,-4.3,x,0,l+d*.45,2],null,0,g);
            b.line([l,0,x,0],white,1.3);
            b.line([l+d*.28,5,x-7,2.1,l+d*.51,3.2],null,0,col);
            b.line([l,-5,l+d*.6,-4.5],col,1);
            b.star(x,0,(1-v)*17,white,1.05,.29);
        });
    });
}
function quickSword(b,key,t){
    const cyan='#4efffa',blue='#149cfd',pink='#ff8cb8';
    b.veil('#041536',.72);
    if(key==='crest'){
        b.at(0,0,-.4+snap(t,0,.57)*.9,1,1,()=>{
            b.many(3,(i,a)=>{
                const r=1-snap(t,i*.064,.45+i*.04);
                b.at(0,0,a,1,1,()=>{
                    b.at(0,-r*67,0,1,1,()=>{
                        b.p('M-56 -33 L0 -67 56 -33 45 -10 0 -39 -45 -10Z',b.grad(0,-66,0,-11,white,cyan,'#056fbac0'),ice,1.2);
                        b.p('M-50 -33 L0 -61 50 -33 M-37 -23 L0 -47 37 -23 M0 -65 V-40',null,'#0d4280',1.5);
                        b.p('M-38 -13 L0 -35 38 -13 0 -25Z',white);
                    });
                    b.arc(0,0,79,79,-2.55,-.6,1.4,ice);
                });
            });
            b.star(0,0,25,ice,1.5,t*.6);
        });
        b.flare(part(t,.38,.85),0,0,cyan,1);
        blossomWind(b,t,false,'scatter',12);
    }else if(key==='thrust'){
        const hit=part(t,.34,.96);
        b.many(3,(i)=>{
            const a=[-.51,-.22,.08][i],v=part(t,.01+i*.068,.31+i*.068),u=snap(t,.23+i*.068,.45+i*.068);
            if(v<=0)return;
            b.at(4,-3,a,1,1,()=>{
                const x=-154+v*v*163;
                b.alpha(1-rise(t,.48+i*.035,.71+i*.04),()=>{
                    b.glow(x-58,0,86,14,cyan,.86);
                    b.line([x-137,-10,x-24,-4,x,0,x-22,4,x-142,8],null,0,b.grad(x-140,0,x,0,'#285ac000','#2168d1',ice,pearl));
                    b.line([x-119,-.4,x,0],white,2.2);
                    b.line([x-133,8,x-24,4,x,0],cyan,1.35);
                    b.line([x-118,-14,x-43,-9,x-8,-4],ice,.83);
                    if(u>0)b.line([0,0,128*u,-1,84*u,3],null,0,b.grad(0,0,118,0,white,cyan,blue+'00'));
                });
            });
            b.flare(part(t,.274+i*.064,.55+i*.074),4,-3,cyan,.87,a);
        });
        if(hit)b.at(4,-3,-.22,1,1,()=>{
            b.arc(0,0,9+28*hit,14+96*out(hit),-1.8,4.1,3*(1-hit),ice);
            b.arc(0,0,13+31*hit,22+102*out(hit),1.1,5,.8,cyan);
        });
        b.sparks(hit,4,-3,cyan,30,139,-.24,1.94,11);
        blossomWind(b,t,false,'flow',13);
    }else if(key==='sakura'){
        const u=snap(t,.05,.55);
        b.at(-5,9,-.58,1,1,()=>{
            for(let j=0;j<4;j++){
                const end=-3.28+u*4.35-j*.15;
                b.arc(0,0,122-j*6,56-j*4,end-min(3.15,u*5),end,j===0?6:1.5,j===0?'#e03178':j===1?white:pink);
                if(!j)b.star(122*cos(end),56*sin(end),24*(1-t),white,1.3);
            }
        });
        swordTrace(b,t,.19,-.55,pink,1.2);
        b.flare(part(t,.29,.7),0,1,pink,.83,-.55);
        blossomWind(b,t,false,'flow',35);
    }else if(key==='step'){
        for(let i=0;i<3;i++){
            const u=part(t,.087*i,.71+.09*i);
            if(!u||u>=1)continue;
            b.alpha(sin(PI*u),()=>b.at(-73+i*66,76-i*55,-.28,1,1,()=>{
                b.oval(0,0,46*out(u),13*out(u),null,cyan,1.8*(1-u));
                b.arc(0,0,53*out(u),16*out(u),-.8,3.75,1.4,white);
                b.p('M-5 1 Q-23 -8 -48 -45 L-19 -18 -28 -47 2 -4Z',b.grad(0,0,0,-48,ice,blue+'00'));
                b.star(0,-1,15,white,1.42);
            }));
        }
        swordTrace(b,t,.22,-.68,cyan,.6,14);
        b.sparks(part(t,.21,.92),-64,56,cyan,17,131,-.7,.51,-19);
    }else{
        swordTrace(b,t,.01,-.61,blue,.88,-10);swordTrace(b,t,.13,-.49,cyan,1.28,10);
        b.sparks(part(t,.24,.95),0,2,ice,10,112,-.44,.89,18);
        b.flare(part(t,.21,.74),0,2,cyan,.65,-.54);
    }
}
register({crest:875,thrust:930,sakura:1050,step:755,aftercut:610},quickSword);



// 沧岚 · 水线、反卷浪头、碎沫与空气泡。平浪用二次波叠加，浪尖随速度向前翻卷。
const aqua='#54fffd',sea='#047fff';
function bubble(b,x,y,r){
    if(r<.45)return;
    const col=r<3?'#b5ffff':b.rad(x-r*.26,y-r*.43,r*1.48,'#dffbff53','#4bfff923','#0368da90','#5bfbff');
    b.oval(x,y,r,r,col,'#9bfcff',min(.9,r*.17));
    if(r>3){
        b.arc(x,y,r*.77,r*.77,3.2,5.12,r*.105,white);
        b.arc(x,y,r*.84,r*.84,.24,1.64,r*.1,aqua);
        b.oval(x-r*.4,y-r*.37,r*.17,r*.12,white);
    }
}
function spray(b,t,x,y,angle,col=ice,n=26,h=93,g=103){
    if(t<=0||t>=1)return;
    for(let i=0;i<n;i+=b.light?2:1){
        const u=part(t,seed(i+41)*.19,.72+seed(i+21)*.28);
        if(!u||u>=1)continue;
        const a=angle+(seed(i*3+2)-.5)*1.99,v=h*(.36+.67*seed(i+71)),px=x+cos(a)*v*u,py=y+sin(a)*v*u+g*u*u*.69;
        const sz=(1-u*.8)*(.76+seed(i+17)*3.35);
        if(i%4)b.oval(px,py,sz*1.64,sz*.58,i%2?col:white,null,0,atan2(sin(a)*v+g*u*1.38,cos(a)*v));
        else bubble(b,px,py,sz*1.55);
    }
}
function crestWave(b,x,y,flip,s,t,tilt=0){
    b.at(x,y,tilt,flip*s,s,()=>{
        const cyan=b.grad(-34,43,40,-58,'#041a63d8','#0757c5','#03adf3','#69fff4','#ecffff');
        b.p('M-91 46 C-68 31 -46 35 -31 -5 C-18 -51 10 -77 43 -64 Q64 -60 69 -30 Q55 -47 40 -36 C13 -10 48 27 96 22 C75 35 57 37 46 38 Q12 52 -34 43 L-77 56 -64 43Z',cyan,'#93feff',1.4);
        b.p('M-84 45 Q-40 32 -27 -4 Q-4 -54 16 -52 Q-8 -38 -11 -10 C-20 13 8 30 49 25 C9 55 -9 36 -26 39Z','#0455c0a8');
        b.p('M-57 42 C-5 18 -39 -21 19 -55 Q-3 -31 -3 -11 Q-3 20 37 22 Q-28 14 -13 -16 Q-22 24 -57 42 M9 -18 C4 28 66 24 81 25 Q13 40 9 -18','#40e5ff');
        b.p('M-49 36 Q-22 22 -14 -18 M-34 35 Q-19 26 -16 15 M-7 -3 Q-8 25 42 30 M7 -31 Q-11 12 22 19 M24 9 Q30 20 53 22 M-13 35 Q14 41 29 35',null,'#b2ffff',1.1);
        b.at(14,-40,t*.25-.1,1,1,()=>{
            b.p('M-45 22 Q-33 5 -34 -10 L-30 -6 Q-25 -20 -17 -23 L-22 -14 Q-9 -31 2 -31 L-3 -25 Q13 -37 33 -27 L25 -27 Q53 -26 58 1 L54 -1 53 10 Q47 -4 38 -3 L43 4 Q33 -2 25 6 L28 0 Q17 5 13 17 Q9 3 19 -4 L13 -4 Q20 -14 30 -13 Q5 -20 -7 -5 L-4 -13 Q-29 -1 -31 14 L-32 7Z',b.grad(5,-31,-1,14,white,'#b3fffb','#34deff'));
            b.p('M-34 4 Q-26 -16 -2 -22 M4 -22 Q30 -34 47 -14 M25 -7 Q46 -19 52 1',null,white,2);
            b.many(b.light?8:18,i=>{
                const u=seed(i*3.5),a=-PI+PI*u,r=25+seed(i+66)*22+t*11;
                b.oval(13+r*1.12*cos(a),-4+r*.86*sin(a)+12*t*t,1.4+seed(i+17)*2,1.1,white,null,0,a+PI/2);
            });
        });
    });
}
function waterline(b,t,y,w=125,z=1){
    b.at(0,y,0,w/125,z,()=>{
        for(let j=0;j<4;j++){
            const wave=u=>[u*250-125,(8*sin(u*8-t*6+j*.56)+4*cos(u*18+t*4-j))*sin(u*PI)+j*4];
            b.ribbon(wave,u=>sin(u*PI)*(j===0?8:2.2),j===0?'#077fe1ad':j===1?'#26dffe':j===2?ice:'#63f6ff');
        }
    });
}



// 狂鲨 · 背鳍破水、冲出水面、上下颚合拢、回潜。牙齿跟随各自的颌骨。
function reefShark(b,t){
    const leap=gate(t,.09,.39,.6,.94),bite=gate(t,.19,.41,.47,.605);
    const body=b.grad(-40,-76,36,29,'#082051','#0b4683','#16bdec','#16346d');
    b.alpha(gate(t,0,.095,.26,.43),()=>b.at(-89+213*t,48-sin(t*7)*27,-.16,1,1,()=>{
        b.p('M-39 11 Q-6 -8 -9 -44 Q23 -26 27 8Z',body,ice,1);
        waterline(b,t,4,70,.57);
    }));
    if(leap<=0)return;
    b.at(16*sin(8*t)-7,76-95*leap,-.28+.45*rise(t,.19,.69),.42+.64*leap,.42+.64*leap,()=>{
        b.p('M-15 -37 Q-9 -69 -25 -106 Q12 -99 21 -47Z',body,ice,1.6);
        b.p('M-19 -100 Q6 -77 3 -44 L14 -50 Q7 -84 -19 -100','#3edff7');
        for(const d of [-1,1])b.at(0,13,d*.12*sin(t*8),d,1,()=>{
            b.p('M34 0 C67 3 97 28 124 56 Q76 37 36 46Z',body,ice,1.7);
            b.p('M44 13 Q76 17 114 51 Q87 36 39 39Z','#a5faff');
        });
        b.p('M-60 14 C-76 -16 -35 -72 -3 -74 C35 -73 76 -23 60 13 C51 55 36 73 0 75 Q-44 73 -60 14',body,ice,2);
        b.p('M-53 12 Q-16 -21 0 -12 Q20 -19 54 12 Q45 74 0 75 Q-40 75 -53 12',b.grad(0,-9,0,72,'#70beed',white,'#379aca'));
        for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
            b.p('M5 -59 Q36 -55 50 -24 L37 -30 38 -23 Q30 -34 5 -59 M52 -6 Q67 6 45 33 L53 12Z','#4ad8fa');
            b.p('M28 -22 Q44 -27 56 -36 L47 -17 Q39 -10 28 -22Z',ink,'#87faff',1);
            b.oval(42,-22,4,4,'#f00b32','#fff2af',1);
            b.glow(42,-22,15,6,'#ff2f47',.84);b.oval(43,-23,1.3,1.3,white);
            b.p('M8 -17 L20 -20 13 -15Z M51 0 Q56 3 58 13 Q54 6 51 5 M51 7 Q54 10 55 19 L50 12 M49 15 L53 24 48 19Z',ink);
        });
        const jaw=7+bite*49;
        b.at(0,15,0,1,jaw/54,()=>{
            b.p('M-44 -6 Q-35 -43 0 -40 Q36 -43 44 -6 Q35 53 0 53 Q-34 52 -44 -6',b.rad(0,1,50,'#000315','#200620','#bb224c'),'#511339',4);
            b.p('M-24 35 Q-12 19 0 26 Q14 18 24 34 Q1 55 -24 35','#d33c64');
        });
        for(const d of [-1,1])b.at(0,15,0,1,d,()=>{
            const lower=d>0;
            for(let i=-5;i<=5;i++){
                const x=i*7.36,y=jaw*((lower?.93:.74)-i*i*.023),s=(lower?13:16)*(.45+.55*bite)*(1-abs(i)*.05);
                b.line([x-4,y,x+4,y,x-i*.6,y-s],lower?'#7094c9':'#516eb1',.64,white);
            }
            b.arc(0,0,44,jaw*(lower?.94:.77),.15,PI-.15,2,lower?'#96e5fc':ice);
        });
    });
    b.flare(part(t,.55,.88),0,-3,aqua,1.17,-.06);
}
function tideArts(b,key,t){
    const p=snap(t,.03,.64);
    b.veil('#001638',.77);
    if(key==='vortex'){
        const r=1-.91*rise(t,.54,.9);
        b.at(0,0,-.4,1,.84,()=>{
            b.oval(0,0,105*r,105*r,b.rad(0,0,105*r,'#010018','#073d7ee8','#09d6f269','#0e6ac000'));
            b.many(9,(i,a)=>{
                const theta=a+t*5.5,d=r*(112+10*sin(i*34+t*7));
                const f=u=>[cos(theta-3.7*u)*d*u,sin(theta-3.7*u)*d*u];
                b.ribbon(f,u=>7*sin(u*PI)*r,i%2?'#1b78d1':'#06deef');
                b.ribbon(f,u=>1.3*sin(u*PI),ice);
                const [x,y]=f(1-((t+i*.38)%1));bubble(b,x,y,3.7*r);
            });
            b.oval(0,0,r*26,r*26,b.rad(0,0,26*r,'#000013','#010733','#1094cd'),aqua,1);
            b.arc(0,0,31*r,31*r,t*9,t*9+4,2,white);
        });
        b.flare(part(t,.67,.98),0,0,sea,.97,-.32);
    }else if(key==='breaker'){
        const slam=snap(t,.29,.54),high=66*rise(t,.07,.32);
        for(const d of [-1,1]){
            crestWave(b,d*(72-36*p+32*slam),-high+slam*93,-d,.23+.64*p,t,d*(.36+slam*1.3));
            spray(b,part(t,.38,.94),0,24,d<0?-2.37:-.78,ice,22,143,175);
        }
        b.at(0,-136+173*slam,0,1,1,()=>{
            b.p('M-27 -93 L-14 -69 -4 -115 9 -56 24 -80 0 16Z',b.grad(0,-101,0,18,sea+'00',aqua,white));
            b.p('M-7 -88 L0 17 6 -53 0 -45Z',white);
        });
        waterline(b,t,52+18*slam,112*p);
        b.flare(part(t,.397,.78),0,28,aqua,1.18);
        b.sparks(part(t,.4,.94),0,38,aqua,18,120,-PI/2,3,69);
    }else if(key==='shark'){
        b.glow(0,26,118,92,sea,.68);
        reefShark(b,t);
        for(const d of [-1,1]){
            crestWave(b,d*69,54+23*t,d,.51*p,t,d*.36);
            spray(b,part(t,.16,.88),d*28,51,d<0?-2:-1.14,ice,21,141,193);
        }
        waterline(b,t,69);
        b.sparks(part(t,.56,.99),0,-9,aqua,21,123,0,tau,18);
    }else if(key==='tide'||key==='swell'){
        const swell=key==='swell';
        for(const d of [-1,1]){
            const u=snap(t,d===-1?0:.12,.59),x=d*(68-19*u),y=72-58*u+14*t;
            crestWave(b,x,y,-d,(swell?.66:.94)*u,t,d*(swell?.43:-.08));
            spray(b,part(t,.035,.87),d*12,48,-PI/2+d*.36,ice,18,swell?109:164,146);
        }
        if(!swell){
            b.glow(0,3,52,126,aqua,.5);
            b.p('M0 -79 Q-4 -54 -21 -32 C-46 -3 -23 19 0 23 C25 19 42 -7 20 -34 Q3 -58 0 -79',
                b.grad(-23,-45,24,16,'#19f3ea','#0063cc','#0b2d89','#61fffc'),ice,1.5);
            b.p('M-2 -65 Q-3 -50 -16 -31 Q-27 -17 -20 -8 Q-14 -34 -2 -65 M2 17 Q18 9 22 -8 Q22 12 2 17',white);
            b.star(-17,-28,11,ice,1.75);
            b.flare(part(t,.26,.78),0,6,aqua,.71);
        }
        waterline(b,t,64-12*p,121*p);
    }else if(key==='shell'){
        const scale=.33+.67*p;
        b.at(0,0,.1*(1-p),scale,scale,()=>{
            const outline='M0 -70 Q29 -45 65 -52 Q69 38 0 82 Q-68 42 -65 -52 Q-27 -45 0 -70Z';
            b.p(outline,b.grad(-30,-60,56,69,'#4efffbbb','#0f78d388','#05268ad8','#04ffeb'),ice,2);
            b.c.save();b.c.clip(curvePath(outline));
            for(let i=-3;i<=3;i++)for(let j=-3;j<4;j++){
                const x=i*24,y=j*27.71+i%2*13.85;
                b.at(x,y,0,1,1,()=>b.p('M-16 0 L-8 -13.85 8 -13.85 16 0 8 13.85 -8 13.85Z',((i+j)%3===0)?'#b8ffff29':null,'#afffff7c',.84));
            }
            b.at(-152+t*368,0,.47,1,1,()=>b.p('M-21 -135 H24 V135 H-21Z',b.grad(-21,0,24,0,ice+'00','#e6ffffb8',ice+'00')));
            b.c.restore();
            b.at(0,0,0,.9,.9,()=>b.p(outline,null,aqua,2));
            b.p('M-43 -5 Q-26 -17 -15 -17 L0 -43 16 -17 Q31 -15 44 -5 L24 9 32 30 9 20 0 46 -9 20 -32 30 -24 9Z','#073a7f',ice,1.65);
            b.p('M0 -35 L7 -7 31 -3 7 5 0 35 -7 5 -31 -3 -7 -7Z',aqua);
            b.star(0,-3,20,pearl,1.42);
        });
        b.sparks(part(t,.2,.92),0,23,aqua,19,107,0,tau,-36);
    }else if(key==='exchange'){
        b.many(2,(i,a)=>b.at(0,0,a,1,1,()=>{
            const r=.29+.71*p;
            b.arc(0,0,76*r,71*r,t*3.9-3,t*3.9-.32,6.4,'#0d95da');
            b.arc(0,0,77*r,72*r,t*3.9-3,t*3.9-.32,2,aqua);
            b.at(76*r*cos(t*3.9),71*r*sin(t*3.9),t*3.9+.18,1,1,()=>{
                b.p('M-15 -27 L-11 23 16 19 11 -31Z',b.grad(-15,-20,14,19,'#71f5ea','#06419e','#00f7ff'),ice,1.5);
                b.p('M0 -20 Q-3 -13 -7 -6 Q-7 5 2 5 Q12 2 7 -6Z',ice);
                b.p('M-12 -38 L0 -28 12 -38 M-8 -42 L0 -36 8 -42',null,white,1.7);
            });
        }));
        bubble(b,0,0,22+3*sin(t*7));b.star(-10,-10,10,ice);
    }else{
        b.at(0,55-18*p,0,1,.33,()=>{
            b.many(3,i=>{const u=(t+i/3)%1;b.alpha(sin(PI*u),()=>b.oval(0,0,u*119,u*119,null,ice,4-3*u))});
        });
        b.many(b.light?10:19,i=>{
            const u=part(t,i*.018,.7+.3*seed(i+4));
            if(!u||u>=1)return;
            const x=sin(i*33)*73+11*sin(9*u+i),y=65-(90+80*seed(i))*u;
            bubble(b,x,y,(4+seed(i+1)*10)*sin(PI*u));
        });
        b.at(0,64-111*t,t*.65,1,1,()=>{
            bubble(b,0,0,32*p);b.glow(0,0,44,44,aqua,.61);b.star(-11,-9,15,ice,1.73);
        });
    }
}
register({tide:1130,swell:830,spring:890,shell:930,vortex:965,breaker:1030,shark:1160,exchange:1050},tideArts);



// 维特鲁姆 · 粗墨线、套色、半调圆点。每一击的接触面、来向和碎石抛物线各自独立。
const comicBlack='#160e20',scarlet='#ed2521',wine='#730931',cream='#fff6ce';
function screenTone(b,x,y,r,col,spacing=6){
    if(b.light)return;
    b.at(x,y,-.37,1,1,()=>{
        const c=b.c;c.beginPath();
        for(let i=-r;i<=r;i+=spacing)for(let j=-r;j<=r;j+=spacing){
            const m=1-(i*i+j*j)/(r*r);
            if(m>.06){c.moveTo(i+2*m,j);c.arc(i,j,2*m,0,tau)}
        }
        c.fillStyle=col;c.fill();
    });
}
function speedBrush(b,t,angle,col,n=28){
    b.at(0,0,angle,1,1,()=>{
        for(let i=0;i<n;i+=b.light?2:1){
            const y=(seed(i*34)-.5)*181,u=(t*1.8+seed(i+7))%1;
            const x=-148+u*257,l=(36+seed(i)*88)*sin(PI*u);
            b.line([x-l,y,x,y+.2,x-l*.53,y+seed(i+28)*3.5],null,0,i%3===0?comicBlack:col);
        }
    });
}
function rubble(b,t,x,y,col,n=14){
    if(!t||t>=1)return;
    for(let i=0;i<n;i+=b.light?2:1){
        const a=PI+seed(i+51)*PI,r=42+seed(i+28)*98,u=1-(1-t)**1.8;
        const s=(.24+seed(i+121)*.74)*(1-t*t);
        b.at(x+cos(a)*r*u,y+sin(a)*r*u+t*t*95,i+u*i*.6,s,s,()=>{
            b.p('M-9 -3 L-1 -7 7 -5 10 3 0 8 -7 5Z',comicBlack,ink,1.4);
            b.p('M-8 -3 L-1 -6 6 -4 1 0 -6 1Z',col);
            b.p('M1 1 L6 -3 9 3 0 6Z','#825752');
        });
    }
}
function punchInk(b,t,x,y,angle,scale,heavy=false){
    if(t<=0||t>=1)return;
    const r=scale*(.34+.66*out(t*3))*(1-t*t)*(1-rise(t,.26,.83));
    b.at(x,y,angle,r,r,()=>{
        const spikes=[];
        for(let j=0;j<32;j++){
            const a=j*tau/32,d=(j%2?18:42)+seed(j+91)*(j%2?13:53);
            spikes.push(cos(a)*d,sin(a)*d*.78);
        }
        b.line(spikes,comicBlack,4,scarlet);
        b.at(0,0,.05,.76,.76,()=>b.line(spikes,comicBlack,1.7,'#ffbc49'));
        b.at(0,0,-.05,.58,.58,()=>b.line(spikes,null,0,cream));
        b.p('M-15 0 L-3 -3 17 -62 9 -6 88 -9 16 2 28 22 6 8 4 55 -4 7 -89 12Z',pearl);
    });
    b.sparks(t,x,y,cream,heavy?24:16,126,angle,heavy?tau:2.9,31);
}
function glove(b){
    b.p('M-46 -24 L-17 -38 -15 -44 -5 -48 9 -46 15 -40 29 -38 33 -28 42 -25 46 -13 48 -4 40 11 24 27 2 32 -17 25 -34 25Z',
        b.grad(0,-46,0,31,'#ff9678',scarlet,'#b31124',wine),comicBlack,4.7);
    b.p('M-39 -10 L-7 0 -13 12 -5 18 17 18 35 0 47 -3 38 13 24 27 2 31 -18 23 -33 23Z',wine);
    b.p('M-16 -42 L-9 -23 3 -18 13 -20 16 -34 14 -40 M14 -20 L21 -14 31 -15 34 -23 M32 -14 L38 -5 46 -8 M-8 -23 L-21 -20 -35 -8 M-12 -14 L0 -19 9 -12 16 -4 11 6 1 8 -7 3 -22 4 M26 -8 L24 3 13 10 M41 -2 L34 7 28 11',null,comicBlack,3);
    b.p('M-13 -40 L-6 -45 7 -43 -4 -41 -7 -34 -7 -28Z M18 -36 L28 -34 31 -29 23 -31 20 -27Z M-12 -14 L0 -17 9 -11 -3 -12 -14 -8Z M34 -23 L40 -22 43 -16Z','#ffb176');
    b.p('M-31 14 L-20 10 M-27 19 L-18 15 M1 22 L12 20 M3 26 L12 23',null,'#350c22',1.3);
}
function comicStrike(b,key,t){
    const chop=key==='chop',heavy=key==='hammer',block=key==='guard';
    const ang=chop?.81:heavy?PI/2:block?-.62:-.2;
    const hit=heavy?.405:.322,attack=rise(t,hit-.21,hit),back=rise(t,hit+.08,.94);
    const u=part(t,hit,.94);
    b.veil('#200b21',.76);
    b.alpha(gate(t,0,.23,.45,.87),()=>{
        screenTone(b,13,15,96,'#ff5434bb');
        speedBrush(b,t,ang,heavy?'#ffddad':'#fff0d5');
    });
    b.at(0,heavy?28:3,ang,1,1,()=>{
        if(block){
            for(const d of [-1,1])b.at(-4*d,0,d*.56,d*.88,.88,()=>{
                b.at(-79+62*attack-110*back,0,0,1,1,()=>{
                    b.p('M-108 -17 L-14 -29 9 -12 -18 26 -112 16',b.grad(-12,-26,-16,23,pearl,'#d5d5e1','#796889'),comicBlack,3.8);
                    b.p('M-75 -23 L-24 -31 -5 -10 -22 29 -81 21 -62 2Z',scarlet,comicBlack,3);
                    glove(b);
                });
            });
        }else if(heavy){
            b.at(-185+177*attack-147*back,-1,0,1,1,()=>{
                for(const d of [-1,1])b.at(-8,d*27,d*-.26,1,.92,()=>{
                    b.p('M-127 -30 Q-80 -45 -38 -30 L-7 -24 -19 23 Q-69 29 -129 9',b.grad(0,-32,0,20,pearl,'#e0c8c3','#78415c'),comicBlack,4.5);
                    b.p('M-88 -31 L-30 -31 -13 21 -84 18 -69 6Z',scarlet,comicBlack,3);
                    b.at(0,0,0,.96,d*.87,()=>glove(b));
                });
            });
        }else if(chop){
            b.at(-182+176*attack+101*back,0,-.76+.82*attack+.13*back,1,1,()=>{
                b.p('M-133 -25 Q-88 -16 -55 -20 L-31 -28 -6 -21 18 -13 22 -6 16 -1 30 5 29 11 24 13 24 18 18 21 -22 19 -66 12 -130 21',
                    b.grad(0,-26,0,20,'#ffc492',scarlet,'#aa0b25',wine),comicBlack,3.8);
                b.p('M-49 -19 L-34 -16 -19 2 8 5 23 12 M-35 -26 Q-14 -4 14 -2 M-24 11 L17 18 M-83 -16 L-65 -9 -77 12',null,comicBlack,2.2);
                b.p('M-33 -24 L-7 -19 14 -9 -11 -15Z M-72 -17 L-49 -17 -35 -9 -54 -12Z','#ffb994');
                b.p('M-146 27 Q-49 20 65 25 Q-42 31 -146 27',pearl);
            });
        }else{
            b.at(-161+175*attack-154*back,1,-.5*(1-attack)+.12*back,1,1,()=>{
                b.p('M-123 -59 Q-85 -77 -33 -43 L6 -19 Q24 -9 9 13 L-15 31 Q-62 74 -118 43 L-95 15 -63 9 -42 1 -67 -1 -104 -12Z',
                    b.grad(0,-54,0,60,pearl,'#dce0eb','#a0a1c0','#6e344e'),comicBlack,4.5);
                b.p('M-44 2 L-3 -4 -25 10 -42 22 -78 34 -98 21 -64 10Z M-85 -47 L-53 -21 -36 -20 -60 -25Z',comicBlack);
                b.p('M-75 -56 L-34 -42 -3 -23 -41 -33Z M-28 21 L6 0 -3 16Z',white);
                b.p('M-105 18 L-74 12 -53 25 -42 54 -103 57Z',scarlet,comicBlack,3);
                b.at(-94,32,-.08,-.67,.67,()=>glove(b));
                b.p('M-9 -17 L6 -3 M-13 -14 L0 -4 M-19 -13 L-8 -4',null,comicBlack,1.45);
            });
        }
        punchInk(b,u,block?-23:24,chop?17:0,0,block?.68:heavy?1.24:.89,heavy);
        if(u)b.alpha(1-u,()=>{
            b.arc(22,0,15+39*out(u),35+94*out(u),-1.62,1.6,3,pearl);
            b.arc(26,0,19+42*out(u),38+89*out(u),-.98,1.23,1.3,comicBlack);
        });
    });
    if(heavy||chop)rubble(b,u,13,heavy?57:36,'#f1bb74',heavy?19:8);
    if(chop)swordTrace(b,t,.19,.83,'#ff371a',1.74,18);
}
register({chop:710,hammer:940,elbow:750,guard:730},comicStrike);



// 使命 · 标记沿旗面变形，破裂时按多边形裁切成独立碎片。
function emblem(b,win=false){
    const edge=win?gold:pearl;
    b.p('M-62 -47 Q-29 -37 0 -54 Q29 -37 62 -47 L53 12 0 67 -53 12Z',
        b.grad(-16,-70,20,56,'#280f29','#9e0e24','#eb3724','#640822'),comicBlack,5);
    b.p('M-57 -40 Q-27 -31 0 -48 Q27 -31 57 -40 L48 10 0 60 -48 10Z',null,edge,2.5);
    b.p('M-50 -29 L-22 -15 Q-23 10 0 10 Q23 10 22 -15 L50 -29 34 8 0 44 -34 8Z',
        b.grad(-32,-27,30,36,edge,white,win?'#f7a925':'#bdb0c8'),comicBlack,2.7);
    b.oval(0,-12,16,16,'#ad0921',edge,4);
    b.p('M-47 -35 L-30 -35 -44 -11 M41 0 L31 16 24 18 M-15 37 L0 55 15 37 0 46Z',edge);
    b.p('M-48 -19 L-33 -9 M-46 -12 L-37 -5 M13 -33 L32 -30 M-3 24 L-14 13',null,'#7b1530',1.35);
}
function conquest(b,key,t){
    const fail=key==='fracture',win=key==='victory',p=snap(t,.02,.5);
    b.veil('#240a22',.67);
    if(key==='flight'||key==='invasion'){
        const many=key==='invasion';
        b.alpha(gate(t,.03,.17,.54,.89),()=>speedBrush(b,t,many?.78:-.78,cream,32));
        const n=many?5:2;
        for(let i=0;i<n;i++){
            const u=part(t,.05+i*.065,.65+i*.067);
            if(!u||u>=1)continue;
            const d=many?1:i?-1:1;
            b.at(0,0,many?.84+(i-2)*.21:-.8,d,d,()=>{
                const x=many?-173+190*out(u):-167+u*342,y=many?(i-2)*17:18;
                b.at(x,y,0,many?.68:1,1,()=>{
                    b.p('M-175 -2 L-91 -8 -109 -16 -18 -14 16 0 -44 15 -119 6 -84 1Z',
                        b.grad(-158,0,12,0,'#97041b00',scarlet,'#ff6b43',cream));
                    b.p('M-150 -6 L-14 -3 10 0 -110 4 -63 -1Z',pearl);
                    b.star(7,0,11,white,1.4);
                });
                if(!many){
                    const h=out(u),rx=6+21*h;
                    b.arc(x-34,y,rx,53*h,-1.98,1.97,4,cream);
                    b.arc(x-52,y,rx+2,68*h,-1.52,1.54,2,white);
                }
            });
        }
        if(many){
            const u=part(t,.42,.98);
            punchInk(b,u,6,17,.98,.97,true);rubble(b,u,3,28,cream);
        }else b.flare(part(t,.38,.74),0,0,'#ff4625',.95,-.81);
    }else if(key==='orbitred'){
        const r=p*.87+.1;
        b.at(0,0,-.3,r,r,()=>{
            b.oval(0,0,68,68,b.rad(-23,-24,94,'#81edff','#2d85ca','#244670','#0d1130'),cream,2.5);
            b.c.save();b.c.beginPath();b.c.arc(0,0,66,0,tau);b.c.clip();
            b.at(-33+54*t,-4,.25,1,1,()=>{
                b.p('M-69 -7 L-49 -36 -18 -52 -8 -39 -15 -26 -6 -27 0 -15 -16 -9 -26 3 -26 17 -10 17 0 29 -9 37 -20 65 -25 55 -32 32 -45 10 -51 -9Z M11 -24 L20 -44 45 -48 64 -31 75 -11 53 -6 39 12 33 2 19 8 13 -13Z M19 -3 L37 -1 48 13 35 41 25 36 24 26 4 17Z','#26b6a7',comicBlack,1.6);
                b.p('M-61 -40 L-16 -42 -32 -35 -6 -35 -36 -32 M9 -14 L57 -13 22 -10 34 -8 2 -10 M-74 15 L-12 12 -41 18',pearl);
            });
            screenTone(b,30,31,59,'#070f32ba');
            b.c.restore();
            b.arc(0,0,70,70,2.94,5.16,3.4,ice);
            for(let j=0;j<2;j++){
                const a=t*6.8+j*PI;
                b.arc(0,0,115,29,a-2.6,a,5.3,scarlet);
                b.arc(0,0,115,29,a-2,a,1.4,cream);
                b.star(115*cos(a),29*sin(a),16,cream,1.12,.4);
            }
        });
    }else if(key==='banner'){
        const h=rise(t,.03,.34),y=-146+135*h;
        b.at(-19,y,-.2,1,1,()=>{
            b.p('M-5 91 L-3 -81 0 -100 5 -80 4 85 0 102Z','#c36d4e',comicBlack,3);
            b.p('M0 -90 L0 88',null,cream,2.1);
            for(let i=0;i<3;i++){
                const f=u=>[u*97,-57+10*u*sin(5.4*u-t*10)+i*20];
                b.ribbon(f,()=>i?10.8:12,i===1?cream:i===0?scarlet:wine);
            }
            b.at(36,-37+3*sin(2-t*10),.07,.38,.38,()=>emblem(b));
        });
        rubble(b,part(t,.32,.93),1,79,cream,10);
    }else if(fail){
        const s=rise(t,.28,.93);
        b.many(8,(i,a)=>{
            b.at(cos(a+.39)*s*68,sin(a+.39)*s*55+53*s*s,(i%2?-.54:.71)*s,p,p,()=>{
                const c=b.c;c.beginPath();c.moveTo(0,0);c.lineTo(100*cos(a),100*sin(a));c.lineTo(100*cos(a+PI/4+.006),100*sin(a+PI/4+.006));c.clip();emblem(b);
            });
        });
        swordTrace(b,t,.158,-.78,'#ff3c32',1.04);
        rubble(b,part(t,.34,.96),0,0,'#f3272d');
    }else{
        if(win){
            b.many(23,(i,a)=>b.at(0,0,a,.58+seed(i)*.5,p,()=>{
                b.p('M-4 -36 L0 -133 6 -47Z',b.grad(0,-134,0,-47,'#ffbd2400',gold,cream));
            }));
            screenTone(b,0,0,90,'#ff8f31aa');
            b.sparks(part(t,.15,.95),0,-1,gold,32,144,0,tau,30);
        }else{
            const u=snap(t,.12,.76);
            b.oval(0,47,95*u,25*u,null,white,2);
            for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
                b.p('M68 51 L100 31 77 36 89 -87 61 5 64 -67 44 21Z',b.grad(0,-70,0,55,scarlet+'00',scarlet,cream));
            });
        }
        b.at(0,win?0:73*(1-p),0,p,p,()=>emblem(b,win));
        b.flare(part(t,.27,.68),win?24:0,win?-34:35,win?gold:'#ff2b20',.89,-.22);
    }
}
register({orbitred:1080,banner:910,victory:1260,fracture:990,flight:820,stance:865,invasion:965},conquest);



// 日奈 · 头顶的双层椭圆与浮空菱片，翼骨先张开，翼膜延后绷紧。
const violet='#b477ff',rose='#ff83ef',indigo='#20143f';
function prefectHalo(b,x,y,t,s){
    b.at(x,y,.015*sin(t*7),s,s,()=>{
        b.glow(0,0,92,35,'#aa3cff',.59);
        b.oval(0,0,67,15,null,indigo,4);
        b.oval(0,0,67,15,null,rose,1.7);
        b.oval(0,0,53,10,null,'#eaacff',1.1);
        b.arc(0,0,62,13,t*6,t*6+1.6,2.1,white);
        for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
            b.p('M9 -3 Q24 -7 28 -31 L31 -9 43 -20 39 -6 71 1 47 3 36 9 24 2 14 6Z',
                b.grad(0,-27,0,12,'#692281','#100e23','#651372'),indigo,1.6);
            b.p('M15 -2 L28 -11 25 -3 40 2 60 1 M28 4 L34 6 42 4',null,rose,1.35);
            b.p('M60 0 L75 -4 88 1 73 4Z',indigo,'#f29bff',1);
        });
        b.p('M0 -21 L16 -3 0 19 -16 -3Z',indigo,rose,1.7);
        b.p('M0 -15 L9 -3 0 12 -9 -3Z',b.grad(-8,0,8,0,white,rose,'#8a14dc'));
        b.p('M0 20 L4 25 0 31 -4 25Z',rose,indigo,1);
        b.star(-5,-7,10,white,1.31,.16);
    });
}
function devilWing(b,x,y,d,t){
    const open=snap(t,.025,.48),flutter=sin(t*9)*.08;
    b.at(x,y,d===1?flutter:-flutter,d*(.16+.84*open),.51+.49*open,()=>{
        b.at(0,0,.83*(1-open),1,1,()=>{
            const g=b.grad(15,-36,103,63,'#18142d','#361750','#a643f2','#301153');
            b.p('M0 0 Q21 -14 32 -45 Q47 -73 82 -64 L112 -86 Q102 -55 94 -49 Q120 -29 111 18 Q99 9 85 12 Q90 26 80 48 Q53 29 41 61 Q31 30 10 32Z',g,'#160e2b',3.3);
            b.p('M8 3 Q38 -23 44 -42 Q61 -63 85 -59 L103 -76 Q98 -53 87 -48 Q113 -23 109 10 Q97 -1 78 6 Q85 31 77 43 Q57 23 40 54 Q29 21 10 26Z',
                b.grad(0,-54,15,50,'#210e3c','#17172d','#3f204c','#bf37f9'),violet,.8);
            b.p('M47 -39 Q70 -66 84 -55 Q106 -23 109 10 Q87 -34 72 -34 Q87 -5 77 43 Q75 -7 59 -24 Q43 5 40 55 Q37 18 46 -15 Q27 -1 7 22 Q11 4 47 -39Z',
                b.grad(29,-20,67,43,'#27152d','#4c1565','#eb87ff'));
            b.p('M3 -2 Q31 -20 39 -49 Q57 -73 85 -62 L110 -83 Q100 -61 87 -51 Q62 -53 47 -33 L38 -30 Q18 -1 3 -2Z','#100d26',violet,1.4);
            b.p('M9 -3 L33 -29 48 -52 60 -56 M65 -58 L82 -55 100 -69 M88 -46 L98 -28 M65 -33 Q81 -7 79 28 M53 -26 Q40 0 40 40 M32 0 L10 17',null,'#f29fff',1.65);
            b.p('M35 -36 L46 -66 50 -42 43 -30Z M93 -48 L111 -63 99 -39Z',indigo,rose,1);
            b.star(46,-47,10,rose,1.43,.44);
            b.glow(74,14,46,31,'#cc24ff',.49);
        });
    });
}
function roundBrass(b,x,y,a,s,spent){
    b.at(x,y,a,s,s,()=>{
        if(!spent){
            b.p('M-6 -15 Q-5 -28 0 -35 Q5 -28 6 -15 L5 -9 -5 -9Z',b.grad(-6,0,6,0,'#783652','#ffb78a','#ad4f49','#57184a'),indigo,1.2);
            b.p('M-2 -29 L-1 -17',null,white,1);
        }
        b.p('M-6 -13 H6 L8 -6 V21 H-8 V-6Z',b.grad(-8,0,8,0,'#78411d','#fff2ac','#ba6126','#ffdc68','#874730'),indigo,1.25);
        b.p('M-8 16 H8 M-7 19 H7 M-7 -7 H7',null,'#884422',1.3);
        b.oval(0,21,8,2,'#f5c568',indigo,1);
        if(spent)b.oval(0,-13,6.3,2.5,'#502332','#fee889',1.4);
    });
}
function arsenal(b,key,t){
    const u=snap(t,.02,.49);
    b.veil(indigo,key==='eject'?.59:.9);
    if(key==='wings'){
        for(const d of [-1,1])devilWing(b,d*29,16,d,t);
        prefectHalo(b,0,-60-19*u,t,.72*u);
        b.many(7,(i,a)=>{
            const x=(i-3)*13,y=54+14*cos((i-3)*.4);
            const v=snap(t,i*.043,.4+i*.051);
            b.at(x,y+29*(1-v),0,v,v,()=>b.p('M0 -9 L4 0 0 8 -4 0Z',i===3?white:rose,indigo,1.1));
        });
        b.flare(part(t,.31,.71),0,66,rose,.62);
        b.sparks(part(t,.27,.99),0,47,rose,27,122,-PI/2,3.5,-26);
    }else if(key==='halo'){
        b.many(7,(i,a)=>{
            const x=cos(a+t*2.3)*84,y=sin(a+t*2.3)*29;
            b.star(x,y-8,8+4*cos(i+t*5),gold,1.31,.18);
            b.arc(0,-8,91,35,a+t*2.3,a+t*2.3+.71,1.48,pearl);
        });
        prefectHalo(b,0,9-26*u,t,1.15*u);
        b.flare(part(t,.34,.83),0,-18,rose,.82,-.05);
        b.sparks(part(t,.12,1),0,65,gold,17,138,-PI/2,2.84,-56);
    }else if(key==='eject'){
        for(let i=0;i<3;i++){
            const v=part(t,.075*i,.84+i*.076);
            if(!v||v>=1)continue;
            const x=-54+(120+i*32)*v,y=21-4*v*(1-v)*(102-i*21)+51*v;
            b.alpha(1-v*v,()=>{
                b.line([x-39*v,y+4-25*v,x,y],gold,1.13);
                roundBrass(b,x,y,1.15+v*(i%2?-8:7.3),1-i*.08,true);
                b.star(x-7,y,5,pearl);
            });
        }
        b.flare(part(t,.04,.51),-52,16,gold,.57,-.68);
        b.sparks(part(t,.07,.79),-51,24,gold,12,89,-1,.92,36);
    }else if(key==='reload'){
        b.at(0,10,-.18,1,1,()=>{
            b.p('M-75 -20 H75 L65 28 -74 29Z','#110f26bc','#a163db',2);
            for(let i=0;i<7;i++){
                const v=snap(t,.045*i,.42+.047*i),x=-57+i*19;
                b.alpha(v,()=>{
                    roundBrass(b,x,66*(1-v)-6,0,1,false);
                    b.line([x-9,3,x+9,3],indigo,8);
                    b.line([x-8,1,x+8,1],violet,1.3);
                    b.line([x-4,22,x+4,22],v>.87?rose:indigo,3);
                });
            }
            const x=-79+165*rise(t,.15,.82);
            b.glow(x,-15,12,56,rose,.9);
            b.star(x,2,13,white,1.8);
        });
    }else if(key==='salvo'){
        b.at(15,-16,-.42,1,1,()=>{
            b.many(4,(i,a)=>{
                const d=33+31*(1-u)+3*sin(t*30);
                b.at(0,0,a,1,1,()=>{
                    b.arc(0,0,d,d,.29,1.27,1.87,rose);
                    b.line([d-7,0,d+16,0],white,2);
                    b.line([d+17,-5,d+9,0,d+17,5],violet,1.55);
                });
            });
        });
        for(let i=0;i<7;i++){
            const v=part(t,.012+i*.09,.31+i*.09);if(!v||v>=1)continue;
            const x=15+21*cos(4*i),y=-16+26*sin(i*7.6),a=-.47+.12*sin(i);
            b.at(x,y,a,1,1,()=>{
                const end=-161+164*rise(v,0,.51),z=-177+167*rise(v,.32,.84);
                b.line([z,-5,end,0,z,7],null,0,b.grad(z,0,end,0,'#9324ff00',violet,rose,white));
                b.line([z,0,end,0],white,2.3);
                b.glow(end,0,59,10,'#c836ff',.81);
            });
            b.flare(part(v,.37,.94),x,y,rose,.62,a);
            b.sparks(part(v,.45,1),x,y,rose,8,55,a,3.2);
        }
    }else{
        const q=1-u;
        b.many(6,(i,a)=>b.at(0,0,a+PI/6+.48*q,1,1,()=>{
            b.at(0,-42-76*q,0,1,1,()=>{
                b.p('M-32 -16 L0 -33 32 -16 25 6 0 33 -25 6Z',b.grad(0,-20,0,32,'#302566e6','#924effb9','#25075770'),rose,1.62);
                b.p('M-27 -14 L0 -27 27 -14 M-20 1 L0 23 20 1',null,white,1.23);
                b.p('M-8 -13 L0 -19 8 -13 0 4Z',violet);
            });
        }));
        prefectHalo(b,0,0,t,.44*u);
        b.flare(part(t,.34,.75),0,0,rose,.71);
    }
}
register({wings:1170,halo:990,reload:825,eject:640,salvo:920,shield:970},arsenal);



// 李信 · 灰刃的钢材、阳形态的金饰和阴形态的赤黑血槽共用同一把重剑的轮廓。
function longSword(b,mode){
    const sun=mode===1,dark=mode===-1;
    const black=dark?'#20091e':sun?'#68320c':'#182348';
    const mid=dark?'#891234':sun?'#ffa436':'#718fb8';
    const tip=dark?'#ff4265':sun?'#ffe795':'#e7f5ff';
    const inside=dark?'#18091e':sun?'#418ce0':'#47537e';
    const metal=b.grad(-21,0,22,1,black,mid,tip,pearl,mid,black,tip);
    b.p('M-6 24 L7 24 6 64 0 72 -6 64Z',metal,black,2);
    for(let j=0;j<5;j++)b.line([-5,34+j*5,5,37+j*5],black,1.7);
    b.p('M0 -111 L11 -88 15 -82 13 -52 19 -61 17 -14 22 -22 17 17 0 32 -17 17 -22 -22 -17 -14 -19 -61 -13 -52 -15 -82 -11 -88Z',
        b.grad(-21,0,21,0,tip,mid,black,mid,tip),black,2);
    b.p('M0 -107 L0 20 -9 7 -14 -39 -8 -32 -11 -79Z',b.grad(0,-115,0,19,pearl,tip,mid,tip));
    b.p('M0 -107 L10 -78 7 -31 14 -43 10 2 0 19Z',b.grad(0,-106,0,6,tip,inside,black,mid));
    b.p('M0 -93 L4 -54 0 -63 -4 -54Z M0 -48 L6 -10 0 8 -6 -10Z',inside,tip,.85);
    b.p('M0 -38 L2 -14 0 -5 -2 -14Z',tip);
    for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
        b.p('M1 31 L27 25 22 20 39 12 44 -7 33 2 24 2 33 -16 16 1 12 10 2 16Z',
            metal,black,1.8);
        b.p('M10 23 L24 10 36 7 25 16 18 16Z M14 13 L21 3 21 9Z',black);
        b.p('M10 21 L24 6 34 5 M13 -39 L11 -6',null,pearl,1);
    });
    b.p('M0 0 L13 17 0 38 -13 17Z',metal,black,1.8);
    b.p('M0 6 L7 17 0 30 -7 17Z',inside,tip,1.5);
    b.p('M0 8 V25 L-4 17Z',white);
    b.star(-5,14,7,tip,1.6);
}
function featherBlade(b,x,y,a,s,blue=false){
    b.at(x,y,a,s,s,()=>{
        const shadow=blue?'#103364':'#873d12',tone=blue?'#16bfe1':'#e79a29';
        b.p('M0 0 Q14 -18 38 -30 Q78 -51 95 -81 Q91 -45 67 -26 L74 -27 Q46 4 0 0Z',
            b.grad(27,-8,65,-53,shadow,tone,pearl,tone,pearl),shadow,1.3);
        b.p('M4 -1 Q61 -23 91 -72 Q72 -31 53 -24 L63 -24 Q42 -6 4 -1',pearl);
        b.p('M25 -7 Q59 -22 74 -45 Q56 -21 42 -13 L49 -14 25 -7',tone);
        b.p('M3 -3 Q36 -34 57 -38 L40 -32 M60 -39 L73 -50',null,white,1.4);
    });
}
function bladeWings(b,t,dual,blue=false){
    const u=snap(t,.055,.56);
    for(const d of [-1,1]){
        b.at(dual?20*d:6*d,dual?18:11,.07*d*sin(t*8),d,1,()=>{
            for(let j=5;j>=0;j--){
                const p=snap(t,.056*j,.48+.05*j),s=(dual?.99:1.12)-j*.087;
                featherBlade(b,j*2,j*3,-.87+j*.234*p+.49*u,s*p,blue);
            }
            b.glow(37,4,58,38,blue?aqua:'#ffbd3d',.57);
        });
    }
}
function lightning(b,t,x1,y1,x2,y2,col,w=2.2,index=0,fork=true){
    if(!t||t>=1)return;
    const a=atan2(y2-y1,x2-x1),len=hypot(x2-x1,y2-y1),f=Math.floor(t*8)+17*index;
    b.at(x1,y1,a,1,1,()=>{
        const pts=[0,0],n=13;
        for(let j=1;j<=n;j++){
            const x=len*(j+(j%2?.71:-.67))/n,y=(seed(f*27+j)-.5)*len*.19;
            pts.push(j===n?len:x,j===n?0:y);
            if(fork&&j%4===2){
                const s=y>0?1:-1;
                b.line([x,y,x+len*.05,y+s*len*.13,x+len*.12,y+s*len*.115,x+len*.2,y+s*len*.26],col,w*.65);
            }
        }
        b.alpha((1-t*t)*(.75+.25*cos(t*45)),()=>{
            b.line(pts,col+'40',w*5);b.line(pts,col,w*2.31);b.line(pts,white,w);
        });
    });
}
function flame(b,t,x,y,h,w,a,red=false){
    b.at(x,y,a,w,h,()=>{
        const wave=u=>[sin(u*8-t*14)*u*.28+sin(u*5+t*16)*u*.13,-u];
        b.ribbon(wave,u=>(1-u)**.79*(.79+.18*sin(u*11+t*8)),b.grad(0,0,0,-1,red?'#5f002d':'#fe3d0c',red?'#ff0046':'#ff5d0a',red?'#ff5b6300':'#ffc43400'),18);
        b.ribbon(u=>wave(u*.83),u=>(1-u)*.52,b.grad(0,0,0,-1,pearl,red?'#ff5272':'#ffb310','#fff58200'),14);
        b.ribbon(u=>wave(u*.47),u=>(1-u)*.28,pearl,11);
    });
}
function forgeArt(b,key,t){
    const p=snap(t,.035,.5),dark=key==='night'||key==='resolve'||key==='rend';
    b.veil(dark?'#230419':'#161323',.78);
    if(key==='grey'){
        for(const d of [-1,1]){
            b.at(d*88*(1-p),16,-d*(.79*p-.21*(1-p)),.88,.88,()=>longSword(b,0));
        }
        b.flare(part(t,.208,.7),0,16,'#d8e3ff',.71,-.15);
        b.sparks(part(t,.21,.91),0,12,ice,24,124,.1,tau,56);
    }else if(key==='balance'){
        b.at(0,0,-3.4+3.9*p+t*.65,p,p,()=>{
            b.oval(0,0,66,66,b.rad(-16,12,78,'#c40b37','#51122a','#180914'),gold,2.5);
            b.p('M0 -63 A63 63 0 0 1 0 63 A31.5 31.5 0 0 1 0 0 A31.5 31.5 0 0 0 0 -63Z',b.grad(-27,-57,41,47,'#c05b16',pearl,'#ffca4d','#fffbea'));
            for(const d of [-1,1])b.at(0,0,d<0?PI:0,1,1,()=>{
                const col=d>0?gold:'#ed174c';
                b.oval(0,31,9,9,b.rad(-4,27,13,pearl,col,d<0?'#4f051b':'#e89227'),pearl,1);
                b.arc(0,0,73,73,.15,3.06,2.1,col);
                b.arc(0,0,95,95,0,3.19,1,pearl);
                b.arc(0,0,108-13*p,108-13*p,.2,2.69,3.7,col);
                for(let j=0;j<7;j++){
                    b.at(0,0,(j+.5)*PI/7,1,1,()=>{
                        b.p('M-9 77 H9 L12 83 0 92 -12 83Z',d>0?'#ffbe4c':'#ab0929',gold,1.2);
                        b.p('M-5 81 L0 87 5 81',null,pearl,1.4);
                    });
                }
            });
        });
        b.sparks(part(t,.16,.97),0,0,gold,28,141,0,tau,-17);
        b.flare(part(t,.36,.85),0,-4,gold,.48,-.31);
    }else if(key==='dawn'||key==='sunwing'){
        const wing=key==='sunwing';
        b.glow(0,3,110,102,'#ff9316',.73);
        if(!wing){
            b.oval(0,0,44*p,44*p,b.rad(0,0,44,white,pearl,gold),pearl,1.1);
            b.many(19,(i,a)=>b.at(0,0,a+t*.56,1,p,()=>{
                b.p('M-4 -48 L0 -93 4 -48Z',b.grad(0,-93,0,-44,'#fff4bb00',gold,pearl));
            }));
        }
        bladeWings(b,t,wing);
        if(wing)b.at(0,59-42*p,0,.86*p,.86*p,()=>longSword(b,1));
        b.flare(part(t,.29,.83),0,wing?26:0,gold,wing?.5:.76);
        b.sparks(part(t,.2,1),0,38,gold,26,119,-PI/2,4.4,-30);
    }else if(key==='thunder'){
        waterline(b,t,49,118*p,.83);
        b.glow(0,0,48,134,'#ffbd20',.5);
        for(let i=0;i<3;i++)lightning(b,part(t,.09+i*.12,.68+i*.118),[45,-48,21][i],-145,(i-1)*17,48,gold,i===2?3.8:2.3,i);
        b.flare(part(t,.22,.66),0,43,gold,1.07);
        spray(b,part(t,.22,.92),0,52,-PI/2,ice,23,123,121);
    }else if(key==='blaze'){
        for(let i=-4;i<=4;i++){
            const h=(1-abs(i)*.12)*(1+.15*sin(i*26+t*14));
            flame(b,t+i*1.12,i*16,65-i*i*1.8,(i?146:187)*h*p,22*p,i*.09);
        }
        b.glow(0,42,97,79,'#ff5c0b',.85);
        b.sparks(part(t,.07,.99),0,63,'#ff9f21',35,156,-PI/2,2.2,-37);
        b.arc(0,47,93*p,29*p,t*4,t*4+5.2,3,'#ffe37d',-.14);
        b.flare(part(t,.27,.76),0,45,'#ffb325',.6,-.12);
    }else if(key==='rend'){
        for(const d of [-1,1]){
            const delay=d===-1?.025:.195,u=snap(t,delay,delay+.3);
            b.alpha(gate(t,delay,delay+.15,.53,.93),()=>b.at(0,0,d*.79,u,1,()=>{
                b.p('M-135 0 L-53 -6 -61 -12 -23 -5 -28 -11 18 -2 30 -6 25 -2 137 0 8 6 13 11 -23 4 -70 8 -58 3Z','#900335','#ff254b',1.5);
                b.p('M-121 0 L-32 -2 -36 -5 11 0 95 -1 0 3Z',pearl);
                b.glow(0,0,132,11,'#ff1245',.8);
            }));
            swordTrace(b,t,delay,d*.79,'#fd194c',1.46);
        }
        b.flare(part(t,.27,.7),0,0,'#ff0441',1.06,.74);
        b.sparks(part(t,.28,.99),0,0,'#ff2647',28,143,.3,tau,28);
    }else{
        const guard=key==='resolve';
        for(const d of [-1,1]){
            b.at(0,0,0,d,1,()=>{
                for(let j=0;j<3;j++){
                    const h=snap(t,.06*j,.45+.1*j);
                    const f=u=>{
                        const a=.38+j*.38-u*2.86*h+sin(t*8+u*5)*.12,r=23+j*23+u*39;
                        return [r*cos(a),28+r*sin(a)];
                    };
                    b.ribbon(f,u=>sin(PI*u)*13*h,'#1d0a26');
                    b.ribbon(f,u=>sin(PI*u)*7*h,j%2?'#9d1239':'#ee1241');
                    b.ribbon(f,u=>sin(PI*u)*1.5*h,'#ff966c');
                }
            });
        }
        if(guard)b.at(0,18-56*(1-p),PI,.79*p,.79*p,()=>longSword(b,-1));
        else{
            b.oval(0,0,39*p,39*p,b.rad(0,0,38,'#0d0518','#330923','#ff1047'),wine,1.7);
            b.arc(4,-3,37*p,37*p,-.27,3.43,6,'#ff90a1',.6);
            b.glow(17,26,65,32,'#fe0e45',.75);
        }
        b.flare(part(t,.29,.71),0,guard?12:29,'#ff0444',.74,.21);
        b.sparks(part(t,.21,.97),0,49,'#ff2355',22,137,-1.61,3,-18);
    }
}
register({grey:900,balance:1190,sunwing:1170,dawn:1010,thunder:920,blaze:1010,resolve:925,rend:890,night:820},forgeArt);



// 三轮霞 · 破刀与束缚。锁环在交点轮换正面和侧面，并随断口向两侧弹开。
function chain(b,x,y,a,length,phase,bright=false){
    const col=bright?gold:'#81c3ff',edge=bright?'#713b18':'#061541';
    b.at(x,y,a,1,1,()=>{
        const metal=b.grad(0,-6,0,6,edge,pearl,col,edge,col,white);
        for(let i=0;i<length;i++){
            const cx=13.3*i,cy=sin(phase+i*.45)*1.3;
            if(i%2===0){
                b.oval(cx,cy,8.7,4.9,null,edge,5.1);
                b.oval(cx,cy,8.7,4.9,null,metal,3.1);
                b.arc(cx,cy,9,5,-2.77,-1.09,.75,white);
            }
        }
        for(let i=1;i<length;i+=2){
            const cx=13.3*i,cy=sin(phase+i*.45)*1.3;
            b.line([cx-8,cy,cx+8,cy+.42],edge,5.6);b.line([cx-8,cy-.15,cx+8,cy+.46],col,3.1);
            b.line([cx-7,cy-1,cx+5,cy-.5],white,.86);
        }
    });
}
function katana(b,gap=0){
    const steel=b.grad(0,-6,0,7,'#5582cd',white,'#709bd0','#f3ffff',ice);
    b.at(-gap,0,-gap*.003,1,1,()=>{
        b.p('M-112 -5 H-51 V5 H-112Z','#0f1841','#d3d3e9',1);
        for(let i=0;i<8;i++)b.at(i*7-106,0,0,1,1,()=>b.p('M-3 0 L0 -3 3 0 0 3Z','#78a3da',pearl,.43));
        b.p('M-115 -6 H-110 V6 H-115Z M-58 -6 H-46 V6 H-58Z M-54 -17 Q-50 -19 -47 -12 V12 Q-50 19 -54 17Z',gold,ink,1);
        b.p('M-46 -5 L0 -4 -4 0 0 5 -46 5Z',steel,ice,1.15);
        b.p('M-46 2 H-5',null,'#1c326a',.9);
    });
    b.at(gap,gap*.52,gap*.018,1,1,()=>{
        b.p('M0 -4 Q73 -3 119 -17 L106 -6 Q70 6 0 5 L-4 0Z',steel,white,1);
        b.p('M0 2 Q67 4 115 -14 L98 -5 Q53 5 0 4Z','#a6dbff');
        b.p('M0 0 Q56 2 113 -13',null,'#264d89',1.2);
    });
}
function simpleDomain(b,key,t){
    const v=snap(t,.03,.43);
    b.veil('#101b40',.67);
    if(key==='domain'){
        const h=rise(t,.1,.47),r=109*v;
        b.at(0,65,0,v,h,()=>{
            b.p('M-107 0 C-107 -182 107 -182 107 0 Q0 63 -107 0Z',b.rad(0,-6,129,'#3becff0c','#1570ff22','#54dfff52','#e2ffffa8'),ice,1.4);
            for(let j=-4;j<=4;j++){
                const x=j*21;const path=new Path2D();path.moveTo(x,31*(1-x*x/11664));path.quadraticCurveTo(x*1.18,-125,0,-136);b.p(path,null,'#abffff88',.79);
            }
            b.arc(0,0,107,136,PI,PI*1.96,2.2,'#b4f6ff');
        });
        b.at(0,65,0,1,.323,()=>{
            b.oval(0,0,r,r,'#077ae235',ice,3);
            b.oval(0,0,r*.68,r*.68,null,'#87feff',1.65);
            b.oval(0,0,r*1.11,r*1.11,null,white,1.2);
            b.many(12,(i,a)=>b.at(0,0,a+t*1.07,v,v,()=>{
                b.p('M-9 -91 L0 -105 9 -91 0 -76Z M0 -106 V-64 M-7 -87 L8 -79 M-4 -92 H4',null,ice,1.8);
                b.p('M0 -80 L-3 -89 0 -96 3 -89Z',white);
            }));
            b.arc(0,0,r*1.12,r*1.12,t*8,t*8+3.4,4,white);
        });
        b.alpha(gate(t,.26,.37,.57,.73),()=>b.at(0,8,-.94+.87*rise(t,.26,.54),1,1,()=>katana(b)));
        swordTrace(b,t,.34,-.38,aqua,1.25);
        b.sparks(part(t,.26,.98),0,63,ice,26,143,-1.57,2.98,-33);
    }else if(key==='parry'){
        const a=-.7+.16*rise(t,.23,.53);
        b.at(0,42-40*v,a,v,v,()=>katana(b));
        swordTrace(b,t,.08,.78,'#87d8ff',.8);
        b.flare(part(t,.203,.65),3,-1,ice,.71,a);
        b.sparks(part(t,.2,.94),4,-2,gold,21,105,-.97,2.24,42);
        b.arc(0,0,91*v,52*v,-2.7+t,-.13+t,1.3,aqua,a);
    }else{
        const broken=key==='debt',u=snap(t,.28,.77);
        for(const d of [-1,1]){
            const a=d*(.95-.58*v);
            if(broken){
                for(const sign of [-1,1])b.at(0,0,a,sign,1,()=>{
                    chain(b,8+78*u,d*22*u,-d*.28*u,9,t*7);
                });
            }else chain(b,-113*cos(a),-113*sin(a)+d*64*(1-v),a,18,t*7);
        }
        b.at(0,0,-.74,1,1,()=>katana(b,broken?10+16*u:14*u));
        b.flare(part(t,.28,.69),0,0,'#479fff',.79,-.69);
        b.sparks(part(t,.29,.97),0,0,ice,23,116,0,tau,36);
    }
}
register({domain:1170,vow:1070,debt:800,parry:645},simpleDomain);

// 和灭霸一样在本机分批预绘。取刀光、锁链和火花已经出现的帧，填充实战共用的路径和光晕缓存。
let sanlunPrimed=false;
export function primeSanlun(config){
    if(sanlunPrimed||config?.animation===false||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
    sanlunPrimed=true;
    const frames=[['domain',.46],['vow',.42],['parry',.33],['debt',.54]];
    const light=!!config?.low_performance;
    let ctx,copy;
    function surface(size){
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=size;
        return canvas.getContext('2d');
    }
    function next(){
        if(window.requestIdleCallback)window.requestIdleCallback(step,{timeout:180});
        else setTimeout(step,24);
    }
    function step(){
        if(config?.animation===false){sanlunPrimed=false;return}
        if(document.hidden){document.addEventListener('visibilitychange',next,{once:true});return}
        try{
            ctx??=surface(light?160:256);
            if(!ctx){sanlunPrimed=false;return}
            const [key,t]=frames.shift();
            paint(ctx,key,t,{light});
            // 部分 WebView 会延迟栅格化，缩小合成一次即可，不回读像素。
            copy??=surface(32);
            copy?.drawImage(ctx.canvas,0,0,32,32);
            if(frames.length)next();
        }catch(error){
            sanlunPrimed=false;
            console.warn('[朔夜] 三轮霞预绘失败',error);
        }
    }
    next();
}

// 秤金次 · 三轴先后锁止。小反馈用同一颗金属弹珠，不再铺满绿色雾层。
function steelBall(b,x,y,r){
    b.oval(x,y,r,r,b.rad(x-r*.35,y-r*.5,r*1.5,white,'#96ffdf','#0a997e','#002622','#5effb6'),ice,1);
    b.arc(x,y,r*.8,r*.8,3.08,5.06,r*.12,white);
    b.arc(x,y,r*.83,r*.83,.22,2.26,r*.08,'#bcffdc');
    b.star(x-.47*r,y-.57*r,r*.47,pearl,1.22);
}
function gambler(b,key,t){
    const win=key==='bonus',hit=key==='jackhit',mint='#76ffa8',green='#063023';
    const p=snap(t,.02,.39);
    if(key==='pulse'||hit){
        const x=hit?0:114*(p-.53),y=hit?0:57-sin(p*PI)*25;
        b.at(x,y,-.22,1,1,()=>{
            if(!hit){
                b.p('M-82 -12 L0 -3 -12 7 -92 4Z',b.grad(-87,0,0,0,'#42ff8500',mint));
                b.line([-63,13,-14,8],mint,1);
            }else{
                b.glow(0,0,93,93,'#17ff75',.74);
                b.many(11,(i,a)=>b.at(0,0,a+t*.27,p,p,()=>{
                    b.p('M0 -96 L4 -39 0 -28 -5 -42Z',i%2?mint:pearl);
                }));
                b.sparks(part(t,.19,.96),0,0,mint,22,127);
            }
            steelBall(b,0,0,(hit?28:16)*p);
        });
        b.flare(part(t,.26,.77),x,y,'#43ff98',hit?.72:.42,.38);
        return;
    }
    b.veil(green);
    const lock=rise(t,.41,.68);
    b.at(0,win?-8*lock:49*rise(t,.54,1),win?-.062:.17*rise(t,.56,1),p,p,()=>{
        const metal=b.grad(0,-55,0,55,pearl,'#ebad47','#62320f',gold,pearl);
        b.p('M-91 -20 L-74 -46 H74 L91 -20 V22 L75 46 H-75 L-91 22Z',metal,green,4);
        b.p('M-84 -20 L-70 -40 H70 L84 -20 V21 L69 40 H-69 L-84 21Z',green,mint,1.65);
        for(let i=-1;i<=1;i++){
            b.at(i*46,0,0,1,1,()=>{
                b.p('M-21 -30 H21 V30 H-21Z',b.grad(0,-30,0,30,'#064a3b','#fff8c9','#c6ffdc','#418469','#002116'),gold,1.7);
                b.c.save();b.c.beginPath();b.c.rect(-20,-29,40,58);b.c.clip();
                const end=.45+i*.112,v=part(t,.02,end),dy=sin(v*PI*7)*(1-v)*69;
                for(let j=-1;j<=1;j++)b.at(0,dy+j*58,0,1,1,()=>{
                    if(!win&&i===1&&!j)b.p('M-13 -20 L0 -8 13 -20 18 -11 6 1 17 15 10 22 0 9 -11 22 -18 13 -6 1 -18 -12Z','#3c4c52',green,1.6);
                    else b.p('M-17 -20 H17 V-10 Q4 4 4 22 H-10 Q-10 4 6 -10 H-9 L-12 -4 -17 -5Z',b.grad(0,-20,0,22,'#ff9679','#f11b35','#ad0020'),wine,1.7);
                });
                b.c.restore();
                b.p('M-19 -27 H19 V-19 L-19 -11Z','#ffffff6a');
            });
        }
        for(const d of [-1,1])for(let j=-6;j<=6;j++){
            const lit=(win||t<.48)&&(j+Math.floor(t*17))%3!==0;
            b.oval(j*10.4,35*d,2.3,2.3,lit?pearl:'#659d72');
        }
        if(win){
            for(const d of [-1,1])b.at(0,0,0,d,1,()=>b.p('M0 -48 H-33 L-46 -73 -19 -61 0 -85Z',metal,'#482715',1.6));
            b.star(0,-66,13,pearl,1.5);
        }else b.alpha(lock,()=>b.p('M-83 -19 L-71 -39 H71 L83 -19 V21 L69 39 H-69 L-83 21Z','#26303f76'));
    });
    if(win){
        b.sparks(part(t,.48,1),0,0,mint,26,143);
        b.flare(part(t,.525,.89),39,-28,gold,.87,-.18);
        for(let i=0;i<9;i++){
            const q=part(t,.46+seed(i)*.08,.95+seed(i+12)*.05);
            if(q>0&&q<1)steelBall(b,(2*seed(i+18)-1)*126,30-116*sin(q*PI)+54*q,3+seed(i+27)*6);
        }
    }else crack(b,[-44,-36,-11,-9,-18,4,11,18,2,46],part(t,.49,.68),'#26444b',.63);
}
register({pulse:540,jackhit:690,bonus:1230,bust:970},gambler);



// 圣谕邪魇 · 以立绘中的青蓝冠轮串联。基本牌入手、锦囊受创、装备封锁各有独立轮廓。
function crownRing(b,t,r,col,shadowed){
    b.at(0,0,t*.31,r,r,()=>{
        b.oval(0,0,69,69,null,col,1.5);b.oval(0,0,74,74,null,ice,.68);
        b.many(12,(i,a)=>b.at(0,0,a,1,i%3?.94:1.16,()=>{
            b.p('M0 -98 L7 -78 0 -60 -7 -78Z M-15 -85 L-8 -77 -9 -69Z M15 -85 L8 -77 9 -69Z',
                b.grad(0,-98,0,-61,pearl,col,shadowed?'#321662':'#1d5ab0'),col,.87);
            b.p('M0 -92 L3 -78 0 -70 -3 -78Z',ink);
            b.p('M0 -85 V-74 M-12 -64 L-19 -63 -16 -58',null,pearl,1.12);
        }));
        b.many(30,(i,a)=>b.at(0,0,a-t*1.12,1,1,()=>{
            b.p(i%3?'M0 -55 V-59':'M-2 -58 L0 -64 2 -58 0 -51Z',i%3?null:col,ice,.71);
        }));
    });
}
function oracle(b,key,t){
    const deep=['eclipse','abyss','dark','seal'].includes(key),p=snap(t,.014,.5);
    const core=deep?'#a455ff':gold,col=deep?'#6eeaff':'#fff7cf';
    b.veil('#070729',.94);
    b.glow(0,0,128,117,deep?'#5818ed':'#e78413',.66);
    if(key==='eclipse'||key==='abyss'){
        const well=key==='abyss',r=p*(1-.66*rise(t,.62,.945)),m=well?1.11:.94;
        crownRing(b,t*2,p*m,col,true);
        b.oval(0,0,59*r,59*r,b.rad(0,0,59*r,'#01010c','#160536','#451196','#6bc2fe'),core,1.68);
        if(well){
            b.many(10,(i,a)=>{
                const f=u=>{
                    const a0=a-u*2+t*4.24,d=u*(79+31*seed(i))*r;
                    return [cos(a0)*d,sin(a0)*d];
                };
                b.ribbon(f,u=>4.8*sin(PI*u),i%2?'#a06afe':'#4f17e2');
                const [x,y]=f(1-(seed(i)+t)%1);b.star(x,y,3.7,ice);
            });
            b.oval(0,0,r*32,r*32,'#02000f',col,2);
            b.at(0,0,-.31,r,r,()=>{
                b.arc(0,0,105,23,-.42,3.51,5.1,core);
                b.arc(0,0,113,24,-.23,3.23,1.48,ice);
            });
            swordTrace(b,t,.24,-.77,aqua,.91);swordTrace(b,t,.38,.77,'#cf61ff',.94);
            b.flare(part(t,.653,.97),0,0,'#611aff',1.14);
        }else{
            const x=54*(1-rise(t,.03,.61))-6;
            b.c.save();b.c.beginPath();b.c.arc(0,0,57*r,0,tau);b.c.clip();
            b.oval(0,0,54*r,54*r,b.grad(-44,-14,56,0,violet,ice,aqua));
            b.oval(x,-5,52*r,52*r,b.rad(0,-23,68,'#080623','#1b1058','#122489'));
            b.c.restore();
            b.glow(29,38,49,26,aqua,.64);
            b.star(31,38,19,white,1.49,.32);
            b.p('M-13 -26 L0 -11 13 -26 7 -6 30 -14 0 28 -30 -14 -7 -6Z',b.grad(0,-23,0,25,ink,col,'#2d4ba5'),aqua,1.2);
        }
    }else if(key==='seal'){
        crownRing(b,-t,p*.84,violet,true);
        for(const d of [-1,1]){
            const a=.5*d;
            chain(b,-112*cos(a),-112*sin(a)+d*(1-p)*95,a,18,t*6,true);
        }
        const g=b.grad(-35,0,34,0,'#9b5c29',pearl,gold,'#79402d',gold,pearl);
        b.at(0,-96+96*p,0,p,p,()=>{
            b.at(0,-19*(1-rise(t,.23,.43)),0,1,1,()=>{
                const bow='M-24 -2 V-30 A24 24 0 0 1 24 -30 V-2';
                b.p(bow,null,ink,15);b.p(bow,null,g,11);b.p(bow,null,pearl,1.6);
            });
            b.p('M-39 -13 H39 L34 30 0 51 -34 30Z',b.grad(0,-19,0,50,'#643fbd','#140b42','#3b1553'),g,4);
            b.p('M-33 -6 L-29 24 0 42 29 24 33 -6Z M0 -25 L24 9 0 37 -24 9Z',null,gold,1.14);
            b.p('M0 -16 L17 8 0 29 -17 8Z',violet,pearl,1.4);
            b.oval(0,4,6,6,ink);b.p('M-2 6 H2 L5 18 H-5Z',ink);
        });
        b.flare(part(t,.39,.8),24,-17,gold,.7);
    }else if(key==='dark'){
        for(const d of [-1,1])b.at(0,0,0,d*p,p,()=>{
            b.p('M0 30 Q44 14 23 -46 L55 -17 50 -44 Q91 -29 101 -93 Q125 0 83 40 L87 9 Q62 34 47 37 L47 16Z',
                b.grad(0,29,87,-74,'#ab42ff','#3a1260','#161139',aqua),violet,1.5);
            b.p('M11 24 Q83 2 100 -67 Q91 -10 63 19 L74 -9 47 17 40 7Z','#4e26ae',aqua,.85);
        });
        swordTrace(b,t,.16,-1.03,core,1.72);
        for(let j=0;j<3;j++){
            const u=snap(t,.12+.06*j,.46+.06*j);
            b.at((j-1)*23,0,-.77,u,1,()=>{
                b.p('M-115 0 Q-6 -18 112 2 Q9 -3 -33 6Z','#461172','#c259ff',1.8);
                b.p('M-102 -1 L-12 -8 64 -2 -14 -3Z',ice);
            });
        }
        b.sparks(part(t,.3,.89),0,0,core,20,114,-.77,2.57);
    }else{
        const light=key==='light';
        b.glow(0,0,41,153,gold,.96);
        b.at(0,43,0,p,.39*p,()=>crownRing(b,t*3,1.04,core,false));
        b.many(12,(i,a)=>{
            const y=100-((seed(i+3)+t*.95)%1)*220;
            const x=sin(a)*(55+37*seed(i+17));
            b.alpha(1-abs(y)/128,()=>{
                b.star(x,y,5+seed(i+31)*6,pearl,1.66);
                b.line([x,y,x,y+19],gold,1);
            });
        });
        if(light){
            for(let d=-1;d<=1;d++)b.at(d*32*p,45-68*p+abs(d)*11,d*.32,p,p,()=>{
                b.p('M-22 -33 H22 V33 H-22Z',b.grad(-19,-22,17,35,pearl,'#dda040','#553264'),gold,2.2);
                b.p('M-18 -28 H18 V28 H-18Z M-17 0 L0 -27 17 0 0 27Z',null,pearl,1.12);
                b.star(0,0,14,pearl,1.49);
            });
        }else{
            for(const d of [-1,1])b.at(0,0,0,d*p,p,()=>{
                for(let i=0;i<5;i++){
                    b.at(0,12,i*.349-.71+t*.23,1,1,()=>{
                        b.p('M0 0 Q7 -42 29 -80 Q58 -40 0 0Z',b.grad(0,-80,25,6,ice,'#ffe391be','#ffa84550'),pearl,1.12);
                        b.p('M0 0 Q29 -44 29 -77',null,gold,1.2);
                    });
                }
            });
        }
        b.flare(part(t,.31,.79),0,5,gold,.79);
    }
}
register({eclipse:1050,abyss:1310,purify:1110,seal:970,dark:810,light:930},oracle);



// 苍沿螺旋向内吞入碎石，赫先收核再外推。茈在两颗核心接触的同一帧开始膨胀。
function gravityCore(b,x,y,r,col,t,attract=false){
    if(r<1)return;
    b.at(x,y,0,r/40,r/40,()=>{
        b.glow(0,0,99,99,col,.73);
        b.oval(0,0,37,37,b.rad(-8,-6,49,attract?'#00000b':white,attract?'#071956':col,col,'#200530'),col,2);
        b.oval(0,0,33,33,null,white,.92);
        b.many(b.light?5:9,(i,a)=>{
            const theta=a+t*6;
            b.arc(0,0,34+i%4*3,30+i%5*3,theta,theta+1.1+i*.14,1.75,i%3?ice:col,i);
        });
        b.arc(0,0,25,24,2.12+t*7,5.01+t*7,1.4,ice);
        if(attract)b.oval(0,0,17,17,'#000018','#2d8aff',1);
        else b.star(0,0,26,pearl,1.15,.34+t);
    });
}
function voidStones(b,t,sign,col){
    const n=b.light?10:19;
    for(let i=0;i<n;i++){
        const v=part(t,seed(i+11)*.27,.67+.33*seed(i+31));
        if(!v||v>=1)continue;
        const u=sign<0?1-v:out(v);
        const a=i*2.39+.72*u,r=13+(92+seed(i+3)*45)*u,s=(.51+.62*seed(i+2))*(.37+u*.75);
        b.alpha(sin(v*PI),()=>b.at(r*cos(a),r*sin(a),a,s,s,()=>{
            b.line([0,0,-sign*(12+u*12),-9*sign],col,1.6);
            b.at(0,0,i+u*4,1,1,()=>{
                b.p('M-8 -3 L-1 -7 6 -4 8 4 1 7 -8 5Z','#0a0920',col,1);
                b.p('M-7 -2 L-1 -6 5 -3 -1 1Z',col);
                b.p('M-6 0 L0 2 7 0 2 5Z','#6e6ba3');
            });
        }));
    }
}
function limitless(b,key,t){
    const blue='#0968ff',red='#ff0931',purple='#9c3fff',p=snap(t,.03,.46);
    b.veil('#02071d',.97);
    if(key==='purple'||key==='red'||key==='blue'){
        const both=key==='purple',pull=key==='blue',col=both?purple:pull?blue:red;
        const contact=both?.395:.218;
        if(both){
            const u=part(t,.03,contact),r=92*(1-u*u);
            b.alpha(1-rise(t,contact,.508),()=>{
                for(const d of [-1,1]){
                    const a=-.45+u*.85,x=r*cos(a)*d,y=r*sin(a)*d;
                    b.arc(0,0,r+14,r+10,a+(d>0?0:PI)-1.32,a+(d>0?0:PI),3,d>0?red:blue);
                    gravityCore(b,x,y,26+6*u,d>0?red:blue,t,d<0);
                    lightning(b,part(t,.24,.43),x,y,-x,-y,d>0?red:blue,1.57,d);
                }
            });
        }
        const q=part(t,contact,.99),r=both?57*snap(t,contact,.612):pull?47*p*(1-.9*rise(t,.53,.91)):31*p+14*out(q);
        if(!both||q>0){
            const phase=both?q:t;
            const scale=pull?1-rise(t,.55,.96)*.86:both?snap(t,contact,.64):snap(t,.11,.56);
            b.many(b.light?6:11,(i,a)=>{
                const angle=a+phase*(pull?-3.7:2.67);
                const u=pull?1-phase:phase;
                const f=v=>{
                    const rad=(17+v*(67+36*seed(i)))*scale,az=angle+v*(pull?1.8:.51);
                    return [cos(az)*rad,sin(az)*rad];
                };
                b.ribbon(f,v=>sin(PI*v)*(i%2?6:3),i%3?col:both?'#f790ff':pull?'#3ddcff':'#ff744e');
                b.ribbon(f,v=>sin(PI*v)*.94,white);
                const [x,y]=f(u);
                b.star(x,y,3+5*seed(i),white,1.2,angle);
                if(both&&i%3===0)lightning(b,part(q,.07,.77),0,0,112*cos(a),112*sin(a),purple,1.7,i);
            });
            voidStones(b,phase,pull?-1:1,col);
            if(!pull)for(let j=0;j<2;j++){
                const u=part(q,j*.19,.77+j*.2);
                b.alpha(sin(PI*u),()=>{
                    b.oval(0,0,130*out(u),107*out(u),null,col,5-3.6*u,.56);
                    b.oval(0,0,125*out(u),103*out(u),null,white,1.34,.56);
                });
            }
            gravityCore(b,0,0,r,col,t,pull);
            if(pull){
                b.at(0,0,-.36,1,1,()=>{
                    b.arc(0,0,107*scale,24*scale,-.28,3.44,3.81,aqua);
                    b.arc(0,0,119*scale,28*scale,.19,2.87,1.3,white);
                });
            }
        }
        b.flare(part(t,pull?.65:contact,pull?.98:contact+.245),0,0,col,both?1.41:.94,both?0:-.36);
    }else if(key==='infinity'){
        const stop=snap(t,.01,.63);
        b.at(0,0,-.24,1,1,()=>{
            for(let i=0;i<11;i++){
                const z=i/10,x=62-115*z*z;
                const col=i%2?ice:'#4eb4ff',r=(64+z*45)*p;
                b.oval(x,0,r*(.18+.16*z),r,null,col+'aa',1.2);
                b.arc(x,0,r*(.18+.16*z),r,t*4+i*.37,t*4+i*.37+1.46,2.23,white);
            }
            for(let j=0;j<3;j++){
                const x=-145+stop*85,y=(j-1)*31;
                b.line([-148,y,x,y],ice,1.13);
                b.line([x-42,y-5,x,y,x-42,y+5],null,0,'#d9fcff');
                b.star(x,y,10*p,ice,1.62);
                b.glow(x,y,47,26,blue,.68);
            }
        });
    }else if(key==='north'){
        b.at(0,0,-1.32*(1-p),p,p,()=>{
            b.oval(0,0,75,75,b.rad(0,0,74,'#071326b3','#125cb1ab','#04132ede'),gold,2);
            b.many(48,(i,a)=>b.at(0,0,a,1,1,()=>{
                b.p(i%6?'M0 -71 V-65':'M-4 -72 L0 -88 4 -72 0 -59Z',i%6?null:gold,ice,1.2);
            }));
            b.many(8,(i,a)=>b.at(0,0,a,1,i%2?.61:1,()=>{
                b.p('M0 -58 L10 -6 -10 -6Z',aqua,ice,1);
                b.p('M0 -58 V-6 H-10Z','#125da9');
            }));
            b.p('M-12 1 L0 -113 12 1 0 53Z',b.grad(-12,0,12,0,'#874110',pearl,gold),white,1.3);
            b.oval(0,0,12,12,blue,gold,2);b.star(0,-107,15,ice,1.47);
        });
        b.sparks(part(t,.07,.94),0,43,ice,29,141,-PI/2,2.15,-42);
    }else{
        for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
            const f=u=>[64*sin(8*u+t*6)*sin(PI*u),-107+u*214];
            b.ribbon(f,u=>4*sin(PI*u),d===1?'#67f6cc':'#9fceff');
            b.ribbon(f,u=>1.34*sin(PI*u),pearl);
            for(let i=0;i<15;i++){
                const v=(t+i/15)%1,[x,y]=f(v);
                b.line([x,y,0,y],'#9cfff89c',1.13);
                b.oval(x,y,2.54,2.54,pearl);
            }
        });
        b.glow(0,0,60,115,'#09eea3',.86);b.star(0,0,46,pearl,1.46);
        b.sparks(part(t,.12,.98),0,72,ice,21,145,-PI/2,2,-49);
    }
}
register({red:860,blue:955,purple:1310,north:1050,reverse:1030,infinity:940},limitless);


// 万象 · 依立绘中青白发色、粉色丝带与四叶星，花冠从外向内逐瓣落位。
function wishArt(b,key,t){
    const mint='#50ffc8',pink='#ff99d7',arrow=key==='wish',q=part(t,.3,.93);
    const u=arrow?out(q*2):snap(t,.025,.58);
    b.veil('#142249',.78);
    if(arrow){
        const travel=rise(t,.01,.34);
        b.alpha(1-rise(t,.31,.49),()=>b.at(3-92*(1-travel),5-129*(1-travel),-.61,.98,.98,()=>{
            b.glow(0,-41,17,95,pink,.88);
            b.p('M0 20 L-15 -16 -3 -10 -3 -74 -14 -86 -12 -109 0 -96 12 -109 14 -86 3 -74 3 -10 15 -16Z',b.grad(-15,0,15,0,pink,pearl,mint),'#36488e',1.5);
            b.p('M0 -98 V3 M-7 -11 L0 0 6 -11',null,white,1.4);
            b.star(0,11,17,pearl);
        }));
        b.sparks(q,0,14,pink,26,113,0,tau,42);
    }
    if(u<=0)return;
    b.at(0,6,-.46*(1-u),u,u,()=>{
        b.glow(0,0,123,103,'#40bbd4',.62);
        b.many(8,(i,a)=>b.at(0,0,a+t*.27,1,1,()=>{
            const c=i%2?pink:mint;
            b.at(0,-47*(1-u),.52*(1-u),1,i%2?.87:1,()=>{
                b.p('M0 -21 C-29 -36 -28 -65 0 -98 Q28 -67 20 -47 Q14 -31 0 -21Z',
                    b.grad(0,-91,1,-25,pearl,c,'#376fbb88'),pearl,1.32);
                b.p('M0 -29 Q-15 -50 0 -82 Q2 -55 15 -57 Q10 -40 0 -29Z','#25447f',c,1.35);
                b.p('M0 -73 L4 -53 0 -44 -4 -53Z',white);
                b.star(0,-92,6,pearl,1.34);
            });
        }));
        if(arrow){
            b.p('M0 -69 Q19 -49 62 -53 Q67 25 0 73 Q-67 23 -62 -53 Q-23 -49 0 -69Z',b.grad(-45,-50,53,48,'#aafff5','#10afbbc9','#3160a1',mint),pearl,2);
            b.p('M0 -58 Q21 -43 54 -44 Q54 21 0 62 Q-54 21 -54 -44 Q-21 -43 0 -58Z',null,gold,1.65);
            b.many(4,(i,a)=>b.at(0,0,a,1,1,()=>{
                b.p('M0 -3 Q-24 -22 0 -38 Q23 -28 0 -3Z',i%2?pink:mint,white,1.5);
            }));
        }else{
            b.p('M-65 -4 Q-17 -49 29 -26 L70 -29 54 -7 Q-14 48 -65 -4Z','#133259',gold,2);
            b.oval(0,-3,24,24,b.rad(0,-8,27,'#091836','#4758ae',mint),ice,1.37);
            b.oval(0,-3,19,19,null,pearl,1.1);
        }
        b.star(0,-3,18,pearl,1.47);
    });
    b.flare(part(t,arrow?.31:.18,.62),0,0,mint,.61,-.13);
}
register({visions:840,wish:1190},wishArt);

// 缠流子 · 纤维束由两侧向衣领收紧。片剪先掠过交点，下半束随后在张力下回弹。
function fiber(b,key,t){
    const cut=key==='cut',p=snap(t,.02,.48),red='#ff0a39',u=rise(t,.32,.64);
    b.veil('#140720',.79);
    for(let i=0;i<(b.light?9:16);i++){
        const y=11*i-79,a=seed(i+1)*6;
        const dy=sin(a+t*6)*(cut?9:32)*(1-u);
        for(const d of [-1,1]){
            const cord=v=>{
                const x=d*(125*v+(cut?u*(1-v)*(55+seed(i)*53):0));
                return [x,mix(y*(cut?1:1-.89*p)+12,y-21,v)+dy*sin(v*PI)+x*.21+(cut?d*(1-v)*u*31:0)];
            };
            b.ribbon(cord,v=>(1.88-v)*(.91+seed(i+1)*.6),i%6?red:'#ffca40');
            if(!b.light)b.ribbon(cord,v=>.45*(1-v),pearl);
        }
    }
    if(cut){
        const swing=rise(t,.14,.5);
        b.at(-52+107*swing,24-23*swing,-1+1.58*swing,.94,.94,()=>{
            b.p('M0 -132 L14 -32 7 16 19 42 Q30 92 -5 99 Q-32 92 -20 57 L-7 22 -8 -9Z',b.grad(-15,0,19,0,'#81072c',red,'#ff847e','#dc0032'),comicBlack,2.4);
            b.oval(0,67,13,20,'#1d0b26','#780c2d',3.5,.19);
            b.p('M0 -124 L4 -46 -5 -4Z M3 36 Q22 49 15 77 Q18 43 3 36',pearl);
            b.oval(1,14,6,6,comicBlack,pearl,1.1);
        });
        swordTrace(b,t,.21,-1.14,red,1.3);
        b.sparks(part(t,.31,.96),0,0,'#ff7352',29,136,.25,4.1);
    }else{
        b.at(0,10,0,p,p,()=>{
            b.p('M-108 -62 L-35 -42 0 -7 41 -53 110 -72 74 -8 18 26 0 62 -19 27 -84 -3Z',
                b.grad(0,-62,0,57,'#273054','#080922','#410f26'),red,4.2);
            b.p('M-95 -49 L-28 -19 -57 -16 0 16 59 -27 34 -23 97 -59 69 -9 0 39 -73 -2Z',red);
            b.p('M-82 -38 L-36 -20 -54 -12Z M87 -46 L68 -23 48 -26Z',pearl);
            b.p('M-81 -39 L-61 -28 -62 -15Z M73 -31 L72 -24 61 -25Z',gold,comicBlack,1.2);
        });
        b.flare(part(t,.35,.76),0,39,red,.75,.1);
    }
}
register({thread:870,cut:880},fiber);



// 帝录天锋 · 金毫落墨。卷上直接刻字，不引用网页字体或网络贴图。
function scriptGlyph(b,n,col,w=1.6){
    const glyphs=[
        'M-9 -9 H9 L-3 1 2 -2 8 4 M-8 4 L7 1 M0 -2 V10 L-4 7 M-5 5 L-10 9 M5 5 L10 9',
        'M0 -12 V-8 M-10 -7 H10 M-6 -6 L-4 -3 M6 -6 L4 -3 M-10 1 V-3 H10 V1 M-7 8 V1 H7 V7 L4 6 M0 -2 V11',
        'M-7 -10 H7 V-3 M-6 -7 H7 M-10 -3 H10 M0 -3 V10 L-4 8 M-8 0 L-5 3 M-2 3 L-10 8 M7 0 L3 3 M0 1 Q4 7 10 8',
        'M-9 -7 H8 M-8 -2 H8 M0 -7 Q0 6 -10 10 M0 -2 L5 5 10 9',
        'M-7 -10 L-10 -4 -7 -6 -2 -7 M-9 -1 H-3 M-6 -5 V9 L-2 5 M0 -7 L3 -11 M1 -8 H8 L3 -3 -1 -1 M1 -6 L10 -1 M1 1 H8 M0 4 H9 M-1 7 H10 M5 -2 V11'
    ];
    b.p(glyphs[n],null,col,w);
}
function vermilionSeal(b,x,y,t){
    const v=part(t,.39,.57);
    b.alpha(v,()=>b.at(x,y,-.13,2-v,2-v,()=>{
        b.p('M-19 -19 H18 V19 H-18Z','#b51019',gold,2);
        b.p('M-16 -16 H15 V16 H-16Z',null,'#ffceb1',1.2);
        b.at(0,0,0,1.17,1.17,()=>scriptGlyph(b,1,pearl,2.1));
    }));
}
function decree(b,key,t){
    b.veil('#191125',.82);
    const p=snap(t,.02,.51),metal=b.grad(-8,0,8,0,'#543719','#ffe382',pearl,'#be6920','#613314');
    if(key==='edict'){
        const u=rise(t,.09,.48),f=v=>[46-93*v+7*sin(v*6),-83+172*v];
        b.ribbon(v=>f(v*u),v=>1+10*sin(v*PI),ink);
        b.ribbon(v=>f(v*u),v=>.71+6*sin(v*PI),gold);
        b.ribbon(v=>f(v*u),v=>3.1*sin(v*PI),pearl);
        for(let j=0;j<4;j++)b.ribbon(v=>{
            const [x,y]=f(v*u);return [x+12*sin(v*3+j*.6),y-8];
        },v=>.68*sin(v*PI),'#ffe3aa');
        const [x,y]=f(u);
        b.alpha(1-rise(t,.47,.73),()=>b.at(x+85*rise(t,.46,.78),y-127*rise(t,.46,.82),.79-.17*u,1,1,()=>{
            b.p('M-6 -143 H6 V-32 H-6Z',metal,ink,1.37);
            b.p('M-4 -120 H4 V-59 H-4Z','#123d72',gold,1.23);
            b.p('M-10 -52 H10 L8 -34 -8 -34Z',metal,ink,1.6);
            b.p('M-8 -34 H8 Q14 -6 0 1 Q2 -7 -6 -14 L-8 -9 Q-12 -23 -8 -34Z',b.grad(0,-34,0,0,pearl,gold,ink),gold,1);
            b.p('M-7 -31 L1 -7 M5 -33 Q7 -18 3 -7',null,white,1.25);
            b.star(0,-3,13,pearl);
        }));
        b.sparks(part(t,.24,.96),0,0,gold,24,99,-1.11,3.7,20);
        vermilionSeal(b,31,44,t);
        b.flare(part(t,.5,.92),31,44,'#ff732c',.67,-.19);
    }else{
        b.at(0,0,-.12+.07*t,1,1,()=>{
            b.at(0,0,0,p,1,()=>{
                b.p('M-89 -56 H89 V56 H-89Z',b.grad(0,-56,0,56,'#1e2745','#144978','#12223b','#122d62'),gold,3);
                b.p('M-84 -44 H84 V44 H-84Z',b.grad(-83,0,82,0,'#bd773d','#ffe8ae',pearl,'#ffe1a2','#94522d'),gold,1.7);
                for(let j=-3;j<=3;j++)b.line([j*22,-40,j*22,39],'#9a55476c',.73);
                for(let i=0;i<4;i++)b.alpha(rise(t,.21+i*.056,.38+i*.056),()=>b.at(45-i*30,-14,0,1.1,1.1,()=>scriptGlyph(b,i+1,'#182543',1.87)));
                b.p('M59 8 H-59 M57 13 H-39 M55 18 H-21 M58 23 H-25 M56 28 H16',null,'#583529a6',1.1);
                b.at(-54,23,0,.56,.56,()=>vermilionSeal(b,0,0,t-.14));
            });
            for(const d of [-1,1])b.at(d*90*p,0,0,d,1,()=>{
                b.p('M-7 -67 H7 V67 H-7Z',metal,ink,1.5);
                for(const f of [-1,1])b.at(0,56*f,0,1,f,()=>{
                    b.p('M-10 -6 H10 V4 H4 V15 H-4 V4 H-10Z',metal,'#824519',1);
                    b.star(-4,0,7,pearl);
                });
                b.p('M5 -44 Q23 -64 36 -41 Q8 -51 24 -12 Q8 -13 10 -37Z','#cf2934',gold,1.1);
            });
        });
        b.sparks(part(t,.12,.96),0,36,gold,24,120,-PI/2,4.1,-49);
    }
}
register({edict:935,scroll:1120},decree);

function splitWater(b,key,t){
    const split=key==='waveEdge',p=snap(t,.03,.51);
    b.veil('#031c37',.71);
    if(split){
        for(const d of [-1,1]){
            crestWave(b,d*(18+49*rise(t,.185,.61)),39,-d,.62*p,t,d*.19);
            spray(b,part(t,.2,.88),d*35,30,d*.87-PI/2,ice,19,120,177);
        }
    }
    const angle=split?-1.21:-.51;
    b.at(0,0,angle,1,1,()=>{
        const x=mix(-154,141,rise(t,.04,.54)),fade=1-rise(t,.38,.64);
        b.alpha(fade,()=>b.at(x-89,0,0,1,1,()=>{
            b.p('M-115 0 Q-39 -21 45 -10 L59 -15 96 -1 65 6 36 6 43 12 Q-26 3 -115 12Z',b.grad(0,-12,1,14,'#133255','#00b8b2',pearl,'#00c6a2'),gold,1.34);
            b.p('M-32 -2 Q39 -1 87 -2 L40 3 45 0Z',ink);
            b.p('M-44 -19 L17 -10 -6 1 18 17 -38 12 0 8 -17 -2 0 -9Z',gold,ink,1.21);
            b.star(92,-1,15,pearl);
        }));
        b.arc(0,0,135,26,PI,PI+p*PI,2.7,'#44ffdc');
    });
    swordTrace(b,t,.211,angle,'#00ebc0',1.3);
    b.sparks(part(t,.29,.88),0,0,'#58ffce',23,128,angle,2,49);
}
register({waveEdge:980,edge:760},splitWater);



// 帝皇之戎 · 龙躯沿路径行进，头和颈的朝向由切线决定。双翼以日、月分色。
function dragon(b,t){
    const q=rise(t,.015,.76),head=.32+q*5.24;
    function spine(v){
        const a=head-5.35*v,r=47+v*43;
        return [cos(a)*r+12*sin(v*8+t*4),sin(a)*r*.92];
    }
    const body=b.grad(-72,-28,76,47,'#187cca',ice,'#47dfed',pearl);
    const n=b.light?17:26;
    for(let j=n;j>=1;j--){
        const u=j/n,[x,y]=spine(u),[xx,yy]=spine(u-.017),a=atan2(yy-y,xx-x),r=1.13-u*.92;
        b.at(x,y,a,r,r,()=>{
            b.p('M-14 -9 L-29 -24 -3 -15 8 -19 14 0 1 13 -20 10 -9 2Z',body,'#1d548a',1.5);
            b.p('M-22 -20 L-3 -15 5 -17 -1 -10Z',gold);
            b.p('M-12 9 L-4 1 -12 -10 M-6 -9 L3 0 -4 10',null,white,1.63);
        });
    }
    const [x,y]=spine(0),[xx,yy]=spine(.01),a=atan2(y-yy,x-xx);
    b.at(x,y,a,1,1,()=>{
        for(const d of [-1,1])b.at(0,0,0,1,d,()=>{
            b.p('M-3 8 L-48 34 -32 17 -58 12 -28 6 -36 -5 3 -3Z',b.grad(-31,-8,-8,21,'#31ace7',ice,pearl),'#2c74b8',1.5);
            b.p('M-6 4 L-31 22 -55 24 -36 16 -45 12 -26 12 -5 -1Z',gold,'#855018',1.3);
        });
        b.p('M-26 -10 L-7 -25 13 -14 26 -8 43 -13 54 -4 46 6 17 6 32 15 45 12 48 19 32 27 0 18 -23 22 -10 6Z',
            b.grad(0,-23,0,29,pearl,'#b0f9fe','#55b1e3',white),'#1c3a73',1.7);
        b.p('M10 -6 L34 -2 48 -5 42 5 18 4 35 15 48 13 34 20 18 15Z','#12235a');
        b.p('M28 0 L34 8 37 1 42 7 45 0 M32 16 L36 9 40 15Z',pearl);
        b.p('M-14 -19 L17 -14 5 -4 -12 -8 0 -10Z','#143867',gold,1.44);
        b.p('M0 -10 L12 -12 6 -7Z M40 -8 L48 -8 46 -5Z',gold);
        b.glow(6,-10,19,9,'#ffaf35',.88);
        b.p('M37 1 C36 31 -22 23 -5 51 C8 64 15 39 4 42 M32 12 Q6 42 -33 33',null,pearl,1.54);
    });
    b.flare(part(t,.48,.88),x+42*cos(a),y+42*sin(a),aqua,.83,a);
}
function imperial(b,key,t,opt){
    b.veil('#072453',.82);
    const p=snap(t,.025,.52),dark=key==='moonWings',col=dark?aqua:gold;
    if(key==='ivoryDragon'){
        b.alpha(gate(t,0,.22,.72,.97),()=>dragon(b,t));
        b.sparks(part(t,.17,.93),0,0,ice,28,134);
    }else if(key==='plume'){
        const a=-.75+t*1.48,y=-79+154*t;
        b.at(24*cos(t*6),y,a,.88,.88,()=>{
            b.p('M-39 56 Q-43 -8 42 -76 Q56 -44 34 -16 L43 -20 Q38 -5 6 14 L15 10 Q-3 35 -39 56Z',
                b.grad(-36,42,43,-59,'#1675df','#34dbff',pearl),ice,1.3);
            for(let j=0;j<11;j++){
                const v=j/11,x=-35+v*69,y=48-v*105;
                b.line([x-4,y+6,x-3,y-17,x,y+3,x+21,y-4],ice,1);
            }
            b.p('M-52 77 Q11 7 40 -70 Q10 9 -52 77Z',gold,pearl,1.4);
            b.star(-36,48,13,ice);
        });
        b.sparks(part(t,.085,.97),0,-5,aqua,15,95,0,tau,61);
    }else if(key==='sunLance'){
        const travel=rise(t,.02,.414),impact=part(t,.385,.94),a=opt.angle??-.55;
        b.at(0,0,a,1,1,()=>{
            b.alpha(1-rise(t,.48,.79),()=>b.at(-236+182*travel+14*impact,0,0,1,1,()=>{
                b.p('M-120 -4 H10 V4 H-120Z','#193784',gold,2.2);
                b.p('M-123 -1 H0',null,white,1.2);
                for(const d of [-1,1])b.at(0,0,0,1,d,()=>{
                    b.p('M-52 0 Q-24 9 -40 48 Q-4 31 20 19 L9 10 38 6Z',b.grad(0,0,0,48,'#985126',pearl,gold,'#bf6716'),'#8e511d',1.34);
                    b.p('M-28 39 Q-12 21 6 19 L-6 12 -14 20 -7 20Z','#047baa');
                });
                b.p('M-31 0 L-3 -11 64 0 -3 11Z',gold,pearl,1.3);
                b.p('M-14 0 L0 -8 57 0Z',pearl);
                b.p('M-43 0 L-29 -8 -14 0 -29 8Z',aqua,pearl,1.55);
            }));
            b.sparks(impact,4,0,gold,23,132,0,2.44);
        });
        b.flare(impact,0,0,gold,1.01,a);
        if(impact)b.oval(0,0,73*out(impact),73*out(impact),null,gold,2*(1-impact));
    }else{
        bladeWings(b,t,true,dark);
        b.at(0,13,0,p,p,()=>{
            b.oval(0,0,46,46,b.rad(0,0,46,'#213078','#0d2048',col),pearl,2);
            b.oval(0,0,36,36,col,white,1);
            if(dark){
                b.oval(10,-10,33,33,'#0a1e52');
                b.star(10,-10,22,ice,1.25,t*.7);
            }else{
                b.many(12,(i,a)=>b.at(0,0,a+t*.38,1,1,()=>{
                    b.p('M0 -65 L6 -44 0 -30 -6 -44Z',gold,pearl,1.03);
                }));
                b.star(0,0,32,pearl,1.18);
            }
        });
        b.sparks(part(t,.17,.96),0,43,col,26,141,-PI/2,3.06,-16);
    }
}
register({sunLance:915,ivoryDragon:1280,sunWings:1110,moonWings:1110,plume:935},imperial);


// 把计时相同的环、花瓣、星辉画进主体图层，避免逐个节点创建滤镜和独立动画。
function haloRim(b,t,rx,ry,col,width,peak=.76){
    if(t<=0||t>=1)return;
    b.alpha(peak*gate(t,0,.15,.31,1)*(1-.63*t),()=>{
        b.oval(0,0,rx,ry,null,col+'0c',width*8.1);
        b.oval(0,0,rx,ry,null,col+'15',width*5.3);
        b.oval(0,0,rx,ry,null,col+'2b',width*3.2);
        b.oval(0,0,rx,ry,null,col+'40',width*1.64);
        b.oval(0,0,rx,ry,null,col,width*.74);
    });
}
function petalField(b,key,ms,opt){
    const R=160*opt.ratio,guard=key==='petalWard',pink='#ff94c8',violet='#b98cff';
    const age=ms/2.1,t=part(age,0,guard?760:620),v=out(t);
    b.alpha(gate(t,0,.14,.26,.96),()=>{
        const r=R*((guard?.45:.28)+v*.82);
        b.glow(0,0,r,r,pink,.63,false);
        b.glow(0,0,r*.71,r*.71,guard?pearl:violet,.77);
    });
    if(guard){
        const r=R*(.46+.45*snap(t,0,.34)+.08*t);
        haloRim(b,t,r,r,pink,2.8,1.3);
        const a=-.87+4.16*v;
        b.alpha(gate(t,0,.11,.69,1),()=>{
            b.arc(0,0,r,r,a-1.7,a,2.5,white);
            b.star(r*cos(a-.83),r*sin(a-.83),11,white);
        });
        const n=b.light?4:7;
        for(let i=0;i<n;i++){
            const p=part(age,i*35,760+i*35),a=tau*i/n+(seed(4+i)-.5)*.38+.85*out(p);
            b.alpha(gate(p,0,.1,.43,1),()=>petal(b,cos(a)*R*.88,(sin(a)*.88+.22*p*p)*R,a+.63+2.6*p,.86,i+p*6));
        }
    }else{
        for(const [start,dur,span,col,w] of [[20,520,1,violet,3.8],[130,460,.775,pink,3],[240,400,.525,white,2]]){
            const p=part(age,start,start+dur),r=R*span*(.12+.88*out(p));
            haloRim(b,p,r,r,col,w);
        }
        const q=part(age,0,260);
        b.alpha(gate(q,0,.17,.29,1),()=>b.at(0,0,-.489,1,1,()=>{
            const r=R*1.14*(.18+.82*out(q));
            b.glow(0,0,r,15,white,.87);
            b.line([-r,0,r,0],b.grad(-r,0,r,0,'#ffffff00',white,'#ece4ff','#ffffff00'),2.4);
        }));
        for(let i=0;i<(b.light?3:6);i++){
            const p=part(age,60+i*43,680+i*43+seed(i*13+2)*155),a=i*2.4+seed(9+i)*.3;
            const r=R*(.19+out(p)*(.58+.63*seed(37+i)));
            b.alpha(gate(p,0,.2,.42,1),()=>b.star(cos(a)*r,.78*sin(a)*r,11+seed(i+1)*7,[gold,pearl,pink,violet][i%4],1.23,a+p*2));
        }
    }
    for(let i=0;i<(guard?5:6);i++){
        const p=part(age,65+i*50,772+seed(i+5)*170+i*54),a=i*2.41+seed(i+33);
        const r=R*(.18+out(p)*(.25+seed(i*12+5)*(guard?.52:.83)));
        b.alpha(gate(p,0,.14,.44,1),()=>petal(b,cos(a)*r,sin(a)*r*.69+p*p*R*(guard?.41:.16),a+p*5,.88,p*5+i));
    }
    b.sparks(part(age,0,940),0,0,guard?pink:pearl,12,R,0,tau,26);
}
function blessField(b,ms,opt){
    const R=160*opt.ratio,H=160*opt.heightRatio,W=160*opt.widthRatio;
    const u=part(ms,0,1500),r=R*(.2+1.1*out(part(ms,0,700)));
    haloRim(b,part(ms,0,700),r,r,gold,3.5);
    for(const [delay,duration,col,s] of [[0,900,'#ffd970',1],[200,1100,'#ff9e38',.86]]){
        const t=part(ms,delay,delay+duration),v=out(t);
        haloRim(b,t,R*s*(.315+.90*v),R*s*(.1+.28*v),col,3);
    }
    b.alpha(gate(u,0,.16,.27,1),()=>{
        const half=max(23,W*.18),base=H*.5,top=base-H*2.12*snap(u,0,.32);
        b.glow(0,(base+top)*.5,half*2.98,(base-top)*.7,'#ffc34b',.78);
        const beam=b.grad(0,base,0,top,'#fff8c800','#fff4aca4','#ffce5c98','#ff78323d','#ff502800');
        const foot=base-H*.053,span=base-top;
        b.glow(0,foot,half*2.7,17,'#ffd477',.88);
        b.glow(0,foot,half*1.24,6,pearl,.93);
        b.alpha(.68,()=>b.oval(0,foot,half*1.17,6,null,'#fff5b3',1.42));
        for(let i=-4;i<=4;i++){
            const x=i*half*.23,w=half*(i===0?.36:.13+.13*seed(i+7));
            const edge=x*1.46+sin(ms*.004+i)*3.3;
            b.alpha((1-abs(i)*.15)*(.72+.27*cos(ms*.006+2*i)),()=>{
                b.line([x-w,base,edge-w*1.37,top,edge+w*1.37,top,x+w,base],null,0,beam);
            });
        }
        for(const d of [-1,1])b.alpha(.56,()=>b.line([half*d,foot,half*1.17*d,base-span*.82],beam,1.32));
    });
    const colors=[gold,'#fff3b0','#ffb347',white];
    for(let i=0;i<(b.light?10:22);i++){
        const delay=seed(i+1)*380,t=part(ms,delay,delay+1000+500*seed(i+15));
        const p=out(t),x=W*(seed(i+28)-.5)*1.6,y=H*(.3-p*(1.01+seed(i+4)*.91));
        b.alpha(gate(t,0,.21,.44,1),()=>b.star(x,y,5+6*seed(i+11),colors[i%4],1.23,t*(seed(i+3)-.5)*6));
    }
    b.sparks(part(ms,0,1400),0,11,'#ffdb76',14,R*1.13,0,tau,-33);
}


// 雷伊的八道外圈落雷、双冲击环和飞屑共用中央雷翼的画布。按时间采样，保留逐道延迟。
function stormHalo(b,ms,opt){
    const R=160*opt.ratio, count=b.light?4:8;
    const flash=part(ms,0,930);
    b.alpha(gate(flash,0,.13,.22,1),()=>{
        const r=R*(.32+1.48*out(flash));
        b.glow(0,0,r,r,'#247ce4',.72,false);
        b.glow(0,0,r*.88,r*.88,'#9dddff',.5);
    });
    for(let i=0;i<count;i++){
        const t=part(ms,42*i,450+42*i);
        if(!t||t>=1)continue;
        const a=i*tau/count+.46*(seed(i*5+8)-.5);
        const x=cos(a)*R*1.5,y=(sin(a)*1.46-1.15)*R,len=hypot(x,y)||1;
        const pts=[0,0];
        for(let j=1;j<6;j++){
            const f=j/6,k=(2*seed(i*17+j)-1)*23*sin(f*PI);
            pts.push(x*f-y/len*k,y*f+x/len*k);
        }
        pts.push(x,y);
        b.alpha(gate(t,0,.085,.26,1)*(.89+.11*cos(t*30)),()=>{
            // 远端渐细，避免外圈与画布边缘硬切。冰白电芯在淡蓝辉光之上。
            const fade=min(1,R*1.74/max(abs(x),abs(y),1));
            const line=(color,w)=>{
                const g=b.c.createLinearGradient(0,0,x*fade,y*fade);
                g.addColorStop(0,color);g.addColorStop(.65,color);g.addColorStop(1,color.slice(0,7)+'00');
                b.line(pts,g,w);
            };
            line('#358aff36',27);line('#7bcaff75',16);line('#c5e7ffef',8);line('#fbffff',2.8);
        });
    }
    for(const [start,duration,radius,color,width] of [[60,960,1.6,'#9fdcff',4.4],[195,720,1.1,white,2.8]]){
        const t=part(ms,start,start+duration);
        if(!t||t>=1)continue;
        const r=R*radius*(.12+.88*out(t));
        b.alpha(gate(t,0,.12,.14,1)*(.94-.68*t),()=>{
            b.oval(0,0,r,r,null,color+'19',width*6);
            b.oval(0,0,r,r,null,color+'53',width*2.6);
            b.oval(0,0,r,r,null,color,width);
        });
    }
    b.sparks(part(ms,0,1360),0,0,'#a4dfff',16,min(232,R*1.31));
    b.sparks(part(ms,0,1270),0,0,'#fff0ad',8,R*.87,1.54,6.28,-9);
}


// 拥辰拳的外圈与原本的花瓣、拳风和落点合在同一画布里。半径基于牌高，牌心基于短边。
function flowerHalo(b,key,ms,opt){
    const pink='#ffa4d6',blue='#b7eaff',strike=key==='petalStrike',R=160*opt.ratio;
    function ring(radius,col,t,width){
        if(!t||t>=1)return;
        const r=radius*(.15+.85*out(t));
        b.alpha(gate(t,0,.13,.19,1)*(.69-.5*t),()=>{
            b.oval(0,0,r,r,null,col+'20',width*5);
            b.oval(0,0,r,r,null,col+'48',width*2.5);
            b.oval(0,0,r,r,null,col,width);
        });
    }
    if(strike){
        const t=part(ms,0,1310);
        b.alpha(gate(t,0,.15,.17,.86),()=>{
            const r=R*(.28+1.39*out(t));
            b.glow(0,0,r,r,pink,.69,false);b.glow(0,0,r*.76,r*.76,blue,.66);
        });
        ring(1.05*R,blue,part(ms,0,1100),3.2);
        ring(.78*R,pink,part(ms,230,1220),2.3);
    }else{
        const t=part(ms,0,1180),u=out(t);
        b.alpha(gate(t,0,.14,.23,.95)*(.6-.52*t),()=>{
            const r=R*(.4+.56*u);
            b.glow(0,0,r*.74,r*.74,pink,.69);
            b.oval(0,0,r,r,null,pink+'32',11);
            b.oval(0,0,r,r,null,pink,2.4);
            for(let i=0;i<4;i++){
                const a=i*1.57+u*5;
                b.arc(0,0,r*.78,r*.78,a,a+2.32,16,i%2?'#ffd0e876':'#ff80c378');
                b.arc(0,0,r,r,a,a+1.24,2.4,i%2?pearl:blue);
            }
        });
        if(key==='fistWind')for(let i=0;i<2;i++){
            const q=part(ms,i*105,735+i*105),s=out(q);
            if(!q||q>=1)continue;
            const col=i?pink:blue,r=R*(i?.85:.99)*(.65+.46*s);
            const ang=(opt.angle??-.35)+i*.122-.105+.246*s;
            b.alpha(gate(q,0,.17,.36,1)*.86,()=>b.at(0,0,ang,1,i?-1:1,()=>{
                const fn=u=>[r*(2*u-1),-15*4*u*(1-u)],profile=u=>sin(PI*u);
                b.ribbon(fn,u=>profile(u)*16,col+'33');
                b.ribbon(fn,u=>profile(u)*8.7,b.grad(0,-27,0,-3,white,col,col+'00'));
                b.ribbon(u=>{const [x,y]=fn(u);return [x,y-8.5*profile(u)]},u=>.97*profile(u),pearl);
            }));
        }
    }
    // 每一枚花瓣的翻面、初始速度都由序号决定。拖回同一帧时形状和方向不变。
    for(let i=0;i<(b.light?4:7);i++){
        const t=part(ms,70+i*65,1250+seed(i+3)*280+i*57);
        if(!t||t>=1)continue;
        const a=tau*seed(i+(strike?19:81)),r=R*(.16+(.48+.5*seed(73+i))*out(t));
        b.alpha(gate(t,0,.15,.29,1),()=>petal(b,cos(a)*r,sin(a)*r*.78+28*t*t,a+t*4,.86,t*6+i));
    }
    b.sparks(part(ms,0,1510),0,0,strike?blue:pink,13,R*.99);
}



// 雷伊 · 金白装甲与背后的六片雷翼。判定未中时，电流在外侧分叉，不打穿中心。
function rayArt(b,key,t){
    const wing=key==='daybreak',miss=key==='rayMiss',orb=key==='charge',flash=key==='rayFlash';
    const p=snap(t,.013,.43),col=miss?'#75c7ff':'#ffe452',hit=part(t,.25,.86);
    if(orb){
        b.at(0,65-31*p,-.37,.59*p,.59*p,()=>{
            b.glow(0,0,72,60,'#ffbc15',.62);
            b.oval(0,0,32,32,b.rad(-7,-9,46,'#fffa91','#eb980f','#71300a'),pearl,1.5);
            b.many(6,(i,a)=>b.at(0,0,a+t*3.4,1,1,()=>{
                b.p('M0 -67 L7 -43 -5 -38 1 -21 -16 -44 -4 -49Z',col,pearl,1.2);
            }));
            b.p('M1 -28 L-19 3 -5 3 -10 26 19 -9 5 -6 17 -28Z',pearl,'#8e430e',1.6);
        });
        return;
    }
    if(flash){
        b.at(0,0,.87,1,1,()=>{
            for(let i=0;i<3;i++)lightning(b,part(t,.01+i*.081,.62+i*.13),-124,(i-1)*13,122,-8+i*6,i===1?col:aqua,1.58,i+32,false);
        });
        swordTrace(b,t,.072,.87,ice,1.04);
        b.sparks(part(t,.19,.93),0,0,gold,17,127,.87,1.48);
        return;
    }
    b.veil('#091836',.72);
    if(wing){
        for(const d of [-1,1])b.at(0,1,0,d*p,p,()=>{
            for(let i=0;i<3;i++)b.at(17,13,.68*i-.32+(1-p)*.55,1-i*.093,1-i*.093,()=>{
                b.p('M-6 7 L13 -38 25 -33 28 -55 96 -88 66 -45 78 -49 43 -16 43 -23 19 7Z',
                    b.grad(15,-42,46,-5,'#2a3664','#faf6e3','#bd810b','#ffe682'),ink,2.24);
                b.p('M2 1 L19 -30 25 -21 35 -49 83 -77 53 -42 43 -43 31 -19 36 -18 14 -2Z','#fff6a2','#d79311',.98);
                b.p('M0 3 L17 -14 27 -10 43 -36 64 -43 36 -15 41 -17 18 1Z','#1c2747');
                b.p('M16 -23 L24 -40 28 -32 43 -55 55 -59 30 -27 26 -34Z',white);
            });
        });
        b.p('M0 -72 L-16 -23 -40 -36 -16 14 1 37 16 10 40 -36 16 -23Z',ink,gold,1.3);
    }
    const off=miss?48:0;
    const power=wing?1:miss?.78:.88;
    b.at(0,0,.21,1,1,()=>{
        for(let i=0;i<3;i++){
            const a=part(t,.065*i,.66+i*.11);
            lightning(b,a,(i-1)*34,-134,(i%2?1:-1)*off,45,col,power*(i===1?3.6:1.8),i+14);
        }
    });
    if(!miss){
        b.at(0,0,-.07,.92*p,1.05*p,()=>{
            b.p('M16 -102 L-38 5 -7 -3 -32 87 39 -25 11 -17 38 -102Z',
                b.grad(-31,0,35,8,'#a56909','#ffdd45',white,'#ffbd0c'),pearl,1.78);
            b.p('M24 -92 L-27 -4 2 -15 -21 62 27 -17 3 -10Z',pearl);
        });
        b.flare(hit,0,18,'#ffc711',.91,-.16);
    }else{
        b.arc(0,0,51,59,-PI+t,-.3,2.5,ice,-.11);
        b.arc(0,0,51,59,.03,3.1+t,2.5,ice,-.11);
    }
    b.sparks(hit,off,25,col,wing?30:15,119,-PI/2,3.58,66);
}
register({daybreak:1120,rayHit:870,rayMiss:790,charge:610,rayFlash:740},rayArt);

function flowerStar(b,key,t,opt){
    const guard=key==='petalWard',burst=key==='petalNova',strike=key==='petalStrike',wind=key==='fistWind';
    const p=snap(t,.04,.49),pink='#ff90c7',vio='#ae77ff';
    if(strike&&t<.19)return;
    const q=part(t,strike?.19:0,1);
    b.veil('#2d1035',.61);
    if(wind||key==='petalSpin'){
        b.many(5,(i,a)=>{
            const angle=a+t*4.77,r=(69+6*sin(i*23))*p;
            b.arc(0,0,r,r*.82,angle-1.85,angle,.75+1.33*p,i%2?ice:pink);
            petal(b,r*cos(angle),r*.82*sin(angle),angle,1.44,t*6+i);
        });
        if(wind)b.at(0,0,opt.angle??-.31,1,1,()=>{
            const v=rise(t,.03,.401),x=-53+139*v;
            b.alpha(gate(t,.04,.14,.33,.57),()=>{
                b.p('M-95 -4 Q-28 -30 79 0 Q13 7 -96 10Z',b.grad(-83,0,74,0,'#8febff00',aqua,white));
                b.glow(x,0,58,48,aqua,.81);
                b.arc(x,0,14,36,-1.7,1.74,4.28,ice);
                b.star(x,0,27,white,1.41);
            });
        });
    }else if(guard){
        b.at(0,0,.28*t,p,p,()=>{
            b.many(5,(i,a)=>b.at(0,0,a,1,1,()=>{
                b.p('M0 0 C-8 -22 -65 -54 -25 -89 Q-12 -97 0 -77 Q10 -97 26 -88 C60 -60 12 -21 0 0Z',
                    b.grad(0,3,0,-95,'#301652a0','#fb77b89b','#ffbce8de',pearl),pink,2.2);
                b.p('M0 -7 Q-9 -40 -30 -66 M0 -7 Q10 -41 27 -68 M0 -19 V-72',null,'#fff3ffc2',1.14);
                b.star(0,-77,7,pearl,1.38);
            }));
            b.p('M0 -43 L32 0 0 42 -32 0Z',b.grad(0,-39,0,44,ice,'#67abff','#6b299f'),white,1.73);
            b.p('M0 -32 L20 0 0 31 -20 0Z','#28245f',pink,1.65);
            b.star(0,0,17,pearl,1.59);
        });
    }else{
        const r=snap(q,.025,.47);
        if(burst){
            b.many(5,(i,a)=>b.at(0,0,a+t*.57,1,r,()=>{
                b.p('M0 -108 L8 -46 34 -29 11 -17 0 0 -12 -17 -34 -29 -8 -46Z',b.grad(0,-110,0,-10,pearl,pink,vio),ice,1.7);
                b.p('M0 -90 V-29 L6 -39Z',pearl);
            }));
            b.oval(0,0,22*r,22*r,indigo,pink,2);b.star(0,0,23,white,1.54);
        }else{
            // 拳落地后裂纹从中心追上冲击波，向下的石屑最后落定。
            b.many(7,(i,a)=>b.at(0,0,a,1,1,()=>{
                const d=68+seed(i+1)*53;
                crack(b,[0,0,12,-31,-2,-44,8,-60,-2,-d],r,pink,.8);
            }));
            rubble(b,part(q,.09,.96),0,20,'#d9bcfd',16);
        }
        for(let i=0;i<3;i++)b.arc(0,0,103*r,46*r,i*2.1+t*4,i*2.1+t*4+1.83,2.2,ice,-.26);
        b.flare(part(q,.055,.66),0,0,burst?vio:pink,1.1,-.61);
        b.sparks(part(q,.02,.84),0,0,pink,24,136);
    }
    blossomWind(b,q,false,guard?'return':'scatter',guard?14:21);
}
register({fistWind:1060,petalSpin:990,petalStrike:1170,petalWard:1310,petalNova:1380},flowerStar);



// 天循道 · 宁论的五项依次为体力、上限、摸牌、伤害、出杀次数。图标只示意五项，不推断本次选择。
const netherInk='#170e29',soul='#bdff4b',marrow='#adffdd';
const decreeMarks=[
    'M0 8 Q-15 -2 -7 -7 Q-3 -10 0 -5 Q5 -11 8 -6 Q12 -2 0 8Z',
    'M-8 0 L0 -8 8 0 0 8Z M0 -4 V4 M-4 0 H4',
    'M-4 -5 H6 V8 H-4Z M-8 4 V-8 H2',
    'M-7 8 L-2 2 M-6 -1 L2 6 M-3 1 L4 -8 8 -8 7 -3 1 3Z',
    'M-7 7 L0 -7 7 7 M-7 -6 L0 7 7 -6'
];
function soulStone(b,t){
    b.p('M0 -45 L7 -11 36 0 8 8 0 43 -8 10 -38 0 -9 -9Z','#dc0947','#680e39',1.9);
    b.p('M0 -40 L1 -5 32 0 -2 1 -34 0 -7 -4Z','#ff7888');
    b.oval(0,0,11,14,b.rad(-4,-4,15,'#f1ff6b','#7dc709','#2a4b01'),gold,1.6);
    b.oval(0,0,2,9,'#24310d');
    b.glow(-1,-1,23,26,soul,.36+.14*sin(t*18));b.star(-4,-6,5,white,1.5,.28);
}
function boneMask(b,t,p){
    for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
        // 角根生长出三层骨节，眼窝内保留魂火。
        b.p('M20 -17 Q72 -14 75 -86 Q61 -47 11 -50Z',b.grad(14,-23,74,-70,'#476472','#d2e7d0','#657b76',pearl),netherInk,3.3);
        b.p('M31 -25 Q60 -34 69 -67 Q56 -46 18 -43Z','#93abac');
        b.p('M33 -29 Q38 -34 36 -45 M44 -32 Q49 -38 47 -47 M55 -41 L56 -50',null,netherInk,1.6);
        for(let i=0;i<3;i++)b.at(0,41+16*i,.04*i,1-i*.14,p,()=>{
            b.p('M8 8 C26 -1 58 -6 67 -37 Q69 -6 42 4 L26 11 5 26Z',
                b.grad(10,6,57,-2,'#233940',marrow,'#557b7b',pearl),netherInk,2.2);
        });
    });
    b.p('M0 -62 Q49 -57 46 -19 L39 0 48 12 36 27 25 27 18 50 0 56 -18 50 -25 27 -36 27 -48 12 -39 0 -46 -19 Q-49 -57 0 -62Z',
        b.grad(-43,-12,41,29,'#405963',pearl,'#b1c3b6','#4a6366'),netherInk,3);
    for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
        b.p('M4 5 Q6 -2 37 -15 Q39 22 10 14Z M23 24 L42 13 33 23Z M1 10 L9 26 2 23Z',netherInk);
        b.p('M11 4 L32 -6 Q31 14 11 4Z',soul);
        b.p('M12 -29 Q33 -43 43 -18 L32 -34 17 -32Z',pearl);
        b.glow(23,4,31,17,soul,.84);b.star(24,3,10,ice,1.6,.16);
        b.p('M17 31 L23 22 19 52 13 37Z',pearl,netherInk,1.2);
        b.p('M2 33 L14 30 M4 34 L5 46 M10 32 L10 43',null,netherInk,2);
    });
    b.at(0,-29,0,.51,.5,()=>soulStone(b,t));
}
function netherDecree(b,key,t){
    const bone=key==='soulBone',book=key==='soulRise',col=bone?marrow:book?soul:'#bb84ff';
    const p=snap(t,.014,.54),q=rise(t,.58,.93);
    b.veil(netherInk,.96);
    for(let i=0;i<(b.light?6:11);i++){
        const x=(seed(i+9)-.5)*168,u=(t+seed(i+.81))%1,y=90-195*u;
        b.alpha(sin(u*PI)*.74,()=>{
            b.ribbon(v=>[x+14*sin(y*.036+v*3+i),y+59*v],v=>sin(v*PI)*(2+3*seed(i+24)),b.grad(0,y,0,y+58,col,col+'00'),13);
            b.glow(x+9,y,18,30,col,.34);
        });
    }
    if(bone){
        for(let i=0;i<3;i++)b.arc(0,84,90*p,23*p,2.1*i-5*t,2.1*i+1.98-5*t,2,marrow);
        b.at(0,76-85*p-15*q,0,p,p,()=>boneMask(b,t,p));
    }else if(book){
        b.at(0,84-76*p-42*q,-.35+.29*p,.85*p,.85*p,()=>{
            b.p('M-49 -67 L36 -67 49 -58 V70 H-41 L-49 61Z','#12274d',netherInk,3);
            for(let i=3;i>=1;i--){
                const y=6*i,open=p*(1-q);
                b.line([-39,-50, -27-17*open*i,-51-y-11*open*i,16,-68-y*open,42,-53],gold,1,pearl);
            }
            b.p('M-50 -58 H38 V70 H-50Z',b.grad(-39,-51,16,73,'#233976','#225886','#53aebb'),pearl,2);
            b.p('M-46 -52 H33 V65 H-46Z M-28 -52 L-46 -34 M18 65 L33 48',null,gold,1.4);
            b.p('M38 -58 L49 -65 V61 L38 70Z','#15234d',gold,1.5);
            b.at(-6,4,.03,1.2,1.24,()=>{
                b.oval(0,0,27,27,netherInk,gold,1.6);
                b.many(12,(i,a)=>b.at(0,0,a,1,1,()=>b.p('M-5 -33 H5 L3 -23 -2 -22Z',b.grad(0,-33,0,-21,pearl,'#a9794b'),ink,1.2)));
                soulStone(b,t);
            });
        });
    }else{
        b.many(5,(i,a)=>{
            a+=2.4*(1-p)-PI/2+.24*t;
            const r=122-43*p-62*q,x=cos(a)*r,y=sin(a)*r;
            b.arc(0,0,r,r,a+.245,a+1.02,1.6,col);
            b.at(x,y,0,p,p,()=>{
                b.p('M0 -22 L20 0 0 22 -20 0Z',netherInk,col,1.93);
                b.p(decreeMarks[i],null,pearl,2.14);
                b.glow(0,0,24,26,col,.25);
            });
        });
        b.at(0,-74+69*p,.15*(1-p),p,p,()=>{
            b.p('M0 -82 L9 -67 5 -34 24 -41 46 -23 18 -24 14 53 0 94 -14 53 -18 -24 -46 -23 -24 -41 -5 -34 -9 -67Z',netherInk,'#ff4573',2);
            b.p('M0 -67 L5 -60 0 -38 -5 -60Z M0 -14 L13 -6 10 54 0 85 -10 54 -13 -6Z',b.grad(-12,0,10,0,'#7a102a','#ff301e','#7a102a'));
            b.p('M0 -10 L4 18 0 67 -4 18Z',soul);
            b.at(0,-21,0,.85,.82,()=>soulStone(b,t));
        });
    }
    b.flare(part(t,.25,.65),0,bone?13:book?-4:-22,col,.45,-.17);
    b.sparks(part(t,.29,1),0,28,col,22,136,-PI/2,2.43,-17);
}
register({verdict:1400,soulRise:1320,soulBone:1590},netherDecree);

// 保留原有舞台的位移、震动和跨座位连线。附加绘制跟随同一定位框，复用原始玩家做并发限制。
export function accent(box,pl,theme,opt,from,centers,config,mount=play){
    let key,angle;
    switch(theme){
        case 'holybeam': key='grace';break;
        case 'thunder': key='daybreak';break;
        case 'bolt': key=opt?.hit===false?'rayMiss':'rayHit';break;
        case 'spark': key='charge';break;
        case 'flash': key='rayFlash';break;
        case 'sigil': key='verdict';break;
        case 'netherBuff': key='soulRise';break;
        case 'bone': key='soulBone';break;
        case 'sakuraGuard': key='petalWard';break;
        case 'sakuraBurst': key='petalNova';break;
        case 'sakuraPunch': {
            key=pl===from?(opt?.respond?'petalSpin':'fistWind'):'petalStrike';
            if(key==='fistWind'){
                const start=centers.get(pl),dest=[...centers.values()].find(pos=>pos!==start);
                if(dest)angle=atan2(dest.y-start.y,dest.x-start.x);
            }
            break;
        }
        default:return;
    }
    const {W,H}=centers.get(pl);
    const side=min(W,H);
    if((theme==='sakuraGuard'||theme==='sakuraBurst')&&box!==pl){
        const ratio=min(1.68,max(W,H)/side),extent=ratio*1.53;
        return mount(box,key,{owner:pl,config,side:side*extent,light:centers.size>2,ratio,extent,stageMs:2450});
    }
    if(theme==='thunder'&&box!==pl){
        const ratio=min(1.68,max(W,H)/side),extent=ratio*1.84;
        return mount(box,key,{owner:pl,config,side:side*extent,light:centers.size>2,ratio,extent,stageMs:1420});
    }
    if(theme==='sakuraPunch'&&box!==pl){
        const ratio=min(1.68,max(W,H)/side),extent=ratio*1.42;
        return mount(box,key,{owner:pl,config,angle,side:side*extent,light:centers.size>2,
            ratio,extent,stageMs:1880});
    }
    return mount(box,key,{owner:pl,config,angle,side,light:centers.size>2});
}



// 卫岳 · 蓝角和金白护具取自立绘。潇湘的水线从脚下卷过，留出上半张牌。
function riverCrest(b,x,y,flip,t,scale=1){
    b.at(x,y,-.1*flip,scale*flip,scale,()=>{
        b.p('M-81 34 C-29 33 -42 -12 -13 -36 Q11 -58 33 -39 C59 -15 24 10 13 -7 Q4 -19 18 -25 Q4 -27 1 -13 C-4 14 32 26 64 23 Q19 43 -14 24 Q-34 47 -81 34Z',
            b.grad(-14,30,18,-44,'#052674','#1264ca','#09c7fc',ice),'#affffe',1.5);
        b.p('M-57 33 Q-29 27 -24 -8 Q-20 -30 1 -35 Q-19 -19 -10 5 Q-3 30 36 30 Q6 36 -15 19 L-13 13 Q-35 34 -57 33Z','#63fdff');
        b.p('M-30 -15 Q-22 -38 -17 -37 L-17 -32 Q-9 -46 1 -45 L-3 -41 Q14 -56 31 -43 L23 -43 Q34 -43 40 -31 Q18 -43 1 -34 Q-14 -27 -20 -4 L-20 -14 -29 0Z',white);
        b.p('M-64 36 Q-23 19 -18 -6 M-4 -3 Q5 22 36 25 M8 -10 C20 16 49 -9 29 -28',null,ice,1.52);
        b.arc(21,-20,14,14,-2,-.6+4*t,2.5,pearl);
        b.star(32,-35,7+2*sin(t*10),pearl,1.66,.33);
    });
}
function xiaoWater(b,key,t){
    const guard=key==='tideGuard',draw=key==='mistDraw';
    const p=snap(t,.02,.48),settle=rise(t,.51,.91);
    b.veil('#061e41',.65);
    b.at(0,41-21*p,0,p,p,()=>{
        for(let j=0;j<3;j++){
            const a=t*6+j*2.094;
            b.arc(0,10,93,34,a-2.66,a,1.8,j===0?gold:ice,-.3);
        }
        if(guard){
            const g=b.grad(-37,-59,36,29,'#a65c12',pearl,gold,'#b46719',gold);
            b.at(0,17-29*p,0,.82,.82,()=>{
                for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
                    b.p('M2 -21 Q58 -28 45 -91 Q73 -68 62 -17 L76 -30 59 4 L25 24Z',
                        b.grad(22,-8,56,-80,'#085fc0','#091b57','#2a6ccd','#6cc2f8'),ink,2.5);
                    b.p('M29 -18 Q64 -32 52 -72 Q69 -33 45 -17Z M44 -43 L59 -32 63 -40 47 -51Z',g);
                    b.p('M62 -10 L98 -36 Q87 21 20 46 L40 14Z',g,ink,1.9);
                    b.p('M28 37 Q66 20 88 -20 L47 10Z','#173577');
                });
                b.p('M0 -52 Q26 -28 64 -27 Q59 40 0 86 Q-59 40 -64 -27 Q-26 -28 0 -52Z',g,'#06173e',2.4);
                b.p('M0 -41 Q22 -21 54 -19 Q46 36 0 75 Q-46 36 -54 -19 Q-22 -21 0 -41Z',b.grad(0,-36,0,67,'#123d89','#0987c1','#071747'),ink,2);
                b.p('M0 -41 V75 Q46 36 54 -19 Q22 -21 0 -41Z','#122664');
                b.p('M-44 -7 L0 16 44 -7 0 58Z',b.grad(-36,-10,0,51,pearl,'#138ef4',aqua));
                b.p('M0 -36 L19 2 0 38 -19 2Z',g,ink,2);
                b.p('M0 -21 L9 1 0 24 -9 1Z','#fff6c4');
                b.star(0,1,11+sin(t*9)*4,white,1.92);
            });
        }else if(draw){
            b.at(-21,-32-50*settle,-.18+.12*settle,.86*p,.86*p,()=>{
                b.p('M-31 -47 H31 V47 H-31Z',b.grad(-31,0,31,16,'#6cddf4',pearl,'#fff1cc'),gold,2.3);
                b.p('M-27 -43 H27 V43 H-27Z',null,'#30739c',1.5);
                b.p('M-26 31 Q-20 28 -7 33 Q14 39 26 11 V42 H-26Z','#008cdc');
                b.p('M-26 27 Q-1 33 10 26 T26 4',null,aqua,2.4);
                b.at(0,-2,0,.83,.83,()=>{
                    b.p('M0 -39 C-5 -20 -26 -6 -22 9 C-18 35 20 32 22 9 C25 -9 6 -23 0 -39Z',
                        b.grad(-16,16,8,-30,'#1463df','#173d9c','#4de1ff',ice),ink,1.84);
                    b.arc(0,6,17,16,.34,2.71,3.3,aqua);b.star(-10,2,9,pearl);
                });
            });
        }else{
            b.at(-43+71*p,-18,-.65,1,1,()=>{
                b.p('M-145 18 Q-4 8 32 -10 L30 -17 100 -32 59 -11 70 -13 C14 21 -37 19 -145 18Z',b.grad(-3,-29,8,21,pearl,gold,'#ffa213',pearl),gold,1.12);
                b.p('M-93 16 Q5 8 94 -29 Q23 10 -93 16Z',pearl);
                b.star(78,-22,17,pearl,1.5);
            });
        }
    });
    const sliding=!guard&&!draw;
    riverCrest(b,sliding?-75+144*rise(t,.01,.68):draw?32:0,guard?69:48,1,t,p*(sliding?1.05:.79));
    if(!draw)riverCrest(b,-45,62,-1,t,p*.42);
    if(sliding)swordTrace(b,t,.156,-.63,'#ffd377',.93);
    spray(b,part(t,.13,.96),41,29,-1.07,aqua,21,131,147);
    b.sparks(part(t,.19,.95),0,51,gold,17,108,-1.13,3,-37);
    if(guard)b.flare(part(t,.3,.71),0,8,aqua,.47,-.1);
}
register({tideGuard:890,mistDraw:860,surge:848},xiaoWater);



// 无极圣武 · 三枚分配晶石、机铠拳、翼盾与威怯的四角锁。护甲和拳套共用同一副分层装甲。
function regalia(b,key,t){
    const guard=key==='aegis',strike=key==='strike',lock=key==='awe',duel=key==='duel';
    const p=snap(t,.016,.48),hit=part(t,.246,.98),spark=guard||lock?aqua:'#ffb94e';
    b.veil('#0e1642',.94);
    const alloy=b.grad(0,-32,21,30,'#6276ad',pearl,'#90b5ef','#2f386b',white);
    const trim=b.grad(-4,-22,9,21,'#bc6913',gold,pearl,'#ffbc50','#bb671e');
    function gem(x,y,r,lit=true){
        b.at(x,y,0,r,r,()=>{
            b.p('M0 -26 L18 -1 0 27 -18 0Z',trim,ink,2);
            b.p('M0 -20 L13 -1 0 21 -13 0Z',b.rad(-3,-7,22,pearl,lit?aqua:gold,lit?'#12417c':'#bb5212'),ink,1.7);
            b.p('M-1 -16 L-2 9 -10 0Z M2 -13 L9 -1 3 -4Z',ice);
            b.glow(0,0,25,32,lit?aqua:gold,.41);
        });
    }
    function fin(i){
        b.p('M-5 8 L6 -32 73 -88 58 -42 25 -4 8 12Z',trim,ink,2.83);
        b.p('M0 2 L13 -31 66 -79 43 -31 33 -30 29 -18Z',alloy,ink,1.38);
        b.p('M5 -3 L17 -27 58 -68 29 -30 28 -23Z',white);
        b.p('M18 -9 L31 -26 38 -25 55 -45 38 -21 31 -22Z',i?aqua:gold);
    }
    if(guard||(!duel&&!strike&&!lock)){
        for(const d of [-1,1])b.at(0,guard?3:28,0,d,p,()=>{
            for(let i=2;i>=0;i--){
                const growth=snap(t,.03+i*.041,.45+i*.056);
                b.at(4,6,.5*i+(guard?.17:-.45)-.35*(1-p),growth*(1-i*.06),growth*(1-i*.06),()=>fin(i));
            }
            if(guard){
                b.p('M-1 -50 L17 -37 46 -30 51 0 31 53 -1 87Z',trim,ink,2.6);
                b.p('M0 -40 L39 -24 43 0 26 44 0 73Z',alloy,ink,1.9);
                b.p('M4 -36 L32 -18 35 2 6 55 23 -2Z','#142467');
                b.p('M37 -23 L45 0 24 47',null,ice,1.8);
            }else{
                b.p('M0 38 L-3 11 76 -17 39 11 22 12Z',trim,ink,2);
                b.p('M4 27 L4 15 53 -5 29 8Z',white);
            }
        });
        if(guard)gem(0,4,1.5*p);
        else for(let j=-1;j<=1;j++){
            const v=snap(t,.05+abs(j)*.1,.48);
            gem(j*(34+47*(1-v)),19*abs(j)-7-51*(1-v),v*(j?.65:.97),j!==0);
        }
        b.arc(0,18,107*p,28*p,4*t,4*t+4.4,1.85,guard?aqua:gold,-.18);
        b.flare(part(t,.29,.74),0,9,spark,.53,-.33);
    }else if(strike){
        const v=rise(t,.025,.336);
        const x=-136+151*v-21*rise(t,.55,.93);
        b.at(0,0,-.46,1,1,()=>{
            for(let i=-2;i<=2;i++)b.line([x-119,i*13,x+5,i*8-3],b.grad(x-105,0,x,0,'#ffc76000',gold),i%2?1.61:3.9);
            b.at(x,0,-.08,p,p,()=>{
                b.p('M-116 -26 L-73 -30 -51 -40 -24 -20 -23 36 -79 38 -119 18Z',alloy,ink,3);
                b.p('M-106 -17 L-61 -26 -47 -14 -80 16 -103 7Z',ink,gold,1.4);
                b.p('M-51 -32 L-65 12 -50 44 -3 31 2 -28Z',trim,ink,2.73);
                b.p('M-40 -31 L-47 10 -38 33 19 26 21 -31Z',alloy,ink,2.14);
                for(let i=0;i<4;i++)b.at(16-abs(1-i)*2,i*17-29,.07,1,1,()=>{
                    b.p('M-12 -9 L13 -9 20 -5 18 7 5 9 -14 6Z',b.grad(-4,-9,3,8,'#934208','#ff9d0f',pearl,'#ec8607'),ink,1.84);
                    b.p('M9 -7 L14 -4 11 4 5 6Z',white);
                });
                b.p('M-30 -20 L-11 -44 10 -42 14 -27 -8 -24 -14 -8Z',trim,ink,2.2);
                gem(-35,2,.62);
            });
            b.glow(x+32,-1,43,49,'#ff9a0e',.8);
            b.flare(part(t,.259,.69),x+32,0,gold,.81,1.48);
        });
        rubble(b,hit,45,-13,'#b0dcff',13);
    }else{
        b.many(4,(i,a)=>b.at(0,0,a+PI*.25+(1-p)*.51,1,1,()=>{
            b.at(0,-92+25*p,0,.86*p,.86*p,()=>{
                b.p('M0 14 L-48 -33 -20 -24 0 -13 20 -24 48 -33Z',trim,ink,2.71);
                b.p('M0 5 L-23 -20 0 -5 23 -20Z',white);
                b.oval(0,-16,4,4,aqua,ink,1);
            });
            if(lock)b.line([0,-59,0,-39],'#8feaff',1.7);
        }));
        if(lock){
            b.at(0,0,0,p,p,()=>{
                b.p('M-54 0 Q0 -44 54 0 Q0 44 -54 0Z',ink,aqua,2.12);
                gem(0,0,.81);
                const z=rise(t,.24,.55);
                b.p('M-48 -2 L-33 -13 0 -25 33 -13 48 -2 15 -8 -16 -8Z',alloy,ink,1.32);
                b.line([-46*z,37*z,45*z,-36*z],ink,8);
                b.line([-46*z,37*z,45*z,-36*z],gold,3.73);
            });
        }else{
            for(const d of [-1,1])b.at(0,0,d*(1.18-.44*p),d*p,p,()=>{
                b.p('M0 -105 L13 -55 7 35 34 27 20 49 7 49 6 82 -6 82 -7 49 -20 49 -34 27 -7 35 -13 -55Z',trim,ink,2.11);
                b.p('M0 -90 L9 -49 2 30 -3 30 -8 -49Z',alloy,ink,1.4);
                b.p('M0 -79 V22 L-6 -49Z',white);gem(0,43,.48);
            });
            b.flare(part(t,.19,.74),0,0,gold,.83,-.1);
        }
    }
    b.sparks(hit,strike?38:0,strike?-15:6,spark,24,120,strike?-.46:-1,strike?2.73:tau,16);
}
register({valor:960,strike:772,aegis:900,awe:810,duel:948},regalia);



// 空元行者 · 沿用原图的五枚手牌铭文。正负号区别明暗形态，绝对值是实际牌序。
const voidRunes=[
    'M-10 -1 L0 -10 10 -1 M-8 1 H8 M0 1 V11',
    'M9 -9 H-9 V10 H10 M-4 -4 H6 V4 H-4Z',
    'M-7 -9 Q-3 4 10 10 M8 -10 Q3 3 -10 10',
    'M-7 -9 Q-6 6 -10 10 M-2 -9 V9 M3 -9 V9 M8 -9 V10 M-11 -1 H11',
    'M-2 -10 L-9 -6 V7 L-2 3 M1 11 V-8 H9 V5 L5 4'
];
function scripture(b,key,t,opt){
    const dark=opt.ticks<0,book=key==='book',lock=key==='chain',slot=abs(opt.ticks||1)-1;
    const col=dark?'#de94ff':gold,edge=dark?'#ac65ff':'#72d9ff',deep=dark?'#321254':'#121944';
    const p=snap(t,0,.52),end=rise(t,.66,.95);
    b.veil(deep,.9);
    function orbit(y,w,turn,front){
        b.at(0,y,-.09,w,w*.32,()=>{
            const a=front?0:PI;
            b.oval(0,0,91,91,null,col,2.8,0,a,a+PI);
            b.oval(0,0,83,83,null,edge,1.7,0,a,a+PI);
            b.many(b.light?12:24,(i,z)=>{
                const angle=z+turn;if((sin(angle)>0)!==front)return;
                b.at(0,0,angle,1,1,()=>{
                    if(i%3)b.p('M82 0 H91',null,col,2);
                    else b.p('M78 0 L88 -6 101 0 88 6Z',i%2?pearl:deep,col,2.65);
                });
            });
        });
    }
    if(lock){
        b.at(0,0,-.42,p,p,()=>{
            const y=94-51*p;
            for(const d of [-1,1]){
                orbit(d*y,.93,t*d*4,false);
                chain(b,-90,-46*d,d*.47,16,t*10,!dark);
            }
            for(let j=0;j<3;j++)lightning(b,part(t,.088+j*.05,.78+j*.11),j*22-19,-130,j*17-30,116,edge,j===1?3:1.54,j+96);
            for(const d of [-1,1])orbit(d*y,.93,t*d*4,true);
            const z=snap(t,.16,.5);
            b.at(0,0,.42,z,z,()=>{
                b.p('M-14 -4 V-18 C-14 -38 14 -38 14 -18 V-4',null,ink,8);
                b.p('M-14 -4 V-18 C-14 -38 14 -38 14 -18 V-4',null,pearl,4.3);
                b.p('M0 -15 L24 -8 22 14 0 30 -22 14 -24 -8Z',b.grad(-15,-7,15,21,deep,edge,deep),col,2.3);
                b.p('M0 -8 L7 1 2 6 4 16 -4 16 -2 6 -7 1Z',pearl);
            });
        });
        b.sparks(part(t,.27,.91),0,0,edge,28,119,-1.92,4.1,38);
        return;
    }
    orbit(44,p*.99,t*3.85,false);
    if(dark){
        for(const d of [-1,1])b.at(0,52,-.1*d*end,d*p,p,()=>{
            b.p('M12 11 Q53 -66 117 -114 L93 -57 120 -70 Q93 -33 102 6 Q69 -15 46 26 L40 4Z',
                b.grad(40,-98,88,24,pearl,'#9f52ff','#3c1c64',ink),edge,2.2);
            b.p('M25 -1 Q59 -61 110 -106 L72 -44 106 -57 51 -8 65 -30Z',deep,col,1.1);
            b.p('M56 -5 Q65 -29 94 -33 Q82 -20 86 -9 Q72 -15 56 -5Z','#b362ff');
            b.star(99,-84,9,col);
        });
    }
    b.at(0,book?44:40,0,p,1,()=>{
        if(book){
            for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
                for(let j=2;j>=0;j--)b.at(0,-18-j*4,0,1,1,()=>{
                    b.p('M0 0 Q24 -34 65 -41 L57 4 Q28 4 0 29Z',b.grad(0,0,59,-24,'#b9853f',pearl,white,'#c1906a'),ink,1.28);
                });
                b.p('M0 -17 L69 -41 60 21 0 45Z',b.grad(0,-22,59,27,deep,'#283868',deep),col,2.74);
                b.p('M6 -12 L61 -33 54 15 6 36Z M10 3 L33 -13 53 -16 31 1Z M17 16 L44 6',null,col,1.63);
                b.p('M9 5 L31 3 55 -14 33 9Z',edge);
                b.star(60,-32,6,pearl);
            });
            for(let i=0;i<3;i++){
                const a=cos(t*7.2+i*1.38);
                b.at(0,-18,0,a,1,()=>{
                    b.p('M0 0 Q15 -49 58 -59 L52 -28 Q23 -26 0 0Z',b.grad(0,0,23,-53,col,pearl,ice),gold,1);
                    b.p('M16 -23 Q29 -42 48 -49 M24 -23 Q32 -33 43 -36',null,'#81392484',1.2);
                });
            }
        }else{
            b.glow(0,-23,95,33,edge,.41);
            b.p('M-60 -6 Q0 18 60 -6 L0 24Z',deep,col,1.56);
            b.p('M0 0 L14 11 0 29 -14 11Z',deep,col,2);b.star(0,11,10,pearl);
        }
    });
    orbit(44,p*.99,t*3.85,true);
    for(let i=0;i<5;i++){
        const chosen=!book&&slot===i,v=snap(t,.025+i*.025,.39+i*.024);
        const n=i-2,x=n*35*p,y=(book?-58:-20)+n*n*4.95+(1-v)*66-(chosen?27*v:0)-14*end;
        const zoom=(chosen?1.21:book?.78:.82)*v;
        b.at(x,y,0,zoom,zoom,()=>{
            if(chosen){
                b.glow(0,0,51,62,col,.94);
                b.p('M-19 -21 L0 -36 19 -21 0 -27Z M-19 21 L0 36 19 21 0 27Z',col,deep,1.6);
                b.star(0,-34,9,pearl,1.3);
            }
            b.p('M0 -24 L19 -13 19 13 0 24 -19 13 -19 -13Z',deep,col,2.2);
            b.p('M0 -20 L16 -11 16 11 0 20 -16 11 -16 -11Z',chosen?b.grad(0,-21,0,19,pearl,col,edge):deep,edge,1.18);
            b.p(voidRunes[i],null,chosen?ink:pearl,chosen?2.99:2.35);
        });
    }
    b.sparks(part(t,.19,1),0,28,col,19,134,-PI/2,2.24,-32);
}
register({folio:944,book:1170,chain:1000},scripture);



// 莱茵哈特 · 剑落后出现七道地裂。冥府收拢成甲，陆离从地心向外崩解。
function hadean(b,key,t){
    const guard=key==='stone',land=part(t,.23,.955),p=snap(t,.01,.42),riseStone=snap(t,.255,.671);
    const red='#ff345b',edge='#ff9d9b',deep='#260d2c';
    b.veil('#220926',.93);
    const shade=b.grad(-18,12,15,-41,'#290b23','#91223d','#320d34','#733455');
    b.at(0,48,0,p,.45*p,()=>{
        b.oval(0,0,92,92,b.rad(0,0,95,'#0c0616','#6f0c2b94','#be092c00'),red,2.86);
        b.oval(0,0,80,80,null,edge,1.25);
        b.many(7,(i,a)=>{
            b.at(0,0,a+(guard?-1:1)*t,1,1,()=>{
                b.p('M-16 77 L0 105 16 77 0 86Z',shade,red,2.75);
                b.line([0,91,0,110],edge,1.65);
            });
            b.at(0,0,a,1,1,()=>crack(b,[0,0,5,24,-7,35,10,57,-6,102,-2,126],riseStone,red,.86));
        });
    });
    for(const d of [-1,1])b.at(0,49,0,d,1,()=>{
        for(let i=3;i>=0;i--){
            const v=snap(t,.255+i*.048,.58+i*.044),y=(i%2?65:93)+(guard?15:0);
            const push=guard?14*(1-v):19*v;
            b.at(i*15+23+push,6-7*i,.17+i*.067+(guard?-.38*v:.19*v),1,v*y/83*(guard?1:1-.59*rise(t,.54,.93)),()=>{
                b.p('M-11 -1 L-16 -50 3 -85 14 -28 8 -4Z',shade,deep,2.39);
                b.p('M-16 -50 L3 -85 -3 -34 9 -4 -6 -15Z',b.grad(-9,-66,8,-27,'#fa3b64','#81234d','#390f29'));
                b.p('M-10 -4 L-16 -50 3 -85 6 -70 M-3 -34 L3 -85',null,edge,1.63);
                b.p('M-3 -34 L12 -31 5 -24Z','#cb2552');
                b.star(3,-85,7,edge,1.39,.18);
            });
        }
    });
    b.at(guard?-21:3,46-160*(1-rise(t,0,.27)),guard?.19:.46,p,p,()=>{
        b.p('M0 17 L-11 -53 -7 -87 7 -87 11 -53Z',b.grad(-10,-1,10,-1,edge,'#7d1430',red,deep,edge),deep,2.16);
        b.p('M0 9 L-3 -55 0 -74 3 -55Z','#ffe1d9');
        b.p('M-4 -80 L-6 -128 0 -140 7 -128 4 -80Z',shade,gold,1.6);
        for(let j=0;j<5;j++)b.line([-5,-97-j*6,5,-102-j*6],red,1.92);
        for(const d of [-1,1])b.at(0,-86,0,d,1,()=>{
            b.p('M0 1 L24 -8 38 -33 43 -12 26 3 13 5 4 19Z',shade,red,2);
            b.p('M8 2 L26 -4 37 -21 26 -1Z',pearl);
        });
        b.p('M0 -108 L13 -86 0 -65 -13 -86Z',b.rad(0,-88,15,pearl,red,'#aa0c35'),gold,2);
        b.star(0,-87,11,pearl,1.35);
    });
    if(guard){
        const q=riseStone;
        b.at(8,53-8*q,0,q,q,()=>{
            b.p('M0 -49 Q15 -30 43 -30 L39 4 23 32 0 49 -23 32 -39 4 -43 -30 Q-15 -30 0 -49Z',shade,edge,2.23);
            b.p('M0 -32 L32 -23 29 0 0 37 -29 0 -32 -23Z',deep,red,1.6);
            b.p('M0 25 C-48 -13 -14 -31 0 -10 C17 -30 43 -13 0 25Z',b.grad(-10,-17,16,18,pearl,red,'#87072d'),edge,1.1);
            b.star(-7,-8,8,pearl);
        });
    }
    if(!guard)rubble(b,land,0,47,edge,22);
    b.sparks(land,0,44,red,29,143,-PI/2,3.25,61);
    b.flare(part(t,.24,.62),0,45,red,.9,-.1);
}
register({stone:1130,rift:1070},hadean);



// 雷电芽衣 · 红紫双层雷流、拔刀弧和俱利伽罗翼上的双环。龙翼先开外甲，再点亮内环。
function arcDragon(b,key,t){
    const shield=key==='kurikara',fall=key==='bolt',p=snap(t,.014,.47);
    const red='#ff125b',vio='#ba66ff',deep='#100b29',rose='#ff9eb7',steel='#543277';
    b.veil('#190830',.91);
    if(shield){
        const blade=b.grad(37,-77,78,35,'#fe4caa','#7d1fcc','#361251','#f64586',deep);
        for(const d of [-1,1])b.at(0,20-15*p,0,d*p,p,()=>{
            const u=snap(t,.12,.52);
            b.at(11,17,.64*(1-p),1,1,()=>{
                b.p('M-4 6 L28 -65 113 -127 81 -54 106 -64 52 17 74 1 31 64 37 20Z',deep,red,2.41);
                b.p('M3 1 L32 -60 107 -121 45 -55 29 -13 92 -56 47 -1 33 47 35 6Z',blade,vio,1.8);
                b.p('M5 0 L32 -59 89 -106 41 -56 16 -3Z M46 10 L89 -45 62 -6Z','#932294');
                b.p('M24 -57 L48 -70 20 -47Z M56 -66 L89 -99 66 -63 47 -47Z',rose);
                b.p('M25 -18 L70 -43 43 -21 35 0Z M9 -5 L27 -33 19 -10Z',red);
                b.at(39,-37,.42,u,u,()=>{
                    b.oval(0,0,19,37,b.rad(0,0,23,'#fb287a',deep,steel),vio,2);
                    b.oval(0,0,13,31,null,pearl,1.22);
                    b.oval(0,0,9,25,deep,red,2.17);
                    b.p('M0 -25 L6 1 0 25 -6 -1Z',red,rose,1.34);
                    b.arc(0,0,23,42,t*7,t*7+2.84,2,pearl);
                    b.glow(0,0,27,48,red,.53);
                    b.star(0,0,10,white,2);
                });
                b.line([57,-13,98,-57],pearl,1.26);
            });
            b.at(0,9*(1-p),0,1,1,()=>{
                b.p('M0 -28 L-1 56 23 29 38 -12 26 -7 45 -83Z',deep,vio,1.72);
                b.p('M0 -22 L41 -77 24 -22 0 -6Z',blade,red,1.9);
                b.p('M0 41 L8 2 38 -12 21 9 14 10 12 28Z',steel);
                b.p('M0 48 L13 8 30 -4 16 13Z',red);
                b.p('M2 5 L32 -10 18 4Z',red,rose,1.28);
                b.line([7,1,23,-5],white,1.83);b.glow(15,-2,36,12,red);
            });
            lightning(b,part(t,.22,.91),34,10,111,57,vio,1.1,d+19);
        });
        b.at(0,-18,0,p,p,()=>{
            b.p('M0 -42 L12 0 0 20 -12 0Z',b.grad(0,-37,0,16,deep,red,rose),ink,2.1);
            b.p('M0 -18 L4 -1 0 11 -4 -1Z',pearl);
            b.flare(part(t,.28,.64),0,0,red,.49,-.06);
        });
        b.sparks(part(t,.15,.97),0,-5,red,30,128,-PI/2,4.1,31);
    }else if(fall){
        const v=snap(t,.03,.33),hit=part(t,.179,.87);
        b.glow(0,2,46,134,red,.76);
        for(let i=0;i<4;i++){
            const u=part(t,i*.035,.59+i*.1);
            lightning(b,u,21+sin(i*2)*31,-142,6+(i-1)*16,49,i%2?red:vio,i===1?3.6:1.62,i+85);
        }
        b.at(0,-122,0,1,v,()=>{
            const d='M16 -21 L13 3 -4 22 0 32 -13 50 -2 46 -11 75 -1 70 -21 111 -8 102 -17 128 -3 145 -8 173';
            b.p(d,null,'#8313b3',13);b.p(d,null,red,8);b.p(d,null,ice,2.7);
            b.p('M-6 46 L17 32 11 51 34 43 42 59 62 51 87 85 M-7 97 L-40 79 -42 61 -51 71 -73 50',null,rose,1.72);
        });
        const r=snap(t,.158,.54);
        for(let j=0;j<3;j++){
            b.arc(0,45-32*j*r,99*r,26*r,t*6+j,t*6+j+4.5,1.76,j%2?red:vio,-.13);
        }
        b.sparks(hit,0,43,rose,24,136,-1.67,3.1,26);
        b.flare(hit,-7,45,red,1.19,-.1);
    }else{
        // 荒闪的刀沿弧线转出，刀光切开还在旋转的雷印。
        b.at(0,0,-.23+t*.94,p,p,()=>{
            b.glow(0,0,91,81,vio,.48);
            b.many(3,(i,a)=>b.at(0,0,a,1,1,()=>{
                b.p('M2 -9 C-7 -23 -42 -50 -9 -64 Q18 -74 46 -42 C23 -53 33 -21 2 -9Z',
                    b.grad(-26,-56,11,-11,deep,'#a52eab',red),ink,2.16);
                b.p('M4 -15 Q-26 -48 -3 -61 Q20 -65 32 -52 Q12 -61 -1 -49 Q-9 -42 4 -15Z',rose);
                b.oval(3,-40,7,7,deep,rose,1.72);
                b.arc(0,0,69,69,-2.11,-.32,1.75,vio);
            }));
        });
        b.at(0,0,-.37,1,1,()=>{
            const u=rise(t,.036,.47);
            b.ribbon(v=>[mix(-146,146,u*v),-16+42*(v-.53)**2],v=>9*sin(PI*v),red);
            b.ribbon(v=>[mix(-143,145,u*v),-18+42*(v-.53)**2],v=>3.12*sin(PI*v),pearl);
            b.alpha(1-rise(t,.43,.7),()=>b.at(-107+190*u,-6,-.37+.43*u,1,1,()=>{
                b.p('M-119 8 Q-82 10 -45 5 L-39 -8 -34 4 Q7 -1 67 -6 L52 3 -35 10 -37 20 -46 11 -110 17Z',deep,red,2);
                b.p('M-35 4 L66 -6 47 1 -36 7Z',ice);
                for(let i=0;i<5;i++)b.p(['M-52 6 L-48 11','M-61 7 L-57 12','M-70 7 L-66 12','M-79 8 L-75 13','M-88 9 L-84 14'][i],null,vio,2);
                b.star(57,-4,19,pearl,1.27);
            }));
        });
        swordTrace(b,t,.169,-.35,red,1.14,5);
        b.sparks(part(t,.24,.96),0,0,rose,20,123,-.35,2.05,23);
    }
}
register({heartSlash:910,bolt:850,kurikara:1150},arcDragon);



// 黑闪 · 原层三波红边黑雷之间，白芯骤缩成墨点，裂隙沿冲击方向外翻。
function blackFlash(b,key,t){
    const red='#ff1534',coal='#090413',p=snap(t,.012,.341);
    b.veil('#14021a',.8);
    b.glow(0,0,129,121,red,.72);
    const beat=expanding(t,0)+expanding(t,.201)*.78+expanding(t,.412)*.67;
    function expanding(u,start){return gate(u,start,start+.082,start+.101,start+.261)}
    b.many(b.light?9:19,(i,a)=>{
        const lag=seed(i+52)*.143,s=part(t,lag,lag+.65),r=68+seed(i+40)*68;
        if(!s||s>=1)return;
        b.at(0,0,a+.04,1,1,()=>{
            const tip=out(s)*r,mid=tip*(.41+.19*seed(i)),tail=s*s*tip;
            b.alpha(1-s*s,()=>{
                b.line([tail,1,mid,-8,mid+6,-2,tip,-5,tip*.72,1,mid+4,3,mid+1,9,tail,1],red,1.38,coal);
                b.line([tip*.64,1,tip,-5],i%3?'#ff4761':pearl,1.37);
            });
        });
    });
    b.at(0,0,-.23,p,p,()=>{
        const f=1-.17*beat;
        b.arc(0,0,98*f,46*f,.7+t*3,5.86+t*3,2.61,red,-.37);
        b.arc(0,0,98*f,46*f,1+t*3,5.74+t*3,1,white,-.37);
        for(let j=0;j<3;j++){
            const u=part(t,j*.2,.61+j*.18),r=17+out(u)*(64-j*11);
            b.alpha(sin(PI*u),()=>b.oval(0,0,r,r*.9,null,j?coal:pearl,1+5*(1-u)));
        }
        b.many(8,(i,a)=>b.at(0,0,a,1.1,1.18*beat+.25,()=>{
            b.p('M-8 0 L-7 -19 -18 -35 -8 -30 -1 -67 5 -22 14 -26 6 0Z',coal,red,1.68);
        }));
        b.oval(0,0,27,27,coal,red,2.21);
        b.glow(0,0,54,48,red,.51);
        b.star(0,0,9+42*beat,pearl,.44,-.41);
        b.star(0,0,26*beat,white,1.55,.19);
    });
    b.sparks(part(t,.08,.97),0,0,'#ff4447',37,141,.18,tau,10);
}
register({blackPulse:780},blackFlash);

function haloGain(b,key,t){
    const p=snap(t,.03,.55),f=rise(t,.38,.9);
    b.veil('#231644',.53);
    b.at(0,42-36*p-39*f,0,p,p,()=>{
        if(key==='grace')crownRing(b,t,.84,gold,false);
        else{
            for(const d of [-1,1])b.at(0,0,0,d,p,()=>{
                for(let i=0;i<3;i++)b.at(9,15,.43*i-.3*(1-p),1-i*.14,1-i*.14,()=>{
                    b.p('M0 8 L19 -29 91 -76 Q74 -38 52 -24 L59 -22 Q28 -3 0 8Z',
                        b.grad(42,-60,64,-18,pearl,'#e69235','#fff1ad','#bb4c16'),ink,1.9);
                    b.p('M7 3 L26 -26 81 -65 51 -35 58 -38Z',white);
                });
            });
            b.oval(0,-53,37,8,null,pearl,2.5);
        }
        b.p('M0 -60 L15 -24 33 -18 36 1 0 59 -36 1 -33 -18 -15 -24Z',
            b.grad(-27,-28,27,43,'#844511',pearl,gold,'#a95310'),ink,2.4);
        b.p('M0 -37 L24 -12 26 2 0 45 -26 2 -24 -12Z',b.grad(-11,-30,16,34,'#273565','#13658d','#071938'),pearl,1.55);
        b.glow(0,1,45,55,aqua,.64);
        b.p('M-5 -19 H5 V-5 H18 V5 H5 V20 H-5 V5 H-18 V-5 H-5Z',pearl,gold,1.56);
        b.star(0,2,11,white,1.6);
    });
    b.sparks(part(t,.21,.97),0,53,gold,29,151,-PI/2,2.2,-34);
}
register({grace:1370,bless:1230},haloGain);



// 战英与光英卡洛斯 · 赤刃与金白天芒保留各自的斩击方向。圣战的晶核收束后才折断。
function carlos(b,key,t){
    const light=key==='starfall',drain=key==='siphon',p=snap(t,.015,.52);
    const edge=light?'#9feaff':'#ff2d34',deep=light?'#183561':'#300718',fire=light?'#ffc641':'#ff7e25';
    b.veil(deep,.73);
    if(drain){
        const q=rise(t,.39,.697);
        b.many(8,(i,a)=>{
            const r=(36+seed(i)*77)*(1-snap(t,.04,.53));
            b.at(r*cos(a),r*sin(a),a+PI/2,p,p,()=>{
                b.p('M0 -18 Q-16 2 0 7 Q16 2 0 -18Z','#ed1832',pearl,1);
            });
        });
        for(const d of [-1,1])b.at((7+50*q)*d,-6+q*q*24,d*q*.61,d*p,p,()=>{
            b.p('M-7 -23 Q13 -57 34 -32 Q48 -16 34 3 L0 42 -8 18 3 4 -11 -9 1 -14Z',
                b.grad(-5,-43,13,36,'#ffe8e4','#ff2327','#6b0018','#ea2942'),deep,2.25);
            b.p('M3 -17 Q29 -43 32 -19 L18 -23Z M-3 1 L9 9 0 28 16 9Z','#ffb28d');
            b.p('M-8 -23 L1 -14 -10 -8 4 4 -6 17 0 42',null,gold,1.67);
            b.star(21,-27,6,pearl);
        });
        b.flare(part(t,.472,.84),0,0,'#ff2e31',.9,.39);
        b.sparks(part(t,.46,.98),0,0,edge,26,113,1.59,3.66,47);
        return;
    }
    b.at(0,0,light?-.52:-.59,1,1,()=>{
        const u=rise(t,.012,.486),x=-113+216*u;
        b.alpha(1-rise(t,.422,.68),()=>b.at(x-75,0,0,p,p,()=>{
            const blade=b.grad(0,-22,0,24,pearl,fire,deep,light?ice:'#db1a22',pearl);
            b.p('M-94 0 L-36 -7 -25 -30 -5 -15 30 -18 95 0 31 19 -6 14 -23 32 -36 8Z',blade,deep,2.17);
            b.p('M-31 -3 L-20 -20 -11 -11 24 -14 90 0 22 1 13 -5 0 3 -13 2 -22 15Z',light?pearl:'#ff3826',gold,1.44);
            b.p('M-9 11 L7 1 16 8 68 3 22 15Z',white);
            b.p('M-28 0 L-9 -8 7 0 -9 8Z',deep,edge,1.44);
            b.star(-9,0,8,white,.9);
            b.star(95,0,21,pearl,1.2);
        }));
        for(const d of [-1,1])b.at(0,0,0,1,d,()=>{
            for(let i=0;i<3;i++){
                const r=snap(t,.074+i*.046,.53+i*.06);
                b.at((2-i)*29,22+(50-i*6)*r,-.15+i*.12,r,r,()=>{
                    b.p('M-35 9 L-21 -14 35 -2 14 11 -17 7 -30 17Z',
                        b.grad(-8,-11,3,10,light?ice:edge,deep,fire),deep,1.63);
                    b.p('M-24 1 L-18 -9 23 -1 -13 -3Z',pearl);
                    b.line([-61,2,-42,2],fire,1.16);
                });
            }
        });
    });
    if(light){
        b.at(0,0,.58,1,1,()=>{
            b.ribbon(v=>[mix(-121,118,v),18*sin(v*PI)-10],v=>sin(v*PI)*5*p,gold);
            b.ribbon(v=>[mix(-115,114,v),18*sin(v*PI)-11],v=>sin(v*PI)*2.47,ice);
        });
    }
    b.flare(part(t,.232,.7),3,-3,fire,light?.89:.62,.2);
    b.sparks(part(t,.242,.95),11,-2,edge,31,133,-.54,3.07,50);
}
register({bloodEdge:954,siphon:1030,starfall:963},carlos);



// 鹭鸶剪 · 镂空剪纸。红纸、青纸与金箔三层分别展开，文字只取本次技能传入的字。
const cinnabar='#c42620',rice='#fff2ca',leafGold='#ffda83',pine='#07746a',paperInk='#331c24';
function pierced(b,shape,fill,edge=leafGold,width=1){
    const c=b.c,path=curvePath(shape);
    c.fillStyle=fill;c.fill(path,'evenodd');
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(path)}
}
function inscribe(b,glyph,x,y,size,color){
    const c=b.c;
    c.save();
    c.translate(x,y);c.textAlign='center';c.textBaseline='middle';
    c.font='bold '+size+'px KaiTi,STKaiti,"Kaiti SC","Noto Serif CJK SC",SimSun,serif';
    c.fillStyle=color;c.fillText(Array.from(glyph||'福')[0],0,2,size*1.1);c.restore();
}
function fishPaper(b,green,t){
    const paper=green?pine:cinnabar,shade=green?'#092f46':'#75132c';
    b.at(0,42,sin(t*16)*.28,1,1,()=>{
        pierced(b,'M-7 -8 L-40 27 Q-14 24 0 12 Q23 31 39 28 L5 -9Z M-6 3 L-21 18 -5 10Z M5 3 L22 19 5 10Z',paper,rice,1.5);
    });
    for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
        b.p('M12 10 Q43 14 40 -22 Q32 -8 23 -11 Q40 -23 30 -38 L14 -29Z',paper,leafGold,1.3);
        b.p('M17 5 Q28 6 36 -9 M16 2 L25 -4 M16 -7 L29 -24',null,rice,1);
    });
    b.p('M0 -64 C-42 -24 -22 23 0 48 C24 25 39 -32 0 -64Z',b.grad(-22,-33,24,16,shade,paper,paper,shade),rice,1.68);
    b.p('M-21 -32 Q0 -13 21 -32 M-21 -28 Q0 -9 21 -28 M-6 -61 Q0 -51 6 -61',null,leafGold,1.91);
    for(const d of [-1,1])b.at(0,0,0,d,1,()=>{
        b.oval(10,-43,5.7,6.2,leafGold);b.oval(9,-43,3.5,4,paperInk);
        b.oval(8,-45,1.4,1.2,white);
        b.p('M2 -60 Q12 -82 26 -65 Q16 -70 11 -53 M14 -36 Q19 -45 8 -53',null,rice,1.4);
    });
    for(let i=0;i<5;i++)b.at(0,-12+i*10,0,1-.12*i,1,()=>{
        b.p('M-19 -5 Q-11 6 0 -3 Q10 6 19 -5 Q10 11 0 1 Q-11 11 -19 -5Z',leafGold);
        b.p('M-10 3 L0 9 10 3 0 13Z',rice);
    });
}
function paperTroops(b,t,glyph){
    const p=snap(t,.022,.54);
    for(const d of [-1,1])b.at(d*84*p,5,0,d*p,p,()=>{
        b.p('M-2 53 V-84 L-6 -80 0 -99 6 -80 2 -84 V53Z',paperInk,leafGold,1.3);
        b.at(1,-82,.1*sin(11*t+d),.99,.99,()=>{
            pierced(b,'M0 0 Q25 -8 57 2 L44 22 57 40 Q26 31 0 42Z M6 4 Q25 -1 43 5 Q19 2 6 8Z',cinnabar,rice,1.53);
            b.p('M3 36 Q30 27 49 36 M6 12 L14 10 M6 16 L9 16',null,leafGold,1.24);
            b.at(23,18,0,d,1,()=>inscribe(b,glyph||'将',0,0,23,rice));
        });
    });
    for(const d of [-1,1,0]){
        const q=snap(t,d?.075:.014,d?.57:.42),s=(d?.86:1.12)*q;
        b.at(57*d*q,70-63*q+abs(d)*17,d*.072*q,s,s,()=>{
            const main=d<0?pine:cinnabar;
            // 令枪、雁翎、盔缨和札甲用同一张纸上的切口表现。
            b.p('M28 47 L28 -51 22 -46 30 -72 38 -47 32 -51 32 47Z',paperInk,leafGold,1.27);
            b.p('M29 -52 Q41 -38 46 -47 Q44 -31 30 -35Z',main,rice,1.13);
            for(const dir of [-1,1])b.at(0,0,0,dir,1,()=>{
                b.p('M6 22 L18 24 15 49 25 52 25 57 6 57 3 34Z',paperInk,leafGold,1.22);
                b.p('M13 -17 L43 -25 38 -8 23 -4 14 6 -2 -8Z',main,leafGold,1.46);
                b.p('M18 -14 L36 -20 32 -12 22 -11Z M10 33 H16 V38 H10Z',rice);
            });
            pierced(b,'M-20 -22 L-15 -35 -25 -50 -10 -47 0 -61 11 -47 25 -50 15 -35 20 -22 11 -17 20 3 28 31 7 26 0 39 -7 26 -29 32 -20 3 -11 -17Z M-11 -32 H11 L9 -26 H-9Z M-14 15 L-22 25 -8 21Z M14 15 L22 25 8 21Z',main,leafGold,1.8);
            b.p('M-15 -33 L0 -43 15 -33 0 -36Z M-11 -29 H11 L7 -24 H-7Z M-15 -8 L0 -1 15 -8 0 8Z M-16 4 L0 12 16 4 0 20Z',rice);
            b.p('M-9 -30 L-3 -28 M3 -28 L9 -30 M-14 2 L0 8 14 2',null,paperInk,1.82);
            b.p('M-17 -17 H17 M-13 -13 L0 -8 13 -13 M-16 10 L0 21 16 10',null,leafGold,1.45);
            b.p('M-4 -44 Q-6 -66 9 -68 L-1 -86 Q21 -77 19 -65 Q14 -55 6 -55 L4 -44Z',main,rice,1);
        });
    }
}
function cutPaper(b,key,t,opt){
    const k=key.slice(6),army=k==='army',fish=k==='fish'||k==='rise',luck=k==='seal';
    const u=snap(t,0,.47),spin=rise(t,.03,.665);
    b.veil('#300f21',.82);
    if(!army)b.at(0,0,t*.46,u,u,()=>{
        b.many(8,(i,a)=>b.at(0,0,a,1,1,()=>{
            const col=k==='loss'?paperInk:cinnabar;
            pierced(b,'M-24 -80 L-13 -106 0 -123 13 -106 24 -80 0 -88Z M-8 -98 L0 -111 8 -98 0 -92Z',col,leafGold,1.25);
            b.p('M-18 -96 L-29 -101 -21 -84Z M18 -96 L29 -101 21 -84Z',leafGold);
            b.oval(0,-101,2,2,rice);
        }));
    });
    if(army)paperTroops(b,t,opt.glyph);
    else if(fish){
        for(const d of [-1,1]){
            const pos=k==='rise'?39+41*u:94-46*u;
            b.at(0,0,(d<0?PI:0)-t*4.51,1,1,()=>{
                b.at(pos,0,-.12+.17*sin(t*10),u*.87,u*.87,()=>fishPaper(b,d>0,t));
                b.arc(0,0,pos+24,pos+24,.49,1.95,.97,leafGold);
                b.arc(0,0,pos+30,pos+30,.67,1.82,1.18,rice);
            });
        }
        b.star(0,0,k==='rise'?19*u:9,leafGold,1.48);
        b.sparks(part(t,.22,.95),0,0,leafGold,12,64,0,tau,-30);
    }else if(!luck){
        const heal=k==='heal',col=heal?pine:cinnabar;
        b.at(0,0,(heal?1:-1)*spin*tau,u,u,()=>{
            b.oval(0,0,84,84,'#341220',leafGold,2.33);
            b.oval(0,0,82,82,null,rice,.97);
            b.many(8,(n,a)=>b.at(0,0,a,1,1,()=>{
                for(let j=0;j<3;j++){
                    const y=-76+j*6.7;
                    if(n&(1<<j))b.line([-13,y,13,y],leafGold,3.66);
                    else{b.line([-13,y,-3,y],rice,3.66);b.line([3,y,13,y],rice,3.66)}
                }
                b.p('M15 -56 L31 -73 28 -59 19 -53Z',col,leafGold,.86);
            }));
            b.oval(0,0,55,55,rice,leafGold,2);
            b.p('M0 -53 A53 53 0 0 1 0 53 A26.5 26.5 0 0 1 0 0 A26.5 26.5 0 0 0 0 -53',col);
            b.oval(0,-26,8,8,col);b.oval(0,26,8,8,rice);
            for(const d of [-1,1])b.at(0,0,0,d,d,()=>{
                b.p('M-16 7 Q-29 25 -44 10 Q-37 32 -23 33 L-15 39 Q-9 22 -16 7Z',d>0?col:rice);
            });
        });
        b.flare(part(t,.51,.78),1,1,heal?aqua:leafGold,.51,.32);
    }else{
        b.at(0,0,.61*(1-u),u,u,()=>{
            b.many(8,(i,a)=>b.at(0,0,a,1,1,()=>{
                pierced(b,'M0 -47 C-52 -68 -43 -98 -25 -94 Q-20 -108 -9 -100 L0 -113 9 -100 Q20 -108 25 -94 C43 -98 52 -68 0 -47Z M0 -64 Q-20 -76 0 -95 Q20 -76 0 -64Z M16 -72 Q9 -84 27 -90 Q31 -81 16 -72Z M-16 -72 Q-9 -84 -27 -90 Q-31 -81 -16 -72Z',cinnabar,rice,1);
                b.p('M-2 -71 L-4 -82 0 -88 4 -82 2 -71Z',leafGold);
            }));
            b.p('M0 -83 L83 0 0 83 -83 0Z',b.grad(-41,-47,39,46,'#a91720','#d82925','#900f14'),leafGold,2.1);
            b.p('M0 -75 L75 0 0 75 -75 0Z',null,rice,1.22);
            b.many(4,(i,a)=>b.at(0,0,a,1,1,()=>b.p('M-12 -49 L0 -65 12 -49 0 -58Z',leafGold)));
            inscribe(b,opt.glyph,0,0,72,rice);
        });
    }
    for(let i=0;i<(b.light?12:29);i++){
        const q=part(t,seed(i+28)*.24,.84+seed(i+32)*.16),a=i*2.4,r=58+(44+36*seed(i))*out(q);
        b.alpha(sin(PI*q),()=>b.at(r*cos(a),r*sin(a)+22*q*q,a+6*q,sin(8*q+i),1,()=>{
            b.p('M0 -6 L3 -2 1 5 -3 3Z',i%3?leafGold:cinnabar);
        }));
    }
}
register({'paper-seal':1200,'paper-heal':1200,'paper-loss':1200,'paper-fish':1200,'paper-rise':1200,'paper-army':1850},
    (b,key,t,opt)=>b.at(0,0,0,.8,.8,()=>cutPaper(b,key,t,opt)));



// 天循道 · 原定位框内的骨刺与两色环链。纹样只建一次，沿原始宽度动画平铺，链节不随座距变形。
function ornament(w,h,body){
    return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+body+'</svg>')+'")';
}
const boneSpike=ornament(44,200,
    '<path d="M15 192L6 181 12 167 12 151 2 141 12 144 14 122 6 112 15 114 18 93C22 52 17 23 7 2Q39 33 35 94L36 119 42 113 36 140 41 133 33 164 39 181 28 198 22 184Z" fill="#739590" stroke="#0b2227" stroke-width="2"/>'+
    '<path d="M18 180Q27 98 23 49L11 9Q30 38 29 102L28 148 33 142 25 174 28 187 22 178Z" fill="#e7f6e3"/>'+
    '<path d="M11 9Q32 37 33 94L31 118 28 123 30 65Z M16 151L24 164 15 165Z" fill="#fffce2"/>'+
    '<path d="M20 100L27 79 32 96 29 108 25 97 23 111Z M11 180L17 170 20 176 14 184Z" fill="#1d504d"/>'+
    '<path d="M16 137L21 109 23 125Z M29 109L33 128 28 140Z M17 187L21 182 24 186 21 193Z" fill="#90ffd5"/>');
function linkPattern(col,dark){
    return ornament(38,16,
        '<g stroke-linecap="round" fill="none"><path d="M0 8H10 M27 8H38" stroke="'+dark+'" stroke-width="8"/>'+
        '<rect x="5" y="3" width="27" height="10" rx="5" stroke="'+dark+'" stroke-width="6"/>'+
        '<rect x="5" y="3" width="27" height="10" rx="5" stroke="'+col+'" stroke-width="3"/>'+
        '<path d="M8 3H23 M14 12H26" stroke="#fffee9" stroke-width="1.3"/>'+
        '<path d="M0 8H11 M27 8H38" stroke="'+col+'" stroke-width="4"/>'+
        '<path d="M0 7H9 M29 7H38" stroke="white" stroke-width="1.2"/></g>');
}
const silverChain=linkPattern('#93decb','#152e36'),runeChain=linkPattern('#ae7bf6','#291949');
export function decorate(node,kind){
    const style=node.style;
    style.boxShadow='none';style.borderRadius='0';
    if(kind==='rib'){
        style.background=boneSpike+' center / 100% 100% no-repeat';
    }else{
        style.height='12px';style.marginTop='-4px';
        style.background=(kind==='bone'?silverChain:runeChain)+' left center / 29px 12px repeat-x';
    }
}


// 太空伊什塔尔 · 星云、额星与神核。只从剧情事件接收点数、数量和来向。
// 旋臂和星尘在本机首次绘制时烘焙一次。不同技能共享星盘，低配减少纹理分辨率与取样数。
export let primeStarChart;
{
    const cyan='#6efbff',blue='#3679ff',violet='#9139ff',rose='#ff217c',pink='#ff9bdf',
        abyss='#08021f',ruby='#b50a50',sun='#ffc153',ivory='#fff5be',azure='#0a328b';
    // 星云与光晕每帧都会被取样，和本地牌面使用同一绘制方式，避免首次混合时来回读取显存。
    const charts=[],building=[],starGlows=new Map();
    function* buildChart(light){
        const el=document.createElement('canvas'),N=light?192:384;
        el.width=el.height=N;
        const c=el.getContext('2d',{willReadFrequently:true}),p=new Brush(c,light,starGlows);
        c.translate(N/2,N/2);c.scale(N/300,N/300);
        p.glow(0,0,145,145,'#3707a5',.93);
        c.globalCompositeOperation='lighter';
        for(let j=0;j<4;j++){
            const offset=j*PI/2,color=[rose,blue,'#ad37fe','#409bff'][j];
            for(let i=1;i<=72;i++){
                const u=i/73,d=123*u**1.32,a=offset+6.4*Math.sqrt(u),x=d*cos(a),y=d*sin(a);
                const l=(6+22*u)*(.74+.63*seed(i+34*j));
                p.glow(x,y,l,l,color,(1-u**3)*.42);
            }
            yield;
        }
        for(let i=0;i<(light?580:1850);i++){
            const u=seed(i+492),j=i%4,d=121*u**1.32;
            const a=j*PI/2+6.4*sqrt(u)+(seed(i*.842+9)-.5)*(.11+seed(i+8)*.74);
            const r=d+(seed(i*8.5+95)-.5)*(5+d*.08),x=r*cos(a),y=r*sin(a);
            const color=i%17===0?ivory:[pink,cyan,'#e6affe','#abdcff'][j];
            c.globalAlpha=(.22+.78*seed(i*2.2+.91))*(1-u**4);
            if(i%65===0)p.star(x,y,2.7,color);
            else {
                const l=seed(i*5.12)*1.3+.28;c.fillStyle=color;c.fillRect(x,y,l,l);
            }
            if(i%160===159)yield;
        }
        c.globalAlpha=1;p.glow(0,0,51,44,'#f071ff',.69);
        charts[+light]=el;
    }
    // 提前出招时沿用已画好的部分。只在整张星盘完成后才允许取样。
    primeStarChart=function* (light=false){
        const index=+light;
        if(charts[index])return;
        const work=building[index]??=buildChart(light);
        try{
            while(!work.next().done)yield;
        }finally{
            if(building[index]===work)building[index]=null;
        }
    };
    function galaxy(b,spin,tilt,flat,size,brightness=1){
        const index=+b.light;
        if(!charts[index]){
            const work=primeStarChart(b.light);
            while(!work.next().done){ /* 实时绘制的同步兜底 */ }
        }
        b.alpha(brightness,()=>b.at(0,0,tilt,size,size*flat,()=>{
            const c=b.c;c.rotate(spin);c.globalCompositeOperation='lighter';
            c.drawImage(charts[index],-150,-150,300,300);
        }));
    }
    function sky(b,t,depth=1,stretch=0){
        b.alpha(depth,()=>{
            b.oval(0,0,151,151,b.rad(0,0,151,'#030015','#0a0427','#160737d9','#1e005500'));
            b.glow(-49,-14,109,96,'#4714b7',.34);
            b.glow(58,13,103,85,'#9a105b',.31);
            b.many(b.light?21:52,(i,a)=>{
                const start=seed(i*37.3+2),q=(start+t*.32)%1;
                const r=31+q*108,x=cos(a+r*.003),y=sin(a+r*.003),l=1+q*stretch;
                const col=[ivory,cyan,pink,white][i%4];
                b.alpha((1-q*q)*(.58+.38*sin(i*3+t*8)),()=>{
                    if(i%7===1)b.star(x*r,y*r,2.7+3*start,col,1.34,.16);
                    else b.line([x*r,y*r,x*(r+l),y*(r+l)],col,.62+start*.98);
                });
            });
        });
    }
    // 六芒额饰与八芒神核共用切面，每束光的两面分别接金光与玫瑰色反光。
    function jewel(b,x,y,size,a=0,points=8){
        b.at(x,y,a,size/40,size/40,()=>{
            b.glow(0,0,73,73,'#ff642f',.73);
            const fill=b.grad(0,-40,0,-5,white,ivory,sun,'#e76921');
            b.many(points,(i,angle)=>b.at(0,0,angle,1,points===6?1:i%2?.68:1,()=>{
                b.p('M0 -40 L9 -10 0 -1 -9 -10Z',fill,ivory,.82);
                b.p('M0 -39 L0 -5 -8 -10Z','#ff9c31');
                b.p('M0 -31 L5 -12 0 -7Z',pearl);
            }));
            b.oval(0,0,10.8,10.8,abyss,ivory,1.6);
            b.p('M0 -11 L7 0 0 11 -7 0Z',b.grad(0,-11,0,11,pearl,'#ff568f',rose,ivory),pearl,.85);
            b.star(0,0,7,white,1.25,.17);
        });
    }
    function globe(b,x,y,r,t,cold=false){
        const rim=cold?cyan:pink,base=cold?blue:rose;
        b.at(x,y,0,r/40,r/40,()=>{
            b.glow(0,0,81,81,base,.82);
            b.oval(0,0,40,40,b.rad(-15,-24,73,rim,base,cold?'#2715ae':'#620046','#0c0527',violet),rim,1.25);
            const c=b.c;c.save();c.beginPath();c.arc(0,0,39,0,tau);c.clip();
            c.rotate(-.47+.11*t);
            for(let i=0;i<(b.light?5:10);i++){
                const k=i*2.75+t*.75,ry=15+7*cos(k);
                b.alpha(.25+.24*cos(i+2*t),()=>b.arc(cos(k)*5,(seed(i*4+2)-.5)*68,47,ry,.1,3,2+seed(i)*5.5,i%3?rim:abyss,.1*sin(k)));
            }
            if(!b.light)b.many(32,i=>{
                const x=37*sin(i*51+t),y=37*cos(i*37);
                b.oval(x,y,.31+seed(i),.58+seed(i),i%3?ivory:rim);
            });
            b.oval(0,0,40,40,b.rad(19,19,62,'#060018e9','#0b002c9f','#12061e00'));
            c.restore();
            b.arc(0,0,39.5,39.5,2.71,5.68,1.85,pearl);b.arc(0,0,40,40,.19,2,.9,rim);
            b.star(-26,-28,6.3,white,1.3,.3);
        });
    }
    function plaque(b,x,y,s,angle,hot=false){
        const col=hot?pink:cyan;
        b.at(x,y,angle,s,s,()=>{
            b.p('M-10 -17 H10 L13 -14 V14 L10 17 H-10 L-13 14 V-14Z',b.grad(-12,-17,7,17,hot?ruby:azure,abyss,hot?'#600946':'#36259d'),ivory,1.35);
            b.p('M0 -14 L10 -5 V5 L0 14 -10 5 V-5Z M-10 -14 L-6 -14 -10 -10Z M10 14 L6 14 10 10Z',null,col,.81);
            b.oval(0,0,7.3,7.3,null,sun,1);
            b.star(0,0,6.1,ivory,1.66,.07);
            b.star(-9,-14,2.6,col,1.35);
        });
    }
    function rank(b,n,x,y,s=1,hot=false){
        const v=Math.round(abs(n||1));
        if(v>13)return;
        b.at(x,y,0,s,s,()=>{
            const col=hot?pink:cyan;
            b.glow(0,0,55,52,hot?rose:blue,.83);
            b.p('M0 -34 L12 -22 23 -20 26 0 23 19 10 23 0 34 -10 23 -23 19 -26 0 -23 -20 -12 -22Z',
                b.grad(-20,-28,14,30,col,hot?ruby:azure,abyss,abyss,hot?rose:blue),ivory,1.55);
            b.oval(0,0,21.7,21.7,'#0e062cdb',col,.94);
            b.p('M-10 -25 L0 -33 10 -25 0 -28Z M-10 25 L0 33 10 25 0 28Z',sun,pearl,.64);
            const c=b.c;
            c.font='bold '+(v===10?30:34)+'px Georgia,serif';c.textBaseline='middle';c.textAlign='center';
            c.fillStyle=b.grad(0,-12,0,16,white,ivory,sun);c.fillText(['','A','2','3','4','5','6','7','8','9','10','J','Q','K'][v],0,2);
            b.star(-21,-19,5,white,1.2);
        });
    }


    function compass(b,r,a,lit,hot=false){
        const col=hot?pink:cyan;
        b.at(0,0,a,r/82,r/82,()=>{
            b.oval(0,0,82,82,null,col,.62);
            b.oval(0,0,77,77,null,sun,.8);
            b.many(13,(i,k)=>b.at(0,0,k,1,1,()=>{
                const on=i===lit-1;
                b.arc(0,0,73,73,-1.77,-1.36,on?3.4:1.3,on?pearl:col);
                if(!b.light)b.p('M-10 -81 L-8 -77 M10 -81 L8 -77',null,sun,.7);
                b.p('M0 -90 L4.2 -80 0 -74 -4.2 -80Z',on?pearl:abyss,on?ivory:gold,on?2:1.2);
                if(on)b.star(0,-81,12,white,1.44,.36);
                else b.oval(0,-81,1.3,2.4,col);
            }));
        });
    }
    function origin(b,key,t,o){
        const n=o.ticks||1,hot=n<0,ward=key==='ishWard',col=hot?rose:cyan;
        const a=o.angle??-.5,hit=part(t,.225,.96),impact=snap(t,.226,.38);
        const grow=snap(t,0,.32),open=rise(t,.63,.97),r=(.3+.7*grow)*(hot?1-.7*open:1+.27*open);
        sky(b,t,.75,ward?5:0);
        galaxy(b,t*(hot?-1:1),-.35,.7,r*.88,.69);
        if(ward){
            b.at(0,0,a,1,1,()=>{
                const d=-156+68*snap(t,.03,.26);
                b.alpha(1-impact,()=>{
                    b.glow(d,0,44,16,'#fc316e');
                    b.line([-156,-6,d,0,-156,6],null,0,b.grad(-156,0,d,0,'#ff678600',rose,pearl));
                    b.star(d,0,12,pearl,1.15);
                });
                b.alpha(gate(t,.11,.26,.56,.9),()=>{
                    b.oval(0,0,86,94,b.grad(-86,0,80,0,'#96ffffda','#2682ff66','#420ed138','#85e4ff88'),cyan,1.35);
                    b.arc(0,0,88,95,1.7,4.61,3.3,white);
                    b.arc(0,0,94+impact*12,100+impact*12,1.99,4.3,1.25,cyan);
                    b.many(3,i=>b.oval(-86+11*i,0,7+i*3,25+i*18,null,ice,1.14));
                    if(!b.light){
                        for(let i=-2;i<3;i++)for(let j=0;j<3;j++){
                            const x=-75+j*14+3*i*i,y=i*21+(j%2)*10;
                            b.alpha(.6-j*.16,()=>b.at(x,y,0,.79+j*.14,1,()=>{
                                b.p('M-11 0 L-5 -9 H5 L11 0 5 9 H-5Z',j===0?'#b6ffff30':null,pearl,.92);
                            }));
                        }
                    }
                });
                b.flare(part(t,.21,.54),-85,0,cyan,.73,1.57);
                b.sparks(hit,-82,0,ice,21,71,PI,2.99,3);
                b.alpha(1-hit,()=>b.many(2,i=>b.at(-85,0,0,1,i?-1:1,()=>{
                    const v=out(hit);
                    b.ribbon(u=>[-50*u*v,-v*(u*70+12*sin(PI*u))],u=>3.2*sin(PI*u),b.grad(0,0,-44,-73,white,pink,rose));
                })));
            });
        }
        b.at(0,0,0,r,r,()=>{
            const angle=-(abs(n)-1)*tau/13+(hot?1:-1)*(1-grow)*2.8+(ward?.39:.93)*t;
            compass(b,ward?76:72,angle,abs(n),hot);
            b.oval(0,0,58,58,b.rad(0,0,59,abyss,'#180631b3','#120f490e',hot?'#f739795c':'#46fafa52'),col,1);
            b.many(2,i=>{
                const q=(hot?-1:1)*t*4+i*PI,x=59*cos(q),y=59*sin(q);
                b.arc(0,0,59,59,q-(hot?-1:1)*2.6,q,1.6,i?ivory:ice);
                b.star(x,y,6,i?pearl:col,1.2,.21);
            });
            if(!ward)b.at(0,0,0,1,hot?-1:1,()=>{
                b.p('M-11 -46 L0 -55 11 -46 0 -50Z M-8 -39 L0 -45 8 -39 0 -41Z',hot?pink:ivory);
            });
            rank(b,n,0,(hot?1:-1)*open*12,1.07+.07*sin(PI*t*3),hot);
        });
        if(hot)b.sparks(part(t,.53,1),0,0,pink,19,113,0,tau,0);
        else b.flare(part(t,.13,.42),0,-69,cyan,.53,.12);
    }
    register({ishMark:870,ishWard:1070},origin,starGlows);

    // 从伤害来源一侧撕开星门。先出现消耗的记录，再展开双轨射线和撞击波。
    function stargate(b,key,t,o){
        const arm=snap(t,0,.235),shut=rise(t,.61,.91),energy=arm*(1-shut);
        const hit=part(t,.37,1),impact=out(hit),x=-69+8*arm;
        const aim=o.angle??-.5;
        sky(b,t,.81,12);
        galaxy(b,t*1.11,aim,.56,1,.81);
        b.at(0,0,aim,1,1,()=>{
            b.alpha(energy,()=>{
                b.glow(x,0,61,110,violet,.89);
                b.oval(x,0,22,82*arm,abyss,ivory,2.35);
                b.at(x,0,0,.36,1,()=>compass(b,88*arm,-t*2.74,abs(o.ticks||1),true));
                b.many(2,i=>b.at(x,0,0,1,i?-1:1,()=>{
                    const col=i?blue:rose;
                    b.p('M-75 -44 L-31 -64 -7 -105 -11 -67 22 -40 -14 -54Z',b.grad(-77,-79,17,-43,abyss,col,ivory),gold,1.2);
                    b.p('M-62 -48 L-23 -68 -12 -87 -16 -60Z',ivory);
                    b.star(-9,-96,9,ivory,1.8,.51);
                    b.glow(-18,-58,35,33,col);
                }));
            });
            b.alpha(gate(t,.08,.16,.28,.41),()=>b.at(x,0,-aim,1,1,()=>rank(b,o.ticks||1,0,0,.92,true)));
            b.alpha(gate(t,.25,.31,.62,.79),()=>{
                const end=mix(x+1,144,snap(t,.27,.56)),w=gate(t,.25,.41,.56,.76);
                b.at(x,0,0,1,.4+w*.6,()=>{
                    const L=end-x,T=L*.22;
                    b.glow(42,0,139,77,violet,.84);
                    for(let j=0;j<2;j++)b.at(0,0,0,1,j?-1:1,()=>{
                        const col=j?cyan:rose;
                        b.glow(74,19,149,36,col,.68);
                        b.line([0,7,L,0,L-T,32,0,23],null,0,b.grad(0,5,0,37,pearl,col,col+'00'));
                        b.ribbon(u=>[u*L,(19+9*sin(t*24+u*6))*(1-rise(u,.71,1))],u=>2.15*sin(PI*u),pearl);
                        b.many(5,i=>{
                            const v=(i*.23+t*2.85)%1,h=30+seed(i*8)*24;
                            b.line([L*v*.68,h,L*v,h*.83],i%2?pearl:col,1.07);
                        });
                    });
                    b.line([0,-7,L-T,-14,L+5,0,L-T,14,0,7],null,0,b.grad(0,-13,0,15,cyan,white,white,ivory,pink));
                    b.glow(L-16,0,35,22,ivory,.74);b.star(L,0,8.4,pearl,1.28,.05);b.star(0,0,25,white,1.74);
                });
            });
            b.alpha(1-hit,()=>{
                b.oval(6,0,4+impact*47,impact*133,null,cyan,2);
                b.oval(0,0,2+impact*42,impact*113,null,ivory,1.22);
            });
            b.flare(part(t,.35,.92),0,0,'#ff38b0',1.83,1.58);
            b.sparks(hit,0,0,ivory,35,143,0,4.3,8);
            b.sparks(part(t,.4,1),2,0,cyan,16,112,PI,2.75,0);
        });
        b.alpha(gate(t,.355,.45,.57,.83),()=>jewel(b,0,0,impact*66,t*.74));
    }
    register({ishRay:1170},stargate,starGlows);


    // 星环的背弧先画，星球遮住后方的环区牌，再绘前弧。同批入环几张，便有几张牌掠过前景。
    function starRing(b,key,t,o){
        const n=min(13,max(1,Math.round(abs(o.ticks||1)))),arrive=snap(t,0,.43),collapse=rise(t,.71,1);
        sky(b,t,.83,8);
        const tilt=-.57+.34*t,scale=.45+arrive*.55-.36*collapse,spin=-.91+t*4.9-.75*(1-arrive);
        galaxy(b,t*1.45,tilt,.68,scale,.94);
        function ring(front){
            b.at(0,0,tilt,scale,scale,()=>{
                const start=front?0:PI,rx=107,ry=34+9*sin(PI*t);
                const band=b.grad(-110,0,110,0,cyan,blue,white,pink,rose);
                b.oval(0,0,rx,ry,null,band,2.85,0,start,start+PI);
                b.oval(0,0,rx+7,ry+5,null,ivory,.89,0,start,start+PI);
                b.oval(0,0,rx-9,ry-5,null,cyan,.63,0,start,start+PI);
                b.many(b.light?18:39,(i,a)=>{
                    const q=a+spin*.54;
                    if((sin(q)>0)!==front)return;
                    const x=cos(q)*(rx+6),y=sin(q)*(ry+5);
                    if(i%7===0)b.star(x,y,4.7,ivory,1.48,tilt);
                    else b.oval(x,y,.63+seed(i),.9,i%2?pearl:cyan);
                });
                b.many(n,(i,a)=>{
                    const q=a+spin,z=sin(q);
                    if((z>0)!==front)return;
                    const u=rise(t,.02+.008*i,.32+i*.012);
                    const x=rx*cos(q),y=ry*z+(1-u)*68;
                    const s=(1+.25*z)*min(1.1,7/n+.38);
                    b.alpha(u,()=>{
                        b.arc(0,0,rx,ry,q-min(1.45,5/n),q,2.3,pearl);
                        b.glow(x,y,33,32,i%2?rose:blue);
                        plaque(b,x,y,s,tilt*-.71+.35*cos(q),i%2);
                    });
                });
            });
            b.at(0,0,.88-.24*t,scale,scale,()=>{
                const q=4.84-t*6.3;
                b.oval(0,0,79,23,null,pink,1.32,0,front?0:PI,front?PI:tau);
                if((sin(q)>0)===front){
                    b.arc(0,0,79,23,q+1.73,q,1.47,ivory);
                    globe(b,79*cos(q),23*sin(q),9+3*sin(q),t,true);
                }
            });
        }
        ring(false);
        globe(b,0,0,45*scale,t);
        jewel(b,0,0,30*scale,.17-t*.5,6);
        ring(true);
        b.flare(part(t,.08,.37),-34,-28,cyan,.58,.35);
        b.flare(part(t,.57,.89),38,5,rose,.6,-.45);
    }
    function twinCore(b,key,t,o){
        const seal=key==='ishSeal',n=min(13,max(1,Math.round(abs(o.ticks||1))));
        const pull=rise(t,0,.53),implode=seal?rise(t,.22,.67):0;
        const q=part(t,.42,.96),R=1-implode*.43,turn=t*2.1;
        sky(b,t,.91,seal?21:4);
        galaxy(b,-turn,.3,.84,R,1);
        b.at(0,0,0,R,R,()=>{
            b.oval(0,0,69,69,null,rose,1.8);
            b.oval(0,0,75,75,null,ivory,.85);
            b.many(2,i=>b.at(0,0,turn+PI*i,1,1,()=>{
                const col=i?cyan:pink,warm=i?blue:rose;
                b.arc(0,0,85,85,-1.78,1.33,2.1,col);
                b.arc(0,0,82,82,-1.23,.77,.72,pearl);
                b.alpha(1-implode,()=>{
                    b.p('M0 -62 C67 -62 85 30 18 59 Q48 30 9 8 Q-38 -16 0 -62Z',
                        b.grad(10,-65,44,60,pearl,col,warm,abyss),ivory,1.17);
                    b.p('M25 -51 Q79 -9 24 52 Q55 21 29 4Q49 -14 25 -51Z',warm);
                    b.p('M0 -62 Q72 -36 46 21 Q59 -18 0 -62Z',pearl);
                    globe(b,71*(1-pull),-35-7*(1-pull),18-6*pull,t,!!i);
                    b.star(56,-28,6.5,white,1.4,.37);
                });
            }));
            if(!seal)b.many(n,(i,a)=>{
                const d=101+8*(1-pull),u=a-.6*t-1.33,x=d*cos(u),y=d*sin(u);
                const color=i%2?pink:cyan;
                b.at(x,y,u,1,1,()=>{
                    b.glow(0,0,27,27,color);
                    b.p('M-13 0 L0 -7 16 0 0 7Z',abyss,ivory,1.3);
                    b.p('M-7 0 L0 -4 11 0 0 4Z',color);b.star(1,0,4,pearl,1.3);
                });
            });
            b.oval(0,0,22,22,abyss,gold,2);
            jewel(b,0,0,19+17*pull,-.35*t);
        });
        if(seal){
            const fade=part(t,.33,1);
            b.oval(-86*(1-implode),0,54*implode,54*implode,b.rad(0,0,54,'#010017',abyss,'#280342'),pink,1.8);
            b.alpha(implode,()=>{
                b.arc(0,0,55,55,-.84,2.46,2,ivory);
                b.oval(0,0,64,64,null,rose,1.04);
                b.at(0,0,-.62,1,1,()=>{
                    b.p('M-87 1 L-42 -4 0 0 -42 4Z M87 -1 L42 4 0 0 42 -4Z',ivory);
                    b.star(0,0,16,pink,1.6);
                });
                b.many(b.light?11:23,(i,a)=>{
                    const r=61+out(fade)*(21+53*seed(i+17));
                    b.at(r*cos(a),r*sin(a),a+fade*(i%5),1,1,()=>{
                        b.p('M-8 2 L4 -4 7 0 -3 4Z',i%2?blue:ruby,i%2?cyan:pink,.9);
                    });
                });
            });
        }else{
            b.flare(q,0,0,'#fb3aec',.74,-.3);
            b.sparks(q,0,0,ivory,16,112,.1,tau,0);
        }
    }
    function cast(b,key,t,o){
        const def=o.ticks<0,dir=def?-1:1,turn=dir*(-.28+t*.42);
        const pop=snap(t,.005,.36),fly=rise(t,.52,.92),s=(.18+.82*pop)*(1-.69*fly);
        const y=dir*(45*(1-pop)-98*fly);
        sky(b,t,.57,5);
        b.at(0,8,turn,1,1,()=>{
            b.many(2,i=>b.at(0,0,i*PI,1,1,()=>{
                const col=i?cyan:pink;
                b.glow(-38,3,67,65,i?blue:rose,.74);
                b.arc(0,0,83,72,t*4,t*4+2.93,2.45,col);
                b.arc(0,0,88,78,t*4,t*4+3.15,.64,ivory);
                b.star(83*cos(t*4),72*sin(t*4),8,pearl,1.63,.26);
                // 旋向相反的两侧星舰，舰首沿牌名变换的弧线切入。
                const hull=b.grad(-80,-47,-59,-3,white,col,i?blue:rose,abyss);
                b.p('M-93 7 Q-70 -17 -82 -49 L-61 -37 -27 -66 -47 -19 -60 -18Z',hull,gold,1.24);
                b.p('M-91 4 Q-67 -20 -79 -44 L-67 -36 -65 -17Z',b.grad(-73,-47,-79,-6,ivory,sun,pearl));
                b.p('M-65 -20 L-33 -59 -49 -23Z',abyss,ivory,.82);
                b.p('M-59 -25 L-39 -49 -50 -27Z',col);
                b.p('M-83 -63 L-73 -50 -81 -55 -88 -21Z',hull,gold,.85);
                b.p('M-52 -50 L-20 -74 -34 -58Z',col,ivory,.66);
                b.p('M-74 -22 L-62 -39 -57 -31 -68 -18Z',b.grad(-67,-40,-67,-18,pearl,col,abyss),ivory,.84);
                b.star(-66,-30,4+1.7*sin(t*11),pearl,1.38,.38);
                b.alpha(gate(t,.03,.22,.65,.87),()=>{
                    const a=1.1+dir*t*2;
                    b.arc(0,0,97,85,a,a+.79,1.27,col);
                    b.star(97*cos(a),85*sin(a),4.8,ivory,1.22,-.35);
                    if(!b.light)b.many(8,j=>{
                        const u=a+j*.09;
                        b.line([100*cos(u),87*sin(u),105*cos(u),91*sin(u)],gold,.87);
                    });
                });
            }));
            b.glow(0,y,64,99,def?blue:rose,.95);
            b.at(0,y,0,1,dir,()=>{
                b.line([-31*s,3,-45*s,58,0,123,45*s,58,31*s,3],null,0,b.grad(0,0,0,103,def?cyan:pink,'#871aff00'));
            });
            plaque(b,0,y,2.57*s,-turn*.3,!def);
            jewel(b,0,y,32*s,-turn);
        });
        b.flare(part(t,.17,.45),0,y,def?cyan:pink,.64,.08);
        b.sparks(part(t,.29,.99),0,9,def?cyan:ivory,18,106,dir*1.57,1.85,0);
    }
    register({orbit:1390},starRing,starGlows);
    register({ishCore:990,ishSeal:820},twinCore,starGlows);
    register({ishCast:795},cast,starGlows);


    // 冠冕的细金框、背侧星角、两层翎片和前端的切面宝石。
    function crown(b,x,y,s,open=1){
        b.at(x,y,0,s,s,()=>{
            const metal=b.grad(-24,-46,0,28,pearl,'#ffc86c','#bd501e','#ffde8b',pearl);
            const edge=b.grad(0,-67,0,18,pearl,gold,'#fc7721',sun);
            b.glow(0,0,97,56,'#f14388',.72);
            b.oval(0,13,52,15,abyss,sun,2);
            for(let i=0;i<2;i++)b.at(0,0,0,i?-1:1,1,()=>{
                const col=i?cyan:pink,base=i?blue:rose;
                b.at(21,3,.48*(1-open),.58+.42*open,1,()=>{
                    b.glow(38,-13,57,53,base,.65);
                    b.p('M4 2 Q45 3 96 -57 Q84 -20 59 -10 L72 -13 Q53 4 37 8 L50 9 Q31 21 7 16Z',
                        b.grad(56,-54,32,19,col,base,abyss),gold,1.34);
                    b.p('M8 10 Q53 -2 91 -49 Q69 -14 44 -5 L60 -8 Q40 7 8 10Z',metal);
                    b.p('M14 13 Q41 9 57 0 Q40 13 14 13Z',col);
                    b.star(90,-48,6.46,pearl,1.67,.49);
                });
                b.p('M7 13 Q29 -16 29 -47 L39 -12 61 -39 49 14 9 20Z',metal,ivory,1.36);
                b.p('M21 8 L28 -29 35 -7 52 -25 45 3Z',b.grad(35,-28,38,7,col,base,abyss),ivory,1.09);
                b.p('M8 10 Q27 4 52 1 L48 18 Q27 23 0 27Z',metal,ivory,1.04);
                b.p('M18 18 Q29 13 48 11 L44 15 21 21Z','#953f0f');
                b.p('M31 11 L38 5 45 9 39 16Z',base,pearl,1.14);
                b.p('M23 -43 L29 -58 35 -43 29 -38Z',col,ivory,1.14);
                b.star(60,-38,9,ivory,1.2,.24);
                b.star(38,8,3.57,pearl,1.4);
            });
            b.p('M0 -67 L18 -12 33 -3 0 36 -33 -3 -18 -12Z',edge,ivory,1.66);
            b.p('M0 -50 L11 -10 23 -3 0 27 -23 -3 -11 -10Z',b.grad(0,-39,0,32,ruby,abyss,'#890e5e'),ivory,1.4);
            b.p('M0 -35 L12 -3 0 19 -12 -3Z',b.grad(-7,-25,5,18,pearl,pink,rose,ruby,gold),ivory,1.17);
            b.p('M0 -29 L0 15 -9 -4Z','#ffafbf');
            b.star(0,-7,12,pearl,1.41,.1);b.star(0,-66,7.6,pearl,1.75);
        });
    }
    // 额星下的两道金瞳随神核收缩。虹膜绕各自的瞳心转动，上下睑给光丝做裁剪。
    function gaze(b,t,g){
        const open=rise(t,.169,.305),iris=rise(t,.211,.354),lift=.81+.249*g+.018*rise(t,.33,.46);
        b.at(0,-23+g*4,-.092,lift,lift,()=>{
            b.oval(0,-4,140,97,b.rad(0,-6,131,'#08011e','#100328','#1b062ee6','#0e022000'));
            b.oval(0,-34,115,61,b.rad(0,-58,105,'#311045','#100425','#11052600'));
            b.glow(0,-46,112,72,'#661c7f',.46);
            for(let i=0;i<2;i++)b.at(0,0,0,i?-1:1,1,()=>{
                const col=i?cyan:pink,base=i?blue:rose;
                const fringe=b.grad(41,-81,85,61,col,base,'#421b6900'),silk=b.grad(24,-91,59,9,'#462261','#1d0d3c','#08011e','#130328');
                b.glow(81,-7,85,83,base,.58);
                // 星云勾边的长发、侧角与偏折的碎光
                b.p('M-5 -87 C40 -113 97 -94 119 -56 Q108 -66 96 -65 Q141 -38 136 21 Q128 -16 103 -27 C128 5 98 38 116 73 Q85 55 91 10 Q88 25 72 32 C96 -9 94 -82 -5 -63Z',silk);
                b.p('M1 -90 Q75 -115 118 -56 Q106 -65 96 -65 C119 -50 137 -22 136 15 M104 -24 C128 5 98 38 116 73 Q85 55 91 10',null,fringe,1.17);
                b.p('M102 -45 Q132 -18 126 39 Q125 1 112 -15 Q120 13 103 44 Q114 10 102 -45Z',b.grad(92,-40,116,55,base,abyss,base+'00'));
                b.p('M79 -53 Q121 -72 132 -108 Q134 -71 97 -37 L118 -44 Q101 -27 74 -28Z',b.grad(98,-85,107,-27,base,abyss,base),col,.95);
                b.p('M84 -50 Q116 -66 128 -93 Q118 -62 98 -48Z',b.grad(95,-83,102,-44,base,pearl,col));
                b.p('M4 -87 C35 -93 78 -93 83 -64 Q87 -35 112 -23 Q83 -25 66 -42 Q66 -26 81 -8 Q52 -21 46 -47 Q45 -21 26 -11 Q39 -42 24 -67Z',silk);
                b.p('M8 -86 Q37 -90 59 -50 Q48 -76 35 -80 Q68 -74 75 -49 Q65 -91 8 -86Z',b.grad(7,-84,51,-39,'#16063100',base+'70',col+'21'));
                b.p('M29 -75 Q52 -28 76 -13 Q48 -32 29 -75Z M69 -71 Q78 -36 109 -25 Q86 -37 69 -71Z',fringe);
                b.p('M17 -14 Q41 -38 78 -33 Q48 -34 17 -14Z',b.grad(10,-10,80,-33,'#861d43',col,base+'00'));
                b.p('M17 -10 Q34 -23 46 -22 M53 -25 Q80 -35 100 -24',null,b.grad(18,-11,90,-27,base+'00',base,base+'00'),.8);
                if(!b.light) b.many(24,j=>{
                    const x=24+seed(j+31)*70,y=-88+(x-22)*.22+seed(j*13)*30;
                    b.alpha(.51+.37*sin(j*3+t*19),()=>{
                        if(j%9===1)b.star(x,y,2.3+seed(j)*2,ivory,1.22,.32);
                        else b.oval(x,y,.35+.58*seed(j),.65,j%2?ivory:col);
                    });
                });
                const gap=.025+.975*open;
                b.at(55,5,-.082,1,gap,()=>{
                    const aperture='M-36 5 C-27 -11 -4 -30 34 -12 C30 6 12 23 -11 17 Q-26 14 -36 5Z';
                    const c=b.c;
                    b.glow(-1,0,58,46,'#ff8932',.67);
                    b.p(aperture,b.grad(0,-24,0,21,'#2f0228','#ce673a','#ffedb3','#ffad4c'),ivory,.81);
                    c.save();c.clip(curvePath(aperture));
                    c.scale(1,1/gap);
                    b.at(-1,-2,(i?1:-1)*t*.52,1,1,()=>{
                        b.oval(0,0,21.3,21.6,b.rad(0,1,21.5,'#fff777','#ffd43f','#ed6720','#ffca2f','#7c170c'),abyss,1.45);
                        b.oval(0,0,18.8,19.5,null,'#ff8f24',.74);
                        b.many(b.light?16:44,(j,a)=>{
                            const r=8+seed(j)*7,d=16+seed(j*11.3+17)*4.8;
                            b.line([cos(a)*r,sin(a)*r,cos(a+.043)*d,sin(a+.043)*d],j%3?'#fff695':'#bc360e',.58+.55*seed(j*.3));
                        });
                        b.oval(0,0,10.5,10.5,b.rad(0,0,10.5,'#ffe369','#ff9548','#d25113'),ivory,.85);
                        b.oval(0,0,6.7-2.6*iris,9,'#8b0e25');
                        b.star(0,0,5+iris*4.5,ivory,1.31,-.09);
                    });
                    b.p('M-34 -25 L36 -25 34 -8 Q0 -18 -36 6Z',b.grad(0,-19,0,2,'#2c021acf','#85211100'));
                    b.oval(-11,-9,3,2.4,white);b.oval(-6,-13,1.51,1.23,pearl);
                    b.star(11,9,4.14,pearl,1.34,.31);
                    c.restore();
                    b.p('M-38 8 C-28 -14 -6 -26 23 -19 Q38 -15 47 -27 L43 -18 53 -22 44 -14 51 -15 Q45 -10 33 -8 C9 -24 -20 -17 -38 8Z',b.grad(-3,-24,4,5,'#06021e','#4d0d30',abyss));
                    b.p('M-26 12 Q3 30 24 9 Q20 15 12 18 L15 21 8 19 Q-9 24 -26 12Z','#37112d');
                    b.p('M-26 12 Q-1 27 21 12',null,gold,.82);
                });
                b.glow(54,3,54,36,'#ff8312',open*.46);
                b.glow(54,3,78,4.6,sun,iris*(.45+.48*rise(t,.34,.47)));
                b.star(54,3,iris*5.2,ivory,1.53,-.05);
                b.at(0,0,.03*sin(12*t+i),1,1,()=>{
                    b.p('M52 -79 Q81 -64 78 -36 Q72 -8 87 8 Q68 -4 68 -33 C66 -11 43 -2 40 0 Q62 -21 55 -49 Q55 -25 29 -13 Q55 -36 42 -69Z',b.grad(43,-81,57,2,'#2a0e4500','#190628','#07021e'));
                    b.p('M53 -71 Q72 -40 45 -4 Q75 -34 53 -71Z M74 -58 Q67 -25 85 4 Q73 -11 74 -58Z',fringe);
                    b.p('M81 -53 C94 -20 72 2 91 35 Q80 11 94 -19 Q91 -6 100 13 Q98 -41 81 -53Z',b.grad(76,-48,89,24,'#18072300',abyss,'#251038'));
                    b.p('M88 -44 Q97 -9 86 4',null,fringe,.86);
                });
            });
            b.p('M-22 -86 Q-9 -102 7 -105 Q-1 -100 -6 -91 Q4 -99 29 -93 Q7 -92 0 -78 Q-9 -91 -22 -86Z',
                b.grad(0,-102,0,-78,'#743a8f','#270e45','#210b3a00'));
            b.p('M-12 -87 Q-8 -101 7 -105 M3 -89 Q11 -96 36 -93',null,b.grad(-14,-99,32,-96,blue,'#cca0ff',rose+'11'),.85);
            b.oval(0,-44,35,16,null,gold,.67,.21);
            b.oval(0,-44,23,24,b.rad(0,-44,24,'#5a1256',abyss,'#2b0c38'),sun,.7);
            jewel(b,0,-44,21+iris*5.7,t*.28,6);
            b.star(0,-44,6+6*iris,ivory,1.45);
            b.star(-32,-52,3.1,ivory,1.33);
        });
    }
    function nova(b,key,t){
        const descend=rise(t,0,.29),join=rise(t,.29,.54),reveal=gate(t,.075,.225,.47,.553);
        const q=part(t,.506,.95),boom=out(q),after=rise(t,.524,.683);
        sky(b,t,1,2+24*boom);
        b.glow(0,13,157,149,violet,.26+boom*.5);
        galaxy(b,t*1.72,-.28,.91-join*.5+.31*boom,1-.58*join+boom*.86,.92);
        b.alpha(reveal,()=>gaze(b,t,descend));
        b.alpha(1-after,()=>b.at(0,67*descend-44*join,0,1,1,()=>{
            galaxy(b,-t*3,.06,.27,.97-.27*join,.84);
            for(let i=0;i<2;i++)b.at(0,0,0,i?-1:1,i?-1:1,()=>{
                const d=(114-52*descend)*(1-join),h=52*(1-descend);
                const a=PI*(.84*join+.2*descend-.12),x=d*cos(a),y=22*sin(a)-h;
                const col=i?cyan:pink;
                b.arc(0,-h,d,22,a-2,a,2.8,col);
                b.glow(x,y,56,53,i?blue:rose,.9);
                globe(b,x,y,21-5*join,t,!!i);b.star(x-5,y-14,6,pearl,1.45);
            });
            b.alpha(gate(t,.06,.18,.39,.53),()=>b.at(0,0,0,1,1,()=>{
                b.oval(0,0,88,25,null,ivory,1);
                b.oval(0,0,95,28,null,cyan,.76);
                jewel(b,0,0,21+22*join,t*1.8);
            }));
        }));
        b.alpha(gate(t,.37,.526,.604,.76),()=>{
            b.many(b.light?8:18,(i,a)=>{
                const r=112+seed(i+33)*33;
                b.at(0,17,a+t*.27,1,1,()=>{
                    const col=i%2?pink:cyan;
                    b.line([0,0,-3,-r*.72,0,-r,2,-r*.71],null,0,b.grad(0,-r,0,0,col+'00',col,white));
                });
            });
            b.glow(0,16,92,103,'#d93bfd',1);b.glow(0,16,139,18,ivory,.85);
            b.star(0,16,56,pearl,1.92,.06);
        });
        if(q){
            b.alpha(1-q,()=>{
                b.oval(0,12,boom*157,boom*72,null,cyan,1.55,-.18);
                b.oval(0,12,boom*136,boom*124,null,ivory,1.35);
                b.oval(0,12,boom*115,boom*111,null,pink,.89);
            });
            b.sparks(q,0,14,ivory,47,155,0,tau,0);
            b.sparks(part(t,.55,.93),0,12,cyan,26,141,.33,tau,2);
            b.flare(part(t,.51,.81),0,13,'#fc5adf',2.14,-.18);
        }
        const ascend=snap(t,.56,.785),end=rise(t,.82,1);
        b.alpha(ascend,()=>{
            const scale=(.4+.6*ascend)*(1+.13*end);
            b.at(0,17,0,scale,scale,()=>{
                b.oval(0,0,83,83,null,gold,1.4);b.oval(0,0,88,88,null,ivory,.72);
                b.many(8,(i,a)=>b.at(0,0,a+.64*t,1,i%2?.84:1,()=>{
                    b.p('M0 -130 L6 -85 0 -57 -6 -85Z',b.grad(0,-130,0,-57,ivory,i%2?pink:cyan,abyss),ivory,.72);
                    b.star(0,-86,6,white,1.72,.44);
                }));
                globe(b,0,0,55,t);
                jewel(b,0,0,63+sin(t*12)*3,t*.43);
                crown(b,0,6-67*ascend,.87,ascend);
                b.flare(part(t,.68,.96),0,-74,sun,.79,-.16);
            });
        });
    }
    register({nova:2400},nova,starGlows);


    function sovereign(b,key,t,o){
        const emerge=snap(t,.012,.41),lift=rise(t,.59,.99);
        if(key==='ishCrown'){
            sky(b,t,.82,9);
            galaxy(b,1.6*t,-.04,.63,1,.87);
            b.at(0,54*(1-emerge)-29*lift,0,.54+.46*emerge,.54+.46*emerge,()=>{
                b.glow(0,-8,120,96,'#b73dff',.73);
                b.oval(0,6,81,81,null,ivory,.88);
                b.oval(0,6,76,76,null,sun,.66);
                b.many(10,(i,a)=>{
                    const q=a+t*.68;
                    b.arc(0,6,85,85,q,q+.54,1.3,i%2?pink:cyan);
                    b.star(83*cos(q),6+83*sin(q),i%2?4:6,ivory,1.36,q);
                });
                b.oval(0,33,75,17,null,sun,1.8);
                crown(b,0,-2,1.09,emerge);
                b.alpha(emerge,()=>jewel(b,0,53,13+4*emerge,.54*t,6));
            });
            b.flare(part(t,.28,.66),0,-12,gold,1,-.063);
            b.sparks(part(t,.32,1),0,2,ivory,26,126,-1.56,5.2,-6);
        }else if(key==='ishGuard'){
            // 金色护甲沿武将牌两侧合拢，保留中部的人像和状态信息。
            b.at(0,8,0,1,1,()=>{
                for(let i=0;i<2;i++)b.at(29*(1-emerge)*(i?-1:1),0,0,i?-1:1,1,()=>{
                    const col=i?cyan:pink,base=i?blue:rose;
                    const edge=b.grad(63,-96,52,107,pearl,gold,'#cf5b25',ivory);
                    b.glow(66,19,54,112,base,.66);
                    b.p('M0 82 Q76 61 69 -39 L91 -67 Q92 71 0 109Z',
                        b.grad(33,-45,92,4,'#16072700',abyss,base),edge,2.34);
                    b.p('M0 97 Q67 57 78 -39 Q80 64 0 101Z',edge);
                    b.p('M56 45 Q79 3 68 -51 L94 -84 84 -4 94 -18 Q82 23 56 45Z',edge,ivory,1.27);
                    b.p('M72 11 L75 -50 87 -68 80 -19Z',b.grad(76,-57,79,12,col,base,abyss),ivory,1);
                    b.p('M7 79 Q30 67 42 57 L23 85Z',col,pearl,.81);
                    b.p('M67 30 Q93 -4 100 -46 Q103 7 74 47 L84 23 Q65 49 52 54Z',b.grad(82,-48,80,45,col,base,abyss),gold,1.22);
                    b.p('M87 5 Q96 -13 99 -36 Q96 7 73 31Z',ivory);
                    b.p('M29 80 Q56 64 75 42 L65 63 Q43 84 22 90Z',edge,ivory,.91);
                    b.p('M45 58 L60 29 64 43 53 57Z',b.grad(50,26,58,57,ivory,base,abyss),gold,1.23);
                    b.p('M61 33 L62 45 48 55Z',col);
                    b.star(57,45,4+2*sin(t*13),ivory,1.41,.47);
                    b.alpha(gate(t,.15,.39,.59,.93),()=>{
                        b.arc(0,0,103,110,-.83,1.46,1.62,col);
                        b.star(83,-42-23*t,9.3,ivory,1.31,.2);
                    });
                });
                b.glow(0,83,78,44,'#cf5b35',.72);
                b.at(0,109-emerge*29,0,1,1,()=>{
                    b.p('M0 -31 L32 -10 22 13 0 36 -22 13 -32 -10Z',b.grad(0,-26,0,29,'#762774',abyss,'#082789'),gold,2.4);
                    b.p('M0 -26 L24 -9 16 11 0 30 -16 11 -24 -9Z',null,ivory,.88);
                    jewel(b,0,-2,23,.11,6);
                });
                b.flare(part(t,.2,.66),0,76,gold,.74,-.05);
            });
        }else if(key==='ishRefill'){
            const n=min(13,max(1,Math.round(abs(o.ticks||1))));
            b.at(0,82,0,1,1,()=>{
                b.glow(0,0,116,53,violet,.75);
                b.arc(0,-9,108,29,.07,3.07,1.7,sun,.02);
                b.arc(0,-16,96,38,.17,2.9,1,cyan,-.02);
                b.many(n,i=>{
                    const v=(i-(n-1)/2)*min(.32,1.97/n);
                    const q=part(t,.018+i*.15/n,.88+i*.1/n);
                    if(!q||q>=1)return;
                    const u=snap(q,0,.49),x=115*sin(v)*u,y=32-43*u+57*(1-cos(v))-43*rise(q,.65,1);
                    const s=(.51+.43*u)*min(1,5.6/n+.22);
                    b.alpha(gate(q,0,.15,.68,1),()=>{
                        b.glow(x,y,25,32,i%2?rose:blue);
                        plaque(b,x,y,s,v,!!(i%2));
                        b.star(x+7,y-13,5,ivory,1.54);
                    });
                });
                b.sparks(part(t,.15,.87),0,24,ivory,16,82,-1.57,3.41,-4);
            });
        }else{
            const v=part(t,0,.79),a=PI*(1.15+v*.74),x=88*cos(a),y=75*sin(a)-13;
            b.at(0,0,-.08,1,1,()=>{
                b.arc(0,-13,88,75,a-1.06,a,2.75,pink);
                b.arc(0,-13,93,80,a-1.28,a-.07,.9,ivory);
                b.glow(x,y,44,43,rose,.86);
                b.star(x,y,13,ivory,1.52,.28);
                b.many(7,(i,q)=>{
                    const k=a-.14*i,xx=88*cos(k),yy=75*sin(k)-13;
                    b.oval(xx,yy,1.41-.14*i,1.47-.14*i,i%2?cyan:pearl);
                });
            });
            b.alpha(rise(t,.1,.32),()=>{
                b.at(0,-65-9*emerge-18*lift,0,1,1,()=>{
                    b.glow(0,0,77,37,violet,.68);
                    b.oval(0,0,48,14,null,ivory,1.05,-.11);
                    rank(b,o.ticks||1,0,0,.67);
                    b.star(-34,5,6,cyan,1.56,.22);
                    jewel(b,37,-4,12,.6*t,6);
                    b.flare(part(t,.27,.61),33,-9,ivory,.49,-.14);
                });
            });
        }
    }
    register({ishCrown:1060,ishGuard:885,ishRefill:780,ishGleam:680},sovereign,starGlows);


}

