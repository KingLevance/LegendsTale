/* Hundredfold Palms: fought hand to hand, every stance of it given limb by limb (see stance.ts), for the one striking
   and the one struck. */
import { act, actOn, apart, bareHands, beats, camAt, card, chip, crater, CutVictim, dark, each, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, on, ON_A_KNEE, pose, prop, seize, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, tap, up, vanish, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock, wham } from './moves';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const PALM = '#2fb8ff';
const PALM_CORE = '#e4fbff';
const HUSH = '#040a18';
const DUST = '#b5a58c';

// The stances of the one striking.
const GUARD: Partial<Stance> = { drop: 0.42, lean: 0.3, hip: -0.5, twist: 0.35, r: [-0.05, 0.05, 0.75], l: [0.25, -0.35, 0.45], rp: 0.7, lp: 0.7, rf: [-0.35, 0, 0.55], lf: [0.45, 0, -0.5], nod: -0.2 };
const GATHER: Partial<Stance> = { drop: 0.5, lean: 0.5, hip: -0.2, r: [0.35, -0.2, 0.7], l: [-0.35, 0.05, 0.7], rp: 0.4, lp: 0.4, rf: [-0.55, 0, 0.35], lf: [0.55, 0, -0.3], nod: 0.1 };
const OVER: Partial<Stance> = { drop: 0.3, lean: 0.1, hip: -0.3, r: [-0.2, 0.9, 0.35], l: [0.25, 0.75, 0.5], rp: 0.5, lp: 0.5, rf: [-0.5, 0, 0.4], lf: [0.55, 0, -0.4], nod: -0.1 };
/** Low and wide: one hand reaching out ahead near the ground, the other high behind. */
const LOW: Partial<Stance> = { drop: 0.78, lean: 0.55, hip: -0.7, twist: 0.35, tip: 0.1, r: [-0.05, -0.35, 0.92], l: [0.35, 0.75, -0.6], rp: 0.55, lp: 0.6, rf: [-0.35, 0, 0.95], lf: [0.4, 0, -0.95], nod: -0.45 };
const LEAP: Partial<Stance> = { drop: 0, lean: 0.55, twist: 0.7, r: [-0.7, 0.25, -0.55], l: [0.1, 0.1, 0.9], lp: 0.8, rp: 0.6, rf: [-0.2, -0.5, 0.65], lf: [0.2, -0.75, -0.6], hang: 1, nod: -0.4 };
/** A palm driven out: the right, and the left. */
const RIGHT: Partial<Stance> = { drop: 0.4, lean: 0.3, hip: 0.45, twist: 0.55, r: [0.12, 0.02, 1], l: [0.55, -0.25, -0.55], rp: 1, lp: 0.5, rf: [-0.3, 0, 0.75], lf: [0.4, 0, -0.65], nod: -0.2 };
const LEFT: Partial<Stance> = { drop: 0.4, lean: 0.3, hip: -0.45, twist: -0.55, l: [-0.12, 0.02, 1], r: [-0.55, -0.25, -0.55], lp: 1, rp: 0.5, lf: [0.3, 0, 0.75], rf: [-0.4, 0, -0.65], nod: -0.2 };
/** The same from down low, right out along the ground. */
const LUNGE_R: Partial<Stance> = { drop: 0.72, lean: 0.75, hip: 0.4, twist: 0.45, r: [0.05, 0.12, 1], l: [0.45, 0.45, -0.75], rp: 1, lp: 0.6, rf: [-0.3, 0, 1], lf: [0.35, 0, -1.05], nod: -0.6 };
const LUNGE_L: Partial<Stance> = { drop: 0.72, lean: 0.75, hip: -0.4, twist: -0.45, l: [-0.05, 0.12, 1], r: [-0.45, 0.45, -0.75], lp: 1, rp: 0.6, lf: [0.3, 0, 1], rf: [-0.35, 0, -1.05], nod: -0.6 };
/** Arms thrown wide in a turn. */
const SWEEP: Partial<Stance> = { drop: 0.5, lean: 0.35, twist: -0.9, r: [-0.95, 0.15, 0.2], l: [0.9, 0.3, -0.2], rp: 0.4, lp: 0.4, rf: [-0.6, 0, 0.4], lf: [0.6, 0, -0.4] };
/** Struck up at something overhead; struck down at something below. */
const RISING: Partial<Stance> = { drop: 0.1, lean: -0.25, twist: 0.5, r: [0, 0.95, 0.35], l: [0.6, -0.5, -0.3], rp: 0.8, rf: [-0.3, 0.75, 0.75], lf: [0.25, 0, -0.2], nod: -0.5 };
const DOWN_R: Partial<Stance> = { lean: 0.85, twist: 0.4, r: [0, -0.8, 0.6], l: [0.6, 0.65, -0.3], rp: 0.5, lp: 0.5, rf: [-0.25, -0.45, 0.5], lf: [0.3, -0.7, -0.5], hang: 1, nod: 0.1 };
const DOWN_L: Partial<Stance> = { ...DOWN_R, twist: -0.4, l: [0, -0.8, 0.6], r: [-0.6, 0.65, -0.3] };
/** The same palms in the air, on one who's up there too. */
const AIR_R: Partial<Stance> = { ...RIGHT, drop: 0, lean: 0.25, rf: [-0.2, -0.6, 0.55], lf: [0.25, -0.75, -0.45], hang: 1 };
const AIR_L: Partial<Stance> = { ...LEFT, drop: 0, lean: 0.25, lf: [0.2, -0.6, 0.55], rf: [-0.25, -0.75, -0.45], hang: 1 };
/** Down with him into the ground, the palm still on him. */
const SLAM: Partial<Stance> = { drop: 0.72, lean: 0.95, twist: 0.3, r: [0.05, -0.7, 0.7], l: [0.6, 0.55, -0.4], rp: 0.9, lp: 0.5, rf: [-0.35, 0, 0.6], lf: [0.4, 0, -0.75], nod: -0.1 };
/** One palm up into him from underneath, and the other. */
const UP_R: Partial<Stance> = { drop: 0.12, lean: -0.05, twist: 0.35, r: [0, 0.85, 0.55], l: [0.4, -0.15, 0.35], rp: 0.9, lp: 0.7, rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.3], nod: -0.35 };
const UP_L: Partial<Stance> = { drop: 0.12, lean: -0.05, twist: -0.35, l: [0, 0.85, 0.55], r: [-0.4, -0.15, 0.35], lp: 0.9, rp: 0.7, lf: [0.4, 0, 0.3], rf: [-0.4, 0, -0.3], nod: -0.35 };
/** The last palm, drawn right back; and driven out. */
const DRAWN: Partial<Stance> = { drop: 0.45, lean: 0.12, hip: -0.65, twist: -0.85, r: [-0.5, 0.15, -0.6], l: [0.05, 0.1, 0.95], rp: 0.9, lp: 0.9, rf: [-0.4, 0, -0.8], lf: [0.35, 0, 0.7], look: 1.1, nod: -0.05 };
const LAST: Partial<Stance> = { drop: 0.5, lean: 0.28, hip: 0.5, twist: 0.7, r: [0.05, 0.1, 1], l: [0.6, -0.2, -0.65], rp: 1, lp: 0.5, rf: [-0.3, 0, 0.95], lf: [0.4, 0, -0.9], look: -0.7, nod: -0.15 };
const TALL: Partial<Stance> = { drop: 0.03, r: [-0.28, -0.92, 0.1], l: [0.28, -0.92, 0.1], rf: [-0.25, 0, 0.05], lf: [0.25, 0, -0.05] };

