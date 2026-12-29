// 卡面短演出。公开技能编号只用于查表，绘制不访问游戏对象、随机数、牌面或联机接口。
// 独立演出：[毫秒、色板、画法]。原有徽记：图案、色板、动势。派生技能按实际入口区分。
const designs = {
    shuoye_mou_luozhu: [1040, "tide", riverBank], // 洛渚
    shuoye_mou_xieyu: [900, "pearl", seaSphere], // 澥宇
    shuoye_mou_shuiyue: [995, "ocean", moonTear], // 水月
    shuoye_mou_haolu: [1120, "tide", torrentialBlades], // 浩露
    shuoyekuangren: [790, "steel", cardSever], // 狂刃
    shuoyecangyin: [890, "pearl", tideChime], // 沧吟
    shuoyelonglin: "scale tide ward", // 珑鳞
    shouyelongxiao: [985, "tide", dragonCall], // 珑啸
    shuoyejinxuan: [1060, "royalGold", twinDrakes], // 金玄
    shuoyekuangyan: "chalice ruby burst", // 狂宴
    shuoyehuanghe: [850, "wine", hungryFangs], // 荒合
    shuoyefushi: [980, "mist", seasonFan], // 浮世
    shuoyeweilian: "yin plum swirl", // 威怜
    shuoyeliangjie: [980, "night", sundialBreak], // 量劫
    shuoyexiaxian: [840, "abyss", infiniteGap], // 下限
    shuoyeshushi: [970, "iris", dualCore], // 术式
    shuoyewuliang: [1150, "luna", endlessHorizon], // 无量
    shuoye_xuanyan: [900, "royalGold", suitEdict], // 宣言
    shuoye_jingtian: [1000, "flame", skyPiercer], // 惊天
    shuoye_zhongji: [880, "royal", ultimateU], // 终极
    shuoye_ruli: [1120, "royalGold", paleWorld], // 人理
    shuoyechaoneng: [700, "ruby", heatVision], // 超能
    shuoyeqiuxin: [800, "steel", fickleApplause], // 求心
    shuoye_yuqi: [840, "mist", pianoRain], // 雨泣
    shuoye_weituan: [950, "luna", bandLights], // 卫团
    shuoye_dinghan: [915, "silver", musicStand], // 定汉
    shuoye_powei: [810, "mist", breakCircle], // 破围
    shuoye_dengshen: [1100, "night", stageAscent], // 登神
    shuoyedengshen: [1020, "brass", eagleAscend], // 登神
    shuoye_taoming: [970, "blood", masquerade], // 讨命
    shuoye_renou: [980, "mist", marionette], // 人偶
    shuoye_huishi: [930, "rose", refrain], // 慧识
    shuoye_shenfen: [950, "wine", shatteredStage], // 神愤
    shuoye_feichi: [785, "forge", redline], // 飞驰
    shuoye_zhuangtian: "ammo steel rise", // 装填
    shuoye_yuedan: "aim ruby cut", // 约弹
    shuoye_ranshao: [935, "flame", afterburner], // 燃烧
    shuoye_tuji: [820, "wine", bannerCharge], // 突击
    shuoye_chouyan: [940, "soot", vengefulFire], // 仇焰
    shuoye_molong: [1080, "blood", darkDrake], // 魔龙
    shuoye_nupao: [955, "flame", dragonRoar], // 怒咆
    shuoye_shouheng: [870, "azure", capacitor], // 守恒
    shuoye_lichang: [925, "abyss", forceField], // 力場
    shuoye_poxi: [820, "wine", stealSuits], // 魄袭
    shuoye_jieying: [885, "amber", raidCamp], // 劫营
    shuoye_quedi: "lance steel surge", // 却敌
    shuoye_zhuifeng: [800, "steel", armourBreaker], // 椎坚
    shuoye_choujue: [885, "wine", oathEmbers], // 仇决
    dybl_shishan: [980, "blood", erasedTime], // 时删
    dybl_muming: [920, "wine", epitaph], // 墓铭
    dybl_mengyan: [800, "soot", blindfold], // 蒙眼
    shuoye_qunxing: [1000, "luna", milkyWay], // 群星
    shuoye_qinxian: [860, "mist", fourStrings], // 琴弦
    shuoye_shangbian: [950, "royal", entropy], // 熵变
    shuoye_xiezou: "music ice rise", // 协奏
    shuoye_xiaotiqin_skill1: "fiddle mist ripple", // 小提琴
    shuoye_xiaotiqin_skill2: [860, "iris", stormBow], // 小提琴
    shuoye_xianzong: "feather jade swirl", // 仙踪
    shuoye_tianya: [940, "ink", farShore], // 天涯
    shuoye_fusheng: [890, "pearl", floatingLife], // 浮生
    shuoye_duchen: [1050, "flame", phoenixDown], // 渡尘
    shuoye_benghuai: [790, "void", voidCharge], // 崩坏
    shuoye_yakong: [930, "void", foldSpace], // 亚空
    shuoye_zhendang: [840, "void", seismicPulse], // 震荡
    shuoye_xujie: [1150, "void", imaginaryGate], // 虚界
    shuoye_guanxing: [1030, "frost", sevenStars], // 观星
    shuoye_jiugong: "grid sun seal", // 九宫
    shuoye_wuxing: [970, "jade", elements], // 五行
    shuoye_wuxing_xuanwu: "turtle tide ripple", // 玄武
    shuoye_wuxing_zhuque: "phoenix amber surge", // 朱雀
    shuoye_wuxing_canglong: "dragon jade rise", // 苍龙
    shuoye_wuxing_baihu: "tiger steel burst", // 白虎
    shuoye_wuxing_qilin: "kirin sun rise", // 麒麟
    shuoye_bazhen: "bagua amber orbit", // 八阵
    shuoye_baishe: "snake steel swirl", // 白蛇
    shuoye_xinyue: "moon plum burst", // 新月
    shuoye_tianzao: "clock sun orbit", // 天造
    shuoye_qiangyun: "heart rose rise", // 强运
    shuoye_shuangsheng: [945, "luna", twinSouls], // 双生
    shuoye_yongheng: "butterfly royal ward", // 永恒
    shuoye_laoyin: "gem iris seal", // 烙印
    shuoye_laoyin_zhongmo: "thorn plum seal", // 终末
    shuoye_laoyin_dansheng: "flower rose rise", // 诞生
    shuoye_kuanghuan: [880, "rose", recordParty], // 狂欢
    shuoye_lianjin: "flask jade orbit", // 炼金
    shuoye_zhuyuan: [900, "night", wishSlips], // 诸愿
    shuoye_eyao: [910, "storm", omenEye], // 恶曜
    shuoye_jingtu: [1120, "wine", stillRealm], // 净土
    shuoye_yimeng: [990, "storm", dreamCut], // 一梦
    shuoye_sixiang: [915, "blood", scarletPetals], // 四相
    shuoye_santu: [1060, "wine", threePaths], // 三途
    shuoye_yuzhan: [930, "storm", rainSever], // 雨斩
    shuoye_fandu: [1010, "blood", reverseRiver], // 反渡
    shuoye_jijia: [910, "forge", gearDock], // 机甲
    shuoye_zhongzhan: [910, "azureFire", heavySalvo], // 重战
    shuoye_abishu_skill: "cannon azure cut", // 阿比舒
    shuoye_qingsao: [805, "frost", cleanSweep], // 清扫
    shuoye_zhongshen: [960, "ocean", suitRevival], // 众神
    shuoye_guanga: [1060, "azureFire", railLight], // 光啊
    shuoye_yixiang: "mask plum rise", // 意象
    shuoye_yinyu: [935, "night", hiddenPhrase], // 隐喻
    shuoye_migong: "maze royal orbit", // 迷宫
    shuoye_xugou: [1050, "plum", eightFictions], // 虚构
    shuoye_mofang: [880, "silver", mirrorCopy], // 模仿
    shuoye_liixiang_chunai: [1000, "iris", promiseRing], // 纯爱
    shuoye_lingzhou: [930, "plum", curseArchive], // 灵咒
    shuoye_shenpan: "scales sun seal", // 审判
    shuoye_buqu: [810, "rose", returnBlow], // 不屈
    shuoye_fazhou: [890, "brass", quarterSeal], // 法咒
    shuoye_kuimie: [920, "steel", shatterMail], // 溃灭
    shuoye_longqi: [1020, "wine", dragonPact], // 龙契
    shuoye_shouzhishuzi: [1070, "wine", beastRecord], // 兽之数字
    shuoye_huangjinjuchang: "theater amber rain", // 怀抱溶解的黄金剧场
    shuoye_sifu: "chain steel ward", // 死缚
    shuoye_woxin: [890, "ruby", spikedResolve], // 我心
    shuoye_tianxin: [840, "silver", blindSense], // 天心
    shuoye_kaiyan: [990, "sun", spiritEye], // 开眼
    shuoye_hezou: [980, "rose", brassBand], // 合奏
    shuoye_yuyin: [890, "plum", lastEcho], // 余音
    shuoye_tanzhuang: [800, "tide", scanner], // 探装
    shuoye_jiuli: [980, "abyss", circuitCube], // 究理
    shuoye_zongyu: [870, "brass", coinRush], // 纵欲
    shuoye_youji: [775, "amber", buddyStrike], // 友击
    shuoye_qinzheng: "scroll sun rise", // 勤政
    shuoye_renkang: "shield jade ripple", // 仁抗
    shuoye_zhiyi: [935, "rose", loom], // 织衣
    shuoye_caiyan: "scissors steel cut", // 裁研
    shuoye_zonglan: [920, "silver", evidenceLedger], // 纵览
    shuoye_fuzhu: [920, "brass", executionGavel], // 伏诛
    shuoye_zhigu: [820, "steel", ironStocks], // 桎梏
    shuoye_weilong: [1060, "night", ironCage], // 围笼
    shuoye_yuanhun: [980, "wine", hauntedLamp], // 怨魂
    shuoye_yuelong: [870, "ruby", cageBreak], // 跃笼
    shuoye_yinzhan: [910, "wine", warDrink], // 饮战
    shuoye_zhongao: "flag ruby rise", // 忠傲
    shuoye_kuanggu: [840, "soot", boneFury], // 狂骨
    shuoye_yulei: [875, "storm", stormEquip], // 御雷
    shuoye_shenxian: [970, "iris", thunderAvatar], // 神现
    shuoye_huoying: [820, "blood", shadowCards], // 祸影
    shuoye_tianjizhijing_skill: [905, "plum", lightningEdge], // 天殛之境
    shuoye_weitelumu_baoQuan: [775, "ruby", joinedFists], // 维特鲁姆抱拳
    shuoye_weitelumu_chongji: [875, "ruby", sonicCharge], // 维特鲁姆冲击
    shuoye_wudi: [935, "azure", invincibleBadge], // 无敌
    shuoye_weitelumu_bainian: [835, "amber", hammerFists], // 维特鲁姆拜年
    shuoye_weitelumu_suohou: [850, "amber", chokeHold], // 维特鲁姆锁喉
    shuoye_longhun: [1060, "frost", dragonSoul], // 龙魂
    shuoye_juejing: [905, "ice", lastStand], // 绝境
    shuoye_chidan: [850, "wine", crimsonLoyalty], // 赤胆
    shuoye_qinggang: [850, "frost", azureSteel], // 青釭
    shuoye_shanxian: [805, "silver", lostKey], // 甚贤
    shuoye_tiewan: [895, "steel", ironFist], // 铁腕
    shuoye_feixing: [815, "silver", seatExchange], // 维特鲁姆飞行
    shuoye_zitai: [890, "steel", regentGuard], // 维特鲁姆姿态
    shuoye_silie: "claws ruby cut", // 维特鲁姆撕裂
    shuoye_poye: [930, "sun", pierceNight], // 破夜
    shuoye_xinghuo: [870, "flame", imperialSpark], // 星火
    shuoye_shenmu: [920, "royalGold", divineMantle], // 神牧
    shuoye_huizuo: [885, "ink", counsel], // 慧佐
    shuoye_jimou: [965, "frost", tacticalBoard], // 极谋
    shuoye_lantian: [1050, "night", holdSky], // 揽天
    shuoye_shizhu: [900, "brass", traitorGaze], // 噬主
    shuoye_zhouyou: [780, "sun", elbowAlly], // 肘友
    shuoye_sp_lingbo: [810, "ocean", rippleStep], // 凌波
    shuoye_sp_fulan: [930, "frost", mistGuard], // 浮岚
    shuoye_sp_youming: [1010, "abyss", oceanDepth], // 幽溟
    shuoye_chanliuzi_shenyi_jiang: [810, "ruby", restartFiber], // 激昂
    shuoye_chanliuzi_yiti: [895, "ruby", livingCollar], // 一体
    shuoye_chanliuzi_jifeng: [700, "blood", jetWings], // 疾风
    shuoye_chanliuzi_wupaizi: [790, "rose", brokenBeat], // 无拍子
    shuoye_chanliuzi_gengyi: [950, "amber", swapRaiment], // 更衣
    shuoye_chanliuzi_kuangbao: [855, "soot", berserkJaw], // 狂暴
    shuoye_chanliuzi_buqu: [855, "blood", stitchWounds], // 不屈
    shuoye_sp_chanliuzi_shuangjian: [810, "blood", crossedShears], // 双剪
    shuoye_sp_chanliuzi_chousi: [875, "plum", extractThread], // 抽丝
    shuoye_sp_chanliuzi_qixue: [815, "ruby", vitalDrop], // 气血
    shuoye_chongxu: [850, "jade", emptyClash], // 冲虚
    shuoye_miaojian: [910, "jade", adeptSwords], // 妙剑
    shuoye_lianhua: "lotus jade rise", // 莲华
    shuoye_ht_kehun: [930, "royal", twelveSouls], // 刻魂
    shuoye_ht_liaotian: [855, "luna", pluckSky], // 掠天
    shuoye_ht_shihui: [970, "royal", eclipseLight], // 噬辉
    shuoye_ht_shizui: [945, "plum", hourglassTrade], // 时罪
    shuoye_ht_chaoshen: [965, "royalGold", borrowedPowers], // 超神
    shuoye_ht_duwang: [820, "royal", reforgePairs], // 独往
    shuoye_ht_ruomeng: [1020, "iris", dreamRipple], // 若梦
    shuoye_ht_kill: [720, "plum", fallingNova], // 击杀
    shuoye_hzyr_rongqi: [865, "soot", sealVessel], // 容器
    shuoye_hzyr_qikuo: [1020, "blood", twentySeals], // 契阔
    shuoye_hzyr_sihaijiexiongdi: [795, "rose", bloodBrothers], // 四海皆兄弟
    shuoye_hzyr_zhanji: [690, "ruby", sliceLattice], // 斩击
    shuoye_shengyukongxin: [910, "jade", hollowScript], // 王·圣语空心
    shuoye_zaijian_taohuayuan: [1080, "jade", peachHaven], // 王·再见桃花源
    shuoye_sp_leyuan: [985, "luna", twoGardens], // 乐园
    shuoye_sp_qiyuan: [920, "rose", astralWish], // 祈愿
    shuoye_wuwei: [1030, "sun", emptyMind], // 无为
    shuoye_jinmie: [950, "flame", kindleAsh], // 烬灭
    shuoye_shenzhou: [910, "flame", healAndBurn], // 神咒
    shuoye_ranshang: [790, "amber", burningScar], // 燃殇
    shuoye_yugu: [940, "brass", ancientExchange], // 御古
    shuoye_jietian: [840, "frost", splitHeaven], // 揭天
    shuoye_hytz_shenqi: [925, "royalGold", divineTear], // 神泣
    shuoye_wj_nashou: [910, "ice", weaponCycle], // 拿手好戏
    shuoye_wj_jizhong: [780, "azureFire", focusEdge], // 集中
    shuoye_wj_zhenmoren: "blueflame azure rise", // 真魔人
    shuoye_wj_moying: [920, "azure", mirrorShade], // 魔影
    shuoye_wj_shunshan: [615, "ice", blinkShift], // 瞬闪
    shuoye_wj_moneng: [830, "azureFire", duplicateCharge], // 魔能
    shuoye_wj_yingliu: [915, "abyss", shadeReturn], // 影流
    shuoye_wjv_shouzhang: [700, "silver", canePierce], // 手杖
    shuoye_wjv_griffon: [875, "azureFire", stormRaptor], // 雷电鸟格里芬
    shuoye_wjv_heibao: [745, "plum", stalkingShadow], // 暗影黑豹
    shuoye_wjv_emeng: [935, "night", nightmareMeteor], // 噩梦石头人
    shuoye_wjv_morenxin: [830, "void", bindSource], // 魔人之心
    shuoye_v_heibao: "panther iris cut", // 暗影黑豹
    shuoye_v_heart: [990, "plum", inkAwakening], // 魔人之心
    shuoye_wj_ym_feixiang: [755, "azureFire", flyingCrescent], // 飞翔斩
    shuoye_wj_ym_jizou: [705, "silver", runningDraw], // 疾走居合
    shuoye_wj_ym_shangtiao: [920, "ice", liftAndDrop], // 上挑坠击
    shuoye_wj_ym_xuwu: [1040, "abyss", suspendedBlades], // 虚无刀界
    shuoye_wj_buqu: [875, "silver", defiantCards], // 不屈
    shuoye_wj_ym_ciyuan: [850, "azureFire", dimensionCut], // 次元斩
    shuoye_wj_bw_liuxing: [705, "sun", meteorBoot], // 流星脚
    shuoye_wj_bw_shenglong: [845, "silver", risingGauntlet], // 升龙拳
    shuoye_wj_bw_handi: [955, "flame", infernoImpact], // 撼地烈狱
    shuoye_wj_my_xuanren: [810, "ice", bladeRotor], // 旋刃
    shuoye_wj_my_baiwan: [805, "azureFire", millionThrusts], // 百万戳击
    shuoye_wj_my_shangtiao: [780, "frost", phantomLift], // 魅影上挑
    shuoye_wj_my_jianqi: [860, "luna", chasingWave], // 剑气追斩
    shuoye_wj_my_shenchong: [700, "royal", stinger], // 深冲利刺
    shuoye_wj_hj_jianzhen: "armory ice orbit", // 幻影剑阵
    shuoye_wj_hj_wanjian: [850, "azureFire", bladeVolley], // 万箭齐发
    shuoye_wj_hj_jixi: [730, "royal", ambushSwords], // 急袭
    shuoye_wj_hj_wuyueyu: [980, "luna", mayRain], // 五月雨
    shuoye_wj_shijie: [1020, "plum", splitWorld], // “V的世界”
    shuoye_wj_bw_yuelun: [825, "frost", lunarKick], // 月轮踢
    shuoye_wj_bw_rilun: [845, "sun", solarKick], // 日轮踢
    shuoye_chanliuzi_shanren: [680, "ruby", scissorFlash], // 闪刃
    shuoye_tianheshengmangzhan: "sunblade sun surge", // 天河圣芒斩
    shuoye_huangshan_zhi: [675, "storm", flashGuard], // 荒闪
    shuoye_izayoi_dmgbuff: [935, "frost", arrestedTime], // 时之滞
};
const palettes = {
    // 暗面、主体、亮部、点金
    tide:  ["#051941", "#1077bb", "#60fff4", "#fff1a4"],
    jade:  ["#07242d", "#059978", "#98ffe6", "#ffda7d"],
    ice:   ["#092058", "#458aff", "#c6ffff", "#89faff"],
    steel: ["#13233b", "#526f98", "#e1f7ff", "#ffa44c"],
    azure: ["#071043", "#1349ff", "#5fdaff", "#d0fdff"],
    royal: ["#17093b", "#6336db", "#c0a5ff", "#75ffff"],
    iris:  ["#240739", "#9a3cf4", "#ffc1ff", "#6dfaff"],
    mist:  ["#262049", "#807acc", "#ecdcff", "#ffbaca"],
    plum:  ["#200c30", "#83227f", "#ff72a1", "#ffd4ea"],
    rose:  ["#490d31", "#e63b7d", "#ffb9dc", "#ffe594"],
    ruby:  ["#370920", "#ce1036", "#ff6761", "#ffdc81"],
    amber: ["#471c21", "#f55418", "#ffbe49", "#fff2b9"],
    sun:   ["#3d1d0e", "#c77d14", "#ffdf79", "#ffffdc"],
    abyss: ["#060d31", "#164cd2", "#58efff", "#e0fffb"],
    frost: ["#071937", "#287ea9", "#d1fcff", "#e3bd77"],
    pearl: ["#04243d", "#168fa7", "#9bffed", "#ffc4aa"],
    soot:  ["#170b1b", "#6a132f", "#ff3849", "#ffc2a1"],
    storm: ["#12072f", "#5925d7", "#cf91ff", "#ffeded"],
    void:  ["#100520", "#5f1a9b", "#f59aff", "#ffb332"],
    blood: ["#270628", "#a3093c", "#ff3569", "#cfdcff"],
    wine:  ["#210921", "#82123d", "#ff926e", "#ffe29c"],
    flame: ["#320b1c", "#c52c11", "#ff9140", "#fff0a2"],
    ink:   ["#071729", "#235462", "#71dcc4", "#ffe19e"],
    royalGold: ["#1c112d", "#7e3a50", "#ffe391", "#fffcdc"],
    night: ["#0e0d2c", "#442881", "#dbb5ff", "#ecbd72"],
    ocean: ["#051e38", "#1057a1", "#52ccff", "#fff4d3"],
    luna:  ["#180d35", "#404acb", "#aeecff", "#ffa7de"],
    brass: ["#27131a", "#97562a", "#ffd383", "#fffcec"],
    forge: ["#0b1734", "#365c99", "#a8efff", "#ff6d32"],
    silver: ["#0b132b", "#455789", "#daeaff", "#9de4ff"],
    azureFire: ["#030e2c", "#1044c3", "#1ddcff", "#ecffff"],
};
const times = { cut: 650, surge: 710, ward: 740, burst: 880, orbit: 920, rise: 810, seal: 825, rain: 960, swirl: 885, ripple: 790 };
export const durations = {};
// 画法的第四个形参是入射角。只给用到它的招式测量来向，其余群攻可以共用绘制结果。
export const directed = new Set();
const recipes = new Map();
for (const [id, spec] of Object.entries(designs)) {
    const key = "sy:" + id;
    if (Array.isArray(spec)) {
        const [ms, color, scene] = spec;
        if (scene.length >= 4) directed.add(key);
        recipes.set(key, { colors: palettes[color], scene });
        durations[key] = ms;
        continue;
    }
    const [motif, color, move] = spec.split(" ");
    if (move === "cut" || move === "surge") directed.add(key);
    recipes.set(key, { motif, colors: palettes[color], move });
    durations[key] = times[move];
}

const { sin, cos, PI, min, max, abs } = Math, tau = PI * 2;
const part = (t, a, b) => max(0, min(1, (t - a) / (b - a)));
const ease = t => 1 - (1 - t) ** 3;
const white = "#fffef4";
function mirror(b, draw) {
    draw();
    b.at(0, 0, 0, -1, 1, draw);
}
function kite(b, x, y, r, dark, rim, angle = 0) {
    b.at(x, y, angle, r, r, () => {
        b.p("M0 -1 L.55 0 0 1 -.55 0Z", dark, rim, 1.1 / r);
        b.p("M0 -.94 L.5 0 0 .52Z", rim);
    });
}

// 前段聚光、主体落点、余辉。方位由本端座次测量，不使用屏幕绝对坐标。
export function drawSkill(b, key, t, opt = {}) {
    const { motif, colors, move, scene } = recipes.get(key);
    const angle = Number.isFinite(opt.angle) ? opt.angle : -.55;
    if (scene) {
        // 压暗牌面中央，边缘仍能看清手牌数、血条与判定标记。
        b.glow(0, 0, 142, 148, colors[0], .94, false);
        scene(b, t, colors, angle);
        return;
    }
    const [dark, mid, light, gold] = colors;
    const hit = move === "seal" || move === "rain" ? .31 : .245;
    const enter = ease(part(t, 0, hit)), u = part(t, hit, 1), pop = ease(u);
    const pulse = sin(PI * u), fade = (1 - u) ** 2;
    const attack = move === "cut" || move === "surge";
    const arc = move === "swirl" || move === "orbit";
    let tilt = 0, x = 0, y = 0, scale = .23 + enter * .77;
    b.glow(0, 0, 120, 130, dark, .94, false);
    b.glow(0, 0, 98, 100, mid, .77 * enter);
    if (attack) {
        const reach = move === "surge" ? 88 : 42;
        const shift = -reach * (1 - enter) + (pop - .25) * 22;
        x = cos(angle) * shift;
        y = sin(angle) * shift;
        tilt = (move === "cut" ? -.42 : .16) * (1 - enter);
        b.at(0, 0, angle, 1, 1, () => {
            b.alpha(1 - u, () => {
                const head = -124 + 248 * ease(part(t, .04, .5));
                b.glow(head, 0, 50, 15, light, .78);
                b.line([-137, -4, head, -9 * fade, head + 14, 1, head, 7 * fade], null, 0, mid);
                b.line([-134, -4, head, 1, head - 12, 4 * fade], null, 0, white);
                for (let i = 0; i < (b.light ? 4 : 9); i++) {
                    const yy = (i % 2 ? 1 : -1) * (18 + i * 5);
                    const xx = head - (i * 33) % 93;
                    b.line([max(-139, xx - 45), yy, max(-139, xx), yy * .88], i % 2 ? gold : light, 1.4);
                }
            });
            if (u) {
                const r = 21 + pop * 97;
                b.alpha(fade, () => b.oval(0, 0, r * .36, r, null, light, 3));
                b.sparks(u, 2, 0, gold, 17, 139, 0, 2.8, 22);
            }
        });
    } else if (arc) {
        const spin = t * 2.8 + enter * .8;
        tilt = (move === "swirl" ? -.45 : .24) * (1 - enter) + .06 * sin(tau * t);
        b.at(0, 0, move === "swirl" ? -.6 : -.2, 1, move === "swirl" ? .55 : .95, () => {
            for (let i = 0; i < 3; i++) {
                const a = spin + tau * i / 3, r = 114 - enter * 39 + 19 * pop;
                b.arc(0, 0, r, r, a - 1.88, a, 2 + 1.6 * fade, i === 1 ? gold : light);
                b.oval(0, 0, r + 5, r + 5, null, light, 1, 0, a - 1.3, a - .2);
                b.star(r * cos(a), r * sin(a), 8, gold);
            }
        });
    } else if (move === "seal" || move === "ward") {
        const r = move === "seal" ? 127 - 57 * enter + 4 * pop : 42 + 31 * enter + 8 * pop;
        b.at(0, 0, 1.1 * (1 - enter) - t * .35, r / 75, r / 75, () => {
            b.oval(0, 0, 75, 75, dark + "66", mid, 4);
            b.oval(0, 0, 75, 75, null, light, 1.1);
            b.many(8, (i, a) => b.at(0, 0, a, 1, 1, () => {
                b.line([-21, -68, 0, -80, 21, -68], i % 2 ? light : gold, 1.35);
                kite(b, 0, -79, i % 2 ? 5 : 9, dark, gold);
                if (!b.light) b.line([-16, -62, -7, -66, 7, -66, 16, -62], light, 1);
            }));
        });
        if (move === "seal") y = -42 * (1 - enter);
        else scale += .09 * pulse;
    } else if (move === "rise" || move === "rain" || move === "ripple") {
        const up = move !== "rain";
        y = (up ? 1 : -1) * ((1 - enter) * 49 - pop * 13);
        for (let i = 0; i < (b.light ? 6 : 14); i++) {
            const v = (t + i * .63) % 1;
            const xx = (i % 2 ? 1 : -1) * (25 + (i * 37) % 71) + 10 * sin(i + t * 4);
            const yy = (up ? 1 : -1) * (108 - 216 * v);
            b.alpha(.8 * sin(v * PI), () => {
                b.line([xx, yy, xx - 2, yy + (up ? 1 : -1) * (10 + 17 * v)], light, 1.1);
                if (!(i % 3)) b.star(xx, yy, 5, gold, 1.6);
            });
        }
        for (let i = 0; i < 2; i++) {
            const v = part(t, i * .18, .8 + i * .18), r = 38 + 91 * ease(v);
            b.alpha(sin(v * PI), () => {
                b.oval(0, 49, r, .26 * r, null, light, 1.6);
                b.arc(0, 49, r - 8, .26 * r - 2, v * 4, v * 4 + 3, 2.2, gold);
            });
        }
    } else {
        scale += .15 * sin(PI * part(t, hit, .56));
        b.alpha(1 - pop, () => {
            b.many(b.light ? 8 : 15, (i, a) => b.at(0, 0, a, 1, 1, () => {
                const r = 75 + 52 * enter - (i % 3) * 16;
                b.line([-5, -41, 0, -r, 5, -39], null, 0, i % 2 ? light : mid);
            }));
        });
        if (u) b.alpha(fade, () => b.oval(0, 0, 121 * pop, 121 * pop, null, light, 4 * fade));
    }
    b.at(x, y, tilt, scale, scale, () => emblem(b, motif, colors, t, enter, pop, pulse));
    if (u) {
        b.flare(part(u, 0, .43), x, y, light, move === "burst" ? .91 : .51, attack ? angle : -.15);
        if (!attack) b.sparks(u, x, y, gold, b.light ? 9 : 18, move === "burst" ? 145 : 111, -1.57, tau, move === "rise" ? -33 : 19);
    }
}

