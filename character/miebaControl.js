import { lib, game, get, _status } from "noname";

// 单机沿用引擎的 autoswap。联机只转交受控角色当前的一次选择，
// 保持 playerid、ws、房间座次和其他玩家的请求不变。
const decisions = ["chooseToUse", "chooseToRespond", "chooseToDiscard", "chooseButton", "chooseCard", "chooseTarget", "chooseCardTarget", "chooseControl", "chooseBool", "choosePlayerCard", "discardPlayerCard", "gainPlayerCard", "chooseToMove", "chooseToGive", "chooseToGuanxing", "chooseNumbers"];
const localControl = new WeakSet();
const masters = new WeakMap();
let borrowed = null;
// reinit 会重建座位，临时标记和控制关系不能复用旧的 Player 对象。
// 发送 reinit 时才读取房主的公开状态，复活、回溯和移除标记后不会沿用旧记录。
function publicEffects() {
  const rows = {};
  for (const actor of game.players.concat(game.dead)) {
    if (!actor.playerid) continue;
    const flags = {};
    for (const skill of ["shuoye_mb_skip", "shuoye_mb_return"]) {
      if (actor.skills.includes(skill)) flags[skill] = true;
    }
    if (actor.skills.includes("shuoye_mb_control")) flags.shuoye_mb_control = (masters.get(actor) || actor).playerid;
    if (actor.tempSkills.shuoye_mb_used_yang && actor.storage.shuoye_mb_used_yang) {
      flags.shuoye_mb_used_yang = actor.storage.shuoye_mb_used_yang;
    }
    // 选替补途中旧将已经阵亡，仍是临时隐藏。重连不能提前锁死这个座位。
    const dust = actor.dataset.shuoyeMbDust;
    if (dust === "pending") flags.shuoye_mb_dust = "pending";
    else if (dust === "1" && actor.isDead()) flags.shuoye_mb_dust = true;
    for (const skill of actor.awakenedSkills) {
      if (/^shuoye_mb_(boss_)?(snap|revive)$/.test(skill)) flags[skill] = true;
    }
    if (Object.keys(flags).length) rows[actor.playerid] = flags;
  }
  return rows;
}
export function trackStatus() {
  if (!_status.connectMode || game.online || !_status.postReconnect || _status.postReconnect.shuoyeMbStatus) return;
  const item = _status.postReconnect.shuoyeMbStatus = [function (rows) {
    queueMicrotask(() => {
      for (const [id, flags] of Object.entries(rows)) {
        const actor = lib.playerOL?.[id];
        if (!actor) continue;
        for (const [skill, source] of Object.entries(flags)) {
          if (skill === "shuoye_mb_used_yang") {
            actor.tempSkills[skill] = { global: "roundStart" };
            actor.storage[skill] = source;
            continue;
          }
          if (skill === "shuoye_mb_dust") {
            lib.shuoyeMB?.fadeTitanDead?.(actor, source === "pending");
            continue;
          }
          if (/^shuoye_mb_(boss_)?(snap|revive)$/.test(skill)) {
            actor.awakenedSkills.add(skill);
            actor.storage[skill] = true;
            continue;
          }
          if (skill === "shuoye_mb_control") {
            const owner = lib.playerOL[source];
            if (!owner || (owner !== actor && lib.shuoyeWj?.isXujie(actor))) continue;
            if (owner !== actor && !actor._trueMe) actor._trueMe = owner;
          }
          if (skill === "shuoye_mb_skip" && lib.shuoyeWj?.hasInnateXujie(actor)) continue;
          actor.skills.add(skill);
          if (!actor.marks?.[skill]) actor.markSkill(skill, null, null, true);
        }
      }
    });
  }, null];
  // 仅发送读出的纯数据。取值函数只在房主本地运行。
  Object.defineProperty(item, 1, { enumerable: true, configurable: true, get: publicEffects });
}
// 代操只把选择交给客机。选人和选按钮的本地事件也会调用结果回调，
// 转发这些函数会重复结算，或因拿不到房主的局部变量而无法回包。
const hostCallbacks = new Map([
  ["chooseToUse", ["oncard", "onresult"]],
  ["chooseToRespond", ["onresult"]],
  ["chooseTarget", ["onresult"]],
  ["chooseButton", ["callback"]],
  ["chooseUseTarget", ["oncard"]],
  ["useCard", ["_playCardAnimation", "_playThrowAnimation", "_playTargetAnimation", "_playUseCardAnimation",
    "oncard", "_oncancel", "sortTarget", "_triggerTo"]]
]);
const localEntry = (keys, entry) => keys.includes(entry?.[0]) && typeof entry[1] === "function";
const localOptions = (keys, args) => args?.length === 1 && keys.some(key => typeof args[0]?.[key] === "function") &&
  get.itemtype(args[0]) == null;
