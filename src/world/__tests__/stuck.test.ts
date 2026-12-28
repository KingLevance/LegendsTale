/* Nobody runs on the spot; and a wall of stones only holds them so long. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, step, type Unit } from '../sim';

const field = (spell: string, foes: number, staff = 'wand') => {
  const loadout = { staff, outfit: 'wizard', spells: [spell, 'whiteout', 'spark'] } as unknown as Loadout;
  const stats = battleStats({ level: 30, loadout });
  const sim = makeBattleSim('border', 5, stats);
  const { def } = sim.units.find((u) => u.team === 1 && u.def.kind === 'soldier')!;
  sim.units = sim.units.filter((u) => u.team === 1).slice(0, foes);
  sim.player.travel = null;
  sim.units.forEach((u, i) => {
    Object.assign(u, { def: i ? def : { ...def, kind: 'boss', scale: 2.4 }, x: sim.player.x + (i - 1) * 2, z: sim.player.z - 11, state: 'move', timer: 0, hp: 1e9, maxHp: 1e9, element: undefined, perch: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const input = makeInput();
  const go = (sec: number, each?: (u: Unit[]) => void) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      Object.assign(sim.player, { mana: 999, hp: 1e6, safe: 1 });
      step(sim, input, stats, loadout, 1 / 30);
      each?.(sim.units);
    }
  };
  return { sim, input, go };
};

describe('getting nowhere', () => {
  it('plants its feet when it’s drawn back as fast as it comes on', () => {
    const { sim, go } = field('spark', 1);
    const u = sim.units[0];
    go(0.5);
    expect(u.moving).toBe(true);
    let ran = 0;
    const [x, z] = [u.x, u.z];
    for (let i = 0; i < 40; i++) {
      // (Put back where it was every time, as a spell would.)
      Object.assign(u, { x, z });
      go(0.03);
      if (i > 12 && u.moving) ran++;
    }
    expect(ran).toBe(0);
    // (And lets go of it again.)
    let off = 0;
    go(1, () => void (u.moving && off++));
    expect(off).toBeGreaterThan(5);
  });

  it('breaks through a rampart', () => {
    const { sim, input, go } = field('rampart', 3);
    input.spells[0] = true;
    go(0.1);
    input.spells[0] = false;
    go(1);
    const wall = sim.arena.obstacles.filter((o) => o.raised);
    expect(wall.length).toBe(7);
    go(6);
    expect(wall.filter((o) => o.broken).length).toBeGreaterThan(0);
  });
});

describe('a special straight after a blow', () => {
  it('leaves nothing of the blow hanging in the air', () => {
    const { sim, input, go } = field('spark', 1, 'skypiercer');
    sim.player.surge = 1;
    input.cast = true;
    go(0.1);
    input.cast = false;
    expect(sim.acts!.some((a) => a.id.startsWith('arm.spear'))).toBe(true);
    input.special = true;
    go(0.04);
    expect(sim.cut).not.toBeNull();
    expect(sim.acts!.filter((a) => a.id.startsWith('arm.'))).toEqual([]);
  });
});

describe('his bells', () => {
  it('are heard a long way off when Whiteout’s ready and there’s a boss about, and only then', () => {
    const heard = (boss: boolean, cd = 0) => {
      const { sim, go } = field('spark', 1);
      if (!boss) sim.units[0].def = { ...sim.units[0].def, kind: 'soldier' };
      let n = 0;
      go(5, () => {
        sim.player.spellCd[1] = cd;
        n += sim.cues.filter((c) => c.type === 'sound' && c.id === 'bell').length;
        sim.cues.length = 0;
      });
      return n;
    };
    expect([heard(true), heard(false), heard(true, 9)]).toEqual([3, 0, 0]);
  });
});
