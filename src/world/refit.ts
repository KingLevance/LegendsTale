/* The shared clips, fitted to a build they weren't made for. They were made for a toy: legs no longer than its boots, set
   apart as wide as its shoulders, knees always bent because there's no other way for a leg that short to look alive. Turn a
   long leg by those same angles and it stands with its feet a yard apart and its knees bowed, and every shift of the hips drags
   the feet along the floor under it (the leg's twice as long, and the hips go no further than they did). So the turns aren't
   what's kept. What is, is what the figure's doing: where its feet are on the ground, which of them has its weight, how low
   it's sunk and how high a foot's picked up. All of that's told over again in the new body's own measures, once for each build
   as a clip's first wanted, and the hips and knees are bent to suit:
   - a place on the floor goes to a place on the floor, the same one in every clip: a foot that stood still stands still, and
     standing and striking it stands in the same place;
   - the knee goes the way the foot points, bent as much as a man bends it and not a toy;
   - off the ground, laid out or sat down, it's the turns that matter, and they're kept. */
import * as THREE from 'three';

/** A leg's own measures, at rest: where it hangs from the hips; its two lengths and where the ball of the foot is, each in the
    terms of the bone before it; and how each of the three lies, as the hips' own parent sees it. */
export interface Limb {
  hip: THREE.Vector3;
  low: THREE.Vector3;
  foot: THREE.Vector3;
  ball: THREE.Vector3;
  thigh: number;
  shin: number;
  lies: [THREE.Quaternion, THREE.Quaternion, THREE.Quaternion];
  /** Which way the thigh and the shin run, at rest, and across them (the hinge of the knee). */
  down: [THREE.Vector3, THREE.Vector3];
  across: [THREE.Vector3, THREE.Vector3];
  /** Where the ankle and the ball of the foot are, at rest. */
  ankleAt: THREE.Vector3;
  ballAt: THREE.Vector3;
  /** How far on past the ball its toes go. */
  tip: number;
}
/** A figure from the hips down, left leg and right. */
export interface Lower {
  hips: THREE.Vector3;
  legs: [Limb, Limb];
  /** A leg's length, and half the breadth between the two. */
  long: number;
  half: number;
  /** The size of all of it, as it was made: how high its hips were, before its legs were ever drawn out. */
  size: number;
}
const SIDES = ['l', 'r'] as const;
/** How far the ends of the toes are past the ball, of how far the ball's from the ankle: if nobody's looked. */
const TIP = 0.4;
/** The bones it's all put to, and the object that carries how high each ankle's to be (see `legLift` in rig.ts). */
export const LEG_BONES = ['hips', 'upperlegl', 'lowerlegl', 'footl', 'upperlegr', 'lowerlegr', 'footr'];
export const SOLES = 'soles';

const v = Array.from({ length: 12 }, () => new THREE.Vector3());
const q = Array.from({ length: 6 }, () => new THREE.Quaternion());
const m1 = new THREE.Matrix4();
const m2 = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

/** Take a figure's measures, as it stands at rest. `made`: its measures before it was rebuilt (its legs are drawn out from the
    hips down, through the floor: so it's stood up again, on the same soles). */
