/* Krampus, who comes in Whiteout when there's a boss in the snow (krampus.ts): when he does each thing, how he holds himself
   as he does it, and where the two of them are all the while. (See snowway.ts for how a line of poses reads.) Every place is
   in fifths of his height, from where the boss stood: x to the caster's right, z away from them. */
import type { Line } from './snowway';

export const KRAMPUS = {
  bells: 0.05, // out of the white
  stop: 2.15,
  heave: 2.4, // the sack, off his shoulder
  set: 2.8, // and down
  look: 3.2,
  gone: 3.68, // and he isn't there
  left: 3.95, // where is he?
  right: 4.6,
  found: 5.3, // there's the boss; and he's by himself
  // Three times over: gone from wherever he's looked for, and there again with the blow already on its way.
  back: 5.62, // behind him, off the ground
  one: 6.4,
  step: 6.58,
  there: 6.86, // where he's flying to
  two: 7.28,
  step2: 7.44,
  over: 7.66, // and over him
  three: 8.04,
  ground: 8.22,
  bounce: 8.55,
  slid: 9.1,
  lands: 8.5,
  charge: 9.05,
  // Hand to hand: one thing at a time.
  clash: 9.85,
  miss: 10.5, // the boss's goes through where he was
  again: 10.62, // and he's over him
  drop: 11.05,
  caught: 11.75, // the boss gets one in
  upper: 12.6, // his hand goes up, the snow does, and the boss with it
  lash: 13.25, // and down again
  land: 13.47,
  root: 13.85,
  held: 14.45,
  wind: 14.55,
  blow: 15.7,
  rise: 16.4,
  dash: 16.8, // back to it: over the top of him
  bag: 17.45,
  lift: 17.7,
  glance: 18.2,
  away: 18.65,
  end: 19.95,
};
const K = KRAMPUS;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (s: number, a: number, b: number) => (s <= a ? 0 : s >= b ? 1 : (s - a) / (b - a));
const soft = (k: number) => k * k * (3 - 2 * k);
/** How fast it goes by, from here on: brisk while he's only coming, or going; a little slower when there's a blow to be seen. */
const PACE: [number, number][] = [[0, 1.3], [KRAMPUS.back, 1.15], [KRAMPUS.wind, 1.08], [KRAMPUS.rise, 1.3], [KRAMPUS.end, 1]];
export const krampusPace = (s: number) => PACE.findLast(([from]) => s >= from)?.[1] ?? 1;
/** How long that makes it, really. */
export const KRAMPUS_LASTS = PACE.slice(0, -1).reduce((n, [from, pace], i) => n + (PACE[i + 1][0] - from) / pace, 0);

type At = [number, number];
/** Where he stops, and which way he turns to set it down; where that puts it; and where he came out of. */
export const BAG: At = [-7.5, -2];
export const SET_YAW = 2.55;
export const SACK: At = [BAG[0] + 0.95 * Math.sin(SET_YAW) - 1.45 * Math.cos(SET_YAW), BAG[1] + 0.95 * Math.cos(SET_YAW) + 1.45 * Math.sin(SET_YAW)];
const OUT: At = [-13, -1];
/** Where the camera is while it looks for him. */
export const EYE: At = [-4.5, -9];
/** The way the boss goes, the first time; and off to the camera's side of that. */
export const F: At = [0.9, -0.436];
export const N: At = [-0.436, -0.9];
/** Every blow that lands: when; how hard, next to the rest (they build: the trades are light, the three out of nowhere more, the last of
 *  those more again, and the very last by far the most); how long it all stands still on it, really; and the way it goes (up in the middle). */
export const BLOWS: { t: number; hard: number; hold: number; way: [number, number, number] }[] = [
  { t: K.one, hard: 0.65, hold: 0.06, way: [F[0], 0.12, F[1]] },
  { t: K.two, hard: 0.7, hold: 0.06, way: [-0.9 * F[0], 0.4, -0.9 * F[1]] },
  { t: K.three, hard: 1, hold: 0.09, way: [-0.3 * F[0], -1, -0.3 * F[1]] },
  { t: K.ground, hard: 0.5, hold: 0, way: [-0.6 * F[0], 0.8, -0.6 * F[1]] }, // (the ground's)
  { t: K.clash, hard: 0.35, hold: 0.04, way: [-F[0], 0.1, -F[1]] },
  { t: K.drop, hard: 0.6, hold: 0.07, way: [-F[0], 0.05, -F[1]] },
  { t: K.caught, hard: 0.2, hold: 0.03, way: [F[0], 0.2, F[1]] }, // (the boss's)
  { t: K.upper, hard: 0.75, hold: 0.07, way: [-0.2 * F[0], 1, -0.2 * F[1]] },
  { t: K.lash, hard: 0.4, hold: 0.04, way: [-0.3 * F[0], -1, -0.3 * F[1]] },
  { t: K.blow, hard: 1.5, hold: 0.14, way: [-F[0], 0.1, -F[1]] },
];
/** How long he's stood still on them, all told. */
export const HELD = BLOWS.reduce((n, b) => n + b.hold, 0);
/** Where he meets him, and where the boss ends up on his feet. */
const MET: At = [10.5, -5.08];
const UP: At = [2, -0.97];
/** Behind him, on the line he's to go along; the top of the second, where the third finds him; and where that puts him down. */
const BEHIND: At = [-1.89, 0.916];
const PEAK: At = [UP[0] + F[0] * 6.3, UP[1] + F[1] * 6.3];
const PEAK_Y = 4.2;
/** Along the fight, from where the boss got up, toward him: the boss, and Krampus. */
const BOSS_ALONG: [number, number][] = [
  [K.clash, 0], [K.clash + 0.3, -1.0], [K.miss - 0.12, -0.9], [K.miss + 0.1, -0.45], [K.drop, -0.5], [K.drop + 0.2, -0.65], [K.caught - 0.15, -0.65], [K.caught, -0.35], [K.upper, -0.35], [K.lash, -1.7], [K.land, -2.2], [K.root, -2.6], [K.blow, -2.6], [K.blow + 0.55, -5.8],
];
/** How high the snow throws him; and where he's been left when that's done with. */
const THROWN = 3.5;
/** Where he throws the last of them from. */
const STOOD = 0.5;
const HIS_ALONG: [number, number][] = [
  [K.charge, 8], [K.clash - 0.02, 3.0], [K.clash + 0.2, 2.5], [K.miss - 0.46, 2.5], [K.miss - 0.18, 2.85], [K.miss + 0.05, 2.85], [K.miss + 0.07, 3.7], [K.again, 3.7], [K.drop - 0.14, 2.8], [K.drop, 1.5], [K.drop + 0.1, 1.45], [K.drop + 0.32, 2.6],
  [K.caught - 0.3, 2.6], [K.caught - 0.06, 2.25], [K.caught, 2.25], [K.caught + 0.22, 3.1], [K.upper - 0.34, 3.1], [K.upper - 0.06, 2.6], [K.lash - 0.2, 2.6], [K.lash + 0.02, 2.25],
  [K.root - 0.26, 2.25], [K.root + 0.02, 1.8], [K.wind, 1.8], [K.wind + 0.32, 2.3], [K.blow - 0.13, 2.3], [K.blow, STOOD], [K.rise, STOOD],
];
/** On his feet, he's heavy: he goes nowhere but by a step, one foot and then the other, each picked up, put down and staying
    there; and all of him comes down on it. (`at`, `to`: when; `d0`, `d1`: along the fight; `left`: which foot's first.) */
