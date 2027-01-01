/* The places the game happens in: Magacia (the hub city) and the battlefields contracts send you to. Pure maths and
   data, shared by the simulation (collisions, where things stand) and the scene (which draws them). */
import { type Inmate, INMATES, SPEAKER_OF } from '../engine/cells';
import { rng } from '../engine/rng';
import { EXAM } from '../engine/content';
import { KING } from '../engine/after';
import { EMBERS, RECORDS } from '../engine/records';
import { isCause, LANTERN_ID } from '../engine/story';
import { ELEMENTS, MAGIC } from '../engine/schools';
import type { PetKind } from '../engine/pets';
import type { Biome, ContractDef, Element } from '../engine/types';
import { DOCK, DOCK_THINGS, dockAt, dockWhere, onPlanks, ontoDock, REED_AT, shoreline, SPOT } from './fishing';
import { atHour, BOARD, CASTLE, Coat, GROW, grown, HALLS, lineDist, LODGE, PIECES, Place, placeFor, PLAZA } from './places';

/** (`crag`: a great standing rock, a battlefield's landmark; `tent`: one of an army's camp. Neither breaks.
    A battlefield's own pieces, which are drawn as their `model` (see places.ts): `building`, which goes down in a heap;
    `keep`, a tower or anything as tall, which goes over; `rampart`, a length of wall; `fence`; `grave`; `prop`, goods and
    gear; `keg`, powder. `part`: no thing of its own, but more of the ground a long one stands on: see `of`.) */
export type ObstacleKind = 'rock' | 'tree' | 'wall' | 'pillar' | 'stall' | 'house' | 'tower' | 'fountain' | 'board' | 'cactus' | 'crystal' | 'crag' | 'tent' | 'building' | 'keep' | 'rampart' | 'fence' | 'grave' | 'prop' | 'keg' | 'part';

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  z: number;
  /** Collision radius. */
  r: number;
  /** Height: missiles below this are stopped by it. */
  h: number;
  rot: number;
  /** Size multiplier for drawing. */
  s: number;
  /** Roof or cloth colour (Magacia's buildings), and what else it's painted as. */
  color?: string;
  coat?: Coat;
  /** Battlefield cover can be destroyed: how much it can take (Magacia's buildings have none, and can't be). */
  maxHp?: number;
  hp?: number;
  /** Destroyed: no longer blocks anything (the scene shows it toppled or in pieces). */
  broken?: boolean;
  /** When last hit (sim time), and which way the blow came from (it falls away from it). */
  hitAt?: number;
  fallYaw?: number;
  /** A camp's tent: whose (0 yours, 1 theirs). */
  side?: 0 | 1;
  /** Broken by a blast that dug the ground out from under it: it goes to pieces, whatever it was (no trunk left lying). */
  blown?: boolean;
  /** What it's drawn as, and how many metres to one of that model's units (at size 1). */
  model?: string;
  k?: number;
  /** It's only more of the ground this one stands on: what's done to it is done to that, and it goes when that goes. */
  of?: Obstacle;
  parts?: Obstacle[];
  /** It can burn; and how long it has left to (seconds). */
  burns?: boolean;
  fire?: number;
  /** Archers' stand: how high. */
  perch?: number;
  /** Called up out of the ground by you: it stops them and what they throw, and nothing of yours. */
  raised?: boolean;
  /** Where the blow that last hurt it came from (so one blow that catches several parts of it counts once). */
  hitFrom?: number;
}

/** What goes over when it's felled, and lands on whatever is beside it. */
export const TOPPLES = new Set<ObstacleKind>(['tree', 'pillar', 'cactus', 'keep']);

/** The ground of a battlefield, as it is drawn and stood on: heights at the corners of a mesh of squares, row by row
    (along x, then on in z), each square cut in two from its +x corner to its +z corner. */
export interface Grid {
  x0: number;
  z0: number;
  cell: number;
  cols: number;
  rows: number;
  h: Float32Array;
  /** The heights it was made with (kept from the first crater on: the ground is only ever dug so far below them). */
  h0?: Float32Array;
}

/** A crater blown in a battlefield: where, and how wide the bowl. */
export interface Crater {
  x: number;
  z: number;
  r: number;
  /** Only a stretch of a cut along the ground (see SLICE_CUT in sim.ts). */
  cut?: boolean;
  /** Not a crater at all: the training yard's ground filling in again. */
  mend?: boolean;
  /** Ten rings of steps, one inside the other, going down to the middle (see `tiersAt`); `flat`: it wouldn't give, and they're
      only drawn on it. */
  tiers?: boolean;
  /** (Of those: which way they went in there. They'll be walking back out the other way, so no rubble's left lying in it.) */
  way?: number;
  flat?: boolean;
  /** (Of a flat one: and nothing big left lying this near it, either.) */
  clear?: number;
}

/** How much each kind of cover can take before it breaks (times its size). */
const COVER_HP: Partial<Record<ObstacleKind, number>> = { tree: 100, cactus: 55, rock: 190, wall: 150, pillar: 220, crystal: 60 };

/** (`school`: a school's door; `teacher`: whoever teaches in it; `tower`: the Concord's door; `arbiter`: Selwyn, up in it;
    `leave`: the way out again; `lodge`: Lantern House's door; and in it, whoever keeps it, your door, Perrin's, your
    desk, and your bed; and Venn's door, and Venn at home; and the Pet Room's, and whoever keeps that. `reed`: the Sky Dock's
    keeper; `fish`: the end of it. `cellar`: the stairs under the chair in the tower; `seal`: the King's portal, at the
    bottom of them. `cells`: the way down under the castle; `inmate`: somebody who's in one of them.) */
export type StationId = 'staffs' | 'robes' | 'contracts' | 'rook' | 'school' | 'teacher' | 'tower' | 'arbiter' | 'leave' | 'lodge' | 'tansy' | 'mine' | 'neighbor' | 'desk' | 'bed' | 'study' | 'venn' | 'hob' | 'meet' | 'pet' | 'petroom' | 'tuck' | 'reed' | 'fish' | 'cellar' | 'seal' | 'cells' | 'inmate';

export interface Station {
  id: StationId;
  name: string;
  /** Who you talk to there. */
  keeper: string;
  x: number;
  z: number;
  rot: number;
  color: string;
  /** Which school's. */
  school?: Element;
  /** Where its keeper stands, if it isn't there. */
  stand?: [number, number];
  /** Whose cell it is. */
  who?: Inmate;
  /** Which pet it is, if it's one of those. */
  pet?: PetKind;
  /** Whoever's it is isn't there just now. */
  away?: boolean;
}

/** Who you'd be talking to there, as the quests know them. */
const SEEN: Partial<Record<StationId, 'orla' | 'bim' | 'venn' | 'arbiter' | 'lodge' | 'tansy' | 'mine' | 'door' | 'desk' | 'study' | 'host' | 'hob' | 'pet' | 'petroom' | 'tuck' | 'reed' | 'cells'>> = { reed: 'reed', cells: 'cells', staffs: 'orla', robes: 'bim', contracts: 'venn', tower: 'arbiter', arbiter: 'arbiter', lodge: 'lodge', tansy: 'tansy', mine: 'mine', neighbor: 'door', desk: 'desk', study: 'study', venn: 'host', hob: 'hob', meet: 'pet', petroom: 'petroom', tuck: 'tuck' };
export const whoAt = (s: Pick<Station, 'id' | 'school'>) => s.school ?? SEEN[s.id] ?? null;

