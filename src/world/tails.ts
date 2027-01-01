/* The long skirts of a coat on somebody who runs, lunges and spins in it. (For a body made whole: see MADE_WHOLE. What the rest wear
   is tied to their legs, in skirts.ts.) They hang from his belt on a ring of strings, open at the front, three lengths to a string;
   the model's tied to those. Each falls, is dragged at by the air, keeps something of the way it was cut, can't get far from the ones
   beside it, and is always on the outside of whatever leg's there: not pushed off it whichever way's shortest, which is how a knee
   comes through a coat, but out the way that string faces. */
import * as THREE from 'three';

const DOWN = 3;
const STEP = 1 / 60;
const MOST = 3;
const TURNS = 4;
const WEIGHT = 11;
/** How hard the air drags at it, and how soon it's as it was cut again, at the top and at the hem. */
const DRAG = 1.5;
const CUT = [26, 11, 6.5];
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
interface Strand {
  bones: THREE.Object3D[];
  /** Which way each of its bones runs, in the one above's. */
  ways: THREE.Vector3[];
  knots: Knot[];
  out: THREE.Vector3;
  /** How far it is to the next, at each knot (none: it's the last before the opening). */
  beside: number[];
}
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const d = new THREE.Vector3();
const n = new THREE.Vector3();
const side = new THREE.Vector3();
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const turn = new THREE.Quaternion();
const q = new THREE.Quaternion();
const on = new THREE.Quaternion();
const from = new THREE.Vector3();

