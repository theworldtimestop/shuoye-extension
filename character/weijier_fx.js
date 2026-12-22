import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【维吉尔·次元斩·绝】蓝色演出 + 台词（归属：朔夜扩展 · 维吉尔 / 阎魔刀）
//
// 时间轴（0 秒 = 台词开始播放，第 8.0 秒出伤害）：
//   0.0s      世界立刻灰化（类似一中杀博卓卡斯替），整场只有本演出的蓝光是彩色的
//   0.0-1.5s  维吉尔武将牌中心发出一圈蓝色光环，向外扩大至铺满全场；蓝色雾气同时铺开
//   1.5-2.0s  光环 0.5s 收回到维吉尔（第 2 秒收完），雾气被吸回去
//   2.0-3.0s  收缩到位立刻开斩：被斩角色高亮（全灰里唯一的彩色）+ 又长又细的刀光（每道蓝刀都贴一道白刀）杂乱铺满全场
//             + 整屏/武将牌抖动（margin 写法，全端都开）+ 整屏放大 1.1 倍
//   3.0-7.8s  斩击停止：满屏刀光定格在画面上不再变化（整屏放大继续保持），抖动先收
//   8.23-8.4s 画面裂成玻璃（全屏随机碎片）
//   8.4s      出伤：玻璃碎掉的那一帧——整屏放大直接跳回原尺寸、世界同时恢复彩色（伤害由 lib.shuoyeWj.ciyuanjueSettle 结算）
//   9.8s      碎片落完，撤掉全部特效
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
const FX_TOTAL = 8400; // 台词第 8.4 秒出伤害（比最初的 8.0s 往后拖了 0.4s）
const FX_HIT_AT = 2000; // 光圈 0.5s 收完的那一刻：目标高亮 + 斩击开始
const FX_FREEZE_AT = 3000; // 斩击到第 3 秒停止，刀光定格在画面上
const FX_BREAK_AT = 8230; // 画面开始裂成玻璃（比出伤早 170ms）
const FX_SHATTER_AT = 8400; // 出伤：玻璃碎掉、碎片往下掉 + 世界恢复彩色
const FX_RESTORE_AT = 9800; // 碎片落完，撤掉全部特效
const FX_DEDUPE = 260; // 双路广播去重窗口

// ---- 整屏放缩（刀光出现时推近、定格时直接跳回；见 screenZoomIn / screenZoomReset）----
const FX_ZOOM = 1.1; // 放大倍率（同【一中杀·蕾塞】的 1.1）

