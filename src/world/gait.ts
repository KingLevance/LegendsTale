/* Gaits made in code. The clips that came with the figures were made for legs a foot long: their stroll is a toy soldier's,
   knees to the belt; their sprint has nothing between it and that; and their walk backward covers a third of the ground it's
   made to. On a grown man's legs it was all a creep, half sat down. Here a stride's made from the ground up, for the legs
   it's to be done with: each foot is set down heel first, stays where it is while the body goes over it, and is peeled up off
   its toes and carried through to the next; the hips ride over the leg that's under them, go over to it, and turn with the
   one that's reaching. As the arms are (see armswing.ts), it's worked out once for each build and written into clips: however
   many are going, there's nothing left to work out while the game runs. */
import * as THREE from 'three';
import { bendTo, LEG_BONES, type Lower, soleAt, SOLES, strained } from './refit';

export interface Gait {
  /** Seconds a stride (both feet), played as made. */
  time: number;
  /** How much of it each foot's on the ground; how far ahead of the hips it comes down, and behind them it leaves (leg's lengths). */
  duty: number;
  ahead: number;
  behind: number;
  /** How high the ball of a foot's picked up; how far out it goes (a share of how far out its hip is), and turned out (radians);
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
  /** Which way it's going, round to the left of the way the legs are facing (radians). */
  slant?: number;
}
export const GAITS = {
  // Upright, the leg all but straight as he goes over it: the hips are highest then, and lowest with both feet down.
  Walking_A: { time: 1, duty: 0.6, ahead: 0.36, behind: -0.45, lift: 0.045, apart: 0.62, out: 0.1, push: 0.78, land: -0.3, drop: 0.022, bob: 0.018, low: 0.05, hip: 0.09, dip: 0.055, over: 0.022 },
  // Weight forward, each foot well down: how anybody covers a few yards with something in their hands.
  Jogging: { time: 0.66, duty: 0.36, ahead: 0.33, behind: -0.56, lift: 0.2, apart: 0.5, out: 0.06, push: 0.9, land: -0.16, drop: 0.055, bob: 0.03, low: 0.17, hip: 0.12, dip: 0.06, over: 0.014 },
  Running_A: { time: 0.46, duty: 0.25, ahead: 0.36, behind: -0.62, lift: 0.34, apart: 0.36, out: 0.03, push: 1, land: -0.14, drop: 0.06, bob: 0.035, low: 0.12, hip: 0.17, dip: 0.07, over: 0.01 },
  // Up on the balls of the feet, knees bent, reaching back for the ground.
  Backpedal: { time: 0.56, duty: 0.42, ahead: -0.46, behind: 0.3, lift: 0.1, apart: 0.95, out: 0.1, push: 0.1, land: 0.5, drop: 0.09, bob: 0.02, low: 0.2, hip: 0.08, dip: 0.03, over: 0.012 },
  // Side on to the way he's going, and looking at whoever it is: turned most of the way to it from the waist down, and the feet go
  // the rest across him.
  Running_Strafe_Left: { time: 0.54, duty: 0.4, ahead: 0.29, behind: -0.36, lift: 0.13, apart: 0.8, out: 0.02, push: 0.7, land: -0.06, drop: 0.09, bob: 0.02, low: 0.19, hip: 0.08, dip: 0.03, over: 0.01, slant: 0.45 },
  Running_Strafe_Right: { time: 0.54, duty: 0.4, ahead: 0.29, behind: -0.36, lift: 0.13, apart: 0.8, out: 0.02, push: 0.7, land: -0.06, drop: 0.09, bob: 0.02, low: 0.19, hip: 0.08, dip: 0.03, over: 0.01, slant: -0.45 },
  // The same with nobody to be careful of, or somebody quicker: at a run, whichever way he's looking.
  Back_Run: { time: 0.44, duty: 0.3, ahead: -0.52, behind: 0.4, lift: 0.17, apart: 0.7, out: 0.06, push: 0.35, land: 0.6, drop: 0.1, bob: 0.03, low: 0.15, hip: 0.1, dip: 0.04, over: 0.01 },
  Left_Run: { time: 0.46, duty: 0.28, ahead: 0.38, behind: -0.52, lift: 0.24, apart: 0.7, out: 0.02, push: 0.9, land: -0.1, drop: 0.085, bob: 0.03, low: 0.14, hip: 0.1, dip: 0.04, over: 0.01, slant: 0.42 },
  Right_Run: { time: 0.46, duty: 0.28, ahead: 0.38, behind: -0.52, lift: 0.24, apart: 0.7, out: 0.02, push: 0.9, land: -0.1, drop: 0.085, bob: 0.03, low: 0.14, hip: 0.1, dip: 0.04, over: 0.01, slant: -0.42 },
} satisfies Record<string, Gait>;
export type GaitName = keyof typeof GAITS;
export const isGait = (clip: string): clip is GaitName => clip in GAITS;

