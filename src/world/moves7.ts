/* The scythe's Crimson Requiem and the Demon Sword's three moves (Blood Eclipse, Rend Reality, Heavenbreak), each a
   scene of this game's own making with the caster in it throughout. See moves.ts for how a move reads. */
import { act, apart, actOn, bladeTip, showAll,
  beside, AX, AZ, beats, blaze, bolt, bonus, impact, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, streak, stand, tap, tumble, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, shock, wham } from './moves';
import { floor } from './spells';
import { SLICES_PER_SOUL } from './soulblade';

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
 * It's fought against one, and everyone caught pays for it: the first sweep cuts them all, and leaves each tied to the
 * one it's fought against by a thread of blood. Every cut from then on goes down the threads and opens on all of them.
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
  const aX = fx - sx * 1.7; // where the dash ends
  const aZ = fz - cz * 1.7;
  const bX = fx + sx * 1.9; // the far side
  const bZ = fz + cz * 1.9;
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
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  slow(t < H16 ? 0.03 : lerp(0.12, 0.6, seg(H16 + 0.3, c.dur)));

  // Where the reaper is.
  let ang = a0;
  if (t < H1) stand(lerp(c.px, aX, easeOut(seg(0.05, H1))), lerp(c.pz, aZ, easeOut(seg(0.05, H1))), c.yaw);
  else if (t < H3) stand(aX, aZ, c.yaw);
  else if (t < H3 + 0.34) {
    ang = a0 + TAU * sm(seg(H3, H3 + 0.34));
    stand(fx + Math.sin(ang) * 1.7, fz + Math.cos(ang) * 1.7, ang + Math.PI);
  } else if (t < H6) stand(aX, aZ, c.yaw);
  else if (t < H6 + 0.2) {
    const k = easeOut(seg(H6, H6 + 0.2));
    stand(lerp(aX, bX, k), lerp(aZ, bZ, k), c.yaw);
  } else if (t < H12) stand(bX, bZ, t < H6 + 0.3 ? c.yaw : c.yaw + Math.PI);
  else if (t < H14) {
    const k = easeOut(seg(H12, H12 + 0.55));
    stand(lerp(bX, fx + sx * 1.3, k), lerp(bZ, fz + cz * 1.3, k), c.yaw + Math.PI, Math.max(0, fly - 1.2) * k);
    if (t > H13) tumble(easeIn(seg(H13, H14)) * TAU * 3);
  } else if (t < H17) {
    const k = easeIn(seg(H14, H14 + 0.14));
    stand(lerp(fx + sx * 1.3, bX, k), lerp(fz + cz * 1.3, bZ, k), c.yaw + Math.PI, (fly - 1.2) * (1 - k));
  } else {
    const w = 1.3 * Math.min(t, H18) - 1.3 * H17;
    stand(bX + sx * w, bZ + cz * w, c.yaw);
  }
  const px = st.p.x;
  const pz = st.p.z;
  const g = ground(px, pz);

  // The foe, and the rest of those caught.
  each((v, i) => {
    // (Struck this often, the flash of each blow would keep them white all through it.)
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (t >= H16) return;
    if (i === 0) {
      const jolt = t > H15 ? (rnd(Math.floor(t * 20), 4) - 0.5) * 0.3 : 0;
      hold(v, fx + jolt, fy, fz, t > 0.45 && t < H2, t > H2 ? 0.6 + (t > H13 ? 3 : 0) : 0);
    } else {
      // The rest: thrown back by the first sweep to the ends of their threads, in a wide arc beyond the two of them, so
      // the fight has the middle to itself. Up in the air the arc is on the far side from the lens there.
      beside(v, fx, fy, fz, 3);
      if (v.big) return;
      const many = c.victims.length - 1;
      const across = many < 2 ? 0.6 : lerp(-1, 1, (i - 1) / (many - 1));
      const a = lerp(0, -Math.PI / 2, sm(seg(H9, H12))) + across * Math.min(1.25, 0.45 + 0.2 * many);
      const r = i % 2 ? 6 : 7.4;
      const k = easeOut(seg(0.45, 0.85));
      const x = lerp(v.x, fx + (cz * Math.sin(a) + sx * Math.cos(a)) * r, k);
      const z = lerp(v.z, fz + (-sx * Math.sin(a) + cz * Math.cos(a)) * r, k);
      const y = lerp(ground(x, z), gf, seg(H9, H11)) + fy - gf + 0.6 * Math.sin(k * Math.PI) + (0.8 + (i % 3) * 0.7) * easeOut(seg(H9, H9 + 0.3));
      hold(v, x, y, z, false, t < H9 ? 0 : 0.5 + i * 0.2);
      v.u.yaw = Math.atan2(fx - x, fz - z);
    }
  });
  // (What the rest feel of each cut: with what's kept for the end, they come to what the move is worth and no more.)
  const ECHO = 0.6;
  const hitFoe = (k: number, size = 2) => {
    if (f0) chip(f0, k);
    each((v, i) => {
      if (i === 0) return;
      tap(v, k * ECHO);
      const x = vx(v);
      const y = midY(v);
      const z = vz(v);
      const turn = rnd(i, Math.floor(t * 50)) * TAU;
      card({ tile: 'crescent', x, y, z, size: 1.9 * v.u.def.scale, grow: 1.3, life: 0.24, hot: 0.7, color: '#ff2a48', body: 0.6, rot: turn });
      card({ tile: 'flare', x, y, z, size: 0.9, life: 0.1, hot: 0.5, color: CRIMSON, alpha: 0.7 });
      petals(x, y, z, 5, 5, 0.7);
      // (And the cut seen going down the thread to them.)
      const s = 0.1;
      card({ tile: 'light', x: fx, y: fy + 0.9, z: fz, size: 0.8, life: s, hot: 0.9, color: CRIMSON_CORE, vx: (x - fx) / s, vy: (y - fy - 0.9) / s, vz: (z - fz) / s });
    });
    hitFx(fx, fy + 0.8, fz, size, CRIMSON_CORE);
    petals(fx, fy + 0.8, fz, 18, 8);
    sound('hit', fx, fz, 100, 1);
  };

  // The threads: from the first sweep until they break. They swell with every cut.
  const T_TIE = 0.45;
  if (f0 && t > T_TIE && t < H16) {
    let pulse = 0;
    for (const h of [T_TIE, H2, H3 + 0.17, H4, H4 + 0.13, H5, H6, H7, H9, H11, H13 + 0.15, H13 + 0.35, H13 + 0.55, H15]) if (t >= h) pulse = Math.max(pulse, Math.exp(-(t - h) * 7));
    if (t > H15) pulse = Math.max(pulse, 0.55 + 0.45 * Math.sin(t * 58));
    each((v, i) => {
      if (i === 0 || i > 11) return;
      const out = easeOut(seg(T_TIE, T_TIE + 0.16));
      const x = vx(f0);
      const y = midY(f0);
      const z = vz(f0);
      const w = propTo(15 + i, 'wire', x, y, z, lerp(x, vx(v), out), lerp(y, midY(v), out), lerp(z, vz(v), out), 0.2 + 0.1 * pulse, 1, '#ff1030');
      w.h = 0;
      w.k = 0.1 + 0.3 * pulse;
      w.m = 0.7;
      w.nx = i;
      w.nz = 1;
    });
  }
  // (They snap, and all of them break at once.)
  if (on(H16)) each((v, i) => {
    if (i === 0) return;
    for (let j = 1; j < 5; j++) sparks(lerp(fx, vx(v), j / 5), lerp(fy + 0.9, midY(v), j / 5), lerp(fz, vz(v), j / 5), 5, 4, { life: 0.7, size: 0.16, color: CRIMSON_CORE, fadeTo: CRIMSON, gravity: 4, drag: 1.5 });
    card({ tile: 'burst', x: vx(v), y: midY(v), z: vz(v), size: 4, grow: 1.6, life: 0.35, hot: 1, color: CRIMSON, rot: rnd(i, 77) * TAU });
    petals(vx(v), midY(v), vz(v), 24, 8, 1.6);
  });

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
  // (Wide enough to take in everyone there.)
  if (t > 0.36 && t < H1 + 0.4) ribbon(27, fx, gf + 0.55, fz, fx + sx * 3.4, gf + 0.55, fz + cz * 3.4, -TAU * 0.93 * easeOut(seg(0.36, 0.5)), 0.5, 0.9 * (1 - seg(H1 - 0.05, H1 + 0.4)), CRIMSON_CORE);
  if (on(T_TIE)) hitFoe(0.05);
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
    const hx = fx + Math.sin(a0 + run) * 1.9;
    const hz = fz + Math.cos(a0 + run) * 1.9;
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
    const y = fy + 0.9;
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
    prop(7, 'void', fx, fy + 0.9, fz, 0.3 + 0.8 * seg(H8, H9), 1);
    if (Math.floor(t * 30) % 3 === 0) gather(fx, fy + 0.9, fz, 3, 10, 0.3, Math.floor(t * 30), CRIMSON);
  }
  if (on(H8)) {
    light(fx, fy + 1, fz, 6, 10, H9 - H8, '#6a8cff');
    sound('charge', fx, fz, 100, 1);
  }
  if (t > H9 && t < H10 + 0.2) {
    const k = seg(H9, H10 + 0.2);
    const m = prop(8, 'moon', fx, fy + 0.9, fz, 1 + 7 * easeOut(Math.min(1, k * 2)), 1 - Math.max(0, (k - 0.6) / 0.4), CRIMSON);
    m.h = 0.15;
    m.k = 0;
  }
  if (on(H9)) {
    for (let i = 0; i < 6; i++) {
      const q = i * 1.05;
      bolt(fx, fy + 0.9, fz, fx + Math.sin(q) * 6, fy + 0.9 + Math.cos(q * 1.7) * 3, fz + Math.cos(q) * 6, 0.5, 0.4, CRIMSON);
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
    card({ tile: 'crescent', x: fx, y: fy + 0.8, z: fz, size: 5, life: 0.25, hot: 1, color: CRIMSON_CORE, rot: j * 2 });
  }
  // Back down, and the storm of cuts up into the sky.
  if (on(H14 + 0.12)) {
    act('Jump_Land', 0.2, true);
    shock(bX, bZ, 8, 0.4, 0, CRIMSON, 'ring');
    shake(0.4);
    sound('slam', bX, bZ, 100, 1);
  }
  for (let j = 0; j < 4; j++) if (on(H15 + j * 0.22)) act(j % 2 ? '2H_Melee_Attack_Spin' : '2H_Melee_Attack_Slice', 0.22, true);
  if (t > H15 && t < H15 + 0.4) propTo(13, 'beam', px, g + 0.8, pz, fx, fy + 0.8, fz, 0.7, 1 - seg(H15 + 0.15, H15 + 0.4), CRIMSON_CORE);
  if (on(H15)) {
    hitFoe(0.05, 3);
    flash(0.3);
    sound('swing_heavy', px, pz, 100, 1);
  }
  if (t > H15 && t < H16) {
    lines(0.8);
    shake(0.15);
    const ux = fx - px;
    const uy = fy + 0.8 - (g + 0.4);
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
  if (t > H16 && t < H17 + 1) prop(14, 'shards', fx, fy + 0.8, fz, 4, 1 - seg(H17, H17 + 1)).h = easeOut(seg(H16, H17 + 0.5));
  if (on(H16)) {
    wham(1.5, CRIMSON_CORE);
    flash(0.7);
    card({ tile: 'flare', x: fx, y: fy + 0.8, z: fz, size: 18, life: 0.4, hot: 1, color: CRIMSON_CORE });
    petals(fx, fy + 0.8, fz, 90, 12, 2);
    light(fx, fy, fz, 14, 40, 1, CRIMSON);
    each((v, i) => {
      finish(v, i === 0 ? 0.7 : 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, CRIMSON_CORE);
      fling(v, i === 0 ? fx + sx : c.ax, i === 0 ? fz + cz : c.az, 2 + (i % 3), 2 + (i % 2) * 2, 0.15);
    });
    sound('explosion', fx, fz, 130, 0.9);
    sound('finisher', fx, fz, 130, 1);
  }
  // Walking away; the last look.
  if (on(H17)) act('Walking_A', H18 - H17, true);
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
    const ex = lerp(X(-3.4, -1.6), AX(-4.6, -2.2), k);
    const ez = lerp(Z(-3.4, -1.6), AZ(-4.6, -2.2), k);
    camAt(ex, lerp(g0, gf, k) + 2.1, ez, lerp(px, fx, 0.5 + 0.5 * k), gf + 1.1, lerp(pz, fz, 0.5 + 0.5 * k), 12, 0.03);
    key(3, '#ffd0da', 10);
  } else if (t < H10) {
    camAt(AX(-3.4, 1.8), gf + 1.1, AZ(-3.4, 1.8), fx, fy + 1, fz, 10, -0.05);
    key(3.5, '#ffe0e6', 10);
  } else if (t < H11) {
    camAt(bX + cz * 3.4 - sx * 0.6, gf + 0.5, bZ - sx * 3.4 - cz * 0.6, bX, up(0.75), bZ, 8, 0.05);
    key(4.5, '#ffe0e6');
  } else if (t < H12 + 0.1) camAt(AX(-1.5, 8), gf + 0.7, AZ(-1.5, 8), fx, gf + 4.5, fz, 16, -0.04);
  else if (t < H13) {
    camAt(bX - cz * 3 + sx * 2, gf + 0.3, bZ + sx * 3 + cz * 2, px, up(0.5), pz, 14, 0.06);
    key(4, '#ffe0e6', 12);
  } else if (t < H14) {
    camAt(px + cz * 5.5 + sx * 1.5, up(0.3) + 0.4, pz - sx * 5.5 + cz * 1.5, lerp(px, fx, 0.4), lerp(up(0.5), fy + 1, 0.4), lerp(pz, fz, 0.4), 12, -0.06);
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
defineMove('harvest', 'Crimson Requiem', harvest, 9.55, 16, 10);

// ---------------------------------------------------------------------------------------------------------------------
// The Demon Sword.

const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';
const VOID = '#2a0006';
const SOOT = '#0c0406';

const cinders = (x: number, y: number, z: number, n: number, speed = 2.2) => sparks(x, y, z, n, speed, { life: 1.3, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -1.6, drag: 1.2 });

/** Smoke, black, rolling up. */
const smoke = (x: number, y: number, z: number, size: number, life: number, delay = 0) => card({ tile: 'puff', smoke: true, x, y, z, size, grow: 2, life, delay, vy: 1.4, alpha: 0.7, color: '#140a0c' });

/**
 * Blood Eclipse (the sword's special move), cut to its reference clip's timing. A walk forward as the wings open; a
 * slit of red stands in the air ahead and opens into an eye with a black sun in it; the caster reaches in, takes hold
 * and draws a great barbed blade of crystal out of it, and the eye shuts. The blade is raised over a sigil burning on
 * the ground and grows, held high and leaning, under red lightning and rising smoke, until it comes down as a wall of
 * red along the field. Then smoke, a burning trench, and the caster standing in it.
 */
function bloodeclipse() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const E1 = 1.5; // the slit
  const E2 = 1.75; // it opens: an eye; the hand goes in
  const E3 = 2.6; // drawn out
  const E4 = 3.7; // the eye shuts
  const E5 = 4.2; // raised
  const E6 = 4.75; // the sigil; it grows
  const E7 = 9.2; // brought down
  const E8 = 9.45; // the wall of red
  const E9 = 10.1; // smoke along the field
  const E10 = 10.9; // after
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // to the caster's right
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  const P1x = X(1.4);
  const P1z = Z(1.4);
  const eyeX = P1x + sx * 1.7;
  const eyeZ = P1z + cz * 1.7;
  const eyeY = ground(eyeX, eyeZ) + 1.8;
  dark(t < E5 ? 0.8 * sm(seg(0.3, E1)) : 0.86, VOID);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  slow(t < E8 ? 0.03 : lerp(0.12, 0.5, seg(E8 + 0.3, c.dur)));
  // Where the caster is: a walk forward; a step back as the blade is drawn.
  const back = 0.8 * sm(seg(E3, E4));
  if (t < 1.1) {
    const k = sm(seg(0, 1.1));
    stand(lerp(c.px, P1x, k), lerp(c.pz, P1z, k), c.yaw);
  } else stand(P1x - sx * back, P1z - cz * back, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  const g = ground(px, pz);
  if (on(0)) {
    act('Walking_A', 1.1, true);
    sound('cast_dark', c.px, c.pz, 80, 1);
  }
  if (on(0.5)) {
    shock(c.px, c.pz, 10, 0.5, 0, BLOOD, 'puffRing');
    cinders(px, up(0.7), pz, 30, 5);
    sound('cast_whoosh', px, pz, 90, 1);
  }
  if (on(1.1)) act('2H_Melee_Idle', E2 - 1.1, true);
  // The slit, the eye, and the eye shutting.
  if (t > E1 && t < E4 + 0.45) {
    const open = t < E4 ? 0.75 * easeOut(seg(E2, E2 + 0.3)) : 0.75 * (1 - easeIn(seg(E4, E4 + 0.2)));
    const pr = prop(3, 'tear', eyeX, eyeY, eyeZ, 3.6 * easeOut(seg(E1, E1 + 0.15)), 1 - seg(E4 + 0.25, E4 + 0.45), BLOOD);
    pr.h = open;
    pr.k = 0;
    pr.m = 0.15;
    if (Math.floor(t * 30) % 3 === 0) cinders(eyeX, eyeY, eyeZ, 4, 3);
  }
  if (on(E1)) {
    card({ tile: 'lance', x: eyeX, y: eyeY, z: eyeZ, size: 0.8, tall: 5, life: 0.25, hot: 1, color: BLOOD_CORE });
    sound('swing_heavy', eyeX, eyeZ, 100, 1);
  }
  if (on(E2)) {
    act('Interact', E3 - E2, true);
    sound('portal_open', eyeX, eyeZ, 100, 1);
  }
  if (on(E4)) {
    card({ tile: 'ring', x: eyeX, y: eyeY, z: eyeZ, size: 3, grow: 2.5, life: 0.5, hot: 1, color: BLOOD });
    sound('poof', eyeX, eyeZ, 90, 1);
  }
  // The blade. Drawn: from the hand to the eye, longer as the caster steps back; then all of it out, held forward;
  // raised upright; grown, leaning forward; brought down.
  const hx = px + sx * 0.55;
  const hz = pz + cz * 0.55;
  const hy = up(0.72);
  let L = 7;
  let lean = Math.PI / 2; // from upright toward the foe
  if (t > E6) L = 7 + 9 * easeOut(seg(E6, E6 + 1.1));
  if (t > E4 && t < E5) lean = Math.PI / 2;
  else if (t >= E5 && t < E6) lean = lerp(Math.PI / 2, 0, sm(seg(E5, E5 + 0.3)));
  else if (t >= E6 && t < E7) lean = 0.08 * sm(seg(E6, E6 + 0.8)) + 0.02 * Math.sin(t * 3);
  else if (t >= E7) lean = lerp(0.08, 1.75, easeIn(seg(E7, E8)));
  const baseY = t >= E5 ? up(1.05) : hy;
  // Straight up over the head once raised, then brought down straight ahead.
  const tipNow = () => {
    const fx = Math.sin(lean) * L;
    return { x: hx + sx * fx, y: baseY + Math.cos(lean) * L, z: hz + cz * fx };
  };
  if (t > E2 + 0.35 && t < E8 + 0.25) {
    let tipX: number, tipY: number, tipZ: number;
    if (t < E4) {
      tipX = eyeX;
      tipY = eyeY;
      tipZ = eyeZ;
    } else {
      const k = t < E4 + 0.15 ? easeOut(seg(E4, E4 + 0.15)) : 1;
      const tp = tipNow();
      tipX = lerp(eyeX, tp.x, k);
      tipY = lerp(eyeY, tp.y, k);
      tipZ = lerp(eyeZ, tp.z, k);
    }
    propTo(1, 'greatblade', hx, baseY, hz, tipX, tipY, tipZ, 1, 1 - seg(E8, E8 + 0.25), BLOOD).h = c.yaw + Math.PI / 2;
    if (t < E4 && Math.floor(t * 30) % 2 === 0) bolt(eyeX, eyeY, eyeZ, lerp(hx, eyeX, rnd(Math.floor(t * 30), 3)), baseY + (rnd(Math.floor(t * 30), 4) - 0.5), lerp(hz, eyeZ, rnd(Math.floor(t * 30), 3)), 0.12, 0.1, BLOOD_CORE);
  }
  if (on(E3)) {
    act('2H_Melee_Idle', E5 - E3, true);
    sound('charge', px, pz, 100, 1);
  }
  // Raised over a sigil; it grows; lightning and smoke.
  if (on(E5)) {
    act('Spellcast_Raise', E7 - E5, true);
    sound('rumble', px, pz, 120, 1);
  }
  if (t > E5 + 0.3 && t < E8 + 0.6) {
    const pr = prop(4, 'circle', px, g + 0.1, pz, 2 + 6 * easeOut(seg(E5 + 0.3, E6 + 0.6)), 1 - seg(E8, E8 + 0.6), BLOOD);
    pr.h = 0.6;
  }
  // Powering up: the blade itself burns, light running up it, lightning crawling over it, embers streaming off.
  if (t > E6 && t < E8) {
    const tp = tipNow();
    const pulse = 0.75 + 0.25 * Math.sin(t * 13);
    const on1 = easeOut(seg(E6, E6 + 0.4));
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.8 + i / 5) % 1;
      card({ tile: 'light', x: lerp(hx, tp.x, k), y: lerp(baseY, tp.y, k), z: lerp(hz, tp.z, k), size: (2 + 2.5 * (1 - k)) * pulse * on1, life: 0.06, hot: 0.9, color: BLOOD_CORE, alpha: 0.8 });
    }
    const f = Math.floor(t * 30);
    if (f % 2 === 0) {
      const a = rnd(f, 41);
      const b = Math.min(1, a + 0.15 + rnd(f, 42) * 0.25);
      const j = (rnd(f, 43) - 0.5) * 0.35;
      bolt(lerp(hx, tp.x, a) + qx * j, lerp(baseY, tp.y, a), lerp(hz, tp.z, a) + qz * j, lerp(hx, tp.x, b) - qx * j, lerp(baseY, tp.y, b), lerp(hz, tp.z, b) - qz * j, 0.05, 0.08, BLOOD_CORE);
      const e = rnd(f, 44);
      cinders(lerp(hx, tp.x, e), lerp(baseY, tp.y, e), lerp(hz, tp.z, e), 3, 2.5);
    }
    light(lerp(hx, tp.x, 0.5), lerp(baseY, tp.y, 0.5), lerp(hz, tp.z, 0.5), 8 * pulse * on1, 18, 0.08, BLOOD);
  }
  if (on(E6)) {
    wham(0.8, BLOOD_CORE);
    floor('ragged', px, pz, 4, E8 - E6 + 1, { grow: 2.2, color: BLOOD, hot: 0.9 });
    shock(px, pz, 14, 0.6, 0, BLOOD, 'ring');
    sound('appear', px, pz, 120, 1);
  }
  if (t > E6 + 0.5 && t < E7) {
    shake(0.12 + 0.35 * seg(E6, E7));
    beats(E6 + 0.5, E7, 16, (i) => {
      const tp = tipNow();
      const k = 0.3 + rnd(i, 1) * 0.7;
      const a = rnd(i, 2) * TAU;
      const v = i % 4 === 1 ? V(i) : undefined;
      const ex = v ? vx(v) : px + Math.sin(a) * (3 + rnd(i, 3) * 5);
      const ez = v ? vz(v) : pz + Math.cos(a) * (3 + rnd(i, 3) * 5);
      bolt(lerp(hx, tp.x, k), lerp(baseY, tp.y, k), lerp(hz, tp.z, k), ex, ground(ex, ez) + (v ? 1 : 0.1), ez, 0.16, 0.14, BLOOD_CORE);
      if (v) chip(v, 0.03);
      if (i % 3 === 0) sound('cast_lightning', px, pz, 100, 0.6);
    });
    beats(E6 + 0.5, E7, 14, (i) => smoke(px + (rnd(i, 5) - 0.5) * 6, g + 0.5, pz + (rnd(i, 6) - 0.5) * 6, 3, 1.6));
    if (Math.floor(t * 30) % 2 === 0) cinders(px + (rnd(Math.floor(t * 30), 7) - 0.5) * 5, g + 0.3, pz + (rnd(Math.floor(t * 30), 8) - 0.5) * 5, 3, 3);
  }
  // Brought down: a wall of red along the field.
  if (on(E7)) {
    act('2H_Melee_Attack_Chop', 0.8, true);
    lines(1);
    sound('dive', px, pz, 130, 1);
  }
  if (t < E8) pin();
  const far = Math.max(D + 6, 12);
  if (on(E8)) {
    wham(1.2, BLOOD_CORE);
    flash(0.35);
    shake(1);
    for (let i = 0; i <= 10; i++) {
      const d = 1.5 + (far - 1.5) * (i / 10);
      const wx = px + sx * d;
      const wz = pz + cz * d;
      card({ tile: 'column', x: wx, y: ground(wx, wz), z: wz, size: 3, tall: 6, life: 0.7, delay: i * 0.025, face: 'stand', hot: 1, color: i % 2 ? BLOOD : BLOOD_CORE });
      card({ book: 'blast', x: wx, y: ground(wx, wz) + 1.5, z: wz, size: 6, life: 0.8, delay: i * 0.03, hot: 1, color: BLOOD });
      crater(wx, wz, 2.2);
    }
    for (let i = 0; i < 8; i++) {
      const d = 2 + (far - 2) * (i / 7);
      floor('ragged', px + sx * d, pz + cz * d, 3.4, c.dur - E8, { color: BLOOD, hot: 1, rot: i });
    }
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BLOOD_CORE);
      fling(v, px + sx * Math.min(D, far), pz + cz * Math.min(D, far), 6 + (i % 3) * 2, 8 + (i % 2) * 3, 0.1);
    });
    light(px + sx * far * 0.5, g + 3, pz + cz * far * 0.5, 18, 60, 1.4, BLOOD);
    sound('slam', c.ax, c.az, 130, 1);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(E8 + 0.3)) act('2H_Melee_Idle', c.dur - E8, true);
  // Smoke and dust along it; then embers.
  if (on(E9)) {
    for (let i = 0; i <= 12; i++) {
      const d = 1.5 + (far - 1.5) * (i / 12);
      const wx = px + sx * d + qx * (rnd(i, 9) - 0.5) * 3;
      const wz = pz + cz * d + qz * (rnd(i, 9) - 0.5) * 3;
      smoke(wx, ground(wx, wz) + 1, wz, 5 + rnd(i, 10) * 3, 2.4, i * 0.03);
      card({ tile: 'puff', smoke: true, x: wx + qx * 3, y: ground(wx, wz) + 0.6, z: wz + qz * 3, size: 4, grow: 2.5, life: 1.6, delay: i * 0.03, vy: 0.6, alpha: 0.5, color: '#b8946a' });
    }
    sound('rumble', c.ax, c.az, 120, 0.8);
  }
  if (t > E9) beats(E9, c.dur, 20, (i) => cinders(px + sx * rnd(i, 11) * far, g + 0.3, pz + cz * rnd(i, 11) * far, 6, 2));

  // Wide and high behind as they walk out; closer; over the left shoulder for the eye and the drawing; high behind as
  // it's raised; further back as it grows; beside the line as it comes down; close in the red light; high behind on
  // the smoke; and in front, drawing back, after.
  if (t < 1.25) {
    const k = sm(seg(0, 1.25));
    camAt(lerp(X(-6, 1.5), X(-4.2, 1.2), k), g0 + lerp(3.2, 2.4, k), lerp(Z(-6, 1.5), Z(-4.2, 1.2), k), X(3), g0 + 1.2, Z(3), 14, 0.02);
  } else if (t < E1) camAt(px - sx * 2.8 - qx * 0.6, up(0.9), pz - cz * 2.8 - qz * 0.6, px + sx * 2, up(0.6), pz + cz * 2, 10, 0);
  else if (t < E5) {
    camAt(px - sx * 2.6 + qx * 1.5, up(1.05), pz - cz * 2.6 + qz * 1.5, lerp(px, eyeX, 0.6), eyeY - 0.2, lerp(pz, eyeZ, 0.6), 12, -0.03);
    key(4, '#ffd8dc', 8);
  } else if (t < E6) {
    camAt(px - sx * 5 + qx * 1.2, g + 3, pz - cz * 5 + qz * 1.2, px, up(0.9) + 1.5, pz, 12, 0.02);
    key(4, '#ffd8dc', 10);
  } else if (t < E7) {
    const k = sm(seg(E6, E6 + 1.2));
    const d = lerp(6, 9.5, k) - 1.2 * seg(E6 + 1.2, E7);
    camAt(px - sx * d - qx * lerp(1.5, 4, k), g + lerp(2.6, 2.2, k), pz - cz * d - qz * lerp(1.5, 4, k), px + sx * 2.5, g + lerp(3, 6.5, k), pz + cz * 2.5, 14, -0.03);
    key(4, '#ffd8dc', 14);
  } else if (t < E8 + 0.05) camAt(px + qx * 13 + sx * 4, g + 3.5, pz + qz * 13 + cz * 4, px + sx * 6, g + 4, pz + cz * 6, 16, 0.03);
  else if (t < E9) {
    camAt(px + qx * 3 - sx * 0.6, up(0.6), pz + qz * 3 - cz * 0.6, px, up(0.65), pz, 6, -0.04);
    key(4, '#ffb8c0');
  } else if (t < E10) camAt(px - sx * 7 + qx * 2, g + 5, pz - cz * 7 + qz * 2, px + sx * 8, g, pz + cz * 8, 16, 0.02);
  else {
    const k = sm(seg(E10, c.dur));
    camAt(px + sx * lerp(5, 7.5, k) + qx * lerp(3.5, 5, k), g + lerp(1.8, 2.6, k), pz + cz * lerp(5, 7.5, k) + qz * lerp(3.5, 5, k), px, up(0.5), pz, 12, 0.02);
  }
}
defineMove('bloodeclipse', 'Blood Eclipse', bloodeclipse, 12.3, 18, 8);

