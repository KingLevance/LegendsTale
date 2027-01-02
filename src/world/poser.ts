/* Puts a figure into a stance (see stance.ts) after its clips have had their say: hips, trunk and head turned, and
   each arm and leg bent to bring its hand or foot to its place. Undone before the clips next run (a clip that holds
   still writes nothing, and would leave this on for good). */
import * as THREE from 'three';
import { clearOf, type Girth, outAt, shortOf, throughHim } from './girth';
import type { Footing, Land, Mood, Want } from './plant';
import { flat } from './quick';
import { SOLES } from './refit';
import type { Stance, Three } from './stance';
import { clasp } from './wrists';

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
const [G1, G2, G3, G4, G5, G6, G7, G8, G9, S0, ELBOW, WAY] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(() => new THREE.Vector3());
/** A turn's own four numbers. (Asked for by the front door each is a call, and so's each one put back, and then another to tell
    anybody who's listening; and nobody's listening to these. The two sums done with them here are done hundreds of times a
    frame, on a phone that runs all this a step at a time.) */
interface Raw {
  _x: number;
  _y: number;
  _z: number;
  _w: number;
}
/** `m` and then, on top of it, `n` (either may be `out`). */
function onto(m: Raw, n: Raw, out: Raw) {
  const { _x: ax, _y: ay, _z: az, _w: aw } = m;
  const { _x: bx, _y: by, _z: bz, _w: bw } = n;
  out._x = ax * bw + aw * bx + ay * bz - az * by;
  out._y = ay * bw + aw * by + az * bx - ax * bz;
  out._z = az * bw + aw * bz + ax * by - ay * bx;
  out._w = aw * bw - ax * bx - ay * by - az * bz;
}
/** One's numbers put to another, and nobody told. (A thing in the scene that's told works out its three angles over again, with
    seven sines and a square root: for every bone, twice a frame, and it's only ever by these four that anybody asks. It's put back as
    it was before the clips run, so the angles are never found to be wrong.) */
function set(to: Raw, as: Raw) {
  to._x = as._x;
  to._y = as._y;
  to._z = as._z;
  to._w = as._w;
}
/** The one below, as it's worked on: a bone, the thing it hangs from, and where the world has it and which way it lies. Turn
    one through three.js and all that hangs off it is worked out over again, hair, hat, coat and sword and all, for every one of
    the thirty turns it takes to put somebody in a stance; and with a dozen of them near you that was a third of the frame on a
    phone. So it's done on this, which is the bones a stance has to do with and nothing else, and put to the figure once. */
class Joint {
  at = new THREE.Vector3();
  lies = new THREE.Quaternion();
  size = new THREE.Vector3(1, 1, 1);
  /** All that hang from it, however far down. */
  under: Joint[] = [];
  /** Turned, or shifted, since it was read: to be put back to the figure (and undone after). */
  turned = false;
  moved = false;
  constructor(
    public o: THREE.Object3D,
    public on: Joint | null,
  ) {}
  read() {
    const { o, on } = this;
    this.turned = this.moved = false;
    if (!on) {
      // (Whatever size the figure is, or however it's squashed by a landing, that goes on over the top of all this.)
      o.matrixWorld.decompose(this.at, this.lies, this.size);
      return void this.size.set(1, 1, 1);
    }
    const { size, at, lies } = on;
    const { position: p, scale } = o;
    const { _x: x, _y: y, _z: z, _w: w } = lies as unknown as Raw;
    const px = p.x * size.x;
    const py = p.y * size.y;
    const pz = p.z * size.z;
    const tx = 2 * (y * pz - z * py);
    const ty = 2 * (z * px - x * pz);
    const tz = 2 * (x * py - y * px);
    this.at.x = at.x + px + w * tx + y * tz - z * ty;
    this.at.y = at.y + py + w * ty + z * tx - x * tz;
    this.at.z = at.z + pz + w * tz + x * ty - y * tx;
    onto(lies as unknown as Raw, o.quaternion as unknown as Raw, this.lies as unknown as Raw);
    this.size.x = size.x * scale.x;
    this.size.y = size.y * scale.y;
    this.size.z = size.z * scale.z;
  }
}
const at = (o: Joint, out: THREE.Vector3) => out.copy(o.at);

/** Which way a thing held in a hand (or the hand itself) lies in the world. */
const held = (hand: Joint, thing: THREE.Object3D, out: THREE.Quaternion) => {
  out.identity();
  for (let o: THREE.Object3D | null = thing; o && o !== hand.o; o = o.parent) out.premultiply(o.quaternion);
  return out.premultiply(hand.lies);
};

/** Turn a bone by `by` (a turn in the world) about its own joint. */
function turn(bone: Joint, by: THREE.Quaternion) {
  bone.turned = true;
  const { under } = bone;
  const raw = by as unknown as Raw;
  onto(raw, bone.lies as unknown as Raw, bone.lies as unknown as Raw);
  if (!under.length) return;
  const { _x: x, _y: y, _z: z, _w: w } = raw;
  const { x: ox, y: oy, z: oz } = bone.at;
  const xx = 1 - 2 * (y * y + z * z);
  const xy = 2 * (x * y - z * w);
  const xz = 2 * (x * z + y * w);
  const yx = 2 * (x * y + z * w);
  const yy = 1 - 2 * (x * x + z * z);
  const yz = 2 * (y * z - x * w);
  const zx = 2 * (x * z - y * w);
  const zy = 2 * (y * z + x * w);
  const zz = 1 - 2 * (x * x + y * y);
  for (let i = 0; i < under.length; i++) {
    const { at: p, lies } = under[i];
    onto(raw, lies as unknown as Raw, lies as unknown as Raw);
    const px = p.x - ox;
    const py = p.y - oy;
    const pz = p.z - oz;
    p.x = ox + xx * px + xy * py + xz * pz;
    p.y = oy + yx * px + yy * py + yz * pz;
    p.z = oz + zx * px + zy * py + zz * pz;
  }
}
const BY = new THREE.Quaternion();
/** Turn a bone to lie as `to` has it. (The turn from how it lies to that, in the one sum: a figure's a score of these a frame, and it was a
    copy, a turning back and a turn on top of that for each.) */
function face(bone: Joint, to: THREE.Quaternion) {
  const { _x: ax, _y: ay, _z: az, _w: aw } = to as unknown as Raw;
  const { _x: bx, _y: by, _z: bz, _w: bw } = bone.lies as unknown as Raw;
  const out = BY as unknown as Raw;
  out._x = ax * bw - aw * bx - ay * bz + az * by;
  out._y = ay * bw - aw * by - az * bx + ax * bz;
  out._z = az * bw - aw * bz - ax * by + ay * bx;
  out._w = aw * bw + ax * bx + ay * by + az * bz;
  turn(bone, BY);
}
/** A foot with its heel up by `by` more: over the ball of it, which stays where it's to be. */
function tipped(sole: { q: THREE.Quaternion; to: THREE.Vector3 }, place: THREE.Vector3, ball: THREE.Vector3, across: THREE.Vector3, by: number) {
  sole.q.premultiply(q.setFromAxisAngle(across, by));
  sole.to.copy(place).sub(b.copy(ball).applyQuaternion(sole.q));
}
/** A hand's place (from the shoulder at `from`) out to the side of him, if it's in him. The way he's leaning, that's: his trunk's own
    ways are TA, TU and TF. `more`: further, by so much. `hint`: the way its elbow's to go. Says if it had to be. */
function beside(girth: Girth, side: number, from: THREE.Vector3, to: THREE.Vector3, arm: number, more: number, hint: THREE.Vector3): boolean {
  const v = c.subVectors(to, from).divideScalar(arm);
  const x = v.dot(TA);
  const y = v.dot(TU);
  const z = v.dot(TF);
  clearOf(girth, side, v.set(x, y, z), more);
  const ox = v.x - x;
  const oz = v.z - z;
  if (Math.abs(ox) + Math.abs(oz) < 1e-3) return false;
  to.addScaledVector(TA, ox * arm).addScaledVector(TF, oz * arm);
  // (The elbow behind it, and not stuck out as well.)
  hint.addScaledVector(TF, -Math.min(1.5, 12 * Math.hypot(ox, oz)));
  return true;
}
/** A hand's place that's on him brought in till it is: nearer the middle of him, at the height it's at, by `k` of the way there. */
function settled(girth: Girth, side: number, from: THREE.Vector3, to: THREE.Vector3, arm: number, k: number) {
  const v = c.subVectors(to, from).divideScalar(arm);
  const x = girth.out + v.dot(TA) * side;
  const z = girth.on + v.dot(TF);
  const far = Math.hypot(x, z);
  const by = far - outAt(girth, -v.dot(TU), Math.atan2(z, Math.abs(x))) - girth.hand;
  if (by <= 0) return;
  to.addScaledVector(TA, ((-x * by * k) / far) * side * arm).addScaledVector(TF, ((-z * by * k) / far) * arm);
}
/** Which way an arm's elbow is, off the line from its shoulder to its hand at `end`. */
function ownWay(l: Limb & { side: number }, end: THREE.Vector3, out: THREE.Vector3) {
  const s0 = at(l.top, OWN1);
  const way = OWN2.subVectors(end, s0).normalize();
  at(l.mid, out).sub(s0);
  out.addScaledVector(way, -out.dot(way));
  // (One that's straight has no way of its own to fold.)
  return out.lengthSq() < 1e-6 ? elbowTo(way, l.side, l.top.on?.lies ?? l.top.lies, out) : out.normalize();
}
const [OWN, OWN1, OWN2] = [0, 1, 2].map(() => new THREE.Vector3());
/** Which way that arm's elbow is to go (`hint`), round the line from its shoulder to its hand, for the forearm to be clear of him as
    well: out from where it was going to be by as much as it takes. */