function emblem(b, motif, colors, t, enter, pop, pulse) {
    const [d, m, l, g] = colors;
    const enamel = b.grad(-32, -50, 26, 54, l, m, d, m);
    const metal = b.grad(-30, -54, 27, 50, white, g, m, l, white);
    const open = .15 + .85 * enter;
    const spin = 1 - enter;
    const shine = (x, y, r = 11) => b.star(x, y, r, white, 1.3, t * .9);
    const gem = (x, y, r, a = 0) => kite(b, x, y, r, m, g, a);
    const jewel = (x, y, r) => {
        b.oval(x, y, r, r, d, g, 1.5);
        b.oval(x, y, r * .7, r * .7, m, l, 1);
        shine(x, y, r * .94);
    };
    const feather = () => {
        b.p("M-4 41 Q-39 -5 0 -67 Q9 -44 19 -30 L10 -32 23 -22 23 -11 11 -15 24 -6 Q28 18 -4 41Z", enamel, l, 1.7);
        b.p("M0 -66 Q-9 -26 -2 14 L-15 -10 -8 14 -18 7 -4 41 Q-35 -4 0 -66Z", l);
        b.p("M-13 65 Q4 6 0 -54 M-3 18 L12 2 M-2 2 L12 -12 M-3 -18 L-11 -35", null, g, 1.8);
    };
    const sword = () => {
        b.p("M-7 23 L-9 -37 -4 -68 0 -89 8 -51 7 23 3 31 4 59 0 68 -4 59 -3 31Z", enamel, l, 1.5);
        b.p("M0 -87 L0 18 -6 22 -6 -40Z", white);
        b.p("M0 -80 L4 -41 3 10 0 20Z", m);
        b.p("M0 29 L-27 11 -19 26 -7 27 0 35 7 27 19 26 27 11Z", metal, g, 1);
        b.line([0, 30, 0, 59], g, 2);
        gem(0, 23, 10);
    };
    switch (motif) {
        case "dragon":
            // 云头、须角与龙珠分层。龙身绕珠合拢，龙须和尾梢稍后归位。
            b.at(0, 4, -.5 * spin + .14 * pulse, 1, 1, () => {
                b.p("M-64 -20 C-88 28 -34 81 27 62 C79 45 78 -17 49 -43 Q82 -9 70 2 L71 -21 62 -7 55 -27 Q59 15 38 27 C5 49 -35 30 -23 -3 L-17 -22 -44 -8Z", enamel, l, 2);
                b.p("M-64 -17 C-77 60 44 88 59 17 C28 69 -46 44 -42 3 L-46 8 -55 -9Z", metal);
                for (let i = 0; i < 6; i++) {
                    b.at(0, -2, i * .39 - .69 + .24 * spin, 1, 1, () => {
                        b.p("M-7 42 L1 57 10 42 1 49Z", d, g, .9);
                    });
                }
                b.at(-7, -8, .27 * spin, 1, 1, () => {
                    b.p("M-43 -21 Q-76 -46 -59 -75 L-41 -47 -39 -71 -23 -51 2 -48 16 -32 39 -26 34 -10 10 -9 22 3 37 4 15 14 -4 3 -28 5 -43 20 -38 -1 -58 9Z", enamel, l, 2);
                    b.p("M-27 -43 L-54 -66 -41 -62 -54 -83 -29 -68 -26 -82 -15 -62 3 -50Z", metal, g, 1.3);
                    b.p("M-22 -30 L5 -26 -9 -19Z", white);
                    b.p("M10 -9 L15 -2 19 -9 M24 -9 L28 -3 31 -10", white, g, 1);
                    b.p("M-4 -9 Q-30 -22 -32 10 M31 -21 Q44 -14 56 -29 T76 -46", null, g, 1.9);
                    b.p("M-15 -39 Q-8 -39 7 -30 L-16 -32Z", g);
                    shine(-6, -25, 7);
                });
            });
            b.glow(36, 12, 36, 36, l, .96);
            jewel(36 + 16 * spin, 12, 10 + 2 * pulse);
            break;
        case "phoenix":
            mirror(b, () => {
                b.at(0, 6, -.48 * spin + .16 * pulse, open, 1, () => {
                    b.p("M0 5 Q13 -36 40 -31 Q69 -33 91 -77 Q86 -10 27 2 L62 0 Q36 20 4 17Z", enamel, l, 2);
                    for (let i = 0; i < 4; i++) {
                        b.at(6, 10, .24 * i, 1 - .105 * i, 1 - i * .1, () => {
                            b.p("M0 0 Q29 -25 41 -24 Q69 -27 85 -61 Q76 -24 39 -15Z", i % 2 ? l : metal);
                        });
                    }
                    b.p("M4 16 C62 23 28 63 75 63 Q37 76 32 47 Q25 31 5 29Z", enamel, g, 1.2);
                    b.p("M6 15 Q16 35 17 54 T48 76 Q21 81 9 62Z", metal);
                    shine(81, -51, 9);
                });
            });
            b.p("M0 83 L-13 10 Q-20 -5 0 -31 L-7 -63 7 -46 19 -52 12 -37 24 -31 9 -30 Q7 -16 14 3Z", metal, g, 1.65);
            gem(0, 8, 19);
            shine(0, 6, 14);
            break;
        case "tiger":
            mirror(b, () => {
                b.p("M2 -57 L31 -48 Q48 -68 67 -55 L55 -21 68 7 51 5 65 24 40 26 12 53 -1 56", enamel, g, 2);
                b.p("M41 -41 L58 -51 51 -29Z M-1 -53 L14 -49 0 -18Z M5 -22 L17 -42 33 -37Z M60 -3 L28 -18 32 -26Z M48 3 L30 13 55 11Z", d);
                b.p("M4 3 L15 -13 51 -17 25 4Z", d, l, 1.4);
                b.p("M12 -5 Q26 -16 40 -12 L22 -3Z", g);
                b.p("M19 -11 L23 -4 25 -14Z", d);
                b.p("M2 27 L18 5 40 18 25 37 10 31 0 34Z", metal, g, 1.2);
                b.p("M9 35 L13 63 23 35Z", white, g, .9);
                b.p("M26 19 L76 11 M24 23 L67 29 M22 26 L57 43", null, l, 1.4);
                shine(29, -10, 6 + 6 * pulse);
            });
            b.p("M-14 19 L0 14 14 19 0 29Z", d, g, 1.4);
            gem(0, -36, 8);
            break;
        case "turtle":
            mirror(b, () => {
                b.at(0, 0, -.43 * spin + .12 * pulse, 1, 1, () => {
                    b.p("M27 -31 Q78 -47 85 3 L63 -12 45 -1 28 -8Z M26 16 Q54 34 51 62 L22 43Z", metal, l, 1.5);
                    b.p("M42 -18 Q63 -30 80 -4 M36 32 L49 53", null, d, 2);
                });
            });
            b.p("M-12 -38 Q-26 -68 0 -76 Q26 -68 12 -38Z M-6 41 L0 77 6 41Z", enamel, g, 2);
            b.p("M-44 -28 L-19 -48 19 -48 44 -28 51 8 35 44 0 61 -35 44 -51 8Z", enamel, g, 2.5);
            b.p("M0 -29 L26 -15 26 15 0 32 -26 15 -26 -15Z", d, l, 2.2);
            b.p("M0 -29 V-48 M0 32 V60 M26 -15 L44 -27 M26 15 L44 22 M-26 -15 L-44 -27 M-26 15 L-44 22", null, g, 2);
            b.at(0, 0, t * 2.4, 1, 1, () => {
                b.p("M-65 36 C-7 98 96 -23 36 -62 Q51 -72 67 -50 L61 -24 74 -37 Q81 13 24 44 Q-32 77 -65 36Z", metal, l, 1.15);
                b.p("M37 -62 L46 -44 17 -56Z", g);
            });
            jewel(0, 0, 15);
            break;
        case "kirin":
            b.at(0, 0, -.24 * spin, 1, 1, () => {
                b.p("M-38 64 C-79 55 -71 -13 -44 -39 L-65 -51 -39 -52 -18 -70 -6 -46 8 -40 19 -23 57 1 52 19 30 24 6 10 12 52 -15 66Z", enamel, l, 2);
                b.p("M-22 -39 L-12 -15 4 -10 13 8 38 16 17 12 4 2 -1 30 -7 50 -25 60 Q-8 15 -28 -8Z", metal);
                b.p("M-52 -3 L-78 12 -68 -8 -81 -17 -51 -40 -54 -22 -36 -31 -53 11 -37 1 -41 39 -18 22 -29 66 -65 54 -52 48 -75 34Z", metal, g, 1.2);
                b.p("M-5 -35 L37 -85 30 -51 60 -71 43 -43 24 -43 7 -22Z", metal, g, 1.5);
                b.p("M-5 -23 L17 -12 4 -10Z", white);
                b.p("M43 5 L51 7 45 11Z", d);
                b.p("M35 21 Q53 49 76 23 Q66 49 45 38 L56 58 29 33Z", enamel, g, 1.25);
                shine(6, -15, 8);
                shine(38, -79, 11);
                jewel(-34, -11, 10);
            });
            break;
        case "fiddle":
            b.at(-6, 1, .44, 1, 1, () => {
                mirror(b, () => {
                    b.p("M-1 -26 C18 -38 32 -13 18 -5 Q11 6 24 13 C50 34 24 72 -1 66Z", enamel, g, 2);
                    b.p("M21 -13 Q27 -30 5 -26 M30 23 Q39 49 10 58", null, l, 1.6);
                    b.p("M15 11 C17 4 11 6 12 16 S11 28 8 21", null, d, 2.6);
                    b.oval(8, -64, 5, 2.5, g);
                    b.oval(8, -54, 5, 2.5, g);
                });
                b.p("M-3 -72 H3 L7 10 H-7Z M-7 35 H7 L3 60 H-3Z", d, g, 1.1);
                b.p("M-3 -68 L-4 44 M3 -68 L4 44 M-8 23 H8", null, l, 1.5);
                b.oval(0, -76, 7, 8, enamel, g, 1.5);
                b.at(29 - enter * 43 + pop * 23, 13, .08, 1, 1, () => {
                    b.p("M-81 -1 Q-46 4 79 -4 L73 3 -81 7Z", null, g, 2.2);
                    b.line([-80, 1, -57, 0, -57, 6, -81, 8], g, 1, metal);
                });
                shine(1, 16, 9 + 7 * pulse);
            });
            break;
        case "bagua":
            b.at(0, 0, .64 * spin + t * .29, 1, 1, () => {
                b.p("M-31 -73 H31 L73 -31 V31 L31 73 H-31 L-73 31 V-31Z", d + "dc", g, 2);
                b.many(8, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    // 先天八卦。乾、巽、坎、艮、坤、震、离、兑。
                    const code = [7, 6, 2, 4, 0, 1, 5, 3][i];
                    for (let j = 0; j < 3; j++) {
                        const y = -44 - j * 9;
                        if (code & (1 << j)) b.line([-15, y, 15, y], g, 4.25);
                        else {
                            b.line([-15, y, -4, y], l, 4.25);
                            b.line([4, y, 15, y], l, 4.25);
                        }
                    }
                }));
                b.at(0, 0, -2.7 * t, 1, 1, () => {
                    b.oval(0, 0, 32, 32, d, g, 2);
                    b.p("M0 -31 A31 31 0 0 1 0 31 A15.5 15.5 0 0 1 0 0 A15.5 15.5 0 0 0 0 -31Z", metal);
                    b.oval(0, -15.5, 5, 5, l);
                    b.oval(0, 15.5, 5, 5, d);
                });
            });
            break;
        case "sunblade":
            b.glow(0, -12, 76, 80, g, .83);
            mirror(b, () => {
                b.at(7, -9, .47 * spin - .1 * pulse, open, 1, () => {
                    b.p("M0 31 L11 3 Q16 -25 43 -25 L80 -49 Q81 -27 54 -18 L74 -15 Q54 3 39 0 L53 5 27 16 31 24Z", enamel, g, 2);
                    b.p("M2 26 Q20 -12 35 -13 L79 -45 54 -18 26 -9 46 -6 22 3Z", g);
                    b.p("M-3 19 L77 66 28 21 51 27Z", metal);
                    shine(72, -41, 12);
                });
            });
            b.oval(0, -42, 38, 10, null, g, 2, -.12 - .23 * t);
            b.at(0, -3 + 5 * pulse, 0, 1, 1, sword);
            break;
        case "armory":
            b.at(0, 0, -.94 * enter - t * .7, 1, 1, () => {
                b.many(6, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    b.at(0, -27 - .32 * i - 12 * pulse, -.15 * spin, .49, .61, sword);
                }));
            });
            b.oval(0, 0, 24, 24, d, l, 1.8);
            b.at(0, 0, t * .7, 1, 1, () => {
                gem(0, 0, 23);
                gem(0, 0, 22, PI / 2);
            });
            shine(0, 0, 15);
            break;
        case "blueflame":
            // 四翼分开时露出水晶内焰，外缘随蓄力收束。
            mirror(b, () => {
                b.at(0, 8, spin * .78 - pulse * .16, open, 1, () => {
                    b.p("M8 10 L20 -24 51 -49 80 -77 Q71 -33 53 -15 L63 -17 Q43 5 17 12Z", enamel, g, 1.6);
                    b.p("M18 -2 L28 -23 66 -59 40 -21 52 -26 25 0Z M55 -22 Q70 -43 79 -73 L63 -30Z", l);
                    b.p("M14 6 L40 -9 84 -32 69 -7 40 9 50 10 26 23 9 22Z", enamel, l, 1.6);
                    b.p("M24 12 L80 -29 49 -3 62 -6Z", g);
                    b.p("M18 21 L42 16 30 32 8 42Z", metal, g, 1.3);
                });
                b.at(0, -9, -.2 * pulse, 1, 1, () => {
                    b.p("M1 59 L25 16 Q25 -3 15 -23 L9 -54 12 -19 Q16 -9 15 8Z", d, l, 1.3);
                    b.p("M5 43 L27 5 25 19Z", g);
                    gem(32, -41 - 16 * pulse, 5);
                });
            });
            b.at(0, 4, 0, 1 + pulse * .14, 1 + pulse * .13, () => {
                b.p("M0 32 Q-32 9 -15 -18 L-13 -6 Q-1 -30 -6 -64 Q19 -34 12 -14 L18 -25 Q27 9 0 32Z", enamel, g, 2);
                b.p("M0 22 Q-11 9 2 -33 Q1 -12 9 -4 Q11 9 0 22Z", white);
                b.glow(0, 3, 21, 31, l, .66);
                shine(0, 5, 10 + 8 * pulse);
            });
            gem(0, 52, 10);
            break;
        case "panther":
            b.at(0, 0, 0, 1 - .13 * spin, 1 + pulse * .1, () => {
                mirror(b, () => {
                    b.p("M-2 -42 L29 -37 57 -62 54 -12 60 4 46 31 14 54 -1 56", d, l, 2);
                    b.p("M29 -33 L49 -49 47 -13 42 -28Z M8 -36 L34 -23 17 -18 6 -7Z M51 4 L27 20 17 42 48 25Z", enamel, m, 1.4);
                    b.p("M5 2 Q17 -19 46 -11 L21 5Z", metal, l, 1);
                    b.p("M16 -7 L20 3 23 -12Z M10 26 L15 42 22 23Z", white);
                    b.p("M25 24 Q56 9 83 16 M28 30 L72 34", null, g, 1.5);
                    b.glow(22, -5, 24, 14, l, .83);
                    shine(21, -4, 5 + 4 * pop);
                });
                b.p("M-12 14 L0 11 12 14 0 24Z", metal, g, 1);
                gem(0, -33, 12);
            });
            break;
        case "claws":
            for (let i = -1; i <= 1; i++) {
                const h = ease(part(t, .045 * (i + 1), .22 + .04 * i));
                b.at(i * 27, i * 7 - 77 * (1 - h), .55, 1, .19 + h * .81, () => {
                    b.glow(0, 0, 21, 77, m, .97);
                    b.p("M-19 -80 Q21 -26 -4 84 L-10 37 -15 45 -8 -11 -16 -23 -9 -24Z", d, l, 2);
                    b.p("M-17 -78 Q13 -39 -5 71 L-4 27 -9 19 -5 -34Z", metal);
                    b.p("M-1 -25 L3 -2 -4 56Z", white);
                    shine(-6, -61 + 105 * pop, 10);
                });
            }
            break;
        case "hourglass":
            b.at(0, 0, PI * ease(part(t, 0, .37)) - .09, 1, 1, () => {
                b.p("M-34 -55 C-34 -12 -5 -17 -5 0 S-34 18 -34 55 H34 C34 18 5 17 5 0 S34 -12 34 -55Z", d + "d9", l, 2.4);
                mirror(b, () => {
                    b.p("M36 -59 H46 L41 59 H34 L39 4 38 -28Z", metal, g, 1.1);
                    b.p("M-46 -51 L-52 -62 -42 -70 H42 L52 -62 46 -51Z M-46 51 L-52 62 -42 70 H42 L52 62 46 51Z", enamel, g, 2);
                });
                const r = 3 + 22 * enter;
                b.line([-r, -r - 13, r, -r - 13, 0, -8], g, 1.4, metal);
                b.line([-29, 47, 0, 16 + 23 * enter, 29, 47], g, 2.2, metal);
                for (let i = 0; i < 6; i++) b.oval(i % 2 ? 2 : -2, -8 + 41 * ((3 * t + i / 6) % 1), 1.6, 1.6, g);
                shine(0, 0, 9 + 9 * pulse);
            });
            break;
        case "theater":
            b.p("M-83 -36 Q0 -87 83 -36 L64 46 Q0 78 -64 46Z", d + "dc", g, 1.6);
            b.glow(0, 33, 75, 67, g, .96);
            b.oval(0, 42, 71, 20, enamel, g, 1.8);
            b.oval(0, 39, 47, 11, d, l, 1.6);
            mirror(b, () => {
                b.p("M47 -31 H62 V36 H47Z M41 -28 H66 V-37 H41Z M41 42 H66 V32 H41Z", metal, g, 1.4);
                b.at(80, 0, 0, 1 + .96 * spin, 1, () => {
                    b.p("M-43 -52 Q-41 -18 -16 -5 L-27 49 0 43 Q-9 17 -10 0 Q3 -27 1 -39Z", "#99132e", g, 1.8);
                    b.p("M-21 -43 L-13 -9 -34 -41 M-17 3 L-13 44 -22 44Z", "#f6653c");
                    gem(-13, -1, 8);
                });
                b.p("M0 -76 Q33 -69 78 -42 L43 -41 0 -59Z", enamel, g, 1.5);
            });
            b.p("M-27 -9 L-33 -34 -14 -19 0 -46 14 -19 33 -34 27 -9Z", metal, g, 1.2);
            b.p("M-26 -4 H26 L15 4 H-15Z", l);
            gem(0, -21, 11);
            shine(0, -42, 15);
            break;
        case "cannon":
            b.at(0, 5, -.42 - .14 * spin, 1, 1, () => {
                b.at(-12 * pulse, 0, 0, 1, 1, () => {
                    b.p("M-72 -24 L-54 -39 -8 -39 14 -21 60 -21 69 -11 69 9 59 19 -17 19 -42 48 -62 43 -52 19 -74 12Z", enamel, l, 1.6);
                    b.p("M-46 -33 H-10 L15 -9 -34 -9Z M-3 8 H55 L49 16 H-16Z M-46 18 L-27 18 -42 38 -53 37Z", d, g, 1.3);
                    for (let i = 0; i < 4; i++) b.line([-35 + i * 7, -26, -29 + i * 7, -15], l, 3);
                    b.p("M18 -27 H60 V-17 H18Z M57 -31 L71 -26 V21 L57 28Z", metal, g, 1);
                    b.p("M-15 0 H62", null, white, 3.8);
                    jewel(-53, -5, 14);
                });
                b.glow(72, -3, 21 + 39 * pulse, 27, l, .98);
                shine(72, -3, 17 + 15 * pulse);
            });
            break;
        case "lance":
            b.at(0, 0, .46 + .4 * pop, 1, 1, () => {
                b.p("M-3 -20 L-2 94 2 94 3 -20Z", metal, l);
                b.p("M0 -105 L-18 -38 -9 -44 -15 -22 0 -9 15 -22 9 -44 18 -38Z", enamel, l, 2);
                b.p("M0 -100 L0 -19 -8 -34Z M3 -19 L14 -36 8 -22Z", white);
                b.p("M0 -11 Q-37 -17 -53 -49 Q-45 -17 -23 -9 Q-53 -5 -54 18 Q-44 -1 0 -11Z", m, g, 1.5);
                gem(0, -12, 9);
                shine(0, -98 + 70 * pop);
            });
            break;
        case "moon":
            b.at(0, 0, spin - pop * .57, 1, 1, () => {
                b.p("M19 -57 A60 60 0 1 0 57 20 A50 50 0 0 1 19 -57Z", metal, white, 1.7);
                b.p("M-25 -48 Q-88 31 14 59 M-44 -40 Q-81 -2 -52 37", null, g, 1.5);
                b.oval(13, -11, 34, 34, d + "be", l, 1.1);
                b.star(13, -11, 29, g, 1.48, .28 + t * .5);
                gem(-43, 28, 12, -.47);
            });
            break;
        case "lotus":
        case "flower": {
            const lotus = motif === "lotus";
            b.at(0, lotus ? 26 : 0, lotus ? 0 : t * .61, 1, 1, () => {
                const petal = () => {
                    b.p("M0 3 Q-32 -20 0 -64 Q32 -20 0 3Z", enamel, l, 1.5);
                    b.p("M0 -60 Q-21 -26 0 1 Q-12 -25 0 -60Z", l);
                    b.p("M0 0 Q6 -21 0 -42", null, g, 1.3);
                };
                if (lotus) {
                    for (let i = 3; i > 0; i--) mirror(b, () => b.at(0, 0, i * (.48 * open + .09 * pop), .91, 1.16 - i * .08, petal));
                    b.at(0, 0, 0, 1, 1.24, petal);
                    b.oval(0, 4, 37, 5, d, g, 1.3);
                } else {
                    b.many(7, (i, a) => b.at(0, 0, a, open, 1, petal));
                    b.many(7, (i, a) => b.at(0, 0, a + .45, .61, .62, petal));
                }
                jewel(0, 0, 12);
            });
            break;
        }
        case "scale":
            for (let row = 0; row < 3; row++) {
                for (let i = 0; i < 3 - row; i++) {
                    const xx = (i - 1 + row / 2) * 39 * open;
                    b.at(xx, -28 + row * 29 + spin * row * 20, xx / 220, 1, 1, () => {
                        b.p("M-21 -10 Q-17 -28 0 -26 Q20 -26 21 -10 Q22 8 0 29 Q-22 8 -21 -10Z", enamel, l, 1.9);
                        b.p("M-17 -13 Q0 18 17 -13 Q18 5 0 23 Q-18 5 -17 -13Z", metal);
                        gem(0, -8, 8);
                    });
                }
            }
            shine(0, 30, 14);
            break;
        case "chalice":
            b.p("M-34 -41 Q-35 -4 -8 13 L-4 42 -30 50 -34 56 34 56 30 50 4 42 8 13 Q35 -4 34 -41Z", enamel, g, 2);
            mirror(b, () => {
                b.p("M32 -32 C71 -58 61 1 15 2 Q57 -7 45 -30 L29 -21Z", metal, g, 1);
                b.p("M-28 -33 Q-23 -5 -3 6 L-17 -22Z", g);
            });
            b.oval(0, -41, 35, 7, d, g, 2.5);
            b.oval(0, -40, 31, 4, l);
            gem(0, -15, 14);
            shine(0, -40 - 26 * pop, 16);
            break;
        case "yin":
            b.at(0, 0, 2 * enter + 2.2 * t, 1, 1, () => {
                b.oval(0, 0, 53, 53, d, g, 2);
                b.p("M0 -52 A52 52 0 0 1 0 52 A26 26 0 0 0 0 0 A26 26 0 0 1 0 -52Z", metal);
                b.oval(0, -26, 8, 8, d, g, 1);
                b.oval(0, 26, 8, 8, l, g, 1);
                b.many(8, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    b.line([-14, -58, 14, -58], g, 2.3);
                    b.line([-12, -63, -4, -63], l, 2);
                    b.line([4, -63, 12, -63], l, 2);
                }));
            });
            break;

        case "clock":
        case "aim": {
            const clock = motif === "clock";
            b.oval(0, 0, 54, 54, d + "9e", g, 2);
            b.oval(0, 0, 46, 46, null, l, 1);
            b.at(0, 0, clock ? 0 : spin + .7 * t, 1, 1, () => {
                b.many(clock ? 12 : 8, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    if (clock) {
                        b.line([0, -51, 0, i % 3 ? -43 : -37], i % 3 ? l : g, i % 3 ? 1.4 : 3.2);
                        if (!(i % 3)) gem(0, -57, 6);
                    } else {
                        b.p("M-6 -64 L0 -32 6 -64 0 -58Z", i % 2 ? l : g);
                    }
                }));
            });
            if (clock) {
                for (const a of [-1 + t * .8, 1.3 + enter * 3 + pop * 3]) {
                    b.at(0, 0, a, 1, a < 0 ? .69 : 1, () => b.p("M0 -42 L3 -6 0 11 -3 -6Z", white, g));
                }
            } else {
                b.many(4, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    b.line([0, -89, 0, -13], l, 1.6);
                    b.p("M-18 -80 L-60 -80 -80 -60 -80 -18", null, g, 2);
                }));
                b.oval(0, 0, 14 + 16 * spin, 14 + 16 * spin, null, l, 2);
            }
            jewel(0, 0, clock ? 10 : 6);
            break;
        }
        case "butterfly": {
            const spread = open * (1 - .22 * sin(PI * 3 * t) ** 2);
            mirror(b, () => b.at(0, 0, -.2 * spin, spread, 1, () => {
                b.p("M5 8 Q23 -59 77 -51 Q84 -10 41 9 C68 45 18 67 5 8Z", enamel, g, 1.8);
                b.p("M6 8 L65 -40 Q57 4 6 8 L45 -39 M8 10 Q37 9 39 37 Q23 34 8 10", null, l, 1.6);
                b.oval(42, -18, 8, 11, d, l, 1, .7);
                gem(42, -18, 8, .7);
                b.p("M0 0 Q4 -24 21 -28", null, g, 1.5);
                shine(64, -40, 6);
            }));
            gem(0, 1, 21);
            shine(0, -4, 11);
            break;
        }
        case "heart":
            b.at(0, 0, 0, 1 + .14 * pulse, 1 + .14 * pulse, () => {
                b.p("M0 54 C-14 37 -59 10 -53 -23 Q-40 -69 0 -35 Q40 -69 53 -23 C59 10 14 37 0 54Z", enamel, l, 2.3);
                mirror(b, () => b.p("M1 47 L37 -2 43 -27 12 -19 1 47 0 -29 32 -39 43 -27", null, g, 1.3));
                b.line([-71, 0, -24, 0, -14, -12, -4, 17, 6, -24, 14, 0, 71, 0], white, 1.7);
                shine(24, -31, 11);
            });
            break;
        case "scroll":
            mirror(b, () => b.at(0, 0, 0, open, 1, () => {
                b.p("M0 -36 Q30 -44 52 -35 L52 39 Q27 31 0 38Z", enamel, g, 1.8);
                b.p("M49 -45 L62 -45 62 44 49 44Z M46 -51 L65 -51 65 -45 46 -45Z M46 46 L65 46 65 51 46 51Z", metal, g);
                for (let i = 0; i < 4; i++) b.line([23, i * 10 - 19, i % 2 ? 39 : 34, i * 10 - 20], l, 1.6);
            }));
            jewel(0, 0, 17);
            break;

        case "crown":
            b.p("M-49 27 L-64 -32 -33 -8 -27 -47 -9 -13 0 -63 9 -13 27 -47 33 -8 64 -32 49 27Z", enamel, g, 2);
            b.p("M-49 19 Q0 5 49 19 L45 34 Q0 25 -45 34Z", metal, g, 1.5);
            for (const i of [-2, -1, 0, 1, 2]) {
                gem(i * 20, 21 + i * i, i ? 6 : 13);
                shine(i * 31, -59 + abs(i) * 14, i ? 7 : 13);
            }
            b.oval(0, 40, 46 * open, 6, null, l, 1.5);
            break;
        case "mask":
            mirror(b, () => b.at(20 * spin, 0, .37 * spin, 1, 1, () => {
                b.p("M0 -43 L15 -52 45 -42 56 -65 51 -4 35 30 0 57Z", enamel, l, 1.8);
                b.p("M4 -14 Q26 -11 48 -28 L34 6 14 8Z", d, g, 1.6);
                b.p("M12 -8 L40 -18 26 -1Z M3 24 L24 16 5 31Z", l);
                b.line([11, 16, 32, 12, 24, 28, 5, 43], g, 1);
                shine(24, -6, 9);
            }));
            gem(0, -31, 14);
            break;
        case "ammo":
            for (const i of [-1, 1, 0]) b.at(i * 26, abs(i) * 11 + 15 * spin, i * .32 * open, 1, 1, () => {
                b.p("M0 -55 Q12 -41 12 -19 L12 32 9 35 13 41 13 46 -13 46 -13 41 -9 35 -12 32 -12 -19 Q-12 -41 0 -55Z", enamel, g, 1.8);
                b.p("M0 -54 Q10 -42 11 -21 L-11 -21 Q-10 -42 0 -54Z M-11 -15 L11 -15 11 -10 -11 -10Z M-11 29 L11 29 11 34 -11 34Z", metal);
                b.line([-6, -5, -6, 23], white, 1.8);
            });
            shine(1, -54, 13);
            break;
        case "thorn":
            b.at(0, 0, t * .65, 1, 1, () => {
                b.many(7, (i, a) => b.at(0, 0, a, open, 1, () => {
                    b.p("M-19 -13 Q-36 -45 4 -78 Q-2 -57 8 -45 L-1 -51 Q-19 -32 13 -18 L12 -34 29 -4 Q1 -6 -19 -13Z", enamel, l, 1.6);
                    b.p("M-24 -28 L-46 -31 -27 -39 -39 -49 -17 -44Z", metal);
                }));
            });
            jewel(0, 0, 15);
            break;
        case "shield":
        case "armor":
            if (motif === "armor") {
                mirror(b, () => {
                    b.p("M0 -40 L29 -45 42 -23 30 10 39 36 0 61Z", enamel, l, 2);
                    b.p("M28 -42 L53 -54 78 -17 45 -2 45 -22Z M6 16 L30 4 30 17 5 29Z M6 34 L35 21 35 30 6 48Z", metal, g, 1.1);
                    b.p("M0 -24 L31 -42 13 -10 2 1Z", g);
                });
                gem(0, -20, 15);
            } else {
                b.p("M0 -65 Q29 -44 58 -44 L53 9 Q49 37 0 69 Q-49 37 -53 9 L-58 -44 Q-29 -44 0 -65Z", enamel, l, 2);
                b.p("M0 -55 L48 -36 42 12 0 56 -42 12 -48 -36Z", null, g, 1.5);
                b.p("M0 -53 L0 54 -41 10 -47 -35Z", l + "5e");
                b.p("M0 -44 L9 -12 36 -5 10 1 0 42 -10 1 -36 -5 -9 -12Z", metal, white, 1);
                jewel(0, -5, 10);
            }
            shine(17, -45 + 80 * pop);
            break;
        case "flag":
            b.at(-29, 1, -.19, 1, 1, () => {
                b.line([0, -66, 0, 78], g, 4);
                gem(0, -65, 12);
                b.at(0, 0, 0, open, 1 + sin(t * 12) * .06, () => {
                    b.p("M3 -51 C37 -80 50 -22 95 -48 L79 -16 94 8 Q61 25 38 5 Q22 -6 3 5Z", enamel, g, 2);
                    b.p("M7 -45 Q27 -57 48 -37 Q74 -19 85 -35 M9 -5 C43 -28 58 21 85 2", null, l, 1.5);
                    gem(34, -24, 17);
                });
            });
            break;
        case "eye":
            b.at(0, 0, -.15, 1, open, () => {
                b.p("M-77 0 Q0 -81 77 0 Q0 80 -77 0Z", d, l, 3.2);
                b.p("M-72 -13 Q0 -87 72 -13 Q0 -69 -72 -13Z M-68 13 Q0 82 68 13 Q0 66 -68 13Z", metal);
                b.at(7 - pop * 14, 0, 0, 1, 1, () => {
                    b.oval(0, 0, 30, 30, enamel, g, 2);
                    b.oval(0, 0, 19, 19, m, l, 1.4);
                    b.p("M0 -24 Q16 0 0 24 Q-16 0 0 -24Z", d);
                    shine(-10, -10, 10);
                });
            });
            break;
        case "music":
            b.at(0, 0, -.26, 1, 1, () => {
                for (let i = -2; i <= 2; i++) b.at(0, i * 9, 0, open, 1, () =>
                    b.p("M-83 14 C-22 -46 17 43 83 -12", null, i ? l : g, 1.3));
            });
            for (const i of [-1, 1]) b.at(i * 23, -i * 8 + 7 * sin(9 * t + i), .13, 1, 1, () => {
                b.oval(-9, 28, 16, 10, metal, g, 1.7, -.53);
                b.line([4, 22, 4, -43], g, 4.5);
                b.p("M4 -43 Q40 -28 19 -4 Q24 -24 4 -27Z", enamel, l, 1.3);
                shine(-14, 26, 6);
            });
            break;
        case "feather":
            b.at(0, 0, .76 - .33 * pop, 1.32, 1.12, feather);
            shine(-14, 17);
            break;
        case "gem":
            b.at(0, 0, .24 - t * .49, .82 + .18 * cos(t * 6), 1, () => {
                b.p("M0 -75 L45 -25 36 32 0 69 -36 32 -45 -25Z", enamel, l, 2);
                b.p("M0 -75 L-15 -17 -45 -25 0 -75 11 -22 45 -25 3 41 0 69 -15 -17 11 -22 3 41", null, g, 1.3);
                b.p("M-45 -25 L-15 -17 0 69 -35 32Z M0 -75 L11 -22 45 -25Z", l + "88");
                shine(12, -22, 16);
            });
            break;

        case "grid":
            b.at(0, 0, spin * .55, 1, 1, () => {
                for (let i = 0; i < 9; i++) {
                    const x = (i % 3 - 1) * 35, y = (Math.floor(i / 3) - 1) * 35;
                    b.at(x, y, 0, open, open, () => {
                        b.p("M-15 -15 H15 V15 H-15Z", i === 4 ? m : d, g, 1.5);
                        gem(0, 0, 7 + 4 * sin(i + t * 8));
                    });
                }
                b.line([-35, -35, 35, -35, -35, 35, 35, 35, -35, -35], l, 1.3);
                shine(0, 0, 15);
            });
            break;
        case "maze":
            b.at(0, 0, PI * .25 + spin * .7, open, open, () => {
                b.p("M-52 -11 V-51 H51 V51 H-52 V9 H-34 V32 H32 V-33 H-33 V-9 H-17 V-18 H13 V16 H-15 V5 H0", null, d, 11);
                b.p("M-52 -11 V-51 H51 V51 H-52 V9 H-34 V32 H32 V-33 H-33 V-9 H-17 V-18 H13 V16 H-15 V5 H0", null, metal, 5);
                gem(-52, -10, 10);
                shine(0, 4);
            });
            break;
        case "snake":
            b.at(0, 0, sin(7 * t) * .12, 1, 1, () => {
                b.p("M-49 60 C56 76 92 18 -7 -4 C-44 -15 -20 -45 -3 -33 L6 -24 38 -37 31 -54 C-53 -85 -79 -8 -21 10 C45 28 48 46 -49 60Z", enamel, l, 2);
                b.p("M-41 59 C65 53 62 20 -11 3 Q-57 -9 -28 -45 M37 -38 L49 -31 59 -36 M49 -31 L56 -23", null, g, 1.5);
                b.p("M9 -44 L25 -42 17 -37Z", white);
                shine(18, -41, 7);
            });
            break;
        case "flask":
            b.p("M-19 -58 L19 -58 19 -49 13 -48 13 -16 47 32 Q55 53 29 54 L-29 54 Q-55 53 -47 32 L-13 -16 -13 -48 -19 -49Z", d, l, 2.5);
            b.p("M-21 6 Q-6 -4 23 8 L42 36 Q45 48 28 48 L-27 48 Q-46 48 -41 33Z", enamel, g, 1.6);
            b.line([-13, -40, 13, -40], g, 3);
            for (let i = 0; i < 5; i++) {
                const v = (t + .33 * i) % 1;
                b.oval(sin(10 * v) * 8, 40 - v * 118, i % 3 + 2, i % 3 + 2, l);
            }
            shine(-19, 21);
            break;
        case "scales":
            b.p("M0 -62 L8 39 31 50 31 54 -31 54 -31 50 -8 39Z", metal, g, 1.5);
            b.at(0, -25, (.3 - .32 * pop) * sin(11 * t), 1, 1, () => {
                b.p("M-65 0 Q-49 -15 0 -3 Q49 -15 65 0 Q46 -4 0 7 Q-46 -4 -65 0Z", metal, g, 1);
                mirror(b, () => {
                    b.line([25, 48, 48, 0, 71, 48], l, 1.5);
                    b.p("M20 47 L76 47 Q48 84 20 47Z", enamel, g, 2);
                    gem(48, 0, 6);
                });
            });
            jewel(0, -25, 10);
            break;
        case "chain":
            for (const side of [-1, 1]) b.at(0, 0, .65 * side, open, 1, () => {
                for (let i = -3; i <= 3; i++) {
                    const x = 24 * i;
                    b.oval(x, 0, 16, i % 2 ? 5 : 9, null, d, 7);
                    b.oval(x, 0, 16, i % 2 ? 5 : 9, null, metal, 4);
                    b.oval(x, 0, 16, i % 2 ? 5 : 9, null, l, 1, 0, PI, tau);
                }
            });
            jewel(0, 0, 16);
            break;
        case "scissors":
            mirror(b, () => b.at(0, 11, .95 - .68 * enter + pop * .41, 1, 1, () => {
                b.p("M-9 38 L-4 -59 3 -94 8 3 0 36Z", metal, l, 1.8);
                b.p("M-7 18 L4 -82 7 5Z", d);
                b.oval(-5, 43, 13, 17, d, g, 5);
            }));
            jewel(0, 11, 8);
            break;
        case "fist":
            b.at(0, 2, -.31, 1 + .15 * pulse, 1 + .15 * pulse, () => {
                b.p("M-43 -12 L-36 -39 24 -45 44 -24 42 13 23 37 23 56 -27 56 -27 37 -46 3Z", enamel, g, 2);
                for (let i = 0; i < 4; i++) {
                    const x = i * 20 - 29;
                    b.at(x, abs(i - 1) * 5 - 34, 0, 1, 1, () => {
                        b.p("M-10 10 V-11 L-4 -18 H6 L10 -13 V12 L6 18 H-6Z", enamel, l, 1.6);
                        b.line([-6, -7, 6, -7], g, 2);
                    });
                }
                b.p("M-36 18 L-51 -9 -38 -25 8 -22 13 -8 5 0 -12 2 -2 14", enamel, l, 2);
                b.p("M-28 36 H24 V50 H-28Z", metal, g);
                shine(12, -42, 14);
            });
            break;
    }
}

// 物件和运动原语。来向取自本机牌位，所有碎屑都按同一条时间轴采样。
const lift = (t, a = 0, z = .32) => ease(part(t, a, z));
const beat = (t, a, z) => sin(PI * part(t, a, z));
const both = [-1, 1];
function token(b, motif, p, t, x, y, s, a = 0, sy = s) {
    const v = part(t, .24, 1);
    b.at(x, y, a, s, sy, () => emblem(b, motif, p, t, lift(t), ease(v), sin(PI * v)));
}
function polish(b, [d, m, l, g], r = 60) {
    return b.grad(-r * .66, -r, r * .58, r, white, l, m, d, m, g);
}
function flash(b, t, p, x = 0, y = 0, a = 0, power = .66) {
    if (t <= 0 || t >= 1) return;
    b.flare(t, x, y, p[2], power, a);
}
function pulseRing(b, t, color, r, x = 0, y = 0, ratio = 1, angle = 0) {
    if (t <= 0 || t >= 1) return;
    const radius = (1 - (1 - t) ** 2) * r;
    b.alpha((1 - t) ** 1.3, () => {
        b.oval(x, y, radius, radius * ratio, null, color, 1 + (1 - t) * 4, angle);
        if (!b.light) b.oval(x, y, radius + 6, (radius + 6) * ratio, null, white, .9, angle);
    });
}
// 刀光沿刃口从根部推进，刀背拖影在命中后变薄。位置与角度在调用处决定。
function slash(b, t, [d, m, l, g], a, y = 0, k = 1, bend = 1) {
    if (t <= 0 || t >= 1) return;
    const h = lift(t, 0, .37), f = 1 - lift(t, .4, 1);
    b.at(0, y, a, k, bend, () => {
        b.alpha(1 - t ** 3, () => b.at(-113 + 113 * h, 0, 0, h, .3 + f * .7, () => {
            b.p("M-119 36 Q-12 -35 121 -17 Q-31 -6 -119 36Z", m + "a0");
            b.p("M-124 36 Q-9 -21 126 -19 Q-13 -9 -124 36Z", b.grad(-117, 18, 117, -22, m + "00", l, white, g, m + "00"));
            b.p("M-101 26 Q-5 -12 109 -19 Q-14 -9 -101 26Z", white);
            if (!b.light) b.p("M-120 24 Q-29 -28 80 -27 M-22 5 Q42 -7 105 -9", null, l, 1.3);
        }));
        if (h < 1) b.star(228 * h - 113, 34 - 90 * h + 37 * h * h, 16, g, 1.7, .23);
        if (!b.lean) b.sparks(part(t, .16, 1), 12, -6, g, 9, 111, -.18, 1.6, 30);
    });
}
// 收尖的线性光束，沿自身坐标系发射。
function ray(b, x, y, a, length, width, [d, m, l, g]) {
    if (length < 1 || width < .1) return;
    b.at(x, y, a, length / 100, width / 10, () => {
        b.p("M0 -1 L83 -10 100 0 83 10 0 1Z", b.grad(0, 0, 98, 0, m + "00", m, l));
        b.p("M0 0 L84 -3 100 0 84 3Z", white);
        if (!b.lean) b.glow(89, 0, 22, 22, l, .76);
    });
}
// 预先固定分叉，外晕、亮芯完全贴合，低配仍保留放电主线。
const forks = [
    "M0 0 L19 -5 31 4 44 -9 39 1 66 -4 63 6 82 -3 100 0 M44 -9 L54 -21 62 -19 72 -32 M63 6 L76 16 85 12",
    "M0 0 L18 3 24 -6 38 -1 52 -10 49 2 77 -5 73 5 100 0 M24 -6 L31 -18 45 -21 M49 2 L61 19 70 15 82 23",
    "M0 0 L15 -8 24 0 41 -4 45 6 62 0 67 9 83 -4 100 0 M45 6 L46 16 58 20 63 33 M83 -4 L87 -11 99 -14",
];
function arcBolt(b, t, p, x, y, a, length, amp = 1, i = 0) {
    const k = (Math.floor(t * 12) + i) % forks.length;
    b.at(x, y, a, length / 100, amp, () => {
        if (!b.light) b.p(forks[k], null, p[1] + "72", 9);
        b.p(forks[k], null, p[2], 3.8);
        b.p(forks[k], null, white, 1.25);
    });
}
function debris(b, t, [d, m, l, g], x = 0, y = 0, count = 13, radius = 109, gravity = 42) {
    if (t <= 0 || t >= 1) return;
    const h = ease(t), f = 1 - t;
    for (let i = 0; i < count; i += b.lean ? 3 : b.light ? 2 : 1) {
        const a = i * 2.4, r = (1 - (i * .267 % .63)) * radius * h;
        const s = (.66 + i % 3 * .28) * f;
        b.at(x + cos(a) * r, y + sin(a) * r + gravity * t * t, a + t * (i % 4 + 5), s, s, () => {
            b.p("M-5 -3 L2 -11 7 1 0 8Z", i % 2 ? m : d, i % 3 ? l : g, 1.4);
            if (!b.light) b.p("M2 -11 L7 1 0 8 2 0Z", l);
        });
    }
}
function cardBack(b, p, x, y, a, s, flip = 1) {
    const [d, m, l, g] = p;
    b.at(x, y, a, s * flip, s, () => {
        b.p("M-23 -34 L-19 -38 H19 L23 -34 V34 L19 38 H-19 L-23 34Z", d, l, 2.1);
        b.p("M-18 -23 L-8 -32 H8 L18 -23 V23 L8 32 H-8 L-18 23Z", m + "96", g, 1.3);
        b.p("M0 -23 L12 0 0 23 -12 0Z M-13 0 H13", null, l, 1.3);
        kite(b, 0, 0, 9, m, g);
    });
}

// 霍光 · 上下两叠沿切口反向错开，刀芒挑出顶牌。
function cardSever(b, t, p, a) {
    const h = lift(t), v = lift(t, .27, .68);
    for (const i of both) {
        for (let k = 2; k >= 0; k--) {
            cardBack(b, p, i * (31 * v - 5 + k * 3), i * ((29 + k * 6) * h + 20 * v),
                -.29 + i * (.36 * v - .04 * k), .82 * h);
        }
    }
    slash(b, part(t, .12, .94), p, -.31);
    flash(b, part(t, .22, .51), p, -4, -4, -.4);
    b.sparks(part(t, .23, 1), -4, -4, p[3], 16, 131, a, 4, 27);
}

// 武心蝉 · 珑鳞的六片甲与沧吟的单片玉鳞分别表现护甲和共鸣。
function tideChime(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .41), y = 38 - h * 60 + 8 * sin(8 * t);
    for (let j = 0; j < 3; j++) pulseRing(b, part(t, j * .1, .75 + j * .12), l, 122, 0, 41, .25);
    b.glow(0, y, 74, 90, m, .83);
    b.at(0, y, -.18 * cos(7 * t), .62 + h * .38, .58 + h * .42, () => {
        b.p("M0 -49 Q41 -46 46 -17 Q52 24 0 68 Q-52 24 -46 -17 Q-41 -46 0 -49Z", polish(b, p), l, 2);
        for (let i = 0; i < 4; i++) b.at(0, i * 7 - 16, 0, 1 - i * .087, 1, () => {
            b.p("M-39 -7 Q-24 26 0 35 Q24 26 39 -7 Q29 20 0 44 Q-29 20 -39 -7Z", i === 3 ? g : l);
        });
        b.p("M-34 -16 Q-19 -48 8 -43 Q-20 -32 -34 -16Z", white);
        b.oval(0, -14, 12, 16, d, g, 2);
        b.star(0, -15, 15 + 6 * sin(11 * t), white, 1.4);
    });
    mirror(b, () => {
        for (let i = 0; i < 3; i++) {
            const r = 54 + i * 13 + 12 * sin(t * 6 - i * .55);
            b.oval(0, y, r, r * .83, null, i === 1 ? white : l, 2 - i * .4, 0, -.61, .61);
        }
    });
}
function dragonJaw(b, p, open) {
    const [d, m, l, g] = p, metal = polish(b, p);
    b.p("M-8 10 L-41 32 -35 14 -68 21 -45 -2 -69 -21 -34 -18 -49 -41 -20 -25 7 -28 19 -13 47 -10 55 -18 61 -4 54 6 21 4 7 12Z", metal, l, 1.75);
    b.p("M-13 -22 L-47 -56 -23 -42 -34 -67 -9 -42 -4 -51 5 -29Z M-13 -8 Q-35 -6 -49 7 L-20 1 -37 13Z", g, l, 1.2);
    b.p("M-17 -17 L14 -12 5 -4 -11 -7Z M49 -7 L55 -10 53 -5Z", d);
    b.p("M-7 -13 L10 -11 3 -8Z M29 4 L34 16 40 4 44 11 48 4Z", white);
    b.at(6, 8, open, 1, 1, () => {
        b.p("M-16 0 Q5 12 48 2 L54 10 38 16 8 18 -7 31Z", metal, l, 1.6);
        b.p("M38 6 L42 -3 45 5Z", white);
        b.p("M-4 18 Q29 54 56 26 Q38 47 29 61 Q33 46 -9 34Z", g);
    });
    b.p("M31 -5 Q78 -2 75 -41 Q87 -15 69 8 Q54 23 85 29", null, g, 1.8);
    b.star(3, -11, 7, g);
}
function dragonCall(b, t, p) {
    const u = lift(t, .07, .44), roar = beat(t, .14, .76);
    b.glow(-24, -8, 109, 91, p[1], .95);
    b.at(-29, 14 - u * 26, -.46 * u + .12, .5 + .48 * u, .5 + .48 * u, () => dragonJaw(b, p, .62 * roar));
    for (let i = 0; i < 4; i++) {
        const v = part(t, .13 + i * .085, .75 + i * .08);
        const r = 15 + 92 * ease(v);
        b.alpha(1 - v, () => b.oval(21, -20, .84 * r, r, null, i % 2 ? p[3] : p[2], 4 - 2 * v, -.24, -1.1, 1.1));
    }
    b.sparks(part(t, .21, 1), 16, -9, p[2], 20, 110, -.34, 1.48, 28);
    flash(b, part(t, .21, .6), p, 22, -14, -.34, .53);
    b.at(0, 46, -.08, .8 + u * .32, .75 * u, () => {
        b.p("M-110 18 Q-67 24 -46 -23 L-53 -2 Q-16 -34 0 0 C16 28 68 15 97 -12 Q68 33 7 29 T-110 18Z", polish(b, p), p[2], 1.5);
        b.p("M-83 12 Q-46 -34 -1 5 T86 5 Q28 46 -9 10 T-83 12Z", white);
    });
}

