import { lib, game, ui, get, ai, _status } from "noname";

// ===== 维吉尔四件装备的子技能 =====
// 全部 equipSkill，由【拿手好戏】获得的装备授予。
// content 只用全局 lib/game/ui/get/ai/_status。

const equipSkills = {
    // ==================== 阎魔刀 ====================
    //#noname-kit-begin skill:shuoye_wj_ym_feixiang
    shuoye_wj_ym_feixiang: {
        init() { lib.shuoyeEquipSync.track(); },
        shuoyeXujie: true,
        // 带样式的技能名必须 nobracket，理由同 weijier_skill.js：
        // 引擎资料框会 slice(0,2) 成「【<s】」，把名字格和描述拼到一起
        nobracket: true,
        equipSkill: true,
        enable: "phaseUse",
        // 严格「每个出牌阶段限一次」：引擎的 usable 是**每回合**清零的（library/skill.js:1809-1818 每回合给所有人 push 新 stat），
        // 一旦有人给了额外出牌阶段（或一回合两个出牌阶段），usable 会变成两阶段共用一次，所以这里自己记标记，
        // 由 group 里的 _reset 子技在每个出牌阶段开始时（content.js:4463 phaseUseBegin）清掉。
        filter(event, player) {
            if (player.storage.shuoye_wj_ym_feixiang_used) return false;
            return game.countPlayer((current) => current.isAlive() && current !== player) > 0;
        },
        filterTarget(card, player, target) {
            return target !== player;
        },
        selectTarget: 1,
        async content(event, trigger, player) {
            const target = event.targets[0];
            if (!target) return;
            // 本出牌阶段已用过（主机必写，联机下 broadcastAll 不会执行，所以走 syncState）
            lib.shuoyeWj.syncState((p) => {
                if (!p.storage) p.storage = {};
                p.storage.shuoye_wj_ym_feixiang_used = true;
            }, player);
            const list = [target];
            const next = target.next;
            if (next && next !== player && next.isAlive() && next !== target) list.push(next);
            lib.shuoyeHeroFx?.(list, "sy:shuoye_wj_ym_feixiang", 0, player);
            for (const current of list) {
                player.line(current, "fire");
                await lib.shuoyeWj.juehui(current, 1, player);
            }
            for (const current of list) {
                if (current.isAlive()) current.addTempSkill("shuoye_wj_ym_feixiang_debuff", "phaseAfter");
            }
            game.log(player, "发动了", "#g【飞翔斩】", "，令", list, "本回合无法回复体力");
        },
        ai: {
            order: 9,
            result: {
                // 飞翔斩命中目标和下家。这里评估对目标的损害，阵营权重由引擎计算。
                target(player, target) {
                    if (get.attitude(player, target) >= 0) return 0;
                    const next = target.next;
                    const paired = next && next !== player && next !== target && next.isIn();
                    if (paired && get.attitude(player, next) > 0) return 0;
                    return -1.5 - (target.hp <= 1 ? 1 : 0) -
                        (paired && get.attitude(player, next) < 0 ? (next.hp <= 1 ? 2 : 1) : 0);
                },
            },
        },
        group: ["shuoye_wj_ym_feixiang_reset"],
    },
    //#noname-kit-end skill:shuoye_wj_ym_feixiang
    //#noname-kit-begin skill:shuoye_wj_ym_feixiang_reset
    // 严格「每个出牌阶段限一次」的重置：出牌阶段开始时清掉本阶段用过的标记
    shuoye_wj_ym_feixiang_reset: {
        shuoyeXujie: true,
        equipSkill: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        trigger: { player: "phaseUseBegin" },
        content(event, trigger, player) {
            lib.shuoyeWj.syncState((p) => {
                if (!p.storage) return;
                delete p.storage.shuoye_wj_ym_feixiang_used;
            }, player);
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_feixiang_reset
    //#noname-kit-begin skill:shuoye_wj_ym_feixiang_debuff
    shuoye_wj_ym_feixiang_debuff: {
        equipSkill: true,
        // 挂在别人身上的子技能：不上技能栅/武将牌，只留标记（nopop 是引擎与十周年UI 共用的隐藏开关）
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "斩",
        intro: {
            // 标记悬停标题：没有 translate 名字时引擎会退回 get.translation(技能id) 直接显示 id
            //（get/index.js:5379-5390：有 intro.name 就用它，否则用 get.translation(node.skill)），
            // 所以这里必须显式给 name。**不**加 translate 条目，避免又被当成技能列出来。
            name: "飞翔斩",
            content: "本回合内无法回复体力；受到伤害后体力上限调整至体力值",
        },
        trigger: { player: ["recoverBegin", "damageEnd"] },
        async content(event, trigger, player) {
            // 触发名在 event.triggername 上（伤害/回复事件本身的 name 不是触发名，
            // 旧写法 trigger.name === "recoverBegin" 永远不成立 —— 禁疗分支从来没跑过）
            if (event.triggername === "recoverBegin") {
                trigger.num = 0;
                game.log(player, "因", "#g【飞翔斩】", "无法回复体力");
                return;
            }
            if (player.maxHp !== player.hp && player.isAlive()) {
                player.maxHp = Math.max(0, player.hp);
                try {
                    player.update();
                } catch (e) {}
                game.log(player, "因", "#g【飞翔斩】", "体力上限调整为", player.maxHp);
            }
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_feixiang_debuff
    //#noname-kit-begin skill:shuoye_wj_ym_jizou
    shuoye_wj_ym_jizou: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { player: "useCardAfter" },
        filter(event, player) {
            if (!event.targets || !event.targets.length) return false;
            if (!get.tag(event.card, "damage")) return false;
            return event.targets.some((target) => target && target.isAlive() && target.maxHp === player.countCards("h"));
        },
        async content(event, trigger, player) {
            const targets = trigger.targets.filter((target) => target && target.isAlive() && target.maxHp === player.countCards("h"));
            if (!targets.length) return;
            const name = get.name(trigger.card);
            try {
                const stat = player.getStat();
                // 【万箭齐发】等本来就不计次数，不能退掉之前普通杀的次数。
                if (trigger.addCount !== false && stat?.card?.[name] > 0) {
                    stat.card[name] -= 1;
                    trigger.addCount = false;
                }
            } catch (e) {}
            lib.shuoyeHeroFx?.(targets, "sy:shuoye_wj_ym_jizou", 0, player);
            for (const target of targets) {
                target.maxHp = Math.max(0, target.maxHp - 1);
                try {
                    target.update();
                } catch (e) {}
            }
            game.log(player, "发动了", "#g【疾走居合】", "：", trigger.card, "不计入次数限制，", targets, "的体力上限-1");
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_jizou
    //#noname-kit-begin skill:shuoye_wj_ym_shangtiao
    shuoye_wj_ym_shangtiao: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { player: "useCardToPlayered" },
        filter(event, player) {
            return !!(event.target && event.target !== player && event.target.isAlive());
        },
        async content(event, trigger, player) {
            const target = trigger.target;
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_ym_shangtiao", 0, player);
            const equips = target.getCards("e");
            if (equips.length) {
                const card = equips.randomGet();
                // “获得牌”不可被取消 / 不可被改由他人获得：
                // 标记由 content.gain 的头一步骤处理（weijier_lib.js 里的 gain 守卫）。
                const evt = player.gain(card, "gain2", "give");
                try {
                    evt.shuoyeWjUnstealable = true;
                } catch (e) {}
                await evt;
                game.log(player, "发动了", "#g【上挑坠击】", "，获得了", target, "的", card);
            } else {
                // 用 getParent() 而不是裸 .parent：联机下事件有 _modparent 重定向（gameEvent.js:138-142），
                // 官方同款都是 trigger.getParent().directHit（character/standard.js:1686、REACGN:13696）。
                const parent = typeof trigger.getParent == "function" ? trigger.getParent() : null;
                if (parent && parent.directHit && Array.isArray(parent.directHit)) parent.directHit.add(target);
                game.log(player, "发动了", "#g【上挑坠击】", "，", target, "不可响应", trigger.card);
            }
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_shangtiao
    //#noname-kit-begin skill:shuoye_wj_ym_xuwu
    shuoye_wj_ym_xuwu: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        mark: true,
        marktext: "刀",
        intro: {
            name: "虚无刀界",
            content: "你对其造成的伤害延时至其回合结束后依次结算",
        },
        trigger: { source: "damageBegin3" },
        filter(event, player) {
            if (!event.player || event.player === player || !(event.num > 0)) return false;
            if (event._wjDirect) return false;
            return !!event._wjDefer || !Object.prototype.hasOwnProperty.call(event, "cancel");
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            const num = trigger.num;
            if (trigger._wjDefer) {
                if (!trigger._wjDefer()) return;
            } else {
                trigger.cancel();
            }
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_ym_xuwu", 0, player);
            const data = player.storage.shuoye_wj_ym_xuwu || {};
            const key = target.playerid;
            data[key] = (data[key] || []).concat([{ num: num, source: player.playerid }]);
            lib.shuoyeWj.syncState(
                (p, value) => {
                    if (!p.storage) p.storage = {};
                    p.storage.shuoye_wj_ym_xuwu = value;
                },
                player,
                data,
            );
            game.log(player, "的", "#g【虚无刀界】", "将", target, "受到的", "#y" + num, "点伤害延后结算");
            // 在目标身上挂标记：阎魔刀：累计数值
            try {
                const pending = data[key].reduce((sum, item) => sum + item.num, 0);
                target.storage.shuoye_wj_ym_xuwu_mark = pending;
                if (!target.hasSkill("shuoye_wj_ym_xuwu_mark")) target.addSkill("shuoye_wj_ym_xuwu_mark");
                target.markSkill("shuoye_wj_ym_xuwu_mark");
                lib.shuoyeWj.syncState(
                    (p, value) => {
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_wj_ym_xuwu_mark = value;
                        if (!p.hasSkill("shuoye_wj_ym_xuwu_mark")) p.addSkill("shuoye_wj_ym_xuwu_mark");
                        p.markSkill("shuoye_wj_ym_xuwu_mark");
                    },
                    target,
                    pending,
                );
            } catch (e) {}
            // 【次元斩·绝】
            const total = data[key].reduce((sum, item) => sum + item.num, 0);
            if (total >= Math.max(1, target.maxHp) && target.isAlive()) {
                // 结算统一走 lib.shuoyeWj.ciyuanjueSettle（调试主动技也用同一条，避免两处跑偏）
                const records = data[key];
                delete data[key];
                lib.shuoyeWj.syncState(
                    (p, value) => {
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_wj_ym_xuwu = value;
                    },
                    player,
                    data,
                );
                await lib.shuoyeWj.ciyuanjueSettle(player, target, records);
            }
        },
        group: ["shuoye_wj_ym_xuwu_settle"],
    },
    //#noname-kit-end skill:shuoye_wj_ym_xuwu
    //#noname-kit-begin skill:shuoye_wj_ym_xuwu_mark
    // 【阎魔刀】延后结算的伤害标记：挂在被延后伤害的目标身上，悬停显示「阎魔刀：N」
    shuoye_wj_ym_xuwu_mark: {
        equipSkill: true,
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "刀",
        intro: {
            name: "阎魔刀",
            content(storage) {
                return "阎魔刀：" + (typeof storage == "number" ? storage : 0);
            },
        },
        onremove(player) {
            delete player.storage.shuoye_wj_ym_xuwu_mark;
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_xuwu_mark
    //#noname-kit-begin skill:shuoye_wj_ym_xuwu_settle
    shuoye_wj_ym_xuwu_settle: {
        shuoyeXujie: true,
        equipSkill: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        trigger: { global: "phaseAfter" },
        filter(event, player) {
            // 触发型技能的 filter 收到的 event 就是“触发它的那个事件本身”
            // （引擎 lib.filter.filterTrigger 把触发源直接交给 filter，library/index.js:10837；
            //   本包其它 global: "phaseAfter" 技能也是直接读 event.player）。
            // global phaseAfter 只由回合主 phase 事件在阶段序列走完后触发（content.js:4304-4315），
            // 所以 event 就是目标这一回合的 phase 事件，event.player 即该回合的角色。
            const key = event && event.player ? event.player.playerid : null;
            if (key == null) return false;
            const data = player.storage.shuoye_wj_ym_xuwu || {};
            if (!data[key] || !data[key].length) return false;
            // 「回合结束后」而不是「结束阶段」：
            // 旧写法往上找父事件、判 currentPhase === "phaseJieshu"：既跳过了 event 自己（带
            // currentPhase 的正是 phase 事件本身，父事件没有这个字段），又把结算绑死在“最后跑的
            // 是结束阶段”——结束阶段被跳过/被替换（庞德公那类）、或回合被提前结束时就会漏结算，
            // 延后的伤害只能挂到下一轮才打出去。
            // 现在改看阶段序列是否走完：phaseList 里每跑完一个阶段 event.num++（content.js:4302），
            // 走到 phaseAfter 时必然 num >= phaseList.length，与“最后一个阶段是哪个”无关。
            if (event.name !== "phase") return false;
            if (Array.isArray(event.phaseList) && typeof event.num === "number" && event.num < event.phaseList.length) return false;
            return true;
        },
        async content(event, trigger, player) {
            const data = player.storage.shuoye_wj_ym_xuwu || {};
            const key = trigger.player.playerid;
            const list = (data[key] || []).slice(0);
            delete data[key];
            lib.shuoyeWj.syncState(
                (p, value) => {
                    if (!p.storage) p.storage = {};
                    p.storage.shuoye_wj_ym_xuwu = value;
                },
                player,
                data,
            );
            for (const item of list) {
                const target = game.players.concat(game.dead).find((p) => p.playerid == key);
                if (!target || target.isDead()) continue;
                await lib.shuoyeWj.juehui(target, item.num, player, true);
            }
            // 结算完毕：清掉目标身上的【阎魔刀】标记
            try {
                const target = game.players.concat(game.dead).find((p) => p.playerid == key);
                if (target) {
                    delete target.storage.shuoye_wj_ym_xuwu_mark;
                    if (target.hasSkill("shuoye_wj_ym_xuwu_mark")) target.removeSkill("shuoye_wj_ym_xuwu_mark");
                    lib.shuoyeWj.syncState(
                        (p) => {
                            if (!p.storage) p.storage = {};
                            delete p.storage.shuoye_wj_ym_xuwu_mark;
                            if (p.hasSkill("shuoye_wj_ym_xuwu_mark")) p.removeSkill("shuoye_wj_ym_xuwu_mark");
                        },
                        target,
                    );
                }
            } catch (e) {}
            game.log(player, "的", "#g【虚无刀界】", "结算了延后的伤害");
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_xuwu_settle
    //#noname-kit-begin skill:shuoye_wj_ym_jue_lock
    shuoye_wj_ym_jue_lock: {
        equipSkill: true,
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "绝",
        intro: {
            // 标记的悬停标题。注意：**不**给这个技能写 translate（name/_info），
            // 这样本体的技能面板（get/index.js:5054）和十周年UI的角色卡技能区
            //（ui/character/skins/shizhounian.js:266-267，只认“有名字+有描述”）都不会把它当技能列出来；
            // 标题靠这里的 intro.name，标记字样靠 marktext，均不产生 translate 条目。
            name: "次元斩·绝",
            // 悬停标记能看到“本回合到底锁了哪些技能”，方便核对封技能是否真的生效。
            // 优先读 storage（房主广播下来的名单，客机也能正常显示）；
            // 没广播到（旧存档/异常）时回退到本地的 disabledSkills。
            content(storage, player) {
                const head = "不可回复或调整体力，本回合不可复活";
                let list = null;
                try {
                    if (player && player.storage && Array.isArray(player.storage.shuoye_wj_jue_disabled)) {
                        list = player.storage.shuoye_wj_jue_disabled.filter((skill) => !!lib.skill[skill]);
                    }
                } catch (e) {}
                if (!list) {
                    list = [];
                    try {
                        if (player && player.disabledSkills) {
                            for (const skill in player.disabledSkills) {
                                const reasons = player.disabledSkills[skill];
                                const hit = Array.isArray(reasons) ? reasons.includes("shuoye_wj_ym_ciyuanjue") : reasons === "shuoye_wj_ym_ciyuanjue";
                                if (hit && lib.skill[skill]) list.push(skill);
                            }
                        }
                    } catch (e) {}
                }
                if (!list.length) return head + "<br>本回合失效技能：无";
                return head + "<br>本回合失效技能：" + get.translation(list);
            },
        },
        // 已阵亡/已离场的角色也要能收到“本回合结束”：filterTrigger 对 isDead 会跳过非 forceDie
        // 技能（library/index.js:10803）、对 isOut/removed 会跳过非 forceOut 技能（10806）。
        // 不加这两个标记，人一死（或被移除）这个技能就再也收不到回合结束，锁会永远解不掉。
        forceDie: true,
        forceOut: true,
        // 两个用途：① 锁回复体力；② 本回合 phaseAfter 时自清（把技能封锁 + 体力锁一起解掉）。
        // 故意**不用** addTempSkill：引擎 content.die 会把 tempSkills 全部 removeSkill
        //（content.js:11668-11670），删除时跑 onremove → 目标一阵亡锁就解了，
        // 而用户口径是“本回合锁”（死了、被救援、被复活都得算失效）。
        trigger: { player: "recoverBegin", global: "phaseAfter" },
        filter(event, player, name) {
            if (name === "phaseAfter") return true;
            return !!player.storage.shuoye_wj_jue_locking;
        },
        async content(event, trigger, player) {
            // 本回合结束：自清，onremove 里统一恢复技能与体力锁
            if (event.triggername === "phaseAfter") {
                try {
                    player.removeSkill("shuoye_wj_ym_jue_lock");
                } catch (e) {}
                return;
            }
            trigger.num = 0;
            game.log(player, "因", "#g【次元斩·绝】", "无法回复体力");
        },
        onremove(player) {
            delete player.storage.shuoye_wj_jue_locking;
            delete player.storage.shuoye_wj_jue_disabled;
            lib.shuoyeWj.syncState((p) => {
                if (!p.storage) return;
                delete p.storage.shuoye_wj_jue_locking;
                delete p.storage.shuoye_wj_jue_disabled;
            }, player);
            // 本回合结束：恢复被【次元斩·绝】禁用的技能
            try {
                lib.shuoyeWj.clearJueDisable(player);
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_wj_ym_jue_lock
    //#noname-kit-begin skill:shuoye_wj_buqu
    // 【次元斩·绝】给目标加的【不屈】：老周泰式（照官方 gzbuqu，shenhua.js:8096-8201）。
    // 顺序：伤害/失去体力先把体力扣到 0 以下 → 这才翻「创」→ 点数全不重复就把这次伤害标成
    // nodying，引擎在 content.damage:11289 处直接跳过濒死流程，人就带着负体力活着（免死）。
    // “翻几张”也照官方：体力负几点就翻几张——所以 1 血吃 2 点伤害（掉到 -1）会翻两张，
    // 两张点数一重复就是不屈失败、照常进濒死。
    // 这里不再用 chooseToUseBefore + cancel 那套（那是新版不屈靠回复体力免死的写法，
    // 本包的【不屈】不回体力，取消求桃并不能避免最后一步的 player.die）。
    shuoye_wj_buqu: {
        forced: true,
        mark: true,
        marktext: "创",
        intro: {
            content: "expansion",
            markcount: "expansion",
        },
        trigger: { player: "changeHp" },
        filter(event, player) {
            if (!(event.num < 0)) return false;
            if (!(player.hp <= 0)) return false;
            if (!player.isAlive()) return false;
            // 目标身上如果已经有别的不屈（引擎 buqu / 国战 gzbuqu / 缠流子版），
            // 让那一个生效：三个都是 changeHp 触发，同时生效会各翻一族「创」
            //（白烧牌、双重保护），所以这边单向让位（对方不判断我们，不会死锁）。
            if (player.hasSkill("buqu") || player.hasSkill("gzbuqu") || player.hasSkill("shuoye_chanliuzi_buqu")) return false;
            return true;
        },
        async content(event, trigger, player) {
            // 与官方 gzbuqu 同公式：按“体力被打到多负”决定翻几张「创」
            const count = Math.max(1, -trigger.num - Math.max(player.hp - trigger.num, 1) + 1);
            const cards = get.cards(count);
            if (!cards || !cards.length) return;
            const evt = typeof trigger.getParent == "function" ? trigger.getParent() : trigger.parent;
            const burst = evt?.name === "damage" && evt._wjJueBurst === true;
            // 只对本次绝毁跳过移牌动画与弹窗。照常入扩展区并触发展示相关技能。
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_buqu");
            const next = burst ? player.addToExpansion(cards) : player.addToExpansion(cards, "gain2");
            next.gaintag.add("shuoye_wj_buqu");
            await next;
            const all = player.getExpansions("shuoye_wj_buqu");
            try {
                const show = player.showCards(all, "不屈的创");
                if (burst) show.triggeronly = true;
                await show;
                if (burst) {
                    game.addCardKnower?.(all, "everyone");
                    game.log(player, "的不屈创牌为", all);
                }
            } catch (e) {}
            // -1 已满足绝毁的强制阵亡条件，跳过求桃等待，交由原 damageEnd/绝毁收尾。
            // 0 体力仍按创牌点数判定，不把本来能存活的角色直接判死。
            if (burst && player.hp <= -1) {
                evt.nodying = true;
                return;
            }
            // 所有「创」点数互不相同 → 免死；出现重复 → 不屈失败，照常进濒死
            const nums = [];
            for (const card of all) {
                const value = Number(get.number(card));
                if (!Number.isFinite(value)) continue;
                if (nums.includes(value)) {
                    game.log(player, "的", "#g【不屈】", "点数重复，照常进入濒死流程");
                    return;
                }
                nums.push(value);
            }
            if (evt && (evt.name === "damage" || evt.name === "loseHp")) evt.nodying = true;
            game.log(player, "的", "#g【不屈】", "生效，本次不进入濒死流程");
        },
        onremove(player, skill) {
            const cards = player.getExpansions(skill);
            if (cards.length) player.loseToDiscardpile(cards);
            // 同官方国战不屈：创被移走后体力仍不大于 0 就正常进濒死。
            // 但强杀窗口（shuoyeForceDeath 会把带 changeHp 触发的技能剥掉）里不要再补一个濒死，
            // 那时正在走 player.die，插入的濒死事件只会多弹一次求桃。
            if (player.hp <= 0 && player.isAlive() && !player._shuoyeForceDying) player.dying({});
        },
    },
    //#noname-kit-end skill:shuoye_wj_buqu
    //#noname-kit-begin skill:shuoye_wj_ym_ciyuan
    shuoye_wj_ym_ciyuan: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { player: "useCard1" },
        filter(event, player) {
            if (!event.card) return false;
            // 装备牌与延时锦囊不做额外结算（【集中】强化牌删掉类型限制时同样排除）
            const type = get.type(event.card);
            if (type == "equip" || type == "delay") return false;
            if (event.shuoyeWjPower) return true;
            return get.tag(event.card, "damage") > 0;
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_ym_ciyuan");
            trigger.effectCount = (trigger.effectCount || 1) + 1;
            const extra = trigger.shuoyeWjPower ? "（集中强化牌已删除类型限制）" : "";
            game.log(player, "发动了", "#g【次元斩】", extra, "：", trigger.card, "额外结算一次");
        },
    },
    //#noname-kit-begin skill:shuoye_wj_ym_ciyuanjue
    // 说明占位（不是技能）：本文件里所有武器技能都带 shuoyeXujie 标签，
    // 关鍵写在每个技能对象内；这个空壳只用于保留同名键位，运行时不可见。
    shuoyeXujie: { charlotte: true, silent: true, popup: false },
    // 【次元斩·绝】的结算在【虚无刀界】（shuoye_wj_ym_xuwu）里完成：
    // 累计伤害达到其体力上限时触发，本技能只负责展示名字与描述。
    shuoye_wj_ym_ciyuanjue: {
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        // 技能台词：演出开始时由 weijier_fx.js 主动播放（audio/skill/shuoye_wj_ym_ciyuanjue1.mp3）
        audio: "ext:朔夜/audio/skill:1",
        shuoyeXujie: true,
    },
    //#noname-kit-end skill:shuoye_wj_ym_ciyuanjue
    //#noname-kit-end skill:shuoye_wj_ym_ciyuan

    // ==================== 贝奥武夫 ====================
    //#noname-kit-begin skill:shuoye_wj_bw_liuxing
    shuoye_wj_bw_liuxing: {
        init() { lib.shuoyeEquipSync.track(); },
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        locked: true,
        silent: true,
        popup: false,
        mod: {
            targetInRange(card, player) {
                return true;
            },
        },
        trigger: { source: "damageBegin2" },
        filter(event, player) {
            // 阎魔刀记录的是流星脚加成后的伤害，补伤和次元斩·绝不再加一次。
            return !event._wjReplay && event.num > 0;
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(trigger.player, "sy:shuoye_wj_bw_liuxing", 0, player);
            trigger.num += 1;
            game.log(player, "的", "#g【流星脚】", "使伤害+1");
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_liuxing
    //#noname-kit-begin skill:shuoye_wj_bw_yuelun
    shuoye_wj_bw_yuelun: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        locked: true,
        mark: true,
        marktext: "踢",
        intro: {
            content: "其他角色产生召唤物时，改为你增加一点体力上限并回复一点体力",
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_yuelun
    //#noname-kit-begin skill:shuoye_wj_bw_shenglong
    shuoye_wj_bw_shenglong: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { player: "damageBegin3" },
        filter(event, player) {
            if (!event.card) return false;
            if (event.card.virtual || !event.card.cards || !event.card.cards.length) return false;
            const num = get.number(event.card);
            if (typeof num != "number") return false;
            return num < player.maxHp - player.hp;
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_bw_shenglong");
            game.log(player, "发动了", "#g【升龙拳】", "，免疫了", trigger.num, "点伤害");
            trigger.cancel();
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_shenglong
    //#noname-kit-begin skill:shuoye_wj_bw_rilun
    shuoye_wj_bw_rilun: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        locked: true,
        mark: true,
        marktext: "日",
        intro: {
            content: "一名角色移出游戏时取消之",
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_rilun
    //#noname-kit-begin skill:shuoye_wj_bw_handi
    shuoye_wj_bw_handi: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        mark: true,
        marktext: "震",
        intro: {
            content: "已累计造成的伤害：$",
        },
        trigger: { source: "damageEnd" },
        filter(event, player) {
            return event.num > 0;
        },
        async content(event, trigger, player) {
            let total = (player.storage.shuoye_wj_bw_handi || 0) + trigger.num;
            const limit = Math.max(1, player.maxHp);
            if (total < limit) {
                lib.shuoyeWj.syncState(
                    (p, num) => {
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_wj_bw_handi = num;
                    },
                    player,
                    total,
                );
                try {
                    player.markSkill("shuoye_wj_bw_handi");
                } catch (e) {}
                return;
            }
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_bw_handi");
            lib.shuoyeWj.syncState((p) => {
                if (!p.storage) p.storage = {};
                p.storage.shuoye_wj_bw_handi = 0;
            }, player);
            const turns = Math.max(1, game.countPlayer());
            // 只影响**其他角色**（不包含维吉尔本人）
            const list = game.filterPlayer((current) => current !== player && current.isAlive());
            for (const current of list) {
                lib.shuoyeWj.syncState(
                    (p, num) => {
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_wj_bw_handi_lock = num;
                    },
                    current,
                    turns,
                );
                current.addSkill("shuoye_wj_bw_handi_lock");
                try {
                    current.markSkill("shuoye_wj_bw_handi_lock");
                } catch (e) {}
            }
            game.log(player, "发动了", "#g【撼地烈狱】", "：其他角色", "#y" + turns, "回合内无法对自己使用牌");
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_handi
    //#noname-kit-begin skill:shuoye_wj_bw_handi_lock
    shuoye_wj_bw_handi_lock: {
        equipSkill: true,
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "震",
        intro: {
            // 同理：没 translate 就靠 intro.name 当悬停标题，否则会显示 shuoye_wj_bw_handi_lock
            name: "撼地烈狱",
            content: "剩余回合数：$",
        },
        mod: {
            playerEnabled(card, player, target) {
                if (target === player) return false;
            },
        },
        trigger: { global: "phaseAfter" },
        async content(event, trigger, player) {
            let num = (player.storage.shuoye_wj_bw_handi_lock || 0) - 1;
            if (num <= 0) {
                lib.shuoyeWj.syncState((p) => {
                    delete p.storage.shuoye_wj_bw_handi_lock;
                }, player);
                player.removeSkill("shuoye_wj_bw_handi_lock");
                return;
            }
            lib.shuoyeWj.syncState(
                (p, value) => {
                    if (!p.storage) p.storage = {};
                    p.storage.shuoye_wj_bw_handi_lock = value;
                },
                player,
                num,
            );
            try {
                player.markSkill("shuoye_wj_bw_handi_lock");
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_wj_bw_handi_lock

    // ==================== 魅影刃 ====================
    //#noname-kit-begin skill:shuoye_wj_my_xuanren
    shuoye_wj_my_xuanren: {
        init() { lib.shuoyeEquipSync.track(); },
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { source: "damageEnd" },
        filter(event, player) {
            // 「非因此法」：旋刃自己这次结算里产生的伤害（含它引发的后续连锁）不再触发旋刃。
            // 否则那 1 点绝毁伤害的来源也是你，会一路自我触发。
            // 标记挂在 lib.shuoyeWj 上（本地临时深度，各端按同一事件序列各自置位/复位，不需要广播）。
            if (lib.shuoyeWj && lib.shuoyeWj._xuanrenDepth > 0) return false;
            const target = event.player;
            if (!target || event.num <= 0) return false;
            return [target.previous, target.next].some((current) => current && current !== player && current !== target && current.isAlive());
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            const list = [target.previous, target.next].filter(
                (current, index, array) =>
                    current && current !== player && current !== target && current.isAlive() && array.indexOf(current) === index,
            );
            if (!list.length) return;
            lib.shuoyeHeroFx?.(list, "sy:shuoye_wj_my_xuanren", 0, player);
            const W = lib.shuoyeWj;
            const useJuehui = !!(W && typeof W.juehui == "function");
            // 整段结算（上家 + 下家，含它们引发的后续事件）都算“因此法”，期间不再触发旋刃
            if (W) W._xuanrenDepth = (W._xuanrenDepth || 0) + 1;
            const hurt = [];
            try {
                // 先上家、后下家，逐个结算；前一个目标的结算可能已让对方阵亡/离场，结算前再判一次
                for (const victim of list) {
                    if (!victim || !victim.isAlive()) continue;
                    player.line(victim, "fire");
                    await (useJuehui ? W.juehui(victim, 1, player) : victim.damage(1, player));
                    hurt.push(victim);
                }
            } finally {
                if (W) {
                    W._xuanrenDepth = (W._xuanrenDepth || 1) - 1;
                    if (W._xuanrenDepth <= 0) delete W._xuanrenDepth;
                }
            }
            if (hurt.length) game.log(player, "发动了", "#g【旋刃】", "，令", hurt.map((p) => get.translation(p)).join("、"), "受到一点伤害");
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_xuanren
    //#noname-kit-begin skill:shuoye_wj_my_baiwan
    shuoye_wj_my_baiwan: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        group: ["shuoye_wj_my_baiwan_hit", "shuoye_wj_my_baiwan_judge"],
    },
    //#noname-kit-end skill:shuoye_wj_my_baiwan
    //#noname-kit-begin skill:shuoye_wj_my_baiwan_hit
    shuoye_wj_my_baiwan_hit: {
        shuoyeXujie: true,
        equipSkill: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        trigger: { global: "useCardToPlayered" },
        filter(event, player) {
            // 联机下事件带 _modparent 重定向，统一走 getParent()（gameEvent.js:124-148）
            const parent = typeof event.getParent == "function" ? event.getParent() : null;
            if (!parent || !parent.player || parent.player !== player) return false;
            if (!event.target || !event.target.isAlive()) return false;
            return (parent.effectCount || 1) > 1;
        },
        async content(event, trigger, player) {
            const parent = typeof trigger.getParent == "function" ? trigger.getParent() : null;
            lib.shuoyeHeroFx?.(trigger.target, "sy:shuoye_wj_my_baiwan", 0, player);
            if (parent && parent.directHit && Array.isArray(parent.directHit)) parent.directHit.add(trigger.target);
            game.log(player, "的", "#g【百万戳击】", "令额外结算的", (parent && parent.card) || trigger.card, "不可响应");
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_baiwan_hit
    //#noname-kit-begin skill:shuoye_wj_my_baiwan_judge
    shuoye_wj_my_baiwan_judge: {
        shuoyeXujie: true,
        equipSkill: true,
        charlotte: true,
        popup: false,
        trigger: { global: "judge" },
        filter(event, player) {
            return player.countCards("hes") > 0;
        },
        async cost(event, trigger, player) {
            const result = await player
                .chooseCard("hes", "【百万戳击】：是否用一张牌替换" + get.translation(trigger.player) + "的判定牌？", false)
                .forResult();
            event.result = { bool: !!(result.cards && result.cards.length), cards: result.cards || [] };
        },
        async content(event, trigger, player) {
            const cards = (event.cost_data && event.cost_data.cards) || event.cards;
            const next = player.respond(event.cards, "shuoye_wj_my_baiwan", "highlight", "noOrdering");
            await next;
            if (!next.cards || !next.cards.length) return;
            const target = trigger.player;
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_my_baiwan", 0, player);
            const original = target.judging[0];
            target.judging[0] = next.cards[0];
            if (trigger.orderingCards) trigger.orderingCards.addArray(next.cards);
            game.log(target, "的判定牌改为", next.cards[0]);
            if (original) {
                await player.gain(original, "gain2");
                game.log(player, "获得了原判定牌", original);
                try {
                    if (player.hasUseTarget(original)) {
                        await player.chooseUseTarget(original, "是否使用获得的原判定牌？", false);
                    }
                } catch (e) {}
            }
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_baiwan_judge
    //#noname-kit-begin skill:shuoye_wj_my_shangtiao
    shuoye_wj_my_shangtiao: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: { source: ["damage", "damageEnd"] },
        filter(event, player, name) {
            const target = event.player;
            if (!target?.isAlive() || event._wjBarRestored) return false;
            // 暗置的占位体力常为 1，隐命为 0。已扣血且即将濒死时不能等到 damageEnd。
            // 龙公的免疫还可能清空 _triggered，届时不会再有 damageEnd。
            if (name === "damage" && !(target.hp <= 0) && event._triggered !== null) return false;
            return lib.shuoyeWj.hasNoHpBar(target);
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            if (trigger._wjBarRestored || !target.isAlive() || !lib.shuoyeWj.hasNoHpBar(target)) return;
            trigger._wjBarRestored = true;
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_my_shangtiao", 0, player);
            const owners = lib.shuoyeWj.hiddenBarOwners(target);
            const masked = !!target.storage?.nohp;
            target.maxHp = target.hp = 10;
            // 主机负责游戏判定，各端只按同一份参数恢复本地状态和 UI，不再嵌套广播。
            lib.shuoyeWj.dispatch(function (p, owners, masked) {
                if (!p) return;
                const data = p.storage;
                if (data) {
                    if (masked) {
                        delete data.nohp;
                        data.shuoye_wj_waitReveal = true;
                        data.rawHp = data.rawMaxHp = 1;
                    }
                    if (owners.length) data.shuoye_wj_barsRestored = [...new Set([...(data.shuoye_wj_barsRestored || []), ...owners])];
                    if (data.gzr_hpHidden) data.gzr_hpHidden = false;
                    if (data.gzr_longyu_open) data.gzr_longyu_open = false;
                }
                p._gflib_hpHidden = false;
                if (owners.includes("罪鸽子") || owners.includes("朔")) {
                    try { lib.clbr_removeDom?.(p.playerid + "_hp"); } catch (e) {}
                }
                const hp = p.node?.hp;
                if (!hp) return;
                // 浅上藤乃使用延迟 delete，需同时取消未到期的删除。
                if (owners.includes("fgo_qstn")) {
                    hp.fix?.();
                    delete hp._onEndDelete;
                }
                if (!hp.parentNode) {
                    const anchor = [p.node.name, p.node.count].find(n => n?.parentNode === p);
                    if (anchor) p.insertBefore(hp, anchor);
                    else p.appendChild(hp);
                }
                hp.show?.();
                for (const node of [hp, p.node.hpbg, p.node.hptext]) {
                    if (node?.style) node.style.display = "";
                }
                // 错乱时空用 !important 隐藏三个节点，保留其全屏立绘及死亡样式。
                if ((owners.includes("朔") || owners.includes("莎布·尼古拉斯")) && typeof document !== "undefined") {
                    if (!document.getElementById("shuoye-wj-hp-visible")) {
                        const style = document.createElement("style");
                        style.id = "shuoye-wj-hp-visible";
                        style.textContent = ".heishanyang.shuoye-wj-hp:not(.dead) :is(.hp,.hpbg,.hptext){display:block!important}";
                        document.head.appendChild(style);
                    }
                    p.classList.add("shuoye-wj-hp");
                }
            }, target, owners, masked);
            if (masked) {
                const hooks = lib.hooks?.checkUpdate;
                const sync = lib.shuoyeWj.syncRevealedHp;
                if (hooks && !hooks.includes(sync)) hooks.push(sync);
                sync(target);
            }
            target.update();
            game.log(player, "发动了", "#g【魅影上挑】", "：", target, "获得了", "#y10/10", "的体力条");
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_shangtiao
    //#noname-kit-begin skill:shuoye_wj_my_jianqi
    shuoye_wj_my_jianqi: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        locked: true,
        silent: true,
        popup: false,
        mod: {
            playerEnabled(card, player, target) {
                if (target && typeof target.isOut == "function" && target.isOut()) return true;
            },
        },
        trigger: { player: "useCardToPlayered" },
        filter(event, player) {
            return !!(event.target && typeof event.target.isOut == "function" && event.target.isOut());
        },
        async content(event, trigger, player) {
            const target = trigger.target;
            if (!target) return;
            // 参考本包【兽之七冠】的回归写法：in(true) 清空全部离场来源，
            // 再按 playerid 广播一次（in() 只改主机本地状态，客机的 out 类不会自己去掉）。
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_my_jianqi", 0, player);
            try {
                if (target.isRest && target.isRest()) await target.restEnd();
            } catch (e) {}
            try {
                if (target.isOut()) target.in(true);
            } catch (e) {}
            // 客机也要把“离场”状态去掉，所以用 dispatch（game.broadcastAll 在联机里直接 return）
            lib.shuoyeWj.dispatch(function (pid) {
                try {
                    const p = (lib.playerOL && lib.playerOL[pid]) || (game.playerMap && game.playerMap[pid]);
                    if (!p) return;
                    p.outCount = 0;
                    delete p.outSkills;
                    if (p.classList && p.classList.contains("out")) p.classList.remove("out");
                } catch (e) {}
            }, target.playerid);
            game.log(player, "发动了", "#g【剑气追斩】", "：", target, "回到了游戏");
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_jianqi
    //#noname-kit-begin skill:shuoye_wj_my_shenchong
    shuoye_wj_my_shenchong: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        silent: true,
        popup: false,
        // “一名**其他**角色获得牌后若大于其体力上限…”：不含维吉尔本人
        trigger: { global: "gainAfter" },
        filter(event, player) {
            const target = event.player;
            if (!target || !target.isAlive()) return false;
            if (target === player) return false;
            if (target.storage.shuoye_wj_my_shenchong) return true;
            return target.countCards("h") > target.maxHp;
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_my_shenchong", 0, player);
            if (target.storage.shuoye_wj_my_shenchong) {
                const cards = (trigger.cards || []).filter((card) => target.getCards("hej").includes(card));
                if (cards.length) {
                    await target.discard(cards);
                    game.log(player, "的", "#g【深冲利刺】", "令", target, "弃置新获得的牌");
                }
                return;
            }
            const over = target.countCards("h") - target.maxHp;
            if (over > 0) {
                const cards = target.getCards("h").randomGets(over);
                if (cards.length) await target.discard(cards);
            }
            lib.shuoyeWj.syncState((p) => {
                if (!p.storage) p.storage = {};
                p.storage.shuoye_wj_my_shenchong = true;
            }, target);
            target.addTempSkill("shuoye_wj_my_shenchong_flag", { global: "phaseAfter" });
            game.log(player, "发动了", "#g【深冲利刺】", "：", target, "本回合再获得牌时弃置之");
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_shenchong
    //#noname-kit-begin skill:shuoye_wj_my_shenchong_flag
    shuoye_wj_my_shenchong_flag: {
        equipSkill: true,
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "刺",
        intro: {
            name: "深冲利刺",
            content: "本回合内再获得牌时弃置之",
        },
        onremove(player) {
            lib.shuoyeWj.syncState((p) => {
                delete p.storage.shuoye_wj_my_shenchong;
            }, player);
        },
    },
    //#noname-kit-end skill:shuoye_wj_my_shenchong_flag

    // ==================== 幻影剑 ====================
    //#noname-kit-begin skill:shuoye_wj_hj_jianzhen
    shuoye_wj_hj_jianzhen: {
        init() { lib.shuoyeEquipSync.track(); },
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: true,
        trigger: { player: "damageBegin3" },
        filter(event, player) {
            if (!event.source || event.source === player) return false;
            return player.countCards("h", (card) => get.tag(card, "damage") > 0) > 0;
        },
        async content(event, trigger, player) {
            const result = await player
                .chooseCard("h", "【幻影剑阵】：是否使用一张伤害牌？", function (card) {
                    return get.tag(card, "damage") > 0;
                }, false)
                .forResult();
            const cards = (result && result.cards) || [];
            if (!cards.length) return;
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_hj_jianzhen");
            const card = cards[0];
            try {
                if (player.hasUseTarget(card)) await player.chooseUseTarget(card, "选择目标使用", false);
            } catch (e) {}
            game.log(player, "发动了", "#g【幻影剑阵】");
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_jianzhen
    //#noname-kit-begin skill:shuoye_wj_hj_wanjian
    shuoye_wj_hj_wanjian: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        enable: "phaseUse",
        usable: 1,
        position: "hes",
        filterCard: true,
        selectCard: [1, Infinity],
        // 由下方 useCard 一次性移走实体底牌，useSkill 不提前弃置或移动。
        discard: false,
        lose: false,
        filterTarget(card, player, target) {
            return target !== player;
        },
        selectTarget: [1, Infinity],
        multitarget: true,
        multiline: true,
        filter(event, player) {
            return player.countCards("hes") > 0;
        },
        check(card) {
            if (lib.shuoyeWj.isMarkedEquip(card)) return -1;
            return 6 - get.value(card);
        },
        async content(event, trigger, player) {
            const cards = event.cards, targets = event.targets;
            if (!cards?.length || !targets?.length || !player.isIn()) return;
            // 其他技能可能在 useSkill 时移走底牌，不能用已经离开的牌打出免费杀。
            const owned = player.getCards("hes");
            if (new Set(cards).size !== cards.length || !cards.every(card => owned.includes(card))) return;
            lib.shuoyeHeroFx?.(targets, "sy:shuoye_wj_hj_wanjian", 0, player);
            const next = player.useCard({ name: "sha" }, cards, targets.slice(), false);
            next.baseDamage = cards.length;
            await next;
        },
        ai: {
            order: 6,
            result: {
                target(player, target) {
                    return get.effect(target, { name: "sha" }, player, target);
                },
            },
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_wanjian
    //#noname-kit-begin skill:shuoye_wj_hj_jixi
    shuoye_wj_hj_jixi: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: false,
        trigger: { source: "damageEnd" },
        filter(event, player) {
            return !!(event.player && event.player.isAlive() && event.num > 0);
        },
        async cost(event, trigger, player) {
            const result = await player
                .chooseBool("【急袭】：是否令" + get.translation(trigger.player) + "本回合无法使用牌？")
                // 下发客机时只有全局 get/lib 可用，不能引用这里的 player / trigger：
                // 客机（或托管）会把这个 ai 当普通函数重新构造，闭包变量在下发后是 undefined。
                .set("ai", function () {
                    const evt = get.event();
                    const trig = evt && typeof evt.getTrigger == "function" ? evt.getTrigger() : null;
                    const self = get.player();
                    if (!trig || !trig.player || !self) return true;
                    return get.attitude(self, trig.player) <= 0;
                })
                .forResult();
            event.result = { bool: !!result.bool };
        },
        async content(event, trigger, player) {
            // “本回合无法使用牌”：phaseAfter 在回合流程的最末尾触发（content.js:4313-4314，
            // 不是每个阶段），所以这个临时技正好在“本回合结束”时过期。
            lib.shuoyeHeroFx?.(trigger.player, "sy:shuoye_wj_hj_jixi", 0, player);
            trigger.player.addTempSkill("shuoye_wj_hj_jixi_lock", { global: "phaseAfter" });
            game.log(player, "发动了", "#g【急袭】", "：", trigger.player, "本回合无法使用牌");
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_jixi
    //#noname-kit-begin skill:shuoye_wj_hj_jixi_lock
    shuoye_wj_hj_jixi_lock: {
        equipSkill: true,
        nopop: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        mark: true,
        marktext: "袭",
        intro: {
            name: "急袭",
            content: "本回合无法使用牌",
        },
        mod: {
            cardEnabled(card, player) {
                return false;
            },
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_jixi_lock
    //#noname-kit-begin skill:shuoye_wj_hj_wuyueyu
    shuoye_wj_hj_wuyueyu: {
        shuoyeXujie: true,
        nobracket: true,
        equipSkill: true,
        forced: false,
        mark: true,
        marktext: "雨",
        intro: {
            content: "每回合限一次，其他角色发动技能时，其对自己使用五张【刺杀】，然后你令其失去一个技能",
        },
        // 主动技走 useSkill，触发技和主动调用 logSkill 的技能走 logSkillBegin。
        trigger: { global: ["useSkill", "logSkillBegin"] },
        group: ["shuoye_wj_hj_wuyueyu_reset"],
        filter(event, player) {
            if (player.isDead() || !player.hasSkill("shuoye_wj_hj_wuyueyu")) return false;
            if (player.storage.shuoye_wj_hj_wuyueyu_done) return false;
            const target = event.player;
            if (!target || target === player || target.isDead()) return false;
            if (event.type === "global" || event.type === "equip") return false;
            const info = lib.skill[get.sourceSkillFor(event)];
            return !!info && !info.charlotte && !info.silent && !info.equipSkill && !info.shuoyeXujie;
        },
        async content(event, trigger, player) {
            const target = trigger.player;
            if (player.storage.shuoye_wj_hj_wuyueyu_done || !target.isIn()) return;
            // 在第一张刺杀前记次，防止响应或受伤触发的新技能再次进入五月雨。
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wj_hj_wuyueyu", 0, player);
            lib.shuoyeWj.syncState(p => {
                p.storage.shuoye_wj_hj_wuyueyu_done = true;
            }, player);
            game.log(target, "因", "#g【五月雨】", "对自己使用五张【刺杀】");
            for (let i = 0; i < 5; i++) {
                if (!target.isIn()) return;
                // 刺杀是带 stab 属性的杀。逐张直接使用，不产生额外的获得牌事件。
                const card = game.createCard("sha", "spade", 1, "stab");
                await target.useCard(card, target);
            }
            if (!target.isIn() || !player.isIn()) return;
            const list = target.getSkills(null, false, false).filter(skill => {
                const info = lib.skill[skill];
                return info && !info.fixed && !info.charlotte && !info.silent && !info.equipSkill && !info.shuoyeXujie;
            });
            if (!list.length) return;
            const buttons = list.map(skill => [skill, get.translation(skill)]);
            const result = await player.chooseButton(["令" + get.translation(target) + "失去一个技能", [buttons, "textbutton"]], true)
                .set("ai", function () { return 1; })
                .forResult();
            const skill = result?.links?.[0];
            if (!list.includes(skill) || !target.isIn()) return;
            target.removeSkill(skill);
            if (!target.getSkills(null, false, false).includes(skill)) {
                game.log(player, "令", target, "失去了技能", "#y【" + get.translation(skill) + "】");
            }
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_wuyueyu
    //#noname-kit-begin skill:shuoye_wj_hj_wuyueyu_reset
    // 回合开始时清掉【五月雨】的“本回合已发动”标记
    shuoye_wj_hj_wuyueyu_reset: {
        equipSkill: true,
        charlotte: true,
        silent: true,
        popup: false,
        nopop: true,
        forced: true,
        trigger: { global: "phaseBeforeStart" },
        filter(event, player) {
            return !!(player.storage && player.storage.shuoye_wj_hj_wuyueyu_done);
        },
        content(event, trigger, player) {
            lib.shuoyeWj.syncState((p) => {
                delete p.storage.shuoye_wj_hj_wuyueyu_done;
            }, player);
        },
    },
    //#noname-kit-end skill:shuoye_wj_hj_wuyueyu_reset
};

export default equipSkills;
