/* Parasite: it takes as often as your level says; it only sits there, then it spreads, then it feeds; and what it's had of them is
   yours till the fight's over. */
import { describe, expect, it } from '@jest/globals';
import { battleStats } from '../../engine/game';
import { parOf } from '../../engine/levels';
import { UNITS } from '../../engine/content';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { attackLeft, attackOf, clear, defenseLeft, EVERY, type Feast, FEEDS, type Host, infect, mightLeft, NEAR, newFeast, oddsOf, phaseOf, SPREADS, stepFeast } from '../parasite';
import { damageUnit, makeBattleSim, makeHubSim, type Sim, step } from '../sim';

const DT = 1 / 30;
/** (The level at which one of theirs has 60 attack.) */
const SIXTY = (() => {
  let [lo, hi] = [1, 40];
  for (let i = 0; i < 60; i++) if (parOf((lo + hi) / 2).attack < 60) lo = (lo + hi) / 2;
  else hi = (lo + hi) / 2;
  return lo;
})();
const foe = (x: number, level = SIXTY, defense = 60): Host => ({ x, z: 0, level, defense });
const feed = (f: Feast, seconds: number, all: Host[] = [], o: { level?: number; random?: () => number; gone?: (u: Host) => boolean; died?: (u: Host) => boolean } = {}) => {
  for (let i = 0; i < Math.round(seconds / DT); i++) stepFeast(f, DT, { random: o.random ?? (() => 0.999), level: o.level ?? 1, gone: o.gone ?? o.died ?? (() => false), died: o.died ?? (() => false), waits: () => false, open: () => all });
};

describe('Parasite, by itself', () => {
  it('takes one time in a hundred for every level', () => {
    expect([1, 40, 61, 100].map(oddsOf)).toEqual([0.01, 0.4, 0.61, 1]);
  });

  it('two of them with 60 attack and 60 defense have none of either after a minute of it, and you have 120 more of both', () => {
    const [a, b] = [foe(0), foe(50)];
    expect(attackOf(a)).toBeCloseTo(60, 6);
    const f = newFeast();
    infect(f, a);
    infect(f, b);
    feed(f, FEEDS - 0.1);
    expect([f.atk, f.def, attackLeft(a), defenseLeft(a)]).toEqual([0, 0, attackOf(a), 60]);
    feed(f, 30.2);
    expect([f.atk, f.def].map(Math.round)).toEqual([60, 60]);
    expect(mightLeft(a)).toBeCloseTo(0.5, 6);
    feed(f, 30);
    for (const u of [a, b]) expect([attackLeft(u), defenseLeft(u)].map((n) => Math.abs(Math.round(n * 1e6)))).toEqual([0, 0]);
    expect(f.atk).toBeCloseTo(120, 6);
    expect(f.def).toBeCloseTo(120, 6);
    // (There's no more to be had out of them.)
    feed(f, 20);
    expect(f.atk).toBeCloseTo(120, 6);
  });

  it('only gets into others from the second part of it on, those near, one at a time, on the chance you had', () => {
    const all = [foe(0), foe(2), foe(3), foe(3 + NEAR + 5)];
    const f = newFeast();
    infect(f, all[0]);
    feed(f, SPREADS - 0.1, all, { level: 60, random: () => 0.59 });
    expect(f.on.length).toBe(1);
    expect(phaseOf(all[0].parasite!)).toBe(1);
    feed(f, 0.2, all, { level: 60, random: () => 0.59 });
    expect(f.on).toEqual([all[0], all[1]]);
    expect(phaseOf(all[0].parasite!)).toBe(2);
    feed(f, EVERY, all, { level: 60, random: () => 0.59 });
    expect(f.on).toEqual([all[0], all[1], all[2]]);
    // (Too far off for any of them; and not if it doesn't take.)
    feed(f, 60, all, { level: 60, random: () => 0.59 });
    expect(all[3].parasite).toBeUndefined();
    const g = newFeast();
    const two = [foe(0), foe(1)];
    infect(g, two[0]);
    feed(g, 40, two, { level: 60, random: () => 0.61 });
    expect(g.on.length).toBe(1);
  });

  it('jumps off whoever is killed, at once, to the nearest who has not got it, on the same chance', () => {
    const go = (luck: number, far = 2) => {
      const all = [foe(0), foe(far), foe(far + 1)];
      const f = newFeast();
      infect(f, all[0]);
      feed(f, 1, all, { level: 60, random: () => luck });
      feed(f, DT, all.slice(1), { level: 60, random: () => luck, died: (u) => u === all[0] });
      return { f, all };
    };
    const took = go(0.59);
    expect(took.f.on).toEqual([took.all[1]]);
    expect([took.all[0].parasite, took.f.jumps.length, took.all[1].parasite!.t < 0.1]).toEqual([undefined, 1, true]);
    expect(go(0.61).f.on).toEqual([]);
    expect(go(0, NEAR + 1).f.on).toEqual([]);
  });

  it('dies with whoever has it if there is nobody to go to, and you keep what you have had', () => {
    const a = foe(0);
    const f = newFeast();
    infect(f, a);
    feed(f, FEEDS + 10.1);
    feed(f, 1, [], { gone: () => true });
    expect([f.on.length, a.parasite, Math.round(f.atk)]).toEqual([0, undefined, 10]);
  });

  it('is out of all of them once it is over', () => {
    const a = foe(0);
    const f = newFeast();
    infect(f, a);
    clear(f);
    expect(a.parasite).toBeUndefined();
  });
});

