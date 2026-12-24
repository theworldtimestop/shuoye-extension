import { lib, game, ui, get, ai, _status } from "noname";
// 公共函数与虚界技补丁必须先加载（模块顶层会执行安装）
import "./weijier_lib.js";
// 【次元斩·绝】的蓝色演出：模块顶层安装 window.shuoyeWjFx 与 lib.shuoyeWj.jueCutscene
import "./weijier_fx.js";
// 【评分角标】DMC 风格 D/C/B/A/S/SS/SSS：仅对局里有维吉尔时启用（依赖 lib.shuoyeWj.dispatch）
import "./weijier_rank.js";
import vSkills from './weijier_v.js';
import bodySkills from "./weijier_skill.js";
import equipSkills from "./weijier_equip.js";

// ===== 维吉尔（鬼泣）/ 魔影 / “V” =====
// 数据集中在本文件：角色、卡牌、翻译、称号、简介、降级皮肤。
// 技能来自 weijier_skill.js（本体+召唤物）与 weijier_equip.js（四件装备）。

const WJ_SKILL_NAMES = {
    shuoye_wj_nashou: "拿手好戏",
    shuoye_wj_jizhong: "集中",
    shuoye_wj_zhenmoren: "真魔人",
    shuoye_wj_moying: "魔影",
    shuoye_wj_shijie: "“V的世界”",
    shuoye_wj_shunshan: "瞬闪",
    shuoye_wj_moneng: "魔能",
    shuoye_wj_yingliu: "影流",
    shuoye_wjv_shouzhang: "手杖",
    shuoye_wjv_griffon: "雷电鸟格里芬",
    shuoye_wjv_heibao: "暗影黑豹",
    shuoye_wjv_emeng: "噩梦石头人",
    shuoye_wjv_morenxin: "魔人之心",
    shuoye_wj_ym_feixiang: "飞翔斩",
    shuoye_wj_ym_jizou: "疾走居合",
    shuoye_wj_ym_shangtiao: "上挑坠击",
    shuoye_wj_ym_xuwu: "虚无刀界",
    shuoye_wj_ym_ciyuan: "次元斩",
    shuoye_wj_bw_liuxing: "流星脚",
    shuoye_wj_bw_yuelun: "月轮踢",
    shuoye_wj_bw_shenglong: "升龙拳",
    shuoye_wj_bw_rilun: "日轮踢",
    shuoye_wj_bw_handi: "撼地烈狱",
    shuoye_wj_my_xuanren: "旋刃",
    shuoye_wj_my_baiwan: "百万戳击",
    shuoye_wj_my_shangtiao: "魅影上挑",
    shuoye_wj_my_jianqi: "剑气追斩",
    shuoye_wj_my_shenchong: "深冲利刺",
    shuoye_wj_hj_jianzhen: "幻影剑阵",
    shuoye_wj_hj_wanjian: "万箭齐发",
    shuoye_wj_hj_jixi: "急袭",
    shuoye_wj_hj_wuyueyu: "五月雨",
    shuoye_wj_ym_ciyuanjue: "次元斩·绝",
};

// 技能名：蓝色拍光（完全照斋尼禄的写法：纯 color + 描边 + text-shadow，只换蓝色系）
// ！不能用 background-clip:text + text-fill-color:transparent 那种渐变字：
// 游戏/皮肤环境里一旦背景裁切不生效，文字就会透明，只剩引擎自己的【】，
// 看上去就像“描述文字挤进了名字格子”。
const WJ_NAME_STYLE =
    "color:#2E6FD6;-webkit-text-stroke:0.35px #BFE3FF;" +
    "text-shadow:0 0 3px rgba(120,200,255,.85),0 0 9px rgba(40,110,220,.55);" +
    "font-weight:700;animation:shuoyeWjNameFlash 2.4s ease-in-out infinite;";
