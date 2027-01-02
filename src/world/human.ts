/* Performances: standing, walking, running, leaping and the sword, as somebody acted them, for a body made with a man's own
   build (see MADE_WHOLE in characters.ts). Everything else here was made for figures a head and a half high, whose backs
   hardly bend and whose elbows needn't: on a grown man it's a puppet's. They come in the model's own file, already fitted to
   its bones, and go on last of all over whatever the rest has made of him; whatever there's no performance of is left as it was. */
import * as THREE from 'three';

import { Footing, type Land, type Mood, type Want } from './plant';

const ARMS = { l: ['upperarml', 'lowerarml', 'wristl', 'handl'], r: ['upperarmr', 'lowerarmr', 'wristr', 'handr'] };
const TRUNK = ['root', 'hips', 'spine', 'chest', 'head', 'upperlegl', 'lowerlegl', 'footl', 'toesl', 'upperlegr', 'lowerlegr', 'footr', 'toesr'];
/** How far one stride goes (his own measure, hips and all), and how fast it's gone at as it was acted. */
const GAIT = { Walk: { time: 1.333, pace: 1.28 }, Jog: { time: 0.933, pace: 7.8 }, Sprint: { time: 0.667, pace: 11.8 } };
/** Which performance each blow is, when in it that lands, and when in it he begins. One that's being saved up is gone into as far as it
    says, and held there. */
const BLOWS: Record<string, [take: string, lands: number, from?: number]> = {
  // (Made to be struck one after another: each is begun where the last was left. And up and over for the last: there's no time to spin in.)
  sword0: ['SwordA', 0.23, 0.09],
  sword1: ['SwordB', 0.25, 0.04],
  sword2: ['SwordC', 0.63, 0.5],
  'charge.sword': ['SwordA', 0.15, 0.05],
  'heavy.sword': ['SwordA', 0.23, 0.13],
  'air.sword': ['Chop', 0.43, 0.18],
  'dash.sword': ['SwordDash', 0.3, 0.16],
  talismans2: ['Throw', 0.38, 0.2],
  'heavy.talismans': ['Throw', 0.38, 0.2],
};
/** What's done in place of a clip that was made for somebody else, and which moment of it goes with which of the clip's (how far through the
    clip, and seconds into this). `down`: he's off his feet in it. `big`: how much more is made of it than was acted, to be seen from
    where the camera is. `hand`: which it's done with, if it could as well be the other.
    `round`: turned this far to his left to do it, and back again after. */
const ACTS: Record<string, { take: string; at: [u: number, t: number][]; down?: boolean; big?: number; hand?: 'l'; round?: number }> = {
  Hit_A: { take: 'HitChest', at: [[0, 0], [1, 0.33]], big: 2 },
  Hit_B: { take: 'Stagger', at: [[0, 0], [1, 0.6]] },
  Spellcast_Raise: { take: 'Cast', at: [[0, 0], [0.45, 0.53], [0.6, 0.62], [1, 1.467]], hand: 'l' },
  Spellcast_Long: { take: 'Cast', at: [[0, 0], [0.3, 0.53], [0.6, 0.62], [1, 1.467]], hand: 'l' },
  Spellcast_Shoot: { take: 'Cast', at: [[0, 0.3], [0.35, 0.62], [1, 1.467]], hand: 'l' },
  Spellcasting: { take: 'Cast', at: [[0, 0.53], [1, 0.53]], hand: 'l' },
  Dodge_Forward: { take: 'Roll', at: [[0, 0.16], [1, 1.12]], down: true },
  Dodge_Left: { take: 'Roll', at: [[0, 0.16], [1, 1.12]], down: true, round: 1.5 },
  Dodge_Right: { take: 'Roll', at: [[0, 0.16], [1, 1.12]], down: true, round: -1.5 },
  // (Back over his shoulders: it's the one forward, the other way in time.)
  Dodge_Backward: { take: 'Roll', at: [[0, 1.12], [1, 0.16]], down: true },
  Lie_Down: { take: 'Fall', at: [[0, 0.5], [1, 2.4]], down: true },
  Lie_Idle: { take: 'Fall', at: [[0, 2.4], [1, 2.4]], down: true },
  Death_A: { take: 'Fall', at: [[0, 0.3], [1, 2.4]], down: true },
  Death_B: { take: 'Knock', at: [[0, 0], [1, 0.83]], down: true },
  Lie_StandUp: { take: 'Rise', at: [[0, 0.05], [1, 1.5]], down: true },
};
/** Whether there's one of these for a clip. */
export const acts = (clip: string) => clip in ACTS;
/** Where somebody who acted one held still at the end of it, for the look of it: he's straight on through it. */
const HELD: Record<string, [from: number, to: number]> = { SwordA: [0.46, 0.66], SwordB: [0.46, 0.8], SwordC: [0.8, 1.16], Throw: [0.45, 0.84] };
/** As far round as a neck goes (radians); and turned further from them than these, he's less and less his eyes on them, and then not at all:
    they're behind him. */
const NECK = 1.15;
const AWAY = [1.9, 2.8];
/** As far round as he goes at the waist with his legs running on under him. Turned further than that by a blow, he's let back by degrees,
    and is square over them again by the time he'd have his back to where he's going. */
const WAIST = 1.1;
/** How long he stays on his guard after one. */
const GUARD = 3;

/** How high the hips were of whoever acted them: stood up, and lying on his back (and a thick man's, lying on his). */
const STOOD = 1.341;
const LAIN = [0.16, 0.25];

