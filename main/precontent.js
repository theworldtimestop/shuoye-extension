import { lib, game, ui, get, ai, _status } from "noname";
import { registerShuoyeTaotaiMode } from "./taotai.js";

// ===== 【虎杖悠仁】附魔牌：卡面红色特效 =====
// 引擎只会把 gaintag 的文字写进 card.node.gaintag，没法直接给卡面上色。
// 这里补一条 addGaintag 钩子：带「附魔」标记的牌自动挂 CSS 类，样式做红光描边＋内发光，
// 标记变更时同步增删类名；类名跟着卡节点走，牌在牌堆/手牌/弃牌堆间移动都不丢。
// 钩子里只做 DOM 类名同步，不改变 addGaintag 原本的返回值与行为。
function shuoyeInstallFumoStyle() {
    try {
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-hzyr-fumo-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-hzyr-fumo-style";
            style.innerHTML = [
                ".card.shuoye-hzyr-fumo{box-shadow:0 0 0 2px rgba(255,58,58,.92),0 0 12px 3px rgba(255,40,40,.62);border-radius:6px;}",
                ".card.shuoye-hzyr-fumo .image{box-shadow:inset 0 0 22px 6px rgba(255,40,40,.45);}",
                ".card.shuoye-hzyr-fumo .gaintag{color:#ff3b30;font-weight:700;text-shadow:0 0 6px rgba(255,60,60,.95);}",
            ].join("");
            document.head.appendChild(style);
        }
    } catch (e) {}
    try {
        // lib.element.Card 是卡牌类；lib.element.card 是遗留 getter（直接返回 Card.prototype），这里两种都兼容
        const cardProto = (lib.element && lib.element.Card && lib.element.Card.prototype) || (lib.element && lib.element.card) || null;
        if (!cardProto || cardProto._shuoyeHzyrFumo) return;
        const rawAddGaintag = cardProto.addGaintag;
        if (typeof rawAddGaintag != "function") return;
        cardProto.addGaintag = function () {
            const result = rawAddGaintag.apply(this, arguments);
            try {
                if (this && this.classList) {
                    // 附魔标记是 eternal_ 前缀的常驻标记（见 character/skill.js 的 TAG），两种都认
                    const on = !!(this.hasGaintag && (this.hasGaintag("eternal_shuoye_hzyr_fumo") || this.hasGaintag("shuoye_hzyr_fumo")));
                    if (on) this.classList.add("shuoye-hzyr-fumo");
                    else this.classList.remove("shuoye-hzyr-fumo");
                }
            } catch (e) {}
            return result;
        };
        cardProto._shuoyeHzyrFumo = true;
    } catch (e) {}
}

// 【朔夜表情】引擎原生聊天表情面板（ui.click.chat）与联机发送都固定读取
// image/emotion/<包名>/ 下的图片，所以启动时把扩展内图片复制到该目录，
// 再补登记 _status.emotion_cache，让面板和联机发送立刻可用。
const SHUOYE_EMOTION_PACK = "shuoye_emotion";
const SHUOYE_EMOTION_SRC = "extension/朔夜/image/emotion/shuoye_emotion/";
const SHUOYE_EMOTION_DEST = "image/emotion/shuoye_emotion/";
const SHUOYE_EMOTION_NAMES = Array.from({ length: 19 }, (_, i) => `${i + 1}.gif`);

// ===== 【幻·天将士】时罪：应变效果兜底 =====
// 引擎在 useCard 里无条件触发 "yingbian" 事件，但真正结算应变效果的 _yingbian / yingbian_changeTarget
// 来自官方「应变」牌包。未启用该牌包时补一份等效技能，让【时罪】挂上的 yingbian_force + yingbian_<效果>
// 仍然生效；牌包已启用时直接跳过，不会重复结算。
function shuoyeHtInstallYingbianFallback() {
    try {
        if (!lib.yingbian || !lib.skill) return;
        const needGlobal = [];
        if (!lib.skill._yingbian) {
            lib.skill._yingbian = {
                trigger: { player: "yingbian" },
                forced: true,
                popup: false,
                ruleSkill: true,
                forceLoad: true,
                filter(event, player) {
                    const card = event.card;
                    if (!card || card.yingbian) return false;
                    return get.cardtag(card, "yingbian_force");
                },
                async content(event, trigger, player) {
                    const card = trigger.card;
                    if (!card || card.yingbian) return;
                    card.yingbian = true;
                    let done = false;
                    lib.yingbian.effect.forEach(function (fn, key) {
                        if (!get.cardtag(card, "yingbian_" + key)) return;
                        game.yingbianEffect(trigger, fn);
                        done = true;
                    });
                    if (done) {
                        game.log(player, "触发了", card, "的应变效果");
                        // yingbian_changeTarget 由下面全局注册，不再 addTempSkill，避免同一技能被重复触发
                    }
                },
            };
            needGlobal.push("_yingbian");
        }
        if (!lib.skill.yingbian_changeTarget) {
            // 与官方应变牌包同义：实现「目标+1 / 目标-1」两种应变效果
            lib.skill.yingbian_changeTarget = {
                trigger: { player: "useCard2" },
                forced: true,
                popup: false,
                charlotte: true,
                filter(event, player) {
                    if (event.yingbian_removeTarget && event.targets && event.targets.length > 1) return true;
                    if (!event.yingbian_addTarget) return false;
                    const info = get.info(event.card);
                    if (!info || info.allowMultiple === false) return false;
                    if (event.targets && !info.multitarget) {
                        return game.hasPlayer(function (current) {
                            return (
                                !event.targets.includes(current) &&
                                lib.filter.targetEnabled2(event.card, player, current) &&
                                lib.filter.targetInRange(event.card, player, current)
                            );
                        });
                    }
                    return false;
                },
                async content(event, trigger, player) {
                    if (trigger.yingbian_addTarget) {
                        const result2 = await player
                            .chooseTarget("应变：是否为" + get.translation(trigger.card) + "增加一个目标？", function (card, player2, target) {
                                const evt = _status.event.getTrigger();
                                return (
                                    !evt.targets.includes(target) &&
                                    lib.filter.targetEnabled2(evt.card, player2, target) &&
                                    lib.filter.targetInRange(evt.card, player2, target)
                                );
                            })
                            .forResult();
                        if (result2 && result2.bool && result2.targets && result2.targets.length) {
                            const target = result2.targets[0];
                            game.log(player, "发动应变效果，令", target, "也成为了", trigger.card, "的目标");
                            trigger.targets.add(target);
                        }
                    }
                    if (!trigger.yingbian_removeTarget || !trigger.targets || trigger.targets.length <= 1) return;
                    const result = await player
                        .chooseTarget("应变：是否为" + get.translation(trigger.card) + "减少一个目标？", function (card, player2, target) {
                            const evt = _status.event.getTrigger();
                            return evt.targets.includes(target);
                        })
                        .forResult();
                    if (result && result.bool && result.targets && result.targets.length) {
                        const target = result.targets[0];
                        game.log(player, "发动应变效果，将", target, "从", trigger.card, "的目标中移除了");
                        trigger.targets.remove(target);
                    }
                },
            };
            needGlobal.push("yingbian_changeTarget");
        }
        // 只把自己补的技能注册成全局（官方应变牌包已加载时不要干涉它的技能配置）
        for (const key of needGlobal) {
            if (lib.skill[key] && !lib.skill.global.includes(key)) game.addGlobalSkill(key);
        }
    } catch (e) {
        try {
            console.warn("[朔夜] 应变兜底技能注册失败", e);
        } catch (err) {}
    }
}
shuoyeHtInstallYingbianFallback();

// ===== 【幻·天将士】台词音量翻倍（×2） =====
// HTMLMediaElement.volume 上限是 1，而且引擎会再按「台词音量」/8 缩小，
// 所以照【李信】playBoosted / 【尼禄】voice 的做法：AudioContext + GainNode 放大 2 倍。
// 只接管本武将的技能台词与阵亡语音（按技能 id / 武将名匹配），其它技能仍走引擎原逻辑；
// 音频仍只播本机（与引擎一致），联机时由 broadcast 让各端各自播。
// ===== 【幻·天将士】武将名里的「幻」照原版幻系列（huan_*）的前缀写法 =====
// 原版写法：translate 里写 <武将ID>_prefix，引擎 get.slimName → get.prefixSpan 按 lib.namePrefix 的配置
// 把前缀渲染成带颜色的 span（「幻」= color #ffff99 + nature firemm，即金色字 + 红色激光）。
// 本武将名字是「幻·天将士」（带分隔点），所以注册一个「幻·」前缀：幻 用原版样式、点保持普通，
// 并且跟随设置里的「武将前缀」（默认/不显示颜色/不显示前缀）。
function shuoyeHtInstallNamePrefix() {
    try {
        if (!lib.namePrefix || typeof lib.namePrefix.set !== "function") return;
        if (lib.namePrefix.has("幻·")) return;
        lib.namePrefix.set("幻·", {
            getSpan: function () {
                return get.prefixSpan("幻") + "·";
            },
        });
    } catch (e) {
        try {
            console.warn("[朔夜] 幻·天将士 名字前缀注册失败", e);
        } catch (err) {}
    }
}
shuoyeHtInstallNamePrefix();

