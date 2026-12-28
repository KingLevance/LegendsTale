import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId, WeaponKind } from '../../engine/types';
import { actDef, cutDef } from '../cutaway';
import { makeInput } from '../input';
import { ARMS, makeBattleSim, Sim, specialFor, step } from '../sim';

const ARMED = (Object.keys(STAFFS) as StaffId[]).filter((id) => ARMS[STAFFS[id].kind]);
const withStaff = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] });
const statsOf = (staff: StaffId) => battleStats({ level: 1, loadout: withStaff(staff) });

/** One tough enemy standing still where the camera looks (camYaw 0 looks towards -z), everyone else sent away. */
function duel(dist: number) {
  const sim = makeBattleSim('border', 5, statsOf('wand'));
  const foe = sim.units.find((u) => u.team === 1)!;
  sim.units = [foe];
  sim.arena.obstacles.length = 0;
  Object.assign(foe, { x: sim.player.x, z: sim.player.z - dist, state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5 });
  foe.y = sim.arena.heightAt(foe.x, foe.z);
  return { sim, foe };
}
const fight = (sim: Sim, staff: StaffId, seconds: number, each?: () => void) => {
  const input = makeInput();
  input.cast = true;
  for (let i = 0; i < seconds * 30; i++) {
    step(sim, input, statsOf(staff), withStaff(staff), 1 / 30);
    each?.();
  }
};

describe('the arms', () => {
  it('there are sixteen kinds of them, and two more off the King’s Stair, each with a special move of its own', () => {
    expect(ARMED.length).toBe(18);
    expect(new Set(ARMED.map((id) => STAFFS[id].kind)).size).toBe(16);
    expect(new Set(ARMED.filter((id) => STAFFS[id].from !== 'stair').map((id) => STAFFS[id].kind)).size).toBe(16);
    const moves = ARMED.map((id) => specialFor(withStaff(id)));
    expect(new Set(moves).size).toBe(18);
    for (const m of moves) expect(cutDef(m)).toBeTruthy();
  });

  it('every blow of every chain has its show', () => {
    for (const [kind, steps] of Object.entries(ARMS) as [WeaponKind, { rate: number }[]][]) {
      expect(steps.length).toBeGreaterThanOrEqual(3);
      steps.forEach((_, i) => expect(actDef(`arm.${kind}${i}`)).toBeTruthy());
    }
  });

  it.each(ARMED)('%s: holding attack runs its chain and hurts the foe in front of you', (staff) => {
    const { sim, foe } = duel(5);
    const steps = new Set<number>();
    fight(sim, staff, 6, () => steps.add(sim.player.combo));
    expect(1e5 - foe.hp).toBeGreaterThan(statsOf(staff).power * 1.5);
    expect(steps.size).toBe(ARMS[STAFFS[staff].kind]!.length);
    expect(sim.player.hp).toBeGreaterThan(0);
  });

  it('the daggers’ last blow comes from behind the foe', () => {
    const { sim, foe } = duel(3);
    let behind = false;
    fight(sim, 'twinfangs', 3, () => {
      if (sim.player.z < foe.z - 0.5) behind = true;
    });
    expect(behind).toBe(true);
  });

  it('the bow, the tags and the cannon reach a foe a long way off', () => {
    for (const staff of ['dawnbow', 'sealtags', 'aethercannon'] as StaffId[]) {
      const { sim, foe } = duel(16);
      fight(sim, staff, 4);
      expect(1e5 - foe.hp).toBeGreaterThan(0);
    }
  });
});

// The other three ways to strike (arms2.ts), with one weapon of every kind.
const KINDS = [...new Map((Object.keys(STAFFS) as StaffId[]).filter((id) => STAFFS[id].from !== 'stair').map((id) => [STAFFS[id].kind, id] as const)).entries()];
const STAIR = (Object.keys(STAFFS) as StaffId[]).filter((id) => STAFFS[id].from === 'stair').map((id) => [STAFFS[id].kind, id] as const);
describe.each([...KINDS, ...STAIR])('%s: heavy, from the air, out of a blink', (kind, staff) => {
  /** Runs the sim and says what the foe lost. */
  const run = (dist: number, seconds: number, drive: (i: ReturnType<typeof makeInput>, t: number, sim: Sim) => void) => {
    const { sim, foe } = duel(dist);
    sim.player.mana = 999;
    const input = makeInput();
    const seen = new Set<string>();
    for (let n = 0; n < seconds * 30; n++) {
      drive(input, n / 30, sim);
      step(sim, input, statsOf(staff), withStaff(staff), 1 / 30);
      for (const a of sim.acts ?? []) seen.add(a.id);
    }
    return { lost: 1e5 - foe.hp, seen, sim };
  };

  it('a heavy blow is wound up while held and struck when let go, the harder the longer', () => {
    const tapped = run(4, 2.2, (i, t) => (i.heavy = t < 0.1));
    const wound = run(4, 3, (i, t) => (i.heavy = t < 1.05));
    expect(wound.seen.has('charge')).toBe(true);
    expect(wound.seen.has(`heavy.${kind}`)).toBe(true);
    expect(tapped.lost).toBeGreaterThan(0);
    expect(wound.lost).toBeGreaterThan(tapped.lost * 1.4);
    expect(wound.lost).toBeGreaterThan(statsOf(staff).power * 3);
    expect(wound.lost).toBeLessThan(statsOf(staff).power * 26);
    expect(wound.sim.player.charge).toBe(0);
  });

  it('attacking in a jump strikes from the air, once a jump', () => {
    const r = run(4, 2.4, (i, t) => {
      if (t < 0.02) i.jump = true;
      i.cast = t > 0.25 && t < 0.4;
    });
    expect(r.seen.has(`air.${kind}`)).toBe(true);
    expect(r.lost).toBeGreaterThan(statsOf(staff).power * 1.2);
    expect(r.sim.player.onGround).toBe(true);
    expect(r.sim.player.plunge).toBe(0);
  });

  it('attacking straight after a blink is a blow of its own', () => {
    const r = run(14, 1.6, (i, t) => {
      if (t < 0.02) {
        i.blink = true;
        i.moveY = 1;
      } else i.moveY = 0;
      i.cast = t > 0.05 && t < 0.2;
    });
    expect(r.seen.has(`dash.${kind}`)).toBe(true);
    expect(r.lost).toBeGreaterThan(statsOf(staff).power);
  });

  it('a blink breaks off a wind-up', () => {
    const r = run(8, 1, (i, t) => {
      i.heavy = t < 0.5;
      if (t > 0.3 && t < 0.34) i.blink = true;
      if (t > 0.32) i.heavy = false;
    });
    expect(r.seen.has(`heavy.${kind}`)).toBe(false);
    expect(r.sim.player.charge).toBe(0);
  });
});

