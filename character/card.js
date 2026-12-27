import { lib, game, ui, get, ai, _status } from "noname"

// ===== 【水杀】= 水属性的【杀】=====
// 和原版的火杀/雷杀/冰杀同一种做法：牌名仍是 “sha”，只多一个属性。
// 注册成功后在任何地方它都显示为「水杀」（Card.$init: lib.translate["nature_"+nature] + "杀"），
// 且因为 name 仍是 sha，所有“是否为杀”的判定（仁王盾、八卦阵、藤甲、出杀次数等）天然生效。
if (lib.nature && !lib.nature.has("shuoye_water")) {
    try {
        // 官方入口：会写 lib.translate["nature_shuoye_water"]，并经 hook 写入 linked / order / 颜色
        // background = 卡面图：直接复用原版就有的水属性牌面 image/card/shuiyanqijunx.png（怒焰三国给水属性杀也是这么用的）
        game.addNature("shuoye_water", "水", {
            linked: true,
            order: 25,
            color: "#3f9ec2",
            lineColor: [63, 158, 194],
            background: "image/card/shuiyanqijunx.png",
        });
    } catch (e) {}
    // 兜底：若 hook 未生效，则手动补全必需项，否则卡牌上的属性会被 lib.nature 过滤掉
    if (!lib.nature.has("shuoye_water")) {
        lib.nature.set("shuoye_water", 25);
    }
    lib.translate["nature_shuoye_water"] = lib.translate["nature_shuoye_water"] || "水";
    if (Array.isArray(lib.linked) && !lib.linked.includes("shuoye_water")) {
        lib.linked.push("shuoye_water");
    }
    if (lib.natureBg && !lib.natureBg.has("shuoye_water")) {
        lib.natureBg.set("shuoye_water", "image/card/shuiyanqijunx.png");
    }
    if (lib.card.sha && Array.isArray(lib.card.sha.nature) && !lib.card.sha.nature.includes("shuoye_water")) {
        lib.card.sha.nature.push("shuoye_water");
    }
}

// 【水杀】的可点名词条（它没有独立牌名，所以用 rule 词条而不是 card 词条）
try {
    lib.poptip.add({
        type: "rule",
        id: "shuoye_water_sha",
        name: "水杀",
        info: "造成水属性伤害，可改为令受伤者恢复一点体力。",
    });
} catch (e) {}

