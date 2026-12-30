import { describe, expect, it } from '@jest/globals';
import { OUTFITS, STAFFS } from '../content';
import { type BattleStats, battleStats, newGame, type StatId, statParts } from '../game';
import type { Hero, OutfitId, StaffId } from '../types';

const NUMBER: Record<StatId, (s: BattleStats) => number> = {
  maxHp: (s) => s.maxHp, maxMana: (s) => s.maxMana, manaRegen: (s) => s.manaRegen, power: (s) => s.power, hit: (s) => s.hit, pace: (s) => 1 / s.rate, defense: (s) => s.defense, speed: (s) => s.speed,
  dashes: (s) => s.dashes, dashBack: (s) => s.dashBack, thrift: (s) => s.thrift, ease: (s) => s.ease, surge: (s) => s.surge, guard: (s) => s.guard ?? 0, leech: (s) => s.leech ?? 0, thorns: (s) => s.thorns ?? 0,
};
const base = newGame(1, 'Aria', 'fire').hero;
const wearing = (level: number, staff: StaffId, outfit: OutfitId, more: Partial<Hero> = {}): Hero => ({ ...base, level, ...more, loadout: { staff, outfit, spells: ['firebolt', 'fireball', 'eclipse'] } });
const gifts = Object.fromEntries(Array.from({ length: 130 }, (_, i) => [i + 1, i > 100 && i % 10 === 9 ? 'mark' : 'x']));

describe('where the numbers come from', () => {
  it('adds up to the number, whoever it is and whatever they’ve got on', () => {
    const late: Partial<Hero> = { gifts, storied: ['tenthstep'], forged: ['reaper'], enchanted: { vampire: 3 }, story: { ending: 'spare' } as Hero['story'] };
    const all = [...Object.values(OUTFITS).map((o) => wearing(60, 'reaper', o.id, late)), ...Object.values(STAFFS).map((s) => wearing(33, s.id, 'vampire', late)), wearing(1, 'wand', 'wizard'), wearing(100, 'tenthstep', 'kingsfear', late)];
    for (const hero of all) {
      const stats = battleStats(hero);
      const parts = statParts(hero);
      for (const id of Object.keys(NUMBER) as StatId[]) {
        const sum = parts[id].reduce((n, p) => n + p.adds, 0);
        // (Health, mana, attack and defense are whole numbers by the time they're used.)
        expect(Math.abs(sum - NUMBER[id](stats))).toBeLessThan(['maxHp', 'maxMana', 'power', 'defense'].includes(id) ? 0.501 : 1e-6);
      }
    }
  });

  it('says who put it there, and leaves out whoever put in nothing', () => {
    const new_ = statParts(wearing(1, 'wand', 'wizard', { story: undefined }));
    expect(new_.power.map((p) => p.from)).toEqual(['level']);
    expect(new_.guard).toEqual([]);
    const late = statParts(wearing(60, 'reaper', 'vampire', { gifts, story: { ending: 'spare' } as Hero['story'] }));
    expect(late.power.map((p) => p.from)).toEqual(['level', 'weapon', 'resonance', 'form', 'stair', 'whole']);
    expect(late.leech.map((p) => p.from)).toEqual(['form']);
  });
});
