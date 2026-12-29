import { createTitanAsh } from "./miebaAsh.js";
import { createStoneScene, warmStoneMist } from "./miebaStones.js";

// All distances are in CSS pixels. The same drawing routines render the equipment cards.
const colors = ["#b058ff", "#239aff", "#ff2544", "#30f996", "#ffdc38", "#ff812e"];
const stoneNames = ["力量", "空间", "现实", "时间", "心灵", "灵魂"];
const tau = Math.PI * 2,
  sin = Math.sin,
  cos = Math.cos,
  clamp = x => Math.max(0, Math.min(1, x));
function circle(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, Math.max(.01, r), 0, tau);
  c.fillStyle = fill;
  c.fill();
}
const halos = new Map();
function glow(c, x, y, r, col, a = 1) {
  const alpha = c.globalAlpha;
  if (alpha * a < .002 || r <= 0) return;
  let img = halos.get(col);
  if (!img) {
    img = document.createElement("canvas");
    img.width = img.height = 128;
    const b = img.getContext("2d");
    const g = b.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col);
    g.addColorStop(.24, col + "88");
    g.addColorStop(1, col + "00");
    b.fillStyle = g;
    b.fillRect(0, 0, 128, 128);
    halos.set(col, img);
  }
  c.globalAlpha = alpha * a;
  c.drawImage(img, x - r, y - r, 2 * r, 2 * r);
  c.globalAlpha = alpha;
}
function path(c, pts, fill, stroke, w = 1, close = true) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  if (close) c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
function metal(c, x, y, X, Y, cold = false) {
  const g = c.createLinearGradient(x, y, X, Y);
  (cold ? ["#202035", "#667086", "#f5f6ff", "#7d869e", "#252941", "#bcc4db", "#49566f"] : ["#422215", "#c88332", "#fff0ac", "#bd7d27", "#6b3818", "#f5c764", "#754123"]).forEach((s, i) => g.addColorStop([0, .16, .27, .4, .65, .87, 1][i], s));
  return g;
}
const facets = new Map();
function stone(c, x, y, r, col, dim = false) {
  const key = dim ? col + ":dim" : col;
  let img = facets.get(key);
  if (!img) {
    img = document.createElement("canvas");
    img.width = img.height = 288;
    const b = img.getContext("2d");
    b.lineJoin = "round";
    if (dim) b.globalAlpha = .62;
    paintStone(b, 144, 144, 48, col);
    facets.set(key, img);
  }
  c.drawImage(img, x - r * 3, y - r * 3, r * 6, r * 6);
}
function paintStone(c, x, y, r, col) {
  c.save();
  c.translate(x, y);
  c.scale(.81, 1);
  glow(c, 0, 0, 3 * r, col, .6);
  const points = (s, a) => Array.from({
    length: 8
  }, (_, j) => [cos(j * tau / 8 + a) * r * s, sin(j * tau / 8 + a) * r * s]);
  const A = points(1, .39),
    B = points(.61, .15);
  path(c, A.flat(), col, "#fff9dd", r * .04);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    path(c, [...A[i], ...A[j], ...B[j]], i > 3 ? "#ffffff77" : "#0f032566");
    path(c, [...A[i], ...B[i], ...B[j]], i % 2 ? "#ffffff40" : "#08031750");
  }
  const core = c.createRadialGradient(-r*.13,-r*.21,1,0,0,r*.8);
  core.addColorStop(0,"#ffffffbd");
  core.addColorStop(.38,col + "ae");
  core.addColorStop(1,"#1b0d33b8");
  path(c, B.flat(), core, "#ffffff99", r * .024);
  glow(c, -.25 * r, -.36 * r, .49 * r, "#ffffff", .92);
  c.rotate(-.41);
  for (const [u,v,w,h,ink] of [[-.05,-.6,.38,.078,"#fffef1c9"],[-.1,.71,.3,.042,"#fffcdfbb"]]) {
    c.beginPath();
    c.ellipse(u*r,v*r,w*r,h*r,0,0,tau);
    c.fillStyle = ink;
    c.fill();
  }
  c.restore();
}
// 暴君双刃刀。两端错锋，坐标原点在握把。淬色、刻线和铆钉只在第一次锻出刀面时绘制。
const bladeOutline = "M29 -15 L40 -25 L61 -30 L139 -12 L157 -6 L174 19 L58 24 L39 15 L29 13Z";
const bladeSpine = "M40 -21 L61 -28 L137 -11 L157 -5 L166 9 L81 -7 L53 -6Z";
let forgedBlade;
function forgeBlade() {
  if (forgedBlade) return forgedBlade;
  const img = document.createElement("canvas");
  img.width = 1080;
  img.height = 228;
  const c = img.getContext("2d");
  if (!c) return;
  c.setTransform(3, 0, 0, 3, 540, 114);
  c.lineJoin = "round";
  const ink = "#090c19", brass = "#b57533", gold = "#ffe39c";
  const ridge = band(c, 0,-26,0,24,["#351e19","#ffa949","#fff4b3","#a76224","#572c18","#915322","#ffdb79","#5d3518"]);
  const steel = band(c, 36,-25,171,15,["#0d1730","#8795b3","#384668","#111c35","#637594","#eafbff","#788db4","#313a53","#98aacc"]);
  const blade = band(c, 45,13,169,-7,["#536181","#181e38","#344460","#c0d2e2","#4e627d","#253043","#0b152c","#63819f","#d4f2ff"]);
  const bevel = band(c, 44,20,165,4,["#9baebf","#f6fafc","#8eabc3","#41506b","#8babbf","#e7ffff","#708da8","#566785","#f2ffff"]);
  const grip = band(c, 0,-9,0,9,["#060816","#596681","#211f36","#553946","#211526","#120e18","#58321d"]);
  emboss(c,"M-42 -8 H42 V8 H-42Z",grip,ink,1.5);
  for (let side = 0; side < 2; side++, c.rotate(Math.PI)) {
    for (let j=0; j<5; j++) {
      const x = 11 + j*4.6;
      path(c,[x-2,-8,x+2,-8,x+5,8,x+1,8],grip,ink,.85);
      path(c,[x-1,-7,x+1,-7,x+3.5,7],j%2?"#ffc971":"#9c8667");
    }
    emboss(c,bladeOutline,steel,ink,2.45);
    // 一整道外刃，分明面、暗面和刃线。刀背与切削面的倒角方向相反。
    emboss(c,"M40 12 L60 15 L169 13 L174 19 L58 24 L39 15Z",bevel,ink,.75);
    emboss(c,"M49 18 L59 22 L172 17 L174 19 L58 24Z","#e4fbff");
    emboss(c,"M63 20 L122 18 L102 19.8Z M145 17 L169 15 L164 17Z","#ffffff");
    emboss(c,bladeSpine,blade,"#121629",1.1);
    emboss(c,"M41 -22 L61 -30 L139 -12 L157 -6 L159 -3 L61 -27Z",bevel);
    emboss(c,"M60 -29 L82 -24 L69 -26Z M137 -12 L157 -6 L173 17 L159 -1Z","#e4efff");
    emboss(c,"M59 -25 L133 -9 L153 0 L101 -10 L60 -17Z","#0b1227b8");
    emboss(c,"M63 -23 L132 -8 L68 -19Z",brass);
    emboss(c,"M75 -20 L128 -9 L115 -10Z",gold);
    emboss(c,"M45 -14 L63 -13 L150 1 L166 11 L62 13 L51 8Z",steel,"#0a0d1d",1);
    emboss(c,"M50 -9 L64 -10 L147 3 L159 9 L66 8 L51 3Z",ink);
    emboss(c,"M50 -8 L67 -8 L149 5 L66 1 L49 2Z",ridge);
    emboss(c,"M54 -6 L67 -7 L139 4 L71 -3Z","#fff2c4");
    emboss(c,"M70 2 L143 6 L81 5Z","#364364");
    emboss(c,"M66 8 L154 9 L89 10Z","#d8eeff");
    emboss(c,"M55 13 L166 12 L66 16Z","#030c25");
    // 压花和打磨痕均为固定纹样，转动时不会跳动。
    for (let i=0;i<7;i++) {
      const x=71+4*i,y=-19+i*.86;
      path(c,[x,y,x+1.6,y+.36,x+4.8,y+5.4,x+3.5,y+5.1],"#aabbdb97");
    }
    for (let i=0;i<17;i++) {
      const x=66+(31*i)%92, y=15+(7*i)%6-(x-68)*.029;
      path(c,[x,y,x+1.7,y-2.8,x+.6,y+.1],i%4?"#15233e80":"#fffdeec4");
    }
    // 咬合式护手、两层金箍和沉头铆钉。
    emboss(c,"M24 -11 L31 -18 L44 -24 L61 -30 L57 -16 L73 1 L59 22 L39 16 L25 10Z",ridge,"#150e12",1.6);
    emboss(c,"M31 -15 L55 -25 L50 -15 L62 0 L52 15 L32 10Z",ink,"#ffe19a",.8);
    emboss(c,"M33 -12 L51 -20 L47 -13 L56 0 L47 12 L34 9Z",steel);
    emboss(c,"M30 -12 L46 0 L30 12 L24 6 L24 -6Z",ridge,ink,1.1);
    emboss(c,"M39 -23 L60 -30 L56 -24 L44 -21Z M51 16 L73 1 L59 22Z","#ffe9a9");
    emboss(c,"M56 -16 L73 1 L62 -5Z M57 20 L71 2 L66 13Z","#7b451d");
    emboss(c,"M23 -11 H28 L32 -8 V8 L28 11 H23Z",ridge,ink,1);
    emboss(c,"M28 -10 V9 M32 -8 V8",null,"#fff4cb",.9);
    for (const sign of [-1,1]) {
      const x=42, y=sign*9;
      circle(c,x,y,2.65,ink);
      circle(c,x,y,1.94,brass);
      circle(c,x-.4,y-.7,1.1,"#fff3cc");
    }
    emboss(c,"M46 0 L52 -5 L58 0 L52 5Z","#100c1b",gold,.9);
    emboss(c,"M47 0 L52 -3 L56 0 L52 3Z","#855aff");
    emboss(c,"M48 0 L52 -2 L54 0Z","#f4e9ff");
  }
  const oct = "M-13 0 L-8 -10 L0 -13 L8 -10 L13 0 L8 10 L0 13 L-8 10Z";
  emboss(c,oct,ridge,ink,1.5);
  emboss(c,"M-10 0 L-6 -8 L0 -10 L6 -8 L10 0 L6 8 L0 10 L-6 8Z","#1b1031","#ffe9b3",.65);
  stone(c,0,0,8.1,colors[0]);
  forgedBlade = img;
  return img;
}

