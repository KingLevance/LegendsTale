import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { type Input, makeInput } from '../input';
import { makeBattleSim, makeSchoolSim, type Sim, step } from '../sim';
import { landed } from '../wings';

const { hero } = newGame(1, 'Aria', 'fire');
const plain = battleStats(hero);
const stats = plain;
const seraph = battleStats({ ...hero, loadout: { ...hero.loadout, outfit: 'seraph' } });
const FPS = 60;

/** On a field with nobody on it, the Demon Sword (or whatever else) in hand. */
function field(staff: StaffId = 'demonblade', bare = true, fed = true, stats = plain) {
  const sim = makeBattleSim('border', 5, stats);
  sim.units = [];
  if (bare) sim.arena.obstacles.length = 0;
  Object.assign(sim.player, { x: 0, z: 20, y: sim.arena.heightAt(0, 20) });
  const l: Loadout = { staff, outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] };
  const i = makeInput();
  const run = (secs: number, set: Partial<Input> = {}, each?: () => void) => {
    Object.assign(i, set);
    for (let n = Math.round(secs * FPS); n > 0; n--) {
      if (fed) sim.player.souls = 100; // (Or they'd come down hungry: see souls.test.ts.)
      step(sim, i, stats, l, 1 / FPS);
      each?.();
    }
  };
  const tap = () => {
    run(0.06, { jump: true, jumpHeld: true });
    run(0.02, { jumpHeld: false });
  };
  return { sim, p: sim.player, i, run, tap };
}
const up = (sim: Sim) => sim.player.y - sim.arena.heightAt(sim.player.x, sim.player.z);
/** Up on the wing. */
function flying() {
  const f = field();
  f.tap();
  f.run(0.2);
  f.tap();
  f.run(1);
  return f;
}

describe('a form with wings of its own', () => {
  const rise = (staff: StaffId = 'wand') => {
    const f = field(staff, true, false, seraph);
    f.p.mana = seraph.maxMana;
    f.tap();
    f.run(0.2);
    f.tap();
    f.run(1);
    return f;
  };

  it('flies with anything in its hand, for mana and nothing else', () => {
    for (const staff of ['wand', 'demonblade'] as StaffId[]) {
      const f = rise(staff);
      expect(f.p.wings?.open).toBe(true);
      const [hp, mana] = [f.p.hp, f.p.mana];
      f.run(5);
      expect(f.p.onGround).toBe(false);
      expect(f.p.mana).toBeCloseTo(mana - 0.25 * seraph.maxMana, 0);
      expect(f.p.hp).toBeGreaterThanOrEqual(hp);
    }
  });

  it('comes down when that runs out, and can’t go up again till some of it’s back', () => {
    const f = rise();
    f.p.mana = 1;
    f.run(3);
    expect(f.p.onGround).toBe(true);
    f.p.mana = 2;
    f.tap();
    f.run(0.2);
    f.tap();
    expect(f.p.wings?.open ?? false).toBe(false);
  });

  it('is the only sort that does', () => {
    const f = field('wand', true, false);
    f.tap();
    f.run(0.2);
    f.tap();
    expect(f.p.wings ?? null).toBeNull();
  });
});

