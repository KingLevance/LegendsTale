import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { type Input, makeInput } from '../input';
import { makeBattleSim, step } from '../sim';

const LASTS = SPELLS.windborne.flies!;
const knows = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['windborne', 'spark', 'mend'] });

/** On a field with nobody on it, and Windborne just cast. */
function borne(staff: StaffId = 'wand') {
  const l = knows(staff);
  const stats = battleStats({ level: 12, loadout: l });
  const sim = makeBattleSim('border', 5, stats);
  sim.units = [];
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  p.travel = null;
  Object.assign(p, { x: 0, z: 20, y: sim.arena.heightAt(0, 20), onGround: true });
  const i = makeInput();
  const run = (sec: number, set: Partial<Input> = {}, each?: () => void) => {
    Object.assign(i, set);
    for (let n = Math.round(sec * 60); n > 0; n--) {
      step(sim, i, stats, l, 1 / 60);
      each?.();
    }
  };
  run(0.1);
  i.spells[0] = true;
  run(0.5);
  const up = () => p.y - sim.arena.heightAt(p.x, p.z);
  return { sim, p, i, run, up, stats };
}

describe('Windborne', () => {
  it('throws you up onto wings, whatever you’re holding, and they hold you there', () => {
    for (const staff of ['wand', 'oakstaff', 'manasword', 'demonblade'] as StaffId[]) {
      const f = borne(staff);
      expect(f.p.wings?.open).toBe(true);
      f.run(3);
      expect(f.p.onGround).toBe(false);
      expect(f.up()).toBeGreaterThan(1.5);
    }
  });

  it('flies faster than you run, and lets you land and take off again', () => {
    const f = borne();
    f.run(2, { moveY: 1 });
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(f.stats.speed * 1.6);
    f.run(0.06, { moveY: 0, jump: true, jumpHeld: true });
    f.run(2.5, { jumpHeld: false });
    expect(f.p.onGround).toBe(true);
    f.run(0.06, { jump: true, jumpHeld: true });
    f.run(0.2, { jumpHeld: false });
    f.run(0.06, { jump: true, jumpHeld: true });
    f.run(1, { jumpHeld: false });
    expect(f.p.wings?.open).toBe(true);
  });

  it('is over when it’s over, and sets you down gently', () => {
    const f = borne();
    f.run(2, { jumpHeld: true });
    f.run(LASTS - 3.5, { jumpHeld: false });
    expect(f.p.wings?.open).toBe(true);
    let worst = 0;
    f.run(6, {}, () => (worst = Math.min(worst, f.p.vy)));
    expect(f.p.onGround).toBe(true);
    expect(f.p.wings).toBeNull();
    expect(worst).toBeGreaterThan(-7);
    f.run(0.06, { jump: true, jumpHeld: true });
    f.run(0.2, { jumpHeld: false });
    f.run(0.06, { jump: true, jumpHeld: true });
    f.run(1.2, { jumpHeld: false });
    expect(f.p.onGround).toBe(true);
  });

  it('lets a wand go on shooting from up there', () => {
    const f = borne();
    let shots = 0;
    f.run(3, { cast: true }, () => ((shots = Math.max(shots, f.sim.projectiles.length)), (f.i.cast = true)));
    expect(shots).toBeGreaterThan(0);
    expect(f.p.wings?.open).toBe(true);
    expect(f.p.aired).toBeFalsy();
  });

  it('is gone if you fall', () => {
    const f = borne();
    f.p.down = 1;
    f.run(0.1);
    expect(f.p.winged).toBe(0);
  });

  it('comes down first, in one go, for a move that’s begun from the ground', () => {
    const f = borne();
    f.run(1.5, { jumpHeld: true });
    const high = f.up();
    expect(high).toBeGreaterThan(5);
    f.p.surge = 1;
    // (There being somebody down there to throw it at.)
    const foe = makeBattleSim('border', 5, f.stats).units.find((u) => u.team === 1)!;
    Object.assign(foe, { x: f.p.x, z: f.p.z - 6, state: 'windup', timer: 999 });
    f.sim.units.push(foe);
    f.run(1 / 60, { jumpHeld: false, special: true });
    expect([f.sim.cut, !!f.sim.due]).toEqual([null, true]);
    let last = f.p.y;
    let most = 0;
    let frames = 0;
    while (!f.sim.cut && frames++ < 60) {
      f.run(1 / 60);
      most = Math.max(most, last - f.p.y);
      last = f.p.y;
    }
    expect(frames).toBeLessThan(35);
    // (Never further in a frame than it's falling.)
    expect(most).toBeLessThan(high * 0.3);
    expect([f.up() < 0.01, f.sim.cut!.py === f.p.y, f.p.onGround, f.p.surge]).toEqual([true, true, true, 0]);
  });
});
