/* A body put exactly where a script wants it: how low it stands, how it bends and turns, and where each hand and foot
   goes. Laid over whatever clip is playing (see poser.ts), so a move can be fought in stances no clip has. A script
   gives a line of these with their times and the body goes from one to the next (`flow`).

   Every way is the figure's own: x to its left, y up, z the way it faces. */

export type Three = [number, number, number];

export interface Stance {
  /** How far the hips sink (a share of the leg's length), and turn (radians, to the left), the feet staying put. */
  drop: number;
  hip: number;
  /** The trunk: bent forward, turned to the left, tipped over to the right (radians). */
  lean: number;
  twist: number;
  tip: number;
  /** The head, from where the trunk carries it: down, and to the left. */
  nod: number;
  look: number;
  /** Each hand from its shoulder, in arm's lengths (a length of 1: the arm straight). */
  r: Three;
  l: Three;
  /** Each hand bent up at the wrist into an open palm (0..1). */
  rp: number;
  lp: number;
  /** The way what the right hand holds stands (out past the thumb); nothing said, however the wrist lies. */
  rt: Three;
  /** ...and the way its knuckles do, if that matters (something flat's held, and it's to lie so). */
  rk: Three;
  /** The same for what's in the left. */
  lt: Three;
  lk: Three;
  /** ...and (1) it's a sword's blade that's pointed so, not the hand that's round it (they're set at a slant). */
  edge: number;
  /** Each foot, in leg's lengths: on the ground, from under the figure's middle (y: raised off it)... */
  rf: Three;
  lf: Three;
  /** ...both turned round so far with the rest of him (radians, to the left), as anybody's are who's stood a little side on. */
  turns: number;
  /** ...or (1) hanging, from its own hip. */
  hang: number;
  /** How much of the clip that's playing is left alone (0..1): the legs, walking or running under all this; and the
      right arm, and the left, swinging with them. */
  walk: number;
  rs: number;
  ls: number;
  /** The arms are pumping as they do on the run: elbows out behind, wherever the hands are. */
  pump: number;
  /** The left hand's behind the back (the right too, if it's been put there): that elbow out to the side, and not down;
      and where it's put turns with the trunk, so that it's behind it however side-on he stands. */
  back: number;
  /** The left hand's on him (1): in against his hip, or his stomach, or his chest, however far out that is on somebody of his build. */
  rests: number;
  /** Over legs left to the clip: the hips this much lower (a share of the leg's length), the knees bent for it and the
      feet still where the clip has them; and each foot picked up this much higher. */
  sink: number;
  rh: number;
  lh: number;
  /** Each foot bent at the ankle, its heel up off the ground (radians; less than nothing: its toes). */
  rb: number;
  lb: number;
  /** The left hand's on what the right hand holds as well (0..1), so far along it from there (arm's lengths: + toward its
      head, - toward its butt): what's swung in both hands. Wherever `l` says, it's there instead. */
  both: number;
  grip: number;
}

export const REST: Stance = { drop: 0.04, hip: 0, lean: 0, twist: 0, tip: 0, nod: 0, look: 0, r: [-0.3, -0.9, 0.12], l: [0.3, -0.9, 0.12], rp: 0, lp: 0, rt: [0, 0, 0], rk: [0, 0, 0], lt: [0, 0, 0], lk: [0, 0, 0], edge: 0, rf: [-0.32, 0, 0], lf: [0.32, 0, 0], turns: 0, hang: 0, walk: 0, rs: 0, ls: 0, pump: 0, back: 0, rests: 0, sink: 0, rh: 0, lh: 0, rb: 0, lb: 0, both: 0, grip: 0 };

/** How far forward a run has anybody (radians), unless he's a way of his own of going about it (see `bear` in manners.ts): from the hips,
    and the rest of it from the waist up. (All of it from the waist, he ran with his coat hanging straight down, like a man looking for
    something he'd dropped.) And how much of it his head's kept up out of. */
export const FROM_HIPS = 0.13;
export const FROM_WAIST = 0.13;
export const FORWARD = FROM_HIPS + FROM_WAIST;
export const UPHEAD = 0.75;

/** One place in a line of stances: when, and what (anything not said is as at rest). `cut`: there at once, with no
 *  going between it and the one before. */
export type Beat = [at: number, pose: Partial<Stance>, cut?: 'cut'];

export const NUMS = ['drop', 'hip', 'lean', 'twist', 'tip', 'nod', 'look', 'rp', 'lp', 'edge', 'turns', 'hang', 'walk', 'rs', 'ls', 'pump', 'back', 'rests', 'sink', 'rh', 'lh', 'rb', 'lb', 'both', 'grip'] as const;
export const WAYS = ['r', 'l', 'rf', 'lf', 'rt', 'rk', 'lt', 'lk'] as const;

/** The stance `k` of the way from one to another. */
export function between(a: Stance, b: Stance, k: number): Stance {
  const o = {} as Stance;
  for (const n of NUMS) o[n] = a[n] + (b[n] - a[n]) * k;
  for (const w of WAYS) o[w] = [a[w][0] + (b[w][0] - a[w][0]) * k, a[w][1] + (b[w][1] - a[w][1]) * k, a[w][2] + (b[w][2] - a[w][2]) * k];
  return o;
}

