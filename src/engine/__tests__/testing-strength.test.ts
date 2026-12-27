/* The testing switch: at full strength, unless you'd sooner be your own; and nothing of yours is any different for it. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame, reduce } from '../game';
import type { GameState } from '../types';

describe('testing at full strength', () => {
  const start = newGame(1, 'Bot', 'fire');
  const mine: GameState = { ...start, hero: { ...start.hero, level: 30, licensed: true } };
  const on = reduce(mine, { type: 'testing', on: true });

  it('is as strong as anybody gets, whatever level they are, till they say otherwise', () => {
    const [own, best] = [battleStats(mine.hero), battleStats(on.hero)];
    expect(best.power).toBeGreaterThan(own.power * 3);
    expect(best.maxHp).toBeGreaterThan(own.maxHp * 2.5);
    expect(on.hero.level).toBe(30);
    const same = reduce(on, { type: 'testingOwn', own: true });
    expect(battleStats(same.hero)).toEqual(own);
    expect(battleStats(reduce(same, { type: 'testingOwn', own: false }).hero)).toEqual(best);
  });

  it('leaves them exactly as they were', () => {
    for (const s of [on, reduce(on, { type: 'testingOwn', own: true })]) {
      const back = reduce(s, { type: 'testing', on: false }).hero;
      expect(battleStats(back)).toEqual(battleStats(mine.hero));
      expect(back).not.toHaveProperty('own');
      expect([back.level, back.gifts, back.forged, back.staffs, back.spells]).toEqual([30, mine.hero.gifts, mine.hero.forged, mine.hero.staffs, mine.hero.spells]);
    }
  });
});
