import { game, get, lib, ui, _status } from "noname";

// 仅给实际由本机负责的电脑和托管座位评分。人类代操、灵魂附身、在线客机走引擎原流程。
export function automated(p) {
  return !!p && !game.online && !p.isMine() && !p.isOnline() && !p._trueMe &&
    !p.isUnderControl() && !p.isMad() && (p !== game.me || !!_status.auto) &&
    (!p.ws || p.isAuto || p.isOffline());
}

// 原有的联机回退评分只读引擎全局。局势计算只保留在本地，不进入 _args、_set 或父事件的枚举字段。
export function advise(next, rate, fallback) {
  if (next._set?.some(([key]) => key === "ai")) return next;
  if (fallback) next.set("ai", fallback);
  if (!automated(next.player) || fallback && next.ai !== fallback) return next;
  const base = next.ai;
  Object.defineProperty(next, "ai", {
    configurable: true, writable: true, enumerable: false,
    value(...args) {
      if (!automated(next.player)) return base?.apply(this, args) ?? next.choice ?? 0;
      return rate(...args);
    }
  });
  return next;
}

const attitude = (p, t) => t === p ? 6 : get.attitude(p, t);
const life = t => t.hp + (t.hujia || 0);
const hand = t => t.countCards("h");
const danger = t => (t === game.zhu ? 2 : 0) + Math.min(6, hand(t)) * .3 + t.countCards("e") * .45;
const special = name => /^shuoye_mb_(boss_)?(blade|armor|glove)$/.test(name);
const addsSkip = t => !t.hasSkill("shuoye_mb_skip") && !lib.shuoyeWj?.hasInnateXujie(t);
// 已经翻至背面的虚界持有者仍可行动。时间停滞是单独的代价，只有本体虚界技豁免。
const canTakeExtraTurn = t => (!t.isTurnedOver() || lib.shuoyeWj?.isXujie(t)) &&
  (!t.hasSkill("shuoye_mb_skip") || lib.shuoyeWj?.hasInnateXujie(t));
const has = (p, name) => p.countCards("h", { name }) > 0;
const rescueCard = (p, t, c) => get.name(c, p) === "tao" || t === p && get.name(c, p) === "jiu";
const hostileCard = card => !!card && (get.tag(card, "damage") ||
  ["guohe", "shunshou", "lebu", "bingliang", "zhujinqiyuan"].includes(card.name));
const supportCard = card => !!card && ["tao", "taoyuan", "wuzhong", "zengbin", "wugu"].includes(card.name);

// 费用以己方可见信息为准。保留专属装备、桃和最后一张防守牌，濒死、决胜时才放宽。
function price(p, c) {
  const name = get.name(c, p);
  if (special(c.name)) return c.name.endsWith("_glove") ? 38 : 30;
  let cost = get.value(c, p);
  if (name === "tao") cost = Math.max(12, cost);
  if (name === "jiu" && p.hp <= 1) cost = Math.max(11, cost);
  if (name === "shan" && p.countCards("h", {name}) === 1) cost = Math.max(life(p) <= 2 ? 10 : 7.6, cost);
  if (name === "wuxie" && p.countCards("h", {name}) === 1) cost = Math.max(7.8, cost);
  if (get.position(c) === "e" && cost > 0) cost += 1;
  return cost;
}

export function recovery(p, c) {
  if (!c || p.getEquip(c.name) || has(p, c.name) || !p.canEquip(c, true)) return 0;
  if (c.name === "shuoye_mb_glove") return 14 + (c.storage?.mbStones || 0);
  if (c.name === "shuoye_mb_armor") return life(p) <= 2 ? 10 : 6;
  return has(p, "sha") ? 9 : 6;
}

function rewriteValue(p, t, paid = []) {
  const a = attitude(p, t);
  if (a < 0) {
    // 决定是否查看时只数公开的装备，不读他人手牌。
    const count = t.countCards("e", c => !c.name.startsWith("shuoye_mb_boss_") && get.type(c, null, false) === "equip");
    return count ? 5.7 + Math.min(count, 3) * 1.5 : 0;
  }
  if (a <= 0) return 0;
  if (t.countCards("j", c => ["lebu", "bingliang", "shandian"].includes(c.viewAs || c.name))) return 9;
  // 至少留一张适合改名的牌，不把仅有的素材先拿去付费。
  if (t === p && lib.inpile.includes("wuzhong") && p.getCards("h").some(c => !paid.includes(c) && rewriteCard(p, t, c) > 0)) return 7.4;
  return 0;
}

