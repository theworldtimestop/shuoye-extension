import { lib, game, ui, get, _status } from "noname";
import { dealTime } from "./altairFx.js";

// 移植自「动漫游戏」dmyx_new_a_er。派生牌、技能、标记均使用独立标识。
export const intros = { shuoye_altair: "“阿尔泰尔”名字来源为天鹰座α星（Altair，中国称之为牛郎星，在日文中称作“彦星”。）<br>实际身份是以社交游戏《悠久大战巨大天体》中登场的角色“白诘草”为原型创作的二次同人角色“阿尔泰尔”。<br>最早登场于岛崎刹那创作的视频《アルタイル/World Étude》。<br>在阿尔泰尔诞生之际，创造主——岛崎刹那便已悲惨地死去。即便她可脱离自己作品的束缚踏入现实，她也心甘情愿地要为刹那执行《アルタイル/World Etude》中“不如一切都消失就好”的愿望。因而她看似冷静，其实对现实世界有着强烈的怒意，对他人则用虚假的笑容来掩饰自己的想法。<br>称自己的创造主——岛崎刹那为盟友，但阿尔泰尔并非是按照岛崎刹那写下的剧本而行动，而是自己决定的。<br>对其创造主有着无比的敬爱之情，若有人对刹那有丝毫的不敬，则会发怒。对敌人冷酷无情，但对于能理解她的人，则会以善意待之。<br>森罗万象<br>万有之力，万物流转，真界转生之力 从无中生出有，创造和更改实际存在并正确继承了规则的因果，获得无限的能力，甚至是无视物理规则，篡改逻辑、法则、现实、概念等等，但这个能力需要现实这个媒介。 森罗万象是可以从虚无中创造出一切的力量。<br>从无中生出有，从虚无中诞生出一切，从而改变因果，获得无限的可能，从而改变设定，获取各种各样的能力，统称为“森罗万象”。<br>主要武器为军刀，推测每一把军刀象征一种能力，是森罗万象的具体化。但不排除有更多种类的能力未展现。<br>“为吾等的世界带来变革，于诸神之地施行制裁。”" };
export const characters = {
    shuoye_altair: {
        sex: "female", group: "shen", hp: 3, maxHp: 3,
        skills: ["sy_alt_yuezhang", "sy_alt_junlin", "sy_alt_zongdao", "sy_alt_zhuyuan"],
        img: "extension/朔夜/image/shuoye_altair.jpg",
        dieAudios: ["ext:朔夜/audio/altair/voice/altair_die.mp3"],
    },
};
export const cards = {
    sy_alt_saber: {
        type: "equip", subtype: "equip1", fullskin: true, image: "ext:朔夜/image/sy_alt_saber.png",
        distance: { attackFrom: -1 }, destroy: "discardPile",
        ai: { equipValue(card, p) { return p?.hasSkill("sy_alt_zhuyuan") ? 5 : 2.5; } },
    },
};
export const translates = {
    shuoye_altair: "阿尔泰尔", sy_alt_saber: "军刀",
    sy_alt_saber_info: "锁定技，此牌进入弃牌堆时销毁。",
    sy_alt_junlin: "君临", sy_alt_move: "君临",
    sy_alt_junlin_info: "锁定技，①游戏开始时，你获得40张【军刀】，随机装备一张，自下家起依次给每名其他角色的武将牌放置一张，其余随机洗入牌堆。【军刀】不计入你的手牌上限。②你可以观看武将牌上有【军刀】的其他角色的手牌。③每名角色回合结束时，所有武将牌上的【军刀】同时移至下家（跳过你）。然后，你获得每名武将牌上有多张【军刀】的角色武将牌上的所有【军刀】，并对其造成X−1点伤害（X为其以此法失去的军刀数）。",
    sy_alt_zongdao: "纵刀", sy_alt_fill: "纵刀", sy_alt_recycle: "纵刀",
    sy_alt_zongdao_info: "①出牌阶段限三次，若你拥有〖君临〗，选择一名角色。若其武将牌上有【军刀】，令其本次移动停止，或改移至上家（跳过你）。否则，将一名角色区域内的一张【军刀】置于其武将牌上，然后失去牌的角色摸一张牌。②出牌阶段结束时，你可以令所有武将牌上没有【军刀】的角色各从牌堆随机取一张【军刀】置于武将牌上。③弃牌阶段结束时，你可以将任意张手牌中的【军刀】随机放回牌堆，然后摸两张牌，并在〖铸源〗中记录等量未记录的不同基本牌或普通锦囊牌名。",
    sy_alt_zhuyuan: "铸源", sy_alt_cast: "铸源", sy_alt_cast_backup: "铸源",
    sy_alt_zhuyuan_info: "①游戏开始时，你记录至多三个不同的基本牌或普通锦囊牌名。②每回合限三次，你可以将一张同类型的牌和一张【军刀】当作一张已记录的牌使用或打出，然后移除该记录。若你的武器栏有【军刀】，改为将任意一张牌当作该牌使用或打出。",
    sy_alt_yuezhang: "乐章", sy_alt_compose: "乐章",
    sy_alt_yuezhang_info: "①游戏开始时及出牌阶段限一次，你可以从剩余曲目、奏法、弦调中各随机列出X项，各选一项组成乐章，令一名角色获得之，并移除选过的项目。X初始为2，每次成功后加1，至多为5。每局至多创作开局存活人数+2首，至多8首。②锁定技，你创作的乐章失效时，在〖铸源〗中记录两个未记录的不同基本牌或普通锦囊牌名。",
    sy_alt_faq: "森罗万象·乐章曲", sy_alt_faq_info: "曲目决定触发时机，奏法决定条件，弦调决定效果与失效条件。乐章均为锁定技，每首计为两个技能。",
};
const blade = "sy_alt_saber", tag = "sy_alt_junlin";
const knives = p => p.getExpansions(tag);
const start = { global: "phaseBefore", player: "enterGame" };
const atStart = e => e.name !== "phase" || game.phaseNumber === 0;
const randomSlot = () => ui.cardPile.childNodes[get.rand(0, ui.cardPile.childElementCount)] || null;
async function place(p, cards, source) {
    const next = p.addToExpansion(cards, source, false);
    next.gaintag.add(tag);
    await next;
}

