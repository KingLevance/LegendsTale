/* The eight battlefields, as places: what stands where on each, where its rivers and roads run, what's farmed, paved or
   frozen. Pure data and maths: arena.ts lays the ground and the cover to it, the simulation fights over it, and the
   scene draws it (scenery.ts). Everything is written for one hand of the map; a battle may be fought on its mirror image. */
import type { Element } from '../engine/types';
import type { ObstacleKind } from './arena';

type P = [number, number];

/** What a piece is, whichever map it's on. */
export interface PieceDef {
  /** Metres to one of the model's own units. */
  k: number;
  kind: ObstacleKind;
  /** How far round its middle (or its line, if it's long) it stops you, and how high it stands: metres. */
  r: number;
  h: number;
  /** What it can take (nothing breaks it, without). */
  hp?: number;
  /** Long things stop you all along: half their length, and whether that runs across their front (x) or back from it (z). */
  half?: number;
  along?: 'x' | 'z';
  /** It burns. */
  burns?: boolean;
  /** Archers' stands on it: how high, and how far out from its middle. */
  perch?: number;
}

const b = (k: number, r: number, h: number, hp: number, o: Partial<PieceDef> = {}): PieceDef => ({ k, kind: 'building', r, h, hp, ...o });
const post = (kind: ObstacleKind, k: number, r: number, h: number, hp: number, o: Partial<PieceDef> = {}): PieceDef => ({ k, kind, r, h, hp, ...o });

export const PIECES: Record<string, PieceDef> = {
  // Buildings: they go down in a heap, and leave it.
  home: b(6, 2.7, 5.4, 420, { burns: true }),
  house: b(6, 3, 7.4, 520, { burns: true }),
  church: b(6.4, 3.4, 10, 800, { burns: true }),
  tavern: b(5.6, 3.7, 7.8, 650, { burns: true }),
  townhall: b(6, 4.4, 11, 950, { burns: true }),
  market: b(5, 2.5, 4.6, 320, { half: 2.2, burns: true }),
  // (Bim's: see changing.ts, for these four.)
  changing: b(1, 1.75, 4.2, 320, { half: 1.4, burns: true }),
  folding: post('fence', 1, 0.4, 1.4, 60, { half: 0.8, burns: true }),
  trunk: post('prop', 1, 0.5, 0.8, 60, { burns: true }),
  hatstand: post('prop', 1, 0.3, 1.6, 40, { burns: true }),
  watermill: b(6, 3.4, 7.2, 560, { burns: true }),
  smithy: b(6, 3.6, 5.6, 620),
  stables: b(5, 3.2, 3, 420, { half: 2, along: 'z', burns: true }),
  well: b(4, 1.4, 3.2, 200),
  mine: b(6.5, 5, 7, 900),
  barracks: b(5.6, 4.6, 9, 1100),
  castle: b(6.6, 7, 25, 2600),
  yurt: b(4.6, 3.2, 3.6, 260, { burns: true }),
  icespire: b(7, 3.4, 5.8, 520),
  scaffold: b(5.5, 4, 6.6, 260, { burns: true }),
  crypt: b(0.9, 2.9, 7, 700, { half: 1, along: 'z' }),
  ship: b(7, 3.1, 13, 900, { half: 4.6, along: 'z', burns: true }),
  // What's tall goes over, onto whatever is beside it.
  windmill: post('keep', 7, 2.7, 10, 620, { burns: true }),
  tower: post('keep', 6, 2.9, 13, 900),
  towerB: post('keep', 6, 3.2, 14.6, 950),
  towerbase: post('keep', 6, 2.9, 8.6, 800, { perch: 7.9 }),
  watchtower: post('keep', 5.4, 2.1, 5.8, 260, { perch: 3.6, burns: true }),
  column: post('pillar', 1.25, 0.95, 5, 240),
  columnflag: post('pillar', 1.25, 0.95, 5, 240),
  menhir: post('pillar', 1.3, 0.9, 4.6, 260),
  obelisk: post('keep', 3, 1.8, 10.6, 620),
  palm: post('tree', 1, 0.45, 6.4, 90, { burns: true }),
  shrine: post('pillar', 1.3, 0.8, 3.1, 160),
  postlantern: post('prop', 1.05, 0.3, 3.4, 45),
  postskull: post('prop', 1.05, 0.3, 3.4, 45),
  // Walls of one sort and another.
  rampart: post('rampart', 4.4, 1.7, 4.8, 780, { half: 3 }),
  wall: post('rampart', 1.3, 0.75, 5.2, 260, { half: 0.7 }),
  wallbroken: post('rampart', 1.3, 0.75, 4.6, 300, { half: 1.9 }),
  wallarch: post('rampart', 1.3, 0.75, 5.2, 320, { half: 1.9 }),
  wallslope: post('rampart', 1.3, 0.75, 3, 240, { half: 1.6 }),
  palisade: post('fence', 4.6, 0.6, 2.5, 120, { half: 2.2, burns: true }),
  stonefence: post('fence', 4.2, 0.6, 1.1, 130, { half: 2 }),
  rail: post('fence', 1, 0.45, 1.1, 90, { half: 1.8 }),
  fence: post('fence', 1, 0.45, 2.2, 110, { half: 1.8 }),
  fencebroken: post('fence', 1, 0.45, 1.2, 70, { half: 1.8 }),
  // Graves, and what's kept by them.
  graveA: post('grave', 0.85, 0.75, 1.8, 110),
  graveB: post('grave', 0.85, 0.75, 1.8, 110),
  graveC: post('grave', 0.85, 0.75, 1.5, 80),
  headstone: post('grave', 0.9, 0.6, 1.4, 80),
  marker: post('grave', 1, 0.35, 1.2, 25),
  coffin: post('grave', 0.75, 0.8, 1, 90, { half: 0.6, along: 'z' }),
  coffinopen: post('grave', 0.75, 0.8, 0.7, 90, { half: 0.6, along: 'z' }),
  tomb: post('grave', 1, 0.95, 1, 200, { half: 0.6, along: 'z' }),
  shrinecandles: post('grave', 1.2, 0.7, 2, 140),
  altar: post('grave', 1.9, 1.9, 1.2, 420),
  ribs: post('grave', 9, 2.4, 6, 520, { half: 1.4, along: 'z' }),
  skull: post('grave', 5, 2.1, 4.4, 420),
  // Goods and gear.
  hay: post('prop', 1.25, 1, 1.3, 40, { burns: true }),
  wagon: post('prop', 0.95, 1.3, 2.2, 130, { half: 1, along: 'z', burns: true }),
  wagonhay: post('prop', 0.95, 1.3, 2.7, 110, { half: 1, along: 'z', burns: true }),
  cart: post('prop', 3.4, 1.1, 2.6, 130, { half: 0.9, along: 'z', burns: true }),
  merchant: post('prop', 3.6, 1.2, 3.8, 150, { half: 1, along: 'z', burns: true }),
  catapult: post('prop', 5, 1.7, 2.8, 220, { half: 0.8, along: 'z', burns: true }),
  cannon: post('prop', 3.4, 1.1, 1.6, 200, { half: 0.6, along: 'z' }),
  crates: post('prop', 0.75, 0.9, 1.6, 60, { burns: true }),
  barrel: post('prop', 0.6, 0.55, 1.2, 35, { burns: true }),
  lumber: post('prop', 5, 0.8, 1.05, 110, { half: 1.1, burns: true }),
  stonepile: post('prop', 5, 1, 1.4, 200),
  rack: post('prop', 6, 0.6, 1.4, 45, { burns: true }),
  target: post('prop', 6, 0.7, 1.8, 40, { burns: true }),
  scarecrow: post('prop', 1.05, 0.4, 2.4, 30, { burns: true }),
  sign: post('prop', 1.05, 0.35, 2.6, 40),
  // Powder: it goes up, and takes whatever is near with it.
  keg: post('keg', 0.55, 0.6, 1.1, 14),
  // Trees set where they're wanted, not scattered.
  tree1a: { k: 1.05, kind: 'tree', r: 0.45, h: 5 },
  tree1b: { k: 0.95, kind: 'tree', r: 0.45, h: 5 },
  tree7b: { k: 0.8, kind: 'tree', r: 0.4, h: 5 },
  autumn: { k: 0.95, kind: 'tree', r: 0.4, h: 5 },
  fir3: { k: 1, kind: 'tree', r: 0.4, h: 6 },
  dead1: { k: 1, kind: 'tree', r: 0.4, h: 5 },
  dead2: { k: 1, kind: 'tree', r: 0.4, h: 5 },
  // What only wants a small step round: an arch's two feet are put down apart (see `arch` below).
  archfoot: { k: 1, kind: 'part', r: 0.6, h: 5, hp: 200 },
  // Rocks: these stay.
  crag: { k: 5, kind: 'crag', r: 4, h: 7 },
  cragB: { k: 5, kind: 'crag', r: 4, h: 8.6 },
  cragC: { k: 5.4, kind: 'crag', r: 4.4, h: 7.8 },
};

/** How many metres the ground runs to each one a plan is written in: the plans below were drawn too tight for the people
    in them, so the land, and whatever is built on it, is laid out this much larger. */
export const GROW = 1.5;
/** How much larger each piece stands. What people live in, climb or hide behind goes with the land (a door has to clear
    a helmet); what they pick up, push or sit on is only a little bigger. */
const KIN: [number, string][] = [
  [1.1, 'scarecrow sign'],
  [1.2, 'well fence fencebroken graveA graveB graveC coffin coffinopen tomb postlantern postskull stonepile shrine shrinecandles'],
  [1.3, 'wagon wagonhay cart merchant altar palisade catapult barrel keg cannon'],
  [1.4, 'crates hay rail target headstone marker lumber'],
  [1.5, 'stonefence rack'],
  // (The doors of these are low for their walls; and the round trees are small ones.)
  [1.65, 'house windmill barracks'],
  [1.8, 'church smithy yurt'],
  [1.9, 'home'],
  [2.1, 'tree1a tree1b'],
];
const OWN: Record<string, number> = {};
for (const [k, names] of KIN) for (const n of names.split(' ')) OWN[n] = k;
export const grownBy = (m: string) => OWN[m] ?? GROW;
for (const [m, d] of Object.entries(PIECES)) {
  const g = grownBy(m);
  d.k *= g;
  d.r *= g;
  d.h *= g;
  if (d.half) d.half *= g;
  if (d.perch) d.perch *= g;
}
/** Of what's only looked at, what's as big as a building. */
const BIG_DECOR = new Set(['arch', 'archgate', 'ruin', 'docks', 'boat', 'column', 'ladder', 'stones', 'rubble']);
/** And how much larger the rest of it is: a bench is for sitting on, a bush comes up to your chest. */
const DECOR: Record<string, number> = { bush1: 1.9, bush2: 1.9, bush3: 1.9, bench: 1.6, bridge: 1, shieldrack: 1.8, torch: 1.4, sack: 1.6, crate: 1.5 };
/** A plan laid out on the ground, full size. */
export function grown(L: Place): Place {
  const G = GROW;
  const at = <T extends { x: number; z: number }>(o: T): T => ({ ...o, x: o.x * G, z: o.z * G });
  const line = (l: Line, w: number): Line => ({ ...l, pts: l.pts.map(([x, z]): P => [x * G, z * G]), w: l.w * w, bank: (l.bank ?? 4) * G });
  return {
    ...L,
    points: L.points?.map(([x, z]): P => [x * G, z * G]),
    holds: L.holds.map(([x, z]): P => [x * G, z * G]),
    ...(L.spots && { spots: Object.fromEntries(Object.entries(L.spots).map(([k, all]) => [k, all.map(([x, z]): P => [x * G, z * G])])) }),
    pieces: L.pieces.map(at),
    decor: L.decor.map((o) => ({ ...at(o), s: o.s * (BIG_DECOR.has(o.m) ? G : (DECOR[o.m] ?? 1.15)) })),
    fields: L.fields.map((f) => ({ ...at(f), w: f.w * G, d: f.d * G })),
    flats: L.flats.map((f) => ({ ...at(f), r: f.r * G })),
    hills: L.hills.map((f) => ({ ...at(f), r: f.r * G })),
    clear: L.clear.map((f) => ({ ...at(f), r: f.r * G })),
    cuts: L.cuts.map((l) => line(l, G)),
    banks: L.banks.map((l) => line(l, G)),
    roads: L.roads.map((l) => line(l, 1.3)),
    cover: Math.round(L.cover * 1.4),
    life: Object.fromEntries(Object.entries(L.life).map(([k, n]) => [k, Math.ceil(n * 1.4)])),
  };
}

