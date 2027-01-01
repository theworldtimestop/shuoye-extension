import { lib, game, ui, _status } from "noname";
import { createTitanAsh } from "./miebaAsh.js";

const id = "shuoye_doom";
// 只保留下局出战的预约。旧版的永久解锁记录不再跳过符文选项。
export const armed = () => !!lib.config.extension_朔夜_doom_next;
const art = "extension/朔夜/image/shuoye_doom.jpg";
const sigil = `<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" aria-hidden="true">
 <circle r="94" stroke-width="1.2"/><circle r="90" stroke-dasharray="1 4.89" stroke-width="3"/><circle r="84"/>
 <g stroke-width="1.3"><path d="M0-83 72 42H-72Z M0 83 72-42H-72Z"/><circle r="64"/>
 ${Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+')" d="M0-82v13m-4-10 8 6m-8 0 8-6"/>').join("")}</g>
 <path fill="#061e18" d="m0-61 53 30v62L0 61l-53-30v-62z"/>
 <g stroke-width="3" stroke-linejoin="bevel"><path d="M-40 19-31-21 0-45 31-21 40 19 21 39M-21 39-40 19M-24-12 0-30 24-12 21 20 0 38-21 20Z"/>
 <path d="M-24-10-7-4l-2 6-15-5m48-7L7-4l2 6 15-5M0-8l-5 18H5ZM-13 22v-6h26v6M0 16v13m-6-13v10m12-10v10"/></g></svg>`;

