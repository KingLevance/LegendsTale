/* The tower of The Long Way Down (longwaydown.ts): when each course of it goes up, how it comes down, and where. The script
   puts those caught by it and stairprops.ts puts the stones by it, so the two can't come apart. Nothing here draws. */

/** How many steps the glaive's got, and the tower. */
export const STEPS = 10;
/** How many courses it has (one to a step), how tall each is, and how far out its wall is, foot and top. */
export const COURSES = STEPS;
export const COURSE = 2.5;
export const wall = (i: number) => 3 - 0.075 * i;
export const TOP = COURSES * COURSE;

export const LW = {
  knock: 0.8, // the glaive's foot, on the ground
  first: 1.55, // the first of them's struck, and the first course comes up under them
  last: 6.3, // and the tenth
  top: 6.95, // and they're down on the top of it
  look: 7.35, // they look over
  wind: 8.35, // whoever's at the foot of it draws back
  swing: 8.95,
  cut: 9.12,
  lean: 9.3, // it starts to go
  down: 10.7, // the first of it's on the ground
  roll: 12.4, // the last stone comes rolling back
  foot: 13.6, // it stops, and there's a boot put on it
  end: 15,
};

/** When the `i`th echo strikes: quicker and quicker, all the way up. */
export const struckAt = (i: number) => {
  const k = i / (COURSES - 1);
  return LW.first + (LW.last - LW.first) * k * (1.36 - 0.36 * k);
};
/** How many of the glaive's own steps are lit by then. */
export const stepsUp = (t: number) => {
  if (t >= LW.cut) return 0;
  let n = 0;
  while (n < COURSES && t >= struckAt(n)) n++;
  return n;
};

const ease = (k: number) => k * k * (3 - 2 * k);
const clamp = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);

/** How high those caught are, over the foot of it: struck up off each step and down on the next. */
export function highAt(t: number): number {
  if (t < LW.first) return 0;
  if (t >= LW.last) return COURSE * (COURSES - 1) + hop(clamp((t - LW.last) / (LW.top - LW.last)), 1.5);
  let i = 0;
  while (i < COURSES - 2 && t >= struckAt(i + 1)) i++;
  return COURSE * i + hop((t - struckAt(i)) / (struckAt(i + 1) - struckAt(i)), 1.05);
}
/** Up past the next step and down onto it. */
const hop = (k: number, over: number) => COURSE * (1 - (1 - k) * (1 - k)) + over * 4 * k * (1 - k);

/** How far each course lags behind the one under it as it goes over, so that it bends like a felled tree. */
const LAG = 0.058;
/** How far over the `i`th course is (radians: a quarter turn's flat). The first never goes: it's what's left standing. */
export function overAt(i: number, t: number): number {
  if (i < 1) return 0;
  const k = clamp((t - LW.lean - LAG * (i - 1)) / (LW.down - LW.lean));
  return (Math.PI / 2) * (0.3 * k * k + 0.7 * Math.pow(k, 3.4));
}
/** When the `i`th is on the ground. */
export const landAt = (i: number) => LW.down + LAG * 1.5 * (i - 1);
/** And when it goes out, once it's lain there: from the far end home. */
export const goneAt = (i: number) => LW.roll + 0.35 + 0.115 * (COURSES - 1 - i);

/** Where the middle of the foot of each course is (and of the top): `u` along the way it falls, `h` up. Into the arrays given. */
export function spine(t: number, u: Float32Array, h: Float32Array) {
  u[0] = 0;
  h[0] = 0;
  // (Off the stump's far edge, once it's cut through; and slid a hand's breadth along the cut before it goes.)
  const edge = wall(1) * 0.72;
  const th = overAt(1, t);
  const slip = 0.35 * ease(clamp((t - LW.cut - 0.06) / (LW.lean - LW.cut)));
  u[1] = edge - edge * Math.cos(th) + slip;
  h[1] = COURSE + edge * Math.sin(th) - slip * 0.35;
  for (let i = 1; i < COURSES; i++) {
    const a = overAt(i, t);
    u[i + 1] = u[i] + Math.sin(a) * COURSE;
    h[i + 1] = h[i] + Math.cos(a) * COURSE;
  }
  // (And it settles: lying down, it lies on the ground, not at the height it was cut.)
  for (let i = 1; i <= COURSES; i++) {
    const s = Math.pow(overAt(Math.min(i, COURSES - 1), t) / (Math.PI / 2), 3);
    h[i] += (wall(i) * 0.8 - h[i]) * s;
  }
}
/** How far off its top comes down. */
export const REACH = COURSE * (COURSES - 1) + wall(1) * 0.72 + 0.35;

/** Is a place on the field, and so far in from the edge of it? */
export const inside = (a: { halfX: number; halfZ: number; round?: boolean; ring?: number }, x: number, z: number, m = 0) =>
  a.ring ? Math.hypot(x, z) < a.ring - m : a.round ? Math.hypot(x, z) < a.halfX - m : Math.abs(x) < a.halfX - m && Math.abs(z) < a.halfZ - m;
