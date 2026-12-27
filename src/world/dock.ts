/* The Sky Dock as it's drawn, and everything on the end of a line: rods, floats, what comes wandering in under the cloud, and
   what comes up. (Where it all is and how a cast goes is fishing.ts; what there is to catch is engine/fishing.ts.)

   The dock's two drawings, one lit and one that glows. A rod isn't in anybody's hand as a staff is: it's laid along from
   wherever the hand's got to, at a slant of its own, so that it bends to what's on the line. Both lines are one ribbon that's
   always broadside to you, since a line a pixel wide can't be seen on a phone. Nothing here is made while you're fishing. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Catch, type JunkId, ROD_IDS, type RodId, RODS } from '../engine/fishing';
import { paint } from './art';
import { DOCK, DOCK_THINGS, DOCK_YAW, dockAt, type Fish, REED_AT } from './fishing';
import { box, rod, tint } from './halls';
import { bead, type Geo, GOLD, lamp, shade } from './lodge';
import type { Particles } from './vfx';

const TAU = Math.PI * 2;
const PLANK = '#a9825a';
const POST = '#7c5638';
const ROPE = '#e2cfa2';
const CLOTH = ['#e8604c', '#f7ead0'] as const;
const Y = DOCK.y;

/** A length of something from one place to another. */
function span(a: THREE.Vector3Like, b: THREE.Vector3Like, r: number, c: string, n = 5): Geo {
  const from = new THREE.Vector3().copy(a as THREE.Vector3);
  const way = new THREE.Vector3().copy(b as THREE.Vector3).sub(from);
  const g = new THREE.CylinderGeometry(r, r, way.length(), n).translate(0, way.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
  return tint(g.translate(from.x, from.y, from.z), c);
}
/** Rope hung between two posts. */
function swag(out: Geo[], a: [number, number, number], b: [number, number, number], drop = 0.28) {
  const N = 5;
  const at = (i: number) => {
    const k = i / N;
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k - drop * 4 * k * (1 - k), z: a[2] + (b[2] - a[2]) * k };
  };
  for (let i = 0; i < N; i++) out.push(span(at(i), at(i + 1), 0.045, ROPE, 4));
}