function style() {
    if (document.getElementById("sy-doom-css")) return;
    const el = document.createElement("style");
    el.id = "sy-doom-css";
    el.textContent = `
    noname-poptip[poptip="shuoye_doom_term"],.sy-doom-definition .sy-doom-title {
        display:inline-block;white-space:nowrap;cursor:pointer;
        font-family:yuanli,MotoyaLMaru,"Microsoft YaHei",SimHei,sans-serif!important;
        font-weight:700!important;font-style:normal!important;letter-spacing:.08em!important;
        color:#ff2d95!important;text-shadow:none!important;text-decoration:none!important;
    }
    @supports ((-webkit-background-clip:text) or (background-clip:text)) {
        noname-poptip[poptip="shuoye_doom_term"],.sy-doom-definition .sy-doom-title {
            background-image:linear-gradient(90deg,#ff2d55,#ff7a18,#ffd400,#4dff6a,#00e5ff,#3d8bff,#c04cff,#ff2d55)!important;
            background-size:200% 100%!important;background-clip:text!important;-webkit-background-clip:text!important;
            -webkit-text-fill-color:transparent!important;animation:sy-doom-spectrum 3s linear infinite;
        }
        @keyframes sy-doom-spectrum {from{background-position:0% 50%}to{background-position:200% 50%}}
        @media (prefers-reduced-motion:reduce){noname-poptip[poptip="shuoye_doom_term"],.sy-doom-definition .sy-doom-title{animation:none;background-size:100% 100%!important}}
    }

    .sy-doom-definition .sy-doom-title{cursor:default}
    /* 鸽府包给 #poptip 设置了自动宽度。只固定杜姆词条，避免绝对定位的内容把弹窗压成竖线。 */
    #window>.dialog.popped.sy-doom-hint,
    #window>#poptip.dialog.popped.sy-doom-hint{
        width:132px!important;min-width:132px!important;z-index:2147483000!important;
        cursor:pointer;touch-action:manipulation;
        background:#071d16!important;border:0;box-shadow:inset 0 0 0 1px #4cc28588,0 4px 18px #0008;
    }
    .sy-doom-hint .content{box-sizing:border-box;padding:16px 0;font-size:20px!important;line-height:24px;text-align:center!important;white-space:nowrap}
    .dialog .skill:has(+div noname-poptip[poptip="shuoye_doom_term"]){font-size:16px!important;white-space:nowrap}
    .skillitem[data-id^="shuoye_doom_"],.skillitem[data-id^="shuoye_doom_"]>.skillitem-child{font-size:16px!important;letter-spacing:0!important;white-space:nowrap!important}
    .trigger>.skillitem[data-id^="shuoye_doom_"]{min-width:64px!important}
    .skillitem[data-id^="shuoye_doom_"]>.skillitem-child{-webkit-text-stroke-width:1px!important;opacity:.25!important}
    /* 绿光只落在杜姆的正文与标题上，彩色定义保留自己的渐变和点击区域。 */
    .sy-doom-ink,
    .dialog:has(.skill+div noname-poptip[poptip="shuoye_doom_term"]) :is(.content>.caption:first-child,.content>.caption:nth-child(2)>.text.center,.content>.text.center.pointerdiv),
    strong:has(~.sy-doom-ink),.dialog .skill:has(+div .sy-doom-ink),.sy-doom-view .characterintro,.sy-doom-view .characterintro :is(.character-title,rt,ruby>span,.text){
        color:#85fbb2!important;text-shadow:none!important;-webkit-text-stroke:0!important
    }
    @supports ((-webkit-background-clip:text) or (background-clip:text)) {
        .sy-doom-ink,
        .dialog:has(.skill+div noname-poptip[poptip="shuoye_doom_term"]) :is(.content>.caption:first-child,.content>.caption:nth-child(2)>.text.center,.content>.text.center.pointerdiv),
        strong:has(~.sy-doom-ink),.dialog .skill:has(+div .sy-doom-ink),.sy-doom-view .characterintro,.sy-doom-view .characterintro :is(.character-title,rt,ruby>span,.text){
            background-image:linear-gradient(108deg,#81efad 0%,#57e794 18%,#9bffc0 34%,#ecfff0 41%,#98ffbe 48%,#59e99c 66%,#b1ffca 84%,#81efad 100%)!important;
            background-size:235% 100%!important;background-clip:text!important;-webkit-background-clip:text!important;
            -webkit-text-fill-color:transparent!important;animation:sy-doom-current 5.4s linear infinite;
        }
        /* 局内两行标题的光带较窄，短称号也能看清绿色。 */
        .dialog:has(.skill+div noname-poptip[poptip="shuoye_doom_term"]) :is(.content>.caption:first-child,.content>.caption:nth-child(2)>.text.center),
        .sy-doom-modal .sy-doom-ink{
            background-image:linear-gradient(108deg,#43f48c,#74ffa9 29%,#c2ffce 41%,#69ffa8 53%,#23e481 76%,#43f48c)!important;
        }
        @keyframes sy-doom-current{from{background-position:100% 50%}to{background-position:-74.074% 50%}}
    }
    .popup-container.sy-doom-view{
        isolation:isolate;overflow:hidden;
        background:radial-gradient(ellipse at 73% 8%,#0a592ebd,transparent 56%),linear-gradient(145deg,#03120ff0,#00120cde 65%,#001b11ed)!important;
    }
    .sy-doom-haze,.sy-doom-haze::before,.sy-doom-haze::after{
        position:absolute!important;inset:0;pointer-events:none;overflow:hidden;user-select:none
    }
    .sy-doom-haze{opacity:.94;animation:sy-doom-arrive .4s ease-out both}
    .sy-doom-haze::before{content:"";
        background:radial-gradient(ellipse 52% 45% at 70% -10%,#a2ffce95,#15ea8130 48%,transparent),
            radial-gradient(ellipse 40% 34% at 0 97%,#04ff8255,transparent),
            repeating-conic-gradient(from 135deg at 75% -19%,transparent 0 3deg,#4fff9510 5deg,transparent 6deg 10deg,#69ffaf19 12deg,transparent 20deg);
        mask-image:linear-gradient(transparent,#fff 3%,#fff9 49%,#fff2 77%,#fffc);
        animation:sy-doom-rays 8s ease-in-out infinite alternate
    }
    .sy-doom-haze::after{content:"";background:radial-gradient(ellipse at 50% 47%,transparent 52%,#02150b20 76%,#000b06aa)}
    .sy-doom-haze>canvas{position:absolute!important;display:block!important;pointer-events:none;mix-blend-mode:screen;
        inset:-18% auto auto -16%!important;width:132%!important;height:136%!important;opacity:.72;
        mask-image:radial-gradient(ellipse at 49% 48%,#0003 10%,#000b 49%,black 78%);animation:sy-doom-mist 24s ease-in-out infinite alternate}
    .sy-doom-haze>canvas+canvas{opacity:.44;animation:sy-doom-billow 29s ease-in-out infinite alternate}
    .sy-doom-haze>i{position:absolute;display:block;width:2px;height:2px;border-radius:50%;background:#b7ffce;
        box-shadow:0 0 5px #40ff92,0 0 12px #00e76f;animation:sy-doom-mote 8s linear infinite}
    @keyframes sy-doom-arrive{from{opacity:0}}
    @keyframes sy-doom-rays{from{transform:scale(1.02);opacity:.64}to{transform:scale(1.14);opacity:1}}
    @keyframes sy-doom-mist{from{transform:translate3d(-8%,8%,0) scale(1.03)}to{transform:translate3d(8%,-7%,0) scale(1.2)}}
    @keyframes sy-doom-billow{from{transform:translate3d(7%,7%,0) scale(-1.15,1.07)}to{transform:translate3d(-7%,-9%,0) scale(-1,1.27)}}
    @keyframes sy-doom-mote{0%{opacity:0;transform:translate(0,50px)}24%{opacity:.78}74%{opacity:.38}100%{opacity:0;transform:translate(28px,-104px)}}
    .sy-doom-view>.menubg.charactercard{
        background:radial-gradient(ellipse at 100% 100%,#0c3b2996,transparent 66%),linear-gradient(138deg,#102e24fa,#031812fa 57%,#041b12fa)!important;
        max-height:calc(100% - 24px);border-radius:12px!important;box-shadow:0 0 0 1px #94ffc78c,0 0 0 5px #022116c9,0 0 0 6px #66e0a344,0 13px 56px #000a,0 0 68px #09ff8840,inset 0 0 38px #2cff7710!important;
        color:#92ffba!important;text-shadow:none;z-index:1;isolation:isolate
    }
    .sy-doom-view>.charactercard>.sy-doom-crest{position:absolute;right:7%;bottom:6%;width:30%;opacity:.084;pointer-events:none;color:#86ffc0;z-index:-1}
    .sy-doom-view>.charactercard>.sy-doom-crest svg{display:block;width:100%;height:auto}
    .sy-doom-view>.menubg.charactercard .menubutton.large:not(.ava){
        background:linear-gradient(#12382c,#08221c)!important;box-shadow:inset 0 0 0 1px #7affb333,0 1px 4px #001309c9!important;
        border-radius:5px;color:#81ffb0!important;text-shadow:none!important;vertical-align:top;
    }
    .sy-doom-view>.menubg.charactercard .menubutton.large:not(.ava):is(.active,:hover){
        background:linear-gradient(#17623d,#064329)!important;box-shadow:inset 0 0 0 1px #96ffc6b8,inset 0 -2px 0 #30e98699,0 0 14px #21ff8935!important
    }
    .sy-doom-view .menubutton>.sy-doom-ink{pointer-events:none}
    .sy-doom-view .menubutton.unselectable{opacity:.66!important}
    .sy-doom-view>.menubg.charactercard>.menubutton.large.ava{height:calc(100% - 92px);background:#0e3726!important;box-shadow:0 0 0 1px #8affb357,0 0 17px #0aff7720!important}
    .sy-doom-view>.menubg.charactercard>.characterskill{display:flex;gap:5px;padding-right:13px;height:54px}
    .sy-doom-view>.menubg.charactercard>.characterskill>.menubutton.large{
        flex:1 1 0;min-width:0;text-align:center;margin-right:0;font-size:clamp(12px,2vw,16px);padding-inline:2px
    }
    .sy-doom-view>.menubg.charactercard .characterintro.intro2{height:calc(100% - 72px)}
    .sy-doom-view>.menubg.charactercard .characterintro:not(.intro2){height:calc(100% - 22px)}
    .sy-doom-view>.menubg.charactercard .characterintro{
        padding:15px;box-sizing:border-box;width:60.2%;left:38%;line-height:1.7;font-size:16px;overflow:auto!important;
        box-shadow:inset 0 0 0 1px #8affc229,inset 0 0 28px #0005!important;border-radius:6px;
        scrollbar-width:thin;scrollbar-color:#367c54 transparent;
    }
    .sy-doom-view .characterintro .character-title{line-height:1.7;margin-bottom:12px}
    .sy-doom-view .characterintro hr{border:0;height:1px;background:linear-gradient(90deg,#54ff9233,#72ffaf6b,transparent)}
    .sy-doom-view .characterintro ruby{font-size:1.18em;letter-spacing:.08em}
    .sy-doom-view .characterintro ruby rt{font:500 10px/1.3 Consolas,monospace;letter-spacing:.02em}
    .sy-doom-view>.menubg.charactercard .characterintro.intro2>div:first-child:has(ruby){
        display:block!important;margin:1px 0 13px!important;padding:0 0 10px;border-bottom:1px solid #7dffa72b
    }
    @media(max-width:600px) and (orientation:landscape){
        .sy-doom-view>.menubg.charactercard{width:95%}
        .sy-doom-view>.menubg.charactercard>.characterskill{gap:2px;padding:0 6px}
        .sy-doom-view>.menubg.charactercard>.characterskill>.menubutton.large{padding-inline:0;font-size:clamp(10px,2.55vw,14px)}
        .sy-doom-view>.menubg.charactercard .characterintro{font-size:14px;padding:10px}
    }
    @media(max-width:600px) and (orientation:portrait){
        .sy-doom-view>.menubg.charactercard{height:min(690px,94%);width:94%}
        .sy-doom-view>.menubg.charactercard>.menubutton.large.ava{width:34%;height:26%;left:3%;top:2%}
        .sy-doom-view>.menubg.charactercard>.menubutton.large:is(.ban,.introButton,.fav,.skillButton){width:26%;height:36px;line-height:36px}
        .sy-doom-view>.menubg.charactercard>.menubutton.large:is(.ban,.introButton){right:32%}
        .sy-doom-view>.menubg.charactercard>.menubutton.large:is(.fav,.skillButton){right:4%}
        .sy-doom-view>.menubg.charactercard>.menubutton.large:is(.ban,.fav){top:calc(15% - 42px)}
        .sy-doom-view>.menubg.charactercard>.menubutton.large:is(.introButton,.skillButton){top:calc(15% + 3px)}
        .sy-doom-view>.menubg.charactercard>.characterskill{left:1%;right:1%;top:28%;padding:0 4px;gap:3px}
        .sy-doom-view>.menubg.charactercard>.characterskill>.menubutton.large{font-size:clamp(11px,3.6vw,16px);padding-inline:1px}
        .sy-doom-view>.menubg.charactercard .characterintro.intro2{left:3%;width:94%;top:calc(28% + 49px);height:calc(72% - 63px)}
        .sy-doom-view>.menubg.charactercard .characterintro:not(.intro2){left:3%;width:94%;top:30%;height:67%}
        .sy-doom-view>.charactercard>.sy-doom-crest{width:51%}
    }
    .sy-doom-denied{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);pointer-events:none;
        z-index:2147483647;display:flex;align-items:center;justify-content:center;gap:16px;padding:18px 40px;
        background:linear-gradient(130deg,#051d14fa,#092f24fa);border:1px solid #76ffb786;border-radius:5px;
        box-shadow:0 0 0 4px #02140c99,0 12px 46px #0009,0 0 24px #31ff8833;
        font:700 26px/1.5 "Microsoft YaHei",serif;letter-spacing:.22em;color:#85fbb2;white-space:nowrap}
    .sy-doom-denied>svg{width:44px;height:44px;filter:drop-shadow(0 0 6px #28fc8755)}
    @media(prefers-reduced-motion:reduce){
        .sy-doom-haze,.sy-doom-haze>*,.sy-doom-haze::before,.sy-doom-ink,
        .dialog:has(.skill+div noname-poptip[poptip="shuoye_doom_term"]) :is(.content>.caption:first-child,.content>.caption:nth-child(2)>.text.center,.content>.text.center.pointerdiv),
        strong:has(~.sy-doom-ink),.dialog .skill:has(+div .sy-doom-ink),.sy-doom-view .characterintro,.sy-doom-view .characterintro *:not(noname-poptip){animation:none!important}
    }
    .button.sy-doom-lock {background:#02120e!important;isolation:isolate;overflow:hidden}
    .button.sy-doom-lock>*:not(.sy-doom-rune){visibility:hidden!important}
    .sy-doom-rune {position:absolute!important;inset:0!important;width:auto!important;height:auto!important;display:grid!important;place-items:center;background:radial-gradient(ellipse,#087947 0%,#02251b 46%,#010a09 92%);box-shadow:inset 0 0 0 1px #55f2a890,inset 0 0 12px #031810;pointer-events:none;z-index:99}
    .sy-doom-rune svg,.sy-doom-modal svg {width:93%;color:#9fffc4;filter:drop-shadow(0 0 4px #22ff87);animation:sy-doom-light 3.4s ease-in-out infinite alternate}
    @keyframes sy-doom-light {from{opacity:.68}to{opacity:1;filter:drop-shadow(0 0 8px #16fb83)}}
    .sy-doom-modal{display:grid;place-items:center;position:fixed;inset:0;z-index:2147483646;background:#000b;backdrop-filter:blur(5px);color:#ebfff3;font:16px/1.55 system-ui;text-align:center;text-shadow:none}
    .sy-doom-modal article{width:min(380px,85vw);max-height:86vh;overflow:auto;padding:20px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 0,#155640,#071e19 48%,#031411);border:1px solid #75c998;outline:1px solid #44a77966;outline-offset:4px;box-shadow:0 8px 80px #00cc6430}
    .sy-doom-modal svg{width:min(132px,26vh)}
    .sy-doom-modal h2{font:600 23px/1.3 serif;letter-spacing:.08em;color:#daffdd;margin:7px 0 12px}
    .sy-doom-modal p{font-size:14px;color:#bddecc;margin:8px 0 14px}
    .sy-doom-modal button{display:block;background:#103b30;color:#deffec;cursor:pointer;font:inherit;border:1px solid #5ca583;letter-spacing:.04em;margin:8px auto 0;padding:8px;width:100%;border-radius:3px}
    .sy-doom-modal button:hover,.sy-doom-modal button:focus-visible{background:#196043;border-color:#a2ffb8}
    .sy-doom-modal img{height:min(185px,28vh);width:100%;object-fit:cover;object-position:50% 18%;mask-image:linear-gradient(black 78%,transparent)}
    .sy-doom-camp{pointer-events:none;position:absolute!important;left:58%;top:4px;transform:translateX(-50%);z-index:92;background:#031510ed;border:1px solid currentColor;box-shadow:0 1px 5px #000;white-space:nowrap;letter-spacing:0;padding:1px 4px;border-radius:3px;font:600 12px/1.3 "Microsoft YaHei",sans-serif;text-shadow:0 1px #000}
    .sy-doom-camp[data-fog="1"]::after{content:"·雾";margin-left:2px;color:#a2efc8}
    @media(prefers-reduced-motion:reduce){.sy-doom-rune svg,.sy-doom-modal svg{animation:none}}`;
    document.head.appendChild(el);
}

