/* The water Tidewyrm leaves lying (see floodwater.ts): where, how deep, how long, and what it does to who's in it. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { crater, SEA_LEVEL } from '../arena';
import { FLOOD_DEEP, FLOOD_MOST, FLOOD_REACH, drain, floodAt, freshFlood, waded } from '../floodwater';
import { makeInput } from '../input';
import { makeBattleSim, makeHubSim, step } from '../sim';
import { freshSnow, LIES, MELTS } from '../snowfield';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['tidewyrm', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
const flat = { heightAt: () => 5 };

describe('the water Tidewyrm leaves', () => {
  it('is knee-deep on the level, and comes to an end before its edge', () => {
    const f = freshFlood(flat, 0, 0);
    expect(floodAt(f, flat, 0, 0)).toBeCloseTo(FLOOD_DEEP);
    expect(floodAt(f, flat, 20, -20)).toBeCloseTo(FLOOD_DEEP);
    expect(floodAt(f, flat, FLOOD_REACH - 1, 0)).toBe(0);
    expect(floodAt(f, flat, 500, 0)).toBe(0);
    expect(floodAt(undefined, flat, 0, 0)).toBe(0);
  });

  it('is deeper in a hollow, but never over a head; and a knoll stands out of it', () => {
    const lumpy = { heightAt: (x: number, z: number) => 5 + 1.5 * Math.exp(-(x * x + z * z) / 20) - 3 * Math.exp(-((x - 15) ** 2 + z * z) / 20) };
    const f = freshFlood(lumpy, 0, 0);
    expect(floodAt(f, lumpy, 0, 0)).toBe(0);
    expect(floodAt(f, lumpy, 15, 0)).toBeCloseTo(FLOOD_MOST);
  });

  it('lies as long as the snow does, and is let down as slowly; the high places first', () => {
    const f = freshFlood(flat, 0, 0);
    for (let t = 0; t < LIES - 1; t += 0.1) expect(drain(f, 0.1)).toBe(true);
    expect(floodAt(f, flat, 0, 0)).toBeCloseTo(FLOOD_DEEP);
    let was = FLOOD_DEEP;
    let t = LIES - 1;
    for (; drain(f, 0.1); t += 0.1) {
      const now = floodAt(f, flat, 0, 0);
      expect(was - now).toBeLessThan(0.02);
      was = now;
    }
    expect(t).toBeCloseTo(LIES + MELTS, 0);
  });

  it('lies on every kind of ground there is, and fills what is dug in it', () => {
    for (const id of ['border', 'dunes', 'bog', 'crypt', 'exam', 'stair']) {
      const { arena, player: p } = makeBattleSim(id, 5, stats);
      const f = freshFlood(arena, p.x, p.z);
      let wet = 0;
      for (let i = 0; i < 400; i++) {
        const [x, z] = [p.x + ((i % 20) - 10) * 1.5, p.z + (Math.floor(i / 20) - 10) * 1.5];
        const deep = floodAt(f, arena, x, z);
        // (In a pool it's only the pool.)
        if (arena.heightAt(x, z) > SEA_LEVEL) expect(deep).toBeLessThanOrEqual(FLOOD_MOST + 1e-6);
        else expect(deep).toBeLessThanOrEqual(SEA_LEVEL - arena.heightAt(x, z) + 1e-6);
        if (deep > 0.2) wet++;
      }
      expect([id, wet > 100]).toEqual([id, true]);
      if (arena.ring) expect(floodAt(f, arena, arena.ring + 1, 0)).toBe(0);
    }
    const { arena } = makeBattleSim('border', 5, stats);
    const f = freshFlood(arena, 0, 0);
    const was = floodAt(f, arena, 0, 0);
    if (crater(arena, 0, 0, 6, []) > 0.5) expect(floodAt(f, arena, 0, 0)).toBeGreaterThan(was);
  });

  it('slows them by how far up them it comes, and a giant hardly at all', () => {
    expect(waded(0.05, 1)).toBe(1);
    expect(waded(FLOOD_DEEP, 1)).toBeCloseTo(0.6);
    expect(waded(FLOOD_DEEP, 1.6)).toBeGreaterThan(0.7);
    expect(waded(FLOOD_DEEP, 3)).toBeGreaterThan(0.9);
  });

  it('is left by the move, takes the snow, soaks and slows those in it, and is no hindrance to you', () => {
    const go = (flood: boolean) => {
      const sim = makeBattleSim('border', 5, stats);
      sim.arena.obstacles.length = 0;
      const p = sim.player;
      const u = sim.units.find((o) => o.team === 1 && o.def.scale <= 1.1 && o.def.kind !== 'boss')!;
      sim.units = [u];
      Object.assign(u, { x: p.x, z: p.z - 14, state: 'move', timer: 0, hp: 1e6, maxHp: 1e6, perch: undefined });
      if (flood) sim.flood = freshFlood(sim.arena, p.x, p.z - 6);
      const from = { u: u.z, p: p.x };
      const input = makeInput();
      input.moveX = 1;
      for (let i = 0; i < 30; i++) step(sim, input, stats, loadout, 1 / 30);
      return { them: Math.abs(u.z - from.u), you: Math.abs(p.x - from.p), wet: u.wet ?? 0 };
    };
    const [dry, wet] = [go(false), go(true)];
    expect(dry.wet).toBe(0);
    expect(wet.wet).toBeGreaterThan(5);
    expect(wet.you).toBeCloseTo(dry.you, 1);
    expect(wet.them).toBeLessThan(dry.them);

    const sim = makeBattleSim('border', 5, stats);
    const u = sim.units.find((o) => o.team === 1)!;
    sim.units = [u];
    Object.assign(u, { x: sim.player.x, z: sim.player.z - 12, hp: 1e6, maxHp: 1e6 });
    sim.snow = { ...freshSnow(sim.player.x, sim.player.z), deep: 1 };
    sim.player.mana = 999;
    const input = makeInput();
    input.spells[0] = true;
    let cut = 0;
    for (let i = 0; i < 20 * 30; i++) {
      step(sim, input, stats, loadout, 1 / 30);
      if (sim.cut) cut = sim.cut.t;
      else if (cut) break;
    }
    expect(cut).toBeGreaterThan(15);
    expect(sim.snow).toBeUndefined();
    expect(sim.flood?.deep).toBe(1);
    expect(floodAt(sim.flood, sim.arena, sim.player.x, sim.player.z)).toBeGreaterThan(0.2);
    for (let t = 0; t < LIES + MELTS + 1; t += 1 / 15) step(sim, makeInput(), stats, loadout, 1 / 15);
    expect(sim.flood).toBeUndefined();
  });

  it("lies in Magacia's yard too", () => {
    const sim = makeHubSim(stats);
    const y = sim.arena.yard!;
    expect(floodAt(freshFlood(sim.arena, y.x, y.z), sim.arena, y.x, y.z)).toBeGreaterThan(0.2);
  });
});
