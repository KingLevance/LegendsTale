/* How the giant of Moonpitch (moonpitch.ts) moves: a line of poses, worked out here for the script to put the moon in its hands by
   and for the scene to pile its stones by (props35.ts), so that the two can't come apart. Nothing here draws anything. All of it's in
   the giant's own heights: x to its left, y up, z the way it faces, from the ground between its feet when it gets up. */

export type P3 = [number, number, number];

/** When it does what it does (by the scene's clock). */
export const MP = {
  palm: 0.55, // a palm to the ground
  rise: 0.75, // and behind them, some of it gets up
  stood: 2.75,
  catch: 3.55, // the moon comes down; and stops
  pack: 4.75, // pressed between two hands, once, twice, three times
  pats: [4.95, 5.4, 5.85],
  wind: 6.35, // up goes a knee
  step: 7.3,
  let: 7.62,
  blow: 7.88,
  clear: 9.05,
  kneel: 9.3, // down on one knee, by the caster
  bump: 10.55, // a fist, to the end of a finger
  gone: 10.95, // and it's only a field again
  end: 12.6,
};

/** How it stands: its hips; bent forward, turned to its left; its head down, and turned; its hands and its feet. */
interface Key {
  hips: P3;
  lean: number;
  twist: number;
  nod: number;
  look: number;
  l: P3;
  r: P3;
  lf: P3;
  rf: P3;
}
const STAND: Key = { hips: [0, 0.4, 0], lean: 0.08, twist: 0, nod: 0.1, look: 0, l: [0.3, 0.36, 0.08], r: [-0.3, 0.36, 0.08], lf: [0.15, 0, 0.03], rf: [-0.15, 0, -0.03] };
const LYING: Key = { hips: [0, 0.1, -0.04], lean: 1.35, twist: 0, nod: 0.5, look: 0, l: [0.26, 0.02, 0.3], r: [-0.26, 0.02, 0.3], lf: [0.2, 0, -0.16], rf: [-0.2, 0, -0.16] };
const LINE: [number, Partial<Key>][] = [
  [MP.rise, LYING],
  [MP.rise + 0.55, { ...LYING, hips: [0, 0.2, -0.06], lean: 1.1 }],
  // (A hand on its knee, and up.)
  [MP.rise + 1.05, { hips: [0, 0.29, -0.03], lean: 0.75, nod: 0.3, l: [0.2, 0.27, 0.22], r: [-0.34, 0.1, 0.22], lf: [0.17, 0, 0.12], rf: [-0.17, 0, -0.12] }],
  [MP.stood - 0.25, { ...STAND, lean: 0.0, nod: -0.1 }],
  [MP.stood + 0.15, { ...STAND, nod: -0.55, lean: -0.1 }],
  [MP.catch - 0.2, { hips: [0, 0.41, 0.02], lean: -0.05, nod: -0.65, l: [0.26, 0.95, 0.32], r: [-0.26, 0.95, 0.32], lf: [0.2, 0, 0.14], rf: [-0.2, 0, -0.14] }],
  [MP.catch, { hips: [0, 0.4, 0.02], lean: -0.02, l: [0.25, 0.94, 0.33], r: [-0.25, 0.94, 0.33] }],
  // (It gives, all the way down.)
  [MP.catch + 0.3, { hips: [0, 0.27, 0.0], lean: 0.12, nod: -0.4, l: [0.25, 0.76, 0.33], r: [-0.25, 0.76, 0.33] }],
  [MP.catch + 0.55, { hips: [0, 0.28, 0.0], lean: 0.1 }],
  [MP.pack - 0.15, { hips: [0, 0.39, 0], lean: 0.0, nod: 0.05, l: [0.27, 0.64, 0.4], r: [-0.27, 0.64, 0.4] }],
  [MP.pats[2] + 0.12, { hips: [0, 0.39, 0], lean: 0.06, nod: 0.2, twist: 0, look: 0, l: [0.12, 0.62, 0.4], r: [-0.12, 0.62, 0.4], lf: [0.2, 0, 0.1], rf: [-0.2, 0, -0.1] }],
  // The ball in its right; it looks along its left shoulder; the knee.
  [MP.wind, { hips: [-0.02, 0.41, -0.04], lean: -0.05, twist: -0.6, look: 0.5, nod: 0, l: [0.12, 0.66, 0.3], r: [-0.14, 0.62, 0.3], lf: [0.12, 0.02, 0.05], rf: [-0.14, 0, -0.1] }],
  [MP.wind + 0.45, { hips: [-0.04, 0.42, -0.08], lean: -0.22, twist: -1.0, look: 0.85, l: [0.2, 0.68, 0.3], r: [-0.32, 0.66, -0.12], lf: [0.1, 0.27, 0.2], rf: [-0.12, 0, -0.1] }],
  [MP.step - 0.2, { hips: [-0.04, 0.42, -0.1], lean: -0.26, twist: -1.1, look: 0.9, l: [0.3, 0.72, 0.34], r: [-0.36, 0.8, -0.3], lf: [0.12, 0.25, 0.22], rf: [-0.12, 0, -0.1] }],
  [MP.step, { hips: [0, 0.32, 0.14], lean: -0.1, twist: -1.0, look: 0.8, l: [0.24, 0.66, 0.5], r: [-0.4, 0.86, -0.24], lf: [0.14, 0, 0.44], rf: [-0.12, 0, -0.1] }],
  [MP.let, { hips: [0.02, 0.31, 0.26], lean: 0.35, twist: 0.35, look: -0.2, nod: -0.1, l: [0.34, 0.42, 0.24], r: [-0.2, 0.84, 0.62], lf: [0.14, 0, 0.44], rf: [-0.12, 0, -0.1] }],
  [MP.let + 0.25, { hips: [0.03, 0.29, 0.32], lean: 0.85, twist: 0.8, look: -0.5, nod: -0.4, l: [0.36, 0.4, 0.08], r: [0.18, 0.2, 0.68], lf: [0.14, 0, 0.44], rf: [-0.14, 0.05, 0] }],
  [MP.blow + 0.35, { hips: [0.03, 0.3, 0.32], lean: 0.75, twist: 0.7, look: -0.5, nod: -0.45, l: [0.36, 0.42, 0.1], r: [0.16, 0.24, 0.66], lf: [0.14, 0, 0.44], rf: [-0.16, 0, 0.12] }],
  [MP.clear, { hips: [0.02, 0.4, 0.3], lean: 0.05, twist: 0, look: 0, nod: 0.1, l: [0.32, 0.36, 0.38], r: [-0.3, 0.38, 0.4], lf: [0.16, 0, 0.4], rf: [-0.16, 0, 0.2] }],
  // Down by the caster, and a hand put out: slowly.
  [MP.kneel + 0.75, { hips: [0.05, 0.2, 0.3], lean: 0.9, twist: 0.2, look: 0, nod: -0.1, l: [0.24, 0.2, 0.52], r: [-0.12, 0.15, 0.6], lf: [0.2, 0, 0.46], rf: [-0.14, 0, 0.06] }],
  [MP.bump - 0.2, { r: [-0.1, 0.082, 0.66] }],
  [MP.bump, { r: [-0.1, 0.066, 0.7] }],
  [MP.bump + 0.12, { r: [-0.1, 0.07, 0.688] }],
  [MP.gone, { r: [-0.1, 0.075, 0.68] }],
  [MP.end, {}],
];
const FULL: [number, Key][] = [];
for (const [at, k] of LINE) FULL.push([at, { ...(FULL[FULL.length - 1]?.[1] ?? STAND), ...k }]);

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: P3, b: P3, k: number): P3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** The quick ones aren't eased into: they arrive. */
const HARD = new Set([MP.step, MP.let, MP.catch, MP.bump]);