// ===== 【神柑柠】名字里的「神」蓝色流光 =====
// 官方 lib.namePrefix 里「神」是金色 #faecd1 + nature orangemm（神甘宁 / 神张辽 / 本包神郭嘉都用它），
// 而 get.prefixSpan(prefix, name) 的第二个参数是**武将ID**（见 get/index.js 的 slimNameHorizontal），
// 所以这里只给 shuoye_shenganning 返回蓝色流光的 span；其他神系武将手动复刻 prefixSpan 的默认分支，
// 观感与官方完全一致。颜色只用内联 color / 描边 / text-shadow，流光靠 @keyframes 脉冲 text-shadow，
// 不动文字透明度（避免某些渲染环境下文字透明、只剩个颜色空壳）。
// 同时跟随设置里的「武将前缀」：关闭 → 空串；简易 → 无色纯文字。
function shuoyeSgnInstallNamePrefix() {
    try {
        if (!lib.namePrefix || typeof lib.namePrefix.set !== "function") return;
        const old = typeof lib.namePrefix.get === "function" ? lib.namePrefix.get("神") : null;
        if (old && old._shuoyeSgnPrefix) return;
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-sgn-prefix-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-sgn-prefix-style";
            style.innerHTML =
                // 金边靠两层 1px 金影（画在字身后，不会盖住蓝色字面），动画只轻微脉动，幅度很小。
                // 动画会整条接管 text-shadow，所以金边四层也要在两个关键帧里都写上。
                // 性能：用 step-end 而不是 ease-in-out——平滑过渡会让浏览器每帧重绘这个字的阴影，
                // 而离散跳变只在两个关键帧边界重绘一次，视觉上仍是“呼吸的流光”，开销几乎为零。
                "@keyframes shuoyeSgnPrefixFlash{" +
                "0%,100%{text-shadow:0 0 1px #E8C25A,0 0 1px #E8C25A,0 0 2px rgba(232,194,90,.7),0 0 4px rgba(120,200,255,.3);}" +
                "50%{text-shadow:0 0 1px #E8C25A,0 0 1px #E8C25A,0 0 2px rgba(232,194,90,.8),0 0 7px rgba(120,200,255,.55);}" +
                "}";
            document.head.appendChild(style);
        }
        lib.namePrefix.set("神", {
            // 非本武将时走官方配色（与 lib.namePrefix 原生设置一致）
            color: "#faecd1",
            nature: "orangemm",
            _shuoyeSgnPrefix: true,
            getSpan: function (prefix, name) {
                const config = lib.config.buttoncharacter_prefix;
                if (config == "off") return "";
                const span = document.createElement("span");
                span.innerHTML = (old && old.showName) || prefix;
                if (config == "simple") return span.outerHTML;
                if (name === "shuoye_shenganning") {
                    span.setAttribute(
                        "style",
                        // 蓝底 + 金边：不再用 -webkit-text-stroke（它是居中描边，会把字面吃成金色），
                        // 改成两层 1px 金阴影画在字身后 —— 字面保持蓝色，外圈才是一道金边，光也收小了。
                        "color:#6FBBFF;" +
                            "text-shadow:0 0 1px #E8C25A,0 0 1px #E8C25A,0 0 2px rgba(232,194,90,.7)," +
                            "0 0 4px rgba(120,200,255,.3);" +
                            "font-weight:700;animation:shuoyeSgnPrefixFlash 3s step-end infinite;"
                    );
                } else if (old && typeof old.getSpan === "function") {
                    // 其他扩展已经自定义过「神」前缀：不改别人的观感
                    return old.getSpan(prefix, name);
                } else {
                    span.style.color = (old && old.color) || "#faecd1";
                    span.dataset.nature = (old && old.nature) || "orangemm";
                }
                return span.outerHTML;
            },
        });
    } catch (e) {
        try {
            console.warn("[朔夜] 神柑柠 名字前缀注册失败", e);
        } catch (err) {}
    }
}
shuoyeSgnInstallNamePrefix();

function shuoyeHtInstallVoiceBoost() {
    try {
        if (!game || typeof game.playAudio !== "function") return;
        // ！不要再替换 game.trySkillAudio / game.tryDieAudio：
        //   引擎里这两个函数的第一行就是 game.broadcast(game.trySkillAudio, …) /
        //   game.broadcast(game.tryDieAudio, player)，也就是说**替换后的函数本身**会被
        //   序列化下发客机、在客机重新编译执行：闭包变量一律取不到（曾直接抛
        //   “rawSkillAudio is not defined”），而且会绕过 get.Audio.skill / get.Audio.die 的
        //   多语音与皮肤语音解析（audio: "ext:…:2" 的 2 号台词永远播不到）。
        //   现在只在引擎建好 audio 元素之后给它挂一个增益节点：解析、重试、录像、去重全由引擎负责。
        // 热重载安全：始终包住「最早那个」playAudio，而不是套娃
        if (!game._shuoyeHtRawPlayAudio) game._shuoyeHtRawPlayAudio = game.playAudio;
        // 本角色语音的音量倍率（相对引擎默认台词音量 volumn_audio/8）：
        // ！为什么之前改成 1.4 听起来没变小：1.4 和 2 都超过 1.0，浏览器输出被削波到上限，
        //   两者都是“满音量＋失真”，所以听不出差别。要真的变小只能按比例压元素音量（≤1 不削波）。
        //   默认引擎音量已=最大时，0.7 就是“响度确实小 30%”；想要更大且有削波就填 >1（自动走 WebAudio 增益）。
        game._shuoyeHtVoiceGain = 0.7;
        // 只接管这两类文件：本角色的技能台词 + 本角色的阵亡台词；其它音频一律不动
        game._shuoyeHtVoiceDirs = ["朔夜/audio/skill/shuoye_ht_", "朔夜/audio/die/shuoye_huan_tianjiangshi"];
        // 【十六夜咲夜】的台词/一次性语音：单独按 2 倍音量播（技能台词走 trySkillAudio，
        // 一次性语音走 lib.shuoyeIzayoi.playVoice，两者最后都会落到 game.playAudio）
        game._shuoyeIzayoiVoiceDirs = [
            "朔夜/audio/skill/shuoye_shijiancaokong",
            "朔夜/audio/skill/shuoye_feidao",
            "朔夜/audio/skill/shuoye_izayoi_v_",
        ];
        game._shuoyeIzayoiVoiceGain = 2;
        // 给引擎建好的 audio 元素挂增益（函数体内只引用全局，任何情况下重新编译都安全）
        game._shuoyeHtVoiceBoost = function (audio, gain) {
            try {
                if (!audio || audio._shuoyeHtBoosted) return;
                audio._shuoyeHtBoosted = true;
                const multi = typeof gain === "number" && gain > 0 ? gain : 1;
                const base = lib.config && typeof lib.config.volumn_audio === "number" ? lib.config.volumn_audio / 8 : 1;
                // ≤1：直接按比例改元素音量——不会削波，调多少就小多少（真正能听出来的降低）
                if (multi <= 1) {
                    audio.volume = Math.max(0, Math.min(1, base * multi));
                    return;
                }
                const boost = multi;
                const Ctx = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
                if (Ctx) {
                    try {
                        // ！整个扩展共用一个 AudioContext：以前每句台词都 new 一个再 close()，
                        //   Chrome 里频繁创建/销毁会阻塞主线程几百毫秒，手机上就是「每次结算停顿一秒」，
                        //   联机里房主卡一下，客机那边也会跟着停。
                        if (!lib.shuoyeHtAudioCtx || lib.shuoyeHtAudioCtx.state === "closed") {
                            lib.shuoyeHtAudioCtx = new Ctx();
                        }
                        const ctx = lib.shuoyeHtAudioCtx;
                        if (ctx.state === "suspended") {
                            try {
                                ctx.resume();
                            } catch (e) {}
                        }
                        const src = ctx.createMediaElementSource(audio);
                        const gainNode = ctx.createGain();
                        gainNode.gain.value = boost;
                        src.connect(gainNode);
                        gainNode.connect(ctx.destination);
                        // 播完只断开这一路，不再关闭共享上下文（节点跟着元素回收）
                        const release = function () {
                            try {
                                src.disconnect();
                            } catch (e) {}
                            try {
                                gainNode.disconnect();
                            } catch (e) {}
                        };
                        audio.addEventListener("ended", release);
                        setTimeout(release, 30000);
                        return;
                    } catch (e) {}
                }
                // 没有 WebAudio 时只能靠 volume（上限 1）
                audio.volume = Math.min(1, Math.max(0, base) * boost);
            } catch (e) {}
        };
        // 离开对局时把共享 AudioContext 关掉（只在这里关）
        try {
            if (Array.isArray(lib.onfree) && !lib._shuoyeAudioCtxOnfree) {
                lib._shuoyeAudioCtxOnfree = true;
                lib.onfree.push(function () {
                    try {
                        if (lib.shuoyeHtAudioCtx && lib.shuoyeHtAudioCtx.state !== "closed") {
                            lib.shuoyeHtAudioCtx.close();
                        }
                    } catch (e) {}
                    delete lib.shuoyeHtAudioCtx;
                });
            }
        } catch (e) {}
        // 引擎的错误上报（util/error.js → error-stack-parser）碰到「stack 不是字符串」的错误会自己崩：
        // 弹窗里的 `e.stack.match is not a function` 其实是上报器崩了，真正的主错误被吃掉。
        // 联机开了隔离沙盒时，沙盒里抛的 Error 跨域传出来 stack 就不是普通字符串，正好踩这个坑。
        // 这里先把 err.stack 兜成字符串再交给引擎原本的 onerror，主错误才显示得出来。
        try {
            if (typeof window !== "undefined" && !window._shuoyeErrorGuard) {
                window._shuoyeErrorGuard = true;
                const rawOnError = window.onerror;
                window.onerror = function (msg, src, line, col, err) {
                    try {
                        const target = err || null;
                        if (target) {
                            let str = null;
                            try {
                                str = typeof target.stack === "string" ? target.stack : target.stack == null ? "" : String(target.stack);
                            } catch (e) {
                                str = "";
                            }
                            if (!str) {
                                try {
                                    str = String(target.message || msg || target);
                                } catch (e) {
                                    str = "unknown error";
                                }
                            }
                            try {
                                target.stack = str;
                            } catch (e) {}
                        }
                    } catch (e) {}
                    if (typeof rawOnError === "function") {
                        try {
                            return rawOnError.apply(window, arguments);
                        } catch (e) {}
                    }
                };
            }
        } catch (e) {}
        // 同一句台词的最短间隔（毫秒）：一句台词播了之后 5 秒内不再重复
        game._shuoyeHtVoiceGap = 5000;
        // playAudio 是本机播放函数（不会被广播），但函数体仍只引用全局，双重保险。
        game.playAudio = function (params) {
            const g = game;
            const raw = g._shuoyeHtRawPlayAudio;
            if (typeof raw !== "function") return;
            let path = "";
            let mine = false;
            // 【十六夜咲夜】语音的独立音量倍率（引擎默认 volumn_audio/8 → 这里放大到 2 倍）
            let myGain = 0;
            try {
                const arr = Array.prototype.slice.call(arguments);
                const opts = arr.length === 1 && arr[0] && typeof arr[0] === "object" ? arr[0] : null;
                path = opts && typeof opts.path === "string" ? opts.path : arr.filter((x) => typeof x === "string" || typeof x === "number").join("/");
                const dirs = g._shuoyeHtVoiceDirs;
                if (path && dirs) {
                    for (let i = 0; i < dirs.length; i++) {
                        if (path.indexOf(dirs[i]) >= 0) {
                            mine = true;
                            break;
                        }
                    }
                }
                // 【十六夜咲夜】的语音：单独倍率，不参与上面的 5 秒去重
                if (!mine && path) {
                    const myDirs = g._shuoyeIzayoiVoiceDirs;
                    const myMulti = g._shuoyeIzayoiVoiceGain;
                    if (myDirs && typeof myMulti === "number" && myMulti > 0) {
                        for (let i = 0; i < myDirs.length; i++) {
                            if (path.indexOf(myDirs[i]) >= 0) {
                                myGain = myMulti;
                                break;
                            }
                        }
                    }
                }
                // 同一句台词（同一个文件）5 秒内不重复播
                if (mine) {
                    if (!lib.shuoyeHtVoiceLast) lib.shuoyeHtVoiceLast = {};
                    const last = Number(lib.shuoyeHtVoiceLast[path]) || 0;
                    if (Date.now() - last < (g._shuoyeHtVoiceGap || 5000)) return null;
                }
            } catch (e) {}
            // 先让引擎按原逻辑建元素、定路径、处理 onError 重试与录像记录
            const audio = raw.apply(g, arguments);
            try {
                if (audio && mine) {
                    if (!lib.shuoyeHtVoiceLast) lib.shuoyeHtVoiceLast = {};
                    lib.shuoyeHtVoiceLast[path] = Date.now();
                    const boost = g._shuoyeHtVoiceBoost;
                    if (typeof boost === "function") boost(audio, g._shuoyeHtVoiceGain);
                }
                // 【十六夜咲夜】的语音：技能台词与一次性语音都走同一个增益节点
                if (audio && myGain) {
                    const boost2 = g._shuoyeHtVoiceBoost;
                    if (typeof boost2 === "function") boost2(audio, myGain);
                }
            } catch (e) {}
            return audio;
        };
    } catch (e) {
        try {
            console.warn("[朔夜] 幻·天将士台词音量接管失败", e);
        } catch (err) {}
    }
}
shuoyeHtInstallVoiceBoost();

