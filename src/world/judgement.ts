/* How the judge of Scales of Truth moves: a score for each part of it, in seconds, and what follows on behind by its own
   weight. (props17.ts puts it on the figure; spells8.ts is the scenes.)

   It has no beam to its scales: it's the beam itself. A pan hangs from each of its hands, and what's put in them drags on it,
   so whichever is the heavier has the whole of it leaning over that way. What you've done hangs from the hand on its +x side
   (the right of the picture, as it faces you), and what's been done to you from the other.

   All of it's in the judge's own measure: 1.9 from where its feet would be (0) to the top of its head, facing +z. The hands are
   where they'd be if its body were still (they're carried by its shoulders); the blade's way is by the body, not the hand. */

/** Through each row (a time, then what it is then), smoothly: never past a row's value unless a row says so, and still for a
 *  moment wherever it turns back. Put into `out`. */
export function curve(rows: number[][]): (t: number, out: number[]) => void {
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
  return (t, out) => {
    const end = t <= rows[0][0] ? rows[0] : t >= rows[n - 1][0] ? rows[n - 1] : null;
    if (end) {
      for (let j = 0; j < w; j++) out[j] = end[j + 1];
      return;
    }
    let i = 0;
    while (t >= rows[i + 1][0]) i++;
    const h = rows[i + 1][0] - rows[i][0];
    const k = (t - rows[i][0]) / h;
    const k2 = k * k;
    const k3 = k2 * k;
    for (let j = 0; j < w; j++) out[j] = (2 * k3 - 3 * k2 + 1) * rows[i][j + 1] + (k3 - 2 * k2 + k) * h * slope[i][j] + (3 * k2 - 2 * k3) * rows[i + 1][j + 1] + (k3 - k2) * h * slope[i + 1][j];
  };
}

/** How it comes: the sky opens; it falls, shut up in its own wings; stops, a hand's breadth off the ground; it opens; it lets
 *  the pans fall from its hands, and they come up short on their chains; the hours light round its head; and it's seen from
 *  behind you. */
export const RISE = { open: 0.35, dive: 0.8, land: 1.45, burst: 2.2, drop: 3.1, taut: 3.36, hours: 3.55, wide: 4.2, end: 5.2 };
/** How it finds for you: the pan goes down, and the other's broken; the light's drawn up out of it, and is a sword; a salute with
 *  it; off, low, through the lot of them; and there it is behind you, over your shoulder; its sword goes up; and falls; the
 *  land's cut, and the cut opens. */
export const FOR = { tip: 0.85, draw: 1.2, drawn: 2.05, salute: 2.2, fly: 2.75, sweep: 3.42, past: 3.75, over: 3.95, aloft: 4.75, fall: 5.2, hit: 5.5, open: 5.9, bow: 6.7, gone: 7.6, end: 8.8 };
/** And how it finds against you: the other pan goes down; everything goes out, and it isn't there; you're alone in the dark;
 *  then it's behind you, and its wings come round you; its face comes down to yours; the sword's raised, point down; it falls;
 *  and it's gone. */
export const AGAINST = { tip: 0.85, dim: 1.35, out: 1.9, alone: 2.05, there: 2.75, face: 3.35, raise: 4.25, aloft: 4.95, fall: 5.35, hit: 5.5, open: 5.62, leave: 6.5, gone: 7.1, end: 8 };

