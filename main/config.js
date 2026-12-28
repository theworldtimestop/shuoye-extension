import { lib, game, ui, get, ai, _status } from '../../../../noname.js';
import update from "../update.js";
import { EXTENSION_VERSION } from "../version.js";

export const config = {
    version_display: {
        name: `<span style="color:#ffa348">当前版本：v${EXTENSION_VERSION}</span>`,
        clear: true,
        onclick: function () {
            alert(`《朔夜》当前版本 v${EXTENSION_VERSION}\n下方「检查更新」可获取最新版本`);
        },
    },
    update_source: {
        name: `<font color="#9c27b0">更新镜像源`,
        init: "0",
        item: {
            0: "GitHub官方源(直连)",
            1: "gh-proxy全球镜像",
            2: "gh-proxy国内镜像",
            3: "tvv.tw镜像源",
        },
    },
    update_method: {
        name: `<font color="#2196f3">极速更新`,
        init: false,
        intro: "开启后，在线更新将跳过音频、视频和图片等大文件，仅更新 .js 和 .css 代码文件，显著加快更新速度。",
    },
    auto_update: {
        name: `<font color="#e91e63">自动检测更新`,
        init: true,
        intro: "启动游戏时自动检查更新",
    },
    check_update: {
        name: `<span style="color:#4caf50;text-decoration: underline">检查更新`,
        clear: true,
        onclick: async function () {
            this.innerHTML = `<span style="color:#f61515ff;text-decoration: underline">正在检测更新...`;
            try {
                await update(true, EXTENSION_VERSION);
                this.innerHTML = `<span style="color:#4caf50;text-decoration: underline">检查完成`;
            } catch {
                this.innerHTML = `<span style="color:#f44336;text-decoration: underline">更新失败`;
            }
            setTimeout(() => {
                this.innerHTML = `<span style="color:#4caf50;text-decoration: underline">检查更新`;
            }, 2000);
        },
    },
    spine_enabled: {
        name: "骨骼动画",
        init: true,
        intro: "同时控制谱尼与孙寒华的动态头像和骨骼出框。关闭后恢复静态立绘，原有技能特效保留。仅本机生效，可在对局中切换。",
        onclick: function (enabled) {
            game.saveExtensionConfig("朔夜", "spine_enabled", enabled);
            lib.shuoyeSpine?.setEnabled?.(enabled);
        },
    },
    extra_effects: {
        name: "额外特效",
        init: false,
        intro: "显示武将技能和装备的新增特效。可在对局中随时切换，仅影响本机。原有演出和骨骼动画不受此开关影响。",
        onclick: function (enabled) {
            game.saveExtensionConfig("朔夜", "extra_effects", enabled);
            if (!enabled) lib.shuoyeStopExtraFx?.();
        },
    },
    jinmiao: {
        name: "禁顶阴",
        init: false,
        intro: "开启后禁用以下武将：U-奥尔加玛丽，天启星魂，太空伊什塔尔，朔夜，贞德，镇世·乔特鲁德，空之律者，崔格，缠流子，维吉尔，阿尔泰尔，终局之战·灭霸",
    },
    qumoshi: {
        name: "阳间模式",
        init: false,
        intro: "开启之后禁用：武心蝉、镇世·乔特鲁德、妙时天女、U-奥尔加玛丽、祖国人、普奇神父、希儿、朔夜、空之律者、符华、星锑、远旅、影、迪亚波罗、文央、贞德、阿尔托莉雅、飞鸟马时、跛脚羊、崔格、缠流子、幻·天将士、维吉尔、终局之战·灭霸。谱尼可选，技能与通常模式相同。灭霸的普通无限手套每颗宝石每轮限发动一项效果一次，响指独立计算。",
    },
    mb_full_stones: {
        name: "灭霸开局满宝石",
        init: false,
        intro: "开启后，灭霸和终局之战·灭霸开局直接获得六颗宝石和响指，并播放宝石依次装上的动画。联机以房主设置为准。",
    },
    nilu_debug: {
        name: "黄金之杯调试",
        init: false,
        intro: "开启后，尼禄出牌阶段会出现「调试」按钮，可调整黄金之杯的剩余牌数。",
    },
    wj_full_equip: {
        name: "维吉尔开局满装备",
        init: false,
        intro: "开启后，维吉尔在游戏开始时直接装备阎魔刀、贝奥武夫、魅影刃和幻影剑。【拿手好戏】不再每轮发放装备，其他效果不变。中途由“V”变身不会补发。联机以房主设置为准。",
    },
    wj_ciyuanjue_debug: {
        name: "次元斩·绝调试",
        init: false,
        intro: "开启后，维吉尔出牌阶段多一个「次元斩·绝（调试）」主动技：对一名角色走一遍完整【次元斩·绝】结算（技能失效、获得【不屈】、1 点伤害记录翻倍并立即结算），用于查看表现。",
    },
    zuosha_debug: {
        name: "坐杀博徒调试",
        init: false,
        intro: "开启后，秤金次出牌阶段会出现「调试」按钮，可指定下次抽奖三张牌的花色、点数与牌名。",
    },
    lixin_debug: {
        name: "李信调试",
        init: false,
        intro: "关闭时，光明神·李信与弑杀神·李信为隐藏形态，不会出现在选将列表，只能通过【一念】变身进入；开启后二者作为可选武将出现在「观星」分区，便于单独调试。",
    },
}

export const help = {

}
export const files = {
    "character": [], "card": [], "skill": []
}