// 乔特鲁德 · 金龙、玄龙绕同一枚核心行进。上颚与下颚独立开合。
function twinDrakes(b, t, p) {
    const h = lift(t, 0, .55), v = part(t, .28, 1);
    b.glow(0, 0, 114, 114, "#fead36", .66);
    for (const i of [0, 1]) {
        const colors = i ? palettes.frost : palettes.sun;
        b.at(0, 0, PI * i + 1.97 * h + .62 * t - 2.35, .83 + .17 * h, .83 + .17 * h, () => {
            b.p("M-3 -86 C-111 -103 -118 46 -38 76 C-93 22 -64 -42 -11 -42 L31 -43 15 -68Z", polish(b, colors), colors[2], 1.7);
            b.p("M-16 -80 Q-91 -83 -89 9 Q-76 -61 -16 -68Z M-74 25 Q-68 55 -44 71 L-65 35Z", colors[3]);
            if (!b.light) for (let j = 0; j < 6; j++) b.at(0, 0, -.62 - j * .21, 1, 1, () =>
                b.p("M-5 -89 L6 -78 -6 -57 1 -75Z", colors[2]));
            b.at(19, -60, .48, .88, .84, () => dragonJaw(b, colors, .22 + .2 * sin(10 * t + i)));
        });
    }
    b.oval(0, 0, 21, 21, b.rad(-6, -8, 28, white, p[2], p[1], p[0]), p[3], 1.8);
    b.star(-7, -8, 13, white);
    flash(b, part(v, 0, .46), p, 0, 0, .2);
}
function hungryFangs(b, t, p) {
    const [d, m, l, g] = p, bite = lift(t, .21, .38), v = part(t, .29, 1);
    b.glow(0, 0, 93, 84, m, .9);
    for (const i of both) b.at(0, i * (-43 + 44 * bite), 0, 1, i, () => {
        b.p("M-80 -31 Q0 -80 80 -31 L64 -8 45 -20 26 -11 0 -19 -26 -11 -45 -20 -64 -8Z", polish(b, p), l, 2);
        for (let j = -2; j <= 2; j++) b.at(j * 25 + i * 5, -20, .16 * j, 1, abs(j) === 2 ? 1.5 : .65, () =>
            b.p("M-9 -6 Q-6 17 0 35 Q6 20 9 -6Z", b.grad(0, -5, 0, 35, g, white, l), g, 1));
    });
    for (let i = 0; i < 9; i++) {
        const a = tau * i / 9 + 1.1 * t, r = 114 * (1 - lift(t, i * .023, .29 + i * .037));
        if (r > 4) kite(b, cos(a) * r, sin(a) * r, 8, m, l, a + 1.57);
    }
    b.sparks(v, 0, 0, g, 18, 124);
    flash(b, part(t, .3, .63), p, 0, 0, 0, .93);
}

// 妙时天女 · 扇骨逐支展开，扇外花瓣受风翻面。
function petals(b, t, p, count = 12, upward = false) {
    for (let i = 0; i < count; i += b.light ? 2 : 1) {
        const v = (t * .81 + .379 * i) % 1, x = 88 * sin(i * 2.34) + 22 * sin(v * 6 + i);
        const s = .38 + .66 * sin(PI * v);
        b.alpha(sin(PI * v), () => b.at(x, (upward ? -1 : 1) * (233 * v - 117), 5 * v + i, s * cos(7 * v + i), s, () => {
            b.p("M0 9 Q-10 0 -5 -10 L0 -6 4 -10 Q10 -2 0 9Z", i % 2 ? p[2] : p[3], white, .8);
            b.p("M0 8 L-2 -4 1 0Z", p[1]);
        }));
    }
}
function seasonFan(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .48);
    b.glow(0, -9, 114, 96, m, .87);
    b.at(0, 45, .62 * (1 - h) - .13 * sin(6 * t), 1, 1, () => {
        for (let i = -5; i <= 5; i++) b.at(0, 0, i * .242 * h, 1, 1, () => {
            b.p("M-3 0 L-14 -107 Q0 -113 14 -107 L3 0Z", i % 2 ? b.grad(0, -30, 0, -108, d, m, g) : b.grad(0, -30, 0, -108, d, m, l), g, 1);
            b.p("M0 11 V-106 M-12 -91 Q0 -96 12 -91", null, i % 2 ? g : l, 1.45);
            if (i % 2) kite(b, 0, -78, 7, m, white);
        });
        b.oval(0, 0, 9, 9, d, g, 2);
        b.p("M0 4 Q10 31 -12 46 M0 4 Q-2 29 -2 36", null, g, 2.3);
    });
    token(b, "flower", p, t, 20, -4, .47 * h, t);
    petals(b, t, p);
}
function sundialBreak(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = part(t, .26, 1), r = 78 + ease(v) * 11;
    b.glow(0, 0, 125, 117, m, .87);
    b.at(0, 0, -.34 + .52 * v, h, .8, () => {
        b.oval(0, 0, r, r, d + "ae", g, 2.5);
        b.oval(0, 0, r - 14, r - 14, null, l, 1);
        b.many(12, (j, a) => b.at(0, 0, a + .62 * h, 1, 1, () => {
            const y = -67 - 39 * v * (j % 3) / 2;
            b.at(0, y, v * (j % 3 - 1), 1, 1, () => b.p("M0 -19 L6 2 0 13 -6 2Z", j % 3 ? m : g, l, 1.4));
        }));
        for (let i = 0; i < 2; i++) b.at(0, 0, (i ? -3 : 7) * h + 5 * v, 1, i ? .69 : 1, () =>
            b.p("M0 -78 L6 -12 0 19 -6 -12Z", i ? l : white, g, 1.5));
        b.oval(0, 0, 18, 18, d, g, 2);
    });
    debris(b, v, p, 0, 0, 15);
    flash(b, part(t, .25, .58), p);
}

// 五条悟 · 距离压缩、两极碰撞、向视界坠落。三招的落点与时间曲线互相独立。
function infiniteGap(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .49), v = part(t, .26, 1);
    b.at(-18, 0, -.31, 1, 1, () => {
        b.glow(29, 0, 66, 132, m, .84);
        for (let i = 0; i < 7; i++) {
            const x = 42 - (i * i * 2.1 + 6) * h;
            const r = 111 - i * 9 + 5 * sin(t * 6 + i);
            b.oval(x, 0, .22 * r, r, i < 3 ? m + "22" : null, i % 2 ? g : l, i < 3 ? 2 : 1.15);
            b.oval(x, 0, .22 * r, r, null, white, 2.3, 0, 4 * t + i, 4 * t + i + .76);
        }
        for (let j = -2; j <= 2; j++) {
            const x = -103 + (128 - abs(j) * 15) * lift(t, .04 * abs(j), .5) - v ** 3 * 51;
            const y = j * 22 + sin(t * 5 + j) * 5;
            const trail = min(x + 125, 59 * (1 - h * .79));
            ray(b, x - trail, y, 0, trail, 4, p);
            b.at(x, y, j * .83 + v, 1, 1, () => b.p("M-6 -6 L5 -4 9 3 1 10 -8 3Z M-6 -6 L1 2 9 3", d, l, 1.35));
        }
        b.glow(33, 0, 19, 111, l, .66);
        b.star(33, -9, 20, white, 1.6);
    });
}
function core(b, t, x, y, r, [d, m, l, g], reverse = false) {
    if (r < .15) return;
    b.glow(x, y, r * 2.6, r * 2.6, m, .93);
    b.oval(x, y, r, r, b.rad(x - r * .17, y - r * .2, r * 1.2, white, l, m, d, l), l, 1.7);
    for (let j = 0; j < (b.light ? 2 : 3); j++) {
        const a = (reverse ? -7 : 6) * t + 2.09 * j;
        b.at(x, y, a, r / 30, r / 30, () => {
            b.p("M-12 -35 C29 -43 56 4 17 47 Q39 2 17 -17 Q16 -29 -12 -35Z", l + "9a");
            b.p("M-10 -34 Q29 -36 33 3", null, g, 1.35);
        });
    }
    b.glow(x, y, r, r, l, .8);
}
function dualCore(b, t, p, a) {
    const h = lift(t, 0, .2), u = part(t, .19, .45), hit = lift(t, .35, .59);
    b.at(0, 0, a + .45 - t * .84, 1, 1, () => {
        for (const sign of both) {
            const x = sign * (83 - 68 * u * u - 11 * h);
            const color = sign > 0 ? palettes.blood : palettes.abyss;
            // 苍、赫合拢时仍留两条逆向旋转的色带，中心最后显出紫光。
            const sweep = sign * (1.2 + 3.6 * hit + t);
            const r = 88 - 32 * u + 37 * hit;
            b.alpha(h * (1 - t ** 3), () => {
                b.arc(0, 0, r, r * .78, sweep, sweep + 2.6, 5.5, color[2], sign * .43);
                if (!b.light) b.arc(0, 0, r + 7, r * .78 + 8, sweep, sweep + 2.1, 1.4, color[3], sign * .43);
            });
            b.alpha(1 - hit, () => {
                core(b, t, x, 0, 31 * h - 9 * u, color, sign < 0);
                for (let j = 0; j < 3; j++) arcBolt(b, t, color, x, 0, sign + 2.09 * j, 43 + j * 5, .56, j);
            });
        }
        if (u) b.glow(0, 0, 112, 14 + 28 * u, "#c056ff", u);
        core(b, t, 0, 0, hit * (64 - 21 * t), p);
    });
    pulseRing(b, part(t, .36, .98), "#e4bcff", 140);
    b.sparks(part(t, .38, 1), 0, 0, "#ffd4ff", 19, 140, a, 5);
    flash(b, part(t, .34, .55), palettes.iris, 0, 0, a, 1);
}
function endlessHorizon(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .42), v = part(t, .37, 1);
    b.glow(0, 0, 150, 150, "#030311", .99, false);
    b.at(0, 0, -.28 + t * .19, .28 + h * .72, .28 + h * .72, () => {
        b.oval(0, 0, 121, 114, b.rad(0, 0, 112, "#070620", "#141549e0", "#03061a00"));
        const c = b.c;
        c.beginPath();
        for (let j = 0; j < (b.light ? 30 : 75); j++) {
            const a = j * 2.4 + .2 * v, u = (j * .383 + t * 1.54) % 1, r = 130 - u * 86;
            const x = cos(a), y = sin(a), end = r - 21 * sin(PI * u);
            c.moveTo(x * r, y * r); c.lineTo(x * end, y * end);
        }
        c.strokeStyle = l; c.lineWidth = 1.1; c.stroke();
        b.glow(0, 0, 105, 105, "#685aff", .93);
        b.oval(0, 0, 54, 54, "#030415", l, 3.2);
        b.oval(0, 0, 49, 49, null, g, 1);
        b.p("M-138 4 C-58 3 -63 -58 0 -57 C67 -56 53 -4 138 -6 C51 1 54 -46 0 -50 C-48 -52 -55 12 -138 4Z", b.grad(-118, 0, 128, 0, m, l, white, g, m));
        b.p("M-139 -3 Q0 -22 139 2 Q-7 22 -139 -3Z", b.grad(-126, 0, 126, 0, m + "00", l, white, g, m + "00"));
        b.glow(0, -2, 142, 22, l, .98);
        b.oval(0, -1, 119, 12, null, white, 1.3);
        b.star(78 - 140 * v, -2, 11, white, 1.7);
    });
}

// U · 双花色为公开规则。只画四种可能的符记，不根据手牌或选择推断本次结果。
const suits = [
    "M0 16 C-5 9 -24 -3 -13 -13 Q-7 -19 0 -10 Q7 -19 13 -13 C24 -3 5 9 0 16Z",
    "M0 -18 C-9 -8 -24 2 -12 11 Q-5 14 -2 7 L-6 17 H6 L2 7 Q6 14 12 11 C24 2 9 -8 0 -18Z",
    "M0 -18 L13 0 0 18 -13 0Z",
    "M-4 -3 A8 8 0 1 1 4 -3 A8 8 0 1 1 2 8 L6 17 H-6 L-2 8 A8 8 0 1 1 -4 -3Z",
];
function suitEdict(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .4), u = lift(t, .2, .62);
    b.glow(0, 0, 131, 95, l, .64);
    for (const i of both) {
        b.at(43 * i * h, -6, .13 * i * h, .9, h, () => {
            b.p("M0 -88 L45 -58 V28 L0 77 -45 28 V-58Z", polish(b, p), l, 1.5);
            b.p("M0 -72 L36 -49 V25 L0 62 -36 25 V-49Z", d, g, 1.65);
            b.p("M-31 -14 H31 M-15 -55 L0 -63 15 -55 M-11 39 L0 48 11 39", null, l, 1.7);
            for (let j = 0; j < 2; j++) b.at(0, -34 + j * 44, 0, 1.2 * u, 1.2, () =>
                b.p(suits[(i > 0 ? 2 : 0) + j], j ? "#dddffc" : "#ff4c5c", g, 1));
        });
    }
    b.star(0, -18, 18, g, 1.8);
    b.sparks(part(t, .27, 1), 0, -12, l, 12, 117);
}
function skyPiercer(b, t, p) {
    const [d, m, l, g] = p, u = lift(t, .05, .39), k = part(t, .28, 1);
    b.glow(-11, 7, 122, 98, "#2384e2", .82);
    b.p("M-115 53 Q-61 -23 51 7 Q98 29 119 69 Q72 7 -22 29Z", b.grad(0, -22, 0, 63, white, "#44dfff", "#163275", "#10215800"));
    b.p("M-118 59 Q-13 -55 107 49", null, white, 2);
    b.at(-4, 7, 2.18, 1, 1, () => {
        ray(b, -155, 0, 0, 64 + 89 * u, 26 - k * 18, p);
        core(b, t, -90 * (1 - u), 0, 18 + 13 * u - 14 * k, p);
        for (let j = 0; j < 4; j++) ray(b, -119, j % 2 ? -28 - j * 6 : 30 + j * 6, 0, u * (76 - 10 * j), 2.6, p);
    });
    pulseRing(b, k, l, 111, 0, 0, .28, .28);
    debris(b, k, p, 0, 0, 18, 118, 20);
    flash(b, part(t, .24, .51), p, -3, 2, .28, .95);
}
function ultimateU(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .15, .54);
    b.glow(0, 0, 122, 121, m, .93);
    mirror(b, () => b.at(29, 3, .37 * (1 - h), h, 1, () => {
        for (let j = 0; j < 3; j++) b.at(0, j * 15, .15 * j, 1 - j * .14, .98, () => {
            b.p("M0 4 L14 -37 33 -43 87 -78 55 -31 27 -16 43 -16 6 12Z", polish(b, p), g, 1.2);
            b.p("M8 -2 L24 -26 83 -73 47 -33Z", l);
        });
    }));
    b.at(0, 0, 0, v, v, () => {
        b.p("M-46 -51 H-11 L-20 -43 V14 C-20 46 20 46 20 14 V-43 L11 -51 H46 L37 -43 V16 C37 73 -37 73 -37 16 V-43Z", polish(b, palettes.sun), "#fff4a2", 2);
        b.star(0, -19, 23, white, 1.74);
        kite(b, 0, 59, 12, d, g);
    });
    b.sparks(part(t, .28, 1), 0, 10, g, 15, 134, -1.54, 5, -15);
}
function globe(b, t, p, x, y, r) {
    const [d, m, l, g] = p;
    b.oval(x, y, r, r, b.rad(x - r * .45, y - r * .38, r * 1.44, m, d, m), l, 1.9);
    b.at(x, y, .33, 1, 1, () => {
        for (let j = 0; j < 4; j++) {
            const v = (j / 4 + t * .38) % 1;
            b.oval(0, 0, abs(cos(PI * v)) * r, r, null, l + "ad", 1);
        }
        for (let j = -1; j <= 1; j++) b.oval(0, j * .49 * r, r * (1 - abs(j) * .14), r * .13, null, g + "aa", 1.3);
    });
}
function paleWorld(b, t, p) {
    const [d, m, l, g] = p, u = lift(t, 0, .43), v = lift(t, .11, .57);
    b.glow(0, 0, 130, 134, l, .82);
    globe(b, t, palettes.ocean, 0, 9, 69 * u);
    b.at(0, 8, 0, .8 + .2 * u, v, () => {
        mirror(b, () => {
            b.p("M-1 70 Q24 55 9 29 L21 30 7 10 40 17 64 10 42 10 30 -5 67 -12 88 -48 64 -24 36 -25 58 -45 57 -69 46 -51 19 -40 30 -80 5 -59 0 -84Z", polish(b, p), l, 1.9);
            b.p("M0 61 Q0 1 51 -45 M9 -6 L61 -17 78 -38 M14 -16 L22 -59 M17 5 L41 12", null, g, 1.65);
            b.star(59, -52, 10, g);
        });
        b.star(0, -66, 22, white, 1.86);
    });
    b.oval(0, 9, 109, 27, null, l, 1.6, -.25);
    b.sparks(part(t, .24, 1), 0, 18, l, 18, 101, -1.57, 4, -31);
}

// 祖国人 · 两束独立热流有视差，焦点扫过后留下一条熔线。
function heatVision(b, t, p) {
    const h = lift(t, 0, .31), y = -36 + 74 * lift(t, .16, .79), x = -84 + h * 161;
    b.at(0, 0, -.21, 1, 1, () => {
        const split = lift(t, .22, .88);
        for (const i of both) {
            b.at(77 + i * 15 * split, 0, i * .17 * split, i * h, h, () => {
                b.p("M0 -54 L28 -42 28 44 0 58Z", polish(b, palettes.steel), p[2], 1.7);
                b.line([0, -36, 0, y], "#fe5912", 4.5);
                b.line([0, -36, 0, y], "#fff494", 1.4);
            });
        }
        for (const i of both) {
            const y0 = i * 16 - 9, dy = y - y0;
            b.glow(-91, y0, 42, 18, "#ff1632", .94);
            b.oval(-91, y0, 15, 3, white);
            const a = Math.atan2(dy, x + 91);
            ray(b, -91, y0, a, Math.hypot(x + 91, dy), 9, p);
            b.line([-91, y0, x, y], "#ff3645", 6);
            b.line([-91, y0, x, y], white, 2);
        }
        b.glow(x, y, 61, 50, "#ff390e", .93);
        b.star(x, y, 27, "#ffde86", 1.34, t);
        b.sparks(part(t, .16, 1), x, y, p[3], 13, 63, 2.3, 2.4, 23);
    });
}
function fickleApplause(b, t, p) {
    const v = lift(t, .25, .57), h = lift(t);
    for (let i = 0; i < 7; i++) {
        const a = i * 2.4, r = 86 + 12 * cos(3 * i), x = r * cos(a), y = r * sin(a);
        b.at(x, y, -.34 * sin(a), h, h, () => {
            b.p("M-13 -9 H-6 L-3 -14 H6 L9 -9 H14 V10 H-13Z", p[0], p[2], 1.7);
            b.oval(0, 0, 6, 6, p[1], white, 1.5);
            b.star(0, 0, 27 * beat(t, i * .09, i * .09 + .22), white, 1.1);
        });
    }
    for (const i of both) b.at(i * (v * 14 - 1), 16 * v, i * v * .2, i * h, h, () => {
        b.p("M0 -32 C32 -77 75 -39 49 5 L0 55 9 11 -3 3 13 -15Z", polish(b, palettes.ruby), "#ffb0af", 2);
        b.p("M14 -36 Q52 -58 46 -18 Q36 -47 14 -36Z", white);
    });
    flash(b, part(t, .24, .44), p, 0, -2, 1.26);
}
function eagleAscend(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .44);
    b.glow(0, 0, 114, 132, l, .75);
    b.at(0, 46 - 44 * h - 14 * t, 0, .54 + .46 * h, .54 + .46 * h, () => {
        mirror(b, () => b.at(0, 0, (1 - h) * .73, 1, 1, () => {
            b.p("M0 34 L26 -29 61 -15 107 -52 78 0 52 9 60 14 17 36Z", polish(b, p), g, 1.8);
            for (let i = 0; i < 4; i++) b.at(i * 13, -i * 6, .18 * i, 1 - i * .14, 1, () =>
                b.p("M18 12 L39 -10 56 2 27 21Z", l));
        }));
        b.p("M-28 -10 L-13 -35 Q18 -44 35 -19 L14 -17 2 3 18 18 0 38 -23 10 -11 -15Z", white, l, 2);
        b.p("M8 -31 L40 -22 33 -8 29 -17 5 -18Z M-2 -30 L10 -25 -3 -22Z", m);
        for (let i = 0; i < 10; i++) {
            const a = -2.87 + i * .29;
            b.star(107 * cos(a), 86 * sin(a), 5 + 5 * sin(i * .55 + t * 3) ** 2, i % 2 ? l : g);
        }
    });
}

// 希儿 · 两只蝶一前一后交叉，反面转为绯红。永恒仍是单蝶护阵。
function twinSouls(b, t, p) {
    const h = lift(t, 0, .39), a = -2.2 + 1.1 * h + 3.2 * t;
    b.glow(0, 0, 96, 111, p[1], .84);
    b.at(0, 0, -.57, 1, 1, () => {
        for (const i of [0, 1]) {
            const side = i ? palettes.blood : palettes.ice;
            const z = a + i * PI, x = 65 * cos(z), y = 35 * sin(z);
            b.arc(0, 0, 65, 35, z - 2.7, z, 3.5, side[2]);
            const k = (.58 + .12 * sin(z)) * (.52 + h * .48);
            token(b, "butterfly", side, t, x, y, k, .44 + cos(z) * .6);
        }
    });
    kite(b, 0, 0, 14 * h, p[1], p[2]);
    b.star(0, 0, 13 + 7 * beat(t, .3, .66), white);
    petals(b, t, p, 7, true);
}

// 朔夜 · 七星、九宫、五行各自按原本的数目布阵。星位与五行节点是固定示意。
const dipper = [-87, 20, -52, -2, -22, 2, 10, -22, 24, -64, 83, -55, 73, -6, 10, -22];
function constellation(b, t, p, xy, size = 10) {
    for (let i = 0; i < xy.length - 2; i += 2) {
        const v = i / xy.length, h = lift(t, v * .31, .24 + v * .31);
        if (!h) continue;
        const x = xy[i], y = xy[i + 1], x1 = x + (xy[i + 2] - x) * h, y1 = y + (xy[i + 3] - y) * h;
        b.line([x, y, x1, y1], p[2], 1.7);
        b.star(x, y, size * h * (1.1 + .25 * cos(12 * t + i)), i % 4 ? p[3] : white, 1.26, .14);
    }
}
function sevenStars(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .36);
    b.glow(0, 0, 124, 124, m, .85);
    b.at(0, 0, .37 * (1 - h) - .1 * t, h, h, () => {
        b.oval(0, 0, 103, 103, d + "ae", g, 1.6);
        b.oval(0, 0, 94, 94, null, l, 1);
        b.oval(0, 0, 81, 81, null, l + "66", 1);
        b.oval(0, 0, 46, 90, null, l + "85", 1, .55);
        b.oval(0, 0, 33, 90, null, g + "75", 1, -1.06);
        b.many(b.light ? 24 : 48, (i, a) => {
            const x = cos(a), y = sin(a), r = 90 - (i % 3 ? 0 : 6);
            b.line([r * x, r * y, 95 * x, 95 * y], i % 3 ? l : g, i % 3 ? 1 : 2.2);
        });
        b.p("M-48 38 Q-2 111 62 26 Q19 81 -48 38Z", g);
    });
    b.at(0, 7, -.05, .92, .92, () => constellation(b, t, p, dipper, 13));
    b.star(-87, 32, 19 * beat(t, .16, .68), l, 1.3);
}
const five = [palettes.flame, palettes.sun, palettes.silver, palettes.ocean, palettes.jade];
const elementsInk = [
    "M0 -16 C12 -5 1 -1 12 -6 Q16 6 0 15 Q-16 7 -10 -7 L-5 1Z",
    "M-16 12 L-6 -10 1 0 6 -15 17 12Z",
    "M0 -16 L15 -3 8 13 -8 13 -15 -3Z",
    "M0 -17 Q-21 9 0 15 Q21 9 0 -17Z",
    "M-11 11 Q-22 -3 15 -15 Q18 17 -11 11 L8 -8Z",
];
function elements(b, t, p) {
    const h = lift(t, 0, .37), phase = -PI / 2 - (1 - h) * 1.24 + .22 * t;
    b.glow(0, 0, 121, 121, p[1], .84);
    b.oval(0, 0, 76 * h, 76 * h, p[0] + "a8", p[3], 2.3);
    for (let i = 0; i < 5; i++) {
        const a = phase + tau * i / 5, z = a + tau * .4;
        const x = cos(a) * 76 * h, y = sin(a) * 76 * h;
        b.line([x, y, cos(z) * 76 * h, sin(z) * 76 * h], five[i][2], 1.6);
        b.oval(0, 0, 103 * h, 103 * h, null, five[i][2], 3, 0, a - .57, a + .57);
    }
    for (let i = 0; i < 5; i++) {
        const a = phase + tau * i / 5, [d, m, l] = five[i];
        b.at(cos(a) * 76 * h, sin(a) * 76 * h, 0, h, h, () => {
            b.oval(0, 0, 24, 24, b.rad(0, 0, 24, m, d), l, 2.1);
            b.p(elementsInk[i], l, white, 1);
            b.glow(0, 0, 36, 36, l, .5);
        });
    }
    b.star(0, 0, 23 * h, white, 1, t * .55);
}

// 空之律者 · 金紫裂口与贯穿的矛身分层。虚界展开时背后仍有十四片结晶。
function voidCrystal(b, p, x, y, a, s) {
    b.at(x, y, a, s, s, () => {
        b.p("M0 -28 L9 -3 3 17 0 26 -9 -3Z", p[0], p[3], 1.6);
        b.p("M0 -27 L0 8 -9 -3Z M0 8 L8 -3 0 25Z", p[2]);
        b.p("M0 -23 V1 L6 -4Z", white);
    });
}
function voidCharge(b, t, p) {
    const h = lift(t, 0, .45), r = 99 - 45 * h;
    b.glow(0, 0, 102, 101, p[1], .89);
    b.many(14, (i, a) => {
        const z = a + h + t * .46, k = i % 2 ? .48 : .84;
        voidCrystal(b, p, cos(z) * r, sin(z) * r, z + 1.1, k * h);
    });
    b.at(0, 0, t * -.6, h, h, () => {
        b.p("M-15 -15 L0 -55 15 -15 47 0 15 15 0 55 -15 15 -47 0Z", polish(b, p), p[3], 2);
        b.p("M0 -30 L11 0 0 30 -11 0Z", p[0], p[2], 1.7);
        b.star(0, 0, 14, p[3], 1.6);
    });
    pulseRing(b, part(t, .25, .99), p[3], 102);
}
function voidSpear(b, p) {
    b.p("M-91 0 L-34 -5 -12 -16 18 -9 72 0 14 10 -14 14 -7 7Z", polish(b, p), p[3], 1.55);
    b.p("M-55 0 L-9 -7 69 0 -22 1 0 12 -35 4Z", p[0], p[2], 1.15);
    b.p("M-12 -2 L64 0 4 2Z", white);
    kite(b, -9, 0, 8, p[1], p[3], PI / 2);
}
function riftMouth(b, p, x, y, k) {
    b.at(x, y, 0, .36 * k, k, () => {
        b.oval(0, 0, 67, 67, p[0], p[3], 3.2);
        b.oval(0, 0, 57, 57, null, p[2], 2.2);
        b.oval(0, 0, 48, 48, b.rad(0, 0, 48, p[0], p[1]), p[3], 1.8);
    });
}
function foldSpace(b, t, p, a) {
    const h = lift(t, 0, .25), u = lift(t, .13, .65);
    b.at(0, 0, a, 1, 1, () => {
        b.glow(1, 0, 144, 73, p[1], .83);
        for (let i = 0; i < 2; i++) {
            const x = (i ? -42 : -71) - 20 * (1 - h), y = i ? 27 : -28;
            riftMouth(b, p, x, y, h * .81);
            const v = i ? lift(t, .21, .67) : u;
            b.at(x + 80 * v, y, 0, .98 * v, .9, () => voidSpear(b, p));
            b.oval(x, y, 16 * h, 45 * h, null, p[2], 3, 0, .5, tau - .5);
            b.star(x + 147 * v, y, 14 * v, white);
        }
    });
    b.sparks(part(t, .3, 1), 0, 0, p[3], 13, 107, a, 2.5);
}
function seismicPulse(b, t, p) {
    const h = lift(t), u = part(t, .17, 1);
    b.glow(0, 0, 106, 124, p[1], .93);
    for (let j = 0; j < 3; j++) {
        const z = .92 * j + t * .4;
        pulseRing(b, part(t, j * .09, .74 + j * .13), j === 1 ? p[3] : p[2], 123, 0, 0, .51, z);
        arcBolt(b, t, p, 0, 0, z * 2 + .39, (94 + sin(t * 17) * 19) * h, 1.1, j);
    }
    for (const i of both) voidCrystal(b, p, i * (16 + u * 34), -9 * i, i * .31, 2.12 * h);
    flash(b, part(t, .19, .5), p);
    debris(b, u, p);
}
function imaginaryGate(b, t, p) {
    const h = lift(t, 0, .42), u = lift(t, .15, .57);
    b.glow(0, 0, 128, 143, p[1], .98);
    b.at(0, 0, -.12 + t * .21, h, h, () => {
        b.oval(0, 0, 83, 83, p[0] + "ef", p[3], 3);
        b.many(14, (j, a) => voidCrystal(b, p, cos(a + t) * 95, sin(a + t) * 95, a + t, .8));
        b.many(6, (j, a) => b.at(0, 0, a + t * .35, 1, 1, () => {
            riftMouth(b, p, 59, 0, .46);
            b.at(57 + 28 * u, 0, -.24 * (1 - u), .71 * u, .81, () => voidSpear(b, p));
        }));
        b.p("M0 -67 L19 -16 42 0 18 16 0 69 -12 9 -31 0 -9 -18Z", polish(b, p), p[3], 2);
        b.p("M0 -45 L6 0 0 44 -6 0Z", white);
    });
    flash(b, part(t, .32, .65), p, 0, 0, 1.57, .9);
    b.sparks(part(t, .23, 1), 0, 0, p[3], 23, 134);
}

// 符华 · 双剑划开墨色远山，水面托起记忆泡影。渡尘先落赤羽再展翼。
function ridges(b, p, t, y = 0) {
    const [d, m, l, g] = p, h = lift(t, 0, .48);
    b.at(0, y, 0, h, h, () => {
        b.p("M-119 40 L-58 -44 -41 -26 -20 -35 9 -78 63 -3 74 -22 117 39Z", b.grad(0, -66, 0, 40, l, m, d + "00"));
        b.p("M-58 -44 L-81 6 -54 -25 -48 -27 -41 -26Z M9 -78 L-23 -28 -1 -47 12 -37 8 -58 34 -39Z", white);
        b.p("M-110 57 L-60 9 -43 18 -25 -11 1 15 32 -30 56 7 69 -4 123 59Z", b.grad(0, -28, 0, 60, d, m, d + "00"));
        b.p("M-110 48 L-62 9 -42 18 M-4 23 L32 -30 17 9 M45 -6 L56 8 71 -4 91 26", null, g, 1.35);
        b.p("M-116 24 Q16 -4 79 21 Q13 8 -116 24Z M-84 42 Q40 18 123 36 Q34 30 -84 42Z", l + "ce");
    });
}
function farShore(b, t, p) {
    const h = lift(t, .11, .48);
    b.glow(0, -31, 103, 107, p[2], .6);
    b.oval(-34, -34, 43 * h, 43 * h, b.grad(0, -78, 0, 11, p[3], p[2]), white, 1.4);
    ridges(b, p, t, 5);
    slash(b, part(t, 0, .61), p, -.43, 18, .93, .73);
    slash(b, part(t, .21, .88), palettes.brass, .35, 19, .9, -1);
    petals(b, t, p, 8);
}
function floatingLife(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    for (let i = 0; i < (b.light ? 4 : 8); i++) {
        const v = (t + i * .39) % 1;
        b.alpha(sin(PI * v), () => b.oval(cos(i * 2.4) * 92, 101 - 223 * v, 8 + i, 8 + i, m + "88", l, 1.3));
    }
    b.at(0, 27 - 47 * h - 6 * t, 0, h, h, () => {
        b.glow(0, 0, 99, 99, m, .87);
        b.oval(0, 0, 64, 64, b.rad(-11, -11, 83, "#09254c", d, m, l), l, 2);
        token(b, "lotus", p, t, 0, 3, .63);
        b.p("M-56 -19 Q-43 -59 9 -57 Q-32 -49 -56 -19Z M16 56 Q40 44 55 14 Q49 50 16 56Z", white);
        b.star(-39, -40, 12, g);
    });
    pulseRing(b, part(t, .17, .93), l, 110, 0, 54, .23);
}
function phoenixDown(b, t, p) {
    const h = lift(t, .18, .47), u = part(t, .19, 1);
    b.glow(0, 7, 122, 130, p[1], .93);
    b.alpha(1 - h, () => token(b, "feather", p, t, 14 * cos(t * 9), -72 + 282 * t, 1.13, -.3 + 3 * t));
    for (const i of both) b.at(0, 23, i * (.66 - h * .61), i * h, h, () => {
        b.p("M0 21 Q20 -33 56 -36 Q77 -40 110 -98 Q113 -45 83 -23 L103 -28 Q75 32 16 23Z", polish(b, p), p[3], 1.5);
        for (let k = 0; k < 4; k++) b.at(9, 19, -.42 + k * .22, 1 - k * .11, 1, () =>
            b.p("M-1 0 C28 -51 72 2 105 -56 Q78 -2 44 -13 L54 -21 Q24 -26 -1 0Z", k % 2 ? p[2] : p[3]));
    });
    b.at(0, -5, 0, h, h, () => {
        b.p("M0 105 Q-20 38 -9 3 Q-4 -17 -20 -38 L-3 -28 -9 -66 13 -41 26 -33 7 -31 Q23 12 7 41Z", polish(b, p), p[3], 1.7);
        b.star(0, 3, 27, white, 2);
    });
    b.sparks(u, 0, 24, p[3], 24, 104, -1.57, 3.4, -55);
    flash(b, part(t, .21, .48), p, 0, 12, -.25, .85);
}

// 星锑与远旅 · 唱片和琴桥有各自的支点。琴弓触弦后才出现第二道电弧。
function recordParty(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), a = t * 5.4;
    b.glow(0, 0, 130, 121, m, .84);
    b.at(-10, 7, a, h, h, () => {
        b.oval(0, 0, 76, 76, "#10112d", g, 2.2);
        for (let i = 0; i < 6; i++) b.oval(0, 0, 33 + i * 7, 33 + i * 7, null, l + "63", 1);
        for (const i of both) b.at(0, 0, 0, i, i, () => {
            b.p("M14 -18 L18 -71 Q38 -67 50 -53 L23 -8Z", b.grad(10, 0, 51, -62, d + "00", l + "44", white + "99"));
            b.p("M22 -10 L53 -51 59 -43Z", l);
        });
        b.oval(0, 0, 26, 26, m, g, 2);
        b.star(0, 0, 21, g, 1.18);
        b.oval(0, 0, 5, 5, d, white, 1);
    });
    b.at(76, -57, -.82 * (1 - h), 1, 1, () => {
        b.line([0, 0, 0, 47, -34, 80], d, 10);
        b.line([0, 0, 0, 47, -34, 80], g, 5.5);
        b.p("M-23 61 L-13 71 -36 93 -46 83Z", polish(b, p), white, 1.6);
        b.oval(0, 0, 13, 13, d, l, 2);
        b.star(-39, 85, 9 + 7 * sin(21 * t) ** 2, white);
    });
    for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 15, y = 93 + 16 * sin(i * .89 + t * 19);
        b.line([x, 77, x, y], i % 2 ? l : g, 6);
    }
    b.sparks(part(t, .21, 1), -10, 7, g, 19, 128, -1.6, 5, -3);
}
function milkyWay(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .43);
    b.glow(0, 0, 128, 117, m, .9);
    b.at(0, 0, -.54 + .18 * t, .6 + .4 * h, .48 + h * .13, () => {
        const grad = b.grad(-113, 0, 119, 0, m + "00", g, white, l, m + "00");
        for (let j = 0; j < 3; j++) b.at(0, 0, 2.094 * j + .9 * t, 1, 1, () => {
            b.p("M0 0 C5 -68 118 -47 125 36 Q76 -54 0 0Z", grad);
            b.p("M0 0 C-1 -72 109 -60 123 11", null, l, 1.4);
        });
        b.oval(0, 0, 122, 80, null, l, 1.2);
        b.glow(0, 0, 90, 80, l, .86);
    });
    for (let i = 0; i < 7; i++) {
        const a = tau * i / 7 + t * 1.14, r = 120 - 31 * h;
        const x = cos(a) * r, y = sin(a) * r * .78 - x * .35;
        b.oval(x, y, 9, 9, d, l, 1);
        b.star(x, y, 9 + 7 * sin(i + t * 5) ** 2, i % 2 ? g : white, 1.45);
    }
    b.star(0, 0, 34, white, 1.44, -.13);
}
function fourStrings(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .3);
    b.at(0, 0, .37 - .08 * h, .82 + .18 * h, h, () => {
        b.glow(0, 2, 70, 124, m, .94);
        b.p("M-32 -98 L-43 40 -27 62 H27 L43 40 32 -98Z", polish(b, p), l, 1.6);
        b.p("M-23 -98 L-26 32 H26 L23 -98Z", d, g, 1.3);
        mirror(b, () => {
            b.p("M0 36 Q28 40 45 29 L39 52 29 49 30 57 43 71 H17 L22 53 Q16 45 0 51Z", g, l, 1.3);
            b.p("M58 -24 C84 -48 40 -45 52 4 Q60 44 47 53 M46 8 H66", null, g, 3);
        });
        for (let j = 0; j < 4; j++) {
            const x = (j - 1.5) * 12, k = 7 * sin(t * 44 + j * 1.6) * beat(t, .14, .95);
            b.line([x, -98, x + k, -14, x * 1.28, 39, x * .68, 85], j === 2 ? g : l, 1.55);
            b.star(x + k, -14, 10 * beat(t, .05 * j, .73), white);
        }
        b.at(-56 + lift(t, .12, .66) * 106, -12, -.1, .84, 1, () => {
            b.p("M-88 -2 Q-2 -12 90 -6 L84 1 H-85Z", d, g, 1.8);
            b.line([-86, 3, 84, 3], white, 1.35);
        });
    });
}
function entropy(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = part(t, .26, 1);
    b.glow(0, 0, 107, 107, m, .95);
    const positions = [];
    for (let i = 0; i < 7; i++) {
        const a = i * tau / 7 + .9 * h + (i % 3 - 1) * v * 1.44, r = 89 - h * 49 + ease(v) * (53 + 24 * sin(3 * i));
        const x = cos(a) * r, y = sin(a) * r;
        positions.push(x, y);
        b.star(x, y, 10 + 6 * h, i % 2 ? l : white, 1.26, a);
        if (!b.lean) b.line([x, y, x * .75, y * .75], g, 1.3);
    }
    b.alpha(1 - 1.82 * v, () => b.line(positions.concat(positions.slice(0, 2)), l, 1.5));
    core(b, t, 0, 0, 23 + 8 * h - 18 * v, p);
    debris(b, v, p, 0, 0, 19, 126, 0);
    flash(b, part(t, .22, .54), p);
}
function stormBow(b, t, p) {
    const u = lift(t, 0, .37), v = part(t, .16, 1);
    b.glow(0, 0, 93, 120, p[1], .94);
    token(b, "fiddle", p, t, 0, 0, .7 + u * .37, -.66 - .27 * u);
    if (v) {
        for (let j = 0; j < 4; j++) arcBolt(b, t, p, 0, 11, j * 1.57 - .47, 113 * lift(v, 0, .26), .9, j);
        flash(b, part(v, 0, .36), p, 4, 9, -.81, .82);
        pulseRing(b, v, p[3], 110, 0, 11, .27, -.49);
    }
}

