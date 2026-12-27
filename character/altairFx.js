import { lib, game, ui, _status } from "noname";

// 刀尖沿局部 +Y。材质、护手和辉光预绘一次，所有座位共享同一画布与时钟。
const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const ease = x => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;
const colors = ["#53dcff", "#ff345d"];
const cache = new Map();
// 音效只在本机播放。不同动作各复用一个播放器，齐移和归刃每批各响一次。
const sounds = new Map();
function clip(name) {
    if (!sounds.has(name)) sounds.set(name, new globalThis.Audio((lib.assetURL || "") + "extension/朔夜/audio/altair/" + name + ".mp3"));
    return sounds.get(name);
}
function cue(name) {
    if (!lib.config.background_audio || !globalThis.Audio || document.hidden || _status.over) return;
    const volume = clamp(Number(lib.config.volumn_audio ?? 8) / 8);
    if (!volume) return;
    const audio = clip(name);
    if (!audio.paused && audio.currentTime < 0.12) return;
    audio.volume = volume * 0.74;
    if (audio.currentTime) audio.currentTime = 0;
    // 浏览器可能拒绝首次自动播放。无需等待，也不在下一次点击补播。
    audio.play()?.catch(() => {});
}
function sprite(red) {
    if (cache.has(red)) return cache.get(red);
    const c = document.createElement("canvas");
    const detail = (globalThis.devicePixelRatio || 1) > 1.5 && !lib.config.low_performance ? 3 : 2;
    c.width = 48 * detail; c.height = 144 * detail;
    const g = c.getContext("2d");
    g.scale(detail, detail); g.translate(24, 9);
    const glow = colors[red];
    const paint = (d, fill, edge, width = 0.6) => {
        const path = new Path2D(d);
        if (fill) { g.fillStyle = fill; g.fill(path); }
        if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(path); }
    };
    const metal = (x, y, a, b, stops) => {
        const grad = g.createLinearGradient(x, y, a, b);
        stops.forEach(([u, color]) => grad.addColorStop(u, color));
        return grad;
    };
    const brass = metal(-8, 0, 8, 1, [[0,"#7e422b"],[0.23,"#ffea98"],[0.45,"#945225"],[0.7,"#ffce62"],[0.85,"#fffbe2"],[1,"#bb6a28"]]);
    const steel = metal(0, 28, -4, 119, [[0,"#283457"],[0.13,"#efefff"],[0.23,"#8f9acf"],[0.43,"#283b68"],[0.55,"#e9fcff"],[0.62,"#758cb9"],[0.82,"#28395d"],[1,"#f0fdff"]]);
    const blade = "M-4 27 L5.5 27 Q6 88 -5 125 Q-6 113 -4 94 Q-1 61 -4 27Z";
    const basket = "M2 1 Q13 4 13 19 L10 28 L-11 30 L-12 26 L5 24 Q14 9 2 5Z";
    g.shadowColor = red ? "#ff002b" : "#008dff";
    g.shadowBlur = 6.5 * detail;
    for (const d of [blade, basket]) {
        paint(d, glow, glow, 2.6);
        paint(d, glow, glow, 1.4);
    }
    g.shadowBlur = 1.75 * detail;
    paint(blade, steel, "#f5feff", 1);
    paint("M-4 27 L-1 30 Q1 85 -5 125 Q-2 68 -4 27", "#141e40");
    paint("M5 28 Q6 82 -5 125 Q3 77 3 32Z", "#fff");
    paint("M1 34 Q2 72 -3 101", null, red ? "#ffbac7" : "#aefaff", 0.7);
    g.shadowBlur = 0;
    paint("M-2 2 L3 2 L3 25 L-2 25Z", "#171736", "#fff6d7");
    for (let j = 5; j < 23; j += 3) paint("M-2 " + j + "l5 -2", null, "#a59aa3", 0.8);
    paint(basket, brass, "#fff1cc", 0.8);
    paint("M-4 1 L0 -1 L5 1 L4 5 L-3 5Z M-6 28 L6 27 L5 35 L1 32 L-3 36Z", brass, "#663b29");
    paint("M-1 26 L1 23 L4 26 L1 30Z", glow, "#fff", 0.65);
    cache.set(red, c);
    return c;
}
// 仅选中君临时预热，牌图解码和材质准备均不阻塞结算。
let warmTask, cardArt;
function warm() {
    if (typeof document === "undefined" || warmTask || cache.has("slash")) return;
    const path = lib.card?.sy_alt_saber?.image;
    if (typeof path === "string" && path.startsWith("ext:") && globalThis.Image) {
        cardArt = new globalThis.Image();
        cardArt.decoding = "async";
        cardArt.src = (lib.assetURL || "") + "extension/" + path.slice(4);
        cardArt.decode?.().catch(() => {});
    }
    const prepare = () => {
        warmTask = null;
        if (!_status.over) {
            sprite(0); sprite(1);
            light("slash"); light("tail"); light("flare");
            if (lib.config.background_audio && globalThis.Audio && lib.config.volumn_audio !== 0) {
                for (const name of ["order", "march", "recall"]) clip(name);
            }
        }
    };
    warmTask = globalThis.requestIdleCallback ? globalThis.requestIdleCallback(prepare, { timeout: 140 }) : globalThis.setTimeout(prepare, 0);
}
let star;
function spark(g, x, y, r, color) {
    if (r < 0.55) return;
    star ??= new Path2D("M-1 0L-.12 -.12L0 -1.6L.12 -.12L1 0L.12 .12L0 1.6L-.12 .12Z");
    g.save(); g.translate(x, y); g.scale(r, r);
    g.fillStyle = color; g.fill(star); g.restore();
}
function sword(g, x, y, length, angle, red, opacity, t, seed = 0) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(length / 125, length / 125);
    const pulse = Math.sin(t * 4.3 + seed);
    g.globalAlpha = opacity * (0.9 + 0.1 * pulse);
    g.drawImage(sprite(red), -24, -71, 48, 144);
    const glint = (t * 0.43 + seed * 0.23) % 1;
    g.globalAlpha = opacity * Math.sin(Math.PI * glint);
    spark(g, 4 - 8 * glint * glint, -26 + 87 * glint, 6, "#ffffff");
    g.restore();
}
function arc(g, x, y, rx, ry, a, b, color, alpha, w) {
    g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = w;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, a, b); g.stroke(); g.restore();
}
function hover(g, q, count, order, t, alpha = 1) {
    const red = +(order === 1), reverse = order === -1, col = colors[red];
    const u = t * 2.5 + q.seed;
    const y = q.y + Math.sin(u) * q.l * 0.046;
    const angle = reverse ? -0.43 + 0.045 * Math.sin(u) : 0;
    const n = Math.min(count, 6);
    const center = q.x - Math.sin(angle) * q.l * 0.42;
    const base = q.y + q.l * 0.58;
    arc(g, center, base, q.l * 0.23, q.l * 0.056, 0, tau, col, alpha * 0.48, 1.25);
    const rot = t * (reverse ? -3.5 : 2);
    for (let k = 0; k < 3; k++) {
        const a = rot + k * tau / 3;
        arc(g, center, base, q.l * 0.29, q.l * 0.08, a, a + 1.18, col, alpha * 0.88, 1.3);
    }
    for (let i = 0; i < n; i++) {
        const offset = (i - (n - 1) / 2) * q.l * 0.19;
        sword(g, q.x + offset, y - Math.abs(offset) * 0.28, q.l, angle, red, alpha, t, q.seed + i);
    }
    g.save();
    for (let i = 0; i < 7; i++) {
        const v = (t * 0.48 + i * 0.27 + q.seed) % 1;
        g.globalAlpha = alpha * Math.sin(v * Math.PI);
        spark(g, q.x + q.l * 0.21 * Math.sin(i * 43 + u * 0.7), base - v * q.l * 0.93, 1.2 + i % 3, i % 3 ? col : "white");
    }
    g.restore();
}
// 同一时刻只绘制一种环阵。后弧经过立绘时被遮挡，前弧按纵深改变大小。
function standby(g, q, t) {
    // 无实体军刀时，两侧半透明的残影只随呼吸起伏，不使用悬刀靶环或攻防阵。
    const pulse = Math.sin(t * 2.1 + q.seed);
    const y = q.cy + q.h * (0.09 + 0.023 * pulse);
    for (const side of [-1, 1]) {
        const x = q.cx + side * q.w * (0.475 + 0.019 * pulse);
        const len = q.l * 0.82;
        const a = side * (0.31 + 0.04 * pulse);
        const k = 0.6 + 0.09 * pulse;
        sword(g, x, y, len, a, 0, k, t, side + 2);
        g.save();
        g.globalAlpha = k;
        const v = (t * 0.38 + (side > 0 ? 0.5 : 0)) % 1;
        spark(g, x + side * (v - 0.5) * len * 0.4, y + (0.5 - v) * len, 4 * Math.sin(v * Math.PI), "#9beaff");
        g.restore();
    }
}
function orbit(g, q, offensive, order, t) {
    const red = +(order === 1), col = colors[red];
    const x = q.cx, y = q.cy + q.h * (offensive ? 0.045 : 0.015);
    const rx = q.w * (offensive ? 0.59 : 0.63), ry = q.h * (offensive ? 0.22 : 0.226);
    const rot = (order === -1 ? -1 : 1) * t * (red ? 0.18 : offensive ? 1.46 : 0.78);
    const total = offensive ? 12 : 10;
    const spin = order === -1 ? -1 : 1;
    for (const back of [true, false]) {
        g.save();
        if (back) {
            g.beginPath(); g.rect(-5, -5, g.canvas.width + 10, g.canvas.height + 10);
            g.rect(q.cx - q.w * 0.47, q.cy - q.h * 0.48, q.w * 0.94, q.h * 0.96); g.clip("evenodd");
        }
        for (let i = 0; i < total; i++) {
            const a = rot + i * tau / total, dx = Math.cos(a), dy = Math.sin(a);
            if ((dy < 0) !== back) continue;
            const b = x + rx * dx, c = y + ry * dy;
            const phase = (t * 0.64 + i / 3.4) % 1;
            const aa = a - spin * phase * 0.45;
            spark(g, x + rx * (1 + 0.12 * phase) * Math.cos(aa), y + ry * Math.sin(aa) - phase * 12, 2.8 * Math.sin(phase * Math.PI), "#c4f6ff");
            const angle = offensive ? Math.atan2(ry * dy, rx * dx) - Math.PI / 2 : 0;
            const len = offensive ? q.l * (0.33 + 0.43 * Math.abs(dx)) : q.l * (0.59 + dy * 0.105);
            const r = offensive ? len * 0.36 : 0;
            sword(g, b - r * Math.sin(angle), c + r * Math.cos(angle) + Math.sin(t * 3 + i) * 2, len, angle, red, back ? 0.63 : 0.97, t, i);
            spark(g, b, c, 2 + 2 * Math.sin(t * 3 + i), col);
        }
        g.restore();
    }
}