// 用扭曲的分形噪声画两层雾。只生成一张小纹理，之后由合成器移动，关闭资料页即随原窗口移除。
let mist;
function fogTexture() {
    if (mist) return mist;
    const canvas = document.createElement("canvas");
    const w = canvas.width = lib.config.low_performance ? 384 : 576;
    const h = canvas.height = w * 5 / 8;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const frame = ctx.createImageData(w,h);
    const field = new Float32Array(256*256);
    // 独立种子，打开资料页不会消耗对局随机数。
    let seed = 615;
    for (let i=0; i<field.length; i++) {
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        field[i] = seed / 4294967296;
    }
    function noise(x,y) {
        const i = Math.floor(x), j = Math.floor(y);
        let u = x-i, v = y-j;
        u *= u*(3-2*u); v *= v*(3-2*v);
        const a = i&255, b = (i+1)&255, c = (j&255)<<8, d = ((j+1)&255)<<8;
        return (field[c+a]*(1-u)+field[c+b]*u)*(1-v) + (field[d+a]*(1-u)+field[d+b]*u)*v;
    }
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
        const s = x/w*6.2, t = y/h*4.2;
        const a = s+1.56*noise(s*.84+22,t*.93)+.38*noise(s*2+7,t*2);
        const b = t+1.43*noise(s*.93,t*.8+13)+.32*noise(s*2+54,t*2);
        const n = .48*noise(a,b)+.27*noise(a*2.1,b*2.1)+.14*noise(a*4.5,b*4.5)+
            .07*noise(a*9,b*9)+.04*noise(a*18,b*18);
        const l = Math.max(0,(n-.25)*1.6);
        const f = Math.max(0,1-Math.abs(n-.54)*9);
        const v = l*l+.15*f*f*f;
        const k = (y*w+x)*4;
        frame.data[k] = 4+v*64;
        frame.data[k+1] = 144+v*175;
        frame.data[k+2] = 71+v*100;
        frame.data[k+3] = v*245;
    }
    ctx.putImageData(frame,0,0);
    mist = canvas;
    return canvas;
}
function detailAtmosphere(card) {
    const layer = card?.parentNode;
    if (!layer || layer.classList.contains("sy-doom-view")) return;
    layer.classList.add("sy-doom-view");
    const haze = document.createElement("div");
    haze.className = "sy-doom-haze";
    haze.setAttribute("aria-hidden","true");
    layer.insertBefore(haze,card);
    const texture = fogTexture();
    if (texture) {
        for (let i=0; i<2; i++) {
            const sheet = texture.cloneNode(false);
            sheet.getContext("2d")?.drawImage(texture,0,0);
            haze.appendChild(sheet);
        }
    }
    for (let i=0; i<(lib.config.low_performance ? 18 : 36); i++) {
        const spark = document.createElement("i");
        spark.style.cssText = "left:"+(i*37.13%100)+"%;top:"+(i*57.79%112)+"%;animation-duration:"+
            (6+i%9)+"s;animation-delay:-"+(i*3.35%12)+"s";
        haze.appendChild(spark);
    }
    const crest = document.createElement("span");
    crest.className = "sy-doom-crest";
    crest.innerHTML = sigil;
    card.appendChild(crest);
    // 保留引擎按钮节点、link 和监听器，按钮背景与文字渐变分别绘制。
    for (const btn of card.querySelectorAll(".menubutton:not(.ava)")) {
        if (btn.childElementCount || !btn.textContent) continue;
        const label = document.createElement("span");
        label.className = "sy-doom-ink";
        label.textContent = btn.textContent;
        btn.replaceChildren(label);
    }
}
function denyUnlock() {
    const box = document.createElement("div");
    box.className = "sy-doom-denied";
    box.setAttribute("role","alert");
    box.innerHTML = sigil + '<span class="sy-doom-ink">不许玩</span>';
    document.body.appendChild(box);
    box.animate?.([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.82},{opacity:0}],1800);
    setTimeout(() => box.remove(),1810);
}

