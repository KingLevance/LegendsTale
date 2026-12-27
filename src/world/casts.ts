/* How a mage casts. There were four clips for seventy spells: the arms went up, or out, and the rest of him stood and watched.
   Here every spell's thrown, called up, struck into the ground, drawn out of the air or held against its own push, by the whole
   of him, and each to its own time: `at` is when the thing itself happens (when the bolt goes, the lance flies, the blade falls:
   it's the spell's script that says), and nothing here may move that.

   What he fires with a staff all day is quicker than any of them, and it's gone the moment he asks: so there's no winding up for
   it, only the going: he's out behind it already, and the recoil brings him back. */
import type { Cut } from './cuts';
import type { Stance, Three } from './stance';

type P = Partial<Stance>;
const pose = (drop: number, hip: number, twist: number, lean: number, r: Three, rt: Three, l: Three, more: P): P => ({ drop, hip, twist, lean, look: Math.max(-1.1, Math.min(1.1, -0.8 * (twist + hip))), r, rt, l, ...more });
const SQUARE: P = { rf: [-0.34, 0, -0.06], lf: [0.32, 0, 0.12] };
const RIGHT: P = { rf: [-0.28, 0, 0.44], lf: [0.34, 0, -0.42], lb: 0.5 };
const RIGHT_DEEP: P = { rf: [-0.3, 0, 0.62], lf: [0.36, 0, -0.62], lb: 0.75 };
const LEFT: P = { rf: [-0.34, 0, -0.42], lf: [0.3, 0, 0.42], rb: 0.5 };
const LEFT_DEEP: P = { rf: [-0.36, 0, -0.62], lf: [0.32, 0, 0.56], rb: 0.75 };
const TOES: P = { rf: [-0.3, 0, -0.04], lf: [0.3, 0, 0.1], rb: 0.6, lb: 0.6 };
const BACK: P = { rf: [-0.36, 0, -0.4], lf: [0.26, 0, 0.3], lb: 0.35 };

// What he fires: a thrust, one flung out to the right, and one brought back across.
const JAB: P = pose(0.26, 0.2, 0.42, 0.26, [-0.02, 0.06, 0.98], [0.02, 0.2, 0.98], [0.62, -0.24, -0.5], RIGHT);
const JAB_ROCK: P = pose(0.2, 0.08, 0.16, -0.04, [-0.12, 0.2, 0.8], [0.02, 0.74, 0.68], [0.52, -0.42, -0.2], { ...RIGHT, rb: -0.15, lb: 0.25 });
const JAB_REST: P = pose(0.18, 0.06, 0.14, 0.06, [-0.22, -0.06, 0.78], [0.06, 0.72, 0.7], [0.46, -0.6, 0], { rf: [-0.3, 0, 0.32], lf: [0.32, 0, -0.26], lb: 0.2 });
const FLICK: P = pose(0.26, -0.2, -0.24, 0.2, [-0.32, 0.08, 0.93], [-0.12, 0.2, 0.97], [0.36, -0.2, 0.62], LEFT);
const FLICK_ROCK: P = pose(0.22, -0.26, -0.5, -0.02, [-0.7, 0.16, 0.58], [-0.62, 0.52, 0.58], [0.3, -0.24, 0.66], { ...LEFT, rb: 0.2, lb: -0.12 });
const FLICK_REST: P = pose(0.18, -0.14, -0.26, 0.05, [-0.56, -0.12, 0.6], [-0.3, 0.76, 0.56], [0.38, -0.5, 0.36], { rf: [-0.32, 0, -0.28], lf: [0.3, 0, 0.32], rb: 0.2 });
const CHOP: P = pose(0.34, 0.2, 0.3, 0.38, [-0.02, -0.02, 0.98], [0.06, -0.06, 0.99], [0.7, -0.1, -0.4], RIGHT_DEEP);
const CHOP_ROCK: P = pose(0.32, 0.16, 0.5, 0.16, [0.18, -0.16, 0.88], [0.4, 0.34, 0.84], [0.66, -0.26, -0.3], RIGHT_DEEP);
const CHOP_REST: P = pose(0.2, 0.1, 0.24, 0.08, [-0.1, -0.2, 0.78], [0.2, 0.7, 0.68], [0.5, -0.56, -0.05], RIGHT);

