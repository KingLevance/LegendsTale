/* What there is on a game controller, and how it's told of: by the browser on the web, or by the app (modules/gamepad). */
/** The buttons, by their place on the pad (the web's "standard" order; the names are a PlayStation pad's). */
export const B = { cross: 0, circle: 1, square: 2, triangle: 3, l1: 4, r1: 5, l2: 6, r2: 7, create: 8, options: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15, touch: 17 } as const;

export interface Pad {
  /** The sticks, -1..1: right, and up. */
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  /** Which buttons are down, a bit for each. */
  held: number;
  kind: 'ps' | 'other';
}

/** A trigger's down from here on. */
const TRIGGER = 0.3;

/** What the browser says of a pad, put the way we have it. */
export function fromWeb(g: { id: string; axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] }): Pad {
  let held = 0;
  g.buttons.forEach((b, i) => {
    if (b.pressed || b.value > TRIGGER) held |= 1 << i;
  });
  return { lx: g.axes[0] ?? 0, ly: -(g.axes[1] ?? 0), rx: g.axes[2] ?? 0, ry: -(g.axes[3] ?? 0), held, kind: /dualsense|dualshock|playstation|054c|wireless controller/i.test(g.id) ? 'ps' : 'other' };
}

export function fromNative(v: number[]): Pad {
  let held = v[6];
  if (v[4] > TRIGGER) held |= 1 << B.l2;
  if (v[5] > TRIGGER) held |= 1 << B.r2;
  return { lx: v[0], ly: v[1], rx: v[2], ry: v[3], held, kind: v[7] === 1 ? 'ps' : 'other' };
}
