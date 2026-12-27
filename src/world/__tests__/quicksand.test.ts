/* Quicksand: who sinks and how far, what they can do about it, and that they're let go of again. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';
import { CHEST, KNEE, QUICK_END } from '../spells13';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['quicksand', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
/** Three soldiers and a warlord close together, a fourth well away from them, and it's cast at them. */
function cast(hp = 1e6) {
  const sim = makeBattleSim('border', 5, stats);
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, 5);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  p.travel = null;
  p.safe = 99;
  foes.forEach((u, i) => {
    Object.assign(u, { x: p.x + [0, -2, 2, 0, 25][i], z: p.z - [10, 11, 11, 13, 10][i], hp, maxHp: hp, element: undefined, state: 'move', timer: 0 });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const boss = foes[3];
  boss.def = { ...boss.def, kind: 'boss', scale: 2 };
  const input = makeInput();
  p.mana = 999;
  input.spells[0] = true;
  const go = (sec: number, each?: () => void) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      step(sim, input, stats, loadout, 1 / 30);
      each?.();
    }
  };
  return { sim, foes, boss, go };
}

describe('Quicksand', () => {
  it('takes soldiers to the chest and the great to the knee, holds them there, and lets them all go', () => {
    const { sim, foes, boss, go } = cast();
    const deep = foes.map(() => 0);
    let fought = 0;
    go(5, () => {
      foes.forEach((u, i) => (deep[i] = Math.max(deep[i], (u.sunk ?? 0) / u.def.scale)));
      for (const u of foes.slice(0, 3)) if ((u.sunk ?? 0) > KNEE * 1.2 * u.def.scale && u.state === 'windup') fought++;
    });
    for (const i of [0, 1, 2]) expect(deep[i]).toBeGreaterThan(CHEST * 0.8);
    for (const i of [0, 1, 2]) expect(deep[i]).toBeLessThanOrEqual(CHEST + 1e-6);
    expect(deep[3]).toBeGreaterThan(KNEE * 0.8);
    expect(deep[3]).toBeLessThanOrEqual(KNEE + 1e-6);
    expect(boss.slow).toBeGreaterThan(0);
    // (One who was never in it isn't touched; and nobody down past the knee gets a blow off.)
    expect([deep[4], foes[4].hp, fought]).toEqual([0, 1e6, 0]);
    // It breaks, and they're out of it, and hurt about as much as it says.
    go(QUICK_END - 5 + 2.5);
    expect(foes.map((u) => u.sunk ?? 0)).toEqual([0, 0, 0, 0, 0]);
    expect(sim.acts?.some((a) => a.id === 'quicksand')).toBeFalsy();
    for (const u of foes.slice(0, 4)) {
      const took = (1e6 - u.hp) / (stats.power * SPELLS.quicksand.potency);
      expect(took).toBeGreaterThan(0.6);
      expect(took).toBeLessThan(1.6);
    }
  });
  it('keeps whoever falls in it', () => {
    const { foes, go } = cast(1);
    go(4);
    expect(foes[0].state).toBe('dead');
    expect(foes[0].sunk ?? 0).toBeGreaterThan(0);
  });
});
