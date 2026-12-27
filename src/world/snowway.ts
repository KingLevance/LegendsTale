/* How the creatures of Whiteout (whiteout.ts) move: their timetables, and a line of poses for each, worked out here for
   the script to put them by and for the scene to bend them by (snowkin.ts), so that the two can't come apart. Nothing here
   draws anything.

   A pose is a few numbers, and only what changes is said: each number goes its own way from one time it's said to the
   next, without stopping at the ones between (see Score), and the ends of things run a little behind the rest. */
import { KRAMPUS, KRAMPUS_LINE } from './krampusway';
import type { SnowKind } from './snowfield';

/** Turned (radians): forward, to its left, over to its right. */
type Turn = [number, number, number];
/** A hand, from its shoulder, in arm's lengths: out to its own side, up, ahead. */
type Reach = [number, number, number];
/** A foot, from where it stands at rest, in its own heights: out, up, ahead. */
type Step = [number, number, number];

export interface Pose {
  /** All of it: up (in its own heights), stretched tall (+) or squashed (-), and tipped about its middle. */
  y?: number;
  tall?: number;
  tip?: Turn;
  hips?: Turn;
  spine?: Turn;
  chest?: Turn;
  neck?: Turn;
  head?: Turn;
  jaw?: number;
  /** Hands. (`gl`, `gr`: 1, held to a place on the ground it stands on, `pl`/`pr`, and not carried along by its chest.) */
  l?: Reach;
  r?: Reach;
  /** (Krampus.) Where his right elbow's stuck out to, if it's what he's hitting with: out, up, ahead. */
  er?: Reach;
  gl?: number;
  gr?: number;
  pl?: Reach;
  pr?: Reach;
  hl?: Turn;
  hr?: Turn;
  /** Feet: a two-legged one's, or the fore feet of a four-legged one, and its hind. */
  fl?: Step;
  fr?: Step;
  bl?: Step;
  br?: Step;
  /** A tail, or a trunk, curled: at its root, along it; and swung to its left. */
  tail?: Turn;
  curl?: number;
  /** Its hackles up (0..1). */
  hackle?: number;
  /** How much of a walk or a run there is in it. */
  run?: number;
  /** (The snowman.) Its head off its neck. */
  off?: number;
  /** (Krampus.) His sack on his shoulder; and how far his coat stands out from him, of itself. */
  hold?: number;
  flare?: number;
  /** ...and his weight, off from over his feet: to his left, and forward (his own heights). */
  go?: [number, number];
}
export type Line = [number, Pose][];

/** One number's way through time: smooth, level where it turns back, and never past what was said. */
class Way {
  private t: number[] = [];
  private v: number[] = [];
  private m: number[] = [];
  say(t: number, v: number) {
    this.t.push(t);
    this.v.push(v);
  }
  settle() {
    const { t, v } = this;
    const d = v.slice(1).map((x, i) => (x - v[i]) / (t[i + 1] - t[i]));
    this.m = v.map((_, i) => {
      const [a, b] = [d[i - 1], d[i]];
      if (a === undefined || b === undefined || a * b <= 0) return 0;
      const [p, q] = [t[i] - t[i - 1], t[i + 1] - t[i]];
      return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
    });
  }
  at(now: number): number {
    const { t, v, m } = this;
    if (now <= t[0]) return v[0];
    const n = t.length - 1;
    if (now >= t[n]) return v[n];
    let i = 0;
    while (now >= t[i + 1]) i++;
    const w = t[i + 1] - t[i];
    const k = (now - t[i]) / w;
    const [k2, k3] = [k * k, k * k * k];
    return v[i] * (2 * k3 - 3 * k2 + 1) + w * m[i] * (k3 - 2 * k2 + k) + v[i + 1] * (3 * k2 - 2 * k3) + w * m[i + 1] * (k3 - k2);
  }
}

/** How far behind the rest these run (seconds): a head after its shoulders, a tail after that. */
const LATE: Partial<Record<keyof Pose, number>> = { head: 0.05, tail: 0.1, curl: 0.12, hl: 0.06, hr: 0.06, jaw: 0.02 };

/** (The wolf's all follow-through: each part of its back a little after the one behind it, and its tail well after.) */
export const LOOSE: typeof LATE = { spine: 0.02, chest: 0.04, neck: 0.07, head: 0.11, jaw: 0.08, tail: 0.1, curl: 0.18 };

/** (The yeti, Old Winter and the snowman hang on springs besides (snowkin.ts), which are late of themselves: they're told a
    little early, so that a blow still lands when it's due and what runs on after it is theirs.) */
export const SPRUNG: Partial<Record<SnowKind, typeof LATE>> = {
  snowman: { chest: -0.03, head: 0, hl: 0.08, hr: 0.08 },
  yeti: { spine: -0.04, chest: -0.04, head: -0.02, jaw: 0.04, hl: 0.08, hr: 0.08 },
  mammoth: { spine: -0.06, chest: -0.08, head: -0.06, tail: 0.1, curl: 0.2 },
  // (Hips, then back, then shoulders, then the fist: a blow comes up through him.)
  krampus: { hips: -0.06, spine: -0.055, chest: -0.055, head: -0.01, l: -0.035, r: -0.035, jaw: 0.02, hl: 0.07, hr: 0.07 },
};

/** A line of poses, to be asked for any one number of them at any time. */
export class Score {
  private ways = new Map<string, Way>();
  constructor(line: Line, private late = LATE) {
    for (const [t, pose] of line)
      for (const [name, v] of Object.entries(pose) as [string, number | number[]][])
        (Array.isArray(v) ? v : [v]).forEach((x, i) => {
          const id = Array.isArray(v) ? name + i : name;
          let way = this.ways.get(id);
          if (!way) this.ways.set(id, (way = new Way()));
          way.say(t, x);
        });
    for (const w of this.ways.values()) w.settle();
  }
  get(name: keyof Pose, t: number): number {
    return this.ways.get(name)?.at(t - (this.late[name] ?? 0)) ?? 0;
  }
  /** One of the three of a turn, a reach or a step. */
  of(name: keyof Pose, i: number, t: number): number {
    return this.ways.get(name + i)?.at(t - (this.late[name] ?? 0)) ?? 0;
  }
}

