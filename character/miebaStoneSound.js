import { game, lib, _status } from "noname";

// 桌面联机使用与普通牌音相同的 HTML 音频，复用本机播放器，避免联机重载后依赖挂起的 Web Audio 设备。
function desktopBank(url) {
  const idle = [new Audio(url), new Audio(url)], active = new Set();
  for (const audio of idle) audio.preload = "auto";
  function play(offset, length, level, maxLag) {
    const audio = idle.pop() || new Audio(url);
    let timer;
    function stop() {
      if (!active.delete(stop)) return;
      clearTimeout(timer);
      audio.onplaying = audio.onended = audio.onerror = null;
      audio.pause();
      idle.push(audio);
    }
    active.add(stop);
    try {
      audio.volume = Math.min(1, level) / (1 + (active.size - 1) * .6);
      audio.currentTime = offset;
      audio.onended = audio.onerror = stop;
      timer = setTimeout(stop, maxLag * 1000);
      audio.onplaying = () => {
        clearTimeout(timer);
        timer = setTimeout(stop, Math.max(0, offset + length - audio.currentTime) * 1000);
      };
      audio.play()?.catch(stop);
    } catch { stop(); }
    return stop;
  }
  function close() {
    for (const stop of active) stop();
    for (const audio of idle) {
      audio.removeAttribute("src");
      audio.load();
    }
    idle.length = 0;
  }
  return { play, close };
}

// 主机和客机各用本地音效设置，不等待下载、解码或音频设备。
export function createStoneSound(read, volume, mediaUrl) {
  let context, bank, cancelPrime, unlock;
  let desktop;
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
    if (desktop) return desktop;
    const url = mediaUrl?.();
    if (url && typeof Audio === "function") return desktop = desktopBank(url);
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    resume(context);
    if (bank) return bank;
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
    voices.clear();
    ctx?.close().catch(() => {});
  }

  function start(k, n, reduced) {
    const pending = warm();
    if (!pending) return;
    let active = true, landed = false, release, voice;
    async function play(offset, length, maxLag) {
      if (pending === desktop) {
        release?.();
        const level = volume();
        if (level) release = desktop.play(offset, length, level, maxLag);
        return;
      }
      const from = performance.now();
      try {
        const buffer = await pending, ctx = context;
        const lag = (performance.now() - from) / 1000;
        const level = volume();
        if (!active || !buffer || !level || pending !== bank || ctx?.state !== "running" || lag > maxLag) return;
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

  return { prime, warm, start, close };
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
    const response = await fetch((lib.assetURL || "") + path);
    if (!response.ok) throw new Error(String(response.status));
    const data = await response.arrayBuffer();
    if (!data.byteLength) throw new Error("宝石音效资源为空");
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
