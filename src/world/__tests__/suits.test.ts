import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import { Tassets } from '../tassets';

type File = { readUInt32LE(n: number): number; toString(e: string, a: number, b: number): string };
const { readdirSync, readFileSync } = jest.requireActual<{ readdirSync(d: string): string[]; readFileSync(f: string): File }>('node:fs');

/** How many triangles each of a model's pieces has, from the top of its file. */
function pieces(file: string): Record<string, number> {
  const b = readFileSync(file);
  const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
  return Object.fromEntries(j.meshes.map((m: { name: string; primitives: { indices: number }[] }) => [m.name, m.primitives.reduce((n, p) => n + j.accessors[p.indices].count / 3, 0)]));
}

describe('The clothes for the new bodies', () => {
  const made = readdirSync('assets/models').filter((f) => /^o_.*\.glb$/.test(f));
  // (Three suits of armour came with everything spent on the plate, and seventeen triangles left for the face under the helmet.)
  it.each(made)('%s has a whole face in it, and a body', (f) => {
    const has = pieces(`assets/models/${f}`);
    expect(has.Mannequin_Head).toBeGreaterThan(1200);
    expect(has.Mannequin_Body).toBeGreaterThan(5000);
  });
});

describe('Plates hung over a skirt', () => {
  // One plate, hung at the front of a belt, over a strip of cloth on a joint of its own that's swung up under it by a knee.
  const made = () => {
    const hips = new THREE.Bone();
    hips.name = 'hips';
    const plate = new THREE.Bone();
    plate.name = 'plate0';
    plate.position.set(0, 0, 0.2);
    const cloth = new THREE.Bone();
    cloth.matrixAutoUpdate = false;
    hips.add(plate, cloth);
    const at: number[] = [];
    const joint: number[] = [];
    const sheet = (bone: number, z: number, wide: number, long: number) => {
      const p = (i: number, k: number) => [(i / 4 - 0.5) * wide, (-k / 4) * long, z];
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 4; k++)
          for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
            at.push(...p(i + a, k + b));
            joint.push(bone, 0, 0, 0);
          }
    };
    sheet(1, 0.2, 0.2, 0.35);
    sheet(1, 0.22, 0.2, 0.35);
    sheet(2, 0.18, 0.5, 0.5);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joint, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(joint.map((_, i) => (i % 4 ? 0 : 1)), 4));
    const mesh = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
    mesh.add(hips);
    mesh.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton([hips, plate, cloth]));
    return { plate, cloth, hung: Tassets.of(hips, mesh, [cloth])! };
  };
  it('hang as they were made over cloth that hangs as it was', () => {
    const { plate, hung } = made();
    for (let i = 0; i < 30; i++) hung.update(1 / 30);
    expect(plate.position.distanceTo(new THREE.Vector3(0, 0, 0.2))).toBeLessThan(0.03);
    expect(plate.quaternion.angleTo(new THREE.Quaternion())).toBeLessThan(0.1);
  });
  it.each([0.4, 0.9, 1.2])('are out of its way at once, when it is swung up by %p', (up) => {
    const { plate, cloth, hung } = made();
    cloth.matrix.makeRotationX(-up);
    hung.update(1 / 30);
    // (No place on the back of it's under the cloth: its foot least of all.)
    plate.updateMatrix();
    const on = new THREE.Matrix4().makeRotationX(up);
    for (const y of [-0.1, -0.2, -0.35]) expect(new THREE.Vector3(0, y, 0).applyMatrix4(plate.matrix).applyMatrix4(on).z).toBeGreaterThan(0.18);
  });
});
