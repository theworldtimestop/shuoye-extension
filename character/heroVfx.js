import { lib } from "noname";

// 独立加载，星魂文件缺失时其他角色仍可播放。
const starKeys = new Set(["dial", "rewind", "starRise", "starDust", "dreamGift", "dreamVeil", "starFlight", "voidSpear", "voidWard"]);
let starModule;
function withStarModule(fn) {
    starModule ??= import("./starSoulFx.js").catch(err => {
        console.warn("[朔夜] 天启星魂特效加载失败", err);
        return null;
    });
    return starModule.then(m => { if (m) fn(m); }).catch(err => console.warn("[朔夜] 星魂绘制失败", err));
}
lib.shuoyeStarOrbit = (seat, enabled, n, back) => withStarModule(m => {
    if (enabled) m.mountOrbit(seat, lib.config, { n, back });
    else m.unmountOrbit(seat);
});
let combat;
lib.shuoyeCombatReady = import("./combatFx.js").then(m => { combat = m; }).catch(err => console.warn("[朔夜] 术式特效加载失败", err));
// 与战斗模块并行加载。旧包中缺失时保留内置画法。
let waitingForArt = true;
lib.shuoyeArtReady = import("./sceneArt.js")
    .then(m => { lib.shuoyeArt = m; })
    .catch(err => console.warn("[朔夜] 精修绘制模块未加载", err))
    .finally(() => { waitingForArt = false; });

// 只在各端本地载入画法，首个事件可先到。失败也不影响其他演出。
let waitingForSkills = true;
lib.shuoyeSkillArtReady = Promise.all([lib.shuoyeArtReady, import("./skillArt.js")])
    .then(([, module]) => lib.shuoyeArt?.registerSkillArt(module))
    .catch(err => console.warn("[朔夜] 技能画法未加载", err))
    .finally(() => { waitingForSkills = false; });

