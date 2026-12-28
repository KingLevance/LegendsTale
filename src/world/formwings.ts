/* The wings a form has of its own: feathers for whoever's part bird or part angel, and four panes of gauze for a pixie. Solid
   things, one mesh a side, coloured at their corners. How they beat is the figure's affair (characters.ts), how you fly on
   them is wings.ts, and what it costs is in sim.ts. */
import * as THREE from 'three';
import type { OutfitId } from '../engine/types';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';

export type WingKind = 'gold' | 'sky' | 'gauze';
/** Who's got them. (A form that flies does it on these, whatever it's been made to look like: see scene.ts.) */
export const WINGS_OF: Partial<Record<OutfitId, WingKind>> = { seraph: 'gold', skywarden: 'sky', pixie: 'gauze' };
/** What the points of them draw through the air: the hot of it, and the colour it goes to. */
export const WING_LIGHT: Record<WingKind, [string, string]> = { gold: ['#fffbe6', '#ffd76a'], sky: ['#eaf8ff', '#5fb8ff'], gauze: ['#f4fff0', '#8fe8a8'] };
/** How big they are, and how fast they go. */
export const WING_WAY: Record<WingKind, { size: number; quick: number }> = { gold: { size: 0.95, quick: 1 }, sky: { size: 0.9, quick: 1.15 }, gauze: { size: 0.86, quick: 3 } };

export interface FormWings {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
  tips: THREE.Object3D[];
}

const LONG: Record<Exclude<WingKind, 'gauze'>, [string, string][]> = {
  // (From the root to the tip of each: the long ones, those behind them, and the short ones laid over the top.)
  gold: [['#fff6df', '#ffffff'], ['#fff1cf', '#fffaf0'], ['#f0bf4a', '#ffe39a']],
  sky: [['#2f6fd0', '#173a86'], ['#4f9cf0', '#2f6fd0'], ['#8fd0ff', '#5fb0f8']],
};
const [a, b, c] = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
/** Triangles out of points and the faces between them, shaded from one end's color to the other's by `up` (0..1 at each point). */
function made(points: number[][], faces: number[][], up: number[], from: string, to: string): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  a.set(from);
  b.set(to);
  g.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap((f) => f.flatMap((i) => points[i])), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(faces.flatMap((f) => f.flatMap((i) => c.copy(a).lerp(b, up[i]).toArray())), 3));
  g.computeVertexNormals();
  return g;
}
/** One feather, from its root up: a ridge down the middle, and thick enough to have a back. */
function feather(long: number, wide: number, [from, to]: [string, string]) {
  const p = [[0, 0, 0], [wide * 0.55, long * 0.25, 0], [wide * 0.5, long * 0.75, 0], [0, long, 0], [-wide * 0.3, long * 0.8, 0], [-wide * 0.35, long * 0.25, 0], [0, long * 0.5, wide * 0.22], [0, long * 0.5, -wide * 0.06]];
  const round = [0, 1, 2, 3, 4, 5];
  return made(p, [...round.map((i) => [i, (i + 1) % 6, 6]), ...round.map((i) => [(i + 1) % 6, i, 7])], p.map((q) => q[1] / long), from, to);
}
function feathered(kind: Exclude<WingKind, 'gauze'>, side: number): THREE.BufferGeometry {
  const all: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4();
  const put = (x: number, y: number, z: number, turn: number, long: number, wide: number, dye: [string, string]) => {
    const g = feather(long, wide, dye).scale(-side, 1, 1);
    // (Turned inside out by that, on the one side: put back.)
    if (side > 0) for (const at of [g.attributes.position, g.attributes.color, g.attributes.normal]) for (let i = 0; i < at.count; i += 3) for (let k = 0; k < 3; k++) {
      const was = at.getComponent(i, k);
      at.setComponent(i, k, at.getComponent(i + 1, k));
      at.setComponent(i + 1, k, was);
    }
    all.push(g.applyMatrix4(m.makeRotationZ(-side * turn).setPosition(side * x, y, z)));
  };
  // The arm goes up and out to the elbow, and on from there to the wrist.
  const [elbow, wrist] = [[0.62, 0.5], [1.25, 0.62]];
  const on = (u: number) => (u < 0.5 ? [elbow[0] * u * 2, elbow[1] * u * 2] : [elbow[0] + (wrist[0] - elbow[0]) * (u - 0.5) * 2, elbow[1] + (wrist[1] - elbow[1]) * (u - 0.5) * 2]);
  const [first, second, third] = LONG[kind];
  for (let i = 0; i < 9; i++) {
    const u = 1 - (i / 8) * 0.95;
    const [x, y] = on(u);
    put(x, y, -0.02 * i, 1.25 + (1 - u) * 1.75, 1.35 - 0.75 * (1 - u) + (i < 4 ? 0.12 * i : 0.3 - 0.1 * (i - 4)), 0.27, first);
  }
  for (let i = 0; i < 8; i++) {
    const u = 1 - (i / 7) * 0.95;
    const [x, y] = on(u);
    put(x, y + 0.03, 0.05, 1.35 + (1 - u) * 1.6, 0.72 - 0.28 * (1 - u), 0.24, second);
  }
  for (let i = 0; i < 7; i++) {
    const u = 1 - (i / 6) * 0.95;
    const [x, y] = on(u);
    put(x, y + 0.06, 0.09, 1.3 + (1 - u) * 1.4, 0.42, 0.2, third);
  }
  return mergeGeometries(all)!;
}
/** Two panes a side, the upper one the larger, each with its veins. */
function gauze(side: number): THREE.BufferGeometry {
  const pane = (turn: number, long: number, wide: number, z: number) => {
    const p: number[][] = [[0, long * 0.42, 0.05]];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const v = i / n;
      const w = v < 0.5 ? v * 2 : 2 - v * 2;
      p.push([(v < 0.5 ? 1 : -0.62) * wide * Math.sin(Math.PI * w ** 1.25) ** 0.8 * 0.5, long * (0.5 - 0.5 * Math.cos(Math.PI * w)), 0]);
    }
    const skin = made(p, Array.from({ length: n }, (_, i) => [0, i + 1, i + 2]), p.map((q, i) => (i ? 1 : 0.1)), '#a4f0b8', '#f0ffe4');
    const vein = (x: number, y: number, thick: number) => made([[-thick, 0, 0.055], [thick, 0, 0.055], [x, y, 0.03]], [[0, 1, 2]], [0, 0, 1], '#3fae74', '#c8f7a8');
    return [skin, vein(0, long * 0.97, 0.03), vein(wide * 0.36, long * 0.62, 0.022), vein(-wide * 0.24, long * 0.62, 0.022)].map((g) => g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-turn).setPosition(0, 0, z)));
  };
  const all = [...pane(0.95, 1.75, 0.95, 0), ...pane(2.05, 1.2, 0.72, -0.04)];
  if (side < 0) for (const g of all) g.scale(-1, 1, 1);
  return mergeGeometries(all)!;
}

