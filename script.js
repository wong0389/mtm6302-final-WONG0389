"use strict";

const STORAGE_KEY = "mtm6302-lofi-study-app";

const PLAYLISTS = [
  { id: "pl-1", title: "Rainy Night Lo-Fi", art: "☂", artClass: "art-rain", videoId: "jfKfPfyJRdk" },
  { id: "pl-2", title: "Coffee Shop Beats", art: "☕", artClass: "art-coffee", videoId: "5qap5aO4i9A" },
  { id: "pl-3", title: "Cozy Synth Study", art: "✦", artClass: "art-cozy", videoId: "lTRiuFIWV54" },
  { id: "pl-4", title: "Late Night Chill", art: "☾", artClass: "art-night", videoId: "DWcJFN4z9yg" },
  { id: "pl-5", title: "Soft Piano & Rain", art: "♫", artClass: "art-piano", videoId: "rUxyKA_-grg" }
];

function createDefaultState() {
  return {
    hasVisited: false,
    selectedPlaylistId: "pl-1",
    isMuted: false,
    volume: 70,
    studyMinutes: 25,
    breakMinutes: 5,
    tabReminderEnabled: true,
    tasks: []
  };
}

let appState = createDefaultState();
let timerMode = "study";
let remainingSeconds = appState.studyMinutes * 60;
let isTimerRunning = false;
let timerIntervalId = null;
let isPlaying = false;
let pausedByTabLeave = false;
let youtubePlayer = null;

const $ = (id) => document.getElementById(id);
const dom = {
  playlistList: $("playlist-list"),
  playerArt: $("player-art"),
  playerTitle: $("player-title"),
  playerStatus: $("player-status"),
  playPause: $("btn-play-pause"),
  previous: $("btn-previous"),
  next: $("btn-next"),
  mute: $("btn-mute"),
  volume: $("volume-slider"),
  timerDisplay: $("timer-display"),
  timerProgress: $("timer-progress-circle"),
  timerCaption: $("timer-caption"),
  studyMode: $("btn-study-mode"),
  breakMode: $("btn-break-mode"),
  studyInput: $("input-study"),
  breakInput: $("input-break"),
  durationError: $("duration-error"),
  timerToggle: $("btn-timer-toggle"),
  timerReset: $("btn-timer-reset"),
  timerStatus: $("timer-status"),
  todoForm: $("todo-form"),
  todoInput: $("todo-input"),
  todoError: $("todo-error"),
  todoList: $("todo-list"),
  taskCount: $("task-count"),
  clearTasks: $("btn-clear-tasks"),
  todoStatus: $("todo-status"),
  reminder: $("toggle-tab-reminder"),
  reminderState: $("reminder-state"),
  resetAll: $("btn-reset-all"),
  globalStatus: $("global-status"),
  welcomeOverlay: $("welcome-overlay"),
  musicOn: $("btn-music-on"),
  startMuted: $("btn-start-muted"),
  welcomeBack: $("welcome-back"),
  dismissWelcomeBack: $("dismiss-welcome-back")
};

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    appState = createDefaultState();
    dom.welcomeOverlay.hidden = false;
    return;
  }

  try {
    const saved = JSON.parse(raw);
    const defaults = createDefaultState();
    appState = {
      hasVisited: typeof saved.hasVisited === "boolean" ? saved.hasVisited : defaults.hasVisited,
      selectedPlaylistId: PLAYLISTS.some((item) => item.id === saved.selectedPlaylistId) ? saved.selectedPlaylistId : defaults.selectedPlaylistId,
      isMuted: typeof saved.isMuted === "boolean" ? saved.isMuted : defaults.isMuted,
      volume: clampNumber(saved.volume, 0, 100, 70),
      studyMinutes: clampNumber(saved.studyMinutes, 1, 180, 25),
      breakMinutes: clampNumber(saved.breakMinutes, 1, 180, 5),
      tabReminderEnabled: typeof saved.tabReminderEnabled === "boolean" ? saved.tabReminderEnabled : defaults.tabReminderEnabled,
      tasks: Array.isArray(saved.tasks) ? saved.tasks.filter((task) =>
        task && typeof task.id === "number" && typeof task.text === "string" && typeof task.completed === "boolean"
      ) : []
    };
  } catch (_error) {
    appState = createDefaultState();
    dom.globalStatus.textContent = "Saved settings could not be restored.";
  }

  if (!appState.hasVisited) dom.welcomeOverlay.hidden = false;
}

