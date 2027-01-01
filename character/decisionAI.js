import { game, get, lib, ui, _status } from "noname";
import { archivePlans, archiveOrder, archiveAttack, archiveReserve } from "./jiushe/turnAI.js";

// 只在本地 AI 的选择事件上装评分器。不写技能、卡牌、玩家或原型。
// 三列分别是普通出牌偏好、优先尝试的技能（仍须原 AI 愿意发动）、策略说明。
// 共享偏好按机制分组；有独立计数、卡序、代价的武将另在下方判断。
export const plans = {
    mieba: ["equip hit", "mb_glove_use", "先穿专属装备，再用宝石和伤害牌"],
    mieba_boss: ["hit strip", "mb_boss_glove_use", "双刃刀压制响应，优先击杀"],
    altair: ["cycle", "sy_alt_compose sy_alt_zongdao", "先作曲布刀，保留军刀供铸源"],
    sp_diyabolo: ["strip hit", "", "先拆防具，伤害优先收割解锁人格"],
    nutaocanglan: ["heal hit", "canghai", "残血先处理沧海，保留永蚀的体力余量"],
    huoguang: ["hit", "", "兵临城下集中击杀以续狂刃"],
    wuxinchan: ["equip strip", "", "装备与废槽配合，优先拆有装备的敌人"],
    weiyue: ["hit", "", "尽早以伤害牌开局触发潇湘"],
    wujishengwu: ["slash", "tuoshi", "拓世优先封印或少牌敌人，随后连杀"],
    zhenshiqiaotelude: ["hit", "kuangyan", "狂宴估算失血与护甲，先抓刷新机会"],
    miaoshitiannv: ["cycle hit", "weilian", "浮世按技能独立价值取舍，威怜补输出"],
    wutiaowu: ["cycle", "shushi wuliang", "术式先补牌，无量优先限制满手敌人"],
    u_aoerjiamali: ["hit", "", "宣言按花色选，惊天留到有补牌差或能击杀"],
    puni: ["cycle", "pn_lunhui", "先换封印再魔闪，不轻易消耗最后一血"],
    tianqixinghun: ["slash", "", "优先利用星盘增加的杀次数，梦觉给友方"],
    zuguoren: ["hit", "", "优先旧牌，利用无次数与增伤"],
    puqishenfu: ["strip", "baishe", "黑牌留无懈，白蛇控制后输出"],
    kongyuanxingzhe: ["", "yueshi", "按五个手牌位置安排顺序，阅世比较回装与雷伤"],
    xier: ["hit", "shuangsheng", "先开双生，再按能否追击决定烙印"],
    shuoye: ["cycle", "bazhen wuxing", "九宫留救命牌，五行按血线、手牌和已有加成选择"],
    kongzhilvzhe: ["cycle", "xujie", "交替牌类积攒空，临近十四优先留给虚界"],
    fuhua: ["cycle", "tianya", "体力上限低时保守使用天涯，渡尘沿用斩杀判断"],
    xingti: ["", "lianjin", "交错出牌类别触发狂欢"],
    yuanlv: ["cycle", "shangbian", "优先同花色星，熵变按具体牌评估目标"],
    ying: ["cycle", "eyao", "先处理愿区，再补充手牌"],
    diyabolo: ["slash", "dybl_mengyan", "有杀且能承受代价才发动蒙眼"],
    wenyang: ["hit", "zhuifeng", "椎坚抢牌，优先打入濒死触发仇决"],
    luxi: ["hit", "geming_use", "优先伤害与濒死收益，低血保命以免使命失败"],
    zhende: ["equip", "molong", "先补防具，避免低血怒咆"],
    aertuoliya: ["cycle hit", "yuedan_use", "飞驰过牌并优先利用弹药"],
    taikongyishitaer: ["", "shenhe_use", "优先已记录点数触发闪耀，再用环区"],
    kongqirinai: ["basic slash", "zhongmu", "优先打出基本牌蓄力，再开终幕"],
    huangquan: ["slash", "", "先用实体杀，雨斩避免吞掉整手优质牌"],
    feiniaomashi: ["strip", "jijia zhongzhan_use", "先装阿比舒，能追击且不急需闪时再用重战"],
    ailisi: ["cycle", "qingsao", "清扫先于常规出牌，保留复活所需资源"],
    xugouji: ["cycle trick", "", "锦囊和摸牌优先，维持隐喻与迷宫选项"],
    fengchuanxiangzi: ["heal cycle", "", "优先恢复和补牌，维持幸福度"],
    chongtiansiling: ["", "juedao", "优先未记录类别以集齐无明"],
    weiershi: ["hit", "qiyuan", "祈愿按实际层数收割，其次争取距离二收益"],
    yiguyoutai: ["hit", "zhenyanxiangai juzhou", "先处理里香复活，具咒避免无收益牺牲"],
    ruolian: ["heal strip", "", "恢复后控牌，让审判保留原目标分析"],
    chengjinji: ["cycle hit", "", "优先过牌和兑现坐杀奖励"],
    dilutianfeng: ["slash", "", "按法咒四分之一上限估算击杀，优先杀触发锋毫"],
    leinhaite: ["heal hit", "", "先脱离额外伤害的危险血线再进攻"],
    longyan: ["heal hit", "", "按龙契转换后的牌名评估，残血先用桃"],
    lixin: ["equip", "lx_huiren lx_guangyi", "有人掉血前优先灰刃，形态技按原条件发动"],
    lx_guang: ["cycle", "lx_guangyi", "保留杀闪组合供光翼，沿用希望的专用按钮判断"],
    lx_an: ["heal hit", "", "撕裂前保留体力，暗影强化优先交给伤害牌"],
    shengyuxieyan: ["strip", "jingshi", "先净世拆牌触发圣邪，降低低效伤害优先级"],
    nilu: ["cycle", "shouzhishuzi", "先补牌保证两牌转化成本"],
    majunke: ["heal hit", "", "为代伤保血，先打出可触发我心的牌"],
    yuantoushanwo: ["cycle strip", "", "保留应对天心的手牌，优先控牌"],
    shebengnainyin: ["equip", "", "优先补齐空装备栏触发合奏"],
    quanmoutianbaohuo: ["cycle", "", "优先已探装牌名，弃牌保留高点数拼点"],
    mankanshizhenzi: ["", "", "优先非金伤害牌，纵欲绑定高输出角色"],
    luotong: ["", "qinzheng", "优先与上一张同类，利用仁抗额外出牌"],
    yizhisilang: ["equip", "zhiyi", "先装备防具再利用裁研"],
    richekuanjian: ["strip hit", "cisi", "赐死选择敌人，兼顾移牌与伤害记录"],
    bojiaoyang: ["strip slash", "yuelong weilong", "先攒跃笼，再围住适合进攻的敌人，优先在笼内出杀"],
    ifwutiaowu: ["heal", "if_canghe if_wuliang", "利用桃触发反转，保留不同花色供向北"],
    weiyan: ["hit", "zhuangshi", "壮誓压血后追击，优先完成击杀"],
    leidianyayi: ["slash", "huangshan", "天殛优先黑牌，荒闪用余牌，低血保留最后一张闪"],
    lusijian: ["hit", "lsj_bafeng lsj_wujun", "先剪纸，伤害积攒启，观气运保留原判定"],
    sanlunxia: ["hit", "yinliu", "阴流封技后集中进攻"],
    nuolan: ["cycle", "zhengfu", "先征服补牌，再处理同名牌"],
    make: ["hit", "weitelumu_suohou", "优先锁住可保留的同名牌，不随意打掉锁牌"],
    zhaoyun: ["slash", "longhun", "杀优先有武器者，保留红桃救援"],
    cuige: ["slash cycle", "", "按姿态的高出杀额度连续压制"],
    cuige_boss: ["slash hit", "", "优先连续攻击残血敌方触发撕裂"],
    dihuangzhirong: ["hit", "", "优先攻击已有讨标记的角色"],
    shenguojia: ["trick cycle", "", "优先锦囊与补牌，神牧保留原护甲评估"],
    huangtian: ["cycle", "busheng", "先用不胜抽奖，防止误伤同阵营"],
    sp_nutaocanglan: ["heal hit", "", "低血先回复，优先兑现浮岚增益"],
    mou_nutaocanglan: ["hit", "mou_haolu", "优先打出明置水，浩露保留原目标分析"],
    chanliuzi: ["heal", "chanliuzi_shenyi chanliuzi_shanren", "神衣先过牌，衍生技耗尽时检查自伤风险"],
    sp_chanliuzi: ["hit", "sp_chanliuzi_qixue", "伤害优先有装备的敌方以触发抽丝"],
    leiyi: ["", "", "优先未记录花色完成天明闪"],
    liangyishi: ["hit", "", "优先伤害有手牌的敌人触发魔眼"],
    sunhanhua: ["heal hit", "", "互杀后优先回血，再利用妙剑拆牌"],
    tianxundao: ["hit slash", "", "利用宁论获得的出杀和伤害加成"],
    huan_tianjiangshi: ["cycle", "ht_duwang", "独往先重铸，时罪保留关键锦囊"],
    shenganning: ["strip", "poxi", "魄袭先看手牌多的敌人，优先破坏防御"],
    shi_nutaocanglan: ["slash equip", "", "用水提高出杀量，优先防具和攻击"],
    huzhangyuren: ["hit", "hzyr_zhanji", "契阔封锁敌人补牌，优先斩杀宿主"],
    zhanyingkaluosi: ["heal hit", "", "先回复触发虐饕并预留圣战代价"],
    guangyingkaluosi: ["hit", "", "天河圣芒斩按补牌回血收益及后两回合代价发动"],
    shengguangmonika: ["cycle", "sykx_use", "先用可用明牌，桃花源保护友方"],
    sp_weiershi: ["hit", "", "优先消耗手牌利用受伤角色的手牌下限"],
    chunyeying: ["cycle", "yongchenquan", "优先补牌凑同名，保留成对转化素材"],
    wuweijuezhe: ["", "", "无为从弃牌候选中取可用牌，最后一点上限不支付"],
    xituo: ["hit trick", "", "先用会引发响应的伤害牌，配合神咒"],
    qiaolienide: ["", "jietian", "模拟御古后血量、手牌与揭天连杀数"],
    v: ["hit", "v_heibao_use", "优先攻击够不到自己的敌方，利用影"],
    weijier: ["", "wj_zhenmoren wj_moying", "集中强化留给伤害或回复，低牌量慎召魔影"],
    wj_moying: ["hit", "", "魔影优先替本体压低敌方血量"],
    wj_v: ["hit", "wjv_heibao_use", "先用双影，再利用梦魇距离增伤"],
    izayoi: ["slash hit", "", "优先飞刀压制手牌，保留最后一张防守牌"],
    hunyuantianzun: ["strip hit", "", "拆牌推进堕世，辛离场后优先伤害"],
    liixiang: ["heal hit", "", "优先维持续航，配合本体压低敌人上限"],
};