// 名字必须带 class="shs-gold"（与斋尼禄一致）：
//   ① 十周年UI 的 `.xskill > div[data-color]:has(span.shs-gold){font-size:0}`
//      会把外面的【】隐藏，只留 span —— 不带 class 就会露出【】，排版看着像描述挤进名字格；
//   ② 本包那条宽度规则已收窄为 `.player .skill:has(span.shs-gold)`，只放宽场上技能名，
//      资料/弹窗里的 70px 格子不受影响，所以带 class 也不会再叠字。
// 配色只用内联 color / 描边 / text-shadow（不用 background-clip 渐变字，
// 那会让文字在部分渲染环境里透明，只剩【】）。
try {
    if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-wj-name-style")) {
        const style = document.createElement("style");
        style.id = "shuoye-wj-name-style";
        style.innerHTML =
            // “闪光”：只脉冲 text-shadow 的亮度，不动文字颜色（文字永远可见）
            "@keyframes shuoyeWjNameFlash{" +
            "0%,100%{text-shadow:0 0 3px rgba(120,200,255,.75),0 0 9px rgba(40,110,220,.45);}" +
            "50%{text-shadow:0 0 6px rgba(200,235,255,1),0 0 16px rgba(70,150,255,.9);}" +
            "}" +
            // 只对“场上武将牌下方的技能名”放宽宽度，资料/弹窗里的 70px 格子保持原样
            ".player .skill:has(span.shs-gold){width:auto !important;min-width:70px;max-width:none;white-space:nowrap;}";
        document.head.appendChild(style);
    }
} catch (e) {}
function wjName(name, id) {
    const text = WJ_SKILL_NAMES[id] || name;
    // 结构与斋尼禄完全一致：span.shs-gold + 内联 color / 描边 / text-shadow，只换成蓝色系（闪光靠 text-shadow 脉冲）
    return `<span class="shs-gold" style="${WJ_NAME_STYLE}">${text}</span>`;
}

const characters = {
    shuoye_v: {
        sex: "male",
        group: "devil",
        hp: 3,
        maxHp: 3,
        skills: ["shuoye_v_griffon", "shuoye_v_heibao", "shuoye_v_emeng", "shuoye_v_heart"],
        img: "extension/朔夜/image/shuoye_wj_v.png",
        trashBin: [],
    },
    //#noname-kit-begin character:shuoye_weijier
    shuoye_weijier: {
        sex: "male",
        group: "devil",
        hp: 10,
        maxHp: 10,
        hujia: 0,
        skills: [
            "shuoye_wj_nashou",
            "shuoye_wj_jizhong",
            "shuoye_wj_zhenmoren",
            "shuoye_wj_moying",
            "shuoye_wj_shijie",
            "shuoye_wj_shunshan",
            "shuoye_wj_bgm",
        ],
        img: "extension/朔夜/image/shuoye_weijier.png",
        trashBin: [],
    },
    //#noname-kit-end character:shuoye_weijier
    //#noname-kit-begin character:shuoye_wj_moying
    shuoye_wj_moying: {
        sex: "male",
        group: "devil",
        hp: 1,
        maxHp: 1,
        skills: ["shuoye_wj_moneng", "shuoye_wj_yingliu"],
        isUnseen: true,
        img: "extension/朔夜/image/shuoye_wj_moying.jpg",
        trashBin: [],
    },
    //#noname-kit-end character:shuoye_wj_moying
    //#noname-kit-begin character:shuoye_wj_v
    shuoye_wj_v: {
        sex: "male",
        group: "devil",
        hp: 3,
        maxHp: 3,
        skills: [
            "shuoye_wjv_shouzhang",
            "shuoye_wjv_griffon",
            "shuoye_wjv_heibao",
            "shuoye_wjv_heibao_use",
            "shuoye_wjv_emeng",
            "shuoye_wjv_morenxin",
            "shuoye_wjv_enemy",
        ],
        isUnseen: true,
        img: "extension/朔夜/image/shuoye_wj_v.png",
        trashBin: [],
    },
    //#noname-kit-end character:shuoye_wj_v
};

