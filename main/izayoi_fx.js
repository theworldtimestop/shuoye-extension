import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【十六夜咲夜】时间操控演出：时停（屏幕放缩 + 色散 + 抖动 + 光圈 / 变灰 / 左侧入场）
// 归属：朔夜扩展（character/izayoi.js 只管结算，视觉与节奏全在这里）
// 约定：
//   1. 只做视觉，不参与结算；任何一步失败都静默降级，绝不影响游戏流程；
//   2. 对外入口挂在 window.izayoiFx / lib.izayoiFx 上，game.broadcastAll 的回调
//      只调用 window.izayoiFx.*（不引用任何闭包变量），保证联机各端都能渲染；
//   3. 所有节点自己回收（动画结束 / 保底计时都删），不常驻、不抢别的扩展的样式。
// ============================================================================

const STYLE_ID = "shuoye-izayoi-fx-style";
const ROOT_CLASS = "shj-izayoi-timestop";
const OVERLAY_CLASS = "shj-izayoi-disperse";
const FLASH_CLASS = "shj-izayoi-flash";

const CSS = `
/* 屏幕抖动：只用 margin-left / margin-top（写法参考怒焰三国的 nysgs-wusheng）。
   ！绝对不能用 transform：给元素加 transform 会让它成为 position:fixed 后代的**包含块**，
   而光圈/爆闪/白光/入场这些层挂在 body 上、用 getBoundingClientRect()（视口坐标）定位，
   一旦祖先是变换元素，坐标就会被二次缩放 —— 手机小屏上偏移尤其明显。
   margin 既不建立包含块、也不缩放坐标，各端位置都稳。 */
@keyframes shjIzayoiShake {
	0%{margin-left:0;margin-top:0;}
	5%{margin-left:-11px;margin-top:7px;}
	12%{margin-left:10px;margin-top:-8px;}
	22%{margin-left:-9px;margin-top:-6px;}
	32%{margin-left:8px;margin-top:7px;}
	42%{margin-left:-6px;margin-top:5px;}
	52%{margin-left:5px;margin-top:-4px;}
	62%{margin-left:-4px;margin-top:3px;}
	72%{margin-left:3px;margin-top:-3px;}
	82%{margin-left:-2px;margin-top:2px;}
	92%{margin-left:1px;margin-top:-1px;}
	100%{margin-left:0;margin-top:0;}
}
/* transition:none：全局 div{transition:all .5s} 会把 margin 抖动缓动掉，抖动就没了 */
.${ROOT_CLASS}{animation:shjIzayoiShake .95s cubic-bezier(.22,.9,.2,1) 1 both;transition:none !important;}
/* 全屏色散：照搬一中杀蕾塞那套（静态 backdrop-filter + 青蓝色底 + opacity 驱动关键帧），
   之前的版本把 backdrop-filter 从头到尾放在关键帧里插值，Chromium 不渲染，等于没效果。 */
.${OVERLAY_CLASS}{
	position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;
	z-index:2147481900;
	background:rgba(150,210,255,.12);
	backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);
	opacity:0;
	animation:shjIzayoiDisperse 2s ease-out 1 forwards;
}
@keyframes shjIzayoiDisperse{
	0%{opacity:0;}
	3%{opacity:1;backdrop-filter:blur(10px) hue-rotate(180deg);-webkit-backdrop-filter:blur(30px) hue-rotate(180deg);filter:blur(30px) hue-rotate(180deg);}
	60%{opacity:.6;backdrop-filter:blur(8px) hue-rotate(90deg);-webkit-backdrop-filter:blur(15px) hue-rotate(90deg);filter:blur(15px) hue-rotate(90deg);}
	100%{opacity:0;backdrop-filter:blur(0) hue-rotate(0deg);-webkit-backdrop-filter:blur(0) hue-rotate(0deg);filter:blur(0) hue-rotate(0deg);transform:scale(1);}
}
/* 【时间操控】三选一：竖排满宽按钮（像 mockup 那样一条一条往下排）*/
/* 【时间操控】三选一：飞刀要“出框”就在行左边外面（行 margin-left 40px，刀 left:-40px），
   没有底色方块、只有一把刀；:has() 不支持时只是被裁掉一点，不影响选项本身。 */
.dialog:has(.shj-izayoi-optrow),.dialog:has(.shj-izayoi-optrow) > .content{overflow:visible !important;}
.shj-izayoi-optrow{position:relative;display:block;width:100%;min-width:min(360px, 72vw);margin-left:40px;text-align:left;padding:11px 16px;box-sizing:border-box;line-height:1.45;}
.shj-izayoi-knife{position:absolute;left:-42px;top:50%;width:48px;height:48px;margin-top:-24px;opacity:0;transition:opacity .12s ease-out;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6));}
.shj-izayoi-knife svg{display:block;width:100%;height:100%;}
.shj-izayoi-optrow:hover .shj-izayoi-knife{opacity:.6;}
.shj-izayoi-optrow.selected .shj-izayoi-knife{opacity:1;}
.${FLASH_CLASS}{
	position:fixed;inset:0;pointer-events:none;z-index:2147481901;
	background:rgba(228,244,255,.85);mix-blend-mode:screen;
	animation:shjIzayoiFlash .42s ease-out 1 forwards;
}
@keyframes shjIzayoiFlash{0%{opacity:.9;}100%{opacity:0;}}
/* ---- 光圈 / 变灰 / 入场（均是黑底白色素材，统一用 screen 加色，不出现黑块）---- */
@keyframes shjIzayoiSpin{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}
.shj-izayoi-ring{position:fixed;pointer-events:none;z-index:2147481950;mix-blend-mode:screen;will-change:transform;}
.shj-izayoi-ring.shj-izayoi-spin{animation:shjIzayoiSpin 1s linear 1;}
.shj-izayoi-ring img{display:block;width:100%;height:100%;}
/* 光圈 gif 的内容中心与画布中心不重合，把内容中心挪到旋转中心（=武将牌中心）。
   实测（逐像素扫 gif 首帧，单位=画布百分比）：
     ring2 298×290：bbox 中心 (−2.0%, +3.45%)、亮度重心 (−10%, +2.2%)
            —— 内容偏左，所以 X 要往右补；内容偏下 → Y 往上补 −3.5%
     ring3 328×324：bbox 中心 (+0.3%, −1.08%)，基本居中，只做微调
   还差一点就只改这里：X 加大 = 往右，减小 = 往左；Y 同理（正数 = 往下）。 */
.shj-izayoi-ring.shj-izayoi-ring2 img{transform:translate(3.5%,-3.5%);}
.shj-izayoi-ring.shj-izayoi-ring3 img{transform:translate(-0.4%,1.0%);}
@keyframes shjIzayoiBurst{0%{transform:translate(-50%,-50%) scale(.14);opacity:0;}14%{opacity:1;}100%{transform:translate(-50%,-50%) scale(13);opacity:0;}}
.shj-izayoi-burst{position:fixed;pointer-events:none;z-index:2147481940;mix-blend-mode:screen;animation:shjIzayoiBurst 2s ease-out 1 both;}
.shj-izayoi-burst img{display:block;width:100%;height:100%;}
.shj-izayoi-gray{position:fixed;inset:0;pointer-events:none;z-index:2147481930;backdrop-filter:grayscale(1) brightness(.92);-webkit-backdrop-filter:grayscale(1) brightness(.92);animation:shjIzayoiGrayIn .22s ease-out 1 both;}
@keyframes shjIzayoiGrayIn{from{opacity:0;}to{opacity:1;}}
.shj-izayoi-clock{position:fixed;inset:0;pointer-events:none;z-index:2147481931;mix-blend-mode:screen;opacity:.38;animation:shjIzayoiGrayIn .3s ease-out 1 both;}
.shj-izayoi-clock img{display:block;width:100%;height:100%;object-fit:cover;}
@keyframes shjIzayoiEnter{0%{transform:translate(-100%,-50%);opacity:0;}16%{opacity:1;}62%{transform:translate(-2%,-50%);opacity:1;}100%{transform:translate(18%,-50%);opacity:0;}}
.shj-izayoi-enter{position:fixed;left:0;top:50%;pointer-events:none;z-index:2147481960;mix-blend-mode:screen;animation:shjIzayoiEnter 1.15s cubic-bezier(.2,.9,.2,1) 1 both;}
.shj-izayoi-enter img{display:block;width:100vw;height:auto;}
/* ---- 手机/窄屏：选项行与飞刀等比缩小，避免「72vw + 40px」撑出对话框被裁 ---- */
@media screen and (max-width: 560px){
	.shj-izayoi-optrow{margin-left:30px;min-width:min(360px, calc(72vw - 34px));padding:9px 12px;}
	.shj-izayoi-knife{left:-32px;width:38px;height:38px;margin-top:-19px;}
}
/* ---- 不支持 backdrop-filter 的环境（部分手机 WebView / 省电模式）：
        至少给一层可见底色，否则「透明背景 / 全场变灰」完全看不到 ---- */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))){
	.${OVERLAY_CLASS}{background:rgba(150,210,255,.26) !important;}
	.shj-izayoi-gray{background:rgba(96,104,120,.38) !important;}
}
`;

