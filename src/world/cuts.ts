/* Cuts with a sword, as somebody who knew how would make them. The clips swing the arm and the sword goes along with it,
   flat of the blade first, like somebody after a wasp. In these the blow starts at the feet: the hips turn into it, the
   trunk after them, the hand after that, and the blade trails the hand till the last moment and then comes round past it.
   It goes right through whatever's there and out behind the other shoulder, which is where the next one starts from.
   (Laid over whatever the legs are doing, by the poser: see characters.ts.) */
import { type Cast, CASTS } from './casts';
import { FOE_CUTS, type FoeCut } from './foeblows';
import { blank, NUMS, type Stance, type Three, toward, WAYS } from './stance';
import { type Swing, SWINGS } from './swings';

type Own = `${'sword' | 'ring'}${0 | 1 | 2}` | `${'charge' | 'heavy' | 'air' | 'dash'}.${'sword' | 'ring'}`;
export type CutName = Own | Swing | Cast | FoeCut;
export interface Cut {
  /** Each place the body goes through, and when; the blow lands at `hit`. */
  line: [at: number, pose: Partial<Stance>][];
  hit: number;
  /** When it begins to let go, and how long that takes. (None: it's held till something else happens.) */
  off?: number;
  /** ...if not LETTING_GO: what's heavy is let down, not dropped. */
  ease?: number;
  /** Turned right round as it goes: from when, and till when (and -1: to its right). */
  round?: [from: number, till: number, way?: number];
  /** The arms are a clip's (the usual one for it: see CAST in scene.ts), and this is the rest of him. */
  over?: boolean;
  /** Held against something (its own push, a sky full of blades): from when he shakes with it, till he lets go. */
  strain?: number;
  /** Something long, driven forward through the hands: from when, all the way out by when, and drawn back from when till when. */
  thrust?: [number, number, number, number];
  /** ...and the places anybody made whole goes through, if not those (with longer arms, and both hands to keep on it). */
  made?: [at: number, pose: Partial<Stance>][];
}

