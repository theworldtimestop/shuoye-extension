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
    if (actor.isDead() && actor.dataset.shuoyeMbDust) flags.shuoye_mb_dust = true;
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
          if (skill === "shuoye_mb_dust") {
            lib.shuoyeMB?.fadeTitanDead?.(actor);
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
// get.eventInfoOL 会枚举父事件和它的 _trigger。用牌动画依赖房主的局部变量，
// 客机只需牌、角色、目标等数据。保留原函数和调用方式，仅在询问期间暂时不枚举它们。
export function keepAnimationsLocal(use) {
  if (!_status.connectMode || game.online || use?.name !== "useCard") return;
  const hidden = [];
  for (const key of ["_playCardAnimation", "_playThrowAnimation", "_playTargetAnimation", "_playUseCardAnimation"]) {
    const field = Object.getOwnPropertyDescriptor(use, key);
    if (!field?.enumerable || !field.configurable || typeof field.value !== "function") continue;
    Object.defineProperty(use, key, { enumerable: false });
    hidden.push(key);
  }
  return () => {
    for (const key of hidden) {
      if (Object.getOwnPropertyDescriptor(use, key)?.configurable) Object.defineProperty(use, key, { enumerable: true });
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
function request(e, actor, owner, resolve) {
  if (!owner.isOnline() || lib.node?.torespond?.[owner.playerid]) {
    e.result = "ai";
    resolve?.("ai");
    return e;
  }
  const restore = keepAnimationsLocal(e.parent?.name === "useCard" ? e.parent : e.parent?._trigger);
  try {
    owner.send(function (actor, name, args, sets, parent, state) {
      if (lib.shuoyeMB?.askAs) lib.shuoyeMB.askAs(actor, name, args, sets, parent, state);else game.send("result", "ai");
    }, actor, e.name, e._args || [], e._set || [], get.stringifiedResult(e.parent), get.skillState(actor));
  } finally {
    restore?.();
  }
  owner.wait(result => {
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