const STEPS = HIS_ALONG.flatMap(([at, d0], i) => {
  const [to, d1] = HIS_ALONG[i + 1] ?? [at, d0];
  const afoot = (at > K.clash - 0.1 && to < K.miss) || (at > K.drop + 0.33 && to <= K.rise);
  return afoot && Math.abs(d1 - d0) > 0.1 ? [{ at, to, d0, d1 }] : [];
}).map((q, i) => ({ ...q, left: i % 2 === 0 }));
/** (How much of a step each foot’s in the air for: the second’s not up till the first is down.) */
const FIRST = 0.5;
const SECOND = 0.5;
/** Where a foot is in that: how much of the way, and how far through the air. */
const treads = (k: number, first: boolean) => (first ? seg(k, 0, FIRST) : seg(k, SECOND, 1));
/** All his weight, moved: slow to start, and stopped by the foot that comes down under it. */
const heave = (k: number) => k * k * (2 - k);
/** Every time a hoof of his comes down with him on it: when, how hard, and where (on the ground). Coming down out of the air's
    the hardest. */
export const STOMPS: { t: number; hard: number; x: number; z: number }[] = [
  ...STEPS.flatMap(({ at, to, d1 }) => {
    const [x, z] = [UP[0] + F[0] * d1, UP[1] + F[1] * d1];
    return [{ t: mix(at, to, FIRST), hard: 0.6, x, z }, { t: to, hard: 1, x, z }];
  }),
  { t: K.lands, hard: 2.6, x: UP[0] + F[0] * 8, z: UP[1] + F[1] * 8 },
  { t: K.drop + 0.32, hard: 2, x: UP[0] + F[0] * 2.6, z: UP[1] + F[1] * 2.6 },
  { t: K.bag, hard: 2.2, x: BAG[0], z: BAG[1] },
].sort((a, b) => a.t - b.t);
/** What his feet and his weight do about it: each foot, up and ahead of where it'd be, and how far he sinks (his own heights). */
export function treadAt(s: number): { l: [number, number]; r: [number, number]; sink: number } {
  const out = { l: [0, 0] as [number, number], r: [0, 0] as [number, number], sink: 0 };
  const step = STEPS.find((q) => s >= q.at && s < q.to);
  if (step) {
    const k = seg(s, step.at, step.to);
    const d = along(HIS_ALONG, s);
    for (const foot of ['l', 'r'] as const) {
      const u = treads(k, step.left === (foot === 'l'));
      // (He faces back along it: nearer the boss is ahead of him.)
      out[foot] = [Math.min(0.09, 0.03 + 0.07 * Math.abs(step.d1 - step.d0)) * 4 * u * (1 - u), (d - mix(step.d0, step.d1, soft(u))) / 5];
    }
  }
  for (const { t, hard } of STOMPS) {
    if (s < t || s > t + 0.7) continue;
    // (Down hard, and up out of it slowly.)
    const k = (s - t) / 0.07;
    out.sink += 0.022 * hard * k * Math.exp(1 - k);
  }
  return out;
}
/** On his way in through the air: hung there a moment, and then all of it at once. */
const falls = (s: number, from: number, hit: number) => {
  const k = seg(s, from, hit);
  return 0.34 * k + 0.66 * k ** 5;
};
/** (Hit, he's gone: nearly all of it at once, and then he only slides.) */
const KNOCKED = [K.clash, K.drop, K.blow];
const knocked = (k: number) => 1 - (1 - k) ** 2.8;
function along(rows: [number, number][], s: number) {
  let i = 0;
  while (i < rows.length - 1 && s >= rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]];
  const k = b ? (s - a[0]) / (b[0] - a[0]) : 0;
  return !b || s <= a[0] ? a[1] : mix(a[1], b[1], rows === HIS_ALONG ? (a[0] > K.clash && a[0] < K.blow - 0.2 ? heave(k) : soft(k)) : KNOCKED.includes(a[0]) ? knocked(k) : soft(k));
}
const on = (from: At, way: At, d: number): At => [from[0] + way[0] * d, from[1] + way[1] * d];
const between = (a: At, b: At, k: number): At => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const facing = (a: At, b: At) => Math.atan2(b[0] - a[0], b[1] - a[1]);
const veer = (a: number, b: number, k: number) => a + ((((b - a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * soft(k);

export interface Spot {
  x: number;
  z: number;
  /** Off the ground. */
  y: number;
  yaw: number;
}
/** The boss: `spin`, head over heels. */
export function bossAt(s: number): Spot & { spin: number } {
  const [e, away] = [Math.atan2(F[0], F[1]), Math.atan2(-F[0], -F[1])];
  if (s < K.one) {
    // Watching him; looking about for him; and starting round, too late.
    const toBag = facing([0, 0], BAG);
    const toEye = facing([0, 0], EYE);
    const looks = veer(veer(toBag, toEye - 0.5, seg(s, K.gone + 0.25, K.left + 0.5)), Math.atan2(F[0], F[1]) + 0.5, seg(s, K.right, K.found + 0.1));
    return { x: 0, z: 0, y: 0, yaw: looks + 0.5 * soft(seg(s, K.one - 0.42, K.one)), spin: 0 };
  }
  if (s < K.two) {
    const k = seg(s, K.one, K.two);
    const [x, z] = between([0, 0], MET, 1 - (1 - k) ** 1.25);
    return { x, z, y: 2.5 * k + 4 * 0.9 * k * (1 - k), yaw: away, spin: -1.35 * soft(k) };
  }
  if (s < K.slid + 0.01) {
    const first = on(UP, F, 5.3);
    const next = on(UP, F, 2.6);
    if (s < K.three) {
      // Back the way he came, and up.
      const k = 1 - (1 - seg(s, K.two, K.three)) ** 1.8;
      const [x, z] = between(MET, PEAK, k);
      return { x, z, y: mix(2.5, PEAK_Y, k), yaw: away, spin: mix(-1.35, -1.75, k) };
    }
    if (s < K.ground) {
      const k = seg(s, K.three, K.ground);
      const [x, z] = between(PEAK, first, k);
      return { x, z, y: PEAK_Y * (1 - k ** 1.5), yaw: away, spin: mix(-1.75, -Math.PI / 2, k) };
    }
    if (s < K.bounce) {
      const k = seg(s, K.ground, K.bounce);
      const [x, z] = between(first, next, k);
      return { x, z, y: 4 * 1.2 * k * (1 - k), yaw: veer(away, e, k), spin: mix(-Math.PI / 2, -2 * Math.PI, k) };
    }
    const k = seg(s, K.bounce, K.slid);
    const [x, z] = between(next, UP, 1 - (1 - k) ** 2);
    return { x, z, y: 0, yaw: e, spin: 0 };
  }
  const [x, z] = on(UP, F, along(BOSS_ALONG, s));
  // Off his feet, right over on to his back in the air; hung there; flat down out of it; and stood up again, by what's got hold of him.
  const [up, down, back] = [seg(s, K.upper, K.lash), seg(s, K.lash, K.land), seg(s, K.land, K.root)];
  const y = s < K.lash ? THROWN * (1 - (1 - up) ** 2.2) : s < K.land ? THROWN * (1 - down ** 1.6) : 4 * 0.7 * back * (1 - back);
  const spin = s < K.lash ? -1.75 * (1 - (1 - up) ** 1.7) : s < K.land ? mix(-1.75, -1.45, down) : mix(-1.45 - 0.25 * Math.sin(back * Math.PI), 0, soft(seg(s, K.root, K.held)));
  return { x, z, y, yaw: e, spin };
}
/** Him; `gone`: how far he's gone on his feet; `step`: how much of him isn't there (1: he's between one place and the next). */
export function krampusAt(at: number, taken = false): Spot & { gone: number; step: number } {
  const s = homeAt(at, taken);
  const away = Math.atan2(-F[0], -F[1]);
  const out = (at: number) => seg(s, at - 0.09, at + 0.03);
  const come = (at: number) => 1 - seg(s, at, at + 0.12);
  const walk = facing(OUT, BAG);
  if (s < K.gone + 0.1) {
    const k = seg(s, 0, K.stop);
    const [x, z] = between(OUT, BAG, k * (1.12 - 0.12 * k));
    return { x, z, y: 0, yaw: veer(walk, SET_YAW, seg(s, K.stop - 0.15, K.set - 0.1)), gone: Math.hypot(x - OUT[0], z - OUT[1]), step: out(K.gone) };
  }
  if (s < K.step + 0.1) {
    // Behind him: coming down out of the air at the back of his head.
    const k = falls(s, K.back, K.one) + 0.1 * seg(s, K.one, K.step);
    const [x, z] = between([BEHIND[0] * 2.1, BEHIND[1] * 2.1], [BEHIND[0] * 0.95, BEHIND[1] * 0.95], k);
    return { x, z, y: Math.max(0.5, mix(2.7, 0.9, k)), yaw: facing(BEHIND, [0, 0]) + 0.1 * seg(s, K.one, K.one + 0.2), gone: 0, step: Math.max(come(K.back), out(K.step)) };
  }
  if (s < K.step2 + 0.05) {
    const k = falls(s, K.there, K.two) + 0.12 * seg(s, K.two, K.step2);
    const [x, z] = on(MET, F, mix(4.0, 2.3, k));
    return { x, z, y: mix(2.9, 2.0, k), yaw: away, gone: 0, step: Math.max(come(K.there), out(K.step2)) };
  }
  if (s < K.charge) {
    // Over him; and down after him.
    const k = falls(s, K.over, K.three);
    const down = seg(s, K.three + 0.1, K.lands);
    const [x, z] = on(UP, F, mix(mix(6.3 + 2.2, 6.3 + 0.55, k), 8, soft(down)));
    return { x, z, y: mix(mix(PEAK_Y + 3.4, PEAK_Y + 1.3, k), 0, down * down), yaw: away, gone: 0, step: come(K.over) };
  }
  if (s < K.rise) {
    const d = along(HIS_ALONG, s);
    const [x, z] = on(UP, F, d);
    // (The boss's blow goes through where he was, and he's coming down on him.)
    const up = s < K.miss + 0.06 || s > K.drop + 0.32 ? 0 : s < K.drop ? mix(3.7, 0.8, falls(s, K.again, K.drop)) : 0.8 * (1 - seg(s, K.drop + 0.05, K.drop + 0.32) ** 2);
    // (It's further than his legs go round for: he's all but flying.)
    return { x, z, y: up, yaw: away, gone: s < K.clash ? (8 - d) * 0.62 : 0, step: s < K.miss + 0.05 ? out(K.miss) : come(K.again) };
  }
  // Back to his sack, with the boss down between him and it: in one, and well over his head.
  const from = on(UP, F, STOOD);
  const k = seg(s, K.dash, K.bag);
  const [x, z] = between(from, BAG, k);
  // (Round to the boss, to see to him; and back.)
  const sees = taken ? soft(seg(at, K.lift, K.lift + 0.22)) * (1 - soft(seg(at, K.lift + TAKE.still + 0.1, K.lift + TAKES + 0.15))) : 0;
  const yaw = veer(veer(away, facing(from, BAG), seg(s, K.rise, K.dash)), SET_YAW, seg(s, K.dash + 0.25, K.bag));
  return { x, z, y: 4 * 4.3 * k * (1 - k), yaw: yaw + (TO_HIM - SET_YAW) * sees, gone: 0, step: out(K.away) };
}

/* What becomes of the boss, if that last blow was the end of him: he goes in the sack. Krampus has it down on its side with the
   neck of it open, what's in there reaches out for him, and in he goes, feet first; it's pulled to, it kicks, it's shaken, and it
   doesn't kick any more. All of that comes in between his getting back to it (K.lift) and his picking it up. */
export const TAKE = { reach: 0.28, grip: 0.62, pull: 0.78, in: 1.42, shut: 1.52, kick: 1.72, kick2: 2.02, shake: 2.3, still: 2.46 };
export const TAKES = 2.85;
/** (His own poses for it come after the rest, on the one line.) */
const TOOK = K.end + 3;
/** Where he is in his poses, and how far on in the rest of it: `s` is by the clock. */
export const posedAt = (s: number, taken: boolean) => (taken && s > K.lift ? TOOK + s - K.lift : s);
export const homeAt = (s: number, taken: boolean) => (taken && s > K.lift ? Math.max(K.lift, s - TAKES) : s);
/** The way he turns to do it, and where that puts the sack. */
const TO_HIM = 1.35;
export const MOUTH: At = [BAG[0] + 0.95 * Math.sin(TO_HIM) - 1.0 * Math.cos(TO_HIM), BAG[1] + 0.95 * Math.cos(TO_HIM) + 1.0 * Math.sin(TO_HIM)];
/** Where the boss lies, and the way from the sack to him. */
const FELL = on(UP, F, -5.8);
export const OUT_TO: At = (() => {
  const [x, z] = [FELL[0] - MOUTH[0], FELL[1] - MOUTH[1]];
  const d = Math.hypot(x, z);
  return [x / d, z / d];
})();
/** The boss, done for: over on his back; jerked round by the ankles; and in. (`size`: how much of him there's room for.) */
export function takenAt(s: number): Spot & { spin: number; size: number } {
  const b = bossAt(s);
  const over = soft(seg(s, K.blow + 0.4, K.blow + 0.85));
  const r = s - K.lift;
  const round = veer(b.yaw, Math.atan2(-OUT_TO[0], -OUT_TO[1]), seg(r, TAKE.grip, TAKE.pull + 0.16));
  const k = seg(r, TAKE.pull, TAKE.in) ** 2.1;
  const from = Math.hypot(FELL[0] - MOUTH[0], FELL[1] - MOUTH[1]);
  const d = mix(from, 0.3, k);
  const y = 0.25 * Math.sin(Math.PI * seg(s, K.blow + 0.85, K.blow + 1.08));
  if (r < 0) return { ...b, y, yaw: b.yaw, spin: -1.5 * over, size: 1 };
  return { x: MOUTH[0] + OUT_TO[0] * d, z: MOUTH[1] + OUT_TO[1] * d, y, yaw: round, spin: -1.5, size: mix(0.12, 1, soft(seg(d, 0.6, 3.1))) };
}

/** Picking it up, and going. */
const HOME: Line = [
  [K.lift, { r: [0.4, -0.74, 0.52], chest: [0.5, -0.12, -0.1], spine: [0.2, 0, 0], head: [0, 0, 0], fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], y: -0.14, hold: 1, flare: 0 }],
  [K.lift + 0.18, { r: [0.35, 0.1, 0.95], chest: [0.1, -0.15, 0], spine: [0.05, 0, 0], y: -0.03 }],
  [K.lift + 0.32, { r: [0.1, 0.62, 0.3], chest: [-0.05, 0, 0] }],
  [K.glance - 0.08, { r: [0.0, 0.34, 0.2], l: [0.42, -0.84, 0.1], chest: [0.14, 0, -0.07], spine: [0.06, 0, 0], y: -0.02 }],
  // Over his shoulder, at whoever's watching.
  [K.glance + 0.12, { head: [0.02, 0.62, 0], chest: [0.1, 0.22, -0.07] }],
  // (And something for him, off the back of his hand.)
  [K.away - 0.32, { l: [0.42, -0.7, 0.3] }],
  [K.away - 0.16, { l: [0.55, 0.45, 0.55], head: [0.06, 0.66, 0.05] }],
  [K.end, { head: [0.06, 0.66, 0.05] }],
];
/** Seeing to the boss. (Down over the sack; a hand out to what's coming out of it; hauled in; the neck of it pulled to, and it kicks.) */
const CROUCHED: Line[number][1] = { tall: 0, tip: [0, 0, 0], hips: [0, 0, 0], go: [0, 0], run: 0, r: [0.4, -0.74, 0.52], l: [0.6, -0.7, -0.1], chest: [0.5, -0.12, -0.1], spine: [0.2, 0, 0], head: [0, 0, 0], fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], y: -0.14, hold: 1, flare: 0, jaw: 0, hl: [0, 0, 0], hr: [0, 0, 0] };
const TAKING: Line = ([
  [-1, CROUCHED],
  [0, CROUCHED],
  [0.2, { r: [0.5, -0.78, 0.42], l: [0.5, -0.45, 0.4], chest: [0.45, 0.1, 0], head: [-0.25, 0, 0], y: -0.18, fl: [0.03, 0, 0.14], fr: [0.05, 0, -0.14] }],
  [TAKE.reach + 0.06, { l: [0.45, 0.2, 0.92], hl: [-0.5, 0, 0], chest: [0.32, -0.35, 0], spine: [0.15, -0.1, 0], head: [-0.25, 0.35, 0], jaw: 0.12 }],
  [TAKE.grip, { l: [0.4, 0.16, 0.95], chest: [0.36, -0.42, 0] }],
  [TAKE.pull + 0.08, { l: [0.85, 0.05, -0.45], hl: [0.3, 0, 0], chest: [0.12, 0.6, 0], spine: [0.02, 0.16, 0], head: [-0.1, -0.5, 0], y: -0.2, go: [0, -0.04], jaw: 0.3, flare: 0.6 }],
  [TAKE.in - 0.1, { l: [0.8, -0.05, -0.4], chest: [0.16, 0.55, 0], jaw: 0.2 }],
  [TAKE.in + 0.02, { l: [0.35, -0.6, 0.65], r: [0.35, -0.62, 0.65], hl: [0, 0, 0], chest: [0.5, 0, 0], spine: [0.2, 0, 0], head: [0.1, 0, 0], go: [0, 0], y: -0.16, jaw: 0.05, flare: 0 }],
  [TAKE.shut + 0.05, { l: [0.22, -0.1, 0.8], r: [0.22, -0.1, 0.8], chest: [0.12, 0, 0], spine: [0.05, 0, 0], y: -0.05, head: [0.25, 0, 0] }],
  [TAKE.kick - 0.02, { l: [0.24, -0.3, 0.75], r: [0.24, -0.3, 0.75], chest: [0.2, 0, 0], y: -0.07 }],
  [TAKE.kick + 0.08, { l: [0.42, -0.2, 0.75], r: [0.05, -0.36, 0.78], chest: [0.24, 0.24, 0.1], head: [0.22, 0.1, 0.16] }],
  [TAKE.kick2 - 0.02, { l: [0.24, -0.3, 0.75], r: [0.24, -0.3, 0.75], chest: [0.2, 0, 0], head: [0.28, 0, 0.06] }],
  [TAKE.kick2 + 0.08, { l: [0.05, -0.36, 0.78], r: [0.42, -0.2, 0.75], chest: [0.24, -0.24, -0.1], head: [0.22, -0.1, -0.16] }],
  [TAKE.shake - 0.04, { l: [0.24, 0.35, 0.72], r: [0.24, 0.35, 0.72], chest: [-0.12, 0, 0], spine: [-0.05, 0, 0], y: 0, head: [0.35, 0, 0], jaw: 0.2 }],
  [TAKE.still, { l: [0.3, -0.8, 0.5], r: [0.35, -0.78, 0.52], chest: [0.52, 0, 0], spine: [0.24, 0, 0], y: -0.17, head: [0.05, 0, 0], jaw: 0.3 }],
  [TAKE.still + 0.16, { head: [0.2, 0, 0.12], jaw: 0 }],
  [TAKES - 0.1, CROUCHED], // (a moment before he goes for it: no two of these at the one time)
] as Line).map(([t, how]) => [t + TOOK, how]);

export const KRAMPUS_LINE: Line = [
  // Out of the white, bent under it.
  [0, { y: -0.02, tall: 0, tip: [0, 0, 0], hips: [0, 0, 0], spine: [0.08, 0, 0], chest: [0.16, 0, -0.07], head: [-0.06, 0, 0.05], r: [0.0, 0.34, 0.2], l: [0.42, -0.84, 0.1], hr: [0, 0, 0], hl: [0, 0, 0], fl: [0, 0, 0], fr: [0, 0, 0], run: 1, hold: 1, flare: 0, go: [0, 0.02] }],
  [K.stop - 0.25, { run: 1 }],
  [K.stop + 0.05, { run: 0, fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], y: -0.02 }],
  // Up off his shoulder, over, and down.
  [K.heave, { r: [0.1, 0.62, 0.3], chest: [-0.05, -0.15, -0.05], spine: [0, 0, 0], head: [0, 0.1, 0], y: 0 }],
  [K.set - 0.16, { r: [0.35, 0.05, 0.98], chest: [0.3, -0.1, 0], y: -0.05 }],
  [K.set, { r: [0.4, -0.8, 0.5], chest: [0.52, -0.12, -0.1], spine: [0.2, 0, 0], head: [0.1, -0.2, 0], y: -0.13, l: [0.55, -0.7, -0.15] }],
  [K.set + 0.14, { r: [0.4, -0.78, 0.5], y: -0.11, hold: 0 }],
  // And up out of it, slowly, one shoulder and then the other: his head last, and right round his neck to get there.
  [K.look - 0.05, { r: [0.5, -0.76, 0.0], l: [0.4, -0.8, 0.26], hips: [0, 0.06, 0], chest: [0.05, -0.12, 0.07], spine: [0.02, -0.08, 0.04], head: [0.3, 0.3, 0.3], y: -0.03 }],
  [K.look + 0.2, { r: [0.46, -0.84, 0.05], l: [0.5, -0.76, 0.1], hips: [0, -0.06, 0], chest: [-0.04, 0.06, -0.06], spine: [-0.02, 0.05, -0.03], head: [0.0, -0.12, -0.2], y: -0.01 }],
  [K.gone - 0.08, { r: [0.52, -0.7, 0.3], l: [0.48, -0.82, 0.08], hips: [0, 0, 0], chest: [0.08, -0.06, -0.04], spine: [0.04, 0, 0], y: -0.06, head: [0.1, 0.02, -0.06] }],
  [K.gone + 0.1, { fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], flare: 0 }],
  // Behind him, and the blow's on its way: all of him's stretched out after it, and it comes round slowly, and then it doesn't.
  [K.back - 0.02, { y: 0, tip: [0.16, 0, 0], hips: [0, -0.35, 0], chest: [-0.2, -1.0, 0.05], spine: [-0.12, -0.25, 0], head: [0.3, 1.0, 0], r: [0.85, 0.55, -0.5], l: [0.35, 0.05, 0.92], fl: [0, 0.3, 0.16], fr: [0.02, 0.24, -0.24], jaw: 0, flare: 1, go: [0, 0] }],
  [K.back + 0.3, { tip: [0.3, 0, 0], hips: [0, -0.28, 0], chest: [-0.1, -0.88, 0.05], spine: [-0.06, -0.22, 0], head: [0.25, 0.92, 0], r: [0.82, 0.62, -0.36], l: [0.4, 0, 0.88], fl: [0, 0.31, 0.14], fr: [0.02, 0.25, -0.26], jaw: 0.08 }],
  [K.one - 0.15, { tip: [0.42, 0, 0], hips: [0, -0.15, 0], chest: [0.02, -0.6, 0], spine: [0.02, -0.15, 0], head: [0.15, 0.65, 0], r: [0.72, 0.6, -0.05], l: [0.55, -0.1, 0.65], jaw: 0.18 }],
  [K.one, { tip: [0.62, 0, 0], hips: [0, 0.25, 0], chest: [0.32, 0.72, 0], spine: [0.15, 0.22, 0], head: [-0.15, -0.65, 0], r: [1.0, 0.12, 0.24], l: [0.8, -0.2, -0.5], fl: [0, 0.18, -0.04], fr: [0.02, 0.26, -0.26], jaw: 0.3 }],
  [K.one + 0.15, { tip: [0.7, 0, 0], chest: [0.4, 1.02, 0.08], r: [0.1, -0.45, 0.85], l: [0.85, 0.1, -0.5] }],
  // Ahead of him, side on, his left coming round.
  [K.there - 0.04, { tip: [0.12, 0, 0.1], hips: [0, 0.35, 0], chest: [-0.12, 1.0, 0], spine: [-0.05, 0.25, 0], head: [0.12, -1.0, 0], l: [0.9, 0.3, -0.5], r: [0.4, 0, 0.88], fl: [0.02, 0.24, -0.26], fr: [0, 0.31, 0.15], jaw: 0.05 }],
  [K.two - 0.14, { tip: [0.26, 0, 0.1], hips: [0, 0.2, 0], chest: [-0.02, 0.72, 0], spine: [0, 0.15, 0], head: [0.05, -0.75, 0], l: [0.95, 0.2, -0.05], r: [0.5, -0.1, 0.7], jaw: 0.15 }],
  [K.two, { tip: [0.3, 0, -0.08], hips: [0, -0.3, 0], chest: [0.12, -0.72, 0], spine: [0.08, -0.22, 0], head: [-0.1, 0.62, 0], l: [0.84, 0.25, 0.52], r: [0.85, -0.2, -0.45], fl: [0.02, 0.27, -0.24], fr: [0, 0.2, -0.04], jaw: 0.3 }],
  [K.two + 0.14, { hips: [0, -0.5, 0], chest: [0.08, -1.1, 0], l: [0.0, 0.4, 0.88], tip: [0.18, 0, -0.14] }],
  // Over him, both fists: bent right back, and right over.
  [K.over - 0.04, { tip: [-0.42, 0, 0], hips: [-0.1, 0, 0], chest: [-0.42, 0, 0], spine: [-0.3, 0, 0], head: [0.72, 0, 0], l: [0.0, 0.85, -0.5], r: [0.0, 0.85, -0.5], fl: [0.01, 0.16, -0.26], fr: [0.01, 0.1, -0.34], jaw: 0.1 }],
  [K.three - 0.14, { tip: [-0.12, 0, 0], chest: [-0.36, 0, 0], spine: [-0.25, 0, 0], head: [0.6, 0, 0], l: [0.02, 0.98, -0.22], r: [0.02, 0.98, -0.22], jaw: 0.2 }],
  [K.three, { tip: [0.62, 0, 0], hips: [0.15, 0, 0], chest: [0.5, 0, 0], spine: [0.35, 0, 0], head: [-0.35, 0, 0], l: [-0.3, -0.35, 0.88], r: [-0.3, -0.35, 0.88], fl: [0.01, 0.2, 0.06], fr: [0.01, 0.16, -0.1], jaw: 0.35 }],
  [K.three + 0.14, { tip: [0.72, 0, 0], chest: [0.62, 0, 0], l: [0.1, -0.85, 0.5], r: [0.1, -0.85, 0.5], flare: 1 }],
  // Down, on his haunches, and it goes right through him; and up on to his toes.
  [K.lands, { tip: [0.05, 0, 0], hips: [0, 0, 0], y: -0.14, chest: [0.35, 0, 0], spine: [0.2, 0, 0], head: [-0.3, 0, 0], l: [0.75, -0.35, 0.2], r: [0.75, -0.35, 0.2], fl: [0.05, 0, 0.1], fr: [0.05, 0, -0.1], jaw: 0.05, flare: 1, tall: 0 }],
  [K.lands + 0.12, { tip: [0, 0, 0], y: -0.26, chest: [0.62, 0.12, 0], spine: [0.32, 0, 0], head: [-0.6, -0.1, 0], l: [0.5, -0.75, 0.5], r: [0.65, -0.55, -0.35], tall: -0.05, flare: 0.4, go: [0, -0.02] }],
  [K.charge - 0.12, { y: -0.21, tall: 0, chest: [0.6, 0.3, 0], spine: [0.3, 0.05, 0], head: [-0.6, -0.3, 0], l: [0.45, -0.75, 0.45], r: [0.65, -0.35, -0.6], fl: [0.03, 0, 0.14], fr: [0.05, 0, -0.18], run: 0, go: [0, 0.03] }],
  [K.charge + 0.12, { run: 1.5, y: -0.09, fl: [0, 0, 0], fr: [0, 0, 0], chest: [0.55, 0, 0], spine: [0.3, 0, 0], head: [-0.65, 0, 0], l: [0.45, -0.5, 0.2], r: [0.45, -0.5, 0.2], tip: [0.16, 0, 0], go: [0, 0.05] }],
  [K.clash - 0.34, { run: 1.5, r: [0.6, -0.2, -0.3], l: [0.4, -0.2, 0.7], chest: [0.42, -0.3, 0] }],
  [K.clash - 0.16, { run: 0, r: [0.72, 0.15, -0.8], l: [0.3, 0.05, 0.95], hips: [0, -0.2, 0], chest: [0.12, -0.95, 0], spine: [0.08, -0.2, 0], head: [-0.15, 0.85, 0], fl: [0.02, 0.05, 0.16], fr: [0.04, 0, -0.14], go: [0, -0.04] }],
  [K.clash, { r: [0.84, 0.0, 0.56], l: [0.8, -0.4, -0.45], hips: [0, 0.25, 0], chest: [0.32, 0.72, 0], spine: [0.15, 0.2, 0], tip: [0.14, 0, 0], head: [-0.05, -0.75, 0], fl: [0.02, 0, 0.2], fr: [0.05, 0, -0.22], y: -0.1, jaw: 0.25, go: [0, 0.09] }],
  [K.clash + 0.18, { r: [0.72, -0.06, 0.62], chest: [0.36, 0.85, 0.06], jaw: 0.05, tip: [0.08, 0, 0] }],
  // Hands down, swaying: go on, then.
  [K.miss - 0.2, { r: [0.55, -0.5, 0.5], l: [0.45, -0.84, -0.12], hips: [0, 0.14, 0], chest: [-0.08, 0.1, 0.12], spine: [-0.04, 0, 0.06], tip: [0, 0, 0], head: [0.05, -0.05, 0.22], fl: [0.03, 0, 0.08], fr: [0.04, 0, -0.1], y: -0.05, jaw: 0.12, go: [0.02, -0.03] }],
  [K.miss + 0.04, { r: [0.8, -0.08, 0.36], l: [0.6, -0.7, -0.02], hr: [0.4, 0, 0], chest: [-0.16, 0.05, 0.16], head: [0.08, 0, 0.28], go: [0.03, -0.05] }],
  // And he's over him: knees up, the point of his elbow first, and all his weight behind it.
  [K.again - 0.02, { hr: [0, 0, 0], tip: [0.1, 0, 0], hips: [-0.1, -0.3, 0], chest: [-0.2, -0.75, 0], spine: [-0.12, -0.2, 0], head: [0.5, 0.75, 0], r: [0.3, 0.72, 0.1], er: [0.2, 0.9, 0.5], l: [0.45, -0.05, 0.85], fl: [0, 0.32, 0.15], fr: [0.02, 0.27, -0.12], y: 0, jaw: 0.15, flare: 1, go: [0, 0] }],
  [K.drop - 0.14, { tip: [0.32, 0, 0], hips: [-0.1, -0.2, 0], chest: [-0.05, -0.45, 0], spine: [0, -0.1, 0], head: [0.35, 0.5, 0], r: [0.15, 0.6, 0.2], er: [0.1, 0.6, 0.9], fl: [0, 0.34, 0.17], fr: [0.02, 0.29, -0.08] }],
  [K.drop, { tip: [0.36, 0, 0], hips: [0, 0.12, 0], chest: [0.2, 0.35, -0.14], spine: [0.12, 0.12, 0], head: [-0.05, -0.4, 0], r: [0.22, 0.3, 0.34], er: [0.15, -1.1, 0.9], l: [0.85, 0.0, -0.4], fl: [0, 0.32, 0.06], fr: [0.02, 0.32, -0.16], jaw: 0.3 }],
  [K.drop + 0.14, { tip: [0.42, 0, 0], chest: [0.28, 0.4, -0.14], r: [0.22, 0.28, 0.34], er: [0.15, -1.2, 0.85] }],
  // Down off him, and it goes into his knees; and a roll of his neck.
  [K.drop + 0.36, { er: [0, 0, 0], tip: [0, 0, 0], hips: [0, 0, 0], y: -0.17, chest: [0.38, 0.15, 0], spine: [0.22, 0, 0], head: [-0.1, -0.1, 0], r: [0.38, -0.8, 0.4], l: [0.8, -0.3, -0.2], fl: [0.03, 0, 0.12], fr: [0.05, 0, -0.14], jaw: 0.05, flare: 0.3 }],
  [K.drop + 0.52, { y: -0.13 }],
  [K.caught - 0.16, { y: -0.04, chest: [0.0, -0.22, -0.1], spine: [0, 0, 0], head: [0.05, 0.14, -0.26], r: [0.62, -0.6, -0.2], l: [0.42, -0.78, 0.34], go: [-0.02, 0.03] }],
  // One he didn't see coming: right round after it, and back on his heel. And all it gets is a smile.
  [K.caught, { head: [-0.02, 0.2, -0.1], chest: [0.02, -0.1, 0], jaw: 0 }],
  [K.caught + 0.12, { head: [-0.35, 1.1, 0.4], hips: [0, 0.25, 0], chest: [-0.3, 0.6, 0.25], spine: [-0.18, 0.2, 0.12], tip: [-0.14, 0, 0.12], r: [0.75, 0.15, 0.3], l: [0.9, 0.1, -0.2], fr: [0.05, 0, -0.28], fl: [0.03, 0.03, 0.1], y: -0.07, go: [0, -0.08] }],
  [K.caught + 0.3, { head: [-0.25, 1.05, 0.32], chest: [-0.2, 0.5, 0.18], tip: [-0.08, 0, 0.06], r: [0.55, -0.55, 0.25], l: [0.7, -0.55, 0.0], fl: [0.03, 0, 0.1], go: [0, -0.05] }],
  [K.caught + 0.46, { head: [0.1, 0.12, 0.12], jaw: 0.24, hips: [0, 0.1, 0], chest: [0.06, 0.2, 0.1], spine: [0.06, 0.05, 0.03], tip: [0, 0, 0], l: [0.45, -0.84, 0.0], r: [0.55, -0.42, 0.55], y: -0.08, go: [0, 0] }],
  // Down for it, and up with it: his hand goes up, and so does what's under the boss.
  [K.upper - 0.16, { y: -0.24, r: [0.4, -0.92, 0.1], l: [0.4, 0.0, 0.75], hips: [0, -0.2, 0], chest: [0.4, -0.6, 0], spine: [0.26, -0.15, 0], head: [-0.4, 0.6, 0], hr: [-0.7, 0, 0], jaw: 0.1, tall: -0.05, go: [0, 0] }],
  [K.upper, { y: 0.02, r: [0.5, 0.72, 0.5], l: [0.75, -0.45, -0.35], hips: [0, 0.2, 0], chest: [-0.2, 0.55, 0], spine: [-0.12, 0.15, 0], head: [-0.25, -0.5, 0], tall: 0.07, fr: [0.03, 0.03, -0.1], jaw: 0.3, go: [0, 0.05] }],
  [K.upper + 0.16, { y: 0.05, r: [0.22, 1.0, 0.1], chest: [-0.3, 0.5, 0], head: [-0.42, -0.4, 0], tall: 0.05, jaw: 0.12 }],
  [K.lash - 0.2, { y: 0.02, r: [0.2, 1.0, -0.05], chest: [-0.3, 0.4, 0], head: [-0.45, -0.3, 0], hr: [0.5, 0, 0], tall: 0.03 }],
  // And his hand comes down.
  [K.lash, { tall: 0, y: -0.08, hips: [0, 0, 0], r: [0.28, 0.1, 0.96], l: [0.6, -0.6, -0.2], chest: [0.2, 0.25, 0], spine: [0.12, 0, 0], head: [-0.2, -0.2, 0], fr: [0.05, 0, -0.14], jaw: 0, go: [0, 0.03] }],
  [K.lash + 0.18, { y: -0.17, r: [0.25, -0.8, 0.55], chest: [0.48, 0.2, 0], spine: [0.25, 0, 0], head: [-0.4, -0.15, 0], hr: [0, 0, 0] }],
  // Both hands down, and what's under the boss comes up as they do.
  [K.root, { l: [0.42, -0.46, 0.74], r: [0.5, -0.78, 0.42], hips: [0, -0.1, 0], chest: [0.27, -0.2, 0.08], spine: [0.15, -0.06, 0], head: [-0.05, 0.22, 0.06], tip: [0, 0, 0], y: -0.1, hl: [-0.5, 0, 0], hr: [-0.5, 0, 0] }],
  [K.held - 0.05, { go: [0, -0.03], l: [0.5, 0.5, 0.68], r: [0.66, 0.1, 0.62], chest: [-0.14, -0.26, -0.1], spine: [-0.06, -0.06, 0], head: [0.05, 0.28, -0.08], y: -0.02, hl: [0.2, 0, 0], hr: [0.2, 0, 0] }],
  // A long pull back.
  [K.wind + 0.3, { go: [0, -0.06], hips: [0, -0.2, 0], r: [0.72, -0.3, -0.45], l: [0.22, 0.02, 0.96], chest: [0.05, -0.65, 0], spine: [0.05, -0.15, 0], head: [0.02, 0.65, 0], fl: [0.04, 0, 0.17], fr: [0.06, 0, -0.18], y: -0.12, hl: [0, 0, 0], hr: [0, 0, 0], flare: 0.3 }],
  [K.blow - 0.3, { go: [0, -0.09], hips: [0, -0.3, 0], r: [0.62, -0.05, -0.86], chest: [0.02, -0.92, 0], spine: [0, -0.22, 0], head: [0.05, 0.9, 0], y: -0.18, tip: [-0.08, 0, 0], jaw: 0.05, flare: 1 }],
  [K.blow - 0.13, { r: [0.62, -0.02, -0.9], y: -0.2, chest: [0.05, -0.92, 0] }],
  [K.blow, { go: [0, 0.13], hips: [0, 0.3, 0], r: [0.86, -0.02, 0.58], l: [0.8, -0.4, -0.55], chest: [0.34, 0.68, 0], spine: [0.18, 0.2, 0], tip: [0.18, 0, 0], head: [0.0, -0.75, 0], fl: [0.03, 0, 0.26], fr: [0.06, 0, -0.26], y: -0.14, jaw: 0.35, flare: 0.2 }],
  [K.blow + 0.18, { r: [0.88, -0.03, 0.55], chest: [0.34, 0.74, 0], flare: 1 }],
  [K.rise - 0.15, { r: [0.82, -0.08, 0.56], chest: [0.28, 0.66, 0], y: -0.12, jaw: 0.1, flare: 0.3 }],
  // That's that. Back for it.
  [K.rise + 0.18, { go: [0, 0], hips: [0, 0.12, 0], r: [0.6, -0.62, 0.26], l: [0.46, -0.8, -0.2], chest: [-0.05, 0.24, 0.1], spine: [-0.02, 0.05, 0.03], tip: [0, 0, 0], head: [0.02, -0.14, -0.2], fl: [0.01, 0, 0.06], fr: [0.02, 0, -0.03], y: -0.01, jaw: 0, flare: 0 }],
  // Right down; and up, and over.
  [K.dash - 0.08, { hips: [0, 0, 0], chest: [0.6, 0, 0], spine: [0.3, 0, 0], head: [-0.6, 0, 0], y: -0.25, l: [0.5, -0.55, -0.55], r: [0.5, -0.55, -0.55], fl: [0.03, 0, 0.1], fr: [0.04, 0, -0.12], tall: -0.04 }],
  [K.dash + 0.08, { y: 0, tall: 0.08, tip: [0.2, 0, 0], chest: [-0.05, 0, 0], spine: [0, 0, 0], head: [-0.1, 0, 0], l: [0.55, 0.6, 0.3], r: [0.55, 0.6, 0.3], fl: [0.02, 0.05, -0.12], fr: [0.02, 0.02, -0.22], flare: 1 }],
  [K.dash + 0.32, { tall: 0, tip: [0.22, 0, 0], chest: [0.35, 0, 0], spine: [0.2, 0, 0], head: [0.1, 0, 0], l: [0.85, 0.15, -0.1], r: [0.8, 0.1, 0.2], fl: [0.02, 0.34, 0.16], fr: [0.03, 0.3, -0.06] }],
  [K.bag, { y: 0, tip: [0.05, 0, 0], chest: [0.3, 0, 0], spine: [0.2, 0, 0], fl: [0.03, 0, 0.12], fr: [0.04, 0, -0.1], l: [0.8, -0.1, 0.1] }],
  [K.bag + 0.12, { tip: [0, 0, 0], r: [0.4, -0.72, 0.55], l: [0.6, -0.7, -0.1], chest: [0.6, -0.12, -0.1], spine: [0.28, 0, 0], head: [-0.3, 0, 0], y: -0.22, hold: 0, flare: 0.2 }],
  ...HOME,
  ...TAKING,
  ...HOME.map(([t, how]): Line[number] => [t - K.lift + TOOK + TAKES, how]),
];
