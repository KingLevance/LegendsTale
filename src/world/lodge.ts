/* Lantern House: a hall with a ring of doors round it, and another over that, and another, all the way up out of sight,
   with the stairs swinging about between them. From the street it's got three floors. And your own room in it.
   (What's said there is in engine/lodge.ts.) Whatever stands still is two drawings, as in the schools' halls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DESK_Z, HALL_R, MINE, NEIGHBOR, ROOM_R } from './arena';
import { paint } from './art';
import { box, rod, tint } from './halls';
import type { Glow } from './lighting';
import type { Sim } from './sim';

const TAU = Math.PI * 2;
const WOOD = '#8a5636';
const DARK = '#5c3626';
const GOLD = '#e0ad4a';
const WALL = '#b98a72';
const CREAM = '#f3e4c6';
/** From one floor to the next; how many are really there, and how many there are said to be (the rest are only lights). */
const STOREY = 4.4;
const FLOORS = 13;
const ALL = 40;
const TOP = FLOORS * STOREY;
const DUSK = new THREE.Color('#2e2850');
const DOORS = ['#3f7fa8', '#b0523f', '#4f8f5a', '#8a5aa8', '#c08a3a', '#4a6a9a', '#a84f72', '#6a8a4a'];

type Geo = THREE.BufferGeometry;
/** Something made facing you (its foot at nothing), stood against the wall, so far round and so far out. */
const against = (g: Geo, a: number, out: number, y = 0) => g.rotateY(a + Math.PI).translate(Math.sin(a) * out, y, Math.cos(a) * out);
const inside = (g: Geo, c: string, low = 1) => tint((g.index ? g.toNonIndexed() : g).scale(-1, 1, 1), c, low);
const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const bead = (r: number, x: number, y: number, z: number, c: string, n = 8) => tint(new THREE.SphereGeometry(r, n, Math.max(3, n - 2)).translate(x, y, z), c);
/** A lamp in a little cage. */
const lamp = (lit: Geo[], glows: Geo[], x: number, y: number, z: number, k = 1) => {
  glows.push(bead(0.15 * k, x, y, z, '#ffd58a'));
  lit.push(rod(0.17 * k, 0.17 * k, 0.05 * k, x, y - 0.22 * k, z, GOLD, 6), rod(0.2 * k, 0.04 * k, 0.16 * k, x, y + 0.14 * k, z, GOLD, 6));
};
/** An armchair, facing you. */
const chair = (c: string) => [box(1.2, 0.5, 1.1, 0, 0.35, 0, c), box(1.2, 1.1, 0.3, 0, 0.95, -0.45, c), box(0.28, 0.85, 1.05, -0.62, 0.5, 0.02, shade(c, 0.85)), box(0.28, 0.85, 1.05, 0.62, 0.5, 0.02, shade(c, 0.85)), box(0.85, 0.16, 0.8, 0, 0.66, 0.1, CREAM)];

export class Lodge {
  readonly group = new THREE.Group();
  readonly glow: Glow;
  private flights: { mesh: THREE.Object3D; v: number }[] = [];
  private lanterns: THREE.Object3D | null = null;
  private note: THREE.Mesh;
  private cat: THREE.Mesh | null = null;

