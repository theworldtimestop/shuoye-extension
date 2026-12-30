import { lib, game, ui, get, ai, _status } from "noname";
import { refreshSkillDisplay, wanwoAccess, wanwoXujie } from "./wanwo.js";

// ===== 【维吉尔】公共入口 =====
// 本文件里的函数会经 game.broadcastAll / 技能 content 下发到客机执行，
// 回调里只允许依赖全局 lib / game / ui / get / _status，禁止引用模块闭包变量。
export const WJ_EQUIP_ORDER = ["shuoye_wj_yanmodao", "shuoye_wj_beiaowufu", "shuoye_wj_meiyingren", "shuoye_wj_huanjingjian"];
export const WJ_XUJIE_INFO = "虚界技不可被复制、夺取、改变、失去或无效。本体的虚界技不会因更换武将牌而失去。装备提供的虚界技仅在装备区内且仍有对应技能时生效。你免疫即死效果、失去或跳过阶段、失去体力、失去体力上限和翻面。若获得保护时已背面朝上，保护期间保留朝向，仍正常进行回合。你不会被操控，你的区域不会被废除，受到大于1的伤害时改为1。你获得的牌不可被取消或改为他人获得，你不会获得原本拥有的技能以外的技能。你造成的伤害均视为【绝毁伤害】，你的牌必定可以使用，必定可以响应其他角色的牌。";

// 【虚界技】里「若游戏结算时你与主公均未死亡，且你方阵营未获胜，你取消此次结算」这条已停用：
// 它靠在 game.over 上挂补丁拦结算，联机时引擎还会把这个补丁的函数本体发给客机执行。
// 逻辑仍保留在 installXujie 的第 6 步，需要恢复时把这里改成 true 即可。
export const WJ_OVER_CANCEL_ENABLED = false;

// 十周年 UI 会在模块加载与 arenaReady 之间包装 addSkill 并转发原参数。
// 按原型记住安装状态，避免两层守卫对万我的同一次授技重复校验。
const skillGuardPrototypes = new WeakSet();
const protectedTurns = new WeakSet();
function protectXujieTurn(turn) {
    if (protectedTurns.has(turn)) return;
    protectedTurns.add(turn);
    // 引擎会先取消背面角色的回合，再尝试翻回正面。虚界会拦下翻回，导致每回合都被取消。
    // 只在本次回合读取时豁免，保留其他技能的原值，判定前卸装也能立即恢复正常翻面。
    const flag = Object.getOwnPropertyDescriptor(turn, "_noTurnOver");
    if (!flag || (flag.configurable && flag.writable)) {
        let original = turn._noTurnOver;
        Object.defineProperty(turn, "_noTurnOver", {
            configurable: true, enumerable: false,
            get() {
                if (this.player?.isTurnedOver() && lib.shuoyeWj.isXujie(this.player)) return true;
                return original;
            },
            set(value) { original = value; }
        });
    }
    // 回合内可直接改写 phaseList（包括原地 splice 和 skipUse-技能名）。
    // 在引擎每步执行完、读取下一阶段前核对。以实际安排的阶段为准，保留插入、调序和短回合。
    let planned = (turn.phaseList ?? lib.phaseName).slice();
    const phaseName = item => item.split(/[|-]/, 1)[0].replace(/^skip/, "phase");
    turn.pushHandler("onPhase", function (event, option) {
        if (option.state !== "end" || !Array.isArray(event.phaseList) || event.finished) return;
        const list = event.phaseList;
        if (!lib.shuoyeWj.isXujie(event.player)) {
            planned = list.slice();
            return;
        }
        if (list.length === planned.length && list.every((v, i) => v === planned[i] && !v.startsWith("skip"))) return;
        for (let i = 0; i < list.length; i++) {
            if (list[i].startsWith("skip")) list[i] = list[i].replace(/^skip([^-|]+)(?:-[^|]*)?/, "phase$1");
        }
        const remaining = list.map(phaseName);
        for (let i = 0; i < planned.length; i++) {
            const name = phaseName(planned[i]);
            const pos = remaining.indexOf(name);
            if (pos >= 0) remaining.splice(pos, 1);
            else list.splice(i, 0, planned[i].startsWith("skip") ? name : planned[i]);
        }
        planned = list.slice();
    });
    // onPhase 只在结算端执行，不将捕获阶段表的函数放进客机收到的父事件。
    Object.defineProperty(turn, "onPhase", { enumerable: false });
}

// 与时间宝石共用同一层事件保护。时间宝石防止整回合被强制结束，
// 虚界技还保护单个阶段。只包装受保护的实例，每次拦截都重新核对装备。
const guardedPhases = new WeakSet();
export function protectPhase(event) {
    if (!event?.player || event.finished) return;
    const whole = event.name === "phase";
    const xujie = lib.shuoyeWj.isXujie(event.player);
    if (!xujie && !(whole && lib.shuoyeMB?.protectsTurn?.(event.player))) return;
    if (xujie) {
        event.player.skipList?.remove(event.name);
        if (event.isSkipped) event.isSkipped = false;
        if (whole) protectXujieTurn(event);
    }
    if (guardedPhases.has(event)) return;
    guardedPhases.add(event);
    function forcedEnd() {
        if (_status.over || _status.event === event || event.finished || event.manager?.tempEvent ||
            !event.player?.isIn() || (whole && _status.event?.name === "shuoye_mb_skip")) return false;
        if (whole && lib.shuoyeMB?.protectsTurn?.(event.player)) {
            lib.shuoyeMB.timeGuard?.(event.player);
            return true;
        }
        return lib.shuoyeWj.isXujie(event.player);
    }
    for (const key of ["cancel", "finish", "untrigger"]) {
        const original = event[key];
        Object.defineProperty(event, key, {
            configurable: true, writable: true, enumerable: false,
            value(...args) {
                if (forcedEnd()) return; // GameEvent 是 thenable，返回自身会使 await 等待当前队列。
                return original.apply(this, args);
            }
        });
    }
    // 保留本体 step 的暂存语义和正常结束。不能把摸牌阶段的 num 当作回合阶段索引。
    const step = Object.getOwnPropertyDescriptor(lib.element.GameEvent.prototype, "step");
    if (step?.set) Object.defineProperty(event, "step", {
        configurable: true, get: step.get,
        set(value) {
            if ((whole ? value >= 8 : value > this.step) && forcedEnd()) return;
            step.set.call(this, value);
        }
    });
    let finished = event.finished, actor = event.player;
    Object.defineProperties(event, {
        finished: {
            configurable: true, enumerable: true,
            get() { return finished; },
            set(value) { if (!value || !forcedEnd()) finished = value; }
        },
        player: {
            configurable: true, enumerable: true,
            get() { return actor; },
            set(value) {
                if (value !== actor && forcedEnd()) {
                    const current = _status.currentPhase;
                    queueMicrotask(() => {
                        if (!finished && _status.currentPhase === value) _status.currentPhase = current;
                    });
                    return;
                }
                actor = value;
            }
        }
    });
    if (whole) {
        let index = event.num;
        Object.defineProperty(event, "num", {
            configurable: true, enumerable: true,
            get() { return index; },
            set(value) {
                if (value > (index ?? 0) &&
                    (value >= event.phaseList?.length || lib.shuoyeWj.isXujie(actor)) && forcedEnd()) return;
                index = value;
            }
        });
    } else if (event.name === "phaseUse") {
        let skipped = event.skipped;
        Object.defineProperty(event, "skipped", {
            configurable: true, enumerable: true,
            get() { return skipped; },
            set(value) { if (!value || !forcedEnd()) skipped = value; }
        });
    }
}

// 控制技收尾经常 delete player._trueMe。后续写入仍按当时的虚界状态判定，
// 非持有者与普通赋值一样产生可写、可删除的自有属性。
const controlGuard = {
    configurable: true,
    get() { return undefined; },
    set(value) {
        if (!lib.shuoyeWj.isXujie(this)) {
            Object.defineProperty(this, "_trueMe", { value, writable: true, enumerable: true, configurable: true });
        } else if (value) {
            if (game.me === this) lib.shuoyeWj.installNotMeGuard();
            game.log(this, "的虚界技", "#y不会被操控");
        }
    }
};
controlGuard.get._shuoyeWjControlGuard = true;

