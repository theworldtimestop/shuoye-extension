import { lib, game, ui, get, ai, _status } from "noname";

/* =========================================================================
 * 朔夜扩展 · 淘汰赛模式（单机）
 * 流程：
 *   选分包 → 选武将池 → 每局：选人数(2~8) → 随机抽人 → 换下/换上 + 自由组队 + 选操作武将
 *   → 战斗（多队混战，最后存活的队伍获胜）→ 落败方全员淘汰 → 战果结算
 * 进度（分包、武将池、淘汰名单、击杀、局数、冠军）保存在本机 localStorage。
 * 未淘汰武将不足 2 名时淘汰赛结束，剩下的最后 1 名成为总冠军。
 * ========================================================================= */

const MODE_ID = "shuoye_taotai";
const STATE_SUFFIX = "shuoye_taotai_state";
const TEAM_PREFIX = "shuoye_taotai_team_";
const TEAM_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const TEAM_COLORS = ["#c0392b", "#2980b9", "#27ae60", "#8e44ad", "#d35400", "#16a085", "#7f8c8d", "#ad1457"];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const HANDCARDS = 4;
const RANK_LIMIT = 64;
const STYLE_ID = "shuoye-taotai-style";
const OPTION_KEY = "shuoye_taotai_options";
let battleOptions = { autoNext: false, defaultAuto: false };
const RANK_GROUPS = [
    { key: "64", label: "止步 64 强（64 进 32 被淘汰）", from: 33, to: 64 },
    { key: "32", label: "止步 32 强（32 进 16 被淘汰）", from: 17, to: 32 },
    { key: "16", label: "止步 16 强（16 进 8 被淘汰）", from: 9, to: 16 },
    { key: "8", label: "8 强", from: 5, to: 8 },
    { key: "4", label: "4 强", from: 3, to: 4 },
    { key: "2", label: "亚军（2 强）", from: 2, to: 2 },
    { key: "1", label: "冠军", from: 1, to: 1 },
];

/* ======================= 样式 ======================= */
function installStyle() {
    try {
        if (typeof document === "undefined" || !document.head || document.getElementById(STYLE_ID)) {
            return;
        }
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.innerHTML = [
            ".dialog.shuoye-taotai-dialog{left:0!important;right:0!important;margin-left:auto!important;margin-right:auto!important;",
            "width:min(92vw,700px)!important;height:min(74vh,600px)!important;max-height:calc(100% - 60px)!important;top:30px!important;bottom:auto!important;}",
            ".dialog.shuoye-taotai-dialog > .content-container{overflow-y:auto!important;overflow-x:hidden!important;}",
            ".dialog.shuoye-taotai-dialog .content{width:100%;box-sizing:border-box;padding:0 4px 8px 4px;}",
            ".shuoye-taotai-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;width:100%;margin:4px 0;box-sizing:border-box;}",
            ".shuoye-taotai-row > div{flex:0 0 auto;}",
            ".shuoye-taotai-row > div,.shuoye-taotai-entry > div,.shuoye-taotai-grid > div,.shuoye-taotai-rank-list > div,.shuoye-taotai-btn{position:relative;}",
            ".shuoye-taotai-btn{display:inline-block;width:auto!important;margin:3px 5px!important;padding:4px 10px!important;",
            "border-radius:6px;cursor:pointer;font-size:17px;line-height:22px;background:rgba(0,0,0,0.35);color:#f2f2f2;}",
            ".shuoye-taotai-btn.shuoye-taotai-on{background:#2e7d32;color:#fff;}",
            ".shuoye-taotai-btn.shuoye-taotai-off{opacity:0.45;pointer-events:none;}",
            ".shuoye-taotai-btn.shuoye-taotai-chip{text-align:center;border:2px solid rgba(255,255,255,0.25);}",
            ".shuoye-taotai-btn.shuoye-taotai-chip.shuoye-taotai-on{font-weight:bold;box-shadow:0 0 0 2px rgba(255,255,255,0.75),0 0 8px rgba(255,255,255,0.35);}",
            ".shuoye-taotai-grid{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;",
            "width:100%;padding:7px 2px;",
            "box-sizing:border-box;border-radius:6px;background:rgba(0,0,0,0.16);}",
            ".shuoye-taotai-grid .button.character{width:78px;height:98px;margin:3px;flex:0 0 auto;position:relative;",
            "background-size:cover;background-position:center;cursor:pointer;}",
            ".shuoye-taotai-grid .button.character > .name{font-size:15px;line-height:15px;top:18px;max-height:74px;}",
            ".shuoye-taotai-grid .button.character > .hp{font-size:13px;}",
            ".shuoye-taotai-grid .button.character.shuoye-taotai-on{box-shadow:0 0 0 3px #ffd54f,0 0 10px rgba(255,213,79,0.85);}",
            ".shuoye-taotai-grid .button.character.shuoye-taotai-out{filter:grayscale(1) brightness(0.55);}",
            ".shuoye-taotai-grid .button.character.shuoye-taotai-picked{box-shadow:0 0 0 3px #66bb6a,0 0 10px rgba(102,187,106,0.85);}",
            ".shuoye-taotai-search{display:block;text-align:center;",
            "border:2px solid #666;border-radius:6px;padding:2px 6px;background:rgba(0,0,0,0.25);color:#fff;}",
            ".shuoye-taotai-rank-title{font-size:19px;font-weight:bold;margin-top:8px;color:#ffd54f;}",
            ".shuoye-taotai-rank-list{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;width:100%;margin:2px 0 6px;}",
            ".shuoye-taotai-rank-item{display:inline-block;padding:2px 8px;border-radius:6px;background:rgba(0,0,0,0.28);font-size:16px;}",
            ".shuoye-taotai-rank-item.shuoye-taotai-champion{box-shadow:0 0 0 2px #ffd54f,0 0 12px rgba(255,213,79,0.8);}",
            `
            /* 使用当前游戏坐标系的可用窗口，避免手机的界面缩放再缩小一次 vh/vw。 */
            #arena > .dialog.shuoye-taotai-panel {
                position:fixed; display:flex; flex-direction:column; box-sizing:border-box;
                top:50px!important; bottom:16px!important; margin:auto!important;
                width:calc(100% - 36px)!important; max-width:920px!important;
                height:auto!important; min-height:0!important; max-height:880px!important;
                padding:0; overflow:hidden; background:rgba(22,17,15,.44); border-radius:10px;
                color:#fff; text-shadow:0 1px 3px #17130f; transition-property:opacity,transform;
            }
            #arena > .dialog.shuoye-taotai-match {max-width:1180px!important; max-height:700px!important;}
            #arena > .dialog.shuoye-taotai-phone {
                top:max(7px,env(safe-area-inset-top))!important; bottom:max(7px,env(safe-area-inset-bottom))!important;
                left:max(10px,env(safe-area-inset-left))!important; right:max(10px,env(safe-area-inset-right))!important;
                width:auto!important; max-width:none!important; max-height:none!important;
            }
            #arena > .shuoye-taotai-panel > .bar {display:none!important;}
            #arena > .shuoye-taotai-panel > .content-container {
                position:relative; flex:1 1 auto; min-height:0; top:auto; height:auto; width:100%;
                overscroll-behavior:contain; touch-action:pan-y; transition:none;
            }
            #arena > .shuoye-taotai-panel > .content-container > .content {
                position:relative; top:auto; left:auto; width:100%; height:auto; padding:0 9px;
                overflow:visible; transition:none;
            }
            .shuoye-taotai-head,.shuoye-taotai-head>div,.shuoye-taotai-panel>.shuoye-taotai-warn,
            .shuoye-taotai-panel>.shuoye-taotai-footer {
                position:relative; flex:none; box-sizing:border-box; transition:none;
            }
            .shuoye-taotai-head {
                order:-1; display:flex; justify-content:center; flex-wrap:wrap; align-items:center;
                gap:4px 24px; padding:10px 14px 7px; border-bottom:1px solid #e8ce963d;
            }
            .shuoye-taotai-head>.caption {width:auto; margin:0; padding:0; font-size:20px; line-height:28px; color:#fff1c5;}
            .shuoye-taotai-meta {max-width:100%; font-size:16px; line-height:24px;}
            .shuoye-taotai-meta:empty,.shuoye-taotai-panel>.shuoye-taotai-warn:empty {display:none;}
            .shuoye-taotai-panel>.shuoye-taotai-warn {padding:5px 8px 0;}
            .shuoye-taotai-panel>.shuoye-taotai-footer {
                width:100%; padding:9px 8px 15px; margin:0; background:rgba(0,0,0,.1); border-top:1px solid #e8ce963d;
            }
            .shuoye-taotai-panel .shuoye-taotai-btn {
                min-height:34px; max-width:100%; box-sizing:border-box; line-height:26px; overflow-wrap:anywhere;
            }
            .shuoye-taotai-tools {width:100%; display:flex; align-items:center; justify-content:center; gap:12px;}
            .shuoye-taotai-tools .shuoye-taotai-search {
                flex:none; width:min(38%,280px); min-width:0; margin:0; box-sizing:border-box; height:36px; font-size:16px;
            }
            .shuoye-taotai-search::placeholder {color:#ddd;}
            .shuoye-taotai-tools .shuoye-taotai-filters {
                position:relative; width:auto; min-width:0; margin:0; max-height:84px; overflow-y:auto;
                overscroll-behavior:contain; touch-action:pan-y; gap:4px;
            }
            .shuoye-taotai-panel .shuoye-taotai-grid {margin:0; width:100%;}
            .shuoye-taotai-roster {
                display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,max(420px,45%)),1fr));
                box-sizing:border-box; gap:8px; padding-bottom:4px;
            }
            .shuoye-taotai-entry {
                position:relative; display:grid; align-items:center; box-sizing:border-box;
                grid-template-columns:auto minmax(0,1fr) auto 96px; gap:5px 9px;
                padding:7px 10px; background:rgba(0,0,0,.26); border-radius:6px;
            }
            .shuoye-taotai-entry .button.character {
                grid-column:1; grid-row:1/3; width:68px; height:86px; margin:0; position:relative;
                background-size:cover; background-position:center;
            }
            /* 名字在头像右侧写全，避免小图上长名字延伸到下一行。 */
            .shuoye-taotai-entry .button.character>.name {display:none;}
            .shuoye-taotai-entry-name {font-size:18px; text-align:left; overflow-wrap:anywhere;}
            .shuoye-taotai-entry-name::before {content:attr(data-seat) "."; margin-right:7px; font-size:15px; color:#dac8aa;}
            .shuoye-taotai-entry .shuoye-taotai-btn {margin:0!important; padding:3px 8px!important;}
            .shuoye-taotai-teams {
                grid-row:2; grid-column:2/-1; display:grid;
                grid-template-columns:repeat(var(--taotai-team-count),minmax(0,1fr)); gap:6px;
            }
            .shuoye-taotai-teams .shuoye-taotai-chip {
                position:relative; min-width:0; line-height:30px; padding:0!important; font-size:17px;
            }
            @media (max-width:960px),(max-height:640px) {
                .shuoye-taotai-panel .shuoye-taotai-head {padding:5px 10px;}
                .shuoye-taotai-panel .shuoye-taotai-roster {margin:3px 4px; gap:5px;}
                .shuoye-taotai-panel .shuoye-taotai-entry {gap:4px 7px; padding:4px 7px;}
                .shuoye-taotai-entry .button.character {width:57px; height:72px;}
                .shuoye-taotai-panel .shuoye-taotai-entry .shuoye-taotai-btn {font-size:16px;}
                .shuoye-taotai-panel .shuoye-taotai-footer {gap:6px; padding:6px 5px 12px;}
                .shuoye-taotai-panel .shuoye-taotai-footer .shuoye-taotai-btn {margin:0 2px!important; font-size:16px;}
            }
            `,
            "#shuoye-taotai-options{position:relative;display:flex!important;width:max-content;height:auto;gap:4px;pointer-events:auto;}",
            "#window>#shuoye-taotai-options{position:fixed;top:44px;left:7px;z-index:12000;}",
            "#shuoye-taotai-options .shuoye-taotai-option{position:relative;padding:3px 7px;border-radius:5px;background:rgba(0,0,0,.5);color:#eee;font-size:13px;cursor:pointer;white-space:nowrap;}",
            "#shuoye-taotai-options .shuoye-taotai-option.shuoye-taotai-on{background:#2e7d32;color:#fff;}",
            ".shuoye-taotai-hint{font-size:15px;color:#cccccc;}",
            ".shuoye-taotai-warn{font-size:16px;color:#ffb74d;}",
        ].join("");
        document.head.appendChild(style);
    } catch (e) {
        /* ignore */
    }
}