// Of the one struck.
const WARY: Partial<Stance> = { drop: 0.35, lean: 0.25, r: [-0.45, -0.35, 0.6], l: [0.45, -0.25, 0.65], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35] };
const ROCKED: Partial<Stance> = { drop: 0.15, lean: -0.35, r: [-0.75, 0.1, 0.5], l: [0.75, 0.1, 0.5], rf: [-0.4, 0, 0.45], lf: [0.4, 0, -0.35], nod: -0.4 };
const DOUBLED: Partial<Stance> = { drop: 0.3, lean: 1.25, r: [-0.35, -0.75, 0.5], l: [0.5, -0.5, 0.65], rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.35], nod: 0.35 };
const DAZED: Partial<Stance> = { drop: 0.12, lean: 0.1, r: [-0.75, -0.6, 0.1], l: [0.75, -0.6, 0.1], rf: [-0.5, 0, 0], lf: [0.5, 0, 0.1], nod: 0.4 };
const WRUNG_L: Partial<Stance> = { drop: 0.3, lean: 0.65, twist: 0.8, tip: -0.5, r: [0.2, -0.4, 0.85], l: [0.8, -0.45, -0.1], rf: [-0.45, 0, 0.35], lf: [0.45, 0, -0.35], nod: 0.35 };
const WRUNG_R: Partial<Stance> = { drop: 0.3, lean: 0.65, twist: -0.8, tip: 0.55, l: [-0.2, -0.4, 0.85], r: [-0.8, -0.3, -0.2], lf: [0.45, 0, 0.35], rf: [-0.5, 0.35, -0.6], nod: 0.35 };
const FLUNG: Partial<Stance> = { lean: -0.5, r: [-0.75, 0.6, 0.25], l: [0.75, 0.55, 0.35], rf: [-0.45, -0.7, 0.5], lf: [0.4, -0.45, 0.8], hang: 1, nod: -0.4 };
const FOLDED: Partial<Stance> = { lean: 1.2, r: [-0.3, -0.5, 0.75], l: [0.3, -0.35, 0.85], rf: [-0.25, -0.45, 0.8], lf: [0.3, -0.75, 0.55], hang: 1, nod: 0.5 };
const LIMP: Partial<Stance> = { lean: 0.45, r: [-0.35, 0.1, 0.85], l: [0.3, 0.3, 0.85], rf: [-0.25, -0.75, 0.6], lf: [0.25, -0.9, 0.2], hang: 1, nod: 0.5 };
const SPREAD: Partial<Stance> = { lean: -0.15, r: [-0.95, 0.2, 0.1], l: [0.95, 0.2, 0.1], rf: [-0.6, -0.75, 0.1], lf: [0.6, -0.75, 0.1], hang: 1 };
const CURLED: Partial<Stance> = { lean: 0.9, r: [-0.15, -0.4, 0.75], l: [0.2, -0.5, 0.7], rf: [-0.15, -0.35, 0.8], lf: [0.2, -0.45, 0.75], hang: 1, nod: 0.5 };

// The beats, in seconds.
const A1 = 0.5; // the light goes; the hands go round
const A2 = 0.95; // down into the low stance
const A3 = 1.42; // off the ground
const A4 = 1.75; // the first palm lands, and holds
const B1 = 2.27; // four
const C1 = 3.07; // eight: doubled over, and struck in passing
// (3.72: sixteen: from one side, then the other.)
const D3 = 4.5; // off his feet
const E1 = 5.02; // thirty-two: from above
const E2 = 5.3; // into the ground
const E3 = 5.42; // and up off it
const G0 = 6.0; // struck away
const H1 = 6.75; // the last palm, drawn
const H2 = 7.12; // the face
const H3 = 7.45; // driven out
const I1 = 7.78; // it lands
const J1 = 8.68; // and lets go
const K1 = 9.2; // into the ground, head first
const K2 = 9.95; // over, and still
const DUR = 11.4;

/** Every palm that lands: when; which of the stances above it's struck in; which way they're facing for it; and where on him
 *  it lands (on from where he stood, to the caster's left, and up). Where they stand is worked out from that, and from how
 *  far that stance reaches: so the hand's on him each time, and never short of him. (Measured off the figures themselves.) */
type Palm = keyof typeof REACH;
const REACH = {
  R: [0.78, 0, 1.11], L: [0.78, 0, 1.09], lowR: [0.93, 0, 0.64], lowL: [0.92, 0, 0.64], airR: [0.75, 0, 1.2], airL: [0.75, 0, 1.2],
  downR: [0.61, -0.1, 0.69], downL: [0.61, 0.1, 0.69], slam: [0.6, 0, 0.3], upR: [0.45, -0.1, 1.4], upL: [0.45, 0.1, 1.4], rising: [0.25, -0.2, 1.67],
} as const;
const HANDS: Record<Palm, Partial<Stance>> = { R: RIGHT, L: LEFT, lowR: LUNGE_R, lowL: LUNGE_L, airR: AIR_R, airL: AIR_L, downR: DOWN_R, downL: DOWN_L, slam: SLAM, upR: UP_R, upL: UP_L, rising: RISING };
const FROM_R = Math.PI / 2;
const FROM_L = -Math.PI / 2;
const BACK = Math.PI;
interface Blow { at: number; by: Palm; face: number; on: [number, number, number]; n: number; s: number }
export const BLOWS: Blow[] = [
  { at: 1.75, by: 'R', face: 0, on: [-0.12, 0, 1.1], n: 2, s: 1.6 },
  { at: 2.42, by: 'L', face: 0, on: [-0.04, 0, 1.1], n: 1, s: 1 },
  { at: 2.6, by: 'R', face: 0, on: [0.25, -0.06, 1.1], n: 0, s: 1 },
  { at: 2.78, by: 'L', face: 0, on: [0.05, 0, 1.1], n: 1, s: 1 },
  { at: 2.98, by: 'R', face: 0, on: [0.2, 0.02, 1.1], n: 0, s: 1.1 },
  { at: 3.42, by: 'lowR', face: 0, on: [-0.1, 0, 0.88], n: 4, s: 1.4 },
  { at: 3.82, by: 'lowR', face: FROM_R, on: [0.06, -0.22, 0.64], n: 2, s: 1.2 },
  { at: 4.11, by: 'lowL', face: FROM_L, on: [0.12, 0.28, 0.64], n: 2, s: 1.2 },
  { at: 4.42, by: 'lowR', face: FROM_R, on: [-0.06, -0.24, 0.6], n: 4, s: 1.7 },
  // (Thirty-two. Up there with him, a palm for each; from one side, and from the other.)
  { at: 4.6, by: 'airL', face: FROM_R, on: [0, 0.1, 2.3], n: 1, s: 1 },
  { at: 4.67, by: 'airR', face: FROM_R, on: [0, 0, 2.3], n: 0, s: 1 },
  { at: 4.74, by: 'airL', face: FROM_R, on: [0, 0, 2.2], n: 1, s: 1.1 },
  { at: 4.81, by: 'airR', face: FROM_R, on: [0, 0, 2.1], n: 0, s: 1 },
  { at: 4.87, by: 'airL', face: FROM_L, on: [0, 0.4, 2], n: 1, s: 1 },
  { at: 4.93, by: 'airR', face: FROM_L, on: [0, 0.4, 2], n: 0, s: 1 },
  { at: 4.99, by: 'airL', face: FROM_L, on: [0, 0.4, 2], n: 0, s: 1.1 },
  // From above, and all the way down.
  { at: 5.07, by: 'downR', face: BACK, on: [0, 0, 2.2], n: 4, s: 1.2 },
  { at: 5.14, by: 'downL', face: BACK, on: [0, 0, 2.1], n: 3, s: 1.2 },
  { at: 5.21, by: 'downR', face: BACK, on: [0, 0, 1.6], n: 3, s: 1.2 },
  { at: 5.3, by: 'slam', face: BACK, on: [0, -0.1, 0.42], n: 1, s: 1.6 },
  // Up off it, from underneath.
  { at: 5.5, by: 'upR', face: BACK, on: [0, 0, 1.3], n: 1, s: 0.9 },
  { at: 5.61, by: 'upL', face: BACK, on: [-0.1, 0, 1.4], n: 1, s: 0.9 },
  { at: 5.72, by: 'upR', face: BACK, on: [-0.3, 0, 1.4], n: 0, s: 0.9 },
  { at: 5.83, by: 'upL', face: BACK, on: [-0.5, 0, 1.45], n: 0, s: 0.9 },
  { at: 6.05, by: 'rising', face: 0.2, on: [-0.3, 0, 1.75], n: 0, s: 2.4 },
];

