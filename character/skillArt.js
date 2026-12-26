// 卡面短演出。公开技能编号只用于查表，绘制不访问游戏对象、随机数、牌面或联机接口。
// 图案 / 配色 / 动势。派生技与同名不同实现的技能各自指定入口。
const designs = {
    shuoye_mou_luozhu: "wave tide ward", // 洛渚
    shuoye_mou_xieyu: "drop jade swirl", // 澥宇
    shuoye_mou_shuiyue: "moon ice ripple", // 水月
    shuoye_mou_haolu: "lotus tide rain", // 浩露
    shuoyekuangren: "blade steel cut", // 狂刃
    shuoyecangyin: "scale jade ripple", // 沧吟
    shuoyelonglin: "scale tide ward", // 珑鳞
    shouyelongxiao: "wave amber burst", // 珑啸
    shuoyejinxuan: "scale sun orbit", // 金玄
    shuoyekuangyan: "chalice ruby burst", // 狂宴
    shuoyehuanghe: "fang amber swirl", // 荒合
    shuoyefushi: "flower mist rise", // 浮世
    shuoyeweilian: "yin plum swirl", // 威怜
    shuoyeliangjie: "wheel iris burst", // 量劫
    shuoyexiaxian: "void ice ward", // 下限
    shuoyeshushi: "flame azure cut", // 术式
    shuoyewuliang: "void royal orbit", // 无量
    shuoye_xuanyan: "cards sun orbit", // 宣言
    shuoye_jingtian: "comet sun burst", // 惊天
    shuoye_zhongji: "star royal surge", // 终极
    shuoye_ruli: "gate sun rise", // 人理
    shuoyechaoneng: "wing ruby surge", // 超能
    shuoyeqiuxin: "heart steel seal", // 求心
    shuoye_yuqi: "drop mist rain", // 雨泣
    shuoye_weituan: "wing mist rise", // 卫团
    shuoye_dinghan: "scroll ice seal", // 定汉
    shuoye_powei: "lance mist cut", // 破围
    shuoye_dengshen: "crown mist burst", // 登神
    shuoyedengshen: "crown ruby rise", // 登神
    shuoye_taoming: "mask rose orbit", // 讨命
    shuoye_renou: "thread mist rise", // 人偶
    shuoye_huishi: "scroll rose orbit", // 慧识
    shuoye_shenfen: "flame plum burst", // 神愤
    shuoye_feichi: "wing azure cut", // 飞驰
    shuoye_zhuangtian: "ammo steel rise", // 装填
    shuoye_yuedan: "aim ruby cut", // 约弹
    shuoye_ranshao: "flame amber surge", // 燃烧
    shuoye_tuji: "lance ruby cut", // 突击
    shuoye_chouyan: "thorn ruby seal", // 仇焰
    shuoye_molong: "dragon plum burst", // 魔龙
    shuoye_nupao: "flame ruby burst", // 怒咆
    shuoye_shouheng: "atom azure orbit", // 守恒
    shuoye_lichang: "shield iris ward", // 力場
    shuoye_poxi: "fang plum cut", // 魄袭
    shuoye_jieying: "flag amber seal", // 劫营
    shuoye_quedi: "lance steel surge", // 却敌
    shuoye_zhuifeng: "blade amber cut", // 椎坚
    shuoye_choujue: "flame amber rise", // 仇决
    dybl_shishan: "hourglass ruby cut", // 时删
    dybl_muming: "eye plum orbit", // 墓铭
    dybl_mengyan: "eye ruby seal", // 蒙眼
    shuoye_qunxing: "stars royal orbit", // 群星
    shuoye_qinxian: "harp mist ripple", // 琴弦
    shuoye_shangbian: "atom royal burst", // 熵变
    shuoye_xiezou: "music ice rise", // 协奏
    shuoye_xiaotiqin_skill1: "fiddle mist ripple", // 小提琴
    shuoye_xiaotiqin_skill2: "fiddle iris cut", // 小提琴
    shuoye_xianzong: "feather jade swirl", // 仙踪
    shuoye_tianya: "yin jade cut", // 天涯
    shuoye_fusheng: "lotus ice ripple", // 浮生
    shuoye_duchen: "feather sun rain", // 渡尘
    shuoye_benghuai: "gem plum burst", // 崩坏
    shuoye_yakong: "void iris cut", // 亚空
    shuoye_zhendang: "bolt royal ripple", // 震荡
    shuoye_xujie: "gate iris burst", // 虚界
    shuoye_guanxing: "stars ice orbit", // 观星
    shuoye_jiugong: "grid sun seal", // 九宫
    shuoye_wuxing: "wheel jade swirl", // 五行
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
    shuoye_shuangsheng: "butterfly ice swirl", // 双生
    shuoye_yongheng: "butterfly royal ward", // 永恒
    shuoye_laoyin: "gem iris seal", // 烙印
    shuoye_laoyin_zhongmo: "thorn plum seal", // 终末
    shuoye_laoyin_dansheng: "flower rose rise", // 诞生
    shuoye_kuanghuan: "music rose burst", // 狂欢
    shuoye_lianjin: "flask jade orbit", // 炼金
    shuoye_zhuyuan: "star iris rain", // 诸愿
    shuoye_eyao: "eye royal cut", // 恶曜
    shuoye_jingtu: "gate plum seal", // 净土
    shuoye_yimeng: "blade royal burst", // 一梦
    shuoye_sixiang: "flower ruby rain", // 四相
    shuoye_santu: "moon plum cut", // 三途
    shuoye_yuzhan: "blade iris rain", // 雨斩
    shuoye_fandu: "butterfly plum burst", // 反渡
    shuoye_jijia: "armor steel rise", // 机甲
    shuoye_zhongzhan: "aim azure burst", // 重战
    shuoye_abishu_skill: "cannon azure cut", // 阿比舒
    shuoye_qingsao: "cards ice swirl", // 清扫
    shuoye_zhongshen: "star azure orbit", // 众神
    shuoye_guanga: "lance ice burst", // 光啊
    shuoye_yixiang: "mask plum rise", // 意象
    shuoye_yinyu: "scroll iris swirl", // 隐喻
    shuoye_migong: "maze royal orbit", // 迷宫
    shuoye_xugou: "cards plum rain", // 虚构
    shuoye_mofang: "mask ice swirl", // 模仿
    shuoye_liixiang_chunai: "heart iris ward", // 纯爱
    shuoye_lingzhou: "scroll plum seal", // 灵咒
    shuoye_shenpan: "scales sun seal", // 审判
    shuoye_buqu: "thorn rose burst", // 不屈
    shuoye_fazhou: "scroll amber seal", // 法咒
    shuoye_kuimie: "hammer steel burst", // 溃灭
    shuoye_longqi: "dragon ruby orbit", // 龙契
    shuoye_shouzhishuzi: "crown ruby seal", // 兽之数字
    shuoye_huangjinjuchang: "theater amber rain", // 怀抱溶解的黄金剧场
    shuoye_sifu: "chain steel ward", // 死缚
    shuoye_woxin: "heart ruby burst", // 我心
    shuoye_tianxin: "eye steel cut", // 天心
    shuoye_kaiyan: "eye sun burst", // 开眼
    shuoye_hezou: "harp rose swirl", // 合奏
    shuoye_yuyin: "music plum ripple", // 余音
    shuoye_tanzhuang: "aim tide orbit", // 探装
    shuoye_jiuli: "grid azure surge", // 究理
    shuoye_zongyu: "heart amber swirl", // 纵欲
    shuoye_youji: "star amber cut", // 友击
    shuoye_qinzheng: "scroll sun rise", // 勤政
    shuoye_renkang: "shield jade ripple", // 仁抗
    shuoye_zhiyi: "thread rose swirl", // 织衣
    shuoye_caiyan: "scissors steel cut", // 裁研
    shuoye_zonglan: "scales steel orbit", // 纵览
    shuoye_fuzhu: "hammer amber seal", // 伏诛
    shuoye_zhigu: "chain plum ward", // 桎梏
    shuoye_weilong: "chain iris seal", // 围笼
    shuoye_yuanhun: "mask iris rise", // 怨魂
    shuoye_yuelong: "chain ruby burst", // 跃笼
    shuoye_yinzhan: "chalice ruby surge", // 饮战
    shuoye_zhongao: "flag ruby rise", // 忠傲
    shuoye_kuanggu: "fang ruby swirl", // 狂骨
    shuoye_yulei: "blade royal cut", // 御雷
    shuoye_shenxian: "bolt iris orbit", // 神现
    shuoye_huoying: "cards iris swirl", // 祸影
    shuoye_tianjizhijing_skill: "bolt plum cut", // 天殛之境
    shuoye_weitelumu_baoQuan: "fist ruby surge", // 维特鲁姆抱拳
    shuoye_weitelumu_chongji: "comet ruby cut", // 维特鲁姆冲击
    shuoye_wudi: "shield sun burst", // 无敌
    shuoye_weitelumu_bainian: "fist amber burst", // 维特鲁姆拜年
    shuoye_weitelumu_suohou: "chain amber seal", // 维特鲁姆锁喉
    shuoye_longhun: "dragon ice swirl", // 龙魂
    shuoye_juejing: "lance azure rise", // 绝境
    shuoye_chidan: "heart amber ward", // 赤胆
    shuoye_qinggang: "blade ice cut", // 青釭
    shuoye_shanxian: "feather mist rise", // 甚贤
    shuoye_tiewan: "fist steel seal", // 铁腕
    shuoye_feixing: "comet steel surge", // 维特鲁姆飞行
    shuoye_zitai: "armor steel ward", // 维特鲁姆姿态
    shuoye_silie: "claws ruby cut", // 维特鲁姆撕裂
    shuoye_poye: "lance sun cut", // 破夜
    shuoye_xinghuo: "flame sun rise", // 星火
    shuoye_shenmu: "feather sun rise", // 神牧
    shuoye_huizuo: "scroll jade burst", // 慧佐
    shuoye_jimou: "grid ice orbit", // 极谋
    shuoye_lantian: "stars sun swirl", // 揽天
    shuoye_shizhu: "eye amber swirl", // 噬主
    shuoye_zhouyou: "fist sun rise", // 肘友
    shuoye_sp_lingbo: "wave azure rise", // 凌波
    shuoye_sp_fulan: "wave ice swirl", // 浮岚
    shuoye_sp_youming: "moon tide surge", // 幽溟
    shuoye_chanliuzi_shenyi_jiang: "thread ruby rise", // 激昂
    shuoye_chanliuzi_yiti: "heart ruby ward", // 一体
    shuoye_chanliuzi_jifeng: "blade jade cut", // 疾风
    shuoye_chanliuzi_wupaizi: "music ruby cut", // 无拍子
    shuoye_chanliuzi_gengyi: "scissors ruby burst", // 更衣
    shuoye_chanliuzi_kuangbao: "flame ruby surge", // 狂暴
    shuoye_chanliuzi_buqu: "cards ruby ward", // 不屈
    shuoye_sp_chanliuzi_shuangjian: "scissors ruby cut", // 双剪
    shuoye_sp_chanliuzi_chousi: "thread plum cut", // 抽丝
    shuoye_sp_chanliuzi_qixue: "drop ruby burst", // 气血
    shuoye_chongxu: "feather jade rise", // 冲虚
    shuoye_miaojian: "blade jade surge", // 妙剑
    shuoye_lianhua: "lotus jade rise", // 莲华
    shuoye_ht_kehun: "gem royal orbit", // 刻魂
    shuoye_ht_liaotian: "wing royal surge", // 掠天
    shuoye_ht_shihui: "moon royal swirl", // 噬辉
    shuoye_ht_shizui: "hourglass plum seal", // 时罪
    shuoye_ht_chaoshen: "cards sun burst", // 超神
    shuoye_ht_duwang: "cards royal swirl", // 独往
    shuoye_ht_ruomeng: "butterfly iris rain", // 若梦
    shuoye_ht_kill: "star plum cut", // 击杀
    shuoye_hzyr_rongqi: "thorn ruby orbit", // 容器
    shuoye_hzyr_qikuo: "chain ruby seal", // 契阔
    shuoye_hzyr_sihaijiexiongdi: "fist rose ripple", // 四海皆兄弟
    shuoye_hzyr_zhanji: "blade ruby cut", // 斩击
    shuoye_shengyukongxin: "crown jade orbit", // 王·圣语空心
    shuoye_zaijian_taohuayuan: "flower jade rain", // 王·再见桃花源
    shuoye_sp_leyuan: "flower royal rise", // 乐园
    shuoye_sp_qiyuan: "stars rose rain", // 祈愿
    shuoye_wuwei: "lotus sun ripple", // 无为
    shuoye_jinmie: "flame ruby rain", // 烬灭
    shuoye_shenzhou: "wheel ruby seal", // 神咒
    shuoye_ranshang: "flame amber seal", // 燃殇
    shuoye_yugu: "yin sun swirl", // 御古
    shuoye_jietian: "gate ice surge", // 揭天
    shuoye_hytz_shenqi: "drop sun ward", // 神泣
    shuoye_wj_nashou: "cards steel orbit", // 拿手好戏
    shuoye_wj_jizhong: "aim ice seal", // 集中
    shuoye_wj_zhenmoren: "blueflame azure rise", // 真魔人
    shuoye_wj_moying: "mask azure rise", // 魔影
    shuoye_wj_shunshan: "wing ice cut", // 瞬闪
    shuoye_wj_moneng: "atom ice swirl", // 魔能
    shuoye_wj_yingliu: "drop azure rise", // 影流
    shuoye_wjv_shouzhang: "lance plum cut", // 手杖
    shuoye_wjv_griffon: "phoenix azure surge", // 雷电鸟格里芬
    shuoye_wjv_heibao: "panther plum swirl", // 暗影黑豹
    shuoye_wjv_emeng: "hammer plum burst", // 噩梦石头人
    shuoye_wjv_morenxin: "heart plum seal", // 魔人之心
    shuoye_v_heibao: "panther iris cut", // 暗影黑豹
    shuoye_v_heart: "heart plum surge", // 魔人之心
    shuoye_wj_ym_feixiang: "blade azure cut", // 飞翔斩
    shuoye_wj_ym_jizou: "blade steel surge", // 疾走居合
    shuoye_wj_ym_shangtiao: "lance ice rise", // 上挑坠击
    shuoye_wj_ym_xuwu: "clock azure seal", // 虚无刀界
    shuoye_wj_buqu: "shield steel rise", // 不屈
    shuoye_wj_ym_ciyuan: "void azure cut", // 次元斩
    shuoye_wj_bw_liuxing: "comet sun cut", // 流星脚
    shuoye_wj_bw_shenglong: "fist ice rise", // 升龙拳
    shuoye_wj_bw_handi: "hammer ruby burst", // 撼地烈狱
    shuoye_wj_my_xuanren: "blade ice swirl", // 旋刃
    shuoye_wj_my_baiwan: "lance azure rain", // 百万戳击
    shuoye_wj_my_shangtiao: "wing steel rise", // 魅影上挑
    shuoye_wj_my_jianqi: "blade royal surge", // 剑气追斩
    shuoye_wj_my_shenchong: "thorn iris cut", // 深冲利刺
    shuoye_wj_hj_jianzhen: "armory ice orbit", // 幻影剑阵
    shuoye_wj_hj_wanjian: "barrage azure rain", // 万箭齐发
    shuoye_wj_hj_jixi: "lance royal cut", // 急袭
    shuoye_wj_hj_wuyueyu: "barrage royal rain", // 五月雨
    shuoye_wj_shijie: "void plum burst", // “V的世界”
    shuoye_wj_bw_yuelun: "moon steel rise", // 月轮踢
    shuoye_wj_bw_rilun: "wheel sun ward", // 日轮踢
    shuoye_chanliuzi_shanren: "scissors ice cut", // 闪刃
    shuoye_tianheshengmangzhan: "sunblade sun surge", // 天河圣芒斩
    shuoye_huangshan_zhi: "bolt steel ward", // 荒闪
    shuoye_izayoi_dmgbuff: "clock ice ripple", // 时之滞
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
};
const times = { cut: 650, surge: 710, ward: 740, burst: 880, orbit: 920, rise: 810, seal: 825, rain: 960, swirl: 885, ripple: 790 };
export const durations = {};
const recipes = new Map();
for (const [id, spec] of Object.entries(designs)) {
    const [motif, color, move] = spec.split(" ");
    const key = "sy:" + id;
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
export function drawSkill(b, key, t, opt) {
    const { motif, colors, move } = recipes.get(key);
    const [dark, mid, light, gold] = colors;
    const hit = move === "seal" || move === "rain" ? .31 : .245;
    const enter = ease(part(t, 0, hit)), u = part(t, hit, 1), pop = ease(u);
    const pulse = sin(PI * u), fade = (1 - u) ** 2;
    const angle = Number.isFinite(opt.angle) ? opt.angle : -.55;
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
        case "barrage":
            for (let i = -2; i <= 2; i++) {
                const launch = ease(part(t, .07 * abs(i), .43 + .055 * abs(i)));
                b.at(30 * i, -42 + 62 * launch - 13 * abs(i), .23 + .08 * i, .94, .95 - .14 * abs(i), () => {
                    b.glow(0, 7, 12, 65, m, .75);
                    b.p("M-2 -48 H2 V33 H-2Z M0 -33 L-9 -51 -9 -68 0 -56 9 -68 9 -51Z", metal, l, 1);
                    b.p("M0 64 L-13 22 0 32 13 22Z", enamel, g, 1.65);
                    b.p("M0 61 V32 L10 25Z", white);
                    if (i % 2 === 0) shine(0, 52, 8);
                });
            }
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
        case "blade":
            mirror(b, () => b.at(0, 8, .26 + .57 * pop + .1 * enter, .91, .91, sword));
            shine(0, 6, 16);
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
        case "wave":
            b.at(0, 8, -.08 - pop * .18, 1, open, () => {
                b.p("M-87 27 C-26 38 -55 -51 9 -58 Q55 -63 66 -20 Q39 -38 37 -19 Q19 -31 11 -11 Q26 -8 14 9 C16 25 39 47 83 18 Q36 83 -31 42 L-68 50 -47 37Z", enamel, l, 2);
                b.p("M-80 30 C-6 22 -52 -49 10 -57 Q47 -57 66 -20 Q44 -42 37 -20 Q16 -31 12 -12 Q-5 -29 15 -46 C-21 -37 7 28 -80 30Z", l);
                b.p("M-57 32 C0 19 -24 -34 8 -41 C-8 -9 0 43 66 35 Q42 64 -16 39", null, white, 2);
                for (let i = 0; i < 5; i++) {
                    const r = i * 14 + 9;
                    b.oval(15 + r, -28 - 36 * pulse + (i - 2) ** 2 * 7, 2, 5, white, null, 0, .62);
                }
            });
            break;
        case "drop":
            b.p("M0 -67 C-11 -34 -40 -14 -40 13 A40 40 0 0 0 40 13 C40 -10 14 -35 0 -67Z", enamel, l, 2);
            b.p("M-3 -50 Q-54 19 -20 39 C-40 -9 -2 -12 -3 -50Z M-18 40 Q32 64 35 2 Q15 44 -18 40Z", l);
            b.at(0, 11, t, open, open, () => gem(0, 0, 21));
            shine(-20, -9);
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
        case "fang":
            mirror(b, () => {
                b.p("M0 -29 L42 -58 39 -34 61 -49 46 -7 26 13 21 29 0 49 0 36 12 18 17 -10Z", enamel, l, 1.8);
                b.p("M13 -21 L38 -19 21 -10Z M37 -1 Q38 32 6 58 L20 19Z", metal, g);
                b.p("M29 -18 L22 -15", null, white, 2.8);
            });
            for (let i = -1; i <= 1; i++) b.at(i * 24, i * 5, .64, 1, open + .2 * pop, () => {
                b.p("M0 -92 Q-17 -9 -7 76 L1 -18Z", l, white);
            });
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

        case "wheel":
        case "clock":
        case "aim": {
            const clock = motif === "clock", aim = motif === "aim";
            b.oval(0, 0, 54, 54, d + "9e", g, 2);
            b.oval(0, 0, 46, 46, null, l, 1);
            b.at(0, 0, clock ? 0 : spin + .7 * t, 1, 1, () => {
                b.many(clock ? 12 : 8, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    if (clock) {
                        b.line([0, -51, 0, i % 3 ? -43 : -37], i % 3 ? l : g, i % 3 ? 1.4 : 3.2);
                        if (!(i % 3)) gem(0, -57, 6);
                    } else if (aim) {
                        b.p("M-6 -64 L0 -32 6 -64 0 -58Z", i % 2 ? l : g);
                    } else {
                        b.p("M0 -9 L-6 -28 0 -46 6 -28Z M0 -54 L-8 -64 0 -74 8 -64Z", enamel, l, 1.45);
                        gem(0, -29, 7);
                    }
                }));
            });
            if (clock) {
                for (const a of [-1 + t * .8, 1.3 + enter * 3 + pop * 3]) {
                    b.at(0, 0, a, 1, a < 0 ? .69 : 1, () => b.p("M0 -42 L3 -6 0 11 -3 -6Z", white, g));
                }
            } else if (aim) {
                b.many(4, (i, a) => b.at(0, 0, a, 1, 1, () => {
                    b.line([0, -89, 0, -13], l, 1.6);
                    b.p("M-18 -80 L-60 -80 -80 -60 -80 -18", null, g, 2);
                }));
                b.oval(0, 0, 14 + 16 * spin, 14 + 16 * spin, null, l, 2);
            }
            jewel(0, 0, aim ? 6 : 10);
            break;
        }
        case "void":
        case "atom": {
            const atom = motif === "atom";
            const r = atom ? 19 : 40;
            b.oval(0, 0, r, r, d, l, 2);
            if (atom) jewel(0, 0, 15);
            else b.oval(0, 0, 35, 35, "#060416", m, 3);
            for (let i = 0; i < 3; i++) {
                const a = (atom ? i * PI / 3 : .23 * i) + t * (atom ? .84 : .27) - .7;
                b.at(0, 0, a, 1, 1, () => {
                    const rx = atom ? 76 : 99 - 8 * i, ry = atom ? 29 : 15 + 4 * i;
                    const phase = t * 5 + i * 2.09;
                    b.oval(0, 0, rx, ry, null, m, 2);
                    b.arc(0, 0, rx, ry, phase - PI, phase, atom ? 1.9 : 3.3, i === 1 ? g : l);
                    shine(rx * cos(phase), ry * sin(phase), 7);
                });
            }
            break;
        }
        case "flame":
            b.at(0, 14, 0, 1, 1 + .14 * sin(t * 17), () => {
                b.p("M-24 45 Q-70 24 -37 -32 Q-35 -14 -25 -11 C-36 -50 6 -48 -3 -89 Q35 -68 26 -23 Q51 -36 45 -51 C74 28 38 47 2 49Z", enamel, l, 2);
                b.p("M-20 35 Q-43 21 -31 -4 L-17 14 C-22 -15 7 -22 4 -53 Q27 -25 17 7 L38 -14 Q50 21 14 42Z", l);
                b.p("M-7 38 Q-17 24 9 -13 Q5 19 22 14 Q19 34 9 40Z", white);
            });
            shine(2, 39, 16);
            break;
        case "cards":
            for (const i of [-1, 1, 0]) b.at(i * 33 * open, abs(i) * 6, .35 * i * open, .94, .94, () => {
                b.p("M-23 -40 L23 -40 29 -34 29 35 23 41 -23 41 -29 35 -29 -34Z", enamel, l, 2);
                b.p("M-23 -20 L-23 23 -12 34 12 34 23 23 23 -20 12 -34 -12 -34Z", null, g, 1);
                gem(0, 0, 20, i * .23);
                b.oval(-21, -32, 2, 2, white);
                b.oval(21, 32, 2, 2, white);
            });
            shine(3, -3);
            break;
        case "comet":
            b.at(0, 0, -.55 + .18 * t, open, 1, () => {
                b.p("M-128 -2 L-47 -13 -69 -19 26 -25 Q58 -23 59 0 Q54 33 20 25 L-86 18 -43 8Z", enamel, l, 1.9);
                b.p("M-117 -1 L0 -8 16 -18 1 -5 47 0 12 15 -10 4Z", metal);
                b.oval(29, 0, 19, 19, m, g, 2);
                b.star(29, 0, 43, white, .69, .33 * t);
            });
            break;
        case "star":
        case "stars": {
            const cluster = motif === "stars";
            if (cluster) {
                const points = [-75, -25, -32, -56, 0, -4, 39, -27, 74, 4, 23, 55, 0, -4, -41, 29, -75, -25];
                b.line(points, l, 1.4);
                for (let i = 0; i < 12; i += 2) shine(points[i], points[i + 1], 7 + 3 * sin(i + t * 7));
            }
            b.at(0, cluster ? -4 : 0, -.6 * spin + t * .39, cluster ? .55 : 1, cluster ? .55 : 1, () => {
                b.many(8, (i, a) => b.at(0, 0, a, 1, i % 2 ? .58 : 1, () => {
                    b.p("M0 0 L-13 -15 0 -70 13 -15Z", enamel, g, 1.4);
                    b.p("M0 -67 L0 0 -12 -15Z", l);
                }));
                jewel(0, 0, 15);
            });
            break;
        }
        case "gate":
            b.p("M-43 53 L-43 -26 Q0 -88 43 -26 L43 53Z", d, l, 2);
            mirror(b, () => {
                b.at(43, 0, 0, .95 - .7 * pop, 1, () => {
                    b.p("M0 -30 L-43 -59 -43 53 0 49Z", enamel, g, 1.6);
                    b.p("M-20 -26 L-7 1 -20 32 -34 1Z", null, l, 2);
                });
                b.p("M47 -36 L64 -22 58 -9 58 41 68 52 42 52 46 38Z M0 -75 L67 -33 60 -28 0 -58Z", metal, g, 1);
                b.line([52, -11, 52, 40], d, 2);
                b.line([0, 56, 73, 56], g, 2.5);
                b.line([0, 62, 84, 62], l, 1.7);
            });
            b.glow(0, 3, 33 * pop, 93, l, pop);
            shine(0, -4, 21 * pop);
            break;
        case "wing":
        case "butterfly": {
            const butterfly = motif === "butterfly";
            const spread = open * (1 - .22 * sin(PI * 3 * t) ** 2);
            mirror(b, () => b.at(0, 0, -.2 * spin, spread, 1, () => {
                if (butterfly) {
                    b.p("M5 8 Q23 -59 77 -51 Q84 -10 41 9 C68 45 18 67 5 8Z", enamel, g, 1.8);
                    b.p("M6 8 L65 -40 Q57 4 6 8 L45 -39 M8 10 Q37 9 39 37 Q23 34 8 10", null, l, 1.6);
                    b.oval(42, -18, 8, 11, d, l, 1, .7);
                    gem(42, -18, 8, .7);
                    b.p("M0 0 Q4 -24 21 -28", null, g, 1.5);
                    shine(64, -40, 6);
                } else {
                    for (let i = 4; i >= 0; i--) b.at(9 + i * 2, 0, .94 + .34 * i - pop * .18, .58, 1.45 - i * .16, feather);
                }
            }));
            gem(0, 1, butterfly ? 21 : 35);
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
        case "thread":
            for (let i = 0; i < (b.light ? 5 : 8); i++) {
                const a = i * .4 + t * .52;
                b.at(0, 0, a, 1, open, () => {
                    b.p("M-83 -6 C-41 -97 42 94 83 7 C35 96 -46 -93 -83 -6Z", null, i % 2 ? g : l, 1.45);
                    gem(81, 8, 6, a);
                });
            }
            jewel(0, 0, 10);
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
        case "harp":
            for (let i = -3; i <= 3; i++) {
                const x = i * 8;
                b.line([x, -29, x + 3 * sin(22 * t + i), 0, x * .71, 31], i % 2 ? l : g, 1.45);
            }
            mirror(b, () => {
                b.p("M0 51 Q42 44 46 17 C52 -13 31 -31 59 -46 C29 -67 17 -31 30 -9 Q52 23 0 31Z", enamel, g, 2);
                b.p("M0 -33 L39 -39 41 -29 0 -26Z", metal, g);
                b.p("M4 39 Q48 34 40 0", null, l, 2);
            });
            jewel(0, 39, 10);
            shine(-23 + pop * 46, -9, 10);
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
        case "bolt":
            b.at(0, 0, .1 * sin(22 * t), 1, open, () => {
                b.p("M-8 -72 L-48 5 -14 4 -39 90 52 -24 12 -19 46 -76Z", enamel, l, 3);
                b.p("M3 -67 L-29 -3 0 -6 -25 64 32 -15 0 -10 36 -70Z", metal);
                b.p("M-32 -31 L-53 -10 -49 -21 -73 4 M33 17 L53 -9 50 10 83 -26 68 -17", null, white, 1.9);
                shine(0, -5, 19);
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
        case "hammer":
            b.at(0, 3, -.88 + enter * 1.4 + .2 * pop, 1, 1, () => {
                b.p("M-6 -28 L-7 65 7 65 6 -28Z", metal, g);
                b.p("M-53 -49 H53 V-5 H-53Z", enamel, g, 2);
                mirror(b, () => b.p("M30 -57 H48 V2 H30Z M34 -53 H42 V-2 H34Z", metal, g, 1.5));
                gem(0, -27, 19);
                shine(41, -14);
            });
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


