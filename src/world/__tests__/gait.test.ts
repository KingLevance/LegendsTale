import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { footAt, type Gait, GAITS, groundOf, strideOf } from '../gait';
import { LEG_BONES, measure } from '../refit';

const all = Object.entries(GAITS) as [string, Gait][];

/** From the hips down, as the figures are made: bones that run down along their own y. `half`: how far out its hips are. */
function legs(half: number, thigh = 0.4, shin = 0.4) {
  const root = new THREE.Group();
  const bone = (name: string, on: THREE.Object3D, x: number, y: number, z: number) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    on.add(b);
    return b;
  };
  const hips = bone('hips', root, 0, thigh + shin + 0.1, 0);
  for (const [s, side] of [['l', 1], ['r', -1]] as const) {
    const upper = bone(`upperleg${s}`, hips, half * side, 0, 0);
    upper.rotation.x = Math.PI;
    const lower = bone(`lowerleg${s}`, upper, 0, thigh, 0);
    const foot = bone(`foot${s}`, lower, 0, shin, 0);
    foot.rotation.x = -Math.PI / 2;
    bone(`toes${s}`, foot, 0, 0.12, -0.08);
  }
  root.updateMatrixWorld(true);
  return root;
}

describe('a stride made in code', () => {
  it.each(all)('%s: a foot on the ground goes back under him at the speed he’s going, and no other', (_, g) => {
    const pace = (g.behind - g.ahead) / g.duty;
    for (let u = 0; u < g.duty - 0.02; u += 0.02) {
      const [a, up] = footAt(g, u);
      const [b] = footAt(g, u + 0.01);
      expect(up).toBe(0);
      expect((b - a) / 0.01).toBeCloseTo(pace, 6);
    }
    expect(groundOf(g, 1)).toBeCloseTo(Math.abs(pace) / g.time, 6);
  });

  it.each(all)('%s: it’s nowhere twice, and never jumps', (_, g) => {
    let was = footAt(g, 0);
    for (let u = 0.005; u <= 1.0001; u += 0.005) {
      const now = footAt(g, u);
      expect(Math.abs(now[0] - was[0])).toBeLessThan(0.04);
      expect(Math.abs(now[1] - was[1])).toBeLessThan(0.03);
      expect(Math.abs(now[2] - was[2])).toBeLessThan(0.16);
      expect(now[1]).toBeGreaterThanOrEqual(0);
      was = now;
    }
  });

  it('keeps one foot out of the other’s way at a walk, a jog and a run, and nobody wider than his hips', () => {
    for (const half of [0.11, 0.24, 0.4]) {
      const to = measure(legs(half))!;
      for (const name of ['Walking_A', 'Jogging', 'Running_A'] as const) {
        const tracks = Object.fromEntries(strideOf(GAITS[name], to).map((t) => [t.name, t]));
        const body = legs(half);
        const x = (n: string) => new THREE.Vector3().setFromMatrixPosition(body.getObjectByName(n)!.matrixWorld).x;
        const frames = tracks['hips.position'].times.length;
        for (let f = 0; f < frames; f++) {
          for (const n of LEG_BONES) if (tracks[`${n}.quaternion`]) body.getObjectByName(n)!.quaternion.fromArray(tracks[`${n}.quaternion`].values, f * 4).normalize();
          body.getObjectByName('hips')!.position.fromArray(tracks['hips.position'].values, f * 3);
          body.updateMatrixWorld(true);
          // (A boot's about a quarter of a leg wide.)
          const between = x('footl') - x('footr');
          expect([half, name, between > Math.min(2 * half, 0.23 * 0.8) - 0.01]).toEqual([half, name, true]);
          expect([half, name, between < 2 * half + 0.03]).toEqual([half, name, true]);
        }
      }
    }
  });

  it('tips from the hips into a run, some of that at a jog, and stands up straight to walk', () => {
    const tipped = (name: keyof typeof GAITS) => {
      const t = strideOf(GAITS[name], measure(legs(0.24))!).find((k) => k.name === 'hips.quaternion')!;
      return 2 * Math.asin(t.values[0]);
    };
    expect(tipped('Running_A')).toBeGreaterThan(0.1);
    expect(tipped('Jogging')).toBeGreaterThan(0.05);
    expect(tipped('Jogging')).toBeLessThan(tipped('Running_A'));
    expect(Math.abs(tipped('Walking_A'))).toBeLessThan(0.02);
  });

  // (Slim as a grown man, broad as a champion, and broader than he's long in the leg.)
  it.each([0.11, 0.24, 0.4])('stands what’s down on the ground, with its knees over its feet, on hips %s either side', (half) => {
    const to = measure(legs(half))!;
    for (const [name, g] of all) {
      const tracks = Object.fromEntries(strideOf(g, to).map((t) => [t.name, t]));
      const body = legs(half);
      const bones = LEG_BONES.map((n) => body.getObjectByName(n)!);
      const at = (n: string) => new THREE.Vector3().setFromMatrixPosition(body.getObjectByName(n)!.matrixWorld);
      const flat = at('toesl').y;
      const frames = tracks['hips.position'].times.length;
      for (let f = 0; f < frames; f++) {
        for (const b of bones) {
          const t = tracks[`${b.name}.quaternion`];
          if (t) b.quaternion.fromArray(t.values, f * 4).normalize();
        }
        body.getObjectByName('hips')!.position.fromArray(tracks['hips.position'].values, f * 3);
        body.updateMatrixWorld(true);
        const u = tracks['hips.position'].times[f] / g.time;
        for (const [s, side, ahead] of [['l', 1, 0], ['r', -1, 0.5]] as const) {
          const [H, K, A, T] = [at(`upperleg${s}`), at(`lowerleg${s}`), at(`foot${s}`), at(`toes${s}`)];
          expect(T.y - flat).toBeGreaterThan(-0.012);
          // (Down on the ball of it, once it's rolled over off the heel.)
          const [, up, bend] = footAt(g, u + ahead);
          if (up === 0 && bend >= 0) expect(T.y - flat).toBeLessThan(0.012);
          // How far the knee's out of the line from the hip to the ankle, sideways to how the foot points.
          const line = A.clone().sub(H).normalize();
          const off = K.clone().sub(H);
          off.addScaledVector(line, -off.dot(line));
          const across = new THREE.Vector3(1, 0, 0).applyQuaternion(body.getObjectByName(`foot${s}`)!.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
          expect([name, side, Math.abs(off.dot(across)) < 0.09]).toEqual([name, side, true]);
        }
      }
    }
  });
});
