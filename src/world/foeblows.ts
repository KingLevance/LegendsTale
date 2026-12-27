/* How the rest of them fight: a soldier's blows, a warlord's, a mage's; and how anybody's rocked by one, caught on a shield or not.

   A soldier shows a blow for half a second or so before it lands (WINDUP_TIME in sim.ts), and that isn't to be changed: it's
   what there is to dodge by. The clips spent all of it swinging, so the blade drifted round and there was no telling when it
   would be there. Now he's drawn right back with it early, and held there, sinking into it; and then it all comes at once, in the
   last tenth of a second (see `tell` in characters.ts). What there is to see is the same length, and there's a good deal more
   of it.

   Whoever's further off is still swung by the clips: see drawUnit in scene.ts. */
import type { Cut } from './cuts';
import type { Stance, Three } from './stance';

type P = Partial<Stance>;
const pose = (drop: number, hip: number, twist: number, lean: number, r: Three, rt: Three, l: Three, more: P): P => ({ drop, hip, twist, lean, look: Math.max(-1.1, Math.min(1.1, -0.8 * (twist + hip))), r, rt, l, ...more });
const BACK: P = { rf: [-0.38, 0, -0.42], lf: [0.26, 0, 0.36], lb: 0.3 };
const RIGHT: P = { rf: [-0.3, 0, 0.52], lf: [0.36, 0, -0.5], lb: 0.6 };
const LEFT: P = { rf: [-0.36, 0, -0.46], lf: [0.3, 0, 0.44], rb: 0.6 };

// Over his head and down through whoever's there.
const CHOP0: P = pose(0.16, -0.24, -0.5, -0.24, [-0.44, 0.76, -0.12], [-0.1, 0.5, -0.86], [0.3, 0.06, 0.8], BACK);
const CHOP1: P = pose(0.24, 0.06, 0, 0.14, [-0.16, 0.6, 0.7], [-0.06, 0.88, 0.46], [0.46, -0.1, 0.5], RIGHT);
const CHOP2: P = pose(0.36, 0.22, 0.34, 0.42, [-0.02, -0.06, 0.96], [0.06, -0.06, 0.99], [0.62, -0.26, -0.2], RIGHT);
const CHOP3: P = pose(0.42, 0.26, 0.5, 0.52, [0.18, -0.46, 0.76], [0.26, -0.78, 0.56], [0.62, -0.3, -0.36], RIGHT);
// From out beside him, across and down.
const SLASH0: P = pose(0.22, -0.32, -0.85, 0.02, [-0.86, 0.3, -0.16], [-0.36, 0.66, -0.66], [0.2, 0, 0.84], BACK);
const SLASH1: P = pose(0.28, 0, -0.16, 0.2, [-0.5, 0.16, 0.82], [-0.7, 0.36, 0.6], [0.4, -0.1, 0.56], RIGHT);
const SLASH2: P = pose(0.34, 0.2, 0.34, 0.3, [-0.02, -0.02, 0.98], [0.2, 0.02, 0.98], [0.62, -0.2, 0], RIGHT);
const SLASH3: P = pose(0.34, 0.3, 0.86, 0.26, [0.56, -0.26, 0.5], [0.86, -0.3, -0.4], [0.6, -0.3, -0.46], RIGHT);
// And back again, off the end of that.
const BACK0: P = pose(0.3, 0.26, 0.76, 0.12, [0.54, 0.02, 0.44], [0.8, 0.26, -0.54], [0.56, -0.3, -0.3], RIGHT);
const BACK1: P = pose(0.3, -0.04, 0.06, 0.18, [-0.08, 0.06, 0.97], [0.26, 0.1, 0.96], [0.5, -0.3, 0.1], LEFT);
const BACK2: P = pose(0.28, -0.26, -0.56, 0.1, [-0.84, 0.12, 0.36], [-0.9, 0.12, -0.2], [0.34, -0.2, 0.6], LEFT);
// Down, and off the ground, and everything he's got.
const LEAP0: P = pose(0.56, -0.2, -0.6, 0.34, [-0.7, -0.36, -0.3], [-0.3, 0.3, -0.9], [0.24, -0.1, 0.8], { rf: [-0.36, 0, -0.2], lf: [0.34, 0, 0.24], rb: 0.7, lb: 0.4 });
const LEAP1: P = pose(-0.42, -0.1, -0.3, -0.28, [-0.36, 0.86, -0.1], [-0.1, 0.4, -0.9], [0.5, 0.5, 0.5], { rf: [-0.28, 0.46, -0.52], lf: [0.26, 0.66, 0.14], rb: 0.9, lb: 0.4 });
const LEAP2: P = pose(-0.16, 0, 0, 0.16, [-0.12, 0.66, 0.66], [0, 0.9, 0.4], [0.6, 0.1, 0.2], { rf: [-0.32, 0.26, -0.4], lf: [0.3, 0.32, 0.36], rb: 0.6 });
const LEAP3: P = pose(0.54, 0.16, 0.3, 0.62, [0, -0.36, 0.88], [0.04, -0.5, 0.86], [0.66, -0.2, -0.3], { rf: [-0.38, 0, -0.52], lf: [0.34, 0, 0.5], rb: 0.7 });
// The shield (or the fist behind it), off the end of a parry.
const BASH0: P = pose(0.26, 0.2, 0.5, 0.02, [-0.6, -0.4, -0.2], [-0.3, 0.6, -0.74], [0.4, -0.1, 0.34], { rf: [-0.34, 0, 0.1], lf: [0.32, 0, -0.2], lt: [0, 1, 0], lk: [0, 0, 1] });
const BASH1: P = pose(0.34, -0.24, -0.56, 0.32, [-0.66, -0.3, -0.36], [-0.3, 0.6, -0.74], [0.06, 0.06, 0.97], { ...LEFT, lt: [0, 1, 0], lk: [-1, 0, 0] });

