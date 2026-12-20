import { lib, game, ui, get, ai, _status } from "noname"

const characterTitles = {
	// 【虎杖悠仁】黑闪王
	shuoye_huzhangyuren: "黑闪王",
	shuoye_cuige: "摄政王",
	shuoye_cuige_boss: "摄政王",
	shuoye_ifwutiaowu: "向北",
	shuoye_lixin: '<span class="shj-title-gold">一</span><span class="shj-title-dark">念</span><span class="shj-title-gold">神</span><span class="shj-title-dark">魔</span>',
	shuoye_lx_guang: '<span class="shj-title-gold">光</span>',
	shuoye_lx_an: '<span class="shj-title-dark">暗</span>',
	shuoye_nutaocanglan: "水王",
	shuoye_sp_nutaocanglan: "假日水王",
	shuoye_mou_nutaocanglan: "春节水王",
	// 【势怒涛沧岚】水王本体
	shuoye_shi_nutaocanglan: "水王本体",
	// 【神柑柠】神甘宁同素异形
	shuoye_shenganning: "永别天过",
	shuoye_weiyue: "穹明",
	shuoye_wujishengwu: "极",
	shuoye_zuguoren: "渴爱",
	shuoye_leiyi: "怒雷神裁",
	shuoye_feiniaomashi:'秘密女仆',
	shuoye_ailisi:'女仆勇者',
	shuoye_yiguyoutai:'<span style="color:#FFB3D9">纯</span><span style="color:#FF9EC4">爱</span><span style="color:#FF8AB4">战</span><span style="color:#FF6FA5">神</span>',
	shuoye_ruolian: "势",
	shuoye_chengjinji: "赌徒",
	shuoye_dilutianfeng: "敕赦",
	shuoye_leinhaite: "混沌地王",
	shuoye_longyan: "虐龙古咒",
	shuoye_shengyuxieyan: "堕神",
	shuoye_nilu: '<span style="color:#AA0000;-webkit-text-stroke:0.6px #e8c25a;text-shadow:0 0 3px rgba(232,194,90,.9),0 0 9px rgba(200,150,30,.55),0 0 18px rgba(160,120,20,.35);font-weight:700;">所多玛之兽</span>',
    shuoye_majunke: "M风纪委员长",
    shuoye_yuantoushanwo: "超越天赋",
    shuoye_shebengnainyin: "单恋者",
    shuoye_quanmoutianbaohuo: "投了下一把",
    shuoye_mankanshizhenzi: "暂时的二星",
    shuoye_luotong: "勤政爱民",
    shuoye_yizhisilang: "小裁缝",
    shuoye_richekuanjian: "律师审判长",
    shuoye_bojiaoyang: "困兽之笼",
    shuoye_weiyan: "是",
    shuoye_leidianyayi: "雷之律者",
    shuoye_sanlunxia: "最终BOSS",
	shuoye_nuolan: "全能侠",
	shuoye_make: "Invincible",
	shuoye_zhaoyun: "赤胆游龙",
	shuoye_dihuangzhirong: "直至烈阳升起",
	shuoye_shenguojia: "星月奇佐",
	shuoye_huangtian: "势",
	shuoye_chanliuzi: "不屈的鲜血",
	shuoye_sp_chanliuzi: "羞涩的英雄",
	// 【两仪式】空之境界
	shuoye_liangyishi: "空之境界",
	// 【孙寒华】剑仙
	shuoye_sunhanhua: "剑仙",
	// 【天循道】魂帝
	shuoye_tianxundao: "魂帝",
	// 【幻·天将士】忧愁的希望
	shuoye_huan_tianjiangshi: "忧愁的希望",
	// 【战英卡洛斯】战之狂热
	shuoye_zhanyingkaluosi: "战之狂热",
	// 【光英卡洛斯】光之惩戒
	shuoye_guangyingkaluosi: "光之惩戒",
	// 【圣光莫妮卡】自然之灵
	shuoye_shengguangmonika: "自然之灵",
	// 【SP薇尔诗】世界意志X
	shuoye_sp_weiershi: "世界意志X",
	// 【春野樱】忍界大战
	shuoye_chunyeying: "忍界大战",
};
export default characterTitles;