// 刀光、飞行尾迹和刃尖辉芒的纹理只生成一次。热路径只缩放、裁切和叠加。
function light(kind) {
    if (cache.has(kind)) return cache.get(kind);
    const c = document.createElement("canvas");
    const flare = kind === "flare", tail = kind === "tail";
    c.width = flare ? 152 : 576;
    c.height = flare ? 152 : tail ? 64 : 112;
    const g = c.getContext("2d");
    g.translate(0, c.height / 2);
    // 将白色刃芯与较宽的钴蓝散射光分开，保持刀锋锐利。
    const haze = (x, w, h, color) => {
        g.save(); g.translate(x, 0); g.scale(w, h);
        const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        grad.addColorStop(0, color); grad.addColorStop(0.4, "#137fff86"); grad.addColorStop(1, "#244bff00");
        g.fillStyle = grad; g.fillRect(-1,-1,2,2);
        g.restore();
    };
    const blade = (a, b, y, lift, r, color) => {
        const d = b - a;
        g.beginPath(); g.moveTo(a, y);
        g.bezierCurveTo(a + d * 0.4, y + lift - r, b - d * 0.24, y + lift - r, b, y);
        g.bezierCurveTo(b - d * 0.24, y + lift + r, a + d * 0.4, y + lift + r, a, y);
        g.fillStyle = color; g.fill();
    };
    if (flare) {
        haze(76, 76, 76, "#edfffffc");
        blade(0, 152, 0, 0, 7, "#65dfff");
        blade(0, 152, 0, 0, 3.5, "#ffffff");
        g.translate(76, 0); g.rotate(Math.PI / 2);
        blade(-65, 65, 0, 0, 4, "#f4ffff");
    } else if (tail) {
        const glow = g.createLinearGradient(0, 0, 576, 0);
        for (const [p, color] of [[0,"#084aff00"],[0.43,"#0e66ff40"],[0.8,"#27c5ffb0"],[1,"#f4ffff"]]) glow.addColorStop(p,color);
        g.fillStyle = glow; g.beginPath(); g.moveTo(0,0); g.lineTo(576,-16); g.lineTo(576,16); g.fill();
        blade(0,576,0,-1,5,glow);
        blade(45,571,-2,-21,1.4,glow);
        blade(72,575,2,25,1.7,glow);
        blade(208,576,0,0,2,"#d0fbffbd");
    } else {
        haze(280, 287, 55, "#159aff");
        blade(0,576,0,-1,19,"#034bff65");
        blade(0,576,0,-1,11,"#168fffda");
        blade(12,570,0,-1,7,"#5aeaff");
        blade(3,576,0,-1,3.9,"#ffffff");
        blade(35,540,1,22,1.75,"#5adfffcb");
        blade(26,512,0,16,0.96,"#ffffffd0");
        blade(90,568,0,-17,1.25,"#98faffc9");
        blade(36,286,-9,-14,0.9,"#448dffca");
    }
    cache.set(kind, c);
    return c;
}
function trail(g, x, y, dx, dy, width, opacity) {
    const distance = Math.hypot(dx, dy);
    if (opacity <= 0 || distance < 1) return;
    g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx));
    g.globalAlpha = opacity;
    g.drawImage(light("tail"), -distance, -width * 4, distance, width * 8);
    g.restore();
}
// 每一刀沿归刃方向扫出，白芯先亮、冰蓝余光后退。掠过其他牌时只留较细的锋线。
function slash(g, x, y, angle, span, ms, damage) {
    const direct = damage > 0;
    const life = direct ? 395 : 246;
    if (ms < 0 || ms >= life) return;
    const u = ms / life;
    const front = 1 - (1 - clamp(ms / (direct ? 92 : 60))) ** 2;
    const tail = ease(clamp((u - 0.29) / 0.85)) * 0.78;
    const opacity = 1 - ease(clamp((u - 0.21) / 0.79));
    const hot = 1 - ease(clamp((ms - 62) / 205));
    const h = span * (direct ? 0.255 : 0.14) * (0.32 + 0.68 * hot);
    const strip = light("slash");
    g.save(); g.translate(x, y); g.rotate(angle);
    const start = (tail - 0.5) * span, length = span * (front - tail);
    if (length > 0) {
        g.globalAlpha = opacity * (direct ? 1 : 0.72);
        g.drawImage(strip, tail * strip.width, 0, (front - tail) * strip.width, strip.height, start, -h / 2, length, h);
    }
    if (direct && damage > 1 && ms > 39) {
        // 多点伤害多一缕平行刀光，保持同一出刀方向。
        const echo = clamp((ms - 39) / 72);
        g.globalAlpha = opacity * 0.76;
        g.drawImage(strip, 0, 0, echo * strip.width, strip.height, -span * 0.42, span * 0.045 - h * 0.18, span * 0.82 * echo, h * 0.36);
    }
    if (hot > 0) {
        const size = span * (direct ? 0.46 : 0.21) * hot;
        g.globalAlpha = hot * (direct ? 1 : 0.66);
        g.drawImage(light("flare"), (front - 0.5) * span * 0.83 - size / 2, -size / 2, size, size);
    }
    if (direct && u < 0.86) {
        // 锋口迸出的碎光顺着飞行方向散开，避免在牌心形成固定的叉号。
        const f = 1 - (1 - u) ** 3;
        g.globalAlpha = opacity * (1 - u);
        g.fillStyle = "#bcf6ff"; g.beginPath();
        for (let i = 0; i < (lib.config.low_performance ? 5 : 11); i++) {
            const dx = span * (f * (0.38 + (i % 5) * 0.105) - 0.28 + (i % 3) * 0.085);
            const dy = (i % 2 ? 1 : -1) * span * f * (0.042 + ((i * 7) % 13) * 0.013);
            g.moveTo(dx,dy); g.lineTo(dx - span * 0.103,dy * 0.75);
            g.lineTo(dx - span * 0.03,dy + (i % 2 ? -1.45 : 1.45)); g.closePath();
        }
        g.fill();
    }
    g.restore();
}
// 用线段与每张武将牌矩形的相交区间确定斩痕位置，不给途经者追加伤害。
function crossing(from, dx, dy, q) {
    let lo = 0, hi = 1;
    for (const [d, center, r] of [[dx, q.cx - from.x, q.w / 2], [dy, q.cy - from.y, q.h / 2]]) {
        if (Math.abs(d) < 0.001) {
            if (Math.abs(center) > r) return;
        } else {
            const a = (center - r) / d, b = (center + r) / d;
            lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
        }
    }
    if (lo <= hi) return (lo + hi) / 2;
}
const flight = 238;
// 收刀前固定发射点和相交位置。受击震动只影响刀痕，不能把已飞出的军刀拖回去。
function route(from, me, all, count) {
    const dx = me.cx - from.cx, dy = me.cy - from.cy;
    const distance = Math.hypot(dx, dy);
    const angle = Math.atan2(dy,dx), aim = Math.atan2(-dx,dy);
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const back = Math.min(distance * 0.32, from.l * 0.44);
    const x = from.cx - nx * back, y = from.cy - ny * back;
    const length = distance + back;
    const marks = [];
    const start = { x, y };
    for (const q of all.values()) {
        if (q === from || q === me) continue;
        const hit = crossing(start, nx * length, ny * length, q);
        if (hit == null) continue;
        // 飞行进度为 f(0.8+0.2f)，按反函数计算刀尖到达时刻。
        const f = Math.max(0, hit - from.l * 0.38 / length);
        marks.push({ x: x + nx * length * hit, y: y + ny * length * hit,
            start: flight * (Math.sqrt(4 + 5 * f) - 2), span: q.w * 1.37 });
    }
    return { from, x, y, angle, aim, nx, ny, length, marks, n: Math.min(count, 10) };
}
function recall(g, path, turnTime, ms, t) {
    const { from, x, y, angle, aim, nx, ny, length, marks, n } = path;
    const pivot = ease(clamp(1 + ms / turnTime));
    const progress = clamp(ms / flight);
    const f = progress * (0.8 + 0.2 * progress);
    if (progress < 1) {
        const cx = mix(from.x, x, pivot) + nx * length * f;
        const cy = mix(from.y, y, pivot) + ny * length * f;
        const a = aim * pivot, c = Math.cos(a), s = Math.sin(a);
        const dist = Math.min(0.48, f) * length;
        for (let i = 0; i < n; i++) {
            const spread = (i - (n - 1) / 2) * from.l * 0.195;
            const offset = spread * (1 - f);
            const bx = cx + c * offset, by = cy + s * offset;
            const bearing = a + pivot * Math.atan2(spread, length);
            if (f) trail(g, bx, by, -Math.sin(bearing) * dist, Math.cos(bearing) * dist, 3.25, 0.91);
            sword(g, bx, by, from.l, bearing, 0, 1, t, i);
        }
    }
    if (ms >= 0) for (const hit of marks) slash(g, hit.x, hit.y, angle, hit.span, ms - hit.start, 0);
}
let layer, ctx, frame, owner, motion, last = 0, measured = -Infinity;
let width, height, ox = 0, oy = 0, scale, wake, openingUntil = 0;
const seats = new Map();
const impacts = new Map();
function strike(id, amount) {
    if (!layer || _status.over || !owner?.isIn()) return;
    const now = performance.now(), path = motion?.routes?.get(id);
    const q = path?.from || seats.get(id), me = seats.get(owner.playerid);
    if (!q || !me) return;
    const angle = path?.angle ?? Math.atan2(me.cy - q.cy, me.cx - q.cx);
    const span = Math.min(q.w / Math.max(0.01, Math.abs(Math.cos(angle))), q.h / Math.max(0.01, Math.abs(Math.sin(angle)))) * 1.46;
    const start = path ? Math.max(now, motion.start + motion.launch) : now;
    impacts.set(id, { amount, start, seat: q, angle, span, cx: q.cx, cy: q.cy });
}
function cardBox(b, rect) {
    return { w: b.width, h: b.height, cx: b.left - rect.left + b.width / 2, cy: b.top - rect.top + b.height / 2 };
}
function paintImpacts(g, now) {
    for (const [id, hit] of impacts) {
        const age = now - hit.start;
        if (age >= 395) { impacts.delete(id); continue; }
        if (age < 0) continue;
        // 只读正在受击的牌。被移出界面时仍可在上一帧牌心完成斩击。
        const b = hit.seat.p.getBoundingClientRect();
        if (b.width && b.height) {
            hit.cx = b.left - ox + b.width / 2;
            hit.cy = b.top - oy + b.height / 2;
        }
        slash(g, hit.cx, hit.cy, hit.angle, hit.span, age, hit.amount);
    }
}
function refresh() { measured = -Infinity; }
function measure() {
    const rect = layer.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ox = rect.left; oy = rect.top;
    const budget = lib.config.low_performance ? 960000 : 1920000;
    const ratio = Math.min(devicePixelRatio || 1, lib.config.low_performance ? 1 : 1.5, Math.sqrt(budget / (rect.width * rect.height)));
    if (rect.width !== width || rect.height !== height || scale !== ratio) {
        width = rect.width; height = rect.height; scale = ratio;
        layer.width = Math.ceil(width * scale); layer.height = Math.ceil(height * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.imageSmoothingQuality = "low";
    }
    seats.clear();
    for (const p of game.players) {
        if (!p.isIn()) continue;
        const b = p.getBoundingClientRect();
        if (!b.width || !b.height) continue;
        const { w, h, cx, cy } = cardBox(b, rect);
        const l = Math.min(h * 0.61, w * 0.86, height * 0.23);
        const top = b.top - rect.top;
        const x = cx + w * 0.29 * clamp(1 - top / (l * 0.7)), y = Math.max(l * 0.61, top - l * 0.205);
        seats.set(p.playerid, { p, cx, cy, w, h, x, y, l, seed: seats.size * 1.38,
            armed: p === owner && !!p.getEquip("sy_alt_saber"), count: p.getExpansions("sy_alt_junlin").length, order: p.storage.sy_alt_order || 0 });
    }
}
function paint(now) {
    if (_status.over || !layer || !owner?.storage?.sy_alt_active || owner.removed) return stop();
    // 暂离、死亡时暂停绘制。回场或复活后自动恢复，不在场外空转。
    if (!owner.isIn()) {
        layer.style.visibility = "hidden";
        motion = null;
        impacts.clear();
        if (!wake && globalThis.MutationObserver) {
            wake = new globalThis.MutationObserver(() => {
                if (!owner?.isIn()) return;
                wake.disconnect();
                wake = null;
                refresh();
                frame = requestAnimationFrame(paint);
            });
            wake.observe(owner, { attributes: true, attributeFilter: ["class"] });
        }
        return;
    }
    if (layer.isConnected === false && document.body) document.body.appendChild(layer);
    if (layer.style?.visibility === "hidden") layer.style.visibility = "";
    frame = requestAnimationFrame(paint);
    if (document.hidden || now - last < (motion || impacts.size ? 14 : now < openingUntil ? 48 : lib.config.low_performance ? 48 : 30)) return;
    last = now;
    if (now - measured > (now < openingUntil ? 90 : motion ? 360 : 145)) { measure(); measured = now; }
    if (!width) return;
    const g = ctx, t = now / 1000, me = seats.get(owner.playerid);
    g.clearRect(0, 0, width, height);
    if (!me) return;
    const age = motion ? now - motion.start : Infinity;
    const elapsed = age - (motion?.travel || 0);
    const flying = age - (motion?.launch || 0);
    if (motion?.returns.size && !motion.sounded && flying >= -180) {
        motion.sounded = true;
        if (flying < flight) cue("recall");
    }
    if (motion && (motion.returns.size ? flying >= flight + 250 : elapsed >= 0)) motion = null;
    for (const [id, q] of seats) {
        let count = q.count;
        if (motion && elapsed < 0) count = (motion.returns.get(id) || count) - (motion.incoming.get(id) || 0);
        if (motion && elapsed >= 0 && motion.returns.has(id)) count = 0;
        if (q === me) {
            if (count > 0 || q.armed) orbit(g, q, count > 0, motion && elapsed < 0 && motion.held.has(id) ? 1 : q.order, t);
            else standby(g, q, t);
        } else if (count > 0) hover(g, q, count, motion && elapsed < 0 && motion.held.has(id) ? 1 : q.order, t);
    }
    if (!motion) return paintImpacts(g, now);
    if (elapsed < 0) {
        const f = ease(clamp(age / motion.travel));
        for (const [a, b, n, dir] of motion.paths) {
            const from = seats.get(a), to = seats.get(b);
            if (!from || !to) continue;
            const dx = to.x - from.x, dy = to.y - from.y;
            const x = from.x + dx * f, y = mix(from.y, to.y, f) + Math.sin(f * Math.PI) * (dir === -1 ? 1 : -1) * Math.min(28, from.y * 0.32);
            // 以屏幕上的实际行进方向为准，左右移位时刀把领先，起落时回正。
            const speed = 4 * f * (1 - f);
            const side = dx / Math.max(1, Math.hypot(dx, dy));
            const lean = (Math.PI / 6) * Math.sign(side) * Math.sqrt(Math.abs(side)) * speed;
            const l = mix(from.l, to.l, f) * (1 - 0.055 * (1 - side * side) * speed);
            for (let i = 0; i < Math.min(n, 6); i++) {
                const bx = x + (i - (Math.min(n, 6) - 1) / 2) * l * 0.18;
                trail(g, bx, y, dx * 0.24, dy * 0.24, 2.3, Math.sin(f * Math.PI));
                sword(g, bx, y, l, lean, 0, 1, t, i);
            }
        }
    } else {
        for (const path of motion.routes.values()) recall(g, path, motion.launch - motion.travel, flying, t);
        const flash = Math.sin(Math.PI * clamp((flying - flight + 34) / 188));
        if (flash > 0.001) {
            const r = me.w * 0.37 * flash;
            g.drawImage(light("flare"), me.cx - r, me.cy - r, 2 * r, 2 * r);
        }
    }
    paintImpacts(g, now);
}
function stop() {
    cancelAnimationFrame(frame);
    wake?.disconnect();
    if (warmTask != null) {
        if (globalThis.cancelIdleCallback) globalThis.cancelIdleCallback(warmTask);
        else globalThis.clearTimeout(warmTask);
    }
    wake = warmTask = cardArt = null;
    openingUntil = 0;
    layer?.remove();
    layer = ctx = owner = motion = null;
    width = height = last = 0;
    seats.clear(); cache.clear(); impacts.clear();
    for (const audio of sounds.values()) audio.pause();
    sounds.clear();
}
function play(p, mode, data) {
    if (!p || typeof document === "undefined" || !document.body || _status.over) return;
    if (!layer) {
        layer = document.createElement("canvas");
        layer.className = "sy-alt-sabers";
        layer.setAttribute("aria-hidden", "true");
        layer.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;contain:strict;z-index:16;";
        ctx = layer.getContext("2d");
        if (!ctx) return stop();
        document.body.appendChild(layer);
        frame = requestAnimationFrame(paint);
    }
    if (wake && p !== owner) {
        wake.disconnect();
        wake = null;
        frame = requestAnimationFrame(paint);
    }
    owner = p;
    if (mode === "opening") { openingUntil = performance.now() + 500; warm(); }
    if (mode === "opening" || mode === "order") cue(mode);
    measured = -Infinity;
    if (mode === "march") {
        const [paths, groups, held = [], launch = paths.length ? 420 : 110] = data;
        if (paths.length) cue("march");
        const incoming = new Map(), routes = new Map();
        for (const [, id, n] of paths) incoming.set(id, (incoming.get(id) || 0) + n);
        measure();
        const me = seats.get(p.playerid);
        for (const [id, count] of groups) {
            const q = seats.get(id);
            if (q && me) routes.set(id, route(q, me, seats, count));
        }
        const travel = groups.length ? (paths.length ? launch * 0.74 : 0) : 490;
        measured = performance.now();
        motion = { start: measured, travel, launch, paths, routes, incoming, held: new Set(held), returns: new Map(groups) };
    }
}
function restore(rows) {
    let attempts = 0;
    function apply() {
        if ((!game.players.length || !lib.playerOL || !Object.keys(rows).some(id => lib.playerOL[id])) && attempts++ < 90) {
            requestAnimationFrame(apply);
            return;
        }
        for (const [id, values] of Object.entries(rows)) {
            const p = lib.playerOL?.[id];
            if (!p?.storage) continue;
            Object.assign(p.storage, values);
            if (values.sy_alt_active) play(p);
            for (const [k, v] of Object.entries(values)) {
                if ((k.startsWith("sy_alt_song_") && v) || (k === "sy_alt_zhuyuan" && v?.length)) p.markSkill(k);
            }
        }
    }
    requestAnimationFrame(apply);
}
lib.syAltFx = { play, strike, restore, stop, warm, refresh };
lib.onover.push(stop);
