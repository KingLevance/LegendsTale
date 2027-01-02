/* The long skirts of a coat on somebody who runs, lunges and spins in it. (For a body made whole: see MADE_WHOLE. What the rest wear
   is tied to their legs, in skirts.ts.) The model comes with a dozen strings round his belt, three lengths to a string, and hung
   from those alone it was a cone with hinges in it: it swung, and never once rippled. So it's strung again here, twice as close
   and twice as often down, as a net: each place on it falls, has the air push on its flat and run down it in waves, folds sooner
   than it stretches, and is hardly told at all how it was cut, but by the belt. And it's always on the outside of whatever leg's
   there: not pushed off it whichever way's shortest, which is how a knee comes through a coat, but out the way that string faces. */
import * as THREE from 'three';
import { Tassets } from './tassets';

const DOWN = 3;
const ROWS = 6;
const STEP = 1 / 60;
const MOST = 3;
const TURNS = 4;
const WEIGHT = 12;
/** How hard the air pushes on the flat of it, and how hard it drags along it. */
const FLAT = 1.5;
const ALONG = 0.35;
/** How soon it's as it was cut again, from the belt to the hem. */
const CUT = [0, 16, 6, 2.6, 1.3, 0.8, 0.6];
/** How far it is on round him from one string to the next, at the least, and how far apart they get, to how they were made: it gathers,
 * and doesn't go back over itself; and it doesn't stretch. */
const GATHERS = 0.45;
/** And how much each goes the way those either side of it do, so a fold's a fold and not a crumple. */
const EVENS = 0.12;
const GIVES = 1.05;
/** The fastest it's ever going, past how fast he is; and the most of a wind he ever makes for it. */
const QUICK = 7;
const WIND = 9;
/** How far off a leg it lies, and off a foot; how much of a thigh there is at the very top, where it's his belt that holds it out; and how far round him it ever lags, at the belt and for each length of it below. */
const OFF = 0.06;
const FOOT = 0.08;
const HIP = 0.75;
const OVER = 0.35;
const OVERFOOT = 0.2;
const LAGS = 0.035;
/** And the most any length of it's ever lifted (the up of the way it lies), while he's the right way up. */
const LIFTS = -0.1;
/** And by a shin or a foot: kicked out, and not turned up over it. */
const KICKS = 0;
/** How far any length of it ever goes back in towards him (of how long it is). A leg gone out from under it, or a landing, had its hem
 * turned over on itself, lining out, and there it stayed. */
const TUCKS = 0.1;
/** Each part of a leg: from one bone to the next, and how thick it is at either end (of a figure of his height). */
const LEGS: [string, string, number, number][] = [
  ['upperlegl', 'lowerlegl', 0.125, 0.1],
  ['upperlegr', 'lowerlegr', 0.125, 0.1],
  ['lowerlegl', 'footl', 0.105, 0.085],
  ['lowerlegr', 'footr', 0.105, 0.085],
  // (A heel kicked up behind him's as much in the way of it as a knee is before.)
  ['footl', 'toesl', 0.085, 0.07],
  ['footr', 'toesr', 0.085, 0.07],
];

interface Knot {
  p: THREE.Vector3;
  was: THREE.Vector3;
  rest: THREE.Vector3;
  long: number;
}
/** How thick each part of a leg is with what he has on it, at either end: greaves, a knee plate, a boot's cuff. Measured, off whoever it is, once. */
const thick = new Map<string, [number, number][]>();
function legsOf(name: string, body: THREE.Object3D): [number, number][] {
  const had = thick.get(name);
  if (had) return had;
  const far = LEGS.map(() => [[] as number[], [] as number[]]);
  const v = new THREE.Vector3();
  body.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    // (His body's been made one with his head by now, and isn't called that any more: looked for by that name, his legs were never
    // measured at all, and his boots were thicker than his coat had been told.)
    if (!m.isSkinnedMesh || !/_(Body|Merged)$/.test(m.name)) return;
    const [P, J, W] = [m.geometry.attributes.position, m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight];
    const which = m.skeleton.bones.map((x) => LEGS.findIndex(([n]) => n === x.name));
    for (let i = 0; i < P.count; i++)
      for (let w = 0; w < 4; w++) {
        if (W.getComponent(i, w) < 0.5) continue;
        const bone = J.getComponent(i, w);
        const l = which[bone];
        const to = l >= 0 ? body.getObjectByName(LEGS[l][1]) : null;
        if (!to) continue;
        v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[bone]);
        const long = to.position.length();
        const u = v.dot(to.position) / (long * long);
        if (u > -0.1 && u < 1.1) far[l][u < 0.5 ? 0 : 1].push(v.addScaledVector(to.position, -u).length());
      }
  });
  // (But for the odd buckle; and no thicker than a leg gets, whatever's hung on it.)
  const made = LEGS.map(([, , r0, r1], l) => [r0, r1].map((r, e) => {
    const all = far[l][e].sort((x, y) => x - y);
    return Math.min(r * 1.9, Math.max(r, (all[Math.floor(all.length * 0.93)] ?? 0) + 0.015));
  }) as [number, number]);
  thick.set(name, made);
  return made;
}
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const n = new THREE.Vector3();
const side = new THREE.Vector3();
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const turn = new THREE.Quaternion();
const q = new THREE.Quaternion();
const on = new THREE.Quaternion();
const from = new THREE.Vector3();

interface Net {
  strings: number;
  /** Every place on it as it was made, from his hips: string by string, belt to hem. */
  rest: Float32Array;
  /** The way each string faces, level. */
  out: Float32Array;
  /** How far to the one above, and to the same place on the next string (none: it's the last before the opening). */
  down: Float32Array;
  beside: Float32Array;
  /** And on round him only, by the way between the two of them (from his hips, level). */
  round: Float32Array;
  along: Float32Array;
  /** How it lay there: across, down and out, nine to a place. */
  lay: Float32Array;
  index: THREE.BufferAttribute;
  weight: THREE.BufferAttribute;
}
const nets = new WeakMap<THREE.BufferGeometry, Net>();

/** Which way it lies at each place: across, down, and out. */
function lie(p: ArrayLike<number>, strings: number, shut: boolean, to: Float32Array) {
  const R = ROWS + 1;
  for (let s = 0; s < strings; s++) {
    const l = s > 0 ? s - 1 : shut ? strings - 1 : 0;
    const r = s < strings - 1 ? s + 1 : shut ? 0 : s;
    for (let j = 0; j < R; j++) {
      const x = (l * R + j) * 3;
      const y = (r * R + j) * 3;
      const u = (s * R + Math.max(0, j - 1)) * 3;
      const v = (s * R + Math.min(ROWS, j + 1)) * 3;
      let ax = p[y] - p[x];
      let ay = p[y + 1] - p[x + 1];
      let az = p[y + 2] - p[x + 2];
      let dx = p[v] - p[u];
      let dy = p[v + 1] - p[u + 1];
      let dz = p[v + 2] - p[u + 2];
      const dl = 1 / Math.max(1e-6, Math.sqrt(dx * dx + dy * dy + dz * dz));
      dx *= dl;
      dy *= dl;
      dz *= dl;
      let nx = dy * az - dz * ay;
      let ny = dz * ax - dx * az;
      let nz = dx * ay - dy * ax;
      const nl = 1 / Math.max(1e-6, Math.sqrt(nx * nx + ny * ny + nz * nz));
      nx *= nl;
      ny *= nl;
      nz *= nl;
      ax = ny * dz - nz * dy;
      ay = nz * dx - nx * dz;
      az = nx * dy - ny * dx;
      const k = (s * R + j) * 9;
      to[k] = ax;
      to[k + 1] = ay;
      to[k + 2] = az;
      to[k + 3] = dx;
      to[k + 4] = dy;
      to[k + 5] = dz;
      to[k + 6] = nx;
      to[k + 7] = ny;
      to[k + 8] = nz;
    }
  }
}

