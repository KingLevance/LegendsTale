import * as THREE from 'three';

/** How far a collarbone goes: up with an arm over his head, forward with one across his chest, and back with one drawn back (radians). */
const LIFT = 0.37;
const FORE = 0.31;
const BACK = 0.21;
/** How much of a wrist's turn the forearm takes, along its length. */
const ROLL = 0.5;

/** How far an empty hand folds at the wrist before it starts to be held back, and the furthest it's let go (radians): the clips fold
    a mitten of a hand right over, and nobody sees; fingers and all, it looks broken. */
const FOLD = 0.2;
const MOST = 0.6;

const smooth = (x: number, a: number, b: number) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

/** The joints a body has that the clips know nothing of (theirs was made with no collarbones, and no neck): set from the ones
    they do move, last of all, and put back before they're next moved. */
export class Yoke {
  private sides: { clav: THREE.Object3D; upper: THREE.Object3D; was: THREE.Vector3; roll?: THREE.Object3D; bent: THREE.Quaternion; wrist: THREE.Object3D; hand: THREE.Object3D; lie: THREE.Quaternion; left: boolean }[] = [];
  private neck: THREE.Object3D | null;
  private head: THREE.Object3D | null;
  private on = false;
  private static q = new THREE.Quaternion();
  private static r = new THREE.Quaternion();
  private static v = new THREE.Vector3();
  private static up = new THREE.Vector3(0, 1, 0);
  private static fore = new THREE.Vector3(0, 0, 1);
  private static t = new THREE.Quaternion();
  private static none = new THREE.Quaternion();
  constructor(body: THREE.Object3D) {
    const of = (n: string) => body.getObjectByName(n);
    this.neck = of('neck') ?? null;
    this.head = of('head') ?? null;
    for (const s of ['l', 'r'] as const) {
      const [clav, upper, wrist, hand] = [of('clav' + s), of('upperarm' + s), of('wrist' + s), of('hand' + s)];
      if (!clav || !upper || !wrist || !hand) continue;
      // (How the hand lies off the forearm as he was made: a turn's measured from there.)
      this.sides.push({ clav, upper, was: new THREE.Vector3(), roll: of('roll' + s), bent: new THREE.Quaternion(), wrist, hand, lie: wrist.quaternion.clone().multiply(hand.quaternion).invert(), left: s === 'l' });
    }
  }
  undo() {
    if (!this.on) return;
    this.on = false;
    for (const a of this.sides) {
      a.upper.position.copy(a.was);
      a.wrist.quaternion.copy(a.bent);
    }
  }
  /** `empty`: with nothing in the left hand, and in the right. */
  update(empty: { l: boolean; r: boolean }) {
    if (!this.sides.length) return;
    const { q, r, t, v, up, fore, none } = Yoke;
    this.on = true;
    for (const a of this.sides) {
      const m = a.left ? 1 : -1;
      a.was.copy(a.upper.position);
      // (Which way the arm goes, as the chest sees it.)
      v.copy(up).applyQuaternion(a.upper.quaternion);
      const lift = smooth(Math.asin(Math.min(1, Math.max(-1, v.y))), -0.61, 1.31) * LIFT;
      const on = v.z * (v.z > 0 ? FORE : BACK);
      a.clav.quaternion.setFromAxisAngle(up, -m * on).multiply(q.setFromAxisAngle(fore, m * lift));
      a.upper.position.sub(a.clav.position).applyQuaternion(a.clav.quaternion).add(a.clav.position);
      a.bent.copy(a.wrist.quaternion);
      r.copy(a.wrist.quaternion).multiply(a.hand.quaternion).multiply(a.lie);
      if (r.w < 0) r.set(-r.x, -r.y, -r.z, -r.w);
      const turn = 2 * Math.atan2(r.y, r.w);
      a.roll?.quaternion.setFromAxisAngle(up, turn * ROLL);
      if (!(a.left ? empty.l : empty.r)) continue;
      // (The fold's what there is besides the turn.)
      t.setFromAxisAngle(up, turn);
      q.copy(r).multiply(t.invert());
      const fold = 2 * Math.acos(Math.min(1, Math.abs(q.w)));
      if (fold <= FOLD) continue;
      const to = FOLD + (MOST - FOLD) * (1 - Math.exp(-(fold - FOLD) / (MOST - FOLD)));
      r.copy(none).slerp(q, to / fold).multiply(t.invert());
      // (wrist, hand, and how the hand was made to lie: the wrist's what's left.)
      q.copy(a.hand.quaternion).multiply(a.lie).invert();
      a.wrist.quaternion.copy(r).multiply(q);
    }
    if (this.neck && this.head) this.neck.quaternion.copy(none).slerp(this.head.quaternion, 0.5);
  }
}
