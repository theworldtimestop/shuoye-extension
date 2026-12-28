// The live player and the dust share a moving, torn edge. Never move, clone or delete
// a player node: equipment, death prevention, resurrection and other UI skins own it.
const clamp = x => Math.max(0, Math.min(1, x));
const palette = ["#201c23", "#342f33", "#615e5e", "#89827c", "#b7b4ae", "#e4d8c2", "#ffb353"];
let ashStyle;
const activeMasks = new WeakMap();
const dustLocks = new WeakSet();

// pending 只交接演出。单挑和对决的正式替补会在确认阵亡前复用这个座位。
export function isTitanDust(target) {
  return dustLocks.has(target) || target?.dataset?.shuoyeMbDust === "1";
}

// 先交接已扫完的蒙版，再让绝毁进入 dieAfter。终局可能在这里直接中止事件队列。
// 确认阵亡后再设为离场，保留 game.dead 和座次，不打断本体的死亡结算。
export function fadeTitanDead(target, pending = false, restoreSeat) {
  if (!target?.classList) return;
  if (dustLocks.has(target)) return;
  if (pending !== true && !target.classList.contains("dead")) {
    delete target.dataset.shuoyeMbDust;
    activeMasks.get(target)?.();
    return;
  }
  if (!ashStyle?.isConnected) {
    ashStyle = document.createElement("style");
    ashStyle.textContent = '[data-shuoye-mb-dust]{visibility:hidden!important;opacity:0!important;pointer-events:none!important;transition-property:none!important}';
    document.head.appendChild(ashStyle);
  }
  target.dataset.shuoyeMbDust = pending === true ? "pending" : "1";
  activeMasks.get(target)?.();
  if (pending === true) return;
  const alreadyOut = target.classList.contains("out");
  target.classList.add("out");
  const clear = () => {
    observe.disconnect();
    dustLocks.delete(target);
    if (!alreadyOut) target.classList.remove("out");
    delete target.dataset.shuoyeMbDust;
  };
  // 仅观察这名已化灰者。手工删掉 dead/out 也不能让原武将重新回场。
  const storage = target.storage, name = target.name1;
  const observe = new MutationObserver(() => {
    if (!target.classList.contains("dead")) {
      if ((target.storage !== storage && target.name1 !== name) || !restoreSeat?.(target)) return clear();
    } else if (!target.classList.contains("out")) target.classList.add("out");
    if (target.dataset.shuoyeMbDust !== "1") target.dataset.shuoyeMbDust = "1";
  });
  dustLocks.add(target);
  observe.observe(target, { attributes: true, attributeFilter: ["class", "data-shuoye-mb-dust"] });
}

// 裂边只取决于目标序号和画质，缓存常用的前八个位置。缓存不持有角色或动画节点。
const edges = [];
function makeEdge(index, low) {
  const key = index * 2 + Number(low);
  if (edges[key]) return edges[key];
  let seed = (index + 17) * 739;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mask = document.createElement("canvas");
  const w = mask.width = low ? 96 : 160, h = low ? 136 : 224;
  mask.height = h * 3;
  const c = mask.getContext("2d");
  const data = c.createImageData(w, h * 3);
  const phase = random() * 6.28;
  const edge = new Float32Array(w);
  // Precompute the alpha field once, then move it by two card heights. The two
  // outer thirds guarantee a completely intact start and a completely empty end.
  for (let i = 0; i < w; i++) {
    const x = i / w;
    edge[i] = 1.18 + .64 * x + .058 * Math.sin(x * 14 + phase)
      + .025 * Math.sin(x * 33 - phase) + .018 * Math.cos(x * 72 + phase) + .047 * (random() - .5);
    for (let j = h; j < 3 * h; j++) {
      const d = j / h - edge[i];
      const noise = d < -.09 ? 0 : d > .12 ? 1 : clamp(.52 + d * 7 + 1.04 * (random() - .5));
      data.data[(j * w + i) * 4 + 3] = Math.round(255 * noise);
    }
  }
  c.putImageData(data, 0, 0);
  // PNG 编码留给浏览器的异步任务。只有切后台等情况来不及预备时，才在真正扫到该牌时兜底。
  const result = { edge, seed, mask };
  const ready = data => {
    if (result.url) return;
    result.url = "url(" + data + ")";
    result.mask = null;
    // 台词期间让浏览器解码裂边。此时不把蒙版或滤镜挂到任何武将牌上。
    const image = new Image();
    image.src = data;
    image.decode?.().catch(() => {});
  };
  if (mask.toBlob && typeof FileReader === "function") {
    mask.toBlob(blob => {
      if (result.url) return;
      if (!blob) return ready(mask.toDataURL());
      const reader = new FileReader();
      reader.onload = () => ready(reader.result);
      reader.onerror = () => { if (!result.url) ready(mask.toDataURL()); };
      reader.readAsDataURL(blob);
    });
  } else ready(mask.toDataURL());
  if (index < 8) edges[key] = result;
  return result;
}