/** The dock. In its own terms x is to the left, looking out, and z out along it from the plaza's edge (see `dockAt`). */
function carve(floor: (x: number, z: number) => number): [Geo, Geo] {
  const lit: Geo[] = [];
  const glows: Geo[] = [];
  const wood = (i: number) => shade(PLANK, [1, 0.88, 1.08, 0.94, 0.82][i % 5]);
  const { from, deck, to, half, wide } = DOCK;
  // The planks, no two quite alike: one across the way out, three across the end of it.
  let n = 0;
  for (let z = from + 0.26; z < deck; z += 0.54, n++) lit.push(box(half * 2 + 0.3 + ((n * 7) % 4) * 0.07, 0.16, 0.48, ((n * 5) % 3) * 0.04 - 0.04, Y - 0.08, z, wood(n * 3 + (n % 4)), 0.85));
  for (let z = deck + 0.12; z < to; z += 0.54, n++) {
    const cut = [-2.6, -1.6, -2.1][n % 3];
    const far = cut + 4.3;
    for (const [a, b, i] of [[-wide - 0.1, cut, 0], [cut, far, 1], [far, wide + 0.1, 2]]) lit.push(box(b - a - 0.05, 0.16, 0.48, (a + b) / 2, Y - 0.08 - ((n + i) % 3) * 0.008, z, wood(n * 3 + i * 2), 0.85));
  }
  // What holds it up, down into the cloud; and the beams under the planks.
  for (const s of [-1, 1]) lit.push(box(0.24, 0.3, deck - from + 0.4, s * (half - 0.2), Y - 0.3, (from + deck) / 2, POST, 0.6), box(0.26, 0.34, to - deck, s * (wide - 0.3), Y - 0.32, (deck + to) / 2, POST, 0.6));
  lit.push(box(wide * 2 + 0.1, 0.34, 0.26, 0, Y - 0.32, to - 0.2, POST, 0.6), box(wide * 2 + 0.1, 0.34, 0.26, 0, Y - 0.32, deck + 0.2, POST, 0.6));
  const post = (x: number, z: number, up: number, r = 0.15) => {
    lit.push(rod(r * 1.1, r, up + 5, x, Y - 5, z, POST, 7), rod(r * 1.25, r * 1.25, 0.1, x, Y + up - 0.02, z, shade(POST, 1.3), 7));
    // (Where it goes through the cloud, somebody's tied a rope round it.)
    if (up > 0) lit.push(rod(r * 1.35, r * 1.35, 0.14, x, Y + up * 0.62, z, ROPE, 7));
  };
  const rail = 1;
  const steps = [from + 0.3, from + 5.4, from + 10.4, deck + 0.1];
  for (const s of [-1, 1]) {
    for (const z of steps) post(s * half, z, rail);
    for (let i = 0; i < 3; i++) swag(lit, [s * half, Y + rail * 0.86, steps[i]], [s * half, Y + rail * 0.86, steps[i + 1]]);
    post(s * wide, deck + 0.1, rail);
    post(s * wide, deck + 5.5, rail);
    swag(lit, [s * half, Y + rail * 0.86, deck + 0.1], [s * wide, Y + rail * 0.86, deck + 0.1]);
    swag(lit, [s * wide, Y + rail * 0.86, deck + 0.1], [s * wide, Y + rail * 0.86, deck + 5.5], 0.34);
    swag(lit, [s * wide, Y + rail * 0.86, deck + 5.5], [s * wide, Y + rail * 0.86, to - 0.1], 0.34);
    // The front of it's open, but for a lamp at each corner, up on a crook.
    post(s * wide, to - 0.1, 3, 0.16);
    lit.push(box(0.9, 0.12, 0.12, s * (wide - 0.38), Y + 2.86, to - 0.1, POST), span({ x: s * (wide - 0.72), y: Y + 2.82, z: to - 0.1 }, { x: s * (wide - 0.72), y: Y + 2.56, z: to - 0.1 }, 0.03, GOLD));
    lamp(lit, glows, s * (wide - 0.72), Y + 2.32, to - 0.1, 1.5);
    // (And a pile or two between, short.)
    post(s * 4.7, to - 0.05, 0.34, 0.17);
  }
  // Reed's parasol, that can be seen from the fountain; what's sat on; and what's kept there.
  const [rx, rz] = [-REED_AT.side, REED_AT.along];
  const pole = { x: rx + 0.75, z: rz - 0.95 };
  lit.push(rod(0.07, 0.06, 4, pole.x, Y, pole.z, '#f7ead0', 8));
  const SLICES = 10;
  for (let i = 0; i < SLICES; i++) {
    const g = new THREE.ConeGeometry(2.35, 0.95, 2, 1, true, (i / SLICES) * TAU, TAU / SLICES).translate(0, 0.475, 0);
    const under = g.clone();
    under.setIndex([...(under.index!.array as Uint16Array)].reverse());
    const hem = new THREE.CylinderGeometry(2.35, 2.35, 0.24, 2, 1, true, (i / SLICES) * TAU, TAU / SLICES).translate(0, -0.12, 0);
    const back = hem.clone();
    back.setIndex([...(back.index!.array as Uint16Array)].reverse());
    for (const o of [g, under, hem, back]) lit.push(tint(o.rotateZ(0.16).rotateX(-0.1).translate(pole.x - 0.1, Y + 3.1, pole.z + 0.1), CLOTH[i % 2]));
  }
  lit.push(bead(0.13, pole.x - 0.26, Y + 4.12, pole.z, GOLD));
  const crate = (x: number, y: number, z: number, s: number, turn: number, c = '#b88a58') => {
    const all = [box(s, s, s, 0, s / 2, 0, c, 0.8)];
    for (const k of [-1, 1]) all.push(box(s * 1.06, s * 0.14, s * 1.06, 0, s / 2 + k * s * 0.43, 0, shade(c, 0.72)), box(s * 1.05, s * 0.9, s * 0.14, 0, s / 2, 0, shade(c, 0.86)));
    for (const g of all) lit.push(g.rotateY(turn).translate(x, y, z));
  };
  crate(rx, Y, rz, 0.62, 0.1);
  const [stack, barrel] = [DOCK_THINGS[1], DOCK_THINGS[2]];
  crate(-stack[1], Y, stack[0], 1.05, 0.25);
  crate(-stack[1] + 0.05, Y + 1.05, stack[0] + 0.06, 0.72, -0.3, '#c79a66');
  // (With what's been caught today along the top of it.)
  for (let i = 0; i < 4; i++) lit.push(rod(0.13, 0.13, 0.06, -stack[1] - 0.18 + (i % 2) * 0.3, Y + 1.77 + (i > 1 ? 0.06 : 0), stack[0] + 0.02 + (i % 3) * 0.1, i % 2 ? '#e8c07a' : '#dca85e', 9));
  lit.push(rod(0.4, 0.4, 1.05, -barrel[1], Y, barrel[0], '#9a6a40', 12, 0.8), rod(0.43, 0.43, 0.1, -barrel[1], Y + 0.2, barrel[0], '#5f6a78', 12), rod(0.43, 0.43, 0.1, -barrel[1], Y + 0.78, barrel[0], '#5f6a78', 12));
  // Three spare rods stood in it.
  for (const [i, c] of ['#7fa05a', '#c97a45', '#8fb4d8'].entries()) lit.push(span({ x: -barrel[1] + (i - 1) * 0.12, y: Y + 0.4, z: barrel[0] }, { x: -barrel[1] + (i - 1) * 0.62, y: Y + 3.1 - i * 0.2, z: barrel[0] - 0.3 + i * 0.2 }, 0.03, c));
  // A bucket by Reed, with the good ones in it; a coil of rope; and a boot that somebody's kept.
  lit.push(rod(0.2, 0.27, 0.42, rx - 0.85, Y, rz + 0.55, '#7f93a8', 12, 0.8), tint(new THREE.TorusGeometry(0.27, 0.025, 4, 14).rotateX(Math.PI / 2).translate(rx - 0.85, Y + 0.42, rz + 0.55), '#c9d4e0'));
  for (let i = 0; i < 5; i++) lit.push(bead(0.1, rx - 0.85 + Math.sin(i * 1.26) * 0.12, Y + 0.42, rz + 0.55 + Math.cos(i * 1.26) * 0.12, i % 2 ? '#e8c07a' : '#e5a4c4', 6));
  for (let i = 0; i < 3; i++) lit.push(tint(new THREE.TorusGeometry(0.42 - i * 0.03, 0.07, 5, 14).rotateX(Math.PI / 2).translate(4.7, Y + 0.07 + i * 0.12, to - 1.6), i % 2 ? ROPE : shade(ROPE, 0.88)));
  // The way in: two tall posts, a board hung across them with a hook on it, and a flag.
  for (const s of [-1, 1]) post(s * (half + 0.55), from - 0.4, 3.5, 0.17);
  lit.push(box(half * 2 + 2, 0.2, 0.2, 0, Y + 3.4, from - 0.4, POST));
  lit.push(box(2.9, 0.95, 0.14, 0, Y + 2.7, from - 0.4, '#e9d3a4', 0.9), box(3.1, 0.12, 0.2, 0, Y + 3.18, from - 0.4, shade(POST, 1.2)), box(3.1, 0.12, 0.2, 0, Y + 2.22, from - 0.4, shade(POST, 1.2)));
  for (const face of [-1, 1]) {
    const z = from - 0.4 + face * 0.09;
    // (A float, a line, and a biscuit on a hook.)
    lit.push(bead(0.17, -0.75, Y + 2.78, z, '#e8503a'), box(0.36, 0.09, 0.08, -0.75, Y + 2.77, z, '#ffffff'));
    lit.push(tint(new THREE.TorusGeometry(0.42, 0.03, 4, 12, Math.PI).translate(-0.32, Y + 2.78, z), '#4a3a30'), rod(0.23, 0.23, 0.08, 0.34, 0, 0, '#dca85e', 12).translate(0, -0.04, 0).rotateX(Math.PI / 2).translate(0.2, Y + 2.62, z));
  }
  for (const s of [-1, 1]) lamp(lit, glows, s * (half + 0.55), Y + 3.95, from - 0.4, 1.4);
  const base = Y + 3.6;
  lit.push(rod(0.05, 0.04, 2.6, 0, base, from - 0.4, '#f7ead0', 6));
  for (let i = 0; i < 4; i++) for (const back of [0, Math.PI]) lit.push(tint(new THREE.PlaneGeometry(0.36, 0.95 - i * 0.2).rotateY(back).translate(0.2 + i * 0.35, Math.sin(i * 1.3) * 0.08, 0).translate(0, base + 2.05, from - 0.4 + Math.sin(i * 1.5) * 0.1), i % 2 ? CLOTH[1] : '#5fb3e8'));
  // And along the path to it: lamps, and a board by the plaza with the way on it.
  const ground = (z: number, x: number) => floor(...dockAt(z, -x));
  for (const [z, x] of [[8, 3.1], [16, -3.1], [24, 3.1]]) {
    const y = ground(z, x) - 0.2;
    lit.push(rod(0.13, 0.1, 2.5, x, y, z, POST, 7), box(0.7, 0.1, 0.1, x - Math.sign(x) * 0.3, y + 2.4, z, POST));
    lamp(lit, glows, x - Math.sign(x) * 0.56, y + 2.05, z, 1.3);
  }
  {
    const [z, x] = [1.4, -3.3];
    const y = ground(z, x) - 0.2;
    lit.push(rod(0.12, 0.1, 2.4, x, y, z, POST, 7));
    const g = [box(1.7, 0.62, 0.12, 0, 0, 0, '#e9d3a4', 0.9), tint(new THREE.ConeGeometry(0.44, 0.5, 4).rotateZ(-Math.PI / 2).scale(1, 1, 0.2).translate(1.08, 0, 0), '#e9d3a4')];
    for (const f of [-1, 1]) g.push(bead(0.13, -0.4, 0.02, f * 0.07, '#e8503a'), box(0.28, 0.07, 0.06, -0.4, 0.01, f * 0.07, '#ffffff'), box(0.7, 0.07, 0.05, 0.2, 0, f * 0.06, '#4a3a30'));
    for (const o of g) lit.push(o.rotateY(-Math.PI / 2 + 0.25).translate(x, y + 2, z));
  }
  return [mergeGeometries(lit)!, mergeGeometries(glows)!];
}
/** The dock's shapes and the tackle's, kept once they're made: they're the same every time you're back in Magacia. */
let dock: [Geo, Geo] | null = null;
let tackle: { rods: Record<RodId, Geo>; floats: Record<RodId, Geo>; shapes: Record<Shape, Geo> } | null = null;
function layOut() {
  const it = { rods: {} as Record<RodId, Geo>, floats: {} as Record<RodId, Geo>, shapes: {} as Record<Shape, Geo> };
  for (const id of ROD_IDS) {
    it.rods[id] = rodGeometry(RODS[id].color, id === 'heron' || id === 'starline');
    it.floats[id] = floatGeometry(RODS[id].float);
  }
  for (const id of Object.keys(SHAPES) as Shape[]) it.shapes[id] = mergeGeometries(SHAPES[id]())!;
  return it;
}