/** The same, put into `out` (which may be either of them), so that nothing's made: for what's done every frame. */
export function toward(out: Stance, a: Stance, b: Stance, k: number): Stance {
  // (See `rounded`.)
  const far = k > 0 && k < 1;
  if (far) {
    rounded(R, a.r, b.r, k, -1);
    rounded(L, a.l, b.l, k, 1);
    pointed(RT, a.rt, b.rt, k, -1);
    pointed(LT, a.lt, b.lt, k, 1);
  }
  for (const n of NUMS) out[n] = a[n] + (b[n] - a[n]) * k;
  for (const w of WAYS) for (let i = 0; i < 3; i++) out[w][i] = a[w][i] + (b[w][i] - a[w][i]) * k;
  if (far)
    for (let i = 0; i < 3; i++) {
      out.r[i] = R[i];
      out.l[i] = L[i];
      out.rt[i] = RT[i];
      out.lt[i] = LT[i];
    }
  return out;
}
const [R, L, RT, LT]: Three[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
/** The way what's in a hand points, `k` of the way from `a` to `b`: turned round at an even rate, and not straight across from one to the
    other, which for two that are nearly opposite is all of the turn in the one moment in the middle. (Quite opposite: by the outside.) */
function pointed(out: Three, a: Three, b: Three, k: number, side: number) {
  const [m, n] = [Math.hypot(a[0], a[1], a[2]), Math.hypot(b[0], b[1], b[2])];
  const cos = m > 1e-3 && n > 1e-3 ? (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (m * n) : 1;
  if (cos > 0.7) {
    for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * k;
    return;
  }
  // (`P`: square to the first of them, on the way round to the other; and the more nearly they're opposite, the more by his own side.)
  const by = Math.max(0, -cos - 0.8) * 5;
  for (let i = 0; i < 3; i++) P[i] = b[i] / n - (cos * a[i]) / m;
  P[0] += side * by;
  P[2] += 0.5 * by;
  const along = (P[0] * a[0] + P[1] * a[1] + P[2] * a[2]) / m;
  for (let i = 0; i < 3; i++) P[i] -= (along * a[i]) / m;
  const p = Math.hypot(P[0], P[1], P[2]);
  if (p < 1e-3) {
    for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * k;
    return;
  }
  const turn = Math.acos(Math.max(-1, cos));
  const [s, c, long] = [Math.sin(k * turn) / p, Math.cos(k * turn) / m, m + (n - m) * k];
  // (Going by the outside it'd come out a little to one side of where it's to be: made up by the time it's there.)
  for (let i = 0; i < 3; i++) out[i] = a[i] * c + P[i] * s;
  const [sx, cx] = [Math.sin(turn) / p, Math.cos(turn) / m];
  for (let i = 0; i < 3; i++) out[i] += (b[i] / n - (a[i] * cx + P[i] * sx)) * k;
  const is = long / Math.max(1e-3, Math.hypot(out[0], out[1], out[2]));
  for (let i = 0; i < 3; i++) out[i] *= is;
}
const P: Three = [0, 0, 0];
/** How far it is from one stance to another, for whichever hand has the furthest to go (arm's lengths, and as much for a radian's turn). */
export function apart(a: Stance, b: Stance): number {
  let most = 0;
  for (const [h, t] of [['r', 'rt'], ['l', 'lt']] as const) {
    const [p, q, u, w] = [a[h], b[h], a[t], b[t]];
    const long = Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2]);
    const round = long > 1e-3 ? Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / long))) : 0;
    most = Math.max(most, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), round);
  }
  return most;
}
/** A hand `k` of the way from `a` to `b` (both from its shoulder, which is on the `side` side of him). One that's a long way round from
    where it was goes round, on the end of its arm, and by the outside: straight across, it'd be in at the shoulder half-way, and
    the arm would whip over. */
