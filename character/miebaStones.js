// 六石的粒子、晶面和轨迹统一使用局部坐标。只在本机绘图，命中后不等动画尾声。
// A unit is the radius of the effect around a seat. All paths are deterministic at a given time.
const TAU = Math.PI * 2;
const { sin, cos, sqrt, abs, atan2, hypot, floor, min, max, PI } = Math;
const sat = a => min(1, max(0, a));
const ramp = (a, b, t) => sat((t - a) / (b - a));
function ease(a, b, t) {
  const x = ramp(a, b, t);
  return x * x * (3 - 2 * x);
}
const bell = (x, width) => Math.exp(-((x / width) ** 2));
const frac = x => x - floor(x);
const hash = i => frac(sin(1.9173 + i * 285.12) * 23761.131);
const hue = ["#b969ff", "#4195ff", "#ff203e", "#17ed82", "#ffd12d", "#ff812b"];
const deep = ["#410196", "#003bc7", "#96021b", "#006848", "#ba5800", "#c3340a"];
const hot = ["#eabaff", "#84f6ff", "#ff8084", "#9effbd", "#fff797", "#ffba68"];
const white = "#fffbf6";
const polar = (r, a) => [cos(a) * r, sin(a) * r];
function flat(c, p, col, alpha = 1) {
  if (alpha <= .001 || p.length < 3) return;
  const save = c.globalAlpha;
  c.globalAlpha = save * sat(alpha);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
  c.closePath();
  c.fill();
  c.globalAlpha = save;
}
function stroke(c, p, col, width, alpha = 1, close = false) {
  if (alpha <= .001 || p.length < 2 || width <= 0) return;
  const save = c.globalAlpha;
  c.globalAlpha = save * sat(alpha);
  c.lineWidth = width;
  c.strokeStyle = col;
  c.beginPath();
  c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
  if (close) c.closePath();
  c.stroke();
  c.globalAlpha = save;
}
function arc(c, x, y, r, col, width, alpha, start = 0, len = TAU) {
  if (alpha <= .001 || r <= 0 || width <= 0) return;
  const save = c.globalAlpha;
  c.globalAlpha = save * sat(alpha);
  c.lineWidth = width;
  c.strokeStyle = col;
  c.beginPath();
  c.arc(x, y, r, start, start + len);
  c.stroke();
  c.globalAlpha = save;
}
function dot(c, x, y, r, col, a = 1) {
  if (a <= .001 || r <= 0) return;
  const save = c.globalAlpha;
  c.globalAlpha = save * sat(a);
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.globalAlpha = save;
}
function blend(c, a, b, stops) {
  const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
  for (let j = 0; j < stops.length; j++) g.addColorStop(j / (stops.length - 1), stops[j]);
  return g;
}
function luminous(c, path, k, width, a = 1) {
  if (a <= .001 || path.length < 2 || width <= 0) return;
  // 同一条闪电的外晕、内晕和亮芯复用路径。
  const base = c.globalAlpha;
  c.beginPath();
  c.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length; i++) c.lineTo(path[i][0], path[i][1]);
  c.globalAlpha = base * sat(a * .21);
  c.strokeStyle = deep[k]; c.lineWidth = width * 6; c.stroke();
  c.globalAlpha = base * sat(a * .48);
  c.strokeStyle = hue[k]; c.lineWidth = width * 2.8; c.stroke();
  c.globalAlpha = base * sat(a);
  c.strokeStyle = hot[k]; c.lineWidth = width; c.stroke();
  c.strokeStyle = white; c.lineWidth = width * .44; c.stroke();
  c.globalAlpha = base;
}

// Compact light sprites avoid allocating thousands of gradients per frame.
const lights = new Map();
function glint(c, x, y, rx, ry, col, a = 1) {
  if (a <= .002 || rx <= 0 || ry <= 0) return;
  let cv = lights.get(col);
  if (!cv) {
    cv = document.createElement("canvas");
    cv.width = cv.height = 144;
    const b = cv.getContext("2d");
    const g = b.createRadialGradient(72, 72, 0, 72, 72, 72);
    for (const [s, v] of [[0, "ff"], [.095, "ca"], [.26, "77"], [.54, "28"], [.8, "09"], [1, "00"]]) g.addColorStop(s, col + v);
    b.fillStyle = g;
    b.fillRect(0, 0, 144, 144);
    lights.set(col, cv);
  }
  const save = c.globalAlpha;
  c.globalAlpha = save * sat(a);
  c.drawImage(cv, x - rx, y - ry, rx * 2, ry * 2);
  c.globalAlpha = save;
}
function flare(c, x, y, size, k, a = 1) {
  glint(c, x, y, size * 1.22, size * .092, hue[k], a);
  glint(c, x, y, size * .55, size * .026, white, a);
  glint(c, x, y, size * .26, size * .26, hot[k], a);
  glint(c, x, y, size * .04, size * .34, white, a * .56);
  dot(c, x, y, size * .022, white, a);
}
function curve(steps, fn) {
  const points = [];
  for (let i = 0; i <= steps; i++) points.push(fn(i / steps, i));
  return points;
}
function coil(c, k, r, width, angle, arcLength, t, wobble, alpha, ell = 1) {
  const p = curve(44, u => {
    const a = angle + arcLength * u;
    const s = r + wobble * (sin(5 * a + t) + .48 * sin(11 * a - 1.6 * t) + .23 * sin(37 * a + t));
    return [cos(a) * s, sin(a) * s * ell];
  });
  luminous(c, p, k, width, alpha);
  return p.at(-1);
}
const grain = Float32Array.from({length: 8192}, (_, i) => hash(i + 37));
function noise(x, y) {
  const X = floor(x), Y = floor(y), dx = x - X, dy = y - Y;
  const t = dx * dx * (3 - 2 * dx), u = dy * dy * (3 - 2 * dy);
  const i = X + Y * 83;
  return ((1 - t) * grain[i & 8191] + t * grain[(i + 1) & 8191]) * (1 - u)
    + ((1 - t) * grain[(i + 83) & 8191] + t * grain[(i + 84) & 8191]) * u;
}
const cloudSize = 224;
let clouds, cloudRows = 0;
const nebulae = new Map();
// 六颗宝石共用一份星云明度。天力展示期间逐帧预热，避免在首颗宝石出现时一次算完。
export function warmStoneMist(rows = 16) {
  const n = cloudSize;
  if (cloudRows === n) return;
  clouds ??= new Uint8ClampedArray(n * n);
  const end = min(n, cloudRows + rows);
  for (let y = cloudRows; y < end; y++) for (let x = 0; x < n; x++) {
    const X = x / n * 2 - 1, Y = y / n * 2 - 1;
    const radius = sqrt(X * X + Y * Y);
    if (radius >= 1) continue;
    const a = (1 - radius) * 2.9 + .68 * noise(X * 4, Y * 4);
    const ca = cos(a), sa = sin(a), u = X * ca - Y * sa, v = Y * ca + X * sa;
    let f = 0;
    for (let j = 0, s = 2.9, weight = .48; j < 6; j++, s *= 2.07, weight *= .54) {
      f += weight * noise(u * s + 6, v * s + 24);
    }
    clouds[x + n * y] = 255 * ease(1, .33, radius) * sat((f - .29) * 2.4) ** 1.7;
  }
  cloudRows = end;
}
function cloud(k) {
  if (nebulae.has(k)) return nebulae.get(k);
  const cv = document.createElement("canvas");
  const n = cv.width = cv.height = cloudSize;
  const b = cv.getContext("2d");
  const data = b.createImageData(n, n);
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const base = rgb(hue[k]), hi = rgb(hot[k]);
  // 明度已经是 8 位，混色只需算 256 次，后续按像素复制完整 RGBA。
  const rgba = new Uint8ClampedArray(256 * 4);
  for (let i = 1; i < 256; i++) {
    const u = i / 255;
    for (let j = 0; j < 3; j++) rgba[i * 4 + j] = base[j] * (1 - u) + hi[j] * u;
    rgba[i * 4 + 3] = i;
  }
  const colors = new Uint32Array(rgba.buffer), pixels = new Uint32Array(data.data.buffer);
  for (let i = 0; i < clouds.length; i++) pixels[i] = colors[clouds[i]];
  b.putImageData(data, 0, 0); nebulae.set(k, cv);
  return cv;
}
function mist(c, k, x, y, w, h, a, opacity) {
  if (opacity <= .001) return;
  if (cloudRows < cloudSize) return glint(c, x, y, w, h, hue[k], opacity * .65);
  c.save();
  c.translate(x, y); c.rotate(a); c.globalAlpha *= sat(opacity);
  c.drawImage(cloud(k), -w, -h, w * 2, h * 2);
  c.restore();
}

