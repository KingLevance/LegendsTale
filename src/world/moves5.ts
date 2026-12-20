/* Two special moves told again at length, as scenes of this game's own making: Colossus (the Stoneheart Staff), in
   which the caster rides a titan's brow up out of the earth and brings a fist of rock down with a swing of the staff;
   and Heavenpiercer (the Dawnstring Bow), in which one arrow opens three rings in the sky and a second is sent
   through them. See moves.ts for how a move reads. */
import { act, apart, AX, AZ, beats, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Stoneheart Staff: Colossus.

const AMBER = '#ffb347';
const AMBER_CORE = '#fff0c8';
const LOAM = '#140c04';

/** Dust and grit thrown up. */
const grit = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 1, size: 0.3, color: '#c9b08a', fadeTo: '#5a4630', gravity: 14, drag: 0.6 });
/** Rocks thrown out of a point. */
function rocks(x: number, y: number, z: number, n: number, speed: number, salt: number) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt) * TAU;
    card({ tile: 'debris', x, y, z, size: 0.8 + rnd(i, salt + 1) * 1.4, life: 1.1, vx: Math.sin(a) * speed * (0.4 + rnd(i, salt + 2)), vz: Math.cos(a) * speed * (0.4 + rnd(i, salt + 2)), vy: 4 + rnd(i, salt + 3) * 7, spin: 5, rot: a, color: '#8a6a48', body: 1, hot: 0 });
  }
}

/**
 * Colossus, cut to its reference beat for beat (15.3 s). The caster lunges and the foe is struck white and thrown up
 * into a grey sky over the slope. Tendrils of rock break out of the earth, light raking down past them; a dark mass
 * climbs past the lens: a titan of stone, the foe tiny beyond it. One great eye opens in its brow. Close on the
 * caster, risen on that brow, a hand raised; then the wide shot of the titan with its spines of rock behind it, a red
 * light gathering in its jaws. Spikes of light rain down round it; the jaws loose; the caster stands on the ridge in
 * front of a storm of fire, the foe burning in the middle of it. White; dust and falling rock; and the field, the
 * caster down on one knee, the foe dropping far off.
 */
