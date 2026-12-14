import React, { useEffect, useState } from 'react';
import { Award, ShieldAlert, X } from 'lucide-react';
import { ActiveAdPresentation, adMobManager } from '../ads/AdMobManager';

interface AdOverlayProps {
  activeAd: ActiveAdPresentation | null;
}

export const AdOverlay: React.FC<AdOverlayProps> = ({ activeAd }) => {
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!activeAd) return;
    setSecondsLeft(activeAd.durationSeconds);

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [activeAd]);

  if (!activeAd) return null;

  const isRewarded = activeAd.format === 'rewarded';
  const canComplete = secondsLeft === 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#040712]/95 flex items-center justify-center p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={isRewarded ? 'Rewarded Ad Preview' : 'Interstitial Ad Preview'}
    >
      <div className="w-full max-w-md bg-[#0d152d] border border-white/15 rounded-2xl overflow-hidden shadow-2xl">
        {/* Top Ad Header */}
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-[#080e20]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 rounded shrink-0">
              {activeAd.isTestAd ? 'AdMob Test Ad' : 'AdMob Live Unit'}
            </span>
            <span className="text-xs text-slate-400 truncate">
              {isRewarded ? 'Rewarded Video' : 'Interstitial'}
            </span>
          </div>

          <div className="text-xs font-mono-tabular text-slate-300 shrink-0">
            {canComplete ? 'Ready' : `${secondsLeft}s`}
          </div>
        </div>

        {/* Simulated Ad Creative Canvas */}
        <div className="p-6 space-y-5">
          <div className="rounded-xl border border-sky-400/20 bg-gradient-to-br from-sky-950/70 via-indigo-950/70 to-slate-900 p-6 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-xl bg-sky-500/20 border border-sky-400/35 flex items-center justify-center text-sky-300">
              {isRewarded ? (
                <Award className="w-6 h-6" />
              ) : (
                <ShieldAlert className="w-6 h-6" />
              )}
            </div>
            <h3 className="font-display text-xl font-semibold text-white">
              {isRewarded
                ? `Rewarded Continue (${activeAd.rewardLabel ?? '+1 Life'})`
                : 'Interstitial Break'}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isRewarded
                ? 'Simulated AdMob Rewarded Video. Complete the countdown to earn your extra life, or close early to test skipped-reward handling.'
                : 'Simulated AdMob Interstitial triggered by your frequency & cooldown rules (or manual preview).'}
            </p>
          </div>

          {/* Metadata breakdown */}
          <div className="text-xs text-slate-400 space-y-1.5 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-2">
              <span>Ad Unit ID</span>
              <span className="font-mono-tabular text-slate-200 truncate max-w-[240px]">
                {activeAd.adUnitId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Trigger Source</span>
              <span className="text-slate-200">
                {activeAd.source === 'auto_rule'
                  ? 'Frequency / Cooldown Rule'
                  : activeAd.source === 'rewarded_continue'
                    ? 'Game Over Continue'
                    : 'Manual Preview'}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {isRewarded ? (
              <>
                <button
                  type="button"
                  disabled={!canComplete}
                  onClick={() => adMobManager.completeActiveAd(true)}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                    canComplete
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {canComplete
                    ? `Claim ${activeAd.rewardLabel ?? 'Reward'}`
                    : `Reward in ${secondsLeft}s`}
                </button>
                <button
                  type="button"
                  onClick={() => adMobManager.completeActiveAd(false)}
                  className="py-2.5 px-4 rounded-xl text-sm font-medium bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span>Skip (No Reward)</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!canComplete}
                onClick={() => adMobManager.completeActiveAd(false)}
                className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  canComplete
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                {canComplete ? 'Close Interstitial' : `Wait ${secondsLeft}s`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
