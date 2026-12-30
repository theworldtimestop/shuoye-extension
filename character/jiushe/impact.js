import { game, lib, get, _status } from "noname";
import { showPurple, smallPurple, techniqueFx, emit, flyMeteor } from "./effects.js";

// 只观察指定父事件的直接子事件。队列、卡牌引用和后续操作都留在房主的 WeakMap 内。
// 引擎会把 onNextX 复制到子事件。即使另一扩展也挂有回调，过网的入口也只读本机 lib。
const observers = new WeakMap();
function enterChild(child, option) {
    lib.syjs?.dispatchImpact?.(child, option.state);
}
function watch(parent, kind, run, phase = "begin") {
    const key = "onNext" + kind;
    observers.set(parent, { run, phase });
    parent.pushHandler(key, enterChild);
    if (parent[key].length === 1) Object.defineProperty(parent, key, { enumerable: false });
}
export function dispatchImpact(child, state) {
    const action = observers.get(child.parent);
    if (!action || child.step !== 0) return;
    if (state === "begin") {
        const key = child.getDefaultHandlerType();
        if (child[key]?.length === 1) Object.defineProperty(child, key, { enumerable: false });
    }
    if (state === action.phase) action.run(child);
}

// 只监听这次体力流失直接产生的扣血，在进入濒死流程之前通知。取消、免疫或改由他人承担均不触发。
export async function observeHpLoss(loss, onLoss) {
    try {
        watch(loss, "ChangeHp", change => {
            if (change.player === loss.player && change.num < 0 && !change._cancelled) onLoss();
        }, "end");
        await loss;
    } finally {
        observers.delete(loss);
    }
}

// 九陨只认这一笔伤害。自陨时引擎会移除已阵亡的 source，演出仍从原座位出发。
const meteors = new WeakMap();
let nextMeteor = 0;
export async function meteorDamage(hit, source, attribute) {
    meteors.set(hit, { source, attribute });
    try { await hit; }
    finally {
        observers.delete(hit);
        finishMeteor(hit, false);
    }
}
export async function launchMeteor(hit) {
    const flight = meteors.get(hit);
    if (!flight || flight.cue || game.online || _status.video) return;
    flight.cue = ++nextMeteor;
    // 有的 UI 裁掉了 checkUpdate。用直接子事件兜底，不等到濒死、求桃结束。
    try {
        watch(hit, "ChangeHp", change => meteorContact(change, change.player), "end");
        await flyMeteor(flight.source, hit.player, flight.attribute, flight.cue);
    }
    catch (error) { console.warn("[朔夜] 九陨起手", error); }
}
function finishMeteor(hit, landed) {
    const flight = meteors.get(hit);
    if (!flight) return;
    meteors.delete(hit);
    if (!flight.cue) return;
    try {
        emit(landed ? "nineHit" : "nineMiss", flight.source, hit.player, flight.attribute, {cue:flight.cue});
    } catch (error) { console.warn("[朔夜] 九陨落点", error); }
}
function meteorContact(change, target) {
    const hit = change?.parent;
    if (hit?.name !== "damage" || !hit.syjsMeteor || hit.player !== target || hit._cancelled || hit.unreal || change._cancelled) return;
    if (change.num < 0 || change.hujia > 0) finishMeteor(hit, true);
}
// 与飞刀、双刃刀相同，在写入体力、抵扣护甲后通知各端，不在此处等待动画。
if (lib.hooks?.checkUpdate && !lib.hooks.checkUpdate.some(fn => fn.name === "shuoyeMeteorImpact")) {
    lib.hooks.checkUpdate.push(function shuoyeMeteorImpact(target) {
        const change = _status.event;
        if (change?.name === "changeHp" && change.player === target && !game.online && !_status.video) {
            meteorContact(change, target);
        }
    });
}

