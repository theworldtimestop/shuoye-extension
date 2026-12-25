import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【维吉尔】对局评分角标（DMC 风格 D / C / B / A / S / SS / SSS）
//
// 仅在"场上有维吉尔"的对局启用：给每名玩家的武将牌右上角挂一张评级图。
// 计分（整局累计，不重置）：造成 1 点伤害 +3；使用/打出一张牌 +1；受到 1 点伤害 -2；失去 1 点体力 -1。
// 区间：<7 D ｜ 7 C ｜ 15 B ｜ 24 A ｜ 34 S ｜ 45 SS ｜ 60+ SSS
//
// 约定：
//   1. 分数存在 player.storage.shuoye_wj_rank_score，主机权威；
//      同步走 lib.shuoyeWj.dispatch（局域网 broadcast + 联机房间逐 player.ws.send + 本地执行），
//      下发函数只能引用参数与 window/lib/game，不能碰本模块闭包变量。
//   2. 角标是纯显示：pointer-events:none，不参与任何结算，失败静默降级。
//   3. 离开对局时清干净（lib.onfree）。
//   4. 计分与补挂统一走引擎自己的触发通道（game.addGlobalSkill + "<事件名>After"，
//      见 game/index.js:5883 addGlobalSkill、gameEvent.js:222 与 :249），
//      不再手改 lib.element.content / GameEvent.prototype.setContent。旧写法失效的原因：
//        · lib.element.content.loseHp 是函数不是数组（library/element/content.js:11388），
//          按数组追加的写法直接把它跳过 →「失去体力 -1」从来不生效；
//        · lib.element.content.useCard 的 content 里有 event.finish() 分支
//          （content.js:9664-9670 的 step 16），追加在数组尾部的步骤会被跳过 → 用牌计分时有时无；
//        · 启用判定原来挂在 game.loop 的 20 次计数上，但 game.loop 一局只跑一次
//          （定义在 game/index.js:6812；调用点只有开场视频 3195 与开局 7504/7508），
//          所以自检永不执行 → 角标不显示、分数也不涨。
//   5. 全局技的 global 触发会按座次对每名角色各跑一次（gameEvent.js:576-579 的 doingList），
//      所以内容里在 trigger 事件上打标记，保证「一次事件只记一次分」。
// ============================================================================

const SCORE_KEY = "shuoye_wj_rank_score";
const SKILL_NAME = "shuoye_wj_rank";
const IMG_DIR = "extension/朔夜/image/shuoye_wj_rank_";
const RANKS = [
    { min: 60, key: "SSS" },
    { min: 45, key: "SS" },
    { min: 34, key: "S" },
    { min: 24, key: "A" },
    { min: 15, key: "B" },
    { min: 7, key: "C" },
    { min: -Infinity, key: "D" },
];
// 计分 / 刷新用到的触发点：引擎在每个事件结束时会依次 fire "<事件名>End" / "<事件名>After"，
// 所以这里的名字必须是「事件名 + After」的原始写法，不能用自定义别名。
const TRIGGERS = ["damageAfter", "useCardAfter", "respondAfter", "loseHpAfter", "roundStart", "phaseAfter"];

function rankKey(score) {
    const value = typeof score == "number" && isFinite(score) ? score : 0;
    for (const item of RANKS) {
        if (value >= item.min) return item.key;
    }
    return "D";
}
function imgSrc(key) {
    return lib.assetURL + IMG_DIR + key + ".png";
}
function scoreOf(player) {
    const value = player && player.storage ? player.storage[SCORE_KEY] : 0;
    return typeof value == "number" && isFinite(value) ? value : 0;
}

