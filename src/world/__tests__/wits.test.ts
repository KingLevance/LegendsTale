/* What they make of you: see wits.ts, and who uses it. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import { parOf } from '../../engine/levels';
import { rivalFor } from '../../engine/story';
import type { Hero } from '../../engine/types';
import { command } from '../command';
import { makeInput } from '../input';
import { makeBattleSim, step, tactics, type Sim, type Unit } from '../sim';
import { bound, incoming, keenness, makeLore, makeWits, watch, weigh, worth } from '../wits';
import { makeMind, strikeRook } from '../rook';
import { GEAR, play } from './botPlay';

const base = newGame(1, 'Bot', 'fire').hero;
const lucky = () => {
  let i = 0;
  return () => ((i = (i * 16807 + 11) % 2147483647) / 2147483647 + i * 0.6180339) % 1;
};
const count = (n: number, pick: () => string) => {
  const got: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const k = pick();
    got[k] = (got[k] ?? 0) + 1;
  }
  return got;
};
const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const war = (id: string, tier: number) => {
  const hero = { ...base, ...GEAR[tier], licensed: true } as Hero;
  const stats = battleStats(hero);
  const sim = makeBattleSim(id, 5, stats, rivalFor(hero, id, 5));
  sim.player.travel = null;
  const input = makeInput();
  const go = (sec: number, each?: () => void) => {
    for (let t = 0; t < sec; t += 1 / 30) {
      each?.();
      step(sim, input, stats, hero.loadout, 1 / 30);
    }
  };
  return { sim, stats, input, go };
};

describe('what they make of you', () => {
  it('sees where you’re going if you go straight, and makes nothing of it if you don’t', () => {
    const w = makeWits();
    const p = { x: 0, z: 0, vx: 6, vz: 0, casting: 0, charge: 0 } as Sim['player'];
    for (let i = 0; i < 60; i++) watch(w, p, false, 1 / 30);
    expect(bound({ player: p, wits: w }, 1).x).toBeGreaterThan(5);
    for (let i = 0; i < 90; i++) watch(w, Object.assign(p, { vx: i % 8 < 4 ? 6 : -6 }), false, 1 / 30);
    expect(Math.abs(bound({ player: p, wits: w }, 1).x)).toBeLessThan(1.2);
    for (let i = 0; i < 90; i++) watch(w, Object.assign(p, { vx: 0 }), false, 1 / 30);
    expect(w.still).toBeGreaterThan(0.8);
  });

  it('does more of what’s been landing, and never only that, nor the same twice running', () => {
    const lore = makeLore();
    Object.assign(lore.tried, { a: 6, b: 6 });
    Object.assign(lore.told, { a: 6 });
    expect(worth(lore, 'a')).toBeGreaterThan(1.3);
    expect(worth(lore, 'b')).toBeLessThan(0.5);
    expect(worth(lore, 'c')).toBe(1);
    const r = lucky();
    const got = count(600, () => weigh({ a: 1, b: 1, c: 1 }, '', lore, 1, r));
    expect(got.a).toBeGreaterThan(got.b * 2.5);
    expect(got.b).toBeGreaterThan(5);
    expect(count(100, () => weigh({ a: 1, b: 1, c: 1 }, 'a', lore, 1, r)).a).toBeUndefined();
  });

  it('sees a shot coming that’s going to hit, and not one that isn’t', () => {
    const shot = (z: number) => ({ team: 0, x: -8, z, vx: 30, vz: 0, size: 0.2, radius: 0 }) as Sim['projectiles'][number];
    const u = { x: 0, z: 0, team: 1 };
    const way = incoming({ projectiles: [shot(0.4)] }, u)!;
    // (Off to the side it's already nearer to being out of.)
    expect(way.z).toBeLessThan(-0.9);
    expect(incoming({ projectiles: [shot(5)] }, u)).toBeNull();
  });
});

describe('soldiers', () => {
  it('come at you a few at a time and from all round, not all at once from the front', () => {
    const { sim, stats, go } = war('crypt', 2);
    const p = sim.player;
    const mob = sim.units.filter((u) => u.team === 1 && !u.def.ranged && u.def.kind !== 'boss').slice(0, 7);
    expect(mob.length).toBeGreaterThan(5);
    const rest = new Set<Unit>(mob);
    mob.forEach((u, i) => Object.assign(u, { x: p.x - 3 + i, z: p.z - 6, hp: 1e6, maxHp: 1e6 }));
    sim.units = [...rest];
    let most = 0;
    let round = 0;
    let n = 0;
    let t = 0;
    go(9, () => {
      Object.assign(p, { hp: stats.maxHp, safe: 0, vx: 0, vz: 0 });
      t += 1 / 30;
      const on = mob.filter((u) => u.target === 'player');
      most = Math.max(most, on.filter((u) => u.state === 'windup').length);
      if (t < 5) return;
      const at = mob.map((u) => Math.atan2(u.x - p.x, u.z - p.z)).sort((a, b) => a - b);
      // (The widest way out there is between two of them.)
      round += Math.max(...at.map((a, i) => (i ? a - at[i - 1] : a - at[at.length - 1] + Math.PI * 2)));
      n++;
    });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(3);
    expect(round / n).toBeLessThan(2.7);
  });

  it('lose their nerve when you cut down their champion', () => {
    const { sim, stats, go } = war('border', 1);
    const p = sim.player;
    const [big, ...men] = sim.units.filter((u) => u.team === 1 && !u.def.ranged && !u.perch);
    const by = men.slice(0, 4);
    big.def = { ...big.def, kind: 'brute' };
    sim.units = [big, ...by];
    [big, ...by].forEach((u, i) => Object.assign(u, { x: p.x + i * 1.5 - 3, z: p.z - 4, hp: 500, maxHp: 500 }));
    big.hp = 1;
    big.burn = 1;
    big.burnDps = 100;
    go(0.1);
    expect(big.state).toBe('dead');
    expect(by.every((u) => (u.daunt ?? 0) > 0)).toBe(true);
    const was = by.map((u) => near(u, p));
    go(0.8, () => Object.assign(p, { hp: stats.maxHp }));
    by.forEach((u, i) => expect(near(u, p)).toBeGreaterThan(was[i] - 0.1));
    go(2.5, () => Object.assign(p, { hp: stats.maxHp }));
    expect(by.every((u) => (u.daunt ?? 0) <= 0)).toBe(true);
  });

  it('of yours come to your side when you’re going under', () => {
    const { sim, stats } = war('border', 1);
    sim.worn = stats;
    sim.player.hp = stats.maxHp * 0.1;
    expect(tactics(sim).peril).toBeCloseTo(0.9);
  });

  it('are sent round behind you once you’re the one doing the harm, and give ground to you as they would to a company', () => {
    const { sim } = war('border', 1);
    const u = sim.units.find((o) => o.team === 1)!;
    const lanes = [-34, 0, 34];
    const men = [-34, 0].flatMap((lane) => Array.from({ length: 5 }, (_, i) => ({ ...u, lane, x: lane + i, z: -10, rally: 0, perch: undefined, state: 'move' }) as Unit));
    const view = { units: men, points: [], lanes, halfX: 60, bases: [{ x: 0, z: 90 }, { x: 0, z: -90 }] as [{ x: number; z: number }, { x: number; z: number }], tickets: [50, 50] as [number, number], holds: [] };
    expect(command(view, 1, undefined)[0].kind).not.toBe('flank');
    const told = command({ ...view, you: { x: 2, z: 5, worth: 9 } }, 1, undefined);
    expect(told[0].kind).toBe('flank');
    expect(told[0].z).toBeGreaterThan(5);
    expect(told[1].kind).toBe('back');
  });
});

describe('Perrin, who learns', () => {
  it('beside you, comes for whoever’s on you when you’re nearly done for', () => {
    const { sim, stats, go } = war('bog', 1);
    const p = sim.player;
    go(1.5, () => Object.assign(p, { hp: stats.maxHp }));
    const r = sim.battle!.rival!;
    const u = r.rook!;
    const two = sim.units.filter((o) => o.team === 1 && !o.def.ranged && o.state !== 'dead').slice(0, 3);
    expect(two.length).toBe(3);
    two.forEach((o, i) => Object.assign(o, { hp: 1e5, maxHp: 1e5, x: p.x + i - 1, z: p.z - 2.4, target: 'player' }));
    sim.units = [u, ...two];
    Object.assign(u, { x: p.x + 14, z: p.z + 8, leap: 0 });
    Object.assign(u.rook!, { move: 'idle', wait: 9, t: 0 });
    let came = false;
    let nearest = 99;
    go(3, () => {
      Object.assign(p, { hp: stats.maxHp * 0.25, safe: 0 });
      came ||= u.rook!.move === 'vanish';
      nearest = Math.min(nearest, Math.min(...two.map((o) => near(o, u))));
    });
    expect(came).toBe(true);
    expect(nearest).toBeLessThan(3.6);
    expect(r.saveIn).toBeGreaterThan(5);
  });

  it('against you, comes to you when you’re a long way off, rather than throwing things from there', () => {
    const { sim, stats, go } = war('border', 1);
    const p = sim.player;
    go(8, () => Object.assign(p, { hp: stats.maxHp }));
    let r = sim.battle!.rival!;
    for (let i = 0; i < 40 && r.stage !== 'here'; i++) go(1, () => Object.assign(p, { hp: stats.maxHp }));
    r = sim.battle!.rival!;
    const u = r.rook!;
    sim.units = [u];
    const to = { x: p.x + (p.x > 0 ? -34 : 34), z: p.z };
    Object.assign(u, to);
    Object.assign(u.rook!, { move: 'idle', wait: 0, t: 0 });
    const far = near(u, p);
    const did = new Set<string>();
    go(2, () => {
      Object.assign(p, { hp: stats.maxHp });
      if (near(u, p) > 20) did.add(u.rook!.move);
    });
    expect([...did]).toEqual(['idle']);
    expect(near(u, p)).toBeLessThan(far - 9);
  });
});

describe('later on', () => {
  const rich = { level: 22, renown: 4000, loadout: { staff: 'archstaff', outfit: 'regalia', spells: ['meteor', 'fireball', 'chainlightning'] } } as Partial<Hero>;
  const sim = (id: string, more: Partial<Hero>) => makeBattleSim(id, 5, battleStats({ ...base, ...more } as Hero));

  it('they’re sharper the further on it is, and it’s nothing to do with how strong you are', () => {
    expect([1, 2, 3, 4, 5].map(keenness)).toEqual([0, 0, 0.12, 0.5, 0.7]);
    for (const id of ['dunes', 'pass', 'gate']) expect(sim(id, rich).keen).toBe(sim(id, GEAR[2]).keen);
    // (The first jobs stay as they were.)
    expect(sim('border', rich).keen).toBeUndefined();
  });

  it('Perrin’s as he was the first time you meet, whatever you’ve got; and sharper each time after that', () => {
    const met = (grown: number) => {
      const hero = { ...base, ...rich, licensed: true } as Hero;
      let keen = -1;
      play('dunes', hero, 5, { ...rivalFor(hero, 'dunes', 5)!, grown }, (s) => (keen = s.battle!.rival!.rook?.rook!.keen ?? keen), 60);
      return keen;
    };
    expect(met(0)).toBe(0);
    expect(met(3)).toBeGreaterThan(0.3);
  });

  it('nobody’s any tougher, or hits any harder, for your being stronger; but for Perrin, who’s at your level, and tougher for having been beaten', () => {
    const met = (grown: number, gear: Partial<Hero>) => {
      const hero = { ...base, ...gear, licensed: true } as Hero;
      let hp = 0;
      let men = '';
      play('dunes', hero, 5, { ...rivalFor(hero, 'dunes', 5)!, grown }, (s) => {
        hp = s.battle!.rival!.rook?.maxHp ?? hp;
        men ||= [...new Set(s.units.filter((u) => u.team === 1 && !u.rook).map((u) => `${u.def.kind} ${u.level} ${u.maxHp} ${Math.round(u.harm)}`))].sort().join();
      }, 60);
      return { hp, men };
    };
    const [one, two, young] = [met(1, rich), met(2, rich), met(1, GEAR[2])];
    expect(one.men).toBe(young.men);
    expect(one.hp / parOf(rich.level!).attack).toBeCloseTo(young.hp / parOf(Math.max(5, GEAR[2].level!)).attack, 0);
    expect(two.hp).toBeGreaterThan(one.hp);
    // The hunted, and what one blow of theirs costs.
    const hunted = (gear: Partial<Hero>) => {
      const s = sim('pit', gear);
      const most = { hp: 0 };
      const { result } = play('pit', { ...base, ...gear } as Hero, 11, null, (o) => (most.hp = o.battle!.hunt?.who?.maxHp ?? most.hp), 400);
      expect(result).toBe('victory');
      return { hp: most.hp, keen: s.keen };
    };
    expect(hunted(rich)).toEqual(hunted(GEAR[2]));
  });

  it('they’re not to be kept up in the air: once, and then not for a while', () => {
    const { sim: s, go } = war('dunes', 2);
    const u = s.units.find((o) => o.team === 1)!;
    s.units = [u];
    u.rook = Object.assign(makeMind(u.x, u.z), { role: 'duel', keen: 1 });
    const stunned = () => {
      u.stun = 0.8;
      let n = 0;
      go(0.8, () => (n += u.stun > 0 ? 1 / 30 : 0));
      return n;
    };
    expect(stunned()).toBeGreaterThan(0.5);
    go(0.3);
    expect(stunned()).toBeLessThan(0.1);
    Object.assign(u, { air: 1, vy: 8 });
    go(0.1);
    expect(u.air).toBe(0);
    // (But on his guard, a heavy blow has him all the same.)
    u.rook.move = 'guard';
    expect(strikeRook(u, 10, true).broke).toBe(true);
    go(0.2);
    expect(u.stun).toBeGreaterThan(1);
  });
});
