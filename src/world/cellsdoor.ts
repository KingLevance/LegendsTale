/* The way down to the cells: a small barred door in the foot of the castle's right-hand tower. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glow, paint, part } from './art';
import { box, rod } from './blocks';

const IRON = '#3b3f4d';
const BAND = '#474c5c';
const GOLD = '#d9a63a';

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
  for (const y of [0.4, 1.25, 2.05]) lit.push(box(W * 2, 0.1, 0.08, 0, y, 0.1, BAND));
  lit.push(box(0.26, 0.32, 0.14, W - 0.2, 1.25, 0.16, GOLD));
  // (A lantern on the wall, to the left of it.)
  lit.push(box(0.08, 0.08, 0.5, -1.45, 2.35, 0.1, IRON), rod(0.17, 0.08, 0.14, -1.45, 2.18, 0.35, IRON, 6), rod(0.14, 0.14, 0.05, -1.45, 1.82, 0.35, IRON, 6));
  const g = new THREE.Group();
  g.add(part(mergeGeometries(lit)!, paint('#ffffff', { vertexColors: true, shininess: 22 }), 0, 0, 0, true));
  g.add(part(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 1.3, 1), glow('#ffd98a'), -1.45, 2.03, 0.35));
  return g;
}