// (x: to the left; y: up; z: ahead. The hands in arm's lengths from their shoulders; `rt`, the way the blade points.)
const HIGH: Partial<Stance> = { drop: 0.1, hip: -0.25, twist: -0.75, lean: -0.1, tip: 0.1, look: 0.85, r: [-0.62, 0.42, -0.2], rt: [-0.15, 0.62, -0.78], edge: 1, l: [0.1, -0.05, 0.72], rf: [-0.34, 0, -0.34], lf: [0.3, 0, 0.3] };
const DOWN1: Partial<Stance> = { drop: 0.2, hip: 0.08, twist: 0.05, lean: 0.2, look: 0, r: [-0.16, 0.16, 0.94], rt: [-0.62, 0.62, 0.48], edge: 1, l: [0.42, -0.3, 0.4], rf: [-0.3, 0, 0.1], lf: [0.32, 0, -0.1] };
const DOWN2: Partial<Stance> = { drop: 0.28, hip: 0.3, twist: 0.6, lean: 0.36, look: -0.6, r: [0.34, -0.34, 0.78], rt: [0.5, -0.45, 0.74], edge: 1, l: [0.55, -0.35, -0.2], rf: [-0.26, 0, 0.42], lf: [0.36, 0, -0.34] };
const DOWN3: Partial<Stance> = { drop: 0.28, hip: 0.32, twist: 0.92, lean: 0.34, look: -0.85, r: [0.6, -0.42, 0.36], rt: [0.86, -0.34, -0.38], edge: 1, l: [0.5, -0.4, -0.45], rf: [-0.26, 0, 0.42], lf: [0.36, 0, -0.34] };
const DOWN4: Partial<Stance> = { drop: 0.22, hip: 0.3, twist: 0.95, lean: 0.24, look: -0.85, r: [0.62, -0.3, 0.26], rt: [0.5, -0.1, -0.86], edge: 1, l: [0.5, -0.45, -0.4], rf: [-0.26, 0, 0.4], lf: [0.36, 0, -0.32] };
const BACK1: Partial<Stance> = { drop: 0.22, hip: 0.05, twist: 0.15, lean: 0.12, look: -0.1, r: [0.02, -0.02, 0.96], rt: [0.8, 0, 0.6], edge: 1, l: [0.45, -0.45, 0.3], rf: [-0.34, 0, 0.1], lf: [0.32, 0, 0.1] };
const BACK2: Partial<Stance> = { drop: 0.24, hip: -0.2, twist: -0.45, lean: 0.1, look: 0.5, r: [-0.66, 0.12, 0.7], rt: [-0.5, 0.12, 0.86], edge: 1, l: [0.3, -0.4, 0.55], rf: [-0.36, 0, -0.3], lf: [0.3, 0, 0.4] };
const BACK3: Partial<Stance> = { drop: 0.2, hip: -0.3, twist: -0.85, lean: 0, look: 0.9, r: [-0.86, 0.3, 0.02], rt: [-0.86, 0.32, -0.4], edge: 1, l: [0.16, -0.3, 0.7], rf: [-0.36, 0, -0.34], lf: [0.3, 0, 0.4] };
const BACK4: Partial<Stance> = { drop: 0.16, hip: -0.28, twist: -0.88, lean: -0.05, look: 0.92, r: [-0.72, 0.4, -0.18], rt: [-0.32, 0.55, -0.78], edge: 1, l: [0.14, -0.2, 0.72], rf: [-0.36, 0, -0.32], lf: [0.3, 0, 0.36] };
// (Round with it, the blade held right out, a little behind the hand all the way; and brought down at the end of it.)
const SPUN0: Partial<Stance> = { drop: 0.3, hip: -0.2, twist: -0.7, lean: 0.1, look: 0.7, r: [-0.88, 0.02, -0.2], rt: [-0.75, 0.05, -0.65], edge: 1, l: [0.55, -0.25, 0.35], rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.12] };
const SPUN1: Partial<Stance> = { drop: 0.36, hip: 0, twist: -0.2, lean: 0.2, look: 0.3, r: [-0.95, -0.02, 0.2], rt: [-0.97, -0.02, 0.05], edge: 1, l: [0.8, -0.1, -0.2], rf: [-0.38, 0, 0], lf: [0.38, 0, 0] };
const SPUN2: Partial<Stance> = { drop: 0.42, hip: 0.3, twist: 0.6, lean: 0.4, look: -0.6, r: [0.3, -0.36, 0.76], rt: [0.5, -0.28, 0.8], edge: 1, l: [0.66, -0.2, -0.45], rf: [-0.3, 0, 0.5], lf: [0.4, 0, -0.42] };
const SPUN3: Partial<Stance> = { ...DOWN4, drop: 0.4, lean: 0.36 };
/** Coiled right round, the blade out behind; and let go. */
const COILED: Partial<Stance> = { drop: 0.42, hip: -0.45, twist: -0.82, lean: 0.22, look: 1.25, nod: -0.1, r: [-0.7, -0.16, -0.42], rt: [-0.12, 0.12, -0.98], edge: 1, l: [-0.05, -0.1, 0.78], rf: [-0.4, 0, -0.5], lf: [0.34, 0, 0.44] };
const LOOSED1: Partial<Stance> = { drop: 0.42, hip: 0, twist: -0.15, lean: 0.26, look: 0.2, r: [-0.5, -0.05, 0.82], rt: [-0.9, 0.06, 0.4], edge: 1, l: [0.5, -0.3, 0.3], rf: [-0.36, 0, -0.2], lf: [0.36, 0, 0.44] };
const LOOSED2: Partial<Stance> = { drop: 0.46, hip: 0.35, twist: 0.65, lean: 0.34, look: -0.7, r: [0.4, -0.1, 0.8], rt: [0.66, 0, 0.75], edge: 1, l: [0.75, -0.2, -0.3], rf: [-0.36, 0, -0.5], lf: [0.36, 0, 0.46] };
const LOOSED3: Partial<Stance> = { drop: 0.42, hip: 0.4, twist: 0.84, lean: 0.3, look: -1, r: [0.66, -0.06, 0.3], rt: [0.6, 0.1, -0.8], edge: 1, l: [0.6, -0.3, -0.5], rf: [-0.36, 0, -0.52], lf: [0.36, 0, 0.46] };
/** Over the head and down, both hands. */
const RAISED: Partial<Stance> = { drop: 0.05, lean: -0.3, nod: 0.25, r: [-0.05, 0.86, -0.1], rt: [0, 0.45, -0.9], edge: 1, l: [-0.02, 0.8, 0.02], rf: [-0.3, -0.6, -0.3], lf: [0.26, -0.45, 0.2], hang: 1 };
const OVER: Partial<Stance> = { drop: 0.25, lean: 0.1, nod: 0.1, r: [0.04, 0.7, 0.55], rt: [0, 0.93, 0.36], edge: 1, l: [-0.08, 0.62, 0.52], rf: [-0.34, -0.2, 0.05], lf: [0.3, -0.2, -0.1], hang: 0.5 };
const FELLED: Partial<Stance> = { drop: 0.5, lean: 0.6, nod: -0.35, r: [0.1, -0.2, 0.9], rt: [0, -0.3, 0.95], edge: 1, l: [-0.14, -0.26, 0.84], rf: [-0.4, 0, 0.36], lf: [0.36, 0, -0.42] };
const PLANTED: Partial<Stance> = { drop: 0.55, lean: 0.66, nod: -0.4, r: [0.12, -0.5, 0.72], rt: [0, -0.62, 0.78], edge: 1, l: [-0.12, -0.54, 0.66], rf: [-0.4, 0, 0.36], lf: [0.36, 0, -0.42] };
/** Drawn from the hip as they go past. */
const SHEATHED: Partial<Stance> = { ...DOWN4, drop: 0.4, lean: 0.42, r: [0.6, -0.5, 0.3], rt: [0.35, -0.2, -0.92] };

