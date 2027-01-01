import { lib, game, get, _status } from "noname";
import { installPortal } from "./doomFx.js";
import { installRules } from "./doomRules.js";

const term = "shuoye_doom_term";
const mystery = "神秘效果";

/* 保留完整定义及分段供维护，游戏内的翻译、词条和弹窗只使用短文案。
const definition = "包含虚界技效果，你使用牌无任何限制，受到伤害，且你的体力不可被除自身技能外调整/修改，你免疫非因使用或打出失去牌，你的牌/回合/伤害/阶段/技能不可被转化，删除，无效或他人使用，修改目标/结算，不可被打断，不可被插入，跳过，终止，修改顺序，修改，修改来源/目标，胜利条件无法被修改，游戏开始前至模式基础胜利条件达成前无法触发胜利结算，强制进入对局进行战斗，且其他角色的区域内牌数之和大于10后弃至10，然后本局游戏不可获得牌，且若此时在其回合内，强制结束回合，其回合外所有技能失效且不可使用牌，其他角色的体力值除因正常受到伤害或你的技能效果而减少外，不可被以任何形式调整、修改、锁定、恢复、重置或替代。其他角色回合外不可因你的技能外造成伤害，你造成伤害致其体力值不大于0时触发超绝毁即死，其他角色不可调离，交换座位，每轮仅能执行一个回合，一轮游戏内只能使用至多10张牌，只能发动至多10次技能，任一上限达到后，若于其回合内，强制结束回合，若未结束，非其回合内或其本回合使用牌/发动技能超过10，其受到等同于其体力上限的伤害，其他角色的体力上限初始强制固定为10，且不可因除你技能外变更，护甲固定为0，召唤物改为令你恢复一点体力，牌堆摸空时新增一副牌而非平局。绝对免疫除自己技能以外的伤害，其他角色一回合内思考总时长超过60S时受到超绝毁即死，不可被移除游戏，放逐至游戏外，不可删除角色本体、替换玩家对象，使你不再属于存活角色，所有角色不可因你的技能之外的方式更改阵营，其他角色不可冻结结算，你的角色本体、存在状态、存活状态、武将牌、玩家归属、身份、阵营及胜负判定资格不可被其他角色或外部效果修改、替换、移除、抹除、封印、调离或以任何形式干涉。你不可被强制发动自身技能，任何效果不可被伪装为你的技能或由你产生的效果。游戏开始时锁定本局游戏的基础规则、身份、阵营及胜利条件。其他角色不可通过改变上述规则所依赖的判定信息使你失败。你造成的伤害必定生效，无视一切伤害免疫、体力锁定、伤害防止、伤害替代及存活保护效果。若伤害未能正常扣减对应体力值，则直接对其执行超绝毁即死。若其他角色通过任何方式导致正常游戏流程无法继续，则对其执行超绝毁即死。此技能的所有限制及惩罚效果均不作用于与你拥有共同胜利条件的友方角色。";
const topics = [
    ["用牌与体力", "包含虚界技效果"],
    ["结算保护", "你的牌/回合/伤害"],
    ["胜利条件", "胜利条件无法被修改"],
    ["区域上限", "且其他角色的区域内牌数"],
    ["回合外限制", "其回合外所有技能失效"],
    ["体力限制", "其他角色的体力值除因"],
    ["伤害与即死", "其他角色回合外不可因"],
    ["每轮上限", "其他角色不可调离"],
    ["超限惩罚", "任一上限达到后"],
    ["体力与护甲", "其他角色的体力上限初始"],
    ["召唤与牌堆", "召唤物改为"],
    ["免伤与限时", "绝对免疫除自己技能"],
    ["在场保护", "不可被移除游戏"],
    ["身份与阵营", "所有角色不可因你的技能之外"],
    ["技能来源", "你不可被强制发动"],
    ["规则锁定", "游戏开始时锁定本局"],
    ["伤害生效", "你造成的伤害必定生效"],
    ["阻断流程", "若其他角色通过任何方式"],
    ["友方豁免", "此技能的所有限制"],
];
*/
const text = {
    world: ["两世之间", "游戏开始时，你将所有其他角色随机归为至多三个阵营，然后你独自为战。你的摸牌数=其他角色体力值之和。"],
    fog: ["无尽黑雾", "你的回合开始时，可令其他角色依次选择是否进入【黑雾】，其回合开始时，可受到至少一点来源为你的伤害，然后对你造成等量伤害。"],
    thief: ["众生皆盗", "每名角色的回合开始时，其可与你同时失去一点体力上限，然后其视为使用一张【诸葛连弩】，且所有牌均可视为【杀】"],
    prison: ["天狱反转", "每回合限一次，你使用牌数超过其他角色本轮使用总牌数时，或你回合结束时，体力上限-1，并令一名角色超绝毁即死。"],
    duel: ["唯我斗界", "你的回合开始时，若场上只剩你与一名其他角色，其受到你造成的等同于你体力上限的伤害。"],
};
const tag = {
    shuoyeXujie: true, fixed: true, unique: true, superCharlotte: true, nobracket: true,
    forced: true, popup: false, firstDo: true, forceunique: true,
};
const skills = {
    world: {
        // 直接入座、替补和模式换将都可能绕过图鉴的预约标记。
        init(player) { lib.shuoyeDoom?.observe?.(player); },
        trigger: { global: "gameStart", player: "phaseDrawBegin2" },
        priority: 100000,
        filter(event, player) { return lib.shuoyeDoom.isOwner(player) && player.isIn(); },
        async content(event, trigger, player) {
            const d = lib.shuoyeDoom;
            if (event.triggername === "gameStart") {
                player.logSkill("shuoye_doom_world");
                d.fx(player, "world");
                await d.checkZones();
            } else {
                trigger.numFixed = true;
                trigger.num = d.drawCount();
                trigger.attachDraw = [];
            }
        },
        mod: {
            cardUsable() { return Infinity; },
            targetInRange() { return true; },
            maxHandcardFinal() { return Infinity; },
            // 虚界技放开了用牌限制。托管不应主动尝试原本没有出牌方式的牌（如【毒】），
            // 否则引擎会反复对空目标评分。手动操作、响应和技能转化不受影响。
            aiOrder(player, card, order) {
                const e = get.event();
                if (order <= 0 || e?.name !== "chooseToUse" || e.type !== "phase" || e.skill) return;
                const info = get.info(card);
                if (info && !info.enable && !info.notarget && !info.filterTarget && info.selectTarget == null) return -1;
            },
        },
    },
    duel: {
        trigger: { player: "phaseBegin" }, priority: 50000,
        filter(event, player) { return lib.shuoyeDoom.isOwner(player) && player.isIn() && game.players.length === 2; },
        async content(event, trigger, player) {
            const target = game.players.find(p => p !== player);
            if (!target) return;
            player.logSkill("shuoye_doom_duel", target);
            await lib.shuoyeDoom.hit(target, player.maxHp);
        },
    },
    fog: {
        trigger: { global: "phaseBegin" }, priority: 40000,
        filter(event, player) {
            return lib.shuoyeDoom.isOwner(player) && player.isIn() && (event.player === player || !!lib.shuoyeDoom.row(event.player)?.fog);
        },
        async content(event, trigger, player) {
            const d = lib.shuoyeDoom, current = trigger.player;
            if (current === player) {
                const list = game.players.filter(p => d.enemy(p) && !d.row(p).fog).sortBySeat(player);
                if (!list.length || !await player.chooseBool("无尽黑雾：令其他角色依次选择是否进入【黑雾】？").set("ai", () => true).forResult("bool")) return;
                player.logSkill("shuoye_doom_fog");
                d.fx(player, "fog");
                for (const p of list) {
                    if (!p.isIn() || !player.isIn() || _status.over) continue;
                    const ok = await p.chooseBool("是否进入【黑雾】？", "进入后，每个回合开始时可受到杜姆的伤害，并向其返还等量伤害。").set("ai", () => true).forResult("bool");
                    if (ok && p.isIn() && d.enemy(p)) {
                        d.row(p).fog = true;
                        d.sync(p);
                        game.log(p, "进入了", "#g【黑雾】");
                    }
                }
                return;
            }
            const max = Math.max(1, Math.floor(current.hp));
            const result = await current.chooseNumbers("无尽黑雾：选择伤害点数，或取消", [
                { prompt: "受到杜姆的伤害，然后对其造成等量伤害", min: 1, max }
            ]).set("processAI", function () {
                return get.event().player.hp > 1 ? [1] : false;
            }).forResult();
            const n = result?.numbers?.[0];
            if (!result?.bool || !current.isIn() || !Number.isInteger(n) || n < 1 || n > max) return;
            player.logSkill("shuoye_doom_fog", current);
            await d.exchange(current, n);
        },
    },
    thief: {
        trigger: { global: "phaseBegin" }, priority: 30000,
        global: "shuoye_doom_sha",
        filter(event, player) {
            return lib.shuoyeDoom.isOwner(player) && player.isIn() && event.player.isIn() && !!lib.shuoyeDoom.row(event.player);
        },
        async content(event, trigger, player) {
            const p = trigger.player, d = lib.shuoyeDoom;
            const ok = await p.chooseBool("众生皆盗：是否与杜姆同时失去一点体力上限？", "视为使用一张【诸葛连弩】，本回合所有牌均可视为【杀】。").set("ai", function () {
                const p = get.event().player;
                return p.maxHp > 1 && p.countCards("h") > 1 && (!lib.shuoyeDoom.isOwner(p) || p.hp < p.maxHp);
            }).forResult("bool");
            if (!ok || !p.isIn() || !player.isIn()) return;
            player.logSkill("shuoye_doom_thief", p);
            await d.pay([...new Set([p, player])]);
            if (!p.isIn() || _status.over) return;
            d.row(p).sha = true;
            d.sync(p);
            await p.useCard({ name: "zhuge", isCard: true }, p, false);
        },
    },
    prison: {
        trigger: { player: ["useCardAfter", "phaseEnd"] }, priority: 25000,
        filter(event, player) {
            return lib.shuoyeDoom.isOwner(player) && player.isIn() && lib.shuoyeDoom.canPrison(event);
        },
        async content(event, trigger, player) {
            const d = lib.shuoyeDoom;
            if (trigger.name !== "phase") {
                d.turn.asked = true;
                const index = await player.chooseControl("立即发动", d.current() === player ? "等到回合结束" : "本回合不发动")
                    .set("prompt", "天狱反转：本轮用牌数已超过其他角色之和")
                    .set("ai", () => 0).forResult("index");
                if (index !== 0) return;
            }
            d.turn.used = true;
            const t = await player.chooseTarget(true, "天狱反转：体力上限−1，令一名角色超绝毁即死", function (card, player, target) {
                // 保留手动选自己的规则。强制选择即使只有负分也会选，托管时须直接排除自身。
                return target.isIn() && (target !== player || player.isMine() || player.isOnline());
            }).set("chessForceAll", true).set("ai", function (target) {
                return target === get.event().player ? -9999 : 1 + target.hp;
            }).forResult("targets");
            const target = t?.[0];
            if (!target?.isIn()) return;
            player.logSkill("shuoye_doom_prison", target);
            await d.sentence(target);
        },
    },
};

