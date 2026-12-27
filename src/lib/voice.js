import { request } from './api.js';

let sound = null;
let round = 0;

export function hush() {
  round++;
  window.speechSynthesis?.cancel();
  if (sound) { sound.pause(); URL.revokeObjectURL(sound.src); sound = null; }
}

function browserVoice(text, provider) {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  const german = speechSynthesis.getVoices().filter(v => v.lang.startsWith('de'));
  u.lang = 'de-DE';
  u.voice = german.find(v => v.localService) || german[0] || null;
  u.rate = 0.85; u.volume = 0.75; u.pitch = provider === 'chatgpt' ? 0.85 : 0.65;
  speechSynthesis.speak(u);
}

// Lokale Stimme, falls eingerichtet, sonst die eingebaute des Browsers.
export async function whisper(text, provider, localVoice) {
  hush();
  if (!localVoice) return browserVoice(text, provider);
  const mine = round;
  try {
    const r = await request('speak', JSON.stringify({ text, provider }), { 'Content-Type': 'application/json' });
    const blob = await r.blob();
    if (mine !== round) return;
    sound = new Audio(URL.createObjectURL(blob));
    await sound.play();
  } catch {
    if (mine === round) browserVoice(text, provider);
  }
}
