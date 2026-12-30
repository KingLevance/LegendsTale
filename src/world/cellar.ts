/* Under the Concord's tower: a low stone cellar with nine coats on nine pegs, a desk where the orders were written, and the
   King's portal, shut with a seal of his blood magic till you've broken it. (What's said there is in engine/cellar.ts.)
   Whatever stands still is two drawings, as in the schools' halls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ELEMENT_COLOR } from '../engine/content';
import { CELLAR_GATE, CELLAR_R } from './arena';
import { gateStones, type HubPortal, paint } from './art';
import { box, rod, tint } from './blocks';
import type { Glow } from './lighting';
import type { Sim } from './sim';
import type { Particles } from './vfx';

const TAU = Math.PI * 2;
const HIGH = 4;
const STONE = '#6f6880';
const DARK = '#3a2a2c';
const WOOD = '#6b4632';
const GOLD = '#d9a63a';
/** The King's coats, from the first of him to the last. */
const COATS = ['#8f2f3a', '#2f5f8f', '#5a3f7a', '#3f7a52', '#a8702c', '#3a3f6a', '#7a2f5f', '#7f8a94', '#c9a04a'];
const WEDGES = 12;
const FALLS = 1.5;

const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const inside = (g: THREE.BufferGeometry, c: string, low = 1) => tint((g.index ? g.toNonIndexed() : g).scale(-1, 1, 1), c, low);
/** Something made facing you, its foot at nothing, stood against the wall so far round. */
const against = (g: THREE.BufferGeometry, a: number, out: number) => g.rotateY(a + Math.PI).translate(Math.sin(a) * out, 0, Math.cos(a) * out);

export class Cellar {
  readonly group = new THREE.Group();
  readonly glow: Glow = { x: CELLAR_GATE.x, y: CELLAR_GATE.y + 0.2, z: CELLAR_GATE.z + 1.8, color: '#ff4a4a', power: 9, reach: 10 };
  /** The ring of stones it's in, for the scene to wake as it does Magacia's. */
  readonly gate: HubPortal;
  /** How far the portal's opened. */
  opened: number;
  private seal = new THREE.Group();
  private wedges: { o: THREE.Object3D; x: number; y: number; turn: number }[] = [];
  private stone = paint('#5a0d18', { emissive: '#7a0f1e', emissiveIntensity: 0.55, shininess: 110 });
  private lines = new THREE.MeshBasicMaterial({ color: '#ff5a5a' });
  private since: number;
  private lit = 0;

  constructor(open: boolean) {
    this.opened = open ? 1 : 0;
    this.since = open ? Infinity : -1;
    const lit: THREE.BufferGeometry[] = [];
    const glows: THREE.BufferGeometry[] = [];
    const R = CELLAR_R + 0.3;
    // The floor, in rings, worn; and an old carpet up to the portal.
    const rings = [0, 2, 4, 6, 8, R + 0.2];
    rings.slice(0, -1).forEach((r0, k) => {
      const n = 9 + k * 5;
      for (let i = 0; i < n; i++) lit.push(tint(new THREE.RingGeometry(r0, rings[k + 1], 3, 1, (i / n) * TAU, TAU / n).rotateX(-Math.PI / 2), shade('#857c92', 0.8 + ((i * 7 + k * 3) % 6) * 0.055)));
    });
    lit.push(box(2.6, 0.03, 9.6, 0, 0.02, 1, GOLD), box(2.35, 0.03, 9.6, 0, 0.032, 1, '#6b2338'));
    // The wall, with the ends of its stones standing out of it here and there; and the low roof, on ribs.
    lit.push(inside(new THREE.CylinderGeometry(R, R, HIGH, 40, 1, true).translate(0, HIGH / 2, 0), STONE, 0.7));
    for (let i = 0; i < 90; i++) {
      const y = 0.25 + (i % 9) * 0.45;
      const a = ((i * 0.618) % 1) * TAU;
      lit.push(against(box(0.7 + ((i * 5) % 4) * 0.18, 0.36, 0.16, 0, y, 0, shade(STONE, 0.78 + ((i * 11) % 7) * 0.06)), a, R));
    }
    lit.push(inside(new THREE.SphereGeometry(R, 32, 8, 0, TAU, 0, Math.PI / 2).scale(1, 0.42, 1).translate(0, HIGH, 0), shade(STONE, 0.7), 1.2));
    lit.push(tint(new THREE.TorusGeometry(R - 0.05, 0.2, 6, 48).rotateX(Math.PI / 2).translate(0, HIGH, 0), shade(STONE, 1.1)));
    for (let i = 0; i < 4; i++) lit.push(tint(new THREE.TorusGeometry(R - 0.15, 0.2, 5, 28, Math.PI).scale(1, 0.42, 1).translate(0, HIGH, 0).rotateY(((i + 0.5) / 4) * Math.PI), shade(STONE, 1.05)));
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * TAU;
      lit.push(against(box(0.8, HIGH, 0.5, 0, HIGH / 2, 0, shade(STONE, 1.05), 0.75), a, R - 0.1), against(box(1.1, 0.4, 0.8, 0, 0.2, 0, shade(STONE, 0.9)), a, R - 0.1));
    }
    const candle = (x: number, y: number, z: number, h = 0.3) => void (lit.push(rod(0.07, 0.06, h, x, y, z, '#fff0d0', 6)), glows.push(tint(new THREE.SphereGeometry(0.08, 6, 5).scale(1, 1.9, 1).translate(x, y + h + 0.12, z), '#ffcf7a')));