// Crown, girdle and pavilion. Rotate actual face vertices, then sort by depth.
function crystalFaces(t, small = false) {
  const Y = (1 - t) * 3.55, X = .36 * sin(t * 5.8);
  const cx = cos(X), sx = sin(X), cy = cos(Y), sy = sin(Y);
  function vertex(x, y, z) {
    const d = z * cy - x * sy;
    const Z = d * cx + y * sx;
    const p = 3.9 / (4.3 - Z);
    return [(x * cy + z * sy) * p, (y * cx - d * sx) * p, Z];
  }
  const rows = [[.44, .69, 0], [.89, .36, .5], [1, .06, 0], [.98, -.12, 0], [.48, -.63, .5]];
  const count = small ? 7 : 10;
  const vertices = rows.map(([rad, z, q]) => Array.from({length: count}, (_, i) => vertex(...polar(rad, (i + q) * TAU / count), z)));
  const faces = [vertices[0], vertices[4]];
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    const A = vertices[j - 1], B = vertices[j];
    faces.push([A[i], B[i], A[next]], [B[i], B[next], A[next]]);
  }
  // 解锁时六颗晶体角度相同，共用投影、排序和高光强度。低画质的小晶体省略背面。
  const visible = [];
  for (const face of faces) {
    const [u, v, w] = face;
    if (small && ((v[0] - u[0]) * (w[1] - u[1]) < (v[1] - u[1]) * (w[0] - u[0])) !== (face === vertices[4])) continue;
    face.depth = face.reduce((sum, p) => sum + p[2], 0) / face.length;
    face.light = sat(.46 + .26 * sin(6 * u[0] + 8 * w[2] + t * 7) + .36 * face.depth - .18 * v[1]);
    visible.push(face);
  }
  return visible.sort((a, b) => a.depth - b.depth);
}
function crystal(c, k, x, y, r, t, a = 1, faces) {
  if (a < .002 || r <= 0) return;
  c.save();
  c.globalAlpha *= sat(a);
  c.translate(x, y);
  c.scale(r * .8, r * 1.13);
  c.rotate(.09 + .14 * sin(t * 3));
  glint(c, 0, 0, 2.6, 2.6, hue[k], .8);
  c.globalCompositeOperation = "source-over";
  const alpha = c.globalAlpha;
  c.strokeStyle = hot[k];
  c.lineWidth = .012;
  for (const p of faces || crystalFaces(t)) {
    const light = p.light;
    const bright = light > .95 ? white : light > .62 ? hot[k] : hue[k];
    const dark = light < .26 ? "#0c0625" : light < .63 ? deep[k] : hue[k];
    flat(c, p, blend(c, p[0], p[2], [dark, bright, light > .7 ? hot[k] : deep[k]]), .87);
    c.globalAlpha = alpha * .32;
    c.stroke();
    c.globalAlpha = alpha;
  }
  c.globalCompositeOperation = "lighter";
  glint(c, 0, .05, .81, .94, hue[k], .8);
  glint(c, -.26, -.18, .38, .38, white, .7);
  flare(c, -.41 + .38 * sin(t * 5), -.57, .93, k, .94);
  c.restore();
}
// 紫晶碎片每帧都会翻转。把不同宽度下的五个切面预绘到同一张小图里。
let fragments;
function warmFragments() {
  if (fragments) return;
  const image = document.createElement("canvas");
  image.width = 8 * 48; image.height = 56;
  const b = image.getContext("2d");
  b.lineCap = b.lineJoin = "round";
  for (let i = 0; i < 8; i++) {
    const width = .35 + .65 * i / 7;
    b.setTransform(20, 0, 0, 20, 48 * i + 24, 28);
    const A = [-width, -.4], B = [.12, -1.25], C = [width, -.23], D = [.26, .85], E = [-.34, .48], O = [.25, -.16];
    flat(b, [A, B, C, D, E], "#100f1c");
    flat(b, [A, B, O, E], deep[0], .72);
    flat(b, [B, C, O], hot[0], .59);
    flat(b, [C, D, O], hue[0], .37);
    stroke(b, [E, A, B, C], hot[0], .11, .85);
  }
  fragments = image;
}
function debris(c, t, count) {
  c.save();
  c.globalCompositeOperation = "source-over";
  const alpha = c.globalAlpha;
  for (let j = 0; j < count; j++) {
    const s = hash(j + 82), a = j * 2.39996 + s * .6;
    const u = ramp(s * .33, .67 + .33 * hash(j * 7 + 3), t);
    if (u <= 0 || u >= 1) continue;
    const reach = (.65 + hash(17 * j + 4) * .98) * (1 - (1 - u) ** 2);
    const p = reach + .06, X = cos(a) * p, Y = sin(a) * p + .24 * u * u;
    const R = .013 + .082 * hash(j * 13) ** 2;
    const angle = 5 * u + j, tile = Math.round(7 * abs(cos(12 * u + a)));
    c.save();
    c.globalAlpha = alpha * sin(PI * u) ** .5;
    c.translate(X, Y); c.rotate(angle);
    c.drawImage(fragments, tile * 48, 0, 48, 56, -1.2 * R, -1.4 * R, 2.4 * R, 2.8 * R);
    c.restore();
  }
  c.restore();
}
function arcs(c, k, a, b, j, phase, amplitude, w, opacity, branches = false, bend = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], div = max(.001, hypot(dx, dy));
  const points = curve(branches ? 35 : 21, (u, i) => {
    const x = i * .68 + j * 53, y = phase * 16 + j;
    const v = u + .017 * sin(67.2 * i + j) * sin(PI * u);
    const q = (noise(x, y) - .5 + .33 * (noise(x * 3, y) - .5)) * sin(v * PI) * amplitude;
    return [a[0] + v * dx - dy * q / div, a[1] + v * dy + dx * q / div + bend * sin(v * PI)];
  });
  luminous(c, points, k, w, opacity);
  if (!branches) return;
  for (const i of [7, 13, 19]) {
    const p = points[floor(i * points.length / 25)], d = atan2(dy, dx) + (hash(j * 5 + i) < .5 ? -1 : 1) * (.34 + .62 * hash(i + j));
    const R = min(div, 4.8) * (.17 + .12 * sin(j * 9 + i));
    arcs(c, k, p, [p[0] + cos(d) * R, p[1] + sin(d) * R], j + i, phase, R * .42, w * .45, opacity * .82);
  }
}
// 轨迹仍逐粒计算。相近的线宽和亮度合并描边，复用本机的坐标数组。
const sparkWidths = [.003, .0036, .0055, .0086, .0123];
const sparkLines = Array.from({ length: sparkWidths.length * 6 }, () => []);
function sparks(c, k, t, n, orbit = false, inward = false, scale = 1) {
  const base = c.globalAlpha;
  for (const line of sparkLines) line.length = 0;
  for (let j = 0; j < n; j++) {
    const h = hash(193 + j), v = hash(j + 3), s = hash(516 + j);
    const u = frac(t * (.65 + h * .95) + s);
    const p = inward ? 1 - u : u;
    const a = j * 2.39996 + (orbit ? t * 4 + u * .45 : p * .08);
    const R = (orbit ? .84 + h * .26 + .07 * sin(j + t * 11) : .04 + (1 - (1 - p) ** 2) * (v * .97 + .52)) * scale;
    const x = cos(a) * R, y = sin(a) * R;
    const q = orbit ? a + PI / 2 : a, len = (.01 + h ** 4 * .136) * (orbit ? 1 : 1 - .66 * p);
    const opacity = (.5 + h * .5) * sin(PI * u);
    const style = s < .27 ? 0 : s < .6 ? 1 : s < .78 ? 2 : s < .91 ? 3 : 4;
    sparkLines[style * 6 + min(5, floor(opacity * 6))].push(x, y, x + cos(q) * len, y + sin(q) * len);
    if (s > .91) {
      c.globalAlpha = base * opacity;
      glint(c, x, y, .07, .07, hot[k], .78);
    }
  }
  for (let i = 0; i < sparkLines.length; i++) {
    const line = sparkLines[i];
    if (!line.length) continue;
    const style = floor(i / 6);
    c.globalAlpha = base * .92 * (i % 6 + .5) / 6;
    c.strokeStyle = style === 0 ? white : style === 1 ? hot[k] : hue[k];
    c.lineWidth = sparkWidths[style];
    c.beginPath();
    for (let j = 0; j < line.length; j += 4) {
      c.moveTo(line[j], line[j + 1]);
      c.lineTo(line[j + 2], line[j + 3]);
    }
    c.stroke();
  }
  c.globalAlpha = base;
}

