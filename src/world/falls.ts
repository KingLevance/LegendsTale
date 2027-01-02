/* Going down, and getting up again. The clip sat everybody down on the spot, and stood them up like a deckchair: here whoever's
   hit hard enough goes over the way he was hit, the way a post does (slowly, and then all at once), hits the ground, bounces,
   and lies as he fell. He may be flung onto his back; or his knees go and he's down on his face; or he's spun half round by it.
   And if there's any fight left in him he draws his knees in, rocks up off his shoulders and comes up in a crouch.

   The body's tipped over about its feet as one piece (`tilt`, `roll`, `turn`) with a stance on top of it, so there are no clips
   in it and nothing to load. How long anybody's down is the sim's. */
import { blank, type Stance, toward } from './stance';

export type FallWay = 'back' | 'crumple' | 'spun';
/** How the body's set, this moment. (`up` and `along`: how far its feet are off where he stood, in his own sizes: along's ahead.) */
export interface Fallen {
  tilt: number;
  turn: number;
  up: number;
  along: number;
  stance: Stance;
}
/** Seconds from the blow to the ground. */
export const LANDS: Record<FallWay, number> = { back: 0.32, crumple: 0.5, spun: 0.4 };
/** How long it takes to get up again. */
export const RISES = 0.62;

const blownBack = blank({ drop: 0.02, lean: -0.4, nod: 0.3, twist: 0.2, r: [-0.6, 0.35, 0.72], rt: [-0.4, 0.8, 0.5], l: [0.66, 0.2, 0.7], hang: 1, rf: [-0.22, -0.72, 0.62], lf: [0.2, -0.86, 0.36], rb: -0.2 });
/** On his back: arms flung out, one knee not quite down. (Ahead of him's the sky.) */
const ON_HIS_BACK = blank({ drop: 0, lean: 0, nod: -0.1, look: 0.35, twist: 0.1, r: [-0.86, 0.34, -0.14], rt: [-0.94, 0.3, 0.08], l: [0.84, -0.4, -0.12], hang: 1, rf: [-0.3, -0.95, 0.02], lf: [0.22, -0.72, 0.38], lb: 0.3 });
/** ...and as a slim man does it (the rest are as round as they're long, and it's their backsides they lie on): one heel down, one knee up. */
const LAID_OUT: Stance = { ...ON_HIS_BACK, rf: [-0.24, -0.96, -0.17], lf: [0.2, -0.78, -0.15] };
const JARRED = blank({ drop: 0, lean: 0.2, nod: 0.3, look: 0.1, twist: 0, r: [-0.8, 0.2, 0.24], rt: [-0.9, 0.2, 0.3], l: [0.8, -0.2, 0.28], hang: 1, rf: [-0.28, -0.84, 0.44], lf: [0.22, -0.66, 0.6], lb: 0.3 });
const KNEES_GO = blank({ drop: 0.52, lean: 0.4, nod: 0.55, twist: 0.16, r: [-0.4, -0.86, 0.12], rt: [-0.3, -0.5, 0.8], l: [0.12, -0.4, 0.4], rf: [-0.22, 0.02, -0.34], lf: [0.22, 0.02, -0.12], rb: 1.1, lb: 0.8 });
/** On his face: ahead of him's the ground. */
const ON_HIS_FACE = blank({ drop: 0, lean: 0.06, nod: -0.16, look: 0.7, twist: -0.1, r: [-0.66, 0.6, 0.2], rt: [-0.5, 0.84, 0.12], l: [0.5, -0.76, 0.1], hang: 1, rf: [-0.26, -0.96, -0.06], lf: [0.26, -0.8, 0.12], rb: 1.1, lb: 1 });
const SPINS = blank({ drop: 0.16, lean: 0.12, tip: 0.3, nod: 0.2, twist: 0.7, r: [-0.8, 0.3, 0.2], rt: [-0.7, 0.4, -0.5], l: [0.8, 0.24, -0.3], rf: [-0.34, 0.1, 0.3], lf: [0.36, 0, -0.3], rb: 0.4, lb: 0.7 });
/** Getting up: knees drawn in, arms gathered; rocked up off his shoulders; and up out of a crouch. */
const DRAWS_IN = blank({ drop: 0.1, lean: 0.75, nod: 0.45, r: [-0.4, -0.35, 0.62], rt: [-0.4, 0.4, 0.8], l: [0.4, -0.3, 0.66], hang: 1, rf: [-0.24, -0.3, 0.62], lf: [0.22, -0.34, 0.66] });
const ROCKS_UP = blank({ drop: 0.56, lean: 1.05, nod: 0.1, r: [-0.56, -0.6, 0.4], rt: [-0.4, 0.3, 0.86], l: [0.42, -0.5, 0.74], hang: 0.5, rf: [-0.26, -0.44, 0.16], lf: [0.26, -0.44, 0.26] });
const CROUCHES = blank({ drop: 0.52, lean: 0.62, nod: -0.36, r: [-0.6, -0.6, 0.2], rt: [-0.3, 0.6, 0.74], l: [0.3, -0.6, 0.62], rf: [-0.34, 0, -0.32], lf: [0.32, 0, 0.3], rb: 0.6 });
const UP = blank({ drop: 0.1, lean: 0.08, r: [-0.4, -0.7, 0.4], rt: [-0.3, 0.7, 0.66], l: [0.36, -0.6, 0.46], rf: [-0.34, 0, -0.14], lf: [0.32, 0, 0.14] });

