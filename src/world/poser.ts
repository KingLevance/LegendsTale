/* Puts a figure into a stance (see stance.ts) after its clips have had their say: hips, trunk and head turned, and
   each arm and leg bent to bring its hand or foot to its place. Undone before the clips next run (a clip that holds
   still writes nothing, and would leave this on for good). */
import * as THREE from 'three';
import type { Stance, Three } from './stance';

const L = new THREE.Vector3();
const U = new THREE.Vector3();
const F = new THREE.Vector3();
const O = new THREE.Vector3();
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const d = new THREE.Vector3();
const p = new THREE.Vector3();
const h = new THREE.Vector3();
const g = new THREE.Vector3();
const e = new THREE.Vector3();
const q = new THREE.Quaternion();
const qw = new THREE.Quaternion();
const qp = new THREE.Quaternion();
/** The trunk's own ways, as it's now turned and bent: across to the left, up it, and out of the front. */
const TA = new THREE.Vector3();
const TU = new THREE.Vector3();
const TF = new THREE.Vector3();
const [G1, G2, G3, G4, G5] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
const at = (o: THREE.Object3D, out: THREE.Vector3) => out.setFromMatrixPosition(o.matrixWorld);

const lost = new THREE.Vector3();
/** Which way a bone lies in the world. (Read off where it's already been worked out to be. Asked with
    getWorldQuaternion, every bone above it is worked out over again first, and they never need it here: `turn` leaves
    everything below it right. With nine kings in a stance at once that was a sixth of the frame.) */
const lies = (o: THREE.Object3D, out: THREE.Quaternion) => {
  o.matrixWorld.decompose(lost, out, lost);
  return out;
};

/** Turn a bone by `by` (a turn in the world) about its own joint. */
function turn(bone: THREE.Object3D, by: THREE.Quaternion) {
  lies(bone, qw).premultiply(by);
  lies(bone.parent!, qp);
  bone.quaternion.copy(qp.invert().multiply(qw));
  bone.updateWorldMatrix(false, true);
}
/** Turn a bone so that what lay toward `was` lies toward `want` (both from its joint at `from`). */
function aim(bone: THREE.Object3D, from: THREE.Vector3, was: THREE.Vector3, want: THREE.Vector3) {
  c.subVectors(was, from).normalize();
  d.subVectors(want, from).normalize();
  turn(bone, q.setFromUnitVectors(c, d));
}

interface Limb {
  top: THREE.Object3D;
  mid: THREE.Object3D;
  end: THREE.Object3D;
}

const NONE = new THREE.Quaternion();
/** How long a foot is from the ankle to the ball of it (leg's lengths): what a raised heel lifts the ankle by. */
const BALL = 0.2;
/** How near its shoulder's full reach a second hand will go along what it's holding before it slides down it instead. */
const REACH = 0.96;
export class Poser {
  private bones: THREE.Object3D[] = [];
  private kept: { q: THREE.Quaternion; p: THREE.Vector3 }[] = [];
  private on = false;
  private hips?: THREE.Object3D;
  private spine?: THREE.Object3D;
  private chest?: THREE.Object3D;
  private head?: THREE.Object3D;
  private arms: (Limb & { slot: THREE.Object3D; side: number })[] = [];
  private legs: (Limb & { side: number })[] = [];
  /** Where the right hand's grip is, and the way what's in it lies: for the left to take hold of as well. */
  private haft = { at: new THREE.Vector3(), way: new THREE.Vector3(), on: false };
  private soles = [0, 1].map(() => ({ at: new THREE.Vector3(), q: new THREE.Quaternion() }));

  constructor(
    private root: THREE.Object3D,
    body: THREE.Object3D,
  ) {
    const f = (n: string) => body.getObjectByName(n) ?? undefined;
    this.hips = f('hips');
    this.spine = f('spine');
    this.chest = f('chest');
    this.head = f('head');
    for (const [s, side] of [['r', -1], ['l', 1]] as const) {
      const [top, mid, end, slot] = [f(`upperarm${s}`), f(`lowerarm${s}`), f(`hand${s}`), f(`handslot${s}`)];
      if (top && mid && end) this.arms.push({ top, mid, end, slot: slot ?? end, side });
      const [lt, lm, le] = [f(`upperleg${s}`), f(`lowerleg${s}`), f(`foot${s}`)];
      if (lt && lm && le) this.legs.push({ top: lt, mid: lm, end: le, side });
    }
    for (const o of [this.hips, this.spine, this.chest, this.head, ...this.arms.flatMap((l) => [l.top, l.mid, l.end]), ...this.legs.flatMap((l) => [l.top, l.mid, l.end])]) if (o) this.bones.push(o);
    this.kept = this.bones.map(() => ({ q: new THREE.Quaternion(), p: new THREE.Vector3() }));
  }