/** How tall each stands (metres), to the top of whatever's on it. */
export const TALL: Record<SnowKind, number> = { snowman: 5, snowwolf: 4.7, yeti: 8.4, mammoth: 17, krampus: 5 };
/** How far one goes in a whole round of its legs, in its own heights; and how much of that each foot's down for. */
export const STRIDE = { snowwolf: 2.1, mammoth: 0.62, yeti: 0.6, krampus: 0.62 };
export const DOWN = { snowwolf: 0.3, mammoth: 0.68, yeti: 0.62, krampus: 0.6 };

// ------------------------------------------------------------------------------------------------ one or two: the snowman

export const MAN = {
  swell: 0, // the snow heaps up behind them
  peek: 0.5, // a bucket, and what's under it
  duck: 0.95,
  pop: 1.2, // out it comes
  land: 1.8,
  jab: 2.45, // one mitten
  hook: 2.95, // the other
  clap: 3.5, // and both
  lift: 4.15, // it takes its head off
  bowl: 4.75, // and bowls it
  crack: 5.0,
  caught: 5.75, // and has it back
  crouch: 6.0,
  leap: 6.3,
  over: 6.95,
  flop: 7.3, // and sits on them
  up: 8.1,
  tip: 8.9, // its hat, to whoever built it
  gone: 9.6,
  end: 10.4,
};
const M = MAN;
export const MAN_LINE: Line = [
  [0, { y: -1.02, tall: 0, tip: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], l: [0.4, -0.7, 0.2], r: [0.4, -0.7, 0.2], off: 0 }],
  [M.peek - 0.12, { y: -1.02, head: [-0.1, 0, 0] }],
  [M.peek + 0.12, { y: -0.68, head: [-0.05, 0.45, 0] }],
  [M.peek + 0.28, { head: [-0.05, -0.5, 0] }],
  [M.duck, { y: -0.7, head: [0.1, 0, 0] }],
  [M.pop - 0.06, { y: -1.0, tall: -0.1, l: [0.35, -0.9, 0.2], r: [0.35, -0.9, 0.2] }],
  // Out, stretched, arms thrown wide; and down in a heap of its own weight.
  [M.pop + 0.1, { tall: 0.3 }],
  [M.pop + 0.3, { y: 0.5, tall: 0.12, l: [0.75, 0.62, 0.2], r: [0.75, 0.62, 0.2], head: [-0.25, 0, 0], tip: [-0.12, 0, 0.1] }],
  [M.land, { y: 0, tall: 0.1, tip: [0, 0, 0] }],
  [M.land + 0.08, { tall: -0.26, l: [0.95, -0.2, 0.2], r: [0.95, -0.2, 0.2], head: [0.3, 0, 0], chest: [0.12, 0, 0] }],
  [M.land + 0.26, { tall: 0.1, l: [0.85, 0.5, 0.25], r: [0.85, 0.5, 0.25], head: [-0.15, 0, 0.12], chest: [-0.12, 0, 0] }],
  [M.land + 0.4, { tall: -0.03 }],
  // A long pull back, and a short way there.
  [M.jab - 0.16, { r: [0.62, 0.1, -0.85], l: [0.5, -0.1, 0.75], chest: [-0.05, -0.75, 0.05], head: [0.05, 0.5, 0], tip: [-0.1, 0, 0], tall: 0.02 }],
  [M.jab, { r: [-0.35, 0.02, 1.05], l: [0.7, -0.4, -0.35], chest: [0.24, 0.7, 0], head: [0.05, -0.45, 0], tip: [0.2, 0, 0], tall: -0.08 }],
  [M.jab + 0.12, { r: [-0.55, 0.05, 0.9], chest: [0.2, 0.85, 0] }],
  [M.hook - 0.15, { l: [0.75, -0.35, -0.75], r: [0.4, -0.3, 0.6], chest: [0.02, 0.9, 0.12], head: [0.05, -0.55, 0], tip: [-0.08, 0, -0.08], tall: 0.03 }],
  [M.hook, { l: [-0.35, 0.3, 1.02], r: [0.75, -0.3, -0.4], chest: [0.15, -0.75, 0], head: [-0.05, 0.5, 0], tip: [0.18, 0, 0.06], tall: -0.05 }],
  [M.hook + 0.14, { l: [-0.5, 0.75, 0.65], chest: [0.02, -0.9, 0] }],
  [M.clap - 0.18, { l: [1.0, 0.12, -0.12], r: [1.0, 0.12, -0.12], chest: [-0.16, 0, 0], head: [0.05, 0, 0], tip: [-0.1, 0, 0], tall: 0.07 }],
  [M.clap, { l: [-0.12, -0.05, 1.02], r: [-0.12, -0.05, 1.02], chest: [0.25, 0, 0], tip: [0.18, 0, 0], tall: -0.08 }],
  [M.clap + 0.25, { l: [0.3, 0, 0.9], r: [0.3, 0, 0.9], head: [-0.1, 0, 0.2] }],
  // Its head, off.
  [M.lift - 0.12, { l: [-0.28, 0.9, 0.35], r: [-0.28, 0.9, 0.35], chest: [0, 0, 0], head: [0, 0, 0], tip: [0, 0, 0], tall: -0.04, off: 0 }],
  [M.lift + 0.03, { off: 1 }],
  [M.lift + 0.22, { r: [0.1, 0.95, 0.25], l: [0.7, 0.1, 0.5], tall: 0.06 }],
  [M.bowl - 0.14, { r: [0.35, -0.35, -0.95], l: [0.35, 0.3, 0.9], chest: [0.1, -0.65, 0], tip: [0.12, 0, 0.05], tall: -0.1 }],
  [M.bowl, { r: [0.05, -0.1, 1.05], l: [0.8, 0, -0.45], chest: [0.3, 0.5, 0], tip: [0.28, 0, 0], tall: 0.05 }],
  [M.bowl + 0.2, { r: [-0.1, 0.9, 0.65], chest: [0.1, 0.6, 0], tip: [0.1, 0, 0], tall: 0 }],
  // It feels about for where it was; and there it is.
  [M.bowl + 0.48, { r: [-0.1, 0.85, 0.3], l: [-0.1, 0.85, 0.3], chest: [-0.08, 0, 0], tip: [-0.06, 0, 0] }],
  [M.caught - 0.02, { off: 1, tall: 0.03 }],
  [M.caught, { off: 0, head: [0, 0.75, 0.2] }],
  [M.caught + 0.08, { tall: -0.13, l: [-0.2, 0.75, 0.4], r: [-0.2, 0.75, 0.4] }],
  [M.caught + 0.2, { head: [0, 0, 0], tall: 0 }],
  [M.leap - 0.08, { tall: -0.3, l: [0.6, -0.55, -0.6], r: [0.6, -0.55, -0.6], chest: [0.25, 0, 0], head: [-0.3, 0, 0], tip: [0.1, 0, 0], y: 0 }],
  [M.leap + 0.08, { tall: 0.28, l: [0.4, 0.95, 0.2], r: [0.4, 0.95, 0.2] }],
  [M.over - 0.15, { tall: 0, chest: [-0.25, 0, 0], tip: [0.35, 0, 0] }],
  [M.over + 0.12, { tip: [1.25, 0, 0], l: [1, 0.25, -0.1], r: [1, 0.25, -0.1], head: [-0.6, 0, 0] }],
  [M.flop, { tip: [1.45, 0, 0], tall: -0.1 }],
  [M.flop + 0.07, { tall: -0.42, l: [1.02, 0, 0.1], r: [1.02, 0, 0.1] }],
  [M.flop + 0.24, { tall: 0.02 }],
  [M.flop + 0.4, { tall: -0.12, tip: [1.45, 0, 0], head: [-0.5, 0, 0] }],
  [M.up - 0.15, { tip: [1.3, 0, 0], l: [0.6, -0.6, 0.6], r: [0.6, -0.6, 0.6], tall: -0.15 }],
  [M.up + 0.22, { tip: [-0.12, 0, 0], tall: 0.08, chest: [0, 0, 0], head: [0, 0, 0] }],
  [M.up + 0.36, { tip: [0, 0, 0], tall: -0.05, head: [0, 0.4, 0] }],
  [M.up + 0.5, { tall: 0, head: [0, -0.35, 0.1] }],
  // Its hat, to whoever built it.
  [M.tip - 0.22, { r: [0.15, 0.95, 0.35], l: [0.55, -0.55, 0.45], head: [0, 0, 0.1], chest: [0, 0, 0] }],
  [M.tip, { r: [0.1, 0.92, 0.5], head: [0.42, 0, 0.18], chest: [0.32, 0, 0.05], l: [0.15, -0.4, 0.8] }],
  [M.tip + 0.3, { head: [0.45, 0, 0.18], chest: [0.34, 0, 0.05] }],
  [M.gone - 0.05, { r: [0.4, -0.5, 0.5], head: [0, 0, 0], chest: [0.02, 0, 0], tall: 0 }],
  [M.end, { tall: -0.35, l: [0.6, -0.8, 0.2], r: [0.6, -0.8, 0.2], head: [0.2, 0, 0.1] }],
];