// 手套周围和落点都要画九条带分叉的紫电。分帧准备八种纹理，旋转、缩放和
// 明暗仍随时间变化。跨座位的主电弧仍按实际起点和落点绘制。
const rays = [];
function warmRay() {
  if (rays.length >= 8) return;
  const i = rays.length, img = document.createElement("canvas");
  img.width = 256; img.height = 176;
  const b = img.getContext("2d");
  b.setTransform(192, 0, 0, 192, 10, 88);
  b.globalCompositeOperation = "lighter";
  b.lineCap = b.lineJoin = "round";
  arcs(b, 0, [0, 0], [1, 0], i, i * .113, .31, .014, 1, true);
  rays.push(img);
}
function ray(c, i, t, angle, start, end, opacity) {
  const index = (i * 3 + floor(t * 19 + i * .47)) % rays.length;
  c.save();
  c.rotate(angle);
  c.translate(start, 0);
  c.scale(end - start, (i % 2 ? -1 : 1) * (1 + .22 * sin(t * 31 + i)));
  c.globalAlpha *= opacity;
  c.drawImage(rays[index], -10 / 192, -88 / 192, 256 / 192, 176 / 192);
  c.restore();
}

// Power. A jagged field of fractures propagates ahead of the shock front.
function power(c, t, low, back) {
  const burst = ease(0, .34, t);
  const pressure = bell(t - .31, .145);
  c.save();
  c.scale(.48 + .52 * burst, .48 + .52 * burst);
  mist(c, 0, 0, 0, 1.8, 1.8, t * 1.19, .82);
  glint(c, 0, 0, 1.18, 1.1, deep[0], .91);
  for (let i = 0; i < (low ? 5 : 9); i++) {
    const q = i * TAU / (low ? 5 : 9) + sin(i * 9) * .24;
    const r = (1 + .45 * hash(i + 21)) * (.63 + .37 * ease(.05, .6, t));
    const node = polar(r, q);
    const intensity = .55 + .45 * sin(i * 37 + t * 23) ** 2;
    c.save();
    c.globalCompositeOperation = "source-over";
    const crack = curve(12, (u, j) => polar(r * u, q + .16 * (hash(i + 100 * j) - .5)));
    stroke(c, crack, "#190e29", .042, .87);
    stroke(c, crack, hue[0], .014, .78);
    c.restore();
    ray(c, i, t, q, .07, r, intensity);
    glint(c, ...node, .17, .17, hue[0], intensity);
  }
  for (let i = 0; i < 3; i++) {
    const r = .39 + .56 * burst + i * .055;
    coil(c, 0, r, .016 - i * .003, i * 2 + t * 5, 2.9, 19 * t, .038, .86);
  }
  for (let j = 0; j < 2; j++) {
    const p = ramp(.12 + j * .14, .8 + j * .15, t);
    if (p <= 0 || p >= 1) continue;
    const r = .12 + p ** .65 * 1.49;
    arc(c, 0, 0, r, hue[0], .074, .46 * (1 - p));
    arc(c, 0, 0, r, hot[0], .013, 1 - p);
    arc(c, 0, 0, r * 1.04, hot[0], .004, 1 - p);
  }
  if (!back) debris(c, t, low ? 13 : 34);
  sparks(c, 0, t * .8, low ? 42 : 104);
  c.save(); c.rotate(-.2);
  flare(c, 0, 0, 1.47, 0, pressure);
  glint(c, 0, 0, .32 + pressure * .58, .32 + pressure * .58, hot[0], .76);
  c.restore();
  c.restore();
}

// Space. A tilted opening, a star tunnel with depth, and an irregular rotating edge.
// 两扇传送门的星轨共用固定种子。每扇只提交八条复合路径，星星仍有各自的速度和长度。
const gateStars = Array.from({ length:8 }, () => []);
for (let i=0; i<180; i++) {
  const size = hash(i*6.81);
  gateStars[(i%3 ? 0 : 4) + floor(size*4)].push({
    i, size, phase:hash(i+43), speed:.6+.74*hash(i+76), angle:i*2.39996
  });
}
function starField(c, t, sign, low) {
  const alpha = c.globalAlpha;
  for (let j=0; j<gateStars.length; j++) {
    const s = (j%4+.5)/4;
    c.globalAlpha = alpha*(.22+s*.77);
    c.strokeStyle = j<4 ? hot[1] : white;
    c.lineWidth = .004+.005*s;
    c.beginPath();
    for (const star of gateStars[j]) {
      if (low && star.i>=70) break;
      const z = frac(star.phase+t*star.speed), a = star.angle+t*sign*.68;
      const r = .025+1.18*z**2.2, end = r+.004+.19*star.size*z**3;
      c.moveTo(r*cos(a),r*sin(a));
      c.lineTo(end*cos(a+.016*z),end*sin(a+.016*z));
    }
    c.stroke();
  }
  c.globalAlpha = alpha;
}
function space(c, t, low, back, sign) {
  const open = .24 + .76 * ease(0, .27, t);
  c.save();
  c.rotate(-.17 * sign);
  c.scale((.12 + .65 * ease(.04, .3, t)) * (1 - .77 * ease(.82, 1, t)), open * 1.11);
  mist(c, 1, 0, 0, 1.9, 1.7, t * 2.1, .73);
  c.save();
  const horizon = curve(90, f => {
    const a = f * TAU;
    return polar(.91 + .04 * sin(a * 7 + t * 13) + .02 * sin(a * 16 - 17 * t), a);
  });
  c.globalCompositeOperation = "source-over";
  const well = c.createRadialGradient(.11, -.15, .02, 0, 0, 1.02);
  for (const [s, col] of [[0, "#020215"], [.39, "#02092a"], [.66, "#032059"], [.85, "#0250a1"], [1, "#78edff"]]) well.addColorStop(s, col);
  flat(c, horizon, well, back ? .6 : .97);
  c.clip(); c.globalCompositeOperation = "lighter";
  mist(c, 1, 0, -.08, 1.3, 1.3, t * 3, .7);
  mist(c, 0, .3, .25, 1, .51, -t * 1.6, .47);
  const X = .2 * sign, Y = -.12 + .065 * cos(t * TAU);
  c.translate(X, Y);
  starField(c, t, sign, low);
  for (let i = 0; i < (low ? 3 : 7); i++) {
    const a = i * 2.4 + t * sign * 5;
    const streak = curve(38, u => polar(.065 + u ** 1.5, a + sign * u * 3));
    stroke(c, streak, i % 2 ? hue[1] : hot[1], .015, .2);
  }
  c.restore();
  for (let i = 0; i < (low ? 5 : 11); i++) {
    const p = coil(c, 1, .91 + .14 * hash(i + 65), .011 + .01 * hash(i + 36),
      i * 2.4 + t * sign * (3 + i * .51), 2 + .67 * sin(i), 21 * t + i, .059, .58 + .32 * hash(i + 92));
    glint(c, ...p, .22, .18, hot[1], .78);
  }
  for (let j = 0; j < (low ? 3 : 10); j++) {
    const a = j * .63 + 5 * sign * t;
    const p = polar(1.04, a);
    glint(c, ...p, .48, .4, hue[1], .71);
    if (j % 3 === 0) arcs(c, 1, p, polar(1.33, a + .37), j, t, .29, .009, .78);
  }
  sparks(c, 1, t, low ? 50 : 119, true, false, 1.13);
  flare(c, -.78 * sign, -.58, .63, 1);
  flare(c, .79 * sign, .6, .56, 1);
  c.restore();
}

