/* The spells: every one a staged move of its own, larger than life. Each is a script (see cutaway.ts: Act) played from
   the moment it's cast, with the special moves' words (`on`, `seg`, `beats`, `card`, `prop`, `sparks`...), but the
   fight goes on round it: nothing stops, nobody is held, and the camera is yours (it only shakes, and punches in).

   A spell reads the same way every time: power gathers (a circle under you, a flare at your hand), it's let go, it
   lands (and what it lands on is thrown, frozen, burnt or struck), and it leaves the ground marked. A spell with a
   missile has two scripts: the cast (which looses it) and `<spell>.hit` (played where it lands). What a spell is worth
   (`pow`), how wide it reaches (`rad`) and how many it leaps to (`count`) come from the engine's table.

   Times are seconds from the cast (or the landing). The pictures are tiles and flipbooks of the effects atlases
   (fxkit.ts), the props the special moves' (cutscene.ts), with a burning rock, a spear of ice and a pillar of fire. */
import { beats, bolt, card, clamp01, crater, defineAct, during, dusk, easeIn, easeOut, flash, frame, ground, lerp, light, lines, on, prop, propTo, punch, rnd, scorch, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import type { Card, FxTile } from './fxkit';
import type { Unit } from './sim';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------------
// Phrases the spells share.

/** A card lying on the ground (just above it). */
export function floor(tile: FxTile, x: number, z: number, size: number, life: number, o: Partial<Card> = {}) {
  card({ tile, x, y: ground(x, z) + 0.09, z, size, life, face: 'ground', hot: 0.6, ...o });
}
/** A ring racing out over the ground, from `from` across to `to`. */
export function ringOut(x: number, z: number, from: number, to: number, life: number, o: Partial<Card> = {}) {
  floor('shock', x, z, from, life, { grow: to / from, alpha: 0.9, hot: 0.8, ...o });
}

/** Where the caster's hand is now (what's thrown leaves from it). */
export const hand = () => ({ x: st.p.x + Math.sin(st.p.yaw) * 0.6, y: st.p.y + 1.5, z: st.p.z + Math.cos(st.p.yaw) * 0.6 });
/** The one a spell was thrown at, if they still stand. */
export const mark = (): Unit | null => {
  const u = st.c.victims[0]?.u;
  return u && u.state !== 'dead' ? u : null;
};
/** Where a missile thrown now at `speed` should be sent: at the one aimed at (led, if they're moving), else straight
 *  ahead. */
export function aim(speed: number) {
  const p = st.p;
  const from = hand();
  const u = mark();
  if (u) {
    const lead = Math.hypot(u.x - p.x, u.z - p.z) / speed;
    const x = u.x + (u.vx || 0) * lead;
    const z = u.z + (u.vz || 0) * lead;
    return { from, to: { x, y: ground(x, z) + u.def.scale * 0.9, z } };
  }
  return { from, to: { x: p.x + Math.sin(st.c.yaw) * 40, y: p.y + 1.2, z: p.z + Math.cos(st.c.yaw) * 40 } };
}
/** How much of a far-off blow is felt here (1 beside you, 0 a long way off). */
export const felt = (x: number, z: number) => clamp01(1.15 - Math.hypot(x - st.p.x, z - st.p.z) / 42);

/** The cast itself: a circle under the caster, a flare at the hand, a ring thrown back off it. */
export function casting(k = 1, tile: FxTile = 'compass') {
  const p = st.p;
  const h = hand();
  floor(tile, p.x, p.z, 3 * k, 0.5, { grow: 1.3, spin: 3.5, alpha: 0.85, hot: 0.7 });
  floor('ring', p.x, p.z, 1.4 * k, 0.4, { grow: 2.8, alpha: 0.7 });
  card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1.5 * k, grow: 1.7, life: 0.22, hot: 1, alpha: 0.9 });
  light(h.x, h.y, h.z, 2.5 * k, 8, 0.25);
}
/** The kick as something leaves the hand: a ring standing across the way it went, and a spike of light. */
export function kick(k = 1) {
  const h = hand();
  card({ tile: 'ripples', x: h.x, y: h.y, z: h.z, size: 0.7 * k, grow: 3.4, life: 0.26, face: 'yaw', yaw: st.c.yaw, hot: 0.9 });
  card({ tile: 'cross', x: h.x, y: h.y, z: h.z, size: 2.2 * k, grow: 1.4, life: 0.16, hot: 1, color: st.c.core });
}

/** The moment a great blow lands (as much as is felt from here). */
export function wham(k: number) {
  shake(0.8 * k);
  punch(0.75 * k);
  flash(0.12 * k);
  if (k > 0.75) lines(0.5 * k);
}

/** A blast of flame: flipbooks piled on each other, a flare, embers and smoke. */
export function fireburst(x: number, y: number, z: number, size: number, salt = 0) {
  const c = st.c;
  card({ book: 'blast', x, y: y + size * 0.2, z, size: size * 1.2, grow: 1.4, life: 0.62, rot: rnd(1, salt) * TAU, hot: 0.9 });
  card({ book: 'blast', x, y: y + size * 0.34, z, size: size * 0.85, grow: 1.6, life: 0.8, delay: 0.05, rot: rnd(2, salt) * TAU, hot: 1, color: '#ffd27a' });
  card({ book: 'boom', x, y: y + size * 0.36, z, size: size * 1.25, grow: 1.2, life: 0.9, delay: 0.03, hot: 0.7 });
  card({ tile: 'flare', x, y: y + size * 0.15, z, size: size * 1.7, grow: 1.5, life: 0.2, hot: 1, color: c.core });
  card({ tile: 'ragged', x, y: y + size * 0.2, z, size: size * 1.1, grow: 1.8, life: 0.4, rot: rnd(3, salt) * TAU, spin: 1.2, hot: 0.8 });
  sparks(x, y + 0.3, z, Math.round(16 + size * 5), 5 + size * 1.4, { life: 0.95, size: 0.3, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 9, drag: 1.1 });
  sparks(x, y + 0.5, z, Math.round(6 + size * 2), 2 + size * 0.5, { life: 1.3, size: 0.5, color: '#ff9a4d', fadeTo: '#3a1a10', gravity: -1.6, drag: 2 });
}
/** Smoke rolling up off a place. */
export function smoke(x: number, y: number, z: number, size: number, n: number, life: number, salt = 0, color = '#3b3331') {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt + 40) * TAU;
    const d = rnd(i, salt + 41) * size * 0.5;
    card({ tile: 'puff', smoke: true, x: x + Math.sin(a) * d, y: y + rnd(i, salt + 42) * size * 0.3, z: z + Math.cos(a) * d, size: size * (0.5 + rnd(i, salt + 43) * 0.5), grow: 2.2, life: life * (0.7 + rnd(i, salt + 44) * 0.6), delay: i * 0.04, rot: rnd(i, salt + 45) * TAU, spin: (rnd(i, salt + 46) - 0.5) * 0.8, vy: 1.2 + rnd(i, salt + 47) * 1.8, alpha: 0.55, color });
  }
}
/** Fires burning on the ground round a point: flames standing up out of it. */
export function fires(x: number, z: number, r: number, n: number, salt: number, size = 1.7, life = 0.9, color = '#ff8a3d') {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt) * TAU;
    const d = Math.sqrt(rnd(i, salt + 1)) * r;
    const fx = x + Math.sin(a) * d;
    const fz = z + Math.cos(a) * d;
    card({ book: 'fire', loop: 26, phase: rnd(i, salt + 2) * 32, x: fx, y: ground(fx, fz) - 0.12, z: fz, size: size * (0.7 + rnd(i, salt + 3) * 0.7), tall: 1.5, life: life * (0.7 + rnd(i, salt + 4) * 0.6), delay: rnd(i, salt + 5) * 0.12, face: 'stand', alpha: 0.95, hot: 0.85, color });
  }
}
/** Ice bursting: glitter flung out and falling, a cold mist, a glint. */
export function shatter(x: number, y: number, z: number, size: number) {
  const c = st.c;
  sparks(x, y, z, Math.round(10 + size * 8), 4 + size * 2, { life: 0.75, size: 0.26, color: '#ffffff', fadeTo: c.color, gravity: 13, drag: 0.8 });
  sparks(x, y, z, Math.round(4 + size * 2), 1.5 + size * 0.4, { life: 1.0, size: 1.2 + size * 0.5, grow: 2, color: '#dff4ff', alpha: 0.3, gravity: -0.5, drag: 2, glow: false });
  card({ tile: 'impact', x, y, z, size: size * 1.6, grow: 1.7, life: 0.3, hot: 1, color: c.core, rot: rnd(7) * TAU });
  card({ tile: 'cross', x, y, z, size: size * 2.4, grow: 1.3, life: 0.2, hot: 1, color: '#ffffff' });
}
/** Lightning's own colour: what glows round the white of the bolt (deep, so it stays violet against a bright sky). */
export const STORM = '#8a56ff';
export const BOLT = '#cdb0ff';
/** Lightning coming down out of the sky onto a point. */
export function strike(x: number, y: number, z: number, h: number, w: number, life = 0.2, salt = 0) {
  const lean = (rnd(11, salt) - 0.5) * h * 0.25;
  bolt(x + lean, y + h, z + (rnd(12, salt) - 0.5) * h * 0.2, x, y, z, w, life);
  card({ tile: 'column', x, y: y - 0.2, z, size: w * 9, tall: h / (w * 9), life: life * 0.9, face: 'stand', hot: 1, hold: 0.5, color: STORM, body: 0.45 });
  card({ tile: 'light', x, y: y - 0.2, z, size: w * 16, tall: h / (w * 16), life, face: 'stand', hot: 0.3, alpha: 0.6, color: STORM, body: 0.3 });
}
/** Where lightning meets something: a fork of arcs, a glint, sparks. */
export function jolt(x: number, y: number, z: number, size: number, salt = 0) {
  const c = st.c;
  card({ tile: 'arcs', x, y, z, size: size * 2.6, grow: 1.5, life: 0.3, rot: rnd(13, salt) * TAU, hot: 1, color: STORM, body: 0.35 });
  card({ tile: 'crackle', x, y, z, size: size * 2, grow: 1.9, life: 0.24, rot: rnd(14, salt) * TAU, hot: 0.9, color: STORM });
  card({ tile: 'flare', x, y, z, size: size * 3, grow: 1.3, life: 0.14, hot: 1, color: STORM, body: 0.3 });
  sparks(x, y, z, Math.round(8 + size * 6), 9 + size * 3, { life: 0.22, size: 0.22, color: '#ffffff', fadeTo: c.color, drag: 5 });
  light(x, y, z, 3 + size * 2, 6 + size * 3, 0.25);
}
/** Motes of light rising off the ground over a circle. */
export function motes(x: number, z: number, r: number, n: number, salt: number, color = st.c.color, speed = 3) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt + 60) * TAU;
    const d = Math.sqrt(rnd(i, salt + 61)) * r;
    const mx = x + Math.sin(a) * d;
    const mz = z + Math.cos(a) * d;
    card({ tile: 'glint', x: mx, y: ground(mx, mz) + 0.2, z: mz, size: 0.35 + rnd(i, salt + 62) * 0.5, grow: 0.4, life: 0.9 + rnd(i, salt + 63) * 0.6, vy: speed * (0.6 + rnd(i, salt + 64) * 0.8), hot: 1, color });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The staff's own shot: a flick of the hand, and a proper little burst where it lands.

