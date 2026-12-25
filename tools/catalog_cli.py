#!/usr/bin/env python3
"""
Lauju Musik – KI- & CLI-Verwaltungstool für songs.json & Rückmeldungen.

Ermöglicht KI-Assistenten und Power-Usern, Lieder (Version 1 & 2, Liedtext,
Kategorie, Status, Reihenfolge) sauber, validiert und ohne Fehler zu verwalten
und Live-Rückmeldungen aus der Android-App abzurufen.

Beispiele:
  python tools/catalog_cli.py list
  python tools/catalog_cli.py add --title "Neues Lied" --category "Weihnachten" \
      --suno "https://suno.com/song/..." --suno2 "https://suno.com/song/..." \
      --version-mode both --status revised --note "Refrain verbessert" \
      --lyrics-file text.txt --push
  python tools/catalog_cli.py edit --id suno_36647c61 --status revised --note "Neu gemastert" --push
  python tools/catalog_cli.py reorder --id suno_36647c61 --direction up --push
  python tools/catalog_cli.py remove --id suno_36647c61 --push
  python tools/catalog_cli.py feedback
"""
import argparse
import json
import re
import secrets
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
SONGS_FILE = ROOT_DIR / "songs.json"
VERSION_LABELS = {
    "single": "",
    "v1": "Version 1",
    "v2": "Version 2",
    "both": "Version 1 & 2",
}


def load_catalog() -> dict:
    if not SONGS_FILE.exists():
        return {"appTitle": "Lauju Musik", "updatedAt": "", "songs": []}
    return json.loads(SONGS_FILE.read_text(encoding="utf-8"))


