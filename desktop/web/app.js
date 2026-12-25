const AUTH_TOKEN = window.__AUTH_TOKEN__ || "";
let catalog = { appTitle: "Lauju Musik", songs: [] };
let feedbackMap = {};
let activeFilter = "all";

const $ = (id) => document.getElementById(id);

function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function announce(msg, assertive = false) {
  const el = $(assertive ? "sr-assertive" : "sr-live");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => { el.textContent = msg; }, 40);
}

function setStatus(msg) {
  $("status-banner").textContent = msg;
  announce(msg);
}

async function apiGet(path) {
  const resp = await fetch(path, { headers: { "X-Auth-Token": AUTH_TOKEN }, cache: "no-store" });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(json.error || `HTTP ${resp.status}`);
  return json;
}

async function apiPost(path, payload) {
  const resp = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Auth-Token": AUTH_TOKEN },
    body: JSON.stringify(payload)
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(json.error || `HTTP ${resp.status}`);
  return json;
}

function switchTab(tabName) {
  const tabs = ["songs", "add", "settings"];
  tabs.forEach(name => {
    const btn = $(`tab-${name}`);
    const panel = $(`panel-${name}`);
    const active = name === tabName;
    if (btn) btn.setAttribute("aria-selected", active ? "true" : "false");
    if (panel) panel.hidden = !active;
  });
}

function renderSummary() {
  const songs = catalog.songs || [];
  let listened = 0, superCount = 0, improveCount = 0;
  songs.forEach(s => {
    const fb = feedbackMap[s.id];
    if (fb && fb.listened) listened++;
    if (fb && fb.rating === "super") superCount++;
    if (fb && fb.rating === "improve") improveCount++;
  });
  $("feedback-summary").innerHTML = `
    <span class="badge">🎵 Gesamt: ${songs.length}</span>
    <span class="badge badge-success">🎧 Angehört: ${listened}</span>
    <span class="badge badge-success">⭐ War super: ${superCount}</span>
    <span class="badge badge-warn">💬 Verbesserungsvorschläge: ${improveCount}</span>
  `;
}

function renderSongs() {
  renderSummary();
  const listEl = $("song-list");
  const songs = (catalog.songs || []).filter(s => {
    const fb = feedbackMap[s.id] || { listened: false, rating: "none", comment: "" };
    if (activeFilter === "improve") return fb.rating === "improve";
    if (activeFilter === "super") return fb.rating === "super";
    if (activeFilter === "listened") return fb.listened;
    if (activeFilter === "unlistened") return !fb.listened;
    return true;
  });

  if ((catalog.songs || []).length === 0) {
    listEl.innerHTML = `<li class="empty-state">Noch keine Lieder vorhanden. Wechsle zu „2. Lied hinzufügen“, um dein erstes Lied hochzuladen!</li>`;
    return;
  }
  if (songs.length === 0) {
    listEl.innerHTML = `<li class="empty-state">Keine Lieder in diesem Filter.</li>`;
    return;
  }

  listEl.innerHTML = songs.map(song => {
    const fb = feedbackMap[song.id] || { listened: false, rating: "none", comment: "", updatedAt: 0 };
    let fbClass = "";
    let fbText = "⚪ Noch nicht angehört – noch keine Rückmeldung.";
    if (fb.rating === "improve") {
      fbClass = " has-improve";
      fbText = `💬 Verbesserungsvorschlag (angehört): ${fb.comment || "Ohne Text"}`;
    } else if (fb.rating === "super") {
      fbClass = " has-super";
      fbText = "⭐ War super (ohne Verbesserung) – bereits angehört!";
    } else if (fb.listened) {
      fbText = "🎧 Bereits angehört (noch keine Bewertung abgegeben).";
    }

    const playBtn = song.audioUrl
      ? `<button type="button" class="btn btn-primary btn-play-desktop" data-id="${escapeHTML(song.id)}">▶ Anhören</button>`
      : "";
    const sunoBtn = song.sunoUrl
      ? `<button type="button" class="btn btn-secondary btn-open-suno" data-url="${escapeHTML(song.sunoUrl)}">🌐 Auf Suno öffnen</button>`
      : "";

    return `
      <li class="song-card">
        <h3 class="song-title">${escapeHTML(song.title)}</h3>
        <div class="song-meta">
          <span class="badge">${escapeHTML(song.category || "Sonstiges")}</span>
          <span class="badge">${song.audioUrl ? "🎵 Volle Länge (MP3/Audio)" : "🌐 Öffentlicher Suno-Link"}</span>
          ${fb.listened ? `<span class="badge badge-success">🎧 Angehört</span>` : `<span class="badge">⚪ Neu</span>`}
          ${fb.rating === "super" ? `<span class="badge badge-success">⭐ War super</span>` : ""}
          ${fb.rating === "improve" ? `<span class="badge badge-warn">💬 Verbesserung</span>` : ""}
        </div>
        <div class="feedback-panel${fbClass}">
          <strong>Rückmeldung:</strong> ${escapeHTML(fbText)}
        </div>
        <div class="btn-row">
          ${playBtn}
          ${sunoBtn}
          <button type="button" class="btn btn-danger btn-delete-song" data-id="${escapeHTML(song.id)}" data-title="${escapeHTML(song.title)}">🗑️ Entfernen</button>
        </div>
      </li>
    `;
  }).join("");

  listEl.querySelectorAll(".btn-play-desktop").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-id");
      const song = (catalog.songs || []).find(s => s.id === sid);
      if (!song || !song.audioUrl) return;
      $("player-title").textContent = `Spielt: ${song.title}`;
      const audio = $("desktop-audio");
      audio.src = song.audioUrl;
      audio.play().catch(() => setStatus("Lied konnte nicht abgespielt werden."));
      announce(`Spielt ${song.title}`);
    });
  });

  listEl.querySelectorAll(".btn-open-suno").forEach(btn => {
    btn.addEventListener("click", () => {
      const url = btn.getAttribute("data-url");
      if (url && url.startsWith("https://")) window.open(url, "_blank", "noopener,noreferrer");
    });
  });

  listEl.querySelectorAll(".btn-delete-song").forEach(btn => {
    btn.addEventListener("click", async () => {
      const sid = btn.getAttribute("data-id");
      const title = btn.getAttribute("data-title");
      if (!confirm(`Lied „${title}“ wirklich aus Lauju Musik entfernen?`)) return;
      setStatus(`Entferne „${title}“…`);
      try {
        const res = await apiPost("/api/songs/delete", { id: sid });
        catalog = res.catalog || catalog;
        renderSongs();
        setStatus(`Lied „${title}“ wurde entfernt.`);
      } catch (err) {
        setStatus(`Fehler beim Entfernen: ${err.message}`);
      }
    });
  });
}

