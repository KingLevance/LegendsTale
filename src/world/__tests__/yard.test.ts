/* The soldiers in Magacia's yard: somebody to try things on, and not somebody who's gone at a touch. And how the ones a long way off
   show they've been struck. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { lit } from '../drill';
import { makeInput } from '../input';
import { damageUnit, lockedUnit, makeBattleSim, makeHubSim, setLock, step } from '../sim';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['spark', null, null] };
const DT = 1 / 30;
const at = (level: number) => {
  const stats = battleStats({ level, loadout });
  const sim = makeHubSim(stats);
  const y = sim.arena.yard!;
  Object.assign(sim.player, { x: y.x + 3, z: y.z + 3 });
  const go = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) step(sim, makeInput(), stats, loadout, DT);
  };
  go(DT);
  return { sim, stats, go, man: sim.units.find((u) => u.home && u.def.kind === 'soldier')! };
};

describe('a soldier in the yard', () => {
  it('loses the same share of himself to the same blow, whatever your level', () => {
    const left = [1, 50, 100].map((level) => {
      const { sim, stats, man } = at(level);
      damageUnit(sim, man, stats.power, true, man.element!, true);
      return man.hp / man.maxHp;
    });
    for (const k of left) expect(k).toBeCloseTo(1 - 1 / 21, 2);
  });

  it('is never gone at one blow, however great; and a greater one takes more', () => {
    const { sim, stats, man } = at(60);
    const took = [1, 10, 100].map((k) => {
      man.hp = man.maxHp;
      damageUnit(sim, man, stats.power * k, true, man.element!, true);
      return 1 - man.hp / man.maxHp;
    });
    expect(man.state).not.toBe('dead');
    expect(took[1]).toBeGreaterThan(took[0] * 5);
    expect(took[2]).toBeGreaterThan(took[1]);
    expect(took[2]).toBeLessThan(1);
  });

  it('can be worn down all the same, and gets up again', () => {
    const { sim, stats, go, man } = at(60);
    for (let i = 0; i < 60 && man.state !== 'dead'; i++) damageUnit(sim, man, stats.power, true, man.element!);
    expect(man.state).toBe('dead');
    go(4);
    expect([man.state === 'dead', man.hp]).toEqual([false, man.maxHp]);
  });

  it('mends when he’s left alone, and not while you’re at him', () => {
    const { sim, stats, go, man } = at(60);
    damageUnit(sim, man, stats.power * 10, true, 'arcane');
    const hurt = man.hp;
    go(1.5);
    expect(man.hp).toBe(hurt);
    go(5);
    expect(man.hp).toBe(man.maxHp);
  });

  it('lights up when he’s struck, and can be locked on to', () => {
    const { sim, stats, go, man } = at(60);
    damageUnit(sim, man, stats.power, true, man.element!);
    expect(man.flash).toBeGreaterThan(0.1);
    setLock(sim, man.uid);
    go(0.5);
    expect(lockedUnit(sim)).toBe(man);
    // (Out of the yard, there's nobody to be fighting.)
    sim.player.x += sim.arena.yard!.r * 2;
    go(DT);
    expect(sim.lock).toBe(null);
  });

  it('is nothing to do with how a battle’s soldiers are hurt', () => {
    const sim = makeBattleSim('border', 5, battleStats({ level: 1, loadout }));
    expect(sim.units.some((u) => u.home)).toBe(false);
  });
});

describe('one of those a long way off', () => {
  it('is lit by what’s over from a whole number, which still rounds to the row it was', () => {
    for (const row of [0, 1, 77, 4095]) for (const k of [0, 0.3, 1, 1.8]) {
      const sent = Math.fround(lit(row, k));
      expect(Math.trunc(sent + 0.5)).toBe(row);
      expect((sent - Math.floor(sent)) * 2).toBeCloseTo(0.9 * Math.min(1, k), 2);
    }
  });
});