/**
 * Rend Reality (a spell), cut to its reference clip's timing. A cut is left hanging in the air ahead. Two demon hands
 * push out through it from the other side, hook its lips and pull it open, and it tears wide on a black sun. Then
 * the world is gone: another one, closed all round, the black sun over a still black sea under a burning sky. Those
 * caught are scattered over the water before it, in a panic: starting this way and that, looking all round them. Then
 * one after another they're lifted off their feet and their souls torn out of them, up into the sun; or, if it's the
 * Demon Sword that's in hand, it's held up and they go into that (and for a while after it hurls a slice at every
 * swing). The world tears back in round the caster and the rip closes to a line and is gone.
 */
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
const blitzing = () => st.c.blade === 'demonblade' && st.c.victims.length > 0;
function blitz(T: number, at: (v: CutVictim) => Mark, lift = 0, burst?: (v: CutVictim, i: number) => void): number {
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
function blitzShot(phase: number, at: (v: CutVictim) => Mark, lift: number) {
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

/** The pale blue of a soul: the one cold thing in all that red. */
const SOUL = '#a8dcff';

function riftrend() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const R1 = 0.75; // close behind: the cut hangs there
  const R2 = 1.0; // the hands reach
  const R3 = 1.8; // they pull it open
  const R4 = 3.0; // torn wide
  const R5 = 3.3; // the other side
  const R6 = 5.9; // the first soul goes
  const R7 = R6 + 3.6; // the last is taken
  const R8 = R7 + 0.15; // stillness
  const R9 = R8 + 1.15; // the world tears back in
  const R10 = R9 + 0.3; // the rip, beside them
  const R11 = R9 + 0.8; // shut to a line
  // The Demon Sword drinks them itself.
  const sword = c.blade === 'demonblade';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const cutX = X(4.2);
  const cutZ = Z(4.2);
  const cutY = ground(cutX, cutZ) + 2.2;
  const away = t > R5 && t < R9;
  // (The other world is far above this one, closed all round, so nothing of this one shows there.)
  const RY = g0 + 140;
  dark(t < R4 ? 0.55 * sm(seg(0, R2)) : away ? 0.9 : lerp(0.96, 0.25, seg(R10, c.dur)), away ? '#140004' : SOOT);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  slow(0.03);
  // The caster: a cut; stood with a hand out while the hands pull; then still on the water, where they stood (the move
  // never carries them anywhere: they come back to the very spot they left).
  stand(c.px, c.pz, c.yaw, away ? RY - ground(c.px, c.pz) : 0);
  const px = st.p.x;
  const pz = st.p.z;
  const g = away ? RY : ground(px, pz);
  if (away) prop(10, 'realm', c.px, RY, c.pz, 90, 1, BLOOD);
  if (on(0)) {
    act('1H_Melee_Attack_Slice_Horizontal', 0.6, true);
    sound('swing_heavy', px, pz, 100, 1);
    sound('cast_dark', px, pz, 80, 0.8);
  }
  if (on(0.6)) act('Spellcasting', R5 - 0.6, true);
  // The cut, the hands, the tear: the fingers push it open a little, then they pull it apart.
  const open = t < R2 + 0.3 ? 0 : t < R3 ? 0.15 * easeOut(seg(R2 + 0.3, R3)) : t < R4 ? 0.15 + 0.4 * easeOut(seg(R3, R4)) : lerp(0.55, 1, seg(R4, R5));
  const len = 4.5 * easeOut(seg(0.15, 0.7)) * (t < R4 ? 1 : 1 + 5 * easeIn(seg(R4, R5)));
  // (The slit shows only once the hands come through it: a red bar hanging in the air before that said nothing.)
  if (t > R2 - 0.1 && t < R5) {
    const pr = prop(3, 'tear', cutX, cutY, cutZ, len, easeOut(seg(R2 - 0.1, R2 + 0.15)), BLOOD);
    pr.h = open;
    pr.k = 1.05;
    pr.m = 0.8 * seg(R3, R4);
    if (t > R3 && Math.floor(t * 30) % 2 === 0) cinders(cutX, cutY, cutZ, 5, 4);
  }
  if (t > R2 && t < R4 + 0.3) {
    // The way the shot looks at the cut, and so which way its lips lie (the tear is turned to the camera, leaning).
    let fx = cutX - X(-2.9, 2);
    let fy = cutY - up(1.15);
    let fz = cutZ - Z(-2.9, 2);
    const fl = Math.hypot(fx, fy, fz) || 1;
    fx /= fl;
    fy /= fl;
    fz /= fl;
    const rl = Math.hypot(fz, fx) || 1;
    const rx = -fz / rl;
    const rz = fx / rl;
    const ux = -rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy;
    const lx = rx * Math.cos(1.05) - ux * Math.sin(1.05);
    const ly = -uy * Math.sin(1.05);
    const lz = rz * Math.cos(1.05) - uz * Math.sin(1.05);
    const W = len * (0.006 + 0.3 * open);
    const reach = easeOut(seg(R2, R2 + 0.5));
    const H = 1.3;
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1;
      // From the dark behind the cut, across from the other side, out through it and over its lip, the fingers
      // curled back round it.
      const out = Math.max(W * 0.85, 0.2);
      const back = lerp(2.4, 0.15, reach);
      const wx = cutX + lx * side * out + fx * back;
      const wy = cutY + ly * side * out + fy * back;
      const wz = cutZ + lz * side * out + fz * back;
      const hand = prop(6 + j, 'demonhand', cutX - lx * side * 1.1 + fx * 2.2, cutY - ly * side * 1.1 + fy * 2.2, cutZ - lz * side * 1.1 + fz * 2.2, H, 1, BLOOD);
      hand.tx = wx;
      hand.ty = wy;
      hand.tz = wz;
      hand.nx = lx * side + fx * 0.8;
      hand.ny = ly * side + fy * 0.8;
      hand.nz = lz * side + fz * 0.8;
      hand.m = side;
      hand.k = 0.4 + 0.6 * seg(R3, R4);
    }
  }
  if (on(R2)) sound('appear', px, pz, 100, 1);
  if (on(R3)) {
    shake(0.4);
    sound('rumble', cutX, cutZ, 110, 1);
  }
  if (t > R3 && t < R4) shake(0.15 + 0.3 * seg(R3, R4));
  if (on(R4)) {
    wham(0.9, BLOOD_CORE);
    lines(1);
    sound('portal_open', cutX, cutZ, 130, 1);
  }
  if (on(R5)) {
    flash(0.6);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      bolt(px + sx * 6, g + 3, pz + cz * 6, px + sx * 6 + qx * Math.sin(a) * 12, g + 3 + Math.cos(a) * 6, pz + cz * 6 + qz * Math.sin(a) * 12, 0.3, 0.5, BLOOD_CORE);
    }
    sound('explosion', px, pz, 120, 0.8);
  }
  // The other side: the black sun over the line of the horizon, its ring on the water; ripples where the caster steps.
  const sunX = X(36);
  const sunZ = Z(36);
  if (away) {
    const sun = prop(9, 'eclipse', sunX, RY + 10, sunZ, 13, sm(seg(R5, R5 + 0.4)), BLOOD);
    // (No bar for a horizon under it: seen from the water it was a flat red strip lying across the line of those caught.)
    sun.k = 0;
    if (Math.floor(t * 4) !== Math.floor((t - st.dt) * 4)) floor('ring', X(16), Z(16), 9, 0.6, { y: RY + 0.06, color: BLOOD, hot: 0.9, grow: 1.1, alpha: 0.7 });
    if (t > R8 && Math.floor((t - R8) * 2.6) !== Math.floor((t - st.dt - R8) * 2.6)) floor('ripples', px, pz, 2.2, 1, { y: RY + 0.06, color: BLOOD, grow: 2.2, hot: 0.7 });
    // (It swells with every soul it's fed.)
    if (!sword) sun.r = 13 * (1 + 0.16 * sm(seg(R6 + 1.4, R7)));
  }
  if (on(R8)) {
    if (!sword) act('2H_Melee_Idle', R9 - R8, true);
    sound('shimmer', px, pz, 90, 0.8);
  }
  // With the Demon Sword: held up, for what's coming to it; and at the last of them it blazes.
  if (sword) {
    if (on(R6 - 0.45)) {
      act('Spellcast_Raise', R9 - R6 + 0.45, true);
      sound('charge', px, pz, 110, 1);
    }
    if (t > R6 && t < R9) {
      const tip = bladeTip();
      const full = seg(R6 + 1.3, R7);
      card({ tile: 'flare', x: tip.x, y: tip.y, z: tip.z, size: 0.8 + 1.8 * full, life: 0.06, hot: 1, color: BLOOD_CORE });
      light(tip.x, tip.y, tip.z, 2 + 5 * full, 12, 0.08, BLOOD);
    }
    if (on(R7) && c.victims.length) {
      const tip = bladeTip();
      wham(0.7, BLOOD_CORE);
      flash(0.5);
      lines(0.8);
      sparks(tip.x, tip.y, tip.z, 50, 11, { life: 0.8, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, drag: 2 });
      card({ tile: 'shock', x: tip.x, y: tip.y, z: tip.z, size: 2, grow: 5, life: 0.45, face: 'camera', color: BLOOD, hot: 1 });
      floor('ripples', px, pz, 4, 1.2, { y: RY + 0.06, color: BLOOD, grow: 4, hot: 1 });
      sound('finisher', px, pz, 130, 0.9);
      // From here each swing hurls a slice, so many for each soul (see hurlSlice in sim.ts), on top of any still in it.
      st.p.slices += SLICES_PER_SOUL * c.victims.length;
    }
  }
  // Those caught, stood about the water anyhow, some way off: lost, they start this way and that, stop, look round,
  // start again; one here and there goes down on the water. Then they're lifted off it one after another, their souls
  // dragged out of them, and drop where they hung.
  const n = Math.max(1, c.victims.length);
  const OFF = 10.5; // (how far off the middle of them is)
  const STEP = 0.6;
  /** Where one of them is at a turn of his panic (the `k`th), and which way he sets off. */
  const spot = (i: number, k: number) => {
    const a = i * 2.4 + 0.7;
    const r = i ? 2.1 * Math.sqrt(i) + 0.5 * rnd(i, 60) : 0;
    const w = 1.5 * rnd(i, 61 + k) * (k ? 1 : 0);
    const b2 = rnd(i, 80 + k) * TAU;
    const along = OFF + Math.cos(a) * r * 0.75 + Math.cos(b2) * w * 0.7 + (c.victims[i]?.big ? 4 : (c.victims[i]?.u.def.scale ?? 1) > 1.25 ? 3 : 0);
    const side = Math.sin(a) * r + Math.sin(b2) * w;
    return { x: X(along, side), z: Z(along, side) };
  };
  const cower = (i: number) => i % 4 === 2;
  const LAST = 4;
  const panic = (i: number) => {
    const t1 = R5 + 0.15 + 0.35 * rnd(i, 59);
    const k = Math.max(0, Math.min(LAST, Math.floor((t - t1) / STEP) + 1));
    const from = spot(i, Math.max(0, k - 1));
    const to = spot(i, k);
    const at = t1 + (k - 1) * STEP;
    const go = k ? sm(seg(at, at + 0.34)) : 1;
    return { k, at, go, x: lerp(from.x, to.x, go), z: lerp(from.z, to.z, go), way: Math.atan2(to.x - from.x, to.z - from.z) };
  };
  const leaves = (i: number) => R6 + (i / n) * 1.4;
  /** Where the soul of the `i`th is at a time: out of his chest, up over him, and away in a curve to what takes it. */
  const goal = sword ? bladeTip() : { x: sunX - sx * 1.5, y: RY + 10, z: sunZ - cz * 1.5 };
  const soulAt = (i: number, time: number) => {
    const p = panic(i);
    const t0 = leaves(i);
    const s = c.victims[i].u.def.scale;
    const k1 = time <= t0 + 0.2 ? 0 : Math.min(1, (time - t0 - 0.2) / 0.55);
    const k2 = Math.max(0, Math.min(1, (time - t0 - 0.75) / 1.35));
    const w = k2 * k2 * (1.4 - 0.4 * k2);
    const hx = p.x + Math.sin(time * 7 + i) * 0.12 * k1;
    const hy = RY + 0.55 + (1.5 + 1.7 * easeOut(k1)) * s;
    const hz = p.z + Math.cos(time * 6 + i) * 0.12 * k1;
    // (By way of a point off to one side and high, each its own, so they stream in from all round.)
    const mx = (hx + goal.x) / 2 + qx * (rnd(i, 95) - 0.5) * 9;
    const my = Math.max(hy, goal.y) + 1 + 2.5 * rnd(i, 96);
    const mz = (hz + goal.z) / 2 + qz * (rnd(i, 95) - 0.5) * 9;
    const u = 1 - w;
    return { x: u * u * hx + 2 * u * w * mx + w * w * goal.x, y: u * u * hy + 2 * u * w * my + w * w * goal.y, z: u * u * hz + 2 * u * w * mz + w * w * goal.z, k1, w };
  };
  if (away) showAll();
  each((v, i) => {
    const t0 = leaves(i);
    const s = v.u.def.scale;
    const down = t0 + 0.8; // the thread snaps: he drops
    // (Even the great are brought here: it's another world, and they come back to where they stood.)
    const put = (x: number, y: number, z: number, spin = 0) => {
      hold(v, x, y, z, false, spin);
      if (v.big) Object.assign(v, { held: true, flat: false, x, y, z });
    };
    if (t < R5 || t >= R9) {
      if (t < R10) put(v.hx, v.hy, v.hz);
      if (on(R10)) fling(v, v.hx, v.hz, 0, 1, 0);
      return;
    }
    const p = panic(i);
    const low = cower(i) && p.k >= 3;
    if (t < t0) {
      put(p.x, RY, p.z);
      // Which way he faces: the way he runs, then snatching round; his head goes ahead of the rest of him.
      const beat = Math.floor((t - p.at) / 0.19);
      const turn = (rnd(i * 7 + p.k, 90 + beat) - 0.5) * 1.1;
      v.u.yaw = p.k ? p.way + (p.go < 1 || low ? 0 : turn) : c.yaw + Math.PI + (rnd(i, 58) - 0.5) * 2.4;
      v.look = p.go < 1 && p.k ? 0 : 1.05 * Math.sin((t - R5) * (8 + 3 * rnd(i, 57)) + i * 2);
      for (let k = 1; k <= LAST; k++) {
        const at = R5 + 0.15 + 0.35 * rnd(i, 59) + (k - 1) * STEP;
        if (at >= t0) break;
        if (on(at)) {
          if (cower(i) && k === 3) actOn(v, 'Lie_Down', 0.45, true);
          else if (!low) actOn(v, k % 2 ? 'Running_A' : 'Running_B', 0.36, true);
          floor('ripples', p.x, p.z, 1.1 * s, 0.7, { y: RY + 0.06, color: BLOOD, grow: 2.4, hot: 0.7 });
        }
        if (on(at + 0.36) && !low && at + 0.36 < t0) actOn(v, ['Dodge_Backward', 'Blocking', 'Hit_A', 'Hit_B'][Math.floor(rnd(i * 5 + k, 56) * 4)], 0.3, true);
      }
    } else {
      // Lifted by the chest, head thrown back, arms hanging; then let drop.
      const lift = 0.75 * sm(seg(t0, t0 + 0.4)) * (1 - easeIn(seg(down, down + 0.22)));
      put(p.x, RY + lift, p.z, -0.4 * sm(seg(t0, t0 + 0.35)) * (1 - seg(down, down + 0.2)));
      v.u.yaw = Math.atan2((sword ? px : sunX) - p.x, (sword ? pz : sunZ) - p.z);
    }
    if (on(t0)) {
      actOn(v, 'Jump_Idle', 0.9, true);
      card({ tile: 'flare', x: p.x, y: RY + 1.2 * s, z: p.z, size: 2.6 * s, life: 0.35, hot: 1, color: SOUL });
      sparks(p.x, RY + 1.2 * s, p.z, 14, 4, { life: 0.6, size: 0.2, color: '#ffffff', fadeTo: SOUL, gravity: -3, drag: 1.5 });
      sound('cast_dark', p.x, p.z, 120, 0.5);
    }
    if (on(down)) {
      // (What the sword does to them over and above the spell: as its blitz here used to.)
      c.total = true;
      if (sword) bonus(v, 0.4, false);
      finish(v, 0.7);
      if (v.u.state !== 'dead') actOn(v, 'Death_A', 0.7, true);
      cinders(p.x, RY + 1.2 * s, p.z, 14, 3);
      floor('ripples', p.x, p.z, 1.8 * s, 1, { y: RY + 0.06, color: BLOOD, grow: 2.8, hot: 0.9 });
      sound('poof', p.x, p.z, 120, 0.6);
    }
    // His soul.
    if (t > t0 + 0.2 && t < t0 + 2.1) {
      const h = soulAt(i, t);
      const tail = h.w > 0.03 ? soulAt(i, t - 0.17) : { x: p.x, y: RY + 1.1 * s, z: p.z };
      const near = 1 - 0.6 * easeIn(h.w);
      const pr = propTo(12 + i, 'soul', h.x, h.y, h.z, tail.x, tail.y, tail.z, 1.75 * s * near, sm(seg(t0 + 0.2, t0 + 0.45)), SOUL);
      pr.h = Math.min(1, 0.25 * h.k1 + h.w * 1.6);
      // (Looking back at what it was, or the lens's way.)
      pr.nx = c.shot.x + Math.sin(c.shot.yaw) * c.shot.d - h.x;
      pr.nz = c.shot.z + Math.cos(c.shot.yaw) * c.shot.d - h.z;
      light(h.x, h.y, h.z, 2.4, 6, 0.06, SOUL);
      if (h.w > 0.02) sparks(h.x, h.y, h.z, 2, 0.8, { life: 0.8, size: 0.34, color: '#ffffff', fadeTo: SOUL, drag: 1 });
    }
    if (on(t0 + 2.1)) {
      if (sword) {
        shake(0.2);
        card({ tile: 'shock', x: goal.x, y: goal.y, z: goal.z, size: 1.2, grow: 2.6, life: 0.25, face: 'camera', color: BLOOD, hot: 1 });
        sparks(goal.x, goal.y, goal.z, 10, 6, { life: 0.35, size: 0.2, color: BLOOD_CORE, fadeTo: BLOOD, drag: 3 });
      } else {
        card({ tile: 'flare', x: goal.x, y: goal.y, z: goal.z, size: 7, life: 0.3, hot: 0.9, color: BLOOD_CORE });
        card({ tile: 'ring', x: goal.x, y: goal.y, z: goal.z, size: 13, grow: 1.35, life: 0.5, face: 'camera', color: BLOOD, hot: 1 });
      }
      sound('shimmer', goal.x, goal.z, 130, 0.4);
    }
  });
  // Back: the world tears in round them; a rip beside them, shutting to a line.
  // (The long rip the world came back through, 30 wide and seen edge-on, was only ever a flat red bar across the
  // horizon: the return is a flash now, and the small rip beside them that shuts to a line.)
  if (t >= R10 && t < c.dur - 0.2) {
    const pr = prop(3, 'tear', px + qx * 1.8 + sx * 0.6, g + 1.5, pz + qz * 1.8 + cz * 0.6, 3.6, 1 - seg(R11 + 0.6, R11 + 0.9), BLOOD);
    pr.h = 0.9 * (1 - easeIn(seg(R10 + 0.2, R11 + 0.3)));
    pr.k = 0.5;
    pr.m = 0.9 * (1 - seg(R10, R11));
  }
  if (on(R9)) {
    flash(0.7);
    wham(0.8, BLOOD_CORE);
    sound('portal_open', px, pz, 120, 1);
  }
  if (on(R10)) {
    act('Idle', c.dur - R10, true);
    shock(px, pz, 12, 0.5, 0, BLOOD, 'ring');
  }
  if (on(R11 + 0.3)) {
    card({ tile: 'lance', x: px + qx * 1.8 + sx * 0.6, y: g + 1.5, z: pz + qz * 1.8 + cz * 0.6, size: 0.5, tall: 4, life: 0.4, hot: 1, color: BLOOD_CORE, rot: 0.5 });
    sound('block', px, pz, 90, 1);
  }

  // Wide behind, pushing in; close over the shoulder for the hands; into the tear; behind them on the water before
  // the sun; drifting; low on the water; high behind for the walk; and in front of them as the world comes back.
  if (t < R1) {
    const k = sm(seg(0, R1));
    camAt(lerp(X(-6, 3), X(-3.2, 2), k), g0 + lerp(2.4, 2.1, k), lerp(Z(-6, 3), Z(-3.2, 2), k), cutX, cutY - 0.4, cutZ, 14, 0.02);
    key(3.5, '#ffd8dc', 10);
  } else if (t < R4) {
    const k = seg(R1, R4);
    camAt(X(-3.2 + 0.6 * k, 2), up(1.15), Z(-3.2 + 0.6 * k, 2), cutX, cutY - 0.2, cutZ, 12, 0.02);
    key(4, '#ffd8dc', 8);
  } else if (t < R5) {
    const k = easeIn(seg(R4, R5));
    camAt(lerp(X(-2.6, 2), cutX - sx * 1.2, k), lerp(up(1.15), cutY, k), lerp(Z(-2.6, 2), cutZ - cz * 1.2, k), cutX + sx * 4, cutY, cutZ + cz * 4, 10, 0);
  } else if (t < R5 + 0.8) {
    // Behind the caster: the sun, and all of them small before it.
    const k = seg(R5, R5 + 0.8);
    camAt(X(-5 + k, 1.6), g + 2.4, Z(-5 + k, 1.6), X(12), g + 2.4, Z(12), 14, 0);
    key(3, '#ffb0b8', 8);
  } else if (t < R6 + (sword ? 0 : 0.25)) {
    // In close among them, never quite steady.
    const k = seg(R5 + 0.8, R6);
    const j = 0.08;
    camAt(X(OFF - 7.1 + 1.4 * k, 2.6 - 1.6 * k), g + 1.75 + j * Math.sin(t * 13), Z(OFF - 7.1 + 1.4 * k, 2.6 - 1.6 * k), X(OFF, -0.2) + j * Math.sin(t * 9), g + 1.35 + j * Math.sin(t * 11), Z(OFF, -0.2), 12, 0.03 * Math.sin(t * 2.3));
    key(4.5, '#ffc4c8', 12);
  } else if (!sword && t < R8) {
    // Low at their backs, looking up past them: out of them, and up into the sun.
    const k = sm(seg(R6 + 0.25, R7));
    camAt(X(OFF - 8.4 + 0.6 * k, -2.6 + 1.6 * k), g + 1.2 + 0.4 * k, Z(OFF - 8.4 + 0.6 * k, -2.6 + 1.6 * k), X(OFF + 3), g + lerp(2.6, 4, k), Z(OFF + 3), 12, 0.02);
    key(5, '#ffd8dc', 12);
  } else if (sword && t < R7 - 0.75) {
    // Over their shoulder, past the raised sword, at them: the souls come out of them and down the lens into the blade.
    const k = sm(seg(R6, R7 - 0.75));
    camAt(X(-3.1 + 0.4 * k, 2 - 0.3 * k), g + 1.5 - 0.3 * k, Z(-3.1 + 0.4 * k, 2 - 0.3 * k), X(OFF - 2, 0.6), g + 2.6, Z(OFF - 2, 0.6), 8, 0.02);
    key(4, '#ffc4c8', 8);
  } else if (sword && t < R9) {
    // And before the caster, low and close: the last of them go into the blade, and it blazes.
    const k = sm(seg(R7 - 0.75, R8 + 0.6));
    camAt(X(3.7 - 0.7 * k, -1.7 + 0.6 * k), g + 0.8, Z(3.7 - 0.7 * k, -1.7 + 0.6 * k), px, g + 1.85, pz, 12, -0.03);
    key(4, '#ffc4c8', 9);
  } else if (t < R10) {
    camAt(px - sx * 6 + qx * 1.5, g + 4.5, pz - cz * 6 + qz * 1.5, px + sx * 6, g + 1, pz + cz * 6, 16, 0);
    key(3, '#ffb0b8', 10);
  } else {
    camAt(px + sx * 5.5 - qx * 1.6, g + 1.5, pz + cz * 5.5 - qz * 1.6, px + qx * 0.9, up(0.55), pz + qz * 0.9, 14, -0.02);
    key(3.5, '#ffd8dc', 10);
  }
}
defineMove('riftrend', 'Rend Reality', riftrend, 12.7, 20, 8);