const cards = {
    //#noname-kit-begin card:shuoye_wj_yanmodao
    shuoye_wj_yanmodao: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_wj_yanmodao.png",
        // 与【天殛之境】同一套注册方式：卡牌的 derivation 会把自己登进
        // lib.cardPack.mode_derivation（init/loading.js:173-179，图鉴里的「衍生」包），
        // 没有它这张牌就只是 lib.card 里一条定义，卡牌图鉴/列表里查不到。
        derivation: "shuoye_weijier",
        type: "equip",
        subtype: "equip1",
        distance: { attackFrom: -1 },
        skills: [
            "shuoye_wj_ym_feixiang",
            "shuoye_wj_ym_jizou",
            "shuoye_wj_ym_shangtiao",
            "shuoye_wj_ym_xuwu",
            "shuoye_wj_ym_ciyuan",
            "shuoye_wj_ym_ciyuanjue",
        ],
        ai: {
            basic: {
                equipValue: 5,
            },
        },
    },
    //#noname-kit-end card:shuoye_wj_yanmodao
    //#noname-kit-begin card:shuoye_wj_beiaowufu
    shuoye_wj_beiaowufu: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_wj_beiaowufu.png",
        derivation: "shuoye_weijier",
        type: "equip",
        subtype: "equip2",
        skills: ["shuoye_wj_bw_liuxing", "shuoye_wj_bw_yuelun", "shuoye_wj_bw_shenglong", "shuoye_wj_bw_rilun", "shuoye_wj_bw_handi"],
        ai: {
            basic: {
                equipValue: 5,
            },
        },
    },
    //#noname-kit-end card:shuoye_wj_beiaowufu
    //#noname-kit-begin card:shuoye_wj_meiyingren
    shuoye_wj_meiyingren: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_wj_meiyingren.png",
        derivation: "shuoye_weijier",
        type: "equip",
        subtype: "equip3_4",
        subtypes: ["equip3", "equip4"],
        distance: { globalFrom: -1, globalTo: 1 },
        skills: [
            "shuoye_wj_my_xuanren",
            "shuoye_wj_my_baiwan",
            "shuoye_wj_my_shangtiao",
            "shuoye_wj_my_jianqi",
            "shuoye_wj_my_shenchong",
        ],
        ai: {
            basic: {
                equipValue: 4.5,
            },
        },
    },
    //#noname-kit-end card:shuoye_wj_meiyingren
    //#noname-kit-begin card:shuoye_wj_huanjingjian
    shuoye_wj_huanjingjian: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_wj_huanjingjian.png",
        derivation: "shuoye_weijier",
        type: "equip",
        subtype: "equip5",
        skills: ["shuoye_wj_hj_jianzhen", "shuoye_wj_hj_wanjian", "shuoye_wj_hj_jixi", "shuoye_wj_hj_wuyueyu"],
        ai: {
            basic: {
                equipValue: 5,
            },
        },
    },
    //#noname-kit-end card:shuoye_wj_huanjingjian
};