// Reuse local, already-displayed portrait art as a texture. Never read back the screen,
// inspect hands, or send image data over the game connection.
function portraitOf(target) {
  const node = target?.node?.avatar || target;
  if (!node?.isConnected) return;
  try {
    const source = getComputedStyle(node).backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
    if (!source) return;
    const url = new URL(source, document.baseURI);
    if (!/^(data:image\/|blob:)/.test(source) && (url.origin !== location.origin || !["file:", "http:", "https:"].includes(url.protocol))) return;
    const img = new Image();
    img.decoding = "async";
    img.src = source;
    return img;
  } catch { return; }
}
function imageCell(c, image, u, v, cols, rows, w, h) {
  if (!image?.naturalWidth || !image.complete) return;
  const iw = image.naturalWidth, ih = image.naturalHeight;
  const ratio = (cols * w) / (rows * h), cw = min(iw, ih * ratio), ch = min(ih, iw / ratio);
  c.drawImage(image, (iw - cw) * .5 + u * cw / cols, (ih - ch) * .5 + v * ch / rows,
    cw / cols, ch / rows, -w / 2, -h / 2, w, h);
}
function stream(c, k, curveFn, width, alpha, count = 42) {
  if (alpha <= .002 || width <= 0) return;
  const p = curve(count, curveFn), left = [], right = [], highlight = [];
  for (let i = 0; i < p.length; i++) {
    const A = p[max(0, i - 1)], B = p[min(count, i + 1)];
    const dx = B[0]-A[0], dy = B[1]-A[1], len = sqrt(dx*dx + dy*dy), s = i/count;
    const r = width * sin(PI * s) ** .62 * (.71 + .29 * sin(13 * s + p[i][1] * 4));
    const x = len ? -dy*r/len : 0, y = len ? dx*r/len : r;
    left.push([p[i][0] + x, p[i][1] + y]);
    right.push([p[i][0] - x, p[i][1] - y]);
    highlight.push([p[i][0] + x * .53, p[i][1] + y * .53]);
  }
  const fill = blend(c, p[0], p[count], [deep[k] + "44", hue[k], deep[k], hot[k], hue[k] + "55"]);
  flat(c, left.concat(right.reverse()), fill, alpha * .72);
  stroke(c, left, hot[k], width * .09, alpha * .79);
  stroke(c, right, hue[k], width * .13, alpha * .8);
  stroke(c, highlight, white, width * .041, alpha * .82);
}
function reality(c, t, low, back, sign, seat) {
  const spread = ease(.05, .41, t) * ease(.94, .55, t);
  const sweep = ease(0, 1, t);
  mist(c, 2, 0, 0, 1.65, 1.65, -t * 2, .83);
  function liquid(front) {
    c.save();
    c.rotate(-.48);
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const a = i * .43 + 4 * t;
      stream(c, 2, f => {
        const q = f * PI + (front ? 0 : PI);
        const R = .92 + .19 * sin(a + q * 3) + .18 * i / 6;
        return [cos(q) * R, sin(q) * R * .56 + .19 * sin(6 * q - a * 2 + i * .4) + .16 * cos(a)];
      }, .033 + .09 * hash(i * 6), .76, 58);
    }
    c.restore();
  }
  liquid(false);
  if (!back) {
    const W = max(.65, min(1.51, seat.width / seat.r)), H = max(.86, min(1.77, seat.height / seat.r));
    const cols = low ? 4 : 6, rows = low ? 6 : 8, w = W / cols, h = H / rows;
    const tiles = [];
    for (let u = 0; u < cols; u++) for (let v = 0; v < rows; v++) {
      const i = u + v * cols, q = i * 2.4;
      const phase = sin(q + t * 3);
      const shift = spread * (.4 + .85 * hash(i + 11));
      const x = (u + .5 - cols / 2) * w, y = (v + .5 - rows / 2) * h;
      const Z = hash(i + 8) * 2 - 1;
      tiles.push({u, v, i, Z, q, phase, shift, x, y});
    }
    tiles.sort((a, b) => a.Z - b.Z);
    c.save();
    c.globalCompositeOperation = "source-over";
    const alpha = c.globalAlpha;
    for (const {u, v, i, Z, q, phase, shift, x, y} of tiles) {
      const z = 1 + shift * Z * .42;
      c.save();
      c.globalAlpha = alpha * ease(0, .14, t) * ease(1, .88, t);
      c.translate((x + (.42 * phase + .35 * x) * shift) * z, (y + (.19 * cos(q + sweep * 3) - .17) * shift) * z);
      c.rotate(.93 * shift * cos(q * 2 + t * 2));
      c.scale((.18 + .82 * abs(cos(shift * (2.7 + Z)))) * z, z);
      const a = [-w / 2, -h / 2], b = [w / 2, -h / 2], d = [-w / 2, h / 2], e = [w / 2, h / 2];
      const D = .065 * shift;
      flat(c, [b, [b[0] + D, b[1] - D], [e[0] + D, e[1] - D], e], "#8a0625");
      flat(c, [a, [a[0] + D, a[1] - D], [b[0] + D, b[1] - D], b], "#ff9191");
      flat(c, [a, b, e, d], blend(c, a, e, ["#690823", "#1a0819", "#c91334"]));
      imageCell(c, seat.image, u, v, cols, rows, w, h);
      flat(c, [a, b, e, d], hue[2], .12 + .24 * spread);
      flat(c, [a, b, d], "#ffac98", .34 * spread * hash(i + 8));
      stroke(c, [d, a, b, e, d], hash(i) < .22 ? "#ffd3bc" : hue[2], .0025 + .007 * spread, .89);
      c.restore();
    }
    c.restore();
  }
  liquid(true);
  for (let i = 0; i < (low ? 16 : 43); i++) {
    const u = frac(i * .46 + t * .78), angle = i * 2.39996 + t * .72;
    const r = (.66 + hash(i + 7) * .63) * (.55 + .53 * spread);
    const x = cos(angle) * r, y = sin(angle) * r, s = .013 + hash(i + 12) ** 2 * .047;
    glint(c, x, y, s * 3.8, s * 3.8, hue[2], .66);
    c.save(); c.translate(x, y); c.rotate(angle + 7 * u);
    const p = [[-s, 0], [0, -s * 1.87], [s * .68, s], [0, s * 1.2]];
    flat(c, p, hue[2], .82);
    stroke(c, p.slice(0, 3), hot[2], .007, .96);
    c.restore();
  }
  flare(c, .7 * cos(t * 7), -.56 * sin(t * 7), .66, 2, .82);
}

// Engrave the rings only once. Each band turns on an independent axis and at a different rate.
const dials = new Map();
function dial(i, low) {
  const key = 2 * i + Number(low);
  if (dials.has(key)) return dials.get(key);
  const cv = document.createElement("canvas");
  const n = cv.width = cv.height = low ? 384 : 768;
  const c = cv.getContext("2d");
  c.translate(n / 2, n / 2); c.scale(n / 2.16, n / 2.16);
  const lines = i === 0 ? [1, .975, .935, .83, .811] : i === 1 ? [.76, .723, .672, .55] : [.53, .484, .43, .412];
  for (const [j, r] of lines.entries()) {
    arc(c, 0, 0, r, deep[3], .022, .51);
    arc(c, 0, 0, r, j % 2 ? hue[3] : hot[3], j ? .005 : .011, .94);
  }
  if (i === 0) {
    for (let j = 0; j < 144; j++) {
      c.rotate(TAU / 144);
      const r = j % 12 ? j % 3 ? .952 : .94 : .871;
      stroke(c, [[r, 0], [.991, 0]], j % 12 ? hue[3] : white, j % 12 ? .005 : .013, .97);
      if (j % 12 === 0) {
        const p = [[.802, 0], [.882, -.039], [.935, 0], [.882, .039]];
        stroke(c, p, hot[3], .009, 1, true);
        flat(c, p, hue[3], .45);
        dot(c, .88, 0, .016, white);
      } else if (j % 2 === 0) {
        const p = [[.906, -.025], [.859, -.022], [.904, .018], [.851, .022]];
        if (j % 5 < 2) p.reverse();
        stroke(c, p.slice(j % 8 === 2 ? 1 : 0), hue[3], .007, .92);
        if (j % 3) stroke(c, [[.872, -.01], [.896, -.036]], hot[3], .005);
      }
    }
  } else if (i === 1) {
    for (let j = 0; j < 3; j++) {
      stroke(c, Array.from({length: 4}, (_, m) => polar(.735, m * PI / 2 + j * PI / 6)), hue[3], .01, .91, true);
    }
    for (let j = 0; j < 12; j++) {
      c.rotate(TAU / 12);
      arc(c, .644, 0, .069, hot[3], .005, .97);
      arc(c, .644, 0, .048, hue[3], .01, .72);
      stroke(c, [[.61, 0], [.644, -.036], [.68, 0], [.644, .036]], hot[3], .008, .91, true);
      dot(c, .644, 0, .015, hot[3]);
    }
  } else {
    for (let j = 0; j < 60; j++) {
      c.rotate(TAU / 60);
      stroke(c, [[j % 5 ? .46 : .403, 0], [.52, 0]], j % 5 ? hue[3] : white, j % 5 ? .005 : .012, .92);
    }
  }
  dials.set(key, cv);
  return cv;
}
function timeField(c, t, low, back) {
  const p = ease(0, .3, t), reverse = 1 - (1 - t) ** 2;
  mist(c, 3, 0, 0, 1.45, 1.45, -t * 3, .42);
  c.save();
  c.rotate(-.2 + .18 * t);
  c.scale(.86 + .14 * p, .25 + .75 * p);
  if (!back) {
    c.save();
    c.globalCompositeOperation = "source-over";
    dot(c, 0, 0, 1, "#001c17", .59);
    dot(c, 0, 0, .417, "#00110f", .67);
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate(reverse * [-2.2, 5.1, -9.3][i]);
    const r = 1.08 * (.54 + .46 * ease(.055 * i, .28 + .05 * i, t));
    c.drawImage(dial(i, low), -r, -r, r * 2, r * 2);
    c.restore();
  }
  for (let j = 0; j < 3; j++) {
    const a = j * TAU / 3 - t * 4;
    const p = polar(.977, a);
    arc(c, 0, 0, .977, hue[3], .03, .76, a, 1.05);
    glint(c, ...p, .28, .28, hue[3], .95);
    flare(c, ...p, .53, 3, .94);
  }
  for (let i = 0; i < 2; i++) {
    c.save();
    const a = (i ? 2 : -1.8) - reverse * (i ? 3 : 13);
    c.rotate(a);
    const end = i ? .66 : .88;
    const hand = [[.28, -.012], [end - .09, -.021], [end, 0], [end - .09, .021], [.28, .012]];
    flat(c, hand, hot[3], .94);
    stroke(c, [[.31, 0], [end, 0]], white, .008);
    arc(c, 0, 0, end, hue[3], .01, .95, 0, .41);
    glint(c, end, 0, .16, .16, hot[3], .84);
    c.restore();
  }
  if (!back) {
    // Sand climbs from the bottom vessel into the top.
    for (const sign of [-1, 1]) {
      c.save(); c.scale(1, sign);
      const glass = [[-.21, .27], [.21, .27], [.15, .145], [.022, 0], [-.022, 0], [-.15, .145]];
      flat(c, glass, hue[3], .19);
      stroke(c, glass, hot[3], .012, .95, true);
      luminous(c, [[-.245, .285], [.245, .285]], 3, .013);
      const v = sign < 0 ? 1 - t : t;
      flat(c, [[-.18, .25], [.18, .25], [.16 * v, .25 * v + .01], [-.16 * v, .25 * v + .01]], hue[3], .72);
      c.restore();
    }
    for (let i = 0; i < 46; i++) {
      const y = .23 - .46 * frac(t * 1.6 + i * .613);
      dot(c, sin(i * 9) * y * y * 2.5, y, .006 + .005 * hash(i), i % 2 ? hot[3] : white);
    }
    flare(c, 0, 0, .49, 3, .94);
  }
  c.restore();
  sparks(c, 3, t * .46, low ? 40 : 97, true, true, 1.22);
}

