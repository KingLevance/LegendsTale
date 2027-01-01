/* Gaits made in code. The clips that came with the figures were made for legs a foot long: their stroll is a toy soldier's,
   knees to the belt; their sprint has nothing between it and that; and their walk backward covers a third of the ground it's
   made to. On a grown man's legs it was all a creep, half sat down. Here a stride's made from the ground up, for the legs
   it's to be done with: each foot is set down heel first, stays where it is while the body goes over it, and is peeled up off
   its toes and carried through to the next; the hips ride over the leg that's under them, go over to it, and turn with the
   one that's reaching. As the arms are (see armswing.ts), it's worked out once for each build and written into clips: however
   many are going, there's nothing left to work out while the game runs. */
import * as THREE from 'three';
import { bendTo, LEG_BONES, type Lower, soleAt, SOLES, strained } from './refit';
import { FROM_HIPS } from './stance';

export interface Gait {
  /** Seconds a stride (both feet), played as made. */
  time: number;
  /** How much of it each foot's on the ground; how far ahead of the hips it comes down, and behind them it leaves (leg's lengths). */
  duty: number;
  ahead: number;
  behind: number;
  /** How high the ball of a foot's picked up; how far out it goes (leg's lengths, or under its hip if that's nearer), and turned out (radians);
      how far its heel comes up as it pushes off, and how far its toes as it comes down. */
  lift: number;
  apart: number;
  out: number;
  push: number;
  land: number;
  /** The hips: how low (a share of the leg, off its full length), how much lower again at the lowest of each step, and when that
      is; how far they turn with the leading leg, dip to the side that's off the ground, and go over to the one that's on it. */
  drop: number;
  bob: number;
  low: number;
  hip: number;
  dip: number;
  over: number;
  /** ...and how far forward they're tipped into it. */
  tip?: number;
  /** Which way it's going, round to the left of the way the legs are facing (radians). */
  slant?: number;
}
export const GAITS = {
  // Upright, the leg all but straight as he goes over it: the hips are highest then, and lowest with both feet down.
  Walking_A: { time: 1, duty: 0.6, ahead: 0.36, behind: -0.45, lift: 0.045, apart: 0.13, out: 0.1, push: 0.78, land: -0.3, drop: 0.022, bob: 0.018, low: 0.05, hip: 0.09, dip: 0.055, over: 0.022 },
  // Weight forward, each foot well down: how anybody covers a few yards with something in their hands.
  Jogging: { time: 0.66, duty: 0.33, ahead: 0.31, behind: -0.51, lift: 0.2, apart: 0.13, out: 0.06, push: 0.9, land: -0.16, drop: 0.055, bob: 0.03, low: 0.17, hip: 0.12, dip: 0.06, over: 0.014, tip: 0.6 * FROM_HIPS },
  Running_A: { time: 0.46, duty: 0.2, ahead: 0.29, behind: -0.5, lift: 0.34, apart: 0.13, out: 0.03, push: 1, land: -0.14, drop: 0.06, bob: 0.035, low: 0.12, hip: 0.17, dip: 0.07, over: 0.01, tip: FROM_HIPS },
  // Up on the balls of the feet, knees bent, reaching back for the ground.
  Backpedal: { time: 0.56, duty: 0.42, ahead: -0.46, behind: 0.3, lift: 0.1, apart: 0.133, out: 0.1, push: 0.1, land: 0.5, drop: 0.09, bob: 0.02, low: 0.2, hip: 0.08, dip: 0.03, over: 0.012 },
  // Side on to the way he's going, and looking at whoever it is: turned most of the way to it from the waist down, and the feet go
  // the rest across him.
  Running_Strafe_Left: { time: 0.54, duty: 0.4, ahead: 0.29, behind: -0.36, lift: 0.13, apart: 0.115, out: 0.02, push: 0.7, land: -0.06, drop: 0.09, bob: 0.02, low: 0.19, hip: 0.08, dip: 0.03, over: 0.01, slant: 0.45 },
  Running_Strafe_Right: { time: 0.54, duty: 0.4, ahead: 0.29, behind: -0.36, lift: 0.13, apart: 0.115, out: 0.02, push: 0.7, land: -0.06, drop: 0.09, bob: 0.02, low: 0.19, hip: 0.08, dip: 0.03, over: 0.01, slant: -0.45 },
  // The same with nobody to be careful of, or somebody quicker: at a run, whichever way he's looking.
  Back_Run: { time: 0.44, duty: 0.3, ahead: -0.52, behind: 0.4, lift: 0.17, apart: 0.125, out: 0.06, push: 0.35, land: 0.6, drop: 0.1, bob: 0.03, low: 0.15, hip: 0.1, dip: 0.04, over: 0.01 },
  Left_Run: { time: 0.46, duty: 0.28, ahead: 0.38, behind: -0.52, lift: 0.24, apart: 0.115, out: 0.02, push: 0.9, land: -0.1, drop: 0.085, bob: 0.03, low: 0.14, hip: 0.1, dip: 0.04, over: 0.01, slant: 0.42 },
  Right_Run: { time: 0.46, duty: 0.28, ahead: 0.38, behind: -0.52, lift: 0.24, apart: 0.115, out: 0.02, push: 0.9, land: -0.1, drop: 0.085, bob: 0.03, low: 0.14, hip: 0.1, dip: 0.04, over: 0.01, slant: -0.42 },
} satisfies Record<string, Gait>;
export type GaitName = keyof typeof GAITS;
export const isGait = (clip: string): clip is GaitName => clip in GAITS;

