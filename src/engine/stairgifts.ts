/* What there is to be won on the King's Stair, besides the pay: on certain steps there's something waiting, once each. The
   first twenty steps have a table; past that there's always something every fifth step, for as long as anybody can keep
   it up. It's yours the moment the step's won, however the rest of the climb goes (see `claim` in game.ts).

   `hero.gifts` says which have been had, by step, and what each turned out to be. Everything's told from that and from the
   furthest you've ever got, never from where you started: so starting part-way up can't skip one, or give it twice, and
   whoever'd been up there before there was anything to win is owed what they passed. */
import { lapOf, stepAt } from './climb';
import { OUTFITS, SPELLS, STAFFS } from './content';
import type { Hero, OutfitId, SpellId, StaffId } from './types';

/** What's on a step. (A weapon or a scroll is the first on its list that you haven't got.) */
export type GiftRow = { form: OutfitId } | { staff: StaffId[] } | { scroll: SpellId[] } | { purse: true } | { mark: true };

export const LADDER: Record<number, GiftRow> = {
  3: { scroll: ['whiteout', 'tidewyrm', 'supernova'] },
  5: { form: 'coldwarden' },
  // SWAP: stands in for the Stair's own first weapon.
  8: { staff: ['worldbreaker', 'reaper'] },
  10: { form: 'karrow' },
  // SWAP: stands in for the Stair's own spell.
  13: { scroll: ['heavenbreak', 'scalesoftruth', 'gravemoon'] },
  15: { form: 'oldking' },
  // SWAP: stands in for the Stair's own second weapon.
  18: { staff: ['aethercannon', 'moonbook'] },
  20: { form: 'starself' },
};
const LAST = Math.max(...Object.keys(LADDER).map(Number));
/** ...and from there on: every so many steps, and every other one of those is a mark. */
const EVERY = 5;

/** Each mark makes whatever you've got from the Stair (its forms, its weapons) hit this much harder. */
export const MARK_POWER = 0.03;
export const marksOf = (hero: Partial<Pick<Hero, 'gifts'>>) => Object.values(hero.gifts ?? {}).filter((g) => g === 'mark').length;

export function rowAt(step: number): GiftRow | null {
  if (step <= LAST) return LADDER[step] ?? null;
  return (step - LAST) % EVERY ? null : (step - LAST) % (EVERY * 2) ? { purse: true } : { mark: true };
}
/** The first step past `n` with anything on it. */
export function giftAfter(n: number): number {
  let s = Math.max(0, Math.floor(n)) + 1;
  while (!rowAt(s)) s++;
  return s;
}

/** What's paid for having it already; and what's in a purse, which comes with some renown. */
export const giftGold = (step: number) => 1500 + 200 * step;
export const purseOf = (step: number) => ({ gold: 2 * giftGold(step), renown: 40 * step });

/** One of them: what it is, and what it'd be for this mage. (`instead`: it's something they've got, so it's gold.) */
export interface StairGift {
  step: number;
  kind: 'form' | 'staff' | 'scroll' | 'purse' | 'mark';
  /** The form, weapon or spell. */
  id?: OutfitId | StaffId | SpellId;
  instead?: number;
}
/** What they really have, if they're only trying everything out (see testing.ts). */
const mine = (hero: Hero) => hero.kept ?? hero;

export function giftAt(hero: Hero, step: number): StairGift | null {
  const row = rowAt(step);
  if (!row) return null;
  const had = hero.gifts?.[step];
  const of = (kind: 'form' | 'staff' | 'scroll', ids: StairGift['id'][], has: string[]): StairGift => {
    // (One that's been had is told as it was, whatever they've come by since.)
    const id = had ? (ids.find((i) => i === had) ?? ids[0]) : (ids.find((i) => !has.includes(i!)) ?? ids[0]);
    return { step, kind, id, ...((had ? had === 'gold' : has.includes(id!)) && { instead: giftGold(step) }) };
  };
  if ('form' in row) return of('form', [row.form], mine(hero).outfits);
  if ('staff' in row) return of('staff', row.staff, mine(hero).staffs);
  if ('scroll' in row) return of('scroll', row.scroll, mine(hero).spells);
  return { step, kind: 'purse' in row ? 'purse' : 'mark' };
}

/** As far up as they've ever won, counting a climb they're still on. */
export const reached = (hero: Hero) => Math.max(hero.stair ?? 0, ...Object.keys(hero.gifts ?? {}).map(Number));
/** What's still to come, the nearest first. */
export function nextGifts(hero: Hero, n = 1, from = reached(hero)): StairGift[] {
  const out: StairGift[] = [];
  for (let s = giftAfter(from); out.length < n; s = giftAfter(s)) if (!hero.gifts?.[s]) out.push(giftAt(hero, s)!);
  return out;
}
/** Steps they've won and had nothing for yet, up to `to`. */
export function owedGifts(hero: Hero, to = hero.stair ?? 0): number[] {
  const out: number[] = [];
  for (let s = giftAfter(0); s <= to; s = giftAfter(s)) if (!hero.gifts?.[s]) out.push(s);
  return out;
}

/** The step it's on, for something that's only to be had there. */
export function stepOf(id: string): number | undefined {
  const at = Object.entries(LADDER).find(([, r]) => ('form' in r ? r.form === id : 'staff' in r ? r.staff.includes(id as StaffId) : 'scroll' in r && r.scroll.includes(id as SpellId)));
  return at && Number(at[0]);
}

/** Its name, and what it is in a line. */
export function giftWords(g: StairGift): { name: string; kind: string; line: string } {
  if (g.kind === 'form') return { name: OUTFITS[g.id as OutfitId].name, kind: 'Form', line: `${OUTFITS[g.id as OutfitId].good}.` };
  if (g.kind === 'staff') return { name: STAFFS[g.id as StaffId].name, kind: 'Weapon', line: `Power ${STAFFS[g.id as StaffId].power}. ${firstOf(STAFFS[g.id as StaffId].description)}` };
  if (g.kind === 'scroll') return { name: SPELLS[g.id as SpellId].name, kind: 'Scroll', line: firstOf(SPELLS[g.id as SpellId].description) };
  if (g.kind === 'purse') return { name: 'The King’s Purse', kind: 'Gold', line: `${purseOf(g.step).gold.toLocaleString('en-US')} gold, and ${purseOf(g.step).renown.toLocaleString('en-US')} renown.` };
  return { name: 'The King’s Mark', kind: 'Mark', line: `Everything you’ve won here hits ${Math.round(MARK_POWER * 100)}% harder, for good.` };
}
/** The first sentence of it. */
const firstOf = (s: string) => /^.*?[.!?](?= |$)/.exec(s)?.[0] ?? s;

/** Who's on that step, and which time round. */
export function whoOn(step: number): string {
  const lap = lapOf(step);
  return `${stepAt(step).name}${lap ? `, round ${lap + 1}` : ''}`;
}
