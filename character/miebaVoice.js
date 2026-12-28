import { game, lib, ui, get, _status } from "noname";
import { createTitanAsh } from "./miebaAsh.js";

// 聊天与弹幕用同一份短句。语音库单独保留完整的原声台词。
export const titanLines = [
  { text: "我要打响指了！", file: "skill/shuoye_mb_snap", ms: 1944, color: "#ffdc89" },
  { text: "灭建国是谁啊？", file: "skill/shuoye_mb_ask", ms: 1320, color: "#8ad9ff" },
  { text: "我不和你们玩了！", file: "die/shuoye_mieba", ms: 3624, color: "#e5baff",
    spoken: "不和你玩儿了，那是我爸的名字，我一会儿就告老师！" },
];
export const titanAudio = i => "ext:朔夜/audio/" + titanLines[i].file + ".mp3";

function animateLine(node, frames, ms) {
  const remove = () => node.remove();
  try {
    const motion = node.animate(frames, { duration: ms, easing: "linear", fill: "both" });
    motion.onfinish = motion.oncancel = remove;
  } catch {
    node.style.transform = "translateX(-50%)";
    node.style.left = "50%";
  }
  setTimeout(remove, ms + 350);
  return node;
}

// 放在视口上方，让弹幕不受游戏缩放、手套遮罩、角色翻面或死亡灰度滤镜影响。
export function rollTitanLine(index, who) {
  const { text, color } = titanLines[index];
  const node = document.createElement("div");
  const width = innerWidth;
  const size = Math.max(15, Math.min(29, width / 18.5, innerHeight * .04));
  const lane = index;
  const top = Math.max(10, innerHeight * .055) + (size * 1.68 + 5) * lane;
  node.dataset.shuoyeMbDanmu = String(index);
  node.setAttribute("aria-hidden", "true");
  node.style.cssText = `position:fixed;pointer-events:none;user-select:none;z-index:1000040;
    display:flex;align-items:center;gap:.55em;white-space:nowrap;top:${top}px;left:0;
    width:max-content;max-width:98vw;box-sizing:border-box;padding:.18em .9em .22em .75em;
    border-radius:.2em;font:800 ${size}px/1.26 "Microsoft YaHei","PingFang SC",sans-serif;
    background:linear-gradient(90deg,#07041300,#0b071ce8 9%,#150d24bc 76%,#0b071100);
    color:#fffaf0;text-shadow:0 2px 2px #08030e,0 0 5px #130a23,0 0 10px ${color}88;
    -webkit-text-stroke:.016em #241129;letter-spacing:.025em`;
  const label = document.createElement("span");
  label.style.cssText = `max-width:25vw;text-overflow:ellipsis;overflow:hidden;flex-shrink:1;
    color:${color};font-size:.7em;line-height:1.52;letter-spacing:.03em;border-right:1px solid ${color}a1;
    padding-right:.55em;position:static`;
  label.textContent = who;
  const phrase = document.createElement("span");
  phrase.style.cssText = "color:inherit;position:static;font:inherit;text-shadow:inherit";
  phrase.textContent = text;
  node.append(label, phrase);
  document.documentElement.appendChild(node);
  const w = node.offsetWidth;
  const x = (width - w) / 2;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (reduced) {
    node.style.left = x + "px";
    return animateLine(node, [{opacity: 1}, {opacity: 1, offset: .88}, {opacity: 0}], 3200);
  }
  const travel = Math.min(5300, Math.max(3850, (width + w) * 2.8));
  return animateLine(node, [
    { transform: "translate3d(" + (width + 2) + "px,0,0)" },
    { transform: "translate3d(" + Math.min(width - w - 6, x + .21 * width) + "px,0,0)", offset: .18 },
    { transform: "translate3d(" + Math.max(4, x - .21 * width) + "px,0,0)", offset: .74 },
    { transform: "translate3d(" + (-w - 4) + "px,0,0)" },
  ], travel);
}

