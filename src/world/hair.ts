/* Hair. Every figure in the collection with a bare head has the same bones and is painted from the same corner of the same
   palette, so any of them can wear any other's head, and what tells those apart is the hair on them. The heads are kept
   in one small file (h_heads.glb, by scripts/pack-heads.py), and a couple more are made here out of those. A head goes
   into its figure before the figure's parts are made into one, so it costs nothing to draw. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HairId } from '../engine/types';
import { modelNow } from './models';

type Head = 'mage' | 'knight' | 'barbarian' | 'rogue' | 'ranger' | 'witch' | 'vampire' | 'ninja';
/** Whose head each is; what's added to it; and whose does instead under a hat, if it wouldn't go in one. */
const HEADS: Record<HairId, { head: Head; add?: 'curls' | 'buns'; under?: Head }> = {
  tied: { head: 'mage' },
  short: { head: 'knight' },
  waves: { head: 'rogue' },
  loose: { head: 'witch' },
  high: { head: 'ninja', under: 'mage' },
  buns: { head: 'mage', add: 'buns', under: 'mage' },
  curls: { head: 'mage', add: 'curls' },
  goatee: { head: 'ranger' },
  mane: { head: 'vampire' },
  beard: { head: 'barbarian' },
};
/** Where hair is in the palette, and the black of an eye (u, v). */
const HAIR_UV = [0.1875, 0.1];
const BLACK_UV = [0.3, 0.2];

/** A shape of one colour of the palette. */
function painted(g: THREE.BufferGeometry, [u, v]: number[]): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const uv = out.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
  return out;
}
const ball = (r: number, x: number, y: number, z: number) => painted(new THREE.IcosahedronGeometry(r, 1).translate(x, y, z), HAIR_UV);

/** (In the space of the head bone: the neck at 0, the crown near 1, its widest about 0.55, the face toward +z.) */
function curls(covered: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const n = 46;
  for (let i = 0; i < n; i++) {
    const y = 1 - (1.55 * (i + 0.5)) / n;
    const a = i * 2.39996;
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    const [x, z] = [Math.sin(a) * w, Math.cos(a) * w];
    // (Clear of the face; and under a hat, only what comes out below the brim.)
    if (z > 0.35 && y < 0.62) continue;
    if (covered && y > 0.12) continue;
    out.push(ball(0.19 + 0.035 * Math.sin(i * 7.3), x * 0.56, 0.5 + y * 0.47, z * 0.52 - 0.05));
  }
  return out;
}
const buns = () => [-1, 1].flatMap((s) => [ball(0.21, s * 0.4, 0.93, -0.08), ball(0.1, s * 0.4, 1.12, -0.08)]);
/** A pair of round glasses, on the nose. */
function glasses(): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.014, 0.014, 0.13, 5).rotateZ(Math.PI / 2).translate(0, 0.37, 0.52)];
  for (const s of [-1, 1]) {
    out.push(new THREE.TorusGeometry(0.135, 0.017, 5, 18).translate(s * 0.195, 0.36, 0.5));
    out.push(new THREE.CylinderGeometry(0.013, 0.013, 0.5, 5).rotateX(Math.PI / 2).rotateY(-s * 0.22).translate(s * 0.42, 0.38, 0.26));
  }
  return out.map((g) => painted(g, BLACK_UV));
}

const plain = (g: THREE.BufferGeometry) => {
  // (Packed small: put back in plain numbers, so it can be made one with the rest.)
  const src = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = src.attributes[k];
    const to = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) to[i * n + c] = a.getComponent(i, c);
    out.setAttribute(k, new THREE.BufferAttribute(to, n));
  }
  return out;
};

/** Hair pressed down under a hat: what stands up at the front would come through the brim. */
function tuck(g: THREE.BufferGeometry) {
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    if (uv.getX(i) < 0.125 || uv.getX(i) > 0.25 || uv.getY(i) > 0.25) continue;
    const k = Math.min(1, Math.max(0, (p.getY(i) - 0.55) / 0.2));
    if (k > 0) p.setXYZ(i, p.getX(i) * (1 - 0.1 * k), p.getY(i) - Math.max(0, p.getY(i) - 0.72) * 0.5 * k, p.getZ(i) * (1 - 0.14 * k));
  }
}

const made = new Map<string, THREE.BufferGeometry | null>();
/** A head with that hair, in the head bone's own space (null if they haven't loaded). */
export function headOf(hair: HairId, covered: boolean, specs: boolean): THREE.BufferGeometry | null {
  const key = `${hair}${covered ? '+hat' : ''}${specs ? '+specs' : ''}`;
  const had = made.get(key);
  if (had) return had;
  const h = HEADS[hair];
  const mesh = modelNow('heads')?.scene.getObjectByName((covered && h.under) || h.head) as THREE.Mesh | undefined;
  if (!mesh) return null;
  const add = covered && h.under ? [] : h.add === 'curls' ? curls(covered) : h.add === 'buns' ? buns() : [];
  const base = plain(mesh.geometry);
  if (covered) tuck(base);
  const g = mergeGeometries([base, ...add, ...(specs ? glasses() : [])].map(plain));
  made.set(key, g);
  return g;
}
