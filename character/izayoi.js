import { lib, game, ui, get, ai, _status } from "noname";

// ============================================================================
// 【十六夜咲夜】完美潇洒从者 · 势力魏 · 3/3 · 评级 SS
//   技能：【时间操控】（瞬发技）/【飞刀】（锁定技）+ 衍生牌【飞刀】
// 实现口径（与需求确认一致）：
//   · 时间操控：瞬发技按钮驱动（复用 lixinfx.js 的 shjShunfa 框架，与李信【希望】同一套）；
//     每轮 ①②③ 各限一次；发动时切「时停」立绘 + 屏幕放缩/色散/抖动。
//   · 飞刀：你的【杀】【闪】均视为【飞刀】＝无距离限制的普通杀/闪（完全替换，闪不再是闪）；
//     使用后把实际用掉的原牌置于目标武将牌上（标记名【飞刀】），
//     目标使用牌后须二选一：①弃一张牌 + 一张【飞刀】；②令你获得一张【飞刀】。
// 规范：
//   1. filter / filterCard / filterTarget / ai / mod 会被下发到客机执行，
//      函数体只引用 lib / game / get / _status 等全局，绝不闭包本模块的 const；
//   2. 共享常量挂在 lib.shuoyeIzayoi 上（全局可见，客机同样能取到）；
//   3. 视觉演出集中在 main/izayoi_fx.js，通过 window.izayoiFx 调用。
// ============================================================================

const CHAR = "shuoye_izayoi";
const SKIN = "shuoye_izayoi_ting";
const SKILL_SHJ = "shuoye_shijiancaokong";
const SKILL_FD = "shuoye_feidao";
const SKILL_MARK = "shuoye_izayoi_feidao_mark";
const SKILL_BUFF = "shuoye_izayoi_dmgbuff";
const CARD_FD = "shuoye_feidao_card";

// ---- 客机也要读到的共享常量 ----
if (typeof lib.shuoyeIzayoi !== "object" || !lib.shuoyeIzayoi) {
	lib.shuoyeIzayoi = {};
}
Object.assign(lib.shuoyeIzayoi, {
	char: CHAR,
	skin: SKIN,
	shijiancaokong: SKILL_SHJ,
	feidao: SKILL_FD,
	mark: SKILL_MARK,
	dmgbuff: SKILL_BUFF,
	card: CARD_FD,
	roundKey: "shuoye_izayoi_round",
	dmgKey: "shuoye_izayoi_dmgmod",
	ownerKey: "shuoye_feidao_owner",
	// 联机安全广播 + storage 同步（main/lixinfx.js 的按钮锁要用）
	setFlag,
	shjBroadcast,
	// 飞刀卡面开关（见下方 applyFeidaoCardImage）
	applyFeidaoCardImage,
	syncButtonsSoon: shjSyncButtonsSoon,
	// 音效入口（在定义处绑定，广播回调与技能 content 都只查 lib，不闭包）
	playVoice,
	// 时停 BGM：选项①开、结算完恢复
	startStopBgm,
	stopStopBgm,
	// 统一的「竖排满宽行」选项框 / 「要不要转化」判定 / 牌名分组判定 / 手牌判定
	chooseRow,
	needViewAs,
	nameInGroup,
	inHand,
	groupName,
	// 飞刀命中后的 4 句素材语音（不走 logSkill，避免多一个技能弹窗步骤）
	playFeidaoVoice,
});

// 瞬发技词条（错乱时空与本包共用「瞬发技」这个概念，这里只补一个规则词条）
try {
	lib.poptip.add({
		type: "rule",
		id: "shuoye_izayoi_rule_shunfa",
		name: "瞬发技",
		info: "没有发动时机限制、随时可以点按钮发动的技能，结算不进回合流程。",
	});
} catch (e) {}

// ---------------------------------------------------------------- 小工具
function shjDelay(ms) {
	return new Promise(function (resolve) {
		try {
			setTimeout(resolve, Math.max(0, Number(ms) || 0));
		} catch (e) {
			resolve();
		}
	});
}

// ---------------------------------------------------------------- 联机广播（必读）
// ！不要再用 game.broadcastAll 做演出/语音/状态同步：
//   · 客机上它第一行就 `if (game.online) return`（game/index.js:1723-1726），连本机都不跑；
//   · 大厅在线房间这种房主自己也没有 lib.node.clients 的环境，game.broadcast 也发不出去
//     （game/index.js:1702-1711）。
//   以前 咲夜 全靠它，所以「大厅房间 + 房主开房」时客机看不到任何语音/时停演出。
// 现在的做法照鸽府包 lib.gfShunfa.setData（main/shipei.js:2047-2060）与李信 beamBetween
// （main/lixinfx.js:1783-1806）：本机先跑一遍 → game.broadcast（局域网主从）→
// 对「没被 broadcast 覆盖到的远端玩家」再 player.ws.send 单播一份。
// 约定：func 会被序列化下发到客机重新执行，函数体只能引用 lib / game / _status / window 等全局，
//       参数只传 playerid / 字符串 / 数字 / 纯对象，绝不传 player、card 对象（会变成空）。
function shjBroadcast(func, ...args) {
	if (typeof func !== "function") {
		return;
	}
	// 1) 本机（单机 / 房主 / 客机自己都要看得到自己的演出）
	try {
		func(...args);
	} catch (e) {}
	// 2) 只有房主才往客机送：客机自己再广播没意义，单机也没有远端
	// ！「我是不是客机」只能看 game.online：大厅在线房间里房主是 game.online === false
	//   （lib.message.client.createroom 里置的），客机才是 true；
	//   而电脑端客机（Electron）同样有 lib.node，所以绝不能拿 lib.node 当判据。
	try {
		if (game.online || !_status.connectMode) {
			return;
		}
		const covered = new Set();
		if (lib.node && Array.isArray(lib.node.clients)) {
			for (const client of lib.node.clients) {
				if (client && client.inited) {
					covered.add(client);
				}
			}
		}
		if (covered.size) {
			try {
				game.broadcast(func, ...args);
			} catch (e) {}
		}
		const all = (game.players || []).concat(game.dead || []);
		for (const target of all) {
			if (!target || target === game.me) {
				continue;
			}
			const ws = target.ws;
			if (!ws || covered.has(ws) || typeof ws.send !== "function") {
				continue;
			}
			try {
				ws.send(func, ...args);
			} catch (e) {}
		}
	} catch (e) {}
}

// 按 playerid 找回角色（广播回调里只能用 id 找人，不能传 player 对象）
function shjFindByPid(pid) {
	try {
		if (lib.playerOL && lib.playerOL[pid]) {
			return lib.playerOL[pid];
		}
	} catch (e) {}
	try {
		const all = (game.players || []).concat(game.dead || []);
		for (const p of all) {
			if (p && String(p.playerid) === String(pid)) {
				return p;
			}
		}
	} catch (e) {}
	return null;
}

// 按钮刷新节流：一次发动会连着写好几次 flag（含客机收到的每次广播），
// 别每次都跑一遍完整的 syncButtons（要遍历玩家/技能/按钮）。
let shjSyncButtonsTimer = 0;
function shjSyncButtonsSoon() {
	try {
		if (shjSyncButtonsTimer) {
			return;
		}
		shjSyncButtonsTimer = setTimeout(function () {
			shjSyncButtonsTimer = 0;
			try {
				window.lsxFx && window.lsxFx.syncButtons && window.lsxFx.syncButtons();
			} catch (e) {}
		}, 120);
	} catch (e) {}
}

// 写 storage 并同步到各端（客机 UI 的按钮灰化/每轮已用次数要读得到）
function setFlag(player, key, value) {
	try {
		if (!player.storage) {
			player.storage = {};
		}
		player.storage[key] = value;
	} catch (e) {}
	if (!player) {
		return;
	}
	shjBroadcast(function (pid, k, v) {
		let target = null;
		try {
			if (lib.playerOL && lib.playerOL[pid]) {
				target = lib.playerOL[pid];
			}
		} catch (e) {}
		if (!target) {
			try {
				const all = (game.players || []).concat(game.dead || []);
				for (const p of all) {
					if (p && String(p.playerid) === String(pid)) {
						target = p;
						break;
					}
				}
			} catch (e) {}
		}
		if (!target) {
			return;
		}
		if (!target.storage) {
			target.storage = {};
		}
		target.storage[k] = v;
		// 远端（客机）自己也刷新一下按钮（节流，别每条广播都跑一次全量同步）
		try {
			if (lib.shuoyeIzayoi && typeof lib.shuoyeIzayoi.syncButtonsSoon === "function") {
				lib.shuoyeIzayoi.syncButtonsSoon();
			}
		} catch (e) {}
	}, player.playerid, key, value);
	// 每轮①②③已用 / 手牌数就是按钮可用性的唯一依据，写完刷新一次（节流）
	shjSyncButtonsSoon();
}

// 【时停 BGM】选项①时把背景音乐换成时停曲（真的替换引擎 BGM，不是叠一层音效），用完恢复。
// 回调只引用全局 _status / game / ui，不闭包。
function startStopBgm() {
	shjBroadcast(function () {
		try {
			_status.tempMusic = "ext:朔夜/audio/skill/shuoye_izayoi_v_stoplong1.mp3";
			// ！playBackgroundMusic 在手机上可能返回被拒的 Promise（自动播放限制），
			//   不接住会变成 unhandledrejection，引擎的错误上报很容易把它报成别的错。
			const bgm = game.playBackgroundMusic();
			if (bgm && typeof bgm.catch === "function") {
				bgm.catch(function () {});
			}
			if (ui.backgroundMusic) {
				ui.backgroundMusic.loop = true;
			}
		} catch (e) {}
	});
}

function stopStopBgm() {
	shjBroadcast(function () {
		try {
			if (String(_status.tempMusic || "").indexOf("shuoye_izayoi_v_stoplong") >= 0) {
				delete _status.tempMusic;
				const bgm = game.playBackgroundMusic();
				if (bgm && typeof bgm.catch === "function") {
					bgm.catch(function () {});
				}
				if (ui.backgroundMusic) {
					ui.backgroundMusic.loop = false;
				}
			}
		} catch (e) {}
	});
}

// 清掉引擎上一轮遗留的选中/点击标记：上一步刚用牌时这些标记偶尔还在，
// ui.click.button 会直接 return，表现就是选项框「点一下没反应，再点一下才生效」。
// 只清按钮和点击标记：手牌、目标的选择不动（时停结束后恢复的出牌阶段框还要继续用）。
function clearRowStaleState() {
	try {
		const list = ui.selected && ui.selected.buttons;
		if (list) {
			list.length = 0;
		}
	} catch (e) {}
	try {
		_status.clicked = false;
		_status.clicked2 = false;
		_status.justdragged = false;
	} catch (e) {}
}

// 统一的选项框：竖排满宽行 + 左侧飞刀，返回选中行的 key（异常/取消返回 null）。
// 行内容是纯字符串（createDialog 会下发客机重建），aiFn 可选，形参是 button。
async function chooseRow(player, title, rows, aiFn) {
	try {
		const items = [];
		for (const item of rows) {
			items.push([
				item.key,
				'<div class="popup text textbutton shj-izayoi-optrow">' +
					'<span class="shj-izayoi-knife">' +
					KNIFE_ICON +
					"</span>" +
					'<span class="shj-izayoi-optlabel">' +
					item.label +
					"</span>" +
					"</div>",
			]);
		}
		// 弹框前先清掉引擎残留的点击/选中标记：上一步刚用牌时这些标记偶尔还在，
		// ui.click.button 会直接 return，表现就是「点一下没反应，再点一下才生效」。
		// ！createDialog / _args 里**绝对不能带函数**：联机时 chooseButton 走 event.send()，
		//   把参数序列化下发客机（gameEvent.js:927-946），函数过不了 JSON，客机收到后
		//   "handle" 项的 item[0] 变成空 → dialog.add 里 item[0](this) 直接抛错，
		//   客机就卡在框里（② 联机点了没效果且卡住就是这么来的）。
		clearRowStaleState();
		const next = player.chooseButton([title, [items, "textbutton"]], true);
		if (typeof aiFn === "function") {
			next.set("ai", aiFn);
		}
		// 回到 forResult()：doAction 的三选一就是这条，两边必须一致；
		// 改成 await start() 后，同一个按钮调用里第二个选框（③ 的二选一）会拿不到点击/不结算。
		const res = await next.forResult();
		if (res && res.bool && res.links && res.links.length) {
			return res.links[0];
		}
	} catch (e) {
		console.error("[朔夜] 选项框失败", e);
	}
	return null;
}

// 【飞刀】命中后的语音：直接播 4 句飞刀素材之一，不走 logSkill（少一个技能弹窗/记日志步骤）
function playFeidaoVoice() {
	try {
		if (lib.config && lib.config.background_audio === false) {
			return;
		}
	} catch (e) {}
	try {
		const n = 1 + Math.floor(Math.random() * 4);
		shjBroadcast(function (path) {
			try {
				game.playAudio({ path, addVideo: false });
			} catch (e) {}
		}, "ext:朔夜/audio/skill/shuoye_feidao" + n + ".mp3");
	} catch (e) {}
}

// 取一张牌的「分组牌名」：手牌里的【杀】【闪】→【飞刀】，其余就是自己的牌名。
// 不能只靠 get.name：选完牌后牌会进处理区，mod 改名失效，get.name 会回落成原始牌名（杀/闪），
// 所以最后按原始牌名再映射一次（本角色的【杀】【闪】一律算飞刀）。
function groupName(card, player) {
	let nm = "";
	try {
		nm = get.name(card, player) || "";
	} catch (e) {}
	const raw = (card && card.name) || "";
	if (raw === "sha" || raw === "shan") {
		return "shuoye_feidao_card";
	}
	if (nm) {
		return nm;
	}
	return raw;
}

// 「是否还在他手里」：get.position 在选牌/结算的临时状态下会拿不到 "h"，
// 所以再查一次手牌列表当兜底（与 mod.cardname 同一口径）。
function inHand(card, player) {
	try {
		if (!card) {
			return false;
		}
		if (typeof get.position === "function" && get.position(card) === "h") {
			return true;
		}
		// ！O(1) 兜底：手牌容器就是 player.node.handcards1/2 = .handcards
		//   （library/element/player.js:57-58；引擎 get.position 也按这个类名判）。
		//   不要遍历 player.getCards("h")：filterCard 会按每张手牌调一次，遍历就是 O(N²)。
		const node = (card && card.parentNode) || null;
		if (node && node.classList && node.classList.contains("handcards")) {
			return true;
		}
	} catch (e) {}
	return false;
}

