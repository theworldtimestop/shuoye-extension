// 立绘只读本机已有的装备、限定技和公开进度。手套与施法使用同一张握拳定姿。
import { lib, ui, _status } from "noname";
import { portraitGauntlet, registerTitanHand, stoneColors, stoneGlow } from "./miebaFx.js";

const { sin, cos, PI, min, max } = Math;
const white = "#fffbef", height = 388, pad = 38;
const titan = id => id === "shuoye_mieba" || id === "shuoye_mieba_boss";
const bossGlove = "shuoye_mb_boss_glove";
const watching = new Map();
let style;
function edge(c, points, color, width, alpha) {
  c.globalAlpha = alpha;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.stroke();
  c.globalAlpha = 1;
}
function thread(c, pts, color, width, alpha) {
  const last = pts[pts.length - 1];
  const fade = c.createLinearGradient(pts[0][0], pts[0][1], last[0], last[1]);
  fade.addColorStop(0, color + "00");
  fade.addColorStop(.26, color);
  fade.addColorStop(.74, color);
  fade.addColorStop(1, color + "00");
  edge(c, pts, fade, width, alpha);
}
function glint(c, x, y, color, r, alpha, tilt = 0) {
  stoneGlow(c, x, y, r * 2.3, color, alpha);
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.globalAlpha = alpha;
  c.fillStyle = white;
  c.beginPath();
  for (let j = 0; j < 8; j++) {
    const l = j % 2 ? .16 : j % 4 ? 1 : .65;
    c.lineTo(cos(j * PI / 4) * l * r, sin(j * PI / 4) * l * r);
  }
  c.fill();
  c.restore();
}

// 六石分占不同的局部区域，避开脸、血条与武将名。流动的光核和常驻纹理共用路径。
function trace(i, w, hand) {
  const curves = [
    [24, 215, -24, 161, 21, 133, 4, 69],
    [1, 79, w*.105, 19, w*.28, -12, w*.64, 12],
    [w*.31, 364, -11, 328, -16, 277, 24, 220],
    [w-23, 256, w+18, 217, w+18, 141, w-12, 101],
    [hand.x-39, hand.y+157, hand.x-21, hand.y+109, hand.x-6, hand.y+62, hand.x+2, hand.y+14],
    [w*.39, 371, w*.72, 412, w+11, 368, w-10, 291],
  ];
  const [a,b,d,e,f,g,h,j] = curves[i];
  const pts = [];
  for (let n = 0; n <= 48; n++) {
    const t = n/48, u = 1-t;
    let x = u**3*a + 3*u*t*(u*d + t*f) + t**3*h;
    let y = u**3*b + 3*u*t*(u*e + t*g) + t**3*j;
    if (i === 0) {
      x += sin(PI*t) * (7*sin(n*.52) + 3.6*sin(n*1.41) + 3*sin(n*n*4.3));
      y += 2.3*sin(n*1.92);
    }
    if (i === 2) x += 9*sin(t*PI*2.8);
    if (i === 5) y += 6*sin(t*PI*3.6);
    pts.push([x,y]);
  }
  return pts;
}

