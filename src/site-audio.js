const SITE_AUDIO_SRC = "https://res.cloudinary.com/dq7zxquky/video/upload/q_auto/f_auto/v1781525598/bgm_kooz8p.mp3";
const SITE_AUDIO_STATE_KEY = "k-dessert-site-audio";

function readAudioState() {
  try {
    return JSON.parse(localStorage.getItem(SITE_AUDIO_STATE_KEY) || "{}");
  } catch {
    return {};
  }
}

function writeAudioState(nextState) {
  const currentState = readAudioState();
  localStorage.setItem(SITE_AUDIO_STATE_KEY, JSON.stringify({
    ...currentState,
    ...nextState,
    updatedAt: Date.now(),
  }));
}

function ensureSiteAudio() {
  let audio = document.getElementById("site-audio");

  if (!audio) {
    audio = document.createElement("audio");
    audio.id = "site-audio";
    audio.loop = true;
    audio.autoplay = true;
    audio.preload = "auto";
    audio.setAttribute("aria-hidden", "true");
    audio.style.display = "none";
    document.body.append(audio);
  }

  if (!audio.src) {
    audio.src = audio.dataset.audioSrc || SITE_AUDIO_SRC;
  }

  return audio;
}

function restoreAudioTime(audio, state) {
  if (!Number.isFinite(state.currentTime)) return;

  const elapsed = state.wantsPlaying && state.updatedAt
    ? (Date.now() - state.updatedAt) / 1000
    : 0;
  const nextTime = Math.max(0, state.currentTime + elapsed);

  try {
    audio.currentTime = nextTime;
  } catch {
    audio.addEventListener("loadedmetadata", () => {
      audio.currentTime = nextTime;
    }, { once: true });
  }
}

export function initSiteAudio(options = {}) {
  const { playlistToggle, playlistMotion } = options;
  const audio = ensureSiteAudio();
  const state = readAudioState();
  let wantsPlaying = state.wantsPlaying ?? true;

  restoreAudioTime(audio, state);

  const syncPlaylistState = () => {
    if (!playlistToggle) return;

    playlistToggle.classList.toggle("is-playing", wantsPlaying);
    playlistToggle.setAttribute("aria-pressed", String(wantsPlaying));

    if (wantsPlaying) {
      playlistMotion?.resume();
    } else {
      playlistMotion?.drop();
    }
  };

  const save = () => {
    writeAudioState({
      wantsPlaying,
      currentTime: audio.currentTime || 0,
    });
  };

  const playAudio = () => {
    if (!audio.src) return;
    audio.play().catch(() => {
      // 브라우저 자동재생 정책에 막혀도 사용자가 켜둔 상태는 저장합니다.
    });
  };

  syncPlaylistState();
  if (wantsPlaying) {
    playAudio();
  } else {
    audio.pause();
  }

  if (playlistToggle && playlistToggle.dataset.audioBound !== "true") {
    playlistToggle.dataset.audioBound = "true";
    playlistToggle.addEventListener("click", () => {
      if (playlistToggle.dataset.suppressClick === "true") return;

      wantsPlaying = !wantsPlaying;
      syncPlaylistState();
      save();

      if (wantsPlaying) {
        playAudio();
      } else {
        audio.pause();
      }
    });
  }

  audio.addEventListener("play", save);
  audio.addEventListener("pause", save);
  window.addEventListener("pagehide", save);
  window.setInterval(save, 1000);
}

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("playlist-toggle")) return;
  initSiteAudio();
});
