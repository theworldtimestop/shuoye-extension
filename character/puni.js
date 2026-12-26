import { lib, game, get, _status } from "noname";
import { playPuniFx, warmPuni } from "./puniFx.js";

export const titles = { shuoye_puni: "圣灵系之王" };
export const intros = { shuoye_puni: "宇宙正义一方的代表" };

const seals = ["xuwu", "yuansu", "nengliang", "shengming", "lunhui", "yongheng", "shengjie"].map(s => "shuoye_pn_" + s);
const initial = [0, 1, 2, 3, 4, 5, 6];
const names = ["虚无", "元素", "能量", "生命", "轮回", "永恒", "圣洁"];
export const translates = {
    shuoye_puni: "谱尼",
    shuoye_pn_zhenshen: "真身",
    shuoye_pn_moshan: "圣灵魔闪光",
    shuoye_pn_moshan_info: "每回合限一次，你可失去1点体力视为使用一张【火杀】。",
    shuoye_pn_qianlie: "千烈虚光闪",
    shuoye_pn_qianlie_info: "你每回合首次使用牌后，可令一名角色重铸其手牌和装备区内所有与此牌类别不同的牌。若其手牌类别数因此变化，其恢复1点体力，弃置一张牌。",
    shuoye_pn_shengtang: "圣堂之门",
    shuoye_pn_shengtang_info: "持恒技，你每回合首次受到伤害时，若体力不满，改为回复1点体力并令下次受到伤害+1。",
    shuoye_pn_xuwu_info: "你每回合首次成为可响应牌的目标时，视为响应之。",
    shuoye_pn_yuansu_info: "你免疫属性伤害，造成属性伤害+1。",
    shuoye_pn_nengliang_info: "你受到大于1点的伤害后，令来源受到等量伤害，若其未因此死亡，其回复1点体力。",
    shuoye_pn_shengming_info: "你回复体力与失去体力可以互相转化。",
    shuoye_pn_lunhui_info: "出牌阶段限一次，你可调换两道封印的位置。限定技，你的体力减少时，若本次减少会令你进入濒死状态，你免疫之。",
    shuoye_pn_yongheng_info: "你的手牌数不低于已损体力值。",
    shuoye_pn_shengjie_info: get.poptip("shuoye_wj_xujie_term") + "（除去不可失去效果），你免疫非因使用而失去牌。你的牌不可被响应。",
    shuoye_pn_reverse: "轮回",
    shuoye_pn_return: "能量",
};
seals.forEach((id, i) => { translates[id] = names[i]; });
// 统一使用纯文本全名，避免原版资料栏截取前两字并自动加括号。
for (const id of ["shuoye_pn_zhenshen", "shuoye_pn_moshan", "shuoye_pn_qianlie", "shuoye_pn_shengtang", ...seals]) {
    translates[id + "_ab"] = translates[id];
}
translates.shuoye_pn_zhenshen_info = "持恒技，你于体力值为1～7的时候分别拥有技能" + seals.map(id => get.poptip(id)).join("、") + "。";
export const dynamicTranslates = {
    shuoye_pn_zhenshen(p) {
        const state = p?.storage?.shuoye_pn_zhenshen;
        if (!state) return lib.translate.shuoye_pn_zhenshen_info;
        const links = state.order.map((index, slot) => {
            const name = get.poptip(lib.skill.shuoye_pn_zhenshen.derivation[index]);
            return slot === state.slot ? '<span class="bluetext">' + name + '</span>' : name;
        });
        return "持恒技，你于体力值为1～7的时候分别拥有技能" + links.join("、") + "。";
    },
};

