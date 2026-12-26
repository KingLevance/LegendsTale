/* Flying on the Demon Sword's wings. Jump, and jump again (or keep it held) and they open; from there they hold you up by
   themselves, with both thumbs free. You fly the way you steer: heading comes round in a turn, not at once, and speed is
   something you gather, spend on a climb and get back in a dive. Jump held climbs, stroke by stroke; a tap of it folds
   them and you drop. No drawing here: the scene reads what's below and poses the body, the wings and the camera by it. */

/** What the wings make of the running speed you have on the ground. */
export const CRUISE = 1.9;
/** ...and how much more there is on top of that, out of a dive or a dash. */
export const RUSH = 0.5;
export const CEILING = 20;
/** Left to themselves they keep you this far off the ground, and off a roof. */
const CLEAR = 1.8;
const CLIMB = 9;
/** Pressed for less than this, it was a tap. */
const TAP = 0.2;
const STROKE = 0.5;
/** The camera looks down past this (or up past that) and you go down (or up) the way it's looking. */
const DOWNWARD = 0.55;
const UPWARD = 0.14;
/** Windborne's wings: their colours; and with this long left they're going (they thin out, and shed). */
export const GALE = '#3fdcae';
export const GALE_CORE = '#effff9';
export const FADING = 6;
/** How long the roll of a dash in the air takes. */
export const ROLL = 0.5;

export interface Wings {
  open: boolean;
  /** Seconds jump has been held; and whether it's the press that opened them (letting go of that one isn't a tap). */
  held: number;
  fresh: boolean;
  /** Down strokes so far, and seconds to the next of a climb. */
  beats: number;
  stroke: number;
  /** Speed in hand from a dive or a dash (0..1). */
  rush: number;
  /** For the scene: how near to full speed (0..1), how hard round you're coming (radians a second, + to the left), and
      a roll under way. */
  fast: number;
  bank: number;
  roll: { t: number; side: 1 | -1 } | null;
}

export const makeWings = (): Wings => ({ open: false, held: 0, fresh: true, beats: 0, stroke: 0, rush: 0, fast: 0, bank: 0, roll: null });

/** On your feet? A scene's waiting for you to be: if you're on the wing they fold, and down you come to it. */
export function landed(p: { onGround: boolean; wings?: Wings | null }): boolean {
  if (!p.onGround && p.wings) p.wings.open = false;
  return p.onGround;
}

interface Flier {
  y: number;
  vx: number;
  vy: number;
  vz: number;
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The jump button, while you're in the air. True when the wings have just beaten (to be heard). */
export function wingButton(w: Wings, p: Flier, pressed: boolean, held: boolean, dt: number): boolean {
  if (!w.open) {
    // Asked for again, or never let go of and you're on your way down: they open.
    if (!pressed && !(held && w.fresh && p.vy < 0)) return false;
    w.rush = Math.max(w.rush, Math.min(1, -p.vy / 24));
    Object.assign(w, { open: true, fresh: true, held: 0, stroke: STROKE });
    p.vy = Math.max(p.vy * 0.3, 0) + 6;
    w.beats++;
    return true;
  }
  if (pressed) {
    Object.assign(w, { held: 0, fresh: false, stroke: STROKE });
    p.vy += 4;
    w.beats++;
    if (held) return true;
  }
  if (held) {
    w.held += dt;
    if ((w.stroke -= dt) > 0) return false;
    w.stroke += STROKE;
    w.beats++;
    p.vy += 2;
    return true;
  }
  if (!w.fresh && w.held < TAP) {
    w.open = false;
    p.vy = Math.min(p.vy, 0) - 3;
  }
  w.fresh = true;
  w.held = 0;
  return false;
}

export interface Air {
  dt: number;
  /** Your running speed; which way you're steering (a unit) and how far over the stick is. */
  speed: number;
  wx: number;
  wz: number;
  mag: number;
  /** Which way the camera looks, over the ground and down. */
  lookX: number;
  lookZ: number;
  pitch: number;
  held: boolean;
  /** Striking or casting: a little slower. */
  busy: boolean;
  /** The ground (the highest of what's under you and just ahead), and the top of what's there to be cleared, if anything. */
  ground: number;
  roof: number | null;
}

/** One step of flying: how fast you're going, and which way, from here. */
export function soar(w: Wings, p: Flier, a: Air) {
  const { dt } = a;
  const cruise = a.speed * CRUISE;
  const s = Math.hypot(p.vx, p.vz);
  const top = cruise * (1 + RUSH * w.rush) * (a.busy ? 0.8 : 1);
  let turned = 0;
  if (a.mag > 0.05) {
    const want = Math.atan2(a.wx, a.wz);
    // (From a standstill, straight off the way you ask; under way, round in a curve, and the harder the slower.)
    const now = s > 1.5 ? Math.atan2(p.vx, p.vz) : want;
    const off = wrap(want - now);
    const most = (5.2 - 1.7 * Math.min(1, s / cruise)) * dt;
    turned = Math.max(-most, Math.min(most, off));
    const go = top * a.mag * Math.max(0.35, 0.5 + 0.5 * Math.cos(off));
    const next = s + (go - s) * (1 - Math.exp(-(go > s ? 3.2 : 2.2) * dt));
    p.vx = Math.sin(now + turned) * next;
    p.vz = Math.cos(now + turned) * next;
  } else {
    // Let go of: they brake you to a hover. (Not while you're climbing: on a phone it's the same thumb that does both.)
    const k = Math.exp((a.held ? -0.35 : -2.4) * dt);
    p.vx *= k;
    p.vz *= k;
  }
  w.bank += ((dt > 0 ? turned / dt : 0) - w.bank) * (1 - Math.exp(-7 * dt));
  w.fast += (Math.min(1.25, Math.hypot(p.vx, p.vz) / cruise) - w.fast) * (1 - Math.exp(-9 * dt));

  // Up and down: as you're asked, or else level, whatever the ground's doing underneath.
  const along = Math.max(0, p.vx * a.lookX + p.vz * a.lookZ);
  let want = a.held ? CLIMB + 4 * w.rush : 0;
  if (a.pitch > DOWNWARD) want -= Math.min(1, (a.pitch - DOWNWARD) / 0.5) * along * 1.1;
  else if (a.pitch < UPWARD) want += ((UPWARD - a.pitch) / 0.09) * along * 0.35;
  want = Math.min(want, (a.ground + CEILING - p.y) * 2);
  let rate = 4.5;
  const least = Math.max(a.ground + CLEAR, a.roof === null ? -Infinity : a.roof + 0.7);
  if (p.y + Math.min(0, want) * 0.25 < least) {
    want = Math.max(want, Math.min(16, (least - p.y) * 6));
    rate = 10;
  }
  p.vy += (want - p.vy) * (1 - Math.exp(-rate * dt));
  // What falling gives, climbing takes.
  w.rush = Math.min(1, Math.max(0, w.rush + (p.vy < -3 ? -p.vy * 0.09 : p.vy > 3 ? -0.55 : -0.3) * dt));
}