export interface Arena {
  /** After dark (see art.ts). */
  night?: boolean;
  kind: 'hub' | 'battle';
  biome: Biome | 'city';
  /** The world runs from -halfX..halfX and -halfZ..halfZ. */
  halfX: number;
  halfZ: number;
  /** Magacia, and a school's hall: you can walk anywhere within `walk` of the middle. */
  round: boolean;
  walk?: number;
  /** Inside a school: whose. */
  school?: Element;
  /** Up in the Concord's tower: which of the four advisers are at the table. */
  tower?: string[];
  /** In Lantern House: down in the hall, in your own room, in Venn's, or with the pets; and whether Perrin's come out to say hello. */
  /** The way down's been found, under its chair; and down there, whether the portal's still sealed. */
  stairs?: boolean;
  /** There's an order been left on the chair overnight, and nobody's picked it up yet. */
  laid?: boolean;
  cellar?: 'shut' | 'open';
  /** Down in the cells: who's in them, whether it's all over, and whether Venn and Perrin have come down with you. */
  cells?: { inside: Inmate[]; over: boolean; asking: boolean };
  lodge?: { place: 'hall' | 'room' | 'study' | 'pets'; perrin: boolean; /** Selwyn's on her way up to Venn's (see RETURNS in after.ts). */ caller?: boolean };
  heightAt(x: number, z: number): number;
  /** Battle: which way the ground runs there (its rise per unit along x and along z), into `out`. */
  slopeAt?(x: number, z: number, out: [number, number]): [number, number];
  /** Battle: the ground's mesh, the lie of the land it was made to, and the seed it was made from. */
  grid?: Grid;
  /** Battle: craters dug since the scene last looked (it redraws the ground there, and empties this). */
  dug?: Crater[];
  land?: Land;
  seed?: number;
  /** Battle: the plan it was laid out to (see places.ts), and which contract's it is. */
  place?: Place;
  contract?: string;
  /** Battle: how much has come down so far, and where, since the ways through were last looked at (see nav.ts). */
  felled?: number;
  /** How many times everything that had been knocked down has stood up again (the King's Stair: see climb.ts). */
  rebuilt?: number;
  gaps?: { x: number; z: number; r: number }[];
  obstacles: Obstacle[];
  /** Battle: where each side musters (0 is yours). */
  spawns: [{ x: number; z: number }, { x: number; z: number }];
  /** Fronts: banners to capture, from your end to theirs. */
  points: { x: number; z: number }[];
  stations: Station[];
  /** Magacia: the guild's portal beside the contract board (its middle, and which way it faces). */
  portal?: { x: number; y: number; z: number; yaw: number };
  /** The License exam's ring: nobody goes further than this from its middle. */
  ring?: number;
  /** Magacia: the training yard (dummies to hit; in it, your special is always ready and spells cost nothing). */
  yard?: { x: number; z: number; r: number };
  /** Magacia: the Sky Dock's there (see fishing.ts), and how the ground lies under it. */
  dock?: { floor(x: number, z: number): number };
}

/** Where the portal stands beside the contract board, in the board's own frame (art.ts builds it there). */
export const PORTAL_AT = { x: 5.2, y: 2.1, z: 1.2 };

/** Half the width of the way out to the yard: as far as its rails to either side. */
const HUB_LANE = 6.6;

/** Where something may stand in Magacia: in the plaza, down the lane, in the yard, or out along the dock (`m` in from their edges). */
export function keepInHub(a: Arena, x: number, z: number, m: number): { x: number; z: number } {
  const R = (a.walk ?? a.halfX) - m;
  const d = Math.hypot(x, z);
  if (d <= R) return { x, z };
  const out = { x: d > 0 ? (x * R) / d : R, z: d > 0 ? (z * R) / d : 0 };
  const y = a.yard;
  if (!y) return out;
  const yr = y.r - Math.min(m, 1);
  const dy = Math.hypot(x - y.x, z - y.z);
  if (dy <= yr) return { x, z };
  const L = Math.hypot(y.x, y.z);
  const ux = y.x / L;
  const uz = y.z / L;
  const along = x * ux + z * uz;
  const side = -x * uz + z * ux;
  const W = HUB_LANE - 0.6;
  if (along >= 0 && along <= L && Math.abs(side) <= W) return { x, z };
  const pier = { x, z };
  const off = a.dock && x < 0 && z > 0 ? ontoDock(x, z, pier) : Infinity;
  if (!off) return pier;
  // (Outside all of them: the nearest point of any of them.)
  const al = Math.max(0, Math.min(L, along));
  const sd = Math.max(-W, Math.min(W, side));
  const cands = [out, { x: y.x + ((x - y.x) * yr) / dy, z: y.z + ((z - y.z) * yr) / dy }, { x: ux * al - uz * sd, z: uz * al + ux * sd }];
  let best = off < Infinity ? pier : out;
  let bd = off;
  for (const c of cands) {
    const e = Math.hypot(c.x - x, c.z - z);
    if (e < bd) {
      bd = e;
      best = c;
    }
  }
  return best;
}

/** What stands in the square: the fountain, and the guild's board. */
const squareOf = (): [Obstacle, Obstacle] => [
  { kind: 'fountain', x: 0, z: 0, r: 3.9, h: 1, rot: 0, s: 1 },
  { kind: 'board', x: BOARD[0], z: BOARD[1], r: 3, h: 4, rot: 0, s: 1, color: '#e9c46a' },
];

/** The corners of the schools and the shops (each is one round of ground where it stands, and most of them are square),
    and what's set down beside them that's too big to walk through: x, z, and how far round. */
const CORNERS: [number, number, number][] = [
  [19.3, -41.7, 4], [23.2, -43.4, 3.2], [26.2, -36.4, 4], // the forge
  [41.6, -3.2, 2.9], [41.6, 3.2, 2.9], [48.2, -3.2, 2.9], [48.2, 3.2, 2.9], // the armourer's
  [43.7, 24, 4.4], // the mine
  ...[-1, 1].flatMap((k): [number, number, number][] => [[5.6 * k, 5.2 - CASTLE.out, 2.9], [5.9 * k, -CASTLE.out, 2.9]]), // the castle
  [18.9, 36.3, 2.6], [24.1, 34.2, 2.6], [27.2, 41.2, 2.9], [23.2, 44.3, 2.7], // the crypt
  [-26.9, 37.1, 2.9], [-20.8, 43.8, 2.7], [-27.7, 30.5, 1.1], [-12.7, 38.8, 1.1], // the hall of light, and its columns
  [-39.9, 18.3, 3.8], [-37, 25, 4], // the windmill
  [-42.9, -25.9, 4.2], [-43.3, -19.2, 3.6], // the ice
  [-47.5, 0.2, 3.2], // the market
  ...([[2.9, 2.9], [2.9, -2.9], [-2.9, 2.9], [-2.9, -2.9], [-4.6, 0]] as const).map(([out, right]): [number, number, number] => [...atHour(LODGE.at, LODGE.out + out, right), 1.25]), // Lantern House, and its steps
];

/** Magacia: the plaza, with the castle at its head, the guild's board and portal beside the way up to it, the eight schools and the two shops round it,
    and the training yard out through the arch. (`rook`: Perrin Rook's in town, by the fountain; `from`: you've just come
    out of that school.) */