// The throwing ring. It's thrown as a discus is, palm down, from the feet up through the hips and the shoulder; the arm goes on
// after it, the hand comes up open to meet it, and it's taken in on the way back round into the next throw. (`rt`: the thumb, along
// the rim; `rk`: the knuckles, out toward the ring's middle.)
const COIL: Partial<Stance> = { drop: 0.26, hip: -0.38, twist: -0.92, lean: 0.12, tip: 0.1, look: 1.12, r: [-0.74, -0.06, -0.42], rt: [-0.76, 0.25, 0.6], rk: [-0.62, 0.05, -0.78], l: [0.12, -0.02, 0.8], rf: [-0.36, 0, -0.42], lf: [0.3, 0, 0.34] };
const WHIP: Partial<Stance> = { drop: 0.24, hip: 0.06, twist: -0.1, lean: 0.2, look: 0.15, r: [-0.62, 0, 0.76], rt: [0.6, 0.3, 0.74], rk: [-0.75, 0.05, 0.66], l: [0.6, -0.25, 0.25], rf: [-0.34, 0, -0.3], lf: [0.32, 0, 0.36] };
const SENT: Partial<Stance> = { drop: 0.28, hip: 0.3, twist: 0.5, lean: 0.28, look: -0.5, r: [0.1, 0.02, 0.98], rt: [0.98, 0.1, -0.1], rk: [0.1, 0, 0.99], l: [0.66, -0.3, -0.3], rf: [-0.3, 0, -0.4], lf: [0.34, 0, 0.42] };
const PAST: Partial<Stance> = { drop: 0.26, hip: 0.34, twist: 0.85, lean: 0.22, look: -0.85, r: [0.62, -0.06, 0.55], rt: [0.5, 0.2, -0.8], rk: [0.8, 0, 0.55], l: [0.6, -0.4, -0.45], rf: [-0.28, 0, -0.36], lf: [0.34, 0, 0.42] };
/** Up to meet it, across him; and in with it, his weight going back onto the other foot. */
const MEET1: Partial<Stance> = { drop: 0.16, hip: 0.12, twist: 0.4, lean: 0.04, look: -0.4, r: [0.3, 0.12, 0.9], rt: [0.6, 0.7, -0.35], rk: [0.4, 0.1, 0.9], l: [0.62, -0.42, 0.1], rf: [-0.32, 0, -0.2], lf: [0.32, 0, 0.32] };
const TOOK1: Partial<Stance> = { drop: 0.28, hip: 0.3, twist: 0.86, lean: 0.1, look: -0.85, r: [0.55, -0.02, 0.42], rt: [0.12, 0.35, -0.93], rk: [0.98, 0.1, 0.1], l: [0.62, -0.42, -0.42], rf: [-0.3, 0, 0.3], lf: [0.36, 0, -0.34] };
/** The other way: out from across him, backhanded. */
const BACKHAND: Partial<Stance> = { drop: 0.24, hip: 0, twist: 0.2, lean: 0.18, look: -0.15, r: [0.12, 0.04, 0.96], rt: [0.98, 0.16, -0.1], rk: [0.1, 0, 0.99], l: [0.6, -0.4, 0.05], rf: [-0.32, 0, 0.34], lf: [0.34, 0, -0.3] };
const FLUNG: Partial<Stance> = { drop: 0.26, hip: -0.26, twist: -0.45, lean: 0.18, look: 0.5, r: [-0.72, 0.1, 0.64], rt: [0.5, 0.3, 0.8], rk: [-0.75, 0.1, 0.62], l: [0.5, -0.36, 0.5], rf: [-0.34, 0, 0.4], lf: [0.34, 0, -0.36] };
const WIDE: Partial<Stance> = { drop: 0.22, hip: -0.3, twist: -0.78, lean: 0.06, look: 0.85, r: [-0.92, 0.12, 0.06], rt: [-0.12, 0.3, 0.94], rk: [-0.98, 0.1, 0], l: [0.3, -0.34, 0.66], rf: [-0.34, 0, 0.38], lf: [0.34, 0, -0.32] };
const MEET2: Partial<Stance> = { drop: 0.14, hip: -0.14, twist: -0.35, lean: 0.02, look: 0.4, r: [-0.5, 0.18, 0.82], rt: [0.4, 0.75, 0.5], rk: [-0.55, 0.1, 0.82], l: [0.4, -0.45, 0.35], rf: [-0.34, 0, 0.1], lf: [0.32, 0, 0] };
const TOOK2: Partial<Stance> = { ...COIL, drop: 0.24, twist: -0.85, r: [-0.78, -0.04, -0.3] };
/** All the way round with it at the end of his arm, and let go with everything he has. */
const TURN0: Partial<Stance> = { drop: 0.34, hip: -0.3, twist: -0.7, lean: 0.16, look: 0.8, r: [-0.92, -0.06, -0.18], rt: [-0.2, 0.25, 0.94], rk: [-0.96, -0.05, -0.2], l: [0.5, -0.1, 0.55], rf: [-0.38, 0, -0.14], lf: [0.36, 0, 0.16] };
const TURN1: Partial<Stance> = { drop: 0.4, hip: -0.1, twist: -0.35, lean: 0.22, look: 0.4, r: [-0.98, 0.02, 0.05], rt: [0, 0.25, 0.97], rk: [-0.99, 0, 0.05], l: [0.86, -0.1, 0.05], rf: [-0.4, 0, 0], lf: [0.4, 0, 0] };
const HURLED: Partial<Stance> = { drop: 0.44, hip: 0.32, twist: 0.6, lean: 0.4, look: -0.62, r: [0.16, 0.1, 0.97], rt: [0.97, 0.15, -0.15], rk: [0.15, 0.1, 0.98], l: [0.72, -0.2, -0.45], rf: [-0.32, 0.12, -0.62], lf: [0.38, 0, 0.5] };
const AFTER: Partial<Stance> = { drop: 0.42, hip: 0.4, twist: 0.82, lean: 0.36, look: -1, r: [0.66, 0.04, 0.4], rt: [0.35, 0.2, -0.9], rk: [0.9, 0, 0.4], l: [0.62, -0.3, -0.55], rf: [-0.3, 0.02, -0.4], lf: [0.38, 0, 0.52] };
const BRACED: Partial<Stance> = { drop: 0.24, hip: 0, twist: 0.05, lean: 0.1, look: 0, r: [-0.34, 0.24, 0.88], rt: [0.3, 0.94, 0.1], rk: [-0.3, 0.1, 0.95], l: [0.24, 0.05, 0.84], rf: [-0.36, 0, 0.34], lf: [0.36, 0, -0.36] };
/** (It has some weight behind it now: he's driven back on his heels, and round.) */
const HEAVED: Partial<Stance> = { drop: 0.46, hip: -0.3, twist: -0.75, lean: -0.06, look: 0.8, r: [-0.66, -0.05, 0.12], rt: [-0.3, 0.5, 0.8], rk: [-0.92, 0, -0.35], l: [0.1, -0.1, 0.8], rf: [-0.38, 0, -0.5], lf: [0.34, 0, 0.42] };
const STOOD: Partial<Stance> = { ...HEAVED, drop: 0.24, hip: -0.2, twist: -0.5, lean: 0.04, look: 0.5, r: [-0.66, -0.4, 0.14] };
/** Drawn right back and low, to be bowled. */
const LOW: Partial<Stance> = { drop: 0.5, hip: -0.4, twist: -0.85, lean: 0.42, look: 0.95, nod: -0.1, r: [-0.6, -0.42, -0.62], rt: [-0.3, 0.72, -0.6], rk: [-0.35, -0.45, -0.8], l: [0.1, -0.05, 0.86], rf: [-0.38, 0, -0.58], lf: [0.34, 0, 0.5] };
const SWUNG: Partial<Stance> = { drop: 0.54, hip: 0, twist: -0.1, lean: 0.5, look: 0.1, r: [-0.4, -0.72, 0.5], rt: [-0.1, 0.55, 0.8], rk: [0, -0.8, 0.6], l: [0.62, -0.1, -0.1], rf: [-0.34, 0, -0.5], lf: [0.36, 0, 0.54] };
const BOWLED: Partial<Stance> = { drop: 0.48, hip: 0.25, twist: 0.35, lean: 0.34, look: -0.35, r: [-0.05, 0.12, 0.98], rt: [0.1, 0.98, -0.1], rk: [0, 0.1, 0.98], l: [0.6, -0.1, -0.6], rf: [-0.34, 0.1, -0.66], lf: [0.36, 0, 0.54] };
const HIGHUP: Partial<Stance> = { drop: 0.38, hip: 0.3, twist: 0.5, lean: 0.16, look: -0.5, r: [0.1, 0.62, 0.72], rt: [0.1, 0.7, -0.7], rk: [0, 0.7, 0.7], l: [0.5, -0.3, -0.6], rf: [-0.34, 0, -0.52], lf: [0.36, 0, 0.5] };
/** (A fist shut on nothing, hauled in to the chest: that's the roots, drawing tight.) */
const HAULED: Partial<Stance> = { drop: 0.44, hip: -0.2, twist: -0.5, lean: -0.08, look: 0.5, r: [-0.34, -0.3, 0.3], rt: [0.2, 0.95, 0.2], rk: [0.1, -0.1, 0.98], l: [0.2, -0.1, 0.8], rf: [-0.36, 0, -0.5], lf: [0.36, 0, 0.5] };
/** Off the ground: both knees up under him, the ring over his head; and down. */
const OVERHEAD: Partial<Stance> = { drop: 0.05, hip: -0.2, twist: -0.6, lean: -0.22, nod: 0.2, look: 0.6, r: [-0.4, 0.78, -0.3], rt: [-0.72, 0.1, 0.68], rk: [-0.35, 0.72, -0.58], l: [0.2, 0.3, 0.8], rf: [-0.28, -0.55, -0.32], lf: [0.26, -0.4, 0.22], hang: 1 };
const HURLDOWN: Partial<Stance> = { drop: 0.1, hip: 0.2, twist: 0.5, lean: 0.5, look: -0.45, r: [0.08, -0.15, 0.95], rt: [0.95, 0.1, 0.2], rk: [0.05, -0.5, 0.85], l: [0.6, 0, -0.5], rf: [-0.28, -0.7, -0.35], lf: [0.26, -0.55, 0.05], hang: 1 };
const HANGS: Partial<Stance> = { drop: 0.1, hip: 0.25, twist: 0.7, lean: 0.4, look: -0.6, r: [0.5, -0.45, 0.6], rt: [0.8, 0.5, -0.2], rk: [0.5, -0.4, 0.75], l: [0.75, 0.15, -0.35], rf: [-0.24, -0.8, -0.2], lf: [0.26, -0.6, 0.1], hang: 1 };
const MEET3: Partial<Stance> = { drop: 0.1, twist: -0.1, lean: 0.05, r: [-0.44, 0.35, 0.8], rt: [0.45, 0.8, 0.35], rk: [-0.45, 0.2, 0.88], l: [0.5, 0, 0.4], rf: [-0.28, -0.8, -0.1], lf: [0.28, -0.7, 0.1], hang: 0.4 };
/** From under, out of the dash; and up over his head after it. */
const SCOOP: Partial<Stance> = { drop: 0.52, hip: -0.1, twist: -0.4, lean: 0.55, look: 0.4, r: [-0.46, -0.72, 0.1], rt: [-0.75, 0.1, 0.65], rk: [-0.2, -0.85, 0.3], l: [0.62, -0.05, 0.1], rf: [-0.36, 0, 0.5], lf: [0.36, 0, -0.52] };
const TOSSED: Partial<Stance> = { drop: 0.02, hip: 0.1, twist: 0.2, lean: -0.24, nod: -0.2, look: -0.15, r: [-0.16, 0.86, 0.45], rt: [0.3, -0.36, 0.88], rk: [0, 0.9, 0.4], l: [0.56, -0.5, -0.25], rf: [-0.3, 0, 0.3], lf: [0.32, 0, -0.34] };
const LOOKUP: Partial<Stance> = { drop: 0.1, lean: -0.2, nod: -0.25, r: [-0.4, 0.62, 0.42], rt: [0.12, -0.2, 0.97], rk: [-0.3, 0.84, 0.3], l: [0.5, -0.35, 0.35], rf: [-0.34, 0, 0.28], lf: [0.34, 0, -0.32] };
const SNATCHED: Partial<Stance> = { drop: 0.44, hip: -0.2, twist: -0.6, lean: 0.24, look: 0.6, r: [-0.72, -0.3, 0.16], rt: [-0.2, 0.45, 0.85], rk: [-0.9, -0.2, -0.1], l: [0.3, -0.1, 0.72], rf: [-0.38, 0, -0.38], lf: [0.36, 0, 0.42] };