function roomy(girth: Girth, l: Limb & { side: number }, to: THREE.Vector3, hint: THREE.Vector3): boolean {
  const s0 = at(l.top, a);
  const m0 = at(l.mid, b);
  const l1 = s0.distanceTo(m0);
  const l2 = m0.distanceTo(at(l.end, c));
  const way = d.subVectors(to, s0);
  const far = Math.max(1e-4, way.length());
  way.divideScalar(far);
  const dist = Math.min(l1 + l2 - 1e-3, Math.max(0.27 * (l1 + l2), far));
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  if (out < 0.08 * l1) return false;
  hint.addScaledVector(way, -hint.dot(way)).normalize();
  const over = c.crossVectors(way, hint);
  // (Whichever way round that's out to his side. And not at all, the little that it's neither: one way or the other, there, it was both.)
  const aside = over.dot(TA) * l.side;
  const sure = Math.min(1, Math.abs(aside) * 4);
  if (aside < 0) over.negate();
  const arm = l1 + l2;
  e.copy(hint).multiplyScalar(out).addScaledVector(way, along);
  let short = 0;
  for (let n = 0; n < 3; n++) {
    p.copy(e).lerp(G2.copy(way).multiplyScalar(dist), n * 0.33);
    short = Math.max(short, shortOf(girth, (p.dot(TA) * l.side) / arm, -p.dot(TU) / arm, p.dot(TF) / arm, girth.fore));
  }
  if (short <= 0) return false;
  // (By as much as it's short, near enough: looked for any finer, there'd be ways it was found and ways it wasn't, side by side.)
  const by = Math.min(1.2, (1.3 * short * arm) / out) * Math.min(1, (out / l1 - 0.08) * 2.5) * sure;
  hint.multiplyScalar(Math.cos(by)).addScaledVector(over, Math.sin(by));
  return true;
}
/** As far as he'd lift an elbow for the sake of it, and as near as the one hand goes to the other. */
const ELBOWS = 0.96;
const NEXT = -0.14;
/** How far into him that arm'd be, with its hand there and its elbow that way. */
function into(girth: Girth, l: Limb & { side: number }, to: THREE.Vector3, hint: THREE.Vector3): number {
  const s0 = at(l.top, a);
  const m0 = at(l.mid, b);
  const l1 = s0.distanceTo(m0);
  const l2 = m0.distanceTo(at(l.end, c));
  const way = d.subVectors(to, s0);
  const far = Math.max(1e-4, way.length());
  way.divideScalar(far);
  const dist = Math.min(l1 + l2 - 1e-3, Math.max(0.27 * (l1 + l2), far));
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  e.copy(hint).multiplyScalar(Math.sqrt(Math.max(0, l1 * l1 - along * along))).addScaledVector(way, along);
  const arm = l1 + l2;
  let short = 0;
  for (let n = 0; n < 4; n++) {
    p.copy(e).lerp(G2.copy(way).multiplyScalar(dist), n / 3);
    short = Math.max(short, shortOf(girth, (p.dot(TA) * l.side) / arm, -p.dot(TU) / arm, p.dot(TF) / arm, 0));
  }
  return short;
}
/** Shift one, and all that hangs from it. */
function shift(bone: Joint, by: THREE.Vector3) {
  bone.moved = true;
  bone.at.add(by);
  for (let i = 0; i < bone.under.length; i++) bone.under[i].at.add(by);
}
/** Turn a bone so that what lay toward `was` lies toward `want` (both from its joint at `from`). */
function aim(bone: Joint, from: THREE.Vector3, was: THREE.Vector3, want: THREE.Vector3) {
  c.subVectors(was, from).normalize();
  d.subVectors(want, from).normalize();
  turn(bone, q.setFromUnitVectors(c, d));
}

/** `k` of the way from where a hand's to be (`to`, written over) to where it is, about its shoulder `at`: round on the end of the arm, as
    a hand goes, and not straight across (from low on one side to high on the other, that's through the shoulder itself). */
function arcing(to: THREE.Vector3, from: THREE.Vector3, at: THREE.Vector3, k: number) {
  const x = S1.subVectors(to, at);
  const y = S2.subVectors(from, at);
  const l = x.length();
  const m = y.length();
  const dot = l * m > 1e-8 ? x.dot(y) / (l * m) : 1;
  const all = Math.acos(Math.max(-1, Math.min(1, dot)));
  // (All but opposite: there's no saying round which side.)
  if (all < 0.05 || all > 2.9) return to.lerp(from, k);
  const s = Math.sin(all);
  const far = l + (m - l) * k;
  return to.copy(at).addScaledVector(x, (Math.sin(all * (1 - k)) / s / l) * far).addScaledVector(y, (Math.sin(all * k) / s / m) * far);
}

/** Which way an elbow points, with the hand off along `way` from its shoulder (into `out`; `trunk`: how the chest lies). Hanging, it's
    back, and a little out; and it goes round with the arm from there: held out in front it's under it, out to the side behind it, and
    put back behind him it's up. (Told a fixed way for every reach, there was always some reach that was straight along it, and there the
    elbow swung from one side of the arm to the other in a frame.) */
export function elbowTo(way: THREE.Vector3, side: number, trunk: THREE.Quaternion, out: THREE.Vector3) {
  const to = S1.copy(way).applyQuaternion(TRUNK.copy(trunk).invert());
  to.x *= side;
  out.copy(HUNG).applyQuaternion(ROUND.setFromUnitVectors(DOWN, to));
  // (Right up over his head, there's no telling by that: it's out.)
  const over = Math.min(1, Math.max(0, (to.y - 0.55) / 0.4));
  if (over > 0) out.lerp(OVER, over * over * (3 - 2 * over));
  out.x *= side;
  return out.applyQuaternion(trunk);
}
const S1 = new THREE.Vector3();
const S2 = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const HUNG = new THREE.Vector3(0.42, 0, -0.9);
const OVER = new THREE.Vector3(0.9, 0, 0.45);
const TRUNK = new THREE.Quaternion();
const ROUND = new THREE.Quaternion();

interface Limb {
  top: Joint;
  mid: Joint;
  end: Joint;
  /** How each of its two bones lies, to one running straight up its own y from joint to joint: none of them's quite true on a body
      that was made in one piece. */
  runs: [THREE.Quaternion, THREE.Quaternion];
}
const UP = new THREE.Vector3(0, 1, 0);
const trued = (...to: (THREE.Object3D | undefined)[]) => to.map((o) => (o && o.position.lengthSq() > 1e-9 ? new THREE.Quaternion().setFromUnitVectors(UP, o.position.clone().normalize()).invert() : new THREE.Quaternion())) as Limb['runs'];

/** The stances were set down for a stockier figure, whose hips are as far apart (leg's lengths, either side of the middle) as this:
    a foot at 0.32 was under its hip, or as good as. */
const STOCKY = 0.35;
const UNDER = 0.32;
/** How far down he can be put (leg's lengths) and only be standing. */
const UPRIGHT = 0.05;
/** How far to the side a foot goes on a figure whose hips are `near` apart, where the stance has it at `x`: under him it's under
    him still, and set wide it's as much wider than that as it was, less what the leg's leaner by. */
export function footing(x: number, near: number): number {
  const k = Math.min(1, near / STOCKY) ** 0.75;
  const far = Math.abs(x);
  return Math.sign(x) * (Math.min(far, UNDER) * k + Math.max(0, far - UNDER) * (0.35 + 0.65 * k));
}

/** How far down a stance has the hips. One that had them down a little had them no more than eased, on legs that short: on longer,
    the same share of a leg is a man with his knees giving. */
const EASED = 0.12;
export const sits = (drop: number, near: number) => (drop <= 0 || drop >= EASED || near >= STOCKY ? drop : drop * (drop / EASED) ** (1.5 * Math.min(1, (1 - near / STOCKY) * 2.4)));

const NONE = new THREE.Quaternion();
const HIGHER = new THREE.Vector3();
const OUT = new THREE.Matrix4();
const [LAY1, LAY2, LAY3] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
/** How far up toward the shin a foot goes, and down away from it (radians, from how it is stood). */
const BENDS = 0.56;
const POINTS = 0.84;
const HANG: Three = [0, 0, 0];
const lies3 = new THREE.Matrix4();
/** How long a foot is from the ankle to the ball of it (leg's lengths): what a raised heel lifts the ankle by. */
const BALL = 0.2;
/** As steep as he'll set a foot to (its rise by its run). */
const STEEP = 0.8;
const SLOPE: [number, number] = [0, 0];
/** How quick an arm is to get going (radians a second, each second). */
const GATHERS = 1000;
/** ...and as quick as it goes, flat out (radians a second). */
const FASTEST = 46;
/** How far out an ordinary man's shoulder is, in arm's lengths; and, for each bit further than that a broad one's is, how much further in
    he holds what he has in both hands, and how much further in front of him. */
const MIDDLING = 0.314;
const IN = 1.8;
const ON = 0.6;
/** How near its shoulder's full reach a second hand will go along what it's holding before it slides down it instead. */
const REACH = 0.96;
/** Half as thick as a leg is, and what's held with it (arm's lengths). */
const LEG = 0.19;
/** How near its hip a foot's picked up in a stride (leg's lengths). */
const FOLDED = 0.5;
/** ...and at the very nearest, down on his haunches: his calf's against his thigh. */
const SQUAT = 0.35;
/** ...and how much of its reach a leg comes to by degrees. */
const EASES = 0.012;
/** How far up off the ground his hips stay, whatever he's down there for (leg's lengths). */
const SEAT = 0.2;
/** How far into the ground a thing's let go (arm's lengths): the edge of it. */
const BITE = 0.05;
/** Every way there is, near enough: from the middle of a box to all over the faces of it. */
const ROUND_ABOUT = [-2, -1, 0, 1, 2].flatMap((x) => [-2, -1, 0, 1, 2].flatMap((y) => [-2, -1, 0, 1, 2].map((z) => new THREE.Vector3(x, y, z)))).filter((v) => Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) === 2).map((v) => v.normalize());
const ABOUT = new Float64Array(ROUND_ABOUT.flatMap((v) => v.toArray()));
/** The furthest points of a shape, every way. (Once for each there is, however many are carrying one.) */
const OUTSIDES = new WeakMap<THREE.BufferGeometry, THREE.Vector3[]>();
function outside(shape: THREE.BufferGeometry): THREE.Vector3[] {
  let it = OUTSIDES.get(shape);
  if (it) return it;
  // (Each place once, though there may be six triangles meet there.)
  const p = flat(shape.attributes.position, 3);
  const [places, met] = [[] as number[], new Set<number>()];
  for (let i = 0; i < p.length; i += 3) {
    const key = p[i] + p[i + 1] * 1.6180339887 + p[i + 2] * 2.7182818284;
    if (met.has(key)) continue;
    met.add(key);
    places.push(i);
  }
  OUTSIDES.set(shape, (it = furthest(places.length, (i, v) => v.fromArray(p, places[i])).map((i) => new THREE.Vector3().fromArray(p, places[i]))));
  return it;
}
/** Which of so many places (`read` gives each) are the furthest out, some way or other. */
function furthest(n: number, read: (i: number, v: THREE.Vector3) => THREE.Vector3): number[] {
  const v = new THREE.Vector3();
  const far = ROUND_ABOUT.map(() => -Infinity);
  const most = ROUND_ABOUT.map(() => 0);
  for (let i = 0; i < n; i++) {
    const { x, y, z } = read(i, v);
    for (let k = 0; k < far.length; k++) {
      const is = x * ABOUT[k * 3] + y * ABOUT[k * 3 + 1] + z * ABOUT[k * 3 + 2];
      if (is <= far[k]) continue;
      far[k] = is;
      most[k] = i;
    }
  }
  return n ? [...new Set(most)] : [];
}
/** All that of a thing made of any number of them, as the thing itself has it. (Light, and whatever else is seen through, lies on
    nothing.) What's going to be drawn in one with whoever's holding it is to have it noted beforehand, as its `userData.outline`. */
