import { describe, expect, it, jest } from '@jest/globals';
import { VOICED } from '../../audio/voices';
import { SPELLS } from '../../engine/content';
import { battleStats, newGame, reduce } from '../../engine/game';
import { setTesting } from '../../engine/testing';
import type { SpellId } from '../../engine/types';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { propsOf } from '../ready';
import { makeBattleSim, step } from '../sim';
import { FALL, flight, lensHigh, LW, R, STUB, sunk, TALL, WAITING } from '../stairway';

const { readFileSync } = jest.requireActual<{ readFileSync(path: string, as: string): string }>('fs');
const ME = SPELLS.longwaydown;
const { hero } = newGame(1, 'Aria', 'fire');
const stats = battleStats(hero);

/** Cast at `n` of them, `dist` off; `boss`: how big they are, if they're one of the great. */
function cast(n: number, { boss = 0, dist = 9, hp = 1e6, map = 'border' as Parameters<typeof makeBattleSim>[0] } = {}) {
  const sim = makeBattleSim(map, 5, stats);
  const p = sim.player;
  const foes = sim.units.filter((u) => u.team === 1).slice(0, n);
  sim.units = foes;
  foes.forEach((u, i) => {
    if (boss) u.def = { ...u.def, kind: 'boss', scale: boss };
    Object.assign(u, { x: p.x + ((i % 6) - Math.min(5, n - 1) / 2) * 1.4, z: p.z - dist - Math.floor(i / 6) * 1.6, state: 'windup', timer: 999, hp, maxHp: hp });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const homes = foes.map((u) => [u.x, u.z]);
  p.mana = 999;
  const l = { staff: 'wand' as const, outfit: 'wizard' as const, spells: ['longwaydown', 'firebolt'] as SpellId[] };
  const run = { sim, foes, homes, from: [p.x, p.z], long: 0, caught: 0, before: Infinity, high: 0, least: 0, most: 0, end: { off: 0, moved: 0 }, step: 0 };
  let last: [number, number, number] | null = null;
  for (let f = 0; f < 30 * 40; f++) {
    const input = makeInput();
    if (f < 3) input.spells[0] = true;
    p.hp = stats.maxHp;
    const cut = sim.cut;
    if (cut && !cut.total) run.before = Math.min(run.before, ...foes.map((u) => u.hp));
    step(sim, input, stats, l, 1 / 30);
    const c = sim.cut;
    if (c) {
      run.long = c.t;
      run.caught = c.victims.length;
      run.high = Math.max(run.high, ...c.victims.map((v) => v.y - sim.arena.heightAt(v.x, v.z)));
      for (const v of c.victims) expect(Number.isFinite(v.x + v.y + v.z)).toBe(true);
      const now: [number, number, number] = [p.x, p.y + c.lift, p.z];
      // (Never a jump while there's anyone to see it: they're out of sight between the steps and the chair.)
      if (last && !c.hidden && c.t < LW.over - 0.5) run.step = Math.max(run.step, Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]));
      last = now;
      run.end = { off: p.y + c.lift - sim.arena.heightAt(p.x, p.z), moved: Math.hypot(p.x - run.from[0], p.z - run.from[1]) };
    } else if (run.long) break;
  }
  const took = foes.map((u) => (hp - u.hp) / stats.power);
  [run.least, run.most] = [Math.min(...took), Math.max(...took)];
  return run;
}

