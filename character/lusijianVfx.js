import {lib,game} from "noname";

// Each client resolves its own seat geometry. No gameplay timers.
export function show(target,kind,glyph="",voice=""){
    game.broadcastAll(function(p,k,g,v){
        lib.lsjPresent?.(p,k,g,v);
    },target,kind,glyph,voice);
}

// Keep rapid damage cues in order locally without pausing any game event.
const silhouettes=new Map();
let audioFree=0;
// 每个座位只留一个计时器。密集连击保留接下来的两张以及最新一张，避免积压到下一回合。
const paperQueues=new WeakMap();
function queuePaper(seat,k,g,now){
    if(!seat.isConnected||document.hidden||lib.config.animation===false)return;
    let lane=paperQueues.get(seat);
    if(!lane){
        lane={free:0,queue:[],timer:0};
        paperQueues.set(seat,lane);
    }
    const queue=lane.queue;
    if(queue.length>=3)queue.pop();
    queue.push({k,g});
    if(lane.timer)return;
    function advance(){
        lane.timer=0;
        if(!seat.isConnected||document.hidden||lib.config.animation===false){
            paperQueues.delete(seat);return;
        }
        const next=queue.shift();
        if(!next)return;
        lane.free=performance.now()+(next.k==="army"?1460:940);
        lib.lsjPaperFx?.(seat,next.k,next.g);
        if(queue.length)lane.timer=setTimeout(advance,Math.max(0,lane.free-performance.now()));
    }
    if(lane.free>now)lane.timer=setTimeout(advance,lane.free-now);
    else advance();
}
const durations={hurt1:800,hurt2:810,yulong1:730,yulong2:530,yulong3:820,guanqi1:940,guanqi2:1020,bafeng1:820,bafeng2:1790,bafeng3:1790,wujun1:3320};
lib.lsjPresent=function(p,k,g,v){
    const now=performance.now();
    if(k&&p)queuePaper(p,k,g,now);
    if(!v||!lib.config.background_speak)return;
    const delay=Math.max(0,audioFree-now);
    audioFree=now+delay+(durations[v]||850);
    const play=()=>{
        if(lib.config.background_speak&&p?.isConnected)game.playAudio("ext:朔夜/audio/skill/lsj_"+v+".mp3");
    };
    if(delay)setTimeout(play,delay);else play();
};

