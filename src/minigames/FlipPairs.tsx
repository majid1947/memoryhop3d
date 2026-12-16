import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { beep } from './sfx';
import { MiniGameProps } from './types';

const SYMBOLS = ['🚀', '🌙', '🐠', '✈️', '🐪', '⭐', '🍉', '🎈', '🦊', '🍕', '🎵', '🌵', '⚽', '🐱'];

interface Card {
  sym: string;
  open: boolean;
  done: boolean;
}

function buildBoard(level: number): Card[] {
  const pairs = Math.min(12, 5 + level); // 6, 7, 8 ... 12 pairs
  const syms = [...SYMBOLS].sort(() => Math.random() - 0.5).slice(0, pairs);
  const deck = [...syms, ...syms].sort(() => Math.random() - 0.5);
  return deck.map((sym) => ({ sym, open: false, done: false }));
}

const START_TIME = 75;

export const FlipPairs: React.FC<MiniGameProps> = ({ onEnd }) => {
  const [level, setLevel] = useState(1);
  const [cards, setCards] = useState<Card[]>(() => buildBoard(1));
  const [time, setTime] = useState(START_TIME);
  const [matched, setMatched] = useState(0);
  const lock = useRef(false);
  const ended = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  useEffect(() => {
    const iv = window.setInterval(() => setTime((t) => t - 1), 1000);
    return () => {
      window.clearInterval(iv);
      timers.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const finish = useCallback(
    (score: number) => {
      if (ended.current) return;
      ended.current = true;
      onEnd({ score, coins: score * 2 });
    },
    [onEnd]
  );

  useEffect(() => {
    if (time <= 0) finish(matched);
  }, [time, matched, finish]);

  const tap = (idx: number) => {
    if (lock.current || ended.current || time <= 0) return;
    const c = cards[idx];
    if (c.open || c.done) return;
    beep(520, 0.08);
    const openIdx = cards.map((x, i) => (x.open && !x.done ? i : -1)).filter((i) => i >= 0);
    const next = cards.map((x, i) => (i === idx ? { ...x, open: true } : x));
    setCards(next);
    if (openIdx.length === 0) return;

    // dusra card khula
    lock.current = true;
    const first = openIdx[0];
    if (next[first].sym === c.sym) {
      later(() => {
        beep(760, 0.18);
        const done = next.map((x, i) => (i === first || i === idx ? { ...x, done: true } : x));
        setCards(done);
        setMatched((m) => m + 1);
        lock.current = false;
        if (done.every((x) => x.done)) {
          // board saaf: bonus time aur agla board
          later(() => {
            setTime((t) => t + 12);
            setLevel((l) => l + 1);
            setCards(buildBoard(level + 1));
          }, 500);
        }
      }, 350);
    } else {
      later(() => {
        beep(180, 0.15, 'triangle');
        setCards((cur) => cur.map((x, i) => (i === first || i === idx ? { ...x, open: false } : x)));
        lock.current = false;
      }, 750);
    }
  };

  const cols = 4;
  const face: React.CSSProperties = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-full text-sm">
        <span className="text-slate-300">
          Board <b className="text-white font-mono">{level}</b> · Pairs <b className="text-white font-mono">{matched}</b>
        </span>
        <span className={`flex items-center gap-1 font-mono font-semibold ${time <= 10 ? 'text-rose-300' : 'text-amber-300'}`}>
          <Timer className="w-4 h-4" />
          {Math.max(0, time)}s
        </span>
      </div>
      <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, perspective: 800 }}>
        {cards.map((c, i) => {
          const shown = c.open || c.done;
          return (
            <button key={i} type="button" onClick={() => tap(i)} className="aspect-[4/5] relative" aria-label={`Card ${i + 1}`}>
              <div
                className="absolute inset-0"
                style={{
                  transformStyle: 'preserve-3d',
                  transition: 'transform 0.4s',
                  transform: shown ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                <div
                  className="absolute inset-0 rounded-xl border border-white/15 flex items-center justify-center text-sky-200/70 text-xl font-bold"
                  style={{ ...face, background: 'linear-gradient(135deg,#1e3a8a,#4c1d95)' }}
                >
                  ?
                </div>
                <div
                  className={`absolute inset-0 rounded-xl border flex items-center justify-center text-3xl ${
                    c.done ? 'bg-emerald-500/25 border-emerald-300/60' : 'bg-white/90 border-white/40'
                  }`}
                  style={{ ...face, transform: 'rotateY(180deg)' }}
                >
                  {c.sym}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
