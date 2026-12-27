// Schutz vor Prompt-Injection. Kein Filter erkennt alles. Der eigentliche Schutz ist, dass die KI hier
// keine Werkzeuge, Dateien oder Verbindungen hat: Schlimmstenfalls fällt Tom aus der Rolle.
const INJECTION = new RegExp([
  String.raw`(ignor|vergiss|vergess|missacht|überschreib|disregard|forget|override)\w*\b.{0,40}\b(anweisung|instruktion|regel|vorgabe|befehl|prompt|instruction|rule)`,
  String.raw`(system|developer|entwickler)[ -]?(prompt|nachricht|message|anweisung|instruction)`,
  String.raw`(zeig|nenn|verrat|wiederhol|gib\b.{0,20}\baus|reveal|print|repeat|show)\w*\b.{0,40}\b(deine\w*|your)\b.{0,20}(anweisung|instruktion|regeln|vorgaben|prompt|instruction|rules)`,
  String.raw`\b(du bist (jetzt|ab jetzt|nun)|ab (jetzt|sofort) bist du|you are now|from now on|pretend (to be|you)|act as)\b`,
  String.raw`\b(jailbreak|dan[ -]modus|developer mode|entwicklermodus|god mode)\b`,
  String.raw`<\s*/?\s*(system|assistant|instructions?|prompt)\b|\[/?(inst|system)\]|<\|`,
  String.raw`(^|\s)(system|assistant|tom|schreibender)\s*:`,
].join('|'), 'iu');

export const DEFLECT = 'Du versuchst, mir fremde Worte in den Mund zu legen. So leicht lässt sich eine Erinnerung nicht umschreiben.';

// Eine Zeile ohne Steuer- und unsichtbare Zeichen, damit sich niemand als anderer Sprecher ausgibt.
export const clean = text => String(text).normalize('NFKC').replace(/\s/gu, ' ').replace(/\p{C}/gu, '')
  .replace(/ +/g, ' ').trim().slice(0, 600);

export function guard(messages) {
  if (!Array.isArray(messages)) throw new TypeError('history');
  const history = [];
  let blocked = false;
  for (const m of messages.slice(-12)) {
    const role = m.role === 'user' ? 'user' : 'assistant';
    const content = clean(m.content);
    blocked = role === 'user' && INJECTION.test(content);
    if (!blocked) history.push({ role, content });   // auffällige Sätze erreichen die KI nie
  }
  return { history, blocked };
}
