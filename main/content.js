import { lib, game, ui, get, ai, _status } from '../../../../noname.js'
import update from "../update.js";
import { EXTENSION_VERSION } from "../version.js";

export async function content(config, pack) {

    // 【阳间模式】主机权威：arenaReady 时先把本机值落一次（单机立即生效、联机主机先有自己的值），
    // 再把同步技挂成全局技——房主在 gameStart / roundStart 广播给客机；
    // 客机上 game.broadcastAll 是空操作，只会等主机广播过来再落值。
    try {
        lib.arenaReady?.push(function () {
            try {
                if (!lib.skill.global.includes("shuoye_qumoshi_sync") && lib.skill.shuoye_qumoshi_sync) {
                    game.addGlobalSkill("shuoye_qumoshi_sync");
                }
                lib.shuoyeIf.setQumoshi(!!(lib.config && lib.config["extension_朔夜_qumoshi"]));
            } catch (e) {}
        });
    } catch (e) {}
    // 【尼禄】自定义势力「兽」
    try {
        const shouGroupImage = "ext:朔夜/image/group_shou.png";
        if (!lib.group.includes("shou")) {
            game.addGroup("shou", "兽", "兽", { image: shouGroupImage });
        }
        lib.groupnature.shou = "firemm";
        // addGroup 的钩子在这时可能已经收工，卡片图和势力名显式补上，原版/十周年UI 都从这里取
        if (!lib.card["group_shou"] || !lib.card["group_shou"].image) {
            lib.card["group_shou"] = { fullskin: true, image: shouGroupImage };
        }
        lib.translate["group_shou"] = "兽势力";
    } catch (e) {}
    // 【维吉尔】势力「魔」：直接用官方已有的 devil 势力（魔关羽/蚀心入魔那一套），
    // 引擎自带 devil: "魔"、devil2: "入魔"、devilColor 与 image/card/group_devil.png，
    // 不用再自己 addGroup。
    // 【跛脚羊】自定义势力「屠」（暂无势力图，仅注册名称）
    try {
        if (!lib.group.includes("tu")) {
            // 必须传 config 对象：addGroup 的钩子会直接读 config.color / config.image，
            // 传 undefined 会抛异常，导致 group_tu 翻译和后续注册全部被跳过。
            game.addGroup("tu", "屠", "屠", {});
        }
        lib.translate["group_tu"] = "屠势力";
    } catch (e) {}
    // 【尼禄】黄金之杯的【影】依赖 jsrg 包里的 ying 卡定义；
    // 若本局没有启用 jsrg 包，补一份最小的类型/名称定义用于显示。
    // 销毁只由黄金之杯自己创建的影补 destroyed（见 skill.js 的 getTopCards/initial），
    // 不改动其他来源的 ying 卡。
    try {
        const yingInfo = lib.card && lib.card.ying;
        if (!yingInfo) {
            lib.card.ying = {
                audio: true,
                fullskin: true,
                type: "basic",
                cardcolor: "spade",
                enable: false,
                getYing(count) {
                    const list = [];
                    if (typeof count !== "number") count = 1;
                    while (count--) list.push(game.createCard("ying", "spade", 1));
                    return list;
                },
                ai: { basic: { useful: 0, value: 0 } },
            };
        }
        if (!lib.translate.ying) lib.translate.ying = "影";
    } catch (e) {}
    // 【尼禄】调试开关：只有开了配置才把调试技能挂进武将技能表（没开时连名字和描述都不显示）
    try {
        const niluChar = lib.character && lib.character.shuoye_nilu;
        if (niluChar && Array.isArray(niluChar[3])) {
            const debugOn = !!lib.config["extension_朔夜_nilu_debug"];
            const idx = niluChar[3].indexOf("shuoye_nilu_debug");
            if (debugOn && idx < 0) niluChar[3].push("shuoye_nilu_debug");
            if (!debugOn && idx >= 0) niluChar[3].splice(idx, 1);
        }
    } catch (e) {}
    // 【尼禄】阵亡语音：显式指向扩展目录，否则引擎默认找 audio/die/shuoye_nilu.mp3（不存在）
    try {
        if (lib.character && lib.character.shuoye_nilu) {
            lib.character.shuoye_nilu.dieAudios = ["ext:朔夜/audio/die/shuoye_nilu1", "ext:朔夜/audio/die/shuoye_nilu2"];
        }
    } catch (e) {}
    // 【尼禄】击杀台词已并入黄金之杯子技能 shuoye_huangjinzhibei_kill，不再单独占技能位
    // 带样式的技能名（如【此身即无间】）：十周年UI 的技能栅会自己给名字套【】，
    // 照【坐杀博徒】的办法：外层文字设为 0 号字只留 span，再补一个「：」
    try {
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-styled-skillname-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-styled-skillname-style";
            style.innerHTML =
                ".xskill > div[data-color]:has(span.shs-gold){font-size:0 !important;}" +
                ".xskill > div[data-color] span.shs-gold{font-size:16px !important;letter-spacing:0;}" +
                ".xskill > div[data-color]:has(span.shs-gold)::after{content:'：';font-size:16px;color:#5a4a72;}" +
                // 带 span 样式的技能名（尼禄 / iF 五条悟）：70px 固定宽度的技能名标签改成按内容自适应，
                // 配合 translate.js 里的 <span class="shs-gold">全名</span> 就能完整显示长技能名
                // 只放宽“场上武将牌下方的技能名”；不加 .player 前缀会命中查看资料/弹窗里的 70px 格子，
                // 导致名字与描述文字重叠（维吉尔/尼禄这类带 span 的技能名尤其明显）。
                ".player .skill:has(span.shs-gold){width:auto !important;min-width:70px;max-width:none;white-space:nowrap;}" +
                ".xskill > div[data-color] span.shs-gold{white-space:nowrap;overflow:visible;}" +
                "@keyframes snfGlowPulse{0%,100%{opacity:.5;transform:scale(.97);}50%{opacity:.9;transform:scale(1.04);}}" +
                "@keyframes snfSpikePulse{0%,100%{opacity:.18;}50%{opacity:.95;}}" +
                "@keyframes snfRain{from{background-position:0 -120px;}to{background-position:0 0;}}" +
                ".shuoye-nilu-fx{position:absolute;pointer-events:none;z-index:2;overflow:visible;}" +
                ".shuoye-nilu-fx .snf-glow{position:absolute;inset:-8px;border-radius:8px;background:radial-gradient(circle at 50% 50%,rgba(255,40,40,.22) 0%,rgba(255,20,20,.1) 45%,rgba(180,0,0,0) 70%);filter:blur(4px);animation:snfGlowPulse 2.6s ease-in-out infinite;}" +
                ".shuoye-nilu-fx .snf-spike{position:absolute;width:8px;clip-path:polygon(50% 0%,88% 100%,12% 100%);background:linear-gradient(180deg,rgba(255,90,80,.95),rgba(220,20,20,.5) 60%,rgba(180,0,0,0));transform-origin:50% 100%;animation:snfSpikePulse 2.4s ease-in-out infinite;}" +
                ".shuoye-nilu-fx .snf-rain{position:absolute;inset:0;border-radius:6px;overflow:hidden;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='120' viewBox='0 0 72 120'%3E%3Cg fill='%238a0a0a'%3E%3Cpath d='M8 6c0 0-1.6 11-1.6 13.4a1.6 1.6 0 0 0 3.2 0C9.6 17 8 6 8 6z'/%3E%3Cpath d='M40 34c0 0-1.3 9-1.3 11a1.3 1.3 0 0 0 2.6 0C41.3 43 40 34 40 34z'/%3E%3Cpath d='M62 70c0 0-1.5 10.4-1.5 12.7a1.5 1.5 0 0 0 3 0C63.5 80.4 62 70 62 70z'/%3E%3Cpath d='M24 88c0 0-1.2 8.4-1.2 10.2a1.2 1.2 0 0 0 2.4 0C25.2 96.4 24 88 24 88z'/%3E%3C/g%3E%3C/svg%3E\");background-size:72px 120px;background-repeat:repeat;animation:snfRain 1.8s linear infinite;opacity:.9;}";
            document.head.appendChild(style);
        }
    } catch (e) {}
    // 【祈本里香】隐藏武将：不进选将池，仅由乙骨忧太【纯爱】召唤
    if (!lib.character["shuoye_liixiang"]) {
        lib.character["shuoye_liixiang"] = [
            "female",
            "qun",
            3,
            ["shuoye_liixiang_chunai", "shuoye_lingzhou", "shuoye_chengfo", "shuoye_liixiang_ai"],
            ["img:extension/朔夜/image/shuoye_liixiang.png", "unseen"],
        ];
        lib.character["shuoye_liixiang"].img = "extension/朔夜/image/shuoye_liixiang.png";
        // 不出现在选将框（引擎遍历 lib.character 时遇到 isUnseen / characterFilter 都会跳过）
        lib.character["shuoye_liixiang"].isUnseen = true;
        if (lib.characterFilter) {
            lib.characterFilter["shuoye_liixiang"] = () => false;
        }
    }
    lib.translate["shuoye_liixiang"] = "祈本里香";
    lib.translate["shuoye_summon"] = "召唤";
    // 【联机头像】缠流子·一体：只给「选项 → 联机 → 联机头像」用，不进选将池、不参与任何对局逻辑。
    // 联机头像同步的只是「武将 id 字符串」（changeAvatar），各端用自己本地的
    // lib.character[id].img 解析（player.initOL → setBackground），所以做成隐藏武将别人也能看到
    // 一体立绘；改用 lib.config.skin 的话只有本机生效（那是本机按角色的皮肤表）。
    if (!lib.character["shuoye_chanliuzi_yiti_avatar"]) {
        lib.character["shuoye_chanliuzi_yiti_avatar"] = [
            "female",
            "shu",
            3,
            [],
            ["img:extension/朔夜/image/shuoye_chanliuzi_skin_yiti.jpg", "unseen"],
        ];
        lib.character["shuoye_chanliuzi_yiti_avatar"].img = "extension/朔夜/image/shuoye_chanliuzi_skin_yiti.jpg";
        // 不出现在选将框（同【祈本里香】）
        lib.character["shuoye_chanliuzi_yiti_avatar"].isUnseen = true;
        if (lib.characterFilter) {
            lib.characterFilter["shuoye_chanliuzi_yiti_avatar"] = () => false;
        }
    }
    lib.translate["shuoye_chanliuzi_yiti_avatar"] = "一体";
    // 普奇神父【白蛇】：不能对自己的牌使用无懈可击
    const patchWuxie = () => {
        const info = lib.skill && lib.skill["_wuxie"];
        if (!info || typeof info.filter !== "function" || info.filter._shuoyeCompat) {
            return;
        }
        const originalFilter = info.filter;
        const patchedFilter = function (event, player) {
            if (player && player.hasSkill && player.hasSkill("shuoye_baishe") && event && event.player === player) {
                return false;
            }
            return originalFilter.apply(this, arguments);
        };
        patchedFilter._shuoyeCompat = true;
        info.filter = patchedFilter;
    };
    patchWuxie();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchWuxie);
    }
    // 【虚解】把“能否救人”放宽到任何牌（机制保留：人控本来就点不出无目标牌）。
    // 但 AI 会把【无懈可击】这类无目标牌当成救助牌选中，引擎随后按这张牌自己的效果结算，
    // 而求桃链上没有“询问无懈可击”的父事件（lib.card.wuxie.content 取 event.getParent(2)._trigger），
    // 会直接抛 Cannot read properties of undefined (reading 'name')。
    // 这里只约束 AI：无目标牌不再算“可救人”；人控与非无目标牌完全沿用原逻辑。
    const patchCardSavable = () => {
        const origin = lib.filter && lib.filter.cardSavable;
        if (typeof origin !== "function" || origin._shuoyeAiSavable) {
            return;
        }
        const patched = function (card, player, target) {
            const result = origin.apply(this, arguments);
            if (!result) {
                return result;
            }
            try {
                // 人控（本机自己、联机远端玩家）保持原逻辑，只约束 AI 的选择
                if (!player || typeof player.isMine != "function" || player.isMine() || player.isOnline()) {
                    return result;
                }
                const info = get.info(card, false);
                if (info && info.notarget) {
                    return false;
                }
            } catch (e) {}
            return result;
        };
        patched._shuoyeAiSavable = true;
        lib.filter.cardSavable = patched;
    };
    patchCardSavable();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchCardSavable);
    }
    // 隐藏技（charlotte）在技能列表里仍会被列出：十周年UI 只认 nopop，原版（ui/create/index.js 的技能列表）
    // 也只认 nopop；本包辅助技大多带 _info 翻译，于是会以「【技能名】+描述」出现在技能栗。
    // 这里给本包所有 charlotte 隐藏技补 nopop；但跳过被其它技能挂成衍生技（derivation）的条目，
    // 免得反而把它们塞进衍生技列表。标记（mark）与触发不受影响：nopop 只管技能列表展示。
    const hidePackSkills = () => {
        try {
            const derived = new Set();
            for (const id in lib.skill) {
                const info = lib.skill[id];
                if (!info || !info.derivation) continue;
                const list = Array.isArray(info.derivation) ? info.derivation : [info.derivation];
                for (const one of list) derived.add(one);
            }
            for (const id in lib.skill) {
                if (!id.startsWith("shuoye_") && !id.startsWith("dybl_")) continue;
                if (derived.has(id)) continue;
                const info = lib.skill[id];
                if (!info || !info.charlotte) continue;
                if (info.nopop === undefined) info.nopop = true;
            }
        } catch (e) {}
    };
    hidePackSkills();
    if (lib.arenaReady) {
        lib.arenaReady.push(hidePackSkills);
    }
    // 【革命】“装备牌不占装备槽”的兜底补丁（不再依赖技能 trigger）：
    //   · 子技要写进父技能 group 才会注册钩子；而钩子是角色“获得技能那一刻”建的，
    //     热重载不会重建旧对局的钩子；
    //   · equipBefore 还需要 lib.hookmap 里已有人注册过该时机才会派发。
    // 所以直接在引擎的 equip 结算入口（player.equip 会 setContent(lib.element.content.equip)）加一层：
    // 带 shuoye_geming 标记的装备牌，落槽之前先给它开一个额外栏，等价于“不占装备栏”。
    // 【革命】装备标记判定：装备区里是虚拟牌（VCard），gaintag 不一定读得到；
    // 实体牌上有我们另外打的 storage 标记，DOM 卡还能顺着 cardSymbol 找到虚拟牌，三条都查一遗。
    lib.shuoyeGeming = lib.shuoyeGeming || {};
    if (typeof lib.shuoyeGeming.isTagged !== "function") {
        lib.shuoyeGeming.isTagged = function (card, depth) {
            try {
                if (!card) return false;
                // depth 限制：只允许 DOM 卡 → 虚拟牌 跳一次，避免异常数据下自指/互指递归
                if (!(depth >= 0)) depth = 0;
                if (depth > 2) return false;
                if (typeof card.hasGaintag === "function" && card.hasGaintag("shuoye_geming")) return true;
                if (card.storage && card.storage.shuoye_geming) return true;
                if (Array.isArray(card.cards) && card.cards.length) {
                    for (const sub of card.cards) {
                        if (!sub || sub === card) continue;
                        if (typeof sub.hasGaintag === "function" && sub.hasGaintag("shuoye_geming")) return true;
                        if (sub.storage && sub.storage.shuoye_geming) return true;
                    }
                }
                if (card.cardSymbol && card[card.cardSymbol] && card[card.cardSymbol] !== card) {
                    return lib.shuoyeGeming.isTagged(card[card.cardSymbol], depth + 1);
                }
            } catch (e) {}
            return false;
        };
    }
    // 开一格并记账（storage 记“我们一共给这个栏位开了几格”，离场时只回缩我们自己的部分）
    lib.shuoyeGeming.grantExpand = function (player, key) {
        try {
            if (!player || !key) return;
            player.expandedSlots = player.expandedSlots || {};
            player.expandedSlots[key] = (player.expandedSlots[key] || 0) + 1;
            const storage = Object.assign({}, player.getStorage("shuoye_geming_expanded", {}));
            storage[key] = (storage[key] || 0) + 1;
            player.setStorage("shuoye_geming_expanded", storage);
            try {
                player.$syncExpand();
            } catch (e) {}
        } catch (e) {}
    };
    // 革命装备离场：按“该栏位当前实际装备数”回缩我们开出来的额外栏（只缩不扩）
    lib.shuoyeGeming.shrinkAfterEquipLeave = function (player) {
        try {
            if (!player) return;
            const storage = Object.assign({}, player.getStorage("shuoye_geming_expanded", {}));
            const keys = Object.keys(storage);
            if (!keys.length) return;
            let changed = false;
            for (const key of keys) {
                const granted = storage[key] || 0;
                if (granted <= 0) continue;
                const range = key == "equip3" && get.is.mountCombined() ? "equip3_4" : key;
                const count = player.getVEquips(range).length;
                const desired = Math.min(granted, Math.max(0, count - 1));
                const delta = desired - granted;
                if (!delta || delta > 0) continue;
                changed = true;
                if (!player.expandedSlots) player.expandedSlots = {};
                player.expandedSlots[key] = Math.max(0, (player.expandedSlots[key] || 0) + delta);
                if (desired > 0) storage[key] = desired;
                else delete storage[key];
            }
            if (!changed) return;
            player.setStorage("shuoye_geming_expanded", storage);
            try {
                player.$syncExpand();
            } catch (e) {}
        } catch (e) {}
    };
    const patchGemingEquip = () => {
        try {
            const content = lib.element && lib.element.content;
            const origin = content && content.equip;
            if (typeof origin !== "function" || origin._shuoyeGemingExpand) {
                return;
            }
            const patched = async function (event, trigger, player) {
                try {
                    const cards = (event && event.cards) || [];
                    const use = event && typeof event.getParent == "function" ? event.getParent("useCard") : null;
                    if (!(use && use._shuoye_geming_expanded) && !(event && event._shuoyeGemingExpanded) && player && cards.length && cards.every(card => lib.shuoyeGeming && lib.shuoyeGeming.isTagged(card))) {
                        const base = get.subtype(event.card, false) ? event.card : cards[0];
                        const slot = get.subtype(base, false);
                        // 拿到【革命】时已经每种栏位 +1，这里只在「该栏位确实满了」时兜底补一格，
                        // 否则每用一张革命装备就多开一格，越积越多
                        if (slot && player.countEmptySlot(slot) <= 0) {
                            event._shuoyeGemingExpanded = true;
                            await player.expandEquip(slot);
                            const key = get.is.mountCombined() && (slot == "equip3" || slot == "equip4") ? "equip3" : slot;
                            const storage = Object.assign({}, player.getStorage("shuoye_geming_expanded", {}));
                            storage[key] = (storage[key] || 0) + 1;
                            player.setStorage("shuoye_geming_expanded", storage);
                        }
                    }
                } catch (e) {}
                return origin.apply(this, arguments);
            };
            patched._shuoyeGemingExpand = true;
            content.equip = patched;
        } catch (e) {}
    };
    patchGemingEquip();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchGemingEquip);
    }
    // 【革命】「装备牌不占装备栏、且不顶掉原有装备」的权威补丁：
    //   · 直接挂在引擎的 replaceEquip 结算入口（装备流程必经此处，不依赖技能 trigger / hookmap / 事件时机）；
    //   · 用【革命】拿到的装备牌在这里「取消本次顶牌」；该栏位若已满，先给它开一格，
    //     随后 handleEquip 的 canEquip 就能通过，牌自然落进多出来的那一格；
    //   · 只在栏位满了才开，避免越用越多。
    const patchGemingReplaceEquip = () => {
        try {
            const content = lib.element && lib.element.content;
            const origin = content && content.replaceEquip;
            if (typeof origin !== "function" || origin._shuoyeGemingNoReplace) {
                return;
            }
            const patched = async function (event, trigger, player) {
                try {
                    const isTagged = lib.shuoyeGeming && typeof lib.shuoyeGeming.isTagged === "function" ? lib.shuoyeGeming.isTagged : null;
                    const card = event && event.card;
                    const cards = card && Array.isArray(card.cards) && card.cards.length ? card.cards : (event && event.cards) || [];
                    const tagged = !!isTagged && (isTagged(card) || (cards.length > 0 && cards.every((cardx) => isTagged(cardx))));
                    if (tagged && player) {
                        const base = get.subtype(card, false) ? card : cards[0];
                        const slot = get.subtype(base, false);
                        if (slot) {
                            const key = get.is.mountCombined() && (slot == "equip3" || slot == "equip4") ? "equip3" : slot;
                            if (player.countEmptySlot(slot) <= 0) {
                                lib.shuoyeGeming.grantExpand(player, key);
                            }
                            event._shuoyeGemingNoReplace = true;
                            event.result = { vcards: [], cards: [] };
                            return event.result;
                        }
                    }
                } catch (e) {}
                return origin.apply(this, arguments);
            };
            patched._shuoyeGemingNoReplace = true;
            content.replaceEquip = patched;
        } catch (e) {}
    };
    patchGemingReplaceEquip();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchGemingReplaceEquip);
    }
    // 【尼禄】千幻的阵亡按钮只取 dieAudios 第一句，这里改成随机播两句之一
    const patchQhlyDie = () => {
        try {
            if (typeof window.qhly_playDieAudio !== "function" || window.qhly_playDieAudio._shuoyeNiluPatched) return;
            const originDie = window.qhly_playDieAudio;
            const patchedDie = function (name) {
                if (name === "shuoye_nilu") {
                    try {
                        const list = ["ext:朔夜/audio/die/shuoye_nilu1.mp3", "ext:朔夜/audio/die/shuoye_nilu2.mp3"];
                        game.playAudio(list[Math.floor(Math.random() * list.length)]);
                        return;
                    } catch (e) {}
                }
                return originDie.apply(this, arguments);
            };
            patchedDie._shuoyeNiluPatched = true;
            window.qhly_playDieAudio = patchedDie;
        } catch (e) {}
    };
    patchQhlyDie();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchQhlyDie);
    }
    // 可复制的技能黑名单：某些技能被其他角色获得后会卡死/报错，直接不让【灵咒】记录。
    // 发现新的问题技能时，把技能 id 加进这个数组即可（联机两端都需要同版本）。
    if (!Array.isArray(lib.shuoyeCopyBlacklist)) {
        lib.shuoyeCopyBlacklist = [];
    }
    // 尼禄的技能依赖黄金之杯的私有存储，被复制后没有意义且会改掉对方的阶段表
    for (const skill of ["shuoye_huangjinzhibei", "shuoye_shouzhishuzi", "shuoye_huangjinjuchang"]) {
        if (!lib.shuoyeCopyBlacklist.includes(skill)) {
            lib.shuoyeCopyBlacklist.push(skill);
        }
    }

    // 召唤物（里香）的友敌判定：除了在 lx.ai 上挂 mod，再给 get.attitude 加一层
    // 兜底（斗地主等模式里 AI 可能不经过 mod、或被缓存影响）
    if (typeof get.attitude === "function" && !get.attitude._shuoyeSummonPatched) {
        const shuoyeOrigAttitude = get.attitude;
        const shuoyeCampOf = lib.shuoyeCampOf;
        const shuoyePatchedAttitude = function (from, to) {
            const att = shuoyeOrigAttitude.apply(this, arguments);
            try {
                if (!to || !to.storage || !to.storage.shuoye_summon || !from || from === to) return att;
                const players = game.players.concat(game.dead);
                const master = players.find((p) => p.playerid == to.storage.shuoye_master_pid);
                if (!master) return att;
                if (from === master) return 999;
                const myCamp = shuoyeCampOf(master);
                if (myCamp !== "other" && shuoyeCampOf(from) === myCamp) return Math.max(att, 5);
            } catch (e) {}
            return att;
        };
        shuoyePatchedAttitude._shuoyeSummonPatched = true;
        get.attitude = shuoyePatchedAttitude;
    }

    // 容错：联机时技能里的函数会被序列化成字符串发到另一端再 eval，
    // 带闭包的函数（如一中杀【十种影法术】里的 list2）重执行时会抛 ReferenceError。
    // 给 get.infoFuncOL 重建出来的函数包一层 try/catch：只记录日志，不弹窗、不中断对局。
    if (typeof get.infoFuncOL === "function" && !get.infoFuncOL._shuoyeGuard) {
        const shuoyeInfoFuncOL = get.infoFuncOL;
        const shuoyeGuardedInfoFuncOL = function (info) {
            let fn;
            try {
                fn = shuoyeInfoFuncOL.apply(this, arguments);
            } catch (e) {
                console.error("[朔夜] 远程函数重建失败：", e);
                return function () {};
            }
            if (typeof fn !== "function") return fn;
            // 重建结果不能统一包成普通 function：
            // ① async 函数会失去 instance AsyncFunction，被 StepCompiler 当普通 content 重新编译；
            // ② StepCompiler 用原生 toString 取源码，包装函数闭包里的 fn 在新作用域不存在，调用即 ReferenceError。
            // 木牛流马 muniu_skill_backup.content 是 async，联机客机扣置后牌不进木牛、也没有移动提示，正是这个包装导致的。
            // 所以按原函数类型包装，普通函数原样返回。
            const tag = Object.prototype.toString.call(fn);
            if (tag === "[object AsyncGeneratorFunction]") {
                return async function* () {
                    try {
                        yield* fn.apply(this, arguments);
                    } catch (e) {
                        console.error("[朔夜] 远程函数执行出错（已拦截，不影响对局）：", e);
                    }
                };
            }
            if (tag === "[object AsyncFunction]") {
                return async function () {
                    try {
                        return await fn.apply(this, arguments);
                    } catch (e) {
                        console.error("[朔夜] 远程函数执行出错（已拦截，不影响对局）：", e);
                        return undefined;
                    }
                };
            }
            if (tag === "[object GeneratorFunction]") {
                return function* () {
                    try {
                        yield* fn.apply(this, arguments);
                    } catch (e) {
                        console.error("[朔夜] 远程函数执行出错（已拦截，不影响对局）：", e);
                        return undefined;
                    }
                };
            }
            return fn;
        };
        shuoyeGuardedInfoFuncOL._shuoyeGuard = true;
        // 新版引擎用 freezeSlot 冻结了 Get.prototype.infoFuncOL，直接赋值会抛
        // TypeError: Cannot assign to read only property → 改为在实例上定义同名自有属性
        try {
            Object.defineProperty(get, "infoFuncOL", {
                value: shuoyeGuardedInfoFuncOL,
                writable: true,
                configurable: true,
                enumerable: false,
            });
        } catch (e) {
            console.error("[朔夜] 无法挂载 infoFuncOL 容错（引擎已冻结该属性，跳过）：", e);
        }
    }

    // 兼容补丁：一中杀 重写了【桃】的 selectTarget，但没判空 player；
    // 错乱时空/鸽府包的 playerEnabled 链会在没有 player 的情况下调它 → 崩。这里补一层保护。
    // 兼容补丁：鸽府包会把一段“调用 game.gflib_liuzhi*()”的函数广播到客机，
    // 但客机上这些函数可能不存在（版本不一致/未加载）→ TypeError。
    // 缺的环节只能补空函数（面板不显示，但不报错、不中断对局）。已有函数时不覆盖。
    const patchGflibLiuzhi = () => {
        try {
            const names = ["gflib_liuzhiShowPanel", "gflib_liuzhiHidePanel", "gflib_liuzhiRender", "gflib_liuzhiSync", "updateGflibLiuzhi"];
            for (const name of names) {
                if (typeof game[name] !== "function") game[name] = function () {};
            }
        } catch (e) {}
    };
    patchGflibLiuzhi();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchGflibLiuzhi);
    }

    const patchTaoSelectTarget = () => {
        try {
            const info = lib.card && lib.card["tao"];
            if (!info || typeof info.selectTarget !== "function" || info.selectTarget._shuoyeCompat) return;
            const original = info.selectTarget;
            const patched = function (card, player) {
                // 无 player 时返回【桃】的默认目标数 1，不进入其他扩展的特殊判定
                if (!player) return 1;
                return original.apply(this, arguments);
            };
            patched._shuoyeCompat = true;
            info.selectTarget = patched;
        } catch (e) {}
    };
    patchTaoSelectTarget();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchTaoSelectTarget);
    }

    // 胜负结算：召唤物（里香）不参与任何模式的胜负判定。
    // 具体实现统一在 main/precontent.js 的“属性陷阱”里（模式重新赋值 / 别的扩展再包装都自动生效）：
    // 判定期间把召唤物从 game.players / game.dead 里临时摘出，判定结束按原索引放回。
    // 这里保留旧入口名，召唤时再调用一次（幂等），并在 arenaReady 兜底补装。
    const patchSummonResult = () => {
        try {
            if (typeof lib.shuoyeInstallSummonCheckResultTrap === "function") {
                lib.shuoyeInstallSummonCheckResultTrap();
            }
        } catch (e) {}
    };
    lib.shuoyePatchDoudizhuResult = patchSummonResult;
    lib.shuoyePatchIdentityResult = patchSummonResult;
    patchSummonResult();
    if (lib.arenaReady) {
        lib.arenaReady.push(patchSummonResult);
    }

    // 预加载里香立绘：否则召唤瞬间会先显示默认剪影，等图下载完才刷出卡图
    if (lib.arenaReady) {
        lib.arenaReady.push(() => {
            try {
                const paths = [
                    "extension/朔夜/image/shuoye_liixiang.png",
                    "extension/朔夜/image/shuoye_liixiang_fo.jpg",
                ];
                for (const path of paths) {
                    const img = new Image();
                    img.src = lib.assetURL + encodeURI(path);
                }
            } catch (e) {}
        });
    }
    // 【宙刻】“回转”特殊名词解释
    if (lib.poptip) {
        lib.poptip.add({
            id: "shuoye_huizhuan",
            name: "回转",
            info: "每名角色回合开始时回转一刻，你摸一张牌并令体力上限-1；回转期间不可正转。转至0刻后停止回转，然后可重新正转。",
        });
        // 【具咒】决斗细则（点击【决斗】查看）
        lib.poptip.add({
            id: "shuoye_juzhou_duel",
            name: "决斗",
            info: "此决斗伤害为1+双方手牌数之和的一半（向上取整）；双方的基本牌均视为【杀】；每有一方打出一张【杀】响应，此伤害-1。",
        });
        // 真赝相爱②改写后【具咒】的决斗：无增伤/减伤
        lib.poptip.add({
            id: "shuoye_juzhou_duel2",
            name: "决斗",
            info: "此决斗伤害固定为1点，无增伤或减伤；双方的基本牌均视为【杀】。",
        });
        // 真赝相爱②改写后的【具咒】全文（点击【具咒】查看）
        lib.poptip.add({
            id: "shuoye_juzhou_rewritten",
            name: "具咒",
            info: "你的回合限一次，开始时或出牌阶段，你可选择自己或里香失去一点体力，你与一名角色【决斗】，期间双方基本牌均视为【杀】。你与因此受到伤害的角色各摸一张牌，若受到伤害角色非你则使用次数+1，然后发动一次【模仿】。",
        });
    }
    // 【三轮霞】“适应”词条（描述里的超链接）
    try {
        if (lib.poptip) {
            const sanlunAdaptInfo =
                "以下效果各只需适应一次，最多适应 3 种。<br>牌（按牌名，普通杀/火杀/雷杀等属性【杀】分开计算）：该牌对你无效，且不能用于响应你的牌。<br>技能（按技能名）：其指定你时整体取消。<br>技能造成的伤害、失去体力、失去体力上限、翻面：你不会被翻至背面。<br>造成伤害：你造成的伤害 +1。<br>弃牌：弃牌阶段的弃牌数 -1，此后你每弃一次牌再 -1。<br>摸牌：每次摸牌 +1（至多 +3），此后你每摸一次牌再 +1。";
            lib.shuoyeSanlunAdaptInfoBase = sanlunAdaptInfo;
            lib.poptip.add({
                id: "shuoye_sanlun_adapt",
                name: "适应",
                info: sanlunAdaptInfo,
            });
            if (lib.skill && lib.skill.shuoye_sanlun && typeof lib.skill.shuoye_sanlun.refreshAdaptInfo === "function") {
                lib.skill.shuoye_sanlun.refreshAdaptInfo();
            }
        }
    } catch (e) {}
    // 【三轮霞】trigger 类技能的“指定你”询问：player.logSkill 内部用
    // game.createEvent("logSkill", false) 建事件（_triggered 为 null），不会触发任何事件钩子，
    // 所以没法用 logSkillAfter 接。这里给 Player.prototype.logSkill 打一层薄补丁，
    // 只在“技能目标里出现了持有【三轮】的角色”时交给 queueSkillAsk 排一个询问事件，其余原样返回。
    try {
        const PlayerProto = lib.element && lib.element.Player && lib.element.Player.prototype;
        if (PlayerProto && typeof PlayerProto.logSkill === "function" && !PlayerProto.logSkill.shuoyeSanlunPatched) {
            const originLogSkill = PlayerProto.logSkill;
            const patchedLogSkill = function (name, targets) {
                const result = originLogSkill.apply(this, arguments);
                try {
                    if (lib.skill && lib.skill.shuoye_sanlun && typeof lib.skill.shuoye_sanlun.queueSkillAsk === "function") {
                        lib.skill.shuoye_sanlun.queueSkillAsk(this, name, targets);
                    }
                } catch (e) {}
                return result;
            };
            patchedLogSkill.shuoyeSanlunPatched = true;
            PlayerProto.logSkill = patchedLogSkill;
        }
    } catch (e) {}
    // 【雷之律者】雷电芽衣：名词解释（get.poptip 超链接）、浮雷兜底卡、俱利伽罗副将卡、紫色额外血条样式、BGM 还原
    try {
        if (lib.poptip) {
            lib.poptip.add({
                id: "shuoye_pijiji_faq",
                name: "否极技",
                info: "否极技是一种技能标签（封装），该技能有至少两个选项分支，每个分支每局游戏限一次，若所有分支都被选择过后，则重置此技能所有选项的选择次数，然后若该技能有『泰来』，则执行之。",
            });
            lib.poptip.add({
                id: "shuoye_julijialuo_faq",
                name: "俱利伽罗",
                info: "雷电芽衣的副将。体力1，优先承担雷电芽衣受到的伤害与体力流失且不会溢出；一张黑色牌非因使用进入弃牌堆时，获得之置于武将牌上称为【鸣】；雷电芽衣受到或造成伤害后，将一张【鸣】当做【闪】对来源或目标使用。",
            });
            // 词条弹窗：解释窗一律抬到最顶层（技能详情、上一层词条都压不住）
            // info 可以是字符串，也可以是函数（函数在点开时才取值，方便引用后加载的技能描述）
            const shuoyePoptipDialog = function (info) {
                return function (dialog) {
                    try {
                        const text = typeof info === "function" ? info() : info;
                        // 用 !important 内联覆盖引擎写死的 z-index:21（以及其它 UI 的弹窗层级）
                        if (dialog.style && dialog.style.setProperty) dialog.style.setProperty("z-index", "2147483647", "important");
                        dialog.style.zIndex = "2147483647";
                        if (dialog.parentNode && dialog.parentNode.appendChild) dialog.parentNode.appendChild(dialog);
                        dialog.add('<div class = "text">' + text + "</div>");
                    } catch (e) {}
                    return dialog;
                };
            };
            // 技能名链接：注册成「规则型」词条（名字不带〖〗），外层再包【】保持原样式；
            // 内容在点开时才取该技能的描述
            const shuoyeSkillLink = function (skill, name) {
                const id = "shuoye_link_" + skill;
                lib.poptip.add({
                    id,
                    name,
                    dialog: shuoyePoptipDialog(function () {
                        return lib.translate[skill + "_info"] || "";
                    }),
                });
                return "【" + lib.poptip.getElement(id) + "】";
            };
            // 【帝皇之戎】描述里的超链接词条（get.poptip(...)）
            lib.poptip.add({
                id: "shuoye_juehui",
                name: "绝毁伤害",
                info: "无法被免疫、转移或减少，且会给予你真正的死亡。",
                dialog: shuoyePoptipDialog("无法被免疫、转移或减少，且会给予你真正的死亡。"),
            });
            lib.poptip.add({
                id: "shuoye_dihuang_zhiyue",
                name: "帝皇之钺",
                info: "拥有【破夜】【星火】，出杀次数+1。",
                dialog: shuoyePoptipDialog(
                    "拥有" + shuoyeSkillLink("shuoye_poye", "破夜") + shuoyeSkillLink("shuoye_xinghuo", "星火") + "，出杀次数+1。",
                ),
            });
            lib.poptip.add({
                id: "shuoye_dihuang_zhiyu",
                name: "帝皇之御",
                info: "拥有【幻羽】【列卿】，造成伤害改为弃置目标两倍牌。",
                dialog: shuoyePoptipDialog(
                    "拥有" + shuoyeSkillLink("shuoye_huanyu", "幻羽") + shuoyeSkillLink("shuoye_lieqing", "列卿") + "，造成伤害改为弃置目标两倍牌。",
                ),
            });
            // 【神郭嘉】神牧描述里【慧佐】的超链接：点开时才取慧佐当前描述（改了描述不用同步）
            shuoyeSkillLink("shuoye_huizuo", "慧佐");
        }
    } catch (e) {}
    // 【浮雷】是核心 SP 包的延时锦囊：本局没启用该包时补一份最小定义，保证描述里的超链接能正常显示与解释
    try {
        if (!lib.card.fulei) {
            lib.card.fulei = {
                audio: true,
                fullskin: true,
                type: "delay",
                cardnature: "thunder",
                judge(card) {
                    return get.suit(card) === "spade" ? -6 : 6;
                },
                judge2(result) {
                    return result.bool === false;
                },
                async effect(event, trigger, player) {
                    const { card } = event;
                    if (event.result && event.result.bool === false && card) {
                        if (typeof card.storage.fulei !== "number") card.storage.fulei = 1;
                        else card.storage.fulei++;
                        await player.damage(card.storage.fulei, "thunder", "nosource");
                    }
                    await player.addJudgeNext(card);
                },
                ai: {
                    basic: { order: 1, useful: 0, value: 0 },
                    tag: { damage: 0.25, natureDamage: 0.25, thunderDamage: 0.25 },
                },
            };
        }
        if (!lib.translate.fulei) lib.translate.fulei = "浮雷";
        if (!lib.translate.fulei_info) {
            lib.translate.fulei_info =
                "出牌阶段，对你使用。你将【浮雷】置入判定区。若判定结果为♠，则目标角色受到X点雷电伤害（X为此牌判定结果为♠的次数）。判定完成后，将此牌移动到下家的判定区里。";
        }
    } catch (e) {}
    // 【俱利伽罗】副将卡：画在武将牌上的那张卡需要 lib.character 里有对应条目（同包金玄的做法）
    try {
        if (!lib.character.shuoye_julijialuo) {
            lib.character.shuoye_julijialuo = get.convertedCharacter(["", "", 0, [], ["ext:朔夜/image/shuoye_julijialuo.jpg", "unseen"]]);
        }
    } catch (e) {}
    // 【俱利伽罗】紫色额外血条样式（独立 DOM，不参与体力条的重绘）
    try {
        if (typeof document !== "undefined" && document.head && !document.getElementById("shuoye-lei-style")) {
            const style = document.createElement("style");
            style.id = "shuoye-lei-style";
            style.innerHTML =
                ".shuoye-dragon-hp{position:absolute;display:flex;z-index:6;pointer-events:none;margin:0;padding:0;}" +
                ".shuoye-dragon-hp > div{box-sizing:border-box;transition:all .3s;}" +
                "" +
                "";
            document.head.appendChild(style);
        }
    } catch (e) {}
    // 返回菜单时还原 BGM，避免雷之律者的循环 BGM 带进菜单
    try {
        lib.onfree.push(function () {
            try {
                if (lib.shuoyeLei && typeof lib.shuoyeLei.stopBgm === "function") lib.shuoyeLei.stopBgm();
            } catch (e) {}
        });
    } catch (e) {}
    // 带样式（含 HTML 标签）的技能名，标记文字不能取名字首字符（会变成 "<"）。
    // 统一改成“名字里第一个汉字/字母/数字”：坐杀博徒→坐、拿手好戏→拿、“V的世界”→V。
    const shuoyeMarkFirstChar = (text) => {
        if (typeof text != "string" || !text) return "";
        const plain = text.replace(/<[^>]*>/g, "");
        const hit = plain.match(/[\u4e00-\u9fa5A-Za-z0-9]/);
        return hit ? hit[0] : "";
    };
    const shuoyeFixMarkText = () => {
        try {
            if (!lib.translate || !lib.skill) return;
            for (const id in lib.skill) {
                const name = lib.translate[id];
                if (typeof name != "string" || name.indexOf("<") < 0) continue;
                const info = lib.skill[id];
                if (!info || info.marktext || info.markimage || info.markimage2) continue;
                const cur = lib.translate[id + "_bg"];
                if (typeof cur == "string" && cur && cur.indexOf("<") < 0) continue;
                const ch = shuoyeMarkFirstChar(name);
                if (ch) lib.translate[id + "_bg"] = ch;
            }
        } catch (e) {}
    };
    shuoyeFixMarkText();
    if (lib.arenaReady) lib.arenaReady.push(shuoyeFixMarkText);

    // 评级：SSS -> legend，SS -> epic，S -> rare，A -> junk
    const shuoyeRarity = {
        legend: ["shuoye_weijier", "shuoye_u_aoerjiamali", "shuoye_taikongyishitaer", "shuoye_shuoye", "shuoye_zhenshiqiaotelude", "shuoye_yiguyoutai", "shuoye_lixin", "shuoye_shengyuxieyan", "shuoye_nilu", "shuoye_cuige", "shuoye_chanliuzi", "shuoye_sunhanhua"],
        epic: ["shuoye_ifwutiaowu", "shuoye_weiyan", "shuoye_chengjinji", "shuoye_miaoshitiannv", "shuoye_tianqixinghun", "shuoye_xituo", "shuoye_qiaolienide", "shuoye_chongtiansiling", "shuoye_luxi", "shuoye_wuweijuezhe", "shuoye_kongyuanxingzhe", "shuoye_wuxinchan", "shuoye_shenguojia", "shuoye_dilutianfeng", "shuoye_lx_guang", "shuoye_lx_an", "shuoye_richekuanjian", "shuoye_mankanshizhenzi", "shuoye_bojiaoyang", "shuoye_leidianyayi", "shuoye_nuolan", "shuoye_dihuangzhirong", "shuoye_mou_nutaocanglan", "shuoye_leiyi", "shuoye_huan_tianjiangshi", "shuoye_sp_weiershi"],
        rare: [
            "shuoye_zuguoren", "shuoye_ailisi", "shuoye_feiniaomashi", "shuoye_fengchuanxiangzi",
            "shuoye_nutaocanglan", "shuoye_sp_nutaocanglan", "shuoye_wujishengwu", "shuoye_wutiaowu", "shuoye_xier",
            "shuoye_yuanlv", "shuoye_diyabolo", "shuoye_fuhua", "shuoye_kongzhilvzhe",
            "shuoye_puqishenfu", "shuoye_xugouji", "shuoye_aertuoliya", "shuoye_zhende",
            "shuoye_huangquan", "shuoye_kongqirinai", "shuoye_wenyang", "shuoye_ying",
            "shuoye_weiyue", "shuoye_huoguang", "shuoye_longyan",
            "shuoye_majunke", "shuoye_yuantoushanwo", "shuoye_shebengnainyin", "shuoye_quanmoutianbaohuo",
            "shuoye_luotong", "shuoye_yizhisilang", "shuoye_sanlunxia", "shuoye_make",
            "shuoye_zhaoyun", "shuoye_huangtian", "shuoye_tianxundao",
            // 【神柑柠】评级 S（千幻的 S 对应引擎 rare 档）
            "shuoye_shenganning",
            // 【势怒涛沧岚】评级 S（千幻的 S 对应引擎 rare 档）
            "shuoye_shi_nutaocanglan",
            // 【战英卡洛斯】/【光英卡洛斯】/【圣光莫妮卡】评级 S（千幻的 S 对应引擎 rare 档）
            "shuoye_zhanyingkaluosi",
            "shuoye_guangyingkaluosi",
            "shuoye_shengguangmonika",
        ],
        junk: ["shuoye_xingti", "shuoye_weiershi", "shuoye_ruolian", "shuoye_sp_chanliuzi"],
    };
    // 返回菜单时还原【缠流子】更衣换掉的背景与 BGM
    try {
        lib.onfree.push(function () {
            try {
                let changed = false;
                if (_status.tempBackground === "ext:朔夜/image/shuoye_chanliuzi_bg.jpg") {
                    delete _status.tempBackground;
                    changed = true;
                }
                if (_status.tempMusic === "ext:朔夜/audio/skill/shuoye_chanliuzi_bgm1.mp3") {
                    delete _status.tempMusic;
                    changed = true;
                }
                if (changed) {
                    game.updateBackground();
                    game.playBackgroundMusic();
                    if (ui.backgroundMusic) ui.backgroundMusic.loop = false;
                }
            } catch (e) {}
        });
    } catch (e) {}
    // 返回菜单时恢复【十六夜咲夜】时停 BGM，避免 _status.tempMusic 把时停曲带进菜单
    try {
        lib.onfree.push(function () {
            try {
                const bgm = _status.tempMusic;
                if (typeof bgm === "string" && bgm.indexOf("shuoye_izayoi_v_stoplong") >= 0) {
                    delete _status.tempMusic;
                    game.playBackgroundMusic();
                    if (ui.backgroundMusic) ui.backgroundMusic.loop = false;
                }
            } catch (e) {}
        });
    } catch (e) {}
    // 返回菜单时恢复胃炎 BGM，避免 _status.tempMusic 把扩展 BGM 带进菜单
    try {
        lib.onfree.push(function () {
            try {
                const bgm = _status.tempMusic;
                if (
                    bgm === "ext:朔夜/audio/skill/shuoye_weiyan_enter.mp3" ||
                    bgm === "ext:朔夜/audio/skill/shuoye_weiyan_bgm_success.mp3" ||
                    bgm === "ext:朔夜/audio/skill/shuoye_weiyan_bgm_fail.mp3"
                ) {
                    delete _status.tempMusic;
                    game.playBackgroundMusic();
                }
            } catch (e) {}
        });
    } catch (e) {}
    // 返回菜单时清理日车宽见的首轮演出（BGM、背景、视频）
    try {
        lib.onfree.push(function () {
            try {
                if (lib.shuoyeRicheStopShow) lib.shuoyeRicheStopShow();
            } catch (e) {}
        });
    } catch (e) {}
    // 返回菜单时清理坐杀博徒的残留演出（循环 BGM、金光、视频层）
    try {
        lib.onfree.push(function () {
            try {
                const glows = document.querySelectorAll(".szs-glow");
                for (let i = 0; i < glows.length; i++) {
                    if (glows[i].parentNode) glows[i].parentNode.removeChild(glows[i]);
                }
            } catch (e) {}
            try {
                const leftovers = document.querySelectorAll(".szs-videowrap, .szs-overlay, .szs-nojackpot");
                for (let i = 0; i < leftovers.length; i++) {
                    if (leftovers[i].parentNode) leftovers[i].parentNode.removeChild(leftovers[i]);
                }
            } catch (e) {}
            try {
                const info = lib.skill.shuoye_zuosha;
                if (info && typeof info.stopJackpotBgm === "function") info.stopJackpotBgm();
            } catch (e) {}
        });
    } catch (e) {}
    if (lib.rank && lib.rank.rarity) {
        const allRarityIds = Object.values(shuoyeRarity).flat();
        for (const tier of ["legend", "epic", "rare", "junk"]) {
            const list = lib.rank.rarity[tier];
            if (!Array.isArray(list)) continue;
            for (const id of allRarityIds) {
                const index = list.indexOf(id);
                if (index >= 0) list.splice(index, 1);
            }
        }
        for (const [tier, ids] of Object.entries(shuoyeRarity)) {
            const list = lib.rank.rarity[tier];
            if (!Array.isArray(list)) continue;
            for (const id of ids) {
                if (!list.includes(id)) list.push(id);
            }
        }
    }
    // 坐杀博徒：抽奖动画直接挂在技能对象上（skill.js 的 playAnimation / shuoye_zuosha_anim.effect），不再依赖 init 补丁

    // 老版本的默认镜像源是「全球镜像」，升级后一次性迁回官方源（手动改过的不会再动）
    if (!lib.config.extension_朔夜_update_source_migrated) {
        if (String(lib.config.extension_朔夜_update_source) === "1") {
            game.saveConfig("extension_朔夜_update_source", "0");
        }
        game.saveConfig("extension_朔夜_update_source_migrated", true);
    }

    // 【兼容 1.11.5】史纪包【奇正相生】的老式 step content 在同一 step 里同步读 result，
    // 选完标记时 result 还是 undefined，抛错后响应与后续伤害/获得牌全都不结算。
    // 检测到旧式写法就换成等价的异步实现；1.11.6 的官方 async 版本不会命中。
    try {
        const patchQizheng = () => {
            try {
                const info = lib.card && lib.card.qizhengxiangsheng;
                if (!info || typeof info.content !== "function") return;
                if (info.content._shuoyeQizhengPatch) return;
                if (!/"step 0"/.test(String(info.content))) return;
                info.content = async function (event, trigger, player) {
                    const { card, target } = event;
                    if (!event.qizheng_name) {
                        if (!player.isIn()) return;
                        const e1 = 1.5 * get.sgn(get.damageEffect(target, player, target));
                        let e2 = 0;
                        if (target.countGainableCards(player, "h") > 0 && !target.hasSkillTag("noh")) {
                            e2 = -1;
                        }
                        const es = target.getGainableCards(player, "e");
                        if (es.length) {
                            let max = 0;
                            for (const current of es) {
                                max = Math.max(max, get.value(current, target));
                            }
                            e2 = Math.min(e2, -max / 4);
                        }
                        let choice = "正兵";
                        if (Math.abs(e1 - e2) <= 0.3) {
                            choice = Math.random() < 0.5 ? "奇兵" : "正兵";
                        } else if (e1 < e2) {
                            choice = "奇兵";
                        }
                        const controlResult = await player
                            .chooseControl({
                                controls: ["奇兵", "正兵"],
                                prompt: `请选择${get.translation(target)}的标记`,
                            })
                            .set("choice", choice)
                            .set("ai", () => _status.event.choice)
                            .forResult();
                        if (controlResult.control) {
                            event.qizheng_name = controlResult.control;
                        }
                    }
                    let responseResult = { bool: false };
                    if (!event.directHit) {
                        const responseChoice = (() => {
                            if (target.hasSkillTag("useShan")) {
                                return "shan";
                            }
                            if (typeof event.qizheng_aibuff === "boolean") {
                                const shas = target.getCards("h", "sha");
                                const shans = target.getCards("h", "shan");
                                if (event.qizheng_aibuff) {
                                    if (shas.length >= Math.max(1, shans.length)) {
                                        return "shan";
                                    }
                                    if (shans.length > shas.length) {
                                        return "sha";
                                    }
                                    return false;
                                }
                                if (!shas.length || !shans.length) {
                                    return false;
                                }
                            }
                            const e1 = 1.5 * get.sgn(get.damageEffect(target, player, target));
                            let e2 = 0;
                            if (target.countGainableCards(player, "h") > 0 && !target.hasSkillTag("noh")) {
                                e2 = -1;
                            }
                            const es = target.getGainableCards(player, "e");
                            if (es.length) {
                                let max = 0;
                                for (const current of es) {
                                    max = Math.max(max, get.value(current, target));
                                }
                                e2 = Math.min(e2, -max / 4);
                            }
                            if (e1 - e2 >= 0.3) {
                                return "shan";
                            }
                            if (e2 - e1 >= 0.3) {
                                return "sha";
                            }
                            return "all";
                        })();
                        responseResult = await target
                            .chooseToRespond({
                                prompt: "请打出一张杀或闪响应奇正相生",
                                filterCard: (card2) => {
                                    const name2 = get.name(card2);
                                    return name2 === "sha" || name2 === "shan";
                                },
                                ai: (card2) => {
                                    if (_status.event.choice === "all") {
                                        const rand = get.rand("qizhengxiangsheng");
                                        if (rand > 0.5) {
                                            return 0;
                                        }
                                        return 1 + Math.random();
                                    }
                                    if (get.name(card2) === _status.event.choice) {
                                        return get.order(card2);
                                    }
                                    return 0;
                                },
                            })
                            .set("respondTo", [player, card])
                            .set("choice", responseChoice)
                            .forResult();
                    }
                    const name = responseResult && responseResult.bool && responseResult.card ? responseResult.card.name : null;
                    const require2 = event.qizheng_name;
                    if (require2 === "奇兵" && name !== "sha") {
                        await target.damage();
                    } else if (require2 === "正兵" && name !== "shan" && target.countGainableCards(player, "he") > 0) {
                        await player.gainPlayerCard({ target, forced: true, position: "he" });
                    }
                };
                info.content._shuoyeQizhengPatch = true;
            } catch (e) {}
        };
        patchQizheng();
        if (lib.arenaReady) {
            lib.arenaReady.push(patchQizheng);
        }
    } catch (e) {}

    // 【兽之七冠】对离开游戏/修整中的角色使用时，先把目标拉回场上。
    // 等牌自己的 content 再回归的话，目标不在场会让判定区操作失败、牌直接进弃牌堆。
    try {
        // 不在这里建 lib.shuoyeNilu：character/skill.js 会整体初始化它，
        // 先建一个空对象会让 skill.js 的 if (!lib.shuoyeNilu) 跳过初始化（voice/take 全丢）。
        const installShouguanReturn = () => {
            try {
                if (!lib.skill.shuoye_shouzhiguan_return) {
                    lib.skill.shuoye_shouzhiguan_return = {
                        charlotte: true,
                        nopop: true,
                        popup: false,
                        silent: true,
                        forced: true,
                        trigger: { global: "useCard" },
                        filter(event, player) {
                            if (!event || !event.card || get.name(event.card) !== "shuoye_shouzhizhiguan") return false;
                            const targets = event.targets || (event.target ? [event.target] : []);
                            const need = targets.some((target) => target && target.isOut && target.isOut() && !target.isDead());
                            if (need && lib.shuoyeNilu && lib.shuoyeNilu.shouguanLog) {
                                lib.shuoyeNilu.shouguanLog("[useCard] 回归全局技触发 targets=" + targets.map((target) => get.translation(target) + "(out=" + target.isOut() + ")").join("、"));
                            }
                            return need;
                        },
                        async content(event, trigger, player) {
                            const targets = trigger.targets || (trigger.target ? [trigger.target] : []);
                            for (const target of targets) {
                                if (target && target.isOut && target.isOut() && !target.isDead()) {
                                    await lib.shuoyeNilu.shouguanReturn(target);
                                }
                            }
                        },
                    };
                }
                if (lib.skill.global && !lib.skill.global.includes("shuoye_shouzhiguan_return")) {
                    game.addGlobalSkill("shuoye_shouzhiguan_return");
                }
                if (lib.shuoyeNilu && lib.shuoyeNilu.shouguanLog) {
                    lib.shuoyeNilu.shouguanLog("[加载] 兽冠回归全局技已注册 global=" + (lib.skill.global && lib.skill.global.includes("shuoye_shouzhiguan_return")));
                }
            } catch (e) {}
        };
        installShouguanReturn();
        if (lib.arenaReady) {
            lib.arenaReady.push(installShouguanReturn);
        }
    } catch (e) {}

    // 【影】兜底销毁（只处理黄金之杯生成的影）：
    // 这些影创建时带 shuoye_huangjin 标记；个别模式/UI 覆写可能让
    // destroy: "discardPile" 没生效而直接留在弃牌堆，这里只在牌确实进入
    // 弃牌堆后兜底销毁。不要用 get.position(card, true)：它会优先看 destiny，
    // 牌还在手牌/处理区时就会被判成 "d"，提前 selfDestroy 会删掉手牌节点，
    // 导致剩余手牌数误判。
    try {
        const installYingCleanup = () => {
            if (!lib.skill.shuoye_ying_cleanup) {
                lib.skill.shuoye_ying_cleanup = {
                    charlotte: true,
                    nopop: true,
                    popup: false,
                    silent: true,
                    forced: true,
                    trigger: { global: "cardsDiscardAfter" },
                    filter(event, player) {
                        return (event.cards || []).some(card => card && card.shuoye_huangjin === true && get.name(card, false) === "ying" && card.parentNode && card.parentNode.id === "discardPile" && !card._selfDestroyed);
                    },
                    async content(event, trigger, player) {
                        const list = (trigger.cards || []).filter(card => card && card.shuoye_huangjin === true && get.name(card, false) === "ying" && card.parentNode && card.parentNode.id === "discardPile" && !card._selfDestroyed);
                        for (const card of list) {
                            card.selfDestroy(trigger);
                        }
                    },
                };
            }
            if (lib.skill.global && !lib.skill.global.includes("shuoye_ying_cleanup")) {
                game.addGlobalSkill("shuoye_ying_cleanup");
            }
        };
        installYingCleanup();
        if (lib.arenaReady) {
            lib.arenaReady.push(installYingCleanup);
        }
    } catch (e) {}

    // 【水杀】规则技：水属性的【杀】造成伤害时，使用者可将此伤害改为令其回复1点体力。
    // 写法同原版 icesha_skill（全局规则技 + source: damageBegin3 + trigger.cancel()）。
    try {
        const installWaterShaHeal = () => {
            if (!lib.skill.shuoye_water_sha_heal) {
                lib.skill.shuoye_water_sha_heal = {
                    // 不用 ruleSkill：它会给优先级 -75，规则技就会排到 damageBegin3 的普通技能之后。
                    // 这里要相反：先把「伤害改为回复体力」结算掉，其它「受到伤害时」的技能
                    // （如孙寒华【莲华】一级）才能从 event._cancelled 看出这次伤害已被取消。
                    priority: 1,
                    trigger: { source: "damageBegin3" },
                    prompt(trigger, player) {
                        return "水杀：是否将此伤害改为令" + get.translation(trigger.player) + "回复1点体力？";
                    },
                    filter(event, player) {
                        const target = event.player;
                        return (
                            !!event.card &&
                            event.card.name === "sha" &&
                            event.hasNature("shuoye_water") &&
                            event.notLink() &&
                            event.num > 0 &&
                            !!target &&
                            target.isIn()
                        );
                    },
                    // AI：目标是友方才选“改为回复”，对敌方则照常造成伤害
                    check(event, player) {
                        return get.attitude(player, event.player) > 0;
                    },
                    async content(event, trigger, player) {
                        const target = trigger.player;
                        // 留标记给 lib.shuoyeSh.useWaterSha：即使对方已满血、实际没回血，
                        // 也按「恢复体力」结算（冲虚的玩法约定）。
                        trigger.set("shuoyeWaterHeal", true);
                        trigger.cancel();
                        player.line(target, "shuoye_water");
                        if (target.isIn() && target.isDamaged()) {
                            await target.recover(1);
                        }
                        game.log(player, "将【水杀】的伤害改为令", target, "回复1点体力");
                    },
                };
            }
            if (lib.skill.global && !lib.skill.global.includes("shuoye_water_sha_heal")) {
                game.addGlobalSkill("shuoye_water_sha_heal");
            }
        };
        installWaterShaHeal();
        if (lib.arenaReady) {
            lib.arenaReady.push(installWaterShaHeal);
        }
    } catch (e) {}

    // 启动时静默检查线上更新（手动关闭或联机中不检查）
    if (lib.config.extension_朔夜_auto_update !== false && navigator.onLine && !_status.connectMode) {
        update(false, EXTENSION_VERSION).catch(() => {});
    }
}