// Mind. A neural lattice fires in waves as an amber iris dilates.
function mind(c, t, low, back) {
  const open = ease(.02, .3, t) * ease(1, .77, t);
  mist(c, 4, 0, 0, 1.82, 1.03, -t * .48, .45);
  for (let i = 0; i < (low ? 10 : 20); i++) {
    const a = (i * 2.39996) + .18 * sin(i + 4 * t);
    const points = Array.from({length: 6}, (_, j) => {
      const u = .27 + j * (.17 + .054 * hash(i + 3));
      const q = a + .36 * (hash(17 * i + j) - .5) + .09 * sin(i * j + t * 7);
      return [cos(q) * u, sin(q) * u * .85];
    });
    stroke(c, points, hue[4], .006, .74);
    const cursor = frac(t * 1.8 + i * .26) * 5;
    for (let j = 1; j < 6; j++) {
      const P = points[j], size = hash(i * 7 + j), pulse = bell(j - cursor, .79);
      if ((i + j) % 3 === 0) {
        const twig = [P[0] + .22 * cos(i * 6 + j), P[1] + .26 * sin(j * i)];
        stroke(c, [P, twig], hue[4], .004, .68);
        dot(c, ...twig, .009, hot[4]);
      }
      dot(c, ...P, .008 + .017 * size, hot[4], .54 + pulse);
      if (pulse > .05) {
        stroke(c, [points[j - 1], P], hot[4], .012, pulse);
        glint(c, ...P, .18, .18, hue[4], pulse);
        if (size > .76) flare(c, ...P, .24, 4, pulse);
      }
    }
  }
  if (back) return;
  c.save();
  c.scale(1, .08 + .92 * open);
  const lid = (u, sign) => {
    const x = u * 2 - 1;
    return [x * 1.04, sign * .46 * (1 - x * x) * (.83 + .17 * cos(x * PI)) + .034 * sin(x * 5)];
  };
  const top = curve(66, u => lid(u, -1)), bottom = curve(66, u => lid(u, 1));
  c.save();
  c.globalCompositeOperation = "source-over";
  const bg = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  bg.addColorStop(0, "#673000"); bg.addColorStop(.46, "#321306"); bg.addColorStop(1, "#0d0710");
  flat(c, top.concat(bottom.slice().reverse()), bg, .98);
  c.clip();
  c.translate(.16 * sin(6 * t), -.046 * cos(5 * t));
  const iris = c.createRadialGradient(0, 0, .09, 0, 0, .45);
  for (const [p, col] of [[0, "#ffed8a"], [.23, "#f39a0d"], [.6, "#97500a"], [.84, "#ffbd13"], [1, "#391205"]]) iris.addColorStop(p, col);
  dot(c, 0, 0, .45, iris);
  c.globalCompositeOperation = "lighter";
  const pupil = .145 + .033 * cos(9 * t);
  for (let j = 0; j < (low ? 64 : 132); j++) {
    const a = TAU * j / (low ? 64 : 132) + t * .7, q = hash(19 + j);
    const points = [polar(pupil, a), polar(.25 + .05 * q, a + .045 * sin(7 * j)), polar(.32 + .1 * q, a - .04)];
    stroke(c, points, j % 3 ? hue[4] : hot[4], .004 + .006 * q, .26 + .49 * q);
  }
  arc(c, 0, 0, .423, hot[4], .013, .72);
  arc(c, 0, 0, pupil + .01, white, .009, .97);
  c.globalCompositeOperation = "source-over";
  dot(c, 0, 0, pupil, "#160811");
  c.globalCompositeOperation = "lighter";
  dot(c, -.11, -.14, .047, white, .97);
  dot(c, -.04, -.2, .016, white, .83);
  flare(c, 0, 0, .8, 4, .77);
  c.restore();
  luminous(c, top, 4, .022);
  luminous(c, bottom, 4, .014);
  for (const side of [-1, 1]) {
    stroke(c, curve(60, u => {
      const [x, y] = lid(u, side);
      return [x * 1.07, y * 1.23];
    }), hot[4], .006, .88);
    flare(c, side, .027 * side, .66, 4, .96);
  }
  c.restore();
}

// Soul. An ember-lit astral figure peels away from the seat above a rippling surface.
let soulShape;
const embers = [];
function ember(c, x, y, size, hotCore, alpha) {
  const index = Number(hotCore);
  if (!embers[index]) {
    const cv = document.createElement("canvas");
    cv.width = 48;
    cv.height = 72;
    const b = cv.getContext("2d");
    dot(b, 24, 36, 4, hotCore ? hot[5] : hue[5]);
    b.globalCompositeOperation = "lighter";
    glint(b, 24, 36, 24, 36, hue[5], .78);
    embers[index] = cv;
  }
  const save = c.globalAlpha;
  c.globalAlpha = save*alpha;
  c.drawImage(embers[index], x-size*6, y-size*9, size*12, size*18);
  c.globalAlpha = save;
}
function soul(c, t, low, back, sign) {
  const rise = 1 - (1 - t) ** 2.8;
  const x = -.26 * sign * sin(t * PI), y = .23 - .72 * rise;
  mist(c, 5, x, y, 1.69, 1.64, -.22 * t, .73);
  glint(c, x, y, 1.2, 1.2, deep[5], .82);
  const sun = .58 + .18 * ease(0, .42, t);
  c.save();
  c.translate(x, y - .14);
  glint(c, 0, 0, sun * 1.91, sun * 1.91, hue[5], .97);
  c.globalCompositeOperation = "source-over";
  const shadow = c.createLinearGradient(0, -sun, 0, sun);
  shadow.addColorStop(0, "#160b19"); shadow.addColorStop(1, "#8c270c");
  dot(c, 0, 0, sun, shadow, back ? .48 : .9);
  c.globalCompositeOperation = "lighter";
  arc(c, 0, 0, sun, hue[5], .069, .68);
  arc(c, 0, 0, sun, hot[5], .014, 1);
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + .4 * t;
    coil(c, 5, sun + .016 * i, .006, a, 1.01, t * 9 + i, .026, .89);
  }
  flare(c, ...polar(sun, -.62 - t * .6), .81, 5);
  c.restore();
  if (!back) {
    c.save();
    c.translate(x, y); c.rotate(-.08 * sign * sin(t * 5));
    const flame = blend(c, [0, -.48], [0, 1.03], ["#ffe1a5", "#ffad49", "#ff742588", "#d13c0900"]);
    const shape = soulShape ??= new Path2D("M.11 -.19 Q.2 -.35 .13 -.47 C.07 -.57 -.11 -.55 -.15 -.44 Q-.2 -.33 -.107 -.19 L-.115 -.125 Q-.126 -.09 -.31 -.047 Q-.427 -.012 -.44 .13 Q-.465 .29 -.54 .426 L-.676 .642 L-.565 .648 Q-.434 .545 -.364 .427 L-.275 .21 Q-.205 .38 -.208 .55 Q-.22 .79 -.29 1.04 Q-.158 .91 -.08 .72 L-.096 1.17 Q.06 .972 .11 .71 L.196 .97 Q.254 .727 .21 .53 Q.217 .321 .28 .21 Q.329 .419 .42 .497 L.623 .61 L.68 .557 Q.482 .379 .443 .174 Q.432 .012 .327 -.04 Q.15 -.089 .11 -.129Z");
    c.save();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = flame; c.globalAlpha *= .81; c.fill(shape);
    c.restore();
    c.strokeStyle = flame; c.lineWidth = .012; c.stroke(shape);
    c.save(); c.clip(shape);
    mist(c, 5, .05, .18, .73, .99, t * 2.54, .86);
    for (let j = 0; j < 11; j++) {
      stroke(c, curve(34, u => [(j - 5) * .078 * (.76 + .3 * sin(9 * u + 5 * t)) + .074 * sin(6 * u + j + 4 * t), .98 - u * 1.58]), hot[5], .006, .57);
    }
    c.restore();
    flare(c, 0, .14, .73, 5);
    c.restore();
  }
  for (let j = 0; j < (low ? 5 : 11); j++) {
    const q = j * 2.4 + 5 * t, width = .24 + .52 * hash(3 + j), lean = .23*cos(j);
    stream(c, 5, u => {
      const r = sin(PI * u) * width;
      return [x * u + r * sin(q + 4 * u) + (u - .52) * lean, .81 + (y - 1) * u + r * .23 * cos(q + u * 6)];
    }, .017 + .038 * hash(j + 2), .73, 32);
  }
  c.save();
  c.translate(0, .79); c.scale(1, .22);
  glint(c, 0, 0, 1.08, .9, hue[5], .94);
  for (let i = 0; i < 7; i++) {
    const p = frac(i / 7 + t * .8);
    arc(c, 0, 0, p * 1.14, i % 3 ? hot[5] : hue[5], .022, 1 - p);
  }
  c.restore();
  for (let i = 0; i < (low ? 35 : 88); i++) {
    const q = frac(hash(44 + i) + t * (.48 + hash(i)));
    const X = (hash(117 + i) - .5) * 2.05 + .13 * sin(i + q * 7), Y = .93 - q * 2.35;
    const size = .005 + .008 * hash(i + 5);
    ember(c, X, Y, size, i % 3 === 0, sin(q * PI));
  }
}

