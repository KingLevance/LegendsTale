/* The small things: what a body does while the words, or the game, say it's doing something. Slipping a note under a door;
   knocking, and listening for an answer; sitting over a page with the wrong hand; going through a box of papers; creeping past a
   guard; a look down at a new coat. And what anybody does with themselves when there's nothing to do. They used to stand there.

   Each is a line of stances laid over however they're standing or walking (`aside` in characters.ts), so nothing here can hold
   anybody up: moved, or told to do something else, they're out of it in a moment, from wherever it had got to. Hands in arm's
   lengths from the shoulder, feet in leg's lengths, x to their left, y up, z ahead (stance.ts). What's in their right hand is left
   there: it's the other that does things.

   A new one wants a row in DEEDS; and to be asked for: `deedOf` for you, or by whoever has somebody else do it (scene.ts). */
import type { Sim } from './sim';
import { blank, type Stance, type Three, toward } from './stance';

/** However they're standing: only what's said is changed. (`walk`: 1, the legs are left to it; 0, they're put where it says.) */
const from = (p: Partial<Stance>): Stance => blank({ drop: 0, walk: 1, rs: 1, ls: 1, ...p });
/** With the left hand somewhere; and down on a knee, what's in the right stood up beside them. */
const left = (l: Three, p: Partial<Stance> = {}) => from({ ls: 0, l, ...p });
const down = (l: Three, p: Partial<Stance> = {}) => blank({ drop: 0.6, r: [-0.5, -0.2, 0.44], rt: [-0.04, 1, 0.06], l, rf: [-0.24, 0.12, -0.72], lf: [0.28, 0, 0.44], ...p });
const AS_THEY_WERE = from({});

/** A rod in the right hand, held out over the water; and how it's held the rest of the time. */
const angler = (r: Three, p: Partial<Stance> = {}) => from({ rs: 0, r, ls: p.l ? 0 : 1, ...p });
const ANGLING = angler([-0.2, -0.44, 0.55], { nod: 0.05 });

interface Deed {
  /** When, and how they're set then. */
  line: [number, Stance][];
  /** When it goes back to the beginning of the part that's gone round and round: it's for as long as they're doing it. */
  round?: [number, number];
  /** Where it's come in at from doing something else, with what's in their hand in their hand already. */
  from?: number;
  /** There's a page in their hand, from and till when; a light over their palm, likewise. */
  leaf?: [number, number];
  glow?: [number, number];
}

const PAGE: Three = [-0.04, -0.26, 0.62];
const CHIN: Three = [-0.2, 0.08, 0.42];
/** The wall of a door, at arm's length; and the ear nearly to it. */
const HARKS = { lean: 0.16, tip: 0.1, look: 0.7, nod: 0.12 };