function saveState() {
  const persistent = {
    hasVisited: appState.hasVisited,
    selectedPlaylistId: appState.selectedPlaylistId,
    isMuted: appState.isMuted,
    volume: appState.volume,
    studyMinutes: appState.studyMinutes,
    breakMinutes: appState.breakMinutes,
    tabReminderEnabled: appState.tabReminderEnabled,
    tasks: appState.tasks
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persistent));
}

function getSelectedPlaylist() {
  return PLAYLISTS.find((playlist) => playlist.id === appState.selectedPlaylistId) || PLAYLISTS[0];
}

function renderPlaylists() {
  dom.playlistList.querySelectorAll(".playlist-card").forEach((card) => {
    const active = card.dataset.playlistId === appState.selectedPlaylistId;
    card.classList.toggle("is-active", active);
    card.setAttribute("aria-pressed", String(active));
  });
}

function renderPlayer() {
  const playlist = getSelectedPlaylist();
  dom.playerArt.className = `player-art ${playlist.artClass}`;
  dom.playerArt.textContent = playlist.art;
  dom.playerTitle.textContent = playlist.title;
  dom.volume.value = appState.volume;
  dom.playPause.textContent = isPlaying ? "Ⅱ" : "▶";
  dom.playPause.setAttribute("aria-label", isPlaying ? "Pause music" : "Play music");
  dom.mute.textContent = appState.isMuted || appState.volume === 0 ? "×" : "◖))";
  dom.mute.setAttribute("aria-label", appState.isMuted ? "Unmute audio" : "Mute audio");
  if (!isPlaying && dom.playerStatus.textContent === "") {
    dom.playerStatus.textContent = "Choose Music On to begin";
  }
}

function renderTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  dom.timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  dom.timerCaption.textContent = timerMode === "study" ? "Time to focus" : "Time to rest";

  dom.studyMode.classList.toggle("is-selected", timerMode === "study");
  dom.breakMode.classList.toggle("is-selected", timerMode === "break");
  dom.studyMode.setAttribute("aria-pressed", String(timerMode === "study"));
  dom.breakMode.setAttribute("aria-pressed", String(timerMode === "break"));

  const duration = (timerMode === "study" ? appState.studyMinutes : appState.breakMinutes) * 60;
  const fraction = duration > 0 ? Math.max(0, remainingSeconds / duration) : 0;
  dom.timerProgress.style.strokeDashoffset = String(603.2 * (1 - fraction));
  dom.timerToggle.innerHTML = isTimerRunning ? "Ⅱ <span>Pause</span>" : "▶ <span>Start</span>";
  dom.timerToggle.setAttribute("aria-label", isTimerRunning ? "Pause timer" : "Start timer");
}

function renderTasks() {
  dom.todoList.replaceChildren();
  if (appState.tasks.length === 0) {
    const li = document.createElement("li");
    li.className = "empty-state";
    li.id = "empty-task-state";
    li.innerHTML = '<span class="empty-icon" aria-hidden="true">✎</span><strong>A clear mind starts with a little list.</strong><span>Add your first task above.</span>';
    dom.todoList.appendChild(li);
  } else {
    appState.tasks.forEach((task) => {
      const li = document.createElement("li");
      li.className = `task-item${task.completed ? " is-complete" : ""}`;
      li.dataset.taskId = String(task.id);
      li.innerHTML = `<input type="checkbox" ${task.completed ? "checked" : ""} aria-label="Mark task complete"><span class="task-text"></span><button class="remove-task" type="button" aria-label="Remove task">×</button>`;
      li.querySelector(".task-text").textContent = task.text;
      dom.todoList.appendChild(li);
    });
  }

  const remaining = appState.tasks.filter((task) => !task.completed).length;
  dom.taskCount.textContent = `${remaining} remaining · ${appState.tasks.length} total`;
}

