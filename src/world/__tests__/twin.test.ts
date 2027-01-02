import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { cutFor, cutFrom, cutOver, FOR_HER, FOR_HIM, isTwin } from '../twin';

type File = { readUInt32LE(n: number): number; toString(e: string, a: number, b: number): string; subarray(a: number): Uint8Array };
const { readFileSync } = jest.requireActual<{ readFileSync(f: string): File }>('node:fs');

/** What's in assets/models/twins.glb, as it's loaded. */
function ways(): GLTF {
  const b = readFileSync('assets/models/twins.glb');
  const long = b.readUInt32LE(12);
  const j = JSON.parse(b.toString('utf8', 20, 20 + long));
  const scene = new THREE.Group();
  j.nodes.forEach((n: { name: string; extras: object }, i: number) => {
    const v = j.bufferViews[i];
    const bytes = new Uint8Array(b.subarray(28 + long)).slice(v.byteOffset, v.byteOffset + v.byteLength);
    const m = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('_move', new THREE.BufferAttribute(new Int16Array(bytes.buffer), 1, true)));
    m.name = n.name;
    m.userData = n.extras;
    scene.add(m);
  });
  return { scene } as unknown as GLTF;
}

/** A body that's a few joints, and a piece of it with corners where they're asked for. */
function body(hips: number, neck: number, at: number[], tail?: [number, number, number]): GLTF {
  const bones = ['hips', 'head', ...(tail ? ['tail00'] : [])].map((name) => Object.assign(new THREE.Bone(), { name }));
  bones[0].position.y = hips;
  bones[1].position.y = neck - hips;
  if (tail) bones[2].position.set(tail[0], tail[1] - hips, tail[2]);
  bones[0].add(...bones.slice(1));
  const scene = new THREE.Group();
  scene.add(bones[0]);
  scene.updateMatrixWorld(true);
  const lie = new THREE.Skeleton(bones);
  const paint = new THREE.MeshStandardMaterial({ map: new THREE.DataTexture(new Uint8Array(12 * 12 * 4).fill(tail ? 10 : 200), 12, 12) });
  for (const name of ['Body', 'Head', 'Hair']) {
    const n = at.length / 3;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(n * 2).fill(0.9), 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0), 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(n * 4).fill(0).map((_, i) => (i % 4 ? 0 : 1)), 4));
    g.setIndex([...Array(n).keys()]);
    const m = new THREE.SkinnedMesh(g, paint);
    m.name = `Mannequin_${name}`;
    scene.add(m);
    m.bind(lie, new THREE.Matrix4());
  }
  return { scene } as unknown as GLTF;
}

describe('A suit cut over for the other body', () => {
  it('is picked by who it’s for', () => {
    for (const n of FOR_HER) {
      expect(cutFor(n, true)).toBe(`${n}Hers`);
      expect(cutFor(n, false)).toBe(n);
      expect(cutFrom(`${n}Hers`)).toBe(n);
    }
    for (const n of FOR_HIM) {
      expect(cutFor(n, false)).toBe(`${n}His`);
      expect(cutFor(n, true)).toBe(n);
    }
    expect(cutFor('suitPixie', false)).toBe('suitPixie');
    expect(isTwin('suitKnight')).toBe(false);
  });

  // His shoulder, his waist and his shin, on both sides, and the end of a cape.
  const at = [0.25, 1.95, 0.05, -0.25, 1.95, 0.05, 0.16, 1.5, 0.05, 0.09, 0.4, 0.06, -0.09, 0.4, 0.06, 0.5, 0.2, -0.5];
  const all = (work: ReturnType<typeof cutOver>) => {
    for (;;) {
      const r = work.next();
      if (r.done) return r.value;
    }
  };
  const cut = () => all(cutOver('suitKnightHers', body(1.341, 2.13, at, [0.2, 1.3, 0]), body(1.22, 1.919, at), ways()));

  it('has her joints in it, her head and not his hair, and its own skirt’s joints where the skirt is', () => {
    const { scene } = cut();
    expect(scene.getObjectByName('hips')!.position.y).toBeCloseTo(1.22);
    expect(new THREE.Vector3().setFromMatrixPosition(scene.getObjectByName('head')!.matrixWorld).y).toBeCloseTo(1.919);
    expect(scene.getObjectByName('Mannequin_Hair')).toBeUndefined();
    const tail = new THREE.Vector3().setFromMatrixPosition(scene.getObjectByName('tail00')!.matrixWorld);
    expect(tail.y).toBeGreaterThan(1.1);
    expect(tail.y).toBeLessThan(1.25);
    const m = scene.getObjectByName('Mannequin_Body') as THREE.SkinnedMesh;
    for (const [i, b] of m.skeleton.bones.entries()) expect(b.matrixWorld.clone().multiply(m.skeleton.boneInverses[i]).elements[13]).toBeCloseTo(0);
  });

  it('is narrower in the shoulder and shorter in the leg, and the same on both sides', () => {
    const p = (cut().scene.getObjectByName('Mannequin_Body') as THREE.Mesh).geometry.attributes.position;
    expect(p.getX(0)).toBeLessThan(0.235);
    expect(p.getY(0)).toBeLessThan(1.82);
    expect(p.getX(1)).toBeCloseTo(-p.getX(0));
    expect(p.getX(4)).toBeCloseTo(-p.getX(3));
    expect(p.getY(3)).toBeLessThan(0.38);
    expect(p.getY(3)).toBeGreaterThan(0.3);
    // (It's off the ground as it was: a little less, as she's a little less.)
    expect(p.getY(5)).toBeGreaterThan(0.12);
    expect(p.getY(5)).toBeLessThan(0.2);
  });

  it('has her skin in its picture, and its own cloth', () => {
    const t = ((cut().scene.getObjectByName('Mannequin_Body') as THREE.Mesh).material as THREE.MeshStandardMaterial).map!.image as { data: Uint8Array };
    expect(t.data[0]).toBe(200);
    expect(t.data[11 * 12 * 4]).toBe(10);
  });
});
