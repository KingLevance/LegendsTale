import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { mellowCloth, mellowHair } from '../mellow';

/** A lock of hair: a flat spike, with a point at the bottom. */
function spike() {
  const g = new THREE.ConeGeometry(0.2, 1, 8, 6);
  g.rotateX(Math.PI);
  return g;
}
const across = (g: THREE.BufferGeometry, y: number) => {
  const P = g.attributes.position;
  let wide = 0;
  for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.03) wide = Math.max(wide, Math.abs(P.getX(i)));
  return wide;
};
const low = (g: THREE.BufferGeometry) => {
  g.computeBoundingBox();
  return g.boundingBox!.min.y;
};

describe('the new bodies, softened', () => {
  it('blunts the point of a lock, and never thins the lock', () => {
    const g = spike();
    const soft = mellowHair(g);
    expect(low(soft)).toBeGreaterThan(low(g) + 0.02);
    for (const y of [1 / 6, 0]) expect(across(soft, y)).toBeGreaterThanOrEqual(across(g, y) - 1e-6);
  });
  it('does it once for each head of hair, and leaves the one it was given alone', () => {
    const g = spike();
    const was = Array.from(g.attributes.position.array);
    expect(mellowHair(g)).toBe(mellowHair(g));
    expect(Array.from(g.attributes.position.array)).toEqual(was);
  });
  it('lights clothes round their corners, and leaves skin as it came', () => {
    const box = () => {
      const g = new THREE.BoxGeometry(1, 1, 1);
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.9, 0.9);
      return g;
    };
    const cloth = box();
    mellowCloth(cloth, [[0, 0, 0.5, 0.5]]);
    const n = cloth.attributes.normal;
    for (let i = 0; i < n.count; i++) expect(Math.max(Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i)))).toBeCloseTo(1 / Math.sqrt(3), 3);
    const skin = box();
    mellowCloth(skin, [[0.8, 0.8, 1, 1]]);
    expect(Array.from(skin.attributes.normal.array)).toEqual(Array.from(new THREE.BoxGeometry(1, 1, 1).attributes.normal.array));
  });
});
