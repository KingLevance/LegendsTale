import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { onBlade, type Rig, SCYTHE, shadeAt, shadeLasts } from '../shadeway';
import { makeBattleSim, step } from '../sim';
import { climbed, climbOn, cooled, SHADE_REACH, STEP_LASTS } from '../stairblows';
import { COURSE, COURSES, goneAt, highAt, landAt, LW, overAt, REACH, spine, STEPS, struckAt, TOP } from '../stairfall';

const withStaff = (staff: StaffId): Loadout => ({ staff, outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] });
const statsOf = (staff: StaffId) => battleStats({ level: 1, loadout: withStaff(staff) });

/** Foes standing still that far off, straight ahead; and the attack held down. */
function duel(staff: StaffId, dists: number[]) {
  const sim = makeBattleSim('border', 5, statsOf(staff));
  const foes = sim.units.filter((u) => u.team === 1).slice(0, dists.length);
  sim.units = foes;
  sim.arena.obstacles.length = 0;
  foes.forEach((foe, i) => {
    Object.assign(foe, { x: sim.player.x, z: sim.player.z - dists[i], state: 'windup', timer: 999, hp: 1e5, maxHp: 1e5 });
    foe.y = sim.arena.heightAt(foe.x, foe.z);
  });
  const input = makeInput();
  const seen: string[] = [];
  const go = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds * 30; i++) {
      step(sim, input, statsOf(staff), withStaff(staff), 1 / 30);
      for (const a of sim.acts ?? []) if (a.c.t < 0.05) seen.push(a.id);
      each?.();
    }
  };
  return { sim, foes, input, go, seen };
}

describe('what’s won on the King’s Stair', () => {
  it('is the best there is of its kind, and is never sold', () => {
    for (const id of ['tenthstep', 'longshadow'] as const) {
      const w = STAFFS[id];
      expect(w).toMatchObject({ price: 0, from: 'stair', rank: 4 });
      for (const o of Object.values(STAFFS)) if (o.kind === w.kind && o !== w) expect(w.power / w.rate).toBeGreaterThan(o.power / o.rate);
    }
    for (const o of Object.values(STAFFS)) expect(STAFFS.longshadow.power).toBeGreaterThanOrEqual(o.power);
  });
});

describe('the Tenth Step', () => {
  it('climbs a step for each blow that lands, three for a heavy one, and the tenth starts it again', () => {
    const c = cooled(undefined, 0);
    for (let i = 1; i < STEPS; i++) {
      expect(climbOn(c, 'arm.spear0')).toBe(false);
      expect(c.n).toBe(i);
    }
    expect(climbed(c)).toBeGreaterThan(1.2);
    expect(climbOn(c, 'dash.spear')).toBe(true);
    expect(c.n).toBe(0);
    expect(climbOn(c, 'heavy.spear')).toBe(false);
    expect(c.n).toBe(3);
    // (Nothing else counts: not a spell, nor the echo itself.)
    climbOn(c, 'echo.tenth');
    climbOn(c, 'firebolt.hit');
    expect(c.n).toBe(3);
    cooled(c, STEP_LASTS + 0.1);
    expect(c.n).toBe(0);
  });

  it('sends an echo of you through the whole line of them on the tenth', () => {
    const { sim, foes, input, go, seen } = duel('tenthstep', [3.5, 11]);
    input.cast = true;
    let most = 0;
    go(7, () => (most = Math.max(most, sim.player.steps?.n ?? 0)));
    expect(most).toBe(STEPS - 1);
    expect(seen).toContain('echo.tenth');
    // (Too far off for the glaive: nothing but the echo got to them.)
    expect(1e5 - foes[1].hp).toBeGreaterThan(statsOf('tenthstep').power * 2);
  });

  it('forgets the steps when it’s put away', () => {
    const { sim, input, go } = duel('tenthstep', [3.5]);
    input.cast = true;
    go(1.5);
    expect(sim.player.steps!.n).toBeGreaterThan(0);
    step(sim, makeInput(), statsOf('skypiercer'), withStaff('skypiercer'), 1 / 30);
    expect(sim.player.steps).toBeUndefined();
  });
});