  constructor(place: 'hall' | 'room', quilt = '#3f7fa8') {
    const lit: Geo[] = [];
    const glows: Geo[] = [];
    if (place === 'hall') this.hall(lit, glows);
    else this.room(lit, glows, quilt);
    this.glow = place === 'hall' ? { x: 11, y: 1.6, z: 6.4, color: '#ffa04a', power: 14, reach: 11 } : { x: 0.95, y: 1.7, z: DESK_Z + 0.2, color: '#ffc878', power: 7, reach: 8 };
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
    for (const i of [1, 4, 6, 9, 10, 11]) door(i, DOORS[(i * 3) % DOORS.length]);
    // Yours, with a star on it; and Perrin's, in the same storm blue as the coat, with a bucket by it that hangs crooked.
    door(MINE, '#2f7f8a', true);
    lit.push(at(MINE, tint(new THREE.OctahedronGeometry(0.26, 0).scale(1, 1.4, 0.4).translate(0, 2.25, 0.3), GOLD)), at(MINE, box(1.7, 0.05, 1, 0, 0.05, 1, '#7a2f45')));
    door(NEIGHBOR, '#4a4f96');
    lit.push(at(NEIGHBOR, box(1.7, 0.05, 1, 0, 0.05, 1, '#5a5478')));
    lit.push(at(NEIGHBOR, rod(0.2, 0.27, 0.42, 0, -0.42, 0, WOOD, 9).rotateZ(0.42).translate(-1.62, 1.7, 0.45)), at(NEIGHBOR, box(0.05, 0.05, 0.6, -1.62, 2.02, 0.3, DARK)), at(NEIGHBOR, rod(0.03, 0.03, 0.34, -1.62, 1.68, 0.45, CREAM, 5)));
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
    const HIGH = 4;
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
    for (const [r0, r1, c] of [[0, 1.7, quilt], [1.7, 1.95, GOLD], [1.95, 2.5, shade(quilt, 0.7)]] as const) lit.push(tint(new THREE.RingGeometry(r0, r1, 32).rotateX(-Math.PI / 2).translate(0, 0.045, 0.6), c));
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
    lit.push(box(1.9, 0.36, 3.3, -4.9, 0.32, -0.4, WOOD), box(1.75, 0.24, 3.1, -4.9, 0.6, -0.4, CREAM), box(1.86, 0.2, 2.1, -4.9, 0.68, 0.12, quilt), box(1.88, 0.21, 0.3, -4.9, 0.69, -0.85, GOLD), box(1.3, 0.22, 0.6, -4.9, 0.8, -1.55, '#ffffff'), box(2, 1.5, 0.16, -4.9, 0.75, -2.1, DARK), box(2, 0.8, 0.16, -4.9, 0.4, 1.3, DARK));
    const FUR = '#3a3440';
    const cat: Geo[] = [];
    cat.push(tint(new THREE.SphereGeometry(0.34, 10, 7).scale(1.2, 0.62, 1).translate(-4.6, 0.95, 0.5), FUR), bead(0.19, -4.24, 1, 0.72, FUR), tint(new THREE.TorusGeometry(0.36, 0.06, 5, 12, 3).rotateX(Math.PI / 2).translate(-4.6, 0.84, 0.52), FUR));
    for (const x of [-4.34, -4.15]) cat.push(tint(new THREE.ConeGeometry(0.06, 0.13, 4).translate(x, 1.19, 0.72), FUR));
    this.cat = new THREE.Mesh(mergeGeometries(cat.map((g) => (g.index ? g.toNonIndexed() : g).translate(4.6, -0.78, -0.5)))!, paint('#ffffff', { vertexColors: true }));
    this.cat.position.set(-4.5, 0.78, 0.55);
    this.group.add(this.cat);
    // Somewhere for your clothes, somewhere for your books, and a hook for your hat.
    lit.push(box(1.1, 2.9, 1.9, 5.9, 1.45, -2.6, WOOD, 0.85), box(0.06, 2.5, 0.84, 5.33, 1.45, -3.05, DARK), box(0.06, 2.5, 0.84, 5.33, 1.45, -2.15, DARK), box(1.2, 0.16, 2.1, 5.9, 2.95, -2.6, GOLD));
    lit.push(box(0.7, 2.7, 2, 6.4, 1.35, 1.7, DARK));
    for (let k = 0; k < 24; k++) lit.push(box(0.3, 0.42 + ((k * 5) % 4) * 0.05, 0.17, 6.08, 0.62 + Math.floor(k / 8) * 0.78, 0.98 + (k % 8) * 0.205, DOORS[(k * 5) % DOORS.length]));
    for (let k = 0; k < 4; k++) lit.push(box(0.6, 0.07, 1.9, 6.2, 0.36 + k * 0.78, 1.7, WOOD));
    // The door.
    lit.push(box(1.9, 3.1, 0.2, 0, 1.55, R - 0.25, '#2f7f8a', 0.82), box(2.5, 0.26, 0.4, 0, 3.22, R - 0.25, GOLD), bead(0.09, -0.68, 1.45, R - 0.45, GOLD));
    for (const x of [-1.1, 1.1]) lit.push(box(0.26, 3.2, 0.34, x, 1.6, R - 0.25, GOLD));
    lit.push(rod(0.03, 0.03, 1.4, 0, 3.75, 0, GOLD, 5));
    lamp(lit, glows, 0, 3.5, 0, 2.2);
  }

  update(dt: number, clock: number, council: Sim['council']) {
    // (Fast asleep.)
    if (this.cat) this.cat.scale.set(1, 1 + 0.045 * Math.sin(clock * 1.6), 1 + 0.015 * Math.sin(clock * 1.6));
    for (const f of this.flights) f.mesh.rotation.y += f.v * dt;
    if (this.lanterns) {
      this.lanterns.position.y = 0.35 * Math.sin(clock * 0.5);
      this.lanterns.rotation.y = clock * 0.02;
    }
    this.glow.power += ((this.lanterns ? 14 : 7) * (1 + 0.12 * Math.sin(clock * 9) * Math.sin(clock * 5.3)) - this.glow.power) * Math.min(1, dt * 8);
    // The note: down on the mat, a moment, and then under.
    if (council?.order !== 'door') {
      this.note.visible = false;
      this.slid = 0;
      return;
    }
    this.slid += dt;
    const k = Math.min(1, Math.max(0, (this.slid - 0.7) / 0.9));
    const a = (NEIGHBOR / 12) * TAU;
    const out = HALL_R - 0.95 + 1.35 * k * k * (3 - 2 * k);
    this.note.visible = k < 1;
    this.note.position.set(Math.sin(a) * out, 0.09, Math.cos(a) * out);
    this.note.rotation.y = a + 0.12;
  }
  private slid = 0;
}
