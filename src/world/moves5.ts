/* Two special moves told again at length, as scenes of this game's own making: Colossus (the Stoneheart Staff), in
   which the caster rides a titan's brow up out of the earth and brings a fist of rock down with a swing of the staff;
   and Heavenpiercer (the Dawnstring Bow), in which one arrow opens three rings in the sky and a second is sent
   through them. See moves.ts for how a move reads. */
import { act, apart, scorch, crater, punch,
  beside, beats, camAt, card, chip, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, X, Z } from './cutaway';
import { colossusAt, colossusCrown, CROWN_Z } from './colossus';
import { boom, defineMove, gather, gy, hitFx, setBlast, shock, wham } from './moves';
import { fires, floor } from './spells';
import { REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Stoneheart Staff: Colossus.

const AMBER = '#ffb347';
const AMBER_CORE = '#fff0c8';
const LOAM = '#140c04';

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
 * climbs past the lens: a titan of stone, the foe tiny beyond it. Its one great eye opens in its brow. Close on the
 * caster, risen on that brow, a hand raised; then the wide shot of the titan with its spines of rock behind it, a red
 * light gathering in its jaws. All the while the foes hang where they were thrown, caught in its pull: rubble wheels
 * round them, and once its eye is open a red thread of its gaze holds them. Spikes of light rain down round it; the
 * jaws loose a beam that pins them in a storm of fire; then the titan raises a fist of rock over them and brings it
 * down, driving them out of the sky into the ground. The earth bursts; dust and falling rock; the field, the caster
 * down on one knee, the foes thrown out over the ground.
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
  const K9 = 10.0; // the blast loosed
  const KL = 10.6; // it lands on them
  const K11 = 11.5; // the fist rises over them
  const KS = 12.15; // and comes down
  const KH = 12.55; // driven into the ground
  const K12 = 13.93; // the earth settling
  const K13 = 14.6; // dust and falling rock
  const K14 = 14.93; // the field
  const R = 15;
  const RED = '#ff3a2a';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  // (The ground as it was: the fist breaks it, and the shots mustn't drop with it.)
  const g0 = (c.mem[0] ??= ground(c.px, c.pz));
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const D = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const fx = fx0 + sx * 8; // where they're thrown
  const fz = fz0 + cz * 8;
  const gF = (c.mem[1] ??= ground(fx, fz));
  const AH = 13;
  // Up with the blow; held there by the titan's pull (bobbing in it); driven down by the fist.
  const bob = t > K3 && t < KS ? 0.35 * Math.sin(t * 1.7) * seg(K3, K3 + 0.6) : 0;
  const slam = easeIn(seg(KS, KH));
  const fy = gF + (t < K2 ? 0 : AH * easeOut(seg(K2, K3)) * (1 - slam) + 0.4 * slam) + bob * (1 - slam);
  const rise = t < K13 ? easeOut(seg(K4 - 0.3, K5 + 0.3)) : 1 - sm(seg(K13, K14));
  dark(t < K12 ? 0.35 + 0.35 * seg(K3, K4) : 0.5 * (1 - seg(K13, c.dur)), LOAM);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < K13 ? 0.04 : 0.3);
  // The caster: the lunge, then up on the titan's brow, and down again at the end.
  const lunge = t < K2 ? 1.2 * easeOut(seg(0, K1)) : 1.2;
  // The titan under the caster's feet, facing the foe: the crown of its head right under them as it comes up.
  const tx0 = X(lunge) - sx * R * CROWN_Z;
  const tz0 = Z(lunge) - cz * R * CROWN_Z;
  const ty = lerp(g0, ground(X(lunge), Z(lunge)), seg(K13, K14)) - R * (1 - rise);
  const tdx = fx - tx0;
  const tdz = fz - tz0;
  const tfl = Math.hypot(tdx, tdz) || 1;
  const hx0 = tdx / tfl;
  const hz0 = tdz / tfl;
  // How it's bent (see colossus.ts): breathing, a little toward them; rearing back as its fist goes up; and right down
  // over the blow, from the waist and knees, before it straightens.
  const bend = t < K4 - 0.3 || t > K14 ? 0 : 0.05 * Math.sin(t * 1.3) * rise + Math.max(0, Math.min(0.2, Math.atan2(ty + R * 0.8 - fy, tfl) - 0.25)) * (1 - seg(K11, KS)) - 0.35 * sm(seg(K11, KS - 0.1)) * (1 - slam) + slam * (1 - sm(seg(KH + 0.45, K13)));
  const onTitan = (fwd: number, h: number, side = 0, on: 'head' | 'chest' = 'head') => {
    const at = colossusAt(bend, h, fwd, on);
    return { x: tx0 + (hx0 * at.z + hz0 * side) * R, y: ty + at.y * R, z: tz0 + (hz0 * at.z - hx0 * side) * R };
  };
  // (They stand on the top of its head, wherever it carries it.)
  if (t > K4 - 0.3 && t < K14) {
    const cr = colossusCrown(bend);
    const x = tx0 + hx0 * cr.z * R;
    const z = tz0 + hz0 * cr.z * R;
    stand(x, z, c.yaw, Math.max(0, ty + cr.y * R - ground(x, z)));
  } else stand(X(lunge), Z(lunge), c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  each((v, i) => {
    if (t >= KH) return;
    // (Turning slowly in its pull, not standing on air.)
    const spin = t > K2 ? 1.5 + 0.6 * Math.sin(t * 0.9 + i) : 0;
    if (i === 0) hold(v, fx, fy, fz, t > K2, spin);
    else beside(v, fx, fy, fz, 3, t > K2, spin);
  });
  // What holds them up: rubble wheels round them in the titan's pull, and once its eye is open, a red thread of its
  // gaze runs to them.
  if (t > K3 && t < KS) {
    if (Math.floor(t * 30) % 2 === 0) {
      const i = Math.floor(t * 30);
      const a = rnd(i, 30) * TAU;
      const r = 3 + rnd(i, 31) * 3;
      const sp = 5;
      card({ tile: 'debris', x: fx + Math.cos(a) * r, y: fy - 1.5 + rnd(i, 32) * 3, z: fz + Math.sin(a) * r, size: 0.6 + rnd(i, 33) * 0.8, vx: -Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: 0.6, spin: 4, life: 0.9, color: '#7a6a58', body: 1, hot: 0 });
    }
    if (Math.floor(t * 12) % 3 === 0) card({ tile: 'puff', x: fx, y: fy - 1, z: fz, size: 7, grow: 1.3, life: 0.8, face: 'camera', color: '#8a7c6c', smoke: true, alpha: 0.35 });
  }
  // (Its two eyes, where they are on the model's face.)
  const eyeAt = onTitan(0.172, 0.914);
  const eyes = [onTitan(0.18, 0.914, 0.0233), onTitan(0.18, 0.914, -0.0233)];
  const eyeX = eyeAt.x;
  const eyeY = eyeAt.y;
  const eyeZ = eyeAt.z;
  // (Near enough, and small enough, for its arms to reach round.)
  const mouth = onTitan(0.36, 0.64, 0, 'chest');
  const charging = t > K7 && t < K9 + 0.2;
  const orbR = 0.4 + 1.5 * easeIn(seg(K7, K9));
  // Its fist: from its side, up high over them, then straight down on them. (Driven in, it lies in the hole it made; and
  // stays up on the ground wherever that can't break: sunk half under, it looked buried.)
  const FR = 6.5;
  let fist: { x: number; y: number; z: number; sx: number; sz: number } | null = null;
  if (t > K11 && t < K13) {
    const lift = easeOut(seg(K11, KS));
    const sxp = tx0 - qx * R * 0.5 + sx * R * 0.3;
    const szp = tz0 - qz * R * 0.5 + cz * R * 0.3;
    fist = {
      x: lerp(lerp(sxp, fx, lift), fx, slam),
      y: t < KH ? lerp(lerp(g0 + R * 0.3, gF + AH + 14, lift), fy + FR * 0.7, slam) : ground(fx, fz) + FR * 0.62 + (gF - ground(fx, fz)) * (1 - easeOut(seg(KH, KH + 0.2))),
      z: lerp(lerp(szp, fz, lift), fz, slam),
      sx: sxp,
      sz: szp,
    };
  }
  if (t > K4 - 0.3 && t < K14) {
    const ti = propTo(0, 'titan', tx0, ty, tz0, fx, fy, fz, R, 1, RED);
    ti.h = bend;
    ti.k = t < K5 ? 0 : easeOut(seg(K5, K5 + 0.7));
    if (charging) {
      ti.m = orbR;
      ti.nx = mouth.x;
      ti.ny = mouth.y;
      ti.nz = mouth.z;
    } else if (fist && t < K12) {
      ti.m = -1;
      ti.nx = fist.x;
      ti.ny = fist.y;
      ti.nz = fist.z;
    }
  }
  // 0: the lunge; 0.33 struck white; 0.67 up into the sky.
  if (on(0)) {
    act('Unarmed_Melee_Attack_Punch_A', 0.6, true);
    lines(0.5);
    sound('dive', px, pz, 90, 1);
  }
  if (on(K1)) {
    flash(0.7);
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 2, AMBER_CORE);
    each((v) => chip(v, 0.1));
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
  // 3.33: its one eye opens.
  if (t > K6 && t < KL) {
    const a = easeOut(seg(K6, K6 + 0.5)) * (0.55 + 0.1 * Math.sin(t * 11)) * (1 - seg(KL - 0.1, KL));
    // Its gaze holds every one of them: a thread to each, from one eye and the other by turns (a thicker one from each to
    // the nearest the middle), each caught a moment after the last.
    each((v, i) => {
      const k = seg(K6 + i * 0.05, K6 + 0.25 + i * 0.05);
      if (k <= 0) return;
      const e = eyes[i % 2];
      const y = midY(v);
      const beam = propTo(16 + i, 'beam', e.x, e.y, e.z, lerp(e.x, v.x, k), lerp(e.y, y, k), lerp(e.z, v.z, k), i < 2 ? 0.16 : 0.1, a, RED);
      beam.m = i > 1 ? 1 : 0.3; // (no light of its own on the caster, who stands right over its eyes)
    });
    // (One alone is held by both.)
    if (st.c.victims.length === 1) propTo(17, 'beam', eyes[1].x, eyes[1].y, eyes[1].z, st.c.victims[0].x, midY(st.c.victims[0]), st.c.victims[0].z, 0.16, a, RED).m = 0.3;
    light(fx, fy + 1, fz, 2.5 * a, 10, 0.08, RED);
  }
  if (on(K5)) sound('portal_open', eyeX, eyeZ, 140, 1);
  // 4.33: the caster on the brow, a hand raised.
  if (on(K6)) act('Spellcast_Raise', 2, true);
  // 6.33: light gathers between its hands, before its chest.
  if (t > K7 && t <= K9) {
    const k = easeIn(seg(K7, K9));
    prop(9, 'orb', mouth.x, mouth.y, mouth.z, orbR, 0.95, RED);
    if (Math.floor(t * 20) % 2 === 0) sparks(mouth.x, mouth.y, mouth.z, 3, -4, { life: 0.5, size: 0.4, color: '#ffb0a0', fadeTo: RED, drag: 0.5, spread: 6 });
    light(mouth.x + sx * 4, mouth.y, mouth.z + cz * 4, 0.5 + 1.2 * k, 8, 0.08, RED);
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
  // 10.0: the blast loosed from its hands: it flies to them, seen from the side, and lands; a beam after it, and a storm
  // of fire where it lands.
  if (on(K9)) {
    act('Spellcast_Shoot', 0.8, true);
    shake(0.6);
    sound('boom', mouth.x, mouth.z, 160, 1);
  }
  if (t > K9 && t < KL) {
    const k = easeIn(seg(K9, KL));
    const ox = lerp(mouth.x, fx, k);
    const oy = lerp(mouth.y, fy, k);
    const oz = lerp(mouth.z, fz, k);
    prop(9, 'orb', ox, oy, oz, orbR * (1 + 0.8 * k), 0.95, RED);
    propTo(14, 'beam', mouth.x, mouth.y, mouth.z, ox, oy, oz, orbR * 0.5, 0.6, '#ffd0e0');
    light(ox, oy, oz, 3, 14, 0.08, RED);
    if (Math.floor(t * 30) % 2 === 0) sparks(ox, oy, oz, 4, 3, { life: 0.4, size: 0.5, color: '#ffb0a0', fadeTo: RED, drag: 0.5, spread: 3 });
  }
  if (on(KL)) {
    flash(0.8);
    shake(1.6);
    each((v) => chip(v, 0.15));
    sound('explosion', fx, fz, 160, 1);
  }
  if (t > KL && t < K11 + 0.3) {
    const a = 1 - seg(K11, K11 + 0.3);
    propTo(9, 'beam', mouth.x, mouth.y, mouth.z, fx, fy, fz, 2.2 * a, a, '#ffd0e0');
    beats(KL, K11, 40, (i) => {
      const x = fx + (rnd(i, 4) - 0.5) * 18;
      const z = fz + (rnd(i, 5) - 0.5) * 18;
      const y = gF + rnd(i, 6) * (AH + 6);
      card({ tile: rnd(i, 7) > 0.5 ? 'flare' : 'burst', x, y, z, size: 5 + rnd(i, 8) * 5, grow: 1.4, life: 0.7, face: 'camera', color: i % 3 ? '#ffe070' : '#fff6d0', hot: 0.8 });
    });
    // (On the ground under them, high enough to take them in: hung round them in the air, its flat underside showed.)
    prop(10, 'dome', fx, gF, fz, (AH + 5) * easeOut(seg(KL, KL + 1)), 0.5 * a, '#ffcf50');
    light(fx, fy, fz, 9, 40, 0.08, '#ffd060');
  }
  // 11.5: the titan lifts a fist of rock high over them, its own arm going up with it; 12.15 brings it down, driving
  // them into the ground.
  if (fist) {
    // (A great fist of glowing stone, knuckles leading: rising up and over, then straight down.)
    const dy = t < KS ? 1 : -1;
    propTo(12, 'fist', fist.x, fist.y, fist.z, fist.x + (t < KS ? fx - fist.sx : 0) * 0.05, fist.y + dy * 4, fist.z + (t < KS ? fz - fist.sz : 0) * 0.05, FR * 1.6, 1 - seg(K12, K13), '#e0a860');
    if (t > KS && t < KH) streak(fist.x + qx * 3, fist.y + 6, fist.z + qz * 3, fist.x + qx * 3, fist.y - 2, fist.z + qz * 3, 0.5, 0.2, AMBER_CORE);
  }
  if (on(K11)) {
    act('Spellcast_Raise', 0.7, true);
    sound('rumble', fx, fz, 150, 1);
  }
  if (on(KS)) {
    act('2H_Melee_Attack_Chop', 0.5, true);
    lines(1);
    sound('dive', fx, fz, 150, 1);
  }
  if (on(KH)) {
    flash(1);
    shake(2.2);
    wham(1.8, AMBER_CORE);
    hitFx(fx, gF + 1, fz, 4, AMBER_CORE);
    rocks(fx, gF + 0.5, fz, 26, 16, 40);
    card({ tile: 'burst', x: fx, y: gF + 2, z: fz, size: 26, grow: 1.6, life: 0.7, face: 'camera', color: AMBER_CORE, hot: 1 });
    card({ tile: 'puff', x: fx, y: gF + 3, z: fz, size: 30, grow: 1.5, life: 1.6, face: 'camera', color: '#9a8a78', smoke: true, alpha: 0.8 });
    sparks(fx, gF + 1, fz, 60, 16, { life: 1.2, size: 0.5, color: '#ffe0a0', fadeTo: AMBER, gravity: 9, drag: 0.8 });
    light(fx, gF + 4, fz, 14, 50, 0.5, AMBER);
    each((v) => {
      finish(v, 0.5);
      // (Thrown out low over the ground by the blow, not dropped from the sky.)
      fling(v, fx, fz, 9, 3.5, 0);
    });
    sound('explosion', fx, fz, 170, 1);
    sound('slam', fx, fz, 170, 1);
    sound('finisher', fx, fz, 170, 1);
    // The ground gives under it: a great crater, dug deeper as the weight goes in...
    scorch(fx, fz, 8);
    shock(fx, fz, 60, 1.1, 0, AMBER_CORE, 'puffRing');
  }
  if (on(KH + 0.12)) crater(fx, fz, 5.5);
  // ...and it breaks up in heaves all round, further out.
  for (let i = 0; i < 6; i++) if (on(KH + 0.2 + i * 0.09)) {
    const a = c.yaw + ((i * 2) % 6) * (TAU / 6) + 0.5;
    const x = fx + Math.sin(a) * (17 + (i % 3) * 2.5);
    const z = fz + Math.cos(a) * (17 + (i % 3) * 2.5);
    crater(x, z, 2.6);
    rocks(x, ground(x, z) + 0.5, z, 6, 7, 60 + i);
    card({ tile: 'puff', x, y: ground(x, z) + 1.5, z, size: 7, grow: 1.6, life: 1.1, face: 'camera', color: '#9a8a78', smoke: true, alpha: 0.6 });
    shake(0.9);
    sound('explosion', x, z, 130, 0.5);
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
    camAt(eyeX + sx * 6.5 + qx * 1.2, eyeY + 0.2, eyeZ + cz * 6.5 + qz * 1.2, eyeX, eyeY, eyeZ, -4);
  } else if (t < 6.0) {
    camAt(px + sx * 1.8 + qx * 0.5, up(0.75), pz + cz * 1.8 + qz * 0.5, px, up(0.72), pz, -18);
    key(4.5, '#ffe0d0');
  } else if (t < K7) {
    camAt(px + sx * 5 + qx * 3, up(1.2), pz + cz * 5 + qz * 3, px, up(0.6), pz, -8);
    key(4.5, '#ffe0d0');
  } else if (t < KH + 0.6) {
    // One shot from the charging to the fist, never cut: before the titan and to its side as the light grows, with the
    // foes it holds in sight; round to its side as the
    // blast flies, so it's seen to leave the hands and to land; and across to them, low, as the fist comes down.
    const w = sm(seg(K9 - 0.7, KL));
    const w2 = sm(seg(K11 - 0.3, KS));
    const span = Math.hypot(fx - tx0, fz - tz0);
    const off = span * 0.6 + 14;
    const blend = (p0: number, p1: number, p2: number) => lerp(lerp(p0, p1, w), p2, w2);
    camAt(
      blend(tx0 + sx * 24 - qx * 18, (tx0 + fx) / 2 - qx * off, fx - qx * 34 - sx * 6),
      blend(g0 + 9, g0 + 9, gF + 5),
      blend(tz0 + cz * 24 - qz * 18, (tz0 + fz) / 2 - qz * off, fz - qz * 34 - cz * 6),
      blend(lerp(tx0, fx, 0.38), (tx0 + fx) / 2, fx),
      blend(lerp(g0 + R * 0.6, fy, 0.38), lerp(g0 + R * 0.6, fy, 0.5), gF + AH * 0.6),
      blend(lerp(tz0, fz, 0.38), (tz0 + fz) / 2, fz),
      -2,
    );
  } else if (t < K14) {
    camAt(fx - qx * 26 - sx * 4, gF + 17, fz - qz * 26 - cz * 4, fx, gF + 3, fz, 4);
  } else {
    // Over the caster, high enough to look down into the hole the fist made.
    const cx = px - sx * 6 + qx * 4;
    const cz2 = pz - cz * 6 + qz * 4;
    camAt(cx, Math.max(ground(px, pz), ground(cx, cz2)) + 5.5, cz2, lerp(px, fx, 0.6), lerp(ground(px, pz), ground(fx, fz), 0.6) + 0.5, lerp(pz, fz, 0.6), 6);
  }
}
defineMove('colossus', 'Colossus', colossus, 15.9, 20, 11);
setBlast('colossus', 38);

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: Heavenpiercer.

const NIGHT = '#0c0a14';


const VIOLET_A = '#b06aff';
const VIOLET_A_CORE = '#f2e4ff';
/** Thrown off their feet by the arrow, and hung there. */
const TOSSED: Partial<Stance> = { lean: -0.45, r: [-0.75, 0.6, 0.25], l: [0.75, 0.5, 0.35], rf: [-0.45, -0.7, 0.5], lf: [0.4, -0.45, 0.8], hang: 1, nod: -0.4 };

/**
 * Heavenpiercer (10 s). The archer stands off from the foe; an aura flares round them and settles. Violet flame
 * climbs round the archer and takes shape: a spirit warrior of light, its eyes burning, close. It draws a bow as tall
 * as a tower, and holds, the light going out of the world. It looses: the bow kicks, and the arrow is across the field
 * at once, a line of light left hanging behind it. It strikes: the ground breaks round it and they're thrown off their
 * feet, and hang there for a breath while its light winds in. Then all of it goes off at once, under the spirit's
 * eye; a dome of it over the field with the archer in front, that thins away into the air.
 */
function heavenpiercer() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = VIOLET_A;
  c.core = VIOLET_A_CORE;
  // (Fewer, longer shots: it had cut every half second, and the dark fire on the foe told nothing.)
  const A1 = 0.33; // the aura flares
  const A4 = 1.6; // violet flame climbs round the archer
  const A5 = 1.93; // the spirit takes shape
  const A6 = 3.3; // its eyes, close
  const A7 = 4.1; // it draws (one long shot, swinging up behind it)
  const A8 = 5.0; // the arrow nocked
  const A9 = 5.9; // it looses
  // (It had crept off the string, gathering speed, and lay in the ground most of half a second before anything came of
  // it; and the blast was two middling ones. Now: gone at once, a blow where it lands, a breath, and one blast.)
  const A10 = 6.06; // it strikes
  const CUT = A10 + 0.1; // close on where it stands
  const A11 = 6.75; // the blast
  const A13 = 7.95; // the dome
  const A14 = 8.6; // it fades, swelling a little, into the air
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
  const held = seg(A9 - 0.55, A9 - 0.05);
  dark(t < A9 ? 0.3 + 0.45 * seg(A1, A4) + 0.13 * held : t < A11 ? 0.55 + 0.33 * seg(A10 + 0.1, A11 - 0.05) : 0.6 * (1 - seg(A13, c.dur)), NIGHT);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(t < A13 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  each((v, i) => {
    if (t >= A11) return;
    if (t < A10) return hold(v, v.hx, v.hy, v.hz, false, t > A4 ? 0.3 : 0);
    // Struck off their feet, out from it, and there they hang (the last of the rise all but stopped).
    const k = 1 - Math.pow(1 - seg(A10, A11), 4);
    const a = Math.atan2(v.hx - fx, v.hz - fz) + (i ? 0 : c.yaw);
    const out = (i ? 1.1 : 1.6) * k;
    hold(v, v.hx + Math.sin(a) * out, v.hy + (1.2 + 0.45 * (i % 3)) * k, v.hz + Math.cos(a) * out);
    v.stance = { ...REST, ...TOSSED };
  });
  // The spirit stands behind the archer, facing the foe.
  const gx = px - sx * 3;
  const gz = pz - cz * 3;
  const gG = ground(gx, gz);
  if (on(0)) {
    act('Idle', A1, true);
    sound('charge', px, pz, 90, 1);
  }
  // 0.33: the aura flares and settles.
  if (on(A1)) {
    act('Spellcast_Raise', 1.2, true);
    // (The aura on the ground at their feet, in the spirit's violet: no ball of light over them.)
    floor('ring', px, pz, 3.4, 0.6, { color: VIOLET_A, grow: 1.6 });
    sound('cast_light', px, pz, 100, 1);
  }
  if (t > A1 && t < A4 && Math.floor(t * 12) % 2 === 0) floor('ripples', px, pz, 2.4 * (1 - 0.5 * seg(A1 + 0.6, A4)), 0.5, { grow: 0.5, color: VIOLET_A, hot: 0.5 });
  // 3.0: violet flame breaks out of the ground round the archer; 3.33 the spirit rises out of it and stays.
  // (The fire keeps to the ground it burns on, a ring the spirit comes up through, and dies down once it stands: the
  // flames don't climb with it.)
  if (t > A4 && t < A6 + 0.4) beats(A4, A6 + 0.4, 44, (i) => {
    const a = rnd(i, 3) * TAU;
    const r = 2.5 + rnd(i, 4) * 2.5;
    const x = gx + Math.cos(a) * r;
    const z = gz + Math.sin(a) * r;
    const k = 1 - 0.6 * seg(A5, A6 + 0.4);
    card({ tile: 'flame', x, y: ground(x, z), z, size: (2 + rnd(i, 5) * 1.6) * k, tall: 1.4, grow: 1.1, life: 0.6, face: 'stand', color: i % 3 ? VIOLET_A : VIOLET_A_CORE, hot: 0.8 });
  });
  if (t > A4 && t < A6 + 0.6) beats(A4, A6 + 0.6, 6, () => floor('ring', gx, gz, 6, 0.5, { color: VIOLET_A, grow: 1.2, hot: 0.6 }));
  if (on(A4)) {
    each((v) => chip(v, 0.1));
    shake(0.6);
    sound('cast_fire', px, pz, 120, 1);
  }
  const rise = easeOut(seg(A4 + 0.2, A6));
  // It takes aim: the bow up, the string drawn to its chin, held; and let go, the string humming.
  const aiming = sm(seg(A7, A7 + 0.55)) * (1 - sm(seg(A11 + 0.3, A11 + 1)));
  if (t > A4 + 0.2 && t < A11 + 1.1) {
    // (Thrown back a step by its own shot; and gone into the light once that has done its work.)
    const kick = t < A9 ? 0 : 1.3 * easeOut(seg(A9, A9 + 0.05)) * Math.exp(-(t - A9) * 5);
    const sp = propTo(0, 'giant', gx - sx * kick, gG - R * 0.95 * (1 - rise), gz - cz * kick, fx, gF + 1, fz, R, 0.85 * sm(seg(A4 + 0.2, A4 + 0.6)) * (1 - sm(seg(A11 + 0.45, A11 + 1.1))), VIOLET_A);
    sp.k = aiming;
    sp.m = t < A9 ? 0.25 + 0.75 * sm(seg(A7 + 0.4, A8 + 0.25)) - 0.015 * held * (1 + Math.sin(t * 90)) : 0.16 * Math.cos((t - A9) * 60) * Math.exp(-(t - A9) * 9);
    sp.h = t < A9 ? 0 : easeOut(seg(A9, A9 + 0.07));
  }
  if (on(A5)) sound('appear', gx, gz, 140, 1);
  // 4.33: it draws a bow as tall as a tower; 5.0 the arrow nocked, a ring of light at the bow.
  // The arrow: nocked at its drawing hand, over the bow, and pointing straight at the foe (where the archer as drawn has
  // it: see giant in props3.ts), so what it looses flies down the very line it aimed along.
  const LONG = 6.4;
  const from = c.aim ?? { x: gx + sx * R * 0.1, y: gG + R * 0.75, z: gz + cz * R * 0.1, dx: 0, dy: 0, dz: 0 };
  const afar = Math.hypot(fx - from.x, gF + 1 - from.y, fz - from.z) || 1;
  // (Its nock leaves the string where that was drawn to, along the line it was aimed: kept, as the string springs back.)
  if (t < A9) c.mem = [from.x, from.y, from.z, (fx - from.x) / afar, (gF + 1 - from.y) / afar, (fz - from.z) / afar];
  const ux = c.mem[3] ?? sx;
  const uy = c.mem[4] ?? 0;
  const uz = c.mem[5] ?? cz;
  const nx = c.mem[0] ?? from.x;
  const ny = c.mem[1] ?? from.y;
  const nz = c.mem[2] ?? from.z;
  const tipX = nx + ux * LONG;
  const tipY = ny + uy * LONG;
  const tipZ = nz + uz * LONG;
  const bowX = nx + ux * LONG * 0.7;
  const bowZ = nz + uz * LONG * 0.7;
  if (on(A7)) {
    act('Ranged_Bow_Draw', 1.3, true);
    sound('bow', gx, gz, 140, 1);
  }
  if (t > A7 + 0.35 && t < A9) {
    const k = easeOut(seg(A7 + 0.35, A7 + 0.7));
    // (Along the way the bow points while it's coming up; dead on them once it's there.)
    const on = aiming;
    const ax = lerp(from.dx, ux, on);
    const ay = lerp(from.dy, uy, on);
    const az = lerp(from.dz, uz, on);
    propTo(2, 'arrow', from.x + ax * LONG, from.y + ay * LONG, from.z + az * LONG, from.x + ax * 99, from.y + ay * 99, from.z + az * 99, 0.34, k, VIOLET_A_CORE).h = LONG;
    st.c.props[2].m = 1;
    // Light gathers at its point.
    if (t > A8 && Math.floor(t * 20) % 2 === 0) gather(tipX, tipY, tipZ, 3, 6, 0.3, Math.floor(t * 20), VIOLET_A);
    if (t > A8) card({ tile: 'flare', x: tipX, y: tipY, z: tipZ, size: 1 + 2 * seg(A8, A9), life: 0.06, face: 'camera', color: VIOLET_A, hot: 1 });
    light(tipX, tipY, tipZ, 2 + 3 * seg(A8, A9), 12, 0.08, VIOLET_A);
  }
  if (on(A8)) sound('charge', bowX, bowZ, 140, 1);
  // Where it goes into the ground: on through the one it was aimed at.
  const on1 = Math.min(3, 1.4 / Math.max(0.2, -uy));
  const lx = fx + ux * on1;
  const lz = fz + uz * on1;
  // (Its shaft clear of the land behind it: on a hillside it had gone in along its whole length.)
  let ly = ground(lx, lz) - 0.5;
  for (const f of [0.3, 0.6, 0.95]) ly = Math.max(ly, ground(lx - ux * LONG * f, lz - uz * LONG * f) + 0.35 + uy * LONG * f);
  // 5.9: it looses. The bow kicks, the air bursts off it in rings, the ground under the spirit jumps.
  if (on(A9)) {
    act('Ranged_Bow_Release', 0.6, true);
    flash(0.4);
    shake(1.5);
    punch(1);
    lines(1);
    card({ tile: 'flare', x: tipX, y: tipY, z: tipZ, size: 4.5, grow: 1.5, life: 0.1, face: 'camera', color: VIOLET_A, hot: 1 });
    card({ tile: 'spikes', x: tipX, y: tipY, z: tipZ, size: 3.4, grow: 2.2, life: 0.12, face: 'camera', color: VIOLET_A, hot: 1 });
    sparks(tipX, tipY, tipZ, 26, 18, { life: 0.5, size: 0.22, color: VIOLET_A_CORE, fadeTo: VIOLET_A, drag: 3 });
    shock(gx, gz, 30, 0.6, 0, VIOLET_A_CORE);
    light(tipX, tipY, tipZ, 12, 40, 0.25, VIOLET_A);
    sound('bow', bowX, bowZ, 170, 1);
    sound('swing_heavy', bowX, bowZ, 170, 1);
    sound('thunder', bowX, bowZ, 170, 1);
  }
  if (t > A9 && t < A9 + 0.45) {
    const k = seg(A9, A9 + 0.45);
    const n = 2 + 9 * easeOut(k);
    propTo(3, 'gale', tipX, tipY, tipZ, tipX + ux * n, tipY + uy * n, tipZ + uz * n, 3 + 5 * easeOut(k), 0.95 * (1 - k * k), VIOLET_A_CORE).k = 0.7;
  }
  if (t > A9 && t < A11) {
    // (Full speed off the string, a touch slower at the far end: nothing about it gathers way.)
    const k = seg(A9, A10);
    const x = lerp(tipX, lx, k);
    const y = lerp(tipY, ly, k);
    const z = lerp(tipZ, lz, k);
    const q = t < A10 ? 0 : 0.09 * Math.sin((t - A10) * 70) * Math.exp(-(t - A10) * 7);
    propTo(2, 'arrow', x, y, z, x + ux + qx * q, y + uy + q, z + uz + qz * q, 0.4, 1, VIOLET_A_CORE).h = LONG;
    // (Its trail, as long again behind it, only once that much way is behind it: never back through the archer.)
    st.c.props[2].m = t < A10 ? 1 - Math.max(0, Math.min(1, (Math.hypot(x - tipX, y - tipY, z - tipZ) - LONG * 1.25) / 3)) : 1;
    // The line it took, left burning in the air.
    const w = 1 - seg(A10, A10 + 0.45);
    if (w > 0) propTo(4, 'beam', tipX, tipY, tipZ, x, y, z, 0.14 + 0.5 * w * w, w, VIOLET_A);
    // (And lit along its length where it stands.)
    if (t > A10) propTo(19, 'beam', x - ux * LONG, y - uy * LONG, z - uz * LONG, x, y, z, 0.16 + 0.1 * seg(A10, A11), 0.9, VIOLET_A);
  }
  // 6.06: it strikes. The ground breaks round it, they leave their feet.
  if (on(A10)) {
    wham(1.3);
    shake(2);
    each((v) => {
      chip(v, 0.2);
      hitFx(v.hx, v.hy + 1, v.hz, 2.4);
    });
    boom(lx, ly + 1, lz, 7, VIOLET_A);
    crater(lx, lz, 3.6);
    rocks(lx, ly + 1, lz, 16, 9, 31);
    shock(lx, lz, 26, 0.55, 0, VIOLET_A_CORE);
    shock(lx, lz, 16, 0.8, 0.06, '#cbb79a', 'ring');
    light(lx, ly + 3, lz, 20, 40, 0.5, VIOLET_A);
    sound('slam', lx, lz, 170, 1);
    sound('hit_heavy', lx, lz, 170, 1);
    sound('thunder', lx, lz, 170, 1);
  }
  if (t > A10 && t < A11) {
    // Slabs of the ground stood up round it.
    const up2 = easeOut(seg(A10, A10 + 0.1));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + rnd(i, 41) * 0.6;
      const r = 2.5 + rnd(i, 42) * 0.9;
      const x = lx + Math.sin(a) * r;
      const z = lz + Math.cos(a) * r;
      propTo(12 + i, 'crag', x, ground(x, z) - 0.25, z, x + Math.sin(a), 0, z + Math.cos(a), 0.6 + rnd(i, 43) * 0.5, 1, '#8a7c66').h = (0.8 + rnd(i, 44) * 1.2) * up2;
    }
    // The breath: its light winds in to it, tighter and faster, and the dark closes in.
    const k = seg(A10 + 0.12, A11);
    if (k > 0) for (let i = 0; i < 4; i++) {
      const s = 7 * k + 9 * k * k + i * 1.57;
      const r = lerp(6.5 - i * 0.6, 0.7, easeIn(k));
      const y = ly + 0.9 + i * 0.75;
      ribbon(5 + i, lx, y, lz, lx + Math.cos(s) * r, y, lz + Math.sin(s) * r, 3.4, lerp(0.5, 0.2, k), Math.min(1, k * 6), i % 2 ? VIOLET_A : VIOLET_A_CORE);
    }
    if (k > 0 && Math.floor(t * 24) !== Math.floor((t - st.dt) * 24)) gather(lx, ly + 1.4, lz, 7, 9, 0.28, Math.floor(t * 24), VIOLET_A);
    card({ tile: 'flare', x: lx, y: ly + 1.2, z: lz, size: 1 + 3.5 * k * k, life: 0.06, face: 'camera', color: VIOLET_A_CORE, hot: 1 });
    light(lx, ly + 2, lz, 3 + 9 * k * k, 16, 0.08, VIOLET_A);
  }
  if (on(A10 + 0.14)) sound('charge', lx, lz, 160, 1);
  // 6.75: all of it goes off at once.
  if (on(A11)) {
    flash(1);
    wham(2);
    shake(2.4);
    lines(1);
    card({ tile: 'column', x: fx, y: gF, z: fz, size: 7, tall: 60, life: 1.1, face: 'stand', hot: 1, color: VIOLET_A_CORE });
    card({ tile: 'column', x: fx, y: gF, z: fz, size: 15, tall: 60, life: 1.4, face: 'stand', hot: 0.6, color: VIOLET_A, alpha: 0.6 });
    boom(fx, gF + 3, fz, 26, VIOLET_A);
    shock(fx, fz, 80, 1.3, 0, VIOLET_A_CORE);
    shock(fx, fz, 56, 1.1, 0.12, VIOLET_A, 'ring');
    shock(fx, fz, 70, 1.4, 0.32, VIOLET_A, 'ring');
    scorch(fx, fz, 7);
    rocks(fx, gF + 1, fz, 26, 17, 51);
    floor('ragged', fx, fz, 22, c.dur - A11, { grow: 1.2, color: VIOLET_A, hot: 1 });
    fires(fx, fz, 12, 26, 17, 4, 0.9, VIOLET_A);
    light(fx, gF + 8, fz, 30, 90, 1.6, '#e8d0ff');
    each((v, i) => {
      finish(v, 0.5);
      fling(v, fx, fz, 13 + (i % 3) * 3, 15 + (i % 2) * 3, 0.15);
    });
    sound('finisher', fx, fz, 180, 1);
    sound('explosion', fx, fz, 180, 1);
  }
  if (t > A11 && t < A13) shake(1.1 * Math.pow(1 - seg(A11, A13), 2));
  if (t > A11 && t < A11 + 1) {
    const k = seg(A11, A11 + 1);
    propTo(9, 'beam', fx, gF, fz, fx, gF + 70, fz, 4.5 * (1 - k * k), 1 - k, '#e8d0ff');
  }
  // It throws a dome over the field; 8.6 it thins away into the air, swelling a little as it goes, and its rim on the ground
  // with it (it had shrunk to nothing, which read as being sucked back in).
  if (t > A11 + 0.04) {
    const go = sm(seg(A14, c.dur - 0.1));
    const swell = 1 - Math.pow(1 - seg(A11, A11 + 0.5), 3);
    prop(10, 'dome', fx, gF, fz, 2 + 10 * swell + 2.5 * go, 0.85 * (1 - go), '#f4e8ff');
    if (t > A13) prop(11, 'circle', fx, gF + 0.1, fz, 12 + 4 * go, 0.9 * sm(seg(A13, A13 + 0.3)) * (1 - go), VIOLET_A).h = 0;
  }
  if (on(A13)) act('Idle', 1, true);
  // The shots.
  if (t < A4) {
    // The caster, the aura rising round them (a slow push in).
    const k = sm(seg(0, A4));
    camAt(X(lerp(-3.5, -2.8, k), 1.5), g + 2, Z(lerp(-3.5, -2.8, k), 1.5), X(D * 0.5), g + 1.2, Z(D * 0.5), -6);
  } else if (t < A6) {
    // Wide, from in front: the spirit rising up behind them (drifting up with it).
    const k = sm(seg(A4, A6));
    camAt(px + sx * 14 + qx * 6, g0 + lerp(2.5, 5, k), pz + cz * 14 + qz * 6, gx, g0 + R * lerp(0.35, 0.6, k), gz, -2);
  } else if (t < A7) {
    // Its face, close, easing in.
    const k = sm(seg(A6, A7));
    const faceY = gG + R * 0.85;
    camAt(gx + sx * lerp(8, 6, k) + qx * 1.2, faceY - 0.6, gz + cz * lerp(8, 6, k) + qz * 1.2, gx + sx * 1.2, faceY, gz + cz * 1.2, -10);
  } else if (t < CUT) {
    // One shot from the draw to the arrow's landing: beside it, its bow side, as the string comes back; then up and
    // back a little on that same side, nothing between the lens and the arrow, till those it's aimed at are in the
    // picture too; and held there as it looses: hand, bow and foe in one line.
    const k = sm(seg(A8 - 0.4, A9 - 0.15));
    const midY2 = gG + R * 0.78;
    camAt(
      lerp(gx + sx * 11 - qx * 11, gx - sx * 2.5 - qx * 16, k),
      lerp(midY2 - 1, gG + R * 1.05, k),
      lerp(gz + cz * 11 - qz * 11, gz - cz * 2.5 - qz * 16, k),
      lerp(gx + sx * 2, lerp(gx, fx, 0.48), k),
      lerp(midY2 - 0.5, gG + R * 0.5, k),
      lerp(gz + cz * 2, lerp(gz, fz, 0.48), k),
      // (Creeping in as it holds; knocked wide by the shot.)
      lerp(-2, 8, k) - 5 * held * (t < A9 ? 1 : 0) + (t < A9 ? 0 : 7 * Math.exp(-(t - A9) * 9)),
    );
  } else if (t < A11) {
    // Low and close, on the same side: the arrow standing in the broken ground, them hung in the air round it.
    const k = seg(CUT, A11);
    const d = lerp(10.6, 8.8, easeOut(k));
    const x = lx - qx * d + sx * 3.4;
    const z = lz - qz * d + cz * 3.4;
    camAt(x, Math.max(ly + 3.6, ground(x, z) + 1.6), z, lx - sx * 0.8, ly + 2.3, lz - cz * 0.8, lerp(4, -4, k));
  } else if (t < A13) {
    // Wide, from the side still: the blast, and the spirit that sent it standing over it in its light (behind the
    // spirit, as this was, its cloak hid the whole of it).
    const k = 1 - Math.pow(1 - seg(A11, A11 + 0.7), 3);
    const d = lerp(20, 29, k) + 1.5 * seg(A11 + 0.7, A13);
    const mx = lerp(gx, fx, 0.66);
    const mz = lerp(gz, fz, 0.66);
    const x = mx - qx * d + sx * 5;
    const z = mz - qz * d + cz * 5;
    camAt(x, Math.max(gF + lerp(6, 12, k), ground(x, z) + 6), z, mx, gF + lerp(4, 5.5, k), mz, 2);
  } else {
    camAt(px - sx * 4 + qx * 2.5, up(1.2), pz - cz * 4 + qz * 2.5, fx, gF + 2, fz, -4);
  }
}
defineMove('heavenpiercer', 'Heavenpiercer', heavenpiercer, 10.0, 24, 11);
setBlast('heavenpiercer', 40);
