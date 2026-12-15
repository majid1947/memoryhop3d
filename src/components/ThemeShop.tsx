import React from 'react';
import { Check, Coins, Lock, X } from 'lucide-react';
import { WORLD_THEMES } from '../game/worldThemes';
import { WalletState } from '../game/wallet';

interface ThemeShopProps {
  open: boolean;
  wallet: WalletState;
  onClose: () => void;
  onBuy: (id: string) => void;
  onSelect: (id: string) => void;
}

// Har theme ka chhota sa preview (SVG)
const ThemePreview: React.FC<{ id: string }> = ({ id }) => {
  const frame = { width: '100%', height: 72, borderRadius: 10, display: 'block' } as const;
  switch (id) {
    case 'space':
      return (
        <svg viewBox="0 0 120 72" style={frame} aria-hidden="true">
          <rect width="120" height="72" fill="#050716" />
          <rect width="120" height="72" fill="url(#sp)" />
          <defs>
            <radialGradient id="sp" cx="0.8" cy="0.9" r="0.9">
              <stop offset="0" stopColor="#3a1f7a" stopOpacity="0.8" />
              <stop offset="1" stopColor="#050716" stopOpacity="0" />
            </radialGradient>
          </defs>
          {[[10, 12], [34, 8], [58, 20], [96, 10], [108, 40], [20, 50], [70, 58], [48, 44]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.4 : 0.9} fill="#fff" />
          ))}
          <circle cx="32" cy="34" r="15" fill="#d9dbe3" />
          <circle cx="26" cy="30" r="3.4" fill="#aeb2c2" />
          <circle cx="38" cy="40" r="2.6" fill="#aeb2c2" />
          <circle cx="35" cy="27" r="1.8" fill="#aeb2c2" />
          <g transform="translate(84 38) rotate(-18)">
            <rect x="-5" y="-4" width="10" height="8" rx="1" fill="#d6a23a" />
            <rect x="-22" y="-2.5" width="15" height="5" fill="#2f5fe0" />
            <rect x="7" y="-2.5" width="15" height="5" fill="#2f5fe0" />
            <circle cx="0" cy="-7" r="2" fill="#dde3ea" />
          </g>
        </svg>
      );
    case 'ocean':
      return (
        <svg viewBox="0 0 120 72" style={frame} aria-hidden="true">
          <defs>
            <linearGradient id="oc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#38bdd0" />
              <stop offset="1" stopColor="#04283f" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#oc)" />
          <path d="M0 18 Q15 10 30 18 T60 18 T90 18 T120 18 V0 H0Z" fill="#8be9ff" opacity="0.35" />
          <g transform="translate(34 40)">
            <ellipse cx="0" cy="0" rx="13" ry="7" fill="#ff8a3d" />
            <polygon points="-11,0 -22,-7 -22,7" fill="#ffb067" />
            <circle cx="7" cy="-1.5" r="1.8" fill="#0b1020" />
          </g>
          <g transform="translate(86 54) scale(0.75)">
            <ellipse cx="0" cy="0" rx="13" ry="7" fill="#f472b6" />
            <polygon points="-11,0 -22,-7 -22,7" fill="#fbb6d6" />
            <circle cx="7" cy="-1.5" r="1.8" fill="#0b1020" />
          </g>
          {[[58, 30, 2], [62, 22, 1.4], [100, 34, 1.8], [18, 60, 1.4]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#e0faff" strokeWidth="0.9" />
          ))}
        </svg>
      );
    case 'airport':
      return (
        <svg viewBox="0 0 120 72" style={frame} aria-hidden="true">
          <defs>
            <linearGradient id="ap" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1a2f6b" />
              <stop offset="0.7" stopColor="#f8c079" />
              <stop offset="1" stopColor="#f8c079" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#ap)" />
          <rect y="50" width="120" height="22" fill="#4d7a50" />
          <polygon points="0,72 120,72 100,52 20,52" fill="#2b2f3a" />
          <line x1="60" y1="70" x2="60" y2="54" stroke="#f1f5f9" strokeWidth="1.4" strokeDasharray="4 3" />
          <rect x="94" y="34" width="14" height="18" fill="#c9d3e0" />
          <rect x="99" y="26" width="4" height="10" fill="#d1d5db" />
          <g transform="translate(46 22) rotate(-14)">
            <ellipse cx="0" cy="0" rx="17" ry="3.8" fill="#f8fafc" />
            <polygon points="-3,0 -10,-11 -6,-11 4,0" fill="#e2e8f0" />
            <polygon points="-3,0 -10,9 -6,9 4,0" fill="#cbd5e1" />
            <polygon points="-15,0 -19,-7 -16,-7 -11,0" fill="#16a34a" />
          </g>
          <circle cx="16" cy="30" r="5" fill="#fff2c2" opacity="0.9" />
        </svg>
      );
    case 'desert':
      return (
        <svg viewBox="0 0 120 72" style={frame} aria-hidden="true">
          <defs>
            <linearGradient id="ds" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a4d9b" />
              <stop offset="0.65" stopColor="#f7cf94" />
              <stop offset="1" stopColor="#f7cf94" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#ds)" />
          <circle cx="24" cy="30" r="9" fill="#ffe9a8" />
          <polygon points="70,48 90,22 110,48" fill="#d8a64a" />
          <polygon points="90,22 110,48 98,48" fill="#b8862f" />
          <path d="M0 54 Q25 40 50 52 T120 50 V72 H0Z" fill="#e0b25c" />
          <path d="M0 62 Q30 52 60 62 T120 60 V72 H0Z" fill="#c9923f" />
          <g transform="translate(40 56)" stroke="#3f8f4a" strokeWidth="3" strokeLinecap="round" fill="none">
            <line x1="0" y1="0" x2="0" y2="-14" />
            <polyline points="0,-6 -5,-6 -5,-11" />
            <polyline points="0,-8 5,-8 5,-12" />
          </g>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 72" style={frame} aria-hidden="true">
          <defs>
            <linearGradient id="cl" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#070b1a" />
              <stop offset="1" stopColor="#1b3b6f" />
            </linearGradient>
          </defs>
          <rect width="120" height="72" fill="url(#cl)" />
          {[[18, 38, '#38bdf8'], [48, 38, '#a78bfa'], [78, 38, '#22d3ee'], [33, 54, '#f472b6'], [63, 54, '#fbbf24'], [93, 54, '#34d399']].map(
            ([x, y, c], i) => (
              <rect key={i} x={Number(x) - 11} y={Number(y) - 6} width="22" height="12" rx="3" fill={String(c)} opacity="0.9" />
            )
          )}
          {[[12, 10], [44, 14], [80, 8], [104, 22]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1" fill="#e0f2fe" />
          ))}
        </svg>
      );
  }
};

