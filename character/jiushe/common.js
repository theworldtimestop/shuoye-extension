import { lib, game, get, _status } from "noname";
import { track } from "./state.js";
import { emit } from "./effects.js";
import { bestIndex, recordValue } from "./strategy.js";

// 选择事件会连同其父事件和父事件的 _trigger 下发。useCard 带有四个依赖房主
// 上下文的动画函数。只让本包选择事件所需的参数过网，房主仍可正常取触发事件。
export function keepTriggerLocal(event) {
    if (!_status.connectMode || game.online || event?._trigger?.name !== "useCard") return;
    const prop = Object.getOwnPropertyDescriptor(event, "_trigger");
    if (prop?.enumerable && prop.configurable) Object.defineProperty(event, "_trigger", {enumerable:false});
}

export const fx = emit;
export const pid = p => String(p.playerid);
export const inPlay = p => p?.isIn();
export const all = () => game.filterPlayer();
export const basic = c => get.type(c, false) === "basic";
export const isTrick = c => get.type2(c, false) === "trick";
export const converted = e => !!e.card && (get.is.convertedCard(e.card) || !!e.card.storage?.syjsConverted);
export const artificial = e => converted(e) || !!e.card && get.is.virtualCard(e.card);
export const saved = (p, key) => p.storage[key] || [];
export function put(p, key, value, mark = false) {
    track();
    p.setStorage(key, value);
    p.syncStorage(key);
    // markSkill 包含 storage 的广播，syncStorage 只记录像；无标记以及清空时另发数值。
    if (mark && (Array.isArray(value) ? value.length : value)) p.markSkill(key);
    else {
        game.broadcast(function (who, k, v) { if (who) who.storage[k] = v; }, p, key, value);
        if (mark) p.unmarkSkill(key);
    }
    return value;
}
export function markForTurn(p, key, n = 1) {
    p.addTempSkill(key, { global: "phaseAfter" });
    p.addMark(key, n, false);
}
export function parent(e, name) {
    let it = e;
    for (let n = 0; n < 80 && it; n++, it = it.parent) if (it.name === name) return it;
}
export function linked(e, key) {
    for (let n = 0; n < 80 && e; n++, e = e.parent) if (e[key]) return e[key];
}
export function vcard(name, nature) {
    return { name, ...(nature ? { nature } : {}), isCard: true };
}
export function inpile(types = ["basic", "trick"], natures = true) {
    const list = [];
    for (const name of lib.inpile) {
        const type = get.type(name);
        if (!types.includes(type)) continue;
        list.push([type, "", name]);
        if (name === "sha" && natures) for (const n of lib.inpile_nature) list.push(["basic", "", name, n]);
    }
    return list;
}
export const fromLink = link => vcard(link[2], link[3]);
export const asLink = c => [get.type(c.name), "", c.name, c.nature];
export const cardKey = c => c.name === "sha" && c.nature ? "sha:" + c.nature : c.name;
export function byKey(key) {
    const [name, nature] = key.split(":");
    return vcard(name, nature);
}
export function hasRealTarget(p, c, t, range = true) {
    if (!inPlay(t) || !lib.card[c.name] || !p.canUse(c, t, range)) return false;
    const info = get.info(c);
    return !info.notarget && !info.filterAddedTarget &&
        !(Array.isArray(info.selectTarget) && info.selectTarget[0] > 1) && !(info.selectTarget > 1);
}
export async function choose(p, list, prompt, score, forced = false, size = 1) {
    if (!list.length || !inPlay(p)) return [];
    if (list.length === 1 && forced) return list.slice();
    // 评分在主机算好，避免向客机发送引用模块作用域的函数。
    const grades = score ? list.map(t => Number(score(t)) || 0) : null;
    const r = await p.chooseTarget(size, prompt, forced, function (card, player, t) {
        return _status.event.jsSeats.includes(t);
    }).set("jsSeats", list).set("jsGrades", grades).set("ai", function (t) {
        const e = _status.event;
        return e.jsGrades ? e.jsGrades[e.jsSeats.indexOf(t)] : -get.attitude(e.player, t);
    }).forResult();
    return r.bool ? r.targets : [];
}
export async function option(p, labels, prompt, best = 0, cancel = false) {
    if (!labels.length) return -1;
    if (labels.length === 1 && !cancel) return 0;
    const r = await p.chooseControl(cancel ? labels.concat("cancel2") : labels)
        .set("prompt", prompt).set("choice", best).set("ai", () => _status.event.choice).forResult();
    return r.control === "cancel2" ? -1 : r.index;
}
export async function cardMenu(p, list, prompt, forced = true, rank = c => recordValue(p,c)) {
    if (!list.length) return;
    if (list.length === 1 && forced) return list[0];
    const event = p.chooseButton([prompt, [list, "vcard"]], forced);
    if (!_status.connectMode) {
        // 单机手动打开菜单时无须估算整副牌。切到托管后由本体在选择时调用。
        event.ai = b => rank(fromLink(b.link));
    } else {
        // 联机只发送牌名与属性，不能把 rank 对当前出牌事件的引用带到客机。
        const grades = list.map(row => rank(fromLink(row)));
        const i = bestIndex(grades, n => n);
        const pick = i >= 0 && (forced || grades[i] > 0) ? list[i] : null;
        event.set("syjsPick",pick).set("ai", b => {
            const row = _status.event.syjsPick;
            return row && row[2] === b.link[2] && row[3] === b.link[3] ? 1 : 0;
        });
    }
    const r = await event.forResult();
    if (r.bool) return r.links[0];
}
// chooseUseTarget 默认会把 get.effect_use 的实现整体发过去，其中的
// CacheContext 只在引擎模块内可见。传短函数，让接收端调用自己的 get。
export function useScore(target) {
    // 固定目标会改问是否使用，参数是父事件，此时沿用引擎已算好的 choice。
    return get.itemtype(target)==="player" ? get.effect_use(target) : _status.event.choice;
}
export function noAnswer(e, targets = all()) {
    e.directHit ??= [];
    e.directHit.addArray(targets);
    if (targets.length === game.players.length) e.nowuxie = true;
}
export async function adjustHand(p, n) {
    const d = n - p.countCards("h");
    if (d > 0) await p.draw(d);
    else if (d < 0) await p.chooseToDiscard("h", -d, true);
}
export function markText(cards) {
    // 这里只列牌名。传入 isCard 会让本体在属性杀后面附加虚拟牌的花色。
    return cards.map(c => "【" + get.translation(typeof c === "string" ? c : {name:c.name,nature:c.nature}) + "】").join("、");
}
// 转化保留使用牌事件、牌的实体、目标和响应关系。不可把原实体的 isCard 继承到新牌。
export function rewrite(e, c) {
    const raw = e.card;
    const v = get.autoViewAs({name:c.name, nature:c.nature || undefined,
        suit:raw.suit, number:raw.number, isCard:false, storage:{...raw.storage, syjsConverted:true}}, e.cards || []);
    e.card = v;
    if (e.name === "useCard") {
        const counts = e.player.getStat("card");
        if (raw.name !== c.name && e.addCount !== false && counts[raw.name] > 0) {
            counts[raw.name]--;
            counts[c.name] = (counts[c.name] || 0) + 1;
        }
        const info = lib.card[c.name];
        e.baseDamage = info.baseDamage ?? 1;
        e.effectCount = info.effectCount || 1;
        const need=Array.isArray(info.selectTarget)?info.selectTarget[0]:info.selectTarget;
        const missing=(!e.targets?.length&&!info.notarget)||
            (info.filterAddedTarget&&!e.addedTargets?.length)||
            (typeof need==="number"&&need>1&&e.targets.length<need);
        if(raw.name!==c.name && (missing || ["shan","wuxie"].includes(raw.name)||["shan","wuxie"].includes(c.name))){
            e.all_excluded=true;
            e.syjsInvalid=true;
            e.syjsView=v;
            e.result={bool:false};
            e.targets?.splice(0);
            // 本体在 useCard1 之前记无懈日志时会无条件读取 getTrigger().card。
            // 无响应对象时仅保留转换记录，不能让引擎进入无懈专用日志路径。
            if(c.name==="wuxie"&&!e.getTrigger())e.card=raw;
        }
    }
    game.log(e.player, "的", raw, "改为", v);
    return v;
}
// chooseButton 的 backup 会经 _sendskill 原样回传。筛选与评分只在做选择的机器上执行，
// 将它们留在本地，结果对象只带 viewAs、区域和数量。扣费与次数由房主的常驻触发技结算。
export function localChoice(data, local) {
    // 从 chooseButton 回到 chooseToUse/Respond 后，1.11.7 的 backup 只接收 ai1。
    // 同一份材料评分也保留为 check，供直接选技能的路径使用。两者均不参与联机序列化。
    if (local.check && !local.ai1) local = {...local, ai1:local.check};
    for (const [key, value] of Object.entries(local)) {
        Object.defineProperty(data, key, {value, writable:true, configurable:true, enumerable:false});
    }
    return data;
}

// removeMark 减至零通常只在其他端移除图标，不清其 storage。显式同步最后一次扣除。
export function consume(p, key, n = p.countMark(key)) {
    if (!n) return;
    p.removeMark(key,n,false);
    if (!p.countMark(key)) game.broadcast(function (t,k) { if(t) t.storage[k]=0; },p,key);
}

// 技能离场时引擎只在房主执行 onremove。标记图标与数值要一同清掉。
export function clearPublic(p, key) {
    game.broadcastAll(function (who, name) { if (who) delete who.storage[name]; }, p, key);
}
// loseAsync 的牌可能仅记录在子事件中，弃牌堆与处理区必须区分。
export function moved(e) {
    return [...new Set([...(e.cards || []), ...(e.cards2 || []), ...(e.name === "loseAsync" && e.getd?.() || [])])];
}
