/* Choir of Blades (see bladechoir.ts): nobody's touched till they walk in; it's shared out over all of them; and the last one's the
   great one. */
import { describe, expect, it, jest } from '@jest/globals';
import { VOICED } from '../../audio/voices';
import { SPELLS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import type { SpellId } from '../../engine/types';
import { CB, FALLEN, GREAT, PEN, pointAt, RINGS, STRIKES, WALK } from '../bladeway';
import { makeInput } from '../input';
import { propsOf } from '../ready';
import { makeBattleSim, step } from '../sim';

const { readFileSync } = jest.requireActual<{ readFileSync(path: string, as: string): string }>('fs');
const ME = SPELLS.bladechoir;
const { hero } = newGame(1, 'Aria', 'fire');
const stats = battleStats(hero);

/** Cast at `n` of them, `dist` off; `boss`: how big they are, if they're one of the great. */
function cast(n: number, { boss = 0, dist = 10, hp = 1e6 } = {}) {
  const sim = makeBattleSim('border', 5, stats);
  const p = sim.player;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  foes.forEach((u, i) => {
    if (boss) u.def = { ...u.def, kind: 'boss', scale: boss };
    Object.assign(u, { x: p.x + ((i % 5) - Math.min(4, n - 1) / 2) * 1.6, z: p.z - dist - Math.floor(i / 5) * 1.8, state: 'windup', timer: 999, hp, maxHp: hp });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  p.mana = 999;
  const l = { staff: 'wand' as const, outfit: 'wizard' as const, spells: ['bladechoir', 'firebolt'] as SpellId[] };
  const run = { sim, foes, long: 0, first: 0, before: 0, high: 0, penned: 0, least: 0, most: 0, off: 0 };
  const took = () => foes.map((u) => (hp - u.hp) / stats.power);
  for (let f = 0; f < 30 * 45; f++) {
    const input = makeInput();
    if (f < 3) input.spells[0] = true;
    p.hp = stats.maxHp;
    step(sim, input, stats, l, 1 / 30);
    const c = sim.cut;
    if (c) {
      run.long = c.t;
      if (!run.first && foes.some((u) => u.hp < hp)) run.first = c.t;
      if (c.t < CB.blow) run.before = Math.max(...took());
      run.high = Math.max(run.high, c.lift);
      if (Math.abs(c.t - (CB.last + 0.2)) < 0.02) run.penned = Math.max(...c.victims.map((v) => Math.hypot(v.x - c.ax, v.z - c.az)));
      for (const v of c.victims) expect(Number.isFinite(v.x + v.y + v.z)).toBe(true);
      expect(Number.isFinite(c.shot.x + c.shot.y + c.shot.z + c.shot.d + c.shot.yaw + c.shot.pitch)).toBe(true);
    } else if (run.long) break;
  }
  run.off = p.y - sim.arena.heightAt(p.x, p.z);
  [run.least, run.most] = [Math.min(...took()), Math.max(...took())];
  return run;
}

describe('Choir of Blades', () => {
  it.each([[1, 0], [6, 0], [12, 0], [1, 2.4]])('%i of them (size %f): spread over the ones that walk in, and most of the rest in the last', (n, boss) => {
    const r = cast(n, { boss });
    expect(r.first).toBeGreaterThan(CB.rain);
    expect(r.before).toBeGreaterThan(ME.potency * 0.3);
    expect(r.before).toBeLessThan(r.most * 0.65);
    // (Some of them mind the light less than others.)
    expect(r.least).toBeGreaterThan(ME.potency * 0.55);
    expect(r.most).toBeLessThan(ME.potency * 1.6);
  });

  it('is over when it says, with whoever cast it back on the ground and nobody left held', () => {
    const r = cast(6);
    expect(r.long).toBeGreaterThan(CB.end - 0.2);
    expect(r.sim.cut).toBeNull();
    expect(r.high).toBeGreaterThan(20);
    expect(Math.abs(r.off)).toBeLessThan(0.05);
    for (let f = 0; f < 90; f++) step(r.sim, makeInput(), stats, { staff: 'wand', outfit: 'wizard', spells: ['bladechoir'] }, 1 / 30);
    for (const u of r.foes) expect(u.y - r.sim.arena.heightAt(u.x, u.z)).toBeLessThan(0.3);
  });

  it('fells whoever it’s enough to fell, and not before the last of them', () => {
    const r = cast(5, { hp: stats.power * 3 });
    expect(r.before).toBeLessThan(3);
    expect(r.foes.every((u) => u.state === 'dead')).toBe(true);
  });

  it('has them backed in where there’s no sword stood', () => {
    expect(cast(12).penned).toBeLessThan(PEN - 0.8);
  });

  it('there are hundreds, the far ones first, and they’re all in by the time it’s quiet', () => {
    expect(RINGS.length).toBeGreaterThan(200);
    expect(FALLEN.length).toBeGreaterThan(200);
    expect(Math.max(...RINGS.map((r) => r.at))).toBeLessThanOrEqual(1.01);
    for (const f of FALLEN) expect(f.at).toBeLessThanOrEqual(WALK);
    const mean = (ring: number) => FALLEN.filter((f) => f.ring === ring).reduce((s, f, _, a) => s + f.at / a.length, 0);
    for (let ring = 1; ring < 7; ring++) expect(mean(ring)).toBeLessThan(mean(ring - 1));
    expect(STRIKES).toHaveLength(11);
  });

  it('the last goes in where they’re stood, and a good way', () => {
    expect(Math.hypot(GREAT.along, GREAT.side, GREAT.up)).toBeCloseTo(1, 1);
    expect(pointAt(0).y).toBeGreaterThan(30);
    expect(pointAt(1).y).toBeLessThan(-2);
    expect(Math.hypot(pointAt(1).d, pointAt(1).e)).toBeLessThan(3);
  });

  it('its blow is heard when it lands', () => {
    expect(Math.abs(VOICED.bladechoir.blow - CB.blow)).toBeLessThan(0.1);
  });

  it('everything it’s made of is made before it’s wanted', () => {
    const asked = new Set([...readFileSync('src/world/bladechoir.ts', 'utf8').matchAll(/\bprop(?:To)?\(\d+, '(\w+)'/g)].map((m) => m[1]));
    expect(asked.size).toBe(7);
    expect(propsOf('wand', ['bladechoir']).map(([k]) => k as string).sort()).toEqual([...asked].sort());
  });
});
