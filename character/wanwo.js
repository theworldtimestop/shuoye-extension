import { lib, game, get, _status } from "noname";
import { allowWanhuangForm, consumeShuoyeBranch, wanhuangPair } from "./skill.js";
import { clearSourceCache, prepareSource, showSource, setMoon, sourceName } from "./wanwoFx.js";

const SP = "shuoye_sp_shuoye", WANWO = "shuoye_wanwo";
const skip = "只获得卡牌";
const yangSingleSkills = new Set(["shuoye_zuosha", "shuoye_wanhuang", "shuoye_tianheshengmangzhan"]);

// 两个池只在导入时取本包的定义。专属牌数量、衍生归属和已经学过的技能都不改变武将权重。
const cards = [], sources = [], definitions = new Map();
// 这些技能依赖开局发放的装备、随从或记录。轮中获得技能不会重放开局事件。
const opening = new Set([
    "shuoye_mb_tianli", "shuoye_mb_boss_tianli", "sy_alt_yuezhang", "sy_alt_junlin", "sy_alt_zhuyuan",
    "shuoyeyingyao", "shuoyejinxuan", "shuoye_pn_zhenshen", "shuoyedengshen", "shuoye_diedai",
    "shuoye_xugou", "shuoye_renou", "shuoye_huangjinzhibei", "shuoye_shouzhishuzi", "shuoye_zongyu",
    "shuoye_zhongao", "shuoye_yulei", "shuoye_tiewan", "shuoye_sp_chanliuzi_shuangjian",
    "shuoye_jinmie", "shuoye_hytz_huangshen", "syjs_dream", "syjs_together",
]);
// 李信的两种形态可在加载后切换可见性。只登记其本体技能，是否入池仍由当局选将规则决定。
const forms = {
    shuoye_lx_guang: ["shuoye_lx_xiwang", "shuoye_lx_liehua", "shuoye_lx_guangyi"],
    shuoye_lx_an: ["shuoye_lx_wuwei", "shuoye_lx_silie", "shuoye_lx_anye"],
};
const priority = {
    shuoye_sp_chanliuzi: ["shuoye_sp_chanliuzi_qixue", "shuoye_sp_chanliuzi_chousi"],
    shuoye_weijier: ["shuoye_wj_nashou", "shuoye_wj_jizhong", "shuoye_wj_shijie"],
};

function sourceEntry(pack, hero) {
    const character = pack.character[hero];
    const stock = forms[hero] || character?.skills || character?.[3] || [];
    const skills = [...new Set([...(priority[hero] || []), ...stock])].filter(id => {
        const info = pack.skill[id];
        if (!stock.includes(id) || !info || !pack.translate[id + "_info"] || id === WANWO || opening.has(id)) return false;
        // 刻魂、噬辉等是明文列在武将牌上的本体技能。辅助标记、音效及隐藏技不参与。
        return !info.hiddenSkill && !info.equipSkill && !info.cardSkill && !info.ruleSkill && !info.sub &&
            (!info.charlotte || id === "shuoye_ht_kehun" || id === "shuoye_ht_shihui");
    });
    // 按武将牌原有技能数判断。多技能武将扣除开局技、已学技能后可能也只剩一个选项。
    return { hero, skills, single: stock.length === 1 };
}
const owners = new WeakMap();
const branches = new Map(), derived = new Map();

// 十周年 UI 的宝宝杀样式在 addSkill / removeSkill 返回后排队更新，不检查是否被拒。
// 同一帧只补一次，用它自己的刷新入口读取实装技能。
const refreshPending = new WeakSet();
export function refreshSkillDisplay(player) {
    if (typeof lib.refreshPlayerSkills !== "function" || refreshPending.has(player)) return;
    refreshPending.add(player);
    queueMicrotask(() => requestAnimationFrame(() => {
        refreshPending.delete(player);
        if (player.isConnected) lib.refreshPlayerSkills?.(player);
    }));
}