// 影 · 愿牌悬在结绳下，雷眼张开时三枚勾玉各自归位。
function mitsudomoe(b, t, s, p) {
    b.at(0, 0, lift(t, 0, .52) * 2.8 + .55 * t, s, s, () => {
        b.many(3, (i, a) => b.at(0, 0, a, 1, 1, () => {
            b.p("M-12 -24 C-12 -44 33 -39 36 0 C27 -17 18 -19 9 -15 C-1 -10 -12 -12 -12 -24Z", p[2], white, 1.5);
            b.oval(-1, -25, 3.6, 3.6, p[0]);
        }));
    });
}
function wishSlips(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .4);
    b.glow(0, -8, 116, 121, m, .89);
    b.oval(0, -18, 72 * h, 72 * h, d + "b8", g, 2.4);
    b.oval(0, -18, 64 * h, 64 * h, null, l, 1);
    b.p("M-108 -72 Q0 -12 108 -72 M-112 -69 Q0 -3 112 -69", null, g, 2);
    for (const i of both) b.at(i * 38, -42, -.18 * i + .2 * sin(9 * t + i), h, h, () => {
        b.p("M0 0 L-14 37 H14Z", null, g, 1.55);
        b.p("M0 21 L35 44 V89 L0 98 -35 89 V44Z", polish(b, p), g, 2);
        b.p("M0 31 L28 49 V83 L0 91 -28 83 V49Z", d, l, 1.2);
        b.at(0, 62, 0, .6, .6, () => mitsudomoe(b, t, 1, p));
        b.oval(0, 36, 3, 3, g);
        b.p("M-4 98 L-7 122 0 116 6 123 3 98Z", i === 1 ? "#e14c81" : l);
    });
    petals(b, t, palettes.rose, 7);
}
function omenEye(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .37) * (1 - .85 * lift(t, .82, 1));
    b.glow(0, 0, 141, 96, m, .96);
    b.at(0, 0, -.1, .78 + .22 * h, h, () => {
        b.p("M-118 3 Q-9 -91 76 -25 L113 -54 96 -20 131 -21 101 0 Q-3 89 -91 7 L-128 23Z", d, l, 2.3);
        b.p("M-107 2 Q-12 -74 95 0 Q0 78 -107 2Z", b.grad(0, -46, 0, 36, m, l, white, l, m));
        b.oval(0, 0, 41, 41, b.rad(0, 0, 43, d, d, m, l), d, 2.2);
        mitsudomoe(b, t, .97, p);
        b.star(0, 0, 13, white, 1.3);
        b.p("M-94 -33 Q0 -100 82 -34 L122 -75 Q95 -29 74 -29 Q0 -77 -94 -33Z M-85 32 Q0 97 102 14 Q4 111 -85 32Z", polish(b, p), l, 1.1);
    });
    if (t > .2 && t < .77) for (const i of both) arcBolt(b, t, p, 31 * i, 31 * i, i === 1 ? .6 : 3.74, 83, .62);
    flash(b, part(t, .18, .42), p, 0, 0, -.1);
}
function shrineGate(b, p, k) {
    b.at(0, 0, 0, k, k, () => {
        mirror(b, () => {
            b.p("M43 -43 L39 58 H55 L54 -43Z M34 58 H59 V65 H34Z", p[0], p[2], 1.7);
            b.p("M42 -40 H46 L44 54 H40Z", p[1]);
            b.p("M0 -16 H72 V-9 H0 M0 -49 Q54 -48 87 -63 L80 -49 Q67 -38 0 -38Z", p[0], p[2], 1.7);
            b.p("M0 -10 Q23 10 42 -9 M20 0 L20 13", null, p[3], 1.15);
        });
        b.p("M-7 -39 H7 V-16 H-7Z", p[1], p[3], 1.6);
    });
}
function stillRealm(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .51);
    b.glow(8, -25, 131, 127, "#be1f67", .95);
    b.oval(12, 5 - 42 * h, 64 * h, 64 * h, b.grad(0, -84, 0, 38, "#ffb483", "#d33c6b", "#541150"), g, 1.1);
    b.at(0, -14, 0, 1, 1, () => shrineGate(b, p, h));
    b.alpha(.48, () => b.at(0, 78, 0, 1, -.46, () => shrineGate(b, p, h)));
    for (let i = 0; i < 8; i++) {
        const y = 46 + 8 * i, r = 112 - i * 8, dx = 12 * sin(9 * t + i);
        b.line([-r + dx, y, r + dx, y], i % 2 ? l + "ae" : d, i % 2 ? 1.3 : 4);
    }
    petals(b, t, palettes.rose, 14);
}
function katana(b, p) {
    const [d, m, l, g] = p;
    b.p("M-43 -6 Q74 -5 111 -21 L103 -10 Q74 3 -43 5Z", polish(b, p), l, 1.4);
    b.p("M-43 0 Q86 -3 109 -19 Q88 0 -43 4Z", white);
    b.p("M-44 -5 L-108 -7 -111 3 -45 5Z", d, g, 1.2);
    for (const knot of knots) b.p(knot, l);
    b.oval(-44, 0, 6, 17, d, g, 2.2);
    b.oval(-44, 0, 3, 12, m, l, 1.35);
    b.p("M-39 -6 H-29 V5 H-39Z", g);
}
const knots = Array.from({length: 6}, (_, i) => "M" + (-103 + i * 9) + " -1 l4 -4 4 4 -4 4Z");
function dreamCut(b, t, p) {
    const h = lift(t, .09, .39), u = part(t, .24, 1);
    b.glow(0, -5, 132, 126, p[1], .95);
    b.at(0, 0, .38, 1, 1, () => {
        for (const i of both) b.at(i * 18 * u, i * (4 + 47 * u), 0, i, i, () => {
            b.p("M-102 -6 L-48 -4 -24 2 33 -8 97 -3 Q73 87 -2 89 Q-78 84 -102 -6Z", b.grad(0, -8, 0, 84, p[2], p[1], p[0] + "00"));
            b.p("M-102 -6 L-48 -4 -24 2 33 -8 97 -3", null, white, 1.9);
            arcBolt(b, t, p, 0, 1, 1.36 + .45 * i, 73, .83);
        });
        b.at(-47 + 53 * h, 37 * (1 - h), -1.57 + 1.57 * h, .94, 1, () => katana(b, p));
    });
    slash(b, part(t, .14, .94), p, .37, 3, 1.1, .33);
    flash(b, part(t, .22, .52), p, 8, 0, .37, .82);
    b.sparks(u, 0, 0, p[2], 20, 124, .31, 4);
}

// 迪亚波罗 · 短演出取被剪去的一段时间。原有的长演出仍走自己的入口。
function erasedTime(b, t, p) {
    const [d, m, l, g] = p, v = lift(t, .19, .43), u = part(t, .22, 1);
    b.glow(0, 0, 129, 116, m, .91);
    b.at(0, 0, -.27, 1, 1, () => {
        for (const i of both) b.at(-i * v * 26, i * v * 18, .18 * v, i, i, () => {
            b.p("M-80 0 A80 80 0 0 0 80 0 L25 7 11 -4 -16 3Z", d, l, 2.6);
            b.oval(0, 0, 69, 69, null, g, 1.1, 0, .12, PI - .11);
            for (let j = 1; j <= 5; j++) b.at(0, 0, PI * j / 6, 1, 1, () =>
                b.line([j === 3 ? 48 : 55, 0, 67, 0], g, j === 3 ? 4 : 2));
            const a = .38 + 2.1 * part(t, 0, .26) - 1.4 * v;
            b.at(0, 0, a, 1, 1, () => b.p("M0 -3 L58 0 0 4Z", g));
        });
        for (let i = -2; i <= 2; i++) {
            const x = 35 * sin(21 * t + i), y = i * 9;
            b.line([x - 91, y, x + 85, y], i === 0 ? white : i % 2 ? l : m, i % 2 ? 5 : 2);
        }
    });
    debris(b, u, p, 0, 0, 12, 107, 13);
    flash(b, part(t, .19, .39), p, 0, 0, -.27);
}
function epitaph(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 119, 128, m, .94);
    b.at(0, 0, 0, h, h, () => {
        b.p("M-33 -67 L0 -94 33 -67 69 -14 45 18 0 43 -45 18 -69 -14Z", polish(b, p), g, 1.8);
        for (let i = -2; i <= 2; i++) kite(b, 18 * i, -66 + abs(i) * 14, 15, d, g);
        b.p("M-74 -14 Q-1 -58 74 -14 Q-4 42 -74 -14Z", d, l, 3);
        b.oval(0, -11, 23, 23, l, g, 1.5);
        b.oval(8 * sin(7 * t), -11, 9, 17, d);
        b.star(-6, -17, 8, white);
    });
    for (let j = -1; j <= 1; j++) {
        const v = lift(t, .09 + .06 * j, .49 + .06 * j);
        cardBack(b, p, j * 49 * v, 55 - 8 * abs(j), .19 * j, .73 * v);
        b.star(j * 49 * v, 55 - 8 * abs(j), 13 * beat(t, .18 + j * .13, .72 + j * .13), white);
    }
}
function blindfold(b, t, p) {
    b.glow(0, 0, 106, 84, p[1], .97);
    token(b, "eye", p, t, 0, 0, .98);
    for (const i of both) {
        const h = lift(t, .08 + .08 * i, .44 + .09 * i);
        b.at(103 * (1 - h) * i, 0, i * .31, h, 1, () => {
            b.p("M-114 -20 Q-5 -10 107 -24 L92 -10 119 7 80 10 94 23 Q-35 8 -114 17 L-98 -2Z", b.grad(-106, 0, 109, 0, p[1], p[0], "#110716", p[1]), p[2], 1.7);
            b.p("M-94 -9 Q0 -1 84 -12 M-77 8 L9 5", null, p[1], 2);
        });
    }
    flash(b, part(t, .3, .56), p, 0, 0, -.34);
}

// 文央 · 盾牌沿枪口崩开，余火回卷为赤缨。
function armourBreaker(b, t, p, a) {
    const [d, m, l, g] = p, h = lift(t, .12, .38), u = part(t, .24, 1);
    b.glow(0, 0, 98, 112, m, .93);
    for (const i of both) b.at(i * (1 + 42 * u), 54 * u * u, i * u, i, 1, () => {
        b.p("M1 -72 Q24 -53 57 -52 L54 4 Q44 49 0 73 L-5 35 8 19 -1 1 11 -25 -2 -42Z", polish(b, p), l, 2);
        b.p("M9 -57 L45 -44 39 11 8 51 M7 -39 L28 -26 20 -3", null, g, 1.6);
    });
    b.at(0, 0, a, 1, 1, () => {
        b.at(-70 + 72 * h, 0, 0, .42 + .58 * h, 1, () => {
            b.p("M-126 -4 H-12 V4 H-126Z M-45 -22 L89 0 -45 22 -31 0Z", polish(b, p), l, 1.4);
            b.p("M-32 0 L-44 -21 86 0Z", white);
            b.p("M-41 -6 L-104 -33 -76 -13 -109 -8 -45 0Z", "#cd2d2d", g, 1.1);
        });
    });
    flash(b, part(t, .22, .51), p, 0, 0, a);
    debris(b, u, p);
}
function flameTongue(b, t, p, x, y, a, w, h) {
    b.at(x, y, a + .09 * sin(t * 19 + x), w, h * (1 + .092 * cos(t * 23 + y)), () => {
        b.p("M0 7 C-31 0 -32 -25 -23 -43 L-15 -22 C-16 -56 9 -47 -2 -86 Q26 -67 16 -32 L26 -51 Q41 -3 0 7Z", b.grad(0, -80, 0, 6, p[1], p[2], p[3]), p[2], 1.35);
        b.p("M-4 5 C-22 -4 -9 -29 5 -49 Q1 -22 15 -14 Q11 -3 -4 5Z", white);
    });
}
function oathEmbers(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), y = 25 - 37 * h;
    b.glow(0, 8, 100, 117, m, .94);
    b.at(0, y, 0, h, h, () => {
        b.p("M-4 -38 C-8 -110 91 -94 64 -20 L44 -60 42 -36 Q19 -78 -4 -38Z", b.grad(-2, -77, 66, -18, g, "#ff353e", d), l, 1.3);
        mirror(b, () => {
            b.p("M0 -47 C38 -44 50 -12 46 10 L62 54 23 68 9 43 28 24 35 0 6 14 0 43Z", polish(b, p), g, 2);
            b.p("M0 -28 L33 -8 48 -21 39 -3 9 7 0 34Z M33 19 L46 46 31 51", g);
            b.p("M1 -43 L0 -64 14 -43 3 -16Z M34 15 L54 47 43 21Z", l);
        });
        kite(b, 0, -7, 13, m, g);
    });
    for (const i of both) flameTongue(b, t, p, 55 * i, 49, .32 * i, .49, h * .85);
    b.sparks(part(t, .13, 1), 0, 11, l, 17, 102, -1.57, 3.2, -35);
}

// 露西 · 三段电容与六边形场壁。电光由中心传到相邻面。
function capacitor(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 112, 107, m, .95);
    b.at(0, 0, .16 - .26 * t, h, h, () => {
        for (let i = -1; i <= 1; i++) {
            const v = lift(t, .11 + .08 * i, .38 + .08 * i);
            b.at(44 * i, i * 9, 0, .95, i ? .83 : 1, () => {
                b.p("M-17 -60 L-9 -72 H9 L17 -60 V60 L9 72 H-9 L-17 60Z", d, g, 1.8);
                b.p("M-20 -58 H20 V-45 H-20Z M-20 45 H20 V58 H-20Z", polish(b, p), l, 1.2);
                b.line([0, 40, 0, 40 - 79 * v], l, 17);
                b.glow(0, 40 - 39 * v, 26, 61 * v, l, .82);
                b.at(0, 39, -PI / 2, v * .83, .33, () => arcBolt(b, t, p, 0, 0, 0, 94, .8, i + 1));
            });
        }
    });
    pulseRing(b, part(t, .32, 1), l, 124, 0, 3, .39, -.22);
}
const hexagon = "M0 -26 L22.5 -13 V13 L0 26 -22.5 13 V-13Z";
function forceField(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), u = part(t, .13, 1);
    b.glow(0, 0, 125, 125, m, .93);
    b.oval(0, 0, 106 * h, 106 * h, b.rad(0, 0, 105, d + "12", m + "44", l + "90"), l, 2.4);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const x = 46 * i + abs(j % 2) * 23, y = j * 40, q = Math.hypot(x, y) / 100;
        if (q > .95) continue;
        const z = lift(t, q * .19, .38 + q * .2), f = beat(t, q * .36, q * .36 + .36);
        b.at(x * .91, y * .91, 0, z * (.96 - q * .17), z * (.96 - q * .13), () =>
            b.p(hexagon, f > .52 ? l + "84" : d + "8b", f > .36 ? white : l, 1.6));
    }
    pulseRing(b, u, l, 122);
    b.star(0, 0, 24 * h, g, 1.5, .14);
}

// 贞德 · 旗面受风拖后，魔龙从旗后的裂焰探身。
function bannerCharge(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, .05, .4);
    b.glow(0, 0, 125, 117, m, .93);
    b.at(-40 + 63 * h, 16 - 29 * h, .69, .8 + .18 * h, .8 + .18 * h, () => {
        b.at(0, 0, 0, .74 + .26 * h, 1 + .08 * sin(17 * t), () => {
            b.p("M0 -67 C-32 -84 -59 -23 -107 -37 L-85 0 -111 36 C-74 46 -19 -24 0 13Z", polish(b, p), g, 2);
            b.p("M-7 -53 Q-34 -42 -74 -21 L-30 -34 -50 -9 -29 -20 -36 5 -14 -19Z", d, g, 1.2);
            b.p("M-7 -3 Q-51 -6 -82 21 M-9 -56 Q-48 -48 -83 -35", null, g, 1.3);
        });
        b.line([0, -88, 0, 117], d, 8);
        b.line([0, -88, 0, 117], g, 4);
        b.p("M0 -123 L14 -63 0 -76 -14 -63Z M-24 -68 H24 L0 -56Z", polish(b, p), g, 1.3);
        b.star(0, -104, 12, white, 1.65);
    });
    b.sparks(part(t, .18, 1), -19, 10, l, 16, 116, 2.28, 1.2);
}
function vengefulFire(b, t, p) {
    const h = lift(t);
    b.glow(0, -2, 116, 128, p[1], .89);
    for (let j = -2; j <= 2; j++) flameTongue(b, t, p, j * 21, 17, .22 * j, .83, (1.37 - .28 * abs(j)) * h);
    cardBack(b, p, 0, 5, -.14, 1.16 * h);
    b.many(7, (j, a) => b.at(0, 0, a + 1.56 * h + .18 * t, 1, 1, () => {
        b.p("M-13 -56 Q-61 -40 -85 1 L-76 -47 -64 -39 -53 -77 -51 -51Z", p[0], p[2], 1.7);
        b.p("M-68 -34 Q-46 -67 -17 -56", null, p[3], 1.3);
    }));
    b.sparks(part(t, .14, 1), 0, 18, p[2], 16, 109, -1.57, 3.1, -26);
}
function darkDrake(b, t, p) {
    const [d, m, l, g] = p, u = lift(t, .04, .48);
    b.glow(0, 0, 123, 119, m, .94);
    mirror(b, () => b.at(0, 4, -.37 * (1 - u), u, .88, () => {
        b.p("M0 -16 L48 -88 124 -73 96 -63 117 13 81 -2 69 23 40 11 26 42Z", polish(b, p), l, 1.8);
        b.p("M18 -12 L48 -82 91 -73 71 -63 109 4 80 -10 52 -64 68 13 39 3Z", d, l, 1.2);
        b.p("M5 13 Q11 40 31 28 Q18 54 44 65 L29 67 13 57 25 90 0 71Z", d, g, 1.55);
    }));
    b.at(-6, -6, .38, .6 + .34 * u, .56 + .39 * u, () => dragonJaw(b, p, .54 * beat(t, .11, .84)));
    flameTongue(b, t, palettes.flame, 37, 29, 2.27, .58, .79 * beat(t, .24, .96));
    b.sparks(part(t, .31, 1), 39, 29, p[2], 18, 85, .67, .73);
}
function dragonRoar(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .44), u = part(t, .23, 1);
    b.glow(0, 0, 132, 129, m, .94);
    for (let i = -2; i <= 2; i++) flameTongue(b, t, p, i * 18, 44 - 21 * u, .28 * i, 1.1 - .19 * abs(i), h * (1.69 - abs(i) * .28));
    mirror(b, () => b.at(10 + 32 * ease(u), 23 + 17 * u, u * .81, 1, 1, () => {
        b.p("M0 -31 L46 -72 35 -38 64 -47 42 1 24 -6 0 42 9 -2Z", d, g, 2);
        b.p("M6 10 L11 -22 34 -48 20 -8Z", m);
    }));
    pulseRing(b, u, l, 131, 0, 40, .27);
    debris(b, u, p, 0, 0, 15, 120, 21);
    flash(b, part(t, .25, .54), p, 0, 11, .12);
}

// 阿尔托莉雅 · 轮辐随轮毂旋转，前叉与挡泥板保持固定。
function redline(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .42), v = part(t, .37, 1);
    const x = -51 + 56 * h + 62 * v * v;
    b.glow(x, 0, 105, 97, "#ef1f32", .86);
    for (let j = -2; j <= 2; j++) ray(b, -132, 22 * j + 4, 0, 134 + x, j % 2 ? 4 : 9, palettes.ruby);
    b.at(x, 16, -.18, .76 + .24 * h, .76 + .24 * h, () => {
        b.oval(0, 0, 65, 65, d, l, 2);
        b.oval(0, 0, 54, 54, null, "#fe3545", 5);
        b.oval(0, 0, 40, 40, null, m, 9);
        b.many(6, (i, a) => b.at(0, 0, a + 7 * t + .91 * h, 1, 1, () => {
            b.p("M-7 0 L-10 -36 1 -49 21 -45 7 -41 8 -3Z", m, l, 1.4);
            b.line([6, -59, 21, -56], g, 1.7);
        }));
        b.p("M-76 -107 L-51 -108 12 4 2 13Z M-68 -22 Q-34 -105 51 -53 L65 -32 Q4 -78 -68 -22Z", polish(b, p), l, 1.55);
        b.oval(0, 0, 16, 16, d, l, 1.6);
        b.oval(0, 0, 9, 9, "#d71733", g, 2);
        b.star(1, 2, 14, white, 1);
    });
    b.sparks(part(t, .13, 1), x - 11, 67, g, 16, 117, 3.47, .95, 10);
}
function afterburner(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .3);
    b.at(0, 0, 1.13, h, h, () => {
        for (let j = -1; j <= 1; j++) {
            const v = lift(t, .1 + .06 * j, .36 + .06 * j);
            b.at(j * 43, abs(j) * -16 + 8 * v, 0, 1, 1, () => {
                b.p("M-16 -70 H16 L20 1 14 14 H-14 L-20 1Z", polish(b, palettes.steel), g, 1.5);
                b.p("M-13 -60 H13 V-53 H-13Z M-14 -45 H14 V-38 H-14Z M-15 -30 H15 V-23 H-15Z", d);
                b.oval(0, 8, 19, 9, m, l, 2.1);
                b.glow(0, 10, 46, 51, l, .82);
                flameTongue(b, t + j, p, 0, 12, PI, .49, (1.14 - .29 * abs(j)) * v);
            });
        }
    });
    b.sparks(part(t, .22, 1), 0, 0, g, 18, 131, 2.68, .84);
}

// 黄泉 · 雨丝只提交两次描边，上下雨幕在刀口处反向错开。
function rain(b, t, p, split = 0, reverse = false) {
    const c = b.c;
    for (const i of both) {
        c.beginPath();
        for (let j = 0; j < (b.light ? 14 : 27); j++) {
            const v = (j * .731 + t * (1.9 + .33 * (j % 4))) % 1;
            const y = i * 120 * (reverse ? 1 - v : v), x = (j * 39.74 % 182) - 91 - y * .14 + i * split;
            c.moveTo(x, y); c.lineTo(x + 2.6, y - 17);
        }
        c.strokeStyle = i > 0 ? p[2] + "98" : p[3] + "bd"; c.lineWidth = i > 0 ? 1.08 : 1.4; c.stroke();
    }
}
function redSpiderLily(b, t, p, x, y, a, k) {
    b.at(x, y, a, k, k, () => {
        b.glow(0, 0, 61, 64, p[1], .87);
        b.many(b.light ? 5 : 8, (i, z) => b.at(0, 0, z + t * .45, 1, 1, () => {
            b.p("M0 0 Q-2 -38 34 -30 Q18 -31 13 -4 L8 -9Z", i % 2 ? p[2] : p[1], p[2], 1.17);
            b.p("M0 0 Q-14 -22 6 -47 M4 -7 Q-2 -33 20 -44", null, p[3], 1.15);
            b.oval(6, -47, 2.1, 2.1, p[2]);
        }));
        b.star(0, 0, 14, white);
    });
}
function scarletPetals(b, t, p) {
    const h = lift(t), a = -.68 + .36 * t;
    b.oval(0, 0, 64 * h, 64 * h, p[0] + "86", p[2], 1.3);
    for (let i = 0; i < 4; i++) {
        const z = a + i * PI / 2, v = lift(t, i * .052, .34 + i * .052);
        redSpiderLily(b, t, p, 63 * cos(z) * h, 63 * sin(z) * h, z, v * (i % 2 ? .81 : 1));
    }
    b.star(0, 0, 25 * h, p[2], 1.67, .14);
    petals(b, t, p, 9, true);
}
function parasol(b, p, x, y, a, h) {
    b.at(x, y, a, 1, 1, () => {
        b.line([0, -56, 0, 71], "#130820", 6);
        b.line([1, -56, 1, 71], p[3], 1.5);
        b.at(0, 0, 0, h, 1, () => {
            b.p("M-96 4 Q-11 -9 96 4 Q2 52 -96 4Z", "#4b071f", "#ff6975", 1.6);
            for (let i = -4; i <= 4; i++) b.line([0, -14, 23 * i, 27 - i * i * 1.37], "#f69475", 1.12);
            b.p("M-96 4 Q-51 -41 0 -48 Q58 -42 96 4 Q76 -1 61 6 Q42 -3 25 6 Q0 -1 -25 6 Q-44 -2 -62 5 Q-76 -1 -96 4Z", b.grad(0, -46, 0, 6, "#ff8080", "#bf0e35", "#5d092a"), "#ffb58b", 1.4);
            b.p("M-62 5 Q-45 -23 0 -48 Q-16 -17 -25 6 M25 6 Q16 -17 0 -48 Q45 -23 61 6", null, "#ffba9d", 1.3);
            b.oval(0, -49, 6, 4, p[0], p[3], 1.3);
            b.line([61, 4, 61, 28], p[2], 1.6);
            kite(b, 61, 30, 7, "#de1634", p[3]);
        });
    });
}
function threePaths(b, t, p) {
    const h = lift(t, 0, .49);
    b.glow(0, 0, 101, 130, p[1], .96);
    for (let i = -1; i <= 1; i++) b.at(i * 24, 10, i * -.48, h, h, () => {
        b.p("M-18 0 Q59 32 -34 59 Q-74 74 14 114 Q-37 72 8 60 Q94 22 -18 0Z", b.grad(0, 0, 0, 110, p[1], p[2], p[1] + "00"));
        b.p("M-12 0 Q73 26 -12 60 T9 106", null, p[3], 1.5);
    });
    parasol(b, p, 0, -38, .26 - .39 * t, h);
    petals(b, t, p, 9);
}
function rainSever(b, t, p) {
    const h = lift(t, 0, .25), u = lift(t, .22, .49), v = part(t, .28, 1);
    b.glow(0, -3, 117, 118, p[1], .88);
    b.at(0, 0, -.23, 1, 1, () => rain(b, t, p, 19 * u));
    b.at(3, -15 - 21 * v, -.16, .85, .85, () => parasol(b, p, 0, -19, .16 - .34 * v, h));
    b.at(-32 + u * 43, 27 - 16 * u, -.28 + .83 * (1 - u), .88, 1, () => katana(b, palettes.blood));
    slash(b, part(t, .14, .99), palettes.blood, -.23, 17, 1.1, .47);
    b.sparks(v, 16, 12, "#ff3567", 17, 110, -.35, 2.1, 22);
    flash(b, part(t, .21, .42), p, 12, 11, -.28, .56);
}
function reverseRiver(b, t, p) {
    const h = lift(t), v = part(t, .29, 1);
    b.glow(0, -2, 107, 126, p[1], .92);
    rain(b, t, p, 0, true);
    b.at(0, 0, -.08, 1, 1, () => {
        for (const i of both) b.at(i * 44 * v, 0, 0, 1, i, () => {
            b.p("M-67 -7 A67 67 0 0 1 67 -7Z", b.grad(0, -70, 0, 0, "#ff4362", "#730c36", "#2e0727"));
            b.line([-89, -7, 88, -7], p[2], 1.5);
        });
    });
    if (t > .12) arcBolt(b, t, palettes.iris, 17, -131, 1.72, 245 * h, 1.4);
    pulseRing(b, v, p[2], 119, 0, 0, .31);
    petals(b, t, p, 14, true);
    flash(b, part(t, .25, .56), palettes.iris, 0, 0, -.08, .85);
}

// 机甲 · 先展开骨架和滑轨，再扣侧甲。重战的两门炮在短促的后坐中交替发光。
function gearDock(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, .03, .39);
    b.glow(0, 0, 114, 122, m, .87);
    for (const i of both) {
        b.line([8 * i, -21, 105 * i, -21], l, 2.8);
        b.line([8 * i, -15, 88 * i, -15], g, 1.55);
        b.at(62 * i * (1 - h), 0, i * .23 * (1 - h), i * (.4 + .6 * h), .86, () => {
            b.p("M0 -54 L36 -68 42 -47 75 -66 95 -11 78 39 62 38 55 18 42 33 43 59 18 91 0 71Z", polish(b, p), l, 2);
            b.p("M3 -40 L35 -51 25 -22 5 -6Z M49 -33 L72 -47 84 -9 69 16Z M9 16 L40 1 23 49 11 50Z", d, l, 1.5);
            b.line([57, -27, 69, -31, 76, -11], "#4ceaff", 4);
            b.oval(40, -16, 8, 8, m, l, 2);
        });
    }
    for (let j = -2; j <= 2; j++) {
        const v = lift(t, .26 + j * .055, .41 + j * .055);
        b.line([j * 10, 72, j * 10, 72 + 13 * v], v ? l : m, 5.6);
    }
    flash(b, part(t, .24, .46), p, 0, -7);
}
function heavySalvo(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, -3, 114, 112, m, .89);
    b.at(0, 0, -.32, h, h, () => {
        for (const i of both) {
            const u = part(t, .24 + .06 * i, .81 + .06 * i);
            const kick = beat(u, 0, .41), x = 30 - kick * 19;
            b.at(x, i * 29, 0, 1, 1, () => {
                b.p("M-104 -32 H-42 L-26 -18 H12 V17 H-58 L-76 23 -110 5Z", polish(b, p), l, 2);
                b.p("M-71 -14 H-32 L-16 -3 H-65Z M-2 -23 H17 V21 H-2Z", d, l, 1.3);
                b.line([-77, 4, 16, 4], l, 4);
                for (let j = 0; j < 3; j++) b.line([-96 + 8 * j, -20, -89 + 8 * j, -5], white, 2);
                if (u) {
                    ray(b, 12, 0, 0, 87 * lift(u, 0, .24), (1 - u) * 15, p);
                    b.glow(24, 0, 52, 32, l, .87 * (1 - u));
                    b.star(21, 0, 24 * (1 - u), white, 1.7);
                }
            });
        }
    });
}

// 爱丽丝 · 扫帚、像素复苏、双轨光束分别对应清扫、众神和光啊。
function cleanSweep(b, t, p) {
    const [d, m, l, g] = p, u = lift(t, 0, .69), a = 1.26 - 2.28 * u;
    b.glow(0, 28, 122, 84, m, .85);
    b.at(0, -6, a, 1, 1, () => {
        b.p("M-4 -114 H4 V49 H-4Z", polish(b, palettes.brass), g, 1.5);
        b.p("M-13 27 H13 L21 58 43 90 H-43 L-20 57Z", polish(b, p), l, 2.3);
        for (let j = -4; j <= 4; j++) b.line([j * 4, 58, j * 9, 90 + 4 * cos(j + t * 12)], white, 4.4);
        b.p("M-24 45 H24 V59 H-24Z M0 35 L-26 17 -28 36 0 41 28 36 26 17Z", m, l, 1.4);
        b.star(0, 34, 9, white);
    });
    b.arc(0, -6, 100, 100, 2.88, PI / 2 + a, 5, l);
    for (let i = 0; i < 8; i++) {
        const x = -93 + 24 * i;
        b.star(x, 37 - 57 * t + 18 * sin(i * 3.34), 13 * beat(t, i * .05, .57 + i * .055), i % 2 ? g : white, 1.54);
    }
}
function pixelColumn(b, t, p) {
    b.glow(0, 0, 61, 134, p[1], .89);
    for (let j = 0; j < (b.light ? 11 : 21); j++) {
        const v = (j * .34 + t * 1.24) % 1, x = (j * 47 % 163) - 80;
        const y = 116 - 231 * v;
        b.alpha(sin(v * PI), () => {
            b.c.fillStyle = j % 2 ? p[2] : p[3];
            b.c.fillRect(x, y, 3 + j % 6, 3 + j % 6);
        });
    }
}
function suitRevival(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .56);
    pixelColumn(b, t, p);
    b.at(0, 0, 0, h, h, () => {
        b.p("M-16 -79 H16 V-16 H79 V16 H16 V79 H-16 V16 H-79 V-16 H-16Z", b.grad(0, -80, 0, 80, l, m, d), l, 2);
        b.oval(0, 0, 93, 93, null, l, 1.4);
    });
    b.many(4, (i, a) => {
        const v = lift(t, .04 * i, .36 + .04 * i), z = a + .79;
        b.at(cos(z) * 66 * v, sin(z) * 66 * v, 0, v, v, () => {
            b.oval(0, 0, 23, 23, d, g, 1.7);
            b.p(suits[i], i % 2 ? white : "#ff5885", g, 1.3);
        });
    });
    b.star(0, 0, 19, white);
    pulseRing(b, part(t, .28, .99), g, 119, 0, 60, .23);
}
function railLight(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .34), u = part(t, .23, 1);
    pixelColumn(b, t, p);
    b.at(0, 0, -.61, h, h, () => {
        for (const i of both) b.at(-6 - 12 * beat(u, 0, .34), 7 * i, 0, 1, i, () => {
            b.p("M-95 5 H42 L68 18 53 33 -19 33 -42 52 -83 44Z", polish(b, p), l, 2);
            b.p("M-30 12 H40 L52 21 H-30Z M-77 14 H-50 V35 H-67Z", d, l, 1.5);
            b.p("M-100 0 H55 V5 H-100Z", white);
        });
        b.glow(-29, 0, 65, 37, l);
        ray(b, -113, 0, 0, 157 + 91 * lift(u, 0, .31), 6 + 21 * beat(u, 0, .75), p);
        b.oval(53, 0, 21, 59, null, l, 2);
        b.star(53, 0, 27, white, 1.7);
        if (u < .67) arcBolt(b, t, p, -55, 0, .03, 154, .73);
    });
    flash(b, part(t, .2, .51), p, 36, -24, -.61, .83);
}

// 虚构集 · 幕布掩去一张牌，八张虚构牌则落入摊开的书中。
function hiddenPhrase(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .18, .7);
    b.glow(0, -6, 102, 117, m, .9);
    cardBack(b, p, 0, 0, .12, 1.5 * h, cos(t * 3.2));
    for (const i of both) b.at(i * 92, -11, 0, i * (.4 + .59 * v), h, () => {
        b.p("M0 -74 H-96 Q-89 -14 -32 28 Q-66 37 -70 91 L-4 83Z", polish(b, p), g, 1.6);
        for (let j = 0; j < 3; j++) b.at(j * 19, 0, 0, 1 - .19 * j, 1, () =>
            b.p("M-82 -66 Q-81 -17 -33 24 Q-61 -19 -62 -66Z", d + "94"));
        b.line([-41, 21, -7, 16], g, 5);
        kite(b, -35, 23, 10, d, g);
    });
    b.star(0, -2, 20 * beat(t, .17, .88), g, 1.44);
}
function openBook(b, p, h) {
    const [d, m, l, g] = p;
    mirror(b, () => b.at(0, 0, -.14 * (1 - h), h, 1, () => {
        b.p("M0 -13 Q32 -45 91 -31 V28 Q42 21 0 40Z", d, g, 2);
        b.p("M0 -13 Q22 -46 82 -47 L79 11 Q33 11 0 36Z", polish(b, p), l, 1.7);
        b.p("M0 -13 Q25 -63 68 -64 L72 0 Q34 1 0 36Z", l, g, 1.25);
        b.p("M15 -14 Q34 -32 59 -35 M14 -5 Q35 -24 51 -23 M14 4 Q34 -12 60 -16", null, m, 1.6);
    }));
}
function eightFictions(b, t, p) {
    const h = lift(t), v = lift(t, .32, .91);
    b.glow(0, -11, 119, 112, p[1], .9);
    b.many(8, (i, a) => {
        const z = a - .47 + t * 1.83, r = (98 - 83 * v) * h;
        cardBack(b, p, cos(z) * r, -36 + v * 61 + sin(z) * r * .7, .54 * cos(z), (.58 - v * .31) * h, .86 + sin(z) * .14);
    });
    b.at(0, 59, 0, .9, .8, () => openBook(b, p, h));
    b.glow(0, 37, 67, 97, p[2], .73);
    b.sparks(part(t, .25, 1), 0, 33, p[3], 13, 101, -1.57, 2.61, -18);
}

