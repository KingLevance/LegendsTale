/* The arrow at the foot of the screen that shows which way to go: a thick one, lying back as if on a table in front of
   you, with how far it is in metres written on it. (Where it points, and the words under it, are in guide.ts.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Way } from './guide';
import type { Sim } from './sim';

type P = [number, number];
/** Round a bend: from one angle to another (in quarter turns, from the right, going up). */
const arc = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 10): P[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const q = ((a + ((b - a) * i) / n) * Math.PI) / 2;
    return [x + Math.cos(q) * rx, y + Math.sin(q) * ry];
  });
/** The figures, as the pen goes: each 0.6 wide and 1 tall. */
const FIGURES: Record<string, P[][]> = {
  '0': [arc(0.3, 0.5, 0.3, 0.5, 0, 4, 24)],
  '1': [[[0.08, 0.78], [0.34, 1], [0.34, 0]]],
  '2': [[...arc(0.3, 0.71, 0.28, 0.29, 1.9, -0.5), [0.02, 0], [0.6, 0]]],
  '3': [[...arc(0.28, 0.75, 0.26, 0.25, 1.8, -1), ...arc(0.28, 0.26, 0.3, 0.26, 1, -1.8)]],
  '4': [[[0.42, 0], [0.42, 1], [0, 0.32], [0.62, 0.32]]],
  '5': [[[0.54, 1], [0.1, 1], [0.06, 0.55], ...arc(0.27, 0.32, 0.31, 0.32, 1.2, -1.75)]],
  '6': [[[0.44, 1], [0.12, 0.56], ...arc(0.3, 0.3, 0.29, 0.3, 1.7, 5.7, 22)]],
  '7': [[[0.02, 1], [0.58, 1], [0.2, 0]]],
  '8': [arc(0.3, 0.75, 0.24, 0.25, -1, 3, 20), arc(0.3, 0.25, 0.3, 0.26, 1, 5, 20)],
  '9': [[[0.16, 0], [0.48, 0.44], ...arc(0.3, 0.7, 0.29, 0.3, -0.3, 3.7, 22)]],
};
const WIDE: Record<string, number> = { '1': 0.42 };
const SLOTS = 4;

/** A line drawn with a round pen `w` across. */
function inked(lines: P[][], w: number): THREE.BufferGeometry {
  const bits: THREE.BufferGeometry[] = [];
  for (const line of lines)
    line.forEach(([x, y], i) => {
      bits.push(new THREE.CircleGeometry(w / 2, 10).translate(x, y, 0));
      if (!i) return;
      const [px, py] = line[i - 1];
      const long = Math.hypot(x - px, y - py);
      if (long > 1e-4) bits.push(new THREE.PlaneGeometry(long, w).rotateZ(Math.atan2(y - py, x - px)).translate((x + px) / 2, (y + py) / 2, 0));
    });
  const all = mergeGeometries(bits)!;
  bits.forEach((b) => b.dispose());
  return all;
}

/** Pointing up the page, its middle at the origin. */
const OUTLINE: P[] = [[0, 1], [1, 0.42], [0.52, 0.42], [0.7, -0.95], [-0.7, -0.95], [-0.52, 0.42], [-1, 0.42]];
const THICK = 0.2;
/** How far it lies back; and where it is on the screen, and how big (both in halves of the screen's height). */
const LEAN = 0.86;
const LOW = -0.75;
const SIZE = 0.115;
/** (In front of everything, whatever's about: it's drawn last, and over the top.) */
const OFF = 2;
/** (Drawn once, not its back and then its front: three.js does that by changing the paint twice a frame, and works out
    its shader again each time. For the arrow and its figures that was a quarter of everything thrown away every frame of
    walking about. One flat colour looks the same either way.) */
const ink = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true });

export class Guide {
  readonly group = new THREE.Group();
  private arrow = new THREE.Group();
  private words = new THREE.Group();
  private top = ink('#ffe60a');
  private side = ink('#8d7c00');
  private black = ink('#1a1500');
  private figures: Record<string, THREE.BufferGeometry> = {};
  private slots: THREE.Mesh[] = [];
  private said = '';
  private yaw = 0;
  private shown = 0;
  private clock = 0;

  constructor() {
    for (const [c, lines] of Object.entries(FIGURES)) this.figures[c] = inked(lines, 0.2);
    const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = order;
      m.frustumCulled = false;
      return m;
    };
    // (Its sides, and then its face over them: seen from above, that's all there is to it.)
    const shape = new THREE.Shape(OUTLINE.map(([x, y]) => new THREE.Vector2(x, y)));
    const face = flat(new THREE.ShapeGeometry(shape), this.top, 1001);
    this.arrow.add(flat(new THREE.ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false }).translate(0, 0, -THICK), this.side, 1000), face);
    for (let i = 0; i < SLOTS; i++) this.slots.push(flat(this.figures['0'], this.black, 1002));
    this.words.add(...this.slots);
    this.group.add(this.arrow, this.words);
    this.group.visible = false;
  }

  /** (Once the camera's where it'll be for the frame.) */
  update(sim: Sim, way: Way | null, cam: THREE.PerspectiveCamera, dt: number) {
    const p = sim.player;
    const dx = way ? way.x - p.x : 0;
    const dz = way ? way.z - p.z : 0;
    const far = Math.hypot(dx, dz);
    // (A little further off to come than to go, so it doesn't flicker as you stand on the line.)
    const on = !!way && far > way.near + (this.shown > 0 ? 0 : 1.5);
    const was = this.shown;
    this.shown = sim.cut ? 0 : Math.max(0, Math.min(1, this.shown + (on ? dt : -dt) * 5));
    this.group.visible = this.shown > 0;
    if (!this.group.visible) return;
    this.clock += dt;
    if (on) {
      const to = Math.atan2(dx, dz);
      const turn = Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw));
      this.yaw += was === 0 ? turn : turn * (1 - Math.exp(-12 * dt));
      this.write(`${Math.min(9999, Math.round(far))}`);
    }
    const g = this.group;
    const half = OFF * Math.tan((cam.fov * Math.PI) / 360);
    g.quaternion.copy(cam.quaternion);
    g.position.set(0, LOW * half, -OFF).applyQuaternion(cam.quaternion).add(cam.position);
    g.scale.setScalar(SIZE * half * this.shown * (2 - this.shown));
    // (Up the page is straight on, as you're looking.)
    const e = cam.matrixWorld.elements;
    const ahead = Math.atan2(-e[8], -e[10]);
    this.arrow.rotation.set(-LEAN, 0, this.yaw - ahead, 'XYZ');
    this.arrow.scale.setScalar(1 + 0.04 * Math.sin(this.clock * 4.5));
  }

  private write(text: string) {
    if (text === this.said) return;
    this.said = text;
    const gap = 0.24;
    const wide = [...text].reduce((n, c) => n + (WIDE[c] ?? 0.6) + gap, -gap);
    let x = -wide / 2;
    this.slots.forEach((m, i) => {
      const c = text[i];
      m.visible = !!c;
      if (!c) return;
      m.geometry = this.figures[c];
      m.position.set(x, -0.5, 0);
      x += (WIDE[c] ?? 0.6) + gap;
    });
    this.words.scale.setScalar(Math.min(0.42, 0.84 / wide));
  }

  dispose() {
    for (const g of Object.values(this.figures)) g.dispose();
    this.arrow.children.forEach((m) => (m as THREE.Mesh).geometry.dispose());
    for (const m of [this.top, this.side, this.black]) m.dispose();
  }
}