function ensureStyle() {
	try {
		if (typeof document === "undefined") {
			return;
		}
		if (document.getElementById(STYLE_ID)) {
			return;
		}
		const node = document.createElement("style");
		node.id = STYLE_ID;
		node.innerHTML = CSS;
		(document.head || document.body || document.documentElement).appendChild(node);
	} catch (e) {}
}

// 所有特效层都挂在 document.body 上：
// ① 不受 #arena / #window 上的 transform:scale（棋盘缩放）影响，手机上 getBoundingClientRect 得到的
//    视口坐标与 position:fixed 的坐标系才是同一套；挂在内层会被缩放后的包含块带偏。
function hostRoot() {
	try {
		return document.body || (ui && ui.window) || document.documentElement;
	} catch (e) {
		return null;
	}
}

// body 上挂着 UI 缩放：ui.updatez（ui/index.js:589-601）把 document.body 的宽高设成「视口/zoom」
// 并加 transform:scale(zoom)。于是：
//   · getBoundingClientRect() / window.innerWidth 拿到的都是**视口 px**；
//   · 挂在 body 上的 position:fixed 节点，left/top/宽高用的是**body 的 CSS px**，渲染时再乘 zoom。
// 手机上 documentZoom 常是 0.5~0.75，直接用视口 px 设坐标会被再缩一次，
// 光圈/爆闪就会整体缩到左上（看起来“跑到人物上方”）。换算就是除以它。
function bodyScale() {
	try {
		const z = game && game.documentZoom;
		if (typeof z === "number" && isFinite(z) && z > 0) {
			return z;
		}
	} catch (e) {}
	return 1;
}