// The three newest: what each does besides hurting.
describe('drum, mirror and strings', () => {
  /** You, with a friend beside you and a foe in front (or behind). */
  const field = (staff: StaffId, foeAt: number) => {
    const sim = makeBattleSim('border', 5, statsOf(staff));
    const p = sim.player;
    const foe = sim.units.find((u) => u.team === 1 && !u.def.ranged)!;
    const friend = sim.units.find((u) => u.team === 0)!;
    const other = sim.units.find((u) => u.team === 1 && u !== foe)!;
    sim.units = [foe, friend, other];
    sim.arena.obstacles.length = 0;
    Object.assign(foe, { x: p.x, z: p.z - foeAt, hp: 1e5, maxHp: 1e5 });
    Object.assign(friend, { x: p.x + 30, z: p.z + 30, hp: 1e5, maxHp: 1e5, state: 'windup', timer: 999 });
    Object.assign(other, { x: p.x + 60, z: p.z - 60, hp: 1e5, maxHp: 1e5, state: 'windup', timer: 999 });
    for (const u of sim.units) u.y = sim.arena.heightAt(u.x, u.z);
    p.hp = 1e5;
    p.mana = 999;
    p.safe = 0;
    p.yaw = Math.PI;
    const input = makeInput();
    const go = (seconds: number, each?: () => void) => {
      for (let i = 0; i < seconds * 30; i++) {
        step(sim, input, statsOf(staff), withStaff(staff), 1 / 30);
        each?.();
      }
    };
    return { sim, p, foe, friend, other, input, go };
  };

  it('a beat of the drum rouses your own who hear it, and nobody else', () => {
    const { p, foe, friend, input, go } = field('wardrum', 4);
    Object.assign(friend, { x: p.x + 5, z: p.z + 3 });
    Object.assign(foe, { state: 'windup', timer: 999 });
    input.cast = true;
    go(1);
    expect(friend.roused).toBeGreaterThan(0);
    expect(foe.roused ?? 0).toBe(0);
    input.cast = false;
    go(8);
    expect(friend.roused).toBe(0);
  });

  it('the mirror held up takes what strikes its face, and gives it back', () => {
    const { p, foe, input, go } = field('dawnmirror', 1.8);
    input.heavy = true;
    let most = 0;
    go(6, () => (most = Math.max(most, p.stored)));
    expect(most).toBeGreaterThan(0);
    expect(p.hp).toBeGreaterThanOrEqual(statsOf('dawnmirror').maxHp);
    const before = foe.hp;
    Object.assign(foe, { x: p.x, z: p.z - 1.8, state: 'windup', timer: 999 });
    input.heavy = false;
    go(1.2);
    const full = before - foe.hp;
    expect(p.stored).toBe(0);
    // The same blow with nothing in it is worth less.
    const bare = field('dawnmirror', 1.8);
    Object.assign(bare.foe, { state: 'windup', timer: 999 });
    bare.input.heavy = true;
    bare.go(6);
    const had = bare.foe.hp;
    bare.input.heavy = false;
    bare.go(1.2);
    expect(full).toBeGreaterThan(had - bare.foe.hp);
  });

  it('one on your strings fights for you, and is theirs again when they snap', () => {
    const { sim, foe, other, input, go } = field('heartstrings', 5);
    Object.assign(foe, { state: 'windup', timer: 999 });
    input.heavy = true;
    go(1.1);
    input.heavy = false;
    go(1);
    expect(foe.strung).toBeGreaterThan(0);
    expect(foe.team).toBe(0);
    // (Put the two of them together: one goes for the other.)
    Object.assign(other, { x: foe.x + 1.8, z: foe.z, y: foe.y });
    const had = other.hp;
    go(5);
    expect(other.hp).toBeLessThan(had);
    const mine = foe.hp;
    go(8);
    expect(foe.strung).toBe(0);
    expect(foe.team).toBe(1);
    expect(foe.hp).toBeLessThan(mine);
    expect(sim.battle!.result ?? null).toBe(null);
  });
});
