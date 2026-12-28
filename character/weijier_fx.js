import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【维吉尔·次元斩·绝】蓝色演出 + 台词（归属：朔夜扩展 · 维吉尔 / 阎魔刀）
//
// 气浪扩散后用半秒收回，接一秒连斩。定格时只震目标牌。
// 碎屏与伤害共用同一落点，碎片下落不阻塞结算。
//
// 约定：
//   1. 需要下发到客机的函数只调用各端注册的 lib.shuoyeWj.fx，传可序列化参数（playerid / 数字），
//      不得引用本模块的闭包变量，否则客机上会 undefined；
//   2. 所有 DOM / 动画 / 音频失败都静默降级，绝不打断结算；
//   3. 演出节点全部挂在同一个 #shuoye-wj-jue-layer 下，清理就是移除这一个节点。
// ============================================================================

const FX_STYLE_ID = "shuoye-wj-jue-style";
const FX_LAYER_ID = "shuoye-wj-jue-layer";
const FX_VOICE = "ext:朔夜/audio/skill/shuoye_wj_ym_ciyuanjue1.mp3";

// ---- 时间轴（毫秒）----
const FX_HIT_AT = 2360; // 技能音轨的第一声刀响
const FX_RETURN_AT = FX_HIT_AT - 500;
const FX_FREEZE_AT = FX_HIT_AT + 1000;
const FX_SHATTER_AT = 8600; // approaching 重音，同时出伤
const FX_BREAK_AT = FX_SHATTER_AT - 170;
const FX_FALL_MS = 1900; // 仅放慢碎片，不推迟出伤或下一步结算
const FX_RESTORE_AT = FX_SHATTER_AT + FX_FALL_MS; // 碎片落完，撤掉全部特效
const FX_DEDUPE = 260; // 双路广播去重窗口

// ---- 整屏放缩（刀光出现时推近、定格时直接跳回；见 screenZoomIn / screenZoomReset）----
const FX_ZOOM = 1.1; // 放大倍率（同【一中杀·蕾塞】的 1.1）

