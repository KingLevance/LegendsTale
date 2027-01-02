/* Plates of armour hung from a belt, over a skirt (the Dread Knight's). Tied to the cloth they bent with it, like rubber; fast to his
   hips, his skirt came through them at every stride. So each is a plate: all of a piece, on a joint of its own at the belt (`plate0` on,
   in the model), turned there the way the cloth under it's gone, and then swung out from it for as far as there's any cloth in its way. */
import * as THREE from 'three';

/** How far off the cloth the back of one is kept, how far past its edges that's looked to, and how far down it it can turn and not only shift. */
const OFF = 0.012;
const PAST = 0.03;
const TOP = 0.3;
/** As far as it swings out and in, sideways along the belt, and round on its own length (radians); and as far as it shifts out. */
const SWINGS = [-0.3, 1.35];
const SIDEWAYS = 0.3;
const TURNS = 0.45;
const SHIFTS = 0.07;
const LIFTED = 0.16;
/** How soon it comes after the cloth; it's out of its way at once. */
const AFTER = 14;
/** ...and how soon back against it, once it's been put off it. (Any sooner and it rattles.) */
const SETTLES = 3;
const BINS = 8;

interface Cut {
  /** The joint's own axes, from his hips: across, down and out (rows), and where it's hung. */
  hung: THREE.Vector3;
  axes: THREE.Matrix4;
  /** The back of it: how far out at any place across and down (1, t, d, t², d², td); and how far it goes to either side, by how far down. */
  back: number[];
  edge: [number, number][];
  long: number;
  /** The cloth there may be under it: where each place is, from his hips, what it goes with, and whether it's under it as it hangs. */
  cloth: { at: Float32Array; bone: Uint16Array; weight: Float32Array; under: Uint8Array; n: number };
  /** Which way the cloth under it went as it was made: down, and across. */
  down: THREE.Vector3;
  across: THREE.Vector3;
}
const cuts = new WeakMap<THREE.BufferGeometry, Cut[]>();
const v = new THREE.Vector3();
const x = new THREE.Vector3();
const y = new THREE.Vector3();
const z = new THREE.Vector3();
const q = new THREE.Quaternion();
const q1 = new THREE.Quaternion();
const turn = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const clamp = (a: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, a));

/** Least squares, six at a time. */
function fit(rows: number[][], out: number[]): number[] {
  const A = Array.from({ length: 6 }, (_, i) => [...Array.from({ length: 6 }, (_, k) => rows.reduce((s, r) => s + r[i] * r[k], i === k ? 1e-7 : 0)), rows.reduce((s, r, n) => s + r[i] * out[n], 0)]);
  for (let i = 0; i < 6; i++) {
    const p = A.slice(i).reduce((b, r, k) => (Math.abs(r[i]) > Math.abs(A[b][i]) ? k + i : b), i);
    [A[i], A[p]] = [A[p], A[i]];
    for (let k = 0; k < 6; k++) {
      if (k === i) continue;
      const f = A[k][i] / A[i][i];
      for (let c = i; c < 7; c++) A[k][c] -= f * A[i][c];
    }
  }
  return A.map((r, i) => r[6] / r[i]);
}
const backAt = (b: number[], t: number, d: number) => b[0] + b[1] * t + b[2] * d + b[3] * t * t + b[4] * d * d + b[5] * t * d;