// 仅发送公开的牌名、编号和指令。重连回调先于玩家节点创建，在下一帧恢复。
function sync(p, key, value) {
    p.storage[key] = value;
    if (!_status.connectMode || game.online) return;
    game.broadcast(function (p, key, value) { p.storage[key] = value; }, p, key, value);
    const state = _status.postReconnect ??= {};
    const entry = state.sy_alt_state ??= [function (rows) {
        lib.syAltFx?.restore(rows);
    }, {}];
    (entry[1][p.playerid] ??= {})[key] = value;
}
function show(owner, mode = "idle", paths = []) {
    if (!_status.connectMode) return lib.syAltFx?.play(owner, mode, paths);
    game.broadcastAll(function (p, mode, paths) {
        lib.syAltFx?.play(p, mode, paths);
    }, owner, mode, paths);
}
// 主机将同一组台词洗牌，用完一轮再抽。只广播选好的文件名，不等待播放。
const lines = new Map();
function speak(name, count = 1) {
    if (_status.connectMode && game.online) return;
    if (count > 1) {
        let bag = lines.get(name);
        if (!bag?.length) {
            bag = Array.from({ length: count }, (_, i) => i + 1).randomSort();
            lines.set(name, bag);
        }
        name += bag.pop();
    }
    if (!_status.connectMode) return skills._sy_alt_voice.playLine(name);
    game.broadcastAll(function (line) {
        lib.skill._sy_alt_voice?.playLine?.(line);
    }, name);
}
let currentVoice;
// 本机或房主抽一次，两版同场共用。曲名随君临的公开状态同步，重连不重新抽签。
function pickTheme() {
    return _status.altairOpeningTrack ??= Math.random() < 0.5 ? "gravityWall" : "shout";
}
async function march(event, trigger, player) {
    const seats = game.filterPlayer().sortBySeat(player);
    const moves = [], held = [];
    for (const from of seats) {
        const n = from.storage.sy_alt_order || 0;
        const cards = knives(from).slice();
        if (!cards.length) continue;
        if (n === 1) { held.push(from.playerid); continue; }
        const dir = n === -1 ? "previous" : "next";
        let to = from[dir];
        if (to === player) to = to[dir];
        if (to && to !== from && to.isIn()) moves.push({ from, to, cards, n });
    }
    // 先快照，再按实体牌转移。不开逐人的 giveAuto 动画，也不等待客户端。
    const paths = [];
    for (const { from, to, cards, n } of moves) {
        if (!from.isIn() || !to.isIn()) continue;
        const moving = cards.filter(c => knives(from).includes(c));
        if (!moving.length) continue;
        await place(to, moving, from);
        const count = moving.filter(c => knives(to).includes(c)).length;
        if (count) paths.push([from.playerid, to.playerid, count, n]);
    }
    for (const p of seats) if (p.storage.sy_alt_order) sync(p, "sy_alt_order", 0);
    if (!player.isIn()) return;
    const groups = game.filterPlayer(p => knives(p).length > 1).map(p => [p, knives(p).slice()]);
    // 移位、转刃共用一次计时。结算不等音效、飞行动画或客机回执。
    const launch = groups.length ? (paths.length ? 420 : 110) : 0;
    const duration = lib.config.game_speed === "vvfast" ? launch / 3 : launch;
    show(player, "march", [paths, groups.map(([p, cs]) => [p.playerid, cs.length]), held, duration]);
    if (launch) await game.delay(0, Math.max(0, launch - 28));
    let since = performance.now(), announced = false;
    for (const [p, list] of groups) {
        if (performance.now() - since > 8) {
            await yieldPaint();
            since = performance.now();
        }
        if (!player.isIn() || !p.isIn()) continue;
        const cards = list.filter(c => knives(p).includes(c));
        if (cards.length < 2) continue;
        await player.gain(cards, p);
        const lost = cards.filter(c => !knives(p).includes(c)).length;
        if (lost > 1 && !announced) {
            announced = true;
            speak("new_junlin_damage", 2);
        }
        if (lost > 1 && p.isIn() && player.isIn()) {
            if (performance.now() - since > 8) {
                await yieldPaint();
                since = performance.now();
                if (!player.isIn() || !p.isIn()) continue;
            }
            const damage = p.damage(lost - 1, player);
            // 只在本次伤害进入体力结算时标出受击者。防止伤害时不会创建这个子事件。
            damage.pushHandler("onNextChangeHp", function (change, option) {
                if (option.state !== "begin" || change.num >= 0 || change.getParent().player !== change.player) return;
                game.broadcastAll(function (id, amount) {
                    lib.syAltFx?.strike?.(id, amount);
                }, change.player.playerid, -change.num);
            });
            await damage;
        }
    }
}
const pileBlades = () => Array.from(ui.cardPile.childNodes).filter(c => c.name === blade);
// 大量收牌、扣血和相关触发挤在同一任务中时，允许本机先提交一帧。
// 只有超出时间预算的批次会进入；超时或切到后台无需等下一帧，更不依赖客机。
function yieldPaint() {
    if (globalThis.document?.hidden || !globalThis.requestAnimationFrame) return Promise.resolve();
    return new Promise(resolve => {
        const frame = globalThis.requestAnimationFrame(() => {
            globalThis.clearTimeout(limit);
            globalThis.setTimeout(resolve, 0);
        });
        const limit = globalThis.setTimeout(() => {
            globalThis.cancelAnimationFrame(frame);
            resolve();
        }, 28);
    });
}
function yieldUI() {
    if (globalThis.document?.hidden) return Promise.resolve();
    return new Promise(resolve => globalThis.setTimeout(resolve, 0));
}
export const skills = {
    // 击杀按武将身份和实际死亡来源判断。阵亡交给引擎，只停掉未播完的技能台词。
    _sy_alt_voice: {
        trigger: { source: "die", player: "die" },
        charlotte: true, silent: true, forceDie: true,
        filter(e, p) {
            return !e.reserveOut && [p.name, p.name1, p.name2].includes("shuoye_altair") &&
                (e.player === p || (e.source === p && p.isIn()));
        },
        async content(event, trigger, player) {
            speak(trigger.player === player ? null : "altair_kill");
        },
        playLine(line) {
            if (line && (!lib.config.background_speak || !lib.config.volumn_audio)) return;
            const audio = line && game.playAudio("ext:朔夜/audio/altair/voice/" + line + ".mp3");
            if (line && !audio) return;
            if (currentVoice && !currentVoice.ended) {
                currentVoice.autoplay = false;
                currentVoice.oncanplay = null;
                currentVoice.pause();
                currentVoice.remove();
            }
            currentVoice = audio;
        },
    },
    sy_alt_junlin: {
        // 开局顺序固定为君临（布刀）→ 铸源（记名）→ 乐章（创作）。
        trigger: start, priority: 3, forced: true, filter: atStart, group: ["sy_alt_move", "sy_alt_reset"],
        derivation: "sy_alt_saber",
        init() { lib.syAltFx?.warm(); },
        mod: {
            ignoredHandcard(card) { if (card.name === blade) return true; },
            cardDiscardable(card, p, reason) { if (reason === "phaseDiscard" && card.name === blade) return false; },
        },
        intro: { content: "expansion", markcount: "expansion" },
        onremove(p) {
            if (!game.online && knives(p).length) p.loseToDiscardpile(knives(p));
            sync(p, "sy_alt_active", false);
        },
        async content(event, trigger, player) {
            // 只在主机抽花色。先装备和布刀，再分批生成要洗进牌堆的实体牌。
            const suits = Array.from({ length: 40 }, (_, i) => i % 2 ? "club" : "spade");
            const take = () => game.createCard2(blade, suits.randomRemove(), 1);
            game.broadcastAll(function () { lib.inpile.add("sy_alt_saber"); });
            sync(player, "sy_alt_active", { theme: pickTheme() });
            // 演出随房主速度缩放，只用主机时钟。game.delay 在 vvfast 下会自行除以三。
            const speed = lib.config.game_speed;
            const pace = ({ fast: 0.88, vfast: 0.74, vvfast: 0.58 })[speed] || 1;
            const wind = 2300 * pace, deal = dealTime(game.players.length - 1) * pace;
            const waitUntil = async deadline => {
                const left = deadline - performance.now();
                if (left > 0) await game.delay(0, left * (lib.config.game_speed === "vvfast" ? 3 : 1));
            };
            const startTime = performance.now();
            show(player, "opening", [wind, deal]);
            speak("new_junlin_start");
            if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
            else await yieldUI();
            await player.equip(take());
            await waitUntil(startTime + wind);
            const targets = [];
            let since = performance.now();
            for (const p of game.filterPlayer(t => t !== player).sortBySeat(player.getNext())) {
                if (!suits.length) break;
                if (performance.now() - since >= 14) {
                    await yieldUI();
                    since = performance.now();
                }
                if (!p.isIn()) continue;
                const card = take();
                await place(p, card);
                if (knives(p).includes(card)) targets.push(p.playerid);
            }
            // 仅发送实际落牌的座位，剩余军刀在飞行期间分批生成，结束后再显示铸源选牌。
            const landing = performance.now() + deal;
            show(player, "deal", targets);
            const cards = [];
            for (const suit of suits) {
                if (performance.now() - since >= 14) {
                    await yieldUI();
                    since = performance.now();
                }
                cards.push(game.createCard2(blade, suit, 1));
            }
            if (cards.length) await game.cardsGotoPile(cards, randomSlot);
            lib.syAltFx?.refresh();
            await waitUntil(landing);
        },
        ai: { viewHandcard: true, skillTagFilter(p, tag, target) {
            return !!target?.getExpansions && p !== target && target.getExpansions("sy_alt_junlin").length > 0;
        } },
    },
    sy_alt_move: {
        trigger: { global: "phaseEnd" }, forced: true,
        filter() { return game.hasPlayer(t => knives(t).length > 0 || t.storage.sy_alt_order); },
        content: march,
    },
    sy_alt_reset: {
        trigger: { global: "phaseAfter" }, silent: true, charlotte: true,
        filter() { return game.hasPlayer(t => t.storage.sy_alt_order); },
        async content() { for (const p of game.filterPlayer()) if (p.storage.sy_alt_order) sync(p, "sy_alt_order", 0); },
    },
    sy_alt_zongdao: {
        enable: "phaseUse", usable: 3, group: ["sy_alt_fill", "sy_alt_recycle"],
        filter(e, p) { return p.hasSkill("sy_alt_junlin"); },
        filterTarget(card, player, target) {
            if (target.getExpansions("sy_alt_junlin").length) return !target.storage.sy_alt_order;
            return game.hasPlayer(t => t.countCards("hej", { name: "sy_alt_saber" }) > 0);
        },
        async content(event, trigger, player) {
            const p = event.target;
            if (knives(p).length) {
                const { control } = await player.chooseControl("停止", "逆移").set("prompt", "纵刀 · " + get.translation(p))
                    .set("ai", function () { return game.hasPlayer(t => t.storage.sy_alt_order === 1) ? 1 : 0; }).forResult();
                if (!["停止", "逆移"].includes(control) || !p.isIn() || !knives(p).length || p.storage.sy_alt_order) return;
                sync(p, "sy_alt_order", control === "停止" ? 1 : -1);
                game.log(player, "令", p, "的军刀", control);
                show(player, "order");
                speak("new_zongdao", 3);
                return;
            }
            const { targets } = await player.chooseTarget("纵刀 · 选择区域内有军刀的角色", true, function (card, player, target) {
                return target.countCards("hej", { name: "sy_alt_saber" }) > 0;
            }).set("ai", function (t) { return t === _status.event.player ? 4 : -get.attitude(_status.event.player, t); }).forResult();
            const from = targets?.[0];
            if (!from?.isIn()) return;
            const { links } = await player.choosePlayerCard(from, "hej", true, "visible")
                .set("filterButton", function (b) { return b.link.name === "sy_alt_saber"; }).forResult();
            const c = links?.[0];
            if (!p.isIn() || knives(p).length || c?.name !== blade || !from.getCards("hej").includes(c)) return;
            await place(p, c, from);
            if (!from.getCards("hej").includes(c) && from.isIn()) await from.draw();
            show(player);
        },
        ai: { order: 8, result: { target(p, t) { return t.getExpansions("sy_alt_junlin").length ? -1 : 0.2; } } },
    },
    sy_alt_fill: {
        trigger: { player: "phaseUseEnd" }, prompt: "纵刀 · 为所有武将牌上没有军刀的角色补一把军刀？",
        filter() { return game.hasPlayer(p => !knives(p).length) && pileBlades().length > 0; },
        async content(event, trigger, player) {
            for (const p of game.filterPlayer(t => !knives(t).length).sortBySeat(player)) {
                const c = pileBlades().randomGet();
                if (!c) break;
                if (p.isIn() && !knives(p).length) await place(p, c);
            }
            show(player);
        },
    },
    sy_alt_recycle: {
        trigger: { player: "phaseDiscardEnd" }, direct: true,
        filter(e, p) { return p.countCards("h", { name: blade }) > 0; },
        async content(event, trigger, player) {
            const { cards } = await player.chooseCard("纵刀 · 放回任意张军刀，摸两张牌并记录等量牌名", "h", [1, Infinity],
                function (c) { return c.name === "sy_alt_saber"; }).set("ai", function () { return 1; }).forResult();
            if (!cards?.length) return;
            player.logSkill("sy_alt_recycle");
            await player.lose(cards, ui.cardPile).set("insert_index", randomSlot);
            const n = cards.filter(c => c.parentNode === ui.cardPile).length;
            game.updateRoundNumber();
            if (!n) return;
            await player.draw(2);
            await record(player, n);
        },
    },
};