const smooth = (k: number) => k * k * (3 - 2 * k);
/** How high a foot's to be before it's gone anywhere (a share of the leg), and how long it has to get there (of the stride). */
const OVER = 0.08;
const CLEAR = 0.08;
const clearOf = (g: Gait) => Math.min(CLEAR, 0.2 * (1 - g.duty));
/** Where one foot is, `u` of the way through its stride (0: it comes down): along the ground, up off it, and how it's bent. */
export function footAt(g: Gait, u: number): [along: number, up: number, bend: number] {
  u -= Math.floor(u);
  // The heel comes up toward the end of the time it's down; at a run it's sooner, and it isn't all the way up till it's off the ground: there
  // are three frames of it down, and all of that in one of them was a foot that flipped over.
  const hurry = Math.min(1, Math.max(0, (0.4 - g.duty) / 0.2));
  const off = g.duty * (0.5 - 0.4 * hurry);
  const upBy = g.duty + 0.13 * hurry;
  const push = g.push * smooth(Math.min(1, Math.max(0, (u - off) / (upBy - off))));
  if (u < g.duty) {
    // On the ground: it goes back under him just as fast as he's going on.
    const k = u / g.duty;
    // (Come down on his toes, backward, he lets himself down off them by degrees.)
    return [g.ahead + (g.behind - g.ahead) * k, 0, g.land * (1 - smooth(Math.min(1, k / (g.land > 0 ? 0.85 : 0.22)))) + push];
  }
  // Through the air. It's straight up off the ground and straight down on to it, as near as anything: till it's clear, and from when
  // it isn't again, it goes along with the ground, or it's scuffed over it at every step.
  const s = (u - g.duty) / (1 - g.duty);
  const pace = (g.behind - g.ahead) / g.duty;
  const clear = clearOf(g);
  const [from, to] = [g.behind + pace * clear, g.ahead - pace * clear];
  const span = 1 - g.duty - 2 * clear;
  const m = Math.min(1, Math.max(0, (u - g.duty - clear) / span));
  // (Not left going at that, at a run: it's caught up under him, and not left out behind.)
  const most = g.land > 0 ? 0.3 : 0.9;
  const run = Math.max(-most, Math.min(most, pace * span));
  const [s2, s3] = [m * m, m * m * m];
  const along = m <= 0 ? g.behind + pace * (u - g.duty) : m >= 1 ? g.ahead + pace * (u - 1) : (2 * s3 - 3 * s2 + 1) * from + (s3 - 2 * s2 + m) * run + (3 * s2 - 2 * s3) * to + (s3 - s2) * run;
  // (Up quickly behind him, the heel first; and the toes up as it reaches.)
  const up = g.lift * Math.sin(Math.PI * Math.pow(s, 0.8)) + OVER * Math.min(1, (u - g.duty) / clear, (1 - u) / clear);
  // (Reaching behind him for it with his toes, that's left till he's past: or they'd be hanging as they came through.)
  const [past, late] = g.land > 0 ? [0.45, 0.6] : [0.75, 0.55];
  return [along, up, push * (1 - smooth(Math.min(1, s / past))) + g.land * smooth(Math.max(0, (s - late) / (1 - late)))];
}