defineAct('staff.hit', 0.5, () => {
  const c = st.c;
  if (!on(0)) return;
  const x = c.ax;
  const y = c.ay;
  const z = c.az;
  card({ book: 'hit', x, y, z, size: 2.6, grow: 1.3, life: 0.3, rot: rnd(1) * TAU, hot: 0.9 });
  card({ tile: 'cross', x, y, z, size: 2.2, grow: 1.4, life: 0.16, hot: 1, color: c.core });
  card({ tile: 'ripples', x, y, z, size: 0.6, grow: 4, life: 0.28, face: 'yaw', yaw: c.yaw, hot: 0.8 });
  if (c.element === 'frost') shatter(x, y, z, 0.6);
  else if (c.element === 'storm') jolt(x, y, z, 0.5);
  else sparks(x, y, z, 12, 7, { life: 0.4, size: 0.26, color: c.core, fadeTo: c.color, gravity: c.element === 'fire' ? 8 : 2, drag: 2 });
  light(x, y, z, 2.2, 7, 0.22);
  sound('hit_spell', x, z, 40, 0.8);
});

// ---------------------------------------------------------------------------------------------------------------------
// FIRE.

// Firebolt: a searing lance off the hand, that bursts where it lands and scorches whoever stands next to its mark.
defineAct('firebolt', 0.5, () => {
  const c = st.c;
  if (on(0)) casting(0.8);
  if (on(0.06)) {
    const { from, to } = aim(56);
    st.kit.shoot(from, to, 56, c.pow!, 0, 0.36, { spell: 'firebolt' });
    kick(0.9);
    sparks(from.x, from.y, from.z, 10, 5, { life: 0.35, size: 0.28, color: '#ffe9a8', fadeTo: '#d8301a', gravity: 4, drag: 3 });
  }
});
defineAct('firebolt.hit', 0.8, () => {
  const c = st.c;
  if (!on(0)) return;
  const x = c.ax;
  const y = c.ay;
  const z = c.az;
  // (Whoever it struck has had the whole of it: those beside them catch a third.)
  const struck = c.victims[0]?.u;
  for (const u of st.kit.foes(x, z, 2.8)) if (u !== struck) st.kit.hurt(u, c.pow! * 0.33, false);
  card({ book: 'blast', x, y: y + 0.3, z, size: 4.4, grow: 1.4, life: 0.55, rot: rnd(1) * TAU, hot: 0.95 });
  card({ book: 'hit', x, y, z, size: 3.6, grow: 1.3, life: 0.3, hot: 1, color: '#ffd27a' });
  card({ tile: 'flare', x, y, z, size: 5, grow: 1.4, life: 0.18, hot: 1, color: c.core });
  if (y - ground(x, z) < 2.2) {
    ringOut(x, z, 1.2, 7.5, 0.38);
    scorch(x, z, 1.3);
    fires(x, z, 1.2, 3, 5, 1.1, 0.7);
  }
  sparks(x, y, z, 22, 8, { life: 0.7, size: 0.28, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 9, drag: 1.2 });
  light(x, y + 0.5, z, 4, 12, 0.35);
  sound('explosion', x, z, 55, 0.55);
  shake(0.2 * felt(x, z));
});

// Fireball: a sun gathered in the hand and thrown. It goes off like a powder store, throws everyone caught in it, and
// leaves the ground burning.
defineAct('fireball', 0.8, () => {
  const c = st.c;
  const h = hand();
  if (on(0)) {
    casting(1.1);
    sound('charge', st.p.x, st.p.z, 40, 0.5);
  }
  // It swells in the hand, drawing sparks in.
  if (during(0, 0.2)) {
    const k = seg(0, 0.2);
    prop(0, 'orb', h.x, h.y + 0.25, h.z, 0.25 + 0.6 * easeOut(k), 1);
    light(h.x, h.y, h.z, 2 + 4 * k, 9, 0.1);
  }
  beats(0, 0.2, 4, (i) => sparks(h.x, h.y + 0.25, h.z, 8, -6, { life: 0.22, size: 0.3, color: '#ffe9a8', fadeTo: c.color, drag: 0, spread: 2.5 + i * 0.2 }));
  if (on(0.2)) {
    const { from, to } = aim(33);
    st.kit.shoot({ x: from.x, y: from.y + 0.25, z: from.z }, to, 33, c.pow!, c.rad!, 0.8, { spell: 'fireball' });
    kick(1.5);
    punch(0.35);
    shake(0.15);
  }
});
defineAct('fireball.hit', 3.4, () => {
  const c = st.c;
  const x = c.ax;
  const z = c.az;
  const y = Math.min(c.ay, ground(x, z) + 1.2);
  const r = c.rad || 5;
  if (on(0)) {
    const k = felt(x, z);
    wham(0.75 * k);
    st.kit.stop(0.05);
    fireburst(x, y, z, r * 1.7);
    fireburst(x + r * 0.35, y, z - r * 0.25, r * 1.1, 9);
    floor('impact', x, z, r * 1.2, 0.3, { grow: 2.2, hot: 1, color: c.core });
    ringOut(x, z, 2, r * 3.4, 0.5);
    ringOut(x, z, 1.5, r * 2.4, 0.62, { tile: 'ripples', delay: 0.06, color: '#ffd27a' });
    floor('crackle', x, z, r * 1.6, 0.9, { grow: 1.25, rot: rnd(5) * TAU, alpha: 0.8 });
    smoke(x, y + 1, z, r * 0.9, 7, 2.2);
    scorch(x, z, r * 0.62);
    light(x, y + 1.5, z, 9, r * 6, 0.7);
    sound('explosion', x, z, 70, 1);
    sound('rumble', x, z, 60, 0.5);
  }
  // A pillar of fire stands for a moment where it went off...
  if (during(0, 0.75)) prop(0, 'pillar', x, ground(x, z), z, r * 0.36 * (1 - 0.5 * seg(0.4, 0.75)), 1 - seg(0.45, 0.75)).h = r * 1.5 * easeOut(seg(0, 0.18));
  // ...and the ground burns: whoever stands in it goes on being burnt.
  beats(0.1, 2.9, 10, (i) => {
    fires(x, z, r * 0.72, 4, 20 + i * 7, 1.9, 0.95);
    sparks(x, ground(x, z) + 0.3, z, 5, 2.5, { life: 1.2, size: 0.26, color: '#ffd27a', fadeTo: '#7a1a08', gravity: -2.5, drag: 1.5, spread: r * 0.5 });
  });
  beats(0.5, 2.9, 5, () => st.kit.blast(x, y, z, r * 0.75, c.pow! * 0.07, 0, true));
});

