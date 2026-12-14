// Character catalog: free robot + collectible animals bought with coins.
export interface AnimalPalette {
  body: number;
  belly: number; // belly / snout / muzzle
  feet: number;
  accent: number; // ears, inner ears, nose, patches
  cheek: number; // blush (flashes red on a mistake)
}

export type CharacterKind = 'robot' | 'frog' | 'cat' | 'dog' | 'elephant' | 'panda';

export interface CharacterDef {
  id: string;
  name: string;
  price: number; // 0 = free
  kind: CharacterKind;
  palette?: AnimalPalette;
  swatch: { body: string; belly: string; accent: string }; // shop icon colors
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'robot',
    name: 'Hop Bot',
    price: 0,
    kind: 'robot',
    swatch: { body: '#f8fafc', belly: '#38bdf8', accent: '#38bdf8' },
  },
  {
    id: 'frog',
    name: 'Frog',
    price: 100,
    kind: 'frog',
    palette: { body: 0x4ade80, belly: 0xdcfce7, feet: 0x22c55e, accent: 0x16a34a, cheek: 0xfda4af },
    swatch: { body: '#4ade80', belly: '#dcfce7', accent: '#16a34a' },
  },
  {
    id: 'cat',
    name: 'Cat',
    price: 200,
    kind: 'cat',
    palette: { body: 0xfb923c, belly: 0xffedd5, feet: 0xf97316, accent: 0xfda4af, cheek: 0xfda4af },
    swatch: { body: '#fb923c', belly: '#ffedd5', accent: '#fda4af' },
  },
  {
    id: 'dog',
    name: 'Dog',
    price: 350,
    kind: 'dog',
    palette: { body: 0xc08457, belly: 0xfde7c8, feet: 0x8b5a2b, accent: 0x6b3f1d, cheek: 0xfda4af },
    swatch: { body: '#c08457', belly: '#fde7c8', accent: '#6b3f1d' },
  },
  {
    id: 'elephant',
    name: 'Elephant',
    price: 500,
    kind: 'elephant',
    palette: { body: 0x94a3b8, belly: 0xcbd5e1, feet: 0x64748b, accent: 0xfbcfe8, cheek: 0xfda4af },
    swatch: { body: '#94a3b8', belly: '#cbd5e1', accent: '#fbcfe8' },
  },
  {
    id: 'panda',
    name: 'Panda',
    price: 800,
    kind: 'panda',
    palette: { body: 0xf8fafc, belly: 0xffffff, feet: 0x111827, accent: 0x111827, cheek: 0xfda4af },
    swatch: { body: '#f8fafc', belly: '#ffffff', accent: '#111827' },
  },
];

export const DEFAULT_CHARACTER_ID = 'robot';

export function getCharacter(id: string): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

/** Coins earned for clearing a mission: grows with the level. */
export function coinsForLevel(level: number): number {
  return 10 + 10 * level;
}
