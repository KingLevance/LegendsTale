/* The quick sums on a shape's corners: to the last bit what three.js makes of them itself. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { OWN, QUICK } from '../quick';

const M = new THREE.Matrix4().compose(new THREE.Vector3(1.3, -2.7, 0.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.7, -1.1, 2.3)), new THREE.Vector3(1.7, 0.6, 2.1));
const shapes: [string, () => THREE.BufferGeometry][] = [
  ['a ball', () => new THREE.SphereGeometry(1.3, 11, 7)],
  ['a knot', () => new THREE.TorusKnotGeometry(1, 0.3, 40, 6)],
  ['one with every corner its own', () => new THREE.IcosahedronGeometry(2, 2)],
  ['one with a corner used twice in a triangle', () => new THREE.BoxGeometry(1, 2, 3).setIndex([0, 1, 1, 2, 3, 0, 5, 5, 5, 7, 8, 9])],
];
const numbers = (g: THREE.BufferGeometry, k: string) => Array.from((g.attributes[k] as THREE.BufferAttribute).array);
type Any = (...a: unknown[]) => unknown;
const both = (make: () => THREE.BufferGeometry, own: Any, quick: Any, of: (g: THREE.BufferGeometry) => THREE.BufferGeometry | THREE.BufferAttribute, ...a: unknown[]) => {
  const [g, h] = [make(), make()];
  return [[g, own.apply(of(g), a)], [h, quick.apply(of(h), a)]] as [THREE.BufferGeometry, unknown][];
};

describe('the quick sums', () => {
  it.each(shapes)('%s: moved, turned, measured and smoothed the same', (_, make) => {
    let [[g], [h]] = both(make, OWN.applyMatrix4 as Any, QUICK.applyMatrix4 as Any, (x) => x.attributes.position as THREE.BufferAttribute, M);
    expect(numbers(h, 'position')).toEqual(numbers(g, 'position'));
    const moved = () => {
      const x = make();
      OWN.applyMatrix4.call(x.attributes.position as THREE.BufferAttribute, M);
      return x;
    };
    [[g], [h]] = both(moved, OWN.applyNormalMatrix as Any, QUICK.applyNormalMatrix as Any, (x) => x.attributes.normal as THREE.BufferAttribute, new THREE.Matrix3().getNormalMatrix(M));
    expect(numbers(h, 'normal')).toEqual(numbers(g, 'normal'));
    [[g], [h]] = both(moved, OWN.computeBoundingSphere, QUICK.computeBoundingSphere, (x) => x);
    expect(h.boundingSphere).toEqual(g.boundingSphere);
    [[g], [h]] = both(moved, OWN.computeVertexNormals, QUICK.computeVertexNormals, (x) => x);
    expect(numbers(h, 'normal')).toEqual(numbers(g, 'normal'));
    const bare = () => moved().deleteAttribute('normal');
    [[g], [h]] = both(bare, OWN.computeVertexNormals, QUICK.computeVertexNormals, (x) => x);
    expect(numbers(h, 'normal')).toEqual(numbers(g, 'normal'));
    const at = moved().attributes.position as THREE.BufferAttribute;
    expect(QUICK.setFromBufferAttribute.call(new THREE.Box3(), at)).toEqual(OWN.setFromBufferAttribute.call(new THREE.Box3(), at));
    if (!make().index) return;
    const [[, a], [, b]] = both(moved, OWN.toNonIndexed as Any, QUICK.toNonIndexed as Any, (x) => x) as [unknown, THREE.BufferGeometry][];
    expect(Object.keys(b.attributes)).toEqual(Object.keys(a.attributes));
    for (const k of Object.keys(a.attributes)) expect(numbers(b, k)).toEqual(numbers(a, k));
    expect(b.groups).toEqual(a.groups);
  });

  it('leaves corners kept as whole numbers to three', () => {
    const make = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Int16Array([0, 9000, -9000, 32767, 1, 2, 300, -4, 5]), 3, true));
    const [[g], [h]] = both(make, OWN.applyMatrix4 as Any, QUICK.applyMatrix4 as Any, (x) => x.attributes.position as THREE.BufferAttribute, new THREE.Matrix4().makeRotationX(0.4));
    expect(numbers(h, 'position')).toEqual(numbers(g, 'position'));
  });

  it('measures a figure with bones as three does', () => {
    const geo = new THREE.CylinderGeometry(0.3, 0.4, 3, 9, 6);
    const n = geo.attributes.position.count;
    const si = new Uint16Array(n * 4);
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      si.set([0, 1, 2, 0], i * 4);
      const k = (geo.attributes.position.getY(i) + 1.5) / 3;
      sw.set([(1 - k) * 0.7, k * 0.7, i % 3 ? 0.3 : 0, 0], i * 4);
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)).setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const bones = [0, 1, 2].map(() => new THREE.Bone());
    bones[0].add(bones[1]);
    bones[1].add(bones[2]);
    bones[1].position.set(0, 1, 0.1);
    bones[2].position.set(0.2, 0.8, 0);
    const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
    mesh.add(bones[0]);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4().makeScale(1.1, 0.9, 1));
    bones[1].rotation.set(0.6, 0.2, -0.4);
    bones[2].rotation.z = 1.2;
    mesh.updateMatrixWorld(true);
    OWN.skinnedSphere.call(mesh);
    const own = mesh.boundingSphere!.clone();
    (mesh as { boundingSphere: THREE.Sphere | null }).boundingSphere = null;
    QUICK.skinnedSphere.call(mesh);
    expect(mesh.boundingSphere).toEqual(own);
  });
});