// 丰川祥子 · 键盘、舞台、假面与提线木偶。高频的雨泣只画一段琴键和雨痕。
function keyboard(b, p, count, t, press = -1, breakApart = 0) {
    const [d, m, l, g] = p, ivory = b.grad(0, -21, 0, 25, l, white, "#bbb9d3");
    for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * 16;
        const y = i === press ? beat(t, .19, .71) * 9 : 0;
        b.at(x + breakApart * x * .49, y + breakApart * (sin(i * 5) * 75 - 5), breakApart * (i % 3 - 1) * 1.59, 1, 1, () => {
            b.p("M-8 -27 H8 V26 L6 30 H-6 L-8 26Z", i === press ? g : ivory, d, 1.4);
            b.line([-6, 24, 6, 24], m, 1);
        });
    }
    for (let j = 0; j < count - 1; j++) {
        if (j % 7 === 2 || j % 7 === 6) continue;
        const x = (j + 1 - count / 2) * 16;
        b.at(x * (1 + .37 * breakApart), 47 * cos(j * 2) * breakApart, j * breakApart, 1, 1, () =>
            b.p("M-5 -27 H5 V5 L3 9 H-5Z", d, m, 1.2));
    }
}
function pianoRain(b, t, p) {
    const h = lift(t), y = -97 + 105 * h;
    b.glow(0, 1, 112, 109, p[1], .8);
    rain(b, t, p);
    b.at(0, 29, -.16, h, .95, () => keyboard(b, p, 10, t, 5));
    b.glow(8, y, 38, 59, p[2], .81);
    b.at(8, y - 25, 0, .41 + .64 * h, .88, () => {
        b.p("M0 -54 C0 -25 -41 0 -23 21 Q0 43 23 21 C41 0 0 -25 0 -54Z", polish(b, p), white, 1.7);
        b.p("M-15 -6 Q-27 10 -12 18Z", white);
        b.star(9, 17, 11, white);
    });
    pulseRing(b, part(t, .19, .96), p[2], 102, 6, 17, .24, -.16);
}
function spotlight(b, p, x, y, a, length, wide) {
    b.at(x, y, a, wide, length / 100, () => {
        b.p("M-4 0 L-32 99 H32 L4 0Z", b.grad(0, 0, 0, 100, p[2], p[2] + "50", p[1] + "00"));
        b.oval(0, 0, 9, 5, white, p[3], 1);
        b.oval(0, 97, 32, 5, p[2] + "7a", p[3], 1.2);
    });
}
function bandLights(b, t, p) {
    const h = lift(t, 0, .43);
    b.oval(0, 59, 102 * h, 27 * h, p[0], p[2], 2);
    b.glow(0, 36, 118, 101, p[1], .97);
    const lights = [palettes.rose, palettes.ice, p, palettes.jade, palettes.plum];
    for (let j = -2; j <= 2; j++) {
        const c = lights[j + 2];
        spotlight(b, c, j * 46, -84 + 5 * j * j, j * (.22 - .15 * h), 144 - j * j * 5, .67 * h);
        b.star(j * 35, 48 - j * j * 4, 11 * h + 5 * sin(t * 8 + j) ** 2, c[2], 1.34);
    }
    b.sparks(part(t, .16, .98), 0, 42, p[3], 15, 96, -1.6, 3, -20);
}
function musicStand(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 97, 106, m, .88);
    b.p("M-5 2 H5 V60 L39 94 0 72 -39 94 -5 60Z", polish(b, p), g, 1.2);
    b.at(0, -12, -.09, h, .98, () => {
        b.p("M-84 -51 L-6 -61 0 -53 6 -61 84 -51 V43 L0 34 -84 43Z", d, g, 2.1);
        for (let j = -2; j <= 2; j++) b.line([-76, j * 12 - 4, 76, j * 12 - 4], l, 1.3);
        b.line([-93, 43, 93, 43], g, 4);
        b.line([-52 + 109 * h, -58, -52 + 109 * h, 31], p[2], 2);
        for (let j = -1; j <= 1; j++) kite(b, j * 41, 5 - 12 * j, 10 + 4 * cos(j - 8 * t), m, g);
    });
    b.star(47, -39, 12, white);
}
function breakCircle(b, t, p) {
    const [d, m, l, g] = p, u = part(t, .22, 1), h = lift(t, .06, .35);
    b.glow(0, 0, 104, 112, m, .94);
    b.many(7, (i, a) => {
        const k = a + .29 * t, r = 69 + ease(u) * (21 + 18 * sin(i));
        b.at(cos(k) * r, sin(k) * r, k + i * u * .34, 1, 1, () => {
            for (let j = -2; j <= 2; j++) b.oval(-64, 0, 64 + 5 * j, 64 + 5 * j, null, j ? l : g, 1.6, 0, -.37, .37);
            b.oval(4, -3, 6, 5, white);
        });
    });
    b.at(-49, 65, -.39 + h * 1.03, 1, 1, () => {
        b.p("M-6 6 L-4 -120 H4 L6 6Z", polish(b, p), l, 1.5);
        b.p("M-16 -125 Q19 -149 24 -110 L10 -91 -17 -103Z", l, g, 2);
    });
    debris(b, u, p, 25, -11, 10, 87);
    flash(b, part(t, .22, .61), p, 20, -6, -.92);
}
function stageAscent(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .49);
    b.glow(0, -10, 119, 133, m, .87);
    for (const i of both) spotlight(b, p, 72 * i, -97, .31 * i, 173, 1.18 * h);
    for (let j = 0; j < 5; j++) {
        const v = lift(t, .06 * (4 - j), .42 + .06 * (4 - j));
        b.at(0, 85 - (4 - j) * 29 - v * 8, 0, (.44 + j * .16) * v, .44, () => keyboard(b, p, 9, t, j + 1));
    }
    token(b, "crown", p, t, 0, -18 - h * 49, .64 * h);
    b.sparks(part(t, .22, .96), 0, 29, g, 18, 121, -1.57, 2.8, -16);
}
function masquerade(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, .03, .45);
    b.glow(0, 0, 98, 116, m, .88);
    b.at(0, 0, -.31 + .19 * h, .44 + .56 * h, .69 + .31 * h, () => {
        mirror(b, () => {
            b.p("M0 -21 L28 -46 43 -30 Q71 -46 92 -62 L81 -2 55 21 33 17 0 44Z", polish(b, p), g, 2);
            b.p("M7 2 Q25 -26 62 -14 Q30 16 7 2Z", d, white, 1.7);
            b.p("M15 18 Q56 6 79 -12 M18 -22 L28 -33 42 -24", null, l, 1.5);
            b.p("M66 6 Q107 14 91 69 L80 42 52 85 Q70 37 51 19Z", d, l, 1.45);
            b.star(48, -27, 10, g);
        });
        kite(b, 0, -15, 22, m, g);
    });
    petals(b, t, p, 10);
}
function marionette(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .37), y = 62 - h * 48 + 7 * sin(10 * t);
    const a = sin(t * 7) * .26, material = polish(b, p);
    b.glow(0, 0, 111, 111, m, .9);
    b.at(0, -77, a, h, 1, () => b.p("M-77 -5 H77 V5 H-77Z M-5 -29 H5 V19 H-5Z", material, g, 1.55));
    for (const i of both) {
        const hand = y - 2 + i * 84 * a;
        b.line([63 * i * h, -77 + i * 63 * a, i * 54, hand], g, 1.2);
        b.line([27 * i * h, -77 + i * 27 * a, i * 27, y + 44], l, 1.2);
        b.line([0, y, i * 28, y + 9, i * 54, hand], l, 6);
        b.line([0, y + 24, i * 27, y + 44, i * 31 - 24 * a, y + 75], g, 6);
        b.oval(i * 54, hand, 6, 6, d, g, 2);
        b.oval(i * 27, y + 44, 6, 6, d, l, 1.5);
    }
    b.at(0, y, a, 1, 1, () => {
        b.oval(0, -24, 17, 19, material, l, 1.7);
        b.p("M-16 -1 L-12 31 H12 L16 -1Z", material, g, 1.5);
        kite(b, 0, 12, 10, m, l);
    });
}
function refrain(b, t, p) {
    const h = lift(t, 0, .47);
    b.glow(0, -4, 128, 103, p[1], .91);
    for (const i of both) {
        cardBack(b, p, i * 43 * h, -i * 16 * cos(6 * t), i * .26, 1.21 * h, cos(PI * (t + i * .22)));
        b.at(0, 0, i * PI / 2 + h * 1.38, 1, 1, () => {
            b.arc(0, 0, 92, 92, 0, 2.42, 4.5, p[2]);
            b.p("M-52 67 L-83 51 -77 82Z", p[3], white, 1);
        });
    }
    for (const i of both) {
        b.line([i * 5, -28, i * 5, 28], p[3], 3);
        for (const j of both) b.oval(i * 14, j * 9, 3, 3, white);
    }
}
function shatteredStage(b, t, p) {
    const u = part(t, .23, 1), h = lift(t, 0, .27);
    b.glow(0, 5, 111, 122, p[1], .94);
    b.at(0, 32, -.25, h, h, () => keyboard(b, p, 10, t, -1, ease(u)));
    if (h) arcBolt(b, t, p, 13, -117, 1.74, 184 * h, 1.45);
    debris(b, u, p);
    b.sparks(u, 0, 0, p[2], 16, 137, 0, 5.4, 0);
    flash(b, part(t, .19, .57), p, -6, 3, -.26, .81);
}
function lostKey(b, t, p) {
    const h = lift(t, 0, .61);
    b.glow(0, 0, 102, 87, p[1], .9);
    b.at(0, 33, -.28, 1, 1, () => {
        b.at(-30, 0, 0, 1, 1, () => keyboard(b, p, 3, t));
        b.at(39, 0, 0, 1, 1, () => keyboard(b, p, 4, t));
        b.at(5, -102 * (1 - h), .67 * (1 - h), 1, 1, () => keyboard(b, p, 1, t, 0));
        b.star(5, -103 * (1 - h), 16, white, 2);
    });
    b.arc(0, -11, 85, 43, -4.58 + h, -.94 + h, 3, p[2], -.33);
    b.sparks(part(t, .22, 1), 0, -22, p[2], 12, 119, -1.57, 3);
}

// 乙骨与里香 · 镜中有第二柄刀，守护的指环彼此套接，记下的咒纹随刀锋刻入。
function mirrorCopy(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .18, .57);
    b.glow(0, 0, 94, 119, m, .92);
    b.at(0, 0, 0, h, 1, () => {
        b.p("M0 -101 L37 -75 43 56 0 101 -43 56 -37 -75Z", polish(b, p), g, 2);
        b.p("M0 -91 L26 -69 31 50 0 84 -31 50 -26 -69Z", d + "96", l, 1.65);
        b.p("M-27 -31 L25 -65 25 -34 -27 8Z M-28 22 L26 -24 26 -16 -28 32Z", white + "97");
    });
    for (const i of both) b.at(i * 42 * v, 3, -.92 * i - PI / 2, .84, i * .94, () =>
        katana(b, i > 0 ? palettes.iris : p));
    b.glow(0, 0, 16, 117, l, h);
    b.star(0, 17, 17, white, 2);
    debris(b, part(t, .34, 1), p, 0, 0, 8, 104, 26);
}
function promiseRing(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .51);
    b.glow(0, 0, 128, 99, m, .9);
    for (const i of both) {
        const x = i * (87 - 60 * h), a = i * (.34 + (1 - h) * .73);
        b.at(x, 8 * i, a, 1, 1, () => {
            b.oval(0, 0, 43, 61, null, d, 14);
            b.oval(0, 0, 43, 61, null, polish(b, palettes.silver), 9);
            b.oval(0, 0, 48, 66, null, white, 1.5);
            b.oval(0, -60, 17, 10, m, white, 2);
            kite(b, 0, -64, 18, d, l);
            b.star(0, -67, 13, white);
        });
    }
    b.oval(-27, -8, 43, 61, null, g, 5.5, -.34, -.9, .76);
    b.p("M-84 39 Q-11 108 55 58 Q102 20 116 34 M-84 39 Q-131 2 -112 -30 Q-101 -50 -66 -28", null, l, 2.6);
    b.sparks(part(t, .22, 1), 0, 0, g, 21, 126, -1.57, 5, -9);
    flash(b, part(t, .28, .63), p);
}
function curseArchive(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), u = lift(t, .25, .85);
    b.glow(4, 0, 104, 121, m, .88);
    b.at(0, 0, -1.21, .98, 1, () => katana(b, p));
    for (let j = 0; j < 6; j++) {
        const a = j * tau / 6 - .6 * h + .54 * t, r = 103 - 63 * u;
        b.at(r * cos(a), .91 * r * sin(a), a + 1.21, .91 * h, h, () => {
            b.p("M-12 -34 L11 -31 13 31 -2 27 -11 34Z", d, g, 1.3);
            b.p("M-7 -22 H6 M0 -25 V-5 L-6 0 5 6 -3 12 0 22 M-6 -8 L5 -16 M-6 9 L7 18", null, l, 1.95);
            b.glow(0, 3, 17, 26, l, .53);
        });
    }
    b.star(26 * u, -62 * u, 14, white, 1.5);
}

// 若怜 · 红结受压后松开，星芒沿来向折返。
function returnBlow(b, t, p, a) {
    const [d, m, l, g] = p, h = lift(t), u = part(t, .21, 1);
    b.glow(0, 0, 122, 97, m, .88);
    b.at(0, 8, -.18, h, h, () => {
        mirror(b, () => {
            b.p("M0 0 Q89 -75 82 -8 Q93 42 10 11 L50 67 21 55 8 77Z", polish(b, palettes.ruby), l, 1.7);
            b.p("M5 5 Q72 -34 73 -12 Q61 4 5 5Z", d, l, 1.3);
            b.star(49, -38, 21, "#ffe152", 1.52, .2);
        });
        b.p("M-14 -14 H14 L11 18 H-11Z", m, g, 2);
    });
    const r = 101 * (t < .21 ? 1 - part(t, 0, .21) : ease(u));
    b.at(0, 0, a, 1, 1, () => {
        if (u) ray(b, 0, -4, PI, r, 9, palettes.sun);
        b.star(-r, -4, 26, "#ffec55", 1.33, .19 + u);
    });
    pulseRing(b, u, g, 105);
}
function quarterSeal(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .38);
    b.glow(0, 0, 118, 118, m, .91);
    b.many(4, (i, a) => b.at(0, 0, a + (1 - h) * 1.12, h, h, () => {
        b.p("M5 -86 A86 86 0 0 1 86 -5 H27 L5 -27Z", i ? d : polish(b, p), l, 2);
        b.oval(0, 0, 76, 76, null, g, 1.1, 0, -1.39, -.18);
        for (let j = 0; j < 3; j++) b.at(0, 0, .47 + .32 * j, 1, 1, () =>
            b.line([0, -65, 0, -41], i ? l : white, 2.6));
    }));
    b.at(0, -52 * (1 - h), -.17, 1.4 - h * .4, 1.4 - h * .4, () => {
        b.p("M-28 -28 H28 V28 H-28Z", "#a32220", g, 2.3);
        b.p("M-19 -17 H19 V18 H-19Z M-7 -16 V-3 L-14 8 M5 -17 V4 L14 4 M-16 12 H17", null, l, 3);
    });
    pulseRing(b, part(t, .23, .95), g, 112);
    b.sparks(part(t, .23, .99), 0, 0, l, 16, 124);
}
function shatterMail(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), u = part(t, .21, 1);
    b.glow(0, 11, 116, 119, "#ff5c1d", .85);
    for (const i of both) b.at(i * 43 * u, 48 * u * u, i * u * .54, h * i, h, () => {
        b.p("M0 -35 L24 -56 71 -37 65 11 51 8 49 33 0 71 10 29 -5 11 7 -8Z", polish(b, p), l, 1.8);
        b.p("M14 -25 L54 -31 36 -8Z M14 8 L46 -1 40 16 9 33Z M24 -56 L62 -69 74 -39Z", d, g, 1.35);
        b.p("M29 -49 L16 -31 38 -14 25 4 31 29 16 51", null, g, 2);
    });
    b.p("M0 -118 L-6 -42 6 -21 -11 0 8 39 -9 73 3 116 2 61 16 29 -4 -1 11 -32Z", g);
    debris(b, u, p, 0, 0, 19, 104, 72);
    flash(b, part(t, .2, .53), palettes.flame, 0, 0, 1.44);
}
function dragonPact(b, t, p) {
    const h = lift(t), a = lift(t, .1, .71) * PI;
    b.glow(0, 0, 127, 120, p[1], .97);
    b.at(0, 0, a, h, h, () => {
        for (const i of both) b.at(0, 0, 0, i, i, () => {
            const c = i > 0 ? p : palettes.silver;
            b.p("M0 -83 C98 -78 108 58 0 83 C-51 83 -54 0 0 0 C51 0 57 -81 0 -83Z", polish(b, c), c[2], 1.7);
            b.at(-3, 42, -.33, .43, .43, () => dragonJaw(b, c, .37));
        });
        b.oval(0, 0, 88, 88, null, p[3], 1.6);
    });
    for (let j = 0; j < 4; j++) {
        const z = j * 1.57 + .6 * t;
        b.at(cos(z) * 106 * h, sin(z) * 106 * h, 0, .82, .82, () => b.p(suits[j], j % 2 ? "#100d23" : "#dd2338", p[3], 1.9));
    }
}
function beastRecord(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .47);
    b.glow(0, 0, 129, 122, m, .98);
    b.oval(0, 0, 89 * h, 89 * h, d + "9c", g, 2);
    b.many(6, (i, a) => {
        const v = lift(t, i * .042, .32 + i * .042);
        b.at(87 * cos(a + t * .34), 87 * sin(a + t * .34), 0, v, v, () => {
            b.oval(0, 0, 21, 21, m, g, 2.3);
            b.p("M9 -14 C-6 -18 -14 -4 -9 9 C-4 20 12 13 9 3 C6 -4 -5 -5 -9 4", null, g, 3.6);
        });
    });
    token(b, "chalice", palettes.brass, t, 0, 7, .94 * h);
    b.at(0, -40, 0, .43 * h, .43 * h, () => {
        for (const i of both) b.at(0, 0, 0, i, 1, () =>
            b.p("M0 23 L24 -13 37 2 77 -46 53 29Z", l, g, 3));
    });
    b.sparks(part(t, .28, 1), 0, 4, l, 13, 92, -1.57, 3.7, -24);
}

// 极制服的各个部件 · 胸甲、剑道束带、管乐和数据镜各有不同的运动轴。
function spikedResolve(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = beat(t, .2, .66);
    b.glow(0, 0, 116, 115, m, .91);
    b.many(14, (j, a) => b.at(0, 0, a, 1, (.45 + h * .41 + v * .14) * (j % 2 ? .79 : 1), () =>
        b.p("M-9 -46 L0 -113 10 -46Z", j % 2 ? g : l, d, 1.5)));
    token(b, "armor", palettes.steel, t, 0, 2, .84 * h);
    b.at(0, 6, 0, h + v * .21, h + v * .21, () => {
        b.p("M-32 -2 L-12 -8 0 -36 11 -8 32 -2 7 9 0 34 -8 9Z", m, g, 2.5);
        b.line([-78, 4, -27, 4, -18, -8, -7, 19, 1, -24, 12, 4, 77, 4], white, 2.8);
    });
    pulseRing(b, part(t, .27, .94), l, 125);
}
function blindSense(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 104, 123, m, .78);
    for (const i of both) b.at(0, 0, i * (.33 + .56 * h), 1, h, () => {
        b.p("M-5 -111 H5 L7 59 H-7Z", polish(b, palettes.brass), g, 1.25);
        b.p("M-18 39 H18 V47 H-18Z M-6 47 H6 V94 H-6Z", d, l, 2);
        b.p("M-4 -59 H4 M-5 -20 H5 M-4 69 H4", null, white, 2);
    });
    for (let i = 0; i < 3; i++) pulseRing(b, part(t, .11 * i, .8 + .09 * i), l, 122, 0, 0, .41, -.18);
    b.at(0, 0, -.08, h, 1, () => {
        b.p("M-88 -21 Q0 -4 87 -25 L80 21 Q0 38 -86 21Z", d, l, 2);
        b.p("M-62 -6 Q-35 11 -8 -1 M10 -1 Q36 11 63 -6 M-82 10 Q-61 20 -42 17", null, g, 1.9);
        b.p("M-15 -21 L7 19 M-4 -20 L15 18", null, l, 3);
    });
}
function spiritEye(b, t, p) {
    const [d, m, l, g] = p, u = part(t, .18, 1), h = lift(t, .08, .42);
    b.glow(0, 0, 125, 126, l, .88);
    b.at(0, 0, -.16, 1, h, () => {
        b.p("M-103 4 Q-20 -86 104 -8 Q5 76 -103 4Z", white, d, 3);
        b.oval(0, -3, 40, 40, b.rad(0, 0, 43, g, l, m, d), d, 2);
        b.oval(0, -3, 17, 17, d);
        b.star(0, -3, 18, white, 1.5);
        b.p("M-106 -4 Q-18 -114 97 -33 Q-18 -84 -106 -4Z", l);
    });
    mirror(b, () => b.at(16 + 37 * h, 42 * h, .81 * h, .92, 1, () => {
        b.p("M-9 -22 L67 -17 79 15 -6 19 9 8 -3 0 11 -8Z", "#1e1b26", l, 1.45);
        b.p("M14 -12 L61 -11 M21 10 L68 3", null, g, 1.45);
    }));
    b.sparks(u, 0, 0, l, 24, 134);
    flash(b, part(t, .14, .4), p, 0, 0, -.19, .83);
}
function brassBand(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .38);
    b.glow(0, 0, 119, 103, m, .81);
    for (const i of both) b.at(i * (83 - 48 * h), 6, i * (-.92 + h * .39), i * h, h, () => {
        b.p("M-22 -63 C-54 -4 -26 28 19 43 L21 29 C-14 16 -21 -21 17 -57Z", polish(b, palettes.sun), g, 1.8);
        b.oval(23, 15, 30, 32, null, g, 6);
        b.oval(23, 15, 21, 23, null, l, 3);
        b.p("M-27 -70 C-3 -64 22 -51 9 -15 L-7 -28 Q-2 -49 -27 -70Z", g);
        b.oval(0, -61, 37, 14, m, g, 3);
        b.oval(0, -61, 21, 7, d);
        b.star(12, -60, 12, white);
    });
    for (const i of both) pulseRing(b, part(t, .19, .88), i > 0 ? l : g, 50, i * 28, -51, .53, -.51 * i);
    b.sparks(part(t, .22, 1), 0, -18, l, 18, 107, -1.57, 3.1, -15);
}
function lastEcho(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), kick = sin(t * 21);
    b.glow(0, 0, 108, 116, m, .89);
    for (const i of both) b.at(i * 59 * h, -27, i * .33, h, h, () => {
        b.p("M-24 -49 H24 V49 H-24Z", d, g, 1.8);
        for (const y of [-21, 24]) b.oval(0, y, 15 + kick * 2, 15 + kick * 2, m, l, 2);
    });
    b.at(0, 17, 0, h, h, () => {
        b.oval(0, 0, 57, 57, d, l, 3);
        b.oval(0, 0, 44 + 5 * kick, 44 + 5 * kick, polish(b, p), g, 2);
        b.oval(0, 0, 23, 23, d, l, 1.5);
        b.star(0, 0, 22, l, 1.3);
    });
    for (let j = 0; j < 3; j++) pulseRing(b, part(t, .04 + j * .13, .71 + .13 * j), j % 2 ? l : g, 117, 0, 13);
}
function brackets(b, p, t, r) {
    for (let j = 0; j < 4; j++) b.at(0, 0, j * PI / 2, r / 80, r / 80, () => {
        b.p("M34 -80 H67 L80 -67 V-34 M57 -86 H76 L86 -76 V-57", null, p[2], 2.8);
        b.line([-7, -80, 7, -80], p[3], 4.3);
    });
}
function scanner(b, t, p) {
    const h = lift(t), y = -91 + 178 * part(t, .1, .83);
    b.glow(0, 0, 98, 111, p[1], .8);
    brackets(b, p, t, 111 - 35 * h);
    token(b, "armor", p, t, 0, 0, h * .75);
    b.c.fillStyle = b.grad(0, y - 45, 0, y, p[2] + "00", p[2] + "99");
    b.c.fillRect(-75, y - 45, 150, 45);
    b.line([-87, y, 87, y], white, 2.8);
    b.glow(0, y, 115, 21, p[2], .92);
    for (let j = 0; j < 8; j++) b.line([-61, 48 + j * 3, -27 + (j % 3) * 9, 48 + j * 3], p[2], 1.15);
}
function cube(b, p, x, y, r) {
    b.at(x, y, 0, r, r, () => {
        b.p("M-42 -23 L0 -47 42 -23 V24 L0 47 -42 24Z", polish(b, p), p[2], 2.1);
        b.p("M-42 -23 L0 0 42 -23 0 -47Z", p[2] + "99", p[3], 1.7);
        b.line([0, 0, 0, 47], white, 1.5);
    });
}
function circuitCube(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .19, .63);
    b.glow(0, 0, 110, 104, m, .9);
    b.at(0, 0, -.35 * (1 - h) + .1 * t, h, h, () => {
        for (let j = -1; j <= 1; j++) b.at(0, j * (62 - 27 * v), 0, 1, 1, () => {
            b.p("M-91 0 L0 -47 91 0 0 47Z", d + "95", l, 1.6);
            b.p("M-68 0 L0 -35 68 0 0 35Z M-48 -23 L48 23 M-48 23 L48 -23", null, m, 1.25);
            b.oval(0, 47, 4, 4, g);
        });
        cube(b, p, 0, 0, .78 * v);
        mirror(b, () => b.p("M-43 -7 L-73 -27 V-53 L-93 -63 M-39 11 L-74 27 V56 L-103 72", null, g, 1.6));
    });
    b.star(0, 0, 18, white);
}
function coin(b, p, x, y, a, flip, s) {
    b.at(x, y, a, s * max(.1, abs(flip)), s, () => {
        b.oval(0, 3, 25, 25, p[1], p[3], 1.7);
        b.oval(0, 0, 25, 25, polish(b, p, 22), p[2], 2.1);
        b.oval(0, 0, 19, 19, null, p[3], 1.3);
        b.p("M-8 -8 H8 V8 H-8Z", p[0], p[2], 1.4);
    });
}
function coinRush(b, t, p) {
    const h = lift(t);
    b.glow(0, 0, 112, 99, p[2], .79);
    for (let i = 0; i < 8; i++) {
        const v = lift(t, .05 * i, .36 + i * .06), x = i % 2 ? 42 : -42;
        b.at(x, 43 - 5 * i - (1 - v) * 113, 0, h, .41, () => coin(b, p, 0, 0, 0, 1, 1.23));
    }
    coin(b, p, 0, -19 - 21 * sin(PI * t), -.39 + .5 * t, cos(t * 8), 1.8 * h);
    b.star(-27, -63, 17, white);
    b.sparks(part(t, .2, 1), 0, 11, p[2], 17, 121, -1.57, 4, 21);
}
function buddyStrike(b, t, p) {
    const h = lift(t, .04, .35), u = part(t, .23, 1);
    b.glow(0, 0, 120, 96, p[1], .94);
    b.at(-66, 55, -.35 + 1.29 * h + .35 * u, 1, 1, () => {
        b.p("M-6 33 H6 L7 -14 17 -118 Q0 -141 -17 -118 L-7 -14Z", polish(b, p), p[3], 1.8);
        b.p("M-6 11 H6 M-6 19 H6 M-6 27 H6", null, white, 2);
    });
    token(b, "fist", palettes.ruby, t, 76 - 35 * h, 13, .67, -1.25);
    b.at(4, -1, u, h, h, () => b.p("M0 -66 L14 -23 69 -33 31 4 54 46 8 25 -25 61 -27 17 -67 3 -21 -14Z", p[2], white, 2));
    b.sparks(u, 0, 0, p[3], 20, 122);
    flash(b, part(t, .19, .6), p, 1, 0, .25);
}

// 伊织糸郎 · 两股线沿衣甲的接缝靠拢，梭子在穿过衣片时翻转。
function loom(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .45);
    b.glow(0, 0, 101, 123, m, .85);
    for (const i of both) b.at(i * 29 * (1 - h), 0, 0, i, 1, () => {
        b.p("M0 -18 L24 -60 62 -45 86 -4 60 17 47 5 54 70 0 77Z", polish(b, p), l, 1.8);
        b.p("M0 -18 L12 -72 35 -57 12 -24 29 -32 0 24Z M58 -33 L77 -6 61 6", d, g, 1.5);
        b.p("M5 58 L47 52 M9 65 L45 61", null, l, 1.5);
    });
    for (let j = 0; j < 6; j++) {
        const u = lift(t, j * .05, .28 + .05 * j);
        b.line([-11 * u, j * 13 - 8, 11 * u, j * 13], g, 2.3);
    }
    b.at(74 * sin(11 * t), -47 + 125 * h, -.39 + 1.1 * cos(t * 11), 1, 1, () => {
        b.p("M-78 7 Q-43 -19 -20 -2 T18 0", null, g, 1.6);
        b.p("M-36 0 Q0 -18 38 0 Q5 18 -36 0Z", l, white, 1.7);
        b.oval(0, 0, 11, 4, m);
        b.star(36, 0, 9, white);
    });
}
function evidenceLedger(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .47);
    b.glow(0, 0, 113, 112, m, .9);
    for (const i of both) b.at(i * 33 * h, i * 12, .22 * i * h, 1, h, () => {
        b.p("M-40 -59 H19 L39 -39 V60 H-40Z", d, l, 2);
        b.p("M19 -58 V-38 H37 M-31 -34 H6 M-31 -21 H21 M-31 -8 H17 M-31 5 H28 M-30 20 H0", null, l, 1.8);
        b.oval(14, 35, 16, 16, "#962338", "#ff997f", 2);
        b.line([5, 35, 12, 42, 22, 27], white, 2);
    });
    b.at(-54 + 92 * h, -38 + 31 * t, .36, 1, 1, () => {
        b.line([19, 23, 52, 70], d, 11);
        b.line([19, 23, 52, 70], g, 6);
        b.oval(0, 0, 37, 37, m + "b8", g, 3.2);
        b.oval(0, 0, 29, 29, null, l, 1);
        b.star(-13, -12, 12, white);
    });
}
function executionGavel(b, t, p) {
    const [d, m, l, g] = p, hit = lift(t, .08, .34), recoil = beat(t, .3, .52);
    b.glow(0, 18, 126, 112, m, .92);
    b.oval(-20, 65, 73, 17, d, l, 2.2);
    b.oval(-20, 58, 63, 12, m, g, 2);
    b.at(0, 1 - 8 * recoil, .12, .24 + .74 * lift(t, .22, .65), lift(t, .13, .64), () => {
        b.p("M0 -120 L17 0 0 42 -17 0Z", "#ff712e", l, 2);
        b.p("M0 -116 L0 26 -8 -9Z", white);
    });
    b.at(0, -69 + 88 * hit - 15 * recoil, 1.18 * (1 - hit) - .4 - .3 * recoil, 1, 1, () => {
        b.p("M-19 -5 H96 L103 0 96 8 H-19Z", polish(b, p), g, 1.45);
        b.p("M-50 -33 H11 V33 H-50Z M-56 -48 H17 V-30 H-56Z M-57 30 H17 V49 H-57Z", b.grad(-52, 0, 16, 0, d, m, l, m, d), g, 1.8);
        b.line([-48, -21, 11, -21], l, 4);
        b.line([-48, 21, 11, 21], l, 4);
    });
    pulseRing(b, part(t, .26, .87), l, 106, -13, 60, .29);
    b.sparks(part(t, .25, 1), -14, 45, g, 16, 105, -1.57, 3.9);
    flash(b, part(t, .23, .45), p, -19, 49);
}

// 跛脚羊 · 桎梏是铰接环，围笼是逐根落下的栅栏。跃笼保留断开的两侧门框。
function ironStocks(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, .06, .43), metal = polish(b, p);
    b.glow(0, 0, 106, 98, m, .86);
    b.at(0, 0, -.39 + .16 * t, 1, 1, () => {
        for (let i = -2; i <= 2; i++) {
            b.oval(i * 14, 0, 11, i % 2 ? 5 : 8, null, d, 7);
            b.oval(i * 14, 0, 11, i % 2 ? 5 : 8, null, metal, 4);
        }
        for (const i of both) b.at(i * (84 - 26 * h), 0, 0, i, 1, () => {
            b.oval(0, 0, 33, 41, null, m, 16, 0, 0, PI);
            b.at(-33, 0, -.93 * (1 - h), 1, 1, () => {
                b.oval(33, 0, 33, 41, null, l, 13, 0, PI, tau);
                b.oval(33, 0, 27, 35, null, g, 2, 0, PI, tau);
            });
            b.oval(-33, 0, 9, 9, m, l, 2);
            b.p("M21 -11 H46 V15 H21Z", d, l, 1.5);
            b.oval(34, 0, 4, 4, g);
            b.star(33, -8, 16 * beat(t, .18, .61), white);
        });
    });
    b.sparks(part(t, .29, 1), 0, 0, g, 16, 122);
}
function bars(b, p, t, release) {
    const [d, m, l, g] = p, height = lift(t, 0, .36);
    const iron = b.grad(-70, -72, 77, 62, d, l, m, d, g, m);
    for (const i of both) b.at(i * (2 + 44 * release), -19 * release, i * .68 * release, i, 1, () => {
        b.p("M0 -82 Q58 -83 68 -28 H78 V-20 H0Z", d + "ac", l, 1.9);
        b.p("M0 -82 Q33 -76 33 -23 M0 -82 Q48 -76 52 -23", null, g, 1.7);
        for (let j = 0; j < 4; j++) {
            const k = release ? 1 : lift(t, .041 * j, .28 + .041 * j);
            b.at(9 + j * 19, -21, (j - 3) * .21 * release, 1, k, () =>
                b.p("M-4 -3 H4 V95 L0 110 -4 95Z", iron, l, 1.16));
        }
        b.at(0, 73 * height, 0, 1, 1, () =>
            b.p("M0 -6 H77 V10 H0Z", iron, g, 1.45));
    });
}
function ironCage(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .38), k = lift(t, .23, .51);
    b.glow(0, 0, 105, 119, m, .94);
    b.at(0, -39 * (1 - h), 0, .69 + .31 * h, .82 + .18 * h, () => {
        b.oval(0, -90, 11, 12, null, g, 3);
        bars(b, p, t, 0);
        b.at(0, 18, 0, k, k, () => {
            b.oval(0, -16, 13, 18, null, g, 5);
            b.p("M-24 -14 H24 V21 H-24Z", polish(b, p), g, 1.7);
            b.p("M-3 4 A6 6 0 1 1 3 4 L6 13 H-6Z", d);
        });
    });
    flash(b, part(t, .32, .54), p, 0, 19, 0, .51);
    pulseRing(b, part(t, .23, .87), l, 103, 0, 79, .19);
}
function hauntedLamp(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), a = .34 * cos(8 * t) * (1 - t);
    b.glow(1, 21, 123, 117, "#ff3929", .74);
    for (const i of both) b.at(72 * i * h, -21, i * .23, i, 1, () => {
        b.p("M-10 46 Q-32 19 -12 -27 Q-3 -51 -20 -76 C49 -47 16 -7 37 11 Q15 14 32 42 Q15 28 0 61Z", b.grad(0, -68, 0, 53, m + "00", m, d), l, 1.4);
        b.p("M-10 0 L6 -6 4 7Z M17 1 L25 -5 17 9Z", "#fffbab");
        b.glow(5, 0, 21, 14, "#ff2a30", .91);
    });
    b.at(0, -66, a, h, h, () => {
        b.oval(0, -2, 22, 24, null, g, 3);
        b.p("M-33 47 H33 L29 126 H-29Z", b.rad(0, 96, 61, white, "#ffbd4b", m, d), g, 1.8);
        b.p("M-46 42 L-19 23 -13 10 H13 L19 23 46 42 36 53 H-36Z M-33 119 H33 L41 135 H-41Z", polish(b, palettes.steel), g, 1.5);
        b.p("M-25 51 L-17 120 M25 51 L17 120 M-39 44 H38", null, d, 4);
        flameTongue(b, t, palettes.flame, 0, 111, -.04, .54, .59);
        b.glow(0, 96, 82, 64, "#ffb642", .81);
    });
    b.sparks(part(t, .16, 1), 0, 16, g, 10, 106, -1.56, 3.5, -12);
}
function cageBreak(b, t, p) {
    const u = part(t, .18, 1), release = lift(t, .18, .76);
    b.glow(0, 0, 119, 111, p[1], .98);
    b.at(0, 8, 0, .89, .89, () => bars(b, p, t, release));
    for (let j = -1; j <= 1; j++) slash(b, part(t, .12 + .06 * j, .88 + .06 * j), p, -.91 - j * .09, j * 22, .84, .46);
    debris(b, u, p, 0, 6, 15, 110);
    flash(b, part(t, .19, .42), p, 0, 5, -.92);
}

// 饮战以酒爵承接来势，狂骨的骨片由下到上闭合。
function warDrink(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .11, .6);
    b.glow(0, -4, 119, 100, m, .88);
    b.at(-30, -15, -.4 + v * 1.06, h, h, () => {
        b.p("M-71 -50 Q-7 -30 68 -62 L34 -21 Q39 22 4 26 L27 86 6 70 -5 38 -35 83 -24 19 Q-47 8 -46 -28Z", polish(b, p), g, 1.8);
        b.p("M-45 -25 Q-88 -28 -69 2 L-38 13 M-34 -2 Q-10 -13 28 -11 M-33 -19 V-61 M19 -23 V-61", null, g, 3.1);
        b.oval(-33, -62, 6, 4, g);
        b.oval(19, -62, 6, 4, g);
        kite(b, -10, -9, 14, m, g);
    });
    b.at(35, -16, 0, v, v, () => {
        b.p("M14 -11 C98 -8 77 94 -74 97 Q68 68 14 -11Z", b.grad(0, -33, 0, 89, "#ff4868", m, l), l, 1.55);
        b.p("M17 -8 Q85 31 -12 75", null, g, 2.4);
    });
    b.sparks(part(t, .3, 1), 21, 11, l, 14, 103, .31, 1.88, 31);
}
function boneFury(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 98, 116, m, .91);
    flameTongue(b, t, p, 0, 17, .04, .97, 1.23 * h);
    b.at(0, 6, 0, h, h, () => {
        b.p("M-8 -30 L0 -49 8 -30 3 81 -3 81Z", polish(b, p), g, 2);
        mirror(b, () => {
            for (let i = 0; i < 5; i++) b.at(0, 44 - i * 16, -.51 * (1 - lift(t, .03 * i, .36 + .03 * i)), .61 + .1 * i, .98, () =>
                b.p("M2 0 C44 -9 55 -1 69 -35 Q78 -6 45 7 L10 12Z", polish(b, palettes.brass), g, 1.25));
            b.p("M0 -30 L81 -66 67 -26 41 -13 38 -25Z", g, d, 1.5);
        });
    });
    b.sparks(part(t, .25, 1), 0, 6, l, 18, 99, -1.57, 3, -39);
}