const KNOWS: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['parasite', 'spark', 'mend'] };
const me = (level: number) => battleStats({ level, loadout: KNOWS });
/** You and one of theirs, four steps ahead of you. */
function facing(level: number, kind = 'soldier') {
  const stats = me(level);
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const u = sim.units.find((o) => o.team === 1 && o.def.kind === 'soldier')!;
  if (kind === 'boss') u.def = UNITS.boss;
  sim.units = [u];
  const p = sim.player;
  run(sim, stats, 1);
  p.mana = stats.maxMana;
  Object.assign(u, { x: p.x, z: p.z - 6, state: 'move', timer: 0, hp: 1e7, maxHp: 1e7, stun: 9e9, perch: undefined });
  u.y = sim.arena.heightAt(u.x, u.z);
  return { sim, u, p, stats };
}
const run = (sim: Sim, stats: ReturnType<typeof me>, seconds: number, each?: () => void) => {
  const input = makeInput();
  for (let i = 0; i < seconds / DT; i++) {
    step(sim, input, stats, KNOWS, DT);
    each?.();
  }
};
const cast = (sim: Sim, stats: ReturnType<typeof me>) => {
  const input = makeInput();
  input.spells[0] = true;
  step(sim, input, stats, KNOWS, DT);
};

describe('Parasite, in a fight', () => {
  it('takes every time at level 100, does no harm, and then takes his numbers and gives them to you', () => {
    const { sim, u, p, stats } = facing(100);
    cast(sim, stats);
    expect(p.mana).toBeLessThan(stats.maxMana);
    run(sim, stats, 2, () => (p.hp = stats.maxHp));
    expect(u.parasite).toBeDefined();
    expect(u.hp).toBe(1e7);
    expect(sim.worn!.power).toBe(stats.power);
    run(sim, stats, FEEDS + 9, () => (p.hp = stats.maxHp));
    const had = sim.feast!.atk;
    expect(had).toBeGreaterThan(7);
    expect(sim.worn!.power).toBeCloseTo(stats.power + had, 6);
    expect(sim.worn!.hit / stats.hit).toBeCloseTo(sim.worn!.power / stats.power, 6);
    expect(sim.worn!.defense).toBeCloseTo(stats.defense + sim.feast!.def, 6);
    // (And it's harder on him for it, by what he's lost and by what you've got.)
    const hurt = (o: typeof u) => {
      const was = o.hp;
      damageUnit(sim, o, 1000, true, 'arcane', false);
      return was - o.hp;
    };
    const weak = hurt(u);
    const it0 = u.parasite;
    u.parasite = undefined;
    expect(weak).toBeGreaterThan(hurt(u));
    u.parasite = it0;
  });

  it('nearly never takes at level 1, and says so', () => {
    const { sim, u, p, stats } = facing(1);
    const said: string[] = [];
    let n = 0;
    for (let i = 0; i < 12; i++) {
      p.spellCd.fill(0);
      p.mana = stats.maxMana;
      cast(sim, stats);
      run(sim, stats, 3.2, () => {
        p.hp = stats.maxHp;
        for (const q of sim.pops ?? []) if (q.word) said.push(q.word);
      });
      if (u.parasite) n++;
    }
    expect(n).toBeLessThan(3);
    expect(said).toContain('DIDN’T TAKE');
  });

  it('costs nothing with nobody to throw it at', () => {
    const { sim, p, stats } = facing(50);
    sim.units = [];
    cast(sim, stats);
    expect([p.mana, sim.acts?.length ?? 0]).toEqual([stats.maxMana, 0]);
  });

  it('does it to a boss as well, and a blow of his with nothing left in it is no blow', () => {
    const { sim, u, p, stats } = facing(100, 'boss');
    cast(sim, stats);
    run(sim, stats, 2, () => (p.hp = stats.maxHp));
    expect(u.parasite).toBeDefined();
    u.parasite!.atk = parOf(u.level).attack;
    expect(mightLeft(u)).toBe(0);
    Object.assign(u, { stun: 0, z: p.z - 2.5 });
    p.hp = stats.maxHp;
    p.safe = 0;
    run(sim, stats, 8);
    expect(p.hp).toBe(stats.maxHp);
  });

  it('is gone when you leave the yard', () => {
    const stats = me(100);
    const sim = makeHubSim(stats);
    const y = sim.arena.yard!;
    const d = sim.units.find((u) => u.home)!;
    Object.assign(sim.player, { x: d.x, z: d.z + 4 });
    sim.feast = newFeast();
    infect(sim.feast, d);
    run(sim, stats, FEEDS + 5);
    expect(sim.feast?.atk).toBeGreaterThan(2);
    Object.assign(sim.player, { x: y.x + y.r + 8, z: y.z });
    run(sim, stats, 0.2);
    expect([sim.feast, d.parasite]).toEqual([undefined, undefined]);
    expect(sim.worn!.power).toBe(stats.power);
  });
});
