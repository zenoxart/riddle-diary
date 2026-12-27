// Stimme und Gehör, beides lokal und optional. Fehlt etwas, nimmt die Seite den Browser.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA, Friendly } from './config.js';
import { run } from './run.js';

const PIPER = path.join(DATA, 'piper', 'bin', 'python');
const VOICE = path.join(DATA, 'voice', 'de_DE-thorsten-medium.onnx');
const VENDOR = path.join(DATA, 'vendor');        // hier liegt das Paket "vosk", falls eingerichtet
const MODEL = path.join(DATA, 'vosk-de');        // deutsches Sprachmodell
const HELPER = fileURLToPath(new URL('./listen.py', import.meta.url));
const TONE = { claude: 0.93, chatgpt: 1.0 };     // tiefer bzw. natürlich

export const canSpeak = () => fs.existsSync(PIPER) && fs.existsSync(VOICE);
export const canListen = () => fs.existsSync(path.join(VENDOR, 'vosk')) && fs.existsSync(MODEL);

// Leise, gedämpfte Stimme mit etwas Hall. Über Dateien, damit der WAV-Kopf stimmt.
export async function speak(text, provider) {
  if (!canSpeak()) throw new Friendly('Keine lokale Stimme eingerichtet.');
  const tmp = fs.mkdtempSync(path.join(DATA, 'tmp-'));
  try {
    const raw = path.join(tmp, 'raw.wav'), out = path.join(tmp, 'out.wav');
    const tone = TONE[provider] || 0.96;           // Tonhöhe senken, Tempo beibehalten
    const effects = `asetrate=${Math.round(22050 * tone)},aresample=44100,atempo=${(1 / tone).toFixed(3)},`
      + 'highpass=f=80,lowpass=f=7000,aecho=0.8:0.6:45:0.18,volume=0.8';
    for (const [cmd, args] of [
      [PIPER, ['-I', '-m', 'piper', '-m', VOICE, '-f', raw, '--', text]],
      ['ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-af', effects, '-ar', '44100', out]],
    ]) {
      if ((await run(cmd, args)).code !== 0) throw new Friendly('Die Stimme ist hier nicht verfügbar.');
    }
    return fs.readFileSync(out);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// 16-kHz-Mono-PCM rein, Text raus. Die Aufnahme verlässt den Rechner nicht.
export async function listen(pcm) {
  if (!canListen()) throw new Friendly('Die Spracherkennung ist noch nicht eingerichtet.');
  const r = await run('python3', ['-I', HELPER, VENDOR, MODEL], { input: pcm });
  if (r.code !== 0) throw new Friendly('Die Spracherkennung ist hier nicht verfügbar.');
  return JSON.parse(r.stdout).text || '';
}
