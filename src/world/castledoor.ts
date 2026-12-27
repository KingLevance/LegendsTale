/* The way into the Concord's castle: the castle's own model has only a bare triangle for a door, so this one stands in
   front of it. Two leaves of planks, bound in gold, in a stone arch, up two steps, with the Concord's gem over it. All of
   it that doesn't glow is one mesh, its colours painted on corner by corner (as the Contract Board's is). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glow, paint, part } from './art';

const STONE = ['#d9cfbd', '#cbbfab', '#e2d9c8'];
const PLANKS = ['#7a4a2a', '#86532f', '#6e4226', '#814e2c'];
const DARK = '#4a2d1b';
const GOLD = '#e0ac45';
/** Half as wide as the opening, and how high its sides go before the arch begins. */
const W = 1.7;
const SIDE = 2.35;
const FOOT = 0.32;
/** How thick the stones of the arch are, and how many go round the curve. */
const THICK = 0.55;
const STONES = 11;

function carve(): [THREE.BufferGeometry, THREE.BufferGeometry] {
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

  // Two steps up to it.
  add(box(5.6, 0.22, 2.3, 0.07), STONE[1], 0, 0.06, 0.75);
  add(box(4.9, 0.22, 1.7, 0.07), STONE[2], 0, 0.21, 0.5);

  // Behind the leaves, and a wall for the arch to be cut out of: it covers what the model has there.
  const back = new THREE.Shape();
  back.moveTo(-W - 0.2, 0);
  back.lineTo(-W - 0.2, SIDE);
  back.absarc(0, SIDE, W + 0.2, Math.PI, 0, true);
  back.lineTo(W + 0.2, 0);
  add(new THREE.ExtrudeGeometry(back, { depth: 0.7, bevelEnabled: false, curveSegments: 20 }), DARK, 0, FOOT, -0.7);

  // The leaves: planks, each as tall as the arch lets it be, a dark line down the middle where they meet.
  const n = 5;
  const wide = (W - 0.03) / n;
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const x = 0.03 + (i + 0.5) * wide;
      const [near, far] = [x - wide / 2, x + wide / 2].map((q) => SIDE + Math.sqrt(Math.max(0, W * W - q * q)));
      const plank = new THREE.Shape();
      plank.moveTo(-wide / 2 + 0.012, 0);
      plank.lineTo(-wide / 2 + 0.012, near);
      plank.lineTo(wide / 2 - 0.012, far);
      plank.lineTo(wide / 2 - 0.012, 0);
      const g = new THREE.ExtrudeGeometry(plank, { depth: 0.12, bevelEnabled: false });
      if (s < 0) g.rotateY(Math.PI).translate(0, 0, 0.12);
      add(g, PLANKS[(i * 3 + (s > 0 ? 1 : 0)) % PLANKS.length], s * x, FOOT, 0);
    }
  // Bound across in gold, with studs; and a ring on each to pull it by.
  for (const s of [-1, 1]) {
    for (const y of [0.62, 1.95]) {
      add(box(W * 0.86, 0.17, 0.07, 0.03), GOLD, s * (W * 0.55), FOOT + y, 0.15);
      for (const k of [0.25, 0.55, 0.85]) add(new THREE.SphereGeometry(0.055, 6, 5), '#f6d27a', s * W * k, FOOT + y, 0.2);
    }
    add(box(0.2, 0.3, 0.06, 0.03), GOLD, s * 0.27, FOOT + 1.32, 0.15);
    add(new THREE.TorusGeometry(0.15, 0.032, 6, 16), '#f6d27a', s * 0.27, FOOT + 1.2, 0.21);
  }

  // The arch: blocks up either side, and wedges round over the top of it with the largest in the middle.
  for (const s of [-1, 1]) {
    add(box(THICK + 0.24, 0.5, 0.86, 0.07), STONE[1], s * (W + THICK / 2), FOOT + 0.2, 0.1);
    for (let i = 0; i < 4; i++) add(box(THICK + (i % 2 ? 0.1 : 0), 0.47, 0.66, 0.06), STONE[i % 3], s * (W + THICK / 2 + (i % 2 ? 0.05 : 0)), FOOT + 0.68 + i * 0.475, 0.08);
  }
  for (let i = 0; i < STONES; i++) {
    const a = ((i + 0.5) / STONES) * Math.PI;
    const key = i === (STONES - 1) / 2;
    const long = (Math.PI * (W + THICK / 2)) / STONES;
    const g = box(key ? THICK + 0.32 : THICK, long * (key ? 1.05 : 0.97), key ? 0.86 : 0.66, 0.06).rotateZ(a);
    const out = W + THICK / 2 + (key ? 0.1 : 0);
    add(g, STONE[i % 3], Math.cos(a) * out, FOOT + SIDE + Math.sin(a) * out, 0.08);
  }

  // A lantern's light on either side, and the Concord's gem in the keystone.
  const lights: THREE.BufferGeometry[] = [-1, 1].map((s) => new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.4, 1).translate(s * (W + THICK / 2), FOOT + SIDE - 0.25, 0.5));
  return [mergeGeometries(all), mergeGeometries(lights)];
}

/** Its shapes, kept once they're made: it's the same one every time you're back in Magacia. */
let made: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
/** Made facing +z, its foot at nothing, its back against the wall. */
export function buildCastleDoor(): { group: THREE.Group; gem: THREE.Object3D } {
  const group = new THREE.Group();
  const [all, lights] = (made ??= carve());
  group.add(part(all, paint('#ffffff', { vertexColors: true, shininess: 22 }), 0, 0, 0, true));
  group.add(part(lights, glow('#ffd98a')));
  const gem = part(new THREE.OctahedronGeometry(0.24, 0).scale(1, 1.5, 0.7), paint('#b79cff', { emissive: '#8f5cff', emissiveIntensity: 0.9 }), 0, FOOT + SIDE + W + THICK / 2 + 0.1, 0.52);
  group.add(gem);
  return { group, gem };
}
