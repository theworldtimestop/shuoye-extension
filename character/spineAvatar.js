import { lib, game, ui, get } from "noname";

/**
 * 朔夜 · 骨骼头像（spine 3.6）
 *
 * 为什么单独带运行时：
 *   十周年UI / 皮肤切换 / 鸽府包 自带的 spine 都是 3.7 及以上血统，
 *   3.7 起皮肤段多写了 bones / constraints 两段，读 3.6 导出的「多皮肤」骨骼会错位，
 *   表现就是「只有背景没人物」或 path.replace / DataView 报错。
 *   这里用包内自带的真 3.6 运行时，并把它关在独立作用域里，绝不覆盖 window.spine。
 *
 * 素材约定：
 *   assets/spine/spine36.js                       —— 运行时
 *   assets/spine/<角色目录>/<骨骼名>.skel|.atlas|多页 png
 *
 * 失败策略：任何一步出错只打印一次警告，头像回落成静态立绘，不影响正常游戏。
 */

// 素材直接放在扩展根目录（不埋在 assets/ 里，打包发给别人时更好拿）
const SPINE_ROOT = "extension/朔夜/spine";
// 运行时完全自带：assets/spine/spine36.js（真 3.6 血统，读多皮肤骨骼不会错位）
const RUNTIME_CANDIDATES = [SPINE_ROOT + "/spine36.js"];

/** 每个武将的骨骼参数 */
const BONES = {
	shuoye_sunhanhua: {
		dir: SPINE_ROOT + "/sunhanhua",
		name: "XingXiang",
		idle: "DaiJi",
		attack: "GongJi",
		entrance: "ChuChang",
		skin: "skin_1",
		// 鸽府同款取景：box = 骨架坐标里「人物本体」的矩形
		// 实测：整体 bounds 被远端一根细光柱（x≈-2130, y=1100…1570）拉大，所以用本体包围盒框
		// 本体实测 x:-661…877，y:-536…494
		box: { x0: -661, x1: 877, y0: -536, y1: 494 },
		avScale: 3.15, // >1 更大、<1 更小（已按游戏内实测定稿）
		offsetX: 0.32, // 正数向右、负数向左（占头像框宽度的比例）
		offsetY: 0.09, // 正数向下、负数向上（占头像框高度的比例）
		// 出框特写用（鸽府 focus 语义：x=水平中心，top=上沿，span=覆盖的骨架高度）
		focus: { x: 108, top: 494, span: 1050 },
		// 背景层：同目录的 BeiJing.skel/.atlas/.png（3.6，动作 BeiJing/ChuChang/TeShu），画在人物下面
		bg: { name: "BeiJing", clip: "BeiJing", avScale: 1.15, offsetX: 0, offsetY: -0.02 },
		// 出框攻击专用取景（屏幕居中，不画背景）
		atk: { avScale: 0.75, offsetX: 0, offsetY: 0 },
	},
};

const BONE_DEFAULTS = {};
for (const id in BONES) {
	BONE_DEFAULTS[id] = {
		avScale: BONES[id].avScale,
		offsetX: BONES[id].offsetX,
		offsetY: BONES[id].offsetY,
		bg: BONES[id].bg
			? {
					avScale: BONES[id].bg.avScale,
					offsetX: BONES[id].bg.offsetX,
					offsetY: BONES[id].bg.offsetY,
			  }
			: null,
		atk: BONES[id].atk
			? {
					avScale: BONES[id].atk.avScale,
					offsetX: BONES[id].atk.offsetX,
					offsetY: BONES[id].atk.offsetY,
			  }
			: null,
	};
}

const CLS_BOX = "shuoye-bone-box";
const CLS_FULL = "shuoye-bone-full";

let installed = false;
let runtimePromise = null;
let warned = false;

function warnOnce(msg, err) {
	if (warned) return;
	warned = true;
	console.warn("[朔夜·骨骼] " + msg, err || "");
}

/* ---------------- 运行时 ---------------- */

function loadRuntime() {
	if (runtimePromise) return runtimePromise;
	runtimePromise = loadRuntimeFrom(0);
	return runtimePromise;
}

function loadRuntimeFrom(index) {
	if (index >= RUNTIME_CANDIDATES.length) {
		return Promise.reject(new Error("找不到 spine 3.6 运行时"));
	}
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("GET", lib.assetURL + RUNTIME_CANDIDATES[index], true);
		xhr.onload = () => {
			try {
				if (xhr.status !== 200 && xhr.status !== 0) throw new Error("HTTP " + xhr.status);
				const code = xhr.responseText;
				// SkinEntry 只在 spine3.6 的 Skin.getAttachments 里用，库里没有定义，这里补一个。
				class SkinEntry {
					constructor(slotIndex, name, attachment) {
						this.slotIndex = slotIndex;
						this.name = name;
						this.attachment = attachment;
					}
				}
				const factory = new Function(
					"window",
					"document",
					"self",
					"SkinEntry",
					code + "\n;return typeof spine === \"undefined\" ? null : spine;"
				);
				const sp = factory(window, document, window, SkinEntry);
				if (!sp || !sp.SkeletonBinary) throw new Error("运行时未导出 spine");
				resolve(sp);
			} catch (e) {
				resolve(loadRuntimeFrom(index + 1));
			}
		};
		xhr.onerror = () => resolve(loadRuntimeFrom(index + 1));
		xhr.send();
	});
}

