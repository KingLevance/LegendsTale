/* The way Pyre Beast's phoenix goes, and how it holds itself on the way (pyrebeast.ts): when each thing happens, where it
   is, and what its wings are doing. Plain sums, for the scene to put things by; phoenix.ts draws it. */

/** When each thing happens, in seconds. */
export const PB = {
  arm: 0.3, // an arm held up, as a falconer does
  whistle: 0.95, // two fingers to the mouth
  answer: 1.6, // a second sun comes up behind them
  crouch: 3.12, // it's nearly on them: down on bent knees
  leap: 3.68, // up, high, and it ducks its head and goes under them
  aboard: 4.8, // and down on its back, behind its neck
  beat: 5.65, // one great beat, over the foe
  cloud: 7.2, // up into the clouds
  top: 9.55, // and out over them, wings wide against the sun
  tip: 10.45, // sent: they step off, and it goes over on its beak
  gone: 11.6, // through the clouds, and gone
  through: 12.75, // the clouds burn open over the foe
  strike: 13.5, // into the ground at their feet
  blow: 13.95, // and out of it again, as big as the sky
  open: 15.05, // wings wide
  land: 16.15, // the caster comes down before it
  sweep: 17.1, // those wings come down once
  ash: 17.9, // and it burns away from the tips in
  stir: 19.35, // something small gets up out of the ashes
  perch: 21.15, // and comes to the same arm
  off: 22.35, // and goes home
  end: 23.6,
};

/** Smoothly through a table's rows (a time, then numbers), never past any of them and never stopping between two: `out` is
 *  what each number is at `t`. */
export function track(t: number, rows: number[][], out: number[]): number[] {
  const n = rows.length;
  let i = 0;
  while (i < n - 2 && t >= rows[i + 1][0]) i++;
  const [p, q] = [rows[i], rows[i + 1]];
  const long = q[0] - p[0];
  const k = t <= p[0] ? 0 : t >= q[0] ? 1 : (t - p[0]) / long;
  const [k2, k3] = [k * k, k * k * k];
  for (let j = 1; j < p.length; j++) {
    const s = (q[j] - p[j]) / long;
    // (How fast it's going at each end: between the slopes either side, and still where it turns back.)
    const s0 = i > 0 ? (p[j] - rows[i - 1][j]) / (p[0] - rows[i - 1][0]) : 0;
    const s1 = i < n - 2 ? (rows[i + 2][j] - q[j]) / (rows[i + 2][0] - q[0]) : 0;
    const m0 = s0 * s > 0 ? (2 * s0 * s) / (s0 + s) : 0;
    const m1 = s1 * s > 0 ? (2 * s1 * s) / (s1 + s) : 0;
    out[j - 1] = (2 * k3 - 3 * k2 + 1) * p[j] + (k3 - 2 * k2 + k) * long * m0 + (3 * k2 - 2 * k3) * q[j] + (k3 - k2) * long * m1;
  }
  return out;
}

/** The phoenix that's ridden: a quarter of the way across its wings. */
export const R = 4.2;
/** How high the clouds are, and how high it goes over them. */
export const CLOUDS = 40;
const TOP = CLOUDS + 21;

/** Where it is: on along the line, to the left, and up from the ground where the foe stands (up to `aboard`, all from where
 *  the caster stands, by the last number); which way its beak points (up, radians); and how far it's leaned over. */
const WAY = [
  [PB.answer - 0.2, -96, 17, 27, 1, -0.16, 0],
  [2.3, -58, 12, 17, 1, -0.24, -0.22],
  [3.1, -27.5, 5.5, 7.4, 1, -0.2, -0.3],
  // (Low and flat under the caster, who's in the air over it; and it gives as they come down.)
  [3.68, -11.5, 1, 2.9, 1, -0.04, -0.14],
  [4, -6.1, 0.2, 2.45, 1, 0, 0],
  [4.4, -1.6, 0, 2.45, 1, 0.03, 0],
  [PB.aboard, 1.5, 0, 2.6, 1, 0.08, 0],
  [PB.aboard + 0.16, 2.4, 0, 2.25, 0.97, 0.1, 0],
  [5.25, 2.2, 0, 3.4, 0.68, 0.22, 0],
  [PB.beat + 0.1, 1.5, 0, 6.6, 0.1, 0.62, 0],
  [6.4, 6, 0, 16.5, 0, 0.95, 0.05],
  [PB.cloud, 12.5, 0, CLOUDS - 9, 0, 1.05, 0.1],
  [7.95, 15, 0, CLOUDS - 6, 0, 1.1, 0.05],
  [8.65, 18, 0, CLOUDS + 14, 0, 0.9, 0],
  [PB.top, 19.5, 0, TOP, 0, 0.16, 0],
  [PB.tip, 20.4, 0, TOP + 0.9, 0, 0.08, 0],
  [10.85, 19.9, 0, TOP - 1.4, 0, -0.75, 0.1],
  [11.2, 17.5, 0, TOP - 9, 0, -1.3, 0],
  [PB.gone, 13.5, 0, CLOUDS - 8, 0, -1.38, 0],
];
const way: number[] = [0, 0, 0, 0, 0, 0];
/** Where it is on the way up and over (`from`: where the caster stands on the line, `level`: their ground over the foe's; `side`: 1, or
 *  -1 for the other way about). */