// Struck: rocked back onto his heels and turned by it, one way or the other; doubled up over it; and turned half round.
const REEL_A: P = pose(0.2, 0.3, 0.55, -0.36, [-0.7, 0.1, 0.44], [-0.4, 0.8, 0.4], [0.86, 0.06, 0.1], { nod: 0.3, look: 0.1, rf: [-0.3, 0, 0.16], lf: [0.4, 0, -0.52], lb: 0.4, rb: -0.3 });
const REEL_B: P = pose(0.2, -0.3, -0.55, -0.34, [-0.86, 0, 0], [-0.5, 0.7, 0.4], [0.62, 0.14, 0.5], { nod: 0.3, look: -0.1, rf: [-0.42, 0, -0.52], lf: [0.3, 0, 0.16], rb: 0.4, lb: -0.3 });
const REEL_C: P = pose(0.34, 0, 0.1, 0.62, [-0.34, -0.4, 0.66], [-0.3, 0.3, 0.9], [0.26, -0.3, 0.6], { nod: 0.2, rf: [-0.36, 0.1, -0.44], lf: [0.32, 0, -0.1], rb: 0.6 });
const STEADIES: P = pose(0.2, 0, 0.06, 0.12, [-0.5, -0.5, 0.44], [-0.2, 0.7, 0.68], [0.46, -0.4, 0.5], { rf: [-0.36, 0, -0.26], lf: [0.32, 0, 0.12], rb: 0.2 });
/** Caught on a shield, and felt all the way down to his back foot. */
const CAUGHT: P = pose(0.38, -0.12, -0.2, -0.1, [-0.5, -0.1, 0.4], [0.2, 0.9, 0.3], [0.12, 0.26, 0.66], { nod: 0.24, rf: [-0.4, 0, -0.6], lf: [0.3, 0, 0.26], lb: -0.2 });

