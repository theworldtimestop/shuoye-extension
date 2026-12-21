import {lib,game,ui,get,_status} from "noname";
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const templates=new Map();
// Hand-drawn skeletons on a 100 × 100 grid supplement printed font outlines.
const radical="11,6 23,18;3,28 32,28 22,44 3,63;20,47 20,97;22,48 35,59;";
const skeletons={
    福:radical+"41,7 96,7;49,19 49,40;49,19 88,19 88,40;49,40 88,40;41,52 41,95;41,52 96,52 96,95;68,52 68,95;41,73 96,73;41,95 96,95",
    禄:radical+"43,8 85,8 85,38;45,23 85,23;35,38 98,38;66,38 66,96 55,91;40,49 52,61;36,85 60,66;94,47 79,61;67,53 79,72 98,86",
    寿:"14,13 87,13;19,26 82,26;6,40 95,40;51,1 46,32 36,57 20,76 3,86;26,59 97,59;71,44 71,97 58,93;36,69 49,82",
    喜:"9,9 91,9;50,1 50,21;18,21 82,21;23,30 23,45;23,30 77,30 77,45;23,45 77,45;30,48 37,60;70,48 63,60;3,61 97,61;19,72 19,95;19,72 81,72 81,95;19,95 81,95",
    财:"9,12 9,70;9,12 41,12 41,70;25,25 25,66 18,81 2,96;30,75 44,89;48,31 98,31;80,3 80,96 68,91;76,34 63,58 45,76",
};
function handwritten(sample,ch){
    sample.clearRect(0,0,48,48);
    sample.lineCap=sample.lineJoin="round";sample.lineWidth=2.2;
    for(const line of skeletons[ch].split(";")){
        sample.beginPath();
        for(const pair of line.split(" ")){
            const [x,y]=pair.split(",").map(Number);
            sample.lineTo(2+x*.44,2+y*.44);
        }
        sample.stroke();
    }
    return signature(sample);
}
// Normalize the ink bounds and compare blurred density maps with local font samples.
function signature(c){
    const {width:w,height:h}=c.canvas, data=c.getImageData(0,0,w,h).data;
    let l=w,r=0,t=h,b=0;
    for(let i=3;i<data.length;i+=4)if(data[i]>40){
        const x=(i>>2)%w,y=Math.floor((i>>2)/w);
        l=Math.min(x,l);r=Math.max(x,r);t=Math.min(t,y);b=Math.max(b,y);
    }
    const a=new Float32Array(196);
    for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
        const alpha=data[4*(y*w+x)+3]/255;
        if(!alpha)continue;
        const X=(x-l)*12/(r-l||1),Y=(y-t)*12/(b-t||1);
        const index=Math.floor(X)+14*Math.floor(Y),dx=X%1,dy=Y%1;
        a[index]+=alpha*(1-dx)*(1-dy);a[index+1]+=alpha*dx*(1-dy);
        a[index+14]+=alpha*(1-dx)*dy;a[index+15]+=alpha*dx*dy;
    }
    const norm=Math.hypot(...a)||1;
    return a.map(v=>v/norm);
}
function recognize(ctx,chars,preload=false,strokes=0){
    const ink=preload?null:signature(ctx), sample=document.createElement("canvas");
    sample.width=sample.height=48;
    const s=sample.getContext("2d",{willReadFrequently:true});
    s.font="40px KaiTi, SimSun, serif";s.textAlign="center";s.textBaseline="middle";
    let best=-1,letter="";
    for(const ch of new Set(preload?chars:chars+alphabet)){
        if(!templates.has(ch)){
            s.clearRect(0,0,48,48);s.fillText(ch,24,24);
            const samples=[signature(s)];
            if(skeletons[ch])samples.push(handwritten(s,ch));
            templates.set(ch,samples);
        }
        if(preload)continue;
        let score=0;
        for(const a of templates.get(ch)){
            let similarity=0;
            for(let i=0;i<a.length;i++)similarity+=ink[i]*a[i];
            score=Math.max(score,similarity);
        }
        // A complex ideograph is unlikely to be one Latin stroke, or vice versa.
        if(strokes>4&&alphabet.includes(ch))score*=0.78;
        if(strokes&&strokes<=2&&"福禄寿喜财".includes(ch))score*=0.72;
        if(score>best){best=score;letter=ch;}
    }
    return letter;
}