// 刀面绕长轴翻转，整把刀在倾斜的旋转平面内回旋。刃尖、投影侧面和尾迹使用相同的基向量。
function bladeBasis(out, spin, tilt, roll) {
  const u=cos(spin), v=sin(spin), a=cos(tilt), b=sin(tilt), f=cos(roll), g=sin(roll);
  out.xx=u; out.xy=v*a;
  out.yx=-v*f; out.yy=u*f*a-g*b;
  out.zx=v*g; out.zy=-u*g*a-f*b;
  out.normal=f*a-u*g*b;
  return out;
}
function edgeSpark(c,x,y,r,amount,color) {
  if (amount<.015) return;
  c.save();
  c.globalAlpha*=amount;
  c.translate(x,y);
  glow(c,0,0,r*.95,color,.8);
  c.scale(r,r);
  path(c,[-1,0,-.12,-.044,0,-.52,.12,-.044,1,0,.12,.044,0,.52,-.12,.044],"#fff8df");
  c.restore();
}
function drawBlade(c,b,time,detail) {
  const img=forgeBlade();
  if (!img) return;
  const face=b.normal, dx=b.zx*4, dy=b.zy*4;
  c.save();
  c.globalCompositeOperation="source-over";
  c.lineJoin="round";
  if (Math.abs(face)<.97) {
    // 以刀脊实体厚度挤出暗侧，翻到窄面仍有重量。
    c.save();
    c.transform(b.xx,b.xy,b.yx,b.yy,-dx,-dy);
    for (let i=0;i<2;i++,c.rotate(Math.PI)) emboss(c,bladeOutline,"#0c0e1c","#15101c",2.3);
    c.restore();
    c.save();
    c.transform(b.xx,b.xy,b.zx,b.zy,0,0);
    for (let i=0;i<2;i++,c.rotate(Math.PI)) {
      emboss(c,"M0 -7 H39 L170 -3 V3 L36 8 H0Z","#322332","#090919",1.5);
      emboss(c,"M29 -6 L168 -3 L133 0 L28 4Z","#927654");
    }
    c.restore();
  }
  c.transform(b.xx,b.xy,b.yx,b.yy,dx,dy);
  c.drawImage(img,-180,-38,360,76);
  const shine=clamp(.7+face*.23);
  c.globalCompositeOperation="lighter";
  glow(c,0,0,32,"#8a40ff",.46);
  for (let i=0;i<2;i++,c.rotate(Math.PI)) {
    // 镜光的位置由翻面角度决定，沿两个反向的刃口扫过。
    const u=.5+.5*sin(time+i*Math.PI+.68*b.yx);
    const x=60+104*u;
    if (detail) {
      const gloss=band(c,x-24,-7,x+20,12,["#bddeff00","#d5f3ff17","#fcffff9e","#ffeed422","#d4e6ff00"]);
      const opacity=c.globalAlpha;
      c.globalAlpha=opacity*shine;
      emboss(c,bladeOutline,gloss);
      c.globalAlpha=opacity;
    }
    const y=23.5-(x-58)*.042;
    path(c,[Math.max(57,x-32),y+1.3,x-2,y-1.6,Math.min(x+17,173),y-.67,x+3,y+.4],"#eefaff");
    edgeSpark(c,x,y,11+7*u,.28+.45*u,"#c1f0ff");
    edgeSpark(c,173,18,20,.12+.66*u**3,"#ffad47");
  }
  c.restore();
}
// 抵消或免伤先形成冷色护面。预切成十二片，第一刃震开接缝，回刃再沿各自的惯性击飞。
let brokenWard;
function forgeWard() {
  if (brokenWard) return brokenWard;
  const img=document.createElement("canvas");
  img.width=img.height=368;
  const c=img.getContext("2d");
  if (!c) return;
  c.setTransform(2,0,0,2,184,184);
  c.lineJoin="round";
  const field="M0 -78 L31 -63 L68 -55 L66 -9 Q62 43 0 80 Q-62 43 -66 -9 L-68 -55 L-31 -63Z";
  const steel=band(c,-61,-46,68,19,["#f1faff","#627fc4","#191a39","#c6edff","#7791cf","#f2ffff","#5564a3"]);
  const blue=band(c,-64,-10,66,18,["#293782","#5ea8df","#132453","#14214b","#415595","#1c2758","#0b1437"]);
  const deep="#0a1029";
  emboss(c,field,steel,deep,4.5);
  emboss(c,field,null,"#b4eeff",1.6);
  c.save();
  c.scale(.9,.91);
  emboss(c,field,blue,deep,3.1);
  emboss(c,field,null,"#87ddff",.86);
  c.restore();
  for (let i=0;i<2;i++) {
    c.save();
    if (i) c.scale(-1,1);
    emboss(c,"M0 -65 L29 -51 L54 -45 L20 -12 L0 0Z",i?"#0b123a95":"#cfeaff41");
    emboss(c,"M53 -44 L51 -10 Q48 23 6 55 L21 4Z",i?"#cfeaff21":"#08134286");
    emboss(c,"M6 -53 L37 -40 L13 -26 L30 -40Z",steel);
    emboss(c,"M48 -26 L44 3 L29 16 L35 0Z M19 31 L31 18 L24 32 L4 52Z","#94ecff98");
    emboss(c,"M62 -49 L36 -55 L6 -70 M59 -18 Q60 23 9 62",null,"#e3f7ff",1.15);
    emboss(c,"M7 -2 L49 -38 L30 3 L10 28 L26 -6Z","#090e27","#b3edff",1.7);
    emboss(c,"M13 -1 L42 -29 L30 -8 L26 -11Z",steel);
    circle(c,51,-42,2.45,"#99eeff");
    c.restore();
  }
  emboss(c,"M0 -57 L5 -37 L0 -29 L-5 -37Z M0 67 L4 43 L0 35 L-4 43Z",steel);
  emboss(c,"M0 -32 L22 -4 L0 36 L-22 -4Z",deep,steel,3.5);
  emboss(c,"M0 -24 L15 -3 L0 24 L-15 -3Z",blue,"#74dfff",2);
  emboss(c,"M0 -20 L11 -4 L0 -1 L-11 -4Z M0 20 L10 -2 L0 2Z","#c4fbff");
  glow(c,0,-3,47,"#4287ff",.56);
  // 一条贯通的斜裂口、两组错开的支裂。断口两侧共享折线，震开后才看见内沿。
  const seam=[-34,-88, -21,-54, -25,-47, -5,-27, -10,-19, 0,-2, 12,11, 10,26, 24,39, 19,47, 33,88];
  // 碎片共享一张图集。格间留白，缩小时不串到相邻的断口。
  const parts=[], sheet=document.createElement("canvas");
  sheet.width=1024;
  sheet.height=768;
  const g=sheet.getContext("2d");
  if (!g) return;
  function split(side,edges) {
    const ribs=edges.map(([j,...rest])=>[seam[2*j],seam[2*j+1],...rest]);
    for (let k=0;k<ribs.length-1;k++) {
      const i=parts.length, first=ribs[k], last=ribs[k+1], poly=first.slice();
      for(let j=last.length-2;j>=0;j-=2) poly.push(last[j],last[j+1]);
      for(let j=edges[k+1][0]-1;j>edges[k][0];j--) poly.push(seam[2*j],seam[2*j+1]);
      const x=poly.filter((_,j)=>!(j%2)).reduce((a,b)=>a+b,0)*2/poly.length;
      const y=poly.filter((_,j)=>j%2).reduce((a,b)=>a+b,0)*2/poly.length;
      const tx=(i%4)*256, ty=Math.floor(i/4)*256;
      g.save();
      g.setTransform(2,0,0,2,tx+128-x*2,ty+128-y*2);
      g.beginPath();
      g.rect(x-63,y-63,126,126);
      g.clip();
      path(g,poly,null); g.clip();
      g.drawImage(img,-92,-92,184,184);
      g.globalCompositeOperation="source-atop";
      path(g,poly,null,"#09234a",4.5);
      path(g,first,null,"#95eaff",3.4,false);
      path(g,seam,null,side>0?"#dffaff":"#72e6ff",4,false);
      g.restore();
      parts.push({tx,ty,x,y,side,spin:sin(i*74+2)*3.7,pace:.64+.37*sin(i*183)});
    }
  }
  split(-1,[
    [0,-82,-88], [2,-42,-43,-58,-50,-82,-45], [4,-42,-25,-53,-17,-82,-26],
    [5,-19,-5,-27,2,-42,3,-82,-5], [6,-10,16,-21,12,-41,31,-82,35],
    [8,-6,34,-13,43,-23,41,-82,75], [10,-82,88]
  ]);
  split(1,[
    [0,82,-88], [1,9,-59,24,-51,36,-55,82,-46], [3,8,-38,20,-32,44,-33,82,-45],
    [5,23,-19,35,-13,48,-19,82,-17], [6,29,7,39,13,61,3,82,6],
    [7,39,28,48,23,82,30], [10,82,88]
  ]);
  return brokenWard={img,parts,sheet};
}
function bladeWard(c,t,split,light) {
  const open=smooth((t+.21)/.17), after=t-split;
  if (!open || after>=.31) return;
  const ward=forgeWard();
  if (!ward) return;
  c.save();
  const fade=1-smooth((after-.08)/.23);
  c.globalAlpha*=open*fade;
  c.scale(.38+.62*open,.83+.17*open);
  c.globalCompositeOperation="source-over";
  glow(c,0,0,122,"#08051d",.98);
  c.globalCompositeOperation="lighter";
  glow(c,0,0,111,"#1286ff",.54);
  c.globalCompositeOperation="source-over";
  if (t<0) {
    c.drawImage(ward.img,-92,-92,184,184);
    edgeSpark(c,56,-51,26,open*.93,"#5bcfff");
  } else {
    const u=clamp(after/.315), pop=1-(1-u)**2;
    const crack=1-(1-clamp(t/.08))**3;
    for (const {tx,ty,x,y,spin,pace,side} of ward.parts) {
      const r=1+.07*crack+pop*(.78+pace*1.32), scale=1-u*u*.69;
      c.save();
      c.translate(x*r+side*(5*crack+pop*52*pace),y*r+64*u*u+spin*9*pop);
      c.rotate(spin*(.018*crack+.77*pop));
      c.scale(scale*cos(spin*pop),scale);
      c.drawImage(ward.sheet,tx,ty,256,256,-64,-64,128,128);
      c.restore();
    }
    if (!light) {
      c.globalCompositeOperation="lighter";
      glow(c,0,0,92,"#805bff",.54);
      if (after<0) {
        c.globalAlpha*=.8*crack;
        const edge="M-23 -66 L-17 -53 -20 -45 -2 -27 -5 -19 3 -4 22 -15 35 -11 52 -18 M3 -4 L9 12 8 27 22 39 16 47 25 58 M-3 1 L-21 -4 -28 2 -46 4 -65 -1";
        emboss(c,edge,null,"#5246f7",4);
        emboss(c,edge,null,"#cbdcff",1.45);
      }
    }
  }
  c.restore();
}

// 破防的刃线只有亮起、掠过和熄灭三段，不改变伤害、技能失效和下一张牌的时点。
function bladeStrike(c,t,angle,second,light) {
  if (t<-.036 || t>.36) return;
  const u=clamp(t/.34), heat=smooth((t+.036)/.052)*(1-smooth((t-.01)/.18));
  const color=second?"#ff8623":"#996cff";
  c.save();
  c.rotate(angle);
  c.globalCompositeOperation="lighter";
  if (heat>0) {
    const sweep=1-(1-clamp((t+.034)/.11))**3;
    const length=76+142*sweep;
    c.save();
    c.globalAlpha*=heat;
    c.scale(1,.12+.88*heat);
    glow(c,0,0,second?144:103,color,.65);
    c.save(); c.scale(1,.16);
    glow(c,0,0,length,color,.98);
    glow(c,0,0,length*.68,"#fff0ba",.57);
    c.restore();
    path(c,[-length,5,-24,-7,36,-9,length,-16,26,-2,-24,3],second?"#ffcc66":"#a7dcff");
    path(c,[-length,5,-12,-4,length,-16,29,-5],"#ffffff");
    edgeSpark(c,8,-5,second?74:49,.81,"#fff3ad");
    c.restore();
  }
  if (t>0 && u<1) {
    const k=1-(1-u)**2, count=light?17:42;
    c.globalAlpha*=(1-u)**1.16;
    for (let j=0;j<count;j++) {
      const a=2.4*j+.36*sin(j*31), dx=cos(a), dy=sin(a);
      const dist=(.14+k)*(132+57*sin(13*j+1)), len=(1-u)*(18+14*cos(47*j));
      const x=dx*dist, y=dy*dist+51*u*u;
      const col=j%3===0?"#fffdc0":second?"#ff9a26":"#9beaff";
      const r=1.7+.89*cos(j*9);
      path(c,[x+dx*r,y+dy*r,x+dy*r*.57,y-dx*r*.57,x-dx*len,y-dy*len,x-dy*r*.57,y+dx*r*.57],col);
      if (!light && j%4===2) glow(c,x,y,10,col,.89);
      if (!light && j%7===0) edgeSpark(c,x,y,7+5*sin(j),.85,col);
    }
  }
  c.restore();
}

