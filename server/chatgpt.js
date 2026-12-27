// ChatGPT: "Sign in with ChatGPT" für lokale Apps (developers.openai.com/siwc).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DATA, ORIGIN, PERSONA, Friendly } from './config.js';

const STORE = path.join(DATA, 'chatgpt.json');
const AUTH = 'https://auth.openai.com';
const AUTHORIZE = AUTH + '/api/accounts/authorize';
const TOKEN = AUTH + '/api/accounts/oauth/token';
const API = 'https://api.openai.com/v1';
const REDIRECT = ORIGIN + '/auth/callback';
const SCOPE = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
const PLAN_SCOPE = 'chatgpt.tokens.use.direct';
const DYNAMIC = 'dynamic_agent_client';

let pending = null;
let refreshing = null;

const load = () => { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { return {}; } };

function save(data) {
  fs.writeFileSync(STORE + '.tmp', JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(STORE + '.tmp', STORE);
}

async function send(url, options, timeout = 30000) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`OpenAI ${r.status}`);
  return r;
}

const postForm = async (url, fields) => {
  const text = await (await send(url, { method: 'POST', body: new URLSearchParams(fields), headers: { Accept: 'application/json' } })).text();
  return text ? JSON.parse(text) : {};
};

const random = bytes => crypto.randomBytes(bytes).toString('base64url');

export const loggedIn = () => Boolean(load().refresh_token);

export function start() {
  const data = load();
  data.host_id ||= 'urn:uuid:' + crypto.randomUUID();
  save(data);
  const state = random(24), verifier = random(64), nonce = random(24);
  const client = data.client_id || DYNAMIC;
  const query = new URLSearchParams({
    client_id: client, ext_agent_host_id: data.host_id, response_type: 'code', redirect_uri: REDIRECT,
    scope: SCOPE, resource: API, state, nonce, code_challenge_method: 'S256',
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
  });
  if (client === DYNAMIC) query.set('agent_name_hint', 'Riddle Diary Fan Project');
  pending = { state, verifier, nonce, client, time: Date.now() };
  return `${AUTHORIZE}?${query}`;
}

export async function callback(query) {
  const p = pending;
  if (!p || query.get('state') !== p.state || Date.now() - p.time > 600000) throw new Friendly('Unbekannte oder abgelaufene Anmeldung.');
  pending = null;
  if (query.has('error')) throw new Friendly('Anmeldung abgebrochen.');
  const client = query.get('client_id') || p.client;
  if (client === DYNAMIC || (p.client !== DYNAMIC && client !== p.client)) throw new Friendly('Unerwartete Client-ID.');
  const t = await postForm(TOKEN, {
    grant_type: 'authorization_code', code: query.get('code') || '', code_verifier: p.verifier,
    redirect_uri: REDIRECT, client_id: client, resource: API,
  });
  // Das ID-Token kommt direkt per TLS vom Token-Endpunkt; geprüft werden seine Angaben.
  const claims = JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url'));
  if (claims.nonce !== p.nonce || !(claims.exp > Date.now() / 1000) || ![claims.aud].flat().includes(client)
    || String(claims.iss).replace(/\/+$/, '') !== AUTH) throw new Friendly('Das ID-Token passt nicht zu dieser Anmeldung.');
  if (!(t.scope ?? query.get('scope') ?? '').split(' ').includes(PLAN_SCOPE)) throw new Friendly('Die Nutzung deines ChatGPT-Abos wurde nicht freigegeben.');
  save({ ...load(), client_id: client, access_token: t.access_token, refresh_token: t.refresh_token, expires: Date.now() / 1000 + (t.expires_in || 3600) });
}

async function accessToken() {
  const data = load();
  if (!data.refresh_token) throw new Friendly('Nicht mit ChatGPT angemeldet.');
  if ((data.expires || 0) > Date.now() / 1000 + 60) return data.access_token;
  // Gleichzeitige Anfragen teilen sich eine Erneuerung.
  refreshing ||= postForm(TOKEN, { grant_type: 'refresh_token', client_id: data.client_id, refresh_token: data.refresh_token, resource: API })
    .then(t => {
      save({ ...data, access_token: t.access_token, refresh_token: t.refresh_token || data.refresh_token, expires: Date.now() / 1000 + (t.expires_in || 3600) });
      return t.access_token;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function ask(history) {
  const headers = { Authorization: 'Bearer ' + await accessToken() };
  const { models = [] } = await (await send(API + '/models', { headers })).json();
  const model = models.find(m => m.visibility === 'list')?.slug;
  if (!model) throw new Friendly('Dein Konto bietet hier kein Modell an.');
  const r = await send(API + '/responses', {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, instructions: PERSONA, input: history, store: false, stream: true }),
  }, 120000);
  let text = '', buffer = '';
  const decoder = new TextDecoder();
  for await (const chunk of r.body) {
    const lines = (buffer + decoder.decode(chunk, { stream: true })).split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      let event;
      try { event = JSON.parse(line.slice(5)); } catch { continue; }
      if (event.type === 'response.output_text.delta') text += event.delta || '';
      else if (event.type === 'response.completed') return text.trim();
      else if (event.type === 'response.failed' || event.type === 'error') throw new Friendly('ChatGPT hat nicht geantwortet. Vielleicht ist dein Nutzungslimit erreicht.');
    }
  }
  throw new Friendly('ChatGPT hat nicht geantwortet. Vielleicht ist dein Nutzungslimit erreicht.');
}

export async function logout() {
  const data = load();
  if (data.refresh_token) {
    const { revocation_endpoint } = await (await send(AUTH + '/.well-known/openid-configuration')).json();
    await postForm(revocation_endpoint, { token: data.refresh_token, token_type_hint: 'refresh_token', client_id: data.client_id });
  }
  // Host- und Client-ID bleiben für die nächste Anmeldung.
  save({ host_id: data.host_id, client_id: data.client_id });
}
