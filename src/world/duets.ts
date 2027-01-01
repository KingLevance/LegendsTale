/* Two great spells carried together, the one able to come in on the other: while the first is under way there's a moment you're
   asked, and if you say so the second takes the scene over, and it's something neither of them is alone (each has a file of its
   own; Nightmother is nightmother.ts). Both are paid for. (How it's asked is Duet.tsx; sim.ts sees to the rest.) */
import type { SpellId, StaffId } from '../engine/types';

export interface Duet {
  /** What it comes in on: a spell; or, with `arm`, that weapon's special move. */
  first: string;
  arm?: StaffId;
  second: SpellId;
  /** The scene that takes over (see `defineMove`), and what it's called. */
  cut: string;
  name: string;
  /** When you're asked, till when, and when the one turns into the other: by the first one's clock. (As good as from the start of it, and right up
   *  to the turn: with a scene like that going on, three seconds of it's gone before you've looked.) */
  asks: number;
  till: number;
  turns: number;
  /** What the second's worth in it, over what it is on its own. */
  more: number;
  /** It isn't a spell that comes in on it, but Perrin. */
  friend?: boolean;
}
export const DUETS: readonly (Duet & { first: SpellId })[] = [
  { first: 'blackpyre', second: 'nestofnight', cut: 'nightmother', name: 'Nightmother', asks: 0.6, till: 7.15, turns: 7.4, more: 1.5 },
  { first: 'tidewyrm', second: 'stormdrake', cut: 'thunderdeep', name: 'Thunderdeep', asks: 0.6, till: 8.65, turns: 8.9, more: 1.5 },
  { first: 'tidewyrm', second: 'whiteout', cut: 'wyrmglass', name: 'Wyrmglass', asks: 0.6, till: 8.65, turns: 8.9, more: 1.5 },
  { first: 'pyrebeast', second: 'cyclone', cut: 'cinderspire', name: 'Cinderspire', asks: 0.6, till: 10.2, turns: 10.45, more: 1.5 },
  { first: 'gravemoon', second: 'genesis', cut: 'crownofmoons', name: 'Crown of Moons', asks: 0.6, till: 9.28, turns: 9.53, more: 1.5 },
  { first: 'stillwind', second: 'heavenbreak', cut: 'skyshear', name: 'Skyshear', asks: 0.6, till: 5.75, turns: 6, more: 1.5 },
  { first: 'hundredpalms', second: 'riftrend', cut: 'titanfold', name: 'Titanfold', asks: 0.6, till: 7.63, turns: 7.88, more: 1.5 },
  { first: 'riftrend', second: 'reaperstoll', cut: 'quietharvest', name: 'Quiet Harvest', asks: 0.6, till: 7.2, turns: 7.45, more: 1.5 },
  { first: 'thunderfang', second: 'judgment', cut: 'stormcage', name: 'Stormcage', asks: 0.6, till: 5.7, turns: 5.95, more: 1.5 },
  { first: 'stormdrake', second: 'chronolock', cut: 'longsecond', name: 'The Long Second', asks: 0.6, till: 14, turns: 14.25, more: 1.5 },
  { first: 'whiteout', second: 'starfall', cut: 'starsnow', name: 'Starsnow', asks: 0.6, till: 3.8, turns: 4.05, more: 1.5 },
  { first: 'genesis', second: 'eclipse', cut: 'blackhalo', name: 'Black Halo', asks: 0.6, till: 13.05, turns: 13.3, more: 1.5 },
  { first: 'gravemoon', second: 'titansthrow', cut: 'moonpitch', name: 'Moonpitch', asks: 0.6, till: 9.28, turns: 9.53, more: 1.5 },
];

/** The same, where what's under way is a weapon's special move and the spell's of the weapon's own school. (The move was paid for with
    the meter; only the spell's to pay for.) */
export const ARM_DUETS: readonly (Duet & { arm: StaffId })[] = [
  { arm: 'hearthbook', first: 'blazetale', second: 'dragonbreath', cut: 'happilynever', name: 'Happily Never After', asks: 0.6, till: 4.9, turns: 5.15, more: 1.5 },
  { arm: 'moonbook', first: 'moonread', second: 'blizzard', cut: 'littlesnow', name: 'A Little Snow', asks: 0.6, till: 6.37, turns: 6.62, more: 1.5 },
  { arm: 'heartstrings', first: 'curtaincall', second: 'nestofnight', cut: 'shadowplay', name: 'Shadow Play', asks: 0.6, till: 5.43, turns: 5.68, more: 1.5 },
  { arm: 'wardrum', first: 'earthdrum', second: 'worldshaker', cut: 'runninghills', name: 'The Hills Get Up', asks: 0.6, till: 3.87, turns: 4.12, more: 1.5 },
  { arm: 'aethercannon', first: 'starbreaker', second: 'singularity', cut: 'bottomless', name: 'Bottomless', asks: 0.6, till: 4.31, turns: 4.56, more: 1.5 },
  { arm: 'galefans', first: 'tempest', second: 'eyeofstorm', cut: 'stormwaltz', name: 'Stormwaltz', asks: 0.6, till: 4.49, turns: 4.74, more: 1.5 },
];
const ALL: readonly Duet[] = [...DUETS, ...ARM_DUETS];

/** And one that's nobody's spell: Perrin, if he's on the job with you (see together.ts). It comes in on any great blow of yours, as soon as
    you say so. What it costs and what it's worth are what the other storm among those with a weapon's are. */
export const TOGETHER: Duet = { first: '', second: 'eyeofstorm', cut: 'backtoback', name: 'Back to Back', asks: 0.6, till: 0, turns: Infinity, more: 1.5, friend: true };
/** How long after you've said so. */
export const JOINS = 0.3;

/** All those this one could turn into, with what's being carried (Tidewyrm has two). */
export const duetsOf = (first: string, spells: readonly (SpellId | null)[]) => ALL.filter((d) => d.first === first && spells.includes(d.second));
export const duetBy = (cut: string) => (cut === TOGETHER.cut ? TOGETHER : (ALL.find((d) => d.cut === cut) ?? null));
/** The scenes any of these, and what's in your hand, might turn into. */
export const duetsIn = (spells: readonly (SpellId | null)[], arm: StaffId) => ALL.filter((d) => (d.arm ? d.arm === arm : spells.includes(d.first as SpellId)) && spells.includes(d.second)).map((d) => d.cut);
