/* The shape of them. As the figures were made they're toys: a leg's one thickness all the way down (and a little more at the boot than
   at the thigh), an arm's a pipe, and a trunk's a bell, narrowest at the chest. Short, that's charming. Drawn out to the height they are
   now, and narrowed evenly as they're drawn out (see rig.ts), it was sticks with a box on top.

   So once they're at their height they're given an outline: how far out from the bone the skin is, by how far along it and which way
   round. A thigh that's fuller than the knee, a calf behind the shin, a chest and a waist, a shoulder. Not a bone's moved, nor what any
   corner's tied to, nor how high any of it is: only how far out. What's on him goes out with him (the strap over his coat, and his coat
   over his shirt), all by the one rule, so what was outside of what still is.

   Never on the inside of a leg: there's to be daylight between them. */
import * as THREE from 'three';
import { flat } from './quick';

/** So far along, and so many times as far out from the middle as it was made: on the outside of him, in front, behind, and on the inside
    (of a leg; the under side of an arm). */
type Row = [at: number, out: number, ahead: number, behind: number, within: number];
interface Outline {
  /** From the hip (0) to the knee (1) to the ankle (2). */
  leg: Row[];
  /** From inside of the shoulder, through it (0), to the elbow (1) to the wrist (2). */
  arm: Row[];
  /** From the hips (0) to the middle of the chest (1) to the neck (2). */
  trunk: Row[];
}

/** As slight as anybody is, and as strong; everybody's somewhere between (see `BRAWN` in characters.ts). */
const SLIGHT: Outline = {
  leg: [
    [0, 1.04, 1, 1.04, 0.98],
    [0.25, 1.2, 1.1, 1.18, 0.96],
    [0.5, 1.25, 1.08, 1.22, 0.96],
    [0.72, 1.12, 1.04, 1.14, 0.95],
    [0.95, 0.9, 0.87, 0.95, 0.88],
    [1.08, 0.9, 0.84, 1.02, 0.88],
    [1.32, 1.06, 0.88, 1.44, 0.97],
    [1.6, 0.86, 0.8, 1.12, 0.86],
    [1.85, 0.74, 0.76, 0.82, 0.78],
    [2.05, 0.88, 0.92, 0.9, 0.9],
  ],
  arm: [
    [-0.35, 1, 1, 1, 1],
    [0, 1.15, 1.07, 1.03, 1],
    [0.25, 1.22, 1.13, 1.07, 0.98],
    [0.5, 1.1, 1.12, 1.04, 0.94],
    [0.95, 0.78, 0.82, 0.8, 0.8],
    [1.3, 1, 1.02, 0.96, 0.96],
    [1.7, 0.8, 0.82, 0.8, 0.82],
    [2, 0.8, 0.82, 0.82, 0.82],
  ],
  trunk: [
    [-0.7, 1.1, 1.12, 1.1, 1],
    [-0.3, 0.92, 1.02, 0.93, 1],
    [0, 0.9, 0.98, 0.95, 1],
    [0.15, 0.84, 0.88, 0.94, 1],
    [0.33, 0.75, 0.82, 0.88, 1],
    [0.5, 0.74, 0.84, 0.87, 1],
    [0.7, 0.82, 0.9, 0.93, 1],
    [0.92, 0.97, 0.95, 1, 1],
    [1.1, 1.1, 0.97, 1.01, 1],
    [1.35, 1.15, 1.02, 1.02, 1],
    [1.6, 1.08, 1, 1, 1],
    [1.85, 1, 1, 1, 1],
  ],
};
const STRONG: Outline = {
  leg: [
    [0, 1.08, 1.12, 1.16, 0.99],
    [0.25, 1.38, 1.46, 1.54, 0.97],
    [0.5, 1.54, 1.46, 1.64, 0.97],
    [0.72, 1.36, 1.26, 1.4, 0.96],
    [0.95, 1.1, 1.04, 1.1, 0.92],
    [1.08, 1.1, 1, 1.18, 0.92],
    [1.32, 1.32, 1.06, 1.74, 1],
    [1.6, 1.08, 0.96, 1.36, 0.92],
    [1.85, 0.88, 0.88, 0.96, 0.87],
    [2.05, 0.93, 0.95, 0.95, 0.94],
  ],
  arm: [
    [-0.35, 1.04, 1.02, 1.02, 1],
    [0, 1.26, 1.18, 1.12, 1],
    [0.25, 1.42, 1.32, 1.2, 1.02],
    [0.5, 1.32, 1.34, 1.18, 1],
    [0.95, 0.94, 1, 0.96, 0.94],
    [1.3, 1.22, 1.24, 1.14, 1.06],
    [1.7, 0.96, 0.98, 0.96, 0.94],
    [2, 0.88, 0.9, 0.9, 0.9],
  ],
  trunk: [
    [-0.7, 1.3, 1.2, 1.16, 1],
    [-0.3, 1.2, 1.1, 1.06, 1],
    [0, 1, 1, 1, 1],
    [0.15, 0.88, 0.91, 0.95, 1],
    [0.33, 0.82, 0.87, 0.92, 1],
    [0.5, 0.85, 0.93, 0.95, 1],
    [0.7, 0.96, 1.05, 1.01, 1],
    [0.92, 1.13, 1.17, 1.07, 1],
    [1.1, 1.28, 1.19, 1.1, 1],
    [1.35, 1.32, 1.12, 1.08, 1],
    [1.6, 1.18, 1.05, 1.04, 1],
    [1.85, 1, 1, 1, 1],
  ],
};