const short = id => id.replace(/^shuoye_?/, "");
const profiles = new Map(Object.entries(plans).map(([id, [cards, skills]]) =>
    ["shuoye_" + id, { id, cards: new Set(cards.split(" ")), skills: new Set(skills.split(" ")) }]));
for (const [id,[cards,skills]] of Object.entries(archivePlans)) {
    profiles.set(id,{ id, archive:true, cards:new Set(cards.split(" ")), skills:new Set(skills.split(" ")) });
}
profiles.set("syjs_nuo",profiles.get("syjs_nuoji"));
const clonePlan = {id:"zhihai",cards:new Set(["heal","hit"]),skills:new Set()};
const profile = p => profiles.get(p.name1) || profiles.get(p.name) || profiles.get(p.name2) ||
    (String(p.name1 || p.name).startsWith("shuoye_zhihai_") ? clonePlan : null);
const hand = p => p.countCards("h");
const armor = p => p.hujia || 0;
const life = p => p.hp + armor(p);
const hurt = p => Math.max(0, p.maxHp - p.hp);
const relation = (p,t) => t === p ? 6 : get.attitude(p,t);
const enemy = (p,t) => relation(p,t) < 0;
const stored = (p,key,value) => Array.isArray(p.storage?.[key]) && p.storage[key].includes(value);
const damage = card => !!get.tag(card,"damage");
const ready = (p,name) => p.countCards("h", { name }) > 0;
const dangerous = p => life(p) <= 2;
const rescue = p => ready(p,"tao") || ready(p,"jiu");
const has = (p,s) => !!p.hasSkill(s);
const tagged = (c,key) => !!c.hasGaintag?.(key);
const focus = t => (life(t) <= 1 ? 4 : life(t) <= 2 ? 2 : 0) + (hand(t) === 0 ? 1 : 0);
const enemies = p => game.players.filter(t => t !== p && t.isIn() && enemy(p,t));
const known = (p,t) => t === p || t.isUnseen?.() !== true;
// 辩阴只托管这一名角色，不会切换全局 auto，联机时也仍保留原连接。
const isBot = e => !game.online && e.player && !e.isMine() && !e.isOnline() && !e.player._trueMe &&
    !e.player.isUnderControl?.() && !e.player.isMad?.() &&
    ((!e.player.ws && (e.player !== game.me || _status.auto === true)) || e.player.hasSkill("syjs_auto"));

