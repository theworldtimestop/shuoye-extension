import { installDecisionAI } from "./decisionAI.js";
import { installFxWarmup } from "./fxWarmup.js";
import * as mb from "./mieba.js";
import * as altair from "./altair.js";
import { lib, game, ui, get, ai, _status } from "noname";
import * as puni from "./puni.js";
import * as syd from "./syd.js";
import * as lsj from "./lusijian.js";
import characters from "./character.js";
import cards from "./card.js";
import pinyins from "./pinyin.js";
import skills from "./skill.js";
import { installArchive } from "./jiushe/index.js";
import { installWanwo, wanwoYangNote } from "./wanwo.js";
import translates from "./translate.js";
import characterIntros from "./intro.js";
import characterFilters from "./characterFilter.js";
import characterTitles from "./characterTitle.js";
import createCharacterReplaces from "./characterReplace.js";
import dynamicTranslates from "./dynamicTranslate.js";
import voices from "./voices.js";
import { characterSort, characterSortTranslate } from "./sort.js";
import { getLixinPackForms } from "../main/lixinfx.js";
import { installSpineAvatar } from "./spineAvatar.js";
import { characters as epicCharacters, skills as epicSkills, translates as epicTranslates, titles as epicTitles } from "./epicThree.js";
// 【维吉尔】并入本包（技能见 weijier_skill.js / weijier_equip.js，补丁与公共函数见 weijier_lib.js）
import { characters as wjCharacters, cards as wjCards, skills as wjSkills, translates as wjTranslates, intros as wjIntros, titles as wjTitles } from "./weijier.js";
// 【十六夜咲夜】并入本包（技能/衍生牌/台词见 izayoi.js，时停演出见 main/izayoi_fx.js）
import { characters as izCharacters, cards as izCards, skills as izSkills, translates as izTranslates, intros as izIntros, titles as izTitles, substitutes as izSubstitutes } from "./izayoi.js";
// 【混元天尊】并入本包（角色/技能/翻译/换肤/特效见 hunyuantianzun.js）
import { characters as hyCharacters, skills as hySkills, translates as hyTranslates, intros as hyIntros, titles as hyTitles, substitutes as hySubstitutes } from "./hunyuantianzun.js";

