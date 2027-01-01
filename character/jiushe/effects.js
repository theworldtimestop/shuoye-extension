import { lib, game, _status } from "noname";
import { track } from "./state.js";
import { artScale, render, duration, tracks } from "./art.js";
import { cardGifts, composeGift } from "./gifts.js";
import { queueSeatFx } from "../fxWarmup.js";
import { purpleStamp, purpleImpact } from "./arcana.js";
import { meteorImpact, primeMeteor, flashMeteor, warmMeteor } from "./celestial.js";

// 只广播角色和可序列化的数值，由每台机器根据自己的座次和缩放定位。
let layer, surface, raf, mountedView, frameTime=0;
const shots=[];
// 与灭霸的宝石一样，只等飞行的 440ms。尾光沿用原来的时长，不占用结算。
const meteorFlight=440;
let primed=false, queued=false, lightUntil=0, lateFrames=0, thin=false;
// 参照无限手套的做法，在打出苍后的空闲时间准备茈。没有苍的对局不占这份缓存。
function primePurple(wave){
    if(primed||queued)return;
    queued=true;
    const work=()=>{
        queued=false;
        if(!active(wave))return;
        primed=!!purpleStamp();
    };
    if(typeof requestIdleCallback==="function")requestIdleCallback(work,{timeout:200});
    else setTimeout(work,32);
}
let reducedMotion;
const reduced=()=>(reducedMotion??=globalThis.matchMedia?.("(prefers-reduced-motion: reduce)"))?.matches;
// 旧设特效默认播放，现版五条悟与 iF 仍沿用本体动画和减少动态效果设置。
const active=wave=>!document.hidden&&(!wave?.modern||(lib.config.animation!==false&&!reduced()));
const slow=()=>lib.config.low_performance || reduced();
// 孙悟空的变牌和金箍棒各自预绘。万我与他共用金箍棒。
const readyCards=new Set(),queuedCards=new Set();
function primeCard(key,wave){
    if(readyCards.has(key)||queuedCards.has(key)||!active(wave))return;
    queuedCards.add(key);
    if(key==="staffGain"){
        const icon=new Image();
        icon.decoding="async";
        icon.src=lib.assetURL+"extension/朔夜/image/card/syjs_jingubang.png";
        icon.decode?.().catch(()=>{});
    }
    const warm=()=>{
        queuedCards.delete(key);
        if(readyCards.has(key)||!active(wave))return;
        const sheet=document.createElement("canvas"),thumb=document.createElement("canvas");
        sheet.width=sheet.height=160;thumb.width=thumb.height=36;
        const pen=sheet.getContext("2d");
        if(!pen)return;
        pen.setTransform(.4,0,0,.4,-112,-32);
        render(pen,{w:960,h:560,key,style:"syjs_jingubang",a:[648,329],b:[648,329],t:.46,low:slow()});
        thumb.getContext("2d")?.drawImage(sheet,0,0,36,36);
        readyCards.add(key);
    };
    if(typeof requestIdleCallback==="function")requestIdleCallback(warm,{timeout:320});
    else setTimeout(warm,key==="staffGain"?50:25);
}
// 万我的嵌图既有本包技能画笔，也有独立绘制的军刀、手套等。使用实战画笔逐帧准备，
// 共用同一构图的两种装备只画一次。不创建实体牌，不加载整池立绘，不推进随机数。
function* primeGifts(pen,thumb,low){
    const seen=new Set(["staff"]);
    const paint=lib.shuoyeArt?.paint;
    for(const [style,{scene}] of Object.entries(cardGifts)){
        if(seen.has(scene))continue;
        seen.add(scene);
        pen.setTransform(1,0,0,1,0,0);
        pen.clearRect(0,0,192,192);
        if(scene.startsWith("sy:")&&paint){
            // 技能印花共用外框，只准备内层笔刷，避免为每张牌重复生成边框和粒子。
            pen.setTransform(.5,0,0,.5,96,96);
            paint(pen,scene,.5,{inline:true,light:low,lean:low,angle:-.55});
        }else{
            pen.setTransform(.5,0,0,.5,-144,-48);
            render(pen,{w:960,h:560,key:"wanwoCard",style,paint,a:[648,329],b:[648,329],t:.46,low});
            readyCards.add("wanwoCard");
        }
        thumb.drawImage(pen.canvas,0,0,32,32);
        yield;
    }
}
export function primeStaff(modern=false){
    // 支持合成动画的客户端只构建实际抽中的牌，不在首轮排队预绘整个牌池。
    if(modern&&canFly())return;
    const wave=modern?{modern:true}:0;
    primeCard("staffGain",wave);
    if(!modern)return primeCard("transform",wave);
    const warm=()=>queueSeatFx("shuoye_sp_shuoye",primeGifts);
    if(lib.shuoyeSkillArtReady)lib.shuoyeSkillArtReady.then(warm);
    else warm();
}
const position=t=>t?.dataset?.position;
const seen=(el)=>el?.isConnected&&el.clientWidth>1;
function anchor(p,box){
    const avatar=p?.node?.avatar;
    const el=seen(avatar)?avatar:p;
    if(!seen(el))return [box.width*.5,box.height*.45];
    const rect=el.getBoundingClientRect();
    return [rect.left+rect.width*.5-box.left,rect.top+rect.height*.48-box.top];
}
// 同灭霸的宝石一样，按实际落点分配画布。半径用画笔的 960×560 坐标，包含尾光。
// 只缩小需要合成的矩形。画笔仍使用整桌坐标，跨座位的轨迹和角色大小不变。
const aroundSource={
    genius:228,swap:214,trust:260,block:260,morph:305,flood:250,u:268,ascend:346,
    limit:416,infinity:416,octet:375,return:375,together:390,restore:390,dream:306,
    paradise:368,dawn:405,
};
const aroundTarget={craft:242,adapt:240,grudge:278,tears:313,reflect:305,petal:385,eye:314,summon:485};
const acrossSeats={
    equal:232,grotto:242,machine:298,seal:274,river:302,yin:285,wind:296,luo:306,
    before:266,after:266,winter:392,border:385,
};
const remoteSparks=new Set(["swap","river","grudge","wind","luo","dream","reflect","octet","return",
    "together","restore","winter","petal","border","summon","paradise"]);
