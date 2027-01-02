/* The great spells, second telling (see spellcuts.ts): Gravemoon, Skyfang Drake and Abyss Orbs, each a long scene of
   this game's own making with the caster in it throughout. */
import * as THREE from 'three';
import { act, actOn, apart, aside, key, punch,
  beside, beats, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, grip, gripL, ground, hold, lerp, light, lines, midY, on, pose, prop, propTo, ribbon, rnd, seg, shake, slow, sm, stiffen, sound, sparks, st, stand, streak, up, vanish, X, Z, bareHands, showAll } from './cutaway';
import { drakeway, END, OFF, PACE, RING, THICK } from './drakeway';
import { boom, defineMove, gy, hitFx, setBlast, shock, wham } from './moves';
import { heave } from './moves2';
import { THROWN, WARY } from './moves8';
import { isTrying } from './newlook';
import { SHOCK_TIME } from './shocked';
import type { Unit } from './sim';
import { fires, floor, jolt } from './spells';
import { type Beat, flow } from './stance';

const TAU = Math.PI * 2;
/** The arm up, whatever's in it with it, and brought down on them. */
const AHIGH: Beat[1] = { drop: 0.04, lean: -0.12, r: [-0.22, 0.86, 0.3], rt: [0, 0.95, -0.15], l: [0.4, -0.72, 0.15], rf: [-0.34, 0, -0.12], lf: [0.34, 0, 0.14], nod: -0.25 };
const DOWN_ON: Beat[1] = { drop: 0.24, lean: 0.24, twist: 0.25, r: [-0.16, -0.02, 0.88], rt: [0.05, 0.3, 0.95], l: [0.5, -0.66, -0.1], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.4], nod: -0.05 };
const dw = new THREE.Vector3();
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Gravemoon (earth).

const PALE = '#e9e2c8';
const BONE = '#fffdf0';
const CAIRN = '#7d705c';
const DUSK = '#0a0a12';

const dust = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 1.1, size: 0.3, color: '#d8c8a8', fadeTo: '#5a4a38', gravity: 10, drag: 0.8 });

/** The stances of it: crouched, the lightning low at their side; coiled; flying up, the hand drawn back; and driven up
    into the rock. */
const G_LOW: Beat[1] = { drop: 0.6, lean: 0.6, hip: -0.4, r: [-0.45, -0.75, -0.4], l: [0.1, -0.3, 0.85], rf: [-0.4, 0, -0.7], lf: [0.4, 0, 0.6], nod: -0.45 };
const G_COIL: Beat[1] = { drop: 0.85, lean: 0.6, hip: -0.3, r: [-0.4, -0.5, -0.7], l: [0.25, -0.5, 0.75], rf: [-0.45, 0, -0.35], lf: [0.4, 0, 0.4], nod: -0.9 };
const G_FLY: Beat[1] = { lean: -0.05, twist: -0.5, r: [-0.45, -0.6, -0.6], l: [0.2, 0.9, 0.3], rf: [-0.12, -0.96, -0.2], lf: [0.2, -0.45, 0.5], hang: 1, nod: -0.6 };
const G_PIERCE: Beat[1] = { lean: -0.05, twist: 0.4, r: [0.12, 0.98, 0.12], l: [0.5, -0.75, -0.35], rf: [-0.12, -0.97, -0.2], lf: [0.15, -0.75, 0.35], hang: 1, nod: -0.7 };

/**
 * Gravemoon (18.7 s). The caster crouches with lightning at the hand, dashes and strikes white; the foes are knocked
 * back, and the weight goes out of them and the ground they stand on: they come up off it as the caster's hand comes up,
 * and slabs of it shut on each of them. The caster looks down at their hand, and lightning gathers in it. The stones go up in a rush, the foe among them; dark; and from
 * below, a moon of rock pulled together in the clouds, grit falling off it. From high above it starts to burn as it
 * falls. The caster, close, lightning running down the arm; it crackles white across the ground. The burning moon
 * hangs over the field, and the caster leaps: up off the ground on a thread of lightning, the land dropping away under
 * them, to meet it where it is, high in the sky. The hand goes into the rock, and they go in after it. Blue cracks
 * run through the moon; it bursts in blue light, the caster out through the top of it; seen from high above, a line of light far below; white. The foe drops out with the stones, and the caster stands.
 */
