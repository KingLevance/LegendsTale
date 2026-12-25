/* Inside the eight schools. One round hall, furnished eight ways: its walls and floor in the school's colours, shelves
   and tall windows between the pillars, the crest over the middle of the floor, and under it whatever that magic does
   when it's left to itself. Everything that stands still is two drawings: what's lit, and what glows. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ELEMENT_COLOR, ELEMENT_CORE } from '../engine/content';
import { rng } from '../engine/rng';
import type { Element } from '../engine/types';
import { HALL_R } from './arena';
import { paint } from './art';
import { crest } from './crest';
import type { Glow } from './lighting';
import type { Coat } from './places';
import { piece } from './scenery';
import type { Bolts, Particles } from './vfx';

const TAU = Math.PI * 2;
const HIGH = 9;
interface Room {
  wall: string;
  trim: string;
  floor: [string, string];
  /** The light in the windows. */
  pane: string;
  coat?: Coat;
}
const ROOMS: Record<Element, Room> = {
  fire: { wall: '#9a5a48', trim: '#54403c', floor: ['#c4b2a4', '#a8958a'], pane: '#ffb45e' },
  frost: { wall: '#a6cde6', trim: '#eef8ff', floor: ['#dceffa', '#b9dbf0'], pane: '#e6f7ff', coat: 'ice' },
  storm: { wall: '#646a98', trim: '#3a3a5c', floor: ['#a4a6bc', '#8b8da8'], pane: '#c9b8ff' },
  earth: { wall: '#8c8f70', trim: '#5e4f3a', floor: ['#bbae96', '#a19580'], pane: '#e9f0a0' },
  wind: { wall: '#b5dccb', trim: '#f6f1e0', floor: ['#ece7d2', '#d2dcc8'], pane: '#f2fff8' },
  shadow: { wall: '#5a4c76', trim: '#33284a', floor: ['#7d738f', '#675d7c'], pane: '#b35cff', coat: 'gloom' },
  light: { wall: '#ece0c6', trim: '#fffaf0', floor: ['#f4eee0', '#dfd3ba'], pane: '#fffbe0', coat: 'gilt' },
  arcane: { wall: '#7e6699', trim: '#5e4836', floor: ['#c0a688', '#a68c70'], pane: '#ffe08a' },
};

/** A shape in one colour, darker toward its foot. */
export function tint(g: THREE.BufferGeometry, color: string, low = 1): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (a !== 'position') o.deleteAttribute(a);
  o.computeVertexNormals();
  o.computeBoundingBox();
  const { min, max } = o.boundingBox!;
  const p = o.getAttribute('position');
  const c = new THREE.Color(color);
  const C = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = low + (1 - low) * ((p.getY(i) - min.y) / (max.y - min.y || 1));
    C.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return o;
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, low = 1) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, low);
export const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, n = 12, low = 1) => tint(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c, low);

export class Hall {
  readonly group = new THREE.Group();
  /** The light its centrepiece gives. */
  readonly glow: Glow;
  private turning: { o: THREE.Object3D; x?: number; y?: number; z?: number; sway?: number; bob?: number; at?: number }[] = [];
  private t = 0;