export function makeHub(rook = false, from?: Element | 'tower' | 'lodge' | 'cells', hob = false, vennHome = false): Arena {
  const land = makeBattlefield({ ...EXAM, id: 'magacia', name: 'Magacia' }, 7);
  const spot = (h: number, out: number) => {
    const [x, z] = atHour(h, out);
    return { x, z, rot: (-h / 12) * Math.PI * 2 };
  };
  const stations: Station[] = [
    { id: 'contracts', name: 'Contract Board', keeper: 'Grandmaster Venn', x: BOARD[0], z: BOARD[1] + 5, rot: 0, color: '#e9c46a', away: vennHome },
    { id: 'staffs', name: 'Orla’s Arcane Arms', keeper: 'Orla', ...spot(3, 32.6), color: '#d8433a' },
    { id: 'robes', name: 'The Changing Room', keeper: 'Shaper Bim', ...spot(9, 32.6), color: '#d13fa8' },
  ];
  for (const q of HALLS) if (q.school) stations.push({ id: 'school', name: MAGIC[q.school].hall, keeper: MAGIC[q.school].teacher, ...spot(q.at, PLAZA.door), color: q.dye, school: q.school });
  stations.push({ id: 'tower', name: 'The Concord’s Tower', keeper: '', ...spot(0, CASTLE.door), color: '#e0b13c' });
  stations.push({ id: 'cells', name: 'The Cells', keeper: '', x: CELLS_DOOR.x + 0.2, z: CELLS_DOOR.z + 2.9, rot: 0, color: '#8f9ab8' });
  stations.push({ id: 'lodge', name: 'Lantern House', keeper: '', ...spot(LODGE.at, LODGE.door), color: '#ffc46a' });
  if (rook) stations.push({ id: 'rook', name: 'Perrin Rook', keeper: 'Perrin', x: 7.4, z: 2.2, rot: 0, color: '#b79cff' });
  if (hob) {
    // (Down off the roof, and out in front of it.)
    const [x, z] = atHour(HALLS.find((q) => q.school === 'wind')!.at, PLAZA.door - 5.5, 4.6);
    stations.push({ id: 'hob', name: 'Hob Merriweather', keeper: 'Hob Merriweather', x, z, stand: [x, z], rot: 0, color: '#6f8f86' });
  }
  // The Sky Dock: whoever keeps it, and the end of it, where you'd fish.
  for (const [id, name, at] of [['reed', 'Reed', REED_AT], ['fish', 'The Sky Dock', SPOT]] as const) {
    const [x, z] = dockAt(at.along, at.side);
    stations.push({ id, name, keeper: 'Reed', x, z, stand: [x, z], rot: 0, color: '#8fd0ff' });
  }
  // (Nothing in Magacia can be broken.)
  for (const o of land.obstacles) {
    delete o.hp;
    delete o.maxHp;
    delete o.burns;
  }
  const [fountain, board] = squareOf();
  const big = land.obstacles.filter((o) => o.r > 3 && !o.of);
  // (Lantern House is set round its walls, and its corners are its own.)
  const [hx, hz] = atHour(LODGE.at, LODGE.out);
  for (const o of big) if (Math.hypot(o.x - hx, o.z - hz) < 2) o.r = 4;
  const corners = CORNERS.map(([x, z, r]): Obstacle => ({ kind: 'part', x, z, r, h: 5, rot: 0, s: 1, of: big.reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b)) }));
  const obstacles: Obstacle[] = [fountain, board, ...land.obstacles, ...corners];
  // (Reed's crate, and whatever's stacked on the end of the dock.)
  for (const [along, side, r, h] of DOCK_THINGS) {
    const [x, z] = dockAt(along, side);
    obstacles.push({ kind: 'part', x, z, r, h, rot: 0, s: 1 });
  }
  const floor = land.heightAt;
  const heightAt = (x: number, z: number) => (x < -20 && z > 60 && onPlanks(x, z) ? DOCK.y : floor(x, z));
  const portal = { x: board.x + PORTAL_AT.x, y: land.heightAt(board.x, board.z) + PORTAL_AT.y, z: board.z + PORTAL_AT.z, yaw: 0 };
  const door = HALLS.find((q) => q.school && q.school === from);
  const [x, z] = door ? atHour(door.at, PLAZA.door - 2.5) : from === 'tower' ? atHour(0, CASTLE.door - 2.5) : from === 'lodge' ? atHour(LODGE.at, LODGE.door - 2.5) : from === 'cells' ? [CELLS_DOOR.x - 0.6, CELLS_DOOR.z + 3.6] : [0, 7.8];
  return { ...land, heightAt, dock: { floor }, kind: 'hub', round: true, walk: PLAZA.walk, obstacles, stations, portal, spawns: [{ x, z }, { x, z }], yard: { x: 0, z: PLAZA.yard, r: PLAZA.yardR } };
}

/** How far across a school's hall is, from the middle to its walls. */
export const HALL_R = 15;
/** Inside one of the schools: a round hall, its teacher at the far side, and the door you came in by behind you. */
export function makeSchool(e: Element): Arena {
  const { hall, teacher } = MAGIC[e];
  const color = HALLS.find((q) => q.school === e)!.dye;
  const stations: Station[] = [
    { id: 'teacher', name: hall, keeper: teacher, x: 0, z: -8.6, rot: 0, color, school: e },
    { id: 'leave', name: 'Magacia', keeper: '', x: 0, z: 13.4, rot: Math.PI, color, school: e },
  ];
  const thing = (x: number, z: number, r: number, h: number): Obstacle => ({ kind: 'prop', x, z, r, h, rot: 0, s: 1 });
  // What's in the middle of the floor, the teacher's desk, and the pillars round the walls.
  const obstacles = [thing(0, 0, 2.7, 1), thing(-4.2, -9.6, 1.5, 1.2), thing(4.2, -9.6, 1.5, 1.2)];
  for (const x of [-8.6, 8.6]) for (const z of [3.4, -2.6]) obstacles.push(thing(x, z, 1, 0.8));
  for (let i = 0; i < 12; i++) obstacles.push(thing(Math.sin(((i + 0.5) / 12) * Math.PI * 2) * (HALL_R - 0.6), Math.cos(((i + 0.5) / 12) * Math.PI * 2) * (HALL_R - 0.6), 0.7, 6));
  return { kind: 'hub', biome: 'city', halfX: HALL_R, halfZ: HALL_R, round: true, walk: HALL_R, school: e, contract: `hall-${e}`, seed: ELEMENTS.indexOf(e) + 1, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 7.4 }, { x: 0, z: 7.4 }], points: [], stations };
}

/** Round the Concord's table: who sits where (x, z), facing across it. And the table's middle, and half its length and width. */
export const SEATS: Record<string, [number, number]> = { vale: [-2.45, -3.9], loom: [-2.45, -0.5], krane: [2.45, -3.9], rime: [2.45, -0.5] };
export const TABLE = { z: -2.2, long: 3.7, wide: 1.45 };
export const CHAIR_Z = -9.4;
/** Once it's been pushed back: how far, and the hole that was under it (its middle, and half its size). */
export const PUSHED = 3.1;
export const STAIRS_DOWN = { z: -8.2, wide: 0.95, long: 1.35 };
/** The cellar at the bottom of them, and the King's portal in it. */
export const CELLAR_R = 8.6;
export const CELLAR_GATE = { x: 0, y: 2.1, z: -6.3, yaw: 0 };
/** Up in the Concord's tower: the long table, the four who sit at it, Selwyn, and the chair nobody does. */
/** (`stairs`: it's all over, and there's nobody up here; but the chair's been pushed back, and there's a way down under it.
    `from`: that's where you've just come up out of.) */
export function makeTower(council: string[], stairs = false, from?: 'cellar', laid = false): Arena {
  const stations: Station[] = [
    stairs ? { id: 'cellar', name: 'Stairs Going Down', keeper: '', x: 0, z: STAIRS_DOWN.z + 2.4, rot: 0, color: '#e0b13c' } : { id: 'arbiter', name: 'Arbiter Selwyn', keeper: 'Arbiter Selwyn', x: 0, z: 3, stand: [2.7, -8], rot: 0, color: '#e0b13c' },
    { id: 'leave', name: 'Magacia', keeper: '', x: 0, z: 13.4, rot: Math.PI, color: '#e0b13c' },
  ];
  const thing = (x: number, z: number, r: number, h: number): Obstacle => ({ kind: 'prop', x, z, r, h, rot: 0, s: 1 });
  const obstacles = [-2.6, -0.9, 0.9, 2.6].map((z) => thing(0, TABLE.z + z, TABLE.wide + 0.1, 1));
  for (const [x, z] of Object.values(SEATS)) obstacles.push(thing(x, z, 0.75, 1.4));
  if (stairs) obstacles.push(thing(0, CHAIR_Z - PUSHED, 1.5, 3), thing(0, STAIRS_DOWN.z + 0.5, 1.1, 1), thing(0, STAIRS_DOWN.z - 0.5, 1.1, 1));
  else obstacles.push(thing(0, CHAIR_Z, 1.5, 3), thing(2.7, -8, 0.5, 1.8));
  for (let i = 0; i < 12; i++) obstacles.push(thing(Math.sin(((i + 0.5) / 12) * Math.PI * 2) * (HALL_R - 0.6), Math.cos(((i + 0.5) / 12) * Math.PI * 2) * (HALL_R - 0.6), 0.7, 6));
  return { kind: 'hub', biome: 'city', halfX: HALL_R, halfZ: HALL_R, round: true, walk: HALL_R, tower: council, stairs, laid, contract: 'hall-tower', seed: 9, heightAt: () => 0, obstacles, spawns: from ? [{ x: 1.4, z: STAIRS_DOWN.z + 3.4 }, { x: 1.4, z: STAIRS_DOWN.z + 3.4 }] : [{ x: 0, z: 8.2 }, { x: 0, z: 8.2 }], points: [], stations };
}