function imprint(c, i, pts) {
  const color = stoneColors[i], hot = ["#ecb6ff","#78ebff","#ff8782","#a7ffbe","#fff499","#ffcd88"][i];
  const core = ["#5815bb","#004bdf","#c50023","#007455","#e89006","#e74707"][i];
  // 让一根光丝两头收细，也可以按法线同向偏移出一圈带刻度的弧。
  const side = (k, offset, along = 0) => {
    const a = pts[max(0,k-1)], b = pts[min(48,k+1)];
    const u = b[0]-a[0], v = b[1]-a[1], d = Math.hypot(u,v) || 1;
    return [pts[k][0] + (u*along-v*offset)/d, pts[k][1] + (v*along+u*offset)/d];
  };
  const flute = (offset, lo=0, hi=48) => {
    const line = [];
    for (let k=lo; k<=hi; k++) line.push(side(k, typeof offset === "function" ? offset(k) : offset));
    return line;
  };
  const ribbon = (one, two, tint, intensity) => {
    c.globalAlpha = intensity;
    c.fillStyle = tint;
    c.beginPath();
    for (const [x,y] of one) c.lineTo(x,y);
    for (let k=two.length-1; k>=0; k--) c.lineTo(...two[k]);
    c.fill();
    c.globalAlpha = 1;
  };
  thread(c, pts, core, 14, .14);
  for (let k=5; k<47; k+=5) {
    const [x,y] = pts[k], a = sin(PI*k/48);
    stoneGlow(c,x,y,i === 4 ? 22 : 33,core,.37*a);
    stoneGlow(c,x,y,17+6*sin(k),color,.55*a);
  }
  thread(c, pts, color, 6.4, .35);
  thread(c, pts, color, i === 2 ? 3.5 : 2.6, .89);
  thread(c, pts, hot, 1.6, .88);
  thread(c, pts.slice(9,35), white, 1, .96);
  if (i === 0) {
    // 不等长的树枝状闪电，主弧深紫，分支逐级变细。
    for (const [k,dir,L] of [[6,-1,21],[13,1,32],[21,-1,25],[29,1,24],[36,-1,15]]) {
      const [x,y] = pts[k];
      const fork = [[x,y],[x+L*.41*dir,y-L*.24],[x+L*.34*dir,y-L*.48],
        [x+L*.69*dir,y-L*.6],[x+L*.64*dir,y-L*.71],[x+L*.89*dir,y-L*.93],[x+L*dir,y-L*1.31]];
      thread(c, fork, color, 4.7, .4);
      edge(c, fork, hot, 1.17, .93);
      edge(c, [fork[2],[x+L*.2*dir,y-L*.9],[x+L*.44*dir,y-L]], white, .78, .7);
      stoneGlow(c,x,y,11,hot,.58);
    }
  } else if (i === 1) {
    // 空间折射出层叠的冷蓝切面，上缘沿行星轮廓散开。
    const arc = flute(k => 9+4*sin(k*.16));
    ribbon(pts,arc,color,.16);
    thread(c,arc,hot,1.35,.83);
    thread(c,flute(-7,5,34),color,1.7,.79);
    for (const k of [5,11,16,24,32,37,43]) {
      const len = 4 + k%5;
      const A = side(k,7,-len), B = side(k,3,len), D = side(k,10,0), E = side(k,15+k%8,-2);
      ribbon([A,B],[E,D],hot,.47);
      edge(c,[A,D,B],white,1,.95);
      edge(c,[A,E,D],color,1.25,.98);
      thread(c,flute(k%2 ? -3 : 18,k-4,k+4),hot,1,.76);
    }
  } else if (i === 2) {
    // 以太粒子的红色薄纱相互穿过，亮边落在褶皱处。
    for (let n=0; n<4; n++) {
      const shift = k => sin(k*PI/48) * ((10+n*3)*sin(k*.18+n*1.76) + 4*sin(k*.28));
      const wave = flute(shift), fold = flute(k => shift(k) + 7*sin(k*.19));
      ribbon(wave,fold,color,.26);
      thread(c,wave,color,4,.45);
      thread(c,wave,n%2 ? hot : color,1.5,.96);
      thread(c,fold,hot,.77,.72);
    }
  } else if (i === 3) {
    // 主刻盘、内圈游标与外侧菱形时标。
    for (const [offset,a,b] of [[-16,10,36],[-10,1,45],[6,4,42],[9,17,47]]) {
      thread(c,flute(offset,a,b),offset === -10 ? hot : color,1.4,.94);
    }
    for (let k=4; k<46; k++) {
      if (k%8 === 0) {
        const lozenge = [side(k,3),side(k,-5,4.1),side(k,-13),side(k,-5,-4.1),side(k,3)];
        edge(c,lozenge,core,3,.78);
        edge(c,lozenge,hot,1.24,.97);
        edge(c,[side(k,-3),side(k,-7)],white,1.45,.98);
      } else {
        const r = k%4 ? 4 : 9;
        edge(c,[side(k,-1),side(k,-r)],k%2 ? hot : color,1.3,.86);
      }
    }
  } else if (i === 4) {
    ribbon(pts,flute(k=>7*sin(k*PI/48)),hot,.32);
    for (let n=0;n<5;n++) {
      const k = 5+n*8;
      thread(c,flute(n%2 ? 5 : -4,k-4,k+8),hot,n===3?2:1.1,.89);
    }
    for (const k of [13,32]) {
      thread(c,[side(k,-15),pts[k],side(k,15)],white,1.48,.94);
      stoneGlow(c,...pts[k],13,hot,.77);
    }
  } else {
    // 暖橙烟丝和被带起的火星。
    for (let n=0;n<3;n++) {
      const curl = flute(k => sin(k*.23 + n*1.4)*(7+n*4));
      ribbon(pts,curl,color,.11);
      thread(c,curl,n ? color : hot,1.25,.93);
    }
  }
  for (let j=0; j<(i===5 ? 29 : 15); j++) {
    const k = (j*13+6)%45 + 1;
    const [x,y] = side(k, (i === 4 ? 11 : 19)*sin(j*2.2), 8*cos(j*4.1));
    if (j%7 === 0) glint(c,x,y,color,j ? 3.7 : 6.3,.91,.51);
    else edge(c,[[x,y],[x+1.1,y-(i===5 ? 2+j%5 : 1.1)]],j%3 ? hot : white,j%2 ? 1.6 : 1,.86);
  }
}

