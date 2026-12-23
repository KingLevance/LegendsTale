/* Playtesting: every weapon, outfit and spell to hand, without spending or earning anything. What the mage really has is
   put by while it's on, and anything they come by goes to that as well, so turning it off leaves them as they'd have been. */
import { OUTFITS, SPELLS, STAFFS } from './content';
import type { Hero } from './types';

type Own = Pick<Hero, 'staffs' | 'outfits' | 'spells'>;
const own = (h: Own): Own => ({ staffs: h.staffs, outfits: h.outfits, spells: h.spells });

/** Everything there is. (Their own first, in the order they got it.) */
const all = (h: Own): Own => ({
  staffs: [...new Set([...h.staffs, ...Object.values(STAFFS).map((d) => d.id)])],
  outfits: [...new Set([...h.outfits, ...Object.values(OUTFITS).map((d) => d.id)])],
  spells: [...new Set([...h.spells, ...Object.values(SPELLS).filter((d) => !d.archived).map((d) => d.id)])],
});

export const testing = (h: Pick<Hero, 'kept'>) => !!h.kept;

/** On, or off again. */
export function setTesting(h: Hero, on: boolean): Hero {
  if (on === testing(h)) return h;
  if (on) return { ...h, ...all(h), kept: { ...own(h), loadout: h.loadout, sets: h.sets, set: h.set } };
  const { kept, ...rest } = h;
  return { ...rest, ...kept! };
}
/** What the mage really has, with what they're carrying now: for whatever adds to it. */
const real = (h: Hero): Hero => ({ ...h, ...own(h.kept!) });

/** Something happens to them (`by`), while they're testing: it's what they really have that's added to. */
export function whileTesting(h: Hero, by: (h: Hero) => Hero): Hero {
  const kept = h.kept!;
  const after = by(real(h));
  const fresh = after.spells.filter((s) => !kept.spells.includes(s));
  const spells = [...new Set(after.loadout.spells)];
  return { ...after, ...all(after), loadout: { ...after.loadout, spells }, kept: { ...kept, ...own(after), loadout: { ...kept.loadout, spells: [...kept.loadout.spells, ...fresh] } } };
}
/** (There may be more in the game than when it was turned on.) */
export const stockUp = (h: Hero): Hero => (testing(h) ? { ...h, ...all(h) } : h);
