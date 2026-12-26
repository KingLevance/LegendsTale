/* The ways in to a fight: each puts you on your feet on the field, hits what's near, and lets go of you after. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { comingBy, dealWays, ROOM, SHORT, type Way, WAYS } from '../arrivals';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { deploy, makeBattleSim, step } from '../sim';

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['spark', 'mend'] };
const stats = battleStats({ level: 10, loadout: KNOWS });
const DT = 1 / 30;
const OTHERS = WAYS.filter((w) => w !== 'sky');

function arrive(ways?: Way[]) {
  const sim = makeBattleSim('border', 7, stats);
  const input = makeInput();
  deploy(sim, stats, KNOWS, ways, input);
  return { sim, input };
}

describe('the ways in', () => {
  it('deals every way once, and never opens two battles running with the same one', () => {
    let before: Way | null = null;
    for (let i = 0; i < 60; i++) {
      const ways = dealWays();
      expect(ways.slice().sort()).toEqual(WAYS.slice().sort());
      expect(ways[0]).not.toBe(before);
      before = ways[0];
    }
  });

  it('has a script for each, with room kept and a shorter start for coming back', () => {
    for (const way of OTHERS) {
      const id = comingBy(way);
      expect(cutDef(id)?.dur).toBeGreaterThan(2);
      expect(ROOM[id]).toBeGreaterThan(0);
      expect(SHORT[id]).toBeLessThan(cutDef(id)!.dur / 2);
    }
  });

  it('comes out of the sky when nothing else is said', () => {
    expect(arrive().sim.player.travel?.kind).toBe('drop');
    expect(arrive(['sky', 'bolt']).sim.player.travel?.kind).toBe('drop');
  });

  for (const way of OTHERS)
    it(`${way}: down on your feet, with a blow, and then you're let go of`, () => {
      const { sim, input } = arrive([way]);
      const p = sim.player;
      expect(p.travel?.kind).toBe('come');
      // Somebody of theirs to be hit by it, a little way off.
      const foe = sim.units.find((u) => u.team === 1 && u.def.kind === 'soldier')!;
      Object.assign(foe, { x: p.x + 2, z: p.z, hp: 1e6, maxHp: 1e6 });
      const hp = p.hp;
      let t = 0;
      for (; t < 20 && (sim.cut || p.travel); t += DT) {
        step(sim, input, stats, KNOWS, DT);
        if (sim.cut) expect(p.hp).toBeGreaterThanOrEqual(hp);
      }
      expect(t).toBeLessThan(12);
      expect(sim.cut).toBeNull();
      expect(p.travel).toBeNull();
      expect(foe.hp).toBeLessThan(1e6);
      expect(Math.abs(p.y - sim.arena.heightAt(p.x, p.z))).toBeLessThan(0.6);
      // (Not left inside anything.)
      for (const o of sim.arena.obstacles) if (!o.broken) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(o.r * 0.9);
      expect(sim.battle!.feed.some((f) => f.startsWith('A mage for hire'))).toBe(true);
    });

  it('comes back out of the sky from the other side of the portal, once it’s open', () => {
    const { sim, input } = arrive(['bolt', 'sky']);
    const p = sim.player;
    for (let t = 0; t < 20 && (sim.cut || p.travel); t += DT) step(sim, input, stats, KNOWS, DT);
    p.travel = { kind: 'away', t: 0, amount: 0, x0: p.x, z0: p.z, back: true };
    p.down = 0.05;
    for (let i = 0; i < 10 && !sim.cut; i++) step(sim, input, stats, KNOWS, DT);
    expect(sim.cut?.id).toBe('come.sky');
    let seen = false;
    for (let t = 0; t < 20 && (sim.cut || p.travel); t += DT) {
      step(sim, input, stats, KNOWS, DT);
      const gate = sim.cut?.props[0];
      if (!sim.cut || sim.cut.hidden || seen) continue;
      seen = true;
      expect(gate!.h).toBeGreaterThan(0.9);
      expect(p.y + sim.cut.lift).toBeGreaterThan(gate!.y - 1.5);
    }
    expect(seen).toBe(true);
    expect(p.travel).toBeNull();
    expect(sim.battle!.feed.some((f) => f === 'Back through the portal!')).toBe(true);
  });

  it('comes back after a fall by the next of them, cut short', () => {
    const { sim, input } = arrive(['bolt', 'door']);
    const p = sim.player;
    for (let t = 0; t < 20 && (sim.cut || p.travel); t += DT) step(sim, input, stats, KNOWS, DT);
    p.travel = { kind: 'away', t: 0, amount: 0, x0: p.x, z0: p.z, back: true };
    p.down = 0.05;
    for (let i = 0; i < 10 && !sim.cut; i++) step(sim, input, stats, KNOWS, DT);
    expect(sim.cut?.id).toBe('come.door');
    expect(sim.cut!.t).toBeGreaterThanOrEqual(SHORT['come.door']);
    expect(p.hp).toBe(stats.maxHp);
    for (let t = 0; t < 20 && (sim.cut || p.travel); t += DT) step(sim, input, stats, KNOWS, DT);
    expect(p.travel).toBeNull();
    expect(sim.battle!.feed.some((f) => f === 'Back through the portal!')).toBe(true);
  });
});
