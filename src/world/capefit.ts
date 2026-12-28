/* A cape cut to whoever's wearing it. The ones the models came with were made for squatter figures: hung from the shoulder
   blades (their top edge inside the coat), widest at the waist, and standing off the back all the way down. Here the
   back is measured, and the cape's own corners are moved so that it hangs from the collar, lies on his back, falls from whatever
   sticks out furthest, and widens a little to the hem.

   All of it in the space of the chest: y up the spine, z out of the front. */
import * as THREE from 'three';
import { flat } from './quick';

/** How far out his back is, by height and by how far from the spine. */
export interface Back {
  /** The middle of row 0, and the first column (the spine): and from each to the next. */
  low: number;
  tall: number;
  wide: number;
  rows: number;
  cols: number;
  /** The z of it (negative: behind); NaN where there's no body. */
  z: Float32Array;
}
const LOW = -0.95;
const TALL = 0.06;
const WIDE = 0.07;
const ROWS = 24;
const COLS = 8;
/** What the cape lies on: not his arms, his head, or what's below the coat. */
const TRUNK = /^(chest|spine|hips)$/;

const measured = new WeakMap<THREE.BufferGeometry, Back | null>();
/** His back, as he's made. (Kept by the shape of him: it's the same for everyone made from it.) */
export function backOf(skin: THREE.SkinnedMesh, chest: THREE.Object3D): Back | null {
  const g = skin.geometry;
  let b = measured.get(g);
  if (b === undefined) measured.set(g, (b = measure(skin, chest)));
  return b;
}
function measure(skin: THREE.SkinnedMesh, chest: THREE.Object3D): Back | null {
  const at = skin.geometry.getAttribute('position');
  const si = skin.geometry.getAttribute('skinIndex');
  const sw = skin.geometry.getAttribute('skinWeight');
  if (!at || !si || !sw) return null;
  const bones = skin.skeleton.bones;
  const trunk = bones.map((o) => TRUNK.test(o.name));
  if (!trunk.some(Boolean)) return null;
  // (As he stands before anything's moved him; and as his bones are now, if he's been made longer in the body since.)
  const to = new THREE.Matrix4().copy(chest.matrixWorld).invert();
  const each = bones.map((o, i) => new THREE.Matrix4().multiplyMatrices(to, o.matrixWorld).multiply(skin.skeleton.boneInverses[i]).multiply(skin.bindMatrix));
  const place = new Float32Array(at.count * 3);
  const his = new Uint8Array(at.count);
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const [much4, tied4] = [flat(sw, 4, Float64Array), flat(si, 4)];
  for (let i = 0; i < at.count; i++) {
    let share = 0;
    w.set(0, 0, 0);
    for (let k = i * 4; k < i * 4 + 4; k++) {
      const much = much4[k];
      if (!much) continue;
      const j = tied4[k];
      if (trunk[j]) share += much;
      w.addScaledVector(v.fromBufferAttribute(at, i).applyMatrix4(each[j]), much);
    }
    his[i] = share > 0.5 ? 1 : 0;
    w.toArray(place, i * 3);
  }
  const z = new Float32Array(ROWS * COLS).fill(NaN);
  const idx = skin.geometry.index;
  const n = idx ? idx.count : at.count;
  const MANY = 5;
  // (Spelled out, with nothing made along the way: it's gone through a hundred thousand times for everyone with a cape.)
  for (let t = 0; t < n; t += 3) {
    let a = idx ? idx.getX(t) : t;
    let b = idx ? idx.getX(t + 1) : t + 1;
    let c = idx ? idx.getX(t + 2) : t + 2;
    if (!his[a] || !his[b] || !his[c]) continue;
    a *= 3;
    b *= 3;
    c *= 3;
    for (let p = 0; p <= MANY; p++)
      for (let q = 0; q <= MANY - p; q++) {
        const i = p / MANY;
        const j = q / MANY;
        const k = 1 - i - j;
        const d = place[a + 2] * i + place[b + 2] * j + place[c + 2] * k;
        if (d > 0) continue;
        const x = place[a] * i + place[b] * j + place[c] * k;
        const y = place[a + 1] * i + place[b + 1] * j + place[c + 1] * k;
        const r = Math.round((y - LOW) / TALL);
        const col = Math.round(Math.abs(x) / WIDE);
        if (r < 0 || r >= ROWS || col >= COLS) continue;
        const cell = r * COLS + col;
        if (!(z[cell] <= d)) z[cell] = d;
      }
  }
  return z.some((q) => !Number.isNaN(q)) ? { low: LOW, tall: TALL, wide: WIDE, rows: ROWS, cols: COLS, z } : null;
}