export function wayAt(t: number, from: number, level: number, side: number) {
  const [d, e, h, w, climb, lean] = track(t, WAY, way);
  return { d: d + from * w, e: e * side, h: h + level * w, climb, lean: lean * side };
}

/** How it holds itself. `beats`: how many its wings have beaten (a quarter on from a whole one, they're at the top of it);
 *  `amp`: how deep; `lift`: how high they're held; `curl`: and curled up along their length; `sweep`: laid back; `fold`:
 *  shut; `crane`: its head lifted to see where it's going; `pitch`: lying along the air (0: bolt upright); `heat`: white-hot. */
export interface BirdPose {
  beats: number;
  amp: number;
  lift: number;
  curl: number;
  sweep: number;
  fold: number;
  crane: number;
  pitch: number;
  heat: number;
}
type Row = [t: number, beats: number, amp: number, lift: number, curl: number, sweep: number, fold: number, crane: number, pitch: number, heat: number];
const GREAT: Row[] = [
  [PB.answer - 0.2, 0, 0.35, 0.05, 0.05, 0.75, 0, 1.15, 1.42, 0.3],
  [2.4, 0.75, 0.5, 0.08, 0.08, 0.7, 0, 1.15, 1.42, 0.12],
  [3.1, 1.75, 0.42, 0.1, 0.08, 0.75, 0, 1.0, 1.4, 0.04],
  // (Wings up and wide and its head down, as it goes under them; then wings down, taking the weight of them, and its head up.)
  [3.68, 2.15, 0.4, 0.16, 0.12, 0.5, 0, 0.1, 1.42, 0],
  [3.92, 2.3, 0.36, 0.16, 0.12, 0.45, 0, -0.3, 1.45, 0],
  [4.6, 2.48, 0.3, 0.12, 0.08, 0.45, 0, -0.26, 1.42, 0],
  [PB.aboard + 0.06, 2.7, 0.3, 0.08, 0.05, 0.5, 0, -0.05, 1.38, 0],
  [PB.beat - 0.35, 3.2, 0.62, 0.24, 0.16, 0.45, 0, 1.05, 1.28, 0.05],
  [PB.beat + 0.12, 3.75, 0.78, 0.06, 0, 0.5, 0, 1.05, 1.32, 0],
  [6.35, 4.7, 0.6, 0.12, 0.08, 0.6, 0, 1.05, 1.36, 0.05],
  [7.1, 5.7, 0.55, 0.12, 0.08, 0.65, 0, 1.05, 1.38, 0.05],
  [8, 6.75, 0.52, 0.12, 0.08, 0.6, 0, 1.05, 1.36, 0.15],
  [8.75, 7.7, 0.45, 0.12, 0.08, 0.5, 0, 1.0, 1.3, 0.05],
  // (Wide, and its head back: it cries out.)
  [PB.top, 8.25, 0.18, 0.24, 0.14, 0.2, 0, 1.3, 1.18, 0.02],
  [PB.tip - 0.15, 8.75, 0.14, 0.16, 0.12, 0.2, 0, 1.0, 1.3, 0],
  [10.85, 9.1, 0.1, 0.3, 0.16, 0.7, 0.25, 1.05, 1.4, 0.1],
  [11.2, 9.25, 0.04, 0.12, 0.05, 1, 0.95, 1.2, 1.5, 0.1],
  [PB.gone, 9.5, 0.03, 0.05, 0, 1, 1, 1.25, 1.55, 0.3],
  [PB.through, 10, 0.03, 0.04, 0, 1, 1, 1.25, 1.55, 0.4],
  [PB.strike, 11, 0.03, 0.04, 0, 1, 1, 1.25, 1.55, 1],
];
/** The little one: hopping up out of the ashes, all wings; and settled on an arm. */
const LITTLE: Row[] = [
  [PB.stir, 0, 1.0, 0.2, 0.1, 0.4, 0.2, 0.7, 0.7, 0.9],
  [PB.stir + 0.5, 2, 0.95, 0.15, 0.1, 0.35, 0, 0.8, 1.0, 0.4],
  [20.55, 5.2, 0.8, 0.15, 0.1, 0.5, 0, 0.95, 1.2, 0.15],
  [PB.perch - 0.2, 7.2, 0.75, 0.35, 0.15, 0.25, 0, 0.55, 0.6, 0.1],
  [PB.perch + 0.08, 8.2, 0.45, 0.3, 0.1, 0.35, 0.1, 0.45, 0.5, 0.08],
  [PB.perch + 0.45, 8.6, 0.05, 0.16, 0, 0.6, 0.9, 0.45, 0.55, 0.05],
  [PB.off - 0.3, 9, 0.03, 0.16, 0, 0.6, 0.92, 0.6, 0.55, 0.05],
  [PB.off, 9.25, 0.9, 0.35, 0.15, 0.3, 0.1, 0.8, 0.75, 0.3],
  [PB.off + 0.3, 10.2, 0.85, 0.15, 0.1, 0.45, 0, 1, 1.15, 0.5],
  [PB.end, 13.6, 0.7, 0.1, 0.1, 0.6, 0, 1.05, 1.3, 1],
];
/** And the one that comes up out of the ground: shut in its own wings; then not. (Upright: its wings are lifted and brought
 *  down by laying them back more or less, and `lift` is only forward and away.) */
