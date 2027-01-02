/* Long hair on a body made whole. It came as one piece with the head, and went about with it like a helmet: this hangs it. Whatever's below
   his ears goes with a few strings (round the back of him, one down a tail of it, one in a beard), each a weight on the end of so much hair:
   it lags, swings and comes to rest the way a pendulum that long does, and it's kept out of whatever he has on. What that is, is felt for
   once, off the clothes themselves (a collar, a pack, a bundle of scrolls), so nobody's needs telling about; and hair that would come up
   through a collar or a helm is laid over the one and in under the other before it's ever hung. */
import * as THREE from 'three';
import type { Cape } from './tails';

/** Everything's reckoned from the head's own joint, as he was made. Above this (about his ears) it's part of his head. */
const ROOT = 0.04;
/** Where the strings are, round from the back of him (degrees), and how much of him each has. */
const AROUND = [-102, -68, -34, 0, 34, 68, 102].map((a) => (a * Math.PI) / 180);
const APART = (34 * Math.PI) / 180;
/** Hair that comes no lower than this has nothing to swing. */
const HANGS = -0.09;
/** What pulls it down; how soon it's still again (1's at once); how much air there is; and the most of a wind he makes for it. */
const FALLS = 13;
const STILL = 0.46;
const AIR = 1.15;
const WIND = 9;
/** How far past how it was cut it's ever bent from one length of it to the next (radians): a tail of hair's no rope. */
const BENDS = 0.42;
/** The most it's going, past how fast he is. */
const WHIPS = 1.9;
/** How near it lies to what he has on, and to his head. */
const OFF = 0.034;
/** ...and to the strings of a cape, which are in the middle of its folds. */
const OVER = 0.055;
/** Slower than this, on a back or a shoulder, it doesn't slide. */
const SLIDES = 0.16;
/** How much each goes with those to either side. */
const EVENS = 0.22;
const STEP = 1 / 60;
const MOST = 4;

// ---------------------------------------------------------------------------------------------------------------
// What he has on

const SIDE = 0.05;
/** How far off it each bit of him is felt, in steps of that. */
const NEAR = 1.7;
const [NX, NY, NZ] = [26, 24, 24];
const [X0, Y0, Z0] = [-0.625, -0.85, -0.6];
const ROUNDS = 36;
const ROWS = 34;
const ROW0 = -0.6;
const ROW = 0.03;
const [AZ, EL] = [32, 16];
/** The middle of his head. */
const MIDDLE = 0.14;

interface Room {
  /** How far off his clothes each place round him is, in steps of SIDE (under nought, inside them). */
  off: Float32Array;
  /** How far out they come at each height, all round; and how near in. */
  out: Float32Array;
  near: Float32Array;
  /** What's on his head: how far out from the middle of it there's room, each way. Null, with nothing on it. */
  hat: Float32Array | null;
  /** A collar as high as his head, that hair goes down inside. */
  high: boolean;
  /** One that's up past where a tail of hair's tied low. */
  tall: boolean;
  arm: number;
  /** A hood or a veil that's down past his neck: nobody'd see what's under it. */
  shut: boolean;
  key: string;
}
const rooms = new Map<string, Room>();
const ARM = /arm|roll|hand|wrist|finger|thumb/;

/** Every corner of it, and the middle of every face and long side, as he was made: where, which way it faces, and the corner it's by. */
function feel(m: THREE.Mesh, to: THREE.Matrix4, f: (x: number, y: number, z: number, nx: number, ny: number, nz: number, i: number) => void) {
  const { position: P, normal: N } = m.geometry.attributes;
  const index = m.geometry.index;
  const turned = new THREE.Matrix3().getNormalMatrix(to);
  const at = new Float32Array(P.count * 3);
  const way = new Float32Array(P.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(to).toArray(at, i * 3);
    v.fromBufferAttribute(N, i).applyMatrix3(turned).normalize().toArray(way, i * 3);
    f(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], v.x, v.y, v.z, i);
  }
  const between = (a: number, b: number, c: number, n: number) => {
    const [x, y, z] = [way[a] + way[b] + (n > 2 ? way[c] : 0), way[a + 1] + way[b + 1] + (n > 2 ? way[c + 1] : 0), way[a + 2] + way[b + 2] + (n > 2 ? way[c + 2] : 0)];
    const l = Math.hypot(x, y, z) || 1;
    f((at[a] + at[b] + (n > 2 ? at[c] : 0)) / n, (at[a + 1] + at[b + 1] + (n > 2 ? at[c + 1] : 0)) / n, (at[a + 2] + at[b + 2] + (n > 2 ? at[c + 2] : 0)) / n, x / l, y / l, z / l, a / 3);
  };
  const side = (a: number, b: number) => a < b && (at[a] - at[b]) ** 2 + (at[a + 1] - at[b + 1]) ** 2 + (at[a + 2] - at[b + 2]) ** 2 > 1.6e-3 && between(a, b, 0, 2);
  const count = index ? index.count : P.count;
  for (let t = 0; t < count; t += 3) {
    const [a, b, c] = index ? [index.getX(t) * 3, index.getX(t + 1) * 3, index.getX(t + 2) * 3] : [t * 3, t * 3 + 3, t * 3 + 6];
    side(a, b);
    side(b, c);
    side(c, a);
    between(a, b, c, 3);
  }
}

const around = (x: number, z: number) => Math.atan2(x, -z);
const turnOf = (x: number, z: number) => (((Math.floor((around(x, z) / (Math.PI * 2) + 0.5) * ROUNDS) % ROUNDS) + ROUNDS) % ROUNDS);
const wayOf = (x: number, up: number, z: number): [number, number, number] => {
  const y = up - MIDDLE;
  const r = Math.hypot(x, y, z) || 1e-6;
  return [(around(x, z) / (Math.PI * 2) + 0.5) * AZ, (Math.asin(y / r) / Math.PI + 0.5) * EL, r];
};

