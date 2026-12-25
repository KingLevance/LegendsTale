/* Mind the Step (mindthestep.ts): where each of the ten steps is and when, how whoever's on them goes up and comes down, and
   how the ground goes after. The script puts everybody by it, lightstair.ts puts the light by it and stonerings.ts the stone,
   so none of them can come apart. Nothing here draws. */

/** How many steps the glaive's got, and everything it does. */
export const STEPS = 10;

export const MS = {
  toss: 0.55, // the glaive's let go of, straight up
  first: 1.2, // a foot's put on something that wasn't there
  top: 4.75, // and on the tenth of them
  reach: 5.05, // a hand's held out
  catch: 5.5, // and it comes down into it
  line: 6.05, // the steps slide in under them, one over the other
  hop: 6.8, // they step off
  drop: 7.05, // point down
  land: 8.35, // through all ten
  sunk: 9.24, // the last ring of the ground's down
  rise: 9.55, // they get up
  rip: 9.95, // and have it out of the floor
  walk: 10.35, // up they go
  stub: 13.6, // the last one's a little higher than they thought
  turn: 14.2, // they look round at it
  end: 15.4,
};

const clamp = (k: number) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k: number) => k * k * (3 - 2 * k);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** How high the tenth step is; the lowest, once they've slid into line; and how high they hop off it. */
export const TOP = 22;
const LOW = 4.5;
const HOP = 1.7;
/** Each is a taller stride than the last... */
const climbed = (n: number) => 0.58 * n + 0.18 * n * (n - 1);
export const heightOf = (i: number) => climbed(i + 1);
/** ...and takes a little longer. */
export const footAt = (i: number) => {
  const k = i / (STEPS - 1);
  return MS.first + (MS.top - MS.first) * k * (0.68 + 0.32 * k);
};
/** How far out from its middle each goes; and once they're in line (`slid` 1), so that from under them each is a ring inside the
    one below. */
export const wideOf = (i: number, slid = 0) => {
  const k = i / (STEPS - 1);
  return mix(0.95 + 0.1 * i, mix(1.4, 1.85, k) + 0.72 * Math.sin(Math.PI * Math.pow(k, 0.8)), slid);
};

/** The way up: from (x,y,z) toward the middle of them, `far` off that way (nx,nz), where the ground's at `gy`; bowed out to one
    side by `bow`. */
export interface Climb {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
  far: number;
  gy: number;
  bow: number;
}
export interface Step {
  x: number;
  y: number;
  z: number;
  /** Seconds since it was first trodden on (under 0: not yet), and since it was broken. */
  lit: number;
  gone: number;
  /** How far into line it's slid (0..1). */
  slid: number;
}
/** How far short of the middle the tenth is, and how far ahead of them the first. */
const SHORT = 1.35;
const AHEAD = 0.95;

/** Where the `i`th step is, `t` in. */
export function stepAt(w: Climb, i: number, t: number, out: Step): Step {
  const k = 0.35 * (i / (STEPS - 1)) + (0.65 * (heightOf(i) - heightOf(0))) / (TOP - heightOf(0));
  const d = mix(AHEAD, w.far - SHORT, k);
  const e = w.bow * Math.sin(Math.PI * k);
  // (Slid into line, the lowest first: all over the one spot, and evenly spaced.)
  const s = clamp((t - MS.line - 0.034 * i) / 0.24);
  const slid = 1 - (1 - s) * (1 - s) * (1 - s);
  out.x = mix(w.x + w.nx * d + w.nz * e, w.x + w.nx * w.far, slid);
  out.z = mix(w.z + w.nz * d - w.nx * e, w.z + w.nz * w.far, slid);
  out.y = mix(mix(w.y, w.gy, k) + heightOf(i), w.gy + linedAt(i), slid);
  out.lit = t - footAt(i);
  out.gone = t - brokenAt(i);
  out.slid = slid;
  return out;
}
/** How high each is, once they're in line. */
export const linedAt = (i: number) => mix(LOW, TOP, i / (STEPS - 1));