function buildDock(floor: (x: number, z: number) => number): THREE.Group {
  const [lit, glows] = (dock ??= carve(floor));
  const group = new THREE.Group();
  const deckMesh = new THREE.Mesh(lit, paint('#ffffff', { vertexColors: true, shininess: 14 }));
  deckMesh.receiveShadow = true;
  group.add(deckMesh, new THREE.Mesh(glows, new THREE.MeshBasicMaterial({ vertexColors: true })));
  const [x, z] = dockAt(0);
  group.position.set(x, 0, z);
  group.rotation.y = DOCK_YAW;
  return group;
}

const LONG = 2.5;
/** A rod, lying along +z from the hand that has it. */
function rodGeometry(color: string, fancy: boolean): Geo {
  const all = [
    tint(new THREE.CylinderGeometry(0.045, 0.05, 0.62, 8).rotateX(Math.PI / 2).translate(0, 0, 0.02), '#d9b98a'),
    tint(new THREE.CylinderGeometry(0.018, 0.036, LONG - 0.3, 6).rotateX(Math.PI / 2).translate(0, 0, 0.3 + (LONG - 0.3) / 2), color),
    tint(new THREE.TorusGeometry(0.075, 0.03, 6, 12).rotateY(Math.PI / 2).translate(0, -0.09, 0.28), fancy ? GOLD : '#6a5a50'),
    bead(0.035, 0.1, -0.09, 0.28, '#f3e4c6', 6),
  ];
  for (const k of [0.42, 0.68, 0.9]) all.push(tint(new THREE.TorusGeometry(0.04, 0.01, 4, 8).translate(0, -0.04, LONG * k), fancy ? GOLD : '#8a8a92'));
  if (fancy) all.push(tint(new THREE.OctahedronGeometry(0.07, 0).translate(0, 0, -0.32), '#ffe27a'));
  return mergeGeometries(all)!;
}
/** A float: its colour over white, and a stick through it. */
const floatGeometry = (color: string): Geo =>
  mergeGeometries([
    tint(new THREE.SphereGeometry(0.2, 12, 6, 0, TAU, 0, Math.PI / 2), color),
    tint(new THREE.SphereGeometry(0.2, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2), '#ffffff'),
    rod(0.03, 0.03, 0.3, 0, 0.17, 0, color, 6), bead(0.05, 0, 0.48, 0, '#ffffff', 6),
  ])!;

