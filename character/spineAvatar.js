// 绘制线程与窗口共用同一份骨骼实现。工作线程不加载游戏引擎。
const IN_WORKER = typeof DedicatedWorkerGlobalScope !== "undefined" && self instanceof DedicatedWorkerGlobalScope;
const engine = IN_WORKER ? null : await import("noname");
const { lib, game, ui, get } = engine || {};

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
 *   spine/spine36.js                       —— 运行时
 *   spine/<角色目录>/<骨骼名>.skel|.atlas|多页 png
 *
 * 失败策略：任何一步出错只打印一次警告，头像回落成静态立绘，不影响正常游戏。
 */

// 每个绘制线程共用一个 WebGL 上下文。没有可见头像就不跑帧循环。
const SPINE_ROOT = "extension/朔夜/spine";
const SUN = "shuoye_sunhanhua";
const PUNI = "shuoye_puni";
const CLS_BOX = "shuoye-bone-box";
const CLS_FULL = "shuoye-bone-full";
const MAXBUF = 1536;
const PREVIEW_TTL = 45000;
const PREVIEW_STEP = 1000 / 120, TABLE_STEP = 1000 / 60;
const FRAME_TOLERANCE = 1.6; // 毫秒，容许屏幕刷新时间戳略早于目标帧。
const DESKTOP_CLIENT = typeof navigator !== "undefined" && /Electron\//i.test(navigator.userAgent);
const mounted = new Map();
const materialCache = new Map();
const live = new Set();
let core = null, runtimePromise = null, session = null;
let installed = false, warned = false;
let timer = 0, raf = 0, releaseTimer = 0;
let full = null, flight = null;

