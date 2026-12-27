/* Shadow Travel: nothing can touch you, nobody's after you, and what you've stored goes on the next spell of shadow; and
   Nest of Night, that bites. */
import { describe, expect, it } from '@jest/globals';
import { SPELLS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, SpellId, StaffId } from '../../engine/types';
import { type Input, makeInput } from '../input';
import { SHADE_KEEPS, SHADE_MOST, SHADE_PACE, steepedBy } from '../shade';
import { makeBattleSim, step, type Unit } from '../sim';

const DT = 1 / 60;
/** You, with `n` of theirs round you and nobody else about, and these spells. */
function set(n = 4, spells: SpellId[] = ['shadowtravel', 'nightpiercer', 'firebolt'], staff: StaffId = 'wand', hp = 1e5) {
  const loadout: Loadout = { staff, outfit: 'wizard', spells };
  const stats = battleStats({ level: 20, loadout });
  const sim = makeBattleSim('border', 5, stats);
  sim.arena.obstacles.length = 0;
  const p = sim.player;
  Object.assign(p, { travel: null, x: 0, z: 20, y: sim.arena.heightAt(0, 20), onGround: true, mana: stats.maxMana });
  const foes = sim.units.filter((u) => u.team === 1 && u.def.kind === 'soldier').slice(0, n);
  sim.units = foes;
  foes.forEach((u, i) => {
    const a = (i / Math.max(1, n)) * Math.PI * 2;
    Object.assign(u, { x: p.x + Math.sin(a) * 4, z: p.z + Math.cos(a) * 4, state: 'move', timer: 0, hp, maxHp: hp, target: 'player', stun: 0, perch: undefined });
    u.y = sim.arena.heightAt(u.x, u.z);
  });
  const i = makeInput();
  const run = (sec: number, was: Partial<Input> = {}, each?: () => void) => {
    Object.assign(i, was);
    for (let k = Math.round(sec / DT); k > 0; k--) {
      p.mana = stats.maxMana;
      step(sim, i, stats, loadout, DT);
      each?.();
    }
  };
  const cast = (slot: number) => {
    i.spells[slot] = true;
    run(DT);
    i.spells[slot] = false;
  };
  return { sim, p, foes, run, cast, stats };
}
const lost = (foes: Unit[]) => foes.reduce((n, u) => n + u.maxHp - u.hp, 0);

describe('Shadow Travel', () => {
  it('can’t be touched or gone after, goes faster than you run, and brings you up again by itself', () => {
    const f = set(6);
    f.run(1.5);
    expect(f.foes.some((u) => u.target === 'player')).toBe(true);
    f.p.hp = f.stats.maxHp;
    f.cast(0);
    expect(f.p.shade).toBeTruthy();
    f.run(1);
    let after = 0;
    f.run(4, {}, () => (after += f.foes.filter((u) => u.target === 'player').length));
    expect([after, f.p.hp]).toEqual([0, f.stats.maxHp]);
    f.run(1, { moveY: 1 });
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(f.stats.speed * SHADE_PACE * 0.95);
    f.run(SHADE_MOST - 7.2, { moveY: 0 });
    expect(f.p.shade).toBeTruthy();
    f.run(1.6);
    expect(f.p.shade).toBeNull();
    expect(f.p.steeped!.more).toBeCloseTo(1);
    expect(f.p.spellCd[0]).toBeGreaterThan(20);
    f.run(SHADE_KEEPS + 0.2);
    expect(f.p.steeped).toBeNull();
  });

  it('makes a spell of shadow a tenth stronger for each whole second of it, once, and nothing else', () => {
    expect([0.9, 1, 7.5, 20, 40].map(steepedBy).map((x) => Math.round(x * 100))).toEqual([0, 10, 70, 100, 100]);
    const worth = (slot: number, wait: number) => {
      const f = set(1);
      f.foes[0].stun = 99;
      f.cast(0);
      f.run(wait);
      f.sim.acts = [];
      f.cast(slot);
      expect(f.p.shade).toBeNull();
      const pow = f.sim.acts!.find((a) => a.id === f.sim.used || a.id === (slot === 1 ? 'nightpiercer' : 'firebolt'))?.c.pow ?? 0;
      return { times: pow / (f.stats.power * SPELLS[slot === 1 ? 'nightpiercer' : 'firebolt'].potency), left: f.p.steeped?.more ?? 0 };
    };
    const dark = worth(1, 5.3);
    expect(dark.times).toBeCloseTo(1.5);
    expect(dark.left).toBe(0);
    // (Something else brings you up as it is, and leaves it for the next.)
    const fire = worth(2, 5.3);
    expect(fire.left).toBeCloseTo(0.5);
    if (fire.times) expect(fire.times).toBeCloseTo(1);
  });

  it('comes up for a blow, a jump or the same button, and not for a button held since before', () => {
    for (const was of [{ cast: true }, { heavy: true }, { jump: true }] as Partial<Input>[]) {
      const f = set(0);
      f.cast(0);
      f.run(1);
      f.run(DT, was);
      expect([was, f.p.shade]).toEqual([was, null]);
    }
    const f = set(0);
    f.run(0.2, { cast: true });
    f.cast(0);
    f.run(1, { cast: true });
    expect(f.p.shade).toBeTruthy();
    f.run(0.1, { cast: false });
    f.cast(0);
    expect(f.p.shade).toBeNull();
    expect(f.p.spellCd[0]).toBeGreaterThan(5);
  });

  it('comes down out of the air into it, and takes the wings with it', () => {
    const f = set(0, ['shadowtravel', 'windborne', 'firebolt']);
    f.cast(1);
    f.run(1);
    expect(f.p.wings?.open).toBe(true);
    f.cast(0);
    f.run(1);
    expect([f.p.onGround, !!f.p.wings, !!f.p.shade]).toEqual([true, false, true]);
  });
});

describe('Nest of Night', () => {
  it('bites everybody near again and again, for about what it says', () => {
    for (const n of [1, 5]) {
      const f = set(n, ['nestofnight', 'spark', 'mend']);
      f.foes.forEach((u) => (u.stun = 99));
      f.cast(0);
      f.run(7.5);
      const pow = f.stats.power * SPELLS.nestofnight.potency;
      const each = lost(f.foes) / n / pow;
      expect(each).toBeGreaterThan(0.6);
      expect(each).toBeLessThan(2.6);
      expect(f.sim.acts?.length ?? 0).toBe(0);
    }
    // (And with nobody there, it comes and goes.)
    const f = set(0, ['nestofnight', 'spark', 'mend']);
    f.cast(0);
    f.run(7.5);
    expect(f.sim.acts?.length ?? 0).toBe(0);
  });
});