/** An arm in armour: there's no elbow to be seen in that, only what's between the guard on his shoulder and his glove. */
const ARMOURED: Row[] = [
  [-0.35, 1.03, 1.02, 1.02, 1],
  [0, 1.2, 1.14, 1.1, 1],
  [0.25, 1.3, 1.24, 1.16, 1.02],
  [0.5, 1.2, 1.2, 1.12, 1],
  [0.95, 1.06, 1.08, 1.06, 1.02],
  [1.3, 1.08, 1.08, 1.06, 1.02],
  [1.7, 1, 1, 1, 1],
  [2, 0.95, 0.95, 0.95, 0.95],
];
/** ...and that was a thin tube between a wide guard and a wide glove: filled out by this, from under the one to under the other. All of it
    for whatever's as thin as the tube is, and less the further out a thing is already, so it stays inside of them both. (Legs.) */
const FILL = { by: 0.032, tube: 0.13, gone: 0.195 };

/** An outline as it's asked for: so many places from its first row to its last, four numbers to each. */
const PLACES = 48;
interface Told {
  from: number;
  to: number;
  by: Float32Array;
}
function told(a: Row[], b: Row[], k: number): Told {
  const rows = a.map((r, i) => r.map((x, c) => x + (b[i][c] - x) * k));
  const [from, to] = [rows[0][0], rows[rows.length - 1][0]];
  const by = new Float32Array((PLACES + 1) * 4);
  let i = 0;
  for (let p = 0; p <= PLACES; p++) {
    const at = from + ((to - from) * p) / PLACES;
    while (i < rows.length - 2 && at > rows[i + 1][0]) i++;
    const [q, r, s, t] = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]];
    const wide = s[0] - r[0];
    const u = (at - r[0]) / wide;
    // (A curve through the rows, and no corner at any of them.)
    for (let c = 1; c < 5; c++) {
      const [m, n] = [((s[c] - q[c]) / (s[0] - q[0])) * wide, ((t[c] - r[c]) / (t[0] - r[0])) * wide];
      const [u2, u3] = [u * u, u * u * u];
      by[p * 4 + c - 1] = (2 * u3 - 3 * u2 + 1) * r[c] + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * s[c] + (u3 - u2) * n;
    }
  }
  return { from, to, by };
}

/** How far out (in legs) there's any more of it to be let out: a pack on his back goes back by as much as his back does, and is
    no bigger; the plate on a shoulder by as much as the shoulder. */
const DEEP = { leg: 0.17, arm: 0.1, trunk: 0.34 };

const smooth = (x: number, from: number, to: number) => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const LEG = /^(upper|lower)leg([lr])$/;
const ARM = /^(upper|lower)arm([lr])$/;
const TRUNK = /^(hips|spine|chest|skirt|hem|capelow)/;
/** Nothing of these is cut any finer: whatever's his head's, or on it; and things he has about him, that are the shape they are. */
const WHOLE = /Head|Hat$|Helmet|Hood$|Crown|Eyes|Jaw|Skull|Glasses|Goggles|Mask|Hair|pack$|Pouch|Quiver|Cape|Cloak|Water|Pelt|Ghillie/i;

/** Two corners of an edge facing this far from each other (a share of its length, how far out the middle of it ought to be), and it's cut in
    two and its middle brought out to where it's round; and no further out than this, on a limb and on his trunk (legs). (A coat has buttons on
    it, and laces, and a buckle: brought out any more than that, it swallows them.) */
const FLAT = 0.0045;
const MOST = 0.022;
const MOST_TRUNK = 0.009;
/** As far out from the middle of an arm as this (legs), it's armour: that's as round as it was made to be, and stays in its rim. */
const PLATE = 0.2;
/** ...or the two ends are to be let out, and the middle of it drawn in, or the other way about, by this much: a coat of six long triangles
    has nothing to make a waist of, and whatever's sewn to the middle of one went in without it. */
const BENT = 0.005;