// 判断一张牌属于哪一个「视为后的牌名」分组（飞刀组 = 手牌里的【杀】【闪】）。
// 多一层原始牌名兜底：选牌/结算过程中牌名解析一时取不到 mod 时，不会把飞刀当成杀。
function nameInGroup(card, groupName) {
	try {
		if (!card || typeof groupName !== "string") {
			return false;
		}
		if (get.name(card) === groupName) {
			return true;
		}
		if (groupName === "shuoye_feidao_card") {
			return card.name === "sha" || card.name === "shan";
		}
		return false;
	} catch (e) {
		return false;
	}
}

// 只有「手里的原始牌现在用不了、而转化后的牌能用」时才需要显示转化按钮。
// （例：别人问「打出一张基本牌视为杀」时，手里的【飞刀】本来就能选 → 不应多出【飞刀】技能按钮）
function needViewAs(player, fakeName) {
	try {
		const event = get.event();
		if (!event || typeof event.filterCard !== "function" || !player || typeof player.getCards !== "function") {
			return true;
		}
		const cards = player.getCards("h").filter(function (card) {
			return card && (card.name === "sha" || card.name === "shan");
		});
		if (!cards.length) {
			return false;
		}
		if (event.filterCard(cards[0], player, event)) {
			return false;
		}
		return !!event.filterCard(get.autoViewAs({ name: fakeName }, "unsure"), player, event);
	} catch (e) {
		return true;
	}
}

// 播一段扩展内音效（audio/izayoi/*.wav）：本机播会被客机听不到，这里走 broadcastAll 全端一起播。
// 回调只引用 game / lib，不碰模块里的 const。
function playVoice(name) {
	try {
		if (lib.config && lib.config.background_audio === false) {
			return;
		}
	} catch (e) {}
	const base = String(name || "");
	// 短名自动拼前缀与序号："v_timeend" -> shuoye_izayoi_v_timeend1.mp3
	const file = base.startsWith("shuoye_") ? base : "shuoye_izayoi_" + base + (/[0-9]$/.test(base) ? "" : "1");
	const path = "ext:朔夜/audio/skill/" + file + ".mp3";
	shjBroadcast(function (p) {
		try {
			game.playAudio({ path: p, addVideo: false });
		} catch (e) {}
	}, path);
}

// 时停发动时的「时停语音」：从 shijiancaokong1 / 2 里随机一条。
// 950 系列（3/4/5）由技能的 logAudio 负责，两条同时播（用户要求）。
function playShijianVoice() {
	try {
		if (lib.config && lib.config.background_audio === false) {
			return;
		}
	} catch (e) {}
	const n = 1 + Math.floor(Math.random() * 2);
	const path = "ext:朔夜/audio/skill/shuoye_shijiancaokong" + n + ".mp3";
	shjBroadcast(function (p) {
		try {
			game.playAudio({ path: p, addVideo: false });
		} catch (e) {}
	}, path);
}

// ！原 izayoiStopOnResult 已删除：① 改成声明制（chooseToUse + nouse，收尾再真正 useCard），
//   不再需要在 useResult 之前改牌名/挂参数；牌名与节奏都改由 pushStopRecord 与收尾那段处理。

// ---------------------------------------------------------------- 飞刀投掷演出（只做视觉）
// 虚拟牌可能没有 cardid，时停中也可能向同一座位连投多刀。按一次使用分配一枚序号，
// 在主机把声明和真正的 useCard 配对。WeakMap 不写入牌或事件，不随选择框下发。
const knifeUses = new WeakMap();
const knifeImpacts = new WeakSet();
let knifeSequence = 0;

// 单机开局时可能尚未分配 playerid。只用游戏已有的座位号，不因播放动画修改角色 ID。
function knifeSeatId(player) {
	return player?.playerid ?? (player?.dataset?.position != null ? "@izayoi-seat:" + player.dataset.position : null);
}

function throwFeidaoFx(player, targets, use, frozen = false) {
	const from = knifeSeatId(player);
	if (game.online || from == null || !use || !targets?.length || knifeUses.has(use)) return;
	const seats = new Map();
	for (const target of targets) {
		const id = knifeSeatId(target);
		if (target !== player && id != null) seats.set(target, id);
	}
	const ids = [...new Set(seats.values())];
	if (!ids.length) return;
	const key = "izayoi:" + from + ":" + (++knifeSequence);
	knifeUses.set(use, {key, ids, seats, hits: new Set()});
	shjBroadcast(function (source, seats, token, stopped) {
		for (const id of seats) window.izayoiFx?.throwKnife?.(source, id, token, stopped);
	}, from, ids, key, frozen);
}

function hitFeidaoFx(damage, player) {
	if (game.online || !damage?.player || !damage.card || damage.unreal || !(damage.num > 0) || knifeImpacts.has(damage)) return;
	const use = damage.getParent("useCard", true);
	const flight = use?.player === player ? knifeUses.get(use) : null;
	if (!flight && !player?.hasSkill("shuoye_izayoi_v_source")) return;
	const name = get.name(damage.card);
	if (name !== "sha" && name !== CARD_FD && !(flight && name === "shan")) return;
	const pid = flight?.seats.get(damage.player) ?? knifeSeatId(damage.player);
	if (pid == null) return;
	if (flight?.hits.has(pid)) return;
	knifeImpacts.add(damage);
	flight?.hits.add(pid);
	const key = flight?.key ?? String(damage.card.cardid ?? name);
	shjBroadcast(function (to, token, from) {
		window.izayoiFx?.hitKnife?.(to, token, from);
	}, pid, key, knifeSeatId(player));
}

// 本体在 changeHp 写入体力后、刷新血条前调用 checkUpdate。此时减伤、取消和护甲均已判定。
// 命中只发画面通知，不暂停、不等动画，也不把濒死或其他受伤技能算进飞行时间。
if (lib.hooks?.checkUpdate && !lib.hooks.checkUpdate.some(fn => fn.name === "shuoyeKnifeImpact")) {
	lib.hooks.checkUpdate.push(function shuoyeKnifeImpact(target) {
		const change = _status.event;
		if (game.online || _status.video || change?.name !== "changeHp" || change.player !== target) return;
		const damage = change.parent;
		if (damage?.name !== "damage" || damage.player !== target || !damage.source || !damage.card) return;
		if (!(change.num < 0 || change.hujia > 0)) return;
		try {
			hitFeidaoFx(damage, damage.source);
		} catch (e) {}
	});
}

// 未命中的刀逐把收走。使用原始目标列表，途中移除的目标也不会遗留悬刀。
function missFeidaoFx(use) {
	const flight = knifeUses.get(use);
	if (!flight || game.online) return;
	const ids = flight.ids.filter(id => !flight.hits.has(id));
	if (!ids.length) return;
	shjBroadcast(function (seats, token) {
		for (const id of seats) window.izayoiFx?.fadeKnife?.(id, token);
	}, ids, flight.key);
}

// 时停收尾只处理这一批声明的悬刀，不波及其他用牌和已经在播放的命中。
function clearFeidaoFxAll(records) {
	if (game.online) return;
	const tokens = records.map(row => knifeUses.get(row)?.key).filter(Boolean);
	if (tokens.length) shjBroadcast(function (keys) {
		window.izayoiFx?.clearKnives?.(keys);
	}, tokens);
}

// 按 playerid 找角色（主客端都能用；只在主机/本机结算里调用）
function findPlayerByID(pid) {
	if (pid == null) {
		return null;
	}
	const all = (game.players || []).concat(game.dead || []);
	for (const p of all) {
		if (p && p.playerid == pid) {
			return p;
		}
	}
	return null;
}

// ---------------------------------------------------------------- 时停「接管出牌阶段」
// 时停在自己出牌阶段发动时，阶段自己的 chooseToUse 选框还挂着；此时再另开一个框会和它抢操作
// （日志里会看到“时停里莫名其妙上了马”）。所以这种情况改成接管阶段那个框：
//   · 同名牌锁 → 换掉它的 filterCard（闭包安全，客机也算得出来，用 lib 上的广播值）
//   · 声明制 → 选牌不结算、只登记；收尾统一真正使用（本分支现已废弃，takeover 恒为 false）
//   · 结束     → 玩家取消 / 结束出牌阶段（chooseToUseAfter / phaseUseEnd）时收时停
const takeoverSession = {
	pid: null,
	// 单机时 player.playerid 可能是 undefined（getId 只在联机/换座时分配），
	// 所以另存一份对象引用，isTakeoverOf 用它兜底。
	player: null,
	group: null,
	queue: [],
	waiters: [],
	events: [],
	ended: false,
};

// 把一次「出牌阶段选框」的结果交给 opt1 的循环（有等待者就直接唤醒，否则排队）
function takeoverPush(value) {
	const waiter = takeoverSession.waiters.shift();
	if (waiter) {
		waiter(value);
	} else {
		takeoverSession.queue.push(value);
	}
}

// 阶段结束 / 被打断：唤醒所有等待者并返回 null（等同于取消）
function takeoverWake(value) {
	takeoverSession.ended = true;
	while (takeoverSession.waiters.length) {
		takeoverSession.waiters.shift()(value);
	}
}

function beginTakeoverSession(player) {
	takeoverSession.pid = player ? player.playerid : null;
	takeoverSession.player = player || null;
	takeoverSession.group = null;
	takeoverSession.queue.length = 0;
	takeoverSession.waiters.length = 0;
	takeoverSession.events.length = 0;
	takeoverSession.ended = false;
	// 同名牌锁要在客机上也算出来（filterCard 会在客机跑）
	shjBroadcast(function (pid) {
		try {
			if (!lib.shuoyeIzayoi) {
				lib.shuoyeIzayoi = {};
			}
			lib.shuoyeIzayoi.takeoverPid = pid;
			lib.shuoyeIzayoi.takeoverGroup = null;
		} catch (e) {}
	}, takeoverSession.pid);
}

function endTakeoverSession() {
	// 把改过的框恢复原样：否则时停结束后，还挂着的那张牌框会继续锁着同名牌，
	// 剩下的出牌阶段就用不出其它牌了（客机那边靠下面广播的 takeoverGroup = null 解锁）。
	for (const evt of takeoverSession.events) {
		try {
			if (!evt) {
				continue;
			}
			evt.filterCard = lib.filter.filterCard;
			delete evt.onresult;
			delete evt._shjPatched;
			delete evt.addCount;
			delete evt.prompt2;
		} catch (e) {}
	}
	takeoverSession.events.length = 0;
	takeoverSession.pid = null;
	takeoverSession.player = null;
	takeoverSession.group = null;
	takeoverSession.queue.length = 0;
	takeoverWake(null);
	takeoverSession.ended = false;
	try {
		game.check();
	} catch (e) {}
	shjBroadcast(function () {
		try {
			if (lib.shuoyeIzayoi) {
				lib.shuoyeIzayoi.takeoverPid = null;
				lib.shuoyeIzayoi.takeoverGroup = null;
				lib.shuoyeIzayoi.stopGroup = null;
			}
		} catch (e) {}
	});
}

function setTakeoverGroup(group) {
	takeoverSession.group = group || null;
	shjBroadcast(function (g) {
		try {
			if (!lib.shuoyeIzayoi) {
				lib.shuoyeIzayoi = {};
			}
			lib.shuoyeIzayoi.takeoverGroup = g || null;
		} catch (e) {}
	}, takeoverSession.group);
}

function isTakeoverOf(player) {
	if (!player) {
		return false;
	}
	// ！单机下 player.playerid 是 undefined（getId 只在联机/换座时分配），
	//   只比 pid 的话 shuoye_izayoi_tinghu 钩子在单机永远不触发 —— 摸牌阶段发动 ①
	//   就变成一个框都不出。所以对象引用也要认。
	if (takeoverSession.player && takeoverSession.player === player) {
		return true;
	}
	return takeoverSession.pid != null && takeoverSession.pid === player.playerid;
}

// 接管失效的哨兵：等不到「出牌阶段选框」时退回独立框，别把玩家卡死
const TAKEOVER_LOST = { lost: true };

// 时停期间把「出牌阶段」那个选框藏起来（只动 DOM，不动事件本身）：
// 目的：玩家只用时停自己的框（有取消），而原来那个事件留到时停结束后继续，
// 这样既不会两个框抢操作，也不会把出牌阶段提前取消掉。
const stopUi = { hidden: [] };

function hideStopPhaseDialog(player) {
	try {
		const self = lib.skill["shuoye_shijiancaokong"];
		const evt = self && typeof self.findPhaseChooseToUse === "function" ? self.findPhaseChooseToUse(player) : null;
		if (!evt || !evt.dialog || !evt.dialog.style) {
			// 主机上客机玩家的事件没有对话框，交给客机自己藏；这里也要广播一次
			if (evt) {
				try {
					shjBroadcast(shuoyeHidePhaseDialogLocal, true);
				} catch (e) {}
			}
			return false;
		}
		if (stopUi.hidden.some((item) => item.evt === evt)) {
			return true;
		}
		const endButton = evt.endButton || null;
		stopUi.hidden.push({
			evt,
			dialog: evt.dialog,
			display: evt.dialog.style.display || "",
			endButton,
			endDisplay: endButton && endButton.style ? endButton.style.display || "" : "",
		});
		evt.dialog.style.display = "none";
		// 「结束回合」也一起藏：否则时停期间点它会直接把整个出牌阶段收掉
		try {
			if (endButton && endButton.style) {
				endButton.style.display = "none";
			}
		} catch (e) {}
		// 联机：客机上那个框由本端自己藏（主机这边只有客机玩家的桩事件，没有对话框）
		// ！这里必须用 shjBroadcast：藏了却传不到客机 = 客机的出牌阶段框永远看不见（以为卡住）。
		try {
			shjBroadcast(shuoyeHidePhaseDialogLocal, true);
		} catch (e) {}
		return true;
	} catch (e) {
		return false;
	}
}

// 客机侧（以及主机本地）：把本端挂着的出牌阶段选框藏起来 / 放回去。
// 用 broadcastAll 下发，所以函数体只引用 _status / window，不碰任何闭包变量。
function shuoyeHidePhaseDialogLocal(hide) {
	try {
		if (!window._shjStopDialogs) {
			window._shjStopDialogs = [];
		}
		if (hide) {
			let evt = _status && _status.event;
			for (let i = 0; evt && i < 40; i++) {
				if (evt.name === "chooseToUse" && evt.type === "phase" && evt.dialog && evt.dialog.style) {
					evt.dialog.style.display = "none";
					try {
						if (evt.endButton && evt.endButton.style) {
							evt.endButton.style.display = "none";
						}
					} catch (e) {}
					window._shjStopDialogs.push(evt);
					break;
				}
				evt = evt.parent;
			}
		} else {
			for (const evt of window._shjStopDialogs) {
				try {
					if (evt.dialog && evt.dialog.style) {
						evt.dialog.style.display = "";
					}
					if (evt.endButton && evt.endButton.style) {
						evt.endButton.style.display = "";
					}
				} catch (e) {}
			}
			window._shjStopDialogs.length = 0;
		}
	} catch (e) {}
}