if (!lib.shuoyeWj) lib.shuoyeWj = {};
{
    // 每次加载都把成员重新赋一遍：重载扩展时 lib.shuoyeWj 已经存在，
    // 若写成 if (!lib.shuoyeWj) lib.shuoyeWj = {…}，新增 / 改过的函数会静默不生效。
    const wjMembers = {
        // ---- 常量 ----
        char: "shuoye_weijier",
        group: "devil",
        equipOrder: WJ_EQUIP_ORDER,
        moyingId: "shuoye_wj_moying",
        vId: "shuoye_wj_v",
        bgmPath: "extension/朔夜/audio/skill/shuoye_wj_bgm1.mp3",
        // ---- 虚界技判定：只看“是否真的持有带该标签的技能”，不看角色名 ----
        // 武将牌上的虚界技（本体 / 双将两半都算），按 name1|name2 缓存。
        // 不调 isXujie（它内部会扫技能表），仅供“不可被失去”的兜底修复使用。
        xujieSkillsOf(player) {
            if (!player) return [];
            const protectedSkills = wanwoXujie(player);
            if (protectedSkills) return protectedSkills;
            const cache = this._xujieCardCache || (this._xujieCardCache = Object.create(null));
            const key = (player.name1 || "") + "|" + (player.name2 || "");
            const cached = cache[key];
            if (cached) return cached;
            const list = [];
            try {
                for (const name of [player.name1, player.name2]) {
                    if (!name) continue;
                    const ch = lib.character[name];
                    const arr = ch ? (Array.isArray(ch.skills) ? ch.skills : ch[3]) : null;
                    if (!Array.isArray(arr)) continue;
                    for (const s of arr) {
                        const info = lib.skill[s];
                        if (s !== "shuoye_wanwo" && info && info.shuoyeXujie && !list.includes(s)) list.push(s);
                    }
                }
            } catch (e) {}
            cache[key] = list;
            return list;
        },
        // 只缓存武将本身的虚界身份。装备的进出、移交和改名不能写入这个缓存。
        hasInnateXujie(player) {
            if (!player || typeof player.getSkills != "function") return false;
            // 召唤物（V / 魔影）身上的技能也带 shuoyeXujie 标签，仅仅为了“不可被复制/夺取/无效”，
            // 但它们本身不是虚界持有者：不应该获得“受到>1伤害改为1 / 牌必用必响应 / 取消结算”
            // 这一类持有者效果（否则召唤物会变成免伤且能取消结算的怪东西）。
            if (player.storage && (player.storage.shuoye_summon || player.storage.shuoyeBossMinion)) return false;
            // 缓存到角色身上（O(1)）：mod / filter 会在每次用牌判定时被调用，
            // 不能每次都扫一遗技能表，否则多人局会明显卡。
            // 谱尼的圣洁只在真身对应的附加技能槽中生效。不写常驻缓存，离开封印即撤销。
            if (player.additionalSkills?.shuoye_pn_zhenshen && lib.shuoyePuni?.holy(player)) return true;
            if (typeof player._shuoyeXujie == "boolean" && player._shuoyeXujieName1 === player.name1 &&
                player._shuoyeXujieName2 === player.name2) return player._shuoyeXujie;
            const check = (list) =>
                Array.isArray(list) &&
                list.some((skill) => {
                    const info = lib.skill[skill];
                    return !!(info && info.shuoyeXujie && !info.equipSkill && wanwoAccess(player, skill) !== false);
                });
            // 只认“真的注册在身上的技能”：自己的 skills 数组，或自己武将牌上的技能表。
            // 以前还会扫 getSkills()（包含 tempSkills）、additionalSkills、hidden/invisibleSkills，
            // 于是任何“记账残留”都能把人顶成虚界持有者：
            //   · 葛叶【幻化】player.addTempSkill([...target.skills]) —— addSkill 被守卫拒了，
            //     但 addTempSkill 仍把名字写进 tempSkills，getSkills() 就会把我们当成“有虚界技”；
            //   · 别的扩展直接往 additionalSkills / hiddenSkills 里塞名字同理。
            // 现在：真持有者（维吉尔）的技能都在 skills 或武将牌技能表里；
            // 被 addSkillBlocker（放逐/白班）从 getSkills 剔除的也仍在 skills 里，不会漏判。
            let hit = false;
            try {
                // 错乱时空【阎魔】绕过 addSkill 整体替换 skills。即使在阎魔结算中
                // 或旧存档尚未清理时，复制清单里的技能也不能授予虚界身份。
                const copied = player.storage?.阎魔;
                hit = check(Array.isArray(copied) && Array.isArray(player.skills)
                    ? player.skills.filter(id => !copied.includes(id)) : player.skills);
            } catch (e) {}
            if (!hit) {
                try {
                    for (const name of [player.name1, player.name2]) {
                        if (!name) continue;
                        const ch = lib.character ? lib.character[name] : null;
                        const arr = ch ? (Array.isArray(ch.skills) ? ch.skills : ch[3]) : null;
                        if (check(arr)) {
                            hit = true;
                            break;
                        }
                    }
                } catch (e) {}
            }
            player._shuoyeXujieName1 = player.name1;
            player._shuoyeXujieName2 = player.name2;
            player._shuoyeXujie = hit;
            return hit;
        },
        isXujie(player) {
            if (lib.shuoyeWj.hasInnateXujie(player)) return true;
            const equips = player?.vcardsMap?.equips;
            if (!equips?.length || player.storage?.shuoye_summon || player.storage?.shuoyeBossMinion) return false;
            // 与 get.skillsFromEquips 的取值顺序一致。只读装备区的当前虚拟牌，
            // 不遍历 getSkills，避免 mod 递归，也不把手牌、临时复制或已改名的旧装备算进去。
            for (const card of equips) {
                const skills = Array.isArray(card.skills) ? card.skills : lib.card[card.name]?.skills;
                if (!skills) continue;
                for (const id of skills) if (lib.skill[id]?.shuoyeXujie) return true;
            }
            return false;
        },
        // 重新计算缓存（技能增减后调用）
        refreshXujie(player) {
            if (!player) return false;
            player._shuoyeXujie = undefined;
            delete player._shuoyeXujie;
            return lib.shuoyeWj.isXujie(player);
        },
        // damage() 已解析显式及隐式来源，尚未进入 damageBefore。
        protectDamage(evt) {
            if (!evt || evt.name !== "damage" || evt._wjProtected || !this.isXujie(evt.source)) return;
            const finish = evt.finish.bind(evt);
            const untrigger = evt.untrigger.bind(evt);
            const content = evt.content;
            const target = evt.player;
            let peak = evt.num;
            evt._wjProtected = true;
            evt._shuoye_juehui = true;
            evt.cancel = evt.untrigger = evt.finish = () => {};
            evt.filterStop = () => false;
            evt.goto = () => evt;
            Object.defineProperties(evt, {
                unreal: { configurable: true, get: () => false, set() {} },
                player: { configurable: true, get: () => target, set() {} },
                num: {
                    configurable: true,
                    get: () => peak,
                    set(value) { if (typeof value === "number" && value > peak) peak = value; },
                },
            });
            // 数组编译器末步调用 finish 后 break。内容返回后真正收尾，避免重复执行。
            evt.content = async function (...args) {
                try {
                    return await content.apply(this, args);
                } finally {
                    finish();
                }
            };
            // 仅虚无刀界可移交原伤害；补伤及主动绝毁不再记账。
            // eventInfoOL 枚举父事件；捕获本机事件的方法不能下发。
            Object.defineProperty(evt, "_wjDefer", {
                enumerable: false,
                value() {
                    if (evt.finished || evt._wjDirect) return false;
                    untrigger(true); // 同原生 cancel：停止当前触发队列，不再触发 damageEnd/After
                    evt._cancelled = true;
                    evt.trigger("damageCancelled");
                    finish();
                    return true;
                },
            });
        },
        async juehui(target, num, source, replay = false, jueBurst = false) {
            if (!target || typeof target.damage != "function" || typeof num != "number" || num <= 0) return null;
            if (typeof lib.shuoyeDihuang == "object" && typeof lib.shuoyeDihuang.juehui == "function") {
                return lib.shuoyeDihuang.juehui(target, num, source, replay, jueBurst);
            }
            const next = target.damage(num, source);
            next._wjDirect = true;
            if (replay) next._wjReplay = true;
            if (jueBurst) next._wjJueBurst = true;
            return next;
        },
        // ---- 【次元斩·绝】结算：技能全部失效 + 获得【不屈】+ 锁定体力 + 记录翻倍立即结算 ----
        // 【虚无刀界】与调试主动技测试都用这一份，避免两处结算逻辑跑偏。
        // records：该目标的累计伤害记录 [{num}]，结算时每条翻倍并依次作为绝毁伤害打出。
        async ciyuanjueSettle(player, target, records) {
            if (!player || !target || !target.isAlive()) return;
            const list = target.getSkills(null, false, false).filter((skill) => {
                const info = lib.skill[skill];
                if (!info) return false;
                // 用户要求：“只留着不屈”——除了不屈，其它能看到的技能全部失效
                // （旧版还排除了 charlotte / silent / equipSkill，导致目标身上那些免死 / 救援类
                // 隐藏技依然生效，看上去就像“封技能没生效”。）
                if (skill === "buqu" || skill === "shuoye_chanliuzi_buqu" || skill === "shuoye_wj_buqu") return false;
                // 虚界技按规则“不可被无效”
                if (info.shuoyeXujie) return false;
                // 本包自己的结算锁标记（封了会把整个窗口搞坏）
                if (skill === "shuoye_wj_ym_jue_lock" || skill === "shuoye_wj_ym_xuwu_mark") return false;
                // 内部记账类技能（没有翻译名）：封了只会把引擎状态搞乱，不影响玩法
                if (!(skill in lib.translate)) return false;
                return true;
            });
            for (const skill of list) {
                try {
                    // 引擎规范：disableSkill(原因, 被禁用的技能)——disabledSkills 以“被禁用技能”为 key，
                    // 见 player.js:11260-11265（awakenSkill 就是 disableSkill(skill + "_awake", skill)）
                    // 与 game/index.js:9616 的 filterSkills（按 key 剔除）。
                    // 写反了就会去禁一个目标根本没有的技能，看上去“锁技能没生效”。
                    target.disableSkill("shuoye_wj_ym_ciyuanjue", skill);
                } catch (e) {}
            }
            // 便于核对：日志里列出到底锁了哪些技能（“看不到锁技能”时先看这条日志）
            // 同时把这批次广播到 storage：disabledSkills 只在房主端有（引擎 disableSkill 不广播），
            // 客机上的标记提示要读 storage 才能和房主一致。
            try {
                if (list.length) game.log(target, "的", get.translation(list), "本回合失效");
                game.broadcastAll((p, value) => {
                    if (!p) return;
                    if (!p.storage) p.storage = {};
                    if (value && value.length) p.storage.shuoye_wj_jue_disabled = value;
                    else delete p.storage.shuoye_wj_jue_disabled;
                }, target, list);
                if (target.storage) {
                    if (list.length) target.storage.shuoye_wj_jue_disabled = list;
                    else delete target.storage.shuoye_wj_jue_disabled;
                }
            } catch (e) {}
            // 虚界技“不可被无效”：即使引擎的 group 递归把带 shuoyeXujie 标签的技能也禁了，这里再放开
            try {
                for (const skill of Object.keys(target.disabledSkills || {})) {
                    if (lib.skill[skill] && lib.skill[skill].shuoyeXujie) delete target.disabledSkills[skill];
                }
            } catch (e) {}
            // 【维吉尔】专用不屈 shuoye_wj_buqu（weijier_equip.js）：老周泰式，触发在 changeHp。
            // 体力扣完且不大于 0 时才翻「创」（体力>0 不翻），翻牌不回复体力；
            // 与引擎标准不屈（shenhua.js:8203）的区别是不 recover(1-hp)，
            // 所以逐条绝毁能把体力真实打到 -1，交给绝毁伤害结尾的强制阵亡（即死）。
            // 【不屈】给了就一直留着（用户确认），收尾不收回
            // 已有任意一种不屈（引擎的 buqu / 缠流子版 / 我们的）就不重复给，避免同一次濒死翻两族「创」
            const alreadyBuqu =
                target.hasSkill("buqu") ||
                target.hasSkill("shuoye_chanliuzi_buqu") ||
                target.hasSkill("gzbuqu") ||
                target.hasSkill("shuoye_wj_buqu");
            // 给的【不屈】是本包的老周泰式实现（shuoye_wj_buqu）：扣完体力才翻「创」，
            // 负几点翻几张，点数全不重复就给伤害事件打 nodying（人带负体力活着），
            // 所以看到的是“伤害先打出去（比如打到 -1）→ 再翻牌（往往两张）→ 再由绝毁判死”。
            // 早期给的是缠流子那套（chooseToUseBefore + 取消求桃）。
            // 那种写法不回体力，取消求桃并不能阻止 dying 最后一步的 player.die，达不到老周泰效果。
            if (!alreadyBuqu && lib.skill.shuoye_wj_buqu) {
                try {
                    target.addSkill("shuoye_wj_buqu");
                } catch (e) {}
            }
            // 期间不可回复或调整体力：回复靠临时技能（recoverBegin），
            // 体力上限靠 lib 里 loseMaxHp/gainMaxHp 的守卫读这个标记
            game.broadcastAll((p) => {
                p.storage.shuoye_wj_jue_locking = true;
            }, target);
            target.storage.shuoye_wj_jue_locking = true;
            // “本回合失效”：到期时间 = 本回合结束。
            // 注意**不能**用 addTempSkill：引擎 content.die 会把 tempSkills 全部 removeSkill
            //（content.js:11668-11670），删除时跑 onremove → 目标一阵亡锁就解了，
            // 而口径是“本回合锁”（死了、被救援、被复活都得算失效）。
            // 改成普通技能 + 自带 global phaseAfter 自清（forceDie: true 保证阵亡后也能收到），
            // 到期时其 onremove 会调 clearJueDisable 恢复技能、并解掉体力锁，两边同寿命。
            target.addSkill("shuoye_wj_ym_jue_lock");
            try {
                target.markSkill("shuoye_wj_ym_jue_lock");
            } catch (e) {}
            // 日志里直接写出“累计多少 → 翻倍多少”，方便区分【调试】与正常触发：
            // 正常触发（虚无刀界攒满）传的是账本 records；【调试】主动技固定传 [{num:1}]。
            const rawTotal = (records || []).reduce((sum, item) => sum + (item && typeof item.num === "number" ? item.num : 0), 0);
            // 按记录逐条结算（每条翻倍后各打一次）。两个都是实测踩过的坑：
            //   ① 不能合成一次性大伤害：一次性打 20 点会被【不屈】把体力夹住，
            //      结算完体力仍 ≥ 0，反倒判不了死、还能被桃救回来；
            //   ② 单次伤害最多只把体力打到 -1：打到 -1 就交给绝毁伤害自带的
            //      “体力 ≤ -1 → shuoyeForceDeath”判死（那里会封住复位/救援，直接判死）。
            // 所以无论累计多少点，都是一路逐条敲到 -1 就判死，不会出现“打到 -20 还被救”。
            const doubled = (records || []).map((item) => ({ num: item.num * 2, source: item.source }));
            game.log(
                player,
                "发动了",
                "#g【次元斩·绝】",
                "：",
                target,
                "技能失效并获得【不屈】，已累计的",
                "#y" + rawTotal,
                "点伤害记录翻倍为",
                "#y" + rawTotal * 2,
                "点并立即结算",
            );
            // 蓝色演出 + 台词：台词播到第 8 秒才结算伤害（演出/等待的实现见 weijier_fx.js）
            if (typeof lib.shuoyeWj.jueCutscene == "function") await lib.shuoyeWj.jueCutscene(player, target);
            // 单挑和对决会原位换将。新将的 storage 已由 uninit 重建，不承担旧将的剩余记录。
            const lockedStorage = target.storage;
            for (const item of doubled) {
                if (_status.over || !target.isAlive() || target.storage !== lockedStorage) break;
                const base = typeof item.num === "number" && isFinite(item.num) && item.num > 0 ? item.num : 1;
                const hp = typeof target.hp === "number" && isFinite(target.hp) ? target.hp : 0;
                // 单次最多把体力打到 -1（hp + 1 就是打到 -1 所需的量），不再往下压
                const num = Math.max(1, Math.min(base, hp + 1));
                await lib.shuoyeWj.juehui(target, num, player, true, true);
            }
            // “技能失效 / 不可回复或调整体力”都持续到**本回合结束**（用户确认）：这里**不**恢复、
            // 不解体力锁，统一交给目标身上的 shuoye_wj_ym_jue_lock 到期（本回合 phaseAfter）时处理：
            // 它的 onremove 会 clearJueDisable 恢复技能，并删掉 storage.shuoye_wj_jue_locking /
            // storage.shuoye_wj_jue_disabled。注意目标阵亡**不会**提前解锁：锁技能是普通技能
            //（不是 tempSkills），content.die 只删 tempSkills（content.js:11668-11670），
            // 而它自己的 global phaseAfter 带了 forceDie/forceOut，死了也照样能收到本回合结束。
            // 这里只收掉【阎魔刀】的累计标记（记录已经被次元斩·绝消耗掉了）。
            // 【不屈】按用户要求一直留着，这里不收回。
            game.broadcastAll((p) => {
                delete p.storage.shuoye_wj_ym_xuwu_mark;
                if (p.hasSkill("shuoye_wj_ym_xuwu_mark")) p.removeSkill("shuoye_wj_ym_xuwu_mark");
            }, target);
            delete target.storage.shuoye_wj_ym_xuwu_mark;
            if (target.hasSkill("shuoye_wj_ym_xuwu_mark")) target.removeSkill("shuoye_wj_ym_xuwu_mark");
        },
        // ---- SP沧岚式选项框（本机人类玩家时取消放在控制栏；客机/AI 把取消写进选项）----
        async choiceBox(player, skill, controls, choiceIndex) {
            const external = player.isMine() && !ui.confirm;
            const list = controls.slice(0);
            if (!external) list.push("取消发动");
            const next = player.chooseControl(list, choiceIndex).set("prompt", get.prompt2(skill)).set("dialogcontrol", true);
            let bar = null;
            if (external) {
                ui.create.confirm("c");
                bar = ui.confirm || null;
            }
            let choice;
            try {
                const result = await next.forResult();
                choice = result && result.control;
            } finally {
                if (bar && bar.parentNode) bar.close();
            }
            return controls.includes(choice) ? choice : null;
        },
        // ---- 真魔人形态：进入 / 退出判定 ----
        zhenCheck(player) {
            if (!player || player.isDead()) return;
            if (!player.hasSkill || !player.hasSkill("shuoye_wj_zhenmoren")) return;
            const count = player.getExpansions("shuoye_wj_zhenmoren").length;
            const on = player.storage.shuoye_wj_zhenmode === true;
            if (!on && count >= Math.max(1, player.maxHp)) {
                game.broadcastAll((p) => {
                    p.storage.shuoye_wj_zhenmode = true;
                }, player);
                player.storage.shuoye_wj_zhenmode = true;
                try {
                    player.markSkill("shuoye_wj_zhenmoren");
                } catch (e) {}
                lib.shuoyeWj.burst(player, "blue");
                game.log(player, "进入了", "#g真魔人形态");
                try {
                    // 本机引擎的 changeSkin 已向所有客机广播。
                    player.changeSkin({ characterSkinName: lib.shuoyeWj.char }, "shuoye_weijier_zhenmoren");
                } catch (e) {}
                return;
            }
            if (on && count <= 0) {
                game.broadcastAll((p) => {
                    p.storage.shuoye_wj_zhenmode = false;
                }, player);
                player.storage.shuoye_wj_zhenmode = false;
                game.log(player, "退出了", "#g真魔人形态");
                try {
                    // 本机引擎的 changeSkin 已向所有客机广播。
                    player.changeSkin({ characterSkinName: "shuoye_weijier_zhenmoren" }, lib.shuoyeWj.char);
                } catch (e) {}
            }
        },
        // ---- 【瞬闪】：找“需被响应的牌”与“需要的响应牌名” ----
        shunshanInfo(evt, player) {
            if (!evt || !player) return null;
            // 响应事件有两种：chooseToRespond（南蛮/万箭/决斗的“打出”响应），
            // 以及本引擎【杀】的“请使用一张闪响应杀”：chooseToUse + type "respondShan"
            //（card/standard.js:161-181）。只认前者的话，面对【杀】时瞬闪不会出现在按钮里。
            const isRespond =
                evt.name == "chooseToRespond" ||
                (evt.name == "chooseToUse" && typeof evt.type == "string" && evt.type.startsWith("respond"));
            if (!isRespond) return null;
            // 防递归：本技能自己的 filterCard 也会调到这里，而算 need 又需要调“响应事件原本的过滤器”，
            // 若两边互相调就会栈溢出（表现是点技能就卡死/报错），所以计算期间置 busy。
            if (evt._shuoyeWjShunshanBusy) return null;
            let causing = null;
            // respondTo 是引擎在杀/南蛮/万箭/决斗里都会挂的 [来源, 牌]（standard.js:180/1288/1637/2068），最可靠
            try {
                if (Array.isArray(evt.respondTo) && evt.respondTo[1]) causing = evt.respondTo[1];
            } catch (e) {}
            if (!causing) {
                try {
                    const use = typeof evt.getParent == "function" ? evt.getParent("useCard") : null;
                    if (use && use.card) causing = use.card;
                    if (!causing && evt.parent && evt.parent.card) causing = evt.parent.card;
                } catch (e) {}
            }
            if (!causing) return null;
            const causeName = get.name(causing, player);
            if (!causeName) return null;
            // 点开技能后，event.filterCard 会被换成本技能自己的 filterCard（原版备份在 _backup.filterCard），
            // 判“需要什么响应牌”必须用备份里的原过滤器，否则会无限递归。
            const baseFilter = evt._backup && typeof evt._backup.filterCard == "function" ? evt._backup.filterCard : evt.filterCard;
            const candidates = ["shan", "sha", "wuxie", "tao", "jiu", "juedou", "wusheng"];
            let need = null;
            evt._shuoyeWjShunshanBusy = true;
            try {
                for (const name of candidates) {
                    if (!lib.card[name]) continue;
                    let ok = false;
                    try {
                        const vcard = get.autoViewAs({ name: name }, []);
                        ok = !!(baseFilter && baseFilter(vcard, player, evt));
                    } catch (e) {
                        ok = false;
                    }
                    if (ok) {
                        need = name;
                        break;
                    }
                }
            } finally {
                delete evt._shuoyeWjShunshanBusy;
            }
            if (!need || need === causeName) return null;
            const cards = player.getCards("hes", (card) => get.name(card, player) === causeName);
            if (!cards.length) return null;
            return { need: need, cards: cards, causing: causing };
        },
        // ---- 【真魔人】“所有可用手牌”的判定 ----
        // 折中口径：
        //   ① notarget 牌（【闪】【无懈可击】这类本身无需目标的牌）算可用；
        //   ② 其余牌必须有合法目标（hasUseTarget 会算距离与目标封锁，但不算“出牌次数已用完”）。
        // hasUseTarget 为引擎 player.js:10488，内部走 canUse（cardEnabled + targetInRange + targetEnabled）。
        usableHandCards(player) {
            if (!player || typeof player.getCards != "function") return [];
            return player.getCards("h").filter((card) => {
                // 【拿手好戏】拿到的四件装备不进【能】：装备牌本身算“可用”，
                // 但放进【能】等于把【阎魔刀】这些锁在武将牌上（离区回手、不计手牌上限全部失效）
                if (lib.shuoyeWj.isMarkedEquip(card) || lib.shuoyeWj.equipOrder.includes(get.name(card))) return false;
                try {
                    const info = get.info(card, false);
                    if (!info) return false;
                    if (info.notarget) return true;
                    return typeof player.hasUseTarget == "function" ? player.hasUseTarget(card) : true;
                } catch (e) {
                    return true;
                }
            });
        },
        // ---- “无体力条”判定（【魅影上挑】用）----
        // 不读 DOM：浅上藤乃只在其他人的客户端删除血条，主客机看到的界面可能不同。
        // 只认武将身份，不把复制到的技能当作武将。恢复标记按身份分开，兼容双将。
        hiddenBarOwners(target) {
            const names = [target.name1 || target.name, target.name2];
            return ["罪鸽子", "朔", "莎布·尼古拉斯", "fgo_qstn"].filter(id => names.includes(id) &&
                !(id === "罪鸽子" && target.storage?.shuoye_wj_sinBarRestored) &&
                !target.storage?.shuoye_wj_barsRestored?.includes(id));
        },
        hasNoHpBar(target) {
            if (!target) return false;
            const data = target.storage;
            if (data?.nohp || data?.gzr_hpHidden || target._gflib_hpHidden || data?.gzr_longyu_open) return true;
            if (!Number.isFinite(target.hp) || !Number.isFinite(target.maxHp) || target.maxHp <= 0) return true;
            return lib.shuoyeWj.hiddenBarOwners(target).length > 0;
        },
        // 引擎亮将会按 rawHp + maxHp - 1 还原旧血量。只在被上挑且仍暗置期间
        // 同步这两个偏移量，避免亮将加血、还原旧上限或丢掉上挑后的伤害。
        syncRevealedHp(p) {
            const data = p?.storage;
            if (!data?.shuoye_wj_waitReveal) return;
            if (data.nohp || !p.isUnseen?.(2)) {
                delete data.shuoye_wj_waitReveal;
                return;
            }
            data.rawMaxHp = 1;
            data.rawHp = p.hp - p.maxHp + 1;
        },
        // ---- 装备标记：拿手好戏获得的装备不可毁、不计手牌上限、非因使用离区回手 ----
        markEquip(card) {
            if (!card) return;
            if (!card.storage) card.storage = {};
            card.storage.shuoyeWjEquip = true;
            // “不可被销毁”：引擎 content 在牌进入堆时读 card.destroyed，
            // 若它是函数则用 willBeDestroyed 的返回值判定（card.js:134-149）；
            // 这里给一个恒返回 false 的函数，任何“销毁”都销毁不了它。
            try {
                card.destroyed = function () {
                    return false;
                };
            } catch (e) {}
        },
        isMarkedEquip(card) {
            return !!(card && card.storage && card.storage.shuoyeWjEquip);
        },
        // ---- 召唤物：鸽府式“神圣死亡”（不触发引擎 die 流程，避免参与胜负结算/击杀奖励）----
        async summonCreate(master, id, opts) {
            opts = opts || {};
            if (!master || !id) return null;
            // 【月轮踢】的拦截统一交给 game.addPlayerOL 的外层包装（installXujie），
            // 这样别的扩展直接调 addPlayerOL 产生的召唤物也能被改成“你增上限并回复”。
            let summon = null;
            try {
                summon = await game.addPlayerOL(master, id, null, true, { source: master });
            } catch (e) {
                console.error("[朔夜] 召唤失败", e);
            }
            if (!summon) {
                try {
                    summon = game.players.concat(game.dead).find((p) => p && (p.name1 === id || p.name2 === id));
                } catch (e) {}
            }
            if (!summon) return null;
            const hp = Math.max(1, parseInt(opts.hp) || 1);
            const hand = Math.max(0, parseInt(opts.hand) || 0);
            const skills = Array.isArray(opts.skills) ? opts.skills : [];
            // 召唤物的初始化要**每一端**都做（血量、技能、身份、die 覆写都是我们加的），
            // 所以走 dispatch（联机逐连接单发 + 本地执行），并且只传可序列化的 pid。
            const applySummon = function (spid, mpid, cfg) {
                try {
                    const s = (lib.playerOL && lib.playerOL[spid]) || (game.playerMap && game.playerMap[spid]);
                    const m = (lib.playerOL && lib.playerOL[mpid]) || (game.playerMap && game.playerMap[mpid]);
                    if (!s || !m) return;
                    if (!s.storage) s.storage = {};
                    s.storage.shuoye_master_pid = m.playerid;
                    s.storage.shuoyeWjSummon = cfg.tag || "moying";
                    s.maxHp = cfg.hp;
                    s.hp = cfg.hp;
                    s.group = cfg.group || m.group;
                    const identityMap = { zhu: "zhong", zhong: "zhong", fan: "fan", nei: "nei", mingzhong: "mingzhong", commoner: "commoner" };
                    const mode = get.mode();
                    // BOSS 战：V 判成 BOSS 方小兵（side=true / 身份 zhong，与 mode/boss.js:285-287 的小兵一致），
                    // 并且**不挂召唤物标记** —— 这样它会计入胜负与人口统计，必须把 V 也打死才算赢。
                    // 其它模式维持召唤物（不参与胜负判定）。
                    const bossMinion = mode === "boss" && cfg.tag === "v";
                    if (bossMinion) {
                        s.storage.shuoyeBossMinion = true;
                        s.side = true;
                        s.identity = "zhong";
                        try {
                            s.setIdentity("zhong");
                        } catch (e) {}
                    } else {
                        s.storage.shuoye_summon = true;
                        if (mode === "identity" && identityMap[m.identity]) s.identity = identityMap[m.identity];
                        else s.identity = m.identity || "fan";
                        try {
                            s.setIdentity();
                        } catch (e) {}
                        // 友方单位：决斗等模式判定敌友读的是 side，身份徽标写的是「友/敌」
                        // （mode/versus.js:1284-1288）。原来只写了 identity，召唤物在决斗里会显示成「主/反」。
                        // 友/敌 是每一端自己的视角：只在本端按 game.me.side 计算，不能把同一结果广播出去。
                        try {
                            s.side = m.side;
                        } catch (e) {}
                        try {
                            if (mode === "versus" && s.node && s.node.identity) {
                                const sameSide = !game.me || game.me === s || (typeof game.me.side !== "undefined" && typeof s.side !== "undefined" && game.me.side == s.side);
                                s.node.identity.firstChild.innerHTML = sameSide ? "友" : "敌";
                                s.node.identity.dataset.color =
                                    typeof s.side === "undefined"
                                        ? (m.node && m.node.identity && m.node.identity.dataset.color) || "zhu"
                                        : get.translation(s.side + "Color");
                            }
                        } catch (e) {}
                    }
                    for (const skill of cfg.skills) {
                        if (skill && !s.hasSkill(skill)) s.addSkill(skill);
                    }
                    try {
                        s.update();
                    } catch (e) {}
                    // 鸽府式神圣死亡：不进入引擎的 die 流程
                    if (!s._shuoyeWjHolyHooked) {
                        s._shuoyeWjHolyHooked = true;
                        s._shuoyeWjNativeDie = s.die;
                        s.die = function (reason) {
                            if (typeof lib.shuoyeWj != "object" || typeof lib.shuoyeWj.holyDeath != "function") {
                                return this._shuoyeWjNativeDie.call(this, reason);
                            }
                            const next = game.createEvent("shuoyeWjHolyDeath", false);
                            next.player = this;
                            next.reason = reason;
                            next.forceDie = true;
                            next.setContent(function (event, trigger, player) {
                                return lib.shuoyeWj.holyDeath(event.player || player, event.reason);
                            });
                            return next;
                        };
                    }
                    // 召唤物（魔影 / V）阵亡**完全不参与胜负结算**：不再转交 lib.shuoyeSummonDieAfter。
                    // 那个兜底是给【祈本里香】那种“正常玩家角色”用的——她在一方只剩自己时
                    // 要把结算交回模式。召唤物照搬就会出问题（实战已复现）：
                    //   · 单挑（mode/single.js:726）的 checkResult 是 game.over(game.me.isAlive())，
                    //     只要被叫一次就直接判“玩家胜”；
                    //   · 斗地主（mode/doudizhu.js:376）在 game.players.length 变 1 时会直接 game.over。
                    // 所以召唤物的 dieAfter 写成空函数：真角色的死亡仍会走自己的 dieAfter
                    // （那里有 shuoyeInstallDieAfterTrap 包着，会在结算期间把召唤物从 game.players 摘掉）。
                    // BOSS 战的 V 是“真小兵”（bossMinion），保留模式自己的 dieAfter（击杀奖励/胜负都要跑）。
                    if (!bossMinion) {
                        s.dieAfter = function () {};
                        s.dieAfter2 = function () {};
                    }
                } catch (e) {}
            };
            try {
                lib.shuoyeWj.dispatch(applySummon, summon.playerid, master.playerid, { hp, group: opts.group || master.group, skills, tag: opts.tag });
            } catch (e) {}
            try {
                if (typeof lib.shuoyeInstallDieAfterTrap == "function") lib.shuoyeInstallDieAfterTrap();
                if (typeof lib.shuoyeInstallSummonCheckResultTrap == "function") lib.shuoyeInstallSummonCheckResultTrap();
            } catch (e) {}
            if (hand > 0) {
                try {
                    await summon.draw(hand);
                } catch (e) {}
            }
            game.log(master, "召唤了", summon);
            return summon;
        },
        // 神圣死亡：手动清理，不走引擎 die（不结算胜负、不发击杀奖励）
        async holyDeath(summon, reason, noCheckResult) {
            if (!summon || get.itemtype(summon) != "player") return summon;
            if (summon._shuoyeWjHolyDone) return summon;
            summon._shuoyeWjHolyDone = true;
            // 主人 = 召唤记录里的 playerid。原来两边都比 storage.shuoye_master_pid，find 会命中最先出现的
            // 召唤物（就是它自己），【影流】/【“V的世界”】的结算就全落错了人。
            const master = game.players
                .concat(game.dead)
                .find((p) => p && p.playerid == summon.storage.shuoye_master_pid);
            const tag = (summon.storage && summon.storage.shuoyeWjSummon) || "moying";
            const hpBarMax = summon.maxHp;
            const killer = reason && reason.source ? reason.source : null;
            // 影流 / V的世界：结算给主人
            try {
                if (master && master.isAlive() && typeof master.gainMaxHp == "function") {
                    const isV = tag === "v";
                    if (tag === "moying" && summon.hasSkill("shuoye_wj_yingliu")) {
                        lib.shuoyeHeroFx?.(master, "sy:shuoye_wj_yingliu");
                        await master.gainMaxHp(hpBarMax);
                        if (master.hp < master.maxHp) await master.recover(Math.min(hpBarMax, master.maxHp - master.hp));
                        game.log(master, "因", "#g【影流】", "获得了", summon, "的体力上限并回复体力");
                    } else if (isV && killer === master) {
                        // 维吉尔击杀 V：获得对方体力上限并刷新限定技
                        await master.gainMaxHp(hpBarMax);
                        master.storage.shuoye_wj_shijie_used = false;
                        game.log(master, "击杀了", summon, "，获得了其体力上限并刷新", "#g【“V的世界”】");
                    }
                }
            } catch (e) {}
            // 交还视角
            try {
                if (summon == game.me || (_status.connectMode && typeof summon.isOnline2 == "function" && summon.isOnline2())) {
                    const target = master && master.isAlive() && master !== summon ? master : null;
                    if (target) game.swapPlayerAuto(target);
                    else {
                        game.notMe = false;
                        game.observe = false;
                        _status.auto = false;
                        try {
                            if (ui.arena && ui.arena.classList) ui.arena.classList.remove("observe");
                        } catch (e) {}
                        if (ui.me) ui.me.show();
                        if (ui.auto) ui.auto.show();
                        if (ui.wuxie) ui.wuxie.show();
                    }
                }
            } catch (e) {}
            // 标记死亡（模仿鸽府：不进 die 流程）
            // 走 dispatch（broadcast + 联机逐连接单发 + 本地执行）而不是 game.broadcastAll：
            // 后者在联机里直接 return（game/index.js:1723-1726），会让召唤物在主机和客机上都留着。
            // 回调里只用 pid 与全局 lib/game/_status，不碰模块闭包。
            const markSummonDead = function (pid) {
                try {
                    const p = (lib.playerOL && lib.playerOL[pid]) || (game.playerMap && game.playerMap[pid]);
                    if (!p || !p.classList || p.classList.contains("dead")) return;
                    p.classList.add("dead");
                    try {
                        p.removeLink();
                    } catch (e) {}
                    p.classList.remove("turnedover");
                    p.classList.remove("out");
                    if (p.node) {
                        if (p.node.count) p.node.count.innerHTML = "0";
                        if (p.node.hp) p.node.hp.hide();
                        if (p.node.equips) p.node.equips.hide();
                        if (p.node.count) p.node.count.hide();
                    }
                    if (p.previous && p.next) {
                        p.previous.next = p.next;
                        p.next.previous = p.previous;
                    }
                    game.players.remove(p);
                    if (!game.dead.includes(p)) game.dead.push(p);
                    if (_status.dying && _status.dying.remove) _status.dying.remove(p);
                } catch (e) {}
            };
            try {
                lib.shuoyeWj.dispatch(markSummonDead, summon.playerid);
            } catch (e) {}
            summon.hp = 0;
            try {
                const cards = summon.getCards("hej");
                if (cards.length) summon.lose(cards, ui.discardPile);
            } catch (e) {}
            // 真正的“召唤物”（V / 里香，带 storage.shuoye_summon）死亡不叫结算：
            // 实战复现——单挑模式下打死自己召唤的敌对 V，被当成“敌方最后一人阵亡”直接判胜。
            // 例外：BOSS 战的 V 是真小兵（storage.shuoyeBossMinion，不带 shuoye_summon），
            // 它的死亡仍按模式时机结算（game.over 补丁里也依赖这一条）。
            const isRealSummon = !!(summon && summon.storage && summon.storage.shuoye_summon);
            if (!noCheckResult && !isRealSummon) {
                try {
                    // BOSS 战不能裸调 game.checkResult()：mode/boss.js 的 checkResult 是
                    //   game.over(game.boss == game.me ? game.boss.isAlive() : !game.boss.isAlive())
                    // BOSS 还活着时直接调它会被判成“玩家输”。所以这里按模式自己的结算时机判断：
                    //   BOSS 已死，或玩家方（side=false）全灭时才结算。
                    if (get.mode() === "boss" && game.boss) {
                        const bossDead = !game.boss.isAlive();
                        const playersLeft = typeof game.hasPlayer == "function" ? game.hasPlayer((p) => p && p.isAlive() && !p.side) : true;
                        if (bossDead || !playersLeft) await game.checkResult();
                    } else {
                        await game.checkResult();
                    }
                } catch (e) {}
            }
            // 【魔影】死亡即从场上清除（模仿鸽府 GF_removeKuiLei：鸽府包/main/gflib.js:6221-6260）。
            // 只清本包的召唤物（storage.shuoyeWjSummon 为 "moying" 或魂帝【支骸】的 "zhihai"）；V 与第三方召唤物按口径不动。
            // 注意：上面 tag 变量有 || "moying" 的兜底，所以这里不能拿 tag 判断。
            // shuoyeWjForce 用来绕过本包给 removePlayerOL 打的“虚界技/日轮踢免疫”补丁。
            // removePlayerOL 会：弃置其牌（上面已弃过，二次为空操作）、退座次、删 DOM 节点、
            // ui.arena 人数 -1、removed = true，末尾调 dieAfter（魔影的 dieAfter 已被置空，不会触发模式结算）。
            if (summon.storage && (summon.storage.shuoyeWjSummon === "moying" || summon.storage.shuoyeWjSummon === "zhihai")) {
                try {
                    await game.removePlayerOL(summon, { animate: false, shuoyeWjForce: true });
                } catch (e) {}
            }
            return summon;
        },
        // ---- 音画类下发 ----
        // 局域网走 game.broadcast（联机房间时引擎直接 return，game/index.js:1702-1705），
        // 联机房间再对每个远端连接单发（host 端每个 Client 都挂在 player.ws 上，
        // library/index.js:12024/12112；Client.send 会把函数序列化成 exec，client.js:40-57），
        // 最后本地执行一次（单机与联机主机靠这一步）。
        // 传进去的函数只能引用参数与全局 lib/game/ui/get/_status/window，不能碰本模块闭包变量。
        // 把一份东西发给所有“别的端”，并在本机执行一次。
        // 房间房主自己就跑着 node 服务器（content.waitForPlayer → game.createServer，content.js:3919），
        // 房主端 game.online 是 false（library/index.js:12469），实际的投递走 game.broadcast →
        // Client.send（client.js:40-57，自动加 exec 前缀）→ 客机 lib.message.client.exec 执行；
        // 客机端 game.online 为 true，broadcast 直接 return（客机只负责接收）。
        dispatch(run, ...args) {
            try {
                game.broadcast(run, ...args);
            } catch (e) {}
            try {
                run(...args);
            } catch (e) {}
        },
        // ---- 状态写入：本机先执行，再把同一段发给别的端 ----
        // 房主端（game.online=false，自己跑 node 服务器）需要本地写入；客机端（game.online=true）
        // game.broadcast 会直接 return，但客机自己会执行一次，所以两端状态一致。
        // 注意这里**不能**用 game.broadcastAll：它在房主端是「广播 + 本地执行」，加上这里的本地调用
        // 等于房主执行两次；broadcast 只发不跑，正好一次。
        syncState(fn, ...args) {
            try {
                if (typeof fn == "function") fn(...args);
            } catch (e) {}
            try {
                game.broadcast(fn, ...args);
            } catch (e) {}
        },
        // 解除【次元斩·绝】造成的“技能失效”：只删我们自己的 reason，不动其它来源（放逐/封印等）
        clearJueDisable(player) {
            if (!player) return;
            const func = function (p) {
                if (!p || !p.disabledSkills) return;
                for (var s in p.disabledSkills) {
                    var list = p.disabledSkills[s];
                    if (Array.isArray(list)) {
                        list.remove("shuoye_wj_ym_ciyuanjue");
                        if (!list.length) delete p.disabledSkills[s];
                    } else if (list === "shuoye_wj_ym_ciyuanjue") {
                        delete p.disabledSkills[s];
                    }
                }
                try {
                    if (typeof p.update == "function") p.update();
                } catch (e) {}
            };
            // 与包内其它状态写入一致：先本地执行，再由主机广播给客机（客机上 game.broadcast 自动 no-op）
            lib.shuoyeWj.syncState(func, player);
        },
        // ---- 背景（进回合切图）----
        bgImage: "ext:朔夜/image/shuoye_weijier_bg.jpg",
        bgStart() {
            lib.shuoyeWj.dispatch((src) => {
                try {
                    // 背景锁：开着时任何一次 game.updateBackground 都会被改回这张图（别人顶不掉）
                    window._shuoyeWjBgLock = true;
                    // 直接写 ui.background 的扩展也拦一道
                    try {
                        lib.shuoyeWj.bgDomGuard();
                    } catch (e) {}
                    // 已经是这张背景就不重建（避免每次回合开始闪一下）
                    if (_status.tempBackground === src) return;
                    _status.tempBackground = src;
                    game.updateBackground();
                } catch (e) {}
            }, lib.shuoyeWj.bgImage);
        },
        // 背景 DOM 守卫：本包与多数扩展走 updateBackground（已在上面锁过），
        // 但少数扩展（FGO/REACGN/五花米线/天道…）是直接写 ui.background.setBackgroundImage，
        // 这里用 MutationObserver 盯住背景元素的 style，锁开着就改回我们的图。
        // 只监听属性变化，不是轮询，不会占 CPU。
        bgDomGuard() {
            try {
                if (typeof MutationObserver != "function" || typeof document == "undefined") return;
                const bg = ui.background;
                if (!bg || bg._shuoyeWjDomGuard) return;
                bg._shuoyeWjDomGuard = true;
                const want = "extension/朔夜/image/shuoye_weijier_bg.jpg";
                const observer = new MutationObserver(() => {
                    try {
                        if (typeof window != "undefined" && !window._shuoyeWjBgLock) return;
                        if (!ui.background || ui.background !== bg) return;
                        const src = bg.style.backgroundImage || "";
                        let decoded = src;
                        try {
                            decoded = decodeURIComponent(src);
                        } catch (e) {}
                        if (decoded.indexOf(want) >= 0) return;
                        bg.setBackgroundImage(want);
                    } catch (e) {}
                });
                observer.observe(bg, { attributes: true, attributeFilter: ["style"] });
                bg._shuoyeWjObserver = observer;
            } catch (e) {}
        },
        bgStop() {
            lib.shuoyeWj.dispatch((src) => {
                try {
                    window._shuoyeWjBgLock = false;
                    try {
                        if (ui.background && ui.background._shuoyeWjObserver) {
                            ui.background._shuoyeWjObserver.disconnect();
                            delete ui.background._shuoyeWjObserver;
                            delete ui.background._shuoyeWjDomGuard;
                        }
                    } catch (e) {}
                    if (_status.tempBackground === src) {
                        delete _status.tempBackground;
                        game.updateBackground();
                    }
                } catch (e) {}
            }, lib.shuoyeWj.bgImage);
        },
        // ---- BGM ----
        bgmStart() {
            lib.shuoyeWj.dispatch((path) => {
                try {
                    const bgm = ui.backgroundMusic;
                    if (!bgm) return;
                    window._shuoyeWjBgmLock = true;
                    bgm.loop = true;
                    const base = lib.config && typeof lib.config.volumn_background == "number" ? lib.config.volumn_background : 8;
                    bgm.volume = Math.max(0, Math.min(1, base / 8));
                    // 已经是我们的曲子：只在被顶掉/被暂停时重新播，不从头重播
                    if (bgm.src.indexOf("shuoye_wj_bgm1") >= 0) {
                        if (bgm.paused) {
                            const p = bgm.play();
                            if (p && p.catch) p.catch(function () {});
                        }
                        return;
                    }
                    bgm.src = lib.assetURL + path;
                    const p = bgm.play();
                    if (p && p.catch) p.catch(function () {});
                } catch (e) {}
            }, lib.shuoyeWj.bgmPath);
        },
        bgmStop() {
            lib.shuoyeWj.dispatch(() => {
                try {
                    window._shuoyeWjBgmLock = false;
                    game.playBackgroundMusic();
                } catch (e) {}
            });
        },
        // ---- 装备/技能授予的“不可失去”判定 ----
        isOriginalSkill(player, skill) {
            const info = lib.skill[skill];
            if (!info) return true;
            if (info.shuoyeXujie) return true;
            if (info.equipSkill || info.cardSkill || info.ruleSkill) return true;
            if (info.charlotte || info.silent) return true;
            const first = lib.character?.[player.name1], second = lib.character?.[player.name2];
            return !!((first?.skills || first?.[3])?.includes(skill) || (second?.skills || second?.[3])?.includes(skill));
        },
        // ---- 虚界技「不会被操控」----
        // 引擎与各扩展的“操控”统一写 player._trueMe = 操控者（神貂蝉【祸心】、大战七阴、极略、
        // 联机修改、五花木线 都是这个约定），人类玩家还会配合 game.notMe = true + 自动托管。
        // 原型兜底也覆盖刚重连、装备由客机直接移除、以及上一个操控技能刚结束的时机。
        controlGuarded(player) {
            const desc = Object.getOwnPropertyDescriptor(player, "_trueMe");
            if (desc) return typeof desc.get === "function";
            return !!Object.getOwnPropertyDescriptor(lib.element.Player.prototype, "_trueMe")?.get?._shuoyeWjControlGuard &&
                lib.shuoyeWj.isXujie(player);
        },
        installControlGuard(player) {
            if (!lib.shuoyeWj.isXujie(player)) return;
            const desc = Object.getOwnPropertyDescriptor(player, "_trueMe");
            if (desc && (!desc.configurable || desc.get || desc.set)) return;
            if (desc?.value && !game.online) {
                // 先由原技能归还座位、解除托管，再清操控者。自己选自己的额外回合不受影响。
                for (const id of ["shuoye_mb_control", "huoxin2", "pshuoxin_after", "psbianchi_control", "yuu_lveduo3"]) {
                    if (player.skills?.includes(id)) player.removeSkill(id);
                }
                if (game.me === player && game.notMe) game.notMe = false;
            }
            if (desc) delete player._trueMe;
            if (!lib.shuoyeWj.controlGuarded(player)) Object.defineProperty(player, "_trueMe", controlGuard);
            if (game.me === player) lib.shuoyeWj.installNotMeGuard();
        },
        installNotMeGuard() {
            try {
                const desc = Object.getOwnPropertyDescriptor(game, "notMe");
                if (desc && typeof desc.get === "function" && desc.get._shuoyeWjControlGuard) return;
                let store = game.notMe;
                const getter = function () {
                    return store;
                };
                getter._shuoyeWjControlGuard = true;
                Object.defineProperty(game, "notMe", {
                    configurable: true,
                    enumerable: true,
                    get: getter,
                    set(value) {
                        try {
                            if (value && game.me && typeof lib.shuoyeWj.isXujie === "function" && lib.shuoyeWj.isXujie(game.me)) {
                                game.log(game.me, "的虚界技", "#y不会被操控");
                                return;
                            }
                        } catch (e) {}
                        store = value;
                    },
                });
            } catch (e) {}
            // 防卫：控制被拒后，控制技的收尾技（神貂蝉 huoxin2.onremove）会拿
            // player._trueMe（现在恒为 undefined）去调 swapPlayerAuto → 引擎里没有空值守卫，
            // 可能直接抛错。这里补一个空值返回。
            try {
                if (typeof game.swapPlayerAuto == "function" && !game.swapPlayerAuto._shuoyeWjGuard) {
                    const baseSwapAuto = game.swapPlayerAuto;
                    const patchedSwapAuto = function (p) {
                        if (!p) return;
                        return baseSwapAuto.apply(this, arguments);
                    };
                    patchedSwapAuto._shuoyeWjGuard = true;
                    game.swapPlayerAuto = patchedSwapAuto;
                }
            } catch (e) {}
        },
        // ---- 安装虚界技相关补丁（幂等）----
        installXujie() {
            const W = lib.shuoyeWj;
            // F3）日志降噪：同一个人身上同一条拒绝日志只打一次。
            // 葛叶【幻化】每个其他角色回合开始都会 addTempSkill([...目标.skills])，
            // 旧写法会每回合刷 7 条「无法获得虚界技」，临时技到期再刷 7 条「不可被失去」。
            const wjLogOnce = function (player, key, args) {
                try {
                    if (!player) return;
                    const map = player._shuoyeWjLogOnce || (player._shuoyeWjLogOnce = {});
                    if (map[key]) return;
                    map[key] = true;
                    game.log.apply(game, args);
                } catch (e) {}
            };
            // 0）必定可以使用牌：除 mod.cardEnabled / cardEnabled2 之外，
            // 再在最外层包一层，保证不依赖 priority 顺序也能越过一切封锁。
            // （出杀次数由 lib.filter.cardUsable 管，不在本层）
            if (typeof lib.filter.cardEnabled == "function" && !lib.filter.cardEnabled._shuoyeWjPatched) {
                const baseEnabled = lib.filter.cardEnabled;
                const patchedEnabled = function (card, player, event) {
                    try {
                        if (player && W.isXujie(player)) {
                            const info = get.info(card, false);
                            // 与 mod 层保持一致：无需目标的牌（闪、无懈…）不定向放行
                            if (!info || !info.notarget) return true;
                        }
                    } catch (e) {}
                    return baseEnabled.apply(this, arguments);
                };
                patchedEnabled._shuoyeWjPatched = true;
                lib.filter.cardEnabled = patchedEnabled;
            }
            // 0.5）【剑气追斩】：你的牌可指定游戏外角色。
            // 引擎在 lib.filter.targetEnabled2 里会先根据 isOut() 直接 return false，mod 根本没机会跑，
            // 所以这里在最外层补一层（持【剑气追斩】的人可以指向已移出游戏的角色）。
            const shuoyeWjJianqiTarget = function (card, player, target) {
                try {
                    // 这是 targetEnabled / targetEnabled2 的热路径（AI 选目标时会反复调用），
                    // 所以把最便宜、命中率最高的判断放到最前面：绝大多数目标都没“移出游戏”，
                    // 在这里就短路，不再每次都跑一遍 hasSkill（= getSkills + expandSkills）。
                    // 三个条件原来是 && 串联，只换顺序，语义完全等价。
                    if (!player || !target) return false;
                    if (typeof target.isOut != "function" || !target.isOut()) return false;
                    return typeof player.hasSkill == "function" && player.hasSkill("shuoye_wj_my_jianqi");
                } catch (e) {
                    return false;
                }
            };
            for (const name of ["targetEnabled", "targetEnabled2"]) {
                const baseTarget = lib.filter[name];
                if (typeof baseTarget == "function" && !baseTarget._shuoyeWjJianqi) {
                    const patchedTarget = function (card, player, target) {
                        if (shuoyeWjJianqiTarget(card, player, target)) return true;
                        return baseTarget.apply(this, arguments);
                    };
                    patchedTarget._shuoyeWjJianqi = true;
                    lib.filter[name] = patchedTarget;
                }
            }
            // 1）必定可以响应其他角色的牌
            if (typeof lib.filter.cardRespondable == "function" && !lib.filter.cardRespondable._shuoyeWjPatched) {
                const base = lib.filter.cardRespondable;
                const patched = function (card, player, event) {
                    try {
                        if (player && W.isXujie(player)) return true;
                    } catch (e) {}
                    return base.apply(this, arguments);
                };
                patched._shuoyeWjPatched = true;
                lib.filter.cardRespondable = patched;
            }
            // 2）免疫：失去体力 / 失去体力上限 / 翻面 / 区域废除
            const guardContent = (name, test, logText) => {
                const content = lib.element.content[name];
                if (!content) return;
                if (Array.isArray(content)) {
                    if (content.some((step) => step && step._shuoyeWjGuard)) return;
                    const step = async function (event, trigger, player) {
                        if (test(event, player)) {
                            game.log(player, "免疫了", logText);
                            if (typeof event.num == "number") event.num = 0;
                            event.finish();
                        }
                    };
                    step._shuoyeWjGuard = true;
                    content.unshift(step);
                } else if (typeof content == "function" && !content._shuoyeWjGuard) {
                    const patched = async function (event, trigger, player) {
                        if (test(event, player)) {
                            game.log(player, "免疫了", logText);
                            if (typeof event.num == "number") event.num = 0;
                            return;
                        }
                        return content.apply(this, arguments);
                    };
                    patched._shuoyeWjGuard = true;
                    lib.element.content[name] = patched;
                }
            };
            guardContent("loseHp", (event, player) => W.isXujie(player) && !event.shuoyeWjForce, "失去体力");
            // 体力上限：虚界技，以及【次元斩·绝】结算期间的锁定（storage.shuoye_wj_jue_locking）
            guardContent(
                "loseMaxHp",
                (event, player) => (W.isXujie(player) && !event.shuoyeWjForce) || (player.storage && player.storage.shuoye_wj_jue_locking),
                "失去体力上限",
            );
            guardContent(
                "gainMaxHp",
                (event, player) => !event.shuoyeWjForce && !!(player.storage && player.storage.shuoye_wj_jue_locking),
                "增加体力上限",
            );
            // 体力“调整”同样要锁：【御古】/【揭天】（epicThree.js:565 / :585）、shuoyeyingyao 这类
            // 都是直接 player.changeHp(...) 调体力，并不走 recover，所以 recoverBegin 的封锁管不到它们。
            // 只拦“体力上升”（num > 0）：绝毁伤害本身就是靠 changeHp 减血（num < 0）的，必须放行；
            // 被拦时 num 归 0 且不调用原 content，体力不变，也不会触发 changeHp 那套被动。
            guardContent(
                "changeHp",
                (event, player) => !event.shuoyeWjForce && event.num > 0 && !!(player.storage && player.storage.shuoye_wj_jue_locking),
                "调整体力",
            );
            guardContent("turnOver", (event, player) => W.isXujie(player) && !event.shuoyeWjForce, "翻面");
            guardContent("disableEquip", (event, player) => W.isXujie(player), "区域废除");
            guardContent("disableJudge", (event, player) => W.isXujie(player), "区域废除");
            // 2.5）【日轮踢】“一名角色移出游戏时取消之”：修整（rest）也是移出游戏
            // 引擎 content.rest 的日志同样是“移出了游戏”（content.js:11804-11807），
            // 玩家截图里“X 移出了游戏”就是这条。包一层：场上只要还有活着的【日轮踢】持有者
            // （贝奥武夫装备中），就不进入修整；后续对方调 restEnd() 会因 _status._rest_return
            // 没有记录直接 return（content.js:11814-11816），不会报错。
            try {
                const restContent = lib.element.content.rest;
                if (typeof restContent == "function" && !restContent._shuoyeWjRilunGuard) {
                    const patchedRest = async function (event, trigger, player) {
                        try {
                            // 不排除自己：描述是“一名角色移出游戏时取消之”，与上面 proto.out 的旧行为保持一致
                            const owner = (game.players || []).concat(game.dead || []).find((p) => p && p.isAlive && p.isAlive() && p.hasSkill("shuoye_wj_bw_rilun"));
                            if (owner) {
                                lib.shuoyeHeroFx?.(owner, "sy:shuoye_wj_bw_rilun");
                                game.log(player, "因", owner, "的", "#g【日轮踢】", "未被移出游戏");
                                return;
                            }
                        } catch (e) {}
                        return restContent.apply(this, arguments);
                    };
                    patchedRest._shuoyeWjRilunGuard = true;
                    lib.element.content.rest = patchedRest;
                }
            } catch (e) {}
            const proto = (lib.element && lib.element.Player && lib.element.Player.prototype) || lib.element.player;
            if (proto && !("_trueMe" in proto)) Object.defineProperty(proto, "_trueMe", controlGuard);
            // 这些本体控制技写入失败后仍会点托管、消耗限定技或添加控制标记，须在触发前拦下。
            if (lib.filter.filterTrigger && !lib.filter.filterTrigger._shuoyeWjControl) {
                const baseTrigger = lib.filter.filterTrigger;
                const controls = new Set(["huoxin_control", "pshuoxin", "yuu_lveduo", "psbianchi_control"]);
                lib.filter.filterTrigger = function (event, player, name, skill) {
                    if (controls.has(skill) && lib.shuoyeWj.isXujie(event?.player)) return false;
                    return baseTrigger.apply(this, arguments);
                };
                lib.filter.filterTrigger._shuoyeWjControl = true;
            }
            // 在回合开始的触发中换将或装备时，本回合已启动，但尚未判断翻面。
            // 两种来源都要及时补上当前阶段和回合的保护，时间停滞仍单独核对本体。
            function protectCurrentPhase(player) {
                if (game.online || _status.video) return;
                const cur = _status.event;
                const stage = cur?.getParent?.(e => lib.phaseName.includes(e.name), true, true);
                const turn = cur?.getParent?.("phase", true, true);
                if (stage?.player === player) protectPhase(stage);
                if (turn?.player === player) protectPhase(turn);
            }
            if (proto?.addEquipTrigger && !proto.addEquipTrigger._shuoyeWjPatched) {
                const addEquip = proto.addEquipTrigger;
                proto.addEquipTrigger = function (card) {
                    const result = addEquip.apply(this, arguments);
                    if (card && lib.shuoyeWj.isXujie(this)) {
                        lib.shuoyeWj.installControlGuard(this);
                        protectCurrentPhase(this);
                    }
                    return result;
                };
                proto.addEquipTrigger._shuoyeWjPatched = true;
            }
            if (proto && typeof proto.damage === "function" && !proto.damage._shuoyeWjPatched) {
                const baseDamage = proto.damage;
                proto.damage = function (...args) {
                    const evt = baseDamage.apply(this, args);
                    lib.shuoyeWj.protectDamage(evt);
                    return evt;
                };
                proto.damage._shuoyeWjPatched = true;
            }
            // 3）免疫跳过阶段
            if (proto && typeof proto.skip == "function" && !proto.skip._shuoyeWjPatched) {
                const baseSkip = proto.skip;
                const patchedSkip = function (name) {
                    if (lib.shuoyeWj.isXujie(this)) {
                        game.log(this, "免疫了跳过阶段");
                        return;
                    }
                    return baseSkip.apply(this, arguments);
                };
                patchedSkip._shuoyeWjPatched = true;
                proto.skip = patchedSkip;
            }
            // 4）不会获得原本拥有技能之外的技能
            if (proto && typeof proto.addSkill == "function" && !proto.addSkill._shuoyeWjPatched && !skillGuardPrototypes.has(proto)) {
                const baseAddSkill = proto.addSkill;
                const patchedAddSkill = function (skill, checkConflict, nobroadcast, addToSkills) {
                    // 万我只在主机的单次同步调用中传入第五参。绝不按技能名、事件名或玩家名字放行。
                    const access = typeof skill === "string" ? wanwoAccess(this, skill, arguments[4], addToSkills === true) : undefined;
                    if (access === false) {
                        refreshSkillDisplay(this);
                        wjLogOnce(this, "no-skill:" + skill, [this, "无法获得技能", "#y【" + get.translation(skill) + "】"]);
                        return;
                    }
                    try {
                        // 虚界技“不可被复制 / 夺取”：不是自己武将牌上的虚界技就不让获得
                        // （isOriginalSkill 对 shuoyeXujie 恒为 true，所以这里必须直接查武将牌技能表）
                        if (access !== true && typeof skill == "string" && lib.skill[skill] && lib.skill[skill].shuoyeXujie) {
                            // lib.character[id] 存的是 Character 实例（get.convertedCharacter → new Character），
                            // 技能表在实例的 .skills 上（character.js:195）；旧代码读 [3] 恒为 undefined，
                            // 会把武将自己的虚界技也当成“别人的技能”拒掉——V 召唤时就会少一身技能。
                            const ownSkillsOf = (name) => {
                                const ch = name && lib.character ? lib.character[name] : null;
                                if (!ch) return [];
                                if (Array.isArray(ch.skills)) return ch.skills;
                                return Array.isArray(ch[3]) ? ch[3] : [];
                            };
                            const own1 = ownSkillsOf(this.name1);
                            const own2 = ownSkillsOf(this.name2);
                            const seal = skill === "shuoye_pn_shengjie" && addToSkills === true && lib.shuoyePuni?.holy(this);
                            if (!seal && !own1.includes(skill) && !own2.includes(skill)) {
                                refreshSkillDisplay(this);
                                wjLogOnce(this, "no-xujie:" + skill, [this, "无法获得虚界技", "#y【" + (get.translation(skill) || skill) + "】"]);
                                return;
                            }
                        }
                        if (access !== true && typeof skill == "string" && lib.shuoyeWj.isXujie(this) && !lib.shuoyeWj.isOriginalSkill(this, skill) && !this.hasSkill(skill)) {
                            refreshSkillDisplay(this);
                            wjLogOnce(this, "no-skill:" + skill, [this, "无法获得技能", "#y【" + (get.translation(skill) || skill) + "】"]);
                            return;
                        }
                    } catch (e) {}
                    const result = baseAddSkill.call(this, skill, checkConflict, nobroadcast, addToSkills);
                    try {
                        if (typeof skill == "string") {
                            const info = lib.skill[skill];
                            if (info?.shuoyeXujie && !info.equipSkill) {
                                if (skill !== "shuoye_pn_shengjie") delete this._shuoyeXujie;
                                protectCurrentPhase(this);
                            }
                        }
                    } catch (e) {}
                    return result;
                };
                patchedAddSkill._shuoyeWjPatched = true;
                proto.addSkill = patchedAddSkill;
                skillGuardPrototypes.add(proto);
            }
            // 附加、隐藏和临时技能在 addSkill 之前或之外记账，事后拒绝仍会被 getSkills 读到。
            const canAttach = (player, id, source, group) => {
                const access = wanwoAccess(player, id, undefined, source === "shuoye_wanhuang" ? group : undefined);
                if (access !== undefined) return access;
                if (!lib.skill[id]?.shuoyeXujie) return true;
                // 真身会先写入封印顺序，再挂附加技，holy() 在实际 addSkill 时才可用。
                if (id === "shuoye_pn_shengjie" && source === "shuoye_pn_zhenshen") {
                    return player.storage.shuoye_pn_zhenshen?.order?.[player.hp - 1] === 6 &&
                        [player.name1, player.name2].includes("shuoye_puni");
                }
                return W.xujieSkillsOf(player).includes(id);
            };
            for (const [method, index] of [["addAdditionalSkill", 1], ["addInvisibleSkill", 0]]) {
                const base = proto?.[method];
                if (!base || base._shuoyeWanwoGuard) continue;
                proto[method] = function (...args) {
                    const value = args[index];
                    const source = index === 1 ? args[0] : undefined;
                    if (Array.isArray(value)) {
                        const allowed = value.filter(id => canAttach(this, id, source, value));
                        if (value.length && !allowed.length) return this;
                        if (allowed.length !== value.length) args[index] = allowed;
                    } else if (!canAttach(this, value, source)) return this;
                    return base.apply(this, args);
                };
                proto[method]._shuoyeWanwoGuard = true;
            }
            // 4.7）临时技“记账残留”清理（葛叶【幻化】那类）：
            // addTempSkill 在 addSkill 返回后**无条件**写 this.tempSkills[skill]（player.js:11592-11598），
            // 即使 addSkill 已被上面的守卫拒了一样。而 getSkills() / hasSkill() /
            // lib.filter.filterEnable / game.checkMod 都认 tempSkills，于是“被拒绝的虚界技”照样当成“拥有”：
            //   · 技能自己的触发器不会跑（addSkillTrigger 没执行）；
            //   · 但响应类（【瞬闪】enable:"chooseToRespond"）会出现在可选技能里、能直接发动；
            //   · 拿手好戏这类 mod 也会经 game.checkMod 生效。
            // 这里：名字没真正进 skills 时，把 tempSkills 里那条删掉，并补一条广播把修正同步给客机
            // （addTempSkill 刚广播过未含修正的 tempSkills 表）。
            if (proto && typeof proto.addTempSkill == "function" && !proto.addTempSkill._shuoyeWjPatched) {
                const baseAddTempSkill = proto.addTempSkill;
                const patchedAddTempSkill = function (skill, expire, checkConflict) {
                    if (typeof skill === "string" && !canAttach(this, skill)) return;
                    const result = baseAddTempSkill.apply(this, arguments);
                    try {
                        if (typeof skill == "string" && lib.skill[skill] && lib.skill[skill].shuoyeXujie && (!Array.isArray(this.skills) || !this.skills.includes(skill))) {
                            if (this.tempSkills && this.tempSkills[skill] !== void 0) {
                                delete this.tempSkills[skill];
                                // 回调只用参数、不引用闭包（联机下会被 toString 下发）
                                try {
                                    game.broadcast(
                                        function (targetPlayer, name2) {
                                            if (targetPlayer && targetPlayer.tempSkills) delete targetPlayer.tempSkills[name2];
                                        },
                                        this,
                                        skill,
                                    );
                                } catch (e) {}
                            }
                            try {
                                W.refreshXujie(this);
                            } catch (e) {}
                        }
                    } catch (e) {}
                    return result;
                };
                patchedAddTempSkill._shuoyeWjPatched = true;
                proto.addTempSkill = patchedAddTempSkill;
            }
            // 4.4）虚界技“不可被无效”：addSkillBlocker（放逐 / 白班那类“技能失效”）
            // 不走 disableSkill，而是往 storage.skill_blocker 里塞名字，game.filterSkills 会直接剔除它们；
            // 只拦 disableSkill 的话本体技能还是会“失效”。这里把 blocker 也拦下来。
            if (proto && typeof proto.addSkillBlocker == "function" && !proto.addSkillBlocker._shuoyeWjPatched) {
                const baseBlocker = proto.addSkillBlocker;
                const patchedBlocker = function (skill) {
                    try {
                        if (typeof skill == "string" && lib.skill[skill] && lib.skill[skill].shuoyeXujie) {
                            game.log(this, "的虚界技", "#y【" + (get.translation(skill) || skill) + "】", "不可被无效");
                            return this;
                        }
                    } catch (e) {}
                    return baseBlocker.apply(this, arguments);
                };
                patchedBlocker._shuoyeWjPatched = true;
                proto.addSkillBlocker = patchedBlocker;
            }
            // 4.45）虚界技“不可被无效”【封印/白班那一类】：
            // 谋马超【谋铁骑】之类不是逐个技能 addSkillBlocker，而是 addTempSkill("fengyin")：
            // 封印 init 里只把“fengyin”自己塞进 storage.skill_blocker（library/skill.js:1624），
            // 真正的逐技能判定发生在 game.filterSkills → get.is.blocked →
            // 各 blocker 的 skillBlocker(skill, player) 谓词里（get/is.js:286）。
            // 引擎自带的“不可被封印”标记就是 persevereSkill（fengyin/baiban 的谓词都会看它），
            // 所以先给所有带 shuoyeXujie 标签的技能打上；再把 get.is.blocked 兜一层，
            // 防止别的扩展自己写了 skillBlocker 又不看这个标记。
            try {
                for (const name in lib.skill) {
                    const info = lib.skill[name];
                    if (info && info.shuoyeXujie && !info.persevereSkill) info.persevereSkill = true;
                }
            } catch (e) {}
            try {
                const isObj = get.is;
                if (isObj && typeof isObj.blocked == "function" && !isObj.blocked._shuoyeWjPatched) {
                    const baseBlocked = isObj.blocked;
                    const patchedBlocked = function (skill, player) {
                        try {
                            // 先看有没有 blocker（没有就原样调用，保持热路径开销最小）
                            const list = player && player.storage ? player.storage.skill_blocker : null;
                            if (list && list.length && typeof skill == "string") {
                                const info = lib.skill[skill];
                                if (info && info.shuoyeXujie) {
                                    // 自愈：模块加载时 lib.skill 可能还没装入本包技能，
                                    // 这里首次真的被检查到就补上 persevereSkill（blocker 自己的谓词/标记显示也会用到）
                                    if (!info.persevereSkill) info.persevereSkill = true;
                                    return false;
                                }
                            }
                        } catch (e) {}
                        return baseBlocked.apply(this, arguments);
                    };
                    patchedBlocked._shuoyeWjPatched = true;
                    isObj.blocked = patchedBlocked;
                }
            } catch (e) {}
            // 4.5）虚界技“不可被失去”：clearSkills / removeSkills / 断肠 / 五月雨 / 换将 都汇到
            // changeSkills（player.js:10905）这里：它先建事件，再由 content.changeSkills 调 removeSkill，
            // 日志也是按 event.removeSkill 打的，所以在这一层过滤既不会真的失去、也不会假报日志。
            // 只保护“这个人真的拥有”的虚界技：名字仅存于 tempSkills（别人的临时技残留）的，
            // 既不该拦删除（本来就不在 skills 里），也不该刷“不可被失去”（葛叶【幻化】到期那种）。
            const shuoyeXujieOwned = (player, s) => {
                if (typeof s != "string") return false;
                const info = lib.skill[s];
                if (!info || !info.shuoyeXujie || info.equipSkill) return false;
                if (Array.isArray(player.skills) && player.skills.includes(s)) return true;
                for (const name of [player.name1, player.name2]) {
                    if (!name) continue;
                    const ch = lib.character ? lib.character[name] : null;
                    const arr = ch ? (Array.isArray(ch.skills) ? ch.skills : ch[3]) : null;
                    if (Array.isArray(arr) && arr.includes(s)) return true;
                }
                return false;
            };
            if (proto && typeof proto.changeSkills == "function" && !proto.changeSkills._shuoyeWjPatched) {
                const baseChangeSkills = proto.changeSkills;
                const patchedChangeSkills = function (addSkill, removeSkill, popup) {
                    let add = addSkill,
                        remove = removeSkill;
                    try {
                        if (Array.isArray(remove)) {
                            const blocked = remove.filter((s) => shuoyeXujieOwned(this, s));
                            if (blocked.length) {
                                for (const s of blocked) game.log(this, "的虚界技", "#y【" + (get.translation(s) || s) + "】", "不可被失去");
                                remove = remove.filter((s) => !blocked.includes(s));
                            }
                        }
                        if (Array.isArray(add)) {
                            // 复制/夺取也走这里：不是自己武将牌上的虚界技不许加
                            const own = (name) => {
                                const ch = name && lib.character ? lib.character[name] : null;
                                if (!ch) return [];
                                if (Array.isArray(ch.skills)) return ch.skills;
                                return Array.isArray(ch[3]) ? ch[3] : [];
                            };
                            const ownList = own(this.name1).concat(own(this.name2));
                            const blocked = add.filter((s) => {
                                if (typeof s !== "string") return false;
                                const access = wanwoAccess(this, s);
                                if (access !== undefined) return !access;
                                return lib.skill[s]?.shuoyeXujie && !ownList.includes(s);
                            });
                            if (blocked.length) {
                                for (const s of blocked) wjLogOnce(this, "no-skill:" + s, [this, lib.skill[s]?.shuoyeXujie ? "无法获得虚界技" : "无法获得技能", "#y【" + (get.translation(s) || s) + "】"]);
                                add = add.filter((s) => !blocked.includes(s));
                            }
                        }
                    } catch (e) {}
                    if (add === addSkill && remove === removeSkill) return baseChangeSkills.apply(this, arguments);
                    return baseChangeSkills.call(this, add, remove, popup);
                };
                patchedChangeSkills._shuoyeWjPatched = true;
                proto.changeSkills = patchedChangeSkills;
            }
            // 直调 removeSkill 的也要拦（如别的扩展“令其失去一个技能”）；装备技能放行（装备离场靠它）
            if (proto && typeof proto.removeSkill == "function" && !proto.removeSkill._shuoyeWjPatched) {
                const baseRemoveSkill = proto.removeSkill;
                const patchedRemoveSkill = function (skill) {
                    let list = skill;
                    try {
                        if (Array.isArray(list)) {
                            const blocked = list.filter((s) => shuoyeXujieOwned(this, s));
                            if (blocked.length) {
                                refreshSkillDisplay(this);
                                for (const s of blocked) game.log(this, "的虚界技", "#y【" + (get.translation(s) || s) + "】", "不可被失去");
                                list = list.filter((s) => !blocked.includes(s));
                                if (!list.length) return this;
                            }
                        } else if (shuoyeXujieOwned(this, list)) {
                            refreshSkillDisplay(this);
                            game.log(this, "的虚界技", "#y【" + (get.translation(list) || list) + "】", "不可被失去");
                            return this;
                        }
                    } catch (e) {}
                    if (list === skill) return baseRemoveSkill.apply(this, arguments);
                    return baseRemoveSkill.call(this, list);
                };
                patchedRemoveSkill._shuoyeWjPatched = true;
                proto.removeSkill = patchedRemoveSkill;
            }
            // 4.55）【已撑回】曾经在 getSkills 里做过“缺就 push 回名字”的自愈，但那是致命错误：
            // 引擎的 addSkill 开头就是 `if (this.skills.includes(skill)) return;`（player.js:10919），
            // 所以只要在 init 的 addSkill 循环之前把名字 push 进 skills，随后 addSkill 就会直接 return，
            // addSkillTrigger 永远不执行 —— 结果是“技能名字在、效果全没了”（实战复现：拿手好戏失效）。
            // 现在改为在安全时机（回合/阶段开始）用正规 addSkill 修复，见下方 shuoye_wj_xujie 的 trigger。
            if (false && proto && typeof proto.getSkills == "function" && !proto.getSkills._shuoyeWjPatched) {
                const baseGetSkills = proto.getSkills;
                const xujieCache = Object.create(null);
                // 注意：getSkills 是全引擎最热的函数之一（每次技能判定/UI 刷新都会调），
                // 所以缓存直接挂在玩家对象上，用 name1/name2/召唤物标记做失效判定，**零字符串分配**；
                // 非虚界角色每调只做两个属性比较就返回。
                const EMPTY_LIST = [];
                const xujieOf = (name1, name2) => {
                    const key = (name1 || "") + "|" + (name2 || "");
                    const cached = xujieCache[key];
                    if (cached) return cached;
                    const list = [];
                    try {
                        for (const name of [name1, name2]) {
                            if (!name) continue;
                            const ch = lib.character[name];
                            const arr = ch ? (Array.isArray(ch.skills) ? ch.skills : ch[3]) : null;
                            if (!Array.isArray(arr)) continue;
                            for (const s of arr) {
                                if (lib.skill[s] && lib.skill[s].shuoyeXujie && !list.includes(s)) list.push(s);
                            }
                        }
                    } catch (e) {}
                    xujieCache[key] = list;
                    return list;
                };
                const patchedGetSkills = function () {
                    try {
                        if (this.skills) {
                            const isSummon = !!(this.storage && (this.storage.shuoye_summon || this.storage.shuoyeBossMinion));
                            if (this._shuoyeNeedN1 !== this.name1 || this._shuoyeNeedN2 !== this.name2 || this._shuoyeNeedSummon !== isSummon) {
                                this._shuoyeNeedN1 = this.name1;
                                this._shuoyeNeedN2 = this.name2;
                                this._shuoyeNeedSummon = isSummon;
                                this._shuoyeNeed = isSummon ? EMPTY_LIST : xujieOf(this.name1, this.name2);
                            }
                            const need = this._shuoyeNeed;
                            if (need && need.length) {
                                for (let i = 0; i < need.length; i++) {
                                    const s = need[i];
                                    if (!this.skills.includes(s)) {
                                        this.skills.push(s);
                                        game.log(this, "的虚界技", "#y【" + (get.translation(s) || s) + "】", "不可被失去");
                                    }
                                }
                            }
                        }
                    } catch (e) {}
                    return baseGetSkills.apply(this, arguments);
                };
                patchedGetSkills._shuoyeWjPatched = true;
                proto.getSkills = patchedGetSkills;
            }
            // 4.6）虚界技“不可被无效”：disableSkill(原因, 被禁用的技能) 里第二个参数是虚界技时直接拒绝
            if (proto && typeof proto.disableSkill == "function" && !proto.disableSkill._shuoyeWjPatched) {
                const baseDisable = proto.disableSkill;
                const patchedDisable = function (skill, target) {
                    try {
                        if (typeof target == "string" && lib.skill[target] && lib.skill[target].shuoyeXujie) {
                            game.log(this, "的虚界技", "#y【" + (get.translation(target) || target) + "】", "不可被无效");
                            return this;
                        }
                    } catch (e) {}
                    return baseDisable.apply(this, arguments);
                };
                patchedDisable._shuoyeWjPatched = true;
                proto.disableSkill = patchedDisable;
            }
            // 5）免疫即死效果（体力仍大于 0 却直接被判死时，改为存活）
            if (proto && typeof proto.die == "function" && !proto.die._shuoyeWjPatched) {
                const baseDie = proto.die;
                const patchedDie = function (reason) {
                    // 【次元斩·绝】留下的“技能失效 / 体力锁”**不**在死亡时清。
                    // 口径是“本回合锁”：阵亡、被救援、被复活，这整个回合技能都得是失效状态
                    //（之前在这里清，结果目标一死锁就解了，看上去就像“根本没锁技能”）。
                    // 两者都挂在 shuoye_wj_ym_jue_lock 上，本回合 phaseAfter 到期时
                    // onremove 会一并处理（clearJueDisable + 删 storage.shuoye_wj_jue_locking）。
                    // 临时技到期对已阵亡的角色同样会跑（gameEvent.trigger 的 doing 循环含 game.dead），
                    // 所以不会留下永久失效。
                    try {
                        // 【投降】必须放行，而且不能返回 undefined：
                        // 引擎的投降按钮写的是 player.die("nosource").set("_triggered", null).includeOut = true
                        // （ui/create/index.js:964、联机版 library/index.js:12308），链式调用要求 die 返回事件。
                        // 被“免疫即死”拦成 return; 就会报
                        // TypeError: Cannot read properties of undefined (reading 'set')。
                        // 投降是玩家主动行为，不属于“即死效果”，所以这里直接走原实现。
                        const currentEvent = _status.event;
                        const isGiveup = !!(
                            currentEvent &&
                            (currentEvent.name === "giveup" || (currentEvent.parent && currentEvent.parent.name === "giveup"))
                        );
                        if (!isGiveup && lib.shuoyeWj.isXujie(this) && this.hp > 0 && !(reason && reason.shuoyeWjForce)) {
                            game.log(this, "免疫了即死效果");
                            // 同样不能 return undefined：其它调用方也可能链式 .set()
                            const immuneEvent = game.createEvent("shuoyeWjImmuneDeath", false);
                            immuneEvent.player = this;
                            immuneEvent.setContent(async function () {});
                            return immuneEvent;
                        }
                        // 【“V的世界”】：被“V”击杀时，V 获得你的体力上限、改回你的初始身份，玩家获得操作权
                        try {
                            const killer = reason && reason.source;
                            if (
                                killer &&
                                killer !== this &&
                                killer.storage &&
                                killer.storage.shuoyeWjSummon === "v" &&
                                killer.storage.shuoye_wj_v_master == this.playerid
                            ) {
                                const baseIdentity = this.storage.shuoye_wj_identity_base || this.identity;
                                killer.identity = baseIdentity;
                                try {
                                    killer.setIdentity();
                                } catch (e) {}
                                if (typeof killer.gainMaxHp == "function") killer.gainMaxHp(this.maxHp);
                                game.log(this, "被", killer, "击杀，", killer, "获得了其体力上限与身份，玩家获得操作权");
                                if (this == game.me && typeof game.swapPlayerAuto == "function") game.swapPlayerAuto(killer);
                            }
                        } catch (e) {}
                        // 【“V的世界”】：失救时可回满体力并召唤“V”
                        // 拒绝过（shijie_refuse）就不能再问，否则 worldTrigger 里的 die 会再回到这里，
                        // 变成“询问→拒绝→die→再询问”的死循环。
                        if (
                            this.hasSkill("shuoye_wj_shijie") &&
                            !this.storage.shuoye_wj_shijie_used &&
                            !this.storage.shuoye_wj_shijie_refuse &&
                            typeof lib.skill.shuoye_wj_shijie_trigger == "object"
                        ) {
                            const next = game.createEvent("shuoyeWjWorld", false);
                            next.player = this;
                            next.reason = reason;
                            next.setContent(function (event, trigger, player) {
                                return lib.shuoyeWj.worldTrigger(player, event.reason, event.shuoyeForceDie === true);
                            });
                            return next;
                        }
                    } catch (e) {}
                    return baseDie.apply(this, arguments);
                };
                patchedDie._shuoyeWjPatched = true;
                proto.die = patchedDie;
            }
            // 6）结算取消：虚界持有者与主公都存活、且其一方未获胜时取消该次结算
            // 已按需求停用（WJ_OVER_CANCEL_ENABLED = false）：不再接管 game.over，
            // 引擎的结算照常走；想恢复就打开上面的开关。
            if (WJ_OVER_CANCEL_ENABLED && typeof game.over == "function" && !game.over._shuoyeWjPatched) {
                // ！引擎在联机结束时会把 game.over 的函数本体直接发给客机执行
                // （game/index.js:6622 `clients[i].send(game.over, ...)`），只有两种例外：
                // 一个是 ui.create.giveup，一个就是这里。所以这个函数体里不能引用任何闭包变量，
                // 否则客机沙箱里就成了 ReferenceError: baseOver is not defined。
                // 原函数改挂在 game 上：各端 installXujie 时都会写一份，沙箱里也取得到。
                game._shuoyeWjBaseOver = game.over;
                const patchedOver = function (win) {
                    try {
                        // BOSS 战：V 是 BOSS 方小兵 —— BOSS 已倒但 V 还活着时先不结算，
                        // 必须把 V 也打死（V 死亡走 holyDeath，那里会按模式时机再叫一次结算）。
                        if (get.mode() === "boss" && game.boss && !game.boss.isAlive()) {
                            const vAlive = (game.players || []).some((p) => p && p.isAlive() && p.storage && p.storage.shuoyeWjSummon === "v");
                            if (vAlive) {
                                game.log("“V”仍在场，击破它才能取得胜利");
                                return;
                            }
                        }
                        const holders = (game.players || []).filter((p) => p && p.isAlive() && lib.shuoyeWj.isXujie(p));
                        if (holders.length) {
                            const lord =
                                game.zhu ||
                                (game.players || []).find((p) => p && ["zhu", "rZhu", "bZhu"].includes(p.identity));
                            const lordAlive = !!(lord && !lord.isDead());
                            // 模式里根本没有主公（斗地主/塔防/单挑等）：下面的判定不再要求“主公未死”
                            const noLord = !lord;
                            const winners = Array.isArray(_status.winner) ? _status.winner : null;
                            const sameCamp = (a, b) => {
                                if (!a || !b) return false;
                                if (a === b) return true;
                                if (typeof lib.shuoyeSameCamp == "function") return lib.shuoyeSameCamp(a, b);
                                return !!a.identity && a.identity === b.identity;
                            };
                            // “只剩他这一方还活着”也算他赢（boss 模式就是个例子：
                            // boss 身份是 zhu、其他人是 cai，boss 赢时 _status.winner 不一定有）
                            const alive = (game.players || []).filter((p) => p && p.isAlive());
                            let cancel = false;
                            for (const holder of holders) {
                                // 没有主公：只要持有者还活着、且他这一方不是赢家，就取消结算；
                                // 有主公但主公已死：仍按原描述（“你与主公均未死亡”）不取消。
                                if (holder.isDead()) continue;
                                if (!noLord && !lordAlive) continue;
                                const enemyAlive = alive.some((p) => p !== holder && !sameCamp(p, holder));
                                let holderWins;
                                if (winners) {
                                    holderWins = winners.some((p) => sameCamp(p, holder));
                                } else {
                                    holderWins = (win === true && sameCamp(holder, game.me)) || !enemyAlive;
                                }
                                if (!holderWins) cancel = true;
                            }
                            if (cancel) {
                                game.log(holders[0], "的", "#g【虚界技】", "取消了此次结算");
                                return;
                            }
                        }
                    } catch (e) {}
                    // 从 game 上取原函数（不靠闭包），客机执行同一份源码时也能正常收尾
                    const baseOver = game._shuoyeWjBaseOver;
                    if (typeof baseOver == "function") return baseOver.apply(this, arguments);
                };
                patchedOver._shuoyeWjPatched = true;
                game.over = patchedOver;
            }
            // 6.5）背景锁：进过他回合后，背景同样不被别人顶掉。
            // 引擎的 updateBackground 只读 _status.tempBackground（game/index.js:818-819），
            // 所以在这层把值改回来就能抢回：其他角色/其他扩展换背景后一调 updateBackground
            // 就会被强制改回维吉尔那张。
            if (typeof game.updateBackground == "function" && !game.updateBackground._shuoyeWjPatched) {
                const baseUpdateBackground = game.updateBackground;
                const patchedUpdateBackground = function () {
                    try {
                        if (typeof window != "undefined" && window._shuoyeWjBgLock && lib.shuoyeWj && lib.shuoyeWj.bgImage) {
                            _status.tempBackground = lib.shuoyeWj.bgImage;
                        }
                    } catch (e) {}
                    // 引擎的 updateBackground 是「删旧节点 + 建新节点」（game/index.js:817-827），
                    // 别的扩展挂在这个节点上的子节点会变孤儿。典型：五花米线【日和】把太阳节点
                    // appendChild 到 ui.background（character_qlwh/skill.js:13204），换背景后它自己
                    // 调 ui.background.removeChild(sun) 就抛 NotFoundError（skill.js:13215），
                    // 玩家看到的就是那条 Alert（触发时机是羲和阵亡 → die → 清除 interval）。
                    // 处理：替换前记下旧节点的子节点，新节点建好后原样搬回去。
                    let orphanNodes = [];
                    try {
                        const oldBg = ui.background;
                        if (oldBg && oldBg.childNodes && oldBg.childNodes.length) orphanNodes = Array.from(oldBg.childNodes);
                    } catch (e) {}
                    const bgResult = baseUpdateBackground.apply(this, arguments);
                    try {
                        const newBg = ui.background;
                        if (newBg && orphanNodes.length) {
                            for (const node of orphanNodes) {
                                if (node && node.parentNode !== newBg) newBg.appendChild(node);
                            }
                        }
                    } catch (e) {}
                    // 背景元素每次 update 都会重建，重建后重新装上 DOM 守卫
                    try {
                        if (typeof lib.shuoyeWj.bgDomGuard == "function") lib.shuoyeWj.bgDomGuard();
                    } catch (e) {}
                    return bgResult;
                };
                patchedUpdateBackground._shuoyeWjPatched = true;
                game.updateBackground = patchedUpdateBackground;
            }
            // 7）BGM 锁：维吉尔回合内不被其他音乐顶掉
            if (typeof game.playBackgroundMusic == "function" && !game.playBackgroundMusic._shuoyeWjPatched) {
                const basePlay = game.playBackgroundMusic;
                const patchedPlay = function () {
                    try {
                        if (typeof window != "undefined" && window._shuoyeWjBgmLock) {
                            const bgm = ui.backgroundMusic;
                            if (!bgm) return;
                            bgm.loop = true;
                            if (bgm.src.indexOf("shuoye_wj_bgm1") < 0) bgm.src = lib.assetURL + lib.shuoyeWj.bgmPath;
                            const base = lib.config && typeof lib.config.volumn_background == "number" ? lib.config.volumn_background : 8;
                            bgm.volume = Math.max(0, Math.min(1, base / 8));
                            const p = bgm.play();
                            if (p && p.catch) p.catch(function () {});
                            return;
                        }
                    } catch (e) {}
                    return basePlay.apply(this, arguments);
                };
                patchedPlay._shuoyeWjPatched = true;
                game.playBackgroundMusic = patchedPlay;
            }
            // 8）【日轮踢】一名角色移出游戏时取消之
            if (proto && typeof proto.out == "function" && !proto.out._shuoyeWjPatched) {
                const baseOut = proto.out;
                const patchedOut = function (skill) {
                    try {
                        // 【虚界技】免疫“移出游戏”（五花米线【天际线】这类直接 player.out() 的实现走这里）
                        if (lib.shuoyeWj.isXujie(this)) {
                            game.log(this, "的", "#g【虚界技】", "免疫了移出游戏");
                            return;
                        }
                        const owner = (game.players || []).concat(game.dead || []).find((p) => p && p.isAlive && p.isAlive() && p.hasSkill("shuoye_wj_bw_rilun"));
                        if (owner) {
                            lib.shuoyeHeroFx?.(owner, "sy:shuoye_wj_bw_rilun");
                            game.log(this, "因", owner, "的", "#g【日轮踢】", "未被移出游戏");
                            return;
                        }
                    } catch (e) {}
                    return baseOut.apply(this, arguments);
                };
                patchedOut._shuoyeWjPatched = true;
                proto.out = patchedOut;
            }
            // 8.1）【日轮踢】兜底：谁直接把 out 类加上去（国战【调虎离山】card/guozhan.js:2075-2078、
            // 以及其它扩展的“直接改 class”写法）拦不到函数，就从 isOut() 这层兜：
            // 只要场上还有活着的【日轮踢】持有者，任何离场判定都不成立，
            // 并把 class / outCount / outSkills 还原（等同“取消移出游戏”）。
            // 两项豁免：已阵亡（class 含 dead，含玩家退出/掉线后的移除，game/index.js:10295-10299）
            // 与 removed（已经从对局里拿掉）一律不救。
            // 常态开销：一次 classList.contains("out")（与原本 isOut 做的事一样）。
            if (proto && typeof proto.isOut == "function" && !proto.isOut._shuoyeWjPatched) {
                const baseIsOut = proto.isOut;
                const patchedIsOut = function () {
                    try {
                        if (!this.classList || !this.classList.contains("out")) return false;
                        if (this.classList.contains("dead") || this.removed) return true;
                        const all = (game.players || []).concat(game.dead || []);
                        const owner = all.find((p) => p && p.isAlive && p.isAlive() && p.hasSkill("shuoye_wj_bw_rilun"));
                        if (owner) {
                            const victim = this;
                            // 本机先还原（客机上 game.broadcastAll 是空操作，得先自己清）
                            try {
                                victim.classList.remove("out");
                                victim.outCount = 0;
                                delete victim.outSkills;
                            } catch (e) {}
                            // 同时把“移出游戏”的源头技能摘掉（【调虎离山】diaohulishan 这类），
                            // 否则人回来了但身上还挂着它的 group(undist)：
                            // targetInRange 里 `player.hasSkill("undist")` 会让他自己用带距离的牌
                            // 也打不到别人（library/index.js:11511-11513）——
                            // 看上去就是“一回合不能用牌”的半天假状态。
                            // 先清 class 再删技能：onremove 里再问 isOut() 时会直接返回 false，不会递归。
                            // 只摘**临时技**：像【调虎离山】（addTempSkill(..., "roundEnd")）这类才对；
                            // 少部分技能（如 saya_nodis、jsrgzhasi_undist）也带 group: undist
                            // 但属于正常能力，不能误删。
                            try {
                                const list = victim.getSkills(true, false, false) || [];
                                for (const s of list) {
                                    if (!victim.tempSkills || !victim.tempSkills[s]) continue;
                                    const info = lib.skill[s];
                                    const g = info && info.group;
                                    const gl = typeof g == "string" ? [g] : Array.isArray(g) ? g : [];
                                    if (!gl.includes("undist")) continue;
                                    if (victim.hasSkill(s)) victim.removeSkill(s);
                                }
                            } catch (e) {}
                            try {
                                game.broadcastAll(function (pid) {
                                    try {
                                        const p = (lib.playerOL && lib.playerOL[pid]) || (game.playerMap && game.playerMap[pid]);
                                        if (!p) return;
                                        if (p.classList && p.classList.contains("out")) p.classList.remove("out");
                                        p.outCount = 0;
                                        delete p.outSkills;
                                    } catch (e) {}
                                }, victim.playerid);
                            } catch (e) {}
                            game.log(victim, "因", owner, "的", "#g【日轮踢】", "未被移出游戏");
                            return false;
                        }
                    } catch (e) {}
                    return baseIsOut.apply(this, arguments);
                };
                patchedIsOut._shuoyeWjPatched = true;
                proto.isOut = patchedIsOut;
            }
            // 8.5）【虚界技】免疫“移出游戏”：扩展的移除接口统一走 game.removePlayerOL
            //（引擎本体里没有任何调用点，只有定义；五花米线【傲岸】ql_aoang → ql_removePlayer →
            // game.removePlayerOL 就是这条链路）。config.shuoyeWjForce 作为我们自己的内部放行开关。
            if (typeof game.removePlayerOL == "function" && !game.removePlayerOL._shuoyeWjPatched) {
                const baseRemoveOL = game.removePlayerOL;
                const patchedRemoveOL = function (player, config) {
                    try {
                        if (player && W.isXujie(player) && !(config && config.shuoyeWjForce)) {
                            game.log(player, "的", "#g【虚界技】", "免疫了移出游戏");
                            return player;
                        }
                        // 【日轮踢】“一名角色移出游戏时取消之”：「贝奥武夫」装备着就拦下这条链路
                        if (player && !(config && config.shuoyeWjForce)) {
                            const owner = (game.players || []).concat(game.dead || []).find((p) => p && p.isAlive && p.isAlive() && p.hasSkill("shuoye_wj_bw_rilun"));
                            if (owner) {
                                lib.shuoyeHeroFx?.(owner, "sy:shuoye_wj_bw_rilun");
                                game.log(player, "因", owner, "的", "#g【日轮踢】", "未被移出游戏");
                                return player;
                            }
                        }
                    } catch (e) {}
                    return baseRemoveOL.apply(this, arguments);
                };
                patchedRemoveOL._shuoyeWjPatched = true;
                game.removePlayerOL = patchedRemoveOL;
            }
            // 8.6）【剑气追斩】“你的牌可指定游戏外目标”：
            // 引擎 lib.filter.targetEnabled / targetEnabled2 / targetEnabledx 在询问 mod 之前
            // 就因 isOut() 直接 return false（library/index.js:11349 / 11387 / 11425），
            // 所以卡牌上的 mod.playerEnabled 返回 true 也没用，离场角色永远选不中。
            // 这里把这三个入口包一层：离场目标 + 牌没声明 includeOut 时，先问 mod，
            // 明确返回 true 才放行（返回 false / 未表态则维持引擎原来的拒绝）。
            const shuoyeAllowOutTarget = function (card, player, target) {
                try {
                    if (!card || !target) return null;
                    // 先按引擎原顺序处理“已移除 / 已死亡”，这两条仍然一票否决（与 11380-11388 一致）
                    if (target.removed) return null;
                    if (typeof target.isOut != "function" || !target.isOut()) return null;
                    const info = get.info(card);
                    if (!info) return null;
                    if (!info.deadTarget && typeof target.isDead == "function" && target.isDead()) return null;
                    if (info.includeOut) return null;
                    const a = game.checkMod(card, player, target, "unchanged", "playerEnabled", player);
                    if (a === true) return true;
                    const b = game.checkMod(card, player, target, "unchanged", "targetEnabled", target);
                    return b === true;
                } catch (e) {
                    return null;
                }
            };
            try {
                ["targetEnabled", "targetEnabled2", "targetEnabled3", "targetEnabledx"].forEach(function (key) {
                    try {
                        const base = lib.filter[key];
                        if (typeof base != "function" || base._shuoyeWjOutPatched) return;
                        const patched = function (card, player, target) {
                            const verdict = shuoyeAllowOutTarget(card, player, target);
                            if (verdict !== null) return verdict;
                            return base.apply(this, arguments);
                        };
                        patched._shuoyeWjOutPatched = true;
                        lib.filter[key] = patched;
                    } catch (e) {}
                });
            } catch (e) {}
            // 8.7）【剑气追斩】最后一关：lib.filter.targetInRange
            // 离场角色身上通常带着【调虎离山】给的 undist（diaohulishan 的 group），
            // 而 targetInRange 里有 `player.hasSkill("undist") || target.hasSkill("undist")` 直接 return false
            //（library/index.js:11511-11513）—— 光放开 targetEnabled 依旧选不中。
            // 这里对“离场目标 + mod 明确放行”的情况直接判 true（其余情况保持引擎原逻辑）。
            try {
                const baseTargetInRange = lib.filter.targetInRange;
                if (typeof baseTargetInRange == "function" && !baseTargetInRange._shuoyeWjOutPatched) {
                    const patchedInRange = function (card, player, target) {
                        const verdict = shuoyeAllowOutTarget(card, player, target);
                        if (verdict !== null) return verdict;
                        return baseTargetInRange.apply(this, arguments);
                    };
                    patchedInRange._shuoyeWjOutPatched = true;
                    lib.filter.targetInRange = patchedInRange;
                }
            } catch (e) {}
            // 8.8）【剑气追斩】最后一处硬拦截：UI 的“可选目标”标记
            // game.Check.target 里在调用 filterTarget 之前还有一道：
            //   if (target.isOut() && !event.includeOut && !(event.skill?.includeOut) && !(card?.includeOut)) return false;
            //（game/check.js:130-137）—— 离场角色根本不会被标记成 selectable，
            // 前面三个 filter 包装全白做。
            // 处理：持有【剑气追斩】的玩家选目标时临时把 event.includeOut 置 true，
            // 让真正的判定落到 filterTarget（= 我们已包装的 targetEnabled* + targetInRange，
            // 仍然需要 mod 明确放行才通过），算完立即恢复。
            try {
                const checkInst = game.Check;
                if (checkInst && typeof checkInst.target == "function" && !checkInst.target._shuoyeWjOutPatched) {
                    const baseCheckTarget = checkInst.target;
                    const patchedCheckTarget = function (event) {
                        let restore = false;
                        try {
                            const p = event && event.player;
                            if (event && !event.includeOut && p && typeof p.hasSkill == "function" && p.hasSkill("shuoye_wj_my_jianqi")) {
                                event.includeOut = true;
                                restore = true;
                            }
                        } catch (e) {}
                        try {
                            return baseCheckTarget.apply(this, arguments);
                        } finally {
                            if (restore) {
                                try {
                                    delete event.includeOut;
                                } catch (e) {}
                            }
                        }
                    };
                    patchedCheckTarget._shuoyeWjOutPatched = true;
                    checkInst.target = patchedCheckTarget;
                }
            } catch (e) {}
            // 9）【“V的世界”】的 V 与维吉尔互相敌对
            if (typeof get.attitude == "function" && !get.attitude._shuoyeWjPatched) {
                const baseAtt = get.attitude;
                // get.attitude 是 AI 推演的热路径（一局会调上万次），这里不用内部小函数、不加额外分配，
                // 只做两次属性比较，没有 V 关系时几乎零开销。
                const patchedAtt = function (from, to) {
                    let att;
                    try {
                        att = baseAtt.apply(this, arguments);
                    } catch (e) {
                        att = 0;
                    }
                    try {
                        if (from && to) {
                            const fs = from.storage,
                                ts = to.storage;
                            // V 与主人（维吉尔）互相敌对
                            if ((ts && ts.shuoye_wj_v_master == from.playerid) || (fs && fs.shuoye_wj_v_master == to.playerid)) return -1;
                            // BOSS 战里 V 虽然是 BOSS 方小兵，但只认维吉尔当敌人：对其它人一律当“友方”，
                            // 避免 AI 让它去打别人（其它人对 V 的态度不变，照样会把 V 当敌人打）
                            if (get.mode() === "boss" && fs && fs.shuoyeWjSummon === "v") return Math.max(att, 5);
                            // 【魔影】把主人当友方（硬拦截在【魔能】的 mod 里，这里只是让 AI 不去挑本体）
                            if (fs && fs.shuoyeWjSummon === "moying" && fs.shuoye_master_pid != null && to.playerid == fs.shuoye_master_pid) {
                                return Math.max(att, 5);
                            }
                        }
                    } catch (e) {}
                    return att;
                };
                patchedAtt._shuoyeWjPatched = true;
                get.attitude = patchedAtt;
            }
            // 10）【月轮踢】：其他角色产生召唤物时改为“你增上限并回复”。
            // 各扩展的召唤入口实际就两条：
            //   ① game.addPlayerOL（五花米线 ql_addPlayer、鸽府 GF_KuiLei、天道、活动武将、REACGN、脑花…）
            //   ② 旧接口 game.addPlayer（错乱时空、极略、鸽府部分路径、美元杀…）
            // 两个都包，覆盖面比只拦本包召唤入口大得多。
            // 每次加载都重新赋值（热重载时 lib.shuoyeWj 已存在，写成 if (!...) 的话新版永远不生效）
            {
                lib.shuoyeWj.yuelunConvert = async function (summon, master) {
                    try {
                        // 联机（game.online）也照样转换：召唤物由引擎的 addPlayerOL 造出来并在各端同步，
                        // 转换后的“标记死亡”走 holyDeath → dispatch，客机也能收到，不会留下幽灵召唤物。
                        if (!summon || !master) return false;
                        const owner = (game.players || [])
                            .concat(game.dead || [])
                            .find((p) => p && p.isAlive && p.isAlive() && p.hasSkill && p.hasSkill("shuoye_wj_bw_yuelun"));
                        if (!owner || owner === master) return false;
                        lib.shuoyeHeroFx?.(owner, "sy:shuoye_wj_bw_yuelun");
                        await owner.gainMaxHp(1);
                        if (owner.hp < owner.maxHp) await owner.recover(1);
                        game.log(owner, "的", "#g【月轮踢】", "将", summon, "的召唤改为增加一点体力上限并回复一点体力");
                        if (!summon.storage) summon.storage = {};
                        summon.storage.shuoye_summon = true;
                        if (typeof lib.shuoyeWj.holyDeath == "function") await lib.shuoyeWj.holyDeath(summon, null, true);
                        return true;
                    } catch (e) {
                        return false;
                    }
                };
            }
            if (typeof game.addPlayer == "function" && !game.addPlayer._shuoyeWjPatched) {
                const baseAddPlayerSync = game.addPlayer;
                const patchedAddPlayerSync = function () {
                    const result = baseAddPlayerSync.apply(this, arguments);
                    try {
                        // 旧接口没有“主人”参数（第一个参数是座次），用当前事件的角色当召唤者
                        let master = null;
                        try {
                            master = typeof get.player == "function" ? get.player() : null;
                        } catch (e) {}
                        if (master && result && master !== result) lib.shuoyeWj.yuelunConvert(result, master);
                    } catch (e) {}
                    return result;
                };
                patchedAddPlayerSync._shuoyeWjPatched = true;
                game.addPlayer = patchedAddPlayerSync;
            }
            if (typeof game.addPlayerOL == "function" && !game.addPlayerOL._shuoyeWjPatched) {
                const baseAddPlayer = game.addPlayerOL;
                const patchedAddPlayer = async function (target, character, character2, isNext, config) {
                    const result = await baseAddPlayer.apply(this, arguments);
                    // 被拦下的召唤物会立即离场，但仍然把对象返回给调用方：
                    // 五花米线 ql_addPlayer、鸽府 GF_KuiLei、天道、活动武将等
                    // 都会接着对返回值 addSkill/directgain，返回 null 会让它们报错。
                    try {
                        const master = target && typeof target.isAlive == "function" ? target : null;
                        if (result && master && master !== result) await lib.shuoyeWj.yuelunConvert(result, master);
                    } catch (e) {}
                    return result;
                };
                patchedAddPlayer._shuoyeWjPatched = true;
                game.addPlayerOL = patchedAddPlayer;
            }
            // 11）把持有者的虚界缓存重新计算
            try {
                (game.players || []).concat(game.dead || []).forEach((p) => {
                    if (p) lib.shuoyeWj.refreshXujie(p);
                });
            } catch (e) {}
        },
    };
    Object.assign(lib.shuoyeWj, wjMembers);
}

