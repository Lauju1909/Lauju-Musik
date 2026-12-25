const assert = require("assert");
const app = require("./www/app.js");
const updater = require("./www/updater.js");
const fbSync = require("./www/feedback_sync.js");

console.log("=== Lauju Musik Android Unit Tests ===");

assert.strictEqual(app.escapeHTML('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
console.log("✓ 1. HTML/XSS escaping verified");

assert.strictEqual(app.isSafeHttpsUrl("https://github.com/Lauju1909/Lauju-Musik/releases/download/music-catalog/test.mp3"), true);
assert.strictEqual(app.isSafeHttpsUrl("http://insecure.example.com/a.mp3"), false);
assert.strictEqual(app.isSafeHttpsUrl("javascript:alert(1)"), false);
assert.strictEqual(
  app.getSunoEmbedUrl("https://suno.com/song/36647c61-7578-427f-a7eb-74651958efbc"),
  "https://suno.com/embed/36647c61-7578-427f-a7eb-74651958efbc"
);
assert.strictEqual(app.getSunoEmbedUrl("https://evil.example.com/song/36647c61-7578-427f-a7eb-74651958efbc"), "");
console.log("✓ 2. Strict HTTPS URL & official Suno embed URL validation verified");

assert.strictEqual(app.detectInitialLanguage("de-DE", null), "de");
assert.strictEqual(app.detectInitialLanguage("en-US", null), "en");
assert.strictEqual(app.detectInitialLanguage("en-US", "de"), "de");
console.log("✓ 3. Automatic DE/EN language detection verified");

const clean = app.sanitizeCatalog({
  appTitle: "Lauju Musik",
  songs: [
    { id: "s1", title: "Weihnachtsmann", category: "Weihnachten", versionMode: "v1", versionLabel: "Version 1", revisionStatus: "revised", revisionNote: "Refrain lauter", lyrics: "[Strophe 1]\nHo ho ho", audioUrl: "https://github.com/Lauju1909/Lauju-Musik/releases/download/music-catalog/s1.mp3", durationSec: 224 },
    { id: "bad", title: "Evil", audioUrl: "javascript:alert(1)" },
    { id: "s2", title: "Fernbedienung", category: "Party", versionMode: "both", versionLabel: "Version 1 & 2", revisionStatus: "invalid_value", sunoUrl: "https://suno.com/song/08d8a687-1714-4f38-9390-7cbff24c5410", sunoUrl2: "https://suno.com/song/36647c61-7578-427f-a7eb-74651958efbc" }
  ]
});
assert.strictEqual(clean.songs.length, 2);
assert.strictEqual(clean.songs[0].kind, "audio");
assert.strictEqual(clean.songs[0].versionLabel, "Version 1");
assert.strictEqual(clean.songs[0].revisionStatus, "revised");
assert.strictEqual(clean.songs[0].revisionNote, "Refrain lauter");
assert.strictEqual(clean.songs[0].lyrics, "[Strophe 1]\nHo ho ho");
assert.strictEqual(clean.songs[1].kind, "suno");
assert.strictEqual(clean.songs[1].hasVersion2, true);
assert.strictEqual(clean.songs[1].revisionStatus, "");
assert.strictEqual(clean.songs[1].sunoUrl2, "https://suno.com/song/36647c61-7578-427f-a7eb-74651958efbc");
console.log("✓ 4. Catalog sanitization, Suno Version 1/2, lyrics, revision status & unsafe URL filtering verified");

const fb1 = fbSync.sanitizeFeedbackEntry({ songId: "s1", listened: true, rating: "super", preferredVersion: "v2", comment: "" });
assert.strictEqual(fb1.listened, true);
assert.strictEqual(fb1.rating, "super");
assert.strictEqual(fb1.preferredVersion, "v2");
const fb2 = fbSync.sanitizeFeedbackEntry({ songId: "s1", rating: "improve", comment: "Text in Strophe 2 bitte ändern" });
assert.strictEqual(fb2.listened, true);
assert.strictEqual(fb2.rating, "improve");
assert.strictEqual(fb2.comment, "Text in Strophe 2 bitte ändern");
assert.strictEqual(fbSync.sanitizeFeedbackEntry({ songId: "s1", rating: "hacked", preferredVersion: "bad" }).preferredVersion, "");
assert.strictEqual(fbSync.sanitizeFeedbackEntry({ songId: "s1", rating: "hacked" }).rating, "none");
console.log("✓ 5. Feedback sanitization (listened / super / improve / preferredVersion) verified");

assert.strictEqual(app.getNextSongIndex(clean.songs, -1, 1), 0);
assert.strictEqual(app.formatTime(224), "3:44");
assert.strictEqual(updater.isNewerVersion("1.0.1", "1.0.0"), true);
assert.strictEqual(updater.isNewerVersion("1.0.0", "1.0.0"), false);
console.log("✓ 6. Playlist navigation & auto-updater SemVer verified");

console.log("=== ALL LAUJU MUSIK ANDROID TESTS PASSED 100%! ===");
