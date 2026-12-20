import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【混元天尊】赛尔号 · 称号「时空怪盗」 · 评级 SS
// 归属：朔夜扩展（角色 / 技能 / 翻译 / 换肤 / 特效都在本文件，接入见 character/index.js）
//
// 约定：
//   1. 结算全部走 lib.shuoyeHytz；视觉与动画全部走 lib.shuoyeHytzFx；
//   2. game.broadcastAll 的回调里只允许引用全局量（lib / game / get）与可序列化参数，
//      绝不引用本模块的闭包变量（客机跑不到这些闭包）；
//   3. 任何 DOM / 动画 / 音频失败都静默降级，绝不打断结算；
//   4. 联机：客机不执行 content，所有会改状态的展示都必须经 game.broadcastAll / markSkill 下发。
// ============================================================================

// ============================================================================
// 一、结算辅助（lib.shuoyeHytz）
// ============================================================================
lib.shuoyeHytz = {
    XIN_HP: 4,
    XIN_IMG_EXT: "ext:朔夜/image/shuoye_hunyuantianzun_xin.png",
    XIN_IMG_PATH: "extension/朔夜/image/shuoye_hunyuantianzun_xin.png",
    SKIN_LOST: "shuoye_hunyuantianzun_lostxin",

    // ---------------- 辛的状态 ----------------
    xinState(player) {
        if (!player || !player.storage) return null;
        const s = player.storage.shuoye_xin;
        return s && typeof s === "object" ? s : null;
    },
    xinHp(player) {
        const s = lib.shuoyeHytz.xinState(player);
        return s ? Math.max(0, Number(s.hp) || 0) : 0;
    },
    xinMax(player) {
        const s = lib.shuoyeHytz.xinState(player);
        return s ? Math.max(0, Number(s.max) || 0) : 0;
    },
    isXinDead(player) {
        const s = lib.shuoyeHytz.xinState(player);
        return !!(s && s.dead);
    },
    // 辛还活着（持有辛且体力大于 0）
    hasXin(player) {
        if (!player) return false;
        // 副将辛不依赖 hasSkill：即使本体技能被“失效”（封印/白板/禁用）也不应影响辛
        return lib.shuoyeHytz.xinHp(player) > 0 && !lib.shuoyeHytz.isXinDead(player);
    },
    // 写辛的状态：主机调用；同时广播给客机（客机不跑 content，storage 要显式下发）
    setXin(player, hp, max, dead) {
        if (!player) return;
        if (!player.storage) player.storage = {};
        max = Math.max(0, Number(max) || 0);
        hp = Math.max(0, Math.min(Number(hp) || 0, max));
        const state = { hp: hp, max: max, dead: !!dead };
        player.storage.shuoye_xin = state;
        try {
            if (typeof player.syncStorage === "function") player.syncStorage("shuoye_xin");
        } catch (e) {}
        game.broadcastAll(
            function (pid, data) {
                let p = null;
                try {
                    p = (lib.playerOL && lib.playerOL[pid]) || null;
                } catch (e) {}
                if (!p) {
                    const all = (game.players || []).concat(game.dead || []);
                    for (let i = 0; i < all.length; i++) {
                        if (all[i] && all[i].playerid == pid) {
                            p = all[i];
                            break;
                        }
                    }
                }
                if (!p) return;
                if (!p.storage) p.storage = {};
                p.storage.shuoye_xin = data;
                try {
                    // 客机也要包 $update：体力条每次重绘都会清掉我们画的红点
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.ensureXinDotsWrap) lib.shuoyeHytzFx.ensureXinDotsWrap(p);
                } catch (e) {}
                try {
                    if (p.updateMarks) p.updateMarks("shuoye_xin");
                } catch (e) {}
            },
            player.playerid,
            state
        );
        try {
            player.markSkill("shuoye_xin");
        } catch (e) {}
        try {
            lib.shuoyeHytzFx.refreshXinDots(player);
        } catch (e) {}
    },

    // ---------------- 获得 / 失去辛 ----------------
    async gainXin(player) {
        if (!player || !player.isIn()) return;
        try {
            if (player.hasSkill("shuoye_xin")) return;
            player.addSkill("shuoye_xin");
        } catch (e) {
            return;
        }
        lib.shuoyeHytz.setXin(player, 4, 4, false);
        game.log(player, "获得了副将", "#y辛");
        try {
            lib.shuoyeHytzFx.summonCard(player);
        } catch (e) {}
    },
    // 辛替天尊承担体流 / 非卡牌伤害（不溢出：辛吃下整段，余下不再落回天尊）
    async absorb(player, trigger) {
        if (!trigger || !player) return;
        const hp = lib.shuoyeHytz.xinHp(player);
        if (hp <= 0) return;
        const num = Math.max(0, Number(trigger.num) || 0);
        if (num <= 0) return;
        const take = Math.min(num, hp);
        trigger.num = 0;
        if (trigger.name == "damage") trigger.shuoye_hytz_xin_absorb = take;
        game.log(player, "的副将", "#y辛", "承受了", "#y" + get.cnNumber(take), trigger.name == "damage" ? "点伤害" : "点体力流失");
        // 这里先不写 dead（否则 loseXin 的防重入判断会直接返回），由 loseXin 自己去置 dead
        lib.shuoyeHytz.setXin(player, hp - take, lib.shuoyeHytz.xinMax(player) || 4, false);
        if (hp - take <= 0) await lib.shuoyeHytz.loseXin(player);
    },
    // 辛陨落：换皮 + 六翼（常驻） + 荒神判定
    async loseXin(player) {
        if (!player) return;
        try {
            if (!player.hasSkill("shuoye_xin")) return;
            if (lib.shuoyeHytz.isXinDead(player)) return;
        } catch (e) {
            return;
        }
        lib.shuoyeHytz.setXin(player, 0, lib.shuoyeHytz.xinMax(player) || 4, true);
        game.log(player, "的副将", "#y辛", "陨落了");
        game.log(player, "获得了新效果：每回合使用牌可发动一次", "#g堕世");
        try {
            lib.shuoyeHytzFx.awaken(player);
        } catch (e) {}
        await lib.shuoyeHytz.huangshenJudge(player);
    },

    // ---------------- 荒神：判定 + 调离 ----------------
    async huangshenJudge(player) {
        try {
            if (!player || !player.isIn() || player.isDead()) return;
            if (!player.hasSkill("shuoye_hytz_huangshen")) return;
            const result = await player
                .judge(
                    function (card) {
                        return get.color(card) == "black" ? 1 : -1;
                    },
                    // 标明技能：判定提示/日志显示为“荒神判定”（否则会沿用触发它的子技能名）
                    "shuoye_hytz_huangshen"
                )
                .forResult();
            if (!result) return;
            const color = result.color || (result.card ? get.color(result.card) : null);
            if (color != "black") return;
            if (!player.isIn() || player.isDead()) return;
            if (!player.hasSkill("shuoye_hytz_huangshen")) return;
            if (!game.hasPlayer(function (current) {
                return current.isIn() && !current.hasSkill("shuoye_hytz_diaoli");
            })) {
                return;
            }
            const choose = await player
                .chooseTarget(1, function (card, player2, target) {
                    return target.isIn() && !target.hasSkill("shuoye_hytz_diaoli");
                })
                .set("prompt", "荒神：是否令一名角色调离？")
                .set("prompt2", "令其调离X回合（X为场上人数）：期间移出游戏，不能成为目标、其回合被跳过、技能不发动；回合数到后回到游戏。")
                .set("ai", function (target) {
                    try {
                        const me = get.player();
                        if (!target || !target.isIn()) return 0;
                        const att = get.attitude(me, target);
                        if (target == me) return att < 0 ? 0.2 : 0;
                        // 调离相当于让对方白白少一个回合：态度越差越值得
                        if (att < 0) return Math.min(8, -att) + 1;
                        return -Math.max(0.5, att);
                    } catch (e) {
                        return 0;
                    }
                })
                .forResult();
            if (!choose || !choose.bool || !choose.targets || !choose.targets.length) return;
            const target = choose.targets[0];
            try {
                player.logSkill("shuoye_hytz_huangshen", target);
            } catch (e) {}
            await lib.shuoyeHytz.diaoli(target);
        } catch (e) {}
    },
    // 调离 X 回合（X = 场上人数）：期间移出游戏，回合数到 0 后回场
    diaoliTurns() {
        let n = 0;
        try {
            n = (game.players || []).length;
        } catch (e) {}
        return Math.max(1, n || 1);
    },
    diaoliTargets() {
        const list = [];
        try {
            const all = (game.players || []).concat(game.dead || []);
            for (let i = 0; i < all.length; i++) {
                const t = all[i];
                if (t && t.hasSkill && t.hasSkill("shuoye_hytz_diaoli")) list.push(t);
            }
        } catch (e) {}
        return list;
    },
    async diaoli(target) {
        if (!target || !target.isIn()) return;
        const turns = lib.shuoyeHytz.diaoliTurns();
        try {
            if (!target.storage) target.storage = {};
            target.storage.shuoye_hytz_diaoli_left = turns;
            if (typeof target.syncStorage == "function") target.syncStorage("shuoye_hytz_diaoli_left");
        } catch (e) {}
        game.log(target, "被", "#y调离", "，将调离", "#y" + get.cnNumber(turns) + "回合");
        try {
            if (!target.hasSkill("shuoye_hytz_diaoli")) {
                if (!target.storage) target.storage = {};
                // 先记下“待移出游戏”：开局发初始手牌前不能立刻 out()，
                // 否则初始发牌(gameDraw)会出问题（所有人拿不到初始手牌），
                // 留到发牌结束(gameDrawEnd)后由 shuoye_hytz_diaoli 的触发补做
                target.storage.shuoye_hytz_diaoli_pending = true;
            }
        } catch (e) {}
        try {
            target.addSkill("shuoye_hytz_diaoli");
            target.markSkill("shuoye_hytz_diaoli");
        } catch (e) {}
        lib.shuoyeHytz.doDiaoliOut(target);
    },
    // 真正把被调离者移出游戏（开局发牌前会延迟到 gameDrawEnd 再执行）
    doDiaoliOut(target) {
        try {
            if (!target || target.isDead() || target.isOut()) return;
            if (!target.storage || !target.storage.shuoye_hytz_diaoli_pending) return;
            if (!target.hasSkill("shuoye_hytz_diaoli")) return;
            // 初始手牌还没发完（_status.gameDrawed 未置位）：先不移出，等 gameDrawEnd / phaseBefore 触发重试
            if (typeof _status !== "undefined" && _status && !_status.gameDrawed) return;
            delete target.storage.shuoye_hytz_diaoli_pending;
            // 与引擎「休整」同样的移出方式：只加 out 类并广播给客机，不调 player.out()
            // （player.out() 会顺带 countPlayer()/game.over() 等，联机开局容易出问题）
            try {
                if (target.classList && !target.classList.contains("out")) {
                    target.classList.add("out");
                    game.log(target, "移出了游戏");
                }
            } catch (e) {}
            game.broadcastAll(function (p) {
                try {
                    if (p && p.classList) p.classList.add("out");
                } catch (e) {}
            }, target);
        } catch (e) {}
    },
    // 调离倒计时归零：回到游戏并清掉标记技能
    async endDiaoli(target) {
        if (!target) return;
        try {
            if (target.storage) {
                target.storage.shuoye_hytz_diaoli_left = 0;
                delete target.storage.shuoye_hytz_diaoli_pending;
            }
            if (typeof target.syncStorage == "function") target.syncStorage("shuoye_hytz_diaoli_left");
        } catch (e) {}
        try {
            if (target.classList && target.classList.contains("out")) {
                target.classList.remove("out");
                game.log(target, "移回了游戏");
            }
        } catch (e) {}
        try {
            // 联机：把“移回游戏”广播给客机（onremove 里也会去一次 out 类）
            game.broadcastAll(function (p) {
                try {
                    if (p && p.classList) p.classList.remove("out");
                } catch (e) {}
            }, target);
        } catch (e) {}
        try {
            target.removeSkill("shuoye_hytz_diaoli");
        } catch (e) {}
    },
    // 每个角色回合开始时，给被调离者倒计时 -1
    async tickDiaoli() {
        const list = lib.shuoyeHytz.diaoliTargets();
        for (let i = 0; i < list.length; i++) {
            const t = list[i];
            let left = Number(t.storage && t.storage.shuoye_hytz_diaoli_left) || 0;
            if (!(left > 0)) {
                await lib.shuoyeHytz.endDiaoli(t);
                continue;
            }
            left--;
            try {
                if (!t.storage) t.storage = {};
                t.storage.shuoye_hytz_diaoli_left = left;
                if (typeof t.syncStorage == "function") t.syncStorage("shuoye_hytz_diaoli_left");
            } catch (e) {}
            // 减到 0 的这一回合仍保持调离，不立刻放回；
            // 等下一个角色回合开始时的归零分支再回场（补上被调离者自己的那一回合）
        }
    },

    // ---------------- 堕世：本轮累计失去牌 ----------------
    lostThisRound(target) {
        let num = 0;
        try {
            const list = target.getRoundHistory("lose");
            if (Array.isArray(list)) {
                for (let i = 0; i < list.length; i++) {
                    const evt = list[i];
                    if (!evt) continue;
                    // cards 含手牌/装备/判定区/扩展区真正失去的牌；cards2 仅覆盖进弃牌堆的手牌+装备，作为兜底
                    if (Array.isArray(evt.cards) && evt.cards.length) num += evt.cards.length;
                    else if (Array.isArray(evt.cards2)) num += evt.cards2.length;
                }
            }
        } catch (e) {}
        return num;
    },
    duoshiUsed(target) {
        try {
            return !!(target.storage && target.storage.shuoye_hytz_duoshi_round === game.roundNumber);
        } catch (e) {
            return false;
        }
    },
    markDuoshiUsed(target) {
        try {
            if (!target.storage) target.storage = {};
            target.storage.shuoye_hytz_duoshi_round = game.roundNumber;
        } catch (e) {}
    },
};

