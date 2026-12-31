/* How far out a figure goes, all round and all the way down: the chest of one, the coat of another, a third one's skirts. An arm that's
   let hang, hangs by whatever there is of whoever it's on: set down by the one figure they were made on, hands went into the sides of
   every coat that stands out further than his. So the body's gone round once, as it's got ready, and anything that puts a hand
   somewhere asks here how far out that has to be.

   All of it in arm's lengths, from the shoulder down, and from the line down the middle of him out: the one side's as the other. */
import * as THREE from 'three';
import { flat } from './quick';

/** Every tenth of an arm down from the shoulder; and so many ways out, from straight behind him round to straight ahead. */
const DOWN = 14;
const ROUND = 9;
const STEP = 0.1;
export interface Girth {
  /** How far out it goes: by how far down, and then which way. */
  far: Float32Array;
  /** Where the shoulder is from that line: out from it, and ahead of it. */
  out: number;
  on: number;
  /** Half as thick as a hand is, and a forearm. */
  hand: number;
  fore: number;
  /** His head: the middle of it, and half of how big it is each way, as the bone it's on has them. */
  head?: { mid: THREE.Vector3; half: THREE.Vector3 };
}
/** What's his own, and what's worn round it. (Not the arms themselves; nor his head, nor a cape, that gives.) */
const TRUNK = /^(hips|spine|chest|upperleg|lowerleg|skirt|hem)/;
/** How far out an arm goes to keep off what he's wearing (for so far down). */
const WIDEST = 0.5;
const LOOSE = /Cape|Cloak|Hair|Beard|Scarf/i;

/** `scene`: a figure as it's got ready, its arms held straight out. */
export function girthOf(scene: THREE.Object3D): Girth | null {
  scene.updateMatrixWorld(true);
  const place = (n: string) => {
    const o = scene.getObjectByName(n);
    return o ? new THREE.Vector3().setFromMatrixPosition(o.matrixWorld) : null;
  };
  const [S, E, W, H] = ['upperarml', 'lowerarml', 'wristl', 'hips'].map(place);
  if (!S || !E || !W || !H) return null;
  const arm = S.distanceTo(E) + E.distanceTo(W);
  const far = new Float32Array(DOWN * ROUND);
  const mid = H.z;
  let hand = 0;
  let fore = 0;
  let hands = 0;
  let fores = 0;
  const corner = [0, 1, 2].map(() => new THREE.Vector3());
  const skull = new THREE.Box3();
  const m = new THREE.Matrix4();
  scene.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    if (!mesh.isSkinnedMesh || mesh.geometry.index) return;
    const { position: pos, skinIndex, skinWeight } = mesh.geometry.attributes;
    const [corners, si, sw] = [flat(pos, 3), flat(skinIndex, 4), flat(skinWeight, 4)];
    const { bones, boneInverses } = mesh.skeleton;
    const his = bones.map((b) => (TRUNK.test(b.name) ? 1 : /^hand/.test(b.name) ? 2 : /^lowerarm/.test(b.name) ? 3 : 0));
    const at = bones.map((b, j) => (his[j] ? m.clone().multiplyMatrices(b.matrixWorld, boneInverses[j]).multiply(mesh.bindMatrix) : null));
    const parts = (mesh.geometry.userData.parts as { name: string; count: number }[] | undefined) ?? [{ name: mesh.name, count: pos.count }];
    const neck = bones.findIndex((b) => b.name === 'head');
    let from = 0;
    for (const p of parts) {
      const to = from + p.count;
      if (neck >= 0 && /Head$/i.test(p.name)) for (let i = from; i < to; i++) skull.expandByPoint(corner[0].fromArray(corners, i * 3).applyMatrix4(mesh.bindMatrix).applyMatrix4(boneInverses[neck]));
      if (!LOOSE.test(p.name))
        for (let i = from; i + 2 < to; i += 3) {
          let whose = 0;
          for (let k = 0; k < 3; k++) {
            let most = (i + k) * 4;
            for (let c = most + 1; c < (i + k) * 4 + 4; c++) if (sw[c] > sw[most]) most = c;
            const j = si[most];
            const by = at[j];
            if (!by || (k && whose !== his[j])) {
              whose = 0;
              break;
            }
            whose = his[j];
            corner[k].fromArray(corners, (i + k) * 3).applyMatrix4(by);
          }
          if (whose === 1) across(corner, far, S.y, mid, arm);
          else if (whose)
            for (const v of corner) {
              // (Let hang, it's the thin way of a hand that's toward him.)
              const off = (1.7 * Math.abs(v.y - W.y)) / arm;
              if (whose === 2) {
                hand += off;
                hands++;
              } else {
                fore += off;
                fores++;
              }
            }
        }
      from = to;
    }
  });
  // (A way nobody goes out in at all is as near as the ones beside it: a corner between two of them isn't a hole.)
  for (let d = 0; d < DOWN; d++)
    for (let r = 0; r < ROUND; r++) {
      const k = d * ROUND + r;
      if (!far[k]) far[k] = Math.min(far[k - (r ? 1 : 0)], far[k + (r < ROUND - 1 ? 1 : 0)]);
    }
  const head = skull.isEmpty() ? undefined : { mid: skull.getCenter(new THREE.Vector3()), half: skull.getSize(new THREE.Vector3()).multiplyScalar(0.5) };
  return { head, far, out: S.x / arm, on: (S.z - mid) / arm, hand: hands ? Math.min(0.14, hand / hands) : 0.08, fore: fores ? Math.min(0.12, fore / fores) : 0.07 };
}