function renderReminder() {
  dom.reminder.checked = appState.tabReminderEnabled;
  dom.reminderState.textContent = appState.tabReminderEnabled ? "On" : "Off";
}

function renderAll() {
  renderPlaylists();
  renderPlayer();
  renderTimer();
  renderTasks();
  renderReminder();
  dom.studyInput.value = appState.studyMinutes;
  dom.breakInput.value = appState.breakMinutes;
}

function loadYoutubePlayer() {
  const playlist = getSelectedPlaylist();
  if (youtubePlayer && typeof youtubePlayer.cueVideoById === "function") {
    youtubePlayer.cueVideoById(playlist.videoId);
    if (appState.isMuted) youtubePlayer.mute();
    else youtubePlayer.unMute();
    youtubePlayer.setVolume(appState.volume);
  }
}

window.onYouTubeIframeAPIReady = function () {
  youtubePlayer = new YT.Player("youtube-player", {
    height: "1",
    width: "1",
    videoId: getSelectedPlaylist().videoId,
    playerVars: { autoplay: 0, controls: 0, rel: 0 },
    events: {
      onReady(event) {
        event.target.setVolume(appState.volume);
        if (appState.isMuted || appState.volume === 0) event.target.mute();
      },
      onStateChange(event) {
        if (event.data === YT.PlayerState.PLAYING) {
          isPlaying = true;
          dom.playerStatus.textContent = "Playing";
        } else if (event.data === YT.PlayerState.PAUSED) {
          isPlaying = false;
          dom.playerStatus.textContent = "Paused";
        }
        renderPlayer();
      },
      onError() {
        dom.playerStatus.textContent = "Playlist unavailable. Please try another playlist";
      }
    }
  });
};

function selectPlaylist(id) {
  if (!PLAYLISTS.some((playlist) => playlist.id === id) || id === appState.selectedPlaylistId) return;
  appState.selectedPlaylistId = id;
  dom.playerStatus.textContent = "Loading playlist...";
  renderPlaylists();
  renderPlayer();
  saveState();
  if (youtubePlayer && typeof youtubePlayer.loadVideoById === "function") {
    youtubePlayer.loadVideoById(getSelectedPlaylist().videoId);
    if (appState.isMuted || appState.volume === 0) youtubePlayer.mute();
    else youtubePlayer.unMute();
  }
}

function changePlaylist(direction) {
  const index = PLAYLISTS.findIndex((playlist) => playlist.id === appState.selectedPlaylistId);
  const nextIndex = (index + direction + PLAYLISTS.length) % PLAYLISTS.length;
  selectPlaylist(PLAYLISTS[nextIndex].id);
}

function togglePlayPause() {
  if (!youtubePlayer) {
    dom.playerStatus.textContent = "Player is still loading";
    return;
  }
  if (isPlaying) {
    youtubePlayer.pauseVideo();
  } else {
    youtubePlayer.playVideo();
  }
}

function validateDuration(mode, rawValue) {
  const number = Number(rawValue);
  if (!Number.isInteger(number) || number < 1 || number > 180) {
    dom.durationError.textContent = "Enter a whole number from 1 to 180.";
    return false;
  }

  dom.durationError.textContent = "";
  if (mode === "study") appState.studyMinutes = number;
  else appState.breakMinutes = number;
  if (!isTimerRunning && timerMode === mode) {
    remainingSeconds = number * 60;
    renderTimer();
  }
  saveState();
  return true;
}

