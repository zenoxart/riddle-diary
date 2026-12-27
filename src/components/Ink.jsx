import { useMemo } from 'react';

const jitter = a => (Math.random() * 2 - 1) * a;
// Toms Buchstaben sitzen jeder ein wenig anders.
const scrawl = () => `translateY(${jitter(2.6)}px) rotate(${jitter(7)}deg) skewX(${jitter(9)}deg) scale(${1 + jitter(0.12)})`;

// Schreibt einen Text Buchstabe für Buchstabe auf die leere Seite.
export default function Ink({ text, who, sink }) {
  const words = useMemo(() => {
    const step = Math.min(55, 3500 / text.length);
    let n = 0;
    return text.split(/(\s+)/).map(part => part.trim()
      ? [...part].map(c => ({ c, style: { animationDelay: n++ * step + 'ms', transform: who === 'tom' ? scrawl() : undefined } }))
      : null);
  }, [text, who]);

  return (
    <p className={`ink ${who}${sink ? ' sink' : ''}`} aria-label={text}>
      {words.map((letters, w) => letters
        ? <span key={w} style={{ display: 'inline-block' }} aria-hidden="true">{letters.map((l, i) => <i key={i} style={l.style}>{l.c}</i>)}</span>
        : ' ')}
    </p>
  );
}