/** The cellar under the tower. */
export function makeCellar(open: boolean): Arena {
  const stations: Station[] = [
    { id: 'seal', name: open ? 'The King’s Portal' : 'The Sealed Portal', keeper: '', x: CELLAR_GATE.x, z: CELLAR_GATE.z + 2.6, rot: 0, color: '#ff6a6a' },
    { id: 'leave', name: 'The Tower', keeper: '', x: 0, z: CELLAR_R - 1.7, rot: Math.PI, color: '#e0b13c' },
  ];
  // (The step, and the stones on it; the desk; the shelves; and the coats.)
  const obstacles = [-1.9, 0, 1.9].map((x) => thing(x, CELLAR_GATE.z - 0.1, 1, 4));
  for (const [a, out, r] of [[0.62, CELLAR_R - 1.3, 1.2], [0.36, CELLAR_R - 0.1, 1], [1.27, CELLAR_R, 0.8], [1.38, CELLAR_R, 0.8], [1.5, CELLAR_R, 0.8], [1.62, CELLAR_R, 0.8], [1.73, CELLAR_R, 0.8]]) obstacles.push(thing(Math.sin(a * Math.PI) * out, Math.cos(a * Math.PI) * out, r, 1.6));
  return { kind: 'hub', biome: 'city', halfX: CELLAR_R, halfZ: CELLAR_R, round: true, walk: CELLAR_R, cellar: open ? 'open' : 'shut', portal: open ? CELLAR_GATE : undefined, contract: 'hall-cellar', seed: 15, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 4.6 }, { x: 0, z: 4.6 }], points: [], stations };
}

/** The cells, under the castle: how far you can go (the bars are a little further), and which of its eight sides whose is. */
export const CELLS_R = 7.2;
export const BARS = 7.5;
/** Where the way down is, in the foot of the castle's right-hand tower. */
export const CELLS_DOOR = { x: 5.1, z: -49.9 };
export const bayOf = (who: Inmate) => 2 + INMATES.indexOf(who);
/** (And there's one more, with nobody in it.) */
export const SPARE_BAY = 6;
/** So far out towards somebody's cell, and so far to the right of the middle of it. */
export function cellAt(who: Inmate, out: number, side = 0): [number, number] {
  const a = (bayOf(who) / 8) * Math.PI * 2;
  return [Math.sin(a) * out - Math.cos(a) * side, Math.cos(a) * out + Math.sin(a) * side];
}
export function makeCells(cells: NonNullable<Arena['cells']>): Arena {
  const stations: Station[] = cells.inside.map((who) => {
    const [x, z] = cellAt(who, 5.4);
    return { id: 'inmate', who, name: SPEAKER_OF[who], keeper: SPEAKER_OF[who], x, z, rot: 0, color: '#9fb0d8' };
  });
  stations.push({ id: 'leave', name: 'Magacia', keeper: '', x: 0, z: 5.6, rot: Math.PI, color: '#8f9ab8' });
  // (The table, and the bench.)
  const obstacles = [1, -1].map((k) => thing(Math.sin((k * Math.PI) / 4) * 6.8, Math.cos((k * Math.PI) / 4) * 6.8, 0.9, 1));
  return { kind: 'hub', biome: 'city', halfX: CELLS_R, halfZ: CELLS_R, round: true, walk: CELLS_R, cells, contract: 'hall-cells', seed: 16, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 0.2 }, { x: 0, z: 0.2 }], points: [], stations };
}

/** Four of the doors round Lantern House's hall: the Pet Room's, Venn's, Perrin's, and yours. (Which twelfth of the wall, and so where, and the way it
    faces.) */
export const doorOf = (bay: number, out = HALL_R): [number, number] => [Math.sin((bay / 12) * Math.PI * 2) * out, Math.cos((bay / 12) * Math.PI * 2) * out];
export const PETROOM = 3;
export const STUDY = 6;
export const NEIGHBOR = 7;
export const MINE = 8;
export const DESK_Z = -7.5;
/** Your bed: where you stand by it, and where you lie on it (how high, and which way you'd be facing, stood up). */
export const BED = { x: -5.2, z: -0.4, lie: { x: -7, y: 0.8, z: -0.8, yaw: 0 } };
export const ROOM_R = 9.4;
/** Venn's room: how big it is (half as big again as yours: you say as much, so keep it so), where the desk is, and where Venn stands. */
export const STUDY_R = 14;
export const VENN_DESK = -8.4;
export const VENN_AT: [number, number] = [2.5, -6.6];
const thing = (x: number, z: number, r: number, h: number): Obstacle => ({ kind: 'prop', x, z, r, h, rot: 0, s: 1 });
/** Lantern House: the hall at the bottom of it. (`from`: you've just come out of your room, or Venn's, or the pets'.) */
export function makeLodge(perrin: boolean, from?: 'room' | 'study' | 'pets'): Arena {
  const [mx, mz] = doorOf(MINE, 12.6);
  const [nx, nz] = doorOf(NEIGHBOR, 12.6);
  const [vx, vz] = doorOf(STUDY, 12.6);
  const [px, pz] = doorOf(PETROOM, 12.6);
  const stations: Station[] = [
    { id: 'tansy', name: 'Mrs. Tansy', keeper: 'Mrs. Tansy', x: 3.6, z: -4.6, stand: [5.2, -9.4], rot: 0, color: '#8f4a5e' },
    { id: 'mine', name: 'Your Room', keeper: '', x: mx, z: mz, rot: 0, color: '#ffc46a' },
    { id: 'neighbor', name: 'Perrin’s Door', keeper: '', x: nx, z: nz, rot: 0, color: '#b79cff' },
    { id: 'study', name: 'Venn’s Room', keeper: '', x: vx, z: vz, rot: 0, color: '#e9c46a' },
    { id: 'petroom', name: 'The Pet Room', keeper: '', x: px, z: pz, rot: 0, color: '#8fd6b4' },
    { id: 'leave', name: 'Magacia', keeper: '', x: 0, z: 13.4, rot: Math.PI, color: '#ffc46a' },
  ];
  const obstacles = [thing(3.2, -7.9, 0.9, 1.2), thing(4.6, -7.4, 0.9, 1.2), thing(6, -6.9, 0.9, 1.2), thing(5.2, -9.4, 0.5, 1.8)];
  // The armchairs, and the table by the fire.
  for (const [x, z] of [[8.6, 2.2], [8.6, 6.2], [10, 4.2], [-8.4, 4.6], [-9.4, 7]]) obstacles.push(thing(x, z, 0.9, 1));
  const [x, z] = from ? doorOf(from === 'room' ? MINE : from === 'pets' ? PETROOM : STUDY, 9.6) : [0, 8.2];
  return { kind: 'hub', biome: 'city', halfX: HALL_R, halfZ: HALL_R, round: true, walk: HALL_R, lodge: { place: 'hall', perrin }, contract: 'hall-lodge', seed: 10, heightAt: () => 0, obstacles, spawns: [{ x, z }, { x, z }], points: [], stations };
}
/** ...and your own room, up some of the stairs. */
export function makeRoom(): Arena {
  const stations: Station[] = [
    { id: 'desk', name: 'Your Desk', keeper: '', x: 0, z: DESK_Z + 1, rot: 0, color: '#ffc46a' },
    { id: 'bed', name: 'Your Bed', keeper: '', x: BED.x, z: BED.z, rot: 0, color: '#ffc46a' },
    { id: 'leave', name: 'Lantern House', keeper: '', x: 0, z: ROOM_R - 1.4, rot: Math.PI, color: '#ffc46a' },
  ];
  const obstacles = [thing(-0.6, DESK_Z, 0.65, 1), thing(0.6, DESK_Z, 0.65, 1), thing(-6.8, -1.4, 1.2, 0.8), thing(-6.8, 0.6, 1.2, 0.8), thing(7.4, -2.6, 1, 2), thing(7.6, 1.6, 0.8, 2), thing(5, 5, 0.9, 1)];
  return { kind: 'hub', biome: 'city', halfX: ROOM_R, halfZ: ROOM_R, round: true, walk: ROOM_R, lodge: { place: 'room', perrin: false }, contract: 'hall-room', seed: 11, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 4.4 }, { x: 0, z: 4.4 }], points: [], stations };
}
/** ...and Venn's, which is a good deal bigger. (He's only in it when he's something to tell you: the rest of the time he's at
    the board, and there's a note on the desk that says so.) */
