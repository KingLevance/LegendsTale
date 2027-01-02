/* The quick sums on a shape's corners: to the last bit what three.js makes of them itself. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { flat, OWN, QUICK } from '../quick';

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

  it('reads corners out as three does, however they are kept', () => {
    const woven = new THREE.InterleavedBuffer(Int16Array.from({ length: 60 }, (_, i) => ((i * 7919) % 65536) - 32768), 5);
    const kept = [new THREE.InterleavedBufferAttribute(woven, 3, 1, true), new THREE.BufferAttribute(Uint8Array.from({ length: 40 }, (_, i) => (i * 37) % 256), 4, true), new THREE.BufferAttribute(Int8Array.from([-128, 127, 5, 0]), 2, true), new THREE.BufferAttribute(Uint16Array.from([1, 65535, 7, 9]), 2), new THREE.BufferAttribute(Float32Array.from([0.1, -4, 7, 9]), 2)];
    for (const a of kept) {
      const one = Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize));
      expect(Array.from(flat(a, a.itemSize, Float64Array))).toEqual(one);
      expect(Array.from(flat(a))).toEqual(one.map(Math.fround));
    }
  });

  it('parts the corners of woven shapes as three does', () => {
    const make = () => {
      const woven = new THREE.InterleavedBuffer(Int16Array.from({ length: 40 }, (_, i) => i * 700 - 9000), 8);
      return new THREE.BufferGeometry().setAttribute('position', new THREE.InterleavedBufferAttribute(woven, 3, 0, true)).setAttribute('uv', new THREE.InterleavedBufferAttribute(woven, 2, 4)).setIndex([0, 1, 2, 2, 1, 4, 4, 3, 0]);
    };
    const [[, a], [, b]] = both(make, OWN.toNonIndexed as Any, QUICK.toNonIndexed as Any, (x) => x) as [unknown, THREE.BufferGeometry][];
    for (const k of ['position', 'uv']) {
      expect(b.attributes[k]).toMatchObject({ itemSize: a.attributes[k].itemSize, normalized: a.attributes[k].normalized });
      expect((b.attributes[k] as THREE.BufferAttribute).array).toEqual((a.attributes[k] as THREE.BufferAttribute).array);
    }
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

  it('evens out what each corner owes its bones as three does', () => {
    const some = Array.from({ length: 400 }, (_, i) => (i % 16 < 4 ? 0 : (i * 7919) % 97));
    const whole = (x: number, i: number) => (i % 4 === 3 ? 255 - some.slice(i - 3, i).reduce((a, b) => a + (b % 80), 0) : x % 80);
    const kept = [
      () => new THREE.BufferAttribute(Float32Array.from(some, (x) => x / 130), 4),
      () => new THREE.BufferAttribute(Uint8Array.from(some), 4, true),
      () => new THREE.BufferAttribute(Uint8Array.from(some, whole), 4, true),
      () => new THREE.BufferAttribute(Uint16Array.from(some, (x) => x * 300), 4, true),
      () => new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(Uint8Array.from(some), 8), 4, 4, true),
    ];
    for (const make of kept) {
      const [own, quick] = [OWN.evenWeights, QUICK.evenWeights].map((even) => {
        const mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry().setAttribute('skinWeight', make()));
        even.call(mesh);
        return Array.from((mesh.geometry.attributes.skinWeight as THREE.BufferAttribute).array);
      });
      expect(quick).toEqual(own);
    }
  });

  it('turns a place, and one turn by another, as three does', () => {
    const turn = (n: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(n * 1.7, 0.3 - n, n * n));
    for (let n = 0; n < 40; n++) {
      const [p, q] = [turn(n * 0.13), turn(2 - n * 0.21)];
      const v = new THREE.Vector3(Math.sin(n), n - 20, 0.1 * n);
      expect(QUICK.applyQuaternion.call(v.clone(), p)).toEqual(OWN.applyQuaternion.call(v.clone(), p));
      expect(QUICK.normalize.call(v.clone())).toEqual(OWN.normalize.call(v.clone()));
      expect(QUICK.distanceTo.call(v, new THREE.Vector3(1, 2, 3))).toBe(OWN.distanceTo.call(v, new THREE.Vector3(1, 2, 3)));
      for (const [own, quick] of [[OWN.multiply, QUICK.multiply], [OWN.premultiply, QUICK.premultiply], [OWN.copyTurn, QUICK.copyTurn]] as [Any, Any][]) {
        const [a, b] = [p.clone(), p.clone()];
        own.call(a, q);
        // (And whoever's asked to be told is.)
        let told = 0;
        b._onChange(() => void told++);
        quick.call(b, q);
        expect(b.toArray()).toEqual(a.toArray());
        expect(told).toBe(1);
      }
    }
    expect(QUICK.normalize.call(new THREE.Vector3()).toArray()).toEqual([0, 0, 0]);
    // (Any four numbers by the right names will do for three.)
    const bare = { x: 0, y: 0.6, z: 0, w: 0.8 } as THREE.Quaternion;
    expect((QUICK.copyTurn as Any).call(new THREE.Quaternion(), bare)).toEqual(new THREE.Quaternion(0, 0.6, 0, 0.8));
    expect(QUICK.applyQuaternion.call(new THREE.Vector3(1, 2, 3), bare)).toEqual(OWN.applyQuaternion.call(new THREE.Vector3(1, 2, 3), bare));
  });
});