/** What he has on, felt all over. `on`: the clothes; `worn`: what's on his head; `skull`: what they're hung from. */
function roomFor(key: string, skull: THREE.SkinnedMesh, top: number, on: THREE.Mesh[], worn: THREE.Mesh[]): Room {
  const had = rooms.get(key);
  if (had) return had;
  const from = new THREE.Vector3().setFromMatrixPosition(skull.skeleton.boneInverses[top].clone().invert());
  const down = new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z);
  const off = new Float32Array(NX * NY * NZ).fill(9);
  const best = new Float32Array(off.length).fill(9);
  const out = new Float32Array(ROUNDS * ROWS);
  const near = new Float32Array(ROUNDS * ROWS).fill(9);
  const inner = new Float32Array(NY).fill(9);
  let [arms, many] = [0, 0];
  const names = skull.skeleton.bones.map((b) => b.name);
  const bound = (n: string) => new THREE.Vector3().setFromMatrixPosition(skull.skeleton.boneInverses[Math.max(0, names.indexOf(n))].clone().invert()).sub(from);
  const [shoulder, elbow] = [bound('upperarml'), bound('lowerarml')];
  const along = elbow.clone().sub(shoulder);
  const long = along.length() || 1;
  along.multiplyScalar(1 / long);
  const c = new THREE.Vector3();
  for (const m of on) {
    const s = m as THREE.SkinnedMesh;
    if (!s.isSkinnedMesh) continue;
    const [J, W] = [s.geometry.attributes.skinIndex, s.geometry.attributes.skinWeight];
    const own = s.skeleton.bones.map((b) => (b.name === 'head' ? 2 : ARM.test(b.name) ? 1 : 0));
    const kind = Uint8Array.from({ length: J.count }, (_, i) => {
      const held = [0, 0, 0];
      for (let w = 0; w < 4; w++) held[own[J.getComponent(i, w)]] += W.getComponent(i, w);
      return held[1] > 0.5 ? 1 : held[2] > 0.5 ? 2 : 0;
    });
    feel(s, down.clone().multiply(s.bindMatrix), (x, y, z, nx, ny, nz, i) => {
      if (kind[i] === 2 || y < Y0 - 0.1) return;
      if (kind[i] === 1) {
        const t = c.set(x, y, z).sub(shoulder).dot(along) / long;
        if (t > 0.15 && t < 0.8) {
          arms += c.addScaledVector(along, -t * long).length();
          many++;
        }
        return;
      }
      const r = Math.hypot(x, z);
      const faces = (nx * x + nz * z) / (r || 1);
      const row = Math.floor((y - ROW0) / ROW);
      if (row >= 0 && row < ROWS && r < 0.5) {
        const k = turnOf(x, z) * ROWS + row;
        if (faces > -0.2) out[k] = Math.max(out[k], r);
        if (r > 0.13) near[k] = Math.min(near[k], r);
      }
      // (Only what faces out: he's solid, as far as his hair's concerned, and so's the space inside his collar.)
      if (faces < -0.3 && ny < 0.5) return;
      const [gx, gy, gz] = [(x - X0) / SIDE, (y - Y0) / SIDE, (z - Z0) / SIDE];
      if (faces > 0.2 && gy >= 0 && gy < NY && r > 0.06) inner[Math.floor(gy)] = Math.min(inner[Math.floor(gy)], r);
      const [x1, y1, z1] = [Math.min(NX - 1, gx + NEAR), Math.min(NY - 1, gy + NEAR), Math.min(NZ - 1, gz + NEAR)];
      for (let u = Math.max(0, Math.ceil(gx - NEAR)); u <= x1; u++)
        for (let v = Math.max(0, Math.ceil(gy - NEAR)); v <= y1; v++)
          for (let w = Math.max(0, Math.ceil(gz - NEAR)); w <= z1; w++) {
            const [a, b, d] = [u - gx, v - gy, w - gz];
            const k = (u * NY + v) * NZ + w;
            const to = a * a + b * b + d * d;
            // (The nearest of it says which side this is; and by how far, to the flat of it, or every corner'd be a bump.)
            if (to >= best[k]) continue;
            best[k] = to;
            off[k] = a * nx + b * ny + d * nz;
          }
    });
  }
  for (let x = 0; x < NX; x++)
    for (let y = 0; y < NY; y++)
      for (let z = 0; z < NZ; z++) {
        const k = (x * NY + y) * NZ + z;
        if (best[k] < 9) continue;
        off[k] = Math.hypot(X0 + x * SIDE, Z0 + z * SIDE) < inner[y] && inner[y] < 1 ? -2 : 2;
      }
  // (Evened out: a trim or a button's not to be felt through a head of hair.)
  for (let r = 0; r < 2; r++) {
    best.set(off);
    for (let x = 1; x < NX - 1; x++)
      for (let y = 1; y < NY - 1; y++)
        for (let z = 1; z < NZ - 1; z++) {
          const k = (x * NY + y) * NZ + z;
          off[k] = best[k] * 0.4 + 0.1 * (best[k - 1] + best[k + 1] + best[k - NZ] + best[k + NZ] + best[k - NY * NZ] + best[k + NY * NZ]);
        }
  }
  let hat: Float32Array | null = null;
  let shut = false;
  const head = skull.skeleton.bones[top];
  const back = head.matrixWorld.clone().invert();
  const atHead = skull.skeleton.boneInverses[top].clone().invert().premultiply(down);
  for (const m of worn) {
    const s = m as THREE.SkinnedMesh;
    const to = s.isSkinnedMesh ? down.clone().multiply(s.bindMatrix) : atHead.clone().multiply(back).multiply(m.matrixWorld);
    hat ??= new Float32Array(AZ * EL).fill(9);
    const room = hat;
    const mask = /_Mask$/.test(m.name);
    const hood = /_Hood$/.test(m.name);
    feel(m, to, (x, y, z) => {
      // (The strings of a mask go under it, or hang down over it.)
      if (mask && z < 0.02 && y < 0.13) return;
      if (hood && z < -0.08 && y < -0.1) shut = true;
      const [a, e, r] = wayOf(x, y, z);
      if (r < 0.13) return;
      const k = (Math.floor(a) % AZ) * EL + Math.min(EL - 1, Math.floor(e));
      room[k] = Math.min(room[k], r);
    });
  }
  if (hat) {
    // (A rim's an edge to come out from under, and not a step.)
    const was = hat.slice();
    for (let a = 0; a < AZ; a++)
      for (let e = 0; e < EL; e++) {
        if (was[a * EL + e] < 9) continue;
        const by = Math.min(was[((a + 1) % AZ) * EL + e], was[((a + AZ - 1) % AZ) * EL + e], e ? was[a * EL + e - 1] : 9, e < EL - 1 ? was[a * EL + e + 1] : 9);
        if (by < 9) hat[a * EL + e] = by + 0.035;
      }
  }
  // (How high it comes behind him.)
  let tall = -1;
  for (let a = Math.floor(ROUNDS * 0.42); a < ROUNDS * 0.58; a++) for (let y = 0; y < ROWS; y++) if (out[a * ROWS + y] && out[a * ROWS + y] < 0.4) tall = Math.max(tall, ROW0 + y * ROW);
  const room: Room = { off, out, near, hat, high: tall > 0.2, tall: tall > 0.06, arm: many ? Math.min(0.16, (arms / many) * 1.1) : 0.09, shut, key };
  rooms.set(key, room);
  return room;
}

