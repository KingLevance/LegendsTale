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
  right: 4.65,
  back: 5.4,
  found: 5.85, // there
  turn: 6.5, // the boss knows it
  one: 6.9,
  step: 7.12,
  there: 7.4,
  two: 7.8,
  ground: 8.3,
  bounce: 8.7,
  slid: 9.2,
  charge: 9.1,
  // Hand to hand.
  clash: 10.0,
  duck: 10.4,
  whip: 10.7,
  hook: 11.05,
  caught: 11.5, // the boss gets one in
  wall: 12.1,
  upper: 12.45,
  lash: 12.8,
  lash2: 13.08,
  butt: 13.45,
  root: 13.8,
  held: 14.25,
  wind: 14.35,
  blow: 15.5,
  rise: 16.25,
  dash: 16.6, // back to it
  bag: 16.95,
  lift: 17.15,
  glance: 17.65,
  away: 18.1,
  end: 18.8,
};
const K = KRAMPUS;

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
/** Where he meets him, and where the boss ends up on his feet. */
const MET: At = [10.5, -5.08];
const UP: At = [2, -0.97];
/** Behind him, in the air. */
const BEHIND: At = [1.35, 1.6];
/** Along the fight, from where the boss got up, toward him: the boss, and Krampus. */
const BOSS_ALONG: [number, number][] = [
  [K.clash, 0], [K.clash + 0.25, -1.1], [K.whip, -1.1], [K.hook, -1.15], [K.hook + 0.2, -1.5], [K.upper, -1.5], [K.lash, -1.9], [K.lash2, -2.25], [K.butt, -2.3], [K.butt + 0.32, -3.3], [K.blow, -3.3], [K.blow + 0.55, -6.3],
];
const HIS_ALONG: [number, number][] = [
  [K.charge, 11.6], [K.clash - 0.02, 1.95], [K.clash + 0.16, 1.8], [K.duck - 0.08, 0.95], [K.whip, 0.95], [K.hook, 0.7], [K.caught, 0.6], [K.caught + 0.26, 1.55], [K.wall - 0.1, 1.2], [K.upper - 0.12, 0.7], [K.upper, 0.35], [K.lash, 0.5], [K.butt - 0.16, -0.1],
  [K.butt, -0.5], [K.root, -0.5], [K.wind, 0.9], [K.blow - 0.13, 1.0], [K.blow, -1.35], [K.rise, -1.35],
];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const seg = (s: number, a: number, b: number) => (s <= a ? 0 : s >= b ? 1 : (s - a) / (b - a));
const soft = (k: number) => k * k * (3 - 2 * k);
function along(rows: [number, number][], s: number) {
  let i = 0;
  while (i < rows.length - 1 && s >= rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]];
  return !b || s <= a[0] ? a[1] : mix(a[1], b[1], soft((s - a[0]) / (b[0] - a[0])));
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
    // Watching him; looking about for him; and round, too late.
    const toBag = facing([0, 0], BAG);
    const toEye = facing([0, 0], EYE);
    const looks = veer(veer(toBag, toEye - 0.75, seg(s, K.gone + 0.25, K.left + 0.5)), toEye + 0.3, seg(s, K.right, K.back));
    return { x: 0, z: 0, y: 0, yaw: veer(looks, facing([0, 0], BEHIND) - 0.6, seg(s, K.turn, K.one + 0.05)), spin: 0 };
  }
  if (s < K.two) {
    const k = seg(s, K.one, K.two);
    const [x, z] = between([0, 0], MET, 1 - (1 - k) ** 1.25);
    return { x, z, y: 2.5 * k + 4 * 0.9 * k * (1 - k), yaw: away, spin: -1.35 * soft(k) };
  }
  if (s < K.slid + 0.01) {
    const first = on(UP, F, 4.7);
    const next = on(UP, F, 2.4);
    if (s < K.ground) {
      const k = seg(s, K.two, K.ground);
      const [x, z] = between(MET, first, k);
      return { x, z, y: 2.5 * (1 - k * k), yaw: away, spin: mix(-1.35, -Math.PI, k) };
    }
    if (s < K.bounce) {
      const k = seg(s, K.ground, K.bounce);
      const [x, z] = between(first, next, k);
      return { x, z, y: 4 * 1.1 * k * (1 - k), yaw: veer(away, e, k), spin: mix(-Math.PI, -2 * Math.PI, k) };
    }
    const k = seg(s, K.bounce, K.slid);
    const [x, z] = between(next, UP, 1 - (1 - k) ** 2);
    return { x, z, y: 0, yaw: e, spin: 0 };
  }
  const [x, z] = on(UP, F, along(BOSS_ALONG, s));
  // (Off his feet, from the uppercut to the second lash of it.)
  const k = seg(s, K.upper, K.lash2 + 0.1);
  return { x, z, y: 4 * 0.75 * k * (1 - k), yaw: e, spin: 0 };
}
/** Him; `gone`: how far he's gone on his feet; `step`: how much of him isn't there (1: he's between one place and the next). */
export function krampusAt(s: number): Spot & { gone: number; step: number } {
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
    const back = facing(BEHIND, [0, 0]);
    const k = seg(s, K.one - 0.13, K.one);
    const [x, z] = between(BEHIND, [BEHIND[0] * 0.72, BEHIND[1] * 0.72], k);
    return { x, z, y: 1.95 + 0.1 * Math.sin(s * 2.4) + 0.15 * seg(s, K.turn - 0.2, K.one - 0.13) - 1.15 * k, yaw: back + 0.12 * seg(s, K.one, K.one + 0.2), gone: 0, step: Math.max(come(K.back), out(K.step)) };
  }
  if (s < K.charge) {
    const at = on(MET, F, 1.75);
    const down = seg(s, K.two + 0.12, K.two + 0.42);
    const [x, z] = on(at, F, 1.2 * soft(down));
    return { x, z, y: 1.35 * (1 - down * down), yaw: away, gone: 0, step: come(K.there) };
  }
  if (s < K.rise) {
    const d = along(HIS_ALONG, s);
    const [x, z] = on(UP, F, d);
    // (It's further than his legs go round for: he's all but flying.)
    return { x, z, y: 0, yaw: away, gone: s < K.clash ? (11.6 - d) * 0.62 : 0, step: 0 };
  }
  const from = on(UP, F, -1.35);
  const k = seg(s, K.dash, K.bag);
  const [x, z] = between(from, BAG, soft(k));
  return { x, z, y: 0, yaw: veer(veer(away, facing(from, BAG), seg(s, K.rise, K.dash)), SET_YAW, seg(s, K.bag - 0.12, K.lift - 0.05)), gone: Math.hypot(x - from[0], z - from[1]) * 0.7, step: out(K.away) };
}