async function record(p, n, optional = false) {
    if (!p.isIn()) return;
    const old = p.getStorage("sy_alt_zhuyuan");
    const pool = lib.inpile.filter(name => !old.includes(name) && ["basic", "trick"].includes(get.type(name, false)));
    n = Math.min(pool.length, n);
    if (!n) return;
    const { links } = await p.chooseButton(["铸源 · 记录" + (optional ? "至多" : "") + get.cnNumber(n) + "个牌名", [pool, "vcard"]],
        optional ? [1, n] : n, !optional).set("ai", function (b) {
        return ({ wuxie: 7, tao: 6, shan: 5, wuzhong: 5, shunshou: 4, sha: 3 })[b.link[2]] || 1;
    }).forResult();
    const names = [...new Set(links?.map(l => l[2]).filter(k => pool.includes(k)))].slice(0, n);
    if (!names.length) return;
    sync(p, "sy_alt_zhuyuan", old.concat(names));
    p.markSkill("sy_alt_zhuyuan");
    game.log(p, "以〖铸源〗记录了", "#y" + get.translation(names));
}
skills.sy_alt_zhuyuan = {
    trigger: start, priority: 2, filter: atStart, direct: true, group: "sy_alt_cast",
    marktext: "铸", intro: { content: "已记录：$" },
    async content(event, trigger, player) { await record(player, 3, true); },
};
skills.sy_alt_cast = {
    enable: ["chooseToUse", "chooseToRespond"], usable: 3,
    canCast(p, name) {
        if (!p.getStorage("sy_alt_zhuyuan").includes(name)) return false;
        // 选择事件同步 stat，使用和打出都由引擎计入 sourceSkill。
        if (p.getStat("skill").sy_alt_cast >= 3) return false;
        const cs = p.getCards("hes").filter(c => game.checkMod(c, p, "unchanged", "cardEnabled2", p) !== false);
        return p.getEquip("sy_alt_saber") ? cs.length > 0 :
            cs.some(c => c.name === "sy_alt_saber") && cs.some(c => c.name !== "sy_alt_saber" && get.type2(c) === get.type2(name));
    },
    filter(e, p) {
        return p.getStorage("sy_alt_zhuyuan").some(name => lib.skill.sy_alt_cast.canCast(p, name) &&
            (name === "sha" ? [undefined, ...lib.inpile_nature] : [undefined]).some(nature => e.filterCard({ name, nature }, p, e)));
    },
    hiddenCard(p, name) { return lib.skill.sy_alt_cast.canCast(p, name); },
    consume(result, p) {
        const name = result.card.name;
        const rest = p.getStorage("sy_alt_zhuyuan").filter(k => k !== name);
        sync(p, "sy_alt_zhuyuan", rest);
        if (rest.length) p.markSkill("sy_alt_zhuyuan");
        else p.unmarkSkill("sy_alt_zhuyuan");
        speak("new_zhuyuan", 2);
    },
    chooseButton: {
        dialog(e, p) {
            const list = [];
            for (const name of p.getStorage("sy_alt_zhuyuan")) {
                list.push([get.type(name), "", name]);
                if (name === "sha") for (const nature of lib.inpile_nature) list.push(["basic", "", name, nature]);
            }
            return ui.create.dialog("铸源", [list, "vcard"]);
        },
        filter(b, p) {
            const e = _status.event.getParent();
            return lib.skill.sy_alt_cast.canCast(p, b.link[2]) && e.filterCard({ name: b.link[2], nature: b.link[3] }, p, e);
        },
        check(b) {
            if (_status.event.getParent().type !== "phase") return 1;
            return _status.event.player.getUseValue({ name: b.link[2], nature: b.link[3] });
        },
        // backup 随 _sendskill 回传。用普通函数，所有回调只读参数、引擎全局或已注册技能。
        backup(links, p) {
            return {
                position: "hes", selectCard: p.getEquip("sy_alt_saber") ? 1 : 2,
                complexCard: true, popname: true, audio: [], // 使用和打出时都跳过报牌，仅由 consume 播放铸源台词。
                viewAs: { name: links[0][2], nature: links[0][3] },
                filterCard: function (card, player) {
                    if (player.getEquip("sy_alt_saber")) return true;
                    if (ui.selected.cards.length) return card.name === "sy_alt_saber";
                    return card.name !== "sy_alt_saber" && get.type2(card) === get.type2(lib.skill.sy_alt_cast_backup.viewAs);
                },
                check: function (card) { return 10 - get.value(card); },
                onuse: function (result, player) { lib.skill.sy_alt_cast.consume(result, player); },
                onrespond: function (result, player) { lib.skill.sy_alt_cast.consume(result, player); },
            };
        },
        prompt(links, p) {
            return (p.getEquip("sy_alt_saber") ? "将任意一张牌" : "先选一张同类型牌，再选一张军刀，") +
                "当作" + get.translation({ name: links[0][2], nature: links[0][3] }) + "使用或打出";
        },
    },
    ai: {
        respondSha: true, respondShan: true, save: true,
        skillTagFilter(p, tag, arg) {
            const can = name => lib.skill.sy_alt_cast.canCast(p, name);
            if (tag === "save") return can("tao") || (arg === p && can("jiu"));
            return can(tag === "respondSha" ? "sha" : "shan");
        },
    },
};

