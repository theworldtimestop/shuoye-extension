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
/* 色散只动画透明度。静态背景由独立图层合成；视频等动态背景保留一层实时滤镜。 */
.${OVERLAY_CLASS}{
	position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;
	z-index:2147481900;
	background:rgba(150,210,255,.12);
	-webkit-backdrop-filter:blur(12px) hue-rotate(150deg);backdrop-filter:blur(12px) hue-rotate(150deg);
	opacity:0;
	animation:shjIzayoiDisperse 2s ease-out 1 forwards;
}
@keyframes shjIzayoiDisperse{
	0%{opacity:0;}
	3%{opacity:1;}
	60%{opacity:.6;}
	100%{opacity:0;}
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
.shj-izayoi-still{backdrop-filter:none;-webkit-backdrop-filter:none;overflow:hidden;will-change:opacity;}
.shj-izayoi-still::before{content:"";position:absolute;inset:0;background:var(--shj-table) center/cover no-repeat;}
.${OVERLAY_CLASS}.shj-izayoi-still::before{inset:-4%;filter:blur(16px) hue-rotate(150deg);opacity:.88;}
.shj-izayoi-gray.shj-izayoi-still::before{filter:grayscale(1) brightness(.92);}
/* 选项①只有一层实时取景。静态桌布按灰幕、色散、时钟的顺序合成。 */
.${OVERLAY_CLASS}.shj-izayoi-muted{-webkit-backdrop-filter:none;backdrop-filter:none;}
.${OVERLAY_CLASS}.shj-izayoi-muted.shj-izayoi-still::before{filter:blur(16px) grayscale(1) brightness(.92);}
.shj-izayoi-gray.shj-izayoi-live{animation:shjIzayoiGrayIn .22s ease-out both,shjIzayoiGrayBlur 2s ease-out;}
@keyframes shjIzayoiGrayBlur{
	from{backdrop-filter:blur(12px) grayscale(1) brightness(.92);}
	to{backdrop-filter:blur(0) grayscale(1) brightness(.92);}
}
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

function behindTable(canvas) {
	const style = getComputedStyle(canvas);
	return Number(style.zIndex) < 0 && style.display !== "none" && style.visibility !== "hidden";
}
// 本体桌布和默认主题都是居中铺满的背景图。沿用浏览器已经加载的图，只给临时层套滤镜。
// 地形、视频、动态桌布和非标准排版不能被静态图盖住，仍从背后取景。
function tableImage() {
	const bg = ui.background;
	if (!bg?.isConnected || bg.childElementCount || document.querySelector("body > .background.upper,body > .background.land,body > video")) return;
	for (const canvas of document.querySelectorAll("body > canvas")) if (behindTable(canvas)) return;
	// 十周年 UI 进场淡入结束后仍保留 animation-name，按实际播放状态判断。
	if (bg.getAnimations?.().some(a => a.playState === "running")) return;
	let css = getComputedStyle(bg);
	if (css.backgroundImage === "none") {
		if (css.backgroundColor !== "rgba(0, 0, 0, 0)" || getComputedStyle(document.body).backgroundImage !== "none") return;
		css = getComputedStyle(document.documentElement);
		if (css.backgroundImage === "none" && css.backgroundColor.startsWith("rgb("))
			return "linear-gradient(" + css.backgroundColor + "," + css.backgroundColor + ")";
	}
	if (css.backgroundSize !== "cover" || css.backgroundPosition !== "50% 50%" ||
		css.filter !== "none" || css.opacity !== "1" ||
		!/^url\("[^"]+"\)$/.test(css.backgroundImage) || /\.gif([?#]|")/i.test(css.backgroundImage)) return;
	return css.backgroundImage;
}
function shadeBackdrop(node, image) {
	if (image) {
		node.style.setProperty("--shj-table", image);
		node.classList.add("shj-izayoi-still");
	}
	appendBackdrop(node);
}