export interface Held {
  /** Its hands: the one on its +x side, and the other; and the way the blade points (`sent`: how far it's gone over to its mark). */
  h: number[];
  s: number[];
  blade: number[];
  sent: number[];
  /** Its back, about each of its axes: bent forward, turned to its +x side, and over to its -x side. */
  back: number[];
  /** All of it, from the middle, the same way. */
  lean: number[];
  /** Its head, the same. */
  head: number[];
  /** Its wings: how high they're raised (-1 to 1), how far they're open (0 to 1), and how far they've come round before it. */
  wing: number[];
  /** How much of the chain of each pan's out of its hand: the +x one's, and the other's. */
  hung: number[];
  /** How far what it's wearing streams out behind it (0: hangs straight). */
  stream: number[];
}
export const held = (): Held => ({ h: [0, 0, 0], s: [0, 0, 0], blade: [0, 1, 0], sent: [0], back: [0, 0, 0], lean: [0, 0, 0], head: [0, 0, 0], wing: [0, 0, 0], hung: [0, 0], stream: [0] });
type Part = keyof Held;
const PARTS: Part[] = ['h', 's', 'blade', 'sent', 'back', 'lean', 'head', 'wing', 'hung', 'stream'];

/** With a pan in each hand, and nothing in either. */
const OUT = 0.655;
const HIGH = 1.5;
const FORE = 0.2;
const [H0, S0] = [[OUT, HIGH, FORE], [-OUT, HIGH, FORE]];
/** (An arm as it hangs with nothing to do.) */
const [HL, SL] = [[0.36, 1.0, 0.2], [-0.36, 1.0, 0.2]];

