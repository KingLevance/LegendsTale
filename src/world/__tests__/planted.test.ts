import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { HOLDS, holder } from '../hold';

/** A man of sticks, with a pole 3 long in his right hand, its foot 1 below where it's held. */
function man() {
  const root = new THREE.Group();
  const bone = (name: string, x: number, y: number, to: THREE.Object3D) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, 0);
    to.add(b);
    return b;
  };
  const top = bone('upperarmr', -0.2, 1.4, root);
  const slot = bone('handslotr', 0, -0.05, bone('handr', 0, -0.26, bone('lowerarmr', 0, -0.27, top)));
  const held = new THREE.Group();
  held.rotation.z = Math.PI / 2;
  held.scale.setScalar(0.6);
  held.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 3, 0.1).translate(0, 0.5, 0)));
  slot.add(held);
  const rest = holder(root, root, HOLDS.oakstaff, held);
  const go = (frames: number, free: boolean, striking = false) => {
    for (let i = 0; i < frames; i++) {
      rest.undo();
      rest.update(1 / 60, free, false, false, striking);
      rest.settle();
    }
    root.updateMatrixWorld(true);
    return new THREE.Box3().setFromObject(held, true).min.y;
  };
  return { root, go };
}

describe('a tall staff', () => {
  it('is stood on the ground, wherever that is', () => {
    const m = man();
    expect(m.go(90, true)).toBeCloseTo(0, 1);
    m.root.position.y = 4;
    expect(m.go(2, true)).toBeCloseTo(4, 1);
  });
  it('is up off it for a blow, and down again after', () => {
    const m = man();
    m.go(90, true);
    expect(m.go(12, true, true)).toBeGreaterThan(0.3);
    expect(m.go(120, true)).toBeCloseTo(0, 1);
  });
});