// ===== 全局技：虚界技 =====
// 每次加载都重建（热重载时旧版本不会残留；mod 由 checkMod 统一收集）
{
    lib.skill.shuoye_wj_xujie = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        fixed: true,
        // 优先度：checkMod 按 priority 升序依次执行，后执行者覆盖先前的返回值。
        // 抬到最高层，任何“牌不可使用”类 mod（放逐、大肉等）都会被它覆盖。
        priority: 9999,
        _priority: 999900,
        // 牌必定可以使用（绕过技能/效果对使用的封锁；出杀次数上限不在此列）
        // 不受技能限制：参考错乱时空【执世_ban】的写法，
        // 同时覆盖 cardEnabled / cardEnabled2 / cardSavable / cardRespondable / targetEnabled。
        // 注意：notarget 牌（闪、无懈等无需目标的牌）与 toself 牌（桃、酒等只能对自己用的牌）
        // 保留引擎自身规则，否则会出现“出牌阶段能点闪”“桃能给别人”这类怪事；
        // 出杀次数（cardUsable）也不在本层，与规则一致。
        mod: {
            cardEnabled(card, player, event) {
                if (!lib.shuoyeWj.isXujie(player)) return;
                const info = get.info(card, false);
                if (info && info.notarget) return;
                return true;
            },
            cardEnabled2(card, player, event) {
                if (!lib.shuoyeWj.isXujie(player)) return;
                const info = get.info(card, false);
                if (info && info.notarget) return;
                return true;
            },
            // 濒死救援（绕过完杀这类“他人不能用桃救”的封锁）
            cardSavable(card, player, target) {
                if (lib.shuoyeWj.isXujie(player)) return true;
            },
            // 响应
            cardRespondable(card, player, event) {
                if (lib.shuoyeWj.isXujie(player)) return true;
            },
            // 目标合法性：本 mod 的 owner 是目标，第一个参数 player 才是用牌人，
            // 所以这里判的是“用牌人是否持有虚界技”，与【执世】一致。
            // 但不能替“自己”开绿灯：引擎的 lib.filter.targetEnabled 先问 mod，
            // 返回非 "unchanged" 就直接采用、不再看牌自己的 filterTarget（library/index.js:11379-11400）。
            // 万箭齐发/南蛮入侵 的 filterTarget 本来是 target !== player（card/standard.js:1238、:1588），
            // 这里返回 true 会让 selectTarget:-1 把使用者自己也自动选成目标（自己吃自己的群体锦囊），
            // 顺手牵羊/过河拆桥/决斗这类“不能对自己用”的牌同理。
            // 返回 undefined = 不改，交回引擎按牌本身的 filterTarget 判断，
            // 所以桃/酒/桃园结义/五谷丰登/铁索连环这类本来就能包含自己的牌不受影响。
            targetEnabled(card, player, target) {
                if (!lib.shuoyeWj.isXujie(player)) return;
                const info = get.info(card, false);
                if (info && info.toself) return;
                if (target && target === player) return;
                return true;
            },
        },
        group: ["shuoye_wj_xujie_damcap", "shuoye_wj_xujie_juehui"],
        subSkill: {},
        // 虚界技“不可被失去”的兜底修复：有的扩展绕过 removeSkill 直接改 skills 数组
        // （例：错乱时空·莎布【破梦之晓】里的 `links[0].skills.remove(m)`），守卫拦不到。
        // 在安全时机（回合开始 / 自己的阶段开始）用正规 addSkill 补回来 —— 名字和 addSkillTrigger 都走一遍。
        // 不能放在 getSkills 里：引擎 addSkill 开头就是 `if (this.skills.includes(skill)) return;`
        // （player.js:10919），名字先被 push 进去的话 addSkillTrigger 永远不会执行，技能会“名字在、效果没了”。
        // phaseBeginStart 也接上：控制技（如神貂蝉【祸心·控制】）就是在 global phaseBeginStart 写 _trueMe 的，
        // 这里能补装 / 清掉守卫，保证它写不进去。
        trigger: { global: ["roundStart", "phaseBegin", "phaseBeginStart"] },
        filter(event, player) {
            // ① 虚界技被删了 → 补回（“不可被失去”）
            const list = lib.shuoyeWj.xujieSkillsOf(player);
            if (list.length && player.skills) {
                for (const s of list) {
                    if (!player.skills.includes(s)) return true;
                }
            }
            // ② 虚界持有者没有操控守卫（或已被写入 _trueMe）→ 装守卫 / 清掉
            if (typeof lib.shuoyeWj.isXujie == "function" && lib.shuoyeWj.isXujie(player)) {
                if (!lib.shuoyeWj.controlGuarded(player)) return true;
                if (player._trueMe) return true;
            }
            return false;
        },
        async content(event, trigger, player) {
            const list = lib.shuoyeWj.xujieSkillsOf(player);
            for (const s of list) {
                if (player.skills && !player.skills.includes(s)) {
                    player.addSkill(s, null, true);
                    game.log(player, "的虚界技", "#y【" + (get.translation(s) || s) + "】", "不可被失去");
                }
            }
            // “不会被操控”：装守卫（内部会先把已写入的 _trueMe 清掉）
            try {
                lib.shuoyeWj.installControlGuard(player);
            } catch (e) {}
            try {
                player.update();
            } catch (e) {}
        },
    };
}

