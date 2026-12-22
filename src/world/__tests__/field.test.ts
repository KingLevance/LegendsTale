/* The battlefields themselves: finding a way across, what falls and burns, towers, siege engines and commanders. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { command } from '../command';
import { makeInput } from '../input';
import { Nav } from '../nav';
import { deploy, makeBattleSim, Sim, step } from '../sim';

const hero = newGame(1, 'Test', 'fire').hero;
const stats = { ...battleStats(hero), maxHp: 1e6 };
const run = (sim: Sim, seconds: number) => {
  for (let i = 0; i < seconds * 30; i++) step(sim, makeInput(), stats, hero.loadout, 1 / 30);
};
/** The field with nobody on it, and you out of the way. */
const empty = (contract: string) => {
  const sim = makeBattleSim(contract, 1234, stats);
  sim.units = sim.units.slice(0, 2);
  sim.units.forEach((u, i) => Object.assign(u, { x: 68, z: i ? -135 : 135, state: 'windup', timer: 999 }));
  sim.player.x = 68;
  sim.player.z = 120;
  sim.engines = [];
  return sim;
};
/** A stone out of the sky. */
const stone = (sim: Sim, x: number, z: number, wreck: number) =>
  sim.projectiles.push({ id: sim.nextId++, team: 0, fromPlayer: false, x, y: sim.arena.heightAt(x, z) + 1, z, vx: 0.1, vy: -20, vz: 0, damage: 1, radius: 3, element: 'arrow', size: 0.6, life: 2, fall: 1, wreck, owner: 0 });

describe('the way across', () => {
  it('goes over the bridge, not into the river', () => {
    const sim = empty('border');
    const nav = new Nav(sim.arena);
    const at = { x: -36, z: 24 };
    const to = { x: -36, z: -24 };
    const out = { x: 0, z: 0 };
    let deep = 0;
    let i = 0;
    for (; i < 400 && Math.hypot(at.x - to.x, at.z - to.z) > 7; i++) {
      nav.step();
      if (!nav.next(at.x, at.z, to.x, to.z, out)) continue;
      const d = Math.hypot(out.x - at.x, out.z - at.z) || 1;
      at.x += ((out.x - at.x) / d) * Math.min(1, d);
      at.z += ((out.z - at.z) / d) * Math.min(1, d);
      if (sim.arena.heightAt(at.x, at.z) < -0.7) deep++;
    }
    expect(i).toBeLessThan(400);
    expect(deep).toBeLessThan(6);
  });

  it('opens up where a wall has come down', () => {
    const sim = empty('gate');
    const wall = sim.arena.obstacles.find((o) => o.model === 'rampart' && !o.of)!;
    const nav = sim.nav!;
    const through = () => nav.clear(wall.x, wall.z + 6, wall.x, wall.z - 6);
    expect(through()).toBe(false);
    stone(sim, wall.x, wall.z, 1e6);
    run(sim, 0.5);
    expect(wall.broken).toBe(true);
    expect((wall.parts ?? []).every((q) => q.broken)).toBe(true);
    expect(through()).toBe(true);
  });
});

describe('what comes down', () => {
  it('a tower lands on whoever is under it', () => {
    const sim = empty('gate');
    const tower = sim.arena.obstacles.find((o) => o.kind === 'keep' && !o.of)!;
    const u = sim.units[1];
    // It falls away from the blow (which comes from its south): onto the soldier to its north.
    Object.assign(u, { x: tower.x, z: tower.z - tower.r - 3, hp: 1e5, maxHp: 1e5, team: 1 });
    u.y = sim.arena.heightAt(u.x, u.z);
    stone(sim, tower.x, tower.z + tower.r + 0.6, 1e6);
    run(sim, 0.3);
    expect(tower.broken).toBe(true);
    const before = u.hp;
    run(sim, 1.2);
    expect(u.hp).toBeLessThan(before - 50);
  });

  it('one powder keg sets off the next', () => {
    const sim = empty('gate');
    const o = { kind: 'keg' as const, model: 'keg', x: 0, z: 92, r: 0.6, h: 1.2, rot: 0, s: 1, hp: 10, maxHp: 10, burns: true };
    const kegs = [0, 3, 6].map((dx) => ({ ...o, x: dx }));
    sim.arena.obstacles.push(...kegs);
    stone(sim, 0, 92, 100);
    run(sim, 1.5);
    expect(kegs.map((k) => !!(k as { broken?: boolean }).broken)).toEqual([true, true, true]);
  });

  it('fire burns a thing down, and goes out', () => {
    const sim = empty('border');
    const o = sim.arena.obstacles.find((q) => q.burns && q.kind === 'tree')!;
    o.fire = 8;
    sim.blaze = [o];
    run(sim, 10);
    expect(o.broken).toBe(true);
    run(sim, 60);
    expect(sim.blaze.length).toBe(0);
  });
});

describe('an army with a plan', () => {
  it('has archers up on its towers, who come down when the tower does', () => {
    const sim = makeBattleSim('gate', 1234, stats);
    deploy(sim, stats, hero.loadout);
    const up = sim.units.filter((u) => u.perch && u.state !== 'dead');
    expect(up.length).toBeGreaterThan(0);
    const u = up[0];
    const tower = u.perch!;
    expect(u.y - sim.arena.heightAt(u.x, u.z)).toBeGreaterThan(2);
    stone(sim, tower.x + tower.r, tower.z, 1e6);
    run(sim, 2.5);
    expect(tower.broken).toBe(true);
    expect(u.perch).toBeUndefined();
  });

  it('sends one company at a banner and another round its side', () => {
    const sim = makeBattleSim('sundering', 3, stats);
    run(sim, 1);
    for (const team of [0, 1] as const) {
      const kinds = sim.battle!.orders![team].map((o) => o.kind);
      expect(kinds).toContain('take');
      expect(kinds).toContain('flank');
    }
  });

  it('gives ground where it is badly outnumbered', () => {
    const sim = makeBattleSim('border', 3, stats);
    const lane = -39;
    const a = sim.units.filter((u) => u.team === 0).slice(0, 3);
    const e = sim.units.filter((u) => u.team === 1).slice(0, 14);
    a.forEach((u, i) => Object.assign(u, { x: lane + i, z: 20, lane, rally: 0, perch: undefined }));
    e.forEach((u, i) => Object.assign(u, { x: lane + i * 0.5, z: 12, lane, rally: 0, perch: undefined }));
    const orders = command({ units: [...a, ...e], points: [{ x: 30, z: 0, owner: -1, progress: 0 }], lanes: [-39, 39], halfX: 64, bases: sim.arena.spawns, tickets: [100, 100], holds: [] }, 0, undefined);
    // (With no one in the other company to send, the only one left goes for the banner; so ask it again with it busy.)
    expect(['take', 'back']).toContain(orders[0].kind);
    const busy = command({ units: [...a, ...e], points: [], lanes: [-39, 39], halfX: 64, bases: sim.arena.spawns, tickets: [100, 100], holds: [] }, 0, undefined);
    expect(busy[0].kind).toBe('back');
    expect(busy[0].z).toBeGreaterThan(20);
  });
});
