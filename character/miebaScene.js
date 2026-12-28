import { lib, game, ui, _status } from "noname";

const track = "extension/朔夜/audio/bgm/shuoye_mb_avengers.mp3";
const snapStart = 85; // 1:25
const poster = "extension/朔夜/image/shuoye_mb_background.jpg";
let playing, backdrop;

function sameTrack(src) {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) return false;
  const file = src.split(/[?#]/)[0].split("/").pop().replaceAll("%20", " ").toLowerCase();
  return file === "shuoye_mb_avengers.mp3" || file === "alan silvestri - the avengers.mp3";
}

// 保留引擎的音频元素，音量滑块、静音和各端自己的歌单继续生效。
function playTheme(snap = false) {
  const audio = ui.backgroundMusic;
  if (playing && (!playing.owns() || lib.config.background_music === "music_off")) playing.close();
  if (!audio || lib.config.background_music === "music_off") return;
  if (sameTrack(audio.src) && !audio.ended && !audio.error) {
    const current = playing;
    // 已在播主题曲时直接定位，保留最初被暂停的曲目和进度。
    if (snap) audio.currentTime = snapStart;
    if (audio.paused) audio.play()?.catch(() => current?.close());
    return;
  }
  // 曲终恰逢新回合时直接沿用原曲快照。若先恢复再换曲，浏览器可能把待定位的秒数带给新曲。
  const previous = playing?.previous ?? {
    src: audio.getAttribute("src"),
    time: audio.ended ? 0 : audio.currentTime,
    paused: audio.paused,
    loop: audio.loop,
    rate: audio.playbackRate
  };
  playing?.close(false);
  const source = lib.assetURL + track;
  let timer;
  const session = {
    previous,
    owns: () => ui.backgroundMusic === audio && audio.getAttribute("src") === source,
    close(restore = true) {
      if (playing !== session) return;
      playing = null;
      clearTimeout(timer);
      audio.removeEventListener("ended", ended, true);
      audio.removeEventListener("error", failed);
      audio.removeEventListener("loadstart", changed);
      audio.removeEventListener("playing", started);
      // 玩家或另一名武将已换曲，不能在这里把新曲顶掉。
      if (!restore || !session.owns()) return;
      audio.loop = previous.loop;
      if (!previous.src || lib.config.background_music === "music_off") {
        audio.removeAttribute("src");
        audio.load();
        return;
      }
      audio.src = previous.src;
      audio.playbackRate = previous.rate;
      // 在 loadedmetadata 前赋值，浏览器会在资源可用时从这个时间开始。
      audio.currentTime = previous.time;
      if (previous.paused) audio.pause();
      else audio.play()?.catch(() => {});
    }
  };
  function ended(event) {
    // 只拦本曲的结束事件，避免引擎先抽取下一首随机 BGM。
    if (session.owns()) event.stopImmediatePropagation();
    session.close();
  }
  function changed() {
    if (!session.owns()) session.close();
  }
  function failed() {
    session.close();
  }
  function started() {
    clearTimeout(timer);
  }
  playing = session;
  audio.addEventListener("ended", ended, true);
  audio.addEventListener("error", failed);
  audio.addEventListener("loadstart", changed);
  audio.addEventListener("playing", started);
  timer = setTimeout(failed, 15000);
  try {
    if (snap) audio.pause();
    audio.loop = false;
    audio.src = source;
    audio.currentTime = snap ? snapStart : 0;
    audio.playbackRate = 1;
    audio.play()?.catch(failed);
  } catch {
    failed();
  }
}

function showPoster() {
  const node = ui.background;
  if (!node || backdrop?.node === node) return;
  const style = node.style;
  const previous = { backgroundImage: style.backgroundImage, backgroundSize: style.backgroundSize, backgroundPosition: style.backgroundPosition };
  node.setBackgroundImage(poster);
  style.backgroundSize = "cover";
  style.backgroundPosition = "50% 50%";
  backdrop = { node, previous, image: style.backgroundImage };
}

// 音乐、进度、背景均为各端本地状态，不通过联机包传送媒体或 DOM。
function changeScene(cue) {
  if (cue === "stop") {
    // 终局会在 dieAfter 停止后续事件，双方都要确认最后一名阵亡者的化灰状态。
    for (const target of game.dead) {
      if (target.dataset.shuoyeMbDust === "pending") lib.shuoyeMB?.fadeTitanDead?.(target);
    }
    delete _status.shuoyeMbScene;
    delete _status.shuoyeMbEntered;
    if (_status.postReconnect) delete _status.postReconnect.shuoyeMbScene;
    if (backdrop && ui.background === backdrop.node && backdrop.node.style.backgroundImage === backdrop.image) {
      Object.assign(backdrop.node.style, backdrop.previous);
    }
    backdrop = null;
    playing?.close();
    return;
  }
  _status.shuoyeMbScene = true;
  if (cue === "first" || cue === "poster") showPoster();
  if (cue !== "poster") playTheme(cue === "snap");
}

export function applyScene(cue) {
  try {
    changeScene(cue);
  } catch (error) {
    console.warn("朔夜·灭霸场景", error);
  }
}

function cueScene(player, cue) {
  if (game.online || _status.video) return;
  if (cue === "first") {
    _status.shuoyeMbEntered = true;
    if (_status.connectMode && _status.postReconnect) {
      _status.postReconnect.shuoyeMbScene = [function () {
        lib.shuoyeMB?.scene?.("poster");
      }];
    }
  }
  game.broadcastAll(function (cue) {
    lib.shuoyeMB?.scene?.(cue);
  }, cue);
  game.addVideo("shuoyeMbScene", player, cue);
}

export const sceneSkill = {
  charlotte: true,
  silent: true,
  forced: true,
  firstDo: true,
  trigger: { player: "phaseBegin" },
  filter(event, player) {
    return player.storage.shuoye_mb_scene_round !== (game.roundNumber ?? 0);
  },
  async content(event, trigger, player) {
    player.storage.shuoye_mb_scene_round = game.roundNumber ?? 0;
    cueScene(player, _status.shuoyeMbEntered ? "music" : "first");
  }
};

game.videoContent.shuoyeMbScene = (player, cue) => applyScene(cue);
lib.onover.push(() => {
  // 联机客机的 game.over 会提前返回，由房主通知客机一并还原。
  const notify = _status.shuoyeMbScene && _status.connectMode && !game.online;
  applyScene("stop");
  if (notify) {
    game.broadcast(function () {
      lib.shuoyeMB?.scene?.("stop");
    });
  }
});