// ---- 角标节点：挂在头像右上角（头像缺失时退回武将牌节点）----
function ensureNode(player) {
    try {
        if (!player || !player.node || typeof document === "undefined") return null;
        // 挂到武将牌本体：头像节点常见 overflow:hidden，挂在里面会被裁掉
        const anchor = player.node.avatar && player.node.avatar.parentNode ? player.node.avatar.parentNode : player.node;
        try {
            if (anchor && anchor.style && typeof getComputedStyle == "function") {
                if (getComputedStyle(anchor).position === "static") anchor.style.position = "relative";
            }
        } catch (e) {}
        let node = player._shuoyeWjRankNode;
        if (node && node.parentNode === anchor) return node;
        if (node && node.parentNode) node.parentNode.removeChild(node);
        node = document.createElement("img");
        node.className = "shuoye-wj-rank";
        node.setAttribute("data-src", "");
        // 客机没装本扩展/图缺失时不要把破图图标显在脸上
        node.onerror = function () {
            this.style.display = "none";
        };
        node.style.cssText =
            "position:absolute;right:2px;top:2px;height:46px;width:auto;max-width:74px;" +
            "pointer-events:none;user-select:none;z-index:12;object-fit:contain;" +
            "filter:drop-shadow(0 0 3px rgba(0,0,0,.6));";
        anchor.appendChild(node);
        player._shuoyeWjRankNode = node;
        return node;
    } catch (e) {
        return null;
    }
}
function update(player) {
    try {
        if (!window.shuoyeWjRank || !window.shuoyeWjRank.on) return;
        if (!player || player._shuoyeWjRankHide) return;
        const node = ensureNode(player);
        if (!node) return;
        const src = imgSrc(rankKey(scoreOf(player)));
        if (node.getAttribute("data-src") !== src) {
            node.style.display = "";
            node.src = src;
            node.setAttribute("data-src", src);
        }
    } catch (e) {}
}
function refresh() {
    try {
        if (!window.shuoyeWjRank || !window.shuoyeWjRank.on) return;
        (game.players || []).concat(game.dead || []).forEach((p) => update(p));
        window.shuoyeWjFx?.prepareJue?.();
    } catch (e) {}
}
function clearAll() {
    try {
        (game.players || []).concat(game.dead || []).forEach((p) => {
            if (!p) return;
            const node = p._shuoyeWjRankNode;
            if (node && node.parentNode) node.parentNode.removeChild(node);
            delete p._shuoyeWjRankNode;
        });
    } catch (e) {}
}

// ---- 分数与同步（节流广播）----
let pendingScores = {};
let flushTimer = null;
// 下发函数（模块级，不是每次 flush 现建）：只引用参数 + window/lib/game。
// 主机端会被 get.funcInfoOL（get/index.js:2612）转成源码发到客机，
// 客机用 new Function 重建（infoFuncOL，get/index.js:2626），
// 重建出来的函数没有任何闭包 → 这里不能碰 SCORE_KEY / pendingScores / update 等模块变量。
// scores 可以不传：那种情况只做“补开显示 + 刷新”，用于开局让客机也看到全员 D 角标。
const syncRun = function (scores) {
    try {
        var api = (typeof window !== "undefined" && window.shuoyeWjRank) || null;
        if (!api) return;
        var opened = false;
        // 客机可能因为看不到维吉尔的真实武将牌而没启用；收到同步就补开显示
        if (!api.on) {
            api.on = true;
            opened = true;
        }
        if (scores) {
            for (var pid in scores) {
                var p = (lib.playerOL && lib.playerOL[pid]) || (game.playerMap && game.playerMap[pid]);
                if (!p) continue;
                if (!p.storage) p.storage = {};
                p.storage.shuoye_wj_rank_score = scores[pid];
                if (!opened && typeof api.update == "function") api.update(p);
            }
        }
        // 刚补开显示时一次性补挂全部角标（此时分数已写好）；否则正常刷新
        if (typeof api.refresh == "function") api.refresh();
    } catch (e) {}
};
function flushScores() {
    flushTimer = null;
    try {
        if (!lib.shuoyeWj || typeof lib.shuoyeWj.dispatch != "function") {
            pendingScores = {};
            return;
        }
        const map = pendingScores;
        pendingScores = {};
        // 合并成一条消息下发：同一次节流窗口里多人变动也只发一次（旧写法是人头各发一条）
        if (!Object.keys(map).length) return;
        try {
            lib.shuoyeWj.dispatch(syncRun, map);
        } catch (e) {}
    } catch (e) {}
}
// 开局就告诉客机“评分已启用”：带上当前绝对分数（开局的全是 0），客机据此补开显示并全部贴 D 角标。
// 不发的话客机要等到第一次有人得分、第一条分数同步到达时才会显示。
function broadcastEnable() {
    try {
        if (!lib.shuoyeWj || typeof lib.shuoyeWj.dispatch != "function") return;
        const map = {};
        (game.players || []).concat(game.dead || []).forEach((p) => {
            if (p && p.playerid != null) map[p.playerid] = scoreOf(p);
        });
        lib.shuoyeWj.dispatch(syncRun, map);
    } catch (e) {}
}
function setScore(player, value) {
    try {
        if (!player || !window.shuoyeWjRank || !window.shuoyeWjRank.on) return;
        if (!player.storage) player.storage = {};
        const next = Math.round(value);
        if (player.storage[SCORE_KEY] === next) return;
        player.storage[SCORE_KEY] = next;
        update(player);
        if (player.playerid != null) {
            pendingScores[player.playerid] = next;
            if (!flushTimer && typeof setTimeout == "function") flushTimer = setTimeout(flushScores, 180);
        }
    } catch (e) {}
}
function addScore(player, delta) {
    if (!player || !delta) return;
    // 各端都记账（联机时两端跑同一套事件流，数值一致）；
    // 主机每次变化都会下发“绝对值”，客机被覆盖回正确值，不累积偏差。
    const before = scoreOf(player);
    setScore(player, before + delta);
}

