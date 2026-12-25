#!/usr/bin/env python3
"""
Lauju Musik – Barrierefreie Windows-App (NVDA-optimiert)
Lieder hinzufügen (MP3/WAV oder öffentlicher Suno-Link), entfernen, anhören
und Rückmeldungen (Angehört / War super / Verbesserungsvorschlag) live einsehen.
"""

import base64
import hashlib
import hmac
import http.server
import json
import mimetypes
import os
import re
import secrets
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timezone
from pathlib import Path

from app_version import APP_NAME, CATALOG_RELEASE_TAG, GITHUB_REPO, __version__

MAX_BODY_BYTES = 80 * 1024 * 1024  # 80 MB max für WAV/MP3 Upload
ALLOWED_AUDIO_EXTS = {".mp3", ".wav", ".m4a", ".ogg"}


def get_resource_dir() -> Path:
    if getattr(sys, "frozen", False) and hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS) / "web"
    return Path(__file__).resolve().parent / "web"


def get_config_dir() -> Path:
    base = os.environ.get("APPDATA") or os.environ.get("XDG_CONFIG_HOME") or str(Path.home())
    cfg_dir = Path(base) / "LaujuMusik"
    cfg_dir.mkdir(parents=True, exist_ok=True)
    return cfg_dir


def get_config_path() -> Path:
    return get_config_dir() / "config.json"


def load_config() -> dict:
    p = get_config_path()
    default = {"githubToken": "", "repo": GITHUB_REPO, "language": "de"}
    if not p.exists():
        return default
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            default.update({k: v for k, v in data.items() if k in default})
    except Exception:
        pass
    return default


def save_config(cfg: dict) -> dict:
    clean = {
        "githubToken": str(cfg.get("githubToken", "")).strip(),
        "repo": str(cfg.get("repo", GITHUB_REPO)).strip() or GITHUB_REPO,
        "language": "en" if cfg.get("language") == "en" else "de",
    }
    p = get_config_path()
    p.write_text(json.dumps(clean, indent=2, ensure_ascii=False), encoding="utf-8")
    return clean


def parse_semver(ver: str) -> tuple:
    cleaned = str(ver or "0.0.0").strip().lstrip("vV")
    parts = []
    for seg in cleaned.split("."):
        try:
            parts.append(int(re.sub(r"[^0-9].*$", "", seg) or "0"))
        except ValueError:
            parts.append(0)
    while len(parts) < 3:
        parts.append(0)
    return tuple(parts[:3])


def is_newer_version(remote_ver: str, local_ver: str) -> bool:
    return parse_semver(remote_ver) > parse_semver(local_ver)


def is_valid_https_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(str(url or "").strip())
        return parsed.scheme == "https" and bool(parsed.netloc)
    except Exception:
        return False


def is_trusted_github_download_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(str(url or "").strip())
        host = (parsed.hostname or "").lower()
        return parsed.scheme == "https" and (
            host == "github.com"
            or host.endswith(".github.com")
            or host.endswith(".githubusercontent.com")
        )
    except Exception:
        return False


def is_valid_suno_url(url: str) -> bool:
    try:
        parsed = urllib.parse.urlparse(str(url or "").strip())
        host = (parsed.hostname or "").lower()
        return parsed.scheme == "https" and (host == "suno.com" or host.endswith(".suno.com"))
    except Exception:
        return False


