import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID, DASHES, MAX_LEVEL, PERKS, RANKS } from '../content';
import { battleStats, newGame, rankGift, rankOf, reduce, topLevel, xpToNext } from '../game';
import type { GameState } from '../types';

const at = (over: Partial<GameState['hero']>): GameState => {
  const s = newGame(1, 'Aria', 'fire');
  return { ...s, hero: { ...s.hero, licensed: true, ...over } };
};
const win = (s: GameState) => reduce(s, { type: 'contractFinished', result: { contract: 'gate', victory: true, kills: 100, loot: 0 } } as never);

describe('going further', () => {
  it('each level costs more than the last, without a jump where the curve changes', () => {
    for (let l = 1; l < MAX_LEVEL; l++) expect(xpToNext(l + 1)).toBeGreaterThan(xpToNext(l));
    expect(xpToNext(21) - xpToNext(20)).toBeLessThan(500);
  });
  it('stops at the top, and nobody who was past it loses anything', () => {
    const near = win(at({ level: MAX_LEVEL - 1, xp: xpToNext(MAX_LEVEL - 1) - 1 }));
    expect(near.hero.level).toBe(MAX_LEVEL);
    expect(topLevel(near.hero)).toBe(true);
    expect(near.hero.xp).toBe(0);
    expect(win(near).hero.level).toBe(MAX_LEVEL);
    expect(win(at({ level: 130 })).hero.level).toBe(130);
  });
  it('there are ranks past Apprentice, in order, each worth something', () => {
    RANKS.forEach((r, i) => i && expect(r.level).toBeGreaterThan(RANKS[i - 1].level));
    expect(RANKS.at(-1)).toMatchObject({ name: 'Legend', level: MAX_LEVEL });
    for (const [what, p] of Object.entries(PERKS)) {
      expect(RANKS[p.rank].perk).toBeTruthy();
      expect(what).toBeTruthy();
    }
    const h = at({ level: 1 }).hero;
    const as = (rank: number) => battleStats({ ...h, rank });
    expect(as(5)).toMatchObject({ thrift: 0, ease: 0, surge: 0 });
    expect(as(9)).toMatchObject({ thrift: PERKS.thrift.by, ease: PERKS.ease.by, surge: PERKS.surge.by });
    expect(as(9).power / as(8).power).toBeCloseTo(1 + PERKS.power.by, 1);
    expect(as(9).speed).toBe(as(5).speed);
    expect(rankOf({ level: MAX_LEVEL })).toBe(RANKS.length - 1);
    expect(CONTRACT_BY_ID.gate).toBeTruthy();
  });

  it('every rank dashes more often than the last, and never fewer in a row', () => {
    const h = at({}).hero;
    const all = RANKS.map((_, rank) => battleStats({ ...h, rank }));
    expect(DASHES).toHaveLength(RANKS.length);
    expect(all[0]).toMatchObject({ dashes: 1, dashBack: 1.8 });
    expect(all.at(-1)!.dashes).toBe(4);
    all.forEach((s, i) => {
      if (!i) return;
      expect(s.dashes).toBeGreaterThanOrEqual(all[i - 1].dashes);
      expect(s.dashBack).toBeLessThan(all[i - 1].dashBack);
      expect(rankGift(i)).toMatch(/dash/);
    });
  });
});