// 以本包加载时的原始 content 函数为键。冒用分支名、替换同名技能、伪造 storage
// 或在合法事件中插入一次 addSkill，均不能得到发放点的单次凭据。
function registerBranches(skills) {
    function route(effect, source, ...targets) {
        branches.set(effect.content, { source, targets });
        for (const id of targets) derived.set(id, skills[id]);
    }
    const duty = skills.shuoye_zhengfu.subSkill;
    route(skills.shuoye_zhongzhan.subSkill.use, "shuoye_zhongzhan", "wushuang");
    route(duty.achieve, "shuoye_zhengfu", "shuoye_weitelumu_chongji");
    route(duty.fail, "shuoye_zhengfu", "shuoye_weitelumu_zitai", "shuoye_weitelumu_zhouji", "shuoye_weitelumu_baoQuan");
    route(skills.shuoye_lx_yinian_end, "shuoye_lx_yinian", "shuoye_lx_shenmo");
    for (const effect of [skills.shuoye_huangshan_used, skills.shuoye_shenxian_2, skills.shuoye_shenxian_3]) {
        route(effect, "shuoye_shenxian", "shuoye_julijialuo");
    }
    route(skills.shuoye_chanliuzi_shenyi.subSkill.jiang, "shuoye_chanliuzi_shenyi",
        "shuoye_chanliuzi_yiti", "shuoye_chanliuzi_shanren", "shuoye_chanliuzi_jifeng", "shuoye_chanliuzi_wupaizi", "shuoye_chanliuzi_gengyi");
    route(skills.shuoye_chanliuzi_yiti.subSkill.shijiu, "shuoye_chanliuzi_yiti", "shuoye_chanliuzi_kuangbao", "shuoye_chanliuzi_buqu");
}

function acceptDerived(state, player, id, ticket) {
    const event = _status.event;
    const route = branches.get(event?.content?.original);
    if (!route || game.online || state.mirror || event.player !== player || event.parent?.player !== player ||
        event.parent.skill !== event.name || !route.targets.includes(id) ||
        !player.skills.includes(WANWO) || !player.skills.includes(route.source) ||
        !lib.skill[id] || lib.skill[id] !== derived.get(id)) return false;
    if (id === "wushuang" ? event.parent.name !== "useSkill" : !event.getTrigger?.()) return false;
    const ownsSource = state.learned.includes(route.source) || state.derived.includes(route.source) ||
        (route.source === "shuoye_chanliuzi_shenyi" && state.stock.includes(route.source) &&
            state.learned.includes("shuoye_sp_chanliuzi_chousi"));
    if (!ownsSource || !consumeShuoyeBranch(ticket, player, id)) return false;
    state.derived.add(id);
    return true;
}

// 仅在引擎实际初始化或更换武将牌时登记。显示名、临时改名、技能数组和 storage 都不是凭据。
// 虚界技随换将保留，uninit 重新使用同一座位时才结束这份身份。
function bind(player, names) {
    // 标准包可能在朔夜之后导入，等真正选将时再固定无双的定义。
    if (!derived.get("wushuang") && lib.skill.wushuang) derived.set("wushuang", lib.skill.wushuang);
    const state = owners.get(player) || { fixed: [WANWO], learned: [], derived: [], round: -1 };
    // 双将换位时保留已经实装的本体虚界技。
    for (const id of state.stock || []) {
        if (lib.skill[id]?.shuoyeXujie && player.skills.includes(id)) state.fixed.add(id);
    }
    state.names = names;
    state.stock = names.flatMap(name => name === SP ? [WANWO] : lib.character[name]?.skills || []);
    owners.set(player, state);
    delete player._shuoyeXujie;
    return state;
}