// ============================================================================
// 二、特效模块（lib.shuoyeHytzFx）
// ============================================================================
lib.shuoyeHytzFx = {
    NS: "http://www.w3.org/2000/svg",

    findPlayer(pid) {
        let p = null;
        try {
            p = (lib.playerOL && lib.playerOL[pid]) || null;
        } catch (e) {}
        if (p && p.node) return p;
        const list = (game.players || []).concat(game.dead || []);
        for (let i = 0; i < list.length; i++) {
            if (list[i] && list[i].playerid == pid) return list[i];
        }
        return p || null;
    },
    animOff() {
        return !!(lib.config && lib.config.animation === false);
    },
    lowPerf() {
        return !!(lib.config && lib.config.low_performance);
    },
    spawn(parent, css, cls) {
        const el = document.createElement("div");
        if (cls) el.className = cls;
        if (css) el.style.cssText = css;
        // 全局 div{transition:all .5s} 会把关键帧/内联变化缓动掉，特效元素一律关掉过渡
        try {
            el.style.transition = "none";
        } catch (e) {}
        if (parent) parent.appendChild(el);
        return el;
    },
    // 屏幕舞台（按 body 的 layout 坐标：手机端 body 有 transform 缩放）
    stage(z) {
        const body = document.body;
        const br = body.getBoundingClientRect();
        const w = body.offsetWidth || document.documentElement.clientWidth || window.innerWidth;
        const h = body.offsetHeight || document.documentElement.clientHeight || window.innerHeight;
        let scale = w > 0 && br.width > 0 ? br.width / w : 1;
        if (!(scale > 0.01)) scale = 1;
        const box = lib.shuoyeHytzFx.spawn(
            body,
            "position:absolute;left:0;top:0;width:" + w + "px;height:" + h + "px;overflow:visible;pointer-events:none;transition:none;z-index:" + (z || 2147482000) + ";"
        );
        box._hytzStage = { left: br.left, top: br.top, scale: scale };
        return box;
    },
    centerOf(stageEl, rect) {
        const info = (stageEl && stageEl._hytzStage) || { left: 0, top: 0, scale: 1 };
        return {
            x: (rect.left + rect.width / 2 - info.left) / info.scale,
            y: (rect.top + rect.height / 2 - info.top) / info.scale,
        };
    },

    // ---------------- 弧形刀光（渐变刃面 + 刃线 + 残影） ----------------
    blade(o) {
        const doc = document;
        const NS = lib.shuoyeHytzFx.NS;
        o = o || {};
        const len = Math.max(48, Number(o.len) || 120);
        const thick = Math.max(4, o.thick != null ? o.thick : len * 0.13);
        const bow = Math.abs(o.curve != null ? o.curve : len * 0.17);
        const flip = (o.curve || 0) < 0 ? -1 : 1;
        const half = len / 2;
        const oY = bow + thick;
        const iY = bow - thick;
        const pad = thick * 2.2 + 20;
        const vbW = len + pad * 2;
        const vbH = oY * 2 + pad * 2;
        const glow = o.glow || "#7a0f12";
        const color = o.color || "#c81e1e";
        const edge = o.edge || "#ff8a66";
        const svg = doc.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", -vbW / 2 + " " + -vbH / 2 + " " + vbW + " " + vbH);
        svg.setAttribute("width", String(vbW));
        svg.setAttribute("height", String(vbH));
        svg.style.cssText =
            "position:absolute;left:0;top:0;width:" + vbW + "px;height:" + vbH + "px;overflow:visible;opacity:0;pointer-events:none;transition:none;transform-origin:50% 50%;";
        const uid = "hytzb" + Math.random().toString(36).slice(2, 9);
        const defs = doc.createElementNS(NS, "defs");
        svg.appendChild(defs);
        const filter = doc.createElementNS(NS, "filter");
        filter.setAttribute("id", uid + "f");
        filter.setAttribute("x", "-40%");
        filter.setAttribute("y", "-90%");
        filter.setAttribute("width", "180%");
        filter.setAttribute("height", "280%");
        const blur = doc.createElementNS(NS, "feGaussianBlur");
        blur.setAttribute("stdDeviation", String(Math.max(2, thick * 0.55)));
        filter.appendChild(blur);
        defs.appendChild(filter);
        const grad = doc.createElementNS(NS, "linearGradient");
        grad.setAttribute("id", uid + "g");
        grad.setAttribute("gradientUnits", "userSpaceOnUse");
        grad.setAttribute("x1", "0");
        grad.setAttribute("y1", String(-iY));
        grad.setAttribute("x2", "0");
        grad.setAttribute("y2", String(-oY));
        [
            ["0", glow, 0],
            ["0.22", glow, 0.5],
            ["0.58", color, 0.96],
            ["0.86", edge, 1],
            ["1", "#ffffff", 1],
        ].forEach(function (s) {
            const st = doc.createElementNS(NS, "stop");
            st.setAttribute("offset", s[0]);
            st.setAttribute("stop-color", s[1]);
            st.setAttribute("stop-opacity", String(s[2]));
            grad.appendChild(st);
        });
        defs.appendChild(grad);
        const P = function (d, attrs) {
            const p = doc.createElementNS(NS, "path");
            p.setAttribute("d", d);
            for (const k in attrs) p.setAttribute(k, attrs[k]);
            svg.appendChild(p);
            return p;
        };
        const cres = function (t, c, xs, ys) {
            const a = c + t;
            const b = c - t;
            return (
                "M " + (-half + xs) + " " + ys + " Q " + xs + " " + (ys - a * 2) + " " + (half + xs) + " " + ys + " Q " + xs + " " + (ys - b * 2) + " " + (-half + xs) + " " + ys + " Z"
            );
        };
        const trailN = o.trail != null ? o.trail : 3;
        for (let i = trailN; i >= 1; i--) {
            P(cres(thick * (1 - i * 0.1), bow * (1 + i * 0.05), -i * len * 0.055, i * thick * 0.32), { fill: glow, opacity: String(0.42 / (i + 0.6)) });
        }
        P(cres(thick * 1.08, bow, 0, 0), { fill: glow, opacity: "0.72", filter: "url(#" + uid + "f)" });
        P(cres(thick * 0.9, bow, 0, 0), { fill: "url(#" + uid + "g)", opacity: "0.97" });
        P("M " + -half + " 0 Q 0 " + -(bow + thick) * 2 + " " + half + " 0", {
            fill: "none",
            stroke: "#ffffff",
            "stroke-width": String(Math.max(1, thick * 0.14)),
            "stroke-linecap": "round",
            opacity: "0.95",
        });
        svg._hytzFlip = flip;
        return svg;
    },

    // ========== 时空怪盗皮肤实录还原用件 ==========
    // 六翼：单侧一片翼（黑→红渐变羽片扇 + 翼根红环 + 红色速度线）
    // 坐标：原点=翼根，朝 +x 展开；transform-origin 设为翼根，旋转即翼根摆动
    featherWing(o) {
        const doc = document;
        const NS = lib.shuoyeHytzFx.NS;
        o = o || {};
        const L = Math.max(48, Number(o.len) || 120);
        const uid = "hytzw" + Math.random().toString(36).slice(2, 9);
        const vx = -0.14 * L, vy = -0.44 * L, vw = 1.38 * L, vh = 0.88 * L;
        const svg = doc.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", vx + " " + vy + " " + vw + " " + vh);
        svg.setAttribute("width", String(vw));
        svg.setAttribute("height", String(vh));
        svg._hytzWing = { vx: vx, vy: vy, vw: vw, vh: vh, L: L };
        svg.style.cssText =
            "position:absolute;left:0;top:0;overflow:visible;opacity:0;pointer-events:none;transition:none;will-change:transform;transform-origin:" +
            (((0 - vx) / vw) * 100).toFixed(2) + "% " + (((0 - vy) / vh) * 100).toFixed(2) + "%;";
        const defs = doc.createElementNS(NS, "defs");
        svg.appendChild(defs);
        const grad = doc.createElementNS(NS, "linearGradient");
        grad.setAttribute("id", uid + "g");
        grad.setAttribute("gradientUnits", "userSpaceOnUse");
        grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0"); grad.setAttribute("x2", String(L)); grad.setAttribute("y2", "0");
        [["0", "#020001"], ["0.5", "#0d0205"], ["0.78", "#2e0409"], ["0.9", "#7d0b15"], ["0.97", "#e02535"], ["1", "#ff98a2"]].forEach(function (s) {
            const st = doc.createElementNS(NS, "stop");
            st.setAttribute("offset", s[0]); st.setAttribute("stop-color", s[1]);
            grad.appendChild(st);
        });
        defs.appendChild(grad);
        const lg = doc.createElementNS(NS, "linearGradient");
        lg.setAttribute("id", uid + "s");
        lg.setAttribute("gradientUnits", "userSpaceOnUse");
        lg.setAttribute("x1", "0"); lg.setAttribute("y1", "0"); lg.setAttribute("x2", String(L * 1.3)); lg.setAttribute("y2", "0");
        [["0", "#ff202f", 0], ["0.25", "#ff2c3c", 0.55], ["0.7", "#ff5a66", 0.95], ["1", "#ffb4bc", 0.2]].forEach(function (s) {
            const st = doc.createElementNS(NS, "stop");
            st.setAttribute("offset", s[0]); st.setAttribute("stop-color", s[1]); st.setAttribute("stop-opacity", String(s[2]));
            lg.appendChild(st);
        });
        defs.appendChild(lg);
        const add = function (tag, attrs) {
            const el = doc.createElementNS(NS, tag);
            for (const k in attrs) el.setAttribute(k, attrs[k]);
            svg.appendChild(el);
            return el;
        };
        // 黑色底甲（翼根）
        add("path", {
            d: "M " + -0.03 * L + " " + -0.2 * L + " L " + 0.16 * L + " " + -0.17 * L + " L " + 0.27 * L + " " + -0.02 * L + " L " + 0.16 * L + " " + 0.18 * L + " L " + -0.03 * L + " " + 0.16 * L + " Z",
            fill: "#0b0406", stroke: "rgba(255,70,84,.35)", "stroke-width": String(L * 0.006),
        });
        // 黑→红羽片与脉线：先把旋转点算好，整片翼各合成一个 <path>（节点少、无滤镜，避免卡顿）
        const rotP = function (x, y, a) {
            const c = Math.cos(a), s = Math.sin(a);
            return (x * c - y * s).toFixed(1) + " " + (x * s + y * c).toFixed(1);
        };
        const featherN = 3;
        let featherD = "";
        let veinD = "";
        for (let k = 0; k < featherN; k++) {
            const t = k - (featherN - 1) / 2;
            const ang = (t * (o.spread != null ? o.spread : 6.5) * Math.PI) / 180;
            const len = L * (1 - Math.abs(t) * 0.095);
            const w = len * (0.11 - Math.abs(t) * 0.012);
            featherD +=
                "M " + rotP(0, -w * 0.5, ang) +
                " C " + rotP(len * 0.34, -w * 1.08, ang) + " " + rotP(len * 0.72, -w * 0.9, ang) + " " + rotP(len * 0.98, -w * 0.12, ang) +
                " L " + rotP(len, 0, ang) +
                " C " + rotP(len * 0.66, w * 0.55, ang) + " " + rotP(len * 0.26, w * 0.46, ang) + " " + rotP(0, w * 0.3, ang) + " Z ";
            veinD +=
                "M " + rotP(len * 0.14, -w * 0.1, ang) + " L " + rotP(len * 0.92, -w * 0.12, ang) +
                " M " + rotP(len * 0.3, w * 0.14, ang) + " L " + rotP(len * 0.8, w * 0.11, ang) + " ";
        }
        add("path", { d: featherD, fill: "url(#" + uid + "g)", stroke: "rgba(255,80,90,.22)", "stroke-width": String(Math.max(0.6, L * 0.005)) });
        add("path", { d: veinD, fill: "none", stroke: "url(#" + uid + "s)", "stroke-width": String(Math.max(1, L * 0.02)), opacity: "0.72" });
        // 红色速度线（放射状，合成一条 path）
        const streakN = o.streaks != null ? o.streaks : 6;
        let streakD = "";
        for (let i = 0; i < streakN; i++) {
            const a = ((i / Math.max(1, streakN - 1)) * 2 - 1) * 0.2 + (Math.random() - 0.5) * 0.04;
            const r0 = L * (0.5 + Math.random() * 0.16);
            const r1 = L * (0.98 + Math.random() * 0.3);
            streakD += "M " + (Math.cos(a) * r0).toFixed(1) + " " + (Math.sin(a) * r0).toFixed(1) + " L " + (Math.cos(a) * r1).toFixed(1) + " " + (Math.sin(a) * r1).toFixed(1) + " ";
        }
        add("path", { d: streakD, fill: "none", stroke: "url(#" + uid + "s)", "stroke-width": String(Math.max(0.8, L * 0.009)), "stroke-linecap": "round" });
        // 翼根圆环（黑盘 + 红环 + 红心）
        const rcx = 0.3 * L, rcy = 0, rr = 0.145 * L;
        add("circle", { cx: rcx, cy: rcy, r: rr, fill: "#150609", stroke: "rgba(255,70,84,.55)", "stroke-width": String(Math.max(1, rr * 0.12)) });
        add("circle", { cx: rcx, cy: rcy, r: rr * 0.66, fill: "none", stroke: "rgba(255,44,60,.38)", "stroke-width": String(Math.max(2.4, rr * 0.62)) });
        add("circle", { cx: rcx, cy: rcy, r: rr * 0.66, fill: "none", stroke: "#ff2c3c", "stroke-width": String(Math.max(1.4, rr * 0.3)) });
        add("circle", { cx: rcx, cy: rcy, r: rr * 0.66, fill: "none", stroke: "#ff8d98", "stroke-width": String(Math.max(0.7, rr * 0.11)) });
        add("circle", { cx: rcx, cy: rcy, r: rr * 0.42, fill: "rgba(255,60,76,.45)" });
        add("circle", { cx: rcx, cy: rcy, r: rr * 0.22, fill: "#ff4a58" });
        return svg;
    },
    // 不规则星爆（命中/出手的粉白闪光；居中坐标）
    burstStar(o) {
        const doc = document;
        const NS = lib.shuoyeHytzFx.NS;
        const R = Math.max(12, Number(o.size) || 60);
        const n = 12 + Math.floor(Math.random() * 4);
        const half = R * 1.28;
        const uid = "hytzb" + Math.random().toString(36).slice(2, 9);
        const svg = doc.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", -half + " " + -half + " " + half * 2 + " " + half * 2);
        svg.setAttribute("width", String(half * 2));
        svg.setAttribute("height", String(half * 2));
        svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;opacity:0;pointer-events:none;transition:none;";
        const defs = doc.createElementNS(NS, "defs");
        svg.appendChild(defs);
        const grad = doc.createElementNS(NS, "radialGradient");
        grad.setAttribute("id", uid + "g");
        [["0%", "#ffffff", 1], ["28%", "#ffe4f0", 0.96], ["55%", "#ff5a86", 0.8], ["100%", "#ff1f4e", 0]].forEach(function (s) {
            const st = doc.createElementNS(NS, "stop");
            st.setAttribute("offset", s[0]); st.setAttribute("stop-color", s[1]); st.setAttribute("stop-opacity", String(s[2]));
            grad.appendChild(st);
        });
        defs.appendChild(grad);
        const pts = [];
        for (let i = 0; i < n * 2; i++) {
            const ang = (Math.PI * 2 * i) / (n * 2) - Math.PI / 2 + (Math.random() - 0.5) * 0.12;
            const rr = i % 2 === 0 ? R * (0.78 + Math.random() * 0.34) : R * 0.26 * (0.8 + Math.random() * 0.6);
            pts.push((Math.cos(ang) * rr).toFixed(1) + "," + (Math.sin(ang) * rr).toFixed(1));
        }
        const p = doc.createElementNS(NS, "path");
        p.setAttribute("d", "M " + pts.join(" L ") + " Z");
        p.setAttribute("fill", "url(#" + uid + "g)");
        svg.appendChild(p);
        return svg;
    },
    // 黑雷裂纹锯线（居中坐标，从原点向外）
    bolt(o) {
        const doc = document;
        const NS = lib.shuoyeHytzFx.NS;
        const R = Math.max(30, Number(o.len) || 120);
        const ang = ((Number(o.angle) || 0) * Math.PI) / 180;
        const segs = 6;
        const dirx = Math.cos(ang), diry = Math.sin(ang);
        let d = "";
        for (let i = 0; i <= segs; i++) {
            const tt = i / segs;
            const dist = R * tt;
            const wob = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * R * 0.34;
            d += (i === 0 ? "M " : " L ") + (dirx * dist - diry * wob).toFixed(1) + " " + (diry * dist + dirx * wob).toFixed(1);
        }
        const half = R * 1.06;
        const uid = "hytzbolt" + Math.random().toString(36).slice(2, 9);
        const svg = doc.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", -half + " " + -half + " " + half * 2 + " " + half * 2);
        svg.setAttribute("width", String(half * 2));
        svg.setAttribute("height", String(half * 2));
        svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;opacity:0;pointer-events:none;transition:none;";
        const defs = doc.createElementNS(NS, "defs");
        svg.appendChild(defs);
        const f = doc.createElementNS(NS, "filter");
        f.setAttribute("id", uid + "f");
        f.setAttribute("x", "-30%"); f.setAttribute("y", "-30%"); f.setAttribute("width", "160%"); f.setAttribute("height", "160%");
        const b = doc.createElementNS(NS, "feGaussianBlur");
        b.setAttribute("stdDeviation", String(Math.max(1.2, R * 0.05)));
        f.appendChild(b);
        defs.appendChild(f);
        const add = function (attrs) {
            const p = doc.createElementNS(NS, "path");
            p.setAttribute("d", d);
            p.setAttribute("fill", "none");
            p.setAttribute("stroke-linecap", "round");
            p.setAttribute("stroke-linejoin", "round");
            for (const k in attrs) p.setAttribute(k, attrs[k]);
            svg.appendChild(p);
        };
        add({ stroke: "#ff2438", "stroke-width": String(Math.max(3, R * 0.085)), opacity: "0.75", filter: "url(#" + uid + "f)" });
        add({ stroke: "#150306", "stroke-width": String(Math.max(2, R * 0.045)) });
        return svg;
    },
    // 红白能量光矛：viewBox 0 -3W L 6W（root 在 (0,0)，朝 +x）
    lance(o) {
        const doc = document;
        const NS = lib.shuoyeHytzFx.NS;
        const L = Math.max(60, Number(o.len) || 200);
        const W = Math.max(5, o.width != null ? o.width : L * 0.05);
        const uid = "hytzl" + Math.random().toString(36).slice(2, 9);
        const svg = doc.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 " + -3 * W + " " + L + " " + 6 * W);
        svg.setAttribute("width", String(L));
        svg.setAttribute("height", String(6 * W));
        svg._hytzW = W;
        svg.style.cssText = "position:absolute;left:0;top:0;overflow:visible;opacity:0;pointer-events:none;transition:none;";
        const defs = doc.createElementNS(NS, "defs");
        svg.appendChild(defs);
        const f = doc.createElementNS(NS, "filter");
        f.setAttribute("id", uid + "f");
        f.setAttribute("x", "-20%"); f.setAttribute("y", "-120%"); f.setAttribute("width", "140%"); f.setAttribute("height", "340%");
        const fb = doc.createElementNS(NS, "feGaussianBlur");
        fb.setAttribute("stdDeviation", String(Math.max(2, W * 0.85)));
        f.appendChild(fb);
        defs.appendChild(f);
        const mk = function (id, stops) {
            const g = doc.createElementNS(NS, "linearGradient");
            g.setAttribute("id", id);
            g.setAttribute("gradientUnits", "userSpaceOnUse");
            g.setAttribute("x1", "0"); g.setAttribute("y1", "0"); g.setAttribute("x2", String(L)); g.setAttribute("y2", "0");
            stops.forEach(function (s) {
                const st = doc.createElementNS(NS, "stop");
                st.setAttribute("offset", s[0]); st.setAttribute("stop-color", s[1]); st.setAttribute("stop-opacity", String(s[2]));
                g.appendChild(st);
            });
            defs.appendChild(g);
        };
        mk(uid + "g", [["0", "#ff1f31", 0], ["0.14", "#ff1c2e", 0.7], ["0.4", "#ff2436", 0.97], ["0.72", "#ff4756", 1], ["0.9", "#ff9aa4", 1], ["0.97", "#fff2f5", 1], ["1", "#ffffff", 1]]);
        mk(uid + "c", [["0", "#ffffff", 0], ["0.3", "#ffe6ee", 0.6], ["0.75", "#ffffff", 0.96], ["1", "#ffffff", 1]]);
        const body =
            "M 0 0 C " + 0.28 * L + " " + -0.42 * W + ", " + 0.56 * L + " " + -0.95 * W + ", " + 0.82 * L + " " + -W +
            " L " + L + " 0 C " + 0.82 * L + " " + W + ", " + 0.56 * L + " " + 0.95 * W + ", " + 0.28 * L + " " + 0.42 * W + " Z";
        const add = function (d, attrs) {
            const p = doc.createElementNS(NS, "path");
            p.setAttribute("d", d);
            for (const k in attrs) p.setAttribute(k, attrs[k]);
            svg.appendChild(p);
        };
        add(body, { fill: "#ff2233", opacity: "0.8", filter: "url(#" + uid + "f)" });
        add(body, { fill: "url(#" + uid + "g)" });
        const w2 = W * 0.38;
        const core =
            "M " + 0.14 * L + " 0 C " + 0.38 * L + " " + -0.42 * w2 + ", " + 0.6 * L + " " + -0.95 * w2 + ", " + 0.84 * L + " " + -w2 +
            " L " + 0.985 * L + " 0 C " + 0.84 * L + " " + w2 + ", " + 0.6 * L + " " + 0.95 * w2 + ", " + 0.38 * L + " " + 0.42 * w2 + " Z";
        add(core, { fill: "url(#" + uid + "c)", opacity: "0.95" });
        return svg;
    },
    // 飞散的红方块（皮肤特效实录的标志物）
    redCubes(parent, cx, cy, count, spread, delay, dur) {
        const f = lib.shuoyeHytzFx;
        const n = count || 10;
        for (let i = 0; i < n; i++) {
            const sz = 4 + Math.random() * 8;
            const dx = (Math.random() - 0.5) * spread * 2;
            const dy = (Math.random() - 0.5) * spread * 1.6;
            const rot = (Math.random() * 2 - 1) * 320;
            const el = f.spawn(
                parent,
                "position:absolute;left:" + (cx + (Math.random() - 0.5) * spread * 0.5) + "px;top:" + (cy + (Math.random() - 0.5) * spread * 0.5) + "px;width:" + sz + "px;height:" + sz + "px;opacity:0;" +
                    "background:linear-gradient(135deg,#ff6a70 0%,#e01626 45%,#8d0a14 100%);" +
                    "border:1px solid rgba(40,0,4,.75);box-shadow:inset 0 0 2px rgba(255,210,210,.65),0 0 6px rgba(255,40,52,.65);"
            );
            try {
                el.animate(
                    [
                        { opacity: 0, transform: "translate(-50%,-50%) rotate(0deg) scale(.4)" },
                        { opacity: 1, offset: 0.16, transform: "translate(-50%,-50%) rotate(" + rot * 0.2 + "deg) scale(1)" },
                        { opacity: 0, transform: "translate(calc(-50% + " + dx + "px),calc(-50% + " + dy + "px)) rotate(" + rot + "deg) scale(.7)" },
                    ],
                    { duration: dur || 620, delay: (delay || 0) + Math.random() * 90, easing: "cubic-bezier(.16,.7,.3,1)", fill: "both" }
                );
            } catch (e) {}
        }
    },
    // 橙红爆云（命中爆炸）
    hitPuff(parent, cx, cy, size, delay, dur) {
        const f = lib.shuoyeHytzFx;
        const el = f.spawn(
            parent,
            "position:absolute;left:" + cx + "px;top:" + cy + "px;width:" + size + "px;height:" + size + "px;opacity:0;pointer-events:none;transform:translate(-50%,-50%);" +
                "background:radial-gradient(circle closest-side at 42% 45%,rgba(255,196,90,.95) 0%,rgba(255,140,42,.88) 30%,rgba(226,84,22,.66) 54%,rgba(120,30,8,.22) 78%,rgba(40,8,0,0) 100%)," +
                "radial-gradient(circle closest-side at 64% 62%,rgba(255,170,60,.85) 0%,rgba(210,96,24,.55) 38%,rgba(90,24,6,0) 82%)," +
                "radial-gradient(circle closest-side at 30% 68%,rgba(255,150,50,.75) 0%,rgba(180,70,16,.45) 36%,rgba(60,16,0,0) 80%);"
        );
        try {
            el.animate(
                [
                    { opacity: 0, transform: "translate(-50%,-50%) scale(.28)" },
                    { opacity: 1, offset: 0.2, transform: "translate(-50%,-50%) scale(.86)" },
                    { opacity: 0.95, offset: 0.52, transform: "translate(-50%,-50%) scale(1.06)" },
                    { opacity: 0, transform: "translate(-50%,-50%) scale(1.34)" },
                ],
                { duration: dur || 620, delay: delay || 0, easing: "cubic-bezier(.16,.7,.3,1)", fill: "both" }
            );
        } catch (e) {}
    },

    // ======================== 辛的额外血条 ========================
    // 4 个红点画在天尊体力条上方，与绿色体力点一一对应、向下盖住约一半。
    // 临时关闭体力条的 CSS 过渡：全局 div{transition:all .5s} 会把临时改 data-condition 的绿点带进过渡动画（闪一下）
    dotNoTransCss() {
        try {
            if (typeof document === "undefined" || !document.head) return;
            if (document.getElementById("shuoye-dot-notrans-css")) return;
            const st = document.createElement("style");
            st.id = "shuoye-dot-notrans-css";
            st.textContent = ".shuoye-dot-notrans, .shuoye-dot-notrans > div { transition: none !important; -webkit-transition: none !important; }";
            document.head.appendChild(st);
        } catch (e) {}
    },
    setDotTrans(hpEl, enabled) {
        try {
            this.dotNoTransCss();
            if (!hpEl || !hpEl.classList) return;
            if (enabled === false) hpEl.classList.add("shuoye-dot-notrans");
            else hpEl.classList.remove("shuoye-dot-notrans");
        } catch (e) {}
    },
    // 取一份「满血绿点」样式快照（调用方负责先关过渡，并在结束后压一次 recalc 再开回过渡）
    snapHealthDot(hpEl, dot) {
        if (!hpEl || !dot) return null;
        try {
            const prevCond = hpEl.getAttribute("data-condition");
            let snap = null;
            try {
                hpEl.setAttribute("data-condition", "high");
                const cs = getComputedStyle(dot);
                snap = {
                    bgImage: cs.backgroundImage,
                    bgColor: cs.backgroundColor,
                    bgSize: cs.backgroundSize,
                    bgRepeat: cs.backgroundRepeat,
                    bgPos: cs.backgroundPosition,
                    width: cs.width,
                    height: cs.height,
                    radius: cs.borderRadius,
                    shadow: cs.boxShadow,
                    border:
                        cs.borderTopStyle && cs.borderTopStyle !== "none"
                            ? cs.borderTopWidth + " " + cs.borderTopStyle + " " + cs.borderTopColor
                            : "none",
                    transform: cs.transform,
                    origin: cs.transformOrigin,
                };
            } catch (e) {}
            if (prevCond === null) hpEl.removeAttribute("data-condition");
            else hpEl.setAttribute("data-condition", prevCond);
            return snap;
        } catch (e) {
            return null;
        }
    },
    applyDotStyle(dot, snap) {
        if (!dot || !snap) return;
        dot.style.backgroundImage = snap.bgImage;
        dot.style.backgroundColor = snap.bgColor;
        dot.style.backgroundSize = snap.bgSize;
        dot.style.backgroundRepeat = snap.bgRepeat;
        dot.style.backgroundPosition = snap.bgPos;
        dot.style.width = snap.width;
        dot.style.height = snap.height;
        dot.style.borderRadius = snap.radius;
        dot.style.boxShadow = snap.shadow;
        dot.style.border = snap.border;
        dot.style.transform = snap.transform;
        dot.style.transformOrigin = snap.origin;
    },
    ensureXinDotsWrap(player) {
        try {
            if (!player || !player.node) return;
            if (!player._shuoyeXinWrap && typeof player.$update == "function") {
                const old = player.$update;
                player._shuoyeXinWrap = true;
                player.$update = function () {
                    let result;
                    try {
                        result = old.apply(this, arguments);
                    } catch (e) {}
                    try {
                        lib.shuoyeHytzFx.refreshXinDots(this);
                    } catch (e) {}
                    try {
                        lib.shuoyeHytzFx.pinHpBar(this);
                    } catch (e) {}
                    return result;
                };
            }
            lib.shuoyeHytzFx.refreshXinDots(player);
            try {
                lib.shuoyeHytzFx.pinHpBar(player);
            } catch (e) {}
        } catch (e) {}
    },
    clearXinDots(player) {
        try {
            if (!player || !player.node || !player.node.hp) return;
            const olds = player.node.hp.querySelectorAll(".shuoye-hytz-xin-dot");
            for (let i = 0; i < olds.length; i++) olds[i].remove();
        } catch (e) {}
    },
    refreshXinDotsNew(player) {
        try {
            if (!player || !player.node || !player.node.hp) return;
            const hpEl = player.node.hp;
            const list = hpEl.querySelectorAll(".shuoye-hytz-xin-dot");
            const clear = function () {
                for (let i = 0; i < list.length; i++) list[i].remove();
            };
            // 只认辛的状态（storage.shuoye_xin），不认 hasSkill：技能失效时副将血条也不应消失
            if (!lib.shuoyeHytz.xinState(player) || lib.shuoyeHytz.isXinDead(player)) {
                clear();
                return;
            }
            const max = lib.shuoyeHytz.xinMax(player);
            const hp = lib.shuoyeHytz.xinHp(player);
            if (!(max > 0) || hp <= 0) {
                clear();
                return;
            }
            // 读：绿点位置（参照尺寸/位置用）
            const greens = [];
            const kids = hpEl.children;
            for (let i = 0; i < kids.length; i++) {
                const el = kids[i];
                if (!el || !el.classList || el.classList.contains("shuoye-hytz-xin-dot")) continue;
                let r = null;
                try {
                    r = el.getBoundingClientRect();
                } catch (e) {}
                if (r && r.width >= 2 && r.height >= 2) greens.push(r);
            }
            const hpRect = hpEl.getBoundingClientRect();
            const dots = [];
            if (list.length == max) {
                for (let i = 0; i < list.length; i++) dots.push(list[i]);
            } else {
                clear();
                for (let i = 0; i < max; i++) {
                    const dot = ui.create.div(".shuoye-hytz-xin-dot");
                    hpEl.appendChild(dot);
                    dots.push(dot);
                }
            }
            // 体力点带全局过渡（div{transition:all .5s}）：先临时关掉过渡，再取“满血绿点”样式快照并写回；
            // 否则临时改 data-condition=high 会把芽衣的绿点带进过渡动画（连续 $update 时会看到血条闪）
            lib.shuoyeHytzFx.setDotTrans(hpEl, false);
            try {
                for (let i = 0; i < dots.length; i++) {
                    dots[i].classList.remove("lost");
                    dots[i].removeAttribute("style");
                }
                const snap = lib.shuoyeHytzFx.snapHealthDot(hpEl, dots[0]);
                const topDown = !!(get.is && get.is.newLayout && get.is.newLayout());
                // 写：外观全部跟随体力点 CSS（绝对定位叠加），只用滤镜把颜色改成红色
                for (let i = 0; i < dots.length; i++) {
                    const d = dots[i];
                    const lost = topDown ? i < max - hp : i >= hp;
                    d.style.position = "absolute";
                    d.style.left = "0px";
                    d.style.top = "0px";
                    d.style.margin = "0px";
                    d.style.padding = "0px";
                    d.style.pointerEvents = "none";
                    d.style.zIndex = "5";
                    d.style.transition = "none";
                    lib.shuoyeHytzFx.applyDotStyle(d, snap);
                    // 绿玉→色相旋转 256° 得红；失血再压暗去色
                    d.style.filter =
                        "brightness(1.5) hue-rotate(256deg) saturate(3)" + (lost ? " grayscale(.55) brightness(.72)" : "");
                    d.style.webkitFilter = d.style.filter;
                }
                // 还禁着过渡时先压一次 recalc 记录最终样式，再放开过渡
                try {
                    getComputedStyle(dots[0]).filter;
                } catch (e) {}
            } catch (e) {}
            lib.shuoyeHytzFx.setDotTrans(hpEl, true);
            // 位置基准 + 缩放：一次探针（以渲染中心为准，兼容 CSS scale 与 body 缩放）
            let cx0 = 0, cy0 = 0, step = 1, dSize = 10;
            try {
                const r0 = dots[0].getBoundingClientRect();
                cx0 = r0.left + r0.width / 2;
                cy0 = r0.top + r0.height / 2;
                if (r0.width > 0) dSize = r0.width;
                dots[0].style.left = "100px";
                const r1 = dots[0].getBoundingClientRect();
                const s = (r1.left + r1.width / 2 - cx0) / 100;
                if (s > 0.01) step = s;
            } catch (e) {}
            const pRect = player.getBoundingClientRect ? player.getBoundingClientRect() : null;
            const clampTo = function (v, lo, hi) {
                return lo <= hi ? Math.min(hi, Math.max(lo, v)) : (lo + hi) / 2;
            };
            // 文字型体力条（体力上限 > 5，或没有绿点）：在体力文字下方竖着排一列，并整体夹在武将牌内
            const isTextHp = !!(hpEl.classList && (hpEl.classList.contains("textstyle") || hpEl.classList.contains("text")));
            const textCol = isTextHp || !greens.length;
            const colGap = Math.max(1, dSize * 0.18);
            const colStep = dSize + colGap;
            // 文字型体力条：整列放到体力文字左侧，露出实际数字（不再盖住血量数字）
            const colCx =
                hpRect.width >= 2
                    ? hpRect.left - dSize / 2 - Math.max(1, dSize * 0.12)
                    : pRect && pRect.width >= 2
                    ? pRect.left + pRect.width / 2
                    : hpRect.left;
            let colTop = hpRect.bottom + dSize / 2 + Math.max(2, dSize * 0.25);
            if (pRect && pRect.height >= 2) {
                const pad0 = Math.max(1, dSize * 0.1);
                const minC = pRect.top + pad0 + dSize / 2;
                const maxC = pRect.bottom - pad0 - dSize / 2;
                const colBottom = colTop + (max - 1) * colStep;
                // 下面放不下就整列上移，始终留在武将牌内
                if (colBottom > maxC) colTop -= colBottom - maxC;
                if (colTop < minC) colTop = minC;
            }
            // 位置基准：以「锚点绿点」按绿点间距排布（竖排锚最下面一个往上、横排锚最左一个往右）。
            // 这样体力上限被减少（绿点变少）时，辛的点仍沿同一锚点/间距延伸，位置不变，不会跟着跳
            const topDownBar = !!(get.is && get.is.newLayout && get.is.newLayout());
            let aCx = 0, aCy = 0, uX = 0, uY = 0;
            if (!textCol && greens.length) {
                const g = topDownBar ? greens[greens.length - 1] : greens[0];
                const gs = Math.max(g.width, g.height);
                // 盖住约一半：中心向左上各偏 ~1/3 直径
                aCx = g.left + g.width / 2 - gs * 0.33;
                aCy = g.top + g.height / 2 - gs * 0.33;
                const neighbor = topDownBar
                    ? greens.length > 1
                        ? greens[greens.length - 2]
                        : null
                    : greens.length > 1
                    ? greens[1]
                    : null;
                if (neighbor) {
                    uX = neighbor.left + neighbor.width / 2 - (g.left + g.width / 2);
                    uY = neighbor.top + neighbor.height / 2 - (g.top + g.height / 2);
                }
                if (topDownBar) {
                    if (!uY) {
                        uX = 0;
                        uY = -(gs + 3);
                    }
                } else if (!uX) {
                    uX = gs + 3;
                    uY = 0;
                }
            }
            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                let cx, cy;
                if (textCol) {
                    cx = colCx;
                    cy = colTop + i * colStep;
                } else {
                    // 竖排：i 越大越靠下（最下面的点贴在锚点上）；横排：i 越大越靠右（最左点贴锚点）
                    const k = topDownBar ? max - 1 - i : i;
                    cx = aCx + uX * k;
                    cy = aCy + uY * k;
                }
                // 一律夹在武将牌之内（文字型体力条尤其要保证不会掉到牌外）
                if (pRect && pRect.width >= 2 && pRect.height >= 2) {
                    const pad = Math.max(1, dSize * 0.1);
                    cx = clampTo(cx, pRect.left + pad + dSize / 2, pRect.right - pad - dSize / 2);
                    cy = clampTo(cy, pRect.top + pad + dSize / 2, pRect.bottom - pad - dSize / 2);
                }
                d.style.left = (cx - cx0) / step + "px";
                d.style.top = (cy - cy0) / step + "px";
            }
        } catch (e) {}
    },
    refreshXinDotsNewLegacy2(player) {
        try {
            if (!player || !player.node || !player.node.hp) return;
            const hpEl = player.node.hp;
            const list = hpEl.querySelectorAll(".shuoye-hytz-xin-dot");
            const clear = function () {
                for (let i = 0; i < list.length; i++) list[i].remove();
            };
            if (!player.hasSkill || !player.hasSkill("shuoye_xin") || lib.shuoyeHytz.isXinDead(player)) {
                clear();
                return;
            }
            const max = lib.shuoyeHytz.xinMax(player);
            const hp = lib.shuoyeHytz.xinHp(player);
            if (!(max > 0) || hp <= 0) {
                clear();
                return;
            }
            // 读阶段：绿点位置（排除自己的点）
            const greens = [];
            const kids = hpEl.children;
            for (let i = 0; i < kids.length; i++) {
                const el = kids[i];
                if (!el || !el.classList || el.classList.contains("shuoye-hytz-xin-dot")) continue;
                let r = null;
                try {
                    r = el.getBoundingClientRect();
                } catch (e) {}
                if (r && r.width >= 2 && r.height >= 2) greens.push(r);
            }
            const hpRect = hpEl.getBoundingClientRect();
            const dots = [];
            if (list.length == max) {
                for (let i = 0; i < list.length; i++) dots.push(list[i]);
            } else {
                clear();
                for (let i = 0; i < max; i++) {
                    const dot = ui.create.div(".shuoye-hytz-xin-dot");
                    hpEl.appendChild(dot);
                    dots.push(dot);
                }
            }
            const topDown = !!(get.is && get.is.newLayout && get.is.newLayout());
            // 外观全部沿用体力点同一套 CSS（尺寸/形状/高光/玻璃贴图），只用滤镜把颜色染红
            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                const lost = topDown ? i < max - hp : i >= hp;
                d.style.position = "absolute";
                d.style.left = "0px";
                d.style.top = "0px";
                d.style.margin = "0px";
                d.style.padding = "0px";
                d.style.pointerEvents = "none";
                d.style.zIndex = "5";
                d.style.transition = "none";
                d.style.width = "";
                d.style.height = "";
                d.style.borderRadius = "";
                d.style.background = "";
                d.style.backgroundImage = "";
                d.style.border = "";
                d.style.boxShadow = "";
                d.style.transform = "";
                d.style.filter =
                    "grayscale(1) sepia(1) hue-rotate(-32deg) saturate(6)" + (lost ? " brightness(.58)" : " brightness(1.12)");
                d.style.webkitFilter = d.style.filter;
                if (lost) d.classList.add("lost");
                else d.classList.remove("lost");
            }
            // 位置基准 + 缩放：一次探针（以渲染中心为准，兼容 CSS scale 与 body 缩放）
            let cx0 = 0, cy0 = 0, step = 1;
            try {
                const r0 = dots[0].getBoundingClientRect();
                cx0 = r0.left + r0.width / 2;
                cy0 = r0.top + r0.height / 2;
                dots[0].style.left = "100px";
                const r1 = dots[0].getBoundingClientRect();
                const s = (r1.left + r1.width / 2 - cx0) / 100;
                if (s > 0.01) step = s;
            } catch (e) {}
            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                let cx, cy, size = 10;
                const g = greens[i];
                if (g) {
                    cx = g.left + g.width / 2;
                    cy = g.top + g.height / 2;
                    size = Math.max(g.width, g.height);
                } else if (greens.length) {
                    const last = greens[greens.length - 1];
                    cx = last.left + last.width / 2;
                    cy = last.top + last.height / 2 + (i - greens.length + 1) * (Math.max(last.height, 8) + 3);
                } else {
                    size = 10;
                    cx = hpRect.left + size / 2;
                    cy = hpRect.top - (max - i) * (size + 2) + size / 2;
                }
                // 盖住约一半：中心向左上各偏 ~1/3 直径
                cx -= size * 0.33;
                cy -= size * 0.33;
                d.style.left = (cx - cx0) / step + "px";
                d.style.top = (cy - cy0) / step + "px";
            }
        } catch (e) {}
    },
    refreshXinDotsNewLegacy(player) {
        try {
            if (!player || !player.node || !player.node.hp) return;
            const hpEl = player.node.hp;
            const list = hpEl.querySelectorAll(".shuoye-hytz-xin-dot");
            const clear = function () {
                for (let i = 0; i < list.length; i++) list[i].remove();
            };
            if (!player.hasSkill || !player.hasSkill("shuoye_xin") || lib.shuoyeHytz.isXinDead(player)) {
                clear();
                return;
            }
            const max = lib.shuoyeHytz.xinMax(player);
            const hp = lib.shuoyeHytz.xinHp(player);
            if (!(max > 0) || hp <= 0) {
                clear();
                return;
            }
            // 读阶段：先把绿点位置全部量完（排除自己的点）
            const greens = [];
            const kids = hpEl.children;
            for (let i = 0; i < kids.length; i++) {
                const el = kids[i];
                if (!el || !el.classList || el.classList.contains("shuoye-hytz-xin-dot")) continue;
                let r = null;
                try {
                    r = el.getBoundingClientRect();
                } catch (e) {}
                if (r && r.width >= 2 && r.height >= 2) greens.push(r);
            }
            const hpRect = hpEl.getBoundingClientRect();
            const baseSize = greens.length ? Math.max(7, Math.min(18, Math.max(greens[0].width, greens[0].height))) : 10;
            // 红点节点：数量对就复用（每次 $update 都重建 DOM 太费）
            const dots = [];
            if (list.length == max) {
                for (let i = 0; i < list.length; i++) dots.push(list[i]);
            } else {
                clear();
                for (let i = 0; i < max; i++) {
                    const dot = ui.create.div(".shuoye-hytz-xin-dot");
                    hpEl.appendChild(dot);
                    dots.push(dot);
                }
            }
            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                d.style.position = "absolute";
                d.style.left = "0px";
                d.style.top = "0px";
                d.style.margin = "0px";
                d.style.padding = "0px";
                d.style.boxSizing = "border-box";
                d.style.borderRadius = "50%";
                d.style.pointerEvents = "none";
                d.style.zIndex = "5";
                d.style.transition = "none";
                d.style.filter = "none";
                d.style.webkitFilter = "none";
                try {
                    d.style.setProperty("transform", "none", "important");
                } catch (e) {}
            }
            // 位置基准 + 缩放：一次探针（兼容 body 缩放与任意 offsetParent 皮肤）
            let ox = 0, oy = 0, step = 1;
            try {
                const r0 = dots[0].getBoundingClientRect();
                ox = r0.left;
                oy = r0.top;
                dots[0].style.left = "100px";
                const r1 = dots[0].getBoundingClientRect();
                const s = (r1.left - ox) / 100;
                if (s > 0.01) step = s;
            } catch (e) {}
            // 体力条扣减方向：新布局（竖排）从上往下扣，旧布局横排从右端扣
            const topDown = !!(get.is && get.is.newLayout && get.is.newLayout());
            for (let i = 0; i < dots.length; i++) {
                const d = dots[i];
                const lost = topDown ? i < max - hp : i >= hp;
                let cx, cy, size = baseSize;
                const g = greens[i];
                if (g) {
                    cx = g.left + g.width / 2;
                    cy = g.top + g.height / 2;
                    size = Math.max(7, Math.min(20, Math.max(g.width, g.height)));
                } else if (greens.length) {
                    const last = greens[greens.length - 1];
                    cx = last.left + last.width / 2;
                    cy = last.top + last.height / 2 + (i - greens.length + 1) * (baseSize + 3);
                } else {
                    // 文字型体力条（体力上限 > 5）：贴在体力条上方竖排
                    cx = hpRect.left + baseSize / 2;
                    cy = hpRect.top - (max - i) * (baseSize + 2) + baseSize / 2;
                }
                // 红点相对绿点：左、上各偏 ~1/3 直径 → 叠住约一半
                cx -= size * 0.33;
                cy -= size * 0.33;
                // 半透明玻璃珠质感（同原版体力点的透明感）
                d.style.width = size + "px";
                d.style.height = size + "px";
                d.style.background = lost
                    ? "radial-gradient(circle at 34% 26%,rgba(255,236,228,.34) 0%,rgba(210,86,78,.56) 26%,rgba(150,42,38,.74) 60%,rgba(96,20,18,.84) 100%)"
                    : "radial-gradient(circle at 34% 26%,rgba(255,255,255,.98) 0%,rgba(255,242,234,.92) 12%,rgba(255,156,134,.64) 28%,rgba(255,78,60,.92) 54%,rgba(236,40,32,.94) 100%),radial-gradient(circle at 50% 122%,rgba(0,0,0,.2) 0%,rgba(0,0,0,0) 55%)";
                d.style.border = lost ? "1px solid rgba(96,18,18,.72)" : "1px solid rgba(206,38,30,.78)";
                d.style.boxShadow = lost
                    ? "inset 0 1px 1px rgba(255,224,214,.26),inset 0 -1px 2px rgba(0,0,0,.42)"
                    : "inset 0 1px 1.5px rgba(255,255,255,.72),inset 0 -1.5px 2px rgba(130,0,0,.32),0 0 5px rgba(255,96,64,.5)";
                // 写阶段：一次算完直接落位（不再回读，避免强制回流）
                d.style.left = (cx - ox) / step - size / 2 + "px";
                d.style.top = (cy - oy) / step - size / 2 + "px";
            }
        } catch (e) {}
    },
    // 兼容入口：走新实现（旧实现在下方 refreshXinDotsLegacy，已不再调用）
    refreshXinDots(player) {
        return lib.shuoyeHytzFx.refreshXinDotsNew(player);
    },
    // 十周年UI 会根据 data-max-hp 改变血条(hp-wrap)高度；天尊体力上限被减少时把血条高度锁回初始值，位置/长度不变
    pinHpBar(player) {
        try {
            if (!player || !player.node) return;
            const wrap = player.node.hpWrap;
            if (!wrap || !wrap.style) return;
            const cur = Number(player.maxHp) || 0;
            if (!player._shuoyeHpWrapBase) {
                const h = parseFloat(getComputedStyle(wrap).height);
                if (h > 0) player._shuoyeHpWrapBase = { hp: cur, h: h };
                return;
            }
            const base = player._shuoyeHpWrapBase;
            if (cur < base.hp) {
                if (wrap.style.height !== base.h + "px") wrap.style.height = base.h + "px";
            } else if (wrap.style.height) {
                wrap.style.height = "";
            }
        } catch (e) {}
    },
    refreshXinDotsLegacy(player) {
        try {
            if (!player || !player.node || !player.node.hp) return;
            const hpEl = player.node.hp;
            const olds = hpEl.querySelectorAll(".shuoye-hytz-xin-dot");
            for (let i = 0; i < olds.length; i++) olds[i].remove();
            if (!player.hasSkill || !player.hasSkill("shuoye_xin")) return;
            if (lib.shuoyeHytz.isXinDead(player)) return;
            const max = lib.shuoyeHytz.xinMax(player);
            const hp = lib.shuoyeHytz.xinHp(player);
            if (!(max > 0) || hp <= 0) return;
            // 找绿色体力点（排除我们自己的点）
            const greens = [];
            for (let i = 0; i < hpEl.children.length; i++) {
                const el = hpEl.children[i];
                if (!el || !el.classList || el.classList.contains("shuoye-hytz-xin-dot")) continue;
                let r = null;
                try {
                    r = el.getBoundingClientRect();
                } catch (e) {}
                if (r && r.width >= 2 && r.height >= 2) greens.push({ el: el, rect: r });
            }
            const hpRect = hpEl.getBoundingClientRect();
            const baseSize = greens.length ? Math.max(7, Math.min(18, Math.max(greens[0].rect.width, greens[0].rect.height))) : 10;
            const dots = [];
            // 体力条扣减方向：新布局（竖排）从上往下扣，旧布局横排从右端扣
            const topDown = !!(get.is && get.is.newLayout && get.is.newLayout());
            for (let i = 0; i < max; i++) {
                const lost = topDown ? i < max - hp : i >= hp;
                const dot = ui.create.div(".shuoye-hytz-xin-dot");
                dot.style.cssText =
                    "position:absolute;left:0px;top:0px;margin:0;padding:0;box-sizing:border-box;border-radius:50%;" +
                    "pointer-events:none;z-index:5;transition:none;width:" +
                    baseSize +
                    "px;height:" +
                    baseSize +
                    "px;" +
                    "filter:none;-webkit-filter:none;" +
                    // 光泽：左上高光点 + 主体渐变 + 底部暗缘（同原版体力点的“玻璃珠”观感）
                    "background:" +
                    (lost
                        ? "radial-gradient(circle at 34% 26%,rgba(255,226,216,.3) 0%,rgba(122,30,30,.55) 26%,rgba(76,14,16,.96) 60%,rgba(38,5,7,1) 100%)"
                        : "radial-gradient(circle at 34% 26%,rgba(255,255,255,.98) 0%,rgba(255,234,224,.92) 10%,rgba(255,148,122,.58) 26%,rgba(230,48,44,.98) 52%,rgba(150,16,18,1) 100%),radial-gradient(circle at 50% 122%,rgba(0,0,0,.42) 0%,rgba(0,0,0,0) 60%)") +
                    ";" +
                    "border:" +
                    (lost ? "1px solid rgba(44,6,8,.92)" : "1px solid rgba(104,10,12,.9)") +
                    ";" +
                    "box-shadow:" +
                    (lost
                        ? "inset 0 1px 1px rgba(255,200,190,.16),inset 0 -1px 2px rgba(0,0,0,.6)"
                        : "inset 0 1px 1.5px rgba(255,255,255,.55),inset 0 -1.5px 2px rgba(52,0,2,.55),0 0 4px rgba(255,70,46,.45)") +
                    ";";
                try {
                    dot.style.setProperty("transform", "none", "important");
                } catch (e) {}
                hpEl.appendChild(dot);
                dots.push(dot);
            }
            for (let i = 0; i < dots.length; i++) {
                const dot = dots[i];
                let cx;
                let cy;
                let size = baseSize;
                const g = greens[i];
                if (g) {
                    cx = g.rect.left + g.rect.width / 2;
                    cy = g.rect.top + g.rect.height / 2;
                    size = Math.max(7, Math.min(20, Math.max(g.rect.width, g.rect.height)));
                } else if (greens.length) {
                    const last = greens[greens.length - 1].rect;
                    cx = last.left + last.width / 2;
                    cy = last.top + last.height / 2 + (i - greens.length + 1) * (baseSize + 3);
                } else {
                    // 文字型体力条（体力上限 > 5）：贴在体力条左上方竖排
                    cx = hpRect.left + baseSize / 2;
                    cy = hpRect.top - (max - i) * (baseSize + 2) + baseSize / 2;
                }
                dot.style.width = size + "px";
                dot.style.height = size + "px";
                // 红点相对绿点：左、上各偏 ~1/3 直径 → 叠住约一半
                cx -= size * 0.33;
                cy -= size * 0.33;
                // 用实测反推 left/top：兼容 body 缩放 / 非 hpEl 为 offsetParent 的皮肤
                const r0 = dot.getBoundingClientRect();
                let step = 1;
                try {
                    dot.style.left = "100px";
                    const r1 = dot.getBoundingClientRect();
                    dot.style.left = "0px";
                    const s = (r1.left - r0.left) / 100;
                    if (s > 0.01) step = s;
                } catch (e) {}
                dot.style.left = (cx - (r0.left + r0.width / 2)) / step + "px";
                dot.style.top = (cy - (r0.top + r0.height / 2)) / step + "px";
            }
        } catch (e) {}
    },

    // ======================== 副将牌入场（纯演出） ========================
    summonCard(player) {
        try {
            if (!player || player.playerid == null) return;
            game.broadcastAll(function (player2) {
                try {
                    const name = "shuoye_hunyuantianzun_xin";
                    if (!lib.character[name]) {
                        lib.character[name] = get.convertedCharacter(["", "", 0, [], ["ext:朔夜/image/shuoye_hunyuantianzun_xin.png", "unseen"]]);
                    }
                    if (!lib.character[name].img || String(lib.character[name].img).indexOf("ext:") == 0) {
                        lib.character[name].img = "extension/朔夜/image/shuoye_hunyuantianzun_xin.png";
                    }
                    const cardname = "huashen_card_" + name;
                    if (!lib.card[cardname]) {
                        lib.card[cardname] = { fullimage: true, image: "ext:朔夜/image/shuoye_hunyuantianzun_xin.png" };
                        lib.translate[cardname] = get.rawName2(name);
                    }
                    if (!player2 || !player2.$draw) return;
                    player2.$draw([game.createCard(cardname, " ", " ")], "nobroadcast");
                } catch (e) {}
            }, player);
        } catch (e) {}
    },

    // ======================== 失去辛：觉醒演出 ========================
    awaken(player) {
        try {
            if (!player || player.playerid == null) return;
            game.broadcastAll(function (pid) {
                try {
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.awakenRender) lib.shuoyeHytzFx.awakenRender(pid);
                } catch (e) {}
            }, player.playerid);
            try {
                if (typeof player.changeSkin == "function") player.changeSkin({ characterName: "shuoye_hunyuantianzun" }, "shuoye_hunyuantianzun_lostxin");
            } catch (e) {}
        } catch (e) {}
    },
    awakenRender(pid, retry) {
        try {
            if (typeof document === "undefined" || !document.body) return;
            const f = lib.shuoyeHytzFx;
            const player = f.findPlayer(pid);
            if (!player || !player.node || !player.node.avatar) {
                if ((retry || 0) < 3) {
                    setTimeout(function () {
                        try {
                            lib.shuoyeHytzFx.awakenRender(pid, (retry || 0) + 1);
                        } catch (e) {}
                    }, 240);
                }
                return;
            }
            // 常驻六翼（一直保留）
            f.wingsRender(pid);
            if (f.animOff()) return;
            const av = player.node.avatar;
            const pr = player.getBoundingClientRect();
            const ar = av.getBoundingClientRect();
            if (!pr.width || !ar.width) return;
            let scale = pr.width / (player.offsetWidth || pr.width);
            if (!(scale > 0.01)) scale = 1;
            const cx = (ar.left + ar.width / 2 - pr.left) / scale;
            const cy = (ar.top + ar.height / 2 - pr.top) / scale;
            const R = Math.max(ar.width, ar.height) / scale;
            const low = f.lowPerf();
            const T = function (el, frames, dur, delay, ease) {
                try {
                    el.animate(frames, { duration: dur, delay: delay || 0, easing: ease || "linear", fill: "both" });
                } catch (e) {}
            };

            const layer = f.spawn(
                player,
                "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:6;transition:none;",
                "shuoye-hytz-burst"
            );

            // 1) 血色核心爆闪
            const flash = f.spawn(
                layer,
                "position:absolute;left:" +
                    cx +
                    "px;top:" +
                    cy +
                    "px;width:" +
                    R * 2.8 +
                    "px;height:" +
                    R * 2.8 +
                    "px;border-radius:50%;opacity:0;transform:translate(-50%,-50%);" +
                    "background:radial-gradient(circle,rgba(255,244,236,.98) 0%,rgba(255,120,90,.86) 16%,rgba(196,22,26,.5) 38%,rgba(50,0,0,0) 70%);"
            );
            T(
                flash,
                [
                    { opacity: 0, transform: "translate(-50%,-50%) scale(.12)" },
                    { opacity: 1, offset: 0.22, transform: "translate(-50%,-50%) scale(1)" },
                    { opacity: 0, transform: "translate(-50%,-50%) scale(1.5)" },
                ],
                780,
                0,
                "cubic-bezier(.12,.76,.24,1)"
            );

            // 2) 双冲击环
            const rings = [
                { size: R * 3.4, color: "#ff6a4a", dur: 760, delay: 60, bw: 5 },
                { size: R * 2.2, color: "#ffd0b0", dur: 560, delay: 180, bw: 3 },
            ];
            for (let i = 0; i < rings.length; i++) {
                const r = rings[i];
                const el = f.spawn(
                    layer,
                    "position:absolute;left:" +
                        cx +
                        "px;top:" +
                        cy +
                        "px;width:" +
                        r.size +
                        "px;height:" +
                        r.size +
                        "px;border-radius:50%;box-sizing:border-box;opacity:0;" +
                        "border:" +
                        r.bw +
                        "px solid " +
                        r.color +
                        ";box-shadow:0 0 16px " +
                        r.color +
                        ",inset 0 0 12px " +
                        r.color +
                        ";"
                );
                T(
                    el,
                    [
                        { opacity: 0, transform: "translate(-50%,-50%) scale(.12)" },
                        { opacity: 0.95, offset: 0.14, transform: "translate(-50%,-50%) scale(.34)" },
                        { opacity: 0, transform: "translate(-50%,-50%) scale(1)" },
                    ],
                    r.dur,
                    r.delay,
                    "cubic-bezier(.14,.78,.24,1)"
                );
            }

            // 3) 六翼展开 + 红方块飞散（还原觉醒参考图：黑红羽翼 + 红方块）
            const awspecs = [
                { len: R * 1.42, ang: -42 },
                { len: R * 1.26, ang: -10 },
                { len: R * 1.0, ang: 20 },
            ];
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < awspecs.length; i++) {
                    const sp = awspecs[i];
                    const wing = f.featherWing({ len: sp.len, spread: 6.5, streaks: low ? 3 : 6 });
                    const ang = side < 0 ? 180 - sp.ang : sp.ang;
                    wing.style.left = cx + wing._hytzWing.vx + "px";
                    wing.style.top = cy + wing._hytzWing.vy + "px";
                    layer.appendChild(wing);
                    T(
                        wing,
                        [
                            { opacity: 0, transform: "rotate(" + (ang - 38) + "deg) scale(.22)" },
                            { opacity: 1, offset: 0.34, transform: "rotate(" + (ang + 5) + "deg) scale(1.14)" },
                            { opacity: 0.96, offset: 0.62, transform: "rotate(" + (ang - 2) + "deg) scale(1)" },
                            { opacity: 0, transform: "rotate(" + ang + "deg) scale(1.04)" },
                        ],
                        1050 + i * 110,
                        50 + i * 80 + (side < 0 ? 60 : 0),
                        "cubic-bezier(.16,.76,.26,1)"
                    );
                }
            }
            f.redCubes(layer, cx, cy, low ? 6 : 16, R * 0.8, 120, 760);
            /*
            const burstWings = [
                { len: R * 1.5, ang: -62, curve: R * 0.34, thick: R * 0.16 },
                { len: R * 1.34, ang: -28, curve: R * 0.28, thick: R * 0.14 },
                { len: R * 1.06, ang: 6, curve: R * 0.22, thick: R * 0.12 },
            ];
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < burstWings.length; i++) {
                    const w = burstWings[i];
                    const svg = f.blade({
                        len: w.len,
                        thick: w.thick,
                        curve: w.curve * (side < 0 ? -1 : 1),
                        glow: "#6d0a0e",
                        color: "#d42424",
                        edge: "#ff9a78",
                        trail: 3,
                    });
                    layer.appendChild(svg);
                    svg.style.left = cx + "px";
                    svg.style.top = cy + "px";
                    // 左侧翼用 180-ang 已天然镜像，不能再叠 scaleX(-1)（会双镜像把翼指回右下）
                    const dirDeg = side < 0 ? 180 - w.ang : w.ang;
                    const base = "translate(-50%,-50%) rotate(" + dirDeg + "deg) translate(" + w.len * 0.4 + "px,0) scale(.6)";
                    const spread = "translate(-50%,-50%) rotate(" + dirDeg + "deg) translate(" + w.len * 0.52 + "px,0) scale(1)";
                    const away = "translate(-50%,-50%) rotate(" + dirDeg + "deg) translate(" + w.len * 0.62 + "px,0) scale(1.18)";
                    T(
                        svg,
                        [
                            { opacity: 0, transform: base },
                            { opacity: 1, offset: 0.28, transform: spread },
                            { opacity: 0.9, offset: 0.62, transform: spread },
                            { opacity: 0, transform: away },
                        ],
                        900 + i * 90,
                        60 + i * 70,
                        "cubic-bezier(.16,.8,.28,1)"
                    );
                }
            }

            */
            // 4) 余烬
            const embers = low ? 6 : 18;
            for (let i = 0; i < embers; i++) {
                const sz = 2 + Math.random() * 4;
                const dx = (Math.random() - 0.5) * R * 2.4;
                const dy = -(R * 0.6 + Math.random() * R * 1.6);
                const el = f.spawn(
                    layer,
                    "position:absolute;left:" +
                        (cx + (Math.random() - 0.5) * R * 1.4) +
                        "px;top:" +
                        (cy + (Math.random() - 0.5) * R * 1.1) +
                        "px;width:" +
                        sz +
                        "px;height:" +
                        sz +
                        "px;border-radius:50%;background:#ffb070;box-shadow:0 0 8px #ff6a3a;opacity:0;"
                );
                T(
                    el,
                    [
                        { opacity: 0, transform: "translate(0,0) scale(.6)" },
                        { opacity: 1, offset: 0.18, transform: "translate(" + dx * 0.24 + "px," + dy * 0.24 + "px) scale(1)" },
                        { opacity: 0, transform: "translate(" + dx + "px," + dy + "px) scale(.3)" },
                    ],
                    900 + Math.random() * 700,
                    120 + Math.random() * 420,
                    "cubic-bezier(.14,.8,.28,1)"
                );
            }

            // 5) 头像抖动 + 闪白
            try {
                if (av.animate) {
                    av.animate(
                        [
                            { transform: "translate(0px,0px) scale(1)" },
                            { transform: "translate(-6px,3px) scale(1.04)", offset: 0.2 },
                            { transform: "translate(5px,-4px) scale(1.02)", offset: 0.45 },
                            { transform: "translate(-3px,2px) scale(1)", offset: 0.7 },
                            { transform: "translate(0px,0px) scale(1)" },
                        ],
                        { duration: 520, easing: "ease-out" }
                    );
                }
            } catch (e) {}
            const flashAv = f.spawn(
                layer,
                "position:absolute;left:" +
                    (ar.left - pr.left) / scale +
                    "px;top:" +
                    (ar.top - pr.top) / scale +
                    "px;width:" +
                    ar.width / scale +
                    "px;height:" +
                    ar.height / scale +
                    "px;pointer-events:none;opacity:0;background:radial-gradient(circle,rgba(255,236,224,.95) 0%,rgba(255,120,90,.6) 42%,rgba(180,20,20,0) 76%);"
            );
            T(flashAv, [{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 0 }], 520, 0, "ease-out");

            // 6) 全屏血色罩（body 舞台，带缩放）
            try {
                const st = f.stage(2147482000);
                const tint = f.spawn(
                    st,
                    "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,rgba(255,120,90,.28) 0%,rgba(120,0,0,.5) 55%,rgba(20,0,0,.72) 100%);"
                );
                T(tint, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 900, 0, "ease-out");
                setTimeout(function () {
                    try {
                        if (st.parentNode) st.removeChild(st);
                    } catch (e) {}
                }, 1400);
            } catch (e) {}

            setTimeout(function () {
                try {
                    if (layer.parentNode) layer.removeChild(layer);
                } catch (e) {}
            }, 2600);
        } catch (e) {}
    },

    // ======================== 六翼：常驻 + 动效 ========================
    wingsOn(player) {
        try {
            if (!player || player.playerid == null) return;
            game.broadcastAll(function (pid) {
                try {
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.wingsRender) lib.shuoyeHytzFx.wingsRender(pid);
                } catch (e) {}
            }, player.playerid);
        } catch (e) {}
    },
    wingsRemove(player) {
        try {
            if (!player) return;
            const old = player.querySelector ? player.querySelector(".shuoye-hytz-wings") : null;
            if (old && old.parentNode) old.parentNode.removeChild(old);
        } catch (e) {}
    },
    wingsRender(pid, retry) {
        try {
            if (typeof document === "undefined" || !document.body) return;
            const f = lib.shuoyeHytzFx;
            const player = f.findPlayer(pid);
            if (!player || !player.node || !player.node.avatar) {
                if ((retry || 0) < 3) {
                    setTimeout(function () {
                        try {
                            lib.shuoyeHytzFx.wingsRender(pid, (retry || 0) + 1);
                        } catch (e) {}
                    }, 260);
                }
                return;
            }
            // 已有则只校准位置（换座位/缩放后位置会变）
            let layer = player.querySelector ? player.querySelector(".shuoye-hytz-wings") : null;
            const av = player.node.avatar;
            const pr = player.getBoundingClientRect();
            const ar = av.getBoundingClientRect();
            if (!pr.width || !ar.width) return;
            let scale = pr.width / (player.offsetWidth || pr.width);
            if (!(scale > 0.01)) scale = 1;
            const ax = (ar.left - pr.left) / scale;
            const ay = (ar.top - pr.top) / scale;
            const aw = ar.width / scale;
            const ah = ar.height / scale;
            const padX = aw * 0.62;
            const padY = ah * 0.34;
            if (layer) {
                layer.style.left = ax - padX + "px";
                layer.style.top = ay - padY + "px";
                layer.style.width = aw + padX * 2 + "px";
                layer.style.height = ah + padY * 2 + "px";
                return;
            }
            const low = f.lowPerf();
            const animOff = f.animOff();
            layer = document.createElement("div");
            layer.className = "shuoye-hytz-wings";
            layer.style.cssText =
                "position:absolute;left:" +
                (ax - padX) +
                "px;top:" +
                (ay - padY) +
                "px;width:" +
                (aw + padX * 2) +
                "px;height:" +
                (ah + padY * 2) +
                "px;overflow:visible;pointer-events:none;z-index:1;transition:none;";
            player.appendChild(layer);

            const rootX = padX + aw / 2;
            const rootY = padY + ah * 0.58;
            const R = Math.max(aw, ah);

            // 背后血雾光晕（呼吸）
            const aura = f.spawn(
                layer,
                "position:absolute;left:" +
                    (padX + aw / 2) +
                    "px;top:" +
                    (padY + ah / 2) +
                    "px;width:" +
                    R * 2.6 +
                    "px;height:" +
                    R * 2.6 +
                    "px;border-radius:50%;transform:translate(-50%,-50%);opacity:.55;pointer-events:none;" +
                    "background:radial-gradient(circle,rgba(190,26,26,.42) 0%,rgba(120,10,12,.3) 34%,rgba(60,0,0,0) 70%);"
            );
            if (!animOff) {
                try {
                    aura.animate([{ opacity: 0.4, transform: "translate(-50%,-50%) scale(.94)" }, { opacity: 0.72, transform: "translate(-50%,-50%) scale(1.06)" }], {
                        duration: 3400,
                        iterations: Infinity,
                        direction: "alternate",
                        easing: "ease-in-out",
                    });
                } catch (e) {}
            }

            // 六翼（时空怪盗实录还原）：左右各三片黑红羽翼 + 翼根红环 + 红色速度线
            const wspecs = [
                { len: R * 1.36, ang: -42 },
                { len: R * 1.2, ang: -10 },
                { len: R * 0.96, ang: 20 },
            ];
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < wspecs.length; i++) {
                    const sp = wspecs[i];
                    const wing = f.featherWing({ len: sp.len, spread: 6.5, streaks: low ? 3 : 6 });
                    const ang = side < 0 ? 180 - sp.ang : sp.ang;
                    const wx = rootX + side * R * 0.04;
                    const wy = rootY + (i - 1) * R * 0.05;
                    wing.style.left = wx + wing._hytzWing.vx + "px";
                    wing.style.top = wy + wing._hytzWing.vy + "px";
                    wing.style.opacity = "0.97";
                    wing.style.transform = "rotate(" + ang + "deg)";
                    layer.appendChild(wing);
                    if (!animOff) {
                        try {
                            wing.animate(
                                [
                                    { transform: "rotate(" + (ang - 1.3) + "deg)" },
                                    { transform: "rotate(" + (ang + 1.5) + "deg)" },
                                ],
                                {
                                    duration: 2600 + i * 340,
                                    delay: i * 160 + (side < 0 ? 140 : 0),
                                    iterations: Infinity,
                                    direction: "alternate",
                                    easing: "ease-in-out",
                                }
                            );
                        } catch (e) {}
                    }
                }
            }
            /*
            const specs = [
                { len: R * 1.5, ang: -62, curve: 0.3, thick: 0.17 },
                { len: R * 1.34, ang: -28, curve: 0.25, thick: 0.145 },
                { len: R * 1.08, ang: 6, curve: 0.2, thick: 0.12 },
            ];
            for (let side = -1; side <= 1; side += 2) {
                for (let i = 0; i < specs.length; i++) {
                    const sp = specs[i];
                    const wing = f.spawn(layer, "position:absolute;left:" + rootX + "px;top:" + rootY + "px;width:0;height:0;pointer-events:none;transition:none;transform-origin:0 0;");
                    const ang = side < 0 ? 180 - sp.ang : sp.ang;
                    // 主羽
                    const main = f.blade({
                        len: sp.len,
                        thick: R * sp.thick,
                        curve: R * sp.curve * (side < 0 ? -1 : 1),
                        glow: "#5d080c",
                        color: "#cf2222",
                        edge: "#ff9c7c",
                        trail: 3,
                    });
                    wing.appendChild(main);
                    main.style.left = "0px";
                    main.style.top = "0px";
                    main.style.opacity = "0.95";
                    main.style.transform = "translate(-50%,-50%) rotate(" + ang + "deg) translate(" + sp.len * 0.5 + "px,0)";
                    // 副羽（更短更细，错开一点角度，做出羽片层次）
                    const feather = f.blade({
                        len: sp.len * 0.72,
                        thick: R * sp.thick * 0.62,
                        curve: R * sp.curve * 0.7 * (side < 0 ? -1 : 1),
                        glow: "#3d0508",
                        color: "#8e1414",
                        edge: "#d96a4c",
                        trail: 2,
                    });
                    wing.appendChild(feather);
                    feather.style.left = "0px";
                    feather.style.top = "0px";
                    feather.style.opacity = "0.85";
                    feather.style.transform = "translate(-50%,-50%) rotate(" + (ang + side * 7) + "deg) translate(" + sp.len * 0.42 + "px,0)";
                    if (!animOff) {
                        // 呼吸/摆动（绕翼根）
                        try {
                            wing.animate(
                                [
                                    { transform: "rotate(-1.6deg) scale(1)" },
                                    { transform: "rotate(1.7deg) scale(1.035)" },
                                ],
                                {
                                    duration: 2600 + i * 320,
                                    delay: i * 160 + (side < 0 ? 120 : 0),
                                    iterations: Infinity,
                                    direction: "alternate",
                                    easing: "ease-in-out",
                                }
                            );
                        } catch (e) {}
                    }
                }
            }

            */
            // 余烬（低性能减量）
            const emberN = low ? 0 : 4;
            for (let i = 0; i < emberN; i++) {
                const sz = 2 + Math.random() * 3.5;
                const ex = padX + Math.random() * aw;
                const ey = padY + ah * (0.3 + Math.random() * 0.7);
                const ember = f.spawn(
                    layer,
                    "position:absolute;left:" +
                        ex +
                        "px;top:" +
                        ey +
                        "px;width:" +
                        sz +
                        "px;height:" +
                        sz +
                        "px;border-radius:50%;background:#ff9a5c;box-shadow:0 0 7px #ff5a2a;opacity:0;pointer-events:none;"
                );
                if (animOff) continue;
                const dx = (Math.random() - 0.5) * R * 0.5;
                const dy = -(R * (0.5 + Math.random() * 0.8));
                try {
                    ember.animate(
                        [
                            { opacity: 0, transform: "translate(0px,0px) scale(.6)" },
                            { opacity: 0.95, offset: 0.2, transform: "translate(" + dx * 0.3 + "px," + dy * 0.3 + "px) scale(1)" },
                            { opacity: 0, transform: "translate(" + dx + "px," + dy + "px) scale(.3)" },
                        ],
                        {
                            duration: 2600 + Math.random() * 1600,
                            delay: Math.random() * 2200,
                            iterations: Infinity,
                            easing: "linear",
                        }
                    );
                } catch (e) {}
            }
        } catch (e) {}
    },

    // ======================== 武器攻击特效 ========================
    strike(fromPlayer, targets) {
        try {
            if (!fromPlayer || fromPlayer.playerid == null) return;
            const list = [];
            const arr = Array.isArray(targets) ? targets : [targets];
            for (let i = 0; i < arr.length; i++) {
                const t = arr[i];
                if (t && t.playerid != null) list.push(t.playerid);
            }
            if (!list.length) return;
            game.broadcastAll(function (fromPid, toPids) {
                try {
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.strikeHdRender) lib.shuoyeHytzFx.strikeHdRender(fromPid, toPids);
                } catch (e) {}
            }, fromPlayer.playerid, list);
        } catch (e) {}
    },
    // 【堕世】对其用牌时的攻击特效（时空怪盗实录还原）：光矛 → 星爆/橙爆云/黑雷/红方块
    strikeHdRender(fromPid, toPids, retry) {
        try {
            if (typeof document === "undefined" || !document.body) return;
            const f = lib.shuoyeHytzFx;
            const from = f.findPlayer(fromPid);
            const tos = [];
            const ids = Array.isArray(toPids) ? toPids : [toPids];
            for (let i = 0; i < ids.length; i++) {
                const p = f.findPlayer(ids[i]);
                if (p && p.node) tos.push(p);
            }
            if (!from || !from.node || !tos.length) {
                if ((retry || 0) < 2) {
                    setTimeout(function () {
                        try {
                            lib.shuoyeHytzFx.strikeHdRender(fromPid, toPids, (retry || 0) + 1);
                        } catch (e) {}
                    }, 200);
                }
                return;
            }
            if (f.animOff()) return;
            const low = f.lowPerf();
            const stage = f.stage(2147482000);
            const stScale = stage._hytzStage && stage._hytzStage.scale > 0.01 ? stage._hytzStage.scale : 1;
            const fr = from.getBoundingClientRect();
            const a = f.centerOf(stage, fr);
            const fromR = Math.max(fr.width, fr.height) / stScale;
            const T = function (el, frames, dur, delay, ease) {
                try {
                    el.animate(frames, { duration: dur, delay: delay || 0, easing: ease || "linear", fill: "both" });
                } catch (e) {}
            };

            // 0) 起手：暗红气场一闪（常驻六翼跟着脉冲）
            const aura = f.spawn(
                stage,
                "position:absolute;left:" + a.x + "px;top:" + a.y + "px;width:" + fromR * 3.4 + "px;height:" + fromR * 3.4 + "px;opacity:0;pointer-events:none;" +
                    "background:radial-gradient(circle,rgba(255,70,90,.5) 0%,rgba(190,20,40,.34) 32%,rgba(60,0,10,0) 68%);"
            );
            T(aura, [{ opacity: 0, transform: "translate(-50%,-50%) scale(.5)" }, { opacity: 1, offset: 0.3, transform: "translate(-50%,-50%) scale(1)" }, { opacity: 0, transform: "translate(-50%,-50%) scale(1.16)" }], 460, 0, "ease-out");
            try {
                const wl = from.querySelector ? from.querySelector(".shuoye-hytz-wings") : null;
                if (wl && wl.animate) {
                    wl.animate([{ transform: "scale(1)" }, { transform: "scale(1.07)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 520, easing: "ease-out" });
                }
            } catch (e) {}

            for (let t = 0; t < tos.length; t++) {
                const target = tos[t];
                const tr = target.getBoundingClientRect();
                const b = f.centerOf(stage, tr);
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                const angRad = Math.atan2(dy, dx);
                const ang = (angRad * 180) / Math.PI;
                const R = Math.max(tr.width, tr.height) / stScale;
                const nx = Math.cos(angRad + Math.PI / 2);
                const ny = Math.sin(angRad + Math.PI / 2);

                // 1) 光矛：3 道红白长矛（实录「特殊攻击」）
                const n = low ? 2 : 3;
                for (let i = 0; i < n; i++) {
                    const lane = (i - (n - 1) / 2) * R * 0.17;
                    const len = Math.max(200, dist * (1.03 - i * 0.045) + 30);
                    const ox = a.x + nx * lane;
                    const oy = a.y + ny * lane;
                    const wrap = f.spawn(
                        stage,
                        "position:absolute;left:" + ox + "px;top:" + oy + "px;width:0;height:0;pointer-events:none;transform-origin:0 0;"
                    );
                    wrap.style.transform = "rotate(" + (ang + (i - (n - 1) / 2) * 1.6) + "deg)";
                    const svg = f.lance({ len: len, width: Math.max(9, R * (0.15 - i * 0.02)) });
                    wrap.appendChild(svg);
                    svg.style.left = "0px";
                    svg.style.top = -3 * (svg._hytzW || 10) + "px";
                    // 光矛从尾部（起点）向前缩放生长
                    svg.style.transformOrigin = "0 50%";
                    T(
                        svg,
                        [
                            { opacity: 0, transform: "scaleX(.06) scaleY(.5)" },
                            { opacity: 1, offset: 0.5, transform: "scaleX(1) scaleY(1)" },
                            { opacity: 1, offset: 0.74, transform: "scaleX(1.01) scaleY(1.02)" },
                            { opacity: 0, transform: "scaleX(1.04) scaleY(1.12)" },
                        ],
                        300,
                        i * 55,
                        "cubic-bezier(.16,.8,.3,1)"
                    );
                    // 出手点的粉白星芒
                    const spark = f.burstStar({ size: Math.max(22, fromR * 0.34) });
                    stage.appendChild(spark);
                    spark.style.left = ox + "px";
                    spark.style.top = oy + "px";
                    T(
                        spark,
                        [
                            { opacity: 0, transform: "translate(-50%,-50%) scale(.2) rotate(0deg)" },
                            { opacity: 1, offset: 0.24, transform: "translate(-50%,-50%) scale(1) rotate(14deg)" },
                            { opacity: 0, transform: "translate(-50%,-50%) scale(1.25) rotate(24deg)" },
                        ],
                        250,
                        i * 55,
                        "ease-out"
                    );
                }

                // 2) 命中：星爆 + 橙爆云 + 黑雷裂纹 + 红方块
                const hit = 190;
                const star = f.burstStar({ size: R * 1.5 });
                stage.appendChild(star);
                star.style.left = b.x + "px";
                star.style.top = b.y + "px";
                T(
                    star,
                    [
                        { opacity: 0, transform: "translate(-50%,-50%) scale(.2) rotate(0deg)" },
                        { opacity: 1, offset: 0.22, transform: "translate(-50%,-50%) scale(1) rotate(10deg)" },
                        { opacity: 0, transform: "translate(-50%,-50%) scale(1.3) rotate(20deg)" },
                    ],
                    360,
                    hit,
                    "cubic-bezier(.12,.76,.24,1)"
                );
                f.hitPuff(stage, b.x, b.y, R * 2.9, hit + 40, 640);
                const boltN = low ? 3 : 5;
                for (let i = 0; i < boltN; i++) {
                    const bolt = f.bolt({ len: R * (1.1 + Math.random() * 1.1), angle: (360 / boltN) * i + Math.random() * 24 });
                    stage.appendChild(bolt);
                    bolt.style.left = b.x + "px";
                    bolt.style.top = b.y + "px";
                    T(
                        bolt,
                        [
                            { opacity: 0, transform: "translate(-50%,-50%) scale(.5)" },
                            { opacity: 1, offset: 0.2, transform: "translate(-50%,-50%) scale(1)" },
                            { opacity: 0.85, offset: 0.55, transform: "translate(-50%,-50%) scale(1.04)" },
                            { opacity: 0, transform: "translate(-50%,-50%) scale(1.08)" },
                        ],
                        300,
                        hit + 30 + i * 26,
                        "linear"
                    );
                }
                f.redCubes(stage, b.x, b.y, low ? 5 : 12, R * 0.9, hit + 30, 700);

                // 4) 目标头像：粉白闪 + 抖动
                try {
                    const av = target.node && target.node.avatar;
                    if (av && av.animate) {
                        av.animate(
                            [
                                { transform: "translate(0px,0px) scale(1)" },
                                { transform: "translate(-6px,2px) scale(1.035)", offset: 0.2 },
                                { transform: "translate(5px,-4px) scale(1.02)", offset: 0.48 },
                                { transform: "translate(-3px,2px) scale(1)", offset: 0.72 },
                                { transform: "translate(0px,0px) scale(1)" },
                            ],
                            { duration: 420, delay: hit, easing: "ease-out" }
                        );
                    }
                } catch (e) {}
                const avHit = f.spawn(
                    stage,
                    "position:absolute;left:" + b.x + "px;top:" + b.y + "px;width:" + tr.width / stScale + "px;height:" + tr.height / stScale + "px;opacity:0;pointer-events:none;transform:translate(-50%,-50%);" +
                        "background:radial-gradient(circle,rgba(255,240,246,.95) 0%,rgba(255,120,150,.62) 40%,rgba(200,20,40,0) 76%);"
                );
                T(avHit, [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], 360, hit, "ease-out");

                // 5) 目标周围的粉红染色
                const shade = f.spawn(
                    stage,
                    "position:absolute;left:" + b.x + "px;top:" + b.y + "px;width:" + R * 3.2 + "px;height:" + R * 3.2 + "px;opacity:0;pointer-events:none;transform:translate(-50%,-50%);" +
                        "background:radial-gradient(circle,rgba(255,70,110,.34) 0%,rgba(160,10,40,.22) 40%,rgba(30,0,10,0) 72%);"
                );
                T(shade, [{ opacity: 0 }, { opacity: 1, offset: 0.24 }, { opacity: 0 }], 560, hit + 40, "ease-out");
            }

            // 全屏淡粉闪
            const tint = f.spawn(
                stage,
                "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 45%,rgba(255,90,130,.14) 0%,rgba(70,0,16,.34) 100%);"
            );
            T(tint, [{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 0 }], 560, 150, "ease-out");

            setTimeout(function () {
                try {
                    if (stage.parentNode) stage.parentNode.removeChild(stage);
                } catch (e) {}
            }, 2200);
        } catch (e) {}
    },
    strikeRender(fromPid, toPids, retry) {
        try {
            if (typeof document === "undefined" || !document.body) return;
            const f = lib.shuoyeHytzFx;
            const from = f.findPlayer(fromPid);
            const tos = [];
            const ids = Array.isArray(toPids) ? toPids : [toPids];
            for (let i = 0; i < ids.length; i++) {
                const p = f.findPlayer(ids[i]);
                if (p && p.node) tos.push(p);
            }
            if (!from || !from.node || !tos.length) {
                if ((retry || 0) < 2) {
                    setTimeout(function () {
                        try {
                            lib.shuoyeHytzFx.strikeRender(fromPid, toPids, (retry || 0) + 1);
                        } catch (e) {}
                    }, 200);
                }
                return;
            }
            if (f.animOff()) return;
            const low = f.lowPerf();
            const stage = f.stage(2147482000);
            // stage 是 body 的 layout 坐标系：屏幕缩放时尺寸要除掉缩放
            const stScale = stage._hytzStage && stage._hytzStage.scale > 0.01 ? stage._hytzStage.scale : 1;
            const fr = from.getBoundingClientRect();
            const a = f.centerOf(stage, fr);
            const T = function (el, frames, dur, delay, ease) {
                try {
                    el.animate(frames, { duration: dur, delay: delay || 0, easing: ease || "linear", fill: "both" });
                } catch (e) {}
            };

            // 轻微血色全局罩
            const tint = f.spawn(
                stage,
                "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,rgba(255,90,60,.16) 0%,rgba(30,0,0,.34) 100%);"
            );
            T(tint, [{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 0 }], 560, 0, "ease-out");

            for (let t = 0; t < tos.length; t++) {
                const target = tos[t];
                const tr = target.getBoundingClientRect();
                const b = f.centerOf(stage, tr);
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
                const len = Math.max(140, dist * 1.12 + 90);
                const R = Math.max(tr.width, tr.height) / stScale;

                // 1) 主刀光：自出手方扫向目标
                const main = f.blade({
                    len: len,
                    thick: Math.max(10, len * 0.075),
                    curve: len * 0.1,
                    glow: "#7a0f12",
                    color: "#d12020",
                    edge: "#ffb08e",
                    trail: 3,
                });
                stage.appendChild(main);
                main.style.left = (a.x + dx * 0.5) + "px";
                main.style.top = (a.y + dy * 0.5) + "px";
                const baseT = "translate(-50%,-50%) rotate(" + ang + "deg)";
                T(
                    main,
                    [
                        { opacity: 0, transform: baseT + " translate(-70px,0) scale(.55)" },
                        { opacity: 1, offset: 0.22, transform: baseT + " translate(-10px,0) scale(1)" },
                        { opacity: 0.92, offset: 0.55, transform: baseT + " translate(26px,0) scale(1.03)" },
                        { opacity: 0, transform: baseT + " translate(74px,0) scale(1.1)" },
                    ],
                    460,
                    0,
                    "cubic-bezier(.16,.8,.28,1)"
                );

                // 2) 副刀光：交叉一斩
                const cross = f.blade({
                    len: len * 0.78,
                    thick: Math.max(7, len * 0.05),
                    curve: -len * 0.085,
                    glow: "#5d080c",
                    color: "#a81818",
                    edge: "#ff8a66",
                    trail: 2,
                });
                stage.appendChild(cross);
                cross.style.left = (a.x + dx * 0.56) + "px";
                cross.style.top = (a.y + dy * 0.56) + "px";
                T(
                    cross,
                    [
                        { opacity: 0, transform: baseT + " rotate(26deg) scale(.5)" },
                        { opacity: 0.95, offset: 0.3, transform: baseT + " rotate(26deg) scale(1)" },
                        { opacity: 0, transform: baseT + " rotate(26deg) scale(1.12)" },
                    ],
                    420,
                    110,
                    "cubic-bezier(.16,.8,.28,1)"
                );

                // 3) 命中爆点 + 冲击环
                const hitDelay = 150;
                const burst = f.spawn(
                    stage,
                    "position:absolute;left:" +
                        b.x +
                        "px;top:" +
                        b.y +
                        "px;width:" +
                        R * 2.4 +
                        "px;height:" +
                        R * 2.4 +
                        "px;border-radius:50%;opacity:0;transform:translate(-50%,-50%);pointer-events:none;" +
                        "background:radial-gradient(circle,rgba(255,248,240,.96) 0%,rgba(255,140,100,.82) 18%,rgba(196,22,26,.45) 40%,rgba(40,0,0,0) 70%);"
                );
                T(
                    burst,
                    [
                        { opacity: 0, transform: "translate(-50%,-50%) scale(.14)" },
                        { opacity: 1, offset: 0.24, transform: "translate(-50%,-50%) scale(1)" },
                        { opacity: 0, transform: "translate(-50%,-50%) scale(1.32)" },
                    ],
                    480,
                    hitDelay,
                    "cubic-bezier(.12,.76,.24,1)"
                );
                const ringDefs = [
                    { size: R * 2.5, color: "#ff6a4a", dur: 520, delay: hitDelay + 30, bw: 4 },
                    { size: R * 1.7, color: "#ffd0b0", dur: 420, delay: hitDelay + 130, bw: 2 },
                ];
                for (let i = 0; i < ringDefs.length; i++) {
                    const rd = ringDefs[i];
                    const el = f.spawn(
                        stage,
                        "position:absolute;left:" +
                            b.x +
                            "px;top:" +
                            b.y +
                            "px;width:" +
                            rd.size +
                            "px;height:" +
                            rd.size +
                            "px;border-radius:50%;box-sizing:border-box;opacity:0;pointer-events:none;" +
                            "border:" +
                            rd.bw +
                            "px solid " +
                            rd.color +
                            ";box-shadow:0 0 14px " +
                            rd.color +
                            ",inset 0 0 10px " +
                            rd.color +
                            ";"
                    );
                    T(
                        el,
                        [
                            { opacity: 0, transform: "translate(-50%,-50%) scale(.2)" },
                            { opacity: 0.95, offset: 0.16, transform: "translate(-50%,-50%) scale(.5)" },
                            { opacity: 0, transform: "translate(-50%,-50%) scale(1)" },
                        ],
                        rd.dur,
                        rd.delay,
                        "cubic-bezier(.14,.78,.24,1)"
                    );
                }

                // 4) 飞溅余烬
                const emberN = low ? 5 : 14;
                for (let i = 0; i < emberN; i++) {
                    const sz = 2 + Math.random() * 3.6;
                    const ea = Math.random() * Math.PI * 2;
                    const ed = R * (0.5 + Math.random() * 1.2);
                    const el = f.spawn(
                        stage,
                        "position:absolute;left:" +
                            b.x +
                            "px;top:" +
                            b.y +
                            "px;width:" +
                            sz +
                            "px;height:" +
                            sz +
                            "px;border-radius:50%;background:#ffb070;box-shadow:0 0 7px #ff5a2a;opacity:0;pointer-events:none;"
                    );
                    T(
                        el,
                        [
                            { opacity: 0, transform: "translate(-50%,-50%) scale(.6)" },
                            { opacity: 1, offset: 0.2, transform: "translate(calc(-50% + " + Math.cos(ea) * ed * 0.3 + "px),calc(-50% + " + Math.sin(ea) * ed * 0.3 + "px)) scale(1)" },
                            { opacity: 0, transform: "translate(calc(-50% + " + Math.cos(ea) * ed + "px),calc(-50% + " + Math.sin(ea) * ed * 0.8 + "px)) scale(.3)" },
                        ],
                        520 + Math.random() * 380,
                        hitDelay + Math.random() * 120,
                        "cubic-bezier(.14,.8,.28,1)"
                    );
                }

                // 5) 目标头像：红闪 + 抖动
                try {
                    const av = target.node && target.node.avatar;
                    if (av && av.animate) {
                        av.animate(
                            [
                                { transform: "translate(0px,0px) scale(1)" },
                                { transform: "translate(-5px,2px) scale(1.03)", offset: 0.22 },
                                { transform: "translate(4px,-3px) scale(1.01)", offset: 0.5 },
                                { transform: "translate(-2px,1px) scale(1)", offset: 0.75 },
                                { transform: "translate(0px,0px) scale(1)" },
                            ],
                            { duration: 380, delay: hitDelay, easing: "ease-out" }
                        );
                    }
                } catch (e) {}
                const avHit = f.spawn(
                    stage,
                    "position:absolute;left:" +
                        b.x +
                        "px;top:" +
                        b.y +
                        "px;width:" +
                        tr.width / stScale +
                        "px;height:" +
                        tr.height / stScale +
                        "px;opacity:0;pointer-events:none;transform:translate(-50%,-50%);" +
                        "background:radial-gradient(circle,rgba(255,236,224,.9) 0%,rgba(255,110,80,.55) 45%,rgba(180,20,20,0) 78%);"
                );
                T(avHit, [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }], 380, hitDelay, "ease-out");
            }

            setTimeout(function () {
                try {
                    if (stage.parentNode) stage.parentNode.removeChild(stage);
                } catch (e) {}
            }, 1500);
        } catch (e) {}
    },
};

// ============================================================================
// 三、角色 / 技能 / 翻译 / 简介 / 称号 / 换肤
// ============================================================================
const characters = {
    //#noname-kit-begin character:shuoye_hunyuantianzun
    // 【混元天尊】赛尔号 · 称号「时空怪盗」 · 男 · 蜀 · 体力 4/4 · 初始护甲 0 · 评级 SS（朔夜无评级字段，仅作设计记录）
    shuoye_hunyuantianzun: {
        sex: "male",
        hp: 4,
        maxHp: 4,
        hujia: 0,
        group: "shu",
        skills: [
            "shuoye_hytz_huangshen",
            "shuoye_hytz_duoshi",
            "shuoye_hytz_shenqi",
            // 辛陨落后：每回合限一次，使用牌指定其他角色时可对其发动【堕世】
            "shuoye_xin_fallen",
            "shuoye_xin_fallen_after",
        ],
        img: "extension/朔夜/image/shuoye_hunyuantianzun.jpg",
        trashBin: [],
    },
    //#noname-kit-end character:shuoye_hunyuantianzun
};

const skills = {
    //#noname-kit-begin skill:shuoye_hytz_huangshen
    // 荒神：游戏开始时获得【辛】；获得或失去【辛】后判定，若为黑可令一名角色调离一轮
    shuoye_hytz_huangshen: {
        trigger: { global: "gameStart" },
        forced: true,
        group: ["shuoye_hytz_diaoli_timer"],
        async content(event, trigger, player) {
            if (!player.hasSkill("shuoye_hytz_huangshen")) return;
            await lib.shuoyeHytz.gainXin(player);
            await lib.shuoyeHytz.huangshenJudge(player);
        },
    },
    //#noname-kit-end skill:shuoye_hytz_huangshen
    //#noname-kit-begin skill:shuoye_hytz_duoshi
    // 堕世：一名角色每轮首次（累计）失去牌数大于其体力上限时，可令其本轮不可再获得牌，并对其使用一张牌；
    //       若此牌未造成伤害，令其弃置除手牌外区域内所有牌
    shuoye_hytz_duoshi: {
        trigger: { global: "loseAfter" },
        logTarget: "player",
        filter(event, player) {
            const target = event.player;
            if (!target || !target.isIn || !target.isIn() || target.isDead()) return false;
            // 【堕世】不影响自己：天尊自己失去牌不触发
            if (target == player) return false;
            if (!player.isIn() || player.isDead()) return false;
            if (!Array.isArray(event.cards) || !event.cards.length) return false;
            if (lib.shuoyeHytz.duoshiUsed(target)) return false;
            return lib.shuoyeHytz.lostThisRound(target) > target.maxHp;
        },
        async cost(event, trigger, player) {
            const target = trigger.player;
            // 无论玩家选不选发动，本轮“首次超过体力上限”的触发时机已经用掉，
            // 否则取消后同轮每次失去牌都会反复弹确认
            lib.shuoyeHytz.markDuoshiUsed(target);
            let want = false;
            try {
                want = !!(target && target.isIn() && !target.isDead() && get.attitude(player, target) < 0);
            } catch (e) {}
            event.result = await player
                .chooseBool("###堕世###令" + get.translation(target) + "本轮不可再获得牌，并对其使用一张牌；若此牌未造成伤害，令其弃置除手牌外区域内所有牌。")
                .set("shuoyeHytzWant", want)
                // 联机：ai 函数会下发到客机，不能闭包引用外层变量；改从事件属性读
                .set("ai", function () {
                    return !!get.event().shuoyeHytzWant;
                })
                .forResult();
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            if (!target || !target.isIn() || target.isDead()) return;
            lib.shuoyeHytz.markDuoshiUsed(target);
            // 1) 本轮不可再获得牌
            try {
                target.addTempSkill("shuoye_hytz_nogain", "roundStart");
                target.markSkill("shuoye_hytz_nogain");
            } catch (e) {}
            game.log(player, "的", "#g堕世", "令", target, "本轮不可再获得牌");
            // 2) 对其使用一张牌
            if (!player.isIn() || player.isDead() || !target.isIn() || target.isDead()) return;
            let hasCard = false;
            const myCards = player.getCards("he");
            for (let i = 0; i < myCards.length; i++) {
                try {
                    if (player.canUse(myCards[i], target, false)) {
                        hasCard = true;
                        break;
                    }
                } catch (e) {}
            }
            if (!hasCard) return;
            const result = await player
                .chooseCard({
                    prompt: "堕世：选择一张牌对" + get.translation(target) + "使用",
                    position: "he",
                    filterCard(card, player2) {
                        try {
                            const tg = get.event().shuoyeHytzTarget;
                            if (!tg || !tg.isIn || !tg.isIn() || tg.isDead()) return false;
                            return player2.canUse(card, tg, false);
                        } catch (e) {
                            return false;
                        }
                    },
                    ai(card) {
                        try {
                            const me = get.player();
                            const tg = get.event().shuoyeHytzTarget;
                            if (!tg) return 0;
                            return Math.max(0, get.effect(tg, card, me, me));
                        } catch (e) {
                            return 0;
                        }
                    },
                })
                .set("shuoyeHytzTarget", target)
                .forResult();
            if (!result || !result.bool || !result.cards || !result.cards.length) return;
            if (!target.isIn() || target.isDead() || !player.isIn() || player.isDead()) return;
            const card = result.cards[0];
            const before = player.getHistory("sourceDamage").length;
            try {
                // 只有【堕世】对其用牌时才播特效（平时用牌不出特效）
                lib.shuoyeHytzFx.strike(player, [target]);
            } catch (e) {}
            const useNext = player.useCard({ card: card, targets: [target], addCount: false, noai: true, shuoyeHytzDuoshi: true });
            await useNext;
            if (!target.isIn() || target.isDead()) return;
            // 3) 若此牌未造成伤害
            let dealt = false;
            try {
                const after = player.getHistory("sourceDamage").slice(before);
                for (let i = 0; i < after.length; i++) {
                    const evt = after[i];
                    if (!evt) continue;
                    if (evt.card === useNext.card) {
                        dealt = true;
                        break;
                    }
                    try {
                        if (evt.getParent("useCard") === useNext) {
                            dealt = true;
                            break;
                        }
                    } catch (e) {}
                }
            } catch (e) {}
            if (dealt) return;
            if (!target.isIn() || target.isDead()) return;
            const cards = target.getCards("ej");
            if (cards.length) {
                game.log(player, "的", "#g堕世", "令", target, "弃置除手牌外区域内的所有牌");
                await target.discard(cards).set("discarder", player);
            }
        },
    },
    //#noname-kit-end skill:shuoye_hytz_duoshi
    //#noname-kit-begin skill:shuoye_hytz_shenqi
    // 神泣：锁定技，你受到伤害大于 1 的部分改为体力流失
    shuoye_hytz_shenqi: {
        forced: true,
        locked: true,
        trigger: { player: ["damageBegin4", "damageEnd"] },
        filter(event, player, name) {
            if (name == "damageBegin4") {
                return player.isIn() && !event.unreal && Number(event.num) > 1;
            }
            return player.isIn() && Number(event.shuoye_hytz_shenqi_excess) > 0;
        },
        async content(event, trigger, player) {
            if (event.triggername == "damageBegin4") {
                const excess = Number(trigger.num) - 1;
                if (!(excess > 0)) return;
                trigger.num = 1;
                trigger.shuoye_hytz_shenqi_excess = excess;
                game.log(player, "的", "#g神泣", "将", "#y" + get.cnNumber(excess), "点伤害改为体力流失");
                return;
            }
            const excess = Number(trigger.shuoye_hytz_shenqi_excess) || 0;
            trigger.shuoye_hytz_shenqi_excess = 0;
            if (excess > 0) await player.loseHp(excess);
        },
    },
    //#noname-kit-end skill:shuoye_hytz_shenqi
    //#noname-kit-begin skill:shuoye_xin
    // 辛（副将 4/4）
    shuoye_xin: {
        mark: true,
        marktext: "辛",
        // 副将，视为持恒技：不会被其他技能“失效”（封印/白板等）；辛的状态与血条也不依赖 hasSkill
        persevereSkill: true,
        // 副将/标记，不进武将技能描述列表（只看头顶「辛」标记）
        nopop: true,
        intro: {
            name: "辛",
            markcount(storage, player) {
                return Math.max(0, lib.shuoyeHytz.xinHp(player));
            },
            content(storage, player) {
                return (
                    "体力 " +
                    lib.shuoyeHytz.xinHp(player) +
                    "/" +
                    (lib.shuoyeHytz.xinMax(player) || 4) +
                    "。替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合使用牌可发动一次【堕世】。"
                );
            },
            mark(dialog, storage, player) {
                try {
                    const src = (lib.assetURL || "") + "extension/朔夜/image/shuoye_hunyuantianzun_xin.png";
                    dialog.add('<div style="width:150px;height:150px;margin:0 auto;border-radius:8px;background:url(' + src + ') center/cover no-repeat;"></div>');
                    dialog.addText("辛");
                    dialog.addText("副将 4/4，替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合使用牌可发动一次【堕世】。");
                    dialog.addText("当前体力：" + lib.shuoyeHytz.xinHp(player) + "/" + (lib.shuoyeHytz.xinMax(player) || 4));
                } catch (e) {}
            },
        },
        init(player) {
            try {
                lib.shuoyeHytzFx.ensureXinDotsWrap(player);
            } catch (e) {}
        },
        onremove(player) {
            try {
                lib.shuoyeHytzFx.clearXinDots(player);
            } catch (e) {}
        },
        group: ["shuoye_xin_take", "shuoye_xin_alive", "shuoye_xin_dead", "shuoye_xin_keep"],
    },
    //#noname-kit-end skill:shuoye_xin
    //#noname-kit-begin skill:shuoye_xin_take
    // 辛：替天尊承担体力流失与非卡牌伤害（不溢出）
    shuoye_xin_take: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: ["damageBegin3", "loseHpBegin"] },
        filter(event, player) {
            if (!(Number(event.num) > 0)) return false;
            if (!lib.shuoyeHytz.hasXin(player)) return false;
            // 只承担「非卡牌伤害」与「体力流失」：由牌造成的伤害不由辛承担
            if (event.name == "damage" && event.card) return false;
            return true;
        },
        async content(event, trigger, player) {
            await lib.shuoyeHytz.absorb(player, trigger);
        },
    },
    //#noname-kit-end skill:shuoye_xin_take
    //#noname-kit-begin skill:shuoye_xin_alive
    // 辛存活：天尊出杀数 / 摸牌阶段摸牌数 +1
    shuoye_xin_alive: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: "phaseDrawBegin2" },
        filter(event, player) {
            if (event.numFixed) return false;
            return lib.shuoyeHytz.hasXin(player);
        },
        async content(event, trigger, player) {
            trigger.num += 1;
            game.log(player, "的副将", "#y辛", "令摸牌阶段的摸牌数+1");
        },
        mod: {
            cardUsable(card, player, num) {
                if (card && card.name == "sha" && lib.shuoyeHytz.hasXin(player)) return num + 1;
            },
            maxHandcard(player, num) {
                if (lib.shuoyeHytz.hasXin(player)) return num + 1;
            },
        },
    },
    //#noname-kit-end skill:shuoye_xin_alive
    //#noname-kit-begin skill:shuoye_xin_dead
    // 辛死亡：天尊免疫体力流失，造成的伤害 +1
    shuoye_xin_dead: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: "loseHpBegin", source: "damageBegin1" },
        filter(event, player, name) {
            if (!lib.shuoyeHytz.isXinDead(player)) return false;
            if (lib.shuoyeHytz.hasXin(player)) return false;
            return Number(event.num) > 0;
        },
        async content(event, trigger, player) {
            if (trigger.name == "loseHp") {
                trigger.num = 0;
                game.log(player, "免疫了体力流失");
                return;
            }
            trigger.num = (Number(trigger.num) || 0) + 1;
            game.log(player, "的", "#g辛", "令此伤害+1");
        },
    },
    //#noname-kit-end skill:shuoye_xin_dead
    //#noname-kit-begin skill:shuoye_xin_keep
    // 失去辛后的六翼状态常驻自检（换皮 + 六翼；客机重连/漏广播时补一次）
    shuoye_xin_keep: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: "phaseBegin" },
        filter(event, player) {
            return lib.shuoyeHytz.isXinDead(player);
        },
        async content(event, trigger, player) {
            try {
                player.changeSkin({ characterName: "shuoye_hunyuantianzun" }, "shuoye_hunyuantianzun_lostxin");
            } catch (e) {}
            try {
                lib.shuoyeHytzFx.wingsOn(player);
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_xin_keep
    //#noname-kit-begin skill:shuoye_xin_fallen
    // 辛陨落后：每回合限一次，天尊使用牌指定其他角色为目标时，可对其发动【堕世】
    // （令其本轮不可再获得牌；此牌未对其造成伤害则令其弃置除手牌外区域内的所有牌）
    shuoye_xin_fallen: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        trigger: { player: "useCard" },
        filter(event, player) {
            if (!lib.shuoyeHytz.isXinDead(player)) return false;
            // 每回合限一次（用当前回合序号记录，不依赖 usable）
            if (player.storage && player.storage.shuoye_hytz_fallen_turn === game.phaseNumber) return false;
            const ts = event.targets;
            if (!Array.isArray(ts)) return false;
            for (let i = 0; i < ts.length; i++) {
                const t = ts[i];
                if (t && t != player && typeof t.isIn == "function" && t.isIn() && !t.isDead()) return true;
            }
            return false;
        },
        prompt: "是否发动【堕世】？",
        prompt2: "选择你使用牌的一名目标：令其本轮不可再获得牌；若此牌未对其造成伤害，令其弃置除手牌外区域内的所有牌。",
        check(event, player) {
            try {
                const ts = event.targets || [];
                for (let i = 0; i < ts.length; i++) {
                    const t = ts[i];
                    if (t && t != player && typeof t.isIn == "function" && t.isIn() && !t.isDead()) {
                        if (get.attitude(player, t) < 0) return true;
                    }
                }
            } catch (e) {}
            return false;
        },
        async content(event, trigger, player) {
            if (!lib.shuoyeHytz.isXinDead(player)) return;
            const list = [];
            const ts = trigger.targets || [];
            for (let i = 0; i < ts.length; i++) {
                const t = ts[i];
                if (t && t != player && typeof t.isIn == "function" && t.isIn() && !t.isDead()) list.push(t);
            }
            if (!list.length) return;
            try {
                if (!player.storage) player.storage = {};
                player.storage.shuoye_hytz_fallen_turn = game.phaseNumber;
            } catch (e) {}
            let target = list[0];
            if (list.length > 1) {
                const res = await player
                    .chooseTarget({
                        prompt: "堕世：选择一名目标",
                        filterTarget(card, player2, t) {
                            // 联机：filterTarget 会被下发到客机，不引用外层变量；用 playerid 匹配（参照虚式茈写法）
                            const evt = get.event();
                            const ids = evt && evt.shuoyeHytzFallenIds;
                            return !!(t && Array.isArray(ids) && ids.includes(t.playerid));
                        },
                        ai(t) {
                            try {
                                return -get.attitude(get.player(), t);
                            } catch (e) {
                                return 0;
                            }
                        },
                    })
                    .set(
                        "shuoyeHytzFallenIds",
                        list.map((t) => t.playerid)
                    )
                    .forResult();
                if (!res || !res.bool || !res.targets || !res.targets.length) return;
                target = res.targets[0];
            }
            try {
                target.addTempSkill("shuoye_hytz_nogain", "roundStart");
                target.markSkill("shuoye_hytz_nogain");
            } catch (e) {}
            game.log(player, "的", "#g堕世", "令", target, "本轮不可再获得牌");
            // 记到本次 useCard 事件上，等结算完（useCardAfter）再判定是否对该目标造成过伤害
            try {
                trigger.shuoye_hytz_fallen = {
                    target: target,
                    before: player.getHistory("sourceDamage").length,
                };
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_xin_fallen
    //#noname-kit-begin skill:shuoye_xin_fallen_after
    // 上面附带堕世的后续：这张牌结算后若未对该目标造成伤害，弃置其除手牌外区域内所有牌
    shuoye_xin_fallen_after: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: "useCardAfter" },
        filter(event, player) {
            return !!(event.shuoye_hytz_fallen && event.shuoye_hytz_fallen.target);
        },
        async content(event, trigger, player) {
            const data = trigger.shuoye_hytz_fallen;
            if (!data) return;
            delete trigger.shuoye_hytz_fallen;
            const target = data.target;
            if (!target || typeof target.isIn != "function" || !target.isIn() || target.isDead()) return;
            let dealt = false;
            try {
                const list = player.getHistory("sourceDamage");
                for (let i = Math.max(0, Number(data.before) || 0); i < list.length; i++) {
                    const evt = list[i];
                    if (!evt || evt.player !== target) continue;
                    let fromThis = evt.card === trigger.card;
                    if (!fromThis) {
                        try {
                            fromThis = evt.getParent && evt.getParent("useCard") === trigger;
                        } catch (e) {}
                    }
                    if (fromThis) {
                        dealt = true;
                        break;
                    }
                }
            } catch (e) {}
            if (dealt) return;
            const cards = target.getCards("ej");
            if (cards.length) {
                game.log(player, "的", "#g堕世", "令", target, "弃置除手牌外区域内的所有牌");
                await target.discard(cards).set("discarder", player);
            }
        },
    },
    //#noname-kit-end skill:shuoye_xin_fallen_after
    //#noname-kit-begin skill:shuoye_hytz_nogain
    // 堕世的「本轮不可再获得牌」（含摸牌）
    shuoye_hytz_nogain: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        mark: true,
        marktext: "禁",
        intro: {
            name: "堕世",
            content: "本轮不可再获得牌。",
        },
        trigger: { player: ["drawBegin", "gainBegin"] },
        filter(event, player) {
            return true;
        },
        async content(event, trigger, player) {
            if (trigger.name == "draw") {
                trigger.num = 0;
                game.log(player, "因", "#g堕世", "本轮不可再获得牌，无法摸牌");
                return;
            }
            trigger.finish();
            game.log(player, "因", "#g堕世", "本轮不可再获得牌");
        },
        ai: { nogain: true },
    },
    //#noname-kit-end skill:shuoye_hytz_nogain
    //#noname-kit-begin skill:shuoye_hytz_diaoli_timer
    // 调离倒计时（荒神附带）：任一角色回合开始时，被调离者剩余回合 -1，到 0 回场
    shuoye_hytz_diaoli_timer: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        forceDie: true,
        forceOut: true,
        trigger: { global: "phaseBegin" },
        filter(event, player) {
            return lib.shuoyeHytz.diaoliTargets().length > 0;
        },
        async content(event, trigger, player) {
            await lib.shuoyeHytz.tickDiaoli();
        },
    },
    //#noname-kit-end skill:shuoye_hytz_diaoli_timer
    //#noname-kit-begin skill:shuoye_hytz_diaoli
    // 荒神的「调离一轮」：目标移出游戏到本轮结束（不能成为目标、跳过其回合、技能不发动）
    shuoye_hytz_diaoli: {
        charlotte: true,
        nopop: true,
        popup: false,
        silent: true,
        forced: true,
        forceOut: true,
        forceDie: true,
        // 开局被调离时：发初始手牌阶段不能 out()（会导致所有人没初始手牌），
        // 等发牌结束(gameDrawEnd) / 进入第一阶段(phaseBefore)时再补做“移出游戏”
        trigger: { global: ["gameDrawEnd", "phaseBefore"] },
        filter(event, player, triggerName) {
            if (!(player.storage && player.storage.shuoye_hytz_diaoli_pending)) return false;
            // 联机：发完初始手牌后还有换手气卡流程(replaceHandcardsOL)，等进入第一个回合(phaseBefore)再移出游戏。
            // 注意 filter 的第三个参数才是触发时机名（第二个 event 是触发它的 gameDraw 事件本身）
            if (triggerName === "gameDrawEnd" && typeof _status !== "undefined" && _status && _status.connectMode) return false;
            return true;
        },
        async content(event, trigger, player) {
            lib.shuoyeHytz.doDiaoliOut(player);
        },
        mark: true,
        marktext: "离",
        intro: {
            name: "调离",
            content(storage, player) {
                let left = 0;
                try {
                    left = Number(player.storage && player.storage.shuoye_hytz_diaoli_left) || 0;
                } catch (e) {}
                return "调离中：剩余 " + left + " 回合（每经过一个角色回合 -1）。期间移出游戏，不能成为目标、其回合被跳过、技能不发动；到 0 后的下一个回合开始时回到游戏。";
            },
        },
        onremove(player) {
            try {
                // 条件写错（!player.isOut()）时永远不触发，导致客机残留 out 类；被调离者正是 out 状态
                if (player && player.isOut && player.isOut()) {
                    game.broadcastAll(function (p) {
                        try {
                            if (p && p.classList) p.classList.remove("out");
                        } catch (e) {}
                    }, player);
                }
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_hytz_diaoli
};

const translates = {
    //#noname-kit-begin translate:shuoye_hunyuantianzun
    shuoye_hunyuantianzun: "混元天尊",
    shuoye_hunyuantianzun_xin: "辛",
    //#noname-kit-end translate:shuoye_hunyuantianzun
    //#noname-kit-begin translate:shuoye_hytz_huangshen
    shuoye_hytz_huangshen: "荒神",
    shuoye_hytz_huangshen_info: `游戏开始时你获得${get.poptip("shuoye_xin")}。你获得或失去${get.poptip("shuoye_xin")}后进行判定，若为黑可令一名角色调离一轮。`,
    //#noname-kit-end translate:shuoye_hytz_huangshen
    //#noname-kit-begin translate:shuoye_hytz_duoshi
    shuoye_hytz_duoshi: "堕世",
    shuoye_hytz_duoshi_info: "一名角色每轮首次失去牌数大于其体力上限时，你可令其本轮不可再获得牌，并对其使用一张牌，若此牌未造成伤害，令其弃置除手牌外区域内所有牌。",
    //#noname-kit-end translate:shuoye_hytz_duoshi
    //#noname-kit-begin translate:shuoye_hytz_shenqi
    shuoye_hytz_shenqi: "神泣",
    shuoye_hytz_shenqi_info: "锁定技，你受到伤害大于1部分改为体力流失。",
    //#noname-kit-end translate:shuoye_hytz_shenqi
    //#noname-kit-begin translate:shuoye_xin
    shuoye_xin: "辛",
    shuoye_xin_info: "副将4/4，替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合使用牌可发动一次【堕世】。",
    //#noname-kit-end translate:shuoye_xin
    shuoye_xin_take: "辛·承伤",
    shuoye_xin_alive: "辛·存活",
    shuoye_xin_dead: "辛·陨落",
    shuoye_xin_keep: "辛·常驻",
    shuoye_xin_fallen: "辛·堕世",
    shuoye_xin_fallen_after: "辛·堕世后续",
    //#noname-kit-begin translate:shuoye_hytz_nogain
    shuoye_hytz_nogain: "堕世",
    shuoye_hytz_nogain_info: "本轮不可再获得牌。",
    //#noname-kit-end translate:shuoye_hytz_nogain
    //#noname-kit-begin translate:shuoye_hytz_diaoli_timer
    shuoye_hytz_diaoli_timer: "调离倒计时",
    shuoye_hytz_diaoli_timer_info: "被调离者每经过一个角色回合，剩余回合 -1；到 0 后回到游戏。",
    //#noname-kit-end translate:shuoye_hytz_diaoli_timer
    //#noname-kit-begin translate:shuoye_hytz_diaoli
    shuoye_hytz_diaoli: "调离",
    shuoye_hytz_diaoli_info: "调离中：每经过一个角色回合，剩余回合 -1；期间移出游戏，不能成为目标、其回合被跳过、技能不发动；到 0 后回到游戏。",
    //#noname-kit-end translate:shuoye_hytz_diaoli
};

const intros = {
    shuoye_hunyuantianzun: "为了追逐力量，不惜一切代价",
};

const titles = {
    shuoye_hunyuantianzun: "时空怪盗",
};

const substitutes = {
    shuoye_hunyuantianzun: [["shuoye_hunyuantianzun_lostxin", ["ext:朔夜/image/shuoye_hunyuantianzun_lostxin.png"]]],
};

export { characters, skills, translates, intros, titles, substitutes };
