/* What the player is asking for this frame. Touch controls and the keyboard both write here; the simulation reads it. */
export interface Input {
  /** -1..1, right and forward relative to the camera. */
  moveX: number;
  moveY: number;
  /** Held: keep firing staff bolts. */
  cast: boolean;
  /** One-shot presses: set by the controls, cleared by the simulation once used. */
  spells: [boolean, boolean, boolean];
  jump: boolean;
  blink: boolean;
  interact: boolean;
  /** Camera orbit around the hero. */
  camYaw: number;
  camPitch: number;
  camDistance: number;
}

export function makeInput(): Input {
  return { moveX: 0, moveY: 0, cast: false, spells: [false, false, false], jump: false, blink: false, interact: false, camYaw: 0, camPitch: 0.36, camDistance: 9 };
}

export function clampCamera(i: Input) {
  i.camPitch = Math.min(1.2, Math.max(0.05, i.camPitch));
  i.camDistance = Math.min(18, Math.max(4, i.camDistance));
}