// Thrown: back past his ear, and out after it.
const COCKED: P = pose(0.24, -0.35, -0.62, -0.14, [-0.62, 0.42, -0.3], [-0.2, 0.86, -0.46], [0.3, 0.2, 0.86], BACK);
const THROWN: P = pose(0.36, 0.28, 0.5, 0.42, [0.02, 0.1, 0.98], [0.04, 0.12, 0.99], [0.6, -0.26, -0.6], RIGHT_DEEP);
const FOLLOWED: P = pose(0.38, 0.28, 0.66, 0.38, [0.26, -0.12, 0.86], [0.36, -0.04, 0.93], [0.62, -0.1, -0.62], RIGHT_DEEP);
// Called up: gathered in low, and flung up over his head with everything he has, onto his toes.
const STOOPED: P = pose(0.46, 0, -0.1, 0.5, [-0.34, -0.72, 0.44], [-0.2, -0.3, 0.92], [0.34, -0.72, 0.44], { ...SQUARE, rb: 0.3, lb: 0.3 });
const HEAVING: P = pose(0.24, 0, 0, 0.12, [-0.4, 0.1, 0.8], [-0.1, 0.6, 0.78], [0.42, 0.1, 0.8], SQUARE);
const CALLED: P = pose(-0.05, 0, 0.06, -0.2, [-0.36, 0.88, 0.2], [0.04, 0.98, 0.1], [0.42, 0.82, 0.24], TOES);
const HELD_UP: P = pose(0.06, 0, 0.04, -0.14, [-0.36, 0.84, 0.26], [0.06, 0.96, 0.2], [0.5, 0.66, 0.36], { ...SQUARE, rb: 0.15, lb: 0.15 });
/** ...and brought down in front of him: what's been called, called down. */
const POINTS: P = pose(0.34, 0.16, 0.3, 0.34, [-0.04, 0, 0.98], [0, -0.06, 0.99], [0.6, -0.3, -0.36], RIGHT_DEEP);
// Struck into the ground: the butt of it, in both hands.
const LIFTED: P = { ...pose(0.02, 0, -0.06, -0.12, [-0.12, 0.42, 0.72], [0, 0.99, 0.06], [0.16, 0.5, 0.72], TOES), both: 1, grip: 0.36 };
const STRUCK: P = { ...pose(0.5, 0, 0, 0.36, [-0.12, -0.42, 0.72], [0, 0.99, 0.12], [0.16, -0.24, 0.72], { rf: [-0.44, 0, -0.16], lf: [0.42, 0, 0.2] }), both: 1, grip: 0.36 };
const LEANT: P = { ...pose(0.42, 0, 0, 0.26, [-0.12, -0.34, 0.74], [0, 0.99, 0.1], [0.16, -0.16, 0.74], { rf: [-0.44, 0, -0.16], lf: [0.42, 0, 0.2] }), both: 1, grip: 0.36 };
// Held against its own push: both hands out, and dug in behind them.
const DRAWN_IN: P = pose(0.3, -0.18, -0.3, -0.12, [-0.4, -0.12, 0.16], [0, 0.5, 0.86], [0.36, -0.1, 0.2], BACK);
const PUSHING: P = pose(0.42, 0.02, 0.04, 0.34, [-0.16, 0.04, 0.96], [0.02, 0.1, 0.99], [0.2, 0.04, 0.95], LEFT_DEEP);
const STRAINS: P = pose(0.48, 0.02, 0.06, 0.2, [-0.18, 0.1, 0.84], [0.04, 0.2, 0.98], [0.22, 0.1, 0.84], { ...LEFT_DEEP, rf: [-0.36, 0, -0.68] });
// Drawn round out of the air, from one side to the other and in.
const REACHED: P = pose(0.28, -0.2, -0.55, 0.08, [-0.84, 0.3, 0.3], [-0.6, 0.6, 0.5], [0.1, 0.1, 0.86], RIGHT);
const DRAWS: P = pose(0.34, 0.1, 0.42, 0.16, [0.24, 0.36, 0.84], [0.5, 0.6, 0.6], [0.86, 0.1, 0.24], LEFT);
const WRUNG: P = pose(0.4, 0, 0, 0.22, [-0.14, -0.06, 0.62], [0.1, 0.8, 0.5], [0.16, 0.02, 0.62], LEFT);
// Given: a hand to his heart, and open.
const TO_HEART: P = pose(0.12, 0, -0.05, 0.16, [-0.3, -0.3, 0.52], [-0.05, 0.96, 0.2], [-0.02, -0.12, 0.42], SQUARE);
const OPENED: P = pose(0, 0, 0, -0.16, [-0.78, 0.34, 0.42], [-0.2, 0.96, 0.1], [0.8, 0.34, 0.42], { ...SQUARE, rb: 0.3, lb: 0.3 });
// One hand after the other, like somebody bringing in the drums.
const BEATS_R: P = pose(0.24, 0.1, 0.36, 0.2, [-0.06, 0.14, 0.96], [0.1, 0.2, 0.97], [0.56, 0.3, -0.1], RIGHT);
const BEATS_L: P = pose(0.24, -0.1, -0.36, 0.18, [-0.6, 0.36, -0.06], [-0.4, 0.86, 0.1], [0.06, 0.14, 0.96], RIGHT);
// Cut out of the air.
const WOUND: P = pose(0.3, 0.2, 0.66, 0.12, [0.5, 0.06, 0.5], [0.86, 0.2, -0.3], [0.5, -0.2, -0.3], RIGHT);
const SWEEPS: P = pose(0.34, -0.06, 0, 0.2, [-0.14, 0.04, 0.97], [-0.1, 0.06, 0.99], [0.6, -0.2, 0.1], RIGHT_DEEP);
const SWEPT: P = pose(0.32, -0.24, -0.55, 0.12, [-0.84, 0.1, 0.42], [-0.92, 0.16, 0.2], [0.5, -0.2, 0.5], RIGHT_DEEP);
// Down out of the sky: an arm to the side it comes from.
const CONDUCTS: P = pose(0.16, 0.05, 0.2, -0.1, [-0.2, 0.7, 0.62], [0.1, 0.8, 0.55], [0.8, 0.2, 0.2], RIGHT);

