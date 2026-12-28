/* Playtesting: every weapon, outfit, spell and pet to hand, without spending or earning anything. What the mage really has is
   put by while it's on, and anything they come by goes to that as well, so turning it off leaves them as they'd have been.
   They fight at full strength as well (the top level, with everything the King's Stair ever gives: see `BEST` in game.ts), or
   they'd be wearing the best there is and hitting like themselves; unless they say otherwise (`kept.own`). */
import { OUTFITS, SPELLS, STAFFS } from './content';
import { growsAt, PET_KINDS } from './pets';
import type { Hero } from './types';

type Own = Pick<Hero, 'staffs' | 'outfits' | 'spells' | 'pets' | 'pet' | 'snacks'>;
/** (With no pets put by as none, and not as nothing: that's how one put by before there were any is told. See stockUp.) */
const own = (h: Own): Own => ({ staffs: h.staffs, outfits: h.outfits, spells: h.spells, pets: h.pets ?? {}, pet: h.pet ?? null, snacks: h.snacks ?? {} });
/** ...and back as it was. */
const given = (k: Own): Own => ({ staffs: k.staffs, outfits: k.outfits, spells: k.spells, pets: Object.keys(k.pets ?? {}).length ? k.pets : undefined, pet: k.pet ?? undefined, snacks: Object.keys(k.snacks ?? {}).length ? k.snacks : undefined });
const LARDER = { biscuit: 99, tart: 99, cake: 99 };
const GROWN: Hero['pets'] = Object.fromEntries(PET_KINDS.map((k) => [k, growsAt(k)[1]]));

/** Everything there is. (Their own first, in the order they got it. `tried`: the pets as they've been trying them, at whatever age.) */
const all = (h: Own, tried?: Pick<Hero, 'pets' | 'pet'>): Own => ({
  pets: { ...GROWN, ...tried?.pets },
  pet: tried ? tried.pet : h.pet,
  snacks: LARDER,
  staffs: [...new Set([...h.staffs, ...Object.values(STAFFS).map((d) => d.id)])],
  outfits: [...new Set([...h.outfits, ...Object.values(OUTFITS).map((d) => d.id)])],
  spells: [...new Set([...h.spells, ...Object.values(SPELLS).filter((d) => !d.archived).map((d) => d.id)])],
});

export const testing = (h: Pick<Hero, 'kept'>) => !!h.kept;

/** On, or off again. */
export function setTesting(h: Hero, on: boolean): Hero {
  if (on === testing(h)) return h;
  if (on) return { ...h, ...all(h), kept: { ...own(h), loadout: h.loadout, sets: h.sets, set: h.set, enchanted: h.enchanted ?? {} } };
  const { kept, ...rest } = h;
  const { own: _, ...was } = kept!;
  // (Forms are enchanted for nothing while it's on, so those go back as well.)
  return { ...rest, ...was, ...given(was), enchanted: was.enchanted && Object.keys(was.enchanted).length ? was.enchanted : undefined };
}
/** What the mage really has, with what they're carrying now: for whatever adds to it. */
const real = (h: Hero): Hero => ({ ...h, ...given(h.kept!) });

/** Something happens to them (`by`), while they're testing: it's what they really have that's added to. */
export function whileTesting(h: Hero, by: (h: Hero) => Hero): Hero {
  const kept = h.kept!;
  const after = by(real(h));
  const fresh = after.spells.filter((s) => !kept.spells.includes(s));
  const spells = [...new Set(after.loadout.spells)];
  return { ...after, ...all(after, h), loadout: { ...after.loadout, spells }, kept: { ...kept, ...own(after), loadout: { ...kept.loadout, spells: [...kept.loadout.spells, ...fresh] } } };
}
/** (There may be more in the game than when it was turned on.) */
export function stockUp(h: Hero): Hero {
  if (!h.kept) return h;
  // (Turned on before there were pets: what they've got of those is what's theirs.)
  if (!h.kept.pets) return { ...h, ...all(h), kept: { ...h.kept, pets: own(h).pets, pet: own(h).pet, snacks: own(h).snacks } };
  return { ...h, ...all(h, h) };
}
