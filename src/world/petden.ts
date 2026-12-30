/* The Pet Room as it's drawn: a round room off Lantern House's hall with eight beds round it, each made for one of the pets by
   somebody who'd met them; the counter Mr. Tuck keeps it from; and a ball. (Where everything is, and what they do in it, is
   in petroom.ts.) Whatever stands still is two drawings, as in the rest of the house, and the ball's a third. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ELEMENT_COLOR } from '../engine/content';
import { PET_ELEMENT, PET_KINDS, type PetKind } from '../engine/pets';
import { paint } from './art';
import { crest } from './crest';
import { box, rod, tint } from './blocks';
import type { Glow } from './lighting';
import { against, bead, CREAM, DARK, DOORS, type Geo, GOLD, inside, lamp, paw, shade, TAU, WOOD } from './lodge';
import { BALL_R, BED_AT, BED_OUT, BOX, COUNTER_Z, type Den, PAD, PERCH, PETS_R, SWING, TUCK_AT } from './petroom';

const R = PETS_R + 0.3;
const HIGH = 5.8;
/** How high the ring of lamps hangs. */
const LAMPS = HIGH + 0.7;
const GREEN = '#3f8f74';
const flat = (g: Geo, y: number, c: string, x = 0, z = 0) => tint(g.rotateX(-Math.PI / 2).translate(x, y, z), c);
const stone = (r: number, x: number, y: number, z: number, c: string, n: number) => tint(new THREE.IcosahedronGeometry(r, 0).scale(1.15, 0.8, 1).rotateY(n * 1.7).rotateZ(n * 0.6).translate(x, y, z), c, 0.75);
const flower = (x: number, y: number, z: number, r: number, c: string, lean = 0): Geo[] => [
  rod(0.03, 0.02, y, 0, 0, 0, '#5a9a48', 5).translate(x, 0, z),
  ...Array.from({ length: 8 }, (_, i) => tint(new THREE.SphereGeometry(r * 0.34, 5, 4).scale(1, 1.7, 0.4).translate(0, r * 0.72, 0).rotateZ((i / 8) * TAU).rotateX(lean).translate(x, y, z), c)),
  tint(new THREE.SphereGeometry(r * 0.46, 8, 6).scale(1, 1, 0.55).rotateX(lean).translate(x, y, z + 0.02), '#7a4a26'),
];