type Score = Record<Part, (t: number, out: number[]) => void>;
const R = RISE;
const COMES: Score = {
  // Its arms are crossed on its breast; go up over its head and out as it opens; and its hands let go.
  h: curve([[0, -0.07, 1.33, 0.33], [R.burst - 0.05, -0.07, 1.33, 0.33], [R.burst + 0.14, 0.12, 1.2, 0.36], [R.burst + 0.48, 0.42, 1.88, 0.12], [R.burst + 0.75, 0.62, 1.66, 0.08], [R.drop, 0.64, 1.56, 0.18], [R.drop + 0.16, 0.64, 1.63, 0.2], [R.taut + 0.1, 0.655, 1.33, 0.2], [R.taut + 0.36, 0.655, 1.55, 0.2], [R.taut + 0.7, ...H0]]),
  s: curve([[0, 0.07, 1.27, 0.35], [R.burst - 0.05, 0.07, 1.27, 0.35], [R.burst + 0.14, -0.12, 1.16, 0.37], [R.burst + 0.52, -0.42, 1.88, 0.12], [R.burst + 0.8, -0.62, 1.64, 0.08], [R.drop, -0.64, 1.56, 0.18], [R.drop + 0.18, -0.64, 1.63, 0.2], [R.taut + 0.13, -0.655, 1.35, 0.2], [R.taut + 0.4, -0.655, 1.54, 0.2], [R.taut + 0.75, ...S0]]),
  blade: curve([[0, 0, 1, 0], [1, 0, 1, 0]]),
  sent: curve([[0, 0], [1, 0]]),
  back: curve([[0, 0.5, 0, 0], [R.land, 0.5, 0, 0], [R.land + 0.14, 0.72, 0, 0], [R.burst - 0.1, 0.45, 0.1, 0], [R.burst + 0.1, 0.6, 0, 0], [R.burst + 0.48, -0.24, 0, 0], [R.burst + 0.85, -0.06, 0, 0], [R.drop, -0.04, -0.12, 0.05], [R.taut + 0.12, 0.2, 0, 0], [R.taut + 0.5, -0.05, 0, 0], [R.end, 0.02, 0, 0]]),
  lean: curve([[0, 0, 0, 0], [R.land, 0, 0, 0], [R.land + 0.16, 0.16, 0, 0], [R.burst - 0.05, 0.05, 0.5, 0], [R.burst + 0.12, 0.14, 0.35, 0], [R.burst + 0.5, -0.06, 0, 0], [R.drop, 0.02, -0.12, 0.06], [R.taut + 0.4, 0.03, 0.05, -0.03], [R.end, 0, 0, 0]]),
  head: curve([[0, 0.7, 0, 0], [R.burst + 0.1, 0.75, 0, 0], [R.burst + 0.5, -0.2, 0, 0], [R.drop - 0.15, 0.1, 0.35, -0.1], [R.taut + 0.05, 0.25, 0.3, -0.1], [R.hours + 0.1, 0.42, -0.1, 0], [R.wide - 0.1, -0.02, 0, 0], [R.end, 0.12, 0, 0]]),
  wing: curve([[0, 0.1, 0, 1], [R.land - 0.02, 0.1, 0, 1], [R.land + 0.15, -0.2, 0.05, 1.05], [R.burst - 0.12, 0, 0, 1], [R.burst + 0.08, -0.25, 0.1, 1.12], [R.burst + 0.42, 0.8, 1, 0.05], [R.burst + 0.75, 0.4, 1, 0.05], [R.taut, 0.75, 0.95, -0.05], [R.taut + 0.3, 0.3, 0.9, 0.08], [R.wide, 0.85, 1, -0.05], [R.wide + 0.5, 0.35, 0.85, 0.05], [R.end, 0.3, 0.62, 0.03]]),
  hung: curve([[0, 0, 0], [R.drop, 0, 0], [R.drop + 0.04, 0.02, 0], [R.taut, 1.06, 0.9], [R.taut + 0.05, 1, 1.06], [R.taut + 0.14, 1, 1]]),
  stream: curve([[0, 0], [R.burst, 0], [R.burst + 0.5, 0.75], [R.end, 0.5]]),
};
const F = FOR;
const FINDS: Score = {
  // What you've done goes down; its fist shuts on the light in it, and brings it up over its head, a sword. A salute; flung
  // out wide to that side, and through them all; then over its head again, both arms, and down.
  h: curve([[0, ...H0], [F.tip - 0.12, OUT, 1.57, FORE], [F.tip + 0.06, OUT, 1.13, 0.22], [F.tip + 0.24, OUT, 1.24, 0.22], [F.draw, OUT, 1.18, 0.24], [F.draw + 0.35, 0.6, 1.25, 0.34], [F.draw + 0.62, 0.52, 1.66, 0.3], [F.drawn, 0.3, 1.93, 0.16], [F.salute + 0.22, 0.19, 1.36, 0.46], [F.fly, 0.19, 1.36, 0.46], [F.fly + 0.3, 0.62, 1.42, 0.04], [F.sweep - 0.12, 0.66, 1.4, 0], [F.sweep + 0.04, 0.42, 1.34, 0.52], [F.sweep + 0.18, -0.06, 1.34, 0.54], [F.past, -0.16, 1.4, 0.42], [F.over + 0.2, 0.42, 1.55, 0.3], [F.aloft, 0.24, 1.96, 0.1], [F.fall, 0.23, 1.99, 0.02], [F.fall + 0.12, 0.2, 1.93, 0.26], [F.hit, 0.1, 1.25, 0.56], [F.open, 0.1, 1.2, 0.54], [F.bow, 0.3, 1.08, 0.34], [F.gone, 0.1, 1.3, 0.34]]),
  s: curve([[0, ...S0], [F.tip - 0.12, -OUT, 1.45, FORE], [F.tip + 0.08, -0.56, 1.86, 0.14], [F.draw, -0.6, 1.78, 0.14], [F.drawn, -0.5, 1.2, 0.12], [F.fly, ...SL], [F.fly + 0.3, -0.5, 1.3, -0.12], [F.sweep + 0.1, -0.62, 1.5, -0.08], [F.over, ...SL], [F.over + 0.45, -0.34, 1.52, 0.5], [F.fall, -0.33, 1.54, 0.52], [F.hit, -0.6, 1.38, 0], [F.open, -0.62, 1.42, -0.02], [F.bow, -0.44, 1.15, 0.24], [F.gone, -0.06, 1.24, 0.36]]),
  blade: curve([[0, 0.7, -0.6, 0.4], [F.draw + 0.3, 0.7, -0.55, 0.45], [F.draw + 0.62, 0.8, 0.45, 0.4], [F.drawn, 0.12, 1, 0.1], [F.salute + 0.22, 0, 1, 0.12], [F.fly, 0, 1, 0.12], [F.fly + 0.3, 0.92, 0.3, 0.1], [F.sweep - 0.12, 1, 0.02, 0.06], [F.sweep + 0.03, 0.55, -0.12, 0.8], [F.sweep + 0.16, -0.55, -0.1, 0.8], [F.past, -0.8, 0.1, 0.6], [F.over, -0.2, 0.6, 0.75], [F.over + 0.3, 0.3, 1, 0.3], [F.aloft, 0.12, 1, 0.02], [F.fall, 0.12, 1, 0], [F.fall + 0.12, 0.05, 0.95, 0.3], [F.fall + 0.22, 0, 0.5, 0.86], [F.hit, 0, -0.4, 0.9]]),
  sent: curve([[0, 0], [F.fall + 0.14, 0], [F.hit, 1]]),
  back: curve([[0, 0, 0, 0], [F.tip - 0.1, -0.05, 0, 0.04], [F.tip + 0.08, 0.24, 0.12, -0.24], [F.draw, 0.16, 0.12, -0.2], [F.draw + 0.35, 0.2, 0.3, -0.12], [F.drawn, -0.28, -0.1, 0.05], [F.salute + 0.25, 0.1, 0, 0], [F.fly, 0.12, 0, 0], [F.fly + 0.35, -0.2, 0.62, 0], [F.sweep - 0.12, -0.16, 0.72, 0], [F.sweep + 0.12, 0.18, -0.55, 0], [F.past, 0.1, -0.7, 0], [F.over + 0.3, 0, 0.05, 0], [F.aloft, -0.16, 0.1, 0.05], [F.fall, -0.24, 0.12, 0.06], [F.fall + 0.14, -0.1, 0, 0], [F.hit, 0.5, -0.12, 0], [F.open, 0.56, -0.12, 0], [F.bow, 0.12, 0, 0], [F.gone, 0.26, 0, 0]]),
  lean: curve([[0, 0, 0, 0], [F.tip - 0.1, -0.02, 0, 0.03], [F.tip + 0.1, 0.1, 0.1, -0.2], [F.draw, 0.06, 0.08, -0.17], [F.drawn, -0.1, -0.05, 0], [F.fly, 0, 0, 0], [F.fly + 0.4, 0.75, 0, -0.15], [F.sweep, 0.85, 0, -0.05], [F.past, 0.6, 0, 0.2], [F.over, 0.3, 0, 0], [F.over + 0.45, 0.02, 0, 0], [F.fall, -0.04, 0, 0], [F.hit, 0.28, 0, 0], [F.open, 0.32, 0, 0], [F.bow, 0.05, 0, 0], [F.gone, 0.1, 0, 0]]),
  head: curve([[0, 0.12, 0, 0], [F.tip + 0.05, 0.1, 0, 0], [F.tip + 0.3, 0.32, 0.62, -0.15], [F.draw + 0.3, 0.3, 0.55, -0.1], [F.drawn, -0.38, 0.12, 0], [F.salute + 0.25, 0.3, 0, 0], [F.fly - 0.1, 0.02, 0, 0], [F.fly + 0.4, -0.38, 0, 0], [F.past, -0.25, 0.1, 0], [F.over + 0.4, 0.12, 0, 0], [F.fall, 0.22, 0, 0], [F.hit, 0.05, 0, 0], [F.open, 0.1, 0, 0], [F.bow, 0.35, 0.15, 0], [F.gone, 0.75, 0, 0]]),
  wing: curve([[0, 0.3, 0.62, 0.03], [F.tip - 0.1, 0.45, 0.66, 0], [F.tip + 0.2, -0.15, 0.85, 0.12], [F.draw, 0.1, 0.75, 0.05], [F.drawn, 1, 0.95, -0.12], [F.salute + 0.3, 0.35, 0.4, 0], [F.fly, 0.1, 0.35, 0.05], [F.fly + 0.2, 1.05, 1, -0.2], [F.sweep - 0.08, 0.35, 1, -0.28], [F.sweep + 0.12, 0.1, 1, 0.12], [F.past, 0.75, 1, -0.2], [F.over, -0.2, 0.7, 0.2], [F.over + 0.45, 1, 1, 0], [F.aloft, 0.18, 1, 0.12], [F.fall - 0.05, 0.5, 1, 0.05], [F.hit, -0.45, 1, 0.12], [F.open, -0.35, 1, 0.1], [F.open + 0.35, 0.8, 1, -0.1], [F.bow, 0.4, 0.8, 0.05], [F.gone, 0.1, 0.35, 0.3]]),
  hung: curve([[0, 1, 1], [1, 1, 1]]),
  stream: curve([[0, 0.45], [F.fly, 0.45], [F.fly + 0.3, 1], [F.past, 1], [F.over + 0.5, 0.55], [F.end, 0.45]]),
};
const G = AGAINST;
const CONDEMNS: Score = {
  // What's been done to you goes down, and its arms fall to its sides. Then its hands come round you; then both of them on the
  // hilt, high up; and straight down.
  s: curve([[0, ...S0], [G.tip - 0.12, -OUT, 1.57, FORE], [G.tip + 0.06, -OUT, 1.12, 0.22], [G.tip + 0.24, -OUT, 1.22, 0.22], [G.dim, -OUT, 1.16, 0.22], [G.out, ...SL], [G.there, -0.42, 1.22, 0.28], [G.face, -0.5, 1.12, 0.46], [G.raise, -0.44, 1.08, 0.5], [G.raise + 0.35, -0.1, 1.5, 0.5], [G.aloft, -0.03, 1.86, 0.36], [G.fall, -0.03, 1.9, 0.34], [G.hit, -0.03, 1.2, 0.5], [G.open + 0.3, -0.03, 1.17, 0.5], [G.leave, -0.06, 1.24, 0.46], [G.leave + 0.5, ...SL], [G.gone + 0.6, ...SL]]),
  h: curve([[0, ...H0], [G.tip - 0.12, OUT, 1.45, FORE], [G.tip + 0.08, 0.56, 1.86, 0.14], [G.dim, 0.58, 1.76, 0.14], [G.out, ...HL], [G.there, 0.42, 1.22, 0.28], [G.face, 0.5, 1.12, 0.46], [G.raise, 0.44, 1.08, 0.5], [G.raise + 0.35, 0.1, 1.54, 0.5], [G.aloft, 0.03, 1.93, 0.35], [G.fall, 0.03, 1.97, 0.33], [G.hit, 0.03, 1.27, 0.49], [G.open + 0.3, 0.03, 1.24, 0.49], [G.leave, 0.1, 1.28, 0.44], [G.leave + 0.5, ...HL], [G.gone + 0.6, ...HL]]),
  blade: curve([[0, 0, -1, 0.3], [G.raise, 0, -1, 0.3], [G.aloft, 0, -1, 0.12], [G.gone, 0, -1, 0.12]]),
  sent: curve([[0, 0], [G.raise + 0.3, 0], [G.aloft, 1], [G.leave, 1], [G.leave + 0.3, 0]]),
  back: curve([[0, 0, 0, 0], [G.tip - 0.1, -0.05, 0, -0.04], [G.tip + 0.08, 0.24, -0.12, 0.24], [G.dim, 0.16, -0.12, 0.2], [G.out, 0.4, 0, 0], [G.alone, 0.5, 0, 0], [G.there, 0.15, 0, 0], [G.face, 0.4, 0.06, 0], [G.raise, 0.42, 0, 0], [G.aloft, -0.22, 0, 0], [G.fall, -0.3, 0, 0], [G.hit, 0.42, 0, 0], [G.open + 0.3, 0.48, 0, 0], [G.leave + 0.5, 0.1, 0, 0], [G.gone + 0.6, 0, 0, 0]]),
  lean: curve([[0, 0, 0, 0], [G.tip - 0.1, -0.02, 0, -0.03], [G.tip + 0.1, 0.1, -0.1, 0.2], [G.dim, 0.06, -0.08, 0.17], [G.out, 0, 0, 0], [G.there, 0.05, 0, 0], [G.face, 0.42, 0, 0], [G.raise, 0.44, 0, 0], [G.aloft, 0.08, 0, 0], [G.fall, 0.04, 0, 0], [G.hit, 0.3, 0, 0], [G.open + 0.3, 0.32, 0, 0], [G.leave + 0.5, 0, 0, 0], [G.gone + 0.6, -0.1, 0, 0]]),
  head: curve([[0, 0.12, 0, 0], [G.tip + 0.05, 0.1, 0, 0], [G.tip + 0.3, 0.32, -0.62, 0.15], [G.dim, 0.3, -0.5, 0.1], [G.out, 0.75, 0, 0], [G.there, 0.1, 0, 0], [G.face, 0.35, 0, 0.32], [G.raise - 0.15, 0.36, 0, 0.36], [G.aloft, 0.42, 0, 0], [G.fall, 0.5, 0, 0], [G.hit, 0.3, 0, 0], [G.leave, 0.35, 0, 0], [G.leave + 0.5, 0, 0.55, 0], [G.gone + 0.6, -0.1, 0.6, 0]]),
  wing: curve([[0, 0.3, 0.62, 0.03], [G.tip - 0.1, 0.45, 0.66, 0], [G.tip + 0.2, -0.15, 0.85, 0.12], [G.dim, 0.1, 0.6, 0.15], [G.out, 0, 0, 0.8], [G.alone + 0.35, 0, 0, 0.8], [G.there + 0.3, 1.05, 1, 0], [G.face, 0.6, 1, 0.42], [G.raise, 0.45, 1, 0.5], [G.aloft, 0.42, 1, 0.12], [G.fall, 0.6, 1, 0.08], [G.hit, -0.1, 1, 0.42], [G.open + 0.3, 0, 1, 0.45], [G.leave + 0.45, 0.9, 1, 0], [G.gone + 0.6, -0.1, 0.8, 0.4]]),
  hung: curve([[0, 1, 1], [1, 1, 1]]),
  stream: curve([[0, 0.45], [G.out, 0.3], [G.face, 0.8], [G.end, 0.5]]),
};
const SCORES = [null, COMES, FINDS, CONDEMNS];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const soft = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** How fast its wings beat as it hangs there. */
export const BEAT = 1.75;
/** How it holds itself, put into `out`: `what` 0 weighing you, 1 as it comes, 2 as it finds for you, 3 against you; `t` seconds
 *  into that. `tilt`: which way what's in its pans has it leaning, from -1 (against you) to 1. */
