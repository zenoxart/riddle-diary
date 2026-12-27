import { useEffect, useRef, useState } from 'react';
import story from './story.json';
import { api } from './lib/api.js';
import { hush, whisper } from './lib/voice.js';
import { Recognition, startMic } from './lib/mic.js';

const GUEST = ['Schreib weiter. Ich habe alle Zeit der Welt.', 'Vertrau mir ruhig etwas an. Ein Tagebuch erzählt nichts weiter.', 'Interessant. Und was hast du nun vor?'];
const NAMES = { claude: 'Claude', chatgpt: 'ChatGPT' };
const ENDINGS = Object.keys(story.scenes).filter(k => story.scenes[k].end);
const wait = ms => new Promise(done => setTimeout(done, ms));

function found() {
  try { return JSON.parse(localStorage.getItem('riddle-ends')) || []; } catch { return []; }
}

export function useDiary() {
  const [server, setServer] = useState(null);       // null: ohne Server (GitHub Pages)
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState(null);
  const [leaf, setLeaf] = useState(0);              // jede Änderung blättert um
  const [ink, setInk] = useState(null);
  const [choices, setChoices] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [ended, setEnded] = useState(false);
  const [line, setLine] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(true);

  // Zustand, den laufende Abläufe sofort sehen müssen.
  const s = useRef({ visit: 0, history: [], turn: 0, scene: null, trust: 0, provider: null, server: null, speaking: true, busy: false, mic: null, hearing: false, inkId: 0 }).current;

  const turnPage = () => setLeaf(n => n + 1);
  const lock = value => { s.busy = value; setBusy(value); };
  const show = (text, who) => { const id = ++s.inkId; setInk({ id, text, who, sink: false }); return id; };
  const hearing = value => { s.hearing = value; setListening(value); };

  function stopMic() {
    s.mic?.stop();
    s.mic = null;
    hearing(false);
  }

  function reply(text) {
    turnPage();
    show(text, 'tom');
    hush();
    if (s.speaking) whisper(text, s.provider, s.server?.speak);
  }

  // Die eigene Schrift steht kurz da und versinkt dann im Papier.
  async function writeDown(text) {
    const id = show(text, 'you');
    await wait(Math.min(3500, text.length * 55) + 1100);
    setInk(p => (p?.id === id ? { ...p, sink: true } : p));
    await wait(1600);
    setInk(p => (p?.id === id ? null : p));
  }

  function offer() {
    const scene = story.scenes[s.scene];
    if (!scene) return;
    setChoices(scene.end
      ? [{ label: 'Von vorn beginnen', go: () => openDiary(s.provider) }]
      : scene.choices.map(c => ({ label: c.text, go: () => take(c) })));
  }

  function enter(id) {
    s.scene = id;
    const scene = story.scenes[id];
    s.history.push({ role: 'assistant', content: scene.tom });
    reply(scene.tom);
    offer();
    if (!scene.end) return;
    const got = [...new Set([...found(), id])].filter(k => ENDINGS.includes(k));
    try { localStorage.setItem('riddle-ends', JSON.stringify(got)); } catch { /* ohne Speicher zählt nichts mit */ }
    setEnded(true);
    setMessage(`Ende: ${scene.title}. ${scene.end} (${got.length} von ${ENDINGS.length} Enden gefunden)`);
  }

  async function take(choice) {
    const mine = s.visit;
    if (s.busy) return;
    hush(); stopMic(); setChoices([]); setMessage(''); lock(true);
    s.trust += choice.trust || 0;
    s.history.push({ role: 'user', content: choice.text });
    await writeDown(choice.text);
    if (mine !== s.visit) return;
    lock(false);
    // Wer Tom zu sehr vertraut hat, entkommt ihm nicht mehr so leicht.
    enter(choice.to === 'ende_dumbledore' && s.trust >= 9 ? 'ende_besitz' : choice.to);
  }

  async function send(value) {
    const text = value.trim().slice(0, 300), mine = s.visit;
    if (!text || s.busy) return;
    setLine(''); setMessage(''); lock(true); hush(); setChoices([]);
    const drying = writeDown(text);
    s.history.push({ role: 'user', content: text });
    // Die ersten Worte wecken Tom. Danach antwortet die KI frei, oder ohne Anmeldung ein fester Satz.
    if (!s.scene || !s.provider) {
      await drying;
      if (mine !== s.visit) return;
      lock(false);
      if (!s.scene) return enter(story.start);
      const answer = GUEST[s.turn++ % GUEST.length];
      s.history.push({ role: 'assistant', content: answer });
      reply(answer);
      return offer();
    }
    try {
      const [d] = await Promise.all([api('ask', { provider: s.provider, history: s.history }), drying]);
      if (mine !== s.visit) return;
      s.history.push({ role: 'assistant', content: d.text });
      reply(d.text);
      offer();
    } catch (e) {
      if (mine === s.visit) { s.history.pop(); setMessage(e.message); offer(); }
    } finally {
      if (mine === s.visit) lock(false);
    }
  }

  async function toggleMic() {
    if (s.mic) return stopMic();
    if (s.busy || s.hearing) return;
    hush(); hearing(true);
    const mine = s.visit, isCurrent = () => mine === s.visit;
    try {
      const mic = await startMic(Boolean(s.server?.listen), {
        isCurrent,
        onText: text => { if (isCurrent()) send(text); },
        onMessage: text => { if (isCurrent()) setMessage(text); },
        onEnd: () => { s.mic = null; hearing(false); },
      });
      if (mic && isCurrent()) s.mic = mic;
    } catch {
      hearing(false);
      setMessage('Das Mikrofon ließ sich nicht starten.');
    }
  }

  function toggleVoice() {
    s.speaking = !s.speaking;
    setSpeaking(s.speaking);
    if (!s.speaking) hush();
  }

  function reset(next) {
    s.visit++; hush(); stopMic();
    Object.assign(s, { provider: next, history: [], turn: 0, scene: null, trust: 0 });
    setProvider(next); setChoices([]); setEnded(false); setInk(null); setMessage(''); setLine(''); lock(false);
  }

  function openDiary(next) {
    reset(next);
    setOpen(true);
    turnPage();
    setTimeout(() => document.getElementById('line')?.focus());
  }

  function closeDiary() {
    reset(null);
    setOpen(false);
    turnPage();
  }

  async function logout() {
    const p = s.provider;
    try {
      await api(`logout/${p}`, {});
      closeDiary();
      setMessage(`Von ${NAMES[p]} abgemeldet.`);
    } catch (e) { setMessage(e.message); }
  }

  async function signIn(p) {
    const mine = ++s.visit, current = () => mine === s.visit;
    setBusy(true); setMessage('Die Eule ist unterwegs …');
    try {
      if ((await api('status'))[p]) { if (current()) openDiary(p); return; }
      const d = await api(`login/${p}`, {});
      if (p === 'chatgpt') { location.href = d.url; return; }
      setMessage('Bestätige die Anmeldung im neuen Browserfenster.');
      for (let i = 0; i < 90 && current(); i++) {
        await wait(2000);
        if ((await api('status'))[p]) { if (current()) openDiary(p); return; }
      }
      if (current()) setMessage('Keine Bestätigung erhalten. Versuche es noch einmal.');
    } catch (e) {
      if (current()) setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const backFromChatGPT = location.hash === '#chatgpt';
    if (backFromChatGPT) history.replaceState(null, '', location.pathname);
    api('status').then(status => {
      if (typeof status.claude !== 'boolean') return;
      s.server = status;
      setServer(status);
      if (backFromChatGPT && status.chatgpt) {
        openDiary('chatgpt');
        setMessage('You’re using your ChatGPT plan.');
      }
    }).catch(() => { /* kein Server: GitHub Pages */ });
  }, []);

  return {
    server, open, provider, leaf, ink, choices, message, busy, ended, line, setLine, listening, speaking,
    canListen: Boolean(server?.listen || Recognition),
    send, toggleMic, toggleVoice, openDiary, closeDiary, logout, signIn,
  };
}