    // The step the portal's on, and candles burned down either side of it.
    const g = CELLAR_GATE;
    lit.push(box(5, 0.24, 2.6, g.x, 0.06, g.z, shade(STONE, 1.25)), box(4, 0.26, 1.7, g.x, 0.24, g.z, shade(STONE, 1.4)));
    for (const s of [-1, 1]) for (const [x, z, h] of [[2.9, 0.9, 0.5], [3.2, 0.5, 0.3], [2.7, 0.4, 0.2]]) candle(g.x + x * s, 0, g.z + z, h);

    // Nine coats and nine crowns along one side, the oldest first.
    const peg = (g2: THREE.BufferGeometry, i: number) => against(g2, Math.PI * (1.23 + i * 0.066), R - 0.35);
    COATS.forEach((c, i) => {
      lit.push(peg(box(0.7, 0.16, 0.2, 0, 2.25, -0.1, WOOD), i), peg(rod(0.04, 0.03, 0.5, 0, 1.95, 0.05, GOLD, 6), i));
      lit.push(peg(tint(new THREE.CylinderGeometry(0.17, 0.36, 1.45, 9).scale(1, 1, 0.55).translate(0, 1.12, 0.12), c, 0.6), i), peg(tint(new THREE.SphereGeometry(0.25, 9, 6).scale(1.05, 0.55, 0.7).translate(0, 1.83, 0.12), c), i));
      for (const x of [-0.27, 0.27]) lit.push(peg(tint(new THREE.CylinderGeometry(0.09, 0.12, 0.85, 7).rotateZ(x * 0.5).translate(x * 1.15, 1.42, 0.12), shade(c, 0.85)), i));
      lit.push(peg(box(0.07, 1.3, 0.05, 0, 1.12, 0.33, GOLD), i));
      // (Each a different crown: more points on it every time.)
      lit.push(peg(tint(new THREE.CylinderGeometry(0.2, 0.18, 0.12, 12, 1).translate(0, 2.5, 0.05), GOLD), i));
      const n = 3 + (i % 5);
      for (let k = 0; k < n; k++) lit.push(peg(tint(new THREE.ConeGeometry(0.05, 0.2 + (i % 3) * 0.05, 5).translate(Math.sin((k / n) * TAU) * 0.17, 2.66, 0.05 + Math.cos((k / n) * TAU) * 0.17), GOLD), i));
    });