def _has_playable_audio_header(url: str) -> bool:
    """Prüft per Range-Request, ob eine Audio-URL wirklich unverschlüsseltes MP3/M4A/OGG/WAV liefert."""
    try:
        req = urllib.request.Request(
            url,
            headers={
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
                "Range": "bytes=0-31",
            },
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            head = resp.read(32)
        if len(head) < 12:
            return False
        if head.startswith(b"ID3") or (head[0] == 0xFF and (head[1] & 0xE0) == 0xE0):
            return True  # MP3
        if head[4:8] == b"ftyp":
            return True  # MP4 / M4A
        if head.startswith(b"OggS") or head.startswith(b"RIFF") or head.startswith(b"fLaC"):
            return True
    except Exception:
        pass
    return False


def resolve_public_suno_audio(suno_url: str) -> str:
    """Liest bei einem öffentlichen Suno-Link nur dann eine direkte Audio-URL aus, wenn sie unverschlüsselt abspielbar ist."""
    if not is_valid_suno_url(suno_url):
        return ""
    m_id = re.search(r"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})", suno_url)
    if not m_id:
        return ""
    clip_id = m_id.group(1).lower()
    try:
        req = urllib.request.Request(
            f"https://suno.com/song/{clip_id}",
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
        )
        with urllib.request.urlopen(req, timeout=10) as resp:
            html = resp.read(1024 * 1024).decode("utf-8", errors="ignore")
        pattern = r'https://[^"\'<>\s\\]+/' + re.escape(clip_id) + r'\.(?:m4a|mp3)'
        m_audio = re.search(pattern, html, re.IGNORECASE)
        if m_audio and is_valid_https_url(m_audio.group(0)):
            candidate = m_audio.group(0)
            if _has_playable_audio_header(candidate):
                return candidate
    except Exception:
        pass
    return ""


def sanitize_slug(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(text or "song")).strip("_")
    return (slug[:48] or "song").lower()


def _github_request(url: str, token: str = "", method: str = "GET", body: bytes = None, content_type: str = "application/json", timeout: int = 25):
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": f"LaujuMusik/{__version__}",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if body is not None:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read()
        return resp.status, json.loads(raw.decode("utf-8")) if raw else {}


def fetch_remote_catalog(repo: str, token: str = "") -> tuple:
    """Liest songs.json aus GitHub (gibt (catalog_dict, file_sha) zurück)."""
    api_url = f"https://api.github.com/repos/{repo}/contents/songs.json"
    try:
        _, data = _github_request(api_url, token=token, method="GET")
        content_b64 = data.get("content", "")
        raw_text = base64.b64decode(content_b64).decode("utf-8")
        cat = json.loads(raw_text)
        if not isinstance(cat, dict):
            cat = {"appTitle": APP_NAME, "songs": []}
        if not isinstance(cat.get("songs"), list):
            cat["songs"] = []
        return cat, data.get("sha")
    except urllib.error.HTTPError as exc:
        if exc.code == 404:
            return {"appTitle": APP_NAME, "updatedAt": "", "songs": []}, None
        raise


def commit_remote_catalog(repo: str, token: str, catalog: dict, sha: str = None, message: str = "Update songs.json [skip ci]") -> dict:
    if not token:
        raise ValueError("Bitte zuerst deinen GitHub-Token unter „Einstellungen“ speichern.")
    catalog["appTitle"] = APP_NAME
    catalog["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    encoded = base64.b64encode((json.dumps(catalog, indent=2, ensure_ascii=False) + "\n").encode("utf-8")).decode("ascii")
    payload = {"message": message, "content": encoded}
    if sha:
        payload["sha"] = sha
    api_url = f"https://api.github.com/repos/{repo}/contents/songs.json"
    _, res = _github_request(api_url, token=token, method="PUT", body=json.dumps(payload).encode("utf-8"))
    return res


def ensure_music_catalog_release(repo: str, token: str) -> dict:
    """Stellt sicher, dass das GitHub-Release 'music-catalog' für Audio-Dateien existiert."""
    tag_url = f"https://api.github.com/repos/{repo}/releases/tags/{CATALOG_RELEASE_TAG}"
    try:
        _, rel = _github_request(tag_url, token=token, method="GET")
        return rel
    except urllib.error.HTTPError as exc:
        if exc.code != 404:
            raise
    create_url = f"https://api.github.com/repos/{repo}/releases"
    payload = {
        "tag_name": CATALOG_RELEASE_TAG,
        "name": "Lauju Musik – Audiokatalog",
        "body": "Öffentlicher Audiospeicher für Lauju Musik (automatisch verwaltet).",
        "draft": False,
        "prerelease": False,
    }
    _, rel = _github_request(create_url, token=token, method="POST", body=json.dumps(payload).encode("utf-8"))
    return rel


def convert_wav_to_mp3_if_possible(raw_bytes: bytes, filename: str) -> tuple:
    """Wandelt .wav automatisch in kompaktes .mp3 (192k) um, falls ffmpeg verfügbar ist."""
    ext = Path(filename).suffix.lower()
    if ext != ".wav":
        return raw_bytes, filename
    ffmpeg_exe = shutil.which("ffmpeg")
    if not ffmpeg_exe:
        try:
            import imageio_ffmpeg  # type: ignore
            ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            ffmpeg_exe = None
    if not ffmpeg_exe:
        return raw_bytes, filename

    with tempfile.TemporaryDirectory() as tmpdir:
        in_path = Path(tmpdir) / "input.wav"
        out_path = Path(tmpdir) / "output.mp3"
        in_path.write_bytes(raw_bytes)
        try:
            subprocess.run(
                [ffmpeg_exe, "-y", "-i", str(in_path), "-b:a", "192k", str(out_path)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=True,
                timeout=90,
            )
            if out_path.exists() and out_path.stat().st_size > 1024:
                new_name = Path(filename).stem + ".mp3"
                return out_path.read_bytes(), new_name
        except Exception:
            pass
    return raw_bytes, filename


def upload_audio_to_release(repo: str, token: str, filename: str, raw_bytes: bytes) -> str:
    rel = ensure_music_catalog_release(repo, token)
    upload_base = rel.get("upload_url", "").split("{")[0]
    if not upload_base:
        raise RuntimeError("GitHub Release Upload-URL fehlt.")
    asset_name = f"{int(time.time())}_{sanitize_slug(Path(filename).stem)}{Path(filename).suffix.lower()}"
    ctype = mimetypes.guess_type(asset_name)[0] or "application/octet-stream"
    upload_url = f"{upload_base}?name={urllib.parse.quote(asset_name)}"
    _, asset = _github_request(upload_url, token=token, method="POST", body=raw_bytes, content_type=ctype, timeout=90)
    dl_url = asset.get("browser_download_url", "")
    if not is_valid_https_url(dl_url):
        raise RuntimeError("Ungültige Download-URL vom Release erhalten.")
    return dl_url


def cleanup_old_update_artifacts():
    """Räumt nach einem automatischen Windows-Update die alte .old.tmp Datei sauber auf."""
    if not getattr(sys, "frozen", False):
        return
    try:
        exe_path = Path(sys.executable).resolve()
        old_tmp = exe_path.parent / f".{exe_path.name}.old.tmp"
        if old_tmp.exists():
            old_tmp.unlink(missing_ok=True)
    except Exception:
        pass


def fetch_latest_app_release(repo: str = GITHUB_REPO) -> dict | None:
    """Findet das neueste App-Release (ignoriert das music-catalog Daten-Release)."""
    api_url = f"https://api.github.com/repos/{repo}/releases?per_page=10"
    _, releases = _github_request(api_url, method="GET", timeout=12)
    if not isinstance(releases, list):
        return None
    for rel in releases:
        if not isinstance(rel, dict) or rel.get("draft"):
            continue
        tag = str(rel.get("tag_name", "")).strip()
        if not tag or tag == CATALOG_RELEASE_TAG:
            continue
        if re.match(r"^v?\d+\.\d+\.\d+", tag):
            return rel
    return None


def check_windows_update(repo: str = GITHUB_REPO) -> dict:
    rel = fetch_latest_app_release(repo)
    if not rel:
        return {"hasUpdate": False, "currentVersion": __version__, "latestVersion": __version__, "downloadUrl": None}
    tag = str(rel.get("tag_name", "")).lstrip("vV")
    if tag and is_newer_version(tag, __version__):
        assets = rel.get("assets", []) or []
        exe_asset = next((a for a in assets if str(a.get("name", "")).lower().endswith(".exe")), None)
        sha_asset = next((a for a in assets if str(a.get("name", "")) == "SHA256SUMS.txt"), None)
        return {
            "hasUpdate": True,
            "currentVersion": __version__,
            "latestVersion": tag,
            "assetName": exe_asset.get("name") if exe_asset else "",
            "downloadUrl": exe_asset.get("browser_download_url") if exe_asset else rel.get("html_url"),
            "shaUrl": sha_asset.get("browser_download_url") if sha_asset else None,
        }
    return {"hasUpdate": False, "currentVersion": __version__, "latestVersion": __version__, "downloadUrl": None}


def download_and_apply_windows_update(repo: str = GITHUB_REPO) -> dict:
    """Lädt ein neues Windows-EXE-Release herunter, prüft SHA-256 (falls vorhanden) und tauscht die EXE atomar aus."""
    info = check_windows_update(repo)
    if not info.get("hasUpdate"):
        return {"updated": False, "reason": "up_to_date", **info}

    dl_url = info.get("downloadUrl") or ""
    if not is_trusted_github_download_url(dl_url) or not dl_url.lower().endswith(".exe"):
        return {"updated": False, "reason": "no_exe_asset", **info}

    if not getattr(sys, "frozen", False) or sys.platform != "win32":
        return {"updated": False, "reason": "not_frozen_windows", **info}

    updates_dir = get_config_dir() / "Updates"
    updates_dir.mkdir(parents=True, exist_ok=True)
    tmp_exe = updates_dir / f"Lauju_Musik_v{info['latestVersion']}.exe"

    req = urllib.request.Request(dl_url, headers={"User-Agent": f"LaujuMusik/{__version__}"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = resp.read()
    if len(data) < 500_000:
        raise RuntimeError("Heruntergeladene Update-Datei ist unvollständig.")

    # Fail-Closed SHA-256-Prüfung, sobald SHA256SUMS.txt am Release vorhanden ist
    if info.get("shaUrl"):
        if not is_trusted_github_download_url(info["shaUrl"]) or not info.get("assetName"):
            raise RuntimeError("Ungültige SHA-256-Prüfsummen-URL – Update aus Sicherheitsgründen abgebrochen.")
        sha_req = urllib.request.Request(info["shaUrl"], headers={"User-Agent": f"LaujuMusik/{__version__}"})
        with urllib.request.urlopen(sha_req, timeout=15) as sr:
            sha_text = sr.read().decode("utf-8", errors="ignore")
        expected = None
        for line in sha_text.splitlines():
            parts = line.strip().split()
            if len(parts) >= 2 and parts[-1].lstrip("*") == info["assetName"]:
                expected = parts[0].lower()
                break
        if not expected or not re.match(r"^[0-9a-f]{64}$", expected):
            raise RuntimeError("SHA-256-Eintrag für das Update fehlt – Installation abgebrochen.")
        actual = hashlib.sha256(data).hexdigest().lower()
        if not hmac.compare_digest(actual, expected):
            raise RuntimeError("SHA-256-Prüfsumme des Updates stimmt nicht überein!")

    tmp_exe.write_bytes(data)
    exe_path = Path(sys.executable).resolve()
    old_tmp = exe_path.parent / f".{exe_path.name}.old.tmp"
    if old_tmp.exists():
        old_tmp.unlink(missing_ok=True)
    exe_path.rename(old_tmp)
    try:
        shutil.copy2(tmp_exe, exe_path)
    except Exception:
        # Rollback bei Fehler
        if not exe_path.exists() and old_tmp.exists():
            old_tmp.rename(exe_path)
        raise
    tmp_exe.unlink(missing_ok=True)
    return {"updated": True, "latestVersion": info["latestVersion"], "currentVersion": __version__}


def start_background_auto_updater(state: "AppServerState"):
    def _worker():
        time.sleep(6)
        try:
            cfg = load_config()
            res = download_and_apply_windows_update(cfg["repo"])
            if res.get("updated"):
                state.auto_update_notice = f"✅ Update auf v{res['latestVersion']} automatisch installiert! Beim nächsten Start ist die neue Version aktiv."
        except Exception:
            pass

    threading.Thread(target=_worker, daemon=True).start()


class AppServerState:
    def __init__(self, session_token: str, web_dir: Path):
        self.session_token = session_token
        self.web_dir = web_dir
        self.last_heartbeat = time.time()
        self.auto_update_notice = ""


def make_handler(state: AppServerState):
    class LaujuHandler(http.server.BaseHTTPRequestHandler):
        def log_message(self, format, *args):
            return  # Stilles Logging

        def _send_bytes(self, status: int, content_type: str, data: bytes):
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", "default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; media-src 'self' https: blob: data:; connect-src 'self' https: wss:; img-src 'self' https: data: blob:; frame-src 'self' https://suno.com;")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(data)

        def _send_json(self, status: int, obj: dict):
            self._send_bytes(status, "application/json; charset=utf-8", json.dumps(obj, ensure_ascii=False).encode("utf-8"))

        def _check_auth(self) -> bool:
            tok = self.headers.get("X-Auth-Token", "")
            return hmac.compare_digest(tok.encode("utf-8"), state.session_token.encode("utf-8"))

        def _read_body_bytes(self) -> bytes:
            length = int(self.headers.get("Content-Length", "0") or "0")
            if length < 0 or length > MAX_BODY_BYTES:
                raise ValueError("Payload too large")
            return self.rfile.read(length) if length > 0 else b""

        def do_GET(self):
            state.last_heartbeat = time.time()
            parsed = urllib.parse.urlparse(self.path)
            path = parsed.path

            if path == "/api/heartbeat":
                self._send_json(200, {"status": "alive", "version": __version__})
                return

            if path.startswith("/api/"):
                if not self._check_auth():
                    self._send_json(403, {"error": "Ungültiges Sitzungs-Token"})
                    return

                if path == "/api/config":
                    cfg = load_config()
                    self._send_json(200, {
                        "repo": cfg["repo"],
                        "language": cfg["language"],
                        "hasToken": bool(cfg["githubToken"]),
                        "version": __version__,
                        "autoUpdateNotice": state.auto_update_notice,
                    })
                    return

                if path == "/api/catalog":
                    cfg = load_config()
                    try:
                        cat, _ = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                        self._send_json(200, cat)
                    except Exception as exc:
                        self._send_json(502, {"error": f"Katalog konnte nicht geladen werden: {exc}"})
                    return

                if path == "/api/check-update":
                    cfg = load_config()
                    try:
                        self._send_json(200, check_windows_update(cfg["repo"]))
                    except Exception as exc:
                        self._send_json(502, {"error": str(exc)})
                    return

                self._send_json(404, {"error": "Nicht gefunden"})
                return

            # Statische Dateien aus desktop/web/ ausliefern
            rel = "index.html" if path in ("/", "/index.html") else path.lstrip("/")
            web_root = state.web_dir.resolve()
            target = (web_root / rel).resolve()
            if not target.is_relative_to(web_root) or not target.is_file():
                self._send_bytes(404, "text/plain; charset=utf-8", b"Not Found")
                return

            if target.name == "index.html":
                html = target.read_text(encoding="utf-8")
                boot = f'<script>window.__AUTH_TOKEN__ = "{state.session_token}"; window.__APP_VERSION__ = "{__version__}";</script>'
                html = html.replace("<!--BOOT_SCRIPT-->", boot)
                self._send_bytes(200, "text/html; charset=utf-8", html.encode("utf-8"))
                return

            ctype = mimetypes.guess_type(str(target))[0] or "application/octet-stream"
            self._send_bytes(200, ctype, target.read_bytes())

        def do_POST(self):
            state.last_heartbeat = time.time()
            parsed = urllib.parse.urlparse(self.path)
            path = parsed.path

            if not path.startswith("/api/") or not self._check_auth():
                self._send_json(403, {"error": "Ungültiges Sitzungs-Token"})
                return

            try:
                raw_body = self._read_body_bytes()
                data = json.loads(raw_body.decode("utf-8")) if raw_body else {}
            except ValueError:
                self._send_json(413, {"error": "Datei zu groß (max. 80 MB)."})
                return
            except Exception:
                self._send_json(400, {"error": "Ungültiges JSON."})
                return

            if path == "/api/config":
                cur = load_config()
                if "githubToken" in data and str(data["githubToken"]).strip():
                    cur["githubToken"] = str(data["githubToken"]).strip()
                if data.get("clearToken"):
                    cur["githubToken"] = ""
                if "repo" in data and str(data["repo"]).strip():
                    repo_val = str(data["repo"]).strip()
                    if not re.match(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", repo_val):
                        self._send_json(400, {"error": "Ungültiges Repo-Format (erwartet: Benutzer/Repo)."})
                        return
                    cur["repo"] = repo_val
                if "language" in data:
                    cur["language"] = "en" if data["language"] == "en" else "de"
                saved = save_config(cur)
                self._send_json(200, {"ok": True, "repo": saved["repo"], "hasToken": bool(saved["githubToken"]), "language": saved["language"]})
                return

            if path == "/api/apply-update":
                cfg = load_config()
                try:
                    res = download_and_apply_windows_update(cfg["repo"])
                    if res.get("updated"):
                        state.auto_update_notice = f"✅ Update auf v{res['latestVersion']} installiert! Beim nächsten Start ist die neue Version aktiv."
                    self._send_json(200, res)
                except Exception as exc:
                    self._send_json(502, {"error": f"Automatisches Update fehlgeschlagen: {exc}"})
                return

            if path == "/api/test-github":
                cfg = load_config()
                if not cfg["githubToken"]:
                    self._send_json(400, {"error": "Kein GitHub-Token gespeichert."})
                    return
                try:
                    _, repo_info = _github_request(f"https://api.github.com/repos/{cfg['repo']}", token=cfg["githubToken"])
                    perms = repo_info.get("permissions", {})
                    self._send_json(200, {
                        "ok": True,
                        "fullName": repo_info.get("full_name"),
                        "canPush": bool(perms.get("push", True)),
                        "private": bool(repo_info.get("private", False)),
                    })
                except Exception as exc:
                    self._send_json(502, {"error": f"GitHub-Verbindung fehlgeschlagen: {exc}"})
                return

            if path == "/api/songs/add-suno":
                cfg = load_config()
                title = str(data.get("title", "")).strip()[:140]
                category = str(data.get("category", "Sonstiges")).strip()[:60] or "Sonstiges"
                version_mode = str(data.get("versionMode", "single")).strip()
                if version_mode not in ("single", "v1", "v2", "both"):
                    version_mode = "single"
                version_label_map = {"single": "", "v1": "Version 1", "v2": "Version 2", "both": "Version 1 & 2"}
                rev_status = str(data.get("revisionStatus", "")).strip()
                if rev_status not in ("", "wip", "revised", "final"):
                    rev_status = ""
                rev_note = str(data.get("revisionNote", "")).strip()[:300]
                lyrics = str(data.get("lyrics", "")).strip()[:12000]
                suno_url = str(data.get("sunoUrl", "")).strip()
                suno_url2 = str(data.get("sunoUrl2", "")).strip() if version_mode == "both" else ""
                if not title:
                    self._send_json(400, {"error": "Bitte gib einen Liedtitel ein."})
                    return
                if not is_valid_suno_url(suno_url):
                    self._send_json(400, {"error": "Bitte gib einen gültigen https://suno.com/... Link ein."})
                    return
                if version_mode == "both" and not is_valid_suno_url(suno_url2):
                    self._send_json(400, {"error": "Bitte gib auch einen gültigen Suno-Link für Version 2 ein."})
                    return
                try:
                    cat, sha = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                    resolved_audio = resolve_public_suno_audio(suno_url)
                    resolved_audio2 = resolve_public_suno_audio(suno_url2) if suno_url2 else ""
                    song_id = f"song_{int(time.time())}_{secrets.token_hex(3)}"
                    entry = {
                        "id": song_id,
                        "title": title,
                        "category": category,
                        "versionMode": version_mode,
                        "versionLabel": version_label_map[version_mode],
                        "revisionStatus": rev_status,
                        "revisionNote": rev_note,
                        "lyrics": lyrics,
                        "kind": "audio" if resolved_audio else "suno",
                        "audioUrl": resolved_audio,
                        "sunoUrl": suno_url,
                        "audioUrl2": resolved_audio2,
                        "sunoUrl2": suno_url2,
                        "durationSec": 0,
                        "addedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    }
                    cat["songs"].insert(0, entry)
                    commit_remote_catalog(cfg["repo"], cfg["githubToken"], cat, sha, f"feat(catalog): add Suno link {title} [skip ci]")
                    self._send_json(200, {"ok": True, "song": entry, "catalog": cat})
                except Exception as exc:
                    self._send_json(502, {"error": str(exc)})
                return

            if path == "/api/songs/add-audio":
                cfg = load_config()
                title = str(data.get("title", "")).strip()[:140]
                category = str(data.get("category", "Sonstiges")).strip()[:60] or "Sonstiges"
                version_mode = str(data.get("versionMode", "single")).strip()
                if version_mode not in ("single", "v1", "v2", "both"):
                    version_mode = "single"
                version_label_map = {"single": "", "v1": "Version 1", "v2": "Version 2", "both": "Version 1 & 2"}
                rev_status = str(data.get("revisionStatus", "")).strip()
                if rev_status not in ("", "wip", "revised", "final"):
                    rev_status = ""
                rev_note = str(data.get("revisionNote", "")).strip()[:300]
                lyrics = str(data.get("lyrics", "")).strip()[:12000]
                filename = str(data.get("filename", "song.mp3")).strip()
                suno_url = str(data.get("sunoUrl", "")).strip()
                suno_url2 = str(data.get("sunoUrl2", "")).strip() if version_mode == "both" else ""
                audio_b64 = str(data.get("audioBase64", "")).strip()
                filename2 = str(data.get("filename2", "")).strip() if version_mode == "both" else ""
                audio_b64_2 = str(data.get("audioBase64_2", "")).strip() if version_mode == "both" else ""
                duration_sec = int(data.get("durationSec", 0) or 0)

                ext = Path(filename).suffix.lower()
                if not title:
                    self._send_json(400, {"error": "Bitte gib einen Liedtitel ein."})
                    return
                if ext not in ALLOWED_AUDIO_EXTS:
                    self._send_json(400, {"error": "Nur MP3, WAV, M4A oder OGG erlaubt."})
                    return
                if suno_url and not is_valid_suno_url(suno_url):
                    self._send_json(400, {"error": "Optionaler Suno-Link muss mit https://suno.com/ beginnen."})
                    return
                if suno_url2 and not is_valid_suno_url(suno_url2):
                    self._send_json(400, {"error": "Optionaler Suno-Link für Version 2 muss mit https://suno.com/ beginnen."})
                    return
                if not audio_b64:
                    self._send_json(400, {"error": "Keine Audiodatei empfangen."})
                    return
                if version_mode == "both":
                    if not audio_b64_2 or Path(filename2).suffix.lower() not in ALLOWED_AUDIO_EXTS:
                        self._send_json(400, {"error": "Bitte wähle auch für Version 2 eine gültige Audiodatei (MP3/WAV/M4A/OGG)."})
                        return

                try:
                    raw_audio = base64.b64decode(audio_b64)
                    final_bytes, final_name = convert_wav_to_mp3_if_possible(raw_audio, filename)
                    dl_url = upload_audio_to_release(cfg["repo"], cfg["githubToken"], final_name, final_bytes)
                    dl_url2 = ""
                    if version_mode == "both" and audio_b64_2:
                        raw_audio2 = base64.b64decode(audio_b64_2)
                        final_bytes2, final_name2 = convert_wav_to_mp3_if_possible(raw_audio2, filename2)
                        dl_url2 = upload_audio_to_release(cfg["repo"], cfg["githubToken"], final_name2, final_bytes2)
                    cat, sha = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                    song_id = f"song_{int(time.time())}_{secrets.token_hex(3)}"
                    entry = {
                        "id": song_id,
                        "title": title,
                        "category": category,
                        "versionMode": version_mode,
                        "versionLabel": version_label_map[version_mode],
                        "revisionStatus": rev_status,
                        "revisionNote": rev_note,
                        "lyrics": lyrics,
                        "kind": "audio",
                        "audioUrl": dl_url,
                        "sunoUrl": suno_url,
                        "audioUrl2": dl_url2,
                        "sunoUrl2": suno_url2,
                        "durationSec": max(0, duration_sec),
                        "addedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                    }
                    cat["songs"].insert(0, entry)
                    commit_remote_catalog(cfg["repo"], cfg["githubToken"], cat, sha, f"feat(catalog): add song {title} [skip ci]")
                    self._send_json(200, {"ok": True, "song": entry, "catalog": cat})
                except Exception as exc:
                    self._send_json(502, {"error": str(exc)})
                return

            if path == "/api/songs/edit":
                cfg = load_config()
                song_id = str(data.get("id", "")).strip()
                if not song_id:
                    self._send_json(400, {"error": "Song-ID fehlt."})
                    return
                try:
                    cat, sha = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                    target = next((s for s in cat["songs"] if str(s.get("id", "")) == song_id), None)
                    if not target:
                        self._send_json(404, {"error": "Lied nicht gefunden."})
                        return
                    if "title" in data:
                        new_title = str(data.get("title", "")).strip()[:140]
                        if not new_title:
                            self._send_json(400, {"error": "Liedtitel darf nicht leer sein."})
                            return
                        target["title"] = new_title
                    if "category" in data:
                        target["category"] = str(data.get("category", "Sonstiges")).strip()[:60] or "Sonstiges"
                    if "versionMode" in data:
                        vm = str(data.get("versionMode", "single")).strip()
                        if vm in ("single", "v1", "v2", "both"):
                            vmap = {"single": "", "v1": "Version 1", "v2": "Version 2", "both": "Version 1 & 2"}
                            target["versionMode"] = vm
                            target["versionLabel"] = vmap[vm]
                    if "sunoUrl" in data:
                        su1 = str(data.get("sunoUrl", "")).strip()
                        if su1 and not is_valid_suno_url(su1):
                            self._send_json(400, {"error": "Suno-Link Version 1 muss mit https://suno.com/ beginnen."})
                            return
                        target["sunoUrl"] = su1
                    if "sunoUrl2" in data:
                        su2 = str(data.get("sunoUrl2", "")).strip()
                        if su2 and not is_valid_suno_url(su2):
                            self._send_json(400, {"error": "Suno-Link Version 2 muss mit https://suno.com/ beginnen."})
                            return
                        target["sunoUrl2"] = su2
                        if su2 and target.get("versionMode") != "both":
                            target["versionMode"] = "both"
                            target["versionLabel"] = "Version 1 & 2"
                    if "lyrics" in data:
                        target["lyrics"] = str(data.get("lyrics", "")).strip()[:12000]
                    if "revisionStatus" in data:
                        rs = str(data.get("revisionStatus", "")).strip()
                        if rs in ("", "wip", "revised", "final"):
                            target["revisionStatus"] = rs
                    if "revisionNote" in data:
                        target["revisionNote"] = str(data.get("revisionNote", "")).strip()[:300]
                    commit_remote_catalog(cfg["repo"], cfg["githubToken"], cat, sha, f"feat(catalog): update song {target.get('title', song_id)} [skip ci]")
                    self._send_json(200, {"ok": True, "song": target, "catalog": cat})
                except Exception as exc:
                    self._send_json(502, {"error": str(exc)})
                return

            if path == "/api/songs/reorder":
                cfg = load_config()
                song_id = str(data.get("id", "")).strip()
                direction = str(data.get("direction", "")).strip().lower()
                if not song_id or direction not in ("up", "down"):
                    self._send_json(400, {"error": "Ungültige Sortier-Anfrage."})
                    return
                try:
                    cat, sha = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                    songs_list = cat["songs"]
                    idx = next((i for i, s in enumerate(songs_list) if str(s.get("id", "")) == song_id), -1)
                    if idx < 0:
                        self._send_json(404, {"error": "Lied nicht gefunden."})
                        return
                    new_idx = idx - 1 if direction == "up" else idx + 1
                    if 0 <= new_idx < len(songs_list):
                        songs_list[idx], songs_list[new_idx] = songs_list[new_idx], songs_list[idx]
                        commit_remote_catalog(cfg["repo"], cfg["githubToken"], cat, sha, f"chore(catalog): reorder {song_id} {direction} [skip ci]")
                    self._send_json(200, {"ok": True, "catalog": cat})
                except Exception as exc:
                    self._send_json(502, {"error": str(exc)})
                return

            if path == "/api/songs/delete":
                cfg = load_config()
                song_id = str(data.get("id", "")).strip()
                if not song_id:
                    self._send_json(400, {"error": "Song-ID fehlt."})
                    return
                try:
                    cat, sha = fetch_remote_catalog(cfg["repo"], cfg["githubToken"])
                    before = len(cat["songs"])
                    cat["songs"] = [s for s in cat["songs"] if str(s.get("id", "")) != song_id]
                    if len(cat["songs"]) == before:
                        self._send_json(404, {"error": "Lied nicht gefunden."})
                        return
                    commit_remote_catalog(cfg["repo"], cfg["githubToken"], cat, sha, f"chore(catalog): remove song {song_id} [skip ci]")
                    self._send_json(200, {"ok": True, "catalog": cat})
                except Exception as exc:
                    self._send_json(502, {"error": str(exc)})
                return

            self._send_json(404, {"error": "Unbekannter Endpunkt."})

    return LaujuHandler


def find_browser_exe() -> str | None:
    if sys.platform != "win32":
        return None
    roots = [
        os.environ.get("ProgramFiles", r"C:\Program Files"),
        os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"),
        os.environ.get("LOCALAPPDATA", ""),
    ]
    rels = [
        r"Microsoft\Edge\Application\msedge.exe",
        r"Google\Chrome\Application\chrome.exe",
        r"BraveSoftware\Brave-Browser\Application\brave.exe",
    ]
    for r in roots:
        if not r:
            continue
        for rel in rels:
            cand = Path(r) / rel
            if cand.exists():
                return str(cand)
    return None


def launch_ui(url: str):
    browser = find_browser_exe()
    if browser:
        profile_dir = get_config_dir() / "BrowserProfile"
        profile_dir.mkdir(parents=True, exist_ok=True)
        try:
            return subprocess.Popen([
                browser,
                f"--app={url}",
                f"--user-data-dir={profile_dir}",
                "--window-size=1180,820",
                "--no-first-run",
                "--no-default-browser-check",
                "--force-renderer-accessibility",
            ])
        except Exception:
            pass
    webbrowser.open(url)
    return None


def run_smoke_test() -> int:
    web_dir = get_resource_dir()
    assert (web_dir / "index.html").is_file(), f"index.html missing in {web_dir}"
    assert (web_dir / "app.js").is_file(), f"app.js missing in {web_dir}"
    assert (web_dir / "feedback_sync.js").is_file(), f"feedback_sync.js missing in {web_dir}"
    token = secrets.token_hex(16)
    state = AppServerState(token, web_dir)
    srv = socketserver.TCPServer(("127.0.0.1", 0), make_handler(state))
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/heartbeat", timeout=3) as r:
            body = json.loads(r.read().decode("utf-8"))
            assert body.get("status") == "alive"
    finally:
        srv.shutdown()
        srv.server_close()
    print(f"SMOKE TEST OK: {APP_NAME} v{__version__}")
    return 0


def main():
    if "--smoke-test" in sys.argv:
        sys.exit(run_smoke_test())

    cleanup_old_update_artifacts()
    token = secrets.token_hex(16)
    state = AppServerState(token, get_resource_dir())
    server = socketserver.TCPServer(("127.0.0.1", 0), make_handler(state))
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    start_background_auto_updater(state)
    url = f"http://127.0.0.1:{port}/"
    proc = launch_ui(url)

    try:
        time.sleep(4)
        while True:
            time.sleep(1.5)
            idle = time.time() - state.last_heartbeat
            if proc is not None and proc.poll() is not None and idle > 6:
                break
            if proc is None and idle > 30:
                break
    except KeyboardInterrupt:
        pass
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