export function measure(scene: THREE.Object3D, made?: Lower): Lower | null {
  const hips = scene.getObjectByName('hips');
  if (!hips) return null;
  const legs: Limb[] = [];
  for (const s of SIDES) {
    const b = ['upperleg', 'lowerleg', 'foot', 'toes'].map((n) => scene.getObjectByName(n + s));
    if (!b[0] || !b[1] || !b[2]) return null;
    const lies: THREE.Quaternion[] = [];
    const at: THREE.Vector3[] = [];
    let p = hips.position.clone();
    let r = hips.quaternion.clone();
    for (const o of b) {
      if (!o) break;
      p = o.position.clone().applyQuaternion(r).add(p);
      r = r.clone().multiply(o.quaternion);
      at.push(p);
      lies.push(r);
    }
    const ball = b[3]?.position.clone() ?? new THREE.Vector3(0, b[2].position.length(), 0);
    const down = [at[1].clone().sub(at[0]).normalize(), at[2].clone().sub(at[1]).normalize()] as Limb['down'];
    legs.push({
      hip: b[0].position.clone(),
      low: b[1].position.clone(),
      foot: b[2].position.clone(),
      ball,
      thigh: b[1].position.length(),
      shin: b[2].position.length(),
      lies: [lies[0], lies[1], lies[2]],
      down,
      across: down.map((d) => X.clone().addScaledVector(d, -d.x).normalize()) as Limb['across'],
      ankleAt: at[2],
      ballAt: ball.clone().applyQuaternion(lies[2]).add(at[2]),
      tip: TIP * ball.length(),
    });
  }
  const stood = hips.position.clone();
  const up = made ? made.legs[0].ankleAt.y - legs[0].ankleAt.y : 0;
  for (const p of [stood, ...legs.flatMap((l) => [l.ankleAt, l.ballAt])]) p.y += up;
  return { hips: stood, legs: legs as Lower['legs'], long: legs[0].thigh + legs[0].shin, half: Math.abs(legs[0].hip.x), size: made?.size ?? hips.position.y };
}

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);
/** From 0 at `a` to 1 at `b`. */
const between = (a: number, b: number, x: number) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** How a frame laid along `d` and across `n` lies (into `out`), told as a turn from the same at rest. */
function laid(d: THREE.Vector3, n: THREE.Vector3, d0: THREE.Vector3, n0: THREE.Vector3, rest: THREE.Quaternion, out: THREE.Quaternion) {
  m1.makeBasis(n, d, v[10].crossVectors(n, d));
  m2.makeBasis(n0, d0, v[11].crossVectors(n0, d0));
  return out.setFromRotationMatrix(m1.multiply(m2.transpose())).multiply(rest);
}

/** One leg, bent to bring its ankle to `to` from hips at `at` lying `lies` (all as the hips' parent has it), its knee's hinge as
    near `across` as it'll go, and the foot lying as `sole`: each bone's own turn, into `out`. */
export function bendTo(l: Limb, at: THREE.Vector3, lies: THREE.Quaternion, to: THREE.Vector3, across: THREE.Vector3, sole: THREE.Quaternion, out: THREE.Quaternion[]) {
  const hip = v[0].copy(l.hip).applyQuaternion(lies).add(at);
  const way = v[1].subVectors(to, hip);
  const far = clamp(way.length(), Math.max(Math.abs(l.thigh - l.shin) * 1.02 + 1e-4, (l.thigh + l.shin) * 0.35), (l.thigh + l.shin) * 0.9995);
  way.normalize();
  const n = v[2].copy(across).addScaledVector(way, -across.dot(way)).normalize();
  // (Hinge across, the leg's own line down: what's out in front is the one across the other.)
  const front = v[3].crossVectors(way, n);
  const along = (l.thigh * l.thigh - l.shin * l.shin + far * far) / (2 * far);
  const knee = v[4].copy(way).multiplyScalar(along).addScaledVector(front, Math.sqrt(Math.max(0, l.thigh * l.thigh - along * along)));
  const d1 = v[5].copy(way).multiplyScalar(far).sub(knee).normalize();
  const upper = laid(knee.normalize(), n, l.down[0], l.across[0], l.lies[0], q[0]);
  const lower = laid(d1, n, l.down[1], l.across[1], l.lies[1], q[1]);
  out[0].copy(lies).invert().multiply(upper);
  out[1].copy(upper).invert().multiply(lower);
  out[2].copy(lower).invert().multiply(sole);
}