export class Tails {
  private strands: Strand[] = [];
  private hips: THREE.Object3D;
  private legs: { from: THREE.Object3D; to: THREE.Object3D; r: [number, number]; a: THREE.Vector3; way: THREE.Vector3; long: number }[] = [];
  private left = 0;
  private fresh = true;
  private last = new THREE.Vector3();
  /** `shut`: it goes all the way round (a skirt, or a gown closed at the front), and isn't open there like a coat. */
  static of(body: THREE.Object3D, shut = false) {
    return body.getObjectByName('tail00') ? new Tails(body, shut) : null;
  }
  constructor(
    private body: THREE.Object3D,
    private shut: boolean,
  ) {
    this.hips = body.getObjectByName('hips')!;
    for (let i = 0; body.getObjectByName(`tail${i}0`); i++) {
      const bones = [0, 1, 2, 3].map((k) => body.getObjectByName(`tail${i}${k}`)!);
      const knots: Knot[] = [];
      const rest = new THREE.Vector3();
      for (let k = 0; k <= DOWN; k++) {
        rest.add(bones[k].position);
        knots.push({ p: new THREE.Vector3(), was: new THREE.Vector3(), rest: rest.clone(), long: k ? bones[k].position.length() : 0 });
      }
      this.strands.push({ bones, ways: [1, 2, 3].map((k) => bones[k].position.clone().normalize()), knots, out: new THREE.Vector3(rest.x, 0, rest.z).normalize(), beside: [] });
    }
    this.strands.forEach((s, i) => {
      const next = this.after(i);
      if (next) s.beside = s.knots.map((k, j) => k.rest.distanceTo(next.knots[j].rest));
    });
    for (const [f, t, r0, r1] of LEGS) {
      const [o, to] = [body.getObjectByName(f), body.getObjectByName(t)];
      if (o && to) this.legs.push({ from: o, to, r: [r0, r1], a: new THREE.Vector3(), way: new THREE.Vector3(), long: 1 });
    }
  }
  private after(i: number): Strand | undefined {
    return this.strands[i + 1] ?? (this.shut ? this.strands[0] : undefined);
  }
  /** One place on the cloth, kept outside his legs: how far it's to go, written into `d`. */
  private clear(p: THREE.Vector3, out: THREE.Vector3, k: number): boolean {
    let hit = false;
    d.set(0, 0, 0);
    for (const l of this.legs) {
      a.copy(p).sub(l.a);
      const t = a.dot(l.way) / l.long;
      if (t < -0.15 || t > 1.1) continue;
      const u = Math.min(1, Math.max(0, t));
      const r = (l.r[0] + (l.r[1] - l.r[0]) * u) * k;
      a.addScaledVector(l.way, -u * l.long);
      // (Out the way this part of it faces, square to the leg; and over the top of a thigh that's up.)
      n.copy(out);
      n.y += 0.35;
      n.addScaledVector(l.way, -n.dot(l.way)).normalize();
      side.crossVectors(l.way, n);
      const wide = a.dot(side);
      if (Math.abs(wide) >= r) continue;
      const short = Math.sqrt(r * r - wide * wide) - a.dot(n);
      if (short <= 0 || short > r * 3.2) continue;
      d.addScaledVector(n, short);
      hit = true;
    }
    return hit;
  }
  update(dt: number) {
    const { hips } = this;
    hips.updateWorldMatrix(true, false);
    hips.matrixWorld.decompose(at, turn, size);
    const k = size.x;
    for (const l of this.legs) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
      l.a.setFromMatrixPosition(l.from.matrixWorld);
      l.way.setFromMatrixPosition(l.to.matrixWorld).sub(l.a);
      l.long = Math.max(1e-4, l.way.length());
      l.way.multiplyScalar(1 / l.long);
    }
    // (Put somewhere else altogether: it comes with him.)
    if (!this.fresh && at.distanceTo(this.last) > 1.2) {
      c.copy(at).sub(this.last);
      for (const s of this.strands) for (const o of s.knots) {
        o.p.add(c);
        o.was.add(c);
      }
    }
    this.last.copy(at);
    const floor = this.body.getWorldPosition(c).y + 0.03;
    if (this.fresh) {
      for (const s of this.strands) for (const o of s.knots) o.was.copy(o.p.copy(o.rest).applyMatrix4(hips.matrixWorld));
      this.fresh = false;
    }
    this.left = Math.min(this.left + dt, STEP * MOST);
    while (this.left >= STEP) {
      this.left -= STEP;
      const slow = Math.exp(-DRAG * STEP);
      for (const s of this.strands) {
        for (let j = 1; j <= DOWN; j++) {
          const o = s.knots[j];
          b.copy(o.p).sub(o.was).multiplyScalar(slow);
          const fast = b.length() / STEP;
          if (fast > 14) b.multiplyScalar(14 / fast);
          o.was.copy(o.p);
          o.p.add(b);
          o.p.y -= WEIGHT * STEP * STEP;
          // (As it was cut, and hanging as that would from him as he stands now.)
          c.copy(o.rest).applyMatrix4(hips.matrixWorld);
          o.p.addScaledVector(c.sub(o.p), 1 - Math.exp(-CUT[j - 1] * STEP));
        }
      }
      for (let r = 0; r < TURNS; r++) this.settle(k, floor);
    }
    // And the model's bones along it.
    for (const s of this.strands) {
      s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(hips.matrixWorld);
      on.copy(turn);
      from.copy(s.knots[0].p);
      for (let j = 0; j < DOWN; j++) {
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
  private settle(k: number, floor: number) {
    for (const s of this.strands) s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(this.hips.matrixWorld);
    this.strands.forEach((s, i) => {
      const next = this.after(i);
      if (!next) return;
      for (let j = 1; j <= DOWN; j++) {
        const [x, y] = [s.knots[j].p, next.knots[j].p];
        c.copy(y).sub(x);
        const [far, want] = [Math.max(1e-5, c.length()), s.beside[j] * k];
        // (It folds, and hardly stretches.)
        const off = far > want * 1.12 ? far - want * 1.12 : far < want * 0.55 ? far - want * 0.55 : 0;
        if (off) {
          c.multiplyScalar((off / far) * 0.5);
          x.add(c);
          y.sub(c);
        }
      }
    });
    this.strands.forEach((s, i) => {
      const out = o1.copy(s.out).applyQuaternion(turn);
      const next = this.after(i);
      for (let j = 1; j <= DOWN; j++) {
        const o = s.knots[j];
        if (this.clear(o.p, out, this.heft)) o.p.addScaledVector(d, 0.7);
        // Between this knot and the one over it, and between it and the next string's: a knee's narrower than the gap.
        c.copy(o.p).add(s.knots[j - 1].p).multiplyScalar(0.5);
        if (this.clear(c, out, this.heft)) {
          o.p.addScaledVector(d, 0.6);
          if (j > 1) s.knots[j - 1].p.addScaledVector(d, 0.6);
        }
        if (next) {
          o2.copy(next.out).applyQuaternion(turn).add(out).normalize();
          for (const up of [0, 0.5]) {
            c.copy(o.p).add(next.knots[j].p).multiplyScalar(0.5);
            if (up) c.lerp(b.copy(s.knots[j - 1].p).add(next.knots[j - 1].p).multiplyScalar(0.5), up);
            if (this.clear(c, o2, this.heft)) {
              o.p.addScaledVector(d, 0.6);
              next.knots[j].p.addScaledVector(d, 0.6);
            }
          }
        }
        if (o.p.y < floor) o.p.y = floor;
      }
      // (No longer than it is.)
      for (let j = 1; j <= DOWN; j++) {
        const [x, o] = [s.knots[j - 1].p, s.knots[j]];
        c.copy(o.p).sub(x);
        const far = Math.max(1e-5, c.length());
        o.p.copy(x).addScaledVector(c, (o.long * k) / far);
      }
    });
  }
  private heft = 1;
}
const turnBy = new THREE.Quaternion();
const o1 = new THREE.Vector3();
const o2 = new THREE.Vector3();