  constructor(private e: Element) {
    const R = ROOMS[e];
    const color = ELEMENT_COLOR[e];
    this.glow = { x: 0, y: 2.6, z: 0, color, power: 10, reach: 13 };
    const r = rng(e.length * 97 + e.charCodeAt(0));
    const lit: THREE.BufferGeometry[] = [];
    const glows: THREE.BufferGeometry[] = [];
    /** Something stood in a bay of the wall (0 the door, 6 behind the teacher), facing in. */
    const inBay = (g: THREE.BufferGeometry, i: number, out = HALL_R) => g.rotateY((i / 12) * TAU + Math.PI).translate(Math.sin((i / 12) * TAU) * out, 0, Math.cos((i / 12) * TAU) * out);
    const kit = (name: string, k: number, x: number, z: number, rot = 0, dye?: string, coat = R.coat, y = 0) => {
      for (const part of [name, `${name}.leaf`]) {
        const g = piece(part, k, dye ?? color, coat);
        if (g) lit.push(g.rotateY(rot).translate(x, y, z));
      }
    };

    // The floor: flags in rings about the middle, a band of the school's colour, and its crest let into the stone.
    const rings = [2.7, 5, 5.35, 7.6, 10, 12.6, HALL_R + 0.4];
    rings.slice(0, -1).forEach((r0, k) => {
      const n = [16, 48, 20, 24, 32, 36][k];
      for (let i = 0; i < n; i++) lit.push(tint(new THREE.RingGeometry(r0, rings[k + 1], 3, 1, (i / n) * TAU, TAU / n).rotateX(-Math.PI / 2), k === 1 ? color : '#' + new THREE.Color(R.floor[(i + k) % 2]).multiplyScalar(0.92 + r() * 0.12).getHexString()));
    });
    // (Let down a little below the flags it goes under: at the same height the two flickered through each other all round
    // the foot of whatever's in the middle.)
    lit.push(tint(new THREE.CircleGeometry(2.75, 48).rotateX(-Math.PI / 2).translate(0, -0.05, 0), R.trim));
    // A runner from the door to the desk, round the middle.
    for (const [z0, z1] of [[5.4, 14.4], [-8.2, -5.4]]) lit.push(box(2.6, 0.03, z1 - z0, 0, 0.025, (z0 + z1) / 2, color), box(2, 0.03, z1 - z0, 0, 0.035, (z0 + z1) / 2, R.trim));
    // The teacher's step.
    lit.push(tint(new THREE.CylinderGeometry(6, 6.2, 0.16, 40, 1, false, Math.PI * 0.62, Math.PI * 0.76).translate(0, 0.02, -5.6), R.trim));

    // Walls (seen from inside), wainscot, cornice and dome.
    const inside = (g: THREE.BufferGeometry, c: string, low = 1) => tint((g.index ? g.toNonIndexed() : g).scale(-1, 1, 1), c, low);
    const dark = '#' + new THREE.Color(R.wall).multiplyScalar(0.7).getHexString();
    lit.push(inside(new THREE.CylinderGeometry(HALL_R + 0.3, HALL_R + 0.3, HIGH, 48, 1, true).translate(0, HIGH / 2, 0), R.wall, 0.8));
    lit.push(inside(new THREE.CylinderGeometry(HALL_R + 0.15, HALL_R + 0.15, 1.5, 48, 1, true).translate(0, 0.75, 0), dark), tint(new THREE.TorusGeometry(HALL_R + 0.1, 0.12, 6, 60).rotateX(Math.PI / 2).translate(0, 1.5, 0), R.trim), tint(new THREE.TorusGeometry(HALL_R + 0.05, 0.4, 8, 60).rotateX(Math.PI / 2).translate(0, HIGH, 0), R.trim));
    lit.push(inside(new THREE.SphereGeometry(HALL_R + 0.3, 36, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, HIGH, 0), dark, 1.35));
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      const [x, z] = [Math.sin(a) * (HALL_R - 0.35), Math.cos(a) * (HALL_R - 0.35)];
      lit.push(rod(0.62, 0.62, 0.5, x, 0, z, R.trim), rod(0.42, 0.36, HIGH - 1, x, 0.5, z, R.trim, 14, 0.8), rod(0.4, 0.7, 0.5, x, HIGH - 0.6, z, R.trim));
      // A rib of the dome from each, up to the middle.
      const rib = new THREE.CatmullRomCurve3([0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => new THREE.Vector3(Math.sin(a) * HALL_R * Math.cos((k * Math.PI) / 2), HIGH + HALL_R * 0.55 * Math.sin((k * Math.PI) / 2), Math.cos(a) * HALL_R * Math.cos((k * Math.PI) / 2))));
      lit.push(tint(new THREE.TubeGeometry(rib, 12, 0.14, 5), R.trim));
    }
    for (let i = 1; i < 12; i++) {
      if (i === 6) continue;
      if (i % 2 === 0) {
        // A tall window with a round head.
        const arch = new THREE.Shape().moveTo(-1, 0).lineTo(1, 0).lineTo(1, 3.7).absarc(0, 3.7, 1, 0, Math.PI, false) as THREE.Shape;
        glows.push(inBay(tint(new THREE.ShapeGeometry(arch, 12).translate(0, 2.2, 0), R.pane), i, HALL_R + 0.02));
        for (const x of [-1.08, 1.08]) lit.push(inBay(box(0.2, 3.9, 0.3, x, 4.05, 0, R.trim), i));
        lit.push(inBay(box(2.6, 0.24, 0.6, 0, 2.1, 0.1, R.trim), i), inBay(box(0.1, 4.7, 0.14, 0, 4.5, 0, R.trim), i), inBay(box(2, 0.1, 0.14, 0, 3.6, 0, R.trim), i), inBay(box(2, 0.1, 0.14, 0, 5, 0, R.trim), i), inBay(tint(new THREE.TorusGeometry(1.08, 0.12, 6, 20, Math.PI).translate(0, 5.9, 0), R.trim), i));
      } else {
        // Shelves, and never two books together the same.
        const wood = e === 'frost' ? '#cfe6f2' : e === 'light' || e === 'wind' ? '#c9a877' : '#6a4630';
        lit.push(inBay(box(4.4, 5.4, 0.16, 0, 2.7, -0.2, '#' + new THREE.Color(wood).multiplyScalar(0.55).getHexString()), i));
        for (const x of [-2.2, 2.2]) lit.push(inBay(box(0.16, 5.5, 0.9, x, 2.75, 0.2, wood), i));
        for (let s = 0; s < 6; s++) {
          const y = 0.1 + s * 1.07;
          lit.push(inBay(box(4.5, 0.1, 0.9, 0, y, 0.2, wood), i));
          if (s === 5) continue;
          for (let x = -2.05; x < 1.9; ) {
            const w = 0.12 + r() * 0.13;
            if (r() < 0.1) {
              x += 0.35;
              continue;
            }
            const h = 0.62 + r() * 0.26;
            const c = r() < 0.4 ? color : ['#b5533c', '#3f6f9f', '#4d8a5c', '#d8a94a', '#7a4f92', '#efe2c4'][Math.floor(r() * 6)];
            lit.push(inBay(box(w * 0.92, h, 0.5, x + w / 2, y + 0.05 + h / 2, 0.24, c), i));
            x += w;
          }
        }
      }
    }
    // The door you came in by, and the school's colours hung behind the teacher.
    lit.push(inBay(box(3, 4.6, 0.3, 0, 2.3, 0, '#7a4f30', 0.8), 0), inBay(box(0.12, 4.4, 0.36, 0, 2.2, 0.02, '#4d2f1c'), 0));
    for (const x of [-1.7, 1.7]) lit.push(inBay(box(0.5, 5, 0.6, x, 2.5, 0.05, R.trim), 0));
    lit.push(inBay(box(4.2, 0.6, 0.7, 0, 5.1, 0.05, R.trim), 0), inBay(tint(new THREE.SphereGeometry(0.13, 8, 6).translate(0.35, 2.2, 0.24), '#f0c24a'), 0));
    lit.push(inBay(box(3.4, 5.6, 0.08, 0, 5, 0.1, color, 0.75), 6), inBay(box(3.8, 0.16, 0.2, 0, 7.85, 0.14, '#d8a94a'), 6));
    glows.push(inBay(tint(crest(e).clone().scale(1.25, 1.25, 1).translate(0, 5.3, 0.3), ELEMENT_CORE[e]), 6));
    // Two desks, with what's piled on them.
    for (const k of [-1, 1]) {
      lit.push(box(2.6, 0.14, 1.3, 4.2 * k, 1.12, -9.6, '#a9764a'), box(2.3, 1, 0.1, 4.2 * k, 0.6, -9.1, '#7d5232'), box(0.12, 1.1, 1.2, 4.2 * k - 1.15, 0.55, -9.6, '#7d5232'), box(0.12, 1.1, 1.2, 4.2 * k + 1.15, 0.55, -9.6, '#7d5232'));
      kit('books', 0.8, 3.6 * k, -9.7, 0.4 * k, undefined, undefined, 1.19);
      lit.push(rod(0.1, 0.1, 0.45, 5 * k, 1.19, -9.5, '#fff3d8'));
      glows.push(tint(new THREE.SphereGeometry(0.08, 6, 5).scale(1, 1.8, 1).translate(5 * k, 1.78, -9.5), '#ffd27a'));
      for (const z of [3.4, -2.6]) kit('bench', 2.1, 8.6 * k, z, Math.PI / 2, undefined, undefined);
    }
    // Lamps on a hoop, high up.
    lit.push(tint(new THREE.TorusGeometry(5, 0.1, 6, 40).rotateX(Math.PI / 2).translate(0, 7.8, 0), '#d8a94a'));
    for (let i = 0; i < 10; i++) {
      const [x, z] = [Math.sin((i / 10) * TAU) * 5, Math.cos((i / 10) * TAU) * 5];
      lit.push(rod(0.13, 0.16, 0.3, x, 7.8, z, '#d8a94a', 8));
      glows.push(tint(new THREE.SphereGeometry(0.13, 7, 5).scale(1, 1.7, 1).translate(x, 8.3, z), R.pane));
    }

