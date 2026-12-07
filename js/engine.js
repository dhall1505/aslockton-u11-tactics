import { createBoard } from "./pitch.js";

const PHASE = {
  shape: "Get set",
  with: "With the ball",
  without: "Without the ball",
  lose: "We lose it",
  win: "We win it",
  restart: "Restart",
  safe: "Safe in our third",
  forward: "Play forward",
};

function wordCount(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function holdMs(text) {
  return Math.max(3200, Math.round((wordCount(text) / 2.5) * 1000));
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let activePlayer = null;
let voicesReady = null;

function loadVoices() {
  if (!("speechSynthesis" in window)) return Promise.resolve([]);
  if (!voicesReady) {
    voicesReady = new Promise((resolve) => {
      const have = speechSynthesis.getVoices();
      if (have.length) {
        resolve(have);
        return;
      }
      const done = () => resolve(speechSynthesis.getVoices());
      speechSynthesis.addEventListener("voiceschanged", done, { once: true });
      setTimeout(done, 800);
    });
  }
  return voicesReady;
}

function pickVoice(list) {
  return (
    list.find((v) => /en-GB/i.test(v.lang) && /male|daniel|rishi|arthur|george/i.test(v.name)) ||
    list.find((v) => /en-GB/i.test(v.lang)) ||
    list.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}

async function probe(url) {
  try {
    const res = await fetch(url);
    if (res.body) await res.body.cancel();
    return res.ok;
  } catch {
    return false;
  }
}

export async function detectAudio(id) {
  if (await probe("audio/" + id + "-1.mp3")) return "clips";
  if (await probe("audio/" + id + ".mp3")) return "full";
  return "captions";
}

export function mountPlayer(host, animation, frames) {
  const steps = animation.steps;
  host.innerHTML = "";
  host.classList.add("player");

  const phase = document.createElement("p");
  phase.className = "phase";
  const caption = document.createElement("p");
  caption.className = "step-caption";
  caption.setAttribute("aria-live", "polite");

  const boardHost = document.createElement("div");
  boardHost.className = "board";
  const boardApi = createBoard(boardHost);

  const controls = document.createElement("div");
  controls.className = "controls";
  const playBtn = button("Play", "play-btn");
  const replayBtn = button("Replay", "replay-btn");
  const muteBtn = button("Mute", "mute-btn");
  const speakBtn = button("Speak lines", "speak-btn");
  controls.append(playBtn, replayBtn, muteBtn, speakBtn);

  const dots = document.createElement("div");
  dots.className = "dots";
  dots.setAttribute("role", "group");
  dots.setAttribute("aria-label", "Animation steps");

  const voice = document.createElement("p");
  voice.className = "voice-note";

  const legend = document.createElement("ul");
  legend.className = "legend";
  legend.innerHTML =
    '<li><i class="swatch us"></i> Us</li>' +
    '<li><i class="swatch them"></i> Them</li>' +
    '<li><i class="swatch ball"></i> Ball</li>' +
    "<li>SH Shield · LK Link</li>";

  host.append(phase, caption, boardHost, controls, dots, voice, legend);

  const audio = new Audio();
  audio.preload = "auto";

  const state = {
    index: 0,
    playing: false,
    paused: false,
    finished: false,
    run: 0,
    mode: "captions",
    muted: localStorage.getItem("aofc-mute") === "1",
    speak: localStorage.getItem("aofc-speak") === "1",
    bounds: null,
    clipEnded: false,
    utterDone: false,
    mediaError: false,
  };
  audio.muted = state.muted;

  const dotButtons = steps.map((step, index) => {
    const b = button("", "dot");
    b.setAttribute("aria-label", "Step " + step.n + " of " + steps.length);
    b.addEventListener("click", () => jump(index));
    dots.append(b);
    return b;
  });

  function button(text, className) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = className;
    b.textContent = text;
    return b;
  }

  function show(index, animate = true) {
    const step = steps[index];
    const frame = frames[step.keyframe];
    phase.textContent = "Step " + step.n + " of " + steps.length + " · " + (PHASE[step.phase] || "Watch");
    caption.textContent = step.say;
    host.dataset.step = String(step.n);
    host.dataset.keyframe = step.keyframe;
    if (boardApi) boardApi.set(frame, { animate });
    dotButtons.forEach((b, i) => {
      if (i === index) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }

  function updateButtons() {
    playBtn.textContent = state.playing && !state.paused ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", state.playing && !state.paused ? "true" : "false");
    muteBtn.textContent = state.muted ? "Unmute" : "Mute";
    muteBtn.setAttribute("aria-pressed", state.muted ? "true" : "false");
    speakBtn.hidden = state.mode !== "captions";
    speakBtn.textContent = state.speak ? "Speaking on" : "Speak lines";
    speakBtn.setAttribute("aria-pressed", state.speak ? "true" : "false");
    if (state.mode === "clips" || state.mode === "full") voice.textContent = "Coach voice ready";
    else voice.textContent = "Captions only — voice file not added yet";
  }

  function stopSound() {
    audio.pause();
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  }

  function startMedia(step) {
    state.clipEnded = false;
    state.utterDone = false;
    state.mediaError = false;
    audio.onended = null;
    audio.onerror = null;
    if (state.muted && state.mode !== "captions") {
      /* Muted still follows the audio clock when a file exists. */
    }
    if (state.mode === "clips") {
      const url = "audio/" + animation.id + "-" + step.n + ".mp3";
      if (!audio.src.endsWith("/" + url) && !audio.src.endsWith(url)) audio.src = url;
      else if (audio.ended) audio.currentTime = 0;
      audio.muted = state.muted;
      audio.onended = () => {
        state.clipEnded = true;
      };
      audio.onerror = () => {
        state.mediaError = true;
      };
      const pending = audio.play();
      if (pending) pending.catch(() => {
        state.mediaError = true;
      });
      return "clips";
    }
    if (state.mode === "full") {
      const url = "audio/" + animation.id + ".mp3";
      if (!audio.src.endsWith(url)) audio.src = url;
      audio.muted = state.muted;
      const pending = audio.play();
      if (pending) pending.catch(() => {
        state.mediaError = true;
      });
      if (!state.bounds && Number.isFinite(audio.duration)) computeBounds();
      audio.onloadedmetadata = () => computeBounds();
      audio.onended = () => {
        state.clipEnded = true;
      };
      return "full";
    }
    if (state.speak && !state.muted && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(step.say);
      utter.lang = "en-GB";
      utter.rate = 0.95;
      loadVoices().then((list) => {
        const voicePick = pickVoice(list);
        if (voicePick) utter.voice = voicePick;
      });
      utter.onend = () => {
        state.utterDone = true;
      };
      utter.onerror = () => {
        state.mediaError = true;
      };
      speechSynthesis.cancel();
      speechSynthesis.speak(utter);
      return "speech";
    }
    return "timer";
  }

  function computeBounds() {
    const weights = steps.map((step) => Math.max(1, wordCount(step.say)));
    const total = weights.reduce((sum, n) => sum + n, 0);
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const bounds = [0];
    let acc = 0;
    for (const weight of weights) {
      acc += weight;
      bounds.push((acc / total) * duration);
    }
    state.bounds = bounds;
  }

  async function drive(mode, step, runId) {
    let running = 0;
    let slice = performance.now();
    const limit = holdMs(step.say);
    while (state.run === runId && state.playing) {
      if (state.paused) {
        if (slice) {
          running += performance.now() - slice;
          slice = 0;
        }
        if (!audio.paused && (mode === "clips" || mode === "full")) audio.pause();
        if (mode === "speech" && speechSynthesis.speaking && speechSynthesis.pause) speechSynthesis.pause();
        await sleep(70);
        continue;
      }
      if (!slice) {
        slice = performance.now();
        if ((mode === "clips" || mode === "full") && audio.paused && !audio.ended) {
          audio.play().catch(() => {
            state.mediaError = true;
          });
        }
        if (mode === "speech" && speechSynthesis.paused && speechSynthesis.resume) speechSynthesis.resume();
      }
      const elapsed = running + (performance.now() - slice);
      if (mode === "clips") {
        if (state.clipEnded || state.mediaError) {
          if (state.mediaError && elapsed < limit) {
            mode = "timer";
            continue;
          }
          if (elapsed < 900) {
            await sleep(70);
            continue;
          }
          return;
        }
      } else if (mode === "full") {
        if (!state.bounds && Number.isFinite(audio.duration)) computeBounds();
        const end = state.bounds ? state.bounds[state.index + 1] : null;
        if (state.clipEnded && state.index >= steps.length - 1) return;
        if (end != null && audio.currentTime >= end - 0.08) return;
        if (state.mediaError) mode = "timer";
      } else if (mode === "speech") {
        if (state.utterDone) return;
        if (state.mediaError || elapsed > limit * 1.8) return;
      } else if (elapsed >= limit) {
        return;
      }
      if (elapsed > 45000) return;
      await sleep(70);
    }
  }

  async function run(runId) {
    while (state.run === runId && state.playing && state.index < steps.length) {
      show(state.index, true);
      const step = steps[state.index];
      const mode = startMedia(step);
      await drive(mode, step, runId);
      if (state.run !== runId || !state.playing) return;
      if (state.mode !== "full") stopSound();
      state.index += 1;
    }
    if (state.run !== runId) return;
    state.playing = false;
    state.paused = false;
    state.finished = true;
    state.index = Math.min(state.index, steps.length - 1);
    if (state.index < 0) state.index = 0;
    show(state.index, false);
    updateButtons();
  }

  function play() {
    if (activePlayer && activePlayer !== api) activePlayer.pause();
    activePlayer = api;
    if (state.playing && !state.paused) {
      state.paused = true;
      updateButtons();
      return;
    }
    if (state.playing && state.paused) {
      state.paused = false;
      updateButtons();
      return;
    }
    if (state.finished) state.index = 0;
    state.finished = false;
    state.paused = false;
    state.playing = true;
    state.run += 1;
    if (state.mode === "full") {
      if (state.index === 0) audio.currentTime = 0;
      else if (state.bounds) audio.currentTime = state.bounds[state.index] || 0;
    }
    updateButtons();
    run(state.run);
  }

  function pause() {
    if (!state.playing) return;
    state.paused = true;
    updateButtons();
  }

  function replay() {
    if (activePlayer && activePlayer !== api) activePlayer.pause();
    activePlayer = api;
    stopSound();
    state.run += 1;
    state.index = 0;
    state.finished = false;
    state.paused = false;
    state.playing = true;
    if (state.mode === "full") audio.currentTime = 0;
    updateButtons();
    run(state.run);
  }

  function jump(index) {
    const wasPlaying = state.playing && !state.paused;
    stopSound();
    state.run += 1;
    state.index = index;
    state.finished = false;
    state.paused = false;
    show(index, true);
    if (wasPlaying) {
      state.playing = true;
      if (state.mode === "full" && state.bounds) audio.currentTime = state.bounds[index] || 0;
      run(state.run);
    } else {
      state.playing = false;
    }
    updateButtons();
  }

  playBtn.addEventListener("click", play);
  replayBtn.addEventListener("click", replay);
  muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    audio.muted = state.muted;
    localStorage.setItem("aofc-mute", state.muted ? "1" : "0");
    if (state.muted && "speechSynthesis" in window) speechSynthesis.cancel();
    updateButtons();
  });
  speakBtn.addEventListener("click", () => {
    state.speak = !state.speak;
    localStorage.setItem("aofc-speak", state.speak ? "1" : "0");
    updateButtons();
  });

  function onKey(event) {
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    if (!host.isConnected) return;
    if (event.key === " " && document.activeElement === document.body) {
      event.preventDefault();
      play();
    }
  }
  document.addEventListener("keydown", onKey);

  const api = {
    play,
    pause() {
      state.paused = true;
      state.playing = state.playing;
      stopSound();
      state.run += 1;
      state.playing = false;
      updateButtons();
    },
    destroy() {
      state.run += 1;
      state.playing = false;
      stopSound();
      document.removeEventListener("keydown", onKey);
      if (boardApi) boardApi.destroy();
      if (activePlayer === api) activePlayer = null;
    },
  };

  show(0, false);
  updateButtons();
  detectAudio(animation.id).then((mode) => {
    state.mode = mode;
    updateButtons();
  });
  return api;
}