export const DEEDS = {
  // Takes it out, and looks at it. Down on a knee; onto the mat; under, with the tips of his fingers. Listens. Up, and a look at the door.
  slip: {
    line: [
      [0, AS_THEY_WERE], [0.4, left(PAGE, { nod: 0.34, lean: 0.05 })], [0.95, left(PAGE, { nod: 0.38, lean: 0.06 })],
      [1.45, down([0.06, -0.78, 0.6], { lean: 0.56, nod: 0.2 })], [1.65, down([0.04, -0.84, 0.62], { lean: 0.62, nod: 0.16 })],
      [2.25, down([0, -0.62, 0.86], { drop: 0.62, lean: 0.86, nod: -0.06 })], [2.5, down([0, -0.62, 0.86], { drop: 0.62, lean: 0.84, nod: -0.1 })],
      [2.95, down([0.12, -0.5, 0.6], { lean: 0.44, look: 0.62, tip: -0.12, nod: 0.1 })], [4, down([0.12, -0.52, 0.58], { lean: 0.46, look: 0.7, tip: -0.14, nod: 0.12 })],
      [4.7, left([0.3, -0.8, 0.2], { sink: 0.06, lean: 0.14, nod: 0.1 })], [5.2, left([0.24, -0.9, 0.14], { nod: 0.08 })], [6.4, left([0.24, -0.9, 0.14], { nod: 0.08 })], [7, AS_THEY_WERE],
    ],
    leaf: [0.2, 1.62],
  },
  // Three raps, and an ear for whoever's coming. (Nobody is.)
  knock: {
    line: [
      [0, AS_THEY_WERE], [0.42, left([-0.12, 0.24, 0.6])], [0.52, left([-0.12, 0.24, 0.76])], [0.64, left([-0.12, 0.26, 0.6])], [0.74, left([-0.12, 0.24, 0.76])],
      [0.86, left([-0.12, 0.26, 0.6])], [0.96, left([-0.12, 0.24, 0.77])], [1.12, left([-0.1, 0.16, 0.56], { nod: 0.04 })],
      [1.75, left([0.06, -0.3, 0.6], HARKS)], [3.2, left([0.06, -0.32, 0.58], { ...HARKS, look: 0.76 })], [3.9, left([0.24, -0.9, 0.14], { nod: 0.2 })], [4.8, AS_THEY_WERE],
    ],
  },
  // What to put?
  think: {
    line: [
      [0, AS_THEY_WERE], [0.55, left(CHIN, { nod: 0.16, lean: 0.06, tip: 0.05 })], [2.4, left(CHIN, { nod: 0.2, lean: 0.07, tip: 0.05, look: 0.12 })],
      [3.1, left(CHIN, { nod: -0.24, lean: -0.02, tip: -0.04, look: -0.3 })], [4.6, left(CHIN, { nod: -0.28, lean: -0.02, tip: -0.04, look: -0.38 })], [5.6, left(CHIN, { nod: 0.16, lean: 0.06, tip: 0.05 })],
    ],
    round: [0.55, 5.6],
  },
  // With the hand he doesn't use: a word at a time, and a look at how it's come out.
  write: {
    line: [
      [0, AS_THEY_WERE], [0.6, left([0.12, -0.46, 0.72], { lean: 0.32, nod: 0.2, tip: 0.05 })], [1, left([0.04, -0.47, 0.72], { lean: 0.33, nod: 0.22, tip: 0.05 })],
      [1.4, left([-0.04, -0.46, 0.73], { lean: 0.33, nod: 0.22, look: -0.06, tip: 0.04 })], [1.8, left([-0.12, -0.47, 0.72], { lean: 0.34, nod: 0.22, look: -0.12, tip: 0.04 })],
      [2.1, left([-0.12, -0.36, 0.66], { lean: 0.16, nod: 0.2, look: -0.1, tip: -0.08 })], [2.7, left([-0.1, -0.36, 0.66], { lean: 0.14, nod: 0.2, look: 0.02, tip: -0.12 })],
      [3.2, left([0.12, -0.46, 0.72], { lean: 0.32, nod: 0.2, tip: 0.05 })],
    ],
    round: [0.6, 3.2],
  },
  // Held up to the light there is, and gone down line by line.
  read: {
    line: [
      [0, AS_THEY_WERE], [0.45, left(PAGE, { nod: 0.24, look: 0.08 })], [1.9, left(PAGE, { nod: 0.27, look: -0.06 })], [2.1, left(PAGE, { nod: 0.27, look: 0.08 })],
      [3.5, left([-0.04, -0.22, 0.6], { nod: 0.3, look: -0.06, lean: 0.04 })], [3.8, left(PAGE, { nod: 0.24, look: 0.08 })],
    ],
    round: [0.45, 3.8],
    leaf: [0.15, 1e9],
  },
  // Into the box with both hands, one after the other.
  rummage: {
    line: [
      [0, AS_THEY_WERE], [0.26, from({ rs: 0, ls: 0, sink: 0.24, lean: 0.62, nod: 0.12, r: [-0.16, -0.62, 0.62], l: [0.16, -0.5, 0.7] })],
      [0.46, from({ rs: 0, ls: 0, sink: 0.26, lean: 0.66, twist: 0.12, nod: 0.12, r: [-0.14, -0.46, 0.76], l: [0.14, -0.7, 0.56] })],
      [0.66, from({ rs: 0, ls: 0, sink: 0.24, lean: 0.62, twist: -0.12, nod: 0.12, r: [-0.16, -0.7, 0.56], l: [0.12, -0.46, 0.76] })],
      [0.86, from({ rs: 0, ls: 0, sink: 0.24, lean: 0.62, nod: 0.12, r: [-0.16, -0.62, 0.62], l: [0.16, -0.5, 0.7] })],
    ],
    round: [0.26, 0.86],
  },
  // Low, light and close in; head up.
  creep: { line: [[0, AS_THEY_WERE], [0.3, left([0.34, -0.5, 0.46], { sink: 0.17, lean: 0.34, nod: -0.24, lp: 0.3 })]], round: [0.3, 0.3] },
  // ...and stood still: right down, and looking out from under his hat.
  crouch: { line: [[0, AS_THEY_WERE], [0.34, left([0.24, -0.66, 0.5], { walk: 0, drop: 0.46, lean: 0.66, nod: -0.5, rf: [-0.26, 0, -0.3], lf: [0.26, 0, 0.3], rb: 0.6 })]], round: [0.34, 0.34] },
  // Off the end of the Sky Dock (the rod itself's laid from his hand: see dock.ts). Out with it, over the shoulder and away; and
  // stood there; up on his toes, and all his weight back on it, with a hand out for whatever's coming; and that one got away.
  cast: {
    line: [
      [0, AS_THEY_WERE], [0.3, ANGLING], [0.58, angler([-0.34, 0.42, -0.12], { lean: -0.12, twist: -0.3, look: 0.26, l: [0.3, -0.2, 0.55] })],
      [0.72, angler([-0.16, 0.1, 0.8], { lean: 0.2, twist: 0.2, look: -0.1, l: [0.34, -0.7, 0.1] })], [1, angler([-0.18, -0.18, 0.7], { lean: 0.12, twist: 0.1 })], [1.25, ANGLING], [2.4, ANGLING], [2.8, AS_THEY_WERE],
    ],
    from: 0.3,
  },
  angle: { line: [[0, AS_THEY_WERE], [0.35, ANGLING], [1.95, angler([-0.2, -0.46, 0.55], { nod: 0.08, lean: 0.03 })], [3.55, ANGLING]], round: [0.35, 3.55] },
  strain: { line: [[0, AS_THEY_WERE], [0.3, ANGLING], [0.42, angler([-0.14, -0.3, 0.78], { lean: 0.24, nod: 0.1 })], [0.52, angler([-0.16, -0.36, 0.76], { lean: 0.2, nod: 0.1 })], [0.62, angler([-0.14, -0.3, 0.78], { lean: 0.24, nod: 0.1 })]], round: [0.42, 0.62] },
  heave: {
    line: [
      [0, AS_THEY_WERE], [0.3, angler([-0.14, -0.3, 0.78], { lean: 0.24 })], [0.5, angler([-0.26, 0.24, 0.42], { lean: -0.24, nod: -0.16, l: [0.26, -0.3, 0.5] })], [0.8, angler([-0.3, 0.1, 0.4], { lean: -0.2, nod: -0.34, l: [0.3, 0.1, 0.6] })],
      [1.25, angler([-0.3, -0.4, 0.4], { nod: -0.1, l: [0.2, 0.06, 0.66] })], [3, angler([-0.3, -0.42, 0.4], { nod: 0.02, l: [0.2, 0.04, 0.64] })], [3.5, AS_THEY_WERE],
    ],
    from: 0.3,
  },
  missed: { line: [[0, AS_THEY_WERE], [0.3, angler([-0.2, 0.1, 0.5], { lean: -0.16 })], [0.6, angler([-0.24, -0.5, 0.5], { nod: 0.34, lean: 0.12, l: [0.36, -0.8, 0.2] })], [1.1, ANGLING], [1.6, ANGLING], [2, AS_THEY_WERE]], from: 0.3 },
  // Bowed under a box that's on his back, a hand up to the rope of it.
  haul: { line: [[0, AS_THEY_WERE], [0.35, left([-0.06, -0.1, 0.3], { sink: 0.08, lean: 0.36, nod: -0.22 })]], round: [0.35, 0.35] },
  // Something new on: down at one side of it, then the other; a tug at the front; and that'll do.
  // (His arms stay down: it's the first anybody sees of him in it, and with one of them held out to be looked at he was stuck like that. And what's
  // in the right hand stays where it is: swung about to look at a sleeve, a staff goes through the floor.)
  tryOn: {
    line: [
      [0, AS_THEY_WERE], [0.35, from({ nod: 0.24, look: 0.4, twist: 0.2, tip: 0.04 })], [0.85, from({ nod: 0.26, look: 0.5, twist: 0.26, tip: 0.05 })],
      [1.4, from({ nod: 0.24, look: -0.5, twist: -0.26, tip: -0.05 })], [1.75, from({ nod: 0.24, look: -0.46, twist: -0.24, tip: -0.05 })],
      [2.15, left([-0.12, -0.36, 0.34], { nod: 0.34, lean: 0.04, rests: 1 })], [2.35, left([-0.12, -0.5, 0.34], { nod: 0.36, lean: 0.05, rests: 1 })], [2.6, from({ nod: 0.08 })],
      [2.8, from({ nod: -0.14, lean: -0.06 })], [3.2, from({ nod: -0.12, lean: -0.06 })], [3.7, AS_THEY_WERE],
    ],
  },
  // What's in the right hand put away, through a way of its own (`drawArms` in scene.ts): held out to it, let go, and the hand shaken loose.
  stow: {
    line: [
      [0, AS_THEY_WERE], [0.16, from({ rs: 0, r: [-0.6, -0.42, 0.52], rt: [-0.3, 0.86, 0.4], look: -0.3, twist: -0.12 })], [0.36, from({ rs: 0, r: [-0.72, -0.3, 0.44], rt: [-0.4, 0.86, 0.3], look: -0.34, twist: -0.18 })],
      [0.5, from({ rs: 0, r: [-0.6, -0.6, 0.36], rt: [-0.4, 0.8, 0.4], look: -0.1, twist: -0.06 })], [0.85, AS_THEY_WERE],
    ],
  },
  // --- With a pet (see pet.ts) ---
  // Down on a knee to it, a hand on its head, round and round behind its ears.
  patLow: {
    line: [
      [0, AS_THEY_WERE], [0.5, down([0.1, -0.5, 0.72], { lean: 0.4, nod: 0.24 })], [0.8, down([0.2, -0.56, 0.7], { lean: 0.42, nod: 0.26, tip: 0.05 })],
      [1.1, down([0.06, -0.58, 0.76], { lean: 0.42, nod: 0.26, tip: -0.03 })], [1.4, down([0.1, -0.5, 0.72], { lean: 0.4, nod: 0.24 })],
    ],
    round: [0.5, 1.4],
  },
  // The same, stood up, once it's as tall as that.
  pat: {
    line: [
      [0, AS_THEY_WERE], [0.45, left([0.06, -0.14, 0.78], { lean: 0.1, nod: 0.12 })], [0.8, left([0.2, -0.2, 0.76], { lean: 0.12, nod: 0.14, tip: 0.05 })],
      [1.15, left([-0.04, -0.22, 0.78], { lean: 0.12, nod: 0.14, tip: -0.04 })], [1.5, left([0.06, -0.14, 0.78], { lean: 0.1, nod: 0.12 })],
    ],
    round: [0.45, 1.5],
  },
  // Its forehead to theirs.
  brow2: { line: [[0, AS_THEY_WERE], [0.7, left([0.24, -0.06, 0.7], { lean: 0.2, nod: 0.3 })], [2, left([0.24, -0.08, 0.7], { lean: 0.22, nod: 0.34 })], [3.2, left([0.24, -0.06, 0.7], { lean: 0.2, nod: 0.3 })]], round: [0.7, 3.2] },
  // From the waist, and held.
  bow: { line: [[0, AS_THEY_WERE], [0.8, left([-0.2, -0.34, 0.3], { lean: 0.72, nod: 0.3 })], [1.9, left([-0.2, -0.34, 0.3], { lean: 0.76, nod: 0.32 })], [2.8, AS_THEY_WERE]] },
  // An arm out for it to come down on; and a hand held flat.
  perch: { line: [[0, AS_THEY_WERE], [0.4, left([0.62, -0.02, 0.62], { nod: -0.02, look: 0.42, tip: -0.03 })]], round: [0.4, 0.4] },
  palm: { line: [[0, AS_THEY_WERE], [0.45, left([0.14, -0.1, 0.72], { nod: 0.04, look: 0.1, lp: 0.2 })]], round: [0.45, 0.45] },
  // Nearly had over; and that stung.
  staggered: { line: [[0, AS_THEY_WERE], [0.16, left([0.6, -0.1, 0.3], { lean: -0.26, nod: 0.2, tip: 0.1 })], [0.5, left([0.5, -0.4, 0.3], { lean: 0.16, nod: 0.1, tip: -0.06 })], [1, AS_THEY_WERE]] },
  zapped: { line: [[0, AS_THEY_WERE], [0.13, left([0.5, 0.2, 0.3], { lean: -0.2, nod: -0.2 })], [0.26, left([0.44, 0, 0.36], { lean: -0.1, nod: 0.06, tip: 0.06 })], [0.5, left([0.4, -0.1, 0.46], { nod: 0.26, tip: -0.05 })], [1.3, AS_THEY_WERE]] },
  // Off, and held onto.
  hat: { line: [[0, AS_THEY_WERE], [0.5, left([-0.02, 0.86, 0.12], { nod: 0.16, lean: -0.05 })], [1, left([0.04, 0.88, 0.1], { nod: 0.22, tip: 0.08 })], [1.5, left([-0.04, 0.86, 0.12], { nod: 0.14, tip: -0.06 })], [2.2, AS_THEY_WERE]] },
  // --- With nothing to do ---
  // Who's about?
  gaze: {
    line: [
      [0, AS_THEY_WERE], [0.7, from({ look: 0.6, twist: 0.16, nod: -0.04 })], [1.9, from({ look: 0.68, twist: 0.18, nod: -0.06 })], [2.9, from({ look: -0.52, twist: -0.16, nod: -0.16 })],
      [4.2, from({ look: -0.6, twist: -0.18, nod: -0.2 })], [5, AS_THEY_WERE],
    ],
  },
  // A hand to his brow, and what's on it put straight.
  brow: {
    line: [
      [0, AS_THEY_WERE], [0.5, left([-0.1, 0.68, 0.34], { nod: 0.12 })], [0.8, left([-0.04, 0.68, 0.34], { nod: 0.2, tip: 0.06 })], [1.1, left([-0.14, 0.7, 0.34], { nod: 0.1, tip: -0.06 })],
      [1.35, left([-0.08, 0.68, 0.34], { nod: 0.06 })], [2, AS_THEY_WERE],
    ],
  },
  // His shoulders, and the back of his neck.
  roll: {
    line: [
      [0, AS_THEY_WERE], [0.5, from({ lean: -0.14, tip: 0.16, nod: 0.06 })], [0.95, from({ lean: -0.18, tip: -0.12, nod: -0.2 })], [1.4, from({ lean: 0.02, tip: -0.18, nod: 0.18 })],
      [1.9, from({ lean: 0.08, tip: 0.1, nod: 0.24 })], [2.5, AS_THEY_WERE],
    ],
  },
  // Up on his toes, an arm over his head, and a yawn.
  stretch: {
    line: [
      [0, AS_THEY_WERE], [0.7, left([0.34, 0.6, 0.3], { lean: -0.12, nod: -0.2 })], [1.3, left([0.2, 0.97, -0.02], { sink: -0.04, lean: -0.24, nod: -0.4, tip: -0.12 })],
      [2.1, left([0.14, 0.98, -0.06], { sink: -0.05, lean: -0.27, nod: -0.44, tip: -0.16 })], [2.7, left([0.7, 0.1, 0.1], { lean: 0.02, nod: 0.06 })], [3.3, AS_THEY_WERE],
    ],
  },
  // Weight on the one leg, and the toe of the other at a stone.
  scuff: {
    line: [
      [0, AS_THEY_WERE], [0.5, from({ walk: 0, drop: 0.03, tip: -0.06, nod: 0.34, look: 0.1, rf: [-0.12, 0, 0], lf: [0.2, 0.01, 0.26], lb: 0.3 })], [0.85, from({ walk: 0, drop: 0.03, tip: -0.06, nod: 0.38, look: 0.1, rf: [-0.12, 0, 0], lf: [0.16, 0.08, -0.3], lb: 0.9 })],
      [1.05, from({ walk: 0, drop: 0.03, tip: -0.07, nod: 0.36, look: 0.1, rf: [-0.12, 0, 0], lf: [0.18, 0.12, 0.6], lb: -0.3 })], [1.5, from({ walk: 0, drop: 0.02, nod: 0.1, rf: [-0.12, 0, 0], lf: [0.18, 0, 0.06] })], [2, AS_THEY_WERE],
    ],
  },
  // A light in his palm, turned over, and shut away again.
  spark: {
    line: [
      [0, AS_THEY_WERE], [0.6, left([0.06, -0.3, 0.6], { nod: 0.22, look: 0.14, lp: 0.2 })], [1.6, left([0.12, -0.24, 0.62], { nod: 0.2, look: 0.2, tip: 0.05, lp: 0.2 })],
      [2.6, left([0.02, -0.24, 0.62], { nod: 0.22, look: 0.08, tip: -0.04, lp: 0.2 })], [2.9, left([0.04, -0.3, 0.56], { nod: 0.24, look: 0.1 })], [3.5, AS_THEY_WERE],
    ],
    glow: [0.6, 2.7],
  },
  // To whoever they're with: yes, yes; and, well, who's to say.
  nods: { line: [[0, AS_THEY_WERE], [0.3, from({ nod: 0.2 })], [0.55, from({ nod: 0.02 })], [0.8, from({ nod: 0.2, tip: 0.04 })], [1.1, from({ nod: 0.03, tip: 0.05 })], [1.6, AS_THEY_WERE]] },
  shrug: {
    line: [
      [0, AS_THEY_WERE], [0.4, left([0.54, -0.4, 0.42], { tip: 0.1, nod: 0.06, lean: -0.04, lp: 0.3 })], [0.6, left([0.58, -0.32, 0.42], { tip: 0.14, nod: 0.02, lean: -0.05, sink: -0.02, lp: 0.3 })],
      [1.1, left([0.58, -0.34, 0.42], { tip: 0.13, nod: 0.02, lean: -0.05, lp: 0.3 })], [1.7, AS_THEY_WERE],
    ],
  },
} satisfies Record<string, Deed>;
export type DeedId = keyof typeof DEEDS;