export function titanBubble(anchor, index) {
  const rect = anchor?.getBoundingClientRect?.();
  if (!rect || !rect.width || !rect.height) return;
  const node = document.createElement("div");
  const { text, color, ms } = titanLines[index];
  node.dataset.shuoyeMbBubble = String(index);
  node.textContent = text;
  node.style.cssText = `position:fixed;z-index:1000039;width:max-content;height:auto;max-width:90vw;
    pointer-events:none;border:1px solid ${color};border-radius:10px;white-space:nowrap;
    box-shadow:0 3px 12px #04010a7d,inset 0 0 12px ${color}22;padding:.4em .75em;
    font:600 clamp(13px,2.2vmin,19px)/1.45 "Microsoft YaHei","PingFang SC",sans-serif;
    background:#0c0a1df2;color:#fff7e6;text-shadow:0 1px 2px #000;left:0;top:0`;
  document.documentElement.appendChild(node);
  const h = node.offsetHeight;
  const x = Math.min(innerWidth - node.offsetWidth - 5, Math.max(5, rect.left + (rect.width - node.offsetWidth) / 2));
  let y = rect.top < h + 13 ? rect.bottom + 6 : rect.top - h - 6;
  if (index === 0) {
    const cx = innerWidth / 2, cy = innerHeight * .45, r = Math.min(innerWidth, innerHeight) * .28;
    if (x < cx + r && x + node.offsetWidth > cx - r && y < cy + r && y + h > cy - r) {
      y = innerWidth < innerHeight ? cy - r - h - 8 : cy + r + 4;
    }
  }
  node.style.left = x + "px";
  node.style.top = Math.max(4, Math.min(innerHeight - h - 5, y)) + "px";
  return animateLine(node, [{opacity: 0}, {opacity: 1, offset: .06}, {opacity: 1, offset: .9}, {opacity: 0}], Math.max(2100, ms));
}

// 每台设备按原声结束事件推进。静音、解码失败和浏览器拦截播放时，仍按对白时长推进。
export function makeTitanQueue(speak, active) {
  const pending = [];
  let current = null;
  function start() {
    if (current || !pending.length || !active()) return;
    const item = pending.shift();
    current = item;
    const began = performance.now(), duration = titanLines[item.index].ms;
    let timer, audio, completed = false;
    const finish = () => {
      if (current !== item || completed) return;
      completed = true;
      clearTimeout(timer);
      current = null;
      try { item.onFinish?.(); } finally { start(); }
    };
    const ended = () => {
      if (current !== item) return;
      clearTimeout(timer);
      timer = setTimeout(finish, Math.max(75, duration + 55 - (performance.now() - began)));
    };
    // 正常播放时不能在加载或缓冲途中切断最后一个字。仅在媒体确实卡死后才兜底。
    const timeout = () => {
      if (current !== item) return;
      if (audio && !audio.ended) {
        if (!audio.paused && performance.now() - began < duration + 3100) {
          timer = setTimeout(timeout, 240);
          return;
        }
        audio.autoplay = false;
        audio.oncanplay = null;
        audio.pause?.();
      }
      finish();
    };
    try {
      item.onStart?.();
      audio = speak(item);
    } catch (error) {
      console.warn("朔夜·灭霸台词", error);
    }
    item.audio = audio;
    audio?.addEventListener?.("ended", ended, {once: true});
    timer = setTimeout(timeout, duration + (audio ? 515 : 65));
    item.cancel = () => {
      clearTimeout(timer);
      if (audio) {
        audio.autoplay = false;
        audio.oncanplay = null;
        audio.pause?.();
      }
      item.onCancel?.();
    };
  }
  return {
    add(...items) {
      pending.push(...items);
      start();
    },
    clear() {
      pending.length = 0;
      current?.cancel?.();
      current = null;
    },
  };
}