/** A figure (as `rebuild` has left it, and its joints eased) given an outline: `brawn`, how strong a one (0..1). `round`: and its edges
    rounded, where there's enough of a corner to be seen. `armoured`: his arms are in it. How many times as thick a thigh is for it, all round. */
export function shapely(scene: THREE.Object3D, brawn: number, round = true, armoured = false): number {
  scene.updateMatrixWorld(true);
  const outline = { leg: told(SLIGHT.leg, STRONG.leg, brawn), arm: armoured ? told(ARMOURED, ARMOURED, 0) : told(SLIGHT.arm, STRONG.arm, brawn), trunk: told(SLIGHT.trunk, STRONG.trunk, brawn) };
  const done = new Set<THREE.BufferGeometry>();
  const capes: THREE.Mesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh && CAPE.test(o.name)) capes.push(o as THREE.Mesh);
  });
  scene.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || mesh.geometry.index || done.has(mesh.geometry)) return;
    done.add(mesh.geometry);
    const field = fieldOf(mesh, outline, armoured);
    if (!field) return;
    for (const cape of capes.splice(0)) over(cape, mesh, field);
    // (Twice, for the sake of a leg that's drawn in one long piece from the hip to the knee: what's near enough after the first go is let be.)
    finer(mesh, field, round);
    letOut(mesh, field, finer(mesh, field, false));
  });
  const { by, from, to } = outline.leg;
  const p = Math.round(((THIGH - from) / (to - from)) * PLACES) * 4;
  return (by[p] + by[p + 1] + by[p + 2]) / 3;
}
const CAPE = /_(Cape|Cloak)$/;
const CLEAR = 0.02;
/** His cape's no part of him, and lies on his shoulders: each place on it's let out as what's under it is (and never in), and from there
    down it hangs as it did. (Before any of him's moved: what's under it is found as he was made.) */
function over(cape: THREE.Mesh, body: THREE.SkinnedMesh, field: Field) {
  const { position, normal, skinIndex, skinWeight } = body.geometry.attributes;
  const [p, q, si, sw] = [flat(position, 3), flat(normal, 3), flat(skinIndex, 4), flat(skinWeight, 4)];
  const [v, w] = [new THREE.Vector3(), new THREE.Vector3()];
  // Him, from the waist up: where each corner is, which way it faces, and how much of it's each of theirs.
  const his: number[] = [];
  for (let i = 0; i < position.count; i++) {
    v.fromArray(p, i * 3).applyMatrix4(body.bindMatrix);
    if (field.high(v.y) <= 0) continue;
    const share = [0, 0, 0, 0, 0, 0];
    for (let c = i * 4; c < i * 4 + 4; c++) share[field.whose[si[c]]] += sw[c];
    w.fromArray(q, i * 3).transformDirection(body.bindMatrix);
    if (share[0] < 0.5) his.push(v.x, v.y, v.z, share[3], share[4], share[5], w.x, w.y, w.z);
  }
  const g = (cape.geometry = cape.geometry.clone());
  const at = new THREE.BufferAttribute(Float32Array.from(flat(g.attributes.position, 3)), 3);
  const back = cape.matrixWorld.clone().invert();
  const d = new Float64Array(3);
  const near = (0.04 * field.long) ** 2;
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i).applyMatrix4(cape.matrixWorld);
    const high = field.high(v.y);
    if (high <= 0) continue;
    // (The nearer, the more it's told by: the one nearest of all alone, and the edge of a strap had steps in it.)
    const theirs = [0, 0, 0, 0, 0, 0];
    let all = 0;
    for (let k = 0; k < his.length; k += 9) {
      const r2 = (his[k] - v.x) ** 2 + (his[k + 1] - v.y) ** 2 + (his[k + 2] - v.z) ** 2;
      const by = 1 / (r2 + near) ** 3;
      all += by;
      for (let c = 0; c < 6; c++) theirs[c] += by * his[k + 3 + c];
    }
    if (!all) continue;
    d.fill(0);
    for (let c = 0; c < 3; c++) field.move(3 + c, (high * theirs[c]) / all, v.x, v.y, v.z, d);
    const out = field.middle;
    w.set(d[0] * (v.x - out[0]) > 0 ? d[0] : 0, Math.max(0, d[1]), d[2] * (v.z - out[1]) > 0 ? d[2] : 0);
    // (And a hair off him besides, for where he's been rounded.)
    const off = (CLEAR * field.long * high) / (Math.hypot(theirs[3], theirs[4], theirs[5]) || 1);
    w.x += theirs[3] * off;
    w.y += theirs[4] * off;
    w.z += theirs[5] * off;
    at.setXYZ(i, ...w.add(v).applyMatrix4(back).toArray());
  }
  g.setAttribute('position', at);
  g.computeBoundingSphere();
}
/** Where a thigh's at its thickest. */
const THIGH = 0.35;

