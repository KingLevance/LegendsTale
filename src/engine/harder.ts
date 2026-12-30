/* Harder versions of the jobs you've already done. Every contract and hunt has its own level, and stays there: come back
   ten levels on and it's as easy as it ought to be. For whoever wants a fight that's up to them, each can be taken again at
   any of `RUNGS` instead, one after another: win it at one and the next is up on the board. Everybody in it is of that level,
   as clever as they come, and it pays to match. */
import { CONTRACTS, HUNTS, KINGS, LANTERNS } from './content';
import type { ContractDef, Hero } from './types';

export const RUNGS = [30, 50, 75, 100];
const PAY: Record<number, { pay: number; xp: number }> = {
  30: { pay: 2800, xp: 6000 },
  50: { pay: 3800, xp: 9000 },
  75: { pay: 5000, xp: 13000 },
  100: { pay: 6500, xp: 18000 },
};
const RISE = new Set([...CONTRACTS, ...HUNTS, ...LANTERNS, ...KINGS].map((c) => c.id));

/** The levels this one can be taken at, besides its own: all they've won it at, and the next. */
export function rungsOf(hero: Pick<Hero, 'completed' | 'harder'>, id: string): number[] {
  if (!RISE.has(id) || !hero.completed[id]) return [];
  return RUNGS.slice(0, RUNGS.filter((l) => l <= (hero.harder?.[id] ?? 0)).length + 1);
}
/** The same job, at another level. (A hunt's a shorter piece of work than a war.) */
export function atLevel(c: ContractDef, level?: number): ContractDef {
  const pay = level && PAY[level];
  if (!pay) return c;
  const share = c.hunt ? 0.5 : c.kind === 'raid' ? 0.8 : 1;
  return { ...c, level, tier: 5, pay: Math.round(pay.pay * share), xp: Math.round(pay.xp * share) };
}