async function refreshAll() {
  setStatus("Lade Liederliste und aktuelle Rückmeldungen…");
  try {
    catalog = await apiGet("/api/catalog");
  } catch (err) {
    setStatus(`Katalog-Fehler: ${err.message}`);
  }
  if (window.LaujuFeedbackSync) {
    try {
      const remoteFb = await window.LaujuFeedbackSync.pullAllFeedback();
      Object.assign(feedbackMap, remoteFb || {});
    } catch (e) {}
  }
  renderSongs();
  setStatus(`${(catalog.songs || []).length} Lieder geladen – Rückmeldungen aktuell.`);
}

async function loadConfigUI() {
  try {
    const cfg = await apiGet("/api/config");
    $("cfg-repo").value = cfg.repo || "Lauju1909/Lauju-Musik";
    $("ver-badge").textContent = `v${cfg.version || window.__APP_VERSION__ || "1.0.0"}`;
    $("token-status").textContent = cfg.hasToken
      ? "✅ GitHub-Token ist sicher lokal auf diesem PC gespeichert."
      : "⚠️ Noch kein GitHub-Token hinterlegt – bitte eintragen, um Lieder hochzuladen oder zu entfernen.";
    if (cfg.autoUpdateNotice) {
      setStatus(cfg.autoUpdateNotice);
    }
  } catch (e) {}
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || "");
      const idx = str.indexOf(",");
      resolve(idx >= 0 ? str.slice(idx + 1) : str);
    };
    reader.onerror = () => reject(new Error("Datei konnte nicht gelesen werden."));
    reader.readAsDataURL(file);
  });
}

function readAudioDuration(file) {
  return new Promise((resolve) => {
    try {
      const url = URL.createObjectURL(file);
      const a = new Audio();
      a.preload = "metadata";
      a.onloadedmetadata = () => {
        const dur = isFinite(a.duration) ? Math.round(a.duration) : 0;
        URL.revokeObjectURL(url);
        resolve(dur);
      };
      a.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
      a.src = url;
    } catch (e) {
      resolve(0);
    }
  });
}