/** How far a place (from his head's joint, as he was made) is off what he has on; and which way's out, in `out`. */
function offAt(room: Room, x: number, y: number, z: number, out: THREE.Vector3): number {
  const [gx, gy, gz] = [(x - X0) / SIDE, (y - Y0) / SIDE, (z - Z0) / SIDE];
  const [i, j, k] = [Math.floor(gx), Math.floor(gy), Math.floor(gz)];
  if (i < 0 || j < 0 || k < 0 || i >= NX - 1 || j >= NY - 1 || k >= NZ - 1) return 1;
  const [u, v, w] = [gx - i, gy - j, gz - k];
  const F = room.off;
  const o = (i * NY + j) * NZ + k;
  const [a000, a001, a010, a011] = [F[o], F[o + 1], F[o + NZ], F[o + NZ + 1]];
  const p = o + NY * NZ;
  const [a100, a101, a110, a111] = [F[p], F[p + 1], F[p + NZ], F[p + NZ + 1]];
  const [b00, b01, b10, b11] = [a000 + (a100 - a000) * u, a001 + (a101 - a001) * u, a010 + (a110 - a010) * u, a011 + (a111 - a011) * u];
  const [c0, c1] = [b00 + (b10 - b00) * v, b01 + (b11 - b01) * v];
  const dx = ((a100 - a000) * (1 - v) + (a110 - a010) * v) * (1 - w) + ((a101 - a001) * (1 - v) + (a111 - a011) * v) * w;
  out.set(dx, (b10 - b00) * (1 - w) + (b11 - b01) * w, c1 - c0);
  const l = out.length();
  if (l > 0.15) out.multiplyScalar(1 / l);
  else out.set(x, 0, z - 0.1).normalize();
  return (c0 + (c1 - c0) * w) * SIDE;
}

// ---------------------------------------------------------------------------------------------------------------
// How it's cut, and how it's laid

interface String_ {
  /** From its root down: where each place on it is, as it was made (from his head's joint). The root's on his head. */
  at: THREE.Vector3[];
  /** How much of it goes with his head when he bows it, and not straight down; and how hard it's held to how it was cut. */
  held: number;
  stiff: number;
  /** How far it turns where it comes off his head (a tail's tied; the rest isn't). */
  root: number;
  /** Which is next to it round him. */
  next: number;
}
interface Cut {
  geometry: THREE.BufferGeometry;
  strings: String_[];
}
const cuts = new Map<string, Cut>();

/** Which lock each corner's in. */
function piecesOf(g: THREE.BufferGeometry): Int32Array {
  const P = g.attributes.position;
  const same = new Map<number, number>();
  const up = Int32Array.from({ length: P.count }, (_, i) => {
    const key = ((Math.round(P.getX(i) * 1e4) + 65536) * 131072 + Math.round(P.getY(i) * 1e4) + 65536) * 131072 + Math.round(P.getZ(i) * 1e4) + 65536;
    const had = same.get(key);
    if (had === undefined) same.set(key, i);
    return had ?? i;
  });
  const root = (i: number) => {
    while (up[i] !== i) i = up[i] = up[up[i]];
    return i;
  };
  const count = g.index ? g.index.count : P.count;
  const corner = (i: number) => (g.index ? g.index.getX(i) : i);
  for (let t = 0; t < count; t += 3)
    for (let e = 1; e < 3; e++) {
      const [a, b] = [root(corner(t)), root(corner(t + e))];
      if (a !== b) up[a] = b;
    }
  return Int32Array.from({ length: P.count }, (_, i) => root(i));
}

/** Is there a veil or a hood down over it there? (Then it's held, and there's nothing to be seen of it.) */
const under = (room: Room, x: number, y: number, z: number) => {
  if (!room.hat) return false;
  const [a, e] = wayOf(x, y, z);
  return room.hat[(Math.floor(a) % AZ) * EL + Math.max(0, Math.floor(e))] < 9;
};

