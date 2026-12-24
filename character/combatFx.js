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
        // 卫岳：烟雨汇流、双角护舰、金色踏浪。浪头与尾迹分两层运动。
        case "tide": case "surge": case "tideGuard": {
            const guard = kind === "tideGuard", dash = kind === "surge";
            const blue = "#1264bc", foam = "#baffff", navy = "#092655";
            c.shadowBlur *= .35;
            const wave = (side, x, y, scale) => {
                c.save();
                c.translate(x, y);
                c.scale(side * scale, scale);
                path("M-98 2Q-46 27 -6 -15C20 -42 9 -85 53 -84Q83 -83 76 -56Q69 -38 54 -48Q64 -46 64 -60Q51 -77 44 -52Q39 -27 69 -29Q55 -12 39 -18Q46 -5 68 -8C11 22 -30 39 -98 2Z",blue);
                path("M-94 4Q-33 32 1 -14C20 -39 25 -83 52 -82Q33 -73 35 -45Q36 -20 55 -26Q43 -14 32 -21Q35 -9 53 -6Q25 -8 17 -28Q2 23 -68 16Z","#25c8ec");
                path("M-88 6Q-21 28 4 -28Q16 -57 11 -66Q20 -64 20 -53C30 -96 77 -95 78 -64Q72 -38 54 -48C81 -47 68 -90 42 -71L39 -61Q30 -68 27 -45L22 -49Q-2 29 -88 6Z",foam);
                path("M-51 17Q-5 29 26 -12 M-23 16Q6 20 33 0",white,1.4);
                for (let i=0; i<6; i++) {
                    c.save();
                    c.translate(17+i*11, -55-(17+i%3*13)*pulse+8*Math.sin(i*4+t*6));
                    c.rotate(i*.7);
                    path("M0 -6Q6 3 0 4Q-4 3 0 -6Z",i%2 ? ice : white);
                    c.restore();
                }
                c.restore();
            };
            if (dash) {
                c.rotate(-.45);
                const u = Math.min(1,t*2.1);
                c.translate(-70+112*u, 24-33*u);
                c.scale(.87,.87);
                wave(1,-21,34,.76);
                path("M-151 32Q-37 27 49 -23L16 2 42 -2Q-35 31 -151 32Z","#ffad32");
                path("M-154 30Q-18 19 54 -26Q-21 30 -154 30Z","#fff7ae");
                for (let i=0;i<3;i++) {
                    c.translate(i ? -32 : 22,i ? 11 : -10);
                    c.scale(.84,.84);
                    path("M0 -20Q2 -3 15 0Q1 2 0 21Q-1 2 -15 0Q-2 -3 0 -20Z",white);
                }
            } else if (guard) {
                c.translate(0,46-24*p);
                wave(-1,4,28,.8*p);
                wave(1,-4,36,.81*p);
                c.scale(p,p);
                const hull="M0 -25L38 -36Q41 20 0 52Q-41 20 -38 -36Z";
                path(hull,"#092655df");
                path(hull,"#ffd782",2.4);
                for (const side of [-1,1]) {
                    c.save();
                    c.scale(side,1);
                    path("M0 41L6 12 28 -17Q27 13 0 41Z",blue);
                    path("M2 32L6 9 27 -12 12 13Z",ice);
                    path("M5 -7Q27 -32 12 -66Q40 -41 19 -13L10 -4Z",navy);
                    path("M7 -8Q24 -31 17 -53Q33 -34 18 -15Z",ice);
                    path("M17 -20L24 -25M18 -28L26 -33M17 -37L25 -41",blue,2);
                    c.restore();
                }
                path("M0 -20L7 -6 0 12 -7 -6Z",gold);
                orb(0,-5,10,"#ffca56");
            } else {
                for (let i=0;i<20;i++) {
                    c.save();
                    c.translate(i*41%135-66,(i*61+225*t)%171-91);
                    c.globalAlpha *= .34+i%4*.13;
                    path("M5 -16L0 0",i%3 ? ice : white,1.2);
                    c.restore();
                }
                c.translate(0,63-14*p);
                ring(0,0,74*p,13*p,ice,1.5);
                ring(0,0,58*p,9*p,white,1);
                wave(1,-3,1,.48+.44*p);
                c.translate(-22, -64*p);
                path("M0 -24C-4 -12 -21 5 0 11C19 6 6 -10 0 -24Z",blue);
                path("M0 -24C-4 -12 -21 5 0 11C19 6 6 -10 0 -24Z",foam,2);
                orb(-2,0,7,ice);
            }
            break;
        }
        // 无极圣武：金色拳铠、蓝白机械翼和长锋共用同一套装甲层次。
        case "valor": case "aegis": case "strike": case "seal": case "duel": {
            const navy="#151c49", steel="#a0b6ff", core="#39eaff";
            const impact = Math.min(1,Math.max(0,(t-.32)/.55));
            c.shadowBlur *= .32;
            function fin() {
                path("M0 0L13 -39 68 -80 55 -43 25 -3 10 7Z",navy);
                path("M5 -4L18 -38 68 -80 35 -35 22 -9Z",white);
                path("M18 -4L42 -43 62 -68 52 -44 28 -10Z",steel);
                path("M14 -9L29 -34 23 -15Z",core);
                path("M5 -3L15 -38 37 -55M32 -15L49 -39",gold,2);
            }
            function flare() {
                if (!impact) return;
                c.save();
                c.globalAlpha *= 1-impact*.8;
                ring(0,0,87*impact,87*impact,core,2);
                radial(12,i=>{
                    c.translate(0,impact*(53+i%3*12));
                    c.scale(.8,.5+i%4*.23);
                    path("M0 -9L3 3 0 30 -2 3Z",i%2?white:gold);
                });
                c.restore();
            }
            if (kind==="valor" || kind==="aegis") {
                const block = kind==="aegis";
                c.translate(0,36-10*p);
                if (block) flare();
                for (const side of [-1,1]) {
                    c.save();
                    c.scale(side,1);
                    c.translate(block ? 62-61*p : 12,block ? -14 : 0);
                    for(let j=0;j<3;j++){
                        c.save();
                        c.rotate(block ? -.18+j*.64 : -.55+j*.54*p);
                        const size = block ? (.61+j*.05) : (1-j*.14)*(.58+.42*p);
                        c.scale(size,size);
                        fin();
                        c.restore();
                    }
                    c.restore();
                }
                if (block) {
                    c.scale(p,p);
                    path("M0 -44L28 -4 0 35 -28 -4Z",navy);
                    path("M0 -44L28 -4 0 35 -28 -4Z",gold,2);
                    path("M-17 -7L0 4 17 -7 0 22Z",steel);
                    orb(0,-8,21,"#34dfff");
                } else {
                    path("M-39 -20L-7 -5 0 -29 8 -5 39 -20 0 23Z",gold);
                    path("M-26 -12L0 1 26 -12 0 15Z",white);
                    orb(0,-3,14,"#ffac33");
                }
            } else if (kind==="strike") {
                c.rotate(-.42);
                const u=Math.min(1,t/.32);
                c.translate(-86+94*u-14*impact,0);
                c.scale(.51+.36*u,.51+.36*u);
                flare();
                path("M-98 -28L-30 -25 -10 27 -95 17 -62 8Z",navy);
                path("M-97 -27L-42 -22 -27 -2 -82 -15Z",steel);
                path("M-98 12L-45 1 -39 12 -85 11Z",core);
                path("M-52 -32L-5 -39 30 -21 22 26 -34 32 -58 9Z",navy);
                path("M-51 -30L-8 -35 7 -15 -24 -7 -48 -12Z",white);
                path("M-45 -5L-16 0 2 24 -30 27Z",steel);
                for(let i=0;i<4;i++){
                    c.save();
                    c.translate(5+Math.sin(i)*5,-32+i*15);
                    path("M-8 0L17 -2 25 4 21 13 -1 14 -9 9Z","#b75e11");
                    path("M-8 0L17 -2 23 4 17 9 -2 9Z",gold);
                    path("M-6 1L14 -1 19 2 -1 5Z",white);
                    c.restore();
                }
                path("M-19 7L-2 -9 9 -3 2 17 -16 22Z",navy);
                path("M-16 9L-2 -6 5 -2 0 13 -13 18Z",gold);
                orb(34,0,7+14*pulse,"#ffab24");
            } else if (kind==="seal") {
                c.rotate(Math.PI*.25);
                radial(4,()=>{
                    c.translate(0,-102+64*p);
                    path("M-32 -13L-11 -9 0 1 11 -9 32 -13 7 13 0 25 -7 13Z",navy);
                    path("M-30 -12L0 5 30 -12 0 16Z",gold);
                    path("M-16 -3L0 8 16 -3",white,1.7);
                });
                c.rotate(-Math.PI*.25);
                c.scale(p,p);
                path("M-28 -5L0 -16 28 -5 0 12Z",navy);
                path("M-28 -5L0 -16 28 -5 0 12Z",core,2);
                path("M0 -13L5 -3 0 9 -5 -3Z",white);
            } else {
                c.translate(0,8);
                flare();
                for (const side of [-1,1]) {
                    c.save();
                    c.rotate(side*.76);
                    c.scale(.89,.89);
                    c.translate(0,-84+93*Math.min(1,t/.32));
                    path("M0 44L-13 -53 -5 -83 4 -83 13 -53Z",navy);
                    path("M0 44L-11 -54 -4 -75 0 -37Z",white);
                    path("M0 44L0 -37 5 -65 10 -52Z",steel);
                    path("M-7 -57L0 -85 7 -57 0 -30Z",core);
                    path("M-31 -89L0 -69 31 -89 15 -62 0 -51 -15 -62Z",gold);
                    path("M-22 -80L0 -68 22 -80 0 -61Z",white);
                    c.restore();

                }
                orb(0,0,29*pulse,"#ffac27");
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
    let frame, nextDraw = 0;
    function stop() {
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        layer.remove();
        if (stopDomain === stop) stopDomain = null;
    }
    stopDomain = stop;
    const timer = setTimeout(stop, 3000);
    function ray(b, power, a, z, width, color, opacity) {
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
    function tick(now) {
        const t = Math.max(0, (now - start) / 2430);
        if (t >= 1 || document.hidden || !layer.isConnected) return stop();
        const step = 1000 / (light ? 30 : 60);
        if (now + 1 < nextDraw) {
            frame = requestAnimationFrame(tick);
            return;
        }
        nextDraw = Math.max(now, nextDraw) + step;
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
            ray(b, power, near, far, b.width * 5, b.color, .055);
            ray(b, power, near, far, b.width * 1.8, b.color, .17);
            ray(b, power, near, far, b.width * .55, b.color, .8);
            const head = 1 - 1.55 * u;
            ray(b, power, Math.max(near, head), Math.min(far, head + .55), b.width * .31, "#ffeafa", 1);
        }
        frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
}
