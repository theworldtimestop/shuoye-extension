import { lib, game, ui, get, ai, _status } from "noname";
import * as syd from "./syd.js";
import * as lsj from "./lusijian.js";
import characters from "./character.js";
import cards from "./card.js";
import pinyins from "./pinyin.js";
import skills from "./skill.js";
import translates from "./translate.js";
import characterIntros from "./intro.js";
import characterFilters from "./characterFilter.js";
import characterTitles from "./characterTitle.js";
import characterReplaces from "./characterReplace.js";
import dynamicTranslates from "./dynamicTranslate.js";
import voices from "./voices.js";
import { characterSort, characterSortTranslate } from "./sort.js";
import { installSpineAvatar } from "./spineAvatar.js";
import { characters as epicCharacters, skills as epicSkills, translates as epicTranslates, titles as epicTitles } from "./epicThree.js";
// 【维吉尔】并入本包（技能见 weijier_skill.js / weijier_equip.js，补丁与公共函数见 weijier_lib.js）
import { characters as wjCharacters, cards as wjCards, skills as wjSkills, translates as wjTranslates, intros as wjIntros, titles as wjTitles } from "./weijier.js";
// 【十六夜咲夜】并入本包（技能/衍生牌/台词见 izayoi.js，时停演出见 main/izayoi_fx.js）
import { characters as izCharacters, cards as izCards, skills as izSkills, translates as izTranslates, intros as izIntros, titles as izTitles, substitutes as izSubstitutes } from "./izayoi.js";
// 【混元天尊】并入本包（角色/技能/翻译/换肤/特效见 hunyuantianzun.js）
import { characters as hyCharacters, skills as hySkills, translates as hyTranslates, intros as hyIntros, titles as hyTitles, substitutes as hySubstitutes } from "./hunyuantianzun.js";