function paint(button) {
    style();
    // 原版 touchstart 会在 500ms 后弹简介，符文接管 touchend 后原版无法取消计时。
    // 仅解绑这个按钮的长按，保留菜单的触屏滚动和其余武将的简介。
    button.removeEventListener("touchstart", ui.click.longpressdown);
    button._nopup = true;
    button._customintro = () => false;
    button.classList.add("sy-doom-lock");
    button.setAttribute("aria-label", "神秘符文");
    if (button.querySelector(".sy-doom-rune")) return;
    const rune = document.createElement("span");
    rune.className = "sy-doom-rune";
    rune.innerHTML = sigil;
    button.appendChild(rune);
}
// 选项二只对当前打开的面板有效，返回武将栏后再次点击要重选。
let viewingButton;
function portal(button, confirmed = false) {
    document.querySelector(".sy-doom-modal")?.remove();
    document.querySelector(".sy-doom-denied")?.remove();
    const panel = document.createElement("section");
    panel.className = "sy-doom-modal";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    const box = document.createElement("article");
    panel.appendChild(box);
    const close = () => { panel.remove(); button.focus?.(); };
    panel.onclick = e => { e.stopPropagation(); if (e.target === panel) close(); };
    panel.onkeydown = e => { e.stopPropagation(); if (e.key === "Escape") close(); };
    const option = (name, fn) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = name;
        b.onclick = e => { e.stopPropagation(); close(); fn?.(); };
        box.appendChild(b);
    };
    if (!confirmed) {
        box.innerHTML = sigil + "<h2>神秘武将</h2>";
        option("1　我就是要玩口也！", denyUnlock);
        option("2　我保证不用来干坏事", () => portal(button, true));
    } else {
        const avatar = document.createElement("img");
        avatar.src = lib.assetURL + art;
        box.appendChild(avatar);
        box.insertAdjacentHTML("beforeend", '<h2 class="sy-doom-ink">维克多·冯·杜姆</h2><p class="sy-doom-ink">毁灭博士　·　魔　·　828 / 828　·　SSS</p><p>单机或房主专用。照常选将，开局时替换你所选的武将，仅限一局。请确保联机各端均已更新朔夜。</p>');
        option(armed() ? "取消下局出战" : "指定下局出战", () => {
            game.saveExtensionConfig("朔夜", "doom_next", !armed());
            lib.shuoyeDoom.arm();
            portal(button, true);
        });
        option("查看武将", () => {
            viewingButton = button;
            try {
                ui.click.charactercard(id, button, true);
            } finally {
                viewingButton = undefined;
            }
        });
        option("返回");
    }
    document.body.appendChild(panel);
    box.querySelector("button").focus();
}

