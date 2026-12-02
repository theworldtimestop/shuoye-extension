import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【维吉尔·次元斩·绝】蓝色演出 + 台词（归属：朔夜扩展 · 维吉尔 / 阎魔刀）
//
// 时间轴（0 秒 = 台词开始播放，第 8.0 秒出伤害）：
//   0.0s      世界立刻灰化（类似一中杀博卓卡斯替），整场只有本演出的蓝光是彩色的
//   0.0-1.5s  维吉尔武将牌中心发出一圈蓝色光环，向外扩大至铺满全场；蓝色雾气同时铺开
//   1.5-2.0s  光环 0.5s 收回到维吉尔（第 2 秒收完），雾气被吸回去
//   2.0-3.0s  收缩到位立刻开斩：被斩角色高亮（全灰里唯一的彩色）+ 又长又细的刀光（每道蓝刀都贴一道白刀）杂乱铺满全场 + 整屏/武将牌抖动
//   3.0-7.8s  斩击停止，满屏刀光定格在画面上不再变化
//   7.8-8.0s  画面裂成玻璃（全屏随机碎片）
//   8.0s      出伤：玻璃碎掉、碎片受重力往下掉，世界同时恢复彩色（伤害由 lib.shuoyeWj.ciyuanjueSettle 结算）
//   9.4s      碎片落完，撤掉全部特效
//
// 约定：
//   1. 需要下发到客机的函数只能引用 window.shuoyeWjFx 与可序列化参数（playerid / 数字），
//      不得引用本模块的闭包变量，否则客机上会 undefined；
//   2. 所有 DOM / 动画 / 音频失败都静默降级，绝不打断结算；
//   3. 演出节点全部挂在同一个 #shuoye-wj-jue-layer 下，清理就是移除这一个节点。
// ============================================================================

const FX_STYLE_ID = "shuoye-wj-jue-style";
const FX_LAYER_ID = "shuoye-wj-jue-layer";
const FX_VOICE = "ext:朔夜/audio/skill/shuoye_wj_ym_ciyuanjue1.mp3";

// ---- 时间轴（毫秒）----
const FX_TOTAL = 8000; // 台词第 8 秒出伤害
const FX_HIT_AT = 2000; // 光圈 0.5s 收完的那一刻：目标高亮 + 斩击开始
const FX_FREEZE_AT = 3000; // 斩击到第 3 秒停止，刀光定格在画面上
const FX_BREAK_AT = 7830; // 画面开始裂成玻璃
const FX_SHATTER_AT = 8000; // 出伤：玻璃碎掉、碎片往下掉 + 世界恢复彩色
const FX_RESTORE_AT = 9400; // 碎片落完，撤掉全部特效
const FX_DEDUPE = 260; // 双路广播去重窗口