// 共用名字的效果来自不同入口，不能把卫岳的「潇湘」或无极圣武的「威怯」替换成其他武将的技能。
function refinedKey(kind) {
    if (kind === "breaker") return "waveEdge";
    if (kind === "tide") return "mistDraw";
    if (kind === "seal") return "awe";
    if (kind === "eye" || kind === "shark") return "";
    return kind;
}
const active = new WeakMap(), rimActive = new WeakMap();
let slowSkyUntil = 0;
const rimKeys = new Set(["ishGleam", "ishGuard", "ishRefill"]);
const ishtarKey = key => key === "orbit" || key === "nova" || key.startsWith("ish");
const paths = new Map();
// 显示偏好只在本地读取。房主关闭时仍要让其他客户端收到技能事件。
const extraFxEnabled = () => lib.config?.extension_朔夜_extra_effects === true;
let extraFxGeneration = 0;
lib.shuoyeStopExtraFx = function () {
    extraFxGeneration++;
    // 新特效只用主体层。原有演出可能在排队等待接续一个新图案。
    for (const canvas of document.querySelectorAll("canvas[data-shuoye-fx]")) {
        const item = active.get(canvas.parentNode);
        if (item?.canvas !== canvas) continue;
        if (item.kind.startsWith("sy:")) item.stop();
        else if (item.next?.kind.startsWith("sy:")) delete item.next;
    }
};
lib.shuoyePlayHeroFx = function (targets, kind, ticks, source) {
    if (!targets || typeof kind !== "string" || typeof document === "undefined" || document.hidden || lib.config?.animation === false ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (kind.startsWith("sy:")) {
        if (!extraFxEnabled()) return;
        if (waitingForSkills) {
            const generation = extraFxGeneration;
            lib.shuoyeSkillArtReady.then(() => {
                if (generation === extraFxGeneration) lib.shuoyePlayHeroFx(targets, kind, ticks, source);
            })
                .catch(err => console.warn("[朔夜] 技能绘制失败", kind, err));
            return;
        }
        if (!lib.shuoyeArt?.duration(kind)) return;
    }
    if (waitingForArt && ishtarKey(kind)) {
        lib.shuoyeArtReady.then(() => lib.shuoyePlayHeroFx(targets, kind, ticks, source))
            .catch(err => console.warn("[朔夜] 星核特效载入失败", kind, err));
        return;
    }
    const list = Array.isArray(targets) ? targets : [targets];
    const light = !!lib.config?.low_performance || list.length > 2;
    // 先读完同批武将位置，避免插入一个画布就重新布局一次。
    const from = source?.isConnected ? source.getBoundingClientRect() : null;
    const batch = [];
    for (const seat of new Set(list)) {
        if (!seat?.isConnected) continue;
        try {
            if (kind === "void") return combat?.domain(seat, light);
            const side = Math.min(seat.offsetWidth, seat.offsetHeight) || 120;
            const b = from && seat.getBoundingClientRect();
            const angle = from ? Math.atan2(b.top + b.bottom - from.top - from.bottom, b.left + b.right - from.left - from.right) : -.55;
            batch.push({seat, side, angle, source});
        } catch (err) {
            console.warn("[朔夜] 特效初始化失败", kind, err);
        }
    }
    const sharedSky = kind === "nova" && batch.length > 1 ? {} : null;
    for (const entry of batch) {
        if (sharedSky) entry.sharedSky = sharedSky;
        try {
            if (starKeys.has(kind)) withStarModule(m => {
                if (entry.seat.isConnected && !document.hidden) m.playStar(entry, kind, ticks, light, lib.config, lib.shuoyeArt);
            });
            else play(entry, kind, ticks, light);
        }
        catch (err) { console.warn("[朔夜] 画布初始化失败", kind, err); }
    }
};

function play(entry, kind, ticks, light) {
    const {seat, side, angle, sharedSky} = entry;
    const art = lib.shuoyeArt, key = refinedKey(kind);
    const refinedMs = art?.duration(key);
    const skillArt = kind.startsWith("sy:");
    const cosmic = ishtarKey(kind), raster = !!art?.localRaster?.(key);
    const fallback = kind.startsWith("ish") ? "orbit" : kind;
    // 闪耀补牌、皇冠补牌和护甲只占牌面边缘。同时至多一个主体和一个边缘层。
    const lane = rimKeys.has(kind) ? rimActive : active;
    const previous = lane.get(seat), start = performance.now();
    let recycled;
    if (previous && (!previous.canvas.isConnected || previous.canvas.parentNode !== seat)) previous.stop();
    else if (previous) {
        // 密集触发沿用当前画布，不积压一串动画。最新点数和入射角立即生效。
        if ((cosmic || skillArt) && previous.kind === kind && start - previous.start < 170) {
            previous.ticks = ticks;
            previous.angle = angle;
            return;
        }
        // 同一击连带发动多个技能时，先让上一张图案显形。只接续最后一次，不打断原有长演出。
        if (skillArt && start < previous.hold) {
            if (!previous.next || previous.next.kind.startsWith("sy:")) previous.next = {entry, kind, ticks, light};
            return;
        }
        // 定名和入环、转化和沉寂、失去牌补牌和加甲都可能同帧发生。每层只保留一个接续动作。
        if (cosmic && (previous.kind === "nova" || previous.kind === "ishCore" && kind === "orbit" ||
            previous.kind === "ishCast" && kind === "ishSeal" ||
            previous.kind === "ishRefill" && kind === "ishGuard" ||
            previous.kind === "ishGuard" && kind === "ishRefill") && start < previous.hold) {
            previous.next = {entry, kind, ticks, light};
            return;
        }
        // 复用同一绘制后端，避免普通武将连发时反复开辟显存。
        if (cosmic === ishtarKey(previous.kind) && previous.raster === raster) {
            recycled = previous.canvas;
            if (kind !== "nova" && start - previous.start < 100) light = true;
        }
        previous.stop(!!recycled);
    }
    const crowded = !!art?.crowded?.();
    light ||= crowded;
    const span = side * (refinedMs ? 2 : 2.3);
    const ratio = light ? 1 : Math.min(2, Math.max(refinedMs ? 1.35 : 1, window.devicePixelRatio || 1));
    const eco = skillArt && (lib.config?.low_performance || art?.lightSkills?.());
    if (eco) light = true;
    const small = eco ? 184 : 280;
    let size = Math.min(light ? small : (refinedMs ? 640 : 480), Math.ceil(span * ratio));
    const canvas = recycled || document.createElement("canvas");
    if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
    // 多层齐发时先让浏览器加速合成边缘光效。星空主体连续两帧耗时过长才跟进，单播和同批共用的星图照旧。
    // 已经复用的画布沿用现有上下文，避免来回切换或重新分配。
    const localSky = cosmic && (!crowded || sharedSky || (lane === active && start >= slowSkyUntil));
    const ctx = canvas.getContext("2d", localSky || raster ? {willReadFrequently: true} : undefined);
    if (!ctx) { canvas.remove(); return; }
    if (!recycled || canvas.style.width !== span + "px") canvas.style.cssText = "position:absolute;left:50%;top:50%;width:" + span + "px;height:auto;transform:translate(-50%,-50%);pointer-events:none;z-index:" + (lane === active ? 100 : 101) + ";transition:none";
    if (!recycled) canvas.setAttribute("aria-hidden", "true");
    canvas.dataset.shuoyeFx = kind;
    const duration = refinedMs || ((kind === "purple" || kind === "nova" || kind === "wish" || ticks === 12) ? 1100 :
        ["book", "rift", "stone", "kurikara"].includes(kind) ? 980 : 760);
    if (!recycled) seat.appendChild(canvas);
    const hold = start + duration * (skillArt ? .4 : kind === "nova" ? .84 : .65);
    const item = {kind, ticks, angle, light, start, hold, stop, canvas, raster};
    let frame, cancel, last = -Infinity, wasSlow = false;
    function stop(reuse = false) {
        if (lane.get(seat) !== item) return;
        if (cancel) cancel();
        else cancelAnimationFrame(frame);
        clearTimeout(timer);
        if (!reuse) canvas.remove();
        lane.delete(seat);
    }
    lane.set(seat, item);
    const timer = setTimeout(stop, duration + 200);
    function tick(now, busy, compact, slow) {
        const limit = skillArt && slow ? 184 : small;
        if ((compact && !item.light) || (skillArt && slow && size > limit)) {
            light = item.light = true;
            size = Math.min(limit, Math.ceil(span));
            if (canvas.width !== size) canvas.width = canvas.height = size;
        }
        const t = Math.max(0, (now - start) / duration);
        if (!canvas.isConnected || canvas.parentNode !== seat || document.hidden || lib.config?.animation === false) return stop();
        if (skillArt && !extraFxEnabled()) return stop();
        if (item.next?.kind.startsWith("sy:") && !extraFxEnabled()) delete item.next;
        if (item.next && now >= hold) {
            const next = item.next;
            delete item.next;
            // 由 play 回收同层画布，接续时不反复拆装 DOM。
            try { play(next.entry, next.kind, next.ticks, next.light); }
            catch (err) { stop(); console.warn("[朔夜] 接续特效失败", next.kind, err); }
            return;
        }
        if (t >= 1) return stop();
        if (cancel || now - last >= (light ? 32 : 16)) {
            last = now;
            try {
                if (refinedMs) {
                    // 同批同帧同尺寸的星空只画一遍。分批、错峰、改尺寸或借给另一种特效后各自绘制。
                    if (sharedSky && sharedSky.now === now && sharedSky.canvas.width === size &&
                        sharedSky.canvas.dataset.shuoyeFx === kind && Math.abs(sharedSky.t - t) < .003) {
                        ctx.clearRect(0, 0, size, size);
                        ctx.drawImage(sharedSky.canvas, 0, 0);
                    } else {
                        const drawStart = localSky ? performance.now() : 0;
                        art.paint(ctx, key, t, item);
                        if (localSky) {
                            const slow = performance.now() - drawStart > 4;
                            if (slow && wasSlow) slowSkyUntil = drawStart + 3600;
                            wasSlow = slow;
                        }
                        if (sharedSky) {
                            sharedSky.now = now;
                            sharedSky.t = t;
                            sharedSky.canvas = canvas;
                        }
                    }
                } else {
                    ctx.clearRect(0, 0, size, size);
                    ctx.save();
                    ctx.translate(size / 2, size / 2);
                    ctx.scale(size / 280, size / 280);
                    ctx.shadowBlur = light ? 0 : size / 65;
                    ctx.globalAlpha = Math.min(1, t * 12, (1 - t) * 2.6);
                    draw(ctx, fallback, t, item.ticks, item.angle);
                    ctx.restore();
                }
            } catch (err) {
                stop();
                console.warn("[朔夜] 绘制特效失败", kind, err);
                return;
            }
        }
        if (!cancel) frame = requestAnimationFrame(tick);
    }
    if (art?.schedule) cancel = art.schedule(tick, stop, light, skillArt ? (eco ? 2 : 1) : 0);
    else frame = requestAnimationFrame(tick);
}
function draw(c, kind, t, ticks, angle) {
    const tau = Math.PI * 2;
    const p = 1 - (1 - t) ** 3;
    const white = "#fffbe8";
    function path(d, color, width = 0) {
        // 复用固定轮廓，神衣丝线逐帧变动，不缓存。
        let shape = d;
        if (typeof d === "string") {
            shape = paths.get(d);
            if (!shape) {
                shape = new Path2D(d);
                if (kind !== "thread" && paths.size < 224) paths.set(d, shape);
            }
        }
        if (c.shadowBlur) c.shadowColor = color;
        if (width) {
            c.strokeStyle = color;
            c.lineWidth = width;
            c.stroke(shape);
        } else {
            c.fillStyle = color;
            c.fill(shape);
        }
    }
    function ring(x, y, a, b, color, width = 2) {
        const arc = new Path2D();
        arc.ellipse(x, y, a, b, 0, 0, tau);
        path(arc, color, width);
    }
    function radial(count, fn) {
        c.save();
        for (let i = 0; i < count; i++) {
            c.rotate(tau / count);
            c.save();
            fn(i);
            c.restore();
        }
        c.restore();
    }
    if (combat?.drawCombat(c, kind, t, p, path, ring, radial)) return;
    switch (kind) {
        // 薇尔诗：花瓣汇入瞳心，祈愿的光箭落地后展开护盾。
        case "visions":
            c.rotate(t * .5);
            radial(8, i => {
                c.translate(0, 48 * (1 - p));
                path("M0 -18 Q-31 -46 0 -78 Q31 -46 0 -18Z", i % 2 ? "#7affdc" : "#ffa2db", 2);
                path("M0 -35 L-4 -51 0 -63 4 -51Z", white);
            });
            c.rotate(-t * .5);
            path("M-39 0 Q0 -34 39 0 Q0 34 -39 0Z", "#265175");
            ring(0, 0, 14, 14, "#80ffdf", 3);
            path("M0 -14 L3 -3 11 0 3 3 0 14 -3 3 -11 0 -3 -3Z", white);
            break;
        case "wish": {
            const hit = Math.max(0, (t - .36) / .64);
            c.save();
            c.rotate(-.58);
            c.translate(0, 24 - 143 * Math.max(0, 1 - t / .36));
            c.globalAlpha *= Math.max(0, 1 - hit * 3);
            path("M0 0 L-13 -34 0 -26 13 -34Z M0 -75 L-14 -95 -13 -76 0 -63 13 -76 14 -95Z", "#ff8cd3");
            path("M0 0 V-96", white, 3);
            c.restore();
            if (!hit) break;
            c.scale(Math.min(1, hit * 4), Math.min(1, hit * 4));
            path("M0 -48 Q18 -31 50 -34 Q52 30 0 62 Q-52 30 -50 -34 Q-18 -31 0 -48Z", "#73ffdf", 3);
            radial(6, () => {
                c.translate(0, 58 * hit);
                path("M0 0 Q-18 -18 0 -34 Q18 -18 0 0Z", "#ffc9e7", 2);
                path("M0 -38 L3 -29 0 -20 -3 -29Z", white);
            });
            break;
        }
        // 帝录天锋：锋毫落笔，朱印随斩痕显现；藏书展开金简。
        case "edict":
            c.save();
            c.rotate(.44);
            c.translate(0, -140 + Math.min(1, t * 2.6) * 200);
            path("M0 14 L-10 -18 -6 -97 6 -97 10 -18Z M-32 -105 L0 -94 32 -105 21 -88 -21 -88Z", "#ffb735");
            path("M0 14 L-3 -24 0 -96 4 -24Z", white);
            c.restore();
            if (t > .32) {
                c.scale(Math.min(1, (t - .32) * 7), 1);
                path("M43 -95 L-46 96 3 6Z", white);
                c.translate(23, 28);
                c.rotate(-.14);
                path("M-17 -20 H17 V20 H-17Z", "#b01220");
                path("M-16 -19 H16 V19 H-16Z M-10 -10 H10 M-10 -3 H10 M0 -15 V-10 M0 -3 L-10 12 M0 -3 L10 12", "#ffe294", 2);
            }
            break;
        case "scroll":
            c.scale(p, 1);
            path("M-56 -42 H56 V42 H-56Z", "#49223bbe");
            for (const side of [-1, 1]) {
                c.save();
                c.scale(side, 1);
                path("M54 -52 H62 V52 H54Z M3 -39 H52 V39 H3", "#ffce65", 3);
                c.restore();
            }
            for (let i = 0; i < 7; i++) {
                if (t * 18 < i) break;
                c.save();
                c.translate(42 - 14 * i, -28);
                path("M-4 0 H4 M0 -3 V9 M-4 7 H4 M-3 15 H3 V23 H-3Z M-4 32 H4 M0 28 V44 M-4 40 H4 M-3 50 H3", white, 1.6);
                c.restore();
            }
            break;
        // 空元之铭：五个字形按原作位置绘制，不依赖设备是否安装生僻字字库。
        case "folio":
        case "book":
        case "chain": {
            const dark = ticks < 0;
            const slot = Math.abs(ticks) - 1;
            c.shadowBlur *= .48;
            const accent = dark ? "#d592ff" : "#ffdb81";
            const edge = dark ? "#8046ff" : "#88dbff";
            const glyphs = [
                "M-10 -1 L0 -10 10 -1 M-8 1 H8 M0 1 V11",
                "M9 -9 H-9 V10 H10 M-4 -4 H6 V4 H-4Z",
                "M-7 -9 Q-3 4 10 10 M8 -10 Q3 3 -10 10",
                "M-7 -9 Q-6 6 -10 10 M-2 -9 V9 M3 -9 V9 M8 -9 V10 M-11 -1 H11",
                "M-2 -10 L-9 -6 V7 L-2 3 M1 11 V-8 H9 V5 L5 4",
            ];
            if (kind === "chain") {
                c.rotate(-.42);
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side, side);
                    c.translate(0, 83 - 52 * p);
                    c.scale(1, .28);
                    ring(0, 0, 61, 61, accent, 3);
                    c.rotate(t * 2);
                    radial(12, () => path("M-3 54 L0 45 3 54Z", edge));
                    c.restore();
                }
                if (t > .18) {
                    c.scale(1, Math.min(1, (t - .18) * 7));
                    path("M-10 -106 L14 -45 -8 -50 22 23 -10 13 7 95 M8 -14 L-28 6 -20 17 -54 45", edge, 6);
                    path("M-10 -106 L14 -45 -8 -50 22 23 -10 13 7 95", white, 2);
                }
                break;
            }
            c.translate(0, 40 - 12 * p);
            if (dark) {
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side * p, 1);
                    path("M12 13 Q51 -65 111 -105 L91 -53 118 -62 Q86 -28 97 11 Q70 -13 51 24 L46 4Z", "#231240");
                    path("M19 9 Q55 -63 111 -105 L79 -46 109 -55 58 -21 85 -27 50 6 57 -11Z", "#9251ee");
                    path("M17 12 Q59 -66 111 -105 L62 -39", accent, 1.6);
                    c.restore();
                }
            }
            c.save();
            c.scale(1, .4);
            c.rotate((dark ? -1 : 1) * t);
            ring(0, 0, 73, 73, accent, 1.5);
            ring(0, 0, 67, 67, edge, 1);
            radial(8, () => path("M-6 69 L0 79 6 69 0 62Z", accent, 1.4));
            c.restore();
            if (kind === "book") {
                c.save();
                c.scale(p, 1);
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side, 1);
                    path("M0 -12 L61 -35 54 13 0 32Z", "#191637");
                    path("M0 -12 L61 -35 54 13 0 32Z M4 21 L52 5 55 -24 6 -9Z", accent, 2);
                    path("M11 4 L30 -11 48 -10 29 6Z", edge, 1.4);
                    path("M0 -12 Q22 -42 55 -38 L52 -31 Q29 -30 0 -9Z", white);
                    c.restore();
                }
                for (let i = 0; i < 3; i++) {
                    c.save();
                    c.transform(Math.cos(t * 8 + i), -.26, 0, 1, 0, -12);
                    path("M0 0 Q20 -46 49 -45 L49 -25 Q22 -25 0 0Z", "#fff3c7cc");
                    c.restore();
                }
                c.restore();
            }
            for (let i = 0; i < 5; i++) {
                c.save();
                const chosen = kind === "folio" && i === slot;
                const v = i - 2;
                c.translate(v * 29 * p, (kind === "book" ? -70 : -28) + v * v * 4 - (chosen ? 26 * p : 0));
                const z = chosen ? 1.31 : .78;
                c.scale(z,z);
                path("M0 -21 L15 -10 15 10 0 21 -15 10 -15 -10Z", "#16112bdf");
                path("M0 -21 L15 -10 15 10 0 21 -15 10 -15 -10Z", chosen ? white : accent, 1.5);
                path(glyphs[i], chosen ? accent : white, 2.1);
                if (chosen) {
                    c.rotate(t * 2);
                    ring(0,0,23,23,edge,1);
                    radial(4, () => path("M0 19 L2 23 0 30 -2 23Z",accent));
                }
                c.restore();
            }
            break;
        }
        // 霍光：破涛重铸，狂刃掠过被换牌的目标。
        case "breaker":
        case "edge":
            if (kind === "breaker") {
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side, 1);
                    c.translate(24 * p, 48 - 19 * p);
                    path("M-23 16 Q15 5 18 -28 Q26 -66 62 -47 Q35 -43 47 -18 Q58 11 72 13 Q37 33 -23 16Z", "#14549cd9");
                    path("M-23 16 Q15 5 18 -28 Q26 -66 62 -47 Q39 -47 37 -31 M4 17 Q29 4 28 -23", "#8be8ff", 3);
                    c.restore();
                }
            }
            c.rotate(kind === "edge" ? -.68 : -1.28);
            c.translate(-95 + 125 * p, 0);
            path("M-114 12 Q-24 -25 69 -10 Q31 10 -114 12Z", "#5bacff");
            path("M-114 12 Q-24 -25 69 -10 Q-11 -16 -114 12Z", white);
            path("M-56 14 Q19 6 61 -5", "#ffca61", 1.6);
            break;
        // 帝皇之戎：沿来向短刺，命中后只留一枚日芒。
        case "sunLance": {
            const strike = Math.min(1, t / .43);
            c.rotate(angle);
            c.save();
            c.translate(-106 * (1 - strike * strike), 0);
            c.globalAlpha *= Math.min(1, (1 - t) * 1.6);
            path("M-118 -3 H-30 V3 H-118Z", "#224a91");
            path("M-118 -3 H-30 M-118 3 H-30", "#ffcd69", 1.5);
            for (const side of [-1, 1]) {
                c.save();
                c.scale(1, side);
                path("M-46 0 Q-66 -9 -67 -28 Q-51 -13 -19 -14 L-34 -4Z", "#f4ae3c");
                path("M-63 -23 Q-42 -8 -23 -13 L-38 -6Z", white);
                c.restore();
            }
            path("M-52 0 L-24 -9 28 0 -24 9Z", "#ffcf61");
            path("M-43 0 L-24 -7 28 0Z", white);
            path("M-52 0 L-37 -6 -24 0 -37 6Z", "#32dfff");
            c.restore();
            if (strike === 1) {
                c.rotate(-angle);
                const r = (t - .43) / .57;
                ring(0, 0, 8 + r * 39, 8 + r * 39, "#ffda78", 1.5);
                radial(8, () => {
                    c.translate(0, r * 39);
                    path("M0 0 L3 12 0 25 -3 12Z", white);
                });
            }
            break;
        }
        case "sunWings":
        case "moonWings":
        case "plume": {
            const single = kind === "plume";
            const gold = kind === "sunWings";
            for (const side of single ? [1] : [-1, 1]) {
                c.save();
                c.scale(side, 1);
                c.translate(single ? -15 + p * 12 : 26, single ? -17 + p * 60 : 32);
                for (let i = 0; i < (single ? 1 : 5); i++) {
                    c.save();
                    c.rotate(single ? -.38 + p * .45 : -.64 + p * (.52 + i * .26));
                    const size = 1 - i * .105;
                    c.scale(size, size);
                    if (!single) c.transform(1, 0, .22, 1, 0, 0);
                    path("M0 0 Q14 -37 34 -53 L29 -40 56 -78 Q54 -43 33 -29 L40 -31 Q25 -11 0 0Z", gold ? "#edac38" : "#41cdd5");
                    path("M0 0 Q32 -29 56 -78 Q43 -33 0 0Z", white);
                    path("M0 0 Q31 -19 47 -54 Q35 -24 0 0Z", "#234388");
                    path("M0 0 L20 -32 18 -18Z", "#3954a4");
                    c.restore();
                }
                c.restore();
            }
            break;
        }
        case "ivoryDragon":
            c.rotate(-1.2 + p * 1.4);
            c.scale(.72 + .28 * p, .72 + .28 * p);
            path("M49 -5 C67 -85 -70 -90 -57 6 Q-45 82 54 31 Q-34 67 -45 5 C-49 -55 39 -53 32 -4Z", "#71d9ed");
            path("M48 -11 C54 -75 -65 -81 -53 6 Q-42 73 54 31 Q-42 70 -48 4 C-51 -56 38 -57 34 -9Z", white);
            path("M-49 0 Q-57 -44 -15 -53 L-31 -63 -5 -55 -13 -68 21 -52", "#4b93c8", 2);
            path("M24 -11 L-2 -47 30 -28 54 -56 48 -20Z", "#ffd36a");
            path("M20 -26 L37 -17 61 -26 51 0 30 23 15 17 23 0 9 -10 24 -8Z", white);
            path("M20 -26 L37 -17 61 -26 51 0 30 23 15 17 23 0 9 -10 24 -8Z", "#387eae", 1.4);
            path("M25 -8 L39 -3 28 0Z M38 6 L29 15 42 10Z", "#15649e");
            path("M20 14 Q-10 6 -16 30 M31 18 Q14 41 -7 34", "#f5ca70", 1.5);
            break;
        case "orbit":
        case "nova": {
            const burst = kind === "nova";
            c.rotate(-0.4);
            for (let i = 0; i < 3; i++) {
                const r = 30 + i * 15 + (burst ? 48 * p : 28 * (1 - p));
                const a = tau * t + i * 2.1;
                ring(0, 0, r, r * .37, ["#ff67c6", "#9666ff", "#59daff"][i]);
                c.save();
                c.translate(r * Math.cos(a), r * .37 * Math.sin(a));
                path("M0 -10 L2 -2 8 0 2 2 0 10 -2 2 -8 0 -2 -2Z", white);
                c.restore();
                c.rotate(.37);
            }
            if (burst) radial(12, i => {
                c.translate(0, 18 * p);
                c.scale(1 - t, p);
                path("M-4 0 L0 91 4 0Z", i % 3 ? "#ff92dc" : white);
            });
            break;
        }
        case "thread":
            for (let i = 0; i < 12; i++) {
                const y = 78 - ((i * 13 + t * 170) % 156);
                const h = 24 * Math.sin(i + t * tau);
                path(`M-63 ${y} Q0 ${y + h} 63 ${y - 26}`, i % 4 ? "#ff123b" : "#ffba38", 1.7);
            }
            c.scale(p, p);
            path("M-55 -32 L0 -5 55 -32 0 18Z", "#ce0026");
            path("M-44 -24 L0 2 44 -24 0 9Z", white);
            break;
        case "cut":
            radial(2, () => {
                c.rotate(.8 - .4 * p);
                c.scale(1, p);
                path("M-7 0 L0 -118 9 -24 4 0Z", "#ff153c");
                path("M-4 0 L0 -118 0 0Z", white);
                ring(0, 19, 9, 15, "#ed0036", 5);
            });
            break;
        case "eye":
            c.scale(1, Math.min(1, t * 6));
            path("M-56 0 Q0 -49 56 0 Q0 49 -56 0Z", "#071537");
            ring(0, 0, 21, 21, "#19eaff", 4);
            ring(0, 0, 13, 13, "#9975ff", 4);
            ring(0, 0, 7, 7, "#ff3864");
            if (t > .24) {
                c.scale(1, Math.min(1, (t - .24) * 6));
                path("M-41 -78 L-14 -36 -20 -23 8 14 4 25 51 86 M-20 -23 L-38 -14 -57 -32 M8 14 L32 17 45 49", "#ff174d", 3);
                path("M-74 78 L72 -82 4 1Z", white);
            }
            break;
        // 混沌地王：赤剑钉入裂隙；冥府向内收束，陆离向外崩解。
        case "stone":
        case "rift": {
            const guard = kind === "stone";
            const hit = Math.max(0, Math.min(1, (t - .28) / .5));
            const red = "#f22153";
            c.translate(0, 42);
            c.save();
            c.scale(.35 + p * .65, .31);
            c.rotate((guard ? -1 : 1) * t);
            ring(0, 0, 72, 72, red, 3);
            ring(0, 0, 63, 63, "#ff9c98", 1.3);
            radial(7, () => path("M-9 65 L0 84 9 65 0 72Z", "#a4113e"));
            c.restore();
            if (hit) {
                c.save();
                c.scale(1, .56);
                radial(7, i => {
                    c.scale(hit, hit);
                    c.rotate(i * .07);
                    path("M0 0 L-7 32 7 38 -9 112 13 36 1 30Z", "#390920");
                    path("M0 0 L-4 31 10 37 -9 112", red, 2.5);
                });
                c.restore();
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side,1);
                    for (let i = 0; i < 4; i++) {
                        c.save();
                        const h = guard ? hit : Math.sin(hit * 2.6);
                        c.translate(23 + i * 14 + (guard ? 26 * (1-hit) : 22 * hit), 10 - i * 5);
                        c.rotate(.12 + i * .13);
                        c.scale(.85, h * (i % 2 ? .75 : 1.1));
                        path("M-10 0 L-13 -45 4 -78 11 -18 6 0Z", "#240f29");
                        path("M-13 -45 L4 -78 -3 -31 6 0Z", "#8b2448");
                        path("M-10 0 L-13 -45 4 -78", "#ff6281", 2);
                        c.restore();
                    }
                    c.restore();
                }
            }
            c.save();
            if (guard) {
                c.translate(-34, 5);
                c.rotate(.13);
            } else c.rotate(.46);
            c.translate(0, -121 * Math.max(0, 1 - t / .28));
            path("M0 9 L-8 -58 -4 -89 4 -89 8 -58Z", "#260d29");
            path("M0 9 L-8 -58 -4 -89 0 -66Z", "#f34363");
            path("M0 9 L8 -58 4 -89", "#ffe9d9", 2);
            path("M-5 -86 L-29 -101 -17 -79 -4 -73 0 -60 4 -73 17 -79 29 -101 5 -86Z", "#4f112e");
            path("M-29 -101 L-17 -79 -4 -73 0 -60 4 -73 17 -79 29 -101 M0 -85 V-113", "#ffa26e", 2);
            path("M0 -93 L6 -82 0 -72 -6 -82Z", red);
            c.restore();
            if (hit) {
                c.translate(0, -45);
                if (guard) {
                    for (let i = 0; i < 12; i++) {
                        c.save();
                        const life = (t * 1.45 + i * .31) % 1;
                        c.translate(Math.cos(i * 4 + life) * 57, 61 - life * 142);
                        c.scale(1, Math.sin(Math.PI * life));
                        path("M0 10 Q-11 -2 2 -20 Q-2 -7 3 -8 Q6 1 0 10Z", "#ff336b");
                        path("M0 7 Q-4 0 0 -6Z", white);
                        c.restore();
                    }
                    c.scale(.71, .86);
                }
                c.rotate(guard ? -hit * 1.6 : -.78);
                c.scale(hit, hit);
                path("M-109 26 Q-29 -47 108 -37 Q-26 -22 -109 26Z", red);
                path("M-109 26 Q-29 -47 108 -37", "#fff1ef", 1.8);
                if (guard) {
                    c.rotate(Math.PI);
                    path("M-85 22 Q-14 -64 81 -41 Q-4 -52 -85 22Z", "#ff6e96");
                }
            }
            break;
        }
        // 雷之律者：荒闪的拔刀弧，浮雷的红紫雷柱与俱利伽罗的机械翼。
        case "heartSlash":
        case "bolt":
        case "kurikara": {
            const violet = "#a350ff";
            const crimson = "#ff175f";
            const guard = kind === "kurikara";
            c.shadowBlur *= .58;
            const bolt = kind === "bolt";
            if (guard) {
                c.translate(0, 18);
                for (const side of [-1, 1]) {
                    c.save();
                    c.scale(side * (.3 + .7 * p), 1);
                    path("M9 18 L40 -54 112 -104 83 -37 109 -50 67 21 81 14 44 64 48 25Z", "#140e27");
                    path("M17 12 L43 -51 112 -104 54 -41 36 3 97 -42 61 0 44 48 50 8Z", "#8525cd");
                    path("M25 -8 L43 -51 112 -104 M51 12 L98 -43 63 10 46 52", crimson, 2.4);
                    c.translate(49, -18);
                    c.rotate(.35);
                    ring(0,0,12,28,violet,3);
                    ring(0,0,7,19,"#ffbbfa",1.5);
                    path("M0 -22 L4 1 0 23 -4 1Z",crimson);
                    c.restore();
                }
                c.translate(0, 15 - 15 * p);
                path("M0 -28 L-34 -68 -22 -12 -34 -16 -19 15 0 40 19 15 34 -16 22 -12 34 -68Z", "#20102f");
                path("M-34 -68 L-12 -13 0 -23 12 -13 34 -68 M-23 -6 L-7 8 0 35 7 8 23 -6", violet, 3);
                path("M-25 -8 L-8 -2 -5 5Z M25 -8 L8 -2 5 5Z M0 -27 L5 -10 0 3 -5 -10Z",crimson);
                path("M-20 -5 L-8 1 M20 -5 L8 1",white,1.6);
            } else if (bolt) {
                c.save();
                c.translate(0, 43);
                c.scale(1, Math.min(1, t * 5));
                const forks = "M-4 -129 L-41 -103 -31 -94 -67 -64 -52 -68 -87 -23 M7 -76 L35 -98 29 -72 52 -81 73 -52 M-9 -48 L-34 -36 -41 -51 -63 -13";
                const spine = "M19 -179 L12 -153 -3 -139 1 -132 -10 -115 0 -118 -4 -99 4 -93 -16 -64 -4 -69 -9 -47 2 -33 -5 -18 -2 0";
                c.transform(1,0,.052 * Math.sin(t * 47),1,0,0);
                path(forks,violet,3);
                path(forks,"#ffdcff",1);
                c.lineJoin = "bevel";
                for (let i = 0; i < 6; i++) {
                    c.save();
                    c.translate(-3, -138 + i * 21);
                    c.scale(i % 2 ? -1 : 1, .72 + .24 * Math.sin(40*t + i));
                    c.rotate(.32 * Math.cos(i * 17 + Math.floor(t * 15)));
                    path("M0 0 L15 17 26 11 24 18 44 28 48 45 70 52 M44 28 L55 22 69 29", i%2 ? "#ff8ec8" : "#dfa8ff",1);
                    c.restore();
                }
                path(spine,"#6610ba",14);
                path(spine,crimson,7);
                path(spine,"#fff4ff",2.4);
                c.restore();
                if (t > .19) {
                    c.save();
                    c.translate(0,43);
                    c.scale(p,.26 * p);
                    ring(0,0,92,92,violet,5);
                    radial(9, () => path("M0 12 L8 57 -4 51 0 107",crimson,2));
                    c.restore();
                }
            } else {
                c.save();
                c.rotate(-.32);
                c.scale(1,.72);
                ring(0,0,53,53,violet,1.6);
                c.rotate(2.6 * p);
                radial(3, () => {
                    path("M0 -44 C-29 -42 -28 -8 0 -22 Q25 -33 41 -7 Q34 -44 0 -44Z", "#a62987");
                    path("M0 -44 Q31 -46 41 -7", "#ff68d1",2);
                });
                c.restore();
            }
            if (!guard && t > .16) {
                const swing = Math.min(1,(t-.16)*3.8);
                c.rotate(bolt ? .24 : -.34);
                c.translate(0, 19 - 18 * swing);
                c.scale(swing * .78, 1);
                path("M-129 14 Q-9 -21 129 -4 Q17 -3 -129 14Z", "#700bb9");
                path("M-129 14 Q-9 -16 129 -4 Q17 1 -129 14Z",crimson);
                path("M-129 14 Q-9 -10 129 -4",white,2.2);
                path("M-99 21 L-50 10 -61 18 22 6 M51 -13 L79 -19 70 -12 110 -18",violet,1.6);
                c.translate(-90 + 173 * swing,-4);
                path("M0 -40 L3 -3 22 0 3 3 0 40 -3 3 -22 0 -3 -3Z",white);
            }
            break;
        }
        case "wave":
        case "shark":
            c.translate(0, 34 - 24 * p);
            if (kind === "shark") {
                c.save();
                c.translate(120 * t - 60, -10);
                c.rotate(-.35);
                path("M70 0 Q44 -23 8 -19 L-14 -44 -12 -16 -47 -6 -76 -28 -64 0 -74 19 -47 6 -4 13 -18 30 16 15 53 12 36 3Z", "#052959");
                path("M-47 -6 Q28 -36 70 0 L36 3 53 12", "#5deaff", 2);
                path("M30 -10 L42 -6 36 -4Z", white);
                c.restore();
            }
            for (let i = 0; i < 3; i++) {
                c.rotate(.22);
                const r = 32 + (p * 50 + i * 17) % 51;
                ring(0, 0, r, r * .34, "#15bbff", 4);
                c.save();
                c.scale(r / 80, r / 80);
                path("M-80 0 Q-82 -51 -38 -38 Q-63 -35 -55 -15 Q-71 -12 -80 0", "#95faff");
                c.restore();
            }
            break;
    }
}