function rounded(out: Three, a: Three, b: Three, k: number, side: number) {
  const [m, n] = [Math.hypot(a[0], a[1], a[2]), Math.hypot(b[0], b[1], b[2])];
  for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  const cos = m > 1e-4 && n > 1e-4 ? (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (m * n) : 1;
  if (cos >= 0.5) return;
  const wide = Math.min(1, (0.5 - cos) / 1.2);
  out[0] += side * wide * 0.75 * (m + n) * k * (1 - k);
  const across = Math.hypot(out[0], out[1], out[2]);
  const by = 1 + (Math.min(3, (m + (n - m) * k) / Math.max(1e-3, across)) - 1) * Math.min(1, wide * 4);
  for (let i = 0; i < 3; i++) out[i] *= by;
}
/** Something somebody does where they stand (`does`, `k` of the way into it), laid over how they do stand. Whatever of them it leaves to the
    clip (`walk`, `rs`, `ls`), it leaves as they had it: a man with a way of standing doesn't come out of it, and shuffle his feet, to
    scratch his head. (`out` may be `s`.) */
export function laidOver(out: Stance, s: Stance, does: Stance, k: number): Stance {
  const legs = 1 - k * (1 - does.walk);
  // (With his feet left to him he only leans from there; told where to put them, he's told all of it.)
  for (const n of TRUNK) out[n] = s[n] * legs + does[n] * k;
  out.look = Math.max(-0.9, Math.min(0.9, out.look));
  part(out, s, does, LEGS, FEET, 1 - legs, legs * (1 - s.walk));
  out.walk = s.walk * legs;
  for (const [free, nums, ways] of ARMS) {
    const own = 1 - k * (1 - does[free]);
    part(out, s, does, nums, ways, 1 - own, own * (1 - s[free]));
    out[free] = s[free] * own;
  }
  for (const n of ['both', 'pump', 'edge'] as const) out[n] = s[n] + (does[n] - s[n]) * k;
  return out;
}
const TRUNK = ['hip', 'lean', 'twist', 'tip', 'nod', 'look', 'sink', 'rh', 'lh'] as const;
const LEGS = ['drop', 'turns', 'hang', 'rb', 'lb'] as const;
const FEET = ['rf', 'lf'] as const;
const ARMS = [
  ['rs', ['rp'], ['r', 'rt', 'rk']],
  ['ls', ['lp', 'back', 'rests', 'grip'], ['l', 'lt', 'lk']],
] as const;
/** Some of a stance, `a` of it from one and `b` from the other. */
function part(out: Stance, s: Stance, does: Stance, nums: readonly (typeof NUMS)[number][], ways: readonly (typeof WAYS)[number][], a: number, b: number) {
  const to = a + b > 1e-6 ? a / (a + b) : 1;
  for (const n of nums) out[n] = s[n] + (does[n] - s[n]) * to;
  for (const w of ways) for (let i = 0; i < 3; i++) out[w][i] = s[w][i] + (does[w][i] - s[w][i]) * to;
}
/** A stance of its own, to be written over. */
export const blank = (from: Partial<Stance> = {}): Stance => {
  const s = { ...REST, ...from };
  for (const w of WAYS) s[w] = [...s[w]];
  return s;
};

/** Down on one knee with the head bowed, a hand to the heart, and what's in the other stood up beside them; `k` of the way
 *  there from whatever the clip has them doing. */
const KNELT: Stance = { ...REST, drop: 0.6, lean: 0.34, nod: 0.45, r: [-0.52, -0.05, 0.46], rt: [-0.04, 1, 0.06], l: [-0.22, -0.42, 0.42], rf: [-0.24, 0.12, -0.72], lf: [0.26, 0, 0.5] };
const CLIP: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };
export const kneeling = (k: number) => between(CLIP, KNELT, k * k * (3 - 2 * k));

/** Down on one knee over somebody hurt, both hands at work on them; `k` of the way there, at time `t`. */
const TENDED: Stance = { ...REST, drop: 0.6, lean: 0.55, nod: 0.3, r: [-0.1, -0.62, 0.62], l: [0.12, -0.66, 0.56], rf: [-0.24, 0.12, -0.72], lf: [0.3, 0, 0.42] };
export const tending = (k: number, t: number): Stance => {
  const s = between(CLIP, TENDED, k * k * (3 - 2 * k));
  // (Pressing, and tying off; and every so often a look up at their face.)
  const work = Math.sin(t * 2.6) * 0.07 * k;
  s.r = [s.r[0], s.r[1] + work, s.r[2]];
  s.l = [s.l[0], s.l[1] - work, s.l[2] + Math.sin(t * 1.3) * 0.05 * k];
  s.nod -= Math.max(0, Math.sin(t * 0.55) - 0.6) * 0.8 * k;
  return s;
};

/** Where a line of stances has the body at time `t`. */
export function flow(t: number, line: Beat[]): Stance {
  let i = 0;
  while (i < line.length - 1 && t >= line[i + 1][0]) i++;
  const a = { ...REST, ...line[i][1] };
  const n = line[i + 1];
  if (!n || n[2] || t <= line[i][0]) return a;
  const k = (t - line[i][0]) / (n[0] - line[i][0]);
  return between(a, { ...REST, ...n[1] }, k * k * (3 - 2 * k));
}

/** The same for plain numbers (a place, a height, a turn): each row is a time and what they are then; between two rows
 *  they go smoothly from one to the other. A row whose time is negative is jumped to (at that time, without the sign). */
export function glide(t: number, rows: number[][], ease: (k: number) => number = (k) => k * k * (3 - 2 * k)): number[] {
  let i = 0;
  while (i < rows.length - 1 && t >= Math.abs(rows[i + 1][0])) i++;
  const a = rows[i];
  const n = rows[i + 1];
  if (!n || n[0] < 0 || t <= Math.abs(a[0])) return a.slice(1);
  const at = Math.abs(a[0]);
  const k = ease((t - at) / (n[0] - at));
  return a.slice(1).map((v, j) => v + (n[j + 1] - v) * k);
}