// 一把刀按结算给出的最终目标依次穿行。单目标用正反两刃，群体只保留一条往返路线。
const gearDuration = 1250;
function bladeFlight(p, points, w, h, reduced, captionAt, synced) {
  const [sx,sy]=pos(p);
  const R=Math.min(182,.216*Math.min(w,h)), single=points.length===1;
  const stops=[], hits=[];
  let ox=sx,oy=sy;
  if (Math.hypot(sx-points[0][0],sy-points[0][1])<R*.6) {
    ox+=R*(sx>w*.5?-1.68:1.68);
    oy+=R*(sy>h*.5?-.7:.7);
  }
  function add(x,y,t,angle,delay) {
    stops.push({x,y,t,angle,delay});
  }
  for(let j=0;j<points.length;j++) {
    const [x,y]=points[j];
    const [px,py]=j?points[j-1]:[ox,oy];
    const aim=Math.atan2(y-py,x-px);
    const t=single ? .326 :.235+.455*j/(points.length-1);
    const phi=aim-.32;
    let angle=phi-.085;
    if (j===0) add(ox,oy,0,angle-Math.PI*1.84,.018);
    else {
      const prev=stops[j].angle;
      angle+=Math.PI*Math.ceil((prev+Math.min(1.72,6/points.length)-angle)/Math.PI);
    }
    add(x-.91*R*cos(phi),y-.91*R*sin(phi),t,angle,Math.min(.031,.072/points.length));
    hits.push({x,y,t,aim});
    if (single) add(x-.86*R*cos(aim+.32),y-.86*R*sin(aim+.32),.56,angle+Math.PI+.64,.03);
  }
  add(ox,oy,.983,stops[stops.length-1].angle+Math.PI*1.89,0);
  // 与刀尖方向相切的曲线。相邻落点的连线不一定水平，回程走另一侧。
  for (let i=0;i<stops.length-1;i++) {
    const a=stops[i], b=stops[i+1], dx=b.x-a.x, dy=b.y-a.y;
    const length=Math.hypot(dx,dy)||1;
    const bow=Math.min(length*.255,R*(i===0||i===stops.length-2 ? .88 :.44));
    a.arcX=-dy/length*bow;
    a.arcY=dx/length*bow;
  }
  function sample(t,out) {
    let j=0;
    while (j+2<stops.length&&t>stops[j+1].t) j++;
    const a=stops[j], b=stops[j+1], u=clamp((t-a.t-a.delay)/(b.t-a.t-a.delay));
    const s=smooth(u), v=.34*u+.66*s, bend=sin(Math.PI*v);
    const open=smooth(t/.135)*(1-smooth((t-.807)/.176));
    const end=b.t>.9;
    const tilt=.32+bend*(end ? .42 : .46);
    const spin=a.angle+(b.angle-a.angle)*v;
    const roll=-.08+sin(spin*1.7)*.178+(end?-.38:.42)*bend;
    bladeBasis(out,spin,tilt,roll);
    out.x=a.x+(b.x-a.x)*s+a.arcX*bend;
    out.y=a.y+(b.y-a.y)*s+a.arcY*bend;
    out.size=R*(.4+.716*open+.067*bend)/174;
    out.energy=open*(.65+.35*bend);
    return out;
  }
  // 屏幕上的两道亮弧直接取自刀尖的历史姿态；慢帧也按原时刻采样，不让残影断成直线。
  const sweep=Array.from({length:29},()=>({}));
  function trail(c,t,light) {
    const n=light?16:28, life=.112;
    for(let j=0;j<=n;j++) sample(Math.max(0,t-life*j/n),sweep[j]);
    const head=sweep[0];
    if (head.energy<.045) return head;
    c.save();
    c.globalCompositeOperation="lighter";
    for (const sign of [1,-1]) {
      for (let j=0;j<=n;j++) {
        const s=sweep[j], scale=sign*s.size;
        s.dx=(173*s.xx+18*s.yx)*scale;
        s.dy=(173*s.xy+18*s.yy)*scale;
        s.tx=s.x+s.dx+s.zx*4*s.size;
        s.ty=s.y+s.dy+s.zy*4*s.size;
        s.taper=(1-j/n)**1.38;
      }
      // 沿实际曲线取中点，避免急转处出现折线。内层较宽，外沿只留一线白光。
      function border(offset,width,reverse) {
        let x,y;
        for(let i=0;i<=n;i++) {
          const s=sweep[reverse?n-i:i], r=offset-width*s.taper;
          const X=s.tx+s.dx*r, Y=s.ty+s.dy*r;
          if (!i) c.lineTo(X,Y);
          else c.quadraticCurveTo(x,y,(x+X)*.5,(y+Y)*.5);
          x=X; y=Y;
        }
        c.lineTo(x,y);
      }
      function strip(offset,width,color,alpha) {
        c.globalAlpha=alpha*head.energy;
        c.beginPath();
        border(offset,width,false);
        border(offset,0,true);
        c.closePath();
        c.fillStyle=color; c.fill();
      }
      const hot=sign===1, tail=sweep[n];
      const fire=hot?"#ff8622":"#9651ff", edge=hot?"#fff3a2":"#ede2ff";
      const flux=band(c,head.tx,head.ty,tail.tx,tail.ty,hot
        ? ["#fff394","#ff9f20","#ff640cce","#ff4a0663","#ff3c0500"]
        : ["#bfbeff","#a674ff","#7846ffce","#5310ee78","#620bff00"]);
      if (!light) strip(.017,.66,flux,.12);
      strip(.005,.34,flux,.28);
      strip(.016,.144,flux,.51);
      strip(.011,.06,flux,.76);
      strip(.008,.017,edge,.99);
      if(!light) {
        strip(.06,.009,flux,.96);
        strip(-.162,.012,flux,.99);
        strip(-.225,.006,edge,.62);
        for(let j=1;j<n;j+=3) {
          const s=sweep[j];
          c.globalAlpha=s.taper*.54*head.energy;
          glow(c,s.tx,s.ty,R*.37,fire);
        }
      }
      // 碎屑沿历史抛出点脱离，每一粒都有确定的出生时刻。
      for(let i=0;i<(light?7:18);i++) {
        const age=(t/life+i*.61803)%1, at=age*n, j=Math.floor(at);
        const a=sweep[j], b=sweep[j+1];
        const spread=(.056+.19*age)*sin(73*i+sign);
        const x=a.tx+(b.tx-a.tx)*(at-j)+spread*a.dx;
        const y=a.ty+(b.ty-a.ty)*(at-j)+spread*a.dy+age*age*R*.073;
        c.globalAlpha=head.energy*(1-age)**.86;
        const size=R*(.006+.0032*cos(i*17));
        circle(c,x,y,size,i%3?edge:fire);
        if(!light && i%3===0) glow(c,x,y,5.6*size,fire,.86);
      }
    }
    c.restore();
    return head;
  }
  // 每个结算目标单独记时，同一帧受伤也只画一把刀。无结算信号的预览仍按原轨迹播放。
  let landed=false;
  if (synced) paint.land=(index,now)=>{
    const hit=hits[index];
    hit.at=now;
    if (landed) return;
    landed=true;
    return reduced ? .12 : hit.t+.012;
  };
  function paint(c,z,light,now) {
    light ||= hits.length>3;
    // 尚在询问或免伤时只接近目标。收到信号后，首帧直接取刀尖接触盾面的姿态。
    const pending=synced&&!landed;
    if (pending && reduced) return;
    // 减少动态效果时只展示破盾定姿，中心留在实际的结算目标上。
    let t=z;
    if (pending) t=(hits[0].t-.04)*(1-(1-z)**3);
    else if (reduced) t=single ? .596 : hits[0].t+.024;
    c.save();
    c.globalCompositeOperation="source-over";
    for (const hit of hits) {
      let age=t-hit.t;
      if (synced && hit.at==null) age=Math.min(-.04,age);
      else if (reduced && !single) age=.03;
      else if (synced && !single) age=.012+(now-hit.at)/gearDuration;
      hit.age=age;
      if (age<-.21 || age>(single ? .56 :.32)) continue;
      c.save(); c.translate(hit.x,hit.y); c.scale(R/124,R/124);
      c.rotate(.11*sin(hit.aim));
      bladeWard(c,age,single ? .234 :0,light);
      c.restore();
    }
    const b=trail(c,t,light);
    if (t<.983) {
      c.save();
      c.translate(b.x,b.y);
      c.scale(b.size,b.size);
      c.globalAlpha*=smooth(t/.064)*(1-smooth((t-.89)/.093));
      glow(c,0,0,167,"#10081e",.59);
      drawBlade(c,b,t*17,!light);
      c.restore();
    }
    for (const hit of hits) {
      const dt=hit.age;
      if(dt<-.04||dt>(single ? .6 :.36)) continue;
      c.save();
      c.translate(hit.x,hit.y);
      c.scale(R/127,R/127);
      bladeStrike(c,dt,hit.aim+1.13,!single,light);
      if(single) bladeStrike(c,dt-.234,hit.aim+1.97,true,light);
      c.restore();
    }
    c.restore();
  }
  // 只清理路线、刀尖和碎片可达的区域。字幕仍按原来的视口中心定位。
  let left=w, top=h, right=0, bottom=0;
  function cover(x,y,rx,ry=rx) {
    left=Math.min(left,x-rx); top=Math.min(top,y-ry);
    right=Math.max(right,x+rx); bottom=Math.max(bottom,y+ry);
  }
  for (const hit of hits) cover(hit.x,hit.y,2.28*R);
  for (let i=0;i<stops.length-1;i++) {
    const a=stops[i], b=stops[i+1];
    for(const pt of [a,b]) {
      cover(pt.x,pt.y,R*1.53);
      cover(pt.x+a.arcX,pt.y+a.arcY,R*1.53);
    }
  }
  if(captionAt) cover(w/2,h*captionAt,246,70);
  const x=Math.max(0,Math.min(w-1,Math.floor(left))), y=Math.max(0,Math.min(h-1,Math.floor(top)));
  paint.bounds={x,y,width:Math.max(1,Math.min(w,Math.ceil(right))-x),height:Math.max(1,Math.min(h,Math.ceil(bottom))-y)};
  return paint;
}

// 天力亮相与回收用同一把刀，握把朝向落位点，刃面展开时扫过一次高光。
function showBlade(c, x, y, size, angle, t, solo, light) {
  c.save();
  c.translate(x,y);
  const scale=size*(solo?1.39:1.09)/360;
  c.scale(scale,scale);
  const lean=1-smooth(t/.37);
  const leave=smooth((t-.58)/.4);
  const b=bladeBasis({},angle-.76+(solo?1.21:-.59)*lean+leave*(solo?Math.PI:0),.16+.44*lean,.54*lean-.17*sin(t*9));
  // 入场时有两道与刀尖对应的断金弧。收回装备时，光环跟着刀身一同缩回。
  c.globalCompositeOperation="source-over";
  glow(c,0,0,208,"#120c27",.91);
  c.globalCompositeOperation="lighter";
  glow(c,0,0,170,"#5724a5",.76);
  glow(c,0,0,131,"#f39939",.32);
  c.save();
  c.rotate(t*.92-.32);
  for(let i=0;i<2;i++,c.rotate(Math.PI)) {
    ring(c,0,0,141,"#e9b87885",1.1,.21,2.76);
    ring(c,0,0,134,"#f8d28e73",1.4,.26,.79);
    ring(c,0,0,148,"#cab7ff7a",1.4,1.98,.93);
    emboss(c,"M117 0 L139 -9 L160 0 L139 9Z","#281628","#f8cb7f",1.2);
    emboss(c,"M128 0 L139 -5 L151 0 L139 5Z","#ffdb91");
    edgeSpark(c,139,0,22,.74,"#ffb34a");
    if (light) continue;
    for(let j=0;j<24;j++) {
      const a=.17+.119*j, inner=j%4===0?127:135;
      path(c,[inner*cos(a),inner*sin(a),139*cos(a),139*sin(a)],null,"#ffe5a8b0",1,false);
      const v=(j*.61+2-t*1.17)%1;
      const dist=106+67*v, px=dist*cos(a+.56*v), py=dist*sin(a+.56*v);
      circle(c,px,py,Math.max(.1,sin(Math.PI*v)*(1+.91*cos(j*14))),j%2?"#ffe2a4":"#c2a6ff");
    }
  }
  c.restore();
  if(solo) {
    c.save();
    c.rotate(-.43-.26*sin(7*t));
    c.scale(1,.32);
    ring(c,0,0,181,"#c59bff8c",1.6,3*t,4.26);
    ring(c,0,0,185,"#ffd99daf",1.3,3*t+Math.PI,2.96);
    c.restore();
  }
  drawBlade(c,b,t*7.3-1.15,!light);
  c.restore();
}