const OWN: Record<Own, Cut> = {
  sword0: { line: [[0, HIGH], [0.07, HIGH], [0.12, DOWN1], [0.155, DOWN2], [0.21, DOWN3], [0.32, DOWN4], [0.5, DOWN4]], hit: 0.14, off: 0.4 },
  sword1: { line: [[0, DOWN4], [0.07, DOWN4], [0.12, BACK1], [0.155, BACK2], [0.21, BACK3], [0.32, BACK4], [0.5, BACK4]], hit: 0.14, off: 0.4 },
  sword2: { line: [[0, SPUN0], [0.08, SPUN0], [0.16, SPUN1], [0.36, SPUN1], [0.43, SPUN2], [0.5, DOWN3], [0.6, SPUN3], [0.8, SPUN3]], hit: 0.22, off: 0.66, round: [0.05, 0.44] },
  'charge.sword': { line: [[0, HIGH], [0.3, COILED]], hit: 0.3 },
  'heavy.sword': { line: [[0, COILED], [0.05, COILED], [0.11, LOOSED1], [0.16, LOOSED2], [0.23, LOOSED3], [0.6, LOOSED3]], hit: 0.12, off: 0.46 },
  'air.sword': { line: [[0, RAISED], [0.12, RAISED], [0.165, OVER], [0.205, FELLED], [0.27, PLANTED], [0.6, PLANTED]], hit: 0.2, off: 0.5 },
  'dash.sword': { line: [[0, SHEATHED], [0.04, SHEATHED], [0.08, BACK1], [0.12, BACK2], [0.18, BACK3], [0.5, BACK3]], hit: 0.09, off: 0.36 },
  // (Let go at `hit`, and caught when THROWS in ringblows.ts says.)
  ring0: { line: [[0, COIL], [0.06, COIL], [0.1, WHIP], [0.13, SENT], [0.2, PAST], [0.3, PAST], [0.5, MEET1], [0.56, MEET1], [0.64, TOOK1], [0.72, TOOK1]], hit: 0.13, off: 0.74 },
  ring1: { line: [[0, TOOK1], [0.06, TOOK1], [0.1, BACKHAND], [0.13, FLUNG], [0.2, WIDE], [0.3, WIDE], [0.5, MEET2], [0.56, MEET2], [0.64, TOOK2], [0.72, TOOK2]], hit: 0.13, off: 0.74 },
  ring2: { line: [[0, COIL], [0.05, COIL], [0.1, TURN0], [0.25, TURN1], [0.32, HURLED], [0.41, AFTER], [0.6, AFTER], [0.82, BRACED], [0.92, BRACED], [1, HEAVED], [1.1, STOOD]], hit: 0.32, off: 1.12, round: [0.05, 0.33] },
  'charge.ring': { line: [[0, COIL], [0.32, LOW]], hit: 0.32 },
  'heavy.ring': { line: [[0, LOW], [0.05, LOW], [0.11, SWUNG], [0.15, BOWLED], [0.24, HIGHUP], [0.6, HIGHUP], [0.7, MEET1], [0.79, HAULED], [0.9, HAULED], [1, BRACED], [1.06, BRACED], [1.14, HEAVED], [1.3, STOOD]], hit: 0.15, off: 1.3 },
  'air.ring': { line: [[0, OVERHEAD], [0.07, OVERHEAD], [0.12, HURLDOWN], [0.22, HANGS], [0.55, HANGS], [0.78, MEET3], [0.86, MEET3], [0.94, SNATCHED], [1.02, SNATCHED]], hit: 0.12, off: 1 },
  'dash.ring': { line: [[0, SCOOP], [0.03, SCOOP], [0.1, TOSSED], [0.2, TOSSED], [0.5, LOOKUP], [0.64, LOOKUP], [0.72, SNATCHED], [0.86, SNATCHED]], hit: 0.07, off: 0.86 },
};
/** Every blow made so: these, and the other weapons' (see swings.ts), and every spell (casts.ts). */
export const CUTS: Record<CutName, Cut> = { ...OWN, ...SWINGS, ...CASTS, ...FOE_CUTS };
export const isCut = (what: string): what is CutName => what in CUTS;
/** How long it takes to let go of one. */
export const LETTING_GO = 0.2;