// ---- 对外 API（客机的下发函数会用到 update）----
window.shuoyeWjRank = window.shuoyeWjRank || {};
window.shuoyeWjRank.on = !!window.shuoyeWjRank.on;
window.shuoyeWjRank.update = update;
window.shuoyeWjRank.refresh = refresh;
window.shuoyeWjRank.clear = clearAll;
window.shuoyeWjRank.rankKey = rankKey;

// ---- 计分本体：一条全局规则技，引擎负责在每次事件结束/回合开始时喊它 ----
const rankSkill = {
    // 与包内其它规则技一致：不进技能列表、不弹发动提示、不进日志
    charlotte: true,
    nopop: true,
    popup: false,
    silent: true,
    logv: false,
    forced: true,
    priority: -100,
    lastDo: true,
    trigger: { global: TRIGGERS },
    filter(event, player, triggerName) {
        // 同一次事件只结算一次：arrangeTrigger（content.js:3496）是按座次逐个懒执行的，
        // 第一个座次跑完 content 就在 trigger 事件上打了标记，后面的座次在这里直接返回 false，
        // 于是「global 触发排 N 次」只剩 1 次真正执行，省掉 N-1 个空事件。
        if (event && event["_shuoyeWjRank_" + triggerName]) return false;
        // 没有维吉尔的对局整条忽略
        return hasWeijier();
    },
    async content(event, trigger, player) {
        try {
            if (!trigger) return;
            // global 触发会按座次对每名角色各跑一次，这里在 trigger 事件上打标记，
            // 保证同一个事件只结算一次（arrangeTrigger 每次传给 createTrigger 的都是同一个 trigger 对象）
            const key = "_shuoyeWjRank_" + (event && event.triggername);
            if (trigger[key]) return;
            trigger[key] = true;
            if (!shouldRun()) return;
            const name = trigger.name;
            if (name === "damage") {
                // damageAfter：num 是最终伤害值（护甲/减伤都已结算完）
                const num = typeof trigger.num == "number" ? trigger.num : 0;
                if (num <= 0) return;
                if (trigger.source) addScore(trigger.source, 3 * num);
                if (trigger.player) addScore(trigger.player, -2 * num);
                return;
            }
            if (name === "loseHp") {
                const num = typeof trigger.num == "number" ? trigger.num : 0;
                if (num > 0 && trigger.player) addScore(trigger.player, -num);
                return;
            }
            if (name === "useCard" || name === "respond") {
                if (trigger.player) addScore(trigger.player, 1);
                return;
            }
            // roundStart / phaseAfter：只补挂角标（换肤、换将、头像节点重建后重新贴），不改分
            refresh();
        } catch (e) {}
    },
};