/**
 * Heavenbreak (a spell), cut to its reference clip's timing. A sigil draws itself on the ground round the caster;
 * the sword is raised and a red moon stands up in the sky; red lightning runs from the blade along the ground and
 * comes down out of the sky among those caught. A spark is thrown up into the sky, climbing in a spiral, and there
 * it opens into a vast sigil over the whole field. It comes down. Everything goes red, and the world breaks like
 * glass; after, the caster stands alone on a red plain under a red sky, pieces of it still coming down.
 */
function heavenbreak() {
  const c = st.c;
  const t = st.t;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const B1 = 0.6; // closer: the sword raised
  const B2 = 1.0; // the moon; the lightning
  const B3 = 3.3; // the wings flare
  const B4 = 4.0; // a spark thrown up
  const B5 = 6.0; // it opens into the sigil in the sky
  const B6 = 7.4; // the line frame
  const B7 = 7.6; // the sigil comes down
  const B8 = 8.7; // the red flood
  const B9 = 9.0; // the world breaks
  const B10 = 10.2; // the red plain
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const g = (st.c.mem[0] ??= gy()); // (as it was before it's broken: the shots stand on it)
  dark(t < B2 ? 0.7 * sm(seg(0, B1)) : t < B9 ? 0.85 : 0.92, t < B9 ? VOID : '#6a0012');
  if (t > 0.25 && t < c.dur - 0.4) apart();
  blaze(1);
  slow(t < B9 ? 0.03 : blitzing() ? 0.12 : 0.4);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('2H_Melee_Idle', B1, true);
    sound('cast_dark', px, pz, 80, 1);
  }
  // The sigil on the ground.
  if (t > 0.15 && t < B9) {
    const pr = prop(4, 'circle', px, g0 + 0.1, pz, 7 * easeOut(seg(0.15, 0.7)), 1, BLOOD);
    pr.h = 0.4;
  }
  if (on(0.15)) sound('appear', px, pz, 90, 1);
  if (on(B1)) {
    act('Spellcast_Raise', B2 - B1 + 0.2, true);
    sound('charge', px, pz, 100, 1);
  }
  // The moon.
  const moonX = AX(26);
  const moonZ = AZ(26);
  if (t > B2 && t < B9) {
    prop(10, 'orb', moonX, g + 22, moonZ, 20, 0.85 * sm(seg(B2, B2 + 0.5)), BLOOD);
  }
  if (on(B2)) {
    act('1H_Melee_Attack_Stab', 0.4, true);
    wham(0.6, BLOOD_CORE);
    sound('thunder', px, pz, 130, 1);
  }
  if (on(B2 + 0.4)) act('Blocking', B3 - B2 - 0.4, true);
  // Lightning: from the blade along the ground to them, and down out of the sky among them.
  if (t > B2 && t < B4) {
    beats(B2, B4, 22, (i) => {
      const v = V(i);
      const tx = v ? vx(v) : c.ax + (rnd(i, 1) - 0.5) * 8;
      const tz = v ? vz(v) : c.az + (rnd(i, 2) - 0.5) * 8;
      const bx = px + sx * 1.2 + qx * 0.4;
      const bz = pz + cz * 1.2 + qz * 0.4;
      if (i % 2 === 0) bolt(bx, ground(bx, bz) + 0.3, bz, tx, ground(tx, tz) + 0.2, tz, 0.22, 0.2, BLOOD_CORE);
      else bolt(tx + (rnd(i, 3) - 0.5) * 3, g + 26, tz + (rnd(i, 4) - 0.5) * 3, tx, ground(tx, tz), tz, 0.3, 0.2, BLOOD_CORE);
      if (v) {
        chip(v, 0.025);
        hitFx(tx, midY(v), tz, 1.6, BLOOD_CORE);
      }
      if (i % 3 === 0) sound('cast_lightning', tx, tz, 110, 0.7);
    });
    shake(0.12);
  }
  if (on(B3)) {
    cinders(px, up(0.8), pz, 40, 6);
    shock(px, pz, 10, 0.4, 0, BLOOD, 'puffRing');
    sound('cast_whoosh', px, pz, 90, 1);
  }
  // The spark, thrown up, climbing in a spiral; the sigil in the sky.
  // (The sigil opens round the moon, centred on it; it comes down on the field.)
  const sigX = moonX;
  const sigZ = moonZ;
  const sigY = g + 22;
  const skyX = AX(4);
  const skyZ = AZ(4);
  if (on(B4)) {
    act('Throw', 0.6, true);
    sound('cast_fire', px, pz, 100, 1);
  }
  if (t > B4 + 0.25 && t < B5 + 0.1) {
    const k = easeOut(seg(B4 + 0.25, B5));
    const a = k * TAU * 3;
    const r = 1.6 * (1 - k * 0.6);
    const ox = lerp(px + sx * 0.6, sigX, k) + qx * Math.cos(a) * r;
    const oy = lerp(up(1.1), sigY, k) + Math.sin(a) * r * 0.3;
    const oz = lerp(pz + cz * 0.6, sigZ, k) + qz * Math.cos(a) * r;
    prop(11, 'orb', ox, oy, oz, 0.9, 1, BLOOD);
    if (Math.floor(t * 30) % 2 === 0) cinders(ox, oy, oz, 4, 1);
    ribbon(12, lerp(px + sx * 0.6, sigX, k), oy, lerp(pz + cz * 0.6, sigZ, k), ox, oy, oz, -3.5, 0.25, 0.8, BLOOD_CORE, sx, 0.6, cz);
  }
  if (t > B5 && t < B9) {
    const fall = easeIn(seg(B7, B8));
    const y = lerp(sigY, g + 0.4, fall);
    const cx = lerp(sigX, skyX, fall);
    const cz2 = lerp(sigZ, skyZ, fall);
    const pr = prop(13, 'circle', cx, y, cz2, 3 + 24 * easeOut(seg(B5, B5 + 1)), 1, BLOOD_CORE);
    pr.h = -0.5;
    if (t < B7) card({ tile: 'heptagram', x: sigX, y: sigY, z: sigZ, size: 2 + 48 * easeOut(seg(B5, B5 + 1)), life: 0.05, hot: 0.8, alpha: 0.6, spin: 0.4, color: BLOOD });
  }
  if (on(B5)) {
    wham(0.7, BLOOD_CORE);
    sound('portal_open', sigX, sigZ, 140, 1);
    sound('rumble', sigX, sigZ, 140, 1);
  }
  if (on(B6)) {
    frame(0.08, BLOOD);
    sound('finisher', px, pz, 130, 0.6);
  }
  // It comes down: the red flood; those caught lifted, arms flung out.
  if (on(B7)) {
    lines(1);
    sound('dive', skyX, skyZ, 140, 1);
  }
  each((v, i) => {
    if (t < B7) hold(v, v.hx, v.hy, v.hz);
    else if (t < B9) hold(v, v.hx, v.hy + 1.6 * easeOut(seg(B7, B8)), v.hz, false, 0.2 * i);
  });
  if (t > B7 && t < B9) {
    beats(B7, B9, 10, (i) => bolt(skyX + (rnd(i, 5) - 0.5) * 20, g + 20, skyZ + (rnd(i, 6) - 0.5) * 20, skyX + (rnd(i, 7) - 0.5) * 16, g, skyZ + (rnd(i, 8) - 0.5) * 16, 0.35, 0.2, BLOOD_CORE));
    shake(0.3);
  }
  if (on(B8)) {
    wham(1.2, BLOOD_CORE);
    floor('ragged', skyX, skyZ, 26, c.dur - B8, { grow: 1.2, color: BLOOD, hot: 1 });
    card({ tile: 'flare', x: skyX, y: g + 1, z: skyZ, size: 40, life: 0.4, face: 'ground', hot: 1, color: '#ff7a3a' });
    light(skyX, g + 4, skyZ, 18, 60, 1, '#ff5a3a');
    sound('explosion', skyX, skyZ, 140, 1);
    crater(skyX, skyZ, 7);
  }
  // The world breaks.
  if (t > B9 && t < c.dur) prop(14, 'shards', px + sx * 3, g + 4, pz + cz * 3, 14, 1 - seg(B10 + 2, c.dur), BLOOD).h = easeOut(seg(B9, B10 + 2.5));
  if (on(B9)) {
    wham(2, BLOOD_CORE);
    flash(1);
    shake(1);
    each((v, i) => {
      // (With the Demon Sword in hand this leaves them alive: the blitz that follows is what fells them.)
      if (blitzing()) chip(v, 0.55);
      else finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BLOOD_CORE);
      // (Without the blitz to follow, they're thrown on out away from the caster, in front of the last shots, and come
      // down on the red plain before it ends; thrown back from the sigil's fall they went over the caster's head and
      // out of every shot, to drop out of nowhere once it was over.)
      if (blitzing()) fling(v, skyX, skyZ, 6 + (i % 3) * 2, 6 + (i % 2) * 3, 0.15);
      else fling(v, px, pz, 3 + (i % 3), 5 + (i % 2) * 2, 0.1);
    });
    act('Idle', c.dur - B9, true);
    sound('clang_big', px, pz, 140, 1);
    sound('finisher', px, pz, 140, 1);
  }
  if (t > B9) {
    beats(B9, c.dur, 26, (i) => card({ tile: 'glint', x: px + (rnd(i, 9) - 0.5) * 16, y: g + 6 + rnd(i, 10) * 6, z: pz + (rnd(i, 11) - 0.5) * 16, size: 0.6 + rnd(i, 12) * 0.8, life: 2, vy: -3, spin: 3, hot: 1, color: BLOOD_CORE }));
    if (Math.floor(t * 30) % 3 === 0) cinders(px + (rnd(Math.floor(t * 30), 13) - 0.5) * 10, g + 0.3, pz + (rnd(Math.floor(t * 30), 14) - 0.5) * 10, 3, 1.5);
  }

  // Wide behind as the sigil draws; low beside for the raised sword; low behind and to the left under the moon and
  // the lightning; low behind for the throw; up after the spark and the sigil; wide as it comes down; beside as it
  // breaks; and drawing back over the red plain.
  if (t < B1) camAt(X(-5, 0.6), g0 + 3.4, Z(-5, 0.6), X(1), g0 + 0.4, Z(1), 14, 0);
  else if (t < B2) {
    camAt(X(-2.6, 2.6), g0 + 0.8, Z(-2.6, 2.6), px, up(0.8), pz, 10, 0.03);
    key(4, '#ffd8dc', 8);
  } else if (t < B4) {
    const k = seg(B2, B4);
    camAt(X(-5 + 0.8 * k, -3), g0 + 1, Z(-5 + 0.8 * k, -3), X(6), g0 + 3, Z(6), 16, -0.02);
    key(3.5, '#ffd8dc', 10);
  } else if (t < B4 + 0.7) {
    camAt(X(-3.2, 1.2), g0 + 0.6, Z(-3.2, 1.2), X(4), g0 + 3, Z(4), 14, 0.02);
    key(4, '#ffd8dc', 8);
  } else if (t < B6) {
    const k = t < B5 ? easeOut(seg(B4 + 0.25, B5)) : 1;
    camAt(X(-5, 1.5), g0 + 0.8, Z(-5, 1.5), lerp(skyX, sigX, k), lerp(up(1), sigY, k), lerp(skyZ, sigZ, k), 20, 0);
  } else if (t < B8 + 0.3) {
    const k = sm(seg(B7, B8));
    camAt(X(-8, 3), g0 + 2, Z(-8, 3), lerp(sigX, skyX, k), lerp(sigY, g + 4, k), lerp(sigZ, skyZ, k), 18, 0.02);
  }
  else if (t < B10) {
    camAt(px + qx * 4 - sx * 3, g + 1.5, pz + qz * 4 - cz * 3, skyX, g + 3, skyZ, 16, 0.03);
    key(4, '#ffb0b8', 10);
  } else {
    const k = sm(seg(B10, c.dur));
    // (Over the caster to where the foes come down.)
    camAt(X(-6 - 6 * k, 2), g0 + 1.2 + 2 * k, Z(-6 - 6 * k, 2), X(blitzing() ? 0 : 5), g0 + 1, Z(blitzing() ? 0 : 5), 14, 0);
  }
  // The Demon Sword: while they hang in the air over the broken world, a blitz through every one of them; when the
  // cuts open they're thrown again. (Seen wide, from behind and off to the side.)
  const inAir = (v: CutVictim) => ({ x: v.u.x, y: v.u.y + v.u.def.scale * 0.9, z: v.u.z });
  // (When the cuts open they're struck down out of the air, and the world runs again so they hit the ground.)
  const bp = blitz(B9 + 0.6, inAir, 0, (v, i) => {
    finish(v, 0.3);
    fling(v, px, pz, 2 + (i % 3), -14, 0);
  });
  if (bp) blitzShot(bp, inAir, 0);
  if (blitzing() && t > blitzTimes(B9 + 0.6).cut) slow(0.8);
}
defineMove('heavenbreak', 'Heavenbreak', heavenbreak, 14.3, 22, 9);
