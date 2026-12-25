const CURRENT_APP_VERSION = "1.0.0";
const UPDATE_REPO = "Lauju1909/Lauju-Musik";

function parseSemver(ver) {
  return String(ver || "0.0.0")
    .replace(/^v/i, "")
    .split(".")
    .map(n => parseInt(n, 10) || 0);
}

function isNewerVersion(remoteVer, localVer) {
  const r = parseSemver(remoteVer);
  const l = parseSemver(localVer);
  const maxLen = Math.max(r.length, l.length);
  for (let i = 0; i < maxLen; i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

async function checkForAppUpdate(lang = "de") {
  const apiUrl = `https://api.github.com/repos/${UPDATE_REPO}/releases/latest`;
  const resp = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
  if (!resp.ok) {
    throw new Error(lang === "en" ? "Update check failed." : "Update-Prüfung fehlgeschlagen.");
  }
  const rel = await resp.json();
  const tag = String(rel.tag_name || "").replace(/^v/i, "");
  if (tag && isNewerVersion(tag, CURRENT_APP_VERSION)) {
    const apkAsset = (rel.assets || []).find(a => a && typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"));
    return {
      hasUpdate: true,
      latestVersion: tag,
      downloadUrl: apkAsset ? apkAsset.browser_download_url : (rel.html_url || `https://github.com/${UPDATE_REPO}/releases/latest`)
    };
  }
  return { hasUpdate: false, latestVersion: CURRENT_APP_VERSION, downloadUrl: null };
}

if (typeof window !== "undefined") {
  window.LaujuUpdater = { CURRENT_APP_VERSION, parseSemver, isNewerVersion, checkForAppUpdate };
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { CURRENT_APP_VERSION, parseSemver, isNewerVersion, checkForAppUpdate };
}
