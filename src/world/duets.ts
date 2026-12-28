/* Two great spells carried together, the one able to come in on the other: while the first is under way there's a moment you're
   asked, and if you say so the second takes the scene over, and it's something neither of them is alone (each has a file of its
   own; Nightmother is nightmother.ts). Both are paid for. (How it's asked is Duet.tsx; sim.ts sees to the rest.) */
import type { SpellId } from '../engine/types';

export interface Duet {
  first: SpellId;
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
}
export const DUETS: readonly Duet[] = [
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

/** All those this one could turn into, with what's being carried (Tidewyrm has two, and Gravemoon). */
export const duetsOf = (first: string, spells: readonly (SpellId | null)[]) => DUETS.filter((d) => d.first === first && spells.includes(d.second));
export const duetBy = (cut: string) => DUETS.find((d) => d.cut === cut) ?? null;
/** The scenes any of these might turn into. */
export const duetsIn = (spells: readonly (SpellId | null)[]) => DUETS.filter((d) => spells.includes(d.first) && spells.includes(d.second)).map((d) => d.cut);