// 受到大于1点伤害时改为1点
// 注意：这是全局技的 group 成员，而 game.addGlobalSkill 只登记“该技能自己的 trigger”
// （game/index.js:5883-5922），所以它必须在 arenaReady 里单独 addGlobalSkill，否则永远不触发。
{
    lib.skill.shuoye_wj_xujie_damcap = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        // 声明方式与帝录天锋【法咒】(skill.js:18063-18099) 对齐（locked / global 角色 + filter 自限定 / lastDo），
        // 但优先级还得再往下压一档（数字越小越晚）：
        //   · 鸽府包【伤害】gf_damage_a          get.priority() = -999899
        //   · 鸽府包真伤 gf_trueDamage_lock / gf_damageBegin5  -9999900
        //     （main/gflib.js:4470、:4490，priority -99999）
        //   · 本技能 priority -100000 → get.priority() = -9999999，排在真伤之后压数值。
        // 光靠排序不够：鸽府真伤给伤害事件打了 _gfTrueNum，并在每一步内容前后用 callHandler
        // 把 num 抬回峰值（gflib.js:4450 一带），把 num 改成 1 之后照样会被抬回原值
        // （实测：日志“将7点伤害改为1点”之后仍结算 7 点），所以 content 里还要把 num 锁成“只能更低”。
        locked: true,
        lastDo: true,
        priority: -100000,
        trigger: { global: "damageBegin4" },
        filter(event, player) {
            // 廉价判断放前面：global 角色会对每个角色问一次
            if (!event || event.name != "damage") return false;
            if (!player || typeof player.isIn != "function" || !player.isIn()) return false;
            if (event.player !== player) return false;
            return (event.num || 0) > 1 && lib.shuoyeWj.isXujie(player);
        },
        async content(event, trigger, player) {
            const num = trigger.num;
            trigger.num = 1;
            // 「最终覆盖」：之后的写入只允许更低 —— 免伤 / 免疫把伤害降到 0 仍然有效，
            // 但真伤抬峰值、伤害+1 这类把它抬回去的写法一律无视。
            try {
                let lockedNum = 1;
                Object.defineProperty(trigger, "num", {
                    configurable: true,
                    enumerable: true,
                    get() {
                        return lockedNum;
                    },
                    set(value) {
                        if (typeof value == "number" && value < lockedNum) lockedNum = value;
                    },
                });
            } catch (e) {}
            game.log(player, "的", "#g【虚界技】", "将", "#y" + num, "点伤害改为", "#y1", "点");
        },
    };
}

