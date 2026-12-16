import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { beep } from './sfx';
import { MiniGameProps } from './types';

interface Board {
  n: number;
  odd: number;
  base: string;
  diff: string;
}

function makeBoard(level: number): Board {
  const n = Math.min(8, 2 + Math.ceil(level / 2)); // 3,3,4,4,5,5,...
  const hue = Math.floor(Math.random() * 360);
  const delta = Math.max(4, 20 - level * 1.3);
  const light = 52;
  return {
    n,
    odd: Math.floor(Math.random() * n * n),
    base: `hsl(${hue} 70% ${light}%)`,
    diff: `hsl(${hue} 70% ${light + (Math.random() < 0.5 ? -delta : delta)}%)`,
  };
}

export const OddTile: React.FC<MiniGameProps> = ({ onEnd }) => {
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<Board>(() => makeBoard(1));
  const [time, setTime] = useState(30);
  const [score, setScore] = useState(0);
  const [shake, setShake] = useState(false);
  const ended = useRef(false);

  useEffect(() => {
    const iv = window.setInterval(() => setTime((t) => t - 1), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const finish = useCallback(
    (s: number) => {
      if (ended.current) return;
      ended.current = true;
      onEnd({ score: s, coins: s * 2 });
    },
    [onEnd]
  );

  useEffect(() => {
    if (time <= 0) finish(score);
  }, [time, score, finish]);

  const tap = (i: number) => {
    if (ended.current || time <= 0) return;
    if (i === board.odd) {
      beep(600 + Math.min(level, 10) * 30, 0.1);
      setScore((s) => s + 1);
      setLevel((l) => l + 1);
      setBoard(makeBoard(level + 1));
    } else {
      beep(150, 0.25, 'sawtooth');
      setTime((t) => t - 3);
      setShake(true);
      window.setTimeout(() => setShake(false), 250);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-full text-sm">
        <span className="text-slate-300">
          Found <b className="text-white font-mono">{score}</b>
        </span>
        <span className={`flex items-center gap-1 font-mono font-semibold ${time <= 8 ? 'text-rose-300' : 'text-amber-300'}`}>
          <Timer className="w-4 h-4" />
          {Math.max(0, time)}s
        </span>
      </div>
      <div
        className="grid gap-1.5 w-full aspect-square"
        style={{
          gridTemplateColumns: `repeat(${board.n}, minmax(0, 1fr))`,
          transform: shake ? 'translateX(6px)' : undefined,
          transition: 'transform 0.08s',
        }}
      >
        {Array.from({ length: board.n * board.n }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => tap(i)}
            className="rounded-lg active:scale-95 transition-transform"
            style={{ background: i === board.odd ? board.diff : board.base }}
            aria-label={`Tile ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
