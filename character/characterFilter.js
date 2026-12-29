import { lib, game, ui, get, ai, _status } from '../../../../noname.js'
import characters from './character.js'
import { characters as epicCharacters } from './epicThree.js'

const banCharacters = [
	"shuoye_mieba_boss",
	"shuoye_altair",
	"shuoye_sp_diyabolo",
	"shuoye_u_aoerjiamali",
	"shuoye_tianqixinghun",
	"shuoye_taikongyishitaer",
	"shuoye_shuoye",
	"shuoye_zhende",
	"shuoye_zhenshiqiaotelude",
	"shuoye_kongzhilvzhe",
	"shuoye_cuige",
	"shuoye_chanliuzi",
	"shuoye_weijier",
];

// 【区模式】开启后仅保留这些武将
const quModeAllow = [
	"shuoye_sp_shuoye",
	"shuoye_taikongyishitaer", "shuoye_tianqixinghun", "shuoye_wujishengwu",
	"shuoye_nutaocanglan", "shuoye_weiyue",
	"shuoye_sp_diyabolo",
	"shuoye_v",
	"shuoye_longyan",
	"shuoye_fengchuanxiangzi",
	"shuoye_weiershi",
	"shuoye_ailisi",
	"shuoye_ruolian",
	"shuoye_chengjinji",
	"shuoye_wutiaowu",
	"shuoye_ifwutiaowu",
	"shuoye_huoguang",
	"shuoye_dilutianfeng",
	"shuoye_qiaolienide",
	"shuoye_xugouji",
	"shuoye_xituo",
	"shuoye_lixin",
	"shuoye_yiguyoutai",
	"shuoye_majunke",
	"shuoye_yuantoushanwo",
	"shuoye_shebengnainyin",
	"shuoye_quanmoutianbaohuo",
	"shuoye_mankanshizhenzi",
	"shuoye_luotong",
	"shuoye_weiyan",
	"shuoye_yizhisilang",
	"shuoye_richekuanjian",
	"shuoye_leidianyayi",
	"shuoye_lusijian", "shuoye_sanlunxia",
	"shuoye_nuolan",
	"shuoye_make",
	"shuoye_zhaoyun",
	"shuoye_nilu",
	"shuoye_dihuangzhirong",
	"shuoye_shenguojia",
	// 【黄天】势 / 不胜传说
	"shuoye_huangtian",
	// 【SP怒涛·沧岚】
	"shuoye_sp_nutaocanglan",
	// 【谋怒涛沧岚】
	"shuoye_mou_nutaocanglan",
	// 【势怒涛沧岚】
	"shuoye_shi_nutaocanglan",
	// 【空元行者】（阳间模式下禁用【神忏福音】）
	"shuoye_kongyuanxingzhe",
	// 【空崎日奈】（阳间模式不削弱）
	"shuoye_kongqirinai",
	// 【SP缠流子】（阳间模式白名单；变身目标【缠流子】不在白名单内，切换武将牌不受禁将限制）
	"shuoye_sp_chanliuzi",
	// 【雷伊】
	"shuoye_leiyi",
	// 【两仪式】
	"shuoye_liangyishi",
	// 【孙寒华】彩蛋武将
	"shuoye_sunhanhua",
	// 【天循道】魂帝
	"shuoye_tianxundao",
	// 【虎杖悠仁】（阳间模式白名单；本角色在阳间模式下技能效果与描述都不改）
	"shuoye_huzhangyuren",
	// 【神柑柠】神甘宁同素异形（阳间模式白名单；技能不削弱）
	"shuoye_shenganning",
	// 【十六夜咲夜】（阳间模式白名单；本角色在阳间模式下技能效果与描述都不改）
	"shuoye_izayoi",
	// 【战英卡洛斯】赛尔号（阳间模式白名单；技能效果与描述都不改）
	"shuoye_zhanyingkaluosi",
	// 【光英卡洛斯】赛尔号（阳间模式白名单；技能效果与描述都不改）
	"shuoye_guangyingkaluosi",
	// 【圣光莫妮卡】赛尔号（阳间模式白名单；技能效果与描述都不改）
	"shuoye_shengguangmonika",
	// 【SP薇尔诗】赛尔号（阳间模式白名单；技能效果与描述都不改）
	"shuoye_sp_weiershi",
	// 【露西】/【冲田总司】/【圣谕邪魇】/【无为觉者】/【莱茵哈特】/【黄泉】
	// 按需求一并加入阳间模式：本模式下技能效果与描述都不改
	"shuoye_luxi",
	"shuoye_chongtiansiling",
	"shuoye_shengyuxieyan",
	"shuoye_wuweijuezhe",
	"shuoye_leinhaite",
	"shuoye_huangquan",
	// 【混元天尊】赛尔号（阳间模式白名单；本角色在阳间模式下技能效果与描述都不改）
	"shuoye_hunyuantianzun",
	"shuoye_puni",
	"shuoye_mieba",
	// 【春野樱】忍界大战（阳间模式白名单；本角色在阳间模式下技能效果与描述都不改）
	"shuoye_chunyeying",
];

// 客机收到房主的模式后，选将和技能结算应使用同一条房间规则。
function isYangMode() {
	if (game.online && typeof _status.shuoyeQumoshi === "boolean") return _status.shuoyeQumoshi;
	return lib.config.extension_朔夜_qumoshi;
}

const characterFilters = {};
for (const name of [...Object.keys(characters), ...Object.keys(epicCharacters), "shuoye_altair", "shuoye_v", "shuoye_mieba", "shuoye_mieba_boss", "shuoye_sp_shuoye"]) {
	characterFilters[name] = () => {
		if (isYangMode()) {
			return quModeAllow.includes(name);
		}
		if (banCharacters.includes(name)) {
			return !lib.config.extension_朔夜_jinmiao;
		}
		return true;
	};
}

// 【李信】光明神/弑杀神为隐藏形态：默认不出现在选将列表，
// 只能通过【一念】变身进入；开启「李信调试」后才作为可选武将显示。
for (const name of ["shuoye_lx_guang", "shuoye_lx_an"]) {
	characterFilters[name] = () => {
		if (isYangMode()) {
			return false;
		}
		// 录像复现时保持可见：否则关掉「李信调试」后候选池会少两个，选将结果顺位错位
		if (typeof _status !== "undefined" && _status.video) {
			return true;
		}
		return !!lib.config.extension_朔夜_lixin_debug;
	};
}

// 【维吉尔】数据在 weijier.js，不在上面的遍历里，这里单独登记：计入「禁顶阴」、阳间模式禁用
characterFilters.shuoye_weijier = () => {
	if (isYangMode()) return false;
	return !lib.config.extension_朔夜_jinmiao;
};
// 【魔影】/「V」为召唤物：不进选将池
characterFilters.shuoye_wj_moying = () => false;
characterFilters.shuoye_wj_v = () => false;

export default characterFilters;
