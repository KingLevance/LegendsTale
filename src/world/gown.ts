/* A long skirt, for whoever wears one (Arbiter Selwyn). Nobody in the collection came in one: it's made here, on the
   figure's own bones, so it goes with her legs when she walks and folds when she kneels. */
import * as THREE from 'three';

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
  const { skeleton } = like;
  const bone = (n: string) => skeleton.bones.findIndex((b) => b.name === n);
  const [hips, ul, ur, ll, lr, fl] = ['hips', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'footl'].map(bone);
  if ([hips, ul, ur, ll, lr, fl].some((i) => i < 0)) return null;
  const key = like.geometry;
  let geo = made.get(key);
  if (!geo) {
    const [H, U, F] = [rest(skeleton, hips), rest(skeleton, ul), rest(skeleton, fl)];
    const side = Math.sign(U.x - H.x) || 1;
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
        // Held at the hips; and lower down it goes with whichever leg is nearer, and in the middle with both.
        const down = 0.85 * Math.min(1, Math.max(0, row.k * 1.5));
        const left = 0.5 + 0.5 * side * Math.max(-1, Math.min(1, x / (half * 1.6)));
        const shin = Math.min(1, Math.max(0, (row.k - 0.45) / 0.4)) * 0.75;
        // (Four bones to a corner: the hips have let go of it by the time the shins take hold.)
        if (shin) {
          who.push(ul, ur, ll, lr);
          share.push(left * (1 - shin), (1 - left) * (1 - shin), left * shin, (1 - left) * shin);
        } else {
          who.push(hips, ul, ur, 0);
          share.push(1 - down, down * left, down * (1 - left), 0);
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