/* ---------------- 素材 ---------------- */

function fetchText(url) {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("GET", url, true);
		xhr.onload = () => (xhr.status === 200 || xhr.status === 0 ? resolve(xhr.responseText) : reject(new Error("HTTP " + xhr.status)));
		xhr.onerror = () => reject(new Error("读取失败 " + url));
		xhr.send();
	});
}

function fetchBinary(url) {
	return new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open("GET", url, true);
		xhr.responseType = "arraybuffer";
		xhr.onload = () => {
			if (xhr.status !== 200 && xhr.status !== 0) return reject(new Error("HTTP " + xhr.status));
			resolve(new Uint8Array(xhr.response));
		};
		xhr.onerror = () => reject(new Error("读取失败 " + url));
		xhr.send();
	});
}

function loadImage(url) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => reject(new Error("图片加载失败 " + url));
		img.src = url;
	});
}

/** 从 atlas 文本里取出贴图页文件名（页名是顶格行且带图片后缀） */
function atlasPages(text) {
	const out = [];
	for (const raw of String(text).split(/\r?\n/)) {
		if (!raw || raw !== raw.trim()) continue; // 只认顶格行
		const line = raw.trim();
		if (/\.(png|jpe?g|webp)$/i.test(line) && out.indexOf(line) < 0) out.push(line);
	}
	return out;
}

/* ---------------- 渲染实例 ---------------- */

class BoneInstance {
	constructor(sp, cfg, atlas, skeletonData, gl, canvas, bg) {
		this.sp = sp;
		this.cfg = cfg;
		this.gl = gl;
		this.canvas = canvas;
		this.bg = null;
		this.shader = new sp.webgl.Shader.newTwoColoredTextured(gl);
		this.batcher = new sp.webgl.PolygonBatcher(gl);
		this.renderer = new sp.webgl.SkeletonRenderer(gl);
		this.renderer.premultipliedAlpha = false;
		this.mvp = new sp.webgl.Matrix4();
		this.atlas = atlas;
		this.skeleton = new sp.Skeleton(skeletonData);
		try {
			if (cfg.skin) this.skeleton.setSkinByName(cfg.skin);
		} catch (e) {}
		this.skeleton.setToSetupPose();
		this.skeleton.updateWorldTransform();
		this.state = new sp.AnimationState(new sp.AnimationStateData(skeletonData));
		this.state.addListener({
			complete: () => {
				if (this.onceDone) {
					const f = this.onceDone;
					this.onceDone = null;
					f();
				}
			},
		});
		this.raf = 0;
		this.lastTime = 0;
		this.disposed = false;
		this.fit = cfg.box || cfg.focus ? null : this._calcFit();
		if (bg && bg.data) {
			const bsk = new sp.Skeleton(bg.data);
			bsk.setToSetupPose();
			bsk.updateWorldTransform();
			const off = new sp.Vector2(),
				size = new sp.Vector2();
			let fit = null;
			try {
				bsk.getBounds(off, size, []);
				if (size.x > 1 && size.y > 1) fit = { ox: off.x, oy: off.y, w: size.x, h: size.y };
			} catch (e) {}
			this.bg = {
				skeleton: bsk,
				state: new sp.AnimationState(new sp.AnimationStateData(bg.data)),
				fit: fit,
			};
			try {
				this.bg.state.setAnimation(0, (cfg.bg && cfg.bg.clip) || "BeiJing", true);
			} catch (e) {}
		}
	}

	_calcFit() {
		const sp = this.sp;
		const sk = this.skeleton;
		try {
			const offset = new sp.Vector2();
			const size = new sp.Vector2();
			sk.getBounds(offset, size, []);
			if (size.x > 1 && size.y > 1) return { ox: offset.x, oy: offset.y, w: size.x, h: size.y };
		} catch (e) {}
		return null;
	}

	play(clip, loop, onDone) {
		const names = (this.skeleton.data.animations || []).map(a => a.name);
		const name = names.indexOf(clip) >= 0 ? clip : names[0];
		if (!name) return;
		this.onceDone = onDone || null;
		this.state.setAnimation(0, name, !!loop);
		this.state.update(0);
		this.state.apply(this.skeleton);
		this.start();
	}

	start() {
		if (this.raf || this.disposed) return;
		this.lastTime = 0;
		const tick = now => {
			if (this.disposed) return;
			this.raf = requestAnimationFrame(tick);
			try {
				this.frame(now);
			} catch (e) {
				this.stop();
				if (this.onError) this.onError(e);
			}
		};
		this.raf = requestAnimationFrame(tick);
	}

	stop() {
		if (this.raf) cancelAnimationFrame(this.raf);
		this.raf = 0;
	}