function restoreStopPhaseDialog() {
	// 客机：把之前藏起来的对话框放回去（列表存在 window 上，不依赖闭包）
	try {
		shjBroadcast(shuoyeHidePhaseDialogLocal, false);
	} catch (e) {}
	try {
		for (const item of stopUi.hidden) {
			try {
				if (item.dialog && item.dialog.style) {
					item.dialog.style.display = item.display || "";
				}
			} catch (e) {}
			try {
				if (item.endButton && item.endButton.style) {
					item.endButton.style.display = item.endDisplay || "";
				}
			} catch (e) {}
		}
	} catch (e) {}
	stopUi.hidden.length = 0;
}

// 接管模式下给一个固定的「结束时停」按钮：
// 出牌阶段那个框只有「结束回合」（fakeforce 会把取消挤掉），玩家看不到怎么收时停。
function createStopEndControl() {
	try {
		removeStopEndControl();
		ui.shuoyeIzayoiStopEnd = ui.create.control("结束时停", "stayleft", function () {
			removeStopEndControl();
			takeoverWake(null);
			takeoverSession.waiters.length = 0;
		});
	} catch (e) {}
}

function removeStopEndControl() {
	try {
		if (ui.shuoyeIzayoiStopEnd) {
			ui.shuoyeIzayoiStopEnd.close();
			delete ui.shuoyeIzayoiStopEnd;
		}
	} catch (e) {}
}

// 同名牌锁的「全局广播值」。
// ！必须用全局，不能只挂在 event.shjGroup 上：引擎判断手牌能不能点的时候是
//   event2.filterCard(card, player) 两参调用（game/check.js:119），event 是 undefined，
//   只靠事件字段的锁会失效（表现为：不同名的牌照样能点、用出去无效并消失）。
function setStopGroup(group) {
	try {
		shjBroadcast(function (g) {
			try {
				if (!lib.shuoyeIzayoi) {
					lib.shuoyeIzayoi = {};
				}
				lib.shuoyeIzayoi.stopGroup = g || null;
			} catch (e) {}
		}, group || null);
	} catch (e) {}
}

// 时停里的用牌过滤（接管阶段框与独立框共用）。客机会跑，所以只引用 lib 与参数：
//  1) 同名牌锁：优先用广播的 stopGroup（引擎两参调用时也能拿到），事件字段只当兜底；
//  2) 不因「本阶段已用次数」变灰：时停是「使用任意张同名牌」，【飞刀】本身 usable:1，
//     只要在出牌阶段已经出过一张，这里就会全部变灰 —— 就是玩家看到的“直接用不了牌了”。
function izayoiStopFilterCard(card, player, event) {
	try {
		// 已声明过的牌不能再选：声明制下牌仍留在手里（nouse 没有真的使用），
		// 不拦的话同一张牌可以被重复登记、收尾时被重复使用。
		if (card && card._shjDeclared) {
			return false;
		}
		const group =
			(lib.shuoyeIzayoi && (lib.shuoyeIzayoi.stopGroup || lib.shuoyeIzayoi.takeoverGroup)) ||
			(event && event.shjGroup) ||
			null;
		if (group) {
			// ！锁的真假要当场验：只有「手里还真的有可点的同名牌」时锁才成立。
			//   否则（上一轮残留的 stopGroup / 牌名算不出来）整个框会全灰，而 forced 框没有取消键
			//   → 玩家直接卡死（“没取消键也没法继续用同名牌”就是这么来的）。
			let match = false;
			try {
				match = lib.shuoyeIzayoi.nameInGroup(card, group);
			} catch (e) {
				match = true;
			}
			if (!match) {
				let hasUsable = false;
				try {
					hasUsable = player.getCards("h").some(function (current) {
						return lib.shuoyeIzayoi.nameInGroup(current, group) && lib.filter.filterCard(current, player, _status.event);
					});
				} catch (e) {
					hasUsable = false;
				}
				if (hasUsable) {
					return false;
				}
			}
		}
	} catch (e) {}
	try {
		if (lib.filter.filterCard(card, player, event)) {
			return true;
		}
	} catch (e) {
		return false;
	}
	// 只因「使用次数」被拦时放行：把这张牌名的 usable 临时当 Infinity 再判一次
	// （enabled / 目标等其它检查照旧），同步恢复，不会影响其它流程。
	try {
		const info = lib.card[get.name(card, player)];
		if (!info || typeof info.usable !== "number") {
			return false;
		}
		const raw = info.usable;
		try {
			info.usable = Infinity;
			return !!lib.filter.filterCard(card, player, event);
		} finally {
			info.usable = raw;
		}
	} catch (e) {
		return false;
	}
}

// 只在主机跑（useResult 里调用）：记同名牌分组 + 给引擎那次出牌挂跳过等待的参数
function izayoiTakeoverOnResult(result) {
	try {
		if (!result || !result.bool) {
			return;
		}
		const picked = result.card || (result.cards && result.cards[0]);
		if (picked && !takeoverSession.group) {
			setTakeoverGroup(lib.shuoyeIzayoi.groupName(picked, findPlayerByID(takeoverSession.pid)) || "");
		}
		result._apply_args = {
			nowuxie: true,
			directHit: (game.players || []).concat(game.dead || []),
			customArgs: { default: { directHit: true } },
		};
	} catch (e) {}
}

// 描述里用到的词条
const TIP_SHUNFA = (() => {
	try {
		return get.poptip("shuoye_izayoi_rule_shunfa");
	} catch (e) {
		return "瞬发技";
	}
})();
const TIP_FD = (() => {
	try {
		return get.poptip(CARD_FD);
	} catch (e) {
		return "【飞刀】";
	}
})();

// 【时间操控】三选一每一行左侧的小飞刀图标（纯字符串，随对话框数据下发给客机）
// 刀身近白+深色描边、刀柄深灰蓝：落在浅色对话框上对比度够，缩到 32px 也看得清
const KNIFE_ICON =
	'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
	'<rect x="1" y="9.6" width="7.4" height="4.8" rx="1.6" fill="#3a4653" stroke="#151c25" stroke-width="1.3"></rect>' +
	'<path d="M8.4 9.6H18.6L22.4 12l-3.8 2.4H8.4z" fill="#f8fbff" stroke="#151c25" stroke-width="1.3" stroke-linejoin="round"></path>' +
	'<path d="M10.2 10.9H17.6" stroke="#9fb4c9" stroke-width="0.9" stroke-linecap="round"></path>' +
	"</svg>";

const INFO_SHJ = `${TIP_SHUNFA}，每回合限一次，选择本轮未选择过一项：①使用任意张同名牌②令下一次出现的伤害+/-1③摸两张牌或移动场上一张牌。`;
const INFO_FD = `锁定技，你的【杀】【闪】均视为${TIP_FD}。`;
const INFO_FDCARD = `无距离限制的普通杀/闪，对一名角色使用后置于其武将牌上，其使用牌后需选择一项①弃置一张牌与武将牌上一张${TIP_FD}。②令你获得其武将牌上一张${TIP_FD}。`;