export function holds(what: number, t: number, tilt: number, out: Held): Held {
  const score = SCORES[what];
  if (score) {
    for (const p of PARTS) score[p](t, out[p]);
    return out;
  }
  // Weighing: it hangs there on slow beats of its wings, swaying, the one pan and then the other its whole concern.
  const e = Math.min(1, t / 1.2);
  const up = Math.sin(t * BEAT);
  const sway = e * Math.sin(t * 0.83 + 0.4);
  const idle = e * (1 - Math.min(1, Math.abs(tilt) * 1.6));
  // (While there's nothing in it, it listens first to the one and then the other.)
  const ear = idle * clamp(1.7 * Math.sin(t * 0.95), -1, 1);
  const [on, off] = [Math.max(0, tilt), Math.max(0, -tilt)];
  /** (The last of it: it draws itself up.) */
  const last = soft(8.6, 10.6, t);
  const set = (p: number[], a: number, b: number, c: number) => ((p[0] = a), (p[1] = b), (p[2] = c));
  const [bob, bob2] = [0.05 * e * Math.sin(t * BEAT - 1.1), 0.05 * e * Math.sin(t * BEAT - 1.5)];
  set(out.h, OUT + 0.03 * on - 0.07 * off, HIGH + bob - 0.29 * on + 0.27 * off - 0.06 * ear + 0.03 * last, FORE + 0.1 * on + 0.05 * sway);
  set(out.s, -OUT - 0.03 * off + 0.07 * on, HIGH + bob2 - 0.29 * off + 0.27 * on + 0.06 * ear + 0.03 * last, FORE + 0.1 * off - 0.05 * sway);
  set(out.blade, 0, 1, 0);
  out.sent[0] = 0;
  set(out.back, 0.02 + 0.07 * e * Math.sin(t * BEAT + 0.6) + 0.14 * Math.abs(tilt) - 0.12 * last, 0.24 * sway + 0.22 * tilt + 0.1 * ear, -0.3 * tilt - 0.1 * sway - 0.05 * ear);
  set(out.lean, 0.06 * e * Math.sin(t * 0.7) - 0.07 * last, 0.1 * e * Math.sin(t * 0.47), -0.2 * tilt + 0.13 * sway);
  set(out.head, 0.14 + 0.16 * Math.abs(tilt) + 0.06 * up * e - 0.12 * last, 0.72 * tilt + 0.5 * ear - 0.24 * sway, -0.2 * tilt - 0.16 * ear - 0.08 * sway);
  // (Finding for you it opens out; against you, its wings come round and down, over the lot of you.)
  set(out.wing, 0.3 + e * 0.42 * up + 0.22 * on - 0.12 * off + 0.35 * last, 0.62 + e * 0.16 * Math.sin(t * BEAT - 0.7) + 0.26 * on + 0.2 * off + 0.3 * last * (1 - Math.abs(tilt) * 0.5), 0.03 - e * 0.1 * Math.cos(t * BEAT) - 0.08 * on + 0.34 * off);
  out.wing[1] = Math.min(1.04, out.wing[1]);
  set(out.hung, 1, 1, 0);
  out.stream[0] = 0.5 + 0.12 * e * Math.sin(t * 0.6);
  return out;
}
/** Where it's got to, wandering about its place as it weighs you: to its side, up, and nearer (in metres). */
export function wander(t: number, tilt: number) {
  const e = Math.min(1, t / 1.5);
  return { e: e * (2.3 * Math.sin(t * 0.55) + 0.7 * Math.sin(t * 1.27)), up: e * (0.45 * Math.sin(t * BEAT - 1.9) + 0.5 * Math.sin(t * 0.62)), d: e * 1.6 * Math.sin(t * 0.38) + 2.2 * Math.max(0, -tilt) };
}