/** No arm goes from one place to the next in less than this: four frames, and it can be seen to. */
const STROKE = 0.068;
/** When a cut's at each of its places. A stroke that was set down as shorter than that has the time it wants out of the waits either side
    of it; it lands when it did. */
export function timesOf(c: Cut): number[] {
  const at = c.line.map(([t]) => t);
  const n = at.length;
  const waits = (i: number) => c.line[i][1] === c.line[i + 1][1];
  let lands = 0;
  for (let i = 1; i < n; i++) if (Math.abs(at[i] - c.hit) < Math.abs(at[lands] - c.hit)) lands = i;
  for (let i = lands; i > 1 && at[i] - at[i - 1] < STROKE && !waits(i - 1); i--) at[i - 1] = Math.max(at[i - 1] - (waits(i - 2) ? at[i - 1] - at[i - 2] : i > 2 && waits(i - 3) ? at[i - 2] - at[i - 3] : 0), at[i] - STROKE);
  for (let i = lands + 1; i < n - 1 && at[i] - at[i - 1] < STROKE && !waits(i - 1); i++) at[i] = Math.min(at[i - 1] + STROKE, at[n - 1] - 1e-3 * (n - 1 - i));
  // (Whatever's been put back past the one before it, or the one after, shares what there is with it.)
  for (let i = lands - 1; i > 0; i--) if (at[i - 1] > at[i]) at[i - 1] = at[i];
  for (let i = lands + 1; i < n; i++) if (at[i] < at[i - 1]) at[i] = at[i - 1];
  return at;
}
/** What stays steady while it's waiting, and how much of the rest's give there is in it: what's aimed is kept on what it's aimed at, and
    what's heavy has him on after it a good way before it's stopped. */
