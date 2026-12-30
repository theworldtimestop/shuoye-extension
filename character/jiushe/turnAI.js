import { get } from "noname";
import { life, has, weak, side } from "./strategy.js";

// 旧设与现版同名武将共存，按完整武将 id 选择出牌策略。技能本身的选择由各技能评分。
export const archivePlans = {
    syjs_gojo:    ["cycle strip", "syjs_void"],
    syjs_satoru:  ["trick", "syjs_harvest"],
    syjs_weiyue:  ["strip", "syjs_as_sha"],
    syjs_laoxin:  ["cycle", ""],
    syjs_nuoji:   ["cycle heal", ""],
    syjs_hunling: ["slash hit", ""],
    syjs_moon:    ["cycle basic", "syjs_craft"],
    syjs_frog:    ["heal", "syjs_u"],
    syjs_lambda:  ["slash", ""],
    syjs_ink:     ["trick cycle", ""],
    syjs_yuji:    ["cycle", "syjs_seal"],
    syjs_ocean:   ["cycle", "syjs_wind"],
    syjs_shiki:   ["strip", ""],
    syjs_glory:   ["hit", ""],
    syjs_wukong:  ["cycle", ""],
    syjs_aio:     ["cycle", ""],
};

export function archiveOrder(p,id,c,name,type,hit) {
    switch (id) {
        case "syjs_gojo":
            if (c.syjsHue === 3) return 4;
            if (name === "sha" && p.hasCard(x=>x.syjsHue===3,"hs")) return -3;
            break;
        case "syjs_satoru":
            if (!p.hasSkill("syjs_blue_used") && type === "trick") return 3;
            if (name === "sha" && p.hasSkill("syjs_blue_used")) return 3;
            break;
        case "syjs_weiyue":
            if (hit && p.hasMark("syjs_river_boost")) return 3;
            break;
        case "syjs_laoxin":
            if (p.storage.syjs_yin && ["wuzhong","shunshou","wugu"].includes(name)) return 4;
            if (name === "shuoye_lx_shuiyan") return 2;
            break;
        case "syjs_nuoji":
            if (p.hasSkill("syjs_block") && c === p.getCards("h")[0]) return 4;
            break;
        case "syjs_hunling":
            if (hit && !p.hujia) return 2;
            break;
        case "syjs_moon":
            if ((type === "basic" || type === "trick") && !p.storage.syjs_genius?.includes(name)) return 2;
            break;
        case "syjs_frog":
            if (hit && p.countMark("syjs_u") < 2 && !p.hasSkill("syjs_u_used")) return 1.5;
            break;
        case "syjs_lambda":
            if (type === "equip" && get.subtype(c)==="equip1" && !p.getEquip(1)) return 4;
            if (name === "sha") return 2;
            break;
        case "syjs_ink":
            if (p.hasMark("syjs_adapt_fire") && hit) return 4;
            if (type === "trick" && p.countMark("syjs_equal_count") < 2) return 1;
            break;
        case "syjs_yuji":
            if (name === "wuzhong" && !p.getStat("skill").syjs_seal) return 3;
            break;
        case "syjs_ocean":
            if (p.getExpansions("syjs_dream").some(x=>x.name===name && p.storage.syjs_faceup?.includes(x.cardid))) return 2;
            break;
        case "syjs_shiki":
            if (hit && !p.getStat("triggerSkill")?.syjs_petal) return 4;
            break;
        case "syjs_glory":
            if (hit && p.storage.syjs_nine?.[7] < 0) return -6;
            if (type === "equip" && p.storage.syjs_nine?.[8] < 0) return 1;
            break;
        case "syjs_wukong":
            if (hit && p.hasMark("syjs_sky")) return 3;
            if (!hit && (type === "equip" || name === "wuzhong")) return 2;
            break;
        case "syjs_aio": {
            if (p.hasSkill("syjs_first_used")) break;
            const first=p.getExpansions("syjs_together").find(x=>x.cardid===p.storage.syjs_order?.[0]);
            if (!first || name===first.name) break;
            // 首张牌会改写，但隆冬还能重放底牌。尽量让原牌与首牌指向同一阵营。
            if (get.tag(first,"damage")) return hit ? 5 : -3;
            if (first.name==="wuzhong" || first.name==="tao") return (name==="wuzhong" || type==="equip") ? 4 : -2;
            break;
        }
    }
    return 0;
}

// 赫按实际座次引爆。标在自己身上的苍还会溅到相邻两家。
export function blastValue(p,t) {
    const seen = new Set();
    let value = 0;
    for (let a=p; a && !seen.has(a); a=a.next) {
        seen.add(a);
        const marks=a.countMark("syjs_azure_mark");
        if (marks) {
            if (a === p) {
                value -= life(p) <= 1 ? 12 : 1;
                for (const b of new Set([p.previous,p.next])) {
                    if (b && b!==p) value -= side(p,b) * (2*marks + (life(b)<=2*marks ? 3 : 0));
                }
            } else value -= side(p,a) * (2*marks + (life(a)<=2*marks ? 3 : 0));
        }
        if (a === t) break;
    }
    return value;
}
export function archiveAttack(p,id,t,c) {
    const name=get.name(c,p);
    switch (id) {
        case "syjs_satoru": if (name==="sha") return Math.max(0, 1 + blastValue(p,t)*.36); break;
        case "syjs_gojo": if (c.syjsHue===3 || c.cards?.some(x=>x.syjsHue===3)) return life(t)<=4 ? 2 : 1; break;
        case "syjs_weiyue": if (life(t)<=1+p.countMark("syjs_river_boost")) return 2; break;
        case "syjs_hunling": if (life(t)<=2+p.countMark("syjs_return")) return 2.2; break;
        case "syjs_lambda": if (t.hasSkill("syjs_selfhit")) return 2; break;
        case "syjs_shiki": if (t.getExpansions("syjs_delay").some(x=>t.canAddJudge(x))) return 1.6; break;
        case "syjs_glory": {
            const n=p.storage.syjs_nine?.[7] || 0;
            if (n < 0) return 0;
            if (life(t)<=1+n) return 2;
            break;
        }
        case "syjs_ocean": if (t.storage.syjs_bound?.includes(String(p.playerid))) return 2; break;
        case "syjs_wukong": if (life(t)<=1+p.countMark("syjs_sky")) return 2; break;
    }
    return 1;
}
export function archiveReserve(p,id,c,name) {
    switch (id) {
        case "syjs_gojo": return c.syjsHue===3 ? 7 : c.syjsHue ? 1.5 : 0;
        case "syjs_weiyue": return name==="sha" && !has(p,"shan") && p.countCards("h","sha")===1 ? 3 : 0;
        case "syjs_hunling": return name==="sha" ? 1.6 : 0;
        case "syjs_ink": return p.countCards("hs",{name})===2 ? 1.5 : 0;
        case "syjs_yuji": return c.name==="syjs_cover" && p.storage.syjs_seal?.length ? 4 : 0;
        case "syjs_wukong": return name==="syjs_jingubang" ? 6 : 0;
        case "syjs_aio": return weak(p) && name==="shan" ? 1 : 0;
    }
    return 0;
}