// 「背景类」特效（变灰 / 时钟 / 色散）的宿主。
// ！必须铺满**整屏**，绝不能塞进 #arena：布局里 #arena 只有 94%×90%，还带 left:3% /
//   top:calc(5% + 10px) 的偏移（layout/default/layout.css:519），手机布局更窄且另有偏移
//   （phone.css:1-4、phone.css:94-96 的 phonetop、mobile/layout.css:4）——
//   塞进去就只有棋盘那么大、位置还歪，「透明背景」自然铺不满。
// 做法：挂到 document.body，position:fixed + inset:0 + z-index:-1。
//   层级正好落在「body > .background(z-index:-5) 之上、#window 里的 .player(z-index:2) 之下」，
//   backdrop-filter 只吃棋盘背景，武将牌保持清晰；fixed 的包含块是视口，
//   也不受 #arena / #window 上任何 transform 影响。
function appendBackdrop(node) {
	try {
		const host = (typeof document !== "undefined" && document.body) || (ui && ui.window) || null;
		if (!host) {
			return false;
		}
		node.style.position = "fixed";
		node.style.left = "0";
		node.style.top = "0";
		node.style.right = "0";
		node.style.bottom = "0";
		node.style.width = "100%";
		node.style.height = "100%";
		node.style.zIndex = "-1";
		host.appendChild(node);
		return true;
	} catch (e) {}
	return false;
}

