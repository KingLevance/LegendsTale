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
