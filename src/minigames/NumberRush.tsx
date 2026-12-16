import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { beep } from './sfx';
import { MiniGameProps } from './types';

const SIZES = [3, 4, 5];

function makeBoard(boardNo: number): number[] {
  const n = SIZES[Math.min(boardNo, SIZES.length - 1)];
  const nums = Array.from({ length: n * n }, (_, i) => i + 1);
  return nums.sort(() => Math.random() - 0.5);
}

export const NumberRush: React.FC<MiniGameProps> = ({ onEnd }) => {
  const [boardNo, setBoardNo] = useState(0);
  const [nums, setNums] = useState<number[]>(() => makeBoard(0));
  const [next, setNext] = useState(1);
  const [time, setTime] = useState(45);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const ended = useRef(false);

  useEffect(() => {
    const iv = window.setInterval(() => setTime((t) => t - 1), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const finish = useCallback(
    (s: number) => {
      if (ended.current) return;
      ended.current = true;
      onEnd({ score: s, coins: Math.round(s * 0.6) });
    },
    [onEnd]
  );

  useEffect(() => {
    if (time <= 0) finish(score);
  }, [time, score, finish]);

  const n = SIZES[Math.min(boardNo, SIZES.length - 1)];

  const tap = (v: number) => {
    if (ended.current || time <= 0) return;
    if (v === next) {
      beep(400 + (next % 12) * 40, 0.07);
      setScore((s) => s + 1);
      if (next === n * n) {
        // board poora: bonus time aur agla (bada) board
        setTime((t) => t + 4);
        setBoardNo((b) => b + 1);
        setNums(makeBoard(boardNo + 1));
        setNext(1);
      } else {
        setNext(next + 1);
      }
    } else {
      beep(140, 0.2, 'sawtooth');
      setTime((t) => t - 1);
      setWrong(v);
      window.setTimeout(() => setWrong(null), 250);
    }
  };

  return (
    <div className="w-full max-w-sm mx-auto flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-full text-sm">
        <span className="text-slate-300">
          Next: <b className="text-white font-mono text-lg">{next}</b> · Taps <b className="text-white font-mono">{score}</b>
        </span>
        <span className={`flex items-center gap-1 font-mono font-semibold ${time <= 8 ? 'text-rose-300' : 'text-amber-300'}`}>
          <Timer className="w-4 h-4" />
          {Math.max(0, time)}s
        </span>
      </div>
      <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {nums.map((v) => {
          const done = v < next;
          return (
            <button
              key={`${boardNo}-${v}`}
              type="button"
              onClick={() => tap(v)}
              disabled={done}
              className={`aspect-square rounded-xl font-bold font-mono text-xl border transition-colors ${
                done
                  ? 'bg-emerald-500/20 border-emerald-300/30 text-emerald-200/40'
                  : wrong === v
                    ? 'bg-rose-500/60 border-rose-300 text-white'
                    : 'bg-white/10 border-white/20 text-white active:bg-sky-400/40'
              }`}
            >
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
};
