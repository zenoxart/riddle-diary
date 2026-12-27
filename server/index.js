// Lokaler Server für das Tagebuch. Nur für den eigenen Rechner.
// Start: npm start  ->  http://127.0.0.1:8766
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PORT, ORIGIN, DATA, Friendly } from './config.js';
import { guard, DEFLECT } from './guard.js';
import * as claude from './claude.js';
import * as chatgpt from './chatgpt.js';
import { speak, listen, canSpeak, canListen } from './speech.js';

const DIST = fileURLToPath(new URL('../dist', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg' };
const AI = { claude, chatgpt };

function send(res, code, body, type = 'application/json', extra = {}) {
  const data = Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': type, 'Content-Length': Buffer.byteLength(data), 'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', ...extra,
  });
  res.end(data);
}

async function read(req, limit, tooMuch) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new Friendly(tooMuch);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function file(res, pathname) {
  const target = path.join(DIST, pathname === '/' ? 'index.html' : pathname);
  const type = TYPES[path.extname(target)];
  if (!target.startsWith(DIST + path.sep) || !type || !fs.existsSync(target)) return send(res, 404, { error: 'Nicht gefunden.' });
  send(res, 200, fs.readFileSync(target), type);
}

async function get(req, res, url) {
  if (url.pathname === '/api/status') {
    return send(res, 200, { claude: await claude.loggedIn(), chatgpt: chatgpt.loggedIn(), speak: canSpeak(), listen: canListen() });
  }
  if (url.pathname === '/auth/callback') {
    try {
      await chatgpt.callback(url.searchParams);
      return send(res, 302, '', 'text/plain', { Location: '/#chatgpt' });
    } catch (e) {
      const known = e instanceof Friendly;
      return send(res, known ? 400 : 502, known ? e.message : 'Anmeldung bei OpenAI fehlgeschlagen.', 'text/plain; charset=utf-8');
    }
  }
  file(res, url.pathname);
}

async function post(req, res, url) {
  // Fremde Webseiten dürfen diesen Server nicht fernsteuern.
  if (req.headers.origin !== ORIGIN || req.headers['x-diary'] !== '1') return send(res, 403, { error: 'Nicht erlaubt.' });
  if (url.pathname === '/api/listen') return send(res, 200, { text: await listen(await read(req, 700000, 'Sprich bitte kürzer.')) });
  const body = JSON.parse((await read(req, 20000, 'Zu viel Tinte auf einmal.')).toString('utf8') || '{}');
  switch (url.pathname) {
    case '/api/login/claude': claude.login(); return send(res, 200, {});
    case '/api/login/chatgpt': return send(res, 200, { url: chatgpt.start() });
    case '/api/logout/claude': await claude.logout(); return send(res, 200, {});
    case '/api/logout/chatgpt': await chatgpt.logout(); return send(res, 200, {});
    case '/api/speak': return send(res, 200, await speak(String(body.text).slice(0, 700), body.provider), 'audio/wav');
    case '/api/ask': {
      if (!Object.hasOwn(AI, body.provider)) throw new TypeError('provider');
      const { history, blocked } = guard(body.history);
      return send(res, 200, { text: blocked ? DEFLECT : await AI[body.provider].ask(history) });
    }
    default: return send(res, 404, { error: 'Nicht gefunden.' });
  }
}

fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('Die Oberfläche ist noch nicht gebaut. Bitte "npm start" verwenden.');
  process.exit(1);
}

http.createServer(async (req, res) => {
  try {
    if (req.headers.host !== `127.0.0.1:${PORT}`) {
      if (req.headers.host === `localhost:${PORT}`) return send(res, 302, '', 'text/plain', { Location: ORIGIN + '/' });
      return send(res, 403, { error: 'Nur lokal.' });
    }
    const url = new URL(req.url, ORIGIN);
    if (req.method === 'GET') return await get(req, res, url);
    if (req.method === 'POST') return await post(req, res, url);
    send(res, 405, { error: 'Nicht erlaubt.' });
  } catch (e) {
    // Keine Codes oder Texte ins Protokoll.
    if (res.headersSent) return res.end();
    send(res, e instanceof Friendly ? 400 : 502, { error: e instanceof Friendly ? e.message : 'Das hat nicht geklappt. Versuche es noch einmal.' });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Das Tagebuch liegt bereit: ${ORIGIN}`));