// And you, by which side it came from. (Shorter than theirs, and no hold in it: it's what he does about it that you're waiting for.)
const FROM_AHEAD: P = pose(0.18, 0.06, 0.3, -0.42, [-0.62, 0.16, 0.6], [-0.5, 0.8, 0.3], [0.68, 0.3, 0.52], { nod: 0.34, look: 0, rf: [-0.3, 0, 0.14], lf: [0.34, 0, -0.5], lb: 0.4, rb: -0.3 });
const FROM_BEHIND: P = pose(0.16, 0, -0.16, -0.34, [-0.8, 0.1, -0.34], [-0.7, 0.6, 0.1], [0.8, 0, -0.4], { nod: -0.5, look: 0, rf: [-0.3, 0, -0.46], lf: [0.3, 0, 0.24], rb: 0.7 });
const FROM_LEFT: P = pose(0.26, -0.1, -0.5, 0.12, [-0.88, 0.2, 0.1], [-0.8, 0.5, 0], [0.1, 0.1, 0.72], { tip: 0.42, nod: 0.1, look: 0.4, rf: [-0.52, 0, 0], lf: [0.2, 0.06, 0.06], lb: 0.4 });
const FROM_RIGHT: P = pose(0.26, 0.1, 0.5, 0.12, [-0.24, -0.1, 0.68], [0.1, 0.9, 0.3], [0.88, 0.24, 0.1], { tip: -0.42, nod: 0.1, look: -0.4, rf: [-0.2, 0.06, 0.06], lf: [0.52, 0, 0], rb: 0.4 });
const hurt = (a: P): Cut => ({ line: [[0, a], [0.05, a], [0.2, STEADIES], [0.4, STEADIES]], hit: 0.03, off: 0.13, ease: 0.24 });

const struck = (a: P): Cut => ({ line: [[0, a], [0.09, a], [0.3, STEADIES], [0.5, STEADIES]], hit: 0.03, off: 0.26, ease: 0.24 });
export type FoeCut = `foe.${'chop' | 'slash' | 'back' | 'leap' | 'bash' | 'reel0' | 'reel1' | 'reel2' | 'caught'}` | `hurt.${'ahead' | 'behind' | 'left' | 'right'}`;
export const FOE_CUTS: Record<FoeCut, Cut> = {
  'foe.chop': { line: [[0, CHOP0], [0.05, CHOP0], [0.1, CHOP1], [0.14, CHOP2], [0.22, CHOP3], [0.5, CHOP3]], hit: 0.14, off: 0.34, ease: 0.3 },
  'foe.slash': { line: [[0, SLASH0], [0.05, SLASH0], [0.1, SLASH1], [0.14, SLASH2], [0.21, SLASH3], [0.5, SLASH3]], hit: 0.14, off: 0.34, ease: 0.3 },
  'foe.back': { line: [[0, BACK0], [0.04, BACK0], [0.11, BACK1], [0.19, BACK2], [0.46, BACK2]], hit: 0.11, off: 0.3, ease: 0.28 },
  'foe.leap': { line: [[0, LEAP0], [0.05, LEAP0], [0.16, LEAP1], [0.23, LEAP2], [0.29, LEAP3], [0.7, LEAP3]], hit: 0.29, off: 0.56, ease: 0.36 },
  'foe.bash': { line: [[0, BASH0], [0.04, BASH0], [0.12, BASH1], [0.24, BASH1], [0.4, BASH1]], hit: 0.12, off: 0.28, ease: 0.26 },
  'foe.reel0': struck(REEL_A),
  'foe.reel1': struck(REEL_B),
  'foe.reel2': struck(REEL_C),
  'hurt.ahead': hurt(FROM_AHEAD),
  'hurt.behind': hurt(FROM_BEHIND),
  'hurt.left': hurt(FROM_LEFT),
  'hurt.right': hurt(FROM_RIGHT),
  'foe.caught': { line: [[0, CAUGHT], [0.12, CAUGHT], [0.34, STEADIES], [0.5, STEADIES]], hit: 0.03, off: 0.26, ease: 0.24 },
};
