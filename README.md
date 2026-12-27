# Das Tagebuch des T. M. Riddle

Ein interaktives Buch: Du schreibst hinein, Tom antwortet in Tinte, und deine Entscheidungen führen zu fünf verschiedenen Enden.

**Im Browser spielen:** https://zenoxart.github.io/riddle-diary/

## Zwei Versionen

| | GitHub Pages | Lokal (mit Node-Server) |
|---|---|---|
| Geschichte mit Wegen und Enden | ja | ja |
| Freie Antworten durch KI | nein | ja, mit eigenem Claude- oder ChatGPT-Konto |
| Stimme | Stimme des Browsers | Stimme des Browsers, optional Piper |
| Mikrofon | nur wenn der Browser Spracherkennung hat | ebenso, optional Vosk |

GitHub Pages liefert nur fertige Dateien aus und führt keinen Server aus. Die Spracherkennung mancher Browser schickt die Aufnahme an den Hersteller des Browsers.

## Lokal starten

Für Linux mit Node.js 22 oder neuer.

    git clone https://github.com/zenoxart/riddle-diary.git
    cd riddle-diary
    npm ci
    npm start

Dann http://127.0.0.1:8766 öffnen.

- **Claude:** braucht [Claude Code](https://code.claude.com). Die Anmeldung läuft über dessen eigenes Programm und ist nur für dich auf deinem Rechner gedacht.
- **ChatGPT:** braucht ein Plus- oder Pro-Abo ("Sign in with ChatGPT" für lokale Apps).

Optional und nicht nötig zum Spielen:

- Piper-Stimme: virtuelle Python-Umgebung mit `piper-tts` in `~/.config/riddle-diary/piper`, Modell `de_DE-thorsten-medium` in `~/.config/riddle-diary/voice` (braucht außerdem `ffmpeg`).
- Spracherkennung: Python 3 mit dem Paket `vosk` in `~/.config/riddle-diary/vendor`, Modell `vosk-model-small-de-0.15` als `~/.config/riddle-diary/vosk-de`.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/` | React-Oberfläche und Geschichte (`story.json`) |
| `server/` | Node-Server: Anmeldung, KI, Stimme, Mikrofon, Schutzfilter |
| `test/` | Tests (`npm test`) |

Jeder Push auf `main` wird von GitHub Actions getestet, gebaut und auf GitHub Pages veröffentlicht.

## Schutz vor Prompt-Injection

Die lokale Version säubert jede Eingabe und hält typische Umschreibversuche zurück, bevor sie die KI erreichen. Kein Filter erkennt alles. Wichtiger ist, dass die KI dabei keine Werkzeuge, Dateien oder Verbindungen hat. Die Version auf GitHub Pages nutzt keine KI.

## Hinweis

Inoffizielles, nicht kommerzielles Fanprojekt. Es steht in keiner Verbindung zu J. K. Rowling, Warner Bros. oder anderen Rechteinhabern von Harry Potter. Das Hintergrundbild wurde mit KI erzeugt.
