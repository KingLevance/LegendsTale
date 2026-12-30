/* Bosses that cast, on you: that a ring always says where, that you can be out of it, and stop the great ones; and Slipstream,
   with which none of it touches you, not even inside one of those. */
import { through as getsThrough } from '../../engine/levels';
import { stairLevel } from '../climb';
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats, newGame } from '../../engine/game';
import { STAIR } from '../../engine/climb';
import type { Element, Hero, Loadout } from '../../engine/types';
import { CALL, CALL_WIDE, GREAT, knows, makeCast, SMALL } from '../foecast';
import { cutDef } from '../cutaway';
import { CODA, SLOW_LOOK } from '../foecut';
import { type Input, makeInput } from '../input';
import { damageUnit, makeBattleSim, step } from '../sim';
import { SLIPS } from '../slipbeats';
import { nextWay, slipped, type Way } from '../slip';
import { climber, GEAR } from './botPlay';

const DT = 1 / 60;
const WHEEL = Object.keys(GREAT) as Element[];
const loadout: Loadout = { ...GEAR[4].loadout, spells: ['slipstream', 'firebolt', 'mend'] } as Loadout;
/** You and the boss of a step of the Stair, `far` apart, and nothing else. */
function meet(at = 10, far = 7, el?: Element, level = 95, who?: Hero) {
  const h = who ?? ({ ...newGame(1, 'Bot', 'fire').hero, ...GEAR[4], loadout, level, licensed: true } as Hero);
  const stats = battleStats(h);
  const sim = makeBattleSim(STAIR, 5, stats, null, null, at);
  const p = sim.player;
  p.travel = null;
  const i = makeInput();
  const run = (sec: number, was: Partial<Input> = {}, each?: () => boolean | void) => {
    Object.assign(i, was);
    for (let k = Math.round(sec / DT); k > 0; k--) {
      p.mana = stats.maxMana;
      step(sim, i, stats, loadout, DT);
      if (each?.()) return true;
    }
    return false;
  };
  // (Whatever they're offered on the way in: the first of it.)
  run(60, {}, () => {
    const c = sim.battle!.climb!;
    if (c.stage === 'choose' && !c.picked) c.picked = c.offer[0];
    return !!sim.battle!.hunt?.who;
  });
  const u = sim.battle!.hunt!.who!;
  sim.units = [u];
  Object.assign(p, { x: 0, z: far, y: sim.arena.heightAt(0, far), hp: stats.maxHp, safe: 0 });
  Object.assign(u, { x: 0, z: 0, y: sim.arena.heightAt(0, 0), stun: 0, state: 'move', timer: 0, casts: makeCast(el ?? u.element ?? 'arcane') });
  Object.assign(sim.battle!.hunt!, { wait: 99, leapIn: 99, line: null, queue: [] });
  const slip = () => {
    p.spellCd.fill(0);
    i.spells[0] = true;
    run(DT);
    i.spells[0] = false;
  };
  /** They're calling their great one, and this long in. */
  const call = (t = CALL - 0.03) => {
    Object.assign(u, { state: 'windup', timer: 9, stun: 0 });
    Object.assign(u.casts!, { stage: 'call', t, hp: u.hp, greats: 9 });
  };
  return { sim, p, u, run, stats, slip, call, i };
}

