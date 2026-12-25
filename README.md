# 🎵 Lauju Musik (Windows & Android)

Barrierefreie Musik-App für **Windows (NVDA)** und **Android (TalkBack)** – Lieder **komplett ohne Anmeldung** in voller Länge anhören und direkt Rückmeldung geben.

## Funktionen
- **Android-App (`Lauju Musik` – komplett auf Deutsch, 0 Anmeldung):**
  - Lieder in voller Länge anhören (inkl. Sperrbildschirm-Steuerung & Offline-Cache) oder öffentliche Suno-Links öffnen.
  - Direkt bei jedem Lied:
    - **✅ Angehört** (wird beim Abspielen automatisch gesetzt und ist auch manuell umschaltbar)
    - **⭐ War super (ohne Verbesserung)**
    - **💬 Verbesserungsvorschlag** (einfaches Textfeld z. B. für Text- oder Melodie-Wünsche)
  - 100 % TalkBack-optimiert, große Schaltflächen, Hochkontrast-Modus, automatische Spracherkennung (DE/EN) und eingebauter Auto-Updater.
- **Windows-App (`Lauju Musik` – NVDA-optimiert):**
  - **Lieder hinzufügen:** MP3/WAV vom PC (WAV wird bei vorhandenem `ffmpeg` automatisch in MP3 umgewandelt) oder öffentliche Suno-Links.
  - **Lieder entfernen** und selbst anhören.
  - **Live-Rückmeldungen:** Zeigt bei jedem Lied sofort an, ob es **angehört** wurde, ob es **super ohne Verbesserung** war, oder **welcher Verbesserungsvorschlag** eingereicht wurde – auch offline-unabhängig (QoS-1 Retained Sync).

## Sicherheit
- Keine eingebauten Passwörter oder Tokens im Quellcode oder in der Android-APK.
- `android:allowBackup="false"`, strikte `escapeHTML()`-Ausgabe, nur `https://`-Links erlaubt.
- Lokaler Windows-Server läuft nur auf `127.0.0.1` mit zufälligem Sitzungs-Token pro Start; der persönliche GitHub-Schreib-Token liegt ausschließlich lokal auf dem Windows-PC (`%APPDATA%\LaujuMusik\config.json`).
