/* A fist on the end of an arm. What's held is pointed where it's wanted by turning the hand, by the shortest way there is, and
   nothing in that knows what a wrist will do: a wand levelled by an arm that's hanging had the hand folded right back up the sleeve,
   with the wand coming out through the cuff. So the thing's left lying as it lies, and the hand's put to it as a hand would be: on the
   end of its forearm, over by no more than a wrist goes, its thumb along what it's holding, and what's still left over taken up by how
   that's set in the fist. */
import * as THREE from 'three';

/** How far a hand goes over on its wrist (radians) with something in it, and with nothing; how much of a slant a thing can be held at
    in a fist; how far round the thumb comes, either way from where it is at rest; and where a wrist's own way gives over to all this. */
const OVER = 0.9;
const FLAT = 1.45;
const SLANT = 0.62;
const ROUND = 1.75;
const FROM = 0.85;
const TO = 1.3;

const g = new THREE.Vector3();
const f = new THREE.Vector3(0, 1, 0);
const y = new THREE.Vector3();
const ref = new THREE.Vector3();
const side = new THREE.Vector3();
const perp = new THREE.Vector3();
const x1 = new THREE.Vector3();
const y1 = new THREE.Vector3();
const z1 = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** The hand put to what it holds. All as the forearm has it (which runs up its own y): `hand`, how the hand lies (written over);
    `thing`, the way what's in it runs; `fold`, from the elbow toward the shoulder, which is the side a forearm folds up to and so the
    side a thumb is on; `left`: which hand. Gives back how much of it was changed (0..1). */
export function clasp(hand: THREE.Quaternion, thing: THREE.Vector3, fold: THREE.Vector3, left: boolean): number {
  y.set(0, 1, 0).applyQuaternion(hand);
  const over = Math.acos(Math.max(-1, Math.min(1, y.y)));
  if (over <= FROM) return 0;
  const by = soft((over - FROM) / (TO - FROM));
  // Where the thumb is with the arm at rest: to the side it folds to. (Dead straight, by the forearm's own.)
  const long = fold.length() || 1;
  ref.set(left ? 0.2 : -0.2, 0, 0);
  ref.x += fold.x / long;
  ref.z += fold.z / long;
  ref.normalize();
  side.crossVectors(f, ref);
  g.copy(thing).normalize();
  const along = Math.max(-1, Math.min(1, g.y));
  // Round the forearm to where the thing comes out of the fist. (It lying along the arm, there's no saying: then it's at rest.)
  perp.set(g.x, 0, g.z);
  perp.addScaledVector(ref, 0.4 * (1 - perp.length()));
  const round = Math.max(-ROUND, Math.min(ROUND, Math.atan2(perp.dot(side), perp.dot(ref))));
  perp.copy(ref).multiplyScalar(Math.cos(round)).addScaledVector(side, Math.sin(round));
  // And over, for as much of its slant as the fist won't take.
  const slant = Math.asin(along);
  const bend = Math.sign(slant) * Math.min(OVER, Math.max(0, Math.abs(slant) - SLANT));
  x1.copy(perp).multiplyScalar(Math.cos(bend)).addScaledVector(f, Math.sin(bend));
  y1.copy(f).multiplyScalar(Math.cos(bend)).addScaledVector(perp, -Math.sin(bend));
  if (!left) x1.negate();
  q.setFromRotationMatrix(m.makeBasis(x1, y1, z1.crossVectors(x1, y1)));
  hand.slerp(q, by);
  return by;
}

/** An empty hand, over by more than a wrist goes: brought back to where one would be. */
export function eased(hand: THREE.Quaternion): boolean {
  y.set(0, 1, 0).applyQuaternion(hand);
  const over = Math.acos(Math.max(-1, Math.min(1, y.y)));
  if (over <= FLAT) return false;
  z1.crossVectors(y, f);
  if (z1.lengthSq() < 1e-8) z1.set(1, 0, 0);
  hand.premultiply(q.setFromAxisAngle(z1.normalize(), over - FLAT));
  return true;
}

/** Both of a figure's hands, once everything else has had its say about them; and `undo`, before the clips next run. */
export class Wrists {
  private arms: { fore: THREE.Object3D; wrist: THREE.Object3D; hand: THREE.Object3D; slot: THREE.Object3D; left: boolean; was: [THREE.Quaternion, THREE.Quaternion]; on: boolean }[] = [];
  private static r = new THREE.Quaternion();
  private static s = new THREE.Quaternion();
  private static fold = new THREE.Vector3();
  private static way = new THREE.Vector3();
  constructor(body: THREE.Object3D) {
    for (const s of ['r', 'l'] as const) {
      const [fore, wrist, hand, slot] = [`lowerarm${s}`, `wrist${s}`, `hand${s}`, `handslot${s}`].map((n) => body.getObjectByName(n));
      if (fore && wrist && hand && slot) this.arms.push({ fore, wrist, hand, slot, left: s === 'l', was: [new THREE.Quaternion(), new THREE.Quaternion()], on: false });
    }
  }
  undo() {
    for (const a of this.arms) {
      if (!a.on) continue;
      a.on = false;
      a.hand.quaternion.copy(a.was[0]);
      a.slot.quaternion.copy(a.was[1]);
    }
  }
  /** `holding`: what's in their hands is out, and not put away. */
  update(holding: boolean) {
    const { r, s, fold, way } = Wrists;
    for (const a of this.arms) {
      r.multiplyQuaternions(a.wrist.quaternion, a.hand.quaternion);
      const full = holding && a.slot.children.length > 0;
      s.multiplyQuaternions(r, a.slot.quaternion);
      a.was[0].copy(a.hand.quaternion);
      a.was[1].copy(a.slot.quaternion);
      if (full) {
        fold.copy(a.fore.position).negate().applyQuaternion(q.copy(a.fore.quaternion).invert());
        if (!clasp(r, way.set(0, 1, 0).applyQuaternion(s), fold, a.left)) continue;
      } else if (!eased(r)) continue;
      a.on = true;
      a.hand.quaternion.copy(a.wrist.quaternion).invert().multiply(r);
      // (And what's in it lies as it lay.)
      if (full) a.slot.quaternion.copy(r).invert().multiply(s);
      a.hand.updateWorldMatrix(false, true);
    }
  }
}
