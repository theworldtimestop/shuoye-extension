import { game, lib, _status } from "noname";

// 整个对局只解码一次。主机和客机各用本地音效设置，不等待下载、解码或音频设备。
export function createStoneSound(read, volume) {
  let context, bank, cancelPrime;
  const voices = new Set();

  function warm() {
    if (!volume() || document.hidden) return;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (context?.state === "suspended") context.resume().catch(() => {});
    if (bank) return bank;
    // 先返回播放句柄，让游戏登记飞行计时。重连首发时也不在技能调用栈中打开设备。
    const pending = Promise.resolve().then(read).then(bytes => {
      if (bank !== pending) return null;
      if (!volume() || document.hidden) {
        bank = null;
        return null;
      }
      context ??= new Audio({ latencyHint: "interactive" });
      if (context.state === "suspended") context.resume().catch(() => {});
      return context.decodeAudioData(bytes);
    }).catch(() => {
      if (bank === pending) bank = null;
      return null;
    });
    return bank = pending;
  }

  // 只给实际进场的持有者预热一次，避开第一张牌的结算和手套出现的首帧。
  function prime() {
    if (bank || cancelPrime || !volume() || document.hidden) return;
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
      const from = performance.now();
      try {
        const buffer = await pending, ctx = context;
        const lag = (performance.now() - from) / 1000;
        const level = volume();
        if (!active || !buffer || !level || pending !== bank || ctx?.state !== "running" ||
            document.hidden || lag > maxLag) return;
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

async function readStoneAudio() {
  const path = "extension/朔夜/audio/skill/shuoye_mb_stones.mp3";
  if (typeof game.readFile === "function") {
    const data = await game.promises.readFile(path);
    return ArrayBuffer.isView(data) ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data;
  }
  const response = await fetch(lib.assetURL + path);
  if (!response.ok) throw new Error(String(response.status));
  return response.arrayBuffer();
}

export const stoneSound = createStoneSound(readStoneAudio, () =>
  _status.over || lib.config.background_audio === false ? 0 : (lib.config.volumn_audio ?? 8) / 8
);
lib.onover.push(stoneSound.close);