export function makeStudy(home = true, caller = false): Arena {
  const stations: Station[] = [
    !home ? { id: 'venn', name: 'Venn’s Desk', keeper: '', x: 0, z: VENN_DESK + 2.4, rot: 0, color: '#e9c46a', away: true } : { id: 'venn', name: 'Grandmaster Venn', keeper: 'Grandmaster Venn', x: 1.6, z: VENN_AT[1] + 1.8, stand: VENN_AT, rot: 0, color: '#e9c46a' },
    { id: 'leave', name: 'Lantern House', keeper: '', x: 0, z: STUDY_R - 1.6, rot: Math.PI, color: '#ffc46a' },
  ];
  const obstacles = home ? [thing(VENN_AT[0], VENN_AT[1], 0.5, 1.8)] : [];
  // The desk; the chairs by the fire, and the table between them; the bed, and the cupboard.
  for (const x of [-1.5, 0, 1.5]) obstacles.push(thing(x, VENN_DESK, 0.85, 1));
  obstacles.push(thing(9.6, -1.9, 0.9, 1), thing(9.6, 1.9, 0.9, 1), thing(9.9, 0, 0.5, 1), thing(-9.6, -6.6, 1.6, 1), thing(-8.6, -5.4, 1.3, 1), thing(9.8, -9, 1.1, 2));
  return { kind: 'hub', biome: 'city', halfX: STUDY_R, halfZ: STUDY_R, round: true, walk: STUDY_R, lodge: { place: 'study', perrin: false, caller }, contract: 'hall-study', seed: 12, heightAt: () => 0, obstacles, spawns: [{ x: 0, z: 6 }, { x: 0, z: 6 }], points: [], stations };
}

const COVER: Record<Biome, ObstacleKind[]> = {
  plains: ['tree', 'tree', 'rock', 'wall'],
  desert: ['rock', 'rock', 'cactus', 'wall'],
  snow: ['tree', 'rock', 'rock', 'crystal'],
  ruins: ['pillar', 'pillar', 'wall', 'rock'],
};

/** Battlefields are islands: the sea lies at this height, and the ground beyond the field's edge slopes down under it. */
export const SEA_LEVEL = 0;
const SEA_BED = -5;
/** Where the ground dips under the water inside the field it goes no deeper than this: a pool to wade, not to swim. */
const POOL_BED = -0.42;
/** (But for a river, or a crack the sea has come into: waist deep.) */
const RIVER_BED = -1.2;
/** The ground is a mesh of squares this wide (each cut corner to corner): what's drawn and what's stood on are the
    same surface. It runs this far past the field's edge, down the beach and under the sea. */
const CELL = 2;
const APRON = 24;
/** How much higher the land stands than it's planned (it's laid out GROW times wider). */
const RISE = 1.25;

/** The lie of the land on a battlefield. No two contracts are fought over the same country. */
export interface Land {
  /** How far above the sea the low ground lies. */
  base: number;
  /** Shelves: the ground lies at this many levels, each `step` above the last and each covering country about
      `span` across, and the bank between two is a long slope (`crisp` 0) or a short steep one (1). */
  levels: number;
  step: number;
  span: number;
  crisp: number;
  /** Swells on top of that: their height and how far apart they come. */
  roll: number;
  rollSpan: number;
  /** Dunes: long ridges across the field, their height and spacing (none if 0). */
  dune?: number;
  duneSpan?: number;
  /** A valley: how much the ground climbs toward the long sides. */
  valley?: number;
  /** How much it climbs from your end to theirs. */
  climb?: number;
  /** Knolls: how many, how high, and how long for their width (1: round). */
  mounds: number;
  moundH: number;
  moundLong?: number;
  /** Hollows, the same (deep enough for the low ground and they hold water). */
  hollows: number;
  hollowD: number;
  hollowLong?: number;
  /** Wet country: its hollows are cut down to the water, whatever height the ground they're in. */
  wet?: boolean;
  /** Crags: great standing rocks, which nothing breaks. */
  crags: number;
  /** Cover: how much of it stands in groves and fields of its own kind (the rest is scattered). */
  gathered: number;
}

const LAND_OF: Record<Biome, Land> = {
  // Downs: long soft slopes, a few knolls, a dell or two.
  plains: { base: 3, levels: 3, step: 2.3, span: 150, crisp: 0.3, roll: 0.45, rollSpan: 36, mounds: 6, moundH: 4.2, moundLong: 1.5, hollows: 2, hollowD: 2, crags: 4, gathered: 0.72 },
  // Dune country, with a table of rock here and there.
  desert: { base: 3, levels: 2, step: 1.8, span: 170, crisp: 0.25, roll: 0.25, rollSpan: 30, dune: 1.9, duneSpan: 31, mounds: 3, moundH: 5, hollows: 0, hollowD: 0, crags: 6, gathered: 0.6 },
  // A pass: the ground climbs to either side, in shelves, with drifts on it and a tarn or two in the bottom.
  snow: { base: 2.6, levels: 3, step: 2, span: 130, crisp: 0.5, roll: 0.4, rollSpan: 34, valley: 7.5, mounds: 4, moundH: 3.4, moundLong: 1.8, hollows: 2, hollowD: 3.4, crags: 5, gathered: 0.65 },
  // Built ground: terraces with sharp banks, and sunken courts.
  ruins: { base: 3, levels: 3, step: 2.5, span: 125, crisp: 0.82, roll: 0.18, rollSpan: 30, mounds: 2, moundH: 3, hollows: 3, hollowD: 2.4, crags: 5, gathered: 0.75 },
};
/** A contract's own country, where it has one (by its id). */
const LANDS: Record<string, Partial<Land>> = {
  // The border: low farmland, down to a river.
  border: { base: 1.7, levels: 2, step: 1.5, span: 130, mounds: 5, moundH: 4, hollows: 0, crags: 2 },
  // Elderhay: a town in a wood.
  elderhay: { base: 2, levels: 2, step: 1.2, crisp: 0.3, mounds: 3, moundH: 3, hollows: 0, crags: 1, gathered: 0.6 },
  // Magacia: an island town, on terraces.
  magacia: { base: 1.6, levels: 1, step: 1, roll: 0.2, mounds: 0, hollows: 0, crags: 0, gathered: 0.5 },
  // The Concord's ring: a level court on a low hill outside the city.
  exam: { base: 2.6, levels: 1, step: 1, roll: 0.15, mounds: 0, hollows: 0, crags: 0 },
  // The King's Stair: nothing to be seen of the ground it's standing on.
  stair: { base: 0.6, levels: 1, step: 1, roll: 0.1, mounds: 0, hollows: 0, crags: 0, gathered: 0 },
  // The marsh road: low, wet ground, all hummocks and pools.
  bog: { base: 0.8, levels: 2, step: 0.8, span: 110, crisp: 0.3, roll: 0.3, mounds: 6, moundH: 2.6, hollows: 12, hollowD: 2.4, hollowLong: 1.8, wet: true, crags: 2, gathered: 0.8 },
  dunes: { crags: 4 },
  crypt: { levels: 2, step: 1.8, hollows: 1, mounds: 3, crags: 3 },
  // The pass: cliffs either side.
  pass: { valley: 9.5, mounds: 2, hollows: 0, crags: 2 },
  // The barrow: a field of grave mounds.
  nest: { valley: 3, levels: 2, step: 1.3, crisp: 0.3, mounds: 9, moundH: 3.6, moundLong: 1.3, hollows: 0, crags: 2 },
  // Eskerfell: a fold in the hills, and a road up it.
  mind: { levels: 2, step: 1.4, hollows: 0, mounds: 2, crags: 0 },
  eskerfell: { valley: 7, levels: 2, step: 1.4, crisp: 0.3, mounds: 3, hollows: 0, crags: 2, gathered: 0.55 },
  // The Record House: a level yard in the woods.
  recordhouse: { base: 2.6, levels: 1, step: 1, roll: 0.2, mounds: 3, moundH: 3, hollows: 0, crags: 0, gathered: 0.45 },
  // The Kings' Hill: up all the way, and falling off to either side.
  kingshill: { base: 3.4, climb: 15, levels: 2, step: 1.2, crisp: 0.4, roll: 0.25, mounds: 2, moundH: 2.4, hollows: 0, crags: 1, gathered: 0.6 },
  // The gate stands on high ground: you storm it uphill, terrace by terrace.
  gate: { base: 2.4, climb: 4.5, levels: 2, step: 1.2, span: 120, crisp: 0.6, mounds: 2, moundH: 2.6, hollows: 0, crags: 1 },
  // The Sundering: the land has split, and the sea has come into the cracks.
  sundering: { dune: 0, base: 3.4, levels: 3, step: 2.2, span: 115, crisp: 0.85, roll: 0.3, mounds: 4, moundH: 4.5, hollows: 3, hollowD: 4.4, hollowLong: 4.2, wet: true, crags: 4, gathered: 0.55 },
};

const smooth = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** How deep one blast digs at most, how far below where it started the ground can be dug in all, and how high the
    earth thrown up round a crater's lip can stand above it. */