/** Where each level goes through a triangle, and how far out that is. */
function across(t: THREE.Vector3[], far: Float32Array, top: number, mid: number, arm: number) {
  const lo = Math.min(t[0].y, t[1].y, t[2].y);
  const hi = Math.max(t[0].y, t[1].y, t[2].y);
  const first = Math.max(0, Math.ceil((top - hi) / arm / STEP));
  const last = Math.min(DOWN - 1, Math.floor((top - lo) / arm / STEP));
  for (let d = first; d <= last; d++) {
    const y = top - d * STEP * arm;
    let n = 0;
    let [x0, z0, x1, z1] = [0, 0, 0, 0];
    for (let k = 0; k < 3 && n < 2; k++) {
      const [a, b] = [t[k], t[(k + 1) % 3]];
      if (a.y > y === b.y > y) continue;
      const u = (y - a.y) / (b.y - a.y);
      const [x, z] = [a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u];
      if (n++) [x1, z1] = [x, z];
      else [x0, z0] = [x, z];
    }
    if (n < 2) continue;
    for (let u = 0; u <= 1; u += 0.2) {
      const [x, z] = [Math.abs(x0 + (x1 - x0) * u) / arm, (z0 + (z1 - z0) * u - mid) / arm];
      const r = Math.round((Math.atan2(z, x) / Math.PI + 0.5) * (ROUND - 1));
      const k = d * ROUND + r;
      far[k] = Math.max(far[k], Math.hypot(x, z));
    }
  }
}

/** How far out it goes at a place. */
export function outAt(g: Girth, down: number, way: number): number {
  const d = Math.min(DOWN - 1.001, Math.max(0, down / STEP));
  const r = Math.min(ROUND - 1.001, Math.max(0, (way / Math.PI + 0.5) * (ROUND - 1)));
  const i = Math.floor(d);
  const j = Math.floor(r);
  const u = d - i;
  const v = r - j;
  const { far } = g;
  const k = i * ROUND + j;
  return (far[k] * (1 - v) + far[k + 1] * v) * (1 - u) + (far[k + ROUND] * (1 - v) + far[k + ROUND + 1] * v) * u;
}

/** A hand's place (from its shoulder, arm's lengths: out to his left, up, ahead) moved out till it's clear of him, and the forearm
    with it. `side`: whose hand (1: the left); `more`: how much more room it's to have. Written back where it was. */