// Meteor: the sky opens, and a mountain on fire comes down through it. Nothing is left standing where it lands.
const METEOR_FALL = 0.55;
const METEOR_LAND = 1.15;
defineAct('meteor', 5.6, () => {
  const c = st.c;
  // (It follows whoever it's meant for until it's loosed.)
  const u = mark();
  if (u && st.t < METEOR_FALL) {
    c.ax = u.x;
    c.az = u.z;
  }
  const x = c.ax;
  const z = c.az;
  const y = ground(x, z);
  const r = c.rad || 9;
  // Where it comes from: high, and back toward the caster's side.
  const sx = x - Math.sin(c.yaw) * 20;
  const sy = y + 46;
  const sz = z - Math.cos(c.yaw) * 20;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 0.8);
    sound('rumble', x, z, 80, 0.7);
  }
  // The world reddens, a circle burns itself into the ground where it will fall, and the sky opens above it.
  dusk(0.42 * sm(seg(0, 0.5)) * (1 - seg(METEOR_LAND + 0.5, METEOR_LAND + 1.8)), '#2a0a04');
  if (st.t < METEOR_LAND) {
    const k = easeOut(seg(0, 0.45));
    prop(0, 'circle', x, y + 0.1, z, r * 0.95 * k, 0.9 * k, '#ff5a2a');
    prop(1, 'circle', sx, sy, sz, r * 0.78 * k, k, '#ffb347');
    light(x, y + 1, z, 3 + 3 * Math.sin(st.t * 30), r * 2, 0.1, '#ff5a2a');
  }
  beats(0, METEOR_LAND, 9, (i) => {
    motes(x, z, r * 0.9, 6, i * 5, i % 2 ? '#ffd27a' : '#ff7a3d', 5);
    floor('ring', x, z, r * 2, 0.4, { grow: 0.15, alpha: 0.5, color: '#ff7a3d' });
  });
  // It falls: slowly at first, then all at once.
  if (during(METEOR_FALL, METEOR_LAND)) {
    const k = easeIn(seg(METEOR_FALL, METEOR_LAND));
    propTo(2, 'rock', lerp(sx, x, k), lerp(sy, y + 1.5, k), lerp(sz, z, k), x, y, z, r * 0.3, 1, '#ff6a2a');
    lines(0.35 * k);
    shake(0.12 + 0.25 * k);
  }
  if (on(METEOR_FALL)) sound('dive', x, z, 90, 0.9);
  if (on(METEOR_LAND)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r * 1.05, c.pow!, 1.7);
    st.kit.stop(0.09);
    frame(0.05, '#fff1c8');
    flash(0.65 * k);
    shake(1.1 * k);
    punch(k);
    lines(0.9 * k);
    fireburst(x, y, z, r * 2.1);
    fireburst(x + r * 0.5, y, z + r * 0.3, r * 1.3, 4);
    fireburst(x - r * 0.45, y, z - r * 0.4, r * 1.3, 8);
    card({ tile: 'flare', x, y: y + 2, z, size: r * 5, grow: 1.4, life: 0.34, hot: 1, color: '#fff1c8' });
    floor('impact', x, z, r * 2.4, 0.4, { grow: 2, hot: 1, color: c.core });
    ringOut(x, z, 4, r * 5.2, 0.6);
    ringOut(x, z, 3, r * 4, 0.75, { tile: 'ripples', delay: 0.06, color: '#ffd27a' });
    ringOut(x, z, 2, r * 3, 0.95, { tile: 'puffRing', smoke: true, delay: 0.1, color: '#4a3c36', alpha: 0.6 });
    floor('crackle', x, z, r * 2.2, 2.4, { grow: 1.2, rot: rnd(5) * TAU, alpha: 0.9 });
    sparks(x, y + 0.5, z, 70, 22, { life: 1.5, size: 0.36, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 14, drag: 0.5 });
    sparks(x, y + 0.5, z, 34, 15, { life: 1.6, size: 0.42, color: '#5a4636', fadeTo: '#2a2018', gravity: 20, drag: 0.4, glow: false });
    smoke(x, y + 1.5, z, r * 1.3, 12, 3.4);
    scorch(x, z, r * 0.72);
    light(x, y + 2, z, 14, r * 7, 1.1);
    sound('explosion', x, z, 110, 1);
    sound('slam', x, z, 110, 1);
    sound('rumble', x, z, 110, 1);
  }
  // A tower of fire where it struck, and a shell of force bursting off it.
  if (during(METEOR_LAND, METEOR_LAND + 1.1)) {
    const t0 = METEOR_LAND;
    prop(3, 'pillar', x, y, z, r * 0.42 * (1 - 0.5 * seg(t0 + 0.5, t0 + 1.1)), 1 - seg(t0 + 0.6, t0 + 1.1)).h = r * 2.3 * easeOut(seg(t0, t0 + 0.2));
    if (st.t < t0 + 0.4) prop(4, 'dome', x, y, z, lerp(2, r * 1.25, easeOut(seg(t0, t0 + 0.4))), 1 - seg(t0, t0 + 0.4), '#ffb347');
  }
  // Pieces of it come down all round, one after another.
  const SHARDS = 5;
  for (let i = 0; i < SHARDS; i++) {
    const at = METEOR_LAND + 0.22 + i * 0.16;
    const a = rnd(i, 70) * TAU;
    const d = r * (0.55 + rnd(i, 71) * 0.6);
    const fx = x + Math.sin(a) * d;
    const fz = z + Math.cos(a) * d;
    const fy = ground(fx, fz);
    if (during(at - 0.3, at)) {
      const k = seg(at - 0.3, at);
      propTo(5 + i, 'rock', lerp(sx, fx, 0.45 + 0.55 * k), lerp(sy, fy + 0.6, 0.45 + 0.55 * k), lerp(sz, fz, 0.45 + 0.55 * k), fx, fy, fz, 0.8, 1, '#ff6a2a');
    }
    if (on(at)) {
      st.kit.blast(fx, fy + 0.4, fz, 3.6, c.pow! * 0.22, 0.9);
      fireburst(fx, fy, fz, 4.6, 30 + i);
      ringOut(fx, fz, 1.2, 10, 0.4);
      scorch(fx, fz, 2.6);
      light(fx, fy + 1, fz, 5, 14, 0.4);
      shake(0.3 * felt(fx, fz));
      sound('explosion', fx, fz, 70, 0.6);
    }
  }
  // And the crater burns.
  beats(METEOR_LAND + 0.1, 5.2, 16, (i) => {
    fires(x, z, r * 0.7, 5, 100 + i * 9, 2.4, 1.0);
    sparks(x, y + 0.4, z, 6, 3, { life: 1.4, size: 0.28, color: '#ffd27a', fadeTo: '#7a1a08', gravity: -3, drag: 1.4, spread: r * 0.55 });
  });
  beats(METEOR_LAND + 0.6, 5.0, 8, () => st.kit.blast(x, y, z, r * 0.7, c.pow! * 0.05, 0, true));
});

// Flame Wave: the staff comes down, and a wall of fire rolls out from where you stand: once, and then again.
const WAVE_TIME = 0.45;
defineAct('flamewave', 2.6, () => {
  const c = st.c;
  const x = c.px;
  const z = c.pz;
  const y = ground(x, z);
  const r = c.rad || 9;
  for (const [n, t0, worth] of [
    [0, 0, 0.62],
    [1, 0.5, 0.38],
  ] as const) {
    if (on(t0)) {
      casting(1.2);
      ringOut(x, z, 2, r * 2.2, WAVE_TIME, { even: true, hot: 1 });
      ringOut(x, z, 1.5, r * 2.1, WAVE_TIME + 0.08, { tile: 'thickRing', even: true, color: '#ffd27a', alpha: 0.8 });
      floor('impact', x, z, 5, 0.3, { grow: 2, hot: 1, color: c.core });
      light(x, y + 1, z, 8, r * 3, 0.5);
      shake(0.4 - n * 0.12);
      punch(0.45 - n * 0.15);
      sound('explosion', x, z, 60, 0.8 - n * 0.2);
      sound('cast_fire', x, z, 60, 1);
    }
    // The wall: flames standing all the way round its front as it rolls out, and whoever it reaches is burnt and
    // thrown back.
    const from = n * 2;
    const k0 = seg(t0, t0 + WAVE_TIME);
    if (st.t >= t0 && (c.mem[from] ?? 0) < r) {
      const edge = 1 + (r - 1) * k0;
      st.kit.blast(x, y + 0.5, z, edge, c.pow! * worth, 0.75, true, c.mem[from] ?? 0);
      c.mem[from] = edge;
    }
    beats(t0, t0 + WAVE_TIME, 7, (i) => {
      const edge = 1 + (r - 1) * ((i + 1) / 7);
      const count = Math.round(5 + edge * 1.5);
      for (let j = 0; j < count; j++) {
        const a = ((j + rnd(j, i * 13 + n)) / count) * TAU;
        const fx = x + Math.sin(a) * edge;
        const fz = z + Math.cos(a) * edge;
        card({ book: 'fire', loop: 28, phase: rnd(j, i + 3) * 32, x: fx, y: ground(fx, fz) - 0.15, z: fz, size: 1.5 + rnd(j, i + 5) * 1.0, tall: 1.5, life: 0.5 + rnd(j, i + 7) * 0.45, face: 'stand', hot: 0.9, color: n ? '#ffb347' : c.color, vx: Math.sin(a) * 3, vz: Math.cos(a) * 3 });
      }
      sparks(x, y + 0.4, z, 14, (edge / WAVE_TIME) * 0.5, { life: 0.5, size: 0.3, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 3, drag: 1.5 }, true);
    });
  }
  // What it rolled over goes on burning for a while.
  beats(0.5, 2.3, 6, (i) => fires(x, z, r * 0.9, 5, 200 + i * 11, 1.5, 0.8));
  if (on(0.1)) scorch(x, z, 2.2);
});

