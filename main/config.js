import { lib, game, ui } from "noname";
import update, { pendingVersion, updateStatus, cancelUpdate, startAutoUpdate, stopAutoUpdate } from "../update.js";
import { EXTENSION_VERSION } from "../version.js";

export const config = {
    version_display: {
        name: `<span style="color:#ffa348">当前版本：v${EXTENSION_VERSION}</span>`,
        clear: true,
        onclick: function () {
            const info = pendingVersion && !updateStatus.startsWith("v" + pendingVersion + " ") ? `\n已下载并保留 v${pendingVersion}` : "";
            alert(`《朔夜》当前版本 v${EXTENSION_VERSION}${info}\n${updateStatus}`);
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
        name: `<font color="#e91e63">自动静默更新</font>`,
        init: true,
        intro: "启动时按清单检查一次本地缺失文件，即使版本和清单都相同也会自动补齐。极速更新仅检查脚本和样式。之后每10分钟检查仓库改动，遇到本地修改冲突会暂停。单机和联机都能边玩边下，不弹窗、不自动重启。重启游戏或联机重载页面后生效。点「当前版本」查看进度和结果。",
        onclick(enabled) {
            game.saveExtensionConfig("朔夜", "auto_update", enabled);
            if (enabled) startAutoUpdate(EXTENSION_VERSION);
            else stopAutoUpdate();
        },
    },
    check_update: {
        name: `<span style="color:#4caf50;text-decoration:underline">检查更新</span>`,
        intro: "手动检查可修复同版本文件。再次点击可停止检查或下载。对局中和联机时只下载，重启后生效。单机对局外可确认安装并重启。",
        clear: true,
        onclick: async function () {
            if (this.shuoyeChecking) {
                this.textContent = cancelUpdate() ? "正在取消…" : "正在安装，请稍候";
                return;
            }
            clearTimeout(this.shuoyeReset);
            this.shuoyeChecking = true;
            this.innerHTML = `<span style="color:#ffa348">检查中 · 点击取消</span>`;
            try {
                await update(true, EXTENSION_VERSION);
                this.textContent = "检查结束";
            } catch {
                this.textContent = "更新失败";
            } finally {
                this.shuoyeChecking = false;
                this.shuoyeReset = setTimeout(() => {
                    this.innerHTML = config.check_update.name;
                }, 2000);
            }
        },
    },
    jiushe_fx: {
        name: "旧设技能特效",
        init: true,
        intro: "控制本次收录的16张卡的技能演出，包括群友、同素异形、赛尔号分包的三张。仅影响本机，关闭后仍正常结算。",
        onclick(enabled) {
            game.saveExtensionConfig("朔夜", "jiushe_fx", enabled);
            if (!enabled) lib.syjs?.stop?.(true);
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
    jinmiao: {
        name: "禁顶阴",
        init: false,
        intro: "开启后禁用以下武将：U-奥尔加玛丽，天启星魂，太空伊什塔尔，朔夜，贞德，镇世·乔特鲁德，空之律者，崔格，缠流子，维吉尔，阿尔泰尔，终局之战·灭霸",
    },
    qumoshi: {
        name: "阳间模式",
        init: false,
        intro: "开启后禁用武心蝉、镇世·乔特鲁德、妙时天女、U-奥尔加玛丽、祖国人、普奇神父、希儿、朔夜、空之律者、符华、星锑、远旅、影、迪亚波罗、文央、贞德、阿尔托莉雅、飞鸟马时、跛脚羊、崔格、缠流子、幻·天将士、维吉尔、终局之战·灭霸。谱尼可选，技能与通常模式相同。灭霸的普通无限手套每颗宝石每轮限发动一项效果一次，响指独立计算。本次收录的16位武将中，牢信、诺鸡、Λ-11、艾欧丽娅和孙悟空可选。",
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
        onclick(enabled) {
            game.saveExtensionConfig("朔夜", "lixin_debug", enabled);
            lib.lsxFx?.syncPackVisibility?.();
            // 本体缓存已打开的武将页。只重建朔夜这一页，未打开的页面会按新名单初始化。
            for (const menu of [ui.menuContainer, ui.connectMenuContainer]) {
                for (const tab of menu?.querySelectorAll(".menu-tab > *") || []) {
                    const nodes = tab._link?.firstChild?.children;
                    if (!nodes) continue;
                    const pack = Array.from(nodes).find(node => node.mode === "shuoye");
                    if (pack?.link && typeof pack._initLink === "function") {
                        pack.link.replaceChildren();
                        pack._initLink();
                    }
                }
            }
        },
    },
}

export const help = {

}
export const files = {
    "character": [], "card": [], "skill": []
}