// 乐章只同步选项编号。触发器和效果在双方加载扩展时即已注册，不在局中拼接函数。
function numbered(e, p, parity) {
    const phase = e.getParent("phaseUse");
    if (!phase || phase.player !== p) return false;
    const n = p.getHistory("useCard", c => c.getParent("phaseUse") === phase).indexOf(e) + 1;
    return n > 0 && n <= 6 && n % 2 === parity;
}
const times = [
    ["出牌阶段使用第1、3、5张牌时", { player: "useCard" }, (e, p) => numbered(e, p, 1)],
    ["出牌阶段使用第2、4、6张牌时", { player: "useCard" }, (e, p) => numbered(e, p, 0)],
    ["摸牌阶段开始时", { player: "phaseDrawBegin" }],
    ["每轮开始时", { global: "roundStart" }],
    ["使用装备牌后", { player: "useCardEnd" }, e => get.type(e.card) === "equip"],
    ["使用实体锦囊牌后", { player: "useCardEnd" }, e => e.card.isCard && get.type(e.card) === "trick"],
    ["使用实体基本牌后", { player: "useCardEnd" }, e => e.card.isCard && get.type(e.card) === "basic"],
    ["你的回合结束时", { player: "phaseEnd" }],
    ["弃牌阶段结束时", { player: "phaseDiscardEnd" }],
    ["弃牌阶段开始时", { player: "phaseDiscardBegin" }],
    ["你的回合开始时", { player: "phaseBegin" }],
    ["出牌阶段开始时", { player: "phaseUseBegin" }],
    ["一名角色回复体力后", { global: "recoverAfter" }],
    ["使用或打出实体【杀】后", { player: ["useCardEnd", "respondEnd"] }, e => e.card.isCard && e.card.name === "sha"],
    ["受到其他角色的伤害后", { player: "damageEnd" }, (e, p) => e.source && e.source !== p],
    ["失去装备区的牌后", { player: "loseAfter", global: ["equipAfter", "addJudgeAfter", "gainAfter", "loseAsyncAfter", "addToExpansionAfter"] }, (e, p) => e.getl?.(p)?.es?.length > 0],
    ["对其他角色造成伤害后", { source: "damageEnd" }, (e, p) => e.player !== p],
    ["一名角色死亡后", { global: "dieAfter" }],
];
const tests = [
    ["手牌数不大于体力值", p => p.countCards("h") <= p.hp],
    ["手牌数大于体力值", p => p.countCards("h") > p.hp],
    ["体力值大于2", p => p.hp > 2],
    ["手牌数大于4", p => p.countCards("h") > 4],
    ["手牌数小于4", p => p.countCards("h") < 4],
    ["场上有判定牌", () => game.hasPlayer(t => t.countCards("j") > 0)],
    ["场上有装备牌", () => game.hasPlayer(t => t.countCards("e") > 0)],
    ["已受伤", p => p.isDamaged()],
    ["未受伤", p => !p.isDamaged()],
    ["没有手牌", p => !p.countCards("h")],
    ["技能数小于体力值", p => p.getSkills().reduce((n, s) => n + (s.startsWith("sy_alt_song_") ? 2 : lib.skill[s]?.charlotte ? 0 : 1), 0) < p.hp],
    ["无限制", () => true], ["无限制", () => true],
    ["装备区有牌", p => p.countCards("e") > 0],
    ["你的回合内", p => _status.currentPhase === p],
    ["你的回合外", p => _status.currentPhase !== p],
    ["有人体力值为3", () => game.hasPlayer(t => t.hp === 3)],
    ["有人处于出牌阶段", () => game.hasPlayer(t => t.isPhaseUsing())],
];
const effects = [
    ["交给其他角色一张手牌", "给牌前或给牌后没有手牌", -1],
    ["增加1点体力上限", "增加后体力上限大于4", 1],
    ["摸一张牌", "摸牌后手牌数大于8", 1],
    ["失去1点体力", "回复体力后，累计回复至少两次", -1],
    ["摸两张牌", "摸牌后手牌数大于6", 1],
    ["弃置两张牌", "因此失去某区域内的所有牌", -1],
    ["受到1点无来源火焰伤害", "造成或受到有来源的火焰伤害", -1],
    ["受到1点无来源雷电伤害", "造成或受到有来源的雷电伤害", -1],
    ["对攻击范围内随机一名其他角色使用【杀】", "无目标或有人进入濒死", 1],
    ["可以视为使用【过河拆桥】", "此牌被响应", 1],
    ["从弃牌堆获得一张黑色牌", "回合结束时本回合未使用黑色牌", 1],
    ["从牌堆获得一张红色牌", "回合结束时本回合未使用红色牌", 1],
    ["摸五张牌", "摸牌后", 1],
    ["随机弃置五张牌", "弃牌后", -1],
    ["摸两张牌，然后弃置两张牌", "发动三次后", 1],
    ["弃置所有手牌并摸等量牌", "以此法摸牌少于三张", 1],
];
function describe(s) {
    const [action, expire] = effects[s.fx];
    return "锁定技，" + times[s.time][0] + "，" + (tests[s.test][0] === "无限制" ? "" : "若" + tests[s.test][0] + "，") +
        "你" + action + "。<br>失效条件：" + expire + "。";
}
const keyOf = i => "sy_alt_song_" + i;
async function compose(p) {
    const state = p.storage.sy_alt_score;
    if (!state?.left) return;
    const dialog = ["森罗万象 · 还可创作" + state.left + "首"];
    const options = [times, tests, effects].map((table, i) => {
        const codes = state.pool[i].randomGets(state.size);
        dialog.push('<div class="text center">' + ["曲目 · 时机", "奏法 · 条件", "弦调 · 效果"][i] + "</div>",
            [codes.map(k => [i + "-" + k, table[k][0] + (i === 2 ? "<br>失效：" + table[k][1] : "")]), "textbutton"]);
        return codes;
    });
    const { links } = await p.chooseButton(dialog, 3, false).set("complexSelect", true)
        .set("filterButton", function (b) { return b.link.split("-")[0] === String(ui.selected.buttons.length); })
        .set("ai", function (b) { return ["1-11", "1-12"].includes(b.link) ? 3 : 1 + Math.random(); }).forResult();
    if (links?.length !== 3 || !links.every((k, i) => options[i].some(n => k === i + "-" + n))) return;
    const [time, test, fx] = links.map(k => Number(k.split("-")[1]));
    const s = { time, test, fx, owner: p.playerid, count: 0 };
    const key = keyOf(time);
    const { targets } = await p.chooseTarget("乐章 · 选择获得者", describe(s), true, function (card, player, target) {
        return !target.storage[_status.event.syAltKey];
    }).set("syAltKey", key).set("syAltSign", effects[fx][2]).set("ai", function (t) {
        return get.attitude(_status.event.player, t) * _status.event.syAltSign;
    }).forResult();
    const t = targets?.[0];
    if (!t?.isIn() || t.storage[key]) return;
    sync(p, "sy_alt_score", { left: state.left - 1, size: Math.min(5, state.size + 1),
        pool: state.pool.map((row, i) => row.filter(n => n !== [time, test, fx][i])) });
    sync(t, key, s);
    t.addTempSkill(key, { player: "die" });
    t.markSkill(key);
    speak("new_yuezhang_enable", 2);
    game.log(p, "为", t, "创作了乐章", "#y" + describe(s).replace("<br>", " "));
}
skills.sy_alt_yuezhang = {
    trigger: start, priority: 1, filter: atStart, unique: true, charlotte: true, direct: true,
    group: "sy_alt_compose", derivation: "sy_alt_faq",
    async content(event, trigger, player) {
        sync(player, "sy_alt_score", { left: Math.min(8, game.countPlayer() + 2), size: 2,
            pool: [times, tests, effects].map(row => row.map((_, i) => i)) });
        await compose(player);
    },
};
skills.sy_alt_faq = {};
skills.sy_alt_compose = {
    enable: "phaseUse", usable: 1,
    filter(e, p) { return p.storage.sy_alt_score?.left > 0; },
    async content(event, trigger, player) { await compose(player); },
    ai: { order: 12, result: { player: 1 } },
};