function cardOrder(p,plan,c,base) {
    // 只重排引擎已经愿意使用的牌，避免把负收益牌变成可用牌。
    if (!(base > 0) || !c) return base;
    const {id,cards} = plan;
    const name = get.name(c,p), type = get.type2(c), hit = damage(c);
    const heal = name === "tao" && hurt(p) > 0;
    let n = 0;
    if (heal && dangerous(p)) n += 6;
    if (cards.has("heal") && heal) n += 2;
    if (cards.has("hit") && hit) n += 0.9;
    if (cards.has("slash") && (name === "sha" || name === "shuoye_feidao_card")) n += 1.6;
    if (cards.has("cycle") && ["wuzhong","wugu","zengbin"].includes(name)) n += 1.6;
    if (cards.has("strip") && ["shunshou","guohe","zhujinqiyuan"].includes(name)) n += 2.1;
    if (cards.has(type)) n += 1.1;
    if (plan.archive) n += archiveOrder(p,id,c,name,type,hit);
    switch (id) {
        case "bojiaoyang":
            if (name === "sha" && p.hasMark("shuoye_yuelong") && p.storage.shuoye_weilong_caged) n += 2;
            break;
        case "kongyuanxingzhe": {
            const slot = p.getCards("h").indexOf(c) + 1;
            if (slot === 1 && hit) n += 3;
            if (slot === 2 && name === "sha") n += 4;
            if (slot === 4 && (hit || heal)) n += 4.5;
            if (slot === 5) n -= 3;
            break;
        }
        case "leiyi": {
            const state = lib.skill.shuoye_tianmingshan.getState(p);
            const suit = get.suit(c,p);
            if (lib.suit.includes(suit) && !state.record.includes(suit)) n += 1 + state.record.length;
            break;
        }
        case "luotong": if (p.storage.shuoye_renkang_last === get.type(c)) n += 2; break;
        case "xingti": if (p.storage.shuoye_kuanghuan_mark && type !== p.storage.shuoye_kuanghuan_mark) n += 2; break;
        case "kongzhilvzhe": if (p.storage.shuoye_benghuai_record && type !== p.storage.shuoye_benghuai_record) n += 2.5; break;
        case "chongtiansiling": if (!stored(p,"shuoye_wuming_used",get.type(c))) n += 2; break;
        case "taikongyishitaer": if (stored(p,"shuoye_yuanchu",get.number(c,p)) && has(p,"shuoye_shanyao")) n += 2.5; break;
        case "quanmoutianbaohuo": if (stored(p,"shuoye_tanzhuang",name)) n += 1.6; break;
        case "mankanshizhenzi": if (hit) n += tagged(c,"shuoye_jin") ? -2 : 2; break;
        case "mou_nutaocanglan": if (tagged(c,"shuoye_mou_luozhu")) n += 2; break;
        case "make": if (tagged(c,"shuoye_weitelumu_suohou") && !heal) n -= 2; break;
        case "zuguoren": if (lib.skill.shuoyechaoneng.isOld(c,p)) n += 2; break;
        case "weijier": if (p.countMark("shuoye_wj_jizhong_power")) n += hit || heal ? 4 : -1; break;
        case "shengyuxieyan": if (hit && name !== "jiu") n -= 1; break;
        case "chunyeying": if (p.countCards("h",{name}) >= 2 && !heal) n -= 1; break;
        case "lixin": if (hit && has(p,"shuoye_lx_huiren")) n -= 0.8; break;
        case "lx_an": if (hit && has(p,"shuoye_lx_anye_buff")) n += 3; break;
        case "sp_weiershi": if (hand(p) <= 2 && hit) n += 1; break;
        case "izayoi": if (dangerous(p) && hand(p) === 1 && hit) n -= 2; break;
        case "wenyang": if (hit && name === "sha" && ready(p,"jiu")) n -= 1; break;
        case "huangquan": if (name === "sha" && get.nature(c) === "thunder") n += 2; break;
    }
    return Math.max(0.05,base+n);
}

