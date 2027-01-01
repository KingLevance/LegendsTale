/* The outline the figures are given (outline.ts): with a toy of a figure, pipes for legs and arms and a bell for a trunk, as the models
   are. What's asked for most is what it's not to do: move a bone, make anybody taller, close up the gap between the legs, tear a seam. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { shapely } from '../outline';

type Bones = Record<string, [parent: string | null, x: number, y: number, z: number]>;
/** Where each joint is, from the ground, stood with the arms out as they're made. */
const JOINTS: Bones = {
  hips: [null, 0, 1, 0],
  spine: ['hips', 0, 1.2, 0],
  chest: ['spine', 0, 1.5, 0],
  head: ['chest', 0, 1.8, 0],
  ...Object.fromEntries(
    (['l', 'r'] as const).flatMap((s, i) => {
      const k = i ? -1 : 1;
      return [
        [`upperleg${s}`, ['hips', 0.14 * k, 1, 0]],
        [`lowerleg${s}`, [`upperleg${s}`, 0.14 * k, 0.55, 0.01]],
        [`foot${s}`, [`lowerleg${s}`, 0.14 * k, 0.08, 0]],
        [`upperarm${s}`, ['chest', 0.25 * k, 1.66, 0]],
        [`lowerarm${s}`, [`upperarm${s}`, 0.5 * k, 1.66, 0]],
        [`wrist${s}`, [`lowerarm${s}`, 0.75 * k, 1.66, 0]],
      ];
    }),
  ),
};