type Shape = Exclude<JunkId, never> | 'biscuit' | 'tart' | 'cake' | 'coins' | 'bottle';
/** What comes up, as big as it needs to be to be told from across a dock: about half a metre. */
const SHAPES: Record<Shape, () => Geo[]> = {
  biscuit: () => [rod(0.3, 0.3, 0.09, 0, -0.045, 0, '#e0ad62', 14).rotateX(Math.PI / 2), ...[[0.1, 0.1], [-0.13, 0.05], [0.02, -0.14], [-0.08, 0.19], [0.17, -0.07]].map(([x, y]) => bead(0.045, x, y, 0.05, '#fff2a0', 6)), tint(new THREE.TorusGeometry(0.29, 0.035, 5, 14), '#c98f48')],
  tart: () => [rod(0.2, 0.31, 0.17, 0, -0.12, 0, '#dca25a', 14), rod(0.27, 0.27, 0.03, 0, 0.03, 0, '#7a5bd8', 14), ...[0, 1, 2, 3, 4].map((i) => bead(0.075, Math.sin(i * 1.26) * 0.15, 0.09, Math.cos(i * 1.26) * 0.15, i % 2 ? '#a88cff' : '#6a4ac8', 7)), bead(0.08, 0, 0.12, 0, '#e4dcff', 7)],
  cake: () => [rod(0.34, 0.34, 0.24, 0, -0.24, 0, '#f3e4c6', 16), rod(0.35, 0.35, 0.05, 0, -0.02, 0, '#ff9ac0', 16), rod(0.23, 0.23, 0.18, 0, 0.02, 0, '#f3e4c6', 14), rod(0.24, 0.24, 0.05, 0, 0.18, 0, '#ff9ac0', 14), tint(new THREE.OctahedronGeometry(0.15, 0).translate(0, 0.4, 0), '#ffe27a'), ...[0, 1, 2, 3, 4, 5].map((i) => bead(0.04, Math.sin(i * 1.05) * 0.3, 0.05, Math.cos(i * 1.05) * 0.3, '#ffe27a', 5))],
  coins: () => [[-0.14, -0.1, 0], [0.13, -0.08, 0.04], [0, 0.12, -0.03]].flatMap(([x, y, z], i) => [rod(0.16, 0.16, 0.05, 0, 0, 0, '#f2c53d', 12).rotateX(Math.PI / 2 - 0.3 + i * 0.3).translate(x, y, z), rod(0.1, 0.1, 0.07, 0, -0.01, 0, '#ffe58a', 10).rotateX(Math.PI / 2 - 0.3 + i * 0.3).translate(x, y, z)]),
  bottle: () => [rod(0.17, 0.17, 0.42, 0, -0.32, 0, '#8fe0c8', 12), rod(0.17, 0.07, 0.14, 0, 0.1, 0, '#8fe0c8', 12), rod(0.07, 0.07, 0.14, 0, 0.23, 0, '#8fe0c8', 10), rod(0.075, 0.085, 0.13, 0, 0.33, 0, '#b07a48', 8), rod(0.18, 0.18, 0.24, 0, -0.24, 0, '#fff3d0', 12), rod(0.185, 0.185, 0.05, 0, -0.15, 0, '#e8503a', 12)],
  boot: () => [box(0.24, 0.42, 0.24, 0, 0.08, -0.1, '#7a4e34', 0.8), box(0.26, 0.2, 0.5, 0, -0.18, 0.04, '#7a4e34', 0.8), box(0.29, 0.07, 0.54, 0, -0.3, 0.04, '#3a2a22'), box(0.28, 0.08, 0.28, 0, 0.3, -0.1, '#a87850'), bead(0.06, 0, -0.12, 0.29, '#f3b98a', 6)],
  sock: () => [box(0.2, 0.42, 0.16, 0, 0.08, -0.08, '#e8604c'), box(0.2, 0.17, 0.42, 0, -0.18, 0.04, '#e8604c'), box(0.22, 0.09, 0.18, 0, 0.3, -0.08, '#ffffff'), box(0.21, 0.07, 0.17, 0, 0.12, -0.08, '#ffffff'), box(0.21, 0.175, 0.1, 0, -0.18, 0.22, '#ffffff')],
  sign: () => [box(0.6, 0.42, 0.05, 0, 0.12, 0, '#f7ead0'), box(0.06, 0.42, 0.06, 0, -0.26, 0, '#8a5636'), tint(new THREE.TorusGeometry(0.15, 0.028, 5, 16).translate(0, 0.12, 0.04), '#e0392c'), box(0.3, 0.045, 0.03, 0, 0, 0.045, '#e0392c').rotateZ(-0.7).translate(0, 0.12, 0), tint(new THREE.TorusGeometry(0.06, 0.018, 4, 10, 4).translate(0, 0.1, 0.03), '#4a3a30')],
  hook: () => [tint(new THREE.TorusGeometry(0.17, 0.035, 6, 14, 3.6).rotateZ(Math.PI - 0.25).translate(0, -0.14, 0), '#c6d0dc'), rod(0.035, 0.035, 0.42, 0.17, -0.12, 0, '#c6d0dc', 7), tint(new THREE.TorusGeometry(0.06, 0.025, 5, 10).translate(0.17, 0.36, 0), '#c6d0dc'), tint(new THREE.ConeGeometry(0.06, 0.14, 6).translate(-0.17, 0, 0), '#c6d0dc')],
  cloud: () => [bead(0.22, 0, 0, 0, '#ffffff', 10), bead(0.17, 0.22, -0.05, 0, '#eef3ff', 9), bead(0.16, -0.21, -0.05, 0.02, '#eef3ff', 9), bead(0.14, 0.09, 0.14, 0, '#ffffff', 9), bead(0.028, -0.07, 0.02, 0.21, '#33406a', 6), bead(0.028, 0.07, 0.02, 0.21, '#33406a', 6)],
  spoon: () => [tint(new THREE.SphereGeometry(0.17, 12, 7).scale(0.8, 1.1, 0.3).translate(0, 0.24, 0), '#d5dde6'), tint(new THREE.SphereGeometry(0.12, 10, 6).scale(0.8, 1.1, 0.2).translate(0, 0.24, 0.04), '#9aa6b4'), rod(0.03, 0.022, 0.5, 0, -0.38, 0, '#d5dde6', 7), bead(0.045, 0, -0.38, 0, '#d5dde6', 7)],
  hat: () => [tint(new THREE.ConeGeometry(0.2, 0.5, 12).translate(0, 0.12, 0), '#4a4fb8'), rod(0.34, 0.34, 0.035, 0, -0.14, 0, '#4a4fb8', 16), rod(0.21, 0.195, 0.07, 0, -0.11, 0, '#ffe27a', 12), tint(new THREE.OctahedronGeometry(0.06, 0).translate(0, 0.08, 0.14), '#ffe27a')],
  letter: () => [box(0.56, 0.38, 0.04, 0, 0, 0, '#f7f1e0'), box(0.33, 0.025, 0.02, 0, 0, 0.025, '#c8b88e').rotateZ(-0.6).translate(-0.13, 0.1, 0), box(0.33, 0.025, 0.02, 0, 0, 0.025, '#c8b88e').rotateZ(0.6).translate(0.13, 0.1, 0), rod(0.06, 0.06, 0.03, 0, 0, 0, '#d8402c', 10).rotateX(Math.PI / 2).translate(0, 0.02, 0.02)],
  knob: () => [bead(0.18, 0, 0, 0.14, '#e8b84a', 12), rod(0.07, 0.07, 0.16, 0, 0, 0, '#c9963a', 9).rotateX(Math.PI / 2).translate(0, 0, -0.06), rod(0.2, 0.2, 0.05, 0, 0, 0, '#e8b84a', 14).rotateX(Math.PI / 2).translate(0, 0, -0.1)],
  teapot: () => [tint(new THREE.SphereGeometry(0.24, 14, 9).scale(1.1, 0.9, 1).translate(0, -0.03, 0), '#f3f6ff'), tint(new THREE.TorusGeometry(0.13, 0.03, 5, 12).translate(-0.29, 0, 0), '#6a9ae0'), span({ x: 0.2, y: -0.08, z: 0 }, { x: 0.42, y: 0.14, z: 0 }, 0.045, '#f3f6ff', 7), rod(0.13, 0.1, 0.05, 0, 0.17, 0, '#6a9ae0', 12), bead(0.05, 0, 0.25, 0, '#6a9ae0', 7), tint(new THREE.TorusGeometry(0.255, 0.02, 4, 18).rotateX(Math.PI / 2).translate(0, -0.03, 0), '#6a9ae0')],
};
const shapeOf = (c: Catch): Shape => (c.kind === 'snack' ? c.snack : c.kind === 'scroll' || (c.kind === 'gold' && c.bottle) ? 'bottle' : c.kind === 'gold' ? 'coins' : c.junk);