const CSS = `
.swj-jue-root{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;overflow:hidden;}
.swj-jue-root div,.swj-jue-root canvas{pointer-events:none;}
.swj-jue-dome,.swj-jue-ring,.swj-jue-ring2,.swj-jue-ring-back{position:absolute;left:var(--vx);top:var(--vy);width:calc(var(--R) * 2);height:calc(var(--R) * 2);margin-left:calc(var(--R) * -1);margin-top:calc(var(--R) * -1);border-radius:50%;box-sizing:border-box;transform-origin:50% 50%;will-change:transform,opacity;}
/* 球壳：给平铺的光环补一层立体感（中心透明，边缘发亮的球面） */
.swj-jue-dome{filter:blur(2px);
background:radial-gradient(circle at 36% 28%,rgba(205,240,255,.22),rgba(80,170,255,.07) 40%,rgba(20,60,150,0) 60%),
radial-gradient(circle at 66% 76%,rgba(130,210,255,.20),rgba(30,90,200,.06) 46%,rgba(10,30,90,0) 66%),
radial-gradient(circle,rgba(90,180,255,0) 52%,rgba(120,205,255,.14) 72%,rgba(70,150,255,.30) 84%,rgba(20,70,180,0) 96%),
linear-gradient(150deg,rgba(255,255,255,.10),rgba(255,255,255,0) 42%);
animation:swjJueDomeIn 1.5s cubic-bezier(.22,.72,.2,1) forwards,swjJueDomeOut .45s ease-out 1.5s forwards;}
/* 主光环：外发光 + 内侧亮边，看起来像有厚度的光墙 */
.swj-jue-ring{border:3px solid rgba(130,208,255,.95);
box-shadow:0 0 14px 3px rgba(95,185,255,.95),0 0 46px 12px rgba(40,120,230,.5),inset 0 0 28px 9px rgba(150,222,255,.55);
animation:swjJueRingIn 1.5s cubic-bezier(.22,.72,.2,1) forwards,swjJueRingFade .3s ease-out 1.5s forwards;}
.swj-jue-ring::before{content:"";position:absolute;inset:4.5%;border-radius:50%;border:1px dashed rgba(180,232,255,.42);animation:swjJueSpin 7s linear infinite;}
.swj-jue-ring::after{content:"";position:absolute;inset:-2.4%;border-radius:50%;border:1px solid rgba(226,246,255,.55);filter:blur(1.2px);}
/* 内侧滞后环：透视差，拉开前后层次 */
.swj-jue-ring2{border:1px solid rgba(120,200,255,.5);filter:blur(1.5px);
box-shadow:inset 0 0 22px 6px rgba(120,205,255,.35);
animation:swjJueRing2In 1.5s cubic-bezier(.22,.72,.2,1) forwards,swjJueRing2Fade .3s ease-out 1.5s forwards;}
/* 收缩环：从全场边缘收回到维吉尔 */
.swj-jue-ring-back{opacity:0;border:2px solid rgba(150,218,255,.92);
box-shadow:0 0 12px 3px rgba(95,185,255,.85),inset 0 0 22px 7px rgba(150,222,255,.45);
animation:swjJueRingBack .5s cubic-bezier(.4,.05,.5,1) 1.5s forwards;}
.swj-jue-ring-back::before{content:"";position:absolute;inset:3%;border-radius:50%;border:1px solid rgba(226,246,255,.45);filter:blur(.8px);}
/* 蓝色雾气：一层底雾 + 若干缓慢漂移的光斑 */
.swj-jue-mist{position:absolute;inset:-8%;transform-origin:var(--vx) var(--vy);opacity:0;
animation:swjJueMistIn .8s ease-out .5s forwards,swjJueMistSuck .5s ease-in 1.5s forwards;}
.swj-jue-mist-base{position:absolute;inset:0;filter:blur(18px);opacity:.85;
background:radial-gradient(ellipse at 30% 35%,rgba(120,200,255,.32),rgba(60,140,240,.12) 38%,rgba(20,60,150,0) 62%),
radial-gradient(ellipse at 72% 66%,rgba(150,220,255,.28),rgba(50,130,230,.10) 40%,rgba(20,60,150,0) 64%),
radial-gradient(ellipse at 52% 88%,rgba(90,175,255,.26),rgba(30,90,200,.08) 44%,rgba(10,30,90,0) 70%);}
.swj-jue-fog{position:absolute;border-radius:50%;filter:blur(24px);mix-blend-mode:screen;will-change:transform,opacity;
background:radial-gradient(circle at 50% 50%,rgba(170,226,255,.55),rgba(70,150,240,.30) 42%,rgba(30,80,190,0) 72%);
animation:swjJueFogDrift var(--fdur,9s) ease-in-out infinite alternate;}
/* 目标高亮：全灰画面里唯一恢复彩色的那一块（原牌被灰化，这里是头像副本） */
.swj-jue-hit{position:absolute;box-sizing:border-box;border-radius:6px;overflow:hidden;transform-origin:50% 50%;
box-shadow:0 0 0 2px rgba(150,220,255,.92),0 0 18px 5px rgba(90,185,255,.85),0 0 46px 14px rgba(40,120,230,.55),inset 0 0 26px 8px rgba(190,238,255,.5);
animation:swjJueHitIn .2s ease-out forwards,swjJueShake .5s ease-out infinite;}
.swj-jue-hit > .swj-jue-face{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:6px;
background-size:cover;background-position:center;filter:brightness(1.16) saturate(1.3) contrast(1.06);}
.swj-jue-hit > .swj-jue-face::after{content:"";position:absolute;inset:0;background:linear-gradient(150deg,rgba(180,235,255,.35),rgba(180,235,255,0) 46%);}
.swj-jue-spot{position:absolute;border-radius:50%;filter:blur(14px);mix-blend-mode:screen;
background:radial-gradient(circle,rgba(150,215,255,.55),rgba(60,140,240,.24) 46%,rgba(20,60,160,0) 72%);
animation:swjJueSpotPulse 1.4s ease-in-out infinite;}
.swj-jue-flash{position:absolute;inset:0;opacity:0;
background:radial-gradient(circle at var(--fx) var(--fy),rgba(240,252,255,.95),rgba(140,210,255,.45) 26%,rgba(40,100,220,0) 62%);
animation:swjJueFlash .55s ease-out forwards;}
.swj-jue-canvas{position:absolute;left:0;top:0;width:100%;height:100%;}
/* 把被灰化的战场压暗（比在整屏元素上挂 brightness 滤镜便宜得多） */
.swj-jue-veil{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(8,10,16,.42);}
/* 手机端减负：大面积/带运动的元素不再挂 filter（每帧重栅格化会闪屏） */
.swj-jue-mobile .swj-jue-dome{filter:none;}
.swj-jue-mobile .swj-jue-hit > .swj-jue-face{filter:none;}
.swj-jue-mobile .swj-jue-hit > .swj-jue-face::after{background:linear-gradient(150deg,rgba(200,240,255,.45),rgba(200,240,255,.06) 62%);}
@keyframes swjJueDomeIn{0%{transform:scale(var(--s0));opacity:0}18%{opacity:.9}100%{transform:scale(1);opacity:.92}}
@keyframes swjJueDomeOut{0%{transform:scale(1);opacity:.92}100%{transform:scale(1.05);opacity:0}}
@keyframes swjJueRingIn{0%{transform:scale(var(--s0));opacity:.12}12%{opacity:1}100%{transform:scale(1);opacity:.85}}
@keyframes swjJueRing2In{0%{transform:scale(var(--s0));opacity:0}20%{opacity:.75}100%{transform:scale(.985);opacity:.6}}
@keyframes swjJueRingFade{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.05);opacity:0}}
@keyframes swjJueRing2Fade{0%{transform:scale(.985);opacity:.6}100%{transform:scale(1.03);opacity:0}}
@keyframes swjJueRingBack{0%{transform:scale(1);opacity:0}14%{opacity:.95}78%{opacity:.9}100%{transform:scale(var(--s0));opacity:0}}
@keyframes swjJueSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes swjJueMistIn{from{opacity:0}to{opacity:1}}
@keyframes swjJueMistSuck{0%{opacity:1;transform:scale(1)}68%{opacity:.8;transform:scale(.45)}100%{opacity:0;transform:scale(.05)}}
@keyframes swjJueFogDrift{0%{transform:translate3d(var(--dx1,0px),var(--dy1,0px),0) scale(.9)}100%{transform:translate3d(var(--dx2,0px),var(--dy2,0px),0) scale(1.18)}}
/* 真武将牌跟着一起抖（两边同时开始，不会错开） */
.swj-jue-card-shake{animation:swjJueShake .5s ease-out infinite !important;will-change:translate;}
/* 整屏震动：打在最外层 #window 上，振幅随时间递减（和【解】的画布震动同一个衰减思路） */
.swj-jue-screen-shake{animation:swjJueScreenShake 1s linear both !important;}
@keyframes swjJueScreenShake{0%{translate:0 0}4%{translate:-12px 8px}9%{translate:13px -9px}14%{translate:-11px -7px}19%{translate:12px 8px}24%{translate:-9px 5px}30%{translate:10px -6px}36%{translate:-7px -4px}42%{translate:8px 5px}48%{translate:-5px 3px}55%{translate:6px -4px}62%{translate:-4px -2px}70%{translate:3px 2px}78%{translate:-2px 1px}86%{translate:1px -1px}100%{translate:0 0}}
@keyframes swjJueHitIn{from{opacity:0;transform:scale(.84)}to{opacity:1;transform:scale(1)}}
/* 抖动用独立的 translate / rotate 属性，不占 transform：
   主题常用 transform 给牌排位，动 transform 会把牌摆歪；这两个属性是另一条通道，能叠加 */
@keyframes swjJueShake{0%{translate:0 0;rotate:0deg}12%{translate:-6px 4px;rotate:-1.1deg}26%{translate:7px -5px;rotate:1.2deg}40%{translate:-5px -3px;rotate:-.9deg}56%{translate:6px 4px;rotate:.8deg}70%{translate:-3px 2px;rotate:-.5deg}86%{translate:2px -2px;rotate:.3deg}100%{translate:0 0;rotate:0deg}}
@keyframes swjJueSpotPulse{0%,100%{opacity:.55;transform:scale(.94)}50%{opacity:.95;transform:scale(1.08)}}
@keyframes swjJueFlash{0%{opacity:.95}100%{opacity:0}}
`;

// ---------------------------------------------------------------- 样式
function ensureStyle() {
    try {
        if (typeof document === "undefined") return;
        const head = document.head || document.getElementsByTagName("head")[0] || document.documentElement;
        if (!head) {
            if (typeof setTimeout === "function" && !window._shuoyeWjJueStyleRetry) {
                window._shuoyeWjJueStyleRetry = setTimeout(function () {
                    window._shuoyeWjJueStyleRetry = null;
                    ensureStyle();
                }, 300);
            }
            return;
        }
        const exist = document.getElementById(FX_STYLE_ID);
        if (exist) {
            if (exist.textContent !== CSS) exist.textContent = CSS;
            return;
        }
        const style = document.createElement("style");
        style.id = FX_STYLE_ID;
        style.textContent = CSS;
        head.appendChild(style);
    } catch (e) {}
}

