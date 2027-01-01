/* The light of every place: its sky, its sun, its mist, and the colours of its ground. */
import * as THREE from 'three';
import type { Biome } from '../engine/types';
import type { Arena } from './arena';

/** How a place looks and is lit: its ground, its sky, and the time of day. */
export interface Palette {
  /** The sky straight up, and at the horizon (distant ground fades into this too). */
  skyTop: string;
  horizon: string;
  fog: [number, number];
  /** Battlefields: a mist that closes in the view (its colour, and where it starts and where nothing shows through),
      in place of `fog`; the sky's horizon goes the same colour, so the far side of the field melts into it. */
  mist?: { color: string; near: number; far: number };
  groundA: string;
  groundB: string;
  sun: string;
  sunPower: number;
  /** Where the sun is: compass degrees (0 is behind where you start, looking out over the field) and height in degrees. */
  sunAt: [number, number];
  /** Light from the sky above and bounced off the ground below: this is the colour shadows take. */
  skyLight: string;
  groundLight: string;
  ambient: number;
  /** A soft second light from the other side, so the shaded side of things still has shape. */
  fill: string;
  fillPower: number;
  /** The rim of gloss on everything, picked up from the sky. */
  rim: string;
  exposure: number;
  /** How deep the shade of the clouds that drift over is (0: a clear sky; 1: their shadows have no sun in them at all). */
  clouds: number;
  /** Which colour grade the place is seen in (see look.ts). */
  grade: number;
  /** How strongly the haze glows toward the sun, if it isn't as it mostly is (see look.ts). */
  glow?: number;
  /** A battlefield's own: its beaches, its bare banks, and how thick the banks of mist lie (0..1). */
  shore?: string;
  bank?: string;
  banks?: number;
}

export const PALETTES: Record<Biome | 'city', Palette> = {
  // Magacia: a warm, golden afternoon.
  city: { skyTop: '#3d86ea', horizon: '#ffe2bd', fog: [90, 260], groundA: '#efdcb4', groundB: '#d4c0ec', sun: '#ffd49a', sunPower: 3.9, sunAt: [55, 36], skyLight: '#b4c6f2', groundLight: '#c9a77a', ambient: 0.8, fill: '#b0c4f5', fillPower: 0.38, rim: '#3e3a3a', exposure: 1.0, clouds: 0.25, grade: 0 },
  // The plains: a bright, clear day.
  plains: { skyTop: '#2f80e4', horizon: '#d6ecff', fog: [60, 200], mist: { color: '#cfe2f1', near: 15, far: 58 }, groundA: '#7fc25a', groundB: '#a8d468', sun: '#ffe9c2', sunPower: 3.9, sunAt: [40, 40], skyLight: '#8fbcf8', groundLight: '#6f9a44', ambient: 0.95, fill: '#a4c4ff', fillPower: 0.36, rim: '#34404c', exposure: 0.99, clouds: 0.45, grade: 1, glow: 0.5 },
  // The desert: hot, low, orange sun.
  desert: { skyTop: '#4a8ed8', horizon: '#ffe0b8', fog: [60, 200], mist: { color: '#f0d9bd', near: 16, far: 64 }, groundA: '#efcb8f', groundB: '#e0aa70', sun: '#ffe4bd', sunPower: 3.9, sunAt: [70, 38], skyLight: '#a6c4ff', groundLight: '#c79c6c', ambient: 1, fill: '#a7b6ff', fillPower: 0.45, rim: '#4a3a30', exposure: 1.02, clouds: 0.3, grade: 2, glow: 0.5 },
  // The snow: a crisp morning with a low pink sun and blue shadows.
  snow: { skyTop: '#4d86d4', horizon: '#f2e2ec', fog: [55, 190], mist: { color: '#d3e0f3', near: 13, far: 50 }, groundA: '#eef4fb', groundB: '#c7dbef', sun: '#ffdcc2', sunPower: 3.8, sunAt: [30, 22], skyLight: '#7fabf2', groundLight: '#d6e2f2', ambient: 0.95, fill: '#7ea4e6', fillPower: 0.5, rim: '#3c4a64', exposure: 0.98, clouds: 0.38, grade: 3, glow: 0.5 },
  // The ruins: dusk, a red sun low across the stones, and a violet sky.
  ruins: { skyTop: '#3a3a86', horizon: '#ffb08c', fog: [50, 180], mist: { color: '#c9aec4', near: 14, far: 54 }, groundA: '#a7b08c', groundB: '#86929f', sun: '#ffb98a', sunPower: 3.6, sunAt: [100, 21], skyLight: '#8f88e2', groundLight: '#77725a', ambient: 1.25, fill: '#8f98ff', fillPower: 0.55, rim: '#4a3c66', exposure: 1.15, clouds: 0.4, grade: 4, glow: 0.45 },
};

