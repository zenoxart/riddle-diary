# Das Tagebuch des T. M. Riddle

Ein interaktives Buch: Du schreibst hinein, Tom antwortet in Tinte, und deine Entscheidungen führen zu fünf verschiedenen Enden.

**Im Browser spielen:** https://zenoxart.github.io/riddle-diary/

## Zwei Versionen

| | GitHub Pages | Lokal (`server.py`) |
|---|---|---|
| Geschichte mit Wegen und Enden | ja | ja |
| Freie Antworten durch KI | nein | ja, mit eigenem Claude- oder ChatGPT-Konto |
| Stimme | Stimme des Browsers | Stimme des Browsers, optional Piper |
| Mikrofon | nur wenn der Browser Spracherkennung hat | optional Vosk |

Die Spracherkennung mancher Browser schickt die Aufnahme an den Hersteller des Browsers.

## Lokal starten

Für Linux mit Python 3.

    git clone https://github.com/zenoxart/riddle-diary.git
    cd riddle-diary
    python3 server.py

Dann http://127.0.0.1:8766 öffnen.

- **Claude:** braucht [Claude Code](https://code.claude.com). Die Anmeldung läuft über dessen eigenes Programm und ist nur für dich auf deinem Rechner gedacht.
- **ChatGPT:** braucht ein Plus- oder Pro-Abo ("Sign in with ChatGPT" für lokale Apps).

Optional und nicht nötig zum Spielen:

- Piper-Stimme: virtuelle Umgebung mit `piper-tts` in `~/.config/riddle-diary/piper`, Modell `de_DE-thorsten-medium` in `~/.config/riddle-diary/voice` (braucht außerdem `ffmpeg`).
- Spracherkennung: Paket `vosk` in `~/.config/riddle-diary/vendor`, Modell `vosk-model-small-de-0.15` als `~/.config/riddle-diary/vosk-de`.

## Schutz vor Prompt-Injection

Die lokale Version säubert jede Eingabe und hält typische Umschreibversuche zurück, bevor sie die KI erreichen. Kein Filter erkennt alles. Wichtiger ist, dass die KI dabei keine Werkzeuge, Dateien oder Verbindungen hat. Die Version auf GitHub Pages nutzt keine KI.

## Hinweis

Inoffizielles, nicht kommerzielles Fanprojekt. Es steht in keiner Verbindung zu J. K. Rowling, Warner Bros. oder anderen Rechteinhabern von Harry Potter. Das Hintergrundbild wurde mit KI erzeugt.