// ------------------------------------------------------------------------------------------------- three to five: the wolf

export const WOLF = {
  prowl: 0, // something goes round them, under the snow
  burst: 1.35, // and out, over their heads
  land: 2.05,
  turn: 2.5,
  howl: 2.95,
  drop: 4.05, // its head comes down
  run: 4.4,
  /** Three times through them, and what it leaves in the snow is a star of six. */
  pass: [4.62, 5.17, 5.72] as const,
  through: 0.42,
  skid: 6.14,
  crouch: 6.6,
  spring: 6.98,
  strike: 7.42, // where the three lines cross
  settle: 7.8,
  shake: 8.2, // the snow off its back
  look: 9.1, // at you, its head on one side
  bow: 9.62,
  leap: 9.9, // at you, and it's snow before it gets there
  gone: 10.1,
  over: 10.62,
  end: 11.35,
};
const W = WOLF;
export const WOLF_LINE: Line = [
  [0, { y: 0, tip: [0, 0, 0], tall: 0, run: 0, hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], jaw: 0, tail: [0, 0, 0], curl: 0, hackle: 0.3, fl: [0, 0, 0], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0] }],
  // Out of the snow at full stretch; folded in the air, its back up; and forefeet first to the ground.
  [W.burst, { tip: [-0.75, 0, 0], hips: [0.1, 0, 0], spine: [-0.2, 0, 0], chest: [-0.1, 0, 0], neck: [0.1, 0, 0], head: [0.25, 0, 0], jaw: 0.1, fl: [0, 0.16, -0.06], fr: [0, 0.1, 0], bl: [0, 0.02, -0.16], br: [0, 0, -0.2], tail: [-0.2, 0, 0], curl: -0.1 }],
  [W.burst + 0.2, { tip: [-0.4, 0, 0], hips: [-0.12, 0, 0], spine: [-0.32, 0, 0], chest: [-0.16, 0, 0], neck: [0.2, 0, 0], head: [0.1, 0, 0], fl: [0, 0.3, 0.3], fr: [0, 0.24, 0.38], bl: [0, 0.05, -0.32], br: [0, 0.02, -0.38], jaw: 0.3 }],
  [W.burst + 0.42, { tip: [-0.06, 0, 0], hips: [0.12, 0, 0], spine: [0.3, 0, 0], chest: [-0.08, 0, 0], neck: [-0.05, 0, 0], head: [-0.1, 0, 0], fl: [0, 0.06, 0.18], fr: [0, 0.03, 0.28], bl: [0, 0.16, -0.08], br: [0, 0.12, -0.16], tail: [0.35, 0, 0], curl: 0.15 }],
  [W.land - 0.05, { tip: [0.26, 0, 0], hips: [0.1, 0, 0], spine: [0.12, 0, 0], chest: [-0.05, 0, 0], neck: [-0.2, 0, 0], fl: [0, 0.01, 0.2], fr: [0, 0, 0.27], bl: [0, 0.18, 0.02], br: [0, 0.14, -0.08] }],
  [W.land + 0.12, { y: -0.13, tip: [0.05, 0, 0], hips: [0.12, 0, 0], spine: [0.3, 0, 0], chest: [-0.06, 0, 0], neck: [-0.1, 0, 0], head: [-0.15, 0, 0], fl: [0, 0, 0.08], fr: [0, 0, 0.15], bl: [0, 0.06, 0.24], br: [0, 0.02, 0.17], jaw: 0.08, tail: [0.5, 0, 0], curl: 0.2 }],
  // Round on its forefeet, its quarters swung out behind it and its back bent like a bow.
  [W.turn - 0.18, { y: -0.14, tip: [0, 0, -0.16], hips: [0.16, -0.34, 0], spine: [0.1, 0.26, 0], chest: [0.05, 0.26, 0], neck: [0, 0.3, 0], head: [-0.05, 0.2, 0], fl: [0.08, 0, 0.12], fr: [0.05, 0, 0.1], bl: [0.05, 0, 0.12], br: [0.1, 0, 0.1], tail: [0.2, -0.6, 0], curl: 0 }],
  [W.turn + 0.08, { y: -0.03, tip: [0, 0, 0.03], hips: [0, 0.06, 0], spine: [0, -0.04, 0], chest: [0, 0, 0], neck: [0.12, -0.06, 0], head: [0, 0, 0], fl: [0, 0, 0], fr: [0, 0.07, 0.05], bl: [0, 0, 0], br: [0, 0, -0.05], tail: [0.1, 0.5, 0] }],
  // A breath: down and back over its haunches, its nose to its chest. Then up it goes, from its hips to its nose.
  [W.howl - 0.18, { y: -0.1, tip: [0, 0, 0], hips: [0.04, 0, 0.03], spine: [0.16, 0.04, 0], chest: [0.06, 0, 0], neck: [0.42, 0.08, 0], head: [0.4, 0, 0], jaw: 0.02, fr: [0, 0, 0.12], fl: [0, 0, 0.02], br: [0, 0, -0.02], tail: [-0.3, -0.2, 0], curl: -0.15, hackle: 0.2 }],
  [W.howl + 0.06, { y: -0.02, hips: [-0.05, 0, 0], spine: [-0.04, 0, 0], chest: [-0.02, 0, 0], neck: [0.05, 0, 0], head: [0, 0, 0], jaw: 0.08 }],
  [W.howl + 0.32, { y: -0.03, tip: [-0.02, 0, 0], hips: [-0.05, 0, 0], spine: [-0.12, 0, 0], chest: [-0.24, 0, 0], neck: [-0.62, 0.04, 0.04], head: [-0.62, 0, 0.05], jaw: 0.28, tail: [0.42, 0.1, 0], curl: 0.2, hackle: 1 }],
  [W.howl + 0.56, { y: -0.045, hips: [-0.03, 0, 0.02], spine: [-0.1, 0.03, 0.02], chest: [-0.2, 0.06, 0.04], neck: [-0.5, 0.16, 0.1], head: [-0.54, 0.1, 0.12], jaw: 0.33, tail: [0.3, -0.2, 0] }],
  [W.howl + 0.82, { y: -0.03, hips: [-0.05, 0, -0.02], spine: [-0.12, -0.03, -0.02], chest: [-0.26, -0.06, -0.04], neck: [-0.62, -0.14, -0.1], head: [-0.62, -0.08, -0.12], jaw: 0.3, tail: [0.4, 0.15, 0] }],
  [W.drop - 0.08, { y: 0, tip: [0, 0, 0], hips: [-0.03, 0, 0], spine: [-0.1, 0, 0], chest: [-0.16, 0, 0], neck: [-0.44, -0.02, 0], head: [-0.4, 0, 0], jaw: 0.16, fl: [0, 0, 0.02], fr: [0, 0, 0.12], bl: [0, 0, 0], br: [0, 0, 0] }],
  // Its head comes down, and one paw rakes back the snow; and the other.
  [W.drop + 0.1, { y: -0.09, tip: [0.02, 0, 0], hips: [0.02, 0.05, 0], spine: [0.06, -0.05, 0], chest: [0.06, 0, 0.05], neck: [0.36, 0, 0], head: [0, 0, 0], jaw: 0.1, fr: [0, 0.12, 0.18], tail: [0.25, -0.3, 0], curl: 0.1, run: 0 }],
  [W.drop + 0.2, { fr: [0, 0, 0.02], fl: [0, 0, 0.04], hips: [0.02, -0.1, 0], spine: [0.08, 0.08, 0], chest: [0.06, 0, -0.05], tail: [0.2, 0.35, 0] }],
  [W.drop + 0.27, { fr: [0, 0, -0.08], fl: [0, 0.11, 0.18] }],
  [W.run - 0.04, { y: -0.14, tip: [-0.03, 0, 0], hips: [0.06, 0.06, 0], spine: [0.24, -0.04, 0], chest: [-0.06, 0, 0], neck: [0.22, 0, 0], head: [-0.24, 0, 0], jaw: 0.16, fl: [0, 0, 0.1], bl: [0, 0, 0.12], br: [0, 0, 0.18], tail: [0.05, -0.1, 0], run: 0 }],
  [W.run + 0.12, { y: -0.07, tip: [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0.26, 0, 0], head: [-0.2, 0, 0], jaw: 0.24, run: 1, fl: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0], fr: [0, 0, 0], tail: [0.62, 0, 0], curl: 0.12, hackle: 0.6 }],
  [W.skid - 0.04, { run: 1, y: -0.07, tip: [0, 0, 0], hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0] }],
  // Sliding, quarters down and round, forefeet dug in.
  [W.skid + 0.14, { run: 0, y: -0.13, tip: [-0.12, 0, 0.14], hips: [0.12, 0.3, 0], spine: [0.2, -0.2, 0], chest: [-0.1, -0.2, 0], fl: [0.03, 0, 0.2], fr: [0.03, 0, 0.26], bl: [0, 0, 0.2], br: [0.05, 0, 0.25], neck: [0.02, -0.3, 0], tail: [0.4, 0.8, 0], curl: 0.2 }],
  // Down on its belly; and its haunches go from side to side, for the spring.
  [W.crouch, { y: -0.17, tip: [0.03, 0, 0], hips: [0.0, 0.12, 0], spine: [0.08, -0.08, 0], chest: [0.0, 0, 0], fl: [0, 0, 0.08], fr: [0, 0, 0.14], bl: [0, 0, 0.02], br: [0, 0, 0.07], neck: [0.22, 0, 0], head: [-0.24, 0, 0], jaw: 0.08, tail: [0.1, -0.5, 0], curl: 0, hackle: 1 }],
  [W.crouch + 0.13, { hips: [0.0, -0.15, 0], spine: [0.1, 0.1, 0], tail: [0.1, 0.5, 0], bl: [0, 0.03, 0.06], br: [0, 0, 0.07] }],
  [W.crouch + 0.24, { hips: [0.02, 0.1, 0], spine: [0.14, -0.08, 0], tail: [0.15, -0.3, 0], bl: [0, 0, 0.12], br: [0, 0.03, 0.12] }],
  [W.spring - 0.06, { y: -0.17, tip: [-0.02, 0, 0], hips: [0.08, 0, 0], spine: [0.26, 0, 0], chest: [-0.04, 0, 0], neck: [0.1, 0, 0], jaw: 0.2, bl: [0, 0, 0.18], br: [0, 0, 0.22], fl: [0, 0, 0.08], fr: [0, 0, 0.12], tail: [0.1, 0, 0] }],
  [W.spring + 0.07, { y: -0.02, tip: [-0.42, 0, 0], hips: [-0.1, 0, 0], spine: [-0.32, 0, 0], chest: [-0.16, 0, 0], neck: [0.12, 0, 0], head: [0.1, 0, 0], fl: [0, 0.22, 0.14], fr: [0, 0.18, 0.22], bl: [0, 0.02, -0.28], br: [0, 0, -0.34], tail: [-0.1, 0, 0] }],
  // Forepaws up, and raked down through them as it goes over.
  [W.strike - 0.12, { tip: [-0.12, 0, 0], hips: [-0.05, 0, 0], spine: [-0.26, 0, 0], chest: [-0.2, 0, 0], fl: [0.02, 0.42, 0.36], fr: [0.02, 0.36, 0.42], jaw: 0.34, bl: [0, 0.08, -0.24], br: [0, 0.05, -0.3], neck: [0.05, 0, 0], head: [-0.05, 0, 0] }],
  [W.strike + 0.05, { tip: [0.16, 0, 0], hips: [0.12, 0, 0], spine: [0.32, 0, 0], chest: [0.04, 0, 0], fl: [0, 0.02, 0.14], fr: [0, 0, 0.1], neck: [0.2, 0, 0], head: [0.05, 0, 0], jaw: 0.06, bl: [0, 0.16, -0.06], br: [0, 0.12, -0.14], tail: [0.3, 0, 0], curl: 0.2 }],
  [W.settle - 0.1, { y: -0.14, tip: [0.03, 0, 0], hips: [0.1, 0.08, 0], spine: [0.24, -0.05, 0], chest: [-0.04, 0, 0], fl: [0, 0, 0.12], fr: [0, 0, 0.06], bl: [0, 0, 0.18], br: [0, 0.03, 0.1], neck: [-0.08, 0, 0], head: [-0.1, 0, 0], tail: [0.5, 0.2, 0] }],
  [W.settle + 0.14, { y: -0.03, tip: [0, 0, 0], hips: [0, 0.1, 0], spine: [0, -0.05, 0], neck: [0.02, 0, 0], fl: [0, 0.08, 0.06], fr: [0, 0, 0], bl: [0, 0, 0.04], br: [0, 0, 0], tail: [0.1, -0.3, 0], curl: 0, hackle: 0.5 }],
  // Braced, its head down; and shaken from its nose to the end of its tail.
  [W.shake - 0.02, { y: -0.09, hips: [0.03, 0, 0], spine: [0.06, 0, 0], chest: [0.08, 0, 0], neck: [0.34, 0, 0], head: [0.1, 0, 0], jaw: 0.05, fl: [0.03, 0, 0.05], fr: [0.03, 0, 0.02], bl: [0.03, 0, 0], br: [0.03, 0, -0.04], tail: [0, 0, 0], hackle: 1 }],
  [W.shake + 0.62, { y: -0.07, neck: [0.22, 0, 0], head: [0.05, 0, 0], chest: [0.05, 0, 0] }],
  // It looks at whoever called it, its head on one side, and its tail going.
  [W.look, { y: -0.01, hips: [0.02, 0.05, 0], spine: [0, 0, 0], chest: [-0.08, 0, 0], neck: [-0.24, 0, 0.08], head: [0.02, 0, 0.16], jaw: 0.02, fl: [0, 0.06, 0.05], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, -0.03], tail: [0.4, 0.45, 0], curl: 0.15, hackle: 0.1 }],
  [W.look + 0.18, { hips: [0.02, -0.05, 0], fl: [0, 0, 0.09], neck: [-0.2, 0, 0.14], head: [0.04, 0, 0.3], tail: [0.4, -0.5, 0] }],
  [W.look + 0.36, { hips: [0, 0.05, 0], tail: [0.45, 0.5, 0], neck: [-0.2, 0, 0.1], head: [0.02, 0, 0.24] }],
  // Down on its elbows to play.
  [W.bow + 0.06, { y: -0.1, tip: [0.17, 0, 0], hips: [0, -0.08, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], neck: [-0.14, 0, 0], head: [-0.2, 0, 0], jaw: 0.14, fl: [0.02, 0, 0.24], fr: [0.02, 0, 0.2], bl: [0, 0, 0], br: [0, 0, 0.02], tail: [0.7, -0.5, 0], curl: 0.2 }],
  [W.leap - 0.05, { chest: [-0.04, 0, 0], y: -0.16, tip: [-0.03, 0, 0], hips: [0.08, 0, 0], spine: [0.26, 0, 0], neck: [0.05, 0, 0], head: [-0.15, 0, 0], fl: [0, 0, 0.1], fr: [0, 0, 0.06], bl: [0, 0, 0.16], br: [0, 0, 0.2], tail: [0.3, 0.2, 0] }],
  [W.leap + 0.1, { y: 0, tip: [-0.06, 0, 0], hips: [-0.02, 0, 0], spine: [-0.16, 0, 0], chest: [-0.02, 0, 0], neck: [0.12, 0, 0], head: [0, 0, 0], jaw: 0.24, fl: [0, 0.24, 0.24], fr: [0, 0.2, 0.32], bl: [0, 0.02, -0.28], br: [0, 0, -0.34], tail: [0, 0, 0] }],
  [W.leap + 0.42, { tip: [0.18, 0, 0], hips: [0.1, 0, 0], spine: [0.1, 0, 0], neck: [0, 0, 0], fl: [0, 0.2, 0.3], fr: [0, 0.16, 0.36], bl: [0, 0.12, -0.2], br: [0, 0.08, -0.26], tail: [0.4, 0, 0] }],
  [W.over, { tip: [0.24, 0, 0] }],
];

