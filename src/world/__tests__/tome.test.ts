/* A grimoire in the hand (tome.ts), and a figure's build not cutting its cape short (rig.ts). */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { rebuild } from '../rig';
import { REST } from '../stance';
import { type Cast, reach, reading } from '../tome';

const apart = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('a grimoire', () => {
  it('leaves everything to the clips when it is not held', () => {
    const s = reading(null, 0, null);
    expect(s).toMatchObject({ rs: 1, ls: 1, walk: 1, drop: 0 });
    const run = { ...REST, walk: 1, pump: 1, r: [-0.4, -0.5, 0.3] as [number, number, number] };
    const u = reading(run, 0, { way: 'throw', t: 0.2, time: 0.5 });
    expect(apart(u.r, run.r) + apart(u.l, run.l)).toBeLessThan(1e-9);
  });

  it('is held in the left hand, the right swinging free on the run', () => {
    const run = { ...REST, walk: 1, r: [-0.4, -0.5, 0.3] as [number, number, number] };
    const s = reading(run, 1, null);
    expect(s.ls).toBe(0);
    expect(s.l[2]).toBeGreaterThan(0.4);
    expect(s.r).toEqual(run.r);
    expect(reading(null, 1, null).rs).toBe(1);
  });

  it('is cast from with the right: out, up, or across, and back again', () => {
    const at = (way: Cast, t: number) => reading(null, 1, { way, t, time: 0.5 });
    expect(at('throw', 0.25).r[2]).toBeGreaterThan(0.9);
    expect(at('raise', 0.25).r[1]).toBeGreaterThan(0.5);
    expect(at('sweep', 0.06).r[0]).toBeGreaterThan(0.2);
    expect(at('sweep', 0.25).r[0]).toBeLessThan(-0.6);
    for (const way of ['throw', 'raise', 'sweep'] as const) {
      expect(at(way, 0.25).rs).toBeLessThan(0.05);
      expect(at(way, 1).rs).toBe(1);
    }
    // (Wound up, it stays there for as long as it's held.)
    expect(reach({ way: 'raise', t: 9, time: 0.9, hold: true })).toBe(1);
  });
});

describe('a figure drawn out to its new build', () => {
  it('keeps the shape of a piece packed as fractions of its own size', () => {
    const make = (packed: boolean) => {
      const scene = new THREE.Group();
      const hips = new THREE.Bone();
      hips.name = 'hips';
      hips.position.y = 1;
      const spine = new THREE.Bone();
      spine.name = 'spine';
      spine.position.y = 0.2;
      const chest = new THREE.Bone();
      chest.name = 'chest';
      chest.position.y = 0.3;
      const head = new THREE.Bone();
      head.name = 'head';
      head.position.y = 0.4;
      hips.add(spine);
      spine.add(chest);
      chest.add(head);
      scene.add(hips);
      // (A cape's four corners, out at the very ends of what it's packed in.)
      const pts = [-1, -1, -0.3, 1, -1, -0.3, 1, 1, -0.3, -1, 1, -0.3];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', packed ? new THREE.BufferAttribute(new Int16Array(pts.map((v) => Math.round(v * 32767))), 3, true) : new THREE.BufferAttribute(new Float32Array(pts), 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(16).fill(2), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 16 }, (_, i) => (i % 4 ? 0 : 1))), 4));
      const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial());
      scene.add(m);
      scene.updateMatrixWorld(true);
      m.bind(new THREE.Skeleton([hips, spine, chest, head]));
      rebuild(scene, { legs: 1.25, torso: 1.3, head: 1.2, width: 1.1 });
      const p = m.geometry.attributes.position;
      return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]);
    };
    const [a, b] = [make(true), make(false)];
    expect(Math.max(...b.flat().map(Math.abs))).toBeGreaterThan(1.05);
    a.forEach((v, i) => expect(apart(v, b[i])).toBeLessThan(1e-3));
  });
});