function init() {
  ["songs", "add", "settings"].forEach(name => {
    $(`tab-${name}`).addEventListener("click", () => switchTab(name));
  });

  $("btn-refresh-all").addEventListener("click", refreshAll);
  $("btn-contrast").addEventListener("click", () => {
    const on = document.body.classList.toggle("high-contrast");
    $("btn-contrast").setAttribute("aria-pressed", on ? "true" : "false");
  });

  $("btn-update").addEventListener("click", async () => {
    setStatus("Prüfe und installiere App-Updates automatisch…");
    try {
      const res = await apiPost("/api/apply-update", {});
      if (res.updated) {
        setStatus(`✅ Update auf v${res.latestVersion} automatisch installiert! Beim nächsten Start ist die neue Version aktiv.`);
      } else if (res.hasUpdate && res.downloadUrl) {
        setStatus(`Neue Version v${res.latestVersion} verfügbar! Öffne Download…`);
        window.open(res.downloadUrl, "_blank", "noopener,noreferrer");
      } else {
        setStatus(`Deine Windows-App ist aktuell (v${res.currentVersion}).`);
      }
    } catch (err) {
      setStatus(`Update-Prüfung fehlgeschlagen: ${err.message}`);
    }
  });

  document.querySelectorAll(".filter-chip").forEach(btn => {
    btn.addEventListener("click", () => {
      activeFilter = btn.getAttribute("data-filter") || "all";
      document.querySelectorAll(".filter-chip").forEach(b => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
      renderSongs();
    });
  });

  const updateModeFields = () => {
    const mode = $("add-mode").value;
    $("audio-file-group").hidden = mode !== "audio";
    $("lbl-suno-url").textContent = mode === "suno"
      ? "Öffentlicher Suno-Link (Pflicht, https://suno.com/song/…):"
      : "Optionaler Suno-Link (https://suno.com/song/…):";
    $("add-suno-url").required = mode === "suno";
  };
  $("add-mode").addEventListener("change", updateModeFields);
  updateModeFields();

  $("add-file").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file && !$("add-title").value.trim()) {
      $("add-title").value = file.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ");
    }
  });

  $("form-add-song").addEventListener("submit", async (e) => {
    e.preventDefault();
    const mode = $("add-mode").value;
    const title = $("add-title").value.trim();
    const category = $("add-category").value;
    const sunoUrl = $("add-suno-url").value.trim();
    const btn = $("btn-submit-song");

    btn.disabled = true;
    try {
      if (mode === "suno") {
        setStatus(`Veröffentliche Suno-Link „${title}“…`);
        const res = await apiPost("/api/songs/add-suno", { title, category, sunoUrl });
        catalog = res.catalog || catalog;
      } else {
        const file = $("add-file").files && $("add-file").files[0];
        if (!file) throw new Error("Bitte wähle eine MP3- oder WAV-Datei aus.");
        setStatus(`Lade „${title}“ hoch (WAV wird bei Bedarf in MP3 umgewandelt)…`);
        const [audioBase64, durationSec] = await Promise.all([readFileAsBase64(file), readAudioDuration(file)]);
        const res = await apiPost("/api/songs/add-audio", {
          title, category, sunoUrl, filename: file.name, audioBase64, durationSec
        });
        catalog = res.catalog || catalog;
      }
      $("form-add-song").reset();
      updateModeFields();
      renderSongs();
      switchTab("songs");
      setStatus(`✅ „${title}“ wurde erfolgreich veröffentlicht und ist sofort in der Android-App verfügbar!`);
    } catch (err) {
      setStatus(`❌ Fehler: ${err.message}`);
    } finally {
      btn.disabled = false;
    }
  });

  $("form-settings").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await apiPost("/api/config", {
        repo: $("cfg-repo").value.trim(),
        githubToken: $("cfg-token").value.trim()
      });
      $("cfg-token").value = "";
      await loadConfigUI();
      setStatus("✅ Einstellungen sicher lokal gespeichert.");
    } catch (err) {
      setStatus(`❌ ${err.message}`);
    }
  });

  $("btn-test-github").addEventListener("click", async () => {
    setStatus("Teste GitHub-Verbindung…");
    try {
      const res = await apiPost("/api/test-github", {});
      setStatus(`✅ Verbunden mit ${res.fullName} (Schreibrecht: ${res.canPush ? "Ja" : "Nein"}, Öffentlich: ${res.private ? "Nein" : "Ja"}).`);
    } catch (err) {
      setStatus(`❌ ${err.message}`);
    }
  });

  $("btn-clear-token").addEventListener("click", async () => {
    await apiPost("/api/config", { clearToken: true });
    await loadConfigUI();
    setStatus("🗑️ Lokales GitHub-Token gelöscht.");
  });

  // Heartbeat damit der lokale Server läuft solange das Fenster offen ist
  setInterval(() => { fetch("/api/heartbeat").catch(() => {}); }, 3000);

  // Live-Listener für sofortige Rückmeldungen vom Handy
  if (window.LaujuFeedbackSync) {
    window.LaujuFeedbackSync.startLiveFeedbackListener((entry) => {
      feedbackMap[entry.songId] = entry;
      renderSongs();
      const song = (catalog.songs || []).find(s => s.id === entry.songId);
      const name = song ? song.title : entry.songId;
      if (entry.rating === "improve") {
        setStatus(`💬 Neuer Verbesserungsvorschlag zu „${name}“: ${entry.comment}`);
      } else if (entry.rating === "super") {
        setStatus(`⭐ Rückmeldung zu „${name}“: War super (ohne Verbesserung)!`);
      } else if (entry.listened) {
        setStatus(`🎧 „${name}“ wurde gerade angehört.`);
      }
    });
  }

  loadConfigUI();
  refreshAll();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