function powerValue(p, t) {
  if (attitude(p, t) >= 0 || get.damageEffect(t, p, p) <= 0) return 0;
  return (life(t) <= 1 ? 13 : life(t) === 2 ? 8.1 : 6.5) + danger(t) * .14;
}
// 发动和选人使用相同的判断。已有时间停滞不会叠加，自救也只算自己一次。
function healValue(p, t) {
  if (!t.isIn() || !t.isDamaged() || t.hp <= 0 || attitude(p, t) <= 0) return -1;
  const self = p === t;
  const skips = Number(addsSkip(p)) + Number(!self && addsSkip(t));
  const missing = t.maxHp - t.hp;
  const need = t.hp === 1 ? 15 : t.hp === 2 ? 12.5 : t.hp * 2 <= t.maxHp ? 10.5 : missing >= 2 ? 9 : 7;
  let value = need + (self ? .7 : t === game.zhu ? .5 : 0) - skips * (t.hp <= 2 ? 1 : 1.7);
  // 有桃仍可用便宜牌回血，但不把自己的桃或低血量时最后一张闪当作回血费用。
  if (self && has(p, "tao")) value = Math.min(9.8, value - (missing === 1 && skips ? 2 : 0));
  return value;
}
function swapPair(p, foes) {
  const far = foes.find(t => !p.inRange(t));
  if (!far || !has(p, "sha")) return [];
  // 把远处敌人换到一名队友的近位，避免随意交换两个无关角色。
  const near = game.players.find(t => t !== p && t.isIn() && attitude(p, t) > 0 && p.inRange(t));
  return near ? [far, near] : [];
}
export function spaceMove(p, movable) {
  return p.canMoveCard(true, false, movable) ? 1 : 0;
}

function benefits(p, opts, movable, canControl) {
  const scores = {};
  const alive = game.players.filter(t => t.isIn());
  const foes = alive.filter(t => attitude(p, t) < 0);
  if (opts.includes(8) && foes.length) {
    // 先结算所有敌人的绝毁死亡。能清场时可以承受致命代价，阵营不明时保守处理。
    const clear = foes.length <= Math.ceil(alive.length / 2) && alive.every(t => attitude(p, t) !== 0);
    if (clear) return { 8: 40 };
    const left = p.hp - lib.shuoyeMB.snapCost(p);
    // 无法清场时保留其他宝石的候选，不能指望尚未结算的回血来支付致命代价。
    if (left > 0) scores[8] = left === 1 ? 11 : 18;
  }
  const best = fn => Math.max(0, ...alive.map(fn));
  for (const i of opts) {
    switch (i) {
      case 0: scores[i] = best(t => powerValue(p, t)); break;
      case 1:
        scores[i] = spaceMove(p, movable) ? 7.5 : swapPair(p, foes).length ? 5.4 : 0;
        break;
      case 2: scores[i] = best(t => rewriteValue(p, t)); break;
      case 3: scores[i] = best(t => healValue(p, t)); break;
      case 4:
        scores[i] = foes.some(t => life(t) <= 1) ? 9.4 : foes.length ? 7.1 : lib.inpile.includes("wuzhong") ? 6 : 0;
        break;
      case 5:
        scores[i] = foes.some(t => !t.hasSkill("shuoye_mb_return") && hand(t)) ? 6.6 : 0;
        break;
      case 6:
        scores[i] = game.dead.some(t => !t.isOut() && !t.dataset.shuoyeMbDust && attitude(p, t) > 0) ? 14 : 0;
        break;
      case 7:
        // 优先自己获得额外回合，不把电脑按原阵营行动的敌人送入额外回合。
        scores[i] = alive.some(t => attitude(p, t) > 0 && canControl(t, p) && canTakeExtraTurn(t)) ? 10 : 0;
        break;
      case 8: scores[i] ??= 0; break;
    }
  }
  return scores;
}

function paymentCosts(p, skill) {
  const cost = new Map();
  const reserve = new Set();
  for (const c of p.getCards("he")) {
    // 与玩家选牌共用过滤条件。无限手套不能支付自身，天力回收仍按天力的规则。
    if (!lib.skill[skill].filterCard(c, p)) continue;
    const name = get.name(c, p);
    let value = price(p, c);
    // 多选时单独保留一张闪、无懈，不能把两张都当作多余牌。
    if ((name === "shan" || name === "wuxie") && !reserve.has(name)) {
      reserve.add(name);
      value = Math.max(value, life(p) <= 2 ? 10 : 7.8);
    }
    cost.set(c, value);
  }
  const sorted = [...cost.keys()].sort((a, b) => cost.get(a) - cost.get(b));
  return { cost, sorted, prices: sorted.map(c => cost.get(c)) };
}