const VAST: Row[] = [
  [PB.blow, 0.25, 0, -0.5, -0.7, 0.1, 0, -0.35, 0.05, 1],
  [PB.blow + 0.4, 0.25, 0, -0.46, -0.6, 0.1, 0, -0.2, 0, 0.6],
  [PB.blow + 0.75, 0.3, 0.03, -0.42, -0.5, 0.12, 0, 0.3, -0.05, 0.4],
  [PB.open, 0.45, 0.05, -0.3, -0.26, 0.42, 0, 0.75, -0.1, 0.2],
  [PB.open + 0.9, 1.1, 0.06, -0.28, -0.24, 0.6, 0, 0.3, -0.05, 0.05],
  [PB.sweep - 0.38, 1.7, 0.05, -0.2, -0.16, 0.12, 0, 0.4, -0.08, 0.1],
  [PB.sweep + 0.12, 1.8, 0.03, -0.32, -0.32, 1.0, 0, 0.1, 0.1, 0.35],
  [PB.ash + 0.1, 2.3, 0.05, -0.28, -0.24, 0.66, 0, 0.45, 0, 0.1],
  [PB.ash + 1.4, 3.1, 0.06, -0.24, -0.2, 0.3, 0, 0.8, -0.05, 0.1],
];
const TABLES = [GREAT, LITTLE, VAST];
const row: number[] = new Array<number>(9).fill(0);
const posed: BirdPose = { beats: 0, amp: 0, lift: 0, curl: 0, sweep: 0, fold: 0, crane: 0, pitch: 0, heat: 0 };
/** What it's doing at `t` (0: the one that's ridden, 1: the little one, 2: the vast one). (The same object every time.) */
export function birdPose(which: number, t: number): BirdPose {
  track(t, TABLES[which], row);
  [posed.beats, posed.amp, posed.lift, posed.curl, posed.sweep, posed.fold, posed.crane, posed.pitch, posed.heat] = row;
  return posed;
}

/** Where a rider's feet go, from its middle: this far on from there toward its head (behind it: clear of its neck, however
 *  far back that's lifted), and this far up out of its back (as it stands, in its own measure: a quarter of the way across
 *  its wings is 1). */
const SADDLE = { on: -0.33, up: 0.25 };
/** The same out in the world: `yaw` the way it's going, `climb` its nose up, `lean` over to its right, `r` its size. */
export function saddle(t: number, yaw: number, climb: number, lean: number, r: number) {
  const b = birdPose(0, t);
  const a = b.pitch;
  const back = SADDLE.up - 0.07 * b.amp * Math.sin(b.beats * Math.PI * 2); // (up and down with it: phoenix.ts)
  // (Lying at `a`: on is mostly forward, and up mostly up.)
  const f0 = SADDLE.on * Math.sin(a) - back * Math.cos(a);
  const u0 = SADDLE.on * Math.cos(a) + back * Math.sin(a);
  const u1 = u0 * Math.cos(lean);
  const right = u0 * Math.sin(lean);
  const f = f0 * Math.cos(climb) - u1 * Math.sin(climb);
  const u = f0 * Math.sin(climb) + u1 * Math.cos(climb);
  return { x: r * (Math.sin(yaw) * f - Math.cos(yaw) * right), y: r * u, z: r * (Math.cos(yaw) * f + Math.sin(yaw) * right) };
}

/** How high the caster's feet go over the ground they leave, at the top of the leap: over its neck, and to spare. */
const OVER = 6;
/** The caster in the air, `leap` to `aboard`: how far along to where they come down (0..1), and how high over where they
 *  left, for a landing `down` over it. (As anything thrown goes: up, and over, and down.) */
export function leapAt(t: number, down: number) {
  const k = Math.min(1, Math.max(0, (t - PB.leap) / (PB.aboard - PB.leap)));
  const top = Math.max(OVER, down + 1);
  const up = 2 * top + 2 * Math.sqrt(top * (top - down));
  return { along: k * (0.5 + 0.5 * k), high: up * k - (up - down) * k * k };
}