function jietian(p, foes) {
    const dh = p.hp - Math.max(1,hurt(p));
    const dc = hand(p) - Math.max(1,Math.abs(hand(p)-p.maxHp));
    if (dh > 0 && dc > 0) {
        const kills = foes.some(t => life(t) <= dh+dc && p.canUse({name:"sha",isCard:true},t));
        return kills || (p.hp-dh >= 2 && foes.some(t => p.canUse({name:"sha",isCard:true},t))) ? 11 : 0;
    }
    return dh <= 0 && -dh*2-dc > 0 ? 9 : 0;
}

function skillOrder(p,plan,k,base,foes) {
    const h = hand(p), gap = Math.max(0,p.maxHp-h);
    const finish = n => foes.some(t => t.hp <= n);
    switch (k) {
        case "jietian": return jietian(p,foes);
        case "huangshan": {
            const cards = lib.shuoyeLei.shanCards(p);
            if (!foes.length || (dangerous(p) && cards.length <= 1)) return 0;
            if (!cards.some(c => !lib.shuoyeLei.keepForWeapon(c,p) && !["tao","wuxie"].includes(get.name(c,p)))) return 0;
            return 3.4;
        }
        case "lx_guangyi": if (dangerous(p) && p.countCards("h",{name:"shan"})===1) return 0; break;
        case "ht_shizui": {
            const pair=lowPair(p,plan,p.getCards("he"));
            return pair && pair.cost<13 ? 5.8 : 0;
        }
        case "tuoshi": return foes.length ? 8.4 : 0;
        case "shuangsheng": return 12;
        case "wuxing": return p.countMark("shuoye_jiugong") ? 11 : 0;
        case "qiyuan": return !foes.length ? 0 : finish((p.storage.shuoye_qiyuan_stack || 0)+1) ? 14 : 8;
        case "cisi": return foes.length ? 7 : 0;
        case "shangbian": return p.getExpansions("shuoye_qunxing").some(c =>
            !stored(p,"shuoye_shangbian_used",get.suit(c))) ? 7 : 0;
        case "weitelumu_suohou": return foes.length && h && !p.storage.shuoye_weitelumu_suohou ? 9 : 0;
        case "jingtian": {
            const ruli = has(p,"shuoye_ruli_buff");
            if (!foes.length || (!ruli && p.hp <= 1)) return 0;
            if (ruli && hurt(p)) return 14;
            if (!gap) return 0;
            return finish(gap) ? 14 : gap >= 2 && p.hp > 2 ? 6 : p.hp > 2 ? 0.6 : 0;
        }
        case "kuangyan": {
            const amount = armor(p)+hurt(p);
            if (!foes.length) return 0;
            if (finish(amount) || p.hp <= 2 && amount) return 14;
            return amount >= 2 && gap >= 2 ? 8 : amount && gap ? 1 : 0;
        }
        case "tianheshengmangzhan":
            if (!foes.length || h > p.maxHp+1 && !dangerous(p)) return 0;
            return hurt(p) >= 2 || gap >= 3 || hurt(p) && gap >= 1 ? 10 : 0;
        case "chanliuzi_shenyi":
            if (p.hp <= 1 && !armor(p) && !lib.shuoyeChan.leftSkills(p).length &&
                String(p.storage.shuoye_chanliuzi_jiang_round) === lib.shuoyeChan.roundId() && !rescue(p)) return 0;
            break;
        case "jijia": return base > 0 ? 10 : base;
        case "zhongzhan_use": {
            const attacks=p.getCards("h").filter(c=>["sha","juedou"].includes(get.name(c,p)));
            if (!attacks.some(c=>foes.some(t=>p.canUse(c,t)))) return 0;
            return dangerous(p) && ready(p,"shan") && !finish(1) ? 0 : 8.6;
        }
        case "weitelumu_baoQuan": {
            // 此处只改变发动时机，原技能仍负责同名、转化和目标合法性。
            const names=new Set();
            for (const c of p.getCards("h")) {
                const name=get.name(c,p);
                if (names.has(name) && (name==="tao" && hurt(p)>=2 ||
                    damage(c) && foes.some(t=>life(t)<=2 && p.canUse(c,t)))) return 8;
                names.add(name);
            }
            return base;
        }
        case "hzyr_qikuo": return foes.length ? 9 : 0;
        case "pn_moshan":
            if (p.hp <= 1 && !has(p,"shuoye_pn_shengming") && !rescue(p)) return 0;
            break;
        case "laoyin": if (p.maxHp <= 2 || !foes.length) return 0; break;
        case "tianya": if (p.maxHp <= 2) return 0; break;
        case "nupao": if (p.hp <= 1) return 0; break;
        case "dybl_mengyan":
            if (!ready(p,"sha") || p.hp <= 1 && !p.countCards("h",{suit:"heart"})) return 0;
            break;
        case "yuzhan":
            if (h > 2 && (rescue(p) || !finish(2))) return 0;
            break;
        case "wj_moying": if (h <= 1 && dangerous(p)) return 0; break;
        case "zhendang": if (p.countMark("shuoye_benghuai") >= 12 && has(p,"shuoye_xujie") && !p.awakenedSkills?.includes("shuoye_xujie")) return 0; break;
        case "poxi": return foes.some(t => hand(t)) ? 9 : 0;
        case "wuliang": return foes.some(t => hand(t) >= t.maxHp && !has(t,"shuoyewuliang_block")) ? 10 : 0.3;
    }
    return base > 0 && plan.skills.has(k) ? base + 1.3 : base;
}