/** Laid over his collar, or down inside it if it's as high as his head; and up inside what's on it. */
function lay(at: Float32Array, room: Room, beard: Uint8Array, long: Uint8Array, inside: (i: number) => boolean) {
  // (What's pushed out at one height is out at the next one down, and a little less above.)
  const needs = new Float32Array(ROUNDS * ROWS);
  for (let a = 0; a < ROUNDS; a++) {
    for (let y = ROWS - 1; y >= 0; y--) {
      const tall = ROW0 + y * ROW > -0.1;
      let r = 0;
      for (const b of [a, (a + 1) % ROUNDS, (a + ROUNDS - 1) % ROUNDS]) if (tall) r = Math.max(r, room.out[b * ROWS + y] < 0.36 ? room.out[b * ROWS + y] : 0);
      needs[a * ROWS + y] = Math.max(r, (y < ROWS - 1 ? needs[a * ROWS + y + 1] : 0) - 0.008);
    }
    for (let y = 1; y < ROWS; y++) needs[a * ROWS + y] = Math.max(needs[a * ROWS + y], needs[a * ROWS + y - 1] - 0.035);
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < at.length / 3; i++) {
    v.fromArray(at, i * 3);
    const [r, turn] = [Math.hypot(v.x, v.z), turnOf(v.x, v.z)];
    const row = Math.min(ROWS - 1, Math.max(0, (v.y - ROW0) / ROW));
    const y = Math.floor(row);
    if (!beard[i] && v.z < 0.1 && r > 0.02) {
      if (room.high || inside(i)) {
        // (Inside it, and out of the way below.)
        let most = 9;
        for (let n = y; n < Math.min(ROWS, y + 2); n++) for (const b of [turn, (turn + 1) % ROUNDS, (turn + ROUNDS - 1) % ROUNDS]) most = Math.min(most, room.near[b * ROWS + n] - (room.high ? 0.025 : 0.05));
        if (v.y < 0) most = Math.min(most, Math.max(0.07, 0.19 + v.y));
        if (r > most) {
          v.x *= most / r;
          v.z *= most / r;
        }
      } else if (long[i] && v.y < 0.3) {
        const f = row - y;
        const need = needs[turn * ROWS + y] * (1 - f) + needs[turn * ROWS + Math.min(ROWS - 1, y + 1)] * f;
        // (And what's at his shoulders hangs before them or behind them, and isn't held off them.)
        const behind = 1 - THREE.MathUtils.smoothstep(Math.abs(around(v.x, v.z)), 1.1, 1.75);
        const want = r + (need + 0.03 + 0.12 * Math.max(0, r - 0.12) - r) * behind;
        // (Only what's out at the back of him, and not the hair that's on his neck.)
        if (need > 0.16 && r < want) {
          v.x *= want / r;
          v.z *= want / r;
        }
      }
    }
    if (room.hat) {
      const [a, e, far] = wayOf(v.x, v.y, v.z);
      const most = room.hat[(Math.floor(a) % AZ) * EL + Math.min(EL - 1, Math.floor(e))];
      if (most < 9) {
        // (Between the middles of the four it's among, so there are no steps in it.)
        let [sum, by] = [0, 0];
        for (const da of [0, 1])
          for (const de of [0, 1]) {
            const [i0, j0] = [Math.floor(a - 0.5) + da, Math.floor(e - 0.5) + de];
            if (j0 < 0 || j0 >= EL) continue;
            const here = room.hat[(((i0 % AZ) + AZ) % AZ) * EL + j0];
            if (here >= 9) continue;
            const k = (1 - Math.abs(a - 0.5 - i0)) * (1 - Math.abs(e - 0.5 - j0)) + 1e-4;
            sum += here * k;
            by += k;
          }
        const to = (by ? sum / by : most) - 0.014;
        if (far > to) v.set((v.x * to) / far, MIDDLE + ((v.y - MIDDLE) * to) / far, (v.z * to) / far);
      }
    }
    v.toArray(at, i * 3);
  }
}

const mean = (of: THREE.Vector3[], k: (v: THREE.Vector3) => number): THREE.Vector3 | null => {
  const sum = new THREE.Vector3();
  let n = 0;
  for (const v of of) {
    const w = k(v);
    if (w <= 0) continue;
    sum.addScaledVector(v, w);
    n += w;
  }
  return n > 0 ? sum.multiplyScalar(1 / n) : null;
};
const lowest = (of: THREE.Vector3[]) => (of.length < 6 ? 0 : of.map((v) => v.y).sort((a, b) => a - b)[Math.floor(of.length * 0.03)]);

