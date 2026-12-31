import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { apart, blank, laidOver, REST, toward, type Stance, type Three } from '../stance';
import { clasp, eased } from '../wrists';

const angle = (a: Three, b: Three) => new THREE.Vector3(...a).angleTo(new THREE.Vector3(...b));

describe('one stance into the next', () => {
  it('turns what’s in the hand round at an even rate, however far round it’s to go', () => {
    const ways: [Three, Three][] = [[[0, 1, 0], [0, -0.9, 0.3]], [[0.1, 0.2, -0.95], [0, -0.4, 0.9]], [[0, 0, 1], [0, 0, -1]], [[-0.9, 0.2, 0], [0.9, 0.1, 0.4]]];
    for (const [a, b] of ways) {
      const [from, to]: Stance[] = [{ ...REST, rt: a }, { ...REST, rt: b }];
      const out = blank();
      let was: Three = [...toward(out, from, to, 0).rt];
      expect(angle(was, a)).toBeLessThan(1e-3);
      let most = 0;
      for (let i = 1; i <= 20; i++) {
        const now: Three = [...toward(out, from, to, i / 20).rt];
        most = Math.max(most, angle(was, now));
        was = now;
      }
      expect(angle(was, b)).toBeLessThan(1e-3);
      // (Straight across from one to the other, it was all of it in the one moment.)
      expect(most).toBeLessThan((2.2 * Math.PI) / 20);
    }
  });

  it('knows how far there is to go', () => {
    expect(apart(REST, REST)).toBeCloseTo(0, 5);
    expect(apart({ ...REST, r: [-0.3, -0.9, 0] }, { ...REST, r: [-0.3, 0.9, 0] })).toBeCloseTo(1.8, 5);
    expect(apart({ ...REST, rt: [0, 1, 0] }, { ...REST, rt: [0, 0, 1] })).toBeCloseTo(Math.PI / 2, 5);
  });

  // (Put into a form he was freshly in, he stood its way; did something; and stood everybody's way after.)
  it('lays what he does over his own way of standing, and leaves him in it after', () => {
    const own: Stance = { ...REST, hip: 0.3, l: [0.5, -0.4, 0.4], ls: 0 };
    const none = laidOver(blank(), own, { ...REST, r: [0, 0.9, 0.2] }, 0);
    expect(none.l).toEqual(own.l);
    expect(none.hip).toBeCloseTo(own.hip, 6);
  });
});

describe('a wrist', () => {
  it('goes no further over than one goes, and never from one end of its turn to the other at once', () => {
    let was: THREE.Quaternion | null = null;
    for (let i = 0; i <= 360; i += 3) {
      const hand = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i * Math.PI) / 180);
      eased(hand);
      if (was) expect(hand.angleTo(was)).toBeLessThan(0.16);
      was = hand.clone();
    }
    for (const x of [1.6, 2.4, 3])
      for (const left of [true, false]) {
        const hand = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), x);
        clasp(hand, new THREE.Vector3(0, -0.6, 0.8), new THREE.Vector3(0, 0, 1), left);
        expect(new THREE.Vector3(0, 1, 0).applyQuaternion(hand).angleTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(Math.PI / 2);
      }
  });
});