// 本体在 game.import 返回的 Promise 完成后才把武将包写入 lib.imported.character。
export const characterReady = game.import("character", function () {
	const shuoye = {
		name: "shuoye",
		connect: true,
		character: { ...mb.characters, ...altair.characters, ...characters, ...getLixinPackForms(), ...epicCharacters, ...wjCharacters, ...izCharacters, ...hyCharacters },
		characterSort: {
			shuoye: characterSort,
		},
		characterFilter: { ...characterFilters },
		characterTitle: {...characterTitles, ...epicTitles, ...wjTitles, ...izTitles, ...hyTitles, ...syd.titles, ...lsj.titles, ...mb.titles, ...puni.titles},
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
		dynamicTranslate: { ...dynamicTranslates, ...mb.dynamicTranslates, ...puni.dynamicTranslates },
		characterIntro: { ...altair.intros, ...characterIntros, ...wjIntros, ...izIntros, ...hyIntros, ...syd.intros, ...lsj.intros, ...mb.intros, ...puni.intros },
		characterReplace: createCharacterReplaces(lib.characterReplace),
		card: { ...mb.cards, ...altair.cards, ...cards, ...wjCards, ...izCards },
		skill: { ...altair.skills, ...skills, ...epicSkills, ...wjSkills, ...izSkills, ...hySkills, ...syd.skills, ...lsj.skills, ...mb.skills, ...puni.skills },
		translate: { ...altair.translates, ...translates, ...epicTranslates, ...wjTranslates, ...voices, ...characterSortTranslate, ...izTranslates, ...hyTranslates, ...syd.translates, ...lsj.translates, ...mb.translates, ...puni.translates },
		pinyins: { ...pinyins },
	};
    installArchive(shuoye);
    installFxWarmup(shuoye);
    installWanwo(shuoye);
    const wanwoBaseInfo = shuoye.translate.shuoye_wanwo_info;
    // 卡牌页的只读分类。只提供已有牌名，不注册牌堆清单，原有技能仍自行生成或洗入实体牌。
    const catalog = Object.keys(shuoye.card).filter(id => id !== "syjs_cover");
    shuoye.cardPack = { mode_shuoye: catalog };
    shuoye.translate.mode_shuoye_card_config = "朔夜";
    shuoye.translate.mode_shuoye_cardsInfo = `<shuoye-card-guide>共 ${catalog.length} 张 · 点击查看详情</shuoye-card-guide>`;
    // 本体的 mode_ 分类没有禁牌菜单。只在本页挂载时启用点按查看，保留右键与长按。
    if (window.customElements && !customElements.get("shuoye-card-guide")) {
        customElements.define("shuoye-card-guide", class extends HTMLElement {
            connectedCallback() {
                const page = this.closest(".menu-buttons");
                if (!page || this.ready) return;
                this.ready = true;
                for (const button of page.querySelectorAll(".button.card")) {
                    const name = button.link?.[2];
                    if (!name) continue;
                    const boss = lib.card[name]?.derivation === "shuoye_mieba_boss";
                    button.setAttribute("aria-label", (boss ? "BOSS " : "") + get.translation(name));
                    button.style.cursor = "pointer";
                    if (button.node?.name) button.node.name.style.backgroundColor = "rgba(255,243,219,.85)";
                    button.listen(this.showCard);
                    if (boss) {
                        const badge = ui.create.div(".shuoye-boss-label", "BOSS", button);
                        badge.style.cssText = "position:absolute;left:28%;top:4px;width:33%;z-index:5;border:1px solid #f2d290;border-radius:4px;background:#4b2430;color:#ffe6ab;text-align:center;font:bold 9px/13px sans-serif;pointer-events:none";
                    }
                }
            }
            showCard() {
                // listen 把 this 绑定到被点的卡牌。长按已走原生介绍，不再弹第二层。
                if (_status.dragged || _status.longpressed || _status.force) return;
                const rect = this.getBoundingClientRect();
                const anchor = { clientX: rect.right, clientY: rect.top + rect.height / 2 };
                ui.click.touchpop();
                const dialog = ui.click.intro.call(this, anchor);
                _status.clicked = false;
                if (!dialog) return;
                const width = ui.window.clientWidth;
                const right = this.closest(".menu.main")?.getBoundingClientRect().right || rect.right;
                // 长说明按可用宽度展开，只调整本次弹窗。本体负责滚动、词条及关闭。
                dialog.style.width = Math.min(width - 20, dialog.textContent.length > 120 ? 400 : 260) + "px";
                dialog.style.backgroundColor = "rgba(24,22,26,.94)";
                lib.placePoppedDialog(dialog, anchor);
                dialog.style.left = Math.max(10, Math.min(right / (game.documentZoom || 1) + 10, width - dialog.offsetWidth - 10)) + "px";
            }
        });
    }
    // 原文从未覆盖的翻译表读取，房主/客机配置不一致时也能双向切换。
    const yangInfo = {
        shuoye_shanyao: "闪耀于原初宇宙的皇冠",
        shuoye_yuanchu_info: "持恒技，每回合限一次，当其他角色使用一张未被〖原初〗记录点数的牌指定你为目标时，你记录之并令此牌对你无效。每回合限一次，当你造成伤害时，你可以移去一项〖原初〗记录，令此伤害+1。每轮开始时，你增加或移去一项〖原初〗记录。",
        shuoye_xinghuan_info: "出牌阶段开始时，你可以将手牌中1张牌置于武将牌上，称为“环”，然后-1点体力上限。你使用“环区”内的牌无次数限制。",
        shuoye_shenhe_info: "当你发动〖星环〗时，你需指定X（原初记录数）种基本牌或普通锦囊牌的牌名并获得一点护甲，然后直到你下次发动〖星环〗前，你“环区”的牌只能视为这些牌名之中的牌使用或打出。以此法使用指定目标数大于一的锦囊牌后，本回合内〖神核〗失效。",
        shuoye_shanyao_info: "转换技，每回合限一次，一名角色使用或打出〖原初〗记录过点数的牌时，阴：你摸一张牌并增加1点体力上限（至多10）。阳：你将手牌摸至X张然后可以使用一张牌（X为你的〖原初〗记录数）。",
        shuoyexingqi_info: "持恒技，每名角色的回合开始时，若你的判定区内牌数小于2，你将牌堆顶一张牌随机当做【乐不思蜀】或【兵粮寸断】置入你的判定区。",
        shuoyemengjue_info: "一名角色的判定阶段开始时，你可以令一名角色获得你判定区内的一张牌。若如此做，本回合内你单次体力减少不超过1点。",
        shuoyezhouke_info: "当你失去判定区内的牌时，星盘正转一刻，你增加1点体力上限。当星盘转至十二刻时，开始〖" + get.poptip("shuoye_huizhuan") + "〗。",
        shuoye_huizhuan_info: "每名角色的回合开始时，星盘回转一刻，你减少1点体力上限恢复一点体力。回转期间星盘无法正转。当星盘回转至零刻时，结束回转，重新开始正转。",
        shuoyetaixu_info: "正转/回转期间，你每回合首次造成/受到的伤害+/-1。你使用【杀】的次数上限+X（X为当前星盘刻数）。",
        shuoyeyingyao_info: "锁定技，游戏开始时，你重新分配你的手牌数、体力上限和体力值。你的摸牌阶段摸牌数和出牌阶段使用【杀】的次数上限均+X（X为分配后三项数值的极差除以3，向下取整）。",
        shuoyewuzhu_info: "每轮每名其他角色限一次，若其体力上限小于你，则其首次对你造成的伤害-1；若其体力值大于你，则你首次对其造成的伤害+1。",
        shuoyeweiqie_info: "锁定技，每回合限一次，当你使用的牌未生效或被抵消后，你可以令一名其他角色的一个技能于本回合内失效。",
        shuoyetuoshi_info: "持恒技，每轮限一次，出牌阶段或当你成为一张牌的目标后，你可以令一名角色受到一张无来源的【决斗】，防止你因此受到的伤害。其所有手牌于本回合内均视为【杀】。若其有因〖威怯〗失效的技能，则其无法响应此【决斗】，且此【决斗】造成的伤害+1。",
        shuoye_canghai_info: "出牌阶段限一次，若你已受伤且手牌数不小于X，你可以弃置X张手牌，将体力回复至体力上限，然后获得X点护甲（X为你发动此技能时已损失的体力值）。<br><br>当你拥有护甲时，你的摸牌阶段摸牌数、出牌阶段使用【杀】的次数上限和手牌上限均+Y（Y为你已损失的体力值+1，至多为2）。",
        shuoye_yongshi_info: "每回合限一次，当你使用牌指定其他角色为目标时，若你的体力值大于1，你可以失去1点体力，令此牌不可被响应。",
        shuoye_qingtian_info: "每回合限一次，当你造成伤害后，你可以失去1点护甲，令受到此伤害的角色失去1点体力。",
        shuoyexiaoxiang_info: "一名角色于其回合内首次使用牌时（若该角色为你，则改为前两次），若此牌为伤害类牌，你获得1点护甲（至多为5）；否则你摸一张牌。若该角色于其回合内未使用过牌，则其回合结束时，你获得1点护甲并摸一张牌。当你以前述方式因一名角色使用牌而发动此技能后，你可以根据你当前的护甲数执行对应效果：<br>① 不计入次数。<br>② 你增加或减少1点护甲，然后重置〖潇湘〗。<br>③令此牌额外结算一次。<br>④ 你可失去2点护甲，选择并执行上述①②③中的一项。",
    };
    lib.shuoyeIf.refreshYangHeroes = function (pack = lib) {
        const yang = lib.shuoyeIf.qumoshi();
        pack.translate.shuoye_wanwo_info = yang ? wanwoBaseInfo + wanwoYangNote : wanwoBaseInfo;
        for (const key of Object.keys(yangInfo)) {
            pack.translate[key] = yang ? yangInfo[key] : translates[key];
        }
        const crown = pack.skill.shuoye_shanyao;
        if (!crown) return;
        if (yang) {
            delete crown.juexingji;
            delete crown.derivation;
            crown.zhuanhuanji = true;
            pack.translate.shuoye_shanyao_ab = yangInfo.shuoye_shanyao;
        } else {
            delete crown.zhuanhuanji;
            crown.juexingji = true;
            crown.derivation = "shuoye_huangguan";
            delete pack.translate.shuoye_shanyao_ab;
        }
    };
    lib.shuoyeIf.refreshYangHeroes(shuoye);
    // 只标亮下一次结算的一面，保留玩家提供的整段文案。
    shuoye.dynamicTranslate.shuoye_shanyao = function (player) {
        const text = lib.translate.shuoye_shanyao_info;
        if (!lib.shuoyeIf.qumoshi()) return text;
        const active = player.storage.shuoye_shanyao ? /阳：.*$/ : /阴：.*?(?=阳：)/;
        return text.replace(active, '<span class="bluetext">$&</span>');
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
    // 阳间模式仅在这里禁用空元行者的【神忏福音】。
    if (!lib.shuoyeQumoshiInfoBase) {
        lib.shuoyeQumoshiInfoBase = {
            shuoye_shenchanguyin: shuoye.translate["shuoye_shenchanguyin_info"],
        };
    }
    if (lib.shuoyeIf && lib.shuoyeIf.qumoshi()) {
        shuoye.translate["shuoye_shenchanguyin_info"] = "该模式不可用。";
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
    // 谱尼、孙寒华共享骨骼渲染器，未启用时保留静态立绘。
    try {
        installSpineAvatar();
    } catch (e) {
        console.warn("[朔夜] 骨骼头像初始化失败", e);
    }
    installDecisionAI(shuoye);
    return shuoye;
});