interface Take {
  long: number;
  of: Map<string, (t: number) => ArrayLike<number>>;
}
export interface Doing {
  speed: number;
  /** Which way that is, round to the left from the way he's facing. */
  aside: number;
  /** Sat down on something. */
  sits?: boolean;
  air: boolean;
  /** In the middle of this blow, so far into it, and this long to where it lands. */
  cut: { name: string; t: number; hit: number } | null;
  /** Nothing else has hold of him: not a cast, a fall, or a cutscene. */
  free: boolean;
  /** Something he's doing with all of him, so far through (0 to 1). */
  act: { name: string; u: number; hand?: 'l' | 'r' } | null;
  /** ...or from the waist up, and his legs have nothing to do with it. */
  top: boolean;
  /** What he's got hold of is held its own way, in this hand. */
  keeps: { l: boolean; r: boolean };
  armed: boolean;
  /** Radians a second, to his left. */
  turning: number;
  /** The ground under him. */
  land?: Land | null;
}

interface Limb {
  upper: THREE.Object3D;
  lower: THREE.Object3D;
  foot: THREE.Object3D;
  toes: THREE.Object3D;
  hip: THREE.Vector3;
  knee: THREE.Vector3;
  heel: THREE.Vector3;
  ball: THREE.Vector3;
  to: THREE.Vector3;
  lie: THREE.Quaternion;
  up: number;
}
interface Bone {
  o: THREE.Object3D;
  was: THREE.Quaternion;
  now: THREE.Quaternion;
  /** As it was before a blow landed on him, for how much is made of it. */
  from: THREE.Quaternion;
  out: THREE.Quaternion;
  arm?: 'l' | 'r';
  /** What it's at; how far off that it still is, how fast that's closing, and how soon it's to be closed. */
  doing: string;
  off: THREE.Vector3;
  pace: THREE.Vector3;
  going: THREE.Vector3;
  soon: number;
  late: number;
}
/** The ball of his foot, how far up it is when he's stood on it (his own measure). */
const BALL = 0.045;
/** How quickly he's over being carried on, and up again out of his knees (radians a second). */
const LEAN = 8.5;
const KNEES = 8;
/** No part of him goes on into the next thing faster than this (radians a second). */
const SWING = 9;
/** How late each is to the next thing he does: nobody's hands stop when his feet do. */
const LATE: [RegExp, number][] = [[/leg|foot|toes/, 0.8], [/root|hips/, 0.9], [/spine/, 1], [/chest/, 1.15], [/head/, 1.1], [/upperarm/, 1.35], [/lowerarm/, 1.65], [/wrist|hand/, 1.9]];

const smooth = (k: number) => {
  const q = Math.min(1, Math.max(0, k));
  return q * q * (3 - 2 * q);
};
const through = (name: string, t: number) => {
  const h = HELD[name];
  // (Three times as quick, so it's a settling and not a stop.)
  return !h || t < h[0] ? t : t < h[0] + (h[1] - h[0]) / 3 ? h[0] + (t - h[0]) * 3 : t + ((h[1] - h[0]) * 2) / 3;
};
/** Where he is in the clip of a blow, `t` into it. What it's sped up and slowed by comes and goes by degrees: as it was, he'd a jolt at every change. */
const within = (name: string, t: number, hit: number, lands: number, from: number) => {
  const at = (u: number) => (u < hit ? from + (u / Math.max(0.01, hit)) * (lands - from) : through(name, lands + u - hit));
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += at(t + i * 0.012) * (4 - Math.abs(i));
  return Math.max(from * 0.6, sum / 16);
};
const e = new THREE.Euler();
const a = new THREE.Quaternion();
const c = new THREE.Quaternion();
const b = new THREE.Quaternion();
const p = new THREE.Vector3();
const p2 = new THREE.Vector3();
const b3 = new THREE.Vector3();
const out = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/** A turn as the axis it's about, as long as it is round. */
const asTurn = (q: THREE.Quaternion, v: THREE.Vector3) => {
  const s = q.w < 0 ? -1 : 1;
  v.set(q.x * s, q.y * s, q.z * s);
  const sin = v.length();
  return v.multiplyScalar(sin < 1e-6 ? 2 : (2 * Math.atan2(sin, q.w * s)) / sin);
};
const ofTurn = (v: THREE.Vector3, q: THREE.Quaternion) => {
  const long = v.length();
  const k = long < 1e-6 ? 0.5 : Math.sin(long / 2) / long;
  return q.set(v.x * k, v.y * k, v.z * k, Math.cos(long / 2));
};
/** As fast as it was going, but for what'd take it further from where it's to end up: with that, he'd give a hop before he settled. */
const onward = (pace: THREE.Vector3, off: THREE.Vector3) => {
  const k = pace.dot(off);
  return k > 0 ? pace.addScaledVector(off, (-0.85 * k) / Math.max(1e-9, off.lengthSq())) : pace;
};
/** What's left of it brought down to nothing, from however fast it was going, with no jerk in it anywhere. */
const settle = (x: THREE.Vector3, v: THREE.Vector3, soon: number, dt: number) => {
  if (dt <= 0 || (x.lengthSq() < 1e-9 && v.lengthSq() < 1e-7)) return;
  const y = 4.2 / Math.max(0.02, soon);
  const gone = Math.exp(-y * dt);
  const jx = v.x + x.x * y;
  const jy = v.y + x.y * y;
  const jz = v.z + x.z * y;
  x.set(gone * (x.x + jx * dt), gone * (x.y + jy * dt), gone * (x.z + jz * dt));
  v.set(gone * (v.x - jx * y * dt), gone * (v.y - jy * y * dt), gone * (v.z - jz * y * dt));
};

