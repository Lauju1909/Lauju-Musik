const CATALOG_URLS = [
  "https://raw.githubusercontent.com/Lauju1909/Lauju-Musik/main/songs.json",
  "https://cdn.jsdelivr.net/gh/Lauju1909/Lauju-Musik@main/songs.json"
];
const STORAGE_CATALOG_KEY = "lauju_musik_catalog_v1";
const STORAGE_FEEDBACK_KEY = "lauju_musik_feedback_v1";
const STORAGE_LANG_KEY = "lauju_musik_lang_v1";
const STORAGE_CONTRAST_KEY = "lauju_musik_contrast_v1";
const STORAGE_FONT_KEY = "lauju_musik_font_v1";
const STORAGE_NOTIFY_KEY = "lauju_musik_notify_v1";
const STORAGE_KNOWN_SONGS_KEY = "lauju_musik_known_songs_v1";
const AUDIO_CACHE_NAME = "lauju-musik-audio-v1";

const I18N = {
  de: {
    appTitle: "🎵 Lauju Musik",
    skipToSongs: "Direkt zu den Liedern springen",
    refresh: "🔄 Aktualisieren",
    options: "⚙️ Optionen",
    notifyOn: "🔔 Benachrichtigungen: An",
    notifyOff: "🔕 Benachrichtigungen: Aus",
    notifyEnabledMsg: "Benachrichtigungen für neue & unangehörte Lieder aktiviert.",
    notifyDisabledMsg: "Benachrichtigungen ausgeschaltet.",
    newSongNotifTitle: "Neues Lied in Lauju Musik",
    newSongNotifBody: (title) => `„${title}“ ist neu angekommen!`,
    contrast: "🌓 Kontrast",
    fontNormal: "🔠 Schrift: Normal",
    fontLarge: "🔠 Schrift: Groß",
    fontXLarge: "🔠 Schrift: Sehr groß",
    update: "⬆️ Update prüfen",
    feedbackToggle: "💬 Rückmeldung geben",
    feedbackToggleDone: (summary) => `💬 Rückmeldung (${summary})`,
    searchLabel: "Lied suchen:",
    searchPlaceholder: "Titel oder Kategorie tippen…",
    songsHeading: "Lieder",
    allCategory: "Alle",
    revisedFilter: "🆕 Überarbeitet",
    badgeWip: "🛠️ In Arbeit",
    badgeRevised: "🆕 Überarbeitet – bitte nochmal anhören",
    badgeFinal: "✅ Fertig",
    revisionNoteLabel: "Was ist neu:",
    showLyrics: "📜 Liedtext anzeigen",
    hideLyrics: "📜 Liedtext ausblenden",
    btnInsertTime: (ts) => `⏱ Zeit einfügen ([${ts}])`,
    timeInserted: (ts) => `Zeitstempel ${ts} eingefügt.`,
    btnDictate: "🎤 Diktieren",
    btnDictateStop: "⏹️ Aufnahme stoppen",
    dictateListening: "Mikrofon aktiv – bitte jetzt deinen Vorschlag sprechen…",
    dictateDone: "Diktat eingefügt.",
    dictateUnsupported: "Direktes Diktieren wird auf diesem Gerät nicht unterstützt – nutze bitte das Mikrofon deiner Tastatur.",
    speedLabel: (r) => `🎚️ Tempo: ${r}x`,
    speedAnnounce: (r) => `Abspielgeschwindigkeit ${r}x`,
    sleepOff: "⏰ Timer: Aus",
    sleepLeft: (ts) => `⏰ Timer: ${ts}`,
    sleepSet: (m) => `Sleep-Timer auf ${m} Minuten gestellt.`,
    sleepCleared: "Sleep-Timer ausgeschaltet.",
    sleepExpired: "Sleep-Timer abgelaufen – Wiedergabe pausiert.",
    loading: "Suche nach neuen Liedern…",
    loadedCount: (n) => `${n} Lied${n === 1 ? "" : "er"} bereit – einfach antippen zum Anhören.`,
    offlineFallback: (n) => `Offline-Modus: ${n} gespeicherte${n === 1 ? "s Lied" : " Lieder"} geladen.`,
    emptyCatalog: "Noch keine Lieder in Lauju Musik. Sobald am PC neue Lieder hinzugefügt werden, erscheinen sie hier automatisch!",
    noSearchMatch: "Kein Lied passt zu deiner Suche.",
    play: "▶ Abspielen",
    pause: "⏸ Pause",
    playV1: "▶ Version 1",
    playV2: "▶ Version 2",
    openSuno: "▶ Direkt anhören (ohne Anmeldung)",
    openSunoV1: "▶ Version 1 anhören",
    openSunoV2: "▶ Version 2 anhören",
    closeEmbed: "⏹️ Player schließen",
    embedOpened: (t) => `Player für ${t} geöffnet. Tippe im Player auf Play.`,
    saveOffline: "💾 Offline speichern",
    savedOffline: "✅ Offline bereit",
    savingOffline: "⏳ Speichere…",
    badgeAudio: "🎵 Volle Länge",
    badgeSuno: "🌐 Suno-Link",
    badgeListened: "🎧 Angehört",
    badgeSuper: "⭐ War super (ohne Verbesserung)",
    badgeImprove: "💬 Verbesserungsvorschlag",
    badgeFavV1: "🏆 Favorit: Version 1",
    badgeFavV2: "🏆 Favorit: Version 2",
    badgeFavBoth: "🏆 Favorit: Beide gut",
    feedbackHeading: "Rückmeldung zum Lied:",
    versionVoteHeading: "Welche Version gefällt besser?",
    btnPrefV1: "👍 Version 1 besser",
    btnPrefV2: "👍 Version 2 besser",
    btnPrefBoth: "🤝 Beide gut",
    feedbackSentPrefV1: "Favorit „Version 1“ gespeichert!",
    feedbackSentPrefV2: "Favorit „Version 2“ gespeichert!",
    feedbackSentPrefBoth: "Favorit „Beide gut“ gespeichert!",
    btnListened: "✅ Angehört",
    btnListenedDone: "✅ Angehört (aktiv)",
    btnSuper: "⭐ War super (ohne Verbesserung)",
    btnImprove: "💬 Verbesserungsvorschlag",
    improvePlaceholder: "Schreib deinen Vorschlag (z. B. Text in Strophe 2 ändern, Melodie etwas langsamer…)",
    btnSendFeedback: "📤 Vorschlag senden",
    btnCancel: "Abbrechen",
    yourSuggestion: "Dein Vorschlag:",
    feedbackSentListened: "Als „Angehört“ markiert!",
    feedbackSentSuper: "„War super (ohne Verbesserung)“ gesendet!",
    feedbackSentImprove: "Verbesserungsvorschlag gesendet!",
    feedbackSavedLocal: "Lokal gespeichert (wird gesendet, sobald wieder Internet da ist).",
    feedbackNeedText: "Bitte gib zuerst deinen Verbesserungsvorschlag ein.",
    nothingPlaying: "Kein Lied ausgewählt",
    tapAbove: "Tippe oben ein Lied an",
    nowPlaying: (t) => `Spielt: ${t}`,
    paused: (t) => `Pausiert: ${t}`,
    autoNextOn: "🔁 Auto an",
    autoNextOff: "🔁 Auto aus",
    upToDate: (v) => `Deine App ist aktuell (Version ${v}).`,
    updateFound: (v) => `Neue Version ${v} verfügbar! Öffne Download-Link…`,
    audioError: "Lied konnte nicht abgespielt werden. Bitte Internetverbindung prüfen."
  },
  en: {
    appTitle: "🎵 Lauju Musik",
    skipToSongs: "Skip directly to songs",
    refresh: "🔄 Refresh",
    options: "⚙️ Options",
    notifyOn: "🔔 Notifications: On",
    notifyOff: "🔕 Notifications: Off",
    notifyEnabledMsg: "Notifications for new & unlistened songs enabled.",
    notifyDisabledMsg: "Notifications turned off.",
    newSongNotifTitle: "New song in Lauju Musik",
    newSongNotifBody: (title) => `"${title}" just arrived!`,
    contrast: "🌓 Contrast",
    fontNormal: "🔠 Text: Normal",
    fontLarge: "🔠 Text: Large",
    fontXLarge: "🔠 Text: Extra large",
    update: "⬆️ Check update",
    feedbackToggle: "💬 Give feedback",
    feedbackToggleDone: (summary) => `💬 Feedback (${summary})`,
    searchLabel: "Search songs:",
    searchPlaceholder: "Type title or category…",
    songsHeading: "Songs",
    allCategory: "All",
    revisedFilter: "🆕 Revised",
    badgeWip: "🛠️ In progress",
    badgeRevised: "🆕 Revised – please listen again",
    badgeFinal: "✅ Final",
    revisionNoteLabel: "What changed:",
    showLyrics: "📜 Show lyrics",
    hideLyrics: "📜 Hide lyrics",
    btnInsertTime: (ts) => `⏱ Insert time ([${ts}])`,
    timeInserted: (ts) => `Inserted timestamp ${ts}.`,
    btnDictate: "🎤 Dictate",
    btnDictateStop: "⏹️ Stop recording",
    dictateListening: "Microphone listening – speak your suggestion now…",
    dictateDone: "Dictation added.",
    dictateUnsupported: "Direct dictation is not supported on this device – please use your keyboard microphone.",
    speedLabel: (r) => `🎚️ Speed: ${r}x`,
    speedAnnounce: (r) => `Playback speed ${r}x`,
    sleepOff: "⏰ Sleep: Off",
    sleepLeft: (ts) => `⏰ Sleep: ${ts}`,
    sleepSet: (m) => `Sleep timer set to ${m} minutes.`,
    sleepCleared: "Sleep timer turned off.",
    sleepExpired: "Sleep timer ended – playback paused.",
    loading: "Checking for new songs…",
    loadedCount: (n) => `${n} song${n === 1 ? "" : "s"} ready – tap any song to listen.`,
    offlineFallback: (n) => `Offline mode: loaded ${n} saved song${n === 1 ? "" : "s"}.`,
    emptyCatalog: "No songs yet. Once new songs are added on Windows, they appear here automatically!",
    noSearchMatch: "No songs match your search.",
    play: "▶ Play",
    pause: "⏸ Pause",
    playV1: "▶ Version 1",
    playV2: "▶ Version 2",
    openSuno: "▶ Play directly (no login)",
    openSunoV1: "▶ Play Version 1",
    openSunoV2: "▶ Play Version 2",
    closeEmbed: "⏹️ Close player",
    embedOpened: (t) => `Opened player for ${t}. Tap play inside the player.`,
    saveOffline: "💾 Save offline",
    savedOffline: "✅ Saved offline",
    savingOffline: "⏳ Saving…",
    badgeAudio: "🎵 Full length",
    badgeSuno: "🌐 Suno link",
    badgeListened: "🎧 Listened",
    badgeSuper: "⭐ Great (no changes needed)",
    badgeImprove: "💬 Suggestion sent",
    badgeFavV1: "🏆 Favorite: Version 1",
    badgeFavV2: "🏆 Favorite: Version 2",
    badgeFavBoth: "🏆 Favorite: Both good",
    feedbackHeading: "Song feedback:",
    versionVoteHeading: "Which version is better?",
    btnPrefV1: "👍 Version 1 better",
    btnPrefV2: "👍 Version 2 better",
    btnPrefBoth: "🤝 Both good",
    feedbackSentPrefV1: "Saved favorite: Version 1!",
    feedbackSentPrefV2: "Saved favorite: Version 2!",
    feedbackSentPrefBoth: "Saved favorite: Both good!",
    btnListened: "✅ Listened",
    btnListenedDone: "✅ Listened (marked)",
    btnSuper: "⭐ Great (no changes)",
    btnImprove: "💬 Suggest improvement",
    improvePlaceholder: "Write your suggestion (e.g. change verse 2 lyrics, slower melody…)",
    btnSendFeedback: "📤 Send suggestion",
    btnCancel: "Cancel",
    yourSuggestion: "Your suggestion:",
    feedbackSentListened: "Marked as listened!",
    feedbackSentSuper: "Sent “Great (no changes)”!",
    feedbackSentImprove: "Improvement suggestion sent!",
    feedbackSavedLocal: "Saved locally (will sync once back online).",
    feedbackNeedText: "Please enter a suggestion first.",
    nothingPlaying: "No song selected",
    tapAbove: "Tap a song above to start",
    nowPlaying: (t) => `Playing: ${t}`,
    paused: (t) => `Paused: ${t}`,
    autoNextOn: "🔁 Auto on",
    autoNextOff: "🔁 Auto off",
    upToDate: (v) => `App is up to date (version ${v}).`,
    updateFound: (v) => `New version ${v} available! Opening download…`,
    audioError: "Could not play song. Please check your internet connection."
  }
};