export const KRAMPUS_LINE: Line = [
  // Out of the white, bent under it.
  [0, { y: -0.02, tall: 0, tip: [0, 0, 0], hips: [0, 0, 0], spine: [0.08, 0, 0], chest: [0.16, 0, -0.07], head: [-0.06, 0, 0.05], r: [0.0, 0.34, 0.2], l: [0.42, -0.84, 0.1], hr: [0, 0, 0], hl: [0, 0, 0], fl: [0, 0, 0], fr: [0, 0, 0], run: 1, hold: 1, flare: 0 }],
  [K.stop - 0.25, { run: 1 }],
  [K.stop + 0.05, { run: 0, fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], y: -0.02 }],
  // Up off his shoulder, over, and down.
  [K.heave, { r: [0.1, 0.62, 0.3], chest: [-0.05, -0.15, -0.05], spine: [0, 0, 0], head: [0, 0.1, 0], y: 0 }],
  [K.set - 0.16, { r: [0.35, 0.05, 0.98], chest: [0.3, -0.1, 0], y: -0.05 }],
  [K.set, { r: [0.4, -0.8, 0.5], chest: [0.52, -0.12, -0.1], spine: [0.2, 0, 0], head: [0.1, -0.2, 0], y: -0.13, l: [0.55, -0.7, -0.15] }],
  [K.set + 0.14, { r: [0.4, -0.78, 0.5], y: -0.11, hold: 0 }],
  // And up out of it, slowly: his head last.
  [K.look - 0.05, { r: [0.42, -0.86, 0.08], l: [0.42, -0.86, 0.08], chest: [0.05, 0, 0], spine: [0.02, 0, 0], head: [0.3, 0, 0], y: -0.01 }],
  [K.look + 0.2, { head: [0.02, 0, 0], chest: [-0.03, 0, 0] }],
  [K.gone - 0.08, { r: [0.46, -0.84, 0.1], l: [0.46, -0.84, 0.1], y: -0.03, head: [0.06, 0, 0] }],
  [K.gone + 0.1, { fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], flare: 0 }],
  // Over him: hung in the air, looking down.
  [K.right, { y: 0, chest: [0.12, 0, 0], spine: [0.1, 0, 0], head: [0.14, 0, 0], r: [0.62, -0.72, 0.12], l: [0.62, -0.72, 0.12], fl: [-0.01, 0.05, -0.06], fr: [0, 0.0, -0.13], flare: 0.8 }],
  [K.found + 0.1, { r: [0.66, -0.68, 0.14], l: [0.66, -0.68, 0.14], head: [0.18, 0, 0], jaw: 0 }],
  [K.turn - 0.22, { r: [0.68, -0.4, 0.1], l: [0.62, -0.5, 0.35], chest: [0.05, 0, 0] }],
  [K.one - 0.16, { r: [0.72, 0.42, -0.66], l: [0.35, -0.05, 0.85], chest: [-0.12, -0.85, 0], spine: [-0.05, -0.2, 0], tip: [-0.12, 0, 0], head: [0.25, 0.65, 0] }],
  [K.one, { r: [-0.15, -0.52, 0.9], l: [0.8, -0.3, -0.45], chest: [0.35, 0.7, 0], spine: [0.15, 0.2, 0], tip: [0.3, 0, 0], head: [0.05, -0.55, 0], fl: [0, 0.1, 0.05], fr: [0, 0.02, -0.2], jaw: 0.2 }],
  [K.one + 0.14, { r: [-0.7, -0.6, 0.45], chest: [0.4, 0.98, 0.08] }],
  [K.step + 0.1, { r: [-0.6, -0.5, 0.5], tip: [0.3, 0, 0] }],
  // And there he is again.
  [K.there, { l: [0.72, 0.5, -0.62], r: [0.4, 0, 0.85], chest: [-0.15, 0.85, 0], spine: [-0.05, 0.2, 0], tip: [-0.15, 0, 0], head: [0.15, -0.65, 0], fl: [0, 0.03, -0.14], fr: [0, 0.12, 0.02] }],
  [K.two - 0.14, { l: [0.68, 0.62, -0.72], chest: [-0.22, 0.95, 0], tip: [-0.2, 0, 0] }],
  [K.two, { l: [-0.15, -0.4, 0.92], r: [0.8, -0.3, -0.5], chest: [0.42, -0.7, 0], spine: [0.15, -0.2, 0], tip: [0.32, 0, 0], head: [0.05, 0.5, 0], jaw: 0.25 }],
  [K.two + 0.14, { l: [-0.7, -0.7, 0.4], chest: [0.5, -0.95, 0], tip: [0.25, 0, 0] }],
  // Down, on his haunches; a hoof, scraping.
  [K.two + 0.42, { tip: [0, 0, 0], y: -0.08, fl: [0.03, 0, 0.08], fr: [0.04, 0, -0.08], flare: 1 }],
  [K.two + 0.52, { y: -0.2, chest: [0.6, 0, 0], spine: [0.3, 0, 0], head: [-0.45, 0, 0], l: [0.5, -0.8, 0.35], r: [0.5, -0.8, 0.35], jaw: 0, flare: 0.3 }],
  [K.charge - 0.5, { y: -0.12, chest: [0.45, 0, 0], head: [-0.35, 0, 0], fr: [0.04, 0.07, 0.02], l: [0.6, -0.6, 0.1], r: [0.6, -0.6, 0.1] }],
  [K.charge - 0.32, { fr: [0.04, 0, -0.2] }],
  [K.charge - 0.12, { y: -0.17, fr: [0.04, 0, -0.16], chest: [0.6, 0, 0], head: [-0.5, 0, 0], run: 0 }],
  [K.charge + 0.12, { run: 1.5, y: -0.09, fl: [0, 0, 0], fr: [0, 0, 0], chest: [0.5, 0, 0], spine: [0.28, 0, 0], head: [-0.6, 0, 0], l: [0.45, -0.5, 0.2], r: [0.45, -0.5, 0.2], tip: [0.12, 0, 0] }],
  [K.clash - 0.3, { run: 1.5, r: [0.6, -0.2, -0.3], l: [0.4, -0.2, 0.7], chest: [0.42, -0.3, 0] }],
  [K.clash - 0.14, { run: 0, r: [0.62, 0.05, -0.85], l: [0.3, 0.05, 0.9], chest: [0.25, -0.85, 0], spine: [0.15, -0.15, 0], head: [-0.2, 0.7, 0], fl: [0.02, 0, 0.12], fr: [0.04, 0, -0.12] }],
  [K.clash, { r: [-0.1, -0.05, 1.02], l: [0.75, -0.45, -0.35], chest: [0.32, 0.65, 0], spine: [0.15, 0.15, 0], tip: [0.12, 0, 0], head: [-0.05, -0.6, 0], fl: [0.02, 0, 0.18], fr: [0.05, 0, -0.18], y: -0.09, jaw: 0.2 }],
  [K.clash + 0.18, { r: [-0.2, -0.05, 0.92], chest: [0.3, 0.7, 0], jaw: 0 }],
  // Under it; and his other hand's calling something up.
  [K.duck - 0.05, { y: -0.25, chest: [0.55, -0.1, 0.3], spine: [0.3, 0, 0.15], tip: [0, 0, 0], head: [-0.3, 0.1, 0], r: [0.35, -0.1, 0.6], l: [0.7, -0.6, 0.3] }],
  [K.duck + 0.08, { y: -0.25, l: [0.9, -0.45, 0.35] }],
  [K.whip - 0.06, { l: [0.72, 0.62, 0.35], y: -0.14, chest: [0.15, 0.2, -0.05], spine: [0.1, 0, 0], head: [-0.05, 0, 0], hl: [-0.4, 0, 0] }],
  [K.whip + 0.05, { l: [0.35, 0.1, 0.9] }],
  [K.hook - 0.14, { l: [0.75, -0.35, -0.55], chest: [0.2, 0.75, 0], spine: [0.15, 0.15, 0], r: [0.25, 0.15, 0.6], y: -0.12, head: [0, -0.55, 0], hl: [0, 0, 0] }],
  [K.hook, { l: [-0.12, -0.28, 0.98], chest: [0.35, -0.6, 0], spine: [0.15, -0.15, 0], r: [0.5, 0.0, -0.2], head: [0, 0.45, 0], y: -0.12, tip: [0.1, 0, 0] }],
  [K.hook + 0.15, { l: [-0.3, -0.2, 0.85], chest: [0.3, -0.7, 0] }],
  [K.caught - 0.14, { r: [0.6, 0.25, -0.55], l: [0.4, -0.1, 0.7], chest: [0.1, -0.7, 0], head: [0, 0.5, 0], tip: [0, 0, 0] }],
  // One he didn't see coming: and all it gets is a smile.
  [K.caught, { head: [-0.05, 0.35, 0], chest: [0.05, -0.55, 0], jaw: 0 }],
  [K.caught + 0.14, { head: [-0.35, 0.95, 0.35], chest: [-0.28, 0.35, 0.2], spine: [-0.15, 0.1, 0.1], tip: [-0.14, 0, 0.1], r: [0.9, 0.1, -0.15], l: [0.9, 0.0, 0.1], fr: [0.05, 0, -0.24], y: -0.06 }],
  [K.caught + 0.3, { head: [-0.2, 0.85, 0.25], chest: [-0.15, 0.3, 0.1], tip: [-0.06, 0, 0.05] }],
  [K.wall - 0.16, { head: [0.12, 0, 0], jaw: 0.22, chest: [0.1, 0, 0], spine: [0.1, 0, 0], tip: [0, 0, 0], l: [0.55, -0.45, 0.6], r: [0.55, -0.45, 0.6], fr: [0.05, 0, -0.14], y: -0.08 }],
  [K.wall - 0.01, { l: [0.35, 0.55, 0.65], r: [0.35, 0.55, 0.65], hl: [-0.7, 0, 0], hr: [-0.7, 0, 0], y: -0.03 }],
  [K.wall + 0.08, { l: [0.35, 0.5, 0.6], r: [0.35, 0.5, 0.6] }],
  // Up through the middle of it.
  [K.upper - 0.13, { y: -0.23, r: [0.35, -0.95, -0.05], l: [0.3, 0.1, 0.7], chest: [0.42, -0.6, 0], spine: [0.25, -0.1, 0], head: [-0.4, 0.5, 0], hl: [0, 0, 0], hr: [0, 0, 0], jaw: 0.1 }],
  [K.upper, { y: 0.02, r: [-0.1, 0.55, 0.82], l: [0.7, -0.5, -0.3], chest: [-0.18, 0.55, 0], spine: [-0.1, 0.1, 0], head: [-0.25, -0.4, 0], tall: 0.05, fr: [0.03, 0.03, -0.05] }],
  [K.upper + 0.12, { y: 0.03, r: [-0.05, 0.98, 0.3], tall: 0.04 }],
  // His hands say where it goes; and it goes there.
  [K.lash - 0.12, { tall: 0, y: -0.04, r: [0.4, -0.2, 0.6], l: [0.95, 0.35, 0.05], chest: [0, 0.5, 0], spine: [0, 0, 0], head: [0, -0.4, 0], fr: [0.05, 0, -0.14] }],
  [K.lash, { l: [-0.25, 0.2, 0.92], chest: [0.12, -0.45, 0], head: [0, 0.3, 0] }],
  [K.lash2 - 0.13, { r: [0.95, 0.35, 0.05], l: [0.1, 0.0, 0.85], chest: [0, -0.55, 0], head: [0, 0.4, 0] }],
  [K.lash2, { r: [-0.25, 0.2, 0.92], l: [0.7, -0.3, 0.2], chest: [0.12, 0.45, 0], head: [0, -0.3, 0] }],
  // Hold still.
  [K.butt - 0.17, { l: [0.2, -0.05, 0.9], r: [0.2, -0.05, 0.9], chest: [-0.36, 0, 0], spine: [-0.2, 0, 0], head: [-0.45, 0, 0], y: -0.02, tip: [-0.08, 0, 0] }],
  [K.butt, { l: [0.3, -0.1, 0.55], r: [0.3, -0.1, 0.55], chest: [0.5, 0, 0], spine: [0.32, 0, 0], head: [0.42, 0, 0], tip: [0.15, 0, 0], y: -0.08, jaw: 0 }],
  [K.butt + 0.2, { chest: [0.35, 0, 0], head: [0.2, 0, 0], tip: [0.05, 0, 0] }],
  // Both hands down, and what's under the boss comes up as they do.
  [K.root, { l: [0.45, -0.6, 0.65], r: [0.45, -0.6, 0.65], chest: [0.25, 0, 0], spine: [0.15, 0, 0], head: [-0.05, 0, 0], tip: [0, 0, 0], y: -0.1, hl: [-0.5, 0, 0], hr: [-0.5, 0, 0] }],
  [K.held - 0.05, { l: [0.55, 0.3, 0.75], r: [0.55, 0.3, 0.75], chest: [-0.12, 0, 0], spine: [-0.05, 0, 0], head: [0.05, 0, 0], y: -0.02, hl: [0.2, 0, 0], hr: [0.2, 0, 0] }],
  // A long pull back.
  [K.wind + 0.3, { r: [0.72, -0.3, -0.45], l: [0.22, 0.02, 0.96], chest: [0.05, -0.65, 0], spine: [0.05, -0.15, 0], head: [0.02, 0.65, 0], fl: [0.04, 0, 0.17], fr: [0.06, 0, -0.18], y: -0.12, hl: [0, 0, 0], hr: [0, 0, 0], flare: 0.3 }],
  [K.blow - 0.3, { r: [0.62, -0.05, -0.86], chest: [0.02, -0.92, 0], spine: [0, -0.22, 0], head: [0.05, 0.9, 0], y: -0.18, tip: [-0.08, 0, 0], jaw: 0.05, flare: 1 }],
  [K.blow - 0.13, { r: [0.62, -0.02, -0.9], y: -0.2, chest: [0.05, -0.92, 0] }],
  [K.blow, { r: [-0.08, -0.05, 1.05], l: [0.8, -0.4, -0.55], chest: [0.34, 0.68, 0], spine: [0.18, 0.2, 0], tip: [0.18, 0, 0], head: [0.0, -0.75, 0], fl: [0.03, 0, 0.26], fr: [0.06, 0, -0.26], y: -0.14, jaw: 0.35, flare: 0.2 }],
  [K.blow + 0.18, { r: [-0.14, -0.06, 1.03], chest: [0.34, 0.74, 0], flare: 1 }],
  [K.rise - 0.15, { r: [-0.1, -0.1, 0.98], chest: [0.28, 0.66, 0], y: -0.12, jaw: 0.1, flare: 0.3 }],
  // That's that. Back for it.
  [K.rise + 0.18, { r: [0.42, -0.82, 0.12], l: [0.42, -0.84, 0.05], chest: [0, 0.1, 0], spine: [0, 0, 0], tip: [0, 0, 0], head: [0.05, 0.1, 0], fl: [0.01, 0, 0.03], fr: [0.02, 0, -0.03], y: -0.01, jaw: 0, flare: 0 }],
  [K.dash, { chest: [0.5, 0, 0], spine: [0.25, 0, 0], head: [-0.5, 0, 0], y: -0.16, l: [0.55, -0.6, -0.4], r: [0.55, -0.6, -0.4], run: 0 }],
  [K.dash + 0.1, { run: 1.5, tip: [0.12, 0, 0] }],
  [K.bag - 0.08, { run: 1 }],
  [K.bag + 0.08, { run: 0, tip: [0, 0, 0], r: [0.4, -0.72, 0.55], l: [0.6, -0.7, -0.1], chest: [0.5, -0.12, -0.1], spine: [0.2, 0, 0], head: [0, 0, 0], y: -0.13, fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.06], hold: 0 }],
  [K.lift, { r: [0.4, -0.74, 0.52], y: -0.14, hold: 1 }],
  [K.lift + 0.18, { r: [0.35, 0.1, 0.95], chest: [0.1, -0.15, 0], spine: [0.05, 0, 0], y: -0.03 }],
  [K.lift + 0.32, { r: [0.1, 0.62, 0.3], chest: [-0.05, 0, 0] }],
  [K.glance - 0.08, { r: [0.0, 0.34, 0.2], l: [0.42, -0.84, 0.1], chest: [0.14, 0, -0.07], spine: [0.06, 0, 0], y: -0.02 }],
  // Over his shoulder, at whoever's watching.
  [K.glance + 0.12, { head: [0.02, 0.62, 0], chest: [0.1, 0.22, -0.07] }],
  [K.away - 0.1, { head: [0.06, 0.66, 0.05] }],
  [K.end, { head: [0.06, 0.66, 0.05] }],
];
