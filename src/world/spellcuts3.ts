/* The great spells, second telling: Tidewyrm and Black Pyre as long scenes of their own making, with the caster in
   them from first to last (see spellcuts.ts for how a spell cut reads). Nothing here follows anyone else's scene: the
   beats, the creatures and the shots are this game's. */
import { act, apart,
  beside, beats, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, lerp, light, on, prop, propTo, ribbon, rnd, scorch, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, X, Z } from './cutaway';
import { boom, defineMove, gy, hitFx, shock, wham } from './moves';
import { fires, floor } from './spells';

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

// ---------------------------------------------------------------------------------------------------------------------
// Black Pyre (shadow).

const PYRE = '#a64dff';
const PYRE_CORE = '#f0d8ff';
const SOOT = '#0c0214';

/** A flame that gives no light: black at its heart, a violet edge behind it. */
function blackFlame(x: number, y: number, z: number, size: number, life: number, salt = 0) {
  card({ book: 'fire', loop: 26, phase: rnd(salt, 2) * 32, x, y, z, size: size * 1.35, tall: 1.5, life, face: 'stand', color: PYRE, hot: 0.6, alpha: 0.95, body: 0.3, delay: rnd(salt, 1) * 0.05 });
  card({ tile: 'flame', x, y, z, size, tall: 1.6, life, face: 'stand', color: SOOT, smoke: true, alpha: 0.95, delay: rnd(salt, 1) * 0.05 });
}
/** Embers of it, going up. */
const cinders = (x: number, y: number, z: number, n: number, spread = 1) => sparks(x, y, z, n, 3, { life: 1.2, size: 0.24, color: PYRE_CORE, fadeTo: PYRE, gravity: -2.5, drag: 1, spread });

/**
 * Black Pyre, cut to its reference beat for beat (15.7 s). The caster's aura goes up and a wall of violet fire
 * breaks out round them and runs at the foe; a jet of it takes them in the face (close, white), an impact frame, a
 * black slash, and they go up into a grey sky. A long look up at them, tiny, the specks of black fire rising after
 * them, a glint. A spike of fire climbs to them; two close looks as they tumble. Then the field erupts: pillars of
 * pink fire across it. A low wave of black fire rolls over the ground, streaked violet, and a dark mass gathers. The
 * caster's eyes, close. A lance of fire thrown up; a black cone climbs to the foe and folds into a dome with the light
 * inside it. Whiteout. Violet fire turns round a black blot in the sky; then the wide shot from behind the caster,
 * black pillars standing on the field and dying out, and the foe drops out of the sky.
 */
