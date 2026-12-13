const characterReplaces = {
	// 选将界面「切换」：iF五条悟 ⇄ 原五条悟
	shuoye_ifwutiaowu: ["shuoye_ifwutiaowu", "shuoye_wutiaowu"],
	shuoye_wutiaowu: ["shuoye_wutiaowu", "shuoye_ifwutiaowu"],
	// 选将界面「切换」：怒涛沧岚 → SP怒涛·沧岚 → 谋怒涛沧岚 → 势怒涛沧岚（四者循环）
	shuoye_nutaocanglan: ["shuoye_nutaocanglan", "shuoye_sp_nutaocanglan", "shuoye_mou_nutaocanglan", "shuoye_shi_nutaocanglan"],
	shuoye_sp_nutaocanglan: ["shuoye_sp_nutaocanglan", "shuoye_mou_nutaocanglan", "shuoye_shi_nutaocanglan", "shuoye_nutaocanglan"],
	shuoye_mou_nutaocanglan: ["shuoye_mou_nutaocanglan", "shuoye_shi_nutaocanglan", "shuoye_nutaocanglan", "shuoye_sp_nutaocanglan"],
	shuoye_shi_nutaocanglan: ["shuoye_shi_nutaocanglan", "shuoye_nutaocanglan", "shuoye_sp_nutaocanglan", "shuoye_mou_nutaocanglan"],
	// 选将界面「切换」：薇尔诗 ⇄ SP薇尔诗（同怒涛沧岚系列的双向循环）
	shuoye_weiershi: ["shuoye_weiershi", "shuoye_sp_weiershi"],
	shuoye_sp_weiershi: ["shuoye_sp_weiershi", "shuoye_weiershi"],
	// 选将界面「切换」：SP缠流子 ⇄ 原缠流子（与 iF五条悟 ⇄ 五条悟 同款）
	shuoye_sp_chanliuzi: ["shuoye_sp_chanliuzi", "shuoye_chanliuzi"],
	shuoye_chanliuzi: ["shuoye_chanliuzi", "shuoye_sp_chanliuzi"],
};

export default characterReplaces;
