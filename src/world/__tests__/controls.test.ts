/* How it handles: the stick turning the camera, locking on and off and along, and the dash. */
import { describe, expect, it } from '@jest/globals';
import { newGame } from '../../engine/game';
import { WorldRuntime } from '../runtime';
import { lockedUnit, setLock, type Unit } from '../sim';

const D = 1 / 60;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** You in the open, with foes who only stand there, where they're put (x to the right, z ahead). */
function field(...foes: [number, number][]) {
  const r = new WorldRuntime({ kind: 'battle', contract: 'border', seed: 5 }, newGame(1, 'Aria', 'fire'), () => {}, () => {});
  const { sim } = r;
  sim.gate = null;
  sim.witness = null;
  // (However it was you came: there's no telling which way it'll be.)
  sim.cut = null;
  r.input.camYaw = 0;
  const p = sim.player;
  Object.assign(p, { travel: null, onGround: true, vy: 0, hp: 1e6 });
  p.y = sim.arena.heightAt(p.x, p.z);
  const at = foes.map(([x, z]) => {
    const u = sim.units.find((q) => q.team === 1 && q.def.kind === 'soldier' && q.state !== 'dead')!;
    sim.units.splice(sim.units.indexOf(u), 1);
    return Object.assign(u, { x: p.x + x, z: p.z - z, state: 'windup', timer: 999, hp: 1e6, maxHp: 1e6, target: null }) as Unit;
  });
  sim.units = at;
  const go = (t: number, each?: (t: number) => void) => {
    for (let i = 0; i < Math.round(t / D); i++) {
      each?.(i * D);
      p.safe = Math.max(p.safe, 0.1);
      r.frame(D);
    }
  };
  /** How far round a foe is from the middle of the view. */
  const off = (u: Unit) => Math.abs(wrap(Math.atan2(-(u.x - p.x), -(u.z - p.z)) - r.input.camYaw));
  return { r, sim, p, foes: at, go, off };
}

describe('turning', () => {
  it('pushing the stick to one side brings the camera round that way, and straight ahead leaves it be', () => {
    const f = field();
    f.r.input.moveY = 1;
    f.go(1);
    expect(Math.abs(f.r.input.camYaw)).toBeLessThan(0.01);
    f.r.input.moveX = 0.7;
    f.r.input.moveY = 0.7;
    f.go(1);
    expect(f.r.input.camYaw).toBeLessThan(-0.4);
    expect(f.r.input.camYaw).toBeGreaterThan(-1.5);
  });

  it('gives your drag in full, over a few frames, and leaves the camera to you while you turn it', () => {
    const f = field();
    f.r.input.lookYaw = 0.6;
    f.r.input.lookAge = 0;
    f.go(D);
    expect(f.r.input.camYaw).toBeGreaterThan(0.1);
    expect(f.r.input.camYaw).toBeLessThan(0.5);
    f.r.input.moveX = 1;
    f.go(0.3);
    expect(f.r.input.camYaw).toBeCloseTo(0.6, 2);
  });

  it('comes up to speed quickly, and pulls up quickly', () => {
    const f = field();
    f.r.input.moveY = 1;
    f.go(D);
    const first = Math.hypot(f.p.vx, f.p.vz);
    f.go(0.25);
    const full = Math.hypot(f.p.vx, f.p.vz);
    expect(first).toBeGreaterThan(0.5);
    expect(first).toBeLessThan(full * 0.5);
    f.r.input.moveY = 0;
    f.go(0.2);
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeLessThan(full * 0.05);
  });
});