function elements(t) {
    const h = hand(t);
    return {
        xuanwu: dangerous(t) ? 13 : 5,
        baihu: h >= 2 ? 11 : 4,
        qilin: h ? 8 : 2,
        zhuque: h >= 3 ? 7 : 3,
        canglong: h >= 4 ? 6 : 2,
    };
}
function elementValue(t,key) {
    return has(t,"shuoye_wuxing_"+key) ? -1 : elements(t)[key];
}
function hostile(p,t) {
    return enemy(p,t) ? 3 + focus(t) + Math.min(2,-relation(p,t)/3) : -10;
}
function specialTarget(p,k,t) {
    if (!t) return;
    const bad = !enemy(p,t);
    switch (k) {
        case "wuxing":
            if (relation(p,t) <= 0) return -10;
            return Math.max(...Object.keys(elements(t)).map(key=>elementValue(t,key))) * (t === p ? 1.3 : 1);
        case "tuoshi": return bad ? -10 : hostile(p,t) + (has(t,"shuoyeweiqie_fengyin") ? 8 : 3/(hand(t)+1));
        case "qiyuan": return bad ? -10 : hostile(p,t) + (t.hp <= (p.storage.shuoye_qiyuan_stack || 0)+1 ? 12 : 0)
            + (get.distance(p,t) === 2 ? 2 : 0);
        case "poxi": return bad || !hand(t) ? -10 : Math.min(hand(t),6)*1.5 + focus(t);
        case "cisi": return hostile(p,t);
        case "jijia": return relation(p,t) <= 0 ? -10 : (t === p ? 8 : 4) - (t.getEquip(1) ? 3 : 0);
        case "hzyr_qikuo": return bad ? -10 : hostile(p,t) + Math.min(5,hand(t));
        case "yueshi": {
            if (bad) return -10;
            const n = t.countCards("e");
            return hand(t)+n > t.maxHp ? n*2 : hostile(p,t)+n;
        }
        case "wuliang": return bad || has(t,"shuoyewuliang_block") ? -10 :
            4+Math.min(4,hand(t))-Math.max(0,t.maxHp-hand(t))*2+(t.hp === 1 ? 3 : 0);
    }
}
function attackScore(p,plan,t,c,base) {
    if (!(base > 0) || !t || !c || !damage(c) || !enemy(p,t)) return base;
    // 保留引擎对免伤、铁索、卖血和装备的负分，收割加权只在正收益目标间生效。
    let weight = 1 + 0.15*focus(t);
    if (known(p,t)) {
        if (has(t,"shuoye_xuanyan_effect") && stored(t,"shuoye_xuanyan_effect",get.suit(c))) return 0;
        if (has(t,"shuoye_pn_yuansu") && get.nature(c)) return 0;
        if (has(t,"shuoye_yuanchu") && Number.isInteger(get.number(c)) &&
            !stored(t,"shuoye_yuanchu",get.number(c))) weight *= 0.25;
    }
    switch (plan.id) {
        case "zhaoyun": if (t.getEquip(1)) weight += 0.6; break;
        case "sp_chanliuzi": if (t.countCards("e")) weight += 0.9; break;
        case "dilutianfeng": if (life(t) <= Math.ceil(t.maxHp/4)) weight += 1.5; break;
        case "dihuangzhirong": if (has(t,"shuoye_dihuang_tao")) weight += 0.55; break;
        case "huzhangyuren": if (t.storage.shuoye_hzyr_sukuna_body) weight += 1; break;
        case "liangyishi": if (hand(t)) weight += 0.35; break;
        case "weiershi": if (get.distance(p,t) === 2) weight += 0.5; break;
        case "wj_v": case "v": if (!t.inRange(p)) weight += 0.6; break;
        case "wenyang": case "u_aoerjiamali": weight += Math.min(0.65,hand(t)*0.1); break;
        case "wutiaowu": if (has(t,"shuoyewuliang_block") && life(t)>1) weight *= 0.35; break;
        case "sunhanhua": case "hunyuantianzun": if (t.countCards("e")) weight += 0.3; break;
    }
    return base*weight*(plan.archive ? archiveAttack(p,plan.id,t,c) : 1);
}

// 不把救命牌和关键转化素材当作普通低价值弃牌。只比较本人手牌。
function reserve(p,plan,c) {
    const name = get.name(c,p);
    let keep = name === "tao" ? 6 : 0;
    if (name === "jiu" && p.hp <= 1) keep += 5;
    if (name === "shan" && p.countCards("h",{name}) === 1) keep += dangerous(p) ? 4 : 1.3;
    if (name === "wuxie" && p.countCards("h",{name}) === 1) keep += 1.5;
    if (tagged(c,"shuoye_weitelumu_suohou")) keep += 4;
    if (plan.cards.has("slash") && name === "sha") keep += 0.6;
    if (plan.archive) keep += archiveReserve(p,plan.id,c,name);
    switch (plan.id) {
        case "zhaoyun": if (get.suit(c,p) === "heart") keep += 3; break;
        case "lx_guang": if (name==="sha" || name==="shan") keep += 1.5; break;
        case "leidianyayi":
            if (lib.shuoyeLei.keepForWeapon(c,p)) keep += 3;
            else if (get.color(c,p) === "black") keep += 1.4;
            break;
        case "puqishenfu": if (get.color(c,p) === "black") keep += 1.4; break;
        case "huan_tianjiangshi": if (get.type2(c) === "trick" && has(p,"shuoye_ht_duwang")) keep += 2; break;
        case "altair": if (name === "sy_alt_saber") keep += 2; break;
        case "quanmoutianbaohuo": if (get.number(c,p) >= 11) keep += 1.5; break;
        case "chunyeying": case "nuolan": if (p.countCards("h",{name}) === 2) keep += 1.2; break;
        case "ifwutiaowu": if (p.countCards("h",{suit:get.suit(c,p)}) === 1) keep += 1.8; break;
        case "izayoi": if (name === "shuoye_feidao_card" && dangerous(p)) keep += 2; break;
    }
    return keep;
}