/** How fast a leg this long goes over the ground in it, played as made. */
export const groundOf = (g: Gait, leg: number) => (Math.abs(g.ahead - g.behind) * leg) / (g.duty * g.time);

const FRAMES = 40;
/** How fast a foot's picked up on that account (leg's lengths a second). */
const SNATCH = 7;
/** Each of a round of numbers no more than `most` less than the ones beside it. */
function spread(m: number[], most: number) {
  const n = m.length;
  for (let i = 0; i < 2 * n; i++) m[(i + 1) % n] = Math.max(m[(i + 1) % n], m[i % n] - most);
  for (let i = 2 * n; i > 0; i--) m[(i - 1) % n] = Math.max(m[(i - 1) % n], m[i % n] - most);
}
/** How far back of the ankle the heel is, for every one of the foot's length ahead of it: what it comes down on. */
const HEEL = 0.35;
/** How far out a broad figure's feet go: this share of how far out its hips are. */
const BROAD = 0.82;
const Y = new THREE.Vector3(0, 1, 0);
/** One gait's legs and hips, for this build. (Told as `refit` tells them.) */
export function strideOf(g: Gait, to: Lower): THREE.KeyframeTrack[] {
  const [times, place, soles] = [[], [], []] as number[][];
  const turns = LEG_BONES.map(() => [] as number[]);
  const [at, foot, a, b, across] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  const [hips, sole, r] = [0, 1, 2].map(() => new THREE.Quaternion());
  const out = [0, 1, 2].map(() => new THREE.Quaternion());
  const turn = new THREE.Euler();
  const put = (k: number, x: THREE.Quaternion) => {
    const v = turns[k];
    const n = v.length;
    const w = n && v[n - 4] * x.x + v[n - 3] * x.y + v[n - 2] * x.z + v[n - 1] * x.w < 0 ? -1 : 1;
    v.push(x.x * w, x.y * w, x.z * w, x.w * w);
  };
  const [sin, cos] = [Math.sin(g.slant ?? 0), Math.cos(g.slant ?? 0)];
  const on = Math.sign(g.ahead - g.behind);
  const clear = clearOf(g);
  // (A foot half as long as the leg it's on isn't rolled over like a small one: there'd be no getting its toes past the ground.)
  const flat = Math.min(1, (0.4 * to.long) / (to.legs[0].ball.length() + to.legs[0].tip));
  // (How much further up each foot has to be, all through it, to have its toes clear: gone through once for that, and then again with
  // it spread over the frames either side, so that it isn't snatched up.)
  const more = [0, 1].map(() => new Array<number>(FRAMES).fill(0));
  for (let i = -FRAMES; i <= FRAMES; i++) {
    const trial = i < 0;
    const u = ((i + FRAMES) % FRAMES) / FRAMES;
    if (!i) for (const m of more) spread(m, (SNATCH * g.time) / FRAMES);
    if (!trial) times.push((i / FRAMES) * g.time);
    // (+: he's on his left foot.)
    const onLeft = Math.cos((u - g.duty * 0.5) * Math.PI * 2);
    const leads = Math.cos((u - g.duty * 0.08) * Math.PI * 2);
    hips.setFromEuler(turn.set(g.tip ?? 0, -g.hip * leads * on, g.dip * onLeft, 'YXZ'));
    at.copy(to.hips);
    at.x += g.over * onLeft * to.long;
    at.y = to.legs[0].ankleAt.y + (1 - g.drop - g.bob * (0.5 + 0.5 * Math.cos((u - g.low) * Math.PI * 4))) * to.long - to.legs[0].hip.y;
    const feet = to.legs.map((l, side) => {
      const way = side ? -1 : 1;
      const [along, up, rolled] = footAt(g, u + side * 0.5);
      const bend = rolled * flat;
      soleAt(l, way * g.out, bend, sole);
      // Over the ball of it with the heel up, and back on the heel with the toes up.
      a.copy(l.ballAt).sub(l.ankleAt);
      b.copy(l.ball).applyQuaternion(sole);
      const level = r.setFromAxisAngle(Y, way * g.out);
      const pivot = bend >= 0 ? a.applyQuaternion(level).sub(b) : a.set(0, -l.ankleAt.y, -HEEL * l.ball.length()).applyQuaternion(level).sub(b.set(0, -l.ankleAt.y, -HEEL * l.ball.length()).applyQuaternion(soleAt(l, way * g.out, bend, r).multiply(out[0].copy(l.lies[2]).invert())));
      // (Out far enough for one boot to go by the other, which are thick for the legs they're on: any nearer and they went through each
      // other at every step. And hips a yard across, in under him by only so much of it.)
      const wide = Math.abs(l.ankleAt.x);
      foot.set(way * Math.max(Math.min(wide, g.apart * to.long), wide * BROAD), l.ankleAt.y + up * to.long, to.hips.z);
      foot.x += (along * sin) * to.long;
      foot.z += (along * cos) * to.long;
      foot.add(pivot);
      return { l, way, to: foot.clone(), sole: sole.clone(), down: up === 0 };
    });
    // (Never so high that a foot that's to be on the ground is off it.)
    for (const f of feet) {
      if (!f.down) continue;
      a.copy(f.l.hip).applyQuaternion(hips);
      const aside = (at.x + a.x - f.to.x) ** 2 + (at.z + a.z - f.to.z) ** 2;
      at.y = Math.min(at.y, f.to.y - a.y + Math.sqrt(Math.max(0, (0.992 * to.long) ** 2 - aside)));
    }
    if (!trial) {
      put(0, hips);
      place.push(at.x, at.y, at.z);
    }
    feet.forEach((f, side) => {
      across.set(1, 0, 0).applyAxisAngle(Y, f.way * g.out * 0.6);
      for (let k = 0; ; k++) {
        bendTo(f.l, at, hips, f.to, across, f.sole, out);
        const far = strained(f.l, out[2]);
        if (Math.abs(far) < 0.01 || k > 11) break;
        // (No further than an ankle bends: in the air the foot goes with the shin, and on the ground the heel comes up over the ball.)
        a.copy(f.l.ball).applyQuaternion(f.sole);
        f.sole.premultiply(r.setFromAxisAngle(b.set(1, 0, 0).applyAxisAngle(Y, f.way * g.out), far));
        if (f.down) f.to.add(a.sub(b.copy(f.l.ball).applyQuaternion(f.sole)));
      }
      // (And its toes clear of the ground as it's brought through: a short leg with a long foot on it hasn't the height to spare.)
      const s = (u + side * 0.5) % 1;
      if (!f.down) {
        const ball = a.copy(f.l.ball).applyQuaternion(f.sole);
        // (How far over it's tipped: past straight down, some of them, with the shin level behind it.)
        const steep = Math.atan2(-ball.y, ball.x * f.way * Math.sin(g.out) + ball.z * Math.cos(g.out)) - Math.atan2(f.l.ankleAt.y - f.l.ballAt.y, f.l.ballAt.z - f.l.ankleAt.z);
        const hang = 1.1 * f.l.tip * Math.sin(Math.min(Math.PI / 2, Math.max(0, steep)));
        const under = f.l.ballAt.y - f.to.y - ball.y + OVER * to.long * Math.min(1, (s - g.duty) / clear, (1 - s) / clear) + hang * smooth(Math.min(1, (s - g.duty) / (2 * clear), (1 - s) / (2 * clear)));
        const k = Math.round(u * FRAMES);
        if (trial) {
          more[side][k] = Math.max(0, under / to.long);
          return;
        }
        const up = Math.min(more[side][k], SNATCH * g.time * Math.min(s - g.duty, 1 - s)) * to.long;
        if (up > 0) {
          f.to.y += up;
          bendTo(f.l, at, hips, f.to, across, f.sole, out);
        }
      }
      if (trial) return;
      out.forEach((x, j) => put(1 + side * 3 + j, x));
      soles.push(f.to.y);
    });
    if (!trial) soles.push(0);
  }
  return [new THREE.VectorKeyframeTrack('hips.position', times, place), new THREE.VectorKeyframeTrack(`${SOLES}.position`, times, soles), ...LEG_BONES.map((o, i) => new THREE.QuaternionKeyframeTrack(`${o}.quaternion`, times, turns[i]))];
}
/** What the rest of him does in one, at the same pace: the run's own, or (backward it's a man on his guard, not one running) the
    stand's. */