function removeAll(selector) {
	try {
		const list = document.querySelectorAll(selector);
		for (let i = 0; i < list.length; i++) {
			try {
				list[i].remove();
			} catch (e) {}
		}
	} catch (e) {}
}

// ---------------------------------------------------------------- 时停演出
// ---- 素材（黑底白色光圈，全部用 screen 加色，黑底自然透明）----
const GIF = {
	ring2: "extension/朔夜/image/izayoi_ring2.gif",
	ring3: "extension/朔夜/image/izayoi_ring3.gif",
	burst: "extension/朔夜/image/izayoi_burst.gif",
	clock: "extension/朔夜/image/izayoi_clock.gif",
	enter: "extension/朔夜/image/izayoi_enter.gif",
};

function assetURL(path) {
	try {
		return (lib && lib.assetURL ? lib.assetURL : "") + path;
	} catch (e) {
		return path;
	}
}

function findNode(pid) {
	try {
		const all = (game.players || []).concat(game.dead || []);
		for (const p of all) {
			if (p && p.playerid == pid) {
				return p.node || null;
			}
		}
	} catch (e) {}
	return null;
}

function rectOf(node) {
	try {
		if (!node || typeof node.getBoundingClientRect !== "function") {
			return null;
		}
		const rect = node.getBoundingClientRect();
		if (rect && rect.width > 0 && rect.height > 0) {
			return rect;
		}
	} catch (e) {}
	return null;
}

// 光圈整体右移的补偿量：按牌面宽度**等比**取（桌面 240px 牌面 ≈ 20px，手机 120px ≈ 10px）。
// ！不能写死 20px：手机上牌面小一半，固定 20px 相当于偏了 17%（桌面才 8%），光圈明显偏右。
const RING_SHIFT_RATE = 0.085;
function ringShiftX(rect) {
	try {
		const w = rect && rect.width > 0 ? rect.width : 240;
		return Math.max(8, Math.min(28, Math.round(w * RING_SHIFT_RATE)));
	} catch (e) {
		return 20;
	}
}

// 武将牌外侧旋转光圈：以头像（= 武将牌牌面）的中心为中心，旋转 1s。
// boost 是「画布尺寸 / 牌面尺寸」的倍数——gif 里光圈只占画布 62%/80%，
// 所以要比“看起来的倍数”再大不少；extraClass 用来挂 gif 内容偏移补偿。
function ringFx(pid, src, boost, extraClass) {
	try {
		const node = findNode(pid);
		const avatar = (node && (node.avatar || node)) || null;
		const rect = rectOf(avatar) || rectOf(node);
		const host = hostRoot();
		if (!host || !rect) {
			return;
		}
		const size = Math.round(Math.max(160, Math.max(rect.width, rect.height) * (boost || 2)));
		const z = bodyScale();
		const wrap = document.createElement("div");
		wrap.className = "shj-izayoi-ring shj-izayoi-spin" + (extraClass ? " " + extraClass : "");
		// 视口坐标 → body 的 CSS 坐标（÷bodyScale）：否则手机上被 body 的 scale 再缩一次，
		// 光圈会缩到人物左上方去，完全不重合。
		wrap.style.left = Math.round((rect.left + rect.width / 2 - size / 2 + ringShiftX(rect)) / z) + "px";
		wrap.style.top = Math.round((rect.top + rect.height / 2 - size / 2) / z) + "px";
		wrap.style.width = Math.round(size / z) + "px";
		wrap.style.height = Math.round(size / z) + "px";
		const img = document.createElement("img");
		img.src = assetURL(src);
		wrap.appendChild(img);
		host.appendChild(wrap);
		setTimeout(function () {
			try {
				wrap.remove();
			} catch (e) {}
		}, 1200);
	} catch (e) {}
}