// 只在台词结束后放开手指。响指采样从摩擦声到击掌峰值相隔 62 毫秒。
// 结算用独立计时器，即使窗口失焦、动画帧暂停，也能结束本次技能。
export function createSnapCue(animate, click, settled, count = 1) {
  const clock = { soundAt: Infinity, strike: Infinity };
  const { finish } = createTitanAsh.timing(count);
  let timer, stop, sound, cancelled = false;
  function impact() {
    if (cancelled || Number.isFinite(clock.strike)) return;
    clearTimeout(timer);
    // 白光和耳鸣跟随本机起播，弹指和化灰仍按采样峰值计时。
    clock.soundAt = performance.now();
    clock.strike = clock.soundAt + 62;
    timer = setTimeout(settled, 62 + finish + 40);
    try { stop?.land?.(); } catch (e) { console.warn("朔夜·响指余音", e); }
  }
  function cancel() {
    cancelled = true;
    clearTimeout(timer);
    sound?.pause?.();
    stop?.();
  }
  return {
    onStart() {
      try { stop = animate(clock); } catch (e) { console.warn("朔夜·响指动画", e); }
    },
    onFinish() {
      if (cancelled) return;
      timer = setTimeout(() => {
        try { sound = click(); } catch (e) { console.warn("朔夜·响指音效", e); }
        if (!sound?.addEventListener) return impact();
        sound.addEventListener("playing", impact, {once: true});
        sound.addEventListener("error", impact, {once: true});
        timer = setTimeout(impact, 250);
      }, 120);
    },
    onCancel: cancel,
  };
}

// Game integration
const queues = new WeakMap();
// 台词跟随选人，握拳和化灰跟随确认。各端只在本地保留这一次原声的进度。
const snapLines = new WeakMap();
const confirmed = new WeakSet();
const tied = new WeakSet();

function speakerName(player) {
  const hero = [player.name, player.name1, player.name2].find(k => k === "shuoye_mieba" || k === "shuoye_mieba_boss");
  const name = get.translation(hero || player.name || player.name1) || player.nickname || "角色";
  return get.plainText(String(name));
}

// 联机修改给 say 套了二次广播，并会根据昵称另发弹幕。
// 直接写入和引擎 say 一致的聊天记录与已打开的聊天窗，统一处理没有昵称的 AI。
function addChat(player, name, index) {
  const nick = player.nickname;
  const escaped = document.createElement("span");
  escaped.textContent = nick && name !== nick ? name + "[" + nick + "]" : name;
  const entry = [escaped.innerHTML, titanLines[index].text];
  lib.chatHistory.push(entry);
  if (_status.addChatEntry?._origin?.parentNode) _status.addChatEntry(entry, false);
  else if (_status.addChatEntry?._origin) delete _status.addChatEntry;
  titanBubble(player, index);
}
function speak({ actor, index, name, sound }) {
  try { addChat(actor, name, index); } catch (e) { console.warn("朔夜·灭霸聊天", e); }
  try { rollTitanLine(index, name); } catch (e) { console.warn("朔夜·灭霸弹幕", e); }
  if (!sound || !lib.config.background_speak || lib.config.volumn_audio === 0) return;
  return game.playAudio({ path: titanAudio(index), addVideo: false, video: !!_status.video });
}

export function dialogue(actor, killer, snap, sound = true, cue) {
  if (!actor || !ui.arena) return;
  const arena = ui.arena;
  let queue = queues.get(arena);
  if (!queue) {
    queue = makeTitanQueue(speak, () => ui.arena === arena && arena.isConnected !== false);
    queues.set(arena, queue);
  }
  const item = (person, index) => ({ actor: person, index, sound, name: speakerName(person) });
  if (snap) {
    if (!cue) {
      // 选人前的对白已广播给所有端，持有手套的任何角色都在这一刻切曲。
      lib.shuoyeMB?.scene?.("snap");
      const line = { arena };
      line.done = new Promise(resolve => {
        cue = { onStart() { line.start = performance.now(); }, onFinish: resolve, onCancel: resolve };
      });
      snapLines.set(actor, line);
    }
    queue.add({ ...item(actor, 0), ...cue });
  } else if (killer && killer !== actor) queue.add(item(killer, 1), item(actor, 2));
  else queue.add(item(actor, 2));
}