const STEADY: [RegExp, number][] = [[/bow|cannon|crossbow/, 0.25], [/mirror|drum|strings|book|tome/, 0.4], [/gauntlets/, 0.35], [/scythe|axe|hammer|flail/, 1.7], [/^(sword|ring|spear|daggers|gauntlets|chains|talismans)\d$|^(heavy|air|dash)\./, 1]];
let gives: Map<Cut, number> | null = null;
const giveOf = (c: Cut) => {
  gives ??= new Map(Object.entries(CUTS).map(([name, cut]) => [cut, STEADY.find(([is]) => is.test(name))?.[1] ?? 0.45]));
  return gives.get(c) ?? 0.45;
};
/** As far round from `from` as `to` is, and on past it by so much of that again (and no more than `most`, in radians). */
function beyond(to: Three, from: Three, by: number, most: number): Three {
  const [la, lb] = [Math.hypot(...to), Math.hypot(...from)];
  if (la < 1e-3 || lb < 1e-3) return [...to];
  const on = Math.max(-1, Math.min(1, (to[0] * from[0] + to[1] * from[1] + to[2] * from[2]) / (la * lb)));
  const apart = Math.acos(on);
  if (apart < 0.02 || apart > 3.05) return [...to];
  const turn = Math.min(most, apart * by);
  const [x, y] = [(Math.sin(apart + turn) / Math.sin(apart)) / la, -Math.sin(turn) / Math.sin(apart) / lb];
  return [0, 1, 2].map((j) => (to[j] * x + from[j] * y) * la) as Three;
}
/** Nobody waits by stopping. After a blow he's carried on a bit further the way it was going, and comes back out of that; before one he
 *  goes back a bit from it first. So wherever he was to stay as he was, it's there he was to stay: `x`, with `before` behind it (if there
 *  was anything) and `after` to come. */
