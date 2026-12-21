// 沿用 heroVfx 的座位坐标、路径缓存和生命周期。
export function drawCombat(c, kind, t, p, path, ring, radial) {
    const gold = "#ffc65a", ice = "#79edff", white = "#fffef2", violet = "#977aff";
    const pulse = Math.sin(Math.PI * t);
    function orb(x, y, r, color) {
        const g = c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,white);
        g.addColorStop(.19,color);
        g.addColorStop(1,color+"00");
        c.fillStyle=g;
        c.fillRect(x-r,y-r,2*r,2*r);
    }
    function sparks(color, u, count) {
        radial(count, i => {
            c.translate(0,-(16+u*(59+i*17%54)));
            c.scale(.5+i%3*.3,.4+p);
            path("M0 -10L2 0L0 6L-2 0Z",i%3 ? color : white);
        });
    }
    switch (kind) {
        case "tide": case "surge": case "tideGuard": {
            c.rotate((kind==="surge"?-1:1)*p*2.2);
            radial(3,i=>{
                c.translate(0,-15*p);
                path("M-88 7Q-90 -70 -24 -85C40 -98 55 -47 19 -44Q36 -67 3 -65Q-44 -62 -88 7Z","#2253ba");
                path("M-83 -17Q-62 -84 -9 -85Q45 -86 31 -52Q30 -72 6 -70L-6 -59L-2 -70Q-48 -63 -83 -17Z",ice);
                path("M-62 -55Q-8 -110 28 -73Q11 -84 -2 -77L-1 -84Z",white);
                ring(49,-64-20*p,3,5,white);
                ring(56,-72-24*p,2,2,ice);
            });
            c.rotate(-(kind==="surge"?-1:1)*p*2.2);
            if(kind==="tideGuard"){
                c.scale(.6+.4*p,.6+.4*p);
                path("M0 -47L40 -30Q43 27 0 56Q-43 27 -40 -30Z","#13366daf");
                path("M0 -47L40 -30Q43 27 0 56Q-43 27 -40 -30Z",gold,3);
                path("M0 41L-28 -16L-6 -5L0 -30L6 -5L28 -16Z",white);
            } else sparks(ice,p,15);
            break;
        }
        case "valor": case "aegis": case "strike": case "seal": case "duel": {
            const seal=kind==="seal", blades=kind==="strike"||kind==="duel";
            if(!blades){
                radial(6,i=>{
                    c.rotate(.5*t);
                    c.translate(0,seal?-103+48*p:-32-34*p);
                    path("M0 -37L12 -5L0 18L-12 -5Z","#34296f");
                    path("M0 -37L12 -5L0 18Z",i%2?ice:violet);
                    path("M0 -37L12 -5L0 18L-12 -5Z",gold,1.5);
                });
                if(seal){
                    c.rotate(Math.PI/4);
                    radial(4,()=>path("M-48 -30H48L29 -24H-29Z",gold));
                    orb(0,0,27,violet);
                } else if(kind==="aegis"){
                    path("M0 -53L49 -30L38 24L0 60L-38 24L-49 -30Z","#30268eaa");
                    path("M0 -53L49 -30L38 24L0 60L-38 24L-49 -30Z",gold,3);
                    path("M0 -47L20 -7L0 46L-20 -7Z",ice);
                    path("M0 -47L0 46L-20 -7Z",white);
                } else {
                    for(const sign of [-1,1]){
                        c.save(); c.scale(sign,1);
                        for(let j=0;j<4;j++){
                            c.rotate(.17+.14*p);
                            path("M5 17L40 -48L70 -75L54 -28Z",j%2?ice:violet);
                            path("M5 17L70 -75L45 -30Z",white);
                        }
                        c.restore();
                    }
                    orb(0,7,39,gold);
                }
            } else {
                for(const sign of kind==="duel"?[-1,1]:[1]){
                    c.save(); c.rotate(sign*(.55+.4*p));
                    c.translate(0,-57+72*p);
                    path("M0 100L-15 -39L0 -64L15 -39Z",violet);
                    path("M0 100L0 -64L12 -39Z",white);
                    path("M-46 -64L0 -48L46 -64L25 -43L0 -35L-25 -43Z",gold);
                    path("M0 -89L8 -62L0 -43L-8 -62Z",ice);
                    c.restore();
                }
                sparks(gold,p,20);
            }
            break;
        }
        case "sixEyes":
            c.scale(1,.2+.8*pulse);
            path("M-78 0Q0 -78 78 0Q0 78 -78 0Z","#041a40dc");
            path("M-78 0Q0 -78 78 0Q0 78 -78 0Z",ice,3);
            ring(0,0,30,30,white);
            c.rotate(t);
            radial(36,i=>path("M0 -29L2 -13L-2 -13Z",i%3?ice:"#2882ff"));
            radial(6,()=>orb(0,-24,7,white));
            break;
        case "red": case "blue": case "purple": {
            const mix=kind==="purple", pull=kind==="blue";
            const color=mix?"#c264ff":pull?"#228aff":"#ff2347";
            const u=mix?Math.max(0,(t-.4)/.6):t;
            if(mix && t<.37){
                const d=85*(1-t/.37);
                c.rotate(t*5);
                orb(-d,0,44,"#168aff"); orb(d,0,44,"#ff173e");
            } else {
                c.rotate(t*2);
                orb(0,0,mix?100:69,color);
                if(mix) radial(7,()=>path("M0 -13L-11 -41L1 -39L-12 -94L8 -31L-2 -34Z","#edcaff"));
                sparks(color,pull?1-u:u,26);
                radial(3,()=>{
                    c.scale(1,.24+.33*u);
                    const r=18+88*(pull?1-u:u);
                    ring(0,0,r,r,color,5); ring(0,0,r-3,r-3,white,1.3);
                });
            }
            break;
        }
        case "reverse": case "north": case "infinity":
            if(kind==="reverse"){
                c.translate(0,33-53*p);
                radial(4,()=>path("M-7 0V-34H7V0Z","#78ffca"));
                orb(0,0,29,white);
            } else if(kind==="north"){
                radial(8,()=>path("M0 -98L6 -49L0 -23L-6 -49Z",gold));
                orb(0,0,70,ice);
            } else {
                c.rotate(-.35);
                for(let j=0;j<9;j++){
                    const r=38+j*(5+2*Math.cos(t*7));
                    ring(0,0,r,r*(.45+.25*t),j%2?white:ice,1.3);
                }
            }
            sparks(ice,p,14);
            break;
        default: return false;
    }
    return true;
}