const DIG_DEEP = 3.4;
const DIG_CAP = 5.5;
const DIG_LIP = 0.9;

/** Blow a crater in a battlefield: a bowl `r` across at its lip (deeper the wider it is), with the earth thrown up
    round it. The mesh that's stood on is the mesh that's dug, so everyone and everything finds the new ground at
    once. Ground low enough floods: the bowl goes down to a pool's bed and no further. `keep`: places the ground is
    left alone (the camps, the banners, whatever can't be broken), each out to its radius and easing in over a few
    paces beyond. A cut along the ground is a row of shallow ones: `cut` is how deep each, and how deep in all. Returns
    how far the ground went down at its deepest. */
export function crater(arena: Arena, x: number, z: number, r: number, keep: Crater[], cut?: { deep: number; cap: number; tiers?: boolean }): number {
  const grid = arena.grid;
  if (!grid || r <= 0) return 0;
  const { cell, cols, rows, h } = grid;
  const h0 = (grid.h0 ??= h.slice());
  const wide = cols + 1;
  const deep = cut?.deep ?? Math.min(DIG_DEEP, 0.32 * r);
  const cap = cut?.cap ?? DIG_CAP;
  const reach = r * 1.5;
  const i0 = Math.max(0, Math.floor((x - reach - grid.x0) / cell));
  const i1 = Math.min(cols, Math.ceil((x + reach - grid.x0) / cell));
  const j0 = Math.max(0, Math.floor((z - reach - grid.z0) / cell));
  const j1 = Math.min(rows, Math.ceil((z + reach - grid.z0) / cell));
  let most = 0;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const vx = grid.x0 + i * cell;
      const vz = grid.z0 + j * cell;
      const k = Math.hypot(vx - x, vz - z) / r;
      if (k >= 1.5) continue;
      // (Not the beach, nor the sea bed beyond it.)
      let g = smooth(Math.min(arena.halfX - 3 - Math.abs(vx), arena.halfZ - 3 - Math.abs(vz)) / 4);
      for (let q = 0; q < keep.length && g > 0; q++) g *= smooth((Math.hypot(vx - keep[q].x, vz - keep[q].z) - keep[q].r) / 5);
      if (g <= 0) continue;
      const n = j * wide + i;
      // (No two corners dug quite alike: a blast's work, not a bowl turned on a wheel.)
      const rough = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
      const by = deep * g * (0.8 + 0.4 * (rough - Math.floor(rough)));
      const was = h[n];
      if (cut?.tiers) {
        // (Cut, not blown: an even fall to the middle, with no lip to it. The steps themselves are laid on it: see stonerings.ts.)
        const down = Math.max(0, Math.min(1, 1.05 - k));
        const to = Math.min(was, Math.max(SEA_LEVEL + 0.2, h0[n] - cap, was - deep * g * down));
        h[n] = to;
        most = Math.max(most, was - to);
        continue;
      }
      const bowl = k < 1 ? Math.pow(1 - k * k, 1.3) : 0;
      let to = Math.max(Math.min(was, POOL_BED), Math.min(was, h0[n] - cap), was - by * bowl);
      const lip = Math.exp(-(((k - 1.12) / 0.2) ** 2));
      if (lip > 0.02 && to > SEA_LEVEL + 0.2) to = Math.max(to, Math.min(h0[n] + DIG_LIP, to + by * 0.24 * lip));
      h[n] = to;
      most = Math.max(most, was - to);
    }
  }
  return most;
}

const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Where the ground's left alone: the camps, and whatever can't be broken. */
export function keptGround(arena: Arena): Crater[] {
  const keep: Crater[] = arena.spawns.map((q) => ({ x: q.x, z: q.z, r: 12 }));
  for (const o of arena.obstacles) if (o.maxHp === undefined) keep.push({ x: o.x, z: o.z, r: o.r + 1.5 });
  return keep;
}

/** Ten rings of steps in the ground, one inside the other: where (a corner of the grid, so that the middle's the lowest of it;
    and one that'll give, if there's any within a few paces), how far out they can go there, and how deep (0: not at all, only
    drawn on it: Magacia's plaza, a camp, and ground that's hardly over the sea). */
export function tiersAt(arena: Arena, x: number, z: number, r: number): { x: number; z: number; r: number; deep: number } {
  const { grid, yard } = arena;
  if (!grid) return { x, z, r, deep: 0 };
  const keep = arena.kind === 'hub' ? [] : keptGround(arena);
  // (A banner goes down with the ground. It's only no place to come down on: a couple of paces from it will do.)
  for (const q of arena.points) keep.push({ x: q.x, z: q.z, r: -1.6 });
  let at = { x, z };
  let best = -1;
  for (let q = 0; q < 25; q++) {
    // (Nearest first, near enough: the middle one, those round it, and those round them.)
    const [i, j] = q === 0 ? [0, 0] : q < 9 ? NEAR[q - 1] : [Math.round(2.4 * Math.sin((q - 9) * 0.3927)), Math.round(2.4 * Math.cos((q - 9) * 0.3927))];
    const c = { x: grid.x0 + (Math.round((x - grid.x0) / grid.cell) + i) * grid.cell, z: grid.z0 + (Math.round((z - grid.z0) / grid.cell) + j) * grid.cell };
    let gives = 1;
    for (const k of keep) gives = Math.min(gives, (Math.hypot(c.x - k.x, c.z - k.z) - k.r) / 5);
    if (gives <= best) continue;
    [best, at] = [gives, c];
    if (gives >= 1 || arena.kind === 'hub') break;
  }
  const wide = arena.kind !== 'hub' ? r : yard ? Math.min(r, yard.r - Math.hypot(at.x - yard.x, at.z - yard.z) - 1) : 0;
  const deep = Math.min(3.2, 0.31 * wide, arena.heightAt(at.x, at.z) - SEA_LEVEL - 0.3);
  return wide < 7 || deep < 0.5 || best < 0.8 ? { ...at, r, deep: 0 } : { ...at, r: wide, deep };
}