/** Which models a map's scattered cover is drawn from, by the kind of thing it is. (`k`: metres to a unit, at size 1.) */
export interface Looks {
  tree?: [string, number][];
  rock?: [string, number][];
  pillar?: [string, number][];
}

/** Painted otherwise than its map would have it: in ice, in shadow, or in white and gold. */
export type Coat = 'ice' | 'gloom' | 'gilt';
export interface Piece {
  m: string;
  x: number;
  z: number;
  rot: number;
  s: number;
  /** Whose colours it's in, if it has any; or the colour itself, and what else it's painted as (see Scenery). */
  side?: 0 | 1;
  dye?: string;
  coat?: Coat;
}
/** Something with no body: it's seen, and walked through. */
export interface Decor extends Piece {
  /** Lifted off (or sunk into) the ground, metres; `level`: it floats on the water instead. */
  y?: number;
  level?: boolean;
}
/** A patch of ground of its own kind. */
export interface Field {
  x: number;
  z: number;
  /** Half its width and depth, and how far it's turned. */
  w: number;
  d: number;
  rot?: number;
  kind: 'wheat' | 'plough' | 'paved' | 'ice' | 'ash' | 'mud' | 'meadow';
  round?: boolean;
}
/** A line through the land: a river, a crack, a causeway, a road. */
export interface Line {
  pts: P[];
  /** Half its width. */
  w: number;
  /** Rivers and causeways: the height it's cut down (or built up) to, and how far its banks run out. */
  h?: number;
  bank?: number;
}
export type Creature = 'dove' | 'cat' | 'sheep' | 'crow' | 'gull' | 'hare' | 'vulture' | 'fish' | 'horse' | 'frog' | 'bat';

export interface Place {
  /** Where the three banners stand (fronts). */
  points?: P[];
  pieces: Piece[];
  decor: Decor[];
  fields: Field[];
  roads: Line[];
  /** The land's own shape: ground cut away, built up, levelled, and heaped (hills with a flat enough top to build on). */
  cuts: Line[];
  banks: Line[];
  flats: { x: number; z: number; r: number; y?: number }[];
  hills: { x: number; z: number; r: number; h: number }[];
  /** Kept clear of the scattered cover. */
  clear: { x: number; z: number; r: number }[];
  /** How much is scattered over the rest of it, of what, and drawn how. */
  cover: number;
  kinds: ObstacleKind[];
  looks: Looks;
  /** It's the other hand of the map. */
  mirrored?: boolean;
  /** Where a few can stand off many: bridges, gates, gaps. */
  holds: P[];
  /** Spots a story's script wants, by name (see search.ts, embers.ts, tombs.ts). */
  spots?: Record<string, P[]>;
  /** Who lives there, and how many. */
  life: Partial<Record<Creature, number>>;
}

const TAU = Math.PI * 2;

/** For writing a place down. */
class Plan {
  readonly place: Place = { pieces: [], decor: [], fields: [], roads: [], cuts: [], banks: [], flats: [], hills: [], clear: [], cover: 70, kinds: ['tree', 'tree', 'rock'], looks: {}, holds: [], life: {} };
  private side?: 0 | 1;
  private ink?: { dye?: string; coat?: Coat };
  constructor(private r: () => number) {}
  /** What follows is in this side's colours. */
  of(side?: 0 | 1) {
    this.side = side;
    this.ink = undefined;
    return this;
  }
  /** What follows is in this colour. */
  dyed(dye?: string, coat?: Coat) {
    this.ink = { dye, coat };
    return this;
  }
  /** (`face`: the way its front looks, in turns from +z, your own end: 0 looks back at you, 0.5 at the enemy's.) */
  put(m: string, x: number, z: number, face = 0, s = 1) {
    this.place.pieces.push({ m, x, z, rot: face * TAU, s, side: this.side, ...this.ink });
    return this;
  }
  lay(m: string, x: number, z: number, face = 0, s = 1, y = 0, level = false) {
    this.place.decor.push({ m, x, z, rot: face * TAU, s, y, level, side: this.side, ...this.ink });
    return this;
  }
  /** A handful of something, strewn. */
  strew(m: string[], x: number, z: number, spread: number, n: number, s = 1, y = 0) {
    for (let i = 0; i < n; i++) {
      const a = this.r() * TAU;
      const d = Math.sqrt(this.r()) * spread;
      this.lay(m[i % m.length], x + Math.sin(a) * d, z + Math.cos(a) * d, this.r(), s * (0.8 + this.r() * 0.4), y);
    }
    return this;
  }
  /** A row of long things end to end (`miss`: which of them are gone). */
  wall(m: string, from: P, to: P, miss: number[] = [], other?: string) {
    const d = PIECES[m];
    // (How long each is on the plan; and how many it was planned as, to know which are the ones that are gone.)
    const L = (m === 'rampart' ? 8.8 * grownBy(m) : ((d.half ?? 0) + d.r) * 1.9) / GROW;
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.round(len / L));
    const n0 = Math.max(1, Math.round((len * grownBy(m)) / GROW / L));
    for (let i = 0; i < n; i++) {
      if (miss.includes(Math.floor(((i + 0.5) / n) * n0))) continue;
      const k = (i + 0.5) / n;
      this.put(other && i % 3 === 1 ? other : m, from[0] + dx * k, from[1] + dz * k, Math.atan2(-dz, dx) / TAU, len / n / L);
    }
    return this;
  }
  /** Things stood in a ring, facing in. */
  ring(m: string[], x: number, z: number, r: number, n: number, from = 0, to = 1, s = 1) {
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / (to - from >= 1 ? n : Math.max(1, n - 1));
      this.put(m[i % m.length], x + Math.sin(a * TAU) * r, z + Math.cos(a * TAU) * r, a + 0.5, s * (0.92 + this.r() * 0.16));
    }
    return this;
  }
  /** An arch to walk under: only its feet are in the way. */
  arch(x: number, z: number, face = 0, s = 1.3, m = 'arch') {
    this.lay(m, x, z, face, s);
    for (const k of [-1, 1]) this.put('archfoot', x + Math.cos(face * TAU) * 1.75 * s * k, z - Math.sin(face * TAU) * 1.75 * s * k, face, s * 0.8);
    return this;
  }
  field(kind: Field['kind'], x: number, z: number, w: number, d: number, rot = 0, round = false) {
    this.place.fields.push({ kind, x, z, w, d, rot, round });
    return this;
  }
  flat(x: number, z: number, r: number, y?: number) {
    this.place.flats.push({ x, z, r, y });
    return this;
  }
  road(w: number, ...pts: P[]) {
    this.place.roads.push({ pts, w });
    return this;
  }
  clear(x: number, z: number, r: number) {
    this.place.clear.push({ x, z, r });
    return this;
  }
}

/** Magacia's plaza is laid out like a clock: twelve places round it, the Concord's at the top, and the way out to the
    training yard at the bottom. All in metres: how far out you can walk (round behind the schools, to where the ground
    starts up to the town: it's what's standing there that stops you, not a line drawn in front of it), how far the
    animals do, where the doors are, and the buildings. */
export const PLAZA = { walk: 54, roam: 38, door: 35.4, front: 44, yard: 76, yardR: 20 };
/** What stands at each: a school (its building, how large, what it's painted as), or a shop. */
export const HALLS: { at: number; school?: Element; m: string; s: number; dye: string; coat?: Coat; back?: number }[] = [
  { at: 1, school: 'fire', m: 'smithy', s: 1.12, dye: '#e2502c' },
  { at: 2, school: 'storm', m: 'tower', s: 0.92, dye: '#8f63e0' },
  { at: 4, school: 'earth', m: 'mine', s: 0.9, dye: '#c98a35', back: 2 },
  { at: 5, school: 'shadow', m: 'crypt', s: 1.15, dye: '#8a2fc0', coat: 'gloom', back: 1 },
  { at: 7, school: 'light', m: 'townhall', s: 0.95, dye: '#f0c24a', coat: 'gilt' },
  { at: 8, school: 'wind', m: 'windmill', s: 1.05, dye: '#3dc795' },
  { at: 10, school: 'frost', m: 'icespire', s: 1.35, dye: '#3fa9ee', coat: 'ice' },
  { at: 11, school: 'arcane', m: 'towerB', s: 0.86, dye: '#5b68e6' },
  { at: 3, m: 'barracks', s: 0.78, dye: '#d8433a' },
  { at: 9, m: 'changing', s: 0.84, dye: '#d23c98' },
];
/** The Concord's castle, at the head of the plaza and on a level with it: how far out its middle is, the front of it, and
    where you stand at its door. */
export const CASTLE = { out: 58, face: 50, door: 47.2 };
/** The Contract Board, to the left of the way up to the castle. */
export const BOARD: P = [-10.6, -31.5];
/** Lantern House, down between the crypt and the way to the yard: what hour it's at, and how far out it and its door are. */
export const LODGE = { at: 5.5, out: 45.4, door: 40 };
/** A spot by one of the twelve: so far out from the middle and so far to its right as you face it, metres. */
export const atHour = (h: number, out: number, right = 0): P => {
  const a = (h / 12) * TAU;
  return [Math.sin(a) * out + Math.cos(a) * right, -Math.cos(a) * out + Math.sin(a) * right];
};