	frame(now) {
		const sp = this.sp;
		const gl = this.gl;
		const canvas = this.canvas;
		const dpr = Math.max(window.devicePixelRatio || 1, 1);
		let rectW = 0,
			rectH = 0;
		try {
			const r = canvas.getBoundingClientRect();
			rectW = r.width;
			rectH = r.height;
		} catch (e) {}
		const cw = Math.max(Math.round(rectW || canvas.clientWidth || 0), 8);
		const ch = Math.max(Math.round(rectH || canvas.clientHeight || 0), 8);
		if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
			canvas.width = cw * dpr;
			canvas.height = ch * dpr;
		}
		let dt = this.lastTime ? (now - this.lastTime) / 1000 : 0;
		this.lastTime = now;
		if (dt > 0.1) dt = 0.1;

		gl.viewport(0, 0, canvas.width, canvas.height);
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);

		this.state.update(dt);
		this.state.apply(this.skeleton);
		this.skeleton.opacity = 1;
		this.skeleton.updateWorldTransform();

		const W = canvas.width;
		const H = canvas.height;
		const cfg = this.cfg;
		const box = cfg.box;
		let scale, camX, camY;
		if (box) {
			const bw = Math.max(box.x1 - box.x0, 1);
			const bh = Math.max(box.y1 - box.y0, 1);
			scale = (cfg.fitMode === "width" ? W / bw : Math.min(W / bw, H / bh)) * (cfg.avScale || 1);
			camX = W / 2 - scale * ((box.x0 + box.x1) / 2) + (cfg.offsetX || 0) * W;
			camY = H / 2 - scale * ((box.y0 + box.y1) / 2) - (cfg.offsetY || 0) * H;
		} else {
			const focus = cfg.focus || { x: 0, top: 1000, span: 2000 };
			const span = Math.max(focus.span || 1000, 1);
			scale = (H / span) * (cfg.avScale || 1);
			camX = W / 2 - scale * (focus.x || 0) + (cfg.offsetX || 0) * W;
			camY = H - scale * (focus.top || 0) - (cfg.offsetY || 0) * H;
		}
		this.mvp.ortho2d(0, 0, W, H);
		this.mvp.translate(camX, camY, 0);
		this.mvp.scale(scale, scale, 0);

		if (this.bg) {
			try {
				this.bg.state.update(dt);
				this.bg.state.apply(this.bg.skeleton);
				this.bg.skeleton.opacity = 1;
				this.bg.skeleton.updateWorldTransform();
				const bgCfg = this.cfg.bg || {};
				const bf = this.bg.fit;
				const mbg = new sp.webgl.Matrix4();
				mbg.ortho2d(0, 0, W, H);
				const bbox =
					bgCfg.box ||
					(bf ? { x0: bf.ox, x1: bf.ox + bf.w, y0: bf.oy, y1: bf.oy + bf.h } : null);
				if (bbox) {
					const bw = Math.max(bbox.x1 - bbox.x0, 1);
					const bh = Math.max(bbox.y1 - bbox.y0, 1);
					// 背景用 cover（铺满，多余部分裁掉），不再留黑边
					const bs = Math.max(W / bw, H / bh) * (bgCfg.avScale || 1);
					mbg.translate(
						W / 2 - bs * ((bbox.x0 + bbox.x1) / 2) + (bgCfg.offsetX || 0) * W,
						H / 2 - bs * ((bbox.y0 + bbox.y1) / 2) - (bgCfg.offsetY || 0) * H,
						0
					);
					mbg.scale(bs, bs, 0);
				}
				this._draw(mbg, this.bg.skeleton);
			} catch (e) {
				this.bg = null;
			}
		}
		this._draw(this.mvp, this.skeleton);
		if (!this.drewAny) {
			this.drewAny = true;
			if (this.onFirstFrame) this.onFirstFrame();
			const err = gl.getError();
			console.log(
				"[朔夜·骨骼] 首帧 canvas=" + canvas.width + "x" + canvas.height +
				" client=" + canvas.clientWidth + "x" + canvas.clientHeight +
				" scale=" + scale.toFixed(4) +
				" drawOrder=" + ((this.skeleton && this.skeleton.drawOrder) || []).length +
				" bounds=" + (this.fit ? Math.round(this.fit.w) + "x" + Math.round(this.fit.h) : "focus") +
				" glError=" + err
			);
		}
	}

	_draw(mvp, skeleton) {
		const sp = this.sp;
		this.shader.bind();
		this.shader.setUniformi(sp.webgl.Shader.SAMPLER, 0);
		this.shader.setUniform4x4f(sp.webgl.Shader.MVP_MATRIX, mvp.values);
		this.batcher.begin(this.shader);
		this.renderer.draw(this.batcher, skeleton);
		this.batcher.end();
	}

	dispose() {
		this.disposed = true;
		this.stop();
		try {
			const ext = this.gl && this.gl.getExtension && this.gl.getExtension("WEBGL_lose_context");
			if (ext) ext.loseContext();
		} catch (e) {}
		this.skeleton = null;
		this.atlas = null;
	}
}

/* ---------------- 创建实例 ---------------- */