const smooth = (k: number) => k * k * (3 - 2 * k);
/** Where one foot is, `u` of the way through its stride (0: it comes down): along the ground, up off it, and how it's bent. */
export function footAt(g: Gait, u: number): [along: number, up: number, bend: number] {
  u -= Math.floor(u);
  if (u < g.duty) {
    // On the ground: it goes back under him just as fast as he's going on. The heel comes up toward the end of that.
    const k = u / g.duty;
    const bend = g.land * (1 - smooth(Math.min(1, k / 0.22))) + g.push * smooth(Math.max(0, (k - 0.5) / 0.5));
    return [g.ahead + (g.behind - g.ahead) * k, 0, bend];
  }
  // Through the air: leaving as it was going, and coming down as the ground's going (so it neither drags nor stamps).
  const s = (u - g.duty) / (1 - g.duty);
  // (Not all of that, at a run: it's caught up under him, and not left out behind.)
  const run = Math.max(-0.9, Math.min(0.9, ((g.behind - g.ahead) * (1 - g.duty)) / g.duty));
  const [s2, s3] = [s * s, s * s * s];
  const along = (2 * s3 - 3 * s2 + 1) * g.behind + (s3 - 2 * s2 + s) * run + (3 * s2 - 2 * s3) * g.ahead + (s3 - s2) * run;
  // (Up quickly behind him, the heel first; and the toes up as it reaches.)
  const up = g.lift * Math.sin(Math.PI * Math.pow(s, 0.8));
  return [along, up, g.push * (1 - smooth(Math.min(1, s / 0.75))) + g.land * smooth(Math.max(0, (s - 0.55) / 0.45))];
}

/** How fast a leg this long goes over the ground in it, played as made. */
export const groundOf = (g: Gait, leg: number) => (Math.abs(g.ahead - g.behind) * leg) / (g.duty * g.time);

const FRAMES = 24;
/** How far back of the ankle the heel is, for every one of the foot's length ahead of it: what it comes down on. */
const HEEL = 0.35;
/** And how far the ends of the toes are past the ball. */
const TIP = 0.4;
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
  for (let i = 0; i <= FRAMES; i++) {
    const u = (i % FRAMES) / FRAMES;
    times.push((i / FRAMES) * g.time);
    // (+: he's on his left foot.)
    const onLeft = Math.cos((u - g.duty * 0.5) * Math.PI * 2);
    const leads = Math.cos((u - g.duty * 0.08) * Math.PI * 2);
    hips.setFromEuler(turn.set(0, -g.hip * leads * on, g.dip * onLeft, 'YXZ'));
    at.copy(to.hips);
    at.x += g.over * onLeft * to.long;
    at.y = to.legs[0].ankleAt.y + (1 - g.drop - g.bob * (0.5 + 0.5 * Math.cos((u - g.low) * Math.PI * 4))) * to.long - to.legs[0].hip.y;
    const feet = to.legs.map((l, side) => {
      const way = side ? -1 : 1;
      const [along, up, bend] = footAt(g, u + side * 0.5);
      soleAt(l, way * g.out, bend, sole);
      // Over the ball of it with the heel up, and back on the heel with the toes up.
      a.copy(l.ballAt).sub(l.ankleAt);
      b.copy(l.ball).applyQuaternion(sole);
      const flat = r.setFromAxisAngle(Y, way * g.out);
      const pivot = bend >= 0 ? a.applyQuaternion(flat).sub(b) : a.set(0, -l.ankleAt.y, -HEEL * l.ball.length()).applyQuaternion(flat).sub(b.set(0, -l.ankleAt.y, -HEEL * l.ball.length()).applyQuaternion(soleAt(l, way * g.out, bend, r).multiply(out[0].copy(l.lies[2]).invert())));
      foot.set(l.ankleAt.x * g.apart, l.ankleAt.y + up * to.long, to.hips.z);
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
    put(0, hips);
    place.push(at.x, at.y, at.z);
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
      const s = (((u + side * 0.5) % 1) - g.duty) / (1 - g.duty);
      const more = TIP * Math.sin(Math.PI * Math.max(0, s));
      const ball = f.down ? 0 : a.copy(f.l.ball).applyQuaternion(f.sole).y;
      const under = f.down ? 0 : f.l.ballAt.y - f.to.y - ball + Math.max(0, more * (f.l.ballAt.y - f.l.ankleAt.y - ball));
      if (under > 0) {
        f.to.y += under;
        bendTo(f.l, at, hips, f.to, across, f.sole, out);
      }
      out.forEach((x, j) => put(1 + side * 3 + j, x));
      soles.push(f.to.y);
    });
    soles.push(0);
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