// 连斩阶段每 50ms 换向，首帧就偏移。画布、真牌和头像副本共用同一组位置。
const JUE_SHAKE_STEP = 50;
const JUE_STRIKE = [[6,-3],[-6,2],[5,4],[-6,-3],[6,3],[-5,-4]];
const JUE_STRIKE_FRAMES = Array.from({length: (FX_FREEZE_AT - FX_HIT_AT) / JUE_SHAKE_STEP},
    (_, i) => JUE_STRIKE[i % JUE_STRIKE.length]);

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
animation:swjJueDomeIn ${FX_RETURN_AT}ms cubic-bezier(.22,.72,.2,1) forwards,swjJueDomeOut .45s ease-out ${FX_RETURN_AT}ms forwards;}
/* 主光环：外发光 + 内侧亮边，看起来像有厚度的光墙 */
.swj-jue-ring{border:3px solid rgba(130,208,255,.95);
box-shadow:0 0 14px 3px rgba(95,185,255,.95),0 0 46px 12px rgba(40,120,230,.5),inset 0 0 28px 9px rgba(150,222,255,.55);
animation:swjJueRingIn ${FX_RETURN_AT}ms cubic-bezier(.22,.72,.2,1) forwards,swjJueRingFade .3s ease-out ${FX_RETURN_AT}ms forwards;}
.swj-jue-ring::before{content:"";position:absolute;inset:4.5%;border-radius:50%;border:1px dashed rgba(180,232,255,.42);animation:swjJueSpin 7s linear infinite;}
.swj-jue-ring::after{content:"";position:absolute;inset:-2.4%;border-radius:50%;border:1px solid rgba(226,246,255,.55);filter:blur(1.2px);}
/* 内侧滞后环：透视差，拉开前后层次 */
.swj-jue-ring2{border:1px solid rgba(120,200,255,.5);filter:blur(1.5px);
box-shadow:inset 0 0 22px 6px rgba(120,205,255,.35);
animation:swjJueRing2In ${FX_RETURN_AT}ms cubic-bezier(.22,.72,.2,1) forwards,swjJueRing2Fade .3s ease-out ${FX_RETURN_AT}ms forwards;}
/* 收缩环：从全场边缘收回到维吉尔 */
.swj-jue-ring-back{opacity:0;border:2px solid rgba(150,218,255,.92);
box-shadow:0 0 12px 3px rgba(95,185,255,.85),inset 0 0 22px 7px rgba(150,222,255,.45);
animation:swjJueRingBack .5s cubic-bezier(.4,.05,.5,1) ${FX_RETURN_AT}ms forwards;}
.swj-jue-ring-back::before{content:"";position:absolute;inset:3%;border-radius:50%;border:1px solid rgba(226,246,255,.45);filter:blur(.8px);}
/* 蓝色雾气：一层底雾 + 若干缓慢漂移的光斑 */
.swj-jue-mist{position:absolute;inset:-8%;transform-origin:var(--vx) var(--vy);opacity:0;
animation:swjJueMistIn .8s ease-out .5s forwards,swjJueMistSuck .5s ease-in ${FX_RETURN_AT}ms forwards;}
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
animation:swjJueShake ${FX_FREEZE_AT - FX_HIT_AT}ms steps(1,end) 1;}
.swj-jue-hit > .swj-jue-face{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:6px;
background-size:cover;background-position:center;filter:brightness(1.16) saturate(1.3) contrast(1.06);}
.swj-jue-hit > .swj-jue-face::after{content:"";position:absolute;inset:0;background:linear-gradient(150deg,rgba(180,235,255,.35),rgba(180,235,255,0) 46%);}
.swj-jue-spot{position:absolute;border-radius:50%;filter:blur(14px);mix-blend-mode:screen;
background:radial-gradient(circle,rgba(150,215,255,.55),rgba(60,140,240,.24) 46%,rgba(20,60,160,0) 72%);
animation:swjJueSpotPulse 1s ease-in-out forwards;}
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
.swj-jue-veil{position:absolute;left:0;top:0;width:100%;height:100%;background:rgba(3,13,32,.53);}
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
.swj-jue-card-shake{animation:swjJueShake ${FX_FREEZE_AT - FX_HIT_AT}ms steps(1,end) 1 !important;position:relative;}
/* 整屏震动：打在最外层 #window 上，振幅随时间递减（和【解】的画布震动同一个衰减思路） */
.swj-jue-screen-shake{animation:swjJueScreenShake 1s ease-in-out both !important;}
@keyframes swjJueScreenShake{0%,100%{margin-left:0;margin-top:0}4%{margin-left:-10px;margin-top:7px}9%{margin-left:11px;margin-top:-8px}14%{margin-left:-9px;margin-top:-6px}19%{margin-left:10px;margin-top:7px}24%{margin-left:-8px;margin-top:5px}30%{margin-left:9px;margin-top:-5px}36%{margin-left:-6px;margin-top:-4px}42%{margin-left:7px;margin-top:4px}48%{margin-left:-5px;margin-top:3px}55%{margin-left:6px;margin-top:-4px}62%{margin-left:-4px;margin-top:-2px}70%{margin-left:3px;margin-top:2px}78%{margin-left:-2px;margin-top:1px}86%{margin-left:1px;margin-top:-1px}}
/* 用 margin 保留主题的座次 transform。 */
@keyframes swjJueShake{${JUE_STRIKE_FRAMES.map(([x,y],i) =>
    (100*i/JUE_STRIKE_FRAMES.length)+"%{margin-left:"+x+"px;margin-top:"+y+"px}").join("")}100%{margin-left:0;margin-top:0}}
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
            // 否则放大期间fxZoom() 会把桌面端误判成手机端（玻璃分辨率被压低）。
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
function screenZoomIn(target) {
    try {
        if (typeof document === "undefined" || !document.documentElement) return;
        screenZoomReset();
        const el = document.documentElement;
        window._shuoyeWjJueZoom = {
            el: el,
            transform: el.style.transform,
            transition: el.style.transition,
            willChange: el.style.willChange,
            origin: el.style.transformOrigin,
        };
        window._shuoyeWjJueZoomOn = true;
        el.style.transition = "none";
        // will-change 先就位：让合成层在缩放之前就建好，
        // 免得之后页面里任何一次重排都把整张放大后的层重新栅格化（手机上就是一帧白闪）
        el.style.willChange = "transform";
        const rect = target?.getBoundingClientRect?.();
        if (rect?.width && rect.height) {
            const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
            const padding = Math.min(rect.left, rect.top, window.innerWidth - rect.right, window.innerHeight - rect.bottom);
            el.style.transformOrigin = x + "px " + y + "px";
            if (padding < 18 + .05 * Math.max(rect.width, rect.height)) return;
        }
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
        el.style.transformOrigin = rec.origin || "";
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
    // 客机只接收本机演出，不允许从玩家 ws 把执行函数回传主机。
    if (game.online) return;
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
            const delivered = new Set();
            const all = (game.players || []).concat(game.dead || []);
            for (let i = 0; i < all.length; i++) {
                const p = all[i];
                if (!p?.ws || typeof p.ws.send !== "function" || p.ws.closed || delivered.has(p.ws)) continue;
                if (typeof p.isMine == "function" && p.isMine()) continue;
                try {
                    p.ws.send(run, ...args);
                    delivered.add(p.ws);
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
        layer?.querySelector(".swj-jue-scene")?.releaseJue?.();
        if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    } catch (e) {}
}

// 气浪与刀痕共用布局坐标，不读取屏幕像素，也不依赖 WebGL。
function jueSurface(layer, kind, lowPerf) {
    const { w, h, z } = fxStage();
    const ratio = Math.min((window.devicePixelRatio || 1) * z, lowPerf ? 1 : 1.75,
        Math.sqrt((lowPerf ? 1100000 : 2900000) / (w * h)));
    const canvas = document.createElement("canvas");
    canvas.className = "swj-jue-canvas swj-jue-" + kind;
    canvas.width = Math.max(1, Math.round(w * ratio));
    canvas.height = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(canvas.width / w, canvas.height / h);
    layer.appendChild(canvas);
    return { canvas, ctx, w, h, unit: Math.hypot(w, h) / 1469 };
}

function jueGlow(ctx, x, y, w, h, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, "#e6faff");
    g.addColorStop(.24, "#629eff");
    g.addColorStop(1, "rgba(38,90,255,0)");
    ctx.globalAlpha = opacity;
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

function startAura(layer, vx, vy, R, lowPerf, startAt) {
    const surface = jueSurface(layer, "aura", lowPerf);
    if (!surface) return;
    const { canvas, ctx, w, h, unit } = surface;
    const dust = Array.from({ length: lowPerf ? 110 : 400 }, () => {
        const angle = Math.random() * Math.PI * 2;
        return [Math.cos(angle), Math.sin(angle), Math.random(), Math.random()];
    });
    const frame = function (now) {
        if (!layer.isConnected || !canvas.parentNode) return;
        const t = Math.max(0, now - startAt);
        if (t >= FX_HIT_AT) {
            canvas.remove();
            window._shuoyeWjJueRafAura = null;
            return;
        }
        const back = t >= FX_RETURN_AT;
        const p = back ? (t - FX_RETURN_AT) / (FX_HIT_AT - FX_RETURN_AT) : t / FX_RETURN_AT;
        const r = R * (back ? 1 - p * p * (3 - 2 * p) : 1 - Math.pow(1 - p, 1.45));
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.globalCompositeOperation = "lighter";
        const flash = Math.max(0, 1 - (FX_HIT_AT - t) / 100);
        jueGlow(ctx, 0, 0, 190 * unit, 165 * unit, .25 + flash * .67);
        if (flash) jueGlow(ctx, 0, 0, 360 * unit, 10 * unit, flash);
        // 环前缘窄而亮，拖尾在回收时翻到外侧。
        const outer = r + 125 * unit;
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, outer);
        g.addColorStop(0, "rgba(50,134,255,0)");
        for (const [offset, alpha] of [[-124,0],[-40,.12],[-13,.23],[-3,.62],[0,1],[3,.55],[16,.08],[45,0]]) {
            const pos = (r + (back ? -offset : offset) * unit) / outer;
            if (pos >= 0 && pos <= 1) g.addColorStop(pos, offset === 0 ? "#e3faff" : "rgba(50,134,255," + alpha + ")");
        }
        ctx.fillStyle = g;
        ctx.globalAlpha = Math.min(1, t / 80, r / (22 * unit));
        ctx.fillRect(-vx, -vy, w, h);
        ctx.strokeStyle = "#c8edff";
        ctx.lineWidth = Math.max(.8, unit);
        for (const [dx, dy, v, f] of dust) {
            const d = r + (back ? 1 : -1) * v * 171 * unit;
            if (d < 1) continue;
            const end = d + (back ? 1 : -1) * (2 + f * f * (back ? 38 : 17)) * unit;
            ctx.globalAlpha = (1 - v) * .74 * Math.min(1, r / (75 * unit));
            ctx.beginPath();
            ctx.moveTo(dx * d, dy * d);
            ctx.lineTo(dx * end, dy * end);
            ctx.stroke();
        }
        ctx.restore();
        window._shuoyeWjJueRafAura = requestAnimationFrame(frame);
    };
    window._shuoyeWjJueRafAura = requestAnimationFrame(frame);
}

// 每行依次为起刀毫秒、方向角、距目标中心的法向偏移、局部弧高。零弧高为直刀。
const JUE_CUTS = [
    [0, -1.08, -103, 0], [53, -.245, -70, 122], [108, .464, 28, 0],
    [202, .092, -110, 92], [241, -.61, 16, 0], [292, -.135, 98, 110],
    [335, .313, -27, 0], [449, -1.19, -203, 128], [492, -.966, -10, 0],
    [543, .69, -62, 98], [652, -.341, 122, 0], [705, -.049, 164, 112],
    [775, -.728, 86, 0],
];

// 定格只震目标牌，刀光、镜头和碎屑固定。位移小于 juePan 预留的边距。
const JUE_HOLD = [[2,-1],[-2,1],[1,2],[-3,-1],[3,1],[-1,-2]];

function jueKick(ms, width, height) {
    if (ms < 0 || ms >= FX_FREEZE_AT - FX_HIT_AT) return [0, 0];
    const [x, y] = JUE_STRIKE_FRAMES[Math.floor(ms / JUE_SHAKE_STEP)];
    const scale = Math.min(1, Math.min(width, height) * .052 / Math.hypot(x, y));
    return [x * scale, y * scale];
}

// 沿刀口复制一条窄的头像切面，原牌和交互节点保持不变。
function splitJueFace(layer, box, cut, unit) {
    const face = layer.querySelector(".swj-jue-hit > .swj-jue-face");
    if (!face) return;
    const strip = face.cloneNode(true);
    const { dx, dy, offset, sign } = cut;
    const shift = 9 * unit * sign;
    const points = [];
    for (const [along, across] of [[-1,0],[1,0],[1,1],[-1,1]]) {
        const a = along * (box.w + box.h);
        const b = offset + across * 16 * unit;
        points.push((box.w / 2 + dx * a - dy * b) + "px " + (box.h / 2 + dy * a + dx * b) + "px");
    }
    strip.style.clipPath = "polygon(" + points.join(",") + ")";
    strip.style.transform = "translate(" + dx * shift + "px," + dy * shift + "px)";
    strip.style.filter = "brightness(1.4) saturate(.55)";
    face.parentNode.appendChild(strip);
}

function startSlash(layer, box, lowPerf, startAt) {
    const surface = jueSurface(layer, "slash", lowPerf);
    if (!surface) return;
    const { canvas, ctx, w, h, unit } = surface;
    const live = FX_FREEZE_AT - FX_HIT_AT;
    const spread = Math.min(unit, Math.max(box.w, box.h) / 208);
    const cuts = JUE_CUTS.map(([at, angle, distance, bow], i) => {
        const sign = i === 1 || i % 2 === 0 ? 1 : -1;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const offset = distance * spread;
        // 目标在边缘时，沿刀的方向移动起点，避免前半段在屏外空挥。
        const center = (w / 2 - box.x) * dx + (h / 2 - box.y) * dy;
        const reach = (Math.abs(dx) * w + Math.abs(dy) * h) / 2 + 75 * unit;
        // 色散只出现在起手五刀，暖色和紫色都留在画面内，冷白刀心保持原样。
        let spectrum, opposite;
        if (i < 5) {
            const x = box.x + center * dx, y = box.y + center * dy;
            const radius = reach * .75;
            spectrum = ctx.createLinearGradient(x - dx * radius, y - dy * radius, x + dx * radius, y + dy * radius);
            opposite = ctx.createLinearGradient(x - dx * radius, y - dy * radius, x + dx * radius, y + dy * radius);
            const hues = ["#ff2462", "#ff942d", "#fff84a", "#21ff9e", "#20cfff", "#8954ff", "#ff3bd7"];
            hues.forEach((color, j) => {
                spectrum.addColorStop(j / 6, color);
                opposite.addColorStop(j / 6, hues[(j + 4) % hues.length]);
            });
        }
        return { at, dx, dy, offset, bow: bow * unit, sign, center, reach, spectrum, opposite,
            span: i === 1 ? 106 : i === 12 ? 65 : 81, split: false };
    });
    const dust = Array.from({length: lowPerf ? 90 : 330}, () =>
        [Math.random() * w, Math.random() * h, Math.random(), Math.random()]);
    const samples = lowPerf ? 64 : 128;
    const clamp = x => Math.min(1, Math.max(0, x));
    function frame(now) {
        if (!layer.isConnected || !canvas.parentNode) return;
        const t = Math.min(live, Math.max(0, now - startAt));
        ctx.clearRect(0, 0, w, h);
        const burst = Math.exp(-Math.pow((t - 824) / 66, 2));
        jueGlow(ctx, box.x, box.y, 540 * unit, 360 * unit, .1 + burst * .56);
        for (let i = 0; i < cuts.length; i++) {
            const cut = cuts[i];
            const { at, dx, dy, offset, bow, sign, center, reach, span } = cut;
            const age = t - at;
            if (age < 0) break;
            const tip = Math.min(1, age / span);
            const p = clamp((age - 75) / 123);
            const bend = bow * (1 - .915 * p * p * (3 - 2 * p));
            if (!cut.split && age >= 180 && (i === 2 || i === 4 || i === 8)) {
                cut.split = true;
                splitJueFace(layer, box, cut, unit);
            }
            const path = new Path2D();
            const edge = [];
            for (let j = 0; j <= Math.ceil(tip * samples); j++) {
                const f = Math.min(tip, j / samples);
                const along = center + sign * (2 * f - 1) * reach;
                const loc = (f - .5 - .105 * Math.sin(i * 4)) / .164;
                const fire = Math.exp(-(age - f * span) / 50);
                let x = box.x + dx * along - dy * offset;
                let y = box.y + dy * along + dx * offset;
                const curve = sign * bend * Math.exp(-loc * loc) + Math.sin(j * 43 + i) * unit * (.35 + fire);
                x += dy * curve;
                y -= dx * curve;
                // 后落的刀切断已有光痕。每个切面只沿刀向偏移，定格后不再漂动。
                let seam = false;
                for (let k = i + 1; k < cuts.length && cuts[k].at <= t; k++) {
                    const next = cuts[k];
                    const u = (x - box.x) * next.dx + (y - box.y) * next.dy;
                    if ((t - next.at) / next.span < .5 + next.sign * (u - next.center) / (2 * next.reach)) continue;
                    const d = (y - box.y) * next.dx - (x - box.x) * next.dy - next.offset;
                    if (Math.abs(d) < 2 * unit) seam = true;
                    const shift = Math.sign(d) * next.sign * 5 * unit;
                    x += next.dx * shift;
                    y += next.dy * shift;
                }
                const width = unit * (1.02 + fire * 5.8) * clamp((tip - f) * 18) * (seam ? .06 : 1);
                path.lineTo(x - dy * width, y + dx * width);
                edge.push([x + dy * width, y - dx * width]);
            }
            for (let j = edge.length - 1; j >= 0; j--) path.lineTo(edge[j][0], edge[j][1]);
            path.closePath();
            ctx.strokeStyle = "rgba(2,10,26,.56)";
            ctx.lineWidth = 3 * unit;
            ctx.stroke(path);
            const hot = Math.exp(-Math.max(0, age - span) / 65);
            ctx.strokeStyle = "rgba(106,166,255," + (.09 + .2 * hot) + ")";
            ctx.lineWidth = (4 + 15 * hot) * unit;
            ctx.stroke(path);
            if (cut.spectrum && age < 320) {
                const shift = (2.6 + hot * 2.7) * unit;
                ctx.save();
                ctx.globalCompositeOperation = "screen";
                ctx.globalAlpha *= .66 * clamp((320 - age) / 190);
                ctx.lineWidth = Math.max(1.35, 2.7 * unit);
                ctx.translate(-dy * shift, dx * shift);
                ctx.strokeStyle = cut.spectrum;
                ctx.stroke(path);
                ctx.translate(dy * shift * 2, -dx * shift * 2);
                ctx.globalAlpha *= .74;
                ctx.strokeStyle = cut.opposite;
                ctx.stroke(path);
                ctx.restore();
            }
            ctx.fillStyle = "rgba(223,239,255," + (.91 + .09 * hot) + ")";
            ctx.fill(path);
        }
        for (const [x, y, u, v] of dust) {
            const size = unit * (1 + Math.pow(v, 9) * 12);
            const top = y - t * u * .02;
            ctx.fillStyle = "rgba(187,215,255," + clamp(t / 300) * (.45 + .4 * Math.sin(t / 500 + v * 68)) + ")";
            ctx.beginPath();
            ctx.moveTo(x, top);
            ctx.lineTo(x + size * .32, top + size * .26);
            ctx.lineTo(x + size, top - size * .62);
            ctx.fill();
        }
        window._shuoyeWjJueRaf = t < live ? requestAnimationFrame(frame) : null;
    }
    frame(performance.now());
    return function freeze() {
        if (!window._shuoyeWjJueRaf) return;
        cancelAnimationFrame(window._shuoyeWjJueRaf);
        frame(startAt + live);
    };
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

// 只取当前对局可见的一帧。原图不落盘，不参与广播。
function jueImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = src;
    });
}

