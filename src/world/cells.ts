/* Under the castle: eight sides of old stone, with five cells round the back of them, and the way out behind you. Each
   cell's furnished as you'd expect of whoever's in it (see engine/cells.ts), and an empty one's got a bed in it and its
   door left open. Whatever stands still is two drawings, as in the schools' halls. And the way down to it: a small barred
   door in the foot of the castle's right-hand tower. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ajar, INMATES, type Inmate } from '../engine/cells';
import { BARS, bayOf } from './arena';
import { glow, paint, part } from './art';
import { box, rod, tint } from './halls';
import type { Glow } from './lighting';

const TAU = Math.PI * 2;
const EIGHTH = TAU / 8;
const HIGH = 4.4;
const BACK = 10.8;
const STONE = '#77738a';
const IRON = '#3b3f4d';
const WOOD = '#6b4632';
const DARK = '#3a2a2c';
const GOLD = '#d9a63a';
const PAPER = '#f1e4c2';

const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
/** Something made facing you (towards +z), its foot at nothing, stood so far out along side `a`. */
const out = (g: THREE.BufferGeometry, a: number, d: number) => g.rotateY(a + Math.PI).translate(Math.sin(a) * d, 0, Math.cos(a) * d);
/** How wide a side of the eight is, so far out. */
const wide = (d: number) => 2 * d * Math.tan(EIGHTH / 2);

export class Cells {
  readonly group = new THREE.Group();
  readonly glow: Glow = { x: 0, y: 2.7, z: 0.4, color: '#ffc27a', power: 15, reach: 13 };

  constructor(inside: Inmate[], over: boolean) {
    const lit: THREE.BufferGeometry[] = [];
    const glows: THREE.BufferGeometry[] = [];
    // The floor, in flagstones, right through to the back of the cells.
    const rings = [0, 1.6, 3.4, 5.4, BARS + 0.2, 9.4, BACK + 1.2];
    rings.slice(0, -1).forEach((r0, k) => {
      const n = 7 + k * 5;
      for (let i = 0; i < n; i++) lit.push(tint(new THREE.RingGeometry(r0, rings[k + 1], 3, 1, (i / n) * TAU, TAU / n).rotateX(-Math.PI / 2), shade('#8a859c', (k > 3 ? 0.62 : 0.8) + ((i * 7 + k * 3) % 6) * 0.05)));
    });
    // The roof, low and ribbed.
    lit.push(tint(new THREE.CylinderGeometry(BACK + 1.2, BACK + 1.2, 0.2, 8).rotateY(EIGHTH / 2).translate(0, HIGH + 0.45, 0), shade(STONE, 0.6)));
    for (let k = 0; k < 4; k++) lit.push(box(0.5, 0.45, BARS * 2.1, 0, HIGH + 0.2, 0, shade(STONE, 0.95)).rotateY((k + 0.5) * EIGHTH));
    // A pillar at every corner, and the wall going back from it.
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * EIGHTH;
      const at = BARS / Math.cos(EIGHTH / 2);
      lit.push(out(box(0.75, HIGH + 0.4, 0.75, 0, HIGH / 2, 0, shade(STONE, 1.1), 0.75), a, at), out(box(1, 0.4, 1, 0, 0.2, 0, shade(STONE, 0.95)), a, at), out(box(1, 0.3, 1, 0, HIGH - 0.1, 0, shade(STONE, 1.2)), a, at));
      lit.push(out(box(0.4, HIGH + 0.4, 3.9, 0, HIGH / 2, 0, shade(STONE, 0.82), 0.7), a, at + 2));
    }

    INMATES.forEach((who) => this.cell(lit, glows, bayOf(who), inside.includes(who) ? who : null, ajar(inside.includes(who) ? who : null, over)));