// 两组静止反光错峰明灭。空镶座仅亮金属边缘，不点亮尚未获得的宝石。
// 只做合成层透明度变化，未解锁响指时没有常驻的绘制循环。
function shimmer(view, hand, count) {
  const { sx, sy } = hand;
  for (let group = 0; group < 2; group++) {
    const c = surface(view, true);
    for (let i = group; i < 6; i += 2) {
      const [x,y] = view.sockets[i];
      const ring = i === 4 ? 2 : 1;
      if (i < count) {
        const tint = stoneColors[i];
        stoneGlow(c, x, y, 17*ring*sy, tint, .58);
        glint(c, x - 1.8*ring*sx, y - 2*ring*sy, tint, 10*Math.sqrt(ring)*sy, .98, -.29);
        const track = view.trails[i];
        for (const j of [12 + i, 35 - i]) {
          const [a,b] = track[j];
          glint(c, a, b, tint, j > 24 ? 6 : 9, .94, i * .32);
        }
      } else {
        glint(c, x - 5.3*ring*sx, y - 3.8*ring*sy, "#ffc671", 6.5*sy, .91, -.29);
      }
    }
    const x = hand.x + (group ? 36 : -20)*sx, y = hand.y + (group ? 41 : 55)*sy;
    glint(c, x, y, "#ffd584", 8*sy, .98, .13);
    const layer = c.canvas;
    layer.dataset.shuoyeMbSpark = group;
    layer.style.opacity = ".42";
    view.sparks.push(layer);
    view.base.after(layer);
    layer.animate?.([
      { opacity:.13, offset:0 }, { opacity:.92, offset:.17 }, { opacity:.26, offset:.33 },
      { opacity:.53, offset:.44 }, { opacity:.08, offset:.73 }, { opacity:.13, offset:1 }
    ], { duration:group ? 2860 : 2170, delay:group ? -1580 : 0, iterations:Infinity, easing:"ease-in-out" });
  }
}

// 只在已解锁且未使用响指时重绘薄薄一层流光，不反复画金属甲片、底纹或测量 DOM。
function flow(view, now) {
  const { c, trails, sockets, w } = view;
  c.clearRect(-pad, -view.top, w + pad + view.right, height + pad + view.top);
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < trails.length; i++) {
    const pts = trails[i], color = stoneColors[i];
    const t = (now / (2450 + i * 131) + .618 * i) % 1;
    const u = t * 48, j = Math.floor(u), f = u - j;
    const x = pts[j][0] * (1 - f) + pts[j+1][0] * f;
    const y = pts[j][1] * (1 - f) + pts[j+1][1] * f;
    const power = sin(PI * t);
    for (let tail = 1; tail <= min(13,j); tail++) {
      const [a,b] = pts[j-tail];
      stoneGlow(c, a, b, 15 - tail * .56, color, power * (1 - tail / 14) * .62);
    }
    glint(c, x, y, color, 10, power, t * 2);
    const [sx,sy] = sockets[i];
    const pulse = .5 + .5 * sin(now * .0031 - i * 1.05);
    stoneGlow(c, sx, sy, i === 4 ? 27 : 18, color, .15 + .41 * pulse);
    glint(c, sx, sy, color, i === 4 ? 12 : 8, pulse ** 4 * .8, -.28);
  }
}