// ---------------------------------------------------------------- 工具
function findPlayerByPid(pid) {
    try {
        if (lib.playerOL && lib.playerOL[pid]) return lib.playerOL[pid];
        const list = (game.players || []).concat(game.dead || []);
        for (let i = 0; i < list.length; i++) {
            // 联机广播过来的 playerid 可能是字符串，本地可能是数字，用宽松比较
            if (list[i] && list[i].playerid == pid) return list[i];
        }
    } catch (e) {}
    return null;
}

// ---------------------------------------------------------------- 坐标换算（手机端关键）
// 手机端（deviceZoom 生效时）document.body 会被整块 scale：
//   body 布局尺寸 = 屏幕尺寸 / zoom，再加 transform: scale(zoom)
// 所以本文件所有尺寸/坐标都用「body 布局坐标系」：
//   屏幕尺寸 -> documentElement.clientWidth / zoom
//   元素 rect -> getBoundingClientRect() / zoom
// 不换算的话，100vw/100vh 与 rect 都会与实际画面对不上，特效整体错位。
// （跟本包【乙骨优太】全屏视频 / 招式特效的 fitVideoToScreen 是同一套口径）
function fxZoom() {
    // 先实测：body 的「视觉宽 ÷ 布局宽」就是它的 transform 缩放（ui.updatez 设的 scale）。
    // 只取 body 一层，不含 #window 自己的主题变换，坐标基准才对得上。
    // 比直接读 game.documentZoom 稳：浏览器/主题缩放变了也能跟上。
    try {
        const el = typeof document !== "undefined" ? document.body : null;
        if (el && typeof el.getBoundingClientRect == "function" && el.offsetWidth > 20) {
            const r = el.getBoundingClientRect();
            const z = r.width / el.offsetWidth;
            if (z > 0.05 && z < 20) return z;
        }
    } catch (e) {}
    try {
        const z = game.documentZoom || 1;
        return z > 0 ? z : 1;
    } catch (e) {}
    return 1;
}

function fxStage() {
    const z = fxZoom();
    try {
        const w = (document.documentElement.clientWidth || window.innerWidth || 0) / z;
        const h = (document.documentElement.clientHeight || window.innerHeight || 0) / z;
        return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)), z: z };
    } catch (e) {}
    return { w: 1, h: 1, z: 1 };
}

// 取几何中心（抖动开始前先量一次，斩击中心就不会跟着抖）
function measure(node, vw, vh) {
    let r = null;
    try {
        r = node && node.getBoundingClientRect();
    } catch (e) {}
    const z = fxZoom();
    if (r && r.width > 4 && r.height > 4) {
        return { x: (r.left + r.width / 2) / z, y: (r.top + r.height / 2) / z, w: r.width / z, h: r.height / z };
    }
    return { x: vw / 2, y: vh / 2, w: Math.max(80, vw * 0.1), h: Math.max(110, vh * 0.16) };
}

// 武将牌抖动：真牌与高亮副本同时抖。
// 用 CSS 独立的 translate/rotate 属性抖，不碰 transform（主题常用 transform 排座次）。
function shakeCard(playerEl) {
    try {
        if (!playerEl || !playerEl.style || !playerEl.classList) return;
        playerEl.classList.add("swj-jue-card-shake");
        if (!Array.isArray(window._shuoyeWjJueShook)) window._shuoyeWjJueShook = [];
        window._shuoyeWjJueShook.push(playerEl);
    } catch (e) {}
}

function clearShake() {
    try {
        const list = window._shuoyeWjJueShook;
        window._shuoyeWjJueShook = [];
        if (!list || !list.length) return;
        for (let i = 0; i < list.length; i++) {
            try {
                if (list[i] && list[i].classList) list[i].classList.remove("swj-jue-card-shake");
            } catch (e) {}
        }
    } catch (e) {}
}

// 整屏震动：#window、背景、本特效层 三块同时挂同一个摇摆类。
// 必须三块一起动——只动 #window 的话游戏画面在摇、特效层不动，
// 高亮/斩击就会和武将牌错开（手机上特别明显）。
// 只用 translate，不用 scale：整屏 scale 每帧都要重栅格化，手机上就是闪屏。
function shakeScreen(on) {
    try {
        if (typeof document === "undefined") return;
        const list = [];
        try {
            const win = document.getElementById("window");
            if (win && win.classList) list.push(win);
        } catch (e) {}
        try {
            if (ui.background && ui.background.classList) list.push(ui.background);
        } catch (e) {}
        try {
            const layer = document.getElementById(FX_LAYER_ID);
            if (layer && layer.classList) list.push(layer);
        } catch (e) {}
        for (let i = 0; i < list.length; i++) {
            if (on) list[i].classList.add("swj-jue-screen-shake");
            else list[i].classList.remove("swj-jue-screen-shake");
        }
    } catch (e) {}
}

function later(fn, ms) {
    const id = setTimeout(function () {
        try {
            fn();
        } catch (e) {}
    }, ms);
    if (!Array.isArray(window._shuoyeWjJueTimers)) window._shuoyeWjJueTimers = [];
    window._shuoyeWjJueTimers.push(id);
    return id;
}

// 下发同一次演出：发给所有别的端（game.broadcast）+ 本机执行一次。
// 房主自己就是 node 服务器（content.waitForPlayer → game.createServer，content.js:3919），
// 房主端 game.online 为 false，broadcast 会把函数序列化发给每台客机（Client.send → “exec”），
// 客机用 lib.message.client.exec 执行；客机端 game.online 为 true，broadcast 直接 return。
function fxDispatch(run, ...args) {
    try {
        game.broadcast(run, ...args);
    } catch (e) {}
    try {
        run(...args);
    } catch (e) {}
}

// ---------------------------------------------------------------- 世界灰化
// 逐个 body 子节点加灰化滤镜（跳过本特效自己的层），演出结束原样还回去。
// 用「逐节点」而不是 documentElement：演出层是 body 的直接子节点，不会被一起灰掉，
// 于是全场发灰、只有被斩角色的高亮层保持蓝色。
function grayWorldOn() {
    try {
        if (window._shuoyeWjJueGray) return;
        if (typeof document === "undefined" || !document.body) return;
        const saved = [];
        const kids = document.body.children;
        for (let i = 0; i < kids.length; i++) {
            const el = kids[i];
            if (!el || !el.style) continue;
            if (el.id === FX_LAYER_ID) continue;
            const tag = el.tagName;
            if (tag === "SCRIPT" || tag === "STYLE" || tag === "AUDIO" || tag === "LINK") continue;
            saved.push([el, el.style.filter || ""]);
            // 只用一个 grayscale：整屏大元素挂多条滤镜 + 亮度/对比度，手机上很容易闪。
            // 压暗改由特效层里的半透明遮罩（.swj-jue-veil）做，比滤镜便宜得多。
            el.style.filter = "grayscale(1)";
        }
        window._shuoyeWjJueGray = saved;
    } catch (e) {}
}

function grayWorldOff() {
    try {
        const saved = window._shuoyeWjJueGray;
        window._shuoyeWjJueGray = null;
        if (!saved || !saved.length) return;
        for (let i = 0; i < saved.length; i++) {
            const el = saved[i][0];
            const prev = saved[i][1];
            try {
                if (!el || !el.style) continue;
                el.style.filter = prev;
            } catch (e) {}
        }
    } catch (e) {}
}