function warnOnce(message, error) {
	if (warned) return;
	warned = true;
	console.warn("[朔夜·骨骼] " + message, error || "");
}
function mobile() {
	return /android|iphone|ipad|ipod|harmony|mobile/i.test(navigator.userAgent || "") || !!get.is?.phoneLayout?.();
}
function lowPerformance() {
	return !!lib.config?.low_performance || !!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
}
function refreshProfile() {
	if (!session) return;
	const low = lowPerformance(), phone = mobile();
	session.pendingProfile = false;
	if (session.low === low && session.mobile === phone) return;
	if (full || flight) {
		session.pendingProfile = true;
		return;
	}
	// 扩展可能早于牌桌布局和设置初始化。已上传的图集按旧档位缩过，不能只改帧率。
	if (session.worker || materialCache.size) {
		shutdown();
		setEnabled(true);
		if (DESKTOP_CLIENT) prepareDesktopPreviews(session);
	} else {
		session.low = low;
		session.mobile = phone;
	}
}
function canPlay() {
	// 头像由独立开关控制。谱尼原有的技能画布仍遵循游戏特效设置。
	return !!session && !(IN_WORKER ? session.hidden : document.hidden);
}
function valid(token) {
	return !!token && token === session && !token.signal.aborted;
}
function check(token) {
	if (!valid(token)) throw new Error("本次加载已取消");
}
function request(url, type, token) {
	return new Promise((resolve, reject) => {
		check(token);
		const xhr = new XMLHttpRequest();
		const cancel = () => xhr.abort();
		xhr.open("GET", (IN_WORKER ? token.assetURL : lib.assetURL) + url, true);
		xhr.responseType = type;
		xhr.timeout = 15000;
		xhr.onload = () => {
			if ((!xhr.status || xhr.status === 200) && xhr.response) resolve(xhr.response);
			else reject(new Error("无法读取 " + url));
		};
		xhr.onerror = xhr.onabort = xhr.ontimeout = () => reject(new Error("读取中断 " + url));
		xhr.onloadend = () => token.signal.removeEventListener("abort", cancel);
		token.signal.addEventListener("abort", cancel, { once: true });
		xhr.send();
	});
}
function loadRuntime(token) {
	if (runtimePromise) return runtimePromise;
	runtimePromise = request(SPINE_ROOT + "/spine36.js", "text", token).then(async code => {
		await idleWork();
		check(token);
		class SkinEntry {
			constructor(slotIndex, name, attachment) {
				Object.assign(this, { slotIndex, name, attachment });
			}
		}
		const load = new Function("window", "document", "self", "SkinEntry", "HTMLCanvasElement",
			code + "\n;return typeof spine === 'undefined' ? null : spine;");
		// 运行时用 instanceof HTMLCanvasElement 区分画布和 GL 上下文。只在它自己的作用域提供类型。
		const sp = load(self, IN_WORKER ? null : document, self, SkinEntry, IN_WORKER ? OffscreenCanvas : HTMLCanvasElement);
		if (!sp?.SkeletonBinary || !sp.webgl?.SkeletonRenderer) throw new Error("缺少 Spine 3.6 运行时");
		return sp;
	});
	return runtimePromise;
}
function ensureCore(sp) {
	if (core) return core;
	if (session.noGL) throw new Error("WebGL 不可用");
	const options = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
	let canvas, gl;
	// 浏览器支持时直接把 GPU 帧交给头像，避开 WebGL 到 2D 的逐帧像素回读。
	if (typeof OffscreenCanvas !== "undefined" && typeof ImageBitmapRenderingContext !== "undefined" &&
		OffscreenCanvas.prototype.transferToImageBitmap) {
		try {
			canvas = new OffscreenCanvas(8, 8);
			gl = canvas.getContext("webgl", options);
		} catch {}
	}
	if (!gl && !IN_WORKER) {
		canvas = document.createElement("canvas");
		canvas.width = canvas.height = 8;
		gl = canvas.getContext("webgl", options) || canvas.getContext("experimental-webgl", options);
	}
	if (!gl) {
		session.noGL = true;
		throw new Error("WebGL 不可用");
	}
	const w = sp.webgl;
	const result = {
		sp, canvas, gl, shader: w.Shader.newTwoColoredTextured(gl),
		previewNext: 0, tableNext: 0, deadline: 0, lastRefresh: -Infinity, extraRefreshAt: -Infinity,
		batcher: new w.PolygonBatcher(gl), renderer: new w.SkeletonRenderer(gl),
		limit: gl.getParameter(gl.MAX_TEXTURE_SIZE),
	};
	gl.clearColor(0, 0, 0, 0);
	canvas.addEventListener("webglcontextlost", () => {
		// 旧画布的延迟事件不能拆除新上下文。
		if (core !== result) return;
		if (IN_WORKER) return rendererFailed();
		warnOnce("上下文已丢失，恢复静态头像");
		shutdown();
	}, { once: true });
	return core = result;
}
function disposeCore() {
	const old = core;
	core = null;
	for (const entry of materialCache.values()) freeTextures(entry);
	materialCache.clear();
	if (!old) return;
	try {
		old.batcher.dispose();
		old.shader.dispose();
		old.gl.getExtension("WEBGL_lose_context")?.loseContext();
	} catch {}
	old.canvas.width = old.canvas.height = 1;
}
function beginDraw(w, h) {
	const { canvas, gl } = core;
	// 同时绘制的头像共享缓冲区。大招结束后缩回待机尺寸，避免一直传递大图。
	const now = performance.now();
	if (w > canvas.width || now - core.wide > 650) canvas.width = Math.ceil(w / 64) * 64;
	if (h > canvas.height || now - core.tall > 650) canvas.height = Math.ceil(h / 64) * 64;
	if (w > canvas.width - 64) core.wide = now;
	if (h > canvas.height - 64) core.tall = now;
	gl.viewport(0, canvas.height - h, w, h);
	gl.enable(gl.SCISSOR_TEST);
	gl.scissor(0, canvas.height - h, w, h);
	gl.clear(gl.COLOR_BUFFER_BIT);
	gl.disable(gl.SCISSOR_TEST);
}
function drawLayer(mvp, skeleton, premultiplied) {
	const { sp, shader, renderer, batcher } = core;
	renderer.premultipliedAlpha = premultiplied;
	shader.bind();
	shader.setUniformi(sp.webgl.Shader.SAMPLER, 0);
	shader.setUniform4x4f(sp.webgl.Shader.MVP_MATRIX, mvp.values);
	batcher.begin(shader);
	try { renderer.draw(batcher, skeleton); }
	finally { batcher.end(); }
}
function stopTick() {
	if (timer) clearTimeout(timer);
	if (raf) cancelAnimationFrame(raf);
	raf = timer = 0;
	if (core) {
		core.previewNext = core.tableNext = core.deadline = 0;
		core.lastRefresh = core.extraRefreshAt = -Infinity;
	}
}
function schedule(delay = 0) {
	if (!live.size || !canPlay() || raf) return;
	if (timer) {
		if (delay > 0) return;
		clearTimeout(timer);
		timer = 0;
	}
	// 常用帧率直接跟随屏幕刷新。仅在等待入场等长间隔内休眠。
	if (delay > 52) {
		timer = setTimeout(() => { timer = 0; schedule(); }, delay - 20);
	} else raf = requestAnimationFrame(tick);
}
function tickLate() {
	timer = 0;
	if (raf) cancelAnimationFrame(raf);
	tick(performance.now(), true);
}
function tick(now, timed = false) {
	raf = 0;
	if (!canPlay() || !core) return;
	const playing = full?.inst || flight?.started;
	// 高刷屏上两张图的解码结束时间不同。共用同一个提交时刻，避免交错刷新两次界面。
	const { previewNext, tableNext } = core;
	let next = Infinity;
	let fastest = TABLE_STEP;
	for (const inst of live) {
		// 出框占用大缓冲时，预览保持最后一帧，避免每张选将卡都传递整屏位图。
		if (playing && inst.surface) {
			inst.lastTime = inst.next = 0;
			continue;
		}
		if (inst.fastPreview) {
			fastest = PREVIEW_STEP;
			inst.next = previewNext;
		} else if (DESKTOP_CLIENT) {
			inst.next = inst.flight && !inst.flight.started ? Math.max(tableNext, inst.flight.start) : tableNext;
		}
		if (now + FRAME_TOLERANCE >= inst.next) {
			try { inst.frame(now); }
			catch (err) { inst.fail(err); }
			if (DESKTOP_CLIENT && core && live.has(inst)) {
				if (inst.fastPreview) core.previewNext = inst.next;
				else if (!inst.flight || inst.flight.started) core.tableNext = inst.next;
			}
		}
		if (live.has(inst)) next = Math.min(next, inst.next);
	}
	if (!live.size || raf) return;
	if (!Number.isFinite(next)) next = 0;
	// 只用窗口相邻两次刷新判断高刷屏。定时补帧不能算作刷新，否则在 60Hz 上
	// 一次偶发的提前回调就可能让补帧一直持续。
	if (DESKTOP_CLIENT && !timed) {
		const gap = now - core.lastRefresh;
		if (gap > 0 && gap < fastest - 0.5) core.extraRefreshAt = now;
		core.lastRefresh = now;
	}
	// 高刷屏共用一个超时回调，正常绘制后取消，避免同一帧画两遍。
	const guard = DESKTOP_CLIENT && next > 0 && now - core.extraRefreshAt < 250;
	if (timer && (!guard || next !== core.deadline)) {
		clearTimeout(timer);
		timer = 0;
	}
	if (guard) {
		raf = requestAnimationFrame(tick);
		if (!timer) {
			core.deadline = next;
			timer = setTimeout(tickLate, Math.max(0, next + FRAME_TOLERANCE - performance.now()));
		}
	} else schedule(next - performance.now());
}
function idleWork() {
	// 逐页让出主线程，避免一次解码和上传十四张孙寒华的图。
	return new Promise(resolve => {
		if (self.requestIdleCallback) self.requestIdleCallback(resolve, { timeout: 55 });
		else setTimeout(resolve, 4);
	});
}
function freeTextures(entry) {
	entry.cancelled = true;
	for (const t of entry.textures) {
		try { t.dispose(); } catch {}
	}
	entry.textures.length = 0;
}
function mainAtlas(cfg, menu, token) {
	return ((menu || (IN_WORKER && !cfg.full)) && !token.noPreview && cfg.menuAtlas) || cfg.name;
}
function releaseUnused() {
	releaseTimer = 0;
	if (!session) return;
	const used = new Set();
	if (session.previewUntil > performance.now()) {
		// 桌面端只短暂保留两张预览和背景，不保留孙寒华的对局或出框图集。
		for (const cfg of [BONES[SUN], BONES[PUNI]]) {
			used.add(cfg.dir + "/" + (cfg.menuAtlas || cfg.name));
			if (cfg.bg) used.add(cfg.dir + "/" + cfg.bg.name);
		}
		releaseLater();
	}
	for (const state of mounted.values()) {
		if (!state.inst && !state.loading) continue;
		const { cfg } = state;
		used.add(cfg.dir + "/" + mainAtlas(cfg, !state.player, session));
		if (cfg.bg) used.add(cfg.dir + "/" + cfg.bg.name);
	}
	if (full) used.add(BONES[SUN].dir + "/" + BONES[SUN].name);
	if (flight) used.add(BONES[PUNI].dir + "/" + BONES[PUNI].name);
	for (const [key, entry] of materialCache) {
		if (!used.has(key)) {
			materialCache.delete(key);
			freeTextures(entry);
		}
	}
	if (!materialCache.size && !live.size && !full && !flight) disposeCore();
}
function releaseLater() {
	if (!session || session.worker || session.attackOnly || releaseTimer) return;
	releaseTimer = setTimeout(releaseUnused, 10000);
}
async function decodePage(blob, width, height, pma) {
	if (typeof createImageBitmap === "function") {
		try {
			return await createImageBitmap(blob, {
				resizeWidth: width, resizeHeight: height, resizeQuality: "medium",
				premultiplyAlpha: pma ? "premultiply" : "none",
			});
		} catch {}
	}
	if (IN_WORKER) throw new Error("图集解码失败");
	const img = new Image();
	const url = URL.createObjectURL(blob);
	try {
		await new Promise((ok, fail) => {
			img.onload = ok;
			img.onerror = () => fail(new Error("图集解码失败"));
			img.src = url;
		});
		if (img.naturalWidth === width && img.naturalHeight === height) return img;
		const reduced = document.createElement("canvas");
		reduced.width = width;
		reduced.height = height;
		reduced.getContext("2d").drawImage(img, 0, 0, width, height);
		return reduced;
	} finally { URL.revokeObjectURL(url); }
}
// 孙寒华一帧要在十四张图之间来回切换上百次。逐页直接上传到同一张纹理，
// 不做大尺寸的中间画布。只映射 UV，保留骨架的坐标、皮肤、混合模式与绘制顺序。
function combinedSheet(gl, edge, height = edge) {
	const target = gl.TEXTURE_2D;
	const texture = gl.createTexture();
	if (!texture) return null;
	const bind = () => {
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(target, texture);
	};
	const dispose = () => gl.deleteTexture(texture);
	bind();
	gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	gl.texImage2D(target, 0, gl.RGBA, edge, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
	if (gl.getError() !== gl.NO_ERROR) { dispose(); return null; }
	return { bind, dispose, edge, getImage: () => ({ width: edge, height }) };
}
// 只预读下一张，保证贴图上传顺序。中途取消时也要释放已解码的位图。
async function* decodedPages(pages, load) {
	const pending = [];
	let index = 0;
	try {
		for (const page of pages) {
			while (index < pages.length && pending.length < 2) {
				pending.push(load(pages[index++]).then(img => ({ img }), error => ({ error })));
			}
			const { img, error } = await pending.shift();
			if (error) throw error;
			try { yield [page, img]; }
			finally { img.close?.(); }
		}
	} finally {
		for (const result of pending) result.then(({ img }) => img?.close?.());
	}
}

// 孙寒华攻击只用到原图集的一部分。按当前皮肤的初始附件和换图关键帧收集，
// 保留原始边缘采样和旋转方向，避免让整套 14 张原图常驻显存。
function sunAttackLayout(sp, data, atlas, cap, limit) {
	const cfg = BONES[SUN];
	const sk = new sp.Skeleton(data);
	sk.setSkinByName(cfg.skin);
	sk.setToSetupPose();
	const names = new Set(sk.slots.map(slot => slot.attachment?.region?.name));
	for (const timeline of data.findAnimation(cfg.attack).timelines) {
		if (!timeline.attachmentNames) continue;
		for (const name of timeline.attachmentNames) {
			if (name) names.add(sk.getAttachment(timeline.slotIndex, name)?.region?.name);
		}
	}
	const rects = [];
	let area = 0;
	for (const page of atlas.pages) {
		const scale = Math.min(1, cap / Math.max(page.width, page.height));
		const width = Math.round(page.width * scale), height = Math.round(page.height * scale);
		page.source = { width, height, regions: [] };
		for (const r of atlas.regions) {
			if (r.page !== page || !names.has(r.name)) continue;
			const x = Math.max(0, Math.floor(r.u * width) - 1), y = Math.max(0, Math.floor(r.v * height) - 1);
			const w = Math.min(width, Math.ceil(r.u2 * width) + 1) - x;
			const h = Math.min(height, Math.ceil(r.v2 * height) + 1) - y;
			const rect = { r, x, y, w, h };
			page.source.regions.push(rect);
			rects.push(rect);
			area += w * h;
		}
	}
	// 由高到低沿行排入纹理。小显存设备按 WebGL 的上限分成多页。
	const width = Math.min(limit, Math.ceil(Math.sqrt(area * 1.09) / 64) * 64);
	const rows = [], sheets = [];
	let sheet;
	for (const rect of rects.sort((a, b) => b.h - a.h || b.w - a.w)) {
		const { w, h } = rect;
		if (w > width || h > limit) throw new Error("附件超过纹理上限");
		let row = rows.find(row => row.x + w <= width);
		if (!row) {
			if (!sheet || sheet.h + h > limit) {
				sheet = { w: 0, h: 0 };
				sheets.push(sheet);
			}
			row = { x: 0, y: sheet.h, sheet };
			rows.push(row);
			sheet.h += h;
		}
		rect.dest = row.sheet;
		rect.dx = row.x;
		rect.dy = row.y;
		row.x += w;
		row.sheet.w = Math.max(row.sheet.w, row.x);
	}
	return sheets;
}

async function sunAttackMaterials(renderer, token, entry, data, text, raw, textures, sources, verify) {
	await idleWork();
	verify();
	const { gl, sp, limit } = renderer;
	const atlas = new sp.TextureAtlas(text, page => textures.get(page));
	// 低性能档与原普通档的 896 / 672 图块一致，两侧各留一像素。
	const cap = token.low ? (token.mobile ? 670 : 894) : limit;
	if (!data) data = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(raw));
	const sheets = sunAttackLayout(sp, data, atlas, cap, limit);
	const fb = gl.createFramebuffer(), temp = gl.createTexture();
	const target = gl.TEXTURE_2D;
	try {
		if (!fb || !temp) throw new Error("无法创建临时纹理");
		for (const sheet of sheets) {
			sheet.tex = combinedSheet(gl, sheet.w, sheet.h);
			if (!sheet.tex) throw new Error("出框纹理分配失败");
		}
		// 各页共用一张临时纹理，避免重复分配和逐页等待 GPU 回读状态。
		const edge = Math.max(...atlas.pages.map(p => Math.max(p.source.width, p.source.height)));
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(target, temp);
		gl.texImage2D(target, 0, gl.RGBA, edge, edge, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
		try {
			gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, target, temp, 0);
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("纹理不可复制");
		} finally {
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		}
		const images = decodedPages(atlas.pages.filter(p => p.source.regions.length), async page => {
			verify();
			const blob = sources ? sources.get(page.name) : await request(entry.dir + "/" + page.name, "blob", token);
			verify();
			return decodePage(blob, page.source.width, page.source.height, false);
		});
		for await (const [page, img] of images) {
			const { width, height, regions } = page.source;
			await idleWork();
			verify();
			try {
				// 只在这一页上传期间绑定帧缓冲，绝不跨异步任务占用共享画布。
				gl.activeTexture(gl.TEXTURE0);
				gl.bindTexture(target, temp);
				gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
				gl.texSubImage2D(target, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
				gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
				for (const { r, x, y, w, h, dx, dy, dest } of regions) {
					dest.tex.bind();
					gl.copyTexSubImage2D(target, 0, dx, dy, x, y, w, h);
					r.u = (r.u * width + dx - x) / dest.w;
					r.v = (r.v * height + dy - y) / dest.h;
					r.u2 = (r.u2 * width + dx - x) / dest.w;
					r.v2 = (r.v2 * height + dy - y) / dest.h;
					r.texture = dest.tex;
				}
			} finally {
				gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			}
			delete page.source;
			sources?.delete(page.name);
		}
		await idleWork();
		verify();
		if (gl.getError() !== gl.NO_ERROR) throw new Error("出框贴图上传失败");
		const attack = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(raw));
		for (const sheet of sheets) entry.textures.push(sheet.tex);
		return { atlas, data: attack };
	} catch (error) {
		for (const sheet of sheets) sheet.tex?.dispose();
		throw error;
	} finally {
		gl.deleteFramebuffer(fb);
		gl.deleteTexture(temp);
		sources?.clear();
	}
}
async function readMaterials(entry, name, token, renderer) {
	const { sp, gl } = renderer;
	const prefix = entry.dir + "/" + name;
	const verify = () => {
		check(token);
		if (renderer !== core || entry.cancelled) throw new Error("材质已释放");
	};
	const [text, raw] = await Promise.all([
		request(entry.dir + "/" + entry.atlas + ".atlas", "text", token),
		request(prefix + ".skel", "arraybuffer", token),
	]);
	verify();
	const pages = [...text.matchAll(/^([^\s/\\]+\.(?:png|webp|jpe?g))\s*\r?\nsize:\s*(\d+),\s*(\d+)/gmi)];
	if (!pages.length) throw new Error("图集缺少尺寸 " + prefix);
	const textures = new Map();
	// 孙寒华出框只需原图尺寸和攻击附件，跳过十四页待机缩图。
	if (token.attackOnly) {
		for (const [, page, width, height] of pages) {
			const size = { width: +width, height: +height };
			textures.set(page, { getImage: () => size, setFilters() {}, setWraps() {} });
		}
		return sunAttackMaterials(renderer, token, entry, null, text, raw, textures, null, verify);
	}
	const pma = entry.dir === BONES[PUNI].dir;
	// 复用本次已读取的源文件。武将页和其他角色不加载出框材质。
	const sources = entry.dir === BONES[SUN].dir && entry.atlas === BONES[SUN].name ? new Map() : null;
	// 预览和电脑端待机使用同一张图集。多页的对局图集仍受原有的显存上限约束。
	const cap = Math.min(renderer.limit,
		entry.atlas !== name ? (token.low ? 1920 : token.mobile ? 2496 : 3232)
		: pma ? (token.low ? 1344 : 1688)
		: pages.length === 1 ? (token.low ? 896 : token.mobile ? 1280 : 1800)
		: token.low ? 512 : token.mobile ? 672 : 896);
	let sheet;
	const side = Math.ceil(Math.sqrt(pages.length)), cell = Math.min(cap, Math.floor(renderer.limit / side));
	if (!pma && pages.length > 1 && cell >= 512 && !/^repeat: (?!none)/mi.test(text)) {
		await idleWork();
		verify();
		sheet = combinedSheet(gl, cell * side);
		if (sheet) entry.textures.push(sheet);
	}
	const images = decodedPages(pages, async ([, page, w, h]) => {
		verify();
		const ratio = Math.min(1, (sheet ? cell - 2 : cap) / Math.max(+w, +h));
		const blob = await request(entry.dir + "/" + page, "blob", token);
		sources?.set(page, blob);
		verify();
		return decodePage(blob, Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)), pma);
	});
	for await (const [[, page, w, h], source] of images) {
		const size = { width: +w, height: +h };
		if (pages.length > 1) await idleWork();
		verify();
		gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, pma);
		if (sheet) {
			const x = 1 + (textures.size % side) * cell;
			const y = 1 + Math.floor(textures.size / side) * cell;
			sheet.bind();
			gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, source);
			textures.set(page, {
				x, y, w: source.width, h: source.height,
				getImage: () => size, setFilters() {}, setWraps() {},
			});
			continue;
		}
		const tex = new sp.webgl.GLTexture(gl, source);
		entry.textures.push(tex);
		// 释放上传用的临时位图。上下文丢失时会整套重建。
		tex._image = size;
		textures.set(page, tex);
	}
	await idleWork();
	verify();
	const atlas = new sp.TextureAtlas(text, path => textures.get(path));
	if (sheet) {
		for (const r of atlas.regions) {
			const { x, y, w, h } = r.texture;
			r.u = (x + r.u * w) / sheet.edge;
			r.u2 = (x + r.u2 * w) / sheet.edge;
			r.v = (y + r.v * h) / sheet.edge;
			r.v2 = (y + r.v2 * h) / sheet.edge;
			r.texture = sheet;
		}
		for (const p of atlas.pages) p.texture = sheet;
	}
	const data = new sp.SkeletonBinary(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(raw));
	const result = { atlas, data };
	if (sources) {
		result.attack = sunAttackMaterials(renderer, token, entry, data, text, raw, textures, sources, verify).catch(error => {
			// 设备纹理内存不足时仍可用原有对局材质播放。
			if (valid(token) && !entry.cancelled) console.warn("[朔夜·骨骼] 孙寒华出框沿用头像材质", error);
			return null;
		});
	}
	return result;
}
function getMaterials(cfg, name, token, renderer, atlas = name, preload = false) {
	const key = cfg.dir + "/" + atlas;
	const cached = materialCache.get(key);
	if (cached) {
		if (!preload) cached.preload = false;
		return cached.promise;
	}
	const entry = { dir: cfg.dir, atlas, textures: [], cancelled: false, preload };
	materialCache.set(key, entry);
	entry.promise = readMaterials(entry, name, token, renderer).catch(error => {
		if (materialCache.get(key) === entry) materialCache.delete(key);
		const retry = !entry.preload && atlas !== name && !entry.cancelled && valid(token) && renderer === core;
		freeTextures(entry);
		// 老版本资源不完整时继续沿用原图集，避免反复请求。
		if (retry) {
			token.noPreview = true;
			return getMaterials(cfg, name, token, renderer);
		}
		throw error;
	});
	return entry.promise;
}
async function prepareDesktopPreviews(token) {
	if (!DESKTOP_CLIENT || !token || token.preparing || token.previewUntil > performance.now() ||
		token.noPreview || !canPlay() || (!IN_WORKER && !lib.config?.characters?.includes("shuoye"))) return;
	if (!IN_WORKER) startRenderer(token);
	if (token.worker) return token.worker.postMessage({ type: "warm" });
	// 客户端启动后尽早利用空闲时间。只创建预览材质，不挂隐藏头像、不启动动画循环。
	let done;
	token.preparing = new Promise(resolve => { done = resolve; });
	try {
		const sp = await loadRuntime(token);
		await idleWork();
		if (!valid(token) || !canPlay() || token.noPreview || live.size) return;
		const renderer = ensureCore(sp);
		token.previewUntil = performance.now() + PREVIEW_TTL;
		const sun = BONES[SUN], puni = BONES[PUNI];
		const loaded = await Promise.allSettled([
			getMaterials(sun, sun.name, token, renderer, sun.menuAtlas, true),
			getMaterials(sun, sun.bg.name, token, renderer, sun.bg.name, true),
			getMaterials(puni, puni.name, token, renderer, puni.name, true),
		]);
		// 驱动可能到首个 draw 才编译着色器。已有角色在画时无需额外提交。
		await idleWork();
		if (!valid(token) || renderer !== core || live.size || !canPlay() || loaded[0].status !== "fulfilled") return;
		const { sk, state, mvp } = setup(sp, loaded[0].value, sun.skin, sun.idle);
		state.apply(sk);
		sk.updateWorldTransform();
		beginDraw(32, 32);
		const { x0, y0, x1, y1 } = sun.box;
		mvp.ortho2d(x0, y0, x1 - x0, y1 - y0);
		drawLayer(mvp, sk, false);
		renderer.gl.flush();
		await idleWork();
	} catch {
		// 预加载失败不锁死本局。真正打开界面时仍可按原路径重试。
		if (valid(token) && !core && !mounted.size) {
			runtimePromise = null;
			token.noGL = false;
		}
	} finally {
		token.preparing = null;
		done();
		if (valid(token) && token.previewUntil) releaseLater();
	}
}
async function createInstance(cfg, canvas, menu = false) {
	const token = session;
	check(token);
	if (!IN_WORKER) startRenderer(token);
	if (token.worker) {
		return new Promise(resolve => {
			try { new DesktopView(token, cfg, canvas, menu, resolve); }
			catch (error) { resolve(null); recoverRenderer(token, error); }
		});
	}
	const sp = await loadRuntime(token);
	if (!core) await idleWork();
	check(token);
	const renderer = ensureCore(sp);
	const [materials, bg] = await Promise.all([
		getMaterials(cfg, cfg.name, token, renderer, mainAtlas(cfg, menu, token)),
		cfg.bg ? getMaterials(cfg, cfg.bg.name, token, renderer) : null,
	]);
	if (menu && token.preparing && !live.size) {
		// 首屏同时加载时，避免先出现的谱尼被另一张大图上传打断。慢盘或缺图不长等。
		let timeout;
		await Promise.race([token.preparing, new Promise(resolve => { timeout = setTimeout(resolve, 250); })]);
		clearTimeout(timeout);
	}
	const attack = cfg.full && materials.attack ? await materials.attack : null;
	check(token);
	if (core !== renderer || (!IN_WORKER && !canvas.isConnected)) return null;
	return new BoneInstance(sp, cfg, attack || materials, canvas, bg, menu);
}

