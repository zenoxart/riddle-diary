export default function Login({ diary }) {
  const { open, server, message, busy, signIn, openDiary } = diary;
  const local = server !== null;
  return (
    <section className="page" id="login" hidden={open}>
      <div className="leaf title">
        <p className="emblem" aria-hidden="true">✦</p>
        <p className="cover">Das Tagebuch<br />des<br />T. M. Riddle</p>
        <p className="small">Hogwarts, vor fünfzig Jahren</p>
      </div>
      <div className="leaf">
        <h2>{local ? 'Wessen Magie soll die Tinte wecken?' : 'Schlag das Buch auf.'}</h2>
        {local && (
          <>
            <button className="seal" type="button" disabled={busy} onClick={() => signIn('claude')}>
              <b>C</b><span>Mit Claude anmelden<small>mit deinem eigenen Claude-Konto</small></span>
            </button>
            <button className="seal" type="button" disabled={busy} onClick={() => signIn('chatgpt')}>
              <b>G</b><span>Continue with ChatGPT<small>mit deinem ChatGPT-Plus- oder Pro-Abo</small></span>
            </button>
          </>
        )}
        <p id="msg" role="status">{message}</p>
        <button className="link" type="button" onClick={() => openDiary(null)}>
          {local ? 'Ohne Anmeldung aufschlagen' : 'Tagebuch aufschlagen'}
        </button>
        <p className="small">
          {local
            ? 'Die Anmeldung läuft direkt bei Anthropic bzw. OpenAI. Diese Seite sieht dein Passwort nie. Nur für deinen eigenen Rechner.'
            : <>Hier erzählt Tom seine Geschichte ohne KI. Freie KI-Antworten gibt es in der lokalen Version: <a href="https://github.com/zenoxart/riddle-diary" rel="noopener noreferrer">Anleitung auf GitHub</a></>}
        </p>
      </div>
    </section>
  );
}