/** Measured off the model, once: what each plate's shape is, and the cloth that's round it. */
function cutOf(m: THREE.SkinnedMesh, plates: THREE.Object3D[], hips: number, belongs: (bone: number) => boolean): Cut[] {
  const had = cuts.get(m.geometry);
  if (had) return had;
  const a = m.geometry.attributes;
  const [P, J, W] = [a.position, a.skinIndex, a.skinWeight];
  const into = m.skeleton.boneInverses[hips].clone().multiply(m.bindMatrix);
  const own = plates.map((o) => m.skeleton.bones.indexOf(o as THREE.Bone));
  const on: number[][] = plates.map(() => []);
  const cloth: number[] = [];
  const said = new Set<string>();
  for (let i = 0; i < P.count; i++) {
    const k = own.indexOf(J.getComponent(i, 0));
    if (k >= 0 && W.getComponent(i, 0) > 0.5) {
      on[k].push(i);
      continue;
    }
    let held = false;
    for (let w = 0; w < 4; w++) if (W.getComponent(i, w) > 0.02 && belongs(J.getComponent(i, w))) held = true;
    const key = `${P.getX(i).toFixed(4)} ${P.getY(i).toFixed(4)} ${P.getZ(i).toFixed(4)}`;
    if (!held || said.has(key)) continue;
    said.add(key);
    cloth.push(i);
  }
  const made = plates.map((o, k): Cut => {
    const hung = o.position.clone();
    const mid = on[k].reduce((s, i) => s.add(v.fromBufferAttribute(P, i).applyMatrix4(into)), new THREE.Vector3()).multiplyScalar(1 / on[k].length);
    const down = mid.clone().sub(hung).normalize();
    const out = new THREE.Vector3(mid.x, 0, mid.z).addScaledVector(down, -(down.x * mid.x + down.z * mid.z)).normalize();
    const across = new THREE.Vector3().crossVectors(down, out);
    const axes = new THREE.Matrix4().makeBasis(across, down, out).invert();
    const here = (i: number) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(into).sub(hung).applyMatrix4(axes);
    const all = on[k].map(here);
    const long = all.reduce((s, p) => Math.max(s, p.y), 0);
    // (Its back's whatever of it lies behind the middle of it.)
    const shape = (of: THREE.Vector3[]) => fit(of.map((p) => [1, p.x, p.y, p.x * p.x, p.y * p.y, p.x * p.y]), of.map((p) => p.z));
    const middle = shape(all);
    const inside = all.filter((p) => p.z < backAt(middle, p.x, p.y));
    const back = shape(inside);
    // (And next to none of it's further back than that.)
    back[0] += inside.map((p) => p.z - backAt(back, p.x, p.y)).sort((m, n) => m - n)[Math.floor(inside.length * 0.1)] ?? 0;
    const edge = Array.from({ length: BINS }, (_, b): [number, number] => {
      const near = all.filter((p) => Math.abs((p.y / long) * BINS - b - 0.5) < 1.1);
      return [Math.min(0, ...near.map((p) => p.x)), Math.max(0, ...near.map((p) => p.x))];
    });
    const round = cloth.map((i) => [i, here(i)] as const).filter(([, p]) => p.z > -0.16 && Math.abs(p.x) < 0.34 && p.y > -0.02 && p.y < long + 0.2);
    const n = round.length;
    const c = { at: new Float32Array(n * 3), bone: new Uint16Array(n * 4), weight: new Float32Array(n * 4), under: new Uint8Array(n), n };
    const cut: Cut = { hung, axes, back, edge, long, cloth: c, down: new THREE.Vector3(), across: new THREE.Vector3() };
    round.forEach(([i, p], r) => {
      v.fromBufferAttribute(P, i).applyMatrix4(into).toArray(c.at, r * 3);
      for (let w = 0; w < 4; w++) {
        c.bone[r * 4 + w] = J.getComponent(i, w);
        c.weight[r * 4 + w] = W.getComponent(i, w);
      }
      const b = edge[clamp(Math.floor((p.y / long) * BINS), 0, BINS - 1)];
      c.under[r] = p.y > long * TOP && p.y < long * 1.15 && p.x > b[0] - 0.02 && p.x < b[1] + 0.02 && p.z > -0.1 ? 1 : 0;
    });
    lies(cut, c.at, cut.down, cut.across);
    return cut;
  });
  cuts.set(m.geometry, made);
  return made;
}
/** Which way the cloth under it goes: down from where it's hung, and across (the one side of it from the other). */
function lies(cut: Cut, at: Float32Array, down: THREE.Vector3, across: THREE.Vector3) {
  const { under, n, at: rest } = cut.cloth;
  const e = cut.axes.elements;
  down.set(0, 0, 0);
  across.set(0, 0, 0);
  let mid = 0;
  let many = 0;
  for (let i = 0; i < n; i++) {
    if (!under[i]) continue;
    mid += e[0] * rest[i * 3] + e[4] * rest[i * 3 + 1] + e[8] * rest[i * 3 + 2];
    many++;
  }
  mid /= Math.max(1, many);
  for (let i = 0; i < n; i++) {
    if (!under[i]) continue;
    const o = i * 3;
    const t = e[0] * rest[o] + e[4] * rest[o + 1] + e[8] * rest[o + 2] - mid;
    down.x += at[o] - cut.hung.x;
    down.y += at[o + 1] - cut.hung.y;
    down.z += at[o + 2] - cut.hung.z;
    across.x += at[o] * t;
    across.y += at[o + 1] * t;
    across.z += at[o + 2] * t;
  }
  down.transformDirection(cut.axes);
  across.transformDirection(cut.axes);
}