createTitanAsh.prime = function* (count, low) {
  if (!smokeTexture) {
    smoke();
    yield;
  }
  for (let i = 0; i < Math.min(8, count); i++) {
    if (!edges[i * 2 + Number(low)]) {
      makeEdge(i, low);
      yield;
    }
  }
};
function prepareMask(url, sweepMs) {
  const mask = typeof CSS !== "undefined" && CSS.supports("mask-image", "linear-gradient(black,black)");
  const frame = (t, filter) => mask ? {
    offset: t, maskImage: url, maskSize: "100% 300%", maskRepeat: "no-repeat",
    maskPosition: "0% " + (1 - t) * 100 + "%", filter,
  } : { offset: t, opacity: 1 - t, filter };
  const frames = [
    frame(0, "grayscale(0) sepia(0) brightness(1)"),
    frame(.13, "grayscale(.44) sepia(.26) brightness(1.28)"),
    frame(.52, "grayscale(.91) sepia(.3) brightness(.72)"),
    frame(1, "grayscale(1) sepia(.38) brightness(.32)"),
  ];
  const timing = { duration: sweepMs, fill: "both", easing: "linear" };
  // 先解析关键帧，轮到这名角色时才绑定。时间仍由同一响指时钟驱动。
  if (typeof KeyframeEffect === "function" && typeof Animation === "function" && document.timeline &&
    Object.getOwnPropertyDescriptor(KeyframeEffect.prototype, "target")?.set) {
    try {
      const effect = new KeyframeEffect(null, frames, timing);
      const motion = new Animation(effect, document.timeline);
      return target => {
        effect.target = target;
        return motion;
      };
    } catch { /* 旧 WebView 只支持 Element.animate */ }
  }
  return target => {
    const motion = target.animate(frames, timing);
    motion.pause();
    return motion;
  };
}

let smokeTexture;
function smoke() {
  if (smokeTexture) return smokeTexture;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 96;
  const c = cv.getContext("2d");
  const p = c.createImageData(96, 96);
  for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) {
    const x = (i - 48) / 48, y = (j - 48) / 48, q = 4 * (j * 96 + i);
    const swirl = Math.sin(9 * x + Math.cos(y * 8) * 1.7) * Math.cos(y * 7 - 3 * x);
    const grain = Math.sin(x * 41 + y * 22) * Math.cos(y * 28 + 7 * swirl);
    const l = 110 + 39 * swirl + 23 * grain;
    p.data[q] = l + 9;
    p.data[q + 1] = l;
    p.data[q + 2] = l - 7;
    p.data[q + 3] = 155 * clamp(1 - (x * x + y * y)) ** 2 * (.92 + .53 * swirl + .25 * grain);
  }
  c.putImageData(p, 0, 0);
  return smokeTexture = cv;
}

function makeFlakes({ edge, seed }, density, sweepMs) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  return Array.from({ length: density }, () => {
    const x = random(), y = random(), f = edge[Math.floor(x * edge.length)];
    const born = (.5 * (2 + y - f) + .06 * (random() - .5)) * sweepMs;
    const shade = random(), glint = shade > .951;
    return {
      x, y, born, life: 480 + random() * 560, speed: .24 + .91 * random(),
      lift: .13 + .98 * random(), phase: random() * 6.28, wobble: random() * .14,
      size: glint ? .009 : .0045 + .029 * random() ** 3, glint,
      color: palette[glint ? 6 : Math.floor(shade * 6)],
    };
  });
}