// Windows 的 Electron 已经给出了 BGRA 位图，避免在播放线程再压缩 PNG 和解码。
// 仅处理本局的即时截图，不缓存之前的牌桌，其他平台保留原路径。
function jueBitmap(shot) {
    if (window.process?.platform !== "win32" || !shot.toBitmap) return null;
    try {
        const scaleFactor = shot.getScaleFactors?.()[0] || 1;
        const {width, height} = shot.getSize(scaleFactor);
        if (!width || !height) return null;
        const bytes = shot.toBitmap({scaleFactor});
        if (bytes.byteLength !== width * height * 4 || bytes.byteOffset % 4) return null;
        const pixels = new Uint32Array(bytes.buffer, bytes.byteOffset, width * height);
        for (let i = 0; i < pixels.length; i++) {
            const p = pixels[i];
            pixels[i] = (p & 0xff00ff00) | ((p & 255) << 16) | ((p >>> 16) & 255);
        }
        const image = document.createElement("canvas");
        image.width = width;
        image.height = height;
        const rgba = new Uint8ClampedArray(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        image.getContext("2d").putImageData(new ImageData(rgba, width, height), 0, 0);
        return image;
    } catch { return null; }
}

async function jueBoard(w, h, lowPerf) {
    const board = document.createElement("canvas");
    board.width = lowPerf ? 960 : 1280;
    board.height = lowPerf ? 540 : 720;
    const ctx = board.getContext("2d");
    ctx.scale(board.width / w, board.height / h);
    if (typeof window.require === "function" && window.process?.versions?.electron) {
        try {
            let remote;
            try { remote = window.require("@electron/remote"); }
            catch { remote = window.require("node_modules/@electron/remote"); }
            const shot = await remote.getCurrentWebContents().capturePage();
            const image = jueBitmap(shot) || await jueImage(shot.toDataURL());
            const rect = document.getElementById("window")?.getBoundingClientRect();
            const sx = image.width / window.innerWidth, sy = image.height / window.innerHeight;
            if (rect && rect.width && rect.height) {
                ctx.drawImage(image, rect.left * sx, rect.top * sy, rect.width * sx, rect.height * sy, 0, 0, w, h);
            } else ctx.drawImage(image, 0, 0, w, h);
            // 淡入期间与预览一样，先画原色帧，再叠加灰蓝气浪和加亮粒子。
            const dark = document.createElement("canvas");
            dark.width = board.width;
            dark.height = board.height;
            const g = dark.getContext("2d");
            g.filter = "grayscale(1) brightness(.8)";
            g.drawImage(board, 0, 0);
            return {dark, base:board};
        } catch (e) {
            console.warn("[次元斩·绝] 无法读取对局帧，使用本局背景和头像", e);
        }
    }
    // 浏览器 / 移动端没有 Electron 的对局帧接口，使用当前皮肤的图像合成底图。
    const entries = [];
    function add(el, box) {
        if (!el) return;
        const src = getComputedStyle(el).backgroundImage.match(/url\(["']?([^"']+?)["']?\)/)?.[1];
        if (src) entries.push({ box, load: jueImage(src).catch(() => null) });
    }
    add(ui.background || document.getElementById("background"), {x:w/2,y:h/2,w,h});
    for (const player of [...(game.players || []), ...(game.dead || [])]) {
        for (const el of [player.node?.avatar, player.node?.avatar2]) {
            if (el && el.getBoundingClientRect().width > 4) add(el, measure(el, w, h));
        }
    }
    ctx.fillStyle = "#24324a";
    ctx.fillRect(0, 0, w, h);
    let painted = 0;
    for (const {box, load} of entries) {
        const img = await load;
        if (!img) continue;
        const scale = Math.max(box.w / img.width, box.h / img.height);
        ctx.drawImage(img, (img.width - box.w / scale) / 2, (img.height - box.h / scale) / 2,
            box.w / scale, box.h / scale, box.x - box.w / 2, box.y - box.h / 2, box.w, box.h);
        painted++;
    }
    if (!painted) return null;
    const dark = document.createElement("canvas");
    dark.width = board.width;
    dark.height = board.height;
    const g = dark.getContext("2d");
    g.filter = "grayscale(1) brightness(.8)";
    g.drawImage(board, 0, 0);
    return {dark, base:board};
}

// 第六版的逐像素逆向取样。后落的刀会同时错开牌桌与先前的刀光。
const JUE_FRAGMENT = `precision highp float;
uniform sampler2D tex, portrait;
uniform vec4 focusBox;
uniform vec2 cardKick;
uniform float T;
uniform vec2 resolution, anchor, caster;
uniform float aspect, maxRadius;

out vec4 color;
float sat(float x){return clamp(x,0.,1.);}
float hash(float x){return fract(sin(mod(x,765.)*42.123)*4375.531);}
float noise(float x){float f=fract(x);return mix(hash(floor(x)),hash(floor(x)+1.),f*f*(3.-2.*f));}
const vec4 cuts[13]=vec4[](
vec4(553,311,-1.08,10),vec4(635,276,-.245,-12),vec4(871,367,.464,17),
vec4(705,227,.092,21),vec4(808,393,-.61,-27),vec4(510,478,-.135,11),
vec4(932,361,.313,-13),vec4(362,280,-1.19,32),vec4(711,356,-.966,-15),
vec4(674,129,.69,28),vec4(921,480,-.341,24),vec4(755,527,-.049,-12),vec4(975,403,-.728,9));
void main(){
vec2 size=vec2(1280,720),uv=vec2(gl_FragCoord.x,resolution.y-gl_FragCoord.y)*(size/resolution),p=uv;
if(T<0.){
  vec2 delta=(uv-caster)*vec2(aspect,1.);
  float len=length(delta);
  vec2 ray=delta/max(1.,len);
  const float hitAt=${(FX_HIT_AT / 1000).toFixed(3)}, returnAt=${(FX_RETURN_AT / 1000).toFixed(3)};
  float now=T+hitAt;
  float back=step(returnAt,now);
  float r=maxRadius*(back<.5?1.-pow(max(0.,1.-now/returnAt),1.45):1.-smoothstep(returnAt,hitAt,now));
  float gap=len-r, trail=gap*(1.-2.*back);
  float phase=atan(ray.y,ray.x);
  float ripple=sin(phase*11.+T*7.)*.27+sin(phase*23.-T*11.)*.15+sin(phase*57.+T*14.)*.07;
  float edge=exp(-abs(gap)*.069);
  float mist=exp(-abs(trail)/(trail<0.?64.:10.));
  float wake=exp(-abs(trail+32.+8.*ripple)*.14);
  float strength=smoothstep(0.,.08,now);
  float push=(1.-2.*back)*(22.+9.*back)*strength*(edge-.48*wake+.2*mist);
  ray.x/=aspect;
  vec2 coord=uv+ray*push;
  vec3 bg=texture(tex,coord/size).rgb;
  bg.b=texture(tex,(coord+ray*edge*5.)/size).b;
  float vign=1.-.39*length((uv-vec2(640,360))/vec2(705,497));
  vec3 blue=vec3(.65,.8,1.);
  float fog=exp(-length((uv-vec2(770,448))/vec2(393,238)));
  vec3 world=(bg*.88+vec3(.054+fog*.16))*blue*vign;
  float line=exp(-abs(gap)*.6);
  vec3 wave=vec3(.14,.46,1.)*(.58*edge+.26*mist+.15*wake)*(1.+ripple)+vec3(.78,.91,1.)*line;
  color=vec4(world+wave*strength*(1.+.35*back),1.);return;
}
const float intensity=1.04;
vec3 light=vec3(0);
float shade=1.,lens=0.,hot=0.;
for(int i=12;i>=0;i--){
const float hits[13]=float[](.0,.053,.108,.202,.241,.292,.335,.449,.492,.543,.652,.705,.775);
float k=float(i),age=T-hits[i];
if(age<0.)continue;
vec4 a=cuts[i];
float side=i==1?1.:mod(k,2.)<1.?1.:-1.;
vec2 dir=vec2(cos(a.z),sin(a.z)),n=vec2(-dir.y,dir.x);
vec2 v=p-a.xy-anchor;
float s=dot(v,dir),along=.5+side*s/1690.;
float span=i==1?.106:(i==12?.065:.081);
float tip=age/span;
float behind=tip-along;
float show=smoothstep(-.004,.003,behind)*smoothstep(0.,.065,along)*(1.-smoothstep(.925,1.,along));
if(show<.001)continue;
float dt=max(0.,behind)*span;
float fire=exp(-dt*20.);
bool special=(i%2==1);
float loc=(along-(.365+.23*hash(k+19.)))/(.137+.051*hash(k+33.));
float bow=122.*(.71+.35*hash(k+76.));
float curve=special?bow*exp(-loc*loc)*mix(1.,.085,smoothstep(.075,.198,age)):0.;
float d=dot(v,n)+side*curve;
float wave=noise(s*.019+19.*k),grain=noise(s*.32+22.*k),steps=hash(floor(s/39.)+k);
float rough=(wave-.5)*5.+(grain-.5)*1.6+(steps-.5)*3.;
d+=rough*(.12+.32*fire);
float dist=abs(d),rim=exp(-dist*.066),belt=exp(-dist*.019);
float gap=smoothstep(.06,.24,steps+.17*grain);
float w=(.76+fire*5.8)*(.78+.35*wave)*(.92+.14*grain)*show;
float taper=smoothstep(.0,.092,behind);w*=.045+.955*taper;rim*=taper;belt*=taper;float core=1.-smoothstep(w*.45,w+.85,dist);
float twin=taper*(1.-smoothstep(.1,1.3,abs(d-3.-wave*4.)));
float linger=1.24*(.58+.52*steps);
float lum=show*mix(linger,1.,fire)*(.48+.52*wave)*gap;
float line=core+.47*twin*steps+fire*(.53*rim+.11*belt);
float streak=exp(-abs(behind-.056)*16.)*.94;
vec3 tint=i<3?vec3(.74,.77,1.):vec3(.77,.88,1.);
float refract=rim*(.42+grain*.53);
shade*=1.+show*(.075*side*sign(d)-refract*.68);
light*=1.-.64*refract*show;
light+=lum*(line*tint*(1.+streak)+vec3(.32,.51,1.)*rim*.08);
hot+=fire*belt*show*.22;
float shear=(i<3?17.:19.)*intensity*(.94+wave*.08);
float shift=side*sign(d)*show*shear*smoothstep(.01,.17,along)*(1.-smoothstep(.83,.99,along));
p+=shift*(dir*(.56+refract*.34)+n*(.23+rim*(wave+steps)*.19+fire*belt*.75));
lens+=shift*rim*.12;
}
vec2 u=p/size;
u=1.-abs(1.-abs(u));
vec3 bg=texture(tex,u).rgb;
bg.r=texture(tex,u+vec2(lens/1280.,0)).r;
bg.b=texture(tex,u-vec2(lens/1280.,0)).b;
float burst=exp(-pow(abs(T-.824)*15.,2.));
float fog=exp(-length((uv-vec2(770,448))/vec2(393,238)));
float vignette=1.-.39*length((uv-vec2(640,360))/vec2(705,497));
vec3 blue=vec3(.65,.8,1.);
vec3 outc=(bg*shade*blue*(.88+burst*.56)+blue*(.054+fog*(.16+burst*.52)+hot)+light*1.32)*vignette;
if(focusBox.z>0.){
    vec2 edge=abs(uv-cardKick-focusBox.xy)-focusBox.zw+vec2(6.);
    float dist=length(max(edge,vec2(0.)))+min(max(edge.x,edge.y),0.)-6.;
    float hit=1.;
    // 边缘固定，内部保留切面位移，避免头像被扯出牌框。
    vec2 sampleAt=mix(uv,p,.42*smoothstep(0.,26.,-dist))-cardKick;
    sampleAt=clamp(sampleAt,focusBox.xy-focusBox.zw+1.,focusBox.xy+focusBox.zw-1.);
    vec3 face=texture(portrait,sampleAt/size).rgb;
    vec3 lit=face*min(1.28,shade*1.15)+vec3(.045,.065,.08)+light*1.32+blue*(hot+burst*.22);
    outc=mix(outc,lit,hit*(1.-smoothstep(-2.,1.,dist)));
    outc+=hit*vec3(.42,.78,1.)*(.92*exp(-abs(dist)*.72)+.33*exp(-abs(dist)*.058));
}
color=vec4(outc,1.);
}`;

// 空闲时编译并试画，发动时只上传本次对局帧。每次定格后删除对局纹理。
let jueGPU = null;
function jueProgram(idle = false) {
    if (jueGPU && !jueGPU.gl.isContextLost()) {
        if (jueGPU.pending) {
            if (jueGPU.parallel && !jueGPU.gl.getProgramParameter(jueGPU.program, jueGPU.parallel.COMPLETION_STATUS_KHR)) return null;
            const {gl, program} = jueGPU;
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
            gl.useProgram(program);
            jueGPU.pending = false;
        }
        return jueGPU;
    }
    jueGPU = null;
    const surface = document.createElement("canvas");
    surface.width = surface.height = 16;
    const gl = surface.getContext("webgl2", {alpha:false, antialias:false});
    if (!gl) return null;
    const parallel = idle && gl.getExtension("KHR_parallel_shader_compile");
    const program = gl.createProgram();
    function shader(type, source) {
        const obj = gl.createShader(type);
        gl.shaderSource(obj, "#version 300 es\n" + source);
        gl.compileShader(obj);
        // 预热期间同步查询编译状态会阻塞页面，统一在链接完成后检查。
        gl.attachShader(program, obj);
        gl.deleteShader(obj);
    }
    shader(gl.VERTEX_SHADER, "void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}");
    shader(gl.FRAGMENT_SHADER, JUE_FRAGMENT);
    gl.linkProgram(program);
    gl.flush();
    jueGPU = {surface, gl, program, parallel, pending:true};
    if (parallel) {
        let attempts = 0;
        const poll = () => {
            if (jueGPU?.program !== program || !jueGPU.pending || gl.isContextLost()) return;
            if (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) && ++attempts < 16) {
                setTimeout(poll, 60);
                return;
            }
            // 某些驱动的完成标志会滞后，空闲预热不能无限轮询。
            jueGPU.parallel = null;
            try { warmJue(true); } catch (e) {}
        };
        setTimeout(poll, 60);
        return null;
    }
    if (gl.isContextLost()) return null;
    return jueProgram();
}