interface Field {
  long: number;
  /** Which each bone is: 1 and 2 his legs, 3 and 4 his arms, 5 his trunk. (Nought: it's let be.) */
  whose: Uint8Array;
  /** Which way the other leg is from each of those, side to side (nought, for what isn't one). */
  other: number[];
  /** How far a place is moved, for so much of it being each of theirs. (`d`, three numbers, added to.) */
  move(whose: number, share: number, x: number, y: number, z: number, d: Float64Array): void;
  /** Whether it's a plate on his shoulder (so far out from the arm, it's no sleeve). */
  plate(whose: number, y: number, z: number): boolean;
  /** Whether anything that high lies on his shoulders (1), or hangs from them (0). */
  high(y: number): number;
  /** The middle of him, side to side and front to back. */
  middle: [number, number];
}
function fieldOf(mesh: THREE.SkinnedMesh, of: { leg: Told; arm: Told; trunk: Told }, armoured: boolean): Field | null {
  const { bones, boneInverses } = mesh.skeleton;
  const m = new THREE.Matrix4();
  const place = (n: string) => {
    const i = bones.findIndex((b) => b.name === n);
    return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(m.copy(boneInverses[i]).invert()).toArray();
  };
  const legs = ['l', 'r'].map((s) => ['upperleg', 'lowerleg', 'foot'].map((n) => place(n + s)));
  const arms = ['l', 'r'].map((s) => ['upperarm', 'lowerarm', 'wrist'].map((n) => place(n + s)));
  const [hips, chest, head] = ['hips', 'chest', 'head'].map(place);
  if (!hips || !chest || !head || [...legs, ...arms].some((l) => l.some((p) => !p))) return null;
  const limbs = [...legs, ...arms] as number[][][];
  const long = Math.hypot(...limbs[0][0].map((x, i) => x - limbs[0][1][i])) + Math.hypot(...limbs[0][1].map((x, i) => x - limbs[0][2][i]));
  const mid = (limbs[0][0][0] + limbs[1][0][0]) / 2;
  const low = (limbs[0][0][1] + limbs[1][0][1]) / 2;
  const whose = Uint8Array.from(bones, ({ name }) => {
    const limb = LEG.exec(name) ?? ARM.exec(name);
    return limb ? (limb[2] === 'l' ? 1 : 2) + (ARM.test(name) ? 2 : 0) : TRUNK.test(name) ? 5 : 0;
  });
  const s4 = [0, 0, 0, 0];
  const read = (t: Told, at: number) => {
    const p = Math.min(PLACES, Math.max(0, ((at - t.from) / (t.to - t.from)) * PLACES));
    const i = Math.min(PLACES - 1, Math.floor(p));
    const k = p - i;
    for (let c = 0; c < 4; c++) s4[c] = t.by[i * 4 + c] * (1 - k) + t.by[i * 4 + 4 + c] * k;
  };
  /** Out from the middle by (`a`, `b`): how many times as far that's to be, by which way it is (each way's in by how much of it is that way). */
  const times = (a: number, b: number, deep: number) => {
    const r2 = a * a + b * b;
    if (r2 < 1e-12) return 0;
    const s = (s4[a > 0 ? 0 : 3] * a * a + s4[b > 0 ? 1 : 2] * b * b) / r2 - 1;
    const r = Math.sqrt(r2);
    return r > deep ? (s * deep) / r : s;
  };
  const move: Field['move'] = (who, share, x, y, z, d) => {
    if (who === 5) {
      read(of.trunk, y < chest[1] ? (y - low) / (chest[1] - low) : 1 + (y - chest[1]) / (head[1] - chest[1]));
      // (The one side of him as the other.)
      s4[3] = s4[0];
      const k = times(x - mid, z - hips[2], DEEP.trunk * long) * share;
      d[0] += (x - mid) * k;
      d[2] += (z - hips[2]) * k;
      return;
    }
    const [A, B, C] = limbs[who - 1];
    // How far along it is: whichever side of the middle joint it's on, by that bone.
    const arm = who > 2;
    const axis = arm ? 0 : 1;
    const past = (arm ? x : y) - B[axis];
    const upper = past * (A[axis] - B[axis]) > 0;
    const [P, Q] = upper ? [A, B] : [B, C];
    const u = ((arm ? x : y) - P[axis]) / (Q[axis] - P[axis]);
    read(arm ? of.arm : of.leg, upper ? u : 1 + u);
    const k = Math.min(1, Math.max(0, u));
    const cz = P[2] + (Q[2] - P[2]) * k;
    const c = P[1 - axis] + (Q[1 - axis] - P[1 - axis]) * k;
    const side = arm ? 1 : A[0] > mid ? 1 : -1;
    const off = (arm ? y : x) - c;
    const by = times(off * side, z - cz, (arm ? DEEP.arm : DEEP.leg) * long) * share;
    // (Toward the other leg there's only what the inside of it is told: the front of a thigh, let out, brought its corner in with it.)
    const r = Math.hypot(off, z - cz);
    const over = !arm && off * side < 0 ? (s4[3] - 1) * Math.min(1, (DEEP.leg * long) / r) * share : by;
    d[1 - axis] += off * Math.min(by, over);
    d[2] += (z - cz) * by;
    if (!arm || !armoured || r < 1e-6) return;
    const at = upper ? u : 1 + u;
    const far = r / long;
    const fill = FILL.by * smooth(at, 0.3, 0.75) * (1 - smooth(at, 1.5, 1.9)) * (far < FILL.tube ? far / FILL.tube : Math.max(0, 1 - (far - FILL.tube) / (FILL.gone - FILL.tube)));
    d[1 - axis] += (off / far) * fill * share;
    d[2] += ((z - cz) / far) * fill * share;
  };
  const high: Field['high'] = (y) => smooth((y - low) / (chest[1] - low), 0.55, 0.95);
  const plate: Field['plate'] = (who, y, z) => (who === 3 || who === 4) && Math.hypot(y - limbs[who - 1][0][1], z - limbs[who - 1][0][2]) > PLATE * long;
  return { long, whose, high, plate, middle: [mid, hips[2]], other: [0, ...legs.map((l) => (l[0]![0] > mid ? -1 : 1)), 0, 0, 0], move };
}