const [rA, rB, rC, rD, rP] = Array.from({ length: 5 }, () => new THREE.Vector3());
const [rQ, rR] = Array.from({ length: 2 }, () => new THREE.Quaternion());
/** Which way a thing's turned in the world, when where it is has only just been worked out. (Asked of three.js, it works out everything above it
    again first, and that came to more than all the rest of this together.) */
const facingOf = (o: THREE.Object3D, q: THREE.Quaternion) => {
  o.matrixWorld.decompose(rP2, q, rS);
  return q;
};
const [rP2, rS] = [new THREE.Vector3(), new THREE.Vector3()];
/** One bone swung so what was at `from` is at `to`, from where it's hung. */
const swing = (o: THREE.Object3D, at: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3) => {
  rQ.setFromUnitVectors(rC.copy(from).sub(at).normalize(), rD.copy(to).sub(at).normalize());
  facingOf(o.parent!, rR);
  o.quaternion.premultiply(rR).premultiply(rQ).premultiply(rR.invert());
  o.updateWorldMatrix(false, true);
};
/** A leg bent so the heel's where it's wanted, the knee the way it was facing, and the foot lying as it's to lie. */
const reachTo = (l: Limb, root: THREE.Object3D) => {
  const [one, two] = [l.hip.distanceTo(l.knee), l.knee.distanceTo(l.heel)];
  rA.copy(l.to).sub(l.hip);
  const far = Math.min((one + two) * 0.9985, Math.max(Math.abs(one - two) + 1e-3, rA.length()));
  rA.normalize();
  rB.copy(l.knee).sub(l.hip);
  rB.addScaledVector(rA, -rB.dot(rA));
  // (All but straight, there's hardly a way it's facing: the way he is, then.)
  rP.setFromMatrixColumn(root.matrixWorld, 2).normalize();
  rP.addScaledVector(rA, -rP.dot(rA)).normalize();
  rB.addScaledVector(rP, one * 0.06).normalize();
  const along = (one * one - two * two + far * far) / (2 * far);
  const out_ = Math.sqrt(Math.max(0, one * one - along * along));
  const knee = l.ball.copy(l.hip).addScaledVector(rA, along).addScaledVector(rB, out_);
  swing(l.upper, l.hip, l.knee, knee);
  l.knee.setFromMatrixPosition(l.lower.matrixWorld);
  l.heel.setFromMatrixPosition(l.foot.matrixWorld);
  const heel = rP.copy(l.hip).addScaledVector(rA, far);
  swing(l.lower, l.knee, l.heel, heel);
  facingOf(l.lower, rR);
  l.foot.quaternion.copy(rR.invert().multiply(l.lie));
};