/** Laid for what he has on, and its strings found. */
function cutFor(g: THREE.BufferGeometry, style: string, head: THREE.Vector3, room: Room): Cut {
  const key = `${room.key} ${g.uuid}`;
  const had = cuts.get(key);
  if (had) return had;
  const P = g.attributes.position;
  const UV = g.attributes.uv;
  const count = P.count;
  const at = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) at.set([P.getX(i) - head.x, P.getY(i) - head.y, P.getZ(i) - head.z], i * 3);
  const piece = piecesOf(g);
  // (A beard's painted in a corner of its own.)
  const beard = Uint8Array.from({ length: count }, (_, i) => +(UV.getX(i) > 0.75 && UV.getY(i) > 0.75 && at[i * 3 + 2] > 0.02));
  const reach = new Map<number, [number, number, number]>();
  for (let i = 0; i < count; i++) {
    const r = reach.get(piece[i]) ?? [9, 9, -9];
    r[0] = Math.min(r[0], at[i * 3 + 1]);
    r[1] = Math.min(r[1], at[i * 3 + 2]);
    r[2] = Math.max(r[2], at[i * 3 + 2]);
    reach.set(piece[i], r);
  }
  const tied = style === 'tied' || style === 'high';
  const tail = Uint8Array.from({ length: count }, (_, i) => {
    const [low, back, front] = reach.get(piece[i])!;
    return +(tied && low < -0.05 && back < -0.2 && front < -0.05);
  });
  // (Under a hood or a veil it's all put up at the back of his neck, or it'd hang out below; and what's loose at the sides
  // of a tail stops short of his shoulders, or it'd stand out on them like an elbow.)
  const short = (i: number) => !beard[i] && (room.shut || (tied && !tail[i]));
  const ends = room.shut ? 0 : room.tall ? 0.09 : -0.03; // (Inside a tall collar, short enough not to come out through it when he looks up.)
  for (let i = 0; i < count; i++) {
    const y = at[i * 3 + 1];
    if (!short(i) || y > ends) continue;
    const to = (at[i * 3 + 1] = ends - 0.055 * (1 - Math.exp((y - ends) / 0.055)));
    if (!room.shut) continue;
    const by = Math.min(1, Math.max(0.1, 0.17 + to * 1.3) / (Math.hypot(at[i * 3], at[i * 3 + 2]) || 1));
    at[i * 3] *= by;
    at[i * 3 + 2] *= by;
  }
  lay(at, room, beard, Uint8Array.from({ length: count }, (_, i) => +(!short(i) && reach.get(piece[i])![0] < -0.1)), (i) => room.tall && short(i));
  const all = Array.from({ length: count }, (_, i) => new THREE.Vector3().fromArray(at, i * 3));
  const strings: String_[] = [];
  const index = new Uint8Array(count * 4);
  const weight = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) weight[i * 4] = 1;
  // (The bone for each place: the root's goes with his head.)
  const first: number[] = [];
  const bone = (s: number, j: number) => (j ? first[s] + j - 1 : 0);
  let bones = 1;
  const string = (at: THREE.Vector3[], held: number, stiff: number, root: number) => {
    first.push(bones);
    bones += at.length - 1;
    return strings.push({ at, held, stiff, root, next: -1 }) - 1;
  };
  const share = (i: number, s: number, t: number, by: number, slot: number) => {
    const long = strings[s].at.length - 1;
    const u = Math.min(long, Math.max(0, t));
    const j = Math.min(long - 1, Math.floor(u));
    index[i * 4 + slot] = bone(s, j);
    weight[i * 4 + slot] = by * (1 - (u - j));
    index[i * 4 + slot + 1] = bone(s, j + 1);
    weight[i * 4 + slot + 1] = by * (u - j);
  };
  // Round the back of him. (In one that's down a collar, there's none of it to swing.)
  const falls = all.filter((_, i) => !tail[i] && !beard[i]);
  const lows: number[] = [];
  const which = AROUND.map((to) => {
    const mine = falls.filter((v) => v.y < ROOT && Math.abs(around(v.x, v.z) - to) < APART * 0.6);
    const low = lowest(mine);
    lows.push(low);
    if (room.high || low > HANGS || under(room, Math.sin(to) * 0.24, low, -Math.cos(to) * 0.24)) return -1;
    const long = low > -0.2 ? 2 : low > -0.36 ? 3 : 4;
    const places: THREE.Vector3[] = [];
    const by = falls.filter((v) => Math.abs(around(v.x, v.z) - to) < APART * 0.75);
    for (let j = 0; j <= long; j++) {
      const y = ROOT + ((low - ROOT) * j) / long;
      const m = mean(by, (v) => (Math.abs(v.y - y) < 0.05 ? Math.exp(-(((around(v.x, v.z) - to) / (APART * 0.4)) ** 2)) : 0)) ?? places[j - 1]?.clone() ?? new THREE.Vector3(Math.sin(to) * 0.2, y, -Math.cos(to) * 0.2);
      places.push(m.setY(y));
    }
    return string(places, 0.15, 1, 0.85);
  });
  which.forEach((s, n) => {
    if (s >= 0 && which[n + 1] >= 0) strings[s].next = which[n + 1];
  });
  // Down the middle of a tail of it, from where it's tied.
  const tails = all.filter((_, i) => tail[i]);
  const tie = tails.length ? mean(tails, (v) => (v.y > Math.max(...tails.map((x) => x.y)) - 0.02 ? 1 : 0))! : null;
  let [near, far, hung] = [0.05, 0, -1];
  if (tie && !room.high && !room.shut) {
    far = tails.map((v) => v.distanceTo(tie)).sort((a, b) => a - b)[Math.floor(tails.length * 0.95)];
    const places = Array.from({ length: 5 }, (_, j) => mean(tails, (v) => (Math.abs(v.distanceTo(tie) - near - ((far - near) * j) / 4) < 0.035 ? 1 : 0)) ?? tie.clone());
    hung = string(places, 0.1, 1.2, 0.45);
  }
  // And a beard.
  const beards = all.filter((_, i) => beard[i]);
  const bottom = lowest(beards);
  let chin = -1;
  if (bottom < -0.12) {
    const places = Array.from({ length: 3 }, (_, j) => {
      const y = -0.03 + ((bottom + 0.03) * j) / 2;
      return (mean(beards, (v) => (Math.abs(v.y - y) < 0.04 ? 1 : 0)) ?? new THREE.Vector3(0, y, 0.17)).setX(0).setY(y);
    });
    chin = string(places, 0.55, 2.4, 0.3);
  }
  for (let i = 0; i < count; i++) {
    const v = all[i];
    if (beard[i]) {
      if (chin >= 0) share(i, chin, ((-0.03 - v.y) / (-0.03 - bottom)) * 2, 1, 0);
    } else if (tail[i]) {
      if (hung >= 0) share(i, hung, ((v.distanceTo(tie!) - near) / (far - near)) * 4, 1, 0);
    } else if (v.y < ROOT) {
      const u = Math.min(AROUND.length - 1, Math.max(0, (around(v.x, v.z) - AROUND[0]) / APART));
      const n = Math.min(AROUND.length - 2, Math.floor(u));
      const f = u - n;
      const [a, b] = [which[n], which[n + 1]];
      const down = (s: number, k: number) => ((ROOT - v.y) / (ROOT - lows[k])) * (strings[s].at.length - 1);
      if (a >= 0 && b >= 0) {
        share(i, a, down(a, n), 1 - f, 0);
        share(i, b, down(b, n + 1), f, 2);
      } else if (a >= 0) share(i, a, down(a, n), 1, 0);
      else if (b >= 0) share(i, b, down(b, n + 1), 1, 0);
    }
  }
  // (What's the same on everybody's is the one copy of it.)
  const made = new THREE.BufferGeometry();
  made.setIndex(g.index);
  for (const [n, v] of Object.entries(g.attributes)) made.setAttribute(n, v);
  for (let i = 0; i < count; i++) {
    at[i * 3] += head.x;
    at[i * 3 + 1] += head.y;
    at[i * 3 + 2] += head.z;
  }
  made.setAttribute('position', new THREE.BufferAttribute(at, 3));
  if (strings.length) {
    made.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
    made.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  }
  const cut = { geometry: made, strings };
  cuts.set(key, cut);
  return cut;
}

