import json
import secrets
import socketserver
import threading
import urllib.error
import urllib.request
from pathlib import Path

import main as desktop_main


def test_semver_and_url_validation():
    assert desktop_main.is_newer_version("1.0.1", "1.0.0") is True
    assert desktop_main.is_newer_version("1.0.0", "1.0.0") is False
    assert desktop_main.is_newer_version("0.9.9", "1.0.0") is False

    assert desktop_main.is_valid_suno_url("https://suno.com/song/08d8a687-1714-4f38-9390-7cbff24c5410") is True
    assert desktop_main.is_valid_suno_url("http://suno.com/song/123") is False
    assert desktop_main.is_valid_suno_url("https://evil.example.com/suno.com") is False
    assert desktop_main.is_valid_suno_url("javascript:alert(1)") is False
    assert desktop_main.is_valid_https_url("https://github.com/Lauju1909/Lauju-Musik") is True
    assert desktop_main.is_valid_https_url("http://github.com/Lauju1909/Lauju-Musik") is False


def test_smoke_test_and_security_headers():
    assert desktop_main.run_smoke_test() == 0

    token = secrets.token_hex(16)
    state = desktop_main.AppServerState(token, desktop_main.get_resource_dir())
    srv = socketserver.TCPServer(("127.0.0.1", 0), desktop_main.make_handler(state))
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        # 1. Unauthorized /api/config -> 403
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{port}/api/config", timeout=3)
            assert False, "Expected 403 without auth token"
        except urllib.error.HTTPError as e:
            assert e.code == 403

        # 2. Authorized /api/config -> 200 + Security Headers
        req = urllib.request.Request(
            f"http://127.0.0.1:{port}/api/config",
            headers={"X-Auth-Token": token},
        )
        with urllib.request.urlopen(req, timeout=3) as resp:
            assert resp.status == 200
            assert resp.headers.get("X-Content-Type-Options") == "nosniff"
            assert resp.headers.get("X-Frame-Options") == "DENY"
            assert resp.headers.get("Cache-Control") == "no-store"
            body = json.loads(resp.read().decode("utf-8"))
            assert body["version"] == desktop_main.__version__

        # 3. Invalid Suno URL rejected with 400
        bad_req = urllib.request.Request(
            f"http://127.0.0.1:{port}/api/songs/add-suno",
            data=json.dumps({"title": "Test", "sunoUrl": "javascript:alert(1)"}).encode("utf-8"),
            headers={"X-Auth-Token": token, "Content-Type": "application/json"},
            method="POST",
        )
        try:
            urllib.request.urlopen(bad_req, timeout=3)
            assert False, "Expected 400 for javascript: URL"
        except urllib.error.HTTPError as e:
            assert e.code == 400
    finally:
        srv.shutdown()
        srv.server_close()


def test_no_unwanted_personal_wording():
    root = Path(__file__).resolve().parent.parent
    for rel in [
        "README.md",
        "android_app/www/index.html",
        "android_app/www/app.js",
        "android_app/www/feedback_sync.js",
        "desktop/main.py",
        "desktop/web/index.html",
        "desktop/web/app.js",
    ]:
        txt = (root / rel).read_text(encoding="utf-8").lower()
        assert "mama" not in txt, f"Found unwanted wording in {rel}"