    // The crest, turning over the middle of the floor.
    const sign = new THREE.Mesh(crest(e), paint(color, { emissive: color, emissiveIntensity: 0.55 }));
    sign.scale.setScalar(1.35);
    sign.position.y = 6.1;
    this.turning.push({ o: sign, sway: 0.6, bob: 0.12, at: 6.1 });
    this.group.add(sign);
    this.centre(e, R, lit, glows, kit, r);

    const still = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    still.receiveShadow = true;
    const bright = new THREE.Mesh(mergeGeometries(glows.map((g) => (g.getAttribute('uv') ? tint(g, color) : g)))!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.group.add(still, bright);
  }

  /** What's going on in the middle of the floor (within 2.7 of it). */
  private centre(e: Element, R: Room, lit: THREE.BufferGeometry[], glows: THREE.BufferGeometry[], kit: (name: string, k: number, x: number, z: number, rot?: number, dye?: string, coat?: Coat, y?: number) => void, r: () => number) {
    const color = ELEMENT_COLOR[e];
    const round = (n: number, d: number, f: (x: number, z: number, i: number, a: number) => void) => {
      for (let i = 0; i < n; i++) f(Math.sin((i / n) * TAU) * d, Math.cos((i / n) * TAU) * d, i, (i / n) * TAU);
    };
    const mover = (geo: THREE.BufferGeometry, mat: THREE.Material, y: number, spin: Partial<Hall['turning'][number]>) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.y = y;
      this.turning.push({ o, at: y, ...spin });
      this.group.add(o);
      return o;
    };
    const bright = (c: string, k = 0.7) => paint(c, { emissive: c, emissiveIntensity: k });
    const kerb = (h: number) => lit.push(tint(new THREE.TorusGeometry(2.45, 0.28, 8, 40).rotateX(Math.PI / 2).scale(1, h, 1).translate(0, 0.14 * h, 0), R.trim), rod(2.5, 2.5, 0.12 * h, 0, 0, 0, R.trim, 40));
    if (e === 'fire') {
      kerb(3);
      round(9, 1.3, (x, z, i, a) => lit.push(tint(new THREE.CylinderGeometry(0.2, 0.22, 2.4, 7).rotateZ(1.1).rotateY(a + 1.57).translate(x * 0.6, 0.8, z * 0.6), i % 2 ? '#5a3524' : '#3d2620')));
      for (let i = 0; i < 40; i++) glows.push(tint(new THREE.IcosahedronGeometry(0.16 + r() * 0.16, 0).translate(Math.sin(i * 2.4) * Math.sqrt(i / 40) * 2.1, 0.42 + r() * 0.12, Math.cos(i * 2.4) * Math.sqrt(i / 40) * 2.1), ['#ff7a2e', '#ffb23e', '#c83a1a'][i % 3]));
    } else if (e === 'frost') {
      kerb(2);
      glows.push(tint(new THREE.CircleGeometry(2.3, 32).rotateX(-Math.PI / 2).translate(0, 0.3, 0), '#9fdcf7'));
      for (let i = 0; i < 17; i++) {
        const d = i === 0 ? 0 : 0.5 + r() * 1.3;
        const a = i * 2.4;
        const h = i === 0 ? 4 : 2.8 - d * 1.2 + r() * 0.7;
        lit.push(tint(new THREE.CylinderGeometry(0, 0.26 + h * 0.07, h, 5).translate(0, h / 2, 0).rotateZ(-d * 0.3).rotateY(a - 1.57).translate(Math.sin(a) * d * 0.7, 0.1, Math.cos(a) * d * 0.7), ['#7cc6f0', '#bfe8ff', '#5fb0e6'][i % 3], 0.75));
      }
    } else if (e === 'storm') {
      kerb(1.4);
      lit.push(rod(0.9, 0.5, 0.5, 0, 0.1, 0, '#d8a94a'), rod(0.26, 0.2, 2.1, 0, 0.6, 0, '#b8893a', 10));
      round(4, 2.1, (x, z) => lit.push(rod(0.14, 0.07, 2.8, x, 0.1, z, '#d8a94a', 8), tint(new THREE.SphereGeometry(0.22, 10, 8).translate(x, 3, z), '#f3d27a')));
      mover(new THREE.SphereGeometry(0.75, 20, 14), bright('#a98bff', 0.8), 3.3, { bob: 0.05 });
    } else if (e === 'earth') {
      // A tree nobody planted, up through the flags.
      for (let i = 0; i < 26; i++) lit.push(tint(new THREE.IcosahedronGeometry(0.3 + r() * 0.35, 0).scale(1, 0.7, 1).translate(Math.sin(i * 2.4) * (1.5 + r() * 0.9), 0.1, Math.cos(i * 2.4) * (1.5 + r() * 0.9)), ['#8f7a5a', '#7a6648', '#a08a68'][i % 3]));
      lit.push(tint(new THREE.SphereGeometry(2, 20, 8, 0, TAU, 0, 1.57).scale(1, 0.28, 1), '#6f9a44', 0.8));
      kit('tree1a', 1, 0, 0, 0.4);
      for (const [x, z] of [[-8.4, -7], [8.2, -7.2], [-10.4, 7.4]]) kit('crates', 1, x, z, x);
      for (let i = 0; i < 5; i++) kit('pumpkin', 0.8, 9.6 + Math.sin(i * 2) * 0.8, 7.2 + Math.cos(i * 2.7) * 0.9, i);
      round(7, 1.75, (x, z, i) => (lit.push(rod(0.05, 0.05, 0.28, x, 0.3, z, '#f3ead4', 6)), glows.push(tint(new THREE.SphereGeometry(0.16, 8, 5, 0, TAU, 0, 1.6).translate(x, 0.55, z), i % 2 ? '#ffd27a' : '#c6f07a'))));
    } else if (e === 'wind') {
      kerb(1.4);
      lit.push(rod(0.7, 0.3, 0.8, 0, 0.1, 0, R.trim), rod(0.12, 0.1, 0.8, 0, 0.8, 0, '#d8a94a', 8));
      const brass = paint('#e3b65a', { shininess: 80 });
      const hoops = new THREE.Group();
      hoops.position.y = 3;
      this.group.add(hoops);
      [1.7, 1.4, 1.1].forEach((d, i) => {
        const o = new THREE.Mesh(new THREE.TorusGeometry(d, 0.07, 6, 48), brass);
        hoops.add(o);
        this.turning.push({ o, x: i === 1 ? 1.1 : 0.3, y: 0.8 - i * 0.7, z: i * 0.4 });
      });
      mover(new THREE.IcosahedronGeometry(0.42, 1), bright(color), 3, { y: 1 });
      // The lesson plan, still going round.
      for (const [d, y, v] of [[3.6, 4.4, 0.9], [4.5, 5.5, -0.6]]) {
        const sheets: THREE.BufferGeometry[] = [];
        round(9, d, (x, z, i, a) => sheets.push(tint(new THREE.BoxGeometry(0.42, 0.02, 0.56).rotateX(0.6 * Math.sin(i * 2)).rotateY(a + i).translate(x, Math.sin(i * 2.2) * 0.8, z), i % 3 ? '#fffaf0' : '#d8f6e8')));
        mover(mergeGeometries(sheets)!, paint('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), y, { y: v, bob: 0.25 });
      }
    } else if (e === 'shadow') {
      kerb(1.6);
      glows.push(tint(new THREE.CircleGeometry(2.3, 32).rotateX(-Math.PI / 2).translate(0, 0.24, 0), '#1c0d30'));
      [2.0, 1.45, 0.9].forEach((d, i) => {
        const arcs: THREE.BufferGeometry[] = [];
        for (let k = 0; k < 3; k++) arcs.push(new THREE.TorusGeometry(d, 0.045, 5, 24, 1.5).rotateZ((k / 3) * TAU).rotateX(Math.PI / 2));
        mover(mergeGeometries(arcs)!, new THREE.MeshBasicMaterial({ color }), 0.3 + i * 0.02, { y: i % 2 ? 0.7 : -0.5 });
      });
      // Candles, that nothing holds up.
      const wax: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 16; i++) {
        const [x, y, z] = [Math.sin(i * 2.4) * (3.2 + (i % 4) * 1.2), (i % 5) * 0.5, Math.cos(i * 2.4) * (3.2 + (i % 4) * 1.2)];
        wax.push(rod(0.09, 0.09, 0.42, x, y, z, '#efe2ff', 7), tint(new THREE.SphereGeometry(0.085, 6, 5).scale(1, 1.9, 1).translate(x, y + 0.56, z), '#e2a8ff'));
      }
      mover(mergeGeometries(wax)!, new THREE.MeshBasicMaterial({ vertexColors: true }), 3.6, { y: 0.06, bob: 0.15 });
      kit('altar', 2, 0, -12.6);
      for (const k of [-1, 1]) kit('shrinecandles', 1.3, 10.4 * k, 7.4);
    } else if (e === 'light') {
      kerb(1.6);
      lit.push(rod(1.1, 0.6, 0.9, 0, 0.1, 0, R.trim, 16));
      mover(new THREE.OctahedronGeometry(0.8, 0).scale(1, 1.7, 1), bright('#fff0b8', 0.75), 2.9, { y: 0.7, bob: 0.1 });
      // The sun, let in through the top of the dome.
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.4, 14, 32, 1, true).translate(0, 7, 0), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
      beam.renderOrder = 3;
      this.group.add(beam);
      round(6, 2.05, (x, z, _, a) => lit.push(tint(new THREE.CircleGeometry(0.42, 20).rotateX(-0.5).rotateY(a + Math.PI).translate(x, 1.5, z), '#ffffff'), tint(new THREE.TorusGeometry(0.42, 0.06, 6, 24).rotateX(-0.5).rotateY(a + Math.PI).translate(x, 1.5, z), '#e0ab3c'), rod(0.05, 0.05, 1.1, x, 0.1, z, '#e0ab3c', 6)));
      for (const k of [-1, 1]) for (const z of [6.6, -6.4]) kit('flowers', 1.3, 10.6 * k, z, z);
    } else {
      kerb(1.4);
      lit.push(rod(0.8, 0.35, 0.9, 0, 0.1, 0, '#8a5a34'), rod(0.1, 0.1, 1.4, 0, 0.9, 0, '#d8a94a', 8));
      mover(new THREE.SphereGeometry(0.6, 20, 14), bright('#ffd45e', 0.9), 3, {});
      [[1.15, 0.17, '#6fd3ff', 1.1], [1.6, 0.24, '#ff7a3d', 0.7], [2.1, 0.2, '#7df2c2', 0.5], [2.6, 0.3, '#c79bff', 0.34]].forEach(([d, s, c, v], i) => {
        const o = new THREE.Group();
        o.position.y = 3;
        o.rotation.z = 0.16 * (i % 2 ? 1 : -1);
        const inner = new THREE.Group();
        inner.add(new THREE.Mesh(new THREE.TorusGeometry(d as number, 0.022, 5, 48).rotateX(Math.PI / 2), paint('#e3b65a')), new THREE.Mesh(new THREE.SphereGeometry(s as number, 14, 10).translate(d as number, 0, 0), bright(c as string, 0.5)));
        o.add(inner);
        this.group.add(o);
        this.turning.push({ o: inner, y: v as number });
      });
      // The books, in a mood.
      const flock: THREE.BufferGeometry[] = [];
      round(8, 4.4, (x, z, i, a) => {
        for (const s of [-1, 1]) flock.push(tint(new THREE.BoxGeometry(0.62, 0.05, 0.8).translate(0.3 * s, 0, 0).rotateZ(0.45 * s).rotateY(a).translate(x, Math.sin(i * 2.6) * 0.7, z), ['#7b4fd0', '#c9503f', '#2f7f8f', '#d8a23c'][i % 4]), tint(new THREE.BoxGeometry(0.56, 0.06, 0.72).translate(0.28 * s, 0.05, 0).rotateZ(0.45 * s).rotateY(a).translate(x, Math.sin(i * 2.6) * 0.7, z), '#fff6df'));
      });
      mover(mergeGeometries(flock)!, paint('#ffffff', { vertexColors: true }), 5, { y: 0.35, bob: 0.3 });
      for (const [x, z] of [[-10.2, 7.2], [10, 7.6], [-7, -8.6], [7.2, -8.4]]) kit('books', 1.5, x, z, x);
    }
  }

  update(dt: number, clock: number, particles: Particles, bolts: Bolts) {
    this.t += dt;
    for (const [i, m] of this.turning.entries()) {
      if (m.x) m.o.rotation.x += m.x * dt;
      if (m.y) m.o.rotation.y += m.y * dt;
      if (m.z) m.o.rotation.z += m.z * dt;
      if (m.sway) m.o.rotation.y = Math.sin(clock * 0.8) * m.sway;
      if (m.bob) m.o.position.y = m.at! + Math.sin(clock * 1.3 + i) * m.bob;
    }
    const e = this.e;
    this.glow.power = 10 * (e === 'fire' ? 1 + 0.12 * Math.sin(clock * 11) * Math.sin(clock * 7.3) : 1);
    if (e === 'fire') {
      for (let n = Math.floor(dt * 80 + Math.random()); n > 0; n--) {
        const a = Math.random() * TAU;
        const d = Math.sqrt(Math.random()) * 1.6;
        particles.emit({ x: Math.sin(a) * d, y: 0.5, z: Math.cos(a) * d, vx: -Math.sin(a) * d * 0.4, vy: 2.6 + Math.random() * 1.6, vz: -Math.cos(a) * d * 0.4, spread: 0.3, life: 0.8 + Math.random() * 0.5, size: 1.1, grow: 0.15, color: '#ffc05a', fadeTo: '#d8300c', gravity: -1.5 });
      }
    } else if (e === 'storm') {
      // One rod or another, a few times a second.
      const beat = Math.floor(clock * 7);
      for (let i = 0; i < 4; i++) {
        if ((beat * 7 + i * 5) % 11 > 4) continue;
        const a = (i / 4) * TAU;
        bolts.draw(0, 3.3, 0, Math.sin(a) * 2.1, 3, Math.cos(a) * 2.1, '#b79cff', 0.05, beat * 31 + i * 977 + 1, 1);
      }
    } else if (e === 'light' && Math.random() < dt * 14) particles.emit({ x: (Math.random() - 0.5) * 2.4, y: 8, z: (Math.random() - 0.5) * 2.4, vy: -0.8, life: 6, size: 0.14, color: '#fff3c4', gravity: 0 });
  }
}