// 两个按钮在同一个 chooseToUse 里会分别询问 order、check 和 result，不能共用一次选牌决定。
const decisions = new WeakMap(), recoveries = new WeakMap();
export function recoveryPlan(p, salvage, skill) {
  const e = _status.event;
  const cacheable = e?.name === "chooseToUse" && e.player === p;
  if (cacheable && recoveries.has(e)) return recoveries.get(e);
  const { cost, prices } = paymentCosts(p, skill);
  const value = !_status.over && prices.length >= 2 ? Math.max(0, ...salvage().map(c => recovery(p, c))) : 0;
  const worth = value > 0 && prices[1] < 12 && prices[0] + prices[1] < value + 4;
  const decision = { cost, count: worth ? 2 : 0, order: !worth ? 0 : value >= 9 ? 9 : 5.5 };
  if (cacheable) recoveries.set(e, decision);
  return decision;
}

export function plan(p, menu, movable, canControl, stoneBits, skill) {
  const e = _status.event;
  const cacheable = e?.name === "chooseToUse" && e.player === p;
  if (cacheable && decisions.has(e)) return decisions.get(e);
  const { opts, cap } = menu(p);
  if (_status.over || game.players.length < 2) return { count: 0, scores: {}, order: 0 };
  const scores = benefits(p, opts, movable, canControl);
  const { cost, sorted, prices } = paymentCosts(p, skill);
  // 响指改变体力和存活人数，时间回血可能跳过灵魂的额外回合，先结算一项再重评。
  const separate = scores[8] || scores[3] && scores[7] && addsSkip(p);
  const max = stoneBits && !separate ? cap : Math.min(cap, 1);
  let count = Math.min(max, prices.length), top = 0;
  const considerReality = scores[2] > 0;
  while (count > 0) {
    if (considerReality) scores[2] = realityAfter(p, sorted.slice(0, count));
    // 阳间模式每颗只为最高收益的一项备牌，避免同时为回复和复活或两项灵魂效果付费。
    const best = new Map();
    for (const i of opts) {
      const key = stoneBits?.[i] ?? i;
      best.set(key, Math.max(best.get(key) || 0, scores[i] || 0));
    }
    const values = [...best.values()].sort((a, b) => b - a);
    top = values[0];
    // 逐步减少支付张数，直到每一项都值得其费用。多选时给后续防守预留余量。
    if (prices.slice(0, count).every((v, i) => values[i] > 0 && v + i * .6 < values[i])) break;
    count--;
  }
  const order = !count ? 0 : top >= 13 ? 16 : top >= 8 ? 8 : 5.7;
  const decision = { scores, count, cost, order };
  if (cacheable) decisions.set(e, decision);
  return decision;
}

export function realityAfter(p, paid = []) {
  return Math.max(0, ...game.players.filter(t => t.isIn()).map(t => rewriteValue(p, t, paid)));
}

export function payment(plan, card) {
  return ui.selected.cards.length < plan.count && plan.cost.has(card) ? 50 - plan.cost.get(card) : -1;
}

function cardTarget(p, t, card) {
  const a = attitude(p, t);
  if (supportCard(card)) {
    if (a <= 0 || ["tao", "taoyuan"].includes(card.name) && !t.isDamaged()) return -1;
    return 2 + (t.isDamaged() ? 3 / Math.max(1, t.hp) : 0) + (t === p ? 1 : 0);
  }
  if (a >= 0) return -1;
  if (["shunshou", "guohe", "zhujinqiyuan"].includes(card?.name) && !t.countCards("he")) return -1;
  return 2 + danger(t) + (life(t) <= 1 ? 6 : life(t) <= 2 ? 2 : 0);
}

// 只对引擎提供的候选项评分，不裁剪玩家能选的人数和目标。
export function target(p, i, t, card) {
  const a = attitude(p, t);
  switch (i) {
    case 0: return powerValue(p, t);
    case 1: {
      const pair = swapPair(p, game.players.filter(x => x.isIn() && attitude(p, x) < 0));
      return pair.includes(t) ? 5 : t === p ? -2 : -1;
    }
    case 2: return rewriteValue(p, t);
    case 3: return healValue(p, t);
    case 4: return t === p ? 10 : a > 0 ? 2 : -1;
    case 5: return a < 0 && !t.hasSkill("shuoye_mb_return") ? danger(t) + hand(t) + 1 : -1;
    case 6: return a > 0 ? a + (t === game.zhu ? 8 : 0) + Math.min(5, t.maxHp) : -1;
    case 7: return a > 0 && canTakeExtraTurn(t) ? (t === p ? 15 : 2 + hand(t)) : -1;
    case 8: return a < 0 ? 2 + danger(t) + Math.min(8, life(t)) * .5 : -1;
    default: return cardTarget(p, t, card);
  }
}