/** The net for a coat, off the strings it came with: and what of it each corner of the coat goes with. */
function netOf(m: THREE.SkinnedMesh, body: THREE.Object3D, shut: boolean, close: number): Net {
  const had = nets.get(m.geometry);
  if (had) return had;
  const was: THREE.Vector3[][] = [];
  for (let i = 0; body.getObjectByName(`tail${i}0`); i++) {
    const line: THREE.Vector3[] = [];
    const v = new THREE.Vector3();
    for (let k = 0; k <= DOWN; k++) line.push(v.add(body.getObjectByName(`tail${i}${k}`)!.position).clone());
    was.push(line);
  }
  const old = was.length;
  // (Each of them in as many equal lengths as there are to be.)
  const even = was.map((line) => {
    const far = line.map((_, k) => line.slice(1, k + 1).reduce((x, v, i) => x + v.distanceTo(line[i]), 0));
    return Array.from({ length: ROWS + 1 }, (_, j) => {
      const d = (far[DOWN] * j) / ROWS;
      const k = Math.min(DOWN - 1, Math.max(0, far.findIndex((x) => x > d + 1e-6) - 1 + (d >= far[DOWN] - 1e-6 ? DOWN + 1 : 0)));
      return line[k].clone().lerp(line[k + 1], (d - far[k]) / Math.max(1e-6, far[k + 1] - far[k]));
    });
  });
  const mid = Array.from({ length: ROWS + 1 }, (_, j) => even.reduce((v, l) => v.add(l[j]), new THREE.Vector3()).multiplyScalar(1 / old));
  const strings = shut ? old * close : (old - 1) * close + 1;
  const R = ROWS + 1;
  const rest = new Float32Array(strings * R * 3);
  for (let s = 0; s < strings; s++) {
    const [i, f] = [Math.floor(s / close), (s % close) / close];
    for (let j = 0; j < R; j++) {
      const [x, y] = [even[i][j], even[(i + 1) % old][j]];
      const v = x.clone().lerp(y, f);
      if (f) {
        // (Round him, and not straight across from one to the next.)
        const far = THREE.MathUtils.lerp(Math.hypot(x.x - mid[j].x, x.z - mid[j].z), Math.hypot(y.x - mid[j].x, y.z - mid[j].z), f);
        const now = Math.max(1e-6, Math.hypot(v.x - mid[j].x, v.z - mid[j].z));
        v.x = mid[j].x + ((v.x - mid[j].x) * far) / now;
        v.z = mid[j].z + ((v.z - mid[j].z) * far) / now;
      }
      v.toArray(rest, (s * R + j) * 3);
    }
  }
  const gap = (x: number, y: number) => Math.hypot(rest[x] - rest[y], rest[x + 1] - rest[y + 1], rest[x + 2] - rest[y + 2]);
  const out = new Float32Array(strings * 2);
  const [down, beside] = [new Float32Array(strings * R), new Float32Array(strings * R)];
  for (let s = 0; s < strings; s++) {
    const o = s * R * 3;
    const l = Math.max(1e-6, Math.hypot(rest[o] - mid[0].x, rest[o + 2] - mid[0].z));
    out[s * 2] = (rest[o] - mid[0].x) / l;
    out[s * 2 + 1] = (rest[o + 2] - mid[0].z) / l;
    for (let j = 0; j < R; j++) {
      if (j) down[s * R + j] = gap((s * R + j) * 3, (s * R + j - 1) * 3);
      if (s + 1 < strings || shut) beside[s * R + j] = gap((s * R + j) * 3, (((s + 1) % strings) * R + j) * 3);
    }
  }
  const [round, along] = [new Float32Array(strings * R), new Float32Array(strings * 2)];
  for (let s = 0; s < strings && (s + 1 < strings || shut); s++) {
    const o = ((s + 1) % strings) * 2;
    const l = Math.max(1e-6, Math.hypot(out[s * 2] + out[o], out[s * 2 + 1] + out[o + 1]));
    const hem = (i: number, e: number) => rest[(i * R + ROWS) * 3 + e];
    const [x, z] = [(out[s * 2 + 1] + out[o + 1]) / l, -(out[s * 2] + out[o]) / l];
    const way = Math.sign((hem(o / 2, 0) - hem(s, 0)) * x + (hem(o / 2, 2) - hem(s, 2)) * z) || 1;
    along[s * 2] = x * way;
    along[s * 2 + 1] = z * way;
    for (let j = 0; j < R; j++) round[s * R + j] = Math.max(0, (rest[((o / 2) * R + j) * 3] - rest[(s * R + j) * 3]) * along[s * 2] + (rest[((o / 2) * R + j) * 3 + 2] - rest[(s * R + j) * 3 + 2]) * along[s * 2 + 1]);
  }
  const lay = new Float32Array(strings * R * 9);
  lie(rest, strings, shut, lay);

  // And the coat on it. (The strings it came with aren't wanted after this: the net's bones go where they were.)
  const { geometry: g, skeleton } = m;
  const [P, J, W] = [g.attributes.position, g.attributes.skinIndex, g.attributes.skinWeight];
  const tail = skeleton.bones.map((x) => /^tail(\d+)[0-3]$/.exec(x.name)).map((x) => (x ? Number(x[1]) : -1));
  const moved: number[] = [];
  let kept = 0;
  tail.forEach((s, i) => (moved[i] = s < 0 ? kept++ : -1));
  const hips = skeleton.bones.findIndex((x) => x.name === 'hips');
  const into = skeleton.boneInverses[hips].clone().multiply(m.bindMatrix);
  const index = new THREE.BufferAttribute(new Uint16Array(P.count * 4), 4);
  const weight = new THREE.BufferAttribute(new Float32Array(P.count * 4), 4);
  const v = new THREE.Vector3();
  const has: [number, number][] = [];
  const add = (bone: number, w: number) => {
    if (w <= 1e-4) return;
    const x = has.find((y) => y[0] === bone);
    if (x) x[1] += w;
    else has.push([bone, w]);
  };
  for (let i = 0; i < P.count; i++) {
    has.length = 0;
    let [held, most, first] = [0, 0, 0];
    for (let w = 0; w < 4; w++) {
      const [bone, k] = [J.getComponent(i, w), W.getComponent(i, w)];
      if (k <= 0) continue;
      if (tail[bone] < 0) add(moved[bone], k);
      else {
        held += k;
        if (k > most) [most, first] = [k, tail[bone]];
      }
    }
    if (held > 0) {
      // Which string it's by, from which it was by before; and how far down, from where it is.
      let s = 0;
      for (let w = 0; w < 4; w++) {
        const t = tail[J.getComponent(i, w)];
        if (t < 0) continue;
        let d = t - first;
        if (shut && d > old / 2) d -= old;
        if (shut && d < -old / 2) d += old;
        s += (d * W.getComponent(i, w)) / held;
      }
      s = (first + s) * close;
      if (shut) s = (s + strings) % strings;
      else s = Math.min(strings - 1, Math.max(0, s));
      const s0 = shut ? Math.floor(s) % strings : Math.min(strings - 2, Math.floor(s));
      const s1 = (s0 + 1) % strings;
      const fs = s - Math.floor(s) + (!shut && Math.floor(s) > s0 ? 1 : 0);
      v.fromBufferAttribute(P, i).applyMatrix4(into);
      const high = (j: number) => rest[(s0 * R + j) * 3 + 1] * (1 - fs) + rest[(s1 * R + j) * 3 + 1] * fs;
      let t = 0;
      while (t < ROWS - 1 && v.y < high(t + 1)) t++;
      const ft = Math.min(1, Math.max(0, (high(t) - v.y) / Math.max(1e-6, high(t) - high(t + 1))));
      for (const [x, j, k] of [[s0, t, (1 - fs) * (1 - ft)], [s1, t, fs * (1 - ft)], [s0, t + 1, (1 - fs) * ft], [s1, t + 1, fs * ft]]) add(j ? kept + x * ROWS + j - 1 : moved[hips], k * held);
      if (has.length > 4) has.sort((x, y) => y[1] - x[1]).length = 4;
    }
    const all = has.reduce((x, y) => x + y[1], 0) || 1;
    has.forEach(([bone, k], w) => {
      index.setComponent(i, w, bone);
      weight.setComponent(i, w, k / all);
    });
  }
  const net: Net = { strings, rest, out, down, beside, round, along, lay, index, weight };
  nets.set(g, net);
  return net;
}