function skillValue(p,id) {
    const info = lib.skill[id];
    if (!info || info.charlotte || info.ai?.neg || info.ai?.notemp) return -4;
    const combo = info.ai?.combo;
    if (typeof combo === "string" && !has(p,combo)) return -2;
    const rank = get.skillRank(id);
    let value = Number.isFinite(rank) ? rank : 1;
    if (info.juexingji || info.limited) value -= 1;
    if (info.mod || info.enable) value += 0.5;
    if (dangerous(p) && (info.ai?.maixie_defend || info.ai?.save)) value += 2;
    if (["shuoye_yuanchu","shuoye_xuanyan","shuoye_wj_jizhong","shuoye_guanxing","shuoyechaoneng"].includes(id)) value += 3;
    return value;
}

function buttonScore(e,parent,k,b) {
    const p=e.player, key=b?.link;
    switch (k) {
        case "wuxing": return elementValue(parent.target || parent.targets?.[0] || p,key);
        case "ht_kehun_start": {
            // 只读刻魂面板已列出的数量，不查询牌堆顺序或内容。
            const options=e.createDialog?.[1]?.[0];
            const label=Array.isArray(options) && options.find(x=>x[0]===key)?.[1];
            const count=/（(\d+)张）/.exec(label)?.[1];
            if (count) return Number(count);
            break;
        }
        case "sp_chanliuzi_chousi_hit":
            if (key?.name) return get.value(key,p) + (stored(p,"shuoye_sp_chanliuzi_chousi",key.name) ? 0 : 10);
            break;
        case "mou_luozhu":
            if (key?.name) return get.value(key,p)+(p.hasUseTarget(key) ? 4 : 0);
            break;
        case "mengjue":
            if (typeof key==="string" && key.startsWith("shuoye_mengjue_")) {
                const card=p.getCards("j")[Number(key.slice("shuoye_mengjue_".length))];
                if (card) return 1+Math.max(0,get.value(card,p))+(dangerous(p)?3:0);
            }
            break;
        case "yuanchu_round": case "yuanchu_damage": {
            if (!Number.isInteger(key)) break;
            const own=p.getCards("h").filter(c=>get.number(c,p)===key).length;
            const recorded=stored(p,"shuoye_yuanchu",key);
            if (k==="yuanchu_damage") {
                const trigger=parent.getTrigger?.();
                if (!trigger?.player) break;
                if (get.damageEffect(trigger.player,p,p,trigger.nature)<=0) return 0;
                return 1+3/(1+own);
            }
            // 相同点数在自己手中越多，越容易兑现闪耀；危急时优先恢复拦截。
            if (recorded) return dangerous(p) && !own && p.getStorage("shuoye_yuanchu").length>=3 ? 6 : 1;
            return 3+own*4;
        }
        case "xuanyan":
            return {heart:5, diamond:hand(p) >= 3 ? 4.5 : 3, spade:dangerous(p) ? 6 : 4, club:3.5}[key];
        case "fushi": {
            if (typeof key !== "string" || !lib.skill[key]) return;
            const lose = String(e.createDialog?.[0] || e.prompt || "").includes("失去") ||
                p.additionalSkills?.shuoyefushi?.includes?.(key);
            const value = skillValue(p,key);
            return lose ? 20-value : 5+value;
        }
        case "weiqie": case "shenfen": case "zhihai":
            if (typeof key === "string" && lib.skill[key]) return 5+skillValue(p,key);
            break;
        case "yinyu": return {type:4,cardNameLength:2,suit:3}[key];
        case "shenhe": {
            if (!Array.isArray(key)) return;
            const name=key[2];
            if (name === "tao" && hurt(p)) return dangerous(p) ? 18 : 11;
            if (name === "wuzhong") return 13;
            if (name === "shunshou" && p.hasUseTarget({name})) return 10;
            if (name === "sha" && p.hasUseTarget({name})) return 9;
            if (name === "wuxie" || name === "shan") return 7;
            break;
        }
        case "shangbian":
            if (key && typeof key === "object" && !Array.isArray(key)) {
                const same = p.getExpansions("shuoye_qunxing").filter(c=>get.suit(c) === get.suit(key)).length;
                return 2+same;
            }
            break;
        case "wuwei_after": {
            if (typeof key !== "string" || !key.startsWith("shuoye_wuwei_after_")) return;
            const card = e.shuoyeWuweiPick?.[Number(key.split("_").pop())];
            if (card && get.name(card) === "tao" && hurt(p) && dangerous(p)) return 20;
            break;
        }
    }
}