// ---------------------------------------------------------------- 清理
function clearFx() {
    try {
        const timers = window._shuoyeWjJueTimers;
        if (Array.isArray(timers)) {
            for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]);
        }
    } catch (e) {}
    window._shuoyeWjJueTimers = [];
    try {
        if (window._shuoyeWjJueRaf) cancelAnimationFrame(window._shuoyeWjJueRaf);
    } catch (e) {}
    window._shuoyeWjJueRaf = null;
    try {
        if (window._shuoyeWjJueResize) window.removeEventListener("resize", window._shuoyeWjJueResize);
    } catch (e) {}
    window._shuoyeWjJueResize = null;
    try {
        clearShake();
    } catch (e) {}
    try {
        shakeScreen(false);
    } catch (e) {}
    try {
        grayWorldOff();
    } catch (e) {}
    try {
        const layer = document.getElementById(FX_LAYER_ID);
        if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    } catch (e) {}
}

// ---------------------------------------------------------------- 斩击（居中于被斩角色）
function startSlash(layer, tnode, lowPerf, box) {
    const stage = fxStage();
    const vw = stage.w;
    const vh = stage.h;
    // 分辨率按「布局像素 × 实际缩放」取，手机上才不会糊
    const ratio = Math.min(2.5, (window.devicePixelRatio || 1) * stage.z);
    // 手机端不用 canvas 的 blur 滤镜（软件光栅化 + 大面积，容易闪），改用宽柔光层
    const useBlur = !lowPerf && Math.abs(stage.z - 1) < 0.01;
    const canvas = document.createElement("canvas");
    canvas.className = "swj-jue-canvas swj-jue-slash";
    canvas.width = Math.max(1, Math.round(vw * ratio));
    canvas.height = Math.max(1, Math.round(vh * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(ratio, ratio);
    layer.appendChild(canvas);

    const diag = Math.hypot(vw, vh);
    // 斩击只活这么久（2.0s -> 3.0s），之后定格
    const LIVE = FX_FREEZE_AT - FX_HIT_AT;
    const blades = [];
    const sparks = [];
    const startAt = performance.now();
    let lastSpawn = 0;
    let burst = false;
    // 刀光拉开间距：屏幕上同时只有几根，不糊成一片
    const gap = lowPerf ? 112 : 52;

    // 斩击中心：用抖动前的几何，只在窗口尺寸变化时重取；
    // 这样刀光牢牢扎在角色正中，不会被牌的抖动带得发飘
    let aim = box || measure(tnode, vw, vh);
    const center = function () {
        return aim;
    };
    const onResize = function () {
        try {
            aim = measure(tnode, vw, vh);
        } catch (e) {}
    };
    try {
        window.addEventListener("resize", onResize);
        window._shuoyeWjJueResize = onResize;
    } catch (e) {}

    // 一刀 = 一条直线。形态照【解】：先铺比刀身宽的外层，再压一道实心内芯，
    // 一层压一层才有厚度，而不是一条平的色线。
    const seg = function (x1, y1, x2, y2, width, color) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineWidth = Math.max(0.6, width);
        ctx.strokeStyle = color;
        ctx.stroke();
    };

    // 开场那几道「彩色刀」用的彩虹色阶：一根刀自身就是从红到紫的渐变，不是挑一个纯色
    const WJ_RAINBOW = [
        [255, 74, 74],
        [255, 176, 62],
        [92, 235, 140],
        [92, 214, 255],
        [188, 122, 255],
        [255, 110, 208],
    ];

    const spawn = function (c) {
        const now = performance.now();
        // 只在开场的 0.5s 内掺几道彩色刀光，之后一律蓝白
        const colorful = now - startAt < 520 && Math.random() < 0.35;
        // 全部是细刀：【解】的刀身就是一条细线，粗细只在 1.2~4px 内浮动
        // （之前那批 8~18px 的“粗刀”叠上截面渐变就成了粗柱子，已取消）
        // 约三成的刀从被斩角色身上切过，其余随机撒在全屏：
        // 刀光不再被一个点吸住，才是参考图那种满屏交错的杂乱感
        let bx, by;
        if (Math.random() < 0.3) {
            bx = c.x + (Math.random() - 0.5) * c.w * 1.7;
            by = c.y + (Math.random() - 0.5) * c.h * 1.7;
        } else {
            bx = Math.random() * vw;
            by = Math.random() * vh;
        }
        blades.push({
            x: bx,
            y: by,
            angle: Math.random() * Math.PI,
            // 每一道都要贯穿屏幕：长度远大于对角线，两头一定切出屏幕
            len: diag * (1.35 + Math.random() * 0.75),
            w: (1.2 + Math.random() * 2.8) * (lowPerf ? 0.9 : 1),
            // 配对的白刀：紧贴着蓝刀（1.5~5px）、长度略有差、角度几乎同向
            off: (2.5 + Math.random() * 4) * (Math.random() < 0.5 ? -1 : 1),
            ell: 0.82 + Math.random() * 0.16,
            jit: (Math.random() - 0.5) * 0.024,
            born: now,
            // 活得长一点：到第 4 秒定格时满屏都还有刀光
            life: 900 + Math.random() * 500,
            // 这根是不是「彩色刀」（定格时统一画成蓝白，见 drawBlade）
            rainbow: colorful,
        });
        const n = lowPerf ? 2 : 3;
        for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 60 + Math.random() * 200;
            sparks.push({
                x: bx,
                y: by,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                born: now,
                life: 300 + Math.random() * 260,
                r: 1 + Math.random() * 2.2,
            });
        }
    };

    const drawBlade = function (b, ts, haloOnly) {
        const age = ts - b.born;
        if (!frozen && (age < 0 || age > b.life)) return;
        // 定格：不再变细变淡，整刀按满长满亮画
        const p = frozen ? 0 : age / b.life;
        const grow = frozen ? 1 : Math.min(1, age / 90);
        // 照【解】：宽度和透明度一起随生命线性衰减
        const lifeRatio = 1 - p;
        const alpha = Math.max(0, lifeRatio);
        if (alpha <= 0.02) return;
        const w = Math.max(0.8, b.w * (0.4 + 0.6 * lifeRatio));
        // 刀身宽度封顶 7.5px：不会再变成一根粗柱子
        const gw = Math.max(1.6, Math.min(7.5, w * 1.7));
        const hw = Math.max(1.1, Math.min(6, w * 0.78 * 1.7));
        const ca = Math.cos(b.angle);
        const sa = Math.sin(b.angle);
        const nx = -sa;
        const ny = ca;
        const half = b.len * 0.5 * grow;
        const x1 = b.x - ca * half;
        const y1 = b.y - sa * half;
        const x2 = b.x + ca * half;
        const y2 = b.y + sa * half;
        // 白刀的偏移量按「两截贴住」算：中心距 ≈ 各自半宽之和，所以永远黏在一起
        const side = b.off < 0 ? -1 : 1;
        const off = (gw * 0.5 + hw * 0.5) * 0.62 * side;
        const sx = b.x - sa * off;
        const sy = b.y + ca * off;
        const hca = Math.cos(b.angle + b.jit);
        const hsa = Math.sin(b.angle + b.jit);
        const hnx = -hsa;
        const hny = hca;
        const hhalf = half * b.ell;
        const hx1 = sx - hca * hhalf;
        const hy1 = sy - hsa * hhalf;
        const hx2 = sx + hca * hhalf;
        const hy2 = sy + hsa * hhalf;
        ctx.lineCap = "round";

        // ① 外晕（外面统一套了 blur）：把边缘糊开，才有「光」的感觉
        if (haloOnly) {
            seg(x1, y1, x2, y2, gw * 2.7, "rgba(86,180,255," + (0.3 * alpha).toFixed(3) + ")");
            seg(hx1, hy1, hx2, hy2, hw * 2.5, "rgba(210,238,255," + (0.2 * alpha).toFixed(3) + ")");
            return;
        }

        // ② 蓝刀：横截面「透明 → 亮芯 → 透明」，两边自己虚掉，不再是实心色板
        // （开场那几道彩色刀是沿刀轴的彩虹渐变）
        let core;
        if (!frozen && b.rainbow) {
            core = ctx.createLinearGradient(x1, y1, x2, y2);
            for (let gi = 0; gi < WJ_RAINBOW.length; gi++) {
                const gc = WJ_RAINBOW[gi];
                core.addColorStop(gi / (WJ_RAINBOW.length - 1), "rgba(" + gc[0] + "," + gc[1] + "," + gc[2] + "," + (0.95 * alpha).toFixed(3) + ")");
            }
        } else {
            core = ctx.createLinearGradient(
                b.x - nx * gw * 0.5,
                b.y - ny * gw * 0.5,
                b.x + nx * gw * 0.5,
                b.y + ny * gw * 0.5,
            );
            core.addColorStop(0, "rgba(46,146,240,0)");
            core.addColorStop(0.24, "rgba(58,168,248," + (0.5 * alpha).toFixed(3) + ")");
            core.addColorStop(0.5, "rgba(230,249,255," + (0.98 * alpha).toFixed(3) + ")");
            core.addColorStop(0.76, "rgba(58,168,248," + (0.5 * alpha).toFixed(3) + ")");
            core.addColorStop(1, "rgba(46,146,240,0)");
        }
        seg(x1, y1, x2, y2, gw, core);

        // ③ 白刀：同样软边，紧贴蓝刀 —— 两道并起来才是一条蓝白双色光带
        const hcore = ctx.createLinearGradient(
            sx - hnx * hw * 0.5,
            sy - hny * hw * 0.5,
            sx + hnx * hw * 0.5,
            sy + hny * hw * 0.5,
        );
        hcore.addColorStop(0, "rgba(255,255,255,0)");
        hcore.addColorStop(0.26, "rgba(232,247,255," + (0.62 * alpha).toFixed(3) + ")");
        hcore.addColorStop(0.5, "rgba(255,255,255," + (0.98 * alpha).toFixed(3) + ")");
        hcore.addColorStop(0.74, "rgba(232,247,255," + (0.62 * alpha).toFixed(3) + ")");
        hcore.addColorStop(1, "rgba(255,255,255,0)");
        seg(hx1, hy1, hx2, hy2, hw, hcore);
    };

    const drawSpark = function (s, ts) {
        const age = ts - s.born;
        if (age < 0 || age > s.life) return;
        const p = age / s.life;
        const x = s.x + s.vx * p * 0.5;
        const y = s.y + s.vy * p * 0.5 + p * p * 30;
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(216,243,255,.95)";
        ctx.fill();
        ctx.globalAlpha = 1;
    };

    // 【解】的整屏震动：画布矩阵每帧随机平移，强度随时间从 15px 衰减到 1px
    let shakeX = 0;
    let shakeY = 0;
    // 斩击停止后定格（画布保留最后一帧，不再重绘）
    let frozen = false;

    const frame = function () {
        const ts = performance.now();
        const t = ts - startAt;
        const c = center();

        frozen = t >= LIVE;
        if (!frozen) {
            const impact = Math.max(1, 15 * (1 - t / LIVE));
            shakeX = (Math.random() - 0.5) * impact;
            shakeY = (Math.random() - 0.5) * impact;
            if (t < LIVE - 120 && ts - lastSpawn >= gap) {
                lastSpawn = ts;
                spawn(c);
            }
            if (!burst && t > LIVE - 260) {
                burst = true;
                const n = lowPerf ? 3 : 6;
                for (let i = 0; i < n; i++) spawn(c);
            }
        } else {
            shakeX = 0;
            shakeY = 0;
        }

        ctx.clearRect(0, 0, vw, vh);
        ctx.save();
        ctx.translate(shakeX, shakeY);

        // 起手冲击波（必须在清屏之后画，否则被抹掉）
        if (t < 620) {
            const p = Math.min(1, t / 620);
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.w * (0.55 + p * 3.2), 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(165,228,255," + (0.7 * (1 - p)).toFixed(3) + ")";
            ctx.lineWidth = 7 * (1 - p) + 1;
            ctx.stroke();
        }

        // 先清掉过期的
        for (let i = blades.length - 1; i >= 0; i--) {
            if (ts - blades[i].born > blades[i].life + 40) blades.splice(i, 1);
        }
        // ① 统一画一层虚化外晕：ctx.filter 只设一次，成本才低
        ctx.save();
        if (useBlur) ctx.filter = "blur(3px)";
        for (let i = 0; i < blades.length; i++) drawBlade(blades[i], ts, true);
        ctx.restore();
        // ② 清晰的刀身
        for (let i = 0; i < blades.length; i++) drawBlade(blades[i], ts, false);
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            if (ts - s.born > s.life + 40) {
                sparks.splice(i, 1);
                continue;
            }
            drawSpark(s, ts);
        }
        ctx.restore();

        // 到点就定格：最后一帧留在画布上，不再重绘
        if (!frozen) window._shuoyeWjJueRaf = requestAnimationFrame(frame);
        else window._shuoyeWjJueRaf = null;
    };
    // 进圈的那一瞬就是一刀：不等下一次 tick
    for (let i = 0; i < (lowPerf ? 1 : 2); i++) spawn(aim);
    window._shuoyeWjJueRaf = requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- 目标高亮
