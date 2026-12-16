// World themes: coins se unlock hone wale poore-scene themes.
// 'classic' free hai (purana Neon look, har mission par rang badalta hai).

export interface ThemeLook {
  name: string;
  fog: number;
  sky: [number, number, number, number]; // top, mid, horizon, bottom
  star: number;
  rings: [number, number, number];
  pillarHue: number;
  tiles: number[];
}

export interface WorldThemeDef {
  id: string;
  name: string;
  tagline: string;
  price: number; // 0 = free
  look?: ThemeLook; // undefined = classic (level-wise colors)
  hemiSky: number;
  hemiGround: number;
  rim: number;
  key: number;
  showStars: boolean;
  showRings: boolean;
  showPillars: boolean;
  swatch: [string, string, string]; // card preview colors
  fogDensity?: number; // default 0.017; kam = door ki cheezein saaf dikhti hain
}

export const WORLD_THEMES: WorldThemeDef[] = [
  {
    id: 'classic',
    name: 'Neon Night',
    tagline: 'The original look, with new colors every mission',
    price: 0,
    hemiSky: 0x93c5fd,
    hemiGround: 0x1e1b4b,
    rim: 0x38bdf8,
    key: 0xfff1e0,
    showStars: true,
    showRings: true,
    showPillars: true,
    swatch: ['#0b122b', '#38bdf8', '#a78bfa'],
  },
  {
    id: 'space',
    name: 'Space Orbit',
    tagline: 'Satellites, a glowing moon and distant planets',
    price: 250,
    look: {
      name: 'Space Orbit',
      fog: 0x05060f,
      sky: [0x02030a, 0x0b0f2e, 0x2a1a5e, 0x03040c],
      star: 0xffffff,
      rings: [0x818cf8, 0x38bdf8, 0xc084fc],
      pillarHue: 0.7,
      tiles: [0x818cf8, 0x38bdf8, 0xc084fc, 0x22d3ee, 0xf472b6, 0xfde047, 0x60a5fa, 0xa5b4fc],
    },
    hemiSky: 0x7c8cf0,
    hemiGround: 0x140d32,
    rim: 0xa78bfa,
    key: 0xf1f5ff,
    showStars: true,
    showRings: true,
    showPillars: false,
    swatch: ['#02030a', '#2a1a5e', '#e2e8f0'],
  },
  {
    id: 'ocean',
    name: 'Ocean Deep',
    tagline: 'Flowing water and swimming fish',
    price: 500,
    look: {
      name: 'Ocean Deep',
      fog: 0x0a4a63,
      sky: [0x04283f, 0x0a6585, 0x38bdd0, 0x04283f],
      star: 0xcffafe,
      rings: [0x22d3ee, 0x38bdf8, 0x5eead4],
      pillarHue: 0.5,
      tiles: [0x22d3ee, 0x2dd4bf, 0xfb7185, 0xfbbf24, 0x60a5fa, 0xfdba74, 0x5eead4, 0xf472b6],
    },
    hemiSky: 0x8be9ff,
    hemiGround: 0x0a3b55,
    rim: 0x22d3ee,
    key: 0xe6fbff,
    showStars: false,
    showRings: false,
    showPillars: false,
    swatch: ['#04283f', '#0a6585', '#fb923c'],
    fogDensity: 0.011,
  },
  {
    id: 'airport',
    name: 'Airport',
    tagline: 'Planes taking off and landing on the runway',
    price: 800,
    look: {
      name: 'Airport',
      fog: 0xa9b9d6,
      sky: [0x1a2f6b, 0x4f78c0, 0xf8c079, 0x2f4a38],
      star: 0xffffff,
      rings: [0xfbbf24, 0xf97316, 0x38bdf8],
      pillarHue: 0.6,
      tiles: [0x38bdf8, 0xfbbf24, 0xf97316, 0x34d399, 0xf472b6, 0xa78bfa, 0xfde047, 0x60a5fa],
    },
    hemiSky: 0xc7dcff,
    hemiGround: 0x3d4f3a,
    rim: 0xffb066,
    key: 0xfff0d6,
    showStars: false,
    showRings: false,
    showPillars: false,
    swatch: ['#1a2f6b', '#f8c079', '#475569'],
  },
  {
    id: 'desert',
    name: 'Golden Sand',
    tagline: 'Sand dunes, pyramids and a camel caravan',
    price: 1200,
    look: {
      name: 'Golden Sand',
      fog: 0xe3c58e,
      sky: [0x2a4d9b, 0x6ea5dc, 0xf7cf94, 0x6b4f26],
      star: 0xfff7d6,
      rings: [0xfbbf24, 0xf97316, 0x2dd4bf],
      pillarHue: 0.11,
      tiles: [0xf59e0b, 0x2dd4bf, 0xfb923c, 0x38bdf8, 0xfde047, 0x14b8a6, 0xf97316, 0xe879f9],
    },
    hemiSky: 0xffe8c0,
    hemiGround: 0x8a6a35,
    rim: 0xffb36b,
    key: 0xffe2b0,
    showStars: false,
    showRings: false,
    showPillars: false,
    swatch: ['#6ea5dc', '#f7cf94', '#d9a441'],
    fogDensity: 0.0075,
  },
];

export const DEFAULT_WORLD_ID = 'classic';

export function getWorldTheme(id: string): WorldThemeDef {
  return WORLD_THEMES.find((t) => t.id === id) ?? WORLD_THEMES[0];
}