// ---------------------------------------------------------------------------------------------------- six to nine: the yeti

export const YETI = {
  left: 0.35, // a hand, out of the snow
  right: 0.75, // and another
  haul: 1.0,
  stand: 2.1,
  beat: [2.45, 2.65, 2.85, 3.05] as const,
  roar: 3.25,
  stoop: 4.35,
  push: 4.65, // it rolls them up
  pushed: 5.95,
  lift: 6.1,
  held: 6.85, // over its head
  heave: 7.15,
  spring: 7.42,
  meet: 8.15, // both fists, up there
  crash: 8.5,
  land: 8.9,
  rise: 9.5,
  thump: 10.15,
  topple: 10.6,
  end: 11.6,
};
const Y = YETI;
export const YETI_LINE: Line = [
  [0, { y: -1.12, tip: [0, 0, 0], tall: 0, hips: [0, 0, 0], spine: [0, 0, 0], chest: [0.3, 0, 0], head: [0.3, 0, 0], jaw: 0, l: [0.35, 0.95, 0.1], r: [0.35, 0.95, 0.1], gl: 0, gr: 0, pl: [0.5, -0.4, 0.3], pr: [0.5, -0.4, 0.3], hl: [0, 0, 0], hr: [0, 0, 0], fl: [0, 0, 0], fr: [0, 0, 0], run: 0 }],
  // Each hand comes up straight, hangs, and slaps down flat.
  [Y.left - 0.12, { gl: 1, pl: [0.52, -0.3, 0.26] }],
  [Y.left, { pl: [0.54, 0.42, 0.24], hl: [-0.6, 0, 0], y: -1.12 }],
  [Y.left + 0.16, { pl: [0.56, 0.05, 0.36], hl: [-1.2, 0, 0] }],
  [Y.right - 0.12, { gr: 1, pr: [0.52, -0.3, 0.26] }],
  [Y.right, { pr: [0.54, 0.42, 0.24], hr: [-0.6, 0, 0] }],
  [Y.right + 0.16, { pr: [0.56, 0.05, 0.36], hr: [-1.2, 0, 0], y: -1.02 }],
  // It hauls itself up between them: head, shoulders, a heave, a knee.
  [Y.haul + 0.2, { y: -0.98, chest: [0.45, 0, 0], head: [0.4, 0, 0], fl: [0, 0.3, 0.05], fr: [0, 0.3, 0.05] }],
  [Y.haul + 0.55, { y: -0.42, chest: [0.7, 0.14, 0.06], spine: [0.4, 0, 0], head: [-0.35, 0, 0], jaw: 0.1 }],
  [Y.haul + 0.75, { y: -0.36, fl: [0, 0.14, 0.18], fr: [0, 0.02, -0.02] }],
  [Y.stand - 0.12, { y: -0.1, gl: 1, gr: 1, chest: [0.55, -0.05, 0], spine: [0.3, 0, 0], head: [-0.4, 0, 0], fl: [0.02, 0, 0.08], fr: [0.03, 0, -0.03], pl: [0.52, 0.12, 0.34], pr: [0.52, 0.12, 0.34], jaw: 0 }],
  [Y.stand + 0.18, { y: 0.02, gl: 0, gr: 0, chest: [-0.16, 0, 0], spine: [-0.1, 0, 0], head: [0.05, 0, 0], l: [0.85, -0.55, 0.25], r: [0.85, -0.55, 0.25], hl: [0, 0, 0], hr: [0, 0, 0] }],
  // On its chest, one and the other.
  [Y.beat[0] - 0.08, { l: [0.75, -0.1, 0.62], r: [0.75, -0.1, 0.62], chest: [-0.1, 0, 0] }],
  [Y.beat[0], { l: [-0.12, -0.1, 0.62], r: [0.85, 0.02, 0.6], chest: [-0.05, 0.16, 0], y: -0.01 }],
  [Y.beat[1], { l: [0.85, 0.02, 0.6], r: [-0.12, -0.1, 0.62], chest: [-0.08, -0.16, 0], y: 0.01 }],
  [Y.beat[2], { l: [-0.12, -0.1, 0.62], r: [0.85, 0.02, 0.6], chest: [-0.1, 0.16, 0], y: -0.01 }],
  [Y.beat[3], { l: [0.85, 0.02, 0.6], r: [-0.12, -0.1, 0.62], chest: [0, -0.1, 0], y: -0.03, head: [0.15, 0, 0] }],
  [Y.roar - 0.02, { l: [0.55, -0.6, 0.5], r: [0.55, -0.6, 0.5], chest: [0.3, 0, 0], spine: [0.12, 0, 0], y: -0.05, head: [0.25, 0, 0], jaw: 0 }],
  [Y.roar + 0.24, { l: [0.92, 0.1, -0.3], r: [0.92, 0.1, -0.3], chest: [-0.36, 0, 0], spine: [-0.12, 0, 0], head: [-0.4, 0, 0], jaw: 0.45, y: 0.02, hl: [0, 0, 0.4], hr: [0, 0, -0.4] }],
  [Y.roar + 0.55, { head: [-0.36, 0.14, 0], jaw: 0.5, chest: [-0.34, 0.06, 0] }],
  [Y.roar + 0.85, { l: [0.95, 0.05, -0.2], r: [0.95, 0.05, -0.2], head: [-0.36, -0.14, 0], jaw: 0.4, chest: [-0.3, -0.05, 0], spine: [-0.1, 0, 0] }],
  // Down, both arms into the snow; and it goes forward behind what it's rolling.
  [Y.stoop, { y: -0.12, chest: [0.6, 0, 0], spine: [0.35, 0, 0], head: [-0.35, 0, 0], jaw: 0.1, l: [0.28, -0.6, 0.72], r: [0.28, -0.6, 0.72], hl: [0, 0, 0], hr: [0, 0, 0], run: 0 }],
  [Y.push, { y: -0.09, chest: [0.48, 0, 0], spine: [0.32, 0, 0], head: [-0.42, 0, 0], l: [0.3, -0.25, 0.9], r: [0.3, -0.25, 0.9], hl: [-0.9, 0, 0], hr: [-0.9, 0, 0] }],
  [Y.push + 0.2, { run: 1, jaw: 0.25 }],
  [Y.pushed - 0.1, { run: 1, y: -0.07, l: [0.34, 0.05, 0.92], r: [0.34, 0.05, 0.92], chest: [0.3, 0, 0], spine: [0.24, 0, 0], head: [-0.3, 0, 0] }],
  // Under it; the weight comes on; and up, slowly, then all at once.
  [Y.lift + 0.1, { run: 0, y: -0.15, chest: [0.42, 0, 0], spine: [0.2, 0, 0], l: [0.42, -0.5, 0.78], r: [0.42, -0.5, 0.78], hl: [-0.4, 0, 0], hr: [-0.4, 0, 0], head: [-0.1, 0, 0], jaw: 0.05, fl: [0.03, 0, 0.05], fr: [0.03, 0, -0.03] }],
  [Y.lift + 0.38, { y: -0.12, chest: [0.12, 0, 0], l: [0.45, 0.1, 0.85], r: [0.45, 0.1, 0.85] }],
  [Y.held, { y: 0.01, chest: [-0.3, 0, 0], spine: [-0.16, 0, 0], l: [0.36, 0.95, 0.12], r: [0.36, 0.95, 0.12], hl: [-0.7, 0, 0], hr: [-0.7, 0, 0], head: [-0.25, 0, 0], jaw: 0.35 }],
  [Y.heave - 0.1, { y: -0.15, chest: [-0.12, 0, 0], l: [0.5, 0.62, 0.1], r: [0.5, 0.62, 0.1], head: [-0.4, 0, 0] }],
  [Y.heave + 0.03, { y: 0.03, chest: [-0.2, 0, 0], l: [0.25, 1.05, 0.1], r: [0.25, 1.05, 0.1], tall: 0.05 }],
  [Y.spring - 0.07, { y: -0.2, tall: -0.04, chest: [0.3, 0, 0], spine: [0.22, 0, 0], l: [0.6, -0.65, -0.55], r: [0.6, -0.65, -0.55], head: [-0.7, 0, 0], jaw: 0.1, hl: [0, 0, 0], hr: [0, 0, 0] }],
  [Y.spring + 0.1, { y: 0, tall: 0.08, chest: [-0.12, 0, 0], spine: [0, 0, 0], l: [0.45, 0.85, 0.3], r: [0.45, 0.85, 0.3], fl: [0, 0.0, -0.05], fr: [0, 0.02, -0.12] }],
  // Up there: fists back over its head, its whole body a bow; and down.
  [Y.meet - 0.2, { tall: 0, tip: [-0.35, 0, 0], chest: [-0.42, 0, 0], spine: [-0.3, 0, 0], l: [0.12, 0.92, -0.42], r: [0.12, 0.92, -0.42], fl: [0, 0.12, -0.14], fr: [0, 0.14, -0.18], head: [-0.05, 0, 0], jaw: 0.4 }],
  [Y.meet, { tip: [0.3, 0, 0], chest: [0.35, 0, 0], spine: [0.3, 0, 0], l: [-0.1, -0.1, 1.02], r: [-0.1, -0.1, 1.02], head: [0.1, 0, 0] }],
  [Y.meet + 0.14, { tip: [0.4, 0, 0], l: [0, -0.8, 0.6], r: [0, -0.8, 0.6], chest: [0.5, 0, 0], jaw: 0.2 }],
  [Y.land - 0.12, { tip: [0.15, 0, 0], fl: [0.03, 0.06, 0.04], fr: [0.03, 0.05, 0], l: [0.35, -0.85, 0.5], r: [0.35, -0.85, 0.5] }],
  [Y.land + 0.07, { tip: [0, 0, 0], y: -0.2, chest: [0.7, 0, 0], spine: [0.45, 0, 0], head: [-0.4, 0, 0], jaw: 0, fl: [0.04, 0, 0.05], fr: [0.05, 0, -0.04], gl: 0, gr: 0, l: [0.35, -0.85, 0.42], r: [0.35, -0.85, 0.42] }],
  [Y.rise, { y: -0.16, chest: [0.6, 0, 0], spine: [0.35, 0, 0], head: [-0.3, 0, 0] }],
  [Y.rise + 0.4, { y: 0, chest: [-0.06, 0, 0], spine: [0, 0, 0], head: [0.06, 0, 0], l: [0.75, -0.7, 0.2], r: [0.75, -0.7, 0.2], fl: [0, 0, 0.02], fr: [0, 0, 0] }],
  [Y.thump - 0.12, { r: [0.8, -0.05, 0.6] }],
  [Y.thump, { r: [-0.15, -0.08, 0.6], chest: [-0.12, 0.06, 0], head: [0.2, 0, 0], y: 0.01 }],
  [Y.topple, { r: [0.1, -0.2, 0.62], tip: [-0.04, 0, 0], head: [0.1, 0, 0] }],
  // And over on its back, arms out, like a tree.
  [Y.topple + 0.24, { tip: [-0.2, 0, 0], l: [0.95, 0, 0.2], r: [0.95, 0, 0.2] }],
  [Y.topple + 0.62, { tip: [-1.45, 0, 0], y: -0.18, l: [0.98, 0.3, 0.1], r: [0.98, 0.3, 0.1], head: [0.1, 0, 0], fl: [0, 0.03, 0.05], fr: [0, 0.03, 0.08] }],
  [Y.end, { y: -0.4 }],
];