const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
export const lasts = (id: DeedId): number => {
  const d: Deed = DEEDS[id];
  return d.round ? Infinity : d.line[d.line.length - 1][0];
};
/** How they're set, `t` seconds into it (written into `o`). */
export function setAt(id: DeedId, t: number, o: Stance): Stance {
  const d: Deed = DEEDS[id];
  const { line, round } = d;
  if (round && t > round[1]) t = round[1] > round[0] ? round[0] + ((t - round[0]) % (round[1] - round[0])) : round[1];
  let i = 0;
  while (i < line.length - 1 && t >= line[i + 1][0]) i++;
  const next = line[i + 1];
  if (!next) return toward(o, line[i][1], line[i][1], 0);
  return toward(o, line[i][1], next[1], soft((t - line[i][0]) / (next[0] - line[i][0])));
}
export const during = (span: [number, number] | undefined, t: number) => !!span && t >= span[0] && t < span[1];

/** What there is to do when there's nothing to: the first few for anybody, whatever they're wearing or carrying. */
export const FIDGETS: DeedId[] = ['gaze', 'roll', 'brow', 'scuff', 'stretch', 'spark'];
/** Two people talking, whichever of them it isn't. */
export const LISTENS: DeedId[] = ['nods', 'shrug', 'nods'];