const bands = new Map<string, THREE.BufferGeometry>();
/** A circlet or a wreath drawn in to the hair it's on, all round (it was made to go round any). `to`: into where his head's joint is nought. */
export function banded(ring: THREE.BufferGeometry, ringTo: THREE.Matrix4, hair: THREE.BufferGeometry, hairTo: THREE.Matrix4): THREE.BufferGeometry {
  const key = `${ring.uuid} ${hair.uuid}`;
  const had = bands.get(key);
  if (had) return had;
  const SIDES = 16;
  const sideOf = (x: number, z: number) => (Math.round((around(x, z) / (Math.PI * 2)) * SIDES) + SIDES) % SIDES;
  const v = new THREE.Vector3();
  const [R, H] = [ring.attributes.position, hair.attributes.position];
  const near = Array.from({ length: SIDES }, () => [9, 0]);
  for (let i = 0; i < R.count; i++) {
    v.fromBufferAttribute(R, i).applyMatrix4(ringTo);
    const r = Math.hypot(v.x, v.z);
    const n = near[sideOf(v.x, v.z)];
    if (v.y > 0.12 && v.y < 0.36 && r > 0.15 && r < n[0]) [n[0], n[1]] = [r, v.y];
  }
  const out = new Float32Array(SIDES);
  for (let i = 0; i < H.count; i++) {
    v.fromBufferAttribute(H, i).applyMatrix4(hairTo);
    const k = sideOf(v.x, v.z);
    if (Math.abs(v.y - near[k][1]) < 0.025) out[k] = Math.max(out[k], Math.hypot(v.x, v.z));
  }
  // (Evenly, and alike on both sides: so much all round, so much back or forward, and so much at the sides.)
  const sum = [0, 0, 0];
  const gap = near.map(([r], k) => (r < 1 && out[k] ? r - out[k] - 0.012 : NaN));
  if (gap.filter((g) => g === g).length < SIDES * 0.7) return ring;
  const whole = gap.map((g, k) => {
    for (let d = 0; d < SIDES; d++) for (const o of [k + d, k - d]) if (gap[(o + SIDES) % SIDES] === gap[(o + SIDES) % SIDES]) return gap[(o + SIDES) % SIDES];
    return g;
  });
  whole.forEach((g, k) => [1, 2, 2].forEach((w, n) => (sum[n] += (g * w * Math.cos((n * k * Math.PI * 2) / SIDES)) / SIDES)));
  const made = ring.clone();
  const at = new Float32Array(R.count * 3);
  const back = ringTo.clone().invert();
  for (let i = 0; i < R.count; i++) {
    v.fromBufferAttribute(R, i).applyMatrix4(ringTo);
    const r = Math.hypot(v.x, v.z);
    const a = around(v.x, v.z);
    const by = Math.max(-0.02, Math.min(0.1, sum[0] + sum[1] * Math.cos(a) + sum[2] * Math.cos(2 * a))) * THREE.MathUtils.smoothstep(r, 0.05, 0.15);
    if (r > 0.05) {
      v.x *= (r - by) / r;
      v.z *= (r - by) / r;
    }
    v.applyMatrix4(back).toArray(at, i * 3);
  }
  made.setAttribute('position', new THREE.BufferAttribute(at, 3));
  bands.set(key, made);
  return made;
}

// ---------------------------------------------------------------------------------------------------------------
// Hung

