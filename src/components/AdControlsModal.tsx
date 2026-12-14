import React, { useState } from 'react';
import {
  Check,
  Copy,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  AdMobSnapshot,
  BannerPosition,
  InterstitialTriggerRule,
  adMobManager,
} from '../ads/AdMobManager';

interface AdControlsModalProps {
  open: boolean;
  onClose: () => void;
  adSnapshot: AdMobSnapshot;
}

export const AdControlsModal: React.FC<AdControlsModalProps> = ({
  open,
  onClose,
  adSnapshot,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const { config, stats, cooldownRemainingSeconds } = adSnapshot;

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(adMobManager.exportCapacitorConfigSnippet());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#040712]/85 flex items-center justify-center p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="AdMob Controls and Preview"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#0c142a] border border-white/15 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 bg-[#080e20]">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-sky-400" />
            <h2 className="font-display text-lg font-semibold text-white">
              AdMob Controls & Preview
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close AdMob Controls"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm">
          {/* Master & Test Mode toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#111b36] border border-white/10 cursor-pointer">
              <div>
                <div className="font-medium text-white">Enable AdMob</div>
                <div className="text-xs text-slate-400">
                  Master switch for all ad formats
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) =>
                  adMobManager.updateConfig((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-sky-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#111b36] border border-white/10 cursor-pointer">
              <div>
                <div className="font-medium text-white">Test Ad Mode</div>
                <div className="text-xs text-slate-400">
                  Uses Google official test unit IDs
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.testMode}
                onChange={(e) =>
                  adMobManager.updateConfig((prev) => ({
                    ...prev,
                    testMode: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-amber-400 cursor-pointer"
              />
            </label>
          </div>

          {/* Live Runtime Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#091022] border border-white/8">
              <div className="text-slate-400">Banner Views</div>
              <div className="mt-1 text-base font-semibold font-mono-tabular text-white">
                {stats.bannerImpressions}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#091022] border border-white/8">
              <div className="text-slate-400">Interstitials</div>
              <div className="mt-1 text-base font-semibold font-mono-tabular text-white">
                {stats.interstitialShown}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#091022] border border-white/8">
              <div className="text-slate-400">Rewarded Ads</div>
              <div className="mt-1 text-base font-semibold font-mono-tabular text-emerald-300">
                {stats.rewardedCompleted}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#091022] border border-white/8">
              <div className="text-slate-400">Cooldown Left</div>
              <div className="mt-1 text-base font-semibold font-mono-tabular text-amber-300">
                {cooldownRemainingSeconds}s
              </div>
            </div>
          </div>

          {/* Android App ID */}
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Android AdMob App ID (for Capacitor export)
            </label>
            <input
              type="text"
              value={config.androidAppId}
              onChange={(e) =>
                adMobManager.updateConfig((prev) => ({
                  ...prev,
                  androidAppId: e.target.value,
                }))
              }
              className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Banner Config */}
          <section className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-white">Banner Ad</h3>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.banner.enabled}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      banner: { ...prev.banner, enabled: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-sky-400"
                />
                <span>Show Banner</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs text-slate-400">
                  Production Banner Unit ID
                </label>
                <input
                  type="text"
                  value={config.banner.adUnitId}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      banner: { ...prev.banner, adUnitId: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Position</label>
                <select
                  value={config.banner.position}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      banner: {
                        ...prev.banner,
                        position: e.target.value as BannerPosition,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  <option value="bottom">Bottom</option>
                  <option value="top">Top</option>
                </select>
              </div>
            </div>
          </section>

          {/* Interstitial Config */}
          <section className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-white">
                Interstitial Rules
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => adMobManager.presentInterstitial('manual_preview')}
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/30 flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Test Interstitial</span>
                </button>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.interstitial.enabled}
                    onChange={(e) =>
                      adMobManager.updateConfig((prev) => ({
                        ...prev,
                        interstitial: {
                          ...prev.interstitial,
                          enabled: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 accent-sky-400"
                  />
                  <span>Enabled</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">Trigger Event</label>
                <select
                  value={config.interstitial.triggerOn}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      interstitial: {
                        ...prev.interstitial,
                        triggerOn: e.target.value as InterstitialTriggerRule,
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  <option value="game_over">Game Over</option>
                  <option value="level_clear">Level Clear</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-400">
                  Every N Events
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={config.interstitial.frequency}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      interstitial: {
                        ...prev.interstitial,
                        frequency: Math.max(1, Number(e.target.value) || 1),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-400">
                  Cooldown (sec)
                </label>
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={config.interstitial.cooldownSeconds}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      interstitial: {
                        ...prev.interstitial,
                        cooldownSeconds: Math.max(0, Number(e.target.value) || 0),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-slate-400">
                Production Interstitial Unit ID
              </label>
              <input
                type="text"
                value={config.interstitial.adUnitId}
                onChange={(e) =>
                  adMobManager.updateConfig((prev) => ({
                    ...prev,
                    interstitial: {
                      ...prev.interstitial,
                      adUnitId: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
              />
            </div>
          </section>

          {/* Rewarded Config */}
          <section className="space-y-3 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-semibold text-white">
                Rewarded Continue
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    adMobManager.requestRewardedAd('manual_preview', () => {})
                  }
                  className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>Test Rewarded</span>
                </button>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.rewarded.enabled}
                    onChange={(e) =>
                      adMobManager.updateConfig((prev) => ({
                        ...prev,
                        rewarded: { ...prev.rewarded, enabled: e.target.checked },
                      }))
                    }
                    className="w-4 h-4 accent-emerald-400"
                  />
                  <span>Enabled</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">
                  Lives Granted
                </label>
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={config.rewarded.rewardLives}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      rewarded: {
                        ...prev.rewarded,
                        rewardLives: Math.max(1, Number(e.target.value) || 1),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-400">
                  Max Continues / Run
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.rewarded.maxContinuesPerRun}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      rewarded: {
                        ...prev.rewarded,
                        maxContinuesPerRun: Math.max(1, Number(e.target.value) || 1),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs text-slate-400">
                  Preview Duration (s)
                </label>
                <input
                  type="number"
                  min={2}
                  max={15}
                  value={config.rewarded.previewDurationSeconds}
                  onChange={(e) =>
                    adMobManager.updateConfig((prev) => ({
                      ...prev,
                      rewarded: {
                        ...prev.rewarded,
                        previewDurationSeconds: Math.max(2, Number(e.target.value) || 5),
                      },
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-slate-400">
                Production Rewarded Unit ID
              </label>
              <input
                type="text"
                value={config.rewarded.adUnitId}
                onChange={(e) =>
                  adMobManager.updateConfig((prev) => ({
                    ...prev,
                    rewarded: { ...prev.rewarded, adUnitId: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-[#080e1f] border border-white/12 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-sky-400"
              />
            </div>
          </section>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-white/10 bg-[#080e20] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => adMobManager.resetToDefaults()}
            className="px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopySnippet}
              className="px-3.5 py-2 rounded-lg text-xs font-medium text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Copied Capacitor Config</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Capacitor Config</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-white hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
