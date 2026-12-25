/* How big the 3D picture is. expo-gl says once, as the view's made, and never again, though the view itself does change size:
   the phone's still turning on to its side as the game opens, say, and the picture stays upright for good. So on a phone
   it's worked out from where the view's been laid out instead. (No React Native here.) */

export interface Box {
  w: number;
  h: number;
}
/** Phones with more than this many pixels to the point draw the world at this density instead (the menus stay sharp). */
const MAX_DENSITY = 2;
/** How much smaller than the screen it's drawn, on the sharpest of them. */
export const shrunk = (density: number) => Math.max(1, density / MAX_DENSITY);

/** In pixels, for a view of this size (in points), on a screen this sharp. */
export const pixelsOf = (box: Box, density: number): Box => ({ w: Math.max(1, Math.round((box.w * density) / shrunk(density))), h: Math.max(1, Math.round((box.h * density) / shrunk(density))) });

/** Is it still standing up? The game's only ever played on its side, so that's a phone that hasn't finished turning. */
export const upright = (box: Box) => box.h > box.w;
/** How long to give it (ms) before starting anyway. */
export const TURNING = 1500;