// 从咲夜身上中心点发出、扩散到屏幕外的光圈
function burstFx(pid, src) {
	try {
		const node = findNode(pid);
		const avatar = (node && (node.avatar || node)) || null;
		const rect = rectOf(avatar);
		const host = hostRoot();
		if (!host) {
			return;
		}
		const width = (typeof window !== "undefined" && window.innerWidth) || 1280;
		const height = (typeof window !== "undefined" && window.innerHeight) || 720;
		const cx = rect ? rect.left + rect.width / 2 : width / 2;
		const cy = rect ? rect.top + rect.height / 2 : height / 2;
		const size = Math.round(Math.max(240, (rect ? Math.max(rect.width, rect.height) : 180) * 1.7));
		const z = bodyScale();
		const wrap = document.createElement("div");
		wrap.className = "shj-izayoi-burst";
		// 同 ringFx：视口坐标 ÷bodyScale 才是 body 内 fixed 节点的坐标
		wrap.style.left = Math.round(cx / z) + "px";
		wrap.style.top = Math.round(cy / z) + "px";
		wrap.style.width = Math.round(size / z) + "px";
		wrap.style.height = Math.round(size / z) + "px";
		const img = document.createElement("img");
		img.src = assetURL(src);
		wrap.appendChild(img);
		host.appendChild(wrap);
		setTimeout(function () {
			try {
				wrap.remove();
			} catch (e) {}
		}, 2200);
	} catch (e) {}
}

// 全场变灰 + 全屏时钟背景（时停期间常驻，由 timeStopEnd 清掉）。
// ！这两层要垫在武将牌下面（appendBackdrop），否则会把武将牌盖住/一起变灰。
function grayFx() {
	try {
		removeAll(".shj-izayoi-gray");
		removeAll(".shj-izayoi-clock");
		if (!hostRoot()) {
			return;
		}
		const gray = document.createElement("div");
		gray.className = "shj-izayoi-gray";
		appendBackdrop(gray);
		const clock = document.createElement("div");
		clock.className = "shj-izayoi-clock";
		const img = document.createElement("img");
		img.src = assetURL(GIF.clock);
		clock.appendChild(img);
		appendBackdrop(clock);
	} catch (e) {}
}

// 每轮首次时停：从屏幕左侧滑入
function enterFx(src) {
	try {
		removeAll(".shj-izayoi-enter");
		const host = hostRoot();
		if (!host) {
			return;
		}
		const wrap = document.createElement("div");
		wrap.className = "shj-izayoi-enter";
		const img = document.createElement("img");
		img.src = assetURL(src);
		wrap.appendChild(img);
		host.appendChild(wrap);
		setTimeout(function () {
			try {
				wrap.remove();
			} catch (e) {}
		}, 1500);
	} catch (e) {}
}

// pid 用来定位「哪张武将牌」；opts: { duration, first }
function timeStop(pid, opts) {
	ensureStyle();
	const options = opts && typeof opts === "object" ? opts : { duration: opts };
	const dur = typeof options.duration === "number" && options.duration > 0 ? options.duration : 1000;
	// 1) 屏幕抖动：margin 版（动画类，无 transform，见 CSS 顶部的说明）。
	// 抖动挂在 #window 上：棋盘 / 手牌 / 对话框一起晃，而 body > .background(z-index:-5)
	// 垫在下面不晃，晃动时边缘露出的是背景图，不会是黑条；
	// 我们自己的 fixed 层也不在 #window 里，所以不会被带着偏移。
	try {
		const root = (function () {
			try {
				if (ui && ui.window) {
					return ui.window;
				}
			} catch (e) {}
			try {
				return document.body || null;
			} catch (e) {}
			return null;
		})();
		if (root) {
			root.classList.remove(ROOT_CLASS);
			void root.offsetWidth;
			root.classList.add(ROOT_CLASS);
			setTimeout(function () {
				try {
					root.classList.remove(ROOT_CLASS);
				} catch (e) {}
			}, dur + 150);
		}
	} catch (e) {}
	// 2) 色散层（模糊 + 色相偏移，旧层先删，避免连发叠一堆）。
	// 也垫到武将牌下面：模糊只作用在棋盘背景，武将牌保持清晰。
	try {
		removeAll("." + OVERLAY_CLASS);
		const node = document.createElement("div");
		node.className = OVERLAY_CLASS;
		appendBackdrop(node);
		setTimeout(function () {
			try {
				node.remove();
			} catch (e) {}
		}, Math.max(2100, dur + 1100));
	} catch (e) {}
	// 3) 时停白光
	try {
		const flash = document.createElement("div");
		flash.className = FLASH_CLASS;
		const host = hostRoot();
		if (host) {
			host.appendChild(flash);
		}
		setTimeout(function () {
			try {
				flash.remove();
			} catch (e) {}
		}, 700);
	} catch (e) {}
	// 4) 全场变灰 + 全屏时钟背景（常驻到 timeStopEnd）——只有选项①才开
	if (options.grey) {
		grayFx();
	}
	// 5) 武将牌外侧旋转光圈 ×2（1s 转一圈，不放大）——可见光圈直径约为牌面的 1.3 / 1.55 倍
	ringFx(pid, GIF.ring2, 2.0, "shj-izayoi-ring2");
	ringFx(pid, GIF.ring3, 1.92, "shj-izayoi-ring3");
	// 6) 从咲夜中心扩散到屏幕外的光圈
	burstFx(pid, GIF.burst);
	// 7) 每轮首次时停：从屏幕左侧滑入
	if (options.first) {
		enterFx(GIF.enter);
	}
}