async function createInstance(cfg, canvas) {
	let step = "运行时";
	try {
		const sp = await loadRuntime();
		step = "WebGL";
		// 与鸽府一致：多组参数逐层回退，取到能用为止
		let gl = null;
		const opts = [
			{ alpha: true, premultipliedAlpha: true, antialias: true, depth: false, stencil: false },
			{ alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false },
			{ alpha: true, premultipliedAlpha: true },
		];
		for (const o of opts) {
			try {
				gl = canvas.getContext("webgl", o);
				if (gl) break;
			} catch (e) {}
		}
		if (!gl) {
			try {
				gl = canvas.getContext("experimental-webgl");
			} catch (e) {}
		}
		if (!gl) throw new Error("WebGL 不可用");
		// 鸽府 applyGLState：混合模式 / 预乘 / 清屏色
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
		gl.clearColor(0, 0, 0, 0);
		if (!sp.webgl || !sp.webgl.Shader || !sp.webgl.PolygonBatcher || !sp.webgl.SkeletonRenderer) throw new Error("运行时缺少 webgl 组件");
		const base = lib.assetURL + cfg.dir;
		step = "读 atlas";
		const atlasText = await fetchText(base + "/" + cfg.name + ".atlas");
		const pages = atlasPages(atlasText);
		if (!pages.length) throw new Error("atlas 里没解析到贴图页");
		step = "读贴图(" + pages.length + " 页)";
		const images = {};
		await Promise.all(
			pages.map(page =>
				loadImage(lib.assetURL + cfg.dir + "/" + page).then(img => {
					images[page] = img;
				})
			)
		);
		step = "建图集";
		const textures = {};
		const atlas = new sp.TextureAtlas(atlasText, arg => {
			const key = typeof arg === "string" ? arg : (arg && arg.name) || "";
			if (!textures[key] && images[key]) textures[key] = new sp.webgl.GLTexture(gl, images[key]);
			return textures[key];
		});
		step = "读 skel";
		const skel = await fetchBinary(base + "/" + cfg.name + ".skel");
		if (!skel || !skel.length) throw new Error("skel 为空");
		step = "解析骨骼";
		const skeletonData = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(skel);
		// 背景层（同名目录下的另一份骨骼，比如 BeiJing）
		let bg = null;
		if (cfg.bg && cfg.bg.name) {
			step = "背景素材";
			const bgText = await fetchText(base + "/" + cfg.bg.name + ".atlas");
			const bgPages = atlasPages(bgText);
			const bgImages = {};
			await Promise.all(
				bgPages.map(page =>
					loadImage(lib.assetURL + cfg.dir + "/" + page).then(img => {
						bgImages[page] = img;
					})
				)
			);
			const bgTex = {};
			const bgAtlas = new sp.TextureAtlas(bgText, arg => {
				const key = typeof arg === "string" ? arg : (arg && arg.name) || "";
				if (!bgTex[key] && bgImages[key]) bgTex[key] = new sp.webgl.GLTexture(gl, bgImages[key]);
				return bgTex[key];
			});
			const bgSkel = await fetchBinary(base + "/" + cfg.bg.name + ".skel");
			const bgData = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(bgAtlas)).readSkeletonData(bgSkel);
			bg = { data: bgData, atlas: bgAtlas };
		}
		step = "建实例";
		return new BoneInstance(sp, cfg, atlas, skeletonData, gl, canvas, bg);
	} catch (e) {
		throw new Error("[" + step + "] " + (e && e.message ? e.message : e));
	}
}

/* ---------------- 头像挂载 ---------------- */

const mounted = new Map();

function targetId(player) {
	if (!player) return null;
	for (const id of [player.name1, player.name2, player.name]) {
		if (id && BONES[id]) return id;
	}
	return null;
}

function mount(player) {
	const id = targetId(player);
	if (!id || !player.node || !player.node.avatar) return;
	const avatar = player.node.avatar;
	if (mounted.has(avatar)) return;
	const cfg = BONES[id];

	const box = document.createElement("div");
	box.className = CLS_BOX;
	box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:1;";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;";
	box.appendChild(canvas);

	const state = { box, canvas, inst: null, prevBg: avatar.style.backgroundImage, avatar, hidden: false };
	mounted.set(avatar, state);
	try {
		if (getComputedStyle(avatar).position === "static") avatar.style.position = "relative";
	} catch (e) {}
	avatar.appendChild(box);
	// 注意：不在这里藏原图，等骨骼真的画出第一帧再藏（否则骨骼一失败头像就是全空）

	createInstance(cfg, canvas)
		.then(inst => {
			if (!mounted.has(avatar)) {
				inst.dispose();
				return;
			}
			state.inst = inst;
			player.__shuoyeBone = state;
			inst.onError = err => {
				const msg = "[朔夜·骨骼] 渲染失败：" + (err && err.message ? err.message : err);
				warnOnce(msg, err);
				try {
					ui.create.toast(msg.slice(0, 90));
				} catch (e) {}
				unmount(avatar);
			};
			inst.onFirstFrame = () => {
				if (mounted.has(avatar) && !state.hidden) {
					state.hidden = true;
					avatar.style.backgroundImage = "none";
				}
			};
			inst.play(cfg.idle, true);
			console.log(
				"[朔夜·骨骼] 已挂载 " + id + "，动作：" + (inst.skeleton.data.animations || []).map(a => a.name).join("/")
			);
		})
		.catch(err => {
			const msg = "[朔夜·骨骼] 加载失败：" + (err && err.message ? err.message : err);
			warnOnce(msg, err);
			try {
				ui.create.toast(msg.slice(0, 90));
			} catch (e) {}
			unmount(avatar);
		});
}