export const ThemeShop: React.FC<ThemeShopProps> = ({ open, wallet, onClose, onBuy, onSelect }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040712]/95 px-4"
      style={{
        paddingTop: 'calc(1rem + var(--banner-top, 0px))',
        paddingBottom: 'calc(1rem + var(--banner-bottom, 0px))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Themes"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-[#0a1022] border border-white/15 rounded-2xl p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold text-white">Themes</h2>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-amber-300 font-mono-tabular font-semibold">
              <Coins className="w-4 h-4" />
              <span>{wallet.coins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 bg-white/8 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        <p className="text-xs text-slate-400 mb-3">
          Zyada missions jeetein, coins kamayein aur nayi dunya unlock karein.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {WORLD_THEMES.map((th) => {
            const owned = wallet.ownedThemes.includes(th.id);
            const selected = wallet.selectedTheme === th.id;
            const canAfford = wallet.coins >= th.price;
            return (
              <div
                key={th.id}
                className={`rounded-xl p-2.5 flex flex-col gap-2 border ${
                  selected ? 'border-emerald-400/50 bg-emerald-500/15' : 'border-white/10 bg-white/5'
                }`}
              >
                <ThemePreview id={th.id} />
                <div>
                  <div className="text-sm font-semibold text-white leading-tight">{th.name}</div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{th.tagline}</div>
                </div>
                {owned ? (
                  <button
                    type="button"
                    disabled={selected}
                    onClick={() => onSelect(th.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      selected ? 'bg-emerald-400 text-slate-950' : 'bg-sky-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    {selected ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{selected ? 'Selected' : 'Use'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(th.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-white/5 text-slate-500 border border-white/10'
                    }`}
                  >
                    {canAfford ? <Coins className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{canAfford ? `${th.price} mein lein` : `${th.price - wallet.coins} coins aur`}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
