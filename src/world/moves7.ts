/* The scythe's Crimson Requiem, a scene of this game's own making with the caster in it throughout, and the blitz other
   moves borrow. (The Demon Sword's Blood Eclipse is in eclipse.ts.) See moves.ts for how a move reads. */
import { act, apart, march,
  AX, AZ, beats, blaze, bolt, bonus, impact, camAt, card, chip, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, streak, stand, tumble, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, hitFx, setBlast, setDuel, shock, wham } from './moves';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: Crimson Requiem.

const CRIMSON = '#ff2a4a';
const CRIMSON_CORE = '#ffd6de';
const WINE = '#16020a';

/** Petals of red thrown off a point. */
const petals = (x: number, y: number, z: number, n: number, speed: number, life = 1.2) => sparks(x, y, z, n, speed, { life, size: 0.28, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 3, drag: 1.4 });

/**
 * Crimson Requiem, cut to the timing of its reference clip, beat for beat. A dash in with a low sweep that puts the
 * foe down; the scythe stood upright in a swirl of petals; a rising cut, a cut all the way round them, two low cuts,
 * a wide one, a dash through them and a cross on the way back. Red gathers on them and bursts. A blow from overhead
 * and a shaft of light from the sky takes them up; the reaper goes after them, turning in the air, then drops back and
 * sends a storm of cuts up into the sky until they break. A walk away, and a last look with a pillar of red behind.
 *
 * It's a duel: fought against one, felt by one, and worth three times what the others are to each they catch. The great
 * go up into the sky with the rest, and come down harder.
 */
