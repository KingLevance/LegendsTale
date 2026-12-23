/* The eight schools' crests: a flame, a snowflake, a bolt and so on, cut out thick enough to hang in the air and turn. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Element } from '../engine/types';

const outline = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
const cut = (s: THREE.Shape | THREE.Shape[], depth = 0.22) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -depth / 2);
const bar = (w: number, h: number, x: number, y: number, rot: number) => new THREE.BoxGeometry(w, h, 0.24).rotateZ(rot).translate(x, y, 0).toNonIndexed();

function flame() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.95);
  s.bezierCurveTo(-0.75, -0.95, -0.85, -0.2, -0.5, 0.2);
  s.bezierCurveTo(-0.42, 0, -0.32, -0.08, -0.22, -0.1);
  s.bezierCurveTo(-0.4, 0.45, -0.05, 0.8, 0.12, 1.1);
  s.bezierCurveTo(0.12, 0.7, 0.42, 0.5, 0.46, 0.1);
  s.bezierCurveTo(0.54, 0.2, 0.58, 0.32, 0.58, 0.42);
  s.bezierCurveTo(0.95, -0.1, 0.75, -0.95, 0, -0.95);
  const eye = new THREE.Path();
  eye.moveTo(0, -0.72);
  eye.bezierCurveTo(-0.34, -0.72, -0.3, -0.35, 0.02, -0.08);
  eye.bezierCurveTo(0.36, -0.35, 0.34, -0.72, 0, -0.72);
  s.holes.push(eye);
  return cut(s);
}
function flake() {
  const bits: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const at = (r: number): [number, number] => [-Math.sin(a) * r, Math.cos(a) * r];
    bits.push(bar(0.14, 1, ...at(0.5), a));
    for (const s of [-1, 1]) {
      const [x, y] = at(0.66);
      const t = a + s * 0.95;
      bits.push(bar(0.11, 0.42, x - Math.sin(t) * 0.19, y + Math.cos(t) * 0.19, t));
    }
  }
  return mergeGeometries(bits)!;
}
function sun() {
  const bits: THREE.BufferGeometry[] = [cut(new THREE.Shape().absarc(0, 0, 0.44, 0, Math.PI * 2, false) as THREE.Shape)];
  for (let i = 0; i < 12; i++) bits.push(cut(outline([[-0.1, 0.58], [0.1, 0.58], [0, i % 2 ? 0.85 : 1.08]]), 0.14).rotateZ((i / 12) * Math.PI * 2));
  return mergeGeometries(bits)!;
}
function moon() {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.95, Math.PI * 0.32, Math.PI * 1.68, false);
  s.absarc(0.42, 0, 0.76, Math.PI * 1.55, Math.PI * 0.45, true);
  return mergeGeometries([cut(s), cut(star(4, 0.3, 0.1), 0.16).translate(0.42, 0, 0)])!;
}
function star(n: number, R: number, r: number) {
  return outline(Array.from({ length: n * 2 }, (_, i) => [Math.sin((i / n) * Math.PI) * (i % 2 ? r : R), Math.cos((i / n) * Math.PI) * (i % 2 ? r : R)] as [number, number]));
}
function gust() {
  // Three curls of wind, one under another.
  const curl = (y: number, len: number, r: number, k: number) => {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.95 * k, y, 0), new THREE.Vector3(len * 0.4 * k, y + 0.02, 0), ...Array.from({ length: 9 }, (_, i) => new THREE.Vector3((len + Math.sin((i / 8) * 4.6) * r) * k, y + r - Math.cos((i / 8) * 4.6) * r, 0))]);
    return new THREE.TubeGeometry(c, 34, 0.085, 7).toNonIndexed();
  };
  return mergeGeometries([curl(0.2, 0.35, 0.3, 1), curl(-0.12, 0.6, 0.16, 1), curl(-0.42, 0.1, -0.22, 1)])!;
}
/** A mountain, with a smaller one before it. */
const peak = () => mergeGeometries([cut(outline([[-0.95, -0.7], [0.95, -0.7], [0.35, 0.5], [0.18, 0.28], [-0.05, 0.95], [-0.42, 0.2], [-0.52, 0.32]])), cut(outline([[-0.25, -0.7], [0.95, -0.7], [0.45, 0.02]]), 0.44)])!;
/** An open book under a star. */
const book = () => mergeGeometries([cut(outline([[0, -0.62], [-0.95, -0.42], [-0.95, 0.26], [0, 0.06], [0.95, 0.26], [0.95, -0.42]])), cut(star(4, 0.42, 0.14), 0.16).translate(0, 0.66, 0)])!;
const bolt = () => cut(outline([[0.2, 1.05], [-0.62, -0.12], [-0.08, -0.12], [-0.3, -1.05], [0.62, 0.26], [0.06, 0.26], [0.52, 1.05]]));

const MAKE: Record<Element, () => THREE.BufferGeometry> = { fire: flame, frost: flake, storm: bolt, arcane: book, earth: peak, wind: gust, shadow: moon, light: sun };
const made = new Map<Element, THREE.BufferGeometry>();
/** About two across, facing both ways along z. */
export function crest(e: Element): THREE.BufferGeometry {
  if (!made.has(e)) made.set(e, MAKE[e]());
  return made.get(e)!;
}
