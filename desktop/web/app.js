const AUTH_TOKEN = window.__AUTH_TOKEN__ || "";
let catalog = { appTitle: "Lauju Musik", songs: [] };
let feedbackMap = {};
let activeFilter = "all";
let searchQuery = "";
let openManageSongId = null;
let editingSongId = null;
let openLyricsSongId = null;
const FONT_MODES = ["normal", "large", "xlarge"];
let fontModeIndex = 0;
const DEFAULT_CATEGORIES = ["Weihnachten", "Shanty & Meer", "Party & Spaß", "Fußball / BVB", "Fertige Hits", "Noch in Arbeit", "Sonstiges"];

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

function getSunoEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (parsed.protocol !== "https:" || (host !== "suno.com" && !host.endsWith(".suno.com"))) return "";
    const m = parsed.pathname.match(/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i);
    return m ? `https://suno.com/embed/${m[1].toLowerCase()}` : "";
  } catch (e) {
    return "";
  }
}

function updateCategoryDatalist() {
  const dl = $("category-suggestions");
  if (!dl) return;
  const set = new Set(DEFAULT_CATEGORIES);
  (catalog.songs || []).forEach(s => {
    if (s && s.category && s.category.trim()) set.add(s.category.trim());
  });
  dl.innerHTML = Array.from(set).map(c => `<option value="${escapeHTML(c)}"></option>`).join("");
}

function getRevisionBadgeHtml(revStatus) {
  if (revStatus === "wip") return `<span class="badge">🛠️ In Arbeit</span>`;
  if (revStatus === "revised") return `<span class="badge badge-warn">🆕 Überarbeitet – bitte nochmal anhören</span>`;
  if (revStatus === "final") return `<span class="badge badge-success">✅ Fertig</span>`;
  return "";
}