/* ======================= 存档 ======================= */
function stateKey() {
    return (lib.configprefix || "") + STATE_SUFFIX;
}
function loadOptions() {
    try {
        const raw = JSON.parse(localStorage.getItem((lib.configprefix || "") + OPTION_KEY) || "{}");
        return { autoNext: !!raw.autoNext, defaultAuto: !!raw.defaultAuto };
    } catch (e) { return { autoNext: false, defaultAuto: false }; }
}
function saveOptions() {
    try { localStorage.setItem((lib.configprefix || "") + OPTION_KEY, JSON.stringify(battleOptions)); } catch (e) {}
}
function toggleBattleOption(key, node) {
    battleOptions[key] = !battleOptions[key];
    node.classList.toggle("shuoye-taotai-on", battleOptions[key]);
    node.innerHTML = (key === "autoNext" ? "自动下一局" : "默认托管") + "：" + (battleOptions[key] ? "开" : "关");
    saveOptions();
    if (key === "defaultAuto" && currentRuntime && !_status.over && ui.click?.auto) {
        const want = battleOptions.defaultAuto;
        if (!!_status.auto !== want) ui.click.auto("forced");
    }
}
function installBattleSwitches(parent) {
    const existing = parent.ownerDocument?.getElementById("shuoye-taotai-options");
    if (existing) {
        parent.appendChild(existing);
        return existing;
    }
    const box = ui.create.div("#shuoye-taotai-options", parent);
    for (const [key, text] of [["autoNext", "自动下一局"], ["defaultAuto", "默认托管"]]) {
        const node = ui.create.div(".shuoye-taotai-option", box);
        node.innerHTML = text + "：" + (battleOptions[key] ? "开" : "关");
        node.classList.toggle("shuoye-taotai-on", battleOptions[key]);
        node.listen(() => toggleBattleOption(key, node));
    }
    return box;
}
function defaultState() {
    return {
        packs: [],
        pool: [],
        eliminated: [],
        kills: {},
        round: 0,
        champion: "",
        finished: false,
    };
}
function normalizeState(raw) {
    const state = defaultState();
    if (!raw || typeof raw !== "object") {
        return state;
    }
    if (Array.isArray(raw.packs)) {
        state.packs = raw.packs.filter((id) => typeof id === "string" && id);
    }
    if (Array.isArray(raw.pool)) {
        const seen = {};
        for (const name of raw.pool) {
            // 不在这里按 lib.character 过滤：扩展/分包临时关闭时武将暂时不存在，
            // 若把它从存档里删掉，重新启用后就再也找不回来了
            if (typeof name !== "string" || !name || seen[name]) {
                continue;
            }
            seen[name] = true;
            state.pool.push(name);
        }
    }
    if (Array.isArray(raw.eliminated)) {
        const seen = {};
        for (const name of raw.eliminated) {
            if (typeof name !== "string" || !name || seen[name]) {
                continue;
            }
            seen[name] = true;
            state.eliminated.push(name);
        }
    }
    if (raw.kills && typeof raw.kills === "object") {
        for (const name in raw.kills) {
            const value = Math.floor(Number(raw.kills[name]));
            if (Number.isFinite(value) && value > 0) {
                state.kills[name] = value;
            }
        }
    }
    if (Number.isFinite(Number(raw.round))) {
        state.round = Math.max(0, Math.floor(Number(raw.round)));
    }
    if (typeof raw.champion === "string" && raw.champion) {
        state.champion = raw.champion;
    }
    state.finished = !!raw.finished;
    return state;
}
function loadState() {
    try {
        const raw = localStorage.getItem(stateKey());
        return normalizeState(raw ? JSON.parse(raw) : null);
    } catch (e) {
        return defaultState();
    }
}
function saveState(state) {
    try {
        localStorage.setItem(stateKey(), JSON.stringify(state));
    } catch (e) {
        /* ignore */
    }
}
function resetState(state) {
    const next = defaultState();
    if (state) {
        next.packs = Array.isArray(state.packs) ? state.packs.slice() : [];
        next.pool = Array.isArray(state.pool) ? state.pool.slice() : [];
    }
    return next;
}
function remainingNames(state) {
    if (!state || !Array.isArray(state.pool)) {
        return [];
    }
    const eliminated = new Set(state.eliminated || []);
    return state.pool.filter((name) => !eliminated.has(name) && lib.character[name]);
}
function eliminatedList(state) {
    if (!state || !Array.isArray(state.eliminated) || !Array.isArray(state.pool)) {
        return [];
    }
    // 只能在武将池里的已淘汰武将被抽到，避免分包变动后抽到已不在池中的武将
    return state.eliminated.filter((name) => typeof name === "string" && lib.character[name] && state.pool.includes(name));
}
function rankList(state, includeSurvivors) {
    const list = [];
    const eliminated = (state.eliminated || []).filter((name) => typeof name === "string");
    if (state.champion) {
        list.push(state.champion);
    } else if (includeSurvivors) {
        const survivors = remainingNames(state).slice(0);
        survivors.sort((a, b) => (state.kills[b] || 0) - (state.kills[a] || 0) || get.translation(a).localeCompare(get.translation(b), "zh"));
        for (const name of survivors) {
            if (!list.includes(name)) {
                list.push(name);
            }
        }
    }
    for (let i = eliminated.length - 1; i >= 0; i--) {
        if (list.includes(eliminated[i])) {
            continue;
        }
        list.push(eliminated[i]);
    }
    return list.map((name, index) => ({
        name,
        rank: index + 1,
        kills: Math.max(0, Math.floor(Number(state.kills && state.kills[name]) || 0)),
    }));
}