function watchCharacters(proto) {
    const { init, reinit, reinit2, uninit } = proto;
    proto.init = function (first, second) {
        if ((first === SP || second === SP || owners.has(this)) && lib.character[first]) bind(this, [first, second]);
        return init.apply(this, arguments);
    };
    proto.reinit = function (from, to) {
        const state = owners.get(this);
        if ((state || to === SP) && lib.character[to] && (from === this.name1 || from === this.name2)) {
            const names = state ? state.names.slice() : [this.name1, this.name2];
            const slot = from === this.name2 ? 1 : 0;
            if (names[slot] === from) {
                names[slot] = to;
                bind(this, names);
            }
        }
        return reinit.apply(this, arguments);
    };
    proto.reinit2 = function (names) {
        // reinit2 先同步武将牌，随后 changeCharacter 才调用 changeSkills。
        // 双将交换主副时以最后实际落位的顺序为准，避免中途出现两个相同的名字。
        const result = reinit2.apply(this, arguments);
        if ((owners.has(this) || names.includes(SP)) && names.length <= 2 &&
            names[0] === this.name1 && names[1] === this.name2 && names.every(id => lib.character[id])) {
            bind(this, names.slice());
            if (this.skills.includes(WANWO)) setMoon(this, true);
        }
        return result;
    };
    proto.uninit = function () {
        const state = owners.get(this);
        if (owners.delete(this)) {
            setMoon(this, false);
            lib.shuoyeRememberSeat(this, WANWO, null);
        }
        // uninit 是销毁旧座位。普通 clearSkills 清不掉 fixed，会把旧将虚界技留给下一个人。
        for (const id of this.skills.slice()) {
            const info = lib.skill[id];
            if (info?.shuoyeXujie || (state && (info?.fixed || info?.superCharlotte) &&
                (state.derived.includes(id) || state.learned.includes(id) || id === "shuoye_chanliuzi_shenyi"))) {
                this.removeSkillTrigger(id);
                this.skills.remove(id);
            }
        }
        delete this._shuoyeXujie;
        return uninit.apply(this, arguments);
    };
    lib.hooks.addSkillCheck.push((id, player) => {
        const state = owners.get(player);
        if (state && (state.derived.includes(id) || id === "shuoye_zhongzhan_effect")) remember(player, state);
    });
    lib.hooks.removeSkillCheck.push((id, player) => {
        const state = owners.get(player);
        if (state && id === "shuoye_zhongzhan_effect") {
            if (state.derived.includes("wushuang")) player.removeSkill("wushuang");
            else remember(player, state);
        }
        if (state && !player.skills.includes(id) && (state.learned.includes(id) || state.derived.includes(id))) {
            state.learned.remove(id);
            state.derived.remove(id);
            remember(player, state);
        }
    });
}

// 返回副本供虚界的防丢失检查使用。无记录的座位绝不靠名字补上万我。
export function wanwoXujie(player) {
    const state = owners.get(player);
    if (state) return [...new Set([...state.fixed, ...state.stock.filter(id => lib.skill[id]?.shuoyeXujie)])];
}

// true 只放行原生、受保护或本次点选的技能，false 拒绝，undefined 交给原虚界守卫。
// 凭据按对象引用匹配，只存活于一次同步调用中，在引擎执行 init、钩子与广播前消费。
export function wanwoAccess(player, id, ticket, attachment) {
    const state = owners.get(player);
    if (!state) return id === WANWO ? false : undefined;
    if (ticket && state.pending?.ticket === ticket && state.pending.id === id) {
        // 凭据立即失效，技能名保留到 init 完成，供万煌首次挂载形态时核对来源。
        delete state.pending.ticket;
        return true;
    }
    if (attachment && player.skills.includes("shuoye_wanhuang") &&
        (state.pending?.id === "shuoye_wanhuang" || state.learned.includes("shuoye_wanhuang") || state.stock.includes("shuoye_wanhuang")) &&
        allowWanhuangForm(player, id, attachment)) return true;
    if (ticket && derived.has(id) && acceptDerived(state, player, id, ticket)) return true;
    if (state.fixed.includes(id) || state.stock.includes(id)) return true;
    const info = lib.skill[id];
    if (!info) return false;
    if (id === "shuoye_pn_shengjie" && state.stock.includes("shuoye_pn_zhenshen")) return;
    if (info.shuoyeXujie || definitions.has(id) || derived.has(id)) return false;
    // 状态标记、规则和装备仍按本包的常规虚界处理。
    if (!(info.charlotte || info.silent || info.equipSkill || info.cardSkill || info.ruleSkill)) return false;
}