function announce(actor, killer, snap, sound) {
  if (game.online || _status.video) return;
  game.broadcastAll(function (actor, killer, snap, sound) {
    lib.shuoyeMB?.dialogue?.(actor, killer, snap, sound);
  }, actor, killer || null, snap, sound);
  game.addVideo("shuoyeMbVoice", actor, [killer?.dataset?.position ?? null, snap, sound]);
}
const snapJobs = new WeakMap();
export function beginSnap(actor, targets, announced = false) {
  if (!actor || !ui.arena) return;
  // 确认时按最终人数补齐预绘，重连到选人中途的客机不再补喊一次。
  lib.shuoyeMB?.play?.primeSnap?.(targets.length, !!lib.config.low_performance);
  const arena = ui.arena;
  const line = snapLines.get(actor);
  snapLines.delete(actor);
  const early = line?.arena === arena ? line : null;
  // 旧录像或选人中途重连的客机可能错过开场。正常确认时不再次定位。
  if (!early) lib.shuoyeMB?.scene?.("snap");
  const elapsed = early?.start == null ? 0 : performance.now() - early.start;
  const windup = early ? Math.max(1050, titanLines[0].ms - elapsed) : announced ? 1050 : 0;
  const job = new Promise(resolve => {
    const complete = () => {
      clearTimeout(fallback);
      resolve();
    };
    const cue = createSnapCue(
      clock => {
        if (windup) clock.windup = windup;
        return lib.shuoyeMB.play(actor, 6, targets, 6, 63, 63, !!lib.config.low_performance, .805, clock);
      },
      () => {
        if (arena !== ui.arena || lib.config.background_audio === false || lib.config.volumn_audio === 0) return;
        return game.playAudio({ path: "ext:朔夜/audio/skill/shuoye_mb_click.wav", addVideo: false, video: !!_status.video });
      },
      complete, targets.length
    );
    const fallback = setTimeout(() => { cue.onCancel(); complete(); }, 12500 + createTitanAsh.timing(targets.length).finish);
    if (windup) {
      // 秒选也等最后一个字说完。思考时间较长时，只播放完整的收指动作。
      cue.onStart();
      Promise.all([early?.done, new Promise(done => setTimeout(done, windup))]).then(cue.onFinish);
    } else {
      // 旧录像只有一次响指事件，仍需在这里补全对白。
      dialogue(actor, null, true, true, cue);
    }
  });
  snapJobs.set(actor, job);
  job.then(() => { if (snapJobs.get(actor) === job) snapJobs.delete(actor); });
}
export function announceSnap(actor, targets) {
  if (!targets) return announce(actor, null, true, true);
  if (game.online || _status.video) return;
  game.broadcastAll(function (actor, targets, announced) {
    lib.shuoyeMB?.beginSnap?.(actor, targets, announced);
  }, actor, targets, snapLines.has(actor));
  game.addVideo("shuoyeMbSnap", actor, targets.map(t => t.dataset.position));
  return snapJobs.get(actor);
}
export function replaySnap(actor, positions) {
  const players = game.players.concat(game.dead);
  beginSnap(actor, positions.map(id => game.playerMap?.[id] || players.find(p => p.dataset.position === id)).filter(Boolean));
}

export function replayDialogue(player, [source, snap, sound]) {
  const killer = source == null ? null : game.playerMap?.[source] || game.players.concat(game.dead).find(p => p.dataset.position === source);
  dialogue(player, killer, snap, sound);
}

// 本机实装的 die 流程先移入 game.dead，再调用模式的 dieAfter 判胜负。
// 在这两步之间确认死亡，既兼容最后一次击杀，又不会让取消死亡或仅进入濒死的角色说话。
export function confirmDeath(event) {
  if (confirmed.has(event) || event._cancelled || event.reserveOut || !event.player?.isDead()) return;
  confirmed.add(event);
  const source = event.source || event.reason?.source;
  announce(event.player, source !== event.player && get.itemtype(source) === "player" ? source : null, false, !event.shuoyeMbSilent);
}
export const farewell = {
  charlotte: true,
  silent: true,
  forceDie: true,
  lastDo: true,
  trigger: { player: "dieBegin" },
  filter(event, player) {
    return !event.reserveOut && !tied.has(event)
      && [player.name, player.name1, player.name2].some(k => k === "shuoye_mieba" || k === "shuoye_mieba_boss");
  },
  async content(event, trigger) {
    tied.add(trigger);
    trigger.shuoyeMbSilent = !!trigger.noDieAudio;
    trigger.noDieAudio = true;
    trigger.pushHandler("onDie", function (death, option) {
      if (option.state === "end") lib.shuoyeMB?.confirmDeath?.(death);
    });
  },
};
