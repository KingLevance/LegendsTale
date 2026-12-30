/* Lantern House: a hall with a ring of doors round it, and another over that, and another, all the way up out of sight,
   with the stairs swinging about between them. From the street it's got three floors. And your own room in it, and Venn's.
   (What's said there is in engine/lodge.ts.) Whatever stands still is two drawings, as in the schools' halls. */
import { catnap } from './animals';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BED, DESK_Z, HALL_R, MINE, NEIGHBOR, PETROOM, ROOM_R, STUDY, STUDY_R, VENN_DESK } from './arena';
import { paint } from './art';
import { box, rod, tint } from './blocks';
import type { Glow } from './lighting';
import type { Sim } from './sim';

export const TAU = Math.PI * 2;
export const WOOD = '#8a5636';
export const DARK = '#5c3626';
export const GOLD = '#e0ad4a';
const WALL = '#b98a72';
export const CREAM = '#f3e4c6';
/** From one floor to the next; how many are really there, and how many there are said to be (the rest are only lights). */
const STOREY = 4.4;
const FLOORS = 13;
const ALL = 40;
const TOP = FLOORS * STOREY;
const DUSK = new THREE.Color('#2e2850');
export const DOORS = ['#3f7fa8', '#b0523f', '#4f8f5a', '#8a5aa8', '#c08a3a', '#4a6a9a', '#a84f72', '#6a8a4a'];

export type Geo = THREE.BufferGeometry;
/** Something made facing you (its foot at nothing), stood against the wall, so far round and so far out. */
export const against = (g: Geo, a: number, out: number, y = 0) => g.rotateY(a + Math.PI).translate(Math.sin(a) * out, y, Math.cos(a) * out);
export const inside = (g: Geo, c: string, low = 1) => tint((g.index ? g.toNonIndexed() : g).scale(-1, 1, 1), c, low);
export const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
export const bead = (r: number, x: number, y: number, z: number, c: string, n = 8) => tint(new THREE.SphereGeometry(r, n, Math.max(3, n - 2)).translate(x, y, z), c);
/** A lamp in a little cage. */
export const lamp = (lit: Geo[], glows: Geo[], x: number, y: number, z: number, k = 1) => {
  glows.push(bead(0.15 * k, x, y, z, '#ffd58a'));
  lit.push(rod(0.17 * k, 0.17 * k, 0.05 * k, x, y - 0.22 * k, z, GOLD, 6), rod(0.2 * k, 0.04 * k, 0.16 * k, x, y + 0.14 * k, z, GOLD, 6));
};
/** A paw print, stood up facing you: `r` across. */
export const paw = (r: number, x: number, y: number, z: number, c: string, thick = 0.05, round = 12) =>
  ([[0, -0.14, 0.52, 0.44], [-0.5, 0.36, 0.2, 0.27], [-0.18, 0.62, 0.2, 0.28], [0.18, 0.62, 0.2, 0.28], [0.5, 0.36, 0.2, 0.27]] as const).map(([px, py, w, h]) => tint(new THREE.CylinderGeometry(1, 1, thick, round).rotateX(Math.PI / 2).scale(w * r, h * r, 1).translate(x + px * r, y + py * r, z), c));
/** An armchair, facing you. */
const chair = (c: string) => [box(1.2, 0.5, 1.1, 0, 0.35, 0, c), box(1.2, 1.1, 0.3, 0, 0.95, -0.45, c), box(0.28, 0.85, 1.05, -0.62, 0.5, 0.02, shade(c, 0.85)), box(0.28, 0.85, 1.05, 0.62, 0.5, 0.02, shade(c, 0.85)), box(0.85, 0.16, 0.8, 0, 0.66, 0.1, CREAM)];

export class Lodge {
  readonly group = new THREE.Group();
  readonly glow: Glow;
  private flights: { mesh: THREE.Object3D; v: number }[] = [];
  private lanterns: THREE.Object3D | null = null;
  private power: number;
  private note: THREE.Mesh;
  private cat: THREE.Mesh | null = null;

  constructor(place: 'hall' | 'room' | 'study', quilt = '#3f7fa8') {
    const lit: Geo[] = [];
    const glows: Geo[] = [];
    if (place === 'hall') this.hall(lit, glows);
    else if (place === 'study') this.study(lit, glows);
    else this.room(lit, glows, quilt);
    this.glow = place === 'hall' ? { x: 11, y: 1.6, z: 6.4, color: '#ffa04a', power: 14, reach: 11 } : place === 'study' ? { x: STUDY_R - 2.4, y: 1.7, z: 0, color: '#ffa04a', power: 17, reach: 15 } : { x: 0.95, y: 1.7, z: DESK_Z + 0.2, color: '#ffc878', power: 9, reach: 10.5 };
    this.power = this.glow.power;
    const mesh = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    mesh.receiveShadow = true;
    this.group.add(mesh, new THREE.Mesh(mergeGeometries(glows)!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    this.note = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.54), new THREE.MeshBasicMaterial({ color: '#fff6dc' }));
    this.note.visible = false;
    this.group.add(this.note);
  }

