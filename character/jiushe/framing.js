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

// 常规卡框按宽取景，左右双将和长单将按高取景，避免框变窄后上下露底。
// [常规宽度%, 水平位置%, 垂直位置%, 窄框高度%]
export const frames={
    gojo:[130,48,32,108], satoru:[372,31,37,109], laoxin:[258,32,0,111],
    nuoji:[149,49,12,105], hunling:[124,50,30,105], frog:[133,28,12,146],
    lambda:[136,35,70,113], ink:[145,57,20,121], yuji:[148,59,11,123], ocean:[147,41,60,114],
    glory:[143,46,38,142], wukong:[141,44,100,135], aio:[400,48,41,182],
};
// 十周年的主副将使用独立节点，按框高取景。孙悟空在本体要给金箍棒装备栏留出空间。
const decadeFrames={
    ocean:[114,24,35], yuji:[112,59,50], frog:[146,28,22], wukong:[121,44,100], glory:[142,46,12],
};
// 长布局对手和长布局二的所有座位上下分框，斜分界会遮住副将顶部。
// [主将垂直位置%, 副将垂直位置%]，上下两栏各自对准人脸。
const stackedY={
    gojo:[32,19], satoru:[48,35], laoxin:[0,0], nuoji:[10,0], hunling:[30,8],
    frog:[12,5], lambda:[48,30], ink:[20,6], yuji:[11,0],
    ocean:[40,19], glory:[29,12], wukong:[100,0], aio:[35,30],
};
const tallSeat='#window #arena.long:not(.mobile.fewplayer)>.player:not(.minskin,.mobile>[data-position="0"])';
export function framingCSS(){
    let css=skillLabelCSS();
    for(const [id,,,,,,,file] of roster){
        if(!frames[id]&&id!=="moon")continue;
        const asset='[style*="syjs_'+id+'.'+file+'"]';
        // 十周年的按钮用子节点继承图片。只校正本包原图，不覆盖另配的露头皮肤。
        const layers=[
            ':is(.avatar,.avatar2,.character,.button,.fullskin,.character-image):not(.has-outcrop)'+asset,
            '.button.character'+asset+'>.character:not(.has-outcrop):not([style*="background-image"])'
        ];
        const match=':not(.has-outcrop)'+asset;
        const avatar=':is(.avatar,.avatar2)'+match;
        if(id==="moon"){
            // 神黄月英按框的实际比例铺满，不再额外放大。上下双将的副将避开斜切线。
            css+=`
${layers.join(",")},
#window #arena>.player>:is(.avatar,.avatar2,.primary-avatar,.deputy-avatar)${match}{
    background-size:cover!important;background-position:46% 20%!important;background-repeat:no-repeat!important
}
${tallSeat}.fullskin2>.avatar${match}{background-position-y:8%!important}
${tallSeat}.fullskin2>.avatar2${match}{background-position-y:0%!important}
`;
            continue;
        }
        const [s,x,y,h]=frames[id];
        const position=x+'% '+y+'%';
        // 这三张原图人物偏离中心，按本体默认位置会把脸裁出框。
        const useFocus=id==="satoru"||id==="laoxin"||id==="aio";
        const pairX=id==="ocean"?46:x;
        // 格劳瑞的原图脚下有大片透明区域，窄框里也要留在画面之外。
        const pairY=id==="ocean"?y:decadeFrames[id]?.[2]??y;
        const tallY=id==="frog"||id==="yuji"?"calc(50% - 3px)":pairY+"%";
        const [top,bottom]=stackedY[id]||[y,y];
        const stackedSize=id==="wukong"?"cover":(id==="laoxin"?330:s)+"% auto";
        css+=`
${layers.join(",")}{background-size:${s}% auto!important;background-position:${position}!important;background-repeat:no-repeat!important}
.player.fullskin2>${avatar}{background-size:cover!important}
#window #arena>.player.fullskin2:not(.minskin)>${avatar}{
    background-size:auto ${h}%!important;background-position:${pairX}% ${pairY}%!important
}
${tallSeat}:not(.fullskin2)>${avatar}{
    background-size:auto ${h}%!important;background-position:${x}% ${tallY}!important
}
${tallSeat}.fullskin2>${avatar}{
    background-size:${stackedSize}!important;background-position:${x}% ${top}%!important
}
${tallSeat}.fullskin2>.avatar2${match}{background-position-y:${bottom}%!important}
`;
        if(decadeFrames[id]||useFocus){
            const [dh,dx,dy]=decadeFrames[id]||[h,x,y];
            // 本体新版布局强制顶对齐，只校正单将需要移动的轴。
            let single="background-position:"+position;
            if(id==="wukong")single="background-size:auto "+h+"%!important;"+single;
            if(id==="ocean")single="background-position-x:"+x+"%";
            if(id==="frog"||id==="yuji"||id==="glory")single="background-position-y:"+(id==="glory"?pairY:y)+"%";
            css+=`
#window #arena>.player:not(.fullskin2,.minskin)>${avatar}{${single}!important}
#window #arena>.player>:is(.primary-avatar,.deputy-avatar)${match}{
    background-size:auto ${dh}%!important;background-position:${dx}% ${dy}%!important;background-repeat:no-repeat!important
}
`;
            if(id==="ocean")css+=`
/* 新版布局把单将强制贴顶。只抬高沧岚的局内原画，不动选将、双将和独立头像。 */
:root:has(>head>link[href*="layout/nova/layout.css"]) #window #arena>.player:not(.fullskin2,.minskin)>.avatar${match}{background-position-y:30%!important}
#window #arena>.player.fullskin2>:is(.primary-avatar,.deputy-avatar)${match}{background-position-x:${pairX}%!important}
`;
        }
    }
    return css+`
/* 九陨沿用本体的文字按钮与选中样式，单独给九项分行，横屏时不必滚动。 */
#arena>.dialog:has(.syjs-nine-option){
    width:min(94%,570px)!important;left:max(3%,calc(50% - 285px))!important;
    background-color:rgba(23,20,16,.78);z-index:8
}
/* 本体关闭自动确认后，确定按钮在手牌上方。十周年有自己的对话框定位。 */
#arena:not(.decadeUI,.oldlayout)>.dialog:has(.syjs-nine-option){top:auto!important;bottom:225px!important}
#arena.oldlayout:not(.decadeUI)>.dialog:has(.syjs-nine-option){top:auto!important;bottom:calc(100% / 3 + 16px)!important}
#arena .content:has(>.caption>.syjs-nine-option){
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;box-sizing:border-box;padding:10px 12px 12px
}
#arena .content:has(>.caption>.syjs-nine-option)>.caption{
    padding:0;margin:0;width:auto;min-width:0
}
#arena .content:has(>.caption>.syjs-nine-option)>.caption:first-child{
    grid-column:1/-1;line-height:1.5;font-size:clamp(18px,2vw,20px)
}
#arena .caption>.syjs-nine-option{
    box-sizing:border-box;width:100%;min-height:clamp(42px,8vh,48px);padding:5px 2px;
    display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.35;font-size:clamp(17px,1.6vw,18px)
}
@media (max-width:460px) and (orientation:portrait){
    #arena>.dialog:has(.syjs-nine-option){width:90%!important;left:5%!important}
    #arena .content:has(>.caption>.syjs-nine-option){grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:0 8px}
    #arena .content:has(>.caption>.syjs-nine-option)>.caption:first-child{font-size:24px;line-height:1.2}
    #arena .caption>.syjs-nine-option{min-height:60px;font-size:26px}
}
/* 悟空的竖框贴底取景。方形小头像少上移一点，避免切到头冠。 */
:is(.player.minskin,.player:not(.fullskin,.fullskin2),#historybar) :is(.avatar,.avatar2):not(.primary-avatar,.deputy-avatar)[style*="syjs_wukong.webp"],
.button.character:not(.longcharacter,.buttons > .button,.decadeUI)[style*="syjs_wukong.webp"]{background-position-y:70%!important}
#window noname-poptip[poptip^="syjs_link_"]{cursor:pointer;white-space:nowrap;text-underline-offset:0.14em}
#window > #poptip.syjs-tip{background-color:#202631}
#window > #poptip.syjs-tip .text{line-height:1.45}
/* 牌背交给本体主题。避开本体与十周年 UI 用于选中高亮的伪元素。 */
.card.infohidden.syjs-backed>:not(.syjs-declaration){display:none!important}
.card.infohidden.syjs-backed>.syjs-declaration{
    display:block!important;position:absolute;left:4px;right:4px;top:calc(50% - 13px);height:24px;
    font:bold 18px/24px yuanli,KaiTi,serif;letter-spacing:0;writing-mode:horizontal-tb;white-space:nowrap;
    text-align:center;color:#421f0a;text-shadow:0 1px 1px #fffbec;
    background:#cbb089eb url("image/card/cardtempname_bg.png") center/100% 100% no-repeat;
    border:1px solid #35200b;border-radius:2px;pointer-events:none;z-index:4
}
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
