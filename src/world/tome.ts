/* How you hold a grimoire: open over your left hand, at your chest, and your right does the casting: thrown out flat at
   them, swept across, or flung up. (Laid over the clips, and over the arms' swing on the run: see `tome` in
   characters.ts. scene.ts keeps the book over the hand.) */
import { REST, type Stance, type Three } from './stance';

/** `throw`: palm out at them. `sweep`: across from the left, as a hand of pages is dealt. `raise`: up. */
export type Cast = 'throw' | 'sweep' | 'raise';
export interface Tome {
  way: Cast;
  /** Seconds since it was cast, and how long it's held out. */
  t: number;
  time: number;
  /** Still winding up: held where it is till it's let go. */
  hold?: boolean;
}

/** The body left wholly to the clips. */
const CLIPS: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };
const HELD: Three = [0.42, -0.62, 0.56];
const sm = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};
const mix = (a: Three, b: Three, k: number): Three => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** From where, and to where, the right hand goes; and the trunk's turn, bend and the head's with it. */
const WAYS: Record<Cast, { from: Three; to: Three; twist: [number, number]; lean: number; nod: number; palm: number }> = {
  throw: { from: [-0.5, -0.12, 0.2], to: [-0.12, 0.04, 0.98], twist: [-0.35, 0.38], lean: 0.14, nod: -0.05, palm: 1 },
  sweep: { from: [0.42, -0.02, 0.62], to: [-0.8, 0.12, 0.55], twist: [0.4, -0.3], lean: 0.08, nod: 0, palm: 0.7 },
  raise: { from: [-0.4, -0.5, 0.45], to: [-0.72, 0.6, 0.34], twist: [0, 0.08], lean: -0.1, nod: -0.16, palm: 0.6 },
};
/** Seconds to draw the hand back, and to have it out there. */
const DRAW = 0.05;
const OUT = 0.15;

/** How much of the right arm a cast has, at this point in it (0..1). */
export function reach(c: Tome): number {
  return sm(c.t / 0.07) * (c.hold ? 1 : 1 - sm((c.t - Math.max(0.34, c.time * 0.85)) / 0.22));
}

/** `under` (what the body's doing anyhow; nothing, if only the clips are) with the book held, by `on` (0..1). */
export function reading(under: Stance | null, on: number, cast: Tome | null): Stance {
  const u = under ?? CLIPS;
  const k = cast ? reach(cast) * on : 0;
  const w = cast ? WAYS[cast.way] : null;
  const go = cast ? sm((cast.t - DRAW) / (OUT - DRAW)) : 0;
  // (An arm has three claims on it: the book's, then the stance's under it, and the clips have what's left.)
  const arm = (own: Three, swing: number, want: Three, by: number): [Three, number] => {
    const rest = (1 - by) * (1 - swing);
    return [mix(own, want, by + rest > 0 ? by / (by + rest) : 0), swing * (1 - by)];
  };
  const [r, rs] = arm(u.r, u.rs, w ? mix(w.from, w.to, go) : u.r, k);
  const [l, ls] = arm(u.l, u.ls, mix(HELD, [0.52, -0.52, 0.6], k), on);
  return {
    ...u,
    r,
    rs,
    l,
    ls,
    rp: u.rp + ((w ? w.palm * go : 0) - u.rp) * k,
    // (One arm out before you and the other swinging: they don't pump.)
    pump: u.pump * (1 - on),
    twist: u.twist + (w ? w.twist[0] + (w.twist[1] - w.twist[0]) * go : 0) * k,
    lean: u.lean + (w ? w.lean * go : 0) * k,
    nod: u.nod + (w ? w.nod * go : 0) * k,
  };
}
