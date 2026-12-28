/* What each part of a controller does, out in the world. (In a window it moves about the window instead: see focus.ts.) */
import { CAMERA_DISTANCE, type Input } from '../world/input';
import { B, type Pad } from './buttons';

/** The sticks: nothing in the middle this far out, and everything by this far. */
const DEAD = 0.14;
const FULL = 0.94;
/** How fast a stick held right over turns the view (radians a second). */
const TURN = 3.3;
const TIP = 1.9;
/** Passing a lock along takes a flick of the right stick, and nothing less, or a thumb only resting there would do it: from
    the middle (within this much of it), right over to one side (this far, and this much more across than up or down), and
    quickly (seconds). Once each time, however long it's held. */
const PASSED = 0.35;
const PASS = 0.8;
const ACROSS = 1.7;
const FLICK = 0.16;
/** The camera's three distances, one after another. */
const ZOOM = [CAMERA_DISTANCE, 12.5, 5.6];

/** A stick with the slack taken out of the middle of it (all of it together, so it's as easy to go any way). */
export function stick(x: number, y: number) {
  const d = Math.hypot(x, y);
  if (d < DEAD) return { x: 0, y: 0, d: 0 };
  const k = Math.min(1, (d - DEAD) / (FULL - DEAD));
  return { x: (x / d) * k, y: (y / d) * k, d: k };
}

export interface World {
  input: Input;
  locked: boolean;
  /** Your light against theirs: there's nothing to do but push. */
  clash: boolean;
  /** By somebody (or a door) with something for you. */
  near: boolean;
  /** Unarmed (nothing but walking, and a jump); and with no dash either. */
  noFight: boolean;
  noDash: boolean;
  /** A great move's playing, or you're on your way in or out: there's nothing to press. */
  quiet: boolean;
  /** ...but for one spell, if you say so in time (see world/duets.ts). */
  asked: boolean;
  lock(): void;
  /** The lock goes to the next foe over on that side of the one it's on. */
  pass(side: 1 | -1): void;
  talk(): void;
  push(): void;
  hurry(): void;
}

/** What it was doing a moment ago. */
export interface Was {
  held: number;
  moving: boolean;
  /** The right stick's been used to pass the lock, and hasn't come back to the middle yet. */
  passed: boolean;
  /** It can't be a flick till it's been back there (it was over before you'd locked on, or it's had its go); how long it's
      been away; and whether you were locked on. */
  spent: boolean;
  out: number;
  locked: boolean;
  zoom: number;
}
export const fresh = (): Was => ({ held: 0, moving: false, passed: false, spent: false, out: 0, locked: false, zoom: 0 });

const SPELLS = [B.square, B.triangle, B.circle] as const;

/** One frame of it. Only what's changed is written, so a thumb on the glass or a key is never fought over. */
export function drive(pad: Pad, was: Was, w: World, dt: number) {
  const i = w.input;
  const down = (b: number) => (pad.held & (1 << b)) !== 0;
  const hit = (b: number) => down(b) && !(was.held & (1 << b));
  const up = (b: number) => !down(b) && (was.held & (1 << b)) !== 0;

  const move = stick(pad.lx, pad.ly);
  if (move.d > 0 || was.moving) [i.moveX, i.moveY] = [move.x, move.y];
  was.moving = move.d > 0;

  const look = stick(pad.rx, pad.ry);
  if (look.d < PASSED) {
    was.passed = was.spent = false;
    was.out = 0;
  } else {
    was.out += dt;
    if (w.locked && !was.locked) was.spent = true;
  }
  was.locked = w.locked;
  if (w.locked && !was.spent && look.d > PASS) {
    was.spent = true;
    if (was.out <= FLICK && Math.abs(look.x) > ACROSS * Math.abs(look.y)) {
      was.passed = true;
      w.pass(look.x > 0 ? 1 : -1);
    }
  }
  // (Till it's come back from passing one, it does nothing to the view: not even once there's nobody left to lock on to.)
  if (look.d > 0 && !was.passed) {
    // (Gentle near the middle, to aim by; and quick at the edge.)
    const ease = 0.35 + 0.65 * look.d;
    if (!w.locked) {
      i.lookYaw -= look.x * ease * TURN * dt;
      i.lookAge = 0;
    }
    // (Locked on it's only to be tipped on purpose, and not by the slant of a flick.)
    if (!w.locked || Math.abs(look.y) > Math.abs(look.x)) i.lookPitch -= look.y * ease * TIP * dt;
  }

  if (w.clash) {
    if (hit(B.r2) || hit(B.cross) || hit(B.square) || hit(B.circle) || hit(B.triangle)) w.push();
    was.held = pad.held;
    return;
  }
  // (Letting go always counts, whatever's happening; pressing, only while there's something to press.)
  if (up(B.r2)) i.cast = false;
  if (up(B.l2)) i.heavy = false;
  if (up(B.cross)) i.jumpHeld = false;
  SPELLS.forEach((b, n) => {
    if (up(b)) i.spellHeld[n] = false;
  });
  if (w.asked)
    SPELLS.forEach((b, n) => {
      if (hit(b)) i.spells[n] = true;
    });
  if (!w.quiet && !w.noFight) {
    // (Held on through a great move, it takes up again after.)
    if (down(B.r2)) i.cast = true;
    if (hit(B.l2)) i.heavy = true;
    SPELLS.forEach((b, n) => {
      if (hit(b)) i.spells[n] = i.spellHeld[n] = true;
    });
    if (hit(B.l1)) w.lock();
    if (hit(B.up) || hit(B.touch)) i.special = true;
    if (hit(B.left)) i.spin -= 1;
    if (hit(B.right)) i.spin += 1;
  }
  if (!w.quiet) {
    if (hit(B.cross)) {
      if (w.near) w.talk();
      else i.jump = i.jumpHeld = true;
    }
    if (hit(B.r1) && !w.noDash) i.blink = true;
  }
  if (hit(B.down)) w.hurry();
  if (hit(B.r3)) i.camDistance = ZOOM[(was.zoom = (was.zoom + 1) % ZOOM.length)];
  was.held = pad.held;
}

/** Let go of everything it was holding (a window's opened, or it's been put down). */
export function release(was: Was, i: Input) {
  if (was.moving) i.moveX = i.moveY = 0;
  const down = (b: number) => (was.held & (1 << b)) !== 0;
  if (down(B.r2)) i.cast = false;
  if (down(B.l2)) i.heavy = false;
  if (down(B.cross)) i.jumpHeld = false;
  SPELLS.forEach((b, n) => {
    if (down(b)) i.spellHeld[n] = false;
  });
  was.moving = false;
}