/** How high over the ground they are, coming down. */
export const fallAt = (t: number) => {
  const k = clamp((t - MS.drop) / (MS.land - MS.drop));
  return (TOP + HOP) * (1 - k * k);
};
/** When they go through the `i`th: the tenth first, and then quicker and quicker. */
export const brokenAt = (i: number) => MS.drop + (MS.land - MS.drop) * Math.sqrt(1 - linedAt(i) / (TOP + HOP));
/** How many have gone into the blade; and, after, how many are still alight in it: one goes out with each ring they climb. */
export function stepsLit(t: number): number {
  if (t >= MS.walk) return Math.max(0, STEPS - Math.floor(ringsUp(t) + 1e-6));
  let n = 0;
  while (n < STEPS && t >= brokenAt(STEPS - 1 - n)) n++;
  return n;
}

const from: Step = { x: 0, y: 0, z: 0, lit: 0, gone: 0, slid: 0 };
const to: Step = { x: 0, y: 0, z: 0, lit: 0, gone: 0, slid: 0 };
/** How much of a stride's spent with the foot down, before the next. */
const DOWN = 0.26;
/** Where whoever's going up is: their feet, into `out`; and (the answer) which stride they're on, and how far through it:
    under 0 before the first; 2.5 is half way from the second step to the third. */
export function climberAt(w: Climb, t: number, out: Step): number {
  let i = 0;
  while (i < STEPS && t >= footAt(i)) i++;
  const [a, b] = [i ? footAt(i - 1) : MS.first - 0.34, i < STEPS ? footAt(i) : MS.end];
  if (i) stepAt(w, i - 1, Math.min(t, MS.line), from);
  else Object.assign(from, w);
  Object.assign(out, from);
  if (i < STEPS) {
    stepAt(w, i, Math.min(t, MS.line), to);
    const k = clamp(((t - a) / (b - a) - (i ? DOWN : 0)) / (1 - (i ? DOWN : 0)));
    const s = 0.35 * k + 0.65 * ease(k);
    out.x = mix(from.x, to.x, s);
    out.z = mix(from.z, to.z, s);
    // (Up over the edge of the next, and down on it.)
    out.y = mix(from.y, to.y, 1 - (1 - k) * (1 - k)) + (0.12 + 0.035 * i) * 4 * k * (1 - k);
    return i - 1 + k;
  }
  // Off the last: one more stride, and there's nothing there.
  const k = clamp((t - MS.hop) / (MS.drop - MS.hop));
  out.x = mix(from.x, w.x + w.nx * w.far, ease(k));
  out.z = mix(from.z, w.z + w.nz * w.far, ease(k));
  out.y = t < MS.drop ? w.gy + TOP + (from.y - w.gy - TOP) * (1 - k) + HOP * (1 - (1 - k) * (1 - k)) : w.gy + fallAt(t);
  return STEPS - 1 + k;
}

// ------------------------------------------------------------------------------------------------ the ground, after

/** The rings the ground drops in: how broad each is, for `r` from the middle to the edge of them all; and which one a place is
    in, so far from the middle (0 the outermost, `STEPS` - 1 the middle; -1 outside). */
export const ringWide = (r: number) => r / STEPS;
export const ringOf = (d: number, r: number) => (d >= r ? -1 : Math.min(STEPS - 1, Math.floor((r - d) / ringWide(r))));
/** How far the `j`th's gone down, in steps (of `j` + 1 in all). Down goes the lot of it, and then all but the outermost, and so
    on in: so the middle goes ten times. */
export function sunkAt(j: number, t: number): number {
  let n = 0;
  for (let s = 0; s <= j; s++) {
    const k = clamp((t - thudAt(s)) / 0.055);
    if (k <= 0) break;
    n += k * k;
  }
  return n;
}
export const thudAt = (s: number) => MS.land + 0.02 + ((MS.sunk - MS.land - 0.075) * s) / (STEPS - 1);

/** Walking up out of it: how many rings they've climbed by then. */
export const ringsUp = (t: number) => {
  const k = clamp((t - MS.walk) / (MS.stub - MS.walk));
  return STEPS * (k < 0.12 ? (k * k) / 0.24 : k - 0.06) * (1 / 0.94);
};

/** Is a place on the field, and so far in from the edge of it? */
export const inside = (a: { halfX: number; halfZ: number; round?: boolean; ring?: number }, x: number, z: number, m = 0) =>
  a.ring ? Math.hypot(x, z) < a.ring - m : a.round ? Math.hypot(x, z) < a.halfX - m : Math.abs(x) < a.halfX - m && Math.abs(z) < a.halfZ - m;
