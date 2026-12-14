import React from 'react';
import { ExternalLink } from 'lucide-react';
import { AdMobSnapshot, adMobManager } from '../ads/AdMobManager';

interface BannerAdSlotProps {
  adSnapshot: AdMobSnapshot;
  onOpenAdControls: () => void;
}

export const BannerAdSlot: React.FC<BannerAdSlotProps> = ({
  adSnapshot,
  onOpenAdControls,
}) => {
  if (!adSnapshot.bannerActive) return null;

  const activeId = adSnapshot.config.testMode
    ? adSnapshot.config.banner.testAdUnitId
    : adSnapshot.config.banner.adUnitId;

  return (
    <div className="w-full flex justify-center px-3 pointer-events-auto">
      <div className="w-full max-w-[468px] h-[52px] bg-[#0a1022]/95 border border-white/12 rounded-lg px-3 flex items-center justify-between gap-3 shadow-lg">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300 border border-amber-400/35 bg-amber-500/10 px-1.5 py-0.5 rounded shrink-0">
            {adSnapshot.config.testMode ? 'Test Ad' : 'Ad'}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-100 truncate">
              AdMob Banner Slot (320×50)
            </div>
            <div className="text-[10px] font-mono-tabular text-slate-400 truncate">
              {activeId}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => adMobManager.recordBannerClick()}
            className="px-2.5 py-1.5 text-xs font-medium text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span>Open</span>
            <ExternalLink className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onOpenAdControls}
            className="px-2 py-1.5 text-[11px] text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
            title="Configure Banner Ad"
          >
            Config
          </button>
        </div>
      </div>
    </div>
  );
};