function seatFrame(s,box){
    const key=s.key,r=aroundSource[key]||aroundTarget[key]||acrossSeats[key];
    if(!r)return;
    const {width:w,height:h}=box;
    const old=s.view;
    // 交换座位时重取落点，平时只看座号，避免逐帧触发布局计算。
    if(old&&old.box.width===w&&old.box.height===h&&old.source===position(s.p)&&
        s.ts.every((p,i)=>old.seats[i]===position(p)))return old;
    const a=anchor(s.p,box),targets=s.ts.map(p=>p===s.p?a:anchor(p,box)),b=targets[0]||a;
    // 画布只随笔触半径收缩，座位之间的距离保持不变。与 stage 使用相同的倍率。
    const z=Math.min(1.8,Math.max(.48,Math.min(w/960,h/560)))*artScale({key,modern:s.wave?.modern,style:s.wave?.style});
    let left=w,right=0,top=h,bottom=0;
    function include([x,y],radius){
        const d=Math.ceil(radius*z)+3;
        left=Math.min(left,x-d);right=Math.max(right,x+d);
        top=Math.min(top,y-d);bottom=Math.max(bottom,y+d);
    }
    if(key==="equal"){
        // 墨录的墨圈和玉衡只在两人中点，两端只有半径 63 的光环和弯曲的连线。
        include(a,74);include(b,74);
        include([(a[0]+b[0])/2,(a[1]+b[1])/2],r);
    }else{
        if(!aroundTarget[key])include(a,r);
        if(!aroundSource[key])include(b,r);
    }
    // 符蛊逐个送符。水镜、星翼等在其他目标处另有火花。
    if(key==="seal"||remoteSparks.has(key)){
        for(let i=aroundSource[key]?0:1;i<targets.length;i++)include(targets[i],key==="seal"?160:112);
    }
    left=Math.max(0,Math.floor(left));top=Math.max(0,Math.floor(top));
    const width=Math.min(w,Math.ceil(right))-left,height=Math.min(h,Math.ceil(bottom))-top;
    if(width<=0||height<=0)return;
    return s.view={a,targets,box,left,top,width,height,source:position(s.p),seats:s.ts.map(position)};
}
// 孙悟空的近景共用一块画布，连播时不在头像和全屏之间反复更换尺寸。
function staffBox(s,mount=true){
    const node=seen(s.p.node?.avatar)?s.p.node.avatar:s.p;
    if(!seen(node))return;
    const r=node.getBoundingClientRect(),x=r.left+r.width*.5,y=r.top+r.height*.48;
    const size=Math.min(1.2,Math.max(.48,r.width/160));
    const side=(x<innerWidth/2?1:-1)*(s.monkey?42:90);
    const a=[480-side,280+(y<innerHeight/2?-1:1)];
    const width=s.monkey?696:580,height=540;
    const left=Math.round(x-(width/2-side)*size),top=Math.round(y-(height/2+a[1]-280)*size);
    if(mount){
        layer.style.width=width*size+"px";layer.style.height=height*size+"px";
        layer.style.transform="translate("+left+"px,"+top+"px)";
    }
    return {a,size,width,height};
}

