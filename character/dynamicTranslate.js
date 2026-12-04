import { lib, game, ui, get, ai, _status } from "noname"

const dynamicTranslates = {
    shuoyekuangyan(player, skill) {
        if (get.mode() == "boss") {
            return "出牌阶段限一次，你可移除自身护甲，令体力与手牌数等于体力上限，然后令一名角色失去你回复量+消耗护甲量体力，弃置你摸牌数牌。你下一次受到伤害时免疫之，并对来源造成原先你受到的伤害。";
        }
        return lib.translate[skill + "_info"];
    },
	shuoyeweilian(player, skill) {
		const bool = player.storage[skill];
        let yang = "你受到大于一的伤害后[阴]:你造成的伤害+1。可将任意牌当【酒】、【杀】使用或打出。",
            yin = "造成大于一伤害后[阳]:你获得牌时摸一张牌，体力上限+1。";
        if (bool) {
            yin = `<span class='bluetext'>${yin}</span>`;
        } else {
            yang = `<span class='firetext'>${yang}</span>`;
        }
        let start = `转换技，初始阳`,
            end = `你每轮首次切换形态后开启一轮${get.poptip("shuoyeliangjie")}。`;
        return `${start}①${yang}②${yin}${end}`;
	},
    shuoye_zuosha_fx(player) {
        try {
            const info = lib.skill.shuoye_zuosha;
            if (player && info && typeof info.currentEffectText === "function") {
                const text = info.currentEffectText(player);
                if (text) return text;
            }
        } catch (e) {}
        return "坐杀博徒当前触发的效果。";
    },
    shuoye_jingtian(player, skill) {
        const info = lib.translate[skill + "_info"] || "";
        if (get.mode() === "boss" && info.indexOf("限定技，") === 0) {
            return "每回合限一次，" + info.slice(4);
        }
        return info;
    },
    shuoye_kuanggu(player) {
        try {
            if (player && typeof player.hasStorage === "function" && player.hasStorage("shuoye_kuanggu_achieve_flag")) {
                return "当你对距离1以内角色造成一点伤害时，你可摸一张牌或回复一点体力。";
            }
        } catch (e) {}
        return lib.translate["shuoye_kuanggu_info"];
    },
    // 【缠流子】神衣：五个衍生技全部获得后，把「激昂」那段描述改写掉
    shuoye_chanliuzi_shenyi(player, skill) {
        const current = lib.translate["shuoye_chanliuzi_shenyi_info"] || "";
        const infoBase = lib.shuoyeChan && lib.shuoyeChan.infoBase;
        const base = (infoBase && infoBase["shuoye_chanliuzi_shenyi"]) || current;
        if (!player || !base) return current || base;
        const all = ["yiti", "shanren", "jifeng", "wupaizi", "gengyi"].every(function (key) {
            return player.hasSkill("shuoye_chanliuzi_" + key);
        });
        if (!all) return current || base;
        const oldText = "激昂：若存在未获得的技能，进入濒死时，增加一点体力上限回复1点体力，依次获得[一体][闪刃][疾风][无拍子][更衣]其中之一。均获得则修改【激昂】。";
        const newText = "激昂：每轮限一次，体力值变动后不大于0，回复1点体力。";
        let text = base.replace(oldText, newText);
        try {
            if (lib.shuoyeChan && typeof lib.shuoyeChan.decorateText == "function") text = lib.shuoyeChan.decorateText(text, "shuoye_chanliuzi_shenyi");
        } catch (e) {}
        return text;
    },
    // 【孙寒华】妙剑 / 莲华：原文一字不改，只在前面标出当前等级
    shuoye_miaojian(player, skill) {
        const level = lib.shuoyeSh ? lib.shuoyeSh.getLevel(player, "shuoye_miaojian") : 1;
        const name = lib.shuoyeSh ? lib.shuoyeSh.levelName(level) : "一级";
        return `<span class='bluetext'>当前${name}</span><br>${lib.translate[skill + "_info"] || ""}`;
    },
    shuoye_lianhua(player, skill) {
        const level = lib.shuoyeSh ? lib.shuoyeSh.getLevel(player, "shuoye_lianhua") : 1;
        const name = lib.shuoyeSh ? lib.shuoyeSh.levelName(level) : "一级";
        return `<span class='bluetext'>当前${name}</span><br>${lib.translate[skill + "_info"] || ""}`;
    },
};
export default dynamicTranslates;
