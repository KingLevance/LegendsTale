/* Shadow Travel: you go down into your own shadow and get about as that. Nothing can touch you, and nobody but the great
   ones can see where you've got to. The longer you're down there, the more the next thing of shadow you do is worth: a
   tenth more for every whole second, for twenty seconds. Do anything (another spell, a blow, a jump, the same button
   again) and up you come; what you'd stored is yours for a few seconds after, and goes on one spell of shadow, or a
   weapon's special move if the weapon's of shadow. (The rules are here; sim.ts keeps them, spells12.ts shows them.) */

/** The longest you can stay down (seconds), what each of them's worth, and how long what's stored will keep once you're up. */
export const SHADE_MOST = 20;
export const SHADE_EACH = 0.1;
export const SHADE_KEEPS = 6;
/** How much faster you go. */
export const SHADE_PACE = 1.5;
/** Going down, and coming up again (seconds). */
export const SINKS = 0.4;
export const SURFACES = 0.22;
/** The same button brings you up again, but not till this long after it took you down. */
export const SHADE_AGAIN = 0.5;

export interface Shade {
  /** Seconds in it. */
  t: number;
  /** The blow's button hasn't been let go of since you went down (so it isn't asking you to come up). */
  held: boolean;
}
export interface Steeped {
  more: number;
  left: number;
}
/** How much more a spell of shadow's worth after this long down there (0.1: a tenth). */
export const steepedBy = (t: number) => Math.min(SHADE_MOST, Math.floor(t + 1e-6)) * SHADE_EACH;
/** How far down you are: 0, on your feet; 1, gone. (`up`: seconds of coming up still to go.) */
export function sunk(shade: Shade | null | undefined, up = 0): number {
  const k = shade ? Math.min(1, shade.t / SINKS) : Math.max(0, up / SURFACES);
  return k * k * (3 - 2 * k);
}
