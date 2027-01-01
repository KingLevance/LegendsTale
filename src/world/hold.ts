/* How the hero stands with a weapon in hand: each arm brought to where it belongs, and the hand turned so that what it
   holds lies as it should (a hammer back over the shoulder, a spear planted at your side, a bow upright, a fan open
   before you). Laid over the clips once they've had their say, eased in when you're at rest and out of the way at once
   when you strike; and undone before the clips next run (see poser.ts). */
import * as THREE from 'three';
import type { Three } from './stance';

/** One arm, all in the figure's own ways (x to its left, y up, z ahead): the hand from its shoulder in arm's lengths,
    the way the thumb points (what's held stands along it) and the way the knuckles do. */
export interface Arm {
  at: Three;
  thumb: Three;
  fist: Three;
}
export interface Hold {
  r?: Arm;
  l?: Arm;
  /** Kept up on the move too, and not only standing. */
  moving?: boolean;
  /** How far what's in the right hand is slid along its own length while it's held so (if it's `planted`, while it's up for a blow). */
  slip?: number;
  /** Stood on its foot, on the ground beside him: gripped across the hand, wherever along it that comes to. */
  planted?: boolean;
}

/** A tall staff, with its weight on the ground and not on the arm: a little out, so it goes up past a hat's brim and not through it. */
const STAFF: Hold = { r: { at: [-0.72, -0.46, 0.4], thumb: [0.05, 0.99, -0.14], fist: [0.35, 0, 0.94] }, planted: true, slip: -0.2 };

export const HOLDS: Record<string, Hold> = {
  oakstaff: STAFF,
  emberrod: STAFF,
  stormcaller: STAFF,
  archstaff: STAFF,
  stoneheart: STAFF,
  // Up and ready, like a conductor's.
  wand: { r: { at: [-0.3, -0.52, 0.5], thumb: [0.55, 0.3, 0.75], fist: [0.05, -0.92, -0.38] } },
  // Over the right shoulder, the weight of it out behind: far enough out that its head clears yours, and a hat's brim.
  hammer: { r: { at: [-0.3, -0.36, 0.5], thumb: [-0.62, 0.3, -0.72], fist: [0.35, 0.72, 0.5] }, moving: true, slip: 0.16 },
  // (The same way, its edge turned out and away from your neck.)
  axe: { r: { at: [-0.36, -0.36, 0.5], thumb: [-0.66, 0.34, -0.66], fist: [0.3, 0.75, 0.5] }, moving: true, slip: 0.1 },
  // Low and out to the side, its head well forward: the ball's on the ground beside you, and clear of your legs.
  flail: { r: { at: [-0.56, -0.52, 0.4], thumb: [-0.42, 0.3, 0.86], fist: [0.1, -0.95, 0.38] }, moving: true },
  // Held by the rim at your side, stood on its edge, the rest of it out ahead.
  ring: { r: { at: [-0.62, -0.66, 0.34], thumb: [-0.16, 0.96, -0.2], fist: [-0.26, 0.1, 0.96] }, moving: true },
  // Its foot on the ground, its head above yours (and leaning out from it).
  spear: { r: { at: [-0.66, -0.48, 0.34], thumb: [-0.15, 0.98, 0.02], fist: [0.35, 0, 0.94] }, planted: true, slip: 0.2 },
  // (Heavier, and stood further out, clear of the widest brim.)
  tenthstep: { r: { at: [-0.76, -0.46, 0.36], thumb: [-0.22, 0.97, 0.03], fist: [0.35, 0.05, 0.94] }, planted: true, slip: 0.2 },
  // Upright in the left hand; the right at rest near the string.
  bow: { l: { at: [0.34, -0.62, 0.5], thumb: [0.12, 0.96, 0.24], fist: [-0.15, -0.24, 0.96] } },
  // One blade forward, one low and back.
  daggers: { r: { at: [-0.2, -0.5, 0.6], thumb: [0.1, 0.62, 0.78], fist: [0.5, -0.6, 0.45] }, l: { at: [0.42, -0.68, 0.22], thumb: [0.45, 0.2, 0.86], fist: [-0.3, -0.9, 0.3] } },
  // A hand of cards, held up to choose from.
  talismans: { r: { at: [-0.44, -0.56, 0.6], thumb: [-0.25, 0.9, 0.36], fist: [0.8, 0.1, 0.6] }, moving: true },
  // Both sticks up over the skin, ready.
  drum: { r: { at: [-0.14, -0.46, 0.62], thumb: [0.42, 0.32, 0.72], fist: [0.2, -0.95, 0.2] }, l: { at: [0.14, -0.39, 0.62], thumb: [-0.42, 0.42, 0.7], fist: [-0.2, -0.95, 0.2] }, moving: true },
  // Before you, its back to your hand and its face to them, and its rim under your chin. (A left hand's own x runs back up
  // the arm: given the other way, the glass faced you and the fist came out through it.)
  mirror: { l: { at: [0.24, -0.68, 0.66], thumb: [-0.08, 0.95, 0.3], fist: [0.97, 0.08, 0.05] }, moving: true },
  // Hands out over an empty stage, on the move too: the crosses level, the threads swinging from them.
  strings: { r: { at: [-0.3, -0.34, 0.66], thumb: [0.96, 0, 0.1], fist: [-0.1, -0.06, 0.98] }, l: { at: [0.3, -0.3, 0.7], thumb: [-0.96, 0, 0.1], fist: [0.1, -0.06, 0.98] }, moving: true },
  // One open before you, under the chin, the other low behind; and so on the run (swung with the arms, they'd graze the face).
  fans: { r: { at: [-0.18, -0.6, 0.72], thumb: [-0.5, 0.78, 0.38], fist: [0.85, 0.3, 0.4] }, l: { at: [0.62, -0.62, -0.12], thumb: [0.75, 0.62, -0.2], fist: [0.3, -0.7, 0.6] }, moving: true },
  // The hilt out to the side, its blade low across the ground beside you.
  sword: { r: { at: [-0.5, -0.66, 0.3], thumb: [0.35, 0.35, 0.86], fist: [-0.62, -0.5, 0.6] } },
};