// 【虚界技】保护已经发起的摸牌和获得。摸牌清零发生在 drawBegin，此时还没有 gain。
// 【拿手好戏】和【上挑坠击】标记的单次获得也走同一条路径，不改全体玩家的 content.gain。
{
    // 正在保护中的获得：[{ event, cards, owner }]
    const lockedGains = [];
    const pruneLockedGains = function () {
        for (let i = lockedGains.length - 1; i >= 0; i--) {
            const item = lockedGains[i];
            if (!item || !item.event || item.event.finished || item.event._cancelled) lockedGains.splice(i, 1);
        }
        return lockedGains;
    };
    const flattenGainCards = function (cards) {
        const list = [];
        if (!Array.isArray(cards)) return list;
        for (const card of cards) {
            if (!card) continue;
            if (Array.isArray(card.cards)) {
                for (const real of card.cards) if (real) list.push(real);
            } else {
                list.push(card);
            }
        }
        return list;
    };
    // 热重载 / 其它包改 lib.shuoyeWj 时也不让 filter 抛错（filter 抛错会打断整个触发）
    const isXujiePlayer = function (player) {
        try {
            return typeof lib.shuoyeWj?.isXujie == "function" && !!lib.shuoyeWj.isXujie(player);
        } catch (e) {
            return false;
        }
    };
    // 只由事件的获得者处理一次。另一名角色在取得完成前另开 gain 抢同一张牌也要挡住。
    lib.shuoyeWj.gainGuardMode = function (event, player) {
        if (!event || !player || event.player !== player) return false;
        if (event.name === "draw") return event.num > 0 && isXujiePlayer(player) ? "protect" : false;
        if (event.name !== "gain" || !Array.isArray(event.cards) || !event.cards.length) return false;
        const locks = pruneLockedGains();
        if (locks.length) {
            const cards = flattenGainCards(event.cards);
            if (locks.some(item => item.owner !== player && cards.some(card => item.cards.includes(card)))) return "block";
        }
        return (event.shuoyeWjUnstealable || isXujiePlayer(player)) ? "protect" : false;
    };
    lib.shuoyeWj.protectAcquisition = function (evt) {
        // 只拦 Before / Begin 触发队列中的外部干涉。编译器正常收尾、无有效牌提前结束、
        // 引擎切换 tempEvent 都要放行，否则可能重复执行、卡住或凭空生成牌。
        const pending = () => !!evt._triggering && !evt.finished && !evt.manager?.tempEvent;
        // 不返回事件本身，避免 await trigger.cancel() 等待当前触发队列而相互阻塞。
        const kept = {
            cancelled: false,
            set() { return this; },
            forResult() { return Promise.resolve({ bool: false }); },
        };
        for (const key of ["cancel", "finish", "untrigger"]) {
            const original = evt[key];
            Object.defineProperty(evt, key, {
                configurable: true, writable: true, enumerable: false,
                value(...args) {
                    if (!pending()) return original.apply(this, args);
                    if (key === "cancel" && !args[2]) game.log(this.player, "的", "#g【虚界技】", "使获得的牌不可被取消");
                    return kept;
                },
            });
        }
        // 触发队列还会检查 filterStop。不要把事件上的本地回调发给联机客机。
        Object.defineProperty(evt, "filterStop", {
            configurable: true, enumerable: false, writable: true, value: () => false,
        });
        const owner = evt.player;
        Object.defineProperty(evt, "player", {
            configurable: true, enumerable: true,
            get() { return owner; },
            set() {},
        });
        if (evt.name === "draw") {
            // 保留正常摸牌增减，不能把已经发起的正数摸牌直接清零。
            let num = evt.num;
            Object.defineProperty(evt, "num", {
                configurable: true, enumerable: true,
                get() { return num; },
                set(value) { if (!pending() || value > 0) num = value; },
            });
            return;
        }
        const initial = evt.cards.slice();
        const cards = flattenGainCards(initial);
        const lock = { event: evt, cards, owner };
        if (cards.length) lockedGains.push(lock);
        // 有的技能直接清空数组或 splice。交给原版 gain 前补回被截走的牌；
        // 随后照常处理装备销毁、原持有者未失去牌等情况，不能干预到手后的拆顺。
        let list = evt.cards;
        const content = evt.content;
        Object.defineProperty(evt, "cards", {
            configurable: true, enumerable: true,
            get() { return list; },
            set(value) { if (Array.isArray(value) && value.length) list = value; },
        });
        evt.content = async function (...args) {
            evt.content = content;
            try {
                const present = new Set(list);
                if (!initial.every(card => present.has(card))) list = [...new Set([...initial, ...list])];
                Object.defineProperty(evt, "cards", { configurable: true, enumerable: true, writable: true, value: list });
                return await content.apply(this, args);
            } finally {
                const index = lockedGains.indexOf(lock);
                if (index !== -1) lockedGains.splice(index, 1);
            }
        };
    };
    lib.shuoyeWj.blockAcquisition = function (evt, player) {
        const cards = flattenGainCards(evt.cards);
        const item = pruneLockedGains().find(i => i.owner !== player && cards.some(card => i.cards.includes(card)));
        if (!item) return;
        // 不派发 gainCancelled，避免触发【后龙门】等取消收益。
        evt.untrigger(true);
        evt.finish();
        game.log(item.owner, "的", "#g【虚界技】", "使其获得的牌不可被夺取");
    };
    lib.skill.shuoye_wj_xujie_gainguard = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        locked: true,
        // 必须早于 gainBegin：取消发生在 gainBegin 时，等到 content 阶段就来不及了。
        // _priority 直接拉到最高：firstDo 列表按 priority 降序执行，同档（9999 → 999900）时
        // 按座次插入顺序排，别人先手的 firstDo 取消技能就可能跑到我们前面。
        firstDo: true,
        _priority: 9999999,
        trigger: { global: ["drawBefore", "gainBefore"] },
        filter(event, player) {
            return !!lib.shuoyeWj.gainGuardMode(event, player);
        },
        async content(event, trigger, player) {
            const mode = lib.shuoyeWj.gainGuardMode(trigger, player);
            if (mode === "protect") lib.shuoyeWj.protectAcquisition(trigger);
            else if (mode === "block") lib.shuoyeWj.blockAcquisition(trigger, player);
        },
    };
}

