/* What the three nights between the big battles have in common (see engine/records.ts for what's said on them): somewhere
   to be put down, things lying about to be found, papers that stop the world while they're read, and an end to come to.
   Each has a script of its own:

     search.ts   the Record House, crept round in the dark
     embers.ts   the Record House, burning
     tombs.ts    the Kings' Hill

   The sim runs whichever it is (`stepNight`), and nightview.ts draws what only they have. */
import type { Rival } from './rival';
import type { Embers } from './embers';
import { embersLabel, embersWay, stepEmbers } from './embers';
import type { Search } from './search';
import { searchLabel, searchWay, stepSearch } from './search';
import type { Sim, Unit } from './sim';
import type { Spot } from './spots';
import type { Tombs } from './tombs';
import { stepTombs, tombsLabel, tombsWay } from './tombs';

export type { Spot };
/** Something lying about that you're there for: papers behind a door, a box out of the fire, a stone to be read. */
export interface Thing extends Spot {
  /** `held`: in your hands. `gone`: found, or on the cart, or burned. */
  is: 'there' | 'held' | 'gone';
}
export interface NightBase extends Spot {
  /** Seconds into whatever stage it's at. */
  t: number;
  things: Thing[];
  /** Which papers you're reading (see `pagesFor` in records.ts): nothing moves till they're put away. */
  page: string | null;
  /** It's gone dark, while you're put back. */
  dark: boolean;
}
export type Night = Search | Embers | Tombs;

/** What they may ask of the sim. */
export interface NightKit {
  put(u: Unit, x: number, z: number): void;
  /** You, put down at a spot, looking at another. */
  back(x: number, z: number, to: Spot): void;
  /** Nothing stands between two spots that's high enough to hide behind. */
  clear(a: Spot, b: Spot): boolean;
  /** Perrin, beside you; and not there to fight. */
  rook(x: number, z: number): Unit;
  /** One of the Concord's people, after you. */
  warden(x: number, z: number, i: number): Unit;
  /** Somebody who's only there: going nowhere, and nobody's enemy. */
  someone(name: string, look: Unit['look'], x: number, z: number): Unit;
  /** How many are still after you; and off they go, whoever's left. */
  left(): number;
  dismiss(): void;
  /** A building goes up. */
  burn(at: Spot): void;
  /** Whoever keeps the hill gets up. */
  keeper(): void;
  act(id: string, x: number, z: number): void;
  sound(id: string, x: number, z: number): void;
  feed(text: string): void;
}

export const quiet = (r: Rival) => !r.line && !r.queue.length;
export const far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const hint = (r: Rival, text: string, time = 0.3) => void Object.assign(r, { hint: text, hintLeft: time });

/** Nobody's after you: there's time to read. */
export const calmNight = (n: Night) => (n.kind === 'records' ? n.stage === 'hello' || n.stage === 'read' || n.telling : n.kind === 'embers' ? n.stage !== 'carry' && n.stage !== 'hold' : n.stage !== 'fight' && n.stage !== 'keeper');
export function stepNight(n: Night, r: Rival, sim: Sim, dt: number, kit: NightKit): Spot | null {
  n.t += dt;
  return n.kind === 'records' ? stepSearch(n, r, sim, dt, kit) : n.kind === 'embers' ? stepEmbers(n, r, sim, dt, kit) : stepTombs(n, r, sim, dt, kit);
}
export const nightLabel = (n: Night) => (n.kind === 'records' ? searchLabel(n) : n.kind === 'embers' ? embersLabel(n) : tombsLabel(n));
/** Where the arrow points, and why. (Null: at whoever's after you; or nowhere, if nobody is.) */
export const nightWay = (n: Night, sim: Sim): { at: Spot; near: number; say: string } | null => (n.kind === 'records' ? searchWay(n) : n.kind === 'embers' ? embersWay(n, sim) : tombsWay(n));