// 雷电芽衣 · 延续俱利伽罗的绯红甲片和紫电。装备、降雷、影牌、双击、格挡各有时序。
function thunderblade(b, p) {
    b.p("M-105 -3 H-45 L-34 -17 -11 -9 2 -16 11 -11 71 -17 118 -34 102 -12 32 5 -7 12 -5 24 -37 7 -103 6Z", polish(b, p), "#ff407d", 1.7);
    b.p("M-39 -5 L-24 -27 -4 -6 73 -14 101 -22 68 -7 15 3 -11 3 -28 13Z", p[0], p[2], 1.5);
    b.p("M-8 -3 L52 -7 103 -21 67 -6 2 2Z", "#fe1652");
    b.p("M-33 -4 L-16 -13 -20 0 -30 5Z", white);
    b.line([-98, 1, -52, 1], p[2], 2);
    b.star(-14, -2, 9, "#ff86bc");
}
function stormEquip(b, t, p) {
    const h = lift(t, .04, .48), v = part(t, .25, 1);
    b.glow(0, 0, 103, 105, p[1], .88);
    b.at(-14 + 24 * h, 17 - 27 * h, -.95 + .45 * h, .9, 1, () => {
        thunderblade(b, p);
        b.alpha(1 - h, () => b.at(42 * h, 0, 0, 1, 1, () =>
            b.p("M-31 -13 L114 -33 122 -5 -24 18Z", p[0], p[2], 1.5)));
        arcBolt(b, t, p, -63, -4, -.08, 146 * h, .6);
        b.star(-24 + 110 * h, -16, 17, white);
    });
    b.sparks(v, -2, 0, "#ff267c", 17, 131, -.53, 2.4);
}
function thunderAvatar(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = part(t, .23, 1);
    b.glow(0, 0, 112, 132, m, .91);
    for (const i of both) {
        arcBolt(b, t, i < 0 ? palettes.blood : p, i * 58, -121, 1.57 + i * .47, 141 * h, 1.29);
        b.at(0, 14, .38 * i * (1 - h), i * h, h, () => {
            b.p("M0 -12 L33 -28 41 -60 83 -94 69 -24 51 -10 87 -26 48 31 28 22 14 53Z", polish(b, palettes.blood), l, 1.6);
            b.p("M13 4 L58 -43 77 -86 62 -16 48 -14 17 21Z M21 26 L49 4 39 23Z", d, "#fc2665", 1.3);
            b.p("M15 5 L61 -26 40 -6Z", white);
        });
    }
    pulseRing(b, v, "#ff4079", 119, 0, 46, .24);
    voidCrystal(b, p, 0, 18, 0, h * 1.66);
    flash(b, part(t, .22, .55), p, 0, 14, -.13);
}
function shadowCards(b, t, p) {
    const h = lift(t, 0, .37);
    b.glow(0, 0, 115, 93, p[1], .87);
    for (const i of both) b.at(i * 36 * h, -i * 9, i * .35, h, h, () => {
        const c = i === 1 ? p : palettes.storm;
        for (let j = b.light ? 1 : 2; j >= 0; j--) b.alpha(1 - .36 * j, () => {
            b.at(i * 14 * j, -6 * j, -.06 * j, 1, 1, () => {
                b.p("M-33 -59 H33 V59 H-33Z", c[0], c[2], 2.4);
                b.p("M-23 -42 L15 -48 24 -19 10 -1 21 -6 -12 46 -6 13 -26 19Z", polish(b, c), c[2], 1.35);
                b.p("M16 -41 L-7 -1 7 -5 -13 31", null, white, 2.2);
            });
        });
    });
    slash(b, part(t, .18, .91), p, -.36, 9, .94, .62);
}
function lightningEdge(b, t, p) {
    const h = lift(t, 0, .33);
    b.glow(0, 0, 131, 117, p[1], .92);
    for (const i of both) {
        const v = part(t, .13 + .09 * i, .88 + .08 * i);
        const c = i === 1 ? palettes.iris : palettes.blood;
        b.at(0, i * (29 - 24 * h), i * (-1.58 + lift(v, 0, .43) * 1.04), h * .91, i * .86, () => {
            thunderblade(b, c);
            arcBolt(b, t, c, -76, 4, -.13, 181 * h, .69, i + 1);
        });
        slash(b, v, c, -.55 * i, 0, .97, i);
    }
    flash(b, part(t, .28, .59), p, 0, 0, -.51);
}
function flashGuard(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), u = part(t, .18, 1);
    b.glow(0, 0, 109, 111, m, .91);
    b.at(4, 0, .21, .62 * h, h, () => {
        b.p("M-44 -113 L16 -26 41 -49 55 36 26 13 0 79 -47 116 -12 10 -40 34Z", polish(b, p), l, 2.2);
        b.p("M-43 -112 L12 -20 -10 6 -39 100 1 12 39 -37", null, white, 2);
    });
    const reach = 112 * h;
    arcBolt(b, t, palettes.blood, -129, -26, .2, reach, .78);
    if (u) arcBolt(b, t, p, -15, 1, 2.59, 111 * ease(u), .7);
    b.sparks(u, -9, -7, l, 13, 121, 2.8, 2.5);
    flash(b, part(t, .15, .56), p, -15, 2, .22);
}

// 维特鲁姆 · 以墨线和半调点阵连接已有的劈击、肘击与战姿。点阵按行合并填色。
function inkHit(b, t, p, x, y, k) {
    if (t <= 0 || t >= 1) return;
    const h = (.3 + .7 * lift(t, 0, .31)) * k, r = 1 - t;
    b.at(x, y, .03, h, h, () => b.alpha(1 - t * t, () => {
        if (!b.light) {
            const c = b.c;
            c.beginPath();
            for (let i = -6; i <= 6; i++) for (let j = -5; j <= 5; j++) {
                const s = 3.5 - .073 * (i * i + j * j);
                if (s < .43) continue;
                c.moveTo(i * 16 + s, j * 16); c.arc(i * 16, j * 16, s, 0, tau);
            }
            c.fillStyle = p[1]; c.fill();
        }
        b.many(b.light ? 9 : 15, (j, a) => b.at(0, 0, a, 1, .93 - (j % 3) * .12, () => {
            b.p("M-11 -33 L0 -128 7 -51 17 -71 18 -15Z", j % 3 ? p[2] : p[3], "#111124", 2.6);
            b.p("M-3 -41 L0 -101 4 -51Z", white);
        }));
        b.star(0, 0, 51 * r, white, 1);
    }));
}
function joinedFists(b, t, p) {
    const h = lift(t, .03, .3), u = part(t, .19, 1);
    b.glow(0, 0, 106, 102, p[1], .89);
    inkHit(b, u, p, 0, 0, 1.05);
    for (const i of both) b.at(i * (67 - 28 * h + 14 * u), 4, 0, -i, 1, () => {
        b.p("M-83 -17 L-12 -29 4 23 -87 34Z", polish(b, p), "#160f28", 3);
        token(b, "fist", p, t, 0, 0, .83, 1.73);
    });
    b.star(0, -1, 21 * h, white, 1.9, -.13);
}
function shockTrail(b, t, p) {
    const h = lift(t, .03, .48), x = -90 + 156 * h;
    for (let i = 0; i < 3; i++) {
        const v = part(t, i * .08, .79 + .08 * i);
        pulseRing(b, v, i === 1 ? p[2] : white, 109 - i * 12, -60 + 53 * i, 0, .28);
    }
    ray(b, -130, 0, 0, x + 133, 23, p);
    for (let i = -2; i <= 2; i++) {
        const y = i * 17;
        b.line([-117, y, x - 4, y * .48], i % 2 ? p[2] : p[3], 1.73);
    }
    b.at(x, 0, 0, .69 + .31 * h, .63 + .37 * h, () => {
        b.p("M-47 -3 L-17 -23 1 -15 Q49 -22 42 1 Q34 16 1 14 L-51 31 -33 9Z", polish(b, p), "#181325", 3);
        b.p("M-43 -2 L5 -10 35 -6 -11 -1Z", white);
        b.star(36, 0, 17, white, 1.6);
    });
}
function sonicCharge(b, t, p, a) {
    b.glow(0, 0, 126, 95, p[1], .86);
    b.at(0, 0, a, 1, 1, () => shockTrail(b, t, p));
    b.sparks(part(t, .28, 1), 27, -14, p[3], 13, 98, a + PI, 3.1);
}
function invincibleBadge(b, t, p) {
    const h = lift(t, .04, .41);
    b.glow(0, -5, 117, 108, p[1], .91);
    debris(b, 1 - h, palettes.sun, 0, 0, 15, 119, 17);
    b.at(0, -6, 0, .55 + .45 * h, h, () => {
        mirror(b, () => {
            b.p("M0 -66 L27 -55 60 -59 87 -26 66 34 0 83Z", "#1766bd", "#111c32", 4);
            b.p("M0 -47 L31 -39 74 -48 94 -21 66 18 28 13 0 3Z", "#ffcc21", "#161634", 3);
            b.p("M9 -28 L70 -35 59 3 21 -3Z", "#e9faff", "#07122a", 3.6);
            b.p("M27 -21 L55 -24 35 -8Z", "#53afff");
            b.p("M0 22 L60 32 0 74Z", "#ffcd26", "#09132f", 3.1);
        });
        b.p("M-14 17 L0 10 14 17 9 60 0 68 -9 60Z", "#07152c");
        b.star(54, -34, 14, white);
    });
    pulseRing(b, part(t, .27, .9), "#ffda36", 118);
}
function hammerFists(b, t, p) {
    const h = lift(t, .09, .32), u = part(t, .24, 1);
    b.glow(0, 0, 115, 108, p[1], .93);
    inkHit(b, u, p, 0, 38, .84);
    for (const i of both) b.at(i * 33, -66 + 72 * h - 11 * u, -.19 * i, i, 1, () => {
        b.p("M-19 -78 H31 L24 0 -18 4Z", "#165eb8", "#100d2b", 3.5);
        b.p("M-21 -58 L26 -51 24 -24 -18 -33Z", p[2], "#100d2b", 2);
        token(b, "fist", p, t, 0, 0, .83, PI);
    });
    pulseRing(b, u, p[3], 121, 0, 55, .25);
    debris(b, u, p, 0, 34, 12, 86, 19);
    flash(b, part(t, .2, .49), p, 0, 45);
}
function chokeHold(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, .06, .37);
    b.glow(0, 0, 116, 106, m, .94);
    cardBack(b, palettes.ice, 0, 0, .19 - .28 * h, 1.72);
    for (const i of both) b.at(i * (81 - 23 * h), 8 * i, i * .18, i, 1, () => {
        b.p("M62 -34 L19 -41 -18 -27 -17 29 7 47 68 31Z", "#1160b5", "#101326", 3);
        for (let j = 0; j < 3; j++) b.at(0, 21 * (j - 1), .32 * (j - 1) * (1 - h), 1 - .11 * j, 1, () =>
            b.p("M19 -10 L-29 -12 Q-59 -11 -50 6 L-10 10 19 9Z", polish(b, p), "#101326", 2.6));
        b.p("M9 -26 Q-16 -66 -29 -49 L-11 -20 12 1Z", l, "#101326", 2.2);
    });
    flash(b, part(t, .27, .51), p);
}
function ironFist(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 119, 115, m, .91);
    b.at(0, 4, -.33 + h * .54, .71 + h * .29, .72 + h * .28, () => {
        b.p("M-44 -36 H41 L61 33 36 47 49 97 -39 97 -29 48 -52 12Z", polish(b, p), l, 2.5);
        b.p("M-48 40 H47 V66 H-48Z M-32 71 H33 L42 86 H-36Z", d, l, 1.5);
        for (let j = 0; j < 4; j++) {
            const v = lift(t, .034 * j, .32 + .036 * j);
            b.at(j * 24 - 38, -69 + 30 * v + 4 * abs(1 - j), .12 * (j - 2), 1, 1, () => {
                b.p("M-11 -25 L0 -31 11 -26 V12 L5 23 H-5 L-11 12Z", polish(b, p), d, 2);
                b.p("M-10 -12 H10 M-10 -6 H10 M-7 11 H7", null, l, 1.7);
                b.oval(0, -19, 4, 4, d, g, 1.3);
            });
        }
        b.at(-27, 9, -.48 * h, 1, 1, () => {
            b.p("M-27 -2 L-15 -17 33 -9 31 10 -9 27Z", polish(b, p), d, 2.4);
            b.oval(-9, 3, 7, 7, m, l, 1.8);
        });
        b.line([-31, 54, 34, 54], g, 4);
    });
    b.sparks(part(t, .23, .91), 11, -12, g, 15, 112);
}
function seatExchange(b, t, p, a) {
    const h = lift(t, .02, .79);
    b.glow(0, 0, 114, 96, p[1], .89);
    b.at(0, 0, a, 1, 1, () => {
        for (const i of both) b.at(0, 0, 0, i, i, () => {
            const c = i > 0 ? p : palettes.ruby;
            const x = -88 + 183 * h, y = -38 + 16 * sin(h * PI);
            b.p("M-123 -34 Q-21 -68 107 -28 Q-31 -50 -123 -34Z", c[2]);
            ray(b, -133, y, 0, x + 135, 14, c);
            b.at(x, y, 0, 1, 1, () => {
                b.p("M-49 -22 L23 0 -49 22 -21 0Z", c[1], c[2], 2.1);
                b.oval(-8, 0, 11, 43, null, white, 1.6, 0, -1.52, 1.52);
                b.star(12, 0, 13, white);
            });
        });
    });
}
function regentGuard(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .47);
    b.glow(0, 0, 118, 112, m, .95);
    for (const i of both) b.at(33 * i * (1 - h), 0, 0, i, 1, () => {
        b.p("M0 -42 L36 -77 75 -62 99 -12 62 7 42 65 0 87Z", polish(b, p), d, 3.4);
        b.p("M0 -28 L25 -48 79 -40 53 -22 33 34 0 61Z", "#f1f5ff", d, 2.3);
        b.p("M17 56 L53 23 49 47 12 76Z", "#b92537", d, 2.2);
        b.p("M52 -60 L78 -39 96 -14", null, white, 2.8);
    });
    b.oval(0, 0, 34, 34, "#f1f4ff", d, 3);
    b.oval(0, 0, 28, 28, null, "#cc2537", 3.8);
    b.p("M-25 -10 L0 14 25 -10 M-21 9 L0 -13 21 9", null, "#cc2537", 4);
    b.star(-23, -19, 12, white);
}

// 赵云 · 银龙的颈、身、尾沿同一曲线运动，四个花色绕护心镜转动。
function dragonSoul(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .44), a = 1.7 * h + t * .56 - 2.89;
    b.glow(0, 0, 121, 114, m, .91);
    b.at(0, 0, a, h, h, () => {
        b.p("M0 -81 C108 -98 115 70 7 79 C-62 85 -96 26 -68 -11 Q-77 57 3 50 C64 42 57 -31 13 -28Z", polish(b, p), l, 2.1);
        b.p("M8 -73 C125 -60 81 73 -7 69 Q89 41 37 -38Z M-1 51 Q-45 57 -71 17 Q-62 57 -7 65Z", g);
        for (let j = 0; j < 8; j++) b.at(0, 0, .66 + j * .31, 1, 1, () =>
            b.p("M-9 -80 L12 -95 7 -76 1 -54Z", l, m, 1.3));
        b.at(-15, -44, -.4, -.81, .81, () => dragonJaw(b, p, .33));
    });
    for (let i = 0; i < 4; i++) {
        const z = .47 * t + i * 1.57;
        b.at(105 * cos(z), 103 * sin(z), 0, h * .62, h * .62, () => b.p(suits[i], i % 2 ? d : "#ff3456", l, 2));
    }
    b.oval(0, 0, 21, 21, d, g, 2.2);
    b.star(0, 0, 21, white);
    b.sparks(part(t, .31, 1), 0, 0, g, 14, 107);
}
function silverSpear(b, p, t) {
    const [d, m, l, g] = p;
    b.p("M-4 -23 H4 L3 121 H-3Z", polish(b, p), g, 1.4);
    b.p("M0 -122 Q10 -74 21 -60 L0 -23 -21 -60 Q-8 -80 0 -122Z", polish(b, p), l, 1.8);
    b.p("M0 -118 L0 -38 -13 -58Z", white);
    b.p("M-27 -50 L0 -36 27 -50 14 -26 0 -17 -14 -26Z", polish(b, palettes.brass), white, 1);
    b.at(0, -22, .29 * sin(t * 8), 1, 1, () => {
        b.p("M0 -4 Q21 -30 58 15 Q76 40 86 25 Q70 60 36 22 Q48 43 72 49 Q48 58 25 29 L34 49 Q22 41 10 19Z", "#bd1a3a", "#ffb2a0", 1.15);
        b.p("M3 -2 Q34 -8 50 20 Q25 -3 3 2Z", "#ffd9ac");
    });
    b.star(-4, -57, 9, white, 1.5);
}
function lastStand(b, t, p) {
    const h = lift(t, .08, .46), u = part(t, .18, 1);
    b.glow(0, -2, 97, 127, p[1], .89);
    for (const i of both) b.at(0, 0, .68 * i - .13, .78 * h, .73, () =>
        b.alpha(.69, () => silverSpear(b, palettes.silver, t)));
    b.at(0, 37 * (1 - h), .18 - .33 * h, 1, .92, () => silverSpear(b, p, t));
    b.sparks(u, 1, 42, p[3], 17, 106, -1.57, 3, -28);
    pulseRing(b, u, p[2], 97, 0, 66, .31);
}
function crimsonLoyalty(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .05, .79);
    b.glow(0, 0, 108, 105, m, .92);
    for (const i of both) b.at(i * (1 - h) * 48, 0, 0, i, 1, () => {
        b.p("M0 -61 A61 61 0 0 1 0 61Z", polish(b, palettes.steel), g, 1.6);
        b.p("M0 -49 Q71 0 0 49Z", m, g, 1.8);
        b.p("M0 -27 L24 -51 7 -35 17 -9 4 8Z", d);
    });
    b.oval(0, 0, 31, 31, b.rad(-5, -3, 40, white, "#ff4424", "#ae192c", d), g, 2);
    b.p("M-126 25 Q-100 -51 -26 20 C-2 55 37 56 66 8 Q87 -26 120 -14 Q89 -32 62 -9 C22 36 27 39 -25 3 Q-106 -73 -126 25Z", "#e2213c", g, 1.3);
    cardBack(b, palettes.brass, -90 + 180 * v, -22 + sin(v * 3.14) * 41, .57 - v, .68);
    b.star(-12, -13, 12, white);
}
function straightSword(b, p) {
    const [d, m, l, g] = p;
    b.p("M0 -118 L10 -84 9 40 H-9 L-10 -84Z", polish(b, p), l, 1.7);
    b.p("M0 -113 L0 35 -6 30 -8 -78Z", white);
    b.p("M-4 44 H4 V96 H-4Z M-31 50 L-16 32 0 26 17 32 31 50 9 43 0 52 -9 43Z M-10 88 H10 L0 104Z", polish(b, palettes.brass), g, 1.5);
    for (let j = 0; j < 4; j++) b.line([-5, 54 + 7 * j, 5, 59 + 7 * j], m, 2.1);
    kite(b, 0, 39, 9, m, g);
}
function azureSteel(b, t, p, a) {
    const h = lift(t, 0, .44), v = part(t, .22, 1);
    b.glow(0, -3, 106, 109, p[1], .86);
    b.at(0, 0, a + 1.57 - .76 * (1 - h), h, .83 + .17 * h, () => {
        straightSword(b, p);
        b.alpha(1 - h, () => b.at(0, -34 * h, 0, 1, 1, () =>
            b.p("M-13 25 L-11 -114 0 -126 11 -114 13 25Z", p[0], p[3], 2.2)));
        b.star(-4, 2 - h * 92, 19, white, 2.1);
    });
    b.at(0, 0, a, 1, 1, () => pulseRing(b, v, p[2], 104, 0, 0, .26));
    debris(b, v, palettes.steel, 0, 0, 11, 116);
}
function pierceNight(b, t, p, a) {
    const [d, m, l, g] = p, h = lift(t, .06, .44), v = part(t, .23, 1);
    b.glow(0, 0, 116, 126, "#2d2687", .87);
    b.at(0, 0, a, 1, 1, () => {
        for (const i of both) b.at(0, 49 * i * v, 0, i, i, () => {
            b.p("M-91 1 Q-67 117 7 86 Q80 77 92 2 L43 10 12 0 -19 11 -47 -4Z", "#171240", l, 1.1);
            for (let j = 0; j < 5; j++) b.star(j * 26 - 58, 38 + 13 * cos(j * 5), j % 2 ? 4 : 7, white);
        });
        b.at(-26 + 42 * h, 0, 0, h, 1, () => {
            b.p("M-141 -3 L-38 -8 11 -38 -7 -14 103 0 -7 14 11 38 -38 8 -141 3Z", polish(b, p), l, 1.8);
            b.p("M-60 0 L-7 -7 101 0 -7 7Z", white);
            b.star(76, 0, 27, white, 1.46);
        });
    });
    b.sparks(v, 0, 0, l, 18, 130, a, 3.1);
    flash(b, part(t, .23, .49), p, 0, 0, a);
}
function imperialSpark(b, t, p) {
    const h = lift(t, .04, .48);
    b.glow(0, 0, 98, 113, p[1], .95);
    b.at(0, 0, .42, 1, 1, () => {
        for (let j = 0; j < 5; j++) {
            const k = lift(t, j * .036, .32 + j * .035);
            for (const i of both) b.at(0, 43 - 21 * j, 0, i * k * (1 - .12 * j), k, () => {
                b.p("M0 22 L18 -2 80 -36 63 1 41 3 46 -4Z", polish(b, p), p[3], 1.3);
                b.p("M7 15 L72 -27 44 -3Z", p[2]);
            });
        }
        flameTongue(b, t, p, 0, 3, 0, .82, 1.22 * h);
        b.line([0, 85, 0, -56], white, 2);
        b.star(0, 13, 24, white, 1.64);
    });
    b.sparks(part(t, .2, 1), 0, 8, p[2], 18, 116, -1.57, 4.1, -30);
}

// 神郭嘉 · 扇、简、棋台和浑天仪。棋局和牌背只作纹样，不表示暗牌内容。
function divineMantle(b, t, p) {
    const h = lift(t, 0, .46);
    b.glow(0, 0, 106, 115, p[2], .78);
    for (let j = -3; j <= 3; j++) b.at(0, 33, .34 * j * h, 1, 1, () => {
        b.at(0, -49, 0, .76, .97, () => token(b, "feather", j % 2 ? palettes.brass : palettes.silver, t, 0, 0, .81, -.48 + .33 * lift(t, .24, 1)));
    });
    b.at(0, 25 - 18 * h, 0, h, h, () => {
        b.p("M-42 0 L0 -24 42 0 24 49 0 73 -24 49Z", polish(b, p), p[2], 2);
        b.p("M-32 4 L0 41 32 4 21 43 0 61 -21 43Z", p[0], p[3], 1.8);
        kite(b, 0, 7, 18, p[1], p[2]);
        b.star(0, 7, 13, white);
    });
    b.sparks(part(t, .27, 1), 0, 19, p[2], 13, 119, -1.57, 4, -18);
}
function counsel(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .09, .63);
    b.glow(0, 0, 111, 116, m, .87);
    b.at(0, 6, -.17, h, 1, () => {
        for (let j = -4; j <= 4; j++) b.at(17 * j, -7 * cos(j), 0, 1, 1, () => {
            b.p("M-7 -61 H7 V61 H-7Z", j % 2 ? m : d, g, 1.3);
            b.p("M-4 -29 H5 L-4 -20 M-3 -9 V11 M-4 -4 H4 M-4 23 L5 16 1 31", null, l, 1.7);
        });
        for (const i of both) b.line([-77, i * 43, 77, i * 43], g, 3.6);
    });
    b.at(-52 + 99 * v, 7 + 39 * v, .61 + .26 * v, 1, 1, () => {
        b.p("M-6 -118 H6 V-18 H-6Z", polish(b, palettes.brass), g, 1.4);
        b.p("M-8 -27 H8 Q14 -9 0 12 Q-15 -6 -8 -27Z", white, d, 2);
        b.p("M-9 -12 L7 -7 0 13Z", d);
    });
    slash(b, part(t, .04, .86), p, .34, 33, .73, .58);
}
function tacticalBoard(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), v = lift(t, .17, .56);
    b.glow(0, 0, 128, 86, m, .92);
    b.at(0, 6, -.07, h, .68 * h, () => {
        b.p("M-83 -94 H83 L121 96 -121 96Z", d, g, 2.6);
        for (let i = -3; i <= 3; i++) {
            b.line([25 * i, -88, 37 * i, 88], l + "ae", 1);
            b.line([-96 - 5 * i, i * 28, 96 + 5 * i, i * 28], l + "ae", 1);
        }
    });
    const stones = [-61, 10, -34, 29, 20, -34, 49, -17, -7, 8, -36, -12, 30, 24];
    for (let i = 0; i < stones.length; i += 2) {
        const k = lift(t, i * .016, .28 + i * .018), x = stones[i] * h, y = stones[i + 1] - 77 * (1 - k);
        b.oval(x, y + 4, 13 * k, 10 * k, d);
        b.oval(x, y, 13 * k, 10 * k, b.rad(x - 4, y - 5, 17, white, i % 4 ? l : m, i % 4 ? m : d), i % 4 ? l : g, 1);
    }
    b.star(30, 23, 13 * v, g);
    pulseRing(b, part(t, .37, .98), g, 67, 30, 23, .58, -.08);
}
function holdSky(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .54);
    b.glow(0, -13, 111, 119, m, .95);
    b.oval(0, -7, 79 * h, 79 * h, d + "96", g, 2.4);
    for (let i = 0; i < 3; i++) {
        const a = t * .91 + PI * i / 3;
        b.oval(0, -7, 106 * h, 39 * h, null, i === 1 ? g : l, 2, a);
        b.star(106 * h * cos(a), -7 + 106 * h * sin(a), 11, g);
    }
    for (let j = -1; j <= 1; j++) cardBack(b, p, j * 32 * h, -10 + abs(j) * 8, j * .28, .78 * h);
    b.p("M-68 89 Q-32 88 -11 69 H11 Q32 88 68 89 L72 101 H-72Z", polish(b, p), g, 2);
    b.star(0, -11, 17, white);
}
function goldenStar(b, p, t, k) {
    b.at(0, 0, .19 * sin(t * 8), k, k, () => {
        b.p("M0 -66 L19 -22 66 -22 31 11 43 60 0 35 -43 60 -31 11 -66 -22 -19 -22Z", polish(b, p), p[3], 2.1);
        b.p("M0 0 L0 -66 19 -22Z M0 0 L66 -22 31 11Z M0 0 L43 60 0 35Z M0 0 L-43 60 -31 11Z M0 0 L-66 -22 -19 -22Z", p[2]);
    });
}
function traitorGaze(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, -8, 101, 108, m, .91);
    cardBack(b, p, 0, 3, .14, 2.15 * h, .54 + .46 * cos(7 * t) ** 2);
    b.at(0, -16, .17, h, h, () => {
        b.p("M-96 -13 Q-27 -59 42 -35 L94 0 Q-25 74 -96 -13Z", white, d, 3);
        b.oval(0, -3, 41, 42, "#100e1b");
        goldenStar(b, p, t, .43);
    });
    b.p("M-48 49 Q-1 66 46 41 Q9 91 -48 49Z", d, l, 1.9);
    b.p("M-35 54 L-18 79 -17 57Z M29 50 L22 75 11 53Z", white);
}
function elbowAlly(b, t, p) {
    const h = lift(t, .05, .32), v = part(t, .19, 1);
    b.glow(0, 0, 121, 100, p[1], .96);
    inkHit(b, v, p, 0, 0, .94);
    for (const i of both) b.at(i * (24 - 19 * h), i * 9, .31 * i, i, 1, () => {
        b.p("M101 -69 L122 -33 58 1 92 38 64 59 4 19 -2 -6Z", polish(b, p), "#271333", 3);
        b.p("M57 -39 L87 -7 61 9 76 24 55 36 17 12 27 -9Z", p[0], p[2], 1.5);
    });
    goldenStar(b, p, t, .5 * h);
    flash(b, part(t, .21, .65), p);
}

// 两版沧岚 · 浪尖、水滴和倒影共用水面坐标。水纹变宽时降低波高。
function foam(b, t, p, x, y, a, n = 14) {
    for (let i = 0; i < n; i += b.light ? 2 : 1) {
        const v = part(t, (i % 4) * .046, .7 + .27 * (i * .37 % 1));
        if (!v || v === 1) continue;
        const z = a + .77 * sin(31 * i), r = (52 + 46 * (i * .47 % 1)) * v;
        const w = (1 - v) * (2.3 + i % 3);
        b.oval(x + r * cos(z), y + r * sin(z) + 67 * v * v, w, w * (1.17 + .3 * cos(3 * z)), p[2], white, .92);
    }
}
function swell(b, t, p, x, y, w, h, a) {
    const [d, m, l, g] = p;
    b.at(x, y, a, w, h, () => {
        b.p("M-87 29 C-19 25 -43 -44 21 -42 Q55 -40 56 -2 Q19 -36 19 -2 Q21 16 72 21 Q31 52 -87 29Z", b.grad(0, -46, 0, 45, l, m, d), l, 1.4);
        b.p("M-75 27 Q-38 16 -21 -19 Q-12 -42 12 -41 C-7 -24 0 9 -36 24 Q-19 8 -16 -13 Q-44 27 -75 27Z", l);
        b.at(28, -27, t * .37 - .22, 1, 1, () => {
            b.p("M-50 7 Q-27 -14 -22 -22 L-17 -18 Q-4 -29 8 -16 Q21 -16 26 -5 L33 16 20 8 22 20 12 12 10 18 Q-2 1 -15 17 Q-7 -13 -37 12 L-29 -6Z", white);
            b.p("M-29 -6 Q0 -27 24 2 Q-4 -17 -29 -6Z", l);
        });
        b.p("M-46 31 C-8 23 4 26 43 16 Q18 35 -46 31Z M-30 14 Q-3 -23 7 -23 Q-6 8 -30 14Z", g);
    });
}
function rippleStep(b, t, p) {
    const h = lift(t, 0, .49);
    b.glow(0, 16, 118, 102, p[1], .86);
    for (let i = 0; i < 2; i++) {
        const v = part(t, i * .18, .78 + i * .19), x = i ? 39 : -39, y = i ? -29 : 36;
        const k = lift(v, 0, .41);
        pulseRing(b, v, p[2], 79, x, y, .38, -.26);
        b.oval(x, y, 47 * k, 14 * k, p[0] + "92", p[3], 1.4, -.21);
        swell(b, v, p, x, y - 17, .71 * k, .67 * k, -.22);
        foam(b, v, p, x + 21, y - 7, -.95, 9);
    }
    b.arc(0, 7, 114, 19, -.32, 4.62 * h, 2.4, white, -.72);
}
function mistGuard(b, t, p) {
    const h = lift(t), v = lift(t, .07, .5);
    b.glow(0, -5, 107, 110, p[1], .93);
    b.at(0, 0, 0, h, v, () => {
        b.p("M0 -88 L67 -47 51 21 0 86 -51 21 -67 -47Z", b.grad(-38, -51, 32, 50, p[2], p[1] + "9a", p[0]), p[2], 2);
        b.p("M-52 -38 L0 -69 52 -38 0 56Z M-46 -36 L0 -21 46 -36", null, p[3], 1.65);
        kite(b, 0, -14, 24, p[0], white);
    });
    for (let j = 0; j < 3; j++) {
        const k = t * 5 + 2.094 * j, r = 97 - j * 8;
        b.arc(0, 22 - 15 * j, r, 33, k - 3.7, k, 4 - .48 * j, j ? p[2] : white, -.35);
    }
    foam(b, t, p, 40, -15, -1.33);
}
function oceanDepth(b, t, p) {
    const [d, m, l, g] = p, h = lift(t);
    b.glow(0, 0, 120, 119, m, .87);
    b.oval(0, 0, 83 * h, 83 * h, b.rad(0, 0, 84, m, d, "#004380a8"), l, 1.3);
    for (const i of both) b.at(0, 0, t * 2.68 + 1.5 * h, i * h, i * h, () => {
        b.p("M-51 -32 Q-31 -86 38 -52 C62 -40 58 -19 90 -27 Q89 -6 61 -8 Q63 14 45 17 C51 -14 27 -19 -5 -20 Q-34 -18 -51 -32Z", i > 0 ? polish(b, p) : polish(b, palettes.pearl), l, 1.45);
        b.p("M-27 -49 Q-1 -83 28 -64 L10 -49 M2 -22 Q11 2 29 -4 L19 -23", l);
        b.oval(-31, -37, 4, 4, d, white, 1.6);
        b.p("M-17 -50 Q-6 -35 -18 -23 M-5 -41 Q30 -48 43 -25", null, g, 1.44);
    });
    const r = 15 + 8 * beat(t, .23, .89);
    b.oval(0, 0, r, r, b.rad(-6, -7, r * 1.3, white, l, m), l, 1.4);
    b.star(-7, -5, 14, white);
    foam(b, t, p, -4, -43, -1.57, 10);
}
function riverBank(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .5);
    b.glow(0, 0, 120, 126, m, .87);
    ridges(b, p, t, -8);
    for (let j = 0; j < 8; j++) {
        const a = -2.82 + .36 * j;
        const v = lift(t, .021 * j, .29 + j * .03);
        cardBack(b, p, cos(a) * 94, 39 + sin(a) * 112 * v, a + 1.57, .59 * v);
    }
    swell(b, t, p, -21, 36, 1.18, .83 * h, .06);
    swell(b, t, p, 43, 53, -.76, h * .72, -.05);
    pulseRing(b, part(t, .17, .98), l, 122, 0, 65, .21);
}
function seaSphere(b, t, p) {
    const [d, m, l, g] = p, h = lift(t, 0, .37), a = .42 + 3.31 * lift(t, .03, .79);
    b.glow(0, 0, 119, 113, m, .91);
    b.oval(0, 0, 67 * h, 67 * h, b.rad(-7, -9, 78, d, m, l), l, 2);
    b.oval(0, 0, 113 * h, 39 * h, null, l, 2, -.27);
    for (const i of both) {
        const x = 79 * i * cos(a) * h, y = 42 * i * sin(a) - .23 * x;
        cardBack(b, i > 0 ? p : palettes.ocean, x, y, x / 115, h * (.97 + .18 * i * sin(a)), .81 + .18 * i * sin(a));
    }
    b.p("M-59 -17 Q-49 -55 -1 -62 Q-43 -42 -59 -17Z", white);
    b.star(-45, -39, 11, white);
    foam(b, t, p, 39, 31, -.79);
}
function moonTear(b, t, p) {
    const [d, m, l, g] = p, h = lift(t), u = part(t, .22, 1);
    b.glow(0, -16, 117, 113, m, .95);
    b.oval(0, -37, 57 * h, 57 * h, b.rad(-14, -56, 84, white, g, l), white, 1.55);
    for (let j = 0; j < 9; j++) {
        const x = 12 * sin(11 * t + .78 * j) * ease(u), y = 23 + j * 8, r = 57 - .61 * j * j;
        b.line([-r + x, y, r + x, y], j % 2 ? l : g, 6 - 4 * u);
    }
    b.at(0, -95 + h * 109, 0, .6 + .4 * u, 1 - .62 * u, () => {
        b.p("M0 -63 C-4 -26 -32 -8 -26 10 Q-1 43 25 11 Q34 -1 0 -63Z", polish(b, p), white, 1.6);
        b.star(-11, 3, 12, white);
    });
    pulseRing(b, u, l, 118, 0, 26, .21);
    pulseRing(b, part(t, .32, 1), white, 88, 0, 37, .27);
    foam(b, u, p, 0, 36, -1.57);
}
function torrentialBlades(b, t, p) {
    const h = lift(t);
    b.glow(0, 0, 123, 127, p[1], .95);
    for (const i of both) swell(b, t, p, i * 39, 44, -.92 * i, h, i * .18);
    for (let j = -2; j <= 2; j++) {
        const u = part(t, .07 + .06 * abs(j), .75 + .07 * abs(j));
        const v = lift(u, 0, .52), w = 1 - part(u, .59, 1);
        b.at(j * 36, 54 - (104 - abs(j) * 15) * v - 22 * u, .24 * j, w * v, (1 - .18 * abs(j)) * v, () => {
            b.p("M0 -72 C-5 -37 -20 -13 -9 16 L0 76 12 10 Q18 -10 0 -72Z", polish(b, p), p[2], 1.75);
            b.p("M0 -69 L-2 23 -11 -7Z M0 -5 L5 -19 2 -38Z", white);
            b.star(-3, -34, 11, white);
        });
    }
    foam(b, part(t, .09, .93), p, 0, 24, -1.57, 19);
}

// 缠流子 · 线束的端点跟随衣领和剪刃。换装时保留黑红、白金两层。
function restartFiber(b, t, p) {
    const h = lift(t, 0, .36), kick = beat(t, .21, .51) + beat(t, .52, .85);
    const k = (2.16 + .68 * kick) * h;
    b.glow(0, 0, 120, 102, p[1], .9);
    b.at(0, 4, 0, k, k, () => {
        b.p(suits[0], b.rad(-5, -6, 23, white, p[2], p[1], p[0]), p[3], .95);
        b.p("M-13 -8 Q-10 -15 -4 -12 Q-10 -12 -13 -6Z", white);
    });
    mirror(b, () => {
        for (let i = -2; i <= 2; i++) {
            const y = 21 * i, x = 53 * (1 - h), q = (1 - h) * 34 * sin(t * 13 + i);
            b.line([126, y, 87, y * .66, 58, y * .23 + q, x, i * 2], i ? p[2] : white, i ? 2 : 3.5);
        }
    });
    const u = part(t, .15, .82);
    b.line([-112, 1, -44, 1, -29, -12 * kick, -17, 10 * kick, -3, -54 * kick, 10, 42 * kick, 20, -9 * kick, 29, 1, 108, 1], white, 3.5);
    pulseRing(b, u, p[2], 122);
    b.star(212 * u - 106, 1, 13, p[3], 1.7);
}
function livingCollar(b, t, p) {
    const h = lift(t), u = lift(t, .14, .55), v = beat(t, .26, .77);
    b.glow(0, 6, 132, 98, p[1], .86);
    for (const i of both) {
        b.at(i * 34 * (1 - h), 6, i * .34 * (h - 1), i * (.65 + .35 * h), h, () => {
            b.p("M0 4 Q69 -24 110 -81 L81 -8 46 9 58 14 10 33 0 59Z", b.grad(0,-59,0,64,"#45507a","#090e20","#43102a"), "#ff163b", 4);
            b.p("M7 9 L95 -57 75 -8 49 -1 58 -15 25 10Z", "#ed0727");
            b.p("M40 -8 L94 -52 70 -16 47 -6 64 -24Z", i > 0 ? p[3] : "#292d4d");
            b.p("M0 37 L56 23 78 11 15 40 3 87Z", p[2]);
            b.star(31 + 45 * u, -5 - 23 * u, (10 + 16 * v) * h, i > 0 ? p[3] : p[2], 1.4, -.2);
        });
    }
    b.at(0, 22, 0, h, h, () => b.p("M-15 -12 H15 L10 11 0 25 -10 11Z", "#101431", p[2], 2.7));
    flash(b, part(t, .19, .66), p, 0, 15, -.11);
}
function jetWings(b, t, p) {
    const h = lift(t, 0, .29), y = 33 - 57 * h - 31 * t * t;
    b.at(0, y, .34, 1, 1, () => {
        mirror(b, () => {
            ray(b, 7, 140, -1.42, 113 * h, 10 + 4 * sin(t * 29), p);
            b.at(18, 19, .56 * (h - 1), h, .87, () => {
                b.p("M-17 -27 L24 -83 20 -26 100 -66 63 -5 28 9 61 10 7 20 -10 13Z", polish(b,palettes.silver), "#080921", 3);
                b.p("M-10 9 L16 -19 90 -57 49 -18Z", "#131632", p[2], 2.8);
                b.p("M-7 13 L17 5 14 17 -7 24Z", white, p[2], 2.5);
            });
        });
        b.p("M0 -68 L14 -3 0 24 -14 -3Z", polish(b,p), p[2], 2);
        b.star(0, -37, 13, white, 1.8);
    });
    pulseRing(b, part(t, .13, .65), p[2], 111, -5, 32, .3, .33);
    b.sparks(part(t, .12, 1), 0, -15, p[2], 15, 110, 1.87, .97);
}
function brokenBeat(b, t, p) {
    const h = lift(t, 0, .21), u = part(t, .19, .86), x = -113 + 226 * u;
    b.glow(0, 0, 122, 97, p[1], .85);
    for (let i = -4; i <= 4; i++) {
        const y = (i % 2 ? 1 : -1) * (12 + 27 * sin(10 * t + i) ** 2);
        const s = h * (1 - .71 * abs(i) / 4), dx = 25 * i, lit = abs(x - dx) < 23;
        b.at(dx, y * .43, -.2, s, s, () => {
            b.p("M-7 -37 L6 -43 7 35 -7 45Z", lit ? white : p[0], p[2], 2);
            b.p("M-6 -15 L6 -21 6 -11 -6 -5Z M-6 22 L6 16 6 26 -6 32Z", p[1]);
        });
    }
    const kink = 13 * sin(u * 9);
    b.line([-119, 4, -73, 4, -55, -19, -27, 9, -5, -56 - kink, 13, 50 + kink, 39, -8, 54, 4, 120, 4], white, 3);
    b.star(x, 4, (21 + 21 * sin(PI * u)) * h, p[2], 1.65, .11);
    b.star(x, 4, 23 * h, white, 1.9, .11);
    if (!b.light) for (const i of both) b.star(i * 65, -57 * i, h * 17, p[2], 1.6);
}
function swapRaiment(b, t, p) {
    const u = lift(t, .13, .75), h = lift(t, 0, .41);
    b.glow(0, 0, 139, 123, p[2], .73);
    mirror(b, () => {
        b.at(0, 0, 0, h, 1, () => {
            b.p("M0 -53 L31 -70 88 -84 59 -16 34 1 56 86 10 54 0 74Z", b.grad(-4,0,56,0,white,"#ffecd8",p[2],p[1]), "#ae1932", 3);
            b.p("M0 -31 Q65 -56 88 -93 L83 -56 17 -18 8 32Z M12 47 L42 4 35 45 65 86Z", "#ac1328", p[3], 1.7);
            b.at(78 * u, 0, .68 * u, 1 - .79 * u, 1, () => {
                b.p("M0 -53 L39 -71 91 -94 61 -24 30 0 63 92 0 66Z", "#14122f", "#ff2346", 2);
                b.p("M0 -33 L77 -73 48 -31 3 -15Z", "#ec1040");
            });
        });
    });
    b.star(0, 78 - 146 * u, 33 * h, p[3], 1.32, .25);
    b.sparks(part(t, .22, 1), 0, -12, p[3], 19, 132, 0, tau, -15);
}