export function installPortal() {
    style();
    const create = ui.create.buttons;
    if (create.syDoom) return;
    const show = ui.click.charactercard;
    ui.click.charactercard = function (name, source) {
        if (name === id && source?.classList?.contains("sy-doom-lock") && source !== viewingButton) return;
        const previous = ui.window?.lastElementChild;
        const result = show.apply(this,arguments);
        if (name === id && ui.window?.lastElementChild !== previous) {
            const layer = ui.window?.lastElementChild;
            if (layer?.classList.contains("popup-container")) detailAtmosphere(layer.querySelector(".menubg.charactercard"));
        }
        return result;
    };
    ui.create.buttons = function (list, type, position) {
        const buttons = create.apply(this, arguments);
        if (type !== "character" || !["shuoye","mode_favourite","mode_banned"].includes(position?.node?.mode) || !list.includes(id)) return buttons;
        for (const button of buttons) {
            if (button.link !== id) continue;
            paint(button);
            button.tabIndex = 0;
            const open = e => {
                if (e.type === "keydown" && !["Enter", " "].includes(e.key)) return;
                e.stopImmediatePropagation();
                e.preventDefault();
                if (e.type === "touchend") {
                    ui.click.longpresscancel?.call(button);
                    if (_status.dragged) return;
                }
                portal(button);
            };
            for (const k of ["click", "contextmenu", "keydown", "touchend"]) button.addEventListener(k, open, true);
        }
        return buttons;
    };
    ui.create.buttons.syDoom = true;
}

