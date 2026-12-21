import { lib } from "noname";

const active = new WeakMap();
const paths = new Map();
lib.shuoyePlayHeroFx = function (targets, kind, ticks, source) {
    if (typeof document === "undefined" || document.hidden || lib.config?.animation === false ||
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const list = Array.isArray(targets) ? targets : [targets];
    const light = !!lib.config?.low_performance || list.length > 2;
    for (const seat of list) {
        if (!seat?.isConnected) continue;
        try {
            play(seat, kind, ticks, source, light);
        } catch (err) {
            console.warn("[朔夜] 特效初始化失败", kind, err);
        }
    }
};

function play(seat, kind, ticks, source, light) {
    const side = Math.min(seat.offsetWidth, seat.offsetHeight) || 120;
    const size = Math.min(light ? 280 : 480, Math.ceil(side * 2.3 * (light ? 1 : Math.min(2, window.devicePixelRatio || 1))));
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.style.cssText = "position:absolute;left:50%;top:50%;width:" + side * 2.3 + "px;height:auto;transform:translate(-50%,-50%);pointer-events:none;z-index:100;transition:none";
    canvas.setAttribute("aria-hidden", "true");
    const duration = (kind === "nova" || kind === "wish" || ticks === 12) ? 1100 : 760;
    let angle = -.55;
    if (source?.isConnected) {
        const a = source.getBoundingClientRect();
        const b = seat.getBoundingClientRect();
        angle = Math.atan2(b.top + b.bottom - a.top - a.bottom, b.left + b.right - a.left - a.right);
    }
    active.get(seat)?.();
    seat.appendChild(canvas);
    const start = performance.now();
    let frame, last = -Infinity;
    function stop() {
        if (active.get(seat) !== stop) return;
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        canvas.remove();
        active.delete(seat);
    }
    active.set(seat, stop);
    const timer = setTimeout(stop, duration + 200);
    function tick(now) {
        const t = Math.max(0, (now - start) / duration);
        if (t >= 1 || !seat.isConnected || document.hidden) return stop();
        if (now - last >= (light ? 32 : 16)) {
            last = now;
            try {
                ctx.clearRect(0, 0, size, size);
                ctx.save();
                ctx.translate(size / 2, size / 2);
                ctx.scale(size / 280, size / 280);
                ctx.shadowBlur = light ? 0 : size / 65;
                ctx.globalAlpha = Math.min(1, t * 12, (1 - t) * 2.6);
                draw(ctx, kind, t, ticks, angle);
                ctx.restore();
            } catch (err) {
                stop();
                console.warn("[朔夜] 绘制特效失败", kind, err);
                return;
            }
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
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
                if (kind !== "thread" && paths.size < 160) paths.set(d, shape);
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
        // 天启星魂：以本次结算后的刻数作终点，逆转时指针退回一格。
        case "dial":
        case "rewind": {
            const back = kind === "rewind";
            const tint = back ? "#d89aff" : "#75eaff";
            const step = tau / 12;
            const hand = ticks + (back ? 1 : -1) * (1 - p);
            ring(0, 0, 65, 65, tint);
            ring(0, 0, 53, 53, "#ffdc86", 1);
            radial(12, i => {
                const lit = i < ticks;
                path("M0 -74 L5 -63 0 -54 -5 -63Z", lit ? "#ffe595" : "#424572");
                path("M0 -71 V-58", lit ? white : tint, 1.5);
                c.rotate(step / 2);
                path("M0 -64 V-60", tint, 2);
            });
            c.rotate(step * hand);
            path("M0 -60 L5 -7 0 19 -5 -7Z", tint);
            path("M0 -57 V0", white, 2);
            ring(0, 0, 7, 7, white);
            if (ticks === 12 || ticks === 0) {
                c.rotate(t * (back ? -1 : 1));
                radial(12, () => {
                    c.translate(0, -(back ? 117 - 52 * p : 65 + 52 * p));
                    path("M0 -15 L2 -2 8 0 2 2 0 15 -2 2 -8 0 -2 -2Z", back ? tint : white);
                });
            }
            break;
        }
        // 空元行者：五格只展示已经触发的位置，不读取其他手牌。
        case "folio":
            c.translate(0, 48 - 13 * p);
            for (let i = 1; i <= 5; i++) {
                const chosen = i === ticks;
                c.save();
                c.translate((i - 3) * 23, chosen ? -17 * p : 0);
                if (chosen) c.scale(1.18, 1.18);
                const leaf = "M-9 -16 H5 L9 -12 V16 H-9Z";
                path(leaf, chosen ? "#25568c" : "#132440cc");
                path(leaf, chosen ? "#ffdf89" : "#7ba9ce", 1.4);
                path("M-5 -11 H5 M-5 11 H5", "#92dcff", 1);
                c.shadowBlur = 0;
                c.fillStyle = chosen ? white : "#b8d3ed";
                c.font = "bold 13px serif";
                c.textAlign = "center";
                c.fillText("一二三四五"[i - 1], 0, 5);
                c.restore();
            }
            break;
        case "book":
            c.translate(0, 39 - p * 18);
            c.scale(p, 1);
            for (const side of [-1, 1]) {
                c.save();
                c.scale(side, 1);
                path("M0 -21 Q23 -39 58 -29 V25 Q26 16 0 32Z", "#233b70");
                path("M0 -21 Q23 -39 58 -29 V25 Q26 16 0 32Z", "#f9d591", 2);
                for (let i = 0; i < 4; i++) {
                    c.translate(0, 9);
                    path("M8 -20 Q25 -29 49 -24", "#b9ecff", 1);
                }
                c.restore();
            }
            for (let i = -2; i <= 2; i++) {
                c.save();
                c.translate(i * 17 * p, -16 - (73 - i * i * 8) * p);
                path("M0 -10 L2 -2 6 0 2 2 0 10 -2 2 -6 0 -2 -2Z", white);
                c.restore();
            }
            break;
        case "chain":
            c.rotate(-.28);
            for (let i = -3; i <= 3; i++) {
                ring(i * 19, 0, 13, i % 2 ? 5 : 9, "#86baff", 3);
            }
            c.scale(1, p);
            path("M22 -93 L-28 8 -3 3 -20 79 31 -17 6 -11Z", "#69ceff");
            path("M22 -93 L-16 2 13 -9 -20 79", white, 2);
            break;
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
        case "bolt":
            c.translate(0, 29);
            c.scale(1, Math.min(1, t * 7));
            c.transform(1, 0, .08 * Math.sin(42 * t), 1, 0, 0);
            path("M-4 -99 L-38 -85 -29 -74 -61 -55 M-12 -52 L32 -74 27 -49 62 -65", "#e563ff", 3);
            for (const [color, width] of [["#7b15ff", 12], ["#fa58ff", 6], [white, 2]]) {
                path("M22 -159 L-11 -96 11 -104 -23 -45 6 -58 -10 0", color, width);
            }
            ring(-10, 0, 65 * p, 17 * p, "#d786ff");
            break;
        case "stone":
        case "rift":
            if (kind === "stone") {
                c.translate(0, 32 * (1 - p));
                path("M0 -45 L40 -27 32 19 0 53 -32 19 -40 -27Z", "#45233c");
                path("M0 -45 L40 -27 32 19 0 53 -32 19 -40 -27Z M0 -32 V38 M-30 -20 L0 2 30 -20", "#ffa83e", 4);
            } else {
                c.scale(p, p);
                radial(5, () => path("M0 0 L-13 26 4 34 -12 82 13 30 -4 23Z", "#ff9529"));
            }
            radial(10, i => {
                c.translate(0, kind === "stone" ? 105 - 48 * p : 28 + 66 * p);
                c.rotate(i + t * 4);
                path("M-9 0 L-3 -14 8 -8 6 7Z", "#592947");
                path("M-9 0 L-3 -14 8 -8 -1 -9Z", "#ffc35d");
            });
            break;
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