// 原图 337×388。手背中心 (243,50)，腕口 (251,103)。指节向右上方倾斜，
// 前臂却接近竖直。两条轴分别标定，窄框也不平移、缩小手套去迁就边界。
function fit(host, css) {
  const w = host.clientWidth * height / host.clientHeight;
  const size = css.backgroundSize.split(",")[0];
  const scale = size === "contain" ? min(w / 337, 1) : max(w / 337, 1);
  const stretch = size.includes("100% 100%");
  const sx = stretch ? w / 337 : scale, sy = stretch ? 1 : scale;
  const offset = (v, space) => v.includes("%") ? space * parseFloat(v) / 100 : (parseFloat(v) || 0) * height / host.clientHeight;
  const dx = offset(css.backgroundPositionX, w - 337 * sx);
  const dy = offset(css.backgroundPositionY, height - height * sy);
  const x = dx + 241*sx, y = dy + 37*sy;
  return { w, x, y, sx, sy };
}

function surface(view, moving, box) {
  const canvas = document.createElement("canvas");
  const unit = view.unit;
  const density = moving ? 1.35 : lib.config.low_performance ? 1.65 : 2.45;
  const [left,top,w,h] = box || [-pad,-view.top,view.w + pad + view.right,height + pad + view.top];
  const d = min(1.6, unit * density);
  canvas.width = Math.ceil(w * d);
  canvas.height = Math.ceil(h * d);
  canvas.style.cssText = "position:absolute;display:block;pointer-events:none!important;user-select:none;transition:none;" +
    "left:" + left*unit + "px;top:" + top*unit + "px;width:" + w*unit + "px;height:" + h*unit + "px";
  canvas.setAttribute("aria-hidden","true");
  canvas.dataset.shuoyeMbLayer = "1";
  const c = canvas.getContext("2d");
  c.scale(canvas.width / w, canvas.height / h);
  c.translate(-left,-top);
  c.lineCap = c.lineJoin = "round";
  return c;
}

// 用三个零尺寸标记取手背的原点和两根轴。包括横置、双将、全局缩放以及皮肤的父级变换。
// 只在起手、回收时取视口坐标，绝不把 DOM、函数或几何信息写进角色、装备或联机消息。
function mountHand(view, x, y, ax, ay, bx, by) {
  const unit = view.unit;
  const mark = (parent, left, top) => {
    const point = document.createElement("span");
    point.style.cssText = "position:absolute;display:block;pointer-events:none!important;transition:none;" +
      "width:0;height:0;overflow:visible;left:" + left + "px;top:" + top + "px";
    parent.appendChild(point);
    return point;
  };
  const origin = view.anchor = mark(view.host, x*unit, y*unit);
  origin.setAttribute("aria-hidden", "true");
  origin.dataset.shuoyeMbLayer = "1";
  origin.style.transformOrigin = "0 0";
  origin.style.transform = "matrix(" + [ax*unit,ay*unit,bx*unit,by*unit,0,0].join(",") + ")";
  const right = mark(origin, 100, 0), down = mark(origin, 0, 100);
  // 原立绘本身也印有一只手。离开腕口后让一小片星雾盖住它，手套落回的同帧撤下。
  const mist = mark(origin, -161, -165);
  mist.style.cssText += ";width:338px;height:330px;visibility:hidden;" +
    "background:radial-gradient(ellipse 54% 2% at 50% 53%,#fff9d3,transparent 78%)," +
    "radial-gradient(ellipse 3% 33% at 50% 53%,#fff5bccc,transparent 88%)," +
    "radial-gradient(ellipse 30% 27% at 50% 53%,#fffefa 2%,#fff4bb 7%,#ffb04fa6 20%,#d68a3444 41%,transparent 90%)," +
    "radial-gradient(ellipse 26% 24% at 50% 53%,transparent 49%,#db874f66 54%,transparent 59%,#ffc47c66 65%,transparent 70%)," +
    "radial-gradient(ellipse at 50% 53%,#7d4733 3%,#372443 24%,#151a36 43%,#141c3afb 47%,#251f4888 57%,transparent 70%)";
  registerTitanHand(view.player, {
    measure() {
      if (!origin.isConnected) return;
      const o = origin.getBoundingClientRect(), a = right.getBoundingClientRect(), b = down.getBoundingClientRect();
      if (a.left === o.left && a.top === o.top) return;
      return { x:o.left, y:o.top, ax:(a.left-o.left)/100, ay:(a.top-o.top)/100,
        bx:(b.left-o.left)/100, by:(b.top-o.top)/100 };
    },
    cover(raised) {
      view.raised = raised;
      mist.style.visibility = raised ? "" : "hidden";
      if (view.rim) view.rim.style.opacity = raised ? ".26" : "";
      for (const layer of [view.base, ...view.sparks, view.c?.canvas]) {
        if (layer) layer.style.visibility = raised ? "hidden" : "";
      }
    }
  });
}

