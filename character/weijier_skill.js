import { lib, game, ui, get, ai, _status } from "noname";

// ===== 维吉尔 / 魔影 / V 的技能 =====
// 约定：技能 content 里只用全局 lib/game/ui/get/ai/_status，
// 需要下发到客机的函数（broadcastAll / broadcast）不得引用模块闭包变量。

const skills = {
    // ==================== 维吉尔 ====================
    //#noname-kit-begin skill:shuoye_wj_nashou
    shuoye_wj_nashou: {
        // 虚界技“不可被失去”：引擎 removeSkill 对 fixed 技能会直接拒绝（player.js:11473）
        fixed: true,
        // 带样式的技能名必须 nobracket：否则引擎资料框会把它截成「【<s】」导致排版错乱
        // （依据 noname/get/index.js:5054-5062 / :5811-5820，兽尼禄三个带样式技能名同样处理）
        nobracket: true,
        shuoyeXujie: true,
        forced: true,
        locked: true,
        trigger: { global: "roundStart" },
        mark: true,
        intro: {
            mark(dialog, storage, player) {
                const list = player.storage.shuoye_wj_nashou_ids || [];
                if (!list.length) return "尚未因此获得装备";
                dialog.addText(list.map((id) => get.translation(id)).join("、"));
            },
            markcount(storage, player) {
                return (player.storage.shuoye_wj_nashou_ids || []).length;
            },
            content(storage, player) {
                const list = player.storage.shuoye_wj_nashou_ids || [];
                if (!list.length) return "尚未因此获得装备";
                return "已因此获得：" + list.map((id) => get.translation(id)).join("、");
            },
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_nashou");
            let total = 0;
            const targets = game.players.slice();
            for (const target of targets) {
                if (!target || target === player || target.isDead()) continue;
                if (target.hujia > 0) await target.changeHujia(-target.hujia);
                if (target.maxHp !== player.maxHp) {
                    total += Math.abs(target.maxHp - player.maxHp);
                    target.maxHp = player.maxHp;
                    // 上限被调低时把溢出的体力拉回上限（与引擎 loseMaxHp 一致）
                    if (target.hp > target.maxHp) target.hp = target.maxHp;
                    try {
                        target.update();
                    } catch (e) {}
                }
            }
            game.log(player, "发动了", "#g【拿手好戏】", "，移除了其他角色的护甲并统一了体力上限");
            if (total > 0) {
                await player.changeHujia(total);
                game.log(player, "获得了", "#y" + total, "点护甲");
            }
            if (lib.config.extension_朔夜_wj_full_equip) return;
            const got = player.storage.shuoye_wj_nashou_ids || [];
            const skill = lib.skill.shuoye_wj_nashou;
            const id = skill.equipOrder(player).find(name => !got.includes(name));
            if (!id) return;
            const card = skill.createExclusiveEquip(id);
            skill.recordEquips(player, got.concat(id));
            // 原有的获得保护由 weijier_lib.js 处理。
            const evt = player.gain(card, "gain2");
            evt.shuoyeWjUnstealable = true;
            await evt;
            game.log(player, "获得了", card);
        },
        equipOrder(player) {
            return lib.skill.shuoye_wanwo?.limitedWjEquips?.(player) ?? lib.shuoyeWj.equipOrder;
        },
        createExclusiveEquip(id) {
            const suit = {
                shuoye_wj_yanmodao: "spade",
                shuoye_wj_beiaowufu: "club",
                shuoye_wj_meiyingren: "heart",
                shuoye_wj_huanjingjian: "diamond",
            }[id];
            const card = game.createCard(id, suit, 1);
            lib.shuoyeWj.markEquip(card);
            return card;
        },
        recordEquips(player, names) {
            lib.shuoyeWj.syncState((p, ids) => {
                p.storage.shuoye_wj_nashou_ids = ids;
            }, player, names);
            player.syncStorage("shuoye_wj_nashou_ids");
            player.markSkill("shuoye_wj_nashou");
        },
        group: ["shuoye_wj_nashou_start", "shuoye_wj_nashou_keep"],
        mod: {
            ignoredHandcard(card, player) {
                if (lib.shuoyeWj.isMarkedEquip(card)) return true;
                if (lib.shuoyeWj.equipOrder.includes(get.name(card))) return true;
            },
        },
    },
    //#noname-kit-end skill:shuoye_wj_nashou
    shuoye_wj_nashou_start: {
        charlotte: true,
        shuoyeXujie: true,
        silent: true,
        forced: true,
        trigger: { global: "phaseBefore" },
        filter(event, player) {
            return game.phaseNumber === 0 && !!lib.config.extension_朔夜_wj_full_equip &&
                !player.storage.shuoye_wj_nashou_started && player.isIn();
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_nashou");
            player.storage.shuoye_wj_nashou_started = true;
            const skill = lib.skill.shuoye_wj_nashou;
            const names = [];
            for (const id of skill.equipOrder(player)) {
                if (!player.isIn()) break;
                // 直接装备，避免从手牌移入装备区时触发专属装备的回手保护。
                if (!player.getEquip(id)) await player.equip(skill.createExclusiveEquip(id));
                if (player.getEquip(id)) names.push(id);
            }
            skill.recordEquips(player, names);
        },
    },
    //#noname-kit-begin skill:shuoye_wj_nashou_keep
    shuoye_wj_nashou_keep: {
        shuoyeXujie: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        trigger: { global: "loseAfter" },
        filter(event, player) {
            if (event.player !== player) return false;
            const cards = (event.cards || []).filter(
                (card) => card && (lib.shuoyeWj.isMarkedEquip(card) || lib.shuoyeWj.equipOrder.includes(get.name(card))),
            );
            if (!cards.length) return false;
            if (event._shuoyeWjKeep) return false;
            // 因使用而离开的不拦
            const use = typeof event.getParent == "function" ? event.getParent("useCard") : null;
            if (use && use.card && cards.some((card) => card === use.card || (use.cards && use.cards.includes(card)))) return false;
            return true;
        },
        async content(event, trigger, player) {
            trigger._shuoyeWjKeep = true;
            const cards = (trigger.cards || []).filter(
                (card) => card && (lib.shuoyeWj.isMarkedEquip(card) || lib.shuoyeWj.equipOrder.includes(get.name(card))),
            );
            if (!cards.length) return;
            await player.gain(cards, "gain2");
            game.log(player, "的", "#g【拿手好戏】", "使", cards, "回到了手牌区");
        },
    },
    //#noname-kit-end skill:shuoye_wj_nashou_keep
    //#noname-kit-begin skill:shuoye_wj_jizhong
    shuoye_wj_jizhong: {
        nobracket: true,
        shuoyeXujie: true,
        fixed: true,
        forced: true,
        locked: true,
        trigger: { player: ["useCardAfter", "respondAfter"] },
        group: ["shuoye_wj_jizhong_power"],
        async content(event, trigger, player) {
            let count = (player.storage.shuoye_wj_jizhong_n || 0) + 1;
            if (count < 2) {
                lib.shuoyeWj.syncState(
                    (p, num) => {
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_wj_jizhong_n = num;
                    },
                    player,
                    count,
                );
                return;
            }
            count -= 2;
            lib.shuoyeWj.syncState(
                (p, num) => {
                    if (!p.storage) p.storage = {};
                    p.storage.shuoye_wj_jizhong_n = num;
                },
                player,
                count,
            );
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_jizhong");
            await player.draw();
            player.addMark("shuoye_wj_jizhong_power", 1);
            game.log(player, "发动了", "#g【集中】", "，摸一张牌并使下一张使用的牌无限制且伤害/回复量+1");
            // 回合外：可使用一张牌
            if (_status.currentPhase !== player && player.isAlive()) {
                const next = player.chooseToUse("【集中】：你可以使用一张牌");
                if (next && next.set) next.set("prompt", "【集中】：你可以使用一张牌");
                await next;
            }
        },
    },
    //#noname-kit-end skill:shuoye_wj_jizhong
    //#noname-kit-begin skill:shuoye_wj_jizhong_power
    shuoye_wj_jizhong_power: {
        shuoyeXujie: true,
        charlotte: true,
        forced: true,
        popup: false,
        silent: true,
        mark: true,
        marktext: "限",
        intro: {
            name: "集中·无限制",
            content: "接下来无限制且伤害/回复量+1的牌数：$",
        },
        mod: {
            targetInRange(card, player) {
                if (player.countMark("shuoye_wj_jizhong_power") > 0) return true;
            },
            cardUsable(card, player, num) {
                // 「无限制」= 有标记期间这张牌完全不受次数限制，返回 Infinity。
                // 旧写法是 num + 标记数（只 +N），有两个问题：
                //   ① num 不是数字时（引擎部分路径）直接跳过，等于没加；
                //   ② 就算加上，也只是把上限提到“基数+N”，本阶段已经出满时依然发灰。
                // 引擎的判定是 player.countUsed(card) < num（library/index.js:11208），
                // getCardUsable 也是 num - countUsed（player.js:12250），Infinity 两边都成立。
                // 标记在每次使用牌时会被扣 1（useCard0 触发），所以不会真的无限白爨。
                if (player.countMark("shuoye_wj_jizhong_power") > 0) return Infinity;
            },
        },
        trigger: { player: ["useCard0", "recoverBegin"] },
        filter(event, player, name) {
            if (player.countMark("shuoye_wj_jizhong_power") <= 0) return false;
            // 触发名要用 filter 的第三个参数 name（官方【孤脉】prompt2(event, player, name) 同款）。
            // 事件本身的 name 是 "recover" / "useCard"，旧写法 event.name === "recoverBegin" 永远不成立，
            // 后面又被 !event.card 提前 return 掉 —— 集中的“回复量+1”从来没生效过。
            if (name === "recoverBegin") {
                // getParent 找不到祖先时返回 {}（真值），必须传 forced=true 才会返回 undefined
                const use = typeof event.getParent == "function" ? event.getParent("useCard", true) : null;
                return !!(use && use.shuoyeWjPower);
            }
            if (!event.card) return false;
            if (event.name && event.name !== "useCard") return false;
            // 只有“使用牌”才消耗一层：打出（respond 链里的牌）绝不能扣。
            // 引擎的 getParent(level = 1, forced) 在找不到祖先时返回的是 {}（真值），
            // 必须传 forced=true 才会返回 undefined（gameEvent.js:124-127）。
            // 少写这个 true 会把所有“使用”也当成“在 respond 里”全部挡掉，
            // 表现为：只保留无次数限制（mod 不受 filter 影响）、标记永不消耗、伤害/回复量也没 +1。
            // 同一处坑已在 shuoye_sp_fulan_power（character/skill.js:29536）修过。
            if (typeof event.getParent == "function" && event.getParent("respond", true)) return false;
            return true;
        },
        async content(event, trigger, player) {
            if (event.triggername === "recoverBegin") {
                trigger.num += 1;
                return;
            }
            player.removeMark("shuoye_wj_jizhong_power", 1);
            // 不碰 trigger.addCount：引擎在 useCard 第一步（content.js:9179）就已经把使用次数 +1 了，
            // 在 useCard0 里置 addCount=false 拦不住，反而会压掉 nocount 一类“不计入次数”技能的判定。
            // “无次数限制”由本技能的 mod.cardUsable 负责（这也是之前唯一真正生效的部分）。
            trigger.shuoyeWjPower = true;
            const info = get.info(trigger.card, false);
            const current =
                typeof trigger.baseDamage == "number" ? trigger.baseDamage : info && typeof info.baseDamage == "number" ? info.baseDamage : 1;
            trigger.baseDamage = current + 1;
            game.log(player, "的", "#g【集中】", "使", trigger.card, "无任何限制且伤害/回复量+1");
        },
    },
    //#noname-kit-end skill:shuoye_wj_jizhong_power
//#noname-kit-begin skill:shuoye_wj_zhenmoren
    shuoye_wj_zhenmoren: {
        nobracket: true,
        shuoyeXujie: true,
        fixed: true,
        enable: "phaseUse",
        usable: 1,
        filter(event, player) {
            // “所有可用手牌”：折中口径（notarget 牌算可用；其余牌需有合法目标）
            return lib.shuoyeWj.usableHandCards(player).length > 0;
        },
        mark: true,
        intro: {
            content: "expansion",
            markcount: "expansion",
        },
        async content(event, trigger, player) {
            const cards = lib.shuoyeWj.usableHandCards(player);
            if (!cards.length) return;
            const next = player.addToExpansion(cards, player, "give");
            next.gaintag.add("shuoye_wj_zhenmoren");
            await next;
            if (player.getExpansions("shuoye_wj_zhenmoren").length<player.maxHp) lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_zhenmoren");
            await player.draw(cards.length);
            game.log(player, "将所有可用手牌置于武将牌上称为", "#y【能】", "并摸了等量牌");
            lib.shuoyeWj.zhenCheck(player);
        },
        onremove(player, skill) {
            const cards = player.getExpansions(skill);
            if (cards.length) player.loseToDiscardpile(cards);
        },
        // 主动技必须写 ai，否则 AI 永远不会用（技能规范）；这里只用全局 lib，不引用闭包。
        ai: {
            order: 6,
            result: {
                player(player) {
                    if (player.storage.shuoye_wj_zhenmode === true) return 0;
                    const cards = lib.shuoyeWj.usableHandCards(player);
                    if (cards.length < 2) return 0;
                    // 快能进形态了（【能】会被攒到上限）就优先，否则只是把废牌换一轮
                    return cards.length >= Math.max(1, player.maxHp) ? 2 : 0.6;
                },
            },
        },
        group: ["shuoye_wj_zhenmoren_a", "shuoye_wj_zhenmoren_b", "shuoye_wj_zhenmoren_sync"],
    },
//#noname-kit-end skill:shuoye_wj_zhenmoren
//#noname-kit-begin skill:shuoye_wj_zhenmoren_sync
    shuoye_wj_zhenmoren_sync: {
        shuoyeXujie: true,
        charlotte: true,
        forced: true,
        silent: true,
        popup: false,
        trigger: {
            player: ["loseAfter", "loseMaxHpAfter", "gainMaxHpAfter"],
            global: ["gainAfter", "loseAsyncAfter", "equipAfter", "addJudgeAfter", "addToExpansionAfter"],
        },
        filter(event, player) {
            // 他人获得或移动最后一张【能】也要退形态。复合移动可能只触发外层事件。
            if (player.storage.shuoye_wj_zhenmode === true) {
                if (event.name === "lose" && !event.xs?.length) return false;
                return !player.getExpansions("shuoye_wj_zhenmoren").length;
            }
            if (event.player !== player || !["addToExpansion", "loseMaxHp", "gainMaxHp"].includes(event.name)) return false;
            return player.getExpansions("shuoye_wj_zhenmoren").length >= Math.max(1, player.maxHp);
        },
        async content(event, trigger, player) {
            lib.shuoyeWj.zhenCheck(player);
        },
    },
//#noname-kit-end skill:shuoye_wj_zhenmoren_sync
//#noname-kit-begin skill:shuoye_wj_zhenmoren_a
    shuoye_wj_zhenmoren_a: {
        shuoyeXujie: true,
        charlotte: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { global: "useCard1" },
        filter(event, player) {
            if (player.storage.shuoye_wj_zhenmode !== true) return false;
            if (!event.card || event.all_excluded) return false;
            const name = get.name(event.card, event.player);
            return player.getExpansions("shuoye_wj_zhenmoren").some((card) => get.name(card) === name);
        },
        async content(event, trigger, player) {
            const name = get.name(trigger.card, trigger.player);
            const choice = await lib.shuoyeWj.choiceBox(
                player,
                "shuoye_wj_zhenmoren",
                ["①令其无效", "②令其额外结算一次（由使用者摸一张牌）"],
                // 主机算好默认选项，chooseControl 只传数字和选项文本。
                trigger.player && get.attitude(player, trigger.player) <= 0 ? 0 : 1,
            );
            if (!choice || trigger.all_excluded || !player.storage.shuoye_wj_zhenmode) return;
            const expansion = player.getExpansions("shuoye_wj_zhenmoren").filter((card) => get.name(card) === name)[0];
            if (!expansion) return;
            await player.loseToDiscardpile([expansion]);
            lib.shuoyeWj.zhenCheck(player);
            if (choice.indexOf("①") == 0) {
                // 跳过本次用牌的全部效果（含无目标的闪），保留用牌收尾和外层杀的结算。
                trigger.all_excluded = true;
                if (trigger.targets) trigger.targets.length = 0;
                game.log(player, "移去了一个", "#y【能】", "，令", trigger.card, "无效");
            } else {
                trigger.effectCount = (trigger.effectCount || 1) + 1;
                game.log(player, "移去了一个", "#y【能】", "，令", trigger.card, "额外结算一次");
                if (trigger.player && trigger.player.isAlive()) await trigger.player.draw();
            }
        },
    },
//#noname-kit-end skill:shuoye_wj_zhenmoren_a
//#noname-kit-begin skill:shuoye_wj_zhenmoren_b
    shuoye_wj_zhenmoren_b: {
        shuoyeXujie: true,
        charlotte: true,
        popup: false,
        silent: true,
        forced: false,
        trigger: { player: "useCardAfter" },
        filter(event, player) {
            if (player.storage.shuoye_wj_zhenmode !== true) return false;
            if (!player.getExpansions("shuoye_wj_zhenmoren").length) return false;
            return game.countPlayer((current) => current.isAlive() && current !== player) > 0;
        },
        async cost(event, trigger, player) {
            const result = await player
                .chooseBool("【真魔人】：移去一个【能】，令一名角色受到一点伤害？")
                .set("ai", function () {
                    return true;
                })
                .forResult();
            event.result = { bool: !!result.bool };
        },
        async content(event, trigger, player) {
            const result = await player
                .chooseTarget("移去一个【能】，令一名角色受到一点伤害", 1, function (card, player2, target) {
                    return target !== player2;
                })
                .set("ai", function (target) {
                    return get.damageEffect(target, get.player(), get.player()) > 0;
                })
                .forResult();
            if (!result.bool || !result.targets || !result.targets.length) return;
            const expansion = player.getExpansions("shuoye_wj_zhenmoren")[0];
            if (!expansion) return;
            await player.loseToDiscardpile([expansion]);
            lib.shuoyeWj.zhenCheck(player);
            const target = result.targets[0];
            player.line(target, "fire");
            await lib.shuoyeWj.juehui(target, 1, player);
            game.log(player, "移去了一个", "#y【能】", "，对", target, "造成一点伤害");
        },
    },
//#noname-kit-end skill:shuoye_wj_zhenmoren_b
    //#noname-kit-begin skill:shuoye_wj_moying
    shuoye_wj_moying: {
        shuoyeXujie: true,
        fixed: true,
        enable: "phaseUse",
        usable: 1,
        filter(event, player) {
            return player.countCards("h") > 0;
        },
        async content(event, trigger, player) {
            const result = await player
                .chooseCard("h", [1, Infinity], "弃置任意张牌，召唤【魔影】", true)
                .set("ai", function (card) {
                    return 1;
                })
                .forResult();
            const cards = (result && result.cards) || [];
            if (!cards.length) return;
            const num = cards.length;
            await player.discard(cards);
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_moying");
            await lib.shuoyeWj.summonCreate(player, lib.shuoyeWj.moyingId, { hp: num, hand: num, tag: "moying" });
        },
        // 主动技必须写 ai，否则 AI 永远不会用（技能规范）；这里只用全局 lib/game，不引用闭包。
        ai: {
            order: 5,
            result: {
                player(player) {
                    const exists = game.players.concat(game.dead).some(
                        (p) => p && p.isAlive() && p.storage && p.storage.shuoye_master_pid == player.playerid && p.storage.shuoyeWjSummon === "moying",
                    );
                    if (exists) return 0;
                    return player.countCards("h") >= 2 ? 1 : 0;
                },
            },
        },
        group: ["shuoye_wj_moying_qinggang"],
    },
    //#noname-kit-end skill:shuoye_wj_moying
    //#noname-kit-begin skill:shuoye_wj_moying_qinggang
    shuoye_wj_moying_qinggang: {
        shuoyeXujie: true,
        charlotte: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { global: "useCardToPlayered" },
        filter(event, player) {
            if (!player.hasSkill("shuoye_wj_moying")) return false;
            // 联机下事件带 _modparent 重定向，统一走 getParent()（gameEvent.js:124-148），不直接读 .parent
            const parent = typeof event.getParent == "function" ? event.getParent() : null;
            if (!parent || !event.target) return false;
            return (parent.effectCount || 1) > 1;
        },
        async content(event, trigger, player) {
            const target = trigger.target;
            if (!target || !target.isAlive()) return;
            target.addTempSkill("qinggang2");
            if (!target.storage.qinggang2) target.storage.qinggang2 = [];
            target.storage.qinggang2.add(trigger.card);
            try {
                target.markSkill("qinggang2");
            } catch (e) {}
            game.log(trigger.card, "额外结算，", target, "的防具失效");
        },
    },
    //#noname-kit-end skill:shuoye_wj_moying_qinggang
    //#noname-kit-begin skill:shuoye_wj_shijie
    shuoye_wj_shijie: {
        nobracket: true,
        shuoyeXujie: true,
        fixed: true,
        limited: true,
        skillAnimation: true,
        animationColor: "metal",
        mark: true,
        intro: {
            content: "limited",
        },
        init(player) {
            if (!player.storage.shuoye_wj_shijie_used) player.storage.shuoye_wj_shijie_used = false;
            player.storage.shuoye_wj_identity_base = player.storage.shuoye_wj_identity_base || player.identity;
        },
    },
    //#noname-kit-end skill:shuoye_wj_shijie
    //#noname-kit-begin skill:shuoye_wj_shijie_trigger
    shuoye_wj_shijie_trigger: {
        shuoyeXujie: true,
        charlotte: true,
        silent: true,
        popup: false,
        mark: false,
    },
    //#noname-kit-end skill:shuoye_wj_shijie_trigger
    //#noname-kit-begin skill:shuoye_wj_shunshan
    shuoye_wj_shunshan: {
        nobracket: true,
        shuoyeXujie: true,
        fixed: true,
        // 响应入口有两种：chooseToRespond（南蛮/万箭/决斗的“打出”响应），
        // 以及本引擎【杀】的“请使用一张闪响应杀”：chooseToUse + type "respondShan"（card/standard.js:161-181）。
        // 少了 chooseToUse，面对【杀】时技能根本不会出现在按钮里（表现就是“没闪的时候只有取消”）。
        enable: ["chooseToRespond", "chooseToUse"],
        filter(event, player) {
            return !!lib.shuoyeWj.shunshanInfo(event, player);
        },
        position: "hes",
        selectCard: 1,
        // 素材必须是“与需被响应牌同名”的牌（用【杀】响应【杀】、用【南蛮入侵】响应【南蛮入侵】）。
        // 不写 filterCard 的话，引擎（gameEvent.js:757-772 backup）会沿用响应事件原本的 filterCard
        // （杀只能拿【闪】），于是点了瞬闪之后素材只剩【闪】可选。
        // ignoreMod：跳过“本回合不能使用/打出某牌”这类 cardEnabled2 mod（技能属于“必定可以响应”体系）。
        ignoreMod: true,
        filterCard(card, player, event) {
            const evt = event || _status.event;
            const info = lib.shuoyeWj.shunshanInfo(evt, player);
            return !!info && info.cards.includes(card);
        },
        viewAs(cards, player) {
            const info = lib.shuoyeWj.shunshanInfo(_status.event, player);
            return { name: info ? info.need : "shan", shuoyeWjShunshan: true };
        },
        prompt: "将一张与需被响应牌同名的牌当作响应牌使用",
        check(card) {
            return 1 + get.value(card) / 20;
        },
        log: true,
        group: ["shuoye_wj_shunshan_draw"],
        ai: {
            order: 9,
            respondShan: true,
            respondSha: true,
            skillTagFilter(player, tag) {
                const choices = tag === "respondShan" ? ["sha", "wanjian"] : ["nanman", "juedou"];
                const evt = get.event();
                // skip_shan 在生成询问前先查 hasShan，此时还没有 respondTo。
                const name = evt?.respondTo?.[1]?.name || evt?.card?.name;
                const names = choices.includes(name) ? [name] : choices;
                return player.hasCard(card => names.includes(get.name(card, player)), "hes");
            },
        },
    },
    //#noname-kit-end skill:shuoye_wj_shunshan
//#noname-kit-begin skill:shuoye_wj_shunshan_draw
    shuoye_wj_shunshan_draw: {
        shuoyeXujie: true,
        charlotte: true,
        popup: false,
        silent: true,
        forced: true,
        trigger: { player: ["respond", "useCard"] },
        filter(event, player) {
            if (event.skill === "shuoye_wj_shunshan") return true;
            return !!(event.card && event.card.shuoyeWjShunshan);
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_shunshan");
            await player.draw();
            game.log(player, "发动了", "#g【瞬闪】", "，摸了", "#y1", "张牌");
        },
    },
//#noname-kit-end skill:shuoye_wj_shunshan_draw
    //#noname-kit-begin skill:shuoye_wj_bgm
    shuoye_wj_bgm: {
        shuoyeXujie: true,
        fixed: true,
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        // 回合级事件：phaseBeforeStart 在每回合开始时触发（content.js:4148-4150）
        trigger: { global: "phaseBeforeStart" },
        filter(event, player) {
            return !!(event.player && lib.shuoyeWj && typeof lib.shuoyeWj.bgmStart == "function");
        },
        async content(event, trigger, player) {
            // 只有他自己的回合开始才切换；一旦切过就**永久保持**——
            // 别人的回合不再还原 BGM / 背景，直到回主菜单（lib.onfree 里清理）。
            if (trigger.player !== player) return;
            lib.shuoyeWj.bgmStart();
            lib.shuoyeWj.bgStart();
        },
    },
    //#noname-kit-end skill:shuoye_wj_bgm

    // ==================== 魔影 ====================
    //#noname-kit-begin skill:shuoye_wj_moneng
    shuoye_wj_moneng: {
        // 带虚界技标签：只为了“不可被复制 / 夺取 / 无效”（持有者效果由 isXujie 排除召唤物）
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        // 【魔影】的自我约束：不能打主人的主意。
        // 唯一例外是【桃】的**濒死救援**（平时也不能给本体回血）。
        // playerEnabled 的 mod 以“出牌者自己的技能”被问（game/index.js:8486-8511 最后一个参数），
        // 所以写在魔影自己的技能上就只影响魔影。
        // 救援链路：引擎 content._save（content.js:13-45）自己构造 chooseToUse，
        //   filterCard → lib.filter.cardSavable（只看【桃】的 savable: true，不要求自己受伤，
        //   所以魔影满血也能救人，**不需要**再动【桃】的 enable），
        //   filterTarget → 先强制“目标必须是濒死者”，再问 playerEnabled mod。
        // 因此这里只需把“桃 + 主人”的结论定为“主人正在濒死才放行”。
        mod: {
            playerEnabled(card, player, target) {
                try {
                    const pid = player && player.storage && player.storage.shuoye_master_pid;
                    if (pid == null || !target || target.playerid == null) return;
                    if (target.playerid != pid) return;
                    if (get.name(card) == "tao") {
                        // 只用于救濒死的主人（isDying：_status.dying 含它且 hp<=0，player.js:12670-12672）
                        return !!(typeof target.isDying == "function" && target.isDying());
                    }
                    return false;
                } catch (e) {}
            },
        },
        trigger: { global: "useCard1" },
        filter(event, player) {
            // 主人 = 召唤记录里写下的那个 playerid（player.storage.shuoye_master_pid 存的就是主人的 id）。
            // 原来写成 p.storage.shuoye_master_pid == player.storage.shuoye_master_pid，两边都是“主人的id”，
            // find 会命中最先出现的召唤物（通常就是自己）→ 变成“魔影自己出牌额外结算”，维吉尔出牌反而不触发。
            const master = game.players
                .concat(game.dead)
                .find((p) => p && p.playerid == player.storage.shuoye_master_pid);
            if (!master || event.player !== master || !event.card) return false;
            // 装备牌与延时锦囊不做额外结算：它们本来就没有“再结算一次”的意义，
            // 还会把【百万戳击】的“不可响应”、【魔影】的“防具失效”这类日志带出来。
            const type = get.type(event.card);
            return type != "equip" && type != "delay";
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_moneng");
            trigger.effectCount = (trigger.effectCount || 1) + 1;
            game.log(player, "发动了", "#g【魔能】", "，令", trigger.player, "的", trigger.card, "额外结算一次");
        },
    },
    //#noname-kit-end skill:shuoye_wj_moneng
    //#noname-kit-begin skill:shuoye_wj_yingliu
    shuoye_wj_yingliu: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        mark: false,
        trigger: { player: "die" },
        filter(event, player) {
            if (player.storage.shuoye_wj_yingliu_done) return false;
            // 同【魔能】：按 playerid 找主人，不拿两边都等于“主人id”的字段去比
            const master = game.players
                .concat(game.dead)
                .find((p) => p && p.playerid == player.storage.shuoye_master_pid);
            return !!(master && master.isAlive());
        },
        async content(event, trigger, player) {
            player.storage.shuoye_wj_yingliu_done = true;
            const master = game.players
                .concat(game.dead)
                .find((p) => p && p.playerid == player.storage.shuoye_master_pid);
            if (!master || !master.isAlive()) return;
            lib.shuoyeHeroFx?.(master, "sy:shuoye_wj_yingliu");
            const num = Math.max(1, player.maxHp);
            await master.gainMaxHp(num);
            if (master.hp < master.maxHp) await master.recover(Math.min(num, master.maxHp - master.hp));
            game.log(player, "发动了", "#g【影流】", "，", master, "获得了体力上限并回复体力");
        },
    },
    //#noname-kit-end skill:shuoye_wj_yingliu

    // ==================== “V” ====================
    //#noname-kit-begin skill:shuoye_wjv_shouzhang
    shuoye_wjv_shouzhang: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        mod: {
            attackRange(player, num) {
                return num + 1;
            },
        },
        trigger: { player: "useCardToPlayered" },
        filter(event, player) {
            return !!(event.target && event.target !== player);
        },
        silent: true,
        popup: false,
        async content(event, trigger, player) {
            const target = trigger.target;
            if (!target || !target.isAlive()) return;
            lib.shuoyeHeroFx?.(target, "sy:shuoye_wjv_shouzhang", 0, player);
            target.addTempSkill("qinggang2");
            if (!target.storage.qinggang2) target.storage.qinggang2 = [];
            target.storage.qinggang2.add(trigger.card);
            try {
                target.markSkill("qinggang2");
            } catch (e) {}
        },
    },
    //#noname-kit-end skill:shuoye_wjv_shouzhang
    //#noname-kit-begin skill:shuoye_wjv_griffon
    shuoye_wjv_griffon: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        trigger: { player: "phaseBegin" },
        filter(event, player) {
            return game.countPlayer((current) => current.isAlive()) > 1;
        },
        async content(event, trigger, player) {
            // 描述是“令随机角色横置”（单数），这里就是 1 名
            const list = game.players.filter((current) => current.isAlive()).randomGets(1);
            for (const target of list) {
                if (target && target.isAlive() && !target.isLinked()) await target.link(true);
                game.log(player, "发动了", "#g【雷电鸟格里芬】", "，令", target, "横置");
            }
            const linked = game.players.filter((current) => current.isAlive() && current.isLinked());
            const judgeTarget = (linked.length ? linked : game.players.filter((p) => p.isAlive())).randomGet();
            if (!judgeTarget) return;
            lib.shuoyeHeroFx?.(judgeTarget, "sy:shuoye_wjv_griffon", 0, player);
            const card = game.createCard("fulei", "spade", 1);
            await judgeTarget.addJudge(card);
            game.log(player, "令", judgeTarget, "进行了", "#y【浮雷】", "判定");
        },
    },
    //#noname-kit-end skill:shuoye_wjv_griffon
    //#noname-kit-begin skill:shuoye_wjv_heibao
    shuoye_wjv_heibao: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        trigger: { player: "loseAfter" },
        filter(event, player) {
            const cards = (event.cards || []).filter((card) => card && get.name(card) !== "ying");
            return cards.length > 0;
        },
        async content(event, trigger, player) {
            const num = (trigger.cards || []).filter((card) => card && get.name(card) !== "ying").length;
            const list = [];
            for (let i = 0; i < num; i++) list.push(game.createCard("ying", "spade", 1));
            if (num>0) lib.shuoyeHeroFx?.(player, "sy:shuoye_wjv_heibao");
            await player.gain(list, "gain2");
            game.log(player, "发动了", "#g【暗影黑豹】", "，获得了", get.cnNumber(num), "张", "#y【影】");
        },
    },
    //#noname-kit-end skill:shuoye_wjv_heibao
    //#noname-kit-begin skill:shuoye_wjv_heibao_use
    shuoye_wjv_heibao_use: {
        shuoyeXujie: true,
        // “将两张【影】当做任意非因此法使用过的牌使用或打出”
        // 写法参考不死者之王【武库】：chooseButton 选牌名，backup 里把牌当作该牌名用。
        enable: ["chooseToUse", "chooseToRespond"],
        record(player, name) {
            if (!name) return;
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wjv_heibao");
            const used = (player.storage.shuoye_wjv_heibao_used || []).slice(0);
            if (!used.includes(name)) used.push(name);
            lib.shuoyeWj.syncState(
                (p, list) => {
                    if (!p.storage) p.storage = {};
                    p.storage.shuoye_wjv_heibao_used = list;
                },
                player,
                used,
            );
        },
        filter(event, player) {
            if (player.getCards("hes").filter((card) => get.name(card) === "ying").length < 2) return false;
            const used = player.storage.shuoye_wjv_heibao_used || [];
            for (const name of lib.inpile) {
                if (used.includes(name) || !lib.card[name]) continue;
                if (event.filterCard(get.autoViewAs({ name: name }, "unsure"), player, event)) return true;
            }
            return false;
        },
        chooseButton: {
            dialog(event, player) {
                const used = player.storage.shuoye_wjv_heibao_used || [];
                const list = [];
                for (const name of lib.inpile) {
                    if (used.includes(name) || !lib.card[name]) continue;
                    if (event.filterCard(get.autoViewAs({ name: name }, "unsure"), player, event)) {
                        list.push([get.translation(get.type(name)), "", name]);
                    }
                }
                return ui.create.dialog("暗影黑豹", [list, "vcard"], "hidden");
            },
            check(button) {
                const target = get.player();
                const name = button.link[2];
                if (name === "wuxie") return 1;
                if (name === "tao") return target.isDamaged() ? 5 : 1;
                if (name === "sha") return 4;
                if (name === "shan") return 3;
                return 0;
            },
            backup(links, player) {
                return {
                    filterCard(card) {
                        return get.name(card) === "ying";
                    },
                    selectCard: 2,
                    position: "hes",
                    complexCard: true,
                    viewAs: { name: links[0][2] },
                    popname: true,
                    onuse(result, player) {
                        lib.skill.shuoye_wjv_heibao_use.record(player, result.card?.name);
                    },
                    onrespond(event, player) {
                        lib.skill.shuoye_wjv_heibao_use.record(player, event.card?.name);
                    },
                };
            },
            prompt(links, player) {
                return "将两张【影】当作" + get.translation(links[0][2]) + "使用或打出";
            },
        },
        ai: {
            order: 8,
            result: {
                player(player) {
                    return player.countCards("hes", (card) => get.name(card) === "ying") >= 2 ? 1 : 0;
                },
            },
        },
    },
    //#noname-kit-end skill:shuoye_wjv_heibao_use
    //#noname-kit-begin skill:shuoye_wjv_emeng
    shuoye_wjv_emeng: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        mod: {
            globalTo(from, to, num) {
                if (to && to.hasSkill && to.hasSkill("shuoye_wjv_emeng")) return num + 1;
            },
        },
        trigger: { source: "damageBegin3" },
        filter(event, player) {
            const target = event.player;
            if (!target || target === player) return false;
            if (!target.isAlive()) return false;
            // 攻击范围内不包含你
            let inRange = false;
            try {
                inRange = target.inRange(player);
            } catch (e) {
                inRange = false;
            }
            return !inRange;
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(trigger.player, "sy:shuoye_wjv_emeng", 0, player);
            trigger.num += 1;
            game.log(player, "发动了", "#g【噩梦石头人】", "，对", trigger.player, "造成的伤害+1");
        },
    },
    //#noname-kit-end skill:shuoye_wjv_emeng
    //#noname-kit-begin skill:shuoye_wjv_morenxin
    shuoye_wjv_morenxin: {
        shuoyeXujie: true,
        nobracket: true,
        forced: true,
        locked: true,
        // “一名角色于其回合内首次造成伤害时，来源视为你”：监听的是**别人**的伤害来源判定，
        // 所以角色必须是 global；写 source 的话只会在技能持有者（V）自己是伤害来源时触发，
        // 那样这个技能等于永远不生效（引擎规则：trigger 的 key 就是“谁充当这个角色”）。
        // 时机从 damageSource 改到 damageBefore：
        //   damageSource 在伤害流程的**最后一步**（content.js:11354-11358），此时体力结算(11251)、
        //   伤害统计(11239-11244)、濒死/阵亡归属(11292) 都已经用原来源算完，
        //   那里再改 trigger.source 只能影响 damageEnd 类技能 → “来源视为你”等于没生效（不好算击杀/复活）。
        //   damageBefore 是伤害事件的第一步（gameEvent.js:227），官方改伤害来源就用它
        //   （character/mobile.js:17326、character/tw.js:4556 同款写法）。
        trigger: { global: "damageBefore" },
        filter(event, player) {
            const source = event.source;
            if (!source || source === player) return false;
            // 视为伤害（unreal）不参与来源判定
            if (event.unreal) return false;
            // “于其回合内首次”：必须是伤害来源自己的回合（_status.currentPhase 在一个回合内不变）
            if (_status.currentPhase !== source) return false;
            // 本回合已经触发过一次：标记挂在伤害来源身上，由下面的 reset 在回合开始时清掉
            return !(source.storage && source.storage.shuoye_wjv_morenxin_done);
        },
        async content(event, trigger, player) {
            const source = trigger.source;
            if (source && source.storage) {
                // 标记要落在主机自己的对象上：game.broadcastAll 在联机里直接 return（game/index.js:1723-1726），
                // 只靠它的话主机这边标记根本没写上，一个回合内会每次都触发。
                source.storage.shuoye_wjv_morenxin_done = true;
                game.broadcastAll((p) => {
                    if (p.storage) p.storage.shuoye_wjv_morenxin_done = true;
                }, source);
            }
            lib.shuoyeHeroFx?.(player, "sy:shuoye_wjv_morenxin");
            trigger.source = player;
            game.log(player, "发动了", "#g【魔人之心】", "，", source || "该角色", "本次伤害的来源视为", player);
        },
        group: ["shuoye_wjv_morenxin_reset"],
    },
    //#noname-kit-end skill:shuoye_wjv_morenxin
    //#noname-kit-begin skill:shuoye_wjv_morenxin_reset
    // 回合开始清掉「本回合已触发」标记（phaseBeforeStart 是回合级事件，content.js:4148-4150）
    shuoye_wjv_morenxin_reset: {
        shuoyeXujie: true,
        charlotte: true,
        silent: true,
        popup: false,
        nopop: true,
        forced: true,
        trigger: { global: "phaseBeforeStart" },
        filter(event, player) {
            return !!(event.player && event.player.storage && event.player.storage.shuoye_wjv_morenxin_done);
        },
        content(event, trigger, player) {
            // 同【魔人之心】：主机本地先清（联机下 broadcastAll 不执行），再广播给局域网客机
            try {
                if (trigger.player && trigger.player.storage) delete trigger.player.storage.shuoye_wjv_morenxin_done;
            } catch (e) {}
            game.broadcastAll((p) => {
                if (p.storage) delete p.storage.shuoye_wjv_morenxin_done;
            }, trigger.player);
        },
    },
    //#noname-kit-end skill:shuoye_wjv_morenxin_reset
    //#noname-kit-begin skill:shuoye_wjv_enemy
    shuoye_wjv_enemy: {
        shuoyeXujie: true,
        charlotte: true,
        silent: true,
        popup: false,
        mark: false,
        ai: {
            threaten: 1.6,
        },
    },
    //#noname-kit-end skill:shuoye_wjv_enemy
    //#noname-kit-begin skill:shuoye_wj_ciyuanjue_debug
    // 【次元斩·绝（调试）】：只有扩展设置「次元斩·绝调试」开启时才挂到维吉尔身上
    // （判定见 character/index.js），主动对一名角色走一遍完整结算，用于现场看表现。
    shuoye_wj_ciyuanjue_debug: {
        shuoyeXujie: true,
        // 带样式的技能名必须 nobracket（否则资料框会把它截成「【<s】」）
        nobracket: true,
        enable: "phaseUse",
        filter(event, player) {
            return game.countPlayer((current) => current.isAlive()) > 0;
        },
        selectTarget: 1,
        filterTarget(card, player, target) {
            return !!target && target.isAlive();
        },
        async content(event, trigger, player) {
            const target = event.targets[0];
            if (!target || !target.isAlive()) return;
            player.line(target, "fire");
            game.log(player, "发动了", "#g【次元斩·绝（调试）】", "，令", target, "进入完整结算");
            // 1 点伤害记录 → 翻倍结算（与【虚无刀界】触发的那一套完全一致）
            await lib.shuoyeWj.ciyuanjueSettle(player, target, [{ num: 1 }]);
        },
        ai: {
            order: 6,
            result: {
                target(player, target) {
                    return get.damageEffect(target, player, player) - 0.5;
                },
            },
        },
    },
    //#noname-kit-end skill:shuoye_wj_ciyuanjue_debug
};

export default skills;
