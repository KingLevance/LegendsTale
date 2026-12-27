/* The pets in the world: who they go along with, what they do there, and what goes on in the city. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { PET_AGES, PET_KINDS } from '../../engine/pets';
import { makeInput } from '../input';
import { OUT_FOR } from '../pet';
import { bringPet, fuss, makeBattleSim, makeHubSim, setWaiting, step, type Sim } from '../sim';

const base = newGame(3, 'Aria', 'fire').hero;
const stats = battleStats({ ...base, level: 40 });
const go = (sim: Sim, seconds: number, each?: () => void) => {
  const input = makeInput();
  for (let t = 0; t < seconds; t += 1 / 30) {
    step(sim, input, stats, base.loadout, 1 / 30);
    each?.();
  }
};

describe('a pet in a fight', () => {
  it('goes along to ordinary ones, and not on the Stair or to an exam', () => {
    const sim = makeBattleSim('border', 3, stats);
    bringPet(sim, { kind: 'emberbear', age: 'teen' }, stats);
    expect(sim.units.filter((u) => u.pet)).toHaveLength(1);
    const stair = makeBattleSim('stair', 3, stats);
    bringPet(stair, { kind: 'emberbear', age: 'teen' }, stats);
    expect(stair.units.filter((u) => u.pet)).toHaveLength(0);
  });
  it.each([...PET_KINDS])('%s, at every age, does its part', (kind) => {
    const told = PET_AGES.map((age) => {
      const sim = makeBattleSim('border', 5, stats);
      bringPet(sim, { kind, age }, stats);
      const u = sim.units.find((x) => x.pet)!;
      const p = sim.player;
      // (Straight into it, and nobody's hurt so that it goes on.)
      const foe = sim.units.find((x) => x.team === 1 && x.hp > 0)!;
      const did = new Set<unknown>();
      let hurt = 0;
      let ok = true;
      go(sim, 26, () => {
        p.hp = stats.maxHp * 0.6;
        const near = sim.units.filter((x) => x.team === 1 && x.hp > 0);
        if (near.length && Math.hypot(near[0].x - p.x, near[0].z - p.z) > 9) Object.assign(p, { x: near[0].x + 3, z: near[0].z + 3 });
        if (sim.pet?.act) did.add(sim.pet.act);
        hurt = Math.max(hurt, foe.maxHp - foe.hp);
        ok &&= Number.isFinite(u.x + u.z + sim.pet!.x + sim.pet!.high + u.hp) && Math.abs(sim.pet!.x - u.x) < 0.01;
      });
      return { ok, did: did.size > 0 };
    });
    expect(told).toEqual(PET_AGES.map(() => ({ ok: true, did: true })));
  }, 60000);
  it('is knocked out for a bit, not for good', () => {
    const sim = makeBattleSim('border', 3, stats);
    bringPet(sim, { kind: 'umbercat', age: 'baby' }, stats);
    const u = sim.units.find((x) => x.pet)!;
    go(sim, 1);
    u.hp = 0;
    u.state = 'dead';
    go(sim, 1);
    expect(sim.pet!.out).toBeGreaterThan(0);
    go(sim, OUT_FOR + 2);
    expect(u.hp).toBeGreaterThan(0);
    expect(sim.units.filter((x) => x.pet)).toHaveLength(1);
  }, 30000);
});

describe('a pet in the city', () => {
  it('comes after you, and has a moment with you while you’re stood about', () => {
    for (const kind of PET_KINDS) {
      const sim = makeHubSim(stats);
      bringPet(sim, { kind, age: 'baby' }, stats);
      const p = sim.player;
      Object.assign(p, { x: 0, z: 2 });
      go(sim, 6);
      expect(Math.hypot(sim.pet!.x - p.x, sim.pet!.z - p.z)).toBeLessThan(5);
      fuss(sim);
      const did = new Set<unknown>();
      go(sim, 3, () => did.add(sim.pet!.act ?? sim.pet!.you ?? (sim.pet!.high > 1 || null)));
      did.delete(null);
      expect([kind, did.size > 0]).toEqual([kind, true]);
    }
  });
  it('waits by itself to be met, and is gone from there once it has been', () => {
    const sim = makeHubSim(stats);
    setWaiting(sim, 'dawnfawn');
    const s = sim.arena.stations.find((x) => x.id === 'meet')!;
    expect([Math.hypot(sim.meet!.x - s.x, sim.meet!.z - s.z) < 1, sim.meet!.kind]).toEqual([true, 'dawnfawn']);
    setWaiting(sim, null);
    expect([sim.meet, sim.arena.stations.some((x) => x.id === 'meet')]).toEqual([null, false]);
  });
});
