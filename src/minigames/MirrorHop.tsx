import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';
import { beep } from './sfx';
import { MiniGameProps } from './types';

const CELLS = 9;
const COLORS = ['#38bdf8', '#a78bfa', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#fb7185', '#60a5fa', '#fb923c'];

export const MirrorHop: React.FC<MiniGameProps> = ({ onEnd }) => {
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(3);
  const [seq, setSeq] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [phase, setPhase] = useState<'show' | 'input' | 'ok' | 'bad'>('show');
  const [lit, setLit] = useState<number | null>(null);
  const timers = useRef<number[]>([]);

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const startRound = useCallback((len: number) => {
    clearTimers();
    const s: number[] = [];
    let prev = -1;
    for (let i = 0; i < len; i++) {
      let n = Math.floor(Math.random() * CELLS);
      while (n === prev) n = Math.floor(Math.random() * CELLS);
      s.push(n);
      prev = n;
    }
    setSeq(s);
    setPicked([]);
    setPhase('show');
    setLit(null);
    s.forEach((n, i) => {
      later(() => {
        setLit(n);
        beep(300 + n * 55, 0.2);
      }, 800 + i * 700);
      later(() => setLit(null), 800 + i * 700 + 450);
    });
    later(() => setPhase('input'), 800 + len * 700);
  }, []);

  useEffect(() => {
    startRound(3);
    return clearTimers;
  }, [startRound]);

  const tap = (i: number) => {
    if (phase !== 'input') return;
    const want = seq[seq.length - 1 - picked.length];
    setLit(i);
    later(() => setLit(null), 200);
    if (i === want) {
      beep(420 + picked.length * 50, 0.15);
      const np = [...picked, i];
      setPicked(np);
      if (np.length === seq.length) {
        setPhase('ok');
        const next = round + 1;
        later(() => {
          setRound(next);
          startRound(Math.min(2 + next, 12));
        }, 800);
      }
    } else {
      beep(130, 0.35, 'sawtooth');
      const left = lives - 1;
      setLives(left);
      setPhase('bad');
      if (left <= 0) {
        const cleared = round - 1;
        later(() => onEnd({ score: cleared, coins: cleared * 4 }), 900);
      } else {
        later(() => startRound(seq.length), 1000);
      }
    }
  };

  const status =
    phase === 'show'
      ? 'Watch the path...'
      : phase === 'input'
        ? 'Now tap it BACKWARDS!'
        : phase === 'ok'
          ? 'Perfect!'
          : 'Wrong! Watch again';

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-4">
      <div className="flex items-center justify-between w-full text-sm">
        <span className="text-slate-300">
          Round <b className="text-white font-mono">{round}</b>
        </span>
        <span className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <Heart key={i} className={`w-5 h-5 ${i < lives ? 'text-rose-400 fill-rose-400' : 'text-slate-600'}`} />
          ))}
        </span>
      </div>
      <p className={`h-6 font-semibold ${phase === 'bad' ? 'text-rose-300' : phase === 'ok' ? 'text-emerald-300' : 'text-sky-200'}`}>
        {status}
      </p>
      <div className="grid grid-cols-3 gap-3 w-full">
        {Array.from({ length: CELLS }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            className="aspect-square rounded-2xl border border-white/10 transition-all duration-150 active:scale-95"
            style={{
              background: lit === i ? COLORS[i] : 'rgba(255,255,255,0.07)',
              boxShadow: lit === i ? `0 0 28px ${COLORS[i]}` : 'none',
              transform: lit === i ? 'scale(1.06)' : undefined,
            }}
            aria-label={`Tile ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
