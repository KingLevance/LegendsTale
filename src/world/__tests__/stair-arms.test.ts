import { describe, expect, it } from '@jest/globals';
import { STAFFS } from '../../engine/content';
import { battleStats } from '../../engine/game';
import type { Loadout, StaffId } from '../../engine/types';
import { tiersAt } from '../arena';
import { cutDef } from '../cutaway';
import { makeInput } from '../input';
import { onBlade, type Rig, SCYTHE, shadeAt, shadeLasts } from '../shadeway';
import { dig, makeBattleSim, step } from '../sim';
import { climbed, climbOn, cooled, SHADE_REACH, STEP_LASTS } from '../stairblows';
import { brokenAt, type Climb, climberAt, footAt, heightOf, linedAt, MS, ringOf, ringsUp, type Step, stepAt, STEPS, stepsLit, sunkAt, thudAt, TOP } from '../stairfall';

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

describe('the ten steps of Mind the Step', () => {
  const w: Climb = { x: 3, y: 1, z: -4, nx: 0.6, nz: 0.8, far: 11.75, gy: 1.5, bow: 2.2 };
  const at = (): Step => ({ x: 0, y: 0, z: 0, lit: 0, gone: 0, slid: 0 });

  it('are each a taller stride than the last, and are trodden on in turn', () => {
    for (let i = 1; i < STEPS; i++) expect(footAt(i)).toBeGreaterThan(footAt(i - 1));
    for (let i = 2; i < STEPS; i++) expect(heightOf(i) - heightOf(i - 1)).toBeGreaterThan(heightOf(i - 1) - heightOf(i - 2));
    expect(heightOf(STEPS - 1)).toBeCloseTo(TOP, 5);
    const [step1, foot] = [at(), at()];
    for (let i = 0; i < STEPS; i++) {
      climberAt(w, footAt(i) + 1e-4, foot);
      stepAt(w, i, footAt(i) + 1e-4, step1);
      expect(Math.hypot(foot.x - step1.x, foot.y - step1.y, foot.z - step1.z)).toBeLessThan(0.02);
    }
  });

  it('take whoever’s on them up and over and down without a jump, and through all ten, the top one first', () => {
    const [a, b] = [at(), at()];
    climberAt(w, MS.first - 0.34, a);
    expect([a.x, a.y, a.z]).toEqual([w.x, w.y, w.z]);
    for (let t = MS.first - 0.34; t < MS.land; t += 1 / 60) {
      climberAt(w, t, b);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(0.75);
      Object.assign(a, b);
    }
    for (let i = 0; i < STEPS; i++) {
      climberAt(w, brokenAt(i), b);
      expect(b.y).toBeCloseTo(w.gy + linedAt(i), 3);
      if (i) expect(brokenAt(i)).toBeLessThan(brokenAt(i - 1));
    }
    climberAt(w, MS.land, b);
    expect(b.y).toBeCloseTo(w.gy, 5);
  });

  it('go into the blade one at a time, and out of it one at a time on the way back up', () => {
    let was = 0;
    for (let t = 0; t < MS.land; t += 1 / 120) {
      const n = stepsLit(t);
      expect(n - was === 0 || n - was === 1).toBe(true);
      was = n;
    }
    expect(was).toBe(STEPS);
    for (let t = MS.land; t <= MS.stub; t += 1 / 60) {
      const n = stepsLit(t);
      expect(was - n === 0 || was - n === 1).toBe(true);
      was = n;
    }
    expect(stepsLit(MS.stub)).toBe(0);
    expect(ringsUp(MS.walk)).toBe(0);
    expect(ringsUp(MS.stub)).toBeCloseTo(STEPS, 5);
    expect(cutDef('mindthestep')!.dur).toBe(MS.end);
  });

  it('are in the ground after: ten rings, down one after another, the middle ten times', () => {
    expect([ringOf(10.6, 10.5), ringOf(10.4, 10.5), ringOf(5.2, 10.5), ringOf(0, 10.5)]).toEqual([-1, 0, 5, 9]);
    for (let j = 0; j < STEPS; j++) {
      expect(sunkAt(j, MS.land)).toBe(0);
      expect(sunkAt(j, MS.sunk)).toBeCloseTo(j + 1, 5);
      expect(thudAt(j)).toBeLessThan(MS.sunk);
    }
  });

  it('go down as far as the ground will let them, and never up', () => {
    const sim = makeBattleSim('border', 5, statsOf('tenthstep'));
    const { player: p, arena } = sim;
    // (Not in the camp: there, they're only drawn.)
    expect(tiersAt(arena, p.x, p.z, 10.5).deep).toBe(0);
    const pit = tiersAt(arena, 6, 40, 10.5);
    expect(pit.deep).toBeGreaterThan(1);
    expect(Math.hypot(pit.x - 6, pit.z - 40)).toBeLessThan(6);
    const was = arena.heightAt(pit.x, pit.z);
    const rim = arena.heightAt(pit.x + pit.r * 1.3, pit.z);
    expect(dig(sim, pit.x, pit.z, pit.r, { deep: pit.deep, cap: 5.5, tiers: true, way: 0 })).toBe(true);
    expect(was - arena.heightAt(pit.x, pit.z)).toBeCloseTo(pit.deep, 0);
    expect(arena.heightAt(pit.x + pit.r * 1.3, pit.z)).toBe(rim);
    expect(arena.dug?.at(-1)).toMatchObject({ tiers: true });
  });
});
