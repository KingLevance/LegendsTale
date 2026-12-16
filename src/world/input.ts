/* What the player is asking for this frame. Touch controls and the keyboard both write here; the simulation reads it. */
export interface Input {
  /** -1..1, right and forward relative to the camera. */
  moveX: number;
  moveY: number;
  /** Held buttons. */
  attack: boolean;
  /** One-shot presses: set by the controls, cleared by the simulation once used. */
  jump: boolean;
  dash: boolean;
  /** Camera orbit around the hero. */
  camYaw: number;
  camPitch: number;
  camDistance: number;
}

export function makeInput(): Input {
  return { moveX: 0, moveY: 0, attack: false, jump: false, dash: false, camYaw: 0, camPitch: 0.42, camDistance: 9 };
}

export function clampCamera(i: Input) {
  i.camPitch = Math.min(1.2, Math.max(0.08, i.camPitch));
  i.camDistance = Math.min(18, Math.max(4, i.camDistance));
}
