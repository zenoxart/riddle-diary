// Claude: benutzt das unveränderte Claude-Code-Programm und dessen eigene Anmeldung.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATA, PERSONA, Friendly } from './config.js';
import { run } from './run.js';

function binary() {
  if (process.env.CLAUDE_BIN) return process.env.CLAUDE_BIN;
  const onPath = (process.env.PATH || '').split(path.delimiter).map(d => path.join(d, 'claude')).find(f => fs.existsSync(f));
  if (onPath) return onPath;
  // Die mit der Desktop-App gelieferte Fassung
  const base = path.join(os.homedir(), '.config', 'Claude', 'claude-code');
  const list = dir => { try { return fs.readdirSync(dir).map(n => path.join(dir, n)); } catch { return []; } };
  return list(base).flatMap(list).map(d => path.join(d, 'claude')).filter(f => fs.existsSync(f))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || null;
}

// Geerbte Schlüssel und Sitzungsvariablen entfernen: es zählt nur deine eigene Anmeldung.
const env = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(ANTHROPIC_|CLAUDE)/.test(k)));

const call = (args, options) => run(binary(), args, { env: env(), cwd: DATA, ...options });

export async function loggedIn() {
  if (!binary()) return false;
  try { return Boolean(JSON.parse((await call(['auth', 'status'], { timeout: 20000 })).stdout).loggedIn); }
  catch { return false; }
}

let pending = null;

export function login() {
  if (!binary()) throw new Friendly('Claude Code wurde nicht gefunden.');
  pending?.kill();
  // Öffnet selbst die offizielle Anmeldeseite im Browser.
  pending = spawn(binary(), ['auth', 'login', '--claudeai'], { env: env(), cwd: DATA, stdio: ['pipe', 'ignore', 'ignore'] });
  pending.on('error', () => {});
}

export const logout = () => call(['auth', 'logout'], { timeout: 30000 });

export async function ask(history) {
  if (!binary()) throw new Friendly('Claude Code wurde nicht gefunden.');
  const talk = history.map(m => (m.role === 'user' ? 'Schreibender: ' : 'Tom: ') + m.content).join('\n');
  const r = await call(['-p', '--system-prompt', PERSONA, '--tools', '', '--strict-mcp-config', '--setting-sources', '',
    '--disable-slash-commands', '--no-session-persistence'], { input: talk + '\nTom:', timeout: 120000 });
  if (r.code !== 0 || !r.stdout.trim()) throw new Friendly('Claude hat nicht geantwortet. Bist du noch angemeldet?');
  return r.stdout.trim();
}