function juePainter(board, origin, caster, aspect, maxRadius, focus, base) {
    const gpu = jueProgram();
    if (!gpu) return null;
    const {surface, gl, program} = gpu;
    if (surface.width !== board.width || surface.height !== board.height) {
        surface.width = board.width;
        surface.height = board.height;
        gl.viewport(0, 0, surface.width, surface.height);
    }
    gl.activeTexture(gl.TEXTURE0);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, board);
    gl.uniform2f(gl.getUniformLocation(program, "resolution"), board.width, board.height);
    gl.uniform2f(gl.getUniformLocation(program, "anchor"), origin.x, origin.y);
    gl.uniform2f(gl.getUniformLocation(program, "caster"), caster.x, caster.y);
    gl.uniform1f(gl.getUniformLocation(program, "aspect"), aspect);
    gl.uniform1f(gl.getUniformLocation(program, "maxRadius"), maxRadius);
    // 第二张纹理只负责还原被斩武将的颜色，底图和光刃仍共用同一个折射坐标。
    const raw = focus && base ? gl.createTexture() : null;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, raw || texture);
    if (raw) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, base);
    }
    gl.uniform1i(gl.getUniformLocation(program, "portrait"), 1);
    gl.uniform4f(gl.getUniformLocation(program, "focusBox"), focus?.x || 0, focus?.y || 0,
        focus ? focus.w / 2 : 0, focus ? focus.h / 2 : 0);
    gl.activeTexture(gl.TEXTURE0);
    const time = gl.getUniformLocation(program, "T");
    const kick = gl.getUniformLocation(program, "cardKick");
    const paint = function (q, offset) {
        if (gl.isContextLost()) return null;
        gl.uniform1f(time, q);
        const [dx, dy] = offset || (focus ? jueKick(q * 1000, focus.w, focus.h) : [0, 0]);
        gl.uniform2f(kick, dx, dy);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        return surface;
    };
    paint.release = () => {
        gl.deleteTexture(texture);
        if (raw) gl.deleteTexture(raw);
    };
    return paint;
}