function berserkJaw(b, t, p) {
    const h = lift(t, 0, .22), v = beat(t, .05, .54) + .3 * beat(t, .57, .93);
    b.glow(0, 12, 118, 118, p[2], .93);
    b.at(0, -11, -.16, h, h, () => {
        b.p("M-128 -33 L-68 -27 -101 -72 -30 -39 -51 -89 9 -50 45 -93 37 -54 114 -81 78 -39 124 -51 79 5 0 49 -87 2Z", "#0e0b1b", p[2], 3);
        b.p("M-77 -23 Q-8 -59 72 -30 Q-9 30 -77 -23Z", p[2], p[1], 3);
        b.oval(0, -23, 21, 19, b.rad(0,-23,20,p[3],p[2],p[1]), white, 2.6);
        b.oval(0, -23, 4 + 7 * v, 17, p[0]);
        b.star(9, -32, 10, white);
        for (const s of both) b.at(0, 49 + s * 18 * v, 0, 1, s, () => {
            b.p("M-95 -32 Q0 12 95 -32 L61 18 0 44 -61 18Z", "#120d1f", p[2], 2.7);
            for (let i = -3; i <= 3; i++) {
                const x = 22 * i + s * 5, y = -x * x / 350;
                b.line([x - 9, y + 11, x, y - (i % 2 ? 13 : 22), x + 10, y + 11], p[1], 1.7, white);
            }
        });
    });
    debris(b, part(t, .39, .95), p, 0, 29, 14, 103, 16);
}
function stitchWounds(b, t, p) {
    const h = lift(t), u = lift(t, .1, .68);
    for (let i = -1; i <= 1; i++) {
        const x = i * (72 - 20 * u), y = i ? 5 : -14;
        cardBack(b, p, x, y, i * .18 * h, 1.24 * h);
        b.line([x - 19, y - 2, x + 8, y - 12, x - 7, y + 12, x + 17, y + 2], p[2], 6);
    }
    for (const i of both) {
        const c = b.c;
        c.beginPath(); c.moveTo(-118, i * 46);
        for (let j = 0; j < 8; j++) {
            const f = lift(t, j * .045, .3 + j * .048);
            c.lineTo(-97 + j * 28, i * (j % 2 ? 1 : -1) * (17 + 42 * (1 - f)));
        }
        c.lineTo(118, -i * 42);
        c.strokeStyle = i > 0 ? white : p[2]; c.lineWidth = 3; c.stroke();
    }
    b.star(-111 + 222 * u, 1, 21, white, 1.47, .6);
    pulseRing(b, part(t, .34, .92), p[2], 105, 0, 0, .69);
}
function halfShears(b, p) {
    b.p("M0 -126 L18 -47 13 -4 3 23 26 59 26 87 Q12 119 -19 99 Q-39 79 -21 53 L-9 22 -11 -32Z", polish(b,p), p[2], 2);
    b.p("M0 -124 L5 -44 -4 -3 -2 -35Z M-5 30 Q-38 91 -6 99 Q-30 82 -5 30Z", white);
    b.oval(0, 74, 15, 22, "#160720", p[2], 2.6, .19);
    b.p("M-14 40 L9 36 -9 49Z M-2 -5 L15 -23 12 -3Z", p[0]);
    b.oval(0, 15, 7, 7, p[0], p[3], 2.5);
}
function scissorFlash(b, t, p) {
    const h = lift(t, 0, .41), u = lift(t, .21, .72);
    for (const i of both) b.at(13 * i * u, i * (3 + 31 * u), -.35 + .24 * i * u, 1, i, () => {
        b.p("M-64 0 H64 L47 31 0 61 -47 31Z", polish(b,palettes.silver), "#d5f5ff", 1.8);
        b.p("M-64 0 H64 L43 7 H-43Z", white);
    });
    b.at(-35 + 65 * h, 21 - 28 * h, -.25 + 1.56 * h, .96, .96, () => halfShears(b,p));
    slash(b, part(t, .12, .78), p, -.14);
    debris(b, part(t, .21, 1), palettes.steel);
}
function crossedShears(b, t, p) {
    const h = lift(t, 0, .4), u = beat(t, .23, .77);
    b.glow(0, 0, 118, 116, p[2], .78);
    for (const i of both) {
        const a = i * (1.39 - .91 * h + .37 * u);
        const q = i < 0 ? palettes.iris : palettes.ruby;
        b.at(3 * i * (1 - h), 1, a, i, .93, () => {
            b.at(0, -15, 0, 1, 1, () => halfShears(b,q));
            b.arc(0, 0, 121, 121, -1.57, -1.57 + .64 + .41 * h, 4, q[2]);
        });
    }
    b.oval(0, 0, 7, 7, p[0], white, 2);
    b.sparks(part(t, .26, 1), 0, 0, "#ffdf7d", 19, 124, -1.57, 2.3);
    flash(b, part(t, .24, .66), p);
}
function extractThread(b, t, p) {
    const h = lift(t), u = lift(t, .11, .75);
    for (const i of both) {
        const s = i < 0 ? h : u;
        b.at(71 * h * i, i * 11, .15 * i, s, s, () => {
            b.p("M-20 -53 L-49 -36 -34 -5 -24 -15 -29 44 0 54 29 44 24 -15 34 -5 49 -36 20 -53 Q0 -13 -20 -53Z", i < 0 ? polish(b,palettes.steel) : p[0], p[2], 2.1);
            b.p("M-20 -15 L0 6 20 -15 M-25 22 L0 35 25 22", null, white, 2.6);
        });
    }
    for (let j = -3; j <= 3; j++) {
        const c = b.c, y = 10 * j + sin(13 * t + j) * 17;
        c.beginPath(); c.moveTo(-66, -6 + 9 * j);
        c.bezierCurveTo(-36, 58 - y, 26, -56 + y * 1.2, -35 + 105 * u, 14 + j * 8);
        c.strokeStyle = j === 0 ? white : j % 2 ? p[2] : p[3]; c.lineWidth = j ? 1.8 : 3; c.stroke();
    }
    b.star(-58 + 132 * u, 19 - 12 * u, 18, white, 1.2);
}
function vitalDrop(b, t, p) {
    const u = part(t, 0, .49), h = lift(t, .37, .88), y = -62 + 77 * u * u - 35 * h;
    b.glow(0, y, 98, 112, p[2], .9);
    b.at(0, y, .05, .57 + .48 * u, 1.11 - .38 * beat(t, .34, .61), () => {
        b.p("M0 -76 C-13 -33 -61 -7 -44 30 A47 47 0 0 0 44 30 C61 -7 13 -33 0 -76Z", b.rad(-9,5,56,p[2],p[1],p[0]), p[2], 3);
        b.p("M-8 -35 Q-50 1 -31 33 Q-36 5 -8 -35Z M6 51 Q31 46 38 25 Q29 54 6 51Z", white);
    });
    for (const i of both) pulseRing(b, part(t, .35, 1), p[2], 126, 0, 44, .24, i * .19);
    for (let i = -4; i <= 4; i++) {
        const r = (4 + 2 * (i % 3)) * sin(h * PI);
        b.oval(i * (13 + 15 * h), 46 - h * (125 - 13 * (i % 3)), r, r * 1.4, p[1], p[2], 1.5);
    }
}

// 孙寒华 · 两道剑气互穿。妙剑三式逐次起剑。
function emptyClash(b, t, p) {
    const h = lift(t, 0, .47), v = part(t, .22, .83);
    b.glow(0, 0, 118, 116, p[1], .78);
    for (const i of both) {
        const q = i === 1 ? p : palettes.frost;
        b.at(0, 0, i === 1 ? -.53 : PI - .53, 1, 1, () => {
            b.arc(0, 0, 102, 62, PI + .5, PI + .5 + 2.9 * h, 6, q[2]);
            ray(b, -124, 0, -.1, 236 * h, 12, q);
            b.at(-86 + 142 * h, -9, .5 * PI, .55, .54, () => straightSword(b,q));
        });
    }
    pulseRing(b, v, p[3], 117, 0, 0, .43, 1.04);
    flash(b, part(t, .06, .64), p, 0, 0, -.53, 1.2);
    b.sparks(v, 0, 0, p[3], 15, 127);
}
function adeptSwords(b, t, p) {
    const h = lift(t, .04, .54), y = 31 * (1 - h) + 7 * sin(7 * t);
    b.glow(0, y, 117, 120, p[1], .81);
    b.oval(0, y, 84 * h, 84 * h, null, p[3], 1.6);
    for (const i of [-1, 1, 0]) {
        const k = i ? .75 * h : .99, f = i * (.32 + .21 * h);
        b.at(47 * h * i, y + abs(i) * 8, f, k, k, () => {
            straightSword(b,p);
            b.p("M0 99 Q28 106 26 124 Q23 116 9 115 Q-3 110 0 99Z", p[2], p[3], 1);
            b.star(0, -107 * h, 14, white, 1.7);
        });
    }
    b.arc(0, y, 110, 42, t * 4, t * 4 + 4.6, 2.7, p[3], -.17);
    petals(b,t,p,7,true);
}

// 幻·天将士 · 源、记录、换牌与退幻分开表现。
function twelveSouls(b, t, p) {
    const h = lift(t, 0, .55), v = lift(t, .23, .63);
    b.glow(0, 0, 113, 114, p[2], .81);
    b.oval(0, 0, 99 * h, 99 * h, null, p[2], 1.4);
    b.many(12, (i, a) => {
        const r = 44 + 55 * h, u = lift(t, .035 * i, .16 + .035 * i), s = a + .9 * h + t * .26;
        kite(b, cos(s) * r, sin(s) * r, 11 + 11 * u, p[0], u > .33 ? p[3] : p[1], s + 1.57);
    });
    b.at(0, 0, 0, h, h, () => {
        b.p("M0 -76 L49 -32 45 30 0 73 -46 28 -50 -37Z", polish(b,p), p[2], 2.3);
        b.p("M0 -74 L14 -19 45 30 0 73 -10 16 -50 -37Z", p[2] + "7a", p[3], 1.2);
    });
    cardBack(b, p, 0, 0, -.18 * (1 - v), .93, 1 - .6 * v);
    b.star(0, -25 + 43 * v, 14, white, 1.35);
    pulseRing(b, part(t, .4, .97), p[2], 117);
}
function pluckSky(b, t, p) {
    const h = lift(t, 0, .37), u = lift(t, .03, .57);
    b.glow(0, 0, 137, 89, p[2], .61);
    mirror(b, () => {
        for (let j = 3; j >= 0; j--) {
            b.at(6, -9, .28 * j + .43 * (1 - h), .53 + .47 * h - j * .1, h, () => {
                b.p("M0 -3 Q64 -34 110 -82 Q90 -20 44 -11 L71 -15 Q42 1 0 20Z", polish(b,p), p[2], 1.9);
                b.p("M7 4 Q56 -33 104 -73 Q67 -28 7 4Z", white);
            });
        }
        b.p("M0 -18 L31 5 24 38 17 16 0 9Z", polish(b,palettes.brass), "#ffd068", 1.5);
    });
    cardBack(b, p, 90 * (1 - u), 65 - 32 * u, .23 - .37 * u, 1, cos(PI * u));
    b.star(0, 2, 23 * h, white, 1.3, .11);
    b.sparks(part(t, .26, 1), 0, 0, p[2], 14, 115, -1.56, 3.7);
}
function eclipseLight(b, t, p) {
    const h = lift(t, 0, .35), u = part(t, .02, .68), x = -81 * (1 - u) ** 2 + 14 * lift(t, .66, .96);
    b.glow(0, 0, 138, 138, p[2], .95);
    b.at(0, 0, t * .66, h, h, () => {
        b.many(b.light ? 12 : 21, (i, a) => {
            const k = .64 + .47 * sin(11 * t + i * 19) ** 2;
            b.at(65 * cos(a), 65 * sin(a), a, k, .7, () => {
                b.p("M0 -17 Q18 -4 59 9 Q17 1 0 26Z", b.light ? p[1] : b.grad(0,0,59,0,p[3],p[1] + "00"));
            });
        });
        b.oval(0, 0, 72, 72, b.rad(0,0,71,p[1],p[2],white), p[3], 3);
    });
    b.oval(x, 0, h * 69, h * 69, b.rad(x,0,71,"#040417","#070319",p[0]), p[2], 1.4);
    b.arc(0, 0, 73, 73, 4 * t, 4 * t + 1.9, 3, white);
    b.star(73 * cos(4 * t), 73 * sin(4 * t), 21 * h, white, 1.5, .14);
}
function hourglassTrade(b, t, p) {
    const h = lift(t, 0, .37), u = lift(t, .32, .85);
    for (const i of both) cardBack(b, p, i * (96 - 76 * u), -38 + 56 * u, i * (.4 + u), h * (1 - u));
    token(b, "hourglass", p, t, 0, -13 * u, 1.13 * h);
    cardBack(b, palettes.royalGold, 0, 14 + 62 * u, -.22 * u, u, cos(PI * u));
    b.sparks(part(t, .24, 1), 0, -19, p[3], 15, 98, 1.57, 2.3);
    flash(b, part(t, .22, .59), p, 0, -6);
}

function borrowedPowers(b, t, p) {
    const h = lift(t, 0, .33), u = lift(t, .16, .69);
    b.glow(0, -33, 125, 105, p[2], .78);
    for (let i = -2; i <= 2; i++) cardBack(b, p, 39 * i * h, 40 + 8 * i * i * h, i * .3 * h, .79 * h);
    for (const i of both) {
        const q = i < 0 ? palettes.sun : palettes.luna;
        b.at(i * 44 * h, 45 - 83 * u, i * .12, .58 + .42 * u, h, () => {
            cardBack(b, q, 0, 0, 0, 1.47);
            b.oval(0, -4, 29, 29, q[0], q[2], 1.7);
            if (i < 0) {
                b.many(8, (j, a) => kite(b, 18 * cos(a), 18 * sin(a) - 4, 7 * u, q[1], q[2], a + 1.57));
                b.oval(0, -4, 11, 11, q[2], white, 1.6);
            } else {
                b.p("M2 -27 A22 22 0 1 0 22 2 Q-9 12 2 -27Z", polish(b,q), white, 1.4);
                b.star(11, -14, 8, q[2]);
            }
        });
    }
    b.sparks(part(t, .26, 1), 0, -18, p[3], 12, 111, -1.57, 2.72);
}
function reforgePairs(b, t, p) {
    const h = lift(t, 0, .29), u = part(t, .11, .85), a = PI * u * u * (3 - 2 * u);
    const r = (54 - 18 * sin(PI * u)) * h;
    b.glow(0, 0, 115, 113, p[2], .81);
    b.at(0, 0, a, h, h, () => {
        b.p("M0 -114 L114 0 0 114 -114 0Z M0 -98 L98 0 0 98 -98 0Z", null, p[2], 2);
        b.p("M0 -81 L46 0 0 81 -46 0Z", p[0], p[3], 1.5);
    });
    for (const i of both) for (const j of both) {
        cardBack(b, i === j ? p : palettes.luna, r * (i * cos(a) - j * sin(a)), r * (j * cos(a) + i * sin(a)), .38 * j * i + a, h * .99, cos(PI * (u + .09 * j)));
    }
    b.star(0, 0, h * (12 + 21 * sin(a)), white, 1.34, a);
    pulseRing(b, part(t, .36, 1), p[3], 118);
}
function dreamRipple(b, t, p) {
    const h = lift(t, 0, .51), k = h * (.64 + .31 * sin(18 * t)), y = 38 - 64 * h - 15 * t;
    b.glow(0, y, 125, 106, p[2], .71);
    const wings = () => mirror(b, () => {
        b.p("M0 5 Q47 -67 99 -68 Q101 1 36 9 Q81 11 64 37 Q42 76 0 8Z", polish(b,p), p[2], 2.2);
        b.p("M6 3 Q65 -54 88 -56 Q82 -8 6 3Z M8 9 Q64 17 51 33 Q32 53 8 9Z", p[0], p[3], 1);
        b.p("M19 -2 Q54 -27 81 -43 Q65 -11 19 -2Z M6 11 L39 20 44 36Z", p[2]);
        b.p("M1 5 Q10 -22 21 -17 M47 38 Q55 51 30 70", null, p[3], 2);
        kite(b, 67, -26, 10, p[1], white, .73);
    });
    if (!b.light) b.alpha(.29 * (1 - t), () => b.at(0, 69, 0, k, -.53, wings));
    b.at(0, y, -.14 * sin(t * 8), k, .86 * h, wings);
    b.star(0, y, 16 * h, white, 1.7);
    for (let j = 0; j < 3; j++) pulseRing(b, part(t, .13 * j, .7 + .14 * j), p[2], 120, 0, 53, .27);
    petals(b,t,p,8,true);
}
function fallingNova(b, t, p) {
    const h = lift(t, 0, .45), v = part(t, .22, .92), x = -79 + 106 * h, y = -79 + 105 * h;
    b.glow(x, y, 105, 105, p[2], .86);
    ray(b, -96, -95, .785, 22 + 151 * h, 17, p);
    b.many(6, (i, a) => {
        const k = (.31 + .69 * lift(t, .11, .49)) * (i % 2 ? 1 : .7);
        b.at(x, y, a + .9 * h + t, k, k, () => {
            b.p("M0 -15 L90 0 0 15Z", polish(b,p), p[2], 1.6);
            b.p("M0 -9 L81 0 0 3Z", white);
        });
    });
    b.star(x, y, 33, white, 1.46, .35);
    debris(b, v, p, x, y, 17, 109, 14);
}

// 神柑柠 · 花色铁钩与锦帆铃。
function stealSuits(b, t, p) {
    const h = lift(t), u = lift(t, .14, .78);
    b.glow(0, 0, 113, 97, p[1], .94);
    cardBack(b, p, 0, 0, -.17 * u, 1.84 * h);
    for (let i = 0; i < 4; i++) {
        const x = (i > 1 ? 1 : -1) * (23 + 47 * u), y = (i % 2 ? 1 : -1) * 34;
        b.at(x, y, i % 2 ? -.22 : .17, 1.46 * h, 1.46 * h, () => b.p(suits[i], i % 2 ? "#121322" : "#e7133b", white, 1.6));
    }
    mirror(b, () => b.at(15 * u, 0, 0, h, h, () => {
        b.p("M113 -16 L82 -7 Q42 -27 21 8 L45 -2 Q25 32 81 12 L116 -2 64 1 Q44 4 66 -3Z", polish(b,palettes.silver), p[3], 1.8);
        b.star(73, 1, 14, p[3], 1.41);
    }));
    b.sparks(part(t, .24, 1), 0, 0, p[2], 15, 115);
}
function raidCamp(b, t, p) {
    const h = lift(t), u = lift(t, .24, .7);
    b.glow(0, 18, 119, 125, p[1], .9);
    b.at(0, 23, 0, h, h, () => {
        b.p("M0 -71 L102 40 0 60 -102 40Z", p[0], p[2], 2);
        for (let j = -1; j <= 1; j++) flameTongue(b, t + .08 * j, p, 22 * j, 49, .18 * j, .67, (1.3 - abs(j) * .44) * u);
        mirror(b, () => {
            b.at(0, -61, -.28 * u, 1, 1, () => {
                b.p("M0 -12 L90 67 92 88 35 101 5 105Z", polish(b,p), p[2], 1.8);
                b.p("M1 -5 L39 96 13 103Z M0 0 L89 71 90 81Z", p[0], p[3], 1);
            });
            b.line([0,-79,116,43], p[3], 1.6);
        });
    });
    b.at(0, -98, .54 * sin(15 * t), h, h, () => {
        b.oval(0, -7, 7, 9, null, p[3], 3);
        b.oval(0, 38, 8, 9, p[2], white, 1.2);
        b.p("M-31 36 Q-20 28 -20 8 Q0 -16 20 8 Q20 28 31 36Z", polish(b,palettes.sun), p[3], 2.1);
        b.p("M-18 22 H18", null, p[3], 2);
    });
    pulseRing(b, part(t, .08, .84), p[3], 86, 0, -68, .54);
}

// 虎杖悠仁 · 附魔牌的纹路从容器延续到契印。
function curseSeal(b, p) {
    b.p("M-19 -34 L0 -15 19 -34 7 -8 12 -2 6 18 0 32 -6 18 -12 -2 -7 -8Z", p[0], p[2], 2.4);
    b.p("M0 -5 L5 1 0 20 -5 1Z M-29 -17 L-10 -1 -28 -6Z M29 -17 L10 -1 28 -6Z", p[2]);
    b.p("M-23 2 L-13 8 -9 28 -17 19Z M23 2 L13 8 9 28 17 19Z", p[3]);
}
function sealVessel(b, t, p) {
    const h = lift(t), u = lift(t, .09, .74);
    b.glow(0, -13, 115, 119, p[2], .75);
    b.at(0, -39 * u, -.13, h, h, () => {
        cardBack(b, p, 0, -15, 0, 1.48);
        b.oval(0, -15, 30, 34, "#12071c", p[2], 2);
        b.at(0, -13, 0, .86, .86, () => curseSeal(b,p));
    });
    b.at(0, 13, 0, h, h, () => {
        b.p("M-98 -29 L-37 -7 -16 -21 21 -2 44 -17 97 -40 72 28 29 69 -28 69 -72 28Z", polish(b,p), p[2], 2.7);
        b.p("M-86 -18 L-29 15 -13 10 47 2 84 -21 50 32 0 64 -49 32Z", "#110818");
        mirror(b, () => {
            b.p("M17 17 L67 -4 45 24 28 23Z", p[2], p[3], 1.8);
            b.p("M34 12 L46 8 40 21Z", p[0]);
            b.p("M17 31 L43 27 17 44Z", p[2]);
            b.star(39, 15, 10 * u, white);
        });
    });
    b.sparks(part(t, .18, .91), 0, -6, p[2], 15, 114, -1.57, 3.12);
}
function twentySeals(b, t, p) {
    const h = lift(t, 0, .52), v = lift(t, .24, .69);
    b.glow(0, 0, 127, 117, p[2], .9);
    b.oval(0,0,95 * h,95 * h,null,p[2],2.1);
    b.many(20, (j, a) => {
        const s = lift(t, .013 * j, .21 + .014 * j);
        b.at(0, 0, a + .54 * h + .3 * t, s, s, () => {
            b.p("M-10 -116 H10 V-79 H-10Z", p[0], j % 5 ? p[2] : p[3], 1.4);
            b.p("M-7 -111 L6 -106 -6 -98 6 -90 M0 -108 V-84", null, j % 5 ? p[2] : white, 1.6);
        });
    });
    b.at(0, 0, 0, 1.42 * h, 1.42 * h, () => {
        b.oval(0, 0, 44, 44, p[0], p[2], 3);
        b.oval(0, 0, 39, 39, null, p[3], 1);
        curseSeal(b,p);
    });
    b.arc(0, 0, 76, 76, -2 + 3 * v, -2 + 9 * v, 3, white);
    flash(b, part(t, .23, .59), p, 0, 0, .91);
}
function bloodBrothers(b, t, p) {
    const h = lift(t), u = lift(t, .08, .51);
    b.glow(0, 0, 128, 104, p[1], .93);
    for (const i of both) {
        cardBack(b, p, i * 32 * u, -61 * u, i * .18, .95 * h);
        b.at(i * (37 - 37 * u), 29, -.28, i * h, h, () => {
            b.p("M-116 -16 L-56 -19 -22 -42 13 -32 50 -10 26 26 -18 37 -45 18 -116 24Z", polish(b,i > 0 ? p : palettes.silver), p[3], 2.3);
            b.p("M-89 -18 L-58 -18 -50 19 -80 22Z", "#21122e", white, 1.6);
            b.p("M-82 -18 L-73 21 M-72 -17 L-64 20 M-63 -17 L-55 19", null, white, 2.1);
        });
    }
    b.at(0, 20, -.23, u, u, () => {
        b.p("M-50 -11 L-27 -29 -7 -31 40 -7 Q49 -3 43 6 L24 29 Q21 34 14 30 L-22 14Z", p[2], p[0], 2.5);
        b.p("M45 -12 L22 -30 5 -28 -21 -14 Q-29 -7 -18 0 L2 -9 29 13 44 6Z", p[3], p[0], 2.4);
        b.p("M8 1 L28 15 M1 8 L21 22 M-8 14 L12 28", null, p[0], 2.4);
    });
    pulseRing(b, part(t, .17, .85), p[3], 124, 0, 11, .68, -.33);
    flash(b, part(t, .17, .53), p, 4, 7);
}
function sliceLattice(b, t, p) {
    const h = lift(t, 0, .31), u = lift(t, .24, .81), v = part(t, .04, .68);
    b.glow(0, 0, 125, 127, p[1], .91);
    b.at(0, 0, -.24, h, h, () => {
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            b.at(i * (54 + 19 * u), j * (47 + 15 * u), u * (i - j) * .13, 1, 1, () => {
                b.p("M-26 -22 H26 V22 H-26Z", polish(b,p), p[2], 1.7);
                b.p("M-26 -22 L16 -20 -22 -17 -22 17Z", white);
            });
        }
        for (const i of both) {
            const k = lift(t, .1 + .05 * i, .39 + .05 * i);
            ray(b, -111, i * 27, .03, 222 * k, 4.6, p);
            ray(b, i * 31, -112, 1.57, 224 * lift(t, .15 + .09 * i, .49 + .09 * i), 5, p);
        }
    });
    debris(b, v, p, 0, 0, 12, 114, 8);
}

// 自然之灵和世界意志 · 桃源庇护、双生树与行星轨道。
function hollowScript(b, t, p) {
    const h = lift(t, 0, .44), u = lift(t, .11, .62);
    b.glow(0, 0, 117, 117, p[2], .73);
    b.at(0, 43, 0, 1, h, () => openBook(b,p,h));
    b.at(0, -43 * h, 0, h, h, () => {
        mirror(b, () => {
            b.p("M0 -63 L35 -19 76 -49 55 15 0 26", polish(b,palettes.sun), p[3], 2.1);
            b.p("M18 6 L35 -9 61 -31 46 1Z", p[0], white, 1.2);
            b.p("M5 34 Q63 29 86 -13 Q93 14 73 20 L87 20 Q64 39 50 31 L58 37Z", p[1], p[2], 2);
        });
        b.p("M0 -45 L22 -15 0 16 -22 -15Z", p[0], white, 2.2);
        kite(b, 0, -15, 17 * u, p[1], p[2]);
    });
    b.sparks(part(t, .13, .98), 0, 40, p[3], 15, 141, -1.57, 1.6, -12);
    flash(b, part(t, .27, .72), p, 0, -53);
}
function peachHaven(b, t, p) {
    const h = lift(t, 0, .45), u = lift(t, .14, .72), pink = palettes.rose;
    b.glow(0, -3, 124, 120, p[2], .53);
    b.oval(0, 7, 76 * h, 83 * h, b.rad(0,7,86,p[0] + "91",p[1] + "66",p[2]), p[3], 1.8);
    mirror(b, () => b.at(0, 19, 0, h, h, () => {
        b.p("M1 85 Q79 74 88 -7 Q100 -56 71 -98 Q106 -71 98 -30 L118 -56 97 -14 Q93 47 69 62 L97 56 Q54 85 1 85Z", "#461627", p[3], 2);
        for (let j = 0; j < 5; j++) {
            const a = j * .47 - 1, x = 91 * cos(a) + 5, y = 88 * sin(a) - 12;
            const k = lift(t, .07 * j, .31 + .07 * j) * (j % 2 ? .91 : .66);
            b.at(x, y, a + .2 * t, k, k, () => {
                b.p("M0 -8 C-11 -27 11 -27 7 -7 C25 -18 27 4 10 3 C27 18 5 26 1 11 C-9 27 -24 14 -10 3 C-28 1 -18 -20 0 -8Z", pink[2], white, 1.4);
                b.oval(0,0,5,5,pink[1],p[3],1.6);
            });
        }
    }));
    b.at(0, 7, 0, 2 * u, 2 * u, () => b.p(suits[0], pink[1], white, 1.6));
    petals(b,t,pink,11);
    pulseRing(b, part(t, .31, .96), pink[2], 109);
}
function twoGardens(b, t, p) {
    const h = lift(t, 0, .45), u = lift(t, .11, .61);
    b.glow(0, -13, 118, 133, p[1], .86);
    b.at(0, 43 + 6 * sin(t * 6), 0, h, h, () => {
        b.p("M-96 0 L-53 46 -26 35 0 72 24 32 51 41 96 0Z", polish(b,p), p[3], 1.8);
        b.oval(0,0,97,22,p[0],p[2],2.1);
        for (const i of both) b.at(0, 0, 0, i * u, u, () => {
            const q = i === 1 ? palettes.rose : palettes.pearl;
            b.p("M-2 3 Q22 -70 4 -115 L15 -95 35 -123 20 -81 Q55 -87 69 -109 Q55 -76 19 -65 L15 -48 Q49 -68 84 -58 Q44 -59 14 -30 Q11 -3 49 5Z", polish(b,q), q[2], 1.9);
            for (let j = 0; j < 5; j++) b.at(23 + 14 * j, -121 + j * j * 3.4, .32 * j - .77, 1, 1, () => {
                b.p("M0 10 Q-21 -17 6 -33 Q21 -14 0 10Z", q[1], q[2], 2);
                b.p("M0 7 L3 -26 5 -7Z", q[2]);
            });
        });
        b.star(0, -51, 22 * u, white, 1.45);
    });
    petals(b,t,p,9);
}
function astralWish(b, t, p) {
    const h = lift(t), u = lift(t, .1, .71), a = PI * (1.08 + .42 * u);
    b.glow(0, 0, 124, 131, p[2], .73);
    b.at(0, 17, 0, h, h, () => {
        globe(b, t, palettes.luna, 0, 6, 65);
        b.arc(0, 6, 118, 34, -.81, 4, 4, p[3], -.31);
        b.arc(0, 6, 115, 30, -1, 3.8, 1.9, white, .53);
        b.arc(0, 6, 100, 107, PI, a, 4, p[2]);
        b.star(100 * cos(a), 107 * sin(a) + 6, 16 + 16 * u, p[3], 1.46);
        for (const i of both) b.star(i * 89, -33 + 35 * i * sin(t * 6), 10, p[2], 1.7);
    });
    b.sparks(part(t, .04, .95), 0, 1, p[3], 15, 103, -1.56, 3, -12);
}
function emptyMind(b, t, p) {
    const h = lift(t, 0, .62), u = lift(t, .16, .78), a = -1.43 + 6.2 * h;
    b.glow(0, -10, 129, 129, p[2], .57);
    b.arc(0, -13, 86, 86, -1.43, a, 12, p[2]);
    b.arc(-1, -14, 90, 89, -1.32, a, 4, white);
    if (!b.lean) for (let j = 0; j < 4; j++) b.arc(j, -13, 72 + j * 7, 72 + j * 7, -.9 + j, a + .16, .83, p[3]);
    for (let j = -1; j <= 1; j++) {
        const s = (1 - u) * .94;
        cardBack(b,p,j * 44 * s,21 - u * 48, j * .27,s,cos(PI * u));
    }
    b.star(cos(a) * 86, sin(a) * 86 - 13, 13, white, 1.52);
    b.sparks(part(t, .11, .94), 0, 5, p[2], 13, 67, -1.57, 3.6, -12);
    for (let i = 0; i < 3; i++) pulseRing(b, part(t, i * .13, .7 + .13 * i), p[2], 114, 0, 75, .18);
}

// 希拓 · 传火、回生转焚、积燃三段各自有独立轮廓。
function kindleAsh(b, t, p) {
    const h = lift(t), v = part(t, .14, 1), u = ease(v);
    b.glow(0, -16, 136, 126, p[2], .89);
    b.at(0, -16, 0, h, h, () => {
        b.oval(0, 0, 66, 66, b.rad(0,0,67,p[0],"#16091b",p[1]), p[2], 3);
        b.p("M-58 -32 L-26 -25 -4 -4 -17 11 -10 29 -27 60 -20 27 -23 9 -12 -3 -26 -18Z M-7 -4 L17 -26 23 -55 23 -21 42 -16 21 -17 0 0 37 26 54 29 30 29Z", p[2]);
        b.p("M-30 -15 L-7 -9 1 -45 5 -10 34 -24 8 3 20 12 1 7 -16 28 -8 5Z", white);
    });
    b.many(b.light ? 6 : 10, (i, a) => {
        const r = 39 + 65 * u, z = a + .33 * u;
        const x = cos(z) * r, y = sin(z) * r - 14 + 33 * v * v;
        ray(b, x - 43 * cos(z), y - 43 * sin(z), z, 46, 6.4 * h, p);
        b.oval(x, y, 7 * h, 6 * h, p[1], p[3], 2);
    });
    debris(b, v, p, 0, -16, 18, 118, 42);
    flash(b, part(t, .12, .49), p, 0, -17, .7);
}
function healAndBurn(b, t, p) {
    const h = lift(t), v = lift(t, .18, .64), green = palettes.jade;
    b.glow(0, 0, 118, 117, v < .51 ? green[2] : p[1], .89);
    b.at(0, 0, .03, h, h, () => {
        b.oval(0,0,78,78,green[0],green[2],2);
        b.p("M-18 -59 H18 V-18 H59 V18 H18 V59 H-18 V18 H-59 V-18 H-18Z", polish(b,green), green[2], 2);
    });
    b.alpha(v, () => {
        b.at(0, 0, -1 + v + .33 * t, h, h, () => {
            b.oval(0, 0, 94, 94, p[0] + "ca", p[2], 3);
            b.p("M0 -105 L91 52 -91 52Z M0 105 L91 -52 -91 -52Z", null, p[3], 2.6);
            b.many(6, (i, a) => kite(b, 105 * sin(a), 105 * cos(a), 15, p[0], p[2], -a));
        });
        flameTongue(b,t,p,0,38,0,1.42 * v,1.36 * v);
    });
    b.sparks(part(t, .29, 1), 0, 12, p[3], 15, 122, -1.57, 3.4, -12);
}
function burningScar(b, t, p) {
    const h = lift(t), u = lift(t, .12, .61);
    b.glow(1, 9, 109, 125, p[1], .92);
    b.at(0, 12, -.23, h, h, () => {
        b.p("M0 -98 L73 -35 61 47 0 91 -61 47 -73 -35Z", p[0], p[1], 3);
        b.p("M0 -91 V-53 L-23 -21 -15 2 -43 57 M-67 -29 L-23 -21 M68 -30 L34 4 39 29 11 50 0 87 M35 12 L-15 2", null, p[2], 1.7);
        for (let i = -1; i <= 1; i++) {
            b.at(i * 37, 19 + 9 * abs(i), 0, 1, u, () => {
                b.p("M-10 -22 L7 -32 5 21 -3 46 -11 29Z", polish(b,p), p[2], 2.6);
                flameTongue(b,t,p,0,12,0,.64,1.2 - .36 * abs(i));
            });
        }
    });
    b.sparks(part(t, .13, .97), 0, 22, p[2], 21, 112, -1.57, 1.9, -11);
}
// 乔列尼德 · 生命与牌互换后，龙角向两侧分离。
function ancientExchange(b, t, p) {
    const h = lift(t), u = part(t, .06, .77), a = PI * u * u * (3 - u * 2);
    b.glow(0, 0, 125, 121, p[2], .79);
    mirror(b, () => b.at(0, 0, 0, h, h, () => {
        b.p("M4 87 L44 70 72 44 62 23 89 26 81 -27 111 -81 99 -23 119 -42 105 9 117 -3 103 45 65 73 74 81 22 88 0 112Z", polish(b,p), p[2], 1.8);
        b.p("M15 86 L54 72 91 39 94 -4 104 -18 99 46 68 72Z", white);
    }));
    b.oval(0, -3, 76 * h, 76 * h, p[0], p[2], 2);
    for (const i of both) {
        const a0 = a + (i === 1 ? 0 : PI);
        b.arc(0, -3, 68, 68, a0 - 2.14, a0 + .46, 3, i === 1 ? p[2] : white);
        const x = 41 * cos(a0), y = 41 * sin(a0) - 3;
        if (i === 1) cardBack(b,p,x,y,0,.87 * h);
        else b.at(x, y, 0, 1.47 * h, 1.47 * h, () => b.p(suits[0], "#d52a45", p[3], 1.7));
    }
    b.star(0, -3, 15, white, 1.62, a);
}
function splitHeaven(b, t, p) {
    const h = lift(t, 0, .48), u = lift(t, .13, .64);
    b.glow(0, -1, 111, 135, p[2], .87);
    b.at(-7, -12, -.73, 1.05 * h, 1.08 * h, () => dragonJaw(b,p,.55 * h));
    mirror(b, () => b.at(74 * u, 0, .17 * u, 1 - .49 * u, 1, () => {
        b.p("M0 -111 L76 -59 94 33 47 92 0 115 29 44 7 3 42 -43Z", polish(b,p), p[2], 2);
        b.p("M0 -111 L48 -41 18 6 31 47 0 115 30 49 9 4 41 -47Z", white);
    }));
    for (let j = -1; j <= 1; j++) {
        const a = .16 + j * .068;
        ray(b, -19 + 37 * j, -84, 1.41, 204 * lift(t,a,a + .29), 3.6 * beat(t,a,.83), p);
    }
    debris(b, part(t, .24, 1), p, 0, 1, 16, 123, 24);
}

