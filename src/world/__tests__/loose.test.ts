/* A figure's own weight (loose.ts): it goes from leg to leg without its feet moving, and its arms aren't told of a stop till
   after the rest of it. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { Loose } from '../loose';

/** Two legs (thigh and shin not the same), a trunk and two arms, hung as the figures' are. */
function figure() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const bones: Record<string, THREE.Bone> = {};
  const add = (name: string, on: THREE.Object3D, x: number, y: number, z: number, bend = 0) => {
    const b = (bones[name] = new THREE.Bone());
    b.name = name;
    b.position.set(x, y, z);
    b.rotation.x = bend;
    on.add(b);
    return b;
  };
  const hips = add('hips', body, 0, 0.55, 0);
  const chest = add('chest', add('spine', hips, 0, 0.1, 0), 0, 0.15, 0);
  add('head', chest, 0, 0.25, 0);
  for (const [s, k] of [['l', 1], ['r', -1]] as const) {
    add(`hand${s}`, add(`lowerarm${s}`, add(`upperarm${s}`, chest, k * 0.2, 0.15, 0), 0, -0.2, 0), 0, -0.2, 0);
    add(`foot${s}`, add(`lowerleg${s}`, add(`upperleg${s}`, hips, k * 0.1, -0.03, 0, -0.12), 0, -0.2, 0, 0.24), 0, -0.29, 0, -0.12);
  }
  const at = (n: string) => bones[n].getWorldPosition(new THREE.Vector3());
  return { root, body, bones, at };
}

describe('a figure’s own weight', () => {
  it('goes from one leg to the other, and the feet stay where they are', () => {
    const { root, body, bones, at } = figure();
    const loose = new Loose(body, 1);
    // (Once it's stood up straight, which brings them in under it.)
    for (let i = 0; i < 180; i++) {
      loose.undo();
      loose.update(1 / 60, root);
    }
    const [l, r] = [at('footl'), at('footr')];
    const x: number[] = [];
    for (let i = 0; i < 900; i++) {
      loose.undo();
      loose.update(1 / 60, root);
      x.push(at('hips').x);
      expect(at('footl').distanceTo(l)).toBeLessThan(0.004);
      expect(at('footr').distanceTo(r)).toBeLessThan(0.004);
    }
    // (Enough to see, and not so far that both legs lean: a twentieth of one, or so.)
    for (const most of [Math.max(...x), -Math.min(...x)]) {
      expect(most).toBeGreaterThan(0.02);
      expect(most).toBeLessThan(0.05);
    }
    // (And nothing's left of it for the clips to find.)
    loose.undo();
    expect(at('hips').distanceTo(new THREE.Vector3(0, 0.55, 0))).toBeLessThan(1e-6);
    expect(bones.upperlegl.quaternion.angleTo(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, 0, 0)))).toBeLessThan(1e-3);
  });
  it('is held still when it’s to be, or isn’t on its feet', () => {
    const { root, body, at } = figure();
    const loose = new Loose(body, 1);
    for (let i = 0; i < 400; i++) {
      loose.undo();
      loose.update(1 / 60, root, false, false, false);
      expect(Math.abs(at('hips').x)).toBeLessThan(1e-6);
    }
  });
  it('throws the arms on ahead when it pulls up, past where they hang, and they settle', () => {
    const { root, body, at } = figure();
    const loose = new Loose(body, 1);
    const go = (n: number, speed: number) =>
      Array.from({ length: n }, () => {
        root.position.z += speed / 60;
        loose.undo();
        loose.update(1 / 60, root, false, false, false);
        return at('handl').z - at('upperarml').z;
      });
    go(120, 6);
    const after = go(180, 0);
    expect(Math.max(...after)).toBeGreaterThan(0.1);
    expect(Math.min(...after)).toBeLessThan(-0.01);
    expect(Math.abs(after[179])).toBeLessThan(0.04);
  });
  it('throws them out when he turns, and not when he’s whirled up out of the light', () => {
    const out = (own: boolean) => {
      const { root, body, at } = figure();
      const loose = new Loose(body, 1);
      let most = 0;
      for (let i = 0; i < 90; i++) {
        // (As a change of shape has him: round and round, slower and slower, and growing.)
        const up = Math.min(1, i / 26);
        root.rotation.y = (1 - up) ** 2 * 9;
        root.scale.setScalar(0.1 + 0.9 * up);
        if (!own) [loose.spun.by, loose.spun.size] = [root.rotation.y, root.scale.y];
        loose.undo();
        loose.update(1 / 60, root);
        const [hand, top] = [at('handl'), at('upperarml')].map((v) => root.worldToLocal(v));
        most = Math.max(most, Math.atan2(Math.hypot(hand.x - top.x, hand.z - top.z), top.y - hand.y));
      }
      return most;
    };
    expect(out(true)).toBeGreaterThan(0.4);
    expect(out(false)).toBeLessThan(0.15);
  });
});