export class Tails {
  private hips: THREE.Object3D;
  private legs: { from: THREE.Object3D; to: THREE.Object3D; r: [number, number]; foot: boolean; thigh: boolean }[] = [];
  /** Where each part of a leg starts, the way it goes, how long it is, and how thick at either end. */
  private limbs: Float64Array;
  /** And for each, for each string: out from it the way that string faces, and across. */
  private ways: Float64Array;
  private net: Net;
  private bones: THREE.Bone[] = [];
  /** What armour's hung over it (most have none). */
  private plates: Tassets | null;
  private p: Float64Array;
  private was: Float64Array;
  private cut: Float64Array;
  private local: Float64Array;
  private lay: Float32Array;
  private hit: Uint8Array;
  private left = 0;
  private time = 0;
  private fresh = true;
  private last = new THREE.Vector3();
  private then = new THREE.Vector3();
  /** `shut`: it goes all the way round (a skirt, or a gown closed at the front), and isn't open there like a coat. */
  static of(name: string, body: THREE.Object3D, shut = false) {
    let coat: THREE.SkinnedMesh | null = null;
    if (body.getObjectByName('tail00')) body.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh && /_(Body|Merged)$/.test(m.name)) coat = m;
    });
    return coat ? new Tails(name, body, coat, shut) : null;
  }
  constructor(
    name: string,
    private body: THREE.Object3D,
    coat: THREE.SkinnedMesh,
    private shut: boolean,
  ) {
    this.hips = body.getObjectByName('hips')!;
    const wide = legsOf(name, body);
    // (Those there are a crowd of have half as many strings.)
    const net = (this.net = netOf(coat, body, shut, /lite/i.test(name) ? 1 : 2));
    const { skeleton } = coat;
    const own = skeleton.bones.findIndex((x) => x.name === 'hips');
    const [bones, inverses]: [THREE.Bone[], THREE.Matrix4[]] = [[], []];
    skeleton.bones.forEach((x, i) => {
      if (/^tail\d+[0-3]$/.test(x.name)) return;
      bones.push(x);
      inverses.push(skeleton.boneInverses[i]);
    });
    for (let s = 0; s < net.strings; s++)
      for (let j = 1; j <= ROWS; j++) {
        const o = new THREE.Bone();
        const i = (s * (ROWS + 1) + j) * 3;
        o.name = 'cloth';
        o.matrixAutoUpdate = false;
        o.matrix.makeTranslation(net.rest[i], net.rest[i + 1], net.rest[i + 2]);
        this.hips.add(o);
        this.bones.push(o);
        bones.push(o);
        inverses.push(new THREE.Matrix4().makeTranslation(-net.rest[i], -net.rest[i + 1], -net.rest[i + 2]).multiply(skeleton.boneInverses[own]));
      }
    const g = new THREE.BufferGeometry();
    const as = coat.geometry;
    g.setIndex(as.index);
    for (const [k, x] of Object.entries(as.attributes)) g.setAttribute(k, x);
    g.setAttribute('skinIndex', net.index);
    g.setAttribute('skinWeight', net.weight);
    for (const x of as.groups) g.addGroup(x.start, x.count, x.materialIndex);
    g.boundingBox = as.boundingBox;
    g.boundingSphere = as.boundingSphere;
    g.userData = as.userData;
    coat.geometry = g;
    coat.bind(new THREE.Skeleton(bones, inverses), coat.bindMatrix);
    this.plates = Tassets.of(this.hips, coat, this.bones);
    // (Whatever else hung on the lines it was made on, like the ends of a stole, goes with the cloth that's nearest. Those lines are about to
    // be taken out of him, and it would stay behind with them, all the way back to wherever he was made.)
    const near = new Map<THREE.Object3D, number>();
    for (let i = 0; body.getObjectByName(`tail${i}0`); i++) {
      a.set(0, 0, 0);
      for (let k = 0; k <= DOWN; k++) {
        const o = body.getObjectByName(`tail${i}${k}`)!;
        a.add(o.position);
        let [best, far] = [0, Infinity];
        for (let s = 0; s < net.strings; s++)
          for (let j = 1; j <= ROWS; j++) {
            const q = (s * (ROWS + 1) + j) * 3;
            const d = (net.rest[q] - a.x) ** 2 + (net.rest[q + 1] - a.y) ** 2 + (net.rest[q + 2] - a.z) ** 2;
            if (d < far) [best, far] = [s * ROWS + j - 1, d];
          }
        near.set(o, best);
      }
    }
    body.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh || m === coat || !m.skeleton.bones.some((x) => near.has(x))) return;
      const { bones: had, boneInverses } = m.skeleton;
      const hip = boneInverses[had.findIndex((x) => x.name === 'hips')];
      if (!hip) return;
      const to = had.map((x) => this.bones[near.get(x) ?? -1]);
      m.bind(new THREE.Skeleton(had.map((x, i) => to[i] ?? x), boneInverses.map((x, i) => {
        if (!to[i]) return x;
        const q = ((n) => (Math.floor(n / ROWS) * (ROWS + 1) + (n % ROWS) + 1) * 3)(near.get(had[i])!);
        return new THREE.Matrix4().makeTranslation(-net.rest[q], -net.rest[q + 1], -net.rest[q + 2]).multiply(hip);
      })), m.bindMatrix);
    });
    for (let i = 0; ; i++) {
      const o = body.getObjectByName(`tail${i}0`);
      if (!o) break;
      o.removeFromParent();
    }
    for (const [i, [f, t]] of LEGS.entries()) {
      const o = body.getObjectByName(f);
      const to = body.getObjectByName(t);
      if (o && to) this.legs.push({ from: o, to, r: wide[i], foot: /^foot/.test(f), thigh: /^upper/.test(f) });
    }
    const all = net.strings * (ROWS + 1);
    this.p = new Float64Array(all * 3);
    this.was = new Float64Array(all * 3);
    this.cut = new Float64Array(all * 3);
    this.local = new Float64Array(all * 3);
    this.lay = new Float32Array(all * 9);
    this.hit = new Uint8Array(all);
    this.limbs = new Float64Array(this.legs.length * 9);
    this.ways = new Float64Array(this.legs.length * net.strings * 6);
  }
  /** Where it would be, if it were as it was cut and he'd got as far as this: and the same of his legs. */
  private stand(m: ArrayLike<number>, x: number, y: number, z: number) {
    const { cut, net: { rest, out, strings }, limbs, ways } = this;
    for (let i = 0; i < cut.length; i += 3) {
      const u = rest[i];
      const v = rest[i + 1];
      const w = rest[i + 2];
      cut[i] = m[0] * u + m[4] * v + m[8] * w + m[12] + x;
      cut[i + 1] = m[1] * u + m[5] * v + m[9] * w + m[13] + y;
      cut[i + 2] = m[2] * u + m[6] * v + m[10] * w + m[14] + z;
    }
    const k = 1 / size.x;
    for (let l = 0; l < this.legs.length; l++) {
      const L = l * 9;
      const leg = this.legs[l];
      a.setFromMatrixPosition(leg.from.matrixWorld);
      b.setFromMatrixPosition(leg.to.matrixWorld).sub(a);
      const long = Math.max(1e-4, b.length());
      b.multiplyScalar(1 / long);
      limbs[L] = a.x + x;
      limbs[L + 1] = a.y + y;
      limbs[L + 2] = a.z + z;
      limbs[L + 3] = b.x;
      limbs[L + 4] = b.y;
      limbs[L + 5] = b.z;
      limbs[L + 6] = long;
      limbs[L + 7] = (leg.r[0] + (leg.foot ? FOOT : OFF)) * size.x;
      limbs[L + 8] = (leg.r[1] + (leg.foot ? FOOT : OFF)) * size.x;
      for (let s = 0; s < strings; s++) {
        // (Out the way this part of it faces, square to the leg; and over the top of a thigh that's up.)
        const ox = out[s * 2] * k;
        const oz = out[s * 2 + 1] * k;
        let nx = m[0] * ox + m[8] * oz;
        let ny = m[1] * ox + m[9] * oz + (leg.foot ? OVERFOOT : OVER);
        let nz = m[2] * ox + m[10] * oz;
        const d = nx * b.x + ny * b.y + nz * b.z;
        nx -= d * b.x;
        ny -= d * b.y;
        nz -= d * b.z;
        const w = (l * strings + s) * 6;
        // (A thigh that's going straight away from it isn't in its way.)
        const flat = nx * nx + ny * ny + nz * nz;
        if (flat < 0.3 && ox * k * k * (m[0] * b.x + m[1] * b.y + m[2] * b.z) + oz * k * k * (m[8] * b.x + m[9] * b.y + m[10] * b.z) < 0) {
          ways[w] = 9;
          continue;
        }
        const f = 1 / Math.max(1e-6, Math.sqrt(flat));
        nx *= f;
        ny *= f;
        nz *= f;
        ways[w] = nx;
        ways[w + 1] = ny;
        ways[w + 2] = nz;
        ways[w + 3] = b.y * nz - b.z * ny;
        ways[w + 4] = b.z * nx - b.x * nz;
        ways[w + 5] = b.x * ny - b.y * nx;
      }
    }
  }
  /** Kept to its own side of him: it can lie against him, and not go through him; and lag as he turns, and not wind itself round him. */
  private keep(m: ArrayLike<number>, x: number, y: number, z: number) {
    const { p, net: { strings, out, rest } } = this;
    const k = 1 / size.x;
    const R = ROWS + 1;
    for (let s = 0; s < strings; s++) {
      const ox = out[s * 2] * k;
      const oz = out[s * 2 + 1] * k;
      const nx = m[0] * ox + m[8] * oz;
      const ny = m[1] * ox + m[9] * oz;
      const nz = m[2] * ox + m[10] * oz;
      const tx = m[0] * oz - m[8] * ox;
      const ty = m[1] * oz - m[9] * ox;
      const tz = m[2] * oz - m[10] * ox;
      for (let j = 1; j < R; j++) {
        const i = (s * R + j) * 3;
        const vx = p[i] - m[12] - x;
        const vy = p[i + 1] - m[13] - y;
        const vz = p[i + 2] - m[14] - z;
        const near = 0.06 * size.x - (vx * nx + vy * ny + vz * nz);
        const by = vx * tx + vy * ty + vz * tz - (rest[i] * out[s * 2 + 1] - rest[i + 2] * out[s * 2]) * size.x;
        const most = LAGS * (1 + j) * size.x;
        const over = by > most ? by - most : by < -most ? by + most : 0;
        const d = near > 0 ? near : 0;
        if (!d && !over) continue;
        p[i] += nx * d - tx * over;
        p[i + 1] += ny * d - ty * over;
        p[i + 2] += nz * d - tz * over;
      }
    }
  }
  /** Kept outside his legs, all of it. */
  private clear(floor: number) {
    const { p, limbs, ways, hit, net: { strings }, legs } = this;
    const R = ROWS + 1;
    for (let s = 0; s < strings; s++)
      for (let j = 1; j < R; j++) {
        const i = (s * R + j) * 3;
        for (let l = 0; l < legs.length; l++) {
          const L = l * 9;
          const long = limbs[L + 6];
          let x = p[i] - limbs[L];
          let y = p[i + 1] - limbs[L + 1];
          let z = p[i + 2] - limbs[L + 2];
          const t = (x * limbs[L + 3] + y * limbs[L + 4] + z * limbs[L + 5]) / long;
          if (t < -0.15 || t > 1.15) continue;
          const u = t < 0 ? 0 : t > 1 ? 1 : t;
          let r = limbs[L + 7] + (limbs[L + 8] - limbs[L + 7]) * u;
          if (legs[l].thigh && u < 0.35) r *= HIP + ((1 - HIP) * u) / 0.35;
          x -= u * long * limbs[L + 3];
          y -= u * long * limbs[L + 4];
          z -= u * long * limbs[L + 5];
          const w = (l * strings + s) * 6;
          if (ways[w] === 9) continue;
          const wide = x * ways[w + 3] + y * ways[w + 4] + z * ways[w + 5];
          if (wide >= r || wide <= -r) continue;
          const short = Math.sqrt(r * r - wide * wide) - (x * ways[w] + y * ways[w + 1] + z * ways[w + 2]);
          if (short <= 0) continue;
          p[i] += ways[w] * short;
          p[i + 1] += ways[w + 1] * short;
          p[i + 2] += ways[w + 2] * short;
          // (Laid over a thigh that's up, it comes down to that from his belt: it isn't stood on end beside it.)
          if (legs[l].thigh && ways[w + 1] > 0.3) {
            const top = Math.max(p[s * R * 3 + 1], limbs[L + 1] + u * long * limbs[L + 4] + r * 0.7);
            if (p[i + 1] > top) p[i + 1] = top;
          }
          if (legs[l].thigh) hit[s * R + j] = 2;
          else if (!hit[s * R + j]) hit[s * R + j] = 1;
        }
        if (p[i + 1] < floor) p[i + 1] = floor;
      }
  }
  update(dt: number) {
    const { hips, p, was, cut, local, lay, hit, net: { strings, out, down, beside, round, along, lay: laid }, shut } = this;
    const R = ROWS + 1;
    hips.updateWorldMatrix(true, false);
    hips.matrixWorld.decompose(at, turn, size);
    const m = hips.matrixWorld.elements;
    const k = size.x;
    const upright = m[5] > 0.5 * k;
    // (Thrown over on his back, or face down, in towards him's down: it lies on him, and there's nothing to keep it off.)
    const stands = Math.min(1, Math.max(0, (m[5] / k - 0.5) / 0.3));
    for (const l of this.legs) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
    }
    const floor = this.body.getWorldPosition(c).y + 0.03;
    if (this.fresh) {
      this.stand(m, 0, 0, 0);
      p.set(cut);
      was.set(cut);
      this.last.copy(at);
      this.then.copy(at);
      this.fresh = false;
    }
    // (Put somewhere else altogether: it comes with him.)
    if (at.distanceTo(this.last) > 1.2) {
      c.copy(at).sub(this.last);
      for (let i = 0; i < p.length; i += 3) {
        p[i] += c.x;
        p[i + 1] += c.y;
        p[i + 2] += c.z;
        was[i] += c.x;
        was[i + 1] += c.y;
        was[i + 2] += c.z;
      }
      this.then.add(c);
    }
    this.last.copy(at);
    this.left = Math.min(this.left + dt, STEP * MOST);
    const steps = Math.floor(this.left / STEP + 1e-6);
    this.left = Math.max(0, this.left - steps * STEP);
    // (He's as far on at each of them as he'd have got: not all the way at the first, and stood still for the rest.)
    const fx = (at.x - this.then.x) / Math.max(1, steps);
    const fy = (at.y - this.then.y) / Math.max(1, steps);
    const fz = (at.z - this.then.z) / Math.max(1, steps);
    for (let n = 1; n <= steps; n++) {
      this.time += STEP;
      const behind = n - steps;
      this.stand(m, fx * behind, fy * behind, fz * behind);
      const hx = fx / STEP;
      const hy = fy / STEP;
      const hz = fz / STEP;
      const going = Math.sqrt(hx * hx + hy * hy + hz * hz);
      // (Past a good run it's as if some of the air went with him.)
      const carried = going > WIND ? 1 - WIND / going : 0;
      const gust = Math.min(WIND, going);
      const T = this.time;
      lie(p, strings, shut, lay);
      for (let s = 0; s < strings; s++)
        for (let j = 1; j < R; j++) {
          const o = s * R + j;
          const i = o * 3;
          const f = o * 9 + 6;
          const nx = lay[f];
          const ny = lay[f + 1];
          const nz = lay[f + 2];
          let vx = (p[i] - was[i]) / STEP;
          let vy = (p[i + 1] - was[i + 1]) / STEP;
          let vz = (p[i + 2] - was[i + 2]) / STEP;
          const rx = vx - hx * carried;
          const ry = vy - hy * carried;
          const rz = vz - hz * carried;
          const u = j / ROWS;
          // What runs down it: long waves, and short ones that are never the same from one string to the next but one.
          const wave = (Math.sin(T * 7.5 - j * 0.9 + s * 0.52) + 0.8 * Math.sin(T * 11.7 - j * 1.25 - s * 1.35) + 0.5 * Math.sin(T * 4.1 + s * 2.2)) * u * (0.5 + gust * 1.5);
          const push = wave - FLAT * (rx * nx + ry * ny + rz * nz);
          vx += (push * nx - ALONG * rx) * STEP;
          vy += (push * ny - ALONG * ry - WEIGHT) * STEP;
          vz += (push * nz - ALONG * rz) * STEP;
          const qx = vx - hx;
          const qy = vy - hy;
          const qz = vz - hz;
          const fast = Math.sqrt(qx * qx + qy * qy + qz * qz);
          if (fast > QUICK) {
            const d = QUICK / fast;
            vx = hx + qx * d;
            vy = hy + qy * d;
            vz = hz + qz * d;
          }
          was[i] = p[i];
          was[i + 1] = p[i + 1];
          was[i + 2] = p[i + 2];
          const back = CUT[j] * STEP;
          p[i] += vx * STEP;
          p[i + 1] += vy * STEP;
          p[i + 2] += vz * STEP;
          p[i] += (cut[i] - p[i]) * back;
          p[i + 1] += (cut[i + 1] - p[i + 1]) * back;
          p[i + 2] += (cut[i + 2] - p[i + 2]) * back;
          hit[o] = 0;
        }
      for (let s = 0; s < strings; s++) {
        const i = s * R * 3;
        for (let e = 0; e < 3; e++) was[i + e] = p[i + e] = cut[i + e];
      }
      for (let r = 0; r < TURNS; r++) {
        for (let s = 0; s < strings; s++) {
          const next = s + 1 < strings ? s + 1 : shut ? 0 : -1;
          const ax = along[s * 2] / k;
          const az = along[s * 2 + 1] / k;
          const tx = m[0] * ax + m[8] * az;
          const ty = m[1] * ax + m[9] * az;
          const tz = m[2] * ax + m[10] * az;
          for (let j = 1; j < R; j++) {
            const i = (s * R + j) * 3;
            if (next >= 0) {
              const o = (next * R + j) * 3;
              const x = p[o] - p[i];
              const y = p[o + 1] - p[i + 1];
              const z = p[o + 2] - p[i + 2];
              const far = Math.max(1e-5, Math.sqrt(x * x + y * y + z * z));
              const want = beside[s * R + j] * k;
              const short = round[s * R + j] * k * GATHERS - (x * tx + y * ty + z * tz);
              if (short > 0) {
                const d = short * 0.5;
                p[i] -= tx * d;
                p[i + 1] -= ty * d;
                p[i + 2] -= tz * d;
                p[o] += tx * d;
                p[o + 1] += ty * d;
                p[o + 2] += tz * d;
              }
              const ex = (p[o] - cut[o] - p[i] + cut[i]) * (0.5 * EVENS);
              const ey = (p[o + 1] - cut[o + 1] - p[i + 1] + cut[i + 1]) * (0.5 * EVENS);
              const ez = (p[o + 2] - cut[o + 2] - p[i + 2] + cut[i + 2]) * (0.5 * EVENS);
              p[i] += ex;
              p[i + 1] += ey;
              p[i + 2] += ez;
              p[o] -= ex;
              p[o + 1] -= ey;
              p[o + 2] -= ez;
              const off = far > want * GIVES ? far - want * GIVES : 0;
              if (off) {
                const d = (off / far) * 0.5;
                p[i] += x * d;
                p[i + 1] += y * d;
                p[i + 2] += z * d;
                p[o] -= x * d;
                p[o + 1] -= y * d;
                p[o + 2] -= z * d;
              }
            }
            // (Cloth doesn't crease at every seam: each place is a bit nearer the middle of those above and below it.)
            if (j < ROWS) {
              p[i] += ((p[i - 3] + p[i + 3]) * 0.5 - p[i]) * 0.1;
              p[i + 1] += ((p[i - 2] + p[i + 4]) * 0.5 - p[i + 1]) * 0.1;
              p[i + 2] += ((p[i - 1] + p[i + 5]) * 0.5 - p[i + 2]) * 0.1;
            }
          }
        }
        this.keep(m, fx * behind, fy * behind, fz * behind);
        this.clear(floor);
        // (No longer than it is.)
        for (let s = 0; s < strings; s++)
          for (let j = 1; j < R; j++) {
            const i = (s * R + j) * 3;
            let x = p[i] - p[i - 3];
            let z = p[i + 2] - p[i - 1];
            let y = p[i + 1] - p[i - 2];
            // (Nor turned back in over itself.)
            const ox = (m[0] * out[s * 2] + m[8] * out[s * 2 + 1]) / k;
            const oy = (m[1] * out[s * 2] + m[9] * out[s * 2 + 1]) / k;
            const oz = (m[2] * out[s * 2] + m[10] * out[s * 2 + 1]) / k;
            const back = (-TUCKS * down[s * R + j] * k - (x * ox + y * oy + z * oz)) * stands;
            if (back > 0) {
              x += ox * back;
              y += oy * back;
              z += oz * back;
            }
            // (Up over a thigh as far as it's pushed, and no further for having been flung.)
            if (upright && hit[s * R + j] < 2 && y > 0) {
              const most = (hit[s * R + j] ? KICKS : LIFTS) * Math.sqrt(x * x + z * z);
              if (y > most) y = most;
            }
            const d = (down[s * R + j] * k) / Math.max(1e-5, Math.sqrt(x * x + y * y + z * z));
            p[i] = p[i - 3] + x * d;
            p[i + 1] = p[i - 2] + y * d;
            p[i + 2] = p[i - 1] + z * d;
          }
      }
      this.clear(floor);
      // (Shoved by a leg, it isn't thrown by it.)
      for (let o = 0; o < hit.length; o++) if (hit[o]) for (let e = o * 3; e < o * 3 + 3; e++) was[e] += (p[e] - was[e] - (e % 3 === 0 ? fx : e % 3 === 1 ? fy : fz)) * 0.5;
    }
    if (steps) this.then.copy(at);
    // And the coat's bones, where it is from his hips. (Between one step and the next, it's gone as far as he has.)
    const gx = at.x - this.then.x - m[12];
    const gy = at.y - this.then.y - m[13];
    const gz = at.z - this.then.z - m[14];
    const d = 1 / (k * k);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] + gx;
      const y = p[i + 1] + gy;
      const z = p[i + 2] + gz;
      local[i] = (m[0] * x + m[1] * y + m[2] * z) * d;
      local[i + 1] = (m[4] * x + m[5] * y + m[6] * z) * d;
      local[i + 2] = (m[8] * x + m[9] * y + m[10] * z) * d;
    }
    lie(local, strings, shut, lay);
    for (let s = 0, o = 0; s < strings; s++)
      for (let j = 1; j < R; j++, o++) {
        const i = (s * R + j) * 3;
        const f = (s * R + j) * 9;
        const e = this.bones[o].matrix.elements;
        for (let x = 0; x < 3; x++) {
          const a0 = laid[f + x];
          const d0 = laid[f + 3 + x];
          const n0 = laid[f + 6 + x];
          e[x * 4] = lay[f] * a0 + lay[f + 3] * d0 + lay[f + 6] * n0;
          e[x * 4 + 1] = lay[f + 1] * a0 + lay[f + 4] * d0 + lay[f + 7] * n0;
          e[x * 4 + 2] = lay[f + 2] * a0 + lay[f + 5] * d0 + lay[f + 8] * n0;
        }
        e[12] = local[i];
        e[13] = local[i + 1];
        e[14] = local[i + 2];
        this.bones[o].matrixWorldNeedsUpdate = true;
      }
    this.plates?.update(dt);
  }
}
const turnBy = new THREE.Quaternion();
const o1 = new THREE.Vector3();
const o2 = new THREE.Vector3();