// 万我的领牌和桌上的技能可以同时出现。每个持有者最多保留一份，
// 不进全屏技能画布，也不因别人的技能收尾而被一起清掉。
const flights=new Map();
let filmEpoch=0;
const canFly=()=>typeof document.documentElement?.animate==="function";
const seedOf=key=>[...key].reduce((a,c)=>(a*31+c.charCodeAt(0))&65535,71);
function flyGift(key,p,wave,fallback){
    const style=wave.style,ms=wave.ms||duration(key),queued=performance.now();
    const previous=flights.get(p);
    if(previous?.style===style&&queued-previous.queued<170)return;
    previous?.remove();
    let root,raf,timer,cancel,yielded=false;
    function remove(){
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        document.removeEventListener("visibilitychange",remove);
        cancel?.();
        root?.remove();
        if(flights.get(p)?.remove===remove)flights.delete(p);
    }
    function mountGift(frame){
        if(!active(wave)||!p.isConnected)return remove();
        // 有时开局的发牌仍在同一刷新周期内，帧时间戳甚至早于抽牌。只让出这一帧，结算照常。
        if(!yielded&&frame<queued){
            yielded=true;
            raf=requestAnimationFrame(mountGift);
            return;
        }
        try{
            // 游戏刚发起手牌时，等这一批 DOM 变更完成，再读一次座位。飞行期间不读布局。
            const face=p.node?.avatar;
            let rect=face?.getBoundingClientRect();
            if(!rect?.width||!rect.height)rect=p.getBoundingClientRect();
            if(!rect.width||!rect.height){remove();fallback();return;}
            const x=rect.left+rect.width*.5,y=rect.top+rect.height*.48;
            const size=Math.min(1.2,Math.max(.48,rect.width/160));
            const low=slow(),density=Math.max(.75,size*Math.min(window.devicePixelRatio||1,low?1:1.5));
            root=document.createElement("div");
            root.className="syjs-film";
            root.dataset.syGift=style;
            root.setAttribute("aria-hidden","true");
            root.style.cssText="position:fixed;z-index:11000;pointer-events:none;overflow:visible;transition:none;"+
                "width:0;height:0;left:"+x+"px;top:"+y+"px;transform-origin:0 0;transform:scale("+size+")";
            const view=composeGift(root,{
                style,ms,low,density,side:x<innerWidth/2?1:-1,vertical:y<innerHeight/2?1:-1,
                seed:seedOf(key),paint:lib.shuoyeArt?.paint,
            });
            const {flight,update}=view;
            cancel=view.cancel;
            document.documentElement.appendChild(root);
            flight.onfinish=remove;
            timer=setTimeout(remove,ms+300);
            if(!update)return;
            // 只更新展示阶段的局部画心。收牌期间完全交给合成器，不追赶漏帧。
            let last=0;
            const refreshGift=()=>{
                if(!active(wave)||!root.isConnected||!p.isConnected)return remove();
                const elapsed=flight.currentTime||0;
                if(elapsed>=ms*.61)return;
                if(elapsed-last>=(low?50:32)){
                    last=elapsed;
                    try{update(elapsed/ms);}
                    catch(error){console.warn("[朔夜] 万我牌面绘制失败",style,error);return;}
                }
                raf=requestAnimationFrame(refreshGift);
            };
            raf=requestAnimationFrame(refreshGift);
        }catch(error){
            remove();
            console.warn("[朔夜] 万我改用逐帧绘制",error);
            fallback();
        }
    }
    flights.set(p,{style,queued,remove});
    document.addEventListener("visibilitychange",remove);
    raf=requestAnimationFrame(mountGift);
}
export function stop(archiveOnly=false){
    if(!archiveOnly){
        filmEpoch++;
        for(const flight of flights.values())flight.remove();
    }
    if(archiveOnly){
        for(let i=shots.length-1;i>=0;i--)if(!shots[i].wave?.modern)shots.splice(i,1);
        if(shots.length)return;
    }
    clearStage();
}
function clearStage(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;shots.length=0;frameTime=0;lateFrames=0;thin=false;
    layer?.remove();
    layer=surface=mountedView=null;
}
function tick(now){
    raf=0;
    if(!shots.length || document.hidden || !layer?.isConnected || surface.isContextLost?.()){clearStage();return;}
    for(let i=shots.length-1;i>=0;i--){
        const s=shots[i];
        const limit=s.cue&&!s.landed?3600:s.ms;
        if(now-s.start>=limit||!active(s.wave))shots.splice(i,1);
    }
    if(!shots.length){clearStage();return;}
    const low=slow(),purple=shots.some(s=>s.key==="burst"),gap=now-frameTime;
    const first=shots[0],monkey=shots.every(s=>s.monkey);
    const crowded=monkey&&shots.length>1;
    const meteor=shots.some(s=>s.cue);
    const striking=meteor&&shots.some(s=>s.cue&&(s.landed?now-s.landed<100:Math.abs(now-s.start-s.ms*meteorImpact)<85));
    const interval=low?(striking?15:purple||meteor?31:40):(crowded||monkey&&thin?30:15);
    // 联机等待或录像暂停时，同一个未命中帧无需在每次刷新时重画。
    if((frameTime&&gap<interval)||(shots.length===1&&first.held&&!first.landed)){
        raf=requestAnimationFrame(tick);return;
    }
    // 连续两帧超出预算才降档。短暂连击不反复缩放画布，也不拉长演出或等待结算。
    if((purple||monkey||meteor)&&!low&&!thin){
        lateFrames=frameTime&&gap>(crowded?46:27)&&gap<220?lateFrames+1:0;
        if(lateFrames>=2)lightUntil=now+6000;
        if((purple&&shots.length>1)||now<lightUntil)thin=true;
    }
    frameTime=now;
    const local=first.local&&(shots.length===1||monkey&&shots.every(s=>s.local&&s.p===first.p))&&staffBox(first);
    // 命中时血条、标记和震动都在变化。沿用飞行末帧的坐标，不追着震动中的立绘跑。
    const fixed=shots.length===1&&first.landed&&first.frame;
    const box=local?null:fixed?.box||{left:0,top:0,width:innerWidth,height:innerHeight};
    const w=local?960:box.width,h=local?560:box.height;
    if(!w||!h){clearStage();return;}
    const view=!local&&shots.length===1&&seatFrame(first,box);
    if(!local&&mountedView!==view){
        layer.style.width=view?view.width+"px":"100vw";
        layer.style.height=view?view.height+"px":"100vh";
        layer.style.transform=view?"translate("+view.left+"px,"+view.top+"px)":"";
    }
    mountedView=local||view;
    // 限制高分辨率机器的总像素。连触发只复用一个画布和一条 RAF。
    // 跨座位的棍影仍按桌面坐标命中，限制实际分配的像素。降档时只减细节，不再重建画布。
    const limit=meteor ? (low?500000:1080000) : monkey ? (low?480000:860000)
        : purple||thin ? (low||thin?620000:1080000) : (low?940000:2750000);
    const width=local?local.width:view?view.width:w,height=local?local.height:view?view.height:h;
    const density=local ? local.size*Math.min(window.devicePixelRatio||1,low?1:1.25)
        : Math.min(window.devicePixelRatio||1,low||thin&&!monkey?1:1.5);
    const d=Math.min(density,Math.sqrt(limit/(width*height)));
    const wi=Math.round(width*d),hi=Math.round(height*d);
    if(layer.width!==wi)layer.width=wi;
    if(layer.height!==hi)layer.height=hi;
    surface.setTransform(1,0,0,1,0,0);
    surface.clearRect(0,0,wi,hi);
    surface.setTransform(d,0,0,d,local?(wi-w*d)/2:view?-view.left*d:0,local?(hi-h*d)/2:view?-view.top*d:0);
    // 自身引爆时，上下家可能也是下一处引爆点。每帧对同一座位只读取一次布局。
    const points=new Map();
    const point=p=>{
        if(local)return local.a;
        if(!points.has(p))points.set(p,anchor(p,box));
        return points.get(p);
    };
    for(let i=0;i<shots.length;){
        const s=shots[i];
        let t=(now-s.start)/s.ms;
        if(s.cue){
            const approach=meteorImpact-.012;
            s.held=!s.landed&&shots.length===1&&t>=approach;
            t=s.landed?Math.max(meteorImpact,t):Math.min(approach,t);
        }
        if(t>0){
            const cached=view||s.landed&&s.frame;
            const a=cached?cached.a:point(s.p),targets=cached?cached.targets:s.ts.map(point);
            if(s.cue&&!cached)s.frame={box,a,targets};
            surface.save();
            try{
                const shot={w,h,a,b:targets[0]||a,targets,key:s.key,n:s.n,pulses:s.pulses,style:s.wave?.style,t,low:low||thin&&(s.key==="burst"||s.monkey||!!s.cue)||shots.length>=3,seed:s.seed};
                // 跨座位的棍影加入时，近景仍保持同一尺寸和中心，不随整桌画布突然放大。
                if(!local&&s.monkey&&s.local){
                    const frame=staffBox(s,false);
                    if(frame){
                        surface.translate(a[0],a[1]);
                        surface.scale(frame.size,frame.size);
                        surface.translate(-frame.a[0],-frame.a[1]);
                        shot.a=shot.b=frame.a;shot.w=960;shot.h=560;shot.targets=[];
                    }
                }
                if(s.key==="wanwoCard")shot.paint=lib.shuoyeArt?.paint;
                if(s.cue&&!s.landed)warmMeteor(surface,shot);
                shot.modern=!!s.wave?.modern;
                render(surface,shot);
                if(layer.style.visibility==="hidden")layer.style.visibility="";
            }catch(error){
                console.error("[朔夜] 旧设演出 "+s.key,error);
                shots.splice(i,1);continue;
            }finally{surface.restore();}
        }
        i++;
    }
    if(shots.length)raf=requestAnimationFrame(tick);
    else clearStage();
}
// 一次广播给出所有座位。每项是 [自身的原始引爆值, 来自五条悟的余波]。
// 蓄力只等一次，计时与绘制帧、设备性能及客机回执无关。关闭特效的单机不额外等待。
async function charge(key,p,targets,amount,options,ms,point){
    const speed=lib.config.game_speed==="vvfast" ? .5 : (!_status.connectMode&&reduced() ? .55 : 1);
    const wave={...options,ms:ms*speed},at=performance.now()+wave.ms*point;
    emit(key,p,targets,amount,wave);
    if(!_status.connectMode&&(!active(wave)||(key==="nine"&&!shots.some(s=>s.cue===wave.cue))))return;
    const wait=at-performance.now();
    if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait));
}
export function showPurple(p,seats,modern=false){
    const powers=Array.from(seats.values());
    const wave=modern?{modern:true,style:"wide",powers}:{powers};
    return charge("burst",p,Array.from(seats.keys()),Math.max(...powers.map(([v])=>v)),wave,duration("burst"),purpleImpact);
}
export function smallPurple(p,target,n,paired=false){
    const style=paired?"paired":"bolt";
    return charge("violet",p,[target],n,{modern:true,style},paired?1080:1260,paired ? .5 : .525);
}
export function flyMeteor(p,target,n,cue){
    return charge("nine",p,[target],n,{cue},Math.round(meteorFlight/meteorImpact),meteorImpact);
}
function settleMeteor(cue,landed,p,ts,n){
    let i=shots.findIndex(s=>s.cue===cue);
    // 录像跳转、长时间询问或切回前台时，原画布可能已经回收。只续上落点。
    if(i<0&&landed&&ts[0]){
        queueShot("nine",p,ts,n,{cue,ms:meteorFlight/meteorImpact});
        i=shots.findIndex(s=>s.cue===cue);
    }
    if(i<0||shots[i].landed)return;
    if(!landed){
        shots.splice(i,1);
        if(!shots.length)clearStage();
        return;
    }
    // 血条刷新时只贴预绘的光核。下一次刷新跳过限帧，由命中帧接着画冲击环。
    const s=shots[i];
    s.landed=performance.now();
    s.ms=duration("nine")*(s.ms*meteorImpact/meteorFlight);
    s.start=s.landed-s.ms*meteorImpact;
    frameTime=0;
    const f=s.frame;
    if(f&&f.targets[0]&&surface)flashMeteor(surface,f.targets[0],f.box.width,f.box.height);
}
export function techniqueFx(key,p,t){
    emit(key,p,t,1,{modern:true,style:"technique",ms:key==="blue"?870:950});
}
function pulseList(targets,n,wave){
    return targets.map((_,i)=>{
        const [main,splash]=wave?.powers?.[i]||(i&&wave ? [0,n] : [n,0]);
        return {strength:main||splash,echo:!main,overlap:!!(main&&splash)};
    });
}
export function play(key,p,ts=[],n=1,wave=0){
    if(key==="nineHit"||key==="nineMiss"){
        if(wave?.cue)settleMeteor(wave.cue,key==="nineHit",p,ts,n);
        return;
    }
    // 第一轮可能早于技能画笔注册。只让该段演出等本端画笔，发牌不等待。
    if(key==="wanwoCard"&&lib.shuoyeSkillArtReady){
        const epoch=filmEpoch;
        lib.shuoyeSkillArtReady.then(()=>{
            if(epoch===filmEpoch)queueShot(key,p,ts,n,wave);
        });
        return;
    }
    queueShot(key,p,ts,n,wave);
}
function queueShot(key,p,ts,n,wave,compose=true){
    if(!active(wave)||!p||!document.body)return;
    if(compose&&wave?.modern&&(key==="wanwoCard"||key==="staffGain")&&cardGifts[wave.style]&&canFly()){
        flyGift(key,p,wave,()=>queueShot(key,p,ts,n,wave,false));
        return;
    }
    // 客机未必执行武将的技能 init，收到开局装备时也可预绘下一次煞变。
    if(key==="staffEquip"&&!wave?.modern)primeCard("transform",wave);
    const warmKey=key.startsWith("staff")?"staffGain":(key==="wanwoCard"||key==="transform"?key:null);
    const coldCard=warmKey&&!readyCards.has(warmKey);
    if(coldCard)readyCards.add(warmKey);
    if(key==="burst"||key==="blue"&&!wave?.modern)primePurple(wave);
    if(!layer?.isConnected){
        layer=document.createElement("canvas");
        layer.className="syjs-film";
        layer.setAttribute("aria-hidden","true");
        // 首帧完成前不合成空画布，尤其是联机开局同时领牌和装备时。
        layer.style.cssText="position:fixed;inset:0;width:100vw;height:100vh;z-index:11000;pointer-events:none;background:transparent!important;contain:strict;transition:none!important;visibility:hidden";
        // 本体可给 body 单独缩放。以视口为根，与武将的 getBoundingClientRect 坐标一致。
        document.documentElement.appendChild(layer);
        const near=!!(aroundSource[key]||aroundTarget[key]||acrossSeats[key]);
        surface=layer.getContext("2d",{alpha:true,willReadFrequently:near});
        if(!surface){clearStage();return;}
    }
    const now=performance.now(), targets=ts.filter(Boolean);
    const purple=key==="burst";
    const cue=key==="nine"&&wave?.cue;
    if(cue)primeMeteor();
    const dupe=!cue&&shots.find(s=>!s.cue&&s.key===key && p===s.p && (purple
        ? typeof wave==="number" && wave>0 && s.wave===wave && now-s.start<s.ms*.74
        : s.wave?.style===wave?.style && now-s.start<170));
    if(dupe && purple){
        // 兼容早期录像里同一波分多条记录的格式。
        dupe.pulses.push(...pulseList(targets,n,wave));
        dupe.ts.push(...targets);
        return;
    }
    if(dupe){
        dupe.ts=[...new Set([...dupe.ts,...targets])];dupe.n=n;
        dupe.view=null;
        return;
    }
    const seed=seedOf(key);
    const pulses=purple?pulseList(targets,n,wave):undefined;
    const ms=wave?.ms||duration(key)*(reduced() ? .55 : 1);
    const monkey=tracks.wukong.includes(key);
    const local=["staffEquip","staffReturn","staffGain","wanwoCard","transform","sage"].includes(key);
    shots.push({key,p,ts:targets,n,wave,ms,pulses,seed,start:now,local,monkey,cue});
    if(shots.length>(slow()?2:4))shots.shift();
    // 来不及预绘时，只把首次画布分配让给空闲帧。沿用原起始时间，发牌与结算继续进行。
    if(!raf&&coldCard){
        const launch=()=>{if(shots.length&&!raf)raf=requestAnimationFrame(tick);};
        if(typeof requestIdleCallback==="function")requestIdleCallback(launch,{timeout:48});
        else setTimeout(launch,20);
    }else if(!raf)raf=requestAnimationFrame(tick);
}
export function emit(key,source,target,n=1,wave=0){
    if(!source||_status.video)return;
    if(!wave?.modern)track();
    const ts=[...new Set((Array.isArray(target)?target:[target]).filter(Boolean))];
    const amount=Number(n)||1;
    game.broadcastAll(function(key,src,ts,amount,wave){
        lib.syjs?.play?.(key,src,ts,amount,wave);
    },key,source,ts,amount,wave);
    const data=[key,ts.map(position),amount];
    if(wave)data.push(wave);
    game.addVideo("syjsFilm",source,data);
}
export function replay(p,data){
    if(!data)return;
    const [key,seats,n,wave]=data;
    const ps=[...game.players,...game.dead];
    play(key,p,seats.map(i=>ps.find(t=>position(t)===i)),n,wave);
}