function shuoyeEmotionCache() {
    if (!_status.emotion_cache) _status.emotion_cache = {};
    _status.emotion_cache[SHUOYE_EMOTION_PACK] = SHUOYE_EMOTION_NAMES;
}

// 串行写队列：game.writeFile 的 ensureDirectory 在并发创建同一新目录时，
// 只有第一个能建成功，其余会因 mkdir EEXIST 被吞掉且不再回调，
// 表现为只有一张图落盘。所以把写入排成串行队列。
let shuoyeWriteQueue = Promise.resolve();
function shuoyeWriteEmotion(data, name) {
    const task = shuoyeWriteQueue.then(
        () =>
            new Promise(done => {
                game.writeFile(data, SHUOYE_EMOTION_DEST, name, () => done());
            }),
    );
    shuoyeWriteQueue = task;
    return task;
}

function shuoyePatchEmotionServer() {
    const server = lib.message && lib.message.server;
    if (!server || typeof server.emotion !== "function" || server.emotion._shuoyeHooked) {
        return;
    }
    const originEmotion = server.emotion;
    const hooked = function (id, pack, emotion) {
        if (pack !== SHUOYE_EMOTION_PACK) {
            return originEmotion.apply(this, arguments);
        }
        const str = `<img src="##assetURL##image/emotion/${pack}/${emotion}" width="50" height="50">`;
        game.broadcastAll(function (playerid, str2) {
            var player = null;
            if (lib.playerOL && lib.playerOL[playerid]) {
                player = lib.playerOL[playerid];
            } else if (game.connectPlayers) {
                for (var i = 0; i < game.connectPlayers.length; i++) {
                    if (game.connectPlayers[i].playerid == playerid) {
                        player = game.connectPlayers[i];
                        break;
                    }
                }
            }
            if (player) {
                player.say(str2);
            }
        }, id, str);
    };
    hooked._shuoyeHooked = true;
    server.emotion = hooked;
}

function shuoyeInstallEmotion() {
    if (typeof game.readFile !== "function" || typeof game.writeFile !== "function") {
        return Promise.resolve(false);
    }
    const tasks = SHUOYE_EMOTION_NAMES.map(
        name =>
            new Promise(resolve => {
                game.readFile(
                    SHUOYE_EMOTION_SRC + name,
                    data => {
                        try {
                            shuoyeWriteEmotion(data, name).then(() => resolve(true));
                        } catch (e) {
                            resolve(false);
                        }
                    },
                    () => resolve(false),
                );
            }),
    );
    return Promise.all(tasks).then(results => !results.includes(false));
}

// 【李信】形态特效 / 瞬发技按钮 / 太极进度条（模块实现见 lixinfx.js）
import { installLixinFx } from "./lixinfx.js";
// 【十六夜咲夜】时停演出（屏幕放缩 / 色散 / 抖动，模块实现见 izayoi_fx.js）
import { installIzayoiFx, warmupIzayoiAssets, warmupIzayoiCardFace } from "./izayoi_fx.js";

// 【iF五条悟 / 领域展开】描述里的超链接。
// 与引擎原版、其它扩展一致：translate 里用 get.poptip(id) 生成原生 <noname-poptip>，
// 点击由引擎的 HTMLPoptipElement 处理，弹出引擎自己的 poptip 弹窗，不再自绘浮窗。
// 这里只补两条纯样式规则，不改原生行为：
// 1）本包技能名在 translate 里是 <span class="shs-gold"> 彩色全名，塞进 poptip 会带深色描边，
//    让 poptip 内的名字跟随描述文字颜色，和原版链接外观一致；
// 2）内层 span 设为 pointer-events:none，点击目标是 noname-poptip 本身，
//    角色详情（ui.click.intro 的 clickintro）才会识别成 poptip，不顺手把详情面板关掉。
function shuoyeInstallIfPoptipStyle() {
    try {
        if (typeof document === "undefined" || !document.head) return;
        if (document.getElementById("shuoye-if-link-style")) return;
        const style = document.createElement("style");
        style.id = "shuoye-if-link-style";
        style.innerHTML =
            'noname-poptip[poptip^="shuoye_"]{cursor:pointer;}' +
            'noname-poptip[poptip^="shuoye_"] span.shs-gold{color:inherit!important;-webkit-text-fill-color:currentColor!important;' +
            "-webkit-text-stroke:0!important;text-shadow:none!important;background:none!important;pointer-events:none!important;}" +
            // 原版界面里【查看资料】框和名词解释窗都写死 z-index:21（ui/click/index.js 与 get/index.js），
            // 同层时可能被资料框压住；这里把解释窗抬到最上层，不影响其它弹窗。
            "#poptip{z-index:2147483000!important;}";
        document.head.appendChild(style);
    } catch (e) {
        console.error("[朔夜] iF词条链接样式初始化失败", e);
    }
}

// 联机直启会跳过模式选择页。脚本加载和 game.import 注册都结束后才能让本体扫描武将包。
let characterLoad;
const moduleReadError = /failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|failed to load module script/i;
async function loadShuoyeCharacters() {
    if (_status.reloading) return;
    let failedScript = "";
    function noteFailure(entries) {
        for (const entry of entries) {
            if (!(entry.responseStatus >= 400)) continue;
            let path;
            try { path = decodeURI(entry.name).split("?")[0]; } catch { continue; }
            const file = path.split("/extension/朔夜/")[1];
            if (file?.endsWith(".js")) failedScript = "\n" + file + "（" + entry.responseStatus + "）";
        }
    }
    try {
        let pack;
        try {
            pack = await import("../character/index.js");
        } catch (error) {
            // WebView 可能记住本页失败的模块请求。只重试读取失败，注册失败不能再跑一次。
            if (_status.reloading) return;
            if (!moduleReadError.test(error?.message)) throw error;
            await new Promise(resolve => setTimeout(resolve, 160));
            if (_status.reloading) return;
            // 浏览器常只报入口 URL。仅在重试期间记录本扩展实际读取失败的脚本。
            let observer;
            try {
                observer = new PerformanceObserver(list => noteFailure(list.getEntries()));
                observer.observe({ entryTypes: ["resource"] });
            } catch {} // 旧 WebView 不支持时仍可重试
            try {
                pack = await import("../character/index.js?shuoye-retry");
            } finally {
                try { noteFailure(observer?.takeRecords?.() || []); } catch {}
                observer?.disconnect?.();
            }
        }
        await pack.characterReady;
        lib.translate.shuoye_character_config = "朔夜";
    } catch (error) {
        if (_status.reloading) return;
        console.error("[朔夜] 武将包导入失败", error);
        // 启动时弹系统对话框会阻塞其他扩展和本体的超时检查。等本体完成初始化再报告。
        const report = () => {
            if (_status.reloading) return;
            let detail = error?.message || String(error);
            if (moduleReadError.test(detail)) {
                detail = "武将脚本或依赖文件读取失败。请到「扩展 → 朔夜 → 检查更新」修复后重启。" + failedScript;
            }
            alert("『朔夜』武将包导入失败\n" + detail);
        };
        if (Array.isArray(lib.onfree)) lib.onfree.push(report);
        else report();
    }
}

function registerShuoyeCharacters() {
    const task = characterLoad ??= loadShuoyeCharacters();
    // 与本体 game.import("character", ...) 同一队列。提前加入，避免本体收集任务时
    // index.js 还没执行。其他扩展和本体包可并行加载，非标准启动流程则直接等待。
    if (Array.isArray(_status.extensionLoading) && Array.isArray(lib.onload)) {
        const importing = _status.importing ??= {};
        const pending = importing.character ??= [];
        if (Array.isArray(pending)) {
            if (!pending.includes(task)) pending.push(task);
            return;
        }
    }
    return task;
}