const fields = [power, space, reality, timeField, mind, soul];
function link(c, k, from, to, step, low, phase = 0, betweenGates = false, drift = 0) {
  const dx = to[0] - from[0], dy = to[1] - from[1], L = hypot(dx, dy);
  if (step <= .002 || step >= .999 || L < .016) return;
  // 飞行末端保留速度，光核连续抵达牌面。等主机信号时只有流光继续走，落点不能提前爆开。
  const travel = ramp(0, .41, step);
  const u = betweenGates ? ease(0, .41, step) : travel * travel * (2.3 - 1.3 * travel);
  const reach = max(.002, L * u);
  // Clear the neighbouring knuckles. The arc rises towards screen-up on either side.
  const bow = k < 4 && !betweenGates ? -min(.95, reach * .62) * dx / L : 0;
  const amplitude = min(1, L * .82);
  c.save();
  c.translate(...from); c.rotate(atan2(dy, dx));
  c.globalAlpha *= ease(1, .48, step) * ease(0, .12, step);
  const motion = step + drift, time = motion * 12 + phase;
  if (k === 0) {
    arcs(c, 0, [0, 0], [reach, 0], 73, motion, amplitude * .38, .034, 1, true, bow);
    arcs(c, 0, [0, 0], [reach, 0], 92, motion, amplitude * .65, .015, .87, !low, bow * .87);
    glint(c, reach / 2, bow, reach * .54, .22, hue[0], .55);
    // 电弧前端的光核随最后一段轨迹前进，抵达后交给落点的碎裂波。
    const core = ease(.57, .41, step);
    glint(c, reach, 0, .46, .39, hue[0], core);
    dot(c, reach, 0, .072, white, core);
    arc(c, reach, 0, .132, hot[0], .022, core);
  } else if (k === 4) {
    const p = [[0, 0], [reach, 0]];
    luminous(c, p, 4, .034, 1);
    for (const s of [-1, 1]) {
      stroke(c, curve(54, f => [reach * f, s * .083 * sin(PI * f) * sin(time + f * 13)]), hue[k], .009, .92);
      stroke(c, [[0, 0], [reach * .3, s * .044], [reach * .74, s * .044], [reach, 0]], hot[k], .006, .92);
    }
  } else {
    const lines = low ? 3 : k === 2 ? 7 : 5;
    for (let j = 0; j < lines; j++) {
      const q = j * 2.39 + time * (k === 3 ? -1.4 : 1);
      const p = f => {
        const wave = sin(f * PI);
        const deflect = k === 1 ? .22 * cos(f * PI * 1.2 + phase) : k === 2 ? -.18 : k === 5 ? .31 : 0;
        return [reach * f, wave * (bow + amplitude * (deflect + (.08 + hash(j) * .16) * sin(q + f * (k === 2 ? 7.5 : 13))))];
      };
      if (k === 1 || k === 3) {
        const points = curve(48, p);
        stroke(c, points, hue[k], .045, .24);
        stroke(c, points, j % 2 ? hue[k] : hot[k], .011, .96);
        const v = frac(.4 * j + (k === 3 ? -3 : 3) * motion);
        glint(c, ...p(v), .12, .06, hot[k], .87);
      } else stream(c, k, p, (k === 2 ? .094 : .05) * amplitude, .87, low ? 20 : 42);
    }
    if (k === 3) for (let j = 0; j < 5; j++) {
      const p = frac(j / 5 - motion * 1.3);
      c.save();
      c.translate(reach * p, bow * sin(p * PI));
      c.scale(.32, 1);
      arc(c, 0, 0, .26 * sin(p * PI), hot[3], .014, .87);
      c.restore();
    }
  }
  for (let j = 0; j < (low ? 17 : 42); j++) {
    const p = frac(hash(16 + j) + motion * (k === 3 ? -1 : 1.1)), s = hash(302 + j);
    const y = (bow + sin(j * 712 + p * 3) * .34 * s) * sin(p * PI);
    stroke(c, [[reach * p, y], [reach * p - .15 * s, y * .93]], j % 3 ? hue[k] : hot[k], .003 + s * .006, .82);
  }
  flare(c, reach, 0, .82, k);
  c.restore();
}
function field(c, k, point, r, t, opacity, low, back = false, seat) {
  if (r < 2 || opacity < .003) return;
  c.save();
  c.translate(...point);
  c.scale(r, r);
  c.globalAlpha *= sat(opacity);
  c.globalCompositeOperation = "lighter";
  fields[k](c, t, low, back, seat?.sign || 1, seat);
  c.restore();
}
function aim(c, k, from, to, radius, strength, low, phase = 0, betweenGates = false, drift = 0) {
  c.save();
  c.translate(...from);
  c.scale(radius, radius);
  link(c, k, [0, 0], [(to[0] - from[0]) / radius, (to[1] - from[1]) / radius], strength, low, phase, betweenGates, drift);
  c.restore();
}
const openingHalos = [];
function aura(c, k, center, radius, t, bits, low, unlock) {
  const layers = [];
  for (let j = 0; j < 6; j++) if (bits & 1 << j) layers.push(j);
  c.save();
  c.translate(...center); c.scale(radius, radius);
  c.globalCompositeOperation = "lighter";
  if (layers.length === 1) {
    mist(c, k, -.19, -.13, 1.67, 1.67, -t * 3, .64);
    if (k !== 2) sparks(c, k, t, low ? 28 : 56, k === 1 || k === 3, true, 1);
    if (k === 0) {
      for (let j = 0; j < (low ? 4 : 9); j++) {
        ray(c, j, t, j * 2.4 + t * .48, 0, 1 + hash(j) * .28, .83);
      }
    } else {
      if (k === 1) c.scale(.91, .89);
      fields[k](c, .24 + .43 * t, true, true, 1);
    }
  } else {
    const len = TAU / layers.length;
    const faces = unlock ? crystalFaces(t, low) : null;
    for (const [j, bit] of layers.entries()) {
      const a = j * len + t * 3.05;
      const p = coil(c, bit, .98, .014, a, len * .88, t * 7, .037, .85);
      glint(c, ...p, .41, .41, hue[bit], .85);
      if (unlock) crystal(c, bit, ...p, .125, t, 1, faces);
    }
  }
  c.restore();
}

