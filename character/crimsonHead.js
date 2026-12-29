// 绯红之王。面甲和小徽记各缓存一张透明底，入场错帧单独走时间轴。
const crimsonFaces = new Map();
// 两处演出复用小尺寸离屏图层，旧版 WebView 继续用普通画布。
export function badgeCanvas(width, height) {
    if (typeof OffscreenCanvasRenderingContext2D !== "undefined" && typeof OffscreenCanvas === "function") {
        return new OffscreenCanvas(width, height);
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
}
function kingMask(small) {
    if (crimsonFaces.has(small)) return crimsonFaces.get(small);
    const density = small ? 1 : 3;
    const canvas = badgeCanvas(200 * density, 224 * density);
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.setTransform(density, 0, 0, density, canvas.width / 2, canvas.height / 2);
    c.lineCap = c.lineJoin = "round";
    function draw(d, fill, edge, w = 2) {
        const shape = new Path2D(d);
        if (fill) { c.fillStyle = fill; c.fill(shape); }
        if (edge) { c.lineWidth = w; c.strokeStyle = edge; c.stroke(shape); }
    }
    function metal(y1, y2, ...colors) {
        const g = c.createLinearGradient(0, y1, 0, y2);
        colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
        return g;
    }
    const black = "#210415", pink = "#ff94ac", red = "#e71946";
    const shell = "M0-99 C56-99 76-81 76-45 L75 17 Q74 36 62 47 L13 95 Q0 104-13 95 L-62 47 Q-74 36-75 17 L-76-45 C-76-81-56-99 0-99Z";
    // 轮廓分层柔化，首次合成也无需编译或执行大范围的模糊滤镜。
    draw(shell, null, "#ff10451c", 16);
    draw(shell, null, "#ff084539", 10);
    draw(shell, null, "#ff074b6e", 7);
    draw(shell, "#820027", "#ff7b95", 5);
    draw(shell, metal(-98, 91, "#fc3e5d", "#aa002f", "#ff2451", "#9d002e"), black, 4);
    draw("M-66-51Q-63-92 0-92Q63-92 66-51L39-48 0-54-39-48Z", red);
    draw("M-44-88Q-11-100 36-90L6-86-9-85Z", "#ff6e83");
    draw("M-65-43H65L58 35 24 63H-24L-58 35Z", metal(-43, 64, "#85002d", "#f66592", "#ff9bad"), black, 2.5);
    for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        // 额冠的反光、颞侧的硬边和内折的颧甲。
        draw("M10-69Q25-92 49-78Q63-69 62-51L44-55 25-54Z", metal(-81, -51, "#ff99b0", "#fc4770", "#e8003d"), "#940031", 1.7);
        draw("M16-69Q30-85 43-77L31-74 22-61Z", "#ffd2d7");
        draw("M68-66L73-47 71 18 63 34 62-23Z", "#690024");
        draw("M67-55L70-45 68 4 64-17Z", "#ffa3ad");
        draw("M62-31L65 14 59 33 28 59 50 54 69 35 72 20 70-37Z", "#c40a3c", black, 2);
        draw("M60 32L69 14 66 33 47 52Z", "#ff7691");
        draw("M20-12L56-9 59 26 30 51 18 37Z", metal(-13, 52, "#c52a5a", pink, "#ee4b7c"));
        draw("M20-4L52 1 47 5 24 2Z", "#8d0030");
        draw("M26 5L48 9 57 3 53 16 28 33Z", pink);
        if (!small) {
            draw("M29 9L47 12 54 8M34 14L45 16M48 28L38 39", null, "#ffd7d6", 1.6);
            draw("M16-84L10-76 4-75M5-58L23-52 38-52M55-65L59-57", null, "#ff758c", 1.5);
        }
        // 平眉、方眼和居中的小黑瞳。保持哑光，不跟随入场特效发光。
        draw("M0-48H68L64-42H0Z", "#8f0631", black, 2);
        c.fillStyle = "#190213";
        c.fillRect(18, -43, 36, 36);
        c.fillStyle = "#148641";
        c.fillRect(23, -38, 26, 26);
        c.fillStyle = "#72d48f";
        c.fillRect(26, -35, 20, 20);
        c.fillStyle = "#11070f";
        c.fillRect(33, -28, 6, 6);
        draw("M11 38L24 42 32 60 50 53 16 88 6 82Z", "#750021");
        draw("M30 63L47 55 17 84 8 80Z", "#ff174b");
        c.restore();
    }
    draw("M-14-36L0-41 14-36 15 16 10 31H-10L-15 16Z", metal(-37, 30, "#fa2d54", "#b30337", "#ed2350"), "#6d0022", 2.7);
    draw("M-12-30H12L10-20H-10ZM-11 14H11L9 21H-9Z", "#ff5976");
    draw("M-10-18L-6-17-6 11-10 12Z", "#ff9a9c");
    draw("M-12 23L12 23 8 30H-8Z", "#930025");
    draw("M-21 43Q0 35 21 43L29 60 22 66H-22L-29 60Z", black, "#730025", 2.5);
    draw("M-18 45Q0 41 18 45L23 53-23 53ZM-22 57H22L19 62H-19Z", "#fff4e8");
    draw("M-14 45V50M-5 43V50M5 43V50M14 45V50M-10 58V62M0 58V62M10 58V62", null, "#846373", small ? 2.6 : 1.6);
    draw("M-26 67L0 70 26 67 8 94H-8Z", metal(67, 96, "#ff3559", "#bc002f"), black, 2.6);
    draw("M-17 72H17L9 77H-11ZM-10 81H4L-5 90Z", "#ff7286");
    crimsonFaces.set(small, canvas);
    return canvas;
}

// 坐标原点在脸中央。绯红之王的短促错帧只发生在入场，万我的小尺寸保持轮廓完整。
export function drawCrimsonHead(ctx, height, t, small = false) {
    const sprite = kingMask(small);
    ctx.save();
    ctx.scale(height / 200, height / 200);
    ctx.imageSmoothingEnabled = true;
    if (!small && t < .29) {
        const slip = Math.sin(31 * t) * (1 - t / .29) * 29;
        ctx.save();
        ctx.globalAlpha *= .45;
        ctx.drawImage(sprite, -100 + slip, -112, 200, 224);
        ctx.restore();
    }
    ctx.drawImage(sprite, -100, -112, 200, 224);
    ctx.restore();
}