/** A foot turned `yaw` to the left as it stands flat, its heel up by `heel` (radians; less than nothing: its toes). */
export function soleAt(l: Limb, yaw: number, heel: number, out: THREE.Quaternion) {
  return out.setFromAxisAngle(Y, yaw).multiply(q[5].setFromAxisAngle(X, heel)).multiply(l.lies[2]);
}

/** How far an ankle goes, the toes up toward the shin and down away from it (radians from square). */
const TOES_UP = 0.54;
const TOES_DOWN = 0.86;
/** How much too far a foot's bent at the ankle to be somebody's: + too far up toward the shin. `turn`: the foot, as the shin has it. */
export function strained(l: Limb, turn: THREE.Quaternion): number {
  // (Told as a turn from how it is at rest, and only what of it goes about the ankle's own hinge.)
  const r = q[4].copy(l.lies[1]).multiply(turn).multiply(q[3].copy(l.lies[2]).invert());
  const up = -2 * Math.atan2(r.x, r.w < 0 ? -r.w : r.w) * (r.w < 0 ? -1 : 1);
  return up > TOES_UP ? up - TOES_UP : up < -TOES_DOWN ? up + TOES_DOWN : 0;
}

/** What turns a place, a height and a bend of the old legs' into the new ones'. */
interface Fit {
  from: Lower;
  to: Lower;
  /** How much longer the legs are; how far apart a foot set wide goes; and how much of all this there's call for (a figure built
      as the clips were made for is left as it was). */
  grown: number;
  wide: number;
  need: number;
}
function fitOf(from: Lower, to: Lower): Fit {
  const grown = to.long / from.long;
  // (How many times leggier it is for its breadth.)
  const leggy = Math.max(1, (from.half / from.long) * (to.long / to.half));
  return { from, to, grown, wide: grown / Math.sqrt(leggy), need: between(1, 1.4, leggy) };
}
/** A foot's place on the floor, across and along: right under the hip it's under it still; a little to the side it's a little to
    the side of a narrower stance; and a long stride's as long as the leg. */
function placed(f: Fit, l: number, x: number, z: number, out: THREE.Vector3) {
  const [a, b] = [f.from.legs[l].ballAt, f.to.legs[l].ballAt];
  const side = Math.sign(a.x) || 1;
  const off = (x - a.x) * side;
  const s = f.from.long;
  const near = 1 - 0.62 * f.need;
  const w = f.wide * (off > 0 ? near + (1 - near) * (off / (off + 0.13 * s)) : 0.8);
  out.x = b.x + off * w * side;
  const on = z - a.z;
  out.z = b.z + on * f.grown * (1 - f.need * (0.12 + 0.42 * Math.exp(-((on / (0.17 * s)) ** 2))));
  return out;
}
/** How high a foot's picked up: a step's a step, and a kick's a kick. */
const lifted = (f: Fit, up: number) => up * (1 + (f.grown - 1) * (1 - f.need * (1 - between(0.12, 0.7, up / f.from.long))));
/** How far a knee's bent (radians). The clips are never straighter than a deep breath off a crouch: `easy`, stood about, it's all
    but straight; on its guard it's well bent, but no more than a man could hold; and right down it's right down. */
function bent(f: Fit, flex: number, easy: boolean) {
  // (Stood about, whatever it's built like: a troll's knees ache as well.)
  const need = easy ? Math.max(0.85, f.need) : f.need;
  const k = 1 - need * (1 - between(0.55, 2.3, flex)) * (easy ? 0.8 : 0.48);
  return Math.max(flex * k, need * (easy ? 0.1 : 0.16));
}
/** Clips of nobody in particular doing nothing much. */
const EASY = new Set(['Idle', 'Idle_B', 'Interact', 'Use_Item']);
/** Off the ground because the figure is, and not the clip's own doing: the hips stay as high over where he'd be stood as they are
    when he's stood there. (The clip has its own feet drawn up over the floor; and he came down with his legs that far off it, and
    dropped the rest in a frame.) */
const ALOFT = new Set(['Jump_Idle']);