const PLANS: Record<string, (p: Plan, r: () => number) => void> = {
  // The Concord's proving ring: a paved court with a colonnade round it, and Magacia's towers looking over the wall.
  exam(p) {
    const L = p.place;
    p.flat(0, 0, 28, 2.6).clear(0, 0, 31).field('paved', 0, 0, 19.5, 19.5, 0, true);
    p.of(0).ring(['columnflag', 'column'], 0, 0, 20.4, 20, 0.025, 1.025);
    p.of().ring(['postlantern'], 0, 0, 22.4, 10, 0.05, 1.05);
    // (The way in, behind you; and the high end, where the Concord sits.)
    p.arch(0, 23, 0.5, 2).road(2.4, [0, 90], [0, 60], [0, 20]);
    p.of(0).put('townhall', 0, -33, 0, 1.25).put('towerB', -13, -31, 0.05).put('towerB', 13, -31, 0.95).put('church', -25, -23, 0.12).put('tower', 25, -22, 0.88);
    p.put('house', -33, -8, 0.22).put('tower', -34, 6, 0.27).put('tavern', -29, 19, 0.35).put('house', 33, -7, 0.78).put('towerB', 34, 7, 0.73).put('house', 29, 19, 0.65).put('home', -17, 31, 0.42).put('home', 17, 31, 0.58);
    p.of().put('rack', -23.5, 9, 0.3).put('rack', 23.5, 9, 0.7).put('target', 24.5, -5, 0.75).put('crates', -24, -3).put('barrel', -25.2, -1.4);
    L.cover = 45;
    L.kinds = ['tree', 'tree', 'tree', 'rock'];
  },
  // The King's Stair: one round floor of a tower, up in the clouds, with nothing round it but more of them.
  stair(p) {
    const L = p.place;
    p.flat(0, 0, 21.5, 15).clear(0, 0, 30).field('paved', 0, 0, 19.6, 19.6, 0, true);
    p.of(0).dyed('#e0b13c').ring(['columnflag', 'column', 'column'], 0, 0, 19.2, 15, 0.033, 1.033);
    // (A few in the middle of it, to get behind; they don't last.)
    p.of().ring(['column', 'menhir', 'column', 'column', 'menhir'], 0, 0, 10.5, 5, 0.1, 1.1).ring(['shrinecandles'], 0, 0, 17.4, 5, 0.2, 1.2);
    p.strew(['stones', 'rubble'], 0, 0, 17, 7, 0.45, -0.2);
    L.cover = 0;
    L.kinds = ['rock'];
    L.life = {};
  },
  // Magacia: the plaza, its eight schools, and the town going up the hill behind them.
  magacia(p, r) {
    const L = p.place;
    const at = (h: number, out: number, right = 0): P => {
      const [x, z] = atHour(h, out, right);
      return [x / GROW, z / GROW];
    };
    const roofs = ['#c9503f', '#3f6fbf', '#7a55b8', '#3f8f63', '#cf8a3a', '#b8527f', '#4a93a8'];
    // The town's terraces, higher toward the castle; and the plaza cut level in the midst of them.
    for (let h = 0.55; h < 12; h += 0.7) if (Math.abs(h - 6) > 0.85 && Math.min(h, 12 - h) > 0.5) p.flat(...at(h, 65), 5, 4.6 + 1.5 * Math.cos((h / 12) * TAU));
    // (And level with it, all the way back to the foot of the castle, and the hill behind that.)
    p.flat(...at(0, 86), 9, 7.4).flat(...at(0, CASTLE.out), 9, 2.2).flat(0, 0, 31.5, 2.2).flat(0, 38, 5, 2.2).flat(0, PLAZA.yard / GROW, 15.5, 2.2);
    p.clear(0, 0, 36).clear(0, 50.7, 17.5);
    // Paving: the middle, the spokes, the walk round the front of the schools, and a step before each door.
    p.field('paved', 0, 0, 9.4, 9.4, 0, true);
    for (let h = 0; h < 12; h++) p.field('paved', ...at(h, 22), 1.35, 7, -h / 12).field('paved', ...at(h, 39), 4.2, 4.2, 0, true);
    for (let k = 0; k < 40; k++) p.field('paved', ...at((k / 40) * 12, 34.4), 2.15, 2, -k / 40);
    p.field('paved', 0, 33, 2.1, 7).field('paved', 0, PLAZA.yard / GROW, 13.4, 13.4, 0, true);
    // The schools and the shops.
    for (const q of HALLS) p.of().dyed(q.dye, q.coat).put(q.m, ...at(q.at, PLAZA.front + (q.back ?? 0)), -q.at / 12, q.s);
    // Lantern House: one ordinary building, with a good many lamps.
    p.flat(...at(LODGE.at, 46), 4.5, 2.2).field('paved', ...at(LODGE.at, LODGE.door), 3, 3, 0, true);
    p.of().dyed('#2f7f8a').put('house', ...at(LODGE.at, LODGE.out), -LODGE.at / 12, 1.15);
    const by = (h: number, m: string, out: number, right: number, face = 0, s = 1) => p.put(m, ...at(h, out, right), face - h / 12, s);
    const set = (h: number, m: string, out: number, right: number, face = 0, s = 1, y = 0) => p.lay(m, ...at(h, out, right), face - h / 12, s, y);
    p.of();
    // Fire: maples as red as the forge, and its coal and kindling.
    for (const k of [-1, 1]) by(1, 'autumn', 41, 8.2 * k, 0, 0.9);
    by(1, 'lumber', 38.6, 7, 0.1), by(1, 'rack', 39.4, -6.4), set(1, 'torch', 38.4, -3.4, 0, 1.3, 1), set(1, 'torch', 38.4, 3.4, 0, 1.3, 1);
    // Storm: two needles to bring it down.
    for (const k of [-1, 1]) by(2, 'obelisk', 42, 7 * k, 0, 0.62);
    // Earth: whatever will grow.
    for (const k of [-1, 1]) by(4, 'tree1a', 41, 9.4 * k, 0, 1.1);
    by(4, 'crates', 38.4, 5.6), by(4, 'wagonhay', 38.8, -7.2, 0.3, 0.9), p.strew(['pumpkin'], ...at(4, 38.4, 7.6), 1.2, 6), set(4, 'wheat', 39.6, 6.8), set(4, 'wheat', 40, 8.4, 0.3);
    // Shadow: nothing will.
    p.dyed(undefined, 'gloom');
    by(5, 'dead1', 40, 7.4, 0, 1.1), by(5, 'dead2', 41, -7.6, 0, 1.2);
    p.of();
    for (const k of [-1, 1]) by(5, 'postskull', 38.4, 3.8 * k, k > 0 ? 0 : 0.5);
    for (const k of [-1, 1]) by(LODGE.at, 'postlantern', LODGE.door + 1.2, 3.7 * k, 0, 0.9), set(LODGE.at, 'flowers', LODGE.door + 2, 4.8 * k, 0, 1);
    // Light: candles, and white flowers.
    p.dyed(undefined, 'gilt');
    for (const k of [-1, 1]) by(7, 'shrinecandles', 38.6, 5.4 * k), set(7, 'column', 39.6, 8.4 * k, 0, 1.1);
    p.of();
    for (const k of [-1, 1]) set(7, 'flowers', 37.8, 7 * k, 0, 1.2);
    // Wind: things on strings.
    for (const k of [-1, 1]) by(8, 'tree7b', 41, 8.4 * k), set(8, 'streamers', 38.2, 5.2 * k);
    // Frost: snow under the firs that never goes.
    p.dyed(undefined, 'ice');
    by(10, 'fir3', 41, 8.6, 0, 0.9), by(10, 'fir3', 42.6, -8.4, 0.2, 1.1), by(10, 'fir3', 44, 11, 0.4, 0.8), set(10, 'rock3', 38.6, -6.4, 0, 1.4), set(10, 'rock1', 39, 6.4, 0.2, 1);
    // Arcane: columns with nothing to hold up but books.
    p.dyed(undefined, 'gilt');
    for (const k of [-1, 1]) by(11, 'column', 39.4, 5.6 * k, 0, 0.62), set(11, 'books', 39.4, 5.6 * k, 0.1 * k, 1.4, 4.7);
    p.of();
    for (const k of [-1, 1]) by(11, 'tree1b', 42, 8.8 * k);
    // The armourer's yard, and the tailor's.
    by(3, 'rack', 37.6, -5.6), by(3, 'rack', 38.4, 5.8), set(3, 'shieldrack', 38.8, 7.8, 0, 1.4), by(3, 'barrel', 37.4, 4), by(3, 'target', 40.4, -8.6);
    by(9, 'folding', 38.4, -6.4, 0.06), by(9, 'trunk', 37.4, 5.2, -0.04), by(9, 'hatstand', 38.2, 6.7), set(9, 'streamers', 38.6, -8.6);
    // The Concord's castle, over it all, and a straight road up to its door with their flags along it.
    p.field('paved', ...at(0, 36), 3, 9.4).field('paved', ...at(0, CASTLE.door - 1), 6.6, 2.6);
    p.dyed('#e0b13c', 'gilt').put('castle', ...at(0, CASTLE.out), 0, 0.85);
    p.of(0);
    for (const k of [-1, 1]) by(0, 'columnflag', 44.6, 7.4 * k, 0, 0.85), by(0, 'columnflag', 36.4, 7.4 * k, 0, 0.7), set(0, 'torch', CASTLE.door + 1, 3.2 * k, 0, 1.3, 1);
    // The Contract Board's own bit of paving, beside the road.
    p.field('paved', (BOARD[0] + 1.6) / GROW, (BOARD[1] + 2.6) / GROW, 5, 3.4);
    // The town: houses up the terraces, every roof its own colour.
    let n = 0;
    for (const [out, step, off] of [[58, 0.5, 0.25], [73, 0.42, 0.04]]) {
      for (let h = off; h < 12; h += step) {
        const south = Math.abs(h - 6);
        if (Math.min(h, 12 - h) < 0.62 || south < (out > 60 ? 1.25 : 0.75)) continue;
        const kind = (['home', 'house', 'home', 'tower', 'house', 'tavern', 'home', 'house', 'watermill'] as const)[n % 9];
        p.dyed(roofs[(n * 3) % roofs.length]).put(kind, ...at(h + (r() - 0.5) * 0.12, out + (r() - 0.5) * 3), -h / 12 + (r() - 0.5) * 0.06, (kind === 'tower' ? 0.72 : kind === 'tavern' || kind === 'watermill' ? 0.72 : 0.8) + r() * 0.12);
        n++;
      }
    }
    // Lamps round the middle with flags strung between them, and round the edge of the lawns.
    p.of();
    for (let h = 0.5; h < 12; h++) {
      p.put('postlantern', ...at(h, 15.2), -h / 12 + 0.25, 0.72);
      if (h < 11) p.put('postlantern', ...at(h, 30.6), -h / 12 + 0.25, 0.72);
      set(h + 0.5, 'bunting', 14.7, 0, 0, 1, 0);
      // (The last of the lawns is where you come across to the board.)
      if (h > 11) continue;
      // The lawns: a tree on each, a bench under it, and flowers.
      p.put(['tree1a', 'tree1b', 'tree7b'][Math.floor(h) % 3], ...at(h, 24.4), r(), 0.56 + r() * 0.12);
      set(h, 'bench', 21.4, 0, 0, 1.25), set(h, 'flowers', 27.6, 1.8, r()), set(h, 'flowers', 27.4, -2, r()), set(h, 'flowers', 18.6, 0, r(), 0.9);
      set(h, 'bush3', 26, 3.6, r(), 0.9), set(h, 'bush1', 25.4, -3.6, r(), 0.9);
    }
    // Out through the arch to the training yard.
    p.arch(0, 27.8, 0, 1.9);
    for (const k of [-1, 1]) for (const z of [31, 36]) p.put('postlantern', 3.1 * k, z, k > 0 ? 0.5 : 0);
    for (let k = 0; k < 28; k++) if (k !== 14) p.put('rail', (Math.sin((k / 28) * TAU) * (PLAZA.yardR + 0.9)) / GROW, (PLAZA.yard + Math.cos((k / 28) * TAU) * (PLAZA.yardR + 0.9)) / GROW, k / 28);
    p.put('rack', 7.9, 39.8, 0.1).put('rack', -7.9, 39.8, 0.9).put('target', 15.6, 50, 0.75).put('target', -15.6, 50, 0.25).put('hay', 15.4, 54).put('hay', -15.4, 54.4, 0.2).put('hay', -16, 46, 0.1);
    // Out in the bay, and over it.
    p.lay('ship', 66, 71, 0.13, 10, -0.8, true).lay('ship', -71, 58, 0.8, 9, -0.8, true).lay('boat', 40, 72, 0.3, 6, -0.2, true);
    for (const [h, out, y, s] of [[1.6, 104, 34, 1.2], [2.9, 96, 24, 0.8], [4.4, 108, 40, 1.4], [7.8, 100, 30, 1], [9.3, 106, 42, 1.5], [10.6, 98, 26, 0.9]]) p.lay('isle', ...at(h, out), r(), s, y, true);
    L.cover = 90;
    L.kinds = ['tree', 'tree', 'tree', 'rock'];
    L.looks = { tree: [['tree1a', 1.54], ['tree1b', 1.4], ['tree1c', 0.94], ['tree7b', 1.03]], rock: [['rock1', 1.5], ['rock3', 1.7]] };
    L.life = { dove: 18, cat: 4, gull: 6 };
  },
  // A farming village on the river that is the border: whoever holds the bridge holds the road.
  border(p) {
    const L = p.place;
    L.points = [[12, 48], [-2, 6], [-10, -48]];
    L.cuts.push({ pts: [[-80, -24], [-44, -14], [-18, -16], [8, -13], [34, -19], [80, -9]], w: 4.4, h: -0.75, bank: 9 });
    // The bridge, and a ford a little way up.
    L.banks.push({ pts: [[-2, -1], [-2, -28]], w: 3, h: 2.1, bank: 1.6 }, { pts: [[36, -6], [36, -30]], w: 3.4, h: -0.18, bank: 4 });
    p.wall('rail', [-5.2, -6], [-5.2, -24]).wall('rail', [1.2, -6], [1.2, -24]);
    p.road(2.4, [0, 90], [10, 62], [12, 48], [4, 28], [-2, 6], [-2, -30], [-10, -48], [0, -90]).road(1.8, [-2, 6], [24, 2], [36, -10], [36, -32], [20, -44], [-10, -48]).road(1.5, [12, 48], [34, 44]);
    // The village, round its green.
    p.flat(0, 6, 20, 2.2).field('paved', -2, 6, 8.5, 8.5, 0, true);
    p.of(0).put('church', -17, 14, 0.3).put('tavern', 14, 14, 0.62).put('house', -19, 1, 0.25).put('home', 15, 2, 0.75).put('home', -8, 20, 0.45).put('house', 5, 21, 0.55).put('market', 10, -5, 0.9);
    p.of().put('well', -10, 8, 0.1).put('crates', 7, -7.5).put('barrel', 13, -8).put('barrel', 14.2, -7.2).put('cart', 20, -2, 0.1).put('sign', 1.6, 14).put('postlantern', -7, -3, 0.25).put('postlantern', 4, -3, 0.75).put('postlantern', -10, 14, 0.4);
    p.of(0).put('watermill', -28, -7, 0.5);
    // The farm behind it.
    p.flat(30, 46, 11).of(0).put('windmill', 34, 50, 0.85).put('stables', 24, 40, 0.7).put('home', 40, 40, 0.8);
    p.of().field('wheat', 34, 68, 15, 9, 0.12).field('wheat', -27, 62, 13, 9, -0.1).field('plough', -28, 40, 10, 8, 0.06);
    p.put('scarecrow', 34, 68, 0.6).put('scarecrow', -26, 61, 0.4).put('hay', 22, 54, 0.1).put('hay', 24.4, 55, 0.3).put('hay', -14, 55, 0.2).put('wagonhay', 19, 58, 0.4).put('hay', -40, 44, 0.1);
    p.wall('stonefence', [18, 60], [18, 78]).wall('stonefence', [-42, 51], [-14, 51], [2, 3]).wall('stonefence', [-40, 30], [-18, 31], [2]);
    p.strew(['pumpkin'], -28, 40, 7, 12);
    // Over the river: a steading Drakmoor burnt on its way in, and the camp it made of it.
    p.put('hay', 26, -36, 0.2).lay('ruin', 30, -44, 0.2, 6).lay('ruin', 40, -36, 0.7, 5.6).field('ash', 34, -40, 11, 9, 0, true).wall('stonefence', [22, -52], [46, -50], [1, 3]);
    p.flat(-10, -50, 15).wall('palisade', [-30, -38], [-15, -33], [2]).wall('palisade', [-5, -33], [10, -38], [0]).wall('palisade', [-32, -40], [-34, -58], [1]);
    p.of(1).put('watchtower', -17, -36, 0).put('watchtower', 4, -37, 0).put('yurt', -24, -52, 0.15).put('yurt', 4, -56, 0.85).put('yurt', -14, -62, 0);
    p.of().put('catapult', -26, -44, 0.02).put('catapult', 10, -46, 0.98).put('rack', -18, -47, 0.1).put('keg', 1, -44).put('keg', 2.1, -44.6).put('crates', 0, -46.6, 0.2).put('lumber', -4, -60, 0.1).put('target', -36, -48, 0.2);
    L.holds = [[-2, 0], [-2, -30], [36, -4], [36, -32]];
    L.cover = 78;
    L.looks = { tree: [['tree1a', 1.61], ['tree1b', 1.47], ['tree1c', 0.94], ['tree7b', 1.03]], rock: [['rock1', 1.5], ['rock3', 1.7], ['rock2', 1.2]] };
    L.life = { sheep: 16, crow: 10, gull: 5, fish: 5, horse: 4, hare: 5 };
  },
  // Elderhay: a town nobody's lived in since its tree came down, with more trees in it now than houses. (The stump's stood
  // there by the sim, and drawn by woodprops.ts.)
  elderhay(p) {
    const L = p.place;
    p.road(2.4, [0, 100], [7, 62], [-3, 30], [3, 4], [0, -40]).road(1.6, [-3, 30], [-36, 24]).road(1.6, [3, 4], [36, -6]);
    // Its green, where all the towns used to meet: a flag for each of them, and somewhere to sit.
    p.flat(0, -54, 27, 2.6).clear(0, -54, 24).field('paved', 0, -59, 12.5, 12.5, 0, true).field('paved', 0, -34, 3, 14);
    p.dyed('#3fae5a').ring(['columnflag'], 0, -60, 17, 4, 0.1, 0.9).of();
    for (const k of [0.1, 0.32, 0.68, 0.9]) p.lay('bench', Math.sin(k * TAU) * 13, -60 + Math.cos(k * TAU) * 13, k + 0.5);
    // The town, gone green; and what's come up through the floors of it.
    p.dyed('#6f8f3e').put('townhall', -27, -34, 0.18, 0.95).put('home', 22, -30, 0.78).put('house', -15, -10, 0.22).put('home', 17, 10, 0.76).put('tavern', -17, 18, 0.3).put('house', 15, 40, 0.7).put('home', -14, 48, 0.28).of();
    p.lay('ruin', 19, -9, 0.6, 5.8).lay('ruin', -30, 4, 0.2, 5.6).lay('ruin', 30, 26, 0.8, 5.4).lay('ruin', -15, 66, 0.4, 5.4);
    [[19, -9], [-30, 4], [30, 26], [-15, 66], [8, 22], [-6, 40], [6.5, -13], [-9, 4], [11, 56], [-24, -18], [28, -18], [-31, -46], [31, -47], [-22, -66], [23, -68], [0, -80]].forEach(([x, z], i) => p.put(['tree1a', 'tree1b', 'tree7b'][i % 3], x, z, i * 0.37, 1.15 + 0.1 * (i % 4)));
    p.wall('stonefence', [-12, 26], [-12, 38], [1]).wall('stonefence', [11, 14], [11, 32], [0, 3]).wall('fence', [22, -20], [34, -20], [1], 'fencebroken');
    p.put('well', 9, -2, 0.1).put('cart', -8, -14, 0.4).put('postlantern', -6, 16, 0.25).put('postlantern', 7, 34, 0.75).put('postlantern', -5, -28, 0.25).put('postlantern', 5, -28, 0.75);
    p.strew(['bush1', 'bush2', 'bush3'], 0, 10, 26, 18).strew(['bush1', 'bush3'], 0, -30, 20, 8).strew(['flowers'], 0, -58, 17, 9).strew(['bush3', 'stones'], 0, -60, 14, 6);
    L.cover = 100;
    L.kinds = ['tree', 'tree', 'tree', 'rock'];
    L.looks = { tree: [['tree1a', 1.61], ['tree1b', 1.47], ['tree1c', 0.94], ['tree7b', 1.03]], rock: [['rock1', 1.5], ['rock3', 1.7]] };
    L.life = { crow: 8, dove: 12, hare: 8 };
  },
  // The old road through the marsh, sunk to its kerbs, and what was lost along it.
  bog(p) {
    const L = p.place;
    const way: P[] = [[0, 110], [6, 72], [-9, 44], [5, 20], [-5, -6], [10, -32], [-4, -60], [0, -110]];
    L.banks.push({ pts: way, w: 3.2, h: 1.35, bank: 4.5 }, { pts: [[5, 20], [24, 24], [38, 18]], w: 1.8, h: 0.8, bank: 3 }, { pts: [[-5, -6], [-24, -10], [-36, -6]], w: 1.8, h: 0.8, bank: 3 });
    L.cuts.push({ pts: [[-20, 34], [-34, 22]], w: 9, h: -0.42, bank: 8 }, { pts: [[24, 2], [30, -16]], w: 9, h: -0.42, bank: 8 }, { pts: [[-22, -34], [-34, -48]], w: 8, h: -0.42, bank: 8 }, { pts: [[24, 52], [40, 62]], w: 9, h: -0.42, bank: 8 });
    p.road(2.6, ...way).road(1.4, [5, 20], [24, 24], [38, 18]).road(1.4, [-5, -6], [-24, -10], [-36, -6]);
    way.slice(1, -1).forEach(([x, z], i) => p.put('postlantern', x + (i % 2 ? 4.4 : -4.4), z + 3, i % 2 ? 0.75 : 0.25));
    p.put('postlantern', -4, 32, 0.25).put('postlantern', 7.5, -19, 0.75).put('sign', 9.5, 24, 0.9);
    // The bridge, where the road's lowest.
    p.lay('bridge', 2.5, -19, 0.416, 1, 0.12);
    // Wagons that never got through.
    p.put('wagon', 9.5, 12, 0.32).put('merchant', -12, -14, 0.4).put('wagon', 2, -46, 0.72).put('crates', 12, 8.5, 0.2).put('barrel', 7.4, 8).put('barrel', -14.4, -17).strew(['bones', 'sack', 'crate'], 10, 9, 4, 6, 3.4);
    // The mill, given back to the water; the standing stones on their island; the ferryman's.
    p.flat(-36, -6, 9, 0.9).of(0).put('watermill', -38, -6, 0.25).of().put('lumber', -31, -2, 0.1).put('hay', -32, -12);
    p.flat(38, 17, 11, 1.1).ring(['menhir'], 38, 17, 7.5, 8, 0.06, 1.06).put('shrinecandles', 38, 17, 0.75);
    p.lay('docks', -21, 26, 0.12, 5, 0.6).lay('boat', -24, 22, 0.3, 6, 0.02, true).lay('boat', 28, -6, 0.62, 6, 0, true).lay('boat', 32, 58, 0.1, 6, 0, true);
    // Graves dug where the ground would take them, and the tomb they came from.
    for (let i = 0; i < 9; i++) p.put(i % 3 ? 'marker' : 'headstone', -22 + (i % 3) * 3.6, 6 + Math.floor(i / 3) * 4, 0.02 * (i % 4));
    p.flat(8, -58, 8).put('crypt', 14, -60, 0.95).put('postskull', 6, -53, 0.2).put('graveC', 20, -51).put('graveA', 24, -55, 0.1).put('coffinopen', 9, -54, 0.12);
    p.ring(['shrine'], -26, 60, 4, 3);
    L.cover = 82;
    L.kinds = ['tree', 'tree', 'tree', 'rock'];
    L.looks = { tree: [['dead1', 1.25], ['bare1', 1.2], ['tree3b', 1.5], ['dead2', 1.3], ['bare2', 1.4]], rock: [['rock1', 1.4], ['cairn', 0.9], ['rock3', 1.5]] };
    L.life = { crow: 16, frog: 14, fish: 6 };
  },
  // The well that every caravan makes for, in the shadow of a temple the sand has nearly had.
  dunes(p) {
    const L = p.place;
    L.points = [[-10, 48], [-2, 0], [12, -48]];
    L.cuts.push({ pts: [[20, 9], [30, -3]], w: 5.5, h: -0.42, bank: 11 });
    p.road(3, [0, 90], [-10, 48], [-2, 0], [12, -48], [0, -90]).road(2, [-2, 0], [22, -14], [44, -24]);
    for (const [x, z] of [[13, 12], [20, 18], [30, 12], [37, 3], [38, -8], [28, -12], [19, -4], [14, 5], [33, 16], [42, 10], [16, 20], [35, -15]]) L.pieces.push({ m: 'palm', x, z, rot: x * 1.7, s: 0.85 + ((x * 7 + z * 13) % 5) * 0.09 });
    p.of(0).put('yurt', 8, 14, 0.4).of(1).put('yurt', 24, -20, 0.05).of().put('merchant', 6, 8, 0.6).put('crates', 9.5, 7).put('barrel', 11, 8.6).put('postlantern', 6, -7, 0.75);
    // The temple: a court of columns behind a broken front, two obelisks before it, and its god's face.
    p.flat(-32, 0, 17, 4).field('paved', -32, 0, 14, 12);
    for (const z of [-9, -3, 3, 9]) for (const x of [-40, -33, -26]) if (!(x === -33 && z === 3) && !(x === -26 && z === -9)) p.put('column', x, z);
    p.wall('wall', [-46, -13], [-46, 13], [2, 6, 7]).wall('wallbroken', [-45, -14], [-28, -14], [1]).wall('wallbroken', [-45, 14], [-28, 14], [2]).put('altar', -42, 0, 0.25).put('obelisk', -20, 7).put('obelisk', -20, -7).arch(-22.5, 0, 0.25, 1.7);
    p.lay('column', -31, 5.5, 0.2, 1.2, -0.4).strew(['stones'], -30, -2, 14, 7, 0.7, -0.3);
    // The caravan, halted where the fighting caught it.
    p.of(0).put('market', -20, 52, 0.4).put('yurt', -2, 56, 0.6).put('yurt', -24, 44, 0.3).of().put('merchant', -16, 42, 0.2).put('cart', -4, 40, 0.8).put('cart', 1, 46, 0.7).put('crates', -14, 53).put('crates', 0, 51, 0.1).put('hay', -22, 57).put('barrel', -17, 56);
    // What the League came for: something very large, half dug out.
    p.flat(24, -50, 12).put('ribs', 27, -52, 0.1, 1.15).put('ribs', 26, -60, 0.1, 1).put('ribs', 28.5, -44, 0.1, 0.9).put('skull', 30, -35, 0.02, 1.35).of(1).put('scaffold', 36, -50, 0.3).put('yurt', 2, -58, 0.9).put('mine', -28, -56, 0.12);
    p.of().put('lumber', 18, -44, 0.2).put('keg', -20, -50).put('keg', -19, -51).put('keg', 33, -42).put('crates', -22, -48).put('cart', 6, -40, 0.55).put('catapult', 0, -44, 0.03).put('catapult', 20, -38, 0.98);
    p.wall('wallbroken', [40, 34], [52, 24]).wall('wall', [-50, 62], [-36, 66], [1, 3]).put('column', 44, 40).put('column', 36, 36).arch(30, 44, 0.1, 1.5);
    p.put('ship', 46, 62, 0.13, 0.9);
    L.cover = 58;
    L.kinds = ['rock', 'cactus', 'rock', 'cactus', 'rock'];
    L.looks = { rock: [['rock4', 1.25], ['rock1', 1.5], ['rock2', 1.1]] };
    L.life = { vulture: 6, horse: 5, hare: 5 };
  },
  // The Hollow King's yard: his people's graves, and the roofless church he's under.
  crypt(p, r) {
    const L = p.place;
    p.road(2.4, [0, 100], [0, 46], [0, -12]).road(1.6, [0, 26], [-34, 20], [-44, -20]).road(1.6, [0, 26], [36, 14]);
    // The church: nave, transepts, and the king's altar at the end of it.
    p.flat(0, -40, 32, 4.4).field('paved', 0, -38, 12, 27).field('paved', 0, -46, 24, 6);
    p.wall('wallarch', [-12, -13], [-12, -39], [2]).wall('wallarch', [12, -13], [12, -39], [1, 4]).wall('wallarch', [-12, -53], [-12, -66], [], 'wallbroken').wall('wallarch', [12, -53], [12, -66], [1], 'wallbroken');
    p.wall('wallbroken', [-12, -39], [-24, -39], [1]).wall('wall', [-24, -39], [-24, -53], [2]).wall('wallarch', [-24, -53], [-12, -53]).wall('wallarch', [12, -39], [24, -39]).wall('wall', [24, -39], [24, -53], [1, 2]).wall('wallbroken', [24, -53], [12, -53], [0]).wall('wallarch', [-12, -66], [12, -66], [2]);
    for (const z of [-18, -25, -32, -57]) for (const x of [-6, 6]) if (!(x === 6 && z === -25)) p.put(z === -57 ? 'columnflag' : 'column', x, z);
    p.lay('column', 5, -26, 0.13, 1.25, -0.5).put('altar', 0, -61).put('coffin', -4.6, -61, 0.05).put('coffinopen', 4.8, -60, 0.95).put('shrinecandles', -9, -61).put('shrinecandles', 9, -61).arch(0, -13, 0, 2.1).put('postskull', -6.6, -10, 0.3).put('postskull', 6.6, -10, 0.7);
    p.strew(['stones'], 0, -40, 18, 8, 0.55, -0.25).strew(['skull', 'bones'], 0, -58, 8, 8, 0.8);
    p.of(1).put('towerB', -21, -21, 0.05).of();
    // The yard, railed.
    p.flat(0, 26, 12).wall('fence', [-30, 46], [-4, 46], [3], 'fencebroken').wall('fence', [4, 46], [30, 46], [2], 'fencebroken').wall('fence', [-30, 46], [-30, 4], [4, 5], 'fencebroken').wall('fence', [30, 46], [30, 4], [2, 7, 8], 'fencebroken').arch(0, 46, 0, 1.5, 'archgate');
    const stones = ['graveA', 'graveB', 'headstone', 'graveC'];
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() < 0.86) p.put(stones[(i * 3 + j) % 4], side * (8.5 + i * 5.2), 40 - j * 7.4, 0.02 * (r() - 0.5) * 4);
    p.put('crypt', -42, 34, 0.25).put('crypt', 42, 28, 0.75).put('crypt', -40, 8, 0.2).put('shrinecandles', -5, 30, 0.2).put('shrinecandles', 5, 20, 0.8).put('postlantern', -4.4, 38, 0.25).put('postlantern', 4.4, 10, 0.75).put('postlantern', 4.4, 54, 0.75).put('postlantern', -4.4, 0, 0.25);
    p.put('coffin', 14, 1, 0.1).put('coffinopen', 17, 3, 0.3).put('wagon', 36, 4, 0.3).put('ribs', -44, -46, 0.2, 0.8).put('skull', 44, -34, 0.9, 0.9).wall('wall', [34, -14], [50, -18], [1, 4]).wall('wallslope', [-50, -8], [-36, -10], [1]);
    L.cover = 58;
    L.kinds = ['tree', 'tree', 'rock', 'pillar'];
    L.looks = { tree: [['dead1', 1.4], ['autumn', 0.95], ['bare1', 1.25], ['dead2', 1.4]], rock: [['rock1', 1.4], ['cairn', 1]], pillar: [['column', 1.25], ['menhir', 1.2]] };
    L.life = { crow: 14, bat: 14 };
  },
  // The one road over the mountain, and the Clans' fort across it.
  pass(p) {
    const L = p.place;
    L.points = [[-6, 48], [4, 2], [-2, -48]];
    p.road(2.8, [0, 90], [-6, 48], [4, 2], [-2, -48], [0, -90]);
    // The Clans' winter village.
    p.flat(-6, 50, 17).of(0).put('tavern', -22, 56, 0.35).put('house', -20, 42, 0.25).put('house', 11, 56, 0.68).put('home', 13, 43, 0.75).put('home', -10, 64, 0.5).put('icespire', 26, 50, 0.7);
    p.of().put('lumber', -14, 37, 0.1).put('lumber', -13.6, 39, 0.1).put('stonepile', 20, 38).put('postlantern', -1, 41, 0.7).put('postlantern', -12, 55, 0.3).put('barrel', 7, 60).put('cart', 4, 62, 0.4).put('rack', 5, 40, 0.8).put('target', 24, 62, 0.6).put('target', 27, 60, 0.6);
    // The fort: a log wall from cliff to cliff with three ways through, and stands for bowmen.
    p.flat(4, 4, 14).wall('palisade', [-56, -8], [-42, -11]).wall('palisade', [-33, -12], [-18, -12]).wall('palisade', [-10, -12], [-2, -12]).wall('palisade', [9, -12], [20, -12]).wall('palisade', [28, -12], [36, -11]).wall('palisade', [45, -10], [56, -7]);
    p.of(0).put('watchtower', -4, -8.5, 0.5).put('watchtower', 11, -8.5, 0.5).put('watchtower', -30, -8, 0.5).put('watchtower', 32, -8, 0.5).put('barracks', 19, 9, 0.72).put('yurt', -14, 8, 0.3).put('smithy', -26, 6, 0.3);
    p.of().put('keg', 13, -2).put('keg', 14, -2.8).put('crates', -9, -2, 0.1).put('rack', 7, 12, 0.6).put('cannon', -7.4, -7.6, 0.5).put('cannon', 14.6, -7.4, 0.5).put('lumber', -20, -6, 0.02).put('stonepile', 25, -4);
    // A tarn, frozen hard, and Aurelia's lines beyond.
    p.flat(-34, -34, 12, 1.7).field('ice', -34, -34, 13, 10, 0, true).lay('boat', -31, -33, 0.2, 6, -0.12).flat(-2, -50, 15);
    p.of(1).put('yurt', -16, -54, 0.1).put('yurt', 12, -55, 0.9).put('yurt', -10, -62, 0).put('tower', 24, -46, 0.95).put('yurt', 6, -64, 0);
    p.of().wall('palisade', [-20, -37], [-9, -34]).wall('palisade', [6, -34], [17, -37]).put('catapult', -17, -44, 0.03).put('catapult', 14, -45, 0.97).put('cannon', -6, -37, 0.02).put('cannon', 3, -37, 0.98).put('wagon', 20, -58, 0.4).put('keg', 9, -47).put('keg', 10, -46.4).put('crates', -21, -49);
    p.put('cragB', 42, 24, 0.1, 1.3).put('cragC', -44, 26, 0.3, 1.2).put('crag', 46, -32, 0.6, 1.3).put('menhir', 30, 26).put('menhir', 33, 29);
    L.holds = [[4, -10], [24, -10], [-14, -10], [-38, -10], [40, -9]];
    L.cover = 84;
    L.kinds = ['tree', 'tree', 'tree', 'rock', 'crystal'];
    L.looks = { tree: [['fir2', 1.19], ['fir3', 0.9], ['fir1', 1.54], ['pine', 0.75]], rock: [['rock1', 1.5], ['rock4', 1.3], ['rock3', 1.6]] };
    L.life = { hare: 10, crow: 6, horse: 4 };
  },
  // Where the Clans' first kings lie: ringed stones, a ship the ice never gave back, and the door that's come open.
  nest(p) {
    const L = p.place;
    p.road(2, [0, 100], [0, 44], [2, 6], [0, -36]);
    L.hills.push({ x: 0, z: -64, r: 20, h: 8.5 }, { x: -40, z: -38, r: 9, h: 4 }, { x: 42, z: -52, r: 9, h: 4.4 }, { x: 40, z: 44, r: 9, h: 4 });
    p.flat(0, -39, 7, 3.2).put('mine', 0, -46, 0, 1.15).put('postskull', -6.5, -36, 0.25).put('postskull', 6.5, -36, 0.75).put('shrinecandles', -7.5, -41).put('shrinecandles', 7.5, -41).strew(['skull', 'bones'], 0, -35, 6, 9, 0.8);
    // The ring.
    p.flat(0, -8, 19, 2.6).ring(['menhir'], 0, -8, 15, 13, 0.04, 1.04, 1.15).put('altar', 0, -8).put('shrine', -5, -12).put('shrine', 5, -12);
    // The ship, the lake it's in, and the bones of whatever stopped it.
    p.flat(-38, 12, 17, 1.2).field('ice', -38, 12, 18, 16, 0, true).put('ship', -38, 12, 0.36).put('barrel', -28, 18).put('crates', -29, 5).lay('docks', -25, 28, 0.62, 5, 0.4);
    p.flat(38, -8, 13).put('ribs', 38, -6, 0.42, 1.3).put('ribs', 33.5, -13, 0.4, 1.1).put('ribs', 42, 2, 0.44, 1.05).put('skull', 28, -20, 0.95, 1.6);
    for (let i = 0; i < 10; i++) p.put(['marker', 'graveC', 'headstone', 'graveB'][i % 4], 16 + (i % 5) * 4, 24 + Math.floor(i / 5) * 5, 0.5);
    p.put('coffinopen', 14, 18, 0.1).put('coffin', 24, 17, 0.2).of(0).put('yurt', -10, 52, 0.4).put('yurt', 12, 50, 0.6).of().put('lumber', 4, 56, 0.1).put('cart', -4, 58, 0.8).put('postlantern', -4, 40, 0.25).put('postlantern', 4, 24, 0.75).put('cragB', -46, -10, 0.2, 1.2).put('icespire', 24, -40, 0.9).put('icespire', -24, -26, 0.1);
    L.cover = 70;
    L.kinds = ['tree', 'crystal', 'rock', 'tree', 'crystal'];
    L.looks = { tree: [['bare1', 1.2], ['fir2', 1.12], ['dead1', 1.3], ['bare3', 1.1]], rock: [['rock1', 1.5], ['cairn', 1], ['rock4', 1.3]] };
    L.life = { crow: 12, hare: 5, bat: 6 };
  },
  // Eskerfell, eleven winters after it was burned: one road up to it, what's left of the walls, the well, and the stone.
  // (`holds`: where Speaker Rime sets out from, each place she stops, and where she's going: see stalk.ts.)
  eskerfell(p) {
    const L = p.place;
    L.holds = [[-3, 48], [5, 30], [-4, 11], [4, -8], [0, -29]];
    p.road(2.4, [0, 100], [-6, 64], [-3, 48], [5, 30], [-4, 11], [4, -8], [0, -29]);
    p.put('sign', 1, 50, 0.1).put('postlantern', -13, 56, 0.3).wall('stonefence', [-14, 52], [-10, 36], [1]).wall('stonefence', [12, 44], [14, 30], [2]).put('cart', 11, 37, 0.35);
    p.flat(2, 2, 24);
    // Marta's, by the road; the baker's; and the rest of them.
    p.put('wallbroken', 13, 27, 0.25).put('wallslope', 10.5, 23, 0.02).put('wallbroken', 17, 24, 0.27).lay('rubble', 14, 25, 0.3, 1);
    p.put('wallbroken', -13, 13, 0.25).put('wallarch', -10.6, 8, 0.02).put('wallslope', -15, 7.4, 0.5).lay('stones', -13, 10, 0.1, 1).put('barrel', -9, 13.4);
    p.lay('ruin', 18, 6, 0.8, 5).lay('ruin', -20, -6, 0.2, 5).lay('ruin', 20, -13, 0.6, 5).lay('ruin', -14, -20, 0.35, 4.6);
    p.put('wallbroken', 13, 4, 0.22).put('wallbroken', -15, -4, 0.28).put('wallslope', 15, -11, 0.7).put('wallslope', -10, -17, 0.1);
    p.field('ash', 14, 25, 5, 4, 0, true).field('ash', -13, 10, 5, 4, 0, true).field('ash', 18, 6, 6, 5, 0, true).field('ash', -20, -6, 6, 5, 0, true);
    p.put('dead1', 9, 16).put('dead2', -7, 20).put('dead1', -9, -6).put('dead2', 12, -18);
    p.put('well', 7.6, -8, 0.7);
    // The stone, and a ring of small ones.
    p.flat(0, -33, 11, 3.4).put('obelisk', 0, -34, 0, 0.62).put('shrinecandles', -3, -32.4, 0.05).put('shrinecandles', 3, -32.4, 0.95);
    for (let i = 0; i < 12; i++) p.put(['headstone', 'marker', 'graveC'][i % 3], Math.sin((i / 11 - 0.5) * 4) * 9.5, -34 - Math.cos((i / 11 - 0.5) * 4) * 7, 0);
    p.put('fir3', -13, -37, 0, 1.2).put('fir3', 13, -38, 0, 1.3).put('cragB', -44, 14, 0.3, 1.2).put('cragC', 44, -16, 0.6, 1.2);
    L.cover = 120;
    L.kinds = ['tree', 'tree', 'tree', 'rock'];
    L.looks = { tree: [['fir2', 1.19], ['fir3', 0.9], ['fir1', 1.54], ['dead1', 1.3]], rock: [['rock1', 1.5], ['rock4', 1.3]] };
    L.life = { hare: 4, crow: 5 };
  },
  // The Concord's Record House, out in the woods: a railed yard, three buildings full of copies, and things to hide behind.
  // It's crept round one night (search.ts), and burned down on another (embers.ts), with the same doors and the same gate.
  recordhouse(p, r) {
    const L = p.place;
    L.spots = {
      start: [[-3, 47]],
      // (At each of the three doors; and the gap in the rails at the back.)
      finds: [[-11.6, 12], [11.6, -8], [0, -28.4]],
      doors: [[-19, 12], [19, -8], [0, -38]],
      out: [[21, -47]],
      // Where each guard walks, up and down.
      r0: [[-7, 25], [-10, 12], [-7, 0]],
      r1: [[16, 25], [4, 19], [12, 8]],
      r2: [[7, 4], [10, -8], [6, -20]],
      r3: [[-22, -6], [-10, -11], [-2, -10]],
      r4: [[-15, -26], [-1, -25], [13, -26]],
      r5: [[22, -22], [23, -34], [12, -37]],
      cart: [[0, 25]],
      boxes: [[-11.4, 16.5], [-11.4, 7], [11.4, -4], [11.4, -12.6], [4.6, -28], [-5, -28]],
      // (Where Selwyn's people come in.)
      ways: [[-26, -24], [27, 10], [21, -44], [-4, 38], [4, -2]],
    };
    p.road(2.2, [-6, 100], [-3, 47], [0, 31], [0, 4], [0, -28]).road(1.5, [0, 12], [-12, 12]).road(1.5, [0, -8], [12, -8]).road(1.3, [2, -26], [18, -38], [21, -47], [30, -70]);
    p.flat(0, 8, 27).flat(0, -22, 27).field('paved', 0, -4, 6, 6, 0, true).field('paved', 0, -28, 9, 3.4);
    p.dyed('#5b6f8f').put('house', -19, 12, 0.25, 0.92).put('house', 19, -8, 0.75, 0.92).dyed('#8a3f3a').put('townhall', 0, -38, 0, 0.9).of();
    // The rails, with a gate in the front of them and a gap at the back.
    p.wall('fence', [-30, 31], [-4, 31]).wall('fence', [4, 31], [30, 31]).wall('fence', [-30, 31], [-30, -47]).wall('fence', [30, 31], [30, -47]).wall('fence', [-30, -47], [17.5, -47]).wall('fence', [24.5, -47], [30, -47]);
    p.arch(0, 31, 0, 2.2).put('postlantern', -5.4, 33, 0.25).put('postlantern', 5.4, 33, 0.75).put('sign', 6, 41, 0.9);
    // What there is to keep behind.
    p.wall('stonefence', [-3.4, 22], [-3.4, 9]).wall('stonefence', [2.6, 10], [2.6, -3]).wall('stonefence', [-15, -3], [-4, -3.6]).wall('stonefence', [-9, -17], [6, -17]).wall('stonefence', [15, -21], [15, -33]);
    p.put('crates', -14, 20.6, 0.1).put('crates', -12.6, 21.4, 0.3, 0.8).put('crates', 14.6, 0.6, 0.6).put('crates', 7, 13, 0.2).put('crates', 8.6, 12.6, 0.5, 0.8).put('crates', -8, -31, 0.4).put('crates', 9, -30.4, 0.8).put('barrel', -13.4, 4).put('barrel', 14, -15).put('barrel', 7.6, -30.8);
    p.put('wagon', 6, 23, 0.4).put('cart', -20, -14, 0.3).put('lumber', -23, 0, 0.24).put('lumber', 22, 5, 0.27).put('stonepile', 24, 20).put('stonepile', -20, -20).put('well', 0, -4, 0.1, 0.9).put('postlantern', -9, -23, 0.25).put('postlantern', 9, -23, 0.75).put('postlantern', -9.6, 17.6, 0.5, 0.9).put('postlantern', 9.6, -1, 0.5, 0.9);
    // An orchard gone wild, and hedges against the walls.
    p.put('tree1a', -23, 24, 0.3).put('autumn', 22, 25, 0.1).put('tree1b', -23, -31, 0.6).put('autumn', -12, -41, 0.2).put('tree1a', 13, -42, 0.8).put('autumn', 24, -13.5, 0.5).put('tree7b', -24, 4.6, 0.4);
    for (const [x, z] of [[-14, 26], [10, 27], [-26, 14], [26, -2], [-26, -40], [6, -43], [-6, -43], [-17, -8], [17, 12]]) p.lay(['bush1', 'bush2', 'bush3'][Math.floor(r() * 3)], x, z, r(), 1.1);
    p.strew(['flowers'], -18, 26, 5, 5).strew(['flowers'], 22, 16, 5, 4).strew(['crate', 'sack'], 0, -31, 5, 3).lay('bench', 4.6, 3, 0.75).lay('bench', -6, -28.6, 0);
    p.clear(0, 14, 32).clear(0, -26, 34).clear(-3, 47, 5);
    p.put('cragC', -46, 16, 0.3, 1.1).put('cragB', 47, -30, 0.6, 1.1).put('menhir', 12, 58).put('menhir', -14, 62);
    L.cover = 150;
    L.kinds = ['tree', 'tree', 'tree', 'tree', 'rock'];
    L.looks = { tree: [['tree1a', 1.2], ['fir2', 1.19], ['autumn', 0.95], ['fir1', 1.5]], rock: [['rock1', 1.4], ['rock4', 1.2]] };
    L.life = { hare: 5, bat: 8, crow: 4 };
  },
  // The Kings' Hill, above the old crypt: a processional way up it, a tomb at every turn, and the guards he had carved.
  // (`tombs`: where you stand to read each one, from the bottom to the top. `guards`: the statues, in the order they wake.)
  kingshill(p, r) {
    const L = p.place;
    const at: P[] = [[-14, 54], [14, 42], [-14, 27], [14, 15], [-14, 0], [14, -12], [-14, -27]];
    L.spots = {
      start: [[0, 76]],
      tombs: [...at.map(([x, z]): P => [x * 0.5, z]), [0, -79]],
      guards: [[-5, 36], [5, 34], [-5, 31], [-5, -6], [5, -4], [-5, -18], [5, -20], [-6, -37], [6, -37], [-6, -44], [6, -44]],
    };
    const way: P[] = [[0, 100], [0, 76], [0, 48], [0, 20], [0, -8], [0, -36], [0, -80]];
    p.road(3.2, ...way);
    for (const [x, z] of at) p.flat(x, z, 8).road(1.6, [0, z], [x * 0.6, z]).field('paved', x * 0.72, z, 3.4, 3.2).put('crypt', x * 1.12, z, x < 0 ? 0.25 : 0.75).put('tomb', x * 0.72, z, x < 0 ? 0.25 : 0.75).put('shrinecandles', x * 0.78, z + 4, x < 0 ? 0.25 : 0.75).put('columnflag', x * 0.72, z - 4.4);
    // The way up, lined.
    for (const z of [68, 61]) for (const k of [-1, 1]) p.put('obelisk', 7 * k, z, 0, 0.5);
    p.arch(0, 64.5, 0, 2);
    for (const z of [47, 21, 7, -33]) for (const k of [-1, 1]) p.put('postlantern', 4.6 * k, z, 0.5 - 0.25 * k);
    p.wall('stonefence', [-24, 62], [-24, 34], [3]).wall('stonefence', [24, 60], [24, 26], [2]).wall('stonefence', [-24, 18], [-24, -14], [1, 4]).wall('stonefence', [24, 6], [24, -26], [3]);
    // The top: a round court, columns about it, and the one tomb that oughtn't to be there yet.
    p.flat(0, -62, 21).field('paved', 0, -62, 17, 17, 0, true).ring(['column', 'column', 'columnflag'], 0, -62, 19, 13, 0.06, 0.44).ring(['column', 'columnflag', 'column'], 0, -62, 19, 13, 0.56, 0.94);
    p.flat(0, -84, 10).put('church', 0, -91, 0, 0.8).put('tomb', 0, -82, 0, 1.2).put('shrinecandles', -5, -83).put('shrinecandles', 5, -83).dyed('#e0b13c', 'gilt').put('obelisk', -9, -82, 0, 0.62).put('obelisk', 9, -82, 0, 0.62).of();
    // Older graves on the slopes, and the trees somebody still trims.
    const old = ['graveA', 'headstone', 'graveB', 'marker', 'graveC'];
    for (const [x, z] of [[-34, 44], [34, 34], [-36, 8], [36, -4], [-34, -34]]) for (let i = 0; i < 7; i++) p.put(old[i % 5], x + ((i % 4) - 1.5) * 4.2, z + (Math.floor(i / 4) - 0.5) * 6, 0.02 * (r() - 0.5) * 4);
    for (const z of [58, 34, 9, -18]) for (const k of [-1, 1]) p.put('fir3', 21 * k, z + 3 * k, r(), 0.9);
    for (const [x, z] of [[-9, 47], [9, 34], [-9, 20], [9, 7], [-9, -7], [9, -19]]) p.lay('bush2', x, z, r(), 1).lay('flowers', x * 1.2, z + 2, r()).lay('flowers', x * 1.5, z - 2, r());
    p.strew(['stones'], 0, -62, 17, 6, 0.5, -0.25).put('ribs', 42, -48, 0.2, 0.8).put('cragB', -48, -56, 0.2, 1.2).put('cragC', 48, 58, 0.6, 1.1).put('wagon', 5, 80, 0.35);
    for (const [, z] of way) p.clear(0, z, 9);
    p.clear(0, -62, 24);
    L.cover = 84;
    L.kinds = ['tree', 'tree', 'tree', 'rock', 'pillar'];
    L.looks = { tree: [['fir3', 0.9], ['autumn', 0.95], ['tree1b', 1.1], ['fir2', 1.1]], rock: [['rock1', 1.4], ['cairn', 1]], pillar: [['menhir', 1.2], ['column', 1.25]] };
    L.life = { crow: 10, dove: 8, hare: 6 };
  },
  // Inside Emeric Lorne's head (see mind.ts): the crypt he's really in, and round it, each off by itself in the mist, what
  // he remembers. (`holds`: the village and the three children in it; where he was given the first license; the top of
  // the street and the bottom; the seat, and the barrel by it.)
  mind(p) {
    const L = p.place;
    L.holds = [[0, 72], [-12, 78], [7, 83], [12, 66], [-38, 27], [37, 43], [37, 5], [0, -85], [8, -80]];
    // The church, as it is (see `crypt`).
    p.flat(0, -40, 32, 4.4).field('paved', 0, -38, 12, 27).field('paved', 0, -46, 24, 6);
    p.wall('wallarch', [-12, -13], [-12, -39], [2]).wall('wallarch', [12, -13], [12, -39], [1, 4]).wall('wallbroken', [-12, -39], [-24, -39], [1]).wall('wallarch', [-24, -53], [-12, -53]).wall('wallarch', [12, -39], [24, -39]).wall('wallbroken', [24, -53], [12, -53], [0]).wall('wallarch', [-12, -66], [12, -66], [2]);
    for (const z of [-18, -25, -32, -57]) for (const x of [-6, 6]) if (!(x === 6 && z === -25)) p.put(z === -57 ? 'columnflag' : 'column', x, z);
    p.put('altar', 0, -61).put('coffin', -4.6, -61, 0.05).put('coffinopen', 4.8, -60, 0.95).put('shrinecandles', -9, -61).put('shrinecandles', 9, -61).arch(0, -13, 0, 2.1).put('postskull', -6.6, -10, 0.3).put('postskull', 6.6, -10, 0.7).strew(['skull', 'bones'], 0, -58, 8, 8, 0.8);
    // A village in Karrow, before there was a Concord: a green, and houses all round it (they're on fire: see mind.ts).
    p.flat(0, 72, 24, 3).field('ash', 0, 72, 9, 9, 0, true);
    [0.1, 0.22, 0.34, 0.45, 0.56, 0.68, 0.8, 0.91].forEach((a, i) => p.put(['home', 'house', 'home', 'tavern'][i % 4], Math.sin(a * TAU) * 20.5, 72 + Math.cos(a * TAU) * 20.5, a + 0.5));
    p.put('well', -5, 64, 0.2).put('cart', 9, 74, 0.4).put('hay', -14, 71, 0.1).put('barrel', 13, 78).put('crates', -8, 84, 0.3); // (Nothing underfoot: everybody's stood about on it.)
    // A hilltop, afterwards, and the house he came home to.
    p.flat(-38, 27, 14, 4).field('meadow', -38, 27, 11, 11, 0, true).put('home', -38, 13, 0).put('stonefence', -47, 24, 0.25).put('stonefence', -29, 24, 0.25).put('postlantern', -43, 34, 0.4).put('postlantern', -33, 34, 0.6).put('autumn', -46, 17, 0, 1.2).put('autumn', -29, 17, 0, 1.2).put('tree1a', -48, 31).put('tree1b', -28, 32).put('barrel', -34, 17.6);
    // The street, and what's at the bottom of it: a door, a sign, and a well with a bucket that never hung straight.
    p.flat(37, 24, 25, 3).field('paved', 37, 24, 4, 23).road(1.6, [37, 46], [37, 3]);
    [38, 28, 18, 8].forEach((z, i) => p.put(['house', 'home', 'tavern', 'home'][i], 27.6, z, 0.25).put(['home', 'house', 'home', 'house'][i], 46.4, z, 0.75));
    for (const [x, z] of [[33, 33], [41, 23], [33, 13]]) p.put('postlantern', x, z, x < 37 ? 0.25 : 0.75);
    p.put('home', 37, -3.4, 0).put('sign', 40.4, 3.4, 0.05).put('well', 32.8, 4.6, 0.8);
    // And the middle of it: bits of all of them, and nothing in the right place.
    p.flat(0, -85, 15, 5).field('paved', 0, -85, 12, 12, 0, true);
    [0.12, 0.24, 0.37, 0.5, 0.63, 0.76, 0.88].forEach((a, i) => p.put(['column', 'menhir', 'columnflag', 'column'][i % 4], Math.sin(a * TAU) * 13.6, -85 + Math.cos(a * TAU) * 13.6, a + 0.5));
    p.put('barrel', 8.9, -81.2).put('sign', -9.5, -78, 0.1).put('postlantern', -11, -88, 0.2).put('wallarch', 0, -98.2, 0).lay('column', -5, -95, 0.13, 1.25, -0.5).lay('ruin', 15, -95, 0.4, 5).lay('ruin', -16, -96, 0.7, 5);
    p.clear(0, 72, 26).clear(-38, 27, 15).clear(37, 24, 26).clear(0, -85, 17);
    L.cover = 70;
    L.kinds = ['tree', 'tree', 'pillar', 'rock'];
    L.looks = { tree: [['dead1', 1.4], ['bare1', 1.25], ['dead2', 1.4]], rock: [['rock1', 1.4], ['cairn', 1]], pillar: [['column', 1.25], ['menhir', 1.2]] };
    L.life = {};
  },
  // Drakmoor's gate, and the wall it's in: two towers, two breaches, and a town behind.
  gate(p) {
    const L = p.place;
    L.points = [[8, 48], [0, 4], [-6, -48]];
    p.road(3.2, [0, 90], [8, 48], [0, 4], [0, -30], [-6, -48], [0, -90]).road(1.8, [0, 4], [-38, 0], [-38, -28], [-6, -48]).road(1.8, [0, 4], [38, 0], [38, -28], [-6, -48]);
    // The wall. (Its line is level, or it'd stand in steps.)
    for (const x of [-52, -39, -26, -13, 0, 13, 26, 39, 52]) p.flat(x, -14, 8, 5.4);
    p.of(1).wall('rampart', [-64, -14], [-46, -14]).wall('rampart', [-32, -14], [-10.4, -14]).wall('rampart', [10.4, -14], [32, -14]).wall('rampart', [46, -14], [64, -14]);
    p.put('towerB', -8, -14, 0, 1.08).put('towerB', 8, -14, 0, 1.08).put('towerbase', -32.4, -15, 0).put('towerbase', 32.4, -15, 0).put('towerbase', -21, -16.6, 0).put('towerbase', 21, -16.6, 0).put('towerbase', -46, -15, 0).put('towerbase', 46, -15, 0);
    p.of().arch(0, -14, 0, 2.5);
    for (const x of [-39, 39]) p.strew(['stones', 'rubble'], x, -14, 7, 7, 0.75, -0.5).lay('ladder', x + 9, -10.4, 0.5, 7);
    p.put('stonepile', -34.6, -9).put('stonepile', 36, -8.6);
    // Outside: the League's works, and what's left of the houses that stood under the wall.
    p.lay('ruin', -22, 4, 0.3, 6).lay('ruin', 22, 6, 0.8, 6).lay('ruin', -44, 14, 0.1, 6).field('ash', -22, 5, 9, 8, 0, true).field('ash', 23, 6, 9, 8, 0, true).field('mud', 0, 26, 40, 9).wall('wallslope', [28, 14], [40, 16]);
    p.flat(8, 48, 16).wall('palisade', [-36, 22], [-22, 20], [1]).wall('palisade', [-8, 19], [-2, 19]).wall('palisade', [6, 19], [14, 20]).wall('palisade', [22, 20], [38, 23], [1]);
    p.put('catapult', -28, 30, 0.5, 1.15).put('catapult', -14, 29, 0.5, 1.15).put('catapult', 20, 30, 0.5, 1.15).put('catapult', 34, 31, 0.5, 1.15).put('stonepile', -21, 33).put('stonepile', 27, 34).put('keg', -10, 33).put('keg', -11, 34).put('keg', 16, 34);
    p.of(0).put('scaffold', -44, 34, 0.45).put('yurt', -6, 56, 0.5).put('yurt', 22, 56, 0.6).put('yurt', 24, 44, 0.7).put('watchtower', -4, 36, 0.5).put('watchtower', 14, 36, 0.5).of().put('lumber', -36, 38, 0.1).put('lumber', -36, 40, 0.1).put('rack', 14, 54, 0.6).put('cart', -14, 46, 0.4).put('wagon', 30, 52, 0.3).put('crates', 2, 58);
    // Inside: streets.
    p.flat(-6, -50, 18, 6.4).field('paved', -6, -48, 11, 11, 0, true).of(1).put('barracks', 14, -42, 0.8).put('church', -24, -46, 0.25).put('tavern', 12, -60, 0.85).put('house', -22, -60, 0.15).put('house', -34, -38, 0.2).put('home', 28, -32, 0.9).put('house', 30, -52, 0.8).put('home', -42, -54, 0.2).put('smithy', -16, -30, 0.2).put('market', 6, -31, 0.95);
    p.flat(-34, -78, 12).put('castle', -34, -80, 0.08).put('tower', 36, -74, 0.95).of().put('well', -14, -52).put('postlantern', -3, -30, 0.3).put('postlantern', 4, -38, 0.7).put('keg', 20, -28).put('keg', 21, -29).put('keg', -26, -26).put('barrel', -24.8, -25.4).put('cannon', -5, -23, 0).put('cannon', 5.4, -23, 0).put('cart', 2, -56, 0.3).put('hay', 34, -40);
    L.holds = [[0, -14], [-39, -14], [39, -14]];
    L.cover = 40;
    L.kinds = ['tree', 'rock', 'tree', 'wall'];
    L.looks = { tree: [['bare1', 1.2], ['dead1', 1.35], ['autumn', 0.9]], rock: [['rock1', 1.4], ['rock4', 1.2]] };
    L.life = { crow: 14, vulture: 5, horse: 4 };
  },
  // Where the war broke the world: a fortress that stood on one piece of land, and now stands on five.
  sundering(p) {
    const L = p.place;
    L.points = [[-8, 48], [0, 0], [10, -48]];
    L.cuts.push(
      { pts: [[-80, 34], [-46, 22], [-30, 27], [-17, 17], [-14, 6]], w: 3.4, h: -1.2, bank: 3.6 },
      { pts: [[80, 26], [48, 30], [34, 18], [18, 20]], w: 3.4, h: -1.2, bank: 3.6 },
      { pts: [[-80, -30], [-50, -20], [-36, -27], [-18, -19]], w: 3.4, h: -1.2, bank: 3.6 },
      { pts: [[80, -36], [52, -22], [38, -28], [24, -14], [14, -10]], w: 3.4, h: -1.2, bank: 3.6 },
      { pts: [[-60, 78], [-34, 66], [-28, 72]], w: 3, h: -1.2, bank: 3.6 },
      { pts: [[60, -80], [36, -66], [30, -74]], w: 3, h: -1.2, bank: 3.6 },
    );
    p.road(2.6, [0, 90], [-8, 48], [0, 0], [10, -48], [0, -90]);
    // The keep, in pieces.
    p.flat(0, 0, 13, 5.6).field('paved', 0, 0, 12, 12, 0.1, true).of(1);
    p.put('towerbase', -11, 9.6, 0.1).put('towerbase', 12, 8.5, 0.9).put('towerB', 12.5, -7, 0.6).put('rampart', -1, 13.5, 0.02, 0.8).put('rampart', 14.6, 1, 0.27, 0.8);
    p.of().wall('wallbroken', [-14, 5], [-13, -7]).wall('wall', [-9, -12], [-2, -14], [1]).arch(4.6, -13, 0.03, 1.7).put('column', -6, 5).put('column', 6, 5).put('column', -6, -6).put('altar', 0, -7);
    p.strew(['stones', 'rubble'], 0, 0, 18, 9, 0.6, -0.45);
    // Ships the sea brought in with it, and set down.
    p.put('ship', -40, 4, 0.2, 1).put('ship', 42, 2, 0.7, 1.05).put('ship', 30, -40, 0.42, 0.85);
    p.put('ribs', -30, -42, 0.1, 1.3).put('ribs', -27, -52, 0.08, 1.1).put('skull', -33, -31, 0.03, 1.7).put('obelisk', 28, 40, 0, 1).put('obelisk', -36, 48, 0, 0.9).put('obelisk', 34, 56, 0, 1.1);
    p.of(0).put('yurt', -20, 54, 0.4).put('yurt', 4, 57, 0.6).put('yurt', -10, 62, 0.5).of().put('cannon', -14, 38, 0.5).put('cannon', -2, 37, 0.5).put('catapult', 8, 40, 0.5).put('keg', 6, 46).put('keg', 7, 46.6).put('crates', -18, 46).put('rack', 0, 53, 0.6);
    p.of(1).put('yurt', 22, -56, 0.9).put('yurt', -2, -57, 0.1).put('yurt', 12, -63, 0).of().put('cannon', 4, -37, 0).put('cannon', 16, -38, 0).put('catapult', -6, -42, 0).put('keg', -4, -50).put('keg', -5, -50.6).put('crates', 20, -48).put('rack', 2, -52, 0.1);
    p.put('cragB', -48, 40, 0.2, 1.1).put('cragC', 48, -52, 0.4, 1.2).put('crag', 50, 44, 0.7, 1);
    L.cover = 58;
    L.kinds = ['rock', 'crystal', 'tree', 'crystal', 'rock'];
    L.looks = { tree: [['bare1', 1.3], ['bare2', 1.5], ['dead1', 1.4]], rock: [['rock4', 1.4], ['rock1', 1.6], ['rock2', 1.2]] };
    L.life = { vulture: 6, crow: 8 };
  },
};