/** Every corner let out by as much as it's told, and which way the surface faces there turned to match. `like`: for each of them, the first
    there is that's the same one (the models give every triangle corners of its own), or -1 if it's nobody's to move. */
function letOut(mesh: THREE.SkinnedMesh, field: Field, like: Int32Array) {
  const g = mesh.geometry;
  const { position, normal, skinIndex, skinWeight } = g.attributes;
  const n = position.count;
  const [p, q, si, sw] = [flat(position, 3), flat(normal, 3), flat(skinIndex, 4), flat(skinWeight, 4)];
  const to = mesh.bindMatrix.elements;
  const from = new THREE.Matrix4().copy(mesh.bindMatrix).invert().elements;
  const turn = new THREE.Matrix3().getNormalMatrix(mesh.bindMatrix).elements;
  const back = new THREE.Matrix3().getNormalMatrix(new THREE.Matrix4().fromArray(from)).elements;
  const share = new Float64Array(6);
  const [d, da, db] = [0, 1, 2].map(() => new Float64Array(3));
  const step = field.long * 0.004;
  const sum = (x: number, y: number, z: number, out: Float64Array) => {
    out[0] = out[1] = out[2] = 0;
    for (let w = 1; w < 6; w++) if (share[w] > 1e-4) field.move(w, share[w], x, y, z, out);
  };
  for (let i = 0; i < n; i++) {
    const a = i * 3;
    const b = like[i] * 3;
    if (b < 0) continue;
    if (b < a) {
      p[a] = p[b];
      p[a + 1] = p[b + 1];
      p[a + 2] = p[b + 2];
      q[a] = q[b];
      q[a + 1] = q[b + 1];
      q[a + 2] = q[b + 2];
      continue;
    }
    share.fill(0);
    for (let c = i * 4; c < i * 4 + 4; c++) share[field.whose[si[c]]] += sw[c];
    if (share[0] > 0.9999) continue;
    const x = to[0] * p[a] + to[4] * p[a + 1] + to[8] * p[a + 2] + to[12];
    const y = to[1] * p[a] + to[5] * p[a + 1] + to[9] * p[a + 2] + to[13];
    const z = to[2] * p[a] + to[6] * p[a + 1] + to[10] * p[a + 2] + to[14];
    sum(x, y, z, d);
    // Two ways along the surface from there, and where each of those goes: what's square to both of them is the way it faces now.
    const nx = turn[0] * q[a] + turn[3] * q[a + 1] + turn[6] * q[a + 2];
    const ny = turn[1] * q[a] + turn[4] * q[a + 1] + turn[7] * q[a + 2];
    const nz = turn[2] * q[a] + turn[5] * q[a + 1] + turn[8] * q[a + 2];
    let [tx, ty, tz] = Math.abs(ny) < 0.7 ? [nz, 0, -nx] : [0, -nz, ny];
    const l = step / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
    tx *= l;
    ty *= l;
    tz *= l;
    let [ux, uy, uz] = [ny * tz - nz * ty, nz * tx - nx * tz, nx * ty - ny * tx];
    sum(x + tx, y + ty, z + tz, da);
    sum(x + ux, y + uy, z + uz, db);
    tx += da[0] - d[0];
    ty += da[1] - d[1];
    tz += da[2] - d[2];
    ux += db[0] - d[0];
    uy += db[1] - d[1];
    uz += db[2] - d[2];
    const fx = ty * uz - tz * uy;
    const fy = tz * ux - tx * uz;
    const fz = tx * uy - ty * ux;
    const [X, Y, Z] = [x + d[0], y + d[1], z + d[2]];
    p[a] = from[0] * X + from[4] * Y + from[8] * Z + from[12];
    p[a + 1] = from[1] * X + from[5] * Y + from[9] * Z + from[13];
    p[a + 2] = from[2] * X + from[6] * Y + from[10] * Z + from[14];
    const [vx, vy, vz] = [back[0] * fx + back[3] * fy + back[6] * fz, back[1] * fx + back[4] * fy + back[7] * fz, back[2] * fx + back[5] * fy + back[8] * fz];
    const m = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (!(m > 0)) continue;
    q[a] = vx / m;
    q[a + 1] = vy / m;
    q[a + 2] = vz / m;
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(q, 3));
  g.computeBoundingSphere();
}

