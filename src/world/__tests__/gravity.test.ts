/* Gravity: what the great ones do about somebody who won't come down. */
import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { CLOSES, TOO_LONG, WEIGHED } from '../gravity';
import { type Input, makeInput } from '../input';
import { makeBattleSim, spawnUnit, step } from '../sim';

const { hero } = newGame(1, 'Aria', 'fire');
const stats = { ...battleStats(hero), maxHp: 5000 };
/** Up on the wing over an empty field, with somebody great down there (or not) who's got nothing else to do. */
function flying(boss = true) {
  const sim = makeBattleSim('border', 5, stats);
  sim.units = [];
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  p.travel = null;
  Object.assign(p, { x: 0, z: 20, y: sim.arena.heightAt(0, 20), hp: 5000 });
  const l: Loadout = { staff: 'demonblade', outfit: 'wizard', spells: ['windborne'] };
  const i = makeInput();
  const u = boss ? spawnUnit(sim, 1, 'boss', 0, 0, 3) : null;
  const run = (secs: number, set: Partial<Input> = {}, each?: () => void) => {
    Object.assign(i, set);
    for (let n = Math.round(secs * 60); n > 0; n--) {
      p.souls = 100;
      if (u) Object.assign(u, { x: p.x, z: p.z - 12, hp: u.maxHp });
      step(sim, i, stats, l, 1 / 60);
      each?.();
    }
  };
  const tap = () => {
    run(0.06, { jump: true, jumpHeld: true });
    run(0.02, { jumpHeld: false });
  };
  const rise = () => {
    tap();
    run(0.2);
    tap();
    run(0.2);
  };
  return { sim, p, u, run, tap, rise };
}

describe('Gravity', () => {
  it('leaves you alone up there for a while, and then brings you down and keeps you there', () => {
    const { sim, p, run, rise } = flying();
    rise();
    run(TOO_LONG - 0.8);
    expect([p.wings?.open, sim.battle!.gravity!.stage]).toEqual([true, 'watch']);
    run(0.8);
    expect(sim.battle!.gravity!.stage).toBe('close');
    run(CLOSES + 1);
    expect([p.onGround, p.wings]).toEqual([true, null]);
    expect(p.weighed).toBeGreaterThan(WEIGHED - 1.6);
    const hp = p.hp;
    expect(hp).toBeLessThan(5000);
    // (You can still jump, hardly: just over a ring on the ground, and nothing more.)
    let top = 0;
    let clear = 0;
    const high = () => {
      const h = p.y - sim.arena.heightAt(p.x, p.z);
      top = Math.max(top, h);
      if (h > 0.55) clear += 1 / 60;
    };
    run(0.06, { jump: true, jumpHeld: true }, high);
    run(0.15, { jumpHeld: false }, high);
    expect(p.onGround).toBe(false);
    run(0.06, { jump: true, jumpHeld: true }, high);
    run(0.6, { jumpHeld: false }, high);
    expect(p.wings).toBeNull();
    expect([top > 0.6, top < 0.9, clear > 0.18, clear < 0.35]).toEqual([true, true, true, true]);
    // (Nor does the wind lift you.)
    run(1, { spells: [true, false, false] });
    expect(p.winged ?? 0).toBe(0);
    // And when it's off you, up you go.
    run(WEIGHED, { spells: [false, false, false] });
    rise();
    expect(p.wings?.open).toBe(true);
  });

  it('can be got out of: on the ground already, or in the middle of a dash', () => {
    const a = flying();
    a.rise();
    a.run(TOO_LONG);
    expect(a.sim.battle!.gravity!.stage).toBe('close');
    a.p.wings = null;
    a.p.y = a.sim.arena.heightAt(a.p.x, a.p.z);
    a.run(CLOSES + 0.2);
    expect([a.p.weighed, a.sim.battle!.gravity!.stage]).toEqual([0, 'watch']);

    const b = flying();
    b.rise();
    b.run(TOO_LONG);
    const g = b.sim.battle!.gravity!;
    b.run(CLOSES - g.t - 0.05);
    b.run(1 / 60, { blink: true });
    b.run(0.3);
    expect([b.p.weighed, g.stage]).toEqual([0, 'watch']);
  });

  it('comes to nothing if they’re knocked senseless first, and nobody but the great ones can do it', () => {
    const a = flying();
    a.rise();
    a.run(TOO_LONG);
    a.u!.stun = 1;
    a.run(CLOSES);
    expect([a.p.weighed, a.p.wings?.open]).toEqual([0, true]);
    const b = flying(false);
    b.rise();
    b.run(TOO_LONG + CLOSES + 1);
    expect([b.p.weighed, b.p.wings?.open]).toEqual([0, true]);
  });
});