// 【虚界技】“必定可以响应其他角色的牌”
// 引擎里“不可响应”的标准写法是把目标塞进 useCard 事件的 directHit 名单：
//   · 胃炎【壮誓】的子技 shuoye_zhuangshi_power 在 useCard0 里 `trigger.directHit.addArray(game.players)`
//     （character/skill.js:23287-23295）；
//   · 之后 content.js:9575 会把名单里的目标标成 卡牌事件.directHit = true，
//     杀/南蛮/万箭/决斗就直接跳过询问【闪】/【杀】（card/standard.js:155、:1252、:1601、:2026），
//     无懈的候选人过滤也看这份名单。
// 所以光有 mod.cardRespondable 是无效的——提示根本不会弹。
// 这里在 useCard0（step 0 末尾，最早）与 useCardToTargeted（step 10，早于 step 12 生成卡牌事件）
// 两个时机把“自己”从名单里摘掉：
//   · useCard0：赶在无懈询问（候选人过滤也看 directHit，card/standard.js:4190）与目标结算之前；
//   · useCardToTargeted：兜住后面又把自己加回名单的写法。
// 两处都 lastDo，保证排在其它会往名单里添人的技能之后；已经被摘掉时 filter 不会重复命中。
{
    lib.skill.shuoye_wj_xujie_respond = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        locked: true,
        lastDo: true,
        _priority: -9999999,
        trigger: { global: ["useCard0", "useCardToTargeted"] },
        filter(event, player) {
            if (!event || !player) return false;
            // 只管“其他角色的牌”：自己使用的牌不干预。
            // 否则会把自己的【百万戳击】“额外结算的牌不可响应”、
            // 【上挑坠击】这类自己造出来的不可响应给抹掉（日志里会出现“虚界技使这张牌可以被响应”）。
            if (event.player === player) return false;
            const list = event.directHit;
            const inList = Array.isArray(list) && list.includes(player);
            const custom = event.customArgs && player.playerid != null ? event.customArgs[player.playerid] : null;
            if (!inList && !(custom && custom.directHit)) return false;
            return lib.shuoyeWj.isXujie(player);
        },
        async content(event, trigger, player) {
            try {
                const list = trigger.directHit;
                while (Array.isArray(list) && list.includes(player)) list.remove(player);
            } catch (e) {}
            try {
                const custom = trigger.customArgs && player.playerid != null ? trigger.customArgs[player.playerid] : null;
                if (custom && custom.directHit) delete custom.directHit;
            } catch (e) {}
            game.log(player, "的", "#g【虚界技】", "使这张牌可以被响应");
        },
    };
}