const GATHERS: P = { ...pose(0.2, -0.1, -0.2, -0.2, [-0.4, 0.78, 0.1], [0.1, 0.96, 0.24], [0.34, 0.5, 0.66], BACK) };
/** Over the top of a jump, knees up, and down at the ground between his feet. */
const ALOFT: P = pose(0.06, -0.1, -0.2, -0.2, [-0.4, 0.86, 0], [0.05, 0.9, -0.4], [0.6, 0.3, 0.4], { hang: 1, rf: [-0.2, -0.6, 0.1], lf: [0.2, -0.45, 0.34], rb: 0.8, lb: 0.4 });
const DOWNWARD: P = pose(0.1, 0.1, 0.2, 0.42, [-0.1, -0.24, 0.92], [0, -0.7, 0.7], [0.7, 0.26, -0.3], { hang: 1, rf: [-0.24, -0.62, -0.5], lf: [0.2, -0.5, 0.05], rb: 1, lb: 0.5 });

type Way = 'throw' | 'call' | 'drop' | 'strike' | 'push' | 'wring' | 'give' | 'beat' | 'sweep';
/** Each way of it: when the thing happens (`at`), and how long he's at it (`long`). Whatever happens at once has him there at
    once; anything that takes a moment gets drawn back for first. */
function cast(way: Way, at: number, long: number): Cut {
  const quick = at < 0.1;
  const end = Math.max(long, at + 0.24);
  const line: Cut['line'] = [];
  const to = (t: number, p: P) => line.push([line.length ? Math.max(line[line.length - 1][0] + 0.03, t) : 0, p]);
  const wound = (p: P, by = 0.6) => {
    to(0, p);
    if (!quick) to(at * by, p);
  };
  switch (way) {
    case 'throw':
      if (!quick) wound(COCKED, 0.62);
      to(quick ? 0 : at, THROWN);
      to(at + 0.1, FOLLOWED);
      to(end, FOLLOWED);
      break;
    case 'call':
      wound(quick ? HEAVING : STOOPED, 0.45);
      if (!quick) to(at * 0.76, HEAVING);
      to(Math.max(0.09, at), CALLED);
      to(Math.max(0.09, at) + 0.16, HELD_UP);
      to(end, HELD_UP);
      break;
    case 'drop':
      to(0, HEAVING);
      to(Math.min(0.14, at * 0.4), CALLED);
      to(at * 0.8, HELD_UP);
      to(at, POINTS);
      to(at + 0.12, POINTS);
      to(end, POINTS);
      break;
    case 'strike':
      if (!quick) wound(LIFTED, 0.55);
      to(quick ? 0 : at, STRUCK);
      to(at + 0.12, LEANT);
      to(end, LEANT);
      break;
    case 'push':
      if (!quick) wound(DRAWN_IN, 0.6);
      to(quick ? 0 : at, PUSHING);
      to(at + 0.16, STRAINS);
      to(end, STRAINS);
      break;
    case 'wring':
      to(0, REACHED);
      to(Math.max(0.12, at * 0.5), DRAWS);
      to(Math.max(0.24, at), WRUNG);
      to(end * 0.6, WRUNG);
      to(end, STRAINS);
      break;
    case 'give':
      to(0, TO_HEART);
      to(0.12, TO_HEART);
      to(0.34, OPENED);
      to(end, OPENED);
      break;
    case 'beat':
      to(0, BEATS_R);
      for (let t = 0.13, i = 0; t < end; t += 0.13, i++) to(t, i % 2 ? BEATS_R : BEATS_L);
      to(end + 0.1, CONDUCTS);
      break;
    case 'sweep':
      if (!quick) wound(WOUND, 0.6);
      to(quick ? 0 : at, SWEEPS);
      to(at + 0.08, SWEPT);
      to(end, SWEPT);
      break;
  }
  const last = line[line.length - 1];
  line.push([last[0] + 0.3, last[1]]);
  return { line, hit: Math.max(0.02, at), off: last[0], ease: 0.3, strain: way === 'push' || way === 'call' || way === 'wring' ? at + 0.15 : undefined };
}