const ratingFields = ["ai", "ai1", "ai2", "processAI"];
// get.eventInfoOL 还会枚举父事件和它的 _trigger。临时隐藏回调及含有回调的
// 构造参数和 set 记录，事件本身保留其他字段。房主的原函数、数组和调用方式都不变。
export function keepCallbacksLocal(...events) {
  if (!_status.connectMode || game.online) return;
  const hidden = [];
  for (const event of events) {
    const callbacks = hostCallbacks.get(event?.name);
    if (!callbacks) continue;
    const keys = [...callbacks, ...ratingFields];
    for (const key of [...keys, "_args", "_set"]) {
      const field = Object.getOwnPropertyDescriptor(event, key);
      if (!field?.enumerable || !field.configurable) continue;
      if (key === "_args") {
        if (!localOptions(keys, field.value)) continue;
      } else if (key === "_set") {
        if (!Array.isArray(field.value) || !field.value.some(entry => localEntry(keys, entry))) continue;
      } else if (typeof field.value !== "function") continue;
      Object.defineProperty(event, key, { enumerable: false });
      hidden.push([event, key]);
    }
  }
  return () => {
    for (const [event, key] of hidden) {
      if (Object.getOwnPropertyDescriptor(event, key)?.configurable) Object.defineProperty(event, key, { enumerable: true });
    }
  };
}
export function canControl(t, p) {
  return !t._trueMe && !t.hasSkill("shuoye_mb_pending") && !t.hasSkill("shuoye_mb_control") && (t === p || !lib.shuoyeWj?.isXujie(t));
}
export function beginControl(t, owner) {
  if (!t?.isIn() || !owner?.isIn() || !canControl(t, owner)) return;
  trackStatus();
  // 选自己只需开放自选目标。不要把自己的 _trueMe 指向自己，也不要切换座位。
  if (t === owner) {
    t.addSkill("shuoye_mb_control");
    return;
  }
  if (game.me === owner) localControl.add(t);
  game.broadcastAll(function (actor, master) {
    if (!actor || !master) return;
    actor._trueMe = master;
    if (actor._trueMe !== master) return;
    if (!_status.connectMode && game.me === actor && !game.notMe) {
      actor._mbNotMe = true;
      game.notMe = true;
    }
  }, t, owner);
  if (t._trueMe === owner) {
    masters.set(t, owner);
    t.addSkill("shuoye_mb_control");
  }
}
export function endControl(t) {
  localControl.delete(t);
  const master = masters.get(t);
  masters.delete(t);
  if (game.online || !master) return;
  game.broadcastAll(function (actor, owner) {
    if (!actor) return;
    lib.shuoyeMB?.returnSeat(actor);
    if (actor._mbNotMe) {
      delete actor._mbNotMe;
      game.notMe = false;
    } else if (game.me === actor && owner && (!_status.connectMode || game.onlineID === owner.playerid || actor._mbLocalSwap)) {
      game.swapPlayerAuto(owner);
    }
    delete actor._mbLocalSwap;
    if (actor._trueMe === owner) delete actor._trueMe;
  }, t, master);
}
// 仅在操作者自己的客户端切换手牌区，收到结果或回合中止都立即切回。
export function returnSeat(actor) {
  if (!borrowed || borrowed.actor !== actor) return;
  const saved = borrowed;
  borrowed = null;
  if (game.me === actor) game.swapPlayerAuto(saved.owner);
}
export function askAs(actor, name, args, sets, parent, state) {
  const owner = game.me;
  if (!actor || !owner || actor._trueMe !== owner || !decisions.includes(name) || typeof actor[name] !== "function") {
    game.send("result", "ai");
    return;
  }
  borrowed = {
    actor,
    owner
  };
  try {
    game.swapPlayerAuto(actor);
    actor.applySkills(state);
    const next = actor[name](...args);
    for (const [key, value] of sets || []) next.set(key, value);
    if (next._backupevent) next.backup(next._backupevent);
    next._modparent = parent;
    game.resume();
  } catch (error) {
    returnSeat(actor);
    game.send("result", "ai");
    console.warn("朔夜·灵魂宝石：额外回合选择交还托管", error);
  }
}
// chooseUseTarget 会把 get.effect_use 放进选人事件。它和下列原生评分函数
// 引用了模块内的 CacheContext，不能直接发送源码。客机调用自己的 get 即可。
function peerRating(value) {
  if (typeof value !== "function") return value;
  if (value === get.effect_use) return (...args) => get.effect_use(...args);
  if (value === get.effect) return (...args) => get.effect(...args);
  if (value === get.attitude) return (...args) => get.attitude(...args);
  if (value === get.order) return (...args) => get.order(...args);
  if (value === get.cacheOrder) return (...args) => get.cacheOrder(...args);
  if (value === get.cacheEffect) return (...args) => get.cacheEffect(...args);
  if (value === get.cacheEffectUse) return (...args) => get.cacheEffectUse(...args);
  return value;
}
// 客机要从参数重建当前选择，保留 filterCard、filterTarget、filterButton 等筛选条件。
function decisionArgs(e) {
  const args = (e._args || []).map(peerRating);
  const keys = hostCallbacks.get(e.name) || [];
  const sets = (e._set || []).filter(entry => !localEntry(keys, entry))
    .map(([key, value]) => [key, peerRating(value)]);
  if (localOptions([...keys, ...ratingFields], args)) {
    const options = { ...args[0] };
    for (const key of keys) if (typeof options[key] === "function") delete options[key];
    for (const key of ratingFields) if (typeof options[key] === "function") options[key] = peerRating(options[key]);
    args[0] = options;
  }
  return { args, sets };
}
function request(e, actor, owner, resolve) {
  if (!owner.isOnline() || lib.node?.torespond?.[owner.playerid]) {
    e.result = "ai";
    resolve?.("ai");
    return e;
  }
  const { args, sets } = decisionArgs(e);
  // 原生 chooseButton 在 send() 后删除 callback，假定由客机执行。
  // 代操时由房主保管，收到选择或超时托管后交还原事件，仍按原生时机调用一次。
  const buttonCallback = e.name === "chooseButton" && e.callback;
  const restore = keepCallbacksLocal(e.parent, e.parent?._trigger);
  try {
    owner.send(function (actor, name, args, sets, parent, state) {
      if (lib.shuoyeMB?.askAs) lib.shuoyeMB.askAs(actor, name, args, sets, parent, state);else game.send("result", "ai");
    }, actor, e.name, args, sets, get.stringifiedResult(e.parent), get.skillState(actor));
  } finally {
    restore?.();
  }
  owner.wait(result => {
    if (typeof buttonCallback === "function" && !e.callback) e.callback = buttonCallback;
    owner.send(function (actor) {
      lib.shuoyeMB?.returnSeat(actor);
    }, actor);
    resolve?.(result);
  });
  game.pause();
  return e;
}
export const routeSkill = {
  charlotte: true,
  silent: true,
  firstDo: true,
  priority: 120,
  trigger: {
    global: Array.from(new Set([...decisions, "chooseToCompare", "chooseButtonTarget", "chooseToPlayBeatmap"])).map(k => k + "Begin")
  },
  filter(e, p) {
    const owner = masters.get(p);
    if (game.online || !owner || p._trueMe !== owner || e.mbDelegated) return false;
    if (!_status.connectMode || localControl.has(p)) {
      // 只处理受控者及操作者之间的选择，回合结束后不在全场留下 autoswap。
      return e.player === p || (e.player === owner && game.me === p);
    }
    return e.player === p && !e._global_waiting && decisions.includes(e.name);
  },
  async content(event, trigger, player) {
    if (!_status.connectMode || localControl.has(player)) {
      if (lib.skill.autoswap.filter(trigger, trigger.player)) {
        if (trigger.player === player) player._mbLocalSwap = true;
        game.swapPlayerAuto(trigger.player);
      }
      if (!_status.connectMode || !_status.auto || trigger.player !== player) return;
      // 房主托管时沿用 AI，不能把受控角色的选择发送给其原本的操作者。
    }
    const owner = player._trueMe;
    // 只改当前事件实例；不可枚举，防止连同上级事件序列化到客机。
    Object.defineProperties(trigger, {
      mbDelegated: {
        value: true,
        configurable: true
      },
      isMine: {
        value: () => false,
        configurable: true
      },
      isOnline: {
        value: () => owner.isOnline() && !lib.node?.torespond?.[owner.playerid],
        configurable: true
      },
      send: {
        value: () => request(trigger, player, owner),
        configurable: true
      },
      sendAsync: {
        value: () => new Promise(resolve => request(trigger, player, owner, resolve)),
        configurable: true
      }
    });
  }
};