// 手动收尾：技能结算结束后调用，摘掉所有残留节点与抖动动画类
function timeStopEnd() {
	// 抖动类统一按选择器摘：宿主可能是 #window 也可能是 body（热重载/换节点后不残留）
	try {
		const list = document.querySelectorAll("." + ROOT_CLASS);
		for (let i = 0; i < list.length; i++) {
			try {
				list[i].classList.remove(ROOT_CLASS);
			} catch (e) {}
		}
	} catch (e) {}
	removeAll("." + OVERLAY_CLASS);
	removeAll("." + FLASH_CLASS);
	removeAll(".shj-izayoi-gray");
	removeAll(".shj-izayoi-clock");
	removeAll(".shj-izayoi-ring");
	removeAll(".shj-izayoi-burst");
	removeAll(".shj-izayoi-enter");
}

// ---------------------------------------------------------------- 资源预热
// 「刚进对局那几下卡、后面就顺」= 第一次取用时的下载 + 解码全压在主线程上。
// 空闲时把咲夜会用到的图先 img.decode()（非主线程解码）、主要台词先 preload 一遍，
// 这样第一张飞刀卡面 / 第一次开时停就不会卡。
const WARM_IMAGE_LIST = [
	"extension/朔夜/image/shuoye_feidao_card.jpg",
	"extension/朔夜/image/shuoye_izayoi.jpg",
	"extension/朔夜/image/shuoye_izayoi_ting.jpg",
]
	.concat(Object.keys(GIF).map(function (key) {
		return GIF[key];
	}));