// ----------------------------------------------------------------------------------------------------- ten and more: Old Winter

export const OLD = {
  stir: 0.15, // the hill moves
  heave: 1.3, // and is a back
  stand: 2.9,
  call: 3.5,
  walk: 4.9,
  /** Where its forefeet come down as it comes on: the script shakes the field by these. */
  steps: [5.1, 5.7, 6.3] as const,
  walked: 6.45,
  low: 6.9,
  toss: 7.3, // its tusks, under all of them
  rear: 7.8,
  high: 8.6,
  stomp: 9.05,
  still: 9.8,
  bow: 10.7, // to somebody very small
  touch: 11.2,
  gone: 11.8,
  end: 13,
};
const O = OLD;
export const OLD_LINE: Line = [
  [0, { y: -1.0, tip: [0, 0, 0], tall: 0, hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0.55, 0, 0], tail: [0.2, 0, 0], curl: 0.35, fl: [0, 0, 0], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0], run: 0 }],
  [O.stir, { y: -0.98 }],
  // Hindquarters first, as they do; then the shoulders; then the head.
  [O.heave, { y: -0.66, tip: [0.05, 0, 0.02], head: [0.55, 0, 0] }],
  [O.heave + 0.6, { y: -0.4, tip: [0.2, 0, -0.03], fl: [0, 0.14, 0.1], fr: [0, 0.12, 0.04], bl: [0, 0.1, 0], br: [0, 0.1, 0.02] }],
  [O.stand - 0.35, { y: -0.12, tip: [-0.07, 0, 0.02], fl: [0, 0, 0.02], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0], head: [0.4, 0, 0] }],
  [O.stand, { y: 0.015, tip: [0, 0, 0], head: [0.1, 0, 0], curl: 0.1, tail: [0, 0, 0] }],
  [O.stand + 0.2, { y: 0, head: [0.02, 0, 0] }],
  [O.call - 0.05, { y: -0.025, head: [0.24, 0, 0], tail: [0.15, 0, 0], curl: 0.45 }],
  [O.call + 0.4, { y: 0.01, head: [-0.42, 0, 0], chest: [-0.1, 0, 0], tail: [-0.75, 0, 0], curl: -0.42 }],
  [O.call + 0.75, { head: [-0.46, 0.1, 0.04], tail: [-0.85, 0.08, 0], curl: -0.5 }],
  [O.call + 1.05, { head: [-0.42, -0.08, -0.03], tail: [-0.8, -0.08, 0], curl: -0.42, chest: [-0.09, 0, 0] }],
  [O.walk, { head: [0.08, 0, 0], tail: [0, 0, 0], curl: 0.05, chest: [0, 0, 0], y: 0, run: 0.2 }],
  [O.walk + 0.3, { run: 1 }],
  [O.walked - 0.1, { run: 1, head: [0.05, 0, 0], tip: [0, 0, 0], fl: [0, 0, 0], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0] }],
  [O.walked + 0.15, { run: 0, y: -0.02 }],
  // Down, and to one side; under; and up and over, with all its shoulders in it.
  [O.low, { head: [0.5, 0.42, 0.18], chest: [0.12, 0.14, 0], y: -0.06, tip: [0.06, 0, 0], tail: [-0.3, 0.3, 0], curl: 0.3 }],
  [O.toss - 0.06, { head: [0.42, -0.1, 0], chest: [0.08, -0.05, 0] }],
  [O.toss + 0.12, { head: [-0.5, -0.32, -0.16], chest: [-0.16, -0.1, 0], y: 0.02, tip: [-0.05, 0, 0], tail: [-0.5, -0.3, 0], curl: -0.3 }],
  [O.rear, { head: [-0.2, 0, 0], chest: [0.02, 0, 0], y: -0.08, tip: [0.03, 0, 0], tail: [-0.1, 0, 0], curl: 0.1, bl: [0, 0, 0.02], br: [0, 0, 0.05] }],
  // Up on its hind legs.
  [O.rear + 0.5, { tip: [-0.5, 0, 0], y: 0.02, fl: [0.01, 0.12, 0.06], fr: [0.01, 0.08, 0.1], head: [0.1, 0, 0], tail: [-0.5, 0, 0], curl: -0.3 }],
  [O.high, { tip: [-0.78, 0, 0], y: 0.05, chest: [-0.08, 0, 0], fl: [0.01, 0.16, 0.1], fr: [0.01, 0.2, 0.05], head: [0.2, 0, 0], tail: [-0.8, 0, 0], curl: -0.45 }],
  [O.high + 0.15, { tip: [-0.8, 0, 0], y: 0.055 }],
  [O.stomp, { tip: [0.05, 0, 0], y: -0.03, chest: [0.1, 0, 0], fl: [0, 0, 0.03], fr: [0, 0, 0.03], head: [0.35, 0, 0], tail: [0.35, 0, 0], curl: 0.2 }],
  [O.stomp + 0.1, { tip: [0.09, 0, 0], y: -0.09, head: [0.45, 0, 0] }],
  [O.stomp + 0.55, { tip: [0, 0, 0], y: 0, chest: [0, 0, 0], head: [0.1, 0, 0], fl: [0, 0, 0], fr: [0, 0, 0], bl: [0, 0, 0], br: [0, 0, 0], tail: [0, 0, 0], curl: 0.1 }],
  [O.still, { head: [0.02, 0, 0] }],
  [O.bow, { head: [0.42, 0, 0], chest: [0.16, 0, 0], tip: [0.06, 0, 0], y: -0.05, tail: [-0.15, 0, 0], curl: -0.05 }],
  [O.touch, { tail: [-0.62, 0, 0], curl: 0.02 }],
  [O.touch + 0.4, { tail: [-0.58, 0, 0], curl: 0.05, head: [0.44, 0, 0] }],
  [O.end, { tail: [-0.4, 0, 0], head: [0.4, 0, 0], y: -0.06 }],
];

