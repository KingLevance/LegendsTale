/* Harder versions of the jobs you've done: when they're there, what they pay, and that everybody in one is of its level. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID } from '../../engine/content';
import { battleStats, newGame, reduce } from '../../engine/game';
import { atLevel, RUNGS, rungsOf } from '../../engine/harder';
import type { GameState } from '../../engine/types';
import { makeBattleSim } from '../sim';

const start = reduce(newGame(1, 'Aria', 'fire'), { type: 'licensed', passed: true });
const won = (s: GameState, contract: string, level?: number, victory = true) => reduce(s, { type: 'contractFinished', result: { contract, victory, kills: 1, loot: 0, level } });

describe('a harder version of a job', () => {
  it('is on the board once the job’s been won, and one after another from there', () => {
    expect(rungsOf(start.hero, 'border')).toEqual([]);
    let s = won(start, 'border');
    expect(s.lastPayout?.opened).toBe(30);
    expect(rungsOf(s.hero, 'border')).toEqual([30]);
    s = won(s, 'border', 30, false);
    expect(rungsOf(s.hero, 'border')).toEqual([30]);
    expect(s.lastPayout?.opened).toBeUndefined();
    s = won(s, 'border', 30);
    expect(s.lastPayout).toMatchObject({ level: 30, opened: 50 });
    s = won(s, 'border', 30);
    expect(s.lastPayout?.opened).toBeUndefined();
    for (const l of [50, 75, 100]) s = won(s, 'border', l);
    expect(rungsOf(s.hero, 'border')).toEqual(RUNGS);
    expect(s.lastPayout?.opened).toBeUndefined();
    // (And winning the easy one again takes nothing away.)
    expect(rungsOf(won(s, 'border').hero, 'border')).toEqual(RUNGS);
  });

  it('pays more the harder it is, and leaves the job itself alone', () => {
    const c = CONTRACT_BY_ID.border;
    expect(atLevel(c)).toBe(c);
    let last = c;
    for (const l of RUNGS) {
      const d = atLevel(c, l);
      expect(d.level).toBe(l);
      for (const k of ['pay', 'xp'] as const) expect(d[k]).toBeGreaterThan(last[k]);
      last = d;
    }
  });

  it('never teaches less than the job itself does', () => {
    for (const c of Object.values(CONTRACT_BY_ID)) {
      const [first] = rungsOf({ completed: { [c.id]: 1 } }, c.id);
      if (first) expect([c.id, first > c.level!, atLevel(c, first).xp > c.xp]).toEqual([c.id, true, true]);
    }
  });

  it('isn’t offered for the Stair, or where there’s nobody to fight', () => {
    const hero = { completed: { stair: 3, records: 1 } };
    for (const id of ['stair', 'records']) expect(rungsOf(hero, id)).toEqual([]);
  });

  it('has everybody in it of that level, however strong you are, and nobody any stronger for your being', () => {
    const at = (level: number) => battleStats({ ...start.hero, level });
    const foes = (you: number, level?: number) => makeBattleSim('border', 5, at(you), null, null, 1, false, undefined, level).units.filter((u) => u.team === 1);
    for (const u of foes(20, 50)) expect(u.level).toBe(50);
    for (const u of foes(20)) expect(u.level).toBe(CONTRACT_BY_ID.border.level);
    const hp = (us: { maxHp: number }[]) => us.reduce((n, u) => n + u.maxHp, 0);
    expect(hp(foes(100))).toBe(hp(foes(1)));
    expect(hp(foes(20, 100))).toBeGreaterThan(hp(foes(20, 50)) * 1.5);
  });
});