const translates = {
    //#noname-kit-begin translate:shuoye_weijier
    shuoye_weijier: "维吉尔",
    shuoye_weijier_zhenmoren: "真魔人形态",
    //#noname-kit-end translate:shuoye_weijier
    //#noname-kit-begin translate:shuoye_wj_moying
    shuoye_wj_moying: "魔影",
    shuoye_wj_moying_info: "一名角色额外结算牌时牌无视防具。出牌阶段限一次，你可弃置任意张牌召唤等量体力值，体力上限，初始手牌数的【魔影】。",
    // 技能「魔影」与武将「魔影」共用 shuoye_wj_moying 这个翻译键，所以样式只加在 _ab：
    // 引擎读技能名时优先取 _ab（noname/get/index.js:5055-5056、:5812-5813、get.translation(id,"skill")）。
    // 已知副作用（用户确认保留）：武将牌名字走 get.slimName→slimNameHorizontal（index.js:2946，
    // 玩家牌名字见 player.js:3419）时同样优先读 _ab，所以召唤出来的「魔影」武将牌名字也是蓝色样式名；
    // 日志仍走 get.translation → lib.translate.shuoye_wj_moying，保持纯文本。
    shuoye_wj_moying_ab: wjName("魔影", "shuoye_wj_moying"),
    shuoye_wj_v: "“V”",
    //#noname-kit-end translate:shuoye_wj_moying
    //#noname-kit-begin translate:shuoye_wj_nashou
    shuoye_wj_nashou: wjName("拿手好戏", "shuoye_wj_nashou"),
    // 四件装备名走 lib.poptip 的【卡牌】链接：点开是「牌面图 + 该装备的 5~6 条技能说明」，
    // 名称自体由组件补【】（library/poptip.js:263-273），所以正文里不要再手写【】，否则会变成【【阎魔刀】】。
    // 官方同款写法：character/bingshi.js:7570 的 ${get.poptip("dz_mantianguohai")}、character/clan.js:923。
    shuoye_wj_nashou_info: `${get.poptip("shuoye_wj_xujie_term")}，你的技能均具有“${get.poptip("shuoye_wj_xujie_term")}”标签。每轮开始时，你移除所有其他角色的护甲，令体力上限不等于你的角色将体力上限调整至与你相同，你获得所有人上限总改变量的护甲。${lib.config.extension_朔夜_wj_full_equip ? "游戏开始时，你直接装备" : "然后获得"}${get.poptip("shuoye_wj_yanmodao")}，${get.poptip("shuoye_wj_beiaowufu")}，${get.poptip("shuoye_wj_meiyingren")}，${get.poptip("shuoye_wj_huanjingjian")}${lib.config.extension_朔夜_wj_full_equip ? "" : "中首个未获得的"}。以此法获得的装备不可被销毁，不计入手牌上限，非因使用离开你区域时改为进入你手牌区。`,
    //#noname-kit-end translate:shuoye_wj_nashou
    //#noname-kit-begin translate:shuoye_wj_ciyuanjue_debug
    shuoye_wj_ciyuanjue_debug: wjName("次元斩·绝（调试）", "shuoye_wj_ciyuanjue_debug"),
    shuoye_wj_ciyuanjue_debug_info: "调试用（仅扩展设置「次元斩·绝调试」开启时出现）：对一名角色走一遍完整的【次元斩·绝】结算——其本回合技能全部失效、获得【不屈】、期间不可回复或调整体力，然后把 1 点伤害记录翻倍并立即结算。",
    //#noname-kit-end translate:shuoye_wj_ciyuanjue_debug
    //#noname-kit-begin translate:shuoye_wj_jizhong
    shuoye_wj_jizhong: wjName("集中", "shuoye_wj_jizhong"),
    shuoye_wj_jizhong_info: `你每使用或打出两张牌后摸一张牌令你的下一张牌无任何限制且伤害/回复量+1。若此时为你回合外则可使用一张牌。`,
    shuoye_wj_jizhong_power: "集中·无限制",
    //#noname-kit-end translate:shuoye_wj_jizhong
    //#noname-kit-begin translate:shuoye_wj_zhenmoren
    shuoye_wj_zhenmoren: wjName("真魔人", "shuoye_wj_zhenmoren"),
    shuoye_wj_zhenmoren_info: `出牌阶段限一次，你可将所有可用手牌置于武将牌上称为【能】，然后摸等量牌。【能】达到你体力上限时你进入${get.poptip({id:"shuoye_wj_zhenmoren_form", name:"真魔人形态", info:"一名角色使用【能】中同名牌时你可移去一张同名牌令其无效/摸一张牌额外结算一次。你使用牌时可移去一个【能】令一名角色受到一点伤害。"})}直到【能】归零。`,
    //#noname-kit-end translate:shuoye_wj_zhenmoren
    //#noname-kit-begin translate:shuoye_wj_moying_skill
    shuoye_wj_moying_skill: "魔影",
    //#noname-kit-end translate:shuoye_wj_moying_skill
    //#noname-kit-begin translate:shuoye_wj_shijie
    shuoye_wj_shijie: wjName("“V的世界”", "shuoye_wj_shijie"),
    shuoye_wj_shijie_info: `限定技，你失救时可回满体力，召唤“V”。该角色视为与你敌对。若你或其互相击杀，获得对方体力上限并且将身份改回与你初始相同，你获得操作权，然后刷新此技能。`,
    //#noname-kit-end translate:shuoye_wj_shijie
    //#noname-kit-begin translate:shuoye_wj_shunshan
    shuoye_wj_shunshan: wjName("瞬闪", "shuoye_wj_shunshan"),
    shuoye_wj_shunshan_info: "你可将与需被响应牌同名牌当做响应牌进行响应，然后摸1张牌。",
    //#noname-kit-end translate:shuoye_wj_shunshan
    //#noname-kit-begin translate:shuoye_wj_moneng
    shuoye_wj_moneng: wjName("魔能", "shuoye_wj_moneng"),
    shuoye_wj_moneng_info: "维吉尔使用牌时你令其额外结算一次（装备牌与延时锦囊除外）。",
    //#noname-kit-end translate:shuoye_wj_moneng
    //#noname-kit-begin translate:shuoye_wj_yingliu
    shuoye_wj_yingliu: wjName("影流", "shuoye_wj_yingliu"),
    shuoye_wj_yingliu_info: "你死亡时令维吉尔获得你的体力上限并回复等量体力。",
    //#noname-kit-end translate:shuoye_wj_yingliu
    //#noname-kit-begin translate:shuoye_wjv_shouzhang
    shuoye_wjv_shouzhang: wjName("手杖", "shuoye_wjv_shouzhang"),
    shuoye_wjv_shouzhang_info: "你的攻击距离+1，且无视防具。",
    //#noname-kit-end translate:shuoye_wjv_shouzhang
    //#noname-kit-begin translate:shuoye_wjv_griffon
    shuoye_wjv_griffon: wjName("雷电鸟格里芬", "shuoye_wjv_griffon"),
    shuoye_wjv_griffon_info: "你的回合开始时令随机角色横置，令其中之一进行【浮雷】判定。",
    //#noname-kit-end translate:shuoye_wjv_griffon
    //#noname-kit-begin translate:shuoye_wjv_heibao
    shuoye_wjv_heibao: wjName("暗影黑豹", "shuoye_wjv_heibao"),
    shuoye_wjv_heibao_info: "你失去非【影】牌后获得等量【影】。你可将两张【影】当做任意非因此法使用过的牌使用或打出。",
    // 主动技 shuoye_wjv_heibao_use 与被动技【暗影黑豹】共用上面这一条描述
    // （“……你可将两张【影】当做任意非因此法使用过的牌使用或打出”就是它的效果），
    // 所以这里只保留名称，不再单独写 _info。
    shuoye_wjv_heibao_use: "暗影黑豹",
    //#noname-kit-end translate:shuoye_wjv_heibao
    //#noname-kit-begin translate:shuoye_wjv_emeng
    shuoye_wjv_emeng: wjName("噩梦石头人", "shuoye_wjv_emeng"),
    shuoye_wjv_emeng_info: "你的防御距离+1，你对攻击距离内没有你的角色造成伤害+1。",
    //#noname-kit-end translate:shuoye_wjv_emeng
    //#noname-kit-begin translate:shuoye_wjv_morenxin
    shuoye_wjv_morenxin: wjName("魔人之心", "shuoye_wjv_morenxin"),
    shuoye_wjv_morenxin_info: "一名角色于其回合内首次造成伤害时，来源视为你。",
    //#noname-kit-end translate:shuoye_wjv_morenxin
//#noname-kit-begin translate:shuoye_wj_yanmodao
    shuoye_wj_yanmodao: "阎魔刀",
//#noname-kit-end translate:shuoye_wj_yanmodao
//#noname-kit-begin translate:shuoye_wj_beiaowufu
    shuoye_wj_beiaowufu: "贝奥武夫",
//#noname-kit-end translate:shuoye_wj_beiaowufu
//#noname-kit-begin translate:shuoye_wj_meiyingren
    shuoye_wj_meiyingren: "魅影刃",
//#noname-kit-end translate:shuoye_wj_meiyingren
//#noname-kit-begin translate:shuoye_wj_huanjingjian
    shuoye_wj_huanjingjian: "幻影剑",
//#noname-kit-end translate:shuoye_wj_huanjingjian
    //#noname-kit-begin translate:shuoye_wj_ym_feixiang
    shuoye_wj_ym_feixiang: wjName("飞翔斩", "shuoye_wj_ym_feixiang"),
    shuoye_wj_ym_feixiang_info: "出牌阶段限一次，你可对一名角色及其下家（不为你）造成1点伤害，令其本回合内无法回复体力，且受到伤害时体力上限调整至其体力值",
    //#noname-kit-end translate:shuoye_wj_ym_feixiang
    //#noname-kit-begin translate:shuoye_wj_ym_jizou
    shuoye_wj_ym_jizou: wjName("疾走居合", "shuoye_wj_ym_jizou"),
    shuoye_wj_ym_jizou_info: "你对一名角色使用伤害牌后若你手牌数等于其体力上限，此牌不计入次数限制且其体力上限-1",
    //#noname-kit-end translate:shuoye_wj_ym_jizou
    //#noname-kit-begin translate:shuoye_wj_ym_shangtiao
    shuoye_wj_ym_shangtiao: wjName("上挑坠击", "shuoye_wj_ym_shangtiao"),
    shuoye_wj_ym_shangtiao_info: "你对一名角色使用牌时获得其随机一件装备，若其无装备则其不可响应你的牌。",
    //#noname-kit-end translate:shuoye_wj_ym_shangtiao
    //#noname-kit-begin translate:shuoye_wj_ym_xuwu
    shuoye_wj_ym_xuwu: wjName("虚无刀界", "shuoye_wj_ym_xuwu"),
    shuoye_wj_ym_xuwu_info: "你对一名角色造成的伤害均延时至其回合结束后依次结算",
    // 阎魔刀是挂在目标身上的纯标记技（不是真技能），**故意不给 _info 描述**：
    // 本体的技能面板（get/index.js:5054）和十周年UI的角色卡技能区
    //（ui/character/skins/shizhounian.js:266-267）都要求“有名字 + 有描述”才列出来，
    // 十周年UI 那条更是不看 nopop/equipSkill，所以只能靠不给 _info 来藏。
    // 标记本身的悬停内容是 intro.content 提供的，不依赖这里。
    shuoye_wj_ym_xuwu_mark: "阎魔刀",
    shuoye_wj_buqu: "不屈",
    shuoye_wj_buqu_info:
        "锁定技，当你扣减体力后体力值不大于0时，你亮出等同于负体力点数的牌置于你的武将牌上，称为「创」。若所有「创」的点数均不相同，则本次不进入濒死流程；否则照常进入濒死流程。",
    //#noname-kit-end translate:shuoye_wj_ym_xuwu
    //#noname-kit-begin translate:shuoye_wj_ym_ciyuan
    shuoye_wj_ym_ciyuan: wjName("次元斩", "shuoye_wj_ym_ciyuan"),
    shuoye_wj_ym_ciyuan_info: "你使用[伤害牌]额外结算一次，若为【集中】强化牌则删除类型限制（装备牌与延时锦囊除外）。",
    shuoye_wj_ym_ciyuanjue: wjName("次元斩·绝", "shuoye_wj_ym_ciyuanjue"),
    shuoye_wj_ym_ciyuanjue_info: "你因【虚无刀界】累计的伤害到达一名角色体力上限时，你令其本回合所有技能失效并获得【不屈】，然后令其伤害记录翻倍且直接结算。期间其不可回复或调整体力。",
    //#noname-kit-end translate:shuoye_wj_ym_ciyuan
    //#noname-kit-begin translate:shuoye_wj_bw_liuxing
    shuoye_wj_bw_liuxing: wjName("流星脚", "shuoye_wj_bw_liuxing"),
    shuoye_wj_bw_liuxing_info: "你造成伤害+1且使用牌无距离限制",
    //#noname-kit-end translate:shuoye_wj_bw_liuxing
    //#noname-kit-begin translate:shuoye_wj_bw_yuelun
    shuoye_wj_bw_yuelun: wjName("月轮踢", "shuoye_wj_bw_yuelun"),
    shuoye_wj_bw_yuelun_info: "其他角色产生召唤物时，改为令你增加一点体力上限恢复一点体力。",
    //#noname-kit-end translate:shuoye_wj_bw_yuelun
    //#noname-kit-begin translate:shuoye_wj_bw_shenglong
    shuoye_wj_bw_shenglong: wjName("升龙拳", "shuoye_wj_bw_shenglong"),
    shuoye_wj_bw_shenglong_info: "你受到牌伤害时，若为实体牌且此牌点数小于你的已损体力，免疫之",
    //#noname-kit-end translate:shuoye_wj_bw_shenglong
    //#noname-kit-begin translate:shuoye_wj_bw_rilun
    shuoye_wj_bw_rilun: wjName("日轮踢", "shuoye_wj_bw_rilun"),
    shuoye_wj_bw_rilun_info: "一名角色移出游戏时取消之。",
    //#noname-kit-end translate:shuoye_wj_bw_rilun
    //#noname-kit-begin translate:shuoye_wj_bw_handi
    shuoye_wj_bw_handi: wjName("撼地烈狱", "shuoye_wj_bw_handi"),
    shuoye_wj_bw_handi_info: "你累计造成自身体力上限伤害时，清除记录，然后令所有其他角色X（场上人数）回合内无法对自己使用牌",
    //#noname-kit-end translate:shuoye_wj_bw_handi
    //#noname-kit-begin translate:shuoye_wj_my_xuanren
    shuoye_wj_my_xuanren: wjName("旋刃", "shuoye_wj_my_xuanren"),
    shuoye_wj_my_xuanren_info: "你非因此法造成伤害时，令其非你邻位受到一点伤害。",
    //#noname-kit-end translate:shuoye_wj_my_xuanren
    //#noname-kit-begin translate:shuoye_wj_my_baiwan
    shuoye_wj_my_baiwan: wjName("百万戳击", "shuoye_wj_my_baiwan"),
    shuoye_wj_my_baiwan_info: "你额外结算的牌不可响应。一名角色进行判定时，你可用一张牌替换之，若你获得的这张原判定牌可以使用，你可以使用之。",
    //#noname-kit-end translate:shuoye_wj_my_baiwan
    //#noname-kit-begin translate:shuoye_wj_my_shangtiao
    shuoye_wj_my_shangtiao: wjName("魅影上挑", "shuoye_wj_my_shangtiao"),
    shuoye_wj_my_shangtiao_info: "你对一名角色造成伤害时，若其无体力条，令其获得10/10体力条，且濒死条件改为体力值不大于零。",
    //#noname-kit-end translate:shuoye_wj_my_shangtiao
    //#noname-kit-begin translate:shuoye_wj_my_jianqi
    shuoye_wj_my_jianqi: wjName("剑气追斩", "shuoye_wj_my_jianqi"),
    shuoye_wj_my_jianqi_info: "你的牌可指定游戏外目标，且使用时令其回归。",
    //#noname-kit-end translate:shuoye_wj_my_jianqi
    //#noname-kit-begin translate:shuoye_wj_my_shenchong
    shuoye_wj_my_shenchong: wjName("深冲利刺", "shuoye_wj_my_shenchong"),
    shuoye_wj_my_shenchong_info: "一名其他角色获得牌后若大于其体力上限，其弃至体力上限，且其本回合内再获得牌时弃置之。",
    //#noname-kit-end translate:shuoye_wj_my_shenchong
    //#noname-kit-begin translate:shuoye_wj_hj_jianzhen
    shuoye_wj_hj_jianzhen: wjName("幻影剑阵", "shuoye_wj_hj_jianzhen"),
    shuoye_wj_hj_jianzhen_info: "一名角色对你造成伤害时，若你有伤害牌，可使用其中一张。",
    //#noname-kit-end translate:shuoye_wj_hj_jianzhen
    //#noname-kit-begin translate:shuoye_wj_hj_wanjian
    shuoye_wj_hj_wanjian: wjName("万箭齐发", "shuoye_wj_hj_wanjian"),
    shuoye_wj_hj_wanjian_info: "出牌阶段限一次，你可将任意张牌当做【杀】无任何限制使用，伤害为底牌数。",
    //#noname-kit-end translate:shuoye_wj_hj_wanjian
    //#noname-kit-begin translate:shuoye_wj_hj_jixi
    shuoye_wj_hj_jixi: wjName("急袭", "shuoye_wj_hj_jixi"),
    shuoye_wj_hj_jixi_info: "你对一名角色造成伤害时，可令其本回合无法使用牌。",
    //#noname-kit-end translate:shuoye_wj_hj_jixi
    //#noname-kit-begin translate:shuoye_wj_hj_wuyueyu
    shuoye_wj_hj_wuyueyu: wjName("五月雨", "shuoye_wj_hj_wuyueyu"),
    shuoye_wj_hj_wuyueyu_info: "每回合限一次，其他角色发动技能时，其对自己使用五张【刺杀】，然后你令其失去一个技能。",
    //#noname-kit-end translate:shuoye_wj_hj_wuyueyu
//#noname-kit-begin translate:shuoye_wj_xujie_term
    shuoye_wj_xujie_term: "虚界技",
    shuoye_wj_xujie_term_info: `均为全局技能，武将牌上不存在此技能，所以不可被复制，夺取，改变，失去，无效，且不会因改变武将牌而失去。拥有此标签的技能拥有者获得如下效果：你免疫即死效果，失去/跳过阶段，失去体力，失去体力上限，翻面，不会被操控，你的区域不会被废除，受到大于1伤害时改为1，你获得的牌不可被取消或改为他人获得，你不会获得除原本拥有技能之外的技能。你造成的伤害均视为【绝毁伤害】，你的牌必定可以使用，必定可以响应其他角色的牌。`,
//#noname-kit-end translate:shuoye_wj_xujie_term
};