function gravemoon() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PALE;
  c.core = BONE;
  const G1 = 1.33; // the dash strike: white
  const G2 = 1.67; // thrown back, the stones lift
  const G4 = 4.2; // looking down at the hand: lightning gathers in it
  const G5 = 5.2; // the stones go up in a rush
  const G6 = 5.87; // dark
  const G7 = 6.2; // the moon in the clouds
  const G8 = 7.2; // from high: it burns as it falls
  const G9 = 8.53; // lightning down the arm
  const G10 = 9.53; // crackling over the ground
  const G11 = 10.53; // the moon fills the sky (still charging)
  const G12 = 11.87; // the leap
  const G13 = 12.52; // up, the land falling away under them
  const G14 = 13.02; // from far off: a thread of light, going up to it
  const G15 = 13.5; // the hand goes into it: a burst
  const G16 = 14.15; // they go in after it; blue cracks run through it
  const G17 = 15.2; // it bursts in blue
  const G18 = 15.87; // from high above
  const G19 = 16.87; // white
  const G20 = 17.53; // the foe drops with the stones
  const G21 = 17.87; // the caster stands
  const BLUE = '#6ad0ff';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const fx = fx0 + sx * 3;
  const fz = fz0 + cz * 3;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const MR = 13; // the moon
  const mY = t < G8 ? gF + 36 : gF + lerp(80, MR + 34, easeIn(seg(G8, G15)));
  const fy = t < G2 ? ground(fx0, fz0) : t < G5 ? gF + 0.6 : t < G20 ? mY : gF + 20 * (1 - easeIn(seg(G20, G21 + 0.3)));
  dark(t < G19 ? (t > G6 && t < G7 ? 0.97 : 0.35 + 0.3 * seg(G5, G8)) : 0.5 * (1 - seg(G20, c.dur)), DUSK);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < G19 ? 0.04 : 0.3);
  // The caster: crouch; the dash; stand; the leap up to the moon; down.
  const aX = fx0 - sx * 1.5;
  const aZ = fz0 - cz * 1.5;
  const dashK = easeIn(seg(1.0, G1));
  const bx = lerp(c.px + sx * Math.max(0, D - 7), aX, dashK);
  const bz = lerp(c.pz + cz * Math.max(0, D - 7), aZ, dashK);
  // (Up to where the raised hand meets the underside of it; there a moment; then on up through the rock and out of the
  // top as it bursts.)
  const meet = mY - MR * 0.985 - ground(bx, bz) - c.ph * 0.95;
  const top = mY + MR + 5 - ground(bx, bz);
  const leap = t < G12 ? 0 : t < G15 ? meet * (1 - Math.pow(1 - seg(G12, G15), 1.35)) : t < G16 ? meet + 0.25 * seg(G15, G16) : t < G17 ? lerp(meet + 0.25, top, easeIn(seg(G16, G17))) : (top + 4 * Math.sin(seg(G17, G18) * Math.PI)) * (1 - easeIn(seg(G17, G21)));
  stand(t < G12 ? bx : lerp(bx, fx - sx * 2, seg(G12, G15)), t < G12 ? bz : lerp(bz, fz - cz * 2, seg(G12, G15)), c.yaw, Math.max(0, leap));
  const px = st.p.x;
  const pz = st.p.z;
  // Those caught. Knocked back where they stand; then the weight goes out of everything there, and they come up off the
  // ground, each from their own place, kicking; and slabs of the ground torn up with them swing in from either side and
  // shut on them, one after another. Bound so they hang there, till it all goes up together.
  const bound = (i: number) => G2 + 1.05 + 0.1 * (i % 9);
  const body = (v: CutVictim, i: number) => {
    const k = sm(seg(G2 + 0.04 * (i % 6), G2 + 0.95 + 0.04 * (i % 6)));
    const a = i * 2.4 + 0.6;
    const r = Math.min(4.4, 1.5 + 1.05 * Math.sqrt(i));
    const back = 0.8 * easeOut(seg(G1, G2 + 0.1)) * (1 - k);
    const x = lerp(v.hx, fx + Math.cos(a) * r, k) + sx * back;
    const z = lerp(v.hz, fz + Math.sin(a) * r, k) + cz * back;
    const high = 1.1 + 1.7 * rnd(i, 31) + 0.14 * Math.sin(t * 1.7 + i * 2);
    return { x, z, y: lerp(ground(x, z), gF + high, k) + 44 * easeIn(seg(G5 + 0.05 * (i % 5), G6 + 0.05)), k };
  };
  each((v, i) => {
    if (t >= G21) return;
    if (t >= G6) {
      v.stance = null;
      v.roll = 0;
      if (i === 0) hold(v, fx, fy, fz, true, 1, t < G20 ? 0 : 1);
      else beside(v, fx, fy, fz, 2.5, true, 1, t < G20 ? 0 : 1);
      return;
    }
    const q = body(v, i);
    const b = bound(i);
    hold(v, q.x, q.y, q.z);
    if (v.big) return;
    if (on(0)) actOn(v, 'Idle', G6, true);
    v.u.yaw = Math.atan2(px - q.x, pz - q.z) + 0.5 * Math.sin(t * 0.8 + i) * q.k;
    v.roll = q.k * (0.3 * Math.sin(t * 1.3 + i * 1.9) + 0.25 * Math.sin(i * 2.7));
    const flap = Math.sin(t * 12 + i * 2);
    const kick = Math.sin(t * 9 + i);
    const shut = seg(b - 0.1, b);
    if (t < G2) v.stance = flow(t, [[0, WARY], [G1 - 0.2, { ...WARY, lean: 0.05 }], [G1 + 0.1, { ...THROWN, lean: -0.35 }], [G2, { ...THROWN, lean: -0.1 }]]);
    else {
      const free = { lean: -0.1, r: [-0.75, 0.45 + 0.4 * flap, 0.25], l: [0.75, 0.45 - 0.4 * flap, 0.25], rf: [-0.25, -0.8, 0.35 * kick], lf: [0.25, -0.8, -0.35 * kick], hang: 1, nod: 0.25 } as Beat[1];
      const tied = { lean: 0.05, r: [-0.28, -0.85, 0.2], l: [0.28, -0.85, 0.2], rf: [-0.14, -0.9, 0.18 * kick], lf: [0.14, -0.9, -0.18 * kick], hang: 1, nod: -0.25, look: 0.5 * Math.sin(t * 5 + i) } as Beat[1];
      v.stance = flow(shut, [[0, free], [1, tied]]);
    }
    // The slabs: up out of the ground by them, round them once, and shut.
    if (t < G2 + 0.1 || i >= 10) return;
    const s0 = v.u.def.scale;
    const up_ = sm(seg(G2 + 0.1, b - 0.3));
    const near = easeIn(seg(b - 0.3, b));
    const mid = q.y + 1.05 * s0;
    for (let n = 0; n < 2; n++) {
      const a = i * 1.7 + n * Math.PI + 2.6 * (1 - near) * (1 - up_ * 0.5);
      const d = lerp(2.5, 0.72, near) * s0;
      const x = q.x + Math.cos(a) * d;
      const z = q.z + Math.sin(a) * d;
      const l = prop(16 + i * 2 + n, 'island', x, lerp(ground(x, z) + 0.1, mid + (n ? 0.12 : -0.12), up_), z, (0.72 + 0.12 * rnd(i, 40 + n)) * s0, seg(G2 + 0.1, G2 + 0.2), PALE);
      // (Turf inward: it's the broken rock of them that's seen.)
      l.nx = -Math.cos(a) * up_;
      l.ny = 1 - 0.95 * up_;
      l.nz = -Math.sin(a) * up_;
      l.m = i * 2 + n * 3;
      l.h = 0.3 * Math.exp(-Math.max(0, t - b) * 3) * near;
    }
    if (on(b)) {
      dust(q.x, mid, q.z, 12, 5);
      card({ tile: 'puff', smoke: true, x: q.x, y: mid, z: q.z, size: 1.6 * s0, grow: 1.9, life: 0.6, color: '#cbbb9c', alpha: 0.45 });
      shock(q.x, q.z, 3.5, 0.3, 0, PALE, 'puffRing');
      shake(0.35);
      sound('slam', q.x, q.z, 90, 0.6);
    }
  });
  // The lightning is held in their right hand, wherever that is, from first to last: at the crouch; gathering as they
  // look down at it; and, raised, drawing in more and more from the ground and the air until they leap; then it's what
  // breaks the moon. `held`: how much of it there is.
  const hand = grip();
  const gathering = (t > G4 && t < G5) || (t > G9 && t < G12 - 0.2);
  const held = t < G1 ? 0.12 : t < G4 ? 0 : t < G5 ? 0.15 + 0.35 * seg(G4, G5) : t < G9 ? 0 : t < G12 ? 0.25 + 0.75 * sm(seg(G9, G12)) : t < G18 ? 1 : 0;
  if (held > 0) {
    const i = Math.floor(t * 30);
    // (At the crouch it's only sparks at the fingers: a ball of it there hung in the air beside their head.)
    if (t > G1) prop(13, 'orb', hand.x, hand.y, hand.z, (0.09 + 0.15 * held) * (1 + 0.12 * Math.sin(t * 37)), 0.95, BLUE);
    if (i % 2 === 0) {
      // Forks of it, spitting off the hand...
      for (let n = 0; n < 2; n++) {
        const a = rnd(i, 1 + n * 40) * TAU;
        const l = 0.3 + 0.4 * held;
        bolt(hand.x, hand.y, hand.z, hand.x + Math.cos(a) * l, hand.y + (rnd(i, 2 + n * 40) - 0.4) * l * 1.4, hand.z + Math.sin(a) * l, 0.01 + 0.012 * held, 0.07, n ? BLUE : '#ffffff');
      }
    }
    if (gathering) {
      // ...and more of it drawn in, out of the air round them.
      if (i % 3 === 0) {
        const a = rnd(i, 26) * TAU;
        const d = 0.7 + 0.8 * held;
        bolt(hand.x + Math.cos(a) * d, hand.y + (rnd(i, 27) - 0.2) * d, hand.z + Math.sin(a) * d, hand.x, hand.y, hand.z, 0.014, 0.09, i % 2 ? '#ffffff' : BLUE);
      }
      if (i % 2 === 0) sparks(hand.x, hand.y, hand.z, 3, -3, { life: 0.35, size: 0.12, color: '#ffffff', fadeTo: BLUE, drag: 0.5, spread: 1.6 });
    }
    light(hand.x + sx * 0.4, hand.y + 0.2, hand.z + cz * 0.4, 0.6 + 1.2 * held, 4, 0.08, BLUE);
  }
  // 0–1.33: crouched, lightning at the hand; the dash strike.
  if (on(0)) {
    act('Idle', 1, true);
    sound('charge', px, pz, 90, 1);
  }
  if (t < 1.0) pose(flow(0, [[0, G_LOW]]));
  if (t < 1.0 && Math.floor(t * 30) % 2 === 0) card({ book: 'fire', loop: 30, phase: Math.floor(t * 30) % 30, x: hand.x, y: ground(hand.x, hand.z), z: hand.z, size: 0.55, tall: 1.3, life: 0.2, face: 'stand', color: BLUE, hot: 0.5, alpha: 0.8 });
  if (on(1.0)) {
    act('Running_B', 0.33, true);
    lines(0.6);
    sound('cast_lightning', px, pz, 100, 1);
  }
  if (on(G1)) {
    act('1H_Melee_Attack_Stab', 0.6, true);
    flash(0.8);
    jolt(fx0, ground(fx0, fz0) + 1.2, fz0, 1.6, 1);
    each((v) => chip(v, 0.12));
    sound('hit_spell', fx0, fz0, 100, 1);
  }
  // 1.67: more of it lifts beyond them, turning, a white crescent through it; it hangs there until the rush. (Never on
  // the caster's side: that's where it's all seen from.)
  const NS = 7;
  if (t > G2 && t < G6) for (let i = 0; i < NS; i++) {
    const a = c.yaw + ((i / (NS - 1)) * 2 - 1) * 1.5;
    const r = 6.5 + rnd(i, 4) * 3.5;
    const x = fx + Math.sin(a) * r;
    const z = fz + Math.cos(a) * r;
    const lift = (1.2 + rnd(i, 5) * 4.5 + 0.25 * Math.sin(t * 1.6 + i)) * easeOut(seg(G2 + 0.05 * i, G2 + 1.1 + 0.05 * i));
    const l = prop(i, 'island', x, ground(x, z) + 0.1 + lift + 44 * easeIn(seg(G5 + 0.06 * i, G6 + 0.1)), z, 0.9 + rnd(i, 6) * 0.9, seg(G2 + 0.05 * i, G2 + 0.12 + 0.05 * i), PALE);
    l.nx = 0.45 * Math.sin(i * 2.3 + t * 0.5) * seg(G2, G2 + 1);
    l.nz = 0.45 * Math.cos(i * 1.9 + t * 0.4) * seg(G2, G2 + 1);
    l.ny = 1;
    l.h = 0.1;
    l.m = i + t * 0.3;
    if (on(G2 + 0.05 * i)) dust(x, ground(x, z) + 0.2, z, 8, 4);
  }
  if (t > G2 && t < G6) {
    // Pale light under it all, what's loose drifting up through it.
    const v = prop(14, 'veil', fx, gF, fz, 6.5, 0.55 * sm(seg(G2, G2 + 0.5)) * (1 - seg(G5 + 0.3, G6)), PALE);
    v.h = 7;
    if (Math.floor(t * 14) !== Math.floor((t - st.dt) * 14)) {
      const i = Math.floor(t * 14);
      const a = rnd(i, 80) * TAU;
      const r = 1.5 + 5 * rnd(i, 81);
      card({ tile: 'debris', x: fx + Math.cos(a) * r, y: gF + 0.2, z: fz + Math.sin(a) * r, size: 0.3 + 0.3 * rnd(i, 82), vy: 1.6 + 1.5 * rnd(i, 83), spin: 2, life: 1.8, color: CAIRN, body: 1, hot: 0 });
    }
  }
  if (t > G2 && t < G2 + 0.5) ribbon(12, fx0, ground(fx0, fz0) + 1.2, fz0, fx0 + qx * 2.2, ground(fx0, fz0) + 2.2, fz0 + qz * 2.2, -3.4 * easeOut(seg(G2, G2 + 0.15)), 0.7, 1 - seg(G2 + 0.2, G2 + 0.5), BONE, sx, 0.3, cz);
  if (on(G2)) {
    dust(fx, gF + 0.3, fz, 24, 5);
    shock(fx, fz, 18, 0.7, 0, PALE);
    shock(fx, fz, 13, 0.9, 0.05, '#d8c8a8', 'puffRing');
    floor('crackle', fx, fz, 11, G5 - G2, { color: PALE, hot: 0.6, grow: 1.1 });
    shake(0.9);
    sound('rumble', fx, fz, 110, 1);
    sound('gather', fx, fz, 110, 0.8);
  }
  // (From the lightning in the hand to the moon bursting, the weapon is put away: it's done with the bare hand.)
  if (t < G20) bareHands();
  // (Till then the open hand is what holds them there: it comes up, and they come up with it.)
  if (t > G2 && t < G4) pose(flow(t, [[G2, { drop: 0.45, lean: 0.35, r: [-0.05, 0, 0.98], rp: 1, l: [0.4, -0.5, -0.4], rf: [-0.35, 0, 0.5], lf: [0.4, 0, -0.55] }], [G2 + 0.25, { drop: 0.4, lean: 0.2, r: [-0.1, -0.25, 0.9], rp: 1, l: [0.4, -0.6, -0.2], rf: [-0.35, 0, 0.45], lf: [0.4, 0, -0.5] }], [G2 + 1.05, { drop: 0.2, lean: -0.08, r: [-0.25, 0.75, 0.55], rp: 1, l: [0.4, -0.7, 0], rf: [-0.35, 0, 0.4], lf: [0.4, 0, -0.45], nod: -0.2 }], [G4 - 0.1, { drop: 0.18, lean: -0.05, r: [-0.25, 0.7, 0.55], rp: 0.2, l: [0.4, -0.7, 0], rf: [-0.35, 0, 0.4], lf: [0.4, 0, -0.45], nod: -0.15 }]]));
  // 3.0: they look down at their open hand, and lightning gathers in it, more and more.
  if (on(G4)) {
    act('Use_Item', 1.6, true);
    sound('charge', px, pz, 80, 1);
  }
  if (on(G4 + 0.5)) sound('cast_lightning', px, pz, 80, 1);
  if (on(G5)) {
    act('Spellcast_Raise', 1.2, true);
    sound('cast_wind', fx, fz, 120, 1);
  }
  if (t > G5 && t < G6) beats(G5, G6, 30, (i) => {
    const x = fx + (rnd(i, 7) - 0.5) * 14;
    const z = fz + (rnd(i, 8) - 0.5) * 14;
    card({ tile: 'debris', x, y: ground(x, z) + 1, z, size: 0.6 + rnd(i, 9), vy: 30, spin: 5, life: 0.8, color: '#7d705c', body: 1, hot: 0 });
  });
  // 5.0: the moon of rock, gathered in the clouds; 6.0 it burns as it falls (and from 12.67 cracks blue).
  if (t > G7 && t < G17 + 0.15) {
    if (t < G8) {
      const pl = prop(8, 'planet', fx, mY, fz, MR * 2, 1, '#ff7a3a');
      pl.h = 0.6 + 0.4 * seg(G7, G8);
      pl.ty = mY - MR * 2;
      prop(9, 'cloud', fx, mY - MR * 0.8, fz, MR * 4, 0.7, '#c8ccd8').h = 0;
      if (Math.floor(t * 20) % 2 === 0) card({ tile: 'debris', x: fx + (rnd(Math.floor(t * 20), 10) - 0.5) * 12, y: mY - MR, z: fz + (rnd(Math.floor(t * 20), 11) - 0.5) * 12, size: 1, vy: -8, spin: 3, life: 1.2, color: '#5a5040', body: 1, hot: 0 });
    } else {
      const heat = 0.12 + 0.2 * seg(G8, G11);
      const m = prop(8, 'moon', fx, mY, fz, MR * 2, 1, '#ff6a2a');
      m.h = t > G16 ? heat * (1 - 0.6 * seg(G16, G17)) : heat;
      m.k = t > G16 ? 0.5 : t > G15 ? 0 : 0.25;
      m.m = t > G15 && t < G16 ? 1 : 0;
      if (t > G11 && Math.floor(t * 20) % 2 === 0) sparks(fx, mY - MR, fz, 4, 5, { life: 1, size: 0.6, color: '#ffb060', fadeTo: '#ff3a10', gravity: 4, drag: 0.5, spread: MR });
      light(fx, mY - MR, fz, 4 + 4 * heat, 40, 0.08, '#ff7a3a');
    }
  }
  if (on(G7)) sound('rumble', fx, fz, 160, 1);
  if (on(G8)) sound('cast_fire', fx, fz, 160, 1);
  // 7.33: the right hand goes up, lightning gathering in it; 8.33 it comes crackling white over the ground from all
  // round them, up into the hand (kept raised, all the way to the leap).
  if (on(G9)) {
    act('Spellcast_Raise', 4.2, true);
    sound('cast_lightning', px, pz, 110, 1);
  }
  if (t > G10 && t < G12) beats(G10, G12, 40, (i) => {
    const a = rnd(i, 12) * TAU;
    const r = 2 + rnd(i, 13) * 5;
    const gy0 = ground(px, pz) + 0.15;
    const nx = px + Math.cos(a) * 0.7;
    const nz = pz + Math.sin(a) * 0.7;
    bolt(px + Math.cos(a) * r, gy0 + rnd(i, 14) * 0.4, pz + Math.sin(a) * r, nx, gy0, nz, 0.06, 0.15, i % 2 ? '#ffffff' : BLUE);
    bolt(nx, gy0, nz, hand.x, hand.y, hand.z, 0.025, 0.13, i % 2 ? BLUE : '#ffffff');
    floor('ring', px, pz, 2, 0.2, { grow: 2, color: BLUE, hot: 0.4 });
  });
  if (on(G10)) sound('thunder', px, pz, 120, 1);
  // 10.67 the leap: a deep crouch, then up on a thread of lightning, the hand drawn back; 12.3 it's driven in.
  if (t > G12 - 0.35 && t < G20)
    pose(
      flow(t, [
        [G12 - 0.35, { drop: 0.3, r: [-0.2, 0.9, 0.2] }],
        [G12 - 0.08, G_COIL],
        [G12 + 0.1, G_FLY],
        [G15 - 0.14, G_FLY],
        [G15, G_PIERCE],
        [G18, G_PIERCE],
        [G20, G_FLY],
      ]),
    );
  if (on(G12)) {
    lines(0.8);
    shake(1);
    sound('dive', px, pz, 120, 1);
    sound('thunder', px, pz, 120, 1);
    const gl = ground(px, pz);
    shock(px, pz, 14, 0.6, 0, BLUE);
    shock(px, pz, 10, 0.7, 0.04, '#d8c8a8', 'puffRing');
    dust(px, gl + 0.3, pz, 30, 8);
    card({ tile: 'burst', x: px, y: gl + 0.6, z: pz, size: 4, grow: 1.6, life: 0.3, color: BLUE, hot: 1 });
  }
  if (t > G12 && t < G16 + 0.2) {
    // The thread: from where they left the ground, up to them.
    const gl = ground(px, pz);
    const feet = st.p.y + leap;
    const a = 1 - 0.6 * seg(G15, G16);
    propTo(15, 'beam', px, gl, pz, px, feet + 0.4, pz, 0.06 + 0.07 * seg(G12, G15), 0.9 * a, BLUE);
    const i = Math.floor(t * 30);
    if (i !== Math.floor((t - st.dt) * 30)) {
      for (let n = 0; n < 2; n++) {
        const y0 = Math.max(gl, feet - 6 - rnd(i, 70 + n) * 12);
        bolt(px + (rnd(i, 72 + n) - 0.5) * 2, y0, pz + (rnd(i, 74 + n) - 0.5) * 2, px, feet + 0.3, pz, 0.07, 0.12, n ? BLUE : '#ffffff');
      }
      if (t < G15) sparks(px, feet, pz, 4, 2, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: BLUE, drag: 1, spread: 0.4 });
    }
    if (t < G15) lines(0.45);
  }
  // (Inside the rock, till it bursts.)
  if (t > G16 + 0.12 && t < G17 - 0.04) vanish();
  // From the hand into the moon: the lightning goes up out of it and in where it struck, and keeps pouring in until the
  // moon bursts.
  const inX = px;
  const inZ = pz;
  const inY = mY - MR * 0.985;
  if (t > G15 && t < G17) {
    // (Out along the rock from the fist, all ways, and light from the hole it has made.)
    const i = Math.floor(t * 30);
    if (i !== Math.floor((t - st.dt) * 30)) {
      for (let n = 0; n < 4; n++) {
        const a = rnd(i, 50 + n) * TAU;
        const r = 1.5 + rnd(i, 60 + n) * 5;
        const x = inX + Math.cos(a) * r;
        const z = inZ + Math.sin(a) * r;
        const out = Math.hypot(x - fx, z - fz);
        bolt(inX, inY, inZ, x, mY - Math.sqrt(Math.max(1, MR * MR * 1.02 - out * out)), z, 0.1, 0.16, n % 2 ? '#ffffff' : BLUE);
      }
      card({ tile: 'debris', x: inX + (rnd(i, 66) - 0.5) * 2, y: inY - 0.2, z: inZ + (rnd(i, 67) - 0.5) * 2, size: 0.5 + rnd(i, 68) * 0.6, vy: -9, vx: (rnd(i, 69) - 0.5) * 8, vz: (rnd(i, 65) - 0.5) * 8, spin: 5, life: 0.7, color: '#6a4a3a', body: 1, hot: 0 });
      card({ tile: 'flare', x: inX, y: inY - 0.1, z: inZ, size: 2.4 + 2 * seg(G16, G17), life: 0.1, color: BLUE, hot: 1 });
    }
    light(inX, inY - 1, inZ, 5, 16, 0.08, BLUE);
    shake(0.25);
  }
  if (on(G15)) {
    flash(0.35);
    wham(1.4, BLUE);
    card({ tile: 'burst', x: inX, y: inY, z: inZ, size: 4, grow: 1.5, life: 0.5, face: 'camera', color: '#ffffff', hot: 1 });
    each((v) => chip(v, 0.12));
    sound('hit_heavy', fx, fz, 150, 1);
    sound('thunder', fx, fz, 150, 1);
  }
  // 12.67: blue cracks run through it, up from where it was struck; 14.0 it bursts in blue.
  if (t > G16 && t < G17) beats(G16, G17, 48, (i) => {
    const a = rnd(i, 17) * TAU;
    const b = a + (rnd(i, 18) - 0.5) * 1.5;
    const e1 = lerp(-1.5, 1.1, i / 48) - rnd(i, 19) * 0.5;
    const e2 = e1 + 0.2 + rnd(i, 20) * 0.6;
    const R2 = MR * 1.02;
    bolt(fx + Math.cos(a) * Math.cos(e1) * R2, mY + Math.sin(e1) * R2, fz + Math.sin(a) * Math.cos(e1) * R2, fx + Math.cos(b) * Math.cos(e2) * R2, mY + Math.sin(e2) * R2, fz + Math.sin(b) * Math.cos(e2) * R2, 0.55, 0.5, BLUE);
  });
  if (on(G16)) sound('cast_lightning', fx, fz, 160, 1);
  if (on(G17)) {
    flash(1);
    shake(2);
    wham(1.8, BLUE);
    boom(fx, mY - MR * 0.3, fz, 34, BLUE, '#101830');
    card({ tile: 'burst', x: fx, y: mY, z: fz, size: 50, grow: 1.8, life: 0.9, face: 'camera', color: '#ffffff', hot: 1 });
    each((v) => chip(v, 0.15));
    sound('explosion', fx, fz, 170, 1);
    sound('thunder', fx, fz, 170, 1);
  }
  // The blast comes down on the land: a dome of blue light swells across the field, rings race out, the ground opens.
  const GD = G17 + 0.35;
  if (t > GD && t < G21 + 0.6) {
    const k = easeOut(seg(GD, GD + 1.6));
    const a = 1 - seg(G20, G21 + 0.6);
    prop(11, 'dome', fx, gF, fz, 8 + 46 * k, 0.85 * a, BLUE);
    if (Math.floor(t * 10) !== Math.floor((t - st.dt) * 10)) fires(fx, fz, 8 + 46 * k, 16, Math.floor(t * 10), 3, 0.6, '#9fd8ff');
    light(fx, gF + 8, fz, 12 * a, 90, 0.08, BLUE);
    shake(0.25 + 0.5 * (1 - k));
  }
  if (on(GD)) {
    shock(fx, fz, 120, 1.6, 0, BLUE);
    shock(fx, fz, 80, 1.2, 0.15, '#ffffff', 'ring');
    crater(fx, fz, 10);
    floor('ragged', fx, fz, 34, c.dur - GD, { color: BLUE, hot: 1, grow: 1.2 });
    sound('explosion', fx, fz, 170, 1);
  }
  // Great pieces of the moon, flung out by the burst, come down all over the field.
  const NC = 8;
  for (let i = 0; i < NC; i++) {
    const t0 = G17;
    const tl = G19 + 0.15 + i * 0.13; // when it lands
    if (t < t0 || t > tl + 0.05) continue;
    const a = (i / NC) * TAU + 0.4;
    const r = 14 + (i % 3) * 7;
    const lx = fx + Math.cos(a) * r;
    const lz = fz + Math.sin(a) * r;
    const gl = ground(lx, lz);
    const T = tl - t0;
    const y0 = mY - MR * 0.3;
    const vy = (gl - y0 + 15 * T * T) / T;
    const tau = Math.min(t, tl) - t0;
    const k = tau / T;
    const x = lerp(fx, lx, k);
    const z = lerp(fz, lz, k);
    const y = y0 + vy * tau - 15 * tau * tau;
    // (Its fire's left along the very way it came: a curve, and no longer than it's been going.)
    const [ux, uy, uz] = [(lx - fx) / T, vy - 30 * tau, (lz - fz) / T];
    const long = Math.min(0.55, tau);
    const w = propTo(i, 'rock', x, y, z, x + ux, y + uy, z + uz, 2.2 + (i % 3) * 0.9, 1, '#ff7a3a');
    w.k = Math.max(0.5, Math.hypot(ux, uy, uz) * long);
    w.m = -15 * long * long;
  }
  for (let i = 0; i < NC; i++) {
    const tl = G19 + 0.15 + i * 0.13;
    if (!on(tl)) continue;
    const a = (i / NC) * TAU + 0.4;
    const r = 14 + (i % 3) * 7;
    const lx = fx + Math.cos(a) * r;
    const lz = fz + Math.sin(a) * r;
    boom(lx, ground(lx, lz), lz, 9, '#ff7a3a');
    crater(lx, lz, 3.5);
    shock(lx, lz, 16, 0.6, 0, '#ffb070');
    shake(0.8);
    sound('slam', lx, lz, 140, 1);
  }
  if (t > G17 && t < G19) {
    const k = easeOut(seg(G17, G18 + 0.4));
    prop(10, 'orb', fx, mY, fz, MR * (1 + 1.5 * k), 0.8 * (1 - seg(G18 + 0.4, G19)), BLUE);
    beats(G17, G18, 16, (i) => {
      const a = rnd(i, 21) * TAU;
      const e = (rnd(i, 22) - 0.5) * 2;
      streak(fx, mY, fz, fx + Math.cos(a) * 40, mY + e * 20, fz + Math.sin(a) * 40, 0.6, 0.4, i % 2 ? '#ffffff' : BLUE);
    });
  }
  if (on(G19)) {
    flash(1);
    sound('finisher', fx, fz, 170, 1);
  }
  // 16.33: the foe drops with the stones.
  if (t > G20 && t < c.dur) beats(G20, c.dur, 20, (i) => {
    const x = fx + (rnd(i, 23) - 0.5) * 16;
    const z = fz + (rnd(i, 24) - 0.5) * 16;
    card({ tile: 'debris', x, y: gF + 16, z, size: 0.8 + rnd(i, 25), vy: -14, spin: 4, life: 1.2, color: '#5a5040', body: 1, hot: 0 });
  });
  if (on(G21)) {
    act('Jump_Land', 0.5, true);
    each((v) => {
      finish(v, 0.5);
      fling(v, px, pz, 2, -2, 0);
    });
    if (f0) jolt(fx, gF + 0.6, fz, 1.2, 3);
    sound('slam', fx, fz, 100, 1);
  }
  // The shots.
  if (t < G1) {
    camAt(X(-2.5, 4), g + 1.8, Z(-2.5, 4), X(D * 0.5), g + 1.1, Z(D * 0.5), -6);
  } else if (t < G2 + 0.12) {
    camAt(fx0 - sx * 4 + qx * 3, gF + 1.5, fz0 - cz * 4 + qz * 3, lerp(fx0, fx, 0.5), gF + 1.5, lerp(fz0, fz, 0.5), -6);
  } else if (t < G4) {
    // From low behind the caster's shoulder: all of them, coming up off the ground, and what shuts on them.
    const k = sm(seg(G2, G4));
    camAt(fx - sx * lerp(10.5, 9, k) + qx * lerp(3.4, 4.4, k), gF + lerp(1.5, 2.2, k), fz - cz * lerp(10.5, 9, k) + qz * lerp(3.4, 4.4, k), fx, gF + lerp(1.4, 2.6, k), fz, -4);
  } else if (t < G5) {
    // Beside them on their right, a little behind and above (the stones are all ahead): the bowed head, and the hand
    // they look at.
    camAt(px - qx * 2.3 + sx * 0.9, up(1.1), pz - qz * 2.3 + cz * 0.9, lerp(px, hand.x, 0.6), up(0.66), lerp(pz, hand.z, 0.6), -12);
  } else if (t < G6) {
    camAt(fx - sx * 6 + qx * 4, gF + 3, fz - cz * 6 + qz * 4, fx, gF + 18, fz, 0, 0.1);
  } else if (t < G8) {
    camAt(fx - sx * 28, gF + 6, fz - cz * 28, fx, mY, fz, 2);
  } else if (t < G9) {
    camAt(fx - sx * 30 + qx * 20, mY + 40, fz - cz * 30 + qz * 20, fx, mY - 10, fz, 0);
  } else if (t < G10) {
    camAt(px + sx * 2.6 - qx * 1.4, up(0.75), pz + cz * 2.6 - qz * 1.4, lerp(px, hand.x, 0.35), up(0.78), lerp(pz, hand.z, 0.35), -8);
  } else if (t < G12 + 0.1) {
    // Charging, the lightning crackling over the ground round them, through the crouch and off the ground.
    const k = sm(seg(G10, G12));
    camAt(px - sx * lerp(3, 4, k) - qx * 3.6, up(0.6), pz - cz * lerp(3, 4, k) - qz * 3.6, px, up(0.5), pz, -4);
  } else if (t < G13) {
    // From the ground they left, looking up after them, at the moon they're going to.
    const ex = px - sx * 5 - qx * 3.4;
    const ez = pz - cz * 5 - qz * 3.4;
    camAt(ex, ground(ex, ez) + 0.5, ez, lerp(px, fx, 0.3), up(0.6) + 1.5 * seg(G12, G13), lerp(pz, fz, 0.3), 14, 0.04);
  } else if (t < G14) {
    // Alongside, a little above, looking down past them: the hand drawn back, and the land a long way under.
    const k = seg(G13, G14);
    camAt(px + sx * 1.9 - qx * lerp(2.3, 1.9, k), up(1.35), pz + cz * 1.9 - qz * lerp(2.3, 1.9, k), px, up(0.55), pz, 12, -0.12);
  } else if (t < G15 - 0.1) {
    // From far off: the whole of it, burning, high over the field, and a thread of light going up to meet it.
    camAt(fx - qx * 52, gF + 12, fz - qz * 52, fx, gF + 26, fz, 4);
  } else if (t < G16 + 0.1) {
    // Up under it, level with them: the hand in the rock, the sky all round, the field far below.
    const k = seg(G15 - 0.1, G16);
    camAt(px - qx * lerp(5.2, 4.4, k) - sx * lerp(3.4, 2.8, k), up(0.75), pz - qz * lerp(5.2, 4.4, k) - cz * lerp(3.4, 2.8, k), px, up(0.8), pz, 10, 0.06);
  } else if (t < G18) {
    camAt(fx - sx * 60, mY + 4, fz - cz * 60, fx, mY, fz, -4);
  } else if (t < G19) {
    camAt(fx - sx * 20, mY + 120, fz - cz * 20, fx, gF, fz, -10);
  } else if (t < G21) {
    // Wide on the field: the pieces of the moon coming down all over it, the dome of light behind.
    const k = sm(seg(G19, G21));
    camAt(fx - sx * lerp(70, 60, k) + qx * 22, gF + 16, fz - cz * lerp(70, 60, k) + qz * 22, fx, gF + 6, fz, 0);
  } else {
    camAt(px - sx * 4 + qx * 3, ground(px, pz) + 1.8, pz - cz * 4 + qz * 3, lerp(px, fx, 0.5), gF + 0.8, lerp(pz, fz, 0.5), -4);
  }
}
defineMove('gravemoon', 'Gravemoon', gravemoon, 18.7, 22, 12);
setBlast('gravemoon', 45);

