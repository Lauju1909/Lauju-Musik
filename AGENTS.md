# AGENTS.md – KI-Leitfaden für Lauju Musik

Dieses Repository verwaltet die barrierefreie Musik-App **Lauju Musik** für **Windows (NVDA)** und **Android (TalkBack)** inkl. F-Droid-Anbindung (`Lauju1909/fdroid-repo`, App-ID `de.lauri.laujumusik`).

## Wichtige Regeln für jede KI
1. **Keine persönlichen Familien-Begriffe:** Alle Texte in Code, UI, README, Commits und Katalog bleiben streng neutral (keine persönlichen Anreden oder Familienbegriffe).
2. **Keine Passwörter oder Tokens im Repo:** Niemals Passwörter, API-Keys oder GitHub-Tokens im Code, in `songs.json` oder in der APK speichern.
3. **Suno-Audio-Hinweis:**
   - Sunos CloudFront-`.m4a`-URLs sind verschlüsselt und dürfen **nicht** als `audioUrl` eingetragen werden (nur unverschlüsselte `.mp3`/`.wav`/`.m4a`/`.ogg` z. B. aus dem GitHub-Release `music-catalog` als `audioUrl` nutzen).
   - Öffentliche Suno-Songs werden sauber über `sunoUrl` (und optional `sunoUrl2` für Version 2) eingetragen.
   - Vor einem Suno-MP3-Download (`audio-download`) immer erst `confirm: false` prüfen und bei `requires_credit` den Nutzer um Erlaubnis fragen.
4. **Immer `[skip ci]` bei reinen Katalog-Änderungen (`songs.json`):** So werden unnötige App-Builds vermieden, während die Android- und Windows-App die neue `songs.json` innerhalb weniger Sekunden laden.

## Schnelle KI-Verwaltung über `tools/catalog_cli.py`

Alle Katalog-Aktionen gehen direkt per CLI:

```powershell
# 1. Alle Lieder anzeigen
python tools/catalog_cli.py list

# 2. Neues Lied hinzufügen (einzeln oder mit Suno Version 1 & 2, Liedtext, Status, eigener Kategorie)
python tools/catalog_cli.py add `
  --title "Mein Lied" `
  --category "Fertige Hits" `
  --version-mode both `
  --suno "https://suno.com/song/<uuid-v1>" `
  --suno2 "https://suno.com/song/<uuid-v2>" `
  --status revised `
  --note "Refrain lauter gemacht" `
  --lyrics "[Strophe 1]`nText..." `
  --push

# 3. Bestehendes Lied bearbeiten / Liedtext oder Status ergänzen
python tools/catalog_cli.py edit --id <song_id> --status revised --note "Neu gemastert" --push

# 4. Reihenfolge verschieben
python tools/catalog_cli.py reorder --id <song_id> --direction up --push

# 5. Lied entfernen
python tools/catalog_cli.py remove --id <song_id> --push

# 6. Aktuelle Rückmeldungen aus der Android-App (HiveMQ WSS) lesen
python tools/catalog_cli.py feedback
```

## Tests vor jedem Code-Push
```powershell
node android_app/test_app.js
cd desktop; python -m pytest -v
```
