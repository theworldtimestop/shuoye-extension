import { lib, game, get, _status } from "noname";
import { installPortal } from "./doomFx.js";
import { installSuperXujie } from "./doomRules.js";

const term = "shuoye_doom_term";
const mystery = "神秘效果";

/* 虚界技（超）的完整定义只在源码中保留。翻译、技能说明、词条和弹窗统一使用 mystery。
const topics = [
    ["生效时机", "包含虚界技效果。确定你出战时即获得以下效果，先于开局结算生效，直至本局结束。选将时即保护出战所需的座位和武将牌。中途入场时立即生效。你同时拥有多个虚界技（超）时，这些效果只生效一次。"],
    ["开局保护", "自选将起，其他角色不能阻止你出战，不能使你濒死、即死、离场或被替换，也不能提前结束对局。其他角色在游戏开始前或开始时获得的效果，即使先于你生效，或在技能失去、武将变更后仍然生效，也不能绕过本规则。"],
    ["胜负判定", "强制进入对局进行战斗。游戏开始时锁定本局的基础规则、身份、阵营及胜利条件。除你的技能外，任何效果均不能改变这些规则、篡改判定所依据的信息，或提前宣布胜利、失败、平局。依【两世之间】划分阵营后，仅当场上只剩一个存活阵营时该阵营获胜，阵亡的同阵营角色共享结果。若同时全灭则平局。"],
    ["本体与归属", "你的角色本体、存在状态、存活状态、武将牌、座位、玩家归属、身份、阵营及胜负判定资格不可被其他角色或外部效果修改、替换、移除、抹除、封印、调离或以任何形式干涉。你不会被操控、放逐至游戏外或被强制判为死亡，受到上述干涉时恢复原有状态。"],
    ["技能保护", "你的虚界技（超）及其触发时机不可被复制、夺取、交换、删除、改写、封印或无效。你不会获得原有技能以外的技能。自确定出战起，任何外部换将、增添副将或重置武将牌的效果均不能清空你的状态，也不能令你获得、保留或触发其他武将的技能。即使其他效果禁止触发技能或移除触发时机，你的技能满足条件时仍必定正常触发，保留原有选择权。相同时机同一技能只结算一次。其他角色不能强制你发动技能，也不能伪装成你或你的技能产生效果。"],
    ["用牌与获牌", "你使用牌无次数、距离及外部限制，手牌上限无限。你必定可以响应其他角色的牌。你获得的牌不可被取消或改由他人获得。除你自己使用或打出牌外，你不会失去牌。其他角色不能以获得、弃置、移至其他区域、改作装备或判定牌等方式转移你的牌，也不能截取你正在使用或打出的牌。"],
    ["行动与结算", "你的牌、回合、阶段、伤害和技能不可被他人使用、转化、删除、无效、打断、插入、跳过、终止、重放或追加结算，其顺序、来源、目标、数值及结算方式不可被外部效果修改。你免疫翻面，区域不可被废除，正常执行各阶段。"],
    ["体力与免疫", "除你自身的技能外，你的体力、体力上限及护甲不可被调整、修改或替代。你绝对免疫自身技能以外的伤害及即死，包括绝毁、神圣伤害、真实伤害、灵魂伤害和不触发技能的伤害。由【无尽黑雾】产生的等量反伤属于你自身技能的效果，即使对方因此死亡也照常结算，双方结算完毕后再判胜。"],
    ["伤害与即死", "你造成的伤害必定生效，无视护甲、伤害免疫、体力锁定、伤害防止、伤害替代及存活保护。若伤害未能正常扣减对应体力值，或使目标体力值不大于0，则对其执行超绝毁即死。超绝毁即死不经过濒死或求救，无视即死抗性和死亡替代，被处决的角色不能复活或重新入场。"],
    ["阵营与体力", "所有角色不可因你的技能以外的方式更改阵营。其他角色不可调离或交换座位，初始体力上限固定为10，初始体力至多为10，护甲固定为0。除你的技能外，其体力上限不可变更。其体力值除因正常受到伤害或你的技能效果而减少外，不可被以任何形式调整、修改、锁定、恢复、重置或替代。"],
    ["区域上限", "其他角色的手牌区、装备区、判定区、特殊区和扩展区中的牌数合计超过10时，弃至10张，此后本局游戏不可再获得牌。若此时在其回合内，强制结束该回合。起始发牌及直接置入区域的牌同样计入。"],
    ["回合与次数", "其他角色每轮仅能执行一个回合，回合外所有技能失效且不可使用牌，除你的技能效果外不可造成伤害。每轮至多使用10张牌、发动10次技能，两项分别计数。牌或技能的额外结算及对同一目标的重复结算各计入对应次数，正常结算多个不同目标不重复计次。"],
    ["超限惩罚", "任一上限达到时，若在其回合内，完成本次结算后强制结束回合。若无法结束、此时不在其回合内或仍试图超过任一上限，其受到等同于其体力上限的伤害。"],
    ["召唤与牌堆", "召唤物改为令你恢复1点体力。牌堆摸空时，按本局牌表和禁牌设置新增一副牌，不因此判为平局。"],
    ["限时与阻断", "其他角色不可冻结结算。其于一个回合内累计思考超过60秒、以技能持续阻断对局超过60秒，或在同一次技能结算中连续99次尝试同一被阻止的操作时，对其执行超绝毁即死。正常菜单暂停、动画和等待网络不算作技能阻断。"],
    ["友方豁免", "此技能的所有限制及惩罚效果均不作用于与你拥有共同胜利条件的友方角色。"],
];
const definition = topics.map(([, description]) => description).join("");
*/
const text = {
    world: ["两世之间", "游戏开始时，你将所有其他角色随机归为至多三个阵营，然后你独自为战。你的摸牌数=其他角色体力值之和。"],
    fog: ["无尽黑雾", "你的回合开始时，可令其他角色依次选择是否进入【黑雾】，其回合开始时，可受到至少一点来源为你的伤害，然后对你造成等量伤害。"],
    thief: ["众生皆盗", "每名角色的回合开始时，其可与你同时失去一点体力上限，然后其视为使用一张【诸葛连弩】，且所有牌均可视为【杀】"],
    prison: ["天狱反转", "每回合限一次，你使用牌数超过其他角色本轮使用总牌数时，或你回合结束时，体力上限-1，并令一名角色超绝毁即死。"],
    duel: ["唯我斗界", "你的回合开始时，若场上只剩你与一名其他角色，其受到你造成的等同于你体力上限的伤害。"],
};
const superXujie = {
    shuoyeXujie: true, shuoyeXujieSuper: true,
    fixed: true, unique: true, superCharlotte: true, nobracket: true,
    forced: true, popup: false, firstDo: true, forceunique: true,
    // 直接入座、替补和模式换将都可能绕过图鉴的预约标记。任一原生技能先初始化都能接入。
    init(player) { lib.shuoyeDoom?.observe?.(player); },
};
const skills = {
    world: {
        trigger: { global: "gameStart", player: "phaseDrawBegin2" },
        priority: 100000,
        filter(event, player) { return lib.shuoyeDoom.isOwner(player) && player.isIn(); },
        async content(event, trigger, player, d) {
            if (event.triggername === "gameStart") {
                player.logSkill("shuoye_doom_world");
                d.fx(player, "world");
            } else {
                trigger.numFixed = true;
                trigger.num = d.drawCount();
                trigger.attachDraw = [];
            }
        },
    },
    duel: {
        trigger: { player: "phaseBegin" }, priority: 50000,
        filter(event, player) { return lib.shuoyeDoom.isOwner(player) && player.isIn() && game.players.length === 2; },
        async content(event, trigger, player, d) {
            const target = game.players.find(p => p !== player);
            if (!target) return;
            player.logSkill("shuoye_doom_duel", target);
            await d.hit(target, player.maxHp);
        },
    },
    fog: {
        trigger: { global: "phaseBegin" }, priority: 40000,
        filter(event, player) {
            return lib.shuoyeDoom.isOwner(player) && player.isIn() && (event.player === player || !!lib.shuoyeDoom.row(event.player)?.fog);
        },
        async content(event, trigger, player, d, commit) {
            const current = trigger.player;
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
            if (!d.enemy(current) || !d.row(current).fog) return;
            const max = Math.max(1, Math.floor(current.hp));
            const result = await current.chooseNumbers("无尽黑雾：选择伤害点数，或取消", [
                { prompt: "受到杜姆的伤害，然后对其造成等量伤害", min: 1, max }
            ]).set("processAI", function () {
                return get.event().player.hp > 1 ? [1] : false;
            }).forResult();
            const n = result?.numbers?.[0];
            if (!result?.bool || !current.isIn() || !Number.isInteger(n) || n < 1 || n > max) return;
            player.logSkill("shuoye_doom_fog", current);
            await commit(n);
        },
    },
    thief: {
        trigger: { global: "phaseBegin" }, priority: 30000,
        global: "shuoye_doom_sha",
        filter(event, player) {
            return lib.shuoyeDoom.isOwner(player) && player.isIn() && event.player.isIn() && !!lib.shuoyeDoom.row(event.player);
        },
        async content(event, trigger, player, d, commit) {
            const p = trigger.player;
            const ok = await p.chooseBool("众生皆盗：是否与杜姆同时失去一点体力上限？", "视为使用一张【诸葛连弩】，本回合所有牌均可视为【杀】。").set("ai", function () {
                const p = get.event().player;
                return p.maxHp > 1 && p.countCards("h") > 1 && (!lib.shuoyeDoom.isOwner(p) || p.hp < p.maxHp);
            }).forResult("bool");
            if (!ok || !p.isIn() || !player.isIn()) return;
            player.logSkill("shuoye_doom_thief", p);
            if (!await commit()) return;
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
        async content(event, trigger, player, d, commit) {
            if (trigger.name !== "phase") {
                d.turn.asked = true;
                const index = await player.chooseControl("立即发动", d.current() === player ? "等到回合结束" : "本回合不发动")
                    .set("prompt", "天狱反转：本轮用牌数已超过其他角色之和")
                    .set("ai", () => 0).forResult("index");
                if (index !== 0) return;
            }
            const t = await player.chooseTarget(true, "天狱反转：体力上限−1，令一名角色超绝毁即死", function (card, player, target) {
                // 保留手动选自己的规则。强制选择即使只有负分也会选，托管时须直接排除自身。
                return target.isIn() && (target !== player || player.isMine() || player.isOnline());
            }).set("chessForceAll", true).set("ai", function (target) {
                return target === get.event().player ? -9999 : 1 + target.hp;
            }).forResult("targets");
            const target = t?.[0];
            if (!target?.isIn()) return;
            player.logSkill("shuoye_doom_prison", target);
            await commit(target);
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
            // 引擎用落点的上两级节点识别词条。文字直接放在 content 内，鼠标移入时保留技能面板。
            node.content.classList.add("sy-doom-ink");
            node.content.textContent = mystery;
            // 只关闭当前词条，避免触屏合成的点击落到下层技能界面。
            node.setAttribute("role", "button");
            node.setAttribute("aria-label", mystery + "，点击关闭");
            node.tabIndex = 0;
            const dismiss = e => {
                if (_status.poptip?.[0] !== node) return;
                if (e.type === "keydown" && !["Enter", " ", "Escape"].includes(e.key)) return;
                if (e.cancelable) e.preventDefault();
                e.stopImmediatePropagation();
                game.closePoptipDialog();
            };
            node.addEventListener("touchend", dismiss, { capture:true, passive:false });
            node.addEventListener("click", dismiss, true);
            node.addEventListener("keydown", dismiss, true);
            if (!lib.config.touchscreen) node.addEventListener("mouseleave", dismiss);
            return node;
        },
    });
    for (const [key, [name, info]] of Object.entries(text)) {
        const skill = "shuoye_doom_" + key;
        pack.skill[skill] = { ...superXujie, ...skills[key] };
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
    installSuperXujie(pack);
    installPortal();
}
