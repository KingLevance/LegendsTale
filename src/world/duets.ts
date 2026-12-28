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
  /** When you're asked, till when, and when the one turns into the other: by the first one's clock. */
  asks: number;
  till: number;
  turns: number;
  /** What the second's worth in it, over what it is on its own. */
  more: number;
}
export const DUETS: readonly (Duet & { first: SpellId })[] = [
  { first: 'blackpyre', second: 'nestofnight', cut: 'nightmother', name: 'Nightmother', asks: 2.6, till: 6.4, turns: 7.4, more: 1.5 },
  { first: 'tidewyrm', second: 'stormdrake', cut: 'thunderdeep', name: 'Thunderdeep', asks: 3.2, till: 8, turns: 8.9, more: 1.5 },
  { first: 'tidewyrm', second: 'whiteout', cut: 'wyrmglass', name: 'Wyrmglass', asks: 3.2, till: 8, turns: 8.9, more: 1.5 },
  { first: 'pyrebeast', second: 'cyclone', cut: 'cinderspire', name: 'Cinderspire', asks: 4.9, till: 9.5, turns: 10.45, more: 1.5 },
  { first: 'gravemoon', second: 'genesis', cut: 'crownofmoons', name: 'Crown of Moons', asks: 4.3, till: 8.6, turns: 9.53, more: 1.5 },
  { first: 'stillwind', second: 'heavenbreak', cut: 'skyshear', name: 'Skyshear', asks: 1.6, till: 5.3, turns: 6, more: 1.5 },
  { first: 'hundredpalms', second: 'riftrend', cut: 'titanfold', name: 'Titanfold', asks: 2.3, till: 6.9, turns: 7.88, more: 1.5 },
  { first: 'riftrend', second: 'reaperstoll', cut: 'quietharvest', name: 'Quiet Harvest', asks: 3.5, till: 6.8, turns: 7.45, more: 1.5 },
  { first: 'thunderfang', second: 'judgment', cut: 'stormcage', name: 'Stormcage', asks: 2.2, till: 5.4, turns: 5.95, more: 1.5 },
];

/** The same, where what's under way is a weapon's special move and the spell's of the weapon's own school. (The move was paid for with
    the meter; only the spell's to pay for.) */
export const ARM_DUETS: readonly (Duet & { arm: StaffId })[] = [
  { arm: 'hearthbook', first: 'blazetale', second: 'dragonbreath', cut: 'happilynever', name: 'Happily Never After', asks: 1.5, till: 4.75, turns: 5.15, more: 1.5 },
  { arm: 'moonbook', first: 'moonread', second: 'blizzard', cut: 'littlesnow', name: 'A Little Snow', asks: 2.2, till: 6.1, turns: 6.62, more: 1.5 },
  { arm: 'heartstrings', first: 'curtaincall', second: 'nestofnight', cut: 'shadowplay', name: 'Shadow Play', asks: 1.6, till: 5.2, turns: 5.68, more: 1.5 },
  { arm: 'wardrum', first: 'earthdrum', second: 'worldshaker', cut: 'runninghills', name: 'The Hills Get Up', asks: 0.7, till: 3.8, turns: 4.12, more: 1.5 },
  { arm: 'aethercannon', first: 'starbreaker', second: 'singularity', cut: 'bottomless', name: 'Bottomless', asks: 0.9, till: 4.1, turns: 4.56, more: 1.5 },
  { arm: 'galefans', first: 'tempest', second: 'eyeofstorm', cut: 'stormwaltz', name: 'Stormwaltz', asks: 1.1, till: 4.3, turns: 4.74, more: 1.5 },
];
const ALL: readonly Duet[] = [...DUETS, ...ARM_DUETS];

/** All those this one could turn into, with what's being carried (Tidewyrm has two). */
export const duetsOf = (first: string, spells: readonly (SpellId | null)[]) => ALL.filter((d) => d.first === first && spells.includes(d.second));
export const duetBy = (cut: string) => ALL.find((d) => d.cut === cut) ?? null;
/** The scenes any of these, and what's in your hand, might turn into. */
export const duetsIn = (spells: readonly (SpellId | null)[], arm: StaffId) => ALL.filter((d) => (d.arm ? d.arm === arm : spells.includes(d.first as SpellId)) && spells.includes(d.second)).map((d) => d.cut);
