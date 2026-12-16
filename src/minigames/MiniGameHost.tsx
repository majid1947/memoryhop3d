import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coins, PlayCircle, RotateCcw, Trophy, Video } from 'lucide-react';
import { adMobManager } from '../ads/AdMobManager';
import { wallet as walletStore } from '../game/wallet';
import { EchoBeats } from './EchoBeats';
import { FlipPairs } from './FlipPairs';
import { MirrorHop } from './MirrorHop';
import { NumberRush } from './NumberRush';
import { OddTile } from './OddTile';
import { MINI_GAMES, MiniGameId, MiniGameProps, MiniGameResult, getBest, saveBest } from './types';

interface Props {
  gameId: MiniGameId | null;
  coins: number;
  onClose: () => void;
}

const GAME_COMPONENTS: Record<MiniGameId, React.FC<MiniGameProps>> = {
  mirror: MirrorHop,
  pairs: FlipPairs,
  odd: OddTile,
  echo: EchoBeats,
  rush: NumberRush,
};

export const MiniGameHost: React.FC<Props> = ({ gameId, coins, onClose }) => {
  const [stage, setStage] = useState<'intro' | 'play' | 'result'>('intro');
  const [runKey, setRunKey] = useState(0);
  const [result, setResult] = useState<MiniGameResult | null>(null);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [doubled, setDoubled] = useState(false);
  const rewarded = useRef(false);

  // Naya game khulte hi intro dikhao
  useEffect(() => {
    if (gameId) {
      setStage('intro');
      setResult(null);
      setBest(getBest(gameId));
    }
  }, [gameId]);

  if (!gameId) return null;
  const info = MINI_GAMES.find((g) => g.id === gameId);
  if (!info) return null;
  const Game = GAME_COMPONENTS[gameId];

  const handleEnd = (r: MiniGameResult) => {
    if (r.coins > 0) walletStore.addCoins(r.coins);
    setNewBest(saveBest(gameId, r.score));
    setBest(getBest(gameId));
    setResult(r);
    setDoubled(false);
    rewarded.current = false;
    setStage('result');
    // Mission ki tarah har 3rd round ke baad interstitial (cooldown ke saath)
    adMobManager.handleGameEvent('game_over');
  };

  const start = () => {
    setRunKey((k) => k + 1);
    setStage('play');
  };

  const doubleCoins = () => {
    if (!result || result.coins <= 0 || rewarded.current) return;
    rewarded.current = true;
    adMobManager.requestRewardedAd('manual_preview', (granted) => {
      if (granted) {
        walletStore.addCoins(result.coins);
        setDoubled(true);
      } else {
        rewarded.current = false;
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-[45] overflow-y-auto text-white"
      style={{
        background: 'radial-gradient(120% 80% at 50% 0%, #1b2a5e 0%, #0a1022 55%, #060a16 100%)',
        paddingTop: 'calc(1rem + var(--banner-top, 0px))',
        paddingBottom: 'calc(1rem + var(--banner-bottom, 0px))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={info.name}
    >
      <div className="w-full max-w-md mx-auto px-4 flex flex-col gap-4 min-h-full">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 border border-white/10 active:scale-95"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-lg font-bold">{info.name}</h2>
          <span className="flex items-center gap-1.5 text-amber-300 font-mono font-semibold">
            <Coins className="w-4 h-4" />
            {coins}
          </span>
        </div>

        {stage === 'intro' && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-5 py-8">
            <h3 className="font-display text-3xl font-bold">{info.name}</h3>
            <p className="text-slate-300 leading-relaxed max-w-xs">{info.howTo}</p>
            <p className="text-sm text-slate-400">
              Best {info.scoreLabel.toLowerCase()}: <b className="text-white font-mono">{best}</b>
            </p>
            <button
              type="button"
              onClick={start}
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-sky-400 text-slate-950 font-bold text-lg active:scale-95"
            >
              <PlayCircle className="w-6 h-6" /> Start
            </button>
          </div>
        )}

        {stage === 'play' && (
          <div className="flex-1 flex flex-col justify-center py-2">
            <Game key={runKey} onEnd={handleEnd} />
          </div>
        )}

        {stage === 'result' && result && (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-8">
            <Trophy className="w-12 h-12 text-amber-300" />
            <h3 className="font-display text-3xl font-bold">{newBest ? 'New best!' : 'Game over'}</h3>
            <p className="text-slate-300">
              {info.scoreLabel}: <b className="text-white font-mono text-2xl">{result.score}</b>
            </p>
            <p className="text-sm text-slate-400">
              Best: <b className="text-white font-mono">{best}</b>
            </p>
            <p className="flex items-center gap-1.5 text-amber-300 font-mono font-semibold text-lg">
              <Coins className="w-5 h-5" />+{doubled ? result.coins * 2 : result.coins} coins
            </p>
            {result.coins > 0 && !doubled && (
              <button
                type="button"
                onClick={doubleCoins}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 text-slate-950 font-bold active:scale-95"
              >
                <Video className="w-5 h-5" /> Watch ad: double coins
              </button>
            )}
            <div className="flex gap-3 mt-1">
              <button
                type="button"
                onClick={start}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-sky-400 text-slate-950 font-bold active:scale-95"
              >
                <RotateCcw className="w-5 h-5" /> Play again
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-2xl bg-white/10 border border-white/15 font-semibold active:scale-95"
              >
                Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