// 十周年 UI 有几套皮肤直接截取前两个字。只还原杜姆的文字及描边层，保留角标和按钮事件。
export function keepSkillNames() {
    const root = ui.window || ui.arena;
    if (!root) return () => {};
    function restore(node) {
        const id = node.dataset?.id;
        if (!id?.startsWith("shuoye_doom_") || !node.classList.contains("skillitem")) return;
        const name = lib.translate[id + "_ab"];
        if (!name) return;
        const short = name.slice(0, 2);
        for (const label of [node, ...node.querySelectorAll(".skillitem-child")]) {
            for (const child of label.childNodes) {
                if (child.nodeType === 3 && child.data === short) child.data = name;
            }
        }
    }
    root.querySelectorAll('.skillitem[data-id^="shuoye_doom_"]').forEach(restore);
    const observer = new MutationObserver(records => {
        for (const record of records) restore(record.target);
    });
    observer.observe(root, { subtree:true, attributes:true, attributeFilter:["data-id"] });
    return () => observer.disconnect();
}

export function badge(p, row) {
    style();
    let b = p.querySelector(".sy-doom-camp");
    if (!b) {
        b = document.createElement("span");
        b.className = "sy-doom-camp";
        p.appendChild(b);
    }
    const name = ["杜姆", "阵营一", "阵营二", "阵营三"][row.team];
    if (b.textContent !== name) b.textContent = name;
    b.style.color = ["#80ffad", "#f7ba80", "#90caff", "#e6b2ff"][row.team];
    b.dataset.fog = row.fog ? "1" : "0";
    b.title = "本轮用牌 " + row.cards + " · 发动技能 " + row.skills + (row.ban ? " · 不可获得牌" : "");
}

