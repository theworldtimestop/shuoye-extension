import characters from "./character.js";
import { archive, idOf, rosterGroups } from "./jiushe/roster.js";
const characterSort = {
	shuoye_sort_fate: ["shuoye_u_aoerjiamali", "shuoye_taikongyishitaer", "shuoye_aertuoliya", "shuoye_chongtiansiling", "shuoye_zhende", "shuoye_nilu", "shuoye_liangyishi"],
	shuoye_sort_sai: ["shuoye_miaoshitiannv", "shuoye_tianqixinghun", "shuoye_nutaocanglan", "shuoye_sp_nutaocanglan", "shuoye_mou_nutaocanglan", "shuoye_shi_nutaocanglan", "shuoye_weiershi", "shuoye_wujishengwu", "shuoye_xituo", "shuoye_qiaolienide", "shuoye_wuweijuezhe", "shuoye_zhenshiqiaotelude", "shuoye_kongyuanxingzhe", "shuoye_dilutianfeng", "shuoye_leinhaite", "shuoye_longyan", "shuoye_shengyuxieyan", "shuoye_zhaoyun", "shuoye_dihuangzhirong", "shuoye_leiyi", "shuoye_tianxundao", "shuoye_zhanyingkaluosi", "shuoye_guangyingkaluosi", "shuoye_shengguangmonika", "shuoye_sp_weiershi", "shuoye_hunyuantianzun"],
	shuoye_sort_1999: ["shuoye_lusijian", "shuoye_xingti", "shuoye_yuanlv", "shuoye_xugouji", "shuoye_luxi"],
	shuoye_sort_guanxing: ["shuoye_mieba", "shuoye_mieba_boss", "shuoye_zuguoren", "shuoye_fengchuanxiangzi", "shuoye_shuoye", "shuoye_ying", "shuoye_lixin", "shuoye_lx_guang", "shuoye_lx_an", "shuoye_weijier", "shuoye_v", "shuoye_izayoi", "shuoye_chunyeying"],
	shuoye_sort_zhanfu: ["shuoye_majunke", "shuoye_yuantoushanwo", "shuoye_shebengnainyin", "shuoye_quanmoutianbaohuo", "shuoye_mankanshizhenzi", "shuoye_yizhisilang", "shuoye_chanliuzi", "shuoye_sp_chanliuzi"],
	shuoye_sort_tongsu: ["shuoye_wenyang", "shuoye_luotong", "shuoye_weiyan", "shuoye_shenguojia", "shuoye_shenganning"],
	shuoye_sort_zhoushuhuizhan: ["shuoye_yiguyoutai", "shuoye_wutiaowu", "shuoye_ifwutiaowu", "shuoye_chengjinji", "shuoye_richekuanjian", "shuoye_sanlunxia", "shuoye_huzhangyuren"],
	shuoye_sort_ba: ["shuoye_ailisi", "shuoye_feiniaomashi", "shuoye_kongqirinai"],
	shuoye_sort_bengbeng: ["shuoye_xier", "shuoye_fuhua", "shuoye_kongzhilvzhe", "shuoye_huangquan", "shuoye_leidianyayi"],
	shuoye_sort_jojo: ["shuoye_sp_diyabolo", "shuoye_diyabolo", "shuoye_puqishenfu"],
	shuoye_sort_qiongmingsanjie: ["shuoye_weiyue", "shuoye_huoguang", "shuoye_wuxinchan"],
	shuoye_sort_qunyou: ["shuoye_ruolian", "shuoye_huangtian", "shuoye_huan_tianjiangshi"],
	shuoye_sort_taren: ["shuoye_bojiaoyang", "shuoye_altair"],
	// 无敌少侠
	shuoye_sort_wudishaoxia: ["shuoye_nuolan", "shuoye_make", "shuoye_cuige", "shuoye_cuige_boss"],
};

for (const [group, ids] of Object.entries(rosterGroups)) {
	characterSort[group].push(...ids.map(idOf));
}
const lastGroups = {
	shuoye_sort_jiushe: archive,
	shuoye_sort_mystery: ["shuoye_doom"],
	shuoye_sort_caidan: ["shuoye_sunhanhua", "shuoye_puni", "shuoye_sp_shuoye"],
};
const list = Object.values({ ...characterSort, ...lastGroups }).flat();
for (const i in characters) {
	if (!list.includes(i)) {
		if (!characterSort.shuoye_sort_shuoye) {
			characterSort.shuoye_sort_shuoye = [];
		}
		characterSort.shuoye_sort_shuoye.push(i);
	}
}
// 自动归类完「其他」后，末尾依次显示「旧设」和「彩蛋武将」。
Object.assign(characterSort, lastGroups);

const characterSortTranslate = {
	shuoye_sort_fate: "fate",
	shuoye_sort_sai: "赛尔号",
	shuoye_sort_1999: "1999",
	shuoye_sort_guanxing: "观星",
	shuoye_sort_ba: "BA",
	shuoye_sort_bengbeng: "崩坏",
	shuoye_sort_jojo: "JOJO",
	shuoye_sort_qiongmingsanjie: "穹明三杰",
	shuoye_sort_qunyou: "群友",
	shuoye_sort_zhoushuhuizhan: "咒术回战",
	shuoye_sort_zhanfu: "斩服少女",
	shuoye_sort_tongsu: "同素异形",
	shuoye_sort_taren: "他人设计",
	shuoye_sort_wudishaoxia: "无敌少侠",
	shuoye_sort_jiushe: "旧设",
	shuoye_sort_mystery: "神秘武将",
	shuoye_sort_caidan: "彩蛋武将",
};

export { characterSort, characterSortTranslate };
