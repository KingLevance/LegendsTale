/* Up in the Concord's tower: a dark round room with a long table in the middle of it, the four nations laid out on the
   table like a game, and at the far end, up two steps with the light on it, a chair nobody sits in. Orders get left on it at night.
   (What's said there is in engine/tower.ts.) Everything that stands still is two drawings, as in the schools' halls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NATIONS } from '../engine/content';
import { CHAIR_Z, HALL_R, PUSHED, SEATS, STAIRS_DOWN, TABLE } from './arena';
import { isTrying } from './newlook';
import { paint } from './art';
import { box, rod, tint } from './blocks';
import type { Glow } from './lighting';
import type { Sim } from './sim';

const TAU = Math.PI * 2;
const HIGH = 8.5;
const GOLD = '#d9a63a';
const WOOD = '#4a2c20';
const WALL = '#3d3f6b';
const STONE = '#e6dcc6';
/** Where the order's been left: stood on the seat, leaning on the back of it. (Selwyn holds it in her left hand.) */
const ON_CHAIR = new THREE.Vector3(0, 1.34, CHAIR_Z - 0.33);

export class Chamber {
  readonly group = new THREE.Group();
  readonly glow: Glow = { x: 0, y: 3.2, z: CHAIR_Z + 1.4, color: '#ffe2a0', power: 9, reach: 9 };
  private order: THREE.Mesh;
  private beam: THREE.MeshBasicMaterial;
  /** Whether it's still where it was left. */
  private laid: boolean;
  private up = new THREE.Vector3();

  /** (`stairs`: the chair's been pushed back off what's under it. `laid`: there's an order on it.) */
  constructor(stairs = false, laid = false) {
    this.laid = laid;
    const lit: THREE.BufferGeometry[] = [];
    const floor: THREE.BufferGeometry[] = [];
    const glows: THREE.BufferGeometry[] = [];
    const inBay = (g: THREE.BufferGeometry, i: number, out = HALL_R) => g.rotateY((i / 12) * TAU + Math.PI).translate(Math.sin((i / 12) * TAU) * out, 0, Math.cos((i / 12) * TAU) * out);
    const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
    // The floor: dark and pale stone in rings, and the carpet up it to the chair.
    const rings = [0, 3, 6, 9, 12, HALL_R + 0.4];
    rings.slice(0, -1).forEach((r0, k) => {
      const n = 12 + k * 6;
      for (let i = 0; i < n; i++) floor.push(tint(new THREE.RingGeometry(r0, rings[k + 1], 3, 1, (i / n) * TAU, TAU / n).rotateX(-Math.PI / 2), shade((i + k) % 2 ? '#8d86a0' : '#b3a9b4', 0.94 + ((i * 7) % 5) * 0.03)));
    });
    const long = 13.9 - (CHAIR_Z + 2.2);
    floor.push(box(7.4, 0.03, long, 0, 0.02, CHAIR_Z + 2.2 + long / 2, GOLD), box(7, 0.03, long, 0, 0.032, CHAIR_Z + 2.2 + long / 2, '#6b2338'));
    // The walls, a rail round them, and the dome.
    const inside = (g: THREE.BufferGeometry, c: string, low = 1) => tint((g.index ? g.toNonIndexed() : g).scale(-1, 1, 1), c, low);
    lit.push(inside(new THREE.CylinderGeometry(HALL_R + 0.3, HALL_R + 0.3, HIGH, 48, 1, true).translate(0, HIGH / 2, 0), WALL, 0.75));
    lit.push(inside(new THREE.CylinderGeometry(HALL_R + 0.15, HALL_R + 0.15, 1.6, 48, 1, true).translate(0, 0.8, 0), WOOD));
    for (const [y, r] of [[1.6, 0.1], [HIGH, 0.24]]) lit.push(tint(new THREE.TorusGeometry(HALL_R + 0.05, r, 6, 60).rotateX(Math.PI / 2).translate(0, y, 0), GOLD));
    lit.push(inside(new THREE.SphereGeometry(HALL_R + 0.3, 36, 10, 0, TAU, 0, Math.PI / 2).scale(1, 0.55, 1).translate(0, HIGH, 0), '#2b2c52', 1.2));
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * TAU;
      const [x, z] = [Math.sin(a) * (HALL_R - 0.35), Math.cos(a) * (HALL_R - 0.35)];
      lit.push(rod(0.62, 0.62, 0.5, x, 0, z, STONE), rod(0.42, 0.36, HIGH - 1, x, 0.5, z, STONE, 14, 0.7), rod(0.4, 0.7, 0.5, x, HIGH - 0.6, z, GOLD));
    }
    // Between the pillars: tall windows, and the four nations' flags. All four, side by side, and nowhere else are they.
    const flags = Object.values(NATIONS).map((n) => n.color);
    for (let i = 1; i < 12; i++) {
      if (i === 6) continue;
      if (i % 2) {
        const arch = new THREE.Shape().moveTo(-0.9, 0).lineTo(0.9, 0).lineTo(0.9, 3.7).absarc(0, 3.7, 0.9, 0, Math.PI, false) as THREE.Shape;
        glows.push(inBay(tint(new THREE.ShapeGeometry(arch, 12).translate(0, 2.3, 0), '#ffc98a'), i, HALL_R + 0.02));
        lit.push(inBay(box(2.3, 0.22, 0.6, 0, 2.2, 0.1, STONE), i), inBay(tint(new THREE.TorusGeometry(0.98, 0.12, 6, 18, Math.PI).translate(0, 6, 0), STONE), i));
        for (const x of [-0.98, 0.98]) lit.push(inBay(box(0.2, 3.8, 0.3, x, 4.1, 0, STONE), i));
        for (const y of [3.6, 4.9]) lit.push(inBay(box(1.8, 0.09, 0.14, 0, y, 0, STONE), i));
        lit.push(inBay(box(0.1, 4.6, 0.14, 0, 4.6, 0, STONE), i));
      } else {
        const c = flags[[8, 4, 10, 2].indexOf(i)];
        lit.push(inBay(box(2.5, 0.12, 0.2, 0, 7.1, 0.25, GOLD), i), inBay(box(2.2, 4.6, 0.06, 0, 4.75, 0.25, c, 0.7), i), inBay(box(2.2, 0.2, 0.08, 0, 2.7, 0.26, GOLD), i), inBay(tint(new THREE.CircleGeometry(0.62, 4).translate(0, 5, 0.3), '#fff6e0'), i));
      }
    }
    // The door you came up by.
    lit.push(inBay(box(3, 4.4, 0.3, 0, 2.2, 0, '#7a4f30', 0.8), 0), inBay(box(0.12, 4.3, 0.36, 0, 2.15, 0.02, '#3a2216'), 0));
    for (const x of [-1.7, 1.7]) lit.push(inBay(box(0.5, 4.8, 0.6, x, 2.4, 0.05, STONE), 0));

