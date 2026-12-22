/* The great spells, second telling: Tidewyrm and Black Pyre as long scenes of their own making, with the caster in
   them from first to last (see spellcuts.ts for how a spell cut reads). Nothing here follows anyone else's scene: the
   beats, the creatures and the shots are this game's. */
import { act, apart, beside, beats, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, lerp, on, prop, propTo, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, X, Z } from './cutaway';
import { defineMove, gy, shock } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Tidewyrm (frost, in water's blue).

const WATER = '#2fa8ff';
const FOAM = '#e8fbff';
const DEEP = '#03101e';

/** Water thrown up off a point. */
const spray = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 0.9, size: 0.3, color: FOAM, fadeTo: WATER, gravity: 15, drag: 0.5 });
/** A wall of water standing up for a moment. */
const wall = (x: number, z: number, size: number, tall: number, life: number, i: number) => card({ tile: 'column', x, y: ground(x, z), z, size, tall, grow: 1.3, life, delay: (i % 5) * 0.03, face: 'stand', color: i % 2 ? FOAM : WATER, hot: 0.8 });

/**
 * Tidewyrm, cut to its reference beat for beat but for the leap (14.5 s). Water rises round the caster; their hands make the sign; they
 * slam them down and water bursts out of the ground and runs at the foe as a breaking wave, white. Up into a dark
 * sky the foe goes, borne up and held there in a waterspout; from above, the whole field turns into a whirlpool. Lances of water cross
 * through them. The caster's hands, close, two signs. A wyrm of water breaks out of the whirlpool, rears over them,
 * winds slowly round them, and ducks back under; then the whole of it leaps out of the water, high over the field, hangs
 * at the top of its arc and comes down on them, jaws first, driving them into the ground in a blue blast of spray, the
 * rest of it pouring in after. A geyser stands over the place, the caster in front of it; it falls, and the foe is down.
 */