// “V”与维吉尔 · 刀、拳甲、魅影刃和幻影剑保持各自的轮廓和运动方向。
// 仅绘制座位内的普通技能，次元斩·绝沿用已有整屏时间轴。
function inkAwakening(b, t, p) {
    const h = lift(t, 0, .38), u = lift(t, .14, .8), q = palettes.azureFire;
    b.glow(0, 4, 119, 112, q[2], .83);
    mirror(b, () => {
        b.at(0, 21, .71 * u, h, h, () => {
            b.p("M0 48 Q90 -9 21 -111 Q57 -84 73 -42 L70 -91 94 -38 85 13 107 -12 Q91 44 0 48Z", "#08051c", p[2], 2);
            b.p("M13 45 Q78 19 62 -67 L81 -25 71 16Z", p[1], p[2], 1.4);
        });
    });
    flameTongue(b,t,q,0,31,.07,1.42 * u,1.61 * u);
    const k = h * (2.73 + .47 * sin(6 * PI * t));
    b.at(0, 19, 0, k, k, () => {
        b.p(suits[0], polish(b,p,16), q[3], .98);
        b.p("M-11 -11 L0 5 12 -11 0 12Z", q[2]);
    });
    b.sparks(part(t, .2, 1), 0, -15, q[3], 13, 109, -1.57, 2.9, -8);
}
function phantomBlade(b, p) {
    b.p("M0 -107 L11 -55 7 15 26 -1 13 29 0 38 -13 29 -26 -1 -7 15 -11 -55Z", polish(b,p), p[2], 2);
    b.p("M0 -100 L0 24 -6 -48Z M0 33 L5 55 0 79 -5 55Z", p[3], p[2], 1.5);
    b.p("M0 -54 L6 -37 0 12Z M-19 10 L0 31 20 10 9 29 0 35 -9 29Z", white);
    kite(b, 0, 21, 9, p[0], p[3]);
}
function weaponCycle(b, t, p) {
    const h = lift(t, 0, .52), u = part(t, .12, .76);
    b.glow(0, 0, 129, 117, p[1], .88);
    b.oval(0, 0, 86 * h, 86 * h, null, p[2], 1.9);
    b.many(4, (j, a) => {
        const z = a - 1.8 * (1 - h) + .43 * t, x = 86 * cos(z), y = 86 * sin(z);
        b.oval(x, y, 44 * h, 44 * h, p[0], p[2], 1.8);
        b.at(x, y, j === 0 ? -.74 : .63, .39 * h, .39 * h, () => {
            if (j === 0) katana(b,p);
            else if (j === 1) gauntlet(b,palettes.sun);
            else if (j === 2) forceEdge(b,palettes.silver);
            else phantomBlade(b,p);
        });
    });
    debris(b, 1 - u, palettes.silver, 0, 0, 16, 97, 0);
    b.at(0, 0, 0, .57 * h, .57 * h, () => {
        b.p("M0 -67 L56 -46 46 18 0 71 -46 18 -56 -46Z", polish(b,palettes.silver), p[3], 3);
        b.p("M-42 -34 L0 18 43 -34 0 51Z", p[0], p[2], 2.3);
    });
    flash(b, part(t, .41, .87), p);
}
function focusEdge(b, t, p) {
    const h = lift(t, 0, .59), u = lift(t, .19, .64);
    b.glow(0, -16, 122, 99, p[2], .69);
    for (let j = 0; j < 2; j++) {
        const k = lift(t, .11 * j, .29 + .18 * j);
        b.at(-82 + 84 * j, 52, 0, 1, 1, () => {
            b.p("M0 -8 H80 L71 8 H-9Z", p[0], p[2], 2);
            b.at(0, 0, 0, k, 1, () => b.p("M1 -5 H74 L69 5 H-5Z", j ? white : p[2]));
        });
    }
    b.at(-54 + 8 * h, -2, -.23, .71, .86, () => katana(b,p));
    b.many(8, (j, a) => b.at(31, -37, a + h, 1, 1, () => {
        const r = 83 - 61 * h;
        b.line([r + 25,0,r,0], j % 2 ? p[1] : p[2], j % 2 ? 1.4 : 3.4);
    }));
    b.oval(31,-37,66 - 47 * h,66 - 47 * h,null,p[3],1.9);
    b.star(31,-37,27 * u,white,1.5);
    flash(b, part(t, .3, .76), p, 31, -37, -.23);
}
function mirrorShade(b, t, p) {
    const h = lift(t), u = lift(t, .07, .61);
    b.glow(0, 0, 121, 127, p[2], .71);
    b.at(0, 0, .13, h, h, () => {
        b.p("M0 -115 L48 -39 34 31 0 111 -48 39 -34 -31Z", polish(b,p), p[3], 2.3);
        b.p("M0 -101 L-12 -18 34 24 0 103 14 19 -35 -18Z", p[0], p[2], 1.6);
    });
    for (const i of both) {
        const q = i > 0 ? p : palettes.silver;
        b.at(i * 53 * u, 0, i * (.26 + .32 * u) - 1.57, .84 * h, i * .89 * h, () => {
            b.alpha(i < 0 ? .91 : .75, () => katana(b,q));
            b.star(75, -11, 12, q[2], 1.64, .26);
        });
        b.arc(i * 51 * u, 0, 54, 102, -.97, 2.41, 3, q[2], i < 0 ? PI + .52 : -.52);
    }
    b.sparks(part(t,.15,.96), 0, 0, p[3], 12, 99, 1.58, 2);
}
function blinkShift(b, t, p) {
    const h = lift(t, 0, .29), u = lift(t, .11, .48);
    b.at(0, 0, -.21, 1, 1, () => {
        for (let j = 0; j < 8; j++) {
            const z = (j * .34 + t * 1.36) % 1;
            ray(b, -117 + 39 * z, j * 15 - 51, 0, 87 + 103 * u, 1 + j % 3, p);
        }
        for (const i of both) {
            const f = i < 0 ? 1 - u * .81 : u;
            b.at(i * 77, 0, 0, f * .34, h, () => {
                b.oval(0, 0, 84, 94, p[0], p[2], 4);
                b.oval(0, 0, 56, 73, p[1], p[3], 3.7);
            });
        }
        b.star(-79 + 156 * u, 0, (13 + 22 * h), white, 2.17, .04);
    });
    b.sparks(part(t, .17, .99), 64, -12, p[2], 14, 114, PI, 1.63);
}
function flyingCrescent(b, t, p, a) {
    b.at(0, 0, a, 1, 1, () => {
        for (let j = 0; j < 2; j++) {
            const u = lift(t, .13 * j, .63 + .13 * j), x = -67 + 141 * u - 33 * j;
            b.at(x, 12 * (1 - 2 * j), .13 - .33 * j, .52 + .48 * u, .58 + .42 * u, () => {
                b.glow(9,0,57,106,p[1],.9);
                b.p("M-44 -101 Q99 -15 -21 103 Q38 -1 -44 -101Z", b.grad(-31,-76,51,67,p[1],p[2],p[3],p[1]), p[2], 2);
                b.p("M-38 -97 Q82 -5 -14 96 Q69 -9 -38 -97Z", white);
                b.p("M-92 1 L16 -5 27 1 -7 6Z", p[2]);
            });
        }
    });
    flash(b, part(t, .35, .74), p, 91 * cos(a), 91 * sin(a), a);
    flash(b, part(t, .51, .93), p, 45 * cos(a), 45 * sin(a), a);
}
function runningDraw(b, t, p) {
    const draw = lift(t, .08, .34), close = lift(t, .48, .9), gap = draw - close;
    const q = palettes.azureFire;
    b.glow(0, 0, 132, 71, q[2], .58);
    b.at(0, 0, -.2, 1, 1, () => {
        b.at(-13 * gap, -21 * gap, -.12 * gap, 1, 1, () => katana(b,p));
        b.at(17 * gap, 32 * gap, .14 * gap, 1, 1, () => {
            b.p("M-38 -9 Q83 -6 116 -24 L112 -8 Q73 4 -38 8Z", "#09102a", p[2], 1.8);
            b.p("M-30 -8 V7 M-25 -7 V6 M99 -17 L103 -7", null, "#f8d68e", 3);
        });
        b.star(-41, -7, 11 + 16 * (1 - gap), q[2], 1.48);
    });
    ray(b, -129, 18, -.13, 262 * draw, 7.6 * gap, q);
    b.sparks(part(t, .13, .85), -39, -7, q[3], 13, 134, -.11, .77);
    flash(b, part(t, .54, .98), q, -41, 6, -.15);
}

function liftAndDrop(b, t, p) {
    const h = lift(t, 0, .36), u = part(t, .29, .6) ** 2, x = -39 + 56 * h, y = 38 - 92 * h + 74 * u;
    b.glow(0, y, 107, 97, p[2], .63);
    b.arc(-26, 0, 75, 106, 1.51, 1.51 - 3.11 * h, 6 * (1 - u), p[2], -.28);
    ray(b, 9, -107, 1.41, 177 * u, 7, p);
    b.at(x, y, .56 - 1.42 * h + 2.45 * u, .77, .86, () => katana(b,p));
    pulseRing(b, part(t, .54, 1), p[2], 115, 13, 92, .22);
    debris(b, part(t, .52, 1), p, 14, 84, 16, 89, -71);
    flash(b, part(t,.51,.84), p, 21, 92, -.1);
}
function suspendedBlades(b, t, p) {
    const h = lift(t, 0, .38), u = lift(t, .58, .88), r = 94 * h + 16 * u;
    b.glow(0, 0, 124, 124, p[2], .85);
    b.alpha(1 - u * .93, () => {
        b.oval(0, 0, r, r, b.rad(-13,-16,r * 1.21,p[1],p[0],p[1],p[2]), p[2], 2.7);
        b.oval(0, 0, .43 * r, r, null, p[2], 1.4, h * .63);
        b.oval(0, 0, r * 1.29, r * .48, null, p[3], 1.5, -.31);
    });
    for (let j = -1; j <= 1; j++) {
        const k = lift(t, .65 + .05 * j, .86 + .06 * j);
        b.at(j * 42 * h, -21 * h + 68 * k + abs(j) * 9, .39 + j * .21, h, h, () => {
            b.p("M0 -66 L8 -43 5 38 0 62 -7 39 -8 -34Z", polish(b,p), p[2], 2);
            b.p("M0 -65 L0 56 -5 -41Z", white);
            b.star(0, 47, 10, p[2], 1.23);
        });
    }
    debris(b, part(t, .55, 1), p, 0, 0, 18, 135, 13);
}
function defiantCards(b, t, p) {
    const h = lift(t), u = lift(t, .14, .62);
    b.glow(0, 1, 115, 115, p[2], .56);
    for (const i of [-1, 1, 0]) {
        const x = 59 * i * h, y = 9 + abs(i) * 13 - 14 * u;
        cardBack(b,p,x,y,i * .23,1.48 * h);
        b.at(x,y,i * .23,h,h,() => {
            b.p("M-26 -33 L22 -44 4 -22 21 -8 -14 19 3 28 -24 46 -13 30 -23 18 4 -9 -10 -21 7 -36Z", p[0], p[3], 1.5);
            b.star(2, -9, 10 * u, p[3], 1.64);
        });
    }
    b.arc(0, 13, 115, 87, -PI, -PI + PI * h, 6, p[3]);
    b.at(-26 + 37 * u, -86 + 29 * u, .49, .68, .67, () => katana(b,p));
    b.sparks(part(t, .21, .93), 0, -69, p[3], 16, 109, -.26, 4, 17);
}
const fractureFaces = [
    "M-99 -42 L-47 -87 6 -21 -30 3Z", "M-44 -88 L60 -80 6 -21Z",
    "M62 -79 L92 -24 21 -11 8 -21Z", "M93 -22 L80 37 21 -9Z",
    "M78 39 L18 94 -2 35 19 -8Z", "M15 93 L-68 79 -4 35Z",
    "M-68 77 L-99 19 -29 5 -5 34Z", "M-100 17 L-100 -40 -31 4Z",
    "M-28 4 L6 -19 19 -9 -3 33Z",
];
function dimensionCut(b, t, p) {
    const h = lift(t, 0, .27), u = lift(t, .36, .86);
    b.glow(0, 0, 138, 132, p[1], .97);
    b.at(0, 0, -.15, h, h, () => {
        const glass = polish(b,p,90);
        for (let j = 0; j < fractureFaces.length; j++) {
            const a = -2.41 + j * .78;
            b.at(32 * cos(a) * u, (22 * sin(a) + 12 * u) * u, u * (.19 * (j % 3 - 1)), 1, 1, () => {
                b.p(fractureFaces[j], j % 3 === 0 ? glass : p[0] + "ed", j % 2 ? p[2] : p[3], 1.6);
            });
        }
    });
    for (let i = 0; i < 4; i++) {
        const v = part(t,.055 * i,.52 + .076 * i), a = .79 + 1.63 * i;
        ray(b,-117 * cos(a),-117 * sin(a),a,234 * lift(v,0,.42),5 * sin(PI * v),p);
    }
    flash(b, part(t,.26,.68), p, 0, -8, .69, .91);
    debris(b,part(t,.35,1),p,0,0,18,132,16);
}

// 拳甲与胫甲分件，脚尖始终朝前，冲击点跟随转轴。
function greave(b, p) {
    b.p("M-37 -76 L-5 -89 17 -50 5 -37 20 13 62 28 81 51 4 52 -28 36 -20 8Z", polish(b,p), p[2], 2.2);
    b.p("M-34 -72 L8 -59 22 -72 8 -33 -15 -19Z M-11 -3 L18 -14 26 14 47 25 11 25 -9 13Z", p[0], p[3], 1.9);
    b.p("M-19 33 L36 38 61 28 79 50 3 49Z M-28 -66 L3 -53 -11 -37Z", p[2], white, 1.2);
    b.p("M-28 37 L4 53 81 51 75 59 0 60 -31 47Z", p[0], p[2], 1.5);
    kite(b, 1, 7, 13, p[1], p[3], -.26);
}
function gauntlet(b, p) {
    b.p("M-50 -12 L-45 -64 -22 -80 18 -78 43 -62 50 -18 33 14 43 69 4 86 -43 67 -32 18Z", polish(b,p), p[2], 2.6);
    for (let i = 0; i < 4; i++) b.at(-34 + i * 22, -44 + abs(i - 1) * 3, 0, 1, 1, () => {
        b.p("M-10 -15 L-4 -31 9 -25 12 5 0 18 -10 6Z", p[0], p[2], 2);
        b.p("M-6 -11 L-4 -25 7 -22 6 -6Z", p[3]);
    });
    b.p("M-46 -53 L-62 -18 -27 11 5 -22 -9 -32 -31 -20Z M-39 -3 L-9 15 1 41 30 5 41 25 11 80 -26 55Z", polish(b,p), p[2], 2.1);
    b.p("M-29 15 L3 42 33 15 3 63Z", p[0], p[3], 2);
    kite(b, 2, 36, 17, p[1], white);
}
function meteorBoot(b, t, p) {
    const h = lift(t, 0, .49), u = part(t,.25,1), x = -36 + 61 * h, y = -39 + 64 * h;
    b.glow(x, y, 114, 107, p[2], .79);
    for (let j = -1; j <= 1; j++) ray(b, -92 + j * 19, -97 - 13 * j, .77, (127 + 57 * h) * h, j ? 8 : 19, p);
    b.at(x, y, -.61 + .53 * h, .96, .96, () => greave(b,p));
    b.star(x + 63, y + 42, 22 * h, white, 1.4, .41);
    b.sparks(u, 73, 62, p[2], 17, 111, -2.49, 2.37, 21);
    pulseRing(b, u, p[2], 83, 62, 58, .3, -.51);
}
function risingGauntlet(b, t, p) {
    const h = lift(t, 0, .61), y = 40 - 74 * h;
    b.glow(0, y, 114, 118, p[2], .87);
    b.arc(3, 4, 87, 103, 2.42, 2.42 - 5.8 * h, 11, p[3], -.39);
    b.at(-12, y, .77 - 1.07 * h, .92, .92, () => gauntlet(b,p));
    b.at(61, 32 - 77 * h, -1.21, .58 * h, .58 * h, () => dragonJaw(b,palettes.frost,.61));
    b.arc(-2, 18, 86, 42, -1.12, 3.68, 4, white, -.22);
    b.sparks(part(t, .16, 1), 0, 39, p[3], 14, 144, -1.57, 1.1);
}
function infernoImpact(b, t, p) {
    const h = lift(t, 0, .39), u = lift(t, .18, .64);
    b.glow(0, 39, 138, 98, p[1], .91);
    b.at(0, 60, 0, h, h, () => {
        b.p("M-132 0 L-69 -16 0 0 67 -16 130 0 73 33 0 43 -64 32Z", p[0], p[2], 2.6);
        b.p("M0 -3 L-44 20 -25 21 -55 34 -7 17 -26 17Z M3 -5 L32 5 51 -8 79 -2 54 0 37 12Z M0 5 L23 25 33 23 59 39 24 28 16 31Z", p[3]);
    });
    for (const i of both) {
        flameTongue(b,t,p,i * 81,60,.23 * i,.94,1.38 * u);
        b.at(i * (39 - 10 * h), -59 + 57 * h, PI - i * .14, .71 * i, .75, () => gauntlet(b,p));
    }
    debris(b, part(t, .17, 1), p, 0, 57, 18, 116, -61);
    flash(b,part(t,.14,.68),p,0,50,0,1.13);
}

// 魅影刃 · 直剑宽刃和中脊与阎魔刀的弧形刀锋区分。
function forceEdge(b, p) {
    b.p("M0 -111 L14 -77 11 23 24 32 8 44 4 84 0 100 -5 83 -8 43 -24 32 -11 23 -14 -77Z", polish(b,p), p[2], 1.8);
    b.p("M0 -103 L0 24 -10 15 -11 -73Z", white);
    b.p("M-6 -76 L0 -90 5 -76 4 12 0 25 -5 12Z M-32 4 L-9 28 0 17 9 28 32 4 28 29 0 50 -28 29Z", p[0], p[2], 1.7);
    b.p("M0 -85 V10 M-15 26 L0 39 15 26", null, p[3], 1.8);
    kite(b, 0, 32, 11, p[1], white);
    kite(b, 0, 85, 11, p[0], p[2]);
}
function bladeRotor(b, t, p) {
    const h = lift(t), a = 13 * t + h * 2;
    b.glow(0, 0, 125, 125, p[1], .91);
    b.at(0, 0, -.34, h, .84 + .16 * h, () => {
        for (let j = 0; j < 3; j++) {
            const s = a - .94 * j - 1.57, r = 112 - 11 * j;
            b.arc(0,0,r,r,s - 4.3,s,9 - 2 * j,j ? p[2] : white);
            if (j && !b.light) b.alpha(.17, () => b.at(0,0,s + 1.57,.81,.91,() => forceEdge(b,p)));
        }
        b.at(0, 0, a, 1.07, 1, () => forceEdge(b,p));
    });
    b.star(0, 0, 16, p[3], 1.8, a);
    b.sparks(part(t, .19, .96),0,0,p[2],16,131);
}
function millionThrusts(b, t, p, a) {
    const h = lift(t);
    b.glow(0, 0, 124, 104, p[1], .88);
    b.at(0, 0, a, h, h, () => {
        for (let j = -3; j <= 3; j++) {
            const u = (t * 3.6 + .43 * j + 3) % 1;
            const y = j * 24, k = 1 - abs(.45 - u) * 1.43;
            ray(b,-104,y,-j * .104,162 + k * 69,6 + k * 4,p);
        }
        b.at(-15 + 19 * sin(t * 36),0,1.57,.78,.82,() => forceEdge(b,p));
        b.star(95,0,14 + 6 * sin(t * 31),white,1.71);
        b.sparks(part(t, .15, .94),96,0,p[2],16,113,PI,1.8);
    });
}

function phantomLift(b, t, p) {
    const h = lift(t, 0, .58), u = part(t, .17, 1);
    b.glow(0, -6, 109, 121, p[1], .94);
    b.at(-18, 9, -.39, h, h, () => {
        b.p("M-64 92 Q61 95 62 -112 Q118 0 69 64 Q37 101 -64 92Z", b.grad(0,85,0,-102,p[1],p[2],p[1] + "00"), p[2], 2);
        b.p("M-35 93 Q78 57 64 -91 Q101 58 -35 93Z", white);
    });
    for (let j = b.light ? 1 : 2; j >= 0; j--) {
        const k = lift(t - j * .065, 0, .58);
        b.alpha(1 / (1 + 3 * j), () => b.at(0, 21 - 33 * k, 2.72 - 2.33 * k + j * .38, 1, 1, () => forceEdge(b,p)));
    }
    b.sparks(u, 11, 71, p[2], 15, 162, -1.35, 1.4);
}
function chasingWave(b, t, p, a) {
    b.at(0, 0, a, 1, 1, () => {
        const h = lift(t);
        riftMouth(b,p,90,0,1.07 * h);
        for (let j = 0; j < 3; j++) {
            const u = part(t, j * .088, .68 + j * .11), x = -91 + 177 * u;
            const v = sin(PI * u);
            b.at(x, 0, 0, v, v, () => {
                b.p("M-46 -91 L41 -24 29 0 42 22 -46 93 9 4 -19 -2 7 -10Z", polish(b,p), p[3], 1.8);
                b.p("M-40 -85 L35 -21 19 -27Z M-40 86 L31 25 17 33Z", white);
            });
        }
        b.star(91,0,12 + 7 * sin(t * 29),white,1.7);
        b.sparks(part(t, .3, .92), 87, 0, p[3], 10, 109, PI, 2.1);
    });
}
function stinger(b, t, p, a) {
    const h = lift(t, 0, .49), u = part(t, .2, 1);
    b.at(0, 0, a, 1, 1, () => {
        b.glow(0, 0, 136, 70, p[1], .79);
        for (let j = 0; j < 3; j++) {
            const v = lift(t, j * .064, .49 + j * .064), r = (91 - 20 * j) * v;
            b.oval(-52 + j * 48, 0, r * .31, r, null, j % 2 ? white : p[2], 3.5 - 2 * v);
        }
        b.at(-39 + 65 * h, 0, 1.57, 1, .87, () => forceEdge(b,p));
        for (const i of both) ray(b, -108, i * 39, i * -.17, 204 * h, 4.8, p);
        b.star(119 * h, 0, 17, white, 1.6, -.15);
        b.sparks(u, 93, 0, p[3], 14, 144, PI, 1.11);
    });
}
function bladeVolley(b, t, p, a) {
    const h = lift(t);
    b.glow(0, 0, 119, 118, p[1], .84);
    b.at(0, 0, a, h, h, () => {
        for (let j = -4; j <= 4; j++) {
            const u = part(t, .042 * abs(j), .67 + .073 * abs(j)), x = -68 + 151 * u - abs(j) * 6;
            const y = j * (23 - 12 * u), k = .63 - abs(j) * .063;
            if (!b.lean) ray(b, x - 55,y + j * 3,-.065 * j,59,4,p);
            b.at(x, y, 1.57 - .11 * j, k, k, () => phantomBlade(b,p));
        }
        b.sparks(part(t, .39, 1), 93, 0, p[3], 11, 89, PI, 2.7);
    });
}
function ambushSwords(b, t, p) {
    const h = lift(t, .02, .4), u = part(t, .21, .96);
    b.glow(0, 0, 119, 118, p[1], .93);
    b.many(4, (i, a) => {
        const r = 98 - 47 * h + 13 * u;
        b.at(0, 0, a + .19 + .51 * (1 - h), 1, 1, () => {
            b.oval(r + 7, 0, 13, 39, p[0], p[2], 1.9);
            b.at(r, 0, -1.57, .54, .54, () => phantomBlade(b,p));
            if (!b.light) b.p("M61 -5 L116 -2 91 3 57 3Z", p[2] + "b8");
        });
    });
    pulseRing(b, u, p[3], 96);
    flash(b, part(t, .16, .69), p, 0, 0, .19, 1.1);
    b.sparks(u,0,0,p[2],16,121);
}
function mayRain(b, t, p) {
    b.glow(0, 4, 121, 125, p[1], .82);
    b.oval(0, 78, 117, 31, p[0] + "91", p[2], 1.5);
    for (let j = -2; j <= 2; j++) {
        const start = .11 + .091 * (j + 2), u = part(t,start,start + .216), x = j * 45;
        const y = -64 + 97 * u ** 2 - abs(j) * 6, z = 93 - abs(j) * 7;
        const h = lift(t, 0, .22);
        ray(b,x,-116,1.57,117 + y,5 * (1 - .67 * u),p);
        b.at(x,y,PI,.53 * h,.55 * h,() => phantomBlade(b,p));
        pulseRing(b, part(t,start + .183,start + .53), p[3], 41,x,z,.37);
        b.star(x,y + 57,5 + 11 * u,white,1.46);
    }
}
function splitWorld(b, t, p) {
    const h = lift(t, 0, .39), u = lift(t, .22, .87);
    for (const i of both) {
        const q = i > 0 ? palettes.azureFire : p;
        b.at(26 * u * i, 0, .18 * i * u, i * h, h, () => {
            b.p("M0 -102 A99 102 0 0 1 0 102 L26 25 4 -5 25 -42Z", b.rad(22,-15,107,q[2],q[0],q[1]), q[2], 2.3);
            b.p("M0 -102 L31 -42 9 -6 34 23 0 102 26 25 4 -5 25 -42Z", white);
            b.p("M45 -60 Q98 0 40 75 L78 4Z", q[2] + "94");
        });
    }
    b.at(18 + 24 * u, 0, .51, .7 * h, .78 * h, () => katana(b,palettes.ice));
    b.at(-14 - 22 * u, 0, .89, .93 * u, .92 * u, () => silverCane(b,p));
    slash(b,part(t,.05,.58),p,1.65);
    debris(b,part(t,.19,.97),p,0,0,16,129,8);
}

function lunarKick(b, t, p) {
    const h = lift(t, 0, .57), a = 2.56 - h * 3.44, u = part(t,.34,1);
    b.glow(0, 0, 120, 120, p[1], .91);
    b.at(0, 0, .39, h, h, () => {
        b.p("M-63 -90 A108 108 0 1 0 99 -37 C62 85 -93 55 -63 -90Z", polish(b,p), p[2], 2.1);
        b.p("M-63 -90 C-93 55 62 85 99 -37 C72 99 -108 64 -63 -90Z", white);
    });
    b.at(41 * cos(a),41 * sin(a),a - .71,.79,.8,() => greave(b,p));
    b.arc(0, 0, 118, 118, 2.56, a, 4.5, p[2]);
    b.star(112 * cos(a),112 * sin(a),18,white,1.4);
    b.sparks(1 - u,0,0,p[2],13,124);
}
function solarKick(b, t, p) {
    const h = lift(t, 0, .58), a = -3.31 + 3.41 * h, u = part(t,.25,1);
    b.glow(0, 0, 129, 128, p[2], .78);
    b.at(0,0,t * 2.1,h,h,() => {
        b.oval(0,0,81,81,b.rad(0,0,85,p[1],p[0],p[2]),p[3],2);
        b.many(12, (i,z) => b.at(0,0,z,1,1,() => {
            b.p("M-18 -86 Q1 -104 29 -122 L11 -93 18 -84Z", i % 2 ? p[2] : p[1], p[3], 1.4);
        }));
    });
    b.at(24 * cos(a), 24 * sin(a), a - .52,.88,.88,() => greave(b,p));
    b.arc(0,0,96,96,-3.31,a,6,white);
    pulseRing(b,u,p[3],101,86,0,.29,1.57);
    flash(b,part(t,.26,.73),p,95,0,0,.69);
}
function duplicateCharge(b, t, p) {
    const h = lift(t, 0, .45), u = part(t, .08, .91), k = cos(PI * u);
    b.glow(0, 0, 125, 122, p[1], .91);
    for (const i of both) {
        const x = i * (14 + 49 * abs(k)), y = i * 15 * k;
        b.at(x, y, i * .21 * k, h, h, () => {
            cardBack(b, i < 0 ? p : palettes.ice, 0,0,0,1.83);
            voidCrystal(b,p,0,0,0,1.88);
        });
        b.arc(0,0,111,45,4 * t + i,4 * t + 4 + i,3,i < 0 ? p[2] : white,.62 * i);
    }
    flash(b,part(t,.31,.72),p,0,0,-.4,.94);
    b.sparks(part(t,.39,1),0,0,p[2],12,119);
}
function shadeReturn(b, t, p) {
    const h = lift(t), u = lift(t, .18, .9);
    b.glow(0, -35, 107, 115, p[1], .82);
    b.oval(0, 76, 81 - 70 * u, 19 - 13 * u, "#030419", p[2], 1.9);
    for (let j = -2; j <= 2; j++) {
        const v = (t * 1.21 + .3 * j + 1) % 1;
        const path = z => [j * (13 + 31 * sin(z * PI)) * (1 - z * .54) + 17 * sin(z * tau + t * 4), 77 - 142 * z];
        b.ribbon(path, z => (6 - abs(j)) * sin(PI * z), j % 2 ? p[2] : p[1], 16);
        const [x,y] = path(v);
        kite(b,x,y,10 * h,p[1],white);
    }
    b.at(0,-54,0,2.69 * u,2.69 * u,() => b.p(suits[0],polish(b,p,18),p[3],1.2));
    b.star(0,-56,17 * u,p[2],1.62);
    pulseRing(b,part(t,.26,1),p[2],85,0,-44,.96);
}
function silverCane(b, p) {
    b.p("M-6 -70 H6 L4 79 0 111 -4 79Z", polish(b,palettes.silver), p[2], 1.65);
    b.p("M-5 -60 L0 -60 0 88 -2 67Z", white);
    b.p("M-6 -63 L-16 -71 -9 -85 -35 -93 -39 -86 -50 -90 Q-48 -105 -32 -104 L-4 -94 21 -99 43 -94 48 -85 15 -87 12 -75 6 -62Z", polish(b,p), p[3], 2);
    b.p("M-8 -61 H8 M-7 -53 H7 M-7 68 H7",null,p[3],3);
    kite(b,0,-83,11,p[1],white);
}
function canePierce(b, t, p) {
    const h = lift(t,0,.41), u = lift(t,.18,.82);
    b.glow(0,39,114,85,p[1],.88);
    for (const i of both) b.at(i * 22 * u,49,.19 * i * u,i,1,() => {
        b.p("M0 -17 L55 -34 84 -5 66 31 16 53 0 49 13 27 2 14 17 -4Z",polish(b,p),p[3],1.9);
        b.p("M5 40 L59 22 69 -3 44 10 52 -4 17 10",null,p[2],2);
    });
    b.at(48 * h - 54,-44 + 29 * h,-.71 + .44 * h,.98,.87,() => silverCane(b,p));
    b.sparks(part(t,.19,.99),9,55,p[3],16,107,-1.57,3.2);
    flash(b,part(t,.19,.73),p,9,57,.1);
}

// “V” · 雷、影、岩三种使魔分开用翼、电、爪与岩石来表现。
function stormRaptor(b, t, p) {
    const h = lift(t), u = part(t, .11, .83);
    b.glow(0, -19, 117, 121, p[2], .86);
    for (const i of both) {
        b.at(0, -29, i * (.56 - .62 * h + .15 * sin(11 * t)), i * h, h, () => {
            b.p("M0 -9 Q55 -53 116 -66 L73 -29 109 -36 65 -4 93 -6 48 19 63 23 4 32Z", polish(b,p), p[2], 2.1);
            b.p("M13 1 L94 -50 53 -17 19 11 57 2 9 23Z", "#081335", p[2], 1.7);
            b.p("M9 3 L46 -26 42 -18 95 -49 33 -3 40 -14Z", white);
        });
        if (u > 0 && u < 1) arcBolt(b,t,p,i * 79,-38,1.57 + i * .64,126,.74,i + 1);
    }
    b.at(0, -28, 0, h, h, () => {
        b.p("M-29 -29 L0 -18 24 -31 17 5 29 17 11 13 0 48 -14 13 -26 20 -18 -1Z",p[0],p[2],2.1);
        b.p("M-15 -9 L0 -1 15 -9 4 7 0 20 -5 6Z",white);
    });
    core(b,t,0,64,23 * h,p);
    pulseRing(b,part(t,.31,1),p[2],86,0,67,.41);
}
function stalkingShadow(b, t, p) {
    const h = lift(t, 0, .68), u = lift(t, .11, .59);
    b.glow(0, -9, 126, 98, p[1], .87);
    b.at(-15 + 27 * h, 9 - 17 * sin(PI * t), -.11, .86 + .14 * h, .83 + .17 * h, () => {
        b.p("M-60 -10 Q-48 -36 6 -31 L49 -32 59 -54 66 -39 83 -44 82 -24 107 -9 94 7 61 10 83 17 117 14 126 20 111 25 57 28 23 10 -27 7 -61 25 -103 40 -117 37 -105 31 -72 10 -56 -1 Q-99 6 -111 -24 Q-126 -59 -86 -60 Q-60 -59 -75 -45 Q-106 -61 -101 -31 Q-99 -6 -60 -10Z", "#080619", p[2], 2.6);
        b.p("M-45 -17 Q3 -37 38 -23 L10 -12 27 -21 -18 -10Z M48 -15 L68 -32 65 -23 89 -21 57 1Z",p[1]);
        b.p("M72 -18 L85 -17 82 -12Z",white);
        b.star(82,-15,8,p[2]);
    });
    for (let i = -1; i <= 1; i++) b.at(23 * i, 12, -.06 * i, u, u, () => {
        b.p("M61 -77 Q25 -7 -57 85 Q4 6 12 -18Z", p[1], p[2], 2.2);
        b.p("M51 -63 L8 1 -39 61Z", white);
    });
    b.sparks(part(t,.18,1),35,4,p[2],13,121,2.25,1.21);
}
function nightmareMeteor(b, t, p) {
    const h = lift(t, 0, .38), v = lift(t, .17, .54);
    b.glow(0, 21, 126, 115, p[1], .92);
    b.at(0, -38 + 47 * v, -.33 + .56 * h, .82 + .18 * v, .82 + .18 * v, () => {
        b.many(7, (j,a) => {
            const r = 107 - 42 * h;
            b.at(r * cos(a), r * sin(a), a + h, .67 + .33 * h, 1, () => {
                b.p("M-33 -18 L-3 -35 34 -19 29 18 -1 34 -35 17Z", polish(b,p), p[2], 2.1);
                b.p("M-33 -18 L-8 0 34 -19 -3 -35Z M-8 1 L-1 33 29 18 34 -19Z", p[0], p[2], 1.1);
            });
        });
        b.p("M-63 -42 L-26 -70 47 -61 75 -3 41 59 -27 67 -71 17Z", "#130d26", p[2], 3);
        b.at(0,0,0,h,v,() => {
            b.p("M-58 0 Q-4 -60 58 0 Q0 62 -58 0Z",p[1],p[2],2.4);
            b.oval(0,0,25,25,p[2],p[3],2);
            b.oval(0,0,6,23,p[0]);
            b.star(11,-12,13,white);
        });
    });
    debris(b, part(t, .26, 1), p, 0, 41, 17, 113, -11);
    pulseRing(b,part(t,.33,.97),p[2],128,0,74,.24);
}
function bindSource(b, t, p) {
    const h = lift(t, 0, .34), u = lift(t, .13, .87);
    b.glow(0, 0, 122, 116, p[2], .7);
    b.many(5, (i,a) => {
        b.at(0,0,a + 1.15 * u,h,h,() => {
            b.p("M0 -18 C-5 -76 109 -49 59 -116 Q94 -109 84 -67 Q78 -47 42 -46 Q9 -45 0 -18Z", "#0c041b", p[2], 1.6);
            b.star(67 * (1 - u), -109 + 82 * u, 9, p[3], 1.4);
        });
    });
    b.at(0, 0, 0, 3.32 * h, 3.32 * h, () => {
        b.p(suits[0],p[0],p[2],1);
        b.p("M-11 -7 Q-7 -10 -2 -4 L0 0 6 -10 13 -7 3 0 0 10 -4 1Z", polish(b,p,12),p[3],.53);
    });
    b.star(0,3,17 * u,white,1.74);
}
// 时之滞有独立的停顿段。冻结的是飞刀进度，帧循环和伤害结算都继续。
function arrestedTime(b, t, p) {
    const h = lift(t, 0, .35), u = lift(t, .55, .91), a = h * 3.9 + u * 1.64;
    b.glow(0, 0, 131, 128, p[1], .85);
    b.at(0, 0, .09, h, h, () => {
        b.oval(0,-99,16,18,null,p[3],5);
        b.p("M-9 -83 V-95 H9 V-83Z",p[3],p[0],1.6);
        b.oval(0,0,87,87,polish(b,palettes.brass,90),p[3],2);
        b.oval(0,0,77,77,b.rad(-7,-22,88,"#275878",p[0]),p[2],2);
        b.many(12, (i,z) => b.at(0,0,z,1,1,() => b.p(i % 3 ? "M-1 -69 H1 V-60 H-1Z" : "M-3 -71 H3 V-53 H-3Z", i % 3 ? p[2] : p[3])));
        for (let j = 0; j < 2; j++) b.at(0,0,j ? a : -.54 + a * .12,1,j ? 1 : .69,() => b.p("M0 -65 L5 -14 1 14 -2 14 -5 -14Z", j ? white : p[3]));
        b.oval(0,0,6,6,p[1],white,2);
    });
    b.many(6, (i,z) => {
        b.at(0,0,z + h * .81,1,1,() => {
            b.at(0,-105 + u * 99,1.28 - u * .84,h,h,() => {
                b.p("M0 -39 L7 -19 5 6 12 10 4 12 3 31 -3 31 -4 12 -12 10 -5 6 -7 -19Z", polish(b,palettes.silver,34), p[2], 1.6);
                b.p("M0 -36 L0 9 -5 -17Z",white);
                b.p("M-3 13 H3 V30 H-3Z","#234cb7",p[3],1.1);
            });
        });
    });
    flash(b,part(t,.6,.92),p,0,0,.28,1.08);
    pulseRing(b,part(t,.58,1),p[2],133);
}
function divineTear(b, t, p) {
    const h = lift(t), u = part(t,.16,.74), y = -35 + 104 * u * u;
    b.glow(0, y, 113, 91, p[2], .71);
    b.at(0, -33, 0, h, h, () => {
        b.p("M-113 -35 Q0 13 113 -35 L70 21 0 70 -70 21Z", polish(b,p,88), p[2], 1.9);
        b.p("M-80 1 Q0 -67 80 1 Q0 67 -80 1Z", p[0], p[3], 2.4);
        b.oval(0, 0, 29, 29, b.rad(3,-7,31,white,p[2],p[1]),p[3],2);
        b.oval(0, 0, 8, 24, p[0]);
        b.p("M-106 -22 L-86 -50 -43 -29 0 -86 43 -29 86 -50 106 -22 50 -15 0 -37 -50 -15Z", polish(b,p), p[2], 1.9);
        b.star(15,-11,12,white);
    });
    b.at(0, y + 37, 0, h, h, () => {
        b.p("M0 -33 C-6 -15 -22 2 -18 14 Q0 40 18 14 C22 2 6 -15 0 -33Z",b.rad(-6,0,26,white,p[2],p[1]),white,1.8);
        b.p("M-4 -14 Q-18 7 -8 12Z",white);
    });
    for (const i of both) b.arc(0,-4,112,112,i < 0 ? 3.38 : -.24,1.57 + i * .25,3,p[2]);
    b.sparks(part(t,.14,.94),0,8,p[3],16,104,1.57,2.41,32);
}


