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
  /** When you're asked, till when, and when the one turns into the other: by the first one's clock. */
  asks: number;
  till: number;
  turns: number;
  /** What the second's worth in it, over what it is on its own. */
  more: number;
}
export const DUETS: readonly Duet[] = [{ first: 'blackpyre', second: 'nestofnight', cut: 'nightmother', name: 'Nightmother', asks: 2.6, till: 6.4, turns: 7.4, more: 1.5 }];

export const duetOf = (first: string, spells: readonly (SpellId | null)[]) => DUETS.find((d) => d.first === first && spells.includes(d.second)) ?? null;
export const duetBy = (cut: string) => DUETS.find((d) => d.cut === cut) ?? null;
/** The scenes any of these might turn into. */
export const duetsIn = (spells: readonly (SpellId | null)[]) => DUETS.filter((d) => spells.includes(d.first) && spells.includes(d.second)).map((d) => d.cut);