function warmJue(linked = false) {
    if ((jueGPU && !jueGPU.gl.isContextLost() && linked !== true) || lib.config?.animation === false || !document.body || document.getElementById(FX_LAYER_ID)) return;
    try {
        ensureStyle();
        if (!jueProgram(true)) return;
        const blank = document.createElement("canvas");
        // 只预编译并走一次双纹理着色。空场景不需要将整张 GPU 画面读回到 2D 画布。
        blank.width = 128;
        blank.height = 72;
        const paint = juePainter(blank, {x:0,y:0}, {x:1,y:1}, 1, 118, {x:64,y:36,w:12,h:18}, blank);
        if (!paint) return;
        try {
            paint(-1.7);
            paint(.46);
        } finally { paint.release(); }
        jueGPU.gl.flush();
    } catch (e) { /* 首次使用时可重新尝试，失败则走 Canvas */ }
}
// 武将上场并启用评分时，各端按需预热。首次直接发动仍可由 playJue 自行建程序。
let warmQueued = false;
function prepareJue() {
    if (warmQueued || (jueGPU && !jueGPU.gl.isContextLost()) || lib.config?.animation === false ||
        typeof document === "undefined" || document.hidden) return;
    warmQueued = true;
    const run = () => {
        warmQueued = false;
        if (!document.hidden && window.shuoyeWjRank?.on) warmJue();
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, {timeout: 3500});
    else setTimeout(run, 700);
}

// 与第六版相同的切割平面与碎片运动。每块携带定格时的实际画面。
function juePieces(rand, dx, dy) {
    const planes = [[.092,705,227],[-.61,808,393],[-.135,510,478],[.313,932,361],
        [-1.19,362,280],[-.966,711,356],[.69,674,129],[-.341,921,480],
        [-.049,755,527],[-.728,975,403],[1.34,543,350],[1.7,1150,389]];
    let polys = [[[0,0],[1280,0],[1280,720],[0,720]]];
    for (const [angle, x, y] of planes) {
        const nx = -Math.sin(angle), ny = Math.cos(angle);
        const distance = p => (p[0] - x - dx) * nx + (p[1] - y - dy) * ny;
        polys = polys.flatMap(poly => {
            const halves = [[], []];
            poly.forEach((p, i) => {
                const next = poly[(i + 1) % poly.length];
                const a = distance(p), b = distance(next);
                if (a <= 0) halves[0].push(p);
                if (a >= 0) halves[1].push(p);
                if (a * b < 0) {
                    const cross = p.map((val, j) => val + (next[j] - val) * a / (a - b));
                    halves.forEach(half => half.push(cross));
                }
            });
            return halves.filter(poly => poly.length >= 3);
        });
    }
    return polys.map((poly, i) => {
        const path = new Path2D();
        let x = 0, y = 0;
        for (const point of poly) {
            path.lineTo(...point);
            x += point[0]; y += point[1];
        }
        path.closePath();
        // 每块只采样自身包围盒，向外留出抗锯齿边缘。
        const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
        const left = Math.max(0, Math.floor(Math.min(...xs)) - 3);
        const top = Math.max(0, Math.floor(Math.min(...ys)) - 3);
        const width = Math.min(1280, Math.ceil(Math.max(...xs)) + 3) - left;
        const height = Math.min(720, Math.ceil(Math.max(...ys)) + 3) - top;
        return [path, x / poly.length, y / poly.length, ...rand[i], left, top, width, height];
    });
}

// 把定格图裁成带亮边的碎片，按高度排在同一张图上，保留原绘制顺序。
function jueShardAtlas(pieces, still) {
    const atlas = document.createElement("canvas");
    const scale = still.width / 1280;
    atlas.width = Math.ceil(1536 * scale);
    let x = 0, y = 0, row = 0;
    const slots = new Map();
    for (const piece of [...pieces].sort((a,b) => b[10] - a[10])) {
        const w = Math.ceil(piece[9] * scale), h = Math.ceil(piece[10] * scale);
        if (x + w > atlas.width) { x = 0; y += row + 2; row = 0; }
        slots.set(piece, {x,y,w,h});
        x += w + 2;
        row = Math.max(row, h);
    }
    if (y + row > 4096) return null;
    atlas.height = y + row;
    const g = atlas.getContext("2d");
    if (!g) return null;
    let count = 0;
    function bake() {
        const piece = pieces[count++];
        const [path,,,,,,,left,top,width,height] = piece;
        const slot = slots.get(piece);
        g.save();
        g.translate(slot.x, slot.y);
        g.scale(slot.w / width, slot.h / height);
        g.translate(-left, -top);
        g.clip(path);
        g.drawImage(still, left*scale, top*scale, width*scale, height*scale, left, top, width, height);
        g.strokeStyle = "#ebf6ff";
        g.lineWidth = 2;
        g.stroke(path);
        g.restore();
        slot.ready = true;
        return count < pieces.length;
    }
    return {atlas, slots, bake};
}