function options(entry, player, known) {
    return entry.skills.filter(id => {
        if (entry.single && lib.shuoyeIf.qumoshi() && !yangSingleSkills.has(id)) return false;
        if (known.has(id) || !lib.skill[id] || lib.skill[id] !== definitions.get(id)) return false;
        if (lib.skill[id].zhuSkill && !player.isZhu) return false;
        if (id === "shuoye_weitelumu_shoudao" && lib.shuoyeIf.qumoshi()) return false;
        // 黄金剧场需要已有的杯中牌。万我不会补发黄金之杯。
        if (id === "shuoye_huangjinjuchang" &&
            !(typeof player.storage.shuoye_huangjinzhibei === "number" && player.storage.shuoye_huangjinzhibei > 0)) return false;
        if (id === "shuoye_wj_nashou" && lib.config.extension_朔夜_wj_full_equip) return false;
        return true;
    });
}

function knownSkills(player) {
    return new Set([...player.skills, ...game.expandSkills(player.getSkills("invisible", true, false)), ...player.awakenedSkills]);
}

function selectable({ hero }) {
    // 走当前模式的选将过滤，不把仅禁止 AI 选用的武将排除掉。部分模式没有禁将列表。
    if (lib.filter.characterDisabled2(hero, "ignoreForibidden")) return false;
    const banned = _status.connectMode ? lib.configOL?.banned : lib.config.banned;
    return !banned || !lib.filter.characterDisabled(hero, undefined, "ignoreForibidden");
}

// 沿用原版生成时的花色点数，不抢走场上其他人的原件，也不附送原技能的绑定/开局满配。
const faces = {
    syjs_jingubang: ["diamond", 7],
    shuoye_xiaotiqin: ["heart", 4], shuoye_abishu: ["spade", 2],
    shuoye_tianjizhijing: ["spade", 7], shuoye_sp_chanliuzi_jian: ["spade", 6],
    shuoye_wj_yanmodao: ["spade", 1], shuoye_wj_beiaowufu: ["club", 1],
    shuoye_wj_meiyingren: ["heart", 1], shuoye_wj_huanjingjian: ["diamond", 1],
    shuoye_mb_blade: ["spade", 5], shuoye_mb_armor: ["club", 5], shuoye_mb_glove: ["diamond", 5],
};
function makeCard(name) {
    let face = faces[name.replace("_mb_boss_", "_mb_")];
    if (name === "shuoye_xugouren") {
        const number = get.rand(2, 9);
        face = [number % 2 ? "club" : "spade", number];
    }
    if (!face) face = [lib.suit.randomGet(), name === "sy_alt_saber" ? 1 : name === "shuoye_shouzhizhiguan" ? 6 : get.rand(1, 13)];
    const card = game.createCard2(name, ...face);
    if (name === "shuoye_abishu") {
        card.storage.shuoye_abishu = 5;
        lib.shuoyeEquipSync.syncCharge(card);
    }
    return card;
}

