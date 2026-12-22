/* What the player is asking for this frame. Touch controls and the keyboard both write here; the simulation reads it. */
export interface Input {
  /** -1..1, right and forward relative to the camera. */
  moveX: number;
  moveY: number;
  /** Held: keep firing staff bolts. */
  cast: boolean;
  /** Held: wind up a heavy blow, let go when it's released. */
  heavy: boolean;
  /** One-shot presses: set by the controls, cleared by the simulation once used. */
  spells: [boolean, boolean, boolean];
  /** Held: that spell's button is still down (a few spells do more for it). */
  spellHeld: [boolean, boolean, boolean];
  /** Turns of the spell wheel asked for (+1 brings the next spell up, -1 the one before); cleared once done. */
  spin: number;
  jump: boolean;
  /** Jump is still held down (wings keep you up while it is). */
  jumpHeld: boolean;
  blink: boolean;
  /** Which way to dash, as for moveX and moveY; both 0, the way you're going (or were, a moment ago). */
  blinkX: number;
  blinkY: number;
  interact: boolean;
  /** One-shot: unleash your special move (when its meter is full). */
  special: boolean;
  /** Camera orbit around the hero. */
  camYaw: number;
  camPitch: number;
  camDistance: number;
  /** Turning asked for by a drag and not yet given: it's paid out over the next few frames (see WorldRuntime.steerCamera),
      so a finger's uneven reports don't show. */
  lookYaw: number;
  lookPitch: number;
  /** Seconds since a finger (or the mouse) last turned the camera: while it's doing so, nothing else steers it. */
  lookAge: number;
}

/** How far behind you the camera sits to begin with; a pinch (or the mouse wheel) moves it between these. */
export const CAMERA_DISTANCE = 8.5;
export const CAMERA_NEAREST = 3.5;
export const CAMERA_FARTHEST = 18;

export function makeInput(): Input {
  return { moveX: 0, moveY: 0, cast: false, heavy: false, spells: [false, false, false], spellHeld: [false, false, false], spin: 0, jump: false, jumpHeld: false, blink: false, blinkX: 0, blinkY: 0, interact: false, special: false, camYaw: 0, camPitch: 0.32, lookYaw: 0, lookPitch: 0, camDistance: CAMERA_DISTANCE, lookAge: 9 };
}

export function clampCamera(i: Input) {
  i.camPitch = Math.min(1.2, Math.max(0.05, i.camPitch));
  i.camDistance = Math.min(CAMERA_FARTHEST, Math.max(CAMERA_NEAREST, i.camDistance));
}