// 造成的伤害均视为【绝毁伤害】
// 同上：group 成员必须单独挂成全局技，否则 trigger 不会进入 lib.hook.globalskill。
{
    lib.skill.shuoye_wj_xujie_juehui = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        priority: 100,
        trigger: { source: "damageEnd" },
        filter(event, player) {
            return !!event.player && lib.shuoyeWj.isXujie(player);
        },
        async content(event, trigger, player) {
            // damageEnd：体力不大于 -1 时强制阵亡
            const target = trigger.player;
            if (!target || target.isDead() || !target.isAlive()) return;
            if (typeof target.hp == "number" && target.hp <= -1) {
                if (typeof lib.shuoyeDihuang == "object" && typeof lib.shuoyeDihuang.forceDeath == "function") {
                    await lib.shuoyeDihuang.forceDeath(target, player);
                }
            }
        },
    };
}

// 【虚界技】不会因改变武将牌而失去
// 实现方式不是拦换将，而是给虚界技加 fixed：引擎换将两条路径
//（content.changeCharacter → changeSkills → player.removeSkill；player.reinit 的 removeSkill 循环）
// 都走 removeSkill，而 removeSkill 对 fixed 技能直接 return（player.js:11473）。
// 这里只补一条日志 + 刷新 isXujie 缓存（引擎 changeSkills 自己会打“失去了技能”，容易让人误以为真丢了）。
{
    lib.skill.shuoye_wj_xujie_keep = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        priority: -100,
        trigger: { player: "changeSkillsAfter" },
        filter(event, player) {
            return lib.shuoyeWj.hasInnateXujie(player);
        },
        content(event, trigger, player) {
            try {
                lib.shuoyeWj.refreshXujie(player);
            } catch (e) {}
            game.log(player, "的", "#g虚界技", "不会因改变武将牌而失去");
        },
    };
}