const out: Fallen = { tilt: 0, turn: 0, up: 0, along: 0, stance: blank() };
const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const OVER = Math.PI / 2;
/** How far he's from the ground, on his back or on his face: he's not a plank. */
const THICK = 0.24;
/** Off his feet and onto the ground, he's come down behind where he stood by this much less than his height. */
const DRAGGED = 0.42;

const TRUNK = ['lean', 'nod', 'twist', 'tip', 'look', 'hip'] as const;
/** A clip has the start of it: how much of him is this, `t` seconds in. */
const taken = (s: Stance, k: number) => {
  s.walk = 1 - k;
  s.rs = s.ls = 1 - k;
  // (His back and his neck as well: he wasn't bent over it the moment he was hit.)
  for (const n of TRUNK) s[n] *= k;
};

/** Going down, `t` seconds after he was hit. (Good till it's next asked, as the other is.) */
export function falling(way: FallWay, t: number, slim = false): Fallen {
  const lands = LANDS[way];
  const after = t - lands;
  // (A post, going over: hardly at all, and then all at once.)
  const over = Math.min(1, t / lands);
  // (Up off the ground a hand's breadth as he hits it, and down for good.)
  const hop = after > 0 && after < 0.2 ? 0.1 * Math.sin((Math.PI * after) / 0.2) : 0;
  const s = out.stance;
  if (way === 'back') {
    const k = 0.35 * over + 0.65 * over * over;
    out.tilt = -OVER * k + (after > 0 && after < 0.2 ? 0.1 * Math.sin((Math.PI * after) / 0.2) : 0);
    out.turn = 0;
    out.along = DRAGGED * k;
    // (Lifted clean off his heels by it, first.)
    out.up = THICK * k + 0.34 * Math.sin(Math.PI * Math.min(1, over)) + hop;
    if (after < 0.05) toward(s, blownBack, JARRED, soft((t - lands * 0.75) / (lands * 0.25 + 0.05)));
    else toward(s, JARRED, slim ? LAID_OUT : ON_HIS_BACK, soft((after - 0.05) / 0.22));
  } else if (way === 'crumple') {
    // His knees first; and then the rest of him, after them.
    const k = Math.max(0, (t - lands * 0.44) / (lands * 0.56));
    const q = Math.min(1, k * k);
    out.tilt = OVER * q;
    out.turn = 0;
    out.along = -DRAGGED * 0.9 * q;
    out.up = THICK * q + hop * 0.6;
    toward(s, KNEES_GO, ON_HIS_FACE, soft((k - 0.25) / 0.75));
  } else {
    const k = 0.3 * over * over + 0.7 * over * over * over;
    out.tilt = OVER * k;
    out.turn = 2.7 * (1 - (1 - over) * (1 - over));
    out.along = -DRAGGED * k;
    out.up = THICK * k + 0.12 * Math.sin(Math.PI * over) + hop * 0.7;
    toward(s, SPINS, ON_HIS_FACE, soft((over - 0.5) / 0.5));
  }
  taken(s, soft(t / 0.12));
  return out;
}

/** Struck down, he isn't left lying: the beam has him (see `travel` 'up' in sim.ts). Knocked back off his heels, and caught
    before he's half-way to the ground; and then he's drawn up by the chest, head back, everything else hanging. */
const HANGS = blank({ drop: 0, lean: -0.62, nod: -0.6, look: 0.2, twist: 0.1, r: [-0.5, -0.72, -0.4], rt: [-0.3, -0.9, -0.2], l: [0.62, -0.6, -0.42], hang: 1, rf: [-0.14, -0.94, -0.26], lf: [0.12, -0.8, 0.06], lb: 0.5, rb: 0.9 });
export function drawnUp(t: number): Fallen {
  const s = out.stance;
  const k = Math.min(1, t / 0.32);
  const up = soft((t - 0.26) / 0.5);
  out.tilt = -0.72 * k * (0.4 + 0.6 * k) * (1 - 0.55 * up);
  out.turn = 0;
  // (By his middle, once it has him: it's that the beam's about, and not his heels.)
  out.along = -0.12 * k * (1 - up) + 0.95 * Math.sin(-out.tilt) * up;
  out.up = 0.1 * Math.sin(Math.PI * k) * (1 - up);
  toward(s, blownBack, HANGS, up);
  // (Limp, he sways as he's lifted.)
  s.twist += 0.12 * Math.sin(t * 2.6) * up;
  s.tip += 0.1 * Math.sin(t * 3.4 + 1) * up;
  taken(s, soft(t / 0.07));
  return out;
}

/** Up again off his back, `k` of the way (0..1). */
export function rising(k: number, slim = false): Fallen {
  const s = out.stance;
  // Over onto his feet: they're down by the time he's half up, and he comes up over them.
  const u = soft((k - 0.2) / 0.42);
  out.tilt = -OVER * (1 - u);
  out.turn = 0;
  out.up = THICK * (1 - u) + 0.06 * Math.sin(Math.PI * u);
  out.along = DRAGGED * (1 - u);
  if (k < 0.24) toward(s, slim ? LAID_OUT : ON_HIS_BACK, DRAWS_IN, soft(k / 0.24));
  else if (k < 0.46) toward(s, DRAWS_IN, ROCKS_UP, soft((k - 0.24) / 0.22));
  else if (k < 0.64) toward(s, ROCKS_UP, CROUCHES, soft((k - 0.46) / 0.18));
  else toward(s, CROUCHES, UP, soft((k - 0.64) / 0.3));
  taken(s, 1 - soft((k - 0.84) / 0.16));
  return out;
}