/** Somebody doing things, one after another: it's always from wherever the last had got to, and back to how they stand. */
export class Doing {
  id: DeedId | null = null;
  t = 0;
  private now = blank();
  private was = blank();
  private set = blank();
  /** How much of `was` is left; and how much of any of it they've been given over to. */
  private left = 0;
  private k = 0;
  private out = { pose: this.set, k: 0 };

  /** Do this (nothing: whatever they were at, no more of it). `t`: from there in it. */
  start(id: DeedId | null, t = 0) {
    if (id === this.id && t === 0) return;
    toward(this.was, this.set, this.set, 0);
    this.left = this.k > 0.01 ? 1 : 0;
    this.id = id;
    // (From one thing that goes on and on to another: straight across, and not by way of standing up.)
    const deed = id && (DEEDS[id] as Deed);
    this.t = !t && this.left && deed ? (deed.from ?? deed.round?.[0] ?? 0) : t;
  }
  update(dt: number): { pose: Stance; k: number } | null {
    this.t += dt;
    if (this.id && this.t >= lasts(this.id)) this.id = null;
    this.left = Math.max(0, this.left - dt / 0.3);
    if (this.id) {
      setAt(this.id, this.t, this.now);
      // (Every one of them begins with how they already stand, so there's nothing to come into it from.)
      this.k = this.left > 0 ? Math.min(1, this.k + dt / 0.3) : 1;
    } else {
      this.k = Math.max(0, this.k - dt / 0.35);
      if (this.k <= 0) return null;
    }
    if (this.id) toward(this.set, this.now, this.was, soft(this.left));
    this.out.k = soft(this.k);
    return this.out;
  }
  has(what: 'leaf' | 'glow') {
    return !!this.id && during((DEEDS[this.id] as Deed)[what], this.t);
  }
}