/**
 * Hundredfold Palms. Crouched, blue fire about their feet; the light goes out of the world, the hands go round, and they sink
 * into a stance with one hand to the ground; a leap in, and the first palm holds. Four, seen from beside the foe; the
 * foe doubled over, eight as they sweep by; sixteen from down low, one side and then the other, until he's off his
 * feet; thirty-two while he's in the air, driven down, and up again, and struck away. Then the last, drawn back
 * against a burning sky, and driven out: it goes through him in a line of light with ring behind ring of air after
 * it, and carries him off over the lens and into the ground.
 */
function hundredpalms() {
  const c = st.c;
  const t = st.t;
  c.color = PALM;
  c.core = PALM_CORE;
  bareHands();
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // (to the caster's left)
  const qz = -sx;
  const f0 = c.victims[0] as CutVictim | undefined;
  const ox = f0 ? f0.hx : c.ax;
  const oz = f0 ? f0.hz : c.az;
  const size = f0 ? f0.u.def.scale : 1;
  /** A place: `d` on from where the foe stood, `e` to the caster's left. */
  const PX = (d: number, e = 0) => ox + sx * d + qx * e;
  const PZ = (d: number, e = 0) => oz + cz * d + qz * e;
  const g0 = ground(ox, oz);
  const away = 5; // how far off he's struck, and stands to take the last one
  const land = away + 13;
  const close = t >= A4 && t < I1;

  dark(t < A1 ? 0.15 : t < A2 ? 0.72 : t < A3 ? 0.1 : t < A4 ? 0.62 : t < B1 ? 0 : t < I1 ? 0.12 : t < J1 ? 0.35 : 0.15, HUSH);
  if (t < DUR - 0.25) apart();
  if (close && f0) solo(f0);
  slow(t < K2 ? 0.03 : lerp(0.08, 0.5, seg(K2, DUR)));

  // ---- The one striking: where, how high, which way (from the way the move goes), and in what stance.
  // (He's as big as he is: the palm's on the front of him, however far out that comes.)
  const bulk = 0.18 * (size - 1);
  const mark = (b: Blow): [number, number, number] => {
    const [cf, sf] = [Math.cos(b.face), Math.sin(b.face)];
    // (Low, from the front, it's the leg of anybody that size.)
    return [b.on[0] - cf * bulk, b.on[1] - sf * bulk + (b.at === 3.42 ? 0.35 * (size - 1) : 0), b.at > D3 ? b.on[2] + (b.on[2] > 1.7 ? size - 1 : bulk) : b.on[2]];
  };
  const at = (i: number, when = BLOWS[i].at): number[] => {
    const b = BLOWS[i];
    const [f, l, h] = REACH[b.by];
    const [cf, sf] = [Math.cos(b.face), Math.sin(b.face)];
    const [md, me, mh] = mark(b);
    // (On the ground they keep to it.)
    return [when, md - cf * f + sf * l, me - sf * f - cf * l, i < 9 ? 0 : b.by === 'slam' ? 0.55 * (size - 1) : Math.max(0, mh - h), b.face];
  };
  const [d, e, lift, face] = glide(t, [
    [0, -5.2, 0, 0, 0],
    [A3, -5.2, 0, 0, 0],
    [1.57, -3, 0, 0.75, 0],
    at(0),
    at(0, B1 - 0.03),
    at(1),
    at(2),
    at(3),
    at(4),
    at(4, 3.02),
    [C1, -1.1, -0.6, 0, -0.5],
    [-3.2, -1.25, -3, 0, 1.4],
    [3.3, -1.2, -0.5, 0, 0.5],
    at(5),
    at(5, 3.5),
    [3.7, -1.3, 2.9, 0, 1.3],
    [-3.74, 0, -2.6, 0, FROM_R],
    at(6),
    at(6, 3.94),
    [-4.03, 0.1, 2.6, 0, FROM_L],
    at(7),
    at(7, 4.22),
    [-4.32, -0.05, -2.8, 0, FROM_R],
    at(8),
    at(8, 4.5),
    at(9),
    at(10),
    at(11),
    at(12),
    [-4.84, 0, 1.9, 0.9, FROM_L],
    at(13),
    at(14),
    at(15),
    [-E1, 0.6, 0, 2.3, BACK],
    at(16),
    at(17),
    at(18),
    at(19),
    at(19, E3 - 0.02),
    at(20),
    at(21),
    at(22),
    at(23),
    at(23, 5.9),
    [-5.94, -0.6, -0.2, 0, 0.2],
    at(24),
    at(24, 6.16),
    [6.3, -0.6, -0.5, 0, 0],
    [H1, -0.7, -0.5, 0, 0],
    [-(H1 + 0.001), -0.7, 0, 60, 0],
    [H3, -0.7, 0, 60, 0],
    [I1, -0.2, 0, 60, 0],
    [-(I1 + 0.001), away - 1.02 * size, 0, 0, 0],
    [J1, away - 0.95 * size, 0, 0, 0],
    [DUR, away - 0.8, 0, 0, 0],
  ]);
  stand(PX(d, e), PZ(d, e), c.yaw + face, lift);
  if ((t > 3.97 && t < 4.03) || (t > 4.25 && t < 4.32) || (t > 4.825 && t < 4.84)) vanish();
  const mine: Beat[] = [
    [0, GUARD],
    [A1, GUARD],
    [0.66, GATHER],
    [0.84, OVER],
    [1.02, LOW],
    [1.36, LOW],
    [1.5, LEAP],
    [1.68, LEAP],
    [A4, RIGHT],
    [B1 - 0.05, RIGHT],
    [B1, SWEEP, 'cut'],
    [2.42, LEFT],
    [2.52, SWEEP],
    [2.6, RIGHT],
    [2.7, LUNGE_L],
    [2.78, LEFT],
    [2.9, SWEEP],
    [2.98, RIGHT],
    [3.2, SWEEP, 'cut'],
    [3.42, LUNGE_R],
    [3.5, LUNGE_R],
    [3.6, SWEEP],
    [3.74, LEAP, 'cut'],
    [3.82, LUNGE_R],
    [3.97, LUNGE_R],
    [4.03, LEAP, 'cut'],
    [4.11, LUNGE_L],
    [4.24, LUNGE_L],
    [4.32, LEAP, 'cut'],
    [4.42, LUNGE_R],
    [4.52, LUNGE_R],
    ...BLOWS.slice(9, 13).map((b): Beat => [b.at, HANDS[b.by]]),
    [4.84, AIR_R, 'cut'],
    ...BLOWS.slice(13, 16).map((b): Beat => [b.at, HANDS[b.by]]),
    [E1, { ...DOWN_R, lean: 0.4, r: [-0.4, 0.8, 0.1] }, 'cut'],
    ...BLOWS.slice(16, 20).map((b): Beat => [b.at, HANDS[b.by]]),
    [E3 - 0.02, SLAM],
    ...BLOWS.slice(20, 24).map((b): Beat => [b.at, HANDS[b.by]]),
    [5.9, UP_L],
    [5.94, { ...LOW, twist: -0.5 }, 'cut'],
    [6.05, RISING],
    [6.24, RISING],
    [6.45, { ...DRAWN, look: 0.5 }],
    [H1, { ...DRAWN, look: 0.5 }],
    [H1 + 0.001, { ...DRAWN, r: [-0.6, 0.55, -0.2], twist: -0.4 }, 'cut'],
    [H2, DRAWN],
    [H3, DRAWN],
    [H3 + 0.12, LAST],
    [I1, LAST],
    [I1 + 0.001, { ...LAST, look: 0 }, 'cut'],
    [J1, { ...LAST, look: 0 }],
    [J1 + 0.12, { ...LAST, look: 0, lean: 0.5, drop: 0.6 }],
    [K1 + 0.3, { ...LAST, look: 0, lean: 0.4 }],
    [K2 + 0.4, TALL],
  ];
  pose(flow(t, mine));
  const px = st.p.x;
  const pz = st.p.z;
  const gp = ground(px, pz);

  // ---- The one struck: where, how high, turned over (forward), tipped (to his right), turned about.
  const flight = seg(J1, K1);
  const [fd, fe, fh, fspin, froll, fturn] = glide(t, [
    [0, 0, 0, 0, 0, 0, 0],
    [A4, 0, 0, 0, 0, 0, 0],
    [A4 + 0.12, 0.14, 0, 0.05, 0, 0, 0],
    [B1, 0.2, 0, 0, 0, 0, 0],
    [2.98, 0.45, 0, 0, 0, 0, 0],
    [C1, 0, 0, 0, 0, 0, 0],
    [3.42, 0, 0, 0, 0, 0, 0],
    [3.5, 0.25, 0.1, 0.1, 0, 0, 0],
    [3.82, 0.1, 0, 0, 0, 0, 0],
    [3.9, 0.1, 0.25, 0, 0, 0, 0.2],
    [4.11, 0.1, 0.1, 0, 0, 0, 0],
    [4.2, 0.1, -0.2, 0.05, 0, 0.15, -0.3],
    [4.42, 0, -0.1, 0.05, 0, 0.2, -0.2],
    [D3, 0, 0.35, 0.75, -0.2, 0.75, 0],
    [4.62, 0, 0.45, 1.2, -0.5, 1.2, 0],
    [4.74, -0.1, 0.25, 0.95, 0.5, 1.9, 0.3],
    [4.86, -0.1, 0.2, 0.75, 0.9, 1.5, 0.2],
    [E1, 0, 0.1, 0.95, 0.3, 1.2, 0],
    [5.1, 0, 0.1, 0.9, 0.5, 1.75, 0],
    [5.18, 0, 0.05, 1, -0.6, 1.5, 0],
    [E2, 0, 0, -0.55, -1.45, 1.57, 0],
    [E3 - 0.03, 0, 0, -0.55, -1.45, 1.57, 0],
    [5.5, 0, 0, 0.2, 0.15, 1.35, 0],
    [5.58, -0.08, 0, 0.36, 0.2, 1.45, 0],
    [5.63, -0.15, 0.02, 0.3, 0.25, 1.4, 0],
    [5.7, -0.26, 0.02, 0.42, 0.25, 1.5, 0],
    [5.74, -0.32, 0.03, 0.36, 0.3, 1.45, 0],
    [5.81, -0.45, 0.03, 0.48, 0.3, 1.5, 0],
    [5.92, -0.6, 0.05, 0.55, 0.35, 1.5, 0],
    [6.05, -0.4, 0.05, 0.7, 0.2, 1.5, 0],
    [6.2, 1.2, 0.5, 2.7, -4, 1.2, 0],
    [6.45, 4.5, 0.6, 1.9, -9, 0.8, 0],
    [6.6, 6.2, 0.5, 0.2, -12, 0.4, 0],
    [H1, 7.6, 0.4, 0.9, -15, 0.2, 0],
    [-(H1 + 0.001), 7.6, 0, 0, 0, 0, 0],
    [-(I1 + 0.001), away, 0, 0, 0, 0, 0],
    [I1 + 0.12, away + 0.06, 0, 0.3, 0.12, 0, 0],
    [J1, away + 0.1, 0, 0.42, 0.2, 0, 0],
  ]);
  const crashD = t < J1 ? fd : lerp(away, land, flight);
  // (Over the lens, then down head first; stuck there; and over onto his side.)
  const over = t < J1 ? [fe, fh, fspin, froll, fturn] : t < K1 ? [-1.3 * Math.sin(flight * Math.PI) - 0.6 * flight, 0.42 + 2.3 * Math.sin(flight * Math.PI * 0.8) - 1.5 * flight, 0.2 - 9.62 * flight, 0, 0] : glide(t, [
    [K1, -0.6, -0.15, Math.PI, 0, 0],
    [K1 + 0.32, -0.6, -0.1, Math.PI - 0.15, 0.1, 0],
    [K1 + 0.55, -1, 0.5, Math.PI + 1.1, 0.5, 0.3],
    [K2, -1.7, -0.6, Math.PI * 1.8, 1.25, 0.6],
    [K2 + 0.18, -1.9, -0.4, Math.PI * 1.93, 1.45, 0.75],
    [K2 + 0.36, -2, -0.66, TAU, 1.57, 0.8],
  ]);
  const further = t < K1 ? 0 : 2.6 * easeOut(seg(K1 + 0.32, K2 + 0.36));
  const his: Beat[] = [
    [0, WARY],
    [A4 - 0.02, WARY],
    [A4 + 0.07, ROCKED],
    [B1 - 0.1, ROCKED],
    [B1, DAZED, 'cut'],
    [2.42, DAZED],
    [2.47, WRUNG_L],
    [2.6, WRUNG_L],
    [2.66, DOUBLED],
    [2.78, DOUBLED],
    [2.84, WRUNG_R],
    [2.98, { ...DOUBLED, lean: 0.8 }],
    [C1, { ...DOUBLED, lean: 0.9 }, 'cut'],
    [3.25, DOUBLED],
    [3.42, DOUBLED],
    [3.49, ROCKED],
    [3.7, DAZED],
    [3.82, DAZED],
    [3.88, WRUNG_L],
    [4.0, { ...DOUBLED, lean: 0.9 }],
    [4.11, { ...DOUBLED, lean: 0.8 }],
    [4.17, WRUNG_R],
    [4.34, { ...DOUBLED, tip: 0.3 }],
    [4.42, DOUBLED],
    [D3, FLUNG],
    [4.66, FLUNG],
    [4.74, FOLDED],
    [4.88, FOLDED],
    [E1, LIMP],
    [5.09, FOLDED],
    [5.18, FLUNG],
    [E2, SPREAD],
    [E3, SPREAD],
    [5.56, LIMP],
    [6.0, LIMP],
    [6.08, FOLDED],
    [6.3, SPREAD],
    [H1, FLUNG],
    [I1, { ...FOLDED, lean: 0.75, nod: 0.6, r: [-0.4, -0.5, 0.7], l: [0.4, -0.6, 0.6], rf: [-0.25, -0.92, 0.2], lf: [0.25, -0.92, 0.1] }, 'cut'],
    [J1, { ...FOLDED, lean: 0.95, nod: 0.6, r: [-0.4, -0.5, 0.75], l: [0.4, -0.6, 0.7], rf: [-0.25, -0.88, 0.35], lf: [0.25, -0.9, 0.2] }],
    [J1 + 0.1, FLUNG],
    [K1 - 0.05, SPREAD],
    [K1, { ...SPREAD, lean: 0.5, nod: 0.9, rf: [-0.4, -0.85, 0.2], lf: [0.35, -0.6, 0.6] }],
    [K1 + 0.4, { ...SPREAD, lean: 0.6, nod: 0.9, rf: [-0.45, -0.7, 0.5], lf: [0.4, -0.85, 0.2] }],
    [K2, SPREAD],
    [K2 + 0.4, CURLED],
  ];
  each((v, i) => {
    v.u.yaw = c.yaw + Math.PI;
    // (Struck this often, the flash of each blow would keep him white all through it.)
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (on(0)) actOn(v, 'Idle', DUR, true);
    if (i === 0) {
      const dd = crashD + further;
      const x = PX(dd, over[0]);
      const z = PZ(dd, over[0]);
      // (Even one of the great goes with it; and gets up again after, if there's anything left of him.)
      (v.big ? seize : hold)(v, x, 0, z);
      const rise = v.big ? easeOut(seg(DUR - 0.65, DUR - 0.1)) : 0;
      v.spin = lerp(over[2], TAU, rise);
      // (Shaken by each palm while they're coming fast.)
      const shiver = close && t < G0 ? (rnd(Math.floor(t * 30), 3) - 0.5) * 0.05 : 0;
      // (Off the ground, the bigger he is the more of him there is over where he's held: he's held lower for it.)
      const low = 0.5 * (size - 1) * seg(D3, 4.6) * (1 - seg(6.05, 6.3)) * Math.min(1, Math.max(0, over[1] / 0.3));
      v.y = ground(x, z) - low + over[1] * (over[1] > 0 ? 1 : size) * (1 - rise) + shiver;
      v.roll = over[3] * (1 - rise);
      v.u.yaw += over[4];
      v.stance = flow(t, v.big ? [...his, [DUR - 0.65, CURLED], [DUR - 0.1, ON_A_KNEE]] : his);
      v.bare = t > A4;
    } else if (t < I1) {
      // (Standing back on the far side of it, out of the way of the two of them.)
      const x = PX(0.5 + 1.1 * (i % 3), 1.7 + 0.75 * i);
      const z = PZ(0.5 + 1.1 * (i % 3), 1.7 + 0.75 * i);
      hold(v, x, 0, z);
      v.stance = WARY_ALL;
    } else {
      // The rest are in the way of the last one, and go with him.
      const k = easeOut(seg(J1 + 0.03 * i, K1 + 0.25));
      const s = (i % 2 ? 1 : -1) * (2.1 + 0.95 * Math.ceil(i / 2)) * v.u.def.scale;
      const x = PX(lerp(away - 0.6 - 0.5 * (i % 3), land - 3 - (i % 3), k), s * (1 + 0.25 * k));
      const z = PZ(lerp(away - 0.6 - 0.5 * (i % 3), land - 3 - (i % 3), k), s * (1 + 0.25 * k));
      hold(v, x, 0, z, false, -k * (Math.PI * 1.5 + (i % 2) * TAU));
      v.y = ground(x, z) + 2.4 * Math.sin(k * Math.PI) - 0.55 * v.u.def.scale * k * k * k;
      v.stance = flow(t, THEIRS);
    }
  });
  const fx = f0 ? vx(f0) : ox;
  const fz = f0 ? vz(f0) : oz;
  const fy = f0 ? (f0.big ? g0 : f0.y) : g0;
  const chest = fy + 1.05 * size;

  // ---- What a palm does: blue force splashing off the far side of where it lands.
  const splash = (x: number, y: number, z: number, s: number, dx: number, dy: number, dz: number, salt: number) => {
    // (A burst no bigger than the hand where it's struck him, so that's seen; the rest of it behind him.)
    card({ book: 'blast', x: x + dx * 0.75, y: y + dy * 0.75, z: z + dz * 0.75, size: s * 1.4, life: 0.36, color: PALM, hot: 0.35, rot: rnd(salt, 4) * TAU, vx: dx * 2, vy: dy * 2, vz: dz * 2 });
    card({ tile: 'flare', x, y, z, size: s * 0.6, life: 0.1, color: PALM_CORE, hot: 1 });
    card({ tile: 'wisp', x: x + dx * 0.95, y: y + dy * 0.95, z: z + dz * 0.95, size: s, grow: 1.7, life: 0.4, color: PALM, hot: 0.3, body: 0.5, rot: rnd(salt, 5) * TAU, vx: dx * 3, vy: dy * 3 + 0.6, vz: dz * 3 });
    sparks(x, y, z, 9, 5, { life: 0.4, size: 0.15, color: PALM_CORE, fadeTo: PALM, gravity: 1, drag: 2.5 });
    light(x, y, z, 2.2, 5, 0.12, PALM);
  };
  const count = (n: number) => {
    if (f0) for (let i = 0; i < n; i++) tap(f0, 0.006);
  };
  const thump = (n: number, heavy = false) => {
    count(n);
    sound(heavy ? 'hit_heavy' : n % 2 ? 'hit' : 'hit_spell', fx, fz, 90, heavy ? 1 : 0.8);
  };
  /** The white stroke a hand leaves going round: about the caster, from `a0` through `span` (from the way they face). */
  const stroke = (slot: number, at: number, len: number, r: number, h: number, a0: number, span: number, tipped = 0, color = '#ffffff') => {
    if (t < at || t > at + len) return;
    const k = seg(at, at + len);
    const a = c.yaw + a0 + span * easeOut(Math.min(1, k * 1.7));
    const y = up(h);
    ribbon(slot, px, y, pz, px + Math.sin(a) * r, y + tipped * Math.sin(a - c.yaw), pz + Math.cos(a) * r, -span * 0.85 * (1 - 0.5 * k), 0.26, 0.85 * (1 - k * k), color, 0, 1, 0);
  };

  // ---- 0: blue fire low about their feet, crouched. The light goes, and the hands go round.
  if (on(0)) {
    act('Idle', DUR, true);
    sound('charge', px, pz, 90, 1);
    sound('cast_light', px, pz, 90, 1);
    shock(px, pz, 6, 0.4, 0, PALM, 'ring');
  }
  if (t < 0.62) light(px, gp + 0.4, pz, 2.5 * (1 - seg(0.3, 0.62)), 6, 0.08, PALM);
  // (The fire keeps to the ground, low about the feet, embers skimming out from it: nothing up round the body.)
  if (t < A3 && Math.floor(t * 20) !== Math.floor((t - st.dt) * 20)) {
    const i = Math.floor(t * 20);
    for (let n = 0; n < 3; n++) {
      const a = i * 2.4 + n * 2.1;
      const r = 0.55 + rnd(i, n + 40) * 0.3;
      const x = px + Math.sin(a) * r;
      const z = pz + Math.cos(a) * r;
      card({ book: 'fire', loop: 30, phase: Math.floor(rnd(i, n + 50) * 30), x, y: ground(x, z), z, size: 0.45 + rnd(i, n + 60) * 0.25, tall: 0.9, life: 0.3, face: 'stand', color: PALM, hot: 0.4, alpha: 0.7 });
    }
    sparks(px, gp + 0.08, pz, 2, 3, { life: 0.3, size: 0.06, color: PALM_CORE, fadeTo: PALM, gravity: 3, drag: 2 }, true);
  }
  // (Blue at the low hand, waiting.)
  if (t > A2 && t < A3 + 0.1 && Math.floor(t * 30) % 2 === 0) {
    const hx = px + sx * 0.75;
    const hz = pz + cz * 0.75;
    card({ book: 'fire', loop: 30, phase: Math.floor(t * 30) % 30, x: hx, y: gp + 0.02, z: hz, size: 0.7, tall: 1.5, life: 0.2, face: 'stand', color: PALM, hot: 0.5 });
    light(hx, gp + 0.4, hz, 1.6, 4, 0.08, PALM);
  }
  if (t > 0.6 && t < 1.05) {
    stroke(20, 0.62, 0.24, 0.85, 0.75, -1.8, 3.6, 0, PALM);
    stroke(21, 0.84, 0.2, 0.9, 0.5, 1.8, -3.6, 0, PALM);
  }
  // 1.42: off the ground, and in; 1.75: the first palm lands, and holds, the world streaking away from it.
  if (on(A3)) {
    sound('dive', px, pz, 100, 1);
    card({ tile: 'puffRing', x: px, y: gp + 0.1, z: pz, size: 1, grow: 4, life: 0.4, face: 'ground', color: PALM, hot: 0.4 });
  }
  if (t > A3 && t < A4) {
    lines(0.6);
    // (A streak of light after them.)
    streak(px - sx * 1.5, up(0.4), pz - cz * 1.5, px, up(0.5), pz, 0.09, 0.14, PALM);
  }
  if (on(A4)) {
    frame(0.05, '#ffffff');
    flash(0.5);
    shake(0.7);
  }
  if (t > A4 && t < B1 - 0.05) {
    lines(1);
    punch(0.35);
    if (Math.floor(t * 30) % 3 === 0) card({ tile: 'burst', x: PX(-0.2), y: chest, z: PZ(-0.2), size: 6, grow: 1.3, life: 0.14, color: '#fff7d8', hot: 0.6, alpha: 0.4, rot: rnd(Math.floor(t * 30), 8) * TAU });
  }
  // ---- Each palm, where it lands: the force of it goes on through him, out of the far side.
  BLOWS.forEach((b, i) => {
    if (!on(b.at)) return;
    const [md, me, mh] = mark(b);
    const heavy = b.s > 1.3;
    thump(b.n, heavy);
    if (i) shake(heavy ? 0.6 : 0.28);
    const [cf, sf] = [Math.cos(b.face), Math.sin(b.face)];
    // (On the way it's struck; up, from underneath; and down.)
    const dy = b.by[0] === 'd' || b.by === 'slam' ? -0.8 : b.by[0] === 'u' || b.by === 'rising' ? 1 : i === 5 || i === 8 ? 0.6 : 0.1;
    const flat = Math.abs(dy) > 0.7 ? 0.35 : 0.9;
    splash(PX(md, me), g0 + mh, PZ(md, me), b.s, (sx * cf + qx * sf) * flat, dy, (cz * cf + qz * sf) * flat, 10 + i);
  });
  // 2.27: four, close beside them.
  stroke(20, 2.3, 0.18, 1, 0.62, -2.2, 3.4, 0.2);
  stroke(21, 2.5, 0.16, 1, 0.55, 1.6, -3, -0.2);
  stroke(20, 2.86, 0.18, 1.05, 0.6, -1.8, 3.4, 0.25);
  // 3.07: eight: he's bent double; they come by with both arms out, white strokes trailing after the hands.
  stroke(20, 3.24, 0.36, 1.35, 0.55, -2.4, 4.6, 0.3);
  stroke(21, 3.34, 0.36, 1.2, 0.72, 2.6, -4.8, -0.35);
  stroke(22, 3.46, 0.3, 1.5, 0.45, -1.4, 3.8, 0.15);
  if (on(3.22)) sound('swing', px, pz, 60, 1);
  // 3.72: sixteen: low, from their right; low, from their left; and from the right again, and he's off his feet.
  for (const [at, s] of [[3.74, -1], [4.03, 1], [4.32, -1]] as const) {
    if (!on(at)) continue;
    // (A streak along the ground as they come in, and dust off their heels.)
    streak(PX(-0.3, s * 5), g0 + 0.7, PZ(-0.3, s * 5), PX(-0.3, s * 1.2), g0 + 0.7, PZ(-0.3, s * 1.2), 0.1, 0.16, '#ffffff');
    card({ tile: 'puff', smoke: true, x: PX(-0.3, s * 2.2), y: g0 + 0.25, z: PZ(-0.3, s * 2.2), size: 1, grow: 2, life: 0.6, color: DUST, alpha: 0.5 });
    sound('swing', fx, fz, 60, 0.8);
  }
  // 4.5: in the air, and struck wherever he is.
  stroke(20, 4.56, 0.22, 1.35, 0.75, 1.5, -3.6, 0.5);
  stroke(21, 4.64, 0.2, 1.2, 0.95, -1.6, 3.4, 0.4);
  stroke(22, 4.8, 0.2, 1.4, 0.6, 1.4, -3.6, -0.4);
  // Driven down from above, into the ground; and up off it, all the way to the lens.
  if (on(E2)) {
    shake(1);
    crater(PX(0), PZ(0), 1.2);
    shock(PX(0), PZ(0), 7, 0.45, 0, '#e8dcc4', 'puffRing');
    sparks(PX(0), g0 + 0.3, PZ(0), 20, 6, { life: 0.8, size: 0.22, color: DUST, fadeTo: '#5a4c38', gravity: 12, drag: 0.6 });
    sound('slam', fx, fz, 110, 1);
  }
  if (on(6.05)) {
    shake(0.8);
    flash(0.25);
    sound('cast_wind', px, pz, 100, 1);
  }
  stroke(20, 5.95, 0.3, 1.2, 0.6, 1.2, -3.2, 0.9, PALM);
  if (on(6.6)) {
    card({ tile: 'puff', smoke: true, x: PX(6.2, 0.5), y: ground(PX(6.2), PZ(6.2)) + 0.4, z: PZ(6.2, 0.5), size: 1.6, grow: 2.2, life: 0.8, color: DUST, alpha: 0.6 });
    sound('slam', PX(6.2), PZ(6.2), 80, 0.7);
  }
  // ---- 6.75: the last palm, against a burning sky.
  if (on(H1)) {
    flash(0.35);
    sound('charge', px, pz, 120, 1);
  }
  if (t > H1 && t < I1) lines(0.35);
  if (on(H3)) {
    flash(0.25);
    sound('dive', px, pz, 120, 1);
  }
  if (t > H1 && t < I1) {
    const s = t < H2 ? [-3, 0.4, 0.5] : t < H3 ? [-3, 0.3, 0.8] : [-1.4, 3, 0.5];
    // (The sun of it, off behind the shoulder; behind the palm, once it's out.)
    prop(0, 'sunburst', px + sx * s[0] + qx * s[1], up(s[2]), pz + cz * s[0] + qz * s[1], 1, 1, '#ff8c1e');
  }
  // ---- 7.78: it lands. A splash of blue, a line of light out of his back, and the air driven through after it.
  const tx = PX(away - 0.1);
  const tz = PZ(away - 0.1);
  const gA = ground(tx, tz);
  const ty = gA + 1.15 * size;
  if (on(I1 + 0.05)) {
    flash(0.6);
    shake(1);
    wham(0.9, PALM_CORE);
    splash(tx, ty, tz, 3, sx * 0.5, 0.4, cz * 0.5, 80);
    sound('hit_heavy', tx, tz, 130, 1);
    sound('cast_wind', tx, tz, 130, 1);
  }
  if (t > I1 + 0.04 && t < J1 + 0.5) {
    const k = seg(I1 + 0.04, I1 + 0.4);
    const out = 1 - seg(J1 - 0.15, J1 + 0.45);
    // (First the blue of it, full; then the wind, a hollow of it round the two of them.)
    if (t < I1 + 0.42) propTo(1, 'gale', tx - sx * 0.4, ty, tz - cz * 0.4, tx + sx * 1.4, ty, tz + cz * 1.4, 5.4 * easeOut(k), 0.95 * (1 - k * k), PALM).k = 0.9;
    const w = propTo(2, 'gale', tx - sx * 1.6, ty + 0.1, tz - cz * 1.6, tx + sx * 3.4, ty + 0.3, tz + cz * 3.4, 6.2 + 1.6 * seg(I1, J1), 0.85 * out, '#eef4fa');
    w.h = seg(I1 + 0.12, I1 + 0.5);
    if (w.h >= 1) w.h = 1;
    const beam = (1 - seg(I1 + 0.55, J1 - 0.05)) * seg(I1 + 0.05, I1 + 0.14);
    if (beam > 0) {
      propTo(3, 'beam', tx, ty, tz, tx + sx * 7 - qx * 4.4, ty + 4.6, tz + cz * 7 - qz * 4.4, 0.2 * beam + 0.04, beam, PALM);
      if (Math.floor(t * 30) % 2 === 0) sparks(tx + sx * 0.6, ty + 0.3, tz + cz * 0.6, 3, 3, { life: 0.5, size: 0.14, color: PALM_CORE, fadeTo: PALM, gravity: 0, drag: 1.5 });
    }
    light(tx, ty, tz, 3 * out, 12, 0.08, PALM);
  }
  // (The rest of them, uncounted till now: they all land at once.)
  if (t > I1 && t < J1) beats(I1 + 0.1, J1 - 0.1, 16, () => count(2));
  // ---- 8.68: it lets go: he's carried off over the lens, a gale along the ground after him.
  if (on(J1)) {
    flash(0.3);
    shake(1.2);
    wham(1.2, PALM_CORE);
    sound('explosion', tx, tz, 140, 0.9);
    sound('cast_wind', tx, tz, 140, 1);
    shock(tx, tz, 26, 0.7, 0, '#eef4fa', 'puffRing');
  }
  if (t > J1 && t < J1 + 0.75) beats(J1, J1 + 0.6, 26, (i) => {
    const s = (i % 2 ? 1 : -1) * (0.8 + rnd(i, 90) * 3);
    const f = 1 + rnd(i, 91) * 3;
    const x = PX(away + f, s);
    const z = PZ(away + f, s);
    const v = 12 + rnd(i, 92) * 10;
    card({ tile: 'puff', smoke: true, x, y: ground(x, z) + 0.3, z, size: 1.6, grow: 2.6, life: 0.65, color: '#e6edf4', alpha: 0.5, vx: sx * v + qx * s * 1.6, vy: 0.6 + Math.abs(s) * 0.5, vz: cz * v + qz * s * 1.6, spin: s });
    if (i % 3 === 0) streak(x, ground(x, z) + 0.2 + rnd(i, 93) * 1.4, z, x + sx * 5 + qx * s * 0.6, ground(x, z) + 0.6 + rnd(i, 94) * 2, z + cz * 5 + qz * s * 0.6, 0.05, 0.25, '#ffffff');
  });
  // ---- 9.2: head first into the ground, which stands up round him.
  const kx = PX(land, -0.6);
  const kz = PZ(land, -0.6);
  if (on(K1)) {
    flash(0.3);
    shake(1.4);
    crater(kx, kz, 3);
    each((v, i) => {
      chip(v, 0.15);
      if (i === 0) hitFx(kx, ground(kx, kz) + 0.5, kz, 2.2, PALM_CORE);
    });
    shock(kx, kz, 18, 0.7, 0, '#d8ccb4', 'puffRing');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      card({ tile: 'puff', smoke: true, x: kx + Math.sin(a) * 1.2, y: ground(kx, kz) + 0.6, z: kz + Math.cos(a) * 1.2, size: 2.2, grow: 2.4, life: 1.6, delay: i * 0.02, color: DUST, alpha: 0.7, vx: Math.sin(a) * 2, vy: 1.6, vz: Math.cos(a) * 2, spin: 0.4 });
      card({ tile: 'debris', x: kx, y: ground(kx, kz) + 0.8, z: kz, size: 1.1, life: 1, color: '#6a5c48', body: 1, hot: 0, vx: Math.sin(a) * 5, vy: 6 + rnd(i, 96) * 4, vz: Math.cos(a) * 5, spin: 4 });
    }
    sparks(kx, ground(kx, kz) + 0.4, kz, 40, 10, { life: 1, size: 0.3, color: '#cdbb98', fadeTo: '#5a4c38', gravity: 14, drag: 0.5 });
    sound('slam', kx, kz, 140, 1);
    sound('explosion', kx, kz, 140, 0.8);
  }
  if (t > K1) {
    const k = easeOut(seg(K1, K1 + 0.1));
    for (let i = 0; i < 9; i++) {
      const a = c.yaw + Math.PI + (i / 8 - 0.5) * 4.4;
      const r = 1.1 + rnd(i, 97) * 0.9;
      const x = kx + Math.sin(a) * r;
      const z = kz + Math.cos(a) * r;
      propTo(8 + i, 'crag', x, ground(x, z) - 0.25, z, x + Math.sin(a), 0, z + Math.cos(a), 0.75 + rnd(i, 98) * 0.6, 1, '#8a7c66').h = (0.9 + rnd(i, 99) * 1.3) * k;
    }
  }
  if (on(K2)) {
    sound('slam', fx, fz, 90, 0.7);
    card({ tile: 'puff', smoke: true, x: fx, y: ground(fx, fz) + 0.3, z: fz, size: 1.6, grow: 2, life: 0.9, color: DUST, alpha: 0.5 });
  }
  if (on(DUR - 0.75)) each((v) => finish(v, 0.6));
  if (on(DUR - 0.05)) each((v) => fling(v, tx, tz, 0.5, 0.5));

  // ---- The shots.
  const side = -1; // (from the caster's right, so that they go from left to right across it)
  if (t < A4) {
    // Both of them, small, from the side; it goes in with them.
    const k = sm(seg(A3, A4));
    const m = lerp(-2.6, -0.7, k);
    const far = lerp(6.4, 5.2, k);
    camAt(PX(m - 0.5, side * far), g0 + 1.5, PZ(m - 0.5, side * far), PX(m, 0), g0 + 1.2, PZ(m, 0), 8);
    key(1.4, '#dff0ff', 9);
  } else if (t < B1) {
    const k = seg(A4, B1);
    camAt(PX(-0.7, side * lerp(4.2, 3.7, k)), g0 + 0.8, PZ(-0.7, side * lerp(4.2, 3.7, k)), PX(-0.3, 0), g0 + 1.15, PZ(-0.3, 0), 6, -0.06);
    key(2.6, '#fff6dc', 7);
  } else if (t < C1) {
    // Low, by the foe's hip and looking up past him at them.
    const k = seg(B1, C1);
    camAt(PX(1.35 - 0.3 * k, 1.9), g0 + 0.55, PZ(1.35 - 0.3 * k, 1.9), PX(-0.35, -0.1), g0 + 1.2, PZ(-0.35, -0.1), 14, 0.07);
    key(2.6, '#e8f4ff', 6);
  } else if (t < E1) {
    // From behind where they were: him, facing us, and them crossing in front.
    const k = sm(seg(C1, 3.75));
    const b = lerp(2.3, 4.1, k);
    camAt(PX(-b, -0.35), g0 + lerp(1.0, 0.85, k), PZ(-b, -0.35), PX(0, -0.1), g0 + lerp(1.0, 1.1, k) + 0.35 * seg(4.42, 4.6), PZ(0, -0.1), 10, 0.03);
    key(2.2, '#e8f4ff', 6);
  } else if (t < G0 - 0.06) {
    const k = sm(seg(E3, G0 - 0.1));
    camAt(PX(-lerp(3.9, 3.0, k), -0.2), g0 + 0.75, PZ(-lerp(3.9, 3.0, k), -0.2), PX(0, 0), g0 + lerp(1.05, 1.35, k), PZ(0, 0), 10, -0.03);
    key(2.2, '#e8f4ff', 6);
  } else if (t < H1) {
    // Close behind them, on the right of it; him, away down the field.
    const k = sm(seg(6.05, 6.5));
    camAt(PX(-lerp(2.7, 2.4, k), lerp(0.1, 0.75, k)), g0 + 1.0, PZ(-lerp(2.7, 2.4, k), lerp(0.1, 0.75, k)), PX(2, lerp(-0.1, 0.45, k)), g0 + 1.35, PZ(2, lerp(-0.1, 0.45, k)), 12, 0.05);
    key(2.2, '#e8f4ff', 6);
  } else if (t < H2) {
    // The burning sky: all of them, drawn back...
    const k = easeOut(seg(H1, H2));
    camAt(px + sx * lerp(2.9, 1.7, k) - qx * lerp(1.4, 0.8, k), up(lerp(0.3, 0.5, k)), pz + cz * lerp(2.9, 1.7, k) - qz * lerp(1.4, 0.8, k), px, up(lerp(0.52, 0.6, k)), pz, 6, lerp(0.14, 0.05, k));
    key(4, '#fff0d8', 7);
  } else if (t < H3) {
    // ...the face, and along the arm...
    const k = sm(seg(H2, H3));
    camAt(px + sx * lerp(1.45, 1.2, k) + qx * lerp(-0.5, -1.15, k), up(lerp(0.52, 0.5, k)), pz + cz * lerp(1.45, 1.2, k) + qz * lerp(-0.5, -1.15, k), px - qx * 0.3 * k, up(lerp(0.6, 0.55, k)), pz - qz * 0.3 * k, 2, -0.04);
    key(4, '#fff0d8', 7);
  } else if (t < I1) {
    // ...and the palm, out, the sun behind it.
    const k = easeOut(seg(H3, I1));
    camAt(px + sx * lerp(1.7, 1.9, k) - qx * lerp(1.3, 1.9, k), up(0.36), pz + cz * lerp(1.7, 1.9, k) - qz * lerp(1.3, 1.9, k), px + sx * 0.35, up(0.53), pz + cz * 0.35, 4, -0.05);
    key(4, '#fff0d8', 7);
  } else if (t < K1 - 0.06) {
    // From behind him, low and well back, the two of them to the right of it.
    const k = seg(I1, J1);
    const b = lerp(7.4, 6.8, k);
    const ex = PX(away + b, -0.9);
    const ez = PZ(away + b, -0.9);
    camAt(ex, Math.max(ground(ex, ez) + 0.55, gA + 0.5), ez, PX(away, -1.7), gA + 1.9, PZ(away, -1.7), 6, 0.05);
    key(1.6, '#e8f4ff', 9);
  } else {
    // Beyond where he comes down, looking back up the field to where they stand.
    const k = sm(seg(K1 + 0.5, K2 + 0.6));
    const ex = PX(land + lerp(5.4, 6.4, k), lerp(1.9, -0.2, k));
    const ez = PZ(land + lerp(5.4, 6.4, k), lerp(1.9, -0.2, k));
    camAt(ex, ground(ex, ez) + lerp(1.3, 1.7, k), ez, PX(land - 1, lerp(-0.4, -0.4, k)), ground(kx, kz) + lerp(1.0, 1.2, k), PZ(land - 1, -0.4), 8, 0);
    key(1.4, '#fff4e0', 8);
  }
}

const WARY_ALL = flow(0, [[0, WARY]]);
const THEIRS: Beat[] = [
  [0, DAZED],
  [J1, DAZED],
  [J1 + 0.12, FLUNG],
  [K1, SPREAD],
  [K2, CURLED],
];

defineMove('hundredpalms', 'Hundredfold Palms', hundredpalms, DUR, 14, 9);
setBlast('hundredpalms', 16);