export function clearOf(g: Girth, side: number, w: { x: number; y: number; z: number }, more = 0) {
  // (Over his shoulders there's nothing to be clear of; and it comes to that by degrees.)
  const deep = Math.min(1, (0.1 - w.y) * 4);
  if (deep <= 0) return;
  // (No further than an arm's let hang: a crinoline's to give a little.)
  const most = Math.max(w.x * side, WIDEST * -w.y);
  let x = g.out + w.x * side;
  let z = g.on + w.z;
  // (Across the front of him, or behind: it's from the middle of him still, but on the one side of it.)
  const over = x < 0 ? -1 : 1;
  x *= over;
  const now = Math.hypot(x, z);
  const way = Math.atan2(z, x);
  const least = outAt(g, -w.y, way) + g.hand + more;
  if (now < least) {
    const by = now > 1e-3 ? 1 + (least / now - 1) * deep : 1;
    x *= by;
    z *= by;
  }
  w.x = (x * over - g.out) * side;
  w.z = z - g.on;
  // (Let hang, two thirds of the way down to it as well: a barrel of a chest is further out than the hips are. An arm that's bent
  // keeps its forearm out of him by where its elbow goes, below.)
  const hung = Math.min(1, Math.max(0, (Math.hypot(w.x, w.y, w.z) - 0.75) * 6));
  const fx = g.out + w.x * side * 0.75;
  if (hung > 0 && fx > 0) {
    const fz = g.on + w.z * 0.6 - 0.08;
    const lie = Math.atan2(fz, fx);
    const short = outAt(g, w.y * -0.72, lie) + g.fore - Math.hypot(fx, fz);
    if (short > 0) w.x += side * hung * deep * Math.min(0.2, short * Math.cos(lie));
  }
  if (w.x * side > most) w.x = most * side;
}

/** How far short a place on something so thick (out to his own side, down, ahead: arm's lengths, from the shoulder) is of being clear
    of him. */
export function shortOf(g: Girth, x: number, down: number, z: number, thick: number): number {
  if (down <= 0) return 0;
  const ox = Math.abs(g.out + x);
  const oz = g.on + z;
  // (Up by the shoulder there's nothing to be clear of; and it comes to that by degrees.)
  return (outAt(g, down, Math.atan2(oz, ox)) + thick - Math.hypot(ox, oz)) * Math.min(1, down * 4);
}

/** How far what's held has to go round, about the fist that has it, to be out of him: (`ends`) by so much at the one end of it or by so
    much at the other, and which way (`way`: to his own side, down, ahead). All of it in arm's lengths, and from the line down the
    middle of him, level with his shoulders: `x`, `down`, `z`, the fist; `wx`, `wd`, `wz`, the way the thing runs; `tail`, how much of
    it's behind his fist, and `tip`, ahead of it.

    Out's the one way for the whole length of it: away from the middle of him, by where it goes nearest that. (Each place on it sent
    the shortest way out, a spear that went in at his front and out at his back was let go in both at once.) `leans`: which side of him
    it's rather to be, if it's as near the one as the other: his own (1), or across him (-1). (Told nothing, a haft that was held
    straight out from his belt flew from the one side of him to the other.) */
export function throughHim(g: Girth, x: number, down: number, z: number, wx: number, wd: number, wz: number, tail: number, tip: number, leans: number, ends: [number, number], way: { x: number; y: number; z: number }) {
  ends[0] = ends[1] = 0;
  const level = wx * wx + wz * wz;
  const near = level > 1e-4 ? Math.min(tip, Math.max(-tail, -(x * wx + z * wz) / level)) : 0;
  let nx = x + near * wx + 0.22 * leans;
  let nz = z + near * wz;
  const off = Math.hypot(nx, nz);
  if (off < 1e-3) return;
  const sure = Math.min(1, off / 0.16);
  nx /= off;
  nz /= off;
  way.x = nx;
  way.y = 0;
  way.z = nz;
  for (let s = -tail; s <= tip; s += ALONG) {
    if (Math.abs(s) < 0.16) continue;
    const d = down + s * wd;
    if (d < -NECK || d > DOWN * STEP) continue;
    const px = x + s * wx;
    const pz = z + s * wz;
    // (Over the shoulder's over the shoulder: but there's still the thick of it to get over, and his neck.)
    const r = outAt(g, d, Math.atan2(pz, Math.abs(px))) * (d < 0 ? 1 - (d / NECK) * (d / NECK) * 0.6 : 1) + THICK;
    const has = px * px + pz * pz;
    if (has >= r * r) continue;
    const on = px * nx + pz * nz;
    const by = (sure * (Math.sqrt(r * r - has + on * on) - on)) / Math.abs(s);
    const k = s < 0 ? 0 : 1;
    if (by > ends[k]) ends[k] = by;
  }
}
const ALONG = 0.14;
/** How far up from his shoulders his neck goes. */
const NECK = 0.25;
/** Half as thick as what's held is. */
const THICK = 0.06;