export interface Giant {
  hips: P3;
  chest: P3;
  neck: P3;
  head: P3;
  /** The way its face looks. */
  face: P3;
  /** Left then right: shoulder, elbow, hand; hip, knee, foot. */
  arms: [P3, P3, P3][];
  legs: [P3, P3, P3][];
  /** Its chest's own ways: to its left, up it, out of the front of it. */
  side: P3;
  up: P3;
  out: P3;
}
const UPPER = 0.215;
const LOWER = 0.215;
const THIGH = 0.215;
const SHIN = 0.215;
/** A joint between two others, bent the way `w` lies. */
function bend(a: P3, b: P3, one: number, two: number, w: P3): [P3, P3] {
  let [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  let d = Math.hypot(x, y, z) || 1e-4;
  const most = (one + two) * 0.995;
  let end = b;
  if (d > most) {
    end = [a[0] + (x / d) * most, a[1] + (y / d) * most, a[2] + (z / d) * most];
    d = most;
  }
  [x, y, z] = [(end[0] - a[0]) / d, (end[1] - a[1]) / d, (end[2] - a[2]) / d];
  const u = (one * one - two * two + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, one * one - u * u));
  const f = w[0] * x + w[1] * y + w[2] * z;
  let [p, q, r] = [w[0] - f * x, w[1] - f * y, w[2] - f * z];
  const n = Math.hypot(p, q, r) || 1;
  [p, q, r] = [p / n, q / n, r / n];
  return [[a[0] + x * u + p * h, a[1] + y * u + q * h, a[2] + z * u + r * h], end];
}

