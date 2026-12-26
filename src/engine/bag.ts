/* Being shown how to change what you're carrying. The first time you come by a second weapon, or a second spell, the note
   in the corner sends you to your inventory, and in there you're walked through it (see Lesson in components/Inventory.tsx):
   put it on, take it off. `hero.bag` is how far along that is: 1 when there's a part of it to be shown, 2 once it's been. */
import type { Goal } from './goal';
import { testing } from './testing';
import type { Hero } from './types';

export type BagPart = 'staff' | 'spells' | 'outfit';
const PARTS: BagPart[] = ['staff', 'spells', 'outfit'];

/** What there is to show them just now, in order. */
export const bagDue = (hero: Hero): BagPart[] => (hero.licensed === false || testing(hero) ? [] : PARTS.filter((p) => hero.bag?.[p] === 1));

/** They've come by something: is it the first they've had to choose between? (Forms go along with whichever comes first:
    Bim's already shown them one. Whoever had two before there was a lesson has worked it out.) */
export function noticed(was: Hero, now: Hero): Hero {
  if (testing(was) !== testing(now)) return now;
  const second = (p: 'staffs' | 'spells') => was[p].length === 1 && now[p].length > 1;
  const bag = { ...now.bag, ...(second('staffs') && !now.bag?.staff && { staff: 1 as const }), ...(second('spells') && !now.bag?.spells && { spells: 1 as const }) };
  if (bag.staff === now.bag?.staff && bag.spells === now.bag?.spells) return now;
  return { ...now, bag: { ...bag, ...(now.outfits.length > 1 && !bag.outfit && { outfit: 1 as const }) } };
}
/** That part's been shown. */
export const shown = (hero: Hero, part: BagPart): Hero => ({ ...hero, bag: { ...hero.bag, [part]: 2 } });

const WHAT: Record<BagPart, string> = { staff: 'your weapon', spells: 'your spells', outfit: 'your form' };
/** For the corner of the screen. */
export function bagGoal(hero: Hero): Goal | null {
  const [part] = bagDue(hero);
  return part ? { title: 'Your Inventory', goal: `Open your Inventory, and learn how to change ${WHAT[part]}.`, color: '#7ee06a', who: 'bag' } : null;
}
