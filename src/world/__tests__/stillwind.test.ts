/* Stillwind (see stillwind.ts): nobody's touched till the wind comes back; then all of them, all at once. */
import { describe, expect, it } from '@jest/globals';
import { VOICED } from '../../audio/voices';
import { SPELLS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { SpellId } from '../../engine/types';
import { makeInput } from '../input';
import { makeBattleSim, step } from '../sim';
import { SW } from '../stillwind';

const ME = SPELLS.stillwind;
const { hero } = newGame(1, 'Aria', 'fire');
const stats = battleStats(hero);

/** Cast at `n` of them, `dist` off; `boss`: how big they are, if they're one of the great; `at`: from where, facing the edge. */
function cast(n: number, { boss = 0, dist = 9, hp = 1e6, map = 'border' as Parameters<typeof makeBattleSim>[0], edge = false } = {}) {
  const sim = makeBattleSim(map, 5, stats);
  const p = sim.player;
  if (edge) Object.assign(p, { x: 0, z: -sim.arena.halfZ + dist + 4 });
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  foes.forEach((u, i) => {
    if (boss) u.def = { ...u.def, kind: 'boss', scale: boss };
    Object.assign(u, { x: p.x + ((i % 5) - Math.min(4, n - 1) / 2) * 1.6, z: p.z - dist - Math.floor(i / 5) * 1.8, state: 'windup', timer: 999, hp, maxHp: hp });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const nearest = Math.min(...foes.map((u) => Math.hypot(u.x - p.x, u.z - p.z)));
  p.mana = 999;
  const l = { staff: 'wand' as const, outfit: 'wizard' as const, spells: ['stillwind', 'firebolt'] as SpellId[] };
  const run = { sim, foes, long: 0, first: 0, all: 0, high: Infinity, seen: 0, past: 0, off: 0, inside: true, least: 0, most: 0, stunned: 0, nearest };
  const z0 = p.z;
  for (let f = 0; f < 30 * 30; f++) {
    const input = makeInput();
    if (f < 3) input.spells[0] = true;
    p.hp = stats.maxHp;
    step(sim, input, stats, l, 1 / 30);
    const c = sim.cut;
    if (c) {
      run.long = c.t;
      if (!run.first && foes.some((u) => u.hp < hp)) run.first = c.t;
      if (!run.all && foes.every((u) => u.hp < hp)) run.all = c.t;
      if (c.t > SW.go && c.t < SW.last && !c.hidden) run.seen++;
      if (Math.abs(c.t - (SW.blow - 0.1)) < 0.02) run.high = Math.min(...c.victims.map((v) => v.y - sim.arena.heightAt(v.x, v.z)));
      for (const v of c.victims) expect(Number.isFinite(v.x + v.y + v.z)).toBe(true);
      run.stunned = Math.min(...foes.map((u) => u.stun));
      run.past = z0 - p.z;
      run.off = p.y + c.lift - sim.arena.heightAt(p.x, p.z);
    } else if (run.long) break;
  }
  run.inside = Math.abs(p.x) < sim.arena.halfX - 3 && Math.abs(p.z) < sim.arena.halfZ - 3;
  const took = foes.map((u) => (hp - u.hp) / stats.power);
  [run.least, run.most] = [Math.min(...took), Math.max(...took)];
  return run;
}

describe('Stillwind', () => {
  it.each([[1, 0], [5, 0], [12, 0], [1, 1.6], [1, 3.4]])('%i of them (size %f): cut and nothing comes of it, till it all does', (n, boss) => {
    const r = cast(n, { boss });
    expect(r.first).toBeGreaterThan(SW.wind);
    expect(r.all).toBeLessThan(SW.wind + 0.6);
    expect(r.high).toBeGreaterThan(boss ? 2.5 : 8);
    expect(r.least).toBeGreaterThan(ME.potency * 0.62);
    expect(r.most).toBeLessThan(ME.potency * 1.6);
    if (!boss) expect(r.stunned).toBeGreaterThan(0.5);
  });

  it('the caster’s to be seen doing it; and ends up past them, on the ground', () => {
    const r = cast(5);
    expect(r.seen).toBeGreaterThan(30);
    expect(r.past).toBeGreaterThan(9);
    expect(Math.abs(r.off)).toBeLessThan(0.05);
  });

  it.each(['border', 'dunes', 'pass'] as const)('never off the edge of the field (%s)', (map) => {
    expect(cast(5, { map, edge: true }).inside).toBe(true);
  });

  it('it’s quiet from the breath held till the wind’s on its way', () => {
    const v = VOICED.stillwind;
    expect(v.still).toBeCloseTo(SW.still, 2);
    expect(v.blow - v.rise).toBeGreaterThanOrEqual(SW.out);
    expect(v.blow - v.rise).toBeLessThanOrEqual(SW.wind);
    expect(Math.abs(v.blow - SW.blow)).toBeLessThan(0.1);
  });
});