/* ======================= 武将 / 分包 ======================= */
function trans(name) {
    return get.translation(name) || name;
}
function isUsableCharacter(name) {
    const info = lib.character[name];
    if (!info) {
        return false;
    }
    if (info[4]) {
        if (info.isBoss || info.isHiddenBoss || info.isMinskin || info.isUnseen) {
            return false;
        }
        if (info.isHiddenInStoneMode || info.isFellowInStoneMode) {
            return false;
        }
        if (info.isChessBoss || info.isJiangeBoss || info.isJiangeMech) {
            return false;
        }
        if (info.isAiForbidden) {
            return false;
        }
    }
    return true;
}
function getPackList() {
    const builtin = [];
    const extension = [];
    const stock = lib.config && lib.config.all && Array.isArray(lib.config.all.characters) ? lib.config.all.characters : [];
    const packs = lib.characterPack || {};
    for (const packId of Object.keys(packs)) {
        if (!packId || packId.indexOf("mode_") === 0) {
            continue;
        }
        const pack = packs[packId];
        if (!pack || typeof pack !== "object") {
            continue;
        }
        const names = Object.keys(pack).filter((name) => isUsableCharacter(name));
        if (!names.length) {
            continue;
        }
        const rawLabel = lib.translate[packId + "_character_config"];
        const label = typeof rawLabel === "string" && rawLabel ? rawLabel.replace(/<[^>]+>/g, "") : packId;
        const item = { id: packId, label, names };
        if (stock.includes(packId)) {
            builtin.push(item);
        } else {
            extension.push(item);
        }
    }
    const byLabel = (a, b) => String(a.label).localeCompare(String(b.label), "zh");
    builtin.sort(byLabel);
    extension.sort(byLabel);
    return { builtin, extension };
}
function collectPackCharacters(packIds) {
    const { builtin, extension } = getPackList();
    const all = builtin.concat(extension);
    const set = new Set();
    const result = [];
    for (const packId of packIds || []) {
        const pack = all.find((item) => item.id === packId);
        if (!pack) {
            continue;
        }
        for (const name of pack.names) {
            if (set.has(name)) {
                continue;
            }
            set.add(name);
            result.push(name);
        }
    }
    return result;
}
function packOfCharacter(name) {
    const packs = lib.characterPack || {};
    for (const packId of Object.keys(packs)) {
        if (packId.indexOf("mode_") === 0) {
            continue;
        }
        const pack = packs[packId];
        if (pack && Object.prototype.hasOwnProperty.call(pack, name)) {
            return packId;
        }
    }
    return "";
}
function searchKeyOf(name) {
    let py = "";
    try {
        py = get.pinyin(trans(name), false).join("");
    } catch (e) {
        py = "";
    }
    return (trans(name) + "|" + name + "|" + py).toLowerCase();
}
function drawRandom(list, count) {
    const pool = list.slice(0);
    const result = [];
    while (result.length < count && pool.length) {
        const index = Math.floor(Math.random() * pool.length);
        result.push(pool.splice(index, 1)[0]);
    }
    return result;
}
// 只从本场替补中抽人。替补不够时随机挑选要换的座位，保留原来的队伍和操作位。
function redrawRoster(entries, candidates) {
    const playing = new Set(entries.map(entry => entry.name));
    const bench = candidates.filter(name => !playing.has(name));
    const names = drawRandom(bench, entries.length);
    const seats = names.length === entries.length ? entries : drawRandom(entries, names.length);
    seats.forEach((entry, i) => { entry.name = names[i]; });
    return seats.length;
}

// 数量不足时尽量保留原操作位和分队。截取前几个座位可能全是同队，必须留下一个对手。
function nextMatchPick(previous, remaining) {
    const { entries, humanIndex } = previous;
    const count = Math.min(entries.length, remaining.length, MAX_PLAYERS);
    if (count < MIN_PLAYERS) return null;
    const teams = entries.slice(0, count).map(entry => entry.team);
    const index = Math.min(humanIndex, count - 1);
    teams[index] = entries[humanIndex].team;
    if (new Set(teams).size === 1) {
        const opponent = entries.find(entry => entry.team !== teams[index]);
        if (!opponent) return null;
        teams[index === count - 1 ? 0 : count - 1] = opponent.team;
    }
    const last = new Set(entries.map(entry => entry.name));
    const names = drawRandom(remaining.filter(name => !last.has(name)), count);
    if (names.length < count) names.push(...drawRandom(remaining.filter(name => last.has(name)), count - names.length));
    return { entries: drawRandom(names, count).map((name, i) => ({ name, team: teams[i] })), humanIndex: index };
}

/* ======================= 通用界面 ======================= */
function runDialog(title, build) {
    return new Promise((resolve) => {
        const dialog = ui.create.dialog(title, "hidden");
        dialog.classList.add("shuoye-taotai-dialog");
        let done = false;
        const finish = (value) => {
            if (done) {
                return;
            }
            done = true;
            try {
                dialog.close();
            } catch (e) {
                /* ignore */
            }
            resolve(value);
        };
        try {
            build(dialog, finish);
            dialog.open();
        } catch (e) {
            console.error("[朔夜] 淘汰赛界面异常", e);
            finish(null);
        }
    });
}
function addText(dialog, html, extra) {
    const node = ui.create.div("", dialog.content);
    node.innerHTML = html;
    node.style.textAlign = "center";
    node.style.margin = "4px 0";
    if (extra) {
        Object.assign(node.style, extra);
    }
    return node;
}
function addRow(dialog, extra) {
    const row = ui.create.div(".shuoye-taotai-row", dialog.content);
    if (extra) {
        Object.assign(row.style, extra);
    }
    return row;
}
function addButton(parent, html, onclick, opts) {
    const node = ui.create.div(".popup.text.textbutton.shuoye-taotai-btn", parent);
    node.innerHTML = html;
    if (opts && opts.selected) {
        node.classList.add("shuoye-taotai-on");
    }
    if (opts && opts.color) {
        node.style.backgroundColor = opts.color;
        node.style.color = "#fff";
    }
    if (opts && opts.disabled) {
        node.classList.add("shuoye-taotai-off");
    }
    if (typeof onclick === "function") {
        node.listen(onclick);
    }
    return node;
}
// 长列表使用游戏当前的缩放坐标系。标题和操作栏都放在滚动区外，避免列表把确认键挤出面板。
function setupPanel(dialog, kind) {
    dialog.classList.add("fixed", "noupdate", "shuoye-taotai-panel", "shuoye-taotai-" + kind);
    dialog.classList.toggle("shuoye-taotai-phone", !!lib.config.phonelayout);
    const head = ui.create.div(".shuoye-taotai-head", dialog);
    head.appendChild(dialog.content.firstElementChild);
    const meta = ui.create.div(".shuoye-taotai-meta", head);
    const notice = ui.create.div(".shuoye-taotai-warn", dialog);
    notice.setAttribute("role", "status");
    const footer = ui.create.div(".shuoye-taotai-row.shuoye-taotai-footer", dialog);
    const setNotice = text => { notice.textContent = text; };
    return { head, meta, footer, setNotice };
}
function addSearch(head) {
    const bar = ui.create.div(".shuoye-taotai-tools", head);
    const input = document.createElement("input");
    input.className = "shuoye-taotai-search";
    input.placeholder = "搜索武将（名字 / 拼音）";
    bar.appendChild(input);
    return { bar, input };
}
async function showMessage(title, html, label) {
    await runDialog(title, (dialog, finish) => {
        addText(dialog, html);
        const row = addRow(dialog);
        addButton(row, label || "知道了", () => finish(true));
    });
}