/** What's in each one's corner, with its bed in the middle of it, facing you: the wall's four behind. */
const CORNER: Record<PetKind, (l: Geo[], g: Geo[]) => void> = {
  // The hearth. He's as near to it as he can get without being in it.
  emberbear: (l, g) => {
    l.push(box(4.2, 3, 0.9, 0, 1.5, -3.5, '#b09a8c', 0.8), box(4.8, 0.26, 1.3, 0, 3.05, -3.4, CREAM), box(2.4, 1.9, 0.12, 0, 1, -3.02, '#2a1a18'), box(1.9, 2.2, 0.8, 0, 4.2, -3.6, '#b09a8c'), box(3, 0.14, 1, 0, 0.07, -2.6, '#8a7a72'));
    for (const [x, h, w, c] of [[-0.6, 1, 0.36, '#ff8a2a'], [0, 1.5, 0.5, '#ffb03a'], [0.6, 0.95, 0.36, '#ff8a2a'], [0, 0.85, 0.3, '#fff0a8']] as const) g.push(tint(new THREE.ConeGeometry(w, h, 7).translate(x, 0.2 + h / 2, c === '#fff0a8' ? -2.75 : -2.85), c));
    // (Coal, all round the edge of it, some of it still going.)
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU;
      if (Math.cos(a) > 0.72) continue;
      l.push(stone(0.15 + ((i * 5) % 4) * 0.025, Math.sin(a) * PAD, 0.12, Math.cos(a) * PAD, i % 3 ? '#3a3032' : '#574a4a', i));
      if (i % 3 === 0) g.push(tint(new THREE.IcosahedronGeometry(0.075, 0).translate(Math.sin(a) * (PAD - 0.14), 0.2, Math.cos(a) * (PAD - 0.14)), '#ff7a2a'));
    }
    l.push(rod(0.24, 0.32, 0.5, -2.3, 0, -2.3, '#8f9aa8', 12), tint(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 12).translate(-2.3, 0.44, -2.3), '#6fb8e0'), tint(new THREE.TorusGeometry(0.3, 0.025, 4, 14, Math.PI).translate(-2.3, 0.5, -2.3), DARK));
  },
  // Ice, and eleven socks.
  rimehare: (l) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      l.push(box(0.62, 0.5, 0.7, 0, 0, 0, i % 2 ? '#cfeaf8' : '#a9d6ee', 0.9).rotateZ(a - Math.PI / 2).translate(Math.cos(a) * 1.75, 0.2 + Math.sin(a) * 1.9, -2.3));
    }
    for (const [x, h] of [[-2.6, 1.5], [-2.2, 0.9], [2.4, 1.2], [2.8, 0.7]]) l.push(tint(new THREE.ConeGeometry(0.28, h, 5).translate(x, h / 2, -2.5), '#bfe6f8', 0.8));
    for (let i = 0; i < 11; i++) {
      const a = 0.95 + (i / 10) * (TAU - 1.9);
      const c = ['#d8564a', '#f3e4c6', '#4f8f5a', '#e0ad4a', '#8a5aa8', '#3f7fa8'][(i * 5) % 6];
      const sock = [box(0.2, 0.14, 0.42, 0, 0.13, 0.1, c), box(0.2, 0.36, 0.17, 0, 0.2, -0.13, c), box(0.23, 0.08, 0.2, 0, 0.36, -0.13, '#ffffff')];
      l.push(...sock.map((o) => o.rotateY(i * 2.1).rotateZ(((i % 3) - 1) * 0.3).translate(Math.sin(a) * PAD, 0.02, Math.cos(a) * PAD)));
    }
    // (And Bim's wig.)
    for (let i = 0; i < 9; i++) l.push(bead(0.13, 1.5 + Math.sin(i * 2.4) * 0.17, 0.16 + (i % 3) * 0.09, -0.95 + Math.cos(i * 2.4) * 0.17, i % 2 ? '#ec7fa6' : '#f39abb', 7));
  },
  // A cloud of his own, and jars to keep what falls out of it.
  skyray: (l, g) => {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      const r = 0.34 + ((i * 7) % 5) * 0.045;
      l.push(tint(new THREE.SphereGeometry(r, 9, 7).scale(1.2, 0.72, 1).translate(Math.sin(a) * (PAD - 0.05), 0.16, Math.cos(a) * (PAD - 0.05)), i % 3 ? '#c9cde6' : '#e8eaf6', 0.72));
    }
    for (let i = 0; i < 7; i++) l.push(tint(new THREE.SphereGeometry(0.5, 9, 7).scale(1.25, 0.5, 1).translate(Math.sin(i * 0.9) * 0.85, 0.12, Math.cos(i * 0.9) * 0.85), i % 2 ? '#b4b9d8' : '#d5d9ee', 0.75));
    l.push(rod(0.06, 0.05, 3.6, -2.5, 0, -2.7, GOLD, 7), bead(0.16, -2.5, 3.65, -2.7, GOLD), rod(0.4, 0.4, 0.12, -2.5, 0, -2.7, DARK, 12));
    l.push(box(2.9, 0.1, 0.6, 0.6, 1.1, -3.4, WOOD), box(2.9, 0.1, 0.6, 0.6, 2, -3.4, WOOD));
    for (const x of [-0.8, 2]) l.push(box(0.12, 2.5, 0.55, x, 1.25, -3.4, DARK));
    for (let i = 0; i < 8; i++) {
      const [x, y] = [-0.45 + (i % 4) * 0.7, i < 4 ? 1.15 : 2.05];
      const bright = (i * 5) % 3;
      g.push(tint(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 9).translate(x, y + 0.2, -3.35), ['#7f86d8', '#b9b4ff', '#fdf7c0'][bright]));
      l.push(rod(0.13, 0.13, 0.09, x, y + 0.4, -3.35, GOLD, 9));
    }
  },
  // A perch, with every book there is behind it.
  starowl: (l, g) => {
    for (const x of [-1.05, 1.05]) l.push(rod(0.08, 0.06, PERCH + 0.25, x, 0, 0, DARK, 7), bead(0.12, x, PERCH + 0.3, 0, GOLD), rod(0.3, 0.26, 0.08, x, 0.05, 0, DARK, 10));
    l.push(tint(new THREE.CylinderGeometry(0.055, 0.055, 2.1, 8).rotateZ(Math.PI / 2).translate(0, PERCH - 0.055, 0), WOOD));
    l.push(box(4.6, 3.5, 0.5, 0, 1.75, -3.5, DARK), box(4.9, 0.18, 0.7, 0, 3.55, -3.45, GOLD));
    for (let r = 0; r < 4; r++) {
      const y = 0.2 + r * 0.82;
      l.push(box(4.4, 0.07, 0.6, 0, y, -3.4, WOOD));
      let x = -2.12;
      for (let k = 0; x < 2; k++) {
        const n = k * 7 + r * 11;
        const [w, tall] = [0.14 + (n % 3) * 0.045, 0.45 + ((n * 5) % 5) * 0.04];
        if (n % 9) l.push(box(w, tall, 0.1, x + w / 2, y + tall / 2 + 0.03, -3.18, DOORS[(n * 3) % DOORS.length], 0.8));
        x += w + 0.025;
      }
    }
    // (She's part-way through these.)
    for (let k = 0; k < 6; k++) l.push(box(0.62, 0.11, 0.46, 0, 0, 0, DOORS[(k * 3 + 1) % DOORS.length]).rotateY(((k * 7) % 5) * 0.16 - 0.3).translate(1.7, 0.1 + k * 0.11, -1.3));
    for (let i = 0; i < 9; i++) g.push(flat(new THREE.CircleGeometry(0.05 + (i % 3) * 0.03, 4), 0.075, '#ffe9b0', Math.sin(i * 2.4) * (0.4 + (i % 4) * 0.3), Math.cos(i * 2.4) * (0.4 + (i % 4) * 0.3)));
  },
  // Rocks to be one of.
  slatepangolin: (l, g) => {
    for (let i = 0; i < 24; i++) {
      const a = 0.75 + (i / 23) * (TAU - 1.5);
      l.push(stone(0.18 + ((i * 7) % 5) * 0.045, Math.sin(a) * PAD, 0.13, Math.cos(a) * PAD, ['#7d8a8c', '#98a3a0', '#6a7478'][i % 3], i));
    }
    for (const [x, y, z, r, c] of [[-1.7, 0.55, -2.5, 0.85, '#7d8a8c'], [-0.6, 0.75, -2.9, 1.1, '#6a7478'], [0.8, 0.6, -2.8, 0.9, '#98a3a0'], [1.9, 0.4, -2.4, 0.65, '#7d8a8c'], [-0.1, 1.65, -3.1, 0.7, '#98a3a0'], [1.2, 1.3, -3.2, 0.55, '#6a7478']] as const) l.push(stone(r, x, y, z, c, x * 9 + 3));
    for (const [x, y, z, s] of [[-1.2, 1.25, -2.2, 0.17], [0.3, 1.1, -2.15, 0.21], [1.45, 0.95, -2.2, 0.14], [0.35, 2.2, -2.85, 0.16]]) g.push(tint(new THREE.OctahedronGeometry(s, 0).scale(0.8, 1.6, 0.8).rotateZ(x * 0.5).translate(x, y, z), '#5fe8c0'));
    for (let i = 0; i < 20; i++) l.push(stone(0.06, Math.sin(i * 2.4) * (0.3 + (i % 5) * 0.25), 0.07, Math.cos(i * 2.4) * (0.3 + (i % 5) * 0.25), i % 2 ? '#a8b0ac' : '#8a9592', i));
  },
  // A swing, a window that won't stay shut, and Hob's hat. (He knows.)
  windsprite: (l, g) => {
    for (const x of [-0.62, 0.62]) l.push(rod(0.025, 0.025, HIGH + 1.5 - SWING, x, SWING - 0.04, 0, CREAM, 5));
    l.push(box(1.5, 0.08, 0.5, 0, SWING - 0.05, 0, WOOD));
    g.push(tint(new THREE.CircleGeometry(1.05, 28).translate(0, 2.5, -3.6), '#a8e6f0'), tint(new THREE.CircleGeometry(0.3, 14).scale(1.7, 0.7, 1).translate(0.3, 2.75, -3.58), '#ffffff'), tint(new THREE.CircleGeometry(0.24, 14).scale(1.8, 0.7, 1).translate(-0.35, 2.25, -3.58), '#ffffff'));
    l.push(tint(new THREE.TorusGeometry(1.08, 0.12, 6, 28).translate(0, 2.5, -3.56), CREAM), box(0.07, 2.1, 0.07, 0, 2.5, -3.55, CREAM), box(2.1, 0.07, 0.07, 0, 2.5, -3.55, CREAM));
    // (Blown in, and sideways.)
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) l.push(box(0.3, 2.5 - k * 0.12, 0.05, s * (1.15 + k * 0.27), 2.55 + k * 0.1, -3.4 + Math.sin(k * 1.3) * 0.16 + k * 0.1, k % 2 ? '#8fd6b4' : '#b5ead0'));
    l.push(rod(0.05, 0.05, 1.5, -1.75, 0, -1.7, DARK, 7), rod(0.3, 0.26, 0.07, -1.75, 0, -1.7, DARK, 10), rod(0.5, 0.5, 0.05, -1.75, 1.5, -1.7, '#dcbb6a', 16), rod(0.27, 0.22, 0.28, -1.75, 1.54, -1.7, '#dcbb6a', 12), rod(0.28, 0.27, 0.07, -1.75, 1.56, -1.7, '#6f8f86', 12));
    for (const [x, z, c] of [[1.65, -1.5, '#d8564a'], [2.05, -1.9, '#e0ad4a']] as const) {
      l.push(rod(0.03, 0.03, 1, x, 0, z, CREAM, 5));
      for (let i = 0; i < 4; i++) l.push(tint(new THREE.CircleGeometry(0.28, 3).translate(0.16, 0.1, 0).rotateZ((i / 4) * TAU).translate(x, 1.02, z + 0.05), i % 2 ? c : '#ffffff'));
    }
  },
  // Somewhere dark, with a box in it.
  umbercat: (l) => {
    const VELVET = '#4a2f6e';
    l.push(box(5, 3.7, 0.1, 0, 1.85, -3.4, '#241a38'), box(5.2, 0.5, 2, 0, 3.7, -2.7, VELVET), box(5.3, 0.1, 2.1, 0, 3.46, -2.7, GOLD));
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) l.push(rod(0.2, 0.15, 3.4, s * (2.35 - k * 0.24 * (k > 2 ? 0.5 : 1)), 0, -1.85 - k * 0.36, k % 2 ? VELVET : shade(VELVET, 0.78), 7));
    l.push(tint(new THREE.TorusGeometry(PAD - 0.08, 0.2, 7, 26, Math.PI * 1.45).rotateX(Math.PI / 2).rotateY(-Math.PI * 0.225).scale(1, 1, 1).translate(0, 0.17, 0), VELVET, 0.8));
    const crate = [box(1.05, 0.06, 0.85, 0, 0.03, 0, '#b98a5a'), box(1.05, 0.55, 0.05, 0, 0.28, -0.42, '#c99a68'), box(0.05, 0.55, 0.85, -0.52, 0.28, 0, '#b98a5a'), box(0.05, 0.55, 0.85, 0.52, 0.28, 0, '#b98a5a'), box(1.05, 0.32, 0.05, 0, 0.16, 0.42, '#c99a68')];
    l.push(...crate.map((o) => o.rotateY(0.4).translate(1.35, 0, -2.45)));
    // (He collects them.)
    for (const [x, y, z] of [[-1.5, 0, -2.3], [-1.45, 0.07, -2.3], [-1.5, 0.14, -2.32], [-2, 0, -1.95]]) l.push(rod(0.17, 0.28, 0.07, x, y, z, CREAM, 14), rod(0.2, 0.2, 0.01, x, y + 0.065, z, '#8fc0d8', 12));
  },
  // A patch of sun, and what's come up in it.
  dawnfawn: (l, g) => {
    const arch = new THREE.Shape().moveTo(-1.35, 0).lineTo(1.35, 0).lineTo(1.35, 1.9).absarc(0, 1.9, 1.35, 0, Math.PI, false) as THREE.Shape;
    g.push(tint(new THREE.ShapeGeometry(arch, 16).translate(0, 0.95, -3.55), '#ffeeb4'), tint(new THREE.CircleGeometry(0.62, 24).translate(0.3, 2.9, -3.53), '#ffffff'), tint(new THREE.CircleGeometry(1.2, 20, 0.35, Math.PI - 0.7).scale(1.2, 0.5, 1).translate(0, 0.72, -3.52), '#a5d678'));
    l.push(tint(new THREE.TorusGeometry(1.42, 0.13, 6, 20, Math.PI).translate(0, 2.85, -3.5), CREAM), box(3.2, 0.18, 0.55, 0, 0.9, -3.4, CREAM), box(0.07, 3.2, 0.07, 0, 2.5, -3.48, CREAM), box(2.7, 0.07, 0.07, 0, 2.6, -3.48, CREAM));
    for (const x of [-1.42, 1.42]) l.push(box(0.24, 1.95, 0.26, x, 1.9, -3.5, CREAM));
    for (const [x, y, z, r] of [[-2.3, 2.3, -3, 0.42], [-1.75, 1.6, -2.6, 0.34], [2.25, 2.5, -3, 0.44], [1.8, 1.5, -2.5, 0.32], [-2.75, 1.4, -2.4, 0.3]]) l.push(...flower(x, y, z, r, '#ffc93a', 0.2));
    for (let i = 0; i < 40; i++) {
      const a = 0.62 + ((i * 0.618) % 1) * (TAU - 1.24);
      const [x, z] = [Math.sin(a) * (PAD - 0.05 + (i % 3) * 0.09), Math.cos(a) * (PAD - 0.05 + (i % 3) * 0.09)];
      if (i % 2) l.push(tint(new THREE.ConeGeometry(0.09, 0.34, 4).translate(x, 0.17, z), i % 4 === 1 ? '#6fae4e' : '#8cc664'));
      else l.push(bead(0.075, x, 0.3, z, ['#ffffff', '#ffc4d6', '#ffe27a'][i % 3], 6), rod(0.012, 0.012, 0.28, x, 0, z, '#5a9a48', 4));
    }
    g.push(flat(new THREE.CircleGeometry(1.15, 26), 0.075, '#d9e58c'));
  },
};
const PADS: Record<PetKind, string> = { emberbear: '#6a4038', rimehare: '#dff2fb', skyray: '#8f96c4', starowl: '#3b3272', slatepangolin: '#7f8d88', windsprite: '#a5dcc4', umbercat: '#38264f', dawnfawn: '#9acb68' };

