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

/** A hand rolled so far round its own arm (radians, either way), and no further than one goes: past that it's let back by degrees, and is
    at rest again by the time it'd be right round. (Which way round it had got there, there's no saying: stopped at the end of the one, it
    was at the end of the other a frame later.) */
const rolled = (by: number) => (Math.abs(by) <= ROUND ? by : (Math.sign(by) * ROUND * (Math.PI - Math.abs(by))) / (Math.PI - ROUND));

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
  const round = rolled(Math.atan2(perp.dot(side), perp.dot(ref)));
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

/** An empty hand, over or round by more than a wrist goes: brought back to where one would be. */
export function eased(hand: THREE.Quaternion): boolean {
  let was = false;
  y.set(0, 1, 0).applyQuaternion(hand);
  const over = Math.acos(Math.max(-1, Math.min(1, y.y)));
  if (over > FLAT) {
    z1.crossVectors(y, f);
    if (z1.lengthSq() < 1e-8) z1.set(1, 0, 0);
    hand.premultiply(q.setFromAxisAngle(z1.normalize(), over - FLAT));
    was = true;
  }
  // (Round, about the forearm's own length: the part of its turn that's that, and no other.)
  const round = 2 * Math.atan2(hand.y, hand.w);
  const by = Math.atan2(Math.sin(round), Math.cos(round));
  if (Math.abs(by) > ROUND) {
    hand.premultiply(q.setFromAxisAngle(f, rolled(by) - by));
    was = true;
  }
  return was;
}

const LEVEL = [0.09, 0.3];
/** As fast as a shoulder or an elbow turns (radians a second); and as they do with a blow in them. */
const QUICK = 18;
const STRIKES = 62;
/** ...and as a hand does, on the end of its forearm: and in a blow. (What's in it goes where the blow has it, however far round it the
    hand's got.) */
const TURNS = 14;
const GRIPS = 24;
/** Both of a figure's arms, once everything else has had its say about them: every joint left where it is, and what lies between them
    turned about its own length to what an arm is. The upper arm's rolled so that the elbow folds the way an elbow does (whatever
    brought the hand to its place by the shortest way there was left it folding any way at all), and the hand put to what's in it. And
    `undo`, before the clips next run. */
export class Wrists {
  private arms: { bones: THREE.Object3D[]; slot: THREE.Object3D; left: boolean; was: THREE.Quaternion[]; set: THREE.Quaternion; last: THREE.Quaternion[] }[] = [];
  private on = false;
  /** Whether `last` is how the arms lay the frame before this one. */
  private known = false;
  private static r = new THREE.Quaternion();
  private static s = new THREE.Quaternion();
  private static h = new THREE.Quaternion();
  private static fold = new THREE.Vector3();
  private static way = new THREE.Vector3();
  constructor(body: THREE.Object3D) {
    for (const s of ['r', 'l'] as const) {
      const [slot, ...bones] = ['handslot', 'upperarm', 'lowerarm', 'wrist', 'hand'].map((n) => body.getObjectByName(n + s));
      if (slot && bones.every(Boolean)) this.arms.push({ bones: bones as THREE.Object3D[], slot, left: s === 'l', was: bones.map(() => new THREE.Quaternion()), set: new THREE.Quaternion(), last: [0, 1, 2, 3].map(() => new THREE.Quaternion()) });
    }
  }
  undo() {
    if (!this.on) return;
    this.on = false;
    for (const a of this.arms) {
      for (let i = 0; i < 4; i++) a.bones[i].quaternion.copy(a.was[i]);
      a.slot.quaternion.copy(a.set);
    }
  }
  /** No more than so far on from where it was. Says if it was further it had to go. */
  private follow(last: THREE.Quaternion, now: THREE.Quaternion, most: number) {
    const held = most < Math.PI && last.angleTo(now) > most;
    if (held) now.copy(last.rotateTowards(now, most));
    else last.copy(now);
    return held;
  }
  /** Not looked at for a while (or put somewhere else): how they were then's no guide to how they are. */
  forget() {
    this.known = false;
  }
  /** `holding`: what's in their hands is out, and not put away. `dt`: how long since the last; and `quick`: in the middle of a blow. */
  update(holding: boolean, dt: number, quick: boolean) {
    const { r, s, h, fold, way } = Wrists;
    this.on = true;
    const most = this.known && dt < 0.2 ? (quick ? STRIKES : QUICK) * dt : Infinity;
    const turns = (most * (quick ? GRIPS : TURNS)) / (quick ? STRIKES : QUICK);
    this.known = true;
    for (const a of this.arms) {
      const [upper, fore, wrist, hand] = a.bones;
      for (let i = 0; i < 4; i++) a.was[i].copy(a.bones[i].quaternion);
      a.set.copy(a.slot.quaternion);
      // How the hand lies, as the upper arm has it, and the way the forearm goes.
      h.multiplyQuaternions(fore.quaternion, wrist.quaternion).multiply(hand.quaternion);
      way.set(0, 1, 0).applyQuaternion(fore.quaternion);
      const out = Math.hypot(way.x, way.z);
      const by = soft((out - LEVEL[0]) / (LEVEL[1] - LEVEL[0]));
      if (by > 0) {
        // (It's hinged on its own z: folded, the forearm comes round to the front of it, which is the x of a left arm.)
        const off = Math.atan2(-way.z * (a.left ? 1 : -1), way.x * (a.left ? 1 : -1)) * by;
        q.setFromAxisAngle(f, off);
        upper.quaternion.multiply(q);
        q.invert();
        h.premultiply(q);
        way.applyQuaternion(q);
        // (And the forearm on the end of it, by the hinge and nothing else.)
        r.setFromUnitVectors(f, way);
        fore.quaternion.premultiply(q).slerp(r, by);
        if (by < 1) fore.quaternion.premultiply(q.setFromUnitVectors(side.set(0, 1, 0).applyQuaternion(fore.quaternion), way));
      }
      r.copy(fore.quaternion).invert().multiply(h);
      // (An arm that's to be somewhere else altogether is got there, and isn't there: whichever way round it was sent.)
      for (let i = 0; i < 2; i++) {
        const { quaternion } = a.bones[i];
        const last = a.last[i];
        this.follow(last, quaternion, most);
      }
      s.multiplyQuaternions(r, a.slot.quaternion);
      if (holding && a.slot.children.length > 0) {
        fold.copy(fore.position).negate().applyQuaternion(q.copy(fore.quaternion).invert());
        const round = clasp(r, way.set(0, 1, 0).applyQuaternion(s), fold, a.left) > 0;
        // (And what's in it lies as it lay, whether it's the hand that's gone round it or the hand that's still to come.)
        if (this.follow(a.last[2], r, turns) || round) a.slot.quaternion.copy(r).invert().multiply(s);
      } else {
        eased(r);
        this.follow(a.last[2], r, turns);
      }
      // (Half at the wrist and half at the root of the hand, that neither's wrung.)
      // (Near enough right round, the half of it's as soon the one way as the other, and went from this to that in a frame.)
      wrist.quaternion.identity().slerp(r, 0.5);
      this.follow(a.last[3], wrist.quaternion, turns);
      hand.quaternion.copy(wrist.quaternion).invert().multiply(r);
    }
  }
}
