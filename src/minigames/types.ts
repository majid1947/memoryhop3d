export type MiniGameId = 'mirror' | 'pairs' | 'odd' | 'echo' | 'rush';

export interface MiniGameResult {
  score: number;
  coins: number;
}

export interface MiniGameProps {
  onEnd: (r: MiniGameResult) => void;
}

export interface MiniGameInfo {
  id: MiniGameId;
  name: string;
  desc: string;
  howTo: string;
  scoreLabel: string;
}

export const MINI_GAMES: MiniGameInfo[] = [
  {
    id: 'mirror',
    name: 'Mirror Hop',
    desc: 'Repeat the path backwards',
    howTo: 'Watch the tiles light up, then tap them in REVERSE order. You have 3 lives.',
    scoreLabel: 'Rounds',
  },
  {
    id: 'pairs',
    name: 'Flip Pairs 3D',
    desc: 'Find the matching tiles',
    howTo: 'Flip two cards at a time and find all the pairs before the time runs out. Clearing a board gives bonus time.',
    scoreLabel: 'Pairs',
  },
  {
    id: 'odd',
    name: 'Odd Tile',
    desc: 'Spot the tile that changed',
    howTo: 'One tile has a slightly different color. Tap it! A wrong tap costs 3 seconds. You have 30 seconds.',
    scoreLabel: 'Found',
  },
  {
    id: 'echo',
    name: 'Echo Beats',
    desc: 'Remember the rhythm',
    howTo: 'Listen to the beats and repeat them in the same order. Each round adds one more beat.',
    scoreLabel: 'Rounds',
  },
  {
    id: 'rush',
    name: 'Number Rush',
    desc: 'Tap numbers in order, fast',
    howTo: 'Tap the numbers from 1 upwards as fast as you can. A wrong tap costs 1 second. You have 45 seconds.',
    scoreLabel: 'Taps',
  },
];

const KEY = 'memory_hop_mini_best_v1';

export function getBest(id: MiniGameId): number {
  try {
    const raw = localStorage.getItem(KEY);
    const m = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    return typeof m[id] === 'number' ? m[id] : 0;
  } catch {
    return 0;
  }
}

/** Naya best ho to save karta hai, true return karta hai. */
export function saveBest(id: MiniGameId, score: number): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    const m = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    if (score > (m[id] ?? 0)) {
      m[id] = score;
      localStorage.setItem(KEY, JSON.stringify(m));
      return true;
    }
  } catch {
    // ignore storage errors
  }
  return false;
}