export class PetRoom {
  readonly group = new THREE.Group();
  readonly glow: Glow;
  private power = 13;
  private ball: THREE.Mesh;
  private axis = new THREE.Vector3();

  constructor() {
    const lit: Geo[] = [];
    const glows: Geo[] = [];
    const at = (a: number, g: Geo, out: number) => against(g, a, out);
    // The floor: boards, run on under the wall; and the rug they play on.
    for (let i = 0; i < 26; i++) {
      const x = -R + ((i + 0.5) / 26) * 2 * R;
      const near = Math.max(0, Math.abs(x) - R / 26);
      lit.push(box((2 * R) / 26 - 0.03, 0.04, 2 * Math.sqrt(R * R - near * near), x, -0.02, 0, shade('#c4946a', 0.9 + ((i * 7) % 5) * 0.04)));
    }
    lit.push(flat(new THREE.CircleGeometry(R + 0.2, 40), -0.05, DARK));
    for (const [r0, r1, c] of [[0, 5.5, GREEN], [5.5, 5.8, GOLD], [5.8, 6.75, '#f0dfba'], [6.75, 7, GOLD]] as const) lit.push(flat(new THREE.RingGeometry(r0, r1, 48), 0.02, c));
    lit.push(...paw(3.3, 0, 0.1, 0, '#6fb698').map((g) => g.rotateX(-Math.PI / 2).scale(1, 0.1, 1).translate(0, 0.026, 0)));
    // The walls: panelled as high as a grown bear can reach, and prints going all the way round. (The house did those as well.)
    lit.push(inside(new THREE.CylinderGeometry(R, R, HIGH, 48, 1, true).translate(0, HIGH / 2, 0), '#e6cfa4', 0.85), inside(new THREE.CylinderGeometry(R - 0.08, R - 0.08, 1.3, 48, 1, true).translate(0, 0.65, 0), WOOD));
    for (const [y, r, c] of [[1.3, 0.08, DARK], [HIGH, 0.18, DARK], [0.08, 0.12, DARK]] as const) lit.push(tint(new THREE.TorusGeometry(R - 0.06, r, 5, 48).rotateX(Math.PI / 2).translate(0, y, 0), c));
    for (let i = 0; i < 38; i++) lit.push(...paw(0.27, 0, 0, 0, '#a86f3e', 0.02, 7).map((g) => at((i / 38) * TAU, g.rotateZ(-Math.PI / 2 + (i % 2 ? 0.25 : -0.25)).translate(0, 1.85 + (i % 2) * 0.55, 0), R - 0.06)));
    // The roof, and its beams, and the lamps off the middle of it.
    lit.push(inside(new THREE.ConeGeometry(R + 0.1, 3.4, 48, 1, true).translate(0, HIGH + 1.7, 0), '#5f8f86', 1));
    for (let i = 0; i < 8; i++) lit.push(tint(new THREE.CylinderGeometry(0.11, 0.11, Math.hypot(R, 3.4), 5).rotateZ(Math.atan2(R, 3.4)).translate(-R / 2, HIGH + 1.64, 0).rotateY((i / 8) * TAU + 0.39), DARK));
    lit.push(rod(0.04, 0.04, 2.6, 0, LAMPS, 0, GOLD, 5), tint(new THREE.TorusGeometry(2.1, 0.07, 5, 30).rotateX(Math.PI / 2).translate(0, LAMPS, 0), GOLD), box(4.2, 0.06, 0.06, 0, LAMPS, 0, GOLD), box(0.06, 0.06, 4.2, 0, LAMPS, 0, GOLD));
    for (let i = 0; i < 8; i++) lamp(lit, glows, Math.sin((i / 8) * TAU) * 2.1, LAMPS + 0.32, Math.cos((i / 8) * TAU) * 2.1, 1.45);

    // The eight beds: each with its corner behind it, its own sign over it, and a bowl.
    for (const kind of PET_KINDS) {
      const a = BED_AT[kind];
      const color = ELEMENT_COLOR[PET_ELEMENT[kind]];
      const [l, g]: [Geo[], Geo[]] = [[], []];
      CORNER[kind](l, g);
      l.push(rod(PAD + 0.05, PAD, 0.06, 0, 0, 0, PADS[kind], 30));
      l.push(rod(0.17, 0.26, 0.13, 1.5, 0, 1.35, color, 14), rod(0.21, 0.21, 0.01, 1.5, 0.125, 1.35, '#8a5a34', 12));
      for (const o of l) lit.push(at(a, o, BED_OUT));
      for (const o of g) glows.push(at(a, o, BED_OUT));
      lit.push(at(a, tint(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 26).rotateX(Math.PI / 2).translate(0, 4.5, 0.12), CREAM), R), at(a, tint(new THREE.TorusGeometry(0.62, 0.07, 6, 26).translate(0, 4.5, 0.17), GOLD), R));
      lit.push(at(a, tint(crest(PET_ELEMENT[kind]).clone().scale(0.42, 0.42, 0.42).translate(0, 4.5, 0.2), color), R));
    }

