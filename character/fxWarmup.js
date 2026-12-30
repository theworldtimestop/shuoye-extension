import { lib, game, _status } from "noname";
import { tracks, render } from "./jiushe/art.js";
import { primeSeals, primeInk } from "./jiushe/tides.js";
import { primeMeteor } from "./jiushe/celestial.js";
import { purpleStamp } from "./jiushe/arcana.js";

// 每台机器只准备本桌角色的画法。不调用 play、广播、录像或结算，也不读取座位布局。
const special = {
    shuoye_lusijian: ["paper-seal", "paper-army"],
    shuoye_taikongyishitaer: ["ishMark", "ishWard", "ishRay", "ishCore"],
};
// 这些演出跟随技能。高羽等角色临时借到时不会更改武将名。
const skillScenes = {
    shuoye_cishenjiwujian: ["abyss", "eclipse"],
};
// 仅为有本地视频的出场武将初始化一次解码器。取本人的一个片段，绝不遍历加载整个目录。
const clips = {
    shuoye_chanliuzi: "video/shuoye_chanliuzi_wupaizi.mp4",
    shuoye_cuige: "video/shuoye_cuige_zhili.mp4",
    shuoye_cuige_boss: "video/shuoye_cuige_zhili.mp4",
    shuoye_ifwutiaowu: "video/shuoye_ifwutiaowu_bg.mp4",
    shuoye_nilu: "audio/nilu_cheer.mp4",
    shuoye_chunyeying: "video/shuoye_chunyeying_binshi.mp4",
    shuoye_luxi: "video/shuoye_luxi_mission.mp4",
    shuoye_leiyi: "video/shuoye_leiyi_4s.mp4",
    shuoye_richekuanjian: "video/shuoye_richekuanjian_cisi.mp4",
    shuoye_zuguoren: "audio/shuoye_zuguoren_awaken.mp4",
    shuoye_fengchuanxiangzi: "audio/安敢一战.mp4",
    shuoye_kongyuanxingzhe: "audio/shuoye_kongyuan_mission.mp4",
    shuoye_yiguyoutai: "audio/全力以赴.mp4",
    shuoye_chengjinji: "audio/shuoye_zuosha_jackpot1.mp4",
};
let decoderReady = false, releaseClip;
function primeClip(id) {
    if (decoderReady || releaseClip || globalThis.navigator?.connection?.saveData) return;
    const video = document.createElement("video");
    // 仅加载到首帧可用，不插入页面、不调用 play，也不接入游戏音乐或暂停逻辑。
    const timer = setTimeout(close, 2500);
    function close() {
        clearTimeout(timer);
        releaseClip = video.onloadeddata = video.onerror = null;
        video.removeAttribute("src");
        video.load();
    }
    releaseClip = close;
    video.muted = video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => { decoderReady = true; close(); };
    video.onerror = close;
    video.src = (lib.assetURL || "") + "extension/朔夜/" + clips[id];
}
function primeVideoSeat(skill, player) {
    if (decoderReady || releaseClip || !player) return;
    const id = player.name1 || player.name;
    const hero = Object.hasOwn(clips, id) ? id : player.name2;
    if (Object.hasOwn(clips, hero) && game.players.includes(player)) queueSeatFx(hero);
}
const pending = new Map(), finished = new Set();
let cancel, sheet, sample, motion, due = 0;
const reduced = () => (motion ??= globalThis.matchMedia?.("(prefers-reduced-motion: reduce)"))?.matches;
const enabled = id => id.startsWith("syjs_") || (lib.config.animation !== false && !reduced());
function surface(w, h) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    // 小样只供本机预绘。避免首次把离屏图送往显卡时与桌面发牌争用合成队列。
    return canvas.getContext("2d", { willReadFrequently: true });
}