const CSS = `
/* 特效层是 #window 的 100% 子节点：尺寸与 transform 全部继承，不用自己算缩放 */
.swj-jue-root{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;overflow:hidden;}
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
.swj-jue-hit{position:absolute;box-sizing:border-box;border-radius:6px;overflow:hidden;transform-origin:50% 50%;z-index:2;
box-shadow:0 0 0 2px rgba(150,220,255,.92),0 0 18px 5px rgba(90,185,255,.85),0 0 46px 14px rgba(40,120,230,.55),inset 0 0 26px 8px rgba(190,238,255,.5);
animation:swjJueHitIn .2s ease-out forwards,swjJueShake .5s ease-out infinite;}
.swj-jue-hit > .swj-jue-face{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:6px;
background-size:cover;background-position:center;filter:brightness(1.16) saturate(1.3) contrast(1.06);}
.swj-jue-hit > .swj-jue-face::after{content:"";position:absolute;inset:0;background:linear-gradient(150deg,rgba(180,235,255,.35),rgba(180,235,255,0) 46%);}
.swj-jue-spot{position:absolute;border-radius:50%;filter:blur(14px);mix-blend-mode:screen;
background:radial-gradient(circle,rgba(150,215,255,.55),rgba(60,140,240,.24) 46%,rgba(20,60,160,0) 72%);
animation:swjJueSpotPulse 1.4s ease-in-out infinite;}
.swj-jue-flash{position:absolute;inset:0;opacity:0;z-index:5;
background:radial-gradient(circle at var(--fx) var(--fy),rgba(240,252,255,.95),rgba(140,210,255,.45) 26%,rgba(40,100,220,0) 62%);
animation:swjJueFlash .55s ease-out forwards;}
/* 刀光要压在牌上：画布在高层，高亮副本在下 */
.swj-jue-canvas{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3;backface-visibility:hidden;}
/* 光环/雾气画布在最底层（只盖在游戏画面上，在高亮副本之下） */
.swj-jue-canvas.swj-jue-aura{z-index:1;}
/* 玻璃要盖在刀光与高亮之上；闪光再盖一层 */
.swj-jue-glass{z-index:4;}
/* 把被灰化的战场压暗（比在整屏元素上挂 brightness 滤镜便宜得多） */
.swj-jue-veil{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(8,10,16,.42);}
/* 手机端减负：特效内部不再用任何 filter / mix-blend-mode（每帧重栅格化会闪屏） */
.swj-jue-mobile .swj-jue-dome{filter:none;}
/* 环上的虚线在无限旋转，手机端停掉（大元素上的持续 transform 也是闪的诱因） */
.swj-jue-mobile .swj-jue-ring::before{animation:none;}
/* 手机端把环的发光削薄（大半径 + 多层大 blur box-shadow 是重栅格的主要开销） */
.swj-jue-mobile .swj-jue-ring{box-shadow:0 0 10px 2px rgba(95,185,255,.8),inset 0 0 16px 4px rgba(150,222,255,.45);}
.swj-jue-mobile .swj-jue-ring-back{box-shadow:0 0 8px 2px rgba(95,185,255,.75),inset 0 0 12px 3px rgba(150,222,255,.4);}
.swj-jue-mobile .swj-jue-ring2{box-shadow:none;}
.swj-jue-mobile .swj-jue-fog{filter:none;mix-blend-mode:normal;}
.swj-jue-mobile .swj-jue-mist-base{filter:none;}
.swj-jue-mobile .swj-jue-spot{filter:none;mix-blend-mode:normal;}
/* 手机端整屏不用滤镜，靠这层遮罩压暗 */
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
.swj-jue-card-shake{animation:swjJueShake .5s ease-out infinite !important;position:relative;}
/* 整屏震动：打在最外层 #window 上，振幅随时间递减（和【解】的画布震动同一个衰减思路） */
.swj-jue-screen-shake{animation:swjJueScreenShake 1s ease-in-out both !important;}
@keyframes swjJueScreenShake{0%,100%{margin-left:0;margin-top:0}4%{margin-left:-10px;margin-top:7px}9%{margin-left:11px;margin-top:-8px}14%{margin-left:-9px;margin-top:-6px}19%{margin-left:10px;margin-top:7px}24%{margin-left:-8px;margin-top:5px}30%{margin-left:9px;margin-top:-5px}36%{margin-left:-6px;margin-top:-4px}42%{margin-left:7px;margin-top:4px}48%{margin-left:-5px;margin-top:3px}55%{margin-left:6px;margin-top:-4px}62%{margin-left:-4px;margin-top:-2px}70%{margin-left:3px;margin-top:2px}78%{margin-left:-2px;margin-top:1px}86%{margin-left:1px;margin-top:-1px}}
@keyframes swjJueHitIn{from{opacity:0}to{opacity:1}}
/* 抖动用独立的 translate / rotate 属性，不占 transform：
   主题常用 transform 给牌排位，动 transform 会把牌摆歪；这两个属性是另一条通道，能叠加 */
/* 抖动照【怒焰威关羽】的 nysgs-wusheng 做法：用 margin 位移，不动 transform三件套
   （transform / translate / rotate 在手机上会让大图层每帧重栅格，margin 只是便宜的位置偏移） */
@keyframes swjJueShake{0%,100%{margin-left:0;margin-top:0}12%{margin-left:-5px;margin-top:4px}26%{margin-left:6px;margin-top:-5px}40%{margin-left:-4px;margin-top:-3px}56%{margin-left:5px;margin-top:4px}70%{margin-left:-3px;margin-top:2px}86%{margin-left:2px;margin-top:-2px}}
@keyframes swjJueSpotPulse{0%,100%{opacity:.55}50%{opacity:.95}}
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
    // 特效层挂在 #window 里，所以基准取 #window：
    // 「视觉宽 ÷ 布局宽」就是它（含 body 缩放、主题变换）的复合缩放。
    // 这比读 game.documentZoom 稳：手机上主题/浏览器又缩放一层也不会偏。
    try {
        const el = document.getElementById("window");
        if (el && typeof el.getBoundingClientRect == "function" && el.offsetWidth > 20) {
            const r = el.getBoundingClientRect();
            let z = r.width / el.offsetWidth;
            // 【次元斩·绝】自己给 documentElement 加的 1.1 倍放大不算进基准缩放：
            // 否则放大期间（2.0s-8.4s）fxZoom() 会把桌面端误判成手机端（玻璃分辨率被压低）。
            if (window._shuoyeWjJueZoomOn) z = z / FX_ZOOM;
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
    // 特效层尺寸 = #window 的布局尺寸（特效层就是它的 100% 子节点），
    // 不需要再自己算屏幕 ÷ zoom，也就不会因为缩放口径不一致而错位。
    try {
        const win = document.getElementById("window");
        if (win && win.offsetWidth > 20 && win.offsetHeight > 20) {
            return { w: Math.max(1, win.offsetWidth), h: Math.max(1, win.offsetHeight), z: z };
        }
    } catch (e) {}
    try {
        const w = (document.documentElement.clientWidth || window.innerWidth || 0) / z;
        const h = (document.documentElement.clientHeight || window.innerHeight || 0) / z;
        return { w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)), z: z };
    } catch (e) {}
    return { w: 1, h: 1, z: 1 };
}

// 视口坐标的中心（画布用：解 那套不需要任何缩放换算）
function visualBox(node) {
    let r = null;
    try {
        r = node && node.getBoundingClientRect();
    } catch (e) {}
    if (r && r.width > 4 && r.height > 4) {
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    }
    return null;
}

// 取几何中心（抖动开始前先量一次，斩击中心就不会跟着抖）
function measure(node, vw, vh) {
    let r = null;
    try {
        r = node && node.getBoundingClientRect();
    } catch (e) {}
    const z = fxZoom();
    if (r && r.width > 4 && r.height > 4) {
        // 换算到「特效层坐标系」：先 ÷ 缩放得到布局坐标，再减掉 #window 的原点
        // （主题给 #window 加偏移时也能对得上；默认原点就是 0,0）
        let ox = 0;
        let oy = 0;
        try {
            const win = document.getElementById("window");
            if (win && typeof win.getBoundingClientRect == "function") {
                const wr = win.getBoundingClientRect();
                ox = wr.left / z;
                oy = wr.top / z;
            }
        } catch (e) {}
        return { x: (r.left + r.width / 2) / z - ox, y: (r.top + r.height / 2) / z - oy, w: r.width / z, h: r.height / z };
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
        // 特效层在 #window 里，会跟着一起抖，不能再单独加一遍（会双倍位移）
        for (let i = 0; i < list.length; i++) {
            if (on) list[i].classList.add("swj-jue-screen-shake");
            else list[i].classList.remove("swj-jue-screen-shake");
        }
    } catch (e) {}
}

// ---------------------------------------------------------------- 整屏放缩（刀光出现 -> 定格）
// 参考【一中杀·蕾塞】的整屏推近：刀光出现那一瞬直接 scale，刀光定格时直接跳回原尺寸。
// 缩放只能用 transform（margin 只能位移），所以这是本特效唯一碰 transform 的地方。
// 两段都不做过渡动画：全程只重栅格两次（放大一次、跳回一次），手机上不会闪；
// 任何时候都把 transform / transition 两个内联值原样还原，别把别人设的值弄丢。
function screenZoomIn() {
    try {
        if (typeof document === "undefined" || !document.documentElement) return;
        screenZoomReset();
        const el = document.documentElement;
        window._shuoyeWjJueZoom = {
            el: el,
            transform: el.style.transform,
            transition: el.style.transition,
            willChange: el.style.willChange,
        };
        window._shuoyeWjJueZoomOn = true;
        el.style.transition = "none";
        // will-change 先就位：让合成层在缩放之前就建好，
        // 免得之后页面里任何一次重排都把整张放大后的层重新栅格化（手机上就是一帧白闪）
        el.style.willChange = "transform";
        el.style.transform = "scale(" + FX_ZOOM + ")";
        // 强制重绘：让放大是「瞬间到位」，而不是等下一帧才生效
        el.offsetHeight;
    } catch (e) {}
}

// 刀光定格时直接跳回原尺寸（不做过渡）；幂等，正常收尾/演出重开/离开对局都走这里
function screenZoomReset() {
    try {
        const rec = window._shuoyeWjJueZoom;
        window._shuoyeWjJueZoom = null;
        window._shuoyeWjJueZoomOn = false;
        if (!rec || !rec.el || !rec.el.style) return;
        const el = rec.el;
        el.style.transition = rec.transition || "";
        el.style.transform = rec.transform || "";
        el.style.willChange = rec.willChange || "";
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
    let sent = false;
    try {
        // 房主端：有 node 客户端才走 broadcast（它内部就是逐个 Client.send）
        if (lib.node && Array.isArray(lib.node.clients) && lib.node.clients.length) {
            game.broadcast(run, ...args);
            sent = true;
        }
    } catch (e) {}
    if (!sent) {
        // 兜底：某些联机房间里 lib.node.clients 是空的（转发在远端服务器上），
        // 这时按玩家对象的 ws 连接逐个单播一份（和本包李信特效的做法一致）
        try {
            const all = (game.players || []).concat(game.dead || []);
            for (let i = 0; i < all.length; i++) {
                const p = all[i];
                if (!p || !p.ws || typeof p.ws.send !== "function") continue;
                if (typeof p.isMine == "function" && p.isMine()) continue;
                try {
                    p.ws.send(run, ...args);
                } catch (e) {}
            }
        } catch (e) {}
    }
    try {
        run(...args);
    } catch (e) {}
}

// ---------------------------------------------------------------- 世界灰化
// 特效层现在挂在 #window 里，所以不能整体灰化 #window，改成：
//   1. 灰化 body 的其余子节点（背景等）
//   2. 灰化 #window 的其余子节点（战场、按钮、手牌…），跳过本特效层
// 这样全场发灰、只有特效层（高亮/刀光/碎玻璃）保持彩色。
// 同时把 transition 临时关掉：全局 div{transition:all .5s} 会让整屏滤镜做 0.5s 渐变动画，
// 手机上每帧都要重栅格化一遍，看起来就是“闪动”。
function grayWorldOn() {
    try {
        if (window._shuoyeWjJueGray) return;
        if (typeof document === "undefined" || !document.body) return;
        const saved = [];
        const add = (el) => {
            try {
                if (!el || !el.style || !el.tagName) return;
                if (el.id === FX_LAYER_ID) return;
                const tag = el.tagName;
                if (tag === "SCRIPT" || tag === "STYLE" || tag === "AUDIO" || tag === "LINK") return;
                saved.push([el, el.style.filter || "", el.style.transition || ""]);
                el.style.transition = "none";
                // 照【博卓卡斯替】那种灰度口径（一中杀是 grayscale(70%)），压暗交给 .swj-jue-veil
                el.style.filter = "grayscale(0.7)";
            } catch (e) {}
        };
        const kids = document.body.children;
        for (let i = 0; i < kids.length; i++) {
            const el = kids[i];
            if (!el) continue;
            if (el.id === "window") {
                const subs = el.children;
                for (let j = 0; j < subs.length; j++) add(subs[j]);
                continue;
            }
            add(el);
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
            const prevFilter = saved[i][1];
            const prevTran = saved[i][2];
            try {
                if (!el || !el.style) continue;
                el.style.transition = "none";
                el.style.filter = prevFilter;
                // 下一拍再把 transition 还回去，免得这一下也走过渡
                (function (node, tran) {
                    setTimeout(function () {
                        try {
                            node.style.transition = tran;
                        } catch (e) {}
                    }, 32);
                })(el, prevTran);
            } catch (e) {}
        }
    } catch (e) {}
}

// ---------------------------------------------------------------- 清理
function clearFx() {
    // 先把整屏缩放还原：演出被打断/重开时不能把游戏留在放大状态
    try {
        screenZoomReset();
    } catch (e) {}
    try {
        const timers = window._shuoyeWjJueTimers;
        if (Array.isArray(timers)) {
            for (let i = 0; i < timers.length; i++) clearTimeout(timers[i]);
        }
    } catch (e) {}
    window._shuoyeWjJueTimers = [];
    try {
        if (window._shuoyeWjJueRaf) cancelAnimationFrame(window._shuoyeWjJueRaf);
        if (window._shuoyeWjJueRafAura) cancelAnimationFrame(window._shuoyeWjJueRafAura);
    } catch (e) {}
    window._shuoyeWjJueRaf = null;
    window._shuoyeWjJueRafAura = null;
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
        // 斩击/玻璃画布现在是 body 的直接子节点（照【解】），要单独收掉
        const list = document.querySelectorAll(".swj-jue-slash, .swj-jue-glass");
        for (let i = 0; i < list.length; i++) {
            try {
                if (list[i].parentNode) list[i].parentNode.removeChild(list[i]);
            } catch (e) {}
        }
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
    const mobile = Math.abs(stage.z - 1) > 0.01;
    // 手机端位图封顶 1.25 倍（DPR 放大在手机上会把像素量顶到几倍，帧率吃不住）
    const ratio = mobile ? Math.min(1.25, (window.devicePixelRatio || 1) * stage.z) : Math.min(2.5, window.devicePixelRatio || 1);
    // 手机端不用 canvas 的 blur 滤镜（软件光栅化 + 大面积，容易闪），改用宽柔光层
    const useBlur = !lowPerf && !mobile;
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
        // 整屏放大期间（2.0s-3.0s）不重测：这时的 getBoundingClientRect() 是被 scale 过的，
        // 换算回来后刀光中心会漂，宁可用放大前量到的那个点。
        if (window._shuoyeWjJueZoomOn) return;
        try {
            const s2 = fxStage();
            aim = measure(tnode, s2.w, s2.h);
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

// ---------------------------------------------------------------- 光环 / 球壳 / 雾气（全部用 canvas）
// 以前是四个 div + CSS 的 transform:scale 动画，超大元素每帧重栅格在手机上就是“闪”。
// 现在改成一张画布逐帧画的圆/径向渐变：没有任何 CSS 变换，也不碰游戏 DOM。
function startAura(layer, vx, vy, vr, R, lowPerf) {
    try {
        if (typeof document === "undefined" || !layer) return;
        const stage = fxStage();
        const vw = stage.w;
        const vh = stage.h;
        const mobile = Math.abs(stage.z - 1) > 0.01;
        const ratio = mobile ? Math.min(1.25, (window.devicePixelRatio || 1) * stage.z) : Math.min(2.5, window.devicePixelRatio || 1);
        const canvas = document.createElement("canvas");
        canvas.className = "swj-jue-canvas swj-jue-aura";
        canvas.width = Math.max(1, Math.round(vw * ratio));
        canvas.height = Math.max(1, Math.round(vh * ratio));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.scale(ratio, ratio);
        layer.appendChild(canvas);

        const vmin = Math.min(vw, vh);
        const blobs = [];
        const count = lowPerf ? 3 : 6;
        for (let i = 0; i < count; i++) {
            blobs.push({
                x: Math.random() * vw,
                y: Math.random() * vh,
                r: (0.26 + Math.random() * 0.3) * vmin,
                ph: Math.random() * Math.PI * 2,
                sp: 0.7 + Math.random() * 0.8,
            });
        }

        const GROW = 1500; // 散开
        const SHRINK = 500; // 收回（第 2 秒收完）
        const startAt = performance.now();
        const easeOut = (p) => 1 - Math.pow(1 - p, 3);
        // 收缩的缓动：慢→快→慢（旧版 DOM 的 cubic-bezier(.4,.05,.5,1) 就是这个手感）
        const easeInOut = (p) => p * p * (3 - 2 * p);

        const frame = function () {
            const t = performance.now() - startAt;
            ctx.clearRect(0, 0, vw, vh);
            if (t >= GROW + SHRINK + 40) {
                try {
                    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
                } catch (e) {}
                window._shuoyeWjJueRafAura = null;
                return;
            }

            // ① 蓝色雾气：0.5s 起淡入，1.5s 满，2.0s 向维吉尔收拢消失
            let mistA = 0;
            if (t >= 400) mistA = t < GROW ? Math.min(1, (t - 400) / 900) : Math.max(0, 1 - (t - GROW) / SHRINK);
            if (mistA > 0.02) {
                const suck = t < GROW ? 1 : 1 - 0.9 * ((t - GROW) / SHRINK);
                for (let i = 0; i < blobs.length; i++) {
                    const b = blobs[i];
                    const dx = Math.sin(t / (900 * b.sp) + b.ph) * vmin * 0.05;
                    const dy = Math.cos(t / (1100 * b.sp) + b.ph) * vmin * 0.04;
                    const cx = vx + (b.x - vx) * suck + dx;
                    const cy = vy + (b.y - vy) * suck + dy;
                    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, b.r);
                    g.addColorStop(0, "rgba(178,230,255," + (0.3 * mistA).toFixed(3) + ")");
                    g.addColorStop(0.45, "rgba(80,160,245," + (0.16 * mistA).toFixed(3) + ")");
                    g.addColorStop(1, "rgba(30,80,190,0)");
                    ctx.fillStyle = g;
                    ctx.beginPath();
                    ctx.arc(cx, cy, b.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // ② 半径：0~1.5s 从武将牌扩到全场边缘；1.5~2.0s 收回；
            //    回收时保持亮着，到最后 22% 快速淡掉（与旧版 swjJueRingBack 的收尾一致）
            let radius = 0;
            let ringA = 0;
            if (t < GROW) {
                const p = t / GROW;
                radius = vr + (R - vr) * easeOut(p);
                ringA = Math.min(1, p * 5);
            } else if (t < GROW + SHRINK) {
                const p = (t - GROW) / SHRINK;
                radius = R + (vr - R) * easeInOut(p);
                // 透明度照旧版 swjJueRingBack：前 78% 几乎不掉，最后 22% 才快速淡掉
                // 亮着的圈一下子收进牌里：前 78% 几乎不掉透明度，最后 22% 才快速消掉
                ringA = p < 0.78 ? 0.95 - 0.05 * (p / 0.78) : 0.9 * (1 - (p - 0.78) / 0.22);
            }
            if (ringA > 0.02 && radius > 2) {
                // 球壳（体积感：边缘发亮的球面）
                const dg = ctx.createRadialGradient(vx, vy, radius * 0.5, vx, vy, radius);
                dg.addColorStop(0, "rgba(90,180,255,0)");
                dg.addColorStop(0.7, "rgba(120,205,255," + (0.1 * ringA).toFixed(3) + ")");
                dg.addColorStop(0.88, "rgba(70,150,255," + (0.18 * ringA).toFixed(3) + ")");
                dg.addColorStop(1, "rgba(20,70,180,0)");
                ctx.fillStyle = dg;
                ctx.beginPath();
                ctx.arc(vx, vy, radius, 0, Math.PI * 2);
                ctx.fill();
                // 主环
                if (!mobile) {
                    ctx.shadowColor = "rgba(95,185,255,.95)";
                    ctx.shadowBlur = 14;
                }
                ctx.lineWidth = Math.max(2, 3.2 * ringA);
                ctx.strokeStyle = "rgba(130,208,255," + (0.95 * ringA).toFixed(3) + ")";
                ctx.beginPath();
                ctx.arc(vx, vy, radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
                // 内侧亮边（拉开前后层次）
                ctx.lineWidth = 1;
                ctx.strokeStyle = "rgba(200,240,255," + (0.45 * ringA).toFixed(3) + ")";
                ctx.beginPath();
                ctx.arc(vx, vy, Math.max(1, radius * 0.965), 0, Math.PI * 2);
                ctx.stroke();
            }
            window._shuoyeWjJueRafAura = requestAnimationFrame(frame);
        };
        // 光环自己用一个 raf 句柄：不能和斩击/玻璃画布抢 window._shuoyeWjJueRaf，
        // 否则光环结束时会把斩击循环的句柄置空，清理时取消不掉
        window._shuoyeWjJueRafAura = requestAnimationFrame(frame);
    } catch (e) {}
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
        const mobile = Math.abs(stage.z - 1) > 0.01;
        const ratio = mobile ? Math.min(1.25, (window.devicePixelRatio || 1) * stage.z) : Math.min(2.5, window.devicePixelRatio || 1);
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
                if (!mobile) {
                    ctx.shadowColor = "rgba(150,215,255,.95)";
                    ctx.shadowBlur = 10;
                }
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
                    if (!mobile) {
                        ctx.shadowColor = "rgba(150,215,255,.75)";
                        ctx.shadowBlur = 8;
                    }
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
                if (!mobile) {
                    ctx.shadowColor = "rgba(150,215,255," + (0.7 * a).toFixed(3) + ")";
                    ctx.shadowBlur = 8 * a;
                }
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
        // 光环已经完全改成 canvas 绘制，画多大都只是多几个像素的描边，
        // 所以手机端不再需要（也不能）把外径收小——必须真的扩到屏幕边缘最远的那个角
        const R = Math.max(160, far * 1.03);
        const s0 = Math.max(0.01, Math.min(0.5, vr / R));

        const layer = document.createElement("div");
        layer.id = FX_LAYER_ID;
        // 手机端（body 被 scale 过）打上减负类：大件不再用 filter
        layer.className = "swj-jue-root" + (Math.abs(stage.z - 1) > 0.01 ? " swj-jue-mobile" : "");
        layer.style.setProperty("--vx", vx + "px");
        layer.style.setProperty("--vy", vy + "px");
        layer.style.setProperty("--R", R + "px");
        layer.style.setProperty("--s0", String(s0));

        // 压暗遮罩（在特效层最底下，盖在被灰化的游戏画面上）
        const veil = document.createElement("div");
        veil.className = "swj-jue-veil";
        layer.appendChild(veil);

        // 挂到 #window 里：自动继承它（含 body）的全部 transform，
        // 不再靠 100vw/100vh / 手算缩放，手机上不会只占左上角一块
        const hostWin = document.getElementById("window");
        if (hostWin) hostWin.appendChild(layer);
        else document.body.appendChild(layer);

        // 光环 / 球壳 / 雾气全部改成 canvas 绘制：
        // 不再用 CSS 的 transform 缩放动画（超大元素逐帧重栅格 = 手机上“闪”的最后一处源头）
        startAura(layer, vx, vy, vr, R, lowPerf);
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
            // 画布用视口坐标（解 的定位法），DOM 层用布局坐标
            startSlash(layer, tnode, lowPerf, r);
            // 抖动全端都开：走的是 margin 动画（swjJueShake / swjJueScreenShake），
            // 不碰 transform，手机上不会逐帧重栅格，所以不再按 z 跳过。
            shakeCard(tplayer);
            shakeScreen(true);
            // 刀光出现的同一刻推近整屏。必须放在上面量完坐标之后：
            // 否则 measure() 量到的是被缩放过的 rect，刀光中心会偏。
            screenZoomIn();
        }, FX_HIT_AT);

        // 3.0s：刀光定格（startSlash 内部 frozen）——**只**收画布抖动。
        // ！这里千万不能 shakeScreen(false) 摘 #window 上的 margin 抖动类：
        //   此刻整页正处在 transform:scale(FX_ZOOM) 的合成层里（2.0s 起到 8.4s 才跳回），
        //   摘类会让整页重排 + 重栅格，手机上一帧就是白闪——就是“刀光停住那一瞬的闪屏”。
        //   而那个 margin 动画本身只有 1s（2.0s 起跑，3.0s 已经跑完、停在 margin:0），
        //   留着类不会有任何位移；真正摘类放到 8.23s / 结尾（那两下本来就在大改画面）。
        later(function () {
            clearShake();
        }, FX_FREEZE_AT);

        // 8.23s：画面裂成玻璃（满屏随机碎片，裂纹从被斩角色身上爬开）
        later(function () {
            shakeScreen(false);
            startGlass(layer, hitBox || measure(tnode, vw, vh));
        }, FX_BREAK_AT);

        // 8.4s：出伤的那一瞬——玻璃碎掉、碎片往下掉，世界同时恢复彩色，整屏放大也在这一帧跳回
        later(function () {
            try {
                // 画布在 body 上，高亮层在特效层里，分开收
                const old = document.querySelectorAll(".swj-jue-slash");
                for (let i = 0; i < old.length; i++) old[i].remove();
                const hitEls = layer.querySelectorAll(".swj-jue-hit");
                for (let i = 0; i < hitEls.length; i++) hitEls[i].remove();
            } catch (e) {}
            clearShake();
            // 整屏放大保持到这里：玻璃碎掉的同一帧直接跳回原尺寸（不做过渡）
            screenZoomReset();
            // 碎玻璃开始下落的同一帧就把世界接回彩色：滤镜 + 压暗遮罩一起撤
            // （遮罩属于特效层，不会随滤镜一起消失，之前就是它把画面继续压到 9.8s，看起来“滤镜晚了好久”）
            grayWorldOff();
            try {
                const v = layer.querySelector(".swj-jue-veil");
                if (v) {
                    v.style.transition = "opacity .12s linear";
                    v.style.opacity = "0";
                    later(function () {
                        try {
                            if (v.parentNode) v.parentNode.removeChild(v);
                        } catch (e) {}
                    }, 160);
                }
            } catch (e) {}
        }, FX_SHATTER_AT);

        // 9.8s：碎片落完，撤掉全部特效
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
            screenZoomReset();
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
        // 同一句台词 0.6s 内只放一次（防双通道/双端召唤重放）
        const voiceAt = Date.now();
        if (window._shuoyeWjJueVoiceAt && voiceAt - window._shuoyeWjJueVoiceAt < 600) return;
        window._shuoyeWjJueVoiceAt = voiceAt;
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
// 下发演出/台词（各端各自播），然后等满 FX_TOTAL，让伤害正好落在台词第 8.4 秒。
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
            // 关闭动画时不画特效（只放台词），但结算仍按台词第 8.4 秒走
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

// 头像上短暂交错的刀光，使用原武将节点，不改皮肤或点击区域。
lib.shuoyeWj.burst = function (player, color) {
    lib.shuoyeWj.syncState((p, tone) => {
        if (!p?.appendChild || !p.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const blue = tone === "blue";
        const glow = blue ? "#32baff" : "#ac5aff";
        const layer = document.createElement("div");
        layer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:99;overflow:visible;border-radius:12px;box-shadow:inset 0 0 26px " + glow;
        p.appendChild(layer);
        setTimeout(() => layer.remove(), 950);
        layer.animate([{opacity:0},{opacity:1,offset:0.24},{opacity:0}], {duration:900,fill:"both"});
        const angles = blue ? [-32, 23, -12, 54, -47] : [62, 70, 78];
        angles.forEach((angle, i) => {
            const ray = document.createElement("div");
            ray.style.cssText = "position:absolute;left:-23%;width:146%;height:2px;top:" + (35+i*9) +
                "%;background:linear-gradient(90deg,transparent,white 35%,white 65%,transparent);filter:drop-shadow(0 0 4px " + glow + ")";
            layer.appendChild(ray);
            const rotate = "rotate(" + angle + "deg) ";
            ray.animate([
                {transform:rotate+"translateX(-42%) scaleX(0)",opacity:0},
                {transform:rotate+"scaleX(1)",opacity:1,offset:0.32},
                {transform:rotate+"translateX(28%) scaleY(0)",opacity:0},
            ], {duration:510,delay:i*66,fill:"both"});
        });
    }, player, color);
};