const TOPS: Partial<Record<GaitName, string>> = { Backpedal: 'Idle', Back_Run: 'Idle', Jogging: 'Running_A', Left_Run: 'Running_Strafe_Left', Right_Run: 'Running_Strafe_Right' };
export const topOf = (name: GaitName) => TOPS[name] ?? name;
/** A clip played through in `time` seconds. */
export function paced(clip: THREE.AnimationClip, time: number): THREE.AnimationClip {
  const k = time / clip.duration;
  return new THREE.AnimationClip(clip.name, time, clip.tracks.map((t) => {
    const c = t.clone();
    for (let i = 0; i < c.times.length; i++) c.times[i] *= k;
    return c;
  }));
}

/** Above these it's a jog, and a run. Between a stroll and a sprint there was nothing: whoever closed in on you at a trot was
 *  sprinting in slow motion, or sliding along at a walk. (Whoever's at one keeps to it a little past where they'd have taken it up.) */
const JOGS = 1.9;
const RUNS = 4.1;
/** ...and where one gives way to the other for anybody who's facing one way and going another: how he goes under it, and over. */
const SHUFFLES = 3.1;
export type Aside = 'back' | 'left' | 'right';
export const SIDELONG: Record<Aside, [GaitName, GaitName]> = { back: ['Backpedal', 'Back_Run'], left: ['Running_Strafe_Left', 'Left_Run'], right: ['Running_Strafe_Right', 'Right_Run'] };
/** Slower than this he's standing. */
export const STIRS = 0.4;
/** Which of them anybody goes at this speed in, who was in `was` till now, with legs this long (`reach`, to most people's). */
export function goesIn(speed: number, dir: Aside | undefined, was: string, reach: number): GaitName | null {
  if (!(speed > STIRS)) return null;
  const k = Math.sqrt(reach);
  // (Facing one way and going another: at a shuffle, or at a run.)
  if (dir) return speed > SHUFFLES * k + (was === SIDELONG[dir][1] ? -0.3 : 0.1) ? SIDELONG[dir][1] : SIDELONG[dir][0];
  if (speed > RUNS * k + (was === 'Running_A' ? -0.3 : 0.1)) return 'Running_A';
  return speed > JOGS * k + (was === 'Jogging' ? -0.2 : 0.1) ? 'Jogging' : 'Walking_A';
}
/** How fast each is played: none any slower or quicker than this, whatever the ground's doing. */
export const paceOf = (g: GaitName, speed: number, covers: number) => Math.min(g === 'Walking_A' ? 2.2 : 1.9, Math.max(g === 'Jogging' || g === 'Running_A' ? 0.5 : 0.4, speed / covers));
/** Which way he's going, if it's not the way he's facing. */
export function asideOf(vx: number, vz: number, yaw: number): Aside | undefined {
  const speed = Math.hypot(vx, vz);
  if (speed <= STIRS) return undefined;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const left = (vx * cos - vz * sin) / speed;
  return (vx * sin + vz * cos) / speed < -0.5 ? 'back' : Math.abs(left) > 0.75 ? (left > 0 ? 'left' : 'right') : undefined;
}