const cards = {
//#noname-kit-begin card:shuoye_xiaotiqin
    shuoye_xiaotiqin: {
        fullskin: true,
        image: "ext:朔夜/image/card/shuoye_xiaotiqin.png",
        derivation: "shuoye_yuanlv",
        type: "equip",
        subtype: "equip1",
        distance: {
            attackFrom: -1,
        },
        skills: ["shuoye_xiaotiqin_skill1", "shuoye_xiaotiqin_skill2"],
    },
//#noname-kit-end card:shuoye_xiaotiqin
//#noname-kit-begin card:shuoye_abishu
    shuoye_abishu: {
        fullskin: true,
        image: "ext:朔夜/image/card/shuoye_abishu.jpg",
        type: "equip",
        subtype: "equip1",
        destroyLog: false,
        derivation: "shuoye_feiniaomashi",
        distance: {
            attackFrom: -2,
        },
        ai: {
            basic: {
                equipValue: 10,
                order: (card, player) => {
                    const equipValue = get.equipValue(card, player) / 20;
                    return player && player.hasSkillTag("reverseEquip") ? 8.5 - equipValue : 8 + equipValue;
                },
                useful: 2,
                value: (card, player, index, method) => {
                    if (!player.getCards('e').includes(card) && !player.canEquip(card, true)) return 0.01;
                    const info = get.info(card), current = player.getEquip(info.subtype), value = current && card != current && get.value(current, player);
                    let equipValue = info.ai.equipValue || info.ai.basic.equipValue;
                    if (typeof equipValue == 'function') {
                        if (method == 'raw') return equipValue(card, player);
                        if (method == 'raw2') return equipValue(card, player) - value;
                        return Math.max(0.1, equipValue(card, player) - value);
                    }
                    if (typeof equipValue != 'number') equipValue = 0;
                    if (method == 'raw') return equipValue;
                    if (method == 'raw2') return equipValue - value;
                    return Math.max(0.1, equipValue - value);
                },
            },
            result: {
                target: (player, target, card) => get.equipResult(player, target, card.name),
            },
        },
        cardPrompt(card) {
            if (!card.storage || typeof card.storage.shuoye_abishu != "number") return lib.translate["shuoye_abishu_info"];
            let str = "此牌剩余" + parseFloat(card.storage.shuoye_abishu) + "点耐久度，耐久度为0时销毁此牌。";
            return str + "①当此牌进入你的装备区时，你获得1点护甲，然后重铸你装备区里的其他牌。②其他装备牌进入你的装备区前，改为重铸这些牌。③你的出牌阶段使用【杀】的次数上限+1。④当你造成伤害时，可减少1点耐久度令此伤害加1。⑤当你需要时，你可以减少1点耐久度视为使用本回合未以此法使用过的一张单目标伤害类牌。⑥当你受到伤害后，若你没有护甲，则你减少1点耐久度获得1点护甲。⑦当此牌离开装备区时，减少1点此牌的耐久度并防止之。";
        },
        skills: ["shuoye_abishu_skill","shuoye_abishu_effect"],
    },
//#noname-kit-end card:shuoye_abishu
//#noname-kit-begin card:shuoye_xugouren
    shuoye_xugouren: {
        fullskin: true,
        image: 'ext:朔夜/image/card/shuoye_xugouren.jpg',
        derivation: "shuoye_xugouji",
        type: "trick",
        enable: true,
        filterTarget(card, player, target) {
            return get.distance(player, target) <= 2;
        },
        selectTarget: [1, 2],
        complexSelect: true,
        complexTarget: true,
        async content(event, trigger, player) {
            const target = event.target;
            let list = [];
            if (target.countGainableCards(player, "he")) list.push('选项一');
            list.push('选项二');
            if (!list.length) return;
            const { result: { control } } = await target.chooseControl(list)
                .set('choiceList', [
                    `令${get.translation(player)}获得你的一张牌，然后你与其各摸一张牌`,
                    `受到1点伤害`,
                ])
                .set("sourcex", player)
                .set('ai', () => {
                    const player = get.player(),
                        source = get.event().sourcex;
                    let controls = get.event().controls;
                    if (get.damageEffect(player, player, player) > 0) return '选项二';
                    return '选项一';
                });
            if (control == '选项一') {
                await player.gainPlayerCard(target, "he", true);
                await game.asyncDraw([player, target]);
            } else {
                target.damage();
            }
        },
        ai: {
            basic: {
                useful: [3, 4],
                value: [3, 4],
            },
            result: {
                player: 1,
            },
        },
    },
//#noname-kit-end card:shuoye_xugouren
//#noname-kit-begin card:shuoye_lx_shuiyan
    shuoye_lx_shuiyan: {
        derivation: "shuoye_lixin",
        // 武关羽的 shuiyanqijuny 复用此图。直接引用图片，未加载国战卡牌包也能显示。
        fullskin: true,
        image: "image/card/shuiyanqijunx.png",
        type: "trick",
        enable: true,
        selectTarget: [1, 2],
        targetprompt: ["受伤弃牌", "受伤摸牌"],
        filterTarget(card, player, target) {
            return target !== player;
        },
        async contentBefore(event, trigger, player) {
            const evt = event.getParent();
            const targets = (evt && (evt.stocktargets || evt.targets)) || [];
            evt.shj_syqj_first = targets[0];
        },
        async content(event, trigger, player) {
            const target = event.target;
            const parent = event.getParent();
            const first = parent && parent.shj_syqj_first;
            lib.shuoyeScene(target, "thunder");
            await target.damage(1, "thunder", player);
            if (!target.isAlive()) {
                return;
            }
            if (target === first) {
                await target.chooseToDiscard("he", true);
            } else {
                await target.draw(1);
            }
        },
        ai: {
            order: 6,
            value: 4,
            useful: 2,
            tag: {
                damage: 1,
                thunderDamage: 1,
                natureDamage: 1,
                loseCard: 1,
            },
            result: {
                target(player, target) {
                    return get.attitude(player, target) > 0 ? 0.4 : -1;
                },
            },
        },
    },
//#noname-kit-end card:shuoye_lx_shuiyan
//#noname-kit-begin card:shuoye_shouzhizhiguan
    shuoye_shouzhizhiguan: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_shouzhizhiguan.jpg",
        derivation: "shuoye_nilu",
        type: "delay",
        enable: true,
        // 允许把离开游戏/修整中的角色选为目标（结算时先令其回归）
        includeOut: true,
        filterTarget(card, player, target) {
            if (target === player) return false;
            if (target.isOut() && !target.isDead()) return true;
            return lib.filter.judge(card, player, target);
        },
        judge(card) {
            const num = get.number(card);
            return typeof num === "number" && num % 3 === 0 ? 1 : -2;
        },
        judge2(result) {
            return result.bool === false;
        },
        async content(event, trigger, player) {
            const target = event.target;
            const cards = event.cards || [];
            if (lib.shuoyeNilu && lib.shuoyeNilu.shouguanLog) {
                lib.shuoyeNilu.shouguanLog("[content] 兽之七冠结算开始 target=" + get.translation(target) + " isOut=" + target.isOut() + " isIn=" + target.isIn() + " isDead=" + target.isDead());
            }
            let num = get.number(event.card);
            if (typeof num !== "number") {
                if (cards.length > 1) {
                    num = cards.reduce((sum, one) => sum + (get.number(one) || 0), 0);
                } else if (cards.length) {
                    num = get.number(cards[0]) || 0;
                } else {
                    num = 0;
                }
            }
            num = Math.max(0, Math.min(13, num || 0));
            // 目标离开游戏或处于修整状态：先令其回归
            if (target.isOut() && !target.isDead()) {
                await lib.card.shuoye_shouzhizhiguan.revive(target);
            }
            if (!target.isIn() || target.isDead()) {
                if (lib.shuoyeNilu && lib.shuoyeNilu.shouguanLog) {
                    lib.shuoyeNilu.shouguanLog("[content] 目标没回到场上，中止结算 isOut=" + target.isOut() + " isIn=" + target.isIn());
                }
                return;
            }
            // 被使用即摸一张牌（无论是否刚刚回归）
            await target.draw();
            lib.shuoyeNilu.voice("shuoye_shouzhizhiguan3.mp3");
            // 照官方延时锦囊的写法：仍然在使用区（位置 "o"）的实体牌跟兽冠一起扣置到判定区，
            // 影也能正常进去；只有实体牌已经不在使用区时才退回虚拟牌。
            const judgeCards = cards.filter((one) => get.name(one) === "shuoye_shouzhizhiguan" || get.position(one, true) === "o");
            if (judgeCards.length) {
                await target.addJudge({ name: "shuoye_shouzhizhiguan", number: num }, judgeCards);
            } else {
                await target.addJudge({ name: "shuoye_shouzhizhiguan", number: num });
            }
            target.addSkill("shuoye_shouzhizhiguan_lock");
        },
        async revive(target) {
            try {
                if (!target || target.isDead()) return false;
                // 统一走 lib.shuoyeNilu.shouguanReturn：修整走 restEnd，离场用 in(true) 清空离场来源
                if (lib.shuoyeNilu && typeof lib.shuoyeNilu.shouguanReturn === "function") {
                    return await lib.shuoyeNilu.shouguanReturn(target);
                }
                // 兜底：公共入口没挂上时按老办法处理（in(true) 才是能真回来的写法）
                if (typeof target.restEnd === "function" && target.isRest && target.isRest()) {
                    await target.restEnd();
                }
                if (target.isOut()) target.in(true);
                if (_status._rest_return && _status._rest_return[target.playerid]) {
                    delete _status._rest_return[target.playerid];
                }
                return target.isIn();
            } catch (e) {
                return false;
            }
        },
        async effect(event, trigger, player) {
            const result = event._result || {};
            const judgeCard = result.card;
            if (result.bool) {
                lib.shuoyeNilu.voice("shuoye_shouzhizhiguan1.mp3", 0);
                if (judgeCard && !get.owner(judgeCard)) await player.gain(judgeCard, "gain2");
            } else {
                lib.shuoyeNilu.voice("shuoye_shouzhizhiguan2.mp3", 0);
                await player.damage(1, "fire");
            }
        },
        ai: {
            basic: {
                order: 2,
                useful: 3,
                value: 5,
            },
            result: {
                target(player, target) {
                    if (target.isOut && target.isOut() && !target.isDead()) return 2;
                    return -1;
                },
            },
        },
    },