// 仅房主写入。storage 是可重连的普通数据；牌、事件、DOM 和函数都不入表。
const root = "shuoye_pn_zhenshen";
const P = lib.shuoyePuni = {
    play: playPuniFx,
    prefetch: warmPuni,
    fx(player, key, target, n = 0) {
        if (game.online || _status.video) return;
        game.broadcastAll(function (who, kind, to, value) {
            lib.shuoyePuni?.play(who, kind, to, value);
        }, player, key, target || player, n);
    },
    state(p) {
        return p.storage.shuoye_pn_zhenshen || { order: initial.slice(), slot: -1, pending: 0 };
    },
    save(p, fields) {
        const state = { ...this.state(p), ...fields };
        p.storage.shuoye_pn_zhenshen = state;
        p.syncStorage(root);
        this.remember(p,state);
        game.broadcast(function (who, data) {
            if (!who?.storage) return;
            who.storage.shuoye_pn_zhenshen = data;
            who.updateMarks();
        }, p, state);
        if (p.marks[root]) p.updateMarks();
        return state;
    },
    // reinit 的座位快照没有玩家的技能快照。只送当前公开状态，不回放演出。
    remember(p, state) {
        if (game.online || !_status.connectMode || !p.playerid || !_status.postReconnect) return;
        const rec = _status.postReconnect.shuoyePuni ??= [
            function (rows) { lib.shuoyePuni?.restore(rows); }, []
        ];
        const rows = rec[1], i = rows.findIndex(row => row.id === p.playerid);
        if (i >= 0) rows.splice(i,1);
        if (state) rows.push({id:p.playerid, name:p.name1, second:p.name2, state});
        if (!rows.length) delete _status.postReconnect.shuoyePuni;
    },
    restore(rows) {
        if (!game.online || !Array.isArray(rows)) return;
        queueMicrotask(() => {
            for (const row of rows) {
                const p = lib.playerOL?.[row.id];
                if (!p || p.name1 !== row.name || (p.name2 || "") !== (row.second || "")) continue;
                p.storage[root] = row.state;
                const skill = seals[row.state.order[row.state.slot]];
                if (skill) p.additionalSkills[root] = [skill];
                else delete p.additionalSkills[root];
                this.control(p);
                if (!p.marks[root]) p.markSkill(root, null, null, true);
                p.updateMarks();
            }
        });
    },
    control(p) {
        if (!p || !lib.shuoyeWj) return;
        const W = lib.shuoyeWj;
        if (W.isXujie(p)) {
            W.installControlGuard(p);
        } else {
            const desc = Object.getOwnPropertyDescriptor(p, "_trueMe");
            if (desc?.configurable && desc.get?._shuoyeWjControlGuard) delete p._trueMe;
        }
    },
    holy(p) {
        // 此分支是唯一可动态进入虚界的入口。临时复制、其他来源的附加技能均不算。
        return p?.additionalSkills?.shuoye_pn_zhenshen?.[0] === "shuoye_pn_shengjie"
            && p.storage.shuoye_pn_zhenshen?.order?.[p.hp - 1] === 6
            && (p.name1 === "shuoye_puni" || p.name2 === "shuoye_puni" || p.name === "shuoye_puni");
    },
    // 第八格只用于识别刚好进入 8 血。order 仍只含七印，第八格不授予技能。
    slotOf(p) {
        return Number.isInteger(p.hp) && p.hp >= 1 && p.hp <= 8 ? p.hp - 1 : -1;
    },
    align(p, init = false) {
        if (game.online || _status.video) return;
        const state = this.state(p);
        const slot = this.slotOf(p);
        const index = state.order[slot], skill = seals[index];
        const old = p.additionalSkills[root]?.[0];
        if (state.slot === slot && skill === old && p.storage[root]) return;
        this.save(p, {slot});
        if (old !== skill) {
            if (skill) p.addAdditionalSkill(root, skill);
            else p.removeAdditionalSkill(root);
            // addAdditionalSkill 的客机同步完成后，才安装本次虚界保护。
            if (skill === "shuoye_pn_shengjie") {
                game.broadcastAll(function(who) { lib.shuoyePuni?.control(who); }, p);
            }
        }
        if (init || !p.isIn() || p.hp <= 0) return;
        // update() 先于 changeHp。只在第一次对齐时播降临，不叠加「无印」短提示。
        if (slot === 7) {
            if (state.slot !== 7) this.fx(p, "arrival", p, 7);
        } else if (old !== skill) {
            if (skill) game.log(p, "的真身切换至", "#y" + names[index]);
            this.fx(p, "seal", p, (slot < 0 ? 7 : slot)*10 + (index ?? 7));
        }
    },
    async sustain(p) {
        if (!p.isIn() || !p.hasSkill("shuoye_pn_yongheng") || p._pnDrawing) return;
        const count = p.getDamagedHp() - p.countCards("h");
        if (count <= 0) return;
        // 只补差额一次；摸牌被禁止时不能反复重试。
        p._pnDrawing = true;
        try {
            this.fx(p, "infinite", p, count);
            await p.draw(count);
        } finally { delete p._pnDrawing; }
    },
    kinds(p) {
        return new Set(p.getCards("h").map(c => get.type2(c, p))).size;
    },
    intro(p) {
        const s = this.state(p);
        const order = s.order.map((id, i) => {
            const name = (i + 1) + " " + names[id];
            return s.slot === i ? '<span style="color:#ffdb80">◆ ' + name + '</span>' : name;
        });
        return order.slice(0, 4).join("　") + "<br>" + order.slice(4).join("　")
            + "<br>当前封印　" + (names[s.order[s.slot]] || "无")
            + "<br>圣堂之门　" + (s.pending ? "下次受伤 +" + s.pending : "未累积")
            + "<br>轮回免疫　" + (s.saved ? "已用" : "未用");
    },
    // 对已经进入结算的单体牌效判定，直击、禁响、不可无懈均不消耗虚无。
    answer(e, p) {
        if (this.state(p).voidUsed || e.responded || e.finished || e._cancelled || e._neutralized) return;
        const ask = e.name === "chooseToUse" || e.name === "chooseToRespond";
        const eff = ask ? e.getParent() : e;
        if (!eff?.card || eff.type !== "card" || eff.target !== p || eff.directHit || eff.directHit2) return;
        if (ask && (eff.finished || eff._cancelled || eff._neutralized)) return;
        const card = eff.card, name = card.name;
        if (ask) {
            if (eff.turn && eff.turn !== p) return;
            const reply = name === "sha" || name === "wanjian" || get.tag(card, "respondShan") ? "shan"
                : name === "juedou" || name === "nanman" || get.tag(card, "respondSha") ? "sha" : null;
            if (!reply || !e.filterCard?.({name: reply, isCard:true}, p, e)) return;
            return reply;
        }
        if (["sha","nanman","wanjian","juedou"].includes(name) || get.tag(card,"respondShan") || get.tag(card,"respondSha")) return;
        const info = get.info(card);
        if (!info || info.wuxieable === false || card.storage?.nowuxie || eff.getParent()?.nowuxie
            || eff.player?.hasSkillTag("playernowuxie", false, card)) return;
        if (get.type(card) !== "trick" && !info.wuxieable) return;
        if (eff.getParent()?.directHit?.includes?.(p)
            || game.checkMod(card,eff.player,p,p,"unchanged","wuxieEnabled",p) === false
            || game.checkMod(card,eff.player,p,p,"unchanged","wuxieRespondable",eff.player) === false) return;
        if (lib.filter.cardEnabled({name:"wuxie",isCard:true},p,"forceEnable") === false) return;
        return "wuxie";
    },
};