// ---------------------------------------------------------------------------------------------------------------------
// Skyfang Drake (storm).

const SKY_BLUE = '#4fc8ff';
const SKY_CORE = '#eafaff';
const STORMY = '#08081c';

/** A hand up for it; the bolt in it; and down on a knee, that palm to the ground. */
const SKY_ASK: Beat[1] = { drop: 0.05, lean: -0.15, r: [-0.45, -0.75, 0.05], l: [0.5, 0.86, 0.05], rf: [-0.38, 0, -0.1], lf: [0.38, 0, 0.12], nod: -0.45 };
const SKY_TOOK: Beat[1] = { drop: 0.26, lean: -0.22, twist: 0.15, r: [-0.75, -0.45, 0.15], l: [0.55, 0.83, -0.08], rf: [-0.52, 0, -0.25], lf: [0.48, 0, 0.25], nod: -0.15 };
const SKY_DOWN: Beat[1] = { drop: 0.74, lean: 0.82, twist: -0.15, r: [-0.65, -0.1, -0.5], l: [0.06, -0.85, 0.5], lp: 1, rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.35], nod: -0.6 };

const arcs = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: SKY_BLUE, drag: 4 });

/** Those it left standing. */
let left: Unit[] = [];
/**
 * Skyfang Drake (18 s). The caster holds up a hand and a bolt comes down out of a clear sky into it; they drive it into
 * the ground, and it runs along it to each of the foes, and goes off under them. They're thrown up; arcs out of the ground
 * have hold of them before they're down, and haul them the rest of the way; and chains of lightning shoot up round each
 * of them and bind them there, straining, the caster's palm still on the ground. The caster's hand, close;
 * their arm goes up and lightning comes down out of a ball of storm gathered overhead into it. The lightning takes a shape: a drake's head, close. Two drakes
 * of it wind round the ball. The caster's face, close. The arm comes down, lightning running along it; the drakes
 * dive (one, then the other). Whiteout, a burst on the foe, a dome of lightning on the horizon with the caster small
 * against it. Then what's left of it runs along the ground into whoever's still standing and has hold of them, locked up
 * and shaking, for a few seconds after you're back in the fight (shocked.ts).
 */