const plain = id => get.plainText(get.translation(id));
async function choose(player, entry, cardName, choices) {
    const names = choices.map(plain);
    // 长技能名配合“分离选项”会把最后的“只获得卡牌”挤出小屏幕。
    const compact = names.join("").length > 11;
    const labels = compact ? names.map((_, i) => String.fromCodePoint(0x2460 + i)) : names;
    const details = choices.map((id, i) => '<span style="color:#ffdf9c">' + (compact ? labels[i] : "") +
        "【" + names[i] + "】</span>" + lib.translate[id + "_info"]);
    // 手机布局的按钮栏会压住弹窗底部。最后一项也要能完整滚到按钮上方。
    details[details.length - 1] = '<span style="display:block;margin-bottom:36px">' + details.at(-1) + "</span>";
    // 托管用引擎的数字默认项。交互只发文字，不把闭包、技能对象或授权数据交给客机。
    const result = await player.chooseControl([...labels, skip], 0)
        .set("prompt", "万我 · " + sourceName(entry.hero) + "　已获得【" + plain(cardName) + "】")
        .set("displayIndex", false)
        .set("choiceList", details)
        .forResult();
    const index = labels.indexOf(result?.control);
    if (index >= 0) return choices[index];
}

const spentSkills = ["shuoye_zhengfu", "shuoye_chanliuzi_yiti_shijiu"];
function snapshot(player, state) {
    const data = {
        ids: state.learned.concat(state.derived),
        spent: player.awakenedSkills.filter(id => spentSkills.includes(id) || state.learned.includes(id) || state.derived.includes(id)),
        double: player.skills.includes("shuoye_zhongzhan_effect"),
    };
    if (state.learned.includes("shuoye_wanhuang")) {
        data.wanhuang = { yin: !!player.storage.shuoye_wanhuang, hp: player.storage.shuoye_wanhuang_hp };
    }
    return data;
}

function remember(player, state) {
    player.storage[WANWO] = state.learned.slice();
    refreshSkillDisplay(player);
    if (_status.connectMode && !game.online) {
        const data = snapshot(player, state);
        lib.shuoyeRememberSeat(player, WANWO, data);
        game.broadcast(function (p, data) {
            if (p) lib.skill.shuoye_wanwo?.shuoyeRestore?.(p, data);
        }, player, data);
    }
    player.markSkill(WANWO, null, null, true);
}

function learn(player, state, entry, id) {
    if (!id || owners.get(player) !== state || game.online || !player.isIn() || !player.skills.includes(WANWO)) return;
    if (!options(entry, player, knownSkills(player)).includes(id)) return;
    const ticket = {};
    state.pending = { id, ticket };
    try {
        player.addSkill(id, true, false, false, ticket);
    } finally {
        delete state.pending;
    }
    if (!player.skills.includes(id)) return;
    if (lib.skill[id].shuoyeXujie) state.fixed.add(id);
    state.learned.add(id);
    remember(player, state);
    game.log(player, "通过【万我】获得了", "#g【" + plain(id) + "】");
    player.popup(id);
}

function ready(player) {
    const state = owners.get(player);
    return !game.online && !!state && !state.mirror && player.skills.includes(WANWO) && player.isIn() &&
        state.round !== game.roundNumber && !player.storage.shuoye_summon && !player.storage.shuoyeBossMinion;
}

// 领牌已经有一次独立的公开演出。沿用本体的 gain 事件、记录和同步，省掉叠在它后面的第二次 $gain2。
function wanwoGain(event) {
    if (event.log) game.log(event.player, "获得了", event.cards);
    // 引擎按游戏速度折算这段时长。十周年 UI 的入手动画为 400ms 加 66ms 收尾。
    return globalThis.decadeUI ? 466 : event.player === game.me ? 500 : 300;
}