describe('the Long Shadow', () => {
  it('cuts what the scythe can’t reach, a moment after it', () => {
    const far = SHADE_REACH - 0.5;
    const { sim, foes, input, go, seen } = duel('longshadow', [far]);
    // (Held where they stand, so that it's only the shadow that gets there.)
    const { x, z } = sim.player;
    input.cast = true;
    go(1.2, () => Object.assign(sim.player, { x, z, lunge: 0 }));
    expect(seen).toContain('shade.arm0');
    expect(foes[0].hp).toBeLessThan(1e5);
    const same = duel('reaper', [far]);
    const at = { x: same.sim.player.x, z: same.sim.player.z };
    same.input.cast = true;
    same.go(1.2, () => Object.assign(same.sim.player, { ...at, lunge: 0 }));
    expect(same.foes[0].hp).toBe(1e5);
  });

  it('is longer the longer the heavy blow’s held', () => {
    const lost = (hold: number) => {
      const { sim, foes, input, go } = duel('longshadow', [14]);
      const { x, z } = sim.player;
      const stay = () => Object.assign(sim.player, { x, z, lunge: 0 });
      input.heavy = true;
      go(hold, stay);
      input.heavy = false;
      go(1.4, stay);
      return 1e5 - foes[0].hp;
    };
    expect(lost(0.1)).toBe(0);
    expect(lost(1.3)).toBeGreaterThan(0);
  });

  it('has a shadow that never jumps, whatever it’s doing', () => {
    const a: Rig = { x: 0, y: 0, a: 0, side: 1, lean: 0, look: 0, drop: 0, eyes: 0 };
    const b: Rig = { ...a };
    for (const which of [0, 1, 2, 3, 4]) {
      shadeAt(which, 0, a);
      for (let t = 1 / 60; t < shadeLasts(which); t += 1 / 60) {
        shadeAt(which, t, b);
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.09);
        expect(Math.abs(b.a - a.a)).toBeLessThan(0.75);
        Object.assign(a, b);
      }
    }
    // (And the way along its blade starts at the shaft.)
    const [x, y] = onBlade({ ...a, x: 0, y: 0, a: 0, side: 1 }, 0);
    expect(Math.hypot(x, y - SCYTHE.up)).toBeLessThan(0.08);
  });
});

describe('the tower of The Long Way Down', () => {
  const u = new Float32Array(COURSES + 1);
  const h = new Float32Array(COURSES + 1);

  it('goes up a course at a time, each quicker than the last, and them with it', () => {
    for (let i = 2; i < COURSES; i++) expect(struckAt(i) - struckAt(i - 1)).toBeLessThan(struckAt(i - 1) - struckAt(i - 2));
    for (let i = 0; i < COURSES; i++) expect(highAt(struckAt(i))).toBeCloseTo(COURSE * i, 1);
    expect(highAt(LW.top)).toBeCloseTo(TOP, 5);
    let was = 0;
    for (let t = LW.first; t < LW.top; t += 1 / 60) {
      expect(Math.abs(highAt(t) - was)).toBeLessThan(0.8);
      was = highAt(t);
    }
  });

  it('stands till it’s cut, goes over quicker and quicker, and is down from the foot of it to the top', () => {
    spine(LW.cut, u, h);
    expect(h[COURSES]).toBeCloseTo(TOP, 3);
    expect(u[COURSES]).toBeCloseTo(0, 3);
    let fell = 0;
    for (let t = LW.lean; t < landAt(COURSES - 1); t += 1 / 60) {
      spine(t, u, h);
      expect(h[COURSES]).toBeLessThanOrEqual(TOP + 0.6);
      expect(overAt(1, t)).toBeGreaterThanOrEqual(overAt(COURSES - 1, t));
      fell = Math.max(fell, overAt(1, t));
    }
    expect(fell).toBeCloseTo(Math.PI / 2, 5);
    spine(landAt(COURSES - 1), u, h);
    expect(u[COURSES]).toBeCloseTo(REACH, 0);
    for (let i = 1; i <= COURSES; i++) expect(h[i]).toBeLessThan(3);
    for (let i = 2; i < COURSES; i++) expect(landAt(i)).toBeGreaterThan(landAt(i - 1));
    // (And all of it's gone before the lens is.)
    expect(goneAt(0) + 0.65).toBeLessThan(LW.end);
    expect(cutDef('longwaydown')!.dur).toBe(LW.end);
  });
});
