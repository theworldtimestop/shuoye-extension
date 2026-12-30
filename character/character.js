import { lib } from "noname";

const characters = {
    shuoye_sp_diyabolo: {
        sex:"male", group:"jin", hp:4, maxHp:4, hujia:0, hasHiddenSkill:true, isZhugong:true,
        skills:["syd_twin","syd_eye","syd_boss"],
        img:"extension/朔夜/image/shuoye_sp_diyabolo.webp",
        dieAudios:["ext:朔夜/audio/die/shuoye_sp_diyabolo1.mp3"],
    },
    //怒涛沧岚
//#noname-kit-begin character:shuoye_nutaocanglan
    shuoye_nutaocanglan: {
        sex: "female",
        hp: 2,
        maxHp: 3,
        hujia: 1,
        group: "wei",
        skills: ["shuoye_canghai", "shuoye_yongshi", "shuoye_qingtian"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_nutaocanglan
//#noname-kit-begin character:shuoye_huoguang
    shuoye_huoguang: {
        sex: "male",
        hp: 4,
        group: "wei",
        skills: ["shuoyekuangren", "shuoyejitao"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_huoguang
//#noname-kit-begin character:shuoye_wuxinchan
    shuoye_wuxinchan: {
        sex: "female",
        hp: 3,
        group: "shu",
        skills: ["shuoyecangyin"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_wuxinchan
//#noname-kit-begin character:shuoye_weiyue
    shuoye_weiyue: {
        sex: "female",
        hp: 3,
        hujia: 1,
        group: "wei",
        skills: ["shuoyexiaoxiang"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_weiyue
//#noname-kit-begin character:shuoye_wujishengwu
    shuoye_wujishengwu: {
        sex: "male",
        hp: 4,
        group: "wei",
        skills: ["shuoyeyingyao", "shuoyewuzhu", "shuoyeweiqie", "shuoyetuoshi"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_wujishengwu
//#noname-kit-begin character:shuoye_zhenshiqiaotelude
    shuoye_zhenshiqiaotelude: {
        sex: "male",
        hp: 5,
        hujia: 3,
        group: "qun",
        skills: ["shuoyejinxuan", "shuoyekuangyan", "shuoyehuanghe"],
        img: "extension/朔夜/image/character/shuoye_zhenshiqiaotelude.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_zhenshiqiaotelude
//#noname-kit-begin character:shuoye_miaoshitiannv
    shuoye_miaoshitiannv: {
        sex: "female",
        hp: 3,
        group: "shen",
        skills: ["shuoyefushi", "shuoyeweilian"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_miaoshitiannv
//#noname-kit-begin character:shuoye_wutiaowu
    shuoye_wutiaowu: {
        sex: "male",
        hp: 4,
        group: "wei",
        skills: ["shuoyexiaxian", "shuoyeshushi", "shuoyewuliang"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_wutiaowu
//#noname-kit-begin character:shuoye_u_aoerjiamali
    shuoye_u_aoerjiamali: {
        sex: "female",
        hp: 4,
        group: "shen",
        skills: ["shuoye_xuanyan", "shuoye_jingtian", "shuoye_zhongji", "shuoye_ruli"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_u_aoerjiamali
//#noname-kit-begin character:shuoye_puni
    shuoye_puni: {
        sex: "none",
        hp: 1,
        maxHp: 8,
        hujia: 0,
        group: "shen",
        skills: ["shuoye_pn_zhenshen", "shuoye_pn_moshan", "shuoye_pn_qianlie", "shuoye_pn_shengtang"],
        img: "extension/朔夜/image/shuoye_puni.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_puni
//#noname-kit-begin character:shuoye_tianqixinghun
    shuoye_tianqixinghun: {
        sex: "female",
        hp: 3,
        group: "shen",
        skills: ["shuoyexingqi", "shuoyemengjue", "shuoyezhouke", "shuoyetaixu"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_tianqixinghun
//#noname-kit-begin character:shuoye_zuguoren
    shuoye_zuguoren: {
        sex: "male",
        hp: 4,
        group: "shen",
        skills: ["shuoyechaoneng", "shuoyeqiuxin", "shuoyedengshen"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_zuguoren
//#noname-kit-begin character:shuoye_puqishenfu
    shuoye_puqishenfu: {
        sex: "male",
        hp: 3,
        group: "shu",
        skills: ["shuoye_baishe"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_puqishenfu
//#noname-kit-begin character:shuoye_kongyuanxingzhe
    shuoye_kongyuanxingzhe: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_kongwang", "shuoye_yueshi", "shuoye_shenchanguyin"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_kongyuanxingzhe
//#noname-kit-begin character:shuoye_xier
    shuoye_xier: {
        sex: "female",
        hp: 3,
        maxHp: 6,
        group: "wei",
        skills: ["shuoye_shuangsheng", "shuoye_yongheng", "shuoye_laoyin"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_xier
//#noname-kit-begin character:shuoye_shuoye
    shuoye_shuoye: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_guanxing", "shuoye_jiugong", "shuoye_wuxing", "shuoye_bazhen"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shuoye
//#noname-kit-begin character:shuoye_kongzhilvzhe
    shuoye_kongzhilvzhe: {
        sex: "female",
        hp: 3,
        group: "shu",
        skills: ["shuoye_benghuai", "shuoye_yakong", "shuoye_zhendang", "shuoye_xujie"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_kongzhilvzhe
//#noname-kit-begin character:shuoye_fuhua
    shuoye_fuhua: {
        sex: "female",
        hp: 2,
        maxHp: 7,
        group: "shu",
        skills: ["shuoye_xianzong", "shuoye_tianya", "shuoye_fusheng", "shuoye_duchen"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_fuhua
//#noname-kit-begin character:shuoye_xingti
    shuoye_xingti: {
        sex: "female",
        hp: 4,
        group: "shen",
        skills: ["shuoye_kuanghuan", "shuoye_lianjin"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_xingti
//#noname-kit-begin character:shuoye_yuanlv
    shuoye_yuanlv: {
        sex: "female",
        hp: 4,
        group: "wei",
        skills: ["shuoye_qunxing", "shuoye_qinxian", "shuoye_shangbian", "shuoye_xiezou"],
        trashBin: [],
        isAiForbidden: true,
    },
//#noname-kit-end character:shuoye_yuanlv
//#noname-kit-begin character:shuoye_ying
    shuoye_ying: {
        sex: "female",
        hp: 3,
        group: "jin",
        skills: ["shuoye_zhuyuan", "shuoye_eyao", "shuoye_jingtu", "shuoye_yimeng"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_ying
//#noname-kit-begin character:shuoye_diyabolo
    shuoye_diyabolo: {
        sex: "male",
        hp: 4,
        group: "shu",
        skills: ["dybl_shishan", "dybl_muming", "dybl_mengyan"],
        img: "extension/朔夜/image/character/shuoye_diyabolo.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_diyabolo
//#noname-kit-begin character:shuoye_wenyang
    shuoye_wenyang: {
        sex: "female",
        hp: 3,
        maxHp: 4,
        hujia: 1,
        group: "jin",
        skills: ["shuoye_quedi", "shuoye_zhuifeng", "shuoye_choujue"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_wenyang
//#noname-kit-begin character:shuoye_luxi
    shuoye_luxi: {
        sex: "female",
        hp: 3,
        group: "qun",
        isZhugong: true,
        skills: ["shuoye_diedai", "shuoye_shouheng", "shuoye_lichang"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_luxi
//#noname-kit-begin character:shuoye_zhende
    shuoye_zhende: {
        sex: "female",
        hp: 2,
        maxHp: 3,
        hujia: 1,
        group: "qun",
        skills: ["shuoye_tuji", "shuoye_chouyan", "shuoye_molong", "shuoye_nupao"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_zhende
//#noname-kit-begin character:shuoye_aertuoliya
    shuoye_aertuoliya: {
        sex: "female",
        hp: 3,
        group: "qun",
        skills: ["shuoye_feichi", "shuoye_zhuangtian", "shuoye_yuedan", "shuoye_ranshao"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_aertuoliya
//#noname-kit-begin character:shuoye_taikongyishitaer
    shuoye_taikongyishitaer: {
        sex: "female",
        hp: 3,
        maxHp: 4,
        group: "shen",
        skills: ["shuoye_yuanchu", "shuoye_xinghuan", "shuoye_shenhe", "shuoye_shanyao"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_taikongyishitaer
//#noname-kit-begin character:shuoye_kongqirinai
    shuoye_kongqirinai: {
        sex: "female",
        hp: 3,
        group: "jin",
        skills: ["shuoye_zhongzhuang", "shuoye_zhongmu", "shuoye_lengjing", "shuoye_fengji"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_kongqirinai
//#noname-kit-begin character:shuoye_huangquan
    shuoye_huangquan: {
        sex: "female",
        hp: 3,
        maxHp: 4,
        group: "jin",
        skills: ["shuoye_sixiang", "shuoye_santu", "shuoye_yuzhan", "shuoye_fandu"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_huangquan
//#noname-kit-begin character:shuoye_feiniaomashi
    shuoye_feiniaomashi: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_jijia", "shuoye_zhongzhan"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_feiniaomashi
//#noname-kit-begin character:shuoye_ailisi
    shuoye_ailisi: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_qingsao", "shuoye_zhongshen", "shuoye_guanga"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_ailisi
//#noname-kit-begin character:shuoye_xugouji
    shuoye_xugouji: {
        sex: "female",
        hp: 3,
        maxHp: 4,
        hujia: 1,
        group: "wu",
        skills: ["shuoye_yixiang", "shuoye_yinyu", "shuoye_migong", "shuoye_xugou"],
        img: "extension/朔夜/image/character/shuoye_xugouji.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_xugouji
//#noname-kit-begin character:shuoye_fengchuanxiangzi
    shuoye_fengchuanxiangzi: {
        sex: "female",
        hp: 3,
        hujia: 1,
        group: "wei",
        skills: ["shuoye_yuqi", "shuoye_weituan", "shuoye_renou"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_fengchuanxiangzi
//#noname-kit-begin character:shuoye_chongtiansiling
    shuoye_chongtiansiling: {
        sex: "female",
        hp: 2,
        maxHp: 4,
        hujia: 1,
        group: "qun",
        skills: ["shuoye_wuming", "shuoye_suodi", "shuoye_juedao"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_chongtiansiling
//#noname-kit-begin character:shuoye_weiershi
    shuoye_weiershi: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_wanxiang", "shuoye_qiyuan"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_weiershi
//#noname-kit-begin character:shuoye_yiguyoutai
    shuoye_yiguyoutai: {
        sex: "male",
        hp: 2,
        group: "shu",
        skills: ["shuoye_chunai", "shuoye_mofang", "shuoye_juzhou", "shuoye_zhenyanxiangai"],
        img: "extension/朔夜/image/shuoye_yiguyoutai.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_yiguyoutai
//#noname-kit-begin character:shuoye_ruolian
    shuoye_ruolian: {
        sex: "female",
        hp: 3,
        group: "jin",
        skills: ["shuoye_shenpan", "shuoye_buqu"],
        img: "extension/朔夜/image/shuoye_ruolian.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_ruolian
//#noname-kit-begin character:shuoye_chengjinji
    shuoye_chengjinji: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_zuosha"],
        img: "extension/朔夜/image/shuoye_chengjinji.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_chengjinji
//#noname-kit-begin character:shuoye_dilutianfeng
    shuoye_dilutianfeng: {
        sex: "female",
        hp: 3,
        group: "shen",
        skills: ["shuoye_fazhou", "shuoye_fenghao", "shuoye_cangshu"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_dilutianfeng
//#noname-kit-begin character:shuoye_leinhaite
    shuoye_leinhaite: {
        sex: "male",
        hp: 4,
        group: "jin",
        skills: ["shuoye_kuimie", "shuoye_mingfu", "shuoye_luli"],
        img: "extension/朔夜/image/shuoye_leinhaite.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_leinhaite
//#noname-kit-begin character:shuoye_longyan
    shuoye_longyan: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_longqi"],
        img: "extension/朔夜/image/shuoye_longyan.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_longyan
    //【李信】一念神魔
//#noname-kit-begin character:shuoye_lixin
    shuoye_lixin: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_lx_huiren", "shuoye_lx_yinian", "shuoye_lx_beam_fx"],
        img: "extension/朔夜/image/shuoye_lixin.jpg",
        dieAudios: ["ext:朔夜/audio/die/shuoye_lixin1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_lixin
//#noname-kit-begin character:shuoye_shengyuxieyan
    shuoye_shengyuxieyan: {
        sex: "male",
        hp: 3,
        group: "wei",
        skills: ["shuoye_xukong", "shuoye_jingshi", "shuoye_shengxie", "shuoye_cishenjiwujian"],
        img: "extension/朔夜/image/character/shuoye_shengyuxieyan.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shengyuxieyan
//#noname-kit-begin character:shuoye_nilu
    shuoye_nilu: ["female", "shou", 6, ["shuoye_huangjinzhibei", "shuoye_shouzhishuzi", "shuoye_huangjinjuchang"], ["ext:朔夜/image/shuoye_nilu.jpg"]],
//#noname-kit-end character:shuoye_nilu
//#noname-kit-begin character:shuoye_majunke
    shuoye_majunke: {
        sex: "male",
        hp: 5,
        group: "qun",
        skills: ["shuoye_sifu", "shuoye_woxin"],
        img: "extension/朔夜/image/shuoye_majunke.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_majunke
//#noname-kit-begin character:shuoye_yuantoushanwo
    shuoye_yuantoushanwo: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_tianxin", "shuoye_kaiyan"],
        img: "extension/朔夜/image/shuoye_yuantoushanwo.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_yuantoushanwo
//#noname-kit-begin character:shuoye_shebengnainyin
    shuoye_shebengnainyin: {
        sex: "female",
        hp: 3,
        group: "qun",
        skills: ["shuoye_hezou", "shuoye_yuyin"],
        img: "extension/朔夜/image/shuoye_shebengnainyin.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shebengnainyin
//#noname-kit-begin character:shuoye_quanmoutianbaohuo
    shuoye_quanmoutianbaohuo: {
        sex: "male",
        hp: 3,
        group: "qun",
        skills: ["shuoye_tanzhuang", "shuoye_jiuli"],
        img: "extension/朔夜/image/shuoye_quanmoutianbaohuo.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_quanmoutianbaohuo
//#noname-kit-begin character:shuoye_mankanshizhenzi
    shuoye_mankanshizhenzi: {
        sex: "female",
        hp: 4,
        group: "qun",
        skills: ["shuoye_zongyu", "shuoye_youji"],
        img: "extension/朔夜/image/shuoye_mankanshizhenzi.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_mankanshizhenzi
//#noname-kit-begin character:shuoye_luotong
    shuoye_luotong: {
        sex: "female",
        hp: 4,
        group: "wu",
        skills: ["shuoye_qinzheng", "shuoye_renkang"],
        img: "extension/朔夜/image/shuoye_luotong.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_luotong
//#noname-kit-begin character:shuoye_yizhisilang
    shuoye_yizhisilang: {
        sex: "male",
        hp: 3,
        hujia: 1,
        group: "qun",
        skills: ["shuoye_zhiyi", "shuoye_caiyan"],
        img: "extension/朔夜/image/shuoye_yizhisilang.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_yizhisilang
//#noname-kit-begin character:shuoye_richekuanjian
    shuoye_richekuanjian: {
        sex: "male",
        hp: 4,
        group: "wu",
        skills: ["shuoye_zonglan", "shuoye_fuzhu", "shuoye_cisi"],
        img: "extension/朔夜/image/shuoye_richekuanjian.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_richekuanjian
//#noname-kit-begin character:shuoye_bojiaoyang
    shuoye_bojiaoyang: ["male", "tu", 4, ["shuoye_zhigu", "shuoye_weilong", "shuoye_polong", "shuoye_yuanhun", "shuoye_yuelong"], ["img:extension/朔夜/image/shuoye_bojiaoyang.jpg"]],
//#noname-kit-end character:shuoye_bojiaoyang
//#noname-kit-begin character:shuoye_ifwutiaowu
shuoye_ifwutiaowu: {
        sex: "female",
        hp: 3,
        group: "wei",
        skills: ["shuoye_if_liuyan", "shuoye_if_canghe", "shuoye_if_wuliang", "shuoye_if_fanzhuan", "shuoye_if_xiangbei"],
        img: "extension/朔夜/image/shuoye_ifwutiaowu.webp",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_ifwutiaowu
//#noname-kit-begin character:shuoye_weiyan
shuoye_weiyan: {
        sex: "female",
        hp: 3,
        group: "shu",
        skills: ["shuoye_zhuangshi", "shuoye_yinzhan", "shuoye_zhongao"],
        img: "extension/朔夜/image/shuoye_weiyan.webp",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_weiyan
//#noname-kit-begin character:shuoye_leidianyayi
    shuoye_leidianyayi: {
        sex: "female",
        hp: 3,
        group: "jin",
        skills: ["shuoye_yulei", "shuoye_huangshan", "shuoye_shenxian", "shuoye_huoying"],
        img: "extension/朔夜/image/shuoye_leidianyayi.jpg",
        dieAudios: ["ext:朔夜/audio/die/shuoye_leidianyayi1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_leidianyayi
    shuoye_lusijian: {
        sex: "female", group: "shu", hp: 3,
        skills: ["lsj_bafeng", "lsj_guanqi", "lsj_yulong", "lsj_wujun"],
        img: "extension/朔夜/image/shuoye_lusijian.jpg", trashBin: [],
    },
//#noname-kit-begin character:shuoye_sanlunxia
    shuoye_sanlunxia: {
        sex: "female",
        hp: 3,
        group: "qun",
        skills: ["shuoye_sanlun", "shuoye_yinliu", "shuoye_shufu"],
        img: "extension/朔夜/image/shuoye_sanlunxia.webp",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_sanlunxia
    // ===== 【无敌少侠】全局侠 / Invincible =====
//#noname-kit-begin character:shuoye_nuolan
    shuoye_nuolan: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_zhengfu", "shuoye_weitelumu_feixing", "shuoye_weitelumu_shoudao"],
        img: "extension/朔夜/image/shuoye_nuolan.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_nuolan
//#noname-kit-begin character:shuoye_make
    shuoye_make: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_wudi", "shuoye_weitelumu_feixing", "shuoye_weitelumu_bainian", "shuoye_weitelumu_suohou"],
        img: "extension/朔夜/image/shuoye_make.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_make
//#noname-kit-begin character:shuoye_zhaoyun
    shuoye_zhaoyun: {
        sex: "male",
        hp: 1,
        maxHp: 4,
        hujia: 0,
        group: "wei",
        skills: ["shuoye_longhun", "shuoye_juejing", "shuoye_chidan", "shuoye_qinggang"],
        img: "extension/朔夜/image/shuoye_zhaoyun2.png",
        dieAudios: ["ext:朔夜/audio/die/shuoye_zhaoyun1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_zhaoyun
//#noname-kit-begin character:shuoye_cuige
    // 崔格 · 摄政王（原「无敌少侠」独立包，已并入本包）
    shuoye_cuige: {
        sex: "male",
        group: "qun",
        hp: 5,
        maxHp: 5,
        hujia: 0,
        skills: ["shuoye_tiewan", "shuoye_feixing", "shuoye_zitai", "shuoye_zhili", "shuoye_silie"],
        isZhugong: true,
        img: "extension/朔夜/image/shuoye_cuige.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_cuige
//#noname-kit-begin character:shuoye_cuige_boss
    // 最终的摄政王-崔格（boss 模式专用变体：体力上限 10，其余与原崔格相同）
    shuoye_cuige_boss: {
        sex: "male",
        group: "qun",
        hp: 10,
        maxHp: 10,
        hujia: 0,
        skills: ["shuoye_tiewan", "shuoye_feixing", "shuoye_zitai", "shuoye_zhili", "shuoye_silie"],
        isZhugong: true,
        // 只做 boss 挑战用，写法模仿【U-奥尔加玛丽】：数据里不打 isBoss，
        // 而是在 main/precontent.js 的 boss 模式 arenaReady 里动态标成 boss；
        // isUnseen 让它不出现在图鉴 / 点将 / 自由选将 / 设置→武将 列表。
        isUnseen: true,
        img: "extension/朔夜/image/shuoye_cuige.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_cuige_boss
//#noname-kit-begin character:shuoye_dihuangzhirong
    // 帝皇之戎（赛尔号）：阳形态=帝皇之钺（男），阴形态=帝皇之御（女）。
    // 立绘 / 性别 / 技能组随【万煌】切换，阴形态立绘走 characterSubstitute（见 character/index.js）。
    shuoye_dihuangzhirong: {
        sex: "male",
        group: "wei",
        hp: 3,
        maxHp: 3,
        hujia: 0,
        skills: ["shuoye_wanhuang"],
        img: "extension/朔夜/image/shuoye_dihuangzhirong.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_dihuangzhirong
//#noname-kit-begin character:shuoye_shenguojia
    // 【神郭嘉】星月奇佐
    // 立绘：用 image/shuoye_shenguojia.webp（动图，浏览器自己循环画帧，不会抽动），
    // 静态图 image/shuoye_shenguojia.jpg 留作保底（不在局内使用）
    shuoye_shenguojia: {
        sex: "female",
        group: "shen",
        hp: 1,
        // 初始体力上限 6（早期是 10，已削）
        maxHp: 6,
        hujia: 0,
        // 内部技能（击杀台词）走神牧的 group，不进这里，否则技能栏会显示无翻译的 id
        skills: ["shuoye_shenmu", "shuoye_jimou", "shuoye_lantian"],
        // 立绘用动图：动图是背景图，浏览器自己循环画帧，不存在视频暂停/重挂的抽动，
        // 而且选将框、图鉴、设置→武将列表都自动是动的（这些界面都只设背景图）。
        img: "extension/朔夜/image/shuoye_shenguojia.webp",
        dieAudios: ["ext:朔夜/audio/die/shuoye_shenguojia1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shenguojia
//#noname-kit-begin character:shuoye_huangtian
    //【黄天】势 / 不胜传说：势力群，体力3/上限3，初始护甲1
    shuoye_huangtian: {
        sex: "female",
        group: "qun",
        hp: 3,
        hujia: 1,
        skills: ["shuoye_shizhu", "shuoye_zhouyou", "shuoye_busheng"],
        img: "extension/朔夜/image/shuoye_huangtian.jpg",
    },
//#noname-kit-end character:shuoye_huangtian
//#noname-kit-begin character:shuoye_sp_nutaocanglan
    shuoye_sp_nutaocanglan: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        hujia: 2,
        group: "wei",
        skills: ["shuoye_sp_lingbo", "shuoye_sp_fulan", "shuoye_sp_youming"],
        img: "extension/朔夜/image/shuoye_sp_nutaocanglan.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_sp_nutaocanglan
//#noname-kit-begin character:shuoye_mou_nutaocanglan
    shuoye_mou_nutaocanglan: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        hujia: 0,
        group: "shu",
        skills: ["shuoye_mou_luozhu", "shuoye_mou_xieyu", "shuoye_mou_shuiyue", "shuoye_mou_haolu"],
        img: "extension/朔夜/image/shuoye_mou_nutaocanglan.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_mou_nutaocanglan
//#noname-kit-begin character:shuoye_chanliuzi
    shuoye_chanliuzi: {
        sex: "female",
        hp: 1,
        group: "shu",
        skills: ["shuoye_chanliuzi_shenyi"],
        img: "extension/朔夜/image/shuoye_chanliuzi.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_chanliuzi
//#noname-kit-begin character:shuoye_sp_chanliuzi
    shuoye_sp_chanliuzi: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        group: "shu",
        skills: ["shuoye_sp_chanliuzi_shuangjian", "shuoye_sp_chanliuzi_chousi", "shuoye_sp_chanliuzi_qixue"],
        img: "extension/朔夜/image/shuoye_sp_chanliuzi.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_sp_chanliuzi
//#noname-kit-begin character:shuoye_leiyi
    shuoye_leiyi: {
        sex: "male",
        hp: 3,
        maxHp: 3,
        group: "shen",
        skills: ["shuoye_tianmingshan", "shuoye_leishen_tianmingshan"],
        img: "extension/朔夜/image/shuoye_leiyi.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_leiyi
//#noname-kit-begin character:shuoye_liangyishi
    shuoye_liangyishi: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        group: "qun",
        skills: ["shuoye_canhua", "shuoye_moyan"],
        img: "extension/朔夜/image/shuoye_liangyishi.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_liangyishi
//#noname-kit-begin character:shuoye_sunhanhua
    shuoye_sunhanhua: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        group: "wu",
        skills: ["shuoye_chongxu", "shuoye_miaojian", "shuoye_lianhua"],
        img: "extension/朔夜/image/shuoye_sunhanhua.jpg",
        dieAudios: ["ext:朔夜/audio/die/shuoye_sunhanhua1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_sunhanhua
//#noname-kit-begin character:shuoye_tianxundao
    shuoye_tianxundao: {
        sex: "male",
        hp: 4,
        group: "qun",
        skills: ["shuoye_ninglun", "shuoye_zhihai"],
        img: "extension/朔夜/image/shuoye_tianxundao.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_tianxundao
//#noname-kit-begin character:shuoye_huan_tianjiangshi
    //【幻·天将士】忧愁的希望：群，3/3，初始护甲0。
    // 常/幻双形态：[源]与点数记录、形态切换见 skill.js 的 lib.shuoyeHt；
    // 幻技（超神/独往/若梦）不在 skills 里，入幻时由 lib.shuoyeHt.switchForm 加上，
    // 但已写在【刻魂】的 derivation 中，所以千幻聆音与技能页也能看到它们的台词。
    shuoye_huan_tianjiangshi: {
        sex: "male",
        group: "qun",
        hp: 3,
        maxHp: 3,
        hujia: 0,
        skills: ["shuoye_ht_kehun", "shuoye_ht_liaotian", "shuoye_ht_shihui", "shuoye_ht_shizui"],
        img: "extension/朔夜/image/shuoye_huan_tianjiangshi.jpg",
        dieAudios: ["ext:朔夜/audio/die/shuoye_huan_tianjiangshi1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_huan_tianjiangshi
//#noname-kit-begin character:shuoye_shenganning
    // 【神柑柠】同素异形·神甘宁 · 称号「永别天过」 · 评级 S
    shuoye_shenganning: {
        sex: "female",
        hp: 3,
        maxHp: 6,
        hujia: 0,
        group: "shen",
        skills: ["shuoye_poxi", "shuoye_jieying"],
        img: "extension/朔夜/image/shuoye_shenganning.jpg",
        dieAudios: ["ext:朔夜/audio/die/shuoye_shenganning1.mp3"],
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shenganning
//#noname-kit-begin character:shuoye_shi_nutaocanglan
    shuoye_shi_nutaocanglan: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        hujia: 1,
        group: "wei",
        skills: ["shuoye_shangshan", "shuoye_hainu", "shuoye_kuangsha"],
        img: "extension/朔夜/image/shuoye_shi_nutaocanglan.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shi_nutaocanglan
//#noname-kit-begin character:shuoye_huzhangyuren
    // 【虎杖悠仁】咒术回战 · 称号「黑闪王」 · 评级 SS（朔夜没有评级字段，这里只做设计记录）
    // 势力：蜀；体力 4/4；初始护甲 0（不写 hujia）
    shuoye_huzhangyuren: {
        sex: "male",
        hp: 4,
        group: "shu",
        skills: ["shuoye_hzyr_rongqi", "shuoye_hzyr_qikuo"],
        img: "extension/朔夜/image/shuoye_hzyr.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_huzhangyuren
//#noname-kit-begin character:shuoye_zhanyingkaluosi
    // 【战英卡洛斯】赛尔号 · 称号「战之狂热」 · 男 · 蜀 · 4/4 · 初始护甲 0 · 评级 S
    // 名字的「战」由 lib.namePrefix 单独上色（红字＋金描边，见 skill.js 模块级注册）
    shuoye_zhanyingkaluosi: {
        sex: "male",
        hp: 4,
        maxHp: 4,
        hujia: 0,
        group: "shu",
        skills: ["shuoye_nuetao", "shuoye_shengzhan"],
        img: "extension/朔夜/image/shuoye_zhanyingkaluosi.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_zhanyingkaluosi
//#noname-kit-begin character:shuoye_guangyingkaluosi
    // 【光英卡洛斯】赛尔号 · 称号「光之惩戒」 · 男 · 吴 · 4/4 · 初始护甲 0 · 评级 S
    shuoye_guangyingkaluosi: {
        sex: "male",
        hp: 4,
        maxHp: 4,
        hujia: 0,
        group: "wu",
        skills: ["shuoye_tianheshengmangzhan"],
        img: "extension/朔夜/image/shuoye_guangyingkaluosi.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_guangyingkaluosi
//#noname-kit-begin character:shuoye_shengguangmonika
    // 【圣光莫妮卡】赛尔号 · 称号「自然之灵」 · 女 · 群 · 4/4 · 初始护甲 0 · 评级 S · 简介留空
    shuoye_shengguangmonika: {
        sex: "female",
        hp: 4,
        maxHp: 4,
        hujia: 0,
        group: "qun",
        skills: ["shuoye_shengyukongxin", "shuoye_zaijian_taohuayuan"],
        img: "extension/朔夜/image/shuoye_shengguangmonika.png",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_shengguangmonika
//#noname-kit-begin character:shuoye_sp_weiershi
    // 【SP薇尔诗】赛尔号 · 称号「世界意志X」 · 女 · 神 · 体力 3/3 · 初始护甲 0 · 评级 SS
    // 简介：星球意志的化身！
    // 立绘：按【神郭嘉】同款做法，img 直接指向动画 webp（浏览器自己循环画帧，选将框/图鉴/局内都自动是动的）。
    // 素材 image/shuoye_sp_weiershi.webp 尚未提供，放入后立即生效；缺失时走引擎默认图，不影响任何结算。
    shuoye_sp_weiershi: {
        sex: "female",
        hp: 3,
        maxHp: 3,
        hujia: 0,
        group: "shen",
        skills: ["shuoye_sp_leyuan", "shuoye_sp_qiyuan"],
        img: "extension/朔夜/image/shuoye_sp_weiershi.webp",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_sp_weiershi
//#noname-kit-begin character:shuoye_chunyeying
    // 【春野樱】忍界大战 · 女 · 晋 · 4/4 · 初始护甲 0 · 评级 SS
    shuoye_chunyeying: {
        sex: "female",
        hp: 4,
        maxHp: 4,
        hujia: 0,
        group: "jin",
        skills: ["shuoye_yongchenquan", "shuoye_jiyiyinghualuo"],
        img: "extension/朔夜/image/shuoye_chunyeying.jpg",
        trashBin: [],
    },
//#noname-kit-end character:shuoye_chunyeying
};
for (let i in characters) {
    characters[i].img = characters[i].img || `extension/朔夜/image/character/${i}.jpg`;
}
export default characters;