function startHit(layer, tnode, box) {
    if (!box || box.w < 4 || box.h < 4) return null;
    const hit = document.createElement("div");
    hit.className = "swj-jue-hit";
    hit.style.left = box.x - box.w / 2 + "px";
    hit.style.top = box.y - box.h / 2 + "px";
    hit.style.width = box.w + "px";
    hit.style.height = box.h + "px";
    // 背后的蓝色聚光（立体感：人像像被一束光打亮）
    const spot = document.createElement("div");
    spot.className = "swj-jue-spot";
    const sw = Math.max(box.w, box.h) * 1.9;
    spot.style.left = box.w / 2 - sw / 2 + "px";
    spot.style.top = box.h / 2 - sw / 2 + "px";
    spot.style.width = sw + "px";
    spot.style.height = sw + "px";
    hit.appendChild(spot);
    // 头像副本：原牌被灰化，这一块才是彩色的
    try {
        const face = tnode.cloneNode(true);
        face.removeAttribute("id");
        const kids = face.querySelectorAll ? face.querySelectorAll("[id]") : [];
        for (let i = 0; i < kids.length; i++) kids[i].removeAttribute("id");
        face.style.position = "absolute";
        face.style.left = "0px";
        face.style.top = "0px";
        face.style.width = "100%";
        face.style.height = "100%";
        face.style.borderRadius = "6px";
        face.style.backgroundSize = "cover";
        face.style.backgroundPosition = "center";
        face.classList.add("swj-jue-face");
        hit.appendChild(face);
    } catch (e) {}
    layer.appendChild(hit);
    return hit;
}