export async function precontent() {
    // 【兼容一中杀】一中杀重写的 loseHp 内容会 broadcast 一个调用 game.yzs_playAudio 的函数。
    // 若一中杀未加载/未定义该函数，客机执行 loseHp 广播时会报 game.yzs_playAudio is not a function。
    // 只在缺失时补一个转发 game.playAudio 的兜底；一中杀自己的实现稍后加载会正常覆盖。
    try {
        if (typeof game.yzs_playAudio !== "function") {
            game.yzs_playAudio = function (...args) {
                return game.playAudio(...args);
            };
        }
    } catch (e) {}
    // 【李信】光明神/弑杀神前缀：金色/暗红流光（对局内武将牌上显示名字时的前缀样式，
    // 参考 REACGN「绝境」的 namePrefix 做法；CSS 动画做流光和呼吸光晕）
    try {
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-lixin-prefix-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-lixin-prefix-style";
            // 参考错乱时空「七宗罪鸽子精」的 blood_pulse_flow：流动渐变 + 阴影脉冲 + 星光 drop-shadow
            style.innerHTML =
                "@keyframes shuoye-prefix-gold-flow{0%{background-position:0% 50%}100%{background-position:500% 50%}}" +
                "@keyframes shuoye-prefix-gold-flicker{0%,100%{text-shadow:0 0 1px rgba(255,215,0,.4),0 0 3px rgba(255,200,0,.18)}50%{text-shadow:0 0 4px rgba(255,230,120,.6),0 0 8px rgba(255,215,0,.32)}}" +
                "@keyframes shuoye-prefix-gold-sparkle{0%{filter:drop-shadow(0 0 1px #fffbe0) drop-shadow(0 0 1px #ffd700)}50%{filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 3px #ffe680)}100%{filter:drop-shadow(0 0 1px #fff7cc) drop-shadow(0 0 2px #ffd700)}}" +
                "@keyframes shuoye-prefix-red-flow{0%{background-position:0% 50%}100%{background-position:500% 50%}}" +
                "@keyframes shuoye-prefix-red-flicker{0%,100%{text-shadow:0 0 1px rgba(183,28,28,.4),0 0 3px rgba(120,0,0,.2)}50%{text-shadow:0 0 4px rgba(229,57,53,.55),0 0 8px rgba(183,28,28,.3)}}" +
                "@keyframes shuoye-prefix-red-sparkle{0%{filter:drop-shadow(0 0 1px #ffd76a) drop-shadow(0 0 1px #b71c1c)}50%{filter:drop-shadow(0 0 1.5px #ffffff) drop-shadow(0 0 3px #e53935)}100%{filter:drop-shadow(0 0 1px #ffd76a) drop-shadow(0 0 2px #c62828)}}" +
                ".shuoye-prefix-gold{background:linear-gradient(90deg,#b8860b,#ffd700,#fff7cc,#ffd700,#b8860b,#ffd700);background-size:500% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke:.8px #c9971c;animation:shuoye-prefix-gold-flow 10s linear infinite,shuoye-prefix-gold-flicker 9s ease-in-out infinite,shuoye-prefix-gold-sparkle 4.5s infinite alternate}" +
                ".shuoye-prefix-darkred{background:linear-gradient(90deg,#4a0000,#8b0000,#d32f2f,#ff8a80,#d32f2f,#8b0000,#4a0000);background-size:500% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important;-webkit-text-stroke:.8px #d4912a;animation:shuoye-prefix-red-flow 10s linear infinite,shuoye-prefix-red-flicker 9s ease-in-out infinite,shuoye-prefix-red-sparkle 4.5s infinite alternate}";
            document.head.appendChild(style);
        }
        if (lib.namePrefix) {
            // 内联样式：防止十周年UI 等皮肤对 .name span 的 color/text-shadow 规则覆盖
            lib.namePrefix.set("光明神·", {
                getSpan: () => '<span class="shuoye-prefix-gold">光明神·</span>',
            });
            lib.namePrefix.set("弑杀神·", {
                getSpan: () => '<span class="shuoye-prefix-darkred">弑杀神·</span>',
            });
        }
    } catch (e) {
        console.error("[朔夜] 李信名字前缀样式加载失败", e);
    }
    // 【势怒涛沧岚】名字前缀「势」：蓝色流光（沿用本体「势」前缀的拆字规则，
    // 只有势怒涛沧岚换色；本体/其它扩展里用「势」前缀的武将保持引擎原样式）
    try {
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-shi-prefix-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-shi-prefix-style";
            style.innerHTML =
                "@keyframes shuoye-shi-prefix-flow{0%{background-position:0% 50%}100%{background-position:500% 50%}}" +
                "@keyframes shuoye-shi-prefix-glow{0%,100%{text-shadow:0 0 2px rgba(120,200,255,.55),0 0 6px rgba(60,150,255,.35)}50%{text-shadow:0 0 5px rgba(186,232,255,.85),0 0 12px rgba(80,170,255,.55)}}" +
                "@keyframes shuoye-shi-prefix-sparkle{0%{filter:drop-shadow(0 0 1px #eaf7ff) drop-shadow(0 0 2px #3f8fff)}50%{filter:drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 5px #6fc4ff)}100%{filter:drop-shadow(0 0 1px #d8efff) drop-shadow(0 0 3px #2e7bff)}}" +
                ".shuoye-prefix-blue{background:linear-gradient(90deg,#1e6dff,#6fc4ff,#eaf7ff,#8fd6ff,#1e6dff,#63b4ff);background-size:500% 100%;" +
                "-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent!important;" +
                "-webkit-text-stroke:.6px rgba(120,190,255,.85);" +
                "animation:shuoye-shi-prefix-flow 9s linear infinite,shuoye-shi-prefix-glow 6s ease-in-out infinite,shuoye-shi-prefix-sparkle 4.5s infinite alternate}";
            document.head.appendChild(style);
        }
        if (lib.namePrefix && typeof lib.namePrefix.set === "function" && typeof lib.namePrefix.get === "function") {
            // 「势」是本体兵势包已经在用的前缀（紫色），原样式要留给其它武将，只给势怒涛沧岚换成蓝色流光
            const shuoyeShiOldPrefix = lib.namePrefix.get("势");
            if (!(shuoyeShiOldPrefix && shuoyeShiOldPrefix._shuoyeShiPrefix)) {
                lib.namePrefix.set("势", {
                    _shuoyeShiPrefix: true,
                    getSpan(text, name) {
                        if (name === "shuoye_shi_nutaocanglan" && lib.config.buttoncharacter_prefix != "simple") {
                            try {
                                const span = document.createElement("span");
                                span.className = "shuoye-prefix-blue";
                                span.innerHTML = text;
                                return span.outerHTML;
                            } catch (e) {}
                        }
                        if (shuoyeShiOldPrefix && typeof shuoyeShiOldPrefix.getSpan === "function") {
                            return shuoyeShiOldPrefix.getSpan(text, name);
                        }
                        const span = document.createElement("span");
                        span.style.color = (shuoyeShiOldPrefix && shuoyeShiOldPrefix.color) || "#7d26cd";
                        span.dataset.nature = (shuoyeShiOldPrefix && shuoyeShiOldPrefix.nature) || "purplemm";
                        span.innerHTML = text;
                        return span.outerHTML;
                    },
                });
            }
        }
    } catch (e) {
        console.error("[朔夜] 势怒涛沧岚名字前缀样式加载失败", e);
    }
    try {
        installLixinFx();
    } catch (e) {
        console.error("[朔夜] 李信特效模块加载失败", e);
    }
    try {
        installIzayoiFx();
    } catch (e) {
        console.error("[朔夜] 咲夜时停特效模块加载失败", e);
    }
    // 飞刀卡面单独提前热：它是手牌里出现最频繁的一张图，先 decode 掉。
    try {
        setTimeout(warmupIzayoiCardFace, 300);
    } catch (e) {}
    // 资源预热：飞刀卡面 / 时停 GIF / 主要台词先解码一遍。
    // 「刚进对局那几下卡、后面就顺」就是首次取用的下载+解码全压在主线程上；
    // 放到 arenaReady 后的空闲时间（单机、房主、客机各端各跑一次）。
    try {
        if (Array.isArray(lib.arenaReady) && !lib._shjIzayoiWarmQueued) {
            lib._shjIzayoiWarmQueued = true;
            lib.arenaReady.push(function () {
                setTimeout(warmupIzayoiAssets, 600);
            });
        }
        setTimeout(warmupIzayoiAssets, 5000);
    } catch (e) {
        console.error("[朔夜] 咲夜资源预热失败", e);
    }
    // 原生 <noname-poptip> 默认在 arenaReady 才注册；菜单里的武将详情可能早于第一局，
    // 提前注册一次，避免其它武将的原生词条在菜单里显示为空。
    try {
        if (lib.poptip && typeof lib.poptip.init === "function") lib.poptip.init();
    } catch (e) {
        console.error("[朔夜] poptip 提前注册失败", e);
    }
    // 【iF五条悟 / 领域展开】描述词条链接（引擎原生 poptip，只影响本扩展的这几个词条）
    try {
        shuoyeInstallIfPoptipStyle();
    } catch (e) {
        console.error("[朔夜] iF词条链接初始化失败", e);
    }
    // 【朔夜表情】包名、安装与缓存登记（面板按 get.translation(包名) 显示）
    lib.translate.shuoye_emotion = "朔夜表情";
    const shuoyeEmotionReady = shuoyeInstallEmotion();
    shuoyePatchEmotionServer();
    shuoyeEmotionReady.then(ok => ok && shuoyeEmotionCache());
    if (lib.arenaReady) {
        lib.arenaReady.push(() => {
            // 引擎在 arenaReady 里会先重置 _status.emotion_cache 并扫描 image/emotion，
            // 这里等复制完成后再补登记一次，保证首次启动面板就能看到「朔夜表情」
            shuoyeEmotionReady.then(ok => ok && shuoyeEmotionCache());
        });
    }
    // 阵营判定（各模式通用）：有 side 的模式优先按边分营，否则按身份；
    // 其他身份（国战势力等）按身份字符串归栏，同势力即同阵营
    if (typeof lib.shuoyeCampOf !== "function") {
        lib.shuoyeCampOf = function (p) {
            if (!p) return "other";
            if (p.side !== undefined && p.side !== null) return "side_" + p.side;
            if (!p.identity) return "other";
            const id = p.identity;
            if (id === "zhu" || id === "zhong" || id === "mingzhong" || id === "commoner") return "lord";
            if (id === "fan") return "fan";
            if (id === "nei") return "nei";
            return "camp_" + id;
        };
    }
    // 【黄天】同阵营判定：有边的模式按边分营，身份局按身份分营，都没有时退回同势力
    if (typeof lib.shuoyeSameCamp !== "function") {
        lib.shuoyeSameCamp = function (a, b) {
            if (!a || !b) return false;
            if (a === b) return true;
            const campOf = typeof lib.shuoyeCampOf === "function" ? lib.shuoyeCampOf : null;
            const ca = campOf ? campOf(a) : "other";
            const cb = campOf ? campOf(b) : "other";
            if (ca !== "other" && cb !== "other") return ca === cb;
            return !!a.group && a.group === b.group;
        };
    }
    // 【祈本里香】隐藏武将：在 precontent 也注册一份，保证联机客机在创建玩家时就有完整角色数据（血量/技能/立绘）
    try {
        if (lib.character && !lib.character["shuoye_liixiang"]) {
            lib.character["shuoye_liixiang"] = [
                "female",
                "qun",
                3,
                ["shuoye_liixiang_chunai", "shuoye_lingzhou", "shuoye_chengfo", "shuoye_liixiang_ai"],
                ["img:extension/朔夜/image/shuoye_liixiang.png", "unseen"],
            ];
            lib.character["shuoye_liixiang"].img = "extension/朔夜/image/shuoye_liixiang.png";
            lib.character["shuoye_liixiang"].isUnseen = true;
        }
    } catch (e) {}

    // 里香立绘预加载：扩展加载时就拉进缓存，召唤时直接出图而不是先显剪影
    try {
        const shuoyePreloadImages = [
            "image/character/shuoye_liixiang.jpg",
            "extension/朔夜/image/shuoye_liixiang.png",
            "extension/朔夜/image/shuoye_liixiang_fo.jpg",
        ];
        for (const path of shuoyePreloadImages) {
            const img = new Image();
            img.src = lib.assetURL + path;
        }
    } catch (e) {}
    const characters = registerShuoyeCharacters();

    game.playshuoyeMP4 = function (name, time, book, player, mute) {
        if (!game.getFileList || !player || !player.node || !player.node.avatar) return;
        let gameOn = false;
        if (!game.online && game.me && game.me.name) gameOn = true;

        //ui.arena.hide();
        const bgm = ui.backgroundMusic;
        const bgmPlaying = !!(bgm && !bgm.paused);
        if (!book && bgm) {
            try {
                bgm.pause();
            } catch (e) {}
        }
        let video = document.createElement("video");
        video.setAttribute("autoplay", "autoplay");
        // 内联播放 + 透明 poster：Safari / 微信 X5 在视频还没解出第一帧时会把 <video>
        // 画成「播放键」占位图标，给了 poster 才不画（同【乙骨忧太】的 primeVideo）。
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.setAttribute("x5-playsinline", "");
        video.setAttribute("x5-video-player-type", "h5-page");
        video.setAttribute("disablepictureinpicture", "");
        video.setAttribute("poster", "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7");
        video.controls = false;
        if (mute) {
            video.muted = true;
            video.volume = 0;
        }
        video.src = lib.assetURL + "extension/朔夜/" + name + ".mp4?t=" + Date.now();
        player.node.avatar.appendChild(video);
        video.style.margin = "0";
        video.style.width = "100%";
        video.style.height = "100%";
        video.style.left = '0px';
        video.style.top = '0px';
        video.style.position = "absolute";
        video.style.zIndex = 6;
        video.style.backgroundSize = "cover";
        video.style.objectFit = 'fill';
        // 先透明，真的出画面（readyState>=3 / canplay / playing）之后再显示，避免闪一帧占位图标
        video.style.opacity = "0";
        video.style.transition = "opacity .16s linear";
        let closed = false;
        let revealed = false;
        let revealTimer = null;
        const closeVideo = () => {
            if (closed) return;
            closed = true;
            if (revealTimer) {
                clearTimeout(revealTimer);
                revealTimer = null;
            }
            clearTimeout(time1);
            try { video.remove(); } catch (e) {}
            if (gameOn) game.resume();
            // 动画结束后恢复原本的背景音乐
            if (!book && bgmPlaying && bgm) {
                try {
                    Promise.resolve(bgm.play()).catch(() => {});
                } catch (e) {}
            }
        };
        const revealVideo = () => {
            if (revealed || closed) return;
            revealed = true;
            if (revealTimer) {
                clearTimeout(revealTimer);
                revealTimer = null;
            }
            try {
                video.style.opacity = "1";
            } catch (e) {}
        };
        try {
            if (video.readyState >= 3) {
                revealVideo();
            } else {
                video.addEventListener("canplay", revealVideo, { once: true });
                video.addEventListener("loadeddata", revealVideo, { once: true });
                video.addEventListener("playing", revealVideo, { once: true });
            }
        } catch (e) {}
        // 兜底：2.5 秒还没出首帧就撤掉，不留一个看不见却挡着的 <video>
        revealTimer = setTimeout(() => {
            if (!revealed) closeVideo();
        }, 2500);
        // 首帧之后仍可能卡在缓冲中。客机只播放，不能解除正在等待操作的暂停。
        const time1 = setTimeout(closeVideo, time ? time + 300 : 20000);
        video.onended = () => {
            if (time1) clearTimeout(time1);
            closeVideo();
        };
        video.onerror = () => {
            if (time1) clearTimeout(time1);
            closeVideo();
        };
        video.addEventListener("loadedmetadata", function () {
            this.onclick = function () {
                this.currentTime = this.duration;
            }
        });
        if (gameOn) game.pause();
        return video
    };

    // ===== 日车宽见：首轮演出 / 限定技视频 =====
    lib.shuoyeRichePlayVideo = function (path, options) {
        if (game.online) return Promise.resolve();
        options = options || {};
        const pauseBgm = !!options.pauseBgm;
        if (pauseBgm) {
            try {
                game.broadcastAll(function () {
                    // 视频期间暂停当前 BGM（演出 BGM 或原版），播完再接着放
                    const bgm = ui.backgroundMusic;
                    window._shuoyeVideoBgmPaused = !!(bgm && !bgm.paused);
                    if (bgm && !bgm.paused) bgm.pause();
                });
            } catch (e) {}
        }
        return new Promise(function (resolve) {
            let resolved = false;
            const done = function () {
                if (resolved) return;
                resolved = true;
                if (pauseBgm) {
                    try {
                        game.broadcastAll(function () {
                            const bgm = ui.backgroundMusic;
                            if (bgm && window._shuoyeVideoBgmPaused) {
                                window._shuoyeVideoBgmPaused = false;
                                const p = bgm.play();
                                if (p && p.catch) p.catch(function () {});
                            }
                        });
                    } catch (e) {}
                }
                resolve();
            };
            const run = function (onDone, path2) {
                try {
                    const isHost = !game.online;
                    if (isHost) {
                        try { game.pause(); } catch (e) {}
                    }
                    const video = document.createElement("video");
                    video.autoplay = true;
                    video.playsInline = true;
                    video.preload = "auto";
                    video.muted = false;
                    video.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;object-fit:cover;background:#000;z-index:-1;pointer-events:none;opacity:0;transition:opacity .2s linear;";
                    video.oncanplay = function () { video.style.opacity = "1"; };
                    video.onplaying = function () { video.style.opacity = "1"; };
                    video.src = lib.assetURL + path2 + "?t=" + Date.now();
                    document.body.appendChild(video);
                    let closed = false;
                    const close = function () {
                        if (closed) return;
                        closed = true;
                        try { if (video.parentNode) video.parentNode.removeChild(video); } catch (e) {}
                        if (isHost) {
                            try { game.resume(); } catch (e) {}
                        }
                        if (typeof onDone === "function") {
                            try { onDone(); } catch (e) {}
                        }
                    };
                    const timer = setTimeout(close, 14000);
                    video.onended = function () { clearTimeout(timer); close(); };
                    video.onerror = function () { clearTimeout(timer); close(); };
                    const p = video.play();
                    if (p && p.catch) p.catch(function () {
                        try {
                            video.muted = true;
                            const p2 = video.play();
                            if (p2 && p2.catch) p2.catch(close);
                        } catch (e) { close(); }
                    });
                } catch (e) {
                    if (!game.online) {
                        try { game.resume(); } catch (e2) {}
                    }
                    if (typeof onDone === "function") {
                        try { onDone(); } catch (e2) {}
                    }
                }
            };
            try { game.broadcast(run, null, path); } catch (e) {}
            run(done, path);
        });
    };

    lib.shuoyeRicheRound1 = async function (player) {
        if (game.online) return;
        try {
            game.broadcastAll(function () {
                try {
                    const bg = ui.background;
                    if (bg) {
                        if (!window._shuoyeRicheBg) {
                            window._shuoyeRicheBg = {
                                image: bg.style.backgroundImage,
                                size: bg.style.backgroundSize,
                                position: bg.style.backgroundPosition,
                            };
                        }
                        if (bg.setBackgroundImage) bg.setBackgroundImage("extension/朔夜/image/shuoye_richekuanjian_bg.jpg");
                        bg.style.backgroundSize = "cover";
                        bg.style.backgroundPosition = "50% 50%";
                    }
                    const old = ui.backgroundMusic;
                    if (old) {
                        // 视频期间先停原版 BGM；之后由 playBgmOnce 直接替换 ui.backgroundMusic，播完由引擎还原
                        old.pause();
                    }
                } catch (e) {}
            });
            await lib.shuoyeRichePlayVideo("extension/朔夜/video/shuoye_richekuanjian_round1.mp4", { pauseBgm: false });
            // 直接替换 ui.backgroundMusic（和乙骨「纯爱」的 playBgmOnce 同一套）：只播一遍，播完由引擎自动还原原版 BGM；音量跟着引擎的音乐音量走
            lib.skill.shuoye_chunai.playBgmOnce(player, "skill/shuoye_richekuanjian_bgm1.mp3", 1, 2, false);
        } catch (e) {}
    };

    lib.shuoyeRicheStopShow = function () {
        try {
            game.broadcastAll(function () {
                try {
                    const bgm = ui.backgroundMusic;
                    const playingRiche = !!(bgm && bgm.src && bgm.src.indexOf("shuoye_richekuanjian_bgm1") >= 0);
                    // 演出 BGM 还没放完（或视频期间被停在半路）：撤掉回调与增益，恢复原版 BGM
                    if (bgm && (playingRiche || bgm.paused)) {
                        bgm.onended = null;
                        bgm.onerror = null;
                        bgm.onloadedmetadata = null;
                        bgm.defaultPlaybackRate = 1;
                        bgm.playbackRate = 1;
                        if (bgm._shuoyeGain) {
                            try { bgm._shuoyeGain.gain.value = 1; } catch (e) {}
                        }
                        game.playBackgroundMusic();
                    }
                    const bg = ui.background;
                    const bgs = window._shuoyeRicheBg;
                    if (bg && bgs) {
                        bg.style.backgroundImage = bgs.image;
                        bg.style.backgroundSize = bgs.size;
                        bg.style.backgroundPosition = bgs.position;
                    }
                    window._shuoyeRicheBg = null;
                } catch (e) {}
            });
        } catch (e) {}
    };

    // 仅供【伏诛】【赐死】创建的强制濒死事件使用。普通濒死保留引擎及其他模式的实现。
    const shuoyeForcedDyingContent = [
        async (event, trigger, player) => {
            event.forceDie = true;
            const minHp = typeof event.minHp == "number" ? event.minHp : 0;
            if (player.isDying() || (player.hp > minHp && !event.forceDying)) {
                event.finish();
                return;
            }
            _status.dying.unshift(player);
            game.broadcast(list => {
                _status.dying = list;
            }, _status.dying);
            await event.trigger("dying");
            game.log(player, "濒死");
        },
        async (event, trigger, player) => {
            delete event.filterStop;
            const minHp = typeof event.minHp == "number" ? event.minHp : 0;
            if ((player.hp > minHp && !event.forceDying) || event.nodying) {
                _status.dying.remove(player);
                game.broadcast(list => {
                    _status.dying = list;
                }, _status.dying);
                event.finish();
                return;
            }
            if (event.skipTao) return;
            let start = null;
            for (const current of [_status.currentPhase, event.source, event.player, game.me, game.players[0]]) {
                if (get.itemtype(current) == "player" && game.players.concat(game.dead).includes(current)) {
                    start = game.players.slice().sortBySeat(current).find(i => !i.isOut());
                    if (start) break;
                }
            }
            event._shuoyeBeforeHp = player.hp;
            if (start) {
                const next = game.createEvent("_save");
                next.player = start;
                next._trigger = event;
                next.triggername = "_save";
                next.forceDie = true;
                next.setContent("_save");
                event._shuoyeSave = next;
                await next;
            }
        },
        async (event, trigger, player) => {
            _status.dying.remove(player);
            game.broadcast(list => {
                _status.dying = list;
            }, _status.dying);
            if (player.isDead() || player.nodying || event.nodying) return;
            const minHp = typeof event.minHp == "number" ? event.minHp : 0;
            if (event.forceDying) {
                const beforeHp = typeof event._shuoyeBeforeHp == "number" ? event._shuoyeBeforeHp : player.hp;
                const save = event._shuoyeSave;
                const saved =
                    player.hp > beforeHp ||
                    (save &&
                        game.getGlobalHistory("useCard", evt2 => {
                            const parent = evt2.getParent && evt2.getParent("_save");
                            return parent === save && !!evt2.targets && evt2.targets.includes(player);
                        }).length > 0);
                if (!saved) await player.die(event.reason);
                return;
            }
            if (player.hp <= minHp) await player.die(event.reason);
        },
    ];
    lib.shuoyeForcedDying = async function (target, reason) {
        if (!target || !target.isIn() || target.isDead() || target.nodying || target.isDying()) return;
        if (_status.dying.includes(target)) return;
        const next = game.createEvent("dying");
        next.player = target;
        next.reason = reason;
        next.forceDying = true;
        next.minHp = target.storage?.minHp_yzs || 0;
        if (reason?.source) next.source = reason.source;
        next.filterStop = function () {
            if (this.player.nodying) {
                delete this.filterStop;
                return true;
            }
        };
        next.setContent(shuoyeForcedDyingContent);
        await next;
    };

    // 联机选将：候选里出现《朔夜》武将时，1/4 概率把其中一个朔夜武将位换成【乙骨忧太】
    // （只影响 chooseCharacter 事件里的候选抽取，不影响牌堆/判定等其它 randomGets）
    if (Array.prototype.randomGets && !Array.prototype.randomGets._shuoyeBoosted) {
        const shuoyeRandomGets = Array.prototype.randomGets;
        const shuoyeBoostedRandomGets = function (num) {
            const result = shuoyeRandomGets.call(this, num);
            try {
                if (!_status.connectMode) return result;
                const evt = _status.event;
                const inChoose = !!evt && (evt.name === "chooseCharacter" || (typeof evt.getParent === "function" && !!evt.getParent("chooseCharacter", true)));
                if (!inChoose) return result;
                if (!Array.isArray(result) || !result.length) return result;
                if (result.includes("shuoye_yiguyoutai")) return result;
                const pack = lib.characterPack && lib.characterPack["朔夜"];
                if (!pack) return result;
                // 候选里已经出现朔夜武将，且乙骨也在可抽池里
                const index = result.findIndex((c) => typeof c === "string" && pack[c]);
                if (index < 0) return result;
                if (!this.includes("shuoye_yiguyoutai")) return result;
                if (Math.random() < 0.5) {
                    result[index] = "shuoye_yiguyoutai";
                }
            } catch (e) {}
            return result;
        };
        shuoyeBoostedRandomGets._shuoyeBoosted = true;
        Array.prototype.randomGets = shuoyeBoostedRandomGets;
    }

    // 恢复原版 BGM 时把倍速归 1：祖国人的 1.1 倍速配音不能影响之后的 BGM
    if (typeof game.playBackgroundMusic === "function" && !game.playBackgroundMusic._shuoyeRatePatched) {
        const shuoyePlayBgm = game.playBackgroundMusic;
        const shuoyePlayBgmPatched = function () {
            if (ui.backgroundMusic) {
                try {
                    ui.backgroundMusic.playbackRate = 1;
                    ui.backgroundMusic.loop = false;
                } catch (e) {}
            }
            return shuoyePlayBgm.apply(this, arguments);
        };
        shuoyePlayBgmPatched._shuoyeRatePatched = true;
        game.playBackgroundMusic = shuoyePlayBgmPatched;
    }

    // 【模仿】精确失去：
    // 引擎在 content.createTrigger 里用 game.createEvent(event.skill) 创建“技能内容事件”，
    // 所以这里监视 createEvent：只要监视中的技能（或其子技能/backup）内容事件被创建，
    // 就说明技能确实发动了（不会把“点取消”算进去）。
    if (typeof game.createEvent === "function" && !game.createEvent._shuoyeWatchPatched) {
        const shuoyeCreateEvent = game.createEvent;
        const shuoyeCreateEventPatched = function (name2) {
            const evt = shuoyeCreateEvent.apply(this, arguments);
            try {
                const watch = _status && _status.shuoyeMofangWatch;
                if (watch && typeof name2 === "string") {
                    for (const s of watch) {
                        if (name2 === s || name2.startsWith(s + "_")) {
                            if (!_status.shuoyeMofangRan) _status.shuoyeMofangRan = {};
                            _status.shuoyeMofangRan[s] = true;
                            break;
                        }
                    }
                }
            } catch (e) {}
            return evt;
        };
        shuoyeCreateEventPatched._shuoyeWatchPatched = true;
        game.createEvent = shuoyeCreateEventPatched;
    }

    if (typeof game.createTrigger === "function" && !game.createTrigger._shuoyeMofangPatched) {
        const shuoyeCreateTrigger = game.createTrigger;
        const shuoyeCreateTriggerPatched = function (name2, skill, player, trigger, indexedData) {
            let owner = null;
            let caiyanHit = null;
            try {
                if (!game.online && lib.shuoyeCaiyanActive && typeof skill === "string" && player && player.getCards) {
                    if (player.getCards("e").some(card => {
                        const info = lib.card[card.name];
                        return info && Array.isArray(info.skills) && info.skills.includes(skill);
                    })) {
                        const owners = game.filterPlayer(p => p.hasSkill("shuoye_caiyan"));
                        if (owners.length) caiyanHit = { owners, skill };
                    }
                }
            } catch (e) {}
            try {
                const mofangList = player && player.storage && player.storage.shuoye_mofang_skills;
                if (Array.isArray(mofangList) && mofangList.length && typeof skill === "string") {
                    // 子技能、backup 技能都算到它的所有者
                    owner = mofangList.find((s) => skill === s || skill.startsWith(s + "_")) || null;
                }
                // 内部的 silent 子技能（如【超能】的 gain/damage）只是记账，不算“发动”,
                // 否则获得技能的同时子技能一触发就会被误判为已发动而被移除
                if (owner && skill !== owner) {
                    const info = get.info(skill);
                    if (info && info.silent) owner = null;
                }
                if (owner) {
                    _status.shuoyeMofangWatch = _status.shuoyeMofangWatch || [];
                    if (!_status.shuoyeMofangWatch.includes(owner)) _status.shuoyeMofangWatch.push(owner);
                    if (_status.shuoyeMofangRan) delete _status.shuoyeMofangRan[owner];
                }
            } catch (e) {}
            const result = shuoyeCreateTrigger.apply(this, arguments);
            try {
                if (caiyanHit) {
                    const fire = async () => {
                        try {
                            if (result && Array.isArray(result.childEvents) && !result.childEvents.some(evt => evt && typeof evt.name === "string" && evt.name === caiyanHit.skill)) {
                                return;
                            }
                            for (const p of caiyanHit.owners) {
                                const info = lib.skill.shuoye_caiyan;
                                if (info && typeof info.record === "function") await info.record(p, caiyanHit.skill);
                            }
                        } catch (e) {}
                    };
                    if (result && typeof result.then === "function") result.then(fire);
                    else fire();
                }
            } catch (e) {}
            try {
                if (!result || !owner) {
                    return result;
                }
                const cleanupWatch = () => {
                    try {
                        const watch = _status.shuoyeMofangWatch;
                        if (Array.isArray(watch)) {
                            const idx = watch.indexOf(owner);
                            if (idx >= 0) watch.splice(idx, 1);
                        }
                    } catch (e) {}
                };
                const forget = () => {
                    try {
                        const info = lib.skill.shuoye_mofang;
                        if (info && typeof info.forget === "function") {
                            info.forget(player, owner);
                        }
                    } catch (e) {
                        console.error("shuoye_mofang forget error", e);
                    }
                };
                const didRun = () => {
                    try {
                        if (_status.shuoyeMofangRan && _status.shuoyeMofangRan[owner]) return true;
                    } catch (e) {}
                    return (
                        Array.isArray(result.childEvents) &&
                        result.childEvents.some(
                            (evt) => evt && typeof evt.name === "string" && (evt.name === skill || evt.name === owner || evt.name.startsWith(owner + "_"))
                        )
                    );
                };
                // 【破军】这种“使用【杀】造成伤害时”的触发技，要在整张【杀】结算完之后再失去，
                // 否则一杀多目标时后续目标就吃不到这个技能。
                let ownCard = null;
                try {
                    const evt = trigger && typeof trigger.getParent === "function" ? trigger.getParent("useCard") : null;
                    if (evt && evt.name === "useCard" && evt.player === player) {
                        ownCard = evt;
                    }
                } catch (e) {}
                if (typeof result.then !== "function") {
                    if (didRun()) forget();
                    cleanupWatch();
                    return result;
                }
                result.then(() => {
                    try {
                        if (didRun()) {
                            if (ownCard) {
                                player.storage.shuoye_mofang_pending = player.storage.shuoye_mofang_pending || [];
                                if (!player.storage.shuoye_mofang_pending.includes(owner)) {
                                    player.storage.shuoye_mofang_pending.push(owner);
                                }
                            } else {
                                forget();
                            }
                        }
                    } catch (e) {
                    } finally {
                        // 无论是否发动都要清监视，避免残留导致后续误判
                        cleanupWatch();
                    }
                });
            } catch (e) {}
            return result;
        };
        shuoyeCreateTriggerPatched._shuoyeMofangPatched = true;
        game.createTrigger = shuoyeCreateTriggerPatched;
    }

    // 容错：不死者之王/错乱时空的「格林/魔力」广播会调 player.gl_initMp() / $gl_update()，
    // 客机没装对应扩展时这两个方法不存在 → TypeError。缺失时补最简实现（有真实现不覆盖）。
    try {
        if (lib.element && lib.element.player) {
            if (typeof lib.element.player.gl_initMp !== "function") {
                lib.element.player.gl_initMp = function () {
                    try {
                        if (this.node.gl_mp) return;
                        const bar = ui.create.div();
                        bar.style.display = "none";
                        this.node.gl_mp = bar;
                        this.node.gl_textMp = ui.create.div(bar);
                    } catch (e) {}
                };
            }
            if (typeof lib.element.player.$gl_update !== "function") {
                lib.element.player.$gl_update = function () {};
            }
        }
    } catch (e) {}

    // 【祈本里香】是召唤物：不计入身份胜负的人数统计
    // 除了 storage 标记，再按角色名认一次：联机重连时引擎不会同步 storage（player.getState 不含），
    // 名字（name1/name2）是随 state 一起同步的，能保证重连后仍然认得出她把
    const shuoyeIsSummon = (p) => !!(p && ((p.storage && p.storage.shuoye_summon) || p.name1 === "shuoye_liixiang" || p.name2 === "shuoye_liixiang"));
    if (typeof get.population === "function" && !get.population._shuoyePatched) {
        const shuoyePopulation = get.population;
        const patchedPopulation = function (identity) {
            if (!game.players || !game.dead) {
                return shuoyePopulation.apply(this, arguments);
            }
            // 只有“按身份计数”才排除召唤物；总人数保持原样
            if (identity == null) {
                return shuoyePopulation.apply(this, arguments);
            }
            return game.players.filter((p) => !shuoyeIsSummon(p) && p.identity == identity).length;
        };
        patchedPopulation._shuoyePatched = true;
        get.population = patchedPopulation;
    }
    if (typeof get.totalPopulation === "function" && !get.totalPopulation._shuoyePatched) {
        const shuoyeTotalPopulation = get.totalPopulation;
        const patchedTotalPopulation = function (identity) {
            if (!game.players || !game.dead) {
                return shuoyeTotalPopulation.apply(this, arguments);
            }
            if (identity == null) {
                return shuoyeTotalPopulation.apply(this, arguments);
            }
            return game.players.concat(game.dead).filter((p) => !shuoyeIsSummon(p) && p.identity == identity).length;
        };
        patchedTotalPopulation._shuoyePatched = true;
        get.totalPopulation = patchedTotalPopulation;
    }

    // ==== 召唤物（里香）不参与任何模式的胜负结算 ====
    // 引擎在加载扩展之前就已经把当前模式的 checkResult 拷到 game 上；这里给
    // game.checkResult / game.checkOnlineResult 装“属性陷阱”：之后不管是换模式、
    // 重开、还是别的扩展再给它们赋值，都会自动包一层 —— 判定期间把召唤物从
    // game.players / game.dead 里临时摘出，判定结束再按原索引放回。
    // 用的是各模式自己的判定逻辑（身份局、斗地主各子模式、对决、boss……），
    // 不复制引擎逻辑，所以不会因为引擎更新或子模式差异而漏判。
    if (!Array.isArray(lib.shuoyeDetachedSummons)) lib.shuoyeDetachedSummons = [];
    if (typeof lib.shuoyeRestoreSummons !== "function") {
        // 判定期间被摘出的召唤物清单；game.over 出统计表前会按它把人放回去（战后统计要显示她）。
        // 这个函数只用自己的参数，不引用闭包（会被序列化到客机、与 game.over 共用）。
        // 兼容两种入参：[ [list,index,player], ... ]（判定结束直接还原）
        // 或 [ [ [list,index,player], ... ], ... ]（game.over 取走 registry 时）
        lib.shuoyeRestoreSummons = function (entries) {
            if (!Array.isArray(entries) || !entries.length) return;
            try {
                const flat = [];
                for (const entry of entries) {
                    if (!Array.isArray(entry)) continue;
                    if (typeof entry[1] === "number") {
                        flat.push(entry);
                    } else {
                        for (const item of entry) {
                            if (Array.isArray(item) && typeof item[1] === "number") flat.push(item);
                        }
                    }
                }
                flat.sort((a, b) => a[1] - b[1]);
                for (const entry of flat) {
                    const list = entry[0], index = entry[1], p = entry[2];
                    if (Array.isArray(list) && list.indexOf(p) < 0) list.splice(Math.min(index, list.length), 0, p);
                }
            } catch (e) {}
        };
    }
    if (typeof lib.shuoyeDetachSummons !== "function") {
        // 判定期间把召唤物临时从 game.players / game.dead 里摘出去，返回可直接交给
        // lib.shuoyeRestoreSummons 的登记表；没有召唤物时返回 null。
        lib.shuoyeDetachSummons = function () {
            if (!Array.isArray(game.players) || !Array.isArray(game.dead)) return null;
            const removed = [];
            for (const list of [game.players, game.dead]) {
                for (let i = list.length - 1; i >= 0; i--) {
                    const p = list[i];
                    if (shuoyeIsSummon(p)) {
                        removed.push([list, i, p]);
                        list.splice(i, 1);
                    }
                }
            }
            if (!removed.length) return null;
            if (!Array.isArray(lib.shuoyeDetachedSummons)) lib.shuoyeDetachedSummons = [];
            lib.shuoyeDetachedSummons.push(removed);
            return removed;
        };
    }
    if (typeof lib.shuoyeHasLivingRealAlly !== "function") {
        // 召唤物所在阵营里是否还有“真实角色”活着（召唤物本身不算）
        lib.shuoyeHasLivingRealAlly = function (p) {
            if (!p || !Array.isArray(game.players)) return false;
            let camp = null;
            try {
                camp = typeof lib.shuoyeCampOf === "function" ? lib.shuoyeCampOf(p) : null;
            } catch (e) {}
            return game.players.some((current) => {
                if (!current || current === p) return false;
                if (shuoyeIsSummon(current)) return false;
                try {
                    if (p.side !== undefined && p.side !== null) {
                        return current.side !== undefined && current.side !== null && current.side === p.side;
                    }
                    if (camp && typeof lib.shuoyeCampOf === "function") return lib.shuoyeCampOf(current) === camp;
                } catch (e) {}
                return false;
            });
        };
    }
    if (typeof lib.shuoyeSummonDieAfter !== "function") {
        // 里香：阵亡本身不参与胜负判定；但若她已经是本阵营最后一名
        // （说明前面的结算被漏掉了），就把机会交给模式自己的 dieAfter。
        lib.shuoyeSummonDieAfter = function (summon, source) {
            try {
                if (typeof lib.shuoyeHasLivingRealAlly === "function" && lib.shuoyeHasLivingRealAlly(summon)) return;
                const proto = (lib.element && lib.element.Player && lib.element.Player.prototype) || (lib.element && lib.element.player);
                if (proto && typeof proto.dieAfter === "function") return proto.dieAfter.call(summon, source);
                if (typeof game.checkResult === "function") return game.checkResult();
            } catch (e) {
                console.error("[朔夜] 里香阵亡结算失败：", e);
            }
        };
    }
    const shuoyeWrapSummonSafe = (fn) => {
        if (typeof fn !== "function" || fn._shuoyeSummonSafe) return fn;
        const wrapped = function () {
            const playersBefore = Array.isArray(game.players) ? game.players.length : 0;
            const removed = [];
            for (const list of [game.players, game.dead]) {
                if (!Array.isArray(list)) continue;
                for (let i = list.length - 1; i >= 0; i--) {
                    const p = list[i];
                    if (shuoyeIsSummon(p)) {
                        removed.push([list, i, p]);
                        list.splice(i, 1);
                    }
                }
            }
            if (!removed.length) return fn.apply(this, arguments);
            // 登记到全局：game.over 出统计表前会先把她放回去（战后统计要显示她）
            const registry = lib.shuoyeDetachedSummons;
            registry.push(removed);
            try {
                return fn.apply(this, arguments);
            } finally {
                const regIndex = registry.indexOf(removed);
                if (regIndex >= 0) registry.splice(regIndex, 1);
                lib.shuoyeRestoreSummons(removed);
                // 正常情况下按原索引放回就是原顺序；只有别的扩展在这次判定里永久增删了角色（长度变了）
                // 才按座位号重排，避免把特殊模式的玩家顺序（如战棋）改乱
                try {
                    if (Array.isArray(game.players) && game.players.length !== playersBefore && !game.chess) {
                        game.players.sort(lib.sort.position);
                    }
                } catch (e2) {}
            }
        };
        wrapped._shuoyeSummonSafe = true;
        // 保留原函数身上的标记（如苍翼默示录的 _cangyiHooked、一中杀/鹙府包的缓存标记），
        // 否则它们的“已挂载过”守卫会失效，反复重新挂载 / 改写。
        try {
            for (const key in fn) {
                if (key === "_shuoyeSummonSafe" || key in wrapped) continue;
                try {
                    wrapped[key] = fn[key];
                } catch (e2) {}
            }
        } catch (e2) {}
        try {
            wrapped.toString = () => fn.toString();
        } catch (e2) {}
        return wrapped;
    };
    const shuoyeTrapResultFunction = (name) => {
        try {
            const desc = Object.getOwnPropertyDescriptor(game, name);
            if (desc && desc.get && desc.get._shuoyeTrap) return;
            if (desc && desc.configurable === false) return;
            let current = desc && "value" in desc ? desc.value : game[name];
            current = shuoyeWrapSummonSafe(current);
            const getter = function () {
                return current;
            };
            getter._shuoyeTrap = true;
            Object.defineProperty(game, name, {
                configurable: true,
                enumerable: true,
                get: getter,
                set(fn) {
                    current = shuoyeWrapSummonSafe(fn);
                },
            });
        } catch (e) {
            // 兜底：属性不可配置时，直接包一次当前函数
            try {
                if (typeof game[name] === "function") game[name] = shuoyeWrapSummonSafe(game[name]);
            } catch (e2) {}
        }
    };
    const shuoyeInstallSummonResultTrap = () => {
        shuoyeTrapResultFunction("checkResult");
        shuoyeTrapResultFunction("checkOnlineResult");
    };
    lib.shuoyeInstallSummonCheckResultTrap = shuoyeInstallSummonResultTrap;
    // 兼容旧入口（character/skill.js 召唤时还会调这两个名字）
    lib.shuoyePatchDoudizhuResult = shuoyeInstallSummonResultTrap;
    lib.shuoyePatchIdentityResult = shuoyeInstallSummonResultTrap;
    shuoyeInstallSummonResultTrap();
    if (lib.arenaReady) lib.arenaReady.push(shuoyeInstallSummonResultTrap);

    // ==== 对决等“dieAfter 里自己数人头”的模式 ====
    // 对决 2v2/3v3/4v4 的 dieAfter 直接遍历 game.players 找“同边还活着的人”，并不走
    // checkResult/checkOnlineResult，所以上面的陷阱管不到：里香会被当成乙骨那边还活着的队友，
    // 乙骨阵亡不结算；里香阵亡又不调 dieAfter，整局就卡死。
    // 这里给模式的 dieAfter 再包一层：判定期间把召唤物临时摘出去，模式只看到真实角色；
    // 若期间调用了 game.over，会先按 registry 把她放回去再出统计表。
    // 召唤物自身的 dieAfter 仍是空函数（她本来就不参与胜负判定）。
    if (typeof lib.shuoyeInstallDieAfterTrap !== "function") {
        lib.shuoyeInstallDieAfterTrap = function () {
            try {
                const proto = (lib.element && lib.element.Player && lib.element.Player.prototype) || (lib.element && lib.element.player);
                if (!proto) return;
                const base = proto.dieAfter;
                if (typeof base !== "function" || base._shuoyeSummonDieAfterTrap) return;
                const wrapped = function () {
                    let removed = null;
                    try {
                        removed = lib.shuoyeDetachSummons();
                    } catch (e) {}
                    try {
                        return base.apply(this, arguments);
                    } finally {
                        if (removed) {
                            try {
                                const registry = lib.shuoyeDetachedSummons;
                                const index = registry.indexOf(removed);
                                if (index >= 0) registry.splice(index, 1);
                                lib.shuoyeRestoreSummons(removed);
                            } catch (e) {}
                        }
                    }
                };
                wrapped._shuoyeSummonDieAfterTrap = true;
                // 别的扩展会靠原函数上的标记判断“是否已挂载”，照 shuoyeWrapSummonSafe 的做法保留
                try {
                    for (const key in base) {
                        if (key === "_shuoyeSummonDieAfterTrap" || key in wrapped) continue;
                        try {
                            wrapped[key] = base[key];
                        } catch (e2) {}
                    }
                } catch (e2) {}
                try {
                    wrapped.toString = () => base.toString();
                } catch (e2) {}
                proto.dieAfter = wrapped;
            } catch (e) {}
        };
    }
    lib.shuoyeInstallDieAfterTrap();
    if (lib.arenaReady) lib.arenaReady.push(lib.shuoyeInstallDieAfterTrap);

    // ---- 战后统计要显示里香 ----
    // 判定期间她被临时摘出 game.players / game.dead，而 game.over 的统计表正是按这两个数组生成。
    // 这里在 game.over 真正出表前把她放回去；判定结束后再交给外层 finally 正常还原。
    // ！game.over 会被主机 send 到客机执行（它是 send 的函数参数），所以包装函数体
    //   只能用全局 lib / game，不能引用闭包变量；基函数存在 lib.shuoyeOverBase 上。
    const shuoyeInstallOverPatch = () => {
        try {
            // 已经装过（包括扩展重载）就直接返回：避免在别人的包装层里再包一次，
            // 形成 “别人的包装 -> 我们的旧包装 -> 再调到别人的包装” 的自循环。
            if (typeof lib.shuoyeOverBase === "function") return;
            const base = game.over;
            if (typeof base !== "function" || base._shuoyeOverPatch) return;
            lib.shuoyeOverBase = base;
            const wrapped = function () {
                try {
                    const registry = lib.shuoyeDetachedSummons;
                    if (Array.isArray(registry) && registry.length) {
                        const entries = registry.splice(0, registry.length);
                        if (typeof lib.shuoyeRestoreSummons === "function") lib.shuoyeRestoreSummons(entries);
                    }
                } catch (e) {}
                const fn = lib.shuoyeOverBase;
                if (typeof fn === "function") return fn.apply(game, arguments);
                return game.constructor.prototype.over.apply(game, arguments);
            };
            wrapped._shuoyeOverPatch = true;
            game.over = wrapped;
        } catch (e) {}
    };
    lib.shuoyeInstallOverPatch = shuoyeInstallOverPatch;
    shuoyeInstallOverPatch();

    // ---- 对局结束时收回【幻·天将士】入幻的背景 / BGM ----
    // 幻形态下阵亡有 die 钩子，但对局先结束（人还活着）时没人收，而引擎开局不会重建 ui.background，
    // 不自己收就会把蝴蝶背景带到下一局。！game.over 会被主机 send 到客机执行，
    // 包装体里只能用全局 lib / game，基函数存在 lib.shuoyeHtOverBase 上。
    const shuoyeInstallHtOverCleanup = () => {
        try {
            if (typeof lib.shuoyeHtOverBase === "function") return;
            const base = game.over;
            if (typeof base !== "function" || base._shuoyeHtOverPatch) return;
            lib.shuoyeHtOverBase = base;
            const wrapped = function () {
                try {
                    if (lib.shuoyeHt && typeof lib.shuoyeHt.huanShow === "function") lib.shuoyeHt.huanShow(false);
                } catch (e) {}
                const fn = lib.shuoyeHtOverBase;
                if (typeof fn === "function") return fn.apply(game, arguments);
                return game.constructor.prototype.over.apply(game, arguments);
            };
            wrapped._shuoyeHtOverPatch = true;
            game.over = wrapped;
        } catch (e) {}
    };
    shuoyeInstallHtOverCleanup();

    // ---- 联机重连：补回召唤物标记 ----
    // 引擎重连时用 state 重建玩家对象，而 player.getState() 不含 storage，
    // 所以 storage.shuoye_summon / 主人 pid / dieAfter 覆盖都会丢。按角色名补回来。
    // （主人 pid 客机上本来就用不到：纯爱/灵咒/真赝相爱这些技能都在主机执行）
    const shuoyeApplySummonMarkers = () => {
        try {
            if (typeof lib.shuoyeInstallDieAfterTrap === "function") lib.shuoyeInstallDieAfterTrap();
            const list = (game.players || []).concat(game.dead || []);
            for (const p of list) {
                if (!p) continue;
                if (p.name1 !== "shuoye_liixiang" && p.name2 !== "shuoye_liixiang") continue;
                if (!p.storage) p.storage = {};
                if (!p.storage.shuoye_summon) p.storage.shuoye_summon = true;
                if (!p._shuoyeSummonDieAfter) {
                    p._shuoyeSummonDieAfter = true;
                    // 召唤物阵亡不参与胜负判定；本阵营无真实角色时才交给模式补结算
                    p.dieAfter = function (source) {
                        if (typeof lib.shuoyeSummonDieAfter === "function") return lib.shuoyeSummonDieAfter(this, source);
                    };
                    p.dieAfter2 = function (source) {
                        if (get.mode() !== "identity" || !source) return;
                        const identity = this.identity;
                        if (identity === "fan") {
                            source.draw(3);
                        } else if (identity === "commoner") {
                            source.draw(2);
                        } else if (identity === "mingzhong" && source.identity !== "zhu") {
                            source.draw(3);
                        }
                    };
                }
                // 重连后「友/敌」标记会按角色名重画：每个客机按自己的阵营算
                try {
                    if (get.mode() === "versus" && p.node && p.node.identity && typeof p.side !== "undefined") {
                        const sameSide = !game.me || game.me === p || game.me.side === p.side;
                        p.node.identity.firstChild.innerHTML = sameSide ? "友" : "敌";
                        p.node.identity.dataset.color = get.translation(p.side + "Color");
                    }
                } catch (e) {}

            }
        } catch (e) {}
    };
    lib.shuoyeApplySummonMarkers = shuoyeApplySummonMarkers;

    // ---- 联机重连：补回【凌波】已记录的点数 ----
    // player.getState() 不带 storage，客机重连时玩家对象被 state 重建，
    // storage.shuoye_sp_lingbo（以及“点”标记）会丢。
    // 由持有【凌波】的玩家向主机要一次（技能 sync.points，走 dataReply 单播、不广播），拿到后写回 storage 并重画标记。
    // 引擎 respondSkillData 会校验技能归属，所以只有持有者能请求；其它客机上的这名角色靠后续 get.skillState 同步，这里不重复请求。
    const shuoyeRestoreLingboPoints = () => {
        try {
            if (!game.online) return; // 只在客机跑
            if (typeof game.requestSkillData !== "function") return;
            const me = game.me;
            if (!me) return;
            const hasLingbo =
                me.name1 === "shuoye_sp_nutaocanglan" ||
                me.name2 === "shuoye_sp_nutaocanglan" ||
                (typeof me.hasSkill == "function" && me.hasSkill("shuoye_sp_lingbo", true, true, false));
            if (!hasLingbo) return;
            game.requestSkillData("shuoye_sp_lingbo", "points", 3000)
                .then(([ok, map]) => {
                    if (!ok || !map || typeof map != "object") return;
                    for (const pid in map) {
                        const p = (lib.playerOL && lib.playerOL[pid]) || (game.playerMap && game.playerMap[pid]);
                        if (!p) continue;
                        if (!p.storage) p.storage = {};
                        p.storage.shuoye_sp_lingbo = map[pid].slice(0);
                        try {
                            // 客机上 game.broadcast 直接返回，这里只重建本机标记，不会二次广播（同引擎 markSkill 的客机分支）
                            const info = lib.skill.shuoye_sp_lingbo && lib.skill.shuoye_sp_lingbo.intro;
                            if (info) {
                                if (p.marks.shuoye_sp_lingbo) {
                                    p.marks.shuoye_sp_lingbo.info = info;
                                } else if (typeof p.mark == "function") {
                                    p.marks.shuoye_sp_lingbo = p.mark("shuoye_sp_lingbo", info);
                                }
                            }
                            if (typeof p.updateMarks == "function") p.updateMarks();
                        } catch (e) {}
                    }
                })
                .catch(() => {});
        } catch (e) {}
    };
    lib.shuoyeRestoreLingboPoints = shuoyeRestoreLingboPoints;
    try {
        if (lib.message && lib.message.client && typeof lib.message.client.reinit === "function" && !lib.message.client.reinit._shuoyeHook) {
            const origReinit = lib.message.client.reinit;
            const hookedReinit = function () {
                const out = origReinit.apply(this, arguments);
                setTimeout(shuoyeApplySummonMarkers, 0);
                setTimeout(shuoyeApplySummonMarkers, 300);
                setTimeout(shuoyeApplySummonMarkers, 1500);
                setTimeout(shuoyeRestoreLingboPoints, 600);
                return out;
            };
            hookedReinit._shuoyeHook = true;
            lib.message.client.reinit = hookedReinit;
        }
    } catch (e) {}
    if (lib.arenaReady) {
        lib.arenaReady.push(shuoyeApplySummonMarkers);
        lib.arenaReady.push(shuoyeRestoreLingboPoints);
    }

    lib.arenaReady.push(() => {
        if (get.mode() == "boss") {
            // 挑战版有独立的体力、虚界技及专属装备。普通灭霸仍可作为挑战者。
            if (lib.character.shuoye_mieba_boss) {
                // 挑战列表直接读取 isBoss，不经过普通选将的 characterFilter。
                lib.character.shuoye_mieba_boss.isBoss = !lib.config.extension_朔夜_qumoshi;
            }
            // 【维吉尔】既是可选武将，也是 BOSS（与 U-奥尔加玛丽 同款：只在 boss 模式打 isBoss）
            if (lib.character.shuoye_weijier) {
                lib.character.shuoye_weijier.isBoss = true;
            }
            lib.character.shuoye_u_aoerjiamali.isBoss = true;
            // 最终的摄政王-崔格：只在 boss 挑战里作为 boss 出现（数据里是 isUnseen，
            // 不参与任何普通选将/点将/图鉴；这里仅在 boss 模式给它打上 isBoss）
            if (lib.character.shuoye_cuige_boss) {
                lib.character.shuoye_cuige_boss.isBoss = true;
            }
            lib.skill.shuoyekuangyan.limited = false;
            lib.skill.shuoyekuangyan.usable = 1;
            // BOSS 模式：奥尔加玛丽的限定技〖惊天〗改为每回合限一次
            lib.skill.shuoye_jingtian.limited = false;
            lib.skill.shuoye_jingtian.usable = 1;
            if (lib.skill.shuoye_jingtian.intro) {
                lib.skill.shuoye_jingtian.intro.content = "每回合限一次";
            }
        }
    });

    // 【虎杖悠仁】附魔牌的红色特效（卡面红光 + 标记配色）
    try {
        shuoyeInstallFumoStyle();
    } catch (e) {
        console.error("[朔夜] 附魔牌特效初始化失败", e);
    }

    // 【淘汰赛】注册自定义模式「淘汰赛」（出现在模式列表；单机）
    try {
        registerShuoyeTaotaiMode();
    } catch (e) {
        console.error("[朔夜] 淘汰赛模式注册失败", e);
    }

    if (characters) await characters;
}
