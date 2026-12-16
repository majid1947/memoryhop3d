import React from 'react';
import {
  Coins,
  FlipHorizontal,
  Globe,
  Hash,
  LayoutGrid,
  Music,
  Play,
  Search,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MiniGameId } from '../minigames/types';

interface HomeDashboardProps {
  open: boolean;
  coins: number;
  highScore: number;
  charactersOwned: number;
  charactersTotal: number;
  muted: boolean;
  canContinue: boolean;
  onPlay: () => void;
  onOpenCharacters: () => void;
  onOpenWorlds: () => void;
  onOpenGame: (id: MiniGameId) => void;
  onToggleMute: () => void;
}

const MORE_GAMES: Array<{ id: MiniGameId; name: string; desc: string; icon: typeof Hash; color: string }> = [
  { id: 'mirror', name: 'Mirror Hop', desc: 'Repeat the path backwards', icon: FlipHorizontal, color: 'from-fuchsia-500/30 to-purple-600/20' },
  { id: 'pairs', name: 'Flip Pairs 3D', desc: 'Find the matching tiles', icon: LayoutGrid, color: 'from-emerald-500/30 to-teal-600/20' },
  { id: 'odd', name: 'Odd Tile', desc: 'Spot the tile that changed', icon: Search, color: 'from-amber-500/30 to-orange-600/20' },
  { id: 'echo', name: 'Echo Beats', desc: 'Remember the rhythm', icon: Music, color: 'from-sky-500/30 to-indigo-600/20' },
  { id: 'rush', name: 'Number Rush', desc: 'Tap numbers in order, fast', icon: Hash, color: 'from-rose-500/30 to-red-600/20' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  open,
  coins,
  highScore,
  charactersOwned,
  charactersTotal,
  muted,
  canContinue,
  onPlay,
  onOpenCharacters,
  onOpenWorlds,
  onOpenGame,
  onToggleMute,
}) => {
  if (!open) return null;
  const base = import.meta.env.BASE_URL;

  return (
    <div
      className="fixed inset-0 z-[35] overflow-y-auto text-white"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, #1d2b66 0%, #0b1230 55%, #060a17 100%)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + var(--banner-bottom, 0px))',
      }}
    >
      <div className="w-full max-w-md mx-auto px-4 py-5 space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-sky-300/80">Game Hub</p>
            <h1 className="font-display text-2xl font-bold tracking-tight">Welcome back!</h1>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-400/10 border border-amber-300/40 text-amber-200 font-mono text-sm">
              <Coins className="w-4 h-4" />
              {coins}
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-slate-300" /> : <Volume2 className="w-4 h-4 text-sky-300" />}
            </button>
          </div>
        </div>

        {/* Hero card */}
        <div className="relative overflow-hidden rounded-3xl border border-white/15 shadow-2xl">
          <img
            src={`${base}cover.webp`}
            alt="Memory Hop 3D"
            className="w-full aspect-[4/3] object-cover"
            draggable={false}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060a17] via-[#060a17]/30 to-transparent" />
          <div className="absolute left-0 right-0 bottom-0 p-4 space-y-3">
            <p className="text-sm text-slate-200">
              Watch the glowing tiles, remember the order and hop in the same sequence.
            </p>
            <button
              type="button"
              onClick={onPlay}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-sky-400 to-violet-500 text-[#060a17] font-bold text-lg shadow-lg shadow-sky-500/30 active:scale-[0.98] transition-transform"
            >
              <Play className="w-5 h-5 fill-current" />
              {canContinue ? 'Continue' : 'Play'}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Trophy className="w-5 h-5 mx-auto text-amber-300" />
            <p className="mt-1 font-mono text-lg">{highScore}</p>
            <p className="text-[11px] text-slate-400">Best score</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Coins className="w-5 h-5 mx-auto text-amber-300" />
            <p className="mt-1 font-mono text-lg">{coins}</p>
            <p className="text-[11px] text-slate-400">Coins</p>
          </div>
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3 text-center">
            <Users className="w-5 h-5 mx-auto text-sky-300" />
            <p className="mt-1 font-mono text-lg">
              {charactersOwned}/{charactersTotal}
            </p>
            <p className="text-[11px] text-slate-400">Characters</p>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenCharacters}
            className="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-3.5 text-left active:scale-[0.98] transition-transform"
          >
            <span className="w-10 h-10 rounded-xl bg-sky-400/15 flex items-center justify-center">
              <Users className="w-5 h-5 text-sky-300" />
            </span>
            <span>
              <span className="block font-semibold">Characters</span>
              <span className="block text-[11px] text-slate-400">Pick your hopper</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenWorlds}
            className="flex items-center gap-3 rounded-2xl bg-white/5 border border-white/10 p-3.5 text-left active:scale-[0.98] transition-transform"
          >
            <span className="w-10 h-10 rounded-xl bg-violet-400/15 flex items-center justify-center">
              <Globe className="w-5 h-5 text-violet-300" />
            </span>
            <span>
              <span className="block font-semibold">Worlds</span>
              <span className="block text-[11px] text-slate-400">Space, ocean and more</span>
            </span>
          </button>
        </div>

        {/* More games */}
        <div>
          <h2 className="font-display text-lg font-semibold mb-2">More games</h2>
          <div className="grid grid-cols-2 gap-3">
            {MORE_GAMES.map((g) => {
              const Icon = g.icon;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onOpenGame(g.id)}
                  className={`relative text-left rounded-2xl border border-white/10 bg-gradient-to-br ${g.color} p-3 active:scale-[0.97] transition-transform`}
                >
                  <Icon className="w-6 h-6 text-white/90" />
                  <p className="mt-2 font-semibold text-sm">{g.name}</p>
                  <p className="text-[11px] text-slate-300/80 leading-snug">{g.desc}</p>
                  <span className="absolute top-2 right-2 flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-black/40 text-slate-100">
                    <Play className="w-3 h-3" /> Play
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 pb-2">
          <a href={`${base}privacy.html`} target="_blank" rel="noopener" className="underline">
            Privacy Policy
          </a>
          {'  ·  '}Version 1.2
        </p>
      </div>
    </div>
  );
};
