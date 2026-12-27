import { useState } from 'react';

const CANDLES = [['left', 6, 12, 0], ['left', 15, 46, -2], ['left', 9, 74, -4], ['right', 7, 16, -3], ['right', 16, 52, -1], ['right', 8, 78, -5]];

export default function Atmosphere() {
  const [embers] = useState(() => Array.from({ length: 26 }, () => {
    const size = 2 + Math.random() * 3 + 'px';
    return {
      left: Math.random() * 100 + 'vw', width: size, height: size,
      animationDuration: 9 + Math.random() * 12 + 's', animationDelay: -Math.random() * 20 + 's',
      '--drift': Math.random() * 160 - 80 + 'px',
    };
  }));
  return (
    <div aria-hidden="true">
      <div className="scenery" />
      <div className="glow" />
      {CANDLES.map(([side, x, top, delay], n) => <i key={n} className="candle" style={{ [side]: x + '%', top: top + '%', animationDelay: delay + 's' }} />)}
      {embers.map((style, n) => <i key={n} className="ember" style={style} />)}
    </div>
  );
}