type Laid = { pose: Stance; k: number };
const gripped = { pose: blank(), k: 1 };
/** Whatever else they're at, the rod stays in their right hand. */
export function withRod(on: Laid | null): Laid {
  toward(gripped.pose, ANGLING, on?.pose ?? ANGLING, on?.k ?? 0);
  gripped.pose.rs = 0;
  for (let i = 0; i < 3; i++) gripped.pose.r[i] = ANGLING.r[i];
  return gripped;
}
const [first, second] = [blank(), blank()];
const together: Laid = { pose: second, k: 1 };
/** One thing laid over another: what they were at, going off, and what they're saying, coming on. */
export function over(under: Laid | null, on: Laid | null): Laid | null {
  if (!on || !under) return on ?? under;
  toward(second, toward(first, AS_THEY_WERE, under.pose, under.k), on.pose, on.k);
  return together;
}

const looks = blank({ drop: 0, walk: 1, rs: 1, ls: 1 });
const looked = { pose: looks, k: 1 };
/** Turned to look at whoever's talking, `turn` to their left: the head first, and the shoulders after it. */
export function regard(turn: number, nod = 0) {
  looks.look = turn * 0.72;
  looks.twist = turn * 0.28;
  looks.nod = nod;
  return looked;
}
/** How far round to look to see something: never further than a neck goes. */
export const glanceAt = (x: number, z: number, yaw: number, tx: number, tz: number) => {
  const a = Math.atan2(tx - x, tz - z) - yaw;
  return Math.max(-1.15, Math.min(1.15, Math.atan2(Math.sin(a), Math.cos(a))));
};