// 全屏蓝白闪光（打光）
function addFlash(layer, x, y) {
    try {
        const flash = document.createElement("div");
        flash.className = "swj-jue-flash";
        flash.style.setProperty("--fx", x + "px");
        flash.style.setProperty("--fy", y + "px");
        layer.appendChild(flash);
        later(function () {
            try {
                if (flash.parentNode) flash.parentNode.removeChild(flash);
            } catch (e) {}
        }, 700);
    } catch (e) {}
}

// ---------------------------------------------------------------- 玻璃碎裂（出伤那一瞬）
// 先用裂纹把画面裂开，再让每一块碎片往外飞、翻转、淡出：
// 缝里露出来的就是恢复彩色的战场，所以「碎玻璃」就是「世界恢复」的同一个动作。
function startGlass(layer, box) {
    try {
        if (typeof document === "undefined" || !layer) return;
        const stage = fxStage();
        const vw = stage.w;
        const vh = stage.h;
        const ratio = Math.min(2.5, (window.devicePixelRatio || 1) * stage.z);
        const canvas = document.createElement("canvas");
        canvas.className = "swj-jue-canvas swj-jue-glass";
        canvas.width = Math.max(1, Math.round(vw * ratio));
        canvas.height = Math.max(1, Math.round(vh * ratio));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.scale(ratio, ratio);
        layer.appendChild(canvas);

        const cx = box && box.w > 4 ? box.x : vw / 2;
        const cy = box && box.h > 4 ? box.y : vh / 2;
        const maxR =
            Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, vh - cy), Math.hypot(vw - cx, vh - cy)) * 1.06;

        // 骨架：全屏随机撒点，再用两点间的垂直平分线互相切割，
        // 得到一张随机铺满整屏的碎玻璃（不往一个中心收，和参考图一样是满屏乱裂）
        const lowPerf = !!(lib.config && lib.config.low_performance);
        const count = lowPerf ? 15 : 26;
        const seeds = [];
        for (let i = 0; i < count; i++) seeds.push({ x: Math.random() * vw, y: Math.random() * vh });

        const cut = function (list, sx, sy, ox, oy) {
            // 以 (sx,sy)、(ox,oy) 的垂直平分线切割，只留靠近 (sx,sy) 的一侧
            const mx = (sx + ox) / 2;
            const my = (sy + oy) / 2;
            const nx = ox - sx;
            const ny = oy - sy;
            const out = [];
            for (let i = 0; i < list.length; i++) {
                const p = list[i];
                const q = list[(i + 1) % list.length];
                const dp = (p.x - mx) * nx + (p.y - my) * ny;
                const dq = (q.x - mx) * nx + (q.y - my) * ny;
                if (dp <= 0) out.push(p);
                if (dp <= 0 !== dq <= 0) {
                    const k = dp / (dp - dq);
                    out.push({ x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k });
                }
            }
            return out;
        };

        const shards = [];
        const edge = 2;
        for (let i = 0; i < seeds.length; i++) {
            const s = seeds[i];
            let cellPts = [
                { x: -edge, y: -edge },
                { x: vw + edge, y: -edge },
                { x: vw + edge, y: vh + edge },
                { x: -edge, y: vh + edge },
            ];
            for (let j = 0; j < seeds.length; j++) {
                if (i === j || cellPts.length < 3) continue;
                cellPts = cut(cellPts, s.x, s.y, seeds[j].x, seeds[j].y);
            }
            if (cellPts.length < 3) continue;
            let mx = 0;
            let my = 0;
            for (let k = 0; k < cellPts.length; k++) {
                mx += cellPts[k].x;
                my += cellPts[k].y;
            }
            mx /= cellPts.length;
            my /= cellPts.length;
            shards.push({
                pts: cellPts,
                mx: mx,
                my: my,
                // 掉落：重力（越掉越快）+ 横向漂移 + 自转；靠下的碎片先起步
                g: 2200 + Math.random() * 900,
                vx: (Math.random() - 0.5) * 90,
                spin: (Math.random() - 0.5) * 1.1,
                delay: (my / vh) * 90 + Math.random() * 90,
            });
        }

        const poly = function (pts) {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.closePath();
        };

        const CRACK = 170;
        const FALL = 1000;
        const startAt = performance.now();

        const frame = function () {
            const t = performance.now() - startAt;
            ctx.clearRect(0, 0, vw, vh);

            // ① 裂纹从被斩角色身上往外爬（这 170ms 里世界还是灰的）
            if (t < CRACK) {
                const p = Math.max(0.05, t / CRACK);
                ctx.save();
                ctx.beginPath();
                ctx.arc(cx, cy, maxR * p, 0, Math.PI * 2);
                ctx.clip();
                ctx.fillStyle = "rgba(202,234,255,.10)";
                ctx.fillRect(0, 0, vw, vh);
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = "rgba(238,251,255,.92)";
                ctx.shadowColor = "rgba(150,215,255,.95)";
                ctx.shadowBlur = 10;
                for (let i = 0; i < shards.length; i++) {
                    poly(shards[i].pts);
                    ctx.stroke();
                }
                ctx.restore();
                window._shuoyeWjJueRaf = requestAnimationFrame(frame);
                return;
            }

            // ② 整块玻璃碎掉：每块按自己的重力往下掉、自转、渐淡，缝里露出恢复彩色的战场
            const st = t - CRACK;
            let alive = false;
            for (let i = 0; i < shards.length; i++) {
                const s = shards[i];
                const tt = (st - s.delay) / 1000;
                if (tt <= 0) {
                    // 还没轮到它：先停在原位
                    poly(s.pts);
                    ctx.fillStyle = "rgba(206,236,255,.13)";
                    ctx.fill();
                    ctx.lineWidth = 1.2;
                    ctx.strokeStyle = "rgba(242,252,255,.9)";
                    ctx.shadowColor = "rgba(150,215,255,.75)";
                    ctx.shadowBlur = 8;
                    ctx.stroke();
                    alive = true;
                    continue;
                }
                const u = (tt * 1000) / FALL;
                if (u >= 1) continue;
                alive = true;
                const dy = 0.5 * s.g * tt * tt;
                const dx = s.vx * tt;
                const a = 1 - Math.max(0, (u - 0.5) / 0.5);
                ctx.save();
                ctx.translate(dx, dy);
                ctx.translate(s.mx, s.my);
                ctx.rotate(s.spin * u);
                ctx.translate(-s.mx, -s.my);
                poly(s.pts);
                ctx.fillStyle = "rgba(206,236,255," + (0.15 * a).toFixed(3) + ")";
                ctx.fill();
                ctx.lineWidth = 1.2;
                ctx.strokeStyle = "rgba(242,252,255," + (0.9 * a).toFixed(3) + ")";
                ctx.shadowColor = "rgba(150,215,255," + (0.7 * a).toFixed(3) + ")";
                ctx.shadowBlur = 8 * a;
                ctx.stroke();
                ctx.restore();
            }
            // 破开那一瞬的强光
            if (st < 190) {
                const k = 1 - st / 190;
                const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(120, maxR * 0.8));
                g.addColorStop(0, "rgba(255,255,255," + (0.72 * k).toFixed(3) + ")");
                g.addColorStop(0.42, "rgba(180,230,255," + (0.34 * k).toFixed(3) + ")");
                g.addColorStop(1, "rgba(120,190,255,0)");
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, vw, vh);
            }

            if (!alive) {
                try {
                    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
                } catch (e) {}
                window._shuoyeWjJueRaf = null;
                return;
            }
            window._shuoyeWjJueRaf = requestAnimationFrame(frame);
        };
        window._shuoyeWjJueRaf = requestAnimationFrame(frame);
    } catch (e) {}
}

