/* The bodies made whole, taken to the same softness as everything round them. They came with every lock of hair cut to a point, and
   every seam lit as the edge it is; the world they stand in's all rounded corners, as if it had been handled. So: hair's filled out and
   its points blunted, and it's lit as the one head of it; and clothes are lit round their corners, and not up to them. (Their paint's seen to
   in characters.ts: see `SF_MADE`.) Once for each shape there is, as it's first wanted. */
import * as THREE from 'three';

/** How far a point's drawn in to what's round it, and how many times over. (Only a point: all of it eased alike, every lock came out a
    string, and the scalp showed between them.) */
const EASE = 0.5;
const TIMES = 3;
/** ...and how much is put on every lock, to how wide the head of it is. */
const FILL = 0.016;
/** How much of it's lit as the one round thing. */
const ROUND = 0.86;
/** (And behind, where there's no face to it, a little less: each lock's told from the next.) */
const BEHIND = 0.74;
/** Clothes: two faces that meet at less than this are one. */
const MEETS = Math.cos((100 * Math.PI) / 180);

/** Which corners are in the one place: for each, the first that was. */
function welded(P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, near: number): Int32Array {
  const first = new Map<number, number>();
  const out = new Int32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const key = ((Math.round(P.getX(i) / near) + 65536) * 131072 + Math.round(P.getY(i) / near) + 65536) * 131072 + Math.round(P.getZ(i) / near) + 65536;
    const had = first.get(key);
    if (had === undefined) first.set(key, i);
    out[i] = had ?? i;
  }
  return out;
}

const floats = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) out.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3);
  return out;
};

const shorn = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** A head of hair, with its points rounded off. */
export function mellowHair(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const had = shorn.get(g);
  if (had) return had;
  const P = g.attributes.position;
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new THREE.Vector3());
  const wide = Math.max(size.x, 1e-6);
  const one = welded(P, wide * 1e-4);
  const at = floats(P);
  const N = floats(g.attributes.normal);
  const count = g.index ? g.index.count : P.count;
  const corner = (i: number) => one[g.index ? g.index.getX(i) : i];
  const sum = new Float32Array(at.length);
  const many = new Float32Array(P.count);
  const way = new Float32Array(at.length);
  for (let n = 0; n < TIMES; n++) {
    sum.fill(0);
    many.fill(0);
    way.fill(0);
    for (let t = 0; t < count; t += 3)
      for (let e = 0; e < 3; e++) {
        const a = corner(t + e);
        const b = corner(t + ((e + 1) % 3));
        const l = Math.hypot(at[b * 3] - at[a * 3], at[b * 3 + 1] - at[a * 3 + 1], at[b * 3 + 2] - at[a * 3 + 2]) || 1;
        for (let k = 0; k < 3; k++) {
          const u = (at[b * 3 + k] - at[a * 3 + k]) / l;
          way[a * 3 + k] += u;
          way[b * 3 + k] -= u;
          sum[a * 3 + k] += at[b * 3 + k];
          sum[b * 3 + k] += at[a * 3 + k];
        }
        many[a]++;
        many[b]++;
      }
    for (let i = 0; i < P.count; i++) {
      if (!many[i]) continue;
      // (At the end of a point, everything else is the one way from it.)
      const end = Math.hypot(way[i * 3], way[i * 3 + 1], way[i * 3 + 2]) / many[i];
      const by = EASE * Math.min(Math.max((end - 0.55) / 0.25, 0), 1);
      for (let k = 0; k < 3; k++) at[i * 3 + k] += (sum[i * 3 + k] / many[i] - at[i * 3 + k]) * by;
    }
  }
  // (Each place has one light on it, whatever meets there.)
  sum.fill(0);
  for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) sum[one[i] * 3 + k] += N[i * 3 + k];
  // (The middle of the head, which is well up in it: most of a long head of hair's below.)
  const box = g.boundingBox!;
  const mid = [(box.min.x + box.max.x) / 2, box.max.y - wide * 0.5, (box.min.z + box.max.z) / 2];
  const pos = new Float32Array(at.length);
  const nor = new Float32Array(at.length);
  for (let i = 0; i < P.count; i++) {
    const o = one[i] * 3;
    const l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1;
    const [x, y, z] = [at[o] - mid[0], Math.max(at[o + 1] - mid[1], -wide * 0.25), at[o + 2] - mid[2]];
    const r = Math.hypot(x, y, z) || 1;
    const round = ROUND + (BEHIND - ROUND) * Math.min(1, Math.max(0, -z / (wide * 0.3)));
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = at[o + k] + (sum[o + k] / l) * wide * FILL;
      nor[i * 3 + k] = (sum[o + k] / l) * (1 - round) + ([x, y, z][k] / r) * round;
    }
    const m = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1;
    for (let k = 0; k < 3; k++) nor[i * 3 + k] /= m;
  }
  const out = g.clone();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  shorn.set(g, out);
  return out;
}

/** Clothes, lit round their corners. `bare`: where in the picture's their skin, which is left as it came. */
export function mellowCloth(g: THREE.BufferGeometry, bare: readonly (readonly [number, number, number, number])[]) {
  const { position: P, normal, uv } = g.attributes;
  if (!normal || !uv) return;
  g.computeBoundingBox();
  const one = welded(P, g.boundingBox!.getSize(new THREE.Vector3()).y * 2e-5);
  const N = floats(normal);
  const skin = (i: number) => bare.some(([a, b, c, d]) => uv.getX(i) >= a && uv.getX(i) <= c && uv.getY(i) >= b && uv.getY(i) <= d);
  const held = new Map<number, number[]>();
  for (let i = 0; i < P.count; i++) {
    if (skin(i)) continue;
    const l = held.get(one[i]);
    if (l) l.push(i);
    else held.set(one[i], [i]);
  }
  const out = N.slice();
  for (const l of held.values()) {
    if (l.length < 2) continue;
    for (const i of l) {
      let [x, y, z] = [0, 0, 0];
      for (const j of l) {
        if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] < MEETS) continue;
        x += N[j * 3];
        y += N[j * 3 + 1];
        z += N[j * 3 + 2];
      }
      const r = Math.hypot(x, y, z) || 1;
      out.set([x / r, y / r, z / r], i * 3);
    }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}
