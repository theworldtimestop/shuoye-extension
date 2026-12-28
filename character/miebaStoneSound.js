import { game, lib, _status } from "noname";

// 桌面房间复用本地播放器。开局预读失败时必须丢弃失效的媒体元素，不能让它在池顶反复出错。
function desktopBank(url) {
  const idle = [], active = new Set();
  let closed = false;

  function dispose(audio) {
    audio.onplaying = audio.onended = audio.onerror = null;
    audio.removeAttribute("src");
    audio.load();
  }
  function park(audio) {
    if (closed || audio.error || idle.length >= 2) return dispose(audio);
    audio.onerror = () => {
      const index = idle.indexOf(audio);
      if (index >= 0) idle.splice(index, 1);
      dispose(audio);
    };
    idle.push(audio);
  }
  function create() {
    const audio = document.createElement("audio");
    audio.preload = "auto";
    audio.src = url;
    return audio;
  }
  for (let i = 0; i < 2; i++) park(create());

  function play(offset, length, level, maxLag, failed) {
    if (closed) return;
    let audio;
    while (idle.length) {
      audio = idle.pop();
      if (!audio.error) break;
      dispose(audio);
      audio = null;
    }
    audio ??= create();
    let timer, started = false;
    function finish(reuse) {
      if (!active.delete(stop)) return false;
      clearTimeout(timer);
      audio.onplaying = audio.onended = audio.onerror = null;
      audio.pause();
      if (reuse) park(audio);
      else dispose(audio);
      return true;
    }
    function stop() { finish(true); }
    function fail() {
      // 旧 play() 被下一次命中打断时也会异步拒绝。已经收回的播放器不能再触发补播。
      if (finish(false) && !started) failed();
    }
    active.add(stop);
    try {
      audio.volume = Math.min(1, level) / (1 + (active.size - 1) * .6);
      audio.onended = stop;
      audio.onerror = fail;
      audio.onplaying = () => {
        const t = audio.currentTime;
        if (t + .06 < offset || t >= offset + length) return fail();
        started = true;
        clearTimeout(timer);
        timer = setTimeout(stop, (offset + length - t) * 1000);
      };
      audio.currentTime = offset;
      // 给备用解码留出时间。不能一直等到命中声已经过期才切换。
      timer = setTimeout(fail, Math.min(180, maxLag * 450));
      audio.play()?.catch(fail);
    } catch { fail(); }
    return stop;
  }
  function close() {
    closed = true;
    for (const stop of active) stop();
    for (const audio of idle) dispose(audio);
    idle.length = 0;
  }
  return { url, play, close };
}

