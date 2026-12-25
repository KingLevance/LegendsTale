/* The roots the Commonwood ties them together with, as they're seen (what they do is in rootties.ts): a rope of them from one
   to the next, and a coil up the legs of each. Two draws for the lot, made the first time there's one to draw. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { TIES_MOST, type Tie } from './rootties';
import type { Unit } from './sim';

const TAU = Math.PI * 2;
const tinted = (g: THREE.BufferGeometry, color: string) => {
  const o = g.index ? g.toNonIndexed() : g;
  o.deleteAttribute('uv');
  o.computeVertexNormals();
  const c = new THREE.Color(color);
  const n = o.attributes.position.count;
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(at, i * 3);
  o.setAttribute('color', new THREE.BufferAttribute(at, 3));
  return o;
};
class Along extends THREE.Curve<THREE.Vector3> {
  constructor(private at: (t: number) => [number, number, number]) {
    super();
  }
  override getPoint(t: number, out = new THREE.Vector3()) {
    return out.set(...this.at(t));
  }
}
const leaf = (x: number, y: number, z: number, turn: number, wide: number, long: number) => tinted(new THREE.ConeGeometry(wide, long, 4).scale(1, 1, 0.22).translate(0, long / 2, 0).rotateZ(turn).translate(x, y, z), '#79c255');

/** The rope: a length of 1 along +z, hanging a little; three roots twisted together, and what's sprouted from them. (It's drawn
 *  out to about three metres: what's to look round is made that much too thin.) */
function rope(): THREE.BufferGeometry {
  const sag = (t: number) => -0.3 * Math.sin(Math.PI * t);
  const parts = [0, 1, 2].map((i) => {
    const b = (i / 3) * TAU;
    const w = (t: number) => (0.055 + 0.02 * Math.sin(t * 9 + i)) * (0.5 + Math.sin(Math.PI * t) * 0.5 + 0.15);
    return tinted(new THREE.TubeGeometry(new Along((t) => [Math.cos(b + t * 11) * w(t), sag(t) + Math.sin(b + t * 11) * w(t), t]), 26, i ? 0.034 : 0.05, 5), ['#7b5333', '#936741', '#5f4028'][i]);
  });
  for (const [t, turn] of [[0.2, 0.5], [0.37, -0.7], [0.55, 0.3], [0.72, -0.4], [0.86, 0.8]]) parts.push(leaf(0, sag(t) + 0.06, t, turn, 0.06, 0.2));
  return mergeGeometries(parts)!;
}
/** The coil: up round the legs of somebody a metre and three quarters tall, their feet at 0. */
function coil(): THREE.BufferGeometry {
  const parts = [0, 1].map((i) => tinted(new THREE.TubeGeometry(new Along((t) => {
    const a = i * 2.6 + t * TAU * (i ? 1.3 : 1.7);
    const r = 0.62 - 0.2 * t;
    return [Math.cos(a) * r, -0.12 + t * (i ? 0.75 : 1.05), Math.sin(a) * r];
  }), i ? 24 : 32, i ? 0.045 : 0.062, 5), i ? '#8b6240' : '#6d4a2d'));
  for (const [a, y] of [[0.4, 0.9], [2.4, 0.5], [4.4, 0.72]]) parts.push(leaf(Math.cos(a) * 0.45, y, Math.sin(a) * 0.45, 0.4 * Math.sin(a), 0.06, 0.2));
  return mergeGeometries(parts)!;
}

const m = new THREE.Matrix4();
const p = new THREE.Vector3();
const d = new THREE.Vector3();
const s = new THREE.Vector3();
const q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const x = new THREE.Vector3();
const y = new THREE.Vector3();

export class TieView {
  private ropes: THREE.InstancedMesh | null = null;
  private coils: THREE.InstancedMesh | null = null;
  private seen: Unit[] = [];
  readonly group = new THREE.Group();

  update(ties: Tie[] | undefined, time: number) {
    const n = Math.min(ties?.length ?? 0, TIES_MOST);
    if (!n) {
      if (this.ropes) this.ropes.visible = this.coils!.visible = false;
      return;
    }
    if (!this.ropes) {
      const mat = paint('#ffffff', { vertexColors: true, shininess: 12, emissive: '#1d2a08' });
      this.ropes = new THREE.InstancedMesh(rope(), mat, TIES_MOST);
      this.coils = new THREE.InstancedMesh(coil(), mat, TIES_MOST * 2);
      for (const o of [this.ropes, this.coils]) {
        o.frustumCulled = false;
        o.castShadow = true;
        this.group.add(o);
      }
    }
    const seen = this.seen;
    seen.length = 0;
    for (let i = 0; i < n; i++) {
      const { a, b, t, left, tug } = ties![i];
      // (Grown out from the one to the other, and withered at the end of it.)
      const grown = Math.min(1, t / 0.22);
      const thin = Math.min(1, left / 0.35);
      const shiver = 1 + 0.35 * tug * Math.sin(time * 46 + i);
      p.set(a.x, a.y + 0.72 * a.def.scale, a.z);
      d.set(b.x, b.y + 0.72 * b.def.scale, b.z).sub(p);
      const long = Math.max(0.05, d.length()) * grown;
      d.normalize();
      x.crossVectors(UP, d);
      if (x.lengthSq() < 1e-4) x.set(1, 0, 0);
      m.makeBasis(x.normalize(), y.crossVectors(d, x), d);
      q.setFromRotationMatrix(m);
      // (Pulled tight, it's straighter.)
      this.ropes.setMatrixAt(i, m.compose(p, q, s.set(thin * (1 + 0.25 * tug), thin * shiver * (long > 3.6 ? 0.55 : 1), long)));
      for (const u of [a, b]) {
        if (seen.includes(u)) continue;
        q.setFromAxisAngle(UP, u.uid * 1.7);
        const k = u.def.scale * (0.9 + 0.1 * thin);
        this.coils!.setMatrixAt(seen.length, m.compose(p.set(u.x, u.y - (1 - thin) * 0.9, u.z), q, s.set(k, k * Math.max(0.05, grown), k)));
        seen.push(u);
      }
    }
    this.ropes.count = n;
    this.coils!.count = seen.length;
    this.ropes.visible = this.coils!.visible = true;
    this.ropes.instanceMatrix.needsUpdate = this.coils!.instanceMatrix.needsUpdate = true;
  }
}
