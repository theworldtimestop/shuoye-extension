import { get } from "noname";

// 只给杜姆的长定义使用无限手套的七种颜色。装备沿用原来的配色和动态说明。
const colors = ["#cb8bff", "#69c3ff", "#ff8084", "#69ecab", "#ffe07b", "#ffa85f", "#ffedb1"];
const styleId = "sy-long-info-style";

function addStyle() {
    const sheet = document.createElement("style");
    sheet.id = styleId;
    sheet.textContent = `
    /* 百分比按无名杀缩放后的游戏窗口计算。原生词条二次定位时不能把标题移出屏幕。 */
    #window>.dialog.popped.sy-long-info{
        --sy-width:min(400px,calc(100% - 20px));
        width:var(--sy-width)!important;max-width:none!important;min-width:0!important;
        box-sizing:border-box;max-height:calc(100% - 20px)!important;min-height:0!important;height:auto!important;
        top:50%!important;bottom:auto!important;right:auto!important;
        left:clamp(10px,var(--sy-left,calc((100% - var(--sy-width))/2)),calc(100% - var(--sy-width) - 10px))!important;
        transform:translateY(-50%)!important;animation:none!important;
        display:flex;flex-direction:column;overflow:hidden!important;
    }
    #window>.dialog.popped.sy-long-info.sy-long-tip{z-index:2147483000!important}
    #window>.dialog.popped.sy-long-info.sy-doom-definition{
        --sy-width:min(520px,calc(100% - 20px));background:#041811fc!important;
        box-shadow:0 4px 25px #000a,0 0 0 1px #65cb928c!important
    }
    #window>.dialog.popped.sy-long-info>.content-container{
        position:relative!important;display:block;flex:0 1 auto;min-height:0;height:auto!important;
        overflow-y:auto!important;overflow-x:hidden!important;overscroll-behavior:contain;
        scrollbar-width:thin;scrollbar-color:#afc4bc66 transparent;touch-action:pan-y;
    }
    #window>.dialog.popped.sy-long-info>.content-container>.content{
        position:relative!important;display:block;left:0;top:0;height:auto;max-width:100%;
    }
    #window>.dialog.popped.sy-long-info .content>.sy-long-copy{
        width:calc(100% - 28px)!important;margin:8px 14px 12px!important;text-align:left!important;
        display:block!important;padding:3px 0 0;white-space:normal;
    }
    #window>.dialog.popped.sy-long-info .sy-long-copy>.text,
    #window>.dialog.popped.sy-long-info .sy-long-gear{
        display:block!important;box-sizing:border-box;width:100%!important;max-width:none!important;
        margin:0!important;padding:0!important;font-size:16px!important;line-height:1.5!important;
        white-space:normal!important;text-align:left!important;letter-spacing:normal;overflow-wrap:anywhere;
        text-shadow:0 1px 1px #000;-webkit-text-stroke:0;-webkit-text-fill-color:currentColor;
    }
    #window>.dialog.popped.sy-long-info .sy-long-gear{display:inline-block!important;width:calc(100% - 76px)!important}
    .sy-long-info .sy-long-line{display:block;line-height:inherit;white-space:normal;text-align:left}
    .sy-long-info .sy-long-line+.sy-long-line{margin-top:3px}
    .sy-long-info .sy-long-line>b,.sy-long-info .sy-long-line[data-topic]::before{
        font-weight:700;white-space:nowrap;
    }
    .sy-long-info .sy-long-line[data-topic]::before{content:"【" attr(data-topic) "】"}
    .sy-doom-definition .sy-doom-title{font-size:20px;line-height:1.45}
    `;
    document.head.appendChild(sheet);
}

// 保留本体创建的 dialog、滚动容器和关闭操作。放置完成后只读取水平坐标，缩放时由 CSS 限制边界。
function sheet(dialog, tip) {
    dialog.classList.add("sy-long-info");
    if (tip) {
        dialog.classList.add("sy-long-tip");
        // 用词条自带的遮罩关闭。滚动或缩放窗口时，鼠标移出正文仍能继续阅读。
        dialog.clickintro = true;
    }
    queueMicrotask(() => {
        if (dialog.style.left.endsWith("px")) dialog.style.setProperty("--sy-left", dialog.style.left);
    });
}

function line(text) {
    const row = document.createElement("span");
    row.className = "sy-long-line";
    row.textContent = text;
    return row;
}

export function showDefinition(dialog, info, topics) {
    dialog.classList.add("sy-doom-definition");
    dialog.add('<span class="sy-doom-title">虚界技（超）</span>');
    const box = dialog._place_text = dialog.add('<div class="text"></div>');
    box.classList.add("sy-long-copy");
    // 只用原文划分段落。小标题由样式显示，复制正文或读取词条仍是原文。
    let start = 0;
    for (let i = 0; i < topics.length; i++) {
        const end = i + 1 === topics.length ? info.length : info.indexOf(topics[i + 1][1], start + 1);
        if (end < 0) continue;
        const row = line(info.slice(start, end));
        row.style.color = colors[i % colors.length];
        row.dataset.topic = topics[i][0];
        box.firstElementChild.appendChild(row);
        start = end;
    }
    sheet(dialog,true);
}

function groupGear(body, id) {
    // 手套已经按实际宝石数生成分色文本。保留本体生成的链接和其他扩展插入的交互节点。
    if (!body || body.querySelector(":not(br)")) return;
    if (id === "shuoye_abishu") {
        const parts = body.textContent.split(/(?=[①②③④⑤⑥⑦])/);
        if (parts.length > 1) body.replaceChildren(...parts.map(line));
    } else if (id.startsWith("shuoye_wj_")) {
        const parts = Array.from(body.childNodes).filter(n => n.nodeType === 3).map(n => n.data);
        if (!parts.length || !parts.every(s => s.includes("："))) return;
        body.replaceChildren(...parts.map(s => {
            const split = s.indexOf("：");
            const row = line(s.slice(split));
            const name = document.createElement("b");
            name.textContent = s.slice(0,split);
            row.prepend(name);
            return row;
        }));
    }
}

export function installLongInfo(pack) {
    if (document.getElementById(styleId)) return;
    addStyle();
    const equipment = new Set(Object.keys(pack.card).filter(id =>
        pack.card[id].type === "equip" && get.plainText(pack.translate[id + "_info"] || "").length > 120
    ));
    // 图鉴、武将技能链接、局内装备共用 nodeintro。等待原生 cardPrompt 写好当前信息再排版。
    const original = get.nodeintro;
    get.nodeintro = function (node, simple, evt, popup) {
        const tip = popup?.id === "poptip";
        const dialog = original.apply(this, arguments);
        if (!dialog?.content || !node?.classList) return dialog;
        if (node.classList.contains("card")) {
            const id = node.extraEquip?.[1] || node.link?.name || node.name || node.link?.[2];
            const box = dialog._place_text;
            if (equipment.has(id) && !dialog.isNotCard && box?.firstElementChild) {
                box.classList.add("sy-long-copy");
                groupGear(box.firstElementChild,id);
                if (tip) dialog.id = "poptip";
                sheet(dialog,tip);
            }
        } else if (node.classList.contains("player")) {
            for (const card of dialog.content.querySelectorAll(".skill>.card[data-card-name]")) {
                const body = card.parentElement.nextElementSibling;
                if (!body || !equipment.has(card.dataset.cardName)) continue;
                body.classList.add("sy-long-gear");
                groupGear(body, card.dataset.cardName);
                if (!dialog.classList.contains("sy-long-info")) sheet(dialog,tip);
            }
        }
        return dialog;
    };
}