export class Human {
  private takes = new Map<string, Take>();
  private bones: Bone[] = [];
  private slots: { o: THREE.Object3D; was: THREE.Quaternion; rest: THREE.Quaternion; arm: 'l' | 'r' }[] = [];
  private hips: THREE.Object3D;
  private root: THREE.Object3D;
  private spine?: THREE.Object3D;
  private chest?: THREE.Object3D;
  private head?: THREE.Object3D;
  private hipsWas = new THREE.Vector3();
  private hipsNow = new THREE.Vector3();
  private on = false;
  private shown = 0;
  private key = '';
  private step = 0;
  private clock = 0;
  private guard = 0;
  private landed = 9;
  private wasUp = false;
  private speed = 0;
  /** `her`: she stands and walks as she does, and not as he does. `many`: there are a good few of him about, and only his hips and his legs
   *  are worked out again for where his feet go, and not all of him twice over (it's the same to look at, and a third of the work). `wide`:
   *  how much further out his arms hang than the clips have them (radians), for what he's wearing (see CLEAR in characters.ts). `stocky`:
   *  he's shorter in the leg than whoever acted it, and thicker through. */
  constructor(body: THREE.Object3D, clips: THREE.AnimationClip[], private her = false, private many = false, private wide = 0, stocky = false) {
    for (const c of clips) {
      const of = new Map<string, (t: number) => ArrayLike<number>>();
      for (const t of c.tracks) {
        const i = (t as unknown as { createInterpolant: () => { evaluate: (t: number) => ArrayLike<number> } }).createInterpolant();
        of.set(t.name, (x) => i.evaluate(x));
      }
      this.takes.set(c.name, { long: c.duration, of });
    }
    const add = (n: string, arm?: 'l' | 'r') => {
      const o = body.getObjectByName(n);
      if (o) this.bones.push({ o, was: o.quaternion.clone(), now: o.quaternion.clone(), from: new THREE.Quaternion(), out: o.quaternion.clone(), arm, doing: '', off: new THREE.Vector3(), pace: new THREE.Vector3(), going: new THREE.Vector3(), soon: 0.1, late: LATE.find(([of]) => of.test(n))?.[1] ?? 1 });
    };
    TRUNK.forEach((n) => add(n));
    for (const s of ['l', 'r'] as const) {
      ARMS[s].forEach((n) => add(n, s));
      const o = body.getObjectByName('handslot' + s);
      if (o) this.slots.push({ o, was: o.quaternion.clone(), rest: o.quaternion.clone(), arm: s });
    }
    this.hips = body.getObjectByName('hips')!;
    this.root = body;
    if (stocky) this.leg = [(this.hips.position.y - LAIN[1]) / (STOOD - LAIN[0]), LAIN[1] - (LAIN[0] * (this.hips.position.y - LAIN[1])) / (STOOD - LAIN[0])];
    [this.spine, this.chest, this.head] = ['spine', 'chest', 'head'].map((n) => body.getObjectByName(n));
  }
  /** Whether a blow's one of those: whatever turning round there is in it is in the acting of it. */
  performs(cut: string) {
    return cut in BLOWS && this.takes.has(BLOWS[cut][0]);
  }
  undo() {
    if (!this.on) return;
    this.on = false;
    for (const x of this.bones) x.o.quaternion.copy(x.was);
    for (const x of this.slots) x.o.quaternion.copy(x.was);
    this.hips.position.copy(this.hipsWas);
  }
  /** Some of this one and some of that, each so far through. */
  private mix(parts: [name: string, t: number, k: number][]) {
    let sum = 0;
    this.hipsNow.set(0, 0, 0);
    for (const [name, t, k] of parts) {
      if (k <= 0) continue;
      const take = this.takes.get(name);
      if (!take) continue;
      sum += k;
      const at = take.of.get('hips.position')?.(t);
      if (at) this.hipsNow.addScaledVector(p.set(at[0], at[1], at[2]), k);
      for (const x of this.bones) {
        const v = take.of.get(`${x.o.name}.quaternion`)?.(t);
        // (A hand lies along its wrist.)
        if (v) b.set(v[0], v[1], v[2], v[3]);
        else b.identity();
        if (sum === k) x.now.copy(b);
        else x.now.slerp(b, k / sum);
      }
    }
    if (sum > 0) this.hipsNow.multiplyScalar(1 / sum);
    if (sum > 0 && this.leg) this.hipsNow.set(this.hipsNow.x * this.leg[0], this.hipsNow.y * this.leg[0] + this.leg[1], this.hipsNow.z * this.leg[0]);
  }
  /** How high his hips are for how high they'd be on anybody else. */
  private leg: [number, number] | null = null;
  /** As it'd be in a glass: what the one hand did, done with the other. */
  private about() {
    const was = new Map(this.bones.map((x) => [x.o.name, x.now.clone()]));
    for (const x of this.bones) {
      const n = x.o.name;
      const q = was.get(/[lr]$/.test(n) && !/spine/.test(n) ? n.slice(0, -1) + (n.endsWith('l') ? 'r' : 'l') : n) ?? was.get(n)!;
      x.now.set(q.x, -q.y, -q.z, q.w);
    }
    this.hipsNow.x *= -1;
  }
  /** His legs going on under a blow, and the blow from the waist up: as it has him turned, whichever way the hips go under it. */
  private over(go: () => void) {
    const top = this.bones.map((x) => x.now.clone());
    const at = (n: string) => this.bones.findIndex((x) => x.o.name === n);
    go();
    const [hips, spine] = [at('hips'), at('spine')];
    const turned = a.copy(this.bones[hips].now).invert().multiply(top[hips]).multiply(top[spine]);
    const way = 2 * Math.atan2(a.y, a.w);
    const yaw = Math.atan2(Math.sin(way), Math.cos(way));
    if (Math.abs(yaw) > WAIST) turned.premultiply(b.setFromEuler(e.set(0, (Math.sign(yaw) * WAIST * (Math.PI - Math.abs(yaw))) / (Math.PI - WAIST) - yaw, 0)));
    this.bones.forEach((x, i) => {
      if (i === spine) x.now.copy(turned);
      else if (x.arm || x.o.name === 'chest' || x.o.name === 'head') x.now.copy(top[i]);
    });
  }
  /** Which foot he sets off on: whichever half of his stride his legs are nearer being in. */
  private nearer() {
    const off = [0, 0.5].map((at) => {
      const take = this.takes.get('Walk');
      let sum = 0;
      for (const x of this.bones) {
        const v = /upperleg|lowerleg/.test(x.o.name) ? take?.of.get(`${x.o.name}.quaternion`)?.(at * GAIT.Walk.time) : undefined;
        if (v) sum += x.out.angleTo(b.set(v[0], v[1], v[2], v[3]));
      }
      return sum;
    });
    return off[1] < off[0] ? 0.5 : 0;
  }
  /** One of them turned before whatever else it's doing (as what it hangs from has it: to his left, up, ahead). */
  private bend(n: string, x: number, y: number, z: number) {
    this.bones.find((o) => o.o.name === n)?.now.premultiply(b.setFromEuler(e.set(x, y, z)));
  }
  /** His legs going the way he's going, and the rest of him the way he's facing. Further round than to one side of him, he's going
   *  backwards, and so are they. */
  private way = 0;
  private back = 1;
  private sidle(dt: number, aside: number) {
    const away = Math.abs(aside) > (this.back < 0 ? 1.5 : 1.95);
    const to = away ? aside - Math.sign(aside) * Math.PI : aside;
    if (this.key !== 'go') [this.way, this.back] = [0, away ? -1 : 1];
    this.way += (Math.max(-1.5, Math.min(1.5, to)) - this.way) * (1 - Math.exp(-11 * dt));
    this.back += ((away ? -1 : 1) - this.back) * (1 - Math.exp(-16 * dt));
  }
  private sidling() {
    const y = this.way;
    if (Math.abs(y) < 0.01) return;
    this.bend('hips', 0, y * 0.58, 0);
    for (const s of ['l', 'r']) this.bend('upperleg' + s, 0, y * 0.36, 0);
    this.bend('spine', 0, y * -0.3, 0);
    this.bend('chest', 0, y * -0.26, 0);
  }
  /** As she has herself: her feet closer, her weight on the one hip, and that going from side to side of her as she walks. */
  private poise(key: string) {
    const going = key === 'go' ? 1 : 0;
    const k = going ? Math.min(1, this.speed / 1.2) * (1 - 0.6 * this.jogs) * (1 - 0.6 * this.runs) : key === 'guard' ? 0.45 : 1;
    const at = this.step * Math.PI * 2;
    const roll = k * (going ? 0.085 * Math.sin(at) : 0.075);
    const yaw = going ? -0.1 * k * Math.cos(at) : 0;
    const shut = going ? 0.035 + 0.05 * k : 0.13 * k;
    this.bend('hips', 0, yaw, roll);
    this.hipsNow.x += k * (going ? 0.022 * Math.sin(at) : 0.05);
    this.bend('upperlegl', 0, 0, -roll - shut);
    this.bend('upperlegr', 0, 0, -roll + shut);
    this.bend('spine', 0, -yaw * 1.2, -roll * 1.35);
    this.bend('chest', 0, -yaw * 0.6, roll * 0.2);
    this.bend('upperarml', 0, 0, -0.07 * k);
    this.bend('upperarmr', 0, 0, 0.07 * k);
  }
  /** Walking, jogging, running, and anything between. */
  private go(dt: number, aside: number) {
    const v = this.speed;
    this.sidle(dt, aside);
    // (From the one into the next no faster than legs change their minds, however hard he's pulled up. Setting off, he's as he'd be at that speed.)
    const fresh = this.key !== 'go';
    const toward = (is: number, to: number) => (fresh ? to : is + Math.max(-dt * 6, Math.min(dt * 8, to - is)));
    const jog = (this.jogs = toward(this.jogs, smooth((v - 2.5) / 2.2)));
    const run = (this.runs = toward(this.runs, smooth((v - 7.4) / 2.2)));
    const of = (g: { time: number; pace: number }) => g.time * g.pace;
    const long = (of(GAIT.Walk) * (1 - jog) + of(GAIT.Jog) * jog) * (1 - run) + of(GAIT.Sprint) * run;
    const time = (GAIT.Walk.time * (1 - jog) + GAIT.Jog.time * jog) * (1 - run) + GAIT.Sprint.time * run;
    // (As much quicker or slower as the ground wants, and no more than legs will stand.)
    this.step = (this.step + 1 + Math.min(1.6, Math.max(0.6, (v / long) * time)) * (dt / time) * this.back) % 1;
    this.mix([['Walk', this.step * GAIT.Walk.time, (1 - jog) * (1 - run)], ['Jog', this.step * GAIT.Jog.time, jog * (1 - run)], ['Sprint', this.step * GAIT.Sprint.time, run]]);
    this.sidling();
  }
  /** `scale`: how big he's made, for how much ground there is in a stride. */
  update(dt: number, d: Doing, scale: number) {
    this.clock += dt;
    this.guard = Math.max(0, this.guard - dt);
    this.landed += dt;
    this.speed += (d.speed / (scale * (this.leg?.[0] ?? 1)) - this.speed) * Math.min(1, dt * 12);
    if (this.wasUp && !d.air) this.landed = 0;
    this.wasUp = d.air;
    const blow = d.cut && this.performs(d.cut.name) ? BLOWS[d.cut.name] : undefined;
    const act = !blow && d.act ? ACTS[d.act.name] : undefined;
    const top = !blow && !act && d.top;
    const has = blow || act ? true : d.free;
    this.shown += Math.max(-dt * 9, Math.min(dt * 7, (has ? 1 : 0) - this.shown));
    // (Told to stop, he's stopping: gone by how fast he'd seemed to be going, he was still running with the ground no longer going by, and that's
    // somebody running on the spot, whose feet go wherever the clip has them.)
    const goes = (this.goes = this.speed > 0.35 && d.speed > 0);
    let key = 'stand';
    let fade = 0.28;
    const v = this.speed;
    if (blow && d.cut) {
      key = d.cut.name;
      // (All the way to where it lands to get into it: in three frames, he was somewhere else.)
      fade = Math.min(0.15, Math.max(0.07, d.cut.hit * 0.8));
      this.guard = GUARD;
      const take = this.takes.get(blow[0]);
      const [name, lands, from = 0] = blow;
      const held = d.cut.name.startsWith('charge.');
      const t = held ? from + Math.min(1, d.cut.t / Math.max(0.01, d.cut.hit)) * (lands - from) : within(name, d.cut.t, d.cut.hit, lands, from);
      this.mix([[blow[0], Math.min(take?.long ?? 0, t), 1]]);
      if (v > 0.6) this.over(() => this.go(dt, d.aside));
    } else if (act && d.act) {
      key = act.take;
      fade = act.down ? 0.12 : 0.07;
      const { u } = d.act;
      const i = Math.max(1, act.at.findIndex(([k]) => k >= u));
      const [[u0, t0], [u1, t1]] = [act.at[i - 1], act.at[i]];
      if (act.big) {
        this.mix([[act.take, t0, 1]]);
        for (const x of this.bones) x.from.copy(x.now);
        b3.copy(this.hipsNow);
      }
      this.mix([[act.take, t0 + (t1 - t0) * Math.min(1, Math.max(0, (u - u0) / (u1 - u0))), 1]]);
      if (act.big) {
        for (const x of this.bones) x.now.copy(x.from.slerp(x.now, act.big));
        this.hipsNow.sub(b3).multiplyScalar(act.big).add(b3);
      }
      if (act.hand && d.act.hand && d.act.hand !== act.hand) this.about();
      if (act.round) {
        const y = act.round * smooth(u / 0.16) * (1 - smooth((u - 0.55) / 0.4));
        this.bend('hips', 0, y, 0);
        this.hipsNow.applyAxisAngle(UP, y);
      }
      if (!act.down && v > 0.6) this.over(() => this.go(dt, d.aside));
    } else if (d.sits && this.takes.has('Sit')) {
      key = 'sit';
      fade = 0.35;
      this.mix([['Sit', this.clock % this.takes.get('Sit')!.long, 1]]);
      // (Looking across at somebody, and not into his lap.)
      this.bend('chest', -0.08, 0, 0);
      this.bend('head', -0.26, 0, 0);
    } else if (d.air) {
      key = 'air';
      fade = 0.16;
      this.mix([['Aloft', this.clock % 2.5, 1]]);
    } else if (goes) {
      key = 'go';
      fade = this.landed < 0.1 ? 0.12 : 0.24;
      // (Before he's asked where his legs are in it: or it's a jump, the frame after.)
      if (this.key !== 'go') this.step = this.nearer();
      this.go(dt, d.aside);
    } else if (this.landed < 0.5) {
      key = 'land';
      fade = 0.08;
      // (Down into his knees and up again: no more than the one beat.)
      this.mix([['Land', 0.08 + this.landed * 1.9, 0.65], ['Idle', this.clock % 2.5, 0.35]]);
    } else if (d.armed && this.guard > 0) {
      key = 'guard';
      fade = 0.35;
      this.mix([['Armed', this.clock % 1.667, 0.55], ['Idle', this.clock % 2.5, 0.45]]);
    } else this.mix([['Idle', this.clock % 2.5, 1]]);
    if (this.her && !blow && !act && !d.air && key !== 'sit') this.poise(key);
    if (this.wide && !blow && !act && !d.air && key !== 'sit') {
      // (At a run they're up in front of him, and clear of it.)
      const out_ = this.wide * (key === 'go' ? 1 - this.jogs : 1);
      this.bend('upperarml', 0, 0, out_);
      this.bend('upperarmr', 0, 0, -out_);
    }
    this.key = key;
    this.on = true;
    this.hipsWas.copy(this.hips.position);
    const ran = Math.max(dt, 1e-4);
    // (The arms at something of their own: they, and his back from the waist, are as they'd be over the hips they were made for.)
    const [hips, spine] = [this.bones.find((x) => x.o.name === 'hips'), this.bones.find((x) => x.o.name === 'spine')];
    const turned = top && hips && spine ? hips.now.clone().invert().multiply(hips.o.quaternion).multiply(spine.o.quaternion) : null;
    for (const x of this.bones) {
      x.was.copy(x.o.quaternion);
      const over = top && (!!x.arm || x === spine || x.o.name === 'chest' || x.o.name === 'head');
      const mine = has && !over && !(x.arm && d.keeps[x.arm] && !blow && !act);
      const at = mine ? x.now : x === spine && turned && has ? turned : x.was;
      const doing = mine ? key : blow || d.cut ? 'cut' : over ? 'top' : 'else';
      if (doing !== x.doing && x.doing && dt > 0) {
        // (On from wherever he'd got to, and as fast as it was going.)
        a.copy(at).invert().premultiply(x.out);
        asTurn(a, x.off);
        onward(x.pace.copy(x.going).clampLength(0, SWING), x.off);
      }
      // (How soon it's gone: quickest in the legs, and a hand's the last to hear of it.)
      if (doing !== x.doing) x.soon = (mine ? fade : doing === 'cut' ? 0.08 : 0.2) * (blow ? 1 : x.late);
      x.doing = doing;
      settle(x.off, x.pace, x.soon, dt);
      out.copy(at);
      if (x.off.lengthSq() > 1e-8) out.premultiply(ofTurn(x.off, a));
      if (dt > 0) {
        asTurn(a.copy(x.out).invert().premultiply(out), p).multiplyScalar(1 / ran);
        x.going.lerp(p, 0.6);
      }
      x.out.copy(out);
      x.o.quaternion.copy(out);
    }
    for (const x of this.slots) {
      x.was.copy(x.o.quaternion);
      if ((!d.keeps[x.arm] && !top) || blow || act) x.o.quaternion.slerp(x.rest, smooth(this.shown));
    }
    const w = smooth(this.shown);
    const sits = has ? this.hipsNow : this.hipsWas;
    const now = has ? key : 'else';
    if (now !== this.sat && this.sat && dt > 0) {
      this.hipsOff.copy(this.hipsOut).sub(sits);
      onward(this.hipsPace.copy(this.hipsGoing).clampLength(0, 2.5), this.hipsOff);
    }
    if (now !== this.sat) this.hipsSoon = (has ? fade : 0.16) * (blow ? 1 : 0.9);
    this.sat = now;
    settle(this.hipsOff, this.hipsPace, this.hipsSoon, dt);
    p.copy(sits).add(this.hipsOff);
    if (dt > 0) this.hipsGoing.lerp(b3.copy(p).sub(this.hipsOut).multiplyScalar(1 / ran), 0.6);
    this.hipsOut.copy(p);
    this.hips.position.copy(p);
    this.into += (Math.max(-0.26, Math.min(0.26, d.turning * v * 0.012)) - this.into) * Math.min(1, dt * 7);
    if (w > 0.01 && !act) this.alive(dt, blow ? 0.6 : key === 'go' ? 0.3 : 0.15, key === 'stand' || key === 'guard' ? 1 : 0, w);
    this.weigh(dt, d, scale, has && !d.air && !act?.down, w, !!blow || !!act);
  }
  private sat = '';
  private jogs = 0;
  private runs = 0;
  private goes = false;
  private hipsOff = new THREE.Vector3();
  private hipsPace = new THREE.Vector3();
  private hipsOut = new THREE.Vector3();
  private hipsGoing = new THREE.Vector3();
  private hipsSoon = 0.1;
  /** What he weighs. All of him but his feet goes on the way it was going when they stop, and is behind them when they start: `carry` is
   *  how far over the ground, `sink` how far down into his knees it has him. And his feet stay where they're put (see plant.ts). */
  private carry = new THREE.Vector3();
  private carries = new THREE.Vector3();
  private sink = 0;
  private sinks = 0;
  private drop = 0;
  private drops = 0;
  private at = new THREE.Vector3();
  private vel = new THREE.Vector3();
  private fell = 0;
  private known = false;
  private footing = new Footing();
  private wants: Want[] = [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, down: true, high: 0 }));
  private mood: Mood = { going: false, quick: false, off: false, eases: true };
  private legs: Limb[] = [];
  private limbs() {
    if (!this.legs.length)
      for (const s of ['r', 'l']) {
        const [upper, lower, foot, toes] = ['upperleg', 'lowerleg', 'foot', 'toes'].map((n) => this.root.getObjectByName(n + s)!);
        this.legs.push({ upper, lower, foot, toes, hip: new THREE.Vector3(), knee: new THREE.Vector3(), heel: new THREE.Vector3(), ball: new THREE.Vector3(), to: new THREE.Vector3(), lie: new THREE.Quaternion(), up: 0 });
      }
    return this.legs;
  }
  private weigh(dt: number, d: Doing, scale: number, on: boolean, w: number, quick: boolean) {
    const { root } = this;
    root.updateWorldMatrix(true, false);
    p.setFromMatrixPosition(root.matrixWorld);
    if (dt > 0) {
      const v = b3.copy(p).sub(this.at).multiplyScalar(1 / dt);
      const down = v.y;
      v.y = 0;
      // (Put somewhere, or thrown there: none of that's his own weight.)
      if (!this.known || v.length() > 16) this.vel.copy(v).clampLength(0, 16);
      this.known = true;
      const change = v.clone().sub(this.vel).clampLength(0, 9);
      const slows = v.lengthSq() < this.vel.lengthSq();
      this.vel.copy(v);
      if (on && !quick) {
        this.carries.addScaledVector(change, slows ? -0.3 : -0.1);
        if (slows) this.sinks += change.length() * 0.17;
      }
      if (on && this.fell < -2) this.sinks += Math.min(1.5, -this.fell * 0.13);
      this.fell = d.air || !on ? Math.min(down, 0) : 0;
      for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120);
        this.carries.addScaledVector(this.carry, -LEAN * LEAN * h).multiplyScalar(Math.exp(-2 * 0.72 * LEAN * h));
        this.carry.addScaledVector(this.carries, h);
        this.sinks = (this.sinks - KNEES * KNEES * this.sink * h) * Math.exp(-2 * 0.8 * KNEES * h);
        this.sink += this.sinks * h;
      }
      this.carry.clampLength(0, 0.2);
      this.sink = Math.max(-0.015, Math.min(0.2, this.sink));
    }
    this.at.copy(p);
    const legs = this.limbs();
    if (w < 0.01) {
      this.footing.forget();
      return;
    }
    // Over the way he's being carried, and down; and his back goes with it.
    const facing = facingOf(root, c);
    const tilt = b3.copy(this.carry).applyQuaternion(a.copy(facing).invert());
    this.spine?.quaternion.multiply(b.setFromEuler(e.set(tilt.z * 0.9 * w + this.sink * 0.7 * w, 0, -tilt.x * 0.9 * w)));
    this.chest?.quaternion.multiply(b.setFromEuler(e.set(tilt.z * 0.5 * w + this.sink * 0.5 * w, 0, -tilt.x * 0.4 * w)));
    this.hips.position.addScaledVector(tilt, w / scale);
    this.hips.position.y -= (this.sink * w) / scale;
    // His feet, where he had them before any of that moved him.
    this.placed();
    let long = 1;
    const shift = b3.copy(this.carry).multiplyScalar(w);
    shift.y = -this.sink * w;
    legs.forEach((l, i) => {
      l.hip.setFromMatrixPosition(l.upper.matrixWorld);
      l.knee.setFromMatrixPosition(l.lower.matrixWorld);
      l.heel.setFromMatrixPosition(l.foot.matrixWorld);
      l.ball.setFromMatrixPosition(l.toes.matrixWorld);
      facingOf(l.foot, l.lie);
      long = l.hip.distanceTo(l.knee) + l.knee.distanceTo(l.heel);
      const f = this.wants[i];
      f.x = l.ball.x - shift.x;
      f.z = l.ball.z - shift.z;
      // (Gone by what's to the side of it. By the way from heel to ball, a foot trailing off the ground with its toes down was pointing behind him,
      // and was spun right round for it.)
      p2.set(1, 0, 0).applyQuaternion(l.lie);
      f.yaw = Math.atan2(-p2.z, p2.x);
      f.high = Math.max(0, (l.ball.y - shift.y - p.y - BALL * scale) / long);
      f.down = f.high < 0.05;
    });
    const m = this.mood;
    m.going = this.goes;
    m.runs = this.speed > 5;
    m.quick = quick;
    m.off = !on;
    m.faces = Math.atan2(2 * (facing.w * facing.y + facing.x * facing.z), 1 - 2 * (facing.y * facing.y + facing.x * facing.x));
    this.footing.update(dt, p.x, p.z, long, this.wants, m);
    const own = this.footing.own * w * (quick ? 0 : 1);
    this.owns += (own - this.owns) * Math.min(1, dt * 14);
    let most = 0;
    legs.forEach((l, i) => {
      const f = this.footing.feet[i];
      const k = this.owns;
      l.to.copy(l.ball).sub(shift);
      const land = d.land && on ? Math.max(-0.35, Math.min(0.35, d.land.heightAt(l.to.x + f.x * k, l.to.z + f.z * k) - p.y)) : 0;
      l.up += (land - l.up) * Math.min(1, dt * 18);
      l.to.x += f.x * k;
      l.to.z += f.z * k;
      // (As far up as the pose has it, unless it's come down on its own account.)
      const high = Math.max(0, l.to.y - p.y - BALL * scale);
      l.to.y += -high * f.sits * k + f.lift * long * k + l.up * w;
      // (The heel from the ball of it, and turned as it is.)
      b.setFromAxisAngle(UP, f.yaw * k);
      l.to.add(p2.copy(l.heel).sub(l.ball).applyQuaternion(b));
      l.lie.premultiply(b);
      const flat = (l.to.x - l.hip.x) ** 2 + (l.to.z - l.hip.z) ** 2;
      const reach = long * 0.992;
      const tall = Math.sqrt(Math.max(0.02, reach * reach - flat));
      most = Math.max(most, l.hip.y - l.to.y - tall);
    });
    most = Math.min(0.3, most);
    // (Down as fast as a leg gives, and up again only as fast as one pushes: he's a weight to get moving either way.)
    for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      const k = most > this.drop ? 26 : 12;
      this.drops = (this.drops + k * k * (most - this.drop) * h) * Math.exp(-2 * k * h);
      this.drop = Math.max(0, this.drop + this.drops * h);
    }
    const by = this.drop * w;
    this.hips.position.y -= by / scale;
    this.placed();
    for (const l of legs) {
      l.hip.setFromMatrixPosition(l.upper.matrixWorld);
      l.knee.setFromMatrixPosition(l.lower.matrixWorld);
      l.heel.setFromMatrixPosition(l.foot.matrixWorld);
      reachTo(l, this.root);
    }
  }
  /** Where his legs have got to, and all that's above them. */
  private placed() {
    if (!this.many) return this.root.updateWorldMatrix(false, true);
    if (!this.chain.length) {
      for (let o: THREE.Object3D | null = this.hips; o && o !== this.root; o = o.parent) this.chain.unshift(o);
      for (const l of this.limbs()) this.chain.push(l.upper, l.lower, l.foot, l.toes);
    }
    for (const o of this.chain) {
      o.updateMatrix();
      o.matrixWorld.multiplyMatrices(o.parent!.matrixWorld, o.matrix);
    }
  }
  private chain: THREE.Object3D[] = [];
  private owns = 0;
  private still = 0;
  private tall = 0;
  /** Over into a turn. */
  private into = 0;
  private eyes = 0;
  /** What's never acted twice the same: breath, his weight going from one leg to the other, a look about him. And he's his eyes on
   *  what he's fighting, however far down a blow takes the rest of him (`up`: how much of the way back up to it). */
  private alive(dt: number, up: number, still: number, w: number) {
    this.still += (still - this.still) * Math.min(1, dt * 3);
    this.eyes += (up - this.eyes) * Math.min(1, dt * 10);
    const [t, k] = [this.clock, this.still * w];
    const turn = (o: THREE.Object3D | undefined, x: number, y: number, z: number) => o?.quaternion.multiply(b.setFromEuler(e.set(x * k, y * k, z * k)));
    const sway = Math.sin(t * 0.83) * 0.6 + Math.sin(t * 0.37 + 1) * 0.4;
    const breath = Math.sin(t * 1.9);
    turn(this.spine, 0.012 * breath, 0.03 * sway, 0.03 * sway);
    // (Into a run, and not doubled over in it: he was filmed flat out, and here he's at it all day.)
    this.tall += ((this.key === 'go' ? smooth((this.speed - 3) / 5) : 0) - this.tall) * Math.min(1, dt * 7);
    this.spine?.quaternion.multiply(b.setFromEuler(e.set(-0.2 * this.tall * w, 0, -this.into * w)));
    this.chest?.quaternion.multiply(b.setFromEuler(e.set(-0.14 * this.tall * w, 0, 0)));
    turn(this.chest, -0.03 * breath, 0.02 * sway, -0.02 * sway);
    const look = smooth(Math.sin(t * 0.61) * 1.6 + 0.5) + smooth(Math.sin(t * 0.43 + 2) * 1.6 + 0.5) - 1;
    turn(this.head, 0.03 * Math.sin(t * 0.7), 0.2 * look, 0.03 * sway);
    if (!this.head || !this.root) return;
    // (Level, and the way he's facing.)
    this.head.parent!.updateWorldMatrix(true, false);
    facingOf(this.head.parent!, a).invert().multiply(facingOf(this.root, c));
    const far = 2 * Math.acos(Math.min(1, Math.abs(a.w)));
    if (far > NECK) a.slerp(c.identity(), 1 - (NECK / far) * (1 - smooth((far - AWAY[0]) / (AWAY[1] - AWAY[0]))));
    this.head.quaternion.slerp(a, this.eyes * w);
  }
}