// ---------------------------------------------------------------------------------------------------------------------
// FROST.

/** Ice out of the ground at someone's feet, standing a moment, then gone (props `i0` to `i0 + n - 1`). */
function spikesAt(i0: number, n: number, x: number, z: number, from: number, till: number, h: number, w: number, spreadR: number, salt = 0) {
  if (!during(from, till)) return;
  const k = Math.min(easeOut(seg(from, from + 0.12)), 1 - easeIn(seg(till - 0.25, till)));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(i, salt + 80) * 1.2;
    const d = n === 1 ? 0 : spreadR * (0.5 + rnd(i, salt + 81) * 0.6);
    const sx = x + Math.sin(a) * d;
    const sz = z + Math.cos(a) * d;
    const pr = propTo(i0 + i, 'spire', sx, ground(sx, sz), sz, x - Math.sin(a) * 0.01, 0, z - Math.cos(a) * 0.01, w * (0.7 + rnd(i, salt + 82) * 0.5));
    pr.h = h * (0.6 + rnd(i, salt + 83) * 0.6) * k;
  }
}

// Frost Shard: a dart of ice that bursts into a thicket of it at its mark's feet, and holds them fast for a moment.
defineAct('frostshard', 0.5, () => {
  const c = st.c;
  if (on(0)) casting(0.8);
  if (on(0.06)) {
    const { from, to } = aim(58);
    st.kit.shoot(from, to, 58, c.pow!, 0, 0.3, { spell: 'frostshard' });
    kick(0.9);
    sparks(from.x, from.y, from.z, 10, 4, { life: 0.4, size: 0.24, color: '#ffffff', fadeTo: c.color, gravity: 6, drag: 2 });
  }
});
defineAct('frostshard.hit', 1.2, () => {
  const c = st.c;
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  if (on(0)) {
    const u = c.victims[0]?.u;
    if (u) st.kit.freeze(u, 0.55);
    shatter(x, y, z, 1);
    if (y - ground(x, z) < 2.4) {
      ringOut(x, z, 1, 6.5, 0.4, { tile: 'ripples' });
      floor('impact', x, z, 3.4, 1.0, { grow: 1.15, alpha: 0.7 });
    }
    light(x, y, z, 3, 10, 0.3);
    sound('hit_spell', x, z, 50, 0.9);
    sound('cast_ice', x, z, 50, 0.6);
  }
  if (y - ground(x, z) < 2.4) spikesAt(0, 4, x, z, 0, 1.1, 2.2, 0.42, 0.8);
  if (on(0.85)) sparks(x, ground(x, z) + 0.8, z, 14, 4, { life: 0.6, size: 0.24, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 1 });
});

// Ice Lance: a spear of ice as long as a cart, made over your shoulder and thrown clean through everything in front
// of you. The ground behind it freezes into a row of spikes.
const LANCE_GO = 0.28;
defineAct('icelance', 1.9, () => {
  const c = st.c;
  const p = st.p;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  if (on(0)) {
    casting(1.2);
    sound('cast_ice', p.x, p.z, 50, 1);
    sound('charge', p.x, p.z, 40, 0.4);
  }
  // It forms over the shoulder, pointing where it will go.
  if (during(0, LANCE_GO)) {
    const k = easeOut(seg(0, LANCE_GO));
    const lx = p.x + cz * 0.9;
    const lz = p.z - sx * 0.9;
    const l = propTo(0, 'shard', lx, p.y + 2.5, lz, lx + sx, p.y + 2.45, lz + cz, 1.15 * k, 0.4 + 0.6 * k);
    l.h = 9 * k;
    l.k = 1;
    light(lx, p.y + 2.5, lz, 3 * k, 9, 0.1);
  }
  beats(0, LANCE_GO, 4, (i) => sparks(p.x + cz * 0.9, p.y + 2.5, p.z - sx * 0.9, 8, -5, { life: 0.25, size: 0.26, color: '#ffffff', fadeTo: c.color, spread: 2.2 + i * 0.3 }));
  if (on(LANCE_GO)) {
    const { to } = aim(78);
    const from = { x: p.x + cz * 0.9 + sx * 1.2, y: p.y + 1.6, z: p.z - sx * 0.9 + cz * 1.2 };
    // (Level with the ground it's crossing: it's meant to go through a rank of them.)
    const d = Math.hypot(to.x - from.x, to.z - from.z) || 1;
    const far = { x: from.x + ((to.x - from.x) / d) * 60, y: from.y + ((to.y - from.y) / d) * 60, z: from.z + ((to.z - from.z) / d) * 60 };
    st.kit.shoot(from, far, 78, c.pow!, 0, 0.75, { spell: 'icelance', pierce: true, life: 0.62 });
    c.mem[0] = Math.atan2(far.x - from.x, far.z - from.z);
    c.mem[1] = from.x;
    c.mem[2] = from.z;
    streak(from.x, from.y, from.z, from.x + Math.sin(c.mem[0]) * 46, from.y, from.z + Math.cos(c.mem[0]) * 46, 0.9, 0.55);
    ringOut(from.x, from.z, 1, 9, 0.35, { color: '#ffffff', hot: 0.9 });
    // (Cold air left hanging all down its road.)
    for (let i = 0; i < 10; i++) card({ tile: 'puff', smoke: true, x: from.x + Math.sin(c.mem[0]) * i * 4, y: from.y - 0.5, z: from.z + Math.cos(c.mem[0]) * i * 4, size: 2.4, grow: 1.9, life: 1, delay: i * 0.03, color: '#dff4ff', alpha: 0.4, rot: i });
    kick(2);
    punch(0.55);
    shake(0.3);
    sound('swing_heavy', p.x, p.z, 50, 1);
  }
  // The row of spikes it leaves, one after another along its way, each a little after the last.
  if (st.t > LANCE_GO) {
    const yaw = c.mem[0];
    for (let i = 0; i < 12; i++) {
      const at = LANCE_GO + 0.03 + i * 0.045;
      const d = 3.5 + i * 3.6;
      const side = (rnd(i, 3) - 0.5) * 1.4;
      const fx = c.mem[1] + Math.sin(yaw) * d + Math.cos(yaw) * side;
      const fz = c.mem[2] + Math.cos(yaw) * d - Math.sin(yaw) * side;
      const till = 1.25 + i * 0.03;
      if (during(at, till)) {
        const k = Math.min(easeOut(seg(at, at + 0.1)), 1 - easeIn(seg(till - 0.3, till)));
        propTo(1 + i, 'spire', fx, ground(fx, fz), fz, fx - Math.sin(yaw), 0, fz - Math.cos(yaw), 1 + rnd(i, 4) * 0.7).h = (2.8 + rnd(i, 5) * 2.6) * k;
      }
      if (on(at)) {
        floor('impact', fx, fz, 3, 0.9, { grow: 1.2, alpha: 0.6 });
        sparks(fx, ground(fx, fz) + 0.5, fz, 8, 5, { life: 0.6, size: 0.24, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 1 });
      }
    }
  }
});
defineAct('icelance.hit', 0.9, () => {
  const c = st.c;
  if (!on(0)) return;
  const u = c.victims[0]?.u;
  const x = c.ax;
  const z = c.az;
  const y = u ? u.y + u.def.scale * 1.1 : c.ay;
  if (u) st.kit.freeze(u, 1.3);
  shatter(x, y, z, 1.5);
  card({ tile: 'ripples', x, y, z, size: 1, grow: 5, life: 0.3, face: 'yaw', yaw: c.yaw, hot: 0.9 });
  light(x, y, z, 4, 12, 0.3);
  sound('hit_heavy', x, z, 55, 0.9);
  shake(0.22 * felt(x, z));
});