describe('bosses that cast', () => {
  it('are the better ones: not the first you meet, and more of it the further you go', () => {
    expect([1, 3, 4, 7, 8, 19, 20, 60].map((n) => knows(4, n))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect([1, 2, 3, 4].map((n) => knows(n))).toEqual([0, 1, 2, 3]);
  });

  it('do cast, on their own, in the middle of a fight', () => {
    const f = meet(30);
    Object.assign(f.sim.battle!.hunt!, { wait: 1 });
    const names = new Set<string>();
    let cut = '';
    f.run(60, {}, () => {
      f.p.hp = f.stats.maxHp;
      for (const a of f.sim.acts ?? []) if (a.foe) names.add(a.id);
      if (f.sim.cut?.foe) cut = f.sim.cut.id;
      if (names.size) f.u.hp = Math.min(f.u.hp, f.u.maxHp * 0.5);
      f.p.safe = 0.5;
      return !!cut;
    });
    expect(names.size).toBeGreaterThan(0);
    expect(cut).toBe(GREAT[f.u.casts!.el].id);
  });

  const all = WHEEL.flatMap((el) => SMALL[el].map((s) => [s.id, el, SMALL[el].indexOf(s)] as const));
  it.each(all)('%s (%s): hurts you if you stand in it, about what it should, and not if you’ve left the ring', (id, el, n) => {
    const s = SMALL[el][n];
    const go = (away: boolean) => {
      const f = meet(10, 7, el);
      Object.assign(f.u.casts!, { wait: 0, n });
      f.u.hp = f.u.maxHp;
      const shares: number[] = [];
      let from = -1;
      let was = f.p.hp;
      f.run(8, {}, () => {
        const c = f.u.casts!;
        if (from < 0 && c.stage === 'small') from = f.sim.time;
        // (Gone from it at a run, a third of a second after it's drawn.)
        if (away && from >= 0 && f.sim.time > from + 0.33 && Math.hypot(f.p.x - c.x, f.p.z - c.z) < s.wide + 1) f.p.x += f.stats.speed * DT;
        if (f.p.hp < was) shares.push(was - f.p.hp);
        was = f.p.hp;
        if (c.stage === 'none') c.wait = 99;
        f.u.state = c.stage === 'none' ? 'recover' : f.u.state;
        f.u.timer = c.stage === 'none' ? 9 : f.u.timer;
      });
      expect(from).toBeGreaterThan(0);
      return shares.reduce((a, b) => a + b, 0) / f.stats.maxHp;
    };
    // (What's drawing you in catches your heel.)
    expect(go(true)).toBeLessThan(id === 'singularity' ? 0.05 : 1e-9);
    const hit = go(false);
    expect(hit).toBeGreaterThan(0.08);
    expect(hit).toBeLessThan(0.55);
    expect(SPELLS[id].element).toBe(el);
  });

  it('can be stopped, or left standing in an empty ring, and are wide open after', () => {
    const a = meet();
    a.call(1);
    a.run(0.2);
    expect(a.u.casts!.stage).toBe('call');
    damageUnit(a.sim, a.u, a.u.maxHp * 0.2, true, 'arcane');
    a.run(0.1);
    expect([a.u.casts!.stage, a.sim.cut ?? null]).toEqual(['none', null]);
    expect(a.u.stun).toBeGreaterThan(2);
    const b = meet(10, CALL_WIDE + 2);
    b.call();
    b.run(0.3);
    expect([b.u.casts!.stage, b.sim.cut ?? null]).toEqual(['none', null]);
    expect(b.u.stun).toBeGreaterThan(2);
  });
});

/** One of the great ones, played through on you. */
function through(el: Element, weave: boolean) {
  const f = meet(10, 7, el);
  if (weave) f.slip();
  f.run(0.5);
  f.p.hp = f.stats.maxHp;
  f.call();
  f.run(0.2, {}, () => !!f.sim.cut);
  const c = f.sim.cut!;
  const hits: number[] = [];
  let fin = 0;
  let n = 0;
  let took = 0;
  let sec = 0;
  let bad = '';
  const ways: Way[] = [];
  f.run(45, {}, () => {
    if (!f.sim.cut) return true;
    sec += DT;
    if (c.foe!.took > took || c.hits > n) hits.push(+c.t.toFixed(2));
    if (c.total && !fin) fin = +c.t.toFixed(2);
    took = c.foe!.took;
    n = c.hits;
    const w = c.foe!.weave;
    if (w?.on && w.on.t < DT * 1.5) ways.push(w.on.way);
    for (const v of [f.p.x, f.p.y, f.p.z, f.u.x, f.u.y, f.u.z, c.shot.d]) if (!Number.isFinite(v)) bad = `at ${c.t}`;
  });
  return { ...f, c, hits, fin, sec, ways, bad };
}

describe('a boss’s great spell', () => {
  const found: Record<string, { hits: number[]; fin: number }> = {};
  it.each(WHEEL)('%s: is the whole scene, thrown at you, and costs you what it should', (el) => {
    const r = through(el, false);
    const { id, pace } = GREAT[el];
    expect([r.c.id, r.bad]).toEqual([id, '']);
    found[id] = { hits: r.hits, fin: r.fin };
    // (Not the last of you by itself, from full.)
    const lost = 1 - r.p.hp / r.stats.maxHp;
    expect(lost).toBeGreaterThan(0.3);
    expect(lost).toBeLessThan(0.95);
    expect(r.p.down).toBe(0);
    expect(r.sec).toBeCloseTo(cutDef(id)!.dur / (pace * (cutDef(id)!.speed ?? 1)), 0);
    expect(r.u.state).not.toBe('dead');
    expect(r.u.hp).toBeGreaterThan(0);
  });
  it('hits for as much as they’re up to, whoever you are, less what your defense keeps out, and that’s the end of anybody who wasn’t ready', () => {
    // (Somebody who's won every step up to there; and two who haven't.)
    const took = [100, 80, 10].map((level) => {
      const f = meet(20, 7, 'fire', level, level === 100 ? climber(20) : undefined);
      f.p.hp = f.stats.maxHp;
      f.call();
      let full = 0;
      f.run(30, {}, () => {
        full = Math.max(full, f.sim.cut?.foe?.full ?? 0);
        return f.p.down > 0 || (!!full && !f.sim.cut);
      });
      return { full, harm: full / getsThrough(stairLevel(20), f.stats.defense), down: f.p.down > 0 };
    });
    expect(took[0].full).toBeGreaterThan(1000);
    expect(took[1].harm / took[0].harm).toBeCloseTo(1, 1);
    expect(took[2].harm / took[0].harm).toBeCloseTo(1, 1);
    expect(took[2].full).toBeGreaterThan(took[1].full);
    expect(took[1].full).toBeGreaterThan(took[0].full);
    expect([took[0].down, took[2].down]).toEqual([false, true]);
  });
  it('has you, if there was more of it than of you', () => {
    const f = meet();
    f.p.hp = 5;
    f.call();
    f.run(30, {}, () => f.p.down > 0);
    expect(f.p.down).toBeGreaterThan(0);
  });
  it('has its blows where they’re said to be', () => {
    if (process.env.BEATS) {
      const fs = jest_fs();
      const at = 'src/world/slipbeats.ts';
      const was = fs.readFileSync(at, 'utf8');
      const rows = Object.entries(found).map(([k, v]) => `  ${k}: { hits: [${v.hits.join(', ')}], fin: ${v.fin} },`);
      fs.writeFileSync(at, `${was.slice(0, was.indexOf('export const SLIPS'))}export const SLIPS: Record<string, { hits: number[]; fin: number }> = {\n${rows.join('\n')}\n};\n`);
      return;
    }
    for (const el of WHEEL) {
      const { id } = GREAT[el];
      expect(SLIPS[id].fin).toBeCloseTo(found[id].fin, 0);
      expect(SLIPS[id].hits.length).toBe(found[id].hits.length);
    }
  });
});

describe('Slipstream', () => {
  it('lets everything by for as long as it says, and then it’s over', () => {
    const f = meet();
    f.slip();
    expect(f.p.slip).toBeTruthy();
    let cuts = 0;
    let last = 0;
    let went = 0;
    const secs = SPELLS.slipstream.slips!;
    f.run(60, {}, () => {
      if (f.sim.cut && f.sim.cut.key !== last) cuts++;
      last = f.sim.cut?.key ?? last;
      if (!f.sim.cut) went += DT;
      Object.assign(f.u, { x: f.p.x, z: f.p.z - 2, state: f.u.state === 'windup' ? 'windup' : 'move', stun: 0 });
      return !f.p.slip;
    });
    expect(went).toBeGreaterThan(secs - 0.3);
    expect(went).toBeLessThan(secs + 0.3);
    expect(f.p.hp).toBeGreaterThanOrEqual(f.stats.maxHp); // (more, if that's what they were offered on the way in)
    // (Seen slowly now and then; not every time.)
    expect(cuts).toBeGreaterThan(0);
    expect(cuts).toBeLessThan(5);
    f.p.safe = 0;
    f.run(12, {}, () => f.p.hp < f.stats.maxHp);
    expect(f.p.hp).toBeLessThan(f.stats.maxHp);
  });
  it.each(WHEEL)('%s: goes by you inside a boss’s great spell, a way for every blow, and leaves them wide open', (el) => {
    const r = through(el, true);
    expect(r.bad).toBe('');
    expect(r.p.hp).toBe(r.stats.maxHp);
    if (!process.env.BEATS) {
      const beats = SLIPS[r.c.id].hits.filter((t) => t < SLIPS[r.c.id].fin - 0.5);
      if (beats.length) expect(r.ways.length).toBeGreaterThan(0);
    }
    expect(r.sec).toBeGreaterThan(SLOW_LOOK + CODA);
    expect(r.u.stun).toBeGreaterThan(3);
    expect(r.p.slip).toBeTruthy();
    // (Behind them.)
    expect(Math.hypot(r.p.x - r.u.x, r.p.z - r.u.z)).toBeLessThan(3);
  });
  it('is never the same way twice running, and always comes back to standing', () => {
    for (let n = 0; n < 30; n++) expect(nextWay(n)).not.toBe(nextWay(n + 1));
    const end = slipped({ way: 'over', t: 0.52, side: 1, x: 0, z: 0 });
    expect([end.lift, end.stance.drop]).toEqual([expect.closeTo(0, 5), expect.closeTo(0, 5)]);
  });
});
/** (Only to write the beats again.) */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const jest_fs = () => require('fs') as { readFileSync(p: string, e: string): string; writeFileSync(p: string, s: string): void };