function setTimerMode(mode) {
  if (mode !== "study" && mode !== "break") return;
  if (isTimerRunning) {
    clearInterval(timerIntervalId);
    isTimerRunning = false;
  }
  timerMode = mode;
  remainingSeconds = (mode === "study" ? appState.studyMinutes : appState.breakMinutes) * 60;
  dom.timerStatus.textContent = mode === "study" ? "Ready to focus." : "Ready for a break.";
  renderTimer();
}

function toggleTimer() {
  if (isTimerRunning) {
    clearInterval(timerIntervalId);
    isTimerRunning = false;
    dom.timerStatus.textContent = "Timer paused.";
  } else {
    if (!validateDuration("study", dom.studyInput.value) || !validateDuration("break", dom.breakInput.value)) return;
    remainingSeconds = remainingSeconds > 0 ? remainingSeconds : (timerMode === "study" ? appState.studyMinutes : appState.breakMinutes) * 60;
    isTimerRunning = true;
    dom.timerStatus.textContent = timerMode === "study" ? "Focus session in progress." : "Break in progress.";
    timerIntervalId = setInterval(handleTimerTick, 1000);
  }
  renderTimer();
}

function handleTimerTick() {
  remainingSeconds -= 1;
  if (remainingSeconds <= 0) {
    clearInterval(timerIntervalId);
    isTimerRunning = false;
    timerMode = timerMode === "study" ? "break" : "study";
    remainingSeconds = (timerMode === "study" ? appState.studyMinutes : appState.breakMinutes) * 60;
    dom.timerStatus.textContent = timerMode === "break" ? "Study complete. Time for a break." : "Break complete. Time to focus.";
  }
  renderTimer();
}

function resetTimer() {
  if (timerIntervalId) clearInterval(timerIntervalId);
  isTimerRunning = false;
  remainingSeconds = (timerMode === "study" ? appState.studyMinutes : appState.breakMinutes) * 60;
  dom.timerStatus.textContent = "Timer reset";
  renderTimer();
}

function addTask(rawText) {
  const text = rawText.trim();
  if (!text) {
    dom.todoError.textContent = "Enter a task first.";
    return;
  }
  if (text.length > 100) {
    dom.todoError.textContent = "Keep tasks to 100 characters or less.";
    return;
  }
  dom.todoError.textContent = "";
  appState.tasks.push({ id: Date.now(), text, completed: false });
  dom.todoInput.value = "";
  dom.todoStatus.textContent = "Task added";
  renderTasks();
  saveState();
}

function resetAll() {
  if (timerIntervalId) clearInterval(timerIntervalId);
  isTimerRunning = false;
  timerMode = "study";
  remainingSeconds = 25 * 60;
  isPlaying = false;
  pausedByTabLeave = false;
  if (youtubePlayer && typeof youtubePlayer.pauseVideo === "function") youtubePlayer.pauseVideo();
  localStorage.removeItem(STORAGE_KEY);
  appState = createDefaultState();
  dom.welcomeBack.hidden = true;
  dom.durationError.textContent = "";
  dom.todoError.textContent = "";
  dom.timerStatus.textContent = "";
  dom.playerStatus.textContent = "Choose Music On to begin";
  dom.globalStatus.textContent = "All settings reset to defaults";
  renderAll();
  if (youtubePlayer && typeof youtubePlayer.cueVideoById === "function") {
    youtubePlayer.cueVideoById(PLAYLISTS[0].videoId);
  }
}

loadState();
remainingSeconds = appState.studyMinutes * 60;
dom.studyInput.value = appState.studyMinutes;
dom.breakInput.value = appState.breakMinutes;
renderAll();