/* ======================= 选分包 ======================= */
async function choosePacksDialog(state) {
    const { builtin, extension } = getPackList();
    const all = builtin.concat(extension);
    const ids = all.map((item) => item.id);
    const selected = new Set((Array.isArray(state.packs) ? state.packs : []).filter((id) => ids.includes(id)));
    const action = await runDialog("淘汰赛 · 第 1 步：选择分包（可多选）", (dialog, finish) => {
        const { meta, footer, setNotice } = setupPanel(dialog, "packs");
        meta.textContent = "至少选 1 个分包，再选择武将池。";
        const refreshList = [];
        for (const [groupLabel, list] of [
            ["本体分包", builtin],
            ["扩展分包", extension],
        ]) {
            if (!list.length) {
                continue;
            }
            addText(dialog, `<b>${groupLabel}</b>`, { marginTop: "8px" });
            const row = addRow(dialog);
            for (const item of list) {
                const btn = addButton(row, `${item.label}（${item.names.length}）`, () => {
                    if (selected.has(item.id)) {
                        selected.delete(item.id);
                    } else {
                        selected.add(item.id);
                    }
                    refresh();
                    setNotice("");
                });
                const refresh = () => {
                    btn.classList.toggle("shuoye-taotai-on", selected.has(item.id));
                };
                refresh();
                refreshList.push(refresh);
            }
        }
        addButton(footer, "全选", () => {
            all.forEach((item) => selected.add(item.id));
            refreshList.forEach((fn) => fn());
            setNotice("");
        });
        addButton(footer, "清空", () => {
            selected.clear();
            refreshList.forEach((fn) => fn());
            setNotice("");
        });
        addButton(footer, "取消", () => finish(null));
        addButton(
            footer,
            "下一步：选择武将池",
            () => {
                if (!selected.size) {
                    setNotice("至少选择 1 个分包");
                    return;
                }
                finish(Array.from(selected));
            },
            { color: "#2e7d32" },
        );
    });
    return action || null;
}

/* ======================= 选武将池 ======================= */
async function choosePoolDialog(state, packIds, initialPool) {
    const { builtin, extension } = getPackList();
    const allPacks = builtin.concat(extension);
    const selectedPacks = packIds.map((id) => allPacks.find((item) => item.id === id)).filter(Boolean);
    const allowed = [];
    const packOf = {};
    for (const pack of selectedPacks) {
        for (const name of pack.names) {
            if (Object.prototype.hasOwnProperty.call(packOf, name)) {
                continue;
            }
            packOf[name] = pack.id;
            allowed.push(name);
        }
    }
    const eliminated = new Set(state.eliminated || []);
    const poolSet = new Set(initialPool.filter((name) => allowed.includes(name) && !eliminated.has(name)));
    while (true) {
        const action = await runDialog("淘汰赛 · 第 2 步：选择武将池", (dialog, finish) => {
            const { head, meta, footer, setNotice } = setupPanel(dialog, "pool");
            const out = allowed.filter(name => eliminated.has(name)).length;
            const updateHeader = () => {
                setNotice("");
                meta.innerHTML = `武将池 <b>${poolSet.size + out}</b> 名（未淘汰 <b>${poolSet.size}</b> 名，已淘汰 ${out} 名） · 至少选 2 名未淘汰武将`;
            };
            updateHeader();
            const { bar, input } = addSearch(head);
            input.placeholder = "按名字或拼音搜索，点武将牌增减";
            let packFilter = "";
            const filterRow = ui.create.div(".shuoye-taotai-row.shuoye-taotai-filters", bar);
            lib.setScroll(filterRow);
            const filterButtons = [];
            const addFilterButton = (label, id) => {
                const btn = addButton(filterRow, label, () => {
                    packFilter = id;
                    filterButtons.forEach((item) => item.btn.classList.toggle("shuoye-taotai-on", item.id === packFilter));
                    applyFilter();
                });
                filterButtons.push({ id, btn });
                return btn;
            };
            addFilterButton("全部", "").classList.add("shuoye-taotai-on");
            for (const pack of selectedPacks) {
                addFilterButton(pack.label, pack.id);
            }
            // 武将网格
            const grid = ui.create.div(".shuoye-taotai-grid", dialog.content);
            const items = [];
            for (const name of allowed) {
                const btn = ui.create.button(name, "character", grid, true);
                const isOut = eliminated.has(name);
                if (isOut) {
                    btn.classList.add("shuoye-taotai-out");
                }
                const refreshBtn = () => {
                    btn.classList.toggle("shuoye-taotai-on", !isOut && poolSet.has(name));
                };
                refreshBtn();
                if (!isOut) {
                    btn.listen(() => {
                        if (poolSet.has(name)) {
                            poolSet.delete(name);
                        } else {
                            poolSet.add(name);
                        }
                        refreshBtn();
                        updateHeader();
                    });
                }
                items.push({ name, btn, key: searchKeyOf(name), pack: packOf[name] || "", out: isOut });
            }
            const applyFilter = () => {
                const keyword = (input.value || "").trim().toLowerCase();
                for (const item of items) {
                    const okPack = !packFilter || item.pack === packFilter;
                    const okKey = !keyword || item.key.indexOf(keyword) >= 0;
                    item.btn.style.display = okPack && okKey ? "" : "none";
                }
            };
            input.addEventListener("input", applyFilter);
            // 底部按钮
            addButton(footer, "全选当前筛选", () => {
                const keyword = (input.value || "").trim().toLowerCase();
                for (const item of items) {
                    if (item.out) {
                        continue;
                    }
                    if (packFilter && item.pack !== packFilter) {
                        continue;
                    }
                    if (keyword && item.key.indexOf(keyword) < 0) {
                        continue;
                    }
                    poolSet.add(item.name);
                    item.btn.classList.add("shuoye-taotai-on");
                }
                updateHeader();
            });
            addButton(footer, "清空", () => {
                poolSet.clear();
                for (const item of items) {
                    if (!item.out) {
                        item.btn.classList.remove("shuoye-taotai-on");
                    }
                }
                updateHeader();
            });
            addButton(footer, "上一步：改分包", () => finish({ type: "back" }));
            addButton(
                footer,
                "确认武将池",
                () => {
                    const kept = allowed.filter((name) => poolSet.has(name) || eliminated.has(name));
                    const alive = kept.filter((name) => !eliminated.has(name)).length;
                    if (alive < MIN_PLAYERS) {
                        setNotice(`武将池里未淘汰的武将不足 ${MIN_PLAYERS} 名，请至少再选 ${MIN_PLAYERS - alive} 名`);
                        return;
                    }
                    finish({ type: "ok", pool: kept });
                },
                { color: "#2e7d32" },
            );
        });
        if (!action) {
            return null;
        }
        if (action.type === "back") {
            return { back: true };
        }
        if (action.type === "notice") {
            await showMessage("淘汰赛 · 提示", action.text);
            continue;
        }
        if (action.type === "ok") {
            return action.pool;
        }
    }
}

/* 选分包 + 选武将池（可循环：从武将池返回改分包） */
async function editPacksAndPool(state) {
    while (true) {
        const packs = await choosePacksDialog(state);
        if (!packs) {
            return false;
        }
        const allowed = collectPackCharacters(packs);
        const keptPool = (state.pool || []).filter((name) => allowed.includes(name));
        const pool = await choosePoolDialog(state, packs, keptPool);
        if (!pool) {
            continue;
        }
        if (pool.back) {
            state.packs = packs;
            state.pool = keptPool;
            continue;
        }
        state.packs = packs;
        state.pool = pool;
        saveState(state);
        return true;
    }
}

/* ======================= 局前准备 ======================= */
async function showPrepareDialog(state) {
    const remaining = remainingNames(state);
    const eliminatedCount = eliminatedList(state).length;
    return await runDialog(`淘汰赛 · 第 ${state.round + 1} 局`, (dialog, finish) => {
        addText(dialog, `<b style="font-size:22px">朔夜 · 淘汰赛</b>`);
        addText(dialog, `已进行 <b>${state.round}</b> 局　未淘汰武将 <b>${remaining.length}</b> 名　已淘汰 <b>${eliminatedCount}</b> 名`);
        addText(
            dialog,
            `<span class="shuoye-taotai-hint">每局自选 2~${Math.min(MAX_PLAYERS, remaining.length)} 人，从未淘汰武将里随机抽取；<br>` +
                `默认各自为战，也可以自由组队（至少 2 队）。最后存活的队伍获胜，落败方全员淘汰。<br>` +
                `已淘汰武将可参加「复活赛」，胜方队伍全员复活，回到未淘汰名单。<br>` +
                `未淘汰武将不足 2 名时，剩下的最后 1 名就是总冠军。</span>`,
        );
        const row = addRow(dialog, { marginTop: "10px" });
        addButton(row, "开始本局", () => finish({ type: "start" }), { color: "#2e7d32" });
        if (eliminatedCount >= MIN_PLAYERS) {
            addButton(row, `进入复活赛（已淘汰 ${eliminatedCount} 名）`, () => finish({ type: "revival" }), { color: "#8e44ad" });
        }
        addButton(row, "调整分包与武将池", () => finish({ type: "edit" }));
        addButton(row, "重新开始淘汰赛", () => finish({ type: "restart" }));
    });
}