const WARM_AUDIO_LIST = [
	"extension/朔夜/audio/skill/shuoye_shijiancaokong1.mp3",
	"extension/朔夜/audio/skill/shuoye_shijiancaokong2.mp3",
	"extension/朔夜/audio/skill/shuoye_shijiancaokong3.mp3",
	"extension/朔夜/audio/skill/shuoye_izayoi_v_timeend1.mp3",
	"extension/朔夜/audio/skill/shuoye_izayoi_v_option1.mp3",
	"extension/朔夜/audio/skill/shuoye_izayoi_v_damage1.mp3",
	"extension/朔夜/audio/skill/shuoye_izayoi_v_firstdmg1.mp3",
	"extension/朔夜/audio/skill/shuoye_izayoi_v_hurt1.mp3",
	"extension/朔夜/audio/skill/shuoye_feidao1.mp3",
	"extension/朔夜/audio/skill/shuoye_feidao2.mp3",
	"extension/朔夜/audio/skill/shuoye_feidao3.mp3",
	"extension/朔夜/audio/skill/shuoye_feidao4.mp3",
];
let warmStarted = false;
let cardFaceWarmed = false;
function idleRun(fn) {
	try {
		if (typeof requestIdleCallback === "function") {
			requestIdleCallback(fn, { timeout: 2000 });
			return;
		}
	} catch (e) {}
	try {
		setTimeout(fn, 200);
	} catch (e) {}
}
function warmImage(url, next) {
	try {
		let done = false;
		const finish = function () {
			if (done) {
				return;
			}
			done = true;
			try {
				next();
			} catch (e) {}
		};
		const img = new Image();
		try {
			img.decoding = "async";
		} catch (e) {}
		img.onload = finish;
		img.onerror = finish;
		img.src = assetURL(url);
		if (typeof img.decode === "function") {
			try {
				img.decode().then(finish).catch(finish);
			} catch (e) {}
		}
		setTimeout(finish, 4000);
	} catch (e) {
		try {
			next();
		} catch (e2) {}
	}
}
function warmAudio(url, next) {
	try {
		let done = false;
		const finish = function () {
			if (done) {
				return;
			}
			done = true;
			try {
				next();
			} catch (e) {}
		};
		const audio = document.createElement("audio");
		audio.preload = "auto";
		audio.onloadeddata = finish;
		audio.onerror = finish;
		audio.src = assetURL(url);
		try {
			audio.load();
		} catch (e) {}
		setTimeout(finish, 4000);
	} catch (e) {
		try {
			next();
		} catch (e2) {}
	}
}
// 只预热「飞刀卡面」：手牌里出现频率最高的一张图，安装扩展/进对局时尽早 decode 掉，
// 不必等整套预热（那是 5 张 GIF + 两张立绘，量大）。
export function warmupIzayoiCardFace() {
	if (cardFaceWarmed) {
		return;
	}
	cardFaceWarmed = true;
	// 「飞刀卡面」选纯文字时（fullskin 已关）根本不会用到这张图，不必预热
	try {
		if (lib.card && lib.card.shuoye_feidao_card && lib.card.shuoye_feidao_card.fullskin === false) {
			return;
		}
	} catch (e) {}
	warmImage(WARM_IMAGE_LIST[0], function () {});
}

// 整套资源预热（只跑一次，多入口调用无副作用）；每次进对局重新允许跑一遍
export function warmupIzayoiAssets() {
	if (warmStarted) {
		return;
	}
	warmStarted = true;
	// 飞刀卡面选「纯文字」时跳过它的预热（那张图不会被加载）
	const images = WARM_IMAGE_LIST.filter(function (url) {
		try {
			if (url.indexOf("shuoye_feidao_card") >= 0 && lib.card && lib.card.shuoye_feidao_card && lib.card.shuoye_feidao_card.fullskin === false) {
				return false;
			}
		} catch (e) {}
		return true;
	});
	let audioOn = true;
	try {
		audioOn = !(lib.config && lib.config.background_audio === false);
	} catch (e) {}
	const audios = audioOn ? WARM_AUDIO_LIST.slice(0) : [];
	const step = function () {
		try {
			const list = images.length ? images : audios;
			if (!list.length) {
				return;
			}
			const url = list.shift();
			const next = function () {
				idleRun(step);
			};
			if (list === images) {
				warmImage(url, next);
			} else {
				warmAudio(url, next);
			}
		} catch (e) {}
	};
	idleRun(step);
}
// 离开对局时允许下一局再预热一次
try {
	if (Array.isArray(lib.onfree) && !lib._shjIzayoiWarmReset) {
		lib._shjIzayoiWarmReset = true;
		lib.onfree.push(function () {
			warmStarted = false;
			cardFaceWarmed = false;
		});
	}
} catch (e) {}

// ---------------------------------------------------------------- 安装
export function installIzayoiFx() {
	ensureStyle();
	try {
		window.izayoiFx = window.izayoiFx || {};
		window.izayoiFx.timeStop = timeStop;
		window.izayoiFx.timeStopEnd = timeStopEnd;
		window.izayoiFx.ensureStyle = ensureStyle;
		window.izayoiFx.warmup = warmupIzayoiAssets;
		window.izayoiFx.warmupCardFace = warmupIzayoiCardFace;
	} catch (e) {}
	try {
		lib.izayoiFx = lib.izayoiFx || {};
		lib.izayoiFx.timeStop = timeStop;
		lib.izayoiFx.timeStopEnd = timeStopEnd;
		lib.izayoiFx.warmup = warmupIzayoiAssets;
		lib.izayoiFx.warmupCardFace = warmupIzayoiCardFace;
	} catch (e) {}
}
