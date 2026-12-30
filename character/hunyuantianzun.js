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
        lib.shuoyeRememberSeat(player, "shuoye_xin", state);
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
    applyDiaoliState(seat, state) {
        if (!seat) return;
        if (!state) {
            delete seat.storage.shuoye_hytz_diaoli_left;
            delete seat.storage.shuoye_hytz_diaoli_pending;
            seat.classList.remove("out");
            return;
        }
        seat.storage.shuoye_hytz_diaoli_left = state[0];
        if (state[1]) seat.storage.shuoye_hytz_diaoli_pending = true;
        else {
            delete seat.storage.shuoye_hytz_diaoli_pending;
            seat.classList.add("out");
        }
        seat.skills.add("shuoye_hytz_diaoli");
        seat.markSkill("shuoye_hytz_diaoli", null, null, true);
    },
    syncDiaoli(target, clear = false) {
        const state = clear ? null : [target.storage.shuoye_hytz_diaoli_left, !!target.storage.shuoye_hytz_diaoli_pending];
        if (clear) lib.shuoyeHytz.applyDiaoliState(target, null);
        if (game.online) return;
        if (_status.connectMode && _status.postReconnect && target.playerid) {
            const data = _status.postReconnect.shuoyeDiaoli ??= [
                function (rows) {
                    // reinit 还原牌局前调用此函数。只在客机建座后补状态，不重放判定。
                    queueMicrotask(() => {
                        for (const [id, status] of Object.entries(rows)) {
                            lib.shuoyeHytz.applyDiaoliState(lib.playerOL?.[id], status);
                        }
                    });
                },
                {},
            ];
            if (clear) delete data[1][target.playerid];
            else data[1][target.playerid] = state;
            if (!Object.keys(data[1]).length) delete _status.postReconnect.shuoyeDiaoli;
        }
        game.broadcast(function (seat, status) {
            lib.shuoyeHytz.applyDiaoliState(seat, status);
        }, target, state);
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
        if (target.storage?.shuoye_hytz_diaoli_pending) lib.shuoyeHytz.syncDiaoli(target);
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
            lib.shuoyeHytz.syncDiaoli(target);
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
            target.removeSkill("shuoye_hytz_diaoli");
        } catch (e) {}
    },
    // 每个角色回合开始时，给被调离者倒计时 -1
    async tickDiaoli(target) {
        const list = target ? [target] : lib.shuoyeHytz.diaoliTargets();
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
                lib.shuoyeHytz.syncDiaoli(t);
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
    // 与 canUse(card, target, false) 一样不计距离和次数，但要把选牌事件传给用牌限制。
    canUseDuoshi(card, player, target, choice) {
        try {
            const info = get.info(card);
            if (!info || (info.multicheck && !info.multicheck(card, player))) return false;
            return lib.filter.cardEnabled(card, player, choice) && lib.filter.targetEnabled(card, player, target);
        } catch (error) {
            // 单张牌的扩展限制报错时不放行这张牌，也不打断其余牌的选择。
            console.warn("【堕世】检查用牌条件失败", error);
            return false;
        }
    },
    // 两种堕世共用禁牌处理。虚界只免疫禁牌，后面的用牌、未造成伤害时弃置装备照常结算。
    applyDuoshiBan(player, target) {
        if (lib.shuoyeWj?.isXujie?.(target)) {
            game.log(target, "的", "#g【虚界技】", "免疫了", "#g【堕世】", "的禁牌效果");
            return;
        }
        target.addTempSkill("shuoye_hytz_nogain", "roundStart");
        target.markSkill("shuoye_hytz_nogain");
        game.log(player, "的", "#g堕世", "令", target, "本轮不可再获得牌");
    },
};

