import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';

// (A module Jest can't read as it comes; joining parts isn't what's being looked at here, so each is kept by itself.)
jest.mock('three/addons/utils/BufferGeometryUtils.js', () => ({ mergeGeometries: (list: unknown[]) => list[0] }), { virtual: true });

import { freeze } from '../crowd';

/** A strip of skin on three bones, bent, turned and moved off to one side, as a figure mid-stride is. */
function figure() {
  const geo = new THREE.PlaneGeometry(1, 3, 2, 6);
  const n = geo.attributes.position.count;
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const up = geo.attributes.position.getY(i) + 1.5;
    const k = Math.min(1, Math.floor(up / 1.5));
    const f = up / 1.5 - k;
    si.set([k, k + 1, 0, 0], i * 4);
    sw.set([1 - f, f, 0, 0], i * 4);
    col.set([0.2 + 0.1 * (i % 5), 0.5, 1], i * 3);
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bones = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone()];
  bones[0].position.y = -1.5;
  bones[1].position.y = 1.5;
  bones[2].position.y = 1.5;
  bones[0].add(bones[1]);
  bones[1].add(bones[2]);
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshPhongMaterial({ color: '#8040c0', vertexColors: true }));
  mesh.position.set(0.3, 0.1, -0.2);
  mesh.add(bones[0]);
  const root = new THREE.Group();
  root.scale.setScalar(1.4);
  root.add(mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(bones));
  return { root, mesh, bones };
}

describe('a figure frozen for the far ranks', () => {
  it('stands exactly where the phone would have drawn it, in every pose', () => {
    const { root, mesh, bones } = figure();
    const parts: Parameters<typeof freeze>[2] = new Map();
    for (const bend of [0, 0.7, -1.1]) {
      bones[1].rotation.set(bend, 0.2, bend / 2);
      bones[2].rotation.z = -bend;
      const plain = new THREE.MeshPhongMaterial();
      const [[geo, mat]] = freeze({ root }, plain, parts);
      expect(mat).toBe(plain);
      const at = new THREE.Vector3();
      const was = new THREE.Vector3();
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, was).applyMatrix4(mesh.matrixWorld);
        expect(at.fromBufferAttribute(geo.attributes.position, i).distanceTo(was)).toBeLessThan(1e-5);
        expect(at.fromBufferAttribute(geo.attributes.normal, i).length()).toBeCloseTo(1, 5);
      }
      // (The same triangles, and its paint's colour through its corners'.)
      expect([...geo.index!.array]).toEqual([...mesh.geometry.index!.array]);
      const c = (mesh.material as THREE.MeshPhongMaterial).color;
      expect(geo.attributes.color.getX(3)).toBeCloseTo(c.r * mesh.geometry.attributes.color.getX(3), 5);
    }
  });

  it('is read out once, not once a pose, and never two poses into the same corners', () => {
    const { root, mesh, bones } = figure();
    const read = jest.spyOn(mesh.geometry.attributes.position, 'getComponent');
    const parts: Parameters<typeof freeze>[2] = new Map();
    const plain = new THREE.MeshPhongMaterial();
    const [[a]] = freeze({ root }, plain, parts);
    const once = read.mock.calls.length;
    bones[1].rotation.x = 1;
    const [[b]] = freeze({ root }, plain, parts);
    expect(once).toBeGreaterThan(0);
    expect(read.mock.calls.length).toBe(once);
    expect([...a.attributes.position.array]).not.toEqual([...b.attributes.position.array]);
    expect(b.attributes.uv).toBe(a.attributes.uv);
  });
});