function stormdrake() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  c.color = SKY_BLUE;
  c.core = SKY_CORE;
  const S0 = 0.45; // the bolt, into the hand held up for it
  const S1 = 0.95; // driven into the ground
  const S2 = 1.67; // it has run to them, and goes off under them
  const S3 = 2.33; // the chains lock them
  const S5 = 3.33; // the ball gathers (out of sight, overhead)
  const S6 = 5.33; // the hand
  const S7 = 6.0; // the arm up: lightning into it
  const S8 = 7.67; // the drake's head
  const S9 = 9.0; // two drakes round the ball
  const S11 = 13.0; // the arm comes down
  const S12 = 13.67; // they dive
  const S13 = 14.93; // whiteout
  const S14 = 15.27; // the burst
  const S15 = 15.6; // the dome on the horizon
  const S16 = 16.93; // what's left of the storm runs along the ground, into whoever's still standing
  const S17 = 17.93; // and has hold of them
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const D = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const FAR = Math.max(0, 8.6 - D); // (thrown clear of the caster, if they were close)
  const rX = fx0 + sx * FAR; // where they come down, and are chained
  const rZ = fz0 + cz * FAR;
  const gR = ground(rX, rZ);
  const HANG = 0; // (they're bound where they come down: chains from the ground can only hold them to it)
  const BALL = 12;
  const bX = rX + sx * 4; // the ball, over and beyond them
  const bZ = rZ + cz * 4;
  const bY = gR + 38; // (high: the drakes have a long way to come down)
  dark(t < S3 ? 0.45 * seg(0, S1) : t < S15 ? 0.45 + 0.27 * seg(S3, S6) : 0.6 * (1 - seg(S17, c.dur)), STORMY);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  // (The blow throws them, and they come down while the dome stands over it.)
  slow(t < S13 ? 0.04 : t < S16 ? 0.5 : 0.3);
  // The caster: where they were all along, down on one knee with a palm to the ground till it's time to call the drakes.
  stand(X(0), Z(0), c.yaw);
  if (t < S6) pose(flow(t, [[0, SKY_ASK], [S0 - 0.05, SKY_ASK], [S0 + 0.04, SKY_TOOK], [S1 - 0.2, SKY_TOOK], [S1 - 0.02, SKY_DOWN], [S5, SKY_DOWN], [S6, { ...SKY_DOWN, drop: 0.62, nod: -0.7 }]]));
  const px = st.p.x;
  const pz = st.p.z;
  // The foes: thrown back off their feet, then bound to the ground where they land (straining at the chains) until
  // the dive.
  const thrown = easeOut(seg(S2, S3));
  const caught = seg(S2 + 0.38, S3); // (up, and then hauled down out of it)
  const fx = lerp(fx0, rX, thrown);
  const fz = lerp(fz0, rZ, thrown);
  const arc = 3.6 * easeOut(seg(S2, S2 + 0.38)) * (1 - easeIn(caught));
  const strain = (i: number) => (t > S3 ? 0.06 * Math.max(0, Math.sin(t * 7 + i * 1.7)) : 0);
  const fy = lerp(ground(fx0, fz0), gR + HANG, thrown) + arc + strain(0);
  const m0 = V(0);
  // Where each one hangs (kept for the chains).
  const hung: { x: number; y: number; z: number }[] = [];
  if (t > S2 && t < S7) showAll();
  if (t < S1 + 0.08) aside();
  each((v, i) => {
    if (t >= S13) return;
    // (One too great to be thrown stays, and is bound, where it stands.)
    if (v.big) hung[i] = { x: v.u.x, y: v.u.y, z: v.u.z };
    if (v.big) return;
    const spin = t > S2 && t < S3 ? 3 : 0;
    if (i === 0 || !m0) {
      hung[i] = { x: fx, y: fy, z: fz };
      return hold(v, fx, fy, fz, false, spin);
    }
    let ox = v.hx - m0.hx;
    let oz = v.hz - m0.hz;
    const d = Math.hypot(ox, oz);
    if (d < 0.6) {
      ox = Math.sin(i * 2.4) * 1.6;
      oz = Math.cos(i * 2.4) * 1.6;
    } else if (d > 2.6) {
      ox *= 2.6 / d;
      oz *= 2.6 / d;
    }
    const x = lerp(v.hx, fx + ox * 1.4, thrown);
    const z = lerp(v.hz, fz + oz * 1.4, thrown);
    const y = lerp(ground(v.hx, v.hz), ground(x, z) + HANG, thrown) + arc + strain(i);
    hung[i] = { x, y, z };
    hold(v, x, y, z, false, spin);
  });
  // 0–0.95: a hand held up; the bolt comes down into it, and it's held there, spitting.
  const palm = gripL();
  const [HX, HY, HZ] = [palm.x, palm.y + 0.12, palm.z];
  const DX = X(0.95, 0.12); // where the palm comes down
  const DZ = Z(0.95, 0.12);
  const fist = t < S1 - 0.2 ? 0 : easeIn(seg(S1 - 0.2, S1));
  if (on(0)) {
    act('Idle', S6, true);
    sound('charge', px, pz, 28, 1);
  }
  if (t < S0) {
    sparks(HX, HY, HZ, 1, 2.5, { life: 0.3, size: 0.16, color: '#ffffff', fadeTo: SKY_BLUE, drag: 3 });
    light(HX, HY, HZ, 2, 5, 0.08, SKY_BLUE);
  }
  if (on(S0)) {
    for (let i = 0; i < 3; i++) bolt(HX + (i - 1) * 5, HY + 34, HZ + (i - 1) * 3, HX, HY, HZ, i === 1 ? 0.2 : 0.07, 0.24, i === 1 ? '#ffffff' : SKY_CORE);
    jolt(HX, HY, HZ, 0.8);
    shock(px, pz, 9, 0.4, 0, SKY_BLUE);
    flash(0.45);
    shake(0.6);
    punch(0.5);
    sound('cast_lightning', px, pz, 58, 1);
    sound('thunder', px, pz, 78, 0.8);
  }
  if (t > S0 && t < S1) {
    const [x, y, z] = [HX, HY, HZ];
    if (tick(24)) {
      const i = Math.floor(t * 24);
      card({ tile: 'crackle', x, y, z, size: 1.1, grow: 1.3, life: 0.12, rot: rnd(i, 20) * TAU, hot: 1, color: SKY_CORE });
      bolt(x, y, z, x + (rnd(i, 21) - 0.5) * 2, y + (rnd(i, 22) - 0.3) * 1.6, z + (rnd(i, 23) - 0.5) * 2, 0.04, 0.1, SKY_CORE);
    }
    light(x, y, z, 5, 9, 0.08, SKY_BLUE);
  }
  // 0.95: into the ground; and along it, forking, to each of them.
  if (on(S1)) {
    wham(0.8, SKY_CORE);
    jolt(DX, ground(DX, DZ) + 0.2, DZ, 0.8, 1);
    shock(DX, DZ, 11, 0.4, 0, SKY_BLUE, 'ring');
    heave(DX, DZ, 1.6, 7, '#4a4450');
    sound('slam', px, pz, 60, 1);
    sound('cast_lightning', px, pz, 58, 1);
  }
  const run = seg(S1, S2);
  if (t > S1 && t < S2 && tick(30)) {
    const n = Math.floor(t * 30);
    const at = (v: CutVictim, i: number, k: number) => {
      const w = Math.sin(k * Math.PI) * 1.5;
      const e = (rnd(Math.floor(k * 14), 30 + i) - 0.5) * 2 * w;
      const x = lerp(DX, v.hx, k) + qx * e;
      const z = lerp(DZ, v.hz, k) + qz * e;
      return { x, y: ground(x, z) + 0.12, z };
    };
    c.victims.slice(0, 7).forEach((v, i) => {
      // (The last stretch of it bright, and what's behind still alive.)
      for (let j = 0; j < 3; j++) {
        const a = at(v, i, Math.max(0, run - 0.07 * (j + 1)));
        const b = at(v, i, Math.max(0, run - 0.07 * j));
        bolt(a.x, a.y, a.z, b.x, b.y, b.z, i ? 0.045 : 0.075, 0.2, j ? SKY_CORE : '#ffffff');
      }
      const h = at(v, i, run);
      if (i < 3) floor('crackle', h.x, h.z, 1.6, 0.5, { color: SKY_BLUE, rot: rnd(n, i) * TAU, hot: 1 });
      if ((n + i) % 3 === 0) sparks(h.x, h.y, h.z, 5, 5, { life: 0.35, size: 0.2, color: '#ffffff', fadeTo: SKY_BLUE, gravity: 9, drag: 1 });
    });
    const h = c.victims[0] ? at(c.victims[0], 0, run) : { x: DX, y: g, z: DZ };
    light(h.x, h.y + 0.8, h.z, 6, 12, 0.1, SKY_BLUE);
  }
  // 1.67: it goes off under them.
  if (on(S2)) {
    wham(1, SKY_CORE);
    c.victims.forEach((v, i) => {
      const y = ground(v.hx, v.hz);
      if (i < 7) bolt(v.hx + (rnd(i, 24) - 0.5) * 2, y, v.hz + (rnd(i, 25) - 0.5) * 2, v.hx, y + 7, v.hz, 0.1, 0.24, SKY_CORE);
      if (i < 4) hitFx(v.hx, y + 0.8, v.hz, 1.8, SKY_BLUE);
      actOn(v, 'Hit_B', 0.7, true);
    });
    heave(fx0, fz0, 2.6, 9, '#4a4450');
    shock(fx0, fz0, 16, 0.5, 0, SKY_CORE);
    each((v) => chip(v, 0.12));
    sound('explosion', fx0, fz0, 60, 0.7);
    sound('hit_heavy', fx0, fz0, 28, 1);
  }
  // And has hold of them before they're down.
  if (t > S2 + 0.24 && t < S3 && tick(20)) {
    const n = Math.floor(t * 20);
    for (let i = 0; i < Math.min(hung.length, 8); i++) {
      const h = hung[i];
      if (!h || c.victims[i]?.big) continue;
      for (let j = 0; j < 2; j++) {
        const a = i * 0.7 + j * 2.4 + n;
        const x = h.x + Math.cos(a) * 1.7;
        const z = h.z + Math.sin(a) * 1.7;
        bolt(x, ground(x, z) + 0.05, z, h.x, h.y + 0.9, h.z, 0.045, 0.09, SKY_CORE);
      }
    }
    light(fx, fy + 1, fz, 4, 10, 0.08, SKY_BLUE);
  }
  // 2.33: chains of lightning shoot up out of the ground round each of them and bind them to it, crackling, till the
  // drakes come down; then they break.
  const SLOTS = [2, 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15]; // (the props free until the dive)
  if (t > S3 - 0.12 && t < S13) {
    const vs = c.victims;
    for (let i = 0; i < hung.length; i++) {
      const h = hung[i];
      if (!h || !vs[i]) continue;
      const out = easeOut(seg(S3 - 0.12 + i * 0.03, S3 + 0.14 + i * 0.03));
      const size = vs[i].u.def.scale;
      if (i < SLOTS.length && out > 0) {
        const pr = prop(SLOTS[i], 'shackles', h.x, h.y, h.z, size, 1, SKY_BLUE);
        pr.h = out;
        pr.nx = 0.5 + i * 0.7;
      }
      // (Lightning runs up one of them, now and then.)
      if (Math.floor(t * 20 + i * 3) % 5 === 0) {
        const a = 0.5 + i * 0.7 + (Math.floor(t * 4 + i) % 4) * (TAU / 4);
        const ax = h.x + Math.cos(a) * 1.9 * size;
        const az = h.z + Math.sin(a) * 1.9 * size;
        bolt(ax, ground(ax, az) + 0.05, az, h.x + Math.cos(a) * 0.6 * size, h.y + size, h.z + Math.sin(a) * 0.6 * size, 0.025, 0.06, SKY_CORE);
      }
    }
    light(rX, gR + HANG, rZ, 3, 12, 0.08, SKY_BLUE);
  }
  if (on(S3)) {
    shake(0.8);
    punch(0.4);
    shock(rX, rZ, 14, 0.45, 0, SKY_BLUE);
    heave(rX, rZ, 2, 7, '#4a4450');
    sound('slam', rX, rZ, 60, 0.9);
    for (const h of hung) if (h) arcs(h.x, h.y + 0.9, h.z, 8, 6);
    sound('cast_lightning', rX, rZ, 28, 1);
  }
  // 3.33: the ball of storm gathers over the crag; lightning plays in it the rest of the way.
  if (t > S5 && t < S13) {
    const k = easeOut(seg(S5, S6));
    // (A dark thunderhead with only a faint light inside it: the lightning playing in it is what lights it.)
    prop(0, 'cloud', bX, bY, bZ, BALL * 2 * (0.4 + 0.6 * k), 0.95, STORMY).h = 0.15 + 0.35 * seg(S7, S8);
    prop(1, 'orb', bX, bY, bZ, BALL * 0.55 * k, 0.12 + 0.13 * seg(S7, S9), SKY_BLUE);
    if (t < S6) beats(S5, S6, 60, (i) => {
      const a = rnd(i, 1) * TAU;
      const e = (rnd(i, 2) - 0.3) * 2;
      const r = BALL * 2.2;
      card({ tile: 'puff', x: bX + Math.cos(a) * r, y: bY + e * 4, z: bZ + Math.sin(a) * r, size: 3, vx: -Math.cos(a) * 9, vy: -e * 3, life: 0.9, face: 'camera', color: '#2a2c44', smoke: true });
    });
    if (Math.floor(t * 10) % 3 === 0) {
      const i = Math.floor(t * 10);
      const a = rnd(i, 3) * TAU;
      bolt(bX + Math.cos(a) * BALL * 0.9, bY + (rnd(i, 4) - 0.5) * BALL, bZ + Math.sin(a) * BALL * 0.9, bX + Math.cos(a + 1.2) * BALL * 0.8, bY + (rnd(i, 5) - 0.5) * BALL, bZ + Math.sin(a + 1.2) * BALL * 0.8, 0.16, 0.12, SKY_CORE);
    }
    light(bX, bY, bZ, 2 + 3 * seg(S7, S9), 30, 0.08, SKY_BLUE);
  }
  if (on(S5)) sound('thunder', bX, bZ, 78, 0.8);
  // 5.33: the hand; 6.0: the arm up, and lightning comes down out of the ball into it.
  if (on(S6)) act('Spellcast_Raise', 2.4, true);
  const hand = { x: px + sx * 0.2 + qx * 0.35, y: up(1.05), z: pz + cz * 0.2 + qz * 0.35 };
  if (t > S6 && t < S8) {
    if (Math.floor(t * 30) % 3 === 0) arcs(hand.x, hand.y, hand.z, 3, 4);
    light(hand.x, hand.y, hand.z, 2 + 3 * seg(S6, S8), 5, 0.08, SKY_BLUE);
  }
  if (t > S7 && t < S8) beats(S7, S8, 12, (i) => {
    bolt(bX + (rnd(i, 6) - 0.5) * 6, bY - BALL * 0.7, bZ + (rnd(i, 7) - 0.5) * 6, hand.x, hand.y, hand.z, 0.2, 0.18, SKY_CORE);
    card({ tile: 'flare', x: hand.x, y: hand.y, z: hand.z, size: 2.4, life: 0.15, face: 'camera', color: SKY_CORE, hot: 1 });
  });
  if (on(S7)) {
    flash(0.3);
    sound('cast_lightning', px, pz, 58, 1);
  }
  if (on(S7 + 0.7)) sound('thunder', px, pz, 78, 1);
  // 7.67–13.67: the drakes. First one head, close; then two winding round the ball.
  // (Round it outside the cloud, or there'd be no seeing them; one a little above, the other below. Then each leaves the
  // ring, noses over, and comes down round the other, gathering speed, to strike home together: all one way, drakeway.ts.)
  const OUT = 12.6;
  // (How far along it is; what the ring's pace would leave undone by the end, made up by going faster.)
  const drakeAt = (i: number) => OFF[i] + PACE * (t - OUT) + (END[i] - 5 - OFF[i] - PACE * (S13 - OUT)) * seg(OUT, S13) ** 2;
  /** Where along (and aside of) drake `i`'s way, in the world. */
  const onWay = (i: number, far: number) => {
    const p = drakeway(i, far, dw);
    return { x: bX + cz * p.x + sx * p.z, y: bY + p.y, z: bZ - sx * p.x + cz * p.z };
  };
  const drake = (i: number, a: number) => {
    const far = drakeAt(i);
    const h = onWay(i, far);
    const n = onWay(i, far - 9);
    // (Its light's over its shoulders, not in its face.)
    const pr = propTo(5 + i, 'serpent', bX, bY, bZ, n.x, n.y + 5, n.z, THICK, a, SKY_BLUE);
    pr.nx = sx;
    pr.nz = cz;
    pr.h = far;
    pr.m = i;
    if (t > S12 || Math.floor(t * 20) % 3 === i) arcs(h.x, h.y, h.z, 3, 6);
  };
  if (t > S8 && t < S13) {
    drake(0, seg(S8, S8 + 0.3));
    if (t > S9 - 0.2) drake(1, seg(S9 - 0.2, S9 + 0.2));
  }
  if (on(S8)) sound('thunder', bX, bZ, 78, 1);
  if (on(S9)) sound('cast_lightning', bX, bZ, 78, 1);
  // 13.0: the arm comes down, lightning running along it; 13.67: the drakes dive.
  // (The new ones lift it while the drakes are being looked at. A blow made for two hands had the staff in at their hip.)
  if (isTrying() && t > S11 - 0.6 && t < S13) pose(flow(t, [[S11 - 0.6, AHIGH], [S11 + 0.08, AHIGH], [S11 + 0.24, DOWN_ON], [S13, DOWN_ON]]));
  if (on(S11)) {
    act(isTrying() ? 'Idle' : '2H_Melee_Attack_Chop', isTrying() ? 4 : 0.9, true);
    sound('cast_whoosh', px, pz, 28, 1);
  }
  if (t > S11 && t < S12) {
    // (Down out of the ball into the hand that calls them.)
    if (Math.floor(t * 30) % 2 === 0) bolt(bX + (rnd(Math.floor(t * 30), 14) - 0.5) * 6, bY - BALL * 0.7, bZ + (rnd(Math.floor(t * 30), 15) - 0.5) * 6, hand.x, hand.y, hand.z, 0.14, 0.1, SKY_CORE);
    arcs(px + sx * 0.4, up(0.6), pz + cz * 0.4, 2, 4);
  }
  if (on(S12)) sound('dive', fx, fz, 78, 1);
  // 14.33: whiteout; 14.67: the burst on the foe; 15.0: the dome on the horizon.
  if (on(S13)) {
    flash(1);
    shake(1.8);
    // Both drakes strike home at once: the chains break, and the ground under them goes up in one great blast.
    wham(1.6, SKY_CORE);
    boom(fx, gR, fz, 14, SKY_BLUE, '#1a2030');
    shock(fx, fz, 40, 0.7, 0, SKY_CORE);
    shock(fx, fz, 64, 1.1, 0.12, SKY_BLUE, 'ring');
    crater(fx, fz, 6);
    card({ tile: 'burst', x: fx, y: fy + 1, z: fz, size: 22, grow: 2, life: 0.8, face: 'camera', color: SKY_CORE, hot: 1 });
    sparks(fx, fy + 1, fz, 70, 18, { life: 1.4, size: 0.7, color: '#ffffff', fadeTo: SKY_BLUE, gravity: 6, drag: 1 });
    each((v) => {
      finish(v, 0.7);
      fling(v, fx - sx, fz - cz, 8, 10);
    });
    sound('explosion', fx, fz, 88, 1);
    sound('thunder', fx, fz, 88, 1);
  }
  if (t > S14 && t < S15 + 0.1) beats(S14, S15, 8, (i) => {
    const a = (i / 8) * TAU;
    const bx = fx + Math.cos(a) * 14;
    const bz = fz + Math.sin(a) * 14;
    bolt(fx, fy + 1, fz, bx, ground(bx, bz) + 0.1, bz, 0.18, 0.25, SKY_CORE);
    jolt(fx, fy + 1, fz, 2, i);
  });
  // The dome: it swells out of the blast itself, wider than the field, and stands a while.
  if (t > S13 && t < S16) {
    const k = easeOut(seg(S13, S15 + 0.6));
    const a = 1 - 0.85 * seg(S16 - 0.45, S16);
    prop(0, 'dome', fx, gR, fz, 6 + 34 * k, 0.85 * a, SKY_BLUE);
    prop(1, 'orb', fx, gR + 2, fz, 4 + 20 * k, 0.4 * a, SKY_CORE);
    if (Math.floor(t * 10) !== Math.floor((t - st.dt) * 10) && t < S15 + 0.3) fires(fx, fz, 6 + 34 * k, 16, Math.floor(t * 10), 3, 0.6, SKY_CORE);
    shake(0.2 + 0.5 * (1 - k));
    if (Math.floor(t * 20) % 2 === 0) {
      const i = Math.floor(t * 20);
      const b = rnd(i, 9) * TAU;
      bolt(fx, gR + 6, fz, fx + Math.cos(b) * 32 * k, gR + 6 + rnd(i, 10) * 22, fz + Math.sin(b) * 32 * k, 0.2, 0.12, SKY_CORE);
    }
    light(fx, gR + 8, fz, 14 * a, 90, 0.08, SKY_BLUE);
  }
  if (on(S15)) sound('rumble', fx, fz, 88, 1);
  // 16.93: whoever's still standing. (They're on their feet by the time we see them; with nobody left, that's the end of it.)
  const LIVE = S16 + 0.3;
  if (on(0)) left = [];
  if (on(S16 - 0.35)) {
    left = stiffen(fx, fz, 42, SHOCK_TIME, false);
    if (!left.length) c.dur = S16 + 0.8;
  }
  if (on(S16)) {
    sound('cast_lightning', fx, fz, 58, 1);
    act('Idle', 2, true);
  }
  // It runs along the ground out of the crater to each of them, forking, and keeps coming.
  const spread = easeOut(seg(S16, LIVE));
  if (left.length && t > S16 && t < c.dur && tick(24)) {
    const n = Math.floor(t * 24);
    left.slice(0, 9).forEach((u, i) => {
      const from = Math.min(9, 0.8 * Math.hypot(u.x - fx, u.z - fz));
      const a = Math.atan2(fx - u.x, fz - u.z) + (rnd(i, 40) - 0.5) * 0.7;
      const at = (k: number) => {
        const w = Math.sin(k * Math.PI) * 1.1 * (rnd(n, 41 + i + Math.floor(k * 9)) - 0.5) * 2;
        const x = u.x + Math.sin(a) * from * (1 - k) + Math.cos(a) * w;
        const z = u.z + Math.cos(a) * from * (1 - k) - Math.sin(a) * w;
        return { x, y: ground(x, z) + 0.1, z };
      };
      const STEPS = 4;
      for (let j = 0; j < STEPS * spread; j++) {
        // (Once it has them, only now and then does it come again.)
        if (t > LIVE && (n + i * 5 + j) % 9 > 2) continue;
        const [p, q] = [at(j / STEPS), at(Math.min(spread, (j + 1) / STEPS))];
        bolt(p.x, p.y, p.z, q.x, q.y, q.z, i < 3 ? 0.05 : 0.035, 0.12, j % 2 ? SKY_CORE : SKY_BLUE);
      }
      if (i < 4 && (n + i) % 4 === 0) floor('crackle', u.x, u.z, 2.2 * u.def.scale, 0.3, { color: SKY_BLUE, rot: rnd(n, i) * TAU, hot: 1 });
    });
    light(left[0].x, left[0].y + 1.2, left[0].z, 5, 13, 0.09, SKY_BLUE);
  }
  // And up into them.
  if (left.length && on(LIVE)) {
    stiffen(fx, fz, 42, SHOCK_TIME, true);
    left.slice(0, 7).forEach((u, i) => jolt(u.x, u.y + 1.1 * u.def.scale, u.z, 0.7 * u.def.scale, i));
    left.slice(0, 7).forEach((u, i) => bolt(u.x + (rnd(i, 44) - 0.5) * 3, u.y + 14, u.z + (rnd(i, 45) - 0.5) * 3, u.x, u.y + 1.6 * u.def.scale, u.z, 0.12, 0.22, SKY_CORE));
    flash(0.3);
    shake(0.6);
    punch(0.4);
    sound('thunder', left[0].x, left[0].z, 58, 0.9);
    sound('charge', left[0].x, left[0].z, 40, 1);
  }
  // The shots.
  if (t < S1 + 0.08) {
    // Low in front of them, the sky over their hand.
    const k = sm(seg(0, S1));
    camAt(X(lerp(4.4, 3.5, k), -2), up(lerp(0.3, 0.24, k)), Z(lerp(4.4, 3.5, k), -2), X(0.2 + 0.2 * fist, 0.1), up(lerp(0.95, 0.4, fist)), Z(0.2 + 0.2 * fist, 0.1), 8, lerp(-0.08, 0.03, k));
    key(8, '#dff0ff', 12);
  } else if (t < S2 - 0.02) {
    // Along the ground after it.
    const k = run * D;
    const x = X(lerp(-1.6, D - 6, run), lerp(1.9, 2.6, run));
    const z = Z(lerp(-1.6, D - 6, run), lerp(1.9, 2.6, run));
    camAt(x, ground(x, z) + lerp(1.3, 0.9, run), z, X(Math.max(3, k + 1.5)), ground(X(k), Z(k)) + 0.9, Z(Math.max(3, k + 1.5)), 12, 0.05);
  } else if (t < S3) {
    // Up they go; and down.
    const k = sm(seg(S2, S3));
    camAt(rX - sx * lerp(7.4, 9, k) + qx * lerp(4.4, 3, k), gR + lerp(0.8, 2.4, k), rZ - cz * lerp(7.4, 9, k) + qz * lerp(4.4, 3, k), lerp(fx, rX, k), gR + 0.9 + arc * 0.62, lerp(fz, rZ, k), lerp(8, -4, k), lerp(-0.07, 0, k));
  } else if (t < S6) {
    // Low on them, bound to the ground by the chains.
    const k = sm(seg(S3, S6));
    camAt(rX - sx * lerp(9, 11, k) + qx * lerp(3, 5, k), gR + 2.4, rZ - cz * lerp(9, 11, k) + qz * lerp(3, 5, k), rX, gR + HANG + 0.9, rZ, -4);
  } else if (t < S7) {
    // The hand, close.
    camAt(hand.x - sx * 1.2 - qx * 1.1, hand.y - 0.2, hand.z - cz * 1.2 - qz * 1.1, hand.x, hand.y, hand.z, -17);
  } else if (t < S8) {
    // Behind the caster, the arm up, the ball over them.
    camAt(px - sx * 3.2 - qx * 1.5, up(0.4), pz - cz * 3.2 - qz * 1.5, bX, bY - 4, bZ, -2);
  } else if (t < S9) {
    // The drake's head, coming round at the lens, its body behind it.
    const far = drakeAt(0);
    const h = onWay(0, far);
    const on = onWay(0, far + 15);
    const [ox, oz] = [(on.x - bX) / RING, (on.z - bZ) / RING]; // (out from the ball)
    camAt(on.x + ox * 9, on.y + 2, on.z + oz * 9, h.x + ox * 1, h.y, h.z + oz * 1, -12);
  } else if (t < S11) {
    // The two of them round the ball, the camera drifting round with them.
    const a = (seg(S9, S11) - 0.5) * 0.5;
    const ox = sx * Math.cos(a) - qx * Math.sin(a);
    const oz = cz * Math.cos(a) - qz * Math.sin(a);
    camAt(bX - ox * 57 + qx * 6, bY + 9, bZ - oz * 57 + qz * 6, bX, bY, bZ, -4);
  } else if (t < S12) {
    // Low behind the caster, looking up past them: the arm coming down, the ball and both drakes over it.
    camAt(px - sx * 2.6 - qx * 1.3, up(0.3), pz - cz * 2.6 - qz * 1.3, px + sx * 7.4, up(0.3) + 9, pz + cz * 7.4, 16);
  } else if (t < S13) {
    // Wide: both drakes diving from the sky onto the foe, the caster small below.
    const mx = lerp(bX, fx, 0.5);
    const mz = lerp(bZ, fz, 0.5);
    const my = lerp(bY, fy, 0.5);
    const k = sm(seg(S12, S13));
    camAt(mx - sx * lerp(42, 32, k) + qx * 24, my + 2, mz - cz * lerp(42, 32, k) + qz * 24, mx, my - 4 * k, mz, 4);
  } else if (t < S15) {
    // Pulled well back: the size of it.
    const k = sm(seg(S13, S15));
    camAt(fx - sx * lerp(20, 70, k) + qx * lerp(9, 24, k), fy + lerp(4, 14, k), fz - cz * lerp(20, 70, k) + qz * lerp(9, 24, k), fx, fy + lerp(3, 10, k), fz, 4);
  } else if (t < S16) {
    // The dome on the horizon, the caster small against it.
    camAt(px - sx * 44 + qx * 8, g + 7, pz - cz * 44 + qz * 8, fx, gR + 14, fz, 2);
  } else if (t < S17 && left.length) {
    // Low, and close on the nearest of them.
    const u = left[0];
    const k = sm(seg(S16, S17));
    const big = u.def.scale;
    const x = u.x - sx * lerp(6.4, 4.8, k) * big + qx * lerp(3, 1.6, k) * big;
    const z = u.z - cz * lerp(6.4, 4.8, k) * big + qz * lerp(3, 1.6, k) * big;
    camAt(x, Math.max(ground(x, z) + 1, u.y + 1.5 * big), z, u.x, u.y + 1.05 * big, u.z, 2, 0.04);
  } else {
    // Back over the caster's shoulder: all of them, held there.
    const k = sm(seg(left.length ? S17 : S16, c.dur));
    camAt(X(lerp(-4.6, -6, k), 1.3), up(lerp(1.5, 2.3, k)), Z(lerp(-4.6, -6, k), 1.3), X(D + 3), g + 1.4, Z(D + 3), -4);
  }
}
defineMove('stormdrake', 'Skyfang Drake', stormdrake, 18.6, 22, 12);
setBlast('stormdrake', 40);

