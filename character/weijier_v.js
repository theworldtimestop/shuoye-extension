import { lib, game, ui, get, _status } from "noname";
import original from "./weijier_skill.js";

// 可选 V 的技能需要在换将时正常卸下，不能继承召唤物的虚界保护。

export default {
    shuoye_v_griffon: {
        nobracket: true,
        trigger: { player: "phaseBegin" },
        async cost(event, trigger, player) {
            event.result = await player.chooseTarget("雷电鸟格里芬：令一名角色立即进行【浮雷】判定")
                .set("ai", target => get.damageEffect(target, null, get.player(), "thunder")).forResult();
        },
        async content(event, trigger, player) {
            const target = event.targets[0];
            player.line(target, "thunder");
            lib.shuoyeWj.burst(target, "violet");
            const result = await target.judge("浮雷", card => get.suit(card) === "spade" ? -6 : 6).forResult();
            if (result.bool === false && target.isIn()) await target.damage(1, "thunder", "nosource");
        },
    },
    shuoye_v_heibao: {
        ...original.shuoye_wjv_heibao,
        shuoyeXujie: false,
        group: ["shuoye_v_heibao_use", "shuoye_v_heibao_record"],
    },
    shuoye_v_heibao_use: {
        enable: ["chooseToUse", "chooseToRespond"],
        usable: 1,
        canConvertYing(player) {
            // 引擎每回合为所有角色重建 stat，联机选择时也会传给操作方。
            return !player.getStat("skill").shuoye_v_heibao_use && player.countCards("hes", { name: "ying" }) >= 2;
        },
        hiddenCard(player, name) {
            return lib.inpile.includes(name) && !player.storage.shuoye_v_names?.includes(name) &&
                lib.skill.shuoye_v_heibao_use.canConvertYing(player);
        },
        candidates(event, player) {
            const used = player.storage.shuoye_v_names || [];
            return get.inpileVCardList(([, , name, nature]) => lib.card[name] && !used.includes(name) &&
                event.filterCard(get.autoViewAs({ name, nature }, "unsure"), player, event));
        },
        filter(event, player) {
            const skill = lib.skill.shuoye_v_heibao_use;
            return skill.canConvertYing(player) && skill.candidates(event, player).length > 0;
        },
        chooseButton: {
            dialog(event, player) {
                const list = lib.skill.shuoye_v_heibao_use.candidates(event, player);
                return ui.create.dialog("暗影黑豹", [list, "vcard"], "hidden");
            },
            check: original.shuoye_wjv_heibao_use.chooseButton.check,
            // 客机通过 _sendskill 返回的对象只有数据，不传代码或局部变量。
            backup(links) {
                return {
                    filterCard: { name: "ying" },
                    position: "hes",
                    selectCard: 2,
                    viewAs: { name: links[0][2], nature: links[0][3] },
                    popname: true,
                };
            },
            prompt(links) {
                return "将两张【影】当作" + get.translation(links[0][2]) + "使用或打出";
            },
        },
        ai: original.shuoye_wjv_heibao_use.ai,
    },
    shuoye_v_heibao_record: {
        trigger: { player: ["useCard1", "respond"] },
        firstDo: true,
        silent: true,
        filter(event) {
            return event.skill === "shuoye_v_heibao_use_backup" && !!event.card?.name;
        },
        async content(event, trigger, player) {
            lib.shuoyeHeroFx?.(player, "sy:shuoye_v_heibao");
            const names = (player.storage.shuoye_v_names || []).slice();
            if (!names.includes(trigger.card.name)) names.push(trigger.card.name);
            lib.shuoyeWj.syncState((p, list) => {
                p.storage.shuoye_v_names = list;
                p.getStat("skill").shuoye_v_heibao_use = 1;
            }, player, names);
        },
    },
    shuoye_v_emeng: {
        ...original.shuoye_wjv_emeng,
        shuoyeXujie: false,
        mod: { globalTo(from, to, distance) { return distance + 1; } },
    },
    shuoye_v_heart: {
        nobracket: true,
        forced: true,
        locked: true,
        trigger: { global: "damageBefore" },
        filter(event, player) {
            const phase = event.getParent("phase");
            return !event.unreal && event.source && event.source !== player &&
                event.source === _status.currentPhase && phase?.player === event.source && (!phase.shuoyeVFirst || phase.shuoyeVFirst._cancelled || phase.shuoyeVFirst.num <= 0);
        },
        async content(event, trigger, player) {
            // 不把伤害事件写进可枚举字段，避免联机传递父事件时形成循环引用。
            Object.defineProperty(trigger.getParent("phase"), "shuoyeVFirst", {
                configurable: true, value: trigger,
            });
            lib.shuoyeHeroFx?.(player, "sy:shuoye_v_heart");
            trigger.source = player;
        },
        group: ["shuoye_v_heart_kill", "shuoye_v_heart_return"],
        intro: { content: "已击杀角色，下次脱离濒死时变为维吉尔。" },
        subSkill: {
            kill: {
                trigger: { source: "dieAfter" },
                silent: true,
                filter(event, player) {
                    return event.player !== player && !player.storage.shuoye_v_heart;
                },
                async content(event, trigger, player) {
                    lib.shuoyeWj.syncState(p => {
                        p.storage.shuoye_v_heart = true;
                    }, player);
                    player.markSkill("shuoye_v_heart");
                    lib.shuoyeWj.burst(player, "violet");
                },
            },
            return: {
                trigger: { player: "dyingAfter" },
                forced: true,
                filter(event, player) {
                    return player.storage.shuoye_v_heart && player.hp > 0 && player.isIn() &&
                        [player.name, player.name1, player.name2].includes("shuoye_v");
                },
                async content(event, trigger, player) {
                    delete player.storage.shuoye_v_heart;
                    player.unmarkSkill("shuoye_v_heart");
                    player.storage.shuoye_wj_shijie_used = true;
                    player.reinit("shuoye_v", "shuoye_weijier", false);
                    player.syncStorage("shuoye_wj_shijie_used");
                    lib.shuoyeWj.syncState(p => {
                        delete p.storage.shuoye_v_heart;
                        p.storage.shuoye_wj_shijie_used = true;
                        p.awakenSkill("shuoye_wj_shijie");
                    }, player);
                    lib.shuoyeWj.burst(player, "blue");
                    game.log(player, "变为", "#b维吉尔", "，【“V的世界”】已使用");
                },
            },
        },
    },
};
