import React, { useEffect, useState } from 'react';
import { X, Copy } from 'lucide-react';
import { adDebug } from '../ads/adDebug';
import { adMobManager } from '../ads/AdMobManager';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const AdDebugPanel: React.FC<Props> = ({ open, onClose }) => {
  const [, setTick] = useState(0);
  useEffect(() => adDebug.subscribe(() => setTick((n) => n + 1)), []);
  if (!open) return null;

  const cfg = adMobManager.getConfig();
  const lines = adDebug.getLines();
  const text = [
    `Test mode: ${cfg.testMode}`,
    `Banner unit: ${adMobManager.getActiveAdUnitId('banner')}`,
    `Interstitial unit: ${adMobManager.getActiveAdUnitId('interstitial')}`,
    `Rewarded unit: ${adMobManager.getActiveAdUnitId('rewarded')}`,
    '',
    ...lines,
  ].join('\n');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md max-h-[85vh] flex flex-col bg-[#0a1022] border border-white/15 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-display text-lg font-semibold text-white">Ads status</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <pre className="flex-1 overflow-auto text-[11px] leading-snug text-slate-200 bg-black/30 rounded-lg p-2 whitespace-pre-wrap break-all">
          {text}
        </pre>
        <button
          type="button"
          onClick={() => void navigator.clipboard?.writeText(text)}
          className="mt-3 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-sky-500/20 border border-sky-400/40 text-sky-200 text-sm font-medium"
        >
          <Copy className="w-4 h-4" /> Copy log
        </button>
      </div>
    </div>
  );
};