// 整条光线共用透视消失点，亮带沿光线从外向内扫过。
let stopDomain;
export function domain(seat, light) {
    const layer = document.createElement("canvas");
    const c = layer.getContext("2d");
    if (!c) return;
    stopDomain?.();
    layer.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9000;transition:none";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
    const rect = layer.getBoundingClientRect();
    const scale = Math.min(1, (light ? 900 : 1680) / Math.max(rect.width, rect.height, 1));
    const w = layer.width = Math.max(1, rect.width * scale);
    const h = layer.height = Math.max(1, rect.height * scale);
    const colors = ["#ff155d", "#f331ac", "#b446ff", "#ffaddf", "#ffedf9"];
    const beams = [];
    for (let i = 0; i < (light ? 75 : 146); i++) {
        const angle = i % 3 ? Math.random() * Math.PI * 2 : Math.PI / 2 + (Math.random() - .5) * .87;
        const x = Math.cos(angle), y = Math.sin(angle);
        const edge = .56 * Math.min(w / Math.abs(x), h / Math.abs(y));
        const strength = Math.random() ** 2;
        beams.push({ x, y, edge, color: colors[i % colors.length], strength,
            width: (.65 + strength * 3.7) * Math.max(.7, h / 670),
            phase: Math.random(), speed: 1.3 + Math.random() * 2.8 });
    }
    const start = performance.now();
    let frame;
    function stop() {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        layer.remove();
        if (stopDomain === stop) stopDomain = null;
    }
    stopDomain = stop;
    const timer = setTimeout(stop, 3000);
    function tick(now) {
        const t = Math.max(0, (now - start) / 2430);
        if (t >= 1 || document.hidden) return stop();
        const fade = Math.min(1, t * 9, (1 - t) * 7);
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, w, h);
        c.globalCompositeOperation = "source-over";
        c.globalAlpha = fade;
        c.fillStyle = "rgba(17,0,19,.56)";
        c.fillRect(0, 0, w, h);
        c.globalCompositeOperation = "lighter";
        for (const b of beams) {
            const u = (b.phase + t * b.speed) % 1;
            const near = Math.max((.025 + b.phase * .065) * h / b.edge, 1 - t * 6 + b.phase * .37);
            const far = Math.min(1, (1 - t) * (5 + b.phase * 3));
            if (near >= far) continue;
            c.setTransform(b.x, b.y, -b.y, b.x, w / 2, h / 2);
            const power = fade * (.23 + .72 * b.strength) * (.8 + .2 * Math.sin(u * 6.28));
            function ray(a, z, width, color, opacity) {
                if (a >= z) return;
                c.globalAlpha = power * opacity;
                c.fillStyle = color;
                c.beginPath();
                c.moveTo(a * b.edge, -a * width);
                c.lineTo(z * b.edge, -z * width);
                c.lineTo(z * b.edge, z * width);
                c.lineTo(a * b.edge, a * width);
                c.fill();
            }
            ray(near, far, b.width * 5, b.color, .055);
            ray(near, far, b.width * 1.8, b.color, .17);
            ray(near, far, b.width * .55, b.color, .8);
            const head = 1 - 1.55 * u;
            ray(Math.max(near, head), Math.min(far, head + .55), b.width * .31, "#ffeafa", 1);
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
}