    // The counter: a bell, a book for them to sign, and eight keys on the wall, for eight guests with no pockets.
    const C = COUNTER_Z;
    lit.push(box(4, 1, 0.95, 0, 0.5, C, WOOD, 0.8), box(4.3, 0.13, 1.25, 0, 1.06, C, DARK), box(4.02, 0.08, 0.99, 0, 0.9, C, GOLD), box(4.05, 0.1, 1, 0, 0.05, C, DARK));
    for (const x of [-1.35, 1.35]) lit.push(box(1.05, 0.62, 0.05, x, 0.5, C + 0.48, shade(WOOD, 1.15)));
    lit.push(...paw(0.36, 0, 0.46, C + 0.5, GOLD), box(1.5, BOX, 1.1, 0, BOX / 2, TUCK_AT[1], WOOD));
    lit.push(rod(0.17, 0.17, 0.03, 0.75, 1.13, C + 0.25, DARK, 14), tint(new THREE.SphereGeometry(0.14, 14, 7, 0, TAU, 0, Math.PI / 2).translate(0.75, 1.16, C + 0.25), GOLD), bead(0.03, 0.75, 1.32, C + 0.25, GOLD, 6));
    for (const s of [-1, 1]) lit.push(box(0.42, 0.03, 0.56, s * 0.21, 0, 0, '#fff6dc').rotateZ(s * 0.08).rotateX(0.12).translate(-0.5, 1.17, C + 0.15));
    lit.push(tint(new THREE.ConeGeometry(0.04, 0.42, 4).rotateZ(-0.5).translate(-0.02, 1.32, C - 0.1), '#ffffff'));
    lamp(lit, glows, -1.6, 1.42, C, 1.3);
    const back = (g: Geo) => at(Math.PI, g, R - 0.2);
    lit.push(back(box(4.4, 2.3, 0.14, 0, 2.6, 0.1, DARK)), back(box(4.65, 0.16, 0.3, 0, 3.78, 0.15, GOLD)), back(box(4.65, 0.16, 0.3, 0, 1.42, 0.15, GOLD)));
    PET_KINDS.forEach((kind, i) => {
      const [x, y] = [-1.5 + (i % 4), i < 4 ? 3.42 : 2.36];
      const c = ELEMENT_COLOR[PET_ELEMENT[kind]];
      lit.push(back(bead(0.055, x, y, 0.22, GOLD, 6)), back(tint(new THREE.TorusGeometry(0.12, 0.035, 5, 14).translate(x, y - 0.14, 0.24), GOLD)), back(box(0.06, 0.42, 0.05, x, y - 0.46, 0.24, GOLD)), back(box(0.17, 0.06, 0.05, x + 0.07, y - 0.62, 0.24, GOLD)), back(box(0.24, 0.3, 0.05, x - 0.26, y - 0.34, 0.24, c)));
    });