function paint(view, hand, count) {
  const { host } = view;
  const { x, y, sx, sy } = hand;
  view.unit = host.clientHeight / height;
  view.w = hand.w;
  view.top = max(pad, 70*sy - y);
  view.right = max(pad, x + 62*sx - view.w);
  const rim = count ? surface(view, false) : null;
  view.trails = [];
  for (let i = 0; i < count; i++) {
    const pts = trace(i, hand.w, hand);
    imprint(rim, i, pts);
    view.trails.push(pts);
  }
  // 手套可以单独离开，外缘光效自然压暗。只给掌甲分配一块局部画布。
  const c = surface(view, false, [x-72*sx,y-67*sy,151*sx,171*sy]);
  stoneGlow(c, x+5*sx, y+22*sy, 60*sy, "#1e1009", .85);
  c.save();
  const ax = .413*sx, ay = -.138*sy, bx = .066*sx, by = .443*sy;
  c.transform(ax, ay, bx, by, x, y);
  c.imageSmoothingQuality = "medium";
  const mounts = portraitGauntlet(c, (1 << count) - 1);
  // 腕口顺着原画前臂的明暗收边，保留指节的金属高光。
  c.globalCompositeOperation = "source-atop";
  const shade = c.createLinearGradient(0, 58, 28, 177);
  shade.addColorStop(0, "#180c1300");
  shade.addColorStop(.75, "#22121d4d");
  shade.addColorStop(1, "#0e0c1a8a");
  c.fillStyle = shade;
  c.fillRect(-83, 58, 166, 123);
  c.restore();
  view.sockets = mounts.map(([u,v]) => [x + ax*u + bx*v, y + ay*u + by*v]);
  for (let i = 0; i < count; i++) {
    const [x,y] = view.sockets[i];
    stoneGlow(c, x, y, (i === 4 ? 27 : 18) * sy, stoneColors[i], .34);
  }
  c.canvas.dataset.shuoyeMbPortrait = count;
  view.base = c.canvas;
  host.dataset.shuoyeMbArm = "1";
  host.prepend(c.canvas);
  view.sparks = [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) shimmer(view, hand, count);
  if (rim) {
    view.rim = rim.canvas;
    if (!reduce) view.rim.style.transition = "opacity 130ms ease";
    c.canvas.after(view.rim);
  }
  mountHand(view, x, y, ax, ay, bx, by);
}

function stopFlow(view) {
  if (view.tick) cancelAnimationFrame(view.tick);
  view.c?.canvas.remove();
  view.tick = view.c = null;
}
function setReady(view, ready) {
  const { host, base } = view;
  const next = ready ? "1" : "0";
  if (base.dataset.ready === next) return;
  base.dataset.ready = next;
  stopFlow(view);
  if (ready && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    view.c = surface(view, true);
    view.c.canvas.dataset.shuoyeMbFlow = "1";
    if (view.raised) view.c.canvas.style.visibility = "hidden";
    base.after(view.c.canvas);
    const interval = lib.config.low_performance ? 64 : 38;
    let last = -Infinity;
    function move(now) {
      if (!host.isConnected || _status.over || view.arena !== ui.arena) return dispose(view);
      if (!view.raised && !document.hidden && now - last >= interval) {
        last = now;
        flow(view, now);
      }
      view.tick = requestAnimationFrame(move);
    }
    view.tick = requestAnimationFrame(move);
  }
}