// ---------------------------------------------------------------- 技能
const skills = {
//#noname-kit-begin skill:shuoye_shijiancaokong
	shuoye_shijiancaokong: {
		// 技能页面的语音列表 = 全部时停相关语音；发动时只播前 5 句（见 logAudio）
		audio: [
			"ext:朔夜/audio/skill:5",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_option1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_timeend1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_dying1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_dmgup1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_stoplong1.mp3",
		],
		// 发动技能时（logSkill 会带 args）只从前 5 句里随机，不把一次性语音混进来
		// 发动时必定播一句 950 系列（shijiancaokong3/4/5 = 技能释放_950-1/2/3 的转码）
		logAudio(...args) {
			return [
				"ext:朔夜/audio/skill/shuoye_shijiancaokong3.mp3",
				"ext:朔夜/audio/skill/shuoye_shijiancaokong4.mp3",
				"ext:朔夜/audio/skill/shuoye_shijiancaokong5.mp3",
			];
		},
		nobracket: true,
		// 瞬发技：由 main/lixinfx.js 的按钮框架接管（与李信【希望】同一套按钮）
		shjShunfa: true,
		// 单独习得时间操控也要能结算选项②，不能依赖十六夜武将牌上的常驻辅助技。
		group: ["shuoye_shijiancaokong_ai", "shuoye_izayoi_dmgbuff"],
		init(player) {
			try {
				window.lsxFx && window.lsxFx.syncButtons && window.lsxFx.syncButtons();
			} catch (e) {}
		},
		// 本轮已用掉的分项（读 storage；客机拿到的是广播值）
		getUsed(player) {
			try {
				const round = typeof game.roundNumber === "number" ? game.roundNumber : 0;
				const st = player.storage && player.storage["shuoye_izayoi_round"];
				if (!st || st.round !== round || !Array.isArray(st.used)) {
					return [];
				}
				return st.used.slice(0);
			} catch (e) {
				return [];
			}
		},
		// 本回合是否已经发动过（每回合限一次）。
		// game.phaseNumber 在**每个回合开始时** +1（content.js:2910 / 4175，伴随“回合开始”提示），
		// 所以它天然就是全场的「回合序号」：自己的回合、别人的回合各算一个序号。
		usedThisTurn(player) {
			try {
				const turn = typeof game.phaseNumber === "number" ? game.phaseNumber : -1;
				const st = player.storage && player.storage["shuoye_izayoi_turn"];
				return !!(st && st.turn === turn);
			} catch (e) {
				return false;
			}
		},
		optionList(player) {
			const self = lib.skill["shuoye_shijiancaokong"];
			// ！每回合限一次：本回合已经发动过就不再给选项（按钮随之置灰）
			if (self && typeof self.usedThisTurn === "function" && self.usedThisTurn(player)) {
				return [];
			}
			const used = self && typeof self.getUsed === "function" ? self.getUsed(player) : [];
			const list = [];
			// ①在任何时点都提供（出牌阶段以内/以外都要能用）。
			// ！出牌阶段以外发动时，卡牌框会和引擎随后建的出牌阶段框抢输入，
			//   这里只保留“不会卡死”的兼容（安全阀 + 强制取消键），
			//   队列/status 事件的完整方案见 opt1 里的 takeover 分支。
			if (!used.includes("opt1") && player.countCards("h") > 0) {
				list.push({ key: "opt1", label: "①使用任意张同名牌" });
			}
			if (!used.includes("opt2")) {
				list.push({ key: "opt2", label: "②令下一次出现的伤害+1/-1" });
			}
			if (!used.includes("opt3")) {
				list.push({ key: "opt3", label: "③摸两张牌或移动场上一张牌" });
			}
			return list;
		},
		// 「现在不适合发动」：弃牌/选牌框还挂着的时候不许点。
		// 原因（本轮实机复现）：弃牌阶段点了「AI代选」后手牌已被预选、框还挂着，这时再发动瞬发技，
		// 两套选择流程会抢 _status.event；瞬发技结算完后弃牌框会被重开，而引擎那个「AI代选」
		// 控件（content.js:5339-5349）留在界面上，再点它就会在**别的事件**上无参调用 ai
		// （ai/basic.js:82）→ get.useful(undefined) 抛 Cannot read properties of undefined (reading '_modUseful')。
		shunfaBlocked(player) {
			try {
				const evt = _status.event;
				if (!evt || !evt.name) {
					return false;
				}
				// 没在等人类选择（动画/延迟/别人结算）就不挡
				if (!_status.paused && !_status.imchoosing) {
					return false;
				}
				if (typeof evt.isMine === "function" && !evt.isMine()) {
					return false;
				}
				// 只挡「选牌类」框；出牌阶段的用牌框（chooseToUse type=phase）不在内，它由事件链排队处理
				const blocked = [
					"chooseToDiscard",
					"chooseCard",
					"chooseToRespond",
					"choosePlayerCard",
					"chooseToGive",
					"chooseToCompare",
					"discardPlayerCard",
					"gainPlayerCard",
				];
				return blocked.includes(evt.name);
			} catch (e) {
				return false;
			}
		},
		clickableFilter(player) {
			try {
				if (!player || typeof player.isAlive !== "function" || !player.isAlive()) {
					return false;
				}
				// 游戏还没开始 / 已经结束：按钮直接置灰（真正的拦截在 main/lixinfx.js 的 shunfaClick）
				if (!_status.gameStarted || _status.over) {
					return false;
				}
				const self = lib.skill["shuoye_shijiancaokong"];
				if (!self || typeof self.optionList !== "function") {
					return false;
				}
				return self.optionList(player).length > 0;
			} catch (e) {
				return false;
			}
		},
		markUsed(player, key) {
			const self = lib.skill["shuoye_shijiancaokong"];
			const round = typeof game.roundNumber === "number" ? game.roundNumber : 0;
			const used = self && typeof self.getUsed === "function" ? self.getUsed(player) : [];
			if (!used.includes(key)) {
				used.push(key);
			}
			setFlag(player, "shuoye_izayoi_round", { round, used });
			// 每回合限一次：记下本回合的序号（game.phaseNumber，每回合开始 +1）
			try {
				const turn = typeof game.phaseNumber === "number" ? game.phaseNumber : -1;
				setFlag(player, "shuoye_izayoi_turn", { turn });
			} catch (e) {}
		},
		// ---- 演出：切时停立绘 + 全端放缩/色散/抖动 ----
		// key：本次选的是哪一项（只有选项①带全场变灰 + 透明背景 + BGM 替换）
		async playFx(player, key) {
			try {
				// 记下原来的皮肤（玩家可能在千幻里换了肤），结束时原样换回；
				// 同时清掉“特效已撤”标记（endFx 幂等靠它）
				player.__shjIzayoiPrevSkin = (player.skin && player.skin.name) || "shuoye_izayoi";
				delete player.__shjIzayoiFxDone;
				// 本次发动还没放过「时间再次流动」
				delete player.__shjIzayoiTimeEndVoice;
			} catch (e) {}
			// 本轮是不是首次时停（决定从屏幕左侧出现的入场动画）
			let first = false;
			try {
				const round = typeof game.roundNumber === "number" ? game.roundNumber : 0;
				const storageKey = "shuoye_izayoi_longround";
				if (!player.storage || player.storage[storageKey] !== round) {
					setFlag(player, storageKey, round);
					first = true;
				}
			} catch (e) {}
			try {
				player.changeSkin({ characterName: "shuoye_izayoi" }, "shuoye_izayoi_ting");
			} catch (e) {}
			try {
				shjBroadcast(function (pid, isFirst, isGrey) {
					try {
						if (window.izayoiFx && window.izayoiFx.timeStop) {
							window.izayoiFx.timeStop(pid, { duration: 1000, first: !!isFirst, grey: !!isGrey });
						}
					} catch (e) {}
				}, player.playerid, first, key === "opt1");
			} catch (e) {}
			await shjDelay(260);
		},
		// 撤掉时停的全部演出：BGM 恢复原版 + 黑白/时钟/光圈 + 立绘换回（幂等）。
		// ① 会在结算伤害之前先调它：先看到“时停结束”，再依次掉血。
		async endFx(player) {
			if (player && player.__shjIzayoiFxDone) {
				return;
			}
			try {
				if (player) {
					player.__shjIzayoiFxDone = true;
				}
			} catch (e) {}
			// BGM 恢复原版（没切过就什么也不做）
			lib.shuoyeIzayoi.stopStopBgm();
			try {
				shjBroadcast(function () {
					try {
						if (window.izayoiFx && window.izayoiFx.timeStopEnd) {
							window.izayoiFx.timeStopEnd();
						}
					} catch (e) {}
				});
			} catch (e) {}
			let back = "shuoye_izayoi";
			try {
				const prev = player.__shjIzayoiPrevSkin;
				const list = lib.characterSubstitute && lib.characterSubstitute["shuoye_izayoi"];
				if (typeof prev === "string" && prev !== "shuoye_izayoi_ting" && Array.isArray(list)) {
					for (const item of list) {
						if (item && item[0] === prev) {
							back = prev;
							break;
						}
					}
				}
			} catch (e) {}
			try {
				player.changeSkin({ characterName: "shuoye_izayoi" }, back);
			} catch (e) {}
			try {
				delete player.__shjIzayoiPrevSkin;
			} catch (e) {}
		},
		// 「时间再次流动」语音（shuoye_izayoi_v_timeend1）：每次发动只放一次。
		// ① 在「时停已撤、伤害还没落」的那一刻放（见 shuoyeIzayoiSettleContent）；
		// ②③ 没有伤害回放，就在 stopFx 这里放。
		playTimeEndVoice(player) {
			try {
				if (player && player.__shjIzayoiTimeEndVoice) {
					return;
				}
				if (player) {
					player.__shjIzayoiTimeEndVoice = true;
				}
			} catch (e) {}
			lib.shuoyeIzayoi.playVoice("v_timeend");
		},
		async stopFx(player) {
			// 结算完的收尾：补放时停结束语音（① 已提前放过就跳过）+ 给点展示时间
			// （特效/立绘/BGM 已在 endFx 里撤掉）
			lib.shuoyeIzayoi.stopStopBgm();
			try {
				lib.skill["shuoye_shijiancaokong"].playTimeEndVoice(player);
			} catch (e) {}
			await shjDelay(520);
			try {
				delete player.__shjIzayoiFxDone;
			} catch (e) {}
		},
		// ---- 结算入口（瞬发技按钮 / 人机自动发动共用）----
		async doAction(player) {
			const self = lib.skill["shuoye_shijiancaokong"];
			if (!player || !self) {
				return;
			}
			if (typeof player.isAlive === "function" && !player.isAlive()) {
				return;
			}
			if (!self.clickableFilter(player)) {
				return;
			}
			const list = self.optionList(player);
			if (!list.length) {
				return;
			}
			let pick = list[0];
			if (list.length > 1) {
				let links = null;
				// 三选项语音（与「飞刀当闪用」共用一句）
				lib.shuoyeIzayoi.playVoice("v_option");
				try {
					// 三选一：竖排满宽按钮（标签自带样式；createDialog 是纯数据，
					// 客机靠 event.send() 重建同一份对话，所以不能用本地 dialog 实例）
					// 每一行：左边一枚小飞刀（只有“被选中”的那一行才会显示，见 CSS）+ 选项文字
					const rows = list.map(function (item) {
						return [
							item.key,
							'<div class="popup text textbutton shj-izayoi-optrow">' +
								'<span class="shj-izayoi-knife">' + KNIFE_ICON + "</span>" +
								'<span class="shj-izayoi-optlabel">' + item.label + "</span>" +
								"</div>",
						];
					});
					const res = await player
						.chooseButton(["时间操控：选择一项执行", [rows, "textbutton"]], true)
						.set("ai", function (button) {
							const key = button && button.link;
							const p = get.player();
							if (!p) {
								return 1 + Math.random();
							}
							let score = 0;
							if (key === "opt1") {
								const groups = {};
								try {
									for (const card of p.getCards("h")) {
										const name = get.name(card, p);
										groups[name] = (groups[name] || 0) + 1;
									}
								} catch (e) {}
								let num = 0;
								for (const name in groups) {
									if (name === "sha" || name === "shuoye_feidao_card" || groups[name] >= 2) {
										num = Math.max(num, groups[name]);
									}
								}
								score = num >= 2 ? 11 : -6;
							} else if (key === "opt2") {
								score = 5;
							} else if (key === "opt3") {
								score = 18;
							}
							return score;
						})
						.forResult();
					if (res && res.bool && res.links && res.links.length) {
						links = res.links[0];
					}
				} catch (e) {
					return;
				}
				const found = list.find(function (item) {
					return item.key === links;
				});
				// ！没选出来（玩家取消 / 联机结果没回来）就当作没发动，直接返回：
				//   之前这里会退回 list[0]，把「第一个还没用的选项」直接记成已用——
				//   用过 ①③、中间取消一次，② 就被悄悄标记掉，按钮变暗再也点不了。
				if (!found) {
					return;
				}
				pick = found;
			}
			self.markUsed(player, pick.key);
			try {
				// 带 args：走 logAudio，只从 5 句发动语音里随机（技能介绍页面仍列出全部语音）
				player.logSkill("shuoye_shijiancaokong", undefined, undefined, undefined, ["log"]);
			} catch (e) {}
			// ！必须在演出之前就把声明窗口就位：
			//   演出要 ~300ms，这段时间玩家（或流程）仍可从出牌阶段的框出牌；
			//   晚设的话那一次出牌会被计入使用次数——【飞刀】usable:1，计一次之后
			//   手里所有杀/闪就全灰了（“直接用不了牌了”）。
			if (pick.key === "opt1") {
				try {
					self.beginStopWindow(player);
				} catch (e) {}
				// 「时停语音」：从 1/2 里随机一句，与 logAudio 选中的 950 系列同时播放
				try {
					playShijianVoice();
				} catch (e) {}
			}
			await self.playFx(player, pick.key);
			try {
				if (typeof self[pick.key] === "function") {
					await self[pick.key](player);
				}
			} catch (e) {
				console.error("[朔夜]【时间操控】结算失败", e);
			}
			// ②③ 在这里收特效；① 已经在结算前自己收过了（endFx 幂等）
			try {
				await self.endFx(player);
			} catch (e) {}
			await self.stopFx(player);
		},
		// ---- ① 使用任意张同名牌 ----
		async opt1(player) {
			const self = lib.skill["shuoye_shijiancaokong"];
			// ！同一时间只允许一场时停：两场叠在一起会让回放记录串味（上一轮的伤害被下一轮再回放一次）
			if (_status.shuoyeIzayoiSession) {
				try {
					game.log(player, "的【时间操控】①正在结算，忽略这次发动");
				} catch (e) {}
				return;
			}
			_status.shuoyeIzayoiSession = (player && player.playerid != null ? player.playerid : true);
			// 选了①就是时停开始：立即换 BGM（stopFx 时恢复原版）
			lib.shuoyeIzayoi.startStopBgm();
			// 牌名分组在“用出去之前”记下来（用完后牌离开手牌，mod 的改名就取不到了）
			let groupName = "";
			// 声明窗口：数组里存的是「牌 + 目标」（声明制），收尾时按顺序真正使用。
			// 由 beginStopWindow 在演出之前就置好，这里兜底确保存在；
			// 不再依赖点击流程里临时 addSkill。
			if (!Array.isArray(_status.shuoyeIzayoiStop)) {
				_status.shuoyeIzayoiStop = [];
			}
			// 本次时停还没锁定分组：先把全局同名牌锁清干净（上一轮残留会让牌全灰）
			setStopGroup(null);
			// 把当前挂着的「出牌阶段」选框藏起来：事件本身不动，留到时停结束之后再继续。
			// 这样只会看到时停自己的框（带取消），也不会两个框抢操作。
			// doAction 已经在演出之前调过一次，这里是兜底；返回 true = 现在就在出牌阶段。
			const inPhase = hideStopPhaseDialog(player);
			// 是不是「自己的回合、但还不在出牌阶段」（准备/判定/摸牌阶段）
			const myTurn = (function () {
				try {
					return _status.currentPhase === player;
				} catch (e) {}
				return false;
			})();
			// ！只有「自己的回合 + 出牌阶段还没开始」不能自己另开卡牌框：引擎马上会推进到
			//   出牌阶段并建自己的框，两个框会抢输入——阶段框一出来就抢走 _status.event
			//   （我们这边变成要点两次），玩家在时停框里点取消还会打到出牌阶段上
			//   （出牌阶段直接被跳掉）。
			//   改用已有的「接管」：出牌阶段一开始，shuoye_izayoi_tinghu 钩子就会把玩家
			//   自己那个阶段框改成时停框（同名牌锁 + 不可响应），全程只有一个框。
			//   其他情况（已经在出牌阶段 / 出牌阶段已过 / 别人回合）仍用自己的框。
			// ！不再用 earlyPhase 做闸门：它靠往上走 parent 链找 phaseDraw，瞬发技从按钮点击里
			//   直接跑（不在事件链上）时这条链不一定能走到阶段事件，结果 takeover 永远是 false、
			//   代码又回到“自己开框”的老路（点两次 + 出牌阶段被跳）。
			//   自己的回合、且当前没有出牌阶段的框 = 出牌阶段还没到 → 直接接管。
			// ！不再走接管分支：shunfaQueue 之后 doAction 跑在自立事件 shj_shunfa_exec 里，
			//   而这个事件排在引擎当前事件队列中，引擎的 waitNext 会 await 它 —— 也就是
			//   我们自己的框还开着的时候，阶段机本来就推进不下去（以前会推进，是因为
			//   doAction 就地跑、事件挂到了别人的队列）。所以这里统一走自己的框；
			//   接管那条路反而只能点「结束时停」、出不了牌。
			//   （takeover 分支暂留不删，确认稳定后一并清掉）
			const takeover = false;
			if (takeover) {
				beginTakeoverSession(player);
				createStopEndControl();
			}
			try {
				// ！① = 声明制：时停里只做「选牌 → 指定目标」，牌本身不结算（nouse），
				//   所以期间谁都拿不到响应框；全部登记好，时停结束之后再逐张真正使用。
				// 第一张随便选；选定后只能选同名牌；点取消就结束时停；同名牌用完也自动结束。
				for (let step = 0; !takeover && step < 30; step++) {
					if (typeof player.isAlive === "function" && !player.isAlive()) {
						break;
					}
					if (groupName) {
						// 已声明的牌不算「还能选」，同名牌全声明完就自动收尾
						const remain = player.getCards("h").filter(function (card) {
							return !card._shjDeclared && lib.shuoyeIzayoi.nameInGroup(card, groupName);
						});
						if (!remain.length) {
							break;
						}
					}
					let result = null;
					try {
						// 第一步：选牌。
						// ！nouse = true → 引擎只交出选择结果，**不使用**这张牌
						//   （library/element/content.js:4809：`event.result.bool && !game.online && !event.nouse` 才会 useResult），
						//   所以时停期间没有任何牌在结算，对方也就拿不到响应框。
						const next = player.chooseToUse();
						next.set("addCount", false); // 同名牌不限张数，也不计入使用次数
						// 一定要有取消键：被同名牌锁全灰时，取消是玩家唯一的出口
						next.set("forced", false);
						next.set("fakeforce", false);
						next.set("nouse", true);
						next.set("prompt", "###时间操控###选择要使用的牌");
						next.set("prompt2", groupName ? "只能选同名牌；结束后统一结算，取消则结束时停" : "结束后统一结算，取消则结束时停");
						// 同名牌锁 + 不按「本阶段已用次数」变灰（详见 izayoiStopFilterCard）
						next.set("shjGroup", groupName || null);
						next.set("filterCard", izayoiStopFilterCard);
						// ！不再挂 onresult：声明制下引擎根本不会 useResult（nouse），
						//   【飞刀】牌名与节奏参数都改到收尾真正使用那张牌时处理（pushStopRecord / 结算）。
						// ！不要再把这个框「自立」（next.parent = null）：
						//   doAction 现在跑在排队事件 shj_shunfa_exec 里，本身就在事件链上，正常挂到父事件即可，
						//   引擎的 waitNext 会 await 它（流程就停在这里等玩家选牌）。
						//   把 parent 置空反而会弄坏联机：event.send() 里要 get.stringifiedResult(this.parent)
						//   带给客机，parent 为空时客机收不到这次用牌框 —— 表现就是「时停里牌全点不了，只能点取消」。
						await next;
						result = next.result || null;
					} catch (e) {
						break;
					}
					if (!result || !result.bool || !result.cards || !result.cards.length) {
						break;
					}
					// 目标：用牌框里已经选过的直接用（result.targets）；
					// 只有引擎没给目标时，才按这张牌自己的口径补问一次（无目标牌自动跳过）。
					// 取消目标 = 结束这次时停，已登记的照常结算。
					let targets = [];
					try {
						targets = await self.pickStopTargets(player, result);
					} catch (e) {
						targets = null;
					}
					if (targets === null) {
						break;
					}
					// 第一张牌决定本次时停的分组（之后只能选同名牌）
					if (!groupName) {
						groupName = lib.shuoyeIzayoi.groupName(result.cards[0], player) || "";
						setStopGroup(groupName);
					}
					// 登记这次「牌 + 目标」：收尾时按登记顺序真正使用
					await self.pushStopRecord(player, result, targets, groupName);
					continue;
				}
				// 接管模式（不在出牌阶段发动）：等玩家在自己出牌阶段的框里出牌。
				// 那张框已经被 shuoye_izayoi_tinghu 钩子换成时停框（同名牌锁 + 不可响应），
				// 可以连着出同名牌；点底部「结束时停」/ 出牌阶段结束 / 一直没有框 → 收尾。
				if (takeover) {
					let idle = 0;
					// 15s 内还没拿到出牌阶段的框（被跳过等）就收尾，不至于让玩家干等
					while (idle < 10) {
						if (typeof player.isAlive === "function" && !player.isAlive()) {
							break;
						}
						let res = null;
						try {
							res = await self.waitPhaseUse(player);
						} catch (e) {
							console.error("[朔夜]【时间操控】接管出牌阶段失败", e);
							break;
						}
						// 框还没出来（还没轮到出牌阶段）：继续等，1.5s 一次
						if (res === TAKEOVER_LOST) {
							idle++;
							continue;
						}
						// 点「结束时停」/ 出牌阶段结束 / 超时
						if (res == null) {
							break;
						}
						idle = 0;
						const used = (res.cards && res.cards[0]) || res.card || null;
						if (!groupName) {
							groupName = lib.shuoyeIzayoi.groupName(used, player) || takeoverSession.group || "";
							if (groupName) {
								setStopGroup(groupName);
							}
						}
						// 同名牌用完了就自动收时停
						if (groupName) {
							const remain = player.getCards("h").filter(function (current) {
								return lib.shuoyeIzayoi.nameInGroup(current, groupName);
							});
							if (!remain.length) {
								break;
							}
						}
					}
				}
			} finally {
				removeStopEndControl();
				// 接管：把改过的阶段框还原（不解就会继续锁着同名牌，剩下的出牌阶段用不了其它牌）
				try {
					endTakeoverSession();
				} catch (e) {}
				// 时停结束：先解掉全局同名牌锁（否则之后所有手牌都会被锁灰），
				// 再把之前藏起来的出牌阶段选框放回去，玩家继续自己的出牌阶段
				setStopGroup(null);
				restoreStopPhaseDialog();
				// ！收尾必须跑在「自己启动」的独立事件里：
				//   瞬发技是从按钮点击里直接跑的，不在事件链上，所以这里 new 出来的
				//   player.damage 默认会挂到主链「正在等待」的那个事件上，
				//   于是伤害要等玩家下一次操作才落地（即“点取消还要等下一个事件”）。
				//   放进 settle 后，伤害是这个事件的子事件，会在它自己的队列里立即结算。
				try {
					const settle = game.createEvent("shuoye_izayoi_settle", false);
					settle.player = player;
					settle.setContent(self.shuoyeIzayoiSettleContent);
					await settle.start();
				} catch (e) {
					// ！收尾自己出错也必须把窗口关掉：窗口残留会让咲夜之后造成的伤害全部被吞，
					//   记录一直攒着，下一次发动时一次性回放（联机「用两次瞬发技猝死」的根因）。
					try {
						delete _status.shuoyeIzayoiSession;
						self.clearStaleStopWindow("settle-error");
					} catch (e2) {}
				} finally {
					delete _status.shuoyeIzayoiSession;
					// 幂等保底：正常收尾已经关掉窗口时这里是空操作
					try {
						self.clearStaleStopWindow("finally");
					} catch (e) {}
				}
			}
		},
		// 时停收尾（作为上面那个独立事件的内容执行）：先撤特效、再取快照、最后依次结算。
		async shuoyeIzayoiSettleContent(event, trigger, playerX) {
			const self = lib.skill["shuoye_shijiancaokong"];
			const player = playerX || event.player;
			// ！收尾只跑一次：重复进入（异常重排、事件被打断后重跑）会把同一批记录再回放一遍
			try {
				if (player && player.__shjIzayoiSettled) {
					return;
				}
				if (player) {
					player.__shjIzayoiSettled = true;
				}
			} catch (e) {}
			// 【先撤特效、再结算】：黑白/时钟/光圈、立绘换回、BGM 恢复原曲都先做完，
			// 让玩家看到“时停结束”之后再依次落伤害（endFx 幂等）。
			try {
				await self.endFx(player);
			} catch (e) {}
			// 「时间再次流动」语音：就在时停撤掉、伤害还没开始的这一瞬放
			try {
				self.playTimeEndVoice(player);
			} catch (e) {}
			try {
				await shjDelay(160);
			} catch (e) {}
			// 取快照并立即关窗口（声明制：快照里是「牌 + 目标」）
			const list = Array.isArray(_status.shuoyeIzayoiStop) ? _status.shuoyeIzayoiStop.slice(0) : [];
			delete _status.shuoyeIzayoiStop;
			delete _status.shuoyeIzayoiStopOwner;
			try {
				self.setStopOpen(false);
			} catch (e) {}
			let playedDying = false;
			// 时停结算窗口：【造成伤害】语音在这段窗口里只放一句（平时每次伤害都放）
			_status.shuoyeIzayoiReplay = true;
			_status.shuoyeIzayoiReplayPlayed = false;
			// 标记「这次使用来自时停收尾」：飞刀在声明时已经抛过，这里不再重复抛
			_status.shuoyeIzayoiSettleUse = true;
			try {
				for (const record of list) {
					try {
						// 咲夜在声明后阵亡（极少见）：不再替她结算这些牌，直接跳过（后面的兜底会弃置）
						if (typeof player.isAlive === "function" && !player.isAlive()) {
							continue;
						}
						if (!record || !record.cards || !record.cards.length) {
							continue;
						}
						const targets = (record.targets || []).filter(function (cur) {
							if (!cur) {
								return false;
							}
							if (typeof cur.isAlive === "function" && !cur.isAlive()) {
								return false;
							}
							if (typeof cur.isIn === "function" && !cur.isIn()) {
								return false;
							}
							return true;
						});
						// 声明时有目标、但结算前全都不在了 → 这条跳过
						if ((record.targets || []).length && !targets.length) {
							continue;
						}
						// 逐张真正使用：响应（闪/无懈）、结算、伤害都在这一刻正常进行
						// ！没有目标时不要传空数组：get.itemtype([]) 也是 "cards"，会被当成「用 0 张牌」；
						//   不传 targets 时引擎会按牌自己的口径（如万箭齐发的「所有其他角色」）自己算。
						const useArgs = [record.card, record.cards];
						if (targets.length) {
							useArgs.push(targets);
						}
						const next = player.useCard.apply(player, useArgs);
						if (next && knifeUses.has(record)) knifeUses.set(next, knifeUses.get(record));
						if (next && typeof next.set === "function") {
							next.set("addCount", false);
						}
						await next;
						// 时停结算把人打进滨死：一句专属语音（每次发动只放一次）
						if (!playedDying) {
							for (const target of targets) {
								const dead = typeof target.isAlive === "function" && !target.isAlive();
								if (dead || (typeof target.hp === "number" && target.hp <= 0)) {
									playedDying = true;
									lib.shuoyeIzayoi.playVoice("v_dying");
									break;
								}
							}
						}
					} catch (e) {
						console.error("[朔夜]【时间操控】依次结算失败", e);
					}
				}
			} finally {
				delete _status.shuoyeIzayoiReplay;
				delete _status.shuoyeIzayoiReplayPlayed;
				delete _status.shuoyeIzayoiSettleUse;
				// 收尾结束：还没命中的飞刀一律淡出
				try {
					clearFeidaoFxAll(list);
				} catch (e) {}
				// 清掉「已声明」标记；没来得及结算的牌（目标全没了 / 出错）也要从处理区送进弃牌堆，
				// 否则会一直挂在处理区（position "o"）里。
				try {
					const leftovers = [];
					for (const record of list) {
						for (const current of (record && record.cards) || []) {
							try {
								delete current._shjDeclared;
							} catch (e) {}
							try {
								if (get.position(current) === "o") {
									leftovers.push(current);
								}
							} catch (e) {}
						}
					}
					if (leftovers.length) {
						await game.cardsDiscard(leftovers);
					}
				} catch (e) {}
			}
		},
		// 找到玩家当前挂着的「出牌阶段」选牌框（没有就返回 null）
		findPhaseChooseToUse(player) {
			try {
				const self = lib.skill["shuoye_shijiancaokong"];
				const match = function (evt) {
					return !!(evt && evt.name === "chooseToUse" && evt.type === "phase" && evt.player === player && !evt.finished);
				};
				// 挂着的框可能就在当前事件链上（往上找），也可能是 phaseUse 的子事件（往下找排队里的）
				let evt = typeof get.event === "function" ? get.event() : null;
				for (let i = 0; evt && i < 30; i++) {
					if (match(evt)) {
						return evt;
					}
					for (const list of [evt.next, evt.after]) {
						if (Array.isArray(list)) {
							for (const child of list) {
								if (match(child)) {
									return child;
								}
							}
						}
					}
					evt = evt.parent;
				}
			} catch (e) {}
			return null;
		},
		// 声明阶段的第二步：按这张牌自己的口径选目标。
		// 返回 targets 数组；不需要目标返回 []；玩家取消返回 null（调用方据此结束时停）。
		async pickStopTargets(player, result) {
			try {
				// ！引擎的用牌框里已经选过目标了（ui.selected.targets → result.targets），
				//   直接用，不要再让玩家选一遍。
				if (result && result.targets && result.targets.length) {
					return result.targets.slice(0);
				}
				const picked = (result && (result.card || (result.cards && result.cards[0]))) || null;
				if (!picked) {
					return null;
				}
				const info = get.info(picked) || {};
				if (info.notarget) {
					return [];
				}
				const range = get.select(lib.filter.selectTarget(picked, player));
				if (!range || !(range[1] > 0)) {
					return [];
				}
				const pickTarget = player.chooseTarget();
				pickTarget.set("_get_card", picked);
				// 与引擎 useCard 的目标选择口径一致（library/element/content.js:2308-2334）
				pickTarget.set("filterTarget", function (card2, player2, target) {
					return lib.filter.targetInRange(card2, player2, target) && lib.filter.targetEnabledx(card2, player2, target);
				});
				pickTarget.set("selectTarget", lib.filter.selectTarget);
				pickTarget.set("ai", get.effect_use);
				pickTarget.set("prompt", "选择" + get.translation(picked) + "的目标");
				await pickTarget;
				const chosen = pickTarget.result || null;
				if (!chosen || !chosen.bool || !chosen.targets || !chosen.targets.length) {
					return null;
				}
				return chosen.targets.slice(0);
			} catch (e) {
				return null;
			}
		},
		// 登记一条「声明」：牌 + 目标；收尾时按顺序真正使用
		async pushStopRecord(player, result, targets, groupName) {
			try {
				if (!Array.isArray(_status.shuoyeIzayoiStop)) {
					_status.shuoyeIzayoiStop = [];
				}
				const cards = (result.cards || []).slice(0);
				if (!cards.length) {
					return;
				}
				let card = result.card || cards[0];
				// 保住【飞刀】口径：杀/闪在时停里以「飞刀」这个牌名结算
				try {
					const group = groupName || lib.shuoyeIzayoi.groupName(cards[0], player) || "";
					if (group && group !== (card && card.name)) {
						card = get.autoViewAs(
							{
								name: group,
								suit: get.suit(cards[0]),
								number: get.number(cards[0]),
								nature: get.nature(cards[0]),
							},
							cards
						);
					}
				} catch (e) {}
				// 标记为已声明：同名牌锁与收尾都靠它区分「已登记 / 还能选」
				for (const current of cards) {
					try {
						current._shjDeclared = true;
					} catch (e) {}
				}
				const declaration = { cards, card, targets: (targets || []).slice(0) };
				_status.shuoyeIzayoiStop.push(declaration);
				// 让牌「已经用出去」：移进处理区（position "o"）离开手牌；
				// 真正的结算留到收尾（收尾那次 useCard 结束后引擎自己会把它送进弃牌堆）。
				// ！用 player.lose(..., ui.ordering)，不要用 game.cardsGotoOrdering：
				//   后者只是把节点搬到处理区（content.js:2612-2613 card.fix + appendChild），
				//   手牌容器不重排，会在手里留下空位，直到结算才合拢；
				//   lose 走正常的「失去牌→进入某区域」流程，手牌立刻合拢，也正常触发失去牌的时机。
				try {
					await player.lose(cards, ui.ordering);
				} catch (e) {}
				try {
					game.log(player, "在时停中指定了", get.translation(card), "的目标");
				} catch (e) {}
				// 音效与飞刀都放在「声明」这一刻（= 玩家用牌的时候）；
				// 收尾那次真正的 useCard 由 shuoye_feidao_voice 跳过，不重复。
				try {
					if (get.name(card) === "shuoye_feidao_card") {
						lib.shuoyeIzayoi.playFeidaoVoice();
						throwFeidaoFx(player, targets || [], declaration, true);
					}
				} catch (e) {}
			} catch (e) {}
		},
		// 时停一开始就把「声明窗口」就位（演出之前！）
		beginStopWindow(player) {
			const self = lib.skill["shuoye_shijiancaokong"];
			// ！有正在跑的时停时不要动窗口（第二场发动由 opt1 自己拒绝），
			//   否则会把这个未跑完的窗口覆盖掉，记录全丢。
			if (!_status.shuoyeIzayoiSession) {
				self.clearStaleStopWindow("begin");
				_status.shuoyeIzayoiStop = [];
				_status.shuoyeIzayoiStopOwner = player && player.playerid != null ? player.playerid : null;
				self.setStopOpen(true);
				try {
					delete player.__shjIzayoiSettled;
				} catch (e) {}
			}
			// 顺手把出牌阶段的选框藏起来：演出那 ~300ms 里也点不到它，
			// 不会再出现“时停里从出牌阶段框飞了一刀”的情况（那一刀会被闪、还会计入次数）。
			return hideStopPhaseDialog(player);
		},
		// 清掉「残留」的时停窗口：残留 = 咲夜造成的伤害被永久吞掉、记录越攒越多，
		// 下一次收尾时把上一轮的伤害一起回放（联机上表现为「用两次瞬发技角色猝死」）。
		// 有正在跑的时停时一律不动（返回 false）。
		clearStaleStopWindow(from) {
			if (_status.shuoyeIzayoiSession) {
				return false;
			}
			const stale = Array.isArray(_status.shuoyeIzayoiStop);
			const staleList = stale ? _status.shuoyeIzayoiStop.slice(0) : [];
			const count = staleList.length;
			delete _status.shuoyeIzayoiStop;
			delete _status.shuoyeIzayoiStopOwner;
			delete _status.shuoyeIzayoiReplay;
			delete _status.shuoyeIzayoiReplayPlayed;
			if (stale) {
				clearFeidaoFxAll(staleList);
				try {
					lib.skill["shuoye_shijiancaokong"].setStopOpen(false);
				} catch (e) {}
				try {
					game.log("清除了残留的时停声明窗口（" + (from || "") + "），丢弃 " + count + " 条未结算的声明");
				} catch (e) {}
				// 声明的牌可能还挂在处理区（position "o"）：清标记并送进弃牌堆
				try {
					const leftovers = [];
					for (const record of staleList) {
						for (const current of (record && record.cards) || []) {
							try {
								delete current._shjDeclared;
							} catch (e) {}
							try {
								if (get.position(current) === "o") {
									leftovers.push(current);
								}
							} catch (e) {}
						}
					}
					if (leftovers.length) {
						game.cardsDiscard(leftovers);
					}
				} catch (e) {}
			}
			return stale;
		},
		// 时停窗口开关的全端口径（客机 UI / 客机的 filterCard 可读；权威结算仍看 _status）
		setStopOpen(open) {
			shjBroadcast(function (value) {
				try {
					if (!lib.shuoyeIzayoi) {
						lib.shuoyeIzayoi = {};
					}
					lib.shuoyeIzayoi.stopOpen = !!value;
				} catch (e) {}
			}, !!open);
		},
		// 给一个出牌阶段的 chooseToUse 打上时停补丁（本机立即生效；客机上新一轮框由钩子补）
		patchPhaseEvent(evt) {
			try {
				if (!evt || evt._shjPatched) {
					return;
				}
				evt._shjPatched = true;
				if (Array.isArray(takeoverSession.events) && !takeoverSession.events.includes(evt)) {
					takeoverSession.events.push(evt);
				}
				evt.set("filterCard", izayoiStopFilterCard);
				evt.set("addCount", false);
				// 只供主机 useResult 调用，不让子选择框的父事件快照携带本地会话闭包。
				Object.defineProperty(evt, "onresult", {
					value: izayoiTakeoverOnResult, configurable: true, writable: true, enumerable: false,
				});
				evt.set("prompt2", "时间操控：只能使用同名牌，取消则结束时停");
			} catch (e) {}
		},
		// 接管模式：等玩家在出牌阶段自己的框里出一次牌（或取消）
		async waitPhaseUse(player) {
			const self = lib.skill["shuoye_shijiancaokong"];
			if (takeoverSession.ended) {
				return null;
			}
			if (takeoverSession.queue.length) {
				return takeoverSession.queue.shift() || null;
			}
			const evt = self.findPhaseChooseToUse(player);
			const wait = new Promise(function (resolve) {
				takeoverSession.waiters.push(resolve);
			});
			// 兜底：钩子一直不回来（出牌阶段被打断等）→ 最多等 3 分钟就收时停
			const cap = shjDelay(180000).then(function () {
				return null;
			});
			if (evt) {
				self.patchPhaseEvent(evt);
				return await Promise.race([wait, cap]);
			}
			// 当前没有挂着的阶段框：再等 1.5 秒，还没有就判定接管失效（退回独立框，保证能操作）
			const lost = shjDelay(1500).then(function () {
				return TAKEOVER_LOST;
			});
			return await Promise.race([wait, lost, cap]);
		},
		// ---- ② 令下一次出现的伤害 +1/-1 ----
		async opt2(player) {
			// 用与三选一同一套「竖排满宽行」选项框（chooseControl 会另开一个对话框 + 底部控制栏，
			// 在部分 UI 里会被对话框盖住/点不到，表现就是“卡住”）
			const key = await lib.shuoyeIzayoi.chooseRow(
				player,
				"时间操控：令下一次出现的伤害变化",
				[
					{ key: "+1", label: "令下一次出现的伤害+1" },
					{ key: "-1", label: "令下一次出现的伤害-1" },
				],
				function (button) {
					const p = get.player();
					if (!p) {
						return 1 + Math.random();
					}
					const wantMinus = button && button.link === "-1";
					// 自己血少时减伤，否则加伤
					if (p.hp <= 2) {
						return wantMinus ? 2 : 0;
					}
					return wantMinus ? 0 : 2;
				}
			);
			const mod = key === "-1" ? -1 : 1;
			// shuoye_izayoi_dmgbuff 本来就常驻在技能表里（没标记时 filter 直接 false），
			// 不用再 addSkill —— addSkill 遇到已有技能会直接 return（player.js:10926），是空操作。
			setFlag(player, "shuoye_izayoi_dmgmod", mod);
			// 标记显示本次的 ±1（标记的 storage 用它），并把标记挂出来
			setFlag(player, "shuoye_izayoi_dmgbuff", mod);
			try {
				player.markSkill("shuoye_izayoi_dmgbuff");
			} catch (e) {}
			try {
				// 弹字要广播：主机上对客机玩家 popup 只有主机看得到
				// ！只传 playerid：player 对象序列化下发后取不到 popup
				shjBroadcast(function (pid, positive) {
					try {
						let target = null;
						if (lib.playerOL && lib.playerOL[pid]) {
							target = lib.playerOL[pid];
						} else {
							const all = (game.players || []).concat(game.dead || []);
							for (const p of all) {
								if (p && String(p.playerid) === String(pid)) {
									target = p;
									break;
								}
							}
						}
						if (target && typeof target.popup === "function") {
							target.popup(positive ? "伤害+1" : "伤害-1");
						}
					} catch (e) {}
				}, player.playerid, mod > 0);
			} catch (e) {}
			try {
				game.log(player, "令下一次出现的伤害", mod > 0 ? "+1" : "-1");
			} catch (e) {}
		},
		// ---- ③ 摸两张牌或移动场上一张牌 ----
		async opt3(player) {
			let canMove = false;
			try {
				canMove = !!player.canMoveCard();
			} catch (e) {
				canMove = false;
			}
			let pick = "draw";
			if (canMove) {
				const key = await lib.shuoyeIzayoi.chooseRow(
					player,
					"时间操控：选择一项",
					[
						{ key: "draw", label: "摸两张牌" },
						{ key: "move", label: "移动场上一张牌" },
					],
					function (button) {
						const p = get.player();
						if (!p) {
							return 1 + Math.random();
						}
						let good = false;
						try {
							good = game.hasPlayer(function (current) {
								return current !== p && get.attitude(p, current) < 0 && current.countCards("e") > 0;
							});
						} catch (e) {}
						const wantMove = button && button.link === "move";
						if (!good) {
							return wantMove ? 0 : 2;
						}
						return wantMove ? 1 : 2;
					}
				);
				if (key === "move") {
					pick = "move";
				}
			}
			if (pick === "move") {
				try {
					await player.moveCard();
				} catch (e) {
					console.error("[朔夜]【时间操控】移动场上的一张牌失败", e);
				}
			} else {
				try {
					await player.draw(2);
				} catch (e) {}
			}
		},
	},
//#noname-kit-end skill:shuoye_shijiancaokong
	//【时间操控】人机自动发动（照【希望（人机自动发动）】的做法）
//#noname-kit-begin skill:shuoye_shijiancaokong_ai
	shuoye_shijiancaokong_ai: {
		charlotte: true,
		nopop: true,
		popup: false,
		silent: true,
		trigger: { player: "phaseUseBegin" },
		filter(event, player) {
			try {
				if (!player.hasSkill("shuoye_shijiancaokong")) {
					return false;
				}
				// 联机时这段在主机跑：有 ws 的都是真人客户端；本机真人 isUnderControl(true) 为真
				if (player.ws || player.isUnderControl(true)) {
					return false;
				}
				const self = lib.skill["shuoye_shijiancaokong"];
				return !!(self && typeof self.clickableFilter === "function" && self.clickableFilter(player));
			} catch (e) {
				return false;
			}
		},
		async content(event, trigger, player) {
			try {
				const self = lib.skill["shuoye_shijiancaokong"];
				if (self && typeof self.doAction === "function") {
					await self.doAction(player);
				}
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_shijiancaokong_ai
	//【飞刀】锁定技：你的【杀】【闪】均视为【飞刀】
//#noname-kit-begin skill:shuoye_feidao
	shuoye_feidao: {
		// 引擎在用牌时不会再自己 logSkill 一次（否则「飞刀当闪」会同时响飞刀语音 + 响应语音）：
		// 出杀由 shuoye_feidao_place 显式 logSkill，当闪由 shuoye_izayoi_v_respond 播。
		log: false,
		// 技能页面的语音列表 = 飞刀相关全部语音；用飞刀时只播前 4 句（见 logAudio）
		audio: [
			"ext:朔夜/audio/skill:4",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_back1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_respond1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_hurt1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_hurt2.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_firstdmg1.mp3",
			"ext:朔夜/audio/skill/shuoye_izayoi_v_damage1.mp3",
		],
		logAudio(...args) {
			return [
				"ext:朔夜/audio/skill/shuoye_feidao1.mp3",
				"ext:朔夜/audio/skill/shuoye_feidao2.mp3",
				"ext:朔夜/audio/skill/shuoye_feidao3.mp3",
				"ext:朔夜/audio/skill/shuoye_feidao4.mp3",
			];
		},
		nobracket: true,
		// 用后置于目标武将牌上；当【闪】用时的响应语音；手牌【杀】/【闪】的「飞刀」卡面标识
		group: ["shuoye_feidao_place", "shuoye_izayoi_v_respond", "shuoye_feidao_sha", "shuoye_feidao_voice", "shuoye_feidao_knife"],
		// 【飞刀】可以当【闪】用：把手牌里的【杀】/【闪】（已读作飞刀）当【闪】使用或打出。
		// filter 用「当前这次询问收不收一张【闪】」来判定，所以出牌阶段、
		// 以及任何不需要闪的提示里都不会冒出「飞刀」技能按钮（它只是个转化，不是主动技）。
		enable: ["chooseToUse", "chooseToRespond"],
		filter(event, player) {
			try {
				if (!event) {
					return true;
				}
				// 手里的【飞刀】本来就能直接选时，不需要这个转化按钮
				if (!lib.shuoyeIzayoi.needViewAs(player, "shan")) {
					return false;
				}
				const fc = event.filterCard;
				if (typeof fc === "function") {
					return !!fc(get.autoViewAs({ name: "shan" }, "unsure"), player, event);
				}
				// chooseToRespond 之类把条件写成 {name:"xxx"} 对象的，只有当它要闪才显示
				if (fc && typeof fc === "object" && typeof fc.name === "string") {
					return fc.name === "shan";
				}
				return event.type !== "phase";
			} catch (e) {
				return true;
			}
		},
		filterCard(card, player) {
			try {
				if (!lib.shuoyeIzayoi.inHand(card, player)) {
					return false;
				}
			} catch (e) {
				return false;
			}
			const name = card && card.name;
			return name === "sha" || name === "shan";
		},
		viewAsFilter(player) {
			try {
				return player.getCards("h").some(function (card) {
					const name = card && card.name;
					return name === "sha" || name === "shan";
				});
			} catch (e) {
				return false;
			}
		},
		viewAs: { name: "shan" },
		position: "h",
		prompt: "将一张【杀】或【闪】当【飞刀】（【闪】）使用或打出",
		ai: { respondShan: true },
		mod: {
			// 你的【杀】【闪】在手牌里就是【飞刀】（牌名真的换成飞刀，像霍光【击涛】那样），
			// 所以它们不能再当【闪】用；要当【杀】/【闪】使用或打出时由 shuoye_feidao_sha / shuoye_feidao 转回去。
			cardname(card, player, name) {
				if (name !== "sha" && name !== "shan") {
					return;
				}
				// 只在“还在自己手里”时算飞刀：用出去、置到武将牌上的恢复本名。
				// 除了 get.position 外再查一次手牌列表，避免选牌/结算中牌在临时处理区时失效。
				let inHand = false;
				try {
					if (typeof get.position === "function" && get.position(card) === "h") {
						inHand = true;
					} else {
						// ！O(1) 兜底：只看容器类名（手牌容器就是 player.node.handcards1/2 = .handcards，
						//   library/element/player.js:57-58；引擎 get.position 也是按这个类名判的），
						//   不要用 player.getCards("h").includes(card)：那是 O(手牌数)，
						//   而 get.name 在手牌渲染 / 出牌框过滤 / AI 评估里调用极多 → O(N²)。
						//   ！不能用 card.destiny：那是移动动画的目标节点，可能已经过时。
						const node = (card && card.parentNode) || null;
						inHand = !!(node && node.classList && node.classList.contains("handcards"));
					}
				} catch (e) {}
				if (inHand) {
					return "shuoye_feidao_card";
				}
			},
			// 飞刀无距离限制（同时按原始牌名兜底：牌名解析一时失效时也不会被距离卡住）
			targetInRange(card, player, target) {
				const name = get.name(card);
				if (name === "sha" || name === "shuoye_feidao_card") {
					return true;
				}
				if (card && (card.name === "sha" || card.name === "shan")) {
					return true;
				}
			},
			// 【飞刀】是「类似杀的卡牌」：出牌阶段一张，但【诸葛连弩】这类
			// 「使用【杀】无次数限制」的效果也应该把飞刀一起放开。
			// 直接问引擎「一张假【杀】能用几次」，与装备/技能完全同步，不写死连弩。
			cardUsable(card, player, num) {
				let cn = "";
				try {
					cn = get.name(card) || "";
				} catch (e) {}
				const isFd = cn === "shuoye_feidao_card" || !!(card && (card.name === "sha" || card.name === "shan"));
				if (!isFd) {
					return;
				}
				// ！防递归：game.checkMod 就是「对所有带 mod 的技能 forEach」（game/index.js:8486-8512），
				//   没有任何递归保护。下面再问一次「假【杀】能用几次」会把自己的 cardUsable 再套进去，
				//   套到爆栈才被 try 兜住 —— 每张【杀】【闪】的可用性检查都要白烧一次爆栈，
				//   手里杀闪一多就是灾难级卡顿（手机当房主最明显）。
				if (_status.shuoyeIzayoiInCardUsable) {
					return;
				}
				try {
					const shaInfo = lib.card && lib.card.sha;
					if (!shaInfo) {
						return;
					}
					_status.shuoyeIzayoiInCardUsable = true;
					const shaNum = game.checkMod({ name: "sha" }, player, shaInfo.usable, "cardUsable", player);
					if (shaNum === Infinity) {
						return Infinity;
					}
				} catch (e) {
				} finally {
					delete _status.shuoyeIzayoiInCardUsable;
				}
			},
		},
	},
//#noname-kit-end skill:shuoye_feidao
	//【飞刀】使用后置于目标武将牌上
//#noname-kit-begin skill:shuoye_feidao_place
	shuoye_feidao_place: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "useCardAfter" },
		filter(event, player) {
			try {
				// 只有「指定了目标的使用」才置牌：打出/响应（南蛮、决斗）没有目标，自动排除；
				// 借刀杀人驱使用出的【杀】有目标，仍然置牌。
				if (!event.targets || !event.targets.length) {
					return false;
				}
				const cardName = get.name(event.card);
				if (cardName !== "sha" && cardName !== "shuoye_feidao_card") {
					return false;
				}
				// 位置判定放宽到 d/h/o（处理区、弃牌堆、手牌）：useCardAfter 时牌可能还在处理区，
				// 原来只认 d/h 在某些流程里会直接不置牌。
				const cards = event.cards || [];
				return cards.some(function (card) {
					return get.itemtype(card) === "card" && ["d", "h", "o"].includes(get.position(card));
				});
			} catch (e) {
				return false;
			}
		},
		async content(event, trigger, player) {
			const target = trigger.targets && trigger.targets[0];
			if (!target || target === player) {
				return;
			}
			if (typeof target.isAlive === "function" && !target.isAlive()) {
				return;
			}
			const cards = (trigger.cards || []).filter(function (card) {
				return get.itemtype(card) === "card" && ["d", "h", "o"].includes(get.position(card));
			});
			if (!cards.length) {
				return;
			}
			// 记下是谁扔的刀（目标选择②时要用）
			for (const card of cards) {
				try {
					if (!card.storage) {
						card.storage = {};
					}
					card.storage.shuoye_feidao_owner = player.playerid;
				} catch (e) {}
			}
			try {
				// 不放 giveAuto 动画：那个动画会 game.pause() + delay 500ms，
				// 时停里连打时这点就是明显的卡顿。直接置上（引擎会自动 markSkill）。
				const next = target.addToExpansion(cards, player);
				next.set("gaintag", ["shuoye_izayoi_feidao_mark"]);
				await next;
			} catch (e) {
				return;
			}
			try {
				target.addSkill("shuoye_izayoi_feidao_mark");
			} catch (e) {}
			// ！音效已改到「使用飞刀时」随机播（shuoye_feidao_voice），
			//   这里只负责把牌置到目标武将牌上，不再额外发声，避免一次出刀响两遍。
		},
	},
//#noname-kit-end skill:shuoye_feidao_place
//#noname-kit-begin skill:shuoye_feidao_voice
	//【飞刀】使用飞刀时随机播一句飞刀音效（原本挂在置牌/命中时，现在改到使用时机）
	shuoye_feidao_voice: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "useCard" },
		filter(event, player) {
			try {
				if (!event || !event.card) {
					return false;
				}
				// 当【闪】用/打出时另有一句响应台词（shuoye_izayoi_v_respond），这里不叠
				if (event.skill === "shuoye_feidao") {
					return false;
				}
				// 手牌里【杀】/【闪】已被 mod.cardname 改成飞刀；用出去后在处理区会恢复本名，所以两者都认
				const raw = event.card.name;
				if (raw === "sha" || raw === "shan" || raw === "shuoye_feidao_card") {
					return true;
				}
				return get.name(event.card) === "shuoye_feidao_card";
			} catch (e) {
				return false;
			}
		},
		// ！必须 async：非 async 的 content 会被 StepCompiler 重建到隔离沙盒里（联机下取不到模块全局）
		async content(event, trigger, player) {
			// ！时停收尾那次使用不重复播音效 / 抛刀：声明阶段（真的“用牌”那一刻）已经放过了
			if (_status.shuoyeIzayoiSettleUse) {
				return;
			}
			try {
				lib.shuoyeIzayoi.playFeidaoVoice();
			} catch (e) {}
			// 指定目标时：从咲夜飞出一把小飞刀，先停在目标武将牌旁边（伤害结算时再命中）
			try {
				throwFeidaoFx(player, trigger.targets, trigger);
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_feidao_voice
//#noname-kit-begin skill:shuoye_feidao_knife
	//【飞刀】结算完没造成伤害就把投出去的飞刀淡出（被闪 / 伤害被减免成 0 / 牌被取消）
	shuoye_feidao_knife: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "useCardAfter" },
		filter(event) {
			return !game.online && knifeUses.has(event);
		},
		async content(event, trigger) {
			missFeidaoFx(trigger);
		},
	},
//#noname-kit-end skill:shuoye_feidao_knife
	//【飞刀】标记 + 「其使用牌后须选择一项」
//#noname-kit-begin skill:shuoye_izayoi_feidao_mark
	shuoye_izayoi_feidao_mark: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		mark: true,
		onremove: true,
		intro: {
			markcount: "expansion",
			// 【飞刀】是明置在武将牌上的牌（使用时就公开了），所以不论是否自己能操作，
			// 都直接列出究竟是哪几张牌，而不是只给一个数量。
			mark(dialog, storage, player) {
				const cards = player.getExpansions("shuoye_izayoi_feidao_mark");
				if (!cards || !cards.length) {
					return;
				}
				dialog.addAuto(cards);
			},
		},
		trigger: { player: "useCardAfter" },
		filter(event, player) {
			try {
				return player.countExpansions("shuoye_izayoi_feidao_mark") > 0;
			} catch (e) {
				return false;
			}
		},
		async content(event, trigger, player) {
			const tag = "shuoye_izayoi_feidao_mark";
			const getList = function () {
				try {
					return player.getExpansions(tag).slice(0);
				} catch (e) {
					return [];
				}
			};
			let list = getList();
			if (!list.length) {
				try {
					player.removeSkill(tag);
				} catch (e) {}
				return;
			}
			// ①「弃置一张牌与其武将牌上一张【飞刀】」
			let canDiscard = false;
			try {
				canDiscard = player.countDiscardableCards(player, "he") > 0;
			} catch (e) {
				canDiscard = false;
			}
			// ②「令你获得其武将牌上一张【飞刀】」：按牌上记录的 owner 找人
			const owners = [];
			for (const card of list) {
				const pid = card.storage && card.storage.shuoye_feidao_owner;
				const owner = findPlayerByID(pid);
				if (!owner || owner === player) {
					continue;
				}
				if (typeof owner.isAlive === "function" && !owner.isAlive()) {
					continue;
				}
				if (!owners.includes(owner)) {
					owners.push(owner);
				}
			}
			const opts = [];
			if (canDiscard) {
				opts.push({ key: "discard", label: "①弃置一张牌与其武将牌上一张【飞刀】" });
			}
			if (owners.length) {
				opts.push({
					key: "give",
					label: "②令" + owners.map((item) => get.translation(item)).join("/") + "获得其武将牌上一张【飞刀】",
				});
			}
			if (!opts.length) {
				return;
			}
			let pick = opts[0].key;
			if (opts.length > 1) {
				const key = await lib.shuoyeIzayoi.chooseRow(
					player,
					"飞刀：请选择一项",
					opts,
					function (button) {
						const p = get.player();
						if (!p) {
							return 1 + Math.random();
						}
						// 手牌/装备多就弃牌，否则把刀交回去
						const wantGive = button && button.link === "give";
						if (p.countCards("he") > 2) {
							return wantGive ? 0 : 2;
						}
						return wantGive ? 2 : 0;
					}
				);
				const found = opts.find(function (item) {
					return item.key === key;
				});
				if (found) {
					pick = found.key;
				}
			}
			if (pick === "discard") {
				let res = null;
				try {
					res = await player
						.chooseToDiscard("###飞刀###弃置一张牌", "he", 1, true)
						.set("ai", function (card) {
							// ！棋擎会在 `_status.event.filterCard` 为空时「无参」调用 ai 回调
							// （ai/basic.js:82 的 check()），那时 card 是 undefined，
							// 直接 get.value(undefined) 会抛 Cannot read properties of undefined。
							if (!card) {
								return 0;
							}
							return 6 - get.value(card);
						})
						.forResult();
				} catch (e) {
					return;
				}
				if (!res || !res.bool) {
					return;
				}
				list = getList();
				if (!list.length) {
					try {
						player.removeSkill(tag);
					} catch (e) {}
					return;
				}
				try {
					await player.loseToDiscardpile([list[0]]);
					game.log(player, "弃置了一张【飞刀】");
				} catch (e) {}
			} else {
				list = getList();
				if (!list.length) {
					try {
						player.removeSkill(tag);
					} catch (e) {}
					return;
				}
				const card = list[0];
				const owner = findPlayerByID(card.storage && card.storage.shuoye_feidao_owner);
				if (owner && owner !== player && typeof owner.isAlive === "function" && owner.isAlive()) {
					try {
						await owner.gain(card, player, "giveAuto");
						game.log(owner, "获得了", card);
						// 收回飞刀语音
						lib.shuoyeIzayoi.playVoice("v_back");
					} catch (e) {}
				} else {
					try {
						await player.loseToDiscardpile([card]);
					} catch (e) {}
				}
			}
			if (!getList().length) {
				try {
					player.removeSkill(tag);
				} catch (e) {}
			}
		},
	},
