/* Pell's feather, on the field: a bare stick with a hook on it, till you come up and hang the feather from it on its
   string. Stood beside and left alone it stops swinging, and then it's pulled out straight, the way everybody's magic is going. (What it's for is in engine/feather.ts;
   how it's drawn is in featherview.ts.) */
export interface FeatherPost {
  x: number;
  z: number;
  /** Which way it's pulled. */
  yaw: number;
  /** Seconds since you hung it up (less than 0: you've still got it), and where you were stood to. */
  up: number;
  from?: { x: number; z: number };
  /** How settled it is, 0 to 1; and the seconds since it was read (less than 0: it hasn't been). */
  k: number;
  read: number;
}
/** Within this of it, metres; keeping still for this long. */
export const BESIDE_POST = 3.6;
export const SETTLES = 3.2;
/** How long it takes to go from your hand up to the hook. */
export const HANGS = 0.7;

export const makePost = (at: { x: number; z: number }, yaw: number): FeatherPost => ({ ...at, yaw, up: -1, k: 0, read: -1 });

/** What there is to say about it, as it happens. */
export function stepPost(f: FeatherPost, p: { x: number; z: number; vx?: number; vz?: number }, still: boolean, dt: number): 'hung' | 'read' | null {
  if (f.read >= 0) {
    f.read += dt;
    return null;
  }
  const near = Math.hypot(p.x - f.x, p.z - f.z) < BESIDE_POST;
  if (f.up < 0) {
    if (!near) return null;
    f.up = 0;
    f.from = { x: p.x, z: p.z };
    return 'hung';
  }
  f.up += dt;
  if (f.up < HANGS) return null;
  // (Fighting beside it only sets it swinging a little: it needn't be begun all over again.)
  f.k = Math.max(0, Math.min(1, f.k + (near && still ? dt / SETTLES : -dt * (near ? 0.12 : 0.3))));
  if (f.k >= 1) {
    f.read = 0;
    return 'read';
  }
  return null;
}
