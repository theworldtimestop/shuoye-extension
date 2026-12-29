import { lib, game, ui, get, _status } from "noname";
import { protectPhase } from "./weijier_lib.js";
import { bindBossGear, bossGloveOf, bound, guardGearMethods, protectLoss, returnGear, setBossProgress } from "./miebaEquip.js";
import { playTitan, landStone, landBlade } from "./miebaFx.js";
import { showTitanPortrait, stopPortraits } from "./miebaPortrait.js";
import { stoneSound } from "./miebaStoneSound.js";
import { applyScene, sceneSkill } from "./miebaScene.js";
import { fadeTitanDead as markTitanDead, isTitanDust } from "./miebaAsh.js";
import { titanAudio, titanLines, announceSnap, beginSnap, dialogue, confirmDeath, farewell, replayDialogue, replaySnap } from "./miebaVoice.js";
import { askAs, beginControl, canControl, endControl, keepCallbacksLocal, returnSeat, routeSkill, trackStatus } from "./miebaControl.js";
import { chooseDestination, destinations, isPaired } from "./pairedTargets.js";
import * as titanAI from "./miebaAI.js";
export const characters = {
  shuoye_mieba: {
    sex: "male",
    group: "shen",
    hp: 5,
    maxHp: 5,
    hujia: 0,
    skills: ["shuoye_mb_tianli"],
    dieAudios: [titanAudio(2)],
    img: "extension/朔夜/image/shuoye_mieba.jpg",
    trashBin: []
  }
};
export const titles = {
  shuoye_mieba: "矢志的毁灭者"
};
export const intros = {
  shuoye_mieba: "没学过高中生物的偏执狂"
};
characters.shuoye_mieba_boss = {
  ...characters.shuoye_mieba,
  hp: 10,
  maxHp: 10,
  skills: ["shuoye_mb_boss_tianli"],
  trashBin: []
};
titles.shuoye_mieba_boss = titles.shuoye_mieba;
intros.shuoye_mieba_boss = intros.shuoye_mieba;
const ids = ["shuoye_mb_blade", "shuoye_mb_armor", "shuoye_mb_glove"];
const bossIds = ids.map(id => id.replace("mb_", "mb_boss_"));
// 开局装备按防具、武器、手套的顺序落位，牌面和装备栏编号仍保持原定义。
const openingOrder = [1, 0, 2];
const equipmentLinks = list => list.map(id => get.poptip(id)).join("");
const suits = ["spade", "club", "diamond"];
const tag = get.poptip("shuoye_wj_xujie_term") + "。";
const gems = ["力量", "空间", "现实", "时间", "心灵", "灵魂"];
const gemColors = ["#cb8bff", "#69c3ff", "#ff8084", "#69ecab", "#ffe07b", "#ffa85f"];
const snapColor = "#ffedb1";
const unlockNames = [...gems.map(name => "【" + name + "宝石】"), "【响指】"];
const colored = (text, i) => `<span style="color:${gemColors[i] || snapColor}">${text}</span>`;
const details = ["造成伤害时令其+1，受到伤害时令其-1，对一名角色使用非装备牌时弃置其一张牌。出牌阶段限一次，你可对一名角色造成一点伤害。", "出牌阶段限一次，你可令两名角色交换位置，或移动场上一张牌。其他角色无法移出游戏。", "每回合限一次，当你成为牌的目标时，可修改其牌名。出牌阶段限一次，你可观看并修改一名角色区域内所有牌的牌名。", "限定技，出牌阶段，你可令一名角色复活。每回合限一次，你可令获得/弃置的牌+/-1。出牌阶段限一次或一名角色濒死时，你可令其回复一点体力。你与其各跳过自己的下个回合。你的回合无法被强制结束或插入他人阶段或回合。", "每轮限一次，一名角色使用非装备牌时，你可为其重新指定任意个目标。出牌阶段限一次，你可令一名角色视为对任意单目标使用一张任意牌。", "每轮限一次，你可操控一名角色进行一个额外回合。此回合内基本或普通锦囊牌均可选其自己为目标。出牌阶段限一次，你可令一名角色下次使用伤害牌目标改为自己。"];
const snap = "限定技，出牌阶段，你可选择场上至多一半（向上取整）角色死亡，然后失去体力上限一半的体力。";
// 只限制普通手套。挑战模式中普通灭霸与 BOSS 可以同时在场。
const yangLimited = id => id === ids[2] && !!lib.shuoyeIf?.qumoshi?.();
const unlockOrder = unlockNames.slice(0, gems.length).map(colored).join("");
const effectLine = (effect, i) => "<br>" + colored(unlockNames[i] + "：" + effect, i);
const gemLines = details.map(effectLine);
const snapLine = effectLine(snap, gems.length);
const fullPreview = { mbStones: gems.length, mbSnapUnlocked: true };
// 卡牌、武将和天力链接默认展示全部彩色说明，局内手套传入自身的收集进度。
function description(id, { mbStones = 0, mbSnapUnlocked = false } = fullPreview) {
  return "每轮开始时，此装备依次获得" + unlockOrder + "。获得灵魂宝石时同时解锁" + colored("【响指】", 6) + "。" +
    (yangLimited(id) ? "每轮每个宝石限一次，" : "") + "当你需要时，可弃置至多宝石数张牌发动等量效果。" +
    gemLines.slice(0, mbStones).join("") + (mbSnapUnlocked ? snapLine : "");
}
export const translates = {
  shuoye_mieba_boss: "终局之战·灭霸",
  shuoye_mb_boss_tianli: "天力",
  shuoye_mb_boss_tianli_info: tag + "游戏开始时，你将" + equipmentLinks(bossIds) + "置入装备区。这些装备不可失去或改变。若其将离开你的装备区，改为将其置入你的装备区。你的摸牌阶段摸牌数、手牌上限和出牌阶段使用【杀】的次数上限各增加X，X为无限手套的宝石数。",
  shuoye_mieba: "灭霸",
  shuoye_mb_tianli: "天力",
  shuoye_mb_tianli_info: "首轮开始前，你获得并装备" + equipmentLinks(ids) + "。出牌阶段，若其中之一不在你的手牌或装备区，你可弃置一张牌获得游戏内的其中之一。你的摸牌数+宝石数。",
  shuoye_mb_blade: "暴君双刃刀",
  shuoye_mb_blade_info: "你的伤害牌被无效，抵消，或伤害被免疫时，令其强制生效且目标本回合技能失效。",
  shuoye_mb_armor: "泰坦战甲",
  shuoye_mb_armor_info: "你受到牌的伤害时可弃置一张同名牌令其-1，受到非牌伤害时可令来源受到一点伤害。",
  shuoye_mb_glove: "无限手套",
  shuoye_mb_glove_info: description(ids[2]),
  shuoye_mb_snap: "响指",
  shuoye_mb_snap_info: snap,
  shuoye_mb_revive: "时间·复生",
  shuoye_mb_revive_info: "限定技，出牌阶段，你可令一名角色复活。",
  shuoye_mb_return: "灵魂反噬",
  shuoye_mb_return_info: "下次使用伤害牌时，目标改为自己。",
  shuoye_mb_skip: "时间停滞",
  shuoye_mb_skip_info: "跳过你的下个回合。",
  shuoye_mb_control: "灵魂操控",
  shuoye_mb_control_info: "此额外回合受操控，基本牌或普通锦囊牌可指定自己。"
};
export const dynamicTranslates = {};
for (const [index, line] of titanLines.entries()) {
  const suffix = index === 2 ? ":die" : "";
  translates["#ext:朔夜/audio/" + line.file + suffix] = line.spoken || line.text;
}
export const cards = {};
ids.forEach((id, i) => {
  cards[id] = {
    type: "equip",
    subtype: "equip" + [1, 2, 5][i],
    derivation: "shuoye_mieba",
    fullskin: true,
    image: "ext:朔夜/image/" + id + ".png",
    skills: [id + "_skill"],
    ai: {
      basic: {
        equipValue: [8, 8, 10][i]
      }
    },
    ...(i ? {} : {
      distance: {
        attackFrom: -1
      }
    })
  };
  translates[id + "_skill"] = translates[id];
  translates[id + "_skill_info"] = translates[id + "_info"];
});
playTitan.sound = stoneSound;
// 只修复绕过复活入口、直接改阵亡状态的情况。沿用原座位，不再触发一次阵亡或奖惩。
function restoreDustSeat(target) {
  if (target.removed || (!game.players.includes(target) && !game.dead.includes(target))) return false;
  target.classList.add("dead", "out");
  if (target.hp > 0) target.hp = 0;
  if (game.players.includes(target)) {
    game.players.remove(target);
    game.dead.add(target);
    game.arrangePlayers();
  }
  return true;
}
function fadeTitanDead(target, pending = false) {
  markTitanDead(target, pending, restoreDustSeat);
}
function primeTitan(player) {
  showTitanPortrait(player);
  if (!game.players.includes(player)) return;
  const play = lib.shuoyeMB?.play;
  play?.prime?.(!!lib.config.low_performance);
}
lib.shuoyeMB = {
  play: playTitan,
  bindBossGear,
  returnGear,
  setBossProgress,
  snapCost,
  canRevive,
  protectsTurn: p => stoneActive(p, 4),
  timeGuard: p => guardFx(p, 3, p),
  ensureScheme,
  bindRewrite,
  rememberExits,
  clearExit,
  portrait: showTitanPortrait,
  scene(cue) {
    if (cue === "stop") stopPortraits();
    applyScene(cue);
  },
  landStone,
  landBlade,
  beginSnap,
  fadeTitanDead,
  dialogue,
  confirmDeath,
  askAs,
  returnSeat,
  refresh() {
    const info = description(ids[2]);
    lib.translate.shuoye_mb_glove_use_info = lib.translate.shuoye_mb_glove_info = lib.translate.shuoye_mb_glove_skill_info = info;
  }
};
game.videoContent.shuoyeMbVoice = replayDialogue;
game.videoContent.shuoyeMbSnap = replaySnap;
game.videoContent.shuoyeMbDust = fadeTitanDead;
game.videoContent.shuoyeMbStones = showTitanPortrait;
function fx(p, k, targets = [], n = 0, mask = 0, owned = (1 << count(p)) - 1, cue = 0, caption = null) {
  game.broadcastAll(function (p, k, ts, n, mask, owned, cue, caption) {
    try {
      if (k === 7) lib.shuoyeMB?.portrait?.(p);
      lib.shuoyeMB?.play?.cancelStoneReveal?.(p);
      lib.shuoyeMB?.play(p, k, ts, n, mask, owned, !!lib.config.low_performance, .805, cue || null, caption || null);
    } catch (e) {
      console.warn("朔夜·天力", e);
    }
  }, p, k, targets, n, mask, owned, cue, caption);
}
function fullStonesEnabled() {
  return !!lib.config["extension_朔夜_mb_full_stones"];
}
function fullStoneFx(p) {
  game.broadcastAll(function (p, low) {
    try {
      lib.shuoyeMB?.play?.revealStones?.(p, low);
    } catch (e) {
      console.warn("朔夜·满宝石演出", e);
    }
  }, p, !!lib.config.low_performance);
}
// 主机只等抬手和飞行。命中与实际结算在同一轮事件内下发，不等客机回执或动画尾声。
let nextCue = 0;
async function impact(p, k, targets, mask, owned, caption = null) {
  const cue = ++nextCue;
  fx(p, k, targets, 0, mask, owned, cue, caption);
  await new Promise(resolve => setTimeout(resolve, playTitan.flightMs));
  game.broadcastAll(function (id) {
    try {
      lib.shuoyeMB?.landStone?.(id);
    } catch (err) {
      console.warn("朔夜·宝石命中", err);
    }
  }, cue);
}
// 只在发起结算的一端保留待命中的原生事件。伤害可能中途询问增减伤，
// 移牌和弃牌也可能需要选牌，不能在玩家作出决定前就播完。
const pendingHits = new WeakMap();
function prepareHit(event, p, k, mask, targets) {
  let hits = pendingHits.get(event);
  if (!hits) pendingHits.set(event, hits = new Map());
  const prior = hits.get(p);
  hits.set(p, { k, mask: mask | (prior?.mask || 0), targets, owned: (1 << count(p)) - 1 });
  return event;
}
function hitKey(event) {
  if ((event.name === "equip" || event.name === "addJudge") && event.parent?.name === "moveCard") return event.parent;
  return event;
}
const stoneImpact = {
  charlotte: true,
  silent: true,
  forceDie: true,
  forceOut: true,
  lastDo: true,
  priority: -1000,
  trigger: { player: ["damageBegin4", "damageZero", "recoverBegin", "reviveBegin", "rewriteDiscardResult", "equipBefore", "addJudgeBefore"] },
  filter(event) {
    return pendingHits.has(hitKey(event));
  },
  async content(event, trigger) {
    const key = hitKey(trigger);
    const hits = pendingHits.get(key);
    if (!hits) return;
    pendingHits.delete(key);
    const targets = key.name === "moveCard" ? key.result?.targets : [trigger.player];
    await Promise.all(Array.from(hits, ([p, hit]) => impact(p, hit.k, hit.targets || targets, hit.mask, hit.owned)));
  }
};
function commonCards() {
  return Array.from(lib.commonArea.values()).flatMap(area => _status[area.areaStatusName] || []);
}
// 仅在结算端保留本局发出的原牌，其他扩展把牌暂存在自定义区域时也能找回。
const issuedGear = new Set();
lib.onover.push(() => issuedGear.clear());
function gearCarrier(card) {
  for (const seat of game.players.concat(game.dead)) {
    const carrier = seat.getCards("ej", c => c.isViewAsCard && c.cards?.includes(card))[0];
    if (carrier) return carrier;
  }
}
function salvage(p) {
  const missing = new Set(ids);
  for (const c of p.getCards("he")) missing.delete(c.name);
  if (!missing.size) return [];
  const matches = c => missing.has(c.name) && !c.isViewAsCard && !c._selfDestroyed;
  const found = new Set([...issuedGear, ...commonCards()].filter(matches));
  for (const area of [ui.cardPile, ui.discardPile, ui.ordering, ui.special]) {
    for (const c of area.childNodes) if (matches(c)) found.add(c);
  }
  for (const seat of game.players.concat(game.dead)) {
    for (const c of seat.getCards("hejxs")) {
      if (matches(c)) found.add(c);
      if (c.isViewAsCard) for (const part of c.cards || []) if (matches(part)) found.add(part);
    }
  }
  return [...found].filter(c => {
    const source = gearCarrier(c) || c;
    const owner = get.owner(source, "judge");
    return !owner || lib.filter.canBeGained(source, p, owner, recoverId);
  }).sort((a, b) => ids.indexOf(a.name) - ids.indexOf(b.name));
}
// 等 gainBefore、gainBegin 都通过再拆虚拟装备或判定牌。由引擎正常卸下整张，仅拿走选中的实体材料。
function resolveGearMaterial(event, option) {
  const { card, carrier } = event.mbGearMaterial;
  if (option.state === "begin" && !event.losing_map && event.cards.includes(card)) {
    event.cards[event.cards.indexOf(card)] = carrier;
  } else if (option.state === "end" && event.losing_map && event.cards.includes(carrier)) {
    event.cards.remove(carrier);
    if (event.getl(event.source).cards.includes(card)) event.cards.push(card);
  }
}
async function gainGear(p, cards) {
  // 保留原列表，前龙门可取消整次获得，时间宝石等也可只移走其中一张。
  const carrier = cards.length === 1 && gearCarrier(cards[0]);
  const owner = cards.length === 1 && get.owner(carrier || cards[0], "judge");
  const gain = p.gain(cards.slice(), "gain2");
  if (owner) {
    gain.source = owner;
    if (owner.isOut()) gain.pushHandler("onNextLose", function (lose) {
      if (lose.type === "gain") lose.includeOut = true;
    });
  }
  if (carrier) {
    Object.defineProperty(gain, "mbGearMaterial", { value: { card: cards[0], carrier } });
    gain.pushHandler("onGain", resolveGearMaterial);
  }
  await gain;
  const received = p.getHistory("gain").includes(gain) ? gain.cards : [];
  const shared = commonCards();
  const stranded = (carrier ? carrier.cards : cards).filter(c => !received.includes(c) && !c._selfDestroyed &&
    (!c.parentNode || c.parentNode === ui.special) && !get.owner(c) && !gearCarrier(c) && !shared.includes(c));
  if (!stranded.length) return;
  await game.cardsDiscard(stranded);
  const discarded = stranded.filter(c => c.parentNode === ui.discardPile);
  if (discarded.length) game.broadcast(function (cards) {
    for (const c of cards) if (c && (!c.parentNode || c.parentNode === ui.special)) c.discard();
  }, discarded);
}
const glove = p => bossGloveOf(p) || p?.getEquip?.(ids[2]);
const isBoss = p => !!p.getEquip(bossIds[2]);
function isTitan(p) {
  const titan = id => id === "shuoye_mieba" || id === "shuoye_mieba_boss";
  return titan(p.name1 || p.name) || titan(p.name2);
}
// 手套版本决定技能编号，武将本体决定代价。双将任一位为灭霸均需支付。
function snapCost(p) {
  if (!isTitan(p) && lib.shuoyeWj?.hasInnateXujie(p)) return 0;
  return Math.ceil(p.maxHp / 2);
}
const gloveSkill = p => isBoss(p) ? "shuoye_mb_boss_glove_skill" : "shuoye_mb_glove_skill";
const limit = (p, name) => (isBoss(p) ? "shuoye_mb_boss_" : "shuoye_mb_") + name;
function useLimited(p, name) {
  const id = limit(p, name);
  p.awakenSkill(id);
  if (name === "snap") {
    showTitanPortrait(p);
    game.addVideo("shuoyeMbStones", p, 6);
  }
  trackStatus();
  game.broadcast(function (owner, skill) {
    if (!owner) return;
    owner.awakenedSkills.add(skill);
    owner.storage[skill] = true;
    if (skill.endsWith("_snap")) lib.shuoyeMB?.portrait?.(owner);
  }, p, id);
}
const count = p => glove(p)?.storage?.mbStones || 0;
// 普通天力只计自己的普通手套，双将时不重复计算首领手套。
const normalStones = p => p.getEquip(ids[2])?.storage?.mbStones || 0;
// 第六颗宝石与响指同时解锁。存档、重连、立绘仍使用 7 表示六石齐备且响指可用。
const snapReady = p => !!glove(p)?.storage?.mbSnapUnlocked;
// 只在实际持有手套、存活且在场时生效。不能在 isOut 的兜底里递归询问 isIn。
function stoneActive(p, n) {
  return p && !p.removed && p.isAlive?.() && !p.classList.contains("out") && count(p) >= n && p.hasSkill(gloveSkill(p));
}
// 一个技能可能连续调用 cancel、finish、goto，或同时移出多名角色。
// 在结算端合并同次拦截，离开事件属性和 isIn 的调用栈后再广播，不等动画。
const guardBursts = new WeakMap();
function guardFx(owner, k, target) {
  if (game.online || _status.over) return;
  const source = _status.event || owner;
  let bursts = guardBursts.get(source);
  if (!bursts) guardBursts.set(source, bursts = []);
  let burst = bursts[k];
  if (burst?.owner !== owner || performance.now() - burst.at > 400) {
    bursts[k] = burst = { owner, at: performance.now(), shown: new Set(), pending: [] };
  }
  if (burst.shown.has(target)) return;
  burst.shown.add(target);
  burst.pending.push(target);
  if (burst.pending.length !== 1) return;
  const owned = (1 << count(owner)) - 1;
  queueMicrotask(() => {
    const targets = burst.pending.splice(0);
    if (!_status.over) fx(owner, k, targets, 0, 1 << k, owned);
  });
}
function blocksInterruption(turn, actor) {
  if (!turn || turn.player === actor || turn.finished || turn._phaseEndTriggered || !stoneActive(turn.player, 4)) return false;
  guardFx(turn.player, 3, turn.player);
  return true;
}
// 空间宝石只阻止新离场。此前已经离场的角色仍可由响指单独选中。
const previousExits = new WeakMap();
function rememberExits(card) {
  for (const t of game.players) {
    if (!t.classList.contains("out")) {
      previousExits.delete(t);
      continue;
    }
    if (!previousExits.has(t)) previousExits.set(t, new WeakSet());
    previousExits.get(t).add(card);
  }
}
function spaceOwner(target, enteringRest = false) {
  // 十常侍等在 dieAfter 才请求休整。此时拦住 rest，不能先加回存活区再只去掉 out。
  if (_status.over || !target?.isDead || target.removed || (!enteringRest && target.isDead()) || target.dataset.shuoyeMbDust === "1") return;
  if (!target.classList.contains("out")) previousExits.delete(target);
  return game.players.find(p => p !== target && stoneActive(p, 2) && !previousExits.get(target)?.has(glove(p)));
}
function stopExit(target, enteringRest = false) {
  const owner = spaceOwner(target, enteringRest);
  if (!owner) return false;
  guardFx(owner, 1, target);
  game.log(target, "因", owner, "的", "#b【空间宝石】", "未被移出游戏");
  return true;
}
function clearExit(target) {
  if (!target || target.removed || target.isDead() || target.dataset.shuoyeMbDust) return;
  previousExits.delete(target);
  target.classList.remove("out");
  target.outCount = 0;
  delete target.outSkills;
  // 调虎离山直接写 out 类，残留的临时技还会使其不计入距离。
  if (target.tempSkills?.diaohulishan) target.removeSkill("diaohulishan");
}
function undoDirectExit(target) {
  if (!target.classList?.contains("out")) {
    if (previousExits.has(target)) previousExits.delete(target);
    return;
  }
  const owner = spaceOwner(target);
  if (!owner) return;
  clearExit(target);
  guardFx(owner, 1, target);
  // 直接改 class 的技能可能已把离场广播给所有人，客机未必会立即调用 isIn。
  if (_status.connectMode && !game.online) game.broadcast(function (t) {
    lib.shuoyeMB?.clearExit?.(t);
  }, target);
}
// 错乱时空旧版【无相无形】把主机的 trigger 和 oldFilter 放进了广播函数。
// 仅在本包的手套、天力事件遇到该实现时，在主机完成相同的限制，选人只下发合法列表。
// 不改对方技能定义，也不改响指空选确认后用于随机抽取的原始候选。
function adaptArceusChoice(event) {
  const choice = event._trigger;
  if (!_status.connectMode || game.online || !choice) return;
  if (choice.name === "useSkill") {
    if (![activeId, bossActiveId, recoverId].includes(choice.skill)) return;
  } else if (choice.name === "chooseTarget") {
    if (!choice.mbList && !(choice.shuoyeDestinations && choice.getParent(e =>
      [activeId, bossActiveId, "shuoye_mb_react", "shuoye_mb_boss_react"].includes(e.name), true))) return;
  } else return;
  const original = event.content?.original;
  if (typeof original !== "function" || !/game\.broadcastAll\(\s*function\s*\(player\)\s*\{\s*if\s*\(trigger\.name/.test(String(original))) return;
  event.setContent(resolveArceusChoice);
}
async function resolveArceusChoice(event, trigger, player) {
  if (trigger.name === "useSkill") {
    trigger.targets?.remove(player);
    return;
  }
  const key = trigger.mbList ? "mbList" : "shuoyeDestinations";
  const legal = trigger[key].filter(t => t === trigger.player || !get.translation(t).includes("阿尔宙斯") ||
    !lib.character[t.name]?.[3]?.includes("无相无形"));
  trigger.set(key, legal);
  if (get.select(trigger.selectTarget)[0] > legal.length) {
    trigger.result = { bool: false, targets: [] };
    trigger.cancel();
  }
}
// 鸽府【时序】手选返回阶段名，旧版 AI 返回 [阶段名, 显示文字]。
// 在原技能计算消耗前统一格式，避免整行误扣蓄力，或把数组写进引擎的 phaseList。
function resolveShixuOrder(event, option) {
  if (option.state !== "end" || !event.result?.bool) return;
  const row = event.result.moved?.[0];
  const order = Array.isArray(row) ? row.map(item => Array.isArray(item) ? item[0] : item) : [];
  // 额外阶段可能重名，逐个匹配才能保证没有丢阶段或凭空增加阶段。
  const remaining = event._origin.slice();
  let cost = 0;
  for (const [i, phase] of order.entries()) {
    const index = remaining.indexOf(phase);
    if (index < 0) {
      event.result = { bool: false };
      return;
    }
    remaining.splice(index, 1);
    if (phase !== event._origin[i]) cost++;
  }
  if (!order.length || remaining.length || cost > event._margin) event.result = { bool: false };
  else event.result.moved[0] = order;
}
// 作者包旧版【叛徒】在发牌后直接删座再建孙策，开局事件、game.me 和首领仍指向旧座。
// 按叛徒本人记住这场对局，普通灭霸先换将后，同批其他座位也必须走同一套换将流程。
const titanTraitors = new WeakSet();
function isTitanTraitorMatch(event) {
  if (game.online || !event.player || !["gameDrawAfter", "phaseBefore"].includes(event.triggername) ||
      typeof game.zzptreplacePlayer !== "function" || !String(lib.skill._zzpt1?.content).includes("zzptreplacePlayer")) return false;
  const traitor = game.players.find(p => p.name === "zuozhe叛徒");
  if (!traitor) return false;
  if (!titanTraitors.has(traitor)) {
    if (!game.players.some(isTitan)) return false;
    titanTraitors.add(traitor);
  }
  return true;
}
async function changeByTraitor(event, trigger, player) {
  // 保留原技能的触发条件和反伤。虚界保护阻止抹杀，其他人原位换将，不改身份和手牌。
  if (!player.isIn() || lib.shuoyeWj?.isXujie(player)) return;
  // reinit2 只查各端的 lib.character。武将包开关可能不同，先补齐本局需要的资料。
  game.broadcastAll(function () {
    if (lib.character.sunce) return;
    const info = get.character("sunce");
    if (!info.isNull) lib.character.sunce = info;
  });
  const sunce = lib.character.sunce;
  if (!sunce || sunce.isNull) return;
  await player.changeCharacter(["sunce"], false);
  if (player.name1 !== "sunce") return;
  player.maxHp = sunce.maxHp;
  player.hp = sunce.hp;
  player.hujia = sunce.hujia;
  player.update();
  game.log(player, "因", "#g【叛徒】", "将武将牌替换为", "#b孙策");
}
function installMiebaGuards() {
  const proto = lib.element.Player?.prototype || lib.element.player;
  const events = lib.element.GameEvent.prototype;
  if (events.start._shuoyeMbGuard) return;
  guardGearMethods(proto);
  const start = events.start;
  // 在事件进入触发队列之前过滤，兼容直接构造的阶段事件，不改引擎阶段表。
  events.start = function () {
    if (this.name === "lose") protectLoss(this);
    if (this.name === "无相无形_skill") adaptArceusChoice(this);
    // 只处理结算端的这次选择。钩子不进 _set，也不随父事件发给客机。
    if (this.name === "chooseToMove" && !game.online && this.parent?.name === "cxm_shixu_order" &&
        Array.isArray(this._origin) && Number.isFinite(this._margin)) {
      this.pushHandler("onChooseToMove", resolveShixuOrder);
      Object.defineProperty(this, "onChooseToMove", { enumerable: false });
    }
    if (this.name === "trigger" && this.skill === "_zzpt1" && isTitanTraitorMatch(this)) {
      // 在本体弹出技能名之前拦截，免得受虚界保护的角色每回合重复发动空效果。
      if (lib.shuoyeWj?.isXujie(this.player)) this.cancelled = true;
    } else if (this.name === "_zzpt1" && isTitanTraitorMatch(this)) this.setContent(changeByTraitor);
    // 事件复活和休整会直接改写名单，必须在执行内容及触发回场技能前拦住。
    const returning = this.name === "revive" || this.name === "rest";
    const dustReturn = (returning || this.name === "restEnd") && isTitanDust(this.player);
    if (this.player && (dustReturn || returning || this.name === "phase" || lib.phaseName.includes(this.name))) {
      const blocked = dustReturn || (returning
        ? lib.shuoyeDihuang?.blockRevival?.(this.player)
        : blocksInterruption(this.getParent("phase", true), this.player));
      if ((this.name === "rest" && stopExit(this.player, true)) || blocked) {
        this._cancelled = this.finished = true;
        this.resolve();
      } else if (!returning) protectPhase(this);
    }
    return start.call(this);
  };
  events.start._shuoyeMbGuard = true;
  // insertPhase 排在外层队列，等开始时已找不到原回合。灵魂宝石安排的是本回合结束后的受控回合。
  const insertPhase = proto.insertPhase;
  proto.insertPhase = function (skill, insert) {
    const turn = _status.event?.getParent?.("phase", true, true);
    if (skill !== "shuoye_mb_pending" && blocksInterruption(turn, this)) {
      const next = game.createEvent("phase", false);
      next.player = this;
      next._cancelled = next.finished = true;
      next.resolve();
      return next;
    }
    return insertPhase.apply(this, arguments);
  };
  // 有的亡灵技可在离场后发动，直接调用 revive 或先调用 in(true)。
  const revive = proto.revive;
  proto.revive = function () {
    if (isTitanDust(this)) return this;
    return revive.apply(this, arguments);
  };
  const out = proto.out, enter = proto.in;
  proto.out = function () {
    if (!stopExit(this)) return out.apply(this, arguments);
  };
  proto.in = function () {
    if (isTitanDust(this)) return;
    const result = enter.apply(this, arguments);
    if (!this.classList.contains("out")) previousExits.delete(this);
    return result;
  };
  for (const key of ["isOut", "isIn"]) {
    const original = proto[key];
    proto[key] = function () {
      undoDirectExit(this);
      return original.call(this);
    };
  }
  for (const key of ["removePlayer", "removePlayerOL"]) {
    const remove = game[key];
    if (typeof remove !== "function") continue;
    game[key] = function (target, config) {
      // 维吉尔清理召唤物也走该接口，保留其内部移除流程和联机接口的异步返回值。
      if (!config?.shuoyeWjForce && stopExit(target)) return key === "removePlayerOL" ? Promise.resolve(target) : target;
      return remove.apply(this, arguments);
    };
  }
}
installMiebaGuards();
function syncStones(p, n, card = glove(p)) {
  if (!card) return;
  game.broadcastAll(function (c, value, owner, boss) {
    if (c) {
      c.storage ??= {};
      if (value >= 2 && !(c.storage.mbStones >= 2)) lib.shuoyeMB?.rememberExits?.(c);
      c.storage.mbStones = Math.min(6, value);
      c.storage.mbSnapUnlocked = value >= 7;
      if (value >= 7) lib.shuoyeMB?.play?.primeSnap?.(Math.ceil(game.players.length / 2), !!lib.config.low_performance);
    }
    if (boss && owner) lib.shuoyeMB?.setBossProgress?.(owner, value);
    lib.shuoyeMB?.portrait?.(owner);
  }, card, n, p, card.name === bossIds[2]);
  game.addVideo("shuoyeMbStones", p, n);
  if (n >= 4) protectPhase(_status.event?.getParent?.("phase", true, true));
  if (!_status.connectMode || game.online || !_status.postReconnect || !card.cardid) return;
  trackStatus();
  lib.shuoyeEquipSync?.track();
  // reinit 先派发 postReconnect，后建立座位和实体牌，故在微任务中回填公开的宝石数。
  const entry = _status.postReconnect.shuoyeMbStones ??= [function (rows, cards) {
    queueMicrotask(() => {
      lib.shuoyeMB?.play?.prime?.(!!lib.config.low_performance);
      for (const [id, num] of Object.entries(rows)) {
        // 本体的座位快照不含弃牌堆。仅在编号缺失时还原该手套的注册记录，
        // 不将它放入任何区域。之后天力回收时本体按同一 cardid 找到它。
        const info = cards?.[id];
        let c = lib.cardOL?.[id];
        if (!c && info && String(info[4]) === id && ["shuoye_mb_glove", "shuoye_mb_boss_glove"].includes(info[2])) {
          c = get.infoCard(info);
        }
        if (!c || !["shuoye_mb_glove", "shuoye_mb_boss_glove"].includes(c.name)) continue;
        c.storage ??= {};
        if (num >= 2) lib.shuoyeMB?.rememberExits?.(c);
        c.storage.mbStones = Math.min(6, num);
        c.storage.mbSnapUnlocked = num >= 7;
        if (num >= 7) lib.shuoyeMB?.play?.primeSnap?.(Math.ceil(game.players.length / 2), !!lib.config.low_performance);
        const owner = Object.values(lib.playerOL || {}).find(p => p.node?.equips === c.parentNode);
        if (owner && get.position(c) === "e") {
          owner.markSkill(c.name + "_skill");
          lib.shuoyeMB?.portrait?.(owner);
        }
      }
    });
  }, {}, {}];
  entry[1][card.cardid] = n;
  entry[2][card.cardid] = get.cardInfo(card);
}
const busy = new WeakSet();
const spent = (p, k) => p.hasSkill("shuoye_mb_used_" + k);
function mark(p, k, until = "phaseAfter") {
  p.addTempSkill("shuoye_mb_used_" + k, {
    global: until
  });
}
const timeCostHint = "，各跳过下个回合";
const active = ["力量·造成伤害", "空间·交换座次或移动牌", "现实·重写区域牌", "时间·回复体力" + timeCostHint, "心灵·令其用牌", "灵魂·反噬", "时间·复活", "灵魂·操控额外回合", "响指"];
const names = [...active, "力量·伤害+1", "力量·伤害-1", "力量·弃置目标的牌", "现实·修改来牌", "时间·调整牌数", "心灵·重选目标", "时间·救援濒死角色" + timeCostHint];
const levels = [1, 2, 3, 4, 5, 6, 4, 6, 6, 1, 1, 1, 3, 4, 5, 4];
// 同一颗宝石的各项效果共用一位。响指的解锁需要六石，演出会点亮六石，但不消耗任何一位。
const stoneBits = levels.map((level, i) => i === 8 ? 0 : 1 << (level - 1));
const yangKey = "shuoye_mb_used_yang";
function usedStones(p) {
  return yangLimited(glove(p)?.name) ? p.storage[yangKey] || 0 : 0;
}
function syncUsedStones(p, mask) {
  game.broadcastAll(function (owner, key, value) {
    if (value) owner.storage[key] = value;
    else delete owner.storage[key];
  }, p, yangKey, mask);
}
// 结算第一项前先占用整组，防止嵌套事件重复发动。
function spendStones(p, chosen) {
  const bits = chosen.reduce((mask, i) => mask | stoneBits[i], 0);
  if (!bits) return;
  if (!p.tempSkills[yangKey]) mark(p, "yang", "roundStart");
  syncUsedStones(p, (p.storage[yangKey] || 0) | bits);
  trackStatus();
}
const skipGivenIn = new WeakMap();
function skipNextTurn(t) {
  if (!t?.isIn() || lib.shuoyeWj?.hasInnateXujie(t) || t.hasSkill("shuoye_mb_skip")) return false;
  skipGivenIn.set(t, _status.event.getParent("phase", true));
  t.addSkill("shuoye_mb_skip");
  return t.hasSkill("shuoye_mb_skip");
}
function zoneCards(t) {
  return t.getCards("hej", c => !bound(c, t));
}
// moveCard 会把筛选器传给选择方，所以此处不引用模块内的 bossIds。
function movable(card) {
  return !/^shuoye_mb_boss_(blade|armor|glove)$/.test(card.name);
}
const isGlove = c => c.name === ids[2] || c.name === bossIds[2];
function gloveFee(c, p, skill) {
  return !isGlove(c) && lib.filter.cardDiscardable(c, p, skill);
}
function canPay(p, skill, reserved) {
  return !busy.has(p) && count(p) > 0 &&
    p.countCards("he", c => !reserved?.includes(c) && gloveFee(c, p, skill)) > 0;
}
// chooseToDiscard 的 bool 只表示按了确定。绯红之王等可以在 loseBefore
// 减少或取消这次弃置，须按 lose 实际从手牌和装备区移出的牌结算。
function paidCount(cost, selected) {
  const discard = cost.name === "chooseToDiscard" ? cost.done : cost;
  const paid = discard?.done?.cards2;
  return selected?.some(c => paid?.includes(c)) ? new Set(paid).size : 0;
}
function available(p) {
  if (!canPay(p, activeFor(p))) return [];
  const used = usedStones(p);
  return active.map((_, i) => i).filter(i => {
    if (count(p) < levels[i] || (used & stoneBits[i]) || spent(p, i)) return false;
    switch (i) {
      case 1:
        return game.players.length > 1 || p.canMoveCard(null, false, movable);
      case 2:
        return game.hasPlayer(t => zoneCards(t).length);
      case 3:
        return game.hasPlayer(t => t.isDamaged());
      case 6:
        return game.dead.some(canRevive) && !p.awakenedSkills.includes(limit(p, "revive"));
      case 7:
        return game.hasPlayer(t => canControl(t, p));
      case 8:
        return snapReady(p) && p.isIn() && !p.awakenedSkills.includes(limit(p, "snap"));
      default:
        return true;
    }
  });
}
function canRevive(t) {
  return t.isDead() && !t.isOut() && !t.dataset.shuoyeMbDust && !lib.shuoyeDihuang?.revivalLocked?.(t);
}
function mindTargets(e) {
  if (isPaired(e.card)) return game.filterPlayer(t => destinations(e.card, e.player, t).length > 0);
  // 【武圣归来】等可指定阵亡者的牌按原用牌者判断，包括双人模式的队友限制。
  if (!get.info(e.card)?.deadTarget) return game.filterPlayer();
  return game.filterPlayer2(t => lib.filter.targetEnabled(e.card, e.player, t));
}
function canRedirect(use) {
  const pool = mindTargets(use);
  if (!pool.length) return false;
  if (use.targets.length > 1 || pool.some(t => !use.targets.includes(t))) return true;
  return isPaired(use.card) && destinations(use.card, use.player, pool[0]).some(t => t !== use.addedTarget);
}
const handledReactions = new WeakMap();
function reactionSlot(e) {
  // 只合并同一次用牌的指向询问。五谷逐人获得、实际伤害和弃牌各按本次事件去重。
  if (e.name === "useCardToPlayered" || e.name === "useCardToTarget") return e.getParent("useCard", true) || e;
  return e;
}
function reactionWasHandled(e, p) {
  return handledReactions.get(reactionSlot(e))?.has(p);
}
function markReactionHandled(e, p) {
  const root = reactionSlot(e);
  let players = handledReactions.get(root);
  if (!players) handledReactions.set(root, players = new WeakSet());
  players.add(p);
}
function timeLabel(e) {
  const t = e.player;
  const name = get.plainText(t.getName() || get.translation(t));
  const seat = game.players.some(x => x !== t && x.getName() === t.getName()) ? "（" + t.getSeatNum() + "号位）" : "";
  return name + seat + (e.name === "lose" ? " 失去牌" : " 获得牌");
}
function reaction(e, p, n) {
  // 心灵在用牌时对全场生效。未解锁、已使用或没有原目标时保留后续的指向时机。
  if (reactionWasHandled(e, p)) return [];
  if (n === "useCard" && (count(p) < levels[14] || !e.targets?.length || e.all_excluded ||
      !e.card || get.type(e.card) === "equip" || spent(p, 14))) return [];
  const used = usedStones(p);
  if (n === "useCard" && (used & stoneBits[14])) return [];
  if (!canPay(p, gloveSkill(p), n === "loseBefore" && e.player === p ? e.cards : null)) return [];
  const a = [];
  const add = i => {
    if (!(used & stoneBits[i]) && !a.includes(i) && levels[i] <= count(p)) a.push(i);
  };
  if (n === "dying" && e.player?.isIn() && e.player.hp <= 0) add(15);
  // 同一伤害事件的来源和受伤者窗口合并。自伤时一次列出加伤和减伤。
  if ((n === "damageBegin1" || n === "damageBegin4") && e.num > 0) {
    if (e.source === p && !spent(p, 9)) add(9);
    if (e.player === p && !spent(p, 10)) add(10);
  }
  // 在原 useCard 上同时更新主目标、成对指向和双刃刀记录。子事件只共享 targets 数组。
  if (n === "useCard") {
    if (!canRedirect(e)) return [];
    // 同次可发动的弃牌、改名、重选合并询问。旁观者只能使用心灵。
    if (e.player === p && e.targets.length === 1 && e.targets[0]?.countDiscardableCards(p, "he")) add(11);
    if (e.targets.includes(p) && !spent(p, 12)) add(12);
    add(14);
  } else if (n === "useCardToPlayered" || n === "useCardToTarget") {
    // 与上方心灵合并窗口一致，按实际使用的牌判断。装备当【杀】使用仍可发动。
    if (n === "useCardToPlayered" && e.targets?.length === 1 && e.card && get.type(e.card) !== "equip" &&
        e.target?.countDiscardableCards(p, "he")) add(11);
    if (e.target === p && e.card && !spent(p, 12)) add(12);
  }
  // 摸牌只调整 draw，不再重复处理其 gain。死亡清场和支付手套本身的费用均不询问。
  if (e.player?.isIn?.() && !spent(p, 13) && count(p) >= 4) {
    const changing = n === "drawBegin" && e.num > 0 ||
      n === "gainBefore" && e.cards?.length && e.getParent().name !== "draw" ||
      n === "loseBefore" && e.type === "discard" && e.cards?.length &&
        !e.getParent().mbCost && !e.getParent("chooseToDiscard", true)?.mbCost;
    if (changing && !e.getParent("shuoye_mb_react", true) && !e.getParent("shuoye_mb_boss_react", true)) add(13);
  }
  return a;
}
async function targets(p, msg, list, min, max, effect, card, meta = false) {
  const upper = Math.min(list.length, max);
  if (upper < min) return meta ? null : [];
  const next = p.chooseTarget(msg, [min, upper], true, function (card, p, t) {
    // 按 SP 迪亚波罗指定目标的做法，兼容选择器在子事件里重新检查目标。
    const allowed = this?.mbList ?? _status.event?.mbList ?? _status.event?.getParent?.("chooseTarget", true, true)?.mbList;
    return Array.isArray(allowed) && allowed.includes(t);
  }).set("mbList", list).set("deadTarget", list.some(t => t.isDead())).set("mbHeal", effect === 3);
  if (effect === 8) next.set("includeOut", true).set("manualConfirm", true);
  const result = await titanAI.advise(next, t => titanAI.target(p, effect, t, card), t => {
    const e = _status.event;
    if (e.mbHeal) return get.attitude(e.player, t) * (1 + 2 / Math.max(1, t.hp));
    return -get.attitude(e.player, t);
  }).forResult();
  const picked = result?.targets;
  const valid = !!result?.bool && Array.isArray(picked) && picked.length >= min && picked.length <= upper &&
      new Set(picked).size === picked.length && picked.every(t => list.includes(t) && next.mbList.includes(t));
  return valid ? picked : meta ? null : [];
}
async function chooseName(p, prompt, zone = false, actor = null, existing = null, cards = null) {
  // 区域牌可改为任意牌名。结算中的牌保留原有主目标，不能套用无懈等专用响应流程。
  const list = lib.inpile.filter(n => {
    const info = lib.card[n];
    if (!info || zone) return !!info;
    if (info.notarget || !info.content) return false;
    if (info.deadTarget || info.singleCard) {
      const card = { name: n, isCard: true };
      if (!actor || info.singleCard && !isPaired(card)) return false;
      const pool = mindTargets({ card, player: actor });
      return existing ? existing.length > 0 && existing.every(t => pool.includes(t)) : pool.length > 0;
    }
    return true;
  });
  if (!list.length) return;
  const next = p.chooseButton([prompt, [list, "vcard"]], true);
  let preferred;
  const r = await titanAI.advise(next, b => {
    preferred ??= titanAI.nameChoice(p, zone ? 2 : existing ? 12 : 4, list, actor, cards) || list[0];
    return b.link[2] === preferred ? 10 : 0;
  }).forResult();
  const name = r.links?.[0]?.[2];
  return list.includes(name) ? name : null;
}
async function assignDestinations(p, use, card, list) {
  // 本体在 useCard 后会再按座次排序，先用相同顺序逐人配对。
  if (list.length > 1 && !use.fixedSeat && !get.info(card, false).multitarget) list.sortBySeat(_status.currentPhase || use.player);
  const points = [];
  for (const first of list) {
    const next = await chooseDestination(p, card, use.player, first);
    if (!next) return false;
    points.push(next);
  }
  use.target = list[0];
  use.addedTarget = points[0];
  use.addedTargets = points;
  use._targets = list.flatMap((t, j) => [t, points[j]]);
  return true;
}
// 优先使用江山如故的原生蓄谋。该武将包未加载的房间只按需补齐相同牌名的结算，
// 不把它加入牌堆或现实宝石的改名列表。联机时各端调用本地函数。
function ensureScheme() {
  lib.translate.xumou_jsrg ??= "蓄谋";
  lib.translate.xumou_jsrg_info ??= "判定阶段，你可使用此牌对应的实体牌，然后本阶段不能再以蓄谋使用同名牌。若不使用，将判定区内所有蓄谋牌置入弃牌堆。";
  lib.card.xumou_jsrg ??= {
    type: "special_delay", allowDuplicate: true, blankCard: true, fullimage: true, wuxieable: false,
    async effect(event, trigger, player) {
      const first = event.cards[0];
      if (first) {
        const card = get.autoViewAs(first);
        card.storage.xumou_jsrg = true;
        const result = await player.chooseUseTarget(card, event.cards, "蓄谋·是否使用" + get.translation(card) + "？", "若不使用，将判定区内所有蓄谋牌置入弃牌堆。").forResult();
        if (result.bool) {
          player.addTempSkill("xumou_jsrg_temp", "phaseChange");
          player.markAuto("xumou_jsrg_temp", [first.name]);
          return;
        }
      }
      const rest = player.getCards("j", c => (c.viewAs || c.name) === "xumou_jsrg");
      if (rest.length) await player.loseToDiscardpile(rest);
    }
  };
  lib.skill.xumou_jsrg_temp ??= {
    charlotte: true, onremove: true,
    mod: {
      cardEnabled(card, player) {
        if (card.storage?.xumou_jsrg && player.getStorage("xumou_jsrg_temp").includes(get.name(card, false))) return false;
      }
    }
  };
}
// 重连后本体按对象引用删除虚拟牌，改名前、改名后重连都需指回场上那张牌。
function bindRewrite(p, v) {
  if (!game.online || !v?.vcardID || !lib.vcardOL) return;
  lib.vcardOL[v.vcardID] = v;
  for (const c of v.cards || []) {
    if (!c.isViewAsCard && c.parentNode === c.destiny &&
        (c.destiny === p.node.equips || c.destiny === p.node.judges)) c.fix();
  }
}
function prepareScheme(p, c, scheme) {
  if (scheme) lib.shuoyeMB?.ensureScheme();
  lib.shuoyeMB?.bindRewrite(p, c[c.cardSymbol]);
}
function trackRewrite(v) {
  if (!v || !_status.connectMode || game.online || !_status.postReconnect) return;
  v.storage.shuoyeMbRewrite = true;
  const entry = _status.postReconnect.shuoyeMbRewrite ??= [function (scheme) {
    if (scheme) lib.shuoyeMB?.ensureScheme();
    // reinit 在 postReconnect 后才建立座位。
    queueMicrotask(() => {
      for (const p of Object.values(lib.playerOL || {})) {
        for (const card of p.getVCards("ej")) {
          if (card.storage?.shuoyeMbRewrite) lib.shuoyeMB?.bindRewrite(p, card);
        }
      }
    });
  }, false];
  if (v.name === "xumou_jsrg") entry[1] = true;
}
function rewriteJudge(owner, card, name) {
  const delay = ["delay", "special_delay"].includes(lib.card[name].type);
  game.broadcastAll(prepareScheme, owner, card, !delay);
  const index = owner.getCards("j").indexOf(card);
  const old = card[card.cardSymbol];
  const materials = card.isViewAsCard ? (old?.cards || card.cards || []).slice() : [card];
  // 没有实体材料的虚拟判定牌用临时牌承载新牌名，洗牌时移除。
  if (!materials.length) materials.push(game.createCard(name, card.suit, card.number));
  if (old) owner.removeVirtualJudge(old);
  // 只替换判定标记，保留实体编号、花色、点数。改名本身不触发失牌、获得牌或重新置入判定区的事件。
  game.broadcastAll(function (c, material, n) {
    c.fix();
    c.remove();
    material.fix();
    const id = material.cardid;
    if (material.name !== n) material.init([material.suit, material.number, n]);
    if (id != null) material.cardid = id;
    if (material.cardSymbol) {
      delete material[material.cardSymbol];
      delete material.cardSymbol;
    }
    delete material.destiny;
    ui.special.appendChild(material);
  }, card, materials[0], name);
  const judge = get.autoViewAs({ name: delay ? name : "xumou_jsrg", isCard: true }, materials);
  trackRewrite(judge);
  owner.addVirtualJudge(judge, materials);
  // addVirtualJudge 默认插到最前面，按改名前的顺序还原。
  if (index > 0) game.broadcastAll(function (p, order) {
    const list = p.getCards("j");
    if (list.length > order) p.node.judges.insertBefore(list[0], list[order + 1] || null);
    ui.updatej(p);
  }, owner, index);
}
function renameCard(owner, card, name) {
  const pos = get.position(card);
  if (!["h", "e", "j"].includes(pos) || bound(card, owner) || card.name === name) return;
  if (pos === "j" && (card.isViewAsCard || !["delay", "special_delay"].includes(lib.card[name].type))) {
    return rewriteJudge(owner, card, name);
  }
  // 保留实体牌 id 和原来的装备栏，普通延时锦囊直接改成另一种延时锦囊。
  game.broadcastAll(function (p, c, n, zone) {
    if (!p || !c || !lib.card[n]) return;
    const id = c.cardid,
      v = c[c.cardSymbol];
    const equip = zone === "e" && v;
    if (zone !== "h") lib.shuoyeMB?.bindRewrite(p, v);
    const slots = equip ? get.subtypes(v, false) : [];
    if (equip) p.removeEquipTrigger(v, true);
    c.init([c.suit, c.number, n]);
    if (id) c.cardid = id;
    if (v && zone !== "h") {
      v.name = n;
      delete v.nature;
      if (equip) {
        v.subtypes = slots;
        delete v.skills;
        p.addEquipTrigger(v);
      }
    }
    if (c.viewAs) c.viewAs = n;
    if (zone === "e" && c.node?.name2) c.node.name2.innerHTML = get.translation(c.suit) + get.strNumber(c.number) + " " + get.translation(n);
    if (zone === "j") ui.updatej(p);
  }, owner, card, name, pos);
  if (pos !== "h") trackRewrite(card[card.cardSymbol]);
}
async function execute(p, i, e, mask, reactionTarget) {
  let pool = game.players.slice(),
    ts = [],
    t;
  if (i === 2) pool = pool.filter(x => zoneCards(x).length);
  if (i === 3) pool = pool.filter(x => x.isDamaged());
  if (i === 7) pool = pool.filter(x => canControl(x, p));
  if (i === 8) pool = pool.filter(x => !x.removed && x.isAlive() && !x.dataset.shuoyeMbDust);
  if (i === 1 && p.canMoveCard(null, false, movable) && (pool.length < 2 || (await titanAI.advise(
    p.chooseControl("交换座次", "移动牌"), () => titanAI.spaceMove(p, movable)
  ).forResult()).index === 1)) {
    mark(p, i, "phaseUseAfter");
    await prepareHit(p.moveCard(true, movable), p, 1, mask);
    return;
  }
  if (i === 6) {
    const dead = game.dead.filter(canRevive);
    if (!dead.length) return;
    // 直接点名字提交，和其他选牌的自动确认设置互不影响。同名武将用座位区分。
    const choices = dead.map((d, j) => get.translation(d) + "（" + (d.getSeatNum() || j + 1) + "号位）");
    const next = p.chooseControl(choices).set("dialogcontrol", true).set("prompt", "时间宝石·选择复活角色");
    const r = await titanAI.advise(next, () => {
      const scores = dead.map(d => titanAI.target(p, 6, d));
      return scores.indexOf(Math.max(...scores));
    }).forResult();
    t = dead[r.index];
    if (!t || !canRevive(t)) return;
    useLimited(p, "revive");
    await prepareHit(t.reviveEvent(1), p, 3, mask);
    return;
  }
  if (i === 8) {
    // 手选允许点已离场、休整中的角色，人数上限仍按场上人数计算。
    const field = pool.filter(x => x.isIn());
    const max = Math.ceil(field.length / 2);
    const prompt = "响指·选择至多" + get.cnNumber(max) + "名角色死亡（不选则随机）";
    // 选人不等台词播完。确认前不展示大手套，也不发送任何目标。
    announceSnap(p);
    ts = await targets(p, prompt, pool, 0, max, i, null, true);
    if (!ts) return;
    // 空选确认后由主机从同一批存活角色中抽取，包含先前离场者，排除发动者。
    if (!ts.length) ts = pool.filter(x => x !== p && x.isAlive() && !x.removed).randomGets(max);
    if (!ts.length) return;
    for (const x of ts) {
      if (x.isOut() && x.isAlive()) await lib.shuoyeNilu.shouguanReturn(x);
    }
    ts = ts.filter(x => x.isIn());
    if (!ts.length) return;
  } else if (i <= 7) {
    const min = i === 1 ? 2 : 1;
    const max = min;
    const prompt = names[i];
    ts = await targets(p, prompt, pool, min, max, i);
    if (!ts.length) return;
    t = ts[0];
    if (i < 6) mark(p, i, "phaseUseAfter");
    if (i === 7) mark(p, i, "roundStart");
  } else {
    t = reactionTarget;
    ts = [t];
    if (i === 14) mark(p, i, "roundStart");
    else if (i === 12 || i === 13) mark(p, i);
  }
  switch (i) {
    case 0:
      await prepareHit(t.damage(1, p, "nocard"), p, 0, mask);
      break;
    case 1:
      await impact(p, 1, ts, mask);
      game.broadcastAll(function (a, b) {
        game.swapSeat(a, b, false);
      }, ts[0], ts[1]);
      game.log(ts[0], "与", ts[1], "交换了座位");
      break;
    case 2:
      {
        let left = zoneCards(t);
        while (left.length) {
          const next = p.chooseButton(["现实·选择同改为一种牌名的牌（取消结束）", left], [1, left.length]);
          const r = await titanAI.advise(next, b => titanAI.rewriteCard(p, t, b.link)).forResult();
          if (!r.links?.length) break;
          const judge = r.links.some(c => get.position(c) === "j");
          const name = await chooseName(p, judge ? "现实·选择新牌名（判定区改成延时锦囊按新牌判定，其余视为【蓄谋】）" : "现实·选择新牌名", true, t, null, r.links);
          if (!name) break;
          const selected = left.filter(c => r.links.includes(c));
          if (!selected.length) break;
          await impact(p, 2, [t], mask);
          for (const c of selected) renameCard(t, c, name);
          left = left.filter(c => !selected.includes(c));
        }
        break;
      }
    case 3:
    case 15:
      if (!t?.isIn()) break;
      {
        const skipped = (t === p ? [p] : [p, t]).filter(skipNextTurn);
        if (skipped.length) game.log(skipped, "将跳过下个回合");
      }
      await prepareHit(t.recover(1, p), p, 3, mask);
      break;
    case 4:
      {
        const n = await chooseName(p, "心灵·选择要使用的牌", false, t);
        if (n) {
          const card = { name: n, isCard: true };
          const pool = mindTargets({ card, player: t });
          const [who] = await targets(p, "心灵·为" + get.translation(t) + "指定【" + get.translation(n) + "】的唯一目标", pool, 1, 1, 14, card);
          if (!who || !t.isIn()) break;
          const chosen = [who];
          if (isPaired(card)) {
            const next = await chooseDestination(p, card, t, who);
            if (!next) break;
            chosen.push(next);
          }
          await impact(p, 4, [t], mask);
          await t.useCard({ card, cards: [], targets: chosen, addCount: false });
        }
        break;
      }
    case 5:
      await impact(p, 5, [t], mask);
      t.storage.shuoye_mb_return = p;
      t.addSkill("shuoye_mb_return");
      break;
    case 7:
      await impact(p, 5, [t], mask);
      t.storage.shuoye_mb_pending = p;
      t.addSkill("shuoye_mb_pending");
      // waitNext 在当前事件返回后 shift 队首。不要 unshift 到正在执行的回合前面。
      t.insertPhase("shuoye_mb_pending");
      break;
    case 8: {
      const ownerStorage = p.storage;
      useLimited(p, "snap");
      await announceSnap(p, ts);
      // 选定的角色已经按顺序化灰。第一名角色的 dieAfter 就可能判胜，先让所有端留住消失状态。
      game.broadcastAll(function (targets) {
        for (const target of targets) lib.shuoyeMB?.fadeTitanDead?.(target, true);
      }, ts);
      for (const x of ts) {
        if (x.isIn()) await lib.shuoyeDihuang.forceDeath(x, p);
        // 确认死亡才转为不可选的离场状态。未阵亡则撤掉临时遮罩。
        game.broadcastAll(function (target) {
          lib.shuoyeMB?.fadeTitanDead?.(target);
        }, x);
        if (x.isDead()) game.addVideo("shuoyeMbDust", x);
      }
      // 发动者可能选自己。替补复用原座位，uninit 已重建 storage，不能由新将支付代价。
      if (p.isIn() && p.storage === ownerStorage) {
        const cost = snapCost(p);
        if (cost > 0) await p.loseHp(cost).set("shuoyeWjForce", !!lib.shuoyeWj?.isXujie(p));
      }
      break;
    }
    case 9:
    case 10:
      prepareHit(e, p, 0, mask);
      e.num += i === 9 ? 1 : -1;
      break;
    case 11:
      await prepareHit(p.discardPlayerCard(t, "he", true), p, 0, mask, [t]);
      break;
    case 12:
      {
        const use = e.name === "useCard" ? e : e.getParent("useCard", true);
        if (!use) break;
        const n = await chooseName(p, "现实·修改来牌名称", false, use.player, use.targets);
        if (!n || n === use.card.name) break;
        const card = { name: n, isCard: true };
        if (isPaired(card)) {
          if (!await assignDestinations(p, use, card, use.targets)) break;
        } else if (isPaired(use.card)) {
          delete use.addedTargets;
          delete use.addedTarget;
          delete use._targets;
          delete use.target;
        }
        await impact(p, 2, [t], mask);
        use.card.name = n;
        delete use.card.nature;
        game.log("现实宝石将牌名改为", get.translation(n));
        break;
      }
    case 13:
      {
        const draw = e.name === "draw";
        const extra = draw ? null : e.name === "gain" ? ui.cardPile.firstChild :
          t.getCards("he", c => !e.cards.includes(c) && lib.filter.cardDiscardable(c, t, "shuoye_mb_react"))[0];
        const action = timeLabel(e);
        const add = (draw || extra && !e.cards.includes(extra)) && (await titanAI.advise(
          p.chooseControl("+1", "-1").set("prompt", "时间宝石 · " + action + "，调整数量")
            .set("choice", titanAI.timeSign(p, e)), () => titanAI.timeSign(p, e)
        ).forResult()).index === 0;
        // 加减只表示数量变化。减摸依旧是获得牌，增加弃置依旧是失去牌。
        const caption = action + (add ? " +1" : " -1");
        await impact(p, 3, [t], mask, undefined, caption);
        game.log(p, "发动了", "#g【时间宝石】", "令", t, e.name === "lose" ? "失去牌数" : "获得牌数", add ? "+1" : "-1");
        if (draw) e.num = Math.max(0, e.num + (add ? 1 : -1));
        else if (add) e.cards.push(extra);
        else {
          const removed = e.cards.pop();
          // 天力开局未获得的装备由 gainGear 统一处理。
          if (e.name === "gain" && removed?.original === "c" && !removed.parentNode) {
            ui.cardPile.insertBefore(removed, ui.cardPile.firstChild);
            game.updateRoundNumber();
          }
          if (!e.cards.length) e.cancel();
        }
        break;
      }
    case 14:
      {
        const pool = mindTargets(e);
        if (!pool.length) break;
        const list = await targets(p, "心灵·重新指定目标", pool, 1, pool.length, 14, e.card);
        if (list.length) {
          if (isPaired(e.card) && !await assignDestinations(p, e, e.card, list)) break;
          await impact(p, 4, list, mask);
          redirect(e, list);
        }
        break;
      }
  }
}
// 天力属于武将，手套的按钮只随装备生效。客机只收回收是否可用和可选宝石编号。
const recoverId = "shuoye_mb_tianli_use",
  activeId = "shuoye_mb_glove_use",
  bossActiveId = "shuoye_mb_boss_glove_use";
const activeFor = p => isBoss(p) ? bossActiveId : activeId;
function choiceCount(opts, limited) {
  return limited ? new Set(opts.map(i => stoneBits[i])).size : opts.length;
}
// 客机会执行这个筛选器，所需数据随选择事件下发。允许先取消再改选同一颗的另一项。
function filterStoneButton(button) {
  const e = _status.event, i = Number(button.link);
  const bits = e.mbStoneBits;
  return e.mbStoneOptions.includes(i) && (!bits || !ui.selected.buttons.some(b => b !== button && bits[b.link] === bits[i]));
}
function limitChoices(next, opts, limited) {
  return next.set("complexSelect", true).set("mbStoneOptions", opts)
    .set("mbStoneBits", limited ? stoneBits : null).set("filterButton", filterStoneButton);
}
// 房主按选择顺序复核。主动效果已付费，断线时从其余合法项补齐。触发效果只为有效选择付费。
function selectedEffects(links, opts, cap, limited, fill = false) {
  const choices = new Map();
  const list = Array.isArray(links) ? links : [];
  for (const link of fill ? list.concat(opts) : list) {
    const i = Number(link);
    const key = limited ? stoneBits[i] : i;
    if (!opts.includes(i) || choices.has(key)) continue;
    choices.set(key, i);
    if (choices.size === cap) break;
  }
  return [...choices.values()];
}
function menu(p) {
  if (game.online && _status.event?.shuoyeMbMenu) return _status.event.shuoyeMbMenu;
  const opts = available(p);
  return { opts, cap: Math.min(choiceCount(opts, yangLimited(glove(p)?.name)), count(p)) };
}
function botPlan(p) {
  return titanAI.plan(p, menu, movable, canControl, yangLimited(glove(p)?.name) ? stoneBits : null, activeFor(p));
}
function botRecovery(p) {
  return titanAI.recoveryPlan(p, salvage, recoverId);
}
function validCost(p, cs, skill) {
  const owned = p.getCards("he");
  return cs.every(c => owned.includes(c) && lib.skill[skill].filterCard(c, p));
}
function label(i) {
  const [gem, action] = names[i].split("·");
  const color = i === 8 ? snapColor : gemColors[levels[i] - 1];
  return '<div class="popup text textbutton" style="padding:5px 9px;line-height:1.45"><span style="color:' + color + ';text-shadow:0 0 7px ' + color + '77">◆ ' + gem + (action ? "宝石" : "") + '</span>' + (action ? "　" + action : "") + '</div>';
}
async function recoverItem(p, candidates) {
  // 费用结算可能改变牌的位置。不能把刚付掉的专属装备当成本次要拿回的牌。
  const list = salvage(p).filter(c => candidates.includes(c));
  if (!list.length) return;
  const next = p.chooseButton(["天力·选择获得一件装备", list], true);
  const r = await titanAI.advise(next, b => titanAI.recovery(p, b.link), b => get.value(b.link)).forResult();
  const c = r.links?.[0];
  if (!list.includes(c) || !salvage(p).includes(c)) return;
  fx(p, 7, [], ids.indexOf(c.name) + 1, 0, (1 << (c.storage?.mbStones || 0)) - 1);
  await gainGear(p, [c]);
}
const payment = {
  enable: "phaseUse",
  position: "he",
  discard: false,
  lose: false,
  delay: false,
  manualConfirm: true
};
const recoverSkill = {
  ...payment,
  prompt: "天力 · 弃置一张牌，选择获得游戏内一件不在你手牌或装备区的专属装备。",
  selectCard: 1,
  onChooseToUse(e) {
    if (_status.connectMode && !game.online && e.type === "phase") e.set("shuoyeMbRecover", salvage(e.player).length > 0);
  },
  filter(e, p) {
    if (busy.has(p) || !p.hasSkill("shuoye_mb_tianli")) return false;
    if (game.online ? !e.shuoyeMbRecover : !salvage(p).length) return false;
    return p.countCards("he", c => lib.filter.cardDiscardable(c, p, recoverId)) > 0;
  },
  filterCard(c, p) {
    return lib.filter.cardDiscardable(c, p, recoverId);
  },
  check(c) {
    const p = _status.event.player;
    return titanAI.automated(p) ? titanAI.payment(botRecovery(p), c) : 7 - get.value(c, p);
  },
  async content(event, trigger, player) {
    const cs = event.cards || [];
    if (cs.length !== 1 || !player.hasSkill("shuoye_mb_tianli") || !validCost(player, cs, recoverId)) return;
    const candidates = salvage(player);
    if (!candidates.length) return;
    busy.add(player);
    try {
      const cost = player.discard(cs).set("mbCost", true);
      await cost;
      if (!player.isIn() || !cs.every(c => cost.done?.cards2?.includes(c))) return;
    } finally {
      busy.delete(player);
    }
    await recoverItem(player, candidates);
  },
  ai: {
    order(item, p) {
      return titanAI.automated(p) ? botRecovery(p).order : 6;
    },
    result: {
      player(p) {
        return titanAI.automated(p) ? Number(botRecovery(p).count > 0) : 1;
      }
    }
  }
};
async function pickGems(p, opts, num, paid, priorities, limited) {
  const buttons = opts.map(i => [String(i), label(i)]);
  const prompt = "无限手套 · 已弃" + get.cnNumber(paid) + "张，请选择" + get.cnNumber(num) + "项宝石效果" +
    (limited && num > 1 ? "（每颗宝石至多一项）" : "");
  const next = p.chooseButton([prompt, [buttons, "textbutton"]], true, num);
  if (limited) limitChoices(next, opts, true);
  const score = {
    0: 8,
    1: 1,
    2: 2,
    3: game.hasPlayer(t => t.hp < 2 && t.isDamaged() && get.attitude(p, t) > 0) ? 9 : 0.1,
    4: 6,
    5: 5,
    6: 3,
    7: 2,
    8: p.hp > snapCost(p) ? 10 : 0.1
  };
  next.set("mbPriority", score);
  // 弃置可能被其他技能改动。到选宝石时再按实际剩下的牌评估现实宝石。
  let reality;
  const r = await titanAI.advise(next, b => {
    if (priorities && b.link === "2") return reality ??= titanAI.realityAfter(p);
    return (priorities || score)[b.link] || 0;
  }, b => _status.event.mbPriority[b.link] || 0).forResult();
  return selectedEffects(r.links, opts, num, limited, true);
}
const menuSkill = {
  ...payment,
  onChooseToUse(e) {
    if (_status.connectMode && !game.online && e.type === "phase") e.set("shuoyeMbMenu", menu(e.player));
  },
  prompt(e, p) {
    const { cap } = menu(p);
    return "先弃置" + (cap === 1 ? "一" : "至多" + get.cnNumber(cap)) + "张牌，再选择等量宝石效果。";
  },
  filter(e, p) {
    return menu(p).cap > 0 && (!game.online || canPay(p, activeFor(p)));
  },
  filterCard(c, p) {
    return gloveFee(c, p, activeFor(p));
  },
  selectCard() {
    return [1, menu(_status.event.player).cap];
  },
  check(c) {
    const p = _status.event.player;
    if (titanAI.automated(p)) return titanAI.payment(botPlan(p), c);
    return ui.selected.cards.length ? 0 : 7 - get.value(c, p);
  },
  async content(event, trigger, player) {
    const p = player, cs = Array.from(new Set(event.cards || []));
    const { opts, cap } = menu(p);
    if (!cs.length || cs.length > cap || !validCost(p, cs, activeFor(p))) return;
    // 支付前记录版本，确认发动后才占用本轮次数。
    const ownerStorage = p.storage;
    const limited = yangLimited(glove(p)?.name);
    const priorities = titanAI.automated(p) ? botPlan(p).scores : null;
    busy.add(p);
    let chosen;
    try {
      const cost = p.discard(cs).set("mbCost", "glove");
      await cost;
      const paid = paidCount(cost, cs);
      if (!p.isIn() || p.storage !== ownerStorage || !paid) return;
      chosen = await pickGems(p, opts, Math.min(paid, cap), paid, priorities, limited);
    } finally {
      busy.delete(p);
    }
    if (!chosen.length) return;
    if (limited) spendStones(p, chosen);
    const mask = chosen.reduce((m, i) => i === 8 ? 63 : m | stoneBits[i], 0);
    for (const i of chosen) {
      if (_status.over || !p.isIn() || p.storage !== ownerStorage) break;
      await execute(p, i, null, mask);
    }
  },
  ai: {
    order(item, p) {
      return titanAI.automated(p) ? botPlan(p).order : 6;
    },
    result: {
      player(p) {
        if (titanAI.automated(p)) return botPlan(p).count > 0 ? 1 : 0;
        const { opts } = menu(p);
        if (opts.includes(8) && p.hp > snapCost(p)) return 3;
        const saving = opts.includes(3) && game.hasPlayer(t => t.hp < 2 && t.isDamaged() && get.attitude(p, t) > 0);
        return saving || opts.some(i => [0, 4, 5].includes(i)) ? 1 : 0;
      }
    }
  }
};
// 客机只回传选择，房主在真正弃牌前再核对归属、费用和正在失去的牌。
async function payReaction(p, id, reserved, amount, prompt, priority, rate) {
  const choice = p.chooseToDiscard("he", amount, "chooseonly", function (c) {
    return !_status.event.mbReserved.includes(c);
  }, prompt).set("mbCost", "glove").set("mbReserved", reserved).set("mbPriority", priority);
  const pay = await titanAI.advise(choice, rate, c => _status.event.mbPriority - get.value(c)).forResult();
  if (!pay.bool || !p.isIn() || pay.cards?.length !== amount || new Set(pay.cards).size !== amount) return false;
  const owned = p.getCards("he");
  if (!pay.cards.every(c => owned.includes(c) && !reserved.includes(c) && gloveFee(c, p, id))) return false;
  const cost = p.discard(pay.cards).set("mbCost", "glove").set("discarder", p);
  await cost;
  return p.isIn() && paidCount(cost, pay.cards) >= amount;
}
async function react(p, e, n) {
  const choices = reaction(e, p, n);
  if (!choices.length) return;
  markReactionHandled(e, p);
  // 心灵先改目标时，力量仍对本次触发时的唯一目标弃牌。
  const originalTarget = e.name === "useCard" ? e.targets[0] : e.target;
  const targetFor = i => i === 11 ? originalTarget : i === 12 ? p : e.player;
  const priorityFor = i => {
    const t = targetFor(i);
    const friendly = get.attitude(p, t) > 0;
    if (i === 15 && (p === t || friendly)) return 12;
    if (i === 10 || !friendly && (i === 9 || i === 11)) return 7;
    return 0;
  };
  const reserved = p.getCards("he", c => isGlove(c) || e.name === "lose" && e.cards?.includes(c));
  const id = gloveSkill(p);
  const limited = yangLimited(glove(p)?.name);
  busy.add(p);
  try {
    if (choices.length > 1) {
      const fees = p.getCards("he", c => !reserved.includes(c) && lib.filter.cardDiscardable(c, p, id));
      const amount = Math.min(choiceCount(choices, limited), fees.length);
      if (!amount) return;
      // 仅在本机托管评分时计算。第二项要按第二张可弃牌估价，不能重复使用同一张便宜牌。
      const scores = new Map();
      const score = (i, index) => {
        if (!scores.has(i)) scores.set(i, fees.map(titanAI.react(p, i, e, limited)).sort((a, b) => b - a));
        return scores.get(i)[index] ?? -1;
      };
      const ask = p.chooseBool("无限手套同时触发了多个效果，是否发动？").set("choice", true);
      const yes = await titanAI.advise(ask, () => choices.some(i => score(i, 0) > 0), () => true).forResult();
      if (!yes.bool) return;
      const buttons = choices.map(i => [String(i), label(i)]);
      const select = limitChoices(p.chooseButton(["无限手套 · 依次选择要发动的效果", [buttons, "textbutton"]], true, [1, amount]), choices, limited)
        .set("filterOk", function () {
          return ui.selected.buttons.length > 0;
        });
      const picked = await titanAI.advise(select, button => {
        const i = Number(button.link);
        // 防守时只取改名与重选目标中收益更高的一项，避免把转给敌人的【杀】再改成【桃】。
        if ((i === 12 || i === 14) && ui.selected.buttons.some(b => b.link === "12" || b.link === "14")) return -1;
        return score(i, ui.selected.buttons.length);
      }, () => 0).forResult();
      const order = selectedEffects(picked.links, choices, amount, limited);
      if (!order.length) return;
      const priority = Math.max(...order.map(priorityFor));
      const prompt = "无限手套 · 选择弃置" + get.cnNumber(order.length) + "张牌";
      const rates = order.map(i => titanAI.react(p, i, e, limited));
      if (!await payReaction(p, id, reserved, order.length, prompt, priority, c => Math.max(...rates.map(rate => rate(c))))) return;
      if (limited) spendStones(p, order);
      p.logSkill(id);
      for (const i of order) {
        if (!p.isIn()) break;
        await execute(p, i, e, stoneBits[i], targetFor(i));
      }
      return;
    }
    const i = choices[0];
    const priority = priorityFor(i);
    const effect = i === 13 ? "时间宝石 · " + timeLabel(e) + "，调整牌数" : names[i];
    const prompt = "无限手套 · " + effect + "，是否弃置一张牌发动？";
    if (!await payReaction(p, id, reserved, 1, prompt, priority, titanAI.react(p, i, e, limited))) return;
    if (limited) spendStones(p, [i]);
    p.logSkill(id);
    await execute(p, i, e, stoneBits[i], targetFor(i));
  } finally {
    busy.delete(p);
  }
}
// 有些无效技能会把 targets 清空。只在主机保存原目标，不向牌和客机挂事件对象。
const bladeTargets = new WeakMap(),
  bladeCues = new WeakMap(),
  pierced = new WeakSet();
// 只认这次破防恢复的牌或补结算的伤害。护甲已经抵扣，血条将在本次 update 刷新。
if (lib.hooks?.checkUpdate && !lib.hooks.checkUpdate.some(fn => fn.name === "shuoyeBladeImpact")) {
  lib.hooks.checkUpdate.push(function shuoyeBladeImpact(target) {
    const change = _status.event;
    if (change?.name !== "changeHp" || change.player !== target || game.online || _status.video) return;
    const damage = change.parent;
    if (damage?.name !== "damage" || damage.player !== target || damage.unreal || !(change.num < 0 || change.hujia > 0)) return;
    const scope = bladeCues.has(damage) ? damage : damage.parent;
    const hit = bladeCues.get(scope);
    if (!hit || hit.target !== target || hit.source !== damage.source || hit.card !== damage.card) return;
    bladeCues.delete(scope);
    game.broadcastAll(function (p, t, cue) {
      try {
        lib.shuoyeMB?.landBlade?.(p, t, cue, !!lib.config.low_performance);
      } catch (e) {
        console.warn("朔夜·双刃刀命中", e);
      }
    }, hit.source, target, hit.cue);
  });
}
function redirect(use, list) {
  use.targets.splice(0, use.targets.length, ...list);
  // 改选之后若又被整张无效，双刃刀应对最后指定的目标结算。
  if (bladeTargets.has(use)) bladeTargets.set(use, list.slice());
}
function voidTargets(use) {
  if (use.all_excluded || use._cancelled) return use.targets?.length ? use.targets : bladeTargets.get(use) || [];
  // cancel() 可能直接跳过 useCardToEnd/Omitted，仅留下具体牌事件的 _cancelled。
  return (use.childEvents || []).filter(e => e.type === "card" && e._cancelled && !pierced.has(e)).map(e => e.target);
}
async function forceDamage(p, t, e, hit) {
  const num = Math.max(1, e.num || e.original_num || 1);
  const damage = t.damage({
    source: p,
    num,
    card: e.card,
    cards: e.cards || [],
    nature: e.nature,
    mbPierced: true
  });
  // 保留真实伤害、护甲、伤害历史与濒死结算，只略过已经执行过的免伤窗口。
  const trigger = damage.trigger;
  Object.defineProperty(damage, "trigger", {
    configurable: true,
    value: function (name) {
      if (name === "damageBefore" || name.startsWith("damageBegin")) return;
      return trigger.call(this, name);
    }
  });
  bladeCues.set(damage, hit);
  await damage;
}
async function forceCard(p, t, e, hit) {
  const use = e.name === "useCard" ? e : e.getParent("useCard");
  const info = get.info(e.card, false);
  if (!info?.content) return;
  const next = game.createEvent(e.card.name, false);
  Object.assign(next, use.customArgs?.default, use.customArgs?.[t.playerid], {
    player: p,
    target: t,
    targets: [t],
    type: "card",
    card: e.card,
    cards: e.cards || [],
    num: 0,
    directHit: true,
    baseDamage: use.baseDamage || 1,
    mbPierced: true
  });
  next.setContent(info.content);
  bladeCues.set(next, hit);
  await next;
}
export const skills = {
  _shuoye_mb_farewell: farewell,
  _shuoye_mb_impact: stoneImpact,
  // 【殁亡】会在 dieBefore 预留休整，跳过本体的胜负判定。禁止休整时仍要正常结算阵亡。
  // 【兆乱】也会设置 reserveOut，它延后的是身份结算，保留这条路径。
  _shuoye_mb_space_rest: {
    charlotte: true,
    silent: true,
    forceDie: true,
    trigger: { player: "dieBegin" },
    filter(event, player) {
      return event.reserveOut && event.excludeMark?.includes("mbdanggu") && !player.storage.pszhaoluan_pending && !!spaceOwner(player);
    },
    async content(event, trigger, player) {
      if (!stopExit(player)) return;
      trigger.reserveOut = false;
      trigger.excludeMark.remove("mbdanggu");
      delete trigger.noDieAudio;
    }
  },
  // 虚界技会放行部分离场目标。按引擎修正顺序排在它之后，只排除响指化灰者。
  _shuoye_mb_dust: {
    charlotte: true,
    priority: 10000,
    mod: {
      playerEnabled(card, player, target) {
        if (target?.dataset?.shuoyeMbDust) return false;
      },
      targetEnabled(card, player, target) {
        if (target?.dataset?.shuoyeMbDust) return false;
      }
    }
  },
  shuoye_mb_scene: sceneSkill,
  shuoye_mb_tianli: {
    init: primeTitan,
    group: [recoverId, "shuoye_mb_draw", "shuoye_mb_scene"],
    derivation: ids,
    // 单机手气卡在 gameDraw 内结算，联机换牌在其后。首次 phaseBefore 早于首轮 roundStart。
    trigger: {
      global: "phaseBefore"
    },
    forced: true,
    filter(event, player) {
      return game.phaseNumber === 0 && !player.storage.shuoye_mb_tianli_given;
    },
    async content(event, trigger, player) {
      // 首个回合若在计数前被取消，下一次 phaseBefore 不能再发一套。
      player.storage.shuoye_mb_tianli_given = true;
      const full = fullStonesEnabled();
      fx(player, 7);
      const cards = ids.map((id, i) => game.createCard2(id, suits[i], 5));
      for (const card of cards) issuedGear.add(card);
      await gainGear(player, cards);
      // 等实际装备结算完再进入 roundStart。被转移的牌不追回，槽位被废时留在手里。
      for (const index of openingOrder) {
        const card = cards[index];
        if (!player.isIn() || player.isMin()) break;
        if (player.getCards("h").includes(card) && player.canEquip(card, true)) await player.equip(card);
      }
      if (full) {
        // 跟随开局发出的实体牌。即便装备事件被取消，弃牌堆里的原牌也有六石与响指。
        syncStones(player, 7, cards[2]);
        if (glove(player) === cards[2]) player.markSkill(gloveSkill(player));
        fullStoneFx(player);
      }
    }
  },
  shuoye_mb_draw: {
    forced: true,
    trigger: { player: "phaseDrawBegin2" },
    filter(event, player) {
      return !event.numFixed && normalStones(player) > 0;
    },
    async content(event, trigger, player) {
      trigger.num += normalStones(player);
    }
  },
  [recoverId]: recoverSkill,
  [activeId]: menuSkill,
  shuoye_mb_blade_watch: {
    equipSkill: true,
    silent: true,
    firstDo: true,
    trigger: {
      player: "useCard0"
    },
    filter: e => e.targets?.length && get.tag(e.card, "damage"),
    async content(event, trigger) {
      bladeTargets.set(trigger, trigger.targets.slice());
    }
  },
  shuoye_mb_blade_skill: {
    equipSkill: true,
    // 只拿到刀或战甲的角色也可能重连。后续卸装需按同一张虚拟牌移除技能。
    init() { lib.shuoyeEquipSync?.track(); },
    forced: true,
    group: "shuoye_mb_blade_watch",
    trigger: {
      player: ["shaMiss", "eventNeutralized", "useCardToExcluded", "useCardToIgnored", "useCardToOmitted", "useCardToCancelled", "useCardCancelled", "useCardAfter", "useCardToEnd"],
      source: ["damageCancelled", "damageZero"]
    },
    filter(e, p, n) {
      if (!e.card || !get.tag(e.card, "damage") || e.mbPierced || pierced.has(e)) return false;
      if (n === "useCardAfter" || n === "useCardCancelled") return voidTargets(e).some(t => t?.isIn());
      if (n === "useCardToEnd" && !e._cancelled) return false;
      return (n.startsWith("damage") ? e.player : e.target)?.isIn();
    },
    async content(event, trigger, player) {
      const n = event.triggername;
      const targets = n === "useCardAfter" || n === "useCardCancelled" ? voidTargets(trigger) : [n.startsWith("damage") ? trigger.player : trigger.target];
      pierced.add(trigger);
      const live = Array.from(new Set(targets)).filter(t => t?.isIn());
      if (!live.length) return;
      const cue = ++nextCue;
      fx(player, 8, live, 0, 0, 0, cue);
      for (const t of live) {
        const hit = { cue, source: player, target: t, card: trigger.card };
        t.addTempSkill("baiban", {
          global: "phaseAfter"
        });
        if (n === "shaMiss" || n === "eventNeutralized") bladeCues.set(trigger, hit);
        if (n === "shaMiss") {
          trigger.untrigger();
          trigger.trigger("shaHit");
          trigger._result.bool = false;
          trigger._result.result = null;
        } else if (n === "eventNeutralized") {
          trigger.unneutralize();
        } else if (n.startsWith("damage")) {
          await forceDamage(player, t, trigger, hit);
        } else {
          await forceCard(player, t, trigger, hit);
        }
      }
    }
  },
  shuoye_mb_armor_skill: {
    equipSkill: true,
    init() { lib.shuoyeEquipSync?.track(); },
    direct: true,
    // 同为 damageBegin4，先询问力量宝石，再按剩余伤害和可弃牌重新检查战甲。
    priority: -1,
    trigger: {
      player: "damageBegin4"
    },
    filter(e, p) {
      // 作者包【叛徒】另建伤害反击，原战甲的 mbReflected 不会自动传给它。
      // 这次反击仍正常扣血，只禁止同一件战甲对自己的反伤再反一次。
      if (e.parent?.name === "_zzpt2" && e.parent._trigger?.mbReflected && e.parent._trigger.source === p) return false;
      return e.num > 0 && !e.mbReflected && (e.card ? p.countCards("he", c => get.name(c, p) === e.card.name && lib.filter.cardDiscardable(c, p, "shuoye_mb_armor_skill")) : e.source?.isIn());
    },
    async content(event, trigger, player) {
      if (trigger.card) {
        // 联机把 {name: "sha"} 识别成虚拟牌并补上 storage、cards，导致按对象筛牌时一张也选不了。
        const cost = player.chooseToDiscard("he", 1, function (c, owner) {
          return get.name(c, owner) === _status.event.mbIncomingName;
        }, "泰坦战甲·弃置一张同名牌令伤害-1").set("mbIncomingName", trigger.card.name).set("mbCost", true);
        const r = await titanAI.advise(cost, c => titanAI.armor(player, trigger, c), c => 9 - get.value(c)).forResult();
        if (!r.bool || !paidCount(cost, r.cards)) return;
        trigger.num--;
        fx(player, 9, [player]);
      } else {
        if (!(await player.chooseBool("泰坦战甲·令来源受到一点伤害").set("choice", get.attitude(player, trigger.source) < 0).forResult()).bool) return;
        fx(player, 9, [trigger.source]);
        await trigger.source.damage(1, player, "nocard").set("mbReflected", true);
      }
    }
  },
  shuoye_mb_glove_skill: {
    equipSkill: true,
    group: ["shuoye_mb_round", "shuoye_mb_react", activeId],
    mod: {
      cardDiscardable(card, player) {
        if (!isGlove(card)) return;
        // 绯红之王等会在 loseBefore 追加费用，限制只跟随这次手套支付。
        const cost = _status.event?.getParent?.("discard", true);
        if (cost?.mbCost === "glove" && cost.player === player) return false;
      }
    },
    mark: true,
    marktext: "∞",
    intro: {
      markcount(s, p) {
        return count(p);
      },
      content(s, p) {
        const card = glove(p);
        const progress = card?.storage || {};
        const n = progress.mbStones || 0;
        const status = !progress.mbSnapUnlocked ? "未解锁" : p.awakenedSkills.includes(limit(p, "snap")) ? "已发动" : "已解锁";
        const used = usedStones(p);
        const owned = gems.slice(0, n).map((name, i) => colored(name + (used & (1 << i) ? "（本轮已用）" : ""), i)).join(" · ");
        return "已收集 " + n + "/6　响指" + status + (owned ? "<br>" + owned : "") + "<br>" + description(card?.name, progress);
      }
    },
    init(player) {
      const card = glove(player);
      if (card?.storage?.mbStones >= 2) rememberExits(card);
      if (card?.storage?.mbStones >= 4) protectPhase(_status.event?.getParent?.("phase", true, true));
      primeTitan(player);
      trackStatus();
      lib.shuoyeEquipSync?.track();
    }
  },
  shuoye_mb_round: {
    equipSkill: true,
    trigger: {
      global: "roundStart"
    },
    forced: true,
    filter(e, p) {
      return glove(p) && !snapReady(p);
    },
    async content(event, trigger, player) {
      const previous = count(player);
      const n = Math.min(previous + 1, gems.length);
      const complete = n === gems.length;
      syncStones(player, complete ? 7 : n);
      player.markSkill(gloveSkill(player));
      if (previous < n) {
        game.log(player, "收集了", gems[n - 1] + "宝石");
        fx(player, n - 1, [], n);
      }
      if (complete) {
        // 分两段广播，避免解锁画布抢掉灵魂镶嵌。旧局六石进度只补解锁，不再收集。
        if (previous < n) await new Promise(resolve => setTimeout(resolve, 2050));
        game.log(player, "解锁了", "【响指】");
        fx(player, 4, [], 7, 63);
      }
    }
  },
  shuoye_mb_react: {
    equipSkill: true,
    direct: true,
    trigger: {
      source: "damageBegin1",
      player: ["damageBegin4", "useCardToPlayered"],
      target: "useCardToTarget",
      global: ["useCard", "drawBegin", "gainBefore", "loseBefore", "dying"]
    },
    filter(e, p, n) {
      return reaction(e, p, n).length > 0;
    },
    async content(event, trigger, player) {
      const restore = keepCallbacksLocal(trigger);
      try {
        await react(player, trigger, event.triggername);
      } finally {
        restore?.();
      }
    }
  },
  shuoye_mb_skip: {
    charlotte: true,
    forced: true,
    mark: true,
    marktext: "停",
    intro: { content: "跳过下个回合" },
    firstDo: true,
    trigger: { player: "phaseBeforeEnd" },
    filter(e, p) {
      return skipGivenIn.get(p) !== e;
    },
    async content(event, trigger, player) {
      player.removeSkill("shuoye_mb_skip");
      // 换将、复活或重连后可能还带着旧标记，支付前再核对一次本体。
      if (lib.shuoyeWj?.hasInnateXujie(player)) return;
      player.phaseSkipped = true;
      // 轮次与本回合历史已由本体建立，保持翻面跳过回合相同的历史标记。
      for (const seat of game.players.concat(game.dead)) {
        seat.getHistory().isSkipped = true;
        seat.getStat().isSkipped = true;
      }
      game.log(player, "跳过了本回合");
      trigger.cancel();
    },
    onremove(p) {
      skipGivenIn.delete(p);
    }
  },
  shuoye_mb_return: {
    charlotte: true,
    mark: true,
    marktext: "噬",
    intro: {
      content: "下次伤害牌目标改为自己"
    },
    forced: true,
    lastDo: true,
    trigger: {
      player: "useCard"
    },
    filter: e => e.card && get.tag(e.card, "damage") && e.targets,
    onremove: true,
    async content(event, trigger, player) {
      const source = player.storage.shuoye_mb_return || player;
      player.removeSkill("shuoye_mb_return");
      await impact(source, 5, [player], 1 << 5);
      redirect(trigger, [player]);
    }
  },
  shuoye_mb_pending: {
    charlotte: true,
    silent: true,
    firstDo: true,
    trigger: {
      player: ["phaseBefore", "phaseCancelled"]
    },
    onremove: true,
    filter: e => e.skill === "shuoye_mb_pending",
    async content(event, trigger, player) {
      const owner = player.storage.shuoye_mb_pending;
      player.removeSkill("shuoye_mb_pending");
      if (event.triggername === "phaseBefore") beginControl(player, owner);
    }
  },
  shuoye_mb_route: routeSkill,
  shuoye_mb_control: {
    charlotte: true,
    group: "shuoye_mb_route",
    mark: true,
    marktext: "控",
    intro: {
      content: "额外回合由灵魂宝石操控"
    },
    forceDie: true,
    silent: true,
    lastDo: true,
    trigger: {
      player: ["phaseAfter", "phaseCancelled", "dieAfter"],
      global: "dieBegin"
    },
    filter(e, p, n) {
      return n !== "dieBegin" || e.player === p._trueMe;
    },
    mod: {
      playerEnabled(c, p, t) {
        if (p === t && ["basic", "trick"].includes(get.type(c))) return true;
      },
      targetInRange(c, p, t) {
        if (p === t && ["basic", "trick"].includes(get.type(c))) return true;
      }
    },
    async content(event, trigger, player) {
      player.removeSkill("shuoye_mb_control");
    },
    onremove: endControl
  },
  // 只记录手套的限定次数。发动后不在武将技能栏追加灰色条目。
  shuoye_mb_snap: {
    audio: titanAudio(0),
    nopop: true,
    limited: true,
    unique: true,
    charlotte: true
  },
  shuoye_mb_revive: {
    nopop: true,
    limited: true,
    unique: true,
    charlotte: true
  }
};
skills[yangKey] = {
  charlotte: true,
  onremove(p) {
    // 阵亡会清除临时技能。保留本轮记录，避免同轮复活并重新装备后重复发动。
    if (_status.event?.name === "die" && p.isDead() && p.storage[yangKey]) {
      mark(p, "yang", "roundStart");
      return;
    }
    syncUsedStones(p, 0);
  }
};
for (const k of names.keys()) skills["shuoye_mb_used_" + k] = {
  charlotte: true
};
for (const [k, v] of Object.entries({
  start: "天力",
  round: "无限手套",
  react: "无限手套",
  pending: "灵魂宝石"
})) translates["shuoye_mb_" + k] = v;

// 挑战模式用独立的牌名和技能名。不要修改通用装备的 shuoyeXujie，
// 否则挑战方的普通灭霸、从其手中拿到装备的角色也会获得虚界效果。
const xujie = {
  shuoyeXujie: true,
  persevereSkill: true
};
const bossGlove = "shuoye_mb_boss_glove_skill";
const bossStones = player => bossGloveOf(player)?.storage?.mbStones || 0;
skills.shuoye_mb_boss_scene = { ...sceneSkill, ...xujie };
skills.shuoye_mb_boss_tianli = {
  ...xujie,
  init(player) {
    primeTitan(player);
    bindBossGear(player);
  },
  fixed: true,
  locked: true,
  forced: true,
  firstDo: true,
  trigger: {
    global: "gameStart"
  },
  derivation: bossIds,
  group: ["shuoye_mb_boss_guard", "shuoye_mb_boss_draw", "shuoye_mb_boss_scene"],
  async content(event, trigger, player) {
    const full = fullStonesEnabled();
    fx(player, 7);
    const cards = bossIds.map((name, i) => player.getEquip(name) || game.createCard2(name, suits[i], 5));
    for (const i of openingOrder) {
      if (!player.getEquip(bossIds[i])) await player.equip(cards[i]);
    }
    game.broadcastAll(function (p) {
      lib.shuoyeMB?.bindBossGear?.(p);
    }, player);
    if (full) {
      const equipped = player.getEquip(bossIds[2]);
      syncStones(player, 7, equipped || cards[2]);
      if (equipped) player.markSkill(bossGlove);
      fullStoneFx(player);
    }
  },
  mod: {
    maxHandcard(player, num) {
      return num + bossStones(player);
    },
    cardUsable(card, player, num) {
      if (card.name === "sha") return num + bossStones(player);
    },
    canBeGained(card, source, owner) {
      if (bound(card, owner)) return false;
    },
    canBeDiscarded(card, source, owner) {
      if (bound(card, owner)) return false;
    },
    canBeReplaced(card, player) {
      if (bound(card, player)) return false;
    },
    cardDiscardable(card, player) {
      if (bound(card, player)) return false;
    },
    cardEnabled2(card, player) {
      if (bound(card, player)) return false;
    }
  }
};
skills.shuoye_mb_boss_guard = {
  ...xujie,
  silent: true,
  forced: true,
  firstDo: true,
  priority: 100,
  trigger: {
    player: "loseBefore"
  },
  filter(e, p) {
    return !_status.over && !p.isDead() && e.cards?.some(c => bound(c, p));
  },
  async content(event, trigger, player) {
    // 移除受保护部分，保留同批正常牌的结算。
    trigger.cards = trigger.cards.filter(c => !bound(c, player));
    if (!trigger.cards.length) trigger.cancel();
  }
};
skills.shuoye_mb_boss_draw = {
  ...xujie,
  forced: true,
  trigger: {
    player: "phaseDrawBegin2"
  },
  filter(e, p) {
    return !e.numFixed && bossStones(p) > 0;
  },
  async content(event, trigger, player) {
    trigger.num += bossStones(player);
  }
};
translates.shuoye_mb_boss_guard = translates.shuoye_mb_boss_draw = "天力";
for (const [i, id] of ids.entries()) {
  const key = bossIds[i];
  cards[key] = {
    ...cards[id],
    derivation: "shuoye_mieba_boss",
    skills: [key + "_skill"]
  };
  translates[key] = translates[key + "_skill"] = translates[id];
  translates[key + "_info"] = translates[key + "_skill_info"] = tag + (key === bossIds[2] ? description(key) : translates[id + "_info"]);
  skills[key + "_skill"] = {
    ...skills[id + "_skill"],
    ...xujie
  };
}
for (const name of ["round", "react", "snap", "revive", "blade_watch"]) {
  const base = "shuoye_mb_" + name,
    key = "shuoye_mb_boss_" + name;
  skills[key] = {
    ...skills[base],
    ...xujie
  };
  translates[key] = translates[base];
  if (translates[base + "_info"]) translates[key + "_info"] = tag + translates[base + "_info"];
}
skills.shuoye_mb_boss_blade_skill.group = "shuoye_mb_boss_blade_watch";
skills[bossGlove].group = ["shuoye_mb_boss_round", "shuoye_mb_boss_react", bossActiveId];
skills[bossActiveId] = {
  ...menuSkill,
  ...xujie
};
translates[recoverId] = translates.shuoye_mb_draw = translates.shuoye_mb_tianli;
translates[recoverId + "_info"] = translates.shuoye_mb_tianli_info;
translates[activeId] = translates[bossActiveId] = "无限手套";
for (const [id, use, prefix] of [[ids[2], activeId, ""], [bossIds[2], bossActiveId, tag]]) {
  translates[use + "_info"] = translates[id + "_info"];
  const equipped = p => id === bossIds[2] ? bossGloveOf(p) : p?.getEquip?.(id);
  const describe = p => prefix + description(id, p?.getEquip ? equipped(p)?.storage || {} : undefined);
  dynamicTranslates[id] = dynamicTranslates[id + "_skill"] = dynamicTranslates[use] = describe;
  // 本体的角色浮窗和装备区走 cardPrompt，牌包预览用的则是另一张同名牌。
  cards[id].cardPrompt = (card, p) => {
    const equip = equipped(p);
    if (equip && card && (equip === card || equip[equip.cardSymbol] === card || card.cards?.includes(equip))) {
      return prefix + description(id, equip.storage || {});
    }
    return lib.translate[id + "_info"];
  };
}
