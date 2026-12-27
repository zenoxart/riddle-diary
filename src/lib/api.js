export async function request(path, body, headers = {}) {
  let r;
  try {
    r = await fetch('api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'X-Diary': '1', ...headers }, body });
  } catch {
    throw new Error('Der Tagebuch-Server läuft nicht.');
  }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Das hat nicht geklappt.');
  return r;
}

export const api = async (path, body) =>
  (await request(path, body === undefined ? undefined : JSON.stringify(body), { 'Content-Type': 'application/json' })).json();
