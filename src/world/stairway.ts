/* The Long Way Down, in numbers: when each thing happens, how the tower stands, who's waiting on it and how those caught are
   knocked up the outside of it. Its script (longwaydown.ts), its stones (tower.ts) and whoever's on them (stonekin.ts) all go
   by this. (No three.js here.)

   A place on the tower is an angle and a way out from its middle: 0 is the side the caster came from, more is to their left. */
import { glide } from './stance';

export const LW = {
  // Up
  step: 0.6, // a foot put down on nothing, and a step's there
  step2: 1.08,
  step3: 1.42,
  run: 1.7, // and the rest of them go off ahead
  burst: 2.2, // the ground under them comes up, and keeps coming
  grown: 3.5,
  // (The six on the way: see WAITING.)
  over: 10.66, // over the wall at the top
  heap: 11.42, // down on the floor in front of the chair, and look who's in it
  tap: 12.5, // a heel on the floor: there isn't one
  shaft: 12.82, // all the way down the middle, past everyone
  lean: 14.14,
  thud: 14.4,
  // Down
  foot: 14.92, // the foot comes up, and so does the tower
  wide: 15.22,
  heel: 15.86,
  slam: 16.04,
  blow: 16.14, // and both of them come down
  rest: 17.95, // as far down as it goes
  rise: 18.75, // up out of the chair
  walk: 19.3,
  ground: 20.75,
  crumble: 20.5, // the chair goes the way of the rest; nobody looks round
  end: 22,
};

/** The tower: how far out its wall is, and how high the floor at the top. */
export const R = 5;
export const TALL = 40;
/** How high it stands off the ground before it comes down; and what's left standing under the chair. */
export const LIFT = 7;
export const STUB = 2.1;
/** How long it takes to come down, and how it gathers speed. */
export const FALL = LW.rest - LW.blow;
export const GATHERS = 1.08;
/** Where the stair meets it, and how high up; and how high the clouds are. */
export const MEETS = { a: -0.95, r: R + 1.35, h: 5 };
export const CLOUD = 19;
/** When the caster gets there; and the stair from there on, round the wall: how far out, and for each step how far round, how
    far along and how far up. `hid`: this far round from the lens, there's a tower in the way. */
export const ARRIVED = 4.35;
export const ROUND = { r: R + 1.3, turn: 0.115, long: 0.725, rise: 0.42, hid: 2.02 };

/** The lens goes a little way round it and back, on the way up. */
export const lensAt = (t: number) => 0.5 * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - LW.grown) / (LW.over + 0.6 - LW.grown))));

export type Waiting = 'champion' | 'captain' | 'bramble' | 'warden' | 'scholar' | 'maw';
export interface Post {
  who: Waiting;
  /** They come within reach, and are sent on. */
  at: number;
  off: number;
  /** How high the landing is, which side of the lens, and where that is. */
  high: number;
  side: 1 | -1;
  a: number;
  color: string;
  /** How tall it is, and what it does to them (of what the spell's worth). */
  tall: number;
  worth: number;
}
const post = (who: Waiting, at: number, off: number, high: number, side: 1 | -1, color: string, tall: number, worth: number): Post => ({ who, at, off, high, side, a: lensAt(at) + side * 0.8, color, tall, worth });
/** Everybody the King was ever scared of, and what each does about it. */
export const WAITING: Post[] = [
  post('champion', 4.42, 4.42, 6, 1, '#ff7a26', 4.4, 0.06),
  post('captain', 5.5, 5.5, 11.6, -1, '#6cb8ff', 4.3, 0.06),
  post('bramble', 6.42, 6.86, 17.2, 1, '#93e04c', 4.4, 0.06),
  post('warden', 7.72, 8.02, 22.8, -1, '#a4ecff', 4.6, 0.06),
  post('scholar', 8.9, 9.0, 28.4, 1, '#b58cff', 4.1, 0.05),
  post('maw', 9.86, 10.5, 34, -1, '#e23a78', 5.2, 0.09),
];
/** How far round from the one waiting there they are when they're struck, and how far out. */
export const OUT = 7.3;
const SHORT = 0.5;

/** Where those caught are (their middle, all of them together): round, out and up. `t` from the burst to the floor at the top. */
export const flight = (() => {
  const rows: { t: number; a: number; r: number; h: number }[] = [
    { t: LW.burst + 0.95, a: -0.35, r: 9.5, h: 12.5 },
  ];
  for (const p of WAITING) {
    const a = p.a - p.side * SHORT;
    rows.push({ t: p.at, a, r: OUT, h: p.high + 1.9 });
    if (p.off > p.at) rows.push({ t: p.off, a: p.a - p.side * (SHORT + 0.02), r: OUT + 0.3, h: p.high + (p.who === 'maw' ? 2.6 : 2.4) });
  }
  rows.push({ t: LW.heap, a: 0, r: 0.4, h: TALL + 0.6 });
  const out = { a: 0, r: 0, h: 0 };
  return (t: number) => {
    let i = 0;
    while (i < rows.length - 2 && t >= rows[i + 1].t) i++;
    const [p, q] = [rows[i], rows[i + 1]];
    const k = Math.max(0, Math.min(1, (t - p.t) / (q.t - p.t)));
    const held = i > 0 && WAITING.some((w) => w.at === p.t && w.off > w.at);
    // (Off fast, hanging a moment on the way; or held where they've been caught.)
    const e = held ? k : 0.62 * k + 0.38 * (1 - (1 - k) * (1 - k));
    out.a = p.a + (q.a - p.a) * e;
    out.r = p.r + (q.r - p.r) * (i === rows.length - 2 ? k * k : e) + (held ? 0 : 1.5 * Math.sin(Math.PI * k));
    out.h = p.h + (q.h - p.h) * e + (held ? 0 : (i === rows.length - 2 ? 15 : 5.2) * k * (1 - k));
    return out;
  };
})();

/** How high the lens is on the way up: with them, but none of the jolts. */
export function lensHigh(t: number) {
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += glide(t + i * 0.16, HIGH, (k) => k)[0];
  return sum / 7;
}
const HIGH: number[][] = [[LW.grown - 0.4, 6], ...WAITING.map((p) => [p.at, p.high + 2.6]), [LW.over + 0.2, TALL + 1], [LW.heap, TALL + 5]];

/** How far the tower has come down, `s` seconds after it's let go, of how far it has to. */
export const sunk = (s: number) => (TALL - STUB) * Math.pow(Math.max(0, Math.min(1, s / FALL)), GATHERS);

/** Everything it does to them on the way, before the end of it (of what the spell's worth). */
export const TOP = 0.05;
export const BOTTOM = 0.09;
