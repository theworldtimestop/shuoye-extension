import { lib, game, ui, get, _status } from "noname";
import { armed, badge, keepSkillNames, play } from "./doomFx.js";

const hero = "shuoye_doom";
const isDoom = p => p && (p.name1 === hero || p.name2 === hero || p.name === hero);
const departure = new Set(["die","dying","changeCharacter","callSubPlayer","exitSubPlayer","removePlayer",
    "removeCharacter","changeVice","hideCharacter","reinitCharacter"]);
const characterMethods = ["init","uninit","reinit","reinit2","reinitCharacter",
    "$init","$uninit","$reinit","$reinit12","$reinit21","$removeCharacter","$hideCharacter"];
// 部分扩展启动时把原始方法另存为别名。按函数引用查找，避免依赖具体的技能或包名。
function methodNames(obj, keys) {
    const names = new Set(keys);
    const methods = new Set(keys.flatMap(k => [obj[k], Object.getPrototypeOf(obj)?.[k]]).filter(f => typeof f === "function"));
    for (const source of [obj, Object.getPrototypeOf(obj)]) {
        if (!source) continue;
        for (const k of Object.getOwnPropertyNames(source)) {
            if (methods.has(descriptor(source, k)?.value)) names.add(k);
        }
    }
    return names;
}
const phases = ["phaseZhunbei", "phaseJudge", "phaseDraw", "phaseUse", "phaseDiscard", "phaseJieshu"];
// 仅列出会改写胜负、身份、技能、行动顺序或体力的作者规则。保留不改对局的时慕连击等。
const authorRule = /^_(?:zz(?:sz[123]|pt[12]|zy1|hz[12]|sw[12]|xb[12]|gc1|yg1|jg1|xs[12]|sm[13]|fux1)|ptwin)$/;
const zones = "hejsx";
const blockedLimit = 99;
// 不接受牌、伤害事件或广播中自行填入的技能名作为授权。
const retaliation = Symbol("无尽黑雾"), verdict = Symbol("天狱反转");
// 有些独立结算没有伤害类型，直接改体力、记受伤或再创建伤害。提前识别这些副作用，
// 避免空放动画、安装后续监听。这里只用于提前拦截，真正的扣血权限不依赖源码可读性。
const damageEffects = new WeakMap();
function damageEffect(content) {
    if (typeof content === "string") content = lib.element.content[content] ?? lib.element.contents?.[content];
    if (content && content === lib.element.content.damage) return true;
    if (Array.isArray(content)) return content.some(damageEffect);
    if (typeof content !== "function") return false;
    if (!damageEffects.has(content)) {
        const body = Function.prototype.toString.call(content);
        const hit = /\bplayer\s*\.\s*(?:\$?damage(?:pop)?|loseHp)\s*\(/;
        const reduce = /\.\s*\w*hp\s*(?:--|-=)|\.\s*changeHp\s*\(\s*-/i;
        damageEffects.set(content, hit.test(body) || reduce.test(body));
    }
    return damageEffects.get(content);
}
const all = () => game.players.concat(game.dead);
const byId = id => lib.playerOL?.[id] || game.playerMap?.[id] || all().find(p => p.playerid === id);
function initialRow(p, team) {
    if (!p.playerid) p.getId();
    return {id:p.playerid, team, hp:team ? (p.hp > 0 ? Math.min(10,p.hp) : 10) : 828,
        max:team ? 10 : 828, armor:0, fog:false, sha:false, cards:0, skills:0, ban:false, dead:false, ash:false};
}
const readClass = p => Object.getOwnPropertyDescriptor(Element.prototype, "classList").get.call(p);
const descriptor = (o, k) => Object.getOwnPropertyDescriptor(o, k);
const restoreProperty = Object.defineProperty;
// 即使其他扩展在开局前缓存了原生 defineProperty，也不能把受保护的数值换成永久常量。
// 访问器跟随座位，绑定只持续一局。离场后只保留普通数值，不能引用上一局的行或规则。
const vitalSlots = new WeakMap();
const vitalFields = {hp:"hp", maxHp:"max", hujia:"armor"};
function installVitalSlots(p) {
    const slot = {row:null, values:Object.create(null)};
    const ownUninit = descriptor(p,"uninit")?.value;
    for (const [key,field] of Object.entries(vitalFields)) {
        const prev = descriptor(p,key);
        if (prev && !prev.configurable) continue;
        restoreProperty(p,key,{
            configurable:false, enumerable:prev?.enumerable ?? true,
            get() { return slot.row ? slot.row[field] : slot.values[key]; },
            set(value) {
                if (!slot.row) slot.values[key] = value;
                else if (key === "hp") slot.writeHp?.(value);
            },
        });
    }
    // 本机 Player.uninit 在严格模式下 delete 三个数值。只在这个座位执行 uninit 时
    // 让删除操作清空备用值，其余读写和方法仍由真实 Player 执行（包括 DOM 和广播）。
    restoreProperty(p,"uninit",{configurable:true,writable:true,value:function (...args) {
        const original = ownUninit || Object.getPrototypeOf(p).uninit;
        if (this !== p) return original.apply(this,args);
        if (slot.row) return p;
        const view = new Proxy(Object.create(null),{
            get(_,k) {
                const v = p[k];
                return typeof v === "function" ? v.bind(p) : v;
            },
            set(_,k,v) { return Reflect.set(p,k,v); },
            deleteProperty(_,k) {
                if (Object.hasOwn(vitalFields,k)) return delete slot.values[k];
                return Reflect.deleteProperty(p,k);
            },
        });
        const result = original.apply(view,args);
        return result === view ? p : result;
    }});
    vitalSlots.set(p,slot);
    return slot;
}
const packet = r => ({id:r.id, team:r.team, hp:r.hp, max:r.max, armor:r.armor,
    fog:r.fog, sha:r.sha, cards:r.cards, skills:r.skills, ban:r.ban, dead:r.dead, ash:r.ash});

// game.over 本身也由引擎 send 给客机。这里、重连和所有广播入口仅访问各端已有的全局量。
function finishGame() {
    if (lib.shuoyeDoom) return lib.shuoyeDoom.finish(...arguments);
    return game.constructor.prototype.over.apply(game, arguments);
}
async function resolveDoomSkill(event,trigger,player) {
    await lib.shuoyeDoom?.resolveSkill(event,trigger,player);
}
async function resolveDoomTask(event) {
    await lib.shuoyeDoom?.resolveTask(event);
}
function restoreDoom(data) {
    queueMicrotask(() => lib.shuoyeDoom?.receive(data, true));
}
function startDoom(data) {
    lib.shuoyeDoom?.receive(data, false);
}
function patchDoom(data) {
    lib.shuoyeDoom?.apply(data);
}
function renderDoom(p, kind) {
    try { lib.shuoyeDoom?.play(p, kind); }
    catch (err) { console.warn("朔夜·杜姆特效", err); }
}
function annihilate(p) {
    lib.shuoyeDoom?.remove(p);
}
function prepareClient() {
    lib.shuoyeDoom?.prepare();
}
// 选将期间技能 init 先于 player.inits，莎布的广播会提前访问格林魔力条。
function prepareShabu(player) {
    if (player?.node && !player.node.gl_mp) player.gl_initMp?.();
}

// 虚界技（超）只为实际出战的杜姆建立一份规则状态。选将时先保护座位和胜负，
// 入场后再接管行动、体力和结算。五个技能及各模式的入口共用这份状态。
class SuperXujieRules {
    constructor(effects) {
        this.effects = effects;
        this.native = new Set(effects.keys());
    }
    ready = false;
    live = false;
    undo = [];
    seals = [];
    #rows = new Map();
    #client = false;
    #skillAllowed = null;
    clocks = new Map();
    #declaredDamage = new WeakMap();
    #activeDamage = new WeakMap();
    #skills = new WeakMap();
    #tasks = new WeakMap();
    #timings = new WeakMap();
    #phases = new WeakMap();
    #resolvingOwned = new WeakSet();
    #plays = new WeakMap();
    #inUse = new Map();
    actions = new WeakSet();
    countedSkills = new WeakSet();
    resolutions = new WeakMap();
    triggered = new WeakMap();
    resolving = new WeakMap();
    forcedLoss = new WeakSet();
    turns = new Set();
    play = play;
    row(p) { return this.#rows.get(p); }
    isOwner(p) { return this.live && !!p && this.owner === p; }
    enemy(p) { return this.live && this.row(p)?.team > 0 && !this.row(p).dead; }
    off(p) { return this.enemy(p) && this.current() !== p; }
    current() { return game.online ? _status.currentPhase : this.turn?.player; }
    // 公开接口不给出真实行、撤销函数、技能实现或结算权限。外部修改快照不影响本局。
    interface() {
        const d = this;
        const api = {
            get live() { return d.live; },
            get ready() { return d.ready; },
            get owner() { return d.owner; },
            get native() { return new Set(d.native); },
            get turn() { const t = d.turn; return t && {player:t.player,asked:t.asked,used:t.used,end:t.end}; },
            get rows() { return new Map(Array.from(d.#rows, ([p,r]) => [p,packet(r)])); },
            row(p) { const r = d.row(p); return r && packet(r); },
            arm() { d.arm(); },
            observe(p) { d.observe(p); },
            isOwner(p) { return d.isOwner(p); },
            enemy(p) { return d.enemy(p); },
            off(p) { return d.off(p); },
            current() { return d.current(); },
            canPrison(e) { return d.canPrison(e); },
            winner() { return d.winner(); },
            drawCount() { return d.drawCount(); },
            notice() { d.notice(); },
            repair() { d.repair(); },
            play,
            finish(...args) { return d.finish(...args); },
            clear() { if (!d.live || d.won || _status.over) d.clear(); },
            prepare() { if (game.online) d.prepare(); },
            receive(data,rejoin) { if (game.online && (!d.live || d.#client)) d.receive(data,rejoin); },
            apply(data) { if (game.online && d.#client) d.apply(data); },
            remove(p) { if (game.online && d.#client) d.remove(p); },
            resolveSkill(e,trigger,p) { return d.#resolveSkill(e,trigger,p); },
            resolveTask(e) { return d.#resolveTask(e); },
        };
        // 老脚本直接调用结算入口时安全返回，不能借此伪造杜姆的伤害、代价或处决。
        for (const key of ["hit","exchange","pay","sentence","execute"]) api[key] = () => false;
        return Object.freeze(api);
    }
    finish(...args) {
        // 塔防允许只造机关、全程不招募。没有实际出战者时不能拦截模式的正常终局。
        if (this.ready && !this.live && !game.online && _status.gameStarted && get.mode() === "tafang" &&
            !game.players.includes(game.me) && !this.seat()) this.clear();
        if (game.online || !this.ready) {
            const result = (this.baseOver || game.constructor.prototype.over).apply(game,args);
            if (_status.over && this.ready) this.clear();
            return result;
        }
        if (!this.live || (this.winner() === null && !this.hold)) this.notice();
        if (this.live) return this.settle();
    }
    async #resolveSkill(e,trigger,p) {
        const grant = this.#skills.get(e);
        if (!grant || _status.event !== e || trigger !== grant.trigger || p !== this.owner) return;
        this.#skills.delete(e);
        const valid = () => !game.online && !this.#client && !this.won && !_status.over && this.isOwner(p) &&
            !this.row(p)?.dead && _status.event === e && this.turn === grant.turn && e.name === grant.skill &&
            e._trigger === trigger && e.triggername === grant.timing && grant.actor === trigger.player && this.naturalTrigger(e);
        if (!valid()) return;
        // 选择框可能跨越多个子事件。只给原技能一次提交机会，并在实际扣血/扣上限前再次核验。
        let spent = false;
        const commit = async value => {
            if (spent || !valid()) return false;
            spent = true;
            const actor = grant.actor;
            switch (grant.skill) {
                case "shuoye_doom_fog":
                    if (!this.enemy(actor) || !this.row(actor).fog || !actor.isIn()) return false;
                    return this.#exchange(actor,value);
                case "shuoye_doom_thief":
                    if (!this.row(actor) || this.row(actor).dead || !actor.isIn()) return false;
                    await this.#pay(actor === p ? [p] : [actor,p]);
                    return true;
                case "shuoye_doom_prison":
                    if (this.turn.used || !this.row(value) || !value.isIn()) return false;
                    this.turn.used = true;
                    await this.#sentence(value);
                    return true;
                default: return false;
            }
        };
        this.#resolvingOwned.add(e);
        try { await this.effects.get(grant.skill).content(e,trigger,p,this,commit); }
        finally { this.#resolvingOwned.delete(e); }
    }
    async #resolveTask(e) {
        const task = this.#tasks.get(e);
        if (!task || game.online || _status.event !== e) return;
        this.#tasks.delete(e);
        await task();
    }
    replace(o, key, value, undo = this.undo) {
        if (!o) return;
        const prev = descriptor(o, key);
        if (prev ? !prev.configurable : !Object.isExtensible(o)) return;
        Object.defineProperty(o, key, { configurable:true, enumerable:prev?.enumerable ?? false, writable:true, value });
        undo.push(() => {
            if (o[key] !== value) return;
            if (prev) Object.defineProperty(o, key, prev);
            else delete o[key];
        });
    }
    guard(o, key, read, write = () => {}, fixed = false) {
        const prev = descriptor(o, key);
        if (prev && !prev.configurable) return;
        const seal = {configurable:true, enumerable:prev?.enumerable ?? true, get:read, set:write};
        Object.defineProperty(o, key, seal);
        if (fixed || o === this.owner || o === game || o === _status) this.seals.push({o,key,seal});
        this.undo.push(() => {
            if (descriptor(o, key)?.get !== read) return;
            const value = fixed ? undefined : read();
            if (prev) Object.defineProperty(o, key, !fixed && "value" in prev && typeof value !== "function" ? {...prev, value} : prev);
            else delete o[key];
        });
    }
    // 普通赋值由 setter 拦截。另一些规则会整项重定义属性，跳过 setter。
    // 在外部技能结束和关键时机前复核，保留 configurable 让结束对局后能完整撤回。
    repair() {
        const p = this.owner, r = this.row(p);
        if (!this.live || !r || r.dead || this.won) return;
        let changed = false, refreshHp = false;
        for (const {o,key,seal} of this.seals) {
            const now = descriptor(o,key);
            if (now?.get === seal.get && now.set === seal.set) continue;
            if (now && !now.configurable) continue;
            restoreProperty(o,key,seal);
            if (o === p && key === "hp") refreshHp = true;
            changed = true;
        }
        for (const id of this.native) {
            if (p.disabledSkills?.[id]) delete p.disabledSkills[id];
            if (p.forbiddenSkills?.[id]) delete p.forbiddenSkills[id];
        }
        const cl = readClass(p);
        if (cl.contains("dead") || cl.contains("out") || cl.contains("removed")) {
            cl.remove("dead","out","removed");
            changed = true;
        }
        if (game.dead.includes(p)) {
            game.dead.remove(p);
            changed = true;
        }
        if (!game.players.includes(p)) {
            const i = game.players.findIndex(q => !this.row(q) && q?.dataset?.position === p.dataset.position);
            if (i >= 0) Array.prototype.splice.call(game.players,i,1,p);
            else game.players.push(p);
            game.arrangePlayers();
            changed = true;
        }
        if (!p.parentNode && this.home?.isConnected) {
            this.home.appendChild(p);
            changed = true;
        }
        if (refreshHp) p.update();
        if (changed) this.notice();
    }
    // 预约只负责替换本地首发。检查真实座位，不能用 hasSkill 判定，图鉴、试算和盗技都不是出战。
    seat() {
        if (armed() && (this.reserved || !_status.gameStarted) && game.players.includes(game.me)) return game.me;
        if (this.pending && game.players.includes(this.pending)) return this.pending;
        return game.players.find(isDoom);
    }
    observe(p) {
        if (this.live || this.entering || game.online || _status.video || _status.over ||
            !isDoom(p) || !game.players.includes(p)) return;
        if (this.pending === p && this.ready) return;
        this.pending ??= p;
        this.prepare();
        // init 此时还在遍历技能。等武将初始化结束再安装整局规则，避免重入 init。
        if (_status.gameStarted) queueMicrotask(() => {
            if (this.ready && !this.live) this.start();
        });
    }
    arm() {
        if (this.live || game.online || _status.video || _status.gameStarted) return;
        this.reserved = armed();
        if ((!this.reserved && !game.players.some(isDoom)) || !lib.character[hero]) {
            if (this.ready) this.clear();
            return;
        }
        if (!this.ready) this.prepare();
    }
    // 有的效果原地清空武将技能数组或改写触发器。只在本局保护五技的定义，结束时原样还原。
    protectDefinitions() {
        const lock = (obj, key, read) => this.guard(obj, key, read, undefined, true);
        const entry = lib.character[hero];
        if (entry) {
            lock(lib.character, hero, () => entry);
            lock(entry, Array.isArray(entry) ? "3" : "skills", () => [...this.native]);
        }
        for (const id of this.native) {
            const info = lib.skill[id];
            if (!info) continue;
            lock(lib.skill, id, () => info);
            lock(info, "shuoyeXujie", () => true);
            lock(info, "shuoyeXujieSuper", () => true);
            for (const key of ["init","filter","content","trigger","mod"]) {
                const value = info[key];
                if (typeof value === "function") lock(info, key, () => value);
                else if (value) {
                    const entries = Object.entries(value);
                    lock(info, key, () => Object.fromEntries(entries.map(([k,v]) => [k,Array.isArray(v) ? v.slice() : v])));
                }
            }
        }
    }
    prepare() {
        if (this.ready) return;
        this.ready = true;
        this.won = false;
        const d = this;
        this.protectDefinitions();
        // 直接用 Player.prototype.uninit/init.apply 换将会绕过座位自身的方法，
        // 先删除体力、姓名和存储，再注册别人的技能。主客机都必须在执行前拦下。
        const protoPlayer = lib.element.player;
        for (const key of methodNames(protoPlayer, characterMethods)) {
            const base = protoPlayer[key];
            if (typeof base !== "function") continue;
            this.replace(protoPlayer, key, function (...args) {
                // 选将时 init 尚未返回，需要放行它末尾的 $init。其余座位照常换将。
                const pending = !d.live && this === d.pending && isDoom(this) && key !== "$init";
                if (!d.entering && (d.isOwner(this) || pending)) {
                    d.notice();
                    return this;
                }
                return base.apply(this, args);
            });
        }
        // _status.over 会直接挂起整个事件队列。仅本局唯一存活阵营确定后交给引擎原始 setter。
        const over = descriptor(Object.getPrototypeOf(_status),"over");
        if (over?.get && over?.set) this.guard(_status,"over",() => over.get.call(_status), value => {
            if (game.online || (d.live && d.won) || !value) over.set.call(_status,value);
            else d.notice();
        });
        // 神座会在主公先选完、其他人还在 chooseButtonBefore 时处决全场。
        // 保护必须先于第一个选将框，不能等到 gameStart 才开始。
        const triggerAllowed = lib.filter.filterTrigger;
        this.replace(lib.filter,"filterTrigger",function (evt,p,name,skill) {
            if (!authorRule.test(skill)) return triggerAllowed.apply(this,arguments);
            const cause = { _zzsz2:"神座", _zzpt1:"叛徒" }[skill];
            const actor = d.live ? d.owner : d.seat();
            if (cause && actor === p && game.players.some(x => x.name1 === "zuozhe" + cause) &&
                !game.players.some(x => x.name1 === "zuozhe极光")) d.notice();
            return false;
        });
        const proto = lib.element.GameEvent.prototype;
        // 选将时就能装上不可配置的 classList / die 和后台自愈，必须在 init 前处理。
        const before = proto.start;
        this.replace(proto, "start", function () {
            if (!game.online && !d.live && !d.entering) {
                // 自定义模式可能跳过 gameStart，最迟在发牌或首回合前接管。
                if (["gameDraw","phaseLoop","phase"].includes(this.name)) d.start();
                // 选将时，锁定战斗所需的所有座位。有人会在首个选择框前直接让其余角色死亡。
                const earlyDeath = (this.name === "die" || this.name === "dying") && !_status.gameStarted &&
                    game.players.includes(this.player);
                if (!d.live && this.player && departure.has(this.name) && (earlyDeath || this.player === d.seat())) {
                    d.notice();
                    d.block(this);
                    this.resolve();
                }
            }
            if (!game.online && !d.live && this.name === "chooseCharacter" && _status.mode === "菩萨辩" &&
                !lib.config.clsk_duku2?.length && game.me && lib.character[hero]) {
                this.setContent(async function () {
                    lib.shuoyeDoom.notice();
                    game.me.init("shuoye_doom");
                    game.me.identity = "friend";
                    game.me.identityShown = true;
                    game.showIdentity?.(true);
                });
            }
            if (!d.live && !game.online && _status.connectMode && !d.preSent && /^chooseCharacter/.test(this.name)) {
                d.preSent = true;
                game.broadcast(prepareClient);
            }
            return before.apply(this, arguments);
        });
        // 提前拦截其绑定的不可配置 die/classList，保留武将和其它普通技能。
        const kuilong = lib.element.player.kuilong;
        if (typeof kuilong === "function") {
            this.replace(lib.element.player, "kuilong", function () {
                if (this.name !== "奎隆一") return kuilong.apply(this,arguments);
            });
        }
        const pressure = lib.skill["母神压迫"];
        if (typeof pressure?.init === "function") {
            const init = pressure.init;
            this.replace(pressure, "init", function (player) {
                if (player.name === "莎布·尼古拉斯") game.broadcastAll(prepareShabu, player);
                return init.apply(this, arguments);
            });
        }
        // 作者包的 fux 在 init 中接管 game.over 并每 100ms 重新入场；极光会清空其它技能表。
        for (const id of ["zuozhefux1", "zuozhe极光"]) {
            if (lib.skill[id]?.init) this.replace(lib.skill[id], "init", function () {});
        }
        this.baseOver = descriptor(game, "over")?.get ? game.constructor.prototype.over : game.over;
        for (const k of methodNames(game, ["over","_originalOver"])) {
            if (typeof game[k] === "function") this.guard(game, k, () => finishGame);
        }
        // 先在选将期拦下调离和换人，包括开局前保存的原方法。普通选择和初始化继续由模式完成。
        for (const key of methodNames(game, ["replacePlayer","removePlayer","removePlayerOL","restorePlayer","swapSeat","changeSeat","swapPlayer","swapControl"])) {
            const base = game[key];
            if (typeof base !== "function") continue;
            const swap = ["swapControl","swapPlayer"].some(k => game[k] === base);
            this.replace(game,key,function (p,q) {
                const owner = d.live ? d.owner : d.seat();
                if (owner && (p === owner || q === owner || (d.live && (swap || d.row(p) || d.row(q))))) {
                    if (p === owner || q === owner || swap) d.notice();
                    return p;
                }
                return base.apply(this,arguments);
            });
        }
        if (game.qlWhmxKill) {
            const kill = game.qlWhmxKill;
            this.replace(game, "qlWhmxKill", async function (t) {
                if (d.isOwner(t) || (!d.live && t === d.seat() && !game.online)) { d.notice(); return false; }
                return kill.apply(this, arguments);
            });
        }
    }
    start() {
        if (game.online || this.live || _status.video || _status.over || game.players.length < 2) return;
        const p = this.seat();
        if (!p || !lib.character[hero] || ![...this.native].some(id => lib.skill[id]?.shuoyeXujieSuper)) {
            if (this.ready && !armed()) this.clear();
            return;
        }
        this.prepare();
        const other = game.players.filter(x => x !== p).randomSort();
        // 洗牌只在主机上做，按座次映射，不以客机的显示顺序重算。
        const data = game.players.map(q => initialRow(q, q === p ? 0 : other.indexOf(q) % 3 + 1));
        game.broadcast(startDoom,data);
        this.receive(data,false);
        if (!this.live) return;
        if (armed() && (this.reserved || !_status.gameStarted) && p === game.me) game.saveExtensionConfig("朔夜", "doom_next", false);
        this.pending = null;
        this.reserved = false;
        this.snapshot();
        game.log(p, "发动了", "#g【两世之间】", "，本局由最后存活的阵营获胜");
    }
    receive(data, rejoin) {
        if (!Array.isArray(data) || data.length < 2) return;
        const owner = byId(data.find(r => !r.team)?.id);
        if (!owner || !lib.character[hero]) return;
        if (this.live && this.owner !== owner) this.clear();
        if (this.live) return this.apply(data);
        this.prepare();
        // 国战在明置、判定锁定技时会无条件访问两个武将条目。用本体的零体力无技能士兵占空位。
        const vice = get.mode() === "guozhan" && lib.character.gz_shibing1ye ? "gz_shibing1ye" : undefined;
        if (owner.name1 !== hero || owner.name !== hero || (owner.name2 || undefined) !== vice) {
            this.releaseGuard(owner);
            // 谋攻在选将结束就给每个座位建立知己知彼和暴露记录。uninit 会清空它们，
            // 导致对自己用牌时原生 stratagem_expose 读不到数组，整局停在触发队列。
            const stratagem = _status.mode === "stratagem" && get.mode() === "identity";
            const prior = owner.storage;
            this.entering = true;
            try {
                owner.uninit();
                owner.skills = [];
                owner.init(hero, vice);
            }
            finally { this.entering = false; }
            if (stratagem) {
                owner.storage.zhibi = prior.zhibi || [];
                owner.storage.stratagem_expose = prior.stratagem_expose || [];
                owner.storage.stratagem_fury = prior.stratagem_fury || 0;
                owner.markSkill("stratagem_fury");
            }
            owner.classList.remove("unseen", "unseen2");
            owner.node.hp.show();
        }
        // 结算端身份在建局时确定，不能临时切换 game.online 取得客机同步写权限。
        this.#client = !!game.online;
        this.live = true;
        this.owner = owner;
        this.home = owner.parentNode;
        const active = _status.event?.getParent?.("phase", true);
        this.turn = { player:active?.player || null, event:active, asked:false, used:false };
        if (active?.player) this.turns.add(active.player);
        this.round = game.roundNumber;
        this.hold = 0;
        this.won = false;
        // 新牌堆沿用本局牌表和禁卡设置，保留模式替换牌及其标记。
        const banned = (_status.connectMode ? lib.configOL : lib.config).bannedcards || [];
        this.deck = lib.card.list.filter(a => Array.isArray(a) && lib.card[a[2]] &&
            (a._replaced || (!banned.includes(a[2]) && !game.bannedcards?.includes(a[2])))).map(a => a.slice());
        if (!this.deck.length) this.deck = Array.from(ui.cardPile.childNodes, c => [c.suit,c.number,c.name,c.nature]);
        for (const r of data) {
            const p = byId(r.id);
            if (!p) continue;
            const row = {...r};
            this.#rows.set(p, row);
            this.protect(p, row);
            this.paint(p, row);
            if (rejoin && row.ash) this.remove(p);
        }
        this.install();
        this.undo.push(keepSkillNames());
        if (!game.online) this.watch();
    }
    paint(p,r) {
        badge(p,r);
        p.update();
    }
    apply(data) {
        for (const row of data) {
            const p = byId(row.id), local = this.row(p);
            if (!local) continue;
            const changed = row.hp !== local.hp || row.max !== local.max || row.armor !== local.armor;
            Object.assign(local, row);
            badge(p, local);
            if (changed) p.update();
        }
    }
    snapshot() {
        if (!game.online && _status.connectMode && _status.postReconnect) {
            _status.postReconnect.shuoyeDoom = [restoreDoom, Array.from(this.#rows.values(), packet)];
        }
    }
    sync(...players) {
        if (!this.live || game.online) return;
        const rows = [];
        for (const p of players) {
            const row = this.row(p);
            if (!row) continue;
            badge(p,row);
            rows.push(packet(row));
        }
        if (_status.connectMode && rows.length) game.broadcast(patchDoom, rows);
        this.snapshot();
    }
    fx(p,k) {
        game.broadcastAll(renderDoom, p, k);
    }
    clear() {
        this.live = this.ready = this.preSent = this.reserved = false;
        this.pending = null;
        clearInterval(this.watcher);
        for (const entry of this.clocks.values()) clearTimeout(entry.timer);
        this.clocks.clear();
        for (const restore of this.undo.reverse()) restore();
        this.undo.length = this.seals.length = 0;
        this.home = null;
        for (const p of this.#rows.keys()) p.querySelector(".sy-doom-camp")?.remove();
        this.#rows.clear();
        this.#client = false;
        this.#declaredDamage = new WeakMap();
        this.#activeDamage = new WeakMap();
        this.#skills = new WeakMap();
        this.#tasks = new WeakMap();
        this.#timings = new WeakMap();
        this.#phases = new WeakMap();
        this.#resolvingOwned = new WeakSet();
        this.#inUse.clear();
        this.turns.clear();
        this.owner = this.turn = this.deck = null;
        this.lastNotice = 0;
        if (_status.postReconnect) delete _status.postReconnect.shuoyeDoom;
    }
    winner() {
        const teams = new Set();
        for (const r of this.#rows.values()) if (!r.dead) teams.add(r.team);
        return teams.size > 1 ? null : (teams.values().next().value ?? -1);
    }
    settle() {
        if (!this.live || game.online || this.hold || _status.over || this.won) return;
        // 有的即死走包内独立流程，直接迁移到 game.dead，不触发原生 dieAfter。
        for (const [p,r] of this.#rows) {
            if (r.team && !r.dead && !r.dying && game.dead.includes(p) && !game.players.includes(p) && readClass(p).contains("dead")) {
                r.dead = true;
                r.hp = 0;
                this.stopClock(p);
                this.sync(p);
            }
        }
        const team = this.winner();
        if (team == null) return;
        this.won = true;
        // 淘汰赛必须先写入淘汰名单、击杀和冠军，再由模式展示战果并决定是否接下一场。
        if (get.mode() === "shuoye_taotai") {
            this.endTurn(this.turn?.player);
            return;
        }
        // checkOnlineResult 在 game.over 内逐座调用。阵亡队友同样共享本队结果。
        // 五花米线在首次打开胜率页前没有统计表，onover 却会直接索引本模式。
        // 只补缺失的空表，不调用会重置已有战绩的 winInit。
        if (typeof game.winInit === "function") lib.config.extension_五花米线_winner ??= {};
        try {
            this.baseOver.call(game, team === -1 ? "平局" : this.row(game.me)?.team === team);
        } finally {
            if (_status.over && this.ready) this.clear();
        }
    }
    drawCount() {
        let sum = 0;
        for (const [p,r] of this.#rows) if (p !== this.owner && !r.dead) sum += Math.max(0, r.hp);
        return Math.floor(sum);
    }
    canPrison(e) {
        if (!this.turn?.player || this.turn.used || this.won) return false;
        if (e.name === "phase") return e === this.turn.event && this.turn.player === this.owner && e.player === this.owner;
        if (this.turn.asked || e.player !== this.owner) return false;
        let diff = 0;
        for (const r of this.#rows.values()) diff += r.team ? -r.cards : r.cards;
        return diff > 0;
    }

    notice() {
        if (!this.ready || game.online || this.won || _status.over) return;
        const now = Date.now();
        if (now - (this.lastNotice || 0) < 1600) return;
        this.lastNotice = now;
        game.broadcastAll(function () {
            if (document.querySelector(".sy-doom-reject")) return;
            const node = document.createElement("div");
            node.className = "sy-doom-reject";
            node.textContent = "杜姆不在乎";
            node.style.cssText = "position:fixed;top:31%;left:50%;transform:translateX(-50%);pointer-events:none;z-index:2147483645;padding:.44em 2.2em;border-block:1px solid #81ffbd99;color:#d9ffdc;background:linear-gradient(90deg,transparent,#051910ee 18%,#041c12ee 82%,transparent);text-shadow:0 0 9px #2fff86,0 1px 3px black;font:700 clamp(20px,3vw,36px) serif;letter-spacing:.16em;white-space:nowrap";
            document.body.appendChild(node);
            node.animate?.([{opacity:0,translate:"0 8px"},{opacity:1,offset:.15},{opacity:1,offset:.76},{opacity:0,translate:"0 -6px"}], 1580);
            setTimeout(() => node.remove(), 1590);
        });
    }
    // 秋礼的守护集合和真实技能数组同时参与每 120ms 的回场检查。仅释放已处决的座位。
    releaseGuard(p) {
        if (!p._qlWhmxUndying && !p._qlWhmxSkillsGuard) return;
        game._qlWhmxBox?.guards?.delete(p);
        p._qlWhmxUndying = false;
        const real = p._qlWhmxRealSkills;
        if (Array.isArray(real) && descriptor(p,"skills")?.configurable) {
            delete p.skills;
            p.skills = real.filter(k => k !== "ql_whmx");
        }
        p._qlWhmxSkillsGuard = false;
        p._qlWhmxSkills = [];
    }
    remove(p) {
        const r = this.row(p);
        if (!r) return;
        r.dead = r.ash = true;
        r.hp = 0;
        this.releaseGuard(p);
        // 五花米线同时扫描 game.dead、playerOL 的 name1/name2，保留原名和头像供战绩展示。
        for (const key of ["name1","name2"]) {
            if (p[key] !== "qiuli") continue;
            const alias = "shuoye_doom_qiuli_dust";
            if (!lib.character[alias]) {
                lib.character[alias] = { sex:p.sex, group:p.group, hp:1, maxHp:1, skills:[], isUnseen:true, trashBin:["unseen"], img:lib.character.qiuli?.img };
                lib.translate[alias] = get.translation("qiuli");
            }
            p[key] = alias;
        }
        const cl = readClass(p);
        cl.add("dead", "out");
        cl.remove("turnedover", "glow_phase");
        if (_status.roundStart === p) _status.roundStart = p.next || game.players.find(q => q !== p);
        const at = game.players.indexOf(p);
        if (at !== -1) {
            if (p.previous && p.next) {
                p.previous.next = p.next;
                p.next.previous = p.previous;
            }
            Array.prototype.splice.call(game.players, at, 1);
        }
        if (!game.dead.includes(p)) Array.prototype.push.call(game.dead,p);
        if (game.chess) {
            if (lib.posmap?.[p.dataset.position] === p) delete lib.posmap[p.dataset.position];
            _status.friends?.remove?.(p);
            _status.enemies?.remove?.(p);
        }
        _status.dying?.remove(p);
        p.node.hp.hide();
        p.node.count.hide();
        p.node.equips.hide();
        p.removeLink?.();
        if (descriptor(p, "classList")?.configurable === false) {
            // 已被旧版奎隆绑定的 classList getter 每次读取都会清空 dead，不能再给它装观察器。
            p.style.visibility = "hidden";
            p.dataset.shuoyeMbDust = "1";
        } else lib.shuoyeMB.fadeTitanDead(p);
    }
    async execute(p, reason, source = this.owner, permission) {
        const r = this.row(p);
        if (!r || r.dead || r.dying || game.online) return;
        if (p === this.owner && r.hp > 0 && permission !== verdict) { this.notice(); return; }
        if (p.name === "奎隆一") this.notice();
        r.dying = true;
        this.hold++;
        try {
            this.stopClock(p);
            game.log(p, "因", "#g" + reason, "受到", "#g超绝毁即死");
            this.fx(p, "ash");
            if (!document.hidden) await new Promise(resolve => setTimeout(resolve, 970));
            game.broadcast(annihilate,p);
            this.remove(p);
            if (get.mode() === "shuoye_taotai") game.shuoyeTaotaiDeath?.(p,source);
            this.sync(p);
            game.addVideo("diex", p);
            game.addVideo("shuoyeMbDust", p);
            if (source && source !== p && source.getStat()) source.getStat().kill = (source.getStat().kill || 0) + 1;
            const cards = p.getCards(zones);
            if (cards.length) {
                const loss = p.lose(cards, ui.discardPile);
                this.forcedLoss.add(loss);
                loss.forceDie = loss.includeOut = true;
                loss._triggered = null;
                loss.type = "discard";
                loss.delay = false;
                await loss;
            }
        } finally {
            this.hold--;
            this.settle();
        }
    }
    async hit(p, amount, source = this.owner, permission) {
        if (p === this.owner && permission !== retaliation) return;
        if (!this.row(p) || this.row(p).dead || amount <= 0 || game.online) return;
        const before = this.row(p).hp;
        const evt = p.damage(source, amount, "nocard", "nohujia");
        if (!(evt instanceof lib.element.GameEvent)) return this.execute(p, "伤害未生效");
        // 反伤的权限只给本次实际创建的事件，连同目标、来源和伤害量一起封存。
        this.#declaredDamage.set(evt,{player:p,source,num:amount,own:true});
        await evt;
        const row = this.row(p);
        if (row && !row.dead && row.hp > before - amount) await this.execute(p,"伤害未正常扣减",source);
    }
    // 黑雾是唯一以其他角色为来源的授权伤害。将两次伤害和死亡放在同一个判胜区间。
    async #exchange(p, n) {
        if (!this.enemy(p) || !this.row(p).fog || !Number.isInteger(n) || n < 1 || n > this.row(p).hp || game.online) return;
        this.hold++;
        try {
            await this.hit(p,n);
            if (!this.row(this.owner).dead) await this.hit(this.owner,n,p,retaliation);
        } finally { this.hold--; this.settle(); }
    }
    async #pay(list) {
        // 同时扣上限。若两人都降到零，不能在处理完第一人后提前清场。
        this.hold++;
        try {
            for (const p of list) {
                const r = this.row(p);
                r.max = Math.max(0,r.max-1);
                r.hp = Math.min(r.max,r.hp);
                p.update();
                game.log(p, "失去了1点体力上限");
            }
            this.sync(...list);
            for (const p of list) if (this.row(p).hp <= 0) await this.execute(p,"体力上限归零");
        } finally { this.hold--; this.settle(); }
    }
    async #sentence(p) {
        this.hold++;
        try {
            await this.#pay([this.owner]);
            await this.execute(p, "天狱反转", this.owner, verdict);
        } finally { this.hold--; this.settle(); }
    }
    // 虚界技（超）：在场限制适用于全桌。死亡和移除本体的保护只属于杜姆。
    protectPresence(p,r) {
        const d = this, cl = readClass(p);
        this.replace(p,"out",function () { if (!r.team) d.notice(); return this; });
        // 有些技能在主客机上直接写 classList，完全不调用 player.out()。
        const restrict = value => value === "out" || (!r.team && (value === "dead" || value === "removed"));
        for (const key of ["add","toggle","replace"]) {
            const op = cl[key];
            this.replace(cl,key,function (...args) {
                if (!r.dead) {
                    if (key === "add" && args.some(restrict)) {
                        if (!r.team) d.notice();
                        args = args.filter(value => !restrict(value));
                    } else if ((key === "toggle" && restrict(args[0]) && args[1] !== false) ||
                               (key === "replace" && restrict(args[1]))) {
                        if (!r.team) d.notice();
                        return false;
                    }
                }
                return op.apply(this,args);
            });
        }
        // 兼容开局、重连时已带有 out 的座位，以及直接改写整个 class 属性的效果。
        // 超绝毁先写 r.dead，普通死亡先写 dead 类，两者都不能被这里拉回场内。
        const restore = () => {
            if (r.dead || !cl.contains("out") || cl.contains("dead")) return;
            cl.remove("out");
            p.outCount = 0;
            delete p.outSkills;
        };
        restore();
        const observer = new MutationObserver(restore);
        observer.observe(p,{attributes:true,attributeFilter:["class"]});
        this.undo.push(() => observer.disconnect());
        // 同一段结算内可能立刻检查目标，此时观察器尚未运行。
        if (r.team) for (const key of ["isIn","isOut"]) {
            const check = p[key];
            this.replace(p,key,function () {
                restore();
                return check.apply(this,arguments);
            });
        }
    }
    protect(p,r) {
        const d = this;
        // 杜姆的合法扣血只由规则直接写入 r.hp。包括黑雾在内，外部赋值一律无权扣血。
        const writeHp = value => {
            if (!r.team || game.online || r.dead || !Number.isFinite(value) || value >= r.hp) return;
            const e = _status.event;
            if (e?.name === "changeHp" && e.player === p && this.#canChangeHp(e) && value === r.hp + e.num) r.hp = value;
        };
        const slot = vitalSlots.get(p) || (!r.team && installVitalSlots(p));
        if (slot) {
            slot.row = r;
            slot.writeHp = r.team ? writeHp : null;
            this.undo.push(() => {
                for (const [key,field] of Object.entries(vitalFields)) slot.values[key] = r[field];
                slot.row = slot.writeHp = null;
            });
        } else {
            this.guard(p, "hp", () => r.hp, writeHp);
            this.guard(p, "maxHp", () => r.max);
            this.guard(p, "hujia", () => r.armor);
        }
        if (!r.team) this.#protectVitals(p);
        // 守卫剑阁在 gameStart 和发牌之间通过“魏方机关”确定唯一的行动起点。
        // 仅在编排首轮座次时保留这个模式标识，发牌后仍为杜姆本身的魔势力。
        const firstMech = !r.team && get.mode() === "versus" && _status.mode === "jiange" &&
            p.type === "mech" && p.identity === "wei";
        for (const k of ["identity","side","group","isZhu","playerid"]) {
            const v = p[k];
            this.guard(p,k,() => k === "group" && firstMech && !_status.gameDrawed ? "wei" : v);
        }
        for (const k of ["isFriendOf","isFriendsOf","isEnemyOf","isEnemiesOf"]) {
            const base = p[k];
            const friend = k.includes("Friend");
            this.replace(p,k,function (q) {
                return d.row(q) ? (r.team === d.row(q).team) === friend : base.apply(this,arguments);
            });
        }
        for (const k of ["getFriends","getEnemies"]) {
            const friend = k === "getFriends";
            this.replace(p,k,function (filter,dead) {
                return (dead ? all() : game.players).filter(q => d.row(q) && (filter === true || q !== p) &&
                    (r.team === d.row(q).team) === friend && (typeof filter !== "function" || filter(q)));
            });
        }
        this.protectPresence(p,r);
        for (const k of ["directgain", "directgains", "directequip", "directadd", "$addToExpansion"]) {
            const base = p[k];
            if (!base) continue;
            this.replace(p,k,function (cards) {
                if (r.dead || (r.ban && !game.online)) return this;
                if (r.team && !game.online && cards) {
                    if (Array.isArray(cards)) {
                        const safe = cards.filter(c => !d.#protectedCard(c, _status.event));
                        if (cards.length && !safe.length) return this;
                        if (safe.length !== cards.length) arguments[0] = safe;
                    } else if (d.#protectedCard(cards, _status.event)) return this;
                }
                const result = base.apply(this,arguments);
                if (!game.online && r.team && p.countCards(zones) > 10) d.queueZone(p);
                return result;
            });
        }
        if (!game.online && r.team) {
            // 溯洄可以把原装备、判定牌包装为虚拟牌后直接装回。只检查尚在杜姆区域内的实体牌。
            for (const k of ["addVirtualEquip", "addVirtualJudge"]) {
                const add = p[k];
                if (!add) continue;
                this.replace(p,k,function (card,cards) {
                    if (d.#held(card) || cards?.some(c => d.#held(c))) return;
                    return add.apply(this,arguments);
                });
            }
        }
        if (!game.online) {
            this.#protectDamageLog(p);
            const damage = p.damage;
            this.replace(p,"damage",function () {
                const caller = _status.event;
                const evt = damage.apply(this,arguments);
                if (evt instanceof lib.element.GameEvent) {
                    // 声明时记录来源和受伤者。不能靠改写 source、num 或自填技能名取得杜姆伤害的权限。
                    d.#declaredDamage.set(evt, { player:this, source:evt.source, num:evt.num,
                        origin:evt.source === d.owner && d.#ownedEffect(caller) ? caller : null });
                }
                return evt;
            });
        }
        if (r.team) {
            // 劫取可以直接合并 skills，也可以调用另存的 addSkill、写入附加技能表。
            // 不原地修改拷来的数组，它可能正是杜姆本人持有的那一份。
            const clean = list => Array.isArray(list) && list.some(id => d.native.has(id)) ?
                list.filter(id => !d.native.has(id)) : list;
            let owned = clean(p.skills);
            this.guard(p,"skills",() => owned = clean(owned), list => { owned = clean(list); });
            const getSkills = p.getSkills;
            this.replace(p,"getSkills",function () { return clean(getSkills.apply(this,arguments)); });
            for (const k of ["addSkill","addSkillTrigger"]) {
                const add = p[k];
                this.replace(p,k,function (value) {
                    if (d.native.has(value)) return;
                    if (Array.isArray(value)) arguments[0] = clean(value);
                    return add.apply(this,arguments);
                });
            }
            return;
        }
        if (!game.online) {
            for (const k of ["useCard","respond"]) {
                const use = p[k];
                this.replace(p,k,function () {
                    const caller = _status.event;
                    const evt = use.apply(this,arguments);
                    if (evt?.name === k && this === p && d.#ownerPlay(caller)) {
                        d.#plays.set(evt, new Set(evt.cards || []));
                        d.protectAction(evt);
                    }
                    return evt;
                });
            }
        }
        for (const k of ["name","name1","name2","sex","_trueMe","removed"]) {
            const v = p[k];
            this.guard(p,k,() => v, x => {
                // 国战发牌后统一把座位名改成 unknownN，这是暗将显示流程。
                if (x !== v && !r.dead && !(k === "name" && get.mode() === "guozhan" && /^unknown\d+$/.test(x))) d.notice();
            });
        }
        const die = p.die;
        this.replace(p,"die",function () {
            if (!r.dead) d.notice();
            return die.apply(this,arguments);
        });
        for (const k of ["remove","delete"]) {
            const remove = p[k];
            if (remove) this.replace(p,k,function () {
                if (!r.dead) { d.notice(); return this; }
                return remove.apply(this,arguments);
            });
        }
        for (const k of methodNames(p, characterMethods)) {
            if (typeof p[k] !== "function") continue;
            const reject = function () { d.notice(); return this; };
            this.guard(p,k,() => reject);
        }
        this.protectSkills(p);
        this.replace(p,"isAlive",() => !r.dead);
        this.replace(p,"isDead",() => r.dead);
        this.replace(p,"isOut",() => r.dead);
        this.replace(p,"isIn",() => !r.dead);
    }

    #protectVitals(p) {
        // 常见的重定义尝试静默跳过，避免引擎因 TypeError 中断。真正的保护由座位访问器提供。
        const define = Object.defineProperty, reflect = Reflect.defineProperty, many = Object.defineProperties;
        const fields = new Set(Object.keys(vitalFields));
        const locked = (o,k) => o === p && this.isOwner(p) && fields.has(String(k));
        this.replace(Object,"defineProperty",function defineProperty(o,k,desc) {
            return locked(o,k) ? o : define(o,k,desc);
        });
        this.replace(Reflect,"defineProperty",function defineProperty(o,k,desc) {
            return !locked(o,k) && reflect(o,k,desc);
        });
        this.replace(Object,"defineProperties",function defineProperties(o,props) {
            if (o !== p || props == null) return many(o,props);
            const entries = Object.create(null);
            for (const key of Reflect.ownKeys(Object(props))) {
                if (!locked(o,key) && Object.prototype.propertyIsEnumerable.call(props,key)) entries[key] = props[key];
            }
            return many(o,entries);
        });
    }
    protectSkills(p) {
        const list = [...this.native];
        // 普通虚界技保护了 removeSkill，直接卸掉事件钩子却仍会留下一个无法触发的技能名。
        const unhook = p.removeSkillTrigger;
        this.replace(p,"removeSkillTrigger",function (skills,only) {
            if (!skills) return;
            const rest = (Array.isArray(skills) ? skills : [skills]).filter(id => !list.includes(id));
            if (rest.length) return unhook.call(this,rest,only);
        });
        // 只接收杜姆本身及引擎的牌、装备和模式技能。状态技可以运行中创建，
        // 不能根据武将表的快照或 charlotte、fixed 等标签推断是否允许获得。
        const builtins = new Set([...list, "shuoye_doom_sha"]);
        const mode = get.mode(), variant = _status.mode;
        const modeSkills = lib.imported?.mode?.[mode]?.skill;
        for (const [name,card] of Object.entries(lib.card)) {
            if (lib.skill[name]) builtins.add(name);
            if (Array.isArray(card?.skills)) for (const id of card.skills) builtins.add(id);
        }
        for (const id of builtins) {
            const group = lib.skill[id]?.group;
            if (typeof group === "string") builtins.add(group);
            else if (Array.isArray(group)) for (const key of group) builtins.add(key);
        }
        const system = id => {
            if (typeof id !== "string") return false;
            if (builtins.has(id)) return true;
            const info = lib.skill[id];
            return !!info && !!(info.ruleSkill || info.equipSkill || info.cardSkill ||
                modeSkills?.[id] === info || id.startsWith(mode + "_") ||
                (variant && variant !== "normal" && id.startsWith(variant + "_")));
        };
        const allowed = id => typeof id === "string" && (system(id) || system(lib.skill[id]?.sourceSkill));
        const deniedState = id => typeof id === "string" && Object.hasOwn(lib.skill,id) && !allowed(id);
        this.#skillAllowed = allowed;
        this.undo.push(() => { this.#skillAllowed = null; });

        // 在 init、广播和登记触发器之前过滤。changeSkills 要返回原引擎事件，
        // 即使本次没有能添加的技能，调用者依旧可以 await 或继续 .set()。
        const proto = lib.element.player;
        for (const key of ["addSkill","addSkillTrigger","addInvisibleSkill","addTempSkill",
            "addAdditionalSkill","addSkillLog","addSkillBlocker","changeSkills"]) {
            const index = key === "addAdditionalSkill" ? 1 : 0;
            for (const obj of descriptor(p,key) || p[key] !== proto[key] ? [p,proto] : [proto]) {
                const add = obj[key];
                if (typeof add !== "function") continue;
                this.replace(obj, key, function (...args) {
                    if (this === p) {
                        const ids = args[index];
                        if (Array.isArray(ids)) {
                            args[index] = ids.filter(allowed);
                            if (!args[index].length && key !== "changeSkills") return this;
                        } else if (ids != null && !allowed(ids)) return this;
                    }
                    return add.apply(this, args);
                });
            }
        }
        for (const key of ["markSkill","markSkillCharacter","addMark","setMark","syncStorage","markAuto"]) {
            const mark = p[key];
            if (typeof mark === "function") this.replace(p,key,function (id) {
                if (this === p && deniedState(id)) return this;
                return mark.apply(this,arguments);
            });
        }
        // skills 之外还会从临时表、附加表和暗置表收集技能。保留引擎使用的原始
        // 数组和对象类型，客机 applySkills 整表覆盖后同样过滤，不传递本地回调。
        const clean = skills => {
            for (let i = skills.length-1; i >= 0; i--) if (!allowed(skills[i])) skills.splice(i,1);
            return skills;
        };
        const keep = skills => {
            clean(skills);
            for (const id of list) if (!skills.includes(id)) skills.push(id);
            return skills;
        };
        for (const key of ["skills","hiddenSkills","invisibleSkills"]) {
            let ids = Array.isArray(p[key]) ? p[key] : [];
            const normalize = key === "skills" ? keep : clean;
            this.guard(p,key,() => normalize(ids), value => {
                if (Array.isArray(value) && (key !== "skills" || this.#client)) ids = normalize(value.slice());
            });
        }
        for (const key of ["tempSkills","additionalSkills"]) {
            let map = p[key] || {};
            this.guard(p,key,() => {
                for (const id in map) {
                    if (key === "tempSkills") {
                        if (!allowed(id)) delete map[id];
                    } else if (Array.isArray(map[id])) {
                        // 若扩展直接复用了另一座位的数组，不能反过来删掉对方的技能。
                        if (map[id].some(k => !allowed(k))) map[id] = map[id].filter(allowed);
                    } else if (typeof map[id] === "string" && !allowed(map[id])) delete map[id];
                }
                return map;
            }, value => { if (value && typeof value === "object") map = value; });
        }
        const getSkills = p.getSkills;
        this.replace(p,"getSkills",function (mode) {
            const skills = getSkills.apply(this,arguments);
            return mode === "e" ? skills : keep(skills);
        });

        // 有的技能先写层数再赋技，或赋技失败后仍写层数。只隔离以技能为键的状态，
        // 普通标记、牌堆和模式数据照常读写。临时容器允许同一事件继续 .push()，
        // 不进入技能快照、录像或断线重连数据。清场后恢复普通 storage 对象。
        const scratch = new WeakMap();
        const wrap = data => {
            for (const id of Object.keys(data)) if (deniedState(id)) delete data[id];
            if (Array.isArray(data.skill_blocker)) data.skill_blocker = data.skill_blocker.filter(allowed);
            return new Proxy(data,{
                get(target,id) {
                    if (deniedState(id)) return scratch.get(_status.event)?.[id];
                    return target[id];
                },
                set(target,id,value) {
                    if (!deniedState(id)) return Reflect.set(target,id,value);
                    const event = _status.event;
                    if (event && value && typeof value === "object") {
                        if (!scratch.has(event)) scratch.set(event,Object.create(null));
                        scratch.get(event)[id] = value;
                    }
                    return true;
                },
            });
        };
        let storage = p.storage, view = wrap(storage);
        this.guard(p,"storage",() => this.live ? view : storage, value => {
            if (value && typeof value === "object" && value !== view) {
                storage = {...value};
                view = wrap(storage);
            }
        });
        for (const id of Object.keys(p.marks)) {
            if (!deniedState(id)) continue;
            p.marks[id]?.remove();
            delete p.marks[id];
        }
    }

    // 既有显式 sourceSkill，也有以同名下划线技能注册的武将专属触发。
    // 只对实际拥有该武将技的角色按个人技能处理，不拦截通用规则。
    personalGlobal(p,skill) {
        const info = lib.skill[skill];
        if (info?.ruleSkill || info?.cardSkill || info?.equipSkill) return false;
        return lib.skill.globalmap?.[skill]?.includes(p) || p.skills.includes(skill) ||
            (info?.sourceSkill && p.skills.includes(info.sourceSkill)) ||
            (skill.startsWith("_") && p.skills.includes(skill.slice(1)));
    }
    globalRule(p,skill) {
        return lib.skill.global.includes(skill) && !this.personalGlobal(p,skill);
    }
    install() {
        const d = this;
        // 本局玩家归属与座位映射固定；死亡与断线不重分阵营。
        for (const key of ["me","zhu","trueZhu"]) {
            const actor = game[key];
            if (this.row(actor)) this.guard(game,key,() => actor, value => {
                if (value !== actor && (key === "me" || this.isOwner(actor))) this.notice();
            });
        }
        // 正常死亡先写入本局死亡标记，再迁移座位。阻止直接调用数组接口踢出仍存活的杜姆。
        const main = this.owner, roster = game.players, dead = game.dead;
        const remove = roster.remove, push = dead.push;
        this.replace(roster,"remove",function (p) {
            if (p === main && !d.row(p)?.dead) { d.notice(); return this; }
            return remove.apply(this,arguments);
        });
        this.replace(dead,"push",function (...items) {
            if (!d.row(main)?.dead && items.includes(main)) { d.notice(); items = items.filter(p => p !== main); }
            return push.apply(this,items);
        });
        if (!game.online) {
            // 不让整表赋值或数组删改制造短暂的“场上没有杜姆”。正常死亡仍使用原表原地迁移。
            for (const [key,list] of [["players",roster],["dead",dead]]) {
                this.guard(game,key,() => list, value => { if (value !== list) d.notice(); });
            }
            for (const key of ["splice","shift","pop"]) {
                const fn = roster[key];
                this.replace(roster,key,function (...args) {
                    if (this === roster && !d.row(main)?.dead) {
                        const removed = fn.apply(roster.slice(),args);
                        if (key === "splice" ? removed.includes(main) || args.slice(2).includes(main) : removed === main) {
                            d.notice();
                            return key === "splice" ? [] : undefined;
                        }
                    }
                    return fn.apply(this,args);
                });
            }
        }
        const attitude = get.attitude;
        this.replace(get,"attitude",function (p,q) {
            return d.row(p) && d.row(q) ? (d.row(p).team === d.row(q).team ? 8 : -8) : attitude.apply(this,arguments);
        });
        const filter = game.filterSkills;
        this.replace(game,"filterSkills",function (skills,p) {
            if (d.off(p) || d.row(p)?.ash) return [];
            const out = filter.apply(this,arguments);
            if (d.isOwner(p)) {
                for (const k of d.native) if (skills.includes(k) && !out.includes(k)) out.push(k);
            }
            return out;
        });
        const mod = game.checkMod;
        this.replace(game,"checkMod",function (...args) {
            const key = args.at(-2), p = args[1], q = args[2];
            // 手牌上限和 AI 排序的首参是玩家。与用牌限制一起只处理一次，盗取技能不会继承。
            if (key === "maxHandcardFinal" && d.isOwner(args[0])) return Infinity;
            if (key === "aiOrder" && d.isOwner(args[0])) {
                const order = mod.apply(this,args), e = get.event();
                // 避免托管反复尝试原本没有出牌方式的牌（如【毒】）。保留响应和技能转化。
                if (order > 0 && e?.name === "chooseToUse" && e.type === "phase" && !e.skill) {
                    const info = get.info(args[1]);
                    if (info && !info.enable && !info.notarget && !info.filterTarget && info.selectTarget == null) return -1;
                }
                return order;
            }
            if (d.isOwner(p)) {
                if (key === "cardname" || key === "cardnature") return args.at(-3);
                if (key === "cardUsable") return Infinity;
                // 保留每张牌固有的结算方式，不能把装备变成全场装备，也不能让托管在空处打闪。
                if (key === "cardEnabled2") return "unchanged";
                if (["cardEnabled","cardRespondable","cardSavable","targetInRange","cardUsableTarget"].includes(key)) return true;
                // 重铸的成本是失去牌。若仅拦截 loseToDiscardpile，托管会拿同一张铁索无限重铸。
                if (key === "cardDiscardable" || key === "cardRecastable") return false;
                if (key === "playerEnabled" || key === "targetEnabled") return "unchanged";
            }
            if ((key === "canBeDiscarded" || key === "canBeGained") && d.isOwner(q)) return false;
            if (key === "cardEnabled" && d.off(p)) return false;
            return mod.apply(this,args);
        });
        const enabled = lib.filter.cardEnabled;
        this.replace(lib.filter,"cardEnabled",function (card,p) {
            if (d.off(p || _status.event?.player)) return false;
            return enabled.apply(this,arguments);
        });
        const active = lib.filter.filterEnable;
        this.replace(lib.filter,"filterEnable",function (event,p,skill) {
            if (authorRule.test(skill) || d.off(p) || d.row(p)?.ash || (d.enemy(p) && d.row(p).skills >= 10)) return false;
            return active.apply(this,arguments);
        });
        // 月之透镜只在回合外夺取回合。AI 是额外登记的全局技能，手动/联机按钮则直接调用 doAction。
        // 两条路径都可能在 phaseList 建立前强跳第 8 步，须在写入当前回合前拦截。
        const lens = lib.skill["_月之透镜"];
        if (lens?.doAction) {
            this.replace(lens,"clickableFilter",() => false);
            this.replace(lens,"doAction",async function () {});
        }
        // 虚界技（超）沿用本体的触发队列和选择流程，只排除外部封锁。
        // 记录五个技能真正声明的时机和角色，不能借此强开或复制技能。
        const timing = new Map();
        for (const skill of this.native) {
            const info = lib.skill[skill];
            if (!skill.startsWith("shuoye_doom_") || !info?.trigger) continue;
            for (const [role, names] of Object.entries(info.trigger)) {
                for (const name of [].concat(names)) {
                    if (!timing.has(name)) timing.set(name,new Map());
                    timing.get(name).set(skill,{role,info});
                }
            }
        }
        const fire = lib.filter.filterTrigger;
        this.replace(lib.filter,"filterTrigger",function (evt,p,name,skill) {
            const rule = timing.get(name)?.get(skill);
            if (rule && d.isOwner(p)) {
                return (rule.role === "global" || evt[rule.role] === p) && !d.triggered.get(evt)?.has(skill) &&
                    rule.info.filter(evt,p,name);
            }
            // 曲顾不能改写杜姆的牌，也不弹出无效的替换选择。
            if (skill === "月之透镜_ai" || (skill === "jlsg_qugu" && d.isOwner(evt?.player))) return false;
            const row = d.row(p);
            if (row?.ash) return false;
            if (d.isOwner(p) && !lib.skill.global.includes(skill) && !d.#skillAllowed(skill)) return false;
            if (d.enemy(p) && !d.globalRule(p,skill)) {
                // phaseBefore 和 roundStart 早于 phaseBeforeStart。只认引擎当前正在执行的真实回合。
                const actor = name === "phaseBefore" || name === "roundStart" ? d.#phases.get(evt) : d.current();
                if (actor !== p || row.skills >= 10) return false;
            }
            if (skill.startsWith("shuoye_doom_") && !d.isOwner(p)) return false;
            if (d.isOwner(evt?.player) && (skill === "shuoye_wj_xujie_damcap" || skill === "shuoye_wj_xujie_juehui")) return false;
            if (evt?.name === "damage" && d.isOwner(evt.source) && !skill.startsWith("shuoye_doom_")) return false;
            return fire.apply(this,arguments);
        });
        if (game.online) return;
        this.guard(game,"checkResult",() => this.check);
        this.guard(game,"checkOnlineResult",() => this.onlineResult);
        const events = lib.element.GameEvent.prototype;
        const loop = events.loop;
        // 引擎编译器缓存同一份 phase 内容。比较函数本身，不能靠伪造事件名或 original 冒充回合。
        const phaseContent = new lib.element.GameEvent("phase",false).setContent("phase").content;
        let opening = true;
        this.replace(events,"loop",async function () {
            if (!d.live || _status.over) return loop.apply(this,arguments);
            // 开局已有的区域牌只核对一次。模式跳过 gameStart 时，最迟在发牌或首回合前核对。
            if (opening && (this.triggername === "gameStart" || this.name === "gameDraw" || this.name === "phase")) {
                opening = false;
                await d.checkZones();
            }
            if (this.name === "phase" && this.content === phaseContent && d.row(this.player)) {
                d.#phases.set(this,this.player);
                try { return await d.run(this,loop); }
                finally { d.#phases.delete(this); }
            }
            return d.run(this,loop);
        });
        const trigger = events.trigger;
        this.replace(events,"trigger",function (name) {
            if (name === "roundStart") d.newRound();
            if (name === "phaseBeforeStart" && this.name === "phase") {
                if (_status.event !== this || !this.player || d.#phases.get(this) !== this.player || !d.beginTurn(this)) return;
            }
            if (name === "useCard0" && d.row(this.player)) d.beginCard(this);
            const rules = timing.get(name);
            if (rules && d.live) d.repair();
            if (rules && d.live && d.owner?.isIn()) {
                // 即使其他扩展临时移除了钩子，仍在原时机进入队列；不补跑往期事件。
                for (const [skill,{role}] of rules) {
                    if (role !== "global" && this[role] !== d.owner) continue;
                    const key = d.owner.playerid + "_" + role + "_" + name;
                    if (!lib.hookmap[name] || !lib.hook[key]?.includes(skill)) d.owner.addSkillTrigger(skill,false,true);
                }
            }
            const next = trigger.apply(this,arguments);
            if (rules && next && _status.event === this) {
                d.#timings.set(next,{event:this,name,actor:this.player,rules});
            }
            return next;
        });
        for (const [obj,key] of [[lib.shuoyeWj,"holyDeath"], [lib.shuoyeDihuang,"forceDeath"], [lib.shuoyeMB,"fadeTitanDead"]]) {
            const base = obj?.[key];
            if (base) this.replace(obj,key,function (p) {
                if (d.isOwner(p) && !d.row(p).dead) { d.notice(); return false; }
                return base.apply(this,arguments);
            });
        }
        // triggeronly 会先移牌，再运行 cardsGotoPile 事件。
        const pile = game.$cardsGotoPile;
        this.replace(game,"$cardsGotoPile",function (event) {
            if (d.#filterDirectMove(event)) return pile.apply(this,arguments);
        });
        const wash = game.washCard;
        this.replace(game,"washCard",function () {
            if (ui.cardPile.hasChildNodes() || !d.deck.length) return wash.apply(this,arguments);
            const fragment = document.createDocumentFragment();
            for (const item of d.deck.slice().randomSort()) {
                const card = ui.create.card(null,"noclick").init(item.slice());
                fragment.appendChild(card);
            }
            ui.cardPile.appendChild(fragment);
            game.log("牌堆已空，加入一副新牌");
            game.updateRoundNumber();
            return true;
        });
        // 塔防先开局再招募，战棋也有后续援军。只登记模式真正加入棋盘的角色，机关不占阵营。
        if (typeof game.addChessPlayer === "function" && ["chess","tafang"].includes(get.mode())) {
            const join = game.addChessPlayer;
            this.replace(game,"addChessPlayer",function () {
                const p = join.apply(this,arguments);
                if (p && d.live && !d.won && !d.row(p) && game.players.includes(p)) {
                    const r = initialRow(p, [1,2,3].randomGet());
                    d.#rows.set(p,r);
                    d.protect(p,r);
                    d.paint(p,r);
                }
                return p;
            });
        }
        // 先截住各包自己的召唤入口。仅拦 addPlayerOL 会使上层把未入座对象广播出去，
        // 还有的调用者会把 player.next 当成召唤物，覆盖下一名真实玩家的身份。
        for (const key of ["GF_KuiLei", "cl_KuiLei"]) {
            if (lib.element.player[key]) this.replace(lib.element.player,key,async function () {
                d.convertSummon();
                return null;
            });
        }
        if (lib.shuoyeWj?.summonCreate) this.replace(lib.shuoyeWj,"summonCreate",async function () {
            d.convertSummon();
            return null;
        });
        for (const k of ["addPlayer","addFellow","addPlayerOL"]) {
            if (!game[k]) continue;
            this.replace(game,k,function (seat,name) {
                d.convertSummon();
                if (k === "addPlayerOL") return Promise.resolve(null);
                return d.absentSummon(name);
            });
        }
        this.installClocks();
    }
    convertSummon() {
        const r = this.row(this.owner);
        if (!r.dead && r.hp < r.max) {
            r.hp = Math.min(r.hp+1,r.max);
            this.owner.$recover();
            this.owner.update();
            this.sync(this.owner);
        }
        game.log("召唤改为令", this.owner, "回复1点体力");
    }
    absentSummon(name) {
        // 同步接口和五花米线的 .forResult() 允许继续写本地状态，但绝不 init、分配座位或下发它。
        const q = ui.create.player(null,true);
        q.name = q.name1 = name;
        q.classList.add("dead","out");
        q.removed = true;
        q.storage.shuoye_summon = true;
        for (const key of ["init","addSkill","addTempSkill","setStorage","syncStorage","directgain","directequip","update"]) q[key] = () => q;
        return q;
    }
    check = () => this.settle();
    onlineResult = p => {
        const w = this.winner();
        return w === null || w === -1 ? null : this.row(p)?.team === w;
    };
    newRound() {
        this.round = game.roundNumber;
        this.turns.clear();
        for (const r of this.#rows.values()) r.cards = r.skills = 0;
        this.sync(...this.#rows.keys());
    }
    beginTurn(e) {
        if (this.turn?.event === e) return true;
        if (this.round !== game.roundNumber) this.newRound();
        const p = e.player;
        if (this.enemy(p) && this.turns.has(p)) {
            e.finish();
            return false;
        }
        this.turns.add(p);
        for (const q of this.clocks.keys()) this.stopClock(q);
        this.clocks.clear();
        this.turn = {player:p,event:e,used:false,asked:false,end:false};
        if (this.isOwner(p)) {
            p.skipList.length = 0;
            e._noTurnOver = true;
            e.phaseList = phases.slice();
            const normal = phases.slice();
            Object.defineProperty(e,"phaseList",{configurable:true,get:() => normal.slice(),set(){}});
        }
        return true;
    }
    endTurn(p) {
        if (this.turn?.player !== p || !this.turn.event) return false;
        const turn = this.turn, e = turn.event;
        turn.end = true;
        // 保留第十次动作的完整结算和回合清理，跳过剩下的主动出牌及阶段。
        let current = _status.event;
        while (current && current !== e) {
            if (current.name === "phaseUse") current.skipped = true;
            current = current.parent;
        }
        if (Array.isArray(e.phaseList)) e.phaseList.length = 0;
        else e.finish();
        return e.finished || !e.phaseList?.length;
    }
    beginCard(e) {
        if (this.resolutions.has(e)) return;
        const p = e.player, row = this.row(p);
        const state = { passes:0, targets:new Set() };
        this.resolutions.set(e,state);
        this.count(p,"cards",e);
        if (!row.team || descriptor(e,"effectedCount")?.configurable === false) return;
        // 引擎每轮完整结算只增加一次 effectedCount，之后才按目标逐个创建子事件。
        // 只计真正进入的轮次，避免预扣、重复计算多个目标或被事后减回的 effectCount 绕过。
        let n = e.effectedCount || 0;
        Object.defineProperty(e,"effectedCount",{
            configurable:true, enumerable:true, get:() => n,
            set:value => {
                const next = _status.event === e && value === n + 1;
                n = value;
                if (!next || !this.live) return;
                state.targets.clear();
                if (++state.passes === 1) return;
                if (row.dead || row.cards >= 10) {
                    e.all_excluded = true;
                    if (!row.dead) this.limit(p,e);
                } else this.count(p,"cards",e);
            },
        });
    }
    // 有些技能给 targets 再压入同一名角色，并不修改 effectCount。
    repeatedTarget(e) {
        const state = this.resolutions.get(e.parent);
        if (!state || e.parent.player !== e.player) return;
        const key = e.parent.name === "useCard" && e.type === "card" ? "cards" :
            e.parent.name === "useSkill" && e.name === e.parent.skill ? "skills" : null;
        if (!key) return;
        if (state.targets.has(e.target)) return key;
        state.targets.add(e.target);
    }
    limit(p,e) {
        const task = game.createEvent("shuoyeDoomLimit",false,e);
        task.player = p;
        this.#tasks.set(task, () => p.isIn() && this.hit(p,p.maxHp));
        task.setContent(resolveDoomTask);
    }
    count(p,key,e) {
        const r = this.row(p);
        if (!r || r.dead) return;
        r[key]++;
        this.sync(p);
        if (!r.team || r[key] < 10) return;
        if (r[key] > 10 || !this.endTurn(p)) this.limit(p,e);
    }
    countSkill(p,e) {
        // 引擎的自动日志在 trigger 内，手动日志多在技能正文内。用同一个触发事件去重。
        const parent = e.parent;
        if (e.name === "useSkill") {
            this.resolutions.set(e,{targets:new Set()});
            return this.count(p,"skills",e);
        }
        const logged = e.name === "logSkillBegin";
        const id = logged ? e.skill : e.name;
        if (!id || (id.startsWith("_") && !this.personalGlobal(p,id))) return;
        const origin = logged && parent?.name === id ? parent.parent : parent;
        if (origin?.name === "useSkill" && origin.skill === id) return;
        if (logged && this.countedSkills.has(parent) && parent?.name === id) return;
        if (origin?.name === "trigger" && origin.skill === id && origin.player === p) {
            const info = lib.skill[id];
            // direct 的选择常写在正文里，取消不算发动。强制和已付费的无弹窗触发无需依赖日志。
            if (!logged && ((info?.direct && !info.forced) || this.globalRule(p,id))) return;
            if (logged) {
                if (this.countedSkills.has(origin)) return;
                this.countedSkills.add(origin);
            } else {
                this.countedSkills.add(e);
                if (this.countedSkills.delete(origin)) return;
            }
        } else if (!logged) {
            // 一些扩展直接复制技能正文为独立子事件，不经过 useSkill 或原版 trigger。
            if (e.type === "card" || !lib.skill[id]?.content || !(e._trigger || e.type === "skill")) return;
            this.countedSkills.add(e);
        }
        if (this.row(p).skills >= 10) return true;
        this.count(p,"skills",e);
    }
    queueZone(p) {
        const r = this.row(p);
        if (r.queued || r.dead || r.trimming) return;
        r.queued = true;
        const evt = game.createEvent("shuoyeDoomZone",false);
        evt.player = p;
        this.#tasks.set(evt, () => this.checkZones([p]));
        evt.setContent(resolveDoomTask);
    }
    async checkZones(list = game.players.slice()) {
        for (const p of list) {
            const r = this.row(p);
            if (!r || !r.team || r.dead || r.trimming) continue;
            r.queued = false;
            const cards = p.getCards(zones);
            const extra = cards.length - 10;
            if (extra <= 0) continue;
            r.trimming = true;
            r.ban = true;
            this.sync(p);
            try {
                let discard;
                if (p.isMine() || p.isOnline()) {
                    // 选数量较少的一侧。一次摸数百张时，手动或联机只需选要留下的十张。
                    const keep = extra > 10, count = keep ? 10 : extra;
                    const prompt = keep ? "区域内牌数超过10，选择保留的10张牌" : "区域内牌数超过10，选择弃置至10张";
                    const picked = await p.chooseCard(zones,count,true,prompt).forResult("cards");
                    if (picked?.length === count && new Set(picked).size === count && picked.every(c => cards.includes(c))) {
                        discard = keep ? cards.filter(c => !picked.includes(c)) : picked;
                    }
                }
                if (!discard) {
                    // 估值会查手牌中同名牌的位置，排序时反复调用会让【逢主】等大量摸牌卡住。
                    const values = new Map(cards.map(c => [c,get.value(c,p)]));
                    discard = cards.sort((a,b) => values.get(a)-values.get(b)).slice(0,extra);
                }
                const evt = p.lose(discard, ui.discardPile);
                this.forcedLoss.add(evt);
                evt.type = "discard";
                evt._triggered = null;
                evt.delay = false;
                await evt;
                game.log(p,"弃置了",discard,"，本局游戏不可获得牌");
                this.endTurn(p);
            } finally { r.trimming = false; }
        }
    }

    // 技能反复 await 同一个被挡动作时，微任务会饿死常规计时器。只在该技能自己的
    // waitNext 完成后退出，保证内层事件已经从引擎栈弹出；普通异常一律继续上抛。
    watchSkill(e) {
        const d = this, content = e.content, wait = e.waitNext;
        if (typeof content !== "function" || descriptor(e,"content")?.configurable === false) return;
        const state = { active:false, blocked:0 };
        this.resolving.set(e,state);
        Object.defineProperty(e,"waitNext",{configurable:true,enumerable:false,writable:true,value:function () {
            const next = wait.apply(this,arguments);
            if (!state.active) return next;
            return next.then(result => {
                if (state.active && state.blocked >= blockedLimit) throw state;
                return result;
            });
        }});
        Object.defineProperty(e,"content",{configurable:true,enumerable:false,writable:true,value:async function () {
            state.active = true;
            try { return await content.apply(this,arguments); }
            catch (reason) {
                if (reason !== state) throw reason;
                state.active = false;
                d.endTurn(e.player);
                await d.execute(e.player,"阻止对局进行");
                e.finish();
            } finally { state.active = false; }
        }});
    }
    block(e) {
        const state = this.resolving.get(e.parent);
        if (state?.active) {
            const action = {name:e.name, player:e.player, target:e.target, num:e.num, source:e.source, skill:e.skill, card:e.card?.name};
            const same = Object.keys(action).every(key => state[key] === action[key]);
            Object.assign(state,action,{blocked:same ? state.blocked+1 : 1});
            // 也覆盖一次性批量创建事件、最后才 await 的写法。只清理当前技能尚未开始的子事件。
            const queue = e.parent.next;
            if (state.blocked === blockedLimit && queue[0] === e) {
                for (const pending of queue.splice(1)) pending.resolve?.();
            }
        }
        e._triggered = null;
        e.finished = true;
        e.result = { bool:false, cards:[], targets:[], links:[] };
        if (["gain","lose","discard","addToExpansion"].includes(e.name)) {
            e.cards = [];
            e.hs = []; e.es = []; e.js = []; e.xs = []; e.ss = [];
        }
    }
    // 引擎每回合向 stat 和 actionHistory 追加一行。仅保护当前行，不改变过往数据。
    #followTurn(rows, bind) {
        if (!Array.isArray(rows)) return;
        const undo = [], add = rows.push;
        const attach = row => {
            for (const reset of undo.splice(0)) reset();
            if (row) bind(row,undo);
        };
        attach(rows.at(-1));
        this.replace(rows,"push",function (...entries) {
            const n = add.apply(this,entries);
            if (entries.length) attach(this.at(-1));
            return n;
        });
        this.undo.push(() => attach(null));
    }
    // 技能内联扣血或调用辅助函数时没有独立伤害事件，不能让免疫的伤害计入战报。
    #protectDamageLog(p) {
        const allowed = role => this.#damageRecord(_status.event)?.[role] === p;
        this.#followTurn(p.actionHistory,(row,undo) => {
            for (const [key,role] of [["damage","player"],["sourceDamage","source"]]) {
                const list = row[key];
                if (!Array.isArray(list)) continue;
                const add = list.push;
                this.replace(list,"push",function (...events) {
                    if (!allowed(role)) return this.length;
                    return add.apply(this,events.filter(e => e === _status.event));
                },undo);
            }
        });
        this.#followTurn(p.stat,(row,undo) => {
            for (const [key,role] of [["damaged","player"],["damage","source"]]) {
                const prev = descriptor(row,key);
                if (prev ? !prev.configurable || !("value" in prev) : !Object.isExtensible(row)) continue;
                let value = row[key];
                const read = () => value;
                Object.defineProperty(row,key,{configurable:true,enumerable:prev?.enumerable ?? false,get:read,
                    set(n) {
                        if (!allowed(role)) return;
                        if (!prev && value === undefined) Object.defineProperty(row,key,{enumerable:true});
                        value = n;
                    }});
                undo.push(() => {
                    if (descriptor(row,key)?.get !== read) return;
                    if (!prev && value === undefined) delete row[key];
                    else Object.defineProperty(row,key,{configurable:true,enumerable:true,writable:true,...prev,value});
                });
            }
        });
        if (this.isOwner(p)) for (const key of ["$damage","$damagepop"]) {
            const show = p[key];
            if (typeof show !== "function") continue;
            this.replace(p,key,function (amount) {
                if (allowed("player") || (key === "$damagepop" && !(amount < 0))) return show.apply(this,arguments);
            });
        }
    }
    #blockedDamageEffect(e) {
        const target = e.target || e.player;
        if (!this.row(target) || (!this.isOwner(target) && !this.off(e.source))) return false;
        // 技能、用牌和选择流程可能同时包含摸牌等效果。只拦独立的伤害结算，保留父事件。
        if (e.type === "card" || e.type === "skill" || e._trigger || lib.skill[e.name] || lib.card[e.name]) return false;
        if (e.type === "damage" || e.isDamage === true || e.damage === true) return true;
        if (typeof e.num !== "number" || e.num <= 0) return false;
        const content = e.content?.original ?? e.content;
        // 注册的独立结算与任意内联的多效果函数不同，后者只在实际写入时检查。
        const key = typeof content === "string" ? content : e.name;
        if (typeof lib.element.player[key] !== "function") return false;
        if (typeof content !== "string" && content !== lib.element.content[key] && content !== lib.element.contents?.[key]) return false;
        return damageEffect(content);
    }
    #damageRecord(e) {
        const active = this.#activeDamage.get(e);
        // 伤害开始后，外部触发仍可能改目标或把来源伪装成杜姆。扣血和记账共用同一次核验。
        if (active?.engine && (active.player !== e.player || e.source === this.owner || this.off(e.source))) return;
        return active;
    }
    #canChangeHp(e) {
        const active = this.#damageRecord(e.parent);
        return active?.engine && active.player === e.player && e.player !== this.owner && e.num < 0;
    }
    // 先核对声明，再决定是否进入引擎结算。跳过触发、重写 cancel 或改名都不能获得授权。
    async #damage(e, loop) {
        if (this.#activeDamage.has(e)) return;
        const declared = this.#declaredDamage.get(e), own = declared?.own;
        // 历史记录中的事件可能被再次调用。一次声明只授权一次结算。
        this.#declaredDamage.delete(e);
        const outgoing = declared?.source === this.owner;
        const p = outgoing || own ? (declared?.player || e.player) : e.player;
        const r = this.row(p), parent = e.parent;
        if (!r || r.dead) return this.block(e);
        if (!own && (p === this.owner || declared?.player === this.owner ||
            this.off(declared?.source) || (!outgoing && (this.off(e.source) || e.source === this.owner)))) return this.block(e);
        // 声明者和真实结算必须是同一次杜姆行动。敌方多包几层匿名事件也不能借用来源。
        if (!own && outgoing && (!declared.origin || declared.origin !== parent || !this.#ownedEffect(parent))) return this.block(e);
        if (!own && !outgoing) {
            const state = this.resolving.get(parent);
            if (state) state.blocked = 0;
            this.#activeDamage.set(e,{player:p,source:e.source,engine:true});
            try { await loop.call(e); }
            finally { this.#activeDamage.delete(e); this.sync(p); }
            return;
        }
        const n = Number(declared?.num ?? e.num);
        if (!(n > 0) || !Number.isFinite(n)) return this.block(e);
        const state = this.resolving.get(parent);
        if (state) state.blocked = 0;
        const source = declared?.source ?? e.source, before = r.hp;
        for (const [key,value] of Object.entries({player:p,source,num:n})) {
            if (descriptor(e,key)?.configurable !== false) {
                Object.defineProperty(e,key,{configurable:true,enumerable:true,get:() => value,set() {}});
            }
        }
        e._shuoye_juehui = true;
        e.nohujia = true;
        e.forceDie = true;
        e._triggered = null;
        this.#activeDamage.set(e,{player:p,source});
        try {
            p.getHistory("damage").push(e);
            p.getStat().damaged = (p.getStat().damaged || 0) + n;
            if (source) {
                source.getHistory("sourceDamage").push(e);
                source.getStat().damage = (source.getStat().damage || 0) + n;
            }
            game.log(p,"受到了来自",source || "无来源","的",n,"点伤害");
            r.hp -= n;
            p.update();
            this.sync(p);
            if (e.animate !== false) { p.$damage(source); p.$damagepop(-n,"wood"); }
        } finally {
            this.#activeDamage.delete(e);
        }
        e.finished = true;
        if (r.hp <= 0 || p.hp > before-n) await this.execute(p, p === this.owner ? "无尽黑雾" : "虚界技（超）", source);
    }
    #held(card) {
        return !!card && (get.owner(card, "judge") === this.owner ||
            card.cards?.some(c => get.owner(c,"judge") === this.owner));
    }
    #filterDirectMove(e) {
        // 直接移入公区的事件没有 player，也不会经过 lose。已正常支付到处理区的牌仍按原流程清理。
        if (!Array.isArray(e.cards) || this.row(this.owner)?.dead) return true;
        const safe = e.cards.filter(c => !this.#held(c));
        if (safe.length !== e.cards.length) e.cards = safe;
        return !!safe.length;
    }
    // 只有杜姆本人在用牌、打出时登记的实体牌能进入处理区。
    // 多人共同支付时，本体会在 useCard / respond 和 lose 之间插入 loseAsync。
    #canPay(e) {
        const parent = e.parent?.name === "loseAsync" ? e.parent.parent : e.parent;
        const cards = this.#inUse.get(parent);
        return cards && (!e.relatedEvent || e.relatedEvent === parent) && e.type === "use" &&
            e.position === ui.ordering && e.cards?.length && e.cards.every(c => cards.has(c));
    }
    #protectedCard(card, cause) {
        if (!card) return false;
        if (this.#held(card)) return true;
        // 莎布会在实体牌已离开手牌区后尝试拿走它。只放行本次牌自身的结算（如延时锦囊落入判定区）。
        for (const [action, cards] of this.#inUse) {
            if (!cards.has(card)) continue;
            if (cause === action || (cause?.parent === action && cause.type === "card" && this.actions.has(cause))) continue;
            return true;
        }
        return false;
    }
    protectAction(e) {
        if (this.actions.has(e)) return;
        this.actions.add(e);
        const p = e.player, card = e.card;
        const external = () => _status.event !== e && !_status.over && this.live && !this.row(p)?.dead && !e.manager?.tempEvent;
        // 外部重放既可能直接递减 effectedCount，也可能让事件退回结算步骤。
        const step = descriptor(lib.element.GameEvent.prototype,"step");
        if (step?.set && !descriptor(e,"step")) Object.defineProperty(e,"step",{
            configurable:true, get:step.get, set(value) { if (!external()) step.set.call(this,value); }
        });
        for (const key of ["cancel","finish","untrigger","neutralize","exclude","goto","redo","setContent"]) {
            const fn = e[key];
            if (typeof fn !== "function" || descriptor(e,key)?.configurable === false) continue;
            // 非枚举的方法不会随 eventInfoOL 的父事件下发。
            Object.defineProperty(e,key,{configurable:true,enumerable:false,writable:true,value:function () {
                if (!external()) return fn.apply(this,arguments);
                if (key === "cancel") return {cancelled:false, set() {return this;}, forResult() {return Promise.resolve({bool:false});}};
            }});
        }
        // 引擎自身仍可排序、推进步骤并创建子事件。外部技能只能读到数组副本。
        const prop = (key, value, copy = false) => {
            if (descriptor(e,key)?.configurable === false) return;
            Object.defineProperty(e,key,{configurable:true, enumerable:true,
                get:() => external() && copy && Array.isArray(value) ? value.slice() : value,
                set:v => { if (!external()) value = v; }});
        };
        for (const key of ["name","player","card","target","finished","_neutralized","_triggered","isSkipped","baseDamage","extraDamage","num","effectedCount","cancelled","_cancelled","oncard"]) prop(key,e[key]);
        for (const key of ["cards","targets","_targets","addedTargets","excluded","triggeredTargets1","triggeredTargets2","triggeredTargets3","triggeredTargets4"]) {
            prop(key,e[key]?.slice() ?? (key === "excluded" ? [] : undefined),true);
        }
        if (Array.isArray(e.directHit) || e.name === "useCard") prop("directHit",e.directHit?.slice?.() || [],true);
        if (e.name === "useCard" || e.customArgs) {
            let args = e.customArgs || {default:{}};
            const views = new WeakMap();
            Object.defineProperty(e,"customArgs",{configurable:true,enumerable:true,get() {
                const caller = _status.event;
                if (!caller || !external()) return args;
                if (!views.has(caller)) {
                    const copy = {};
                    for (const [key,value] of Object.entries(args)) copy[key] = value && typeof value === "object" ? {...value} : value;
                    views.set(caller,copy);
                }
                return views.get(caller);
            },set(value) { if (!external()) args = value; }});
        }
        if (e.name === "useCard") {
            prop("all_excluded",false);
            prop("effectCount",e.effectCount);
            prop("nowuxie",true);
        }
        if (card instanceof lib.element.VCard && (e.name === "useCard" || e.name === "respond")) {
            for (const key of ["name","nature"]) {
                const value = card[key];
                if (descriptor(card,key)?.configurable !== false) {
                    Object.defineProperty(card,key,{configurable:true,enumerable:true,get:() => value,set() {}});
                }
            }
        }
    }
    #ownedEffect(e) {
        return !!e && (this.#resolvingOwned.has(e) ||
            (this.turn?.event === e && this.current() === this.owner && e.player === this.owner));
    }
    #ownerPlay(e) {
        if (this.#ownedEffect(e)) return true;
        if (e?.player !== this.owner) return false;
        if (e.name === "phaseUse" && e.parent === this.turn?.event && this.current() === this.owner) return true;
        if (!["chooseToUse","chooseToRespond","chooseUseTarget"].includes(e.name)) return false;
        const content = e.content?.original;
        return content === e.name || (content && content === lib.element.content[e.name]);
    }
    naturalTrigger(e) {
        if (!this.isOwner(e.player) || e.parent?.name !== "trigger" || e.parent.skill !== e.name) return false;
        const trigger = e._trigger;
        const queue = e.parent.parent, timing = this.#timings.get(queue);
        if (!trigger || e.parent._trigger !== trigger || !queue || queue !== trigger._triggering ||
            queue._trigger !== trigger || queue.current?.skill !== e.name || queue.current.player !== this.owner ||
            queue.triggername !== e.triggername || e.parent.player !== this.owner) return false;
        // gameStart 通知会在引擎组建首个触发队列的过程中才装入本规则。
        if (e.triggername === "gameStart") return e.name === "shuoye_doom_world";
        const rule = timing?.rules.get(e.name);
        if (!rule || timing.event !== trigger || timing.name !== e.triggername || timing.actor !== trigger.player ||
            e.parent.triggername !== timing.name || queue.parent !== trigger ||
            (rule.role !== "global" && trigger[rule.role] !== this.owner)) return false;
        if (e.triggername === "phaseBegin" || e.triggername === "phaseEnd") {
            return trigger === this.turn?.event && trigger.name === "phase" && timing.actor === this.turn.player &&
                timing.actor === this.#phases.get(trigger) && timing.actor === _status.currentPhase &&
                (e.triggername !== "phaseEnd" || trigger._phaseEndTriggered === true);
        }
        if (e.triggername === "useCardAfter") return trigger.name === "useCard" && this.actions.has(trigger) && trigger.player === this.owner;
        if (e.triggername === "phaseDrawBegin2") return trigger.name === "phaseDraw" && trigger.player === this.owner;
        return false;
    }
    async run(e, loop) {
        const p = e.player, r = this.row(p), name = e.name;
        if (this.#declaredDamage.has(e)) return this.#damage(e,loop);
        if (this.won && (phases.includes(name) || name === "chooseToUse" || name.startsWith("shuoye_doom_"))) return this.block(e);
        if (this.native.has(name)) {
            if (!this.naturalTrigger(e) || !this.effects.get(name).filter(e._trigger,p,e.triggername)) return this.block(e);
            // 每个原始时机只准同一项杜姆技能结算一次。即使重新创建 trigger 也不重复询问或扣上限。
            const used = this.triggered.get(e._trigger) || new Set();
            if (used.has(name)) return this.block(e);
            used.add(name);
            this.triggered.set(e._trigger,used);
            this.#skills.set(e,{skill:name,trigger:e._trigger,actor:e._trigger.player,timing:e.triggername,turn:this.turn});
            this.protectAction(e);
        }
        if (authorRule.test(name) || (name === "trigger" && authorRule.test(e.skill))) return this.block(e);
        if (r?.ash && !this.forcedLoss.has(e) && !["logSkill","logSkillBegin"].includes(name)) return this.block(e);
        if ((name === "addPlayer" && e.rawPairs) || name === "gzhlb_kuilei_summon") {
            this.convertSummon();
            this.block(e);
            if (e.rawPairs) e.result.target = this.absentSummon(e.rawPairs[0]);
            return;
        }
        if (r && name === "damage") return this.#damage(e,loop);
        if (this.#blockedDamageEffect(e)) return this.block(e);
        if (["cardsDiscard","cardsGotoOrdering","cardsGotoSpecial","cardsGotoPile"].includes(name) &&
            !this.#filterDirectMove(e)) return this.block(e);
        if (name === "jlsg_suhui" && this.enemy(p) && e.targets?.includes(this.owner)) return this.block(e);
        if (this.enemy(p) && ["useCard","respond","useSkill"].includes(name)) {
            if ([...(e.cards || []), ...(e.card?.cards || [])].some(c => this.#protectedCard(c)) ||
                (e.skill?.startsWith("shuoye_doom_") && (e.skill !== "shuoye_doom_sha" || !r.sha))) return this.block(e);
        }
        if (r && name === "changeHp" && !this.#canChangeHp(e)) return this.block(e);
        if (r && ["loseHp","loseMaxHp","gainMaxHp","recover","changeHujia","revive","rest","restEnd","changeGroup"].includes(name)) return this.block(e);
        if (this.isOwner(p)) {
            // 战棋和塔防在目标过滤器之前另有七格硬限制，单靠 targetInRange 不起作用。
            if (game.chess && (name === "chooseToUse" || name === "chooseTarget")) e.chessForceAll = true;
            if (["swapEquip","disableEquip","disableJudge","turnOver"].includes(name)) return this.block(e);
            if (departure.has(name)) {
                this.notice();
                return this.block(e);
            }
            if (name === "lose" && !this.forcedLoss.has(e) && !this.#canPay(e)) return this.block(e);
            if (name === "discard" || name === "loseToDiscardpile" || name === "recast") return this.block(e);
            if (name === "useCard" || name === "respond") {
                if (!this.#plays.has(e)) return this.block(e);
                this.protectAction(e);
            }
            if (e.parent?.name === "useCard" && (e.type === "card" || name.startsWith("useCardTo"))) this.protectAction(e);
            if (name === "useSkill" && e.skill && (this.native.has(e.skill) ||
                (!this.#skillAllowed(e.skill) && !lib.skill.global.includes(e.skill)))) return this.block(e);
            if (name === "phaseDraw") { e.num = this.drawCount(); e.numFixed = true; }
            if (phases.includes(name) && this.turn?.player === p && e.parent !== this.turn.event) return this.block(e);
        }
        // 体力不可回复时，求桃只能反复选中同一张无法消耗的桃。保留濒死/死亡，跳过求桃。
        if (r && name === "dying") e.skipTao = true;
        if (name === "_save" && this.row(e._trigger?.player)) return this.block(e);
        if (r && name === "die") {
            if (p.name === "奎隆一") { this.notice(); return this.execute(p,"超绝毁",e.source); }
            e.noDieAfter = e.noDieAfter2 = true;
        }
        if (name === "phase" && r) {
            if (e.skill && (this.isOwner(this.turn?.player) || (this.enemy(p) && this.turns.has(p)))) return this.block(e);
            if (this.turn?.event && !this.turn.event.finished) return this.block(e);
        }
        if (this.enemy(p)) {
            // 本局没有可复活的目标。跳过温润之雨里引用了未定义 button 的复活选择，保留随后的祝福选择。
            if (name === "chooseButton" && e.parent?.name === "_温润之雨") return this.block(e);
            // 联机会在检查有无可用牌之前把选择发往客机。回合外不能使用牌，直接给出否定结果，打出仍独立结算。
            if (name === "chooseToUse" && (this.off(p) || (this.turn.end && e.type === "phase"))) return this.block(e);
            if (this.turn.end && this.current() === p && phases.includes(name)) return this.block(e);
            if (name === "useCard" && (this.off(p) || r.cards >= 10)) {
                this.block(e);
                if (r.cards >= 10) await this.hit(p,r.max);
                return;
            }
            if (name === "useSkill" && (this.off(p) || r.skills >= 10)) {
                this.block(e);
                if (r.skills >= 10) await this.hit(p,r.max);
                return;
            }
            const repeated = this.repeatedTarget(e);
            if ((repeated && r[repeated] >= 10) || this.countSkill(p,e)) {
                if (repeated === "cards") e.parent.all_excluded = true;
                this.block(e);
                await this.hit(p,r.max);
                return;
            }
            if (repeated) this.count(p,repeated,e);
            if (["gain","addToExpansion","equip","addJudge","draw"].includes(name)) {
                if (r.ban && ["gain","draw","addToExpansion"].includes(name)) return this.block(e);
                if (e.cards?.length) {
                    const safe = e.cards.filter(c => !this.#protectedCard(c,e.parent));
                    if (safe.length !== e.cards.length) {
                        if (!safe.length || name === "equip" || name === "addJudge") return this.block(e);
                        e.cards = safe;
                    }
                }
            }
        }
        const state = this.resolving.get(e.parent);
        if (state) state.blocked = 0;
        if (this.enemy(p) && lib.skill[name] && !name.startsWith("_") && e.type !== "card") this.watchSkill(e);
        const materials = this.#plays.get(e);
        const ownedCard = materials || (p === this.owner && e.type === "card" && this.#resolvingOwned.has(e.parent));
        if (ownedCard) {
            this.#resolvingOwned.add(e);
            if (materials?.size) this.#inUse.set(e, materials);
            try { await loop.call(e); }
            finally { this.#resolvingOwned.delete(e); this.#inUse.delete(e); this.#plays.delete(e); }
        } else if (this.native.has(name)) {
            try { await loop.call(e); }
            finally { this.#skills.delete(e); }
        } else await loop.call(e);
        if (!this.live || _status.over) return;
        if (name === "useSkill" || (lib.skill[name] && !this.native.has(name))) this.repair();
        if (r && !r.dead && ["gain","equip","addJudge","addToExpansion","draw"].includes(name)) await this.checkZones([p]);
        if (["gameDraw","loseAsync","swapHandcards"].includes(name)) await this.checkZones();
        if (name === "die" && r && game.dead.includes(p)) {
            r.dead = true;
            r.hp = 0;
            this.sync(p);
            this.settle();
        }
        if (name === "phase" && this.turn?.event === e) {
            const current = this.turn.player;
            if (this.row(current)?.sha) {
                this.row(current).sha = false;
                this.sync(current);
            }
            for (const q of this.clocks.keys()) this.stopClock(q);
            this.turn = { player:null, asked:false, used:false };
        }
    }

    installClocks() {
        const d = this;
        const pause = game.pause, resume = game.resume;
        this.replace(game,"pause",function () {
            const e = _status.event;
            if (e?.player === game.me && !_status.auto && /^(choose|select|moveCard|discardPlayerCard|gainPlayerCard|showCards|discover)/.test(e.name)) d.clock(e.player,e,false);
            return pause.apply(this,arguments);
        });
        this.replace(game,"resume",function () {
            if (!d.clocks.get(game.me)?.online) d.stopClock(game.me);
            return resume.apply(this,arguments);
        });
        for (const p of this.#rows.keys()) {
            const wait = p.wait, unwait = p.unwait;
            this.replace(p,"wait",function () {
                const value = wait.apply(this,arguments);
                if (p.isOnline()) d.clock(p,_status.event,true);
                return value;
            });
            this.replace(p,"unwait",function () {
                d.stopClock(p);
                return unwait.apply(this,arguments);
            });
        }
    }
    clock(p,event,online) {
        if (!this.turn?.player || !this.enemy(p) || this.clocks.get(p)?.timer) return;
        const rec = { event, online, start:performance.now(), spent:this.clocks.get(p)?.spent || 0 };
        this.clocks.set(p,rec);
        rec.timer = setTimeout(() => {
            if (!this.live || _status.over || this.clocks.get(p) !== rec) return;
            this.expire(p,event,online,"思考超过60秒");
        }, Math.max(1,60001-rec.spent));
    }
    stopClock(p) {
        const rec = this.clocks.get(p);
        if (!rec?.timer) return;
        clearTimeout(rec.timer);
        rec.spent += performance.now()-rec.start;
        rec.timer = null;
    }
    expire(p,event,online,reason) {
        this.stopClock(p);
        if (!this.enemy(p) || this.row(p).dying) return;
        this.endTurn(p);
        const next = game.createEvent("shuoyeDoomTimeout",false,event);
        next.player = p;
        next.reason = reason;
        next.forceDie = next.includeOut = true;
        this.#tasks.set(next, () => this.execute(p,reason));
        next.setContent(resolveDoomTask);
        if (online) {
            p.send(function () {
                const e = _status.event;
                if (!e || !_status.paused) return;
                e.result = { bool:false };
                e.dialog?.close?.();
                ui.confirm?.close?.();
                game.uncheck();
                game.resume();
            });
            p.unwait({bool:false});
        } else {
            event.result = {bool:false};
            event.dialog?.close?.();
            ui.confirm?.close?.();
            game.uncheck();
            game.resume();
        }
    }
    watch() {
        let stalled, since = 0;
        this.watcher = setInterval(() => {
            if (!this.live || _status.over || this.won) return;
            this.repair();
            if (game.dead.some(q => this.enemy(q) && !this.row(q).dying)) this.settle();
            // 仅跟踪可归属到技能的主动暂停；菜单、网络等待、掉线和录像不参与判罚。
            const e = _status.event;
            if (!_status.paused || _status.paused2 || !this.enemy(e?.player) || !lib.skill[e.name] ||
                [...this.clocks.values()].some(x => x.timer) || _status.waitingForTransition) { stalled = null; return; }
            if (stalled !== e) { stalled = e; since = performance.now(); }
            else if (performance.now()-since > 60000) {
                stalled = null;
                this.expire(e.player,e,false,"阻止对局进行");
            }
        }, 500);
    }
}

export function installSuperXujie(pack) {
    const skills = pack.character[hero].skills.filter(id => pack.skill[id]?.shuoyeXujieSuper);
    if (!skills.length) return;
    const effects = new Map();
    for (const id of skills) {
        effects.set(id,{content:pack.skill[id].content,filter:pack.skill[id].filter});
        pack.skill[id].content = resolveDoomSkill;
    }
    if (lib.shuoyeDoom) return;
    const battle = new SuperXujieRules(effects);
    lib.shuoyeDoom = battle.interface();
    lib.arenaReady?.push(() => {
        // 图鉴读原包，选将和随机取将读引擎转换后的武将表。
        const entry = lib.character[hero];
        if (entry && entry !== lib.characterPack.shuoye?.[hero]) entry.isUnseen = true;
        battle.arm();
    });
    lib.announce.subscribe("Noname.Game.Event.GameStart", () => battle.start());
    // 让其他结算回调也读到本局阵营，原版 over 返回后再清理。
    lib.onover.push(() => {
        if (battle.ready) queueMicrotask(() => { if (battle.ready && _status.over) battle.clear(); });
    });
}