// 时停选牌期间可能换场地。只监听当前桌布及 body 直属层的增删，换景即退回实时取景。
// 临时层一起移除后停止监听；后一次时停的层由它自己管理。
function followTable() {
	const layers = Array.from(document.querySelectorAll(".shj-izayoi-still"));
	if (!layers.length || !ui.background || typeof MutationObserver !== "function") return;
	const bg = ui.background;
	const watcher = new MutationObserver(changes => {
		if (!layers.some(layer => layer.isConnected)) return watcher.disconnect();
		if (changes.every(change => change.target === document.body &&
			![...change.addedNodes, ...change.removedNodes].some(n => n === bg || n.matches?.(".background,video") ||
				(n.tagName === "CANVAS" && n.isConnected && behindTable(n))))) return;
		watcher.disconnect();
		for (const layer of layers) {
			layer.classList.remove("shj-izayoi-still");
			layer.style.removeProperty("--shj-table");
		}
	});
	watcher.observe(bg, { attributes: true, attributeFilter: ["style", "class"], childList: true });
	watcher.observe(document.body, { childList: true });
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
function ringFx(rect, src, boost, extraClass) {
	try {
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
function burstFx(rect, src) {
	try {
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
function grayFx(image) {
	try {
		removeAll(".shj-izayoi-gray");
		removeAll(".shj-izayoi-clock");
		if (!hostRoot()) {
			return;
		}
		const gray = document.createElement("div");
		gray.className = "shj-izayoi-gray";
		if (!image) gray.classList.add("shj-izayoi-live");
		shadeBackdrop(gray, image);
		const veil = document.querySelector("." + OVERLAY_CLASS);
		if (image && veil && veil.parentNode === gray.parentNode) veil.before(gray);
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
	let image;
	try { image = tableImage(); } catch (e) {}
	// 先读取中心，再插入各层。避免每个光圈都等一次整桌布局和滤镜合成。
	const seat = findNode(pid);
	const rect = rectOf(seat?.avatar) || rectOf(seat);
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
			if (root.classList.contains(ROOT_CLASS)) {
				const shake = root.getAnimations?.().find(a => a.animationName === "shjIzayoiShake");
				if (shake) shake.currentTime = 0;
			} else root.classList.add(ROOT_CLASS);
			clearTimeout(root._shuoyeIzayoiShakeTimer);
			root._shuoyeIzayoiShakeTimer = setTimeout(function () {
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
		if (options.grey) node.classList.add("shj-izayoi-muted");
		shadeBackdrop(node, image);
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
		grayFx(image);
	}
	if (image) followTable();
	// 5) 武将牌外侧旋转光圈 ×2（1s 转一圈，不放大）——可见光圈直径约为牌面的 1.3 / 1.55 倍
	ringFx(rect, GIF.ring2, 2.0, "shj-izayoi-ring2");
	ringFx(rect, GIF.ring3, 1.92, "shj-izayoi-ring3");
	// 6) 从咲夜中心扩散到屏幕外的光圈
	burstFx(rect, GIF.burst);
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
				clearTimeout(list[i]._shuoyeIzayoiShakeTimer);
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

// ---------------------------------------------------------------- 飞刀投掷特效
// 飞刀沿切线飞到牌边。命中时刺入、停留再淡出，未命中只淡出。
// 刀身以原点为中心、尖端指向 +x。用分面画出金属反光，避免同时出刀时各 SVG 争用渐变 id。
const KNIFE_SVG = `<svg viewBox="-64 -64 128 128" aria-hidden="true" focusable="false">
 <g class="shj-knife-dial" transform="translate(-13 0)">
  <circle r="29" fill="#0b275b4f" stroke="#89dcff" stroke-width="1.8"/>
  <circle r="25" fill="none" stroke="#ffffed" stroke-width="3.5" stroke-dasharray="1.85 11.24"/>
  <path d="M0 -33 V-19 M0 19 V33 M-33 0 H-21 M21 0 H33 M-13 -12 L0 0 9 -16" fill="none" stroke="#ffdf8e" stroke-width="2.2"/>
 </g>
 <g stroke-linejoin="round" stroke-linecap="round" stroke="#111d3b">
  <path d="M-17 -8 L7 -11 42 -8 62 0 40 8 1 11 -18 7Z" fill="#d8effc" stroke-width="4.8"/>
  <path d="M-13 0 L9 -9 42 -7 59 0Z" fill="#7c98c1" stroke="none"/>
  <path d="M-13 0 H58 L35 5 0 9Z" fill="#ffffff" stroke="none"/>
  <path d="M-12 1 L17 -3 43 0 7 4Z" fill="#274473" stroke="none"/>
  <path d="M-3 1 L15 0 4 2Z" fill="#9dffff" stroke="none"/>
  <path d="M-55 -4 L-46 -7 -13 -5 -13 5 -46 7 -55 4Z" fill="#264076" stroke-width="4"/>
  <path d="M-47 -5 L-41 5 -35 -5 -29 5 -23 -5" stroke="#76d5ee" stroke-width="3" fill="none"/>
  <circle cx="-54" cy="0" r="7" fill="#efd079" stroke-width="3.8"/>
  <circle cx="-54" cy="0" r="3.2" fill="#2d5088" stroke-width="1"/>
  <path d="M-25 0 L-19 -7 -22 -19 -10 -13 -8 -7 -1 0 -8 7 -10 13 -22 19 -19 7Z" fill="#efbc58" stroke-width="3.7"/>
  <path d="M-19 -16 L-11 -11 -14 -3Z M-19 16 L-17 5 -11 11Z" fill="#fff6c3" stroke="none"/>
  <path d="M-14 -8 L-7 0 -14 8 -21 0Z" fill="#54dcff" stroke-width="2.6"/>
  <path d="M27 -21 L29 -10 40 -8 29 -6 27 5 25 -6 14 -8 25 -10Z" stroke="none" fill="#fff"/>
 </g>
</svg>`;
const KNIFE_CLASS = "shj-izayoi-flying-knife";
const KNIFE_TRAIL_CLASS = "shj-izayoi-knife-trail";
const HITFX_CLASS = "shj-izayoi-hit-fx";
const KNIFE_WAIT = 7500, KNIFE_FROZEN_WAIT = 20000;
const KNIFE_PIN = 590, KNIFE_DISSOLVE = 240;
const KNIFE_HIT_MS = KNIFE_PIN + KNIFE_DISSOLVE;
const KNIFE_MISS_MS = 210;
const flyingKnives = new Set(), knifeResults = new Map();
let knifeFrame = 0, knifeIdle = 0, lastKnifeFrame = -Infinity;

function ensureKnifeStyle() {
	if (document.getElementById(STYLE_ID + "-knife")) return;
	const style = document.createElement("style");
	style.id = STYLE_ID + "-knife";
	style.textContent = `
/* 刀体、彗尾和命中闪光都相对视口定位。所有运动由同一条时间线控制。 */
.shj-izayoi-flying-knife,.shj-izayoi-knife-trail,.shj-izayoi-hit-fx{
 position:fixed;left:0;top:0;margin:0;pointer-events:none;transition:none;box-sizing:border-box}
.shj-izayoi-flying-knife{z-index:2147483200;transform-origin:50% 50%;
 filter:drop-shadow(0 1px 1px #051535db) drop-shadow(0 0 3px #8bdbffb0)}
.shj-izayoi-flying-knife .shj-knife-inner,.shj-izayoi-flying-knife svg{
 display:block;width:100%;height:100%;position:static;transform:none;transition:none;overflow:visible}
.shj-izayoi-flying-knife .shj-knife-dial{opacity:0}
.shj-izayoi-flying-knife .shj-knife-wait .shj-knife-dial{opacity:.95}
.shj-izayoi-flying-knife.shj-knife-simple{filter:none}
.shj-izayoi-knife-trail{z-index:2147483190;transform-origin:0 50%;width:100px;
 clip-path:polygon(0 50%,85% 15%,100% 50%,85% 85%);
 background:linear-gradient(90deg,#b4cfff00 0%,#659fff6e 28%,#52ceff 64%,#fff 91%,#beefff 100%)}
/* 表盘和碎光在刀刃下方，落点不会被白光吞掉。 */
.shj-izayoi-hit-fx{z-index:2147483198;transform-origin:50% 50%}
/* 同一张矢量表盘由浏览器复用，命中时只移动一个图层。 */
.shj-izayoi-hit-fx{background:center/contain no-repeat url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%22-72%20-72%20144%20144%22%3E%3Cdefs%3E%3CradialGradient%20id%3D%22halo%22%3E%3Cstop%20stop-color%3D%22%23fffde6%22%2F%3E%3Cstop%20offset%3D%22.24%22%20stop-color%3D%22%23beffff%22%20stop-opacity%3D%22.92%22%2F%3E%3Cstop%20offset%3D%22.46%22%20stop-color%3D%22%2391eaff%22%20stop-opacity%3D%22.44%22%2F%3E%3Cstop%20offset%3D%22.81%22%20stop-color%3D%22%234eb5ff%22%20stop-opacity%3D%22.14%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2362caff%22%20stop-opacity%3D%220%22%2F%3E%3C%2FradialGradient%3E%3ClinearGradient%20id%3D%22edge%22%3E%3Cstop%20stop-color%3D%22%23c7f7ff%22%20stop-opacity%3D%220%22%2F%3E%3Cstop%20offset%3D%22.3%22%20stop-color%3D%22%23d4faff%22%2F%3E%3Cstop%20offset%3D%22.52%22%20stop-color%3D%22%23fffde8%22%2F%3E%3Cstop%20offset%3D%22.72%22%20stop-color%3D%22%23b5ecff%22%2F%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%2354c5ff%22%20stop-opacity%3D%220%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20r%3D%2270%22%20fill%3D%22url(%23halo)%22%2F%3E%3Cg%20fill%3D%22none%22%3E%3Ccircle%20r%3D%2250%22%20stroke%3D%22%234bbaff%22%20stroke-opacity%3D%22.23%22%20stroke-width%3D%225%22%2F%3E%3Ccircle%20r%3D%2250%22%20stroke%3D%22%23affbff%22%20stroke-width%3D%221.35%22%2F%3E%3Ccircle%20r%3D%2244%22%20pathLength%3D%22360%22%20stroke%3D%22%23ffe2a4%22%20stroke-width%3D%228%22%20stroke-dasharray%3D%222.8%2027.2%22%2F%3E%3Ccircle%20r%3D%2234%22%20stroke%3D%22%23b9f4ff%22%20stroke-width%3D%221%22%20stroke-opacity%3D%22.76%22%2F%3E%3Ccircle%20r%3D%2229%22%20stroke%3D%22%238eddff%22%20stroke-width%3D%226%22%20stroke-opacity%3D%22.24%22%2F%3E%3C%2Fg%3E%3Cpath%20d%3D%22M0%20-51%203%20-10%2034%20-38%208%20-6%2049%200%208%204%2032%2030%204%2010%200%2051%20-3%2010%20-37%2038%20-9%204%20-51%200%20-8%20-4%20-30%20-27%20-3%20-10Z%22%20fill%3D%22%23fffbe2%22%2F%3E%3Cpath%20d%3D%22M-84%200%200%20-2%2084%200%200%202Z%22%20transform%3D%22rotate(34)%22%20fill%3D%22url(%23edge)%22%2F%3E%3Cpath%20d%3D%22M-70%200%200%20-2%2070%200%200%202Z%22%20transform%3D%22rotate(-42)%22%20fill%3D%22url(%23edge)%22%2F%3E%3C%2Fsvg%3E%0A")}
`;
	(document.head || document.body).appendChild(style);
}

function knifeSeatOf(pid) {
	const local = typeof pid === "string" && pid.startsWith("@izayoi-seat:");
	for (const group of [game.players, game.dead]) {
		const seat = group?.find(p => p && (local ? "@izayoi-seat:" + p.dataset?.position === pid : p.playerid == pid));
		if (seat) return seat;
	}
	return lib.playerOL?.[pid];
}

function knifeRectOf(pid, seat = knifeSeatOf(pid)) {
	return rectOf(seat?.node?.avatar) || rectOf(seat);
}

function knifePart(t) {
	return Math.min(1, Math.max(0, t));
}

// 轨迹统一用视口像素，最后一次性换算到 body 坐标。
function knifePath(from, end, slot) {
	const tx = end.left + end.width / 2, ty = end.top + end.height / 2;
	let sx = from ? from.left + from.width / 2 : tx;
	let sy = from ? from.top + from.height / 2 : ty;
	if (Math.hypot(tx - sx, ty - sy) < 1) {
		sx = tx - end.width;
		sy = ty - end.height * .42;
	}
	const distance = Math.hypot(tx - sx, ty - sy);
	const side = Math.min(end.width, end.height);
	const heading = Math.atan2(ty - sy, tx - sx);
	// 近身时收拢扇面。越远，越有余地错开各把刀的入射角。
	const room = knifePart((distance / Math.hypot(end.width, end.height) - .68) / .95);
	const size = Math.min(68, Math.max(30, side * .47), distance * (.34 + .21 * room));
	const spread = slot * (.139 + .096 * room);
	const angle = heading + spread;
	const ux = Math.cos(angle), uy = Math.sin(angle);
	// 刃尖在 SVG 的 +62 处。用矩形牌边与射线的交点算悬停位。
	const rim = Math.min(end.width / Math.abs(ux), end.height / Math.abs(uy)) / 2;
	const tip = size * 62 / 128;
	const wait = Math.min(distance * Math.min(.81, Math.exp(-Math.abs(spread) / 1.12)),
		rim * .95 + tip + Math.abs(slot) * size * .045);
	const strike = Math.min(wait * .78, rim * (.24 + .037 * Math.abs(slot)) + tip);
	const ex = tx - ux * wait, ey = ty - uy * wait;
	const span = Math.hypot(ex - sx, ey - sy), turn = Math.log(distance / wait);
	const bend = slot ? 0 : (tx < sx ? -1 : 1) * Math.min(.05, turn * .028);
	return {tx, ty, distance, wait, heading, spread, turn, bend, ex, ey, span, size, side, angle, ux, uy, tip, reach: wait - strike};
}

function knifePose(path, flight, thrust) {
	const {tx, ty, distance, wait, heading, spread, turn, bend, ex, ey, angle, ux, uy, reach} = path;
	if (flight >= 1) return {x: ex + ux * reach * thrust, y: ey + uy * reach * thrust, angle, scale: 1};
	// 半径只减不增。以对数半径安排转向，始终沿轨迹切线飞，临近悬停点时平顺对准牌心。
	const u = 1 - (1 - flight) ** 1.72;
	const r = distance + (wait - distance) * u;
	const q = Math.log(distance / r) / turn, v = 1 - q;
	const a = heading + spread * q * (1 + q * v) + bend * q * v * v * 6.75;
	const da = spread * v * (1 + 3 * q) + bend * v * (1 - 3 * q) * 6.75;
	return {x: tx - r * Math.cos(a), y: ty - r * Math.sin(a), angle: a - Math.atan2(da, turn), scale: .76 + .24 * u};
}

function knifeLayer(className) {
	const el = document.createElement("div");
	el.className = className;
	el.setAttribute("aria-hidden", "true");
	hostRoot().appendChild(el);
	return el;
}

let knifeTemplate;
function makeKnife(fromPid, targetPid, key, slot, from, end, light) {
	ensureKnifeStyle();
	const path = knifePath(from, end, slot);
	const node = knifeLayer(KNIFE_CLASS + (light ? " shj-knife-simple" : ""));
	if (!knifeTemplate) {
		knifeTemplate = document.createElement("div");
		knifeTemplate.className = "shj-knife-inner";
		knifeTemplate.innerHTML = KNIFE_SVG;
	}
	const inner = knifeTemplate.cloneNode(true);
	node.appendChild(inner);
	const flightMs = Math.round(Math.max(210, Math.min(345, 175 + path.span * .32)));
	return {fromPid, targetPid, key, slot, node, inner, path, from, end, light, flightMs,
		born: performance.now(), at: Infinity, outcome: "", trail: null, flash: null, timer: 0};
}

function removeKnifeLayer(item, key) {
	if (item[key]) {
		item[key].remove();
		item[key] = null;
	}
}

// 同一套几何和时序用于实战与拖动回放。命中、闪避和延迟兜底不争用 CSS 动画。
function paintKnife(item, now, end, z) {
	const old = item.end;
	if (old.left !== end.left || old.top !== end.top || old.width !== end.width || old.height !== end.height) {
		item.end = end;
		item.path = knifePath(item.from, end, item.slot);
	}
	const {node, inner, path, light} = item;
	// 首个 RAF 的帧时间可能早于本帧内收到的伤害，已经落定的刀不能退回飞行中。
	const hit = item.outcome === "hit";
	const elapsed = hit ? Math.max(0, now - item.at) : now - item.at;
	const flight = hit ? 1 : knifePart((now - item.born) / item.flightMs);
	const miss = item.outcome === "miss" && elapsed >= 0;
	const fade = hit ? knifePart((elapsed - KNIFE_PIN) / KNIFE_DISSOLVE) :
		miss ? knifePart(elapsed / KNIFE_MISS_MS) : 0;
	if (fade >= 1) {
		node.style.visibility = "hidden";
		removeKnifeLayer(item, "trail");
		removeKnifeLayer(item, "flash");
		return false;
	}
	node.style.visibility = "";
	// 扣血当帧刀尖已经刺入，只把轻微回弹、停留和淡出留给后续帧。
	const recoil = knifePart(elapsed / 85);
	const thrust = hit ? 1 + .042 * Math.sin(Math.PI * recoil) : 0;
	const pose = knifePose(path, flight, thrust);
	const size = path.size / z, x = pose.x / z, y = pose.y / z;
	const phase = hit ? "hit" : miss ? "fade" : flight === 1 ? "wait" : "fly";
	if (phase !== item.phase) {
		item.phase = phase;
		node.dataset.phase = phase;
		inner.className = "shj-knife-inner shj-knife-" + phase;
	}
	if (item.size !== size) {
		item.size = size;
		node.style.width = node.style.height = size + "px";
	}
	node.style.transform = "translate3d(" + (x - size / 2) + "px," + (y - size / 2) + "px,0) rotate(" + pose.angle + "rad) scale(" + pose.scale + ")";
	inner.style.opacity = String(1 - fade * fade * (3 - 2 * fade));

	// 短光尾跟随刀柄和当前切线。多刀错开的角度与光尾一致。
	const streak = hit ? path.reach * .87 * (1 - recoil) :
		flight < 1 && !miss ? Math.min(path.size * 2.6, path.span * .51) * Math.sin(Math.PI * flight) : 0;
	if (!light && streak > 2) {
		const trail = item.trail || (item.trail = knifeLayer(KNIFE_TRAIL_CLASS));
		const h = Math.max(3, path.size * .125) / z, length = streak / z;
		const d = length + size * pose.scale * .32;
		trail.style.height = h + "px";
		trail.style.transform = "translate3d(" + (x - Math.cos(pose.angle) * d) + "px," +
			(y - Math.sin(pose.angle) * d - h / 2) + "px,0) rotate(" + pose.angle + "rad) scaleX(" + length / 100 + ")";
	} else removeKnifeLayer(item, "trail");

	const pulse = (elapsed + 65) / 324;
	if (hit && pulse >= 0 && pulse < 1) {
		if (!item.flash) item.flash = knifeLayer(HITFX_CLASS);
		const flash = item.flash, r = Math.min(144, path.side * .89) / z;
		const px = (path.ex + path.ux * (path.reach + path.tip)) / z;
		const py = (path.ey + path.uy * (path.reach + path.tip)) / z;
		flash.style.width = flash.style.height = r + "px";
		flash.style.transform = "translate3d(" + (px - r / 2) + "px," + (py - r / 2) + "px,0) rotate(" +
			(path.angle + pulse * .19) + "rad) scale(" + (1.18 - .89 * (1 - pulse) ** 3) + ")";
		flash.style.opacity = String(Math.min(1, pulse * 5, (1 - pulse) * 1.55));
	} else removeKnifeLayer(item, "flash");
	return true;
}

function knifeEnabled() {
	return typeof document !== "undefined" && !document.hidden && !_status.over && lib.config?.animation !== false &&
		!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}

function disposeKnife(item) {
	clearTimeout(item.timer);
	removeKnifeLayer(item, "trail");
	removeKnifeLayer(item, "flash");
	item.node.remove();
	if (flyingKnives.delete(item) && !flyingKnives.size) {
		cancelAnimationFrame(knifeFrame);
		clearTimeout(knifeIdle);
		knifeFrame = knifeIdle = 0;
		lastKnifeFrame = -Infinity;
		window.removeEventListener("pagehide", resetKnives);
		document.removeEventListener("visibilitychange", checkKnifeVisibility);
	}
}

function resetKnives() {
	for (const item of flyingKnives) disposeKnife(item);
	knifeResults.clear();
}
function checkKnifeVisibility() {
	if (document.hidden) resetKnives();
}

function wakeKnives() {
	clearTimeout(knifeIdle);
	knifeIdle = 0;
	if (!knifeFrame && flyingKnives.size) knifeFrame = requestAnimationFrame(stepKnives);
}

// 只用一个帧循环，先读完本帧目标位置再写样式。时停静止时每 160ms 检查一次移动和离场。
function stepKnives(now) {
	knifeFrame = 0;
	if (!knifeEnabled()) return resetKnives();
	if (now - lastKnifeFrame < (lib.config?.low_performance || flyingKnives.size > 12 ? 31 : 15)) return wakeKnives();
	lastKnifeFrame = now;
	const rects = new Map(), z = bodyScale();
	for (const item of flyingKnives) {
		if (!rects.has(item.seat)) rects.set(item.seat, knifeRectOf(item.targetPid, item.seat));
	}
	let idle = 160;
	for (const item of flyingKnives) {
		const end = rects.get(item.seat);
		if (!end || !item.node.isConnected) {
			disposeKnife(item);
			continue;
		}
		try {
			if (item.phase === "wait" && now < item.at && item.zoom === z && end.left === item.end.left &&
				end.top === item.end.top && end.width === item.end.width && end.height === item.end.height) {
				idle = Math.min(idle, item.at - now);
				continue;
			}
			item.zoom = z;
			if (!paintKnife(item, Math.max(now, item.born), end, z)) disposeKnife(item);
			else if (item.phase !== "wait") idle = 0;
			else idle = Math.min(idle, item.at - now);
		} catch (error) {
			disposeKnife(item);
			console.warn("[朔夜] 飞刀绘制中断", error);
		}
	}
	if (!flyingKnives.size) return;
	if (idle > 18) knifeIdle = setTimeout(wakeKnives, idle);
	else wakeKnives();
}

function scheduleKnife(item, outcome, at) {
	item.outcome = outcome;
	item.at = at;
	clearTimeout(item.timer);
	// 定时器只兜底，正常逐帧淡出后直接回收，即使网页停止刷新也不留残影。
	const due = at + (outcome === "hit" ? KNIFE_HIT_MS : KNIFE_MISS_MS) + 200;
	item.timer = setTimeout(() => disposeKnife(item), Math.max(0, due - performance.now()));
	wakeKnives();
}

function launchKnife(fromPid, targetPid, key, frozen) {
	if (!knifeEnabled() || targetPid == null || !hostRoot()) return;
	const seat = knifeSeatOf(targetPid);
	const end = knifeRectOf(targetPid, seat);
	if (!end) return;
	const from = fromPid == null ? null : knifeRectOf(fromPid);
	const siblings = [...flyingKnives].filter(k => k.targetPid === targetPid);
	const light = !!lib.config?.low_performance;
	const cap = light ? 5 : 9;
	// 极端连发优先复用已淡出或最早落定的位置。保留各刀序号，不随其他刀退出而换位。
	if (siblings.length >= cap || flyingKnives.size >= (light ? 24 : 42)) {
		const list = siblings.length >= cap ? siblings : [...flyingKnives];
		const stale = list.find(k => k.phase === "fade") || list.find(k => k.phase === "hit") || list[0];
		disposeKnife(stale);
	}
	const slot = [0, 1, -1, 2, -2, 3, -3, 4, -4].find(n =>
		!siblings.some(k => flyingKnives.has(k) && k.slot === n)) ?? 0;
	const item = makeKnife(fromPid, targetPid, key, slot, from, end, light || siblings.length >= 5 || flyingKnives.size >= 10);
	item.seat = seat;
	if (!flyingKnives.size) {
		window.addEventListener("pagehide", resetKnives);
		document.addEventListener("visibilitychange", checkKnifeVisibility);
	}
	flyingKnives.add(item);
	item.node.style.visibility = "hidden";
	scheduleKnife(item, "miss", performance.now() + (frozen ? KNIFE_FROZEN_WAIT : KNIFE_WAIT));
	return item;
}

function pendingKnife(targetPid, key, recoverMiss = false) {
	for (const item of flyingKnives) {
		if (item.targetPid !== targetPid || (key && item.key !== key)) continue;
		if (!item.settled || (recoverMiss && key && item.outcome === "miss")) return item;
	}
}

// 双路送达时，晚到的投掷不能再生成一把悬刀。只记录短期序号，不保留牌或节点。
function knifeResult(targetPid, key, hit) {
	const id = JSON.stringify([targetPid, key]), now = performance.now();
	const old = knifeResults.get(id);
	const valid = old && now < old.until;
	if (hit == null) return valid ? old : null;
	if (!hit && valid) return;
	if (knifeResults.size >= 64) knifeResults.delete(knifeResults.keys().next().value);
	knifeResults.set(id, {hit, until: now + (key.startsWith("izayoi:") ? 4000 : 1600)});
}

// 正常用牌与时停声明共用一条发射路径。相同目标、不同用牌有各自的序号。
export function throwKnife(fromPid, targetPid, token, frozen = false) {
	if (fromPid == null || targetPid == null || String(fromPid) === String(targetPid)) return;
	const key = String(token ?? "");
	if (key && pendingKnife(targetPid, key)) return;
	if (key.startsWith("izayoi:") && knifeResult(targetPid, key)) return;
	launchKnife(fromPid, targetPid, key, frozen);
}

export function hitKnife(targetPid, token, fromPid) {
	if (!knifeEnabled() || targetPid == null) return;
	const now = performance.now(), key = String(token ?? "");
	// 过期、晚加入或目标被追加时，从原来向补一次刺入。重复的伤害通知不再补刀。
	let item = pendingKnife(targetPid, key, true);
	if (!item) {
		if (knifeResult(targetPid, key)?.hit) return;
		item = launchKnife(fromPid, targetPid, key, false);
	}
	if (!item) return;
	knifeResult(targetPid, key, true);
	item.settled = true;
	// 与伤害同步提交刀尖和闪光。即使飞行尚未结束或帧率很低，也不用等下一帧。
	scheduleKnife(item, "hit", now);
	try {
		const end = knifeRectOf(targetPid, item.seat);
		if (!end || !item.node.isConnected) return disposeKnife(item);
		paintKnife(item, now, end, bodyScale());
	} catch (error) {
		disposeKnife(item);
		console.warn("[朔夜] 飞刀命中绘制中断", error);
	}
}

function missKnife(item) {
	if (!item || item.settled) return;
	if (item.key.startsWith("izayoi:")) knifeResult(item.targetPid, item.key, false);
	item.settled = true;
	scheduleKnife(item, "miss", Math.max(performance.now(), item.born + item.flightMs * .68));
}

export function fadeKnife(targetPid, token) {
	const key = String(token ?? ""), item = pendingKnife(targetPid, key);
	if (item) missKnife(item);
	else if (key.startsWith("izayoi:")) knifeResult(targetPid, key, false);
}

export function clearKnives(tokens) {
	for (const item of flyingKnives) {
		if (!Array.isArray(tokens) || tokens.includes(item.key)) missKnife(item);
	}
}
if (Array.isArray(lib.onover)) lib.onover.push(resetKnives);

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
		window.izayoiFx.throwKnife = throwKnife;
		window.izayoiFx.hitKnife = hitKnife;
		window.izayoiFx.fadeKnife = fadeKnife;
		window.izayoiFx.clearKnives = clearKnives;
	} catch (e) {}
	try {
		lib.izayoiFx = lib.izayoiFx || {};
		lib.izayoiFx.timeStop = timeStop;
		lib.izayoiFx.timeStopEnd = timeStopEnd;
		lib.izayoiFx.warmup = warmupIzayoiAssets;
		lib.izayoiFx.warmupCardFace = warmupIzayoiCardFace;
		lib.izayoiFx.throwKnife = throwKnife;
		lib.izayoiFx.hitKnife = hitKnife;
		lib.izayoiFx.fadeKnife = fadeKnife;
		lib.izayoiFx.clearKnives = clearKnives;
	} catch (e) {}
}
