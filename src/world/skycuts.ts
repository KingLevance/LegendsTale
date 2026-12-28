/* The eight cuts in the sky of Skyshear (skyshear.ts), shared with what draws it (props33.ts). */

/** How each of the eight cuts lies across the sky: how far it's tipped from level (radians), and how far over (or under) the
 *  middle of the picture it goes. */
export const SKY_CUTS: readonly (readonly [number, number])[] = [
  [0.55, 0.02], [-0.12, 0.2], [-0.95, -0.05], [0.2, -0.14], [1.25, 0.16], [-0.5, 0.3], [-1.35, -0.24], [0.85, -0.32],
];