function targetScore(e,parent,k,t) {
    const p=e.player;
    if (!t) return;
    switch (k) {
        case "jingtian": case "kuangyan": {
            if (!enemy(p,t)) return -20;
            const amount = e.num ?? parent.num ?? /失去(\d+)点体力/.exec(e.prompt2 || e.prompt || "")?.[1];
            return hostile(p,t)+(t.hp <= Number(amount) ? 15 : 0)+Math.min(hand(t),e.draw || 0);
        }
        case "fushi": {
            const ids = lib.skill.shuoyefushi.copyableSkills(p,t);
            return Math.max(0,...ids.map(s=>5+skillValue(p,s)));
        }
        case "tuoshi": return specialTarget(p,k,t);
        case "mengjue": return relation(p,t) <= 0 ? -10 : 5 + (t === p ? 1 : 0) + 3/(1+hand(t));
        case "bazhen_effect": return hurt(t) && relation(p,t)>0 ? 2+hurt(t)+focus(t) : -1;
        case "wuxing_zhuque2": case "longlin_equip":
            return enemy(p,t) ? hostile(p,t)+t.countCards("e") : -10;
        case "shangbian": if (e.shuoye_vcard) return get.effect(t,e.shuoye_vcard,p,p); break;
        case "jietian": {
            const effect = get.effect(t,{name:"sha",isCard:true},p,p);
            return enemy(p,t) && effect > 0 ? effect*(1+focus(t)) : -1;
        }
        case "zongyu": return 1+Math.min(5,hand(t))+t.countCards("e")+Math.min(t.hp,5)/2;
        case "sp_qiyuan": return relation(p,t)>0 ? 3+hurt(t)+(t===p ? 1 : 0) : -10;
        case "v_griffon": return hostile(p,t);
    }
}

function optional(e,parent,k) {
    const p=e.player;
    switch (k) {
        case "santu": return p.hp > 1 && hand(p)>0 && enemies(p).length>0;
        case "fandu": {
            if (p.maxHp <= 1) return false;
            let gain=0;
            for (const t of game.players) if (t.isIn() && t.countMark("shuoye_sixiang_mark")) {
                gain += get.damageEffect(t,p,p,"thunder");
            }
            return gain > 0;
        }
        case "juzhou_damage": {
            const target=parent.getTrigger?.()?.player;
            const lx=lib.skill.shuoye_chunai.getLiixiang(p);
            if (target && lx) return enemy(p,target) && (lx.maxHp>1 || target.maxHp<=1);
            break;
        }
        case "wuwei_after": if (p.maxHp <= 1) return false; break;
        case "zaijian_taohuayuan": {
            const t=parent.getTrigger?.()?.player;
            if (t) return relation(p,t)>0;
            break;
        }
    }
}

function control(e,parent,k) {
    const p=e.player, options=e.controls;
    if (!Array.isArray(options)) return;
    if (k==="kuanghuan") {
        const n=p.storage.shuoye_kuanghuan || 0;
        if (options.includes("选项一") && options.includes("选项二")) {
            return n>=3 || n>=2 && hand(p)<=1 ? "选项二" : "选项一";
        }
        if (options.includes("+1") && options.includes("-1")) return n<3 ? "+1" : "-1";
    }
    if (k === "laoyin" && options.includes("终末") && options.includes("诞生")) {
        const t = parent.target || parent.targets?.[0];
        if (t) return enemy(p,t) && (life(t)<=2 || ready(p,"sha")) ? "终末" : "诞生";
    }
    if (k === "yingyao_init" && options.every((v,i)=>String(i)===v)) {
        const sum=options.length-1;
        // 分配手牌后至少留下 3 血；第二问的余数就是当前体力。
        if (String(e.prompt).includes("手牌数")) return Math.max(0,Math.min(4,Math.floor((sum-5)/2)));
        if (String(e.prompt).includes("体力上限")) return sum-Math.min(Math.floor(sum/2),Math.max(3,Math.floor(sum/3)));
    }
    if (k === "zhenyanxiangai" && options.length === 2 && options[0].includes("复活")) {
        return dangerous(p) || hand(p)<2 ? 0 : 1;
    }
}

// 按点数保留最便宜的两张，同点配对也必须是不同实体。大手牌时不枚举所有牌对。
function lowPair(p,plan,cards) {
    const buckets=Array.from({length:13},()=>[]);
    for (const c of cards) {
        const n=get.number(c);
        if (!Number.isInteger(n) || n<1 || n>12) continue;
        const b=buckets[n];
        b.push({c,cost:get.value(c,p)+reserve(p,plan,c)});
        b.sort((a,b)=>a.cost-b.cost);
        if (b.length>2) b.pop();
    }
    let best;
    for (let i=1;i<=6;i++) for (let j=i;j<=13-i;j++) {
        const a=buckets[i][0], b=buckets[j][Number(i===j)];
        if (!a || !b) continue;
        const cost=a.cost+b.cost;
        if (!best || cost<best.cost) best={cards:[a.c,b.c],cost};
    }
    return best;
}
function pay(e,k,c,plan) {
    if (!c || typeof c !== "object") return;
    const p=e.player, count=ui.selected.cards.length;
    const price = () => get.value(c,p) + reserve(p,plan,c);
    switch (k) {
        case "phaseDiscard": return -price();
        case "jiugong": {
            const n = p.countMark("shuoye_jiugong")+count;
            if (n>=3 || hand(p)-count<=1 && dangerous(p)) return -1;
            return (n===0 ? 7 : 5)-price();
        }
        case "qunxing": return count < 3 ? 6-price() : -1;
        case "zhongzhuang_trick": return (get.type2(c)==="basic" ? 3 : 0)-price();
        case "xinghuan":
            if (p.maxHp-count <= 2 || count >= 2 || count && p.maxHp-count<=p.hp) return -1;
            return 6-price();
        case "wj_moying":
            if (count >= 3 || hand(p)-count <= (dangerous(p)?2:1)) return -1;
            return (count ? 5 : 6.5)-price();
        case "renkang": case "yugu": case "jietian":
            return 6-price();
    }
}

