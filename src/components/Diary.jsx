import Ink from './Ink.jsx';

const MIC = <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3.5M8 21.5h8"/></svg>;
const QUILL = <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 3.5C12 4 7 9 6.5 16.5c7-.5 12.5-5 14-13zM3 21l9-10"/></svg>;

export default function Diary({ diary }) {
  const { open, provider, server, ink, choices, message, busy, ended, line, setLine, listening, canListen,
    speaking, send, toggleMic, toggleVoice, closeDiary, logout } = diary;

  return (
    <section className="page" id="diary" hidden={!open}>
      <div className="leaf">
        <p className="small" id="mode">
          {provider === 'chatgpt' && <>Using ChatGPT plan · <a href="https://chatgpt.com/settings/usage" target="_blank" rel="noopener noreferrer">Manage usage</a></>}
          {provider === 'claude' && 'Verbunden mit Claude'}
          {!provider && (server ? 'Ohne Anmeldung · feste Antworten' : 'Die Erinnerung des Tom Riddle')}
        </p>
        <div id="pages" aria-live="polite">{ink && <Ink key={ink.id} {...ink} />}</div>
      </div>
      <div className="leaf">
        <div id="choices">
          {choices.map(c => <button key={c.label} type="button" onClick={c.go}>{c.label}</button>)}
        </div>
        <form id="write" hidden={ended} onSubmit={e => { e.preventDefault(); send(line); }}>
          <input id="line" value={line} onChange={e => setLine(e.target.value)} maxLength={300} autoComplete="off"
            aria-label="Schreibe ins Tagebuch" placeholder="Schreibe etwas …" required />
          {canListen && (
            <button type="button" id="mic" aria-pressed={listening} title="Mikrofon an oder aus" aria-label="Mikrofon an oder aus" onClick={toggleMic}>{MIC}</button>
          )}
          <button id="quill" title="Schreiben" aria-label="Schreiben" disabled={busy}>{QUILL}</button>
        </form>
        <p id="chatmsg" role="alert">{message}</p>
        <button className="link" type="button" aria-pressed={speaking} onClick={toggleVoice}>Flüsterstimme: {speaking ? 'an' : 'aus'}</button>
        <button className="link" type="button" onClick={closeDiary}>Buch schließen</button>
        {provider && <button className="link" type="button" onClick={logout}>Vom Konto abmelden</button>}
      </div>
    </section>
  );
}