// ============================================================================
// 二、特效模块（lib.shuoyeHytzFx）
// ============================================================================
lib.shuoyeHytzFx = {
    NS: "http://www.w3.org/2000/svg",

    findPlayer(pid) {
        if (pid && pid.node) return pid; // 单机尚未分配 playerid 时直接使用本地座位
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
            if (!player) return;
            game.broadcastAll(function (pid) {
                try {
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.awakenRender) lib.shuoyeHytzFx.awakenRender(pid);
                } catch (e) {}
            }, player.playerid ?? player);
            try {
                if (typeof player.changeSkin == "function") player.changeSkin({ characterName: "shuoye_hunyuantianzun" }, "shuoye_hunyuantianzun_lostxin");
            } catch (e) {}
        } catch (e) {}
    },
    awakenRender(pid) {
        lib.shuoyeHytzFx.wingsRender(pid, 0, true);
    },
    // 重连时主机已换过肤，changeSkin 不再广播；客机只恢复自己的立绘与常驻层。
    restoreFallen(player) {
        if (!player) return;
        const name = "shuoye_hunyuantianzun";
        const second = player.name2 === name;
        if (!second && player.name !== name && player.name1 !== name) return;
        const key = second ? "name2" : "name";
        const skin = lib.shuoyeHytz.SKIN_LOST;
        try {
            const avatar = second ? player.node.avatar2 : player.node.avatar;
            if (avatar && player.skin[key] !== skin) {
                avatar.setBackgroundImage("extension/朔夜/image/" + skin + ".png");
                player.tempname.remove(player.skin[key]);
                player.tempname.add(skin);
                player.skin[key] = skin;
            }
        } catch (e) {}
        try {
            lib.shuoyeHytzFx.wingsRender(player);
        } catch (e) {}
    },
    // 【时空怪盗】三对黑翼与红环，末端喷出猩红焰流。
    wingsRender(pid, retry = 0, awaken = false) {
        const f = lib.shuoyeHytzFx;
        if (typeof document === "undefined") return;
        const player = f.findPlayer(pid);
        if (!player?.node?.avatar) {
            if (retry < 3) setTimeout(() => f.wingsRender(pid, retry + 1, awaken), 250);
            return;
        }
        if (player.querySelector(".shuoye-hytz-wings")) return;
        const layer = f.spawn(player, "position:absolute;inset:0;overflow:visible;pointer-events:none;z-index:1;", "shuoye-hytz-wings");
        layer.setAttribute("aria-hidden", "true");
        const still = f.animOff() || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const low = f.lowPerf();
        for (const sign of [-1, 1]) {
            const anchor = f.spawn(layer, "position:absolute;top:-28%;height:158%;width:120%;pointer-events:none;" +
                (sign > 0 ? "left:82%;" : "right:82%;transform:scaleX(-1);"));
            const side = f.spawn(anchor, "position:absolute;inset:0;transform-origin:10% 50%;pointer-events:none;");
            // 黑色翼骨连接红环，焰流沿各自翼轴向外散开。用固定轮廓，避免逐帧随机抖动。
            const plume = (y, angle, length, index) => {
                // 翼根至翼尖共用下垂曲线，红环、翼骨和每缕尾焰跟随同一条弧。
                const drop = [36, 26, 22][index];
                const bend = x => drop * (Math.max(0, x) / 120) ** 2.8;
                const wisps = [];
                for (let n = 0; n < (low ? 6 : 15); n++) {
                    const v = n * 17 + index * 23 + sign * 3;
                    const start = 42 + (n * 11 % 34);
                    const end = 113 + Math.round(22 * Math.sin(v));
                    const base = 6 + 10 * Math.sin(n * 2.3);
                    const drift = 8 * Math.cos(v * .7);
                    const hue = ["#700614","#c20b19","#f01921","#a10919"][n%4];
                    const y0 = base + bend(start), y1 = base + drift + bend(end);
                    const mid = (start + end) / 2;
                    const yc = 2 * (base + bend(mid) + drift*.4) - (y0 + y1)/2;
                    wisps.push(`<path d="M${start} ${y0} Q${mid} ${yc} ${end} ${y1} Q${mid} ${yc+2} ${start} ${y0+2.7}Z" fill="${hue}" opacity=".82"/>`);
                }
                // 每条色带上下缘用二次曲线插值，避免翼面拉直。
                const band = (color, points) => {
                    const [x0,y0] = points[0];
                    let d = `M${x0} ${y0+bend(x0)}`;
                    for (let i=1; i<=points.length; i++) {
                        const [x,y] = points[i % points.length];
                        const [u,v] = points[i-1];
                        const m = (x+u)/2;
                        const ctrl = (y+v)/2 + 2*bend(m) - (bend(x)+bend(u))/2;
                        d += `Q${m} ${ctrl} ${x} ${y+bend(x)}`;
                    }
                    return `<path fill="${color}" d="${d}Z"/>`;
                };
                return `<g transform="translate(0 ${y})"><g class="hytz-hinge"><g transform="rotate(${angle}) scale(${length} 1)">
                    ${band("#170f17",[[-6,-6],[25,-11],[41,-15],[93,-8],[64,4],[31,10],[-6,4]])}
                    ${band("#2b171c",[[-5,-6],[33,-10],[27,-6],[70,-11],[42,5],[14,4]])}
                    ${band("#08090f",[[0,-1],[46,-13],[82,-8],[36,6],[17,5]])}
                    <g class="hytz-fire" style="transform-origin:32px ${bend(32)+2}px">
                        ${wisps.join("")}
                        ${band("#970914",[[28,10],[46,-3],[89,-8],[84,-5],[123,-5],[106,0],[127,3],[96,6],[102,9],[68,10],[90,16],[48,14]])}
                        ${band("#e8111c",[[29,9],[45,0],[77,-5],[69,-2],[117,-4],[102,0],[119,1],[86,4],[92,6],[65,8],[76,13],[44,11]])}
                        ${band("#ff2429",[[31,9],[46,1],[75,-2],[65,2],[92,1],[67,5],[70,7],[49,6],[56,10]])}
                    </g>
                    <g transform="translate(47 ${bend(47)-9}) rotate(24)">
                        <ellipse rx="14" ry="7" fill="#120e16"/>
                        <ellipse rx="9.4" ry="3.3" fill="#300c12" stroke="#921324" stroke-width="2"/>
                        <ellipse rx="6.5" ry="1.6" fill="#110c14" stroke="#f33437" stroke-width=".85"/>
                    </g>
                </g></g></g>`;
            };
            side.innerHTML = `<svg viewBox="0 -110 140 220" preserveAspectRatio="none" width="100%" height="100%" style="overflow:visible">
                ${plume(-19,-33,1.1,0)}
                ${plume(-5,-7,1.12,1)}
                ${plume(9,20,1.05,2)}
                <g fill="#842323" stroke="#c93f36" stroke-width=".65" transform="translate(-7 -54) rotate(9)">
                    <path d="M0 0H17V9H0Z M18 10H32V19H18Z M8 20H23V29H8Z"/>
                    <path fill="#52141a" d="M18 0H28V8H18Z M1 10H16V18H1Z M25 22H32V28H25Z"/>
                    <path fill="#bc3425" d="M3 -9H12V-2H3Z M23 32H29V38H23Z"/>
                </g>
            </svg>`;
            if (still || !side.animate) continue;
            // 每片翼绕自己的根部转动。左右共用节拍，向下逐片滞后，翼长不参与动画。
            side.querySelectorAll(".hytz-hinge").forEach((hinge, i) => {
                const lag = i * 150;
                const up = [-7, -6, -5][i];
                const down = [6, 7, 8][i];
                const pose = degrees => ({ transform: "rotate(" + degrees + "deg)" });
                if (awaken) {
                    hinge.animate([
                        { ...pose([53, 32, 9][i]), opacity: 0 },
                        { ...pose(up - 3), opacity: 1, offset: .74 },
                        { ...pose(low ? 0 : up), opacity: 1 },
                    ], { duration: 1080, delay: lag, fill: "backwards", easing: "ease-out" });
                }
                if (!low) hinge.animate([pose(up), pose(down)], {
                    duration: 2100, delay: (awaken ? 1080 : 0) + lag, fill: awaken ? "none" : "backwards",
                    iterations: Infinity, direction: "alternate", easing: "ease-in-out",
                });
            });
        }
        if (awaken && !still) f.shatter(player, 0);
    },
    // 红色时空碎片只在觉醒和命中瞬间生成。
    shatter(seat, delay, measuredWidth) {
        const seatWidth = measuredWidth || seat.offsetWidth || 110;
        seat.querySelector(".shuoye-hytz-shards")?.remove();
        const f = lib.shuoyeHytzFx;
        const layer = f.spawn(seat, "position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:81;", "shuoye-hytz-shards");
        setTimeout(() => layer.remove(), delay + 790);
        const count = f.lowPerf() ? 5 : 14;
        for (let i = 0; i < count; i++) {
            const a = i * 2.4, r = seatWidth * (.48 + i % 4 * .095);
            const x = Math.cos(a)*r, y = Math.sin(a)*r*1.24;
            const chip = f.spawn(layer, "position:absolute;left:50%;top:50%;width:" + (3+i%5*1.6) +
                "%;aspect-ratio:1;border:1px solid #ff264b;opacity:0;background:" + (i%3 ? "#d50032" : "transparent") + ";");
            chip.animate?.([
                { transform: "translate(0,0) scale(.2)", opacity: 0 },
                { transform: "translate(" + x*.68 + "px," + y*.68 + "px) rotate(12deg)", opacity: 1, offset: .33 },
                { transform: "translate(" + x + "px," + y + "px) rotate(42deg) scale(.45)", opacity: 0 },
            ], { delay, duration: 620 + i%4*36, fill: "both", easing: "ease-out" });
        }
    },

    wingsOn(player) {
        try {
            if (!player) return;
            game.broadcastAll(function (pid) {
                try {
                    const fx = lib.shuoyeHytzFx;
                    if (fx.restoreFallen) fx.restoreFallen(fx.findPlayer(pid));
                    else fx.wingsRender(pid);
                } catch (e) {}
            }, player.playerid ?? player);
        } catch (e) {}
    },
    wingsRemove(player) {
        try {
            if (!player) return;
            const old = player.querySelector ? player.querySelector(".shuoye-hytz-wings") : null;
            if (old && old.parentNode) old.parentNode.removeChild(old);
        } catch (e) {}
    },

    // ======================== 武器攻击特效 ========================
    strike(fromPlayer, targets) {
        try {
            if (!fromPlayer) return;
            const list = [];
            const arr = Array.isArray(targets) ? targets : [targets];
            for (let i = 0; i < arr.length; i++) {
                const t = arr[i];
                if (t) list.push(t.playerid ?? t);
            }
            if (!list.length) return;
            game.broadcastAll(function (fromPid, toPids) {
                try {
                    if (lib.shuoyeHytzFx && lib.shuoyeHytzFx.strikeHdRender) lib.shuoyeHytzFx.strikeHdRender(fromPid, toPids);
                } catch (e) {}
            }, fromPlayer.playerid ?? fromPlayer, list);
        } catch (e) {}
    },
    // 天尊堕世斩：沿使用者到目标的连线掠过，随后在目标处落刃、碎裂。
    activeStrikes: new WeakMap(),
    strikeHdRender(fromPid, toPids, retry = 0) {
        const f = lib.shuoyeHytzFx;
        if (typeof document === "undefined" || !document.body || document.hidden || f.animOff() ||
            window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        const from = f.findPlayer(fromPid);
        const targets = toPids.map(id => f.findPlayer(id)).filter(seat => seat?.isConnected);
        if (!from?.isConnected || !targets.length) {
            if (retry < 2) setTimeout(() => f.strikeHdRender(fromPid, toPids, retry + 1), 150);
            return;
        }
        const stage = f.stage(2147482000);
        stage.classList.add("shuoye-hytz-strike");
        // 同一出手者对同一目标只保留最新一道光束，不影响其他角色的演出。
        let active = f.activeStrikes.get(from);
        if (!active) {
            active = new WeakMap();
            f.activeStrikes.set(from, active);
        }
        const single = targets.length === 1 ? targets[0] : null;
        if (single) {
            active.get(single)?.remove();
            active.set(single, stage);
        }
        setTimeout(() => {
            if (single && active.get(single) === stage) active.delete(single);
            stage.remove();
        }, 1160);
        const a = f.centerOf(stage, from.getBoundingClientRect());
        const size = stage._hytzStage.scale;
        const widths = targets.map(target => target.offsetWidth || 110);
        const rects = targets.map(target => target.getBoundingClientRect());
        for (const [index, target] of targets.entries()) {
            const rect = rects[index];
            const b = f.centerOf(stage, rect);
            const radius = Math.min(rect.width, rect.height) / size;
            if (!radius) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const length = Math.hypot(dx, dy);
            const angle = Math.atan2(dy, dx);
            if (length > 1) {
                const line = f.spawn(stage, "position:absolute;left:"+a.x+"px;top:"+a.y+"px;width:"+length+
                    "px;height:0;transform-origin:0 0;transform:rotate("+angle+"rad);");
                // 以天尊为局部原点，目标为 x=100%。刃光先贯通，再从起点向敌方收束。
                const h = Math.min(radius * .62, length * .38, 96);
                const beam = f.spawn(line, "position:absolute;left:0;width:100%;height:"+h+"px;top:"+(-h/2)+"px;transform-origin:left center;");
                if (!f.lowPerf()) beam.style.filter = "drop-shadow(0 0 5px #ff002cca)";
                beam.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 500 100" preserveAspectRatio="none">
                    <path fill="#e50036" opacity=".48" d="M0 49L104 23 87 34 246 29 221 35 415 38 500 50 295 67 319 62 175 74 193 65 52 69Z"/>
                    <path fill="#210818" d="M0 50L83 31 67 39 194 32 168 40 328 35 309 41 455 42 500 50 358 63 374 58 151 69 172 61 83 65Z"/>
                    <path fill="#ff003c" d="M0 50L73 40 59 46 212 36 191 42 363 43 345 46 500 50 314 58 326 55 134 63 159 56Z"/>
                    <path fill="#ff957a" d="M0 50L102 43 260 47 234 44 500 50 263 55 276 52 93 58Z"/>
                    <path fill="#fffbe6" d="M0 50L94 46 210 49 199 47 500 50 270 52 284 51 94 54Z"/>
                    <path fill="none" stroke="#ff2145" stroke-width="1.4" d="M7 44L85 22 63 34 213 20 163 31 339 27 M45 65L138 80 125 73 262 77 302 69 428 64"/>
                    <path fill="#ffb89c" d="M67 39L165 31 119 37Z M278 61L407 57 343 62Z"/>
                </svg>`;
                beam.animate([
                    {transform:"scale(0,.18)",opacity:0},
                    {transform:"scale(.045,.35)",opacity:1,offset:.18},
                    {transform:"scale(1,.72)",opacity:1,offset:.39},
                    {transform:"scale(1,1.16)",opacity:1,offset:.46},
                    {transform:"scale(1,.69)",opacity:1,offset:.68},
                    {transform:"translateX(100%) scale(0,.05)",opacity:0},
                ], {duration:820,fill:"both"});
                const spark = f.spawn(line, "position:absolute;left:0;top:"+(-h*.65)+"px;width:"+h*1.3+"px;height:"+h*1.3+"px;"+
                    "margin-left:"+(-h*.65)+"px;background:radial-gradient(circle,#fffce2 4%,#ffb079 10%,#ff063f99 24%,transparent 67%);");
                spark.innerHTML = `<svg viewBox="0 0 100 100" width="100%" height="100%">
                    <path fill="#ff1238" d="M0 50L39 44 24 15 48 40 59 1 56 42 98 50 58 54 76 87 50 60 41 99 43 55Z"/>
                    <path fill="#fff5dc" d="M9 50L46 46 55 18 53 47 96 50 53 53 44 82 46 53Z"/>
                </svg>`;
                spark.animate([
                    {transform:"scale(0) rotate(-70deg)",opacity:0},
                    {transform:"scale(1.08)",opacity:1,offset:.26},
                    {transform:"scale(.64)",opacity:1,offset:.75},
                    {transform:"scale(.18)",opacity:0},
                ], {duration:650,fill:"both"});
            }
            const cut = f.spawn(stage, "position:absolute;left:"+b.x+"px;top:"+b.y+"px;width:"+radius*2+
                "px;height:"+radius*2+"px;transform:translate(-50%,-50%) rotate("+(dx<0 ? 78 : 0)+"deg);");
            cut.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 240 240" overflow="visible">
                <path fill="#280718" d="M22 227L86 141 74 136 150 73 141 70 220 9 158 93 171 88 113 154 118 142Z"/>
                <path fill="#c40029" d="M4 232Q137 125 220 9L150 100 174 82 103 148 126 136Z"/>
                <path fill="#ff2448" d="M12 233L217 12 123 128 148 113Z"/>
                <path fill="#fff4da" d="M12 233L114 116 219 12 124 123Z"/>
                <path fill="none" stroke="#f43047" stroke-width="1.7" d="M121 119L150 126 169 119 204 139M94 147L72 149 61 166 30 158M142 92L138 65 154 51 149 27"/>
                <path fill="#fff4cf" d="M118 65L125 113 175 121 126 124 116 173 114 126 66 119 114 114Z"/>
            </svg>`;
            cut.animate([
                {transform:"scale(.12) rotate(-18deg)",opacity:0},
                {transform:"scale(1.07)",opacity:1,offset:.22},
                {transform:"scale(.91)",opacity:.97,offset:.48},
                {transform:"scale(1.04)",opacity:0},
            ], {delay:315,duration:685,fill:"both",composite:"add"});
            f.shatter(target, 345, widths[index]);
        }
    },
};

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
            const prompt = lib.shuoyeWj?.isXujie?.(target)
                ? get.translation(target) + "免疫禁牌。对其使用一张牌"
                : "令" + get.translation(target) + "本轮不可再获得牌，并对其使用一张牌";
            event.result = await player
                .chooseBool("###堕世###" + prompt + "；若此牌未对其造成伤害，令其弃置除手牌外区域内所有牌。")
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
            lib.shuoyeHytz.applyDuoshiBan(player, target);
            // 2) 对其使用一张牌
            if (!player.isIn() || player.isDead() || !target.isIn() || target.isDead()) return;
            const pool = player.getCards("hes");
            if (!pool.length) {
                player.popup("无牌可用");
                return;
            }
            const choice = player
                .chooseCard({
                    prompt: "堕世：选择一张牌对" + get.translation(target) + "使用",
                    position: "hes",
                    filterCard(card) {
                        const ids = get.event().shuoyeHytzCards;
                        return Array.isArray(ids) && ids.includes(card.cardid ?? card);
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
                .set("shuoyeHytzTarget", target);
            // 合法性统一由主机判断。只给操作方发送可选牌编号，客机不在另一个事件里重复筛牌。
            const allowed = pool.filter(card => lib.shuoyeHytz.canUseDuoshi(card, player, target, choice));
            choice.set("shuoyeHytzCards", allowed.map(card => card.cardid ?? card));
            if (!allowed.length) choice.set("prompt", "堕世：当前没有可对" + get.translation(target) + "使用的牌，点取消继续");
            const result = await choice.forResult();
            if (!result?.bool || result.cards?.length !== 1) return;
            if (!target.isIn() || target.isDead() || !player.isIn() || player.isDead()) return;
            const card = result.cards[0];
            if (!allowed.includes(card) || !player.getCards("hes").includes(card) ||
                !lib.shuoyeHytz.canUseDuoshi(card, player, target, choice)) return;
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
                    if (!evt || evt.player !== target) continue;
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
                lib.shuoyeHeroFx?.(player, "sy:shuoye_hytz_shenqi");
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
                    "。替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合限一次，使用牌指定其他角色时可对其中一人发动【堕世】。"
                );
            },
            mark(dialog, storage, player) {
                try {
                    const src = (lib.assetURL || "") + "extension/朔夜/image/shuoye_hunyuantianzun_xin.png";
                    dialog.add('<div style="width:150px;height:150px;margin:0 auto;border-radius:8px;background:url(' + src + ') center/cover no-repeat;"></div>');
                    dialog.addText("辛");
                    dialog.addText("副将 4/4，替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合限一次，使用牌指定其他角色时可对其中一人发动【堕世】。");
                    dialog.addText("当前体力：" + lib.shuoyeHytz.xinHp(player) + "/" + (lib.shuoyeHytz.xinMax(player) || 4));
                } catch (e) {}
            },
        },
        init(player) {
            try {
                lib.shuoyeHytzFx.ensureXinDotsWrap(player);
            } catch (e) {}
        },
        shuoyeRestore(player, state) {
            if (![player.name, player.name1, player.name2].includes("shuoye_hunyuantianzun")) return;
            player.storage.shuoye_xin = state;
            player.skills.add("shuoye_xin");
            try {
                player.markSkill("shuoye_xin", null, null, true);
            } catch (e) {}
            lib.shuoyeHytzFx.ensureXinDotsWrap(player);
            if (state.dead) lib.shuoyeHytzFx.restoreFallen(player);
        },
        onremove(player) {
            lib.shuoyeRememberSeat(player, "shuoye_xin", null);
            try {
                lib.shuoyeHytzFx.clearXinDots(player);
                lib.shuoyeHytzFx.wingsRemove(player);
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
        // 静默监听只负责进入询问，不由引擎的自动发动逻辑决定是否消耗次数。
        forced: true,
        async content(event, trigger, player) {
            const list = (trigger.targets || []).filter(t => t && t !== player && t.isIn() && !t.isDead());
            if (!list.length || !lib.shuoyeHytz.isXinDead(player) ||
                player.storage.shuoye_hytz_fallen_turn === game.phaseNumber) return;
            const who = list.length === 1 ? get.translation(list[0]) : "其中一名其他目标";
            const ban = list.some(t => lib.shuoyeWj?.isXujie?.(t))
                ? "本轮目标不能再获得牌，虚界技持有者免疫此项。"
                : "本轮其不能再获得牌。";
            const choice = await player.chooseBool(
                "###是否对" + who + "发动【堕世】？###" + ban + "若【" + get.translation(trigger.card) +
                "】未对其造成伤害，弃置其装备区和判定区的所有牌。"
            ).set("shuoyeHytzWant", list.some(t => get.attitude(player, t) < 0))
                .set("ai", function () { return !!get.event().shuoyeHytzWant; })
                .forResult();
            if (!choice?.bool) return;
            let target = list[0];
            if (list.length > 1) {
                const res = await player
                    .chooseTarget({
                        prompt: "堕世：选择一名目标",
                        filterTarget(card, player2, t) {
                            // 联机：filterTarget 会被下发到客机，不引用外层变量；用 playerid 匹配（参照虚式茈写法）
                            const evt = get.event();
                            const ids = evt && evt.shuoyeHytzFallenIds;
                            return !!(t && Array.isArray(ids) && ids.includes(t.playerid ?? t));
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
                        list.map((t) => t.playerid ?? t)
                    )
                    .forResult();
                if (!res || !res.bool || !res.targets || !res.targets.length) return;
                target = res.targets[0];
            }
            if (!list.includes(target) || !target.isIn() || target.isDead() || !player.isIn() ||
                player.storage.shuoye_hytz_fallen_turn === game.phaseNumber) return;
            player.storage.shuoye_hytz_fallen_turn = game.phaseNumber;
            // 此版本 syncStorage 仅写录像，联机另将已用回合发给客机。判定仍由主机执行。
            player.syncStorage("shuoye_hytz_fallen_turn");
            game.broadcast(function (seat, turn) {
                if (seat && seat.storage) seat.storage.shuoye_hytz_fallen_turn = turn;
            }, player, game.phaseNumber);
            lib.shuoyeHytzFx.strike(player, [target]);
            lib.shuoyeHytz.applyDuoshiBan(player, target);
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
            // 兼容此前已挂禁牌后才获得虚界技的情况，避免误报“无法摸牌”。
            return !event.shuoyeWjUnstealable && !lib.shuoyeWj?.isXujie?.(player);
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
        ai: {
            nogain: true,
            skillTagFilter(player) {
                return !lib.shuoyeWj?.isXujie?.(player);
            },
        },
    },
    //#noname-kit-end skill:shuoye_hytz_nogain
    //#noname-kit-begin skill:shuoye_hytz_diaoli_timer
    // 计时跟随被调离角色。多个荒神各自触发会重复扣时，发动者离场也不应中断计时。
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
            return player.hasSkill("shuoye_hytz_diaoli");
        },
        async content(event, trigger, player) {
            await lib.shuoyeHytz.tickDiaoli(player);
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
        group: ["shuoye_hytz_diaoli_timer"],
        trigger: { global: ["gameDrawEnd", "phaseBefore"], player: ["chooseToRespondBefore", "chooseToUseBefore"] },
        filter(event, player, triggerName) {
            if (event.name === "chooseToRespond" || event.name === "chooseToUse") return player.isOut() && !event.includeOut;
            if (!(player.storage && player.storage.shuoye_hytz_diaoli_pending)) return false;
            // 联机：发完初始手牌后还有换手气卡流程(replaceHandcardsOL)，等进入第一个回合(phaseBefore)再移出游戏。
            // 注意 filter 的第三个参数才是触发时机名（第二个 event 是触发它的 gameDraw 事件本身）
            if (triggerName === "gameDrawEnd" && typeof _status !== "undefined" && _status && _status.connectMode) return false;
            return true;
        },
        async content(event, trigger, player) {
            // 激将等技能按座次逐人询问。引擎会跳过离场者的选择，需给发起方返回明确的未响应。
            if (trigger.name === "chooseToRespond" || trigger.name === "chooseToUse") {
                trigger.result = { bool: false };
                trigger.finish();
                return;
            }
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
            lib.shuoyeHytz.syncDiaoli(player, true);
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
    shuoye_hytz_duoshi_info: "一名角色每轮首次失去牌数大于其体力上限时，你可令其本轮不可再获得牌，并对其使用一张牌，若此牌未对其造成伤害，令其弃置除手牌外区域内所有牌。",
    //#noname-kit-end translate:shuoye_hytz_duoshi
    //#noname-kit-begin translate:shuoye_hytz_shenqi
    shuoye_hytz_shenqi: "神泣",
    shuoye_hytz_shenqi_info: "锁定技，你受到伤害大于1部分改为体力流失。",
    //#noname-kit-end translate:shuoye_hytz_shenqi
    //#noname-kit-begin translate:shuoye_xin
    shuoye_xin: "辛",
    shuoye_xin_info: "副将4/4，替天尊承担体流与非卡牌伤害。存活：天尊出杀数/摸牌阶段摸牌数/手牌上限+1。死亡：天尊免疫体流，造成的伤害+1，且每回合限一次，使用牌指定其他角色时可对其中一人发动【堕世】。",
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