//#noname-kit-end skill:shuoye_izayoi_feidao_mark
	//【时间操控】①：时停窗口内先把伤害挂起
//#noname-kit-begin skill:shuoye_izayoi_tinghu
	shuoye_izayoi_tinghu: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		// Begin：把同名牌锁与不可响应参数（在发给客机之前）补上
		// After：把这一次的结果交给【时间操控】的循环
		// phaseUseEnd：出牌阶段结束 / 被跳过 → 立即收时停，不能让延迟窗口一直挂着
		trigger: { player: ["chooseToUseBegin", "chooseToUseAfter", "phaseUseEnd"] },
		filter(event, player) {
			if (!isTakeoverOf(player)) {
				return false;
			}
			if (event.name === "phaseUse") {
				return true;
			}
			return event.name === "chooseToUse" && event.type === "phase" && event.player === player;
		},
		// ！必须是 async：非 async 的 content 会被 StepCompiler 反编译重建到只暴露
		// lib / game / ui / get / ai / _status 的沙箱里（GameEvent/compilers/StepCompiler.js），
		// 那时本模块作用域的 takeoverWake / takeoverPush 会变成 undefined，触发即抛 ReferenceError。
		async content(event, trigger, player) {
			if (trigger.name === "phaseUse") {
				takeoverWake(null);
				return;
			}
			if (event.triggername === "chooseToUseBegin") {
				lib.skill["shuoye_shijiancaokong"].patchPhaseEvent(trigger);
				return;
			}
			takeoverPush(trigger.result || null);
		},
	},
