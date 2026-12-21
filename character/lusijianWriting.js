import {lib,game,get} from "noname";

// Only the host loads the local model, even when a remote player writes.
let reader;
function loadReader(){
    return reader??=import("../handwriting/index.js").catch(error=>{
        reader=null;
        console.error("朔夜：手写模型加载失败",error);
        return null;
    });
}

function paper(c){
    const gradient=c.createLinearGradient(0,0,480,480);
    ["#861318","#d83d29","#ad1d1b","#cc3020","#7a1013"].forEach((v,i)=>gradient.addColorStop(i/4,v));
    c.fillStyle=gradient;c.fillRect(0,0,480,480);
    c.save();c.translate(240,240);
    for(let i=0;i<8;i++){
        c.rotate(Math.PI/4);
        c.fillStyle=i%2?"#ffb56b12":"#53000616";
        c.fill(new Path2D("M0 0 L0 -360 L260 -260Z"));
        c.fillStyle="#ffe3b940";c.fillRect(0,-240,1,240);
    }
    c.restore();
    c.strokeStyle="#ffbc67";c.lineWidth=1.5;c.strokeRect(8,8,464,464);c.strokeRect(28,28,424,424);
    c.save();c.translate(240,240);
    c.globalCompositeOperation="destination-out";c.fillStyle="#000";
    for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);
        for(let j=-5;j<=5;j++){
            c.save();c.translate(j*34,-222);
            c.fill(new Path2D("M-14 0 Q-5 -10 0 -3 Q5 -10 14 0 Q5 10 0 3 Q-5 10 -14 0Z"));c.restore();
        }
        c.save();c.translate(-207,-207);
        for(let j=0;j<5;j++){
            c.rotate(2*Math.PI/5);
            c.fill(new Path2D("M0 -4 C-16 -12 -8 -21 0 -18 C8 -21 16 -12 0 -4Z"));
        }
        c.restore();
    }
    c.restore();
}
// One deadline and one recognition result per cut. No chooseButton/wait timer:
// the room's normal selection timeout may be shorter than the drawing period.
const LIMIT=30000,IDLE=1250;
let session,round;
function close(id){
    if(session?.id!==id)return;
    const old=session;
    session=null;
    clearTimeout(old.timer);
    old.view?.close();
}
lib.lsjClosePaper=close;
lib.lsjOpenPaper=function(id,player,army,auto,remote,remaining=LIMIT,history){
    if(session)close(session.id);
    if(remaining<=0)return;
    const writer=!auto&&!game.observe&&(game.online?remote&&player===game.me:!remote);
    const current={id,player,army,writer,auto,until:Date.now()+remaining};
    session=current;
    current.timer=setTimeout(()=>close(id),remaining);
    try{
        current.view=mount(current);
        if(history)current.view.restore(history);
    }catch(error){
        console.error("朔夜：剪窗花界面初始化失败",error);
        close(id);
        if(writer){
            if(game.online)game.send("shuoyeLsjInk",id,[-3]);
            else round?.finish(null);
        }
    }
};
// A client joining mid-cut missed the original broadcast. Send it only the current
// sheet, after the engine has rebuilt player objects and acknowledged reinit.
function followConnections(state){
    if(!lib.node?.clients)return;
    const known=new Set(lib.node.clients.filter(client=>client.inited));
    state.follow=setInterval(()=>{
        if(state.ended||state.until<=Date.now())return;
        for(const client of lib.node.clients||[]){
            if(!client.inited||client.closed||known.has(client))continue;
            known.add(client);
            // A reconnect is not a pen-up: preserve the unfinished line but wait
            // for a fresh stroke before trying to recognize the character.
            if(state.remote&&client===state.player.ws&&state.down){
                state.down=false;
                game.broadcastAll(function(token){lib.lsjPaperInk?.(token,[-1]);},state.id);
            }
            const history=[];
            for(const line of state.paths){
                for(const [x,y] of line)history.push(x+481*y);
                history.push(-1);
            }
            if(state.down)history.pop();
            client.send(function(token,p,army,remote,ms,ink){
                lib.lsjOpenPaper?.(token,p,army,false,remote,ms,ink);
            },state.id,state.player,state.army,state.remote,state.until-Date.now(),history);
        }
    },350);
}
lib.lsjPaperInk=function(id,packet){
    if(session?.id!==id||session.writer)return;
    session.view?.receive(packet);
};
lib.lsjClearPaper=function(id){
    if(session?.id===id)session.view?.retry();
};
lib.lsjRevealPaper=function(id,glyph){
    if(session?.id===id&&session.auto)session.view?.reveal(glyph);
};
function receive(state,packet){
    if(round!==state||state.ended)return;
    if(Date.now()>=state.until){state.finish(null);return;}
    if(!Array.isArray(packet)||!packet.length||packet.length>96)return;
    if(packet.length===1&&packet[0]===-3){state.finish(null);return;}
    if(!packet.every(n=>Number.isInteger(n)&&n>=-2&&n<481*481))return;
    clearTimeout(state.idle);
    const ticket=++state.revision;
    for(const n of packet){
        if(n===-2){state.paths=[];state.down=false;state.points=0;}
        else if(n===-1)state.down=false;
        else{
            if(++state.points>24000){state.finish(null);return;}
            if(!state.down){state.paths.push([]);state.down=true;}
            state.paths[state.paths.length-1].push([n%481,Math.floor(n/481)]);
        }
    }
    if(!state.down&&state.paths.length){
        state.idle=setTimeout(async()=>{
            const model=await state.reader;
            if(state.ended||state.revision!==ticket)return;
            if(!model||Date.now()>=state.until){state.finish(null);return;}
            try{
                const ch=model.recognize(state.paths);
                if(ch==="？"){
                    state.paths=[];state.points=0;
                    game.broadcastAll(function(token){lib.lsjClearPaper?.(token);},state.id);
                }else state.finish(ch);
            }catch(error){
                console.error("朔夜：手写识别失败",error);
                state.finish(null);
            }
        },IDLE);
    }
    lib.lsjPaperInk(state.id,packet);
    game.broadcast(function(token,points){
        lib.lsjPaperInk?.(token,points);
    },state.id,packet);
}
lib.message.server.shuoyeLsjInk=function(id,packet){
    if(!round||round.id!==id||!round.remote||round.player.ws!==this||!this.inited||this.closed)return;
    receive(round,packet);
};
function stream(id){
    let points=[],timer;
    function flush(){
        clearTimeout(timer);timer=null;
        const data=points;points=[];
        if(!data.length||session?.id!==id||!session.writer)return;
        if(game.online)game.send("shuoyeLsjInk",id,data);
        else if(round?.id===id)receive(round,data);
    }
    return function(point,first=false){
        points.push(point);
        if(first||point<0||points.length>=96)flush();
        else timer??=setTimeout(flush,50);
    };
}
function mount(current){
    const viewer=!current.writer,send=stream(current.id);
    const host=document.createElement("section");
    host.className="lsj-paper-stage";
    host.style.cssText="position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:#170d0bc4;touch-action:none;user-select:none;pointer-events:auto";
    const root=host.attachShadow({mode:"open"});
    root.innerHTML=`<style>
    *{box-sizing:border-box}
    article{font:16px KaiTi,STKaiti,serif;color:#ffe0a4;text-align:center;line-height:1.2}
    header{position:relative;font-size:21px;letter-spacing:5px;margin:0 0 9px}
    time{position:absolute;right:0;bottom:0;font:16px sans-serif;font-variant-numeric:tabular-nums;letter-spacing:0}
    main{position:relative;box-shadow:0 12px 32px #12000090,0 0 0 3px #642619,0 0 0 4px #e5aa55;
      background:radial-gradient(ellipse,#ffffe5,#ffdd91 80%,#ce8335);touch-action:none}
    canvas{display:block;width:100%;height:100%;touch-action:none;filter:drop-shadow(1px 2px 1px #61190085)}
    svg{position:absolute;width:24%;height:24%;transform-origin:50% 50%;pointer-events:none;filter:drop-shadow(1px 3px 2px #360602aa)}
    svg g{transform-origin:50px 50px;animation:snip .17s alternate infinite ease-in-out}
    svg g+g{animation-direction:alternate-reverse}
    @keyframes snip{from{transform:rotate(-3deg)}to{transform:rotate(13deg)}}
    i{position:absolute;pointer-events:none;width:2.8%;height:2%;clip-path:polygon(0 0,100% 20%,45% 100%);background:#e2462b}
    footer{display:flex;align-items:center;justify-content:space-between;gap:6px;height:39px;font-size:14px}
    button{color:inherit;cursor:pointer;background:#712318;border:1px solid #dda85e;font:inherit;padding:3px 9px}
    aside{height:3px;background:#ffecba38}b{display:block;height:100%;width:0;background:#ffd378}
    </style>
    <article><header>剪剪窗花<time></time></header><main><canvas width="480" height="480"></canvas>
    <svg viewBox="0 0 100 100" style="display:none">
    <g><path d="M44 54L95 37Q89 48 49 55Z" fill="#fff5d3" stroke="#987458"/><path d="M50 50L27 60" stroke="#deb25a" stroke-width="5"/><ellipse cx="18" cy="64" rx="12" ry="8" fill="none" stroke="#f4bd57" stroke-width="5"/></g>
    <g><path d="M44 46L95 63Q89 52 49 45Z" fill="#ffeab8" stroke="#987458"/><path d="M50 50L27 40" stroke="#deb25a" stroke-width="5"/><ellipse cx="18" cy="36" rx="12" ry="8" fill="none" stroke="#f4bd57" stroke-width="5"/></g>
    <circle cx="50" cy="50" r="4" fill="#7a2118" stroke="#ffdd89"/></svg></main>
    <footer><span>写一个字，停笔自动剪成</span><button type="button">重剪</button></footer><aside><b></b></aside></article>`;
    const find=s=>root.querySelector(s);
    const pad=find("canvas"),frame=find("main"),scissors=find("svg"),bar=find("b");
    const sheet=pad.getContext("2d");
    if(!sheet)throw Error("Canvas 2D unavailable");
    const base=document.createElement("canvas");base.width=base.height=480;
    paper(base.getContext("2d"));
    if(viewer){
        host.style.pointerEvents="none";
        find("button").remove();
        find("span").textContent=get.translation(current.player)+" 正在剪窗花";
    }
    for(const type of ["mousedown","touchstart","touchmove","touchend","click","pointerdown","pointerup","pointermove","contextmenu"])
        host.addEventListener(type,e=>e.stopPropagation());
    document.body.append(host);
    current.view={close:()=>host.remove()};
    function resize(){
        const side=Math.floor(Math.min(456,host.clientWidth-42,host.clientHeight-100));
        frame.style.width=frame.style.height=Math.max(100,side)+"px";
    }
    resize();
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(resize):null;
    observer?.observe(host);
    if(!observer)window.addEventListener("resize",resize);
    const hint=find("span"),initialHint=hint.textContent,clock=find("time");
    let active=null,last,travel=0,done=false,progress,replaying=false;
    function tick(){
        const seconds=Math.max(0,Math.ceil((current.until-Date.now())/1000));
        clock.textContent=seconds+" s";
        if(seconds<=5)clock.style.color="#ff8565";
        if(!seconds)close(current.id);
    }
    const watch=setInterval(tick,150);
    tick();
    function cancelCountdown(){progress?.cancel();}
    function cleanup(){
        if(done)return;
        done=true;cancelCountdown();observer?.disconnect();window.removeEventListener("resize",resize);
        clearInterval(watch);host.remove();
    }
    function reset(){
        cancelCountdown();active=null;travel=0;last=null;
        scissors.style.display="none";
        sheet.clearRect(0,0,480,480);sheet.drawImage(base,0,0);
        root.querySelectorAll("i").forEach(node=>node.remove());
    }
    reset();
    function retry(){
        reset();
        if(!viewer)hint.textContent="没认清，请重写一个字";
    }
    function snip(x,y,angle){
        const flake=document.createElement("i");
        flake.style.left=x/4.8+"%";flake.style.top=y/4.8+"%";frame.append(flake);
        const drift=24*Math.sin(angle)+Math.random()*40-20;
        if(!flake.animate){flake.remove();return;}
        const anim=flake.animate([{transform:"translate(0,0)"},{transform:"translate("+drift+"px,-12px) rotate(120deg)",offset:.28},
            {transform:"translate("+drift*1.3+"px,64px) rotate(340deg)",opacity:0}],{duration:480});
        anim.onfinish=()=>flake.remove();
    }
    function move(e){
        if(active!==e.pointerId)return;
        const r=pad.getBoundingClientRect(),x=480*(e.clientX-r.left)/r.width,y=480*(e.clientY-r.top)/r.height;
        const px=Math.min(480,Math.max(0,Math.round(x))),py=Math.min(480,Math.max(0,Math.round(y)));
        if(last&&px===last[0]&&py===last[1])return;
        send(px+481*py,!last);
        carve(px,py);
    }
    function carve(x,y){
        const [a,b]=last||[x,y],length=Math.hypot(x-a,y-b);
        if(!last||length>0){
            const angle=Math.atan2(y-b,x-a);
            scissors.style.cssText="left:"+x/4.8+"%;top:"+y/4.8+"%;transform:translate(-50%,-50%) rotate("+angle+"rad)";
            travel+=length;
            if(travel>14&&!replaying){snip(x,y,angle);travel=0;}
            sheet.globalCompositeOperation="destination-out";
            sheet.lineWidth=15;sheet.lineCap="round";sheet.beginPath();
            sheet.moveTo(a,b);sheet.lineTo(x+(length?0:.1),y);sheet.stroke();
            sheet.globalCompositeOperation="source-over";
            last=[x,y];
        }
    }
    function restore(history){
        replaying=true;
        for(const n of history){
            if(n===-1){last=null;scissors.style.display="none";}
            else carve(n%481,Math.floor(n/481));
        }
        replaying=false;
    }
    if(viewer){
        return {
            close:cleanup,retry,restore,
            receive(packet){
                if(done)return;

                for(const n of packet){
                    if(n===-2){reset();last=null;continue;}
                    if(n===-1){
                        last=null;scissors.style.display="none";
                        cancelCountdown();
                        progress=bar.animate?.([{width:"0%"},{width:"100%"}],{duration:IDLE,fill:"forwards"});
                    }else{
                        if(!last)cancelCountdown();
                        carve(n%481,Math.floor(n/481));
                    }
                }
            },
            reveal(ch){
                if(done||!ch)return;
                reset();sheet.globalCompositeOperation="destination-out";
                sheet.font="bold 310px KaiTi,STKaiti,serif";sheet.textAlign="center";
                sheet.fillText(ch,240,342);sheet.globalCompositeOperation="source-over";
                pad.animate?.([{transform:"scaleX(.1)"},{transform:"scaleX(1)"}],{duration:330});
            }
        };
    }
    find("button").onclick=()=>{reset();send(-2);};
    function down(e){
        if(active!==null||done||e.button!==0)return;
        e.preventDefault();cancelCountdown();active=e.pointerId;last=null;hint.textContent=initialHint;
        if(pad.setPointerCapture){
            try{pad.setPointerCapture(active);}catch{}
        }
        move(e);
    };
    function up(e){
        if(active!==e.pointerId)return;
        if(e.type==="pointerup")move(e);
        active=null;scissors.style.display="none";
        send(-1);
        progress=bar.animate?.([{width:"0%"},{width:"100%"}],{duration:IDLE,fill:"forwards"});
    }
    if(window.PointerEvent){
        pad.onpointerdown=down;pad.onpointermove=move;
        pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=up;
    }else{
        // Older mobile WebViews may only dispatch touch events.
        for(const type of ["touchstart","touchmove","touchend","touchcancel"]){
            pad.addEventListener(type,e=>{
                e.preventDefault();
                for(const touch of Array.from(e.changedTouches)){
                    const point={pointerId:touch.identifier,button:0,clientX:touch.clientX,clientY:touch.clientY,
                        type:type==="touchend"?"pointerup":type,preventDefault(){}};
                    if(type==="touchstart")down(point);
                    else if(type==="touchmove")move(point);
                    else up(point);
                }
            },{passive:false});
        }
    }
    return {close:cleanup,retry,restore};
}
export async function write(p,army,fallback){
    const id=get.id(),remote=p.isOnline(),auto=!remote&&!p.isMine();
    if(round)round.finish(null);
    let resolve;
    const result=new Promise(done=>{resolve=done;});
    const state={
        id,player:p,army,remote,until:Date.now()+LIMIT,paths:[],points:0,down:false,revision:0,
        finish(ch){
            if(state.ended)return;
            state.ended=true;
            clearTimeout(state.idle);clearTimeout(state.deadline);clearInterval(state.follow);
            resolve(Date.now()<state.until?ch:null);
        },
    };
    round=state;
    state.deadline=setTimeout(()=>state.finish(null),LIMIT);
    try{
        game.broadcastAll(function(token,writer,mode,ai,online){
            lib.lsjOpenPaper?.(token,writer,mode,ai,online);
        },id,p,army,auto,remote);
        if(auto){
            game.broadcastAll(function(token,glyph){
                lib.lsjRevealPaper?.(token,glyph);
            },id,fallback);
            state.idle=setTimeout(()=>state.finish(fallback),850);
        }else{
            followConnections(state);
            state.reader=loadReader();
            state.reader.then(model=>{if(!model)state.finish(null);});
        }
        return await result;
    }finally{
        state.finish(null);
        if(round===state)round=null;
        game.broadcastAll(function(token){lib.lsjClosePaper?.(token);},id);
    }
}
