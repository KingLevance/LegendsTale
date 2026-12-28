import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { cracks, PetFrost, type Tread } from '../petfrost';

const hill = (x: number, z: number) => 0.4 * Math.sin(x) + 0.3 * Math.cos(z * 0.7);
const still: Tread = { x: 2, z: 1, speed: 0, phase: 0, great: 5 };
const at = (f: PetFrost) => f.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
const how = (f: PetFrost) => ((f.mesh.material as THREE.ShaderMaterial).uniforms.uHow.value as THREE.Vector4[]).filter((v) => v.x > 0);
const go = (f: PetFrost, s: number, m: (t: number) => Tread | null) => {
  for (let t = 0; t < s; t += 1 / 60) f.update(1 / 60, m(t), hill);
};

describe('the ice the hare leaves', () => {
  it('cracks outward from under her, and never past its own edge', () => {
    for (const [x0, y0, x1, y1, , , s0, s1] of cracks()) {
      expect(Math.max(Math.hypot(x0, y0), Math.hypot(x1, y1))).toBeLessThan(0.96);
      expect(Math.min(s0, s1)).toBeGreaterThanOrEqual(0);
      expect(Math.max(s0, s1)).toBeLessThan(1.27);
    }
  });
  it('lies on the ground, and stays there when she turns or goes', () => {
    const f = new PetFrost(1.7, 2);
    go(f, 1, () => still);
    expect(f.mesh.visible).toBe(true);
    const was = at(f).array.slice();
    for (let i = 0; i < 49; i++) expect(at(f).getY(i) - hill(at(f).getX(i), at(f).getZ(i))).toBeCloseTo(0.035, 4);
    go(f, 1, () => ({ ...still, x: 2.4 }));
    expect(at(f).array).toEqual(was);
    expect(how(f)).toHaveLength(1);
    // Off she goes: it's still there a moment, and then it isn't.
    go(f, 0.5, () => ({ ...still, x: 8, speed: 3 }));
    expect(how(f)).toHaveLength(1);
    go(f, 3, () => ({ ...still, x: 8, speed: 3 }));
    expect(how(f)).toHaveLength(0);
    expect(f.mesh.visible).toBe(false);
  });
  it('is left wherever she lands, running, and never so often that one has to go before its time', () => {
    const f = new PetFrost(1.7, 2);
    let most = 0;
    go(f, 4, (t) => {
      most = Math.max(most, how(f).length);
      return { x: t * 10, z: 0, speed: 10, phase: t * 3.6, great: 5 };
    });
    expect(most).toBeGreaterThan(3);
    expect(most).toBeLessThan(8);
  });
  it('goes a long way when she thumps, and nowhere in the air', () => {
    const f = new PetFrost(1.7, 2);
    go(f, 0.1, () => ({ ...still, off: true, great: 0 }));
    expect(f.mesh.visible).toBe(false);
    go(f, 0.6, () => ({ ...still, speed: 1, great: 10 }));
    const p = at(f);
    expect(p.getX(p.count - 1)).not.toBe(0);
    expect(Math.hypot(p.getX(p.count - 1) - 2, p.getZ(p.count - 1) - 1)).toBeGreaterThan(9);
    // (Hidden, all of it is.)
    f.update(1 / 60, null, hill);
    expect(f.mesh.visible).toBe(false);
  });
});