// 以本机实际可见的武将立绘定位。双将时优先取灭霸所在的一侧，皮肤隐藏立绘时回退到角色框。
function portraitBox(player) {
  const second = player?.name2 === "shuoye_mieba" || player?.name2 === "shuoye_mieba_boss";
  const avatar = second ? player?.node?.avatar2 : player?.node?.avatar;
  const face = avatar?.getBoundingClientRect?.();
  const rect = face?.width > 16 && face.height > 16 ? face : player?.getBoundingClientRect?.();
  if (!rect?.width || !rect.height) return null;
  return { x: rect.left + rect.width * .5, y: rect.top + rect.height * .5, width: rect.width, height: rect.height };
}
export function createStoneScene(k, p, targets, n, low, reduced, w, h, captionAt = .805, mobile = false) {
  const size = min(w, h);
  const unlock = n === 7, acquiring = n > 0 && !unlock;
  // 获得、解锁时按视口居中展示。发动时按握紧后的手套轮廓覆盖立绘，
  // 双将也保留足够的高度，避免在半幅副将头像上缩成小图标。
  const source = n ? null : portraitBox(p) || { x: w * .5, y: h * .5, width: size * .16, height: size * .21 };
  // 大屏展示给下方标题留出一行空间。第七轮的六石绕行需要比单石更大的半径。
  const titleTop = captionAt ? h * captionAt - max(18, min(38, size * .041)) - 6 : h;
  const handSize = n ? min(w * .72, h * .54, 512, titleTop / (unlock ? 1.28 : 1.18))
    : max(110, min(size * .75, 524, source.height * 1.95, max(source.height * 1.63, source.width * 2.72)));
  const radius = handSize * (n ? .54 : .45);
  const handX = x => max(handSize * .31, min(w - handSize * .31, x));
  const handY = y => max(handSize * .39, min(h - handSize * .46, y));
  const center = n ? [w * .5, min(h * (h < 470 ? .396 : .439), titleTop - handSize * (unlock ? .625 : .56))]
    : [handX(source.x), handY(source.y)];
  const nodes = n ? [] : targets.length ? Array.from(new Set(targets)) : [p];
  const seats = nodes.map((node, j) => {
    const { x, y, width, height } = portraitBox(node) || source;
    const r = max(32, min(size * .157, height * .58, width * .77, 143));
    return { x, y, width, height, r, sign: x < w / 2 ? -1 : 1, node, phase: .43 * j };
  });
  const multi = seats.length > 2;
  const tint = unlock ? "#ffbe54" : hue[k];
  // 贴牌发动时只覆盖手套、飞行路径和落点。收集时由外层统一合成全屏暗幕。
  if (!n) {
    const padding = Math.ceil(max(100, handSize * 1.12));
    let left = center[0] - padding, top = center[1] - padding;
    let right = center[0] + padding, bottom = center[1] + padding;
    for (const seat of seats) {
      const m = seat.r * 2.18;
      left = min(left, seat.x - m); right = max(right, seat.x + m);
      top = min(top, seat.y - m); bottom = max(bottom, seat.y + m);
    }
    const x = max(0, floor(left)), y = max(0, floor(top));
    draw.bounds = { x, y, width: max(1, min(w, Math.ceil(right)) - x), height: max(1, min(h, Math.ceil(bottom)) - y) };
  }
  // 命中时只提交一次短闪。上一帧已定位目标，不在结算中读布局、重画整只手或生成粒子。
  function flash(c, x, y, r, strength) {
    glint(c, x, y, r * 1.22, r * .87, tint, .87 * strength);
    if (strength > .01) flare(c, x, y, r * .82, k, strength);
  }
  if (!n) draw.strike = c => {
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const seat of seats) flash(c, seat.x, seat.y, seat.r, reduced ? .32 : 1);
    c.restore();
  };
  // 星云与光环有多层发光混合。只在局部底图上合成，再贴到手套背后。
  // 手套、晶面、飞行光核、落点和文字都保持独立的动画帧和分辨率。
  let backdrop, paintedAt = -1;
  function drawAura(c, origin, z, bits, light) {
    // 画面流畅时保留符文和电弧的原生精度。只缩减远景，不改变前景尺寸。
    const cached = mobile && !n && k !== 0;
    if (!light && !cached) return aura(c, k, origin, radius, z, bits, low, unlock);
    const unit = k === 3 || unlock ? 126 : cached ? 108 : 92;
    if (radius <= unit && !n && !cached) return aura(c, k, origin, radius, z, bits, true, unlock);
    if (!backdrop) {
      const image = document.createElement("canvas");
      image.width = image.height = unit * 4;
      backdrop = image.getContext("2d");
      backdrop.lineCap = backdrop.lineJoin = "round";
      backdrop.translate(2 * unit, 2 * unit);
    }
    // 手机只降低手套后面一层星雾的刷新率，手套、发射轨迹和目标仍逐帧更新。
    if (Math.abs(z - paintedAt) >= (n ? .015 : cached && !light && z >= .45 ? .011 : .021)) {
      paintedAt = z;
      backdrop.clearRect(-2 * unit, -2 * unit, unit * 4, unit * 4);
      aura(backdrop, k, [0, 0], unit, z, bits, light, unlock);
    }
    if (n) c.globalCompositeOperation = "source-over";
    c.drawImage(backdrop.canvas, origin[0] - 2 * radius, origin[1] - 2 * radius, 4 * radius, 4 * radius);
  }
  // 心灵重定向时，各目标的虹膜相位完全一致。一帧只画一次，按各自牌面大小贴回。
  let iris;
  function eyes(t) {
    const unit = 104;
    if (!iris) {
      const cv = document.createElement("canvas");
      cv.width = 4 * unit;
      cv.height = 3 * unit;
      iris = cv.getContext("2d");
      iris.lineCap = iris.lineJoin = "round";
    }
    iris.clearRect(0, 0, 4 * unit, 3 * unit);
    field(iris, 4, [2 * unit, 1.5 * unit], unit, t, 1, true);
    return iris.canvas;
  }
  // 双门的命中瞬间共用预绘的星空。展开后在主画布直接绘制，避免手机逐帧在画布间复制。
  const pair = k === 1 && seats.length === 2 && (mobile || low);
  const common = pair || multi && k === 4;
  const smallGates = pair && max(seats[0].r, seats[1].r) < 78;
  // 飞行途中每次只画一张局部小图，覆盖命中后约 80ms。
  // 缓存只属于这次施法。来不及准备时按实际进度直接绘制，不能等缓存或补播旧帧。
  const opening = [];
  const columns = common ? 1 : multi ? 0 : seats.length;
  const sampleStep = .012, sampleCount = 5 * columns;
  function prepareOpening(z, light) {
    if (opening.length >= sampleCount || z < .08 + .28 * opening.length / sampleCount) return;
    const seat = seats[opening.length % columns];
    if (k === 2 && seat.image && !seat.image.complete) return;
    const unit = min(light ? 72 : columns > 1 ? 88 : 112, Math.ceil(seat.r * 1.2));
    const image = document.createElement("canvas");
    image.width = image.height = 4 * unit;
    const ctx = image.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = ctx.lineJoin = "round";
    const t = floor(opening.length / columns) * sampleStep;
    field(ctx, k, [2 * unit, 2 * unit], unit, .13 + .87 * t, 1, light || multi || smallGates, false, seat);
    opening.push(image);
  }
  let lastSocket, shade, echo, warming = 0, firstFrame = true;
  function draw(c, progress, bits, foreground, hand, sharedSockets, light = low, drift = 0, lift) {
    // 创建场景时刚量过头像位置，首帧不在插入画布后立即强制刷新页面布局。
    const track = !firstFrame;
    firstFrame = false;
    // 跳过开场或重连时，每帧只算一小段星云。时间刻盘和现实立绘也在飞行期间准备。
    if (cloudRows < cloudSize) warmStoneMist();
    if (k === 0) {
      warmRay();
      if (!n) warmFragments();
    }
    if (track && k === 2 && progress < .45 && warming < seats.length) {
      const seat = seats[warming++];
      seat.image = portraitOf(seat.node);
    }
    if (k === 3 && !n && !light && !multi && warming < 3 && progress > .04) dial(warming++, false);
    const landed = progress >= .45;
    const z = !reduced ? progress : n ? (unlock ? .615 : .31) : (landed ? .56 : .33);
    if (!n && !reduced && !landed && z < .38) prepareOpening(z, light);
    // 飞行时跟随立绘，命中后锁定这次的手套和落点，避免换位、改牌或血量变化触发同步布局。
    if (track && !n && !landed) {
      const rect = portraitBox(p);
      if (rect) { center[0] = handX(rect.x); center[1] = handY(rect.y); }
    }
    const charge = ease(.015, n ? .28 : .19, z), fire = ease(.32, .67, z);
    const origin = n ? [center[0], center[1] + (1 - charge) * size * .016]
      : [center[0] - handSize * .032, center[1] - charge * handSize * .019];
    const handAlpha = lift ?? (n ? 1 : reduced ? landed ? .78 : 1 : ease(.82, .54, z));
    const handZoom = handSize * (1 + .049 * sin(charge * PI) - fire * (n ? .14 : .1));
    const pose = reduced ? .73 : .065 + .66 * ease(0, n ? .405 : .34, z) + .16 * ease(.39, .8, z);
    const arrival = acquiring ? ease(.27, .65, z) : 1;
    let socket = (!foreground && sharedSockets?.[k]) || lastSocket || origin;
    c.save();
    c.lineCap = "round"; c.lineJoin = "round";
    const alpha = c.globalAlpha;
    if (foreground) {
      if (handAlpha > 0) {
        if (!n) {
          // 只在手套背后压暗立绘，收拳时指缝和腕甲两侧不会透出人脸。
          c.save();
          c.globalCompositeOperation = "source-over";
          c.globalAlpha = alpha * handAlpha;
          c.translate(...center);
          c.scale(handSize * .405, handSize * .525);
          if (!shade) {
            shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
            shade.addColorStop(0, "#0b0717");
            shade.addColorStop(.56, "#0b0717fc");
            shade.addColorStop(.79, "#0b071797");
            shade.addColorStop(1, "#0b071700");
          }
          c.fillStyle = shade;
          c.fillRect(-1, -1, 2, 2);
          c.restore();
        }
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = alpha * handAlpha * (.43 + .54 * charge);
        // 抬手开始时复用空闲阶段预绘的光环，极淡的帧只绘制手套本身。
        if (c.globalAlpha >= .01) {
          if (!n && z < .06 && (mobile || !track) && bits === (1 << k) && openingHalos[k]) {
            c.drawImage(openingHalos[k], origin[0] - 2*radius, origin[1] - 2*radius, 4*radius, 4*radius);
          } else drawAura(c, origin, z, bits, light);
        }
        c.globalAlpha = alpha * handAlpha;
        c.globalCompositeOperation = "source-over";
        const empty = acquiring && arrival < .88 ? 1 << k : 0;
        const points = hand(origin[0], origin[1], handZoom, pose, bits & ~empty, empty);
        socket = lastSocket = points[k];
        c.globalCompositeOperation = "lighter";
        const energy = (.64 + .36 * bell(z - .36, .105)) * charge * arrival * (lift ?? 1);
        for (let j = 0; j < 6; j++) if (bits & ~empty & 1 << j) {
          const [x, y] = points[j];
          const r = handZoom * (j === 4 ? .111 : .065);
          glint(c, x, y, r * 1.45, r * 1.38, hue[j], energy * .55);
          flare(c, x - r * .18, y - r * .2, r * 1.51, j, energy * .78);
          if (j === 0 && bits === 1 && !reduced && arrival >= .95) {
            c.save(); c.translate(x, y); c.scale(r, r);
            for (let i = 0; i < (light ? 2 : 4); i++) {
              const a = i * PI / 2 + z * 3;
              arcs(c, 0, [0, 0], polar(1.38 + .57 * sin(i * 2 + 25 * z), a), i, z, .77, .023, charge * .83);
            }
            c.restore();
          }
        }
        if (acquiring) {
          const x = (1 - arrival) * origin[0] + arrival * socket[0];
          const y = (1 - arrival) * (origin[1] - radius * .32) + arrival * socket[1] - sin(arrival * PI) * radius * .32;
          const s = radius * (.41 - .32 * arrival);
          crystal(c, k, x, y, s, min(z * 1.52, 1), 1 - ease(.76, 1, arrival));
          glint(c, ...socket, radius * .8, radius * .8, tint, bell(z - .64, .11));
        }
        if (n && z > .56) {
          const u = ease(.56, 1, z);
          arc(c, ...socket, radius * u, tint, 2 * (1 - u), 1 - u);
        }
        c.globalAlpha = alpha;
      }
    }
    if (!n && z > .17) {
      c.globalCompositeOperation = "lighter";
      const t = ramp(.45, 1, z);
      if (landed) echo ??= k === 0 && light && !foreground;
      const flight = landed ? .41 + .59 * ramp(.45, echo ? .535 : .69, z) : .41 * ramp(.17, .45, z);
      const visible = landed && t < .995;
      const phaseTime = .13 + .87 * t, fade = ease(1, .86, t);
      const index = Math.round(t / sampleStep) * columns;
      if (landed && opening.length && index >= opening.length) opening.length = 0;
      const shared = visible && multi && k === 4 && !opening[index] ? eyes(phaseTime) : null;
      const bounce = reduced ? 1 : 1 - .36 * (1 - ramp(0, .16, t)) ** 2 + .068 * bell(t - .16, .08);
      for (let i = 0; i < seats.length; i++) {
        const seat = seats[i];
        const { r, node, phase } = seat;
        // Space keeps the two original gates in place while the players swap seats.
        if (track && k !== 1 && !landed && node?.isConnected) {
          const b = portraitBox(node);
          if (b) { seat.x = b.x; seat.y = b.y; }
        }
        const dest = [seat.x, seat.y];
        if (!reduced && node !== p) aim(c, k, socket, dest, r, flight, light || multi, phase, false, drift);
        if (visible) {
          const R = r * bounce;
          const tile = opening[index + (common ? 0 : i)];
          if (echo) {
            // 连续命中时，前一道保留电弧、光核和扩散环，避免碎屑叠满角色牌。
            c.save();
            c.globalAlpha *= fade;
            c.translate(...dest); c.scale(R, R);
            glint(c, 0, 0, 1.38, 1.32, hue[0], 1 - t);
            const front = .31 + 1.08 * ease(0, .58, t);
            for (let i = 0; i < 5; i++) ray(c, i, phaseTime, i * TAU / 5 + .35, .04, front, 1 - t);
            arc(c, 0, 0, front, hue[0], .043, (1 - t) * .78);
            arc(c, 0, 0, front * 1.04, hot[0], .011, 1 - t);
            c.restore();
          } else if (tile || shared) {
            const half = tile ? 2 * R : 1.5 * R;
            c.save();
            c.globalAlpha *= fade;
            c.globalCompositeOperation = "source-over";
            c.translate(seat.x, seat.y);
            if (pair && seat.sign !== seats[0].sign) c.scale(-1, 1);
            c.drawImage(tile || shared, -2 * R, -half, 4 * R, 2 * half);
            c.restore();
          } else field(c, k, dest, R, phaseTime, fade, light || multi || smallGates, false, seat);
          flash(c, seat.x, seat.y, reduced ? r : r * (1 + .38 * ramp(0, .16, t)), reduced ? .32 : 1 - ease(0, .215, t));
          if (!reduced && k === 0 && t < .33) {
            const u = 1 - (1 - t / .33) ** 2;
            arc(c, ...dest, r * (.12 + u * 1.21), hot[k], 2.6 - u * 2, 1 - u);
          }
        }
      }
      if (k === 1 && seats.length === 2 && !reduced && z > .47) {
        const [a, b] = seats;
        aim(c, k, [a.x, a.y], [b.x, b.y], min(a.r, b.r), ramp(.47, .92, z), light, .73, true);
      }
    }
    c.restore();
  }
  draw.center = center;
  draw.handSize = handSize;
  return draw;
}

