import { game, get, _status } from "noname";

// 【借刀杀人】【声东击西】只有一个主目标，另有一个与之关联的指向。
// useCard 接收 [主目标, 指向]，但进入触发时机后两者分别在 targets 和 addedTargets。
export function isPaired(card) {
  const info = get.info(card);
  return info?.singleCard && typeof info.filterAddedTarget === "function";
}

export function destinations(card, actor, first) {
  const info = get.info(card);
  return game.filterPlayer(t => info.filterAddedTarget(card, actor, t, first));
}

export async function chooseDestination(owner, card, actor, first) {
  const list = destinations(card, actor, first);
  if (!list.length) return;
  const label = get.info(card).targetprompt?.[1] || "指向目标";
  const prompt = "【" + get.translation(get.name(card, actor)) + "】为" + get.translation(first) + "选择" + label;
  // 客机只接收房主算好的合法列表。原牌的筛选函数可能依赖扩展模块，不能随事件发送。
  const result = await owner.chooseTarget(prompt, true, function (card, player, target) {
    const options = this?.shuoyeDestinations ?? _status.event?.shuoyeDestinations ??
      _status.event?.getParent?.("chooseTarget", true, true)?.shuoyeDestinations;
    return Array.isArray(options) && options.includes(target);
  }).set("shuoyeDestinations", list).forResult();
  if (result.bool && result.targets?.length === 1 && list.includes(result.targets[0])) return result.targets[0];
}