// Frost Nova: winter, all at once. Ice bursts out of the ground in two rings round you, and whoever is caught in it
// is frozen where they stand.
const NOVA_THAW = 1.9;
defineAct('frostnova', 2.6, () => {
  const c = st.c;
  const x = c.px;
  const z = c.pz;
  const y = ground(x, z);
  const r = c.rad || 8;
  if (on(0)) {
    casting(1.3, 'heptagram');
    for (const u of st.kit.blast(x, y + 0.5, z, r, c.pow!, 0, true)) st.kit.freeze(u, NOVA_THAW);
    ringOut(x, z, 2, r * 2.6, 0.5, { tile: 'ripples', hot: 1 });
    ringOut(x, z, 1.5, r * 2.3, 0.6, { tile: 'thickRing', delay: 0.04, color: '#ffffff', alpha: 0.7 });
    floor('impact', x, z, r * 1.5, 1.8, { grow: 1.2, alpha: 0.7, rot: rnd(1) * TAU });
    floor('crackle', x, z, r * 1.9, 2.2, { grow: 1.1, alpha: 0.55, rot: rnd(2) * TAU, color: '#dff4ff' });
    sparks(x, y + 0.4, z, 46, r * 2.2, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 4, drag: 2.5 }, true);
    // A cold mist rolls out along the ground.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      card({ tile: 'puff', smoke: true, x: x + Math.sin(a) * 1.5, y: y + 0.5, z: z + Math.cos(a) * 1.5, size: 3, grow: 2.4, life: 1.5, rot: rnd(i, 3) * TAU, vx: Math.sin(a) * r * 0.55, vz: Math.cos(a) * r * 0.55, alpha: 0.42, color: '#dff4ff' });
    }
    light(x, y + 1, z, 8, r * 3, 0.6);
    flash(0.18);
    shake(0.4);
    punch(0.4);
    sound('cast_ice', x, z, 60, 1);
    sound('boom', x, z, 60, 0.7);
  }
  // Two rings of spikes: the near one, then the far one.
  for (const [i0, n, ring, at] of [
    [0, 6, 0.38, 0.02],
    [6, 10, 0.78, 0.1],
  ] as const) {
    if (!during(at, NOVA_THAW + 0.15)) continue;
    const k = Math.min(easeOut(seg(at, at + 0.12)), 1 - easeIn(seg(NOVA_THAW - 0.15, NOVA_THAW + 0.15)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + ring * 2;
      const fx = x + Math.sin(a) * r * ring;
      const fz = z + Math.cos(a) * r * ring;
      propTo(i0 + i, 'spire', fx, ground(fx, fz), fz, x, 0, z, (0.55 + rnd(i, i0 + 5) * 0.45) * (0.8 + ring * 0.5)).h = (1.8 + ring * 2.4 + rnd(i, i0 + 6) * 1.2) * k;
    }
  }
  // It breaks all at once.
  if (on(NOVA_THAW)) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 1.56;
      shatter(x + Math.sin(a) * r * 0.78, y + 1.6, z + Math.cos(a) * r * 0.78, 1.1);
    }
    sound('hit_heavy', x, z, 55, 0.7);
  }
});