const shapes = new Map<string, THREE.BufferGeometry>();
export function formWings(kind: WingKind): FormWings {
  const mat = paint('#ffffff', { side: THREE.DoubleSide, flatShading: true, shininess: 12, ...(kind === 'gauze' && { transparent: true, opacity: 0.74, depthWrite: false, forceSinglePass: true }) });
  mat.vertexColors = true;
  // (Bright at dusk too: they're half made of light.)
  mat.emissive.set(kind === 'sky' ? '#0c1c38' : kind === 'gold' ? '#4a3c20' : '#2c5c40');
  const group = new THREE.Group();
  const halves: THREE.Group[] = [];
  const tips: THREE.Object3D[] = [];
  for (const side of [1, -1]) {
    const key = `${kind}${side}`;
    if (!shapes.has(key)) shapes.set(key, kind === 'gauze' ? gauze(side) : feathered(kind, side));
    const mesh = new THREE.Mesh(shapes.get(key), mat);
    mesh.frustumCulled = false;
    mesh.castShadow = kind !== 'gauze';
    const half = new THREE.Group();
    half.add(mesh);
    half.position.x = side * 0.08;
    const tip = new THREE.Object3D();
    if (kind === 'gauze') tip.position.set(side * 1.42, 1.0, 0);
    else tip.position.set(side * 2.5, 1.0, 0);
    half.add(tip);
    tips.push(tip);
    halves.push(half);
    group.add(half);
  }
  return { group, left: halves[0], right: halves[1], tips };
}