/** A battlefield's plan, the way round this battle finds it. */
export function placeFor(contract: string, r: () => number, mirror: boolean): Place | null {
  const plan = PLANS[contract];
  if (!plan) return null;
  const p = new Plan(r);
  plan(p, r);
  const L = p.place;
  if (mirror) {
    L.mirrored = true;
    for (const o of [...L.pieces, ...L.decor]) (o.x = -o.x), (o.rot = -o.rot);
    for (const o of [...L.flats, ...L.hills, ...L.clear]) o.x = -o.x;
    for (const o of L.fields) (o.x = -o.x), (o.rot = -(o.rot ?? 0));
    for (const o of [...L.cuts, ...L.banks, ...L.roads]) o.pts = o.pts.map(([x, z]) => [-x, z]);
    if (L.points) L.points = L.points.map(([x, z]) => [-x, z]);
    L.holds = L.holds.map(([x, z]) => [-x, z]);
    for (const k in L.spots) L.spots[k] = L.spots[k].map(([x, z]) => [-x, z]);
  }
  return L;
}

/** How far a spot is from a line through the land. */
export function lineDist(l: Line, x: number, z: number): number {
  let near = Infinity;
  for (let i = 0; i + 1 < l.pts.length; i++) {
    const [ax, az] = l.pts[i];
    const bx = l.pts[i + 1][0] - ax;
    const bz = l.pts[i + 1][1] - az;
    const k = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    const d = (x - ax - bx * k) ** 2 + (z - az - bz * k) ** 2;
    if (d < near) near = d;
  }
  return Math.sqrt(near);
}

/** How far inside a field a spot is: over 0 within it (metres from its edge, about). */
export function fieldDepth(f: Field, x: number, z: number): number {
  const a = (f.rot ?? 0) * TAU;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const u = (x - f.x) * c - (z - f.z) * s;
  const v = (x - f.x) * s + (z - f.z) * c;
  if (f.round) return (1 - Math.hypot(u / f.w, v / f.d)) * Math.min(f.w, f.d);
  return Math.min(f.w - Math.abs(u), f.d - Math.abs(v));
}