async function confirmRestart() {
    const action = await runDialog("淘汰赛 · 重新开始", (dialog, finish) => {
        addText(dialog, "重新开始会清空<b>淘汰名单、击杀数、局数与冠军</b>（保留当前分包与武将池，之后仍可再调整）。确定吗？");
        const row = addRow(dialog);
        addButton(row, "确定重新开始", () => finish(true), { color: "#c0392b" });
        addButton(row, "取消", () => finish(false));
    });
    return !!action;
}

/* ======================= 选择本局人数 ======================= */
async function choosePlayerCount(available, revival) {
    const max = Math.min(MAX_PLAYERS, available);
    if (max < MIN_PLAYERS) {
        return 0;
    }
    const suggest = max;
    const who = revival ? "已淘汰武将" : "未淘汰武将";
    const action = await runDialog(revival ? "淘汰赛 · 复活赛 · 选择人数" : "淘汰赛 · 选择本局人数", (dialog, finish) => {
        addText(dialog, `当前有 <b>${available}</b> 名${who}，请选择本局参赛人数（${MIN_PLAYERS}~${max} 人）：`);
        addText(dialog, `<span class="shuoye-taotai-hint">选完后会从${who}里随机抽取这么多人参战，抽完还能换下 / 换上。</span>`);
        const row = addRow(dialog);
        for (let n = MIN_PLAYERS; n <= max; n++) {
            addButton(row, `${n} 人${n === suggest ? "（推荐）" : ""}`, () => finish({ count: n }), n === suggest ? { color: "#2e7d32" } : null);
        }
        const footer = addRow(dialog, { marginTop: "8px" });
        addButton(footer, "返回", () => finish(null));
    });
    return action && action.count ? action.count : 0;
}

/* ======================= 换上武将（从未淘汰武将中挑 1 名） ======================= */
async function pickBenchCharacter(allCandidates, excludedNames, revival) {
    const excluded = new Set(excludedNames || []);
    const candidates = (allCandidates || []).filter((name) => !excluded.has(name));
    if (!candidates.length) {
        return { empty: true };
    }
    const action = await runDialog(revival ? "复活赛 · 换上武将（从已淘汰武将中选择）" : "换上武将（从未淘汰武将中选择）", (dialog, finish) => {
        const { head, meta, footer } = setupPanel(dialog, "bench");
        meta.textContent = `点击武将牌即可换上（共 ${candidates.length} 名可选）。`;
        const { input } = addSearch(head);
        const grid = ui.create.div(".shuoye-taotai-grid", dialog.content);
        const items = [];
        for (const name of candidates) {
            const btn = ui.create.button(name, "character", grid, true);
            btn.listen(() => finish({ name }));
            items.push({ btn, key: searchKeyOf(name) });
        }
        input.addEventListener("input", () => {
            const keyword = (input.value || "").trim().toLowerCase();
            for (const item of items) {
                item.btn.style.display = !keyword || item.key.indexOf(keyword) >= 0 ? "" : "none";
            }
        });
        addButton(footer, "取消", () => finish({ cancel: true }));
    });
    return action || { cancel: true };
}

/* ======================= 本局名单（换人 / 组队 / 我操作） ======================= */
async function chooseMatchEntries(state, drawnNames, revival) {
    const entries = drawnNames.map((name, index) => ({ name, team: TEAM_LETTERS[index] }));
    let humanIndex = 0;
    const teamCycle = TEAM_LETTERS.slice(0, entries.length);
    const candidates = () => revival ? eliminatedList(state) : remainingNames(state);
    const title = revival ? "淘汰赛 · 复活赛 · 本局名单" : `淘汰赛 · 第 ${state.round + 1} 局 · 本局名单`;
    const action = await runDialog(title, (dialog, finish) => {
        const { head, meta, footer, setNotice } = setupPanel(dialog, "match");
        installBattleSwitches(head);
        const rows = [];
        const refreshStatus = () => {
            const teamCount = new Set(entries.map(entry => entry.team)).size;
            meta.innerHTML = `本局 <b>${entries.length}</b> 人 · <b>${teamCount}</b> 队　我操作：${trans(entries[humanIndex].name)}`;
        };
        addText(dialog, (revival ? "胜方全员复活。" : "") + "点字母分队，至少保留 2 队。点「换下」更换武将，其余武将由 AI 操作。")
            .classList.add("shuoye-taotai-hint");
        const roster = ui.create.div(".shuoye-taotai-roster", dialog.content);
        roster.style.setProperty("--taotai-team-count", String(teamCycle.length));
        const refreshRow = (index) => {
            const row = rows[index];
            if (!row) {
                return;
            }
            const entry = entries[index];
            for (const item of row.chips) {
                const current = entry.team === item.letter;
                item.chip.classList.toggle("shuoye-taotai-on", current);
                item.chip.style.backgroundColor = current ? TEAM_COLORS[item.colorIndex] : "";
                item.chip.style.color = current ? "#fff" : "";
                item.chip.style.borderColor = TEAM_COLORS[item.colorIndex];
            }
        };
        const refreshHuman = () => {
            rows.forEach((row, index) => {
                const isMe = index === humanIndex;
                row.humanBtn.innerHTML = isMe ? "✔ 我操作" : "我操作";
                row.humanBtn.style.backgroundColor = isMe ? "#2e7d32" : "";
                row.humanBtn.style.color = isMe ? "#fff" : "";
            });
        };
        const setTeam = (index, letter) => {
            const entry = entries[index];
            if (!entry || !teamCycle.includes(letter) || entry.team === letter) {
                return;
            }
            entry.team = letter;
            setNotice("");
            refreshRow(index);
            refreshStatus();
        };
        const setHuman = (index) => {
            if (!entries[index] || humanIndex === index) {
                return;
            }
            humanIndex = index;
            setNotice("");
            refreshHuman();
            refreshStatus();
        };
        const doSwap = async (index) => {
            const row = rows[index];
            if (!row) {
                return;
            }
            try {
                const picked = await pickBenchCharacter(
                    candidates(),
                    entries.map((item) => item.name),
                    revival,
                );
                if (picked && picked.name) {
                    row.entry.name = picked.name;
                    setNotice("");
                    row.applyCharacter(picked.name);
                    refreshStatus();
                } else if (picked && picked.empty) {
                    setNotice(
                        revival
                            ? "没有可以换上的武将（已淘汰的武将都在本局名单里了）。"
                            : "没有可以换上的武将（未淘汰的武将都在本局名单里了）。",
                    );
                } else {
                    setNotice("");
                }
            } catch (e) {
                setNotice("换人时出错：" + (e && e.message ? e.message : e));
            }
        };
        for (let i = 0; i < entries.length; i++) {
            const entry = entries[i];
            const rowNode = ui.create.div(".shuoye-taotai-entry", roster);
            let charBtn = ui.create.button(entry.name, "character", rowNode, true);
            const nameNode = ui.create.div(".shuoye-taotai-entry-name", rowNode);
            nameNode.dataset.seat = String(i + 1);
            nameNode.innerHTML = trans(entry.name);
            const teamBar = ui.create.div(".shuoye-taotai-teams", rowNode);
            const chips = [];
            for (const letter of teamCycle) {
                const colorIndex = Math.max(0, TEAM_LETTERS.indexOf(letter)) % TEAM_COLORS.length;
                const chip = addButton(teamBar, letter, () => setTeam(i, letter));
                chip.classList.add("shuoye-taotai-chip");
                chips.push({ letter, chip, colorIndex });
            }
            addButton(rowNode, "换下", () => {
                doSwap(i);
            });
            const humanBtn = addButton(rowNode, "我操作", () => setHuman(i));
            humanBtn.classList.add("shuoye-taotai-human");
            rows.push({
                entry,
                chips,
                humanBtn,
                applyCharacter(newName) {
                    charBtn = ui.create.button(newName, "character", null, true, charBtn);
                    nameNode.innerHTML = trans(newName);
                },
            });
            refreshRow(i);
        }
        refreshStatus();
        refreshHuman();
        addButton(footer, "返回局前准备", () => finish(null));
        addButton(footer, "随机重新刷新武将", () => {
            const count = redrawRoster(entries, candidates());
            if (!count) {
                setNotice("所有可选武将都在本局名单里，暂无替补。");
                return;
            }
            for (const row of rows) row.applyCharacter(row.entry.name);
            setNotice(count < entries.length ? "替补不足，本次已随机换上 " + count + " 名武将。" : "");
            refreshStatus();
        });
        const assignTeams = (count) => {
            entries.forEach((entry, index) => {
                entry.team = TEAM_LETTERS[index % count];
                refreshRow(index);
            });
            setNotice("");
            refreshStatus();
        };
        addButton(footer, "各自为战", () => assignTeams(entries.length));
        addButton(footer, "均分 A/B", () => assignTeams(2));
        addButton(footer, "开始战斗", () => {
            if (new Set(entries.map(entry => entry.team)).size < 2) {
                setNotice("至少需要 2 支队伍，请点字母重新分队或选择「各自为战」。");
                return;
            }
            finish({ entries, humanIndex });
        }, { color: "#2e7d32" });
    });
    if (!action) {
        return null;
    }
    return { entries: action.entries, humanIndex: action.humanIndex };
}