// ===== 四件装备的牌面描述 = 该装备自带的技能 =====
// 引擎取牌面描述时优先 lib.card[name].cardPrompt，否则 lib.translate[name + "_info"]
// （noname/get/index.js:192-196 的 get.cardDescription、:5605-5614 的卡牌详情）。
// 这里直接用 translate 里现成的技能名与描述拼成 <br> 多行，牌面描述与技能描述只维护一份。
for (const id of ["shuoye_wj_yanmodao", "shuoye_wj_beiaowufu", "shuoye_wj_meiyingren", "shuoye_wj_huanjingjian"]) {
    const cfg = cards[id];
    const skillList = cfg && Array.isArray(cfg.skills) ? cfg.skills : [];
    const lines = [];
    for (const skill of skillList) {
        const text = translates[skill + "_info"];
        if (typeof text != "string" || !text) continue;
        lines.push((WJ_SKILL_NAMES[skill] || skill) + "：" + text);
    }
    if (lines.length) translates[id + "_info"] = lines.join("<br>");
}

Object.assign(translates, {
    shuoye_v: "“V”",
    shuoye_v_griffon: translates.shuoye_wjv_griffon,
    shuoye_v_griffon_info: "你的回合开始时可令一名角色进行【浮雷】判定。",
    shuoye_v_heibao: translates.shuoye_wjv_heibao,
    shuoye_v_heibao_info: "你失去非【影】牌后获得等量【影】。每回合限一次，你可将两张【影】当做任意非因此法使用过的牌使用或打出。",
    shuoye_v_heibao_use: "暗影黑豹",
    shuoye_v_emeng: translates.shuoye_wjv_emeng,
    shuoye_v_emeng_info: "你的防御距离+1，你对攻击距离内没有你的角色造成伤害+1。",
    shuoye_v_heart: translates.shuoye_wjv_morenxin,
    shuoye_v_heart_return: "魔人之心",
    shuoye_v_heart_info: "一名角色于其回合内首次造成伤害时，来源视为你。你击杀角色后，首次脱离濒死时，改变武将牌为“维吉尔”",
});