// 主机和客机各用本地音效设置，不等待下载、解码或音频设备。
export function createStoneSound(read, volume, mediaUrl) {
  let context, bank, cancelPrime, unlock;
  let desktop, decoded = false, retryAfter = 0;
  const voices = new Set();

  // 联机重载后音频设备可能先处于挂起状态。下次真实操作时恢复，只管手套自己的音频。
  function resume(ctx) {
    if (!ctx || ctx.state === "running" || ctx.state === "closed") return;
    if (!unlock) {
      unlock = new AbortController();
      const retry = () => {
        if (ctx !== context) return;
        if (ctx.state === "running") {
          unlock?.abort();
          unlock = null;
        } else if (ctx.state !== "closed") ctx.resume().catch(() => {});
      };
      const options = { capture: true, signal: unlock.signal };
      for (const name of ["pointerdown", "keydown", "touchend"]) document.addEventListener(name, retry, options);
      ctx.addEventListener("statechange", retry, options);
    }
    ctx.resume().catch(() => {});
  }

  function warm() {
    if (!volume()) return;
    const url = mediaUrl?.();
    if (desktop) {
      if (desktop.url === url) return desktop;
      desktop.close();
      desktop = null;
    }
    if (url) {
      try { return desktop = desktopBank(url); } catch { /* 本机媒体接口不可用时改用解码播放。 */ }
    }
    return warmBuffer();
  }

  function warmBuffer() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    resume(context);
    // 若开局读文件一直没有返回，让下次播放有机会重新读取。旧请求由 pending 身份检查丢弃。
    if (bank && (decoded || !desktop || performance.now() < retryAfter)) return bank;
    retryAfter = performance.now() + 3000;
    // 先返回播放句柄，让游戏登记飞行计时。重连首发时也不在技能调用栈中打开设备。
    const pending = Promise.resolve().then(read).then(bytes => {
      if (bank !== pending) return null;
      if (!volume()) {
        bank = null;
        return null;
      }
      context ??= new Context({ latencyHint: "interactive" });
      resume(context);
      return context.decodeAudioData(bytes);
    }).then(buffer => {
      if (bank !== pending) return null;
      decoded = !!buffer;
      return buffer;
    }).catch(() => {
      if (bank === pending) bank = null;
      return null;
    });
    return bank = pending;
  }

  // 只给实际进场的持有者预热一次，避开第一张牌的结算和手套出现的首帧。
  function prime() {
    if (bank || desktop || cancelPrime || !volume()) return;
    const prepare = () => {
      cancelPrime = null;
      warm();
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(prepare, { timeout: 480 });
      cancelPrime = () => cancelIdleCallback(id);
    } else {
      const id = setTimeout(prepare, 0);
      cancelPrime = () => clearTimeout(id);
    }
  }

  function close() {
    cancelPrime?.();
    cancelPrime = null;
    unlock?.abort();
    unlock = null;
    desktop?.close();
    desktop = null;
    const ctx = context;
    context = bank = null;
    decoded = false;
    voices.clear();
    ctx?.close().catch(() => {});
  }

  function start(k, n, reduced) {
    const source = warm();
    if (!source) return;
    const inRoom = source === desktop;
    let active = true, landed = false, release, voice, sequence = 0;
    function play(offset, length, maxLag) {
      const from = performance.now(), ticket = ++sequence;
      const fallback = () => {
        if (active && ticket === sequence && source === desktop && volume()) {
          playBuffer(warmBuffer(), offset, length, maxLag, from, ticket);
        }
      };
      if (inRoom) {
        if (source !== desktop) return;
        release?.();
        release = null;
        voices.delete(voice);
        const level = volume();
        if (!level) return;
        // 仅在桌面播放器故障后按需解码一次。后续直接用已就绪的缓冲区，不重复尝试坏音源。
        if (decoded && context?.state === "running") return fallback();
        try { release = source.play(offset, length, level, maxLag, fallback); }
        catch { fallback(); }
        return;
      }
      playBuffer(source, offset, length, maxLag, from, ticket);
    }
    async function playBuffer(pending, offset, length, maxLag, from, ticket) {
      try {
        const buffer = await pending, ctx = context;
        const lag = (performance.now() - from) / 1000;
        const level = volume();
        if (!active || ticket !== sequence || !buffer || !level || pending !== bank || ctx?.state !== "running" || lag > maxLag) return;
        // 收集时追上原画面时间轴。出手和命中保留开头的瞬态，不补播过期音效。
        const skip = n && !reduced ? lag : 0;
        const now = ctx.currentTime, end = now + length - skip;
        // 首次启动的设备可能晚于游戏时钟。命中时淡出本次蓄力，避免它压低自己的冲击声。
        if (voices.has(voice)) {
          release?.();
          voices.delete(voice);
        }
        const src = ctx.createBufferSource(), gain = ctx.createGain();
        const scale = Math.min(1, level) / (1 + voices.size * .6);
        src.buffer = buffer;
        src.connect(gain).connect(ctx.destination);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(scale, now + .003);
        gain.gain.setValueAtTime(scale, end - .045);
        gain.gain.linearRampToValueAtTime(0, end);
        src.onended = () => {
          voices.delete(src);
          src.disconnect();
          gain.disconnect();
        };
        src.start(now, offset + skip, length - skip);
        voice = src;
        voices.add(src);
        release = () => {
          if (!voices.has(src) || ctx !== context) return;
          const t = ctx.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0, t, .005);
          src.stop(t + .025);
        };
      } catch {
        // 音源被回收或尚未获得播放权限，不能让音效中断对局。
      }
    }

    // 音频布局（秒） 0–14 六石镶嵌及第七轮解锁，14–17 蓄力，17–23 命中。
    if (n) play((n === 7 ? 6 : k) * 2 + (reduced ? 1.04 : 0), reduced ? .54 : 1.86, reduced ? .15 : 1);
    else play(14 + k * .5, .42, .16);
    return {
      land() {
        if (n || landed || !active) return;
        landed = true;
        play(17 + k, reduced ? .28 : .8, .08);
      },
      stop() {
        active = false;
        release?.();
        release = null;
      }
    };
  }

  // 捏合时只预热音频。给响指原声留出前 300ms，耳鸣在余响里淡入。
  function snapRing(duration) {
    if (!volume() || document.hidden) return;
    let ctx;
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Audio) return;
      ctx = context ??= new Audio({ latencyHint: "interactive" });
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch { return; }
    let cancel;
    function land() {
      const level = Math.min(1, volume());
      const span = duration / 1000;
      if (!level || document.hidden || ctx !== context || ctx.state !== "running" || cancel) return;
      const tone = ctx.createOscillator(), gain = ctx.createGain();
      const start = ctx.currentTime + .30, end = start + span;
      tone.frequency.setValueAtTime(3160, start);
      tone.frequency.exponentialRampToValueAtTime(3070, end);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.019 * level, start + span * .23);
      gain.gain.exponentialRampToValueAtTime(.00035 * level, end - .014);
      gain.gain.linearRampToValueAtTime(0, end);
      tone.connect(gain).connect(ctx.destination);
      tone.onended = () => {
        cancel = null;
        tone.disconnect();
        gain.disconnect();
      };
      tone.start(start);
      tone.stop(end);
      cancel = () => {
        if (ctx !== context || ctx.currentTime >= end) return;
        const t = ctx.currentTime;
        if (t < start) return tone.stop(t);
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(0, t, .003);
        tone.stop(t + .015);
      };
    }
    return { land, stop() { cancel?.(); } };
  }

  return { prime, warm, start, snapRing, close };
}