// ---------------------------------------------------------------------------------------------------------------------
// A cape. It was made with its top half fast to his back and its bottom half to his coat, and so it was a board with a hinge in it.
// Here it has strings of its own, from his shoulders all the way down, and nothing holds it but those and what's behind it.

const WIDE = 5;
const LONG = 6;
/** How soon it's hanging as it was cut again, at the top and at the hem: hardly at all. */
const HANGS = [9, 3.2, 1.5, 0.9, 0.6, 0.45];
/** What it lies against: his back, and his legs with a coat over them. From one bone to the next, how thick, and how far back of them. */
const BACKS: [string, string, number, number][] = [
  ['chest', 'hips', 0.2, 0.2],
  ['upperlegl', 'lowerlegl', 0.2, 0.18],
  ['upperlegr', 'lowerlegr', 0.2, 0.18],
  ['lowerlegl', 'footl', 0.17, 0.13],
  ['lowerlegr', 'footr', 0.17, 0.13],
];
/** As far as it turns from one length to the next (radians). */
const BENDS = 0.6;
/** How near level each length of it is ever lifted, from the collar down (the up of the way it lies). */
const HIGH = [-0.45, -0.28, -0.14, -0.04, 0.04, 0.1];
/** How far forward of him it's ever swung, and how far out to a side: he can whip right round under it, but it's on his back. */
const ROUND = 0.1;
const OUT = 0.5;
interface Cut {
  /** Each string's places, as it was made (the model's own measure). */
  at: THREE.Vector3[][];
  index: THREE.BufferAttribute;
  weight: THREE.BufferAttribute;
}
const capes = new Map<string, Cut | null>();
/** Where the strings of it run, and which of them each part of it goes with. */
function cutOf(key: string, m: THREE.SkinnedMesh): Cut | null {
  const had = capes.get(key);
  if (had !== undefined) return had;
  const P = m.geometry.attributes.position;
  const [J, W] = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight];
  const names = m.skeleton.bones.map((x) => x.name);
  const stood = (n: string) => new THREE.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[names.indexOf(n)].clone().invert());
  const [hips, chest] = [stood('hips'), stood('chest')];
  const neck = names.includes('neck') ? stood('neck') : chest.clone().setY(chest.y + 0.3);
  const at = Array.from({ length: P.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix));
  // (What's behind him, and isn't on an arm.)
  const arms = names.map((n) => /arm|roll|hand|wrist|clav/.test(n));
  const ours = at.map((v, i) => {
    let held = 0;
    for (let w = 0; w < 4; w++) if (arms[J.getComponent(i, w)]) held += W.getComponent(i, w);
    return v.z < chest.z - 0.02 && held < 0.3;
  });
  const behind = at.filter((_, i) => ours[i]);
  const low = behind.reduce((y, v) => Math.min(y, v.y), Infinity);
  // (One that's no longer than his back's a collar, and goes where his shoulders go.)
  if (!(low < hips.y - 0.12)) {
    capes.set(key, null);
    return null;
  }
  const top = chest.y + (neck.y - chest.y) * 0.55;
  const tall = top - low;
  const band = (y: number) => {
    const near = behind.filter((v) => Math.abs(v.y - y) < tall * 0.09);
    const wide = near.reduce((x, v) => Math.max(x, Math.abs(v.x)), 0.05);
    return { near, wide };
  };
  const rows = Array.from({ length: LONG + 1 }, (_, j) => band(top - (tall * j) / LONG));
  for (let j = 1; j <= LONG; j++) if (rows[j].near.length < 3) rows[j] = rows[j - 1];
  const across = (y: number) => {
    const t = Math.min(LONG, Math.max(0, ((top - y) / tall) * LONG));
    const j = Math.min(LONG - 1, Math.floor(t));
    return rows[j].wide + (rows[j + 1].wide - rows[j].wide) * (t - j);
  };
  const strings = Array.from({ length: WIDE }, (_, s) =>
    rows.map(({ near, wide }, j) => {
      const x = ((s / (WIDE - 1)) * 2 - 1) * wide * 0.92;
      const [sum, z] = near.reduce(([n0, z0], v) => {
        const k = Math.exp(-(((v.x - x) / (wide * 0.3)) ** 2));
        return [n0 + k, z0 + v.z * k];
      }, [1e-6, 0]);
      return new THREE.Vector3(x, top - (tall * j) / LONG, z / sum);
    }),
  );
  const index = new THREE.BufferAttribute(new Uint16Array(P.count * 4), 4);
  const weight = new THREE.BufferAttribute(new Float32Array(P.count * 4), 4);
  const first = names.length;
  at.forEach((v, i) => {
    if (!ours[i] || v.y > top) {
      for (let w = 0; w < 4; w++) {
        index.setComponent(i, w, J.getComponent(i, w));
        weight.setComponent(i, w, W.getComponent(i, w));
      }
      return;
    }
    const s = Math.min(WIDE - 1, Math.max(0, ((v.x / across(v.y) + 1) / 2) * (WIDE - 1)));
    const t = Math.min(LONG - 1, Math.max(0, ((top - v.y) / tall) * LONG - 0.5));
    const [s0, t0] = [Math.min(WIDE - 2, Math.floor(s)), Math.min(LONG - 2, Math.floor(t))];
    const [fs, ft] = [s - s0, t - t0];
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], w) => {
      index.setComponent(i, w, first + (s0 + x) * LONG + t0 + y);
      weight.setComponent(i, w, (x ? fs : 1 - fs) * (y ? ft : 1 - ft));
    });
  });
  const cut = { at: strings, index, weight };
  capes.set(key, cut);
  return cut;
}