const wanwo = {
    shuoyeXujie: true, fixed: true, persevereSkill: true, unique: true,
    forced: true, locked: true, trigger: { global: "roundStart" },
    init(player) {
        const state = owners.get(player);
        if (!state) return;
        setMoon(player, true);
        prepareSource();
        lib.syjs?.primeStaff?.(true);
        lib.shuoyeRememberSeat(player, WANWO, snapshot(player, state));
    },
    mark: true,
    marktext: "我",
    intro: {
        markcount: (storage, player) => owners.get(player)?.learned.length || 0,
        content(storage, player) {
            const { learned = [], derived = [] } = owners.get(player) || {};
            return "专属牌与武将分开随机抽取。可选择一个未获得的技能，也可只获得卡牌。<br>已获得：" +
                (learned.map(id => "【" + plain(id) + "】").join("、") || "无") +
                (derived.length ? "<br>衍生技：" + derived.map(id => "【" + plain(id) + "】").join("、") : "");
        },
    },
    syncLearned(player, id) {
        if (!_status.connectMode || game.online) return;
        const state = owners.get(player);
        if (!state?.learned.includes(id)) return;
        // 万煌切换已由原技能广播，只更新重连数据。坐杀博徒的使用和刷新还要同步给在线客机。
        if (id === "shuoye_wanhuang") lib.shuoyeRememberSeat(player, WANWO, snapshot(player, state));
        else if (id === "shuoye_zuosha") remember(player, state);
    },
    // 本体重连只重建武将自带技能。客机只补公开显示，不重新触发技能或抽取。
    shuoyeRestore(player, data) {
        if (!game.online || !Array.isArray(data?.ids)) return;
        const { ids, spent = [], double } = data;
        const learned = ids.filter(id => definitions.has(id));
        // 变身之后重连，重建的座位不再以 SP 朔夜初始化。显示记录永远不能参与主机抽取。
        let state = owners.get(player);
        if (!state) {
            state = bind(player, [player.name1, player.name2]);
            state.mirror = true;
        }
        state.learned = learned.slice();
        state.derived = ids.filter(id => derived.has(id));
        for (const id of learned) if (lib.skill[id]?.shuoyeXujie) state.fixed.add(id);
        player.skills.addArray([WANWO, ...learned, ...state.derived]);
        if (double) player.skills.add("shuoye_zhongzhan_effect");
        if (learned.includes("shuoye_zuosha")) {
            player.skills.addArray(["shuoye_zuosha_refresh", "shuoye_zuosha_bufftimer"]);
            if (!spent.includes("shuoye_zuosha") && player.awakenedSkills.includes("shuoye_zuosha")) player.restoreSkill("shuoye_zuosha", true);
        }
        if (learned.includes("shuoye_wanhuang") && data.wanhuang) {
            const { yin, hp } = data.wanhuang;
            player.storage.shuoye_wanhuang = yin;
            player.storage.shuoye_wanhuang_hp = hp;
            player.additionalSkills.shuoye_wanhuang = wanhuangPair(yin);
            player.markSkill("shuoye_wanhuang", null, null, true);
        }
        // 本体 awakenSkill 只修改本机，客机不能把已结束的使命显示成仍可发动。
        for (const id of spent) {
            if ((spentSkills.includes(id) || learned.includes(id) || state.derived.includes(id)) &&
                !player.awakenedSkills.includes(id)) player.awakenSkill(id, true);
        }
        delete player._shuoyeXujie;
        player.storage[WANWO] = learned;
        setMoon(player, true);
        refreshSkillDisplay(player);
        player.markSkill(WANWO, null, null, true);
    },
    filter(event, player) {
        return ready(player);
    },
    // 抽牌和【拿手好戏】发装备时共用当前房间规则，不改全局装备表。
    limitedWjEquips(player) {
        if (owners.has(player) && lib.shuoyeIf.qumoshi()) return ["shuoye_wj_yanmodao"];
    },
    async content(event, trigger, player) {
        if (!ready(player) || !trigger?._roundStart || event !== _status.event || event.content?.original !== resolveRound ||
            event.triggername !== "roundStart" ||
            event.getTrigger() !== trigger || event.parent?.skill !== WANWO || event.parent.player !== player) return;
        const state = owners.get(player);
        state.round = game.roundNumber;
        const allowedWj = wanwo.limitedWjEquips(player);
        const card = cards.filter(item => {
            if (lib.card[item.name] !== item.card) return false;
            if (allowedWj && item.card.derivation === "shuoye_weijier" && item.card.type === "equip") {
                return allowedWj.includes(item.name);
            }
            return true;
        }).randomGet();
        if (!card) return;
        // 主机预先确定独立的武将结果。各端趁领牌和选择期间解码这一张立绘，不等待绘制。
        const entry = sources.filter(selectable).randomGet();
        if (entry) game.broadcastAll(function (hero) {
            lib.skill.shuoye_wanwo?.prepareSource?.(hero);
        }, entry.hero);
        // 领牌与选将分开播。只取牌、没有可选技能时，也能看见这张牌自己的入手演出。
        const effect = card.name === "syjs_jingubang" ? "staffGain" : "wanwoCard";
        lib.syjs.fx(effect, player, player, 1, {modern:true, style:card.name});
        const gain = player.gain(makeCard(card.name), "gain2");
        if (gain?.animate === "gain2") {
            gain.visible = true;
            gain.animate = wanwoGain;
        }
        await gain;
        if (!entry || owners.get(player) !== state || !player.isIn() || _status.over) return;
        game.log(player, "的【万我】抽到了", "#g" + sourceName(entry.hero));
        const choices = options(entry, player, knownSkills(player));
        if (choices.length) {
            const id = await choose(player, entry, card.name, choices);
            if (state.round === game.roundNumber) learn(player, state, entry, id);
        }
        if (owners.get(player) !== state || !player.isIn() || _status.over) return;
        game.broadcastAll(function (p, hero) {
            lib.skill.shuoye_wanwo?.showSource?.(p, hero);
        }, player, entry.hero);
    },
    prepareSource, showSource,
};
const resolveRound = wanwo.content;