export const LINES: Record<SnowKind, Line> = { snowman: MAN_LINE, snowwolf: WOLF_LINE, yeti: YETI_LINE, mammoth: OLD_LINE, krampus: KRAMPUS_LINE };
/** How much of the northern lights is in one of them at `t`, spreading from its heart (0..1); and the last wave of light to go out
    from there: how far it's got (its own measure), and how strong it is still. (The wolf's is said by its scene.) */
export const shine = { spirit: 0, wave: 0, force: 0 };
const WAVES: Partial<Record<SnowKind, readonly (readonly [number, number])[]>> = {
  snowman: [[M.pop, 0.7], [M.jab, 0.9], [M.hook, 0.9], [M.clap, 1.2], [M.caught, 0.8], [M.flop, 1.4], [M.tip, 0.7]],
  yeti: [...Y.beat.map((b) => [b, 1] as const), [Y.roar + 0.08, 1.8], [Y.held, 0.8], [Y.meet, 1.6], [Y.land, 1.1], [Y.thump, 1.2]],
  mammoth: [[O.heave, 0.6], [O.call + 0.3, 1.5], ...O.steps.map((b) => [b, 1.1] as const), [O.toss, 1.4], [O.stomp, 1.9], [O.touch, 1.3]],
};
export function shineAt(kind: SnowKind, t: number): typeof shine {
  const up = (from: number, over: number) => {
    const k = Math.min(1, Math.max(0, (t - from) / over));
    return k * k * (3 - 2 * k);
  };
  shine.spirit = shine.wave = shine.force = 0;
  const waves = WAVES[kind];
  if (!waves) return shine;
  if (kind === 'snowman') shine.spirit = 0.22 * up(M.pop, 0.5) + 0.33 * up(M.jab, M.clap - M.jab);
  // (A quarter of it with every blow on its chest, and the rest of it out of its mouth.)
  if (kind === 'yeti') shine.spirit = Y.beat.reduce((sum, b) => sum + 0.105 * up(b, 0.12), 0) + 0.58 * up(Y.roar + 0.04, 0.4);
  if (kind === 'mammoth') shine.spirit = 0.16 * up(O.heave, O.stand - O.heave) + 0.84 * up(O.call + 0.3, 0.8);
  for (const [at, force] of waves) {
    if (t < at || t > at + 1.2) continue;
    shine.wave = (t - at) * 1.5;
    shine.force = force * Math.exp(-(t - at) * 3.4);
  }
  return shine;
}
/** The points of Old Winter's tusks, where they were last drawn (the world's measure): what they leave behind them hangs there. */
export const TUSKS = { seen: false, l: { x: 0, y: 0, z: 0 }, r: { x: 0, y: 0, z: 0 } };

/** How long each has, from when the snow stirs. */
export const LONG: Record<SnowKind, number> = { snowman: M.end, snowwolf: W.end, yeti: Y.end, mammoth: O.end, krampus: KRAMPUS.end };