// 演出只读屏幕坐标，无参考游戏时钟的暂停和回调；切后台也有独立清理。
export function play(p, kind) {
    if (!p?.isConnected || document.hidden) return;
    const low = !!lib.config.low_performance;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dust = kind === "ash";
    const box = p.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // 角色矩形和灰烬用的都是视口坐标。挂到 body 外，避免手机布局再次缩放整个特效层。
    const layer = document.createElement("div");
    layer.className = "sy-doom-fx";
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:1025;overflow:hidden;transition:none";
    const rune = document.createElement("div");
    rune.innerHTML = sigil;
    rune.firstElementChild.style.cssText = "display:block;width:100%;height:100%";
    rune.style.cssText = "position:absolute;transition:none;color:#afffd3;filter:drop-shadow(0 0 6px #00ee84);opacity:0";
    let last;
    function place(rect) {
        if (!rect.width || !rect.height) return;
        if (last && rect.left === last.left && rect.top === last.top && rect.width === last.width && rect.height === last.height) return;
        last = rect;
        const w = Math.max(rect.width * 1.48, 104);
        rune.style.width = rune.style.height = w + "px";
        rune.style.left = rect.left + (rect.width - w) / 2 + "px";
        rune.style.top = rect.top + (rect.height - w) / 2 + "px";
    }
    place(box);
    layer.appendChild(rune);
    document.documentElement.appendChild(layer);
    const ms = dust ? 1000 : kind === "fog" ? 1150 : 820;
    const duration = reduced ? 350 : ms;
    rune.animate?.([{opacity:0,transform:"scale(.6) rotate(-28deg)"},{opacity:.94,offset:.32},{opacity:0,transform:"scale(1.14) rotate(12deg)"}], {duration,easing:"ease-out"});
    let ash, canvas, c, raf;
    function stop() {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        ash?.stop();
        layer.remove();
    }
    const timer = setTimeout(stop, ms + 840);
    if (dust) {
        canvas = document.createElement("canvas");
        canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
        layer.appendChild(canvas);
        c = canvas.getContext("2d");
        if (c) {
            ash = createTitanAsh([p], low, reduced);
            ash.warm();
        }
    }
    const start = performance.now();
    function frame(t) {
        const elapsed = t - start;
        if (elapsed < duration && p.isConnected && !p.classList.contains("dead")) place(p.getBoundingClientRect());
        if (ash) {
            const time = elapsed * 1.62;
            if (time > ash.duration) return stop();
            if (canvas.width !== innerWidth) canvas.width = innerWidth;
            if (canvas.height !== innerHeight) canvas.height = innerHeight;
            c.clearRect(0, 0, canvas.width, canvas.height);
            ash.draw(c, time);
        } else if (elapsed >= duration) return stop();
        raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
}
