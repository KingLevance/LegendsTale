/* The arrow on the ground that shows which way to go, and how far it is in metres, written on the ground beside it so
   that it always reads the right way up from where you're looking. (Where it points is in guide.ts.) */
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
  m: [[[0, 0], [0, 0.6]], [[0, 0.4], ...arc(0.19, 0.42, 0.17, 0.2, 2, 0, 8), [0.36, 0]], [[0.36, 0.4], ...arc(0.55, 0.42, 0.17, 0.2, 2, 0, 8), [0.72, 0]]],
};
const WIDE: Record<string, number> = { '1': 0.42, m: 0.74 };
const SLOTS = 5;

/** A line drawn with a round pen `w` across, lying flat (x to the right, and up the page is away from you). */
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
  const all = mergeGeometries(bits)!.rotateX(-Math.PI / 2);
  bits.forEach((b) => b.dispose());
  return all;
}
/** Its point at (0, 0.95), pointing up the page; `fat` bigger all round. */
function arrowhead(fat: number): THREE.BufferGeometry {
  const pts: P[] = [[0, 0.95 + fat * 1.5], [0.85 + fat * 1.5, -0.1 - fat * 0.6], [0.36 + fat, -0.1 - fat * 0.6], [0.36 + fat, -0.85 - fat], [-0.36 - fat, -0.85 - fat], [-0.36 - fat, -0.1 - fat * 0.6], [-0.85 - fat * 1.5, -0.1 - fat * 0.6]];
  return new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))).rotateX(-Math.PI / 2);
}

const REACH = 2.5;
/** Drawn longer than it's wide, since it's seen lying down. */
const LONG = 1.5;

export class Guide {
  readonly group = new THREE.Group();
  private arrow = new THREE.Group();
  private words = new THREE.Group();
  private ink = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  private pale = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  private edge = new THREE.MeshBasicMaterial({ color: '#140c2c', transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  private figures: Record<string, [THREE.BufferGeometry, THREE.BufferGeometry]> = {};
  private slots: [THREE.Mesh, THREE.Mesh][] = [];
  private said = '';
  private yaw = 0;
  private shown = 0;
  private clock = 0;
  private far = 0;

  constructor() {
    for (const [c, lines] of Object.entries(FIGURES)) this.figures[c] = [inked(lines, 0.34), inked(lines, 0.17)];
    const flat = (geo: THREE.BufferGeometry, mat: THREE.Material, order: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = order;
      return m;
    };
    this.arrow.add(flat(arrowhead(0.1), this.edge, 2), flat(arrowhead(0), this.ink, 3));
    this.arrow.scale.set(1, 1, LONG);
    for (let i = 0; i < SLOTS; i++) {
      const s: [THREE.Mesh, THREE.Mesh] = [flat(this.figures['0'][0], this.edge, 2), flat(this.figures['0'][1], this.pale, 3)];
      this.slots.push(s);
      this.words.add(...s);
    }
    this.words.scale.set(0.95, 1, 0.95 * LONG);
    this.group.add(this.arrow, this.words);
    this.group.visible = false;
  }

  update(sim: Sim, way: Way | null, camYaw: number, dt: number) {
    const p = sim.player;
    const dx = way ? way.x - p.x : 0;
    const dz = way ? way.z - p.z : 0;
    const far = Math.hypot(dx, dz);
    // (A little further off to come than to go, so it doesn't flicker as you stand on the line.)
    const on = !!way && far > way.near + (this.shown > 0 ? 0 : 1.5);
    const was = this.shown;
    this.shown = Math.max(0, Math.min(1, this.shown + (on ? dt : -dt) * 5));
    this.group.visible = this.shown > 0;
    if (!this.group.visible) return;
    this.clock += dt;
    if (on) {
      const to = Math.atan2(dx, dz);
      const turn = Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw));
      this.yaw += was === 0 ? turn : turn * (1 - Math.exp(-12 * dt));
      this.far = far;
      this.ink.color.set(way.color);
      this.write(`${Math.min(9999, Math.round(this.far))}m`);
    }
    const lift = sim.arena.kind === 'hub' ? 0.1 : 0.28;
    const size = this.shown * (2 - this.shown);
    const reach = REACH + 0.22 * Math.sin(this.clock * 4.5);
    const lay = (o: THREE.Group, x: number, z: number, yaw: number) => {
      // (As the ground lies there.)
      const h = sim.arena.heightAt;
      const e = 0.8;
      const y = h(x, z);
      const s = Math.sin(yaw);
      const c = Math.cos(yaw);
      const ahead = (h(x + s * e, z + c * e) - h(x - s * e, z - c * e)) / (2 * e);
      o.position.set(x, y + lift, z);
      o.rotation.set(Math.atan(ahead), yaw + Math.PI, 0, 'YXZ');
    };
    // (Straight ahead it'd be hidden behind you: it's out to your right there, by as much as it's ahead.)
    const away = camYaw + Math.PI;
    const ahead = Math.cos(this.yaw - away);
    const aside = 1.75 * Math.max(0, ahead) ** 2;
    const out = reach - 0.35 * Math.max(0, -ahead);
    const ax = p.x + Math.sin(this.yaw) * out - Math.cos(away) * aside;
    const az = p.z + Math.cos(this.yaw) * out + Math.sin(away) * aside;
    lay(this.arrow, ax, az, this.yaw);
    this.arrow.scale.set(size * 0.8, 1, size * 0.8 * LONG);
    // Past the arrow, as you see it; but between it and you when it points back at you.
    const gap = 1.05 + 0.75 * Math.max(0, ahead) + 0.1 * Math.max(0, -ahead);
    lay(this.words, ax + Math.sin(away) * gap, az + Math.cos(away) * gap, away);
    this.words.scale.set(size * 0.95, 1, size * 0.95 * LONG);
  }

  private write(text: string) {
    if (text === this.said) return;
    this.said = text;
    const gap = 0.24;
    const wide = [...text].reduce((n, c) => n + (WIDE[c] ?? 0.6) + gap, -gap);
    let x = -wide / 2;
    this.slots.forEach((s, i) => {
      const c = text[i];
      s.forEach((m, j) => {
        m.visible = !!c;
        if (!c) return;
        m.geometry = this.figures[c][j];
        m.position.x = x;
      });
      if (c) x += (WIDE[c] ?? 0.6) + gap;
    });
  }

  dispose() {
    for (const pair of Object.values(this.figures)) for (const g of pair) g.dispose();
    this.arrow.children.forEach((m) => (m as THREE.Mesh).geometry.dispose());
    for (const m of [this.ink, this.pale, this.edge]) m.dispose();
  }
}