function unmount(avatar) {
	const state = mounted.get(avatar);
	if (!state) return;
	mounted.delete(avatar);
	if (state.inst) state.inst.dispose();
	try {
		if (state.prevBg) state.avatar.style.backgroundImage = state.prevBg;
	} catch (e) {}
	for (const pair of state.hiddenImgs || []) {
		try {
			pair[0].style.display = pair[1] || "";
		} catch (e) {}
	}
	try {
		if (state.box.parentNode) state.box.parentNode.removeChild(state.box);
	} catch (e) {}
}

function refreshAll() {
	const players = (game.players || []).concat(game.dead || []);
	for (const p of players) {
		if (!p || !p.node) continue;
		if (targetId(p)) {
			mount(p);
			if (p.node.avatar2) mount2(p);
		} else {
			if (p.node.avatar) unmount(p.node.avatar);
			if (p.node.avatar2) unmount(p.node.avatar2);
		}
	}
}

/** 副将头像（双将）单独挂一份 */
function mount2(player) {
	const id = player.name2;
	if (!id || !BONES[id] || !player.node || !player.node.avatar2) return;
	const avatar = player.node.avatar2;
	if (mounted.has(avatar)) return;
	const cfg = BONES[id];
	const box = document.createElement("div");
	box.className = CLS_BOX;
	box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:1;";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;";
	box.appendChild(canvas);
	const state = { box, canvas, inst: null, prevBg: avatar.style.backgroundImage, avatar };
	mounted.set(avatar, state);
	avatar.appendChild(box);
	avatar.style.backgroundImage = "none";
	createInstance(cfg, canvas)
		.then(inst => {
			if (!mounted.has(avatar)) {
				inst.dispose();
				return;
			}
			state.inst = inst;
			inst.play(cfg.idle, true);
		})
		.catch(() => unmount(avatar));
}

/* ---------------- 任意界面元素（选将/详情/介绍）挂载 ---------------- */

function mountHost(host, cfg) {
	if (!host || mounted.has(host)) return null;
	const box = document.createElement("div");
	box.className = CLS_BOX;
	box.style.cssText =
		"position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:2;";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;";
	box.appendChild(canvas);
	const state = {
		box,
		canvas,
		inst: null,
		prevBg: host.style.backgroundImage,
		avatar: host,
		hidden: false,
		hiddenImgs: [],
	};
	mounted.set(host, state);
	try {
		if (getComputedStyle(host).position === "static") host.style.position = "relative";
	} catch (e) {}
	// 联机/选将里常是 <img> 立绘，直接盖上去会透出来，这里一并隐起来（卸下时恢复）
	try {
		for (const ch of Array.from(host.children)) {
			if (ch === box || ch.tagName !== "IMG") continue;
			state.hiddenImgs.push([ch, ch.style.display]);
			ch.style.display = "none";
		}
	} catch (e) {}
	host.appendChild(box);
	createInstance(cfg, canvas)
		.then(inst => {
			if (!mounted.has(host)) {
				inst.dispose();
				return;
			}
			state.inst = inst;
			inst.onError = err => {
				warnOnce("[朔夜·骨骼] 渲染失败：" + (err && err.message ? err.message : err), err);
				unmount(host);
			};
			inst.onFirstFrame = () => {
				if (mounted.has(host) && !state.hidden) {
					state.hidden = true;
					host.style.backgroundImage = "none";
				}
			};
			inst.play(cfg.idle, true);
		})
		.catch(() => unmount(host));
	return state;
}

/** 扫一遍界面里引用了该武将的立绘节点（选将卡、详情页、武将介绍等），把骨骼盖上去 */
function scanSurfaces() {
	const cfg = BONES.shuoye_sunhanhua;
	if (!cfg) return;
	let list;
	try {
		list = document.querySelectorAll('[style*="shuoye_sunhanhua"],img[src*="shuoye_sunhanhua"]');
	} catch (e) {
		return;
	}
	for (const el of list) {
		if (!el.isConnected) continue;
		// 联机大厅/选将的座位也是这类节点，不排除 .player，只是已经挂过的跳过
		const host = el.tagName === "IMG" ? el.parentElement || el : el;
		if (!host || mounted.has(host)) continue;
		mountHost(host, cfg);
	}
}

/** 清理已经从 DOM 上移除的挂载（避免 GL 上下文泄漏） */
function hostStillOurs(el, state) {
	let hay = "";
	try {
		hay += (el.getAttribute && el.getAttribute("style")) || "";
		hay += " " + ((el.getAttribute && el.getAttribute("src")) || "");
	} catch (e) {}
	try {
		const img = el.querySelector && el.querySelector("img");
		if (img) hay += " " + (img.getAttribute("src") || "");
	} catch (e) {}
	if (hay.indexOf("shuoye_sunhanhua") >= 0) return true;
	// 背景已经被我们隐藏时，只要没换成别的武将立绘就继续保留
	if (state && state.hidden) {
		const m = hay.match(/image\/(?:character\/)?([A-Za-z0-9_]+)\.(?:jpg|jpeg|png)/);
		if (m && m[1] !== "shuoye_sunhanhua") return false;
		return true;
	}
	return false;
}