/** Its edges cut in two where the surface turns a corner between one end of them and the other, and the middle of each brought out to where
    it'd be if it went round. Every triangle with that edge has it cut in the same place, so there's no gap: and an edge that's meant to be
    sharp (the two sides of it facing their own ways), or that's the end of a sleeve, is cut nowhere. Returns, for each corner there now is,
    the first that's the same one (see `letOut`). */
function finer(mesh: THREE.SkinnedMesh, field: Field, round: boolean): Int32Array {
  const { long } = field;
  const g = mesh.geometry;
  const { position, normal, uv, skinIndex, skinWeight } = g.attributes;
  const n = position.count;
  const parts = (g.userData.parts as { name: string; count: number }[] | undefined) ?? [{ name: mesh.name, count: n }];
  const [p, q, t, si, sw] = [flat(position, 3), flat(normal, 3), uv ? flat(uv, 2) : null, flat(skinIndex, 4), flat(skinWeight, 4)];
  const e = mesh.bindMatrix.elements;
  const size = long / Math.hypot(e[0], e[1], e[2]);
  /** (1: a limb; 2: his trunk.) */
  const limb = mesh.skeleton.bones.map((b) => (LEG.test(b.name) || ARM.test(b.name) ? 1 : TRUNK.test(b.name) ? 2 : 0));
  // Each place as one number; and of those at the one place, which are the same corner (they face alike, and are tied alike), in a chain.
  const spots = new Map<number, number>();
  const spot = new Int32Array(n);
  const like = new Int32Array(n).fill(-1);
  const firsts: number[] = [];
  const next = new Int32Array(n).fill(-1);
  const grain = 8192 / size;
  for (let i = 0; i < n; i++) {
    let his = false;
    for (let c = i * 4; c < i * 4 + 4; c++) his ||= field.whose[si[c]] > 0 && sw[c] > 1e-4;
    if (!his) continue;
    const a = i * 3;
    const key = Math.round(p[a] * grain) * 1.1e9 + Math.round(p[a + 1] * grain) * 33000 + Math.round(p[a + 2] * grain);
    let s = spots.get(key);
    if (s === undefined) {
      spots.set(key, (s = firsts.length));
      firsts.push(-1);
    }
    spot[i] = s;
    let f = firsts[s];
    while (f >= 0 && (q[a] * q[f * 3] + q[a + 1] * q[f * 3 + 1] + q[a + 2] * q[f * 3 + 2] < 0.999 || si[i * 4] !== si[f * 4] || Math.abs(sw[i * 4] - sw[f * 4]) > 1e-3)) f = next[f];
    if (f < 0) {
      next[i] = firsts[s];
      firsts[s] = f = i;
    }
    like[i] = f;
  }
  // How far each is to be moved (worked out when it's asked for), and whether the middle of an edge is to go a way its two ends don't.
  const moved = new Float32Array(n * 3);
  const known = new Uint8Array(n);
  const share = new Float64Array(6);
  const d = new Float64Array(3);
  const shared = (i: number, by: number) => {
    for (let c = i * 4; c < i * 4 + 4; c++) share[field.whose[si[c]]] += sw[c] * by;
  };
  const sent = (x: number, y: number, z: number) => {
    d[0] = d[1] = d[2] = 0;
    for (let w = 1; w < 6; w++) if (share[w] > 1e-4) field.move(w, share[w], e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], d);
  };
  const ofOne = (i: number) => {
    const a = i * 3;
    if (known[i]) return a;
    known[i] = 1;
    share.fill(0);
    shared(i, 1);
    sent(p[a], p[a + 1], p[a + 2]);
    moved[a] = d[0];
    moved[a + 1] = d[1];
    moved[a + 2] = d[2];
    return a;
  };
  const bent = (i: number, j: number) => {
    const [a, b] = [ofOne(like[i]), ofOne(like[j])];
    share.fill(0);
    shared(i, 0.5);
    shared(j, 0.5);
    sent((p[a] + p[b]) / 2, (p[a + 1] + p[b + 1]) / 2, (p[a + 2] + p[b + 2]) / 2);
    const [x, y, z] = [d[0] - (moved[a] + moved[b]) / 2, d[1] - (moved[a + 1] + moved[b + 1]) / 2, d[2] - (moved[a + 2] + moved[b + 2]) / 2];
    return x * x + y * y + z * z > BENT * BENT * long * long;
  };
  const mid = [0, 0, 0];
  /** How far out the middle of an edge ought to be (`mid`), and whether that's enough to cut it for. */
  const bulge = (a: number, b: number) => {
    mid[0] = mid[1] = mid[2] = 0;
    if (!round) return false;
    const [i, j] = [like[a] * 3, like[b] * 3];
    const [x, y, z] = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]];
    for (const c of [i, j]) if (field.plate(field.whose[si[(c / 3) * 4]], e[1] * p[c] + e[5] * p[c + 1] + e[9] * p[c + 2] + e[13], e[2] * p[c] + e[6] * p[c + 1] + e[10] * p[c + 2] + e[14])) return false;
    // (Out, if it's round that way; in, if it's a hollow. One that's both, an S, has its middle where it was.)
    const u = (x * q[i] + y * q[i + 1] + z * q[i + 2]) / 8;
    const v = (x * q[j] + y * q[j + 1] + z * q[j + 2]) / 8;
    mid[0] = v * q[j] - u * q[i];
    mid[1] = v * q[j + 1] - u * q[i + 1];
    mid[2] = v * q[j + 2] - u * q[i + 2];
    // (And none of it toward the other leg.)
    const toward = ((mid[0] * e[0] + mid[1] * e[4] + mid[2] * e[8]) / (e[0] * e[0] + e[4] * e[4] + e[8] * e[8])) * field.other[field.whose[si[a * 4]]];
    if (toward > 0) for (let c = 0; c < 3; c++) mid[c] -= toward * e[c * 4] * field.other[field.whose[si[a * 4]]];
    const far = Math.sqrt(mid[0] * mid[0] + mid[1] * mid[1] + mid[2] * mid[2]);
    const most = (limb[si[a * 4]] === 2 || limb[si[b * 4]] === 2 ? MOST_TRUNK : MOST) * size;
    if (far > most) for (let c = 0; c < 3; c++) mid[c] *= most / far;
    return far > FLAT * size;
  };
  // The edges, each by its two places: which corners are at the ends of it, and whether they're the same from both sides of it.
  const many = firsts.length;
  const keyOf = (a: number, b: number) => (spot[a] < spot[b] ? spot[a] * many + spot[b] : spot[b] * many + spot[a]);
  const met = new Map<number, number>();
  /** Those to be cut; and then, the corner in the middle of each, once it's made. */
  const cut = new Map<number, number>();
  const short = 0.09 * size * 0.09 * size;
  let more = 0;
  let k0 = 0;
  for (const part of parts) {
    const k1 = k0 + part.count;
    if (!WHOLE.test(part.name))
      for (let i = k0; i + 2 < k1; i += 3) {
        if (like[i] < 0 || like[i + 1] < 0 || like[i + 2] < 0) continue;
        for (let c = 0; c < 3; c++) {
          let a = i + c;
          let b = i + ((c + 1) % 3);
          if (spot[a] === spot[b]) continue;
          if (spot[a] > spot[b]) [a, b] = [b, a];
          const key = spot[a] * many + spot[b];
          const pair = like[a] * n + like[b];
          const was = met.get(key);
          if (was === undefined) {
            met.set(key, pair);
            continue;
          }
          // (Met twice, and the same: once from each side.)
          met.set(key, -1);
          if (was !== pair) {
            if (was === -1 && cut.delete(key)) more -= 2;
            continue;
          }
          if (!limb[si[a * 4]] || !limb[si[b * 4]]) continue;
          const [x, y, z] = [p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]];
          if (bulge(a, b) || (x * x + y * y + z * z > short && bent(a, b))) {
            cut.set(key, -1);
            more += 2;
          }
        }
      }
    k0 = k1;
  }
  if (!more) return like;
  const cap = n + more * 3;
  const out = { p: new Float32Array(cap * 3), q: new Float32Array(cap * 3), t: t && new Float32Array(cap * 2), si: new Uint16Array(cap * 4), sw: new Float32Array(cap * 4), like: new Int32Array(cap).fill(-1) };
  const now = new Int32Array(n).fill(-1);
  let o = 0;
  /** So many corners as they were, all at once. */
  const keep = (from: number, to: number) => {
    out.p.set(p.subarray(from * 3, to * 3), o * 3);
    out.q.set(q.subarray(from * 3, to * 3), o * 3);
    if (t && out.t) out.t.set(t.subarray(from * 2, to * 2), o * 2);
    out.si.set(si.subarray(from * 4, to * 4), o * 4);
    out.sw.set(sw.subarray(from * 4, to * 4), o * 4);
    for (let i = from; i < to; i++, o++) {
      const f = like[i];
      if (f >= 0) out.like[o] = now[f] < 0 ? (now[f] = o) : now[f];
    }
  };
  const put = (a: number) => keep(a, a + 1);
  const ties: [number, number][] = [];
  /** The middle of an edge. */
  const half = (a: number, b: number) => {
    // (Each triangle has its own paint there.)
    if (t && out.t) for (let c = 0; c < 2; c++) out.t[o * 2 + c] = (t[a * 2 + c] + t[b * 2 + c]) / 2;
    const key = keyOf(a, b);
    const had = cut.get(key)!;
    if (had >= 0) {
      out.p.copyWithin(o * 3, had * 3, had * 3 + 3);
      out.q.copyWithin(o * 3, had * 3, had * 3 + 3);
      out.si.copyWithin(o * 4, had * 4, had * 4 + 4);
      out.sw.copyWithin(o * 4, had * 4, had * 4 + 4);
      out.like[o++] = had;
      return;
    }
    cut.set(key, o);
    out.like[o] = o;
    bulge(a, b);
    let l = 0;
    for (let c = 0; c < 3; c++) {
      out.p[o * 3 + c] = (p[a * 3 + c] + p[b * 3 + c]) / 2 + mid[c];
      l += (out.q[o * 3 + c] = q[like[a] * 3 + c] + q[like[b] * 3 + c]) ** 2;
    }
    l = Math.sqrt(l) || 1;
    for (let c = 0; c < 3; c++) out.q[o * 3 + c] /= l;
    // (Tied to whatever its two ends are, half as much to each: the four it's most to.)
    ties.length = 0;
    for (const i of [a, b])
      for (let c = i * 4; c < i * 4 + 4; c++) {
        if (!sw[c]) continue;
        const has = ties.find((x) => x[0] === si[c]);
        if (has) has[1] += sw[c];
        else ties.push([si[c], sw[c]]);
      }
    if (ties.length > 4) ties.sort((x, y) => y[1] - x[1]).length = 4;
    const all = ties.reduce((w, x) => w + x[1], 0) || 1;
    ties.forEach((x, c) => {
      out.si[o * 4 + c] = x[0];
      out.sw[o * 4 + c] = x[1] / all;
    });
    o++;
  };
  const counts: { name: string; count: number }[] = [];
  const is = [false, false, false];
  k0 = 0;
  for (const part of parts) {
    const k1 = k0 + part.count;
    const began = o;
    let from = k0;
    if (!WHOLE.test(part.name))
      for (let i = k0; i + 2 < k1; i += 3) {
        if (like[i] < 0 || like[i + 1] < 0 || like[i + 2] < 0) continue;
        let cuts = 0;
        for (let c = 0; c < 3; c++) if ((is[c] = cut.has(keyOf(i + c, i + ((c + 1) % 3))))) cuts++;
        if (!cuts) continue;
        if (from < i) keep(from, i);
        from = i + 3;
        // (Turned round till the first edge is cut and, of two, the third isn't.)
        let r = 0;
        while (!is[r] || (cuts === 2 && is[(r + 2) % 3])) r++;
        const [a, b, c] = [i + r, i + ((r + 1) % 3), i + ((r + 2) % 3)];
        if (cuts === 1) {
          put(a); half(a, b); put(c);
          half(a, b); put(b); put(c);
        } else if (cuts === 2) {
          half(a, b); put(b); half(b, c);
          put(a); half(a, b); half(b, c);
          put(a); half(b, c); put(c);
        } else {
          put(a); half(a, b); half(c, a);
          half(a, b); put(b); half(b, c);
          half(c, a); half(b, c); put(c);
          half(a, b); half(b, c); half(c, a);
        }
      }
    if (from < k1) keep(from, k1);
    counts.push({ name: part.name, count: o - began });
    k0 = k1;
  }
  g.setAttribute('position', new THREE.BufferAttribute(out.p.slice(0, o * 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(out.q.slice(0, o * 3), 3));
  if (out.t) g.setAttribute('uv', new THREE.BufferAttribute(out.t.slice(0, o * 2), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(out.si.slice(0, o * 4), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(out.sw.slice(0, o * 4), 4));
  if (g.userData.parts) g.userData.parts = counts;
  return out.like;
}
