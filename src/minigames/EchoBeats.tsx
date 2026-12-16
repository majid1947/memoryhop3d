import React, { useCallback, useEffect, useRef, useState } from 'react';
import { beep } from './sfx';
import { MiniGameProps } from './types';

const PADS = [
  { color: '#22c55e', freq: 262 },
  { color: '#ef4444', freq: 330 },
  { color: '#facc15', freq: 392 },
  { color: '#3b82f6', freq: 523 },
];

export const EchoBeats: React.FC<MiniGameProps> = ({ onEnd }) => {
  const [seq, setSeq] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  const [phase, setPhase] = useState<'watch' | 'play' | 'over'>('watch');
  const [lit, setLit] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const playSeq = useCallback((s: number[]) => {
    setPhase('watch');
    setPos(0);
    const step = Math.max(320, 650 - s.length * 18);
    s.forEach((p, i) => {
      later(() => {
        setLit(p);
        beep(PADS[p].freq, 0.3, 'triangle', 0.2);
      }, 900 + i * step);
      later(() => setLit(null), 900 + i * step + step * 0.6);
    });
    later(() => setPhase('play'), 900 + s.length * step);
  }, []);

  useEffect(() => {
    const first = [Math.floor(Math.random() * 4)];
    setSeq(first);
    playSeq(first);
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, [playSeq]);

  const tap = (p: number) => {
    if (phase !== 'play') return;
    setLit(p);
    later(() => setLit(null), 200);
    if (p === seq[pos]) {
      beep(PADS[p].freq, 0.25, 'triangle', 0.2);
      const np = pos + 1;
      if (np === seq.length) {
        const next = [...seq, Math.floor(Math.random() * 4)];
        setSeq(next);
        setPhase('watch');
        later(() => playSeq(next), 700);
      } else {
        setPos(np);
      }
    } else {
      beep(120, 0.5, 'sawtooth', 0.2);
      setPhase('over');
      const score = seq.length - 1;
      later(() => onEnd({ score, coins: score * 3 }), 900);
    }
  };

  const status = phase === 'watch' ? 'Listen...' : phase === 'play' ? 'Your turn!' : 'Wrong beat!';

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-4">
      <p className="text-sm text-slate-300">
        Round <b className="text-white font-mono">{seq.length}</b>
      </p>
      <p className={`h-6 font-semibold ${phase === 'over' ? 'text-rose-300' : phase === 'play' ? 'text-emerald-300' : 'text-sky-200'}`}>
        {status}
      </p>
      <div className="grid grid-cols-2 gap-3 w-full">
        {PADS.map((pad, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            className="aspect-square rounded-3xl border border-white/10 active:scale-95"
            style={{
              background: pad.color,
              opacity: lit === i ? 1 : 0.38,
              boxShadow: lit === i ? `0 0 36px ${pad.color}` : 'none',
              transform: lit === i ? 'scale(1.05)' : undefined,
              transition: 'all 0.12s',
            }}
            aria-label={`Pad ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