function blackpyre() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PYRE;
  c.core = PYRE_CORE;
  const B1 = 1.3; // the jet hits
  const B2 = 1.67; // impact frame
  const B3 = 2.0; // the black slash
  const B4 = 2.33; // up they go
  const B5 = 2.67; // the long look up
  const B6 = 4.6; // the spike climbs
  const B7 = 5.0; // close on them, tumbling
  const B8 = 6.0; // the field erupts
  const B9 = 8.0; // the low black wave
  const B10 = 10.3; // the wave spent (the close shot on the caster's eyes that was here is cut)
  const B11 = 10.3; // empty sky
  const B12 = 10.6; // the lance
  const B13 = 11.0; // the cone
  const B14 = 11.33; // the dome
  const B15 = 11.67; // whiteout
  const B16 = 12.0; // the turning fire
  const B17 = 13.3; // the wide shot
  const B18 = 13.75; // driven down into the field with it: the blow
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // the caster's left
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  const AH = 20; // how high they're thrown
  const lifted = t < B4 ? 0 : AH * easeOut(seg(B4, B5 + 0.5));
  const fy = gF + lifted;
  dark(t < B17 ? lerp(0.3, t < B9 ? 0.7 : 0.82, sm(seg(0, B1))) : 0.82 * (1 - seg(B17 + 0.3, c.dur)), t > 9.2 && t < B10 ? '#1c0410' : SOOT);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < B17 ? 0.04 : t < B18 ? 0.3 : 0.5);
  const drop = t < B17 ? 0 : easeIn(seg(B17, B18)); // the blot collapses and drives them down
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // Those caught: the foe thrown up and held high; the rest stand in it until the end.
  each((v, i) => {
    if (t >= B18) return;
    const vy = lerp(fy, gF + 0.3, drop);
    if (i === 0) hold(v, fx, vy + (t > B4 ? 0.4 * Math.sin(t * 3) * (1 - drop) : 0), fz, t > B4 && t < B17, t > B4 ? 3 : 0);
    else beside(v, fx, vy + (t > B4 ? 0.4 * Math.sin(t * 3 + i) * (1 - drop) : 0), fz, t > B4 ? 1.5 : 3, t > B4 && t < B17, t > B4 ? 3 : 0);
  });
  if (on(0)) {
    act('Spellcast_Raise', B1, true);
    sound('cast_dark', px, pz, 28, 1);
  }
  // 0–1.3: the aura, then the wall of fire round the caster, running at the foe.
  if (t < B1 + 0.3) {
    light(px, up(0.6), pz, 3, 6, 0.08, PYRE);
    if (t < 0.35) sparks(px, up(0.5), pz, 3, 3, { life: 0.6, size: 0.3, color: PYRE_CORE, fadeTo: PYRE, gravity: -4, drag: 1, spread: 0.6 });
    beats(0.3, B1 + 0.2, 70, (i) => {
      const run = rnd(i, 1) * Math.min(D, 1.5 + D * seg(0.3, B1));
      const s = (rnd(i, 2) - 0.5) * (3.6 - run * 0.15);
      blackFlame(X(run, s), ground(X(run, s), Z(run, s)), Z(run, s), 2.4 + rnd(i, 3) * 2, 0.8, i);
    });
  }
  if (on(0.3)) {
    shake(0.3);
    sound('cast_fire', px, pz, 28, 1);
  }
  // 1.3: the jet takes them.
  if (on(B1)) {
    act('Spellcast_Shoot', 0.6, true);
    flash(0.5);
    hitFx(fx, gF + 1.2, fz, 2.4, PYRE);
    each((v) => chip(v, 0.12));
    sound('hit_spell', fx, fz, 28, 1);
  }
  if (t > B1 && t < B2) {
    card({ tile: 'flare', x: fx - sx * 0.8, y: gF + 1.2, z: fz - cz * 0.8, size: 5, grow: 1.3, life: 0.15, face: 'camera', color: PYRE_CORE, hot: 1 });
    blackFlame(fx - sx * 1.4, gF + 0.6, fz - cz * 1.4, 2.4, 0.4, Math.floor(t * 30));
  }
  if (on(B2)) impact(0.2);
  // 2.0: the black slash.
  if (t > B3 && t < B4 + 0.2) ribbon(13, fx, gF + 1.3, fz, fx + qx * 2.4, gF + 3.2, fz + qz * 2.4, 3.4 * easeOut(seg(B3, B3 + 0.12)), 0.9, 1 - seg(B4, B4 + 0.2), SOOT, sx, 0.2, cz);
  if (on(B3)) {
    wham(1, PYRE);
    each((v) => chip(v, 0.08));
    sound('slam', fx, fz, 28, 1);
  }
  // 2.33: up into the sky, a violet trail after them.
  if (t > B4 && t < B5 + 0.5) {
    // (Fire shed behind them as they go, each tongue left hanging where it fell off and dying there.)
    const n = Math.floor(t * 30);
    if (n % 2 === 0) blackFlame(fx + (rnd(n, 30) - 0.5) * 0.8, fy - 0.8, fz + (rnd(n, 31) - 0.5) * 0.8, 1.4 + rnd(n, 32) * 0.8, 0.7, n);
    if (n % 3 === 0) cinders(fx, fy - 0.4, fz, 2, 0.8);
  }
  if (on(B4)) {
    sound('cast_wind', fx, fz, 28, 1);
    fires(fx, fz, 2.4, 9, 33, 2.2, 0.9, PYRE);
    floor('ring', fx, fz, 7, 0.5, { color: PYRE, grow: 1.6 });
    cinders(fx, gF + 0.5, fz, 14, 2.5);
  }
  // A column of black fire, streaked violet, bears them up and holds them there turning in it, till the cone climbs to
  // take them; after that the black blot in the sky has them.
  if (t > B4 && t < B13 + 0.3) {
    const a = easeOut(seg(B4, B4 + 0.4)) * (1 - seg(B13, B13 + 0.3));
    const top = Math.max(1, fy + 0.6 - gF);
    prop(4, 'twister', fx, gF, fz, 3.2, 0.9 * a, SOOT).h = top;
    prop(5, 'twister', fx, gF, fz, 2, 0.75 * a, PYRE).h = top + 0.4;
    const n = Math.floor(t * 12);
    if (a > 0.3 && n % 2 === 0) cinders(fx, fy - 0.2, fz, 2, 1.2);
  }
  // The black specks going up after them, and the glint.
  if (t > B5 && t < B8) beats(B5, B8, 90, (i) => {
    const a = rnd(i, 4) * TAU;
    const r = 1 + rnd(i, 5) * 7;
    sparks(fx + Math.cos(a) * r, fy - 6 - rnd(i, 6) * 6, fz + Math.sin(a) * r, 1, 1.5, { life: 2.2, size: 0.45, color: SOOT, fadeTo: PYRE, gravity: -3, drag: 0.4 });
  });
  if (on(3.0)) card({ tile: 'glint', x: fx, y: fy + 1, z: fz, size: 2.6, grow: 1.4, life: 0.3, face: 'camera', color: '#ffffff', hot: 1 });
  // 4.6: a spike of fire climbs to them.
  if (t > B6 && t < B8) {
    const k = easeIn(seg(B6, B7));
    const top = lerp(gF, fy - 0.4, k);
    // (Three tongues of fire winding round each other on the way up, not a rod.)
    if (t < B7 + 0.1)
      for (let i = 0; i < 3; i++) {
        const a = t * 7 + (i * TAU) / 3;
        const w = 1.4 * (1 - 0.6 * k);
        blackFlame(fx + Math.cos(a) * w, top - 1, fz + Math.sin(a) * w, 1.8, 0.45, Math.floor(t * 30) * 3 + i);
      }
  }
  if (on(B7)) {
    hitFx(fx, fy + 0.8, fz, 2, PYRE);
    each((v) => chip(v, 0.08));
    sound('hit_heavy', fx, fz, 28, 1);
  }
  // 6.0: the field erupts, pillar after pillar of pink fire.
  const PIL = 8;
  if (t > B8 && t < B9 + 0.6) {
    // (Where each breaks out the ground blows open: a burst, a scorch, fire boiling on it, embers going up.)
    for (let i = 0; i < PIL; i++) {
      const at = B8 + rnd(i, 7) * 1.1;
      const a = rnd(i, 8) * TAU;
      const r = 2 + rnd(i, 9) * 10;
      const x = fx + Math.cos(a) * r - sx * 3;
      const z = fz + Math.sin(a) * r - cz * 3;
      const y = ground(x, z);
      if (on(at)) {
        boom(x, y, z, 5 + rnd(i, 10) * 3, PYRE, SOOT);
        scorch(x, z, 2.2);
        floor('ragged', x, z, 5, 4, { color: PYRE, hot: 0.7, rot: i });
        cinders(x, y + 0.5, z, 16, 2.5);
        shake(0.35);
      }
      if (t > at && t < at + 1.2 && Math.floor(t * 20) % 2 === i % 2) fires(x, z, 2, 2, i * 7 + Math.floor(t * 20), 2.4, 0.7, PYRE);
    }
  }
  if (on(B8)) {
    act('Spellcasting', 2, true);
    shake(0.7);
    wham(1.2, PYRE);
    sound('explosion', fx, fz, 58, 1);
  }
  if (on(B8 + 0.4)) {
    each((v) => chip(v, 0.15));
    sound('boom', fx, fz, 58, 1);
  }
  // 8.0: the low black wave rolling over the ground, streaked violet; a dark mass gathers where the foe stood.
  if (t > B9 && t < B10) {
    const head = lerp(0, D + 6, seg(B9, B9 + 1.6));
    beats(B9, B10, 70, (i) => {
      const d = head - rnd(i, 13) * 4;
      const s = (rnd(i, 14) - 0.5) * 14;
      blackFlame(X(d, s), ground(X(d, s), Z(d, s)), Z(d, s), 1.6 + rnd(i, 15), 0.6, i);
    });
    // (Embers thrown out ahead of it, skimming low over the ground: no rods.)
    beats(B9, B10, 60, (i) => {
      const s = (rnd(i, 16) - 0.5) * 12;
      const d = head - rnd(i, 17) * 2;
      const v = 9 + rnd(i, 18) * 6;
      card({ tile: 'glint', x: X(d, s), y: ground(X(d, s), Z(d, s)) + 0.3 + rnd(i, 19) * 0.8, z: Z(d, s), size: 0.5 + rnd(i, 20) * 0.4, life: 0.45, vx: sx * v, vy: 1.5, vz: cz * v, face: 'camera', color: i % 2 ? PYRE : PYRE_CORE, hot: 1 });
    });
    if (t > 9.0) prop(11, 'dome', fx, gF, fz, 7 * easeOut(seg(9.0, B10)), 0.95, SOOT);
  }
  if (on(B9)) sound('rumble', fx, fz, 58, 1);
  // 10.3–11.67: the lance thrown up; the cone climbs to the foe; folds into a dome with the light inside.
  if (on(B11)) act('Spellcast_Raise', 0.35, true);
  if (on(B12)) {
    act('Spellcast_Shoot', 0.6, true);
    sound('cast_fire', px, pz, 38, 1);
  }
  if (t > B12 && t < B13 + 0.1) {
    const k = easeIn(seg(B12, B13));
    const hx = px + sx * 0.6;
    const hz = pz + cz * 0.6;
    const bx = lerp(hx, fx, k);
    const by = lerp(up(0.7), fy, k);
    const bz = lerp(hz, fz, k);
    // (A ball of it thrown up, burning, a tail of black fire hanging behind.)
    card({ tile: 'flare', x: bx, y: by, z: bz, size: 3.2, life: 0.08, face: 'camera', color: PYRE_CORE, hot: 1 });
    card({ book: 'fire', loop: 26, x: bx, y: by - 0.6, z: bz, size: 2.6, tall: 1.2, life: 0.1, face: 'stand', color: PYRE, hot: 0.8 });
    blackFlame(bx, by - 0.5, bz, 1.8, 0.5, Math.floor(t * 30));
    light(bx, by, bz, 4, 10, 0.06, PYRE);
  }
  if (t > B13 && t < B15) {
    const k = easeOut(seg(B13, B14));
    const fold = seg(B14, B15);
    propTo(11, 'crag', fx, gF, fz, fx, gF, fz, 9 * (1 - 0.5 * fold), 1, '#14061e').h = (fy - gF + 2) * k * (1 - 0.85 * fold);
    if (t > B14) {
      prop(12, 'dome', fx, gF, fz, 10 * (1 - 0.4 * fold), 1, SOOT);
      if (Math.floor(t * 20) % 2 === 0) cinders(fx, gF + 4, fz, 4, 5);
      light(fx, gF + 4, fz, 8, 20, 0.08, PYRE);
    }
    card({ tile: 'flare', x: fx, y: fy, z: fz, size: 5 + 4 * fold, life: 0.1, face: 'camera', color: PYRE, hot: 0.9 });
  }
  if (on(B13)) {
    shake(0.5);
    sound('portal_open', fx, fz, 58, 1);
  }
  if (on(B15)) {
    impact(0.22);
    flash(1);
    shake(1.2);
    each((v) => chip(v, 0.12));
    sound('explosion', fx, fz, 78, 1);
    sound('finisher', fx, fz, 78, 1);
  }
  // 12.0–13.3: violet fire turning round a black blot in the sky.
  if (t > B16 && t < B17 + 0.4) {
    const a = 1 - seg(B17, B17 + 0.4);
    prop(12, 'void', fx, fy + 1, fz, 3.4, a, SOOT);
    for (let i = 0; i < 3; i++) {
      const s = t * 2.4 + (i * TAU) / 3;
      const r = 5 + i * 1.5;
      ribbon(13 + i, fx, fy + 1 + (i - 1) * 1.2, fz, fx + Math.cos(s) * r, fy + 1 + (i - 1) * 1.2, fz + Math.sin(s) * r, -4, 0.7, a, i === 1 ? PYRE_CORE : PYRE, 0.15 * (i - 1), 1, 0.1);
    }
    const n = Math.floor(t * 20);
    if (n % 2 === 0) card({ book: 'fire', loop: 26, phase: rnd(n, 2) * 32, x: fx + (rnd(n, 18) - 0.5) * 4, y: fy - 1, z: fz + (rnd(n, 19) - 0.5) * 4, size: 3, tall: 1.4, life: 0.5, face: 'stand', color: PYRE, hot: 0.7, alpha: 0.9 });
  }
  // 13.3: black pillars stand on the field and die out; the foe drops out of the sky.
  if (t > B17) {
    const k = 1 - seg(B17 + 0.3, c.dur);
    // (The field burnt black, low violet fire still on it here and there and going out, embers drifting up.)
    if (on(B17)) floor('ragged', fx, fz, 20, c.dur - B17, { color: PYRE, hot: 0.6, alpha: 0.7 });
    const n = Math.floor(t * 12);
    if (n % 2 === 0)
      for (let i = 0; i < 7; i++) {
        const s = (i - 3) * 2.2 + (rnd(i, 20) - 0.5);
        const d = D + (rnd(i, 21) - 0.5) * 3;
        fires(X(d, s), Z(d, s), 1.2, 1, n * 7 + i, (1.2 + rnd(i, 22)) * (0.4 + 0.6 * k), 0.5, PYRE);
      }
    if (n % 2 === 0) cinders(fx, gF + 1, fz, 3, 6);
  }
  // (The ending: the blot in the sky caves in and bursts, and a column of black fire comes down out of it with them
  // inside, into the field, which goes up round them in black pillars. It had been the fire going out and the foes
  // dropping slowly down.)
  if (on(B17)) {
    flash(0.8);
    wham(1.2);
    shake(1);
    // (Light, no smoke: a cloud here hid the column coming down.)
    card({ tile: 'burst', x: fx, y: fy + 1, z: fz, size: 10, grow: 2, life: 0.4, face: 'camera', color: PYRE, hot: 1 });
    card({ tile: 'ring', x: fx, y: fy + 1, z: fz, size: 6, grow: 4, life: 0.5, face: 'camera', color: PYRE_CORE, hot: 1 });
    card({ tile: 'flare', x: fx, y: fy + 1, z: fz, size: 18, life: 0.35, face: 'camera', color: PYRE_CORE, hot: 1 });
    sound('explosion', fx, fz, 78, 1);
    sound('dive', fx, fz, 78, 1);
  }
  if (t > B17 && t < B18 + 0.5) {
    const cy = lerp(fy + 1, gF, drop);
    const a = 1 - seg(B18, B18 + 0.5);
    card({ tile: 'column', x: fx, y: cy, z: fz, size: 4.5, tall: fy + 3 - cy, life: 0.06, face: 'stand', hot: 0.2, color: '#14061e', alpha: 0.9 * a });
    card({ tile: 'column', x: fx, y: cy, z: fz, size: 1.8, tall: fy + 3 - cy, life: 0.06, face: 'stand', hot: 1, color: PYRE_CORE, alpha: a });
    if (t < B18) blackFlame(fx, cy, fz, 3, 0.4, Math.floor(t * 30));
    light(fx, cy, fz, 8, 24, 0.06, PYRE);
  }
  if (on(B18)) {
    impact(0.25);
    flash(1);
    wham(2);
    shake(1.6);
    boom(fx, gF + 2, fz, 24, PYRE);
    shock(fx, fz, 60, 1.4, 0, PYRE_CORE);
    shock(fx, fz, 44, 1.1, 0.15, PYRE, 'ring');
    scorch(fx, fz, 6);
    fires(fx, fz, 10, 28, 31, 4, 0.9, PYRE);
    light(fx, gF + 6, fz, 30, 90, 1.4, PYRE);
    each((v, i) => {
      finish(v, 0.5);
      hitFx(v.u.x, gF + 1, v.u.z, 3, PYRE_CORE);
      fling(v, fx, fz, 8 + (i % 3) * 2, 9 + (i % 2) * 3, 0.1);
    });
    sound('explosion', fx, fz, 78, 1);
    sound('finisher', fx, fz, 78, 1);
  }
  // Black pillars standing up round the crater, and dying down.
  if (t > B18 && t < c.dur) {
    const k = 1 - seg(B18 + 0.4, c.dur);
    const n = Math.floor(t * 15);
    for (let i = 0; i < 8; i++) {
      if ((n + i) % 3) continue;
      const a = (i / 8) * TAU + 0.3;
      blackFlame(fx + Math.cos(a) * 7, gF, fz + Math.sin(a) * 7, 3.5 * k * easeOut(seg(B18, B18 + 0.3)), 0.5, n * 8 + i);
    }
  }
  // The shots.
  const mx = (px + fx) / 2;
  const mz = (pz + fz) / 2;
  if (t < B1) {
    const k = t / B1;
    camAt(X(-1.5 + k, 6.5), g + 2, Z(-1.5 + k, 6.5), mx, g + 1.6, mz, -12);
  } else if (t < B4) {
    // Close on the foe as the jet, the frame and the slash land.
    camAt(fx - sx * 3.4 + qx * 1.2, gF + 1.4, fz - cz * 3.4 + qz * 1.2, fx, gF + 1.3, fz, 46, t > B3 ? -0.15 : 0);
  } else if (t < B5) {
    camAt(fx - sx * 5 + qx * 3, gF + 0.6, fz - cz * 5 + qz * 3, fx, fy, fz, -7);
  } else if (t < B6) {
    // The long look up: the foe tiny in a grey sky.
    const k = (t - B5) / (B6 - B5);
    camAt(fx - sx * 4 + qx * 3, gF + 1.5, fz - cz * 4 + qz * 3, fx, fy + 1 + k, fz, -20);
  } else if (t < B7) {
    camAt(fx - sx * 6 + qx * 2, fy - 4, fz - cz * 6 + qz * 2, fx, fy - 2, fz, -7);
  } else if (t < B8) {
    // Two close looks as they tumble.
    const side = t < 5.5 ? 1 : -1;
    camAt(fx + qx * 3.4 * side - sx * 1.5, fy + 1.6, fz + qz * 3.4 * side - cz * 1.5, fx, fy + 0.8, fz, 45, 0.2 * side);
  } else if (t < B9) {
    // The field erupting, from low on it.
    camAt(X(D * 0.3, 4), g + 1.2, Z(D * 0.3, 4), X(D + 1), g + 7, Z(D + 1), -4);
  } else if (t < B10) {
    // The wave from low beside it, tracking.
    const k = seg(B9, B10);
    camAt(X(lerp(-1, D, k), -7), g + 1.1, Z(lerp(-1, D, k), -7), X(lerp(2, D + 3, k), 1), g + 1.3, Z(lerp(2, D + 3, k), 1), -10, 0.06);
  } else if (t < B12) {
    camAt(px - sx * 2, up(0.5), pz - cz * 2, fx, fy + 4, fz, -7);
  } else if (t < B13) {
    camAt(px - qx * 5 - sx * 3, up(0.8), pz - qz * 5 - cz * 3, X(D * 0.6), g + AH * 0.6, Z(D * 0.6), -2);
  } else if (t < B16) {
    camAt(X(D * 0.15, 5), g + 2, Z(D * 0.15, 5), fx, gF + AH * 0.5, fz, 0);
  } else if (t < B17) {
    camAt(px - sx * 3.5 - qx * 1.4, up(0.6), pz - cz * 3.5 - qz * 1.4, fx, fy, fz, -7);
  } else if (t < B18) {
    // Wide and low off to the side: the blot bursting, and the column coming down with them in it.
    camAt(fx - sx * 20 + qx * 14, gF + 5, fz - cz * 20 + qz * 14, fx, lerp(fy - 2, gF + 3, drop), fz, -6);
  } else {
    const k = sm(seg(B18, c.dur));
    camAt(fx - sx * (22 + 6 * k) + qx * 14, gF + 8 + 3 * k, fz - cz * (22 + 6 * k) + qz * 14, fx, gF + 2, fz, -6, 0.02);
  }
}
defineMove('blackpyre', 'Black Pyre', blackpyre, 15.6, 22, 12);