// ---------------------------------------------------------------- 主演出
function playJue(pidV, pidT) {
    try {
        if (typeof document === "undefined" || !document.body) return;
        if (_status.video) return; // 录像回放不演出
        if (lib.config && lib.config.animation === false) return; // 关闭动画
        const now = Date.now();
        if (window._shuoyeWjJueAt && now - window._shuoyeWjJueAt < FX_DEDUPE) return; // 双路到达只画一遍
        window._shuoyeWjJueAt = now;

        clearFx();
        ensureStyle();

        const lowPerf = !!(lib.config && lib.config.low_performance);
        const vnode = (function () {
            const p = findPlayerByPid(pidV);
            return p && p.node && p.node.avatar ? p.node.avatar : null;
        })();
        const tplayer = findPlayerByPid(pidT);
        const tnode = tplayer && tplayer.node && tplayer.node.avatar ? tplayer.node.avatar : null;

        // 尺寸/坐标全部换算到 body 布局坐标系（手机端 body 被 scale 过，不换算就错位）
        const stage = fxStage();
        const vw = stage.w;
        const vh = stage.h;
        const vbox = measure(vnode, vw, vh);
        const vx = vbox.x;
        const vy = vbox.y;
        const vr = Math.max(14, Math.min(vbox.w, vbox.h) / 2);
        // 铺满全场所需的半径：从维吉尔武将牌到最远屏幕角的距离
        const far = Math.max(Math.hypot(vx, vy), Math.hypot(vw - vx, vy), Math.hypot(vx, vh - vy), Math.hypot(vw - vx, vh - vy));
        const R = Math.max(160, far * 1.03);
        const s0 = Math.max(0.01, Math.min(0.5, vr / R));

        const layer = document.createElement("div");
        layer.id = FX_LAYER_ID;
        // 手机端（body 被 scale 过）打上减负类：大件不再用 filter
        layer.className = "swj-jue-root" + (Math.abs(stage.z - 1) > 0.01 ? " swj-jue-mobile" : "");
        // 用布局尺寸写死宽高（100vw/100vh 在手机端会被 body 的 scale 缩成左上角一块）
        layer.style.width = vw + "px";
        layer.style.height = vh + "px";
        layer.style.setProperty("--vx", vx + "px");
        layer.style.setProperty("--vy", vy + "px");
        layer.style.setProperty("--R", R + "px");
        layer.style.setProperty("--s0", String(s0));

        // 压暗遮罩（在特效层最底下，盖在被灰化的游戏画面上）
        const veil = document.createElement("div");
        veil.className = "swj-jue-veil";
        layer.appendChild(veil);

        // 球壳 + 主光环 + 内侧滞后环 + 收缩环
        const dome = document.createElement("div");
        dome.className = "swj-jue-dome";
        const ring = document.createElement("div");
        ring.className = "swj-jue-ring";
        const ring2 = document.createElement("div");
        ring2.className = "swj-jue-ring2";
        const ringBack = document.createElement("div");
        ringBack.className = "swj-jue-ring-back";
        layer.appendChild(dome);
        layer.appendChild(ring2);
        layer.appendChild(ring);
        layer.appendChild(ringBack);

        // 蓝色雾气
        const mist = document.createElement("div");
        mist.className = "swj-jue-mist";
        const mistBase = document.createElement("div");
        mistBase.className = "swj-jue-mist-base";
        mist.appendChild(mistBase);
        const fogCount = lowPerf ? 3 : 6;
        for (let i = 0; i < fogCount; i++) {
            const fog = document.createElement("div");
            fog.className = "swj-jue-fog";
            const size = 24 + Math.random() * 30; // vmin
            fog.style.width = size + "vmin";
            fog.style.height = size + "vmin";
            fog.style.left = Math.random() * 84 + "vw";
            fog.style.top = Math.random() * 78 + "vh";
            fog.style.setProperty("--dx1", (Math.random() * 10 - 5).toFixed(1) + "vmin");
            fog.style.setProperty("--dy1", (Math.random() * 10 - 5).toFixed(1) + "vmin");
            fog.style.setProperty("--dx2", (Math.random() * 16 - 8).toFixed(1) + "vmin");
            fog.style.setProperty("--dy2", (Math.random() * 16 - 8).toFixed(1) + "vmin");
            fog.style.setProperty("--fdur", (7 + Math.random() * 6).toFixed(1) + "s");
            fog.style.animationDelay = (Math.random() * 2.4).toFixed(2) + "s";
            mist.appendChild(fog);
        }
        layer.appendChild(mist);

        document.body.appendChild(layer);
        // 斩击中心（2.0s 时量一次，收尾那一斩的打光沿用同一个点）
        let hitBox = null;

        // 一开始就灰化：全场发灰，只有本演出的蓝光与后面被斩的那一个是彩色的
        grayWorldOn();

        // 2.0s（光圈刚收完）：先量几何（抖动前的中心），再让牌抖起来，然后立刻开斩
        later(function () {
            const r = measure(tnode, vw, vh);
            hitBox = r;
            addFlash(layer, r.x, r.y);
            startHit(layer, tnode, r);
            startSlash(layer, tnode, lowPerf, r);
            shakeCard(tplayer);
            shakeScreen(true);
        }, FX_HIT_AT);

        // 7.83s：画面裂成玻璃（满屏随机碎片，裂纹从被斩角色身上爬开）
        later(function () {
            shakeScreen(false);
            const r = hitBox || measure(tnode, vw, vh);
            startGlass(layer, r);
        }, FX_BREAK_AT);

        // 8.0s：出伤的那一瞬——玻璃碎掉、碎片往下掉，世界同时恢复彩色
        later(function () {
            try {
                const old = layer.querySelectorAll(".swj-jue-slash, .swj-jue-hit");
                for (let i = 0; i < old.length; i++) old[i].remove();
            } catch (e) {}
            clearShake();
            grayWorldOff();
        }, FX_SHATTER_AT);

        // 9.4s：碎片落完，撤掉全部特效
        later(function () {
            try {
                if (window._shuoyeWjJueRaf) cancelAnimationFrame(window._shuoyeWjJueRaf);
            } catch (e) {}
            window._shuoyeWjJueRaf = null;
            try {
                if (window._shuoyeWjJueResize) window.removeEventListener("resize", window._shuoyeWjJueResize);
            } catch (e) {}
            window._shuoyeWjJueResize = null;
            clearShake();
            grayWorldOff();
            try {
                if (layer.parentNode) layer.parentNode.removeChild(layer);
            } catch (e) {}
        }, FX_RESTORE_AT);
    } catch (e) {}
}