function erase(view) {
  stopFlow(view);
  if (view.anchor) registerTitanHand(view.player, null);
  view.anchor?.remove();
  view.anchor = null;
  view.rim?.remove();
  view.rim = null;
  view.raised = false;
  for (const layer of view.sparks || []) {
    layer.getAnimations?.().forEach(animation => animation.cancel());
    layer.remove();
  }
  view.sparks = [];
  view.base?.remove();
  if (view.host) delete view.host.dataset.shuoyeMbArm;
  view.base = view.key = null;
}
function dispose(view) {
  if (view.next) cancelAnimationFrame(view.next);
  view.changes.disconnect();
  view.size?.disconnect();
  erase(view);
  watching.delete(view.player);
}
export function stopPortraits() {
  for (const view of watching.values()) dispose(view);
}
lib.onover.push(stopPortraits);

function update(view) {
  view.next = null;
  const p = view.player;
  const main = titan(p.name1 || p.name);
  const host = main ? p.node.avatar : titan(p.name2) ? p.node.avatar2 : null;
  if (_status.over || view.arena !== ui.arena || p.removed || !host?.isConnected) return dispose(view);
  if (host !== view.host) {
    erase(view);
    view.host = host;
  }
  const hidden = p.classList.contains(main ? "unseen" : "unseen2") || p.classList.contains(main ? "d-skin" : "d-skin2");
  if (hidden || p.isDead() || p.dataset.shuoyeMbDust || !host.clientHeight || !host.clientWidth) return erase(view);
  const css = getComputedStyle(host);
  // 换成独立皮肤时不把旧画的镶座压到新立绘上。
  const image = css.backgroundImage.split(",")[0];
  if (image.startsWith("url(") && !image.includes("shuoye_mieba.jpg") && !/blob:|data:/.test(image)) return erase(view);
  const card = p.getEquip(bossGlove) || p.getEquip("shuoye_mb_glove");
  const limited = card?.name === bossGlove ? "shuoye_mb_boss_snap" : "shuoye_mb_snap";
  const progress = view.video ?? (card?.storage?.mbSnapUnlocked ? 7 : card?.storage?.mbStones || 0);
  const count = min(6, progress);
  const ready = progress === 7 && !p.awakenedSkills.includes(limited) && !p.classList.contains("out");
  const key = [count,host.clientWidth,host.clientHeight,css.backgroundPosition,css.backgroundSize].join("/");
  if (view.key !== key || view.base?.parentNode !== host) {
    erase(view);
    paint(view, fit(host, css), count);
    view.key = key;
  }
  setReady(view, ready);
}

// 只观察灭霸本人。移动、横置、缩放和换将沿用原头像的变换，不按帧读装备或扫全场。
export function showTitanPortrait(player, video) {
  if (!player?.node || !ui.arena || _status.over) return;
  let view = watching.get(player);
  if (!view) {
    if (!titan(player.name1 || player.name) && !titan(player.name2)) return;
    if (!style?.isConnected) {
      style = document.createElement("style");
      style.textContent = ".player [data-shuoye-mb-arm]{overflow:visible!important}" +
        ".player.dead [data-shuoye-mb-arm] > [data-shuoye-mb-layer]{display:none!important}";
      document.head.appendChild(style);
    }
    view = { player, arena: ui.arena };
    view.queue = () => {
      if (view.next) return;
      view.next = requestAnimationFrame(() => {
        try { update(view); } catch (err) { dispose(view); console.warn("朔夜·立绘手套", err); }
      });
    };
    view.changes = new MutationObserver(view.queue);
    if (typeof ResizeObserver === "function") view.size = new ResizeObserver(view.queue);
    view.changes.observe(player, { attributes:true, attributeFilter:["class","data-shuoye-mb-dust"] });
    const { avatar, avatar2, equips } = player.node;
    for (const node of [avatar,avatar2]) if (node) {
      view.changes.observe(node, { attributes:true, attributeFilter:["class","style"] });
      view.size?.observe(node);
    }
    if (equips) view.changes.observe(equips, { childList:true });
    watching.set(player,view);
  }
  if (_status.video && Number.isInteger(video)) view.video = video;
  view.queue();
}