function pruneMounts() {
	const dead = [];
	for (const [el, st] of mounted) {
		if (!el.isConnected) dead.push(el);
		else if (!hostStillOurs(el, st)) dead.push(el);
	}
	for (const el of dead) unmount(el);
}

/* ---------------- 出框攻击 ---------------- */

let fullBox = null;
let fullInst = null;
let fullBusy = false;

async function playAttack(player) {
	const id = targetId(player);
	if (!id || fullBusy) return;
	const cfg = BONES[id];
	fullBusy = true;
	try {
		if (!fullBox) {
			fullBox = document.createElement("div");
			fullBox.className = CLS_FULL;
			// 挂到游戏主容器（手机端会把 #window 整体缩放，挂在 body 上会偏移/变小）
			fullBox.style.cssText =
				"position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147482000;overflow:hidden;";
			const cv = document.createElement("canvas");
			cv.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;";
			fullBox.appendChild(cv);
			const host = (ui && ui.window) || document.body;
			host.appendChild(fullBox);
			// 出框：不带背景层，人物本体包围盒居中于屏幕
			const atk = cfg.atk || {};
			fullInst = await createInstance(
				Object.assign({}, cfg, {
					bg: null,
					fitMode: "width", // 手机竖屏下按宽度铺满，否则会缩得很小
					avScale: atk.avScale != null ? atk.avScale : 0.75,
					offsetX: atk.offsetX || 0,
					offsetY: atk.offsetY || 0,
				}),
				cv
			);
			fullInst.canvas.style.visibility = "hidden";
		}
		if (!fullInst) throw new Error("出框实例创建失败");
		fullInst.canvas.style.visibility = "visible";
		// 骨骼攻击音效：和攻击动画同生共死，一次攻击只播一次
		try {
			game.playAudio(lib.shuoyeSh && lib.shuoyeSh.attackAudio ? lib.shuoyeSh.attackAudio : "ext:朔夜/audio/skill/shuoye_sunhanhua_attack1.mp3");
		} catch (e) {}
		fullInst.play(cfg.attack, false, () => {
			if (fullInst) fullInst.canvas.style.visibility = "hidden";
			fullBusy = false;
		});
		// 兜底：动作播完但没触发 complete 时也放行
		setTimeout(() => {
			if (fullInst) fullInst.canvas.style.visibility = "hidden";
			fullBusy = false;
		}, 4000);
	} catch (e) {
		warnOnce("出框动画失败", e);
		fullBusy = false;
		if (fullBox) {
			try {
				document.body.removeChild(fullBox);
			} catch (err) {}
			fullBox = null;
			fullInst = null;
		}
	}
}

/* ---------------- 游戏内实时调节面板 ---------------- */

function tunerTarget() {
	const cands = [];
	try {
		if (game.me) cands.push(game.me);
	} catch (e) {}
	try {
		for (const p of (game.players || []).concat(game.dead || [])) cands.push(p);
	} catch (e) {}
	for (const p of cands) {
		if (p && p.__shuoyeBone && p.__shuoyeBone.inst) return p.__shuoyeBone.inst;
	}
	return null;
}