    // Either side of the door: blankets, snacks, and somewhere to sit and put your boots back on.
    const near = (a: number, g: Geo) => at(a, g, R - 0.35);
    lit.push(near(-0.3, box(2.2, 2.5, 0.6, 0, 1.25, 0, DARK)));
    for (let r = 0; r < 3; r++) {
      lit.push(near(-0.3, box(2, 0.68, 0.1, 0, 0.55 + r * 0.76, 0.27, shade(WOOD, 0.8))));
      for (let k = 0; k < 6; k++) lit.push(near(-0.3, box(0.56, 0.13, 0.4, -0.62 + (k % 3) * 0.62, 0.3 + r * 0.76 + Math.floor(k / 3) * 0.15, 0.3, DOORS[(k * 3 + r * 5) % DOORS.length])));
    }
    lit.push(near(0.3, box(2.3, 0.14, 0.7, 0, 0.62, 0.1, WOOD)), near(0.3, box(2.1, 0.16, 0.6, 0, 0.75, 0.1, GREEN)), ...[-0.95, 0.95].map((x) => near(0.3, box(0.14, 0.6, 0.6, x, 0.3, 0.1, DARK))));
    lit.push(near(0.3, box(0.34, 0.42, 0.2, -0.45, 0.24, 0.1, '#7a4f30')), near(0.3, box(0.34, 0.42, 0.2, 0, 0.24, 0.1, '#7a4f30')));
    // The door, with its flaps.
    const door = (g: Geo) => at(0, g, R - 0.3);
    lit.push(door(box(2.7, 2.9, 0.2, 0, 1.45, 0, GREEN, 0.82)), door(box(3.4, 0.26, 0.42, 0, 3.02, 0, CREAM)), door(bead(0.1, 1.08, 1.75, 0.2, GOLD)));
    for (const x of [-1.52, 1.52]) lit.push(door(box(0.3, 3, 0.36, x, 1.5, 0, CREAM)));
    for (const [x, w, h] of [[-0.47, 1.35, 1.95], [0.5, 0.42, 0.55], [0.95, 0.26, 0.32]]) lit.push(door(box(w + 0.12, h + 0.08, 0.06, x, h / 2 + 0.08, 0.1, GOLD)), door(box(w, h, 0.06, x, h / 2 + 0.08, 0.13, shade(GREEN, 0.62))));