function tidewyrm() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = WATER;
  c.core = FOAM;
  const W1 = 1.3; // the sign
  const W2 = 1.67; // hands down: water out of the ground
  const W3 = 2.33; // the breaking wave
  const W4 = 3.0; // white; up they go
  const W5 = 4.0; // the whirlpool from above
  const W6 = 5.33; // lances cross through them
  const W7 = 6.0; // hands, close
  const W8 = 7.0; // the wyrm breaks out of the whirlpool
  const W9 = 7.7; // it rears over them
  const W10 = 8.0; // it winds round them, slowly
  const W11 = 10.0; // it ducks back under
  const WL = 10.5; // out it leaps
  const WA = 11.7; // the top of its arc
  const W13 = 12.55; // down: the blast of spray
  const W14 = 13.55; // the geyser stands
  const W15 = 14.15; // it's over
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  const AH = 13;
  // (The height the wyrm goes over them at: its body had brushed through them as it reared, with them hung up at it.)
  const OVER = gF + 16;
  // The leap: how high, and how far round it the wyrm's head is (half an ellipse: up out of the water, over, and down on
  // them), slowing to the top, and faster and faster down. W12: it reaches them, and takes them with it.
  const LEAP = 36;
  const down = seg(WA, W13);
  const FALL = 0.37;
  const round = (Math.PI / 2) * (t < WA ? 0.5 * seg(WL, WA) + 0.5 * easeOut(seg(WL, WA)) : 1 + FALL * down + (1 - FALL) * down * down);
  const leapY = LEAP * Math.sin(round) - 2;
  const met = 1 - Math.asin((AH + 2) / LEAP) / (Math.PI / 2);
  const W12 = WA + (W13 - WA) * ((Math.sqrt(FALL * FALL + 4 * (1 - FALL) * met) - FALL) / (2 * (1 - FALL)));
  const lifted = t < W4 ? 0 : t < W12 ? AH * easeOut(seg(W4, W4 + 0.8)) : Math.max(0, Math.min(AH, leapY));
  const fy = gF + lifted;
  dark(t < W14 ? 0.3 + 0.35 * seg(W4, W4 + 0.4) : 0.65 * (1 - seg(W14, c.dur)), DEEP);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < W14 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  each((v, i) => {
    if (t >= W13) return;
    // (Held in the spout: drawn in toward its heart and turning with it.)
    const spun = t > W4 ? 3 : 0;
    if (i === 0) hold(v, v.hx, fy, v.hz, t > W4, spun);
    else beside(v, f0!.hx, fy - 0.4, f0!.hz, t > W4 ? 1.4 : 3, t > W4, spun);
  });
  // 0–1.3: water welling up at the caster's feet. (No sheet of it standing round them: it hid their head.)
  if (on(0)) {
    act('Spellcasting', W1, true);
    sound('cast_ice', px, pz, 90, 1);
  }
  if (t < W2 && Math.floor(t * 30) % 2 === 0) {
    spray(px + (rnd(Math.floor(t * 30), 1) - 0.5), ground(px, pz) + 0.2, pz + (rnd(Math.floor(t * 30), 2) - 0.5), 2, 2);
  }
  if (on(W1)) act('Interact', 0.35, true);
  // 1.67: hands down, water bursts out of the ground; 2.33: it runs at the foe as a breaking wave.
  if (on(W2)) {
    act('2H_Melee_Attack_Chop', 0.6, true);
    shake(0.5);
    sound('slam', px, pz, 100, 1);
  }
  if (t > W2 && t < W4 + 0.2) {
    const head = lerp(1, D, easeIn(seg(W2 + 0.2, W4)));
    beats(W2, W4, 40, (i) => {
      const d = head - rnd(i, 3) * 2;
      const s = (rnd(i, 4) - 0.5) * 4;
      wall(X(d, s), Z(d, s), 2 + rnd(i, 5) * 1.5, 1.4 + rnd(i, 6), 0.6, i);
      spray(X(d, s), ground(X(d, s), Z(d, s)) + 1, Z(d, s), 4, 6);
    });
  }
  if (on(W3)) sound('cast_ice', px, pz, 110, 1);
  if (on(W4)) {
    flash(0.8);
    each((v) => chip(v, 0.12));
    sound('explosion', fx, fz, 110, 0.8);
  }
  // A waterspout bears them up off the field and holds them there, spinning in it, till the wyrm takes them (it falls
  // away as the jaws close).
  if (t > W4 && t < W12) {
    const k = easeOut(seg(W4, W4 + 0.5));
    const a = k * (1 - seg(W12 - 0.15, W12));
    const top = Math.max(1, fy + 0.6 - gF);
    prop(4, 'twister', fx, gF, fz, 3.4, 0.85 * a, WATER).h = top;
    prop(5, 'twister', fx, gF, fz, 2.2, 0.7 * a, FOAM).h = top + 0.4;
    if (a > 0.3 && Math.floor(t * 12) % 2 === 0) spray(fx + (rnd(Math.floor(t * 12), 21) - 0.5) * 2, fy + 0.4, fz + (rnd(Math.floor(t * 12), 22) - 0.5) * 2, 3, 3);
  }
  // A geyser under them on the way up.
  if (t > W4 && t < W5) beats(W4, W5, 14, (i) => wall(fx + (rnd(i, 7) - 0.5) * 1.5, fz + (rnd(i, 8) - 0.5) * 1.5, 2.6, 2.4 + rnd(i, 9), 0.8, i));
  // 4.0: the field turns to a whirlpool (and stays until the dive).
  if (t > W5 - 0.3 && t < W14) {
    const k = easeOut(seg(W5 - 0.3, W5 + 0.4));
    prop(0, 'pool', fx, gF + 0.05, fz, lerp(20, 30, sm(seg(W11, WL))) * k, 0.95, WATER).h = 1.5;
    if (Math.floor(t * 10) % 2 === 0) floor('ripples', fx, fz, 10 * k, 0.6, { grow: 0.4, color: FOAM, hot: 0.4 });
  }
  if (on(W5)) sound('rumble', fx, fz, 120, 1);
  // 5.33: lances of water cross through them.
  if (t > W6 && t < W7) beats(W6, W7, 12, (i) => {
    const a = rnd(i, 10) * TAU;
    const e = (rnd(i, 11) - 0.5) * 1.2;
    const ox = fx + Math.cos(a) * 9;
    const oz = fz + Math.sin(a) * 9;
    streak(ox, fy - e * 6, oz, fx - Math.cos(a) * 4, fy + e * 3, fz - Math.sin(a) * 4, 0.05, 0.25, FOAM);
    spray(fx, fy + 0.8, fz, 6, 5);
    each((v) => chip(v, 0.015));
  });
  if (on(W6)) sound('hit_spell', fx, fz, 110, 1);
  // 6.0: two signs, close.
  if (on(W7)) act('Interact', 0.4, true);
  if (on(W7 + 0.4)) act('Spellcast_Raise', 0.6, true);
  // 7.0: the wyrm breaks out of the whirlpool beside them, rears over them, and winds round them, slow and huge, its
  // tail still in the water; 10.0 it ducks under; 10.5 it leaps.
  const TA = Math.atan2(cz, sx) - Math.PI / 2 + 0.35; // where round the pool its tail goes down into the water
  const tailX = fx + Math.cos(TA) * 15;
  const tailZ = fz + Math.sin(TA) * 15;
  // (It goes under there, and comes up further out: room for a wide arc.)
  const upX = fx + Math.cos(TA) * 25;
  const upZ = fz + Math.sin(TA) * 25;
  if (t > W8 && t < W13 + 0.8) {
    let tx = tailX;
    let ty = gF - 2;
    let tz = tailZ;
    let hx: number, hy: number, hz: number, arc: number;
    if (t < W10) {
      // (Out of the water and up, over them.)
      const k = easeOut(seg(W8, W9 + 0.2));
      const a = TA - 0.9 * k;
      hx = fx + Math.cos(a) * lerp(13, 5, k);
      hz = fz + Math.sin(a) * lerp(13, 5, k);
      hy = lerp(gF - 1, OVER + 5, k);
      arc = sm(seg(W8 + 0.15, W9 + 0.2));
      // (As much of it under the water as isn't out yet, so it comes up its full size.)
      ty = gF - lerp(34, 14, k);
    } else if (t < WL) {
      // (Round them, about a third of a turn a second; then back over its tail and down under the water.)
      const s = TA - 0.9 - 2.4 * (Math.min(t, W11 + 0.2) - W10);
      const duck = sm(seg(W11, WL - 0.05));
      hx = lerp(fx + Math.cos(s) * 5, tailX, duck);
      hz = lerp(fz + Math.sin(s) * 5, tailZ, duck);
      hy = lerp(OVER + 2 + 1.5 * Math.sin((t - W10) * 2.5), gF - 7, duck * duck);
      arc = 1 - duck;
      ty = gF - 14 - 26 * duck;
    } else {
      // (All of it out and over, and down on them; and the rest of it into the ground after its head.)
      const d = (1 - Math.cos(round)) / 2;
      ty = gF - 2;
      tx = upX;
      tz = upZ;
      hx = lerp(upX, fx, d);
      hz = lerp(upZ, fz, d);
      hy = gF + leapY;
      arc = round;
    }
    const leaping = t >= WL;
    const wyrm = leaping ? propTo(2, 'serpent', tx, ty, tz, fx, ty, fz, 3.8, 1, WATER) : propTo(2, 'serpent', tx, ty, tz, hx, hy, hz, 2.8, 1, WATER);
    wyrm.h = arc;
    wyrm.k = leaping ? -2 : -1;
    if (leaping) {
      wyrm.nx = LEAP;
      wyrm.ny = 75 * Math.max(0, t - W13);
      wyrm.nz = 60;
    }
    wyrm.m = 1; // (a wyrm of water: no horns, frilled, clear)
    const n = Math.floor(t * 30);
    if (n % 2 === 0 && t < W13) sparks(hx, hy, hz, leaping ? 10 : 5, 3, { life: 0.9, size: 0.35, color: FOAM, fadeTo: WATER, gravity: 12, drag: 0.4, spread: 2 });
    // (The water churning where its tail goes in.)
    if (t < WA + 0.4 && n % 3 === 0) {
      spray(tx, gF + 0.3, tz, 6, 7);
      floor('ripples', tx, tz, 6, 0.5, { grow: 0.6, color: FOAM, hot: 0.5 });
    }
  }
  if (on(W8)) {
    shake(0.8);
    for (let i = 0; i < 8; i++) wall(tailX + Math.cos(i * 0.8) * 2.5, tailZ + Math.sin(i * 0.8) * 2.5, 3.6, 3.4, 1, i);
    spray(tailX, gF + 1, tailZ, 40, 12);
    sound('explosion', tailX, tailZ, 110, 0.7);
  }
  if (on(W9)) {
    spray(fx, OVER + 4, fz, 24, 6);
    sound('dive', fx, fz, 120, 0.8);
  }
  if (on(W10)) sound('cast_ice', fx, fz, 120, 1);
  if (on(W11)) sound('dive', tailX, tailZ, 120, 0.7);
  if (on(WL)) {
    shake(1);
    for (let i = 0; i < 12; i++) wall(upX + Math.cos(i * 0.52) * 3.5, upZ + Math.sin(i * 0.52) * 3.5, 4.4, 5, 1.1, i);
    spray(upX, gF + 1, upZ, 60, 18);
    sound('explosion', upX, upZ, 130, 0.9);
    sound('rumble', upX, upZ, 130, 1);
  }
  if (on(WA)) sound('dive', fx, fz, 140, 1);
  if (on(W12)) {
    impact(0.12);
    spray(fx, fy + 0.8, fz, 30, 8);
    each((v) => chip(v, 0.1));
    sound('hit_heavy', fx, fz, 110, 1);
  }
  // 12.55: it hits the ground: a blue blast of spray.
  if (on(W13)) {
    impact(0.2);
    flash(0.5);
    shake(1.8);
    crater(fx, fz, 5);
    shock(fx, fz, 34, 0.9, 0, FOAM);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx, fz, 6, 6, 0.1);
    });
    for (let i = 0; i < 12; i++) wall(fx + Math.cos(i * 0.52) * 4, fz + Math.sin(i * 0.52) * 4, 4.4, 5.5, 1, i);
    for (let i = 0; i < 16; i++) wall(fx + Math.cos(i * 0.39) * 9, fz + Math.sin(i * 0.39) * 9, 4, 2.6, 0.9, i + 3);
    spray(fx, gF + 1, fz, 60, 20);
    sound('explosion', fx, fz, 150, 1);
    sound('finisher', fx, fz, 150, 1);
  }
  if (t > W13 && t < W14) beats(W13, W14, 30, (i) => {
    const a = rnd(i, 12) * TAU;
    spray(fx + Math.cos(a) * 2, gF + 0.5, fz + Math.sin(a) * 2, 8, 10);
  });
  // 10.0: a geyser stands over the place, then falls.
  if (t > W14) {
    const k = 1 - seg(W14 + 0.2, c.dur);
    prop(3, 'pillar', fx, gF, fz, 2.4, 0.8 * k, FOAM).h = 8 * (0.3 + 0.7 * k);
    prop(0, 'pool', fx, gF + 0.05, fz, 6, 0.8 * k, WATER).h = 0.6;
    if (Math.floor(t * 20) % 2 === 0) spray(fx, gF + 6 * k, fz, 4, 4);
  }
  if (on(W15)) act('Idle', 1, true);
  // The shots.
  if (t < W1) {
    camAt(X(-2.5, 6), g + 2, Z(-2.5, 6), X(D * 0.45), g + 1.2, Z(D * 0.45), -6);
  } else if (t < W2) {
    camAt(px + sx * 3 + qx * 2, up(0.8), pz + cz * 3 + qz * 2, px, up(0.6), pz, -10);
  } else if (t < W4) {
    camAt(X(-1.5, 5), g + 1.4, Z(-1.5, 5), X(D * 0.6), g + 1, Z(D * 0.6), -4);
  } else if (t < W5) {
    camAt(fx - sx * 6 + qx * 3, gF + 1.5, fz - cz * 6 + qz * 3, fx, fy + 1, fz, -6);
  } else if (t < W6) {
    camAt(fx - sx * 2, gF + 30, fz - cz * 2, fx, gF, fz, 4);
  } else if (t < W7) {
    camAt(fx - sx * 5 + qx * 2, fy + 1, fz - cz * 5 + qz * 2, fx, fy + 0.6, fz, -6, 0.15);
  } else if (t < W8) {
    const side = t < W7 + 0.4 ? 1 : -1;
    camAt(px + sx * 1.6 + qx * 0.9 * side, up(0.62), pz + cz * 1.6 + qz * 0.9 * side, px + sx * 0.4, up(0.6), pz + cz * 0.4, -18);
  } else if (t < W10) {
    // The wyrm coming up out of the pool: wide, so all of it is seen.
    const k = seg(W8, W10);
    camAt(fx - sx * 19 - qx * 7, gF + lerp(6, 10, k), fz - cz * 19 - qz * 7, fx, lerp(gF + 4, fy, k), fz, 4);
  } else if (t < W11) {
    // Winding round them: a slow turn of the camera, far enough out to hold the whole coil.
    const a = Math.atan2(-cz, -sx) - 0.5 + 0.22 * (t - W10);
    camAt(fx + Math.cos(a) * 17, fy + 1, fz + Math.sin(a) * 17, fx, fy, fz, 2, 0.05);
  } else if (t < W14) {
    // The leap, all of it from one place: across the field from the caster's side and low, looking up after it as it
    // climbs, down with it as it falls, and moving in on the blast.
    const mid = 0.5 * (1 - seg(WA, W13)); // (between where it leaves the water and where it comes down)
    const mX = lerp(fx, upX, mid);
    const mZ = lerp(fz, upZ, mid);
    const near = sm(seg(W13 + 0.1, W14));
    const back = lerp(27, 18, near);
    const see = t < WL ? 0 : Math.max(0, leapY);
    camAt(lerp(mX, fx, 0.5) - sx * back - qx * 6, gF + lerp(7, 5, near), lerp(mZ, fz, 0.5) - cz * back - qz * 6, mX, gF + 5 + 0.62 * see, mZ, 12);
  } else {
    camAt(px - sx * 3 + qx * 2, up(1.3), pz - cz * 3 + qz * 2, fx, gF + 3, fz, -4);
  }
}
defineMove('tidewyrm', 'Tidewyrm', tidewyrm, 14.55, 22, 12);