/* ======================= 战斗 ======================= */
let currentRuntime = null;

// 即死移出座位时不会再产生原版 dieAfter2，两个入口使用同一份击杀和阵亡记录。
function recordDeath(player, source) {
    if (!currentRuntime || (lib.shuoyeDoom?.row(player) && currentRuntime.deathOrder.includes(player))) return;
    if (source && source !== player) {
        const name = currentRuntime.playerEntries.get(source)?.name || source.name;
        if (name) currentRuntime.kills[name] = (currentRuntime.kills[name] || 0) + 1;
    }
    currentRuntime.deathOrder.push(player);
}

function installDieHook() {
    try {
        // 引擎在 die 事件中会对每个阵亡角色调用 player.dieAfter2(source)，
        // 默认版本未定义该方法，这里在 Player.prototype 上接上，用于统计击杀与阵亡顺序
        const proto = lib.element && lib.element.Player && lib.element.Player.prototype;
        if (!proto || proto._shuoyeTaotaiDieHook) {
            return;
        }
        const raw = proto.dieAfter2;
        proto.dieAfter2 = function (source) {
            try {
                recordDeath(this, source);
            } catch (e) {
                /* ignore */
            }
            if (typeof raw === "function") {
                return raw.apply(this, arguments);
            }
        };
        proto._shuoyeTaotaiDieHook = true;
    } catch (e) {
        /* ignore */
    }
}

function teamLetterOf(player) {
    const group = lib.shuoyeDoom?.row(player);
    if (group) return TEAM_LETTERS[group.team];
    const identity = player && player.identity;
    if (typeof identity !== "string" || identity.indexOf(TEAM_PREFIX) !== 0) {
        return "";
    }
    return identity.slice(TEAM_PREFIX.length);
}
function aliveTeams() {
    const teams = [];
    for (const player of game.players) {
        const letter = teamLetterOf(player);
        if (letter && !teams.includes(letter)) {
            teams.push(letter);
        }
    }
    return teams;
}

function setupBattle(entries, humanIndex) {
    const num = entries.length;
    // 座位顺序：你操作的武将固定在 1 号位（先手），其余按名单顺序
    const seats = [entries[humanIndex]];
    for (let i = 0; i < entries.length; i++) {
        if (i !== humanIndex) {
            seats.push(entries[i]);
        }
    }
    game.prepareArena(num);
    for (const player of game.players) {
        player.getId();
    }
    for (const letter of TEAM_LETTERS) {
        lib.translate[TEAM_PREFIX + letter] = letter + "队";
    }
    for (let i = 0; i < seats.length; i++) {
        const player = game.players[i];
        const entry = seats[i];
        player.init(entry.name);
        player.identity = TEAM_PREFIX + entry.team;
        player.setSeatNum(i + 1);
        player.setIdentity();
        player.identityShown = true;
        if (player.ai) {
            player.ai.shown = 1;
        }
        if (player.node && player.node.identity) {
            player.node.identity.classList.remove("guessing");
            player.node.identity.style.backgroundColor = TEAM_COLORS[Math.max(0, TEAM_LETTERS.indexOf(entry.team)) % TEAM_COLORS.length];
        }
        player.update();
    }
    return { entries: seats, players: game.players.slice(0) };
}

/* 战斗循环：放在一个名为 phaseLoop 的事件里（与引擎同构），
 * 这样技能里用 _status.event.getParent("phaseLoop") / 向上找 phaseLoop 的写法才不会死循环或报错。 */
async function taotaiPhaseLoopContent(event) {
    let guard = 0;
    let num = 1;
    let current = event.player || game.players[0];
    if (!current) {
        return;
    }
    while (current.getSeatNum() === 0) {
        current.setSeatNum(num);
        current = current.next;
        num++;
    }
    while (true) {
        if (_status.over || guard++ > 20000) {
            break;
        }
        if (!game.players.length || aliveTeams().length <= 1) {
            break;
        }
        if (game.players.includes(event.player)) {
            try {
                lib.onphase.forEach((fn) => fn());
            } catch (e) {
                /* ignore */
            }
            const phase = event.player.phase();
            event.next.remove(phase);
            let isRoundEnd = false;
            try {
                if (lib.onround.every((fn) => fn(phase, event.player))) {
                    isRoundEnd = _status.roundSkipped;
                    if (_status.isRoundFilter) {
                        isRoundEnd = _status.isRoundFilter(phase, event.player);
                    } else if (_status.seatNumSettled) {
                        const seatNum = event.player.getSeatNum();
                        if (seatNum != 0) {
                            if (get.itemtype(_status.lastPhasedPlayer) != "player" || seatNum < _status.lastPhasedPlayer.getSeatNum()) {
                                isRoundEnd = true;
                            }
                        }
                    } else if (event.player == _status.roundStart) {
                        isRoundEnd = true;
                    }
                    if (isRoundEnd && _status.globalHistory && _status.globalHistory.some((item) => item.isRound)) {
                        game.log();
                        await event.trigger("roundEnd");
                    }
                }
            } catch (e) {
                console.error("[朔夜] 淘汰赛 roundEnd 处理异常", e);
            }
            event.next.push(phase);
            await phase;
        }
        await event.trigger("phaseOver");
        const findNext = (current2) => {
            const players = game.players
                .slice(0)
                .concat(game.dead)
                .sort((a, b) => parseInt(a.dataset.position) - parseInt(b.dataset.position));
            if (!players.length) {
                return null;
            }
            if (!current2) {
                return players[0];
            }
            const position = parseInt(current2.dataset.position);
            for (const player2 of players) {
                if (parseInt(player2.dataset.position) > position) {
                    return player2;
                }
            }
            return players[0];
        };
        const nextPlayer = findNext(event.player);
        if (!nextPlayer) {
            break;
        }
        event.player = nextPlayer;
    }
}

function settleMatch(state, entries, runtime, revival) {
    const teams = aliveTeams();
    const winnerTeam = teams.length === 1 ? teams[0] : "";
    // 累计击杀
    for (const name in runtime.kills) {
        const value = Math.floor(Number(runtime.kills[name]) || 0);
        if (value > 0) {
            state.kills[name] = (state.kills[name] || 0) + value;
        }
    }
    state.round++;
    if (!Array.isArray(state.eliminated)) {
        state.eliminated = [];
    }
    let eliminatedNames = [];
    let revivedNames = [];
    const winnerNames = winnerTeam
        ? Array.from(new Set(entries.filter((entry) => entry.team === winnerTeam).map((entry) => entry.name)))
        : [];
    if (winnerTeam) {
        if (revival) {
            // 复活赛：胜方队伍全员复活（移出淘汰名单），其余参赛者仍留在淘汰名单
            const winnerSet = new Set(winnerNames);
            revivedNames = winnerNames.filter((name) => state.eliminated.includes(name));
            state.eliminated = state.eliminated.filter((name) => !winnerSet.has(name));
        } else {
            const deathPos = new Map();
            runtime.deathOrder.forEach((player, index) => {
                if (!deathPos.has(player)) {
                    deathPos.set(player, index);
                }
            });
            const loserEntries = entries.filter((entry) => entry.team !== winnerTeam);
            loserEntries.sort((a, b) => {
                const pa = runtime.playerByEntry.get(a);
                const pb = runtime.playerByEntry.get(b);
                const ia = pa && deathPos.has(pa) ? deathPos.get(pa) : 999;
                const ib = pb && deathPos.has(pb) ? deathPos.get(pb) : 999;
                return ia - ib;
            });
            eliminatedNames = loserEntries.map((entry) => entry.name);
            const eliminatedSet = new Set(state.eliminated);
            for (const name of eliminatedNames) {
                if (!eliminatedSet.has(name)) {
                    eliminatedSet.add(name);
                    state.eliminated.push(name);
                }
            }
        }
    }
    const remaining = remainingNames(state);
    if (!revival && remaining.length < 2) {
        state.finished = true;
        state.champion = remaining.length === 1 ? remaining[0] : "";
    }
    saveState(state);
    return {
        round: state.round,
        revival: !!revival,
        winnerTeam,
        winnerNames,
        revivedNames,
        draw: !winnerTeam,
        eliminatedNames,
        remainingCount: remaining.length,
        finished: !!state.finished,
        champion: state.champion,
    };
}