/** The light of something under the cloud, coming along with its wake behind it; and the rings round a float. Laid flat on
    the cloud, and dark at its edge as well as bright in its middle: a glow alone can't be seen on white. */
function lightPaint(rings: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uK: { value: 0 }, uT: { value: 0 }, uHot: { value: new THREE.Color('#ffd84a') }, uEdge: { value: new THREE.Color('#5230dc') } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: rings
      ? `uniform float uK, uT; uniform vec3 uHot, uEdge; varying vec2 vAt;
void main() {
  float d = length(vAt);
  float a = 0.0;
  for (int i = 0; i < 2; i++) { float r = fract(uT * 0.45 + float(i) * 0.5); a += (1.0 - r) * (1.0 - smoothstep(0.0, 0.05, abs(d - r * 0.95))); }
  gl_FragColor = vec4(uEdge, a * uK * 0.5 * (1.0 - smoothstep(0.8, 1.0, d)));
  #include <colorspace_fragment>
}`
      : `uniform float uK, uT; uniform vec3 uHot, uEdge; varying vec2 vAt;
void main() {
  // (It's going toward +y: a round light, and a long tail either side of where it's been.)
  vec2 p = vAt - vec2(0.0, 0.45);
  float d = length(p * vec2(1.0, p.y > 0.0 ? 1.0 : 0.8));
  float back = max(0.0, -p.y);
  float arm = abs(abs(p.x) - back * 0.42);
  float tail = (1.0 - smoothstep(0.02, 0.05 + 0.07 * back, arm)) * smoothstep(0.05, 0.2, back) * (1.0 - smoothstep(0.7, 1.35, back));
  float shimmer = 0.85 + 0.15 * sin(uT * 13.0 + p.y * 22.0);
  float halo = 1.0 - smoothstep(0.08, 0.5, d), core = 1.0 - smoothstep(0.04, 0.24, d);
  vec3 c = mix(uEdge, uHot, max(core, tail * 0.35) * shimmer);
  gl_FragColor = vec4(c, clamp(halo * 0.85 + tail * 0.75, 0.0, 1.0) * uK);
  #include <colorspace_fragment>
}`,
  });
}

/** The same shape a bit fatter and inside out, for a dark edge round it. */
function inside(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const at = g.getAttribute('position');
  const out = g.getAttribute('normal');
  for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) + out.getX(i) * 0.05, at.getY(i) + out.getY(i) * 0.05, at.getZ(i) + out.getZ(i) * 0.05);
  const n = g.index!;
  for (let i = 0; i < n.count; i += 3) {
    const a = n.getX(i);
    n.setX(i, n.getX(i + 1));
    n.setX(i + 1, a);
  }
  return g;
}