describe('locking on', () => {
  it('the button locks on, and lets go', () => {
    const f = field([0, 12], [3, 12]);
    expect(f.r.toggleLock()).toBe(true);
    expect(f.sim.lock).toBe(f.foes[0].uid);
    f.r.toggleLock();
    expect(f.sim.lock).toBeNull();
  });

  it('takes the near one over one far off dead ahead', () => {
    const f = field([0, 40], [2, 8]);
    f.r.toggleLock();
    expect(f.sim.lock).toBe(f.foes[1].uid);
  });

  it('a tap on nothing keeps the lock', () => {
    const f = field([0, 12]);
    f.r.toggleLock();
    expect(f.r.tap(0.02, 0.98)).toBeNull();
    expect(f.sim.lock).toBe(f.foes[0].uid);
  });

  it('a flick passes it to the next foe that way, and nowhere if there is none', () => {
    const f = field([0, 10], [4, 10], [-4, 10]);
    setLock(f.sim, f.foes[0].uid);
    expect(f.r.switchLock(1)).toBe(true);
    expect(f.sim.lock).toBe(f.foes[1].uid);
    expect(f.r.switchLock(1)).toBe(false);
    f.r.switchLock(-1);
    f.r.switchLock(-1);
    expect(f.sim.lock).toBe(f.foes[2].uid);
  });

  it('a flick goes to somebody you can see over somebody behind you, and about as far off', () => {
    const f = field([0, 10], [6, 10], [0.4, 5], [0.4, 24], [2.5, 38], [10, -3]);
    setLock(f.sim, f.foes[0].uid);
    f.r.switchLock(1);
    expect(f.sim.lock).toBe(f.foes[1].uid);
  });

  it('without a lock, what you’re aiming at stays put with two of them side by side', () => {
    const f = field([-1, 10], [1, 10]);
    const seen: number[] = [];
    for (let n = 0; n < 120; n++) {
      f.r.input.camYaw = 0.02 * Math.sin(n * 0.7);
      f.go(D);
      if (f.r.aim && seen[seen.length - 1] !== f.r.aim.uid) seen.push(f.r.aim.uid);
    }
    expect(seen).toHaveLength(1);
    // Turned to the other on purpose, it goes.
    const other = f.foes.find((o) => o.uid !== seen[0])!;
    f.r.input.camYaw = Math.atan2(-(other.x - f.p.x), -(other.z - f.p.z));
    f.go(D);
    expect(f.r.aim).toBe(other);
  });

  it('the view sets off after the new one at once', () => {
    const f = field([0, 10], [8, 10]);
    f.r.toggleLock();
    f.go(0.5);
    f.r.switchLock(1);
    const was = f.off(f.foes[1]);
    f.go(0.25);
    expect(f.off(f.foes[1])).toBeLessThan(was * 0.5);
  });

  it('keeps the foe in the middle of the view while you run round it, face to it, and gives way to your finger', () => {
    const f = field([0, 9]);
    f.r.toggleLock();
    f.r.input.moveX = 1;
    let worst = 0;
    let turned = 0;
    f.go(2.5, (t) => {
      if (t > 0.6) worst = Math.max(worst, f.off(f.foes[0]));
      if (t > 0.6) turned = Math.max(turned, Math.abs(wrap(Math.atan2(f.foes[0].x - f.p.x, f.foes[0].z - f.p.z) - f.p.yaw)));
    });
    expect(lockedUnit(f.sim)).toBe(f.foes[0]);
    expect(worst).toBeLessThan(0.3);
    expect(turned).toBeLessThan(0.1);
    f.r.input.moveX = 0;
    f.r.input.lookYaw = 1;
    f.r.input.lookAge = 0;
    f.go(0.2);
    expect(f.off(f.foes[0])).toBeGreaterThan(0.6);
    f.go(1.4);
    expect(f.off(f.foes[0])).toBeLessThan(0.2);
  });
});

describe('the dash', () => {
  it('is smooth: no frame of it a jump, and out of it at a run', () => {
    const f = field();
    const z0 = f.p.z;
    f.r.input.moveY = 1;
    f.r.input.blink = true;
    let last = z0;
    let most = 0;
    f.go(0.26, () => {
      most = Math.max(most, last - f.p.z);
      last = f.p.z;
    });
    expect(most).toBeLessThan(1.3);
    expect(z0 - f.p.z).toBeGreaterThan(7.5);
    expect(Math.hypot(f.p.vx, f.p.vz)).toBeGreaterThan(4);
  });

  it('goes the way you were steering when your thumb leaves the stick for the button', () => {
    const f = field();
    f.r.input.moveX = 1;
    f.go(0.3);
    f.r.input.moveX = 0;
    f.go(0.2);
    const { x, z } = f.p;
    f.r.input.blink = true;
    f.go(0.3);
    expect(f.p.x - x).toBeGreaterThan(7);
    expect(Math.abs(f.p.z - z)).toBeLessThan(3);
  });

  it('a flick goes the way it was flicked', () => {
    const f = field();
    const x = f.p.x;
    Object.assign(f.r.input, { blink: true, blinkX: -40, blinkY: 0 });
    f.go(0.3);
    expect(f.p.x - x).toBeLessThan(-7);
  });

  it('asked for a moment too soon, it goes when it can', () => {
    const f = field();
    f.p.blinkCd = 0.15;
    f.r.input.blink = true;
    f.go(0.1);
    expect(f.p.dash).toBeNull();
    f.go(0.1);
    expect(f.p.dash).not.toBeNull();
  });

  it('a higher rank has several in a row, one at a time, and they come back one at a time', () => {
    const f = field();
    Object.assign(f.r['stats'], { dashes: 3, dashBack: 1.4 });
    let n = 0;
    let was = 0;
    const press = (t: number) => f.go(t, () => {
      f.r.input.blink = true;
      if (f.p.blinkCd > was) n++;
      was = f.p.blinkCd;
    });
    press(1);
    expect(n).toBe(3);
    expect(f.r.hud().dashes).toEqual([0, 3]);
    expect(f.r.hud().blinkCd).toBeGreaterThan(0);
    f.r.input.blink = false;
    f.go(0.9);
    expect(f.r.hud().dashes).toEqual([1, 3]);
    expect(f.r.hud().blinkCd).toBe(0);
    f.go(4);
    expect(f.r.hud().dashes).toEqual([3, 3]);
  });
});