    const mesh = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    mesh.receiveShadow = true;
    this.group.add(mesh, new THREE.Mesh(mergeGeometries(glows)!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    // The ball.
    const skin = new THREE.SphereGeometry(BALL_R, 18, 12).toNonIndexed();
    const p = skin.getAttribute('position');
    const paints = ['#e2574c', '#fff3d6', '#3f9ab8', '#fff3d6', '#f0b83c', '#fff3d6'].map((c) => new THREE.Color(c));
    const colors = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
      const [x, z] = [p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)];
      const c = paints[Math.floor(((Math.atan2(x, z) / TAU + 1) % 1) * 6)];
      for (let k = 0; k < 3; k++) c.toArray(colors, (i + k) * 3);
    }
    skin.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.ball = new THREE.Mesh(skin, mesh.material);
    this.ball.castShadow = true;
    this.group.add(this.ball);
    const fire = BED_AT.emberbear;
    this.glow = { x: Math.sin(fire) * (BED_OUT + 2.4), y: 1.5, z: Math.cos(fire) * (BED_OUT + 2.4), color: '#ffa04a', power: this.power, reach: 12 };
  }

  update(dt: number, clock: number, den: Den | undefined) {
    this.glow.power += (this.power * (1 + 0.12 * Math.sin(clock * 9) * Math.sin(clock * 5.3)) - this.glow.power) * Math.min(1, dt * 8);
    if (!den) return;
    const b = den.ball;
    this.ball.position.set(b.x, b.y, b.z);
    const v = Math.hypot(b.vx, b.vz);
    if (v > 0.02) this.ball.rotateOnWorldAxis(this.axis.set(b.vz / v, 0, -b.vx / v), (v * dt) / BALL_R);
  }
}
