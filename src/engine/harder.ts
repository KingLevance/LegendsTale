/* Harder versions of the jobs you've already done. Every contract and hunt has its own level, and stays there: come back
   ten levels on and it's as easy as it ought to be. For whoever wants a fight that's up to them, each can be taken again at
   any of `RUNGS` instead, one after another: win it at one and the next is up on the board. Everybody in it is of that level,
   as clever as they come, and it pays to match. */
import { CONTRACT_BY_ID, CONTRACTS, HUNTS, KINGS, LANTERNS } from './content';
import type { ContractDef, Hero } from './types';

export const RUNGS = [30, 50, 75, 100];
const PAY: Record<number, { pay: number; xp: number }> = {
  30: { pay: 2800, xp: 3000 },
  50: { pay: 3800, xp: 7500 },
  75: { pay: 5000, xp: 11000 },
  100: { pay: 6500, xp: 15000 },
};
const RISE = new Set([...CONTRACTS, ...HUNTS, ...LANTERNS, ...KINGS].map((c) => c.id));

/** The levels this one can be taken at, besides its own: all they've won it at, and the next. */
export function rungsOf(hero: Pick<Hero, 'completed' | 'harder'>, id: string): number[] {
  if (!RISE.has(id) || !hero.completed[id]) return [];
  // (Only what's harder than it is anyway.)
  const up = RUNGS.filter((l) => l >= CONTRACT_BY_ID[id].level + 5);
  return up.slice(0, up.filter((l) => l <= (hero.harder?.[id] ?? 0)).length + 1);
}
/** The same job, at another level. (A hunt's a shorter piece of work than a war.) */
export function atLevel(c: ContractDef, level?: number): ContractDef {
  const pay = level && PAY[level];
  if (!pay) return c;
  const share = c.hunt ? 0.5 : c.kind === 'raid' ? 0.8 : 1;
  return { ...c, level, tier: 5, pay: Math.round(pay.pay * share), xp: Math.round(pay.xp * share) };
}

/** Any of the wars picked late in the story: back on one of the first contracts, it isn't as gentle as it was for somebody new,
    and there's as much to be learned from it. */
export const asJob = (c: ContractDef): ContractDef => ({ ...c, level: Math.max(c.level, 42), xp: Math.max(c.xp, 3900) });
/** What somebody would find it to be, if they took it now. */
export const asPosted = (hero: Hero, c: ContractDef): ContractDef => (hero.story?.choice && hero.story.pick === c.id && !hero.story.helped ? asJob(c) : c);