/** Where each arm comes from, and how long each half of it is; what its back bends about, and all of it. */
export const SHOULDER = { x: 0.15, y: 1.41, z: 0.05 };
export const BONE = 0.31;
export const BELT = { y: 1.12, z: 0.06 };
export const HIPS = 1.05;
/** How far under its hand a pan hangs. */
export const DROP = 0.58;
function about(p: number[], a: number[], y: number, z: number) {
  // (As its bones do it: over to the side, then bent, then turned.)
  let [px, py, pz] = [p[0], p[1] - y, p[2] - z];
  let [c, s] = [Math.cos(a[2]), Math.sin(a[2])];
  [px, py] = [px * c - py * s, px * s + py * c];
  [c, s] = [Math.cos(a[0]), Math.sin(a[0])];
  [py, pz] = [py * c - pz * s, py * s + pz * c];
  [c, s] = [Math.cos(a[1]), Math.sin(a[1])];
  [px, pz] = [px * c + pz * s, pz * c - px * s];
  [p[0], p[1], p[2]] = [px, py + y, pz + z];
}
/** Where a point carried by its shoulders really is, its back bent and all of it leaning: in its own measure still. */
export function carried(p: number[], now: Held): number[] {
  about(p, now.back, BELT.y, BELT.z);
  about(p, now.lean, HIPS, 0);
  return p;
}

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