describe('the wings', () => {
  it('open on a second jump, and hold you up with nothing held', () => {
    const f = flying();
    expect(f.p.wings?.open).toBe(true);
    const at = up(f.sim);
    f.run(4);
    expect(f.p.onGround).toBe(false);
    expect(Math.abs(up(f.sim) - at)).toBeLessThan(0.5);
  });

  it('open if jump is only kept held, and climb while it is, to a ceiling', () => {
    const f = field();
    f.run(1.2, { jump: true, jumpHeld: true });
    expect(f.p.wings?.open).toBe(true);
    f.run(6);
    expect(up(f.sim)).toBeGreaterThan(17);
    expect(up(f.sim)).toBeLessThan(23);
    f.run(1, { jumpHeld: false });
    expect(f.p.wings?.open).toBe(true);
  });

  it('fold at a tap, and you come down and land', () => {
    const f = flying();
    f.run(1, { jump: true, jumpHeld: true });
    f.run(0.5, { jumpHeld: false });
    f.tap();
    expect(f.p.wings?.open).toBe(false);
    f.run(2);
    expect(f.p.onGround).toBe(true);
    expect(f.p.wings).toBeNull();
  });

  it('are far quicker than running, gather speed, and brake to a hover', () => {
    const f = flying();
    f.run(0.1, { moveY: 1 });
    const early = Math.hypot(f.p.vx, f.p.vz);
    f.run(1.6);
    const s = Math.hypot(f.p.vx, f.p.vz);
    expect(early).toBeLessThan(s * 0.5);
    expect(s).toBeGreaterThan(stats.speed * 1.7);
    f.run(0.25, { moveY: 0 });
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(s * 0.4);
    f.run(3);
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeLessThan(0.3);
  });

  it('keep your speed through a climb, with the stick let go of', () => {
    const f = flying();
    f.run(1.6, { moveY: 1 });
    const s = Math.hypot(f.p.vx, f.p.vz);
    const at = f.p.y;
    f.run(1, { moveY: 0, jump: true, jumpHeld: true });
    expect(f.p.y).toBeGreaterThan(at + 6);
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(s * 0.65);
  });

  it('come round in a curve, never at once', () => {
    const f = flying();
    f.run(1.5, { moveY: 1 });
    Object.assign(f.i, { moveY: 0, moveX: 1 });
    let most = 0;
    let was = Math.atan2(f.p.vx, f.p.vz);
    f.run(1, {}, () => {
      const a = Math.atan2(f.p.vx, f.p.vz);
      most = Math.max(most, Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))) * FPS);
      was = a;
    });
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThan(5.5);
    expect(f.p.vx).toBeGreaterThan(stats.speed * 1.5);
  });

  it('dive the way you look, and the speed of it carries', () => {
    const f = field();
    f.run(4, { jump: true, jumpHeld: true });
    f.run(1.5, { jumpHeld: false, moveY: 1 });
    const [level, high] = [Math.hypot(f.p.vx, f.p.vz), f.p.y];
    f.run(1, { camPitch: 1 });
    expect(f.p.y).toBeLessThan(high - 6);
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(level * 1.15);
    // (And pulls out before it hits the ground.)
    f.run(3);
    expect(f.p.wings?.open).toBe(true);
    expect(up(f.sim)).toBeGreaterThan(0.6);
  });

  it('throw you further and faster with a dash, in a roll', () => {
    const f = flying();
    const z = f.p.z;
    f.run(0.02, { blink: true });
    expect(f.p.wings?.roll).toBeTruthy();
    f.run(0.3);
    expect(z - f.p.z).toBeGreaterThan(12);
    expect(f.p.wings?.open).toBe(true);
    f.run(0.4);
    expect(f.p.wings?.roll).toBeNull();
  });

  it('take you over a house, and set you down off the side of it, never inside', () => {
    const f = field();
    const { arena } = f.sim;
    arena.obstacles.push({ kind: 'house', x: 0, z: 0, r: 5, h: 7, rot: 0, s: 1 } as (typeof arena.obstacles)[0]);
    f.run(2, { jump: true, jumpHeld: true });
    f.run(0.1, { jumpHeld: false, moveY: 1 });
    let over = false;
    f.run(2.5, {}, () => (over ||= Math.hypot(f.p.x, f.p.z) < 2));
    expect(over).toBe(true);
    // Folded right over the middle of it.
    Object.assign(f.p, { x: 0.5, z: 0.5, y: arena.heightAt(0, 0) + 12, vx: 0, vz: 0, vy: 0 });
    f.run(0.1, { moveY: 0 });
    f.tap();
    let leap = 0;
    let [x, z] = [f.p.x, f.p.z];
    f.run(3, {}, () => {
      leap = Math.max(leap, Math.hypot(f.p.x - x, f.p.z - z));
      [x, z] = [f.p.x, f.p.z];
    });
    expect(f.p.onGround).toBe(true);
    expect(Math.hypot(f.p.x, f.p.z)).toBeGreaterThan(5.3);
    expect(leap).toBeLessThan(0.5);
  });

  it('stoop on a foe, strike, and are up again', () => {
    const f = field();
    const all = makeBattleSim('border', 5, stats).units.filter((u) => u.team === 1);
    const foe = all[0];
    Object.assign(foe, { x: 0, z: 8, y: f.sim.arena.heightAt(0, 8), state: 'windup', timer: 999, hp: 9999, maxHp: 9999 });
    f.sim.units = [foe];
    f.run(2, { jump: true, jumpHeld: true });
    f.run(0.2, { jumpHeld: false });
    expect(up(f.sim)).toBeGreaterThan(8);
    f.run(0.02, { cast: true });
    expect(f.p.plunge).toBeGreaterThan(0);
    let low = 99;
    f.run(0.8, { cast: false }, () => (low = Math.min(low, up(f.sim))));
    expect(low).toBeLessThan(0.3);
    expect(foe.hp).toBeLessThan(9999);
    expect(f.p.wings?.open).toBe(true);
    f.run(0.5);
    expect(up(f.sim)).toBeGreaterThan(2);
  });

  it('stay shut for a plain jump: a blow out of it, or a dash, ends on the ground as ever', () => {
    for (const what of ['cast', 'blink'] as const) {
      const f = field();
      const foe = makeBattleSim('border', 5, stats).units.filter((u) => u.team === 1)[0];
      Object.assign(foe, { x: 0, z: 17, y: f.sim.arena.heightAt(0, 17), state: 'windup', timer: 999, hp: 9999, maxHp: 9999 });
      f.sim.units = [foe];
      f.tap();
      f.run(0.2);
      f.run(0.02, { [what]: true });
      f.run(1.5, { cast: false });
      expect([what, f.p.onGround]).toEqual([what, true]);
    }
  });

  it('set you down when a scene is waiting for you', () => {
    const f = flying();
    f.run(2, { jump: true, jumpHeld: true });
    f.run(0.5, { jumpHeld: false });
    let secs = 0;
    while (!landed(f.p) && secs < 5) {
      f.run(1 / FPS);
      secs += 1 / FPS;
    }
    expect(f.p.onGround).toBe(true);
    expect(secs).toBeLessThan(2.5);
  });

  it('are only the Demon Sword’s, and only out of doors', () => {
    const f = field('manasword');
    f.tap();
    f.run(0.2);
    f.tap();
    f.run(1.5);
    expect(f.p.onGround).toBe(true);
    const sim = makeSchoolSim(stats, 'fire');
    const i = makeInput();
    const l: Loadout = { staff: 'demonblade', outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] };
    for (let n = 0; n < 60; n++) {
      Object.assign(i, { jump: n % 20 === 0, jumpHeld: true });
      step(sim, i, stats, l, 1 / FPS);
      expect(sim.player.wings ?? null).toBeNull();
    }
  });
});
