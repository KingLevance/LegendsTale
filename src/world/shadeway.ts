/* What a shadow with a scythe does, and when: the one that strikes behind your blows with the Long Shadow (see
   stairblows.ts), and the one that gets up, in Afraid of the Dark (afraid.ts). Everything's measured in its own height, the
   feet at 0 and the shoulders at 0.72, flat as shadows are: across, and up. shadeprops.ts draws it. */

/** Where it holds the scythe: the lower hand, across and up; how far the shaft's turned from straight up (radians, to the
    right); which side of it the blade's on; how far the body leans over, and the head turns, and how far it's crouched; and
    how wide its eyes are open. */
export interface Rig {
  x: number;
  y: number;
  a: number;
  side: number;
  lean: number;
  look: number;
  drop: number;
  eyes: number;
}
type Row = [at: number, x: number, y: number, a: number, side: number, lean?: number, look?: number, drop?: number, eyes?: number];

/** Afraid of the Dark, all of it by the clock. */
export const AD = {
  sink: 0.3, // the sun starts down
  long: 2.5, // its shadow's all the way out
  slip: 3.0, // it stops doing what it's shown
  cut1: 3.62,
  cut2: 4.42,
  still: 5.0,
  turn: 5.25, // it looks round
  eyes: 5.55,
  rise: 6.0, // it gets up
  stood: 7.35,
  over: 7.95, // the scythe over its head
  fall: 8.7,
  land: 9.12,
  burst: 9.24,
  day: 11.0, // and the sun comes back
  noon: 12.3,
  shoulder: 12.35, // the caster puts the scythe on their shoulder
  caught: 13.35, // and it hurries to do the same
  end: 14.6,
};

/** Holding it as the caster holds theirs: stood up beside them. */
const STOOD: Rig = { x: 0.25, y: 0.5, a: 0.03, side: -1, lean: 0, look: 0, drop: 0, eyes: 0 };
const same = (at: number): Row => [at, STOOD.x, STOOD.y, STOOD.a, STOOD.side];

/** 0: the move. Then each of its cuts: from its right, from its left, right round, and the great one. */
const DOES: Row[][] = [
  [
    same(0),
    same(AD.slip),
    [AD.slip + 0.34, 0.24, 0.72, 1.5, -1, 0.1, 0.06],
    [AD.cut1 - 0.16, 0.26, 0.74, 1.62, -1, 0.14, 0.06],
    [AD.cut1 + 0.1, -0.22, 0.7, -1.5, -1, -0.16, -0.05],
    [AD.cut1 + 0.3, -0.26, 0.72, -1.72, -1, -0.16, -0.05],
    [AD.cut2 - 0.18, -0.28, 0.74, -1.78, 1, -0.18, -0.05],
    [AD.cut2 + 0.1, 0.22, 0.7, 1.5, 1, 0.16, 0.05],
    [AD.still, 0.24, 0.6, 1.2, 1, 0.08, 0],
    [AD.turn, 0.24, 0.52, 0.5, 1, 0.02, 0],
    [AD.turn + 0.25, 0.24, 0.5, 0.2, 1, 0, 0.055, 0, 0],
    [AD.eyes, 0.24, 0.5, 0.12, 1, 0, 0, 0, 0],
    [AD.eyes + 0.12, 0.24, 0.5, 0.1, 1, 0, 0, 0, 1],
    [AD.rise + 0.5, 0.2, 0.46, 0.35, 1, 0.12, 0, 0.12, 1],
    [AD.stood, 0.24, 0.5, 0.12, 1, 0, 0, 0, 1],
    [AD.over - 0.1, 0.13, 0.86, 0.62, -1, 0.05, 0, 0, 1],
    [AD.over, 0.12, 0.88, 0.7, -1, 0.05, 0, 0, 1],
    [AD.fall, 0.12, 0.9, 0.76, -1, 0.05, 0, 0, 1],
    [AD.land, 0.08, 0.84, 0.3, -1, 0, 0, 0, 1],
    [AD.day, 0.08, 0.84, 0.3, -1, 0, 0, 0, 0],
    same(AD.day + 0.4),
    // (Not looking.)
    same(AD.shoulder + 0.62),
    [AD.shoulder + 0.75, 0.25, 0.5, 0.03, -1, 0, 0.05],
    [AD.caught - 0.12, 0.25, 0.5, 0.03, -1, 0, 0.05],
    [AD.caught + 0.12, 0.14, 0.62, -1.36, -1, -0.04, 0],
    [AD.caught + 0.3, 0.14, 0.6, -1.3, -1, 0, 0],
    [AD.end, 0.14, 0.6, -1.3, -1, 0, 0],
  ],
  [[0, 0.24, 0.74, 1.5, -1, 0.12], [0.12, 0.24, 0.74, 1.4, -1, 0.12], [0.26, -0.22, 0.7, -1.35, -1, -0.14], [0.8, -0.24, 0.7, -1.5, -1, -0.14]],
  [[0, -0.24, 0.74, -1.5, 1, -0.12], [0.12, -0.24, 0.74, -1.4, 1, -0.12], [0.26, 0.22, 0.7, 1.35, 1, 0.14], [0.8, 0.24, 0.7, 1.5, 1, 0.14]],
  [[0, 0.24, 0.72, 2.4, -1, 0.1], [0.1, 0.24, 0.72, 2.3, -1, 0.1], [0.32, -0.24, 0.72, -2.4, -1, -0.12], [0.9, -0.24, 0.72, -2.6, -1, -0.12]],
  [[0, 0.24, 0.8, 1.9, -1, 0.16, 0, 0.06], [0.16, 0.24, 0.8, 1.8, -1, 0.16, 0, 0.06], [0.3, -0.24, 0.72, -1.7, -1, -0.2, 0, 0.1], [1.1, -0.26, 0.7, -1.9, -1, -0.2, 0, 0.08]],
];
/** How long each takes. */
export const shadeLasts = (which: number) => DOES[which][DOES[which].length - 1][0];