function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeHttpsUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:";
  } catch (e) {
    return false;
  }
}

function getSunoEmbedUrl(rawUrl) {
  if (!isSafeHttpsUrl(rawUrl)) return "";
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host !== "suno.com" && !host.endsWith(".suno.com")) return "";
    const m = parsed.pathname.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    if (!m) return "";
    return `https://suno.com/embed/${m[1].toLowerCase()}`;
  } catch (e) {
    return "";
  }
}

function detectInitialLanguage(navLang, savedLang) {
  if (savedLang === "de" || savedLang === "en") return savedLang;
  // Standardmäßig Deutsch, Englisch bei englischsprachigem System
  const sys = String(navLang || "de").toLowerCase();
  return sys.startsWith("en") ? "en" : "de";
}

function sanitizeCatalog(raw) {
  const songs = Array.isArray(raw && raw.songs) ? raw.songs : [];
  const cleaned = [];
  for (const s of songs) {
    if (!s || typeof s !== "object") continue;
    const audioUrl = isSafeHttpsUrl(s.audioUrl) ? s.audioUrl.trim() : "";
    const sunoUrl = isSafeHttpsUrl(s.sunoUrl) ? s.sunoUrl.trim() : "";
    const audioUrl2 = isSafeHttpsUrl(s.audioUrl2) ? s.audioUrl2.trim() : "";
    const sunoUrl2 = isSafeHttpsUrl(s.sunoUrl2) ? s.sunoUrl2.trim() : "";
    if (!audioUrl && !sunoUrl) continue;
    const hasVersion2 = Boolean(audioUrl2 || sunoUrl2);
    const versionMode = ["single", "v1", "v2", "both"].includes(s.versionMode)
      ? s.versionMode
      : (hasVersion2 ? "both" : "single");
    const versionLabel = String(s.versionLabel || (hasVersion2 ? "Version 1 & 2" : "")).trim().slice(0, 40);
    const revisionStatus = ["", "wip", "revised", "final"].includes(s.revisionStatus) ? s.revisionStatus : "";
    const revisionNote = String(s.revisionNote || "").trim().slice(0, 300);
    const lyrics = String(s.lyrics || "").trim().slice(0, 12000);
    cleaned.push({
      id: String(s.id || ("song_" + cleaned.length)).replace(/[^a-zA-Z0-9_-]/g, ""),
      title: String(s.title || "Unbenanntes Lied").trim().slice(0, 140),
      category: String(s.category || "Sonstiges").trim().slice(0, 60),
      kind: audioUrl ? "audio" : "suno",
      audioUrl,
      sunoUrl,
      audioUrl2,
      sunoUrl2,
      hasVersion2,
      versionMode,
      versionLabel,
      revisionStatus,
      revisionNote,
      lyrics,
      durationSec: Number(s.durationSec) > 0 ? Math.round(Number(s.durationSec)) : 0,
      addedAt: String(s.addedAt || "")
    });
  }
  return {
    appTitle: String((raw && raw.appTitle) || "Lauju Musik").trim().slice(0, 80),
    updatedAt: String((raw && raw.updatedAt) || ""),
    songs: cleaned
  };
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? "0" : ""}${r}`;
}

function getNextSongIndex(songs, currentIndex, step) {
  const playable = songs
    .map((s, idx) => ({ s, idx }))
    .filter(item => item.s.kind === "audio");
  if (playable.length === 0) return -1;
  const pos = playable.findIndex(item => item.idx === currentIndex);
  if (pos === -1) return playable[0].idx;
  const nextPos = (pos + step + playable.length) % playable.length;
  return playable[nextPos].idx;
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  let currentLang = detectInitialLanguage(navigator.language, localStorage.getItem(STORAGE_LANG_KEY));
  let catalog = { appTitle: "Lauju Musik", updatedAt: "", songs: [] };
  let feedbackMap = {};
  let openFeedbackSongId = null;
  let openImproveSongId = null;
  let openLyricsSongId = null;
  let activeSunoEmbed = null;
  const FONT_MODES = ["normal", "large", "xlarge"];
  let fontModeIndex = Math.max(0, FONT_MODES.indexOf(localStorage.getItem(STORAGE_FONT_KEY) || "normal"));
  let notifyEnabled = localStorage.getItem(STORAGE_NOTIFY_KEY) !== "false";
  let activeCategory = "__ALL__";
  let searchQuery = "";
  let currentSongIndex = -1;
  let currentVariant = 1;
  let autoNext = true;
  let activeBlobUrl = null;
  const SPEED_STEPS = [0.75, 0.85, 1.0, 1.15, 1.25];
  let speedIndex = 2; // 1.0x
  const SLEEP_STEPS = [0, 15, 30, 45, 60];
  let sleepStepIndex = 0;
  let sleepEndAt = 0;
  let sleepInterval = null;
  let activeRecognition = null;
  let dictatingSongId = null;
  const cachedUrls = new Set();

  const $ = (id) => document.getElementById(id);
  const t = (key, arg) => {
    const val = (I18N[currentLang] || I18N.de)[key];
    return typeof val === "function" ? val(arg) : val;
  };

  function announce(msg, assertive = false) {
    const el = $(assertive ? "sr-assertive" : "sr-live");
    if (!el) return;
    el.textContent = "";
    setTimeout(() => { el.textContent = msg; }, 40);
  }

  function setStatus(msg) {
    const el = $("status-banner");
    if (el) el.textContent = msg;
    announce(msg);
  }

  function loadLocalFeedback() {
    try {
      const raw = localStorage.getItem(STORAGE_FEEDBACK_KEY);
      if (raw) feedbackMap = JSON.parse(raw) || {};
    } catch (e) {
      feedbackMap = {};
    }
  }

  function saveLocalFeedback() {
    try {
      localStorage.setItem(STORAGE_FEEDBACK_KEY, JSON.stringify(feedbackMap));
    } catch (e) {}
  }

  function syncNativeNotificationState(checkForNewSongs = false) {
    const songIds = (catalog.songs || []).map(s => s.id).filter(Boolean);
    const listenedIds = Object.values(feedbackMap || {})
      .filter(f => f && f.listened && f.songId)
      .map(f => f.songId);

    let prevKnown = [];
    try {
      prevKnown = JSON.parse(localStorage.getItem(STORAGE_KNOWN_SONGS_KEY) || "[]") || [];
    } catch (e) { prevKnown = []; }

    if (checkForNewSongs && prevKnown.length > 0 && notifyEnabled) {
      const prevSet = new Set(prevKnown);
      const newlyArrived = (catalog.songs || []).filter(s => s.id && !prevSet.has(s.id));
      if (newlyArrived.length > 0) {
        const firstTitle = newlyArrived[0].title;
        if (window.LaujuNativeNotify && typeof window.LaujuNativeNotify.notifyNow === "function") {
          try {
            window.LaujuNativeNotify.notifyNow(
              t("newSongNotifTitle"),
              t("newSongNotifBody", firstTitle),
              false
            );
          } catch (e) {}
        }
        announce(t("newSongNotifBody", firstTitle));
      }
    }

    const mergedKnown = Array.from(new Set(prevKnown.concat(songIds)));
    try {
      localStorage.setItem(STORAGE_KNOWN_SONGS_KEY, JSON.stringify(mergedKnown));
    } catch (e) {}

    if (window.LaujuNativeNotify && typeof window.LaujuNativeNotify.syncState === "function") {
      try {
        window.LaujuNativeNotify.syncState(
          JSON.stringify(mergedKnown),
          JSON.stringify(listenedIds),
          Boolean(notifyEnabled),
          currentLang
        );
      } catch (e) {}
    }
  }

  function updateNotifyButton() {
    const btn = $("btn-notify");
    if (!btn) return;
    btn.textContent = notifyEnabled ? t("notifyOn") : t("notifyOff");
    btn.setAttribute("aria-pressed", notifyEnabled ? "true" : "false");
  }

  async function submitFeedback(songId, patch, toastMsg) {
    const prev = feedbackMap[songId] || { songId, listened: false, rating: "none", preferredVersion: "", comment: "", updatedAt: 0 };
    const next = {
      songId,
      listened: patch.listened !== undefined ? Boolean(patch.listened) : true,
      rating: patch.rating !== undefined ? patch.rating : prev.rating,
      preferredVersion: patch.preferredVersion !== undefined ? patch.preferredVersion : (prev.preferredVersion || ""),
      comment: patch.comment !== undefined ? String(patch.comment).trim() : prev.comment,
      updatedAt: Date.now()
    };
    feedbackMap[songId] = next;
    saveLocalFeedback();
    syncNativeNotificationState(false);
    renderSongs();

    if (window.LaujuFeedbackSync && typeof window.LaujuFeedbackSync.publishSongFeedback === "function") {
      try {
        await window.LaujuFeedbackSync.publishSongFeedback(next);
        if (toastMsg) setStatus(toastMsg);
        return true;
      } catch (e) {
        if (toastMsg) setStatus(t("feedbackSavedLocal"));
        return false;
      }
    }
    if (toastMsg) setStatus(toastMsg);
    return true;
  }

  async function syncFeedbackFromCloud() {
    if (!window.LaujuFeedbackSync || typeof window.LaujuFeedbackSync.pullAllFeedback !== "function") return;
    try {
      const remote = await window.LaujuFeedbackSync.pullAllFeedback();
      let changed = false;
      for (const [sid, entry] of Object.entries(remote || {})) {
        const local = feedbackMap[sid];
        if (!local || entry.updatedAt > local.updatedAt) {
          feedbackMap[sid] = entry;
          changed = true;
        }
      }
      if (changed) {
        saveLocalFeedback();
        syncNativeNotificationState(false);
        renderSongs();
      }
    } catch (e) {}
  }

  function applyFontScale() {
    const mode = FONT_MODES[fontModeIndex] || "normal";
    document.body.classList.remove("font-large", "font-xlarge");
    if (mode === "large") document.body.classList.add("font-large");
    if (mode === "xlarge") document.body.classList.add("font-xlarge");
    const btn = $("btn-fontsize");
    if (btn) {
      btn.textContent = mode === "large" ? t("fontLarge") : mode === "xlarge" ? t("fontXLarge") : t("fontNormal");
    }
  }

  function applyLanguageUI() {
    document.documentElement.lang = currentLang;
    if ($("skip-link")) $("skip-link").textContent = t("skipToSongs");
    $("app-heading").textContent = t("appTitle");
    $("btn-refresh").textContent = t("refresh");
    if ($("btn-options")) $("btn-options").textContent = t("options");
    $("btn-contrast").textContent = t("contrast");
    $("btn-lang").textContent = `🌐 ${currentLang.toUpperCase()}`;
    $("btn-update").textContent = t("update");
    $("lbl-search").textContent = t("searchLabel");
    $("search-input").placeholder = t("searchPlaceholder");
    $("songs-heading").textContent = t("songsHeading");
    $("btn-auto-next").textContent = autoNext ? t("autoNextOn") : t("autoNextOff");
    applyFontScale();
    updateNotifyButton();
    updateSpeedButton();
    updateSleepButton();
    syncNativeNotificationState(false);
    if (currentSongIndex < 0) {
      $("now-playing-title").textContent = t("nothingPlaying");
      $("now-playing-meta").textContent = t("tapAbove");
      $("btn-play-pause").textContent = t("play");
    }
    renderCategories();
    renderSongs();
  }

  function updateSpeedButton() {
    const btn = $("btn-speed");
    const rate = SPEED_STEPS[speedIndex] || 1.0;
    if (btn) btn.textContent = t("speedLabel", rate.toFixed(rate % 1 === 0 ? 1 : 2));
    const audio = $("audio-player");
    if (audio) audio.playbackRate = rate;
  }

  function cyclePlaybackSpeed() {
    speedIndex = (speedIndex + 1) % SPEED_STEPS.length;
    updateSpeedButton();
    const rate = SPEED_STEPS[speedIndex];
    announce(t("speedAnnounce", rate.toFixed(rate % 1 === 0 ? 1 : 2)));
  }

  function updateSleepButton() {
    const btn = $("btn-sleep");
    if (!btn) return;
    if (!sleepEndAt) {
      btn.textContent = t("sleepOff");
      return;
    }
    const remSec = Math.max(0, Math.ceil((sleepEndAt - Date.now()) / 1000));
    btn.textContent = t("sleepLeft", formatTime(remSec));
  }

  function cycleSleepTimer() {
    sleepStepIndex = (sleepStepIndex + 1) % SLEEP_STEPS.length;
    const mins = SLEEP_STEPS[sleepStepIndex];
    clearInterval(sleepInterval);
    sleepInterval = null;
    if (!mins) {
      sleepEndAt = 0;
      updateSleepButton();
      announce(t("sleepCleared"));
      return;
    }
    sleepEndAt = Date.now() + mins * 60 * 1000;
    updateSleepButton();
    announce(t("sleepSet", mins));
    sleepInterval = setInterval(() => {
      if (!sleepEndAt) return;
      if (Date.now() >= sleepEndAt) {
        clearInterval(sleepInterval);
        sleepInterval = null;
        sleepEndAt = 0;
        sleepStepIndex = 0;
        const audio = $("audio-player");
        if (audio && !audio.paused) audio.pause();
        updateSleepButton();
        announce(t("sleepExpired"), true);
      } else {
        updateSleepButton();
      }
    }, 1000);
  }

  function toggleDictationForSong(songId) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      announce(t("dictateUnsupported"), true);
      setStatus(t("dictateUnsupported"));
      return;
    }
    if (activeRecognition && dictatingSongId === songId) {
      try { activeRecognition.stop(); } catch (e) {}
      activeRecognition = null;
      dictatingSongId = null;
      renderSongs();
      return;
    }
    if (activeRecognition) {
      try { activeRecognition.stop(); } catch (e) {}
      activeRecognition = null;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = currentLang === "en" ? "en-US" : "de-DE";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      activeRecognition = rec;
      dictatingSongId = songId;
      announce(t("dictateListening"));
      setStatus(t("dictateListening"));
      renderSongs();

      rec.onresult = (ev) => {
        const transcript = ev.results && ev.results[0] && ev.results[0][0]
          ? String(ev.results[0][0].transcript || "").trim()
          : "";
        if (transcript) {
          const ta = document.getElementById(`fb-text-${songId}`);
          if (ta) {
            ta.value = ta.value.trim() ? `${ta.value.trim()} ${transcript}` : transcript;
            ta.focus();
          }
          announce(t("dictateDone"));
          setStatus(t("dictateDone"));
        }
      };
      rec.onerror = () => {
        announce(t("dictateUnsupported"), true);
      };
      rec.onend = () => {
        activeRecognition = null;
        dictatingSongId = null;
        const btn = document.querySelector(`.btn-fb-dictate[data-id="${songId}"]`);
        if (btn) btn.textContent = t("btnDictate");
      };
      rec.start();
    } catch (e) {
      activeRecognition = null;
      dictatingSongId = null;
      announce(t("dictateUnsupported"), true);
    }
  }

  async function refreshCachedUrlSet() {
    cachedUrls.clear();
    if (typeof caches === "undefined") return;
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const keys = await cache.keys();
      keys.forEach(req => cachedUrls.add(req.url));
    } catch (e) {}
  }

  function getFilteredSongs() {
    const q = searchQuery.trim().toLowerCase();
    return catalog.songs
      .map((song, originalIndex) => ({ song, originalIndex }))
      .filter(({ song }) => {
        if (activeCategory === "__REVISED__") {
          if (song.revisionStatus !== "revised") return false;
        } else if (activeCategory !== "__ALL__" && song.category !== activeCategory) {
          return false;
        }
        if (q && !song.title.toLowerCase().includes(q) && !song.category.toLowerCase().includes(q) && !(song.lyrics || "").toLowerCase().includes(q)) return false;
        return true;
      });
  }

  function renderCategories() {
    const wrap = $("category-filters");
    if (!wrap) return;
    const cats = Array.from(new Set(catalog.songs.map(s => s.category).filter(Boolean)));
    const hasRevised = catalog.songs.some(s => s.revisionStatus === "revised");
    const items = [{ key: "__ALL__", label: t("allCategory") }];
    if (hasRevised) items.push({ key: "__REVISED__", label: t("revisedFilter") });
    cats.forEach(c => items.push({ key: c, label: c }));
    wrap.innerHTML = items.map(item => `
      <button type="button" class="cat-chip" data-cat="${escapeHTML(item.key)}" aria-pressed="${activeCategory === item.key ? "true" : "false"}">${escapeHTML(item.label)}</button>
    `).join("");

    wrap.querySelectorAll(".cat-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        activeCategory = btn.getAttribute("data-cat") || "__ALL__";
        renderCategories();
        renderSongs();
        announce(`${btn.textContent} ausgewählt.`);
      });
    });
  }

  function renderSongs() {
    const listEl = $("song-list");
    if (!listEl) return;
    const filtered = getFilteredSongs();

    if (catalog.songs.length === 0) {
      listEl.innerHTML = `<li class="empty-state">${escapeHTML(t("emptyCatalog"))}</li>`;
      return;
    }
    if (filtered.length === 0) {
      listEl.innerHTML = `<li class="empty-state">${escapeHTML(t("noSearchMatch"))}</li>`;
      return;
    }

    const audio = $("audio-player");
    listEl.innerHTML = filtered.map(({ song, originalIndex }) => {
      const isActive = originalIndex === currentSongIndex;
      const isPlayingV1 = isActive && currentVariant === 1 && audio && !audio.paused;
      const isPlayingV2 = isActive && currentVariant === 2 && audio && !audio.paused;
      const isOffline = song.audioUrl && cachedUrls.has(song.audioUrl);
      const durText = song.durationSec ? `⏱ ${formatTime(song.durationSec)}` : "";
      const fb = feedbackMap[song.id] || { listened: false, rating: "none", preferredVersion: "", comment: "" };
      const isImproveOpen = openImproveSongId === song.id;

      let primaryBtn = "";
      let secondVersionBtn = "";
      if (song.hasVersion2) {
        primaryBtn = song.audioUrl
          ? `<button type="button" class="btn btn-primary btn-song-play" data-idx="${originalIndex}" data-variant="1" aria-label="${escapeHTML(song.title)} ${isPlayingV1 ? t("pause") : t("playV1")}">${isPlayingV1 ? t("pause") + " (V1)" : t("playV1")}</button>`
          : `<button type="button" class="btn btn-primary btn-song-suno" data-idx="${originalIndex}" data-variant="1" aria-label="${escapeHTML(song.title)} ${t("openSunoV1")}">${t("openSunoV1")}</button>`;
        secondVersionBtn = song.audioUrl2
          ? `<button type="button" class="btn btn-primary btn-song-play" data-idx="${originalIndex}" data-variant="2" aria-label="${escapeHTML(song.title)} ${isPlayingV2 ? t("pause") : t("playV2")}">${isPlayingV2 ? t("pause") + " (V2)" : t("playV2")}</button>`
          : `<button type="button" class="btn btn-primary btn-song-suno" data-idx="${originalIndex}" data-variant="2" aria-label="${escapeHTML(song.title)} ${t("openSunoV2")}">${t("openSunoV2")}</button>`;
      } else {
        primaryBtn = song.kind === "audio"
          ? `<button type="button" class="btn btn-primary btn-song-play" data-idx="${originalIndex}" data-variant="1" aria-label="${escapeHTML(song.title)} ${isPlayingV1 ? t("pause") : t("play")}">${isPlayingV1 ? t("pause") : t("play")}</button>`
          : `<button type="button" class="btn btn-primary btn-song-suno" data-idx="${originalIndex}" data-variant="1" aria-label="${escapeHTML(song.title)} ${t("openSuno")}">${t("openSuno")}</button>`;
      }

      const offlineBtn = (song.kind === "audio" && typeof caches !== "undefined")
        ? `<button type="button" class="btn btn-secondary btn-song-cache" data-idx="${originalIndex}">${isOffline ? t("savedOffline") : t("saveOffline")}</button>`
        : "";
      const isLyricsOpen = openLyricsSongId === song.id;
      const lyricsBtn = song.lyrics
        ? `<button type="button" class="btn btn-secondary btn-song-lyrics" data-id="${escapeHTML(song.id)}" aria-expanded="${isLyricsOpen ? "true" : "false"}">${escapeHTML(isLyricsOpen ? t("hideLyrics") : t("showLyrics"))}</button>`
        : "";

      const isFeedbackOpen = openFeedbackSongId === song.id || openImproveSongId === song.id;

      // Eine ruhige, klare Info-Zeile statt vieler unruhiger Badges (ideal für TalkBack & Sehende)
      const metaParts = [song.category];
      if (song.versionLabel) metaParts.push(song.versionLabel);
      if (durText) metaParts.push(durText);
      if (song.revisionStatus === "wip") metaParts.push(t("badgeWip"));
      if (song.revisionStatus === "revised") metaParts.push(t("badgeRevised"));
      if (song.revisionStatus === "final") metaParts.push(t("badgeFinal"));
      if (isOffline) metaParts.push(t("savedOffline"));
      if (fb.preferredVersion === "v1") metaParts.push(t("badgeFavV1"));
      else if (fb.preferredVersion === "v2") metaParts.push(t("badgeFavV2"));
      else if (fb.preferredVersion === "both") metaParts.push(t("badgeFavBoth"));
      if (fb.rating === "super") metaParts.push(t("badgeSuper"));
      else if (fb.rating === "improve") metaParts.push(t("badgeImprove"));
      else if (fb.listened) metaParts.push(t("badgeListened"));

      let fbBtnLabel = t("feedbackToggle");
      let fbBtnClass = "btn-secondary";
      if (fb.rating === "super") {
        fbBtnLabel = t("feedbackToggleDone", "⭐");
        fbBtnClass = "btn-success";
      } else if (fb.rating === "improve") {
        fbBtnLabel = t("feedbackToggleDone", "💬");
        fbBtnClass = "btn-warn";
      } else if (fb.listened) {
        fbBtnLabel = t("feedbackToggleDone", "🎧");
      }

      const revBannerHtml = song.revisionNote
        ? `<div class="revision-banner"><strong>${escapeHTML(t("revisionNoteLabel"))}</strong> ${escapeHTML(song.revisionNote)}</div>`
        : "";

      const lyricsBoxHtml = (song.lyrics && isLyricsOpen)
        ? `<pre class="lyrics-box" aria-label="${escapeHTML(song.title)} Lyrics">${escapeHTML(song.lyrics)}</pre>`
        : "";

      const isEmbedOpen = activeSunoEmbed && activeSunoEmbed.songId === song.id;
      const sunoEmbedHtml = isEmbedOpen ? `
        <div class="suno-embed-wrap" role="region" aria-label="${escapeHTML(activeSunoEmbed.title)}">
          <iframe class="suno-embed-frame" src="${escapeHTML(activeSunoEmbed.embedUrl)}" title="${escapeHTML(activeSunoEmbed.title)}" allow="autoplay; encrypted-media; clipboard-write" loading="eager"></iframe>
          <button type="button" class="btn btn-secondary btn-close-embed">${escapeHTML(t("closeEmbed"))}</button>
        </div>
      ` : "";

      const versionVoteHtml = song.hasVersion2 ? `
        <p class="feedback-heading">${escapeHTML(t("versionVoteHeading"))}</p>
        <div class="feedback-actions">
          <button type="button" class="btn ${fb.preferredVersion === "v1" ? "btn-success" : "btn-secondary"} btn-fb-pref" data-id="${escapeHTML(song.id)}" data-pref="v1" aria-pressed="${fb.preferredVersion === "v1" ? "true" : "false"}">${escapeHTML(t("btnPrefV1"))}</button>
          <button type="button" class="btn ${fb.preferredVersion === "v2" ? "btn-success" : "btn-secondary"} btn-fb-pref" data-id="${escapeHTML(song.id)}" data-pref="v2" aria-pressed="${fb.preferredVersion === "v2" ? "true" : "false"}">${escapeHTML(t("btnPrefV2"))}</button>
          <button type="button" class="btn ${fb.preferredVersion === "both" ? "btn-success" : "btn-secondary"} btn-fb-pref" data-id="${escapeHTML(song.id)}" data-pref="both" aria-pressed="${fb.preferredVersion === "both" ? "true" : "false"}">${escapeHTML(t("btnPrefBoth"))}</button>
        </div>
      ` : "";

      const savedNoteHtml = (fb.rating === "improve" && fb.comment)
        ? `<div class="feedback-saved-note"><strong>${escapeHTML(t("yourSuggestion"))}</strong> ${escapeHTML(fb.comment)}</div>`
        : "";

      const curTs = formatTime(audio && isFinite(audio.currentTime) ? audio.currentTime : 0);
      const isDictating = dictatingSongId === song.id;
      const improveFormHtml = isImproveOpen ? `
        <div class="feedback-form">
          <label for="fb-text-${escapeHTML(song.id)}" class="field-label">${escapeHTML(t("btnImprove"))}:</label>
          <div class="feedback-actions">
            <button type="button" class="btn btn-secondary btn-fb-timestamp" data-id="${escapeHTML(song.id)}">${escapeHTML(t("btnInsertTime", curTs))}</button>
            <button type="button" class="btn ${isDictating ? "btn-warn" : "btn-secondary"} btn-fb-dictate" data-id="${escapeHTML(song.id)}">${escapeHTML(isDictating ? t("btnDictateStop") : t("btnDictate"))}</button>
          </div>
          <textarea id="fb-text-${escapeHTML(song.id)}" class="feedback-textarea" placeholder="${escapeHTML(t("improvePlaceholder"))}">${escapeHTML(fb.comment || "")}</textarea>
          <div class="feedback-actions">
            <button type="button" class="btn btn-primary btn-fb-send" data-id="${escapeHTML(song.id)}">${escapeHTML(t("btnSendFeedback"))}</button>
            <button type="button" class="btn btn-secondary btn-fb-cancel" data-id="${escapeHTML(song.id)}">${escapeHTML(t("btnCancel"))}</button>
          </div>
        </div>
      ` : "";

      const feedbackDrawerHtml = isFeedbackOpen ? `
        <div class="feedback-drawer" role="region" aria-label="${escapeHTML(t("feedbackHeading"))} ${escapeHTML(song.title)}">
          ${versionVoteHtml}
          <p class="feedback-heading">${escapeHTML(t("feedbackHeading"))}</p>
          <div class="feedback-actions">
            <button type="button" class="btn ${fb.listened ? "btn-success" : "btn-secondary"} btn-fb-listened" data-id="${escapeHTML(song.id)}" aria-pressed="${fb.listened ? "true" : "false"}">${escapeHTML(fb.listened ? t("btnListenedDone") : t("btnListened"))}</button>
            <button type="button" class="btn ${fb.rating === "super" ? "btn-success" : "btn-secondary"} btn-fb-super" data-id="${escapeHTML(song.id)}" aria-pressed="${fb.rating === "super" ? "true" : "false"}">${escapeHTML(t("btnSuper"))}</button>
            <button type="button" class="btn ${fb.rating === "improve" ? "btn-warn" : "btn-secondary"} btn-fb-improve" data-id="${escapeHTML(song.id)}" aria-expanded="${isImproveOpen ? "true" : "false"}">${escapeHTML(t("btnImprove"))}</button>
          </div>
          ${savedNoteHtml}
          ${improveFormHtml}
        </div>
      ` : "";

      return `
        <li class="song-card${isActive ? " active" : ""}${song.revisionStatus === "revised" ? " revised" : ""}">
          <div class="song-header">
            <h3 class="song-title">${escapeHTML(song.title)}</h3>
            <p class="song-summary-line">${escapeHTML(metaParts.join(" · "))}</p>
          </div>
          ${revBannerHtml}
          <div class="song-actions">
            ${primaryBtn}
            ${secondVersionBtn}
            ${lyricsBtn}
            ${offlineBtn}
            <button type="button" class="btn ${fbBtnClass} btn-toggle-feedback" data-id="${escapeHTML(song.id)}" aria-expanded="${isFeedbackOpen ? "true" : "false"}">${escapeHTML(fbBtnLabel)}</button>
          </div>
          ${sunoEmbedHtml}
          ${lyricsBoxHtml}
          ${feedbackDrawerHtml}
        </li>
      `;
    }).join("");

    listEl.querySelectorAll(".btn-toggle-feedback").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        if (openFeedbackSongId === sid) {
          openFeedbackSongId = null;
          if (openImproveSongId === sid) openImproveSongId = null;
        } else {
          openFeedbackSongId = sid;
        }
        renderSongs();
      });
    });

    listEl.querySelectorAll(".btn-song-play").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const variant = parseInt(btn.getAttribute("data-variant") || "1", 10);
        if (idx === currentSongIndex && variant === currentVariant) togglePlayPause();
        else playSongAtIndex(idx, variant);
      });
    });

    listEl.querySelectorAll(".btn-song-suno").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const variant = parseInt(btn.getAttribute("data-variant") || "1", 10);
        const song = catalog.songs[idx];
        const targetUrl = variant === 2 ? song && song.sunoUrl2 : song && song.sunoUrl;
        if (!song || !isSafeHttpsUrl(targetUrl)) return;
        const embedUrl = getSunoEmbedUrl(targetUrl);
        const audioEl = $("audio-player");
        if (audioEl && !audioEl.paused) audioEl.pause();
        submitFeedback(song.id, { listened: true }, null);
        if (embedUrl) {
          const displayTitle = song.hasVersion2 ? `${song.title} (Version ${variant})` : song.title;
          activeSunoEmbed = { songId: song.id, variant, title: displayTitle, embedUrl };
          $("now-playing-title").textContent = displayTitle;
          $("now-playing-meta").textContent = song.category;
          announce(t("embedOpened", displayTitle));
          renderSongs();
        } else {
          window.open(targetUrl, "_blank", "noopener,noreferrer");
        }
      });
    });

    listEl.querySelectorAll(".btn-close-embed").forEach(btn => {
      btn.addEventListener("click", () => {
        activeSunoEmbed = null;
        renderSongs();
      });
    });

    listEl.querySelectorAll(".btn-song-lyrics").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        openLyricsSongId = openLyricsSongId === sid ? null : sid;
        renderSongs();
      });
    });

    listEl.querySelectorAll(".btn-fb-timestamp").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        const ta = document.getElementById(`fb-text-${sid}`);
        const ts = formatTime(audio && isFinite(audio.currentTime) ? audio.currentTime : 0);
        if (ta) {
          const prefix = `[${ts}] `;
          ta.value = ta.value.trim() ? `${ta.value.trim()} ${prefix}` : prefix;
          ta.focus();
        }
        announce(t("timeInserted", ts));
      });
    });

    listEl.querySelectorAll(".btn-fb-dictate").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        toggleDictationForSong(sid);
      });
    });

    listEl.querySelectorAll(".btn-fb-pref").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        const pref = btn.getAttribute("data-pref");
        const msgKey = pref === "v1" ? "feedbackSentPrefV1" : pref === "v2" ? "feedbackSentPrefV2" : "feedbackSentPrefBoth";
        submitFeedback(sid, { listened: true, preferredVersion: pref }, t(msgKey));
      });
    });

    listEl.querySelectorAll(".btn-song-cache").forEach(btn => {
      btn.addEventListener("click", async () => {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const song = catalog.songs[idx];
        if (!song || !song.audioUrl || typeof caches === "undefined") return;
        btn.disabled = true;
        btn.textContent = t("savingOffline");
        try {
          const cache = await caches.open(AUDIO_CACHE_NAME);
          const resp = await fetch(song.audioUrl, { mode: "cors" });
          if (!resp.ok) throw new Error("HTTP " + resp.status);
          await cache.put(song.audioUrl, resp);
          cachedUrls.add(song.audioUrl);
          announce(`${song.title} offline gespeichert.`);
        } catch (e) {
          announce(t("audioError"), true);
        } finally {
          renderSongs();
        }
      });
    });

    listEl.querySelectorAll(".btn-fb-listened").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        submitFeedback(sid, { listened: true }, t("feedbackSentListened"));
      });
    });

    listEl.querySelectorAll(".btn-fb-super").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        openImproveSongId = null;
        submitFeedback(sid, { listened: true, rating: "super", comment: "" }, t("feedbackSentSuper"));
      });
    });

    listEl.querySelectorAll(".btn-fb-improve").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        openImproveSongId = openImproveSongId === sid ? null : sid;
        renderSongs();
        if (openImproveSongId === sid) {
          const ta = document.getElementById(`fb-text-${sid}`);
          if (ta) ta.focus();
        }
      });
    });

    listEl.querySelectorAll(".btn-fb-cancel").forEach(btn => {
      btn.addEventListener("click", () => {
        openImproveSongId = null;
        renderSongs();
      });
    });

    listEl.querySelectorAll(".btn-fb-send").forEach(btn => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-id");
        const ta = document.getElementById(`fb-text-${sid}`);
        const text = ta ? ta.value.trim() : "";
        if (!text) {
          announce(t("feedbackNeedText"), true);
          if (ta) ta.focus();
          return;
        }
        openImproveSongId = null;
        submitFeedback(sid, { listened: true, rating: "improve", comment: text }, t("feedbackSentImprove"));
      });
    });
  }

  function updateMediaSession(song) {
    if (!("mediaSession" in navigator) || !song) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title,
        artist: "Lauju",
        album: song.category || "Lauju Musik"
      });
      navigator.mediaSession.setActionHandler("play", () => $("audio-player").play().catch(() => {}));
      navigator.mediaSession.setActionHandler("pause", () => $("audio-player").pause());
      navigator.mediaSession.setActionHandler("previoustrack", () => playRelative(-1));
      navigator.mediaSession.setActionHandler("nexttrack", () => playRelative(1));
      navigator.mediaSession.setActionHandler("seekbackward", () => seekBy(-15));
      navigator.mediaSession.setActionHandler("seekforward", () => seekBy(15));
    } catch (e) {}
  }

  async function playSongAtIndex(idx, variant = 1) {
    const song = catalog.songs[idx];
    const audio = $("audio-player");
    if (!song || !audio) return;

    const targetAudio = variant === 2 ? song.audioUrl2 : song.audioUrl;
    const targetSuno = variant === 2 ? song.sunoUrl2 : song.sunoUrl;
    const displayTitle = song.hasVersion2 ? `${song.title} (Version ${variant})` : song.title;

    if (!targetAudio) {
      if (isSafeHttpsUrl(targetSuno)) {
        submitFeedback(song.id, { listened: true }, null);
        window.open(targetSuno, "_blank", "noopener,noreferrer");
      }
      return;
    }

    currentSongIndex = idx;
    currentVariant = variant;
    const bar = $("player-bar");
    if (bar) bar.hidden = false;
    document.body.classList.add("has-player");
    $("now-playing-title").textContent = displayTitle;
    $("now-playing-meta").textContent = song.category;

    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = null;
    }

    let playSrc = targetAudio;
    // Nur bei tatsächlich offline gespeicherten Liedern asynchron aus Cache laden,
    // damit bei Online-Streams die Benutzer-Geste für audio.play() im Android-WebView erhalten bleibt.
    if (cachedUrls.has(targetAudio) && typeof caches !== "undefined") {
      try {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        const match = await cache.match(targetAudio);
        if (match) {
          const blob = await match.blob();
          activeBlobUrl = URL.createObjectURL(blob);
          playSrc = activeBlobUrl;
        }
      } catch (e) {}
    }

    audio.src = playSrc;
    audio.playbackRate = SPEED_STEPS[speedIndex] || 1.0;
    audio.load();
    try {
      await audio.play();
      updateMediaSession(Object.assign({}, song, { title: displayTitle }));
      $("btn-play-pause").textContent = t("pause");
      announce(t("nowPlaying", displayTitle));
      // Automatisch als angehört markieren, sobald das Lied abgespielt wird
      if (!feedbackMap[song.id] || !feedbackMap[song.id].listened) {
        submitFeedback(song.id, { listened: true }, null);
      }
    } catch (e) {
      if (isSafeHttpsUrl(targetSuno)) {
        submitFeedback(song.id, { listened: true }, null);
        window.open(targetSuno, "_blank", "noopener,noreferrer");
      } else {
        announce(t("audioError"), true);
      }
    }
    renderSongs();
  }

  function togglePlayPause() {
    const audio = $("audio-player");
    if (!audio) return;
    if (currentSongIndex < 0) {
      const firstIdx = getNextSongIndex(catalog.songs, -1, 1);
      if (firstIdx >= 0) playSongAtIndex(firstIdx);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => announce(t("audioError"), true));
    } else {
      audio.pause();
    }
  }

  function playRelative(step) {
    const nextIdx = getNextSongIndex(catalog.songs, currentSongIndex, step);
    if (nextIdx >= 0) playSongAtIndex(nextIdx);
  }

  function seekBy(deltaSec) {
    const audio = $("audio-player");
    if (!audio || !isFinite(audio.duration)) return;
    audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + deltaSec));
  }

  async function loadCatalog(manual = false) {
    setStatus(t("loading"));
    for (const baseUrl of CATALOG_URLS) {
      try {
        const resp = await fetch(`${baseUrl}?t=${Date.now()}`, { cache: "no-store" });
        if (!resp.ok) continue;
        const json = await resp.json();
        catalog = sanitizeCatalog(json);
        localStorage.setItem(STORAGE_CATALOG_KEY, JSON.stringify(catalog));
        await refreshCachedUrlSet();
        renderCategories();
        renderSongs();
        syncNativeNotificationState(true);
        setStatus(t("loadedCount", catalog.songs.length));
        syncFeedbackFromCloud();
        return;
      } catch (e) {}
    }

    try {
      const saved = localStorage.getItem(STORAGE_CATALOG_KEY);
      if (saved) {
        catalog = sanitizeCatalog(JSON.parse(saved));
        await refreshCachedUrlSet();
        renderCategories();
        renderSongs();
        setStatus(t("offlineFallback", catalog.songs.length));
        return;
      }
    } catch (e) {}

    renderCategories();
    renderSongs();
    setStatus(manual ? t("audioError") : t("emptyCatalog"));
  }

  function init() {
    loadLocalFeedback();
    if (localStorage.getItem(STORAGE_CONTRAST_KEY) === "true") {
      document.body.classList.add("high-contrast");
      $("btn-contrast").setAttribute("aria-pressed", "true");
    }

    $("btn-refresh").addEventListener("click", () => loadCatalog(true));
    if ($("btn-options")) {
      $("btn-options").addEventListener("click", () => {
        const drawer = $("options-drawer");
        if (!drawer) return;
        const willOpen = drawer.hidden;
        drawer.hidden = !willOpen;
        $("btn-options").setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
    }
    if ($("btn-notify")) {
      $("btn-notify").addEventListener("click", () => {
        notifyEnabled = !notifyEnabled;
        localStorage.setItem(STORAGE_NOTIFY_KEY, String(notifyEnabled));
        updateNotifyButton();
        if (notifyEnabled && window.LaujuNativeNotify && typeof window.LaujuNativeNotify.requestPermission === "function") {
          try { window.LaujuNativeNotify.requestPermission(); } catch (e) {}
        }
        syncNativeNotificationState(false);
        announce(notifyEnabled ? t("notifyEnabledMsg") : t("notifyDisabledMsg"));
      });
    }
    if ($("btn-fontsize")) {
      $("btn-fontsize").addEventListener("click", () => {
        fontModeIndex = (fontModeIndex + 1) % FONT_MODES.length;
        localStorage.setItem(STORAGE_FONT_KEY, FONT_MODES[fontModeIndex]);
        applyFontScale();
        announce($("btn-fontsize").textContent);
      });
    }
    $("btn-contrast").addEventListener("click", () => {
      const on = document.body.classList.toggle("high-contrast");
      $("btn-contrast").setAttribute("aria-pressed", on ? "true" : "false");
      localStorage.setItem(STORAGE_CONTRAST_KEY, String(on));
    });
    $("btn-lang").addEventListener("click", () => {
      currentLang = currentLang === "de" ? "en" : "de";
      localStorage.setItem(STORAGE_LANG_KEY, currentLang);
      applyLanguageUI();
    });
    $("btn-update").addEventListener("click", async () => {
      if (!window.LaujuUpdater) return;
      try {
        const res = await window.LaujuUpdater.checkForAppUpdate(currentLang);
        if (res.hasUpdate && isSafeHttpsUrl(res.downloadUrl)) {
          setStatus(t("updateFound", res.latestVersion));
          window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
        } else {
          setStatus(t("upToDate", res.latestVersion));
        }
      } catch (e) {
        setStatus(e.message);
      }
    });

    $("search-input").addEventListener("input", (e) => {
      searchQuery = e.target.value || "";
      renderSongs();
    });

    $("btn-play-pause").addEventListener("click", togglePlayPause);
    $("btn-prev").addEventListener("click", () => playRelative(-1));
    $("btn-next").addEventListener("click", () => playRelative(1));
    $("btn-rew").addEventListener("click", () => seekBy(-15));
    $("btn-fwd").addEventListener("click", () => seekBy(15));
    $("btn-auto-next").addEventListener("click", () => {
      autoNext = !autoNext;
      $("btn-auto-next").setAttribute("aria-pressed", autoNext ? "true" : "false");
      $("btn-auto-next").textContent = autoNext ? t("autoNextOn") : t("autoNextOff");
    });
    $("btn-speed").addEventListener("click", cyclePlaybackSpeed);
    $("btn-sleep").addEventListener("click", cycleSleepTimer);

    const audio = $("audio-player");
    const slider = $("seek-slider");
    audio.addEventListener("play", () => {
      $("btn-play-pause").textContent = t("pause");
      renderSongs();
    });
    audio.addEventListener("pause", () => {
      $("btn-play-pause").textContent = t("play");
      const song = catalog.songs[currentSongIndex];
      if (song) announce(t("paused", song.title));
      renderSongs();
    });
    audio.addEventListener("timeupdate", () => {
      const cur = audio.currentTime || 0;
      const dur = isFinite(audio.duration) ? audio.duration : 0;
      $("time-current").textContent = formatTime(cur);
      $("time-total").textContent = formatTime(dur);
      if (dur > 0) {
        slider.max = String(Math.floor(dur));
        slider.value = String(Math.floor(cur));
        slider.setAttribute("aria-valuetext", `${formatTime(cur)} / ${formatTime(dur)}`);
      }
    });
    audio.addEventListener("ended", () => {
      if (autoNext) playRelative(1);
    });
    audio.addEventListener("error", () => {
      announce(t("audioError"), true);
    });
    slider.addEventListener("input", () => {
      if (isFinite(audio.duration)) audio.currentTime = Number(slider.value) || 0;
    });

    applyLanguageUI();
    loadCatalog(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    escapeHTML,
    isSafeHttpsUrl,
    getSunoEmbedUrl,
    detectInitialLanguage,
    sanitizeCatalog,
    formatTime,
    getNextSongIndex
  };
}