const POINTS = 14;
/** Two lines, one ribbon. */
class Lines {
  readonly mesh: THREE.Mesh;
  private at = new Float32Array(2 * POINTS * 2 * 3);
  private attr: THREE.BufferAttribute;
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private side = new THREE.Vector3();
  constructor() {
    const g = new THREE.BufferGeometry();
    this.attr = new THREE.BufferAttribute(this.at, 3);
    this.attr.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.attr);
    const index: number[] = [];
    for (let l = 0; l < 2; l++) for (let i = 0; i < POINTS - 1; i++) {
      const n = (l * POINTS + i) * 2;
      index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
    g.setIndex(index);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3d4468', side: THREE.DoubleSide, transparent: true, opacity: 0.8, depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }
  /** One of them, from there to there, hanging down this far; or none. */
  draw(l: number, from: THREE.Vector3 | null, to: THREE.Vector3, sag: number, cam: THREE.Vector3) {
    const o = l * POINTS * 6;
    if (!from) {
      this.at.fill(0, o, o + POINTS * 6);
      this.attr.needsUpdate = true;
      return;
    }
    for (let i = 0; i < POINTS; i++) {
      const k = i / (POINTS - 1);
      this.a.lerpVectors(from, to, k);
      this.a.y -= sag * 4 * k * (1 - k);
      this.b.subVectors(to, from);
      this.b.y -= sag * 4 * (1 - 2 * k);
      this.side.subVectors(cam, this.a);
      // (No thinner for being further off: about the same on the screen all along it.)
      const w = 0.0016 * this.side.length();
      this.side.cross(this.b).normalize().multiplyScalar(w);
      const n = o + i * 6;
      this.at[n] = this.a.x + this.side.x;
      this.at[n + 1] = this.a.y + this.side.y;
      this.at[n + 2] = this.a.z + this.side.z;
      this.at[n + 3] = this.a.x - this.side.x;
      this.at[n + 4] = this.a.y - this.side.y;
      this.at[n + 5] = this.a.z - this.side.z;
    }
    this.attr.needsUpdate = true;
  }
}

/** How a rod's held: up from flat, by what's being done with it (radians). */
const RAISED = 0.72;
const slant = (f: Fish | null): number => {
  if (!f) return RAISED;
  const { stage, t } = f;
  if (stage === 'cast') return t < 0.34 ? RAISED + 1.6 * Math.min(1, t / 0.28) : 0.3 + 2 * Math.max(0, 1 - (t - 0.34) / 0.13);
  if (stage === 'bite') return 0.2 + 0.05 * Math.sin(t * 41);
  if (stage === 'pull') return t < 0.5 ? 1.35 : 1.35 + (RAISED - 1.35) * Math.min(1, (t - 0.5) / 0.6);
  if (stage === 'miss') return t < 0.3 ? 1.1 : RAISED;
  return stage === 'wake' ? 0.42 : 0.5;
};
/** When the float leaves the rod, and lands. */
const AWAY = 0.36;

type Say = (what: 'whoosh' | 'land' | 'wake' | 'bite' | 'hook' | 'catch' | 'cake' | 'bottle' | 'coins' | 'junk' | 'miss', x: number, z: number) => void;

export class DockView {
  readonly group = new THREE.Group();
  private skin = paint('#ffffff', { vertexColors: true, shininess: 40 });
  private rods: Record<RodId, Geo>;
  private floats: Record<RodId, Geo>;
  private shapes: Record<Shape, Geo>;
  private rod: THREE.Mesh;
  private float: THREE.Mesh;
  private prize: THREE.Mesh;
  private wake: THREE.Mesh<Geo, THREE.ShaderMaterial>;
  private rings: THREE.Mesh<Geo, THREE.ShaderMaterial>;
  /** Over the float, when it's time to pull. */
  private now: THREE.Mesh;
  private lines = new Lines();
  private theirs: THREE.Mesh;
  private bob: THREE.Mesh;
  private pitch = RAISED;
  private dip = 0;
  private stage = '';
  private cast = 0;
  /** What's come up, and how long it's been on its way. */
  private won: { t: number; junk: boolean } | null = null;
  private from = new THREE.Vector3();
  private rise = new THREE.Vector3();
  private tip = new THREE.Vector3();
  private at = new THREE.Vector3();
  private hand = new THREE.Vector3();
  private reedTip = new THREE.Vector3();
  private reedBob = new THREE.Vector3();
  private clock = 0;

  constructor(floor: (x: number, z: number) => number) {
    ({ rods: this.rods, floats: this.floats, shapes: this.shapes } = tackle ??= layOut());
    const mesh = (g: Geo) => new THREE.Mesh(g, this.skin);
    this.rod = mesh(this.rods.spare);
    this.rod.rotation.order = 'YXZ';
    this.float = mesh(this.floats.spare);
    this.prize = mesh(this.shapes.biscuit);
    this.rod.castShadow = this.prize.castShadow = true;
    const flat = (k: number, m: THREE.ShaderMaterial, order: number) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(k, k).rotateX(-Math.PI / 2).rotateY(Math.PI) as Geo, m);
      o.renderOrder = order;
      return o;
    };
    this.wake = flat(5.4, lightPaint(false), 2);
    const bang = [new THREE.CylinderGeometry(0.17, 0.09, 0.62, 10).translate(0, 0.62, 0), new THREE.SphereGeometry(0.12, 10, 7).translate(0, 0.12, 0)];
    this.now = new THREE.Mesh(mergeGeometries([...bang.map((g) => tint(g.clone(), '#ffb81c')), ...bang.map((g) => tint(inside(g), '#3a1606'))]), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.rings = flat(3.4, lightPaint(true), 1);
    this.theirs = mesh(rodGeometry('#8a6a48', false));
    this.theirs.rotation.order = 'YXZ';
    this.bob = mesh(floatGeometry('#5fd0a8'));
    this.group.add(buildDock(floor), this.rod, this.float, this.prize, this.wake, this.rings, this.lines.mesh, this.theirs, this.bob, this.now);
    this.reedBob.set(...this.over(62, -7.5));
    for (const o of [this.rod, this.float, this.prize, this.wake, this.rings, this.now]) o.visible = false;
  }
  /** (The tackle's kept for next time, but let go of by the graphics: whatever's been held up isn't all in the scene to be found.) */
  dispose() {
    for (const all of [this.rods, this.floats, this.shapes]) for (const g of Object.values(all)) g.dispose();
  }
  private over(along: number, side: number): [number, number, number] {
    const [x, z] = dockAt(along, side);
    return [x, 0.16, z];
  }
  /** A rod laid from that hand, that way round and up; and where its tip is. */
  private lay(o: THREE.Mesh, hand: THREE.Vector3, yaw: number, pitch: number, tip: THREE.Vector3) {
    o.position.copy(hand);
    o.rotation.set(-pitch, yaw, 0);
    tip.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(LONG).add(hand);
  }