function harvest() {
  const c = st.c;
  const t = st.t;
  c.color = CRIMSON;
  c.core = CRIMSON_CORE;
  const H1 = 0.55; // the dash ends beside them
  const H2 = 0.95; // a rising cut
  const H3 = 1.1; // a cut all the way round
  const H4 = 1.45; // two low cuts
  const H5 = 1.8; // a wide cut
  const H6 = 1.95; // through them
  const H7 = 2.3; // the cross, on the way back
  const H8 = 2.85; // red gathers on them
  const H9 = 3.2; // and bursts
  const H10 = 3.55; // from overhead
  const H11 = 3.95; // the light from the sky takes them up
  const H12 = 4.3; // after them
  const H13 = 4.85; // turning in the air
  const H14 = 5.55; // back down
  const H15 = 5.8; // the storm of cuts
  const H16 = 6.7; // they break
  const H17 = 7.15; // walking away
  const H18 = 8.85; // the last look
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gf = ground(fx, fz);
  // (Against the great, everything stands further off, and lands higher up.)
  const size = f0?.u.def.scale ?? 1;
  const L = 1 + Math.max(0, size - 1.4) * 0.6;
  const M = 0.9 * (size > 1.4 ? size : 1);
  const aX = fx - sx * 1.7 * L; // where the dash ends
  const aZ = fz - cz * 1.7 * L;
  const bX = fx + sx * 1.9 * L; // the far side
  const bZ = fz + cz * 1.9 * L;
  const a0 = Math.atan2(aX - fx, aZ - fz);
  // How high the foe is.
  const fy =
    t < H2 ? gf + 0.15
    : t < H6 ? gf + 1.3 * easeOut(seg(H2, H2 + 0.2))
    : t < H11 ? gf + 1.3 + 0.9 * easeOut(seg(H6, H6 + 0.2))
    : t < H13 ? gf + 2.2 + 8.8 * easeOut(seg(H11, H13))
    : gf + 11 + 1.2 * seg(H13, H16);
  const fly = Math.max(0, fy - gf);
  dark(
    t < H8 ? 0.82 * sm(seg(0, 0.4))
    : t < H10 ? 0.78
    : t < H16 ? 0.86
    : t < H18 ? lerp(0.86, 0.45, seg(H16, H17 + 0.6))
    : 0.7,
    t >= H10 && t < H16 ? '#05081a' : WINE,
  );
  if (t > 0.25 && t < c.dur - 0.06) apart();
  blaze(t < H16 ? 1 : 1 - seg(H16, H17));
  slow(t < H16 ? 0.03 : lerp(0.12, 0.6, seg(H16 + 0.3, c.dur)));

  // Where the reaper is.
  let ang = a0;
  if (t < H1) stand(lerp(c.px, aX, easeOut(seg(0.05, H1))), lerp(c.pz, aZ, easeOut(seg(0.05, H1))), c.yaw);
  else if (t < H3) stand(aX, aZ, c.yaw);
  else if (t < H3 + 0.34) {
    ang = a0 + TAU * sm(seg(H3, H3 + 0.34));
    stand(fx + Math.sin(ang) * 1.7 * L, fz + Math.cos(ang) * 1.7 * L, ang + Math.PI);
  } else if (t < H6) stand(aX, aZ, c.yaw);
  else if (t < H6 + 0.2) {
    const k = easeOut(seg(H6, H6 + 0.2));
    stand(lerp(aX, bX, k), lerp(aZ, bZ, k), c.yaw);
  } else if (t < H12) stand(bX, bZ, t < H6 + 0.3 ? c.yaw : c.yaw + Math.PI);
  else if (t < H14) {
    const k = easeOut(seg(H12, H12 + 0.55));
    stand(lerp(bX, fx + sx * 1.3 * L, k), lerp(bZ, fz + cz * 1.3 * L, k), c.yaw + Math.PI, Math.max(0, fly - 2.1 + M) * k);
    if (t > H13) tumble(easeIn(seg(H13, H14)) * TAU * 3);
  } else if (t < H17) {
    const k = easeIn(seg(H14, H14 + 0.14));
    stand(lerp(fx + sx * 1.3 * L, bX, k), lerp(fz + cz * 1.3 * L, bZ, k), c.yaw + Math.PI, (fly - 2.1 + M) * (1 - k));
  } else {
    const w = 1.3 * Math.min(t, H18) - 1.3 * H17;
    stand(bX + sx * w, bZ + cz * w, c.yaw);
  }
  const px = st.p.x;
  const pz = st.p.z;
  const g = ground(px, pz);

  // The foe.
  const FALL = H16 + 0.6; // (one of the great comes down here, well behind the reaper's back)
  each((v) => {
    // (Struck this often, the flash of each blow would keep them white all through it.)
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (t >= H16 && (!v.big || t > FALL + 0.1)) return;
    const k = seg(H16, FALL);
    const jolt = t > H15 && t < H16 ? (rnd(Math.floor(t * 20), 4) - 0.5) * 0.3 : 0;
    const x = fx + jolt - sx * 9 * k;
    const z = fz - cz * 9 * k;
    const y = Math.max(ground(x, z), fy - (fy - ground(x, z)) * easeIn(k));
    hold(v, x, y, z, t > 0.45 && t < H2, v.big ? 0 : t > H2 ? 0.6 + (t > H13 ? 3 : 0) : 0);
    if (v.big) Object.assign(v, { held: t < FALL, flat: false, x, y, z });
    if (v.big && on(FALL)) {
      v.u.y = ground(x, z);
      shock(x, z, 12, 0.5, 0, CRIMSON, 'ring');
      shake(1);
      sound('slam', x, z, 130, 1);
    }
  });
  const hitFoe = (k: number, size = 2) => {
    if (f0) chip(f0, k);
    hitFx(fx, fy + M, fz, size, CRIMSON_CORE);
    petals(fx, fy + M, fz, 18, 8);
    sound('hit', fx, fz, 100, 1);
  };

  const T_FIRST = 0.45;
  // A pillar of red far off behind them; behind the reaper at the end.
  if (t < H8) prop(15, 'pillar', AX(30), ground(AX(30), AZ(30)), AZ(30), 4, 0.6, CRIMSON).h = 60;
  else if (t > H18) prop(15, 'pillar', px - sx * 14, ground(px - sx * 14, pz - cz * 14), pz - cz * 14, 3.5, 0.75 * seg(H18, H18 + 0.3), CRIMSON).h = 60;

  // The dash: a low sweep along the ground that puts them down.
  if (on(0)) {
    act('Running_B', 0.4, true);
    sound('cast_whoosh', c.px, c.pz, 90, 1);
  }
  if (t < H1 && Math.floor(t * 30) % 2 === 0) sparks(px, g + 0.2, pz, 4, 3, { life: 0.5, size: 0.24, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 2, drag: 1.2 });
  if (on(0.3)) {
    act('2H_Melee_Attack_Slice', 0.5, true);
    streak(c.px, g0 + 0.35, c.pz, aX + sx * 1.2, gf + 0.35, aZ + cz * 1.2, 0.3, 0.8, CRIMSON);
    sound('swing_heavy', aX, aZ, 100, 1);
  }
  if (t > 0.3 && t < H1 + 0.5) ribbon(3, aX, gf + 0.45, aZ, aX + sx * 2.1, gf + 0.45, aZ + cz * 2.1, -3.6 * easeOut(seg(0.3, 0.45)), 0.55, 1 - seg(H1, H1 + 0.5), CRIMSON_CORE);
  if (on(T_FIRST)) hitFoe(0.05);
  // Straight on: the scythe twirled round once to wind up the next cut, petals turning off it (no dead stop).
  if (on(H1)) {
    act('2H_Melee_Attack_Spin', H2 - H1, true);
    sound('swing', aX, aZ, 80, 0.8);
  }
  if (t > H1 && t < H2 + 0.2) ribbon(7, aX, gf + 1, aZ, aX + sx * 1.8, gf + 1.1, aZ + cz * 1.8, -TAU * easeOut(seg(H1, H2)), 0.5, 1 - seg(H2, H2 + 0.2), CRIMSON);
  if (t > H1 && t < H2) beats(H1, H2, 10, (i) => {
    const q = i * 1.3;
    petals(aX + Math.sin(q) * 1.3, gf + 0.3 + i * 0.12, aZ + Math.cos(q) * 1.3, 8, 2.5, 1);
  });
  // The rising cut.
  if (on(H2)) {
    act('2H_Melee_Attack_Slice', 0.3, true);
    hitFoe(0.05);
    card({ tile: 'flare', x: fx, y: gf + 1.4, z: fz, size: 4, life: 0.16, hot: 1, color: CRIMSON_CORE });
    sound('swing_heavy', aX, aZ, 100, 1);
  }
  if (t > H2 && t < H2 + 0.7) ribbon(4, fx, gf + 1.2, fz, fx - sx * 0.6, gf + 3.4, fz - cz * 0.6, -3.2 * easeOut(seg(H2, H2 + 0.12)), 0.7, 1 - seg(H2 + 0.3, H2 + 0.7), CRIMSON_CORE, cz, 0.3, -sx);
  // All the way round.
  if (on(H3)) {
    act('2H_Melee_Attack_Spin', 0.36, true);
    sound('cast_whoosh', fx, fz, 100, 1);
  }
  if (t > H3 && t < H4 + 0.4) {
    const run = Math.min(TAU * 0.96, (t < H3 + 0.34 ? ang : a0 + TAU) - a0);
    const hx = fx + Math.sin(a0 + run) * 1.9 * L;
    const hz = fz + Math.cos(a0 + run) * 1.9 * L;
    ribbon(5, fx, gf + 1.1, fz, hx, gf + 1.1, hz, run, 0.55, 1 - seg(H4, H4 + 0.4), CRIMSON);
  }
  if (on(H3 + 0.17)) hitFoe(0.05);
  // Two low cuts, then a wide one.
  for (let j = 0; j < 2; j++) {
    if (on(H4 + j * 0.13)) {
      act(j ? '2H_Melee_Attack_Slice' : '2H_Melee_Attack_Spin', 0.2, true);
      const y = gf + 0.7 + j * 0.45;
      streak(fx - cz * 3.2, y, fz + sx * 3.2, fx + cz * 3.2, y + 0.3, fz - sx * 3.2, 0.28, 0.45, j ? CRIMSON_CORE : CRIMSON);
      hitFoe(0.04, 1.5);
      sound('swing', fx, fz, 90, 1);
    }
  }
  if (on(H5)) {
    act('2H_Melee_Attack_Slice', 0.25, true);
    hitFoe(0.05, 3);
    card({ tile: 'flare', x: fx, y: gf + 1.3, z: fz, size: 6, life: 0.2, hot: 1, color: CRIMSON_CORE });
    flash(0.25);
    lines(0.6);
  }
  if (t > H5 && t < H5 + 0.55) ribbon(6, aX, gf + 1.1, aZ, aX + sx * 3.1 - cz * 1.2, gf + 1.3, aZ + cz * 3.1 + sx * 1.2, 2.8 * easeOut(seg(H5, H5 + 0.1)), 0.8, 1 - seg(H5 + 0.2, H5 + 0.55), CRIMSON_CORE);
  // Through them; a spike of red goes up where they stand.
  if (on(H6)) {
    act('2H_Melee_Attack_Stab', 0.3, true);
    streak(aX, gf + 0.9, aZ, bX, gf + 0.9, bZ, 0.35, 0.5, CRIMSON_CORE);
    card({ tile: 'column', x: fx, y: gf, z: fz, size: 1.6, tall: 5, life: 0.5, face: 'stand', hot: 1, color: CRIMSON_CORE });
    hitFoe(0.05);
    sound('dive', fx, fz, 100, 1);
  }
  // The cross, on the way back.
  if (on(H7)) {
    act('2H_Melee_Attack_Chop', 0.4, true);
    const y = fy + M;
    streak(fx - cz * 2.6, y + 2, fz + sx * 2.6, fx + cz * 2.6, y - 2, fz - sx * 2.6, 0.35, 0.6, CRIMSON_CORE);
    streak(fx + cz * 2.6, y + 2, fz - sx * 2.6, fx - cz * 2.6, y - 2, fz + sx * 2.6, 0.35, 0.6, CRIMSON_CORE);
    card({ tile: 'cross', x: fx, y, z: fz, size: 6, life: 0.4, hot: 1, color: CRIMSON_CORE });
    card({ tile: 'flare', x: fx, y, z: fz, size: 9, life: 0.25, hot: 1, color: CRIMSON_CORE });
    wham(0.7, CRIMSON_CORE);
    hitFoe(0.06, 3);
    sound('clang_big', fx, fz, 110, 1);
  }
  // Red gathers on them, and bursts.
  if (t > H8 && t < H9) {
    prop(7, 'void', fx, fy + M, fz, 0.3 + 0.8 * seg(H8, H9), 1);
    if (Math.floor(t * 30) % 3 === 0) gather(fx, fy + M, fz, 3, 10, 0.3, Math.floor(t * 30), CRIMSON);
  }
  if (on(H8)) {
    light(fx, fy + 1, fz, 6, 10, H9 - H8, '#6a8cff');
    sound('charge', fx, fz, 100, 1);
  }
  if (t > H9 && t < H10 + 0.2) {
    const k = seg(H9, H10 + 0.2);
    const m = prop(8, 'moon', fx, fy + M, fz, 0.6 + 1.3 * L * easeOut(Math.min(1, k * 2)), 1 - Math.max(0, (k - 0.6) / 0.4), CRIMSON);
    m.h = 0.15;
    m.k = 0;
  }
  if (on(H9)) {
    for (let i = 0; i < 6; i++) {
      const q = i * 1.05;
      bolt(fx, fy + M, fz, fx + Math.sin(q) * 6, fy + M + Math.cos(q * 1.7) * 3, fz + Math.cos(q) * 6, 0.5, 0.4, CRIMSON);
    }
    wham(1.2, CRIMSON_CORE);
    flash(0.5);
    each((v) => chip(v, 0.08));
    hitFoe(0.04, 3);
    sound('explosion', fx, fz, 120, 1);
  }
  // From overhead; the shaft of light.
  if (on(H10)) {
    act('2H_Melee_Attack_Chop', 0.6, true);
    sound('swing_heavy', bX, bZ, 100, 1);
  }
  if (t > H10 + 0.15 && t < H11 + 0.3) ribbon(9, bX, gf + 1.3, bZ, bX - sx * 2.2, gf + 0.4, bZ - cz * 2.2, 3.6 * easeOut(seg(H10 + 0.15, H10 + 0.3)), 0.9, 1 - seg(H11, H11 + 0.3), CRIMSON_CORE, cz, 0, -sx);
  if (t > H11 && t < H12 + 0.1) {
    const k = seg(H11, H12 + 0.1);
    propTo(10, 'beam', fx, gf, fz, fx, gf + 45, fz, 1.1 * (1 - k * 0.6), 1 - Math.max(0, (k - 0.7) / 0.3), '#e8eeff');
    ribbon(11, fx, fy + 1, fz, fx + cz * 2.6, fy + 1, fz - sx * 2.6, -5.5 * easeOut(Math.min(1, k * 3)), 0.5, 1 - k, CRIMSON, sx, 0, cz);
  }
  if (on(H11)) {
    hitFoe(0.06, 3);
    card({ tile: 'flare', x: fx, y: gf + 2, z: fz, size: 12, life: 0.3, hot: 1, color: '#ffffff', delay: 0.12 });
    shake(0.6);
    sound('thunder', fx, fz, 130, 1);
  }
  // After them, and turning in the air.
  if (on(H12)) {
    act('Jump_Start', 0.25, true);
    card({ tile: 'star', x: fx, y: gf + 10, z: fz, size: 7, life: 0.4, hot: 1, color: '#ffffff', delay: 0.15 });
    shock(bX, bZ, 6, 0.4, 0, CRIMSON, 'ring');
    sound('dive', bX, bZ, 100, 1);
  }
  if (on(H12 + 0.25)) act('Jump_Idle', H13 - H12 - 0.25, true);
  if (on(H13)) act('2H_Melee_Attack_Spinning', H14 - H13, true);
  if (t > H13 && t < H14 + 0.1) {
    const spin = easeIn(seg(H13, H14)) * TAU * 3;
    const r = 2.5;
    ribbon(12, px, up(0.5), pz, px - sx * r * Math.cos(spin), up(0.5) + r * Math.sin(spin), pz - cz * r * Math.cos(spin), -4.8, 1, 1 - seg(H14 - 0.05, H14 + 0.1), CRIMSON_CORE, cz, 0, -sx);
    if (Math.floor(t * 30) % 2 === 0) petals(px, up(0.5), pz, 4, 5, 0.8);
  }
  for (let j = 0; j < 3; j++) if (on(H13 + 0.15 + j * 0.2)) {
    hitFoe(0.05, 2.5);
    card({ tile: 'crescent', x: fx, y: fy + M, z: fz, size: 5, life: 0.25, hot: 1, color: CRIMSON_CORE, rot: j * 2 });
  }
  // Back down, and the storm of cuts up into the sky.
  if (on(H14 + 0.12)) {
    act('Jump_Land', 0.2, true);
    shock(bX, bZ, 8, 0.4, 0, CRIMSON, 'ring');
    shake(0.4);
    sound('slam', bX, bZ, 100, 1);
  }
  for (let j = 0; j < 4; j++) if (on(H15 + j * 0.22)) act(j % 2 ? '2H_Melee_Attack_Spin' : '2H_Melee_Attack_Slice', 0.22, true);
  if (t > H15 && t < H15 + 0.4) propTo(13, 'beam', px, g + 0.8, pz, fx, fy + M, fz, 0.7, 1 - seg(H15 + 0.15, H15 + 0.4), CRIMSON_CORE);
  if (on(H15)) {
    hitFoe(0.05, 3);
    flash(0.3);
    sound('swing_heavy', px, pz, 100, 1);
  }
  if (t > H15 && t < H16) {
    lines(0.8);
    shake(0.15);
    const ux = fx - px;
    const uy = fy + M - (g + 0.4);
    const uz = fz - pz;
    beats(H15 + 0.1, H16, 30, (i) => {
      const s0 = -0.5 + rnd(i, 1) * 6;
      const h0 = (rnd(i, 2) - 0.5) * 4;
      const k0 = rnd(i, 3) * 0.5;
      const x0 = px + cz * s0 + ux * k0;
      const y0 = g + 0.4 + h0 + uy * k0;
      const z0 = pz - sx * s0 + uz * k0;
      const tx = x0 + ux * 1.1;
      const ty = y0 + uy * 1.1;
      const tz = z0 + uz * 1.1;
      streak(x0, y0, z0, tx, ty, tz, 0.1 + rnd(i, 5) * 0.2, 0.35, i % 3 ? CRIMSON_CORE : CRIMSON);
      if (i % 4 === 0) {
        bolt(x0, y0, z0, tx, ty, tz, 0.1, 0.25, CRIMSON);
        hitFoe(0.02, 1.6);
      }
      if (i % 5 === 0) sound('swing', px, pz, 90, 0.7);
    });
  }
  // They break.
  if (t > H16 && t < H17 + 1) prop(14, 'shards', fx, fy + M, fz, 4, 1 - seg(H17, H17 + 1)).h = easeOut(seg(H16, H17 + 0.5));
  if (on(H16)) {
    wham(1.5, CRIMSON_CORE);
    flash(0.7);
    card({ tile: 'flare', x: fx, y: fy + M, z: fz, size: 18, life: 0.4, hot: 1, color: CRIMSON_CORE });
    petals(fx, fy + M, fz, 90, 12, 2);
    light(fx, fy, fz, 14, 40, 1, CRIMSON);
    each((v) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, CRIMSON_CORE);
      if (!v.big) fling(v, fx + sx, fz + cz, 2, 2, 0.15);
    });
    sound('explosion', fx, fz, 130, 0.9);
    sound('finisher', fx, fz, 130, 1);
  }
  // Walking away; the last look.
  if (t >= H17 && t < H18) march(1.3 * (t - H17));
  if (on(H18)) {
    act('2H_Melee_Idle', c.dur - H18, true);
    sound('cast_dark', px, pz, 80, 0.8);
  }
  if (t > H16 + 0.2) beats(H16 + 0.2, c.dur, 16, (i) => sparks(px + (rnd(i, 1) - 0.5) * 12, g + 6 + rnd(i, 2) * 3, pz + (rnd(i, 3) - 0.5) * 12, 8, 1, { life: 2, size: 0.26, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 2.5, drag: 1.5 }));

  // One long shot from behind for the fight on the ground; close on the burst; low beside the blow from overhead;
  // wide and low up the shaft of light; under the leap; beside them in the air; low behind the reaper for the storm
  // of cuts; high behind for the walk; and the last look, from the front.
  if (t < H8) {
    const k = easeOut(seg(0, H1 + 0.2));
    const ex = lerp(X(-3.4, -1.6), AX(-4.6 * L, -2.2 * L), k);
    const ez = lerp(Z(-3.4, -1.6), AZ(-4.6 * L, -2.2 * L), k);
    camAt(ex, lerp(g0, gf, k) + 2.1 * L, ez, lerp(px, fx, 0.5 + 0.5 * k), gf + 0.2 + M, lerp(pz, fz, 0.5 + 0.5 * k), 12, 0.03);
    key(3, '#ffd0da', 10);
  } else if (t < H10) {
    camAt(AX(-3.4 * L, 1.8 * L), gf + 1.1, AZ(-3.4 * L, 1.8 * L), fx, fy + M, fz, 10, -0.05);
    key(3.5, '#ffe0e6', 10);
  } else if (t < H11) {
    camAt(bX + cz * 3.4 - sx * 0.6, gf + 0.5, bZ - sx * 3.4 - cz * 0.6, bX, up(0.75), bZ, 8, 0.05);
    key(4.5, '#ffe0e6');
  } else if (t < H12 + 0.1) camAt(AX(-1.5, 8), gf + 0.7, AZ(-1.5, 8), fx, gf + 4.5, fz, 16, -0.04);
  else if (t < H13) {
    camAt(bX - cz * 3 + sx * 2, gf + 0.3, bZ + sx * 3 + cz * 2, px, up(0.5), pz, 14, 0.06);
    key(4, '#ffe0e6', 12);
  } else if (t < H14) {
    camAt(px + (cz * 5.5 + sx * 1.5) * L, up(0.3) + 0.4, pz - (sx * 5.5 - cz * 1.5) * L, lerp(px, fx, 0.4), lerp(up(0.5), fy + 1, 0.4), lerp(pz, fz, 0.4), 12, -0.06);
    key(4, '#ffe0e6', 12);
  } else if (t < H17) {
    const back = t < H16 ? 2.8 : lerp(2.8, 5, seg(H16, H17));
    camAt(bX + sx * back - cz * 1.6, g + 0.35, bZ + cz * back + sx * 1.6, lerp(px, fx, 0.3), lerp(g + 0.9, fy, 0.3), lerp(pz, fz, 0.3), 20, 0.05);
    key(4, '#ffe0e6', 12);
  } else if (t < H18) {
    camAt(bX - sx * 4.5 + cz * 1.5, g + 3.4, bZ - cz * 4.5 - sx * 1.5, px + sx * 2, g + 0.8, pz + cz * 2, 14, 0.02);
    key(3, '#ffe0e6', 14);
  } else {
    camAt(px + sx * 3 + cz * 0.7, up(0.5), pz + cz * 3 - sx * 0.7, px, up(0.62), pz, 6, -0.03);
    key(4.5, '#ffe0e6');
  }
}
defineMove('harvest', 'Crimson Requiem', harvest, 9.55, 16, 10, 72);
setBlast('harvest', 5);
setDuel('harvest');