function renderSongs() {
  renderSummary();
  updateCategoryDatalist();
  const listEl = $("song-list");
  const allSongs = catalog.songs || [];
  const q = searchQuery.trim().toLowerCase();
  const songs = allSongs.filter(s => {
    const fb = feedbackMap[s.id] || { listened: false, rating: "none", comment: "" };
    if (activeFilter === "improve" && fb.rating !== "improve") return false;
    if (activeFilter === "revised" && s.revisionStatus !== "revised") return false;
    if (activeFilter === "super" && fb.rating !== "super") return false;
    if (activeFilter === "listened" && !fb.listened) return false;
    if (activeFilter === "unlistened" && fb.listened) return false;
    if (q) {
      const hay = `${s.title || ""} ${s.category || ""} ${s.lyrics || ""} ${fb.comment || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (allSongs.length === 0) {
    listEl.innerHTML = `<li class="empty-state">Noch keine Lieder vorhanden. Wechsle zu „2. Lied hinzufügen“, um dein erstes Lied hinzuzufügen!</li>`;
    return;
  }
  if (songs.length === 0) {
    listEl.innerHTML = `<li class="empty-state">Keine Lieder passen zu Filter oder Suche.</li>`;
    return;
  }

  listEl.innerHTML = songs.map(song => {
    const fullIdx = allSongs.findIndex(x => x.id === song.id);
    const fb = feedbackMap[song.id] || { listened: false, rating: "none", preferredVersion: "", comment: "", updatedAt: 0 };
    const hasV2 = Boolean(song.audioUrl2 || song.sunoUrl2);
    const isManageOpen = openManageSongId === song.id || editingSongId === song.id;
    const isEditing = editingSongId === song.id;
    const isLyricsOpen = openLyricsSongId === song.id;
    let fbClass = "";
    let fbText = "⚪ Noch nicht angehört – noch keine Rückmeldung.";
    const prefLabel = fb.preferredVersion === "v1"
      ? " · 🏆 Favorit: Version 1"
      : fb.preferredVersion === "v2"
        ? " · 🏆 Favorit: Version 2"
        : fb.preferredVersion === "both"
          ? " · 🏆 Favorit: Beide gut"
          : "";
    if (fb.rating === "improve") {
      fbClass = " has-improve";
      fbText = `💬 Verbesserungsvorschlag: ${fb.comment || "Ohne Text"}${prefLabel}`;
    } else if (fb.rating === "super") {
      fbClass = " has-super";
      fbText = `⭐ War super (ohne Verbesserung)${prefLabel}`;
    } else if (fb.preferredVersion) {
      fbClass = " has-super";
      fbText = `🎧 Angehört${prefLabel}`;
    } else if (fb.listened) {
      fbText = "🎧 Bereits angehört (noch keine Bewertung).";
    }

    const metaParts = [song.category || "Sonstiges"];
    if (song.versionLabel) metaParts.push(song.versionLabel);
    if (song.revisionStatus === "wip") metaParts.push("🛠️ In Arbeit");
    if (song.revisionStatus === "revised") metaParts.push("🆕 Überarbeitet");
    if (song.revisionStatus === "final") metaParts.push("✅ Fertig");
    metaParts.push(song.audioUrl ? "🎵 MP3/Audio" : "🌐 Suno-Player");
    if (song.lyrics) metaParts.push("📜 Mit Liedtext");

    const playBtn = song.audioUrl
      ? `<button type="button" class="btn btn-primary btn-play-desktop" data-id="${escapeHTML(song.id)}" data-variant="1">${hasV2 ? "▶ Version 1 anhören" : "▶ Anhören"}</button>`
      : (song.sunoUrl ? `<button type="button" class="btn btn-primary btn-embed-suno" data-title="${escapeHTML(song.title + (hasV2 ? " (Version 1)" : ""))}" data-url="${escapeHTML(song.sunoUrl)}">${hasV2 ? "▶ Version 1 anhören" : "▶ Direkt anhören"}</button>` : "");
    const playBtn2 = song.audioUrl2
      ? `<button type="button" class="btn btn-primary btn-play-desktop" data-id="${escapeHTML(song.id)}" data-variant="2">▶ Version 2 anhören</button>`
      : (song.sunoUrl2 ? `<button type="button" class="btn btn-primary btn-embed-suno" data-title="${escapeHTML(song.title + " (Version 2)")}" data-url="${escapeHTML(song.sunoUrl2)}">▶ Version 2 anhören</button>` : "");

    const openSunoBtn = song.sunoUrl
      ? `<button type="button" class="btn btn-secondary btn-open-suno" data-url="${escapeHTML(song.sunoUrl)}">${hasV2 ? "🌐 Version 1 im Browser" : "🌐 Auf Suno öffnen"}</button>`
      : "";
    const openSunoBtn2 = song.sunoUrl2
      ? `<button type="button" class="btn btn-secondary btn-open-suno" data-url="${escapeHTML(song.sunoUrl2)}">🌐 Version 2 im Browser</button>`
      : "";
    const lyricsBtn = song.lyrics
      ? `<button type="button" class="btn btn-secondary btn-toggle-lyrics" data-id="${escapeHTML(song.id)}" aria-expanded="${isLyricsOpen ? "true" : "false"}">${isLyricsOpen ? "📜 Text ausblenden" : "📜 Liedtext"}</button>`
      : "";

    const revNoteHtml = song.revisionNote
      ? `<div class="revision-banner">📝 Änderungsnotiz: ${escapeHTML(song.revisionNote)}</div>`
      : "";
    const lyricsHtml = (song.lyrics && isLyricsOpen)
      ? `<pre class="lyrics-box" aria-label="Liedtext von ${escapeHTML(song.title)}">${escapeHTML(song.lyrics)}</pre>`
      : "";

    const curVMode = song.versionMode || (hasV2 ? "both" : "single");
    const curRev = song.revisionStatus || "";
    const editPanelHtml = isEditing ? `
      <form class="edit-panel form-edit-song" data-id="${escapeHTML(song.id)}">
        <strong>✏️ Lied bearbeiten</strong>
        <label class="field-label" for="ed-title-${escapeHTML(song.id)}">Titel:</label>
        <input id="ed-title-${escapeHTML(song.id)}" name="title" type="text" class="input-field" required value="${escapeHTML(song.title)}">

        <label class="field-label" for="ed-cat-${escapeHTML(song.id)}">Kategorie / Playlist (auswählen oder eigene tippen):</label>
        <input id="ed-cat-${escapeHTML(song.id)}" name="category" type="text" class="input-field" list="category-suggestions" value="${escapeHTML(song.category || "Sonstiges")}">

        <label class="field-label" for="ed-vmode-${escapeHTML(song.id)}">Suno-Version:</label>
        <select id="ed-vmode-${escapeHTML(song.id)}" name="versionMode" class="input-field">
          <option value="single"${curVMode === "single" ? " selected" : ""}>Einzelversion</option>
          <option value="v1"${curVMode === "v1" ? " selected" : ""}>Version 1 (Suno Take 1)</option>
          <option value="v2"${curVMode === "v2" ? " selected" : ""}>Version 2 (Suno Take 2)</option>
          <option value="both"${curVMode === "both" ? " selected" : ""}>Beide Versionen (Version 1 &amp; 2)</option>
        </select>

        <label class="field-label" for="ed-suno1-${escapeHTML(song.id)}">Suno-Link Version 1:</label>
        <input id="ed-suno1-${escapeHTML(song.id)}" name="sunoUrl" type="url" class="input-field" value="${escapeHTML(song.sunoUrl || "")}" placeholder="https://suno.com/song/...">

        <label class="field-label" for="ed-suno2-${escapeHTML(song.id)}">Suno-Link Version 2 (optional):</label>
        <input id="ed-suno2-${escapeHTML(song.id)}" name="sunoUrl2" type="url" class="input-field" value="${escapeHTML(song.sunoUrl2 || "")}" placeholder="https://suno.com/song/...">

        <label class="field-label" for="ed-rev-${escapeHTML(song.id)}">Bearbeitungs-Status:</label>
        <select id="ed-rev-${escapeHTML(song.id)}" name="revisionStatus" class="input-field">
          <option value=""${curRev === "" ? " selected" : ""}>Normal</option>
          <option value="wip"${curRev === "wip" ? " selected" : ""}>🛠️ In Arbeit</option>
          <option value="revised"${curRev === "revised" ? " selected" : ""}>🆕 Überarbeitet – bitte nochmal anhören</option>
          <option value="final"${curRev === "final" ? " selected" : ""}>✅ Fertig</option>
        </select>

        <label class="field-label" for="ed-revnote-${escapeHTML(song.id)}">Änderungsnotiz:</label>
        <input id="ed-revnote-${escapeHTML(song.id)}" name="revisionNote" type="text" class="input-field" maxlength="300" value="${escapeHTML(song.revisionNote || "")}" placeholder="z. B. Refrain etwas lauter, Ende ruhiger…">

        <label class="field-label" for="ed-lyrics-${escapeHTML(song.id)}">Liedtext (Lyrics):</label>
        <textarea id="ed-lyrics-${escapeHTML(song.id)}" name="lyrics" class="input-field textarea-field" rows="6">${escapeHTML(song.lyrics || "")}</textarea>

        <div class="btn-row">
          <button type="submit" class="btn btn-primary">💾 Änderungen speichern</button>
          <button type="button" class="btn btn-secondary btn-cancel-edit">Abbrechen</button>
        </div>
      </form>
    ` : "";

    const manageDrawerHtml = isManageOpen ? `
      <div class="manage-drawer" role="region" aria-label="Verwaltung für ${escapeHTML(song.title)}">
        <button type="button" class="btn btn-secondary btn-edit-song" data-id="${escapeHTML(song.id)}" aria-expanded="${isEditing ? "true" : "false"}">${isEditing ? "✖ Bearbeiten schließen" : "✏️ Bearbeiten"}</button>
        <button type="button" class="btn btn-secondary btn-mark-revised" data-id="${escapeHTML(song.id)}" data-title="${escapeHTML(song.title)}">🆕 Als überarbeitet markieren</button>
        <button type="button" class="btn btn-secondary btn-reorder" data-id="${escapeHTML(song.id)}" data-dir="up" aria-label="${escapeHTML(song.title)} nach oben verschieben"${fullIdx <= 0 ? " disabled" : ""}>⬆️ Hoch</button>
        <button type="button" class="btn btn-secondary btn-reorder" data-id="${escapeHTML(song.id)}" data-dir="down" aria-label="${escapeHTML(song.title)} nach unten verschieben"${fullIdx >= allSongs.length - 1 ? " disabled" : ""}>⬇️ Runter</button>
        ${openSunoBtn}
        ${openSunoBtn2}
        <button type="button" class="btn btn-danger btn-delete-song" data-id="${escapeHTML(song.id)}" data-title="${escapeHTML(song.title)}">🗑️ Entfernen</button>
      </div>
    ` : "";

    return `
      <li class="song-card${song.revisionStatus === "revised" ? " revised" : ""}">
        <div class="song-header">
          <h3 class="song-title">${escapeHTML(song.title)}</h3>
          <p class="song-summary-line">${escapeHTML(metaParts.join(" · "))}</p>
        </div>
        ${revNoteHtml}
        <div class="feedback-panel${fbClass}">
          <strong>Rückmeldung:</strong> ${escapeHTML(fbText)}
        </div>
        <div class="btn-row">
          ${playBtn}
          ${playBtn2}
          ${lyricsBtn}
          <button type="button" class="btn btn-secondary btn-toggle-manage" data-id="${escapeHTML(song.id)}" aria-expanded="${isManageOpen ? "true" : "false"}">${isManageOpen ? "✖ Verwalten schließen" : "🛠️ Verwalten"}</button>
        </div>
        ${manageDrawerHtml}
        ${lyricsHtml}
        ${editPanelHtml}
      </li>
    `;
  }).join("");

  listEl.querySelectorAll(".btn-toggle-manage").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-id");
      if (openManageSongId === sid) {
        openManageSongId = null;
        if (editingSongId === sid) editingSongId = null;
      } else {
        openManageSongId = sid;
      }
      renderSongs();
    });
  });

  listEl.querySelectorAll(".btn-play-desktop").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-id");
      const variant = parseInt(btn.getAttribute("data-variant") || "1", 10);
      const song = (catalog.songs || []).find(s => s.id === sid);
      const src = variant === 2 ? (song && song.audioUrl2) : (song && song.audioUrl);
      if (!song || !src) return;
      const label = (song.audioUrl2 || song.sunoUrl2) ? `${song.title} (Version ${variant})` : song.title;
      $("mini-player").hidden = false;
      $("desktop-suno-embed").innerHTML = "";
      $("desktop-audio").hidden = false;
      $("player-title").textContent = `Spielt: ${label}`;
      const audio = $("desktop-audio");
      audio.src = src;
      audio.play().catch(() => setStatus("Lied konnte nicht abgespielt werden."));
      announce(`Spielt ${label}`);
    });
  });

  listEl.querySelectorAll(".btn-embed-suno").forEach(btn => {
    btn.addEventListener("click", () => {
      const url = btn.getAttribute("data-url");
      const title = btn.getAttribute("data-title") || "Lied";
      const embedUrl = getSunoEmbedUrl(url);
      if (!embedUrl) {
        if (url && url.startsWith("https://")) window.open(url, "_blank", "noopener,noreferrer");
        return;
      }
      const audio = $("desktop-audio");
      if (audio && !audio.paused) audio.pause();
      audio.hidden = true;
      $("mini-player").hidden = false;
      $("player-title").textContent = `Player: ${title}`;
      $("desktop-suno-embed").innerHTML = `<iframe src="${escapeHTML(embedUrl)}" title="${escapeHTML(title)}" allow="autoplay; encrypted-media" style="width:100%;height:240px;border:0;border-radius:10px;background:#000;margin-top:8px;"></iframe>`;
      announce(`Player für ${title} geöffnet.`);
    });
  });

  listEl.querySelectorAll(".btn-open-suno").forEach(btn => {
    btn.addEventListener("click", () => {
      const url = btn.getAttribute("data-url");
      if (url && url.startsWith("https://")) window.open(url, "_blank", "noopener,noreferrer");
    });
  });

  listEl.querySelectorAll(".btn-toggle-lyrics").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-id");
      openLyricsSongId = openLyricsSongId === sid ? null : sid;
      renderSongs();
    });
  });

  listEl.querySelectorAll(".btn-edit-song").forEach(btn => {
    btn.addEventListener("click", () => {
      const sid = btn.getAttribute("data-id");
      editingSongId = editingSongId === sid ? null : sid;
      renderSongs();
      if (editingSongId) {
        const inp = $(`ed-title-${sid}`);
        if (inp) inp.focus();
      }
    });
  });

  listEl.querySelectorAll(".btn-cancel-edit").forEach(btn => {
    btn.addEventListener("click", () => {
      editingSongId = null;
      renderSongs();
    });
  });

  listEl.querySelectorAll(".form-edit-song").forEach(form => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sid = form.getAttribute("data-id");
      const fd = new FormData(form);
      setStatus("Speichere Änderungen auf GitHub…");
      try {
        const res = await apiPost("/api/songs/edit", {
          id: sid,
          title: String(fd.get("title") || "").trim(),
          category: String(fd.get("category") || "Sonstiges").trim(),
          versionMode: String(fd.get("versionMode") || "single"),
          sunoUrl: String(fd.get("sunoUrl") || "").trim(),
          sunoUrl2: String(fd.get("sunoUrl2") || "").trim(),
          revisionStatus: String(fd.get("revisionStatus") || ""),
          revisionNote: String(fd.get("revisionNote") || "").trim(),
          lyrics: String(fd.get("lyrics") || "").trim()
        });
        catalog = res.catalog || catalog;
        editingSongId = null;
        renderSongs();
        setStatus("✅ Änderungen wurden gespeichert und sind sofort in der Android-App sichtbar!");
      } catch (err) {
        setStatus(`❌ Fehler beim Speichern: ${err.message}`);
      }
    });
  });

  listEl.querySelectorAll(".btn-mark-revised").forEach(btn => {
    btn.addEventListener("click", async () => {
      const sid = btn.getAttribute("data-id");
      const title = btn.getAttribute("data-title");
      const note = prompt(`Optional: Kurze Notiz, was an „${title}“ überarbeitet wurde (leer lassen wenn nicht nötig):`, "");
      if (note === null) return;
      setStatus(`Markiere „${title}“ als überarbeitet…`);
      try {
        const res = await apiPost("/api/songs/edit", {
          id: sid,
          revisionStatus: "revised",
          revisionNote: note.trim()
        });
        catalog = res.catalog || catalog;
        renderSongs();
        setStatus(`🆕 „${title}“ ist jetzt als überarbeitet markiert – auf Android ganz deutlich hervorgehoben!`);
      } catch (err) {
        setStatus(`❌ Fehler: ${err.message}`);
      }
    });
  });

  listEl.querySelectorAll(".btn-reorder").forEach(btn => {
    btn.addEventListener("click", async () => {
      const sid = btn.getAttribute("data-id");
      const direction = btn.getAttribute("data-dir");
      setStatus("Ändere Reihenfolge…");
      try {
        const res = await apiPost("/api/songs/reorder", { id: sid, direction });
        catalog = res.catalog || catalog;
        renderSongs();
        setStatus("✅ Reihenfolge wurde aktualisiert.");
      } catch (err) {
        setStatus(`❌ Fehler beim Sortieren: ${err.message}`);
      }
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
  if ($("btn-fontsize")) {
    $("btn-fontsize").addEventListener("click", () => {
      fontModeIndex = (fontModeIndex + 1) % FONT_MODES.length;
      const mode = FONT_MODES[fontModeIndex];
      document.body.classList.remove("font-large", "font-xlarge");
      if (mode === "large") document.body.classList.add("font-large");
      if (mode === "xlarge") document.body.classList.add("font-xlarge");
      const label = mode === "large" ? "🔠 Schrift: Groß" : mode === "xlarge" ? "🔠 Schrift: Sehr groß" : "🔠 Schrift: Normal";
      $("btn-fontsize").textContent = label;
      announce(label);
    });
  }
  if ($("desktop-search")) {
    $("desktop-search").addEventListener("input", (e) => {
      searchQuery = e.target.value || "";
      renderSongs();
    });
  }
  if ($("btn-close-player")) {
    $("btn-close-player").addEventListener("click", () => {
      const audio = $("desktop-audio");
      if (audio && !audio.paused) audio.pause();
      $("desktop-suno-embed").innerHTML = "";
      $("mini-player").hidden = true;
      announce("Player geschlossen.");
    });
  }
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
    const vMode = $("add-version-mode").value;
    const isBoth = vMode === "both";
    $("audio-file-group").hidden = mode !== "audio";
    $("version2-group").hidden = !isBoth;
    $("audio-file-2-group").hidden = !isBoth || mode !== "audio";
    $("lbl-audio-file").textContent = isBoth
      ? "Audiodatei Version 1 (.mp3, .wav, .m4a, .ogg):"
      : "Audiodatei auswählen (.mp3, .wav, .m4a, .ogg):";
    $("lbl-suno-url").textContent = mode === "suno"
      ? (isBoth ? "Öffentlicher Suno-Link Version 1 (Pflicht, https://suno.com/song/…):" : "Öffentlicher Suno-Link (Pflicht, https://suno.com/song/…):")
      : (isBoth ? "Optionaler Suno-Link Version 1 (https://suno.com/song/…):" : "Optionaler Suno-Link (https://suno.com/song/…):");
    $("lbl-suno-url-2").textContent = mode === "suno"
      ? "Öffentlicher Suno-Link Version 2 (Pflicht bei beiden Versionen, https://suno.com/song/…):"
      : "Optionaler Suno-Link Version 2 (https://suno.com/song/…):";
    $("add-suno-url").required = mode === "suno";
    $("add-suno-url-2").required = mode === "suno" && isBoth;
  };
  $("add-mode").addEventListener("change", updateModeFields);
  $("add-version-mode").addEventListener("change", updateModeFields);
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
    const versionMode = $("add-version-mode").value;
    const isBoth = versionMode === "both";
    const title = $("add-title").value.trim();
    const category = ($("add-category").value || "").trim() || "Sonstiges";
    const revisionStatus = $("add-revision-status").value || "";
    const revisionNote = ($("add-revision-note").value || "").trim();
    const lyrics = ($("add-lyrics").value || "").trim();
    const sunoUrl = $("add-suno-url").value.trim();
    const sunoUrl2 = isBoth ? $("add-suno-url-2").value.trim() : "";
    const btn = $("btn-submit-song");

    btn.disabled = true;
    try {
      if (mode === "suno") {
        setStatus(`Veröffentliche Suno-Link „${title}“…`);
        const res = await apiPost("/api/songs/add-suno", {
          title, category, versionMode, revisionStatus, revisionNote, lyrics, sunoUrl, sunoUrl2
        });
        catalog = res.catalog || catalog;
      } else {
        const file = $("add-file").files && $("add-file").files[0];
        if (!file) throw new Error("Bitte wähle eine MP3- oder WAV-Datei für Version 1 aus.");
        let filename2 = "";
        let audioBase64_2 = "";
        if (isBoth) {
          const file2 = $("add-file-2").files && $("add-file-2").files[0];
          if (!file2) throw new Error("Bitte wähle auch die Audiodatei für Version 2 aus.");
          filename2 = file2.name;
          audioBase64_2 = await readFileAsBase64(file2);
        }
        setStatus(`Lade „${title}“ hoch (WAV wird bei Bedarf in MP3 umgewandelt)…`);
        const [audioBase64, durationSec] = await Promise.all([readFileAsBase64(file), readAudioDuration(file)]);
        const res = await apiPost("/api/songs/add-audio", {
          title, category, versionMode, revisionStatus, revisionNote, lyrics, sunoUrl, sunoUrl2,
          filename: file.name, audioBase64, durationSec,
          filename2, audioBase64_2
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