// ---------------------------------------------------------------------------------------------------------------------
// Abyss Orbs (storm).

const ABYSS = '#6a8cff';
const ABYSS_CORE = '#e6ecff';
const INK = '#06060f';

/**
 * Abyss Orbs, cut to its reference beat for beat (14.5 s). Close on the caster, black orbs ringed in violet turning
 * round them; the orbs go out in a spinning ring and strike white. Far off, a star where they hit. One orb draws out
 * into a staff in the caster's hand. A ridge of black rock rises behind the caster and runs at the foe, spikes
 * shooting out along the ground. The caster's face, an orb beside it. The staff goes up under a dark sky, the orbs
 * round it, and lightning leaves it: a white flash, then close looks at face and hand as the lightning winds round
 * them, a burst of it from the hand. From high above, the lightning closes on one point on the ground; whiteout. The
 * ground from above, cracked and glowing, a blue line through it; then the caster standing in the fires, the orbs
 * back round them.
 */
function abyssorbs() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = ABYSS;
  c.core = ABYSS_CORE;
  const O1 = 0.67; // the orbs go out
  const O2 = 1.33; // they strike: white
  const O3 = 2.0; // the star far off
  const O4 = 2.33; // an orb draws out into a staff
  const O5 = 3.0; // the ridge of rock rises
  const O6 = 4.0; // its spikes run at the foe
  const O7 = 5.0; // the caught foes on the spikes, the caster beyond
  const O8 = 6.0; // the staff goes up
  const O9 = 6.67; // lightning leaves it
  const O10 = 7.33; // white
  const O11 = 7.67; // lightning winds round the caster as they gather it
  const O12 = 9.67; // they throw it up into the sky over the foe
  const O13 = 10.67; // from above: it closes on one point
  const O14 = 11.33; // whiteout
  const O15 = 12.0; // the cracked ground from above
  const O16 = 13.67; // the caster in the fires
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  dark(t < O14 ? (t < O8 ? 0.55 : 0.8) * sm(seg(0, 0.4)) : 0.5 * (1 - seg(O16, c.dur)), INK);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < O15 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // Those caught: lifted on the spikes, held there through the lightning, let go at the whiteout.
  const lift = t < O6 + 0.3 ? 0 : 2.2 * easeOut(seg(O6 + 0.3, O6 + 0.5));
  each((v, i) => {
    if (t >= O14) return;
    if (i === 0) hold(v, v.hx, v.hy + lift, v.hz, false, t > O9 && t < O14 ? 0.4 : 0);
    else beside(v, V(0)!.hx, v.hy + lift * 0.8, V(0)!.hz, 4, false, t > O9 && t < O14 ? 0.4 : 0);
  });
  // The orbs: round the caster, out in a spinning ring to the foe, back round the caster.
  const N = 6;
  const out = t > O1 && t < O3 + 0.6;
  for (let i = 0; i < N; i++) {
    if (t > O9 && t < O16) continue;
    const a0 = (i / N) * TAU + t * (out ? 9 : 1.2);
    let x = px + Math.cos(a0) * 1.4;
    let y = up(0.6) + Math.sin(a0 * 2) * 0.25;
    let z = pz + Math.sin(a0) * 1.4;
    if (out) {
      const k = t < O2 ? easeIn(seg(O1, O2)) : 1 - easeOut(seg(O3, O3 + 0.6));
      const r = 1.2 + 0.6 * k;
      const cx = lerp(px + sx * 1.2, fx, k);
      const cy = lerp(up(0.6), gF + 1.2, k);
      const czz = lerp(pz + cz * 1.2, fz, k);
      x = cx + qx * Math.cos(a0) * r;
      y = cy + Math.sin(a0) * r;
      z = czz + qz * Math.cos(a0) * r;
    }
    if (t > O8 && t < O9) {
      const k = easeOut(seg(O8, O9));
      x = lerp(x, px + sx * 0.3 + Math.cos(a0) * 0.6, k);
      y = lerp(y, up(1.25), k);
      z = lerp(z, pz + cz * 0.3 + Math.sin(a0) * 0.6, k);
    }
    prop(i, 'void', x, y, z, 0.32, 1, ABYSS);
  }
  if (on(0)) {
    act('Spellcasting', O1, true);
    sound('cast_dark', px, pz, 28, 1);
  }
  if (on(O1)) {
    act('Spellcast_Shoot', 0.6, true);
    sound('cast_whoosh', px, pz, 28, 1);
  }
  if (out && t < O2) ribbon(12, lerp(px, fx, easeIn(seg(O1, O2))), up(0.6), lerp(pz, fz, easeIn(seg(O1, O2))), lerp(px, fx, easeIn(seg(O1, O2))) + qx * 1.6, up(0.6), lerp(pz, fz, easeIn(seg(O1, O2))) + qz * 1.6, -5, 0.4, 0.7, ABYSS, sx, 0, cz);
  if (on(O2)) {
    flash(0.9);
    hitFx(fx, gF + 1.2, fz, 2.6, ABYSS_CORE);
    each((v) => chip(v, 0.12));
    sparks(fx, gF + 1.2, fz, 30, 10, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: ABYSS, drag: 3 });
    sound('hit_spell', fx, fz, 38, 1);
  }
  if (on(O3)) card({ tile: 'star', x: fx, y: gF + 2, z: fz, size: 4, grow: 1.5, life: 0.5, face: 'camera', color: '#ffffff', hot: 1 });
  // 2.33: an orb draws out into a staff in the caster's hand.
  const hand = { x: px + sx * 0.35 - qx * 0.4, z: pz + cz * 0.35 - qz * 0.4 };
  const staff = t > O4 ? easeOut(seg(O4, O5)) : 0;
  if (t > O4) {
    const top = up(t > O8 ? 1.55 : 1.15);
    propTo(6, 'beam', hand.x, lerp(top, up(0), staff), hand.z, hand.x, top, hand.z, 0.09, 1, INK);
    prop(7, 'crescent', hand.x, top + 0.25, hand.z, 0.35 * staff, 1, ABYSS);
  }
  if (on(O4)) {
    act('Interact', 0.6, true);
    sound('shimmer', px, pz, 18, 1);
  }
  // 3.0: a ridge of black rock rises behind the caster; 4.0: its spikes run out along the ground at the foe.
  const NS = 6;
  for (let i = 0; i < NS; i++) {
    const d = lerp(1.5, D, i / (NS - 1));
    const s = 3.2 + (i % 2) * 0.9;
    const x = X(d, s);
    const z = Z(d, s);
    const at = i === 0 ? O5 : O6 + (i / NS) * 0.5;
    if (t < at || t > O14 + 0.3) continue;
    propTo(8 + i, 'crag', x, ground(x, z), z, X(d + 3, s - 1), 0, Z(d + 3, s - 1), 2 + (i % 3) * 0.5, 1, '#1a1826').h = (5 + (i % 2) * 2.5) * easeOut(seg(at, at + 0.2)) * (1 - seg(O14, O14 + 0.3));
  }
  if (t > O6 && t < O6 + 0.6) beats(O6, O6 + 0.6, 20, (i) => {
    const d = lerp(0, D, i / 20);
    const s = (rnd(i, 1) - 0.5) * 2.5;
    const x = X(d, s);
    const z = Z(d, s);
    propTo(14 + (i % 2), 'crag', x, ground(x, z), z, X(d + 2, s), 0, Z(d + 2, s), 1.1, 1, '#1a1826').h = 3.2;
    sparks(x, ground(x, z) + 0.4, z, 5, 5, { life: 0.6, size: 0.4, color: '#4a4660', fadeTo: '#1a1826', gravity: 8, drag: 1 });
  });
  if (on(O5)) {
    shake(0.5);
    sound('rumble', px, pz, 38, 1);
  }
  if (on(O6)) {
    act('2H_Melee_Attack_Stab', 0.6, true);
    sound('slam', px, pz, 38, 1);
  }
  if (on(O6 + 0.4)) {
    shake(0.7);
    hitFx(fx, gF + 1.5, fz, 2, ABYSS);
    each((v) => chip(v, 0.12));
    sound('hit_heavy', fx, fz, 38, 1);
  }
  // 6.0: the staff up; 6.67: lightning leaves it for the foe.
  const tip = { x: hand.x, y: up(1.6), z: hand.z };
  if (on(O8)) {
    act('Spellcast_Raise', 1.4, true);
    sound('charge', px, pz, 38, 1);
  }
  if (t > O8 && t < O9 && Math.floor(t * 30) % 3 === 0) arcs(tip.x, tip.y, tip.z, 3, 4);
  if (t > O9 && t < O10 + 0.2) beats(O9, O10 + 0.2, 10, (i) => {
    bolt(tip.x, tip.y, tip.z, fx + (rnd(i, 2) - 0.5) * 2, f0 ? midY(f0) : gF + 1.2, fz + (rnd(i, 3) - 0.5) * 2, 0.28, 0.25, i % 2 ? ABYSS_CORE : '#7fd4ff');
    jolt(fx, gF + 1.6, fz, 1.6, i);
  });
  if (on(O9)) {
    act('Spellcast_Shoot', 0.8, true);
    each((v) => chip(v, 0.12));
    sound('cast_lightning', px, pz, 58, 1);
    sound('thunder', fx, fz, 78, 1);
  }
  if (on(O10)) flash(0.8);
  if (on(O11)) act('Spellcasting', O12 - O11, true);
  // 7.67–10.33: the lightning winding round the caster, close; the burst from the hand.
  if (t > O11 && t < O13) {
    if (Math.floor(t * 20) % 2 === 0) {
      const i = Math.floor(t * 20);
      const a = rnd(i, 4) * TAU;
      bolt(px + Math.cos(a) * 1.2, up(0.2 + rnd(i, 5) * 1.2), pz + Math.sin(a) * 1.2, px + Math.cos(a + 2) * 0.9, up(0.3 + rnd(i, 6)), pz + Math.sin(a + 2) * 0.9, 0.05, 0.12, '#7fd4ff');
    }
    light(px + sx * 0.6, up(0.9), pz + cz * 0.6, 1.5, 3, 0.08, '#7fd4ff');
  }
  const palm = { x: px + sx * 0.55 + qx * 0.35, y: up(0.75), z: pz + cz * 0.55 + qz * 0.35 };
  if (on(O12)) {
    act('Spellcast_Shoot', 0.8, true);
    sound('cast_lightning', px, pz, 58, 1);
  }
  // 9.67: it leaves the hand in one thick bolt, arcing up to a point high over the foe, where it gathers.
  const skyY = gF + 16;
  if (t > O12 && t < O13 + 0.2) {
    const k = easeOut(seg(O12, O12 + 0.3));
    const i = Math.floor(t * 30);
    bolt(palm.x, palm.y, palm.z, lerp(palm.x, fx, k), lerp(palm.y, skyY, k), lerp(palm.z, fz, k), 0.3, 0.08, i % 2 ? '#ffffff' : '#7fd4ff');
    card({ tile: 'flare', x: palm.x, y: palm.y, z: palm.z, size: 1.6, life: 0.1, face: 'camera', color: '#7fd4ff', hot: 1 });
    card({ tile: 'flare', x: fx, y: skyY, z: fz, size: 4 + 6 * seg(O12, O13), life: 0.1, face: 'camera', color: '#7fd4ff', hot: 1 });
    light(fx, skyY, fz, 4, 30, 0.08, '#7fd4ff');
  }
  // 10.67: from above, the lightning closes on one point.
  if (t > O13 && t < O14) {
    const k = seg(O13, O14);
    beats(O13, O14, 16, (i) => {
      const a = (i / 16) * TAU * 3;
      const r = 16 * (1 - k * 0.6);
      bolt(fx + Math.cos(a) * r, gF + 0.5, fz + Math.sin(a) * r, fx, gF + 0.3, fz, 0.24, 0.2, i % 2 ? '#ffffff' : '#7fd4ff');
    });
    floor('ripples', fx, fz, 6, 0.3, { grow: 0.3, color: '#7fd4ff', hot: 0.8 });
    light(fx, gF + 1, fz, 6, 14, 0.08, '#7fd4ff');
  }
  if (on(O14)) {
    flash(1);
    shake(1.5);
    crater(fx, fz, 4.5);
    each((v) => {
      finish(v, 0.6);
      fling(v, fx, fz, 8, 7, 0.1);
    });
    sound('explosion', fx, fz, 88, 1);
    sound('finisher', fx, fz, 88, 1);
  }
  // 12.0: the ground from above, cracked and glowing, a blue line through it.
  if (t > O15) {
    if (on(O15)) for (let i = 0; i < 14; i++) {
      const a = rnd(i, 8) * TAU;
      const r = 2 + rnd(i, 9) * 9;
      floor('ragged', fx + Math.cos(a) * r, fz + Math.sin(a) * r, 1.5 + rnd(i, 10) * 2, c.dur - O15, { color: '#ff5a1a', hot: 0.8 });
    }
    if (t < O16) streak(X(D - 10, 0.5), gF + 0.3, Z(D - 10, 0.5), X(D + 10, 0.5), gF + 0.3, Z(D + 10, 0.5), 0.35, 0.1, '#7fd4ff');
    if (Math.floor(t * 10) % 2 === 0) {
      const i = Math.floor(t * 10);
      const a = rnd(i, 11) * TAU;
      const r = 2 + rnd(i, 12) * 8;
      fires(fx + Math.cos(a) * r, fz + Math.sin(a) * r, 0.5, 1, i, 1.2, 0.8, '#ff6a2a');
      sparks(fx + Math.cos(a) * r, gF + 0.3, fz + Math.sin(a) * r, 2, 2, { life: 1.2, size: 0.2, color: '#ffb070', fadeTo: '#ff3a10', gravity: -2, drag: 1 });
    }
  }
  if (on(O16)) act('Idle', 1, true);
  // The shots.
  if (t < O1) {
    camAt(px + sx * 3.4 + qx * 1.4, up(1), pz + cz * 3.4 + qz * 1.4, px, up(0.7), pz, -8);
  } else if (t < O2) {
    camAt(px - sx * 3 + qx * 2.2, up(0.7), pz - cz * 3 + qz * 2.2, lerp(px, fx, 0.4), up(0.5), lerp(pz, fz, 0.4), -10);
  } else if (t < O3) {
    camAt(fx - sx * 4 + qx * 2, gF + 1.6, fz - cz * 4 + qz * 2, fx, gF + 1.2, fz, -7);
  } else if (t < O4) {
    camAt(X(-6, 4), g + 9, Z(-6, 4), fx, gF + 1, fz, -12);
  } else if (t < O5) {
    // The staff drawn out, low and close.
    camAt(hand.x + sx * 2.6 - qx * 1.4, up(0.25), hand.z + cz * 2.6 - qz * 1.4, hand.x, up(0.7), hand.z, -14);
  } else if (t < O6) {
    camAt(X(1.5, -6), g + 1.4, Z(1.5, -6), X(1.5, 3), g + 2.4, Z(1.5, 3), -7);
  } else if (t < O7) {
    // Down the line of the spikes, from low.
    camAt(X(-5, -2), g + 2.4, Z(-5, -2), X(D), g + 1.4, Z(D), -7);
  } else if (t < O8) {
    // Past the foes held up on the spikes, back to the caster with the staff.
    camAt(fx + sx * 3 - qx * 4, gF + 2.2, fz + cz * 3 - qz * 4, lerp(fx, px, 0.5), gF + 1.8, lerp(fz, pz, 0.5), -4);
  } else if (t < O10) {
    camAt(X(2, -7), g + 0.9, Z(2, -7), X(D * 0.45, 0), g + 2.4, Z(D * 0.45, 0), -4);
  } else if (t < O11) {
    camAt(px - sx * 2.5 + qx * 2, up(1), pz - cz * 2.5 + qz * 2, fx, gF + 1.4, fz, -7);
  } else if (t < O12) {
    // Full figure, circling slowly: the lightning winding round them as they gather it.
    const a = -0.6 - seg(O11, O12) * 1.2;
    camAt(px + (sx * Math.cos(a) + qx * Math.sin(a)) * 5, up(1.1), pz + (cz * Math.cos(a) + qz * Math.sin(a)) * 5, px, up(0.7), pz, -6);
  } else if (t < O13) {
    // Behind them, low: the bolt going up and over to the point above the foe.
    camAt(px - sx * 4.5 - qx * 2.5, up(0.4), pz - cz * 4.5 - qz * 2.5, lerp(px, fx, 0.45), lerp(up(1), skyY, 0.3), lerp(pz, fz, 0.45), 6);
  } else if (t < O16) {
    // From high above.
    camAt(fx - sx * 1.5, gF + 26, fz - cz * 1.5, fx, gF, fz, -7);
  } else {
    camAt(px + sx * 6 + qx * 1.5, up(1.2), pz + cz * 6 + qz * 1.5, px, up(0.6), pz, -12);
  }
}
defineMove('abyssorbs', 'Abyss Orbs', abyssorbs, 14.5, 20, 12);
setBlast('abyssorbs', 24);
