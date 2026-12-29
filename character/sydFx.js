import {lib,game,ui} from "noname";
import {badgeCanvas,drawCrimsonHead} from "./crimsonHead.js";
let scene,burst,bgm,oldMusic;
function sound(name,loop=false){
    const a=new Audio(lib.assetURL+"extension/朔夜/audio/skill/syd_"+name+".mp3");
    a.volume=Math.max(0,Math.min(1,(Number(lib.config[loop?"volumn_background":"volumn_audio"]??8)/8)));
    a.loop=loop;
    a.play().catch(()=>{a.onerror?.()});
    return a;
}
function sequence(names){
    if(!names.length) return;
    const a=sound(names.shift());
    let done=false;
    a.onended=a.onerror=()=>{if(!done){done=true;sequence(names)}};
}
function layer(z, sky = false){
    const el=document.createElement("canvas");
    el.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:"+z;
    (ui.window || document.body).appendChild(el);
    const ctx=el.getContext("2d");
    if(!ctx){el.remove();return {run(){},stop(){}}}
    let frame=0,stopped=false,dirty=true,w=0,h=0;
    const start=performance.now();
    const resize=()=>{dirty=true};
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(resize):null;
    observer?.observe(el);
    window.addEventListener("resize",resize);
    function stop(){
        if(stopped)return;
        stopped=true;
        cancelAnimationFrame(frame);
        observer?.disconnect();
        window.removeEventListener("resize",resize);
        el.remove();
    }
    return {
        stop,
        run(draw,frameKey){
            let lastKey,nextDraw=0,nextMeasure=0;
            function paint(now){
                if(stopped||!el.isConnected)return stop();
                const t=Math.max(0,(now-start)/1000);
                const key=frameKey?.(t);
                const measure=dirty||now>=nextMeasure;
                if(measure){
                    dirty=false;nextMeasure=now+500;
                    const bounds=el.getBoundingClientRect();
                    const cap=lib.config.low_performance?(sky?850:1120):1650;
                    const scale=Math.min(1.4,devicePixelRatio||1,cap/Math.max(1,bounds.width,bounds.height));
                    w=Math.max(1,Math.round(bounds.width*scale));
                    h=Math.max(1,Math.round(bounds.height*scale));
                    if(el.width!==w||el.height!==h){el.width=w;el.height=h;lastKey=undefined}
                }
                if((key!==undefined&&lastKey===key)||(!measure&&now+1<nextDraw)){
                    frame=requestAnimationFrame(paint);
                    return;
                }
                nextDraw=Math.max(now,nextDraw)+1000/(lib.config.low_performance?(sky?24:30):sky?30:60);
                if(key!==undefined)lastKey=key;
                ctx.clearRect(0,0,w,h);
                ctx.save();
                const next=draw(ctx,w,h,t);
                ctx.restore();
                if(next&&!stopped)frame=requestAnimationFrame(paint);
                else stop();
            }
            frame=requestAnimationFrame(paint);
        }
    };
}
// Source GIF timing, packed into transparent 4 by 3 sheets.
let sheets;
function preloadCuts(){
    if(sheets)return;
    sheets=[3,2].map((count,type)=>Array.from({length:count},(_,i)=>{
        const img=new Image();
        img.decoding="async";
        img.src=lib.assetURL+"extension/朔夜/image/syd_fx"+type+"-"+i+".webp";
        return img;
    }));
}
// 在首次时删前低优先级加载并解码图集，保留同一批 Image 供 frameAt 使用。
function warmSydImages() {
    if (warmSydImages.star || lib.config.animation === false || typeof Image === "undefined") return;
    // 亮将后利用空闲帧先合成一次红王面甲和绯红光带。无需在伤害结算时现画。
    const prime = () => {
        if (!warmSydImages.star || document.hidden || lib.config.animation === false) return;
        const sample = badgeCanvas(48,48);
        const ctx = sample.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(kingBeam(), 0, 0, 48, 8);
        ctx.translate(24,24);
        drawCrimsonHead(ctx, 42, .5);
    };
    if (typeof requestIdleCallback === "function") requestIdleCallback(prime, { timeout: 130 });
    else setTimeout(prime, 24);
    preloadCuts();
    const star = new Image();
    star.src = (lib.assetURL || "") + "extension/朔夜/image/syd_starfield.gif";
    warmSydImages.star = star;
    for (const img of [star, ...sheets.flat()]) img.decode?.().catch(() => {});
}
// 在本机收到亮将或觉醒提示时预解码。无此武将的对局不加载五张时删图集。
lib.onover.push(()=>{
    sheets=undefined;
    warmSydImages.star=null;
});
function frameAt(g,type,index,x,y,w,h){
    const img=sheets[type][Math.floor(index/12)];
    if(!img?.naturalWidth)return;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";
    const cellW=img.naturalWidth/4,cellH=img.naturalHeight/3;
    g.drawImage(img,index%4*cellW,Math.floor(index%12/4)*cellH,cellW,cellH,x,y,w,h);
}
function cut(g,w,h,u,reverse){
    const timestamps=[0,1,2,3,4,5,6,7,10,11,12,15,16,17,18,19,22,23,24];
    const idx=timestamps.filter(t=>t<=u*27).length-1;
    if(reverse){g.translate(w,0);g.scale(-1,1)}
    frameAt(g,1,idx,0,0,w,h);
}
function cosmos(p,delay=.37){
    preloadCuts();
    // Leave the underlying theme intact, including changes made during time erase.
    const starscape=new Image();
    starscape.alt="";
    starscape.className="syd-starfield";
    starscape.style.cssText="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:-1;visibility:hidden";
    if(ui.background?.isConnected) starscape.style.zIndex=0;
    starscape.onload=()=>{starscape.style.visibility="visible"};
    starscape.onerror=()=>starscape.remove();
    starscape.src=(lib.assetURL||"")+"extension/朔夜/image/syd_starfield.gif";
    (ui.background?.isConnected?ui.background:ui.arena).prepend(starscape);
    const stoneLayer=layer(9998);
    if(delay!==null)stoneLayer.run((g,w,h,t)=>{
        const time=(t-delay)*10;
        if(time<0)return true;
        if(time>=30)return false;
        // 按参考 GIF 的原始节奏播放：30 帧，每帧 100ms，不做逐帧漂移。
        frameAt(g,0,Math.floor(time),0,0,w,h);
        return true;
    },t=>{
        // 同一图集帧保持原画布；解码尚未完成时允许下一帧重试。
        const index=Math.floor((t-delay)*10);
        if(index<0)return -1;
        return sheets[0][Math.floor(index/12)]?.naturalWidth?index:undefined;
    });
    const sky=layer(2,true),nodes=game.players.filter(a=>a!==p).map(a=>a.node.avatar).filter(Boolean);
    const filters=nodes.map(n=>n.style.filter);
    const light=!!lib.config.low_performance;
    const muted=nodes.map(n=>{
        n.style.filter="grayscale(.78) contrast(1.32) opacity(.65)"+(light?"":" drop-shadow(-7px 0 2px #ee166e)");
        return n.style.filter;
    });
    const stars=Array.from({length:light?255:540},()=>{
        const a=Math.random()*6.283;
        return [Math.cos(a),Math.sin(a),Math.random(),.3+Math.random()*1.6];
    });
    let neb,nebRadius;
    sky.run((g,w,h,t)=>{
        if(!ui.arena?.isConnected){end();return false}
        g.translate(w/2,h/2);
        const r=Math.hypot(w,h)/2;
        if(nebRadius!==r){
            nebRadius=r;
            neb=g.createRadialGradient(0,0,0,0,0,r);
            neb.addColorStop(0,"#02051955");neb.addColorStop(.57,"#08133d91");neb.addColorStop(.86,"#741036bd");neb.addColorStop(1,"#040317f5");
        }
        g.fillStyle=neb;g.fillRect(-w/2,-h/2,w,h);
        g.rotate(t*.035);
        for(const [x,y,q,s] of stars){
            const z=(q+t*.048)%1,d=r*z*z;
            g.globalAlpha=z;
            g.fillStyle=s>1.5?"#ffd6eb":"#a6deff";
            g.fillRect(x*d,y*d,s*z+1,s*z+1);
        }
        return true;
    });
    return ()=>{starscape.remove();stoneLayer.stop();sky.stop();nodes.forEach((n,i)=>{if(n.style.filter===muted[i])n.style.filter=filters[i]})};
}
function kingBeam(){
    if(kingBeam.sprite) return kingBeam.sprite;
    const sprite=badgeCanvas(512,48);
    const g=sprite.getContext("2d");
    const ray=g.createLinearGradient(0,0,512,0);
    ray.addColorStop(0,"#ff007a");ray.addColorStop(.43,"#ff1498");ray.addColorStop(.88,"#f697ff");ray.addColorStop(1,"#d5016100");
    g.fillStyle=ray;
    g.beginPath();g.moveTo(0,0);g.lineTo(512,24);g.lineTo(0,48);g.fill();
    return kingBeam.sprite=sprite;
}
function flash(mode){
    burst?.();
    const sheet=layer(10000),arena=ui.arena,css=arena.style;
    const left=css.marginLeft,top=css.marginTop,base=css.translate;
    const translate=mode==="short"&&"translate" in css&&(!base||base==="none");
    let timer;
    const stop=()=>{if(burst!==stop)return;burst=null;clearTimeout(timer);if(translate)css.translate=base;else{css.marginLeft=left;css.marginTop=top}sheet.stop()};
    burst=stop;
    const len=mode==="short"?.57:mode==="exit"?.43:.48;
    timer=setTimeout(stop,len*1000+80);
    const bands=mode!=='short';
    const beam=bands?null:kingBeam();
    const bits=Array.from({length:bands?0:lib.config.low_performance?58:115},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
    sheet.run((g,w,h,t)=>{
        const u=t/len;
        if(u>=1){stop();return false}
        const shake=(1-u)**2*Math.min(16,innerWidth*.017);
        const dx=Math.sin(t*110)*shake,dy=Math.cos(t*164)*shake*.76;
        if(translate)css.translate=dx+"px "+dy+"px";
        else{
            css.marginLeft="calc("+(left&&left!=="auto"?left:"0px")+" + "+dx+"px)";
            css.marginTop="calc("+(top&&top!=="auto"?top:"0px")+" + "+dy+"px)";
        }
        if(bands){
            cut(g,w,h,u,mode==="exit");
            g.globalAlpha=Math.max(0,1-Math.abs(u-.48)*18)*.24;
            g.fillStyle="#fff5fe";g.fillRect(0,0,w,h);
            return true;
        }
        g.globalAlpha=Math.max(0,1-u*1.6);
        g.fillStyle="#18011f";g.fillRect(0,0,w,h);
        g.globalCompositeOperation="lighter";
        for(const [x,y,s,v] of bits){
            const k=(u*1.65-x*.55),f=Math.max(0,1-Math.abs(k-.46)*2.15);
            if(!f) continue;
            g.save();
            g.translate(v>.5?w:0,y*h);
            if(v>.5) g.scale(-1,1);
            const width=w*(.18+s*.84)*f,height=(.001+s*s*.027)*h;
            g.globalAlpha=f*.83;
            g.drawImage(beam,0,-height,width,height*2);
            g.fillStyle="#fff";g.fillRect(0,0,width*.88,1.3);
            g.restore();
        }
        g.globalCompositeOperation="source-over";
        g.globalAlpha=Math.max(0,1-Math.abs(u-.39)*9)*.92;
        g.fillStyle="#fff";g.fillRect(0,0,w,h);
        g.translate(w/2,h/2);
        for(const [x,y,s,v] of bits){
            const d=(mode==="exit"?1-u:u)**2;
            g.save();g.globalAlpha=Math.sin(u*Math.PI)*.87;
            g.translate((x-.5)*w*d*2,(y-.5)*h*d*2);g.rotate(v*11+u*5);
            const r=s*s*w*.034;
            g.beginPath();g.moveTo(0,-r);g.lineTo(.45*r,.1*r);g.lineTo(-.18*r,r*.72);g.closePath();
            g.fillStyle="#230923";g.fill();g.strokeStyle="#ff549f";g.stroke();g.restore();
        }
        if(mode==="short"){
            const enter=1-Math.pow(1-Math.min(1,u*3.8),3);
            g.globalAlpha=Math.min(1,u*5,(1-u)*3.7);
            drawCrimsonHead(g,Math.min(w*.46,h*.34)*(.72+.28*enter+.04*Math.sin(u*Math.PI)),u);
        }
        return true;
    });
}
function end(){
    burst?.();
    for(const film of portraits.values()) film.stop();
    scene?.();scene=null;
    bgm?.pause();bgm=null;
    if(oldMusic&&oldMusic===ui.backgroundMusic) oldMusic.play().catch(()=>{});
    oldMusic=null;
}
// Independent one-shot overlays. No game state, timers or remote closures.
const portraits=new Map();
function cutIn(action,player){
    const host=player?.node?.avatar;
    if(!host?.isConnected||document.hidden||lib.config.animation===false) return;
    portraits.get(host)?.stop();
    const canvas=document.createElement("canvas");
    canvas.className="syd-portrait-fx";
    canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:99";
    const ctx=canvas.getContext("2d");
    if(!ctx) return;
    const scale=Math.min(lib.config.low_performance?1:2,devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(host.clientWidth*scale));
    canvas.height=Math.max(1,Math.round(host.clientHeight*scale));
    host.appendChild(canvas);
    let frame;
    const film={
        stop(){cancelAnimationFrame(frame);canvas.remove();portraits.delete(host)},
        run(draw){
            const start=performance.now();
            let nextDraw=0;
            function tick(now){
                if(!canvas.isConnected||document.hidden||lib.config.animation===false){film.stop();return}
                if(now+1<nextDraw){frame=requestAnimationFrame(tick);return}
                const interval=1000/(lib.config.low_performance?30:60);
                nextDraw=(now-nextDraw<interval*.6?nextDraw:now)+interval;
                ctx.clearRect(0,0,canvas.width,canvas.height);
                ctx.save();
                const next=draw(ctx,canvas.width,canvas.height,(now-start)/1000);
                ctx.restore();
                if(next) frame=requestAnimationFrame(tick);
            }
            frame=requestAnimationFrame(tick);
        }
    };
    portraits.set(host,film);
    const paths=new Map();
    const hair=action.startsWith("epit"), crown=action.startsWith("boss");
    const duration=hair?2.24:crown?2.05:1.52;
    const ink="#180b20",gold="#ffdc77",sin=Math.sin,pi=Math.PI;
    const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
    film.run((g,w,h,t)=>{
        if(t>=duration||!ui.arena?.isConnected){film.stop();return false}
        const enter=smooth(t/.22),exit=smooth((duration-t)/.32),fade=enter*exit;
        const unit=Math.min(w/(hair?770:crown?650:905),h/585),W=w/unit,H=h/unit;
        g.translate(w/2,h/2);g.scale(unit,unit);
        g.lineJoin="round";g.lineCap="round";
        function gradient(x,y,X,Y,...colors){
            const m=g.createLinearGradient(x,y,X,Y);
            colors.forEach((c,i)=>m.addColorStop(i/(colors.length-1),c));
            return m;
        }
        function shape(d,c,b,l=2){
            let path=paths.get(d);
            if(!path){path=new Path2D(d);if(paths.size<128)paths.set(d,path)}
            if(c){g.fillStyle=c;g.fill(path)}
            if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke(path)}
            return path;
        }
        function oval(x,y,a,b,c,r=0){
            g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,r,0,pi*2);g.fill();
        }
        function star(x,y,r){
            g.save();g.translate(x,y);g.scale(r,r*.68);g.rotate(.19);
            shape("M-1 0Q0 -.03 0 -1Q.02 -.03 1 0Q.02 .03 0 1Q-.02 .03 -1 0","#fffcd5");
            g.restore();
        }
        const shade=g.createRadialGradient(0,0,50,0,0,Math.max(W,H)*.64);
        shade.addColorStop(0,crown?"#c9621966":"#58032548");shade.addColorStop(1,"#080113dd");
        g.globalAlpha=fade;g.fillStyle=shade;g.fillRect(-W/2,-H/2,W,H);
        // Inked eyelids, radial iris fibres, moving catchlights.
        function eye(x,y,k,blink){
            g.save();g.translate(x,y);g.scale(k,k*blink);g.rotate(-.095);
            shape("M-335 -135 Q-170 -125 -53 -150 Q178 -202 354 -76 L283 -94 Q124 -150 -34 -98 Q-200 -51 -335 -135","#1a091d");
            shape("M-280 44Q-63 205 211 67 Q-48 228 -280 44","#360f25");
            const lid=shape("M-315 -65 Q-182 -18 -48 -76 Q139 -158 316 -31 Q215 -44 171 28 Q48 178 -190 59Z",gradient(0,-88,0,100,"#632943","#fff1da","#ffe1bd"),ink,13);
            g.save();g.clip(lid);
            g.translate(-8+32*sin(t*3),-14);
            oval(0,0,111,111,ink);oval(0,0,101,101,gradient(0,-98,0,100,"#07141c","#01876f","#adff51"));
            for(let i=0;i<104;i++){
                g.rotate(pi/52);
                shape("M-1 48L1 "+(71+20*sin(i*71))+"L4 44Z",i%3?"#042c35a1":"#ecff9594");
            }
            oval(0,0,35,67,"#080919");oval(-29,-37,24,12,"white",-.45);oval(38,43,7,7,"#ffffd7");
            g.restore();
            shape("M-320 -66Q-193 -25 -50 -89Q146 -183 348 -27L269 -38Q157 -140 -48 -68Q-223 -6 -320 -66",ink);
            for(let i=0;i<13;i++)shape("M"+(80+i*10)+" "+(96-i*4)+"l-16 23",null,ink,1.4);
            g.restore();
        }
        if(hair){
            const gust=smooth((t-.15)/.65)*exit;
            const rise=H*.5+90;
            // Deform the whole cross-section, including pigment spots and specular ridges.
            function lock(i,front){
                const side=i<0?-1:1,n=Math.abs(i),phase=i*2.29;
                const width=front?117+27*sin(phase):99;
                function pt(v,q){
                    const lag=v*v,wind=sin(5*t-5*v+phase);
                    const x=i*(front?95:144)+v*57*sin(phase)+lag*wind*68+
                        (front?side*gust*(405+45*sin(phase))*sin(v*2.1):0);
                    return [x+q*width*(1-.98*v**4)*(1+.12*wind),-rise+v*(2*rise+55*sin(phase)-gust*(front?130:0))];
                }
                function band(a,b,color,stroke){
                    g.beginPath();
                    for(let j=0;j<=22;j++)g.lineTo(...pt(j/22,a));
                    for(let j=22;j>=0;j--)g.lineTo(...pt(j/22,b));
                    g.closePath();g.fillStyle=color;g.fill();
                    if(stroke){g.strokeStyle=stroke;g.lineWidth=3.2;g.stroke()}
                }
                g.save();
                band(-1,1,gradient(0,-rise,0,rise,"#290d2d","#a5295d","#ff98bc","#e33269","#430e35"),ink);
                g.clip();
                band(-1,-.68,"#3a092eaf");band(-.68,-.55,"#910f43");band(.68,1,"#610e3e88");
                band(.23,.44,"#ffccdc77");band(.48,.51,"#ffeef9bd");
                for(let j=0;j<10;j++){
                    const v=.07+.083*j+.02*sin(i),q=.55*sin(j*11+phase),p=pt(v,q),b=pt(v+.01,q);
                    g.save();g.translate(...p);g.rotate(Math.atan2(b[1]-p[1],b[0]-p[0])-pi/2);
                    const r=(.52+.35*sin(j*4+i))*(1-v**4);
                    g.scale(r,r);
                    shape("M-12 -14 Q7 -30 13 -9 L16 11 Q9 23 -6 15 Q-23 13 -12 -14","#112e27","#230921",3);
                    shape("M-11 -9 Q2 -23 9 -12L-9 -3Z","#48633e");
                    g.restore();
                }
                for(let j=0;j<7;j++)band(-.92+j*.26,-.912+j*.26,"#34071f58");
                g.restore();
            }
            g.globalAlpha=fade*.91;
            for(let i=-Math.ceil(W/280);i<=Math.ceil(W/280);i++)lock(i,false);
            g.save();
            g.globalAlpha=fade*gust;
            g.translate(0,10*sin(4*t));g.scale(.84+.16*gust,.84+.16*gust);
            const lens=g.createRadialGradient(0,0,55,0,0,400);
            lens.addColorStop(0,"#190722");lens.addColorStop(.6,"#510325de");lens.addColorStop(1,"#46072100");
            oval(0,0,405,402,lens);
            eye(0,0,1,.12+.88*smooth((t-.42)/.4));
            star(-38,4,92*Math.max(0,1-Math.abs(t-1.04)*4));
            g.restore();g.globalAlpha=fade;
            for(const i of [-4,4,-3,3,-2,2,-1,1])lock(i,true);
        }else if(!crown){
            g.rotate(-.085);
            g.scale(1.24+.13*t,1.24+.13*t);
            eye(0,0,1,.08+.92*enter);
            const spill=smooth((t-.19)/.26);
            g.save();g.beginPath();g.rect(-500,-350,1000*spill,700);g.clip();
            const blood=gradient(0,-88,0,140,"#4d0018","#eb0027","#820012","#300115");
            shape("M-535 104 Q-380 22 -209 12L-319 -12Q-104 36 85 -74L22 -25Q213 -46 452 -188L291 -68L510 -116Q328 -14 160 2Q-49 37 -120 105L-66 62Q-210 48 -535 185Z",blood,"#440514",3);
            shape("M-338 52Q-138 32 41 -40Q-143 44 -338 52M121 -28L362 -136L207 -56Z","#ff5962");
            for(let i=0;i<56;i++){
                const x=460*sin(i*47.1),y=-x*.21+sin(i*5)*134;
                oval(x,y+42*t*t,2+i%11,1+i%5,i%3?"#940018":"#ef1632",-.45);
            }
            for(let i=0;i<11;i++){
                const x=-254+i*50,y=-x*.22+21,L=(56+55*sin(i*19))*(t+.12);
                g.save();g.translate(x,y);
                shape("M-12 -20Q-1 0 -5 "+L+"q6 18 10 0Q0 2 14 -25Z","#9a001a");
                oval(-2,L,1.6,4,"#ff757b");g.restore();
            }
            g.restore();
        }else{
            g.translate(0,115*(1-enter)-24*t);g.scale(.72+.28*enter,.72+.28*enter);
            for(let i=0;i<74;i++){
                g.rotate(2*pi/74);
                shape("M-1 190L0 "+(340+130*sin(i*17+t*2))+"L4 185Z",i%4?"#f4b64966":"#ffecafbf");
            }
            const metal=gradient(-262,0,262,0,"#661b18","#ffbd39","#fff9b6","#9f4514","#ffdc62","#fffacc","#9c3614");
            const velvet=gradient(0,-160,0,125,"#39051d","#ae0036","#3a051f");
            shape("M-225 67Q-322 -191 0 -154Q322 -191 225 67Z",velvet,ink,7);
            for(let i=-2;i<=2;i++){
                g.save();g.translate(i*103,0);g.rotate(i*.17);
                const top=-208+Math.abs(i)*32;
                shape("M-66 91Q-27 24 0 "+top+"Q25 18 65 91Z",metal,ink,5);
                shape("M0 "+(top+30)+"L-17 52L0 31Z","#fff5b0");
                oval(0,top,15,15,"#8e3813");oval(-3,top-4,11,11,"#fff5ae");
                g.restore();
            }
            shape("M-232 18Q0 -33 232 18L214 140Q0 86 -214 140Z",metal,ink,6);
            shape("M-211 41Q0 -6 211 41L204 104Q0 58 -204 104Z",velvet,"#feeb8e",3);
            for(let i=-3;i<=3;i++){
                g.save();g.translate(i*59,43+i*i*2.7);const k=i?.57:1.45;g.scale(k,k);
                shape("M0 -47L36 0L0 47L-36 0Z",gold,ink,3);
                shape("M0 -38L28 0L0 38L-28 0Z",i?"#c81635":"#007062");
                shape("M0 -38L-28 0L6 7Z",i?"#ff8192":"#83ffbd");
                shape("M0 38L28 0L6 7Z","#350c32");g.restore();
            }
            for(let i=-2;i<=2;i++)star(i*104,-208+Math.abs(i)*34,42*(.5+.5*sin(9*t-i)));
            star(17,22,89*Math.max(0,1-Math.abs(t-1.15)*3));
        }
        return true;
    });
}