/** Clips that hop where nobody hops: struck, or his guard rung like a bell, he gives at the knees, and keeps a foot on the ground. */
const ROOTED = /^(Hit_|Block)/;

type Sampled = (t: number, out: number[]) => void;
/** What a track has at any moment (or, with no track, what's there at rest). */
function reader(clip: THREE.AnimationClip, name: string, rest: number[]): Sampled {
  const t = clip.tracks.find((o) => o.name === name);
  if (!t) return (_, out) => rest.forEach((x, i) => (out[i] = x));
  const at = (t as unknown as { createInterpolant(): { evaluate(t: number): ArrayLike<number> } }).createInterpolant();
  return (s, out) => {
    const r = at.evaluate(s);
    for (let i = 0; i < rest.length; i++) out[i] = r[i];
  };
}

/** A clip's lower half made over for another build: the hips and both legs, and how high each ankle is (see `legLift`). Its other
    tracks (the root's, the toes') are left out. Null if there's nothing in it to go by. */
export function refit(clip: THREE.AnimationClip, from: Lower, to: Lower): THREE.KeyframeTrack[] | null {
  // (One that comes out of nothing, by the scale of its bones, has no legs to speak of when it starts.)
  if (clip.tracks.some((t) => t.name.endsWith('.scale'))) return null;
  const f = fitOf(from, to);
  const easy = EASY.has(clip.name.replace(/#.*/, ''));
  const rooted = ROOTED.test(clip.name);
  const aloft = ALOFT.has(clip.name.replace(/#.*/, ''));
  const read = {
    hipsP: reader(clip, 'hips.position', from.hips.toArray()),
    hipsQ: reader(clip, 'hips.quaternion', [0, 0, 0, 1]),
    legs: from.legs.map((l, i) => {
      const s = SIDES[i];
      const at = (b: string) => reader(clip, `${b}${s}.quaternion`, [0, 0, 0, 1]);
      return { p: reader(clip, `upperleg${s}.position`, l.hip.toArray()), q: [at('upperleg'), at('lowerleg'), at('foot')] };
    }),
  };
  const times = moments(clip);
  const place: number[] = [];
  const soles: number[] = [];
  const turns = LEG_BONES.map(() => [] as number[]);
  const put = (k: number, r: THREE.Quaternion) => {
    const a = turns[k];
    const n = a.length;
    // (The short way round from the last.)
    const w = n && a[n - 4] * r.x + a[n - 3] * r.y + a[n - 2] * r.z + a[n - 1] * r.w < 0 ? -1 : 1;
    a.push(r.x * w, r.y * w, r.z * w, r.w * w);
  };
  const n = [0, 0, 0, 0];
  const Hp = new THREE.Vector3();
  const Hq = new THREE.Quaternion();
  const was = from.legs.map(() => ({ turn: [0, 1, 2].map(() => new THREE.Quaternion()), hip: new THREE.Vector3(), ankle: new THREE.Vector3(), sole: new THREE.Quaternion(), hinge: new THREE.Vector3(), clear: 0, high: 0, down: 0, flex: 0, ball: new THREE.Vector3() }));
  const now = to.legs.map(() => ({ to: new THREE.Vector3(), sole: new THREE.Quaternion(), hinge: new THREE.Vector3(), turn: [0, 1, 2].map(() => new THREE.Quaternion()) }));
  const [at, a, b, c] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const r1 = new THREE.Quaternion();
  for (const t of times) {
    read.hipsP(t, n);
    Hp.set(n[0], n[1], n[2]);
    read.hipsQ(t, n);
    Hq.set(n[0], n[1], n[2], n[3]).normalize();
    // The old legs, as the clip has them.
    from.legs.forEach((l, i) => {
      const o = was[i];
      const r = read.legs[i];
      r.p(t, n);
      o.hip.set(n[0], n[1], n[2]).applyQuaternion(Hq).add(Hp);
      o.turn.forEach((x, j) => (r.q[j](t, n), x.set(n[0], n[1], n[2], n[3]).normalize()));
      r1.copy(Hq).multiply(o.turn[0]);
      // (The hinge is the thigh's own: it's there to be told however straight the knee.)
      o.hinge.copy(X).applyQuaternion(q[0].copy(l.lies[0]).invert()).applyQuaternion(r1);
      o.ankle.copy(l.low).applyQuaternion(r1).add(o.hip);
      r1.multiply(o.turn[1]);
      o.ankle.add(a.copy(l.foot).applyQuaternion(r1));
      o.sole.copy(r1).multiply(o.turn[2]);
      o.ball.copy(l.ball).applyQuaternion(o.sole).add(o.ankle);
      o.high = o.ball.y - l.ballAt.y;
      o.clear = Math.max(0, Math.min(o.high, o.ankle.y - l.ankleAt.y));
      o.down = 1 - between(0.03, 0.2, o.clear / from.long);
      const far = clamp(o.ankle.distanceTo(o.hip), Math.abs(l.thigh - l.shin), l.thigh + l.shin);
      o.flex = Math.PI - Math.acos(clamp((l.thigh * l.thigh + l.shin * l.shin - far * far) / (2 * l.thigh * l.shin), -1, 1));
    });
    let low = Math.min(was[0].clear, was[1].clear);
    if (rooted && low > 0) {
      for (const o of was) {
        o.clear -= low;
        o.high -= low;
        o.down = 1 - between(0.03, 0.2, o.clear / from.long);
      }
      low = 0;
    }
    // How much of him is off the ground; and how much laid out, or sat on it.
    const air = between(0.08, 0.26, low / from.long);
    const upright = a.copy(Y).applyQuaternion(Hq).y;
    const laidOut = Math.max(between(0.8, 0.45, upright), between(0.58, 0.32, Hp.y / from.hips.y));
    // The hips go over as the feet do; how high they are is for the legs to say.
    at.set(to.hips.x + (Hp.x - from.hips.x) * f.wide * (1 - 0.35 * f.need), 0, to.hips.z + (Hp.z - from.hips.z) * f.grown * (1 - 0.15 * f.need));
    let stands = Infinity;
    to.legs.forEach((l, i) => {
      const o = was[i];
      const w = now[i];
      const old = from.legs[i];
      // The foot: flat where it was flat, its toes turned out rather less.
      a.copy(X).applyQuaternion(q[0].copy(old.lies[2]).invert()).applyQuaternion(o.sole);
      const yaw = Math.atan2(-a.z, a.x);
      const less = -yaw * f.need * 0.35 * (1 - between(0.3, 0.9, Math.abs(yaw))) * o.down;
      w.sole.setFromAxisAngle(Y, less).multiply(o.sole);
      // Its place, by the ball of it.
      placed(f, i, o.ball.x, o.ball.z, w.to);
      w.to.y = l.ballAt.y + Math.max(0, o.high - o.clear) + lifted(f, o.clear);
      w.to.sub(b.copy(l.ball).applyQuaternion(w.sole));
      // The knee over the toes, as far as it's stood on.
      b.set(1, 0, 0).applyQuaternion(Hq);
      c.copy(a).applyAxisAngle(Y, less).setY(0).normalize();
      if (c.dot(b) < 0) c.copy(b);
      c.multiplyScalar(0.7).addScaledVector(b, 0.3).normalize();
      w.hinge.copy(o.hinge).lerp(c, o.down * f.need).normalize();
      // How high that would have the hips, bent as it's to be.
      const flex = bent(f, o.flex, easy);
      const reach = Math.sqrt(l.thigh * l.thigh + l.shin * l.shin + 2 * l.thigh * l.shin * Math.cos(flex));
      const hung = b.copy(l.hip).applyQuaternion(Hq);
      const aside = (at.x + hung.x - w.to.x) ** 2 + (at.z + hung.z - w.to.z) ** 2;
      const up = w.to.y + Math.sqrt(Math.max(reach * reach - aside, reach * reach * 0.12)) - hung.y;
      // (The one with no weight on it has little to say.)
      const say = up + (1 - o.down) * to.long;
      stands = Number.isFinite(stands) ? softMin(stands, say, 0.012 * to.long) : say;
    });
    at.y = stands;
    // Off the ground: every turn as it was, and as far off it as it was.
    let hangs = Infinity;
    if (!aloft && (air > 0 || laidOut > 0))
      to.legs.forEach((l, i) => {
        const o = was[i];
        r1.copy(Hq).multiply(o.turn[0]);
        a.copy(l.hip).applyQuaternion(Hq).add(b.copy(l.low).applyQuaternion(r1));
        r1.multiply(o.turn[1]);
        a.add(b.copy(l.foot).applyQuaternion(r1));
        r1.multiply(o.turn[2]);
        b.copy(l.ball).applyQuaternion(r1).add(a);
        hangs = Math.min(hangs, a.y - l.ankleAt.y, b.y - l.ballAt.y);
      });
    const free = aloft ? 1 : Math.max(air, laidOut);
    if (aloft) at.y = to.hips.y;
    else if (free > 0) {
      // (Laid out it's wherever the clip has it lying, or higher if its legs need the room.)
      const big = to.size / from.size;
      const high = low * big - hangs;
      at.y += (high + (Math.max(high, Hp.y * big) - high) * laidOut - at.y) * free;
    }
    to.legs.forEach((l, i) => {
      const o = was[i];
      const w = now[i];
      for (let k = 0; ; k++) {
        bendTo(l, at, Hq, w.to, w.hinge, w.sole, w.turn);
        // (In the air a foot hangs from its shin as it did; on the ground it lies as it lay.)
        w.turn[2].slerp(o.turn[2], (1 - o.down) * f.need);
        const far = strained(l, w.turn[2]) * f.need;
        if (Math.abs(far) < 0.02 || k > 3) break;
        // (But only as far as an ankle goes. After that the heel comes up off the toes, if it's by the ground, or the toes come down.)
        c.copy(l.ball).applyQuaternion(w.sole);
        w.sole.premultiply(r1.setFromAxisAngle(b.copy(X).applyQuaternion(q[0].copy(l.lies[2]).invert()).applyQuaternion(w.sole), far));
        w.to.addScaledVector(c.sub(b.copy(l.ball).applyQuaternion(w.sole)), 1 - between(0.02, 0.14, (w.to.y + b.y - l.ballAt.y) / to.long));
      }
      for (let j = 0; j < 3; j++) if (free > 0) w.turn[j].slerp(o.turn[j], free);
      // (Lying down, or off the ground, there's nothing holds it but his ankle: and that's as far as it goes.)
      const past = strained(l, w.turn[2]) * f.need * (1 - o.down * (1 - free));
      if (past) w.turn[2].premultiply(q[3].copy(l.lies[1]).invert().multiply(q[4].setFromAxisAngle(X, past)).multiply(q[0].copy(l.lies[1])));
      for (let j = 0; j < 3; j++) put(1 + i * 3 + j, w.turn[j]);
      // Where that's put the ankle.
      a.copy(l.hip).applyQuaternion(Hq).add(at);
      r1.copy(Hq).multiply(w.turn[0]);
      a.add(b.copy(l.low).applyQuaternion(r1));
      a.add(b.copy(l.foot).applyQuaternion(r1.multiply(w.turn[1])));
      soles.push(a.y);
    });
    soles.push(0);
    place.push(at.x, at.y, at.z);
    put(0, Hq);
  }
  return [new THREE.VectorKeyframeTrack('hips.position', times, place), new THREE.VectorKeyframeTrack(`${SOLES}.position`, times, soles), ...LEG_BONES.map((o, i) => new THREE.QuaternionKeyframeTrack(`${o}.quaternion`, times, turns[i]))];
}

/** The lesser of two, but rounded where they're much the same. */
const softMin = (a: number, b: number, s: number) => {
  const k = clamp(0.5 + (b - a) / (2 * s), 0, 1);
  return b + (a - b) * k - s * k * (1 - k) * 0.5;
};

/** When to look at a clip: at every moment any of its legs' keys are set, and never less than fifteen times a second (a knee worked
    out from where the foot is doesn't go evenly from one bend to the next, and the foot would wander between). */
function moments(clip: THREE.AnimationClip): number[] {
  const all = new Set<number>([0, Math.fround(clip.duration)]);
  for (const t of clip.tracks) if (/^(hips|upperleg|lowerleg|foot)/.test(t.name)) for (const s of t.times) if (s <= clip.duration + 1e-4) all.add(Math.round(s * 1000) / 1000);
  const sorted = [...all].sort((x, y) => x - y);
  const out: number[] = [];
  for (const t of sorted) {
    const last = out[out.length - 1];
    if (last === undefined) {
      out.push(t);
      continue;
    }
    if (t - last < 0.02 && t !== sorted[sorted.length - 1]) continue;
    const gap = Math.ceil((t - last) / 0.07);
    for (let i = 1; i < gap; i++) out.push(last + ((t - last) * i) / gap);
    if (t - last > 1e-3) out.push(t);
  }
  return out;
}

/** Those with the one thing in both hands: move either arm and it's let go of. */
const TWO_HANDED = /^(2H_|Block|Ranged_Bow)/;
/** How much nearer to straight down an arm hangs that hung `a` out from it (radians). Out past the shoulder it's meant to be there. */
export const inward = (a: number) => (a <= 0.17 ? 0 : 0.62 * (a - 0.17) * (1 - between(0.7, 1.45, a)));
/** The arms of a clip brought in to a body's sides. They were held clear of a trunk like a barrel, and round one that's half of it, or
    whose shoulders are well out past it, they stick out into the air: whatever a hand's not doing anything with is let hang where it
    would. `slim`: how much slighter it is (0..1). The clip's own tracks are left alone; this gives back one of its own. */
export function closeIn(clip: THREE.AnimationClip, scene: THREE.Object3D, slim: number): THREE.AnimationClip {
  if (slim <= 0 || TWO_HANDED.test(clip.name)) return clip;
  const tracks = clip.tracks.slice();
  SIDES.forEach((s, i) => {
    const k = tracks.findIndex((t) => t.name === `upperarm${s}.quaternion`);
    const [fore, wrist, hand] = ['lowerarm', 'wrist', 'hand'].map((n) => scene.getObjectByName(n + s));
    if (k < 0 || !fore || !wrist || !hand) return;
    const elbow = reader(clip, `lowerarm${s}.quaternion`, fore.quaternion.toArray());
    const t = tracks[k].clone();
    const n = [0, 0, 0, 0];
    const side = i ? -1 : 1;
    const long = fore.position.length() + wrist.position.length();
    const [up, at, turn] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Quaternion()];
    const Z = new THREE.Vector3(0, 0, 1);
    for (let j = 0; j < t.times.length; j++) {
      elbow(t.times[j], n);
      up.fromArray(t.values, j * 4);
      // (Where the hand is from the shoulder, as the chest has it: up its own y, and out of the front of it along z.)
      at.copy(wrist.position).applyQuaternion(turn.set(n[0], n[1], n[2], n[3]).normalize()).add(fore.position).applyQuaternion(up);
      const by = inward(Math.atan2(at.x * side, -at.y)) * slim * between(0.3, 0.7, Math.hypot(at.x, at.y) / long);
      up.premultiply(turn.setFromAxisAngle(Z, -by * side)).toArray(t.values, j * 4);
    }
    tracks[k] = t;
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