/** What you're in the middle of, if it's anything the game knows of. (Not what you fight with: that's not for here.) */
export function deedOf(sim: Sim): DeedId | null {
  const c = sim.council;
  if (c) {
    if (c.order === 'door') return 'slip';
    if (c.order === 'write') return 'write';
    if (c.order === 'press') return 'knock';
    if (c.view === 'paper') return 'think';
    return c.view === 'knock' ? 'knock' : null;
  }
  if (sim.tackle && (sim.fish || sim.near?.id === 'fish') && !sim.player.travel) {
    const s = sim.fish?.stage;
    return s === 'cast' ? 'cast' : s === 'bite' ? 'strain' : s === 'pull' ? 'heave' : s === 'miss' ? 'missed' : 'angle';
  }
  const b = sim.battle;
  const p = sim.player;
  const m = sim.den?.guests.find((g) => g.m.you)?.m ?? sim.pet;
  if (!b && m?.you && !p.travel) return m.you;
  if (!b || p.down > 0 || p.travel || sim.cut || !p.onGround) return null;
  const n = b.night;
  if (n?.page || (b.siege?.stage === 'reading' && !b.siege.read)) return 'read';
  if (p.casting > 0 || p.charge > 0 || p.dash) return null;
  const low = Math.hypot(p.vx, p.vz) > 0.6 ? 'creep' : 'crouch';
  if (n?.kind === 'records') return n.search > 0 ? 'rummage' : (n.stage === 'sneak' || n.stage === 'out') && !b.result ? low : null;
  if (n?.kind === 'embers') return n.things.some((q) => q.is === 'held') ? 'haul' : null;
  // (After Rime, or with Perrin after you, and standing in the smoke.)
  if (b.stalk && (b.stalk.stage === 'walk' || b.stalk.stage === 'stop' || b.stalk.stage === 'look')) return low;
  return b.cause?.stage === 'hunt' && b.cause.chase?.stage === 'hunt' ? low : null;
}