    // The two sides nearest you are plain wall: a table by one, with the keys over it, and pegs and a bench by the other.
    for (const k of [-1, 1]) {
      const a = k * EIGHTH;
      const w = (g: THREE.BufferGeometry) => out(g, a, BARS);
      lit.push(w(box(wide(BARS), HIGH + 0.4, 0.4, 0, HIGH / 2, -0.2, shade(STONE, 0.95), 0.72)));
      for (let i = 0; i < 16; i++) lit.push(w(box(0.7 + ((i * 5) % 4) * 0.16, 0.34, 0.12, -2.3 + ((i * 0.618) % 1) * 4.6, 0.3 + (i % 8) * 0.42, 0.02, shade(STONE, 0.86 + ((i * 11) % 7) * 0.05))));
      // (A torch on each.)
      lit.push(w(rod(0.05, 0.08, 0.6, k * 1.9, 1.85, 0.3, DARK, 7)), w(rod(0.13, 0.13, 0.12, k * 1.9, 2.4, 0.3, IRON, 8)));
      glows.push(w(tint(new THREE.SphereGeometry(0.15, 8, 7).scale(1, 1.9, 1).translate(k * 1.9, 2.7, 0.3), '#ffb35a')), w(tint(new THREE.SphereGeometry(0.08, 6, 5).scale(1, 1.8, 1).translate(k * 1.9, 2.66, 0.4), '#fff0b8')));
      if (k > 0) {
        lit.push(w(box(2.2, 0.1, 0.9, -0.4, 0.95, 0.75, WOOD)));
        for (const x of [-1.4, 0.6]) for (const z of [0.4, 1.1]) lit.push(w(box(0.1, 0.95, 0.1, x, 0.47, z, DARK)));
        lit.push(w(rod(0.1, 0.1, 0.2, 0.2, 1, 0.8, '#8fb4c9', 9)), w(box(0.5, 0.03, 0.6, -0.7, 1.02, 0.75, PAPER)), w(box(0.42, 0.12, 0.26, -1.15, 1.06, 0.7, '#8c1f3c')));
        lit.push(w(box(1.7, 0.7, 0.06, -0.4, 1.95, 0.05, WOOD)));
        for (let i = 0; i < 5; i++) lit.push(w(tint(new THREE.TorusGeometry(0.07, 0.018, 5, 12).translate(-1.04 + i * 0.32, 2.05, 0.12), GOLD)), w(box(0.035, 0.26, 0.03, -1.04 + i * 0.32, 1.86, 0.12, GOLD)), w(box(0.1, 0.035, 0.03, -1 + i * 0.32, 1.76, 0.12, GOLD)));
      } else {
        lit.push(w(box(2.6, 0.12, 0.6, 0.2, 0.55, 0.55, WOOD)));
        for (const x of [-0.9, 1.3]) lit.push(w(box(0.14, 0.55, 0.5, x, 0.27, 0.55, DARK)));
        lit.push(w(box(2, 0.12, 0.1, 0.2, 2.1, 0.05, WOOD)));
        for (const [i, c] of [[0, '#2f7a62'], [1, '#5a3f7a']] as const) lit.push(w(tint(new THREE.CylinderGeometry(0.14, 0.34, 1.1, 8).scale(1, 1, 0.5).translate(-0.3 + i * 0.95, 1.5, 0.16), c, 0.65)));
      }
    }
    // And the stairs up, where you came in.
    const w = (g: THREE.BufferGeometry) => out(g, 0, BARS);
    for (const k of [-1, 1]) lit.push(w(box(wide(BARS) / 2 - 1.1, HIGH + 0.4, 0.4, k * (wide(BARS) / 4 + 0.55), HIGH / 2, -0.2, shade(STONE, 0.95), 0.72)), w(box(0.4, 2.9, 0.6, k * 1.25, 1.45, 0, shade(STONE, 1.2))));
    lit.push(w(box(2.9, 0.45, 0.65, 0, 3.05, 0, shade(STONE, 1.25))));
    for (let i = 0; i < 6; i++) lit.push(w(box(2.2, 0.3, 0.45, 0, 0.15 + i * 0.3, -0.2 - i * 0.38, shade(STONE, 1.3 - i * 0.07))));
    glows.push(w(tint(new THREE.PlaneGeometry(2.1, 1.5).translate(0, 2.3, -0.95), '#ffe2a8')));