/** How wide it is all the way down, as a share of its widest. */
const CUT: [number, number][] = [[0, 0.5], [0.06, 0.62], [0.16, 0.78], [0.4, 0.86], [1, 1]];
/** How far out from his coat it lies; and how much further by the hem. */
const CLEAR = 0.045;
const SWEEP = 0.05;
/** Where a nape may be (no lower), how far a collar has to stand out over it to be one, and how far up under that it's tucked. */
const UNDER = 0.1;
const FLARE = 0.05;
const TUCK = 0.04;
/** How fast its edges come round to the front, where there's no more of him under it. */
const ROUND = 0.5;

const along = (rows: [number, number][], h: number) => {
  let i = 0;
  while (i < rows.length - 2 && h > rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]];
  const k = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * k;
};

/** What the back's like to hang cloth on, from height `top` down: from each point it falls straight, till something under it stands
    out further. */
export function drape(back: Back, top: number): (x: number, y: number) => number {
  const { rows, cols, low, tall, wide } = back;
  const z = new Float32Array(rows * cols).fill(-0.1);
  const first = Math.min(rows - 1, Math.max(0, Math.ceil((top - low) / tall)));
  for (let r = first; r >= 0; r--)
    for (let c = 0; c < cols; c++) {
      const here = back.z[r * cols + c];
      const above = r < first ? z[(r + 1) * cols + c] : 0;
      const beside = c ? z[r * cols + c - 1] + ROUND * wide * (0.4 + (0.6 * c) / cols) : -0.1;
      z[r * cols + c] = Math.min(Number.isNaN(here) ? 0 : here, above, c && Number.isNaN(here) ? beside : 0, -0.06);
    }
  return (x, y) => {
    const u = Math.min(cols - 1.001, Math.abs(x) / wide);
    const v = Math.min(first, Math.max(0, (y - low) / tall));
    const c = Math.floor(u);
    const r = Math.min(rows - 2, Math.floor(v));
    const at = (i: number, j: number) => z[Math.min(first, i) * cols + j];
    const [a, b] = [u - c, v - r];
    return (at(r, c) * (1 - a) + at(r, c + 1) * a) * (1 - b) + (at(r + 1, c) * (1 - a) + at(r + 1, c + 1) * a) * b;
  };
}

/** How high it's hung, no higher than `most`: tucked in under a collar that stands out over the nape, if he has one. */
export function nape(back: Back, most: number): number {
  let [at, least, over] = [most, -1, 0];
  for (let r = Math.round((UNDER - back.low) / back.tall); r < back.rows && back.low + r * back.tall <= most + back.tall / 2; r++) {
    const z = back.z[r * back.cols];
    if (Number.isNaN(z)) continue;
    if (z > least) [at, least, over] = [back.low + r * back.tall, z, z];
    over = Math.min(over, z);
  }
  return least - over > FLARE ? Math.min(most, at + TUCK) : most;
}

/** The cape's corners (`p`, three numbers to each), moved: hung from `collar`, its hem where it was. */
export function fitCape(p: ArrayLike<number> & { [i: number]: number }, back: Back, collar: number) {
  let [top, low, most] = [-Infinity, Infinity, 0];
  for (let i = 0; i < p.length; i += 3) {
    top = Math.max(top, p[i + 1]);
    low = Math.min(low, p[i + 1]);
    most = Math.max(most, Math.abs(p[i]));
  }
  const long = Math.max(1e-4, top - low);
  const up = nape(back, Math.max(top, collar));
  // How wide it was, by height (by nearness: its few corners don't lie in neat rows); and how deep in the middle of it (it has a
  // thickness, and that's kept).
  const was = (h: number) => {
    let w = 1e-3;
    for (let i = 0; i < p.length; i += 3) {
      // (It only counts for less, further up or down: one no wider than the widest so far needn't be asked.)
      const wide = Math.abs(q[i]);
      if (wide > w) w = Math.max(w, wide * (1 - Math.min(1, Math.max(0, Math.abs((top - q[i + 1]) / long - h) - 0.06) * 2.5)));
    }
    return w;
  };
  const q = Float32Array.from(p);
  const lies = drape(back, up);
  for (let i = 0; i < p.length; i += 3) {
    const h = (top - q[i + 1]) / long;
    const x = (q[i] / was(h)) * most * along(CUT, h);
    // (The top edge comes down a little over each shoulder.)
    const y = low + (up - low) * (1 - h) - 0.35 * x * x * Math.max(0, 1 - h * 4);
    p[i] = x;
    p[i + 1] = y;
    p[i + 2] = lies(x, y) - CLEAR * Math.min(1, 0.4 + h * 6) - SWEEP * h;
  }
}
