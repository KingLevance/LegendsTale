/* The Contract Board in Magacia's square: a planked board between carved posts under a shingled roof, on a stone step,
   with the four nations' shields over it and everybody's notices pinned to it. All of it that doesn't glow is one mesh,
   its colours painted on corner by corner. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { NATIONS } from '../engine/content';
import { rng } from '../engine/rng';
import { glow, paint, part } from './art';

const WOOD = '#8a5a33';
const DARK = '#5e3b22';
const PLANKS = ['#70482a', '#7a4f2f', '#694327', '#744b2c'];
const STONE = '#e2d9c8';
const GOLD = '#e0ac45';
const ROOF = ['#5b4fb4', '#6558c2', '#5146a4'];
const PAPER = ['#fff3d0', '#f7e6bb', '#fdeccb', '#f3e2c0'];
const INK = '#6b543c';
const WAX = '#c2323a';
/** Half as wide as the board itself, how high its foot and its head are, and the front of the planks. */
const W = 2.45;
const FOOT = 1.35;
const HEAD = 3.95;
const FACE = 0.1;

function carve(): [THREE.BufferGeometry, THREE.BufferGeometry] {
  const random = rng(4127);
  const all: THREE.BufferGeometry[] = [];
  const c = new THREE.Color();
  const add = (geo: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.translate(x, y, z);
    c.set(color);
    const n = g.getAttribute('position').count;
    const rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(rgb, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    all.push(g);
  };
  const box = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const flat = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  // The step it's on. (No further to the right than it has to be: the portal's there.)
  add(box(6.1, 0.24, 2.1, 0.08), STONE, 0, 0.1, 0.1);
  add(box(5.6, 0.24, 1.5, 0.08), '#efe7d8', 0, 0.32, 0.05);

  // The posts: a stone foot, banded in gold, and a knob on top, under the eaves.
  for (const s of [-1, 1]) {
    const x = s * (W + 0.17);
    add(box(0.62, 0.5, 0.66, 0.08), STONE, x, 0.66, 0);
    add(box(0.36, 3.9, 0.36, 0.07), WOOD, x, 2.7, 0);
    for (const y of [1.05, HEAD + 0.1]) add(box(0.44, 0.12, 0.44, 0.03), GOLD, x, y, 0);
    // (A brace, up to the roof, front and back.)
    for (const z of [-1, 1]) add(box(0.16, 0.95, 0.16, 0.04).rotateX(z * 0.72), DARK, x, 4.32, z * 0.4);
  }

  // The board: planks, no two quite alike, in a frame with gold at its corners.
  const rows = 7;
  const tall = (HEAD - FOOT) / rows;
  for (let i = 0; i < rows; i++) add(box(W * 2, tall - 0.025, 0.16, 0.03), PLANKS[(i * 3) % 4], 0, FOOT + tall * (i + 0.5), FACE - 0.08 + (random() - 0.5) * 0.02);
  for (const y of [FOOT - 0.02, HEAD + 0.02]) add(box(W * 2 + 0.1, 0.22, 0.34, 0.05), WOOD, 0, y, 0.02);
  for (const sx of [-1, 1]) for (const [y, up] of [[FOOT, 1], [HEAD, -1]]) {
    add(box(0.42, 0.12, 0.06, 0.02), GOLD, sx * (W - 0.22), y, 0.2);
    add(box(0.12, 0.42, 0.06, 0.02), GOLD, sx * (W - 0.06), y + up * 0.14, 0.2);
  }
  // (The back of it: two battens and a brace.)
  for (const x of [-1.5, 1.5]) add(box(0.2, HEAD - FOOT, 0.08, 0.02), WOOD, x, (HEAD + FOOT) / 2, -0.12);
  add(box(3.7, 0.18, 0.07, 0.02).rotateZ(0.62), WOOD, 0, (HEAD + FOOT) / 2, -0.12);

  // The roof: two slopes of shingles, each row over the one below it, and a gold ridge.
  const pitch = 0.6;
  const eave = 1.25;
  for (const s of [-1, 1]) {
    add(box(6.1, 0.08, eave / Math.cos(pitch) + 0.1, 0.03).rotateX(s * pitch), DARK, 0, 5.0, s * eave * 0.5);
    for (let r = 0; r < 5; r++) {
      const out = (r + 0.55) / 5;
      const n = r % 2 ? 14 : 13;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.45;
        // (Round at the foot, like a scale.)
        const tile = new THREE.CylinderGeometry(0.235, 0.235, 0.07, 10).scale(1, 1, 1.25).rotateX(s * (pitch - 0.1));
        add(tile, ROOF[Math.floor(random() * 3)], x, 5.45 - Math.tan(pitch) * eave * out, s * (eave * out + 0.05));
      }
    }
  }
  add(box(6.3, 0.17, 0.24, 0.06), GOLD, 0, 5.47, 0);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.17, 12, 8), GOLD, s * 3.15, 5.5, 0);
    // (Its gable ends, boarded up.)
    const end = new THREE.Shape([new THREE.Vector2(-1.05, 0), new THREE.Vector2(1.05, 0), new THREE.Vector2(0, 0.72)]);
    add(new THREE.ExtrudeGeometry(end, { depth: 0.08, bevelEnabled: false }).rotateY(Math.PI / 2), WOOD, s * 2.72 - 0.04, 4.6, 0);
  }

  // Over it, whoever's hiring: the four nations' shields, and the Concord's own seal between them.
  add(box(W * 2 + 0.2, 0.5, 0.16, 0.05), DARK, 0, 4.3, 0.26);
  const crest = new THREE.Shape();
  crest.moveTo(-0.24, 0.26).lineTo(0.24, 0.26).lineTo(0.24, 0).quadraticCurveTo(0.22, -0.22, 0, -0.34).quadraticCurveTo(-0.22, -0.22, -0.24, 0).lineTo(-0.24, 0.26);
  const shield = (k: number, d: number) => new THREE.ExtrudeGeometry(crest, { depth: d, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 }).scale(k, k, 1);
  Object.values(NATIONS).forEach((n, i) => {
    const x = [-1.95, -1.1, 1.1, 1.95][i];
    add(shield(1.12, 0.05), GOLD, x, 4.33, 0.34);
    add(shield(0.9, 0.05), n.color, x, 4.33, 0.39);
    add(flat(0.07, 0.42, 0.03), '#fff6df', x, 4.31, 0.47);
    add(flat(0.36, 0.07, 0.03), '#fff6df', x, 4.41, 0.47);
  });
  add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 28).rotateX(Math.PI / 2), GOLD, 0, 4.33, 0.4);
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 28).rotateX(Math.PI / 2), '#4a3f9c', 0, 4.33, 0.45);
  for (const a of [0, Math.PI / 4]) add(flat(0.34, 0.34, 0.04).rotateZ(a), GOLD, 0, 4.33, 0.48);

  // The notices: a sheet that's lifting at its foot, ruled with ink, headed in the colour of whoever wants it, pinned or sealed.
  const notice = (x: number, y: number, w: number, h: number, turn: number, head: string, seal: boolean, layer = 0) => {
    const z = FACE + 0.03 + layer * 0.035;
    const bits: [THREE.BufferGeometry, string][] = [];
    const curl = 0.05 + random() * 0.07;
    const sheet = new THREE.BoxGeometry(w, h, 0.018, 1, 5, 1);
    const p = sheet.getAttribute('position');
    const lift = (at: number) => curl * Math.max(0, 0.5 - at / h) ** 2 * 2.2;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + lift(p.getY(i)));
    sheet.computeVertexNormals();
    bits.push([sheet, PAPER[Math.floor(random() * 4)]]);
    bits.push([flat(w * 0.74, h * 0.1, 0.012).translate(0, h * 0.34, 0.014 + lift(h * 0.34)), head]);
    const lines = Math.max(3, Math.round(h / 0.15));
    for (let i = 0; i < lines; i++) {
      const ly = h * (0.2 - (0.46 * i) / (lines - 1));
      const lw = w * (i === lines - 1 ? 0.4 : 0.62 + random() * 0.14);
      bits.push([flat(lw, 0.022, 0.01).translate((lw - w * 0.76) / 2, ly, 0.014 + lift(ly)), INK]);
    }
    if (seal) {
      const sy = -h * 0.36;
      for (const t of [-0.35, 0.35]) bits.push([flat(0.05, 0.2, 0.012).rotateZ(t).translate(w * 0.24 + t * 0.12, sy - 0.1, 0.025 + lift(sy)), head]);
      bits.push([new THREE.CylinderGeometry(0.085, 0.095, 0.04, 12).rotateX(Math.PI / 2).translate(w * 0.24, sy, 0.04 + lift(sy)), WAX]);
    }
    bits.push([new THREE.SphereGeometry(0.045, 8, 6).translate(0, h * 0.44, 0.035), GOLD]);
    for (const [g, color] of bits) add(g.rotateZ(turn), color, x, y, z);
  };
  const { aurelia, drakmoor, verdane, frostmark } = NATIONS;
  notice(-1.95, 3.25, 0.72, 0.98, 0.05, aurelia.color, true);
  notice(-1.88, 2.05, 0.8, 0.94, -0.06, verdane.color, false);
  notice(-1.08, 2.95, 0.7, 0.86, -0.04, drakmoor.color, true, 1);
  notice(-1.02, 1.98, 0.62, 0.78, 0.07, frostmark.color, true, 1);
  notice(1.08, 3.2, 0.76, 1.0, 0.04, drakmoor.color, true);
  notice(1.02, 2.06, 0.66, 0.9, -0.05, aurelia.color, false, 1);
  notice(1.9, 2.95, 0.68, 0.84, -0.07, frostmark.color, true, 1);
  notice(1.86, 1.96, 0.74, 0.84, 0.05, verdane.color, true);
  // (In the middle, the biggest of them, under a gold frame.)
  add(box(1.36, 1.86, 0.05, 0.03), GOLD, 0, 2.66, FACE + 0.02);
  notice(0, 2.66, 1.14, 1.62, 0, '#6a57c8', true, 1);

  // At its foot: a barrel of rolled maps, and a ledge with the ink on it.
  add(new THREE.CylinderGeometry(0.34, 0.29, 0.72, 14), WOOD, -2.1, 0.8, 0.62);
  for (const y of [0.62, 0.98]) add(new THREE.CylinderGeometry(0.345, 0.345, 0.06, 14), GOLD, -2.1, y, 0.62);
  [[-0.12, 0.05, 0.16], [0.1, -0.06, -0.12], [0.02, 0.14, 0.05], [-0.02, -0.14, -0.2]].forEach(([dx, dz, lean], i) => add(new THREE.CylinderGeometry(0.075, 0.075, 0.8, 9).rotateZ(lean).rotateX(dz), PAPER[i], -2.1 + dx, 1.32, 0.62 + dz));
  add(box(2.1, 0.1, 0.44, 0.03), WOOD, 0.75, FOOT - 0.12, 0.36);
  for (const x of [0, 1.5]) add(box(0.1, 0.3, 0.3, 0.03), DARK, x, FOOT - 0.3, 0.28);
  add(new THREE.CylinderGeometry(0.07, 0.1, 0.15, 10), '#2d2a4a', 1.5, FOOT, 0.4);
  add(new THREE.ConeGeometry(0.04, 0.42, 6).rotateZ(-0.4), '#ffffff', 1.58, FOOT + 0.24, 0.4);
  [['#a83a3a', 0.52, 0], ['#3a6ea8', 0.46, 0.05], ['#4a8a4e', 0.4, -0.04]].forEach(([color, w, t], i) => add(box(w as number, 0.09, 0.3, 0.02).rotateY(t as number), color as string, 0.3, FOOT - 0.02 + i * 0.09, 0.38));

  // Its lanterns, under the eaves.
  const lights: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    const [x, y, z] = [s * 2.62, 4.02, 0.92];
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 5), DARK, x, y + 0.42, z);
    add(new THREE.ConeGeometry(0.21, 0.16, 6), GOLD, x, y + 0.25, z);
    add(new THREE.CylinderGeometry(0.17, 0.14, 0.06, 6), GOLD, x, y - 0.18, z);
    for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 4), DARK, x + Math.sin((i / 6) * 6.283) * 0.145, y, z + Math.cos((i / 6) * 6.283) * 0.145);
    lights.push(new THREE.CylinderGeometry(0.115, 0.1, 0.3, 8).translate(x, y, z));
  }
  return [mergeGeometries(all), mergeGeometries(lights)];
}

/** Its shapes, kept once they're made: it's the same one every time you're back in Magacia. */
let made: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
export function buildNoticeBoard(): { group: THREE.Group; gem: THREE.Object3D } {
  const group = new THREE.Group();
  const [all, lights] = (made ??= carve());
  group.add(part(all, paint('#ffffff', { vertexColors: true, shininess: 26 }), 0, 0, 0, true));
  group.add(part(lights, glow('#ffd98a')));

  // And the Concord's gem, over the ridge.
  const gem = part(new THREE.OctahedronGeometry(0.3, 0).scale(1, 1.55, 1), paint('#b79cff', { emissive: '#8f5cff', emissiveIntensity: 0.9 }), 0, 6.2, 0);
  group.add(gem);
  return { group, gem };
}