//#noname-kit-end card:shuoye_shouzhizhiguan
//#noname-kit-begin card:shuoye_tianjizhijing
    shuoye_tianjizhijing: {
        fullskin: true,
        image: "ext:朔夜/image/shuoye_tianjizhijing.png",
        derivation: "shuoye_leidianyayi",
        type: "equip",
        subtype: "equip1",
        distance: {
            attackFrom: -1,
        },
        skills: ["shuoye_tianjizhijing_skill"],
        ai: {
            basic: {
                equipValue: 8,
                order: 8,
                useful: 2,
                value: 8,
            },
            result: {
                target: (player, target, card) => get.equipResult(player, target, card.name),
            },
        },
    },
//#noname-kit-end card:shuoye_tianjizhijing
    // 【维特鲁姆冲击】专属的【兵临城下】变体：展示数 = 4 + 底牌花色种类数
//#noname-kit-begin card:shuoye_weitelumu_binglin
    shuoye_weitelumu_binglin: {
        fullskin: true,
        image: "image/card/binglinchengxiax.png",
        type: "trick",
        enable: true,
        filterTarget: lib.filter.notMe,
        async content(event, trigger, player) {
            const { target } = event;
            if (!player.isIn() || !target.isIn()) {
                return;
            }
            lib.shuoyeScene(target, "invasion");
            const suits = (event.cards || []).reduce(function (list, card) {
                const suit = get.suit(card);
                if (suit && !list.includes(suit)) {
                    list.push(suit);
                }
                return list;
            }, []).length;
            const num = 4 + Math.max(0, suits);
            event.showCards = get.cards(num, true);
            await game.cardsGotoOrdering(event.showCards);
            await player.showCards(event.showCards, get.translation(player) + "使用了【" + get.translation(event.card) + "】", true).set("clearArena", false);
            if (player.isIn() && target.isIn() && event.showCards.length) {
                for (const card of event.showCards.slice()) {
                    if (get.name(card) === "sha" && player.canUse(card, target, false)) {
                        event.showCards.remove(card);
                        await player.useCard({
                            card,
                            targets: [target],
                            addCount: false,
                        });
                    }
                }
            }
            game.broadcastAll(ui.clear);
            if (event.showCards.length) {
                await game.cardsGotoPile(event.showCards.reverse(), "insert");
            }
        },
        ai: {
            basic: {
                useful: 4,
                value: 3,
            },
            order: 4,
            result: {
                target(player, target, card, isLink) {
                    if (get.effect(target, { name: "sha" }, player, target) === 0) {
                        return 0;
                    }
                    return -2.5;
                },
            },
            tag: {
                respond: 1,
                respondShan: 1,
                damage: 1,
            },
        },
    },
//#noname-kit-end card:shuoye_weitelumu_binglin
//#noname-kit-begin card:shuoye_sp_chanliuzi_jian
    // 【SP缠流子】【双剪】复制出来的【青釭剑】：效果与【青釭剑】一致，额外带「离开装备区时取消之」的保护
    shuoye_sp_chanliuzi_jian: {
        fullskin: true,
        image: "image/card/qinggang.png",
        derivation: "shuoye_sp_chanliuzi",
        type: "equip",
        subtype: "equip1",
        distance: {
            attackFrom: -1,
        },
        skills: ["qinggang_skill", "shuoye_sp_chanliuzi_jian_guard"],
        ai: {
            basic: {
                equipValue: 2,
            },
        },
    },
//#noname-kit-end card:shuoye_sp_chanliuzi_jian
};
export default cards;