  /** Back as the clips left it. */
  undo() {
    if (!this.on) return;
    this.on = false;
    this.bones.forEach((o, i) => {
      o.quaternion.copy(this.kept[i].q);
      o.position.copy(this.kept[i].p);
    });
  }

  apply(s: Stance) {
    if (!this.hips || !this.spine || this.legs.length < 2 || this.arms.length < 2) return;
    this.bones.forEach((o, i) => {
      this.kept[i].q.copy(o.quaternion);
      this.kept[i].p.copy(o.position);
    });
    this.on = true;
    const root = this.root;
    root.updateWorldMatrix(true, true);
    const m = root.matrixWorld;
    L.setFromMatrixColumn(m, 0).normalize();
    U.setFromMatrixColumn(m, 1).normalize();
    F.setFromMatrixColumn(m, 2).normalize();
    O.setFromMatrixPosition(m);
    const leg = this.legs[0];
    const long = at(leg.top, a).distanceTo(at(leg.mid, b)) + b.distanceTo(at(leg.end, c));
    // (Where the soles are now, as the clip stands them: flat, and that far off the floor.)
    this.legs.forEach((l, i) => {
      at(l.end, this.soles[i].at);
      lies(l.end, this.soles[i].q);
    });
    // The hips.
    if (s.drop && s.walk < 1) {
      at(this.hips, a).addScaledVector(U, -s.drop * (1 - s.walk) * long);
      this.hips.position.copy(this.hips.parent!.worldToLocal(a));
      this.hips.updateWorldMatrix(false, true);
    }
    if (s.sink && s.walk > 0) {
      at(this.hips, a).addScaledVector(U, -s.sink * s.walk * long);
      this.hips.position.copy(this.hips.parent!.worldToLocal(a));
      this.hips.updateWorldMatrix(false, true);
    }
    if (s.hip) turn(this.hips, q.setFromAxisAngle(U, s.hip));
    // The trunk, half at the waist and half at the chest; the head.
    for (const bone of [this.spine, this.chest]) {
      if (!bone) continue;
      if (s.twist) turn(bone, q.setFromAxisAngle(U, s.twist * 0.5));
      if (s.lean) turn(bone, q.setFromAxisAngle(L, s.lean * 0.5));
      if (s.tip) turn(bone, q.setFromAxisAngle(F, s.tip * 0.5));
    }
    if (this.head) {
      if (s.look) turn(this.head, q.setFromAxisAngle(U, s.look));
      if (s.nod) turn(this.head, q.setFromAxisAngle(L, s.nod));
    }
    if (s.walk < 0.999 || s.sink || s.rh || s.lh) this.legs.forEach((l, i) => {
      const w = l.side < 0 ? s.rf : s.lf;
      const sole = this.soles[i];
      const lift = b.subVectors(sole.at, O).dot(U);
      const high = l.side < 0 ? s.rh : s.lh;
      if (high) sole.at.addScaledVector(U, high * s.walk * long);
      // On the floor, or hanging from the hip.
      // (Its heel up: over the ball of the foot, which stays where it was.)
      const bent = (l.side < 0 ? s.rb : s.lb) * (1 - s.walk);
      const [up, on] = bent > 0 ? [Math.sin(bent) * BALL, (1 - Math.cos(bent)) * BALL] : [0, 0];
      g.copy(O).addScaledVector(L, w[0] * long).addScaledVector(F, (w[2] + on) * long).addScaledVector(U, lift + (w[1] + up) * long);
      if (s.hang > 0) g.lerp(this.from(at(l.top, a), w, long, e), s.hang);
      if (s.walk > 0) g.lerp(sole.at, s.walk);
      h.copy(F).addScaledVector(L, 0.35 * l.side * (1 - s.walk)).addScaledVector(U, 0.2);
      this.bend(l, g, h);
      if (s.hang < 1) {
        lies(l.end, qw).slerp(sole.q, 1 - s.hang);
        lies(l.end.parent!, qp);
        l.end.quaternion.copy(qp.invert().multiply(qw));
        l.end.updateWorldMatrix(false, true);
      }
      if (bent) turn(l.end, q.setFromAxisAngle(e.copy(L).applyAxisAngle(U, s.hip), bent));
    });
    if (s.back > 0) {
      const [r, l] = [this.arms[0], this.arms[1]];
      TA.subVectors(at(l.top, a), at(r.top, b)).normalize();
      TU.addVectors(a, b).multiplyScalar(0.5).sub(at(this.hips, c));
      TU.addScaledVector(TA, -TU.dot(TA)).normalize();
      TF.crossVectors(TA, TU);
    }
    this.haft.on = false;
    for (const l of this.arms) {
      const w = l.side < 0 ? s.r : s.l;
      const open = l.side < 0 ? s.rp : s.lp;
      const swing = l.side < 0 ? s.rs : s.ls;
      if (swing > 0.999) continue;
      const tucked = Math.min(1, s.back) * (1 - swing) * (l.side > 0 ? 1 : Math.min(1, Math.max(0, -w[2] * 4 - 0.6)) * Math.min(1, Math.max(0, w[0] * 4 + 1)));
      const arm = at(l.top, a).distanceTo(at(l.mid, b)) + b.distanceTo(at(l.end, c));
      this.from(a, w, arm, g);
      // (Behind the back: set against the back itself, that it goes wherever that does. By the way the feet are, the
      // run turned his back away from under it, and he'd his arm in it to the elbow.)
      if (tucked > 0) g.lerp(e.copy(a).addScaledVector(TA, w[0] * arm).addScaledVector(TU, w[1] * arm).addScaledVector(TF, w[2] * arm), tucked);
      if (swing > 0) g.lerp(at(l.end, e), swing);
      const pump = Math.min(1, s.pump);
      const behind = s.walk > 0 ? Math.min(1, Math.max(0, -w[2] * 1.6)) * (1 - swing) * (1 - pump) * (1 - tucked) : 0;
      if (behind > 0) {
        // (Out behind on the run. Down to the side first and back from there, so the shoulder always rolls the same way
        // round, wherever the stride has the arm; and the elbow, back there, points up.)
        const to = c.copy(g).clone();
        this.from(at(l.top, a), [0.3 * l.side, -0.9, -0.1], arm, g);
        this.bend(l, g, h.copy(F).multiplyScalar(-1).addScaledVector(L, 0.4 * l.side));
        g.copy(to);
        h.copy(F).multiplyScalar(-1).addScaledVector(L, 0.4 * l.side).lerp(d.copy(U).addScaledVector(L, 0.5 * l.side), behind);
      } else {
        // Down and out, as they hang; or out behind, going (and from one to the other as it gets going, not at a stroke).
        h.copy(U).multiplyScalar(pump * 0.65 - 1).addScaledVector(L, (0.6 - 0.3 * pump) * l.side).addScaledVector(F, -0.3 - 0.7 * pump);
        // (Behind the back it's out to the side: bent downward there, the forearm looks to have been put on the wrong way.)
        if (tucked) h.lerp(d.copy(TA).multiplyScalar(l.side).addScaledVector(TU, -0.12).addScaledVector(TF, -0.25), tucked);
        // (And the nearer it is to being let go of, the nearer to where it's going to be then. The hand did that and the
        // elbow didn't: whoever put a hand out to talk had that arm bent, and straight again, all at once.)
        const own = Math.min(1, Math.max(0, swing * 2 - 1)) * (1 - pump);
        if (own > 0) {
          const s0 = at(l.top, a);
          e.subVectors(at(l.end, c), s0).normalize();
          d.subVectors(at(l.mid, b), s0);
          d.addScaledVector(e, -d.dot(e));
          if (d.lengthSq() > 1e-10) h.normalize().lerp(d.normalize(), own * own * (3 - 2 * own));
        }
      }
      this.bend(l, g, h);
      if (l.side > 0 && s.both > 0.01 && this.haft.on) this.grasp(l, s.grip * arm, s.both * (1 - swing), arm, h);
      if (open > 0) {
        // The palm: fingers up, the heel of the hand driven out along the arm.
        at(l.end, a);
        at(l.slot, b);
        if (a.distanceToSquared(b) < 1e-8) continue;
        e.subVectors(b, a).normalize().lerp(h.copy(U).addScaledVector(F, 0.15).normalize(), open * 0.9).normalize().add(a);
        aim(l.end, a, b, p.copy(e));
      }
      const [points, flatly] = l.side < 0 ? [s.rt, s.rk] : [s.lt, s.lk];
      const held = (l.side > 0 ? 1 - s.both : 1) * Math.min(1, Math.hypot(points[0], points[1], points[2]));
      if (held > 0.01) {
        // (A staff lies along the fist, most else out past the thumb: whichever way it's hung there, its own y.)
        // (A sword is set in it at a slant: it's the blade itself that's to be pointed. The scenes made for the lighter ones
        // point them by the hand, and are left so.)
        lies(l.slot.getObjectByName('kinghilt') ?? (s.pump || s.edge > 0.5 ? l.slot.getObjectByName('hilt') : null) ?? l.slot.children[0] ?? l.slot, qw);
        e.set(0, 1, 0).applyQuaternion(qw);
        this.from(h.set(0, 0, 0), points, 1, g).normalize();
        turn(l.end, q.setFromUnitVectors(e, g).slerp(NONE, 1 - held));
        // (Rolled about that, so that the knuckles point as asked.)
        const flat = Math.min(1, Math.hypot(flatly[0], flatly[1], flatly[2])) * held;
        if (flat > 0.01) {
          h.set(1, 0, 0).applyQuaternion(lies(l.slot, qw));
          h.addScaledVector(g, -h.dot(g)).normalize();
          this.from(b.set(0, 0, 0), flatly, 1, e);
          e.addScaledVector(g, -e.dot(g));
          if (e.lengthSq() > 1e-4) turn(l.end, q.setFromAxisAngle(g, Math.atan2(c.crossVectors(h, e.normalize()).dot(g), h.dot(e)) * flat));
        }
      }
      if (l.side < 0 && s.both > 0.01) {
        lies(l.slot.children[0] ?? l.slot, qw);
        this.haft.way.set(0, 1, 0).applyQuaternion(qw);
        at(l.slot, this.haft.at);
        this.haft.on = true;
      }
    }
  }