/** A battlefield for a contract: a long field with your side at +z, theirs at -z, and cover scattered between. */
export function makeBattlefield(contract: ContractDef, seed: number): Arena {
  const r = rng(seed ^ 0x51ed27);
  // (The lie of the land is worked out as it's planned, this big, and then laid out GROW times larger.)
  const city = (contract.like ?? contract.id) === 'magacia';
  const PX = city ? 74 : 64;
  const PZ = city ? 74 : 104;
  const halfX = PX * GROW;
  const halfZ = PZ * GROW;
  const land: Land = { ...LAND_OF[contract.biome], ...LANDS[contract.like ?? contract.id] };
  const TAU = Math.PI * 2;
  const planned = { spawns: city ? [{ x: 0, z: 6 }, { x: 0, z: 6 }] : [{ x: 0, z: PZ - 14 }, { x: 0, z: -(PZ - 14) }], place: placeFor(contract.like ?? contract.id, r, r() < 0.5 && !city), points: [] as { x: number; z: number }[] };
  if (contract.kind === 'front') planned.points = [48, 0, -48].map((z, i) => ({ x: planned.place?.points?.[i][0] ?? (r() - 0.5) * 50, z: planned.place?.points?.[i][1] ?? z }));
  const full = (q: { x: number; z: number }) => ({ x: q.x * GROW, z: q.z * GROW });
  const spawns: Arena['spawns'] = [full(planned.spawns[0]), full(planned.spawns[1])];
  const points = planned.points.map(full);
  const place = planned.place && grown(planned.place);
  // Where something is meant to stand (or run): no knoll, crag or thicket of its own accord.
  const keptClear = (place: Place | null) => {
    const taken = [...(place?.flats ?? []), ...(place?.hills ?? []), ...(place?.clear ?? []), ...(place?.fields ?? []).filter((f) => f.kind !== 'mud').map((f) => ({ x: f.x, z: f.z, r: Math.min(f.w, f.d) }))];
    return (x: number, z: number, m: number) => taken.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m) || !!place && (place.cuts.some((l) => lineDist(l, x, z) < l.w + m) || place.banks.some((l) => lineDist(l, x, z) < l.w + m) || place.roads.some((l) => lineDist(l, x, z) < l.w + m * 0.6 + 0.6));
  };
  const built = keptClear(place);

  // --- The ground.
  const shaped = (() => {
    const { spawns, points, place } = planned;
    const built = keptClear(place);
    const wave = (span: number) => {
      const a = r() * TAU;
      const f = TAU / (span * (0.85 + r() * 0.3));
      return { dx: Math.cos(a) * f, dz: Math.sin(a) * f, p: r() * TAU };
    };
    const broad = [wave(land.span), wave(land.span * 0.62), wave(land.span * 1.7)];
    const swell = [wave(land.rollSpan), wave(land.rollSpan * 0.53)];
    const dune = land.dune ? { ...wave(land.duneSpan ?? 30), bend: wave(90) } : null;
    // Knolls and hollows: each a soft hump (or dip), often longer one way than the other, clear of where the armies
    // muster and of the banners.
    interface Lump {
      x: number;
      z: number;
      c: number;
      s: number;
      ra: number;
      rb: number;
      h: number;
    }
    const lumps: Lump[] = [];
    const lump = (h: number, long: number, wide: [number, number]) => {
      for (let tries = 0; tries < 60; tries++) {
        const x = (r() - 0.5) * (PX * 2 - 18);
        const z = (r() - 0.5) * (PZ * 2 - 30);
        const rb = wide[0] + r() * (wide[1] - wide[0]);
        const ra = rb * (1 + r() * (long - 1));
        if (spawns.some((q) => Math.hypot(q.x - x, q.z - z) < 17 + ra) || points.some((q) => Math.hypot(q.x - x, q.z - z) < 11 + ra)) continue;
        if (lumps.some((o) => Math.hypot(o.x - x, o.z - z) < (o.ra + ra) * 0.8) || built(x, z, ra * 0.8)) continue;
        const a = r() * TAU;
        lumps.push({ x, z, c: Math.cos(a), s: Math.sin(a), ra, rb, h: h * (0.75 + r() * 0.5) });
        return;
      }
    };
    for (let i = 0; i < land.mounds; i++) lump(land.moundH, land.moundLong ?? 1, [7.5, 12]);
    // (Cracks are narrow; pools are smaller than dry dells, since all of a pool is water.)
    for (let i = 0; i < land.hollows; i++) lump(-land.hollowD, land.hollowLong ?? 1.3, land.hollowLong && land.hollowLong > 3 ? [4.4, 5.8] : land.wet ? [4.5, 8] : [6.5, 10.5]);
    const raw = (x: number, z: number) => {
      const n = (Math.sin(x * broad[0].dx + z * broad[0].dz + broad[0].p) + 0.6 * Math.sin(x * broad[1].dx + z * broad[1].dz + broad[1].p) + 0.5 * Math.sin(x * broad[2].dx + z * broad[2].dz + broad[2].p)) / 2.1;
      const v = (0.5 + 0.5 * n) * land.levels;
      const i = Math.min(land.levels - 1, Math.floor(v));
      const w = 1 - 0.8 * land.crisp;
      let h = land.base + (i + smooth((v - i - (1 - w)) / w)) * land.step;
      h += (land.roll * (Math.sin(x * swell[0].dx + z * swell[0].dz + swell[0].p) + 0.5 * Math.sin(x * swell[1].dx + z * swell[1].dz + swell[1].p))) / 1.5;
      if (dune && land.dune) h += land.dune * Math.pow(0.5 + 0.5 * Math.sin(x * dune.dx + z * dune.dz + dune.p + 1.3 * Math.sin(x * dune.bend.dx + z * dune.bend.dz + dune.bend.p)), 1.6);
      if (land.valley) {
        const k = smooth((Math.abs(x) - PX * 0.36) / (PX * 0.64));
        h += land.valley * k * k;
      }
      if (land.climb) h += land.climb * smooth((PZ * 0.8 - z) / (PZ * 1.6));
      for (const o of lumps) {
        const dx = x - o.x;
        const dz = z - o.z;
        const far = o.ra * 2.6;
        if (dx > far || dx < -far || dz > far || dz < -far) continue;
        const a = (dx * o.c + dz * o.s) / o.ra;
        const b = (dz * o.c - dx * o.s) / o.rb;
        const e = Math.exp(-(a * a + b * b));
        // (A wet hollow goes down to the water and under it, though no further below the ground about it than this.)
        if (o.h < 0 && land.wet) h += (Math.max(POOL_BED - 0.6, h + o.h * 1.7) - h) * Math.min(1, 1.3 * e);
        else h += o.h * e;
      }
      // Hills heaped by hand: steep-sided, round-topped.
      for (const o of place?.hills ?? []) h += o.h * smooth((o.r - Math.hypot(x - o.x, z - o.z)) / (o.r * 0.75));
      return h;
    };
    // Level ground where each army musters and round each banner: fights are made there, and a ring of light and a
    // rank of soldiers both want a floor.
    // (What's to be built on is levelled first, and the rivers cut after; the banners' own ground is as it's found then.)
    const eased = (x: number, z: number, h: number, list: { x: number; z: number; r: number; y: number }[], out: number) => {
      for (const q of list) {
        const dx = x - q.x;
        const dz = z - q.z;
        const far = q.r + out;
        if (dx > far || dx < -far || dz > far || dz < -far) continue;
        h += (q.y - h) * (1 - smooth((Math.hypot(dx, dz) - q.r) / out));
      }
      return h;
    };
    const flats = (place?.flats ?? []).map((q) => ({ ...q, y: q.y ?? Math.max(1.1, raw(q.x, q.z)) }));
    const worked = (x: number, z: number) => {
      let h = eased(x, z, raw(x, z), flats, 7);
      if (place) {
        for (const l of place.cuts) {
          const d = lineDist(l, x, z) - l.w;
          const bank = l.bank ?? 8;
          if (d < bank) h = Math.min(h, h + ((l.h ?? POOL_BED) - h) * (1 - smooth(d / bank)));
        }
        for (const l of place.banks) {
          const d = lineDist(l, x, z) - l.w;
          const bank = l.bank ?? 4;
          if (d < bank) h += ((l.h ?? 1) - h) * (1 - smooth(d / bank));
        }
      }
      return h;
    };
    const pads = [...spawns.map((q) => ({ x: q.x, z: q.z, r: 11 })), ...points.map((q) => ({ x: q.x, z: q.z, r: 9 }))].map((q) => ({ ...q, y: Math.max(0.9, worked(q.x, q.z)) }));
    const planShape = (x: number, z: number) => {
      const h = eased(x, z, worked(x, z), pads, 8);
      // An island: the land (pools and all), a beach at the edge of the field (where an unseen wall stops everyone),
      // then the sea bed.
      const inland = Math.max(place?.cuts.length ? RIVER_BED : POOL_BED, h);
      const out = Math.max(Math.abs(x) - (PX - 3), Math.abs(z) - (PZ - 3));
      if (out <= 0) return inland;
      const shore = smooth(out / 13);
      return Math.max(0.5, inland) * (1 - shore) + SEA_BED * shore;
    };
    // (Hills and banks grow with it; water is no deeper to wade.)
    return (x: number, z: number) => {
      const h = planShape(x / GROW, z / GROW);
      return h > 0 ? h * RISE : h;
    };
  })();
  // Measured once, at the corners of the mesh; everything after reads the mesh.
  const cols = Math.round((halfX * 2 + APRON * 2) / CELL);
  const rows = Math.round((halfZ * 2 + APRON * 2) / CELL);
  const x0 = -(halfX + APRON);
  const z0 = -(halfZ + APRON);
  const hs = new Float32Array((cols + 1) * (rows + 1));
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) hs[j * (cols + 1) + i] = shaped(x0 + i * CELL, z0 + j * CELL);
  const grid: Grid = { x0, z0, cell: CELL, cols, rows, h: hs };
  const heightAt = (x: number, z: number) => {
    const u = (x - x0) / CELL;
    const v = (z - z0) / CELL;
    if (!(u >= 0 && v >= 0 && u < cols && v < rows)) return SEA_BED;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const fu = u - i;
    const fv = v - j;
    const at = j * (cols + 1) + i;
    // (Each square is two triangles, cut from its +x corner to its +z corner: as the scene draws it.)
    if (fu + fv <= 1) return hs[at] + fu * (hs[at + 1] - hs[at]) + fv * (hs[at + cols + 1] - hs[at]);
    const far = hs[at + cols + 2];
    return far + (1 - fu) * (hs[at + cols + 1] - far) + (1 - fv) * (hs[at + 1] - far);
  };
  const slopeAt = (x: number, z: number, out: [number, number]) => {
    const u = (x - x0) / CELL;
    const v = (z - z0) / CELL;
    out[0] = out[1] = 0;
    if (!(u >= 0 && v >= 0 && u < cols && v < rows)) return out;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const at = j * (cols + 1) + i;
    if (u - i + (v - j) <= 1) {
      out[0] = (hs[at + 1] - hs[at]) / CELL;
      out[1] = (hs[at + cols + 1] - hs[at]) / CELL;
    } else {
      out[0] = (hs[at + cols + 2] - hs[at + cols + 1]) / CELL;
      out[1] = (hs[at + cols + 2] - hs[at + 1]) / CELL;
    }
    return out;
  };

  // --- What stands on it.
  const obstacles: Obstacle[] = [];
  const kinds = place?.kinds ?? COVER[contract.biome];
  const free = (x: number, z: number, gap: number, muster = 12, banner = 7) =>
    Math.abs(x) < halfX - 4 && Math.abs(z) < halfZ - 4 && heightAt(x, z) > 0.3 && !spawns.some((q) => Math.hypot(q.x - x, q.z - z) < muster) && !points.some((q) => Math.hypot(q.x - x, q.z - z) < banner) && !obstacles.some((o) => Math.hypot(o.x - x, o.z - z) < gap + (o.kind === 'crag' || o.model ? o.r : 0));
  // The place itself: what its plan says stands there.
  for (const q of place?.pieces ?? []) {
    const def = PIECES[q.m];
    // (A piece on the edge of a bank might find its foot in the water: it's left out, not drowned.)
    if (heightAt(q.x, q.z) <= 0.05) continue;
    const s = q.s;
    const o: Obstacle = { kind: def.kind, x: q.x, z: q.z, r: def.r * s, h: def.h * s, rot: q.rot, s, model: q.m, k: def.k };
    if (def.hp !== undefined) o.hp = o.maxHp = Math.round(def.hp * s);
    if (q.side !== undefined) o.side = q.side;
    if (q.dye) o.color = q.dye;
    if (q.coat) o.coat = q.coat;
    if (def.burns) o.burns = true;
    if (def.perch) o.perch = def.perch * s;
    obstacles.push(o);
    if (!def.half) continue;
    // Long: more of the same ground, to either side of its middle, near enough together that nobody slips through.
    const L = def.half * s;
    const n = Math.ceil(L / (def.r * s * 1.5));
    const [ux, uz] = def.along === 'z' ? [Math.sin(q.rot), Math.cos(q.rot)] : [Math.cos(q.rot), -Math.sin(q.rot)];
    o.parts = [];
    for (let i = -n; i <= n; i++) {
      if (i === 0) continue;
      const x = q.x + (ux * L * i) / n;
      const z = q.z + (uz * L * i) / n;
      const more: Obstacle = { kind: 'part', x, z, r: o.r, h: o.h, rot: q.rot, s, of: o };
      if (o.hp !== undefined) more.hp = more.maxHp = o.hp;
      o.parts.push(more);
      obstacles.push(more);
    }
  }
  // Each army's camp, behind where it musters: a few tents in its colours.
  if (contract.kind === 'front') {
    spawns.forEach((q, side) => {
      const back = Math.sign(q.z);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 10.4 + (r() - 0.5) * 2;
        const z = q.z + back * (10.5 + Math.abs(i - 2) * -2.2 + r() * 1.4);
        obstacles.push({ kind: 'tent', x, z, r: 3.9, h: 4.4, rot: Math.atan2(-x * 0.4, -back) + (r() - 0.5) * 0.5, s: 1.2 + r() * 0.3, side: side as 0 | 1 });
      }
    });
  }
  // Crags: landmarks, well apart, out of the way of the muster and the banners.
  for (let tries = 0, n = 0; n < land.crags && tries < 400; tries++) {
    const x = (r() - 0.5) * (halfX * 2 - 14);
    const z = (r() - 0.5) * (halfZ * 2 - 44);
    if (!free(x, z, 5, 20, 13) || built(x, z, 5) || obstacles.some((o) => o.kind === 'crag' && Math.hypot(o.x - x, o.z - z) < 42)) continue;
    const s = (0.8 + r() * 0.55) * GROW;
    obstacles.push({ kind: 'crag', x, z, r: 2.3 * s, h: 10 * s, rot: r() * TAU, s });
    n++;
  }
  const COVER_COUNT = place?.cover ?? 190;
  const start = obstacles.length;
  const cover = (kind: ObstacleKind, x: number, z: number) => {
    const own = 0.8 + r() * 0.6;
    const s = own * (kind === 'tree' || kind === 'pillar' ? 1.4 : kind === 'wall' ? 1.2 : 1.3);
    const base = kind === 'tree' || kind === 'cactus' ? { r: 0.6, h: 5 } : kind === 'pillar' ? { r: 0.9, h: 5 } : kind === 'wall' ? { r: 1.8, h: 2 } : kind === 'crystal' ? { r: 0.9, h: 3 } : { r: 1.5, h: 1.8 };
    const hp = Math.round((COVER_HP[kind] ?? 200) * own);
    const o: Obstacle = { kind, x, z, r: base.r * s, h: base.h * s, rot: r() * TAU, s, maxHp: hp, hp };
    const looks = place?.looks[kind as 'tree' | 'rock' | 'pillar'];
    if (looks) [o.model, o.k] = looks[Math.floor(r() * looks.length)];
    if (kind === 'tree') o.burns = true;
    obstacles.push(o);
  };
  // Cover comes in places: a wood, a field of boulders, a row of old stones, each mostly of one kind, with open
  // ground between them.
  const gathered = Math.round(COVER_COUNT * land.gathered);
  const places: { x: number; z: number; r: number; kind: ObstacleKind }[] = [];
  for (let tries = 0; places.length < 11 && tries < 400; tries++) {
    const x = (r() - 0.5) * (halfX * 2 - 20);
    const z = (r() - 0.5) * (halfZ * 2 - 36);
    if (places.some((q) => Math.hypot(q.x - x, q.z - z) < 34) || built(x, z, 2) || spawns.some((q) => Math.hypot(q.x - x, q.z - z) < 22)) continue;
    places.push({ x, z, r: 11 + r() * 9, kind: kinds[places.length % kinds.length] });
  }
  for (let tries = 0; places.length > 0 && obstacles.length - start < gathered && tries < 6000; tries++) {
    const q = places[tries % places.length];
    const a = r() * TAU;
    const d = Math.sqrt(r()) * q.r;
    const x = q.x + Math.sin(a) * d;
    const z = q.z + Math.cos(a) * d;
    const kind = r() < 0.78 ? q.kind : kinds[Math.floor(r() * kinds.length)];
    if (!built(x, z, 0.5) && free(x, z, kind === 'tree' || kind === 'cactus' || kind === 'pillar' ? 4.6 : 5.6)) cover(kind, x, z);
  }
  for (let tries = 0; obstacles.length - start < COVER_COUNT && tries < 6000; tries++) {
    const x = (r() - 0.5) * (halfX * 2 - 8);
    const z = (r() - 0.5) * (halfZ * 2 - 8);
    if (!built(x, z, 0.5) && free(x, z, 8.5)) cover(kinds[Math.floor(r() * kinds.length)], x, z);
  }
  // The bay under the Sky Dock is cut once everything else is where it is, so that nothing else has moved for it.
  if (contract.id === 'magacia') {
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) hs[j * (cols + 1) + i] = shoreline(x0 + i * CELL, z0 + j * CELL, hs[j * (cols + 1) + i]);
    const gone = (o: Obstacle) => {
      const { along, side } = dockWhere(o.x, o.z);
      return heightAt(o.x, o.z) < 0.4 || (along > 5 && along < DOCK.to && Math.abs(side) < DOCK.path + o.r + 0.5);
    };
    const left = obstacles.filter((o) => !gone(o.of ?? o));
    obstacles.splice(0, obstacles.length, ...left);
    place?.roads.push({ pts: [dockAt(1), dockAt(DOCK.from + 1)], w: 2 });
  }
  // (The fountain's in its place whichever way you've come to the square.)
  if (contract.id === KING.overthrow) obstacles.unshift(...squareOf());
  return { kind: 'battle', biome: contract.biome, halfX, halfZ, round: false, heightAt, slopeAt, grid, land, seed, place: place ?? undefined, contract: contract.like ?? contract.id, night: isCause(contract.id) || contract.id === KING.overthrow || contract.id === LANTERN_ID || contract.id === RECORDS || contract.id === EMBERS, obstacles, spawns, points, stations: [] };
}