export function installDoom(pack) {
    const id = "shuoye_doom";
    pack.character[id] = {
        sex:"male", group:"devil", hp:828, maxHp:828, hujia:0, isAiForbidden:true,
        skills:Object.keys(text).map(k => "shuoye_doom_" + k),
        img:"extension/朔夜/image/shuoye_doom.jpg", trashBin:[],
    };
    pack.characterTitle[id] = "毁灭博士";
    pack.characterIntro[id] = "公报私仇的小丑";
    pack.characterFilter[id] = () => false;
    pack.translate[id] = "维克多·冯·杜姆";
    pack.translate[term] = "虚界技（超）";
    pack.translate[term + "_info"] = mystery;
    lib.poptip.add({
        id:term, name:pack.translate[term], info:mystery,
        dialog(node) {
            node.classList.add("sy-doom-hint");
            node.add('<span class="sy-doom-ink">' + mystery + '</span>');
            return node;
        },
    });
    for (const [key, [name, info]] of Object.entries(text)) {
        const skill = "shuoye_doom_" + key;
        pack.skill[skill] = { ...tag, ...skills[key] };
        pack.translate[skill] = name;
        pack.translate[skill + "_ab"] = name;
        pack.translate[skill + "_info"] = get.poptip(term) + '<span class="sy-doom-ink">，' + info + '</span>';
    }
    pack.skill.shuoye_doom_sha = {
        nobracket: true,
        enable: ["chooseToUse", "chooseToRespond"], position: "hesjx",
        filter(event, player) { return !!lib.shuoyeDoom.row(player)?.sha && player.countCards("hesjx") > 0; },
        filterCard: true, viewAs: { name:"sha" },
        viewAsFilter(player) { return !!lib.shuoyeDoom.row(player)?.sha && player.countCards("hesjx") > 0; },
        check(card) { return 6 - get.value(card); },
        ai: { respondSha:true, skillTagFilter(p) { return !!lib.shuoyeDoom.row(p)?.sha; } },
    };
    pack.translate.shuoye_doom_sha = pack.translate.shuoye_doom_sha_ab = text.thief[0];
    pack.translate.shuoye_doom_sha_info = '<span class="sy-doom-ink">你可以将一张牌当【杀】使用或打出。</span>';
    installRules(pack.character[id].skills);
    installPortal();
}
