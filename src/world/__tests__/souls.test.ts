import { describe, expect, it } from '@jest/globals';
import { battleStats, newGame } from '../../engine/game';
import type { Loadout, SpellId, StaffId } from '../../engine/types';
import { type Input, makeInput } from '../input';
import { makeBattleSim, step, type Unit } from '../sim';
import { SOULS_START, SOULS_TAKEN, WINGS_BURN, WINGS_LEAVE } from '../soulblade';

const stats = battleStats(newGame(1, 'Aria', 'fire').hero);
const FPS = 60;

function field(staff: StaffId = 'demonblade', foes = 0, spell: SpellId = 'firebolt') {
  const sim = makeBattleSim('border', 5, stats);
  sim.units = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, foes);
  sim.arena.obstacles.length = 0;
  Object.assign(sim.player, { x: 0, z: 20, y: sim.arena.heightAt(0, 20), yaw: Math.PI });
  // (Rooted, and not to be killed: there to be struck.)
  const still = () => sim.units.forEach((u: Unit, i) => Object.assign(u, { x: (i - (foes - 1) / 2) * 0.8, z: 18, y: sim.arena.heightAt(0, 18), hp: 1e6, maxHp: 1e6, state: 'windup', timer: 999, air: 0, vy: 0 }));
  still();
  const l: Loadout = { staff, outfit: 'wizard', spells: [spell, 'frostnova', 'spark'] };
  const i = makeInput();
  const run = (secs: number, set: Partial<Input> = {}, each?: () => void) => {
    Object.assign(i, set);
    for (let n = Math.round(secs * FPS); n > 0; n--) {
      step(sim, i, stats, l, 1 / FPS);
      each?.();
    }
  };
  const tap = () => {
    run(0.06, { jump: true, jumpHeld: true });
    run(0.02, { jumpHeld: false });
  };
  const up = () => {
    tap();
    run(0.2);
    tap();
    run(0.3);
  };
  return { sim, p: sim.player, i, run, tap, up, still };
}

describe('the souls in the Demon Sword', () => {
  it('are burned by its wings, and only while they’re open', () => {
    const f = field();
    expect(f.p.souls).toBe(SOULS_START);
    f.run(2);
    expect(f.p.souls).toBe(SOULS_START);
    f.up();
    const [was, hp] = [f.p.souls, f.p.hp];
    f.run(1);
    expect(was - f.p.souls).toBeCloseTo(WINGS_BURN, 0);
    expect(f.p.hp).toBe(hp);
    expect(f.p.bled).toBe(false);
  });

  it('run out, and then the wings take your health; not the last of it, but they drop you and won’t open again', () => {
    const f = field();
    f.p.souls = 5;
    f.up();
    f.run(2);
    expect(f.p.souls).toBe(0);
    expect(f.p.bled).toBe(true);
    expect(f.p.hp).toBeLessThan(stats.maxHp * 0.95);
    f.run(25);
    expect(f.p.hp).toBeGreaterThan(0);
    expect(f.p.hp).toBeLessThanOrEqual(stats.maxHp * WINGS_LEAVE + 1);
    expect(f.p.down).toBe(0);
    expect(f.p.onGround).toBe(true);
    // Hammering at the button doesn't get you up there.
    let most = 0;
    for (let n = 0; n < 12; n++) {
      f.tap();
      f.run(0.1, {}, () => (most = Math.max(most, f.p.y - f.sim.arena.heightAt(f.p.x, f.p.z))));
      expect(f.p.wings?.open).not.toBe(true);
    }
    expect(most).toBeLessThan(4);
    // Fed, they open.
    f.p.souls = 30;
    f.run(1);
    f.up();
    expect(f.p.wings?.open).toBe(true);
  });

  it('can’t be spared by opening and shutting them', () => {
    const f = field();
    f.p.souls = 100;
    f.up();
    const was = f.p.souls;
    let secs = 0;
    while (secs < 4) {
      f.tap();
      f.run(0.1);
      secs += 0.18;
    }
    expect(was - f.p.souls).toBeGreaterThan(WINGS_BURN * 4 * 0.6);
  });

  it('come of blows that land, more for a heavy one; and none that don’t', () => {
    const f = field('demonblade', 2);
    f.p.souls = 0;
    f.run(0.4, { cast: true }, f.still);
    f.run(0.6, { cast: false }, f.still);
    const light = f.p.souls;
    expect(light).toBeGreaterThan(0);
    f.p.souls = 0;
    f.p.mana = 1e6;
    f.run(1.6, { heavy: true }, f.still);
    f.run(1, { heavy: false }, f.still);
    expect(f.p.souls).toBeGreaterThan(light);
    const g = field();
    g.p.souls = 0;
    g.run(2, { cast: true });
    expect(g.p.souls).toBe(0);
  });

  it('go with the slices it hurls, and with the last of them there are no more to hurl', () => {
    const f = field('demonblade', 2);
    Object.assign(f.p, { souls: 50, slices: 5 });
    f.run(0.3, { cast: true }, f.still);
    f.run(0.5, { cast: false }, f.still);
    expect(f.p.slices).toBeLessThan(5);
    expect(f.p.souls).toBe(50 - 3 * (5 - f.p.slices));
    f.p.souls = 1;
    f.run(0.5, { cast: true }, f.still);
    expect(f.p.slices).toBe(0);
  });

  it.each(['riftrend', 'heavenbreak'] as SpellId[])('are taken by %s', (spell) => {
    const f = field('demonblade', 3, spell);
    Object.assign(f.p, { souls: 0, mana: 1e6 });
    f.i.spells[0] = true;
    f.run(1 / FPS);
    f.i.spells[0] = false;
    expect(f.sim.cut?.id).toBe(spell);
    const n = f.sim.cut!.victims.length;
    for (let k = 0; k < 2400 && f.sim.cut; k++) f.run(1 / FPS);
    expect(f.p.souls).toBe(Math.min(100, SOULS_TAKEN * n));
  });

  it('are no part of any other sword, nor of the wind’s wings', () => {
    const f = field('manasword', 2);
    f.p.souls = 40;
    f.run(1, { cast: true }, f.still);
    expect(f.p.souls).toBe(40);
    const g = field();
    g.up();
    g.p.winged = 20;
    const was = g.p.souls;
    g.run(2);
    expect(g.p.wings?.open).toBe(true);
    expect(g.p.souls).toBe(was);
  });
});