// 原版进入选将时已有座位，选完可能在同一帧发第一张牌。趁加载或选将空闲时
// 只初始化一次离屏小画布，不生成牌、不加载卡图，已开局则跳过。
function prepareGiftCanvas() {
    if (typeof document === "undefined" || !document.documentElement?.animate ||
        typeof requestIdleCallback !== "function" || _status.gameStarted) return;
    requestIdleCallback(() => {
        if (document.hidden || _status.gameStarted || _status.over || game.phaseNumber > 0 ||
            lib.config.animation === false || globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
        const sheet = document.createElement("canvas");
        sheet.width = sheet.height = 8;
        const pen = sheet.getContext("2d", { willReadFrequently: true });
        pen?.setTransform(1, 0, 0, 1, 4, 4);
        pen?.fillRect(0, 0, 1, 1);
    });
}

export function installWanwo(pack) {
    pack.character[SP] = {
        sex: "none", group: "devil", hp: 3, maxHp: 3, hujia: 0,
        skills: [WANWO], img: "extension/朔夜/image/character/shuoye_shuoye.jpg",
    };
    pack.characterTitle[SP] = "新生的神";
    pack.characterIntro[SP] = "孩子们，我回来了";
    pack.pinyins[SP] = "spshuoye";
    pack.translate[SP] = "SP朔夜";
    pack.translate[SP + "_prefix"] = "SP";
    pack.skill[WANWO] = wanwo;
    pack.translate[WANWO] = "万我";
    pack.translate[WANWO + "_info"] = get.poptip("shuoye_wj_xujie_term") + "，每轮开始时，你获得一张朔夜扩展专属卡牌，并可获得随机朔夜武将一个技能。";
    if (cards.length) return;
    prepareGiftCanvas();
    lib.onover?.push(clearSourceCache);
    registerBranches(pack.skill);
    for (const [name, card] of Object.entries(pack.card)) {
        if (name !== "syjs_cover") cards.push({ name, card }); // 扣置牌的背面不是真卡
    }
    for (const hero of new Set([...Object.keys(pack.character), ...Object.keys(forms)])) {
        if (hero === SP) continue;
        const entry = sourceEntry(pack, hero);
        for (const id of entry.skills) definitions.set(id, pack.skill[id]);
        sources.push(entry);
    }
    watchCharacters(lib.element.Player.prototype);
}