function juePan(pivot, shake, zoom, center, width, extent) {
    const requested = pivot * (1 - zoom) + shake;
    const margin = Math.min(10, Math.max(0, (extent - width * zoom) / 2));
    const left = margin - (center - width / 2) * zoom;
    const right = extent - margin - (center + width / 2) * zoom;
    return Math.min(right, Math.max(left, requested));
}

function jueScene(layer, board, origin, caster, lowPerf, canvasOnly = false, base = null, focus = null) {
    let seed = 37;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const rand = Array.from({ length: 400 }, () => [random(), random(), random(), random()]);
    // 切片只在定格后使用，在开场之后的空闲帧计算。
    let pieces, prepareFrame = requestAnimationFrame(() => {
        prepareFrame = requestAnimationFrame(() => {
            prepareFrame = 0;
            if (layer.isConnected) pieces ??= juePieces(rand, origin.x, origin.y);
        });
    });
    const still = document.createElement("canvas");
    still.width = board.width;
    still.height = board.height;
    const frozen = still.getContext("2d");
    // 预览按 1280 × 720 绘制。按真实宽高比校正距离，避免圆环在宽屏上变椭圆。
    const stage = fxStage();
    const aspect = (stage.w / stage.h) * (720 / 1280);
    const far = Math.hypot(Math.max(caster.x, 1280 - caster.x) * aspect, Math.max(caster.y, 720 - caster.y));
    const maxRadius = Math.max(1180, far * 1.1);
    let paint;
    try { if (!canvasOnly) paint = juePainter(board, origin, caster, aspect, maxRadius, focus, base); }
    catch (e) { console.warn("[次元斩·绝] 使用 Canvas 刀光", e); }
    const output = jueSurface(layer, "scene", lowPerf);
    if (!output) return null;
    const {ctx, w, h, canvas} = output;
    ctx.scale(w / 1280, h / 720);
    const clamp = x => Math.min(1, Math.max(0, x));
    const ease = x => 1 - (1 - clamp(x)) ** 3;
    let shards, bakeFrame = 0;
    function prepareShards() {
        try {
            pieces ??= juePieces(rand, origin.x, origin.y);
            shards = jueShardAtlas(pieces, still);
            if (!shards) return;
            function batch() {
                bakeFrame = 0;
                if (!layer.isConnected) return;
                try {
                    for (let i = 0; i < 2; i++) if (!shards.bake()) return;
                    bakeFrame = requestAnimationFrame(batch);
                } catch { shards = null; } // 内存不足沿用原来的逐块裁切
            }
            bakeFrame = requestAnimationFrame(batch);
        } catch { shards = null; }
    }
    let ready = false;
    const tiles = [];
    let patch;
    function releasePaint() {
        paint?.release();
        paint = null;
    }
    function render(ms) {
        const t = ms / 1000, q = Math.min(1, (ms - FX_HIT_AT) / 1000);
        const b = Math.max(0, t - FX_SHATTER_AT / 1000);
        const fall = b * 1400 / FX_FALL_MS;
        const z = clamp((t - FX_BREAK_AT / 1000) / ((FX_SHATTER_AT - FX_BREAK_AT) / 1000));
        if (t < .01) {
            ctx.clearRect(0, 0, 1280, 720);
            return true;
        }
        // 每种偏移只合成一次，之后仅回贴牌区。still 始终保留无偏移的碎屏底图。
        const holding = ready && focus && ms > FX_FREEZE_AT && ms < FX_BREAK_AT;
        const index = holding ? Math.floor((ms - FX_FREEZE_AT) / 50) % JUE_HOLD.length : -1;
        if (tiles[index]) {
            ctx.save();
            ctx.resetTransform();
            ctx.drawImage(tiles[index], patch.x, patch.y);
            ctx.restore();
            return true;
        }
        let src = holding ? paint?.(1, JUE_HOLD[index]) : ready ? still : paint?.(q);
        if (holding && !src) return false;
        if (!src) {
            if (q < 1) return false;
            // WebGL 不可用时也让碎片带上底图和定格刀光。
            frozen.drawImage(board, 0, 0);
            const slash = layer.querySelector(".swj-jue-slash");
            if (slash) frozen.drawImage(slash, 0, 0, still.width, still.height);
            src = still;
        }
        if (!ready && q >= 1) {
            if (src !== still) frozen.drawImage(src, 0, 0);
            ready = true;
            if (ms < FX_BREAK_AT) prepareShards();
            if (!focus || src === still) releasePaint();
            src = still;
        }
        if (ms >= FX_BREAK_AT && tiles.length) tiles.length = 0;
        if (ms >= FX_BREAK_AT && paint) releasePaint();
        ctx.clearRect(0, 0, 1280, 720);
        if (t < .2 && base) ctx.drawImage(base, 0, 0, 1280, 720);
        else base = null;
        ctx.save();
        const alpha = clamp(t * 5) * clamp((1.4 - fall) * 2);
        const shake = 5 * [.04,.244,.495,.816].reduce((sum, x) => sum + (q < x ? 0 : clamp(1 - (q - x) * 12)), 0)
            + z * 10 * clamp(1 - b * 6);
        const zoom = 1 + .035 * ease(q * 15) + .023 * ease((q - .79) * 18) + .052 * clamp(q);
        ctx.globalAlpha = alpha;
        const sx = shake * Math.sin(t * 115), sy = shake * Math.sin(t * 154);
        if (focus && q >= 0) {
            ctx.translate(juePan(764,sx,zoom,focus.x,focus.w,1280), juePan(353,sy,zoom,focus.y,focus.h,720));
            ctx.scale(zoom, zoom);
        } else {
            ctx.translate(764 + sx, 353 + sy);
            ctx.scale(zoom, zoom);
            ctx.translate(-764, -353);
        }
        if (holding && !patch) {
            const m = ctx.getTransform();
            const x = Math.max(0, Math.floor(m.e + m.a * (focus.x - focus.w / 2 - 48)));
            const y = Math.max(0, Math.floor(m.f + m.d * (focus.y - focus.h / 2 - 48)));
            patch = {x, y,
                w:Math.min(canvas.width - x, Math.ceil(m.a * (focus.w + 96)) + 2),
                h:Math.min(canvas.height - y, Math.ceil(m.d * (focus.h + 96)) + 2)};
        }
        if (!b) ctx.drawImage(src, 0, 0, 1280, 720);
        else for (const piece of (pieces ??= juePieces(rand, origin.x, origin.y))) {
            const [path,x,y,u,v,w,,left,top,width,height] = piece;
            ctx.save();
            ctx.translate(x + fall * ((x - 740) * .66 + 430 * (u - .5)),
                y + fall * ((y - 356) * .65 - 530 * v) + fall * fall * 1280);
            ctx.rotate((w - .5) * fall * 3);
            ctx.scale(Math.cos(fall * (u + .1) * 3), 1);
            ctx.translate(-x, -y);
            const slot = shards?.slots.get(piece);
            if (slot?.ready) {
                ctx.drawImage(shards.atlas, slot.x, slot.y, slot.w, slot.h, left, top, width, height);
            } else {
                ctx.clip(path);
                const rx = src.width / 1280, ry = src.height / 720;
                ctx.drawImage(src, left * rx, top * ry, width * rx, height * ry, left, top, width, height);
                ctx.strokeStyle = "#ebf6ff";
                ctx.lineWidth = 2;
                ctx.stroke(path);
            }
            ctx.restore();
        }
        ctx.globalCompositeOperation = "lighter";
        function glow(x, y, rx, ry, opacity, color) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(rx, ry);
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
            grad.addColorStop(0, color);
            grad.addColorStop(1, color + "00");
            ctx.globalAlpha *= clamp(opacity);
            ctx.fillStyle = grad;
            ctx.fillRect(-1, -1, 2, 2);
            ctx.restore();
        }
        if (q < .085) {
            const flash = clamp(1 - Math.abs(q + .008) / .09);
            glow(caster.x, caster.y, 190, 165, .25 + flash * .68, "#4c9cff");
            glow(caster.x, caster.y, 350, 9, flash, "#cbfaff");
            glow(caster.x, caster.y, 40, 40, flash, "#ffffff");
        }
        if (q < 0) {
            const back = ms >= FX_RETURN_AT;
            const x = clamp((ms - FX_RETURN_AT) / (FX_HIT_AT - FX_RETURN_AT));
            const radius = maxRadius * (back ? 1 - x*x*(3 - 2*x) : 1 - (1 - ms / FX_RETURN_AT) ** 1.45);
            ctx.save();
            ctx.translate(caster.x, caster.y);
            ctx.scale(1 / aspect, 1);
            ctx.fillStyle = "#bdeaff";
            for (const [u,v,r,s] of rand) {
                const d = radius + (back ? 1 : -1) * v * 171;
                if (d < 1) continue;
                ctx.save();
                ctx.rotate(2 * Math.PI * u);
                ctx.globalAlpha = clamp(t * 6) * (1 - v) * (.18 + s * .65) * clamp(radius / 75);
                ctx.fillRect(d, 0, (back ? 1 : -1) * (2 + r*r * (back ? 38 : 17)), .5 + s);
                ctx.restore();
            }
            ctx.restore();
            ctx.restore();
            return true;
        }
        for (const [u,v,r,s] of rand) {
            const d = 1 + fall * 2.5, size = 1 + s ** 9 * 13 + z * 9 * r;
            ctx.save();
            ctx.translate(720 + (u * 1280 - 720) * d, 370 + (v * 720 - 370) * d - 20 * q * r + fall * fall * 700);
            ctx.rotate(r * 7 + q * .17 + fall * 3);
            ctx.globalAlpha = alpha * clamp(q * 3) * (.45 + .4 * Math.sin((q + 2) * 2 + s * 68));
            ctx.fillStyle = "#bbd7ff";
            ctx.beginPath();
            ctx.moveTo(0,0); ctx.lineTo(size * .32,size * .26); ctx.lineTo(size,-size * .62);
            ctx.fill();
            ctx.restore();
        }
        // 仅在碎裂前后约三成秒绘制淡蓝闪光，低性能模式进一步缩小覆盖范围。
        const flash = z * clamp(1 - b * 8);
        if (flash > 0) {
            if (lowPerf) glow(741,440,480,280,flash * .17,"#9dbbe0");
            else glow(741,440,650,370,flash * .32,"#accaf0");
        }
        ctx.restore();
        if (holding) {
            const tile = document.createElement("canvas");
            tile.width = patch.w;
            tile.height = patch.h;
            tile.getContext("2d").drawImage(canvas, -patch.x, -patch.y);
            tiles[index] = tile;
            if (JUE_HOLD.every((_, i) => tiles[i])) releasePaint();
        }
        return true;
    }
    canvas.releaseJue = () => {
        if (prepareFrame) cancelAnimationFrame(prepareFrame);
        if (bakeFrame) cancelAnimationFrame(bakeFrame);
        shards = null;
        releasePaint();
    };
    return {render, canvas, accelerated: !!paint};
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
        const boardPromise = jueBoard(vw, vh, lowPerf).catch(() => null);
        const vbox = measure(vnode, vw, vh);
        const vx = vbox.x;
        const vy = vbox.y;
        const vr = Math.max(14, Math.min(vbox.w, vbox.h) / 2);
        // 铺满全场所需的半径：从维吉尔武将牌到最远屏幕角的距离
        const far = Math.max(Math.hypot(vx, vy), Math.hypot(vw - vx, vy), Math.hypot(vx, vh - vy), Math.hypot(vw - vx, vh - vy));
        // 光环已经完全改成 canvas 绘制，画多大都只是多几个像素的描边，
        // 所以手机端不再需要（也不能）把外径收小——必须真的扩到屏幕边缘最远的那个角
        const R = Math.max(160, far * 1.105);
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

        // 气浪与连斩共用同一纹理和时钟。底图未就绪时短暂使用兼容光环。
        const startAt = performance.now();
        // 不把气浪和灰幕拍进牌桌底图。只等最初几帧，计时仍从技能触发时开始。
        veil.style.visibility = "hidden";
        let scene = null, freezeSlash = null, raf = null;
        let hit = false, opening = false;
        function stopAura() {
            layer.querySelector(".swj-jue-aura")?.remove();
            if (window._shuoyeWjJueRafAura) cancelAnimationFrame(window._shuoyeWjJueRafAura);
            window._shuoyeWjJueRafAura = null;
            if (opening) grayWorldOff();
            opening = false;
            veil.style.visibility = "hidden";
        }
        function openAura() {
            if (opening || hit || scene?.accelerated || !layer.isConnected) return;
            opening = true;
            veil.style.visibility = "";
            grayWorldOn();
            try { startAura(layer, vx, vy, R, lowPerf, startAt); } catch (e) {}
        }
        later(openAura, 80);

        // 先准备对局纹理。到点直接开斩，不让读取或编译延后台词和伤害。
        boardPromise.then(async board => {
            if (hit || !layer.isConnected) return;
            if (!board) return openAura();
            // 首轮直接触发时，兼容光环先跑。等待编译不改变 startAt 和出伤定时器。
            if (!jueGPU) {
                try { jueProgram(true); } catch {}
            }
            while (jueGPU?.pending && jueGPU.parallel && !jueGPU.gl.isContextLost() &&
                   !jueGPU.gl.getProgramParameter(jueGPU.program, jueGPU.parallel.COMPLETION_STATUS_KHR)) {
                if (hit || !layer.isConnected) return;
                if (performance.now() - startAt > 1200) {
                    jueGPU.parallel = null;
                    break;
                }
                await new Promise(resolve => requestAnimationFrame(resolve));
            }
            if (hit || !layer.isConnected) return;
            const aim = measure(tnode, vw, vh);
            const origin = {x:(aim.x * 1280 / vw - 820) * .35, y:(aim.y * 720 / vh - 309) * .35};
            const caster = {x:vx * 1280 / vw, y:vy * 720 / vh};
            const full = tplayer?.getBoundingClientRect?.();
            const card = full?.width > 4 && full.height > 4 && full.width < vw * .55 ? measure(tplayer, vw, vh) : aim;
            const focus = tnode ? {x:card.x * 1280 / vw, y:card.y * 720 / vh,
                w:card.w * 1280 / vw, h:card.h * 720 / vh} : null;
            scene = jueScene(layer, board.dark, origin, caster, lowPerf, false, board.base, focus);
            if (!scene?.accelerated) return openAura();
            stopAura();
            animate(performance.now());
        }).catch(e => {
            console.warn("[次元斩·绝] 底图准备失败", e);
            openAura();
        });

        function makeFallbackScene() {
            const empty = document.createElement("canvas");
            empty.width = 1280;
            empty.height = 720;
            scene = jueScene(layer, empty, {x:0,y:0}, {x:vx,y:vy}, lowPerf, true);
        }
        function drawScene(ms) {
            if (!scene || !layer.isConnected) return false;
            try { return scene.render(ms); }
            catch (e) {
                scene.canvas.releaseJue?.();
                scene.canvas.remove();
                scene = null;
                console.warn("[次元斩·绝] 画面合成失败", e);
                return false;
            }
        }
        let nextDraw = 0, fallTime = 0;
        function animate(now) {
            if (!layer.isConnected || !scene) return;
            const ms = now - startAt;
            if (ms >= FX_RESTORE_AT) return;
            const holding = ms >= FX_FREEZE_AT && ms < FX_BREAK_AT;
            // 只合并高刷设备上同一帧内的重复绘制，所有关键点仍由原始时钟驱动。
            const step = holding ? 50 : 1000 / 60;
            if (ms + (holding ? 0 : 1) < nextDraw) {
                raf = window._shuoyeWjJueRaf = requestAnimationFrame(animate);
                return;
            }
            nextDraw = ms - nextDraw > step ? ms + step : nextDraw + step;
            // 出伤逻辑若占用主线程，先显示碎片刚分开的几帧，再追上原时间轴。
            let visual = ms;
            if (ms > FX_SHATTER_AT) {
                const elapsed = ms - FX_SHATTER_AT;
                fallTime = Math.min(elapsed, fallTime + 50 + Math.max(0, fallTime - 180) * .16);
                visual = FX_SHATTER_AT + fallTime;
            }
            if (drawScene(Math.max(0, visual))) {
                raf = window._shuoyeWjJueRaf = requestAnimationFrame(animate);
            }
        }
        later(function () {
            hit = true;
            if (raf) cancelAnimationFrame(raf);
            const aura = layer.querySelector(".swj-jue-aura");
            if (aura) aura.remove();
            if (window._shuoyeWjJueRafAura) cancelAnimationFrame(window._shuoyeWjJueRafAura);
            window._shuoyeWjJueRafAura = null;
            if (scene?.accelerated && drawScene(FX_HIT_AT)) {
                raf = window._shuoyeWjJueRaf = requestAnimationFrame(animate);
                return;
            }
            // 无 WebGL 时仍保持六弯七直及同一出伤时间。
            veil.style.visibility = "";
            grayWorldOn();
            const r = measure(tnode, vw, vh);
            addFlash(layer, vx, vy);
            startHit(layer, tnode, r);
            freezeSlash = startSlash(layer, r, lowPerf, startAt + FX_HIT_AT);
            const bounds = tplayer?.getBoundingClientRect?.();
            const safe = !bounds || Math.min(bounds.left, bounds.top, window.innerWidth - bounds.right, window.innerHeight - bounds.bottom) >= 20;
            if (safe) {
                shakeCard(tplayer);
                shakeScreen(true);
                screenZoomIn(tplayer);
            } else {
                const hitLayer = layer.querySelector(".swj-jue-hit");
                if (hitLayer) {
                    hitLayer.style.animation = "none";
                    // 贴边时仅让头像副本在牌框内震动，外层裁剪保持不变。
                    const face = hitLayer.querySelector(".swj-jue-face");
                    if (face?.animate) {
                        const duration = FX_FREEZE_AT - FX_HIT_AT;
                        const frames = JUE_STRIKE_FRAMES.map((_, i) => {
                            const [x,y] = jueKick(i * JUE_SHAKE_STEP, r.w, r.h);
                            return {offset:i / JUE_STRIKE_FRAMES.length, easing:"steps(1,end)", transform:"translate(" + x + "px," + y + "px)"};
                        });
                        frames.push({offset:1, transform:"translate(0,0)"});
                        face.animate(frames, {duration});
                    }
                }
            }
        }, FX_HIT_AT);

        later(function () {
            clearShake();
            if (freezeSlash) freezeSlash();
            if (raf) {
                cancelAnimationFrame(raf);
                window._shuoyeWjJueRaf = null;
            }
            // 兼容模式也在刀光定格时备好碎片，透明画布暂不覆盖头像。
            if (freezeSlash && !scene) {
                makeFallbackScene();
            }
            if (freezeSlash && scene) {
                scene.canvas.style.visibility = "hidden";
                drawScene(FX_FREEZE_AT);
            }
            if (scene?.accelerated && drawScene(FX_FREEZE_AT) && tnode) {
                nextDraw = FX_FREEZE_AT + 50;
                raf = window._shuoyeWjJueRaf = requestAnimationFrame(animate);
            } else {
                const face = layer.querySelector(".swj-jue-face");
                if (face?.animate) {
                    const frames = [...JUE_HOLD, JUE_HOLD[0]].map(([x,y]) =>
                        ({transform:"translate(" + x + "px," + y + "px)"}));
                    const duration = JUE_HOLD.length * 50;
                    face.animate(frames, {duration, iterations:(FX_BREAK_AT - FX_FREEZE_AT) / duration});
                }
            }
        }, FX_FREEZE_AT);

        later(function () {
            if (raf) cancelAnimationFrame(raf);
            nextDraw = FX_BREAK_AT;
            shakeScreen(false);
            if (!scene) {
                makeFallbackScene();
            }
            if (freezeSlash) screenZoomReset();
            if (scene) scene.canvas.style.visibility = "";
            if (drawScene(FX_BREAK_AT)) {
                layer.querySelector(".swj-jue-slash")?.remove();
                raf = window._shuoyeWjJueRaf = requestAnimationFrame(animate);
            }
        }, FX_BREAK_AT);

        // 出伤的那一瞬——玻璃碎掉、碎片往下掉，世界同时恢复彩色，整屏放大也在这一帧跳回
        later(function () {
            try {
                // 兼容模式下清理额外的头像和刀光层
                const old = document.querySelectorAll(".swj-jue-slash");
                for (let i = 0; i < old.length; i++) old[i].remove();
                const hitEls = layer.querySelectorAll(".swj-jue-hit");
                for (let i = 0; i < hitEls.length; i++) hitEls[i].remove();
            } catch (e) {}
            clearShake();
            // 整屏放大保持到这里：玻璃碎掉的同一帧直接跳回原尺寸（不做过渡）
            screenZoomReset();
            // 碎玻璃开始下落的同一帧就把世界接回彩色：滤镜 + 压暗遮罩一起撤
            // （遮罩属于特效层，不会随滤镜一起消失，之前就是它把画面继续压到 碎片落完，看起来“滤镜晚了好久”）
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

        // 碎片落完，撤掉全部特效
        later(function () {
            scene?.canvas.releaseJue?.();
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
        clearTimeout(window._shuoyeWjJueVoiceTimer);
        window._shuoyeWjJueVoiceTimer = null;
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
        if (lib.config && lib.config.background_speak === false) {
            bgmResume();
            return;
        }
        bgmSilence();
        const a = game.playAudio({ path: FX_VOICE });
        if (!a || typeof a.addEventListener !== "function") {
            bgmResume();
            return;
        }
        window._shuoyeWjJueVoice = a;
        // 旧音频的延迟事件不能解除新一轮静音。语音计时器独立于画面清理。
        const finish = function () {
            if (window._shuoyeWjJueVoice !== a) return;
            clearTimeout(window._shuoyeWjJueVoiceTimer);
            window._shuoyeWjJueVoiceTimer = null;
            window._shuoyeWjJueVoice = null;
            bgmResume();
        };
        a.addEventListener("ended", finish, {once:true});
        a.addEventListener("error", finish, {once:true});
        window._shuoyeWjJueVoiceTimer = setTimeout(finish, 30000);
    } catch (e) {
        stopVoice();
        bgmResume();
    }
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
window.shuoyeWjFx.prepareJue = prepareJue;
window.shuoyeWjFx.voice = playVoice;
window.shuoyeWjFx.clear = function () {
    clearFx();
    stopVoice();
    bgmResume();
};
lib.shuoyeWj.fx = window.shuoyeWjFx;
// 致死时 onover 可能和碎屏在同一帧。让画面和音轨各自收尾，
// 不阻塞胜负判定，也不改写会发给客机的 game.over。
window.shuoyeWjFx.onOver = function () {
    const now = Date.now();
    const falling = now - window._shuoyeWjJueAt >= FX_BREAK_AT
        && document.getElementById(FX_LAYER_ID);
    const playing = window._shuoyeWjJueVoice
        && now - window._shuoyeWjJueVoiceAt >= FX_BREAK_AT;
    if (!falling) clearFx();
    if (!falling && !playing) {
        stopVoice();
        bgmResume();
    }
};
// 热重载时只调用最新入口。手动 clear 仍立即清场。
if (Array.isArray(lib.onover) && !lib._shuoyeWjFxOnOver) {
    lib._shuoyeWjFxOnOver = true;
    lib.onover.push(function () {
        lib.shuoyeWj?.fx?.onOver?.();
    });
}

// 技能侧入口：await lib.shuoyeWj.jueCutscene(player, target)
// 各端本地播放，主机等到碎屏时出伤。
// 每次加载都重新赋值（热重载时 lib.shuoyeWj 已存在，写成 if (!...) 的话新版永远不生效）
if (lib.shuoyeWj && typeof lib.shuoyeWj == "object") {
    lib.shuoyeWj.jueCutscene = async function (player, target) {
        try {
            if (game.online || !player || !target) return false;
            // 录像回放：不演出也不等（回放不重现这段演出）
            if (_status.video) return false;
            const pidV = player.playerid;
            const pidT = target.playerid;
            const animOff = !!(lib.config && lib.config.animation === false);
            // 动画关 + 台词关：什么都不播，别白等 8 秒（结算直接走）
            const voiceOff = !!(lib.config && lib.config.background_speak === false);
            // 房主的本地设置不能替客机决定是否播放。各接收端自行检查设置。
            const hasPeers = !!(_status.connectMode || lib.node?.clients?.length);
            if (animOff && voiceOff && !hasPeers) return false;
            // 下发用的函数只能引用全局（客机沙箱里没有本模块的闭包）
            const runFx = function (p1, p2) {
                try {
                    var api = (lib.shuoyeWj && lib.shuoyeWj.fx) || (typeof window !== "undefined" && window.shuoyeWjFx) || (typeof globalThis !== "undefined" && globalThis.shuoyeWjFx);
                    if (api && typeof api.jue === "function") api.jue(p1, p2);
                } catch (e) {}
            };
            const runVoice = function () {
                try {
                    var api = (lib.shuoyeWj && lib.shuoyeWj.fx) || (typeof window !== "undefined" && window.shuoyeWjFx) || (typeof globalThis !== "undefined" && globalThis.shuoyeWjFx);
                    if (api && typeof api.voice === "function") api.voice();
                } catch (e) {}
            };
            if (hasPeers || !animOff) fxDispatch(runFx, pidV, pidT);
            fxDispatch(runVoice);
            await new Promise(function (resolve) {
                setTimeout(resolve, FX_SHATTER_AT);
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
