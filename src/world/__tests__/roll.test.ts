/* Soldiers rolling clear of what's coming down on them; and the luck of a visit to Magacia being new each time. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { BLOODS } from '../blood';
import { makeInput } from '../input';
import { ROLL_TIME, rolledFar, rolledOver } from '../roll';
import { deploy, makeBattleSim, makeHubSim, step } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['blooddraw', 'spark', 'mend'] };
const stats = battleStats({ level: 10, loadout: KNOWS });
const DT = 1 / 30;

describe('rolling clear', () => {
  it('goes over once, and ends up on its feet where it was going', () => {
    expect(rolledFar(0)).toBe(0);
    expect(rolledFar(1)).toBe(1);
    expect(rolledOver(0)).toBe(0);
    expect(rolledOver(1)).toBeCloseTo(Math.PI * 2);
    for (let k = 0; k < 1; k += 0.05) expect(rolledOver(k + 0.05)).toBeGreaterThanOrEqual(rolledOver(k));
  });

  it('gets soldiers out from under a stone, most of the time, unharmed', () => {
    let rolled = 0;
    let n = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const sim = makeBattleSim('border', seed, stats);
      sim.arena.obstacles.length = 0;
      sim.units = sim.units.filter((u) => u.team === 0 && u.def.kind === 'soldier').slice(0, 4);
      sim.units.forEach((u, i) => Object.assign(u, { x: (i % 2) * 2 - 1, z: (i >> 1) * 2 - 1, dodgeCd: 0, stun: 0 }));
      sim.player.travel = null;
      Object.assign(sim.player, { x: 30, z: 0 });
      sim.arena.heightAt = () => 0;
      sim.projectiles.push({ id: 9e5, team: 1, fromPlayer: false, x: 0, y: 11.25, z: 30, vx: 0, vy: 0, vz: -20, damage: 30, radius: 3.6, element: 'arrow', size: 0.6, life: 4, fall: 10, wreck: 100, owner: 0 });
      const from = sim.units.map((u) => ({ u, hp: u.hp, went: false, far: 0 }));
      let last = 0;
      for (let i = 0; i < 75; i++) {
        // (Holding their ground until they see it.)
        if (sim.projectiles.length) sim.units.forEach((u, j) => u.roll === undefined && Object.assign(u, { x: (j % 2) * 2 - 1, z: (j >> 1) * 2 - 1 }));
        step(sim, makeInput(), stats, KNOWS, DT);
        for (const f of from) {
          if (f.u.roll) f.went = true;
          if (f.went) f.far = Math.max(f.far, Math.hypot(f.u.x, f.u.z));
        }
        if (sim.projectiles.length) last = i;
      }
      expect(last).toBeGreaterThan(35);
      for (const f of from) {
        n++;
        if (!f.went) continue;
        rolled++;
        expect(f.u.hp).toBe(f.hp);
        expect(f.u.roll).toBe(0);
        expect(f.far).toBeGreaterThan(3);
      }
    }
    expect(rolled / n).toBeGreaterThan(0.5);
    expect(rolled / n).toBeLessThan(0.95);
  });

  it('is what the battle opens on: a ball of fire comes down behind the two you see, and those under it dive clear; then your own side do, out from under you', () => {
    let under = 0;
    for (const seed of [2, 4, 5, 7]) {
      const sim = makeBattleSim('border', seed, stats);
      deploy(sim, stats, KNOWS);
      const fire = sim.projectiles.find((m) => m.fall && m.element === 'fire')!;
      expect(fire).toBeDefined();
      const at = { x: fire.x + fire.vx * 1.1, z: fire.z + fire.vz * 1.1 };
      const went = new Set<number>();
      for (let i = 0; i < 30 * 2; i++) {
        step(sim, makeInput(), stats, KNOWS, DT);
        for (const u of sim.units) if (u.roll && u.uid !== sim.witness && Math.hypot(u.x - at.x, u.z - at.z) < 7) went.add(u.uid);
      }
      expect([seed, went.size >= 3]).toEqual([seed, true]);
      for (let i = 0; i < 30 * 14 && sim.player.travel?.kind === 'drop'; i++) {
        const before = sim.player.travel.cleared;
        step(sim, makeInput(), stats, KNOWS, DT);
        if (!before && sim.player.travel?.cleared) under += sim.units.filter((u) => u.roll === ROLL_TIME || (u.roll ?? 0) > ROLL_TIME - 0.05).length;
      }
      expect(sim.player.travel?.kind).toBe('land');
    }
    expect(under).toBeGreaterThanOrEqual(3);
  });
});

describe('the blood you draw in the yard', () => {
  /** The first few draws of a visit. */
  const draws = (seed: number, n: number) => {
    const sim = makeHubSim(stats, false, undefined, seed);
    const y = sim.arena.yard!;
    Object.assign(sim.player, { x: y.x, z: y.z, travel: null, y: sim.arena.heightAt(y.x, y.z) });
    const input = makeInput();
    const out: string[] = [];
    for (let i = 0; i < 20; i++) step(sim, input, stats, KNOWS, DT);
    for (let k = 0; k < n; k++) {
      Object.assign(sim, { cut: null, acts: [], cues: [] });
      sim.player.spellCd = [0, 0, 0];
      input.spells[0] = true;
      step(sim, input, stats, KNOWS, DT);
      input.spells[0] = false;
      out.push((sim.cut as { id: string } | null)?.id ?? 'plain');
      sim.cut = null;
      for (let i = 0; i < 12; i++) step(sim, input, stats, KNOWS, DT);
    }
    return out;
  };
  it('is a new run of luck each visit, and the rare ones are rare', () => {
    const all = Array.from({ length: 50 }, (_, s) => draws(1000 + s * 7919, 6));
    expect(new Set(all.map((d) => d.join())).size).toBeGreaterThan(10);
    const rare = all.flat().filter((d) => d !== 'plain').length / all.flat().length;
    expect(rare).toBeGreaterThan(0.04);
    expect(rare).toBeLessThan(0.22);
    expect(BLOODS.length).toBe(8);
  });
});
