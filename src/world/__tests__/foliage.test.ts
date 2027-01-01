import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { Falling, LEAFY, leafy, ripples, tufts } from '../foliage';

const crown = () => {
  const g = new THREE.SphereGeometry(1.6, 16, 12);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.8), 3));
  g.setAttribute('aFoot', new THREE.BufferAttribute(new Float32Array(n * 2).fill(2), 2));
  return g;
};

describe('leaves', () => {
  it('cover a crown all over, without making it much bigger than it was or costing the earth', () => {
    const g = leafy(crown());
    const [P, L, N] = ['position', 'aLeaf', 'normal'].map((k) => g.getAttribute(k));
    const sides = new Set<number>();
    for (let i = 0; i < P.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(P, i);
      expect(v.length()).toBeLessThan(2.5);
      expect(new THREE.Vector3().fromBufferAttribute(N, i).length()).toBeCloseTo(1, 1);
      if (L.getW(i)) sides.add((v.x > 0 ? 1 : 0) + (v.y > 0 ? 2 : 0) + (v.z > 0 ? 4 : 0));
    }
    expect(sides.size).toBe(8);
    expect(g.index!.count / 3).toBeLessThan(1000);
    // (The same tree each time it's raised.)
    expect(Array.from(leafy(crown()).getAttribute('position').array)).toEqual(Array.from(P.array));
  });

  it('are on trees and bushes and nothing else', () => {
    expect(['tree1a.leaf', 'pine.leaf', 'bush2'].every((n) => LEAFY.test(n))).toBe(true);
    expect(['tree1a', 'house', 'rock1', 'pine'].some((n) => LEAFY.test(n))).toBe(false);
  });

  it('have pictures with something on them, and gaps in it', () => {
    const d = tufts().image.data as Uint8Array;
    for (const side of [0, 1]) {
      let on = 0;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) on += d[(y * 256 + side * 128 + x) * 4 + 3] ? 1 : 0;
      expect(on / 128 ** 2).toBeGreaterThan(0.35);
      expect(on / 128 ** 2).toBeLessThan(0.85);
    }
    // The light on the water joins on to itself at its edges: no more of a step there than there is anywhere else in it.
    const r = ripples().image.data as Uint8Array;
    const step = (x: number) => Math.max(...Array.from({ length: 128 }, (_, y) => Math.abs(r[(y * 128 + x) * 4] - r[(y * 128 + ((x + 1) % 128)) * 4])));
    const inside = Math.max(...Array.from({ length: 127 }, (_, x) => step(x)));
    expect(step(127)).toBeLessThanOrEqual(inside);
    expect(inside).toBeLessThan(110);
  });

  it('come down in as many as are asked for', () => {
    const f = new Falling(['#f29bb8', '#f7bccb'], 12);
    expect(f.mesh.count).toBe(12);
    f.dispose();
  });
});
