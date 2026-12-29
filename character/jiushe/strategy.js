import { game, get, lib, _status } from "noname";

// 技能选择只看自己可知的信息。敌方只按公开状态、牌数和本体的态度/效果估值判断。
export const life = t => t.hp + (t.hujia || 0);
export const hand = t => t.countCards("h");
export const has = (p, name) => p.countCards("hs", {name}) > 0;
export const weak = t => life(t) <= 2;
export function side(p,t) {
    if (p === t) return 1;
    const a = get.attitude(p,t);
    return a ? Math.sign(a) * Math.min(1, .45 + Math.abs(a) / 8) : 0;
}
export function bestIndex(list, score) {
    let best = -1, max = -Infinity;
    for (let i = 0; i < list.length; i++) {
        const value = score(list[i], i);
        if (value > max) { best = i; max = value; }
    }
    return best;
}

// 只给当前选牌者传入选中倾向，不把评分函数及其捕获的玩家、技能事件传到客机。
export function preferCard(event, cards, score) {
    const choice = cards[bestIndex(cards,score)];
    return event.set("syjsPreferred", choice?.cardid).set("ai",item=>{
        const c = item.cardid == null ? item.link : item;
        return c.cardid === _status.event.syjsPreferred ? 1 : 0;
    });
}

// 不把反转的茈、最后的防御牌或低血时的桃酒当成普通转化材料。
export function cost(p,c) {
    const name = get.name(c,p);
    let v = get.value(c,p) || 0;
    if (name === "tao") v += weak(p) ? 5 : 2;
    if (name === "jiu" && p.hp <= 1) v += 4;
    if (name === "shan" && p.countCards("hs",{name}) === 1) v += weak(p) ? 3 : 1;
    if (name === "wuxie" && p.countCards("hs",{name}) === 1) v += 1.2;
    if (c.syjsHue === 3 && p.hasSkill("syjs_violet")) v += 6;
    if (get.position(c) === "e" && get.subtype(c) === "equip2" && weak(p)) v += 2;
    return v;
}

// 视为使用的主动技能需要扣除代价。响应时优先保命，哪怕只剩贵牌。
export function convertCost(c) {
    const e = _status.event, p = e.player;
    if (e.type !== "phase") return 30 - cost(p,c);
    const view = lib.skill[e.skill]?.viewAs;
    if (view?.name === "tao" && p.hp <= 1 && p.isDamaged()) return 20 - cost(p,c);
    if (e.skill === "syjs_change_backup" && view?.name === get.name(c,p) &&
        (view.nature || "") === (get.nature(c,p) || "")) return 0;
    return 7.5 - cost(p,c);
}
export function viewValue(p,c,phase) {
    if (!phase) {
        if (c.name === "tao") return 10;
        if (c.name === "jiu" && p.hp <= 0) return 11;
        return 5;
    }
    const value = p.getUseValue(c);
    if (!(value > 0)) return 0;
    if (c.name === "tao" && p.isDamaged()) return value + (weak(p) ? 10 : 3);
    return value;
}
export function recordValue(p,c) {
    const name = c.name;
    const known = has(p,name);
    if (name === "tao") return (p.isDamaged() ? 12 : 6) + (weak(p) ? 5 : 0) - (known ? 3 : 0);
    if (name === "shan" && !known) return weak(p) ? 13 : 6;
    if (name === "wuxie" && !known) return p.countCards("j") ? 12 : 5;
    if (name === "jiu" && !known && p.hp <= 1) return 10;
    const now = viewValue(p,c,true);
    return Math.min(12,now) + (name === "wuzhong" ? 3 : 0) - (known ? 1 : 0);
}

export function skillWorth(p,id) {
    const info = lib.skill[id];
    if (!info || info.ai?.neg || info.ai?.notemp) return -2;
    if ((info.limited || info.juexingji) && p.awakenedSkills?.includes(id)) return 0;
    if (typeof info.ai?.combo === "string" && !p.hasSkill(info.ai.combo)) return .2;
    const rank = get.skillRank(id,"inout");
    let score = Number.isFinite(rank) ? rank : 1;
    if (info.enable || info.mod) score += .6;
    if (info.limited || info.juexingji) score -= .5;
    if (weak(p) && (info.ai?.save || info.ai?.maixie_defend || info.ai?.respondShan)) score += 1.5;
    return score;
}

// 无牌伤害和牌的效果分开计算。这里只预估可见增减伤，不改写结算事件。
export function damageAmount(p,t,n) {
    if (n <= 0) return 0;
    if (t.storage.syjs_bound?.includes(String(p.playerid))) return n;
    if (p !== t && t.hasSkill("syjs_limit") && get.distance(p,t) > 1) return 0;
    n += Number(p.hasSkill("syjs_octet")) + Number(t.hasSkill("syjs_octet"));
    n += p.countMark("syjs_return") + p.countMark("syjs_river_boost") + p.countMark("syjs_sky");
    if (n > 1 && (t.hasSkill("baiyin_skill") || t.hasSkillTag("filterDamage",null,{player:p,num:n}) ||
        (p !== t && p.hasSkill("syjs_drop") && game.hasPlayer(a => a !== p && a.hasSkill("syjs_tears"))))) n = 1;
    return n;
}
export function hitScore(p,t,amount = 1,noRecovery = false) {
    const relation = side(p,t);
    if (!relation || relation > 0) return 0;
    const n = damageAmount(p,t,amount);
    if (n <= 0) return 0;
    const bound = t.storage.syjs_bound?.includes(String(p.playerid));
    const effect = bound ? 1 : get.damageEffect(t,p,p);
    if (!(effect > 0)) return 0;
    const dealt = Math.min(n, Math.max(1,life(t)));
    const rescue = t.hasSkill("gzbuqu") || t.hasSkill("syjs_unyield") ||
        (!noRecovery && t.hasSkill("syjs_together") && t.getExpansions("syjs_together").length);
    const finish = n >= life(t) ? (rescue ? 2 : 10) : 2 / (life(t)-n);
    const armor = Math.min(dealt,t.hujia || 0);
    return -relation * (dealt * 2.4 - armor * 1.1 + finish + Math.min(3,effect/4));
}