export function relic(c, k, owned = 0) {
  if (k === 0) {
    drawBlade(c, bladeBasis({}, -.74, .19, -.26), .65, true);
    return;
  }
  c.save();
  c.lineJoin = "round";
  const gold = metal(c, -90, -40, 85, 15),
    ink = "#21151c",
    hi = "#ffeab0";
  const plate = (p, f = gold) => path(c, p, f, ink, 2);
  if (k === 1) {
    plate([-70, -98, -30, -109, 0, -84, 30, -109, 70, -98, 105, -55, 77, 29, 65, 99, 0, 126, -65, 99, -77, 29, -105, -55], metal(c, -85, -80, 82, 60, true));
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      for (let j = 0; j < 6; j++) {
        let y = 8 + j * 16;
        plate([0, y + 19, 73 - j * 2, y - 10, 65 - j * 2, y + 14, 0, y + 39], metal(c, 0, y, 70, y + 23, true));
        path(c, [0, y + 18, 69 - j * 2, y - 8, 0, y + 23], gold);
      }
      plate([0, -62, 38, -116, 96, -89, 138, -39, 93, -23, 76, -57, 56, -43, 0, 0]);
      plate([0, -51, 64, -87, 72, -47, 92, -18, 74, 9, 18, 25, 0, 0], metal(c, 8, 5, 59, -68, true));
      plate([0, -38, 53, -69, 53, -52, 0, -10]);
      plate([0, -6, 87, -34, 73, -7, 0, 20]);
      plate([66, -95, 101, -83, 136, -41, 94, -52]);
      path(c, [75, -89, 100, -79, 127, -48], hi);
      plate([0, 91, 66, 64, 68, 99, 0, 126]);
      c.restore();
    }
    stone(c, 0, -10, 15, colors[1]);
  } else {
    c.scale(.96, .96);
    gauntlet(c, .16, 0, owned, 0);
  }
  c.restore();
}
const smooth = t => clamp(t) ** 2 * (3 - 2 * clamp(t));
// The shell, the dark leather gusset underneath and the two brass pivots have separate contours.
// Reuse vector outlines across frames. Only the local projection of each phalanx changes.
const stamping = new Map();
function emboss(c, d, finish, edge = null, weight = 1) {
  let form = stamping.get(d);
  if (!form) {
    form = new Path2D(d);
    stamping.set(d, form);
  }
  if (finish) {
    c.fillStyle = finish;
    c.fill(form);
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = weight;
    c.stroke(form);
  }
}
function band(c, x, y, X, Y, stops) {
  const grad = c.createLinearGradient(x, y, X, Y);
  stops.forEach((v, i) => grad.addColorStop(i / (stops.length - 1), v));
  return grad;
}
// 只缓存金属零件本身。每节手指的长度、转角、明暗和遮挡顺序仍由当帧姿势决定。
const parts = [];
function part(c, key, paint) {
  if (!parts[key]) {
    const img = document.createElement("canvas");
    img.width = 132;
    img.height = 192;
    const b = img.getContext("2d");
    b.setTransform(3, 0, 0, 3, 66, 138);
    b.lineJoin = b.lineCap = "round";
    paint(b);
    parts[key] = img;
  }
  c.drawImage(parts[key], -22, -46, 44, 64);
}
function hinge(c, x, y, a, w, curl) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(w / 36, .65 + .32 * curl);
  part(c, 0, hingeArt);
  c.restore();
}
function hingeArt(c) {
  const casing = band(c, -17, -2, 17, 0, ["#1a1018", "#764f36", "#362331", "#18141f", "#241619", "#935d2c", "#261416"]);
  emboss(c, "M-16 -4 Q-14 -11 -3 -11 Q11 -12 16 -5 L17 4 Q13 11 1 10 Q-11 10 -17 5Z", casing, "#150e15", 1.65);
  emboss(c, "M-14 -6 Q-1 -11 14 -5 M-15 -2 Q0 -7 15 -1 M-16 2 Q-1 -3 16 3", null, "#bb844b", 1.05);
  emboss(c, "M-15 -4 Q-1 -9 15 -3 M-15 0 Q0 -5 15 1", null, "#120e19", 1.5);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    emboss(c, "M12 -4 L16 -6 Q19 -3 18 3 L15 6 L12 4Z", "#b78139", "#2f1d18", 1);
    circle(c, 15.35, 0, 2.05, "#4e2721");
    circle(c, 15, -.5, 1.1, "#ffdc87");
    c.restore();
  }
}
function knuckle(c, x, y, a, w, curl) {
  const turn = smooth((curl - .21) / .79);
  if (turn < .01) return;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  // 弯指时甲片逐渐盖住转轴，避免中途把厚实的指节压成一条金线。
  c.globalAlpha *= smooth(turn / .53);
  c.scale(w / 36, .59 + .41 * turn);
  part(c, 1, knuckleArt);
  c.restore();
}
function knuckleArt(c) {
  const crown = band(c, -15, -14, 16, 0, ["#673016", "#d88b2e", "#fff4bf", "#e7ac59", "#945221", "#693117", "#efb454"]);
  const lip = band(c, 0, -14, 2, 8, ["#ffc660", "#aa6125", "#602922", "#341816"]);
  emboss(c, "M-18 5 Q-19 -9 -10 -13 Q-1 -17 9 -14 Q18 -11 18 4 L11 12 L-10 12Z", lip, "#20111b", 1.55);
  emboss(c, "M-16 1 Q-15 -9 -8 -12 Q0 -15 8 -12 Q15 -10 16 1 L10 5 L0 1 L-11 5Z", crown, "#642b14", 1.16);
  emboss(c, "M-15 -4 Q-11 -13 0 -13 Q12 -13 15 -4 M-13 5 L0 0 L13 5", null, "#ffedaf", 1.3);
  emboss(c, "M-8 0 L0 -7 L8 0 L0 -3Z", "#783613");
  emboss(c, "M-8 -1 L0 -8 L8 -1", null, "#fff9cc", 1.04);
}
function shell(c, x, y, a, w, len, tip, curl) {
  if (len < .3) return;
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(w / 36, len / 40);
  const top = tip ? "M-16 3 L-16 -17 Q-15 -34 -8 -38 Q0 -42 8 -38 Q16 -34 16 -16 L16 3 Q8 -4 0 -3 Q-10 -3 -16 3Z" : "M-17 3 Q-19 -10 -16 -24 L-17 -32 Q-9 -38 0 -37 Q9 -38 17 -32 L16 -24 Q19 -9 17 3 Q8 -4 0 -3 Q-9 -3 -17 3Z";
  part(c, tip ? 2 : 3, b => shellArt(b, top, tip));
  if (curl > .01) {
    c.globalAlpha *= curl * .51;
    emboss(c, top, band(c, 0, -31, 0, 1, ["#fff2bb30", "#4f230730", "#1f0d15"]));
  }
  c.restore();
}
function shellArt(c, top, tip) {
  const side = band(c, -18, -8, 18, -13, ["#341924", "#ad692b", "#e6a751", "#ffdc86", "#7a3815", "#4c211c", "#c08437", "#6c3920"]);
  const crown = band(c, -12, -37, 8, -7, ["#8b4d1a", "#fcd880", "#fff3ba", "#d89947", "#7f401a", "#b87a30", "#64311e"]);
  const shade = band(c, -7, -37, 12, -13, ["#ffe39e", "#c18335", "#9b561f", "#551f12", "#9a5121"]);
  emboss(c, top, side, "#241318", 1.75);
  if (tip) {
    emboss(c, "M-13 -15 Q-14 -32 -5 -36 Q0 -38 5 -36 Q13 -32 13 -15 L0 -8Z", crown, "#613116", 1.05);
    emboss(c, "M0 -9 L1 -34 Q12 -29 12 -16Z", shade);
    emboss(c, "M-12 -22 Q-10 -36 0 -36 Q9 -35 12 -26 M-10 -16 L0 -10 L10 -16", null, "#fff2b2", 1.45);
    emboss(c, "M-12 -9 Q0 -15 12 -9 L10 -7 Q0 -11 -10 -7Z", "#46241c");
  } else {
    // A curved lip on each plate overlaps the articulated knuckle by a few millimetres.
    emboss(c, "M-16 -28 Q-1 -39 16 -28 L14 -24 Q0 -30 -14 -24Z", "#392124");
    emboss(c, "M-16 -32 Q0 -41 16 -32 L15 -28 Q-1 -36 -15 -28Z", crown, "#633112", .9);
    emboss(c, "M-15 -32 Q-2 -40 15 -32", null, "#fff3b6", 1.65);
    emboss(c, "M-13 -25 L0 -31 L13 -25 L12 -13 L0 -5 L-12 -13Z", crown, "#592817", 1.25);
    emboss(c, "M0 -29 L12 -24 L11 -14 L0 -6Z", shade);
    emboss(c, "M-12 -24 L0 -30 L11 -25 M-12 -14 L0 -6 L11 -13", null, "#ffe397", 1.1);
    emboss(c, "M-9 -23 L0 -27 L9 -23 L0 -24Z", "#663216");
    emboss(c, "M-13 -13 L-8 -9 L-15 -6Z M13 -13 L8 -9 L15 -6Z", "#451d1e");
    emboss(c, "M-14 -6 Q0 -13 14 -6", null, "#ebbb67", 1.2);
  }
}
// Draw from fingertips towards the camera. A folded fingertip disappears behind its own PIP joint.
function digit(c, x, y, length, spread, bend, width, press = 0, flick = 0, inward = 0) {
  const nodes = [];
  const contact = press + flick;
  for (let i = 0; i < 3; i++) {
    const curl = smooth((bend - [.13, .025, 0][i]) / [.87, .94, .76][i]);
    const theta = curl * [1.09, 2.54, 3.42][i];
    // 捏合时只从中指的第一道铰链向拇指折。近节仍朝上，后两节潜入食指背面。
    // 中节向右下折到 (43, -95)，末节再落到食指近节后方 (57, -74)。
    // 松开时保留屈曲角，只缩短向掌心投影的长度，避免指尖先向上弹出。
    const angle = spread * (1 + .075 * i) - inward * i + contact * [0, 2.265, 2.56][i];
    const projection = Math.max(0, cos(theta));
    const len = length * [.462, .291, .247][i] * (i && contact
      ? projection * (1 - contact) + (i === 1 ? .89 : .77) * press : projection);
    const w = width * [1, .93, .85][i];
    nodes.push([x, y, angle, w, len, Math.max(curl, i ? .65 * contact : 0)]);
    x += sin(angle) * len;
    y -= cos(angle) * len;
  }
  for (let i = 2; i >= 0; i--) {
    const [u, v, a, w, len, curl] = nodes[i];
    if (!len) continue;
    if (i !== 2) hinge(c, u + sin(a) * len, v - cos(a) * len, a, w * .95, curl);
    shell(c, u, v, a, w, len, i === 2, curl);
    if (i === 0) knuckle(c, u + sin(a) * len, v - cos(a) * len, a, w, Math.max(curl, smooth(contact * 1.54), smooth((nodes[1][5] - .33) / .4)));
    if (i === 1 && len > 1) knuckle(c, u + sin(a) * len, v - cos(a) * len, a, w * .94, smooth((nodes[2][5] - .23) / .31) * smooth(len / 14));
  }
}
// 前臂的层叠护腕和掌心的日轮镶座不随手指弯曲。在两张小画布上烘好高光、刻线与暗面。
const plates = [];
function fixedPlate(c, key, paint) {
  if (!plates[key]) {
    const cv = document.createElement("canvas");
    cv.width = key ? 344 : 534;
    cv.height = key ? 352 : 762;
    const b = cv.getContext("2d");
    b.setTransform(3, 0, 0, 3, cv.width / 2, key ? 73 : 215);
    b.lineJoin = b.lineCap = "round";
    paint(b);
    plates[key] = cv;
  }
  const cv = plates[key];
  c.drawImage(cv, -cv.width / 6, -(key ? 73 : 215) / 3, cv.width / 3, cv.height / 3);
}
function bracer(c) {
  const rim = "#30151a", gilt = "#ffda90";
  const gilding = band(c,-78,65,76,98,["#40201d","#9f5630","#f6c478","#fff4d6","#db9851","#854025","#4e201c","#b06d38","#fee8b0","#97502c","#271624"]);
  const depth = band(c,-72,104,63,135,["#190e19","#673127","#c2834a","#6a3124","#261420","#52241b","#c0783d","#2a1421"]);
  emboss(c, "M-62 48 L62 49 Q55 79 79 151 Q14 187 -6 177 L-78 152 Q-54 82 -62 48Z",depth,rim,2);
  for (let n = 0; n < 4; n++) {
    c.save();
    c.translate(0, 59 + 21 * n);
    c.scale(.83 + n * .059, 1);
    emboss(c, "M-73 0 Q-25 29 0 23 Q28 24 73 -2 L77 24 Q18 49 -1 48 Q-31 45 -77 23Z",depth,rim,1.6);
    emboss(c, "M-71 2 Q-20 28 2 24 Q31 22 71 -1 L74 12 Q28 39 1 41 Q-24 40 -74 14Z",gilding,rim,1.2);
    emboss(c, "M-70 4 Q-19 30 2 26 Q29 25 71 1 M-73 14 Q-24 41 0 41 L20 37",null,"#ffedb680",1.3);
    emboss(c, "M-73 9 Q-25 35 0 34 Q29 31 72 7 M-33 31 L-24 33",null,"#55201da8",1.05);
    emboss(c, "M-72 18 Q-24 45 1 44 Q30 40 74 17",null,"#d99052",.84);
    for (const side of [-1,1]) {
      const u = 61*side, v = 12-side;
      circle(c,u,v,2.4,rim);
      circle(c,u,v+.2,1.74,"#a25e31");
      circle(c,u-.52,v-.62,.95,gilt);
    }
    c.restore();
  }
  emboss(c,"M-80 -44 L-35 -63 L22 -66 L77 -50 L83 10 Q74 61 54 73 L2 103 Q-27 94 -65 70 L-83 1Z",gilding,rim,2);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    for (let j=0; j<3; j++) {
      c.save();
      c.translate(-j*5,j*17);
      emboss(c,"M28 15 Q61 0 81 -13 L75 13 Q56 24 30 43 L7 48Z",gilding,rim,1.55);
      emboss(c,"M28 28 Q50 14 76 -4 L68 10 L26 39Z",depth);
      emboss(c,"M33 18 L78 -9 M34 33 L67 11",null,"#ffdfa1",1.1);
      c.restore();
    }
    c.restore();
  }
  emboss(c,"M-56 50 Q0 88 56 50 L42 85 L0 113 L-48 85Z",depth,rim,1.2);
  emboss(c,"M-48 70 L0 102 L47 68 L39 82 L0 108 L-41 82Z",gilding,rim,1);
}
function medallion(c) {
  const gold = band(c,-49,14,54,42,["#632824","#d9995d","#ffecb6","#a85826","#61271e","#dda85c","#fff0b6","#6a3323"]);
  const shade = band(c,-21,-12,26,68,["#201219","#8a4d29","#341822","#ae6b32","#412126"]);
  emboss(c,"M-53 -1 L-34 -14 L-18 -10 L0 -19 L25 -11 L35 -14 L53 -1 Q41 24 49 47 L27 70 L0 88 L-24 73 L-48 52 Q-40 19 -53 -1Z",gold,"#381612",1.6);
  emboss(c,"M-46 3 L-19 -7 L0 -13 L21 -6 L46 3 Q39 21 45 46 L0 79 L-43 49 Q-38 23 -46 3Z",shade,"#ffd78e",1.25);
  for (const side of [-1,1]) {
    c.save();
    c.scale(side,1);
    emboss(c,"M0 -14 L23 -9 L37 -16 L49 -12 L41 5 L36 25 L42 47 L29 58 L24 43 L8 61 L0 75Z",gold,"#532919",1.15);
    emboss(c,"M23 -3 L39 -8 L35 9 L38 27 L34 38 L36 47 L20 57Z",shade,"#ffeab5",1.16);
    emboss(c,"M32 4 L39 -1 M34 11 L44 8 M35 24 L45 20 M33 36 L44 37 M30 49 L43 46 M27 58 L30 63",null,"#461b15",2.3);
    emboss(c,"M32 3 L39 -2 M34 10 L44 7 M35 23 L44 19 M33 35 L44 36 M30 48 L43 45 M27 57 L30 62",null,"#ffe6a2",1.1);
    c.restore();
  }
  c.translate(0,28);
  c.scale(.868,1);
  for (const [r,ink] of [[40,"#40201a"],[39,gold],[37,"#36161c"],[36,gold]]) circle(c,0,0,r,ink);
  for (let i=0; i<32; i++) {
    c.rotate(tau/32);
    path(c,[-1.5,35,0,37.4,1.5,35],i%2 ? "#ffecac" : "#763120");
  }
}
function drawShell(c, bend, pinch, kick) {
  const line = "#241419";
  const plate = (p, f, w = 1.6) => path(c, p, f, line, w);
  const bronze = (x, y, w, h) => metal(c, x - w * .52, y - h * .12, x + w * .52, y + h * .12);
  const joints = [[-60, -44, 89, -.25, 32], [-23, -55, 114, -.092, 36], [17, -59, 124, .052, 37.5], [56, -52, 109, .2, 36.5]];
  const mounts = [];
  c.save();
  c.lineJoin = "round";
  const thumb = smooth((bend - .31) / .69);
  // 甲座固定在虎口下缘与掌甲的交界，两节拇指都从这里伸出。
  // 只转动指骨，拇指的时间宝石和通向腕甲的光纹始终固定在掌根。
  const tx = 80, ty = 32;
  const aligned = pinch + kick, axis = -.21553 * pinch + .69 * kick;
  const proximal = (.69 - .39 * thumb) * (1 - aligned) + axis;
  const distal = (.53 - 1.58 * thumb) * (1 - aligned) + axis;
  // 两指内收后，拇指仍沿同一直线抵住中指末端 (56.7, -74.5)。
  const len = 61 - 21 * thumb + 19 * pinch + 21 * kick,
    tip = 48 - 21 * thumb + 23 * pinch + 24 * kick;
  const webX = tx + sin(proximal) * len * .68, webY = ty - cos(proximal) * len * .68;
  path(c, [63, -26, 80, -5, webX, webY, tx, ty + 9, 56, 50], "#34212a", line, 1.8);
  plate([51, 15, 77, 4, 98, 17, 99, 34, 88, 49, 58, 64, 43, 46], bronze(71, 33, 55, 63));
  path(c, [89, 45, 63, 60, 70, 51], "#ffdc88");
  const ipx = tx + sin(proximal) * len,
    ipy = ty - cos(proximal) * len;
  shell(c, ipx, ipy, distal, 34, tip, true, thumb * .5);
  hinge(c, ipx, ipy, proximal, 38, thumb);
  shell(c, tx, ty, proximal, 41, len, false, thumb * .37);
  knuckle(c, ipx, ipy, proximal, 38, thumb * (1 - .98 * pinch - .95 * kick));
  // Four metacarpals, each with its own spread, closing speed and three projected joints.
  // From the back of the hand the index is closest to the viewer, even during release.
  for (const j of [0, 1, 2, 3]) {
    const [x, y, L, a, W] = joints[j];
    let f = clamp((bend - .053 * j) / .841);
    if (j === 2) f *= 1 - .76 * pinch;
    if (j === 3) f *= (1 - aligned) ** 2 + .03 * pinch + .11 * kick;
    const X = x * (1 + .045 * f),
      Y = y + 9 * f;
    // 食指从指根向掌心收拢，远端再轻收。中指近节稍斜，仍露出第一道关节。
    const angle = a * (1 - .84 * f) - (j === 2 ? .038 * pinch : 0);
    if (j === 3) digit(c, X, Y, L + 35 * pinch + 31 * kick, angle - .175 * pinch - .15 * kick, f, W + 4 * aligned, 0, 0, .034 * aligned);
    else if (j === 2) digit(c, X, Y, L + 6 * pinch, angle, f, W + pinch, pinch, kick);
    else digit(c, X, Y, L, angle, f, W);
    mounts[j] = [X, Y];
  }
  fixedPlate(c, 0, bracer);
  for (const [x,y] of mounts) {
    c.save();
    c.translate(x,y);
    const face = bronze(0, 1, 43, 65);
    emboss(c, "M-19 -4 L-16 -16 Q-6 -22 0 -22 L15 -17 L19 -4 Q18 9 12 27 L0 44 L-14 24Z",face,"#391918",1.4);
    emboss(c, "M-15 -14 Q0 -26 15 -14 M-16 5 L-12 22 L0 38 L12 21",null,"#ffecba",1.05);
    emboss(c, "M-10 17 L0 27 L10 17 L8 24 L0 33 L-8 23Z","#602919");
    c.restore();
  }
  fixedPlate(c, 1, medallion);
  c.restore();
  // 手背朝向观众，指节从左到右为灵魂、现实、空间、力量，拇指为时间，掌心为心灵。
  // 返回顺序仍按技能编号排列。收集、发光和飞向目标的起点共用同一组坐标。
  return [mounts[3], mounts[2], mounts[1], [tx, ty], [0, 28], mounts[0]];
}
// 只缓存握拳、捏合停留和弹指完成三种稳定姿势，活动的关节仍逐帧绘制。
const shells = [], bezels = [];
function bezel(c, x, y, r, filled) {
  const i = (r === 26 ? 2 : 0) + Number(filled);
  const size = r + 10;
  if (!bezels[i]) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 6 * size;
    const b = cv.getContext("2d");
    b.setTransform(3, 0, 0, 3, 3 * size, 3 * size);
    b.scale(.87, 1);
    const edge = (2 * r + 13) * .52;
    const lip = metal(b, -edge, -6, edge, 6);
    const well = b.createRadialGradient(0,r*.32,0,0,0,r+2);
    well.addColorStop(0, filled ? "#180e1a" : "#5a3629");
    well.addColorStop(.58,"#382027");
    well.addColorStop(.9,"#170f1a");
    well.addColorStop(1,"#7b4924");
    for (const [extra, paint] of [[9,"#2a1620"],[7.7,lip],[5.8,"#63321b"],[4.7,lip],[3,"#4e2015"],[2,"#ffe7a1"],[1,well]]) circle(b, 0, 0, r + extra, paint);
    for (let j = 0; j < 12; j++) {
      b.rotate(tau / 12);
      path(b,[-1.5,r+5,0,r+7,1.5,r+5,0,r+3],"#53281d");
      circle(b,0,r+5,.73,j%3 ? "#e19543" : "#fffcd5");
    }
    if (!filled) {
      for (let j = 0; j < 8; j++) {
        b.rotate(tau/8);
        path(b,[-.2*r,r*.77,0,r*.52,.2*r,r*.77,0,r*.61],"#ae754360");
      }
      ring(b,0,0,r*.77,"#ffc47252",.85,.75,1.83);
      ring(b,0,0,r*.44,"#0a081299",1.3);
    }
    bezels[i] = cv;
  }
  c.drawImage(bezels[i], x - size, y - size, size * 2, size * 2);
}
function gauntlet(c, bend, active, owned, energy, pinch = 0, kick = 0, idle = 0) {
  c.save();
  c.lineJoin = "round";
  let mounts;
  const pose = !bend && !pinch && !kick ? 3 : bend !== 1 ? -1 : !pinch && !kick ? 0 : pinch === 1 && !kick ? 1 : !pinch && kick === 1 ? 2 : -1;
  if (pose >= 0) {
    const offset = pose === 3 ? 276 : 208;
    if (!shells[pose]) {
      const img = document.createElement("canvas");
      img.width = pose ? 664 : 480;
      img.height = pose ? 816 : 640;
      const ctx = img.getContext("2d");
      ctx.setTransform(2, 0, 0, 2, offset, img.height - 376);
      ctx.imageSmoothingQuality = "medium";
      shells[pose] = { img, mounts: drawShell(ctx, bend, pinch, kick) };
    }
    const img = shells[pose].img;
    c.drawImage(img, -offset / 2, 188 - img.height / 2, img.width / 2, img.height / 2);
    mounts = shells[pose].mounts;
  } else mounts = drawShell(c, bend, pinch, kick);
  // Illuminated inlays run only from the active sockets down to the cuff.
  for (const [i, [x, y]] of mounts.entries()) {
    const sign = x < 0 ? -1 : 1;
    const rail = i === 3 ? [x, y, 53, 46, 31, 68, 0, 89, 0, 115]
      : i === 4 ? [0, y, 0, 115]
      : [x, y, x * .86, Math.max(y + 16, 1), sign * (42 + Math.abs(x) * .12), 38, sign * 31, 68, 0, 89, 0, 115];
    path(c, rail, null, "#4c280e", 3.5, false);
    path(c, rail, null, "#efbd62", 1.2, false);
    const light = active & 1 << i ? energy : owned & 1 << i ? .58*idle : 0;
    if (light > .002) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha *= light;
      path(c, rail, null, colors[i] + "44", 7, false);
      path(c, rail, null, colors[i], 2.5, false);
      c.restore();
    }
  }
  for (const [i, [x, y]] of mounts.entries()) {
    const on = active & 1 << i,
      has = owned & 1 << i,
      light = on ? energy : .58*idle,
      col = colors[i],
      R = i === 4 ? 26 : 12;
    bezel(c, x, y, R, !!(has || on));
    if (!has && !on) continue;
    c.save();
    if (on) c.globalAlpha *= .62 + light * .37;
    else if (idle) c.globalAlpha *= .62 + idle * .215;
    // 只让本次点亮的晶面在镶座里略微凸起，保留一圈金色的包边。
    const lift = (i === 4 ? .105 : .16) * light;
    stone(c, x, y, R * (1 + lift), col, !on && !idle);
    c.restore();
    if (light > .002) {
      c.save();
      // Six adjacent sockets need a saturated rim between the overlapping halos.
      const all = active === 63 || owned === 63 && idle > 0;
      if (all) {
        const alpha = c.globalAlpha;
        if (active !== 63) c.globalAlpha *= idle;
        c.beginPath();
        c.ellipse(x, y, .8 * R, R, 0, 0, tau);
        c.strokeStyle = col;
        c.lineWidth = R * .24;
        c.stroke();
        c.globalAlpha = alpha;
      }
      c.globalCompositeOperation = "lighter";
      c.globalAlpha *= light;
      glow(c, x, y, R * (all ? 3.85 : 3.55), col, all ? .87 : .66);
      glow(c, x, y, R * (all ? .93 : .9), "#ffffff", all ? .75 : .42);
      c.translate(x, y);
      c.rotate(.12);
      for (let j = 0; j < 4; j++) {
        const L = R * (j % 2 ? 1.48 : all ? 2.6 : 2.88);
        path(c, [0, -1.6, L, 0, 0, 1.6], "#fff4bb");
        c.rotate(Math.PI / 2);
      }
      c.restore();
    }
  }
  c.restore();
  return mounts;
}
// 常驻立绘复用握拳定姿和同一组镶座。只在手套进度变化时重画。
export { colors as stoneColors, glow as stoneGlow };
export function portraitGauntlet(c, owned) {
  return gauntlet(c, 1, owned, owned, .58);
}
function gesture(t, snap) {
  const f = smooth((t - .07) / .53);
  const pinch = snap ? smooth((t - .22) / .4) * (1 - smooth((t - .84) / .11)) : 0;
  const kick = snap ? smooth((t - .84) / .11) : 0;
  return {
    f,
    pinch,
    kick
  };
}
function snapPulse(t) {
  // 响指第一帧六石全亮，蓄力时只轻微起伏，弹指瞬间再到峰值。
  return Math.min(1, .94 + .035 * cos(17 * t) + .025 * (1 - smooth(t / .25)) + .105 * Math.exp(-((t - .935) ** 2) / .0019));
}
// 对整幅画面做轻微红青错位与失焦。色差层在游戏和手套上方，不改页面本身的缩放或滤镜。
let snapVeilId = 0;
function snapVeil(size, low) {
  const veil = document.createElement("div");
  veil.dataset.shuoyeSnapVeil = "";
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = "position:fixed;inset:0;z-index:2147483001;pointer-events:none;transition:none;opacity:0;will-change:opacity;" +
    "background-image:linear-gradient(108deg,#ff83ac24,#ffdd8112 25%,#c9fff809 48%,#67dfff1c 76%,#af8dff26)";
  const shift = Math.max(1.5, Math.min(3.5, size / 260));
  const soft = low ? "blur(1.6px) hue-rotate(25deg)" : "blur(2.6px) saturate(1.25) hue-rotate(32deg)";
  veil.style.backdropFilter = veil.style.webkitBackdropFilter = soft;
  // 旧 WebView 和低画质保留整屏偏色和模糊，不做分通道合成。
  if (!low && globalThis.CSS?.supports?.("backdrop-filter", "url(#rgb)")) {
    const id = "shuoye-snap-rgb-" + ++snapVeilId;
    veil.innerHTML = '<svg width="0" height="0" style="position:absolute">' +
      '<filter id="' + id + '" color-interpolation-filters="sRGB">' +
      '<feOffset in="SourceGraphic" dx="-' + shift + '"/>' +
      '<feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/>' +
      '<feOffset in="SourceGraphic" dx="' + shift + '"/>' +
      '<feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/>' +
      '<feBlend in2="red" mode="screen"/></filter></svg>';
    veil.style.backdropFilter = "url(#" + id + ") " + soft;
  }
  return veil;
}
// 击响时整屏推近，白光退去时回震。和原有的页面变换叠加，不改本体的 body 缩放。
const snapKickMs = 350;
let screenKick;
function prepareScreenKick(size, low) {
  const screen = document.documentElement;
  if (!screen.animate) return null;
  const distance = Math.min(18, size * .019) * (low ? .7 : 1);
  const zoom = low ? .065 : .09;
  // 毫秒、推近量、横向和纵向位移。推近留出的边距始终大于震幅。
  const frames = [
    [0, 0, 0, 0], [9, .32, -.48, .28], [32, .9, .45, -1], [66, 1, -.88, .58],
    [106, .96, 1, .32], [142, .8, -.84, -.55], [178, .48, .56, .42],
    [214, .23, -.38, .15], [250, .28, .22, -.17], [298, .075, -.08, .06],
    [snapKickMs, 0, 0, 0],
  ].map(([ms, push, x, y]) => ({
    offset: ms / snapKickMs,
    transform: "translate3d(" + x * distance + "px," + y * distance + "px,0) scale(" + (1 + zoom * push) + ")",
  }));
  let motion;
  try {
    // 捏指时先让浏览器合成整屏，停在原位，等本机响指落点再动。
    motion = screen.animate(frames, { duration: snapKickMs, composite: "add", fill: "none" });
    motion.pause();
    motion.currentTime = 0;
  } catch {
    motion?.cancel();
    return null;
  }
  screenKick?.cancel();
  const promote = !screen.style.willChange;
  if (promote) screen.style.willChange = "transform";
  function release() {
    if (screenKick !== camera) return;
    if (promote && screen.style.willChange === "transform") screen.style.willChange = "";
    screenKick = null;
  }
  const camera = {
    moving: false,
    play(elapsed) {
      if (screenKick !== camera) return;
      // 久切后台后不补震。正常掉帧仍从第一下冲击开始，灰化和结算按原时钟走。
      if (elapsed >= 2 * snapKickMs) return camera.cancel();
      try {
        motion.currentTime = Math.max(9, Math.min(16, elapsed));
        motion.play();
        camera.moving = true;
      } catch { camera.cancel(); }
    },
    cancel() {
      motion.cancel();
      release();
    },
  };
  motion.oncancel = motion.onfinish = release;
  screenKick = camera;
  return camera;
}
function wristAngle(f, pinch = 0, kick = 0) {
  return -.17 + .22 * f - .13 * pinch + .15 * kick;
}
// 保留掌宽、腕向和两轴夹角。横置的武将也走最短转角，途中手背不会被压扁。
function handPose(from, amount, x, y, angle, scale) {
  if (!from || amount >= 1) {
    const ax = scale*cos(angle), ay = scale*sin(angle);
    return { x, y, ax, ay, bx:-ay, by:ax };
  }
  const rest = 1 - amount, start = Math.atan2(from.ay, from.ax);
  const a = start + Math.atan2(sin(angle-start), cos(angle-start)) * amount;
  const width = Math.hypot(from.ax,from.ay);
  const lean = (from.ax*from.bx + from.ay*from.by) / width * rest;
  const h = (from.ax*from.by - from.ay*from.bx) / width * rest + scale*amount;
  const w = width*rest + scale*amount;
  return {
    x:from.x*rest + x*amount, y:from.y*rest + y*amount,
    ax:cos(a)*w, ay:sin(a)*w, bx:cos(a)*lean - sin(a)*h, by:sin(a)*lean + cos(a)*h
  };
}
function fist(c, x, y, size, t, mask, owned, snap = false, flight = null) {
  let { f, pinch, kick } = gesture(t, snap);
  const lift = flight?.amount ?? 1;
  let idle = 0;
  let pulse = snap ? snapPulse(t) : smooth((t - .4) / .19) * (.81 + .19 * sin(t * 21));
  if (lift < 1) {
    // 从常驻握姿张开再握拳。回程先收拢拇指，回到立绘原来的六个镶座。
    const open = smooth((lift - .08) / .63);
    f = 1 - (1 - f) * open;
    pinch *= open;
    kick *= open;
    idle = 1 - open;
    pulse = .58 * idle + pulse * open;
  }
  y += size * (.08 - .115 * f + .022 * sin(f * Math.PI) - .055 * kick);
  const scale = size / 360 * (.85 + .15 * f + .07 * Math.exp(-((t - .64) ** 2) * 240));
  const pose = handPose(flight?.from, lift, x, y, wristAngle(f, pinch, kick), scale);
  if (flight) flight.pose = pose;
  const { ax, ay, bx, by } = pose;
  c.save();
  if (flight) c.globalAlpha = 1;
  c.transform(ax, ay, bx, by, pose.x, pose.y);
  glow(c, 0, 0, 202, "#100821", .94 * lift);
  const sockets = gauntlet(c, f, snap ? 63 : mask, snap ? 63 : owned, pulse, pinch, kick, idle);
  if (snap) {
    c.globalCompositeOperation = "lighter";
    glow(c, 57, -74, 16, "#ffe07c", .45 * pinch * pulse);
    glow(c, 57, -74, 104, "#fffbea", .8 * Math.exp(-((t - .935) ** 2) / .0014));
  }
  c.restore();
  if (!snap) return sockets.map(([u,v]) => [pose.x + ax*u + bx*v, pose.y + ay*u + by*v]);
}
const cache = [];
function item(c, k, x, y, s, a = 0, owned = 0, peakPixels = s) {
  const key = k === 2 ? k + (owned & 63) : k;
  // 按实际显示尺寸分档，同一件装备飞向角色时复用已生成的最大一档。
  const edge = Math.max(256, Math.min(720, Math.ceil(peakPixels * 1.25 / 64) * 64));
  if (!cache[key] || cache[key].width < edge) {
    const img = document.createElement("canvas");
    img.width = img.height = edge;
    const g = img.getContext("2d");
    g.translate(edge / 2, edge / 2);
    g.scale(edge / 360, edge / 360);
    relic(g, k, owned);
    cache[key] = img;
  }
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.drawImage(cache[key], -s / 2, -s / 2, s, s);
  c.restore();
}
function pos(p) {
  const r = p?.getBoundingClientRect?.();
  return r?.width ? [r.left + r.width / 2, r.top + r.height / 2] : [innerWidth / 2, innerHeight / 2];
}
function ring(c, x, y, r, col, w = 1, a = 0, len = tau) {
  c.beginPath();
  c.arc(x, y, Math.max(.1, r), a, a + len);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function glyph(c, x, y, r, col, t, num) {
  c.save();
  c.translate(x, y);
  c.rotate(t * 2);
  ring(c, 0, 0, r, col, 1.4);
  ring(c, 0, 0, r * .95, col, .55);
  // 刻度和菱形按线宽分组，位置仍由当前半径和转角决定。
  c.beginPath();
  for (let j = 0; j < num; j++) {
    c.rotate(tau / num);
    if (j % 5) {
      c.moveTo(r * .96, 0);
      c.lineTo(r * 1.02, 0);
    } else {
      c.moveTo(r * .86, -4);
      c.lineTo(r * .92, 0);
      c.lineTo(r * .86, 4);
      c.lineTo(r * .8, 0);
      c.closePath();
    }
  }
  c.lineWidth = 1;
  c.stroke();
  c.beginPath();
  c.rotate(tau / num);
  for (let j = 0; j < num; j += 5) {
    c.moveTo(r * .96, 0);
    c.lineTo(r * 1.09, 0);
    c.rotate(5 * tau / num);
  }
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
const layers = [];
const hands = new Map();
const portraits = new WeakMap();
// 只在本机把立绘交给当前这一次演出。重绘、换将、连发和取消都不能让旧演出抢回手套。
export function registerTitanHand(player, portrait) {
  if (!portrait) return portraits.delete(player);
  portraits.set(player, portrait);
  portrait.cover(!!hands.get(player)?.raised);
}
function coverHand(p, hand, raised) {
  if (hand.raised === raised || hands.get(p) !== hand) return;
  hand.raised = raised;
  portraits.get(p)?.cover(raised);
}
let focus = null;
const handheld = typeof navigator !== "undefined" &&
  (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// 选中灭霸或装备手套后，利用本机空闲时间预绘共用部件，不挂到界面或等待预绘完成。
function* prepareTitan(low) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d");
  if (!c) return;
  c.translate(128, 128);
  hinge(c, 0, 0, 0, 36, 0);
  knuckle(c, 0, 0, 0, 36, 1);
  yield;
  shell(c, 0, 0, 0, 36, 40, false, 0);
  shell(c, 0, 0, 0, 36, 40, true, 0);
  yield;
  for (const r of [12, 26]) {
    bezel(c, 0, 0, r, false);
    bezel(c, 0, 0, r, true);
    yield;
  }
  for (const color of colors) {
    stone(c, 0, 0, 16, color);
    stone(c, 0, 0, 16, color, true);
    yield;
  }
  forgeBlade();
  yield;
  forgeWard();
  yield;
  fist(c, 0, 0, 216, .065, 1, 1);
  yield;
  // 开掌和握拳是两套缓存。六颗发光镶座也要实际绘制一次，避免首次点亮才建图。
  fist(c, 0, 0, 216, .78, 63, 63);
  yield;
  c.font = "bold 22px STKaiti, KaiTi, serif";
  // measureText 只算宽度。描边、填充时用到的六组字形也在空闲帧准备。
  c.strokeText(stoneNames.join("") + "宝石", -120, 0, 240);
  if (handheld) { c.shadowColor = "#000"; c.shadowBlur = 6; }
  c.fillText(stoneNames.join("") + "宝石", -120, 0, 240);
  c.shadowBlur = 0;
  yield;
  const work = createStoneScene.prime(c, low, handheld);
  if (!handheld) return yield* work;
  // 部分 WebView 会把离屏绘制推迟到第一次合成。空闲时分批走一次贴图，不做像素回读。
  const sample = document.createElement("canvas");
  sample.width = sample.height = 48;
  const copy = sample.getContext("2d");
  for (const step of work) {
    copy?.drawImage(cv, 0, 0, 48, 48);
    yield step;
  }
}
let primed = false, waitingForView = false;
playTitan.prime = function (low = false) {
  if (typeof document === "undefined") return;
  playTitan.sound?.prime?.();
  if (primed || waitingForView) return;
  if (document.hidden) {
    waitingForView = true;
    document.addEventListener("visibilitychange", () => {
      waitingForView = false;
      playTitan.prime(low);
    }, { once: true });
    return;
  }
  primed = true;
  queueTitanWork(prepareTitan(low), () => {
    primed = false;
    if (document.hidden) playTitan.prime(low);
  });
};
// 响指解锁时按画质分批预绘手套、闪光和灰化裂边。六石和指节仍按当帧姿势绘制。
const snapPrimed = [-1, -1];
const stoneRevealRuns = new WeakMap();
function* prepareSnap(count, low) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 192;
  const c = cv.getContext("2d");
  if (!c) return;
  glow(c, 96, 96, 90, "#fff0bb");
  yield;
  for (const pose of [0, .79, 1]) {
    fist(c, 96, 96, 150, pose, 63, 63, true);
    yield;
  }
  yield* createTitanAsh.prime(count, low);
}
playTitan.primeSnap = function (count, low) {
  if (typeof document === "undefined" || document.hidden) return;
  const wanted = Math.min(8, Math.max(0, Number(count) || 0)), key = Number(!!low);
  if (snapPrimed[key] >= wanted) return;
  snapPrimed[key] = wanted;
  queueTitanWork(prepareSnap(wanted, !!low), () => {
    if (snapPrimed[key] === wanted) snapPrimed[key] = -1;
  });
};
playTitan.cancelStoneReveal = function (p) {
  if (p) stoneRevealRuns.delete(p);
};
playTitan.revealStones = function (p, low = false) {
  if (!p || typeof document === "undefined" || document.hidden) return;
  const run = {};
  stoneRevealRuns.set(p, run);
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const firstDelay = reduced ? 1100 : 1850;
  const stepDelay = reduced ? 1150 : 2050;
  const step = i => {
    if (stoneRevealRuns.get(p) !== run || !document.body) return;
    const expected = i ? i - 1 : 7;
    if (focus && (focus.p !== p || focus.k !== expected)) return;
    playTitan(p, i, [], i + 1, 0, (1 << (i + 1)) - 1, !!low);
    if (i < 5) setTimeout(() => step(i + 1), stepDelay);
    else setTimeout(() => {
      if (stoneRevealRuns.get(p) !== run) return;
      // 六颗宝石全部落座后，补播一次与正常第七轮相同的响指解锁演出。
      playTitan(p, 4, [], 7, 63, 63, !!low);
      setTimeout(() => {
        if (stoneRevealRuns.get(p) === run) stoneRevealRuns.delete(p);
      }, 2200);
    }, stepDelay);
  };
  setTimeout(() => step(0), firstDelay);
};
function queueTitanWork(work, reset) {
  function schedule() {
    if (typeof requestIdleCallback === "function") requestIdleCallback(step, { timeout: 160 });
    else setTimeout(step, 24);
  }
  function step(deadline) {
    if (document.hidden) { reset?.(); return; }
    const until = performance.now() + 2;
    try {
      do {
        if (work.next().done) return;
      } while (performance.now() < until && (!deadline || deadline.timeRemaining() > 3));
    } catch (err) {
      reset?.();
      console.warn("朔夜·手套预绘", err);
      return;
    }
    schedule();
  }
  schedule();
}
// 只在本机连续丢帧时降低动效的像素预算，短时间内的连击沿用，避免反复试探。
let lightUntil = 0;
// 只传编号，命中时使用本机的坐标和时钟。未收到命中消息也会自动清理。
export function landStone(cue) {
  if (cue) layers.find(stop => stop.cue === cue)?.land?.();
}
// 选择框停留较久或视口变化时，原画布可能已经回收，只补当前目标的命中和回程。
export function landBlade(p, target, cue, low) {
  const layer = layers.find(stop => stop.cue === cue && stop.targets?.includes(target));
  const blade = layer || playTitan(p, 8, [target], 0, 0, 0, low, .805, cue);
  blade?.land?.(target);
}
// 获得特效只有居中的展示和飞向持有者的装备。暗幕只由浏览器合成一次，
// 动画画布只覆盖实际轨迹，仍按视口坐标绘制，避免高分屏上逐帧刷整屏。
function revealStage(canvas, scene, n, w, h, u, v, captionAt, from) {
  const s = Math.min(w, h), cx = w / 2, cy = scene ? scene.center[1] : h * .46;
  const reach = scene ? scene.handSize * .96 : Math.max(s * .23 + 24, Math.min(128, s * .18) * 1.4);
  const spread = !n ? s * .28 : 0;
  if (scene) { u = from?.x ?? cx; v = from?.y ?? cy; }
  const margin = scene && from ? Math.min(reach, 48 + Math.hypot(from.bx,from.by) * 190) : reach;
  const half = Math.max(reach + spread, Math.min(240, w / 2));
  const x = Math.max(0, Math.floor(Math.min(cx - half, u - margin)));
  const y = Math.max(0, Math.floor(Math.min(cy - reach, v - margin, captionAt ? h * captionAt - 64 : cy)));
  const width = Math.min(w, Math.ceil(Math.max(cx + half, u + margin))) - x;
  const height = Math.min(h, Math.ceil(Math.max(cy + reach, v + margin, captionAt ? h * captionAt + 16 : cy))) - y;
  const node = document.createElement("div");
  node.style.cssText = "position:fixed;inset:0;z-index:1000000;pointer-events:none;overflow:hidden;opacity:0";
  const shade = from && scene ? node.appendChild(document.createElement("div")) : node;
  if (shade !== node) {
    node.style.opacity = "1";
    shade.style.cssText = "position:absolute;inset:0;pointer-events:none;opacity:0";
  }
  shade.style.background = scene
    ? `radial-gradient(circle ${Math.max(w, h) * .72}px at 50% ${cy}px,#070419b3,#09051a80 48%,#02041546)`
    : "#08081d88";
  canvas.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${width}px;height:${height}px;pointer-events:none`;
  if (scene) {
    // 暗幕只做淡入淡出，宝石的重绘限制在内部画布。
    shade.style.willChange = "opacity";
    canvas.style.transform = "translateZ(0)";
  }
  node.appendChild(canvas);
  return { node, shade, x, y, width, height };
}
export function playTitan(p, k, ts = [], n = 0, mask = 0, owned = 63, low = false, captionAt = .805, clock = null, caption = null) {
  if (typeof document === "undefined" || !document.body) return;
  // 只衔接本机的两段画面。宝石由 roundStart 当场结算，不暂停对局或等其他客户端。
  if (k === 0 && n === 1 && focus?.p === p && focus?.handoff) {
    return focus.handoff(() => playTitan(p, k, ts, n, mask, owned, low, captionAt, clock, caption));
  }
  const intro = k === 7 && !n, reveal = k === 7 || (k < 6 && n > 0);
  const casting = k < 6 && !n;
  const powerCast = casting && k === 0;
  if ((reveal || casting) && focus?.k === 6) return;
  if (focus?.reveal) focus.stop();
  if (reveal || casting && !primed) playTitan.prime(low);
  const canvas = document.createElement("canvas"),
    c = canvas.getContext("2d");
  if (!c) return;
  const w = innerWidth,
    h = innerHeight,
    s = Math.min(w, h), big = k === 6,
    [u, v] = k === 7 ? pos(p) : [w / 2, h / 2];
  if (!w || !h) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const displaysHand = k <= 6 || intro || k === 7 && n === 3;
  const from = k <= 6 && !reduced ? portraits.get(p)?.measure() : null;
  const flight = from ? { from, amount:0 } : null;
  const scene = k < 6 ? createStoneScene(k, p, ts, n, low, reduced, w, h, captionAt, handheld) : null;
  // 挂载画布前完成位置读取，手套和灰化对象由各自的场景定位。
  const points = k >= 8 ? (ts.length ? ts : [p]).map(pos) : [];
  const syncedBlade = k === 8 && typeof clock === "number";
  const blade = k === 8 ? bladeFlight(p, points, w, h, reduced, captionAt, syncedBlade) : null;
  const stage = reveal ? revealStage(canvas, scene, n, w, h, u, v, captionAt, from) : blade?.bounds || scene?.bounds;
  const { x: left, y: top, width, height } = stage || { x: 0, y: 0, width: w, height: h };
  const budget = reveal ? 1020000 : casting ? 1080000 : big ? 1600000 : blade ? 1300000 : 1920000;
  const leanBudget = reveal ? 460000 : casting ? 540000 : blade ? 620000 : 860000;
  // 连续发动时直接按共用预算建画布，不在首帧重新分配像素。
  let stacked = casting && layers.length > 0, late = 0;
  let light = low || stacked || performance.now() < lightUntil;
  // 给自己减伤时画布虽小，手套和碎裂波却叠在同一处。仅在降载时限制局部像素密度。
  const leanScale = powerCast ? Math.min(1, 244 / scene.handSize) : 1;
  // 高分屏手机避免起手先分配大画布、随后又缩小重建。桌面端和命中时钟沿用原值。
  const density = handheld && (casting || reveal) ? 1.2 : 1.6;
  let d = Math.min(devicePixelRatio || 1, light ? leanScale : density, Math.sqrt((stacked ? budget / 3 : light ? leanBudget : budget) / (width * height)));
  canvas.width = Math.ceil(width * d);
  canvas.height = Math.ceil(height * d);
  if (casting || blade) canvas.style.cssText = `position:fixed;left:${left}px;top:${top}px;width:${width}px;height:${height}px;z-index:1000000;pointer-events:none;contain:strict;will-change:opacity`;
  if (!stage) canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;z-index:1000000;pointer-events:none";
  // 同次元斩绝，响指在结算窗口上方独立播完，不拦截操作，也不等待胜负界面关闭。
  if (big) canvas.style.zIndex = "2147483000";
  canvas.dataset.shuoyeTitan = String(k);
  // 保持飞行与命中时点，只延长握拳停留、落点扩散和余光。
  const tail = reduced ? 300 : 1460;
  const ash = big ? createTitanAsh(ts, low, reduced) : null;
  // 定姿只控制手指。声光从本机响指采样起播时开始，独立于台词和捏合时长。
  const holdAt = clock?.windup ? clock.windup * .81 : 1610;
  const flashMs = 360;
  const duration = big ? 2200 + ash.duration : casting ? playTitan.flightMs + tail : reduced ? 600 : k < 6 ? 1920 : intro ? 1080 : k === 7 ? 1750 : gearDuration;
  if (layers.length >= 3) (layers.find(cancel => !cancel.snap) || layers[0])();
  // 无名杀把缩放变换放在 body 上。使用视口坐标，避免二次缩放导致命中点偏移。
  const root = stage?.node || canvas;
  document.documentElement.appendChild(root);
  if (intro) playTitan.sound?.warm();
  const veil = big && !reduced ? snapVeil(s, low) : null;
  let kick, kicked = false;
  const sound = big ? playTitan.sound?.snapRing?.(flashMs) : scene ? playTitan.sound?.start(k, n, reduced) : null;
  let id, timer, next;
  function handoff(play) {
    let cancel;
    const follow = () => { cancel = play(); };
    next = follow;
    return () => {
      if (next === follow) next = null;
      cancel?.();
    };
  }
  function stop() {
    cancelAnimationFrame(id);
    clearTimeout(timer);
    ash?.stop();
    veil?.remove();
    kick?.cancel();
    stop.land = null;
    sound?.stop();
    next = null;
    root.remove();
    const i = layers.indexOf(stop);
    if (i >= 0) layers.splice(i, 1);
    if (focus?.canvas === canvas) focus = null;
    if (hands.get(p)?.canvas === canvas) {
      coverHand(p, hand, false);
      hands.delete(p);
    }
  }
  stop.snap = big;
  if (big) stop.land = sound?.land;
  layers.push(stop);
  timer = setTimeout(stop, big && clock ? 7000 + ash.duration : duration + (casting ? 1500 : 500));
  const col = colors[k] || "#ffbf58";
  if (k < 6) mask |= 1 << k;
  const lit = stoneNames.filter((_, i) => mask & 1 << i);
  const title = caption || (big ? "响  指" : n === 7 ? "响指 · 已解锁" : k === 7 ? ["天  力", "暴君双刃刀", "泰坦战甲", "无限手套"][n] : k === 8 ? "暴君双刃刀" : k === 9 ? "泰坦战甲" : lit.length === 1 ? (n ? "获得 · " : "") + lit[0] + "宝石" : lit.join(" · "));
  const F = casting ? Math.min(22, Math.max(14, scene.handSize * .077)) : Math.min(w / (title.length + 5), Math.max(18, Math.min(38, s * .041)));
  const maxText = casting ? Math.max(64, Math.min(w * (caption ? .9 : .65), scene.handSize * (caption ? 1.33 : .76))) : w;
  let captionImage;
  let seed = 127;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const stars = Array.from({
    length: k < 9 ? 0 : low ? 75 : 155
  }, () => [rand(), rand(), rand(), rand()]);
  let start = performance.now(), previous = -Infinity;
  // 分开保留命中位置的轨迹，画面上只留一个手套和一条字幕。
  const hand = { canvas, flight, raised:false };
  if (displaysHand) {
    const last = hands.get(p);
    if (last?.raised) {
      hand.raised = true;
      // 前一道命中仍然播放，新的一道从正在抬起的手背接力，既不重叠也不弹回原位。
      if (flight && last.flight?.pose) {
        flight.from = last.flight.pose;
        flight.continuing = true;
      }
      last.retire?.();
    }
    hands.set(p, hand);
  }
  // 确保旧画布在新手套登场的同一刷新帧退到背景，不在两帧之间把已命中的光效擦掉。
  if (casting) hand.retire = () => { previous = -Infinity; };
  else if (big || !focus || focus.k !== 6) focus = { p, k, canvas, stop, reveal, handoff: intro ? handoff : null };
  const linked = casting && typeof clock === "number";
  const expected = start + playTitan.flightMs;
  let arrival = expected + (linked ? 850 : 0), arrived = false;
  function arrive() {
    stop.land = null;
    arrived = true;
    sound?.land();
  }
  if (syncedBlade) {
    stop.cue = clock;
    stop.targets = ts;
    stop.land = target => {
      arrival = performance.now();
      arrived = true;
      const phase = blade.land(ts.indexOf(target), arrival);
      if (phase != null) start = arrival - phase * duration;
      clearTimeout(timer);
      timer = setTimeout(stop, duration + 500);
      // 只校准本机动画时钟。首帧跳过限帧，不在血条更新里绘图或等待动画。
      previous = -Infinity;
      stage.painted = false;
    };
  } else if (linked) {
    stop.cue = clock;
    stop.land = () => {
      if (!canvas.isConnected) return;
      arrival = performance.now();
      previous = -Infinity;
      // 同步提交命中闪光，扩散由下一次正常刷新接上，不额外空一帧。
      arrive();
      c.setTransform(d, 0, 0, d, -left * d, -top * d);
      scene.strike(c);
    };
  }
  function draw(now) {
    const stamp = now;
    if ((linked || syncedBlade) && arrived) now = Math.max(now, arrival);
    const age = Math.max(0, now - start),
      impact = now - (clock?.strike ?? start + 2200),
      progress = casting ? now < arrival ? Math.min(.44999, .45 * age / playTitan.flightMs) : .45 + .55 * clamp((now - arrival) / tail) : clamp(age / duration),
      z = big ? impact < 0 ? .443 * clamp(age / (clock?.windup || 1990)) : .443 + .557 * clamp(impact / 2200) : reduced && !casting ? .72 : progress;
    // 群体依次结算时给最后一次碎盾留出消散时间，刀身继续原路线，不倒放。
    const t = syncedBlade && arrived ? Math.min(progress, .64 + (now - arrival) / duration) : progress;
    // 结算可能改变视口。响指是独立的全屏画布，按当前视口缩放即可。
    if (!canvas.isConnected || !big && (w !== innerWidth || h !== innerHeight)) {
      stop();
      return;
    }
    if (big ? impact >= ash.duration : t >= 1) {
      const follow = next;
      stop();
      follow?.();
      return;
    }
    // 命中信号可能在刷新时间戳之后到达，限帧只比较原始时间戳。
    const interval = stamp - previous;
    const landing = casting && !reduced && now >= Math.min(expected, arrival) - 100 && now < arrival + 120;
    const striking = landing || big && !reduced && impact >= -80 && impact < 150;
    // 命中首帧不等限帧间隔，让震动和弹指同帧开始。
    const startKick = big && !reduced && !kicked && impact >= 0;
    if (document.hidden || (!startKick && interval < (low ? striking ? 15 : 31 : landing ? 6 : 10))) {
      id = requestAnimationFrame(draw);
      return;
    }
    late = !light && interval > 27 && interval < 220 ? late + 1 : 0;
    const shaking = big && screenKick?.moving;
    if (late >= 2 && !striking && !shaking || casting && !stacked && layers.length > 1) {
      if (late >= 2) lightUntil = performance.now() + 6000;
      light = true;
      stacked = casting && layers.length > 1;
      // 同一时间至多三条轨迹，共用单个普通施法的像素预算。
      const scale = Math.min(d, leanScale, Math.sqrt((stacked ? budget / 3 : leanBudget) / (width * height)));
      if (scale < d) {
        d = scale;
        canvas.width = Math.ceil(width * d);
        canvas.height = Math.ceil(height * d);
      }
    }
    previous = stamp;
    if (veil && kick === undefined && (age >= 320 || startKick)) kick = prepareScreenKick(s, low);
    // 跟随首次命中帧，联机时以技能结算发来的落点信号为准。
    if (casting && now >= arrival && !arrived) arrive();
    if (intro) warmStoneMist();
    // 宝石和装备在起手时、响指在台词时预绘，命中后不重复测字、描边和模糊阴影。
    if (captionAt && !captionImage && (casting || k >= 8 || big && impact < 0 && clock && age > 450)) {
      const label = document.createElement("canvas"), scale = Math.max(1, d);
      const ctx = label.getContext("2d");
      if (ctx) {
        const half = captionHalf(ctx);
        label.width = Math.ceil((2 * half + F * 6 + 24) * scale);
        label.height = Math.ceil((F * 1.7 + 24) * scale);
        const x = label.width / (2 * scale), y = F * 1.2 + 12;
        ctx.scale(scale, scale);
        paintCaption(ctx, x, y, half);
        captionImage = { label, x, y, half, scale };
      }
    } else if (big && impact < 0 && age > 260) ash.warm();
    const opacity = big ? clamp(age / 215) * clamp((ash.duration - impact) / 450) : clamp(t * 10) * clamp((1 - t) * 5);
    const leading = displaysHand && hands.get(p) === hand;
    if (leading) {
      if (flight) {
        const lift = smooth(Math.max(flight.continuing ? 1 : 0, age) / (big ? 245 : casting ? 165 : 290));
        const settle = big ? smooth((impact - 34) / 270) : casting ? smooth((z - .67) / .145) : smooth((z - .775) / .205);
        if (!flight.returning && (settle > 0 || startKick)) {
          // 响指在整屏震动前取回程落点，避免把镜头偏移带到立绘上。
          flight.from = portraits.get(p)?.measure() || from;
          flight.returning = true;
        }
        flight.amount = lift * (1 - settle);
        coverHand(p, hand, flight.amount > 0);
      } else {
        coverHand(p, hand, big ? impact < 304 : casting ? reduced || z < .82 : !intro || z > .11);
      }
    }
    if (stage) {
      if ((!flight || stage.shade) && stage.opacity !== opacity) (stage.shade || root).style.opacity = stage.opacity = opacity;
      if (reduced && !casting && stage.painted) {
        id = requestAnimationFrame(draw);
        return;
      }
      stage.painted = true;
    }
    c.setTransform(d, 0, 0, d, -left * d, -top * d);
    c.clearRect(left, top, width + 2, height + 2);
    c.globalAlpha = stage && !flight ? 1 : opacity;
    if (big) {
      c.save();
      c.globalAlpha *= 1 - .87 * smooth(impact / 460);
      c.fillStyle = "#0a071ac9";
      c.fillRect(0, 0, w, h);
      c.restore();
    }
    c.globalCompositeOperation = "lighter";
    const r = Math.min(128, s * .18);
    if (big) {
      const x = w / 2,
        y = h * .45,
        b = clamp(impact / 1160);
      const elapsed = clock?.soundAt == null ? impact : now - clock.soundAt;
      const phase = veil ? clamp(elapsed / flashMs) : 0;
      const amount = smooth(phase / .17) * (1 - smooth((phase - .53) / .47));
      if (amount > 0) {
        if (!veil.isConnected) document.documentElement.appendChild(veil);
        // 先回落白光，再让全屏色差和失焦一起收回。
        veil.style.opacity = amount;
        const white = .955 * (1 - smooth((phase - .32) / .35));
        veil.style.backgroundColor = "rgba(255,255,255," + white + ")";
      } else if (veil && !veil.isConnected && age >= holdAt && impact < -100) {
        // 定姿时用低于 1/255 的透明度预热一帧全屏滤镜，不提前涂白。
        veil.style.opacity = ".003";
        document.documentElement.appendChild(veil);
      } else if (veil?.isConnected) {
        if (phase >= 1) veil.remove();
        else veil.style.opacity = "0";
      }
      if (z < .64) {
        c.save();
        c.globalAlpha *= clamp((.64 - z) * 6);
        if (amount > 0) {
          // 整屏推近时，手套和法阵只做小幅独立回摆。
          const roll = sin(tau * phase) * amount;
          c.translate(x + s * .015 * roll, y - s * .012 * amount);
          c.rotate(-.055 * roll);
          c.scale(1 + .06 * amount, 1 + .06 * amount);
          c.translate(-x, -y);
        }
        for (let j = 0; j < 6; j++) {
          const a = j * tau / 6 + (reduced ? 0 : z * 3),
            R = reduced ? 0 : s * .39 * (1 - clamp(z / .44)) ** 1.3;
          const X = x + cos(a) * R,
            Y = y + sin(a) * R;
          glow(c, X, Y, r * .85, colors[j], .7);
          if (!reduced && z < .43) stone(c, X, Y, r * .13, colors[j]);
          ring(c, x, y, s * (.28 + b * .65), colors[j], 2, a, .98);
        }
        glyph(c, x, y, s * (.26 + b * .68), col, -z, 120);
        const flash = reduced ? 0 : Math.exp(-((impact / 83) ** 2));
        // Keep the white shock behind the hand so all six colours survive the flash.
        glow(c, x, y, s * .8, "#fff0bb", flash);
        c.save();
        c.globalAlpha *= flash;
        path(c, [x - w * .48, y, x, y - 4, x + w * .48, y, x, y + 4], "#fff2bc");
        c.restore();
        if (z < .52 && leading && hand.raised) {
          c.save();
          // 弹开约 27ms 后才进入可复用的定姿。避开活动指节和渐变甲片的半透明重绘，
          // 待定姿后再淡出，仍在响指后 304ms 收尾。台词和击响时点不变。
          c.globalAlpha = flight ? 1 : 1 - smooth((impact - 34) / 270);
          c.globalCompositeOperation = "source-over";
          // Hold the middle finger against the thumb until the last syllable has ended.
          const pose = .79 * clamp(age / holdAt) + .145 * clamp((impact + 98) / 98) + .065 * clamp(impact / 115);
          fist(c, x, y, s * .51, reduced ? impact < 0 ? .79 : 1 : pose, 63, 63, true, flight);
          c.restore();
        }
        c.restore();
      }
      if (b > 0 && b < 1 && !reduced) {
        const wave = b ** .65 * Math.hypot(w, h) * .66;
        ring(c, x, y, wave, "#ffdc95", 1.6);
        ring(c, x, y, wave * .98, "#efa15345", 10);
      }
      c.globalCompositeOperation = "source-over";
      if (impact >= 0) {
        ash.draw(c, impact, shaking);
        if (startKick) {
          kicked = true;
          kick?.play(impact);
        }
      }
    } else if (k === 7) {
      for (const j of n ? [n - 1] : [0, 1, 2]) {
        // 三件装备依次显现，让冷启动栅格化分散到不同帧。
        const appear = intro && !reduced ? smooth((z - j * .055) / .14) : 1;
        if (!appear) continue;
        c.save();
        c.globalAlpha *= appear;
        const a = n ? 0 : j - 1,
          b = clamp((z - .58) * 2.65) ** 2;
        const x = (w / 2 + a * s * .28) * (1 - b) + u * b,
          y = (h * .46 + Math.abs(a) * 24) * (1 - b) + v * b;
        const size = s * (.32 - .21 * b), rotation = a * .12 + (1 - clamp(z * 3)) * .8;
        if (j === 0) showBlade(c, x, y, size, rotation, z, n === 1, light);
        else {
          glow(c, x, y, r * 1.4, col);
          glyph(c, x, y, r * (.9 - .55 * b), col, z + a, 60);
          c.globalCompositeOperation = "source-over";
          item(c, j, x, y, size, rotation, n === 3 ? owned : 0, s * .32 * d);
        }
        c.restore();
      }
    } else if (scene) {
      scene(c, z, mask, leading, (x, y, size, pose, bits, empty) => {
        const points = fist(c, x, y, size, pose, bits, owned & ~empty, false, flight);
        hand.points = points;
        return points;
      }, hands.get(p)?.points, light, linked ? Math.max(0, Math.min(now, arrival) - expected) / 1000 : 0, flight?.amount);
    } else if (blade) {
      blade(c, z, light, now);
    } else for (const [x, y] of points) {
      const release = z;
      if (release <= 0) continue;
      c.save();
      c.globalAlpha *= smooth(release / .36);
      const b = 1 - (1 - release) ** 3,
        R = r * (.42 + .64 * b);
      glow(c, x, y, R * 1.55, col, .68);
      glyph(c, x, y, R, col, z, 60);
      item(c, 1, x, y, R * 1.8, 0, 0, r * 1.06 * 1.8 * d);
      const count = light ? Math.min(stars.length, 75) : stars.length;
      for (let j = 0; j < count; j++) {
        const [a, q, f, l] = stars[j];
        const angle = a * tau + z * 1.4,
          L = (q * .9 + .16) * R * b * 1.55,
          X = x + cos(angle) * L,
          Y = y + sin(angle) * L;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X + cos(angle + .6) * f * 10, Y + sin(angle + .6) * f * 10);
        c.strokeStyle = l > .8 ? "#fffadf" : col;
        c.lineWidth = .5 + l;
        c.stroke();
      }
      c.restore();
    }
    c.globalCompositeOperation = "source-over";
    if ((casting ? hands.get(p) : focus)?.canvas !== canvas) {
      id = requestAnimationFrame(draw);
      return;
    }
    if (captionAt && !(big && clock && impact < 0)) {
      const half = captionImage?.half ?? captionHalf(c);
      const x = captionX(half);
      const y = casting ? Math.min(h - 6, scene.center[1] + scene.handSize * .47 + .63 * F) : h * captionAt;
      if (captionImage) {
        const { label, scale } = captionImage;
        c.drawImage(label, x - captionImage.x, y - captionImage.y, label.width / scale, label.height / scale);
      } else paintCaption(c, x, y, half);
    }
    id = requestAnimationFrame(draw);
  }
  function captionHalf(c) {
    c.font = "bold " + F + "px STKaiti, KaiTi, serif";
    return Math.min(maxText, c.measureText(title).width) / 2;
  }
  function captionX(half) {
    return casting ? Math.max(half + 4, Math.min(w - half - 4, scene.center[0])) : w / 2;
  }
  function paintCaption(c, x, y, half) {
    c.textAlign = "center";
    c.font = "bold " + F + "px STKaiti, KaiTi, serif";
    const bladeLabel = k === 8 || k === 7 && n === 1;
    if (bladeLabel) {
      const span = half + F * 2.35;
      c.fillStyle = band(c,x-span,y,x+span,y,["#07091a00","#0a0d24dc","#120d23eb","#0a0d24dc","#07091a00"]);
      c.fillRect(x-span,y-F*1.03,2*span,F*1.35);
      const edge = band(c,x-span,y,x+span,y,["#e1ae4c00","#dfae69be","#ffdfa266","#dfae69be","#e1ae4c00"]);
      c.fillStyle = edge;
      c.fillRect(x-span,y-F*1.03,2*span,1);
      c.fillRect(x-span,y+F*.32,2*span,1);
      for (const side of [-1,1]) {
        c.save();
        c.translate(x+side*(half+F*.62),y-F*.36);
        c.scale(side*F,F);
        emboss(c,"M-.28 0 L0 -.14 L.24 0 L0 .14Z","#593a89","#ffe6aa",.036);
        emboss(c,"M.21 0 L.62 -.1 L2.02 0 L.56 .03Z","#ffc775");
        emboss(c,"M.26 .08 L1.59 .1 L.58 .16Z","#f6edff");
        c.restore();
      }
    } else if (casting) {
      const span = half + F * .95;
      const shade = c.createLinearGradient(x - span, y, x + span, y);
      shade.addColorStop(0, "transparent");
      shade.addColorStop(.15, "rgba(9,5,18,.88)");
      shade.addColorStop(.85, "rgba(9,5,18,.88)");
      shade.addColorStop(1, "transparent");
      c.fillStyle = shade;
      c.fillRect(x - span, y - F * 1.02, span * 2, F * 1.35);
      c.strokeStyle = "#100820";
      c.lineWidth = Math.max(1.6, F * .135);
      c.strokeText(title, x, y, maxText);
    }
    c.shadowColor = "#000";
    c.shadowBlur = 6;
    const g = c.createLinearGradient(x, y - F, x, y + 3);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, col);
    c.fillStyle = g;
    c.fillText(title, x, y, maxText);
    c.shadowBlur = 0;
    if (bladeLabel) return;
    const offset = half + F * .55;
    const center = captionX(half);
    if (!casting || offset + F * 2.25 < Math.min(scene.handSize * .56, center, w - center)) {
      for (const side of [-1, 1]) path(c, [x + side * offset, y - F * .36, x + side * (offset + F * .5), y - F * .42, x + side * (offset + F * 2.25), y - F * .36, x + side * (offset + F * .5), y - F * .3], col);
    }
  }
  id = requestAnimationFrame(draw);
  return stop;
}
playTitan.flightMs = 440;