lib.lsjPaperFx=function(p,k,g){
    if(!p?.getBoundingClientRect||document.hidden||lib.config.animation===false||
        window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
    let light=!!(lib.config.low_performance||lib.shuoyeArt?.crowded?.());
    const layer=document.createElement("section"),canvas=document.createElement("canvas");
    layer.className="lsj-paper-effect";
    layer.style.cssText="position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:2147483599";
    canvas.width=canvas.height=light?320:640;
    canvas.style.cssText="position:absolute;pointer-events:none;transform:translate(-50%,-50%);filter:drop-shadow(0 3px 3px #370a0866)";
    if(light)canvas.style.filter="none";
    const c=canvas.getContext("2d");
    if(!c)return;
    layer.append(canvas);document.body.append(layer);
    let frame,cancel;
    const timeout=setTimeout(finish,2300);
    function finish(){
        clearTimeout(timeout);
        if(cancel)cancel();else cancelAnimationFrame(frame);
        layer.remove();
    }
    function advance(){if(!cancel)frame=requestAnimationFrame(draw)}
    let lastBox;
    function position(){
        // Use the viewport of this layer for both axes. Clip the outer sparks at
        // an edge instead of moving the center away from the actual avatar.
        const area=layer.getBoundingClientRect();
        if(!area.width||!area.height)return false;
        for(const node of [p.node?.avatar,p.node?.avatar2,p]){
            if(!node?.isConnected)continue;
            const rect=node.getBoundingClientRect();
            if(!rect.width||!rect.height)continue;
            const style=getComputedStyle(node);
            if(style.visibility==="hidden"||style.opacity==="0")continue;
            const size=Math.min(Math.min(area.width,area.height)*.95,Math.max(155,rect.width*2.5,rect.height*1.55));
            const box=[area.width,area.height,area.left,area.top,size,rect.left,rect.top,rect.width,rect.height];
            if(lastBox&&box.every((v,i)=>lastBox[i]===v))return true;
            lastBox=box;
            canvas.style.width=size/area.width*100+"%";
            canvas.style.height=size/area.height*100+"%";
            canvas.style.left=(rect.left+rect.width/2-area.left)/area.width*100+"%";
            canvas.style.top=(rect.top+rect.height/2-area.top)/area.height*100+"%";
            return true;
        }
        return false;
    }
    const gold="#ffdf91", red="#bd2b20", teal="#276059", ink="#202629", tau=Math.PI*2;
    const path=(d,color,line=gold)=>{
        let shape=silhouettes.get(d);
        if(!shape){shape=new Path2D(d);if(silhouettes.size<64)silhouettes.set(d,shape);}
        c.fillStyle=color;c.fill(shape);c.strokeStyle=line;c.lineWidth=2;c.stroke(shape);
    };
    // 保留原来跟随头像的定位、排队和时长，实际写出的字传给剪纸画面。
    const art=lib.shuoyeArt, key="paper-"+k;
    let useArt=!!art?.duration(key);
    // 同一帧与后续帧重复使用剪纸轮廓。
    let nextDraw=0;
    const start=performance.now();
    function draw(now,busy,compact){
        if(compact&&!light){
            light=true;canvas.width=canvas.height=320;canvas.style.filter="none";
        }
        if(!canvas.isConnected||!p.isConnected||document.hidden||lib.config.animation===false){finish();return;}
        if(!cancel&&now+1<nextDraw){advance();return;}
        nextDraw=Math.max(now,nextDraw)+1000/(light?30:60);
        if(!position()){finish();return;}
        const t=Math.min(1,Math.max(0,now-start)/(k==="army"?1850:1200)), u=1-(1-t)**4;
        if(useArt){
            try{
                art.paint(c,key,t,{glyph:g,light});
                if(t<1)advance();else finish();
                return;
            }catch(error){useArt=false;console.warn("[朔夜] 使用原版剪纸",error);}
        }
        const unit=canvas.width/640;
        c.setTransform(unit,0,0,unit,320*unit,320*unit);c.clearRect(-320,-320,640,640);
        c.globalAlpha=Math.min(1,t*9,(1-t)*4);
        c.save();c.rotate(tau*.18*t);
        for(let i=0;i<8;i++){
            c.rotate(tau/8);c.save();c.translate(0,-152*u);
            path("M-56 8 L0 -44 56 8 20 -5 0 24 -20 -5Z M-10 -15 L0 -3 10 -15 0 -26Z",k==="loss"?ink:red);
            c.restore();
        }
        c.restore();
        if(k==="army"){
            // 三名候选武将各有一张纸人，两侧展开令旗。
            for(const side of [-1,1]){
                c.save();c.scale(side*u,u);c.translate(173,0);
                path("M0 90V-126L-5 -116 0 -147 5 -116 3 90Z",ink);
                path("M0 -119Q44 -137 94 -112L72 -86 97 -52Q39 -79 0 -57Z",red);
                path("M14 -90L41 -113 70 -89 42 -70Z",gold);
                path("M24 -91L41 -104 58 -90 42 -80Z",red);
                c.restore();
            }
            for(const i of [-1,1,0]){
                c.save();
                const spread=Math.min(1,u*1.2);
                const scale=(1.08-.15*Math.abs(i))*spread;
                c.translate(i*90*spread,(-36+Math.abs(i)*35)*spread);
                c.rotate(i*.115*spread);c.scale(scale,scale);
                path("M-18 -36 L0 -58 18 -36 13 -17 48 -26 42 -7 17 0 34 38 15 34 22 62 6 62 0 34 -9 62 -25 62 -16 34 -34 38 -18 0 -48 -10 -48 -26 -12 -17Z",red);
                path("M41 43 L41 -53 35 -49 43 -83 51 -49 45 -53 45 43Z",ink);
                path("M-16 -4 L0 5 16 -4 0 16Z",gold);
                path("M-11 -31H11L7 -24H-7Z",ink);
                path("M-14 14L0 22 14 14 0 29Z",gold);
                path("M-29 -13L-59 18 -34 3 -41 18 -12 -8Z",i?teal:red);
                c.restore();
            }
        }else if(k==="fish"||k==="rise"){
            for(let j=0;j<2;j++){
                c.save();c.rotate(j*Math.PI-t*5);c.translate((k==="rise"?145*u:145-85*u),0);
                path("M0 -87 Q-66 -36 -8 45 L-42 85 0 67 37 92 6 44 Q55 -33 0 -87Z",j?teal:red);
                path("M-25 -28 L-55 13 -18 -1 M22 -30 L52 12 14 -1",j?red:teal);
                for(let m=0;m<4;m++)path("M-17 "+(-30+m*14)+" q17 23 34 0 q-17 14 -34 0",gold);
                path("M-19 -46Q0 -33 19 -46Q0 -20 -19 -46Z",gold);
                path("M0 56L-23 75 0 64 23 78Z",gold);
                c.fillStyle=gold;c.beginPath();c.arc(-9,-55,5,0,tau);c.fill();c.restore();
            }
        }else if(k==="heal"||k==="loss"){
            c.save();c.rotate((k==="heal"?1:-1)*u*tau);
            for(let n=0;n<8;n++){
                c.rotate(tau/8);c.fillStyle=k==="heal"?teal:red;
                for(let b=0;b<3;b++){
                    if(n & (1<<b)){c.fillRect(-24,-135+b*10,48,6);}
                    else{c.fillRect(-24,-135+b*10,20,6);c.fillRect(4,-135+b*10,20,6);}
                }
            }
            for(const color of [ink,"#fff1c7"]){
                path("M0 -99 A99 99 0 0 1 0 99 A49.5 49.5 0 0 1 0 0 A49.5 49.5 0 0 0 0 -99",color);
                c.fillStyle=red;c.beginPath();c.arc(0,49,11,0,tau);c.fill();c.rotate(Math.PI);
            }c.restore();
        }else{
            c.save();c.scale(u,Math.min(1,u*2));c.rotate((1-u)*.65);
            for(let j=0;j<8;j++){
                c.rotate(tau/8);c.save();c.scale(Math.min(1,u*1.3),u);
                const lace=new Path2D("M-44 -96 Q-72 -140 -38 -151 Q-18 -183 0 -156 Q18 -183 38 -151 Q72 -140 44 -96 L0 -72Z M0 -151 Q-23 -132 0 -108 Q23 -132 0 -151Z M-33 -145 Q-10 -136 -16 -108 Q-49 -117 -33 -145Z M33 -145 Q10 -136 16 -108 Q49 -117 33 -145Z");
                c.fillStyle=red;c.fill(lace,"evenodd");c.strokeStyle=gold;c.lineWidth=1.5;c.stroke(lace);c.restore();
            }
            path("M0 -124 124 0 0 124 -124 0Z",red);
            path("M0 -112 112 0 0 112 -112 0Z","transparent");
            c.font="bold 108px KaiTi,STKaiti,serif";c.textAlign="center";
            c.globalCompositeOperation="destination-out";c.fillText(g,0,36);
            c.globalCompositeOperation="source-over";c.fillStyle="#ffe7a2";c.fillText(g,0,36);c.restore();
        }
        for(let i=0;i<32;i++){
            c.save();c.rotate(i*2.4);c.translate((75+i%6*36)*u,0);c.rotate(i+t*7);
            c.fillStyle=i%3?gold:red;c.fillRect(-6,-3,12,6);c.restore();
        }
        if(t<1)advance();else finish();
    }
    if(art?.schedule)cancel=art.schedule(draw,finish,light);
    else advance();
};