/** 打开实时调节面板：控制台运行 shuoyeTuneBone() */
export function openTuner() {
	// 直接改 BONES 里的参数对象：所有已挂载的实例（牌桌头像 / 选将卡 / 详情页）共用同一份，改一处全部生效
	const cfg = BONES.shuoye_sunhanhua;
	if (!cfg) return null;
	if (window.__shuoyeTuner) {
		try {
			window.__shuoyeTuner.remove();
		} catch (e) {}
		window.__shuoyeTuner = null;
	}
	// 面板会被无名杀全局样式干扰，改为控制台接口，最稳
	window.shuoyeBone = (a, x, y) => {
		if (a != null) cfg.avScale = Number(a);
		if (x != null) cfg.offsetX = Number(x);
		if (y != null) cfg.offsetY = Number(y);
		const o = { avScale: cfg.avScale, offsetX: cfg.offsetX, offsetY: cfg.offsetY };
		console.log("[朔夜·骨骼] 当前参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.shuoyeBone.nudge = (key, d) => {
		const k = key === "size" || key === "avScale" ? "avScale" : key === "x" || key === "offsetX" ? "offsetX" : "offsetY";
		const step = k === "avScale" ? 0.05 : 0.01;
		cfg[k] = Number(((Number(cfg[k]) || 0) + step * (d == null ? 1 : d)).toFixed(3));
		const o = { avScale: cfg.avScale, offsetX: cfg.offsetX, offsetY: cfg.offsetY };
		console.log("[朔夜·骨骼] 当前参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.sb = window.shuoyeBone; // 短别名
	// 出框专用： sb.atk(倍率, 左右, 上下) / sb.atk.nudge("size"|"x"|"y", ±n)
	window.shuoyeBone.atk = (a, x, y) => {
		const t = cfg.atk || (cfg.atk = {});
		if (a != null) t.avScale = Number(a);
		if (x != null) t.offsetX = Number(x);
		if (y != null) t.offsetY = Number(y);
		const o = { atkScale: t.avScale, atkX: t.offsetX || 0, atkY: t.offsetY || 0 };
		console.log("[朔夜·骨骼] 出框参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.shuoyeBone.atk.nudge = (key, d) => {
		const t = cfg.atk || (cfg.atk = {});
		const k = key === "size" || key === "scale" || key === "avScale" ? "avScale" : key === "x" || key === "offsetX" ? "offsetX" : "offsetY";
		const step = k === "avScale" ? 0.05 : 0.01;
		const base = k === "avScale" ? (Number(t.avScale) || 0.75) : Number(t[k]) || 0;
		t[k] = Number((base + step * (d == null ? 1 : d)).toFixed(3));
		const o = { atkScale: t.avScale, atkX: t.offsetX || 0, atkY: t.offsetY || 0 };
		console.log("[朔夜·骨骼] 出框参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.shuoyeBone.show = () => {
		const b = cfg.bg || {};
		const o = {
			avScale: cfg.avScale,
			offsetX: cfg.offsetX,
			offsetY: cfg.offsetY,
			bgScale: b.avScale,
			bgX: b.offsetX || 0,
			bgY: b.offsetY || 0,
		};
		console.log("[朔夜·骨骼] 当前全部参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.shuoyeBone.bg = (a, x, y) => {
		const b = cfg.bg || (cfg.bg = {});
		if (a != null) b.avScale = Number(a);
		if (x != null) b.offsetX = Number(x);
		if (y != null) b.offsetY = Number(y);
		const o = { bgScale: b.avScale, bgX: b.offsetX || 0, bgY: b.offsetY || 0 };
		console.log("[朔夜·骨骼] 背景参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	// 背景的点动接口： sb.bg.nudge("size"|"x"|"y", ±n)
	window.shuoyeBone.bg.nudge = (key, d) => {
		const b = cfg.bg || (cfg.bg = {});
		const k = key === "size" || key === "scale" || key === "avScale" ? "avScale" : key === "x" || key === "offsetX" ? "offsetX" : "offsetY";
		const step = k === "avScale" ? 0.05 : 0.01;
		if (k === "avScale") {
			b.avScale = Number(((Number(b.avScale) || 1) + step * (d == null ? 1 : d)).toFixed(3));
		} else {
			b[k] = Number(((Number(b[k]) || 0) + step * (d == null ? 1 : d)).toFixed(3));
		}
		const o = { bgScale: b.avScale, bgX: b.offsetX || 0, bgY: b.offsetY || 0 };
		console.log("[朔夜·骨骼] 背景参数", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
		return o;
	};
	window.shuoyeBone.reset = () => {
		const d = BONE_DEFAULTS.shuoye_sunhanhua || { avScale: 3.15, offsetX: 0.31, offsetY: 0.02 };
		if (d.bg && cfg.bg) {
			cfg.bg.avScale = d.bg.avScale;
			cfg.bg.offsetX = d.bg.offsetX;
			cfg.bg.offsetY = d.bg.offsetY;
		}
		if (d.atk && cfg.atk) {
			cfg.atk.avScale = d.atk.avScale;
			cfg.atk.offsetX = d.atk.offsetX;
			cfg.atk.offsetY = d.atk.offsetY;
		}
		return window.shuoyeBone(d.avScale, d.offsetX, d.offsetY);
	};
	console.log(
		"[朔夜·骨骼] 控制台调节已开启：\n" +
			"shuoyeBone(大小, 左右, 上下)  例：shuoyeBone(3.2) / shuoyeBone(null,0.25) / shuoyeBone(null,null,0.4)\n" +
			"shuoyeBone.nudge('size'|'x'|'y', ±1)  例：shuoyeBone.nudge('size',1) 变大一点"
	);
	try {
		ui.create.toast("骨骼调节已开启，看 Console");
	} catch (e) {}
	return cfg;

	// ↓ 旧的面板写法（已废弃，保留仅为对照）
	const wrap = document.createElement("div");
	window.__shuoyeTuner = wrap;
	wrap.style.cssText =
		"position:fixed !important;left:12px !important;top:12px !important;z-index:2147483000 !important;" +
		"background:rgba(18,18,22,.94) !important;color:#eee !important;box-sizing:border-box !important;" +
		"font-family:monospace !important;font-size:12px !important;line-height:1.5 !important;letter-spacing:normal !important;" +
		"padding:12px 14px !important;border-radius:10px !important;width:320px !important;max-width:80vw !important;" +
		"pointer-events:auto !important;box-shadow:0 6px 20px #000c !important;zoom:.8 !important;text-align:left !important;";

	const rows = [
		["avScale", "大小", 0.3, 8, 0.05],
		["offsetX", "左右", -1, 1, 0.01],
		["offsetY", "上下", -1, 1, 0.01],
	];
	const vals = {};
	const title = document.createElement("div");
	title.textContent = "孙寒华骨骼微调（实时生效）";
	title.style.cssText = "font-weight:700;margin-bottom:6px;color:#8fd";
	wrap.appendChild(title);

	for (const [key, label, min, max, step] of rows) {
		const row = document.createElement("div");
		row.style.cssText = "margin-top:10px !important;display:block !important;";
		const head = document.createElement("div");
		head.style.cssText = "display:flex !important;justify-content:space-between !important;font-size:12px !important;";
		const lab = document.createElement("span");
		lab.textContent = label + " · " + key;
		lab.style.cssText = "color:#9cf !important;";
		const val = document.createElement("span");
		val.textContent = Number(cfg[key] != null ? cfg[key] : key === "avScale" ? 1 : 0).toFixed(2);
		val.style.cssText = "color:#ffd !important;";
		head.appendChild(lab);
		head.appendChild(val);
		const inp = document.createElement("input");
		inp.type = "range";
		inp.min = min;
		inp.max = max;
		inp.step = step;
		inp.value = cfg[key] != null ? cfg[key] : key === "avScale" ? 1 : 0;
		inp.style.cssText = "display:block !important;width:100% !important;margin:4px 0 0 !important;height:18px !important;";
		vals[key] = val;
		inp.oninput = () => {
			const v = Number(inp.value);
			cfg[key] = v;
			val.textContent = v.toFixed(2);
		};
		row.appendChild(head);
		row.appendChild(inp);
		wrap.appendChild(row);
	}

	const out = document.createElement("div");
	out.style.cssText = "margin-top:6px;color:#9cf;word-break:break-all";
	out.textContent =
		"avScale=" + (cfg.avScale || 1) + "  offsetX=" + (cfg.offsetX || 0) + "  offsetY=" + (cfg.offsetY || 0);
	wrap.appendChild(out);

	const btns = document.createElement("div");
	btns.style.cssText = "display:flex !important;flex-direction:column !important;gap:6px !important;margin-top:12px !important;";
	const mk = (txt, fn) => {
		const b = document.createElement("button");
		b.textContent = txt;
		b.style.cssText =
			"display:block !important;width:100% !important;box-sizing:border-box !important;" +
			"padding:7px 8px !important;border:0 !important;border-radius:6px !important;" +
			"background:#2a7 !important;color:#fff !important;cursor:pointer !important;" +
			"font-size:12px !important;line-height:1.2 !important;white-space:nowrap !important;letter-spacing:normal !important;";
		b.onclick = fn;
		btns.appendChild(b);
		return b;
	};
	mk("打印当前值", () => {
		const o = { avScale: cfg.avScale, offsetX: cfg.offsetX, offsetY: cfg.offsetY };
		out.textContent = JSON.stringify(o);
		console.log("[朔夜·骨骼] 当前参数：", JSON.stringify(o));
		try {
			ui.create.toast(JSON.stringify(o));
		} catch (e) {}
	});
	mk("关闭", () => {
		try {
			wrap.remove();
		} catch (e) {}
		window.__shuoyeTuner = null;
	});
	wrap.appendChild(btns);
	document.body.appendChild(wrap);
	return cfg;
}

/* ---------------- 安装 ---------------- */

export function installSpineAvatar() {
	if (installed) return;
	installed = true;
	try {
		window.shuoyeTuneBone = openTuner;
	} catch (e) {}
	// 出框攻击的播放入口挂到全局：广播下发到客机时，闭包里只能引用全局（lib），拿不到本模块闭包
	try {
		if (!lib.shuoyeSpine) lib.shuoyeSpine = {};
		lib.shuoyeSpine.attack = playAttack;
		window.shuoyeSpineAttack = playAttack;
	} catch (e) {}
	const patchPlayer = () => {
	const proto = lib.element && lib.element.player;
	if (proto) {
		for (const fn of ["$init", "initOL"]) {
			const orig = proto[fn];
			if (typeof orig !== "function") continue;
			proto[fn] = function () {
				const r = orig.apply(this, arguments);
				try {
					setTimeout(refreshAll, 80);
				} catch (e) {}
				return r;
			};
		}
		const useCard = proto.useCard;
		if (typeof useCard === "function") {
			proto.useCard = function (card, targets, ...rest) {
				const r = useCard.call(this, card, targets, ...rest);
				try {
					if (targetId(this) && card && get.type2 && get.type2(card) === "trick") {
						/* 锦囊不算攻击，交给下面的 damage 判定 */
					}
					if (targetId(this) && card && get.type && get.type(card) === "basic" && get.name && get.name(card) === "sha") {
						// 出框攻击要三端都出：主机广播一次，各端本地播放
						// （playAttack 内有 fullBusy 去重，自己那端重复触发也不会重播）
						try {
							game.broadcastAll(function (p) {
								if (lib && lib.shuoyeSpine && lib.shuoyeSpine.attack) lib.shuoyeSpine.attack(p);
							}, this);
						} catch (e) {
							playAttack(this);
						}
					}
				} catch (e) {}
				return r;
			};
		}
	}
	};
	patchPlayer();
	// lib.element.player 还没就绪时（极端情况）在 arenaReady 再补一次
	if (!lib.element || !lib.element.player) {
		if (lib.arenaReady) lib.arenaReady.push(patchPlayer);
	}
	if (lib.arenaReady) lib.arenaReady.push(() => setTimeout(refreshAll, 200));
	if (typeof game.on === "function") {
		try {
			game.on("gameStart", () => setTimeout(refreshAll, 300));
		} catch (e) {}
	}
	// 兜底轮询：换皮 / 复活 / 重新初始化后补挂
	let ticks = 0;
	const timer = setInterval(() => {
		ticks++;
		try {
			pruneMounts();
			if (ticks <= 60) refreshAll();
			scanSurfaces();
		} catch (e) {}
	}, 600);
}

export default installSpineAvatar;