function disintegrate(target, index, density, low, reduced, sweepMs) {
  let motion, bindMask, rect, shape, flakes, plume, finished = false, swept = false;
  function prepare() {
    if (!shape) {
      shape = makeEdge(index, low);
      flakes = makeFlakes(shape, density, sweepMs);
      if (!reduced) plume = smoke();
    }
    if (!bindMask && shape.url && target.animate) bindMask = prepareMask(shape.url, sweepMs);
    return !!bindMask || !target.animate;
  }
  function measure() {
    // 灰化扫完或已结算死亡后，余烬从最后的牌面位置继续飘散。
    // 结算弹窗、移除角色和复活都不应把飞出的颗粒带走。
    if (rect && (swept || finished || target.classList?.contains("dead"))) return;
    if (!target.isConnected) return;
    const next = target.getBoundingClientRect();
    if (next.width && next.height) rect = next;
  }
  measure();
  function release() {
    finished = true;
    motion?.cancel();
    if (activeMasks.get(target) === release) activeMasks.delete(target);
  }
  activeMasks.get(target)?.();
  activeMasks.set(target, release);
  function draw(c, ms) {
    if (ms < 0 || !rect?.width || !rect.height) return;
    const { left, top, width: w, height: h } = rect;
    // 跳过蓄力或从后台切回来时，直接补齐尚未准备的部分。
    if (!shape) prepare();
    const { edge } = shape;
    if (!finished && !swept) {
      if (!motion && target.animate) {
        if (!bindMask) {
          shape.url ??= "url(" + shape.mask.toDataURL() + ")";
          shape.mask = null;
          bindMask = prepareMask(shape.url, sweepMs);
        }
        motion = bindMask(target);
      }
      if (motion) motion.currentTime = Math.min(ms, sweepMs);
      swept = ms >= sweepMs;
    }
    const t = clamp(ms / sweepMs), size = Math.min(w, h);
    const drift = left + w / 2 < innerWidth * .22 ? 1 : left + w / 2 > innerWidth * .78 ? -1 : .78;
    c.save();
    c.translate(left, top);
    const alpha = c.globalAlpha;
    // Fine ash curls farther than the heavier charcoal fragments.
    if (plume) for (let j = 0; j < flakes.length; j += low ? 16 : 21) {
      const f = flakes[j], a = (ms - f.born) / 960;
      if (a <= 0 || a >= 1) continue;
      const diameter = size * (.24 + .6 * a);
      const x = f.x * w + size * a * (.56 * drift + .13 * Math.cos(f.phase + a * 5));
      const y = f.y * h - size * (.35 + .68 * f.lift) * a;
      c.globalAlpha = alpha * Math.sin(Math.PI * a) * .46;
      c.drawImage(plume, x - diameter / 2, y - diameter / 2, diameter, diameter);
    }
    c.globalAlpha = alpha;
    if (t > 0 && t < 1) {
      // A thin ragged carbon band with a few still-hot points follows the mask.
      c.save();
      c.beginPath();
      c.rect(0, 0, w, h);
      c.clip();
      const dx = w / edge.length;
      for (let j = 0; j < edge.length; j++) {
        const y = h * (edge[j] - 2 + 2 * t);
        if (y < -.1 * h || y > h * 1.12) continue;
        const x = j * dx, grain = Math.sin(edge[j] * 682 + j * 11.4 + t * 51);
        c.fillStyle = "#241d20a8";
        c.fillRect(x, y - .021 * h, dx + .35, (.055 + grain * .026) * h);
        c.fillStyle = grain > .75 ? "#ffb45dc2" : "#c0af9590";
        c.fillRect(x, y - .013 * h, dx + .2, (.013 + grain * .008) * h);
      }
      c.restore();
    }
    for (const f of flakes) {
      const a = (ms - f.born) / f.life;
      if (a <= 0 || a >= 1) continue;
      const angle = f.phase + a * (5 + 4 * f.speed);
      const wind = reduced ? .14 : 1;
      const x = f.x * w + wind * size * (drift * f.speed * a ** 1.35 + Math.sin(angle) * a * f.wobble);
      const y = f.y * h - wind * size * (f.lift * a + a * f.wobble * Math.cos(angle) - .19 * a * a);
      const radius = Math.max(.72, f.size * size) * (1 - .66 * a);
      c.globalAlpha = alpha * Math.min(1, a * 18) * (1 - a * a);
      c.fillStyle = f.color;
      if (f.glint) {
        c.fillRect(x - radius * 1.5, y, radius * 2.9, radius * .84);
      } else if (low || radius < 1.1) {
        c.fillRect(x, y, 1.4 * radius, radius);
      } else {
        const u = radius * Math.cos(angle), v = radius * Math.sin(angle);
        c.beginPath();
        c.moveTo(x - u, y - v);
        c.lineTo(x - v * .8, y + u * .8);
        c.lineTo(x + u, y + v);
        c.lineTo(x + v * .25, y - u * .25);
        c.fill();
      }
    }
    c.restore();
  }
  return { prepare, measure, draw, stop: release };
}

export function createTitanAsh(targets, low, reduced) {
  const players = Array.from(new Set(targets)).filter(t => t?.getBoundingClientRect);
  const { sweepMs, finish } = createTitanAsh.timing(targets.length);
  const density = low ? 330 : 900;
  const cards = players.map((target, i) => disintegrate(target, i, reduced ? 48 : density, low, reduced, sweepMs));
  const pending = cards.slice();
  return {
    duration: finish + 690,
    // 在台词期间每帧只准备一份素材。保持原来的响指和灰化时点。
    warm() {
      if (!pending.length) return;
      if (!reduced && !smokeTexture) {
        smoke();
        return;
      }
      const card = pending.shift();
      if (!card.prepare()) pending.push(card);
    },
    draw(c, ms, holdPosition = false) {
      // 依次扫过角色牌。只有前一张牌剩下的余烬可以与下一张重叠。
      const last = Math.min(cards.length - 1, Math.floor(ms / sweepMs));
      const first = Math.max(0, Math.floor((ms - 1100) / sweepMs) - 1);
      // 牌面和画布随镜头一起动，震动期间沿用击响前的坐标，避免重复布局和二次偏移。
      if (!holdPosition) for (let i = first; i <= last; i++) cards[i].measure();
      for (let i = first; i <= last; i++) cards[i].draw(c, ms - i * sweepMs);
    },
    stop() { for (const card of cards) card.stop(); },
  };
}

// 画面与主机结算共用时长。单人保留原速，多人适度加快每张牌的消散。
createTitanAsh.timing = function (count) {
  const n = Math.max(1, count);
  const sweepMs = Math.max(560, Math.round(1510 / Math.sqrt(n)));
  return { sweepMs, finish: n * sweepMs };
};