/** Where it is, `t` into the `which`th of them. (Into the one given: this is asked for every frame.) */
export function shadeAt(which: number, t: number, out: Rig): Rig {
  const rows = DOES[which] ?? DOES[1];
  let i = 0;
  while (i < rows.length - 2 && t >= rows[i + 1][0]) i++;
  const p = rows[i];
  const q = rows[i + 1];
  const u = Math.max(0, Math.min(1, (t - p[0]) / (q[0] - p[0] || 1)));
  // (A cut's flung: slow to go, and all of it at the end.)
  const k = Math.abs(q[3] - p[3]) > 2 ? u * u * (1.6 - 0.6 * u) : u * u * (3 - 2 * u);
  const at = (n: 1 | 2 | 3 | 5 | 6 | 7 | 8) => (p[n] ?? 0) + ((q[n] ?? 0) - (p[n] ?? 0)) * k;
  out.x = at(1);
  out.y = at(2);
  out.a = at(3);
  // (Turned over in its hands: the blade goes through nothing, seen edge on.)
  out.side = p[4] + (q[4] - p[4]) * k;
  out.lean = at(5);
  out.look = at(6);
  out.drop = at(7);
  out.eyes = at(8);
  return out;
}

/** The scythe: how far the shaft goes on past the lower hand and behind it, and the blade's two rounds (its back and its
    edge) from the head of the shaft: across, down, and how far round. The shader's drawn from these too. */
export const SCYTHE = { up: 0.78, down: 0.34, back: [0.21, -0.52, 0.58], edge: [0.15, -0.69, 0.62] } as const;

/** A place on the blade's back, `q` of the way from the shaft to the point: across, and up, from its feet. */
export function onBlade(rig: Rig, q: number): [number, number] {
  const [cx, cy, r] = SCYTHE.back;
  const from = Math.atan2(-cx, -cy);
  const a = from + (1.72 - from) * q;
  const s = (cx + Math.sin(a) * r) * rig.side;
  const u = SCYTHE.up + cy + Math.cos(a) * r;
  return [rig.x + Math.sin(rig.a) * u + Math.cos(rig.a) * s, rig.y + Math.cos(rig.a) * u - Math.sin(rig.a) * s];
}

/** Whoever's shadow it is: whether there's a tall hat on them. */
export const WEARER = { hat: true };
/** Is what this figure has on its head tall, and pointed? */
export const pointed = (o: { hat?: boolean; headwear?: string; outfit?: string }) => o.hat !== false && ['mage', 'witch'].includes(o.headwear ?? o.outfit ?? 'mage');