// 在本体扣血（含护甲）后、开始求桃前接下一段。防伤若取消了 changeHp，外层循环会继续。
// 不写 hp、不跳过 damage / loseHp，也不把多个事件栈放到 Promise.all 里并发执行。
function beforeRescue(hit, resume) {
    watch(hit, "ChangeHp", change => {
        if (change.player !== hit.player || change._cancelled) return;
        game.createEvent("syjs_impact_next", false).setContent(resume);
    }, "end");
}
export async function together(parent, events, clear) {
    // 保留每段在本体中的父事件。只用这一个游标调度，不能在这里等待父队列本身。
    for (const hit of events) parent.next.remove(hit);
    let index = 0;
    async function advance() {
        while (index < events.length) {
            const hit = events[index++];
            if (!hit.player.isIn()) continue;
            if (index < events.length || clear) beforeRescue(hit, advance);
            await hit.start();
        }
        if (clear) {
            const done = clear;
            clear = null;
            done();
        }
    }
    await advance();
}

// 普通五条悟。仅跟踪这一张【火攻】实际产生的伤害，跳过未弃同花、无效、防止伤害和铁索传导。
export function watchFire(use) {
    watch(use, "Huogong", fire => {
        watch(fire, "Damage", hit => {
            if (hit.player !== fire.target || hit.card !== fire.card || hit._lianhuan || hit.unreal) return;
            beforeRescue(hit, async () => {
                if (hit.num > 0) techniqueFx("red", fire.player, hit.player);
            });
        });
    });
}
export async function backwater(parent, player, target) {
    await smallPurple(player, target, 1, true);
    await together(parent, [player.loseHp(1), target.loseHp(1)]);
}

// iF 的目标仍各有独立的原版 sha 事件，指向同一张 useCard。只接手当前这张【杀】
// 尚未处理的目标，使用原卡的 content，保留排除、每目标参数、命中、免伤与伤害来源。
async function remainingSha(use) {
    const info = get.info(use.card, false);
    if (use.card.name !== "sha" || info.multitarget) return;
    while (!use.cancelled && !use.all_excluded && use.num + 1 < use.targets.length) {
        const num = ++use.num, target = use.targets[num];
        if (!target?.isIn()) continue;
        const skipped = info.ignoreTarget?.(use.card, use.player, target) ? "useCardToIgnored"
            : use.excluded.includes(target) ? "useCardToExcluded" : null;
        const next = game.createEvent(skipped || "sha", !skipped, use);
        use.next.remove(next);
        Object.assign(next, { targets: use.targets, target, num, card: use.card, cards: use.cards, player: use.player });
        if (skipped) {
            next.setContent("emptyEvent");
        } else {
            next.setContent(info.content);
            Object.assign(next, { type: "card", skill: use.skill, multitarget: info.multitarget,
                preResult: use.preResult, baseDamage: use.baseDamage });
            if (use.forceDie) next.forceDie = true;
            if (use.addedTargets) {
                next.addedTargets = use.addedTargets;
                next.addedTarget = use.addedTargets[num];
                next._targets = use._targets;
            }
            Object.assign(next, use.customArgs.default, use.customArgs[target.playerid]);
            if (use.directHit.includes(target)) next.directHit = true;
            target.addTempClass("target");
        }
        await next.start();
    }
}
export function prepareXushi(use, chosen, amount) {
    const targets = chosen.slice(), multiple = targets.length > 1;
    // 由术式本身负责前摇。只改这次使用，去掉本体逐目标的停顿。
    use.targetDelay = false;
    use.delayx = false;
    let shown = false;
    const cast = async () => {
        if (shown) return;
        shown = true;
        if (multiple) {
            const seats = new Map(targets.map(t => [t, [amount, 0]]));
            await showPurple(use.player, seats, true);
        } else await smallPurple(use.player, targets[0], amount);
    };
    watch(use, "Sha", sha => {
        if (!shown) game.createEvent("syjs_xushi_cast", false).setContent(cast);
        if (!multiple || sha.num + 1 >= use.targets.length) return;
        watch(sha, "Damage", hit => {
            if (hit.player === sha.target && hit.card === sha.card && !hit._lianhuan) {
                beforeRescue(hit, async () => { await remainingSha(use); });
            }
        });
    });
    // 全部目标被排除时引擎不会产生 sha 子事件，仍按已选人数演出一次。
    return cast;
}