// The ornamental sheet and the recognition mask are separate. Only the cut strokes
// enter the recognizer, never the folded edges, plum blossoms or falling clippings.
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
// Only the active writer can send ink to the host. No functions, selection
// results or game state travel with the drawing. Spectators never run OCR.
let session;
function deliver(id,packet){
    if(session?.id===id)session.view?.receive(packet);
}
function relay(id,packet){
    deliver(id,packet);
    game.broadcast(function(token,points){
        lib.lsjPaperInk?.(token,points);
    },id,packet);
}
lib.lsjPaperInk=deliver;
lib.message.server.shuoyeLsjInk=function(id,packet){
    if(!session||session.id!==id||session.player.ws!==this||!this.inited)return;
    if(!Array.isArray(packet)||!packet.length||packet.length>96)return;
    if(!packet.every(n=>Number.isInteger(n)&&n>=-2&&n<481*481))return;
    relay(id,packet);
};
lib.lsjOpenPaper=function(id,player,army,auto){
    session?.closeWriter?.();
    session?.view?.close();
    session={id,player,auto};
    if(auto||game.observe||player!==game.me){
        session.view=lib.lsjWriting(null,army,session);
    }
};
lib.lsjRevealPaper=function(id,glyph){
    if(session?.id===id&&session.auto)session.view?.reveal(glyph);
};
lib.lsjClosePaper=function(id){
    if(session?.id!==id)return;
    session.closeWriter?.();
    session.view?.close();
    session=null;
};
function stream(id){
    let points=[],timer;
    function flush(){
        clearTimeout(timer);timer=null;
        const data=points;points=[];
        if(!data.length||!session||session.id!==id)return;
        if(game.online)game.send("shuoyeLsjInk",id,data);
        else if(_status.connectMode)relay(id,data);
    }
    return function(point){
        if(id==null||!_status.connectMode&&!game.online)return;
        points.push(point);
        if(point<0||points.length>=96)flush();
        else timer??=setTimeout(flush,50);
    };
}
lib.lsjWriting=function(button,army,viewer){
    if(button?.dataset.lsj)return;
    const event=_status.event,dialog=event?.dialog;
    if(!viewer&&session?.view){
        session.view.close();session.view=null;
    }
    const send=viewer?null:stream(event?.lsjPaperId);
    const host=document.createElement("section");
    host.className="lsj-paper-stage";
    host.style.cssText="position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;background:#170d0bc4;touch-action:none;user-select:none;pointer-events:auto";
    const root=host.attachShadow({mode:"open"});
    root.innerHTML=`<style>
    *{box-sizing:border-box}
    article{font:16px KaiTi,STKaiti,serif;color:#ffe0a4;text-align:center;line-height:1.2}
    header{font-size:21px;letter-spacing:5px;margin:0 0 9px}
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
    <article><header>剪剪窗花</header><main><canvas width="480" height="480"></canvas>
    <svg viewBox="0 0 100 100" style="display:none">
    <g><path d="M44 54L95 37Q89 48 49 55Z" fill="#fff5d3" stroke="#987458"/><path d="M50 50L27 60" stroke="#deb25a" stroke-width="5"/><ellipse cx="18" cy="64" rx="12" ry="8" fill="none" stroke="#f4bd57" stroke-width="5"/></g>
    <g><path d="M44 46L95 63Q89 52 49 45Z" fill="#ffeab8" stroke="#987458"/><path d="M50 50L27 40" stroke="#deb25a" stroke-width="5"/><ellipse cx="18" cy="36" rx="12" ry="8" fill="none" stroke="#f4bd57" stroke-width="5"/></g>
    <circle cx="50" cy="50" r="4" fill="#7a2118" stroke="#ffdd89"/></svg></main>
    <footer><span>写一个字，停笔自动剪成</span><button type="button">重剪</button></footer><aside><b></b></aside></article>`;
    const find=s=>root.querySelector(s);
    const pad=find("canvas"),frame=find("main"),scissors=find("svg"),bar=find("b");
    const mask=document.createElement("canvas");mask.width=mask.height=240;
    const c=mask.getContext("2d",{willReadFrequently:true}),sheet=pad.getContext("2d");
    if(!c||!sheet)return;
    const base=document.createElement("canvas");base.width=base.height=480;
    paper(base.getContext("2d"));
    if(viewer){
        host.style.pointerEvents="none";
        find("button").remove();
        find("span").textContent=get.translation(viewer.player)+" 正在剪窗花";
    }else button.dataset.lsj="1";
    for(const type of ["mousedown","touchstart","touchmove","touchend","click","pointerdown","pointerup","pointermove","contextmenu"])
        host.addEventListener(type,e=>e.stopPropagation());
    document.body.append(host);
    if(!viewer){dialog.style.opacity="0";dialog.style.pointerEvents="none";}
    function resize(){
        const side=Math.floor(Math.min(456,host.clientWidth-42,host.clientHeight-100));
        frame.style.width=frame.style.height=Math.max(100,side)+"px";
    }
    resize();
    const observer=new ResizeObserver(resize);observer.observe(host);
    let active=null,timer,strokeCount=0,last,travel=0,done=false,progress;
    const chars=viewer?"":army?Object.keys(lib.character).map(id=>get.translation(id)).join(""):"福禄寿喜财"+lib.inpile.map(id=>get.translation(id)[0]).join("");
    const letters=Array.from(new Set(chars+alphabet)).filter(ch=>/^[\p{Script=Han}A-Za-z]$/u.test(ch)).join("");
    const pending=Array.from(letters).filter(ch=>!templates.has(ch));
    function warm(){
        if(done||!pending.length)return;
        recognize(c,pending.splice(0,28).join(""),true);
        if(pending.length)requestAnimationFrame(warm);
    }
    if(!viewer)requestAnimationFrame(warm);
    function cancelCountdown(){
        clearTimeout(timer);progress?.cancel();
    }
    function cleanup(){
        if(done)return;
        done=true;cancelCountdown();observer.disconnect();clearInterval(watch);host.remove();
    }
    function current(){
        return event===_status.event&&event.isMine()&&dialog.isConnected&&dialog.buttons.includes(button);
    }
    let watch=viewer?setTimeout(cleanup,120000):setInterval(()=>{if(!current())cleanup();},180);
    if(!viewer&&session&&session.id===event.lsjPaperId)session.closeWriter=cleanup;
    function reset(){
        cancelCountdown();active=null;strokeCount=0;travel=0;
        scissors.style.display="none";
        c.clearRect(0,0,240,240);sheet.clearRect(0,0,480,480);sheet.drawImage(base,0,0);
        root.querySelectorAll("i").forEach(node=>node.remove());
    }
    reset();
    function submit(){
        if(done||active!==null||!current())return;
        const ch=recognize(c,letters,false,strokeCount);
        if(!ch){reset();return;}
        button.link=ch;
        ui.selected.buttons.push(button);
        cleanup();
        ui.click.ok();
    }
    function snip(x,y,angle){
        const flake=document.createElement("i");
        flake.style.left=x/4.8+"%";flake.style.top=y/4.8+"%";frame.append(flake);
        const drift=24*Math.sin(angle)+Math.random()*40-20;
        const anim=flake.animate([{transform:"translate(0,0)"},{transform:"translate("+drift+"px,-12px) rotate(120deg)",offset:.28},
            {transform:"translate("+drift*1.3+"px,64px) rotate(340deg)",opacity:0}],{duration:480});
        anim.onfinish=()=>flake.remove();
    }
    function move(e){
        if(active!==e.pointerId)return;
        const r=pad.getBoundingClientRect(),x=480*(e.clientX-r.left)/r.width,y=480*(e.clientY-r.top)/r.height;
        const px=Math.min(480,Math.max(0,Math.round(x))),py=Math.min(480,Math.max(0,Math.round(y)));
        if(last&&px===last[0]&&py===last[1])return;
        send(px+481*py);
        carve(px,py);
    }
    function carve(x,y){
        const [a,b]=last||[x,y],length=Math.hypot(x-a,y-b);
        if(!last||length>0){
            const angle=Math.atan2(y-b,x-a);
            scissors.style.cssText="left:"+x/4.8+"%;top:"+y/4.8+"%;transform:translate(-50%,-50%) rotate("+angle+"rad)";
            travel+=length;
            if(travel>14){snip(x,y,angle);travel=0;}
            for(const pen of [sheet,c]){
                const scale=pen===sheet?1:.5;
                pen.globalCompositeOperation=pen===sheet?"destination-out":"source-over";
                pen.lineWidth=15*scale;pen.lineCap="round";pen.beginPath();
                pen.moveTo(a*scale,b*scale);pen.lineTo((x+(length?0:.1))*scale,y*scale);pen.stroke();
                pen.globalCompositeOperation="source-over";
            }
            last=[x,y];
        }
    }
    if(viewer){
        return {
            close:cleanup,
            receive(packet){
                if(done)return;
                clearTimeout(watch);watch=setTimeout(cleanup,120000);
                for(const n of packet){
                    if(n===-2){reset();last=null;continue;}
                    if(n===-1){
                        last=null;scissors.style.display="none";
                        cancelCountdown();
                        progress=bar.animate([{width:"0%"},{width:"100%"}],{duration:1250,fill:"forwards"});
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
                pad.animate([{transform:"scaleX(.1)"},{transform:"scaleX(1)"}],{duration:330});
            }
        };
    }
    find("button").onclick=()=>{reset();send(-2);};
    pad.onpointerdown=e=>{
        if(active!==null||done||e.button!==0)return;
        e.preventDefault();cancelCountdown();active=e.pointerId;last=null;strokeCount++;
        if(pad.setPointerCapture){
            try{pad.setPointerCapture(active);}catch{}
        }
        move(e);
    };
    pad.onpointermove=move;
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
        if(active!==e.pointerId)return;
        if(e.type==="pointerup")move(e);
        active=null;scissors.style.display="none";
        send(-1);
        const wait=1250;
        progress=bar.animate([{width:"0%"},{width:"100%"}],{duration:wait,fill:"forwards"});
        timer=setTimeout(submit,wait);
    };
};
export async function write(p,army,fallback){
    const next=p.chooseButton(["剪剪窗花 · "+(army?"一纸化五军":"八风顺变"),[[fallback],"tdnodes"]],true);
    const id=get.id(),auto=!next.isMine()&&!next.isOnline();
    next.set("lsjPaperId",id).set("lsjArmy",army).set("filterButton",function(button){
        const evt=_status.event;
        if(evt.isMine()&&lib.lsjWriting&&button.parentNode)lib.lsjWriting(button,evt.lsjArmy);
        return !evt.isMine()||!button.dataset.lsj;
    }).set("filterOk",function(){
        return !!ui.selected.buttons[0]?.link;
    });
    try{
        game.broadcastAll(function(token,writer,mode,ai){
            lib.lsjOpenPaper?.(token,writer,mode,ai);
        },id,p,army,auto);
        const value=(await next.forResult()).links?.[0];
        const ch=typeof value==="string"&&/^[\p{Script=Han}a-zA-Z]$/u.test(value)?value:fallback;
        game.broadcastAll(function(token,glyph){
            lib.lsjRevealPaper?.(token,glyph);
        },id,ch);
        if(auto)await game.delay(0.85);
        return ch;
    }finally{
        game.broadcastAll(function(token){lib.lsjClosePaper?.(token);},id);
    }
}