export function outlined(of: THREE.Object3D): THREE.Vector3[] {
  const all: THREE.Vector3[] = [];
  // (Each part by where it is on the one before it: nothing above the thing itself has to be asked where it is.)
  const over = (o: THREE.Object3D, m: THREE.Matrix4) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && !(mesh.material as THREE.Material).transparent && mesh.geometry.attributes.position) for (const p of outside(mesh.geometry)) all.push(p.clone().applyMatrix4(m));
    for (const c of o.children) over(c, new THREE.Matrix4().compose(c.position, c.quaternion, c.scale).premultiply(m));
  };
  over(of, new THREE.Matrix4());
  return all;
}
const LIFTS = new THREE.Vector3();
/** The way that's up, as it was before what `lowest` last turned them by was: how high each is after it is how far along this it was. */
const LOWEST = new THREE.Vector3();
/** Which of these is the lowest, once they've all been turned by that. */
function lowest(all: THREE.Vector3[], by: THREE.Quaternion): number {
  const { x, y, z } = LOWEST.set(0, 1, 0).applyQuaternion(BACK.copy(by).invert());
  let is = 0;
  let low = Infinity;
  for (let i = 0; i < all.length; i++) {
    const p = all[i];
    const high = p.x * x + p.y * y + p.z * z;
    if (high >= low) continue;
    low = high;
    is = i;
  }
  return is;
}
const BACK = new THREE.Quaternion();
/** How far round `axis` (the short way) something at `v`, `low` up, is turned to be `high` up; and Infinity, if that way it never is. */
function raises(axis: THREE.Vector3, v: THREE.Vector3, low: number, high: number): number {
  const along = axis.dot(v) * axis.y;
  const s = LIFTS.crossVectors(axis, v).y;
  const [h, want] = [low - along, high - along];
  const far = Math.hypot(h, s);
  if (far < Math.abs(want) || far < 1e-6) return Infinity;
  const [is, up] = [Math.atan2(h, s), Math.asin(want / far)];
  const [i, j] = [up - is, Math.PI - up - is].map((t) => Math.atan2(Math.sin(t), Math.cos(t)));
  return Math.abs(i) < Math.abs(j) ? i : j;
}
export class Poser {
  /** All of it, from the figure itself down, each after what it hangs from. */
  private all: Joint[] = [];
  private bones: Joint[] = [];
  private kept: { q: THREE.Quaternion; p: THREE.Vector3 }[] = [];
  private on = false;
  private hips?: Joint;
  private spine?: Joint;
  private chest?: Joint;
  private head?: Joint;
  private arms: (Limb & { slot: Joint; side: number })[] = [];
  private legs: (Limb & { side: number })[] = [];
  /** Where the right hand's grip is, and the way what's in it lies: for the left to take hold of as well. */
  private haft = { at: new THREE.Vector3(), way: new THREE.Vector3(), on: false };
  private soles = [0, 1].map(() => ({ at: new THREE.Vector3(), q: new THREE.Quaternion(), to: new THREE.Vector3(), out: 0, up: 0 }));
  /** How high its ankles are, stood flat (as the hips' own parent has it). */
  private flat?: number;
  private low = 0;
  /** How far out he goes, where his arms hang. */
  private girth?: Girth;
  /** ...and how far his toes go on past them. */
  private tip = 0;
  /** The ball of each foot, from its ankle, as the foot has it; and how high that is, stood flat. */
  private balls: THREE.Vector3[] = [];
  /** The way each foot points, as it has it; and how square that is to its shin, at rest (radians from the shin's way down). */
  private fores: THREE.Vector3[] = [];
  private square: number[] = [];
  private fist = new THREE.Quaternion();
  private setIn = new THREE.Quaternion();
  private stuck = new THREE.Quaternion();
  private stick = new THREE.Vector3();
  private wants: Want[] = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, down: false, high: 0 }));
  private ground = { x: 0, z: 0, ox: 0, oz: 0 };

  constructor(
    private root: THREE.Object3D,
    body: THREE.Object3D,
  ) {
    const known = new Map<THREE.Object3D, Joint>();
    const joint = (o: THREE.Object3D): Joint => {
      const has = known.get(o);
      if (has) return has;
      const it = new Joint(o, o === root || !o.parent ? null : joint(o.parent));
      known.set(o, it);
      this.all.push(it);
      for (let on = it.on; on; on = on.on) on.under.push(it);
      return it;
    };
    const f = (n: string) => {
      const o = body.getObjectByName(n);
      return o && joint(o);
    };
    this.hips = f('hips');
    this.spine = f('spine');
    this.chest = f('chest');
    this.head = f('head');
    for (const [s, side] of [['r', -1], ['l', 1]] as const) {
      const [top, mid, end, slot] = [f(`upperarm${s}`), f(`lowerarm${s}`), f(`hand${s}`), f(`handslot${s}`)];
      if (top && mid && end) this.arms.push({ top, mid, end, slot: slot ?? end, side, runs: trued(mid.o, body.getObjectByName(`wrist${s}`) ?? end.o) });
      const [lt, lm, le] = [f(`upperleg${s}`), f(`lowerleg${s}`), f(`foot${s}`)];
      if (lt && lm && le) this.legs.push({ top: lt, mid: lm, end: le, side, runs: trued(lm.o, le.o) });
    }
    for (const o of [this.hips, this.spine, this.chest, this.head, ...this.arms.flatMap((l) => (l.slot === l.end ? [l.top, l.mid, l.end] : [l.top, l.mid, l.end, l.slot])), ...this.legs.flatMap((l) => [l.top, l.mid, l.end])]) if (o) this.bones.push(o);
    this.kept = this.bones.map(() => ({ q: new THREE.Quaternion(), p: new THREE.Vector3() }));
    const soles = body.getObjectByName(SOLES)?.userData;
    this.flat = soles?.flat;
    this.low = soles?.low ?? 0;
    this.girth = soles?.girth ?? undefined;
    this.tip = soles?.tip ?? 0;
    this.toes = this.legs.map((l) => body.getObjectByName(`toes${l.side > 0 ? 'l' : 'r'}`));
    this.balls = this.legs.map((l) => (soles?.balls as THREE.Vector3[] | undefined)?.[l.side > 0 ? 0 : 1] ?? new THREE.Vector3());
    this.fores = this.legs.map((l) => (soles?.fore as THREE.Vector3[] | undefined)?.[l.side > 0 ? 0 : 1] ?? new THREE.Vector3(0, 0, 1));
    this.square = this.legs.map((l) => (soles?.square as number[] | undefined)?.[l.side > 0 ? 0 : 1] ?? Math.PI / 2);
  }

  /** An arm left as it was, but for being let into him: out as far as the side of him is. */
  private keepOff(girth: Girth, l: Limb & { slot: Joint; side: number }) {
    const s0 = at(l.top, a);
    const m0 = at(l.mid, b);
    const to = at(l.end, g);
    const arm = s0.distanceTo(m0) + m0.distanceTo(to);
    ownWay(l, to, h);
    let moved = beside(girth, l.side, at(l.top, d), to, arm, this.room(l, arm), h);
    moved = this.offFace(girth, l, to, arm) || moved;
    if (!roomy(girth, l, to, h) && !moved) return;
    const bare = l.slot !== l.end && !l.slot.o.children.length;
    if (bare) this.stuck.copy(l.mid.lies).invert().multiply(l.end.lies);
    this.bend(l, to, h, 1);
    if (bare) face(l.end, qp.copy(l.mid.lies).multiply(this.stuck));
  }

  /** What's in his fist turned about it, till neither end of it's in him: whichever the blow, and however he's made. (What's behind the
      one hand of a spear went in at his chest at the end of every sweep, and a knife brought up over his head went through it.) */
  private swingClear(girth: Girth, l: Limb & { slot: Joint; side: number }, arm: number, leans: number, joint = l.end) {
    const ends = this.endsOf(l.slot.o);
    const thing = l.slot.o.children[0];
    const size = (l.slot.on?.size.y ?? 1) / arm;
    const { limbs } = this.lengths.get(l.slot.o)!;
    if (limbs) {
      // (A bow's across his hand, and not along it, and comes back toward him at both ends of it: each by itself, then, and again.)
      for (let n = 0; n < 4; n++) {
        held(l.slot, thing, qw);
        const way = e.copy(limbs[n % 2]).applyQuaternion(qw);
        const long = way.length();
        this.clear(girth, l, arm, 1, joint, way.divideScalar(long), 0, long * size);
      }
      return;
    }
    const tail = Math.max(0, ends[0] * size);
    const tip = Math.max(0, ends[1] * size);
    if (tail < 0.16 && tip < 0.16) return;
    held(l.slot, thing, qw);
    this.clear(girth, l, arm, leans, joint, e.set(0, 1, 0).applyQuaternion(qw), tail, tip);
  }
  /** One that goes on `way` from his fist by so much, and back from it by so much. */
  private clear(girth: Girth, l: Limb & { slot: Joint; side: number }, arm: number, leans: number, joint: Joint, way: THREE.Vector3, tail: number, tip: number) {
    const from = h.subVectors(at(l.slot, a), at(l.top, b)).divideScalar(arm);
    const x = girth.out + from.dot(TA) * l.side;
    const down = -from.dot(TU);
    const z = girth.on + from.dot(TF);
    const to = g.copy(way);
    const [by, out] = [this.byEnds, this.outward];
    for (let n = 0; n < 3; n++) {
      throughHim(girth, x, down, z, to.dot(TA) * l.side, -to.dot(TU), to.dot(TF), tail, tip, leans, by, out);
      let turns = by[1] - by[0];
      if (turns) to.addScaledVector(TA, out.x * l.side * turns).addScaledVector(TF, out.z * turns).normalize();
      turns += this.offHead(girth, l, to, tail, tip, arm);
      turns += this.offLegs(l, to, tail, tip, arm);
      if (Math.abs(turns) < 0.01) break;
    }
    if (to.dot(way) < 0.99999) turn(joint, q.setFromUnitVectors(way, to));
  }
  /** A hand with something in it brought no nearer his head than there's room for the both of them. (An empty one may well be there on
      purpose: it's a hat it's after, or his brow.) Says if it had to be moved. */
  private offFace(girth: Girth, l: { slot: Joint; end: Joint }, to: THREE.Vector3, arm: number): boolean {
    const { head } = girth;
    if (!head || !this.head || l.slot === l.end || !l.slot.o.children.length) return false;
    const { at: neck, lies, size } = this.head;
    const off = b.copy(head.mid).multiply(size).applyQuaternion(lies).add(neck).sub(to).negate();
    const has = off.length();
    const r = (head.half.x * size.x + head.half.y * size.y + head.half.z * size.z) / 3 + Math.min(0.34 * arm, Math.max(0.1 * arm, this.endsOf(l.slot.o)[2] * (l.slot.on?.size.y ?? 1)));
    if (has >= r || has < 1e-3) return false;
    to.addScaledVector(off, r / has - 1);
    return true;
  }
  private byEnds: [number, number] = [0, 0];
  private outward = new THREE.Vector3();
  /** The same, for his head: which is as good as an egg. */
  private offHead(girth: Girth, l: Limb & { slot: Joint }, way: THREE.Vector3, tail: number, tip: number, arm: number) {
    const { head } = girth;
    if (!head || !this.head) return 0;
    const { at: neck, lies, size } = this.head;
    const mid = b.copy(head.mid).multiply(size).applyQuaternion(lies).add(neck).sub(at(l.slot, a)).negate().divideScalar(arm);
    const r = ((head.half.x * size.x + head.half.y * size.y + head.half.z * size.z) / 3) / arm + 0.03;
    const near = Math.min(tip, Math.max(-tail, -mid.dot(way)));
    if (Math.abs(near) < 0.12) return 0;
    const off = mid.addScaledVector(way, near);
    const has = off.length();
    if (has >= r || has < 1e-3) return 0;
    const turns = Math.min(0.9, (r - has) / Math.abs(near)) * Math.sign(near);
    way.addScaledVector(off, turns / has).normalize();
    return turns;
  }
  /** ...and for either leg, above the knee and below it, wherever he's put them. */
  private offLegs(l: Limb & { slot: Joint; side: number }, way: THREE.Vector3, tail: number, tip: number, arm: number) {
    const hand = l.slot.at;
    // (Not down as far as them at either end: and that's nearly always.)
    if (hand.y - Math.max(-tail * way.y, tip * way.y, tail * way.y, -tip * way.y) * arm > this.legs[0]?.top.at.y) return 0;
    let all = 0;
    for (const leg of this.legs)
      for (let n = 0; n < 2; n++) {
        const [from, to] = n ? [leg.mid.at, leg.end.at] : [leg.top.at, leg.mid.at];
        // (The nearest the one line comes to the other: `s` along the thing, `t` along the bone.)
        const bone = a.subVectors(to, from).divideScalar(arm);
        const off = b.subVectors(hand, from).divideScalar(arm);
        const [bb, wb, wo, bo] = [bone.lengthSq(), way.dot(bone), way.dot(off), bone.dot(off)];
        const flat = bb - wb * wb;
        let t = flat > 1e-4 ? Math.min(1, Math.max(0, (bo - wb * wo) / flat)) : 0.5;
        const s = Math.min(tip, Math.max(-tail, t * wb - wo));
        t = Math.min(1, Math.max(0, (bo + s * wb) / bb));
        if (Math.abs(s) < 0.2) continue;
        off.addScaledVector(way, s).addScaledVector(bone, -t);
        const has = off.length();
        if (has >= LEG) continue;
        // (Through the very middle of it, it goes out to his own side.)
        off.addScaledVector(TA, l.side * 0.04).normalize();
        const turns = Math.min(0.6, (LEG - has) / Math.abs(s)) * Math.sign(s);
        way.addScaledVector(off, turns).normalize();
        all += Math.abs(turns);
      }
    return all;
  }
  /** What's in his hand kept up out of the ground, all round the outside of it: tipped up, or rolled over, whichever's the less, till
      it's lying on it. (A blow brought down on the ground stops there. They were made for shorter legs, and a hand that much nearer it:
      a hammer went in to the end of its shaft. And whoever fell with a thing in his hand fell on it, and it went through.) */
  private overGround(l: Limb & { slot: Joint }, arm: number): boolean {
    const size = l.slot.on?.size.y ?? 1;
    const out = this.outlineOf(l.slot.o);
    const from = at(l.slot, a);
    const least = O.y - this.lifted - from.y - BITE * arm;
    if (out.far * size < -least) return false;
    // (The box that's round it, as it lies: clear of the ground, so's all of it, and that's nearly always.)
    const thing = l.slot.o.children[0];
    held(l.slot, thing, qw);
    const up = d.set(0, 1, 0).applyQuaternion(q.copy(qw).invert()).multiply(thing.scale);
    const at0 = b.copy(thing.position).applyQuaternion(l.slot.lies).y + up.dot(out.mid);
    if ((at0 - Math.abs(up.x) * out.half.x - Math.abs(up.y) * out.half.y - Math.abs(up.z) * out.half.z) * size >= least) return false;
    for (let n = 0; n < 5; n++) {
      const of = l.slot.o.children[0];
      held(l.slot, of, qw);
      const hold = b.copy(of.position).multiplyScalar(size).applyQuaternion(l.slot.lies);
      // (How high each of them is, first: it's seldom there's more to be known.)
      const high = HIGHER.set(0, 1, 0).applyQuaternion(q.copy(qw).invert()).multiply(of.scale).multiplyScalar(size);
      let down = Infinity;
      for (let i = 0; i < out.at.length; i++) {
        const p = out.at[i];
        const up = p.x * high.x + p.y * high.y + p.z * high.z;
        if (up < down) down = up;
      }
      if (down + hold.y >= least - 0.01 * arm) return n > 0;
      OUT.compose(hold, qw, HIGHER.copy(of.scale).multiplyScalar(size));
      for (let i = 0; i < out.at.length; i++) out.now[i].copy(out.at[i]).applyMatrix4(OUT);
      const i = lowest(out.now, NONE);
      const low = out.now[i].y;
      const way = g.set(0, 1, 0).applyQuaternion(qw);
      // (Straight up or down, there's no saying which way it tips: ahead of him.)
      const tips = d.crossVectors(way, UP);
      if (tips.lengthSq() < 0.01) tips.crossVectors(F, UP).multiplyScalar(-Math.sign(way.y));
      const [tip, roll] = [raises(tips.normalize(), out.now[i], low, least), raises(way, out.now[i], low, least)];
      // (What's got up off the one end is let down on the other: it's the one that leaves all of it the least far in.)
      const tipped = Number.isFinite(tip) ? out.now[lowest(out.now, q.setFromAxisAngle(tips, tip))].dot(LOWEST) : -Infinity;
      const rolled = Number.isFinite(roll) ? out.now[lowest(out.now, qp.setFromAxisAngle(way, roll))].dot(LOWEST) : -Infinity;
      const best = Math.min(least, Math.max(tipped, rolled));
      if (best < low + 0.005 * arm) return n > 0;
      const rolls = rolled >= best && (tipped < best || Math.abs(roll) < Math.abs(tip));
      turn(l.slot, rolls ? qp : q);
    }
    return true;
  }
  /** The outside of what's in a hand: the furthest points of it every way, as it has them itself; and how far the furthest is from the
      hand. (Gone over once, when it's put there.) */
  private outlines = new Map<THREE.Object3D, { of: THREE.Object3D; at: THREE.Vector3[]; now: THREE.Vector3[]; mid: THREE.Vector3; half: THREE.Vector3; far: number }>();
  private outlineOf(slot: THREE.Object3D) {
    const of = slot.children[0];
    let it = this.outlines.get(slot);
    if (it?.of === of) return it;
    it = { of, at: [], now: [], mid: new THREE.Vector3(), half: new THREE.Vector3(), far: 0 };
    const v = new THREE.Vector3();
    // (Those of all its parts together, and then only what's outside of the lot.)
    const all = (of.userData.outline as THREE.Vector3[] | undefined) ?? outlined(of);
    it.at.push(...furthest(all.length, (i, to) => to.copy(all[i])).map((i) => all[i]));
    for (const p of it.at) it.far = Math.max(it.far, v.copy(p).multiply(of.scale).applyQuaternion(of.quaternion).add(of.position).length());
    it.now = it.at.map((p) => p.clone());
    const box = new THREE.Box3().setFromPoints(it.at);
    if (it.at.length) {
      box.getCenter(it.mid);
      box.getSize(it.half).multiplyScalar(0.5);
    }
    this.outlines.set(slot, it);
    return it;
  }
  /** How far what's in a hand goes on behind it, down its own length, and ahead of it. (Gone over once, when it's put there: but where
      along it he has hold of it is another matter, and that's as it is now.) */
  private lengths = new Map<THREE.Object3D, { of: THREE.Object3D; least: number; most: number; guard: number; limbs?: THREE.Vector3[] }>();
  private ends: [number, number, number] = [0, 0, 0];
  private endsOf(slot: THREE.Object3D): [number, number, number] {
    const of = slot.children[0];
    let it = this.lengths.get(slot);
    if (it?.of !== of) {
      it = { of, least: 0, most: 0, guard: 0 };
      of.updateWorldMatrix(true, true);
      const back = new THREE.Matrix4().copy(of.matrixWorld).invert();
      const m = new THREE.Matrix4();
      const v = new THREE.Vector3();
      const hold = this.along(of) / of.scale.y;
      of.traverse((o) => {
        const p = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry.attributes.position : null;
        if (!p) return;
        m.multiplyMatrices(back, o.matrixWorld);
        for (let i = 0; i < p.count; i += Math.max(1, Math.floor(p.count / 300))) {
          const { x, y, z } = v.fromBufferAttribute(p, i).applyMatrix4(m);
          it!.least = Math.min(it!.least, y);
          it!.most = Math.max(it!.most, y);
          if (Math.abs(y - hold) < 0.16 / of.scale.y) it!.guard = Math.max(it!.guard, Math.hypot(x, z));
        }
      });
      const box = this.outlineOf(slot);
      if (box.half.x > 1.6 * box.half.y && box.half.x > 2 * box.half.z) {
        const by = (way: number) => box.at.reduce((far, p) => (p.x * way > far.x * way ? p : far));
        it.limbs = [1, -1].map((way) => by(way).clone().multiply(of.scale).add(v.copy(of.position).applyQuaternion(qp.copy(of.quaternion).invert())));
      }
      this.lengths.set(slot, it);
    }
    const here = this.along(of);
    this.ends[0] = here - it!.least * of.scale.y;
    this.ends[1] = it!.most * of.scale.y - here;
    this.ends[2] = it!.guard * of.scale.y;
    return this.ends;
  }
  /** Where along a thing the hand is. */
  private along(of: THREE.Object3D) {
    return -UP.dot(G4.copy(of.position).applyQuaternion(qp.copy(of.quaternion).invert()));
  }
  /** How much more room a hand's to have at his side for what's in it: the breadth of a sword's guard, say. */
  private room(l: { slot: Joint; end: Joint }, arm: number) {
    if (l.slot === l.end || !l.slot.o.children.length) return 0;
    return Math.min(0.16, Math.max(0.05, (0.7 * this.endsOf(l.slot.o)[2] * (l.slot.on?.size.y ?? 1)) / arm - 0.05));
  }

  /** Back as the clips left it. */
  undo() {
    if (!this.on) return;
    this.on = false;
    for (let i = 0; i < this.bones.length; i++) {
      const { o, turned, moved } = this.bones[i];
      if (turned) set(o.quaternion as unknown as Raw, this.kept[i].q as unknown as Raw);
      if (moved) o.position.copy(this.kept[i].p);
    }
  }

  /** How far up off the ground whoever's laid him down has had to lift him (metres): it's that much lower than his own feet are. */
  raised = 0;
  /** ...and by his own measure, as all of this is worked out: a giant's metre isn't one of those. */
  private lifted = 0;
  /** (Where everything on the figure is in the world is left to be worked out once, when it's drawn: whoever wants to know of any of it
      before then asks for that bone.)
      `flung`: how far each hand's been carried from where it's put by its own weight (the right, the left; arm's lengths).
      `feet`: where his feet are, if they're to be kept there (see plant.ts). */
  apply(s: Stance, flung?: [Three, Three], feet?: { it: Footing; dt: number; mood: Mood } | null) {
    if (!this.hips || !this.spine || this.legs.length < 2 || this.arms.length < 2) return;
    for (let i = 0; i < this.bones.length; i++) {
      const { q: turned, p: placed } = this.kept[i];
      const { quaternion, position } = this.bones[i].o;
      set(turned as unknown as Raw, quaternion as unknown as Raw);
      placed.x = position.x;
      placed.y = position.y;
      placed.z = position.z;
    }
    this.on = true;
    const root = this.root;
    root.updateWorldMatrix(true, false);
    for (let i = 0; i < this.all.length; i++) this.all[i].read();
    const m = root.matrixWorld;
    L.setFromMatrixColumn(m, 0).normalize();
    U.setFromMatrixColumn(m, 1).normalize();
    F.setFromMatrixColumn(m, 2).normalize();
    this.lifted = this.raised ? this.raised / Math.max(1e-3, a.setFromMatrixColumn(m, 1).length()) : 0;
    O.setFromMatrixPosition(m);
    const leg = this.legs[0];
    const long = at(leg.top, a).distanceTo(at(leg.mid, b)) + b.distanceTo(at(leg.end, c));
    // (Where the soles are now, as the clip stands them: flat, and that far off the floor.)
    for (let i = 0; i < 2; i++) {
      at(this.legs[i].end, this.soles[i].at);
      this.soles[i].q.copy(this.legs[i].end.lies);
    }
    // The hips.
    const near = Math.abs(at(leg.top, a).sub(at(this.legs[1].top, b)).dot(L)) / (2 * long);
    if (s.drop && s.walk < 1) shift(this.hips, a.copy(U).multiplyScalar(-sits(s.drop, near) * (1 - s.walk) * long));
    if (s.sink && s.walk > 0) shift(this.hips, a.copy(U).multiplyScalar(-s.sink * s.walk * long));
    if (s.hip) turn(this.hips, q.setFromAxisAngle(U, s.hip));
    // (Bent right over, it's from the hips: a back has only so much in it.)
    const bows = Math.sign(s.lean) * Math.max(0, Math.abs(s.lean) - (s.lean > 0 ? 0.5 : 0.35)) * (1 - s.walk);
    if (bows) turn(this.hips, q.setFromAxisAngle(L, bows));
    // The trunk, half at the waist and half at the chest; the head.
    for (let i = 0; i < 2; i++) {
      const bone = i ? this.chest : this.spine;
      if (!bone) continue;
      // (Three turns about the one point, made one: everything from there up goes with each.)
      if (s.twist || s.lean || s.tip) turn(bone, q.setFromAxisAngle(U, s.twist * 0.5).premultiply(qw.setFromAxisAngle(L, (s.lean - bows) * 0.5)).premultiply(qp.setFromAxisAngle(F, s.tip * 0.5)));
    }
    if (this.head && (s.look || s.nod)) turn(this.head, q.setFromAxisAngle(U, s.look).premultiply(qw.setFromAxisAngle(L, s.nod)));
    if (s.walk < 0.999 || s.sink || s.rh || s.lh) {
      const floor = this.flat === undefined ? undefined : this.flat * (this.hips.on?.size.y ?? 1);
      let short = 0;
      let slack = 1;
      let tall = Infinity;
      for (let i = 0; i < 2; i++) {
        const l = this.legs[i];
        const w = l.side < 0 ? s.rf : s.lf;
        const sole = this.soles[i];
        const lift = floor ?? b.subVectors(sole.at, O).dot(U);
        const high = l.side < 0 ? s.rh : s.lh;
        if (high) {
          // (By no more than there's room for under his hip, with the knee folded: put up to it, the thigh has nowhere to be.)
          const room = at(l.top, b).distanceTo(at(l.end, c)) / long - FOLDED;
          const by = Math.max(0, high * s.walk);
          sole.at.addScaledVector(U, (room > 1e-3 ? room * (1 - Math.exp(-by / room)) : 0) * long);
        }
        const g = sole.to;
        // On the floor, or hanging from the hip.
        // (Its heel up: over the ball of the foot, which stays where it was.)
        const bent = (l.side < 0 ? s.rb : s.lb) * (1 - s.walk);
        const up = bent > 0 ? Math.sin(bent) * BALL : 0;
        const on = bent > 0 ? (1 - Math.cos(bent)) * BALL : 0;
        const x = footing(w[0], near);
        sole.up = bent;
        // (Set well out to the side, or back with the weight on it, a foot's turned out: nobody stands in a lunge with both pointing
        // the way he's looking.)
        sole.out = l.side * (1 - s.walk) * (1 - s.hang) * Math.max(0, 1 - Math.abs(bent) * 2) * Math.min(0.6, Math.max(0, x * l.side - 0.2) * 1.5 + Math.max(0, -w[2] - 0.16) * 1.1) + s.turns * (1 - s.walk) * (1 - s.hang);
        g.copy(O).addScaledVector(L, x * long).addScaledVector(F, (w[2] + on) * long).addScaledVector(U, lift + (w[1] + up) * long);
        if (s.hang > 0) g.lerp(this.from(at(l.top, a), HANG, long, e).addScaledVector(L, footing(w[0], near * 1.6) * long).addScaledVector(U, w[1] * long).addScaledVector(F, w[2] * long), s.hang);
        if (s.walk > 0) g.lerp(sole.at, s.walk);
        // (How far out of his reach that is.)
        const off = b.subVectors(g, at(l.top, a));
        const down = -off.dot(U);
        const aside = off.lengthSq() - down * down;
        const spare = Math.sqrt(Math.max(0, (0.993 * long) ** 2 - aside)) - down;
        short = Math.max(short, -spare * (1 - s.hang));
        slack = Math.min(slack, spare);
        tall = Math.min(tall, down);
      }
      // (Then he gets down to it: a foot a long way off isn't left hanging in the air over the place. And stood up, he's stood up: his
      // weight on a leg that's all but straight, and not on two that are nearly.)
      const up = Math.max(0, slack - 0.004 * long) * (1 - s.walk) * (1 - s.hang) * Math.max(0, 1 - Math.abs(s.drop) / UPRIGHT);
      // (But not to sit on it: further out than his leg would go from there, it's the foot that comes in.)
      const room = Math.max(1e-4, 0.5 * (tall - SEAT * long));
      if (short > room) short = room * (2 - Math.exp(1 - short / room));
      if (short > 1e-4 || up > 1e-4) shift(this.hips, a.copy(U).multiplyScalar(up - short));
      for (let i = 0; i < 2; i++) {
        const l = this.legs[i];
        const sole = this.soles[i];
        if (sole.out) sole.q.premultiply(q.setFromAxisAngle(U, sole.out));
        const off = b.subVectors(sole.to, at(l.top, a));
        const down = off.dot(U);
        const aside = off.addScaledVector(U, -down).length();
        const most = Math.sqrt(Math.max(0, (0.993 * long) ** 2 - down * down));
        if (aside > most && s.hang < 1) sole.to.addScaledVector(off, (most / aside - 1) * (1 - s.hang));
        // (The knee goes the way the toes do.)
        const own = 1 - s.hang;
        h.set(1, 0, 0).applyQuaternion(sole.q).cross(U).multiplyScalar(0.7 * own).addScaledVector(F, 1 - 0.7 * own).addScaledVector(L, 0.12 * l.side * s.hang).addScaledVector(U, 0.1 * s.hang);
        if (h.dot(F) < 0) h.copy(F);
        this.kneel(l, sole.to, h);
        if (s.hang < 1) {
          qw.copy(l.end.lies).slerp(sole.q, 1 - s.hang);
          face(l.end, qw);
        }
        if (sole.up) turn(l.end, q.setFromAxisAngle(e.copy(L).applyAxisAngle(U, s.hip * s.hang + sole.out), sole.up));
        this.ease(l, i, h, s.walk < 0.5 && s.hang < 0.5 && (l.side < 0 ? s.rf : s.lf)[1] < 0.04 ? 1 : 0);
      }
    }
    if (feet) this.plant(feet.it, feet.dt, feet.mood, long);
    // (Near enough to be looked at, his arms are kept out of the sides of him: see girth.ts.)
    const girth = feet && this.girth;
    if (s.back > 0 || girth) {
      const [r, l] = [this.arms[0], this.arms[1]];
      TA.subVectors(at(l.top, a), at(r.top, b)).normalize();
      TU.addVectors(a, b).multiplyScalar(0.5).sub(at(this.hips, c));
      TU.addScaledVector(TA, -TU.dot(TA)).normalize();
      TF.crossVectors(TA, TU);
    }
    this.haft.on = false;
    if (s.both <= 0.01) [this.lets, this.lift, this.slid] = [1, 0, 0];
    for (const l of this.arms) {
      const w = l.side < 0 ? s.r : s.l;
      const open = l.side < 0 ? s.rp : s.lp;
      const swing = l.side < 0 ? s.rs : s.ls;
      if (swing > 0.999) {
        if (girth) this.keepOff(girth, l);
        if (girth) this.gathers(l, feet.dt);
        if (girth && l.slot !== l.end && l.slot.o.children.length) this.swingClear(girth, l, at(l.top, a).distanceTo(at(l.mid, b)) + b.distanceTo(at(l.end, c)), 1);
        if (l.slot !== l.end && l.slot.o.children.length) this.overGround(l, at(l.top, a).distanceTo(at(l.mid, b)) + b.distanceTo(at(l.end, c)));
        continue;
      }
      const tucked = Math.min(1, s.back) * (1 - swing) * (l.side > 0 ? 1 : Math.min(1, Math.max(0, -w[2] * 4 - 0.6)) * Math.min(1, Math.max(0, w[0] * 4 + 1)));
      const arm = at(l.top, a).distanceTo(at(l.mid, b)) + b.distanceTo(at(l.end, c));
      this.from(a, w, arm, g);
      // (Told from his shoulders, his hands would be as far from each other as those are; and what's in both of them's in front of him.)
      if (this.broad && s.both > 0.01 && l.side < 0) {
        const across = d.subVectors(at(this.arms[1].top, b), a);
        const wide = across.length() / 2 - MIDDLING * arm;
        if (wide > 0) g.addScaledVector(across.normalize(), wide * IN * s.both).addScaledVector(F, wide * ON * s.both * Math.min(1, Math.max(0, d.subVectors(g, a).dot(F) * 5)));
      }
      if (flung) g.add(this.from(d.set(0, 0, 0), flung[l.side < 0 ? 0 : 1], arm * (1 - tucked), e));
      // (Behind the back: set against the back itself, that it goes wherever that does. By the way the feet are, the
      // run turned his back away from under it, and he'd his arm in it to the elbow.)
      if (tucked > 0) g.lerp(e.copy(a).addScaledVector(TA, w[0] * arm).addScaledVector(TU, w[1] * arm).addScaledVector(TF, w[2] * arm), tucked);
      if (swing > 0) arcing(g, at(l.end, e), at(l.top, d), swing);
      const pump = Math.min(1, s.pump);
      // The way an elbow goes, for where the hand is; or out behind, pumping.
      elbowTo(e.copy(g).sub(at(l.top, a)).normalize(), l.side, this.chest?.lies ?? this.hips.lies, h);
      if (pump > 0) h.lerp(d.copy(U).multiplyScalar(-0.35).addScaledVector(L, 0.3 * l.side).addScaledVector(F, -1), pump);
      // (Behind the back it's out to the side: bent downward there, the forearm looks to have been put on the wrong way.)
      if (tucked) h.lerp(d.copy(TA).multiplyScalar(l.side).addScaledVector(TU, -0.12).addScaledVector(TF, -0.25), tucked);
      // (And the nearer it is to being let go of, the nearer to where it's going to be then. The hand did that and the
      // elbow didn't: whoever put a hand out to talk had that arm bent, and straight again, all at once.)
      const own = Math.min(1, Math.max(0, swing * 2 - 1));
      const kept = own * own * (3 - 2 * own);
      if (own > 0) h.normalize().lerp(ownWay(l, at(l.end, c), OWN), kept);
      if (girth && l.side > 0 && s.rests > 0.01) settled(girth, l.side, at(l.top, d), g, arm, s.rests * (1 - swing));
      if (girth && tucked < 0.5) {
        beside(girth, l.side, at(l.top, d), g, arm, this.room(l, arm), h);
        this.offFace(girth, l, g, arm);
        roomy(girth, l, g, h);
      }
      // (With nothing in it a hand goes along with its forearm; what's held is kept lying as it lay.)
      const bare = l.slot !== l.end && !l.slot.o.children.length;
      if (bare) this.stuck.copy(l.mid.lies).invert().multiply(l.end.lies);
      this.bend(l, g, h, kept);
      if (bare) face(l.end, qp.copy(l.mid.lies).multiply(this.stuck));
      if (l.side > 0 && s.both > 0.01 && this.haft.on) this.grasp(l, s.grip * arm, s.both * (1 - swing), arm, h, feet?.dt ?? 0, girth);
      if (open > 0) {
        // The palm: fingers up, the heel of the hand driven out along the arm.
        at(l.end, a);
        at(l.slot, b);
        if (a.distanceToSquared(b) < 1e-8) continue;
        e.subVectors(b, a).normalize().lerp(h.copy(U).addScaledVector(F, 0.15).normalize(), open * 0.9).normalize().add(a);
        aim(l.end, a, b, p.copy(e));
      }
      const points = l.side < 0 ? s.rt : s.lt;
      const flatly = l.side < 0 ? s.rk : s.lk;
      const pointed = (l.side > 0 ? 1 - s.both : bare ? 0 : 1) * Math.min(1, Math.hypot(points[0], points[1], points[2]));
      if (pointed > 0.01) {
        // (A staff lies along the fist, most else out past the thumb: whichever way it's hung there, its own y.)
        // (A sword is set in it at a slant: it's the blade itself that's to be pointed. The scenes made for the lighter ones
        // point them by the hand, and are left so.)
        const slot = l.slot.o;
        held(l.slot, this.hilt(slot, 'kinghilt') ?? (s.pump || s.edge > 0.5 ? this.hilt(slot, 'hilt') : null) ?? slot.children[0] ?? slot, qw);
        e.set(0, 1, 0).applyQuaternion(qw);
        this.from(h.set(0, 0, 0), points, 1, g).normalize();
        turn(l.end, q.setFromUnitVectors(e, g).slerp(NONE, 1 - pointed));
        // (Rolled about that, so that the knuckles point as asked.)
        const flat = Math.min(1, Math.hypot(flatly[0], flatly[1], flatly[2])) * pointed;
        if (flat > 0.01) {
          h.set(1, 0, 0).applyQuaternion(l.slot.lies);
          h.addScaledVector(g, -h.dot(g)).normalize();
          this.from(b.set(0, 0, 0), flatly, 1, e);
          e.addScaledVector(g, -e.dot(g));
          if (e.lengthSq() > 1e-4) turn(l.end, q.setFromAxisAngle(g, Math.atan2(c.crossVectors(h, e.normalize()).dot(g), h.dot(e)) * flat));
        }
      }
      if (girth) this.gathers(l, feet.dt);
      // (With his other hand on the near end of it, that's the side of him the near end's on.)
      const leans = l.side < 0 && s.grip < 0 ? 1 - 2 * s.both : 1;
      if (girth && l.slot !== l.end && l.slot.o.children.length) this.swingClear(girth, l, arm, leans);
      if (l.slot !== l.end && l.slot.o.children.length) {
        const [r, thing, own] = [this.fist, this.stick, this.setIn];
        const fore = qp.copy(l.mid.lies).invert();
        r.copy(fore).multiply(l.end.lies);
        own.copy(l.slot.lies);
        thing.set(0, 1, 0).applyQuaternion(own).applyQuaternion(fore);
        if (clasp(r, thing, a.subVectors(at(l.top, b), at(l.mid, c)).applyQuaternion(fore), l.side > 0)) {
          face(l.end, r.premultiply(l.mid.lies));
          face(l.slot, own);
        }
        // (Tipped up off the ground at the one end, it's let down at the other: and that might be on himself.)
        if (this.overGround(l, arm) && girth) this.swingClear(girth, l, arm, leans, l.slot);
      }
      if (l.side < 0 && s.both > 0.01) {
        held(l.slot, l.slot.o.children[0] ?? l.slot.o, qw);
        this.haft.way.set(0, 1, 0).applyQuaternion(qw);
        at(l.slot, this.haft.at);
        this.haft.on = true;
      }
    }
    this.put();
  }

  /** All of it put to the figure. */
  private put() {
    for (let i = 0; i < this.bones.length; i++) {
      const { o, on, turned, moved, lies, at: here } = this.bones[i];
      if (turned) {
        if (on) onto(qp.copy(on.lies).invert() as unknown as Raw, lies as unknown as Raw, o.quaternion as unknown as Raw);
        else set(o.quaternion as unknown as Raw, lies as unknown as Raw);
      }
      if (moved && on) o.position.copy(a.copy(here).sub(on.at).applyQuaternion(qp.copy(on.lies).invert()).divide(on.size));
    }
  }

  /** How far he's stood on the ground as it really runs (0 to 1), how far he's got down for the lower foot of the two, and how the
      ground runs under each. */
  private lies = 0;
  private sunk = 0;
  private toes: (THREE.Object3D | undefined)[] = [];
  private runs = [0, 1].map(() => [0, 0] as [number, number]);
  /** All that's as if the ground were level. Here it's as it is: each foot as much higher or lower as the ground is under it, and tipped
      the way it's tipped; and he's let down for whichever he couldn't reach. (On the side of a hill he ran on the flat: the one
      in front went into it to the shin and the one behind was up in the air.) After `apply`, and after his toes have been bent.
      `on`: whether he's on it, or in the air, or being carried; `bends`: his toes are being bent, and set afresh every time. */
  stand(dt: number, land: Land | null, on: boolean, bends = false) {
    this.lies = Math.max(0, Math.min(1, this.lies + (on && land ? 8 : -12) * dt));
    if (!land || !this.on || this.lies <= 0 || this.flat === undefined || U.y < 0.97) return void (this.sunk = 0);
    const { hips, root, lies: k } = this;
    const size = hips!.on?.size.y ?? 1;
    // (Worked out by his own measure, as the rest is: see `plant`.)
    const big = Math.max(1e-3, a.setFromMatrixColumn(root.matrixWorld, 0).length());
    const here = land.heightAt(O.x, O.z);
    const [first] = this.legs;
    const long = at(first.top, a).distanceTo(at(first.mid, b)) + b.distanceTo(at(first.end, c));
    const eased = 1 - Math.exp(-22 * dt);
    let need = 0;
    for (let i = 0; i < 2; i++) {
      const { end, top } = this.legs[i];
      const sole = this.soles[i];
      const ball = G1.copy(this.balls[i]).multiplyScalar(size);
      const place = G2.copy(ball).applyQuaternion(end.lies).add(end.at);
      const [x, z] = [place.x - O.x, place.z - O.z];
      const high = Math.max(0, place.y - O.y - this.low * size) / long;
      // (No steeper than he'd stand on: over the edge of something, it isn't at the bottom of it that he puts his foot.)
      const most = STEEP * Math.hypot(x, z);
      place.y += k * Math.max(-most, Math.min(most, (land.heightAt(O.x + x * big, O.z + z * big) - here) / big));
      const run = land.slopeAt?.(O.x + x * big, O.z + z * big, SLOPE);
      const was = this.runs[i];
      for (let n = 0; n < 2; n++) was[n] += (Math.max(-STEEP, Math.min(STEEP, run ? run[n] : 0)) - was[n]) * eased;
      sole.q.copy(end.lies).premultiply(q.setFromUnitVectors(UP, d.set(-was[0] * k, 1, -was[1] * k).normalize()));
      sole.to.copy(place).sub(b.copy(ball).applyQuaternion(sole.q));
      // (By as much as it takes to reach: for one he's stood on, and not for one that's in the air.)
      const off = b.subVectors(sole.to, top.at);
      const spare = Math.sqrt(Math.max(0, (0.985 * long) ** 2 - off.x * off.x - off.z * off.z)) + off.y;
      need = Math.max(need, -spare * Math.max(0, 1 - high / 0.12));
    }
    need = Math.min(need, 0.22 * long);
    this.sunk += (need - this.sunk) * (1 - Math.exp(-(need > this.sunk ? 30 : 12) * dt));
    if (this.sunk > 1e-4) shift(hips!, a.set(0, -this.sunk, 0));
    for (let i = 0; i < 2; i++) {
      const l = this.legs[i];
      const sole = this.soles[i];
      const top = at(l.top, G3);
      const way = a.subVectors(l.end.at, top).normalize();
      const over = G4.copy(l.mid.at).sub(top);
      over.addScaledVector(way, -over.dot(way));
      h.set(1, 0, 0).applyQuaternion(sole.q).cross(U).multiplyScalar(0.1 * long).add(over);
      const high = Math.max(0, l.end.at.y - O.y - this.flat * size) / long;
      this.kneel(l, sole.to, h);
      face(l.end, sole.q);
      const ground = Math.max(0, 1 - high / 0.12);
      // (Uphill an ankle's bent as far as it goes, and it's his heel that comes up: his toes stay lying where they were.)
      const toes = bends && this.toes[i];
      if (this.ease(l, i, h, ground, k) > 0 && ground > 0 && toes) toes.quaternion.premultiply(q.setFromAxisAngle(a.set(1, 0, 0), -Math.min(0.9, sole.q.angleTo(l.end.lies)) * ground));
    }
    this.put();
  }

  /** How each joint of an arm was, and how fast it was going (radians a second): the right's, and the left's. */
  private went = [0, 1].map(() => [0, 1, 2].map(() => ({ lay: new THREE.Quaternion(), rate: -1, about: new THREE.Vector3() })));
  /** Nothing with any weight to it's still in one frame and half-way round him in the next: a joint only gets going so fast from however
      it was going (as slow as you like: it's stopped by whatever it hits). A place a hand's to be in the next frame may want its elbow
      anywhere at all, and that's how it came to jump there. */
  private gathers(l: Limb & { side: number }, dt: number) {
    if (dt <= 0) return;
    const was = this.went[l.side < 0 ? 0 : 1];
    const most = GATHERS * Math.min(dt, 0.05);
    for (let i = 0; i < 3; i++) {
      // (The hand by its forearm, and the rest by the trunk of him.)
      const on = i === 2 ? l.mid : (this.chest ?? this.hips!);
      const bone = i === 0 ? l.top : i === 1 ? l.mid : l.end;
      const w = was[i];
      const lay = qp.copy(on.lies).invert().multiply(bone.lies);
      const far = w.rate < 0 || this.scripted ? 0 : lay.angleTo(w.lay);
      // (Going back the way it came isn't going on: it has to stop first.)
      const about = q.copy(w.lay).invert().premultiply(lay);
      const way = e.set(about.x, about.y, about.z).multiplyScalar(about.w < 0 ? -1 : 1).normalize();
      const goes = Math.min(FASTEST, w.rate * Math.max(0, way.dot(w.about)) + most) * dt;
      w.about.copy(way);
      if (far > goes) {
        w.lay.slerp(lay, goes / far);
        w.rate = goes / dt;
        face(bone, lay.copy(on.lies).multiply(w.lay));
      } else {
        w.lay.copy(lay);
        w.rate = far / dt;
      }
    }
  }
  /** Put somewhere else, or somebody else: how his arms were going, and how far he'd got down, was all where he was before. */
  forget() {
    for (const arm of this.went) for (const w of arm) w.rate = -1;
    [this.lets, this.lift, this.slid] = [1, 0, 0];
    this.sunk = 0;
  }
  /** Somebody else says how he stands (a scene of his own): he's to be put wherever it has him, there and then. */
  scripted = false;
  /** How far he's let go of it with that one (1: altogether). */
  private lets = 1;
  /** To be clear of himself with it: his elbow lifted out to the side (radians), and his hand that much nearer the other (arm's lengths). */
  private lift = 0;
  private slid = 0;
  /** One a good deal broader than the man his blows were made for. */
  broad = false;
  /** One made whole, who can: with arms as short as the others have, lifting it only takes it through the cape. */
  limber = false;
  /** The other hand on what the first is holding, `far` along it (or as near to that as it can reach: it slides, as a hand
      does), its thumb the way the head is; `k` of the way there. `hint`: where that elbow goes. */
  private grasp(l: Limb & { slot: Joint; side: number }, far: number, k: number, arm: number, hint: THREE.Vector3, dt: number, girth?: Girth | null) {
    const { at: hold, way } = this.haft;
    const lay = LAY3.copy(l.end.lies);
    const out = G1;
    const from = at(l.top, G6);
    const near = G3.subVectors(from, hold).dot(way);
    const off = Math.sqrt(Math.max(0, G3.lengthSq() - near * near));
    const room = Math.sqrt(Math.max(0, (REACH * arm) ** 2 - off * off));
    const along = (by: number) => Math.min(near + room, Math.max(near - room, by > 0 && far < 0 ? Math.max(far, Math.min(far + by * arm, NEXT * arm)) : far));
    const spot = G4.copy(hold).addScaledVector(way, along(this.slid));
    // (`lift`: how much further out to his side his elbow's put than it would be.)
    const bent = (to: THREE.Vector3, lift: number, by: THREE.Vector3) => {
      elbowTo(e.subVectors(to, from).normalize(), l.side, this.chest?.lies ?? this.hips!.lies, by);
      by.lerp(hint, 1 - k);
      if (girth) roomy(girth, l, to, by);
      if (lift <= 0) return by;
      const line = G8.subVectors(to, from).normalize();
      return by.addScaledVector(line, -by.dot(line)).normalize().applyAxisAngle(line, lift * l.side);
    };
    const was = at(l.end, G5);
    // (A fist half as big again is that much further from its wrist, and swings that much wider as the arm's brought: done over till it's there.)
    const goes = this.broad ? 5 : 2;
    for (let i = 0; i < goes; i++) {
      // (The hand first turned to it, then the arm brought so that the grip of it, and not the wrist, is where it's to be.)
      e.set(0, 1, 0).applyQuaternion(l.slot.lies);
      turn(l.end, q.setFromUnitVectors(e, way).slerp(NONE, 1 - k));
      const fore = qp.copy(l.mid.lies).invert();
      const r = this.fist.copy(fore).multiply(l.end.lies);
      if (clasp(r, this.stick.copy(way).applyQuaternion(fore), a.subVectors(l.top.at, l.mid.at).applyQuaternion(fore), l.side > 0)) face(l.end, r.premultiply(l.mid.lies));
      const to = G3.copy(spot).sub(at(l.slot, a)).add(at(l.end, b)).lerp(was, 1 - k);
      // (Its elbow goes as it would for a hand that's there, and not for where the hand would have been with nothing to hold: that had it
      // up by his ear, and down again, half a dozen times a thrust.)
      this.bend(l, to, bent(to, this.lift * k, out));
      if (i) continue;
      if (!girth) {
        this.lets = 0;
        continue;
      }
      // (If the only way to it's through himself, he lets go of it: nobody has both hands on what's at his back.)
      // (What's further off than his arm goes, it's held out straight for: and level with his shoulder that's still through his chest,
      // if he's as broad as some are. He'd an arm in himself to the elbow, and it never got there.)
      let short = 0;
      const past = Math.min(1, Math.max(0, (spot.distanceTo(from) / arm - 1.1) * 5));
      for (let n = 0; n < 4; n++) {
        p.copy(l.mid.at).lerp(l.end.at, n / 3).sub(l.top.at);
        const [x, down, z] = [(p.dot(TA) * l.side) / arm, -p.dot(TU) / arm, p.dot(TF) / arm];
        short = Math.max(short, shortOf(girth, x, down, z, 0), past > 0 && down > -0.2 ? past * shortOf(girth, x, Math.max(0.25, down), z, 0) : 0);
      }
      // (Before that, he'd lift his elbow out from his side, and have his hand further up it: the least of either that does.)
      let [lift, slid] = [0, 0];
      if (this.limber && short > 0.02 && past <= 0) {
        const held = G7.copy(at(l.end, b)).sub(at(l.slot, a));
        let least = Infinity;
        for (let up = 0; up <= 3 && least > 0.01; up++)
          for (let by = 0; by <= ELBOWS && least > 0.01; by += ELBOWS / 8) {
            const there = G3.copy(hold).addScaledVector(way, along(up * 0.12)).add(held);
            const left = into(girth, l, there, bent(there, by, G9));
            if (left < least - 0.005) [least, lift, slid] = [left, by, up * 0.12];
          }
        short = Math.min(short, least);
      }
      this.lift += Math.max(-4 * dt, Math.min(12 * dt, lift - this.lift));
      this.slid += Math.max(-1 * dt, Math.min(4 * dt, slid - this.slid));
      spot.copy(hold).addScaledVector(way, along(this.slid));
      // (Neither let go of nor caught hold of between one frame and the next.)
      const lets = Math.min(1, Math.max(0, short - 0.02) * 9);
      this.lets += Math.max(-9 * dt, Math.min(12 * dt, lets - this.lets));
      k *= 1 - this.lets;
      face(l.end, lay);
    }
  }

  /** A blade's own hilt, in this hand; and none, where there's none. (Kept: looking through all a hand holds for it, by name,
      isn't for every frame. Another thing put into the hand, it's looked for again.) */
  private hilts = new Map<string, { of: THREE.Object3D | undefined; n: number; it: THREE.Object3D | undefined }>();
  private hilt(slot: THREE.Object3D, name: string) {
    const key = slot.name === 'handslotl' ? name : `${name}r`;
    const has = this.hilts.get(key);
    const of = slot.children[0];
    if (has && has.of === of && has.n === slot.children.length && (!has.it || has.it.parent)) return has.it;
    const it = slot.getObjectByName(name);
    this.hilts.set(key, { of, n: slot.children.length, it });
    return it;
  }

  private from(o: THREE.Vector3, w: Three, len: number, out: THREE.Vector3) {
    return out.copy(o).addScaledVector(L, w[0] * len).addScaledVector(U, w[1] * len).addScaledVector(F, w[2] * len);
  }

  /** His feet kept where they're down, and picked up to be moved (see plant.ts). */
  private plant(it: Footing, dt: number, mood: Mood, long: number) {
    if (this.flat === undefined) return;
    const size = this.hips!.on?.size.y ?? 1;
    const flat = this.flat * size;
    // (All this is worked out as if he were the size he was made. A giant covers the ground in fewer of his own lengths than that,
    // and a child in more: so it's as they'd pace it out that it's told how far he's come. And told by how far he's come, not by where
    // that is: he's squashed by a landing, and a long way from the middle of the world that'd be yards.)
    const big = Math.max(1e-3, a.setFromMatrixColumn(this.root.matrixWorld, 0).length());
    const { ground } = this;
    ground.x += (O.x - ground.ox) / big;
    ground.z += (O.z - ground.oz) / big;
    ground.ox = O.x;
    ground.oz = O.z;
    for (let i = 0; i < 2; i++) {
      const { end } = this.legs[i];
      const w = this.wants[i];
      const ball = b.copy(this.balls[i]).multiplyScalar(size).applyQuaternion(end.lies).add(end.at);
      e.set(1, 0, 0).applyQuaternion(end.lies);
      w.x = ball.x - O.x + ground.x;
      w.z = ball.z - O.z + ground.z;
      w.yaw = Math.atan2(-e.z, e.x);
      // (Down if the ball of it is; the heel may be up.)
      w.high = Math.max(0, b.sub(O).dot(U) - this.low * size) / long;
      w.down = w.high < 0.03 && a.subVectors(end.at, O).dot(U) - flat < 0.45 * long;
    }
    // (Laid out, or being thrown about: there's no up and down to it.)
    it.update(dt, ground.x, ground.z, long, this.wants, U.y < 0.97 ? { ...mood, off: true } : mood);
    for (let i = 0; i < 2; i++) {
      const f = it.feet[i];
      const l = this.legs[i];
      // (And as he'd bend it himself even where the pose has it to a hair: one leg or the other of the two used to turn
      // about its own length, in a frame, as a foot came to be where it was wanted.)
      if (it.own <= 0) continue;
      const sole = this.soles[i];
      sole.q.copy(l.end.lies).premultiply(q.setFromAxisAngle(U, f.yaw));
      const w = this.wants[i];
      const ball = G1.copy(this.balls[i]).multiplyScalar(size);
      // (Where the ball of it's to be; and the ankle from there.)
      const place = G2.copy(ball).applyQuaternion(l.end.lies).add(l.end.at);
      place.x += f.x;
      place.z += f.z;
      // (Down on his haunches, there's no picking it up as he does when he's stood.)
      const lift = f.lift > 0 ? Math.max(0, Math.min(f.lift, b.subVectors(at(l.top, c), place).length() / long - SQUAT)) : 0;
      place.y += lift * long;
      if (f.sits > 0) {
        // (Come down off the air ahead of the pose; and level, if it was coming down on its heel.)
        const up = b.subVectors(place, O).dot(U) - (this.low * size + lift * long);
        if (up > 0) place.addScaledVector(U, -up * f.sits);
        const toes = b.copy(this.fores[i]).applyQuaternion(sole.q).dot(U);
        if (toes > 0) sole.q.premultiply(q.setFromAxisAngle(d.set(1, 0, 0).applyQuaternion(sole.q), Math.asin(Math.min(1, toes)) * f.level));
      }
      // (And never under it, whichever way the pose has it tipped.)
      const deep = (this.low * size + lift * long) - b.subVectors(place, O).dot(U);
      if (deep > 0) place.addScaledVector(U, deep * Math.min(1, it.own * 2.5));
      const top = at(l.top, G3);
      const over = G4.copy(l.mid.at).sub(top);
      sole.to.copy(place).sub(b.copy(ball).applyQuaternion(sole.q));
      // (Too far off to reach flat, he's up on the ball of it: that's how a foot's left behind.)
      const across = G5.set(1, 0, 0).applyQuaternion(sole.q);
      // (And picked up off the ends of its toes, not through the ground on them.)
      if (f.roll > 0 && !w.down) place.addScaledVector(U, Math.sin(f.roll) * this.tip * size * (1 - f.sits));
      if (f.roll > 0) tipped(sole, place, ball, across, f.roll);
      // (On the run he's off it before the leg's drawn out straight behind him.)
      if (mood.runs && sole.to.distanceTo(top) > 0.975 * long) f.go();
      // (Nor is it left behind across the other: a hip hasn't that in it.)
      if (mood.going && b.subVectors(sole.to, top).dot(d.set(-l.side, 0, 0).applyQuaternion(this.hips!.lies)) > 0.2 * long) f.go();
      // (Nor further behind him than it swings.)
      if (mood.going && Math.hypot(f.x, f.z) > 0.05 * long && b.subVectors(sole.to, top).addScaledVector(U, -b.dot(U)).length() > 0.56 * long) f.go();
      for (let k = 0; k < 5 && f.roll < 0.55 && sole.to.distanceTo(top) > 0.99 * long; k++) {
        // (Or till he's on tiptoe: then it's time it was picked up.)
        if (b.copy(this.fores[i]).applyQuaternion(sole.q).angleTo(d.subVectors(sole.to, top)) < this.square[i] - POINTS) {
          f.go();
          break;
        }
        tipped(sole, place, ball, across, 0.03);
        f.roll += 0.03;
      }
      // The knee the way it went, and round with the foot. (Just down on them again, all but the way the pose has it bent.)
      const way = a.subVectors(l.end.at, top).normalize();
      over.addScaledVector(way, -over.dot(way));
      h.copy(across).cross(U).multiplyScalar(0.1 * long).addScaledVector(F, 0.04 * long).multiplyScalar(it.own).add(over.applyAxisAngle(U, f.yaw * 0.5));
      if (it.own < 1) h.addScaledVector(over.set(1, 0, 0).applyQuaternion(qp.copy(l.runs[0]).invert()).applyQuaternion(l.top.lies).cross(way).negate(), 0.3 * long * (1 - it.own));
      this.kneel(l, sole.to, h);
      face(l.end, sole.q);
      // (Up on the very tips of his toes, it's time that one was picked up.)
      // (And as it's picked up it's his ankle that gives and not his heel; by degrees, or the leg's in one place and then another.)
      const on = !w.down ? 0 : lift > 0 ? Math.max(0, 1 - lift / 0.06) * Math.min(1, (0.03 - w.high) / 0.012) : 1;
      if (this.ease(l, i, h, on, it.own) < 0 && w.down) f.go();
    }
  }

  /** A foot let bend on its shin no further than an ankle does (gives how much further it was; +: up toward it). `ground`: how
      much he's stood on it: it's his heel that comes up off the ball of it. `k`: by how much of that. */
  private ease(l: Limb & { side: number }, i: number, hint: THREE.Vector3, ground: number, k = 1): number {
    let was = 0;
    for (let n = 0; n < 3; n++) {
      const by = a.copy(this.fores[i]).applyQuaternion(l.end.lies).angleTo(b.subVectors(l.end.at, l.mid.at)) - this.square[i];
      const far = (by > BENDS ? by - BENDS : by < -POINTS ? by + POINTS : 0) * k;
      if (!n) was = far;
      if (Math.abs(far) < 0.02) break;
      const lay = this.fist.copy(l.end.lies).premultiply(q.setFromAxisAngle(e.set(1, 0, 0).applyQuaternion(l.end.lies), Math.min(0.6, far)));
      if (ground > 0) {
        const size = this.hips?.on?.size.y ?? 1;
        const to = G6.copy(this.balls[i]).multiplyScalar(size).applyQuaternion(l.end.lies).add(l.end.at);
        to.sub(a.copy(this.balls[i]).multiplyScalar(size).applyQuaternion(lay));
        this.kneel(l, ground < 1 ? to.lerp(l.end.at, 1 - ground) : to, hint);
      }
      face(l.end, lay);
      if (ground <= 0) break;
    }
    return was;
  }

  /** A leg bent to bring its foot to `to`, its knee toward `hint`: and the thigh turned with it, so that the knee bends the way a
      knee does. (Swung there by the shortest way, as an arm is, it'd be bent across itself and the cloth wrung round it.) */
  private kneel(l: Limb & { side: number }, to: THREE.Vector3, hint: THREE.Vector3) {
    const from = at(l.top, S0);
    const l1 = from.distanceTo(l.mid.at);
    const l2 = l.mid.at.distanceTo(l.end.at);
    const way = d.subVectors(to, from);
    const far = way.length();
    if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) return;
    // (Down on his haunches, a foot that's got to go by under him goes round by its own side: the way from the hip to it comes to
    // nothing there, and the leg went whichever way was left.)
    const least = SQUAT * (l1 + l2);
    if (far < least) way.addScaledVector(c.set(l.side, 0, 0).applyQuaternion(this.hips!.lies), least - far);
    way.normalize();
    // (A knee folds till the calf's against the thigh, and no more.)
    // (Nor does it lock out straight: the last hundredth of its reach is come to by degrees. Straight, it had to bend by a quarter of a
    // right angle at once for its foot to come up off the ground at all.)
    const last = (far / (l1 + l2) - 1 + EASES) / EASES;
    const reach = last > 0 ? (l1 + l2) * (1 - EASES * Math.exp(-last)) : far;
    const dist = Math.max(Math.abs(l1 - l2) + 1e-3, least, reach);
    const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const front = p.copy(hint).addScaledVector(way, -hint.dot(way)).normalize();
    const hinge = c.crossVectors(front, way).normalize();
    const knee = b.copy(way).multiplyScalar(along).addScaledVector(front, Math.sqrt(Math.max(0, l1 * l1 - along * along)));
    const ankle = way.multiplyScalar(dist).sub(knee).normalize();
    // (A leg's bones run down along their own y, or near it, and turn at the knee about their own x.)
    lies3.makeBasis(hinge, knee.normalize(), e.crossVectors(hinge, knee));
    face(l.top, qp.setFromRotationMatrix(lies3).multiply(l.runs[0]));
    lies3.makeBasis(hinge, ankle, e.crossVectors(hinge, ankle));
    face(l.mid, qp.setFromRotationMatrix(lies3).multiply(l.runs[1]));
  }

  /** Bend a limb to bring its end to `to`, its joint toward `hint`. */
  private bend(l: Limb, to: THREE.Vector3, hint: THREE.Vector3, own = 0) {
    const s0 = at(l.top, S0);
    const m0 = at(l.mid, b);
    const e0 = at(l.end, e);
    const l1 = s0.distanceTo(m0);
    const l2 = m0.distanceTo(e0);
    const way = d.subVectors(to, s0);
    const far = way.length();
    if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) return;
    way.divideScalar(far);
    // (Folded right up, there's still the flesh of it between.)
    const dist = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, 0.27 * (l1 + l2), far));
    const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
    const out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const elbow = p.copy(hint).addScaledVector(way, -hint.dot(way)).normalize().multiplyScalar(out).addScaledVector(way, along).add(s0);
    ELBOW.copy(elbow);
    WAY.copy(way);
    aim(l.top, s0, m0, ELBOW);
    aim(l.mid, at(l.mid, a), at(l.end, b), to);
    // (Swung there the shortest way, the arm's turned about its own length any way at all: so it's set round as an elbow would
    // have it, folding away from where it points, and the hand left as it lay. `own`: how far it's left as it was, all the same.)
    if (own > 0.999) return;
    if (own > 0) {
      LAY1.copy(l.top.lies);
      LAY2.copy(l.mid.lies);
    }
    const side = (l as { side?: number }).side ?? 1;
    const upper = c.subVectors(l.mid.at, l.top.at).normalize();
    p.copy(hint).addScaledVector(WAY, -hint.dot(WAY)).normalize();
    const fold = d.copy(WAY).multiplyScalar(upper.dot(p)).addScaledVector(p, -upper.dot(WAY)).normalize().multiplyScalar(side);
    const hinge = b.crossVectors(fold, upper);
    const lay = qp.copy(l.end.lies);
    const fore = a.subVectors(l.end.at, l.mid.at).normalize();
    lies3.makeBasis(fold, upper, hinge);
    face(l.top, qw.setFromRotationMatrix(lies3).multiply(l.runs[0]));
    lies3.makeBasis(e.crossVectors(fore, hinge), fore, hinge);
    face(l.mid, qw.setFromRotationMatrix(lies3).multiply(l.runs[1]));
    if (own > 0) {
      LAY2.slerp(l.mid.lies, 1 - own);
      face(l.top, LAY1.slerp(l.top.lies, 1 - own));
      face(l.mid, LAY2);
    }
    face(l.end, lay);
  }
}