function installRankSkill() {
    try {
        // 无条件覆盖：重载扩展 / 热重载时以最新模块为准，否则会一直用着旧闭包，
        // 看起来就像「改了没生效」，必须整个重开游戏。
        lib.skill[SKILL_NAME] = rankSkill;
        if (lib.translate) {
            if (!lib.translate[SKILL_NAME]) lib.translate[SKILL_NAME] = "评分";
            if (!lib.translate[SKILL_NAME + "_info"]) {
                lib.translate[SKILL_NAME + "_info"] =
                    "DMC 风格的对局评分：造成伤害、使用或打出牌加分，受到伤害、失去体力扣分，按分数显示 D/C/B/A/S/SS/SSS。";
            }
        }
        // lib.skill.global 是数组（library/skill.js:1483）；addGlobalSkill 顺带注册
        // lib.hook.globalskill["global_<触发名>"] 与 lib.hookmap，之后引擎才会喊这些触发。
        if (lib.skill.global && !lib.skill.global.includes(SKILL_NAME)) game.addGlobalSkill(SKILL_NAME);
    } catch (e) {}
}
// 注册全局技：模块加载时挂一次，lib.arenaReady（arena 创建时）再兜一次。
// lib.arenaReady 只在 ui.create.arena() 时抽干一次，抽干后会被 delete，所以判一下存在。
installRankSkill();
try {
    if (lib.arenaReady) lib.arenaReady.push(installRankSkill);
} catch (e) {}

// ---- 启用判定：场上有维吉尔（或其虚界技持有者）----
// 每次触发都会问一次（而且 global 角色会按座次问 N 次），而 hasSkill 内部是
// getSkills + expandSkills（player.js:13272），不缓存的话没维吉尔的对局每次事件要白查 N² 次。
// 所以按「人数/死亡数/大回合/当前回合序号」做键缓存：名单或回合一变就重算。
// 代价：局中才通过虚界技拿到【拿手好戏】的极端情况，要等下一次回合切换才启用。
let wjCacheKey = null;
let wjCacheValue = false;
function wjCacheStamp() {
    try {
        return (
            (game.players ? game.players.length : 0) +
            "/" +
            (game.dead ? game.dead.length : 0) +
            "/" +
            (game.roundNumber || 0) +
            "/" +
            (game.phaseNumber || 0)
        );
    } catch (e) {
        return "";
    }
}
function hasWeijier() {
    try {
        const stamp = wjCacheStamp();
        if (wjCacheKey === stamp) return wjCacheValue;
        const value = (game.players || [])
            .concat(game.dead || [])
            .some((p) => {
                if (!p) return false;
                if (p.name1 === "shuoye_weijier" || p.name2 === "shuoye_weijier") return true;
                try {
                    return typeof p.hasSkill == "function" && p.hasSkill("shuoye_wj_nashou");
                } catch (e) {
                    return false;
                }
            });
        wjCacheKey = stamp;
        wjCacheValue = value;
        return value;
    } catch (e) {
        return false;
    }
}
// 惰性启用：全局技先无条件挂上（filter 不满足时什么都不做），第一次确认“场上有维吉尔”才真正开始工作。
// 不能在 lib.arenaReady 里判：它是在 ui.create.arena() 里被抽干的（ui/create/index.js:2924-2927），
// 那个时间点 game.players 还是空的，hasWeijier() 永远为 false。
function shouldRun() {
    try {
        if (window.shuoyeWjRank.on) return true;
        if (!hasWeijier()) return false;
        window.shuoyeWjRank.on = true;
        try {
            if (typeof setTimeout == "function") setTimeout(refresh, 200);
        } catch (e) {}
        // 同步给客机：让它们在 0 分时就显示全员 D 角标，而不是等第一次得分
        broadcastEnable();
        game.log("【维吉尔】对局评分已启用");
        return true;
    } catch (e) {
        return false;
    }
}
try {
    if (Array.isArray(lib.onfree)) {
        lib.onfree.push(function () {
            try {
                clearAll();
                window.shuoyeWjRank.on = false;
            } catch (e) {}
        });
    }
} catch (e) {}

export default window.shuoyeWjRank;
