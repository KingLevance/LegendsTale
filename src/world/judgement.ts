/* How the judge of Scales of Truth moves: a score for each part of it, in seconds, and what follows on behind by its own
   weight. (props17.ts puts it on the model; spells8.ts is the scenes.)

   All of it's in the judge's own measure: 1.9 tall, its feet at 0, facing +z, its sword hand on the -x side. The hands are
   where they'd be if its body were still (they're carried by its shoulders); the blade's way is by the body, not the hand. */

/** Through each row (a time, then what it is then), smoothly: never past a row's value unless a row says so, and still for a
 *  moment wherever it turns back. */
export function curve(rows: number[][]): (t: number) => number[] {
  const n = rows.length;
  const w = rows[0].length - 1;
  const slope = rows.map(() => new Array<number>(w).fill(0));
  for (let j = 1; j <= w; j++) {
    const d = rows.slice(1).map((r, i) => (r[j] - rows[i][j]) / (r[0] - rows[i][0]));
    for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) {
      const [h0, h1] = [rows[i][0] - rows[i - 1][0], rows[i + 1][0] - rows[i][0]];
      const [a, b] = [2 * h1 + h0, h1 + 2 * h0];
      slope[i][j - 1] = (a + b) / (a / d[i - 1] + b / d[i]);
    }
  }
  return (t) => {
    if (t <= rows[0][0]) return rows[0].slice(1);
    if (t >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0;
    while (t >= rows[i + 1][0]) i++;
    const h = rows[i + 1][0] - rows[i][0];
    const k = (t - rows[i][0]) / h;
    const [k2, k3] = [k * k, k * k * k];
    return slope[i].map((m, j) => (2 * k3 - 3 * k2 + 1) * rows[i][j + 1] + (k3 - 2 * k2 + k) * h * m + (3 * k2 - 2 * k3) * rows[i + 1][j + 1] + (k3 - k2) * h * slope[i + 1][j]);
  };
}

/** How it comes: when the sky opens, it falls, lands, throws its wings open, lets the scales fall from its hand, they come up
 *  short on their chains, its eyes light, and it's seen from behind you. */
export const RISE = { open: 0.35, dive: 0.9, land: 1.5, burst: 2.4, drop: 3.1, taut: 3.36, eyes: 3.85, wide: 4.2, end: 5.2 };
/** How it finds: the beam goes over; the light leaves the pan, and is a sword; its eyes; from behind you, its wings go out; up
 *  in the clouds, and the sword as long as it'll be; swung out wide, everything holding its breath; it falls; the land's cut;
 *  and the cut opens. */
export const V = { tip: 0.95, draw: 1.4, drawn: 2.4, look: 2.6, wide: 3.05, aloft: 4.2, coil: 4.85, fall: 5.2, hit: 5.52, open: 5.95, gone: 7.6 };

export interface Held {
  /** Its hands: the sword's, and the scales'; and the way the blade points (`sent`: how far it's gone over to its mark). */
  s: number[];
  h: number[];
  blade: number[];
  sent: number;
  /** Its back: bent forward, turned (its sword side forward), and over to its sword side. */
  back: number[];
  /** Its weight, over on one hip or the other: its waist goes that way, and its shoulders come back over it. */
  hip: number;
  /** All of it from the hips: pitched forward, over to its sword side, and turned. */
  lean: number[];
  /** Its head: nodded, turned (to its scales' side), and on one side. */
  head: number[];
  /** Its wings: how high they're raised, and how far they're folded round before it (less than 0: swept back). */
  wing: number[];
  /** How much of the scales has come out of its hand. */
  hung: number;
}
const AT_REST = { s: [-0.4, 1.04, 0.255], h: [0.487, 1.455, 0.3] };