/** Every joint of it, `s` into the scene. */
export function giantAt(s: number): Giant {
  let i = 0;
  while (i < FULL.length - 2 && s >= FULL[i + 1][0]) i++;
  const [[t0, a], [t1, b]] = [FULL[i], FULL[i + 1]];
  const f = Math.min(1, Math.max(0, (s - t0) / (t1 - t0)));
  const k = HARD.has(t1) ? f * f : f * f * (3 - 2 * f);
  const lean = mix(a.lean, b.lean, k);
  const twist = mix(a.twist, b.twist, k);
  const nod = mix(a.nod, b.nod, k);
  const look = mix(a.look, b.look, k);
  const hips = mix3(a.hips, b.hips, k);
  const l = mix3(a.l, b.l, k);
  const r = mix3(a.r, b.r, k);
  // (Working the stone between its hands.)
  for (const p of MP.pats) {
    const q = s - p;
    if (q > -0.22 && q < 0.24) {
      const w = q < 0 ? 0.075 * Math.sin((Math.PI * (q + 0.22)) / 0.22) : -0.012 * (1 - q / 0.24);
      l[0] += w;
      r[0] -= w;
    }
  }
  const breath = 0.006 * Math.sin(s * 2.2);
  hips[1] += breath;
  const [sl, cl, st, ct] = [Math.sin(lean), Math.cos(lean), Math.sin(twist), Math.cos(twist)];
  const up: P3 = [0, cl, sl];
  const side: P3 = [ct, st * sl, -st * cl];
  const out: P3 = [st, -ct * sl, ct * cl];
  const on = (o: P3, x: number, y: number, z: number): P3 => [o[0] + side[0] * x + up[0] * y + out[0] * z, o[1] + side[1] * x + up[1] * y + out[1] * z, o[2] + side[2] * x + up[2] * y + out[2] * z];
  const chest = on(hips, 0, 0.21, 0.01);
  const neck = on(hips, 0, 0.35, 0.03);
  const [sn, cn, so, co] = [Math.sin(nod + lean * 0.55), Math.cos(nod + lean * 0.55), Math.sin(look + twist), Math.cos(look + twist)];
  const face: P3 = [so * cn, -sn, co * cn];
  const head: P3 = [neck[0] + up[0] * 0.05 + face[0] * 0.05, neck[1] + up[1] * 0.05 + face[1] * 0.05 + 0.03, neck[2] + up[2] * 0.05 + face[2] * 0.05];
  const arms = ([[1, l], [-1, r]] as const).map(([w, h]): [P3, P3, P3] => {
    const from = on(hips, w * 0.17, 0.31, 0);
    const [elbow, hand] = bend(from, h, UPPER, LOWER, [w * 0.75, -0.6, -0.45]);
    return [from, elbow, hand];
  });
  const legs = ([[1, mix3(a.lf, b.lf, k)], [-1, mix3(a.rf, b.rf, k)]] as const).map(([w, h]): [P3, P3, P3] => {
    const from: P3 = [hips[0] + w * 0.085, hips[1] - 0.02, hips[2]];
    const [knee, foot] = bend(from, [h[0], h[1] + 0.035, h[2]], THIGH, SHIN, [w * 0.35, 0.1, 1]);
    return [from, knee, foot];
  });
  return { hips, chest, neck, head, face, arms, legs, side, up, out };
}

/** The moon: where it is while the giant has it, and how big round (metres). */
export const WHOLE = 13;
export const TIGHT = 5.4;
export function moonIn(s: number): { at: P3; r: number } {
  const g = giantAt(s);
  const [l, r] = [g.arms[0][2], g.arms[1][2]];
  const size = MP.pats.reduce((n, p, i) => mix(n, [9.6, 7.1, TIGHT][i], Math.min(1, Math.max(0, (s - p + 0.05) / 0.09))), WHOLE);
  const both: P3 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2];
  // (Over its hands while it's too big to go between them.)
  both[1] += 0.06 * Math.min(1, Math.max(0, (MP.pack - 0.1 - s) / 0.7));
  // Into the one of them, after.
  const k = Math.min(1, Math.max(0, (s - MP.wind + 0.25) / 0.35));
  const palm: P3 = [r[0] + 0.02, r[1] + 0.1, r[2] + 0.03];
  return { at: mix3(both, palm, k * k * (3 - 2 * k)), r: size };
}