    // The desk the orders were written at, across from them: his quill, a heap of paper, and one lamp.
    const desk = (g2: THREE.BufferGeometry) => against(g2, Math.PI * 0.62, CELLAR_R - 1.3);
    lit.push(desk(box(2.6, 0.12, 1.2, 0, 1, 0, WOOD)), desk(box(2.3, 0.9, 0.9, 0, 0.5, -0.05, DARK)));
    for (let i = 0; i < 7; i++) lit.push(desk(box(0.42, 0.02, 0.55, -0.7 + (i % 3) * 0.12, 1.08 + i * 0.02, 0.05, i % 2 ? '#f1e4c2' : '#e2d2a8').rotateY(((i * 5) % 7) * 0.03)));
    lit.push(desk(box(0.5, 0.02, 0.62, 0.15, 1.08, 0.15, '#fff3d6')), desk(rod(0.09, 0.07, 0.16, 0.62, 1.06, -0.1, '#22202c', 8)), desk(tint(new THREE.ConeGeometry(0.05, 0.55, 5).rotateZ(-0.4).translate(0.72, 1.42, -0.1), '#f4f0ff')));
    glows.push(desk(tint(new THREE.SphereGeometry(0.12, 8, 6).translate(1.05, 1.42, -0.2), '#ffcf7a')));
    lit.push(desk(rod(0.13, 0.1, 0.24, 1.05, 1.06, -0.2, GOLD, 8)));
    lit.push(desk(rod(0.32, 0.32, 0.08, 0.1, 0.55, 1.1, WOOD, 10)), desk(rod(0.05, 0.05, 0.55, 0.1, 0, 1.1, DARK, 6)));
    // Shelves of jars, with a little of everybody's magic in them.
    const shelf = (g2: THREE.BufferGeometry) => against(g2, Math.PI * 0.36, R - 0.35);
    const colors = Object.values(ELEMENT_COLOR);
    for (const x of [-1.35, 1.35]) lit.push(shelf(box(0.12, 2.9, 0.55, x, 1.45, 0, WOOD)));
    for (let r = 0; r < 4; r++) {
      lit.push(shelf(box(2.8, 0.09, 0.6, 0, 0.35 + r * 0.75, 0, WOOD)));
      for (let i = 0; i < 6; i++) {
        if ((i * 5 + r * 3) % 7 === 0) continue;
        const [x, y, c] = [-1.05 + i * 0.42, 0.4 + r * 0.75, colors[(i * 3 + r) % colors.length]];
        glows.push(shelf(tint(new THREE.CylinderGeometry(0.11, 0.12, 0.26, 8).translate(x, y + 0.14, 0.02), shade(c, 0.8))));
        lit.push(shelf(rod(0.08, 0.08, 0.08, x, y + 0.27, 0.02, WOOD, 7)));
      }
    }
    // The page that's pinned up, by the portal.
    lit.push(against(box(0.8, 1, 0.03, 0, 1.75, 0.1, '#f1e4c2'), Math.PI * 0.815, R - 0.12), against(box(0.09, 0.09, 0.06, 0, 2.18, 0.13, '#a02030'), Math.PI * 0.815, R - 0.12));
    // And the stairs you came down by.
    for (let i = 0; i < 6; i++) lit.push(box(2.2, 0.34, 0.5, 0, 0.17 + i * 0.34, CELLAR_R - 0.6 + i * 0.4, shade(STONE, 1.35 - i * 0.08)));
    glows.push(tint(new THREE.PlaneGeometry(2.1, 1.5).rotateY(Math.PI).translate(0, 2.75, CELLAR_R + 0.18), '#e8b878'));
    for (const x of [-1.3, 1.3]) lit.push(box(0.45, 3.6, 0.7, x, 1.8, CELLAR_R - 0.05, shade(STONE, 1.2)));
    lit.push(box(3.1, 0.45, 0.8, 0, 3.7, CELLAR_R - 0.05, shade(STONE, 1.25)));
    // A lantern overhead.
    lit.push(rod(0.03, 0.03, 1.9, 0, 3.7, 0.6, DARK, 5), rod(0.34, 0.1, 0.24, 0, 3.6, 0.6, GOLD, 8), rod(0.3, 0.3, 0.06, 0, 3, 0.6, GOLD, 8));
    glows.push(tint(new THREE.SphereGeometry(0.24, 9, 7).translate(0, 3.32, 0.6), '#ffd08a'));

