import { CHARACTERS, DEFAULT_CHARACTER_ID, getCharacter } from './characters';
import { DEFAULT_WORLD_ID, WORLD_THEMES, getWorldTheme } from './worldThemes';

const STORAGE_KEY = 'memory_hop_wallet_v1';

export interface WalletState {
  coins: number;
  owned: string[];
  selected: string;
  lastEarned: number;
  ownedThemes: string[];
  selectedTheme: string;
}

type Listener = (state: WalletState) => void;

class Wallet {
  private state: WalletState = {
    coins: 0,
    owned: [DEFAULT_CHARACTER_ID],
    selected: DEFAULT_CHARACTER_ID,
    lastEarned: 0,
    ownedThemes: [DEFAULT_WORLD_ID],
    selectedTheme: DEFAULT_WORLD_ID,
  };
  private listeners = new Set<Listener>();

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<WalletState>;
        const known = new Set(CHARACTERS.map((c) => c.id));
        const owned = Array.isArray(p.owned) ? p.owned.filter((id) => known.has(id)) : [];
        if (!owned.includes(DEFAULT_CHARACTER_ID)) owned.unshift(DEFAULT_CHARACTER_ID);

        const knownThemes = new Set(WORLD_THEMES.map((t) => t.id));
        const ownedThemes = Array.isArray(p.ownedThemes)
          ? p.ownedThemes.filter((id) => knownThemes.has(id))
          : [];
        if (!ownedThemes.includes(DEFAULT_WORLD_ID)) ownedThemes.unshift(DEFAULT_WORLD_ID);

        this.state = {
          coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : 0,
          owned,
          selected: owned.includes(p.selected ?? '') ? (p.selected as string) : DEFAULT_CHARACTER_ID,
          lastEarned: 0,
          ownedThemes,
          selectedTheme: ownedThemes.includes(p.selectedTheme ?? '')
            ? (p.selectedTheme as string)
            : DEFAULT_WORLD_ID,
        };
      }
    } catch {
      // ignore broken storage
    }
  }

  public getState(): WalletState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public addCoins(amount: number): void {
    if (amount <= 0) return;
    this.update({ coins: this.state.coins + amount, lastEarned: amount });
  }

  /** Returns true when the purchase succeeded. */
  public buy(id: string): boolean {
    const c = getCharacter(id);
    if (this.state.owned.includes(c.id)) return false;
    if (this.state.coins < c.price) return false;
    this.update({
      coins: this.state.coins - c.price,
      owned: [...this.state.owned, c.id],
      selected: c.id,
    });
    return true;
  }

  public select(id: string): boolean {
    if (!this.state.owned.includes(id)) return false;
    this.update({ selected: id });
    return true;
  }

  /** Theme kharidna. Kharidte hi wo theme lag jati hai. */
  public buyTheme(id: string): boolean {
    const t = getWorldTheme(id);
    if (this.state.ownedThemes.includes(t.id)) return false;
    if (this.state.coins < t.price) return false;
    this.update({
      coins: this.state.coins - t.price,
      ownedThemes: [...this.state.ownedThemes, t.id],
      selectedTheme: t.id,
    });
    return true;
  }

  public selectTheme(id: string): boolean {
    if (!this.state.ownedThemes.includes(id)) return false;
    this.update({ selectedTheme: id });
    return true;
  }

  private update(patch: Partial<WalletState>): void {
    this.state = { ...this.state, ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore storage failure
    }
    this.listeners.forEach((l) => l(this.state));
  }
}

export const wallet = new Wallet();