const pale = (c: string, k: number) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), k).getHexString();
/** Inside a school: no weather, and the light its own. */
const indoors = (tint: string, wall: string, sun: string, o: Partial<Palette> = {}): Partial<Palette> => ({ skyTop: wall, horizon: wall, fog: [60, 200], groundA: wall, groundB: wall, sun: pale(sun, 0.55), sunPower: 2.3, sunAt: [28, 62], skyLight: pale(tint, 0.6), groundLight: pale(wall, 0.45), ambient: 1.6, fill: pale(tint, 0.5), fillPower: 0.9, rim: '#4a4048', exposure: 1, clouds: 0, grade: 0, ...o });
const HALL_LIGHT: Record<string, Partial<Palette>> = {
  'hall-fire': indoors('#ffb088', '#6a3428', '#ffd0a0'),
  'hall-frost': indoors('#bfe6ff', '#5f8fb4', '#eaf7ff'),
  'hall-storm': indoors('#b9a8ff', '#4a4270', '#e4dcff'),
  'hall-earth': indoors('#e0d29a', '#5f5236', '#fff0c4'),
  'hall-wind': indoors('#c4f6e2', '#5f9a8a', '#fffbe0'),
  'hall-shadow': indoors('#b48aff', '#30224a', '#cfa8ff'),
  'hall-light': indoors('#fff0c8', '#b89a62', '#fff4d4'),
  'hall-tower': indoors('#ffdca0', '#2c2a4a', '#ffe0a8', { ambient: 1.25, sunPower: 2 }),
  'hall-cells': indoors('#d4c8e8', '#262438', '#ffd2a0', { ambient: 1.2, sunPower: 1.3 }),
  'hall-cellar': indoors('#ffb890', '#2a2038', '#ffc8a8', { ambient: 1.15, sunPower: 1.2 }),
  'hall-lodge': indoors('#ffd9a0', '#4a3a5c', '#ffe6b8', { ambient: 1.35 }),
  'hall-room': indoors('#ffdcae', '#5a4660', '#ffe6c0', { ambient: 1.3 }),
  'hall-pets': indoors('#ffe0b0', '#4a5a4c', '#ffe9c4', { ambient: 1.4 }),
  'hall-study': indoors('#ffdcae', '#3c4a46', '#ffe6c0', { ambient: 1.3 }),
  'hall-arcane': indoors('#ffdf9e', '#5a3f74', '#ffe8bc'),
};