// 同一选择可能经过多步、重试或从 AI 切回手动。只在首次进入时包装本事件，
// 不通过 event.set 广播函数，不改变控制权、合法候选、强制条件或结果。
// 非出牌阶段只订阅已确认语义的「事件 + 所属技能」组合。其他回调原封不动。
const supported = {
    chooseButton: "wuxing ht_kehun_start sp_chanliuzi_chousi_hit mou_luozhu mengjue yuanchu_round yuanchu_damage xuanyan fushi weiqie shenfen zhihai yinyu shenhe shangbian wuwei_after",
    chooseTarget: "jingtian kuangyan fushi tuoshi mengjue bazhen_effect wuxing_zhuque2 longlin_equip shangbian jietian zongyu sp_qiyuan v_griffon",
    chooseBool: "santu fandu juzhou_damage wuwei_after zaijian_taohuayuan",
    chooseControl: "kuanghuan laoyin yingyao_init zhenyanxiangai",
    chooseCard: "xinghuan wj_moying ht_shizui",
    chooseToDiscard: "jiugong qunxing zhongzhuang_trick renkang yugu jietian",
};
const allowed = new Map(Object.entries(supported).map(([event,ids])=>[event,new Set(ids.split(" "))]));
const seen = new WeakSet();
const warned = new Set();
function fallback(key,error) {
    if (!warned.has(key)) {
        warned.add(key);
        console.warn("[朔夜 AI] 沿用原评分",key,error);
    }
}
function score(e,field,fn) {
    const old=e[field];
    if (typeof old !== "function") return;
    e[field]=function(...args) {
        let evaluated=false, value, originalFailed=false;
        const original=()=>{
            if (!evaluated) {
                originalFailed=true;
                value=old.apply(this,args);
                originalFailed=false;
                evaluated=true;
            }
            return value;
        };
        if (!isBot(e)) return original();
        try {
            const result=fn(args[0],original);
            if (Number.isFinite(result) || typeof result==="boolean" ||
                e.name==="chooseControl" && typeof result==="string" && e.controls?.includes(result)) return result;
        } catch (err) {
            if (originalFailed) throw err;
            fallback(e.name+"/"+(e.skill || e.getParent()?.name || field),err);
        }
        return original();
    };
    // 联机选牌会序列化父事件。托管评分只在房主本地使用，保留事件上的直接读取。
    if (_status.connectMode && Object.getOwnPropertyDescriptor(e,field)?.configurable) {
        Object.defineProperty(e,field,{enumerable:false});
    }
}
function phase(e,plan,skills) {
    const p=e.player;
    if (e.type !== "phase" || e.ai1 !== get.cacheOrder || e.ai2 !== get.cacheEffectUse) return;
    let foes;
    score(e,"ai1",(item,original)=>{
        if (typeof item !== "string") return cardOrder(p,plan,item,original());
        if (!skills.has(item) || item.includes("_debug")) return;
        return skillOrder(p,plan,short(item),original(),foes ??= enemies(p));
    });
    score(e,"ai2",(t,original)=>{
        if (e.skill) {
            if (!skills.has(e.skill)) return;
            const key=short(e.skill);
            if (!t && ["shuangsheng","shangbian","weitelumu_suohou","jietian","kuangyan","jingtian","tianheshengmangzhan","zhongzhan_use"].includes(key)) return 1;
            return specialTarget(p,key,t);
        }
        if (t) return attackScore(p,plan,t,get.card(),original());
    });
}
// 本体的无懈询问会连同 onChooseToUse 一起发送。事件上只留不捕获变量的入口。
function localDecision(e,option) {
    if (!game.online) game.globalEventHandlers.shuoyeDecisionAI?.(e,option);
}
export function installDecisionAI(pack) {
    const bus=game.globalEventHandlers;
    if (!bus?.pushHandler || installed.has(bus)) return;
    const skills=new Set();
    function collect(id,a) {
        skills.add(id);
        for (const [sub,info] of Object.entries(a.subSkill || {})) collect(id+"_"+sub,info);
    }
    for (const [id,info] of Object.entries(pack.skill)) collect(id,info);
    function begin(e,option) {
        if (option?.state!=="begin" || seen.has(e) || !e.player) return;
        const plan=profile(e.player);
        if (!plan || !isBot(e)) return;
        seen.add(e);
        if (e.name==="chooseToUse") return phase(e,plan,skills);
        const parent=e.getParent();
        if (!parent || parent.player && parent.player!==e.player) return;
        if (parent.name==="phaseDiscard" && e.name==="chooseToDiscard" && e.forced) {
            score(e,"ai",c=>pay(e,"phaseDiscard",c,plan));
            return;
        }
        const id=[parent.name,parent.skill,parent.name?.replace(/_cost$/,"")].find(x=>skills.has(x));
        if (!id || id.includes("_debug")) return;
        const k=short(id);
        if (!allowed.get(e.name)?.has(k)) return;
        switch (e.name) {
            case "chooseButton": score(e,"ai",b=>buttonScore(e,parent,k,b)); break;
            case "chooseTarget": score(e,"ai",t=>targetScore(e,parent,k,t)); break;
            case "chooseBool": score(e,"ai",()=>optional(e,parent,k)); break;
            case "chooseControl":
                if (k==="kuanghuan" && e.ai==null) e.ai=()=>e.choice;
                score(e,"ai",()=>control(e,parent,k));
                break;
            case "chooseToDiscard": case "chooseCard": {
                if (k==="ht_shizui" && e.name==="chooseCard") {
                    let pair;
                    score(e,"ai",c=>{
                        pair ??= lowPair(e.player,plan,e.player.getCards("he"));
                        if (pair) return pair.cards.includes(c) ? 10 : -1;
                    });
                } else score(e,"ai",c=>pay(e,k,c,plan));
                break;
            }
        }
    }
    Object.defineProperty(bus,"shuoyeDecisionAI",{value:begin,configurable:true});
    for (const name of ["chooseToUse",...allowed.keys()]) {
        bus.pushHandler(name,localDecision);
    }
    installed.add(bus);
}
const installed = new WeakSet();