// 和无限手套一样，将建图、字形和贴图合成拆给不同的空闲帧。用同样的笔刷、画质和缓存。
function* prepare(id, custom) {
    if (Object.hasOwn(clips, id)) {
        primeClip(id);
        return;
    }
    const light = !!(lib.config.low_performance || reduced());
    sheet ??= surface(192, 192);
    sample ??= surface(32, 32);
    if (!sheet || !sample) return;
    if (custom) {
        yield* custom(sheet, sample, light);
        return;
    }
    const icon = special[id] || skillScenes[id];
    const hero = id.slice(5);
    if (id === "shuoye_taikongyishitaer" && lib.shuoyeArt.primeStarChart) yield* lib.shuoyeArt.primeStarChart(light);
    if (hero === "yuji") {
        primeSeals(sheet);
        sample.drawImage(sheet.canvas, 0, 0, 32, 32);
        yield;
    }
    if (hero === "yuji" || hero === "ink") yield* primeInk(light, hero === "ink" ? sheet : null);
    if (hero === "satoru") {
        purpleStamp();
        yield;
    }
    if (hero === "glory") {
        primeMeteor();
        yield;
    }
    // 集才可由场上第一张基本牌触发，早于自己的出牌阶段。
    const scenes = icon || tracks[hero];
    for (const key of hero === "moon" ? new Set(["genius", ...scenes]) : scenes) {
        // 孙悟空的开局领牌和变牌已有专门预绘，近景棍端共用同一份贴图。
        if (hero === "wukong" && key !== "sky" && key !== "sage") continue;
        if (icon) {
            // 无间的双剑轨迹和收尾闪光只在 65.3% 到 70% 之间同时出现。
            lib.shuoyeArt.paint(sheet, key, key === "abyss" ? .67 : .46, { light, ticks: key === "ishRay" ? 10 : 3, angle: -.55, glyph: "福" });
        } else {
            sheet.setTransform(1, 0, 0, 1, 0, 0);
            sheet.clearRect(0, 0, 192, 192);
            sheet.setTransform(.2, 0, 0, .2, 0, 40);
            render(sheet, {
                w: 960, h: 560, a: [216, 352], b: [738, 194], targets: [[738, 194]],
                key, t: .56, low: light, n: key === "grudge" ? 2 : 3,
            });
        }
        // 让延迟栅格化的 WebView 在后台完成一次合成，无需读回像素。
        sample.drawImage(sheet.canvas, 0, 0, 32, 32);
        yield;
    }
}