/** A pipe from one place to another, closed at both ends, of six sides; tied to one bone, then the next, evenly about where they meet. */
function pipe(a: number[], b: number[], r: number, tied: string[], rows = 8) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const long = from.distanceTo(to);
  const g = new THREE.CylinderGeometry(r, r, long, 6, rows);
  const [n, p] = [g.attributes.position.count, g.attributes.position];
  const [si, sw] = [new Uint16Array(n * 4), new Float32Array(n * 4)];
  const names = Object.keys(JOINTS);
  for (let i = 0; i < n; i++) {
    const at = (0.5 - p.getY(i) / long) * tied.length - 0.5;
    const k = Math.min(tied.length - 1, Math.max(0, Math.floor(at)));
    const on = Math.min(1, Math.max(0, at - k));
    si.set([names.indexOf(tied[k]), names.indexOf(tied[Math.min(tied.length - 1, k + 1)]), 0, 0], i * 4);
    sw.set([1 - on, on, 0, 0], i * 4);
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()));
  const mid = from.add(to).multiplyScalar(0.5);
  return g.translate(mid.x, mid.y, mid.z).toNonIndexed();
}
function figure() {
  const bones = Object.fromEntries(Object.keys(JOINTS).map((n) => [n, Object.assign(new THREE.Bone(), { name: n })]));
  for (const [n, [parent, x, y, z]] of Object.entries(JOINTS)) {
    const [, px, py, pz] = parent ? JOINTS[parent] : [null, 0, 0, 0];
    bones[n].position.set(x - px, y - py, z - pz);
    if (parent) bones[parent].add(bones[n]);
  }
  const named: [string, THREE.BufferGeometry][] = [];
  for (const [s, k] of [['l', 1], ['r', -1]] as const) {
    named.push([`Leg${s}`, pipe([0.14 * k, 1, 0], [0.14 * k, 0.08, 0], 0.085, [`upperleg${s}`, `lowerleg${s}`])]);
    named.push([`Arm${s}`, pipe([0.25 * k, 1.66, 0], [0.75 * k, 1.66, 0], 0.08, [`upperarm${s}`, `lowerarm${s}`])]);
  }
  named.push(['Body', pipe([0, 1.75, 0], [0, 0.9, 0], 0.24, ['chest', 'spine', 'hips'])]);
  // (A coat over that, a finger's breadth out from it.)
  named.push(['Coat', pipe([0, 1.75, 0], [0, 0.9, 0], 0.25, ['chest', 'spine', 'hips'])]);
  named.push(['Head', pipe([0, 2.2, 0], [0, 1.8, 0], 0.2, ['head'])]);
  const g = new THREE.BufferGeometry();
  const count = named.reduce((n, [, a]) => n + a.attributes.position.count, 0);
  for (const name of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
    const size = named[0][1].attributes[name].itemSize;
    const all = name === 'skinIndex' ? new Uint16Array(count * size) : new Float32Array(count * size);
    let o = 0;
    for (const [, a] of named) {
      all.set(a.attributes[name].array, o);
      o += a.attributes[name].array.length;
    }
    g.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  g.userData.parts = named.map(([name, a]) => ({ name, count: a.attributes.position.count }));
  const skin = new THREE.SkinnedMesh(g, new THREE.MeshPhongMaterial());
  const root = new THREE.Group();
  root.add(bones.hips, skin);
  root.updateMatrixWorld(true);
  skin.bind(new THREE.Skeleton(Object.values(bones)));
  return { root, skin, bones };
}
/** A part's corners, as they are. */
function corners(skin: THREE.SkinnedMesh, part: string) {
  const out: THREE.Vector3[] = [];
  let at = 0;
  for (const p of skin.geometry.userData.parts as { name: string; count: number }[]) {
    if (p.name === part) for (let i = at; i < at + p.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(skin.geometry.attributes.position, i));
    at += p.count;
  }
  return out;
}
/** How wide of `x` and `z` it is at a height, on the widest side of it. */
const wide = (all: THREE.Vector3[], y: number, x = 0, near = 0.04) => Math.max(...all.filter((p) => Math.abs(p.y - y) < near).map((p) => Math.hypot(p.x - x, p.z)));
const shaped = (brawn: number, round = true) => {
  const f = figure();
  shapely(f.root, brawn, round);
  return f;
};

describe.each([0, 0.5, 1])('an outline, %s of the way to the strongest there is', (brawn) => {
  it('moves no bone, and makes nobody any taller', () => {
    const [was, is] = [figure(), shaped(brawn)];
    is.root.updateMatrixWorld(true);
    for (const n of Object.keys(JOINTS)) expect(is.bones[n].matrixWorld.toArray()).toEqual(was.bones[n].matrixWorld.toArray());
    is.skin.skeleton.boneInverses.forEach((m, i) => expect(m.toArray()).toEqual(was.skin.skeleton.boneInverses[i].toArray()));
    for (const part of ['Legl', 'Legr', 'Body', 'Coat', 'Head']) {
      const ends = (s: THREE.SkinnedMesh) => [Math.min, Math.max].map((f) => f(...corners(s, part).map((p) => p.y)));
      ends(is.skin).forEach((y, i) => expect(y).toBeCloseTo(ends(was.skin)[i], 2));
    }
    // (And his head's the very one he had.)
    expect(corners(is.skin, 'Head')).toEqual(corners(was.skin, 'Head'));
  });

  it('has as much daylight between the legs as there was', () => {
    const inside = (s: THREE.SkinnedMesh, y: number) => Math.min(...corners(s, 'Legl').filter((p) => Math.abs(p.y - y) < 0.06).map((p) => p.x));
    const [was, is] = [figure(), shaped(brawn)];
    for (let y = 0.1; y < 1; y += 0.05) expect(inside(is.skin, y)).toBeGreaterThan(inside(was.skin, y) - 0.002);
  });

  it('gives them a thigh, a knee and a calf; and a chest, and a waist', () => {
    const { skin } = shaped(brawn);
    const leg = corners(skin, 'Legl');
    const calf = (y: number) => -Math.min(...leg.filter((p) => Math.abs(p.y - y) < 0.04).map((p) => p.z));
    expect(wide(leg, 0.82, 0.14)).toBeGreaterThan(wide(leg, 0.54, 0.14) * 1.25);
    expect(calf(0.4)).toBeGreaterThan(calf(0.54) * 1.1);
    expect(calf(0.4)).toBeGreaterThan(calf(0.16) * 1.25);
    const body = corners(skin, 'Body');
    expect(wide(body, 1.5)).toBeGreaterThan(wide(body, 1.22) * 1.15);
  });

  it('keeps his coat on the outside of him', () => {
    const { skin } = shaped(brawn);
    const [body, coat] = [corners(skin, 'Body'), corners(skin, 'Coat')];
    for (let y = 0.95; y < 1.7; y += 0.1) expect(wide(coat, y)).toBeGreaterThan(wide(body, y));
  });

  it('lets a plate on his shoulder out with the shoulder, and makes it no bigger', () => {
    // (A dome over the top of his arm, twice as far out as the arm is.)
    const plate = (r: number) => {
      const me = figure();
      const { position } = me.skin.geometry.attributes;
      const arm = me.skin.geometry.userData.parts.findIndex((q: { name: string }) => q.name === 'Arml');
      const from = me.skin.geometry.userData.parts.slice(0, arm).reduce((n: number, q: { count: number }) => n + q.count, 0);
      const n = me.skin.geometry.userData.parts[arm].count;
      for (let i = from; i < from + n; i++) position.setXYZ(i, position.getX(i), 1.66 + (position.getY(i) - 1.66) * r, position.getZ(i) * r);
      const was = Math.max(...Array.from({ length: n }, (_, i) => position.getY(from + i)));
      shapely(me.root, brawn);
      return Math.max(...corners(me.skin, 'Arml').map((v) => v.y)) - was;
    };
    expect(plate(2)).toBeLessThan(plate(1) * 1.6);
  });

  it('lets a cape out with the shoulders it lies on, and leaves the hem of it alone', () => {
    const me = figure();
    const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.1, 8, 12).translate(0, 1.2, -0.28), new THREE.MeshPhongMaterial());
    cape.name = 'Somebody_Cape';
    const made = cape.geometry;
    me.root.add(cape);
    shapely(me.root, brawn);
    expect(cape.geometry).not.toBe(made);
    const [was, now] = [made.attributes.position, cape.geometry.attributes.position];
    for (let i = 0; i < was.count; i++) {
      expect(now.getZ(i)).toBeLessThanOrEqual(was.getZ(i) + 1e-6);
      if (was.getY(i) < 1.2) expect([now.getX(i), now.getY(i), now.getZ(i)]).toEqual([was.getX(i), was.getY(i), was.getZ(i)]);
      else if (was.getY(i) > 1.6 && Math.abs(was.getX(i)) < 0.2) expect(now.getZ(i)).toBeLessThan(was.getZ(i) - 0.005);
    }
  });

  it('leaves no seam open: every edge has the same one on the other side of it', () => {
    for (const round of [true, false]) {
      const p = shaped(brawn, round).skin.geometry.attributes.position;
      const at = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e4)).join();
      const met = new Map<string, number>();
      for (let i = 0; i < p.count; i += 3) for (let c = 0; c < 3; c++) {
        const e = [at(i + c), at(i + ((c + 1) % 3))];
        if (e[0] !== e[1]) met.set(e.sort().join('|'), (met.get(e.join('|')) ?? 0) + 1);
      }
      expect([...met.values()].filter((n) => n % 2)).toEqual([]);
    }
  });

  it('ties every corner to what it was tied to, and all of it', () => {
    const { skin } = shaped(brawn);
    const { skinWeight, skinIndex, normal, position } = skin.geometry.attributes;
    expect(skin.geometry.userData.parts.reduce((n: number, q: { count: number }) => n + q.count, 0)).toBe(position.count);
    const legs = ['upperlegl', 'lowerlegl'].map((n) => skin.skeleton.bones.findIndex((b) => b.name === n));
    for (let i = 0; i < position.count; i++) {
      expect([0, 1, 2, 3].reduce((n, c) => n + skinWeight.getComponent(i, c), 0)).toBeCloseTo(1, 4);
      expect(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))).toBeCloseTo(1, 3);
    }
    // (His left leg's the first thing there is: and it's tied to his left leg.)
    for (let i = 0; i < corners(skin, 'Legl').length; i++) for (let c = 0; c < 4; c++) if (skinWeight.getComponent(i, c)) expect(legs).toContain(skinIndex.getComponent(i, c));
  });
});