function gone(x: Stance, before: Stance | null, after: Stance | null, much: number): Stance {
  const o = blank(x);
  for (const [other, by] of [[before, before && after ? 0.14 : 0.2], [after, before && after ? 0.1 : 0.17]] as const) {
    if (!other) continue;
    const k = by * much;
    const on = (n: 'twist' | 'lean' | 'drop' | 'tip' | 'hip', max: number) => {
      const most = max * Math.max(1, much);
      o[n] += Math.max(-most, Math.min(most, (x[n] - other[n]) * k));
    };
    on('twist', 0.24);
    on('lean', 0.12);
    on('tip', 0.1);
    on('hip', 0.12);
    if (x.hang < 0.3) on('drop', 0.05);
    for (const w of ['r', 'l', 'rt', 'lt'] as const) {
      const to = beyond(x[w], other[w], k, (w === 'rt' || w === 'lt' ? 0.42 : 0.3) * Math.max(1, much));
      for (let j = 0; j < 3; j++) o[w][j] += to[j] - x[w][j];
    }
  }
  return o;
}
function flowing(c: Cut, at: number[], places: Stance[]): { at: number[]; places: Stance[] } {
  const much = giveOf(c);
  // (Longer about slowing down after it than he'd been set down as: what he'd have spent stood there, he spends getting there.)
  const end = places.length - 2;
  if (end > 0 && c.line[end][1] === c.line[end + 1][1] && at[end] > c.hit + 0.02) {
    const more = 1 + Math.min(0.45, (0.5 * (at[end + 1] - at[end])) / (at[end] - c.hit)) * much;
    at = at.map((t, i) => (i <= end && t > c.hit ? c.hit + (t - c.hit) * more : t));
  }
  const when: number[] = [];
  const out: Stance[] = [];
  for (let i = 0; i < places.length; i++) {
    const same = i > 0 && c.line[i][1] === c.line[i - 1][1];
    if (!same || at[i] - at[i - 1] < 0.035) {
      when.push(at[i]);
      out.push(places[i]);
      continue;
    }
    const before = i > 1 ? places[i - 2] : null;
    const after = i < places.length - 1 ? places[i + 1] : null;
    if (before && !after) {
      // (On past it, and back most of the way.)
      when.push(at[i - 1] + Math.min(0.15, (at[i] - at[i - 1]) * 0.6), at[i]);
      const far = gone(places[i], before, null, much);
      const back = toward(blank(), places[i], far, 0.25);
      back.drop = Math.max(0, back.drop - 0.015 * much);
      out.push(far, back);
    } else {
      // (And off again out of it the sooner, and by degrees: it's as quick by the time it lands.)
      when.push(after ? at[i] - (at[i] - at[i - 1]) * 0.5 * much : at[i]);
      out.push(gone(places[i], before, after, much));
    }
  }
  return { at: when, places: out };
}
/** The places of each, whole, and when: made once. */
const whole = [new Map<Cut, { at: number[]; places: Stance[] }>(), new Map<Cut, { at: number[]; places: Stance[] }>()];
function placesOf(c: Cut, made = false) {
  const had = whole[made ? 1 : 0];
  let w = had.get(c);
  if (!w) {
    const all = made && c.made ? { ...c, line: c.made } : c;
    w = { at: timesOf(all), places: all.line.map(([, p]) => blank(p)) };
    if (made) w = flowing(all === c ? c : { ...all, line: all.line }, w.at, w.places);
    had.set(c, w);
  }
  return w;
}
/** Where a cut has the body at time `t`. (Straight on through each place without stopping at it: a blow that eases into
 *  and out of every pose on its way is no blow.) Written into `o`, if there's one to be written into: there may be a dozen
 *  people striking at once, and it's every frame. */