function schedule() {
    if (cancel || !pending.size) return;
    if (document.hidden) {
        document.addEventListener("visibilitychange", resume, { once: true });
        cancel = () => document.removeEventListener("visibilitychange", resume);
    } else if (typeof requestIdleCallback === "function" && typeof cancelIdleCallback === "function") {
        // 高刷新率的桌面每帧可能只剩一两毫秒。不要反复重置同一批的超时。
        const now = performance.now();
        if (!due) due = now + 48;
        const token = requestIdleCallback(step, { timeout: Math.max(1, Math.ceil(due - now)) });
        cancel = () => cancelIdleCallback(token);
    } else {
        const token = setTimeout(step, 32);
        cancel = () => clearTimeout(token);
    }
}
function resume() {
    cancel = null;
    schedule();
}
function step(deadline) {
    cancel = null;
    if (_status.over) return reset();
    if (!pending.size) return;
    if (document.hidden) return schedule();
    const forced = !deadline || deadline.didTimeout || performance.now() >= due;
    if (!forced && deadline.timeRemaining() < 1.5) return schedule();
    due = 0;
    const until = performance.now() + 2;
    // 多人同时上场时轮流准备，不让一个角色占满整个队列。
    do {
        const id = pending.keys().next().value, work = pending.get(id);
        pending.delete(id);
        if (!enabled(id) || !stillPresent(id)) {
            work.return();
            continue;
        }
        try {
            if (work.next().done) finished.add(id);
            else pending.set(id, work);
        } catch (err) {
            console.warn("[朔夜] 特效预绘失败，保留实时绘制", id, err);
        }
    } while (pending.size && !forced && performance.now() < until && deadline.timeRemaining() > 2);
    if (pending.size) schedule();
    else sheet = sample = null;
}
function reset() {
    cancel?.();
    releaseClip?.();
    due = 0;
    cancel = sheet = sample = null;
    for (const work of pending.values()) work.return();
    pending.clear();
    finished.clear();
}
// 已有专属 init 的武将等自己的画笔或图集就绪后再入队，不改写技能入口。
export function queueSeatFx(id, custom) {
    if (typeof document === "undefined" || _status.over || pending.has(id) || finished.has(id) || !enabled(id)) return;
    pending.set(id, prepare(id, custom));
    schedule();
}
function stillPresent(id) {
    if (Object.hasOwn(skillScenes, id)) return game.players.some(p => p.hasSkill?.(id));
    if (id.startsWith("art:")) id = id.slice(4);
    return game.players.some(p => p.name === id || p.name1 === id || p.name2 === id);
}
// 普通牌面特效只查该武将的固有技能。与同一武将的视频、专属演出分开去重。
function primeSkillArt(id) {
    const job = "art:" + id;
    if (!enabled(id) || _status.over || finished.has(job) || pending.has(job)) return;
    const hero = lib.character?.[id], skills = hero?.skills || hero?.[3];
    if (!Array.isArray(skills) || !skills.length) return;
    const ready = () => {
        const art = lib.shuoyeArt;
        if (!art?.duration || !stillPresent(job)) return;
        const keys = skills.map(skill => "sy:" + skill).filter(key => art.duration(key));
        if (!keys.length) return;
        queueSeatFx(job, function* (ctx, sample, light) {
            for (const key of keys) {
                art.paint(ctx, key, .46, { light, lean: light, raster: true, ticks: 1, angle: -.55 });
                sample.drawImage(ctx.canvas, 0, 0, 32, 32);
                yield;
            }
        });
    };
    const loaded = lib.shuoyeSkillArtReady || lib.shuoyeHeroModule?.then(() => lib.shuoyeSkillArtReady);
    Promise.resolve(loaded).then(ready).catch(err => console.warn("[朔夜] 技能画法预绘未就绪", id, err));
}
function primeScene(player, id) {
    if (typeof document === "undefined" || !game.players.includes(player) || !enabled(id)) return;
    if (lib.shuoyeArt) queueSeatFx(id);
    else lib.shuoyeArtReady?.then(() => { if (lib.shuoyeArt && game.players.includes(player)) queueSeatFx(id); });
}
function primeSeat(player) {
    if (typeof document === "undefined" || !game.players.includes(player)) return;
    for (const id of new Set([player.name, player.name1, player.name2])) {
        if (typeof id !== "string") continue;
        if (id.startsWith("syjs_") && Object.hasOwn(tracks, id.slice(5))) queueSeatFx(id);
        if (id.startsWith("shuoye_")) primeSkillArt(id);
        if (Object.hasOwn(special, id)) primeScene(player, id);
    }
}

export function installFxWarmup(pack) {
    for (const id of Object.keys(skillScenes)) {
        const info = pack.skill[id];
        if (info && !info.init && !info.limited) info.init = player => primeScene(player, id);
    }
    for (const id of [...Object.keys(tracks).map(key => "syjs_" + key), ...Object.keys(special)]) {
        const first = pack.character[id]?.skills?.[0];
        const info = pack.skill[first];
        if (info && !info.init && !info.limited) info.init = primeSeat;
    }
    if (!lib.onover.includes(reset)) lib.onover.push(reset);
    // 客机还原座位时可能只执行 Player.init，不执行技能的 init。两个入口共用去重队列。
    const proto = lib.element?.Player?.prototype;
    if (proto) {
        const inits = proto.inits ??= [];
        if (!inits.includes(primeSeat)) inits.push(primeSeat);
    }
    const hooks = lib.hooks?.addSkillCheck;
    if (hooks && !hooks.includes(primeVideoSeat)) hooks.push(primeVideoSeat);
}
