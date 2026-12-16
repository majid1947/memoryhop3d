import React from 'react';
import {
  ArrowRight,
  Camera,
  Coins,
  Heart,
  Home,
  Palette,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AdMobSnapshot } from '../ads/AdMobManager';
import { GameSnapshot } from '../game/types';
import { Capacitor } from '@capacitor/core';
import { BannerAdSlot } from './BannerAdSlot';

interface GameHudProps {
  game: GameSnapshot;
  adSnapshot: AdMobSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onResetCamera: () => void;
  viewLabel?: string;
  onTitleTap?: () => void;
  onOpenHome?: () => void;
  onStartGame: () => void;
  onNextMission: () => void;
  onReplaySequence: () => void;
  onWatchAdContinue: () => void;
  onOpenAdControls: () => void;
  coins: number;
  coinsEarned: number;
  onOpenShop: () => void;
  onOpenThemes: () => void;
  themeAlert: boolean;
}

export const GameHud: React.FC<GameHudProps> = ({
  game,
  adSnapshot,
  muted,
  onToggleMute,
  onResetCamera,
  viewLabel,
  onTitleTap,
  onOpenHome,
  onStartGame,
  onNextMission,
  onReplaySequence,
  onWatchAdContinue,
  onOpenAdControls,
  coins,
  coinsEarned,
  onOpenShop,
  onOpenThemes,
  themeAlert,
}) => {
  const isNative = Capacitor.isNativePlatform();
  const bannerTop =
    !isNative &&
    adSnapshot.bannerActive && adSnapshot.config.banner.position === 'top';
  const bannerBottom =
    !isNative &&
    adSnapshot.bannerActive && adSnapshot.config.banner.position === 'bottom';

  const replaysLeft = Math.max(0, game.maxReplaysPerLevel - game.replayCount);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Zone: Optional Top Banner + Clean HUD Bar */}
      <div
        className="flex flex-col gap-2 pt-3 px-3 sm:px-5"
        style={{ paddingTop: 'calc(0.75rem + var(--banner-top, 0px))' }}
      >
        {bannerTop && (
          <BannerAdSlot
            adSnapshot={adSnapshot}
            onOpenAdControls={onOpenAdControls}
          />
        )}

        <header className="w-full max-w-5xl mx-auto bg-[#0a1022]/90 border border-white/12 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 pointer-events-auto shadow-lg">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <span
              className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap select-none"
              onClick={onTitleTap}
            >
              Memory Hop 3D
            </span>
          </div>

          {/* Unboxed Tabular Stats */}
          <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm text-slate-300">
            <div>
              <span className="text-slate-400 mr-1.5">Level</span>
              <span className="font-mono-tabular font-semibold text-sky-300">
                {game.level}
              </span>
            </div>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <div>
              <span className="text-slate-400 mr-1.5">Score</span>
              <span className="font-mono-tabular font-semibold text-white">
                {game.score}
              </span>
            </div>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <div className="hidden sm:block">
              <span className="text-slate-400 mr-1.5">Best</span>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {game.highScore}
              </span>
            </div>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <div
              className="flex items-center gap-1"
              aria-label={`${game.lives} of ${game.maxLives} lives remaining`}
            >
              {Array.from({ length: game.maxLives }).map((_, i) => {
                const filled = i < game.lives;
                return (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition-colors ${
                      filled
                        ? 'text-rose-400 fill-rose-400'
                        : 'text-slate-600'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Utility Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenShop}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-300 bg-white/8 border border-amber-400/35 flex items-center gap-1.5 cursor-pointer"
              aria-label="Characters shop"
              title="Characters shop"
            >
              <Coins className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">{coins}</span>
            </button>
            <button
              type="button"
              onClick={onOpenThemes}
              className="relative p-2 rounded-lg text-sky-300 bg-white/8 border border-sky-400/35 cursor-pointer"
              aria-label="Themes"
              title="Themes"
            >
              <Palette className="w-4 h-4" />
              {themeAlert && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[#0a1022]" />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-sky-300" />
              )}
            </button>
            {onOpenHome && (
              <button
                type="button"
                onClick={onOpenHome}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Home"
                title="Home"
              >
                <Home className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onResetCamera}
              className="px-2 py-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-1"
              aria-label="Change camera view"
              title="Change camera view"
            >
              <Camera className="w-4 h-4" />
              <span className="text-[11px] font-medium">{viewLabel ?? 'Normal'}</span>
            </button>
            {!isNative && (
            <button
              type="button"
              onClick={onOpenAdControls}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/14 border border-white/10 flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
              <span>Ad Controls</span>
            </button>
            )}
          </div>
        </header>
      </div>

      {/* Center Overlay: Only visible on Idle or Game Over */}
      {game.phase === 'idle' && (
        <div className="flex items-center justify-center px-4 pointer-events-none">
          <div className="w-full max-w-md bg-[#0a1022]/94 border border-white/15 rounded-2xl p-7 text-center space-y-5 pointer-events-auto shadow-2xl">
            <div className="space-y-2">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white text-balance">
                Memory Hop 3D
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Watch the glowing platforms light up with musical notes, then hop
                across them in the exact same order.
              </p>
            </div>

            <div className="text-xs text-slate-400 flex flex-wrap items-center justify-center gap-2">
              <span>Click or tap tiles</span>
              <span aria-hidden="true">·</span>
              <span>WASD / Arrows + Space</span>
              <span aria-hidden="true">·</span>
              <span>Drag to orbit camera</span>
            </div>

            <button
              type="button"
              onClick={onStartGame}
              className="w-full py-3 px-6 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-bold text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Game</span>
            </button>

            <button
              type="button"
              onClick={onOpenShop}
              className="w-full py-2.5 px-5 rounded-xl bg-white/8 border border-amber-400/35 text-amber-300 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              <span>Characters</span>
            </button>

          </div>
        </div>
      )}

      {game.phase === 'level_clear' && (
        <div className="flex items-center justify-center px-4 pointer-events-none">
          <div
            className="w-full max-w-md bg-[#0a1022]/95 border border-white/15 rounded-2xl p-7 text-center space-y-5 pointer-events-auto shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Mission Complete"
          >
            <div className="space-y-2">
              <div className="mx-auto w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                <Trophy className="w-5 h-5" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Mission Complete!
              </h2>
              <p className="text-sm text-slate-300">
                Level {game.level} cleared · {game.sequenceLength}/
                {game.sequenceLength} hops
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10">
              <div>
                <div className="text-xs text-slate-400">Score</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-white">
                  {game.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Level Bonus</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-emerald-300">
                  +{game.lastLevelBonus}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Streak</div>
                <div className="mt-0.5 text-lg font-bold font-mono-tabular text-amber-300">
                  {game.streak}
                </div>
              </div>
            </div>

            <div className="text-sm font-semibold text-amber-300 flex items-center justify-center gap-1.5">
              <Coins className="w-4 h-4" />
              <span>+{coinsEarned} coins</span>
            </div>

            <div className="text-xs text-slate-300 flex items-center justify-center gap-2">
              <span>
                Lives: {game.lives}/{game.maxLives}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Next: Level {game.level + 1} ({game.nextGridCols}×
                {game.nextGridRows} = {game.nextGridCols * game.nextGridRows} blocks)
              </span>
            </div>

            <button
              type="button"
              onClick={onNextMission}
              className="w-full py-3 px-6 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-base transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next Mission</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {game.phase === 'game_over' && (
        <div className="flex items-center justify-center px-4 pointer-events-none">
          <div className="w-full max-w-md bg-[#0a1022]/95 border border-white/15 rounded-2xl p-7 text-center space-y-5 pointer-events-auto shadow-2xl">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                Game Over
              </h2>
              <p className="text-sm text-slate-300">
                Reached Level {game.level} on a {game.gridCols}×{game.gridRows} arena
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/10">
              <div>
                <div className="text-xs text-slate-400">Final Score</div>
                <div className="mt-0.5 text-2xl font-bold font-mono-tabular text-white">
                  {game.score}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Best Score</div>
                <div className="mt-0.5 text-2xl font-bold font-mono-tabular text-amber-300">
                  {game.highScore}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {adSnapshot.canOfferRewardedContinue && (
                <button
                  type="button"
                  onClick={onWatchAdContinue}
                  className="w-full py-3 px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Watch Ad for +{adSnapshot.config.rewarded.rewardLives} Life &
                    Continue
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onStartGame}
                className="w-full py-3 px-5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-display font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                className="w-full py-2.5 px-5 rounded-xl bg-white/8 border border-amber-400/35 text-amber-300 font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                <span>Characters</span>
              </button>

            </div>
          </div>
        </div>
      )}

      {/* Bottom Zone: Discreet Status Dock + Optional Bottom Banner */}
      <div
        className="flex flex-col gap-2.5 pb-3 px-3 sm:px-5"
        style={{ paddingBottom: 'calc(0.75rem + var(--banner-bottom, 0px))' }}
      >
        {game.phase !== 'idle' &&
          game.phase !== 'level_clear' &&
          game.phase !== 'game_over' && (
          <div className="w-full max-w-xl mx-auto bg-[#0a1022]/90 border border-white/12 rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 pointer-events-auto shadow-lg">
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-medium text-slate-100 line-clamp-2">
                {game.lastEventMessage}
              </div>
              <div className="text-[11px] text-slate-400 flex items-center gap-2 font-mono-tabular">
                <span>
                  Hops: {game.progressIndex}/{game.sequenceLength}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Blocks: {game.gridCols * game.gridRows}
                </span>
                {game.streak > 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300">Streak {game.streak}</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={game.phase !== 'playing' || replaysLeft <= 0}
              onClick={onReplaySequence}
              className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                game.phase === 'playing' && replaysLeft > 0
                  ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/35 cursor-pointer'
                  : 'bg-white/5 text-slate-500 border border-white/8 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Watch Again ({replaysLeft})</span>
            </button>
          </div>
        )}

        {bannerBottom && (
          <BannerAdSlot
            adSnapshot={adSnapshot}
            onOpenAdControls={onOpenAdControls}
          />
        )}
      </div>
    </div>
  );
};