async function endSong(p, key) {
    const s = p.storage[key];
    if (!s) return;
    sync(p, key, null);
    p.removeSkill(key);
    p.unmarkSkill(key);
    game.log(p, "的乐章失效");
    speak("new_yuezhang_end", 2);
    const owner = game.players.find(t => t.playerid === s.owner);
    if (owner?.isIn() && owner.hasSkill("sy_alt_yuezhang")) await record(owner, 2);
}
async function perform(p, key, s) {
    switch (s.fx) {
        case 0: {
            if (!p.countCards("h")) return true;
            if (!game.hasPlayer(t => t !== p)) return false;
            const result = await p.chooseCardTarget({
                prompt: "乐章 · 交给一名其他角色一张手牌", position: "h", forced: true,
                filterCard: true, filterTarget: function (c, p, t) { return t !== p; },
                ai1: function (c) { return 8 - get.value(c); },
                ai2: function (t) { return get.attitude(_status.event.player, t); },
            }).forResult();
            if (result.bool) await p.give(result.cards, result.targets[0]);
            return !p.countCards("h");
        }
        case 1: await p.gainMaxHp(); return p.maxHp > 4;
        case 2: await p.draw(); return p.countCards("h") > 8;
        case 3: await p.loseHp(); break;
        case 4: await p.draw(2); return p.countCards("h") > 6;
        case 5: {
            const areas = ["h", "e"].filter(z => p.countCards(z));
            await p.chooseToDiscard("he", 2, true);
            return areas.some(z => !p.countCards(z));
        }
        case 6: case 7: await p.damage(1, "nosource", s.fx === 6 ? "fire" : "thunder"); break;
        case 8: {
            const target = game.filterPlayer(t => t !== p && p.inRange(t) && p.canUse("sha", t, false)).randomGet();
            if (!target) return true;
            await p.useCard({ name: "sha", isCard: false }, target, false);
            break;
        }
        case 9: {
            const card = { name: "guohe", isCard: false, storage: { syAltSong: key } };
            if (p.hasUseTarget(card)) await p.chooseUseTarget(card, false);
            break;
        }
        case 10: case 11: {
            const c = s.fx === 10 ? get.discardPile(c => get.color(c) === "black") : get.cardPile2(c => get.color(c) === "red");
            if (c) await p.gain(c, "gain2");
            break;
        }
        case 12: await p.draw(5); return true;
        case 13: {
            const cs = p.getDiscardableCards(p, "he").randomGets(5);
            if (cs.length) await p.discard(cs);
            return true;
        }
        case 14:
            sync(p, key, { ...s, count: s.count + 1 });
            await p.draw(2);
            await p.chooseToDiscard("he", 2, true);
            return s.count >= 2;
        case 15: {
            const cards = p.getDiscardableCards(p, "h");
            if (cards.length) {
                await p.discard(cards);
                await p.draw(cards.length);
            }
            return cards.length < 3;
        }
    }
    return false;
}
function expired(s, e, p, name) {
    switch (s?.fx) {
        case 3: return name === "recoverAfter" && game.getAllGlobalHistory("changeHp", c => c.player === p && c.num > 0 && c.getParent().name === "recover").length >= 2;
        case 6: case 7: return name === "damageEnd" && e.source && e.hasNature(s.fx === 6 ? "fire" : "thunder");
        case 8: return name === "dying";
        case 9: return ["useCard", "respond"].includes(name) && e.respondTo?.[0] === p && e.respondTo[1]?.storage?.syAltSong === keyOf(s.time);
        case 10: case 11: return name === "phaseEnd" && !p.getHistory("useCard", c => get.color(c.card) === (s.fx === 10 ? "black" : "red")).length;
        default: return false;
    }
}
for (const [i, [title, trigger, match]] of times.entries()) {
    const key = keyOf(i), watch = "sy_alt_expire_" + i;
    translates[key] = "乐章·" + get.cnNumber(i + 1);
    translates[key + "_info"] = "锁定技，" + title + "，按所选奏法和弦调结算。";
    skills[key] = {
        trigger, forced: true, group: watch, marktext: "♫",
        intro: { content(s) { return s ? describe(s) : "已失效"; } },
        filter(e, p) {
            const s = p.storage[key];
            return !!s && (!match || match(e, p)) && tests[s.test][1](p) && !e.getParent(ev => ev.syAltPlaying === key && ev.player === p, true);
        },
        async content(event, trigger, player) {
            const s = player.storage[key];
            event.syAltPlaying = key;
            if (s && await perform(player, key, s)) await endSong(player, key);
        },
        onremove(p) { if (p.storage[key]) sync(p, key, null); },
    };
    skills[watch] = {
        trigger: { player: ["recoverAfter", "damageEnd", "phaseEnd"], source: "damageEnd", global: ["dying", "respond", "useCard"] },
        silent: true, charlotte: true, priority: -5,
        filter(e, p, name) { return expired(p.storage[key], e, p, name); },
        async content(event, trigger, player) { await endSong(player, key); },
    };
}