export function nameChoice(p, i, list, target, cards) {
  const pick = (...names) => names.find(n => list.includes(n));
  if (i === 2) {
    if (attitude(p, target) < 0) return pick("du", "shan");
    if (target.isDamaged() && cards.some(c => get.position(c) === "h")) return pick("tao", "wuzhong");
    return pick("wuzhong", "tao", "sha");
  }
  if (i === 12) return p.isDamaged() ? pick("tao", "wuzhong") : pick("wuzhong", "tao");
  const enemies = game.players.filter(t => t.isIn() && attitude(p, t) < 0);
  if (p.hp <= 1 && p.isDamaged()) return pick("tao", "wuzhong");
  if (!enemies.length || hand(p) < 2 && !enemies.some(t => life(t) <= 1)) return pick("wuzhong", "tao");
  if (p.getEquip("shuoye_mb_blade") || p.getEquip("shuoye_mb_boss_blade")) return pick("sha", "juedou", "wuzhong");
  return pick("juedou", "sha", "wuzhong");
}
export function rewriteCard(p, t, c) {
  const pos = get.position(c);
  if (attitude(p, t) < 0) {
    if (pos === "e" && get.type(c, null, false) === "equip") return 6;
    if (pos === "h" && lib.inpile.includes("du") && c.name !== "du") return 4;
    return -1;
  }
  if (pos === "j" && ["lebu", "bingliang", "shandian"].includes(c.viewAs || c.name)) return 8;
  if (t !== p || pos !== "h" || special(c.name) || ["wuzhong", "tao", "wuxie", "shan"].includes(c.name)) return -1;
  return get.value(c, t) < 6 ? 2 : -1;
}

// 摸牌和获得对友方做加法，弃置则相反。
export function timeSign(p, e) {
  return (attitude(p, e.player) > 0) !== (e.name === "lose") ? 0 : 1;
}
function reactionValue(p, i, e, limited) {
  const t = i === 11 ? (e.target || e.targets[0]) : e.player;
  const a = attitude(p, t);
  const lethal = e.num >= life(t);
  switch (i) {
    case 9: return a < 0 && !lethal ? (e.num + 1 >= life(t) ? 11 : limited ? 4.6 : 6.6) : 0;
    case 10: return e.num >= life(p) ? 14 : life(p) <= 2 ? 9 : limited ? 5.4 : 7;
    case 11:
      if (a >= 0 || !t.countCards("he")) return 0;
      // 阳间模式只和力量的其他用途比较，优先保留斩杀所需的加伤。
      if (limited) return t.countCards("e") && life(t) > 2 ? 5.8 : 0;
      return t.countCards("e") ? 6.3 : 4.9;
    case 12: {
      const use = e.name === "useCard" ? e : e.getParent("useCard", true);
      if (!use || !hostileCard(e.card) || use.targets?.some(x => attitude(p, x) <= 0)) return 0;
      return life(p) <= 1 ? 12 : 7.4;
    }
    case 13:
      if (!a) return 0;
      if (e.name === "lose" && a > 0 && e.cards.some(c => special(c.name))) return 9;
      // 每轮只有一次时间效果时，不为普通摸弃牌放弃回血、救援和复活。
      if (limited) return 0;
      if (e.name === "lose" && a < 0 && !t.countCards("he", c => !e.cards.includes(c) && lib.filter.cardDiscardable(c, t, "shuoye_mb_react"))) return 0;
      return 4.5;
    case 14: {
      if (!hostileCard(e.card) && !supportCard(e.card) || get.info(e.card)?.singleCard) return 0;
      if (get.tag(e.card, "damage") && t.hasSkill("shuoye_mb_return")) return 0;
      const old = e.targets || [];
      let change = 0;
      for (const x of game.players) {
        if (!x.isIn()) continue;
        const beneficial = cardTarget(p, x, e.card) > 0;
        if (beneficial && !old.includes(x)) change++;
        if (!beneficial && old.includes(x) && attitude(p, x)) change++;
      }
      if (!change || !game.players.some(x => x.isIn() && cardTarget(p, x, e.card) > 0)) return 0;
      return change >= 2 ? 9.6 : limited ? 5 : 6.3;
    }
    case 15: {
      if (a <= 0 || t.hp > 0) return 0;
      // 自救时保命优先，普通装备也可救急。负体力时须有继续救回的手段。
      if (t.hp < 0 && p.countCards("h", c => rescueCard(p, t, c)) < -t.hp) return 0;
      return t === p ? 40 : 15;
    }
    default: return 0;
  }
}
export function react(p, i, e, limited) {
  let value;
  return c => {
    value ??= reactionValue(p, i, e, limited);
    if (i === 15 && e.player.hp < 0 && rescueCard(p, e.player, c)) return -1;
    return value > 0 ? value - price(p, c) : -1;
  };
}
export function armor(p, e, c) {
  return (e.num >= life(p) ? 15 : life(p) <= 2 ? 10 : 8) - price(p, c);
}