export function cutAt(c: Cut, t: number, o: Stance = blank(), made = false): Stance {
  const { at: L, places: S } = placesOf(c, made);
  let i = 0;
  while (i < L.length - 2 && t >= L[i + 1]) i++;
  const [t0, t1] = [L[i], L[i + 1]];
  const k = Math.min(1, Math.max(0, (t - t0) / Math.max(1e-6, t1 - t0)));
  const [p, a, b, q] = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(L.length - 1, i + 2)]];
  const tp = L[Math.max(0, i - 1)];
  const tq = L[Math.min(L.length - 1, i + 2)];
  const run = t1 - t0;
  const [k2, k3] = [k * k, k * k * k];
  // (How fast it's going at either end: by the places before and after, and not at all where it rests.)
  const [ka, kb] = [2 * k3 - 3 * k2 + 1, 3 * k2 - 2 * k3];
  // (All of a stroke that's over in four or five frames is seen in one or two of them, if it's eased: it gets under way at once, and
  // goes at an even rate.)
  const brisk = made ? 0 : Math.max(0, Math.min(0.85, 1.2 - run * 10));
  const [dp, dq] = [Math.max(1e-6, t0 - tp), Math.max(1e-6, tq - t1)];
  const go = (w: number, x: number, y: number, z: number) => {
    // (Somebody made whole goes on through each at whatever's between how fast he came and how fast he's off again: and where he turns
    // back on himself, he's still, and nowhere else.)
    if (made) {
      const s = (y - x) / Math.max(1e-6, run);
      const m0 = i === 0 ? 0 : through((x - w) / dp, s, dp, run);
      const m1 = tq === t1 ? 0 : through(s, (z - y) / dq, run, dq);
      return ka * x + (k3 - 2 * k2 + k) * m0 * run + kb * y + (k3 - k2) * m1 * run;
    }
    const m0 = i === 0 || w === x ? 0 : ((y - w) / Math.max(1e-6, t1 - tp)) * run;
    const m1 = tq === t1 || z === y ? 0 : ((z - x) / Math.max(1e-6, tq - t0)) * run;
    return (ka * x + (k3 - 2 * k2 + k) * m0 + kb * y + (k3 - k2) * m1) * (1 - brisk) + (x + (y - x) * k) * brisk;
  };
  for (const n of NUMS) o[n] = go(p[n], a[n], b[n], q[n]);
  for (const w of WAYS) for (let j = 0; j < 3; j++) o[w][j] = go(p[w][j], a[w][j], b[w][j], q[w][j]);
  /** ...and how far along from the one to the next, for what goes round and not across. */
  const along = (w: 'r' | 'l' | 'rt' | 'lt') => {
    const s = round3(a[w], b[w]);
    if (s < 1e-4) return k;
    const m0 = i === 0 ? 0 : through(on(p[w], a[w], a[w], b[w]) / dp, s / run, dp, run);
    const m1 = tq === t1 ? 0 : through(s / run, on(b[w], q[w], a[w], b[w]) / dq, run, dq);
    return Math.min(1, Math.max(0, kb + ((k3 - 2 * k2 + k) * m0 * run + (k3 - k2) * m1 * run) / s));
  };
  // (A hand goes round on the end of its arm: straight from out in front to out behind, it'd be in at his own shoulder on the way, and the
  // elbow would whip over to let it by.)
  for (const w of ['r', 'l'] as const) round(o[w], a[w], b[w], made ? along(w) : kb * (1 - brisk) + k * brisk, w === 'r' ? -1 : 1);
  // (However he's bent, he keeps his eyes on them.)
  o.nod -= o.lean * 0.75;
  for (const w of ['rt', 'lt'] as const) {
    // (More than a quarter turn from one place to the next, it's taken round at an even rate: straight across from the one to the
    // other, it'd go all of that way at once in the middle.)
    const [la, lb] = [Math.hypot(...a[w]), Math.hypot(...b[w])];
    const same = la > 1e-3 && lb > 1e-3 ? (a[w][0] * b[w][0] + a[w][1] * b[w][1] + a[w][2] * b[w][2]) / (la * lb) : 1;
    if (same < 0.1 && same > -0.999) {
      const turn = Math.acos(same);
      const far = made ? along(w) : k;
      const [x, y] = [Math.sin((1 - far) * turn) / la, Math.sin(far * turn) / lb];
      for (let j = 0; j < 3; j++) o[w][j] = a[w][j] * x + b[w][j] * y;
    }
    const far = Math.hypot(...o[w]);
    if (far > 1e-3) for (let j = 0; j < 3; j++) o[w][j] /= far;
  }
  // (Nor does one go through the floor on the way to it.)
  for (const f of ['rf', 'lf'] as const) o[f][1] = Math.max(o[f][1], Math.min(a[f][1], b[f][1]));
  // (A foot that's to be somewhere else is picked up and put there, not slid. One that's off the ground already needs no picking up: a
  // kick's was lifted as high as his hip on the way out, and his knee had nowhere to go but out to the side.)
  if (o.hang < 0.5)
    for (const f of ['rf', 'lf'] as const) {
      const far = Math.hypot(b[f][0] - a[f][0], b[f][2] - a[f][2]);
      if (far > 0.08) o[f][1] += Math.sin(Math.PI * k) * Math.min(0.24, far * 0.32) * Math.max(0, 1 - Math.max(a[f][1], b[f][1]) / 0.3);
    }
  return o;
}
/** How fast through the place between two strokes: none at all if it turns back there. */
function through(came: number, goes: number, long: number, next: number): number {
  if (came * goes <= 0) return 0;
  const [x, y] = [2 * next + long, next + 2 * long];
  return (x + y) / (x / came + y / goes);
}
const round3 = (a: Three, b: Three) => {
  const l = Math.hypot(...a) * Math.hypot(...b);
  return l < 1e-5 ? 0 : Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l)));
};
/** How far round from `a` to `b`, and less than nothing if that's the other way from how `x` goes to `y`. */
const on = (a: Three, b: Three, x: Three, y: Three) => {
  const same = (b[0] - a[0]) * (y[0] - x[0]) + (b[1] - a[1]) * (y[1] - x[1]) + (b[2] - a[2]) * (y[2] - x[2]);
  return Math.sign(same) * round3(a, b);
};
/** A hand that's going more than a third of the way round from where it was taken there by the outside, `k` of the way, at the one distance from
    its shoulder and the one speed, more or less. */
function round(out: Three, a: Three, b: Three, k: number, side: number) {
  const [la, lb] = [Math.hypot(a[0], a[1], a[2]), Math.hypot(b[0], b[1], b[2])];
  if (la < 1e-3 || lb < 1e-3) return;
  const on = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb);
  if (on > 0.2) return;
  const by = Math.min(1, (0.2 - on) * 2.5);
  const mid: Three = [0, 0, 0];
  for (let j = 0; j < 3; j++) mid[j] = a[j] / la + b[j] / lb + (j ? 0 : side * 0.5);
  const lm = Math.hypot(mid[0], mid[1], mid[2]) || 1;
  const [x, y, z] = [(1 - k) * (1 - k), 1.3 * k * (1 - k), k * k];
  for (let j = 0; j < 3; j++) mid[j] = (x * a[j]) / la + (y * mid[j]) / lm + (z * b[j]) / lb;
  // (Drawn in a little as it goes by, as an arm is.)
  const far = ((la + (lb - la) * k) * (1 - k * (1 - k))) / (Math.hypot(mid[0], mid[1], mid[2]) || 1);
  for (let j = 0; j < 3; j++) out[j] += (mid[j] * far - out[j]) * by;
}
/** The last moment before it's let fly: from where it's drawn back to, till then. */
export const cocked = (c: Cut): number => (c.line[0][1] === c.line[1][1] && c.line[1][0] < c.hit ? placesOf(c).at[1] : 0);
/** How far round it's turned (radians). */
export function roundAt(c: Cut, t: number): number {
  if (!c.round || t >= c.round[1]) return 0;
  const way = c.round[2] ?? 1;
  const k = Math.min(1, Math.max(0, (t - c.round[0]) / (c.round[1] - c.round[0])));
  return way * Math.PI * 2 * (k * k * (1.6 - 0.6 * k));
}