dom.playlistList.addEventListener("click", (event) => {
  const card = event.target.closest(".playlist-card");
  if (card) selectPlaylist(card.dataset.playlistId);
});
dom.playPause.addEventListener("click", togglePlayPause);
dom.previous.addEventListener("click", () => changePlaylist(-1));
dom.next.addEventListener("click", () => changePlaylist(1));
dom.volume.addEventListener("input", () => {
  appState.volume = clampNumber(dom.volume.value, 0, 100, appState.volume);
  appState.isMuted = appState.volume === 0;
  if (youtubePlayer) {
    youtubePlayer.setVolume(appState.volume);
    if (appState.isMuted) youtubePlayer.mute();
  }
  renderPlayer();
  saveState();
});
dom.mute.addEventListener("click", () => {
  appState.isMuted = !appState.isMuted;
  if (youtubePlayer) {
    if (appState.isMuted) youtubePlayer.mute();
    else youtubePlayer.unMute();
  }
  renderPlayer();
  saveState();
});

dom.studyMode.addEventListener("click", () => setTimerMode("study"));
dom.breakMode.addEventListener("click", () => setTimerMode("break"));
dom.studyInput.addEventListener("change", () => validateDuration("study", dom.studyInput.value));
dom.breakInput.addEventListener("change", () => validateDuration("break", dom.breakInput.value));
dom.timerToggle.addEventListener("click", toggleTimer);
dom.timerReset.addEventListener("click", resetTimer);

dom.todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(dom.todoInput.value);
});
dom.todoList.addEventListener("change", (event) => {
  if (!event.target.matches('input[type="checkbox"]')) return;
  const item = event.target.closest(".task-item");
  const id = Number(item.dataset.taskId);
  const task = appState.tasks.find((entry) => entry.id === id);
  if (task) {
    task.completed = event.target.checked;
    dom.todoStatus.textContent = task.completed ? "Task completed" : "Task reopened";
    renderTasks();
    saveState();
  }
});
dom.todoList.addEventListener("click", (event) => {
  const button = event.target.closest(".remove-task");
  if (!button) return;
  const item = button.closest(".task-item");
  const id = Number(item.dataset.taskId);
  appState.tasks = appState.tasks.filter((task) => task.id !== id);
  dom.todoStatus.textContent = "Task removed";
  renderTasks();
  saveState();
});
dom.clearTasks.addEventListener("click", () => {
  appState.tasks = [];
  dom.todoStatus.textContent = "Tasks cleared";
  renderTasks();
  saveState();
});

dom.reminder.addEventListener("change", () => {
  appState.tabReminderEnabled = dom.reminder.checked;
  renderReminder();
  saveState();
});
dom.resetAll.addEventListener("click", resetAll);

dom.musicOn.addEventListener("click", () => {
  appState.hasVisited = true;
  appState.isMuted = false;
  saveState();
  dom.welcomeOverlay.hidden = true;
  if (youtubePlayer) {
    youtubePlayer.unMute();
    youtubePlayer.setVolume(appState.volume);
    youtubePlayer.playVideo();
  } else {
    dom.playerStatus.textContent = "Player is still loading";
  }
  renderPlayer();
});
dom.startMuted.addEventListener("click", () => {
  appState.hasVisited = true;
  appState.isMuted = true;
  saveState();
  dom.welcomeOverlay.hidden = true;
  if (youtubePlayer) {
    youtubePlayer.cueVideoById(getSelectedPlaylist().videoId);
    youtubePlayer.setVolume(appState.volume);
    youtubePlayer.mute();
  }
  dom.playerStatus.textContent = "Paused";
  renderPlayer();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    if (appState.tabReminderEnabled && isPlaying && youtubePlayer) {
      youtubePlayer.pauseVideo();
      pausedByTabLeave = true;
      document.title = "HEY come back :(";
    }
  } else {
    document.title = "Lo-Fi Study Web Page";
    if (pausedByTabLeave) {
      dom.welcomeBack.hidden = false;
      pausedByTabLeave = false;
    }
  }
});
dom.dismissWelcomeBack.addEventListener("click", () => {
  dom.welcomeBack.hidden = true;
});

document.title = "Lo-Fi Study Web Page";

const youtubeApi = document.createElement("script");
youtubeApi.src = "https://www.youtube.com/iframe_api";
youtubeApi.async = true;
document.head.appendChild(youtubeApi);
