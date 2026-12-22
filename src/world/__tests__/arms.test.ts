import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId, WeaponKind } from '../../engine/types';
import { actDef, cutDef } from '../cutaway';
import { makeInput } from '../input';
import { ARMS, makeBattleSim, Sim, specialFor, step } from '../sim';

const ARMED = (Object.keys(STAFFS) as StaffId[]).filter((id) => ARMS[STAFFS[id].kind]);
const withStaff = (staff: StaffId): Loadout => ({ staff, robe: 'traveler', spells: ['firebolt', 'frostnova', 'spark'] });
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
  it('there are ten of them, each a kind of its own, each with a special move of its own', () => {
    expect(ARMED.length).toBe(10);
    expect(new Set(ARMED.map((id) => STAFFS[id].kind)).size).toBe(10);
    const moves = ARMED.map((id) => specialFor(withStaff(id)));
    expect(new Set(moves).size).toBe(10);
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
    expect(1e5 - foe.hp).toBeGreaterThan(statsOf(staff).power * 2);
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
const KINDS = [...new Map((Object.keys(STAFFS) as StaffId[]).map((id) => [STAFFS[id].kind, id] as const)).entries()];
describe.each(KINDS)('%s: heavy, from the air, out of a blink', (kind, staff) => {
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
    expect(r.lost).toBeGreaterThan(statsOf(staff).power * 1.5);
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