// clearArena 清理节点和牌堆，但不会清除技能触发器、回合数或上一局的用牌记录。
function resetMatch() {
    lib.syjs?.stop();
    for (const player of new Set([...game.players, ...game.dead])) {
        player.removeSkillTrigger(player.initedSkills.slice());
    }
    game.clearArena();
    game.phaseNumber = 0;
    game.roundNumber = 0;
    game.shuffleNumber = 0;
    for (const key of ["currentPhase", "lastPhasedPlayer", "roundStart", "roundSkipped", "gameStarted", "gameDrawed",
        "characterlist", "discarded", "pileTop", "shuoyeHtPhase", "shuoyeSykxType", "shuoyeSykxRound",
        "shuoyeHzyrFumoCache", "shuoyeHzyrFumo", "shuoye_jingtu_return"]) {
        delete _status[key];
    }
    _status.globalHistory = [{ cardMove: [], custom: [], useCard: [], changeHp: [], everything: [] }];
    _status.cardtag = {};
    _status.dying.length = 0;
    _status.renku.length = 0;
    ui.controls.length = 0;
    ui.historybar?.replaceChildren();
    // 本体会在本人阵亡时隐藏这两个按钮。下一局换了武将，恢复界面原本的可见性。
    ui.auto?.show();
    ui.wuxie?.show();
    ui.control.show();
    for (const key of ["dialog", "confirm", "restart", "revive", "continue_game"]) {
        if (ui[key] && !ui[key].isConnected) delete ui[key];
    }
}

async function runMatch(state, gameEvent, entries, humanIndex, revival) {
    const battle = setupBattle(entries, humanIndex);
    const runtime = {
        kills: {},
        deathOrder: [],
        playerEntries: new Map(),
        playerByEntry: new Map(),
    };
    battle.players.forEach((player, index) => {
        const entry = battle.entries[index];
        runtime.playerEntries.set(player, entry);
        runtime.playerByEntry.set(entry, player);
    });
    currentRuntime = runtime;
    let result = null;
    try {
        installBattleSwitches(ui.window);
        if (!!_status.auto !== battleOptions.defaultAuto && ui.click?.auto) ui.click.auto("forced");
        await gameEvent.trigger("gameStart");
        if (lib.shuoyeDoom?.live) {
            // 本局按【两世之间】重分队伍，积分仍归参赛时的武将，不把隐藏武将写进抽取池。
            battle.entries.forEach((entry, i) => {
                const p = battle.players[i], team = teamLetterOf(p);
                p.setIdentity(TEAM_PREFIX + team);
                p.node.identity.style.backgroundColor = TEAM_COLORS[TEAM_LETTERS.indexOf(team)];
                // 结算用参赛条目本身作键来追溯被淘汰次序，不能在此换成副本。
                entry.team = team;
            });
        }
        await game.gameDraw(game.players[0], () => HANDCARDS, game.players.slice(0));
        const loop = game.createEvent("phaseLoop");
        loop.player = game.players[0];
        loop._isStandardLoop = true;
        loop.setContent(taotaiPhaseLoopContent);
        await loop;
        result = settleMatch(state, battle.entries, runtime, revival);
        result.myWin = !!(result.winnerTeam && game.me && teamLetterOf(game.me) === result.winnerTeam);
        return result;
    } finally {
        currentRuntime = null;
        if (lib.shuoyeDoom?.live) lib.shuoyeDoom.clear();
    }
}

/* ======================= 战果 / 排名面板 ======================= */
async function showMatchResult(state, result, autoClose = false) {
    const title = result.revival ? "淘汰赛 · 复活赛 · 战果" : `淘汰赛 · 第 ${result.round} 局 · 战果`;
    await runDialog(title, (dialog, finish) => {
        if (result.draw) {
            addText(dialog, `<b style="font-size:20px">平局</b>`);
            addText(
                dialog,
                result.revival
                    ? "本局所有参赛者同时阵亡，没有胜者，因此<b>无人复活</b>。"
                    : "本局所有参赛者同时阵亡，没有胜者，因此<b>不淘汰任何人</b>。",
            );
        } else {
            addText(dialog, `<b style="font-size:20px;color:#ffd54f">${result.winnerTeam}队 获胜</b>`);
            addText(dialog, `胜方武将：${result.winnerNames.map((name) => trans(name)).join("、")}`);
            if (result.revival) {
                addText(
                    dialog,
                    `<span class="shuoye-taotai-warn">复活（回到未淘汰名单）：</span><br>` +
                        `${result.revivedNames.length ? result.revivedNames.map((name) => trans(name)).join("、") : "无"}`,
                );
                addText(dialog, `<span class="shuoye-taotai-hint">其余参赛武将仍留在淘汰名单。</span>`);
            } else {
                addText(
                    dialog,
                    `<span class="shuoye-taotai-warn">本局淘汰（${result.eliminatedNames.length} 名，下一局不能再选）：</span><br>` +
                        `${result.eliminatedNames.length ? result.eliminatedNames.map((name) => trans(name)).join("、") : "无"}`,
                );
            }
        }
        addText(dialog, `剩余未淘汰武将：<b>${result.remainingCount}</b> 名`);
        if (!result.revival && result.finished) {
            if (result.champion) {
                addText(dialog, `<b style="font-size:20px;color:#ffd54f">总冠军：${trans(result.champion)}</b>`);
            } else {
                addText(dialog, `<b style="font-size:20px">淘汰赛结束</b>`);
            }
        }
        const row = addRow(dialog, { marginTop: "8px" });
        addButton(row, "结束本场", () => finish(true), { color: "#2e7d32" });
        if (autoClose) setTimeout(() => {
            if (battleOptions.autoNext) finish(true);
        }, 700);
    });
    document.getElementById("shuoye-taotai-options")?.remove();
}

async function showRankingPanel(state, options) {
    const onlyRestart = !!(options && options.onlyRestart);
    const finished = !!state.finished;
    const ranking = rankList(state, !finished);
    const shown = ranking.slice(0, RANK_LIMIT);
    const restCount = Math.max(0, ranking.length - shown.length);
    const action = await runDialog(finished ? "淘汰赛 · 最终排名（最后 64 强）" : "淘汰赛 · 当前排名（进行中）", (dialog, finish) => {
        const { footer: row } = setupPanel(dialog, "ranking");
        if (finished) {
            if (state.champion) {
                addText(dialog, `<b style="font-size:24px;color:#ffd54f">🏆 总冠军：${trans(state.champion)}</b>`);
            } else {
                addText(dialog, `<b style="font-size:22px">淘汰赛已结束（无可用武将）</b>`);
            }
            addText(dialog, `<span class="shuoye-taotai-hint">共进行 ${state.round} 局，按被淘汰顺序排名（越晚淘汰名次越高）｜前 8 强显示击杀数</span>`);
        } else {
            addText(dialog, `<span class="shuoye-taotai-hint">淘汰赛进行中（第 ${state.round + 1} 局未开始）：以下为当前名次预览（未淘汰武将按击杀排在前列）</span>`);
        }
        for (const group of RANK_GROUPS) {
            const items = shown.filter((item) => item.rank >= group.from && item.rank <= group.to);
            if (!items.length) {
                continue;
            }
            addText(dialog, `<div class="shuoye-taotai-rank-title">${group.label}（${items.length} 名）</div>`);
            const list = ui.create.div(".shuoye-taotai-rank-list", dialog.content);
            for (const item of items) {
                const chip = ui.create.div(".shuoye-taotai-rank-item", list);
                chip.innerHTML = `第${item.rank}名　${trans(item.name)}${item.rank <= 8 ? `　击杀 ${item.kills}` : ""}`;
                if (item.rank === 1) {
                    chip.classList.add("shuoye-taotai-champion");
                }
            }
        }
        if (restCount > 0) {
            addText(dialog, `<span class="shuoye-taotai-hint">更早被淘汰的 ${restCount} 名未列出</span>`);
        }
        if (finished) {
            addButton(row, "重新开始淘汰赛", () => finish({ type: "restart" }), { color: "#2e7d32" });
            if (!onlyRestart) {
                addButton(row, "关闭面板", () => finish({ type: "close" }));
            }
        } else {
            addButton(row, "关闭", () => finish({ type: "close" }));
        }
    });
    return action || { type: "close" };
}