  /** The other hand on what the first is holding, `far` along it (or as near to that as it can reach: it slides, as a hand
      does), its thumb the way the head is; `k` of the way there. `hint`: where that elbow goes. */
  private grasp(l: Limb & { slot: THREE.Object3D }, far: number, k: number, arm: number, hint: THREE.Vector3) {
    const { at: hold, way } = this.haft;
    const out = G1.copy(hint);
    const from = at(l.top, G2);
    const near = G3.subVectors(from, hold).dot(way);
    const off = Math.sqrt(Math.max(0, G3.lengthSq() - near * near));
    const room = Math.sqrt(Math.max(0, (REACH * arm) ** 2 - off * off));
    const spot = G4.copy(hold).addScaledVector(way, Math.min(near + room, Math.max(near - room, far)));
    const was = at(l.end, G5);
    for (let i = 0; i < 2; i++) {
      // (The hand first turned to it, then the arm brought so that the grip of it, and not the wrist, is where it's to be.)
      lies(l.slot, qw);
      e.set(0, 1, 0).applyQuaternion(qw);
      turn(l.end, q.setFromUnitVectors(e, way).slerp(NONE, 1 - k));
      const to = G3.copy(spot).sub(at(l.slot, a)).add(at(l.end, b));
      this.bend(l, to.lerp(was, i ? 0 : 1 - k), out);
      if (k < 1 && i === 0) break;
    }
  }

  private from(o: THREE.Vector3, w: Three, len: number, out: THREE.Vector3) {
    return out.copy(o).addScaledVector(L, w[0] * len).addScaledVector(U, w[1] * len).addScaledVector(F, w[2] * len);
  }

  /** Bend a limb to bring its end to `to`, its joint toward `hint`. */
  private bend(l: Limb, to: THREE.Vector3, hint: THREE.Vector3) {
    const s0 = at(l.top, a).clone();
    const m0 = at(l.mid, b);
    const e0 = at(l.end, e);
    const l1 = s0.distanceTo(m0);
    const l2 = m0.distanceTo(e0);
    const way = d.subVectors(to, s0);
    const far = way.length();
    if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) return;
    way.divideScalar(far);
    const dist = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, far));
    const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const elbow = p.copy(hint).addScaledVector(way, -hint.dot(way)).normalize().multiplyScalar(out).addScaledVector(way, along).add(s0).clone();
    aim(l.top, s0, m0, elbow);
    aim(l.mid, at(l.mid, a), at(l.end, b), to);
  }
}