  /** Reed's, that never seems to catch anything. */
  reed(hand: THREE.Vector3, yaw: number, near: boolean) {
    this.theirs.visible = this.bob.visible = near;
    if (!near) return;
    this.lay(this.theirs, hand, yaw, 0.5 + 0.03 * Math.sin(this.clock * 0.9), this.reedTip);
    this.bob.position.set(this.reedBob.x, this.reedBob.y + 0.05 * Math.sin(this.clock * 1.7), this.reedBob.z);
    this.bob.rotation.set(0.12 * Math.sin(this.clock * 1.3), 0, 0.12 * Math.cos(this.clock * 1.1));
  }

  /** (`hand`: where your right one is, with the rod in it; none, and it's put away. `left`: where what you catch goes.) */
  update(f: Fish | null, id: RodId | null, hand: THREE.Vector3 | null, left: THREE.Vector3 | null, yaw: number, dt: number, cam: THREE.Vector3, particles: Particles, say: Say) {
    this.clock += dt;
    const { rod, float, wake, rings, prize } = this;
    const out = !!hand && !!id;
    rod.visible = out;
    float.visible = out;
    const fresh = f && (f.stage !== this.stage || f.n !== this.cast);
    if (f && fresh) {
      if (f.stage === 'cast') this.won = null;
      if (f.stage === 'wait' && this.stage === 'cast') {
        say('land', f.x, f.z);
        particles.ring(f.x, 0.2, f.z, 12, 1.5, { life: 0.7, size: 0.4, grow: 0.7, color: '#ffffff', fadeTo: '#d8e2fa', alpha: 0.8, glow: false, drag: 2 });
      } else if (f.stage === 'wake') say('wake', f.wx, f.wz);
      else if (f.stage === 'bite') {
        say('bite', f.x, f.z);
        particles.burst(f.x, 0.2, f.z, 14, 2.6, { life: 0.6, size: 0.4, grow: 0.5, color: '#ffffff', fadeTo: '#cfdcf6', alpha: 0.9, glow: false, gravity: 5, drag: 1 });
        particles.burst(f.x, 0.3, f.z, 12, 3.4, { life: 0.5, size: 0.18, color: '#fff4b8', fadeTo: '#8a6aff', gravity: 5 });
      } else if (f.stage === 'miss') say('miss', f.x, f.z);
      else if (f.stage === 'pull') say('hook', f.x, f.z);
    }
    // (What it is isn't known till the moment after it's hooked.)
    if (f?.stage === 'pull' && f.got && (this.cast !== f.n || !this.won)) {
      this.won = { t: f.t, junk: f.got.kind === 'junk' };
      prize.geometry = this.shapes[shapeOf(f.got)];
      this.rise.set(f.x, 0, f.z);
      particles.burst(f.x, 0.3, f.z, 18, 3.6, { life: 0.7, size: 0.42, grow: 0.6, color: '#ffffff', fadeTo: '#cfdcf6', alpha: 0.9, glow: false, gravity: 5, drag: 1 });
      this.landed = false;
      this.kind = f.got;
    }
    if (f?.stage === 'cast' && f.t >= AWAY && this.flown !== f.n) {
      this.flown = f.n;
      say('whoosh', f.x, f.z);
    }
    this.stage = f?.stage ?? '';
    this.cast = f?.n ?? 0;

    if (out) {
      if (rod.geometry !== this.rods[id]) {
        rod.geometry = this.rods[id];
        float.geometry = this.floats[id];
      }
      const to = slant(f);
      this.pitch += (to - this.pitch) * (1 - Math.exp(-(f?.stage === 'cast' || f?.stage === 'pull' || f?.stage === 'bite' ? 26 : 9) * dt));
      this.lay(rod, hand, yaw, this.pitch, this.tip);
    }
    const lies = !!f && (f.stage === 'wait' || f.stage === 'wake' || f.stage === 'bite');
    const flies = f?.stage === 'cast' && f.t > AWAY;
    let sag = 0.5;
    if (out && lies) {
      this.dip += ((f.stage === 'bite' ? 1 : 0) - this.dip) * (1 - Math.exp(-20 * dt));
      // (It bobs; and shivers as whatever it is noses up to it.)
      const close = f.stage === 'wake' ? Math.max(0, 1 - Math.hypot(f.wx - f.x, f.wz - f.z) / 1.6) : 0;
      this.at.set(f.x, 0.14 + 0.05 * Math.sin(this.clock * 2.1) - 0.05 * close * Math.sin(this.clock * 19) - this.dip * (0.42 + 0.06 * Math.sin(this.clock * 30)), f.z);
      float.rotation.set(0.16 * Math.sin(this.clock * 1.6) + 0.5 * this.dip, 0, 0.16 * Math.cos(this.clock * 1.3));
      sag = 0.55 * (1 - this.dip);
    } else if (out && flies) {
      const k = Math.min(1, (f.t - AWAY) / (f.dur - AWAY));
      this.at.lerpVectors(this.tip, this.from.set(f.x, 0.14, f.z), k);
      this.at.y += 4 * k * (1 - k) * 1.9;
      float.rotation.set(k * 9, 0, k * 5);
      sag = 0.1;
      this.dip = 0;
    } else if (out) {
      // In hand: hung off the end of the rod, and swinging.
      this.dip = 0;
      const home = this.from.copy(this.tip);
      home.x += 0.05 * Math.sin(this.clock * 1.9);
      home.z += 0.05 * Math.cos(this.clock * 1.5);
      home.y -= 0.75;
      if (f?.stage === 'pull' && this.won) {
        this.at.copy(prize.position);
        this.at.y += 0.42;
      }
      else this.at.lerp(home, 1 - Math.exp(-(f ? 7 : 14) * dt));
      float.rotation.set(0, 0, 0.2 * Math.sin(this.clock * 1.9));
      sag = 0;
    }
    float.position.copy(this.at);
    this.hand.copy(this.at);
    this.hand.y += 0.44;
    this.lines.mesh.visible = out || this.theirs.visible;
    if (this.lines.mesh.visible) {
      this.lines.draw(0, out ? this.tip : null, this.hand, sag, cam);
      if (this.theirs.visible) {
        this.hand.copy(this.bob.position);
        this.hand.y += 0.44;
      }
      this.lines.draw(1, this.theirs.visible ? this.reedTip : null, this.hand, 0.5, cam);
    }

    // What's coming.
    const u = wake.material.uniforms;
    const coming = f?.stage === 'wake';
    const near = !!f && (coming || f.stage === 'bite');
    u.uK.value += ((near ? 1 : 0) - u.uK.value) * (1 - Math.exp(-(near ? 3.5 : 6) * dt));
    u.uT.value = this.clock;
    wake.visible = u.uK.value > 0.01;
    if (f && near) {
      const [dx, dz] = [f.wx - wake.position.x, f.wz - wake.position.z];
      if (this.shown !== f.n || !coming) wake.rotation.y = Math.atan2(f.x - f.wx, f.z - f.wz) || wake.rotation.y;
      else if (Math.hypot(dx, dz) > 0.002) {
        const turn = Math.atan2(dx, dz) - wake.rotation.y;
        wake.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-7 * dt));
      }
      this.shown = f.n;
      wake.position.set(f.wx, 0.09, f.wz);
      if (dt > 0 && Math.random() < dt * 16) particles.emit({ x: f.wx, y: 0.2, z: f.wz, vy: 0.9, spread: 0.35, life: 0.7, size: 0.14, color: '#fff4b8', fadeTo: '#8a6aff', drag: 1 });
    }
    const r = rings.material.uniforms;
    r.uK.value += ((lies ? (f.stage === 'bite' ? 1.8 : 0.8) : 0) - r.uK.value) * (1 - Math.exp(-5 * dt));
    r.uT.value = this.clock * (this.stage === 'bite' ? 3 : 1);
    rings.visible = r.uK.value > 0.01;
    this.now.visible = f?.stage === 'bite';
    if (f?.stage === 'bite') {
      const k = Math.min(1, f.t / 0.14);
      this.now.position.set(f.x, 0.75 + 0.08 * Math.sin(f.t * 22), f.z);
      this.now.scale.setScalar(k * (1.75 - 0.35 * k));
    }
    if (lies) rings.position.set(f.x, 0.07, f.z);

    // What you've caught: up out of the cloud and over to you, turning; held up a moment; and thrown back, if it's no use.
    prize.visible = !!this.won;
    if (!this.won || !left) return;
    const w = this.won;
    w.t += dt;
    const k = Math.min(1, w.t / 0.95);
    const thrown = w.junk ? Math.max(0, (w.t - 1.9) / 0.8) : 0;
    this.hand.copy(left);
    // (Up over your shoulder, where it can be seen from behind you.)
    this.hand.set(this.hand.x - Math.cos(yaw) * 1.05, this.hand.y + 1.3, this.hand.z + Math.sin(yaw) * 1.05);
    if (k < 1) {
      prize.position.lerpVectors(this.rise, this.hand, k);
      prize.position.y += 4 * k * (1 - k) * 2.3;
      prize.rotation.set(k * 7, k * 9, 0);
      if (dt > 0) particles.emit({ x: prize.position.x, y: prize.position.y, z: prize.position.z, spread: 0.4, life: 0.5, size: 0.18, color: '#ffffff', fadeTo: w.junk ? '#cfdcf6' : '#ffd24a', drag: 2 });
    } else if (thrown > 0) {
      prize.position.set(this.hand.x + Math.sin(yaw) * 8 * thrown, this.hand.y + 3.2 * thrown - 6.2 * thrown * thrown, this.hand.z + Math.cos(yaw) * 8 * thrown);
      prize.rotation.x += dt * 9;
    } else {
      if (!this.landed) {
        this.landed = true;
        const c = this.kind!;
        say(c.kind === 'junk' ? 'junk' : c.kind === 'gold' && !c.bottle ? 'coins' : c.kind === 'snack' ? (c.snack === 'biscuit' ? 'catch' : 'cake') : 'bottle', this.hand.x, this.hand.z);
        if (!w.junk) particles.burst(this.hand.x, this.hand.y, this.hand.z, c.kind === 'snack' && c.snack === 'biscuit' ? 12 : 30, 2.6, { life: 0.6, size: 0.2, color: '#fff4b8', fadeTo: '#ffb03a', drag: 2 });
      }
      prize.position.copy(this.hand);
      prize.position.y += 0.05 * Math.sin(this.clock * 3);
      prize.rotation.set(0.15, this.clock * 1.8, 0);
    }
    if (w.junk ? thrown >= 1 : w.t > 2.7) {
      if (w.junk) particles.ring(prize.position.x, 0.2, prize.position.z, 10, 1.6, { life: 0.6, size: 0.4, grow: 0.7, color: '#ffffff', alpha: 0.8, glow: false, drag: 2 });
      this.won = null;
      prize.visible = false;
    }
  }
  private landed = false;
  private flown = 0;
  private shown = 0;
  private kind: Catch | null = null;
}