    // A lantern hung over the middle, and a drain under it.
    lit.push(rod(0.03, 0.03, 1.6, 0, 2.95, 0.4, DARK, 5), rod(0.3, 0.1, 0.22, 0, 2.82, 0.4, IRON, 8), rod(0.26, 0.26, 0.06, 0, 2.28, 0.4, IRON, 8));
    glows.push(tint(new THREE.SphereGeometry(0.21, 9, 7).translate(0, 2.58, 0.4), '#ffd08a'));
    lit.push(tint(new THREE.RingGeometry(0.5, 0.62, 20).rotateX(-Math.PI / 2).translate(0, 0.012, 0.4), IRON));
    for (let i = -2; i <= 2; i++) lit.push(box(0.05, 0.02, 1, i * 0.18, 0.012, 0.4, IRON));

    const mesh = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    mesh.receiveShadow = true;
    this.group.add(mesh, new THREE.Mesh(mergeGeometries(glows)!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  }

  /** One of the five: its back wall, its bars, its door, a bed, and whatever else they've got with them. */
  private cell(lit: THREE.BufferGeometry[], glows: THREE.BufferGeometry[], bay: number, who: Inmate | null, open: number) {
    const a = bay * EIGHTH;
    const add = (g: THREE.BufferGeometry, d = BACK) => void lit.push(out(g, a, d));
    const W = wide(BACK);
    add(box(W, HIGH + 0.4, 0.4, 0, HIGH / 2, -0.2, shade(STONE, 0.9), 0.75));
    for (let i = 0; i < 18; i++) add(box(0.7 + ((i * 5) % 4) * 0.18, 0.36, 0.12, -3.6 + (((i + bay) * 0.618) % 1) * 7.2, 0.3 + (i % 8) * 0.42, 0.02, shade(STONE, 0.8 + ((i * 11 + bay) % 7) * 0.05)));
    // A slit of daylight, up by the roof, with a bar down it.
    glows.push(out(tint(new THREE.PlaneGeometry(1, 0.5).translate(0, 2.75, 0.09), '#cfe4ff'), a, BACK));
    add(box(1.3, 0.14, 0.2, 0, 2.43, 0.06, shade(STONE, 1.2)));
    for (const x of [-0.25, 0.25]) add(rod(0.03, 0.03, 0.55, x, 2.48, 0.12, IRON, 5));

    // The bars, up to the way in; and the door, hung on the right of it, and opening inwards.
    const half = wide(BARS) / 2 - 0.3;
    const [L, R] = [0.75, 2.05];
    const bar = (x: number) => add(rod(0.038, 0.038, HIGH, x, 0, 0, IRON, 6), BARS);
    for (let x = -half; x <= half; x += 0.4) if (x < L - 0.1 || x > R + 0.1) bar(x);
    for (const x of [L, R]) add(box(0.12, HIGH, 0.12, x, HIGH / 2, 0, shade(IRON, 1.2)), BARS);
    add(box(L + half, 0.1, 0.1, (L - half) / 2, 1.15, 0, shade(IRON, 1.15)), BARS);
    add(box(half - R, 0.1, 0.1, (half + R) / 2, 1.15, 0, shade(IRON, 1.15)), BARS);
    add(box(half * 2, 0.1, 0.12, 0, 2.6, 0, shade(IRON, 1.15)), BARS);
    const door = (g: THREE.BufferGeometry) => add(g.rotateY(Math.PI - open * TAU).translate(R - 0.08, 0, 0), BARS);
    for (let i = 0; i < 4; i++) door(rod(0.035, 0.035, 2.4, 0.12 + i * 0.32, 0.06, 0, IRON, 6));
    for (const y of [0.1, 1.15, 2.42]) door(box(1.2, 0.09, 0.09, 0.6, y, 0, shade(IRON, 1.25)));
    door(box(0.26, 0.34, 0.16, 1.05, 1.2, 0, open ? shade(IRON, 1.5) : GOLD));

    // The bed, along the wall on the left; and a stool.
    const sheet = who === 'arbiter' ? '#f3ead6' : who === 'rime' ? '#8fb6d4' : who === 'vale' ? '#4a6fc0' : who === 'krane' ? '#a8433a' : who === 'loom' ? '#4a9a62' : '#8b8794';
    add(box(1.15, 0.16, 2.3, -2.7, 0.42, 1.35, WOOD));
    for (const x of [-3.2, -2.2]) for (const z of [0.35, 2.35]) add(box(0.12, 0.45, 0.12, x, 0.22, z, DARK));
    add(box(1.05, 0.18, 2.2, -2.7, 0.56, 1.35, '#e6e0d2'));
    add(box(1.1, 0.12, 1.5, -2.7, 0.66, 1.72, sheet));
    add(box(0.75, 0.16, 0.42, -2.7, 0.72, 0.5, '#f7f2e6'));
    if (!who) return;
    const desk = () => {
      add(box(1.5, 0.1, 0.8, 1.9, 0.86, 0.75, WOOD));
      for (const x of [1.25, 2.55]) for (const z of [0.45, 1.05]) add(box(0.1, 0.86, 0.1, x, 0.43, z, DARK));
    };
    const page = (x: number, y: number, z: number, r: number, c = PAPER) => add(box(0.36, 0.02, 0.48, 0, 0, 0, c).rotateY(r).translate(x, y, z));
    if (who === 'rime') {
      // Mittens, a long row of them on a string, and none of them two the same.
      const wool = ['#e0605a', '#5fa8d8', '#f0c04a', '#6fbf7a', '#c98ad8', '#f3f4f8', '#e08a4a'];
      const [x0, x1] = [-1.4, 3.3];
      const sag = (x: number) => 2.12 - 0.22 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI);
      for (let i = 0; i < 12; i++) {
        const [p, q] = [x0 + ((x1 - x0) * i) / 12, x0 + ((x1 - x0) * (i + 1)) / 12];
        add(box(Math.hypot(q - p, sag(q) - sag(p)), 0.025, 0.025, 0, 0, 0, PAPER).rotateZ(Math.atan2(sag(q) - sag(p), q - p)).translate((p + q) / 2, (sag(p) + sag(q)) / 2, 0.45));
        const m = (p + q) / 2;
        const c = wool[(i * 3) % wool.length];
        add(tint(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 1.35, 0.6).translate(m, sag(m) - 0.2, 0.45), c), BACK);
        add(tint(new THREE.SphereGeometry(0.045, 6, 5).scale(1, 1.5, 0.8).translate(m + 0.1, sag(m) - 0.17, 0.45), c), BACK);
        add(rod(0.075, 0.075, 0.06, m, sag(m) - 0.09, 0.45, '#ffffff', 8));
      }
      for (const [i, c] of [wool[0], wool[1], wool[2]].entries()) add(tint(new THREE.SphereGeometry(0.15, 8, 6).translate(2.4 + (i % 2) * 0.32, 0.15, 0.9 + i * 0.22), c));
    } else if (who === 'vale') {
      // A very small copy of the King's own portrait, and the wall round it papered in letters nobody's answered.
      desk();
      add(box(0.9, 1.1, 0.06, 1.9, 1.95, 0.08, GOLD));
      add(box(0.74, 0.94, 0.03, 1.9, 1.95, 0.13, '#2c4a9e'));
      add(tint(new THREE.SphereGeometry(0.15, 9, 7).scale(1, 1.15, 0.3).translate(1.9, 2.02, 0.15), '#c2855a'));
      add(box(0.46, 0.3, 0.03, 1.9, 1.68, 0.15, '#8c1f3c'));
      add(rod(0.17, 0.15, 0.08, 1.9, 2.17, 0.17, GOLD, 9));
      for (let i = 0; i < 4; i++) page(1.5 + i * 0.27, 0.93 + i * 0.01, 0.75, i * 0.3);
    } else if (who === 'krane') {
      // Names, on every sheet there's room for.
      desk();
      for (let i = 0; i < 14; i++) add(box(0.34, 0.46, 0.02, 0.2 + (i % 7) * 0.45, 1.75 - Math.floor(i / 7) * 0.52, 0.1, i % 3 ? PAPER : '#e2d2a8').translate(0, (i % 2) * 0.05, 0));
      for (let i = 0; i < 14; i++) for (const l of [0.12, 0.02, -0.08]) add(box(0.22, 0.02, 0.02, 0.2 + (i % 7) * 0.45, 1.75 - Math.floor(i / 7) * 0.52 + (i % 2) * 0.05 + l, 0.12, '#5a4a4a'));
      for (let i = 0; i < 6; i++) page(1.8, 0.93 + i * 0.022, 0.75, i * 0.12);
    } else if (who === 'loom') {
      // The League's books, in heaps.
      desk();
      const cloth = ['#2f8a4a', '#8a6a2a', '#3f5f8a', '#8c3a3a'];
      for (const [x, z, n] of [[3.1, 1.4, 6], [3.2, 0.6, 8], [0.7, 0.5, 5]]) for (let i = 0; i < n; i++) add(box(0.62, 0.13, 0.46, 0, 0, 0, cloth[(i * 3 + n) % 4]).rotateY(((i * 7) % 5) * 0.09 - 0.18).translate(x, 0.07 + i * 0.135, z));
      add(box(0.7, 0.04, 0.5, 1.9, 0.94, 0.75, PAPER));
      add(box(0.02, 0.05, 0.5, 1.9, 0.95, 0.75, DARK));
    } else {
      // Her list: off the desk, along the floor, up over the bed, and still going.
      desk();
      page(1.9, 0.93, 0.8, 0, '#fff8e6');
      add(box(0.4, 0.8, 0.02, 1.9, 0.5, 1.17, '#fff8e6'));
      let [x, z, r] = [1.9, 1.3, 0];
      for (let i = 0; i < 26; i++) {
        r += 0.34 * Math.sin(i * 0.55 + 0.6) - 0.1;
        x += Math.sin(r - 0.9) * 0.24;
        z += Math.cos(r - 0.9) * 0.14;
        add(box(0.4, 0.015, 0.3, 0, 0, 0, i % 2 ? '#fff8e6' : '#f6ecd2').rotateY(r - 0.9).translate(Math.max(-1.7, Math.min(3, x)), 0.02 + (i % 3) * 0.006, Math.max(0.5, Math.min(2.7, z))));
      }
      add(rod(0.06, 0.06, 0.5, 2.4, 0.91, 0.6, '#fff0d0', 7));
      glows.push(out(tint(new THREE.SphereGeometry(0.06, 6, 5).scale(1, 1.8, 1).translate(2.4, 1.5, 0.6), '#ffcf7a'), a, BACK));
    }
  }
}

