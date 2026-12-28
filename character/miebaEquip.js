import { game, get, lib, _status } from "noname";

// 只绑定【天力】持有者装备区里的三张原牌。记录不写入 storage，不序列化 DOM、监听器或函数。
const holders = new WeakMap();
const records = new WeakMap();
const gear = /^shuoye_mb_boss_(blade|armor|glove)$/;
const hasPower = p => p?.skills?.includes("shuoye_mb_boss_tianli") ||
  p?.name1 === "shuoye_mieba_boss" || p?.name2 === "shuoye_mieba_boss" || p?.name === "shuoye_mieba_boss";
const active = p => !_status.over && !p.removed && !p.isDead() && hasPower(p);

export function bound(card, owner) {
  if (!card || !owner) return false;
  const record = records.get(card);
  if (record) return record.owner === owner && active(owner);
  if (!gear.test(card.name) || !active(owner)) return false;
  // 装备刚落位时，虚拟牌、实体牌和装备触发器还可能分属不同的引擎步骤。
  const equip = owner.getEquip(card.name);
  return !!equip && (equip === card || equip[equip.cardSymbol] === card || card.cards?.includes(equip));
}

// 【森罗万象】把 _triggered 置空，不经过 loseBefore。进入事件时先剔除受保护的牌。
// 另保留技能的 loseBefore，处理其他技能临时追加的装备。
export function protectLoss(event) {
  const player = event.player;
  if (!holders.has(player) || !event.cards?.length || !active(player)) return;
  const keep = event.cards.filter(c => !bound(c, player));
  if (keep.length === event.cards.length) return;
  event.cards = keep;
  if (!keep.length) {
    event._cancelled = true;
    event.finish();
  }
}

// 只在实体牌及其虚拟装备实例上拦截改名和重初始化。保留原有可枚举性，
// 不冻结整张牌，手套的宝石数、响指解锁和本体的卡牌同步仍可正常写入。
function pin(record, object, key, value = object[key]) {
  const prior = Object.getOwnPropertyDescriptor(object, key);
  if (prior && !prior.configurable) return;
  const read = () => value;
  Object.defineProperty(object, key, {
    configurable: true, enumerable: !!prior?.enumerable, get: read, set() {}
  });
  record.undo.push(() => {
    if (Object.getOwnPropertyDescriptor(object, key)?.get !== read) return;
    if (prior) Object.defineProperty(object, key, prior);
    else delete object[key];
  });
}
function attach(owner, card, v) {
  const record = { owner, card, v, undo: [] };
  for (const obj of [card, v]) {
    records.set(obj, record);
    for (const key of ["name", "suit", "number", "nature", "viewAs", "subtypes", "skills"]) pin(record, obj, key);
  }
  pin(record, card, "init", function () { return this; });
  pin(record, card, "selfDestroy", function () {});
  return record;
}
function release(state) {
  state.observer.disconnect();
  holders.delete(state.owner);
  for (const { card, v, undo } of state.items.values()) {
    records.delete(card);
    records.delete(v);
    for (const restore of undo) restore();
  }
  state.items.clear();
}

// 有些扩展不创建失牌事件，直接移动节点。放回原牌，不再调用 equip，
// 避免重复替换、再次触发装备技能或清空手套进度。
export function returnGear(owner, cards) {
  const slot = owner?.node?.equips;
  if (!slot || !active(owner)) return;
  for (const card of cards) {
    const entry = records.get(card);
    if (!entry || entry.owner !== owner) continue;
    const { v } = entry;
    const list = owner.vcardsMap.equips;
    if (!list.includes(v)) {
      list.push(v);
      list.sort((a, b) => get.equipNum(a) - get.equipNum(b));
      owner.addEquipTrigger(v);
    }
    card.fix();
    if (card.cardSymbol) card[card.cardSymbol] = v;
    _status.discarded?.remove(card);
    if (card.parentNode !== slot) {
      const n = get.equipNum(v);
      const before = Array.from(slot.children).find(c => get.equipNum(c) > n);
      slot.insertBefore(card, before || null);
    }
  }
}

function inspect(state) {
  const { owner, slot, items } = state;
  if (!active(owner) || slot !== owner.node?.equips) return release(state);
  for (const card of slot.children) {
    if (!gear.test(card.name) || items.has(card.name) || card.isViewAsCard) continue;
    const v = owner.getVEquip(card.name);
    if (v) items.set(card.name, attach(owner, card, v));
  }
  const missing = [];
  for (const { card, v } of items.values()) {
    if (card.parentNode !== slot || !owner.vcardsMap.equips.includes(v)) missing.push(card);
  }
  if (!missing.length) return;
  if (game.online || !_status.connectMode) returnGear(owner, missing);
  else game.broadcastAll(function (p, cards) {
    lib.shuoyeMB?.returnGear?.(p, cards);
  }, owner, missing);
}

export function bindBossGear(owner) {
  const slot = owner?.node?.equips;
  if (!slot || !active(owner)) return;
  // 鸽府包先直接写 storage，再装封印技能。即使虚界拒绝该技能，前面的标记仍会
  // 让其 checkMod、filter 和技能描述全部失效。只在此角色的本地 storage 拦截标记。
  const storage = owner.storage;
  let state = holders.get(owner);
  if (state && state.slot !== slot) {
    release(state);
    state = null;
  }
  if (state?.storage !== storage && Object.getOwnPropertyDescriptor(storage, "gzr_wjzs_sealed")?.configurable !== false) {
    Object.defineProperty(storage, "gzr_wjzs_sealed", {
      configurable: true, enumerable: false, get() { return false; },
      set(value) {
        if (!hasPower(owner)) Object.defineProperty(this, "gzr_wjzs_sealed", {
          value, configurable: true, enumerable: true, writable: true
        });
      }
    });
  }
  if (!state) {
    state = { owner, slot, items: new Map() };
    state.observer = new MutationObserver(() => inspect(state));
    state.observer.observe(slot, { childList: true });
    holders.set(owner, state);
  }
  state.storage = storage;
  inspect(state);
  if (_status.connectMode && !game.online && _status.postReconnect) {
    _status.postReconnect.shuoyeMbGear ??= [function () {
      queueMicrotask(() => {
        for (const p of Object.values(lib.playerOL || {})) lib.shuoyeMB?.bindBossGear?.(p);
      });
    }];
  }
}

// 仅拦截指向已绑定装备的调用。阵亡时放行本体的移除和弃牌流程。
export function guardGearMethods(proto) {
  const remove = proto.removeVirtualEquip, unhook = proto.removeEquipTrigger;
  proto.removeVirtualEquip = function (card) {
    if (!bound(card, this)) return remove.apply(this, arguments);
  };
  proto.removeEquipTrigger = function (card) {
    if (bound(card, this)) return this;
    return unhook.apply(this, arguments);
  };
  const add = proto.addVirtualEquip;
  function alreadyEquipped(card) {
    const entry = records.get(card);
    return entry && active(entry.owner);
  }
  proto.addVirtualEquip = function (v, cards) {
    if (alreadyEquipped(v) || Array.isArray(cards) && cards.some(alreadyEquipped)) return;
    return add.apply(this, arguments);
  };
}