it('an arm in armour goes straight from the guard to the glove, inside of them both; a bare one has an elbow', () => {
  // (As those are made: wide as far as over the elbow, a thin tube, and wide again from below it.)
  const arm = (armoured: boolean) => {
    const me = figure();
    const { position } = me.skin.geometry.attributes;
    const parts = me.skin.geometry.userData.parts as { name: string; count: number }[];
    const at = parts.findIndex((q) => q.name === 'Arml');
    const from = parts.slice(0, at).reduce((n, q) => n + q.count, 0);
    // (0.08 across, in the toy, and its leg's 0.92: the tube's 0.13 of a leg, and the ends of it 0.18.)
    for (let i = from; i < from + parts[at].count; i++) {
      const r = (position.getX(i) < 0.45 || position.getX(i) > 0.62 ? 0.18 : 0.13) * (0.92 / 0.08);
      position.setXYZ(i, position.getX(i), 1.66 + (position.getY(i) - 1.66) * r, position.getZ(i) * r);
    }
    shapely(me.root, 0.75, false, armoured);
    const all = corners(me.skin, 'Arml');
    return [0.4375, 0.5, 0.5625, 0.625].map((x) => Math.max(...all.filter((v) => Math.abs(v.x - x) < 0.005).map((v) => Math.hypot(v.y - 1.66, v.z))));
  };
  const [guard, elbow, below, glove] = arm(true);
  const ends = Math.min(guard, glove);
  for (const r of [elbow, below]) {
    expect(r).toBeGreaterThan(ends * 0.88);
    expect(r).toBeLessThan(ends);
  }
  const bare = arm(false);
  expect(bare[1]).toBeLessThan(Math.min(bare[0], bare[3]) * 0.8);
});

it('a soldier’s is the same outline, in fewer pieces', () => {
  const [hero, soldier] = [shaped(0.75).skin.geometry, shaped(0.75, false).skin.geometry];
  expect(soldier.attributes.position.count).toBeLessThan(hero.attributes.position.count);
});