/** 每个武将的骨骼参数 */
const BONES = {
	shuoye_puni: {
		dir: SPINE_ROOT + "/puni",
		name: "XingXiang",
		idle: "DaiJi",
		idleSpeed: 1.5,
		attack: "GongJi",
		entrance: "ChuChang",
		// 按牌框高度取景，以待机时双眼的中点为中线，允许触须和下缘封印自然出框。
		box: { x0: -172, x1: 188, y0: -216, y1: 236 },
		fitMode: "height",
		avScale: 1.46, offsetX: 0, offsetY: .005,
		// 资料卡留出冠冕和下缘封印的起伏空间，选将与牌桌仍用近景。
		detailScale: .98,
		puni: true,
	},
	shuoye_sunhanhua: {
		dir: SPINE_ROOT + "/sunhanhua",
		name: "XingXiang",
		// 菜单和电脑端牌桌待机共用：从原图无损打包 skin_1 的初始附件和 DaiJi 全部换图关键帧，
		// 共 274 个区域。沿用 XingXiang.skel，攻击等其他动作必须读取完整图集。
		menuAtlas: "DaiJi",
		idle: "DaiJi",
		idleSpeed: 1.5,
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

// 普通杀只播牌框内的短动作，魔闪光、千烈和降临单独出框。
const SHORT = {
	sha: ["PuSha", 580, 2],
	hurt: ["ShouJi", 650, 3],
	gate: ["ShengTang", 1320, 4],
	rebirth: ["LunHui", 1610, 5],
	seal: ["FengYin", 810, 1],
	swap: ["FengYin", 810, 1],
};
const MARKS = [["aL"], ["bL"], ["cL"], ["dL", "dR"], ["cR"], ["bR"], ["aR"]];
const MARK_COLOR = ["#9a87ff", "#ff692e", "#ff4962", "#56f8bd", "#ba8bff", "#70dbff", "#fff4c0"];
const clamp = x => Math.max(0, Math.min(1, x));
function envelope(t, a, b) {
	return Math.min(clamp(t / a), clamp((1 - t) / (1 - b)));
}
function setup(sp, materials, skin, clip) {
	const sk = new sp.Skeleton(materials.data);
	if (skin) sk.setSkinByName(skin);
	sk.setToSetupPose();
	sk.updateWorldTransform();
	const state = new sp.AnimationState(new sp.AnimationStateData(materials.data));
	state.setAnimation(0, clip, true);
	return { sk, state, mvp: new sp.webgl.Matrix4() };
}
function pose(sp, sk, clip, t, alpha = 1) {
	const anim = sk.data.findAnimation(clip);
	if (anim) anim.apply(sk, -1, clamp(t) * anim.duration, false, null, alpha,
		alpha === 1 ? sp.MixPose.setup : sp.MixPose.current, sp.MixDirection.in);
}
function measureView(view, starting) {
	if (view.flight) {
		view.cssW = view.cssH = view.flight.size;
		view.lastMeasure = performance.now();
		return;
	}
	const box = view.canvas.parentElement;
	// 电脑端弹窗从半尺寸放大。入场按布局尺寸绘制，动画结束再校准自定义缩放。
	if (DESKTOP_CLIENT && view.surface && (starting || view.settleAt)) {
		const zoom = box.currentCSSZoom || 1;
		view.cssW = Math.round(box.offsetWidth * zoom);
		view.cssH = Math.round(box.offsetHeight * zoom);
	} else {
		const r = box.getBoundingClientRect();
		view.cssW = Math.round(r.width);
		view.cssH = Math.round(r.height);
	}
	view.lastMeasure = performance.now();
}
class BoneInstance {
	constructor(sp, cfg, materials, canvas, bg, menu) {
		this.sp = sp;
		this.cfg = cfg;
		this.isSun = cfg.dir === BONES[SUN].dir;
		this.canvas = canvas;
		// 牌桌头像和出框共用 GL 画布，按头像范围复制，避免同时传递多张全屏位图。
		if (core.canvas.transferToImageBitmap && (!DESKTOP_CLIENT || cfg.full || (menu && !IN_WORKER))) {
			try { this.bitmap = canvas.getContext("bitmaprenderer"); } catch {}
		}
		if (!this.bitmap) this.ctx = canvas.getContext("2d");
		if (!this.bitmap && !this.ctx) throw new Error("无法创建头像画布");
		this.main = setup(sp, materials, cfg.skin, cfg.idle);
		if (cfg.puni && !cfg.full) this.main.gaze = this.main.sk.findBone("gaze");
		if (bg) {
			const b = this.bg = setup(sp, bg, null, cfg.bg.clip);
			const off = new sp.Vector2(), size = new sp.Vector2();
			b.sk.getBounds(off, size, []);
			b.box = { x0: off.x, y0: off.y, x1: off.x + size.x, y1: off.y + size.y };
		}
		this.cssW = this.cssH = this.lastTime = this.lastMeasure = this.next = 0;
		this.action = null;
		this.seal = null;
		this.fail = e => { warnOnce("绘制失败", e); this.dispose(); };
		if (!IN_WORKER && typeof ResizeObserver !== "undefined") {
			this.resize = new ResizeObserver(() => {
				if (this.disposed || !live.has(this)) return;
				this.measure();
			});
			this.resize.observe(canvas.parentElement);
		}
	}
	measure(starting = false) {
		measureView(this, starting);
	}
	start() {
		if (this.disposed || !canPlay()) return;
		if (!live.has(this)) {
			this.lastTime = 0;
			if (!IN_WORKER) this.measure(true);
			// 原生界面入场有 300～500ms 的 transform 缩放，ResizeObserver 不报告它。
			if (!IN_WORKER && this.surface) this.settleAt = this.lastMeasure + (DESKTOP_CLIENT ? 550 : 360);
			live.add(this);
		}
		this.next = 0;
		schedule();
	}
	stop() {
		const running = live.delete(this);
		if (running && DESKTOP_CLIENT && (this.detail || this.cfg.full) && core && !full && !flight) {
			// 资料大图或出框结束后，下一张小立绘就能收回大缓冲。
			core.wide = core.tall = -Infinity;
		}
		if (!live.size) stopTick();
	}
	dispose() {
		if (this.disposed) return;
		this.disposed = true;
		this.stop();
		this.resize?.disconnect();
		this.canvas.width = this.canvas.height = 1;
		if (!IN_WORKER) this.glow?.remove();
		this.bg = this.main = this.ctx = this.bitmap = this.glow = null;
	}
	react(key, value) {
		const recipe = SHORT[key];
		if (!recipe) return;
		const now = performance.now();
		if (key === "seal") {
			const index = value % 10;
			this.seal = MARKS[index] ? { index, time: now } : null;
			if (!this.seal && this.glow) {
				if (!IN_WORKER) this.glow.remove();
				this.glow = null;
			}
		}
		const [clip, length, priority] = recipe;
		const prev = this.action;
		if (prev && (prev.priority > priority && now < prev.time + prev.length * .73 ||
			prev.clip === clip && now - prev.time < 160)) return;
		this.action = { clip, length, priority, time: now };
		this.next = 0;
		if (live.has(this)) schedule();
	}
	advance(dt, now) {
		const { main, bg, sp, action } = this;
		if (bg) {
			bg.state.update(dt);
			bg.state.apply(bg.sk);
			bg.sk.opacity = 1;
			bg.sk.updateWorldTransform();
		}
		if (this.cfg.puni) main.sk.setToSetupPose();
		main.state.update(dt);
		main.state.apply(main.sk);
		main.sk.opacity = 1;
		if (this.flight) {
			const { clip, progress, weight } = this.flight;
			pose(sp, main.sk, clip, progress, weight);
		} else if (action) {
			const t = (now - action.time) / action.length;
			if (t >= 1) this.action = null;
			else {
				pose(sp, main.sk, action.clip, t, envelope(t, .09, .86));
				if (action.clip === "LunHui") {
					const fade = Math.max(0, Math.min(1, (t - .05) / .24, (.71 - t) / .24));
					for (const slot of main.sk.slots) {
						if (!/^[abcd][LR]$/.test(slot.data.name)) slot.color.a *= 1 - fade * .96;
					}
				}
			}
		}
		main.sk.updateWorldTransform();
	}
	project(layer, cfg, box, w, h, cover) {
		const bw = Math.max(box.x1 - box.x0, 1), bh = Math.max(box.y1 - box.y0, 1);
		const zoom = (this.detail && cfg.detailScale) || cfg.avScale || 1;
		const scale = (cover ? Math.max(w / bw, h / bh) : cfg.fitMode === "width" ?
			w / bw : cfg.fitMode === "height" ? h / bh : Math.min(w / bw, h / bh)) * zoom;
		// 牌框跟随双眼中点的小幅位移。突进超过待机范围时，保留动作本身的横移。
		let center = (box.x0 + box.x1) * .5;
		if (layer.gaze) center += Math.max(-8, Math.min(8, (layer.gaze.worldX - center) * .9));
		const x = w * (.5 + (cfg.offsetX || 0)) - scale * center;
		const y = h * (.5 - (cfg.offsetY || 0)) - scale * ((box.y0 + box.y1) * .5);
		layer.mvp.ortho2d(0, 0, w, h);
		layer.mvp.translate(x, y, 0);
		layer.mvp.scale(scale, scale, 0);
		layer.x = x;
		layer.y = y;
		layer.scale = scale;
		drawLayer(layer.mvp, layer.sk, !!cfg.puni);
	}
	lightSeal(now, w, h) {
		const { index, time } = this.seal;
		const t = (now - time) / 810;
		if (t >= 1) {
			if (IN_WORKER) self.postMessage({ type: "sealEnd", id: this.id, sealId: this.sealId });
			else this.glow?.remove();
			this.glow = this.seal = null;
			return;
		}
		const { main, canvas } = this;
		if (!this.glow) {
			if (IN_WORKER) return;
			this.glow = makeGlow(canvas);
		}
		if (this.glow.width !== w) this.glow.width = w;
		if (this.glow.height !== h) this.glow.height = h;
		const ctx = this.glow.getContext("2d");
		if (!ctx) return;
		ctx.clearRect(0, 0, w, h);
		const radius = main.scale * (22 + 20 * clamp(t * 2));
		ctx.save();
		ctx.globalAlpha = .88 * Math.sin(Math.PI * clamp(t));
		ctx.globalCompositeOperation = "lighter";
		for (const id of MARKS[index]) {
			const bone = main.sk.findBone(id);
			const x = main.x + bone.worldX * main.scale;
			const y = h - main.y - bone.worldY * main.scale;
			const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
			g.addColorStop(0, "#ffffef");
			g.addColorStop(.33, MARK_COLOR[index]);
			g.addColorStop(1, MARK_COLOR[index] + "00");
			ctx.fillStyle = g;
			ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
		}
		ctx.restore();
	}
	frame(now) {
		const { canvas, cfg, bg, main, ctx } = this;
		if (!IN_WORKER && !canvas.isConnected) { this.fail(); return; }
		if (this.flight && !updateFlight(this.flight, now)) return;
		const active = cfg.full || this.action || this.seal;
		// 电脑端选将、武将列表和详情最高 120 帧，牌桌、出框和移动端仍为 60 帧。
		const step = this.fastPreview ? PREVIEW_STEP : TABLE_STEP;
		this.next = (this.next && now - this.next < step ? this.next : now) + step;
		// 补帧刚画完时，排队的刷新时间戳可能更早。留出间隔，防止立刻再画一遍。
		if (DESKTOP_CLIENT && now - core.extraRefreshAt < 250) this.next = Math.max(this.next, now + step / 2);
		if ((this.settleAt && now >= this.settleAt) || (!IN_WORKER && !this.resize && now - this.lastMeasure > 1200)) {
			this.settleAt = 0;
			this.measure();
		}
		if (this.cssW < 2 || this.cssH < 2) return;
		// 详情单独按屏幕密度超采样，小头像和出框动作各用自己的像素预算。
		const dpr = (IN_WORKER ? this.dpr : window.devicePixelRatio) || 1;
		const sunAttack = this.isSun && cfg.full;
		const original = sunAttack && !session.low;
		// 孙寒华出框按原版屏幕密度绘制。低性能模式使用此前普通档的像素预算。
		const maxEdge = original ? Math.min(4096, core.limit) : MAXBUF;
		const cap = this.detail ? (session.low ? 2 : Math.max(2, Math.min(3, dpr * 1.6)))
			: this.surface ? (session.low ? 1.35 : Math.max(1.65, Math.min(2, dpr * 1.25)))
			: cfg.full ? (session.mobile ? 1 : original ? 1.5 : 1.25) : (session.low ? 1 : session.mobile ? 1.25 : 1.55);
		const budget = this.detail ? (session.low ? 410000 : session.mobile ? 600000 : 860000)
			: original ? Infinity
			: cfg.full ? (session.low && !sunAttack ? 280000 : session.mobile ? 420000 : 780000)
			: session.low ? 78000 : session.mobile ? 125000 : 216000;
		const ratio = Math.min(cfg.full ? Math.min(cap, Math.max(dpr, 1)) : cap,
			Math.sqrt(budget / (this.cssW * this.cssH)), maxEdge / this.cssW, maxEdge / this.cssH);
		const w = Math.max(2, Math.round(this.cssW * ratio)), h = Math.max(2, Math.round(this.cssH * ratio));
		const dt = this.lastTime ? Math.max(0, Math.min(this.isSun ? .1 : .18, (now - this.lastTime) / 1000)) : 0;
		this.lastTime = now;
		// 待机人物与背景同步变速，出框和框内动作沿用原速。
		this.advance(active ? dt : dt * (cfg.idleSpeed ?? 1), now);
		beginDraw(w, h);
		if (bg) this.project(bg, cfg.bg, cfg.bg.box || bg.box, w, h, true);
		this.project(main, cfg, cfg.box, w, h, false);
		if (this.bitmap) {
			const buffer = core.canvas;
			if (canvas.width !== buffer.width || canvas.height !== buffer.height || this.outW !== w || this.outH !== h) {
				canvas.width = buffer.width;
				canvas.height = buffer.height;
				this.outW = w;
				this.outH = h;
				const width = 100 * buffer.width / w, height = 100 * buffer.height / h;
				if (IN_WORKER) self.postMessage({ id: this.id, type: "size", width, height });
				else setOutputSize(canvas, width, height);
			}
			this.bitmap.transferFromImageBitmap(buffer.transferToImageBitmap());
		} else {
			if (canvas.width !== w) canvas.width = w;
			if (canvas.height !== h) canvas.height = h;
			ctx.clearRect(0, 0, w, h);
			ctx.drawImage(core.canvas, 0, 0, w, h, 0, 0, w, h);
			this.outW = w;
			this.outH = h;
		}
		if (this.seal) this.lightSeal(now, w, h);
		if (this.onFirstFrame) {
			const done = this.onFirstFrame;
			this.onFirstFrame = null;
			done();
		}
	}
}

/* ---------------- 电脑端：立绘共享绘制线程，孙寒华出框按需单独加载 ---------------- */
// 每个画布只交接一次。主线程管理可见性、位置和音效，逐帧计算与提交都留在绘制线程。
let noWorker = false;
function startRenderer(token) {
	if (!DESKTOP_CLIENT || noWorker || token.worker || typeof Worker !== "function" || typeof OffscreenCanvas === "undefined" ||
		!HTMLCanvasElement.prototype.transferControlToOffscreen) return;
	try {
		token.views = new Map();
		token.serial = 0;
		token.worker = openRenderer(token, false);
	} catch {
		noWorker = true;
	}
}
function openRenderer(token, attackOnly) {
	const assetURL = new URL(lib.assetURL || ".", document.baseURI).href;
	const worker = new Worker(import.meta.url, { type: "module", name: attackOnly ? "孙寒华出框" : "朔夜骨骼" });
	const active = () => valid(token) && (worker === token.worker || worker === token.attackWorker);
	worker.onerror = worker.onmessageerror = event => {
		if (!active()) return;
		event.preventDefault();
		recoverRenderer(token, event.message);
	};
	worker.onmessage = ({ data }) => {
		if (!active()) return;
		if (data.type === "error") return recoverRenderer(token, data.error);
		if (data.type === "ready") { clearTimeout(worker.starting); return; }
		const view = token.views.get(data.id);
		if (!view) return;
		if (data.type === "loaded") view.ready(view);
		if (data.type === "first") {
			view.onFirstFrame?.();
			view.onFirstFrame = null;
		}
		if (data.type === "done") view.onComplete?.();
		if (data.type === "sealEnd" && view.sealId === data.sealId) {
			view.glow?.remove();
			view.glow = null;
		}
		if (data.type === "size") setOutputSize(view.canvas, data.width, data.height);
	};
	worker.starting = setTimeout(() => { if (active()) recoverRenderer(token); }, 5000);
	worker.postMessage({ type: "init", assetURL,
		mobile: token.mobile, low: token.low, hidden: document.hidden, attackOnly });
	return worker;
}
function closeWorker(worker) {
	if (!worker) return;
	clearTimeout(worker.starting);
	worker.terminate();
}
function closeRenderer(token) {
	closeWorker(token.worker);
	closeWorker(token.attackWorker);
	token.worker = token.attackWorker = null;
	for (const view of token.views.values()) view.ready(null);
	token.views.clear();
}

function recoverRenderer(token, error) {
	// 转交后的原画布不能再创建上下文。整批换回本地画布，本局不再重试。
	if (!valid(token) || noWorker) return;
	noWorker = true;
	warnOnce("独立绘制不可用，已切换本地绘制", error);
	shutdown();
	setEnabled(true);
	prepareDesktopPreviews(session);
}
function setOutputSize(canvas, width, height) {
	canvas.style.width = width + "%";
	canvas.style.height = height + "%";
}
function makeGlow(canvas) {
	const el = document.createElement("canvas");
	el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;";
	canvas.parentElement.appendChild(el);
	return el;
}
class DesktopView {
	constructor(token, cfg, canvas, menu, ready) {
		this.cfg = cfg;
		this.canvas = canvas;
		this.isSun = cfg.dir === BONES[SUN].dir;
		this.token = token;
		// 只有孙寒华真正上场才准备大招。单独上传十四页原图，避免打断两人的待机动作。
		this.usesAttack = this.isSun && !menu;
		if (this.usesAttack) token.attackWorker ||= openRenderer(token, true);
		this.worker = this.isSun && cfg.full ? token.attackWorker : token.worker;
		this.id = ++token.serial;
		this.sealId = 0;
		this.ready = ready;
		token.views.set(this.id, this);
		const output = canvas.transferControlToOffscreen();
		this.send("create", { cfg, canvas: output, menu }, [output]);
	}
	send(type, args, transfer) {
		if (valid(this.token)) this.worker.postMessage({ id: this.id, type, ...args }, transfer);
	}
	measure(starting = false) {
		if (!live.has(this)) return;
		measureView(this, starting);
		this.send("measure", { width: this.cssW, height: this.cssH, dpr: devicePixelRatio });
	}
	start() {
		if (this.disposed || !canPlay() || live.has(this)) return;
		live.add(this);
		this.measure(true);
		if (this.surface) {
			this.settleAt = setTimeout(() => { this.settleAt = 0; this.measure(); }, 550);
		}
		if (!this.flight && typeof ResizeObserver !== "undefined") {
			this.resize ||= new ResizeObserver(() => this.measure());
			this.resize.observe(this.canvas.parentElement);
		}
		const f = this.flight;
		if (f) {
			this.onComplete = () => endFlight(f);
			this.onFirstFrame = () => {
				if (flight !== f) return;
				f.started = true;
				f.state.inst?.stop();
				animateFlight(f);
			};
		}
		this.send("start", { surface: this.surface, detail: this.detail, fastPreview: this.fastPreview,
			flight: f && { key: f.key, clip: f.clip, length: f.length, start: f.start + performance.timeOrigin, owner: f.state.inst?.id } });
	}
	stop() {
		if (!live.delete(this)) return;
		clearTimeout(this.settleAt);
		this.settleAt = 0;
		this.resize?.disconnect();
		this.send("stop");
	}
	dispose() {
		if (this.disposed) return;
		this.disposed = true;
		this.stop();
		this.glow?.remove();
		this.send("dispose");
		this.token.views.delete(this.id);
		if (this.usesAttack && this.token.attackWorker && ![...this.token.views.values()].some(v => v.usesAttack)) {
			closeWorker(this.token.attackWorker);
			this.token.attackWorker = null;
		}
	}
	react(key, value) {
		if (key === "seal") {
			this.glow?.remove();
			this.glow = null;
			if (MARKS[value % 10]) {
				this.glow = makeGlow(this.canvas);
				const glow = this.glow.transferControlToOffscreen();
				this.send("react", { key, value, glow, sealId: ++this.sealId }, [glow]);
				return;
			}
		}
		this.send("react", { key, value });
	}
}
// 四个区间与 updateFlight 使用同一条平滑曲线。由合成器移动外层，主线程忙时也不会定在原地。
function animateFlight(item) {
	const { stage, start, length, key, initial, state } = item;
	const [up, back] = flightTiming(key);
	const rest = "translate3d(" + (item.fromX - item.x) + "px," + (item.fromY - item.y) + "px,0) scale(" + initial + ")";
	const easing = "cubic-bezier(.333333333,0,.666666667,1)";
	const animate = (node, prop, a, b, rise, fall) => node.animate([
		{ [prop]: a, offset: 0, easing }, { [prop]: b, offset: rise },
		{ [prop]: b, offset: 1 - fall, easing }, { [prop]: a, offset: 1 },
	], { duration: length, delay: start - performance.now(), fill: "both" });
	item.motion = [
		animate(stage, "transform", rest, "translate3d(0,0,0) scale(1)", up, back),
		animate(stage, "opacity", 0, 1, .076, .089),
	];
	if (state.canvas) item.motion.push(animate(state.canvas, "opacity", 1, 0, .076, .089));
}


function rendererFailed(error) {
	self.postMessage({ type: "error", error: String(error?.message || error || "WebGL") });
}
async function renderMessage({ data: msg }) {
	const { type, id } = msg;
	if (type === "init") {
		if (!self.requestAnimationFrame || !self.createImageBitmap) throw new Error("缺少离屏绘制接口");
		session = { ...msg, signal: new AbortController().signal };
		self.postMessage({ type: "ready" });
		if (msg.attackOnly) {
			const cfg = BONES[SUN], sp = await loadRuntime(session);
			await getMaterials(cfg, cfg.name, session, ensureCore(sp));
		}
		return;
	}
	if (type === "warm") return prepareDesktopPreviews(session);
	if (type === "hidden") {
		session.hidden = msg.hidden;
		if (session.hidden) stopTick();
		return;
	}
	if (type === "tune") {
		for (const { inst } of mounted.values()) {
			if (inst?.isSun && !inst.cfg.full) inst.cfg = msg.cfg;
		}
		return;
	}
	if (type === "create") {
		const { cfg, canvas, menu } = msg;
		const state = { cfg, player: !menu && !cfg.full, loading: true };
		mounted.set(id, state);
		const inst = state.inst = await createInstance(cfg, canvas, menu);
		state.loading = false;
		inst.id = id;
		inst.fail = rendererFailed;
		inst.onFirstFrame = () => self.postMessage({ id, type: "first" });
		self.postMessage({ id, type: "loaded" });
		return;
	}
	const inst = mounted.get(id)?.inst;
	if (!inst) return;
	switch (type) {
		case "measure":
			inst.cssW = msg.width;
			inst.cssH = msg.height;
			inst.dpr = msg.dpr;
			break;
		case "start": {
			inst.surface = msg.surface;
			inst.detail = msg.detail;
			inst.fastPreview = msg.fastPreview;
			if (msg.flight) {
				flight = inst.flight = { ...msg.flight, inst, start: msg.flight.start - performance.timeOrigin };
			} else if (inst.cfg.full) {
				full = { inst };
				inst.main.state.addListener({ complete: () => queueMicrotask(() => finishRender(inst)) });
				inst.main.state.setAnimation(0, inst.cfg.attack, false);
			}
			inst.start();
			break;
		}
		case "stop": inst.stop(); break;
		case "react":
			if (msg.key === "seal") {
				inst.glow = msg.glow;
				inst.sealId = msg.sealId;
			}
			inst.react(msg.key, msg.value);
			break;
		case "dispose":
			if (inst.surface && session.previewUntil) session.previewUntil = performance.now() + PREVIEW_TTL;
			if (full?.inst === inst) full = null;
			if (flight?.inst === inst) flight = null;
			inst.dispose();
			if (session.attackOnly && core) core.canvas.width = core.canvas.height = 8;
			mounted.delete(id);
			releaseLater();
			break;
	}
}
function finishRender(inst) {
	if (full?.inst === inst) full = null;
	if (flight?.inst === inst) flight = null;
	inst.stop();
	self.postMessage({ type: "done", id: inst.id });
}
function renderFlight(item, now) {
	const t = (now - item.start) / item.length;
	if (t >= 1 || item !== flight) { finishRender(item.inst); return false; }
	if (t < 0) { item.inst.next = item.start; return false; }
	if (!item.started) {
		item.started = true;
		const owner = mounted.get(item.owner)?.inst;
		const idle = owner?.main?.state.getCurrent(0);
		if (idle) item.inst.main.state.getCurrent(0).trackTime = idle.trackTime;
		owner?.stop();
	}
	return sampleFlight(item, t);
}
if (IN_WORKER) self.onmessage = event => renderMessage(event).catch(rendererFailed);

/* ---------------- 头像与选将页 ---------------- */
const surfaceSelector = '[style*="shuoye_sunhanhua."],[style*="shuoye_puni."],img[src*="shuoye_sunhanhua."],img[src*="shuoye_puni."]';
function surfaceId(node) {
	const url = node.tagName === "IMG" ? node.getAttribute("src") : node.style?.backgroundImage;
	return /(?:^|[\/"'])(shuoye_puni|shuoye_sunhanhua)\.(?:jpe?g|png|webp)(?:[?#"')]|$)/i.exec(url || "")?.[1];
}
function playerId(p, sub) {
	return sub ? p.name2 : p.name1 || p.name;
}
function revealed(p, sub) {
	const list = p.classList, suffix = sub ? "2" : "";
	return p.isConnected && !list.contains("dead") && !list.contains("out") &&
		!list.contains("unseen" + suffix) && !list.contains("unseen" + suffix + "_v");
}
function ownerOf(p, id) {
	if (!p?.node) return null;
	const sub = playerId(p, false) !== id;
	if (playerId(p, sub) !== id || !revealed(p, sub)) return null;
	return sub ? p.node.avatar2 : p.node.avatar;
}
function visible(state) {
	if (!canPlay() || !state.seen || !state.host.isConnected) return false;
	const p = state.player;
	if (p && (!revealed(p, state.sub) || playerId(p, state.sub) !== state.id)) return false;
	for (const el of state.visibilityNodes) {
		if (el.hidden || el.classList.contains("hidden") || el.style.display === "none" || el.style.visibility === "hidden") return false;
		if (!p && DESKTOP_CLIENT && el.classList.contains("removing")) return false;
		if (!p && (el.style.opacity === "0" || el.classList.contains("menupaused") || el.classList.contains("nodisplay"))) return false;
	}
	return true;
}
function foreground(p, id) {
	const host = ownerOf(p, id);
	if (!host || !canPlay()) return null;
	refreshProfile();
	const state = mount(host, id, p, host === p.node.avatar2);
	// 开局技能可能早于首次可见性回调。只在还没有观察结果时同步确认一次。
	if (state && state.seen === null) {
		const r = host.getBoundingClientRect();
		state.seen = r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight;
	}
	return state;
}
// 只在谱尼的资料卡里切换。底图继承引擎的原立绘，不调用换肤、不存档、不发联机事件。
function addPortraitToggle(s) {
	if (!s.detail || !s.cfg.puni || s.toggle) return;
	const art = s.art = document.createElement("span");
	art.className = "shuoye-portrait-original";
	art.setAttribute("role", "img");
	art.setAttribute("aria-label", "谱尼原立绘");
	art.style.cssText = "position:absolute;inset:0;z-index:1;display:none;pointer-events:none;border-radius:inherit;" +
		"background:rgba(12,15,22,.55) center/contain no-repeat;background-image:inherit;background-size:contain,0 0;backdrop-filter:blur(8px);";
	const button = s.toggle = document.createElement("button");
	button.type = "button";
	button.className = "shuoye-portrait-toggle";
	button.setAttribute("aria-label", "谱尼原立绘");
	button.style.cssText = "position:absolute;top:7px;right:7px;z-index:3;cursor:pointer;pointer-events:auto;touch-action:manipulation;" +
		"color:#fff1c9;border:1px solid #eac987b8;border-radius:6px;background:linear-gradient(#24344aeb,#101829ed);" +
		"padding:4px 9px;font:600 13px/18px 'Microsoft YaHei',sans-serif;letter-spacing:1px;text-shadow:0 1px 2px #000;" +
		"box-shadow:0 1px 5px #0007,inset 0 0 0 1px #fff1;";
	const update = () => {
		art.style.display = s.original ? "block" : "none";
		button.textContent = s.original ? "骨骼立绘" : "原立绘";
		button.title = s.original ? "切回高清骨骼立绘" : "查看完整原立绘";
		button.setAttribute("aria-pressed", String(!!s.original));
	};
	button.addEventListener("touchend", e => e.stopPropagation());
	button.addEventListener("click", e => {
		e.stopPropagation();
		if (s.toggle !== button) return;
		s.original = !s.original;
		update();
		sync(s);
	});
	update();
	s.host.append(art, button);
	if (s.original) sync(s);
}
function dropView(s) {
	if (s.inst && !s.player && session?.previewUntil) session.previewUntil = performance.now() + PREVIEW_TTL;
	if (full?.state === s) endAttack();
	if (s.effect) s.effect.close();
	if (s.inst) {
		s.inst.dispose();
		s.inst = null;
	}
	s.pending = null;
	s.toggle?.remove();
	s.art?.remove();
	s.toggle = s.art = null;
	s.box?.remove();
	s.box = s.canvas = null;
	if (s.positioned && s.host.style.position === "relative") s.host.style.position = s.previousPosition;
	s.positioned = false;
	if (s.isolated && s.host.style.isolation === "isolate") s.host.style.isolation = s.previousIsolation;
	s.isolated = false;
	if (s.player?.__shuoyeBone === s) delete s.player.__shuoyeBone;
	releaseLater();
}
function unmount(s) {
	if (!s || mounted.get(s.host) !== s) return;
	mounted.delete(s.host);
	if (session?.detail === s) {
		session.detail = null;
		queueSweep();
	}
	s.observer?.disconnect();
	session?.io?.unobserve(s.host);
	clearTimeout(s.cooldown);
	dropView(s);
}
function failView(s, error) {
	if (mounted.get(s.host) !== s) return;
	if (error) warnOnce("已回落至静态头像", error);
	s.failed = true;
	dropView(s);
}
function startView(s) {
	const { host, cfg } = s;
	if (s.failed || s.loading || s.inst || !visible(s)) return;
	const token = session;
	const box = s.box = document.createElement("div");
	box.className = CLS_BOX;
	box.dataset.bone = s.id;
	box.setAttribute("aria-hidden", "true");
	box.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:1;opacity:0;transition:none;background:#142138;";
	if (cfg.puni) {
		box.style.backgroundImage = 'url("' + lib.assetURL + cfg.dir + '/sky.webp?v=2")';
		box.style.backgroundSize = "cover";
		box.style.backgroundPosition = "center 28%";
	}
	const canvas = s.canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;transition:none;";
	box.appendChild(canvas);
	if (getComputedStyle(host).position === "static") {
		s.previousPosition = host.style.position;
		s.positioned = true;
		host.style.position = "relative";
	}
	// 武将列表上的姓名、体力和阵营都是按钮的子节点，要留在动画前面。
	const portrait = !s.player && host.matches(".button.character") && host.querySelector(":scope > .character");
	if (portrait) {
		// 十周年 UI 把立绘复制到单独的 .character 子层，名字和体力在它的上方。
		box.style.borderRadius = "inherit";
		box.style.zIndex = "auto";
		box.style.isolation = "isolate";
	} else if (!s.player && s.node === host) {
		s.previousIsolation = host.style.isolation;
		host.style.isolation = "isolate";
		s.isolated = true;
		box.style.zIndex = "-1";
		box.style.borderRadius = "inherit";
	}
	(portrait || host).appendChild(box);
	const current = () => valid(token) && mounted.get(host) === s && s.canvas === canvas;
	s.loading = true;
	createInstance(cfg, canvas, !s.player).then(inst => {
		if (!current()) { inst?.dispose(); return; }
		if (!inst) { unmount(s); return; }
		s.inst = inst;
		inst.surface = !s.player;
		inst.detail = s.detail;
		inst.fastPreview = DESKTOP_CLIENT && inst.surface && (s.detail || !!host.closest(".button.character, .menu-container"));
		if (s.player && !s.sub) s.player.__shuoyeBone = s;
		inst.fail = err => failView(s, err);
		inst.onFirstFrame = () => {
			// 原图保留在底层。关开关或加载失败时，只需撤掉遮罩，不改换肤数据。
			if (current()) {
				box.style.opacity = "1";
				addPortraitToggle(s);
			}
		};
		if (s.pending && performance.now() - s.pending.time < 280) inst.react(s.pending.key, s.pending.value);
		s.pending = null;
		sync(s);
	}).catch(err => {
		if (current()) failView(s, err);
	}).finally(() => {
		s.loading = false;
		if (valid(token) && !s.inst) releaseLater();
	});
}
function sync(s) {
	if (mounted.get(s.host) !== s || s.failed) return;
	if (!visible(s)) {
		if (s.effect && session?.worker && (!s.host.isConnected || !revealed(s.player, s.sub))) s.effect.close();
		if (s.inst) s.inst.stop();
		// 电脑端面板淡出时停在最后一帧，避免突然切回底图。
		if (s.box && (s.player || !DESKTOP_CLIENT)) s.box.style.visibility = "hidden";
		if (!s.cooldown && s.box) {
			s.cooldown = setTimeout(() => {
				s.cooldown = 0;
				if (!visible(s) && !s.loading) dropView(s);
			}, 3500);
		}
		return;
	}
	clearTimeout(s.cooldown);
	s.cooldown = 0;
	if (!s.player && session.detail && session.detail !== s) {
		// 保留被弹窗遮住的列表最后一帧，关闭弹窗后从原处继续。
		s.inst?.stop();
		return;
	}
	if (!s.player && !s.detail && !s.inst && !s.loading) {
		let count = 0;
		for (const other of mounted.values()) {
			if (!other.player && (other.inst || other.loading) && visible(other)) count++;
		}
		if (count >= (session.mobile ? 2 : 3)) return;
	}
	if (!s.inst) return startView(s);
	if (s.original && s.art) {
		s.inst.stop();
		s.box.style.visibility = "hidden";
		return;
	}
	s.box.style.visibility = "";
	if (!s.effect?.started && !(full?.state === s && full.inst) && !live.has(s.inst)) s.inst.start();
}
function syncSurfaces() {
	session.detail = null;
	for (const s of mounted.values()) {
		if (s.detail && visible(s)) session.detail = s;
	}
	for (const s of mounted.values()) if (!s.player) sync(s);
}
function mount(host, id, player = null, sub = false, node = host) {
	if (!session || !host?.isConnected || !BONES[id]) return null;
	const prev = mounted.get(host);
	if (prev?.id === id && prev.player === player) return prev;
	if (prev) unmount(prev);
	const detail = !player && host.matches(".charactercard > .ava > .avatar");
	// 原生菜单关闭只切换透明度和缩放，IntersectionObserver 仍会认为卡片可见。
	// 只监听所属面板的显示状态；武将页覆盖选将框时，后面的选将框也暂停。
	const visibilityNodes = player ? [host, player] : [
		host, host.closest(".menu-container, .popup-container"), host.closest(".dialog"), host.closest("#arena, .arena"),
	].filter(Boolean);
	const s = { id, cfg: BONES[id], host, node, player, sub, detail, visibilityNodes, seen: session.io ? null : true };
	mounted.set(host, s);
	if (typeof MutationObserver !== "undefined") {
		s.observer = new MutationObserver(() => {
			if (mounted.get(host) !== s) return;
			if (player && playerId(player, sub) !== id) {
				unmount(s);
				refreshPlayer(player);
			} else if (!player && surfaceId(node) !== id) {
				unmount(s);
				discover(node);
			} else if (s.detail) syncSurfaces();
			else sync(s);
		});
		const options = { attributes: true, attributeFilter: ["class", "style", "hidden", "src"] };
		s.observer.observe(host, options);
		if (node !== host) s.observer.observe(node, options);
		for (const parent of visibilityNodes) {
			if (parent !== host) s.observer.observe(parent, { attributes: true, attributeFilter: player ? ["class", "hidden"] : ["class", "hidden", "style"] });
		}
	}
	if (session.io) session.io.observe(host);
	else if (s.detail) syncSurfaces();
	else sync(s);
	return s;
}
function refreshPlayer(p) {
	if (!p?.node || !session) return;
	for (const sub of [false, true]) {
		const host = sub ? p.node.avatar2 : p.node.avatar;
		if (!host) continue;
		const id = playerId(p, sub), state = mounted.get(host);
		if (state && (!host.isConnected || state.id !== id || state.player !== p)) unmount(state);
		if (BONES[id] && host.isConnected) mount(host, id, p, sub);
	}
}
function refreshPlayers() {
	for (const p of game.players || []) refreshPlayer(p);
	for (const p of game.dead || []) refreshPlayer(p);
}
function discover(node) {
	const id = surfaceId(node);
	if (!id || !node.isConnected) return;
	const host = node.tagName === "IMG" ? node.parentElement : node;
	if (!host || host === document.body || host === document.documentElement || mounted.has(host)) return;
	// 记录栏的缩略图是牌桌头像的静态副本，每次用牌都会新增，不能重复挂载骨骼。
	if (DESKTOP_CLIENT && host.closest("#historybar")) return;
	const seat = host.closest(".player");
	if (seat?.node && (host === seat.node.avatar || host === seat.node.avatar2) && seat.name1) {
		refreshPlayer(seat);
		return;
	}
	mount(host, id, null, false, node);
}
function sweep(token) {
	if (!valid(token)) return;
	token.scan = 0;
	if (!canPlay()) return;
	for (const s of mounted.values()) {
		if (!s.host.isConnected || !s.node.isConnected || (s.box && !s.host.contains(s.box))) unmount(s);
	}
	if (token.players) {
		token.players = false;
		refreshProfile();
		if (!valid(token)) return;
		// 引擎切换流畅模式时会更新窗口的 class。复用现有观察器，不逐帧查询设置。
		if (token.mo && ui.window && token.window !== ui.window) {
			token.window = ui.window;
			token.mo.observe(ui.window, { attributes: true, attributeFilter: ["class"] });
		}
		refreshPlayers();
	}
	for (const root of token.roots) {
		if (!root.isConnected) continue;
		if (root.nodeType === 1) discover(root);
		for (const el of root.querySelectorAll(surfaceSelector)) discover(el);
	}
	token.roots.clear();
	syncSurfaces();
}
function queueSweep(root, players = false) {
	const token = session;
	if (!token || document.hidden) return;
	if (root && !token.roots.has(document)) token.roots.add(root);
	if (players) token.players = true;
	if (!token.scan) token.scan = setTimeout(() => sweep(token), 45);
}
function watch(token) {
	if (typeof IntersectionObserver !== "undefined") {
		token.io = new IntersectionObserver(entries => {
			if (!valid(token)) return;
			for (const entry of entries) {
				const s = mounted.get(entry.target);
				if (!s) continue;
				s.seen = entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0;
				if (s.player) sync(s);
			}
			syncSurfaces();
		});
	}
	if (typeof MutationObserver !== "undefined") {
		// 只查新增子树。牌的位移、文字、特效画布和每帧样式变化都不触发全局扫描。
		token.mo = new MutationObserver(records => {
			if (!valid(token) || document.hidden) return;
			let prune = false;
			for (const record of records) {
				if (record.type === "attributes") {
					if (token.low !== lowPerformance()) queueSweep(null, true);
					continue;
				}
				if (mounted.size && record.removedNodes.length) prune = true;
				for (const node of record.addedNodes) {
					if (node.nodeType !== 1 || node.tagName === "CANVAS" || node.classList.contains(CLS_BOX) ||
						node.classList.contains("card") || node.classList.contains(CLS_FULL)) continue;
					if (node.childElementCount || node.tagName === "IMG" || node.style?.backgroundImage || node.classList.contains("button")) {
						queueSweep(node, node.classList.contains("player"));
					}
				}
			}
			if (prune && !token.scan) {
				for (const s of mounted.values()) {
					if (!s.host.isConnected || !s.node.isConnected || (s.box && !s.box.isConnected)) { queueSweep(); break; }
				}
			}
		});
		token.mo.observe(document.documentElement, { childList: true, subtree: true });
	}
	queueSweep(document, true);
}

/* 谱尼使用独立的顶层画布。准星和光束仍由原来的技能特效绘制。 */
function react(p, key, value = 0) {
	if (!canPlay() || !SHORT[key]) return;
	const state = foreground(p, PUNI);
	if (!state || state.failed) return;
	if (!state.inst) state.pending = { key, value, time: performance.now() };
	else if (visible(state)) state.inst.react(key, value);
}
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
function endFlight(item = flight, error) {
	if (!item || flight !== item) return;
	flight = null;
	item.closed = true;
	if (error) {
		item.failed = true;
		warnOnce("谱尼出框失败", error);
	}
	clearTimeout(item.timeout);
	item.inst?.dispose();
	for (const animation of item.motion || []) animation.cancel();
	item.layer.remove();
	const s = item.state;
	if (s.effect === item) {
		s.effect = null;
		if (s.canvas) s.canvas.style.opacity = "";
		if (mounted.get(s.host) === s && session) sync(s);
	}
	if (session?.pendingProfile) queueSweep(null, true);
	releaseLater();
}
function flightTiming(key) {
	return key === "beam" ? [.114, .246] : [key === "arrival" ? .265 : .205, .21];
}
function updateFlight(item, now) {
	if (IN_WORKER) return renderFlight(item, now);
	const { state: s, key, inst, start, length } = item;
	const t = (now - start) / length;
	if (flight !== item || t >= 1 || !revealed(s.player, s.sub) ||
		!s.host.isConnected || playerId(s.player, s.sub) !== PUNI) {
		endFlight(item);
		return false;
	}
	if (t < 0) { inst.next = start; return false; }
	if (!item.started) {
		item.started = true;
		s.inst?.stop();
		const idle = s.inst?.main?.state.getCurrent(0);
		if (idle) inst.main.state.getCurrent(0).trackTime = idle.trackTime;
	}
	const [rise, fall] = flightTiming(key);
	const up = smooth(t / rise);
	const back = smooth((1 - t) / fall);
	const move = up * back;
	const alpha = smooth(t / .076) * smooth((1 - t) / .089);
	// 从武将位置向场内升起，完成动作后收回。移动外层，不逐帧改变绘图缓冲区大小。
	const x = (item.fromX - item.x) * (1 - move);
	const y = (item.fromY - item.y) * (1 - move);
	const scale = item.initial + (1 - item.initial) * move;
	const transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) scale(" + scale.toFixed(4) + ")";
	if (item.transform !== transform) {
		item.stage.style.transform = item.transform = transform;
	}
	if (item.alpha !== alpha) {
		item.alpha = alpha;
		item.stage.style.opacity = String(alpha);
		if (s.canvas) s.canvas.style.opacity = String(1 - alpha);
	}
	return sampleFlight(item, t);
}
function sampleFlight(item, t) {
	const beam = item.key === "beam";
	// 魔闪光的蓄力点与旧弹道对齐，其余动作按自身时长采样。
	item.progress = beam ? (t < .134 ? t / .134 * .42 : .42 + (t - .134) / .866 * .58) : t;
	item.weight = smooth(t / .12) * smooth((1 - t) / .14);
	return true;
}
function launchPuni(player, key, value = 0, target, clock) {
	if (!canPlay()) return null;
	const state = foreground(player, PUNI);
	if (!state || state.failed) return null;
	const avatar = state.host.getBoundingClientRect();
	const a = avatar.width >= 2 && avatar.height >= 2 ? avatar : player.getBoundingClientRect();
	if (a.width < 2 || a.height < 2 || a.right <= 0 || a.bottom <= 0 || a.left >= innerWidth || a.top >= innerHeight) return null;
	const token = session, cfg = BONES[PUNI];
	const now = performance.now();
	const rise = key === "arrival", beam = key === "beam", rain = key === "rain";
	const clip = rise ? (value === 7 ? "TeShu" : cfg.entrance) : rain ? "QianLie" : cfg.attack;
	if (flight) {
		// 多目标、魔闪光联动千烈虚光闪时只保留一个真身，各目标的弹道仍然播放。
		const same = flight.state === state;
		if (same && ((flight.key === key && now - flight.start < 135 && !rise) ||
			(flight.key === "beam" && rain && now - flight.start < 570))) {
			return { x: flight.x, y: flight.y, replacesSprite: () => valid(token), close() {} };
		}
		endFlight();
	}
	const layer = document.createElement("div");
	layer.className = CLS_FULL;
	layer.dataset.bone = PUNI;
	layer.dataset.action = key;
	layer.setAttribute("aria-hidden", "true");
	layer.style.cssText = "position:fixed;inset:0;pointer-events:none;overflow:hidden;transition:none;z-index:2147481999;";
	// 挂在页面根部，绕过玩家、手牌区、缩放后的 arena 和各种皮肤的 overflow 裁切。
	document.documentElement.appendChild(layer);
	const view = layer.getBoundingClientRect();
	const w = view.width || innerWidth, h = view.height || innerHeight;
	const size = Math.max(2, Math.round(Math.min(w * .98, h * .99,
		Math.max(a.height * 2.8, h * (rise ? .92 : .77)))));
	const cx = a.left + a.width / 2, cy = a.top + a.height / 2;
	let reach = rise ? .82 : .32;
	if ((beam || rain) && target && target !== player) {
		const dest = target.getBoundingClientRect();
		if (Math.hypot(dest.left + dest.width / 2 - cx, dest.top + dest.height / 2 - cy) < size * .54) reach = .1;
	}
	const inside = (v, min, max) => Math.max(min, Math.min(max, v));
	const x = inside(cx + (w * .5 - cx) * reach, size * .5, w - size * .5);
	const y = inside(cy + (h * .48 - cy) * reach, size * .5, h - size * .5);
	const stage = document.createElement("div");
	stage.style.cssText = "position:absolute;overflow:hidden;pointer-events:none;opacity:0;transition:none;transform-origin:center;" +
		"background:radial-gradient(ellipse at 50% 51%,#fff1a62b 2%,#07173566 35%,transparent 66%);";
	stage.style.left = (x - view.left - size / 2) + "px";
	stage.style.top = (y - view.top - size / 2) + "px";
	stage.style.width = stage.style.height = size + "px";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;inset:0;display:block;pointer-events:none;transition:none;width:100%;height:100%";
	if (token.worker) {
		stage.style.willChange = "transform, opacity";
		stage.style.contain = "strict";
	}
	stage.appendChild(canvas);
	layer.appendChild(stage);
	// 与降临法阵的显形区间对齐，尤其是圣堂之门把体力抬到八点的连播。
	const start = clock ? clock.start + (rise ? clock.span * .066 : 0) : now;
	const length = clock ? clock.span * (rise ? .925 : 1) : rise ? 2080 : rain ? 1290 : 1150;
	const item = flight = state.effect = {
		key, state, clip, layer, stage, size, start, length, x, y,
		fromX: cx, fromY: cy - a.height * .06, initial: inside(a.height * 1.78 / size, .19, .76),
		// 离屏画布确认接管前保留原来的骨骼头像，避免弹道再补画一帧静态分件。
		replacesSprite: () => valid(token) && !item.failed && !!(item.inst || item.closed ||
			(token.worker && state.inst && !state.inst.onFirstFrame)),
		close: () => endFlight(item),
	};
	item.timeout = setTimeout(item.close, Math.max(0, start - now) + length + 1700);
	const profile = { ...cfg, full: true, avScale: 1, offsetX: 0, offsetY: 0,
		box: { x0: -284, x1: 284, y0: -250, y1: 318 } };
	createInstance(profile, canvas).then(inst => {
		if (!inst || flight !== item || !valid(token)) {
			inst?.dispose();
			endFlight(item);
			return;
		}
		item.inst = inst;
		inst.flight = item;
		inst.fail = err => endFlight(item, err);
		if (!clock) item.start = performance.now();
		inst.start();
	}).catch(error => { if (valid(token)) endFlight(item, error); });
	return item;
}
function effect(player, key, value, target, clock) {
	if (!canPlay()) return null;
	if (key === "arrival" || key === "beam" || key === "rain") return launchPuni(player, key, value, target, clock);
	if (SHORT[key]) react(player, key, value);
	return null;
}

/* ---------------- 孙寒华出框 ---------------- */
function endAttack(item = full) {
	if (!item || full !== item) return;
	full = null;
	clearTimeout(item.timeout);
	item.inst?.dispose();
	item.box.remove();
	const s = item.state;
	if (s && mounted.get(s.host) === s) sync(s);
	if (session?.pendingProfile) queueSweep(null, true);
	releaseLater();
}
async function playAttack(player) {
	if (!canPlay() || full) return;
	const state = foreground(player, SUN);
	if (!state || state.failed || !visible(state)) return;
	const cfg = BONES[SUN], atk = cfg.atk;
	const box = document.createElement("div");
	box.className = CLS_FULL;
	box.setAttribute("aria-hidden", "true");
	box.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147482000;overflow:hidden;";
	const canvas = document.createElement("canvas");
	canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;";
	box.appendChild(canvas);
	(ui.window || document.body).appendChild(box);
	const item = full = { box, state };
	const token = session;
	item.timeout = setTimeout(() => endAttack(item), 4000);
	try {
		const inst = await createInstance({ ...cfg, ...atk, bg: null, full: true, fitMode: "width" }, canvas);
		if (!inst || full !== item || !valid(token) || !visible(state) || mounted.get(state.host) !== state) {
			inst?.dispose();
			endAttack(item);
			return;
		}
		item.inst = inst;
		// 首次加载的耗时不能挤占动作本身的播放时间。
		clearTimeout(item.timeout);
		item.timeout = setTimeout(() => endAttack(item), 4000);
		// 只在出框时暂停原头像，保留最后一帧。
		state.inst?.stop();
		inst.fail = () => endAttack(item);
		if (token.worker) inst.onComplete = () => endAttack(item);
		else {
			inst.main.state.addListener({ complete: () => queueMicrotask(() => endAttack(item)) });
			inst.main.state.setAnimation(0, cfg.attack, false);
		}
		inst.onFirstFrame = () => {
			try { game.playAudio(lib.shuoyeSh?.attackAudio || "ext:朔夜/audio/skill/shuoye_sunhanhua_attack1.mp3"); } catch {}
		};
		inst.start();
	} catch (err) {
		if (valid(token)) warnOnce("出框动画失败", err);
		endAttack(item);
	}
}
function attack(player) {
	if (!canPlay()) return;
	if (ownerOf(player, PUNI)) react(player, "sha");
	if (ownerOf(player, SUN)) playAttack(player);
}
// 房主即使自己关了骨骼，仍转发必要事件。每个客户端独立判断本地开关。
function signal(player, key) {
	if (game.online || engine._status.video || (!session && !engine._status.connectMode)) return;
	try {
		game.broadcastAll(function (who, action) {
			if (action === "sha") lib.shuoyeSpine?.attack(who);
			else lib.shuoyeSpine?.react(who, action);
		}, player, key);
	} catch {
		if (key === "sha") attack(player);
		else react(player, key);
	}
}

/** 打开实时调节面板：控制台运行 shuoyeTuneBone() */
export function openTuner() {
	// 直接改 BONES 里的参数对象：所有已挂载的实例（牌桌头像 / 选将卡 / 详情页）共用同一份，改一处全部生效
	const cfg = BONES.shuoye_sunhanhua;
	if (!cfg) return null;
	const tune = () => session?.worker?.postMessage({ type: "tune", cfg });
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
		tune();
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
		tune();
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
		tune();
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
		tune();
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
}

/* ---------------- 安装与本地开关 ---------------- */
function visibilityChanged() {
	if (!session) return;
	session.worker?.postMessage({ type: "hidden", hidden: document.hidden });
	session.attackWorker?.postMessage({ type: "hidden", hidden: document.hidden });
	if (document.hidden) {
		endFlight();
		endAttack();
		stopTick();
		session.roots.clear();
		for (const s of mounted.values()) {
			s.effect?.close();
			sync(s);
		}
	} else {
		for (const s of mounted.values()) sync(s);
		queueSweep(document, true);
	}
}
function shutdown() {
	const token = session;
	if (!token) return;
	session = null;
	if (token.worker) closeRenderer(token);
	token.controller.abort();
	token.io?.disconnect();
	token.mo?.disconnect();
	clearTimeout(token.scan);
	token.roots.clear();
	document.removeEventListener("visibilitychange", visibilityChanged);
	window.removeEventListener("pagehide", shutdown);
	endFlight();
	endAttack();
	for (const s of mounted.values()) unmount(s);
	live.clear();
	stopTick();
	clearTimeout(releaseTimer);
	releaseTimer = 0;
	disposeCore();
	runtimePromise = null;
}
function setEnabled(on) {
	if (!on) { shutdown(); return; }
	if (session || typeof document === "undefined") return;
	const controller = new AbortController();
	const token = session = {
		controller, signal: controller.signal, roots: new Set(), scan: 0, players: false,
		mobile: mobile(), low: lowPerformance(),
	};
	warned = false;
	document.addEventListener("visibilitychange", visibilityChanged);
	window.addEventListener("pagehide", shutdown);
	watch(token);
}
let patched = false;
function patchPlayer() {
	const proto = lib.element?.Player?.prototype || lib.element?.player;
	if (!proto || patched) return;
	patched = true;
	for (const name of ["$init", "initOL", "reinit", "uninit", "revive"]) {
		const prev = proto[name];
		if (typeof prev !== "function") continue;
		proto[name] = function (...args) {
			const result = prev.apply(this, args);
			if (session) queueSweep(null, true);
			return result;
		};
	}
	const use = proto.useCard;
	if (typeof use !== "function") return;
	proto.useCard = function (...args) {
		// 引擎同时支持单对象和位置参数，始终保留原参数、返回值和次数规则。
		const event = use.apply(this, args);
		if ((session || engine._status.connectMode) && (BONES[this.name1 || this.name] || BONES[this.name2])) {
			try {
				const card = event?.card;
				if (card && !card.storage?.shuoye_pn_moshan && event.skill !== "shuoye_pn_moshan" &&
					get.type(card) === "basic" && get.name(card) === "sha") signal(this, "sha");
			} catch {}
		}
		return event;
	};
}
export function installSpineAvatar() {
	if (installed) return;
	installed = true;
	Object.assign(lib.shuoyeSpine ||= {}, { attack, setEnabled, signal, react, effect });
	window.shuoyeTuneBone = openTuner;
	window.shuoyeSpineAttack = attack;
	patchPlayer();
	lib.arenaReady?.push(() => {
		patchPlayer();
		refreshProfile();
		queueSweep(document, true);
		prepareDesktopPreviews(session);
	});
	window.addEventListener("pageshow", event => {
		if (event.persisted) setEnabled(lib.config?.extension_朔夜_spine_enabled !== false);
	});
	setEnabled(lib.config?.extension_朔夜_spine_enabled !== false);
	prepareDesktopPreviews(session);
}
export default installSpineAvatar;