game.import("character", function () {
	const shuoye = {
		name: "shuoye",
		connect: true,
		character: { ...characters, ...epicCharacters, ...wjCharacters, ...izCharacters, ...hyCharacters },
		characterSort: {
			shuoye: characterSort,
		},
		characterFilter: { ...characterFilters },
		characterTitle: {...characterTitles, ...epicTitles, ...wjTitles, ...izTitles, ...hyTitles, ...syd.titles, ...lsj.titles},
		characterSubstitute: {
			shuoye_sp_diyabolo: [["shuoye_sp_diyabolo_boss", ["ext:朔夜/image/shuoye_sp_diyabolo_boss.webp", "die:ext:朔夜/audio/die/shuoye_sp_diyabolo1.mp3"]]],
			// 【十六夜咲夜】时停立绘（只在【时间操控】发动期间由 izayoi.js 切换）
			...izSubstitutes,
			// 【混元天尊】失去辛后的六翼立绘（辛陨落时由 lib.shuoyeHytzFx.awaken 调 player.changeSkin 使用）
			...hySubstitutes,
			// 【维吉尔】真魔人形态：形态切换时由 lib.shuoyeWj.zhenCheck 调 player.changeSkin 使用
			shuoye_weijier: [["shuoye_weijier_zhenmoren", ["ext:朔夜/image/shuoye_weijier_zhenmoren.png"]]],
			shuoye_ifwutiaowu: [["shuoye_ifwutiaowu_awaken", ["ext:朔夜/image/shuoye_ifwutiaowu_awaken.jpg"]]],
			shuoye_weiyan: [
				["shuoye_weiyan_achieve", ["ext:朔夜/image/shuoye_weiyan_achieve.jpg"]],
				["shuoye_weiyan_fail", ["ext:朔夜/image/shuoye_weiyan_fail.jpg"]],
			],
			shuoye_miaoshitiannv: [["shuoye_miaoshitiannv_shadow", ["ext:朔夜/image/character/shuoye_miaoshitiannv_shadow.jpg"]]],
			shuoye_huangquan: [["shuoye_huangquan_shadow", ["ext:朔夜/image/character/shuoye_huangquan_shadow.jpg"]]],
			shuoye_fengchuanxiangzi: [["shuoye_fengchuanxiangzi_shadow", ["ext:朔夜/image/character/shuoye_fengchuanxiangzi_shadow.jpg"]]],
			shuoye_tianqixinghun: [["shuoye_tianqixinghun_shadow", ["ext:朔夜/image/character/shuoye_tianqixinghun_shadow.jpg"]]],
			shuoye_zuguoren: [["shuoye_zuguoren_awaken", ["ext:朔夜/image/character/shuoye_zuguoren_awaken.png"]]],
			shuoye_kongyuanxingzhe: [["shuoye_kongyuanxingzhe_long", ["ext:朔夜/image/character/shuoye_kongyuanxingzhe_long.jpg"]]],
			shuoye_puqishenfu: [["shuoye_puqishenfu_tianzao", ["ext:朔夜/image/character/shuoye_puqishenfu_tianzao.png"]]],
			shuoye_yiguyoutai: [["shuoye_yiguyoutai_2", ["ext:朔夜/image/shuoye_yiguyoutai_2.jpg"]]],
			// 【露西】使命技【迭代】成功后的立绘（由 shuoye_diedai.achieve 里的 player.changeSkin 切换）
			shuoye_luxi: [["shuoye_luxi_achieve", ["ext:朔夜/image/shuoye_luxi_achieve.jpg"]]],
			shuoye_liixiang: [["shuoye_liixiang_fo", ["ext:朔夜/image/shuoye_liixiang_fo.jpg"]]],
			shuoye_yuantoushanwo: [["shuoye_yuantoushanwo_awaken", ["ext:朔夜/image/shuoye_yuantoushanwo_awaken.jpg"]]],
			// 【帝皇之戎】阴形态（帝皇之御）立绘，由【万煌】切换时 player.changeSkin 调用
			shuoye_dihuangzhirong: [["shuoye_dihuangzhirong_yu", ["ext:朔夜/image/shuoye_dihuangzhirong_yu.png"]]],
			// 【幻·天将士】入幻形态立绘（由 lib.shuoyeHt.switchForm 调 player.changeSkin 切换）
			// die: 带上阵亡语音，否则换入幻皮肤后「阵亡台词」会去查 #<皮肤名>:die 而空着
			shuoye_huan_tianjiangshi: [
				[
					"shuoye_huan_tianjiangshi_ruhuan",
					["ext:朔夜/image/shuoye_huan_tianjiangshi_ruhuan.jpg", "die:ext:朔夜/audio/die/shuoye_huan_tianjiangshi1.mp3"],
				],
			],
			// 【缠流子】技能立绘：首次获得 / 每回合首次发动时由 lib.shuoyeChan 调 player.changeSkin 切换
			shuoye_chanliuzi: [
				["shuoye_chanliuzi_skin_yiti", ["ext:朔夜/image/shuoye_chanliuzi_skin_yiti.jpg"]],
				["shuoye_chanliuzi_skin_shanren", ["ext:朔夜/image/shuoye_chanliuzi_skin_shanren.jpg"]],
				["shuoye_chanliuzi_skin_jifeng", ["ext:朔夜/image/shuoye_chanliuzi_skin_jifeng.jpg"]],
				["shuoye_chanliuzi_skin_wupaizi", ["ext:朔夜/image/shuoye_chanliuzi_skin_wupaizi.jpg"]],
				["shuoye_chanliuzi_skin_gengyi", ["ext:朔夜/image/shuoye_chanliuzi_skin_gengyi.jpg"]],
				["shuoye_chanliuzi_skin_kuangbao", ["ext:朔夜/image/shuoye_chanliuzi_skin_kuangbao.jpg"]],
			],
		},
		dynamicTranslate: { ...dynamicTranslates },
		characterIntro: { ...characterIntros, ...wjIntros, ...izIntros, ...hyIntros, ...syd.intros, ...lsj.intros },
		characterReplace: { ...characterReplaces },
		card: { ...cards, ...wjCards, ...izCards },
		skill: { ...skills, ...epicSkills, ...wjSkills, ...izSkills, ...hySkills, ...syd.skills, ...lsj.skills },
		translate: { ...translates, ...epicTranslates, ...wjTranslates, ...voices, ...characterSortTranslate, ...izTranslates, ...hyTranslates, ...syd.translates, ...lsj.translates },
		pinyins: { ...pinyins },
	};
    // 【阳间模式】iF五条悟的【无量空处】在该模式下整技禁用（filter 见 skill.js）。
    // 联机是主机权威：这里只记下原描述、按本机配置给个初始值；
    // 真正生效的值由房主在 gameStart / roundStart 广播的 _status.shuoyeQumoshi 决定
    // （单机等同本机配置；客机没收到广播前也先按本机配置走）。
    if (typeof lib.shuoyeIfWuliangInfoBase !== "string") {
        lib.shuoyeIfWuliangInfoBase = shuoye.translate["shuoye_if_wuliang_info"];
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_if_wuliang_info"] = "该模式不可用。";
    }
    // 【阳间模式】维特鲁姆手刀 / 维特鲁姆锁喉 在该模式下整技禁用（filter 见 skill.js）。
    // 与【无量空处】一致：这里只存原描述并给个初始值，真正生效的值由房主广播的
    // _status.shuoyeQumoshi 决定（见 lib.shuoyeIf.setQumoshi → refreshWeitelumuInfo）。
    if (!lib.shuoyeWeitelumuInfoBase) {
        lib.shuoyeWeitelumuInfoBase = {
            shuoye_weitelumu_shoudao: shuoye.translate["shuoye_weitelumu_shoudao_info"],
            shuoye_weitelumu_suohou: shuoye.translate["shuoye_weitelumu_suohou_info"],
            shuoye_weitelumu_bainian: shuoye.translate["shuoye_weitelumu_bainian_info"],
            shuoye_wudi: shuoye.translate["shuoye_wudi_info"],
        };
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_weitelumu_shoudao_info"] = "该模式不可用。";
        shuoye.translate["shuoye_weitelumu_suohou_info"] = "该模式不可用。";
        shuoye.translate["shuoye_weitelumu_bainian_info"] = "你每回合首次受到或造成伤害后，可与其同时失去一点体力。";
        shuoye.translate["shuoye_wudi_info"] = "锁定技，你体力值减少一点后，下一次摸牌数+1、下一次回复量+1/2（向下取整）；你每次脱离濒死状态后，本局游戏你造成的伤害+1。";
    }
    // 【阳间模式】幻羽：该模式下取消「若无同花色牌则造成【绝毁伤害】」（判定见 skill.js 的 shuoye_huanyu）
    if (!lib.shuoyeHuanyuInfoBase) {
        lib.shuoyeHuanyuInfoBase = shuoye.translate["shuoye_huanyu_info"];
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_huanyu_info"] = "你对一名角色使用牌时随机弃置其一张与此牌花色相同的牌。";
    }
    // 【阳间模式】洛渚：该模式下取消「获得一点护甲」（判定见 skill.js 的 shuoye_mou_luozhu）。
    // 与【帝皇之戎】的【无敌】同款：这里只存原描述并给个初始值（让选将阶段的描述也是对的），
    // 真正生效的值由房主广播的 _status.shuoyeQumoshi 决定（见 lib.shuoyeIf.setQumoshi → refreshLuozhuInfo）。
    if (!lib.shuoyeMouLuozhuInfoBase) {
        lib.shuoyeMouLuozhuInfoBase = shuoye.translate["shuoye_mou_luozhu_info"];
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi() && lib.shuoyeMou) {
        shuoye.translate["shuoye_mou_luozhu_info"] = lib.shuoyeMou.LUOZHU_INFO_QUMOSHI;
    }
    // 【阳间模式】星火：该模式下取消「受到你的伤害+1」（判定见 skill.js 的 shuoye_xinghuo）。
    // 与【无量空处】/【维特鲁姆】一致：这里只存原描述并给个初始值，真正生效的值由房主广播的
    // _status.shuoyeQumoshi 决定（见 lib.shuoyeIf.setQumoshi → refreshXinghuoInfo）。
    if (!lib.shuoyeXinghuoInfoBase) {
        lib.shuoyeXinghuoInfoBase = shuoye.translate["shuoye_xinghuo_info"];
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_xinghuo_info"] = "锁定技，拥有【讨】角色无法使用或打出闪。";
    }
    // 【讨】的标记说明也随模式变（悬停文案在 skill.js 的 shuoye_dihuang_tao.intro 里实时判定）
    if (!lib.shuoyeTaoInfoBase) {
        lib.shuoyeTaoInfoBase = shuoye.translate["shuoye_dihuang_tao_info"];
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_dihuang_tao_info"] = "拥有【讨】的角色无法使用或打出闪；该角色脱离濒死状态后移除【讨】。";
    }
    // 【阳间模式】黄金之杯：该模式下初始【影】由 666 张削为 66 张
    // （取值在 skill.js 的 lib.shuoyeNilu.cupSize，判定见 shuoye_huangjinzhibei）。
    // 与其他技能一致：这里只存原描述并落一次初始值，真正生效的值由房主广播的
    // _status.shuoyeQumoshi 决定（见 lib.shuoyeIf.setQumoshi → refreshHuangjinzhibeiInfo）。
    if (!lib.shuoyeHuangjinzhibeiInfoBase) {
        lib.shuoyeHuangjinzhibeiInfoBase = shuoye.translate["shuoye_huangjinzhibei_info"];
    }
    if (lib.shuoyeIf && typeof lib.shuoyeIf.refreshHuangjinzhibeiInfo === "function") {
        lib.shuoyeIf.refreshHuangjinzhibeiInfo(shuoye.translate);
    }
    // 【阳间模式】空元行者【神忏福音】/ 空崎日奈【终幕】：该模式下整技禁用（filter 见 skill.js）
    if (!lib.shuoyeQumoshiInfoBase) {
        lib.shuoyeQumoshiInfoBase = {
            shuoye_shenchanguyin: shuoye.translate["shuoye_shenchanguyin_info"],
            shuoye_zhongmu: shuoye.translate["shuoye_zhongmu_info"],
        };
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_shenchanguyin_info"] = "该模式不可用。";
        shuoye.translate["shuoye_zhongmu_info"] = "该模式不可用。";
    }
    // 【阳间模式】雷伊【雷神·天明闪】削弱（同【无敌】同款）：
    // 每张未记录花色的牌固定摸 1 张、浮雷伤害固定 1 点（横置人数仍为 X）。
    // 这里只记下原描述并按本机配置落个初始值，真正生效的值由房主广播的 _status.shuoyeQumoshi 决定
    // （见 lib.shuoyeIf.setQumoshi → refreshTianmingshanInfo）。
    if (!lib.shuoyeTianmingshanInfoBase) {
        lib.shuoyeTianmingshanInfoBase = shuoye.translate["shuoye_tianmingshan_info"];
    }
    if (lib.shuoyeIf && typeof lib.shuoyeIf.refreshTianmingshanInfo === "function") {
        lib.shuoyeIf.refreshTianmingshanInfo();
    }
    lib.translate["shuoye_character_config"] = "朔夜";
    if (!lib.config[`extension_朔夜_characterPack_shuoye_enable`]) {
		game.saveExtensionConfig("朔夜", "characterPack_shuoye_enable", true);
		lib.config.characters.add("shuoye");
		game.saveConfig("characters", lib.config.characters);
	}
    // 【缠流子】技能名超链接：把描述里的技能名装饰成可点词条（原文括号不变）
    try {
        lib.shuoyeChan.decorateAll(shuoye.translate);
    } catch (e) {
        console.error("[朔夜] 缠流子技能词条装饰失败", e);
    }
    // 【次元斩·绝】调试开关：开了才把调试主动技挂给维吉尔（与【黄金之杯调试】同款做法）
    try {
        const wjChar = shuoye.character && shuoye.character.shuoye_weijier;
        if (wjChar && Array.isArray(wjChar.skills)) {
            const debugSkill = "shuoye_wj_ciyuanjue_debug";
            const debugOn = !!lib.config["extension_朔夜_wj_ciyuanjue_debug"];
            const idx = wjChar.skills.indexOf(debugSkill);
            if (debugOn && idx < 0) wjChar.skills.push(debugSkill);
            if (!debugOn && idx >= 0) wjChar.skills.splice(idx, 1);
        }
    } catch (e) {}
    // 【孙寒华】骨骼头像：spine 3.6 运行时挂在 player.node.avatar 上，失败自动回落静态立绘
    try {
        installSpineAvatar();
    } catch (e) {
        console.warn("[朔夜] 孙寒华骨骼初始化失败", e);
    }
    return shuoye;
});

