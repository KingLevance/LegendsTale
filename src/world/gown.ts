/* A long skirt, for whoever wears one (Arbiter Selwyn). Nobody in the collection came in one: it's made here, and hung as every other
   skirt is (see skirts.ts), so her legs push it along when she walks, and it folds when she kneels. */
import * as THREE from 'three';
import { carried, hemmed } from './skirts';

const ROUND = 28;
/** Down it: how far from the hips to the ankles, how wide (in half-widths of the hips), and the gold round the hem. */
const ROWS = [
  { k: -0.12, w: 1.75 },
  { k: 0.16, w: 2.15 },
  { k: 0.42, w: 2.5 },
  { k: 0.66, w: 2.8 },
  { k: 0.86, w: 3.05 },
  { k: 0.861, w: 3.08, gold: true },
  { k: 1, w: 3.25, gold: true },
];
const FOLDS = 9;

const made = new WeakMap<object, THREE.BufferGeometry>();

/** Where a bone was when the figure was made. */
const rest = (s: THREE.Skeleton, i: number) => new THREE.Vector3().setFromMatrixPosition(s.boneInverses[i].clone().invert());

/** (`key`: whatever the figure's a copy of, so there's one shape between all of them.) */
export function gownOn(like: THREE.SkinnedMesh, cloth: string, trim: string): THREE.SkinnedMesh | null {
  const on = hemmed(like.skeleton);
  if (!on) return null;
  const { skeleton } = on;
  const bone = (n: string) => skeleton.bones.findIndex((b) => b.name === n);
  const [ul, ll, fl] = ['upperlegl', 'lowerlegl', 'footl'].map(bone);
  if ([ul, ll, fl].some((i) => i < 0)) return null;
  const key = like.geometry;
  let geo = made.get(key);
  if (!geo) {
    const [H, U, K, F] = [on.hips, ul, ll, fl].map((i) => rest(skeleton, i));
    const side = Math.sign(U.x - H.x) || 1;
    const leg = U.y - F.y;
    const half = Math.abs(U.x - H.x);
    const tall = H.y - F.y;
    const pos: number[] = [];
    const part: number[] = [];
    const index: number[] = [];
    const who: number[] = [];
    const share: number[] = [];
    for (const [r, row] of ROWS.entries())
      for (let i = 0; i <= ROUND; i++) {
        const a = (i / ROUND) * Math.PI * 2;
        const fold = 1 + 0.045 * Math.max(0, row.k) * Math.sin(a * FOLDS);
        const x = Math.sin(a) * half * row.w * fold;
        pos.push(H.x + x, H.y - tall * row.k, H.z + Math.cos(a) * half * row.w * 0.86 * fold);
        part.push(row.gold ? 1 : 0);
        // (Four bones to a corner: whichever have the most of it.)
        const z = Math.cos(a) * row.w * 0.86 * fold;
        const c = carried((U.y - H.y + tall * row.k) / leg, (side * x) / half, z / (0.9 * row.w * 0.86), (U.y - K.y) / leg);
        const four = c.map((w, k) => [w, [on.hips, ...on.high, ...on.low][k]]).sort((p, q) => q[0] - p[0]).slice(0, 4);
        const all = four.reduce((t, p) => t + p[0], 0);
        for (const [w, k] of four) {
          who.push(k);
          share.push(w / all);
        }
        if (r && i) {
          const b = r * (ROUND + 1) + i;
          const q = b - ROUND - 1;
          index.push(q - 1, b - 1, q, q, b - 1, b);
        }
      }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(who, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(share, 4));
    geo.setAttribute('aTrim', new THREE.Float32BufferAttribute(part, 1));
    geo.setIndex(index);
    geo.computeVertexNormals();
    made.set(key, geo);
  }
  // (Its own colours: the shape's shared, and who wears it says what it's dyed.)
  const own = geo.clone();
  const [a, b] = [new THREE.Color(cloth), new THREE.Color(trim)];
  const t = geo.attributes.aTrim;
  const col = new Float32Array(t.count * 3);
  for (let i = 0; i < t.count; i++) (t.getX(i) ? b : a).toArray(col, i * 3);
  own.setAttribute('color', new THREE.BufferAttribute(col, 3));
  own.deleteAttribute('aTrim');
  const mesh = new THREE.SkinnedMesh(own, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: '#222222', side: THREE.DoubleSide }));
  mesh.bind(skeleton, new THREE.Matrix4());
  return mesh;
}