// Blizzard: a thunderhead of ice opens over them, and spears of it come down one after another until the last, which
// is the size of a house.
const HAIL_FROM = 0.65;
const HAIL_TILL = 3.2;
const HAIL = 14;
const GLACIER = 3.75;
defineAct('blizzard', 5.4, () => {
  const c = st.c;
  const u = mark();
  if (u && st.t < HAIL_FROM) {
    c.ax = u.x;
    c.az = u.z;
  }
  const x = c.ax;
  const z = c.az;
  const y = ground(x, z);
  const r = c.rad || 10;
  const top = y + 10.5;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('cast_wind', x, z, 90, 1);
    sound('cast_ice', st.p.x, st.p.z, 50, 0.8);
  }
  dusk(0.4 * sm(seg(0, 0.6)) * (1 - seg(GLACIER + 0.3, GLACIER + 1.4)), '#061422');
  // The cloud, and the ground under it marked out.
  if (st.t < GLACIER + 0.8) {
    const k = easeOut(seg(0, 0.6)) * (1 - seg(GLACIER + 0.2, GLACIER + 0.8));
    prop(0, 'cloud', x, top + 1.5, z, r * 1.15 * k, k).h = during(GLACIER - 0.4, GLACIER) ? 0.8 : 0;
    prop(1, 'circle', x, y + 0.1, z, r * 0.95 * k, 0.75 * k);
  }
  // A ceiling of dark cloud rolling over the place, lit from inside now and then.
  beats(0.05, GLACIER + 0.3, 22, (i) => {
    for (let j = 0; j < 3; j++) {
      const a = rnd(j, i * 5 + 70) * TAU;
      const d = Math.sqrt(rnd(j, i * 5 + 71)) * r * 0.95;
      card({ tile: 'puff', smoke: true, x: x + Math.sin(a) * d, y: top - 0.5 + rnd(j, i * 5 + 72) * 2, z: z + Math.cos(a) * d, size: r * (0.55 + rnd(j, i * 5 + 73) * 0.35), grow: 1.35, life: 1.5, rot: rnd(j, i * 5 + 74) * TAU, spin: (rnd(j, i * 5 + 75) - 0.5) * 0.5, vx: Math.cos(a) * 1.2, vz: -Math.sin(a) * 1.2, alpha: 0.8, color: j === 0 ? '#3d5372' : '#27364e' });
    }
    if (i % 4 === 2) card({ tile: 'light', x: x + (rnd(i, 76) - 0.5) * r, y: top, z: z + (rnd(i, 77) - 0.5) * r, size: r * 0.9, life: 0.16, hot: 0.8, alpha: 0.8, color: '#bfe9ff' });
  });
  // Snow and sleet, the whole time: streaks of it coming down slantwise.
  beats(0.25, GLACIER, 30, (i) => {
    for (let j = 0; j < 6; j++) {
      const a = rnd(j, i * 3) * TAU;
      const d = Math.sqrt(rnd(j, i * 3 + 1)) * r;
      const fx = x + Math.sin(a) * d;
      const fz = z + Math.cos(a) * d;
      card({ tile: 'lance', x: fx + 2, y: top - 4, z: fz, size: 0.5, tall: 6, life: 0.42, face: 'stand', vx: -4.5, vy: -22, alpha: 0.6, hot: 0.9, color: '#dff4ff', rot: -0.2 });
      if (j < 3) sparks(fx, top - 2, fz, 1, 0.5, { life: 1.3, size: 0.4, color: '#ffffff', fadeTo: c.color, vy: -9, gravity: 2, drag: 0.2 });
    }
  });
  // The hail: each spear falls from the cloud onto its own spot, and stands there a while.
  for (let i = 0; i < HAIL; i++) {
    const land = HAIL_FROM + 0.3 + ((HAIL_TILL - HAIL_FROM - 0.3) * i) / (HAIL - 1);
    const a = i * 2.39996 + rnd(i, 9);
    const d = i === 0 ? 0 : r * Math.sqrt((i + 0.5) / HAIL) * 0.92;
    const fx = x + Math.sin(a) * d;
    const fz = z + Math.cos(a) * d;
    const fy = ground(fx, fz);
    if (during(land - 0.3, land)) {
      const k = easeIn(seg(land - 0.3, land));
      propTo(2 + (i % 3), 'shard', fx + 1.5 * (1 - k), lerp(top - 1, fy + 1.2, k), fz, fx, fy - 2, fz, 0.6, 1).h = 4.6;
    }
    if (on(land)) {
      for (const v of st.kit.blast(fx, fy + 0.5, fz, 3.4, c.pow! * 0.11, 0.55, true)) st.kit.freeze(v, 0.5);
      shatter(fx, fy + 0.8, fz, 1.6);
      ringOut(fx, fz, 1, 9, 0.4, { tile: 'ripples' });
      floor('impact', fx, fz, 4.2, 1.6, { grow: 1.15, alpha: 0.65 });
      light(fx, fy + 1, fz, 4, 12, 0.3);
      shake(0.16 * felt(fx, fz));
      if (i % 2 === 0) sound('hit_heavy', fx, fz, 70, 0.6);
    }
    if (during(land, land + 1.3)) {
      const k = Math.min(easeOut(seg(land, land + 0.08)), 1 - easeIn(seg(land + 1.0, land + 1.3)));
      propTo(5 + (i % 9), 'spire', fx, fy, fz, fx - 0.2, 0, fz - 0.1, 0.75).h = (2.6 + rnd(i, 4) * 1.6) * k;
    }
  }
  // The last: a glacier, straight down the middle. Everything under it is frozen through.
  if (during(GLACIER - 0.45, GLACIER)) {
    const k = easeIn(seg(GLACIER - 0.45, GLACIER));
    propTo(14, 'shard', x, lerp(top, y + 3, k), z, x, y - 4, z, 2.6, 1).h = 15;
    lines(0.3 * k);
  }
  if (on(GLACIER - 0.45)) sound('dive', x, z, 90, 0.8);
  if (on(GLACIER)) {
    const k = felt(x, z);
    for (const v of st.kit.blast(x, y + 0.5, z, r, c.pow! * 0.7, 1.2)) st.kit.freeze(v, 2.6);
    crater(x, z, r * 0.6);
    st.kit.stop(0.08);
    wham(0.95 * k);
    frame(0.04, '#e8f8ff');
    shatter(x, y + 2, z, 5);
    card({ tile: 'flare', x, y: y + 2, z, size: r * 4, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    ringOut(x, z, 3, r * 4.6, 0.6, { tile: 'ripples', hot: 1 });
    ringOut(x, z, 2, r * 3.6, 0.75, { delay: 0.05 });
    floor('impact', x, z, r * 2.2, 1.6, { grow: 1.2, hot: 1 });
    floor('crackle', x, z, r * 2.3, 1.6, { grow: 1.1, alpha: 0.7, rot: rnd(6) * TAU, color: '#dff4ff' });
    sparks(x, y + 1, z, 80, 20, { life: 1.2, size: 0.32, color: '#ffffff', fadeTo: c.color, gravity: 15, drag: 0.6 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      card({ tile: 'puff', smoke: true, x: x + Math.sin(a) * 2, y: y + 0.7, z: z + Math.cos(a) * 2, size: 4, grow: 2.4, life: 1.8, rot: rnd(i, 8) * TAU, vx: Math.sin(a) * r * 0.6, vz: Math.cos(a) * r * 0.6, alpha: 0.45, color: '#dff4ff' });
    }
    light(x, y + 2, z, 12, r * 6, 0.9);
    sound('slam', x, z, 110, 1);
    sound('boom', x, z, 110, 1);
    sound('cast_ice', x, z, 110, 1);
  }
  // The glacier stands, ringed with spikes, then goes to pieces.
  if (during(GLACIER, GLACIER + 1.5)) {
    const k = 1 - easeIn(seg(GLACIER + 1.1, GLACIER + 1.5));
    propTo(14, 'spire', x, y, z, x, 0, z - 0.01, 2.6).h = 9 * k;
    for (let i = 0; i < 1; i++) propTo(15, 'spire', x + 2.6, ground(x + 2.6, z + 1.2), z + 1.2, x, 0, z, 1.5).h = 5 * k * easeOut(seg(GLACIER, GLACIER + 0.1));
  }
  if (on(GLACIER + 1.35)) {
    shatter(x, y + 4, z, 4);
    sound('hit_heavy', x, z, 80, 0.8);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// STORM.

/** The middle of someone. */
const mid = (u: Unit) => ({ x: u.x, y: u.y + u.def.scale * 1.0, z: u.z });

/** Lightning down a line of them, each a beat after the last (the line was chosen when it was cast): from the hand to
 *  the first, then from each to the next, and a bolt out of the sky on every one as it's reached. */
function chain(gap: number, width: number, life: number, sky: number, stun: number, size: number) {
  const c = st.c;
  c.victims.forEach((v, i) => {
    if (!on(i * gap)) return;
    const u = v.u;
    const from = i === 0 ? hand() : mid(c.victims[i - 1].u);
    const to = mid(u);
    bolt(from.x, from.y, from.z, to.x, to.y, to.z, width, life, BOLT);
    bolt(from.x, from.y, from.z, to.x, to.y, to.z, width * 0.5, life * 0.7, '#ffffff');
    st.kit.hurt(u, c.pow! * Math.pow(0.8, i), false);
    st.kit.stun(u, stun);
    strike(u.x, u.y, u.z, sky, width * 1.3, 0.22, i);
    jolt(to.x, to.y, to.z, size, i);
    floor('arcs', u.x, u.z, size * 4, 0.4, { grow: 1.4, rot: rnd(i, 21) * TAU, hot: 1, color: STORM, body: 0.4 });
    shake(0.16 * size * felt(u.x, u.z));
    sound('thunder', u.x, u.z, 60, i === 0 ? 0.55 * size : 0.3);
    sound('hit_spell', u.x, u.z, 50, 0.7);
  });
}

// Spark: a fork of lightning off the hand and another out of the sky, on your mark and the one beside it.
defineAct('spark', 0.7, () => {
  if (on(0)) {
    casting(0.8);
    kick(0.8);
  }
  chain(0.08, 0.15, 0.24, 10, 0.3, 0.85);
});

// Chain Lightning: it goes through them one after another faster than they can turn their heads; then, for a moment,
// all of them are tied together by it, and it goes off in every one of them at once.
const CHAIN_GAP = 0.065;
defineAct('chainlightning', 1.7, () => {
  const c = st.c;
  const n = c.victims.length;
  const tied = n * CHAIN_GAP + 0.22;
  const burst = tied + 0.3;
  if (on(0)) {
    casting(1.2, 'heptagram');
    kick(1.4);
    punch(0.3);
  }
  dusk(0.22 * (1 - seg(burst, burst + 0.6)), '#08081c');
  chain(CHAIN_GAP, 0.22, 0.5, 16, 0.95, 1.2);
  // It stays in each of them it's been through, a live line from one to the next, till it all goes at once.
  for (let i = 0; i < Math.min(n, 12); i++) {
    const at = i * CHAIN_GAP;
    if (!during(at, burst + 0.12)) continue;
    const u = c.victims[i].u;
    const a = i ? mid(c.victims[i - 1].u) : hand();
    const b = mid(u);
    const w = propTo(i, 'wire', a.x, a.y, a.z, b.x, b.y, b.z, lerp(1.3, 0.8, seg(at, at + 0.2)) + 0.8 * easeIn(seg(tied, burst)), 1 - seg(burst, burst + 0.12), i % 2 ? '#7fb4ff' : BOLT);
    w.h = 0;
    w.k = 0.75;
    w.m = 0.8;
    w.nx = i * 5;
    light(b.x, b.y, b.z, 3, 9, 0.1, STORM);
  }
  // Tied together.
  beats(tied, burst, 3, () => {
    for (let i = 1; i < n; i++) {
      const a = mid(c.victims[i - 1].u);
      const b = mid(c.victims[i].u);
      bolt(a.x, a.y, a.z, b.x, b.y, b.z, 0.12, 0.16, BOLT);
    }
  });
  if (on(burst)) {
    c.victims.forEach((v, i) => {
      const u = v.u;
      const m = mid(u);
      st.kit.blast(u.x, m.y, u.z, 2.8, c.pow! * 0.22, 0.6, true);
      jolt(m.x, m.y, m.z, 1.5, i + 10);
      ringOut(u.x, u.z, 1, 9, 0.4, { color: STORM, body: 0.4 });
      strike(u.x, u.y, u.z, 24, 0.5, 0.34, i + 20);
      card({ tile: 'flare', x: m.x, y: m.y, z: m.z, size: 7, grow: 1.5, life: 0.25, hot: 1, color: STORM });
      floor('crackle', u.x, u.z, 5, 1.2, { grow: 1.2, color: STORM, hot: 0.8, rot: i });
      scorch(u.x, u.z, 0.9);
    });
    const f = c.victims[0].u;
    wham(0.5 * felt(f.x, f.z));
    sound('thunder', f.x, f.z, 90, 1);
    sound('boom', f.x, f.z, 70, 0.7);
  }
});

// Thunderclap: you call it down on yourself. One bolt the width of a tree, out of a clear sky onto your staff, and
// then all of it goes out along the ground in every direction.
const CLAP = 0.16;
defineAct('thunderclap', 1.8, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 8;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', p.x, p.z, 50, 0.6);
  }
  dusk(0.3 * sm(seg(0, 0.12)) * (1 - seg(0.5, 1.2)), '#08081c');
  if (during(0, CLAP)) light(p.x, p.y + 2.2, p.z, 3 + 6 * seg(0, CLAP), 10, 0.1);
  if (on(CLAP)) {
    const x = p.x;
    const z = p.z;
    const y = ground(x, z);
    c.mem[0] = x;
    c.mem[1] = z;
    // The bolt...
    for (let i = 0; i < 3; i++) bolt(x + (rnd(i, 1) - 0.5) * 9, y + 42, z + (rnd(i, 2) - 0.5) * 9, x, y + 2.3, z, 0.5 - i * 0.12, 0.42 - i * 0.06);
    card({ tile: 'column', x, y, z, size: 5.5, tall: 7, life: 0.3, face: 'stand', hot: 1, hold: 0.5, color: STORM, body: 0.5 });
    card({ tile: 'light', x, y, z, size: 9, tall: 4.5, life: 0.4, face: 'stand', hot: 0.3, color: STORM, body: 0.3 });
    card({ tile: 'flare', x, y: y + 2.3, z, size: 9, grow: 1.5, life: 0.25, hot: 1, color: STORM, body: 0.3 });
    // ...and what it does to everyone near: struck, thrown back, and left reeling.
    for (const u of st.kit.blast(x, y + 0.5, z, r, c.pow!, 1.15, true)) st.kit.stun(u, 1.0);
    st.kit.stop(0.06);
    frame(0.03, '#c9a8ff');
    wham(0.9);
    floor('arcs', x, z, r * 2.1, 0.6, { grow: 1.3, hot: 1, color: STORM, body: 0.5, rot: rnd(3) * TAU });
    floor('crackle', x, z, r * 1.6, 1.4, { grow: 1.3, rot: rnd(4) * TAU, alpha: 0.8, color: STORM, body: 0.4 });
    ringOut(x, z, 2, r * 3, 0.45, { hot: 1, color: STORM, body: 0.4 });
    ringOut(x, z, 1.5, r * 2.4, 0.55, { tile: 'ripples', delay: 0.05, color: STORM });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rnd(i, 5) * 0.3;
      const d = r * (0.75 + rnd(i, 6) * 0.35);
      const ex = x + Math.sin(a) * d;
      const ez = z + Math.cos(a) * d;
      bolt(x, y + 0.5, z, ex, ground(ex, ez) + 0.4, ez, 0.16, 0.4 + rnd(i, 7) * 0.2, BOLT);
      jolt(ex, ground(ex, ez) + 0.5, ez, 0.8, i);
    }
    sparks(x, y + 0.5, z, 50, r * 2.6, { life: 0.4, size: 0.28, color: '#ffffff', fadeTo: c.color, drag: 3 }, true);
    scorch(x, z, r * 0.45);
    light(x, y + 2, z, 14, r * 5, 0.6);
    sound('thunder', x, z, 110, 1);
    sound('slam', x, z, 90, 0.9);
  }
  if (during(CLAP, CLAP + 0.35)) prop(0, 'dome', c.mem[0], ground(c.mem[0], c.mem[1]), c.mem[1], lerp(1.5, r * 1.1, easeOut(seg(CLAP, CLAP + 0.35))), 1 - seg(CLAP, CLAP + 0.35));
  // It goes on crackling over the ground for a moment.
  beats(CLAP + 0.15, 1.4, 12, (i) => {
    const a = rnd(i, 30) * TAU;
    const b = a + 0.6 + rnd(i, 31) * 1.6;
    const d1 = r * rnd(i, 32);
    const d2 = r * rnd(i, 33);
    const x1 = c.mem[0] + Math.sin(a) * d1;
    const z1 = c.mem[1] + Math.cos(a) * d1;
    const x2 = c.mem[0] + Math.sin(b) * d2;
    const z2 = c.mem[1] + Math.cos(b) * d2;
    bolt(x1, ground(x1, z1) + 0.4, z1, x2, ground(x2, z2) + 0.4, z2, 0.09, 0.22, BOLT);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// ARCANE.

const VIOLET = '#b48cff';

// Arcane Volley: seven lights leap up off your shoulders one after another, turn in the air, and come down each on a
// foe of its own.
const VOLLEY_MORE = 2;
defineAct('volley', 1.1, () => {
  const c = st.c;
  const p = st.p;
  const n = (c.count || 5) + VOLLEY_MORE;
  const each = (c.pow! * (c.count || 5)) / n;
  if (on(0)) casting(1.1, 'heptagram');
  for (let i = 0; i < n; i++) {
    if (!on(0.05 + i * 0.05)) continue;
    const side = (i - (n - 1) / 2) / ((n - 1) / 2);
    const sx = Math.sin(c.yaw);
    const cz = Math.cos(c.yaw);
    const from = { x: p.x + cz * side * 1.1, y: p.y + 2.2 + (1 - Math.abs(side)) * 0.5, z: p.z - sx * side * 1.1 };
    const live = c.victims.filter((v) => v.u.state !== 'dead');
    const seek = live.length ? live[i % live.length].u : undefined;
    // With someone to find, it goes up and out and turns onto them; with nobody, straight ahead in a fan.
    const a = c.yaw + side * 0.1;
    const to = seek
      ? { x: from.x + cz * side * 6 + sx * 3, y: from.y + 7, z: from.z - sx * side * 6 + cz * 3 }
      : { x: from.x + Math.sin(a) * 40, y: p.y + 1.2, z: from.z + Math.cos(a) * 40 };
    st.kit.shoot(from, to, seek ? 27 : 44, each, 0, 0.27, { spell: 'volley', seek });
    card({ tile: 'cross', x: from.x, y: from.y, z: from.z, size: 1.8, grow: 1.5, life: 0.2, hot: 1, color: c.core });
    card({ tile: 'ring', x: from.x, y: from.y, z: from.z, size: 0.5, grow: 3.4, life: 0.26, hot: 0.8, color: VIOLET });
    sparks(from.x, from.y, from.z, 6, 3, { life: 0.3, size: 0.22, color: c.core, fadeTo: VIOLET, drag: 3 });
    if (i % 2 === 0) sound('cast_light', p.x, p.z, 40, 0.35);
  }
});
defineAct('volley.hit', 0.6, () => {
  const c = st.c;
  if (!on(0)) return;
  const x = c.ax;
  const y = c.ay;
  const z = c.az;
  const struck = c.victims[0]?.u;
  for (const u of st.kit.foes(x, z, 1.8)) if (u !== struck) st.kit.hurt(u, c.pow! * 0.3, false);
  card({ book: 'hit', x, y, z, size: 3.4, grow: 1.3, life: 0.3, rot: rnd(1) * TAU, hot: 1 });
  card({ tile: 'flare', x, y, z, size: 3.6, grow: 1.3, life: 0.16, hot: 1, color: c.core });
  card({ tile: 'ring', x, y, z, size: 0.8, grow: 4.5, life: 0.3, hot: 0.8, color: VIOLET });
  if (y - ground(x, z) < 2.4) floor('compass', x, z, 2.6, 0.5, { grow: 1.4, spin: 5, alpha: 0.8 });
  sparks(x, y, z, 14, 8, { life: 0.4, size: 0.24, color: c.core, fadeTo: VIOLET, drag: 2.5 });
  light(x, y, z, 3, 9, 0.25);
  sound('hit_spell', x, z, 50, 0.6);
  shake(0.08 * felt(x, z));
});

// Arcane Orb: a slow ball of raw mana that lashes out at everyone it passes and drags them after it; where it stops,
// it falls in on itself, and then the whole of it comes back out at once.
const ORB_GO = 0.24;
defineAct('arcaneorb', 0.7, () => {
  const c = st.c;
  const h = hand();
  if (on(0)) {
    casting(1.2, 'heptagram');
    sound('gather', st.p.x, st.p.z, 40, 0.7);
  }
  if (during(0, ORB_GO)) {
    const k = seg(0, ORB_GO);
    prop(0, 'orb', h.x, h.y + 0.5, h.z, 0.3 + 0.9 * easeOut(k), 1);
    light(h.x, h.y, h.z, 2 + 4 * k, 9, 0.1);
  }
  beats(0, ORB_GO, 4, (i) => sparks(h.x, h.y + 0.5, h.z, 8, -6, { life: 0.22, size: 0.28, color: c.core, fadeTo: VIOLET, spread: 2.6 + i * 0.2 }));
  if (on(ORB_GO)) {
    const { from, to } = aim(13);
    st.kit.shoot({ x: from.x, y: from.y + 0.5, z: from.z }, to, 13, c.pow!, c.rad!, 1.0, { spell: 'arcaneorb', inert: true, life: 2.4 });
    kick(1.6);
    punch(0.3);
  }
});
const ORB_FALL = 0.32;
defineAct('arcaneorb.hit', 1.9, () => {
  const c = st.c;
  const x = c.ax;
  const z = c.az;
  const gy = ground(x, z);
  const y = Math.max(c.ay, gy + 1.2);
  const r = c.rad || 7;
  if (on(0)) {
    card({ tile: 'swirl', x, y, z, size: r * 2.6, grow: 0.08, life: ORB_FALL, spin: -14, hot: 1 });
    card({ tile: 'twirl', x, y, z, size: r * 2, grow: 0.08, life: ORB_FALL, spin: 18, hot: 1, color: VIOLET });
    floor('heptagram', x, z, r * 2.1, 1.6, { grow: 1.08, spin: 1.2, alpha: 0.85 });
    sound('gather', x, z, 70, 1);
  }
  // It falls in on itself: everyone near is dragged to it.
  if (during(0, ORB_FALL)) {
    prop(0, 'orb', x, y, z, 1.2 * (1 - 0.7 * seg(0, ORB_FALL)), 1);
    for (const u of st.kit.foes(x, z, r)) st.kit.pull(u, x, z, 16 * st.dt);
    dusk(0.25, '#0f0818');
  }
  beats(0, ORB_FALL, 5, (i) => sparks(x, y, z, 12, -r * 3, { life: 0.3, size: 0.3, color: c.core, fadeTo: VIOLET, spread: r * (1 - i * 0.12) }));
  // ...and comes back out.
  if (on(ORB_FALL)) {
    const k = felt(x, z);
    st.kit.blast(x, y, z, r, c.pow!, 1.35);
    st.kit.stop(0.06);
    wham(0.8 * k);
    card({ tile: 'flare', x, y, z, size: r * 3.4, grow: 1.5, life: 0.3, hot: 1, color: VIOLET, body: 0.3 });
    card({ book: 'blast', x, y: y + 0.5, z, size: r * 2.4, grow: 1.3, life: 0.7, hot: 1, color: '#ffd23d', rot: rnd(5) * TAU });
    card({ book: 'blast', x, y: y + 0.5, z, size: r * 1.6, grow: 1.5, life: 0.85, delay: 0.06, hot: 1, color: '#9a5cff', rot: rnd(6) * TAU });
    card({ tile: 'burst', x, y, z, size: r * 1.6, grow: 2.2, life: 0.4, rot: rnd(2) * TAU, spin: 2, hot: 1, color: VIOLET });
    card({ tile: 'spikes', x, y, z, size: r * 1.4, grow: 2.6, life: 0.35, rot: rnd(3) * TAU, hot: 1 });
    ringOut(x, z, 2, r * 3.6, 0.5, { hot: 1 });
    ringOut(x, z, 1.5, r * 2.8, 0.62, { tile: 'ripples', delay: 0.05, color: VIOLET });
    floor('compass', x, z, r * 1.5, 1.2, { grow: 1.4, spin: -3, hot: 0.9 });
    sparks(x, y, z, 60, 17, { life: 0.9, size: 0.3, color: c.core, fadeTo: VIOLET, gravity: 5, drag: 1.2 });
    light(x, y + 1, z, 11, r * 6, 0.8);
    sound('boom', x, z, 90, 1);
    sound('explosion', x, z, 90, 0.7);
    sound('cast_light', x, z, 90, 1);
  }
  // A shell of force off it, and a shaft of light standing where it was.
  if (during(ORB_FALL, ORB_FALL + 0.9)) {
    const t0 = ORB_FALL;
    if (st.t < t0 + 0.4) prop(1, 'dome', x, gy, z, lerp(1.5, r * 1.15, easeOut(seg(t0, t0 + 0.4))), 1 - seg(t0, t0 + 0.4));
    propTo(2, 'beam', x, gy, z, x, gy + 16 * easeOut(seg(t0, t0 + 0.15)), z, 1.5 * (1 - seg(t0 + 0.2, t0 + 0.9)), 1 - seg(t0 + 0.3, t0 + 0.9));
  }
  beats(ORB_FALL + 0.1, 1.5, 5, (i) => motes(x, z, r * 0.8, 7, i * 9, i % 2 ? VIOLET : c.color, 4));
});

// Mend: a circle of light opens under you, as wide as the spell reaches, and a veil of it rises round you, and round
// everyone of yours inside it, and goes with them: they're made whole.
const HEAL = '#8dffb0';
/** Who each casting of it reached (by its own scratch numbers). */
const mended = new WeakMap<object, Unit[]>();
defineAct('mend', 2.4, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 7;
  if (on(0)) {
    const x = p.x;
    const z = p.z;
    const y = ground(x, z);
    c.mem[0] = x;
    c.mem[1] = z;
    const healed = st.kit.mend(c.pow!, r).slice(0, 10);
    mended.set(c.mem, healed);
    floor('heptagram', x, z, r * 2, 2.1, { grow: 1.06, spin: 0.9, hot: 0.8, color: HEAL });
    floor('compass', x, z, r * 1.1, 2.1, { grow: 1.1, spin: -1.6, hot: 0.9, color: c.color });
    ringOut(x, z, 1.5, r * 2.4, 0.6, { tile: 'ripples', color: HEAL });
    ringOut(x, z, 1, r * 2.1, 0.8, { tile: 'thickRing', delay: 0.08, color: '#ffffff', alpha: 0.6 });
    card({ tile: 'flare', x, y: y + 1.2, z, size: 3.6, grow: 1.4, life: 0.3, hot: 0.6, alpha: 0.7, color: HEAL });
    light(x, y + 1.5, z, 4.5, r * 3, 1.2, HEAL);
    for (const u of healed) {
      card({ tile: 'cross', x: u.x, y: u.y + u.def.scale * 2.4, z: u.z, size: 1.6, grow: 1.4, life: 0.7, vy: 1.5, hot: 1, color: '#ffffff' });
      floor('ring', u.x, u.z, 1, 0.6, { grow: 3, color: HEAL });
    }
    sound('shimmer', x, z, 50, 1);
    sound('cast_light', x, z, 50, 0.8);
  }
  const x = c.mem[0];
  const z = c.mem[1];
  if (during(0, 1.6)) {
    const a = seg(0, 0.12) * (1 - sm(seg(0.8, 1.6)));
    const h = easeOut(seg(0, 0.35));
    prop(0, 'veil', p.x, p.y - 0.05, p.z, 1.25 + 0.25 * h, a, HEAL).h = 7 * h;
    (mended.get(c.mem) ?? []).forEach((u, i) => {
      if (u.state !== 'dead') prop(1 + i, 'veil', u.x, u.y - 0.05, u.z, (0.85 + 0.15 * h) * u.def.scale, 0.85 * a, HEAL).h = 4 * h * u.def.scale;
    });
  }
  beats(0, 1.9, 9, (i) => motes(x, z, r * 0.95, 8, i * 7, i % 3 ? HEAL : '#fff6c8', 3.4));
  // (It goes with you: the light stays on the one who cast it.)
  beats(0, 1.2, 6, () => card({ tile: 'glint', x: p.x, y: p.y + 1.2, z: p.z, size: 2.4, grow: 1.6, life: 0.4, vy: 2.5, hot: 1, color: HEAL }));
});

// Arcane Ward: the shield goes up with a crack that throws back whoever was crowding you, and a circle turns under
// your feet for as long as it holds.
defineAct('ward', 6.1, () => {
  const c = st.c;
  const p = st.p;
  if (on(0)) {
    const x = p.x;
    const z = p.z;
    const y = ground(x, z);
    st.kit.ward(c.pow!);
    for (const u of st.kit.blast(x, y + 0.5, z, 4.6, c.pow! * 0.15, 1.0, true)) st.kit.stun(u, 0.5);
    casting(1.2, 'heptagram');
    card({ tile: 'lattice', x, y: y + 1.2, z, size: 3.2, grow: 1.5, life: 0.4, rot: Math.PI / 4, hot: 1 });
    card({ tile: 'flare', x, y: y + 1.2, z, size: 6, grow: 1.4, life: 0.25, hot: 1, color: '#ffffff' });
    ringOut(x, z, 1.5, 12, 0.4, { hot: 1 });
    ringOut(x, z, 1, 9, 0.5, { tile: 'ripples', delay: 0.04, color: VIOLET });
    sparks(x, y + 1, z, 30, 9, { life: 0.4, size: 0.26, color: c.core, fadeTo: VIOLET, drag: 3 }, true);
    light(x, y + 1.2, z, 6, 12, 0.5);
    shake(0.25);
    punch(0.3);
    sound('shimmer', x, z, 50, 1);
    sound('block', x, z, 50, 0.8);
    sound('boom', x, z, 50, 0.5);
  }
  if (during(0, 0.3)) prop(1, 'dome', p.x, p.y, p.z, lerp(1.2, 4.8, easeOut(seg(0, 0.3))), 1 - seg(0, 0.3));
  // While it holds: the circle underfoot (the shell itself is the scene's).
  if (p.shield > 0) {
    c.mem[0] = st.t;
    prop(0, 'circle', p.x, ground(p.x, p.z) + 0.08, p.z, 1.6, 0.7 * sm(seg(0, 0.3)) * (1 - seg(5.4, 6)));
  } else if (c.mem[0] !== undefined && c.mem[1] === undefined && st.t > 0.2) {
    // Spent (or broken): it goes out in a scatter of light.
    c.mem[1] = 1;
    sparks(p.x, p.y + 1.2, p.z, 26, 7, { life: 0.5, size: 0.26, color: c.core, fadeTo: VIOLET, gravity: 6, drag: 2 });
    card({ tile: 'lattice', x: p.x, y: p.y + 1.2, z: p.z, size: 3, grow: 1.8, life: 0.3, rot: Math.PI / 4, hot: 0.9, alpha: 0.7 });
  }
});
