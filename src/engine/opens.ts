/* When each thing that's taught or sold is to be had. What rank a thing is says how good it is, and roughly how far on you'd
   want to be; and inside of that they come one after another, the dearest last, so there's something new every level or two
   from the first to the King, and at every school. (Everything there's to be bought is to be had just before him.) */
import { OUTFITS, RANKS, SPELLS, STAFFS } from './content';
import type { Hero } from './types';

/** From which level to which the things of each rank come. */
const BANDS: [number, number][] = [[1, 1], [3, 8], [8, 17], [17, 31], [31, 47]];
interface Thing {
  id: string;
  rank: number;
  price: number;
}
const at = new Map<string, number>();
/** One after another, the first of them `head` of a step in. */
function deal(all: Thing[], head: number) {
  BANDS.forEach(([from, to], rank) => {
    const some = all.filter((d) => d.rank === rank).sort((a, b) => a.price - b.price);
    some.forEach((d, i) => at.set(d.id, Math.floor(from + ((to - from) * (i + head)) / some.length)));
  });
}
const taught = Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.price > 0);
// (No two schools quite in step, or there'd be eight things to learn on one level and nothing on the next. A school's first
// proper lesson is on the first level of its rank, whichever it is.)
[...new Set(taught.map((s) => s.element))].forEach((el, i) => deal(taught.filter((s) => s.element === el), (i % 4) * 0.22));
deal(Object.values(OUTFITS).filter((d) => d.from === 'shop'), 0.5);
deal(Object.values(STAFFS).filter((d) => (d.from ?? 'shop') === 'shop'), 0.2);

/** The level it takes to be taught it, or to buy it. */
export const opensAt = (d: { id: string; rank: number }): number => at.get(d.id) ?? RANKS[d.rank].level;
/** Whether they've got that far. (Whoever had got to a thing's rank by renown, when that was what counted, has still.) */
export const opened = (hero: Pick<Hero, 'level' | 'rank'>, d: { id: string; rank: number }): boolean => hero.level >= opensAt(d) || (hero.rank ?? 0) >= Math.max(1, d.rank);
/** What there is to go and get now that wasn't there at the level they were at before. */
export const newlyOpen = (from: number, to: number) => [...taught, ...Object.values(OUTFITS), ...Object.values(STAFFS)].filter((d) => at.has(d.id) && opensAt(d) > from && opensAt(d) <= to);