  private hall(lit: Geo[], glows: Geo[]) {
    // The floor: boards in rings, and a big round rug.
    const rings = [0, 3, 6, 9, 12, HALL_R + 0.4];
    rings.slice(0, -1).forEach((r0, k) => {
      const n = 14 + k * 8;
      for (let i = 0; i < n; i++) lit.push(tint(new THREE.RingGeometry(r0, rings[k + 1], 3, 1, (i / n) * TAU, TAU / n).rotateX(-Math.PI / 2), shade('#c08a5c', 0.86 + ((i * 7 + k * 3) % 5) * 0.05)));
    });
    for (const [r0, r1, c] of [[0, 1.3, GOLD], [1.3, 3.3, '#2f6f7a'], [3.3, 3.7, GOLD], [3.7, 4.6, '#7a2f45'], [4.6, 4.8, GOLD]] as const) lit.push(tint(new THREE.RingGeometry(r0, r1, 40).rotateX(-Math.PI / 2).translate(0, 0.03, 0), c));
    // The wall, all the way up, getting darker as it goes.
    for (let f = 0; f < FLOORS; f++) {
      const far = (f / FLOORS) ** 0.8 * 0.75;
      const dim = (c: string) => '#' + new THREE.Color(c).lerp(DUSK, far).getHexString();
      const y = f * STOREY;
      lit.push(inside(new THREE.CylinderGeometry(HALL_R + 0.3, HALL_R + 0.3, STOREY, 36, 1, true).translate(0, y + STOREY / 2, 0), dim(f % 2 ? WALL : '#c79a7c'), 0.82));
      if (!f) continue;
      // A landing round it, with a rail; and a door every few steps, each with its lamp.
      const n = 20;
      lit.push(tint(new THREE.RingGeometry(HALL_R - 1.7, HALL_R + 0.3, 40).rotateX(Math.PI / 2).translate(0, y - 0.24, 0), dim(DARK)));
      lit.push(tint(new THREE.CylinderGeometry(HALL_R - 1.7, HALL_R - 1.7, 0.36, 40, 1, true).scale(-1, 1, 1).translate(0, y - 0.1, 0), dim(WOOD)));
      lit.push(tint(new THREE.TorusGeometry(HALL_R - 1.65, 0.08, 4, 40).rotateX(Math.PI / 2).translate(0, y + 1.05, 0), dim(GOLD)));
      for (let i = 0; i < n; i++) {
        const a = ((i + (f % 2) / 2) / n) * TAU;
        lit.push(against(box(1.5, 2.9, 0.16, 0, 1.45, 0.1, dim(DOORS[(i * 3 + f * 5) % DOORS.length]), 0.8), a, HALL_R + 0.2, y), against(box(1.9, 0.2, 0.26, 0, 3, 0.1, dim(CREAM)), a, HALL_R + 0.2, y));
        lit.push(against(box(0.12, 1.05, 0.12, 0, 0.55, 0, dim(DARK)), a, HALL_R - 1.65, y));
        glows.push(against(bead(0.16, 1.3, 2.35, 0.3, '#' + new THREE.Color('#ffd58a').lerp(DUSK, far * 0.35).getHexString(), 5), a, HALL_R + 0.2, y));
      }
    }
    // And above that, for as far as you can see, the lamps of all the rest (as they'd look from down here).
    lit.push(tint(new THREE.CircleGeometry(HALL_R + 0.4, 36).rotateX(Math.PI / 2).translate(0, TOP, 0), '#4c4270'));
    for (let f = FLOORS; f < ALL; f++) {
      const r = ((HALL_R - 0.6) * (TOP - 2)) / (f * STOREY - 2);
      const k = 1 - (f - FLOORS) / (ALL - FLOORS);
      for (let i = 0; i < 20; i++) glows.push(tint(new THREE.CircleGeometry(0.05 + 0.13 * k, 5).rotateX(Math.PI / 2).translate(Math.sin(((i + (f % 2) / 2) / 20) * TAU) * r, TOP - 0.06, Math.cos(((i + (f % 2) / 2) / 20) * TAU) * r), '#ffd99a'));
    }
    // Down here: posts between the twelve bays, and a rail round.
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      lit.push(against(box(0.55, STOREY - 0.3, 0.4, 0, STOREY / 2, 0, DARK), a, HALL_R + 0.05), against(box(0.8, 0.3, 0.6, 0, STOREY - 0.5, 0, GOLD), a, HALL_R + 0.05), against(box(0.75, 0.5, 0.55, 0, 0.25, 0, WOOD), a, HALL_R + 0.05));
    }
    const at = (i: number, g: Geo, out = HALL_R + 0.1) => against(g, (i / 12) * TAU, out);
    const door = (i: number, c: string, own = false) => {
      lit.push(at(i, box(1.9, 3.1, 0.2, 0, 1.55, 0.1, c, 0.82)), at(i, box(2.5, 0.26, 0.4, 0, 3.22, 0.1, own ? GOLD : CREAM)), at(i, bead(0.09, 0.68, 1.45, 0.28, GOLD)));
      for (const x of [-1.1, 1.1]) lit.push(at(i, box(0.26, 3.2, 0.34, x, 1.6, 0.1, own ? GOLD : CREAM)));
      for (const y of [0.85, 2.2]) lit.push(at(i, box(1.3, 0.95, 0.06, 0, y, 0.21, shade(c, 0.8))));
      const [g, l]: [Geo[], Geo[]] = [[], []];
      lamp(l, g, 1.65, 2.6, 0.4, 1.2);
      for (const o of l) lit.push(at(i, o));
      for (const o of g) glows.push(at(i, o));
    };
    for (const i of [1, 4, 9, 10, 11]) door(i, DOORS[(i * 3) % DOORS.length]);
    // Yours, with a star on it; and Perrin's, in the same storm blue as the coat, with a bucket by it that hangs crooked.
    door(MINE, '#2f7f8a', true);
    lit.push(at(MINE, tint(new THREE.OctahedronGeometry(0.26, 0).scale(1, 1.4, 0.4).translate(0, 2.25, 0.3), GOLD)), at(MINE, box(1.7, 0.05, 1, 0, 0.05, 1, '#7a2f45')));
    door(NEIGHBOR, '#4a4f96');
    lit.push(at(NEIGHBOR, box(1.7, 0.05, 1, 0, 0.05, 1, '#5a5478')));
    lit.push(at(NEIGHBOR, rod(0.2, 0.27, 0.42, 0, -0.42, 0, WOOD, 9).rotateZ(0.42).translate(-1.62, 1.7, 0.45)), at(NEIGHBOR, box(0.05, 0.05, 0.6, -1.62, 2.02, 0.3, DARK)), at(NEIGHBOR, rod(0.03, 0.03, 0.34, -1.62, 1.68, 0.45, CREAM, 5)));
    // Venn's, straight across from the way in: twice as wide as anybody else's, with a quill over it, and a mat.
    lit.push(at(STUDY, box(3.4, 3.5, 0.22, 0, 1.75, 0.1, '#7a2f45', 0.82)), at(STUDY, box(0.07, 3.4, 0.28, 0, 1.7, 0.12, shade('#7a2f45', 0.5))), at(STUDY, box(4.3, 0.34, 0.6, 0, 3.68, 0.12, GOLD)));
    for (const x of [-1.9, 1.9]) lit.push(at(STUDY, box(0.4, 3.6, 0.5, x, 1.8, 0.12, GOLD)));
    for (const x of [-0.85, 0.85]) for (const y of [0.95, 2.45]) lit.push(at(STUDY, box(1.15, 1.2, 0.06, x, y, 0.23, shade('#7a2f45', 1.25))), at(STUDY, box(0.85, 0.9, 0.06, x, y, 0.26, shade('#7a2f45', 0.85))));
    for (const x of [-0.24, 0.24]) lit.push(at(STUDY, bead(0.1, x, 1.6, 0.34, GOLD)));
    lit.push(at(STUDY, tint(new THREE.CircleGeometry(0.42, 20).translate(0, 3.72, 0.44), '#7a2f45')), at(STUDY, tint(new THREE.TorusGeometry(0.42, 0.06, 5, 20).translate(0, 3.72, 0.44), GOLD)), at(STUDY, tint(new THREE.SphereGeometry(0.1, 7, 6).scale(1, 3.2, 0.4).rotateZ(-0.6).translate(0.04, 3.76, 0.47), '#ffffff')), at(STUDY, box(2.6, 0.05, 1.3, 0, 0.05, 1.1, '#3f6a5e')), at(STUDY, box(2.2, 0.05, 0.95, 0, 0.065, 1.1, GOLD)));
    for (const x of [-2.5, 2.5]) {
      const [g, l]: [Geo[], Geo[]] = [[], []];
      lamp(l, g, x, 2.7, 0.4, 1.5);
      for (const o of l) lit.push(at(STUDY, o));
      for (const o of g) glows.push(at(STUDY, o));
    }
    // The Pet Room's: green, with a paw over it, a mat that's been slept on, and a flap for whatever size you happen to be.
    const GREEN = '#3f8f74';
    lit.push(at(PETROOM, box(2.7, 2.84, 0.2, 0, 1.42, 0.1, GREEN, 0.82)), at(PETROOM, box(3.4, 0.24, 0.44, 0, 2.94, 0.1, CREAM)), at(PETROOM, bead(0.1, 1.08, 1.75, 0.28, GOLD)));
    for (const x of [-1.52, 1.52]) lit.push(at(PETROOM, box(0.3, 2.9, 0.38, x, 1.45, 0.1, CREAM)));
    for (const [x, w, h] of [[-0.47, 1.35, 1.95], [0.5, 0.42, 0.55], [0.95, 0.26, 0.32]]) lit.push(at(PETROOM, box(w + 0.12, h + 0.08, 0.06, x, h / 2 + 0.08, 0.2, GOLD)), at(PETROOM, box(w, h, 0.06, x, h / 2 + 0.08, 0.23, shade(GREEN, 0.62))));
    lit.push(at(PETROOM, tint(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 24).rotateX(Math.PI / 2).translate(0, 3.52, 0.3), GREEN)), at(PETROOM, tint(new THREE.TorusGeometry(0.56, 0.06, 6, 24).translate(0, 3.52, 0.36), GOLD)), ...paw(0.42, 0, 3.46, 0.4, '#ffffff').map((g) => at(PETROOM, g)));
    lit.push(at(PETROOM, box(2.4, 0.05, 1.2, 0, 0.05, 1.05, '#7a4f30')), at(PETROOM, box(2.1, 0.05, 0.9, 0, 0.06, 1.05, '#c9a070')));
    {
      const [g, l]: [Geo[], Geo[]] = [[], []];
      for (const x of [-2.1, 2.1]) lamp(l, g, x, 2.7, 0.4, 1.3);
      for (const o of l) lit.push(at(PETROOM, o));
      for (const o of g) glows.push(at(PETROOM, o));
    }
    // The way out.
    lit.push(at(0, box(3.2, 3.7, 0.24, 0, 1.85, 0, '#7a4f30', 0.8)), at(0, box(0.1, 3.6, 0.3, 0, 1.8, 0.02, '#3a2216')), at(0, box(4, 0.35, 0.5, 0, 3.8, 0.05, GOLD)));
    for (const x of [-1.8, 1.8]) lit.push(at(0, box(0.36, 3.8, 0.5, x, 1.9, 0.05, GOLD)));
    // Everybody's letters, in a wall of pigeonholes, and the desk in front of them.
    lit.push(at(5, box(4.4, 3.6, 0.5, 0, 1.8, 0.2, WOOD)), at(5, box(4.7, 0.22, 0.7, 0, 3.7, 0.2, GOLD)));
    for (let k = 0; k < 40; k++) {
      const [x, y] = [-1.85 + (k % 8) * 0.53, 0.55 + Math.floor(k / 8) * 0.64];
      lit.push(at(5, box(0.42, 0.5, 0.06, x, y, 0.45, DARK)));
      if ((k * 7) % 5 < 3) lit.push(at(5, box(0.28, 0.2, 0.06, x, y - 0.12, 0.49, (k * 3) % 4 ? CREAM : '#e8a0a0').rotateZ(0)));
    }
    const desk = (g: Geo) => g.rotateY(-0.34).translate(4.6, 0, -7.4);
    lit.push(desk(box(4, 1, 0.9, 0, 0.5, 0, WOOD, 0.8)), desk(box(4.3, 0.14, 1.2, 0, 1.07, 0, DARK)), desk(box(4, 0.08, 0.95, 0, 0.9, 0, GOLD)), desk(box(0.8, 0.12, 0.6, -1, 1.2, 0, '#7a2f45')), desk(rod(0.16, 0.05, 0.16, 0.5, 1.14, 0.1, GOLD, 10)));
    const [dl, dg]: [Geo[], Geo[]] = [[], []];
    lamp(dl, dg, 1.6, 1.45, 0, 1.3);
    for (const o of dl) lit.push(desk(o));
    for (const o of dg) glows.push(desk(o));
    // The fire, and somewhere to sit by it.
    lit.push(at(2, box(3.4, 3, 0.9, 0, 1.5, 0.2, '#a89a94', 0.85)), at(2, box(3.9, 0.24, 1.2, 0, 3, 0.25, CREAM)), at(2, box(1.9, 1.7, 0.1, 0, 0.95, 0.63, '#2a1a18')), at(2, box(1.6, 1.4, 0.8, 0, 3.8, 0.2, '#a89a94')));
    for (const [x, h, w, c] of [[-0.45, 0.9, 0.3, '#ff8a2a'], [0, 1.35, 0.42, '#ffb03a'], [0.45, 0.85, 0.3, '#ff8a2a'], [0, 0.8, 0.26, '#fff0a8']] as const) glows.push(at(2, tint(new THREE.ConeGeometry(w, h, 7).translate(x, 0.2 + h / 2, c === '#fff0a8' ? 0.85 : 0.75), c)));
    const seat = (x: number, z: number, a: number, c: string) => lit.push(...chair(c).map((g) => g.rotateY(a).translate(x, 0, z)));
    seat(8.6, 2.2, 0.9, '#a8433a');
    seat(8.6, 6.2, 1.5, '#3f7f6a');
    lit.push(rod(0.7, 0.7, 0.08, 10, 0.7, 4.2, WOOD, 16), rod(0.12, 0.09, 0.7, 10, 0, 4.2, DARK, 8), rod(0.13, 0.15, 0.18, 9.8, 0.78, 4.2, CREAM, 10), rod(0.13, 0.15, 0.18, 10.3, 0.78, 4.4, '#8fc0d8', 10));
    seat(-8.4, 4.6, 0.6 + Math.PI / 2, '#8a5aa8');
    seat(-9.4, 7, 1.9, '#c08a3a');
    // The stairs. They go wherever somebody's asked them to.
    const stair = paint('#ffffff', { vertexColors: true });
    for (const [f, start, v] of [[1, 0.6, 0.07], [2, 3.4, -0.05], [4, 5.2, 0.06], [5, 1.8, -0.08], [7, 4, 0.05], [9, 2.4, -0.06]] as const) {
      const steps: Geo[] = [];
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 1.25;
        const y = (i / 13) * STOREY;
        steps.push(box(2.1, 0.16, 0.95, 0, 0, 0, i % 2 ? WOOD : '#a56a42').rotateY(a + Math.PI / 2).rotateY(Math.PI / 2).translate(Math.sin(a) * 11.4, y, Math.cos(a) * 11.4));
        for (const out of [10.45, 12.35]) steps.push(rod(0.04, 0.04, 0.9, Math.sin(a) * out, y, Math.cos(a) * out, GOLD, 5), bead(0.09, Math.sin(a) * out, y + 0.95, Math.cos(a) * out, GOLD, 5));
      }
      const mesh = new THREE.Mesh(mergeGeometries(steps)!, stair);
      mesh.position.y = f * STOREY;
      mesh.rotation.y = start;
      this.flights.push({ mesh, v });
      this.group.add(mesh);
    }
    // And the lanterns it's called after, hanging about on nothing at all.
    const cages: Geo[] = [];
    const lights: Geo[] = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4;
      const r = 1.5 + ((i * 37) % 60) / 10;
      lamp(cages, lights, Math.sin(a) * r, 6.6 + i * 1.7, Math.cos(a) * r, 1.6 + ((i * 13) % 7) / 6);
    }
    this.lanterns = new THREE.Group().add(new THREE.Mesh(mergeGeometries(cages)!, stair), new THREE.Mesh(mergeGeometries(lights)!, new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.group.add(this.lanterns);
  }

  private room(lit: Geo[], glows: Geo[], quilt: string) {
    const R = ROOM_R + 0.3;
    const HIGH = 4.6;
    for (let i = 0; i < 16; i++) {
      // Boards, run on under the wall.
      const x = -R + ((i + 0.5) / 16) * 2 * R;
      const near = Math.max(0, Math.abs(x) - R / 16);
      lit.push(box((2 * R) / 16 - 0.03, 0.04, 2 * Math.sqrt(R * R - near * near), x, 0, 0, shade('#b98458', 0.88 + ((i * 7) % 5) * 0.05)));
    }
    lit.push(tint(new THREE.CircleGeometry(R + 0.2, 36).rotateX(-Math.PI / 2).translate(0, -0.03, 0), DARK));
    lit.push(inside(new THREE.CylinderGeometry(R, R, HIGH, 36, 1, true).translate(0, HIGH / 2, 0), '#d8b48e', 0.85), inside(new THREE.CylinderGeometry(R - 0.08, R - 0.08, 1.1, 36, 1, true).translate(0, 0.55, 0), WOOD));
    for (const [y, r] of [[1.1, 0.07], [HIGH, 0.16]]) lit.push(tint(new THREE.TorusGeometry(R - 0.05, r, 5, 40).rotateX(Math.PI / 2).translate(0, y, 0), DARK));
    lit.push(inside(new THREE.ConeGeometry(R + 0.1, 2.8, 36, 1, true).translate(0, HIGH + 1.4, 0), '#8f6a8a', 1));
    for (let i = 0; i < 6; i++) lit.push(tint(new THREE.CylinderGeometry(0.1, 0.1, Math.hypot(R, 2.8), 5).rotateZ(Math.atan2(R, 2.8)).translate(-R / 2, HIGH + 1.36, 0).rotateY((i / 6) * TAU), DARK));
    // The rug.
    for (const [r0, r1, c] of [[0, 2.3, quilt], [2.3, 2.6, GOLD], [2.6, 3.3, shade(quilt, 0.7)]] as const) lit.push(tint(new THREE.RingGeometry(r0, r1, 32).rotateX(-Math.PI / 2).translate(0, 0.045, 0.6), c));
    // The window over the desk, and the city outside it, a good deal further down than it ought to be.
    const arch = (w: number, h: number) => new THREE.Shape().moveTo(-w, 0).lineTo(w, 0).lineTo(w, h).absarc(0, h, w, 0, Math.PI, false) as THREE.Shape;
    const wz = -R + 0.42;
    glows.push(tint(new THREE.ShapeGeometry(arch(1.5, 1.3), 14).translate(0, 1.45, wz), '#3d4f9a'));
    glows.push(tint(new THREE.CircleGeometry(0.3, 16).translate(0.75, 3.35, wz + 0.02), '#fff3c8'));
    for (let i = 0; i < 16; i++) glows.push(tint(new THREE.CircleGeometry(0.02 + ((i * 5) % 3) * 0.01, 5).translate(-1.35 + ((i * 47) % 100) / 37, 2.35 + ((i * 29) % 40) / 32, wz + 0.02), '#ffffff'));
    for (let i = 0; i < 9; i++) {
      const [x, h] = [-1.3 + i * 0.325, 0.22 + ((i * 7) % 5) * 0.07];
      glows.push(tint(new THREE.PlaneGeometry(0.3, h).translate(x, 1.47 + h / 2, wz + 0.02), '#232b5c'), tint(new THREE.CircleGeometry(0.17, 3).rotateZ(Math.PI / 2).translate(x, 1.5 + h, wz + 0.021), '#2b3468'), tint(new THREE.PlaneGeometry(0.05, 0.07).translate(x, 1.47 + h * 0.55, wz + 0.03), '#ffcf7a'));
    }
    lit.push(tint(new THREE.TorusGeometry(1.56, 0.12, 6, 20, Math.PI).translate(0, 2.75, wz), CREAM), box(3.5, 0.16, 0.5, 0, 1.4, wz + 0.1, CREAM), box(0.08, 2.8, 0.08, 0, 2.8, wz + 0.04, CREAM), box(3, 0.08, 0.08, 0, 2.7, wz + 0.04, CREAM));
    for (const x of [-1.56, 1.56]) lit.push(box(0.22, 1.4, 0.22, x, 2.05, wz, CREAM), box(0.5, 2.7, 0.16, x * 1.3, 2.7, wz + 0.22, quilt, 0.75));
    // The desk: a candle, some ink, and paper to write on.
    lit.push(box(2.6, 0.12, 1.15, 0, 0.96, DESK_Z, WOOD), box(0.7, 0.9, 1, -0.9, 0.45, DESK_Z, DARK), box(0.7, 0.9, 1, 0.9, 0.45, DESK_Z, DARK));
    for (const x of [-0.9, 0.9]) for (const y of [0.28, 0.62]) lit.push(bead(0.05, x, y, DESK_Z + 0.53, GOLD, 6));
    lit.push(box(0.5, 0.015, 0.66, 0, 1.03, DESK_Z + 0.12, '#fff6dc').rotateY(0), rod(0.1, 0.07, 0.16, 0.5, 1.02, DESK_Z - 0.1, '#27304f', 8), tint(new THREE.ConeGeometry(0.05, 0.5, 4).rotateZ(-0.4).translate(0.62, 1.38, DESK_Z - 0.1), '#ffffff'));
    lit.push(rod(0.18, 0.2, 0.05, 0.95, 1.02, DESK_Z + 0.1, GOLD, 10), rod(0.07, 0.06, 0.34, 0.95, 1.05, DESK_Z + 0.1, '#fff4d8', 8));
    glows.push(tint(new THREE.SphereGeometry(0.08, 7, 6).scale(1, 2, 1).translate(0.95, 1.55, DESK_Z + 0.1), '#ffd27a'));
    for (const [i, c] of ['#a8433a', '#3f7f6a', '#c08a3a'].entries()) lit.push(box(0.62 - i * 0.05, 0.1, 0.44, -0.9, 1.07 + i * 0.1, DESK_Z - 0.1, c));
    // The bed, and somebody else's cat.
    const bed = BED.lie.x + 0.2;
    lit.push(box(1.9, 0.36, 3.3, bed, 0.32, -0.4, WOOD), box(1.75, 0.24, 3.1, bed, 0.6, -0.4, CREAM), box(1.86, 0.2, 2.1, bed, 0.68, 0.12, quilt), box(1.88, 0.21, 0.3, bed, 0.69, -0.85, GOLD), box(1.3, 0.22, 0.6, bed, 0.8, -1.55, '#ffffff'), box(2, 1.5, 0.16, bed, 0.75, -2.1, DARK), box(2, 0.8, 0.16, bed, 0.4, 1.3, DARK));
    const FUR = '#3a3440';
    const cat: Geo[] = [];
    cat.push(tint(new THREE.SphereGeometry(0.34, 10, 7).scale(1.2, 0.62, 1).translate(-4.6, 0.95, 0.5), FUR), bead(0.19, -4.24, 1, 0.72, FUR), tint(new THREE.TorusGeometry(0.36, 0.06, 5, 12, 3).rotateX(Math.PI / 2).translate(-4.6, 0.84, 0.52), FUR));
    for (const x of [-4.34, -4.15]) cat.push(tint(new THREE.ConeGeometry(0.06, 0.13, 4).translate(x, 1.19, 0.72), FUR));
    this.cat = new THREE.Mesh(mergeGeometries(cat.map((g) => (g.index ? g.toNonIndexed() : g).translate(4.6, -0.78, -0.5)))!, paint('#ffffff', { vertexColors: true }));
    this.cat.position.set(bed + 0.4, 0.78, 0.55);
    this.group.add(this.cat);
    // Somewhere for your clothes, somewhere for your books, and a hook for your hat.
    lit.push(box(1.1, 2.9, 1.9, 7.9, 1.45, -2.6, WOOD, 0.85), box(0.06, 2.5, 0.84, 7.33, 1.45, -3.05, DARK), box(0.06, 2.5, 0.84, 7.33, 1.45, -2.15, DARK), box(1.2, 0.16, 2.1, 7.9, 2.95, -2.6, GOLD));
    lit.push(box(0.7, 2.7, 2, 8.4, 1.35, 1.7, DARK));
    for (let k = 0; k < 24; k++) lit.push(box(0.3, 0.42 + ((k * 5) % 4) * 0.05, 0.17, 8.08, 0.62 + Math.floor(k / 8) * 0.78, 0.98 + (k % 8) * 0.205, DOORS[(k * 5) % DOORS.length]));
    for (let k = 0; k < 4; k++) lit.push(box(0.6, 0.07, 1.9, 8.2, 0.36 + k * 0.78, 1.7, WOOD));
    // And, now there's the room for it, somewhere to sit and read them.
    lit.push(...chair(quilt).map((g) => g.rotateY(-Math.PI * 0.75).translate(5, 0, 5)), rod(0.42, 0.42, 0.07, 6.5, 0.66, 3.9, WOOD, 14), rod(0.09, 0.07, 0.66, 6.5, 0, 3.9, DARK, 7), box(0.4, 0.09, 0.3, 6.42, 0.78, 3.95, '#a8433a'), box(0.36, 0.08, 0.28, 6.42, 0.865, 3.95, '#3f7f6a'));
    lamp(lit, glows, 6.72, 1.0, 3.75, 0.9);
    // The door.
    lit.push(box(1.9, 3.1, 0.2, 0, 1.55, R - 0.25, '#2f7f8a', 0.82), box(2.5, 0.26, 0.4, 0, 3.22, R - 0.25, GOLD), bead(0.09, -0.68, 1.45, R - 0.45, GOLD));
    for (const x of [-1.1, 1.1]) lit.push(box(0.26, 3.2, 0.34, x, 1.6, R - 0.25, GOLD));
    lit.push(rod(0.03, 0.03, HIGH - 1.45, 0, 4.2, 0, GOLD, 5));
    lamp(lit, glows, 0, 3.95, 0, 2.6);
  }

  /** Venn's: two floors of books, a fire, and a desk where all those letters were written. */
  private study(lit: Geo[], glows: Geo[]) {
    const R = STUDY_R + 0.3;
    const HIGH = 9.2;
    const UP = 4.4;
    const PLUM = '#7a2f45';
    const GREEN = '#4f7d70';
    const at = (a: number, g: Geo, out = R - 0.05) => against(g, a, out);
    const both = (a: number, make: (l: Geo[], g: Geo[]) => void, out?: number) => {
      const [l, g]: [Geo[], Geo[]] = [[], []];
      make(l, g);
      for (const o of l) lit.push(at(a, o, out));
      for (const o of g) glows.push(at(a, o, out));
    };
    // The floor, laid in a ring of points, and a carpet nearly as big as your whole room.
    for (let k = 0; k < 5; k++) for (let i = 0; i < 24; i++) lit.push(tint(new THREE.RingGeometry((k * R) / 5, ((k + 1) * R) / 5 + 0.02, 2, 1, (i / 24) * TAU, TAU / 24).rotateX(-Math.PI / 2), shade('#9a6440', (i + k) % 2 ? 0.92 : 1.08)));
    for (const [r0, r1, c] of [[0, 1.2, GOLD], [1.2, 5.4, PLUM], [5.4, 5.7, GOLD], [5.7, 6.6, '#2f4f5a'], [6.6, 6.9, GOLD]] as const) lit.push(tint(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2).translate(0, 0.04, 0.4), c));
    for (let i = 0; i < 20; i++) lit.push(tint(new THREE.CircleGeometry(0.22, 4).rotateX(-Math.PI / 2).translate(Math.sin((i / 20) * TAU) * 4.5, 0.05, 0.4 + Math.cos((i / 20) * TAU) * 4.5), GOLD));
    // The walls, panelled to waist height, and a ceiling like the inside of a bell, painted with stars.
    lit.push(inside(new THREE.CylinderGeometry(R, R, HIGH, 48, 1, true).translate(0, HIGH / 2, 0), GREEN, 0.85), inside(new THREE.CylinderGeometry(R - 0.08, R - 0.08, 1.2, 48, 1, true).translate(0, 0.6, 0), WOOD));
    for (const [y, r, c] of [[1.2, 0.08, GOLD], [HIGH, 0.22, GOLD], [0.1, 0.14, DARK]] as const) lit.push(tint(new THREE.TorusGeometry(R - 0.06, r, 5, 48).rotateX(Math.PI / 2).translate(0, y, 0), c));
    lit.push(inside(new THREE.SphereGeometry(R + 0.1, 32, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.38, 1).translate(0, HIGH, 0), '#34406e', 1));
    for (let i = 0; i < 90; i++) {
      const [a, e] = [i * 2.4, 0.2 + ((i * 37) % 100) / 78];
      const r = R - 0.15;
      glows.push(tint(new THREE.CircleGeometry(0.05 + ((i * 7) % 4) * 0.018, 5).rotateX(Math.PI / 2).translate(Math.sin(a) * Math.cos(e) * r, HIGH + Math.sin(e) * r * 0.38, Math.cos(a) * Math.cos(e) * r), i % 5 ? '#ffe9b0' : '#ffffff'));
    }
    // The gallery round it, with its rail.
    lit.push(tint(new THREE.RingGeometry(R - 1.5, R, 48).rotateX(Math.PI / 2).translate(0, UP - 0.2, 0), DARK), tint(new THREE.RingGeometry(R - 1.5, R, 48).rotateX(-Math.PI / 2).translate(0, UP, 0), WOOD));
    lit.push(tint(new THREE.CylinderGeometry(R - 1.5, R - 1.5, 0.34, 48, 1, true).scale(-1, 1, 1).translate(0, UP - 0.1, 0), GOLD));
    lit.push(tint(new THREE.TorusGeometry(R - 1.45, 0.07, 5, 48).rotateX(Math.PI / 2).translate(0, UP + 0.95, 0), DARK));
    for (let i = 0; i < 48; i++) lit.push(at((i / 48) * TAU, box(0.07, 0.95, 0.07, 0, UP + 0.47, 0, i % 4 ? WOOD : GOLD), R - 1.45));
    // Books: all round the gallery, and either side downstairs. `w` across, `h` high.
    const shelf = (a: number, w: number, h: number, y: number) =>
      both(a, (l) => {
        l.push(box(w + 0.3, h, 0.5, 0, y + h / 2, 0.25, DARK), box(w + 0.45, 0.18, 0.66, 0, y + h, 0.28, GOLD));
        const rows = Math.floor(h / 0.72);
        for (let r = 0; r < rows; r++) {
          const by = y + 0.16 + r * 0.72;
          l.push(box(w, 0.07, 0.6, 0, by, 0.3, WOOD));
          let x = -w / 2 + 0.1;
          for (let k = 0; x < w / 2 - 0.12; k++) {
            const n = k * 7 + r * 11 + Math.round(a * 5);
            const t = 0.13 + (n % 3) * 0.045;
            const tall = 0.4 + ((n * 5) % 5) * 0.035;
            // (A gap here and there, where one's been borrowed.)
            if (n % 9) l.push(box(t, tall, 0.1, x + t / 2, by + tall / 2 + 0.03, 0.53, DOORS[(n * 3) % DOORS.length], 0.8));
            x += t + 0.025;
          }
        }
      });
    for (let i = 0; i < 12; i++) if (i !== 6) shelf(((i + 0.5) / 12) * TAU, 4.6, 2.9, UP);
    for (const a of [-1.95, -1.55, -1.15, -0.75, 0.62]) shelf(a, 4.2, 3.7, 0);
    // The ladder up to the gallery.
    for (const x of [-0.42, 0.42]) lit.push(at(-1.35, box(0.09, 4.9, 0.09, 0, 0, 0, GOLD).rotateX(-0.2).translate(x, 2.35, 1.15)));
    for (let k = 0; k < 11; k++) lit.push(at(-1.35, box(0.84, 0.07, 0.08, 0, 0.3 + k * 0.42, 1.55 - k * 0.083, WOOD)));
    // A window three times the size of yours, and the city a long way down outside it.
    const arch = (w: number, h: number) => new THREE.Shape().moveTo(-w, 0).lineTo(w, 0).lineTo(w, h).absarc(0, h, w, 0, Math.PI, false) as THREE.Shape;
    both(Math.PI, (l, g) => {
      const [W, Y, H] = [2.95, 1.35, 3.4];
      g.push(tint(new THREE.ShapeGeometry(arch(W, H), 18).translate(0, Y, 0.5), '#3d4f9a'), tint(new THREE.CircleGeometry(0.6, 20).translate(1.3, Y + 4.7, 0.52), '#fff3c8'));
      for (let i = 0; i < 40; i++) g.push(tint(new THREE.CircleGeometry(0.025 + ((i * 5) % 3) * 0.012, 5).translate(-2.55 + ((i * 47) % 100) / 19.5, Y + 1.5 + ((i * 29) % 60) / 27, 0.52), '#ffffff'));
      for (let i = 0; i < 18; i++) {
        const [x, h] = [-2.77 + i * 0.326, 0.35 + ((i * 7) % 5) * 0.16];
        g.push(tint(new THREE.PlaneGeometry(0.31, h).translate(x, Y + h / 2, 0.53), '#232b5c'), tint(new THREE.CircleGeometry(0.2, 3).rotateZ(Math.PI / 2).translate(x, Y + 0.05 + h, 0.531), '#2b3468'));
        for (let q = 0; q < 1 + (i % 3); q++) g.push(tint(new THREE.PlaneGeometry(0.05, 0.08).translate(x + (q % 2 ? 0.07 : -0.06), Y + 0.15 + q * 0.17, 0.54), '#ffcf7a'));
      }
      l.push(tint(new THREE.TorusGeometry(W + 0.08, 0.17, 6, 24, Math.PI).translate(0, Y + H, 0.55), GOLD), box(W * 2 + 0.7, 0.22, 0.7, 0, Y - 0.08, 0.6, CREAM));
      for (const x of [-W - 0.08, W + 0.08]) l.push(box(0.32, H, 0.34, x, Y + H / 2, 0.55, GOLD), box(0.95, 5, 0.24, x * 1.24, 2.7, 0.8, PLUM, 0.7), box(1.05, 0.24, 0.34, x * 1.24, 2.9, 0.82, GOLD));
      for (const x of [-0.85, 0.85]) l.push(box(0.08, H + 2.2, 0.08, x, Y + H / 2 + 1.05, 0.58, CREAM));
      for (const y of [1.2, 2.4, 3.5]) l.push(box(W * 2, 0.08, 0.08, 0, Y + y, 0.58, CREAM));
    });
    // The desk: heaps of paper, a pot of ink for every king there is, their seals, and the stamp.
    const Z = VENN_DESK;
    lit.push(box(4.4, 0.16, 1.7, 0, 1, Z, WOOD), box(4.55, 0.07, 1.85, 0, 1.06, Z, GOLD), box(4, 0.03, 1.4, 0, 1.1, Z, '#3f6a5e'), box(4, 0.92, 0.12, 0, 0.5, Z + 0.62, DARK));
    for (const x of [-1.6, 1.6]) lit.push(box(1, 0.94, 1.45, x, 0.47, Z, DARK), box(0.8, 0.7, 0.05, x, 0.5, Z + 0.74, WOOD), bead(0.06, x, 0.6, Z + 0.79, GOLD, 6));
    for (const [x, z, n] of [[-1.75, -0.2, 9], [-1.1, 0.3, 4], [1.8, -0.35, 13]] as const) for (let k = 0; k < n; k++) lit.push(box(0.52, 0.055, 0.68, x, 1.14 + k * 0.06, Z + z, k % 3 ? '#fff6dc' : CREAM).translate(-x, 0, -Z - z).rotateY(((k * 7) % 5) * 0.07 - 0.14).translate(x, 0, Z + z));
    lit.push(box(0.6, 0.02, 0.8, 0, 1.12, Z + 0.2, '#ffffff'));
    for (const [i, c] of ['#c8443a', '#3f6fc0', '#4f9a5a', '#8fb8d8'].entries()) {
      const x = 0.55 + i * 0.24;
      lit.push(rod(0.09, 0.06, 0.15, x, 1.12, Z - 0.45, c, 8), tint(new THREE.SphereGeometry(0.05, 6, 5).scale(0.5, 5, 1).rotateZ(-0.3 + i * 0.12).translate(x + 0.05, 1.5, Z - 0.45), '#ffffff'));
      lit.push(rod(0.07, 0.05, 0.14, x, 1.12, Z + 0.45, c, 10), bead(0.06, x, 1.31, Z + 0.45, GOLD, 6));
    }
    lit.push(rod(0.15, 0.13, 0.12, -0.55, 1.12, Z + 0.3, GOLD, 12), rod(0.05, 0.05, 0.2, -0.55, 1.24, Z + 0.3, DARK, 8), bead(0.09, -0.55, 1.48, Z + 0.3, GOLD));
    glows.push(tint(new THREE.TorusGeometry(0.16, 0.022, 5, 16).rotateX(Math.PI / 2).translate(-0.55, 1.14, Z + 0.3), '#ff6a4a'));
    lit.push(...chair(PLUM).map((g) => g.translate(0, 0.02, Z - 1.35)));
    // More of the same, hung up on a string to dry, from the bookcase to the window and from the window to the cupboard.
    for (const [x0, z0, x1, z1] of [[-11.9, -5.4, -4.6, -11.9], [4.6, -11.9, 11.7, -5.9]]) {
      for (let k = 0; k < 16; k++) {
        const hang = (t: number): [number, number, number] => [x0 + (x1 - x0) * t, 3.75 - 0.55 * Math.sin(t * Math.PI), z0 + (z1 - z0) * t];
        const [x, y, z] = hang(k / 16);
        const [nx, ny, nz] = hang((k + 1) / 16);
        const yaw = Math.atan2(z0 - z1, x1 - x0);
        lit.push(box(Math.hypot(nx - x, nz - z), 0.03, 0.03, 0, 0, 0, CREAM).rotateZ(Math.atan2(ny - y, Math.hypot(nx - x, nz - z))).rotateY(yaw).translate((x + nx) / 2, (y + ny) / 2, (z + nz) / 2));
        if (k && k % 5) lit.push(box(0.44, 0.62, 0.02, 0, -0.32, 0, k % 4 ? '#fff6dc' : '#f0dcb4').rotateZ(((k * 5) % 3) * 0.05 - 0.05).rotateY(yaw).translate(x, y, z), box(0.07, 0.13, 0.07, x, y, z, k % 2 ? '#a8433a' : GOLD));
      }
    }
    // The fire, with a painting over it, and two chairs that have been sat in.
    both(Math.PI / 2, (l, g) => {
      l.push(box(4.4, 3.1, 1, 0, 1.55, 0.3, '#b8a89c', 0.85), box(5, 0.28, 1.4, 0, 3.15, 0.35, CREAM), box(2.5, 2, 0.1, 0, 1.05, 0.79, '#2a1a18'), box(3.1, 0.16, 1.2, 0, 0.08, 1.1, '#8a7a72'));
      for (const x of [-1.6, 1.6]) l.push(box(0.5, 2.9, 0.3, x, 1.5, 0.9, CREAM));
      for (const [x, h, w, c] of [[-0.6, 1.05, 0.38, '#ff8a2a'], [0, 1.55, 0.5, '#ffb03a'], [0.6, 1, 0.38, '#ff8a2a'], [0, 0.9, 0.32, '#fff0a8']] as const) g.push(tint(new THREE.ConeGeometry(w, h, 7).translate(x, 0.24 + h / 2, c === '#fff0a8' ? 1.05 : 0.95), c));
      l.push(rod(0.14, 0.14, 0.34, -1.6, 3.29, 0.5, '#3f6fc0', 10), rod(0.1, 0.16, 0.42, 1.7, 3.29, 0.5, GOLD, 10));
    });
    const seat = (x: number, z: number, a: number, c: string) => lit.push(...chair(c).map((g) => g.rotateY(a).translate(x, 0, z)));
    seat(9.6, -1.9, 0.75, PLUM);
    seat(9.6, 1.9, Math.PI - 0.75, '#3f6a5e');
    lit.push(rod(0.6, 0.6, 0.08, 9.9, 0.72, 0, WOOD, 16), rod(0.12, 0.09, 0.72, 9.9, 0, 0, DARK, 8), rod(0.2, 0.22, 0.2, 9.8, 0.8, 0.1, '#8fc0d8', 10), rod(0.24, 0.24, 0.03, 10.1, 0.8, -0.2, CREAM, 12), bead(0.08, 10.08, 0.86, -0.2, '#c08a3a', 6));
    // The lunch cupboard, standing open. (There's cheese.)
    both((3 * Math.PI) / 4, (l) => {
      l.push(box(2.2, 3.1, 0.12, 0, 1.55, 0.1, '#d8a860'), box(2.4, 0.2, 1, 0, 3.15, 0.45, GOLD), box(2.4, 0.3, 1, 0, 0.15, 0.45, WOOD));
      for (const x of [-1.12, 1.12]) l.push(box(0.12, 2.9, 0.85, x, 1.6, 0.45, WOOD), box(0.1, 2.8, 1.05, 0, 0, 0, WOOD).rotateY(x * 0.75).translate(x * 1.38, 1.62, 1.28));
      for (const y of [0.95, 1.65, 2.35]) l.push(box(2.2, 0.07, 0.8, 0, y, 0.45, WOOD));
      l.push(rod(0.34, 0.34, 0.26, -0.6, 0.99, 0.5, '#f2c84a', 14), rod(0.26, 0.26, 0.24, -0.6, 1.25, 0.5, '#f6dc8a', 14), box(0.75, 0.32, 0.4, 0.5, 1.15, 0.5, '#c08a4a'), rod(0.14, 0.14, 0.36, -0.8, 1.69, 0.5, '#a8433a', 9), rod(0.14, 0.14, 0.42, -0.4, 1.69, 0.5, '#6a8a4a', 9));
      for (let k = 0; k < 6; k++) l.push(box(0.5, 0.05, 0.4, 0.5, 1.72 + k * 0.055, 0.5, k % 2 ? '#fff6dc' : CREAM));
      for (let k = 0; k < 5; k++) l.push(bead(0.13, -0.75 + k * 0.36, 2.51, 0.5, k % 2 ? '#c8443a' : '#8ab04a', 7));
    }, R - 0.6);
    // A bed with curtains round it.
    const bed = (g: Geo) => g.rotateY(Math.PI / 4).translate(-9.4, 0, -6.4);
    lit.push(...[box(2.7, 0.45, 3.5, 0, 0.36, 0, DARK), box(2.55, 0.3, 3.35, 0, 0.72, 0, CREAM), box(2.66, 0.24, 2.4, 0, 0.82, 0.45, PLUM), box(2.68, 0.25, 0.35, 0, 0.83, -0.65, GOLD), box(0.95, 0.28, 0.62, -0.62, 0.98, -1.25, '#ffffff'), box(0.95, 0.28, 0.62, 0.62, 0.98, -1.25, '#ffffff'), box(2.9, 2, 0.18, 0, 1.2, -1.75, DARK), box(3, 0.3, 3.75, 0, 3.42, 0, PLUM), box(3.1, 0.1, 3.85, 0, 3.28, 0, GOLD)].map(bed));
    for (const x of [-1.32, 1.32]) for (const z of [-1.7, 1.7]) lit.push(bed(box(0.16, 3.3, 0.16, x, 1.65, z, DARK)), bed(rod(0.2, 0.12, 2.4, x * 0.96, 0.9, z * 0.93, PLUM, 7)));
    // The clock, which is always behind.
    both(-0.38, (l, g) => {
      l.push(box(0.95, 3.2, 0.6, 0, 1.6, 0.4, DARK), box(1.15, 0.2, 0.8, 0, 3.25, 0.4, GOLD), box(0.5, 1.5, 0.05, 0, 1.3, 0.71, WOOD), rod(0.17, 0.17, 0.04, 0, 0, 0, GOLD, 14).rotateX(Math.PI / 2).translate(0.06, 0.85, 0.76), box(0.03, 0.9, 0.03, 0.03, 1.4, 0.76, GOLD).rotateZ(0));
      g.push(tint(new THREE.CircleGeometry(0.34, 20).translate(0, 2.62, 0.72), '#fff3d0'), tint(new THREE.PlaneGeometry(0.04, 0.26).translate(0, 0.11, 0).rotateZ(0.9).translate(0, 2.62, 0.73), '#3a2216'), tint(new THREE.PlaneGeometry(0.05, 0.19).translate(0, 0.08, 0).rotateZ(-1.2).translate(0, 2.62, 0.73), '#3a2216'));
    });
    // The door, and the big light over it all.
    lit.push(box(3.2, 3.5, 0.22, 0, 1.75, R - 0.25, PLUM, 0.82), box(0.07, 3.4, 0.28, 0, 1.7, R - 0.27, shade(PLUM, 0.5)), box(4, 0.3, 0.5, 0, 3.62, R - 0.25, GOLD));
    for (const x of [-1.78, 1.78]) lit.push(box(0.34, 3.5, 0.42, x, 1.75, R - 0.25, GOLD));
    for (const x of [-0.22, 0.22]) lit.push(bead(0.09, x, 1.6, R - 0.45, GOLD));
    lit.push(rod(0.05, 0.05, 5.8, 0, 8.4, 0, GOLD, 6), rod(0.3, 0.12, 0.5, 0, 8, 0, GOLD, 10));
    for (const [r, y, n] of [[2.5, 7.9, 12], [1.35, 8.6, 7]] as const) {
      lit.push(tint(new THREE.TorusGeometry(r, 0.07, 5, 30).rotateX(Math.PI / 2).translate(0, y, 0), GOLD));
      for (let i = 0; i < n; i++) lamp(lit, glows, Math.sin((i / n) * TAU) * r, y + 0.35, Math.cos((i / n) * TAU) * r, 1.3);
      for (let i = 0; i < 2; i++) lit.push(box(r * 2, 0.06, 0.06, 0, y, 0, GOLD).rotateY((i * Math.PI) / 2));
    }
  }

  update(dt: number, clock: number, council: Sim['council']) {
    // (Fast asleep.)
    if (this.cat && !this.cat.userData.real) {
      const c = catnap();
      if (c) {
        c.position.copy(this.cat.position);
        c.rotation.y = 0.5;
        c.userData.real = true;
        this.group.remove(this.cat);
        this.group.add((this.cat = c));
      }
    }
    if (this.cat) this.cat.scale.set(1, 1 + 0.045 * Math.sin(clock * 1.6), 1 + 0.015 * Math.sin(clock * 1.6));
    for (const f of this.flights) f.mesh.rotation.y += f.v * dt;
    if (this.lanterns) {
      this.lanterns.position.y = 0.35 * Math.sin(clock * 0.5);
      this.lanterns.rotation.y = clock * 0.02;
    }
    this.glow.power += (this.power * (1 + 0.12 * Math.sin(clock * 9) * Math.sin(clock * 5.3)) - this.glow.power) * Math.min(1, dt * 8);
    // The note: out of his hand and down on the mat, and then under, as he pushes it (see `slip` in deeds.ts).
    if (council?.order !== 'door') {
      this.note.visible = false;
      this.slid = 0;
      return;
    }
    this.slid += dt;
    const k = Math.min(1, Math.max(0, (this.slid - 1.65) / 0.65));
    const a = (NEIGHBOR / 12) * TAU;
    const out = HALL_R - 0.95 + 1.35 * k * k * (3 - 2 * k);
    this.note.visible = this.slid > 1.58 && k < 1;
    this.note.position.set(Math.sin(a) * out, 0.09, Math.cos(a) * out);
    this.note.rotation.y = a + 0.12;
  }
  private slid = 0;
}