type Score = Record<'s' | 'h' | 'blade' | 'sent' | 'back' | 'lean' | 'head' | 'wing' | 'hung', (t: number) => number[]>;
const COMES: Score = {
  s: curve([[0, -0.13, 1.2, 0.28], [2.15, -0.13, 1.2, 0.28], [2.36, -0.1, 1.15, 0.27], [2.66, -0.58, 1.42, 0.1], [3.05, -0.54, 1.3, 0.18], [3.9, ...AT_REST.s]]),
  h: curve([[0, 0.12, 1.26, 0.28], [2.15, 0.12, 1.26, 0.28], [2.36, 0.09, 1.21, 0.27], [2.66, 0.6, 1.44, 0.1], [3, 0.55, 1.64, 0.22], [3.2, 0.5, 1.6, 0.3], [3.44, 0.487, 1.4, 0.3], [3.68, 0.487, 1.475, 0.3], [3.95, ...AT_REST.h]]),
  blade: curve([[0, 0, -1, 0.2], [1, 0, -1, 0.2]]),
  sent: curve([[0, 0], [1, 0]]),
  back: curve([[0, 0.24, 0, 0], [2.15, 0.3, 0, 0], [2.36, 0.46, 0, 0], [2.68, -0.3, 0, 0], [3.02, -0.06, 0, 0], [3.22, -0.06, -0.2, 0.05], [3.5, 0.07, 0.05, -0.03], [4.05, 0, 0, 0]]),
  lean: curve([[0, 0, 0, 0], [1.5, 0, 0, 0], [1.66, 0.1, 0, 0], [2.1, 0, 0, 0], [2.36, 0.08, 0, 0], [2.68, -0.14, 0, 0], [3.3, 0, 0, 0]]),
  head: curve([[0, 0.5, 0, 0], [2.36, 0.62, 0, 0], [2.7, -0.34, 0, 0], [3.1, 0, 0.25, 0], [3.44, 0.1, 0.35, 0], [3.8, 0.06, 0, 0], [5.2, 0.16, 0, 0]]),
  wing: curve([[0, 0.05, 1], [1.45, 0.05, 1], [1.62, -0.05, 1.14], [2.1, 0, 1], [2.38, -0.16, 1.16], [2.62, 1.22, -0.3], [2.9, 0.92, 0], [3.4, 1, -0.04], [4.2, 0.72, 0], [5.2, 0.14, 0]]),
  hung: curve([[0, 0], [3.1, 0], [3.34, 1.07], [3.42, 0.95], [3.52, 1.03], [3.64, 1]]),
};
const FINDS: Score = {
  s: curve([
    [0, ...AT_REST.s], [1.1, ...AT_REST.s], [1.55, -0.56, 1.06, 0.2], [1.95, -0.59, 1.22, 0.24], [2.4, -0.3, 1.25, 0.43], [3.05, -0.29, 1.27, 0.43], [3.36, -0.32, 1.12, 0.42], [4.08, -0.36, 1.82, 0.17], [4.25, -0.36, 1.82, 0.16],
    [4.55, -0.52, 1.7, 0.24], [4.85, -0.55, 1.58, 0.27], [5.2, -0.56, 1.55, 0.27], [5.3, -0.46, 1.75, 0.24], [5.4, -0.36, 1.68, 0.38], [5.52, -0.24, 1.18, 0.46], [5.75, -0.21, 1.08, 0.45], [5.95, -0.21, 1.08, 0.45], [6.6, -0.44, 1.12, 0.34], [7.6, ...AT_REST.s],
  ]),
  h: curve([[0, ...AT_REST.h], [0.88, 0.487, 1.475, 0.3], [1.05, 0.487, 1.41, 0.3], [1.35, ...AT_REST.h], [3.02, ...AT_REST.h], [3.35, 0.5, 1.52, 0.35], [4.1, 0.63, 1.36, 0.16], [4.85, 0.64, 1.36, -0.02], [5.2, 0.64, 1.37, -0.04], [5.36, 0.58, 1.4, 0.18], [5.5, 0.43, 1.43, 0.45], [5.95, 0.41, 1.42, 0.46], [6.7, ...AT_REST.h]]),
  // Up from low at its side to before its face; to the sky; out wide to its sword side; and over the top, and down.
  blade: curve([[0, -0.6, -0.7, 0.4], [1.5, -0.75, -0.55, 0.42], [1.95, -0.88, 0.25, 0.42], [2.4, -0.05, 1, 0.08], [3.36, -0.12, 1, 0.12], [4.2, -0.08, 1, 0.06], [4.5, -0.5, 0.86, 0.12], [4.85, -0.94, 0.3, 0.2], [5.2, -0.97, 0.2, 0.16], [5.28, -0.8, 0.58, 0.24], [5.36, -0.42, 0.88, 0.42], [5.44, -0.12, 0.5, 0.86], [5.52, 0, -0.4, 0.9]]),
  sent: curve([[0, 0], [5.34, 0], [5.52, 1]]),
  back: curve([[0, 0, 0, 0], [0.95, 0, 0, 0], [1.1, 0.07, 0, 0], [1.5, 0, -0.12, 0], [1.95, -0.06, -0.36, 0.08], [2.4, 0.03, 0.14, 0], [3.02, 0.1, 0.1, 0], [3.3, -0.18, 0, 0], [4.1, -0.2, -0.1, 0], [4.85, -0.14, -0.62, 0.18], [5.2, -0.18, -0.72, 0.22], [5.4, 0.1, 0.05, 0.05], [5.55, 0.42, 0.46, -0.1], [5.8, 0.48, 0.54, -0.12], [6.6, 0.08, 0.04, 0], [7.6, 0, 0, 0]]),
  lean: curve([[0, 0, 0, 0], [3, 0, 0, 0], [3.3, -0.08, 0, 0], [4.1, -0.14, 0, 0], [4.85, -0.1, 0.13, -0.16], [5.2, -0.14, 0.17, -0.22], [5.5, 0.3, -0.06, 0.12], [5.8, 0.4, -0.08, 0.14], [6.7, 0.02, 0, 0], [7.6, 0, 0, 0]]),
  head: curve([[0, 0.16, 0.3, 0], [0.95, 0.16, 0.34, 0], [1.4, 0.12, 0.3, 0], [1.95, 0.02, -0.3, 0], [2.4, 0.04, 0, 0], [3.05, 0.12, 0, 0], [3.35, -0.34, 0, 0], [4.2, -0.26, 0, 0], [4.85, 0.2, 0.1, 0], [5.2, 0.26, 0.12, 0], [5.55, 0.3, 0, 0], [6.8, 0.2, 0, 0], [7.6, 0.16, 0, 0]]),
  wing: curve([[0, 0.14, 0], [0.95, 0.14, 0], [1.1, 0.24, 0], [2.4, 0.18, 0], [2.95, 0.02, 0.2], [3.3, 1.22, -0.25], [3.55, 0.95, -0.05], [3.8, 0.2, 0], [4.05, 0.95, -0.1], [4.26, 0.35, 0.1], [4.6, 0.8, -0.25], [4.85, 0.95, -0.45], [5.2, 1.02, -0.55], [5.52, 0.4, 0.1], [5.78, 0.08, 0.36], [5.95, 0.14, 0.3], [6.25, 0.95, -0.15], [6.8, 0.5, 0], [7.6, 0.14, 0]]),
  hung: curve([[0, 1], [1, 1]]),
};

