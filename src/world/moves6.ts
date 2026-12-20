/* Stormfang (the Twin Fangs) told again at length, as a scene of this game's own making: the knives thrown up to
   catch the lightning, six cuts through the foe faster than sight that draw a star on the ground, and the star paid
   out all at once when the blades are crossed. See moves.ts for how a move reads. */
import { act, apart, beats, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, lerp, light, lines, on, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up } from './cutaway';
import { defineMove, hitFx, wham } from './moves';
import { jolt } from './spells';

const TAU = Math.PI * 2;
const FANG = '#3fd0ff';
const FANG_CORE = '#e8fbff';
const GLOOM = '#04101a';
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];
const arcs = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: FANG, drag: 4 });

/**
 * Stormfang, cut to its reference beat for beat (14.8 s). Close, a knife readied; thrown, lightning running off it;
 * the caster leaning into the throw, knives of lightning flying. Their face; their eye, close, lit; a dark vortex
 * opens and lightning shards break out of it; a volley of them across the dark sky; a burst. The caster crouched;
 * then giant knives of lightning stand out of the ground all round them. A dash, fire and sparks off the ground, the
 * blades crossing in white lines, grey crescents of cuts turning in the dark. Lightning gathered in the hand, close
 * at the face; the dash with it; the thrust, and the light swells into a white cloud, rays through it, a blast across
 * the land. White; and the field again, the caster standing, the foe down.
 */