describe('The Long Way Down', () => {
  it('is won, not taught, bought or found; and to hand when testing', () => {
    expect(ME).toMatchObject({ secret: true, price: 0, rank: 4 });
    const rich = { ...newGame(1, 'Aria', 'fire') };
    rich.hero = { ...rich.hero, gold: 1e6, level: 60, renown: 1e6 };
    expect(reduce(rich, { type: 'buySpell', id: 'longwaydown' })).toBe(rich);
    expect(setTesting(hero, true).spells).toContain('longwaydown');
  });

  it('is worth more than any other great spell, and costs more, and takes longer to come back', () => {
    for (const s of Object.values(SPELLS)) {
      if (s.archived || s.id === 'longwaydown' || s.id === 'subjugate' || !cutDef(s.id)) continue; // (that one does no harm)
      expect(ME.potency).toBeGreaterThan(s.potency);
      expect(ME.mana).toBeGreaterThan(s.mana);
      expect(ME.cooldown).toBeGreaterThanOrEqual(s.cooldown);
    }
  });

  it('hurts every one of them what it says, and kills nobody before the end', () => {
    for (const n of [1, 6, 12]) {
      const run = cast(n);
      expect(run.caught).toBe(n);
      expect(run.least).toBeGreaterThan(ME.potency * 0.9);
      expect(run.most).toBeLessThan(ME.potency * 1.35);
      expect(run.high).toBeGreaterThan(TALL);
    }
    const weak = cast(4, { hp: 30 });
    expect(weak.before).toBeGreaterThan(0);
    for (const u of weak.foes) expect(u.state).toBe('dead');
  });

  it('takes a boss up with it, and puts them back where they stood', () => {
    for (const [boss, dist] of [[1.6, 4], [3.4, 14]]) {
      const run = cast(1, { boss, dist });
      expect(run.high).toBeGreaterThan(TALL);
      expect(run.least).toBeGreaterThan(ME.potency * 0.9);
      expect(Math.hypot(run.foes[0].x - run.homes[0][0], run.foes[0].z - run.homes[0][1])).toBeLessThan(1.5);
    }
  });

  it('leaves the caster standing on the ground, near where they were, on any map', () => {
    for (const map of ['border', 'dunes', 'pass', 'crypt'] as const) for (const dist of [3, 16]) {
      const { end, long, step: far } = cast(5, { map, dist });
      expect(Math.abs(end.off)).toBeLessThan(0.12);
      expect(end.moved).toBeLessThan(13);
      expect(long).toBeCloseTo(LW.end, 0);
      expect(far).toBeLessThan(0.6);
    }
  });

  it('goes up from one to the next of them without a jump', () => {
    for (let i = 1; i < WAITING.length; i++) {
      expect(WAITING[i].high).toBeGreaterThan(WAITING[i - 1].high);
      expect(WAITING[i].at).toBeGreaterThan(WAITING[i - 1].off + 0.5);
      expect(WAITING[i].side).toBe(-WAITING[i - 1].side);
    }
    let was = { ...flight(LW.burst + 0.95) };
    let high = lensHigh(LW.grown);
    for (let t = LW.burst + 0.95; t < LW.heap; t += 1 / 60) {
      const now = { ...flight(t) };
      expect(Math.hypot(now.h - was.h, now.r - was.r, (now.a - was.a) * R)).toBeLessThan(0.75);
      if (t > LW.grown) expect(Math.abs(lensHigh(t) - high)).toBeLessThan(0.25);
      [was, high] = [now, t > LW.grown ? lensHigh(t) : high];
    }
  });

  it('comes all the way down', () => {
    expect(sunk(0)).toBe(0);
    expect(sunk(FALL)).toBeCloseTo(TALL - STUB, 5);
    expect(Math.abs(VOICED.longwaydown.blow - LW.blow)).toBeLessThan(0.1);
  });

  // (A kind of thing in it and not in the list is a stall the first time it's drawn.)
  it('has all it’s made of ready beforehand, for whoever carries it and nobody else', () => {
    const stock = new Set(['circle', 'pillar']); // (made for every fight)
    const asked = new Set([...readFileSync('src/world/longwaydown.ts', 'utf8').matchAll(/\bprop(?:To)?\([^\n]*?, '(\w+)', /g)].map((m) => m[1]));
    expect(asked.size).toBeGreaterThan(6);
    expect(Object.keys(Object.fromEntries(propsOf('wand', ['longwaydown']))).sort()).toEqual([...asked].filter((k) => !stock.has(k)).sort());
    expect(propsOf('wand', ['firebolt'])).toEqual([]);
    expect(readFileSync('src/world/models.ts', 'utf8')).toContain("longwaydown: 'mEchoes'");
  });
});
