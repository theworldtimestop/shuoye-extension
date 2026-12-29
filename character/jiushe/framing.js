import {roster} from "./roster.js";
import {translations} from "./texts.js";

// 十周年 UI 的按钮会在读完 _ab 后再次截字。只给这组长名换显示文字，
// 保留按钮、次数与锁定图标，不接管点击或监听每次技能栏刷新。
function skillLabelCSS(){
    let css="";
    for(const [key,name] of Object.entries(translations())){
        if(!key.endsWith("_ab"))continue;
        const id=key.slice(0,-3);
        const button=`:is(.skill-control,.skill-controlzuoshou,.gskill-control) :is(.skillitem,.xiandingji)[data-id="${id}"]`;
        const label=`:is(${button},.baby_skill_box[data-skill="${id}"])`;
        const twoLines=name.length>5;
        const text=twoLines?name.replace("·","·\\A "):name;
        css+=`
${label}{font-size:0!important;text-indent:0!important;display:inline-flex!important;align-items:center;justify-content:center;min-width:${twoLines?66:54}px;${twoLines?"min-height:28px;":""}}
${button}>.skillitem-child{display:none!important}
${label}::after{content:"${text}";font-size:${twoLines?"12px":"clamp(12px,calc(var(--w,75px) * .2),16px)"};line-height:1.08;letter-spacing:0;text-align:center;white-space:pre;pointer-events:none}
${button}:has(>.skillitem-child)::after{-webkit-text-fill-color:#ffe598;-webkit-text-stroke:0;text-shadow:0 1px 2px #190e03,0 0 3px #190e03}
`;
    }
    return css+`
/* 被动技的结算子项有时也被列出来，只有本体同在时才收起重名的一项。 */
:is(.skill-control,.skill-controlzuoshou):has([data-id="syjs_tears"]) .skillitem[data-id="syjs_tear_limit"],
:is(.skill-control,.skill-controlzuoshou):has([data-id="syjs_border"]) .skillitem[data-id="syjs_border_use"]{display:none!important}
/* 只收紧旧设的两行长技能栏，现版两仪式共用立绘，不按立绘匹配。 */
.menubg.charactercard:has(.syjs-wide-tabs)>.characterskill>.menubutton.large{font-size:15px;margin-right:5px}
`;
}

// 以横向取景宽度与人物锚点描述裁切。只调本组卡框内的 CSS，不改原图，也不覆盖同图的现版。
// [背景宽度相对于卡框宽度的百分比, 水平位置, 垂直位置]
export const frames={
    gojo:[130,48,32], satoru:[372,31,37], laoxin:[258,32,0],
    nuoji:[149,49,12], hunling:[124,50,30], moon:[139,46,8], frog:[133,28,0],
    lambda:[136,35,70], ink:[145,57,20], yuji:[148,59,3], ocean:[147,57,60],
    glory:[143,46,38], wukong:[141,44,100], aio:[400,48,41],
};
export function framingCSS(){
    let css=skillLabelCSS();
    for(const [id,,,,,,,file] of roster){
        if(!frames[id])continue;
        const [s,x,y]=frames[id];
        const asset='[style*="syjs_'+id+'.'+file+'"]';
        // 十周年 UI 隐藏按钮本身的背景，另用子节点继承图片。只校正使用本包
        // 原图的图层，另配的露头皮肤仍由 UI 扩展自己定位。
        const layers=[
            ':is(.avatar,.avatar2,.character,.button,.fullskin,.character-image)'+asset,
            '.button.character'+asset+'>.character:not(.has-outcrop):not([style*="background-image"])'
        ];
        css+=layers.join(',')+'{background-size:'+s+'% auto!important;background-position:'+x+'% '+y+'%!important;background-repeat:no-repeat!important}\n';
    }
    return css+`
/* 悟空的竖框贴底取景。方形小头像少上移一点，避免切到头冠。 */
:is(.player.minskin,.player:not(.fullskin,.fullskin2),#historybar) :is(.avatar,.avatar2):not(.primary-avatar,.deputy-avatar)[style*="syjs_wukong.webp"],
.button.character:not(.longcharacter,.buttons > .button,.decadeUI)[style*="syjs_wukong.webp"]{background-position-y:70%!important}
/* 实战按框高取景，盖过新版布局的强制顶对齐。原版给金箍棒装备栏留出脸下方的空间。 */
#window #arena>.player>:is(.avatar,.avatar2,.primary-avatar,.deputy-avatar):not(.has-outcrop)[style*="syjs_wukong.webp"]{
    background-size:auto 135%!important;background-position:44% 100%!important;background-repeat:no-repeat!important
}
/* 十周年的装备栏另有位置，主副将保持图鉴里的相对高度。 */
#window #arena>.player>:is(.primary-avatar,.deputy-avatar):not(.has-outcrop)[style*="syjs_wukong.webp"]{
    background-size:auto 121%!important
}
#window noname-poptip[poptip^="syjs_link_"]{cursor:pointer;white-space:nowrap;text-underline-offset:0.14em}
#window > #poptip.syjs-tip{background-color:#202631}
#window > #poptip.syjs-tip .text{line-height:1.45}
.card.syjs-backed {background:repeating-linear-gradient(45deg,#1b232e 0 3px,#232e37 4px 5px)!important;color:#efdcb7!important}
.card.syjs-backed>* {visibility:hidden!important}
.card.syjs-backed::before {content:"符";position:absolute;inset:7px;outline:1px solid #aa7b4d;outline-offset:2px;border:1px solid #c99456;display:grid;place-items:center;font:bold 44px KaiTi,serif;color:#954131;background:radial-gradient(ellipse,#f4d098,#d0a668 67%,#8d5b36)}
.card.syjs-backed::after {content:attr(data-syjs-face);position:absolute;bottom:10%;left:8%;right:8%;padding:2px 0;background:#3c2520f2;font:bold 14px/18px KaiTi,serif;text-align:center;color:#ffdf9c;text-shadow:none}
`;
}
// 原版和十周年 UI 的武将标记共用 skillintro，它直接截前两字，不走 _ab。
// 只补回两张旧设的标题，仍由原函数处理学技时的灰色状态和所有技能正文。
function installMarkLabels(get){
    const original=get?.skillintro;
    if(typeof original!=="function")return;
    get.skillintro=function(name,...args){
        let html=original.call(this,name,...args);
        if((name!=="syjs_shiki"&&name!=="syjs_ocean")||typeof html!=="string")return html;
        for(const skill of get.character(name,3)||[]){
            if(!skill.startsWith("syjs_"))continue;
            const title=get.translation(skill,"skill");
            if(title.length>2)html=html.replace(">【"+title.slice(0,2)+"】</div>",">"+title+"</div>");
        }
        return html;
    };
}
export function installFrames(get){
    if(document.getElementById("syjs-framing"))return;
    const style=document.createElement("style");
    style.id="syjs-framing";
    style.textContent=framingCSS();
    document.head.append(style);
    installMarkLabels(get);
}