// 【阎魔】直接合并 skills，且把 group 一并写入 storage.阎魔，未调用 addSkillTrigger。
// 仅撤销其写入的条目，不走 removeSkill（会触发本不该发生的 onremove）。
lib.skill.shuoye_wj_xujie_copyguard = {
    charlotte: true, silent: true, popup: false, forced: true, firstDo: true,
    trigger: { player: ["阎魔Before", "阎魔End"], global: "roundStart" },
    filter(event, player, name) {
        if (name === "阎魔Before") return true;
        const copied = player.storage?.阎魔;
        return Array.isArray(copied) && copied.some(id => lib.skill[id]?.shuoyeXujie);
    },
    content(event, trigger, player) {
        const copied = player.storage?.阎魔;
        if (event.triggername === "阎魔Before") {
            // 双将或换将前合法保留下来的虚界技也要保留。
            trigger._wjBeforeCopy = (player.skills || []).filter(id =>
                lib.skill[id]?.shuoyeXujie && !(Array.isArray(copied) && copied.includes(id)));
            return;
        }
        if (!Array.isArray(copied)) return;
        const blocked = new Set(copied.filter(id => lib.skill[id]?.shuoyeXujie));
        for (const id of blocked) {
            const group = lib.skill[id]?.group;
            if (Array.isArray(group)) for (const sub of group) blocked.add(sub);
            else if (typeof group === "string") blocked.add(group);
        }
        if (!blocked.size) return;
        const keep = new Set([...lib.shuoyeWj.xujieSkillsOf(player), ...(trigger._wjBeforeCopy || [])]);
        game.broadcastAll(function (p, denied, owned) {
            if (!p) return;
            if (Array.isArray(p.skills)) p.skills = p.skills.filter(id => !denied.includes(id) || owned.includes(id));
            if (Array.isArray(p.storage?.阎魔)) p.storage.阎魔 = p.storage.阎魔.filter(id => !denied.includes(id));
            delete p._shuoyeXujie;
            p.update?.();
        }, player, [...blocked], [...keep]);
    },
};

// 【虚界技】持有者缓存：每轮开始作废一次
// isXujie 的结果缓存在玩家身上（mod / filter 调用太频繁），正常只有技能增删才会变；
// 这里每轮再兜底作废一次，避免任何异常路径把缓存永久写成 true。
// 只删缓存不重算：下一次真正需要时再按 skills / 武将牌表现算，开销 O(1)。
{
    lib.skill.shuoye_wj_xujie_refresh = {
        charlotte: true,
        silent: true,
        popup: false,
        forced: true,
        trigger: { global: "roundStart" },
        // 全局技会按“每个角色”各问一次，用事件上的标记只跑一次
        filter(event) {
            return !event.shuoyeWjCacheCleared;
        },
        content(event, trigger, player) {
            trigger.shuoyeWjCacheCleared = true;
            try {
                (game.players || []).concat(game.dead || []).forEach((p) => {
                    if (p) delete p._shuoyeXujie;
                });
            } catch (e) {}
        },
    };
}

// 「V的世界」的流程入口（由 lib.shuoyeWj.installXujie 里的 die 补丁调用）
// 每次加载都重新赋值（热重载时 lib.shuoyeWj 已存在，写成 if (!...) 的话新版永远不生效）
if (lib.shuoyeWj) {
    lib.shuoyeWj.worldTrigger = async function (player, reason, forced = false) {
        if (!player || player.isDead()) return;
        const accepted = await player
            .chooseBool("是否发动【“V的世界”】：回满体力并召唤“V”？")
            .set("ai", function () {
                return true;
            })
            .forResult();
        if (!accepted.bool) {
            // 先打“已拒绝”标记再 die：die 补丁看见这个标记就不再走【“V的世界”】分支
            player.storage.shuoye_wj_shijie_refuse = true;
            // 绝毁会在外层继续创建受保护的 die，另开普通死亡会让同席替补也被封锁。
            if (!forced) await player.die(reason);
            return;
        }
        lib.shuoyeHeroFx?.(player, "sy:shuoye_wj_shijie");
        player.storage.shuoye_wj_shijie_used = true;
        player.storage.shuoye_wj_shijie_alive = true;
        player.storage.shuoye_wj_identity_base = player.storage.shuoye_wj_identity_base || player.identity;
        await player.recoverTo(player.maxHp);
        const v = await lib.shuoyeWj.summonCreate(player, lib.shuoyeWj.vId, {
            hp: 3,
            hand: 3,
            tag: "v",
            skills: ["shuoye_wjv_shouzhang", "shuoye_wjv_griffon", "shuoye_wjv_heibao", "shuoye_wjv_emeng", "shuoye_wjv_morenxin", "shuoye_wjv_enemy"],
            ignoreYuelun: true,
        });
        if (v) {
            // V 与主人的敌对关系、以及牌上的“敌”字，客机也要看到 → 走 dispatch + pid
            const applyVEnemy = function (spid, mpid) {
                try {
                    const s = (lib.playerOL && lib.playerOL[spid]) || (game.playerMap && game.playerMap[spid]);
                    if (!s || !mpid) return;
                    if (!s.storage) s.storage = {};
                    s.storage.shuoye_wj_v_master = mpid;
                    s.storage.shuoye_wj_enemy = true;
                    if (s.node && s.node.identity && s.node.identity.firstChild) {
                        s.node.identity.firstChild.innerHTML = "敌";
                        s.node.identity.dataset.color = "fan";
                    }
                } catch (e) {}
            };
            try {
                lib.shuoyeWj.dispatch(applyVEnemy, v.playerid, player.playerid);
            } catch (e) {}
            game.log(player, "召唤了与之为敌的", v);
        } else {
            game.log(player, "发动了", "#g【“V的世界”】", "，回满体力");
        }
    };
}

// 【虚界技】词条：描述里的超链接（get.poptip("shuoye_wj_xujie")）
function wjRegisterPoptip() {
    try {
        if (!lib.poptip || typeof lib.poptip.add != "function") return;
        lib.poptip.add({
            id: "shuoye_wj_xujie_term",
            name: "虚界技",
            info: WJ_XUJIE_INFO,
        });
    } catch (e) {}
}
lib.shuoyeWj.registerPoptip = wjRegisterPoptip;

// 【虚界技】的四个全局技：父技（牌必定能用/必定能响应等 mod）、damcap（受到大于1伤害改为1）、
// juehui（伤害锁死取消/免疫/减免）、keep（换将不失去）。
// 必须在模块加载时就挂上，原因：
//   · game.addGlobalSkill 只登记“技能自己的 trigger”，不会展开 group（game/index.js:5883-5922）；
//   · 原来这段写在 lib.arenaReady 回调里，还用「场上有没有虚界持有者」做前置。但 lib.arenaReady
//     是在 ui.create.arena() 里被抽干的（ui/create/index.js:2924-2927），ui.create.arena() 全引擎只有
//     init/index.js:528 一个调用点 —— 启动时、还在菜单里，那一刻 game.players 是空的，need 恒为 false，
//     于是四个技能一个都没挂上：「受到大于1伤害改为1」「伤害锁死」「牌必定能用/响应」全部没生效。
// 现在无条件注册：各技能的 filter / mod 内部本来就逐个判 isXujie(player)，没有持有者时什么都不做。
const WJ_XUJIE_GLOBALS = ["shuoye_wj_xujie_copyguard", "shuoye_wj_xujie", "shuoye_wj_xujie_damcap", "shuoye_wj_xujie_juehui", "shuoye_wj_xujie_keep", "shuoye_wj_xujie_gainguard", "shuoye_wj_xujie_refresh", "shuoye_wj_xujie_respond"];
function wjInstallXujieGlobals() {
    try {
        if (!lib.skill || !lib.skill.global) return;
        for (const gs of WJ_XUJIE_GLOBALS) {
            if (!lib.skill[gs]) continue;
            // 热重载时技能已在 lib.skill.global 里，旧写法会跳过注册。
            // 但 addGlobalSkill 的 hook 键是「角色名_事件名」（game/index.js:5895-5921），
            // 只要 trigger 的角色变过（例如 damcap 从 player 改成 global），新键就永远挂不上，
            // 表现为“改了没生效，必须重开游戏”。所以：先按当前定义重新注册，
            // 再把“把本技能挂在旧角色键上”的残留清掉（避免同一事件跑两次）。
            try {
                const info = lib.skill[gs];
                const roles = info && info.trigger ? Object.keys(info.trigger) : [];
                if (roles.length && lib.hook && lib.hook.globalskill) {
                    for (const key in lib.hook.globalskill) {
                        const idx = key.indexOf("_");
                        if (idx <= 0) continue;
                        const role = key.slice(0, idx);
                        if (roles.includes(role)) continue;
                        const list = lib.hook.globalskill[key];
                        if (Array.isArray(list) && list.includes(gs)) list.remove(gs);
                    }
                }
            } catch (e) {}
            game.addGlobalSkill(gs);
        }
    } catch (e) {}
}

// 模块加载即安装补丁
try {
    lib.shuoyeWj.installXujie();
} catch (e) {
    console.error("[朔夜] 虚界技补丁安装失败", e);
}
try {
    wjInstallXujieGlobals();
} catch (e) {}
try {
    wjRegisterPoptip();
} catch (e) {}
try {
    if (Array.isArray(lib.arenaReady)) {
        lib.arenaReady.push(function () {
            try {
                lib.shuoyeWj.installXujie();
            } catch (e) {}
            try {
                if (typeof lib.shuoyeWj.registerPoptip == "function") lib.shuoyeWj.registerPoptip();
            } catch (e) {}
            // 兜底再挂一次（模块加载时已经挂过；lib.skill.global 是数组，addGlobalSkill 有 includes 守卫）
            try {
                wjInstallXujieGlobals();
            } catch (e) {}
            // “不会被操控”：给游戏中已有的虚界持有者补装守卫，并拦 game.notMe
            try {
                lib.shuoyeWj.installNotMeGuard();
                (game.players || []).forEach(function (p) {
                    lib.shuoyeWj.installControlGuard(p);
                });
            } catch (e) {}
        });
    }
    if (Array.isArray(lib.onfree)) {
        lib.onfree.push(function () {
            try {
                window._shuoyeWjBgmLock = false;
            } catch (e) {}
            // 回菜单时把维吉尔回合换上的背景还原，不把扩展图带进菜单
            try {
                if (typeof lib.shuoyeWj.bgStop == "function") lib.shuoyeWj.bgStop();
            } catch (e) {}
        });
    }
} catch (e) {}

export default lib.shuoyeWj;
