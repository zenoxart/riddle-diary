import { request } from './api.js';

export const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

async function toPcm(blob) {
  const ac = new AudioContext();
  const audio = await ac.decodeAudioData(await blob.arrayBuffer());
  await ac.close();
  const off = new OfflineAudioContext(1, Math.ceil(audio.duration * 16000), 16000);
  const src = off.createBufferSource();
  src.buffer = audio; src.connect(off.destination); src.start();
  const samples = (await off.startRendering()).getChannelData(0);
  return Int16Array.from(samples, v => Math.max(-1, Math.min(1, v)) * 32767);
}

// Spracherkennung des Browsers
function fromBrowser({ onText, onMessage, onEnd }) {
  const rec = new Recognition();
  rec.lang = 'de-DE'; rec.interimResults = false;
  rec.onresult = e => onText(e.results[0][0].transcript);
  rec.onerror = () => onMessage('Die Spracherkennung dieses Browsers antwortet nicht.');
  rec.onend = onEnd;
  rec.start();
  onMessage('Sprich.');
  return { stop: () => rec.stop() };
}

// Lokale Erkennung: die Aufnahme geht an den eigenen Server
async function fromServer({ onText, onMessage, onEnd, isCurrent }) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch { onMessage('Kein Zugriff auf das Mikrofon.'); onEnd(); return null; }
  if (!isCurrent()) { stream.getTracks().forEach(t => t.stop()); onEnd(); return null; }
  const chunks = [];
  const rec = new MediaRecorder(stream);
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  const limit = setTimeout(stop, 20000);
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = async () => {
    clearTimeout(limit);
    stream.getTracks().forEach(t => t.stop());
    onEnd();
    if (!isCurrent()) return;
    onMessage('Das Tagebuch lauscht …');
    try {
      const { text } = await (await request('listen', await toPcm(new Blob(chunks)))).json();
      if (text) onText(text); else onMessage('Ich habe nichts verstanden.');
    } catch (e) { onMessage(e.message); }
  };
  rec.start();
  onMessage('Sprich. Zum Beenden noch einmal auf das Mikrofon.');
  return { stop };
}

export const startMic = async (useServer, handlers) => (useServer ? fromServer(handlers) : fromBrowser(handlers));