const intros = {
    shuoye_v: "维吉尔的善之半身。",
    shuoye_weijier:
        "维吉尔（Vergil）是《鬼泣》系列的核心角色之一，他是传奇魔剑士斯巴达与人类女性EVA的长子，也是主角但丁的双胞胎哥哥、尼禄的生父。他拥有恶魔与人类的混血力量，性格沉默寡言、冷酷无情，一生都在盲目追求极致的力量，并以魔剑士的身份自居",
    shuoye_wj_moying: "维吉尔以【魔影】之力幻化出的分身，替他挥出那些他懒得亲自挥的刀。",
    shuoye_wj_v: "维吉尔的善之半身。",
};

const titles = {
    shuoye_v: "维吉尔的善之半身",
    shuoye_weijier: "斯巴达的血脉",
    shuoye_wj_moying: "分身",
    shuoye_wj_v: "善之半身",
};

const skills = Object.assign({}, bodySkills, equipSkills, vSkills);

// 隐藏召唤物：不进选将池 / 点将 / 图鉴
try {
    for (const name of ["shuoye_wj_moying", "shuoye_wj_v"]) {
        if (lib.character && lib.character[name]) lib.character[name].isUnseen = true;
        if (lib.characterFilter) lib.characterFilter[name] = () => false;
    }
    if (lib.translate) {
        lib.translate.shuoye_wj_moying = "魔影";
        lib.translate.shuoye_wj_v = "“V”";
    }
} catch (e) {}

export { characters, cards, translates, intros, titles, skills };
export default { characters, cards, translates, intros, titles, skills };