// 与实战共用纹理。每次只准备一小块，先准备首轮会用到的紫电。
createStoneScene.prime = function* (c, low = false, handheld = false) {
  warmFragments();
  yield;
  while (rays.length < 8) {
    warmRay();
    yield;
  }
  while (cloudRows < cloudSize) {
    warmStoneMist(8);
    yield;
  }
  // 实战的常规刻盘是 768 像素。只预绘低配刻盘会让前三个飞行帧临时创建高清刻盘。
  for (let i = 0; i < 3; i++) {
    dial(i, true);
    yield;
    if (!low) {
      dial(i, false);
      yield;
    }
  }
  // 在小画布上分批走完六种光环、飞行与落点路径。只使用几何尺寸，不读取角色或播放声音。
  c.lineCap = c.lineJoin = "round";
  const seat = { width: 72, height: 96, r: 54, sign: 1 };
  for (let k = 0; k < 6; k++) {
    cloud(k);
    for (const color of [hue[k], hot[k], deep[k], white]) glint(c, 0, 0, 20, 20, color);
    if (handheld && !openingHalos[k]) {
      // 复用现有的空闲时段。六张透明小图共 1.5 MiB，不持有玩家或手牌引用。
      const image = document.createElement("canvas");
      image.width = image.height = 256;
      const ctx = image.getContext("2d");
      ctx.lineCap = ctx.lineJoin = "round";
      aura(ctx, k, [128, 128], 64, .016, 1 << k, low, false);
      c.drawImage(image, -128, -128);
      openingHalos[k] = image;
    } else aura(c, k, [0, 0], 54, .32, 1 << k, low, false);
    yield;
    c.clearRect(-128, -128, 256, 256);
    aim(c, k, [-85, 45], [80, -35], 42, .35, low);
    yield;
    field(c, k, [0, 0], seat.r, .3, 1, low, false, seat);
    yield;
  }
};
