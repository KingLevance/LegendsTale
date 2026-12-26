import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import { battleStats, newGame } from '../../engine/game';
import { HUNTS } from '../../engine/quests';
import { sideOf } from '../coats';
import { Crowd, freeze, lighten, stockOf } from '../crowd';
import { makeBattleSim, makeHubSim, makeSchoolSim } from '../sim';

// (A module Jest can't read as it comes; joining parts isn't what's being looked at here, so each is kept by itself.)
jest.mock('three/addons/utils/BufferGeometryUtils.js', () => ({ mergeGeometries: (list: unknown[]) => list[0] }), { virtual: true });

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

describe('a figure with most of its detail left out', () => {
  const ball = (bend: number) => {
    const g = new THREE.SphereGeometry(0.5, 48, 32);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setX(i, p.getX(i) + bend);
    return g;
  };

  it('has a fraction of the triangles, none of them slivers, in the same shape and the same paint', () => {
    const [a, b] = lighten([ball(0), ball(2)], 1, 0.2);
    const all = ball(0).index!.count;
    expect(a.index!.count).toBeLessThan(all / 5);
    expect(a.index!.count).toBeGreaterThan(100);
    expect(b.index).toBe(a.index);
    const n = a.attributes.position.count;
    const ix = [...a.index!.array];
    for (let i = 0; i < ix.length; i += 3) {
      expect(new Set(ix.slice(i, i + 3)).size).toBe(3);
      expect(Math.max(...ix.slice(i, i + 3))).toBeLessThan(n);
    }
    a.computeBoundingBox();
    expect(a.boundingBox!.max.y).toBeGreaterThan(0.4);
    // (What parts in the other pose isn't one corner here: the half that moved off went whole.)
    for (let i = 0; i < n; i++) expect(Math.abs(Math.abs(b.attributes.position.getX(i) - a.attributes.position.getX(i) - 1) - 1)).toBeLessThan(1e-4);
  });
});

describe('the far ranks, on a phone drawing as little as it can', () => {
  const c = new THREE.Color('#ff0000');
  const person = () => ({ ...figure(), animated: true, locomote: () => {}, update: () => {}, whole: () => {} });
  const make = (figureOf: () => unknown) => new Crowd(new THREE.Scene(), [c, c, c], [c, c, c], figureOf as never, () => ({ clip: '', at: 0 }), [c, c, c], 0);

  // (A whole army stood round you as pegs, once: whoever wasn't one of the few nearest was one.)
  it('are the soldiers themselves, near or not, and never pegs', () => {
    const crowd = make(person);
    crowd.begin();
    for (let i = 0; i < 60; i++) expect(crowd.stamp(i < 4, 'soldier', 1, 0, i, 0, 20, 0, 0, 1)).toBe(true);
    expect(crowd.counts()).toEqual({ stamps: 4, light: 56, pawns: 0 });
  });

  it('are drawn in whichever coat they’re in, near and far, and keep within what there’s room for', () => {
    const crowd = make(person);
    crowd.begin();
    for (let i = 0; i < 6; i++) expect(crowd.stamp(i < 3, 'soldier', 1, 0, i, 0, 20, 0, 0, 1, 2)).toBe(true);
    expect(crowd.counts()).toEqual({ stamps: 3, light: 3, pawns: 0 });
  });

  it('are asked for again, for as long as it takes, if their model was late', () => {
    let here = false;
    const asked = jest.fn(() => (here ? person() : null));
    const crowd = make(asked);
    const frame = () => {
      crowd.begin();
      let any = false;
      for (let i = 0; i < 40; i++) any = crowd.stamp(false, 'soldier', 1, 0, i, 0, 20, 0, 0, 1) || any;
      return any;
    };
    for (let i = 0; i < 1200; i++) expect(frame()).toBe(false);
    expect(asked.mock.calls.length).toBeLessThan(30);
    here = true;
    let after = 0;
    while (!frame() && after < 200) after++;
    expect(after).toBeLessThan(65);
  });
});

describe('the figures made behind the loading screen', () => {
  const stats = battleStats(newGame(1, 'Aria', 'fire').hero);

  // (Walking within sight of the yard was a stall of up to half a second for each kind of dummy in it.)
  it('has every dummy in the training yard, whole', () => {
    const sim = makeHubSim(stats);
    const stock = stockOf(sim, 24);
    expect(sim.units.length).toBeGreaterThan(0);
    for (const u of sim.units) expect(stock.map((s) => s.key)).toContain(`${u.def.kind}:${sideOf(u)}`);
    expect(stock.reduce((n, s) => n + s.n, 0)).toBe(sim.units.length);
    for (const s of stock) expect(s.scale).toBe(sim.units.find((u) => u.def.kind === s.kind)!.def.scale);
  });

  it('is empty where there is nobody to make', () => {
    expect(stockOf(makeSchoolSim(stats, 'fire'), 24)).toEqual([]);
  });

  it('has some of every kind on both sides of a front, and no more than it could show', () => {
    const sim = makeBattleSim('gate', 3, stats);
    const stock = stockOf(sim, 24);
    for (const u of sim.units) if (!u.rook && !u.look) expect(stock.map((s) => s.key)).toContain(`${u.def.kind}:${sideOf(u)}`);
    for (const s of stock) expect(s.n).toBeLessThanOrEqual(sim.units.filter((u) => u.def.kind === s.kind && sideOf(u) === s.team).length);
    expect(stock.reduce((n, s) => n + s.n, 0)).toBeLessThan(24 + 5 * stock.length);
  });

  it('has whoever only turns up later: the Warlord at the end of a raid', () => {
    const sim = makeBattleSim('crypt', 3, stats);
    expect(sim.units.some((u) => u.def.kind === 'boss')).toBe(false);
    expect(stockOf(sim, 24).find((s) => s.kind === 'boss')).toMatchObject({ key: 'boss:1', n: 1 });
    // (No Warlord on a front.)
    expect(stockOf(makeBattleSim('border', 3, stats), 24).some((s) => s.kind === 'boss')).toBe(false);
  });

  it('has what is hunted at its own size', () => {
    const hunt = HUNTS[0];
    expect(stockOf(makeBattleSim(hunt.id, 3, stats), 24).find((s) => s.kind === 'boss')!.scale).toBe(hunt.hunt!.scale);
  });
});

describe('a crowd with nobody in it yet', () => {
  // (Readied behind the loading screen as it will be drawn: a shader is another one once there are colours.)
  it('already has its colours, so its shader never changes', () => {
    const scene = new THREE.Scene();
    const c = new THREE.Color('#ff0000');
    const crowd = new Crowd(scene, [c, c, c], [c, c, c], () => null, () => ({ clip: '', at: 0 }), [c, c, c], 0);
    const coloured = () => scene.children.map((o) => !!(o as THREE.InstancedMesh).instanceColor);
    const was = coloured();
    crowd.begin();
    crowd.pawn(1, 0, 0, 0, 0, 0, 1);
    crowd.blob(0, 0, 0, 1);
    crowd.end();
    expect(coloured()).toEqual(was);
  });
});