def save_catalog(cat: dict) -> None:
    cat["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    SONGS_FILE.write_text(json.dumps(cat, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def is_valid_https(url: str) -> bool:
    return bool(url) and url.startswith("https://") and len(url) > 12


def is_valid_suno(url: str) -> bool:
    return bool(re.match(r"^https://([a-z0-9-]+\.)?suno\.com/", url or "", re.IGNORECASE))


def git_push_catalog(message: str) -> None:
    subprocess.run(["git", "add", "songs.json"], cwd=str(ROOT_DIR), check=True)
    subprocess.run(["git", "commit", "-m", f"{message} [skip ci]"], cwd=str(ROOT_DIR), check=True)
    subprocess.run(["git", "pull", "--rebase", "origin", "main"], cwd=str(ROOT_DIR), check=True)
    subprocess.run(["git", "push", "origin", "main"], cwd=str(ROOT_DIR), check=True)


def cmd_list(_args) -> int:
    cat = load_catalog()
    songs = cat.get("songs", [])
    print(f"Lauju Musik – {len(songs)} Lieder (Stand: {cat.get('updatedAt', '-')})")
    for i, s in enumerate(songs, 1):
        v = f" [{s.get('versionLabel')}]" if s.get("versionLabel") else ""
        st = f" ({s.get('revisionStatus')})" if s.get("revisionStatus") else ""
        lyr = " +Lyrics" if s.get("lyrics") else ""
        print(f"  {i}. {s['id']} | {s['title']} | {s.get('category', 'Sonstiges')}{v}{st}{lyr}")
    return 0


def cmd_add(args) -> int:
    title = (args.title or "").strip()[:140]
    if not title:
        raise SystemExit("Fehler: --title fehlt.")
    suno1 = (args.suno or "").strip()
    suno2 = (args.suno2 or "").strip()
    audio1 = (args.audio or "").strip()
    audio2 = (args.audio2 or "").strip()
    if suno1 and not is_valid_suno(suno1):
        raise SystemExit("Fehler: --suno muss mit https://suno.com/ beginnen.")
    if suno2 and not is_valid_suno(suno2):
        raise SystemExit("Fehler: --suno2 muss mit https://suno.com/ beginnen.")
    if audio1 and not is_valid_https(audio1):
        raise SystemExit("Fehler: --audio muss mit https:// beginnen.")
    if audio2 and not is_valid_https(audio2):
        raise SystemExit("Fehler: --audio2 muss mit https:// beginnen.")
    if not audio1 and not suno1:
        raise SystemExit("Fehler: Mindestens --suno oder --audio angeben.")

    vmode = args.version_mode
    if (suno2 or audio2) and vmode == "single":
        vmode = "both"

    lyrics = (args.lyrics or "").strip()
    if args.lyrics_file:
        lyrics = Path(args.lyrics_file).read_text(encoding="utf-8").strip()
    lyrics = lyrics[:12000]

    song_id = (args.id or f"song_{int(time.time())}_{secrets.token_hex(3)}").strip()
    entry = {
        "id": re.sub(r"[^a-zA-Z0-9_-]", "", song_id)[:64],
        "title": title,
        "category": (args.category or "Sonstiges").strip()[:60] or "Sonstiges",
        "versionMode": vmode,
        "versionLabel": VERSION_LABELS.get(vmode, ""),
        "revisionStatus": args.status or "",
        "revisionNote": (args.note or "").strip()[:300],
        "lyrics": lyrics,
        "kind": "audio" if audio1 else "suno",
        "audioUrl": audio1,
        "sunoUrl": suno1,
        "audioUrl2": audio2,
        "sunoUrl2": suno2,
        "durationSec": max(0, int(args.duration or 0)),
        "addedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }

    cat = load_catalog()
    cat["songs"] = [s for s in cat.get("songs", []) if s.get("id") != entry["id"]]
    cat["songs"].insert(0, entry)
    save_catalog(cat)
    print(f"Hinzugefügt: {entry['id']} – {entry['title']}")
    if args.push:
        git_push_catalog(f"feat(catalog): add {entry['title']}")
        print("Auf GitHub gepusht – sofort in Android & Windows sichtbar!")
    return 0


def cmd_edit(args) -> int:
    cat = load_catalog()
    target = next((s for s in cat.get("songs", []) if s.get("id") == args.id), None)
    if not target:
        raise SystemExit(f"Fehler: Lied '{args.id}' nicht gefunden.")
    if args.title is not None:
        target["title"] = args.title.strip()[:140]
    if args.category is not None:
        target["category"] = args.category.strip()[:60] or "Sonstiges"
    if args.version_mode is not None:
        target["versionMode"] = args.version_mode
        target["versionLabel"] = VERSION_LABELS.get(args.version_mode, "")
    if args.suno is not None:
        if args.suno and not is_valid_suno(args.suno):
            raise SystemExit("Fehler: --suno ungültig.")
        target["sunoUrl"] = args.suno.strip()
    if args.suno2 is not None:
        if args.suno2 and not is_valid_suno(args.suno2):
            raise SystemExit("Fehler: --suno2 ungültig.")
        target["sunoUrl2"] = args.suno2.strip()
        if target["sunoUrl2"] and target.get("versionMode") != "both":
            target["versionMode"] = "both"
            target["versionLabel"] = VERSION_LABELS["both"]
    if args.audio is not None:
        target["audioUrl"] = args.audio.strip()
        target["kind"] = "audio" if target["audioUrl"] else "suno"
    if args.audio2 is not None:
        target["audioUrl2"] = args.audio2.strip()
    if args.status is not None:
        target["revisionStatus"] = args.status
    if args.note is not None:
        target["revisionNote"] = args.note.strip()[:300]
    if args.lyrics is not None:
        target["lyrics"] = args.lyrics.strip()[:12000]
    if args.lyrics_file:
        target["lyrics"] = Path(args.lyrics_file).read_text(encoding="utf-8").strip()[:12000]

    save_catalog(cat)
    print(f"Aktualisiert: {target['id']} – {target['title']}")
    if args.push:
        git_push_catalog(f"feat(catalog): update {target['title']}")
        print("Auf GitHub gepusht!")
    return 0


def cmd_reorder(args) -> int:
    cat = load_catalog()
    songs = cat.get("songs", [])
    idx = next((i for i, s in enumerate(songs) if s.get("id") == args.id), -1)
    if idx < 0:
        raise SystemExit(f"Fehler: Lied '{args.id}' nicht gefunden.")
    new_idx = idx - 1 if args.direction == "up" else idx + 1
    if 0 <= new_idx < len(songs):
        songs[idx], songs[new_idx] = songs[new_idx], songs[idx]
        save_catalog(cat)
        print(f"Verschoben: {args.id} -> Position {new_idx + 1}")
        if args.push:
            git_push_catalog(f"chore(catalog): reorder {args.id} {args.direction}")
            print("Auf GitHub gepusht!")
    else:
        print("Lied ist bereits am Anfang/Ende.")
    return 0


def cmd_remove(args) -> int:
    cat = load_catalog()
    before = len(cat.get("songs", []))
    cat["songs"] = [s for s in cat.get("songs", []) if s.get("id") != args.id]
    if len(cat["songs"]) == before:
        raise SystemExit(f"Fehler: Lied '{args.id}' nicht gefunden.")
    save_catalog(cat)
    print(f"Entfernt: {args.id}")
    if args.push:
        git_push_catalog(f"chore(catalog): remove {args.id}")
        print("Auf GitHub gepusht!")
    return 0


def cmd_feedback(_args) -> int:
    js = (
        "const fb = require('./android_app/www/feedback_sync.js');"
        "fb.pullAllFeedback().then(m => { console.log(JSON.stringify(m, null, 2)); process.exit(0); })"
        ".catch(e => { console.error(e); process.exit(1); });"
    )
    res = subprocess.run(["node", "-e", js], cwd=str(ROOT_DIR), capture_output=True, text=True)
    if res.returncode != 0:
        raise SystemExit(res.stderr or "Feedback-Abruf fehlgeschlagen.")
    data = json.loads(res.stdout or "{}")
    cat = load_catalog()
    titles = {s["id"]: s["title"] for s in cat.get("songs", [])}
    if not data:
        print("Aktuell keine Rückmeldungen im Kanal vorhanden.")
        return 0
    for sid, entry in data.items():
        title = titles.get(sid, sid)
        pref = f" | Favorit: {entry.get('preferredVersion')}" if entry.get("preferredVersion") else ""
        comment = f" | Vorschlag: {entry.get('comment')}" if entry.get("comment") else ""
        print(f"- {title} ({sid}): gehört={entry.get('listened')}, bewertung={entry.get('rating')}{pref}{comment}")
    return 0


def main() -> int:
    p = argparse.ArgumentParser(description="Lauju Musik – KI- & CLI-Katalogverwaltung")
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("list", help="Alle Lieder im Katalog auflisten")

    pa = sub.add_parser("add", help="Neues Lied hinzufügen")
    pa.add_argument("--id", help="Optionale feste Song-ID")
    pa.add_argument("--title", required=True)
    pa.add_argument("--category", default="Sonstiges")
    pa.add_argument("--version-mode", choices=["single", "v1", "v2", "both"], default="single")
    pa.add_argument("--suno", default="")
    pa.add_argument("--suno2", default="")
    pa.add_argument("--audio", default="")
    pa.add_argument("--audio2", default="")
    pa.add_argument("--duration", type=int, default=0)
    pa.add_argument("--status", choices=["", "wip", "revised", "final"], default="")
    pa.add_argument("--note", default="")
    pa.add_argument("--lyrics", default="")
    pa.add_argument("--lyrics-file", default="")
    pa.add_argument("--push", action="store_true", help="Direkt committen & auf GitHub pushen ([skip ci])")

    pe = sub.add_parser("edit", help="Bestehendes Lied bearbeiten")
    pe.add_argument("--id", required=True)
    pe.add_argument("--title", default=None)
    pe.add_argument("--category", default=None)
    pe.add_argument("--version-mode", choices=["single", "v1", "v2", "both"], default=None)
    pe.add_argument("--suno", default=None)
    pe.add_argument("--suno2", default=None)
    pe.add_argument("--audio", default=None)
    pe.add_argument("--audio2", default=None)
    pe.add_argument("--status", choices=["", "wip", "revised", "final"], default=None)
    pe.add_argument("--note", default=None)
    pe.add_argument("--lyrics", default=None)
    pe.add_argument("--lyrics-file", default="")
    pe.add_argument("--push", action="store_true")

    pr = sub.add_parser("reorder", help="Reihenfolge ändern")
    pr.add_argument("--id", required=True)
    pr.add_argument("--direction", choices=["up", "down"], required=True)
    pr.add_argument("--push", action="store_true")

    pd = sub.add_parser("remove", help="Lied entfernen")
    pd.add_argument("--id", required=True)
    pd.add_argument("--push", action="store_true")

    sub.add_parser("feedback", help="Aktuelle Rückmeldungen aus der Android-App abrufen")

    args = p.parse_args()
    handlers = {
        "list": cmd_list,
        "add": cmd_add,
        "edit": cmd_edit,
        "reorder": cmd_reorder,
        "remove": cmd_remove,
        "feedback": cmd_feedback,
    }
    return handlers[args.cmd](args)


if __name__ == "__main__":
    sys.exit(main())