/* ======================= 模式主流程 ======================= */
async function modeStart(event) {
    _status.mode = "normal";
    installStyle();
    installDieHook();
    battleOptions = loadOptions();
    let state = loadState();

    // 已结束的淘汰赛：先展示最终排名面板（未开过局的初始存档直接进入选包流程）
    while (true) {
        const remaining = remainingNames(state);
        const missing = state.pool.filter((name) => !lib.character[name]).length;
        const started = !!(
            state.packs.length ||
            state.pool.length ||
            (state.eliminated && state.eliminated.length) ||
            state.round > 0 ||
            state.champion ||
            state.finished
        );
        if (started && !state.finished && remaining.length < MIN_PLAYERS && missing > 0) {
            // 武将池里有武将没加载（对应扩展/分包被关掉）：不能当成淘汰赛结束，也不要动存档
            const action = await runDialog("淘汰赛 · 有武将未加载", (dialog, finish) => {
                addText(dialog, `武将池里有 <b>${missing}</b> 名武将当前没有加载（对应的扩展或分包可能被关闭了）。`);
                addText(
                    dialog,
                    `现在可用的未淘汰武将有 <b>${remaining.length}</b> 名。进度<b>没有被清空</b>：把对应扩展/分包重新启用后再进淘汰赛就能继续。`,
                );
                const row = addRow(dialog);
                addButton(row, "调整分包与武将池", () => finish({ type: "edit" }));
                addButton(row, "重新开始淘汰赛", () => finish({ type: "restart" }), { color: "#c0392b" });
            });
            if (action && action.type === "edit") {
                await editPacksAndPool(state);
                continue;
            }
            if (action && action.type === "restart") {
                if (await confirmRestart()) {
                    state = resetState(state);
                    saveState(state);
                    break;
                }
                continue;
            }
            continue;
        }
        if (started && (state.finished || remaining.length < MIN_PLAYERS)) {
            if (!state.finished) {
                state.finished = true;
                state.champion = remaining.length === 1 ? remaining[0] : "";
                saveState(state);
            }
            const action = await showRankingPanel(state);
            if (action && action.type === "restart") {
                if (await confirmRestart()) {
                    state = resetState(state);
                    saveState(state);
                    break;
                }
                continue;
            }
            // 只查看排行榜、不重开：结束本次进入（排名数据保留，下次进模式仍可看到）
            try {
                ui.control.show();
                if (!ui.restart) {
                    ui.restart = ui.create.control("重新开始", game.reload);
                }
            } catch (e) {
                /* ignore */
            }
            return;
        }
        break;
    }

    // 局前准备 → 开战 → 结算
    while (true) {
        if (!state.packs.length || !state.pool.length) {
            const ok = await editPacksAndPool(state);
            if (!ok) {
                continue;
            }
        }
        const remaining = remainingNames(state);
        if (remaining.length < MIN_PLAYERS) {
            const missing = state.pool.filter((name) => !lib.character[name]).length;
            const action = await runDialog("淘汰赛 · 未淘汰武将不足", (dialog, finish) => {
                addText(dialog, `当前未淘汰武将不足 ${MIN_PLAYERS} 名（${remaining.length} 名），无法开始下一局。`);
                if (missing > 0) {
                    addText(dialog, `<span class="shuoye-taotai-warn">武将池里有 ${missing} 名武将当前没有加载（对应扩展或分包可能被关闭了）。</span>`);
                    addText(dialog, "重新启用对应扩展/分包后再进淘汰赛，进度仍会保留；也可以在这里补选武将池。");
                } else {
                    addText(dialog, "可以补选武将池，或重新开始淘汰赛。");
                }
                const row = addRow(dialog);
                addButton(row, "调整分包与武将池", () => finish({ type: "edit" }));
                addButton(row, "重新开始淘汰赛", () => finish({ type: "restart" }), { color: "#c0392b" });
            });
            if (action && action.type === "edit") {
                await editPacksAndPool(state);
            } else if (action && action.type === "restart") {
                if (await confirmRestart()) {
                    state = resetState(state);
                    saveState(state);
                }
            }
            continue;
        }
        const action = await showPrepareDialog(state);
        if (!action) {
            continue;
        }
        if (action.type === "edit") {
            await editPacksAndPool(state);
            continue;
        }
        if (action.type === "restart") {
            if (await confirmRestart()) {
                state = resetState(state);
                saveState(state);
            }
            continue;
        }
        if (action.type === "start") {
            const count = await choosePlayerCount(remaining.length);
            if (!count) {
                continue;
            }
            const drawn = drawRandom(remaining, count);
            let pick = await chooseMatchEntries(state, drawn);
            if (!pick) {
                continue;
            }
            let result;
            while (true) {
                result = await runMatch(state, event, pick.entries, pick.humanIndex);
                await showMatchResult(state, result, battleOptions.autoNext && !result.finished);
                if (!battleOptions.autoNext || result.finished || _status.over) break;
                pick = nextMatchPick(pick, remainingNames(state));
                if (!pick) break;
                resetMatch();
            }
            if (result.finished) {
                const panelAction = await showRankingPanel(state);
                if (panelAction && panelAction.type === "restart") {
                    if (await confirmRestart()) {
                        state = resetState(state);
                        saveState(state);
                    }
                }
            }
            game.over(result.draw ? void 0 : !!result.myWin);
            return;
        }
        if (action.type === "revival") {
            // 复活赛：武将池只用已淘汰武将
            const candidates = eliminatedList(state);
            if (candidates.length < MIN_PLAYERS) {
                await showMessage("淘汰赛 · 复活赛", `已淘汰武将不足 ${MIN_PLAYERS} 名，无法进行复活赛。`);
                continue;
            }
            const count = await choosePlayerCount(candidates.length, true);
            if (!count) {
                continue;
            }
            const drawn = drawRandom(candidates, count);
            const pick = await chooseMatchEntries(state, drawn, true);
            if (!pick) {
                continue;
            }
            const result = await runMatch(state, event, pick.entries, pick.humanIndex, true);
            await showMatchResult(state, result);
            game.over(result.draw ? void 0 : !!result.myWin);
            return;
        }
    }
}

/* ======================= 态度：同队友好 / 异队敌对 ======================= */
function rawAttitude(from, to) {
    if (!from || !to) {
        return 0;
    }
    if (from === to) {
        return 6;
    }
    const a = teamLetterOf(from);
    const b = teamLetterOf(to);
    if (a && b && a === b) {
        return 8;
    }
    return -8;
}

/* ======================= 模式对象 & 注册 ======================= */
export const shuoyeTaotaiMode = {
    name: MODE_ID,
    game: { shuoyeTaotaiDeath: recordDeath },
    init() {},
    get: {
        rawAttitude,
    },
    async start(event) {
        try {
            await modeStart(event);
        } catch (e) {
            console.error("[朔夜] 淘汰赛模式运行出错", e);
            await showMessage("淘汰赛 · 出错", String(e && e.message ? e.message : e)).catch(() => {});
            try {
                game.over(false);
            } catch (err) {
                /* ignore */
            }
        }
    },
};

/* 样式二（宽卡片）启动页：竖版海报按 240×340 的卡片做取景，把脸部对准卡片 */
function installSplashStyle() {
    try {
        const id = "shuoye-taotai-splash-style";
        if (typeof document === "undefined" || !document.head || document.getElementById(id)) {
            return;
        }
        const style = document.createElement("style");
        style.id = id;
        style.innerHTML =
            `#splash[data-splash_style="style2"] > div[link="${MODE_ID}"] > .avatar{` +
            `background-size:cover!important;background-position:50% 62%!important;}`;
        document.head.appendChild(style);
    } catch (e) {
        /* ignore */
    }
}

export function registerShuoyeTaotaiMode() {
    try {
        const name = MODE_ID;
        if (!lib.mode) {
            return;
        }
        installSplashStyle();
        const splashPath = "ext:朔夜/image/shuoye_taotai_splash.jpg";
        if (!lib.mode[name]) {
            game.addMode(name, shuoyeTaotaiMode, {
                translate: "淘汰赛",
                config: {},
                extension: "朔夜",
            });
            // 模式选择界面的背景图：淘汰赛专用图（已裁掉水印与字幕）
            if (lib.mode[name]) {
                lib.mode[name].splash = splashPath;
            }
        } else {
            if (!lib.mode[name].splash) {
                lib.mode[name].splash = splashPath;
            }
            // content 阶段 setMode_* 已被引擎清空，这里补上（切换模式 / 重开时用）
            if (Array.isArray(lib.config.all?.mode) && !lib.config.all.mode.includes(name)) {
                lib.config.all.mode.push(name);
            }
            if (!lib.mode[name].config) {
                lib.mode[name].config = {};
            }
            if (!lib.translate[name]) {
                lib.translate[name] = "淘汰赛";
            }
            if (!lib.init["setMode_" + name]) {
                lib.init["setMode_" + name] = async () => {
                    await game.import("mode", () => {
                        shuoyeTaotaiMode.name = name;
                        return shuoyeTaotaiMode;
                    });
                };
            }
        }
    } catch (e) {
        console.error("[朔夜] 淘汰赛模式注册失败", e);
    }
}