export class Tassets {
  private cuts: Cut[];
  private now: Float32Array;
  private state: { out: number; side: number; turn: number; shift: number }[];
  /** `cloth`: the bones it's hung on. (Everything here's from his hips.) */
  static of(hips: THREE.Object3D, coat: THREE.SkinnedMesh, cloth: THREE.Bone[]) {
    const plates: THREE.Object3D[] = [];
    for (let i = 0; ; i++) {
      const o = coat.skeleton.bones.find((b) => b.name === `plate${i}`);
      if (!o) break;
      plates.push(o);
    }
    return plates.length ? new Tassets(hips, coat, plates, cloth) : null;
  }
  private moves: (THREE.Matrix4 | null)[];
  constructor(
    hips: THREE.Object3D,
    private coat: THREE.SkinnedMesh,
    private plates: THREE.Object3D[],
    cloth: THREE.Bone[],
  ) {
    const { bones, boneInverses } = coat.skeleton;
    const own = bones.indexOf(hips as THREE.Bone);
    const which = new Set<THREE.Object3D>(cloth);
    this.cuts = cutOf(coat, plates, own, (b) => which.has(bones[b]));
    // (Each place from his hips as it was made, to the bone, and back from where that is now.)
    const back = boneInverses[own].clone().invert();
    this.moves = bones.map((b, i) => (which.has(b) ? boneInverses[i].clone().multiply(back) : null));
    this.now = new Float32Array(Math.max(...this.cuts.map((c) => c.cloth.n)) * 3);
    this.state = plates.map(() => ({ out: 0, side: 0, turn: 0, shift: 0 }));
  }
  private mats: Float32Array | null = null;
  update(dt: number) {
    const { bones } = this.coat.skeleton;
    const mats = (this.mats ??= new Float32Array(bones.length * 16));
    for (let i = 0; i < bones.length; i++) {
      const from = this.moves[i];
      if (from) turn.multiplyMatrices(bones[i].matrix, from).toArray(mats, i * 16);
    }
    const soon = 1 - Math.exp(-AFTER * dt);
    for (const [k, cut] of this.cuts.entries()) {
      const { cloth: c, axes, hung, edge, long, back } = cut;
      const { now } = this;
      for (let i = 0; i < c.n; i++) {
        const o = i * 3;
        const [a, b, d] = [c.at[o], c.at[o + 1], c.at[o + 2]];
        let [nx, ny, nz] = [0, 0, 0];
        for (let w = i * 4; w < i * 4 + 4; w++) {
          const h = c.weight[w];
          if (!h) continue;
          const e = c.bone[w] * 16;
          if (!this.moves[c.bone[w]]) {
            nx += a * h;
            ny += b * h;
            nz += d * h;
            continue;
          }
          nx += h * (mats[e] * a + mats[e + 4] * b + mats[e + 8] * d + mats[e + 12]);
          ny += h * (mats[e + 1] * a + mats[e + 5] * b + mats[e + 9] * d + mats[e + 13]);
          nz += h * (mats[e + 2] * a + mats[e + 6] * b + mats[e + 10] * d + mats[e + 14]);
        }
        now[o] = nx;
        now[o + 1] = ny;
        now[o + 2] = nz;
      }
      const s = this.state[k];
      // As the cloth goes: out (a turn about the belt), along it, and round.
      lies(cut, now, y, x);
      const swing = (d: THREE.Vector3) => Math.atan2(d.z, Math.max(d.y, -0.35 * Math.abs(d.z)));
      const out = swing(y) - swing(cut.down);
      const side = clamp(Math.asin(clamp(y.x, -1, 1)) - Math.asin(clamp(cut.down.x, -1, 1)), -SIDEWAYS, SIDEWAYS);
      q.setFromAxisAngle(X, -out);
      x.applyQuaternion(q);
      const round = clamp(Math.atan2(x.z, Math.max(0.2, x.x)) - Math.atan2(cut.across.z, cut.across.x), -TURNS, TURNS);
      s.out += (clamp(out, SWINGS[0], SWINGS[1]) - s.out) * soon;
      s.side += (side - s.side) * soon;
      s.turn += (round - s.turn) * soon;
      s.shift *= Math.exp(-SETTLES * dt);
      // And then clear of all of it.
      for (let n = 0; n < 6; n++) {
        this.way(s);
        turn.makeRotationFromQuaternion(q.invert());
        const e = turn.multiply(axes).elements;
        let more = 0;
        let off = 0;
        for (let i = 0; i < c.n; i++) {
          const o = i * 3;
          const [a, b, d] = [now[o] - hung.x, now[o + 1] - hung.y, now[o + 2] - hung.z];
          const t = e[0] * a + e[4] * b + e[8] * d;
          const u = e[1] * a + e[5] * b + e[9] * d;
          if (u < 0 || u > long + PAST) continue;
          const w = edge[Math.min(BINS - 1, Math.floor((u / long) * BINS))];
          if (t < w[0] - PAST || t > w[1] + PAST) continue;
          const short = e[2] * a + e[6] * b + e[10] * d - s.shift + OFF - backAt(back, clamp(t, w[0], w[1]), Math.min(u, long));
          // (What's a long way out is the other side of a fold, or of him.)
          if (short <= 0 || short > 0.4) continue;
          off = Math.max(off, short);
          if (u > long * TOP) more = Math.max(more, short / u);
        }
        if (off < 1e-3) break;
        // (Off it a little, as it lies; then swung out; and whatever's left, off it again.)
        const upto = n < 1 ? SHIFTS : n > 3 || s.out >= SWINGS[1] ? LIFTED : 0;
        if (upto) s.shift = Math.min(Math.max(upto, s.shift), s.shift + off);
        else s.out = Math.min(SWINGS[1], s.out + Math.atan(more));
      }
      // (Turned in the plate's own axes, and the plate's joint lies as his hips do.)
      this.way(s);
      const p = this.plates[k];
      q1.setFromRotationMatrix(axes);
      z.set(0, 0, s.shift).applyQuaternion(q).applyQuaternion(q1.clone().invert());
      p.position.copy(hung).add(z);
      p.quaternion.copy(q1).premultiply(q).premultiply(q1.invert());
      p.updateMatrix();
      p.matrixWorldNeedsUpdate = true;
    }
  }
  /** Out, then along, then round: into `q`. */
  private way(s: { out: number; side: number; turn: number }) {
    q.setFromAxisAngle(X, s.out);
    q.multiply(q1.setFromAxisAngle(Z, -s.side));
    q.multiply(q1.setFromAxisAngle(Y, -s.turn));
  }
}