function colossus() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = AMBER;
  c.core = AMBER_CORE;
  const K1 = 0.33; // struck white
  const K2 = 0.67; // up into the sky
  const K3 = 1.33; // tendrils of rock
  const K4 = 2.33; // the titan climbs past
  const K5 = 3.33; // the eye opens
  const K6 = 4.33; // the caster on its brow
  const K7 = 6.33; // the wide shot: light gathers in its jaws
  const K8 = 8.67; // spikes of light rain down
  const K9 = 10.0; // the jaws loose
  const K10 = 10.33; // the caster before the firestorm
  const K11 = 12.0; // the foe in it
  const K12 = 13.33; // white
  const K13 = 14.0; // dust and falling rock
  const K14 = 14.33; // the field
  const R = 15;
  const RED = '#ff3a2a';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const D = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const fx = fx0 + sx * 8; // where they're thrown
  const fz = fz0 + cz * 8;
  const gF = ground(fx, fz);
  const AH = 13;
  const fy = gF + (t < K2 ? 0 : AH * easeOut(seg(K2, K3)));
  const rise = t < K13 ? easeOut(seg(K4 - 0.3, K5 + 0.3)) : 1 - sm(seg(K13, K14));
  dark(t < K12 ? 0.35 + 0.35 * seg(K3, K4) : 0.5 * (1 - seg(K13, c.dur)), LOAM);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < K13 ? 0.04 : 0.3);
  // The caster: the lunge, then up on the titan's brow, and down again at the end.
  const lunge = t < K2 ? 1.2 * easeOut(seg(0, K1)) : 1.2;
  stand(X(lunge), Z(lunge), c.yaw, t > K14 ? 0 : R * 0.93 * rise);
  const px = st.p.x;
  const pz = st.p.z;
  each((v, i) => {
    if (t >= K13) return;
    if (i === 0) hold(v, fx, fy, fz, t > K2, t > K2 ? 1.5 : 0);
    else hold(v, v.hx, v.hy, v.hz);
  });
  // The titan under the caster's feet, facing the foe.
  const tx0 = X(lunge) - sx * R * 0.2;
  const tz0 = Z(lunge) - cz * R * 0.2;
  const ty = g0 - R * (1 - rise);
  if (t > K4 - 0.3 && t < K14) propTo(0, 'titan', tx0, ty, tz0, fx, fy, fz, R, 1, RED).h = t > K7 && t < K9 + 0.6 ? 0.3 + 0.5 * seg(K7, K9) : 0;
  const mouth = { x: tx0 + sx * R * 0.55, y: ty + R * 0.62, z: tz0 + cz * R * 0.55 };
  const brow = { x: X(lunge) + sx * 2.4, y: g0 + R * 0.78 * rise, z: Z(lunge) + cz * 2.4 };
  // 0: the lunge; 0.33 struck white; 0.67 up into the sky.
  if (on(0)) {
    act('Unarmed_Melee_Attack_Punch_A', 0.6, true);
    lines(0.5);
    sound('dive', px, pz, 90, 1);
  }
  if (on(K1)) {
    flash(0.7);
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 2, AMBER_CORE);
    if (f0) chip(f0, 0.1);
    sound('hit_heavy', fx0, fz0, 100, 1);
  }
  if (on(K2)) sound('cast_wind', fx, fz, 100, 1);
  if (t > K2 && t < K3) rocks(fx, fy, fz, 1, 3, Math.floor(t * 30));
  // 1.33: tendrils of rock break out of the earth, light raking down past them. They stand behind the titan after.
  const NT = 6;
  if (t > K3 && t < K14) for (let i = 0; i < NT; i++) {
    const at = K3 + i * 0.08;
    if (t < at) continue;
    const s = (i - (NT - 1) / 2) * 5;
    const x = tx0 - sx * (4 + (i % 2) * 3) + qx * s;
    const z = tz0 - cz * (4 + (i % 2) * 3) + qz * s;
    const h = (14 + (i % 3) * 4) * easeOut(seg(at, at + 0.4)) * (t > K13 ? 1 - seg(K13, K14) : 1);
    propTo(1 + i, 'crag', x, ground(x, z), z, x + qx * s * 0.4 + sx * 4, 0, z + qz * s * 0.4 + cz * 4, 2.6, 1, '#6a5a50').h = h;
  }
  if (t > K3 && t < K4) beats(K3, K4, 10, (i) => {
    const x = tx0 + qx * (rnd(i, 1) - 0.5) * 30;
    const z = tz0 + qz * (rnd(i, 1) - 0.5) * 30;
    streak(x, g0 + 40, z, x + sx * 3, g0, z + cz * 3, 0.3, 0.4, AMBER_CORE);
  });
  if (on(K3)) {
    shake(1);
    sound('rumble', tx0, tz0, 140, 1);
    sound('explosion', tx0, tz0, 140, 0.7);
  }
  if (on(K4)) sound('rumble', tx0, tz0, 150, 1);
  // 3.33: the eye opens in its brow.
  if (t > K5 && t < K6 + 0.2) prop(8, 'eye', brow.x + sx * 1.5, brow.y - 1, brow.z + cz * 1.5, 4.5, 1, RED).h = easeOut(seg(K5, K5 + 0.6));
  if (on(K5)) sound('portal_open', brow.x, brow.z, 140, 1);
  // 4.33: the caster on the brow, a hand raised.
  if (on(K6)) act('Spellcast_Raise', 2, true);
  // 6.33: light gathers in its jaws.
  if (t > K7 && t < K9 + 0.3) {
    const k = easeIn(seg(K7, K9));
    prop(9, 'orb', mouth.x, mouth.y, mouth.z, 0.4 + 2.6 * k, 0.95, RED);
    if (Math.floor(t * 20) % 2 === 0) sparks(mouth.x, mouth.y, mouth.z, 3, -4, { life: 0.5, size: 0.4, color: '#ffb0a0', fadeTo: RED, drag: 0.5, spread: 6 });
    light(mouth.x, mouth.y, mouth.z, 3 + 5 * k, 20, 0.08, RED);
  }
  if (on(K7)) sound('charge', mouth.x, mouth.z, 140, 1);
  // 8.67: spikes of light rain down round it.
  if (t > K8 && t < K9) beats(K8, K9, 16, (i) => {
    const s = (rnd(i, 2) - 0.5) * 34;
    const d = (rnd(i, 3) - 0.3) * 20;
    const x = tx0 + qx * s + sx * d;
    const z = tz0 + qz * s + cz * d;
    streak(x, g0 + 40, z, x, ground(x, z), z, 0.25, 0.3, '#ffe0f0');
    card({ tile: 'column', x, y: ground(x, z), z, size: 1.4, tall: 5, grow: 1.3, life: 0.6, face: 'stand', color: '#ff9ad0', hot: 0.7 });
  });
  if (on(K8)) sound('cast_light', tx0, tz0, 140, 1);
  // 10.0: the jaws loose: a beam to the foe, and a storm of fire where it lands.
  if (on(K9)) {
    act('Spellcast_Shoot', 0.8, true);
    flash(0.9);
    shake(1.6);
    each((v) => chip(v, 0.15));
    sound('explosion', fx, fz, 160, 1);
    sound('boom', mouth.x, mouth.z, 160, 1);
  }
  if (t > K9 && t < K12) {
    const a = 1 - seg(K11 + 0.6, K12);
    propTo(9, 'beam', mouth.x, mouth.y, mouth.z, fx, fy, fz, 2.2 * a, a, '#ffd0e0');
    beats(K9, K12, 60, (i) => {
      const x = fx + (rnd(i, 4) - 0.5) * 18;
      const z = fz + (rnd(i, 5) - 0.5) * 18;
      const y = gF + rnd(i, 6) * (AH + 6);
      card({ tile: rnd(i, 7) > 0.5 ? 'flare' : 'burst', x, y, z, size: 5 + rnd(i, 8) * 5, grow: 1.4, life: 0.7, face: 'camera', color: i % 3 ? '#ffe070' : '#fff6d0', hot: 0.8 });
    });
    prop(10, 'dome', fx, gF, fz, 20 * easeOut(seg(K9, K9 + 1)), 0.6 * a, '#ffcf50');
    light(fx, gF + 8, fz, 9, 40, 0.08, '#ffd060');
  }
  if (on(K11)) {
    each((v) => chip(v, 0.1));
    sound('cast_fire', fx, fz, 150, 1);
  }
  if (on(K12)) {
    flash(1);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx, fz, 4, 6, 0.4);
    });
    sound('finisher', fx, fz, 160, 1);
  }
  // 14.0: dust and falling rock.
  if (t > K13 && t < c.dur) beats(K13, c.dur, 30, (i) => {
    const x = fx + (rnd(i, 9) - 0.5) * 30 - sx * 8;
    const z = fz + (rnd(i, 10) - 0.5) * 30 - cz * 8;
    card({ tile: 'debris', x, y: gF + 14 + rnd(i, 11) * 6, z, size: 0.8 + rnd(i, 12), vy: -9, spin: 4, life: 1.6, color: '#4a3a30', body: 1, hot: 0 });
  });
  if (t > K13 && t < K14 + 0.5 && Math.floor(t * 10) % 2 === 0) card({ tile: 'puff', x: px + sx * 6, y: g0 + 2, z: pz + cz * 6, size: 14, grow: 1.4, life: 1.2, face: 'camera', color: '#9a9088', smoke: true, alpha: 0.7 });
  if (on(K14)) act('Jump_Land', 0.6, true);
  // The shots.
  if (t < K2) {
    camAt(X(-2.5, 4), g + 1.8, Z(-2.5, 4), X(D * 0.5), g + 1.2, Z(D * 0.5), -6);
  } else if (t < K3) {
    camAt(fx - sx * 12 + qx * 6, gF + 1.2, fz - cz * 12 + qz * 6, fx, fy, fz, -4);
  } else if (t < K4) {
    camAt(tx0 + sx * 18 + qx * 10, g0 + 4, tz0 + cz * 18 + qz * 10, tx0, g0 + 10, tz0, 0);
  } else if (t < K5) {
    // The titan climbing past the lens, the foe tiny beyond.
    camAt(mouth.x + sx * 9 + qx * 6, g0 + 3, mouth.z + cz * 9 + qz * 6, mouth.x, mouth.y, mouth.z, -2);
  } else if (t < K6) {
    camAt(fx - sx * 2 + qx * 1.5, fy + 1, fz - cz * 2 + qz * 1.5, brow.x, brow.y - 1, brow.z, -6);
  } else if (t < 6.0) {
    camAt(px + sx * 1.8 + qx * 0.5, up(0.75), pz + cz * 1.8 + qz * 0.5, px, up(0.72), pz, -18);
  } else if (t < K7) {
    camAt(px + sx * 5 + qx * 3, up(1.2), pz + cz * 5 + qz * 3, px, up(0.6), pz, -8);
  } else if (t < K9) {
    camAt(tx0 + sx * 26 + qx * 12, g0 + 5, tz0 + cz * 26 + qz * 12, tx0, g0 + R * 0.55, tz0, -4);
  } else if (t < K11) {
    camAt(px - sx * 4 - qx * 3, up(0.9), pz - cz * 4 - qz * 3, fx, fy, fz, -4);
  } else if (t < K12) {
    camAt(fx - sx * 9 + qx * 3, fy + 1, fz - cz * 9 + qz * 3, fx, fy, fz, -6);
  } else if (t < K14) {
    camAt(fx + qx * 26, gF + 6, fz + qz * 26, fx, gF + 8, fz, 0);
  } else {
    camAt(px - sx * 5 + qx * 1.5, g0 + 2, pz - cz * 5 + qz * 1.5, fx, gF + 4, fz, -4);
  }
}
defineMove('colossus', 'Colossus', colossus, 15.3, 20, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: Heavenpiercer.

const DAWN = '#ffd76a';
const DAWN_CORE = '#fff6d8';
const NIGHT = '#0c0a14';

/** Motes of light shaken loose. */
const motes = (x: number, y: number, z: number, n: number, speed = 3) => sparks(x, y, z, n, speed, { life: 0.9, size: 0.24, color: DAWN_CORE, fadeTo: DAWN, gravity: 2, drag: 1 });

const VIOLET_A = '#b06aff';
const VIOLET_A_CORE = '#f2e4ff';

/**
 * Heavenpiercer, cut to its reference beat for beat (10.1 s). The archer stands off from the foe; an aura flares round
 * them and settles. Dark fire breaks out on the foe; close on them in it. Violet flame climbs round the archer and
 * takes shape: a spirit warrior of light, its eyes burning, close. It draws a bow as tall as a tower; from above and
 * behind, the arrow nocked, a ring of light at the bow. It looses: the arrow's light arcs round the foe, and the blast
 * goes off violet and white. White; a dome of it over the field with the archer in front; it shrinks to a ring on the
 * ground and goes out.
 */
function heavenpiercer() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = VIOLET_A;
  c.core = VIOLET_A_CORE;
  const A1 = 0.33; // the aura flares
  const A2 = 2.0; // dark fire on the foe
  const A3 = 2.67; // close on them in it
  const A4 = 3.0; // violet flame climbs round the archer
  const A5 = 3.33; // the spirit takes shape
  const A6 = 4.0; // its eyes, close
  const A7 = 4.33; // it draws
  const A8 = 5.0; // from above and behind
  const A9 = 5.67; // it looses
  const A10 = 6.0; // arcs round the foe
  const A11 = 6.33; // the blast
  const A12 = 7.67; // white
  const A13 = 8.67; // the dome
  const A14 = 9.0; // it shrinks to a ring
  const R = 14; // the spirit
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const g0 = ground(c.px, c.pz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  dark(t < A12 ? 0.3 + 0.45 * seg(A2, A4) : 0.6 * (1 - seg(A13, c.dur)), NIGHT);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < A13 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  each((v) => {
    if (t >= A12) return;
    hold(v, v.hx, v.hy, v.hz, false, t > A2 ? 0.3 : 0);
  });
  // The spirit stands behind the archer, facing the foe.
  const gx = px - sx * 3;
  const gz = pz - cz * 3;
  const eyeY = g0 + R * 0.88;
  if (on(0)) {
    act('Idle', A1, true);
    sound('charge', px, pz, 90, 1);
  }
  // 0.33: the aura flares and settles.
  if (on(A1)) {
    act('Spellcast_Raise', 1.2, true);
    card({ tile: 'burst', x: px, y: up(0.5), z: pz, size: 4, grow: 1.4, life: 0.5, face: 'camera', color: '#4fc8ff', hot: 0.9 });
    sound('cast_light', px, pz, 100, 1);
  }
  if (t > A1 && t < A2 && Math.floor(t * 30) % 2 === 0) card({ tile: 'flame', x: px, y: g0, z: pz, size: 1.6 * (1 - 0.6 * seg(A1 + 0.6, A2)), tall: 1.8, life: 0.3, face: 'stand', color: '#4fc8ff', hot: 0.8, alpha: 0.8 });
  // 2.0: dark fire on the foe.
  if (on(A2)) {
    act('Ranged_Bow_Draw', 0.5, true);
    if (f0) chip(f0, 0.1);
    sound('cast_dark', fx, fz, 100, 1);
  }
  if (t > A2 && t < A5 && Math.floor(t * 30) % 2 === 0) {
    const i = Math.floor(t * 30);
    card({ tile: 'flame', x: fx + (rnd(i, 1) - 0.5), y: gF, z: fz + (rnd(i, 2) - 0.5), size: 1.6, tall: 1.8, life: 0.4, face: 'stand', color: '#0a0610', smoke: true, alpha: 0.95 });
    sparks(fx, gF + 1.2, fz, 2, 2, { life: 0.8, size: 0.25, color: '#2a1030', gravity: -2, drag: 1, spread: 1 });
  }
  // 3.0: violet flame climbs round the archer; 3.33 the spirit takes shape and stays.
  if (t > A4 && t < A5 + 0.5) beats(A4, A5 + 0.5, 30, (i) => {
    const a = rnd(i, 3) * TAU;
    const r = 1 + rnd(i, 4) * 4;
    card({ tile: 'flame', x: gx + Math.cos(a) * r, y: g0, z: gz + Math.sin(a) * r, size: 3 + rnd(i, 5) * 2, tall: 2.2, grow: 1.3, life: 0.7, face: 'stand', color: i % 3 ? VIOLET_A : VIOLET_A_CORE, hot: 0.8 });
  });
  if (on(A4)) {
    shake(0.6);
    sound('cast_fire', px, pz, 120, 1);
  }
  const pose = t < A7 ? 0 : t < A9 ? 1 : 2;
  if (t > A5 && t < A12) propTo(0, 'giant', gx, g0, gz, fx, gF, fz, R * easeOut(seg(A5, A6)), 0.85, VIOLET_A).h = pose;
  if (on(A5)) sound('appear', gx, gz, 140, 1);
  if (t > A6 && t < A7) for (const s of [-1, 1]) card({ tile: 'flare', x: gx + sx * 1.4 + qx * s * 0.9, y: eyeY, z: gz + cz * 1.4 + qz * s * 0.9, size: 1.6, life: 0.06, face: 'camera', color: '#fff0a0', hot: 1 });
  // 4.33: it draws a bow as tall as a tower; 5.0 the arrow nocked, a ring of light at the bow.
  const bowX = gx + sx * R * 0.35;
  const bowZ = gz + cz * R * 0.35;
  const bowY = g0 + R * 0.6;
  if (on(A7)) {
    act('Ranged_Bow_Draw', 1.3, true);
    sound('bow', gx, gz, 140, 1);
  }
  if (t > A7 && t < A9 + 0.2) {
    const k = easeOut(seg(A7, A7 + 0.4));
    propTo(1, 'bow', bowX, bowY - R * 0.35, bowZ, fx, gF, fz, R * 0.75 * k, 0.9, VIOLET_A_CORE);
    propTo(2, 'arrow', bowX + sx * 2, bowY, bowZ + cz * 2, fx, gF + 1, fz, 0.6, k, VIOLET_A_CORE).h = 9;
    if (t > A8) prop(3, 'circle', bowX + sx * 1, bowY, bowZ + cz * 1, 6 * easeOut(seg(A8, A8 + 0.3)), 0.8, VIOLET_A).h = t * 3;
    light(bowX, bowY, bowZ, 4, 16, 0.08, VIOLET_A);
  }
  if (on(A8)) sound('charge', bowX, bowZ, 140, 1);
  // 5.67: it looses; 6.0 the arrow's light arcs round the foe.
  if (on(A9)) {
    act('Ranged_Bow_Release', 0.6, true);
    flash(0.4);
    sound('bow', bowX, bowZ, 150, 1);
    sound('cast_light', fx, fz, 150, 1);
  }
  if (t > A9 && t < A10) {
    const k = easeIn(seg(A9, A10));
    propTo(2, 'arrow', lerp(bowX, fx, k), lerp(bowY, gF + 1, k), lerp(bowZ, fz, k), fx, gF + 1, fz, 0.6, 1, VIOLET_A_CORE).h = 9;
    streak(bowX, bowY, bowZ, lerp(bowX, fx, k), lerp(bowY, gF + 1, k), lerp(bowZ, fz, k), 0.4, 0.2, VIOLET_A_CORE);
  }
  if (t > A10 && t < A11 + 0.3) for (let i = 0; i < 4; i++) {
    const s = (t - A10) * 9 + i * 1.6;
    ribbon(4 + i, fx, gF + 1 + i * 0.4, fz, fx + Math.cos(s) * (3 + i), gF + 1 + i * 0.4, fz + Math.sin(s) * (3 + i), 3.4, 0.6, 1 - seg(A11, A11 + 0.3), i % 2 ? VIOLET_A : VIOLET_A_CORE);
  }
  // 6.33: the blast.
  if (on(A11)) {
    flash(0.8);
    shake(1.6);
    each((v) => chip(v, 0.2));
    sound('explosion', fx, fz, 160, 1);
  }
  if (t > A11 && t < A12) {
    const k = easeOut(seg(A11, A12));
    beats(A11, A12, 30, (i) => {
      const a = rnd(i, 6) * TAU;
      card({ tile: i % 2 ? 'burst' : 'flare', x: fx + Math.cos(a) * 3 * k, y: gF + 1 + rnd(i, 7) * 6 * k, z: fz + Math.sin(a) * 3 * k, size: 6 + 6 * k, grow: 1.4, life: 0.6, face: 'camera', color: i % 3 ? VIOLET_A : '#ffffff', hot: 0.9 });
    });
    light(fx, gF + 3, fz, 8, 30, 0.08, VIOLET_A);
  }
  if (on(A12)) {
    flash(1);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx, fz, 6, 8, 0.2);
    });
    sound('finisher', fx, fz, 160, 1);
  }
  // 8.67: a dome over the field; 9.0 it shrinks to a ring on the ground.
  if (t > A12 + 0.4) {
    const shrink = seg(A14, c.dur - 0.2);
    prop(8, 'dome', fx, gF, fz, 12 * (1 - 0.85 * shrink), 0.85 * (1 - seg(c.dur - 0.4, c.dur)), '#f4e8ff');
    if (t > A14) prop(9, 'circle', fx, gF + 0.1, fz, 12 * (1 - 0.7 * shrink), 0.9 * (1 - seg(c.dur - 0.4, c.dur)), VIOLET_A).h = 0;
  }
  if (on(A13)) act('Idle', 1, true);
  // The shots.
  if (t < A2) {
    camAt(X(-3.5, 1.5), g + 2, Z(-3.5, 1.5), X(D * 0.5), g + 1.2, Z(D * 0.5), -6);
  } else if (t < A3) {
    camAt(px - sx * 3 + qx * 2.5, up(0.9), pz - cz * 3 + qz * 2.5, fx, gF + 1, fz, -10);
  } else if (t < A4) {
    camAt(fx - sx * 2.2 + qx * 0.8, gF + 1.3, fz - cz * 2.2 + qz * 0.8, fx, gF + 1.1, fz, -12);
  } else if (t < A6) {
    camAt(px + sx * 14 + qx * 6, g0 + 3, pz + cz * 14 + qz * 6, gx, g0 + R * 0.45, gz, -2);
  } else if (t < A7) {
    camAt(gx + sx * 7, eyeY, gz + cz * 7, gx + sx * 1.4, eyeY, gz + cz * 1.4, -10);
  } else if (t < A8) {
    camAt(bowX + sx * 6 + qx * 9, g0 + 2, bowZ + cz * 6 + qz * 9, bowX, bowY, bowZ, -4);
  } else if (t < A9) {
    camAt(gx - sx * 8 + qx * 4, g0 + R * 1.2, gz - cz * 8 + qz * 4, bowX + sx * 4, bowY, bowZ + cz * 4, -4);
  } else if (t < A11) {
    camAt(fx - sx * 7 + qx * 4, gF + 1.4, fz - cz * 7 + qz * 4, fx, gF + 1.4, fz, -6);
  } else if (t < A13) {
    camAt(fx - sx * 12 + qx * 4, gF + 2, fz - cz * 12 + qz * 4, fx, gF + 3, fz, -4);
  } else {
    camAt(px - sx * 4 + qx * 2.5, up(1.2), pz - cz * 4 + qz * 2.5, fx, gF + 2, fz, -4);
  }
}
defineMove('heavenpiercer', 'Heavenpiercer', heavenpiercer, 10.1, 24, 8);