function stormfang() {
  const c = st.c;
  const t = st.t;
  c.color = FANG;
  c.core = FANG_CORE;
  const F1 = 0.6; // thrown
  const F2 = 1.0; // the volley
  const F3 = 2.0; // the face
  const F4 = 2.6; // the eye
  const F5 = 3.0; // the vortex
  const F6 = 3.3; // shards out of it
  const F7 = 4.0; // across the sky
  const F8 = 4.6; // a burst
  const F9 = 5.3; // crouched
  const F10 = 5.6; // the giant knives stand up
  const F11 = 7.3; // the dash
  const F12 = 8.3; // the blades cross
  const F13 = 8.6; // crescents in the dark
  const F14 = 9.3; // lightning in the hand
  const F15 = 10.3; // the dash with it
  const F16 = 10.7; // the thrust: the light swells
  const F17 = 11.3; // rays
  const F18 = 12.0; // the blast across the land
  const F19 = 13.0; // white
  const F20 = 13.7; // the field again
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  dark(t < F18 ? 0.72 * sm(seg(0, 0.5)) + 0.15 * seg(F5, F6) : 0.5 * (1 - seg(F19, F20)), GLOOM);
  if (t > 0.15 && t < c.dur - 0.3) apart();
  slow(t < F19 ? 0.04 : 0.3);
  // The caster: in place; the first dash to the foe's side; back; the last dash and thrust; stands past them.
  const aX = fx - sx * 1.3 + qx * 1.2;
  const aZ = fz - cz * 1.3 + qz * 1.2;
  const bX = fx - sx * 1.1;
  const bZ = fz - cz * 1.1;
  const s0X = c.px + sx * Math.max(0, D - 7);
  const s0Z = c.pz + cz * Math.max(0, D - 7);
  if (t < F11) stand(s0X, s0Z, c.yaw);
  else if (t < F14) {
    const k = easeOut(seg(F11, F11 + 0.35));
    stand(lerp(s0X, aX, k), lerp(s0Z, aZ, k), c.yaw);
  } else if (t < F15) {
    // A hop back to gather it (not a jump cut).
    const k = easeOut(seg(F14, F14 + 0.3));
    stand(lerp(aX, aX - sx * 1.5, k), lerp(aZ, aZ - cz * 1.5, k), c.yaw);
  } else if (t < F18) {
    const k = easeIn(seg(F15, F16));
    stand(lerp(aX - sx * 1.5, bX, k), lerp(aZ - cz * 1.5, bZ, k), c.yaw);
  } else if (t < F20) {
    // Through them in the blast, out the far side.
    const k = easeOut(seg(F18, F18 + 0.35));
    stand(lerp(bX, fx + sx * 4, k), lerp(bZ, fz + cz * 4, k), c.yaw);
  } else stand(fx + sx * 4, fz + cz * 4, c.yaw + Math.PI);
  const px = st.p.x;
  const pz = st.p.z;
  each((v, i) => {
    if (t >= F18) return;
    hold(v, v.hx, v.hy + (t > F16 ? (i === 0 ? 1.2 : 0.8) * easeOut(seg(F16, F17)) : 0), v.hz, false, t > F12 ? 0.6 : 0);
  });
  const hand = { x: px + sx * 0.5 + qx * 0.35, y: up(0.62), z: pz + cz * 0.5 + qz * 0.35 };
  if (on(0)) {
    act('Throw', 1.2, true);
    sound('cast_lightning', px, pz, 90, 1);
  }
  // 0.6–2.0: knives thrown, lightning off them.
  if (t > F1 && t < F3) beats(F1, F3, 9, (i) => {
    const s = (rnd(i, 1) - 0.5) * 3;
    const y = 0.4 + rnd(i, 2) * 1.6;
    streak(hand.x, hand.y, hand.z, fx + qx * s, gF + y, fz + qz * s, 0.05, 0.3, FANG);
    sound('swing', px, pz, 60, 0.6);
  });
  if (t > F1 && t < F3) for (let i = 0; i < 6; i++) {
    const k = ((t - F1) * 3 + i * 0.17) % 1;
    const s = (rnd(i, 3) - 0.5) * 3;
    const x = lerp(hand.x, fx + qx * s, k);
    const z = lerp(hand.z, fz + qz * s, k);
    const y = lerp(hand.y, gF + 0.8 + rnd(i, 4), k);
    propTo(i, 'dagger', x, y, z, x + sx, y, z + cz, 0.45, 1, FANG_CORE);
    if (Math.floor(t * 30) % 3 === i % 3) bolt(x, y, z, x - sx * 1.2, y + 0.2, z - cz * 1.2, 0.08, 0.06, '#ffffff');
  }
  if (on(F2)) act('Throw', 1, true);
  if (on(F2 + 0.4)) {
    each((v) => chip(v, 0.08));
    jolt(fx, gF + 1.2, fz, 1.2, 1);
  }
  // 2.0: the face; 2.6: the eye, lit.
  const eye = { x: px + sx * 0.3 + qx * 0.09, y: up(0.75), z: pz + cz * 0.3 + qz * 0.09 };
  if (t > F3 && t < F5) {
    card({ tile: 'glint', x: eye.x, y: eye.y, z: eye.z, size: t > F4 ? 0.3 : 0.15, life: 0.06, face: 'camera', color: FANG, hot: 1 });
    light(eye.x, eye.y, eye.z, 1.5, 2, 0.08, FANG);
  }
  if (on(F4)) sound('shimmer', px, pz, 80, 1);
  // 3.0: the vortex; 3.3: shards break out of it; 4.0 across the sky; 4.6 a burst.
  const vX = fx - sx * 2 + qx * 2;
  const vZ = fz - cz * 2 + qz * 2;
  const vY = gF + 4;
  if (t > F5 && t < F7) {
    prop(6, 'void', vX, vY, vZ, 1.6 * easeOut(seg(F5, F6)), 1, FANG);
    card({ tile: 'swirl', x: vX, y: vY, z: vZ, size: 6, life: 0.08, spin: 6, face: 'camera', color: '#5a6070', smoke: true });
  }
  if (on(F5)) sound('portal_open', vX, vZ, 100, 1);
  if (t > F6 && t < F8) beats(F6, F8, 30, (i) => {
    const a = rnd(i, 5) * TAU;
    const e = (rnd(i, 6) - 0.4) * 1.4;
    const ox = t < F7 ? vX : vX - sx * 6 + qx * (rnd(i, 7) - 0.5) * 14;
    const oz = t < F7 ? vZ : vZ - cz * 6 + qz * (rnd(i, 7) - 0.5) * 14;
    const oy = t < F7 ? vY : vY + 6 + rnd(i, 8) * 4;
    const tx = t < F7 ? ox + Math.cos(a) * 7 : fx + qx * (rnd(i, 9) - 0.5) * 6;
    const tz = t < F7 ? oz + Math.sin(a) * 7 : fz + qz * (rnd(i, 9) - 0.5) * 6;
    const ty = t < F7 ? oy + e * 6 : gF + rnd(i, 10) * 2;
    card({ tile: 'lance', x: (ox + tx) / 2, y: (oy + ty) / 2, z: (oz + tz) / 2, size: 1.6, stretch: 4, life: 0.25, face: 'camera', rot: Math.atan2(ty - oy, Math.hypot(tx - ox, tz - oz)), color: FANG, hot: 1 });
    streak(ox, oy, oz, tx, ty, tz, 0.15, 0.25, FANG);
  });
  if (on(F7)) sound('cast_lightning', fx, fz, 110, 1);
  if (on(F8)) {
    flash(0.4);
    card({ tile: 'burst', x: fx, y: gF + 1.4, z: fz, size: 6, grow: 1.4, life: 0.5, face: 'camera', color: FANG, hot: 0.9 });
    jolt(fx, gF + 1.4, fz, 2.4, 2);
    each((v) => chip(v, 0.1));
    sound('thunder', fx, fz, 120, 1);
  }
  // 5.3: crouched; 5.6: giant knives of lightning stand out of the ground round them.
  if (on(F9)) act('Blocking', 0.4, true);
  if (t > F9 && t < F10 && Math.floor(t * 30) % 3 === 0) arcs(hand.x, hand.y, hand.z, 3, 4);
  if (on(F10)) {
    act('2H_Melee_Attack_Stab', 0.6, true);
    shake(1);
    sound('explosion', px, pz, 110, 1);
  }
  if (t > F10 && t < F11 + 0.4) {
    const a = 1 - seg(F11, F11 + 0.4);
    for (let i = 0; i < 6; i++) {
      const at = F10 + i * 0.05;
      if (t < at) continue;
      const ang = c.yaw + Math.PI * 0.5 + (i - 2.5) * 0.5;
      const r = 3.5 + (i % 2) * 2;
      const x = px + Math.sin(ang) * r - sx * 1.5;
      const z = pz + Math.cos(ang) * r - cz * 1.5;
      const gx = ground(x, z);
      const len = 8 * easeOut(seg(at, at + 0.15));
      propTo(7 + i, 'dagger', x, gx + len, z, x + (x - px) * 0.3, gx - 1, z + (z - pz) * 0.3, 3.6 * a, a, FANG);
    }
    beats(F10, F11, 24, (i) => {
      const ang = rnd(i, 11) * TAU;
      const r = 1 + rnd(i, 12) * 5;
      bolt(px, ground(px, pz) + 0.2, pz, px + Math.cos(ang) * r, ground(px, pz) + 0.2 + rnd(i, 13), pz + Math.sin(ang) * r, 0.08, 0.15, i % 2 ? FANG : '#ffffff');
    });
    light(px, up(0.5), pz, 4, 10, 0.08, FANG);
  }
  // 7.3: the dash, fire off the ground; 8.3 white lines; 8.6 grey crescents turning in the dark.
  if (on(F11)) {
    act('Dualwield_Melee_Attack_Stab', 0.6, true);
    lines(0.6);
    sound('dive', px, pz, 100, 1);
  }
  if (t > F11 && t < F12) {
    if (Math.floor(t * 30) % 2 === 0) sparks(px, ground(px, pz) + 0.2, pz, 4, 5, { life: 0.6, size: 0.3, color: '#ffb060', fadeTo: '#ff5020', gravity: 4, drag: 1 });
    streak(s0X, ground(s0X, s0Z) + 0.3, s0Z, px, ground(px, pz) + 0.3, pz, 0.3, 0.2, '#ff9040');
  }
  if (on(F11 + 0.4)) {
    each((v) => chip(v, 0.08));
    hitFx(fx, gF + 1.2, fz, 1.6, FANG);
    sound('hit', fx, fz, 90, 1);
  }
  if (on(F12)) {
    act('Dualwield_Melee_Attack_Chop', 0.6, true);
    for (let i = 0; i < 4; i++) streak(fx - qx * 3 + sx * (i - 1.5) * 0.4, gF + 3 - i * 0.3, fz - qz * 3 + cz * (i - 1.5) * 0.4, fx + qx * 3, gF - 0.2 + i * 0.4, fz + qz * 3, 0.15, 0.3, '#ffffff');
    each((v) => chip(v, 0.08));
    sound('swing_heavy', fx, fz, 90, 1);
  }
  if (t > F13 && t < F14) for (let i = 0; i < 4; i++) {
    const s = t * 5 + (i * TAU) / 4;
    ribbon(12 + i, fx, gF + 1.2, fz, fx + Math.cos(s) * 2.6, gF + 1.2 + Math.sin(s * 0.7), fz + Math.sin(s) * 2.6, 1.4, 0.35, 0.8 * (1 - seg(F14 - 0.2, F14)), '#9aa0aa', 0.2 * i - 0.3, 1, 0.1);
  }
  if (on(F13)) sound('swing', fx, fz, 90, 1);
  // 9.3: lightning gathered in the hand; 10.3 the dash with it; 10.7 the thrust.
  if (on(F14)) {
    act('Spellcast_Raise', 1, true);
    sound('charge', px, pz, 100, 1);
  }
  if (t > F14 && t < F17) {
    const k = seg(F14, F15);
    if (Math.floor(t * 30) % 2 === 0) {
      const i = Math.floor(t * 30);
      const a = rnd(i, 14) * TAU;
      bolt(hand.x, hand.y, hand.z, hand.x + Math.cos(a) * (0.8 + k), hand.y + (rnd(i, 15) - 0.5) * 1.4, hand.z + Math.sin(a) * (0.8 + k), 0.06, 0.08, '#ffffff');
    }
    card({ tile: 'flare', x: hand.x, y: hand.y, z: hand.z, size: 0.4 + 0.4 * k, life: 0.06, face: 'camera', color: FANG_CORE, hot: 0.7 });
    light(hand.x, hand.y, hand.z, 3, 4, 0.08, FANG);
  }
  if (on(F15)) {
    act('1H_Melee_Attack_Stab', 0.6, true);
    lines(0.8);
    sound('cast_lightning', px, pz, 110, 1);
  }
  if (on(F16)) {
    flash(0.6);
    wham(1.3, FANG);
    each((v) => chip(v, 0.1));
    sound('hit_spell', fx, fz, 120, 1);
  }
  if (t > F16 && t < F19) {
    const k = easeOut(seg(F16, F18));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.3;
      const r = 1.5 + 3 * k;
      card({ tile: 'puff', x: fx + Math.cos(a) * r, y: gF + 1 + k * 3, z: fz + Math.sin(a) * r, size: 3 + 6 * k, life: 0.06, face: 'camera', color: '#dff4ff', hot: 0.6 });
    }
    if (t > F17) card({ tile: 'flare', x: fx, y: gF + 3, z: fz, size: 14 * seg(F17, F18) + 4, life: 0.06, face: 'camera', color: '#fff2a0', hot: 1 });
    light(fx, gF + 3, fz, 8, 30, 0.08, FANG_CORE);
  }
  if (on(F17)) sound('rumble', fx, fz, 140, 1);
  if (on(F18)) {
    flash(0.9);
    shake(1.6);
    crater(fx, fz, 4);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx - sx, fz - cz, 10, 8, 0.2);
    });
    sound('explosion', fx, fz, 150, 1);
    sound('finisher', fx, fz, 150, 1);
  }
  if (t > F18 && t < F19 + 0.3) beats(F18, F19, 16, (i) => {
    const a = rnd(i, 16) * TAU;
    const r = 6 + (t - F18) * 20;
    const x = fx + Math.cos(a) * r;
    const z = fz + Math.sin(a) * r;
    card({ tile: 'puff', x, y: ground(x, z) + 1, z, size: 8, grow: 1.5, life: 0.8, face: 'camera', color: '#eef8ff', hot: 0.4 });
  });
  if (on(F19)) flash(1);
  if (on(F20)) act('Idle', 1, true);
  // The shots: each one drifts (a slow push in and a slide across) so nothing sits dead still between cuts.
  const cam = (t0: number, t1: number, side: number, ex: number, ey: number, ez: number, x: number, y: number, z: number, fov = 0, roll = 0) => {
    const k = sm(seg(t0, t1));
    const push = 0.14 * k;
    const slide = side * (k - 0.5);
    camAt(lerp(ex, x, push) + qx * slide, ey + 0.1 * slide, lerp(ez, z, push) + qz * slide, x, y, z, fov, roll);
  };
  if (t < F1) {
    cam(0, F1, 0.3, px + sx * 2 + qx * 0.6, up(0.75), pz + cz * 2 + qz * 0.6, px, up(0.62), pz, -16);
  } else if (t < F2) {
    cam(F1, F2, -0.4, hand.x + sx * 1.4 + qx * 1.6, hand.y + 0.3, hand.z + cz * 1.4 + qz * 1.6, hand.x, hand.y, hand.z, -12);
  } else if (t < F3) {
    cam(F2, F3, 1.2, px - sx * 1.6 + qx * 2.2, up(0.7), pz - cz * 1.6 + qz * 2.2, px + sx * 2, up(0.6), pz + cz * 2, -6, 0.1);
  } else if (t < F5) {
    // The face, pushing in to the eye in one move (was two cuts).
    const k = sm(seg(F3, F5));
    camAt(px + sx * lerp(1.9, 1.4, k), up(0.75), pz + cz * lerp(1.9, 1.4, k), lerp(px, eye.x, k), lerp(up(0.73), eye.y, k), lerp(pz, eye.z, k), lerp(-20, -32, k));
  } else if (t < F7) {
    cam(F5, F7, 1, vX - sx * 5, vY, vZ - cz * 5, vX, vY, vZ, -8, 0.2);
  } else if (t < F8) {
    cam(F7, F8, -1.5, fx - sx * 8 - qx * 6, gF + 3, fz - cz * 8 - qz * 6, fx, gF + 6, fz, 0, -0.15);
  } else if (t < F9) {
    cam(F8, F9, 1, fx - sx * 5 + qx * 2, gF + 1.6, fz - cz * 5 + qz * 2, fx, gF + 1.4, fz, -8);
  } else if (t < F11) {
    // Crouched, then pulling back as the knives stand up round them (was two cuts).
    const k = sm(seg(F9, F11));
    camAt(px + sx * lerp(3, 7, k) + qx * lerp(1.5, -3, k), up(lerp(0.4, 0.8, k)), pz + cz * lerp(3, 7, k) + qz * lerp(1.5, -3, k), px, up(lerp(0.45, 0.6, k)), pz, lerp(-10, -2, k));
  } else if (t < F13) {
    cam(F11, F13, 1.5, fx - qx * 6 - sx * 2, gF + 1.4, fz - qz * 6 - cz * 2, lerp(px, fx, 0.5), gF + 1, lerp(pz, fz, 0.5), -6);
  } else if (t < F14) {
    cam(F13, F14, -1, fx - sx * 4, gF + 1.6, fz - cz * 4, fx, gF + 1.3, fz, -6);
  } else if (t < F15) {
    cam(F14, F15, 0.5, px + sx * 1.9 + qx * 0.9, up(0.72), pz + cz * 1.9 + qz * 0.9, lerp(px, hand.x, 0.5), up(0.68), lerp(pz, hand.z, 0.5), -18);
  } else if (t < F16) {
    cam(F15, F16, 0.6, px - qx * 3 + sx * 1, up(0.6), pz - qz * 3 + cz * 1, px + sx * 1.5, up(0.6), pz + cz * 1.5, -6, 0.1);
  } else if (t < F18) {
    cam(F16, F18, -1.5, fx - sx * 9 + qx * 4, gF + 2.5, fz - cz * 9 + qz * 4, fx, gF + 2.5, fz, -2);
  } else if (t < F20) {
    cam(F18, F20, 3, fx - sx * 30, gF + 4, fz - cz * 30, fx, gF + 4, fz, 0);
  } else {
    cam(F20, c.dur, -1, px + sx * 6 + qx * 4, up(1.4), pz + cz * 6 + qz * 4, lerp(px, fx, 0.5), gF + 1, lerp(pz, fz, 0.5), -4);
  }
}
defineMove('stormfang', 'Stormfang', stormfang, 14.8, 16, 10);