/** The way down, set in the foot of the tower: made facing +z, its back against the wall. */
export function buildCellsDoor(): THREE.Group {
  const lit: THREE.BufferGeometry[] = [];
  const W = 0.78;
  const [stone, pale] = ['#cbbfab', '#e2d9c8'];
  lit.push(box(2.9, 0.18, 1.3, 0, 0.05, 0.45, stone), box(W * 2 + 0.3, 2.5, 0.5, 0, 1.2, -0.3, '#1c1826'));
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lit.push(box(0.42 + (i % 2) * 0.12, 0.44, 0.6, s * (W + 0.25), 0.34 + i * 0.45, 0.02, i % 2 ? pale : stone));
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * Math.PI;
    const g = box(0.42, 0.42, i === 3 ? 0.74 : 0.6, 0, 0, 0, i % 2 ? stone : pale).rotateZ(a);
    lit.push(g.translate(Math.cos(a) * (W + 0.25), 2.05 + Math.sin(a) * (W + 0.18), 0.02));
  }
  for (let i = 0; i < 5; i++) {
    const x = -W + 0.12 + i * 0.33;
    lit.push(rod(0.035, 0.035, 2.0 + Math.sqrt(Math.max(0, W * W - x * x)) - 0.1, x, 0.12, 0.08, IRON, 6));
  }
  for (const y of [0.4, 1.25, 2.05]) lit.push(box(W * 2, 0.1, 0.08, 0, y, 0.1, shade(IRON, 1.2)));
  lit.push(box(0.26, 0.32, 0.14, W - 0.2, 1.25, 0.16, GOLD));
  // (A lantern on the wall, to the left of it.)
  lit.push(box(0.08, 0.08, 0.5, -1.45, 2.35, 0.1, IRON), rod(0.17, 0.08, 0.14, -1.45, 2.18, 0.35, IRON, 6), rod(0.14, 0.14, 0.05, -1.45, 1.82, 0.35, IRON, 6));
  const g = new THREE.Group();
  g.add(part(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true, shininess: 22 }), 0, 0, 0, true));
  g.add(part(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 1.3, 1), glow('#ffd98a'), -1.45, 2.03, 0.35));
  return g;
}