const L = new THREE.Vector3();
const U = new THREE.Vector3();
const F = new THREE.Vector3();
const s0 = new THREE.Vector3();
const m0 = new THREE.Vector3();
const e0 = new THREE.Vector3();
const g = new THREE.Vector3();
const d = new THREE.Vector3();
const p = new THREE.Vector3();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const q = new THREE.Quaternion();
const qw = new THREE.Quaternion();
const qp = new THREE.Quaternion();
const M = new THREE.Matrix4();

function aim(bone: THREE.Object3D, from: THREE.Vector3, was: THREE.Vector3, want: THREE.Vector3) {
  a.subVectors(was, from).normalize();
  b.subVectors(want, from).normalize();
  q.setFromUnitVectors(a, b);
  bone.getWorldQuaternion(qw).premultiply(q);
  bone.parent!.getWorldQuaternion(qp);
  bone.quaternion.copy(qp.invert().multiply(qw));
  bone.updateWorldMatrix(false, true);
}
const way = (w: Three, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(L, w[0]).addScaledVector(U, w[1]).addScaledVector(F, w[2]);

/** The lowest of what's held, along itself, as it's hung there. */
function footOf(held: THREE.Object3D) {
  let low = 0;
  const at = new THREE.Matrix4();
  const box = new THREE.Box3();
  held.traverse((o) => {
    const { geometry } = o as THREE.Mesh;
    if (!geometry) return;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    at.identity();
    for (let n: THREE.Object3D | null = o; n && n !== held; n = n.parent) at.premultiply((n.updateMatrix(), n.matrix));
    low = Math.min(low, box.copy(geometry.boundingBox!).applyMatrix4(at).min.y);
  });
  return low * held.scale.y;
}

export function holder(root: THREE.Object3D, body: THREE.Object3D, hold: Hold, held?: THREE.Object3D) {
  const arms = (['r', 'l'] as const).flatMap((s) => {
    const want = hold[s];
    const [top, mid, end, slot] = [`upperarm${s}`, `lowerarm${s}`, `hand${s}`, `handslot${s}`].map((n) => body.getObjectByName(n));
    if (!want || !top || !mid || !end || !slot) return [];
    return [{ want, top, mid, end, slot, side: s === 'r' ? -1 : 1, bones: [top, mid, end], was: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()] }];
  });
  // (How it's hung in the hand, and how far its foot is from where it's held: what's planted is turned to lie across the fist.)
  const hung = held?.rotation.z ?? 0;
  const foot = held && hold.planted ? footOf(held) : 0;
  const slot = arms.find((l) => l.side < 0)?.slot;
  let on = 1;
  /** How far what's planted is down: it's up off the ground at once for a blow, whatever the arm goes on doing. */
  let down = 1;
  let calm = 1;
  let laid = false;
  return {
    undo() {
      if (!laid) return;
      laid = false;
      for (const l of arms) l.bones.forEach((o, i) => o.quaternion.copy(l.was[i]));
    },
    /** `free`: nothing else has a claim on the arms (a blow hasn't: it puts them where it wants them over the top of this, and it's
        this they come back to when it lets go, and not to hanging at his sides with whatever's in them through his legs); `going`: on the move; `easy`: whatever has a claim on them is in no hurry. */
    update(dt: number, free: boolean, going: boolean, easy = false, striking = false) {
      calm = free ? calm + dt : 0;
      const want = calm > 0.25 && (hold.moving || !going) ? 1 : 0;
      on += (want - on) * Math.min(1, dt * (want ? 7 : free || easy ? 9 : 30));
      const k = on * on * (3 - 2 * on);
      if (held && hold.slip) held.position.y = hold.slip * k;
      if (held && hold.planted) {
        down += ((striking ? 0 : 1) - down) * Math.min(1, dt * (striking ? 26 : 6));
        held.position.y *= 1 - down;
        held.rotation.z = hung * (1 - k * down);
      }
      if (on < 0.004) return;
      root.updateWorldMatrix(true, true); // (all of him: see cloak.ts)
      const m = root.matrixWorld;
      L.setFromMatrixColumn(m, 0).normalize();
      U.setFromMatrixColumn(m, 1).normalize();
      F.setFromMatrixColumn(m, 2).normalize();
      laid = true;
      for (const l of arms) {
        l.bones.forEach((o, i) => l.was[i].copy(o.quaternion));
        s0.setFromMatrixPosition(l.top.matrixWorld);
        m0.setFromMatrixPosition(l.mid.matrixWorld);
        e0.setFromMatrixPosition(l.end.matrixWorld);
        const l1 = s0.distanceTo(m0);
        const l2 = m0.distanceTo(e0);
        way(l.want.at, d).multiplyScalar(l1 + l2);
        g.copy(s0).add(d);
        const far = d.length();
        if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) continue;
        d.divideScalar(far);
        const reach = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, far));
        const along = (l1 * l1 - l2 * l2 + reach * reach) / (2 * reach);
        const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
        // (The elbow: down, out and a little back.)
        p.copy(U).multiplyScalar(-1).addScaledVector(L, 0.55 * l.side).addScaledVector(F, -0.35);
        p.addScaledVector(d, -p.dot(d)).normalize().multiplyScalar(out).addScaledVector(d, along).add(s0);
        aim(l.top, s0, m0, p);
        m0.setFromMatrixPosition(l.mid.matrixWorld);
        e0.setFromMatrixPosition(l.end.matrixWorld);
        aim(l.mid, m0, e0, g);
        // The hand: turned so that its slot (x along the fist, y out of the thumb) lies as asked.
        way(l.want.thumb, Y).normalize();
        way(l.want.fist, X);
        X.addScaledVector(Y, -X.dot(Y)).normalize();
        M.makeBasis(X, Y, Z.crossVectors(X, Y));
        qw.setFromRotationMatrix(M);
        q.copy(l.slot.quaternion);
        for (let o = l.slot.parent; o && o !== l.end; o = o.parent) q.premultiply(o.quaternion);
        qw.multiply(q.invert());
        l.end.parent!.getWorldQuaternion(qp);
        l.end.quaternion.copy(qp.invert().multiply(qw));
        if (k < 0.999)
          l.bones.forEach((o, i) => {
            q.copy(o.quaternion);
            o.quaternion.copy(l.was[i]).slerp(q, k);
          });
        l.top.updateWorldMatrix(false, true);
      }
    },
    /** What's planted goes down through the hand till its foot's on the ground he's stood on: once everything else that moves the hand has. */
    settle() {
      if (!held || !slot || !hold.planted || on < 0.004) return;
      slot.updateWorldMatrix(true, false);
      p.setFromMatrixColumn(slot.matrixWorld, 1);
      const unit = p.length();
      const up = p.y / unit;
      const k = down * on * on * (3 - 2 * on) * Math.min(1, Math.max(0, (up - 0.35) / 0.35));
      if (k > 0) held.position.y += k * ((root.matrixWorld.elements[13] - slot.matrixWorld.elements[13]) / up / unit - foot);
    },
  };
}