const one = (s: Score, t: number, lag: number): Held => ({ s: s.s(t), h: s.h(t), blade: s.blade(t), sent: s.sent(t)[0], back: s.back(t), hip: 0, lean: s.lean(t), head: s.head(t), wing: s.wing(Math.max(0, t - lag)), hung: s.hung(t)[0] });
/** How it holds itself: `what` 0 weighing you, 1 as it comes, 2 as it finds; `t` seconds into that. `tilt`: which way the beam
 *  leans. `lag`: for the ends of its wings, which come after the rest. */
export function holds(what: number, t: number, tilt = 0, lag = 0): Held {
  if (what === 1) return one(COMES, t, lag);
  if (what === 2) return one(FINDS, t, lag);
  // Weighing: it hangs there on slow beats of its wings, its hand out to you and drawn in again, bent to whichever pan has more.
  const e = Math.min(1, t / 1.5);
  const beat = t * BEAT;
  const slow = Math.sin(t * 0.55) * e;
  const hip = Math.sin(t * 0.83 + 0.4) * e;
  // (Every so often it looks over at its scales, thinks about it, and looks back to you.)
  const look = Math.sin(t * 0.72 - 1.2);
  const glance = e * Math.min(1, Math.max(0, (look - 0.1) / 0.5)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (look - 0.1) / 0.5)));
  return {
    s: [AT_REST.s[0] - 0.04 * slow, AT_REST.s[1] + 0.05 * e * Math.sin(t * 0.8 - 0.6), AT_REST.s[2] + 0.04 * slow],
    h: [AT_REST.h[0], AT_REST.h[1] + 0.03 * e * Math.sin(beat - 1.1), AT_REST.h[2]],
    blade: [0, -1, 0.2],
    sent: 0,
    back: [0.04 * e + 0.12 * e * Math.sin(beat + 0.7) + 0.06 * glance, 0.28 * slow - 0.1 * tilt - 0.18 * glance, -0.09 * tilt + 0.05 * Math.sin(t * 0.61 + 2) * e],
    hip: 0.17 * hip,
    lean: [0.05 * e * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.47) * e, 0],
    head: [0.16 + 0.07 * Math.sin(beat - 0.5) * e + 0.14 * glance, 0.2 * tilt - 0.2 * slow + 0.62 * glance, 0.17 * Math.sin(t * 0.83 - 0.5) * e - 0.1 * glance],
    wing: [0.14 + e * (0.17 + 0.2 * Math.sin((t - lag * 2.4) * BEAT)), 0.1 * e * Math.sin((t - lag * 2.4) * BEAT - 1.3)],
    hung: 1,
  };
}
/** How fast its wings beat as it hangs there. */
export const BEAT = 2;

/** Something that follows on by its own weight: where it is, and how fast it's going. */
export interface Loose {
  at: number;
  v: number;
}
export const loose = (): Loose => ({ at: 0, v: 0 });
/** On by `dt`, toward `to`: `quick` how fast it comes, `damp` how soon it settles (1: without swinging past). */
export function follow(l: Loose, to: number, dt: number, quick: number, damp = 0.5): number {
  const n = Math.max(1, Math.ceil(dt * 90));
  for (let i = 0; i < n; i++) {
    l.v += (quick * quick * (to - l.at) - 2 * damp * quick * l.v) * (dt / n);
    l.at += (l.v * dt) / n;
  }
  return l.at;
}