let lastEpitEndVoiceAt=-Infinity;
let epitAudio;
let replayVoicePending=false;
function playEpitVoice(action,turnStart){
    if(turnStart&&(replayVoicePending||performance.now()-lastEpitEndVoiceAt<5000)) return;
    if(action==="epit4"&&epitAudio&&!epitAudio.ended&&!epitAudio.paused){
        replayVoicePending=true;
        return;
    }
    if(epitAudio){
        epitAudio.onended=epitAudio.onerror=null;
        epitAudio.pause();
    }
    if(!turnStart) lastEpitEndVoiceAt=performance.now();
    epitAudio=sound(action);
    epitAudio.onended=epitAudio.onerror=()=>{
        epitAudio=null;
        if(replayVoicePending){
            replayVoicePending=false;
            playEpitVoice("epit4",false);
        }
    };
}
lib.onover.push(()=>{
    if(epitAudio){
        epitAudio.onended=epitAudio.onerror=null;
        epitAudio.pause();
    }
    epitAudio=null;
    replayVoicePending=false;
    lastEpitEndVoiceAt=-Infinity;
});
lib.sydFx=function(action,p){
    if(action==="awake"||action.startsWith("twin"))warmSydImages();
    if(action==="awake") return sequence(["twin3","twin4","twin5"]);
    if(action==="enter"){
        end();
        sound("time1");sound("long");
        if(ui.backgroundMusic&&!ui.backgroundMusic.paused){oldMusic=ui.backgroundMusic;oldMusic.pause()}
        bgm=sound("bgm",true);
        if(lib.config.animation!==false){scene=cosmos(p);flash("enter")}
    }else if(action==="exit"){end();if(lib.config.animation!==false){preloadCuts();flash("exit")}}
    else{
        if(action.startsWith("epit")){
            playEpitVoice(action,Boolean(p));
        }else if(action!=="eyeTarget") sound(action);
        if(action.startsWith("king")){sound("short");if(lib.config.animation!==false)flash("short")}
        else if(p&&["epit1","epit2","epit3","boss1","eyeTarget"].includes(action)) cutIn(action,p);
    }
};
export function fx(action,p){
    game.broadcastAll((key,actor)=>lib.sydFx?.(key,actor),action,p);
}
lib.onover.push(end);