/** Each battlefield's own light and air, where it isn't just what its country usually has. */
const PLACE_LIGHT: Record<string, Partial<Palette>> = {
  // The farms, early, with the sun still down among the trees.
  elderhay: { mist: { color: '#ece6c4', near: 16, far: 74 }, groundA: '#5f9647', groundB: '#86ad52', banks: 0.3, shore: '#b9ad78', bank: '#7a6844', sun: '#ffdc96', glow: 0.95, sunPower: 4.3, sunAt: [40, 28], ambient: 1.1, skyTop: '#4a98d8', exposure: 1.03, skyLight: '#a4c4ec' },
  border: { mist: { color: '#f0dfc0', near: 16, far: 70 }, groundA: '#79a952', groundB: '#9bb95e', banks: 0.3, shore: '#cdb981', bank: '#8f7448', sun: '#ffd596', glow: 1, sunPower: 4.3, sunAt: [40, 29], ambient: 1.05, skyTop: '#4a90e0', exposure: 1.02, skyLight: '#9cbcf4' },
  // The old graves, in the last good light.
  kingshill: { skyTop: '#4a84d8', mist: { color: '#ecdfcc', near: 15, far: 62 }, sun: '#ffdba6', sunPower: 4.2, sunAt: [40, 30], ambient: 1.05, exposure: 1.02, glow: 0.9 },
  // Magacia: a clear golden afternoon, the towers standing up out of a little haze.
  magacia: { skyTop: '#4a84d8', horizon: '#ffe3c2', mist: { color: '#f7d4ae', near: 18, far: 98 }, groundA: '#86b552', groundB: '#a9c664', sun: '#ffc683', sunPower: 4.3, sunAt: [140, 32], skyLight: '#a9c0f4', groundLight: '#c3a374', ambient: 1.05, fill: '#dfe2f5', fillPower: 0.5, exposure: 1.03, clouds: 0.2, banks: 0.06, shore: '#ecd9a8', bank: '#b39a72', glow: 0.6 },
  ...HALL_LIGHT,
  // The Concord's ring, late on a golden afternoon, with the city round it.
  exam: { skyTop: '#3f7fd8', horizon: '#ffdcae', mist: { color: '#f5d8b4', near: 22, far: 94 }, groundA: '#93b05c', groundB: '#b6bd6e', sun: '#ffd096', sunPower: 4.2, sunAt: [58, 30], skyLight: '#a8c0f0', groundLight: '#b99a6c', ambient: 1.05, fill: '#b0c4f5', fillPower: 0.42, exposure: 1, clouds: 0.25, banks: 0.12, shore: '#dcc794', bank: '#9a7c50', glow: 0.75 },
  // Above the clouds, at the end of the day.
  stair: { skyTop: '#33408f', horizon: '#ffcfa6', mist: { color: '#e6c6cf', near: 30, far: 84 }, groundA: '#b9b0a8', groundB: '#a59cac', sun: '#ffc890', sunPower: 4.1, sunAt: [48, 24], skyLight: '#b3b2ee', groundLight: '#a99a92', ambient: 1.25, fill: '#a9a6ff', fillPower: 0.5, rim: '#54467a', exposure: 1.04, clouds: 0.2, grade: 0, banks: 0.5, shore: '#c9b6c4', bank: '#8f8296', glow: 0.85 },
  // Green gloom: a low sun, and the marsh fog lit up by it.
  bog: { skyTop: '#4d6f6a', horizon: '#c3cfa0', mist: { color: '#b4c298', near: 10, far: 55 }, groundA: '#6f8a48', groundB: '#5d7444', sun: '#f8eeae', sunPower: 3.7, sunAt: [115, 21], skyLight: '#8fae9c', groundLight: '#6a7550', ambient: 1.25, fill: '#7fa8a0', rim: '#3a463a', exposure: 1.06, clouds: 0.5, banks: 0.9, shore: '#6a6442', bank: '#57503a', glow: 0.75 },
  dunes: { mist: { color: '#f8d4a0', near: 16, far: 66 }, groundA: '#efca8c', groundB: '#dfa468', sunAt: [75, 27], banks: 0.22, sun: '#ffcf90', sunPower: 4.6, ambient: 1.25, glow: 0.9, skyTop: '#5a8ccc', exposure: 1.1, skyLight: '#b4bcf0' },
  // Nowhere: what he can remember, and white where he can't.
  mind: { skyTop: '#a99cc8', horizon: '#f4e9e4', mist: { color: '#ddd2dc', near: 12, far: 50 }, groundA: '#a5ab8a', groundB: '#9a9a8c', sun: '#fff0d8', sunPower: 2.6, sunAt: [60, 34], skyLight: '#cfc6e4', groundLight: '#b0a59c', ambient: 1.2, clouds: 0.7, banks: 0.9, shore: '#b0a8b8', bank: '#8a8294' },
  // Dusk over the graves.
  crypt: { mist: { color: '#cc9cbc', near: 11, far: 56 }, groundA: '#8d9872', groundB: '#75806c', banks: 0.75, shore: '#8a8494', bank: '#5f5868', sun: '#ffa468', sunPower: 4.2, sunAt: [100, 18], ambient: 1.3, glow: 0.9, exposure: 1.18 },
  // First sun on the mountain, and the snow blue where it hasn't got to.
  pass: { mist: { color: '#e6dcea', near: 15, far: 60 }, groundA: '#eef4fb', groundB: '#cfe0f2', banks: 0.35, sun: '#ffcba0', sunPower: 4.3, sunAt: [30, 19], ambient: 1.05, glow: 0.9, exposure: 1.02 },
  // The last of the light, and the ice giving some of it back.
  nest: { skyTop: '#2c4a86', horizon: '#c9b6e2', mist: { color: '#b8b4dc', near: 12, far: 58 }, groundA: '#d6e2f4', groundB: '#aac0e0', sun: '#ffb896', sunPower: 3.9, sunAt: [140, 15], skyLight: '#6f92e0', groundLight: '#a8bce0', ambient: 1.2, fill: '#6f88e6', fillPower: 0.55, rim: '#41507a', exposure: 1.08, banks: 0.6, glow: 0.9 },
  // Fire on the horizon and smoke over the wall.
  gate: { skyTop: '#4a3350', horizon: '#ffb684', mist: { color: '#eab890', near: 16, far: 70 }, groundA: '#b3a27c', groundB: '#9c8d72', sun: '#ffbe78', sunPower: 4.8, sunAt: [118, 17], skyLight: '#b4b6dc', groundLight: '#b3a694', ambient: 2, fill: '#a99bd0', fillPower: 0.7, rim: '#5a3a34', exposure: 1.16, clouds: 0.35, grade: 2, banks: 0.4, bank: '#6a5240', glow: 0.9 },
  // Under a torn sky.
  sundering: { skyTop: '#1f1a52', horizon: '#dcb0de', mist: { color: '#c4a4d4', near: 16, far: 70 }, groundA: '#aaa2b4', groundB: '#928aa2', sun: '#ffc4d0', sunPower: 4.3, sunAt: [60, 20], skyLight: '#b2b0dc', groundLight: '#a39ca6', ambient: 1.75, fill: '#7fb8ff', fillPower: 0.75, rim: '#54408a', exposure: 1.18, clouds: 0.55, grade: 0, banks: 0.45, shore: '#6f6088', bank: '#4c4066', glow: 0.85 },
};
/** The small hours, up in the snow: dark enough for a fire to show, and light enough to fight by. */
const NIGHT: Partial<Palette> = { skyTop: '#16204a', horizon: '#7a84b8', mist: { color: '#7382b4', near: 20, far: 66 }, groundA: '#dfe6f6', groundB: '#b9c6e4', sun: '#dbe4ff', sunPower: 2.6, sunAt: [140, 38], skyLight: '#8b9cd8', groundLight: '#8d96b8', ambient: 1.05, fill: '#8a9ae0', fillPower: 0.45, rim: '#3a4470', exposure: 1.02 };
/** The light a place is seen in. */
export function paletteOf(arena: Arena): Palette {
  return { ...PALETTES[arena.biome], ...(PLACE_LIGHT[arena.contract ?? ''] ?? {}), ...(arena.night ? NIGHT : {}) };
}