export class Cape {
  private strings: { bones: THREE.Bone[]; ways: THREE.Vector3[]; knots: Knot[] }[] = [];
  private beside: number[][] = [];
  private backs: { from: THREE.Object3D; to: THREE.Object3D; r: [number, number]; a: THREE.Vector3; way: THREE.Vector3; long: number }[] = [];
  private left = 0;
  private fresh = true;
  private time = 0;
  private last = new THREE.Vector3();
  /** Hung on his back, if there's enough of it to hang. */
  static of(name: string, body: THREE.Object3D): Cape | null {
    let cape: Cape | null = null;
    body.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (cape || !m.isSkinnedMesh || !/_Shawl$/.test(m.name) || !m.visible) return;
      const chest = body.getObjectByName('chest');
      const cut = chest && cutOf(name, m);
      if (chest && cut) cape = new Cape(body, m, chest, cut);
    });
    return cape;
  }
  constructor(
    private body: THREE.Object3D,
    mesh: THREE.SkinnedMesh,
    private chest: THREE.Object3D,
    cut: Cut,
  ) {
    const { skeleton } = mesh;
    const inChest = skeleton.boneInverses[skeleton.bones.indexOf(chest as THREE.Bone)];
    const [bones, inverses] = [[...skeleton.bones], [...skeleton.boneInverses]];
    for (const line of cut.at) {
      const own = line.map((v) => v.clone().applyMatrix4(inChest));
      const made: THREE.Bone[] = [];
      for (let j = 0; j < LONG; j++) {
        const o = new THREE.Bone();
        o.position.copy(own[j]);
        if (j) o.position.sub(own[j - 1]);
        (made[j - 1] ?? chest).add(o);
        made.push(o);
        bones.push(o);
        inverses.push(new THREE.Matrix4().makeTranslation(-own[j].x, -own[j].y, -own[j].z).multiply(inChest));
      }
      this.strings.push({
        bones: made,
        ways: own.slice(1).map((v, j) => v.clone().sub(own[j]).normalize()),
        knots: own.map((v, j) => ({ p: new THREE.Vector3(), was: new THREE.Vector3(), rest: v, long: j ? v.distanceTo(own[j - 1]) : 0 })),
      });
    }
    for (let s = 0; s + 1 < WIDE; s++) this.beside.push(this.strings[s].knots.map((x, j) => x.rest.distanceTo(this.strings[s + 1].knots[j].rest)));
    const was = mesh.geometry;
    const g = new THREE.BufferGeometry();
    g.setIndex(was.index);
    for (const [n, v] of Object.entries(was.attributes)) g.setAttribute(n, v);
    g.setAttribute('skinIndex', cut.index);
    g.setAttribute('skinWeight', cut.weight);
    for (const x of was.groups) g.addGroup(x.start, x.count, x.materialIndex);
    g.boundingBox = was.boundingBox;
    g.boundingSphere = was.boundingSphere;
    mesh.geometry = g;
    mesh.bind(new THREE.Skeleton(bones, inverses), mesh.bindMatrix);
    for (const [f, t, r0, r1] of BACKS) {
      const [o, to] = [body.getObjectByName(f), body.getObjectByName(t)];
      if (o && to) this.backs.push({ from: o, to, r: [r0, r1], a: new THREE.Vector3(), way: new THREE.Vector3(), long: 1 });
    }
  }
  update(dt: number) {
    const { chest } = this;
    chest.updateWorldMatrix(true, false);
    chest.matrixWorld.decompose(at, turn, size);
    const k = size.x;
    this.time += dt;
    for (const l of this.backs) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
      l.a.setFromMatrixPosition(l.from.matrixWorld);
      l.way.setFromMatrixPosition(l.to.matrixWorld).sub(l.a);
      l.long = Math.max(1e-4, l.way.length());
      l.way.multiplyScalar(1 / l.long);
    }
    if (!this.fresh && at.distanceTo(this.last) > 1.2) {
      c.copy(at).sub(this.last);
      for (const s of this.strings) for (const o of s.knots) {
        o.p.add(c);
        o.was.add(c);
      }
    }
    const floor = this.body.getWorldPosition(c).y + 0.04;
    if (this.fresh) {
      for (const s of this.strings) for (const o of s.knots) o.was.copy(o.p.copy(o.rest).applyMatrix4(chest.matrixWorld));
      this.fresh = false;
      this.last.copy(at);
    }
    // (How fast he's going, for how much the air makes of it.)
    const going = dt > 0 ? Math.min(12, c.copy(at).sub(this.last).length() / dt) : 0;
    this.gust += (going - this.gust) * Math.min(1, dt * 6);
    this.last.copy(at);
    // Straight back from him, level.
    // (And as he bends over, that's more and more the way his waist is from his shoulders.)
    o1.set(0, 0, -1).applyQuaternion(turn);
    o1.addScaledVector(o2.set(0, -1, 0).applyQuaternion(turn), Math.max(0, o1.y) * 1.5).setY(0);
    if (o1.lengthSq() < 0.05) o1.set(0, 1, 0).applyQuaternion(turn).setY(0).multiplyScalar(-1);
    o1.normalize();
    this.back.copy(o1);
    this.left = Math.min(this.left + dt, STEP * MOST);
    while (this.left >= STEP) {
      this.left -= STEP;
      const slow = Math.exp(-1.7 * STEP);
      this.strings.forEach((s, i) => {
        for (let j = 1; j <= LONG; j++) {
          const o = s.knots[j];
          b.copy(o.p).sub(o.was).multiplyScalar(slow);
          const fast = b.length() / STEP;
          if (fast > 11) b.multiplyScalar(11 / fast);
          o.was.copy(o.p);
          o.p.add(b);
          // (It's let down through the air, and not dropped; and what goes by him runs down it in waves.)
          const wave = Math.sin(this.time * 9 - j * 1.05 + i * 0.7) + 0.5 * Math.sin(this.time * 5.3 - j * 0.6 - i * 1.3);
          o.p.y -= 15 * STEP * STEP;
          o.p.addScaledVector(o1, (wave * (0.25 + this.gust * 0.55) * (j / LONG)) * STEP * STEP);
          c.copy(o.rest).applyMatrix4(chest.matrixWorld);
          o.p.addScaledVector(c.sub(o.p), 1 - Math.exp(-HANGS[j - 1] * STEP));
        }
      });
      for (let r = 0; r < TURNS; r++) this.settle(k, floor);
    }
    for (const s of this.strings) {
      s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(chest.matrixWorld);
      on.copy(turn);
      from.copy(s.knots[0].p);
      for (let j = 0; j < LONG; j++) {
        a.copy(s.ways[j]).applyQuaternion(on);
        b.copy(s.knots[j + 1].p).sub(from);
        if (b.lengthSq() < 1e-8) b.copy(a);
        b.normalize();
        q.setFromUnitVectors(a, b);
        turnBy.copy(on).invert();
        on.premultiply(q);
        s.bones[j].quaternion.copy(turnBy.multiply(on));
        from.addScaledVector(b, s.knots[j + 1].long * k);
      }
    }
  }
  private gust = 0;
  /** Straight back from him, as it was last. */
  readonly back = new THREE.Vector3(0, 0, -1);
  /** How far back a place is from the outside of it (under nought, it's the wrong side of it); or null, where there's none of it. For what
      hangs down over it: see locks.ts. */
  off(p: THREE.Vector3): number | null {
    const { x, z } = this.back;
    const at = p.x * z - p.z * x;
    let [side0, deep0] = [0, 0];
    for (let i = 0; i < WIDE; i++) {
      // (Where each string is at that height.)
      const { knots } = this.strings[i];
      if (p.y > knots[0].p.y) return null;
      let j = 1;
      while (j <= LONG && knots[j].p.y > p.y) j++;
      const [up, low] = [knots[j - 1].p, knots[Math.min(j, LONG)].p];
      const t = j > LONG ? 0 : (up.y - p.y) / Math.max(1e-4, up.y - low.y);
      const [cx, cz] = [up.x + (low.x - up.x) * t, up.z + (low.z - up.z) * t];
      const [side, deep] = [cx * z - cz * x, cx * x + cz * z];
      if (i && (side0 - at) * (side - at) <= 0) {
        const u = Math.abs(side - side0) < 1e-5 ? 0 : (at - side0) / (side - side0);
        return p.x * x + p.z * z - (deep0 + (deep - deep0) * u);
      }
      [side0, deep0] = [side, deep];
    }
    return null;
  }
  private settle(k: number, floor: number) {
    for (const s of this.strings) s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(this.chest.matrixWorld);
    for (let i = 0; i + 1 < WIDE; i++)
      for (let j = 1; j <= LONG; j++) {
        const [x, y] = [this.strings[i].knots[j].p, this.strings[i + 1].knots[j].p];
        c.copy(y).sub(x);
        const [far, want] = [Math.max(1e-5, c.length()), this.beside[i][j] * k];
        const off = far > want * 1.08 ? far - want * 1.08 : far < want * 0.72 ? far - want * 0.72 : 0;
        if (off) {
          c.multiplyScalar((off / far) * 0.5);
          x.add(c);
          y.sub(c);
        }
      }
    for (const s of this.strings) {
      for (let j = 1; j <= LONG; j++) {
        const o = s.knots[j];
        // (Cloth doesn't crease at every seam: each place is a bit nearer the middle of those either side of it.)
        // (And the sharper it's folded, the harder it is to fold it.)
        if (j < LONG) {
          const [x, y] = [s.knots[j - 1].p, s.knots[j + 1].p];
          const fold = 0.5 - (0.5 * b.copy(o.p).sub(x).dot(side.copy(y).sub(o.p))) / Math.max(1e-6, b.length() * side.length());
          o.p.addScaledVector(c.copy(x).add(y).multiplyScalar(0.5).sub(o.p), 0.14 + 0.5 * fold);
        }
        for (const l of this.backs) {
          a.copy(o.p).sub(l.a);
          const t = a.dot(l.way) / l.long;
          if (t < -0.2 || t > 1.05) continue;
          const u = Math.min(1, Math.max(0, t));
          const r = (l.r[0] + (l.r[1] - l.r[0]) * u) * k;
          a.addScaledVector(l.way, -u * l.long);
          n.copy(o1).addScaledVector(l.way, -o1.dot(l.way)).normalize();
          side.crossVectors(l.way, n);
          const wide = a.dot(side);
          if (Math.abs(wide) >= r) continue;
          const short = Math.sqrt(r * r - wide * wide) - a.dot(n);
          if (short > 0 && short < r * 2.2) o.p.addScaledVector(n, Math.min(short * 0.7, r * 0.3));
        }
        if (o.p.y < floor) o.p.y = floor;
      }
      // (As long as it is; and bent no further at any one place than cloth that heavy bends.)
      b.copy(s.ways[0]).applyQuaternion(turn);
      const hung = b.y + 0.15;
      for (let j = 1; j <= LONG; j++) {
        const [x, o] = [s.knots[j - 1].p, s.knots[j]];
        c.copy(o.p).sub(x).normalize();
        const bend = b.angleTo(c);
        const most = j === 1 ? 1 : BENDS;
        if (bend > most) {
          // (Straight back on itself, it goes round the way he's turned from.)
          if (bend > 3) c.addScaledVector(o1, 0.1).normalize();
          c.addScaledVector(b, -b.dot(c)).normalize().multiplyScalar(Math.sin(most)).addScaledVector(b, Math.cos(most));
        }
        // (And it's only ever so much air that gets under it: it doesn't go up over his head, unless he's gone over himself.)
        const high = Math.max(HIGH[j - 1], hung);
        if (c.y > high && c.y < 0.999) {
          const flat = Math.sqrt((1 - high * high) / (1 - c.y * c.y));
          c.set(c.x * flat, high, c.z * flat);
        }
        // (Nor does it come round in front of him, or stand out to one side, however fast he's turned: it drops there instead.)
        if (hung < 0.3) {
          side.set(o1.z, 0, -o1.x);
          const [front, by] = [-c.dot(o1) - ROUND, c.dot(side)];
          const over = Math.abs(by) - OUT;
          if (front > 0) c.addScaledVector(o1, front);
          if (over > 0) c.addScaledVector(side, -Math.sign(by) * over);
          if (front > 0 || over > 0) {
            c.y -= 0.6 * (Math.max(0, front) + Math.max(0, over));
            c.normalize();
          }
        }
        o.p.copy(x).addScaledVector(c, o.long * k);
        b.copy(c);
      }
    }
  }
}