//#noname-kit-end skill:shuoye_izayoi_tinghu
	//【时间操控】②：下一次出现的伤害 ±1
//#noname-kit-begin skill:shuoye_izayoi_dmgbuff
	shuoye_izayoi_dmgbuff: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		// 【标记：时之滞】②挂起中的「下一次伤害±1」要看得见，触发了就去掉。
		// 不用 mark: true（角色常驻该技，那样开局就会一直挂着一个空标记），
		// 改成发动时 player.markSkill、触发时 player.unmarkSkill（两者内部都带 game.broadcast）。
		marktext: "伤",
		intro: {
			name: "时之滞",
			name2: "时之滞",
			// 标记自己的 storage 就是本次的 ±1；万一没同步到就回退读主值
			content(storage, player) {
				let mod = Number(storage);
				if (!mod && player && player.storage) {
					mod = Number(player.storage["shuoye_izayoi_dmgmod"]) || 0;
				}
				return mod < 0 ? "场上下一次伤害-1" : "场上下一次伤害+1";
			},
			// 不显示数字（值已经写在描述里；负数计数也不好看）
			markcount() {
				return 0;
			},
		},
		// 用 damageBegin3（引擎修改伤害数值的常规时机，藤甲等官方技能也在这里改）：
		// damageBegin1 阶段还在很前面，在那里改数值/取消更容易和后续流程撞上。
		trigger: { global: "damageBegin3" },
		filter(event, player) {
			const mod = player.storage && player.storage["shuoye_izayoi_dmgmod"];
			return typeof mod === "number" && mod !== 0;
		},
		// ！必须是 async：非 async content 会被 StepCompiler 重建到只暴露
		// lib / game / ui / get / ai / _status 的沙箱里，本模块的 setFlag 会变成 undefined，
		// 导致「广播清 storage」整段失效（客机的 ±1 状态会残留）。
		async content(event, trigger, player) {
			const mod = player.storage && player.storage["shuoye_izayoi_dmgmod"];
			if (typeof mod !== "number" || !mod) {
				return;
			}
			// 触发里只做最少的同步操作：清标记 + 改数值。
			// 广播、语音、日志全部推迟到下一次宏任务（避开触发链同步阶段的怪异行为）。
			player.storage["shuoye_izayoi_dmgmod"] = 0;
			const num = (typeof trigger.num === "number" ? trigger.num : 1) + mod;
			if (num <= 0) {
				try {
					trigger.cancel();
				} catch (e) {}
			} else {
				trigger.num = num;
			}
			const cancelled = num <= 0;
			try {
				setTimeout(function () {
					try {
						setFlag(player, "shuoye_izayoi_dmgmod", 0);
					} catch (e) {}
					// 触发即去掉标记（unmarkSkill 内部带广播，客机一起消失）
					try {
						setFlag(player, "shuoye_izayoi_dmgbuff", 0);
					} catch (e) {}
					try {
						player.unmarkSkill("shuoye_izayoi_dmgbuff");
					} catch (e) {}
					try {
						// 这次伤害如果随后被我们之外的技能整段取消，就不要再声称「已经±1」了
						if (!cancelled && trigger && trigger.cancelled) {
							return;
						}
					} catch (e) {}
					try {
						lib.shuoyeHeroFx?.(trigger.player, "sy:shuoye_izayoi_dmgbuff", 0, player);
						if (cancelled) {
							game.log(player, "令此伤害-1，该伤害被抵消");
						} else {
							game.log(player, "令此伤害", mod > 0 ? "+1" : "-1");
						}
					} catch (e) {}
					try {
						if (mod > 0) {
							lib.shuoyeIzayoi.playVoice("v_dmgup");
						}
					} catch (e) {}
				}, 40);
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_izayoi_dmgbuff
	//【飞刀】当【闪】用时的响应语音
//#noname-kit-begin skill:shuoye_izayoi_v_respond
	shuoye_izayoi_v_respond: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "useCard" },
		filter(event, player) {
			try {
				if (event.skill !== "shuoye_feidao") {
					return false;
				}
				return get.name(event.card) === "shan";
			} catch (e) {
				return false;
			}
		},
		// ！必须 async：非 async 的 content 会被 StepCompiler 重建到隔离沙盒里（gameEvent/compilers/StepCompiler.js），
		//   联机（开启隔离沙盒）下取不到本模块的全局，触发即抛异常；
		//   而引擎的错误上报碰到沙盒错误只会显示「e.stack.match is not a function」，主错误被吃掉。
		async content(event, trigger, player) {
			try {
				lib.shuoyeIzayoi.playVoice("v_respond");
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_izayoi_v_respond
	//【咲夜】受伤语音
//#noname-kit-begin skill:shuoye_izayoi_v_hurt
	shuoye_izayoi_v_hurt: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "damageEnd" },
		filter(event, player) {
			return typeof event.num === "number" && event.num > 0;
		},
		// async：避免被 StepCompiler 重建到隔离沙盒里（联机下会抛错，见 v_respond 上的说明）
		async content(event, trigger, player) {
			try {
				lib.shuoyeIzayoi.playVoice(Math.random() < 0.5 ? "v_hurt1" : "v_hurt2");
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_izayoi_v_hurt
	//【咲夜】每回合首次对一名角色用伤害牌时的语音
//#noname-kit-begin skill:shuoye_izayoi_v_firsthit
	shuoye_izayoi_v_firsthit: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { player: "useCardToPlayered" },
		filter(event, player) {
			try {
				// 飞刀按名字兜底（不单靠 get.tag，避免 ai 标签任何情况下缺失就静音）
				const name = event.card && event.card.name;
				if (!get.tag(event.card, "damage") && name !== "shuoye_feidao_card") {
					return false;
				}
				// ！多目标伤害牌（南蛮入侵、万箭齐发…）会按**目标**逐个触发 useCardToPlayered，
				//   以前用「本回合还没用过伤害牌」的历史判定，同一张牌的每个目标都能通过 → 叠音重音。
				//   改成按回合序号（game.phaseNumber）记一次：**每回合只放一次**。
				const turn = typeof game.phaseNumber === "number" ? game.phaseNumber : -1;
				const st = player.storage && player.storage["shuoye_izayoi_firsthit"];
				return st !== turn;
			} catch (e) {
				return false;
			}
		},
		// async：避免被 StepCompiler 重建到隔离沙盒里（联机下会抛错，见 v_respond 上的说明）
		// 这个技能在 useCardToPlayered 上，回合内每张牌都会跑，出错就是「用什么牌都弹错误」
		async content(event, trigger, player) {
			// 先记下本回合已播（下一次触发就会被 filter 挡住），再放音
			try {
				const turn = typeof game.phaseNumber === "number" ? game.phaseNumber : -1;
				lib.shuoyeIzayoi.setFlag(player, "shuoye_izayoi_firsthit", turn);
			} catch (e) {}
			try {
				lib.shuoyeIzayoi.playVoice("v_firstdmg");
			} catch (e) {}
		}
	},
//#noname-kit-end skill:shuoye_izayoi_v_firsthit
	//【咲夜】造成伤害语音：平时每次造成伤害都放；只在【时间操控】①的时停结算期间限一句
//#noname-kit-begin skill:shuoye_izayoi_v_source
	shuoye_izayoi_v_source: {
		charlotte: true,
		forced: true,
		popup: false,
		silent: true,
		nopop: true,
		trigger: { source: "damageEnd" },
		filter(event, player) {
			try {
				return !!(event.player && typeof event.num === "number" && event.num > 0);
			} catch (e) {
				return false;
			}
		},
		// async：避免被 StepCompiler 重建到隔离沙盒里（联机下会抛错，见 v_respond 上的说明）
		async content(event, trigger, player) {
			// 兼容跳过 checkUpdate 的外部伤害实现。正常伤害已经在扣血时命中，不重播。
			try {
				hitFeidaoFx(trigger, player);
			} catch (e) {}
			// 语音：平时每次伤害都放；时停收尾期间只放一句（每次发动）
			try {
				let speak = true;
				if (_status.shuoyeIzayoiReplay) {
					speak = !_status.shuoyeIzayoiReplayPlayed;
				}
				if (speak) {
					lib.shuoyeIzayoi.playVoice("v_damage");
					if (_status.shuoyeIzayoiReplay) {
						_status.shuoyeIzayoiReplayPlayed = true;
					}
				}
			} catch (e) {}
		},
	},
//#noname-kit-end skill:shuoye_izayoi_v_source
	//【飞刀】需要「杀」时：把手里的飞刀当【杀】使用/打出（响应】南蛮入侵】【决斗】【借刀杀人】用）
//#noname-kit-begin skill:shuoye_feidao_sha
	shuoye_feidao_sha: {
		charlotte: true,
		enable: ["chooseToUse", "chooseToRespond"],
		// 【飞刀】不是主动技：出牌阶段直接点手里的【飞刀】用牌即可，
		// 这里只负责「需要一张杀」的场合（南蛮入侵 / 决斗 / 借刀杀人）的转化。
		// 出牌阶段自己的使用流程（chooseToUse 直接挂在 phaseUse 下，或 type === "phase"）一律不显示。
		filter(event, player) {
			try {
				if (!event) {
					return true;
				}
				if (event.type === "phase") {
					return false;
				}
				const parent = event.parent;
				if (parent && parent.name === "phaseUse") {
					return false;
				}
				// 手里的【飞刀】本来就能直接选（例如“打出一张基本牌视为杀”）时，不需要转化按钮
				if (!lib.shuoyeIzayoi.needViewAs(player, "sha")) {
					return false;
				}
				const fc = event.filterCard;
				if (typeof fc === "function") {
					return !!fc(get.autoViewAs({ name: "sha" }, "unsure"), player, event);
				}
				// chooseToRespond 之类把条件写成 {name:"xxx"} 对象的，只有当它要杀才显示
				if (fc && typeof fc === "object" && typeof fc.name === "string") {
					return fc.name === "sha";
				}
				return true;
			} catch (e) {
				return true;
			}
		},
		filterCard(card, player) {
			try {
				if (!lib.shuoyeIzayoi.inHand(card, player)) {
					return false;
				}
			} catch (e) {
				return false;
			}
			const name = card && card.name;
			return name === "sha" || name === "shan";
		},
		viewAsFilter(player) {
			try {
				return player.getCards("h").some(function (card) {
					const name = card && card.name;
					return name === "sha" || name === "shan";
				});
			} catch (e) {
				return false;
			}
		},
		viewAs: { name: "sha" },
		position: "h",
		prompt: "将一张【飞刀】当【杀】使用或打出",
		ai: { respondSha: true },
	},
//#noname-kit-end skill:shuoye_feidao_sha
};

// ============================================================================

// ---------------------------------------------------------------- 武将
const characters = {
//#noname-kit-begin character:shuoye_izayoi
	shuoye_izayoi: {
		sex: "female",
		hp: 3,
		maxHp: 3,
		hujia: 0,
		group: "wei",
		// shuoye_izayoi_dmgbuff（②的伤害±1）常驻在身上：没标记时 filter 直接 false，
		// 不依赖点击流程里临时 addSkill（那个经常没真挂上去）
		// 【已回退】临时把隐藏技重新放回表里：把技能从武将表拿掉、改由 init() 挂上后，
		// 手机端当房主时客机会整体失联（技能/按钮全失效，用两次瞬发技就死），
		// 症状指向各端技能状态不同步。先保证联机可用，隐藏显示另找 UI 层的做法。
		skills: ["shuoye_shijiancaokong", "shuoye_feidao", "shuoye_izayoi_dmgbuff", "shuoye_izayoi_v_hurt", "shuoye_izayoi_v_firsthit", "shuoye_izayoi_v_source"],
		img: "extension/朔夜/image/shuoye_izayoi.jpg",
		trashBin: [],
	},
//#noname-kit-end character:shuoye_izayoi
};

// ---------------------------------------------------------------- 衍生牌【飞刀】
// 只作词条/卡面展示用（不进牌堆、不可直接使用）；真正置于武将牌上的是用掉的原牌。
const cards = {
//#noname-kit-begin card:shuoye_feidao_card
	// 【飞刀】= 无距离限制的普通杀（结算完全复用【杀】，属性伤害等一并继承）
	shuoye_feidao_card: {
		fullskin: true,
		// ！联机时 applyFeidaoCardImage() 会关掉 fullskin 并删掉 image（见文件下方）：
		//   飞刀改走普通卡面（卡框 + 「飞刀」 + 花色点数），多张飞刀在客机上不再做图片合成。
		//   单机保留下面这张卡图（不透明 JPEG，176x256 / 12.5KB）：
		//   飞刀卡面会给手牌里每一张【杀】【飞刀】、以及武将牌上的飞刀标记当背景图；
		//   不用 PNG 的原因：原图是半透明 32bpp，alpha 合成在弱机器/手机上很贵；
		//   换成不透明 JPEG 后浏览器既不用做 alpha 合成，解码像素也从 281,600 降到 45,056。
		//   原图（440x640 / 393KB）已备份到 E:\nonameA\朔夜_武将卡图\shuoye_feidao_card_原图440x640.png。
		image: "ext:朔夜/image/shuoye_feidao_card.jpg",
		derivation: "shuoye_izayoi",
		type: "basic",
		enable: true,
		usable: 1,
		updateUsable: "phaseUse",
		selectTarget: 1,
		range() {
			return true;
		},
		filterTarget(card, player, target) {
			return player !== target;
		},
		cardPrompt(card) {
			return lib.translate["shuoye_feidao_card_info"];
		},
		// 结算直接交给【杀】：闪响应、伤害、属性、八卦阵不可用的那条路径全部一致
		async content(event, trigger, player) {
			try {
				const info = lib.card && lib.card.sha;
				if (info && typeof info.content === "function") {
					return await info.content(event, trigger, player);
				}
			} catch (e) {
				console.error("[朔夜]【飞刀】结算失败", e);
			}
		},
	},
//#noname-kit-end card:shuoye_feidao_card
};

// ---------------------------------------------------------------- 飞刀卡面（联机不显示卡图）
// 联机（_status.connectMode）时把 fullskin 关掉、删掉 image：飞刀就走普通卡面
// （卡框 + 「飞刀」 + 花色点数），像引擎自带的【杀】一样**完全不加载图片**。
// 依据 library/element/card.js:394-452：只有 fullskin/fullimage 卡片才会读 lib.card[bg].image
// 去设背景图；普通卡（lib.card.sha 连 image 字段都没有）不会发任何图片请求。
// 单机保持原样（带卡图），不影响观感。
function applyFeidaoCardImage() {
	try {
		const info = lib.card && lib.card.shuoye_feidao_card;
		if (!info) {
			return false;
		}
		let plain = false;
		try {
			plain = !!_status.connectMode;
		} catch (e) {}
		if (plain) {
			info.fullskin = false;
			delete info.image;
		} else {
			info.fullskin = true;
			info.image = "ext:朔夜/image/shuoye_feidao_card.jpg";
		}
		return !plain;
	} catch (e) {
		return false;
	}
}
try {
	applyFeidaoCardImage();
	if (Array.isArray(lib.arenaReady)) {
		lib.arenaReady.push(applyFeidaoCardImage);
	}
} catch (e) {}

// ---------------------------------------------------------------- 称号 / 简介 / 皮肤
const titles = {
	shuoye_izayoi: "完美潇洒从者",
};

const intros = {
	shuoye_izayoi:
		"能力为操控时间程度的能力。" +
		"<br>所谓操控时间，就是可以令时间停止而只有自己可以移动、可以令时间的流动变慢而实现超高速移动、可以令时间的流动加速而使物体的存在发生变化的能力。" +
		"<br>触摸的东西会恢复正常的时间流，所以能力发动时飞刀从她手中丢出去后会再度因为能力关系而静止，因此她的战术大部分是发动能力后用飞刀形成飞刀阵。" +
		"<br>与时间紧密相关的空间也可以操作，红魔馆内的空间由她进行了大大的扩充；存在于红魔馆地下的大图书馆，也被咲夜扩充了空间。",
};

// 【时停立绘】只作皮肤，由【时间操控】发动期间切换
const substitutes = {
	shuoye_izayoi: [["shuoye_izayoi_ting", ["ext:朔夜/image/shuoye_izayoi_ting.jpg"]]],
};

// ---------------------------------------------------------------- 翻译 / 台词
const translates = {
	// 武将
	shuoye_izayoi: "十六夜咲夜",
	// 皮肤名（千幻换肤列表里显示）
	shuoye_izayoi_ting: "时停",
	// 技能
	shuoye_shijiancaokong: "时间操控",
	shuoye_shijiancaokong_info: INFO_SHJ,
	shuoye_shijiancaokong_ai: "时间操控",
	shuoye_feidao: "飞刀",
	shuoye_feidao_info: INFO_FD,
	// 辅助技能（不展示，但标记名要用）
	shuoye_izayoi_feidao_mark: "飞刀",
	shuoye_izayoi_feidao_mark_info: INFO_FDCARD,
	shuoye_izayoi_tinghu: "时停",
	// ！隐藏辅助技不能写 <id>_info：武将详情面板是「有 _info 才会列出来」的，
	//   一写就会像普通技能一样挂在技能列表里（之前【时之滞】【时停】就是这么冒出来的）。
	//   标记自身的说明走 lib.skill[<id>].intro，不靠 _info。
	// 标记文字（mark() 读的是 lib.translate[<技名>_bg]）
	shuoye_izayoi_dmgbuff_bg: "伤",
	shuoye_izayoi_dmgbuff: "时之滞",
	shuoye_feidao_place: "飞刀",
	// 牌
	shuoye_feidao_card: "飞刀",
	shuoye_feidao_card_info: INFO_FDCARD,
	// 辅助（不展示）
	shuoye_feidao_sha: "飞刀",
	shuoye_feidao_voice: "飞刀",
	shuoye_izayoi_v_respond: "飞刀",
	shuoye_izayoi_v_hurt: "完美潇洒从者",
	shuoye_izayoi_v_firsthit: "完美潇洒从者",
	shuoye_izayoi_v_source: "完美潇洒从者",
	// ---- 语音不写台词文本（不写 "#ext:朔夜/..." 条目）：技能介绍页面只留可点播的语音，
	// 词条列表与 playVoice 的实际播放路径不受影响。----
};

// 【飞刀】的结算与 AI 标签完全沿用【杀】（get.tag 读的就是 ai.tag，
// 所以必须有【杀】的 ai 才能被「伤害牌」判定、AI 和语音触发正确识别）。
// 用 getter 实时取：不依赖模块加载时 lib.card.sha 是否已就位（之前写死赋值，
// 加载时机不对就会变成 undefined，导致 get.tag 失效、【每回合首次伤害牌】语音不触发）。
try {
	Object.defineProperty(cards.shuoye_feidao_card, "ai", {
		configurable: true,
		enumerable: true,
		get() {
			const shaInfo = lib.card && lib.card.sha;
			return (shaInfo && shaInfo.ai) || {};
		},
	});
} catch (e) {}

export { characters, cards, skills, translates, intros, titles, substitutes };
export default { characters, cards, skills, translates, intros, titles, substitutes };