interface Hung {
  p: THREE.Vector3;
  v: THREE.Vector3;
  /** Where it'd be if he stood still: now, and as it was last time. */
  to: THREE.Vector3;
  was: THREE.Vector3;
  rest: THREE.Vector3;
  long: number;
  /** How quick it swings (squared), and how hard it's stopped. */
  quick: number;
  slow: number;
  down: number;
  /** The most it turns from the length of it above (its cosine, and its sine). */
  bends: [number, number];
  bone: THREE.Bone;
  /** How fast it was going of itself. */
  fast: number;
  /** It's on something, or was a moment ago. */
  lies: number;
}
const [a, b, c, n, w] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const [q, turn, stood, upright] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
const [headAt, chestAt, chestBack, headBack, m4] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
/** As it was cut, and so much more. */
const bendsAt = (at: THREE.Vector3[], j: number, root: number): [number, number] => {
  const most = Math.min(2.6, (j ? a.copy(at[j]).sub(at[j - 1]).angleTo(b.copy(at[j + 1]).sub(at[j])) : root) + BENDS);
  return [Math.cos(most), Math.sin(most)];
};
const size = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export class Locks {
  private strings: { root: THREE.Vector3; rest: THREE.Vector3; held: number; next: number; knots: Hung[] }[] = [];
  private arms: { from: THREE.Object3D; to: THREE.Object3D; a: THREE.Vector3; way: THREE.Vector3; long: number }[] = [];
  private fresh = true;
  private time = 0;
  private gust = 0;
  private last = new THREE.Vector3();
  private cape: Cape | null = null;
  private headIn: THREE.Matrix4;
  private chestIn: THREE.Matrix4;

  /** His hair, on his head: hung, if there's enough of it to hang. `style`: how it's cut; `on`, `worn`: what he's in, and what's on his head. */
  static of(key: string, style: string, cut: (style: string) => THREE.BufferGeometry, paint: THREE.Material, body: THREE.Object3D, skull: THREE.SkinnedMesh, top: number, on: THREE.Mesh[], worn: THREE.Mesh[]): { mesh: THREE.Mesh; hung: Locks | null } {
    const head = skull.skeleton.bones[top];
    const headIn = skull.skeleton.boneInverses[top];
    const joint = new THREE.Vector3().setFromMatrixPosition(headIn.clone().invert());
    const room = roomFor(key, skull, top, on, worn);
    // (There's no room in a helm for hair that's tied high: it's let down a little, and comes out under it. And over a tall collar it's taken up.)
    const as = style === 'high' && worn.some((m) => !/_Mask$/.test(m.name)) && !room.tall ? 'tied' : style === 'tied' && room.tall && !room.high ? 'high' : style;
    const { geometry, strings } = cutFor(cut(as), as, joint, room);
    const chest = skull.skeleton.bones.findIndex((o) => o.name === 'chest');
    let hung: Locks | null = null;
    let mesh: THREE.Mesh;
    if (strings.length && chest >= 0) {
      const bones: THREE.Bone[] = [head as THREE.Bone];
      const inverses = [headIn];
      for (const s of strings)
        for (const v of s.at.slice(1)) {
          const o = new THREE.Bone();
          o.matrixAutoUpdate = false;
          head.add(o);
          bones.push(o);
          inverses.push(new THREE.Matrix4().makeTranslation(-v.x - joint.x, -v.y - joint.y, -v.z - joint.z));
        }
      const skinned = new THREE.SkinnedMesh(geometry, paint);
      skinned.boundingSphere = new THREE.Sphere(joint.clone(), 1.2);
      hung = new Locks(body, head, skull.skeleton.bones[chest], headIn, skull.skeleton.boneInverses[chest], joint, room, strings, bones.slice(1));
      mesh = skinned;
      mesh.applyMatrix4(headIn);
      skinned.bind(new THREE.Skeleton(bones, inverses), new THREE.Matrix4());
    } else {
      mesh = new THREE.Mesh(geometry, paint);
      mesh.applyMatrix4(headIn);
    }
    head.add(mesh);
    return { mesh, hung };
  }

  private constructor(
    body: THREE.Object3D,
    private head: THREE.Object3D,
    private chest: THREE.Object3D,
    headIn: THREE.Matrix4,
    chestIn: THREE.Matrix4,
    joint: THREE.Vector3,
    private room: Room,
    strings: String_[],
    bones: THREE.Bone[],
  ) {
    // (From his head's joint, as he was made, to where that is now: the same for his chest.)
    const from = new THREE.Matrix4().makeTranslation(joint.x, joint.y, joint.z);
    this.headIn = headIn.clone().multiply(from);
    this.chestIn = chestIn.clone().multiply(from);
    let k = 0;
    for (const s of strings) {
      let down = 0;
      const knots = s.at.slice(1).map((rest, j) => {
        const long = rest.distanceTo(s.at[j]);
        down += long;
        return { p: new THREE.Vector3(), v: new THREE.Vector3(), to: new THREE.Vector3(), was: new THREE.Vector3(), rest, long, quick: s.stiff, slow: 1, down, bends: bendsAt(s.at, j, s.root), bone: bones[k++], fast: 0, lies: 0 };
      });
      for (const o of knots) {
        // (The top of it's quicker than the end, and no end of a whip: it's got the rest of it to carry, and soon stops.)
        const of = o.down / down;
        o.quick = (FALLS * s.stiff) / (down * (0.4 + 0.6 * of) * 0.8);
        o.slow = 2 * (STILL + 0.45 * (1 - of)) * Math.sqrt(o.quick);
      }
      this.strings.push({ root: new THREE.Vector3(), rest: s.at[0], held: s.held, next: s.next, knots });
    }
    for (const x of ['l', 'r']) {
      const [o, to] = [body.getObjectByName(`upperarm${x}`), body.getObjectByName(`lowerarm${x}`)];
      if (o && to) this.arms.push({ from: o, to, a: new THREE.Vector3(), way: new THREE.Vector3(), long: 1 });
    }
    this.still();
  }

  /** As it was made, and no more to do with it till it's wanted again: he's too far off for it to be seen. */
  still() {
    if (this.fresh && this.time > 0) return;
    for (const s of this.strings) for (const o of s.knots) o.bone.matrix.copy(this.headIn).multiply(m4.makeTranslation(o.rest.x, o.rest.y, o.rest.z));
    this.fresh = true;
    this.time = Math.max(this.time, 1e-6);
  }

  /** `cape`: what he's got hung on his back under it, if he has. */
  update(dt: number, cape: Cape | null = null) {
    this.cape = cape;
    if (dt <= 0 && !this.fresh) return;
    const { head, chest } = this;
    head.updateWorldMatrix(true, false);
    chest.updateWorldMatrix(true, false);
    headAt.multiplyMatrices(head.matrixWorld, this.headIn);
    chestAt.multiplyMatrices(chest.matrixWorld, this.chestIn);
    chestBack.copy(chestAt).invert();
    headBack.copy(headAt).invert();
    headAt.decompose(a, turn, size);
    const k = size.x;
    const moved = a.distanceTo(this.last);
    const fresh = this.fresh || moved > 1.4;
    const going = fresh || dt <= 0 ? 0 : Math.min(WIND, moved / dt);
    this.gust += (going - this.gust) * Math.min(1, dt * 5);
    this.last.copy(a);
    this.fresh = false;
    this.time += dt;
    for (const l of this.arms) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
      l.a.setFromMatrixPosition(l.from.matrixWorld);
      l.way.setFromMatrixPosition(l.to.matrixWorld).sub(l.a);
      l.long = Math.max(1e-4, l.way.length());
      l.way.multiplyScalar(1 / l.long);
    }
    // (His head as it'd be if he held it up: hair hangs from it, and doesn't nod along. Gone right over, there's no telling, and it goes with him.)
    a.copy(UP).applyQuaternion(turn);
    const sure = THREE.MathUtils.smoothstep(a.y, -0.35, 0.35);
    q.setFromUnitVectors(a, UP);
    upright.copy(q).multiply(turn);
    for (const s of this.strings) {
      s.root.copy(s.rest).applyMatrix4(headAt);
      stood.copy(turn).slerp(upright, (1 - s.held) * sure);
      for (const o of s.knots) {
        o.was.copy(o.to);
        o.to.copy(o.rest).sub(s.rest).multiplyScalar(k).applyQuaternion(stood).add(s.root);
        if (fresh) {
          o.was.copy(o.to);
          o.p.copy(o.to);
          o.v.set(0, 0, 0);
        }
      }
    }
    const steps = fresh ? 1 : Math.min(MOST, Math.max(1, Math.ceil(dt / STEP - 0.01)));
    const h = Math.min(dt, STEP * MOST) / steps;
    for (let i = 0; i < steps; i++) this.step(h, 1 - (i + 1) / steps, dt, k);
    for (const s of this.strings) {
      for (let j = 0; j < s.knots.length; j++) {
        const o = s.knots[j];
        const [up, low] = [j ? s.knots[j - 1] : null, s.knots[j + 1]];
        // (Turned as the hair to either side of it is.)
        a.copy(low ? low.rest : o.rest).sub(up ? up.rest : s.rest).applyQuaternion(turn).normalize();
        b.copy(low ? low.p : o.p).sub(up ? up.p : s.root);
        if (b.lengthSq() < 1e-8) b.copy(a);
        q.setFromUnitVectors(a, b.normalize()).multiply(turn);
        o.bone.matrix.compose(o.p, q, size).premultiply(headBack).premultiply(this.headIn);
      }
    }
  }

  private step(h: number, left: number, dt: number, k: number) {
    const { room, strings } = this;
    const per = dt > 0 ? 1 / dt : 0;
    strings.forEach((s, i) => {
      for (let j = 0; j < s.knots.length; j++) {
        const o = s.knots[j];
        if (!(h > 0)) continue;
        c.copy(o.to).sub(o.was);
        // (Where it's pulled to, this far into the frame; and it's never quite still in the wind he makes.)
        w.copy(o.to).addScaledVector(c, -left);
        const wave = Math.sin(this.time * 8.5 - j * 1.1 + i * 0.9) + 0.6 * Math.sin(this.time * 5.1 - j * 0.7 - i * 1.7);
        w.addScaledVector(n.set(1, 0, 0).applyQuaternion(upright), wave * o.down * k * (0.004 + 0.0055 * this.gust));
        w.y += Math.abs(wave) * o.down * k * 0.003 * this.gust;
        a.copy(o.v).addScaledVector(w.sub(o.p), h * o.quick).addScaledVector(c, h * per * o.slow);
        // (The air he's going through, which is standing still.)
        const fast = o.v.length();
        const air = AIR * (fast > WIND ? WIND / fast : 1);
        a.multiplyScalar(1 / (1 + h * (o.slow + air)));
        // (And it's his hair, and not a whip: it's only ever going so much faster or slower than he is.)
        c.multiplyScalar(per);
        a.sub(c);
        const more = a.length();
        if (more > WHIPS) a.multiplyScalar((WHIPS + (more - WHIPS) * 0.2) / more);
        a.add(c);
        o.fast = a.length();
        o.v.copy(o.p);
        o.p.addScaledVector(a, h);
      }
    });
    // (The roots go with his head, which is already where it's going: what's left of the way there is taken off them.)
    for (let r = 0; r < 2; r++) {
      for (const s of strings) {
        if (s.next < 0) continue;
        const by = strings[s.next];
        for (let j = Math.min(s.knots.length, by.knots.length) - 1; j >= 0; j--) {
          const [x, y] = [s.knots[j], by.knots[j]];
          a.copy(x.p).sub(x.to).sub(b.copy(y.p).sub(y.to)).multiplyScalar(EVENS * 0.5);
          x.p.sub(a);
          y.p.add(a);
        }
      }
      for (const s of strings) {
        b.copy(s.root);
        if (left > 0) b.addScaledVector(c.copy(s.knots[0].to).sub(s.knots[0].was), -left);
        // (The way it comes off his head.)
        w.copy(s.knots[0].to).sub(s.root).normalize();
        for (const o of s.knots) {
          a.copy(o.p).sub(b);
          const far = a.length() || 1e-5;
          a.multiplyScalar(1 / far);
          const [straight, across] = o.bends;
          const now = a.dot(w);
          if (now < straight) {
            a.addScaledVector(w, -now);
            if (a.lengthSq() < 1e-6) a.copy(o.to).sub(o.p).addScaledVector(w, -w.dot(c.copy(o.to).sub(o.p)));
            a.normalize().multiplyScalar(across).addScaledVector(w, straight);
          }
          o.p.copy(b).addScaledVector(a, o.long * k);
          w.copy(a);
          this.keepOut(o, room, k);
          b.copy(o.p);
        }
      }
    }
    if (h > 0)
      for (const s of strings)
        for (const o of s.knots) {
          // (`v` has been where it was. What's lying on something, and all but still, is still.)
          if (o.lies && o.v.distanceToSquared(o.p) < (SLIDES * h) ** 2) {
            o.p.copy(o.v);
            o.v.set(0, 0, 0);
          } else o.v.sub(o.p).multiplyScalar(-(o.lies > 5 ? 0.6 : 1) / h);
          // (What's moved out of the way of something isn't thrown by it.)
          const fast = o.v.length();
          const most = o.lies > 5 ? Math.min(22, o.fast) : 22;
          if (fast > most) o.v.multiplyScalar(most / fast);
          if (o.lies) o.lies--;
        }
  }

  /** Out of his clothes, his arms and his head. */
  private keepOut(o: Hung, room: Room, k: number) {
    a.copy(o.p).applyMatrix4(chestBack);
    const off = offAt(room, a.x, a.y, a.z, n);
    // (Let off what it's lying on a bit at a time, and slowed by it: it lies there, and doesn't buzz.)
    if (off < OFF) {
      o.p.copy(a.addScaledVector(n, Math.min((OFF - off) * 0.6, 0.06))).applyMatrix4(chestAt);
      o.lies = 6;
    }
    // (His cape's where it was made only when he's still: as he runs it's up off him, and his hair's on top of it.)
    const over = this.cape?.off(o.p);
    if (over != null && over < OVER * k && over > -0.3) {
      o.p.addScaledVector(this.cape!.back, Math.min((OVER * k - over) * 0.6, 0.06));
      o.lies = 6;
    }
    for (const l of this.arms) {
      a.copy(o.p).sub(l.a);
      const t = a.dot(l.way);
      if (t < 0 || t > l.long) continue;
      a.addScaledVector(l.way, -t);
      const [far, r] = [a.length() || 1e-5, (room.arm + 0.02) * k];
      if (far >= r) continue;
      o.p.addScaledVector(a, ((r - far) * 0.6) / far);
      o.lies = 6;
    }
    a.copy(o.p).applyMatrix4(headBack);
    a.y -= MIDDLE;
    const r = Math.min(0.19, Math.hypot(o.rest.x, o.rest.y - MIDDLE, o.rest.z) - 0.005);
    const far = a.length() || 1e-5;
    if (far < r) {
      a.multiplyScalar(r / far);
      a.y += MIDDLE;
      o.p.copy(a.applyMatrix4(headAt));
    }
  }
}