    // The table, dark and long, and on it the four nations: a patch for each, and little soldiers put out in rows.
    const { z: tz, long: hl, wide: hw } = TABLE;
    lit.push(box(hw * 2 + 0.3, 0.16, hl * 2 + 0.3, 0, 0.98, tz, WOOD), box(hw * 2 + 0.36, 0.06, hl * 2 + 0.36, 0, 0.9, tz, GOLD), box(hw * 1.1, 0.8, hl * 1.7, 0, 0.45, tz, shade(WOOD, 0.75)));
    lit.push(box(hw * 1.7, 0.03, hl * 1.5, 0, 1.07, tz, '#e9d9b0'));
    flags.forEach((c, i) => {
      const [sx, sz] = [i % 2 ? 1 : -1, i < 2 ? -1 : 1];
      lit.push(box(hw * 0.74, 0.02, hl * 0.66, 0.6 * sx, 1.09, tz + 1.38 * sz, new THREE.Color(c).lerp(new THREE.Color('#e9d9b0'), 0.35).getStyle()));
      for (let k = 0; k < 9; k++) {
        const [x, z] = [0.3 * sx + (k % 3) * 0.2 * sx, tz + (0.62 + Math.floor(k / 3) * 0.3) * sz];
        lit.push(rod(0.055, 0.02, 0.2, x, 1.1, z, c, 6), tint(new THREE.SphereGeometry(0.045, 6, 5).translate(x, 1.32, z), c));
      }
    });
    // Four chairs with somebody in them.
    for (const [who, [x, z]] of Object.entries(SEATS)) {
      const s = Math.sign(x);
      const c = flags[['vale', 'krane', 'loom', 'rime'].indexOf(who)];
      if (isTrying()) {
        // (For the new bodies, who've longer legs and nothing like the seat to them: not so deep, so their knees are over the edge of it, and
        // low enough that their feet are on the floor.)
        const at = (v: number) => v * s;
        lit.push(box(0.62, 0.13, 0.9, at(2.285), 0.335, z, WOOD), box(0.52, 0.07, 0.78, at(2.25), 0.435, z, c), box(0.12, 1.5, 0.9, at(2.64), 1.08, z, WOOD), box(0.06, 1, 0.68, at(2.56), 1.03, z, c));
        for (const a of [2.04, 2.62]) for (const b of [-0.38, 0.38]) lit.push(box(0.1, 0.34, 0.1, at(a), 0.17, z + b, shade(WOOD, 0.8)));
        continue;
      }
      lit.push(box(0.95, 0.14, 0.95, x, 0.5, z, WOOD), box(0.8, 0.08, 0.8, x, 0.6, z, c), box(0.12, 1.5, 0.95, x + 0.48 * s, 1.25, z, WOOD), box(0.06, 1, 0.7, x + 0.4 * s, 1.2, z, c));
      for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) lit.push(box(0.1, 0.5, 0.1, x + a, 0.25, z + b, shade(WOOD, 0.8)));
    }
    // And the one with nobody in it: up two steps, black and gold, and far too tall.
    const cz = CHAIR_Z - (stairs ? PUSHED : 0);
    lit.push(rod(2.9, 2.9, 0.18, 0, 0, cz, STONE, 32), rod(2.3, 2.3, 0.36, 0, 0, cz, shade(STONE, 0.92), 32));
    const DARK = '#241a30';
    lit.push(box(1.5, 0.5, 1.2, 0, 0.62, cz, DARK), box(1.62, 0.08, 1.3, 0, 0.88, cz, GOLD), box(1.3, 0.12, 1.05, 0, 0.98, cz + 0.03, '#6b2338'));
    lit.push(box(1.5, 3.1, 0.2, 0, 2.3, cz - 0.6, DARK), box(1.1, 2.3, 0.08, 0, 2.2, cz - 0.48, '#6b2338'));
    for (const x of [-0.78, 0.78]) {
      lit.push(rod(0.1, 0.08, 3.9, x, 0.36, cz - 0.6, GOLD, 8), tint(new THREE.OctahedronGeometry(0.2, 0).scale(1, 1.6, 1).translate(x, 4.5, cz - 0.6), GOLD));
      lit.push(box(0.18, 0.14, 1.15, x, 1.42, cz, GOLD), rod(0.07, 0.07, 0.5, x, 0.9, cz + 0.48, GOLD, 8));
    }
    lit.push(tint(new THREE.TorusGeometry(0.72, 0.09, 6, 24, Math.PI).translate(0, 3.85, cz - 0.58), GOLD), tint(new THREE.OctahedronGeometry(0.34, 0).scale(1, 1.5, 0.5).translate(0, 4.25, cz - 0.5), '#fff0c4'));
    // The Concord's own hangings behind it.
    for (const x of [-2.6, 2.6]) lit.push(box(1.7, 5.6, 0.08, x, 4.6, -HALL_R + 1.1, '#e8d9b0', 0.65), box(1.9, 0.14, 0.16, x, 7.45, -HALL_R + 1.12, GOLD), tint(new THREE.TorusGeometry(0.42, 0.09, 6, 20).translate(x, 5.4, -HALL_R + 1.18), GOLD));
    // Candles: on tall stands by the chair, and down the middle of the table.
    const candle = (x: number, y: number, z: number, h = 0.3) => void (lit.push(rod(0.06, 0.05, h, x, y, z, '#fff4d8', 6)), glows.push(tint(new THREE.SphereGeometry(0.07, 6, 5).scale(1, 1.9, 1).translate(x, y + h + 0.12, z), '#ffd27a')));
    for (const s of [-1, 1]) {
      for (const [x, z] of [[4.2, cz + 0.6], [5.6, cz + 2.2], [7, 5], [7.6, 1]]) {
        lit.push(rod(0.3, 0.1, 0.2, x * s, 0, z, GOLD, 10), rod(0.05, 0.05, 1.7, x * s, 0.1, z, GOLD, 6), box(0.9, 0.06, 0.12, x * s, 1.78, z, GOLD));
        for (const k of [-0.38, 0, 0.38]) candle(x * s + k, 1.8, z);
      }
    }
    for (const z of [-3.1, 0]) candle(0, 1.08, tz + z, 0.24);
    // A great ring of them overhead.
    lit.push(tint(new THREE.TorusGeometry(2.6, 0.09, 6, 40).rotateX(Math.PI / 2).translate(0, 6.2, tz), GOLD), rod(0.05, 0.05, 6, 0, 6.6, tz, GOLD, 6));
    for (let i = 0; i < 4; i++) lit.push(tint(new THREE.CylinderGeometry(0.03, 0.03, 5.2, 5).rotateZ(Math.PI / 2).rotateY((i / 4) * Math.PI).translate(0, 6.25, tz), GOLD));
    for (let i = 0; i < 12; i++) candle(Math.sin((i / 12) * TAU) * 2.6, 6.25, tz + Math.cos((i / 12) * TAU) * 2.6);

    const mesh = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    mesh.receiveShadow = true;
    const ground = paint('#ffffff', { vertexColors: true });
    if (stairs) this.wayDown(ground);
    const under = new THREE.Mesh(mergeGeometries(floor)!, ground);
    under.receiveShadow = true;
    this.group.add(under, mesh, new THREE.Mesh(mergeGeometries(glows)!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    // The light it stands in.
    this.beam = new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.3, 11, 32, 1, true).translate(0, 5.7, cz), this.beam);
    beam.renderOrder = 3;
    this.group.add(beam);
    this.order = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.015), new THREE.MeshBasicMaterial({ color: '#fff3d0' }));
    this.order.visible = false;
    this.group.add(this.order);
  }

  /** What was under it: a hole cut in the floor, the first few steps of a stair, and something red a long way down. */
  private wayDown(ground: THREE.Material) {
    const { z, wide: w, long: l } = STAIRS_DOWN;
    ground.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFloor;').replace('void main() {', `void main() {\nif (abs(vFloor.x) < ${w.toFixed(3)} && abs(vFloor.y - (${z.toFixed(3)})) < ${l.toFixed(3)}) discard;`);
    };
    ground.customProgramCacheKey = () => 'legendstale-stairs-down';
    const lit: THREE.BufferGeometry[] = [];
    // (A frame round it, its four sides, and the steps, darker as they go.)
    for (const s of [-1, 1]) lit.push(box(0.2, 0.12, l * 2 + 0.4, s * (w + 0.1), 0.04, z, STONE), box(w * 2 + 0.4, 0.12, 0.2, 0, 0.04, z + s * (l + 0.1), STONE), box(0.1, 3, l * 2, s * (w + 0.05), -1.5, z, '#3d3a52', 0.25), box(w * 2, 3, 0.1, 0, -1.5, z + s * (l + 0.05), '#3d3a52', 0.25));
    for (let i = 0; i < 7; i++) lit.push(box(w * 2, 0.3, 0.42, 0, -0.32 - i * 0.36, z + l - 0.2 - i * 0.39, '#' + new THREE.Color('#a79dac').multiplyScalar(1 - i * 0.12).getHexString()));
    this.group.add(new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true })));
    const deep = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, l * 2).rotateX(-Math.PI / 2).translate(0, -2.95, z), new THREE.MeshBasicMaterial({ color: '#7a1420' }));
    this.group.add(deep);
    Object.assign(this.glow, { y: 0.5, z, color: '#ff6a5a', power: 5, reach: 5 });
    this.low = 5;
  }
  /** How bright the light is that's up here, if it isn't the chair's. */
  private low = 9;

  update(clock: number, council: Sim['council'], hand?: THREE.Object3D, facing = 0) {
    this.glow.power = this.low + Math.sin(clock * 9) * 0.3;
    this.beam.opacity = 0.09 + 0.015 * Math.sin(clock * 0.9);
    const held = council?.order === 'hand' && !!hand;
    if (held) this.laid = false;
    this.order.visible = held || this.laid;
    if (held) {
      // (Held by its bottom edge, and tipped back to be read: so it goes wherever the hand does.)
      hand.getWorldPosition(this.order.position);
      this.order.rotation.set(-0.55, facing, 0, 'YXZ');
      this.order.position.add(this.up.set(0, 0.15, 0.02).applyEuler(this.order.rotation));
    } else {
      this.order.position.copy(ON_CHAIR);
      this.order.rotation.set(-0.22, 0, 0.05);
    }
    this.order.scale.setScalar(held ? 0.62 : 0.85);
  }
}