    const mesh = new THREE.Mesh(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true }));
    mesh.receiveShadow = true;
    this.group.add(mesh, new THREE.Mesh(mergeGeometries(glows)!, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })));

    const gate = gateStones();
    gate.group.position.set(g.x, g.y, g.z);
    this.gate = gate;
    this.group.add(gate.group);
    this.seal.position.set(g.x, g.y, g.z + 0.05);
    this.group.add(this.seal);
    this.seal.visible = !open;
    if (!open) this.makeSeal();
  }

  /** A plate of something dark and red, in a dozen pieces already, if you know where to press. */
  private makeSeal() {
    const arc = (r: number, w: number, a: number, b: number) => new THREE.RingGeometry(r, r + w, 10, 1, a, b);
    for (let i = 0; i < WEDGES; i++) {
      const [a, b] = [(i / WEDGES) * TAU, TAU / WEDGES];
      const shape = new THREE.Shape();
      shape.absarc(0, 0, 1.6, a + 0.012, a + b - 0.012, false);
      shape.absarc(0, 0, 0.34, a + b - 0.04, a + 0.04, true);
      const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }), this.stone);
      const mid = a + b / 2;
      const marks = [arc(1.42, 0.045, a, b), arc(1.02, 0.035, a, b), arc(0.5, 0.04, a, b)];
      // (Its runes: no two next to each other alike.)
      const rune = (w: number, h: number, x: number, y: number, r = 0) => marks.push(new THREE.RingGeometry(0, 1, 4, 1).rotateZ(Math.PI / 4).scale(w, h, 1).rotateZ(r).translate(x, y, 0).rotateZ(mid - Math.PI / 2));
      rune(0.025, 0.17, 0, 1.24);
      if (i % 3) rune(0.022, 0.09, 0.06, 1.3 - (i % 2) * 0.1, i % 2 ? 0.8 : -0.8);
      if (i % 2) rune(0.022, 0.09, -0.06, 1.2, 0.8);
      rune(0.03, 0.05, 0, 0.78, Math.PI / 4);
      const lines = new THREE.Mesh(mergeGeometries(marks)!.translate(0, 0, 0.13), this.lines);
      const o = new THREE.Group().add(slab, lines);
      this.wedges.push({ o, x: Math.cos(mid), y: Math.sin(mid), turn: ((i * 7) % 5) - 2 });
      this.seal.add(o);
    }
    // The middle of it: a dent, and the lines of a thumb.
    const thumb: THREE.BufferGeometry[] = [];
    for (const [r, from, long] of [[0.05, 0, TAU], [0.1, 0.4, 5], [0.15, 2.2, 5.2], [0.2, 0.9, 4.8]] as const) thumb.push(new THREE.RingGeometry(r, r + 0.018, 20, 1, from, long));
    const o = new THREE.Group().add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.08, 24).rotateX(Math.PI / 2).translate(0, 0, 0.04), this.stone),
      new THREE.Mesh(mergeGeometries(thumb)!.scale(0.85, 1.15, 1).translate(0, 0, 0.1), this.lines),
    );
    this.wedges.push({ o, x: 0, y: 0.2, turn: 1 });
    this.seal.add(o);
  }

  update(dt: number, clock: number, particles: Particles, council: Sim['council'], open: boolean) {
    const pressed = council?.order === 'press' || council?.order === 'open';
    this.lit += ((pressed ? 1 : 0) - this.lit) * (1 - Math.exp(-2.4 * dt));
    const g = CELLAR_GATE;
    if (open && this.since < 0) {
      this.since = 0;
      for (let i = 0; i < 70; i++) {
        const a = Math.random() * TAU;
        const v = 1.5 + Math.random() * 4;
        particles.emit({ x: g.x + Math.cos(a) * 0.9, y: g.y + Math.sin(a) * 0.9, z: g.z + 0.2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 1 + Math.random() * 3, life: 0.7 + Math.random() * 0.8, size: 0.18, color: '#ffd0c0', fadeTo: '#ff2a3a', gravity: 3 });
      }
    }
    if (this.since >= 0) this.since += dt;
    const s = this.since;
    // Its lines burn as it's pressed; then it goes, in pieces, and there's the way through.
    const beat = 0.5 + 0.5 * Math.sin(clock * (1.6 + 7 * this.lit));
    this.stone.emissiveIntensity = 0.45 + 0.25 * beat + 1.5 * this.lit;
    this.lines.color.setRGB(1, 0.2 + 0.12 * beat + 0.55 * this.lit, 0.22 + 0.12 * beat + 0.4 * this.lit);
    this.seal.visible = s < FALLS;
    if (s >= 0 && s < FALLS)
      for (const w of this.wedges) {
        w.o.position.set(w.x * 2.2 * s, w.y * 2 * s - 3.4 * s * s, 2.6 * s);
        w.o.rotation.set(w.turn * s, w.turn * 0.7 * s, 0);
        w.o.scale.setScalar(Math.max(0.001, 1 - (s / FALLS) ** 3));
      }
    this.opened = s < 0 ? 0 : Math.min(1, s / 1.1) ** 0.6;
    this.glow.color = s < 0.25 ? '#ff4a4a' : '#c79bff';
    this.glow.power = s < 0 ? 8 + 3 * beat + 16 * this.lit : 13 + 26 * Math.exp(-s * 2) + Math.sin(clock * 3);
  }
}