// ---------------------------------------------------------------------------------------------------------------------
// The Demon Sword.

export const BLOOD = '#ff2438';
export const BLOOD_CORE = '#ffd0d4';

/** Where someone caught is to be struck in a blitz. */
type Mark = { x: number; y: number; z: number };

/**
 * The Demon Sword's speed blitz, played inside a great spell when that sword is in hand: a wind-up (guard, the crimson
 * drawn in), then from `T + 0.45` the caster is at each of those caught in turn, a slash apiece, a flash and gone;
 * back to where they stood with a flick of the blade; and a moment later every one of them comes apart along the cuts
 * at once, for damage over what the spell is worth. `at` says where each is; `lift` how high the caster's ground is
 * over the land (the other world is far above this one). Returns where it is (0: not under way; 1 the wind-up; 2 the
 * blitz; 3 back, and the cuts opening), and the shots are the caller's own.
 */
/** The blitz's beats, begun at `T`: the dash, the return, and the cuts opening (after a breath of stillness). */
function blitzTimes(T: number) {
  const go = T + 0.9;
  const back = go + st.c.victims.length * 0.13;
  return { go, back, cut: back + 0.75 };
}
export const blitzing = () => st.c.blade === 'demonblade' && st.c.victims.length > 0;
export function blitz(T: number, at: (v: CutVictim) => Mark, lift = 0, burst?: (v: CutVictim, i: number) => void): number {
  const c = st.c;
  const t = st.t;
  const n = c.victims.length;
  if (!blitzing()) return 0;
  const STEP = 0.13;
  const { go, back, cut } = blitzTimes(T);
  if (t < T || t > cut + 0.5) return 0;
  const hx = c.px;
  const hz = c.pz;
  const hy = ground(hx, hz) + lift;
  // The wind-up: into a guard, the blade burning, red drawn in to them from all round.
  if (on(T)) {
    act('Blocking', go - T, true);
    sound('charge', hx, hz, 100, 1);
  }
  if (t < go) {
    const k = seg(T, go);
    blaze(1);
    shake(0.1 + 0.2 * k);
    light(hx, hy + 1.2, hz, 3, 8 + 10 * k, 0.06, BLOOD);
    if (Math.floor(t * 40) % 2 === 0)
      for (let j = 0; j < 3; j++) {
        const a = rnd(Math.floor(t * 40) * 3 + j, 40) * TAU;
        const dx = Math.cos(a) * 3;
        const dz = Math.sin(a) * 3;
        card({ tile: 'glint', x: hx + dx, y: hy + 0.5 + rnd(j, Math.floor(t * 40)) * 1.6, z: hz + dz, size: 0.4, life: 0.3, vx: -dx * 3.3, vz: -dz * 3.3, face: 'camera', color: BLOOD_CORE, hot: 1 });
      }
    return 1;
  }
  // The blitz: at each in turn.
  if (t < back) {
    const i = Math.min(n - 1, Math.floor((t - go) / STEP));
    const v = c.victims[i];
    const p = at(v);
    const from = i ? at(c.victims[i - 1]) : { x: hx, y: hy, z: hz };
    const dx = p.x - from.x;
    const dz = p.z - from.z;
    const dl = Math.hypot(dx, dz) || 1;
    // (Through them and out the far side, facing the way they went.)
    stand(p.x + (dx / dl) * 0.9, p.z + (dz / dl) * 0.9, Math.atan2(dx, dz), Math.max(0, p.y - 0.9 - ground(p.x, p.z)));
    if (on(go + i * STEP)) {
      act(i % 2 ? '2H_Melee_Attack_Slice' : '1H_Melee_Attack_Slice_Horizontal', STEP, true);
      streak(from.x, from.y + 0.9, from.z, p.x, p.y, p.z, 0.04, 0.3, BLOOD_CORE);
      card({ tile: 'crescent', x: p.x, y: p.y, z: p.z, size: 3.2, grow: 1.3, life: 0.3, face: 'camera', color: BLOOD_CORE, hot: 1, rot: rnd(i, 41) * TAU });
      sparks(p.x, p.y, p.z, 8, 6, { life: 0.4, size: 0.22, color: BLOOD_CORE, fadeTo: BLOOD, drag: 3 });
      bonus(v, 0.04);
      if (i % 2 === 0) sound('swing_heavy', p.x, p.z, 100, 0.8);
    }
    return 2;
  }
  // Back where they stood; the flick; and a breath of stillness, the blade lowered, before anything happens.
  if (on(back)) {
    const last = at(c.victims[n - 1]);
    streak(last.x, last.y, last.z, hx, hy + 0.9, hz, 0.04, 0.3, BLOOD_CORE);
    act('1H_Melee_Attack_Slice_Horizontal', 0.5, true);
    sound('block', hx, hz, 100, 1);
  }
  if (t > back && t < cut) {
    // (The lines of every cut hang in the air on each of them, faint, waiting.)
    if (Math.floor(t * 20) % 2 === 0)
      c.victims.forEach((v, i) => {
        const p = at(v);
        card({ tile: 'trace', x: p.x, y: p.y, z: p.z, size: 0.5, stretch: 6, life: 0.1, face: 'camera', color: BLOOD_CORE, hot: 1, rot: 0.6 + (i % 2) * 1.6, alpha: 0.5 * seg(back, cut) });
      });
  }
  // Every cut opens at once: a cross of red on each, a spray of it, and they're struck down.
  if (on(cut)) {
    impact(0.22);
    flash(0.8);
    shake(1.5);
    lines(1);
    c.victims.forEach((v, i) => {
      const p = at(v);
      card({ tile: 'trace', x: p.x, y: p.y, z: p.z, size: 1.6, stretch: 5, grow: 1.3, life: 0.5, face: 'camera', color: '#ffffff', hot: 1, rot: 0.7 });
      card({ tile: 'trace', x: p.x, y: p.y, z: p.z, size: 1.6, stretch: 5, grow: 1.3, life: 0.5, face: 'camera', color: BLOOD_CORE, hot: 1, rot: 0.7 + Math.PI / 2 });
      card({ book: 'hit', x: p.x, y: p.y, z: p.z, size: 4.5, life: 0.4, color: BLOOD, hot: 0.8, rot: i });
      sparks(p.x, p.y, p.z, 26, 9, { life: 0.7, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 12, drag: 1.5 });
      light(p.x, p.y, p.z, 5, 12, 0.3, BLOOD);
      bonus(v, 0.35, false);
      burst?.(v, i);
    });
    act('2H_Melee_Idle', 0.6, true);
    sound('finisher', hx, hz, 130, 1);
    sound('hit_heavy', hx, hz, 130, 1);
    sound('slam', hx, hz, 130, 1);
  }
  return 3;
}
/** The middle of those caught, by `at`. */
function midst(at: (v: CutVictim) => Mark): Mark {
  const vs = st.c.victims;
  const m = { x: 0, y: 0, z: 0 };
  for (const v of vs) {
    const p = at(v);
    m.x += p.x / vs.length;
    m.y += p.y / vs.length;
    m.z += p.z / vs.length;
  }
  return m;
}
/** The blitz's shots: over the caster's shoulder at those caught for the wind-up and the cuts opening; close beside
 *  them, side on, for the blitz itself. */
export function blitzShot(phase: number, at: (v: CutVictim) => Mark, lift: number) {
  const c = st.c;
  const m = midst(at);
  const dx = m.x - c.px;
  const dz = m.z - c.pz;
  const d = Math.hypot(dx, dz) || 1;
  const ux = dx / d;
  const uz = dz / d;
  const hy = ground(c.px, c.pz) + lift;
  if (phase === 2) {
    // (Side on to the line from the caster to them, near enough that they fill it.)
    const back = Math.min(d * 0.5, 4);
    camAt(m.x - ux * back + uz * 11, m.y + 2.5, m.z - uz * back - ux * 11, m.x - ux * back * 0.5, m.y, m.z - uz * back * 0.5, 16, 0.03);
  } else camAt(c.px - ux * 3.2 + uz * 1.4, hy + 1.9, c.pz - uz * 3.2 - ux * 1.4, m.x, m.y, m.z, 12, 0.02);
  key(3.5, '#ffb0b8', 10);
}