// ---------------------------------------------------------------- 音频（台词 / 静场 / 恢复）
// 停掉上一发【次元斩·绝】的台词（上一刀还没放完时，不能和新的叠在一起）
function stopVoice() {
    try {
        const a = window._shuoyeWjJueVoice;
        window._shuoyeWjJueVoice = null;
        if (!a) return;
        try {
            a.pause();
        } catch (e) {}
        try {
            if (a.parentNode) a.parentNode.removeChild(a);
        } catch (e) {}
    } catch (e) {}
}

// 演出期间静场：把场上 BGM（维吉尔的 power！）暂挂，记住它本来是不是在放
function bgmSilence() {
    try {
        const bgm = ui.backgroundMusic;
        if (!bgm) return;
        if (typeof window._shuoyeWjJueBgmWas != "boolean") window._shuoyeWjJueBgmWas = !bgm.paused;
        // 演出期间不让任何地方把 BGM 重新拉起来（含维吉尔的 BGM 锁路径）
        window._shuoyeWjJueBgmSuppress = true;
        try {
            bgm.pause();
        } catch (e) {}
    } catch (e) {}
}

// 台词放完再把 BGM 接回去（各端各自恢复，不走 broadcast）
function bgmResume() {
    try {
        window._shuoyeWjJueBgmSuppress = false;
        const bgm = ui.backgroundMusic;
        const was = window._shuoyeWjJueBgmWas;
        window._shuoyeWjJueBgmWas = undefined;
        if (!bgm || was !== true) return;
        // 维吉尔回合的 BGM 锁还在：把那首 power！接回去
        if (window._shuoyeWjBgmLock && lib.shuoyeWj && lib.shuoyeWj.bgmPath) {
            if (bgm.src.indexOf("shuoye_wj_bgm1") < 0) bgm.src = lib.assetURL + lib.shuoyeWj.bgmPath;
            bgm.loop = true;
        }
        const p = bgm.play();
        if (p && p.catch) p.catch(function () {});
    } catch (e) {}
}

function playVoice() {
    try {
        if (_status.video) return;
        // 先停上一发的台词，再停掉场上 BGM，整个次元斩绝期间只留这一句
        stopVoice();
        bgmSilence();
        if (lib.config && lib.config.background_speak === false) {
            // 不播台词时也别把 BGM 捂太久
            later(bgmResume, 1200);
            return;
        }
        const a = game.playAudio({ path: FX_VOICE });
        window._shuoyeWjJueVoice = a || null;
        if (a && typeof a.addEventListener == "function") {
            // 台词放完 -> 接回 BGM（addEventListener 不会顶掉引擎自己的 onended）
            a.addEventListener("ended", function () {
                window._shuoyeWjJueVoice = null;
                bgmResume();
            });
        }
        // 保险：ended 万一没触发，30 秒后一定把 BGM 接回来
        later(bgmResume, 30000);
    } catch (e) {}
}

// ---------------------------------------------------------------- 安装
// 静场期间挡掉一切「换 BGM」的调用（否则别的代码一调 playBackgroundMusic
// 就会把维吉尔那首 power！ 重新拉起来，盖在台词上）。只挡，不代替它们放。
try {
    if (typeof game.playBackgroundMusic == "function" && !game.playBackgroundMusic._shuoyeWjJuePatched) {
        // 同上：函数体不引用闭包变量，万一哪天被当成函数体发到客机执行也不会挂
        game._shuoyeWjJueBaseBgm = game.playBackgroundMusic;
        const patchedBgm = function () {
            try {
                if (window._shuoyeWjJueBgmSuppress) return;
            } catch (e) {}
            const baseBgm = game._shuoyeWjJueBaseBgm;
            if (typeof baseBgm == "function") return baseBgm.apply(this, arguments);
        };
        patchedBgm._shuoyeWjJuePatched = true;
        game.playBackgroundMusic = patchedBgm;
    }
} catch (e) {}

window.shuoyeWjFx = window.shuoyeWjFx || {};
window.shuoyeWjFx.jue = playJue;
window.shuoyeWjFx.voice = playVoice;
window.shuoyeWjFx.clear = clearFx;

// 离开对局时把残留的层与灰化收干净
try {
    if (Array.isArray(lib.onfree) && !lib._shuoyeWjFxOnfree) {
        lib._shuoyeWjFxOnfree = true;
        lib.onfree.push(function () {
            try {
                clearFx();
            } catch (e) {}
            // 离开对局：台词停掉、BGM 接回去，别把安静带出这局
            try {
                stopVoice();
            } catch (e) {}
            try {
                bgmResume();
            } catch (e) {}
        });
    }
} catch (e) {}

// 技能侧入口：await lib.shuoyeWj.jueCutscene(player, target)
// 下发演出/台词（各端各自播），然后等满 8 秒，让伤害正好落在台词第 8 秒。
// 每次加载都重新赋值（热重载时 lib.shuoyeWj 已存在，写成 if (!...) 的话新版永远不生效）
if (lib.shuoyeWj && typeof lib.shuoyeWj == "object") {
    lib.shuoyeWj.jueCutscene = async function (player, target) {
        try {
            if (!player || !target) return false;
            // 录像回放：不演出也不等（回放不重现这段演出）
            if (_status.video) return false;
            const pidV = player.playerid;
            const pidT = target.playerid;
            const animOff = !!(lib.config && lib.config.animation === false);
            // 动画关 + 台词关：什么都不播，别白等 8 秒（结算直接走）
            const voiceOff = !!(lib.config && lib.config.background_speak === false);
            if (animOff && voiceOff) return false;
            // 下发用的函数只能引用全局（客机沙箱里没有本模块的闭包）
            const runFx = function (p1, p2) {
                try {
                    var api = (typeof window !== "undefined" && window.shuoyeWjFx) || (typeof globalThis !== "undefined" && globalThis.shuoyeWjFx);
                    if (api && typeof api.jue === "function") api.jue(p1, p2);
                } catch (e) {}
            };
            const runVoice = function () {
                try {
                    var api = (typeof window !== "undefined" && window.shuoyeWjFx) || (typeof globalThis !== "undefined" && globalThis.shuoyeWjFx);
                    if (api && typeof api.voice === "function") api.voice();
                } catch (e) {}
            };
            // 关闭动画时不画特效（只放台词），但结算仍按台词第 8 秒走
            if (!animOff) fxDispatch(runFx, pidV, pidT);
            fxDispatch(runVoice);
            await new Promise(function (resolve) {
                setTimeout(resolve, FX_TOTAL);
            });
            return true;
        } catch (e) {
            return false;
        }
    };
}
