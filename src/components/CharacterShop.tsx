import React from 'react';
import { Bot, Check, Coins, Lock, X } from 'lucide-react';
import { CHARACTERS, CharacterDef } from '../game/characters';
import { WalletState } from '../game/wallet';

interface CharacterShopProps {
  open: boolean;
  wallet: WalletState;
  onClose: () => void;
  onBuy: (id: string) => void;
  onSelect: (id: string) => void;
}

const CharacterIcon: React.FC<{ def: CharacterDef }> = ({ def }) => {
  const { body, belly, accent } = def.swatch;
  const eyes = (
    <>
      <circle cx="17" cy="22" r="3.2" fill="#ffffff" />
      <circle cx="31" cy="22" r="3.2" fill="#ffffff" />
      <circle cx="17.5" cy="22.5" r="1.7" fill="#111827" />
      <circle cx="30.5" cy="22.5" r="1.7" fill="#111827" />
    </>
  );
  let art: React.ReactNode;
  switch (def.kind) {
    case 'robot':
      return <Bot className="w-10 h-10 text-sky-300" />;
    case 'frog':
      art = (
        <>
          <ellipse cx="24" cy="30" rx="17" ry="13" fill={body} />
          <ellipse cx="24" cy="34" rx="10" ry="7" fill={belly} />
          <circle cx="15" cy="17" r="7" fill="#ffffff" />
          <circle cx="33" cy="17" r="7" fill="#ffffff" />
          <circle cx="16" cy="18" r="3.2" fill="#111827" />
          <circle cx="32" cy="18" r="3.2" fill="#111827" />
          <path d="M17 31 Q24 37 31 31" stroke="#7f1d1d" strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'cat':
      art = (
        <>
          <polygon points="8,18 12,4 21,13" fill={body} />
          <polygon points="40,18 36,4 27,13" fill={body} />
          <polygon points="11,15 13,8 18,13" fill={accent} />
          <polygon points="37,15 35,8 30,13" fill={accent} />
          <circle cx="24" cy="27" r="17" fill={body} />
          <ellipse cx="24" cy="33" rx="9" ry="6" fill={belly} />
          {eyes}
          <circle cx="24" cy="29" r="1.8" fill={accent} />
        </>
      );
      break;
    case 'dog':
      art = (
        <>
          <ellipse cx="7" cy="26" rx="5" ry="11" fill={accent} />
          <ellipse cx="41" cy="26" rx="5" ry="11" fill={accent} />
          <circle cx="24" cy="25" r="17" fill={body} />
          <ellipse cx="24" cy="32" rx="9" ry="7" fill={belly} />
          {eyes}
          <ellipse cx="24" cy="29" rx="3" ry="2.2" fill="#111827" />
        </>
      );
      break;
    case 'elephant':
      art = (
        <>
          <ellipse cx="7" cy="24" rx="7" ry="12" fill={body} />
          <ellipse cx="41" cy="24" rx="7" ry="12" fill={body} />
          <ellipse cx="8" cy="24" rx="4" ry="8" fill={accent} />
          <ellipse cx="40" cy="24" rx="4" ry="8" fill={accent} />
          <circle cx="24" cy="24" r="16" fill={body} />
          {eyes}
          <path d="M24 28 Q24 40 28 42" stroke={body} strokeWidth="7" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    default:
      art = (
        <>
          <circle cx="10" cy="11" r="6" fill={accent} />
          <circle cx="38" cy="11" r="6" fill={accent} />
          <circle cx="24" cy="26" r="17" fill={body} stroke="#cbd5e1" strokeWidth="1" />
          <ellipse cx="16" cy="23" rx="4.5" ry="6" fill={accent} />
          <ellipse cx="32" cy="23" rx="4.5" ry="6" fill={accent} />
          <circle cx="16.5" cy="23" r="1.8" fill="#ffffff" />
          <circle cx="31.5" cy="23" r="1.8" fill="#ffffff" />
          <ellipse cx="24" cy="31" rx="2.5" ry="1.8" fill="#111827" />
        </>
      );
  }
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      {art}
    </svg>
  );
};

export const CharacterShop: React.FC<CharacterShopProps> = ({
  open,
  wallet,
  onClose,
  onBuy,
  onSelect,
}) => {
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
      aria-label="Character shop"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto bg-[#0a1022] border border-white/15 rounded-2xl p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-bold text-white">Characters</h2>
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
          Missions jeet kar coins kamayein aur naye characters kharidein.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {CHARACTERS.map((c) => {
            const owned = wallet.owned.includes(c.id);
            const selected = wallet.selected === c.id;
            const canAfford = wallet.coins >= c.price;
            return (
              <div
                key={c.id}
                className={`rounded-xl p-3 flex flex-col items-center gap-2 border ${
                  selected
                    ? 'border-emerald-400/50 bg-emerald-500/15'
                    : 'border-white/10 bg-white/5'
                }`}
              >
                <CharacterIcon def={c} />
                <div className="text-sm font-semibold text-white text-center">{c.name}</div>
                {owned ? (
                  <button
                    type="button"
                    disabled={selected}
                    onClick={() => onSelect(c.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      selected
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-sky-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    {selected ? <Check className="w-3.5 h-3.5" /> : null}
                    <span>{selected ? 'Selected' : 'Use'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(c.id)}
                    className={`w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-white/5 text-slate-500 border border-white/10'
                    }`}
                  >
                    {canAfford ? <Coins className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>{c.price}</span>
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