// 有些技能直接改 hp 后调用 update()，不发 changeHp。只为已登记的真身检查槽位。
// 网络另一端由引擎同步 additionalSkills，绝不在 $update 或客机上二次结算。
if (lib.hooks?.checkUpdate && !lib.hooks.checkUpdate.some(f => f.name === "shuoyePuniUpdate")) {
    lib.hooks.checkUpdate.push(function shuoyePuniUpdate(p) {
        const state = p.storage?.shuoye_pn_zhenshen;
        if (!state || game.online || _status.video || !p.skills.includes("shuoye_pn_zhenshen")) return;
        const slot = lib.shuoyePuni.slotOf(p);
        if (slot === state.slot) return;
        lib.shuoyePuni.align(p);
        // 非标准体力调整没有 changeHp 触发点。等当前结算收尾后再按实际缺口补牌。
        const evt = _status.event;
        if (evt && !evt.finished && evt.name !== "changeHp" && state.order[slot] === 5 && _status.gameStarted) {
            const next = game.createEvent("shuoye_pn_refill",false);
            next.player = p;
            next.setContent(async function(event,trigger,player) {
                await lib.shuoyePuni.sustain(player);
            });
        }
    });
}

export const skills = {
    shuoye_pn_zhenshen: {
        mark: true, marktext: "封", locked: true, persevereSkill: true,
        intro: {
            markcount(storage, p) { return lib.shuoyePuni.state(p).pending || 0; },
            content(storage, p) { return lib.shuoyePuni.intro(p); },
        },
        derivation: seals,
        init(p) { lib.shuoyePuni.prefetch(); lib.shuoyePuni.align(p, true); },
        onremove(p) {
            lib.shuoyePuni.remember(p,null);
            delete p.storage.shuoye_pn_zhenshen;
            game.broadcast(function (who) { if (who?.storage) delete who.storage.shuoye_pn_zhenshen; }, p);
            p.removeAdditionalSkill("shuoye_pn_zhenshen");
        },
        trigger: { global: ["gameStart","roundStart","phaseBeforeStart"], player: ["enterGame","changeHp","loseMaxHpAfter","gainMaxHpAfter"] },
        forced: true, popup: false, firstDo: true, priority: 100,
        async content(event, trigger, player) {
            const pn = lib.shuoyePuni;
            // 新一轮的 roundStart 位于 phaseBeforeStart 之前，两个节点共享同一段行动历史。
            if (["roundStart","phaseBeforeStart"].includes(event.triggername)) {
                const history = player.getHistory("custom");
                if (history.some(e => e.shuoyePnReset)) return;
                history.push({shuoyePnReset:true});
                const s = pn.state(player);
                if (s.voidUsed || s.shot || s.gate) pn.save(player, {voidUsed:false, shot:false, gate:false});
            }
            const entering = event.triggername === "gameStart" || event.triggername === "enterGame";
            pn.align(player, entering);
            // 伤害经护甲抵扣且真正扣血后才表现受击。魔闪光的体力消耗走 loseHp。
            if (event.triggername === "changeHp" && trigger.num < 0 && trigger.getParent?.()?.name === "damage") {
                lib.shuoyeSpine?.signal?.(player, "hurt");
            }
            if (entering) {
                pn.remember(player,pn.state(player));
                pn.fx(player, "arrival", player, pn.state(player).order[player.hp - 1] ?? 7);
            }
            await pn.sustain(player);
        },
        group: "shuoye_pn_return",
    },
    shuoye_pn_moshan: {
        enable: "chooseToUse", selectCard: -1, filterCard: () => false,
        group:"shuoye_pn_impact",
        viewAs: { name: "sha", nature: "fire", isCard: true, storage: { shuoye_pn_moshan: true } },
        mod: {
            cardUsable(card) {
                if (card.name === "sha" && card.storage?.shuoye_pn_moshan) return Infinity;
            },
        },
        viewAsFilter(player) { return !lib.shuoyePuni.state(player).shot && player.hp > 0; },
        prompt: "失去1点体力，视为使用一张火杀",
        async precontent(event, trigger, player) {
            const pn = lib.shuoyePuni;
            pn.save(player, {shot:true});
            if (!lib.shuoyeWj.isXujie(player)) await player.loseHp();
            if (!player.isIn()) { event.result.bool = false; return; }
            // 只让本次视为使用的火杀不计次数，保留使用历史和技能本身的回合限制。
            event.result._apply_args = { ...event.result._apply_args, addCount: false };
            for (const t of event.result.targets || []) pn.fx(player, "beam", t);
        },
        ai: {
            order: 5.3, respondSha: true,
            skillTagFilter(player, tag, arg) {
                if (arg === "respond" || lib.shuoyePuni.state(player).shot || player.hp <= 1) return false;
            },
            result: { player(p) { return p.hp <= 1 && !lib.shuoyeWj.isXujie(p) ? -100 : 0; } },
        },
    },
    shuoye_pn_impact: {
        forced:true, popup:false,
        trigger:{source:"damage"},
        filter(e) {
            if (e.shuoyePnElementFx) return false;
            const use = e.getParent("useCard");
            return !e.unreal && e.num > 0 && e.card?.name === "sha" && use?.skill === "shuoye_pn_moshan"
                && use.card === e.card && use.targets?.includes(e.player);
        },
        async content(event,trigger,player) {
            lib.shuoyePuni.fx(player,"hit",trigger.player);
        },
    },
    shuoye_pn_qianlie: {
        trigger: { player:"useCardAfter" },
        filter(e, p) {
            return p.getHistory("useCard")[0] === e && game.hasPlayer(t => t.countCards("he") > 0);
        },
        async cost(event, trigger, player) {
            const type = get.type2(trigger.card, player);
            const res = await player.chooseTarget("千烈虚光闪：重铸一名角色手牌和装备区中所有非" + get.translation(type) + "牌",
                (card, p, t) => t.countCards("he") > 0)
                .set("pnType", type)
                .set("ai", t => {
                    const p = get.player(), type = get.event().pnType;
                    if (lib.shuoyeWj.isXujie(t)) return 0;
                    const equips = t.countCards("e", c => get.type2(c,t) !== type);
                    if (!equips && t.countCards("h") < 2) return 0;
                    const attitude = get.attitude(p,t);
                    if (attitude < 0) return t.isDamaged() ? 0 : equips * 2 + 0.3;
                    if (attitude > 0 && t.isDamaged()) return (t.hp <= 1 ? 4 : 1.5) - equips;
                    return 0;
                }).forResult();
            if (res.bool) event.result = { bool:true, targets:res.targets, cost_data:type };
        },
        async content(event, trigger, player) {
            const t = event.targets[0], pn = lib.shuoyePuni;
            const cards = t.getCards("he", c => get.type2(c,t) !== event.cost_data);
            if (!cards.length || !t.isIn() || t.hasSkill("shuoye_pn_shengjie")) return;
            const before = pn.kinds(t);
            pn.fx(player, "rain", t, cards.length);
            await t.recast(cards);
            if (!t.isIn() || before === pn.kinds(t)) return;
            await t.recover(1);
            if (t.isIn() && t.hasCard(c => lib.filter.cardDiscardable(c, t, event.name), "he")) {
                await t.chooseToDiscard("he", 1, true);
            }
        },
    },
    shuoye_pn_shengtang: {
        persevereSkill: true, forced: true, priority: 12,
        trigger: {player:"damageBegin4"},
        filter(e, p) {
            return !e._shuoye_juehui && !e.unreal && e.num > 0 && p.isDamaged() && !lib.shuoyePuni.state(p).gate
                && !p.getHistory("damage").some(d => d.num>0 && !d.unreal);
        },
        async content(event, trigger, player) {
            trigger.cancel();
            const pn = lib.shuoyePuni, pending = pn.state(player).pending + 1;
            pn.save(player, {gate:true, pending});
            pn.fx(player,"gate",player,pending);
            await player.recover();
        },
        group: ["shuoye_pn_debt","shuoye_pn_paid"],
    },
    shuoye_pn_debt: {
        persevereSkill: true, forced:true, popup:false,
        trigger: {player:"damageBegin3"},
        filter(e,p) { return !e.unreal && e.num > 0 && lib.shuoyePuni.state(p).pending > 0; },
        async content(event, trigger, player) {
            const n = lib.shuoyePuni.state(player).pending;
            trigger.num += n;
            trigger.shuoyePnDebt = n;
        },
    },
    shuoye_pn_paid: {
        persevereSkill:true, forced:true, popup:false, firstDo:true, priority:90,
        trigger: {player:"damage"},
        filter(e,p) { return e.num > 0 && !e.unreal && lib.shuoyePuni.state(p).pending > 0; },
        async content(event,trigger,player) {
            if (trigger.shuoyePnDebt) game.log(player, "结算了圣堂之门的", "#y" + trigger.shuoyePnDebt, "层增伤");
            lib.shuoyePuni.save(player, {pending:0});
        },
    },
    shuoye_pn_xuwu: {
        // 原版 _wuxie 在 useCardToBegin 按座次询问。先结算谱尼这一个目标的虚无。
        trigger: {player:["chooseToRespondBegin","chooseToUseBegin"], target:"useCardToBefore"},
        forced:true, priority:18,
        filter(e,p) { return !!lib.shuoyePuni.answer(e,p); },
        async content(event,trigger,player) {
            const pn = lib.shuoyePuni, reply = pn.answer(trigger,player);
            if (!reply) return;
            pn.save(player, {voidUsed:true});
            pn.fx(player,"void");
            if (reply === "wuxie") {
                // 只中和当前目标的牌效；不改父事件的 targets 或 all_excluded。
                const r = player.respond({card:{name:"wuxie",isCard:true},cards:[],source:trigger.player,
                    respondTo:[trigger.player,trigger.card]});
                await r;
                // 和原版无懈一致，抵消事件排在父牌效的队列里，子技能等待它会造成循环等待。
                if (!trigger.finished && !trigger._cancelled && !trigger._neutralized) trigger.neutralize(r);
            } else {
                // 和八卦阵相同的响应入口。交给 chooseToUse / chooseToRespond 消耗一张响应。
                trigger.untrigger();
                trigger.set("responded",true);
                trigger.result = {bool:true,card:{name:reply,isCard:true},cards:[]};
            }
        },
        ai: {
            respondSha:true, respondShan:true,
            skillTagFilter(p) { if (lib.shuoyePuni.state(p).voidUsed) return false; },
        },
    },
    shuoye_pn_yuansu: {
        trigger:{player:"damageBegin4",source:"damageBegin1"},
        forced:true, priority:30,
        filter(e) { return e.num > 0 && !!e.nature && !e.unreal; },
        async content(event,trigger,player) {
            if (event.triggername === "damageBegin4") trigger.cancel();
            else trigger.num++;
            // 标记在本次伤害上，避免魔闪光再叠一层普通命中，不影响其他目标。
            trigger.shuoyePnElementFx = true;
            lib.shuoyePuni.fx(player, "element", trigger.player);
        },
        ai:{nofire:true,nothunder:true},
    },
    shuoye_pn_nengliang: {
        // 在扣血前记下能量，扣血后真身已经切换。最终伤害按 damage 事件读取。
        trigger:{player:"damageBegin4"},
        forced:true, popup:false, lastDo:true, priority:-200000,
        filter(e) { return e.num > 1 && e.source?.isIn() && !e.unreal; },
        async content(event,trigger,player) { trigger.shuoyePnEnergy = true; },
    },
    shuoye_pn_return: {
        trigger:{player:"damage"}, forced:true, popup:false,
        filter(e) { return e.shuoyePnEnergy && e.num > 1 && e.source?.isIn(); },
        async content(event,trigger,player) {
            const source = trigger.source;
            player.logSkill("shuoye_pn_nengliang",source);
            lib.shuoyePuni.fx(player,"return",source,trigger.num);
            await source.damage(player,trigger.num,"nocard");
            if (source.isIn()) await source.recover();
        },
    },
    shuoye_pn_shengming: {
        trigger:{player:["recoverBegin","loseHpBegin"]}, direct:true, priority:20,
        filter(e) { return !e.shuoyePnConverted && e.num > 0; },
        async content(event,trigger,player) {
            const up = trigger.name === "loseHp";
            const result = await player.chooseBool("生命：是否将本次" + (up ? "失去" : "回复") + trigger.num
                + "点体力改为" + (up ? "回复" : "失去") + "等量体力？").set("choice",up)
                .set("ai", () => get.event().choice).forResult();
            if (!result.bool) return;
            player.logSkill(event.name);
            trigger.cancel();
            lib.shuoyePuni.fx(player,"life",player,up ? 1 : -1);
            const next = up ? player.recover(trigger.num) : player.loseHp(trigger.num);
            next.shuoyePnConverted = true;
            await next;
        },
    },
    shuoye_pn_lunhui: {
        enable:"phaseUse", usable:1,
        async content(event,trigger,player) {
            const pn = lib.shuoyePuni, order = pn.state(player).order.slice();
            const label = id => get.translation(lib.skill.shuoye_pn_zhenshen.derivation[id]);
            const labels = order.map((id,i) => [String(i), (i+1) + "体力 · " + label(id)]);
            const result = await player.chooseButton(["轮回：选择两个体力位置交换封印",[labels,"textbutton"]], 2, true)
                .set("ai",button => [3,5,6,0,1,2,4][Number(button.link)]).forResult();
            if (!result.bool || result.links?.length !== 2) return;
            const [a,b] = result.links.map(Number);
            if (a===b || ![a,b].every(i => Number.isInteger(i) && i>=0 && i<7)) return;
            [order[a], order[b]] = [order[b], order[a]];
            game.log(player, "调换了", "#y" + label(order[b]), "与", "#y" + label(order[a]), "的位置");
            pn.save(player,{order});
            pn.align(player);
            pn.fx(player,"swap",player,a*10+b);
            await pn.sustain(player);
        },
        group:"shuoye_pn_reverse",
        ai:{order:8,result:{player(p){ return lib.shuoyePuni.state(p).order[2] !== 6 ? 1 : 0; }}},
    },
    shuoye_pn_reverse: {
        trigger:{player:"changeHpBegin"}, forced:true, lastDo:true, priority:-100000,
        filter(e,p) {
            if (lib.shuoyePuni.state(p).saved || e.num >= 0 || p.hp <= 0) return false;
            const parent = e.getParent();
            const armor = parent?.name === "damage" && !parent.nohujia && !p.hasSkillTag("nohujia") ? p.hujia : 0;
            return p.hp + e.num + armor <= 0;
        },
        async content(event,trigger,player) {
            trigger.cancel();
            // 限定的是免疫分支，不可 awakenSkill 整个轮回。换出再换回也不刷新。
            lib.shuoyePuni.save(player,{saved:true});
            lib.shuoyePuni.fx(player,"rebirth");
        },
    },
    shuoye_pn_yongheng: {
        trigger:{player:"loseAfter",global:["gainAfter","loseAsyncAfter","equipAfter","addJudgeAfter","addToExpansionAfter"]},
        forced:true, popup:false,
        filter(e,p) {
            if (p._pnDrawing || p.countCards("h") >= p.getDamagedHp()) return false;
            return (e.name === "lose" && e.player === p) || e.getl?.(p)?.hs?.length > 0;
        },
        async content(event,trigger,player) { await lib.shuoyePuni.sustain(player); },
    },
    shuoye_pn_shengjie: {
        shuoyeXujie:true, persevereSkill:true, forced:true, firstDo:true, priority:10000,
        group: "shuoye_pn_shengjie_direct",
        onremove(p) {
            game.broadcastAll(function(who) { lib.shuoyePuni?.control(who); }, p);
        },
        trigger:{player:["loseBefore","damageBegin4"]},
        filter(e,p) {
            if (!lib.shuoyePuni.holy(p) || !p.isAlive()) return false;
            if (e.name === "damage") return e.num > 1 && !e.unreal && (lib.shuoyePuni.state(p).gate || !p.isDamaged() || p.getHistory("damage").length > 0);
            return e.type !== "use" && e.cards?.length > 0;
        },
        async content(event,trigger,player) {
            if (trigger.name === "lose") trigger.cancel();
            // 伤害上限由虚界技统一结算，此处只表现盾面。
            lib.shuoyePuni.fx(player,"holy",player,trigger.name === "lose" ? 1 : 0);
        },
        mod:{
            canBeGained(card,source,target) { if (lib.shuoyePuni.holy(target)) return false; },
            canBeDiscarded(card,source,target) { if (lib.shuoyePuni.holy(target)) return false; },
            cardDiscardable(card,p) { if (lib.shuoyePuni.holy(p)) return false; },
        },
        ai: {
            directHit_ai: true,
            skillTagFilter(p, tag, arg) {
                if (tag === "directHit_ai" && (!lib.shuoyePuni.holy(p) || lib.shuoyeWj.isXujie(arg?.target))) return false;
            },
        },
    },
    shuoye_pn_shengjie_direct: {
        charlotte: true, silent: true, forced: true, firstDo: true,
        trigger: { player: "useCard0" },
        filter(e, p) { return lib.shuoyePuni.holy(p); },
        async content(event, trigger) {
            // 只标记本次用牌，覆盖目标和场外无懈。其他虚界持有者由原有全局技恢复响应权。
            trigger.directHit.addArray(game.players);
        },
    },
};