const path = "extension/朔夜/audio/skill/shuoye_mb_stones.mp3";
const desktopRoom = () => _status.connectMode && /Electron\//i.test(navigator.userAgent);
async function readStoneAudio() {
  async function file() {
    const data = await game.promises.readFile(path);
    if (!data?.byteLength) throw new Error("宝石音效读取为空");
    return ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength).slice().buffer : data;
  }
  async function asset() {
    // 桌面备用读取不沿用开局预载可能缓存的错误响应。
    const url = (lib.assetURL || "") + path;
    const response = await fetch(url, desktopRoom() ? { cache:"reload" } : undefined);
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.arrayBuffer();
    if (!data.byteLength || desktopRoom() && /^text\//i.test(response.headers.get("content-type") || "")) throw new Error("宝石音效资源不可用");
    return data;
  }
  // 通过游戏自身的资源地址读本机文件，联机时不依赖房间内的文件接口。
  if (typeof game.readFile !== "function") return asset();
  if (_status.connectMode && /^https?:$/.test(location.protocol)) return asset().catch(file);
  return file().catch(asset);
}

export const stoneSound = createStoneSound(readStoneAudio, () =>
  _status.over || lib.config.background_audio === false || document.hidden && !desktopRoom()
    ? 0 : (lib.config.volumn_audio ?? 8) / 8,
  () => desktopRoom() && (lib.assetURL || "") + path
);
lib.onover.push(stoneSound.close);