/** The spells: how it's done, when it happens, and how long he's held by it. (No longer than the clips were.) */
const SPELLS = {
  firebolt: ['throw', 0, 0.3], frostshard: ['throw', 0, 0.3], spark: ['throw', 0, 0.26], fireball: ['throw', 0, 0.36], phoenix: ['throw', 0.28, 0.5], lightningstep: ['throw', 0, 0.26], tempestorb: ['push', 0.3, 0.55],
  meteor: ['drop', 0.55, 0.8], judgment: ['drop', 0.85, 1.05], downburst: ['drop', 0.75, 0.95], dawnsentinel: ['drop', 0.7, 0.9], reaperstoll: ['drop', 0.75, 1], starfall: ['drop', 0.6, 1.1], dawnlances: ['drop', 1.1, 1.3],
  icelance: ['throw', 0.28, 0.5], blizzard: ['call', 0.3, 0.8], supernova: ['call', 0.3, 1.5], absolutezero: ['call', 0.85, 1.2], stormwrath: ['call', 0.7, 1.1], thousandblades: ['call', 0.55, 1], nestofnight: ['call', 0.4, 1.2], eclipse: ['call', 0.8, 1.5], halo: ['call', 0.3, 0.9], hellgate: ['call', 0.6, 0.85],
  thunderclap: ['call', 0.16, 0.5], flamewave: ['strike', 0.1, 0.5], frostnova: ['strike', 0, 0.55], glacierpath: ['strike', 0, 0.5], earthenfangs: ['strike', 0, 0.5], quicksand: ['strike', 0, 0.7], worldshaker: ['strike', 0.06, 1.1], bulwark: ['strike', 0, 0.55], rampart: ['strike', 0, 0.5],
  arcaneorb: ['push', 0.24, 0.6], dragonbreath: ['push', 0.25, 1.6], prismray: ['push', 0.5, 1.9], frozencoffin: ['wring', 0.4, 1.3], singularity: ['wring', 0.3, 1.1], chronolock: ['wring', 0.4, 1.1], cyclone: ['wring', 0.3, 1.1], eyeofstorm: ['call', 0.2, 1.2], graspingdark: ['wring', 0.4, 1.1],
  mend: ['give', 0.3, 0.8], ward: ['give', 0.3, 0.7], sanctuary: ['give', 0.3, 1.1],
  volley: ['beat', 0, 0.52], winterspears: ['beat', 0, 0.8], chainlightning: ['beat', 0, 0.42],
  titansthrow: ['throw', 0.55, 0.85], nightpiercer: ['throw', 0.14, 0.5], galecrescent: ['sweep', 0, 0.26], vacuumblades: ['sweep', 0, 0.5],
} satisfies Record<string, [Way, number, number]>;
export type Spelt = keyof typeof SPELLS;
export type Cast = Spelt | `staff${0 | 1 | 2}` | `${'charge' | 'heavy' | 'air'}.staff`;

const fired = (a: P, b: P, c: P): Cut => ({ line: [[0, a], [0.05, a], [0.13, b], [0.28, c], [0.5, c]], hit: 0.03, off: 0.32, ease: 0.3 });
export const CASTS = {
  staff0: fired(JAB, JAB_ROCK, JAB_REST),
  staff1: fired(FLICK, FLICK_ROCK, FLICK_REST),
  staff2: fired(CHOP, CHOP_ROCK, CHOP_REST),
  // (Gathered over his head for as long as it's held; let go of with both hands, and leant on; and fired straight down from under
  // his own feet, off the ground.)
  'charge.staff': { line: [[0, HEAVING], [0.12, HEAVING], [0.4, GATHERS]], hit: 0.4 },
  'heavy.staff': { line: [[0, GATHERS], [0.04, GATHERS], [0.1, PUSHING], [0.2, STRAINS], [0.46, STRAINS], [0.7, STRAINS]], hit: 0.1, off: 0.46, ease: 0.34 },
  'air.staff': { line: [[0, ALOFT], [0.05, ALOFT], [0.12, DOWNWARD], [0.4, DOWNWARD], [0.6, DOWNWARD]], hit: 0.1, off: 0.36, ease: 0.3 },
  ...Object.fromEntries(Object.entries(SPELLS).map(([id, [way, at, long]]) => [id, cast(way as Way, at, long)])),
} as Record<Cast, Cut>;
