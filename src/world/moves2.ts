/* The arms' special moves: one for each of the ten weapons that aren't a staff. Cutaways like the first six (see
   moves.ts, whose phrases these borrow): the world stops, the camera is placed shot by shot, power gathers, and the
   whole of it comes down. They're drawn with the stage's newer props (props2.ts): chains of light out of gates in the
   air, the weapons themselves grown as tall as towers, blades of wind, seals, whirlwinds, rock.

   Each reads the same way: the beats (T1, T2...), the caster, those caught, the props, what lands when, and last the
   camera, shot by shot. Times are real seconds from the cast. */
import { act, actOn, AX, AZ, beats, blaze, bolt, cam, camAt, card, chip, chipAll, clamp01, crater, CutVictim, dark, during, each, easeIn, easeOut, finish, flash, fling, frame, ground, GUN_SIDE, hold, lerp, light, lines, midY, on, pin, prop, propTo, punch, rnd, scorch, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, vanish, vx, vz, X, Z } from './cutaway';
import { floor, jolt, strike } from './spells';
import { aloft, boom, defineMove, dusk, flare, gather, gy, hitFx, onMe, pillar, shock, shoulder, slashAt, wham } from './moves';

const TAU = Math.PI * 2;
const CRIMSON = '#ff2a4a';
const CRIMSON_CORE = '#ffd6de';
const FANG = '#3fd0ff';
const PIERCE = '#b06aff';
const PIERCE_CORE = '#f3e6ff';
const AMBER = '#ffb040';
const AMBER_CORE = '#fff2c8';
const FANG_CORE = '#e8fbff';
/** Things done one after another from `a`, `step` apart, each lasting `len`: `f(i, k)` for each one under way (k: how
    far through it, 0..1). */
function run(a: number, step: number, n: number, len: number, f: (i: number, k: number) => void) {
  const t = st.t;
  for (let i = 0; i < n; i++) {
    const t0 = a + i * step;
    if (t >= t0 && t < t0 + len) f(i, (t - t0) / len);
  }
}
/** The i-th of those caught, round and round. */
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];
/** The world all but stopped until `until`, then let go. */
const held = (until: number, k = 0.04) => slow(st.t < until ? k : lerp(0.12, 0.55, seg(until + 0.3, st.c.dur)));
/** A card standing in the air across the move's line (a gate, a ring before a muzzle), turned by `a`. */
function standing(tile: 'compass' | 'heptagram' | 'ring' | 'circle' | 'sigil', x: number, y: number, z: number, size: number, life: number, a = st.c.yaw, grow = 1, spin = 1.5) {
  card({ tile, x, y, z, size, grow, life, face: 'yaw', yaw: a, spin, hot: 0.9, hold: 0.85 });
}

// ---------------------------------------------------------------------------------------------------------------------
// Spirit Chains: Heaven's Fetters.

/**
 * Heaven's Fetters. The arm goes up, and gates open in the air all round the foe: out of each a chain of light, and
 * every one finds somebody. Those caught are hauled off the ground and drawn together into one knot over the middle of
 * it; then the caster brings the arm down, and the knot goes into the ground.
 */
function fetters() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.75; // the chains fly
  const T2 = 1.7; // drawn together
  const T3 = 2.55; // the pull
  const T4 = 2.75; // the ground
  const N = 8;
  dusk(0.75, T4 + 0.4);
  blaze(clamp01(seg(0, 0.5)));
  stand(c.px, c.pz);
  if (on(0)) {
    act('Spellcast_Raise', T3, true);
    sound('gather', c.px, c.pz, 60, 0.8);
  }
  if (on(T3 - 0.1)) act('2H_Melee_Attack_Chop', 0.5, true);
  if (t < T1) beats(0.05, T1, 5, (i) => gather(st.p.x, up(1.05), st.p.z, 2.6, 6, 0.3, i * 7));

  // The gates: a ring of them standing in the air round the heart, each facing in.
  const gate = (i: number) => {
    const a = c.yaw + (i / N) * TAU + 0.4;
    const r = 9 + (i % 2) * 1.6;
    return { x: c.ax + Math.sin(a) * r, y: g + 4 + (i % 3) * 1.7, z: c.az + Math.cos(a) * r, a };
  };
  beats(0.08, T1 - 0.12, N, (i) => {
    const q = gate(i);
    standing('compass', q.x, q.y, q.z, 3.4, T4 - st.t + 0.25, q.a, 1.1, 1.6);
    standing('ring', q.x, q.y, q.z, 0.6, 0.45, q.a, 7, 0);
    flare(q.x, q.y, q.z, 2.6, 0.4);
    sound('shimmer', q.x, q.z, 60, 0.5);
  });

  // Those caught: hauled up as their chain takes hold, drawn into a knot over the middle, and put into the ground.
  const rise = easeOut(seg(T1 + 0.15, T1 + 0.5));
  const knot = sm(seg(T2, T3 - 0.2));
  const drop = easeIn(seg(T3, T4));
  if (t >= T1 + 0.15 && t < T4) {
    each((v, i) => {
      const a = (i / Math.max(1, c.victims.length)) * TAU;
      const x = lerp(v.hx, c.ax + Math.sin(a) * 1.1, knot * 0.9);
      const z = lerp(v.hz, c.az + Math.cos(a) * 1.1, knot * 0.9);
      const y = ground(x, z) + (1.6 * rise + 3.6 * knot + Math.sin(t * 3 + i) * 0.12) * (1 - drop);
      hold(v, x, y, z, false, knot * Math.sin(t * 2 + i) * 0.4);
    });
  }
  // The chains: out of each gate to its mark, and fast to them till the end.
  if (t >= T1 && t < T4) {
    for (let i = 0; i < N; i++) {
      const v = V(i);
      const q = gate(i);
      const out = easeOut(seg(T1 + i * 0.04, T1 + i * 0.04 + 0.16));
      if (out <= 0) continue;
      const tx = v ? vx(v) : c.ax;
      const ty = v ? midY(v) : g + 1.5;
      const tz = v ? vz(v) : c.az;
      propTo(i, 'chain', q.x, q.y, q.z, lerp(q.x, tx, out), lerp(q.y, ty, out), lerp(q.z, tz, out), 0.34, 1).h = 0.5 * (1 - knot) * out;
    }
  }
  beats(T1 + 0.16, T1 + 0.16 + N * 0.04, N, (i) => {
    const v = V(i);
    if (!v) return;
    chip(v, 0.035);
    hitFx(vx(v), midY(v), vz(v), 1.6);
    actOn(v, 'Hit_A', 0.3);
    shake(0.3);
    sound('block', vx(v), vz(v), 60, 0.7);
  });
  beats(T2 + 0.1, T3 - 0.2, 5, () => {
    chipAll(0.02);
    shake(0.2);
    each((v) => sparks(vx(v), midY(v), vz(v), 5, 5, { life: 0.3, size: 0.2, color: c.core, fadeTo: c.color, drag: 4 }));
  });
  if (on(T3)) {
    lines(1);
    sound('swing_heavy', c.px, c.pz, 60, 1);
  }
  if (on(T4)) {
    wham(1.4, c.core);
    each((v) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 4, 5, 0.05);
    });
    boom(c.ax, g, c.az, 7);
    pillar(c.ax, c.az, 3, 20, 0.6, c.core);
    shock(c.ax, c.az, 20, 0.5, 0, c.core);
    shock(c.ax, c.az, 30, 0.8, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 4.5);
    // The chains go to pieces.
    for (let i = 0; i < N; i++) {
      const q = gate(i);
      for (let k = 1; k <= 3; k++) sparks(lerp(q.x, c.ax, k / 4), lerp(q.y, g + 1, k / 4), lerp(q.z, c.az, k / 4), 6, 5, { life: 0.7, size: 0.3, color: c.core, fadeTo: c.color, gravity: 7, drag: 1.5 });
    }
    light(c.ax, g + 2, c.az, 9, 40, 1.2, c.core);
    sound('slam', c.ax, c.az, 80, 1);
  }
  held(T4);

  // Close on the arm going up; wide and turning as the gates open and the chains fly; low under the knot; side on for
  // the pull; and out.
  if (t < T1 - 0.2) onMe(0.55, lerp(3, 2.4, seg(0, T1)), -0.02, -4, 0.05, 0.6);
  else if (t < T2) cam(c.ax, g + 3.5, c.az, 2.2 + 0.9 * seg(T1 - 0.2, T2), lerp(18, 14.5, seg(T1 - 0.2, T2)), 0.2, 10, 0.03);
  else if (t < T3) cam(c.ax, g + 4.2, c.az, 0.9 + 0.3 * seg(T2, T3), 8.5, -0.22, 6, 0.08);
  else if (t < T4 + 0.12) camAt(AX(0, 15), g + 3.2, AZ(0, 15), c.ax, g + 2.6, c.az, 14, -0.04);
  else cam(c.ax, g + 1.5, c.az, Math.PI * 0.5 + 0.3, lerp(11, 16, easeOut(seg(T4, c.dur))), 0.2, 8, -0.04);
}
defineMove('fetters', "Heaven's Fetters", fetters, 3.9, 18, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: Crimson Requiem.

/**
 * Crimson Requiem. A column of crimson fire stands up behind the caster and petals of it lift off into the air. The
 * scythe goes round, and round again, each turn a ring of red cut through everyone near; then the caster is gone, a
 * blinding line drawn through all of them, and behind them it bursts in a cross of light that throws them up. The
 * caster is over them: a rain of red cuts falls through them, and one last stroke, top to bottom, brings them down.
 * The caster rises with the scythe up and the fire stands behind them again.
 */
function harvest() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = CRIMSON;
  c.core = CRIMSON_CORE;
  const T1 = 0.6; // the first turn
  const T2 = 0.95; // the second
  const T3 = 1.45; // through them
  const T4 = 1.75; // the cross bursts
  const T5 = 2.1; // above them: the rain of cuts
  const T6 = 3.05; // the last stroke
  const T7 = 3.45; // the pose
  const HIGH = 5.5;
  dusk(0.85, T7 + 0.4, 0.35, '#160208');
  blaze(clamp01(seg(0, 0.4)));
  // The caster: where they stand; gone through them to the far side; over them; down; up on their feet facing back.
  const far = t >= T3;
  const lift = t < T5 - 0.15 ? 0 : t < T6 ? HIGH * easeOut(seg(T5 - 0.15, T5 + 0.1)) : HIGH * (1 - easeIn(seg(T6 - 0.05, T6 + 0.1)));
  if (!far) stand(c.px, c.pz, c.yaw);
  else if (t < T5 - 0.15) stand(AX(4.5), AZ(4.5), c.yaw + Math.PI);
  else stand(AX(0.8), AZ(0.8), c.yaw + Math.PI, lift);
  if (t >= T3 - 0.05 && t < T3 + 0.12) vanish();
  if (on(0)) {
    act('2H_Melee_Idle', T1 - 0.15, true);
    sound('cast_fire', c.px, c.pz, 60, 1);
  }
  if (on(T1 - 0.12)) act('2H_Melee_Attack_Spinning', 0.4, true);
  if (on(T2 - 0.1)) act('2H_Melee_Attack_Spin', 0.4, true);
  if (on(T3 + 0.1)) act('2H_Melee_Attack_Slice', 0.35, true);
  for (let i = 0; i < 3; i++) if (on(T5 + i * 0.3)) act(i % 2 ? '2H_Melee_Attack_Slice' : '2H_Melee_Attack_Spin', 0.3, true);
  if (on(T6 - 0.15)) act('2H_Melee_Attack_Chop', 0.4, true);
  if (on(T7)) act('Spellcast_Raise', c.dur - T7, true);

  // The fire behind them, and petals lifting off it: at the start and again at the end.
  const fire = (x: number, z: number, k: number) => {
    if (k <= 0) return;
    pillar(x, z, 2.6, 13, 0.12, CRIMSON);
    card({ tile: 'flame', x, y: ground(x, z), z, size: 3.4, tall: 3.2, life: 0.12, face: 'stand', hot: 0.9, alpha: k, color: CRIMSON });
  };
  if (t < T1 + 0.2) fire(X(-1.4), Z(-1.4), 1 - seg(T1, T1 + 0.2));
  if (t >= T7) fire(st.p.x - Math.sin(st.p.yaw) * 1.4, st.p.z - Math.cos(st.p.yaw) * 1.4, seg(T7, T7 + 0.2));
  if (t < T1 || t >= T7) beats(t < T1 ? 0 : T7, t < T1 ? T1 : c.dur, 6, (i) => sparks(st.p.x, up(0.6), st.p.z, 6, 2.5, { life: 1.4, size: 0.22, color: '#ff4466', fadeTo: '#5a0010', gravity: -0.8, drag: 0.6, spread: 2 + (i % 3) }));

  // Those caught: held where they stand, nudged up by each turn, thrown up by the cross, knotted in the air, then down.
  const upK = easeOut(seg(T4, T4 + 0.3));
  const downK = easeIn(seg(T6, T6 + 0.12));
  if (t >= T1 && t < T6 + 0.12) each((v, i) => {
    const a = (i / Math.max(1, c.victims.length)) * TAU;
    const off = i === 0 ? 0 : 0.9 + (i % 3) * 0.4;
    const kx = lerp(v.hx, c.ax + Math.sin(a) * off, upK);
    const kz = lerp(v.hz, c.az + Math.cos(a) * off, upK);
    const nudge = 0.5 * seg(T1, T1 + 0.15) + 0.4 * seg(T2, T2 + 0.15);
    const y = v.hy + (nudge + (HIGH - 1.2 + Math.sin(t * 7 + i) * 0.25) * upK) * (1 - downK);
    hold(v, kx, y, kz, false, t >= T4 ? (t - T4) * (5 + i) : 0);
  });
  else if (t < T1) pin();
  // The two turns: a ring of red round the caster, reaching through all of them, and a cut on each.
  for (const [i, at] of [T1, T2].entries()) {
    if (!on(at)) continue;
    const y = up(0.45);
    card({ tile: 'crescent', x: c.px, y, z: c.pz, size: 15, grow: 1.25, life: 0.32, face: 'ground', rot: c.yaw + i * 2.4, spin: i ? -9 : 9, hot: 1, hold: 0.3 });
    card({ tile: 'thickRing', x: c.px, y, z: c.pz, size: 6, grow: 2.6, life: 0.3, face: 'ground', hot: 1, color: CRIMSON_CORE });
    card({ tile: 'crescent', x: c.px, y: y + 0.4, z: c.pz, size: 18, grow: 1.1, life: 0.25, face: 'ground', rot: c.yaw + i * 2.4 + 0.6, color: '#2a0008', alpha: 0.6, smoke: true });
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 1.8);
      sparks(vx(v), midY(v), vz(v), 8, 6, { life: 0.8, size: 0.22, color: '#ff4466', fadeTo: '#5a0010', gravity: 2, drag: 1.2 });
    });
    shake(0.45);
    punch(0.4);
    lines(0.5);
    sound('swing_heavy', c.px, c.pz, 70, 1);
    sound('hit_heavy', c.ax, c.az, 70, 0.7);
  }
  // Through them: one blinding line from where they stood to beyond them.
  if (on(T3)) {
    const y = up(0.5);
    streak(c.px, y, c.pz, AX(4.5), y, AZ(4.5), 1.6, 0.35, '#ffffff');
    card({ tile: 'trace', x: c.ax, y: g + 1.3, z: c.az, size: 4, stretch: 7, life: 0.35, face: 'yaw', yaw: c.yaw + Math.PI / 2, hot: 1, color: CRIMSON_CORE, hold: 0.4 });
    card({ tile: 'crescent', x: c.ax, y: g + 1.3, z: c.az, size: 16, stretch: 1.8, grow: 1.3, life: 0.35, rot: 0.2, hot: 1, hold: 0.3 });
    each((v) => chip(v, 0.08));
    frame(0.06, '#000000');
    flash(0.4);
    lines(1);
    sound('blink', c.px, c.pz, 70, 1);
    sound('swing_heavy', c.ax, c.az, 80, 1);
  }
  // Behind them it bursts: a cross of light, the red torn loose, and up they go.
  if (on(T4)) {
    card({ tile: 'cross', x: c.ax, y: g + 1.6, z: c.az, size: 18, grow: 1.3, life: 0.4, hot: 1, color: '#ffffff', hold: 0.25 });
    card({ tile: 'flare', x: c.ax, y: g + 1.6, z: c.az, size: 12, grow: 1.4, life: 0.4, hot: 1, color: CRIMSON });
    card({ tile: 'impact', x: c.ax, y: g + 1.6, z: c.az, size: 9, grow: 1.6, life: 0.35, hot: 1, color: CRIMSON, rot: 0.4 });
    for (let k = 0; k < 4; k++) slashAt(c.ax, g + 1.2 + k * 0.4, c.az, 7, rnd(k, 71) * Math.PI, k % 2 ? CRIMSON_CORE : CRIMSON);
    each((v) => {
      chip(v, 0.1);
      hitFx(vx(v), midY(v), vz(v), 2.6);
    });
    sparks(c.ax, g + 1.6, c.az, 60, 14, { life: 1.2, size: 0.3, color: '#ff4466', fadeTo: '#3a0008', gravity: 3, drag: 0.8 });
    wham(1.1, CRIMSON_CORE);
    sound('explosion', c.ax, c.az, 90, 0.8);
  }
  // The rain of cuts: from above, at every slant, falling through the knot of them.
  const ky = g + HIGH - 0.2;
  beats(T5, T6 - 0.1, 12, (i) => {
    const rot = (rnd(i, 81) - 0.5) * 1.6 + Math.PI / 2;
    const sx = (rnd(i, 82) - 0.5) * 3;
    card({ tile: 'crescent', x: c.ax + Math.cos(c.yaw) * sx, y: ky + (rnd(i, 83) - 0.5) * 1.6, z: c.az - Math.sin(c.yaw) * sx, size: 7, stretch: 1.7, grow: 1.25, life: 0.24, face: 'yaw', yaw: c.yaw + Math.PI / 2 + (rnd(i, 84) - 0.5), rot, hot: 1, hold: 0.25, color: i % 3 ? CRIMSON : CRIMSON_CORE });
    streak(c.ax + Math.cos(c.yaw) * sx, ky + 4, c.az - Math.sin(c.yaw) * sx, c.ax - Math.cos(c.yaw) * sx, ky - 3, c.az + Math.sin(c.yaw) * sx, 0.3, 0.16, CRIMSON_CORE);
    const v = V(i);
    if (v) {
      chip(v, 0.05);
      hitFx(vx(v), midY(v), vz(v), 1.6);
    }
    sparks(c.ax, ky, c.az, 6, 6, { life: 1, size: 0.2, color: '#ff4466', fadeTo: '#3a0008', gravity: 2.5, drag: 1 });
    shake(0.2);
    if (i % 2 === 0) sound(i % 4 ? 'swing' : 'swing_heavy', c.ax, c.az, 70, 0.8);
  });
  // The last stroke: the scythe as tall as a tree, top to bottom, and the ground broken under them.
  if (during(T6 - 0.2, T6 + 0.15)) {
    const k = sm(seg(T6 - 0.2, T6));
    const hx = AX(0.8);
    const hz = AZ(0.8);
    const hy = g + HIGH * (1 - k) + 1;
    const L = 6;
    const lean = lerp(-0.4, 2.6, k);
    const yaw = c.yaw + Math.PI;
    propTo(0, 'scythe', hx, hy, hz, hx + Math.sin(yaw) * Math.sin(lean) * L, hy + Math.cos(lean) * L, hz + Math.cos(yaw) * Math.sin(lean) * L, L, 1 - seg(T6 + 0.05, T6 + 0.15)).h = yaw + Math.PI * 0.5;
  }
  if (on(T6)) {
    const hx = c.ax;
    const hz = c.az;
    wham(1.5, CRIMSON_CORE);
    crater(hx, hz, 7.5);
    each((v, i) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, hx, hz, 4 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.05);
    });
    card({ tile: 'crescent', x: hx, y: g + 3, z: hz, size: 16, stretch: 1.5, grow: 1.3, life: 0.4, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: Math.PI / 2, hot: 1, hold: 0.3 });
    boom(hx, g, hz, 8, CRIMSON, '#2a0810');
    shock(hx, hz, 28, 0.55, 0, CRIMSON);
    shock(hx, hz, 36, 0.8, 0.06, CRIMSON_CORE, 'ring');
    pillar(hx, hz, 3, 18, 0.6, CRIMSON);
    sparks(hx, g + 1, hz, 70, 12, { life: 1.6, size: 0.28, color: '#ff4466', fadeTo: '#3a0008', gravity: 1.5, drag: 0.7 });
    light(hx, g + 2, hz, 10, 36, 1, CRIMSON);
    sound('slam', hx, hz, 80, 1);
    sound('finisher', hx, hz, 80, 1);
  }
  slow(t < T6 ? 0.03 : lerp(0.12, 0.55, seg(T6 + 0.3, c.dur)));

  // In front of the caster, low, with the fire behind them; high and wide for the turns; side on and low as the line
  // goes through; close on the cross; under them looking up at the rain; wide as it lands; and in front again.
  if (t < T1 - 0.1) onMe(0.35 - t * 0.4, lerp(4.2, 5.2, seg(0, T1)), 0.02, 6, 0.04, 0.55);
  else if (t < T3) cam(lerp(c.px, c.ax, 0.4), g + 1, lerp(c.pz, c.az, 0.4), 2.1, 15, 0.45, 8, 0);
  else if (t < T4) cam(c.ax, g + 1.2, c.az, Math.PI * 0.5, 10, 0.06, 12, 0.12);
  else if (t < T5) cam(c.ax, g + 3, c.az, 0.9 + (t - T4), 9, 0.1, 6, -0.1);
  else if (t < T6) camAt(AX(-3.5, 4), g + 0.8, AZ(-3.5, 4), c.ax, g + HIGH - 0.5, c.az, 12, 0.08 * Math.sin(t * 3));
  else if (t < T7) cam(c.ax, g + 1.6, c.az, Math.PI * 0.35, lerp(10, 15, easeOut(seg(T6, T7))), 0.22, 8, -0.04);
  else onMe(Math.PI + 0.25, lerp(6, 5, seg(T7, c.dur)), 0.04, 4, 0, 0.6);
}
defineMove('harvest', 'Crimson Requiem', harvest, 4.4, 16, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Demon Sword: Blood Eclipse.

const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';
const BLACK_RED = '#1a0207';

/**
 * Blood Eclipse. The wings open, and claws of shadow come out of the dark behind the caster, take each of them and
 * lift them off the ground. The sun goes out: a black sun ringed in red hangs over them, and its reflection lies on
 * the ground under it like a pool of blood. They hang under it while it drinks. The caster cuts once, upward, and a
 * wave of red crystal blades tears up out of the ground from the caster's feet through all of them; then the eclipse
 * comes down.
 */
function bloodeclipse() {
  const c = st.c;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const t = st.t;
  const g = gy();
  const T1 = 0.6; // the claws
  const T2 = 1.0; // they're lifted
  const T3 = 1.25; // the sun goes out
  const T4 = 2.75; // the cut, and the blades come up
  const T5 = 3.45; // the eclipse comes down
  const SKY = 13;
  const N = 5;
  dark(sm(seg(0.1, T3)) * 0.92 * (1 - seg(T5 + 0.3, T5 + 1)), '#120004');
  blaze(clamp01(seg(0, 0.4)));
  stand(c.px, c.pz);
  if (on(0)) {
    act('Spellcast_Raise', T4 - 0.15, true);
    sound('cast_dark', c.px, c.pz, 60, 1);
    sound('rumble', c.ax, c.az, 80, 0.8);
  }
  if (on(T4 - 0.15)) act('1H_Melee_Attack_Slice_Diagonal', 0.5, true);
  // The wings open: red light pouring off the caster's back.
  if (t < T2) beats(0, T2, 6, (i) => sparks(X(-0.4), up(0.7), Z(-0.4), 8, 5, { life: 0.6, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -2, drag: 2 }));
  // The claws: out of the dark behind the caster, each to someone, dragging them up.
  const claw = (i: number) => ({ x: X(-1.2, (i - (N - 1) / 2) * 1.4), y: up(1.2) + (i % 2) * 0.8, z: Z(-1.2, (i - (N - 1) / 2) * 1.4) });
  const rise = easeOut(seg(T2, T3 + 0.3));
  if (t >= T1 && t < T4 + 0.05) {
    for (let i = 0; i < N; i++) {
      const v = V(i);
      const q = claw(i);
      const out = easeOut(seg(T1 + i * 0.04, T1 + i * 0.04 + 0.25));
      if (out <= 0) continue;
      const tx = v ? vx(v) : AX(0, (i - 2) * 1.5);
      const ty = v ? midY(v) + 0.4 : g + 2;
      const tz = v ? vz(v) : AZ(0, (i - 2) * 1.5);
      propTo(i, 'chain', q.x, q.y, q.z, lerp(q.x, tx, out), lerp(q.y, ty, out), lerp(q.z, tz, out), 0.45, 1, BLACK_RED).h = 1.1 * (1 - out) + 0.3 * (1 - rise);
      if (out >= 1) card({ tile: 'spikes', x: tx, y: ty, z: tz, size: 1.6, life: 0.06, color: BLOOD, hot: 0.8, rot: i + t * 2 });
    }
  }
  if (t >= T2 && t < T5) {
    each((v, i) => aloft(v, i, 2.6 * rise + 0.5 * seg(T3, T4), 0.18));
  } else if (t < T2) pin();
  beats(T1 + 0.2, T1 + 0.2 + N * 0.04, N, (i) => {
    const v = V(i);
    if (!v) return;
    chip(v, 0.05);
    hitFx(vx(v), midY(v), vz(v), 1.8);
    actOn(v, 'Hit_A', 0.3, true);
    shake(0.25);
    sound('hit_heavy', vx(v), vz(v), 60, 0.6);
  });
  // The black sun, ringed in red, and its likeness lying on the ground under it.
  if (t >= T3 - 0.1 && t < T5 + 0.2) {
    const k = easeOut(seg(T3 - 0.1, T3 + 0.35));
    const fall = easeIn(seg(T5 - 0.15, T5));
    const sy = g + lerp(SKY, 2, fall);
    prop(6, 'void', c.ax, sy, c.az, 4.8 * k * (1 - 0.4 * fall), 1, BLOOD);
    card({ tile: 'thickRing', x: c.ax, y: sy, z: c.az, size: 11.5 * k, life: 0.06, hot: 1, color: BLOOD, alpha: 0.95 });
    card({ tile: 'light', x: c.ax, y: sy, z: c.az, size: 20 * k, life: 0.06, hot: 0.5, color: BLOOD, alpha: 0.5 });
    prop(7, 'circle', c.ax, g + 0.08, c.az, 9 * k * (1 - fall), 0.85, BLOOD);
    card({ tile: 'thickRing', x: c.ax, y: g + 0.1, z: c.az, size: 10 * k * (1 - fall), life: 0.06, face: 'ground', hot: 1, color: BLOOD, alpha: 0.8 });
    light(c.ax, sy, c.az, 6, 34, 0.1, BLOOD);
  }
  if (on(T3)) {
    frame(0.06, '#000000');
    shake(0.5);
    sound('portal_open', c.ax, c.az, 90, 1);
  }
  // It drinks: red drawn up out of each of them into the sun.
  beats(T3 + 0.2, T4 - 0.1, 6, (i) => {
    chipAll(0.04);
    each((v, j) => {
      streak(vx(v), midY(v), vz(v), c.ax, g + SKY, c.az, 0.18, 0.3, i % 2 ? BLOOD : BLOOD_CORE);
      sparks(vx(v), midY(v), vz(v), 6, 3, { life: 0.6, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -9, drag: 1 });
      if ((i + j) % 3 === 0) hitFx(vx(v), midY(v), vz(v), 1.2, BLOOD);
    });
    shake(0.15);
    if (i % 2 === 0) sound('cast_dark', c.ax, c.az, 80, 0.5);
  });
  // The cut: a wave of red crystal blades up out of the ground, from the caster's feet out through all of them.
  const BLADES = 8;
  for (let i = 0; i < BLADES; i++) {
    const t0 = T4 + i * 0.045;
    const d = 1.5 + (i / (BLADES - 1)) * (c.dist + 4);
    const sx = (i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.4);
    const bx = X(d, sx);
    const bz = Z(d, sx);
    if (during(t0, T5 + 0.5)) {
      const k = easeOut(seg(t0, t0 + 0.1)) * (1 - easeIn(seg(T5 + 0.15, T5 + 0.5)));
      const pr = propTo(8 + (i % 8), 'spire', bx, ground(bx, bz), bz, bx + Math.sin(c.yaw) * 0.6, 0, bz + Math.cos(c.yaw) * 0.6, 0.7 + (i % 3) * 0.25, 1, BLOOD);
      pr.h = Math.max(0.01, (2.6 + i * 0.55) * k);
    }
    if (on(t0)) {
      card({ tile: 'impact', x: bx, y: ground(bx, bz) + 0.1, z: bz, size: 3, grow: 1.6, life: 0.3, face: 'ground', hot: 1, color: BLOOD });
      sparks(bx, ground(bx, bz) + 0.4, bz, 8, 6, { life: 0.6, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 10, drag: 1 });
    }
  }
  if (on(T4)) {
    card({ tile: 'crescent', x: X(1.2), y: up(0.6), z: Z(1.2), size: 5, stretch: 1.6, grow: 1.4, life: 0.25, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: 2.2, hot: 1 });
    streak(X(0.5), g + 0.3, Z(0.5), AX(4), g + 0.3, AZ(4), 0.3, 0.4, BLOOD_CORE);
    lines(1);
    shake(0.7);
    punch(0.7);
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 2.6, BLOOD);
    });
    sound('swing_heavy', c.px, c.pz, 70, 1);
    sound('slam', c.ax, c.az, 70, 0.7);
  }
  // And the eclipse comes down on them.
  if (on(T5)) {
    wham(1.5, BLOOD_CORE);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.75);
      fling(v, c.ax, c.az, 5 + (i % 3), 9 + (i % 2) * 3, 0.1);
    });
    boom(c.ax, g, c.az, 10, BLOOD, '#1a0208');
    card({ tile: 'flare', x: c.ax, y: g + 2, z: c.az, size: 40, grow: 1.3, life: 0.3, hot: 1, color: BLOOD_CORE });
    shock(c.ax, c.az, 30, 0.6, 0, BLOOD);
    shock(c.ax, c.az, 40, 0.9, 0.08, BLOOD_CORE, 'ring');
    // Blood-red pillars standing up round the heart of it.
    for (let i = 0; i < 6; i++) {
      const a = c.yaw + (i / 6) * TAU;
      pillar(c.ax + Math.sin(a) * 5, c.az + Math.cos(a) * 5, 1.2, 14, 0.7, BLOOD, 0.04 * i);
    }
    pillar(c.ax, c.az, 4, 26, 0.6, BLOOD_CORE);
    sparks(c.ax, g + 1, c.az, 70, 22, { life: 1.3, size: 0.38, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 8, drag: 0.8 });
    light(c.ax, g + 3, c.az, 14, 50, 1.2, BLOOD);
    sound('explosion', c.ax, c.az, 110, 1);
    sound('finisher', c.ax, c.az, 110, 1);
  }
  slow(t < T5 ? 0.03 : lerp(0.12, 0.55, seg(T5 + 0.3, c.dur)));

  // Close behind the caster as the wings open and the claws go out; low under them as they're lifted and the sun goes
  // out (looking up at it); wide and side on for the blades; and out, low, as the sun comes down.
  if (t < T2) onMe(Math.PI * 0.85, lerp(2.8, 3.6, seg(0, T2)), 0.02, 4, 0.04, 0.7);
  else if (t < T4 - 0.1) camAt(X(-3, 3), g + 1.2, Z(-3, 3), c.ax, g + 7 + 3 * seg(T3, T4), c.az, 14, -0.05);
  else if (t < T5 - 0.05) camAt(X(c.dist * 0.5, 14), g + 3.5, Z(c.dist * 0.5, 14), X(c.dist * 0.55), g + 2.5, Z(c.dist * 0.55), 12, 0.02);
  else cam(c.ax, g + 2, c.az, Math.PI * 0.3, lerp(14, 22, easeOut(seg(T5, c.dur))), 0.2, 10, -0.03);
}
defineMove('bloodeclipse', 'Blood Eclipse', bloodeclipse, 4.4, 18, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Titan Gauntlets: Titanfall Barrage.

/**
 * Titanfall Barrage. The fists catch fire. One step and the caster is under their guard: the first blow sends everyone
 * caught into the air, and they're kept there by fists of light from every side, too many to count. Then the caster is
 * over them, one arm drawn back, and the last fist is the size of a house.
 */
function barrage() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.55; // the step in
  const T2 = 0.8; // the first blow
  const T3 = 2.5; // over them
  const T4 = 2.95; // the fist lands
  const N = 26;
  const HIGH = 8;
  dusk(0.6, T4 + 0.4, 0.3);
  blaze(clamp01(seg(0, 0.4) * 1.2));
  const ix = AX(-1.9);
  const iz = AZ(-1.9);
  if (t < T1) stand(c.px, c.pz);
  else if (t < T3) stand(lerp(c.px, ix, easeOut(seg(T1, T2 - 0.05))), lerp(c.pz, iz, easeOut(seg(T1, T2 - 0.05))));
  else stand(AX(-2.6), AZ(-2.6), c.yaw, HIGH * (t < T4 - 0.25 ? easeOut(seg(T3, T3 + 0.2)) : 1 - easeIn(seg(T4 - 0.25, T4 + 0.1))));
  if (on(0)) {
    act('Unarmed_Idle', T1, true);
    sound('charge', c.px, c.pz, 60, 0.8);
  }
  if (t < T1) beats(0.05, T1, 5, (i) => gather(st.p.x, up(0.5), st.p.z, 2.4, 6, 0.3, i * 3));
  if (on(T2 - 0.12)) act('Unarmed_Melee_Attack_Punch_B', 0.3, true);
  if (t > T2 + 0.15 && t < T3) beats(T2 + 0.15, T3 - 0.1, 16, (i) => act(i % 2 ? 'Unarmed_Melee_Attack_Punch_A' : 'Unarmed_Melee_Attack_Punch_B', 0.11));
  if (on(T3)) act('Spellcast_Raise', 0.3, true);
  if (on(T4 - 0.22)) act('Unarmed_Melee_Attack_Punch_A', 0.4, true);

  if (on(T2)) {
    wham(0.7);
    chipAll(0.06);
    each((v) => hitFx(vx(v), midY(v), vz(v), 2.4));
    card({ book: 'blast', x: c.ax, y: g + 1.5, z: c.az, size: 6, grow: 1.5, life: 0.5, color: c.color, hot: 0.9 });
    shock(c.ax, c.az, 12, 0.4);
    sound('hit_heavy', c.ax, c.az, 80, 1);
  }
  // Up they go, and there they stay, knocked about.
  if (t >= T2 && t < T4) {
    const down = easeIn(seg(T4 - 0.12, T4));
    each((v, i) => {
      const k = easeOut(seg(T2, T2 + 0.3));
      const jolt = Math.sin(t * 31 + i * 2.1) * 0.22;
      hold(v, v.hx + jolt, v.hy + (2.2 + (i % 3) * 0.7) * k * (1 - down) + Math.cos(t * 27 + i) * 0.15, v.hz + Math.cos(t * 29 + i) * 0.22, k > 0.6 && i % 2 === 0, k * (t * 3 + i) * 0.5);
    });
  }
  // The barrage: fists of light, each from somewhere else, each into somebody.
  const step = (T3 - 0.15 - (T2 + 0.15)) / N;
  run(T2 + 0.15, step, N, 0.15, (i, k) => {
    const v = V(i);
    const x = v ? v.x : c.ax;
    const y = v ? midY(v) : g + 3;
    const z = v ? v.z : c.az;
    const a = rnd(i, 5) * TAU;
    const b = (rnd(i, 6) - 0.35) * 1.1;
    const d = lerp(6.5, 0.6, easeIn(k));
    const fx = x + Math.sin(a) * Math.cos(b) * d;
    const fy = y + Math.sin(b) * d;
    const fz = z + Math.cos(a) * Math.cos(b) * d;
    propTo(i % 6, 'fist', fx, fy, fz, x, y, z, 2.6, clamp01(k * 4));
  });
  beats(T2 + 0.15 + 0.13, T3 - 0.02, N, (i) => {
    const v = V(i);
    if (!v) return;
    chip(v, 0.016);
    hitFx(v.x, midY(v), v.z, 1.8);
    card({ book: 'blast', x: v.x, y: midY(v), z: v.z, size: 2.4, grow: 1.4, life: 0.3, color: c.color, hot: 0.9, rot: rnd(i, 8) * TAU });
    shake(0.3);
    if (i % 2 === 0) sound('hit', v.x, v.z, 80, 0.8);
    light(v.x, midY(v), v.z, 3, 10, 0.12);
  });
  // The last: out of the sky, onto all of them.
  if (t >= T3 + 0.1 && t < T4 + 0.25) {
    const k = easeIn(seg(T4 - 0.22, T4));
    const fy = g + lerp(17, 3.2, k);
    propTo(6, 'fist', AX(-1.2), fy + 9, AZ(-1.2), c.ax, fy, c.az, 10 * easeOut(seg(T3 + 0.1, T3 + 0.35)), 1 - seg(T4 + 0.1, T4 + 0.25));
    if (t < T4 - 0.22) beats(T3 + 0.1, T4 - 0.22, 3, (i) => gather(AX(-1.2), g + 22, AZ(-1.2), 7, 8, 0.3, i * 11));
    if (t >= T4 - 0.22) lines(1);
  }
  if (on(T4)) {
    wham(1.6, c.core);
    each((v) => {
      finish(v, 0.52);
      hitFx(vx(v), midY(v), vz(v), 3.2);
      fling(v, c.ax, c.az, 9, 6, 0.05);
    });
    boom(c.ax, g, c.az, 9);
    for (let i = 0; i < 6; i++) card({ book: 'fire', loop: 26, phase: i * 5, x: c.ax + Math.sin(i * 1.05) * 3.2, y: g - 0.1, z: c.az + Math.cos(i * 1.05) * 3.2, size: 3, tall: 1.6, life: 1.1, face: 'stand', color: c.color, hot: 0.85 });
    shock(c.ax, c.az, 24, 0.5, 0, c.core);
    shock(c.ax, c.az, 34, 0.8, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 6);
    light(c.ax, g + 2, c.az, 10, 44, 1.3, c.core);
    sound('explosion', c.ax, c.az, 80, 1);
    sound('slam', c.ax, c.az, 80, 1);
  }
  held(T4, t < T2 ? 0.1 : 0.03);

  // Close and low on the fists lighting; with the caster in; round the barrage, close and fast; from under them up at
  // the fist; and wide on the crater.
  if (t < T1) onMe(0.5, lerp(2.6, 2.1, seg(0, T1)), -0.12, -6, 0.06, 0.45);
  else if (t < T2 + 0.15) camAt(AX(-1, 7), g + 1.4, AZ(-1, 7), AX(-0.5), g + 1.6, AZ(-0.5), 12, -0.05);
  else if (t < T3) cam(c.ax, g + 2.6, c.az, 1.1 + 3.2 * seg(T2, T3), lerp(8, 6.5, seg(T2, T3)), 0.06, 12, 0.1 * Math.sin(t * 5));
  else if (t < T4 - 0.05) camAt(AX(2.5, 5.5), g + 0.7, AZ(2.5, 5.5), AX(-0.8), g + 9, AZ(-0.8), 20, 0.08);
  else cam(c.ax, g + 1.6, c.az, Math.PI * 0.5 - 0.35, lerp(11, 17, easeOut(seg(T4, c.dur))), 0.2, 8, -0.05);
}
defineMove('barrage', 'Titanfall Barrage', barrage, 4.1, 14, 6);

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: Heavenpiercer.

/**
 * Heavenpiercer. A hand over one eye, and violet fire takes hold of the foe where they stand. Then a warrior of light
 * as tall as a tower stands up round the archer, its eyes burning, a bow in its hand: it draws an arrow of violet
 * flame as long as a house, and looses. Where the arrow lands the whole of it goes up in a dome of violet light.
 */
function heavenpiercer() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PIERCE;
  c.core = PIERCE_CORE;
  const T1 = 0.65; // the eye: fire on the foe
  const T2 = 1.3; // the warrior stands up
  const T3 = 2.35; // it draws
  const T4 = 3.5; // looses
  const T5 = 3.78; // lands
  const H = 16;
  dusk(0.88, T5 + 0.5, 0.35, '#0e0420');
  blaze(clamp01(seg(0, 0.4)));
  stand(c.px, c.pz, c.yaw);
  const base = ground(c.px, c.pz);
  if (on(0)) {
    act('Spellcast_Long', T2, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(T3)) act('Ranged_Bow_Draw', T4 - T3, true);
  if (on(T4)) act('Ranged_Bow_Release', 0.5, true);
  // The eye: a glint in the face, and the fire that answers it on the foe.
  if (on(0.3)) {
    card({ tile: 'cross', x: X(0.35, 0.14), y: up(0.78), z: Z(0.35, 0.14), size: 1.6, grow: 1.6, life: 0.3, hot: 1, color: PIERCE_CORE });
    card({ tile: 'flare', x: X(0.35, 0.14), y: up(0.78), z: Z(0.35, 0.14), size: 0.9, grow: 2.4, life: 0.35, hot: 1, color: PIERCE });
    sound('shimmer', c.px, c.pz, 60, 1);
  }
  if (t < T5) pin();
  if (on(T1)) {
    each((v) => {
      chip(v, 0.06);
      hitFx(vx(v), midY(v), vz(v), 2.2, PIERCE_CORE);
    });
    shock(c.ax, c.az, 16, 0.5, 0, PIERCE);
    wham(0.7, PIERCE);
    sound('cast_fire', c.ax, c.az, 100, 1);
  }
  if (t >= T1 && t < T5) beats(T1, T5, 18, (i) => {
    const v = V(i);
    if (!v) return;
    const x = vx(v) + (rnd(i, 91) - 0.5) * 1.4;
    const z = vz(v) + (rnd(i, 92) - 0.5) * 1.4;
    card({ book: 'fire', loop: 26, phase: rnd(i, 94) * 32, x, y: v.u.y - 0.1, z, size: 3.6, tall: 1.5, life: 0.55, face: 'stand', color: PIERCE, hot: 0.6, alpha: 0.95, body: 0.3 });
    card({ tile: 'flame', x, y: v.u.y - 0.1, z, size: 2.5, tall: 1.7, life: 0.5, face: 'stand', color: '#10041c', smoke: true, alpha: 0.95 });
    chip(v, 0.01);
  });
  // The warrior: up out of the ground round the archer, facing the foe.
  const fx = Math.sin(c.yaw);
  const fz = Math.cos(c.yaw);
  if (t >= T2 - 0.25) {
    const rise = easeOut(seg(T2 - 0.25, T2 + 0.55));
    const out = seg(T5 + 0.5, T5 + 1.2);
    propTo(0, 'giant', c.px, base - H * 0.5 * (1 - rise), c.pz, c.ax, 0, c.az, H, rise * (1 - out), PIERCE).h = t < T3 ? 0 : t < T4 ? 1 : 2;
    if (t < T5) beats(T2 - 0.25, T5, 14, (i) => {
      const a = rnd(i, 93) * TAU;
      card({ tile: 'flame', x: c.px + Math.sin(a) * 3, y: base, z: c.pz + Math.cos(a) * 3, size: 4.5, tall: 2.6, life: 0.6, face: 'stand', hot: 0.8, color: i % 2 ? PIERCE : '#5a1aa8' });
    });
  }
  if (on(T2 - 0.25)) {
    shock(c.px, c.pz, 26, 0.7, 0, PIERCE);
    card({ tile: 'column', x: c.px, y: base, z: c.pz, size: 9, tall: 3, grow: 1.3, life: 0.7, face: 'stand', hot: 0.9, color: PIERCE });
    shake(0.8);
    sound('appear', c.px, c.pz, 110, 1);
    sound('rumble', c.px, c.pz, 110, 1);
  }
  // Its arrow: laid along the line to the foe at its bow hand, crackling as it's drawn.
  const ay = base + H * 0.6;
  const nx = c.px + fx * H * 0.02;
  const nz = c.pz + fz * H * 0.02;
  const L = H * 0.62;
  if (t >= T3 + 0.25 && t < T4) {
    const k = easeOut(seg(T3 + 0.25, T3 + 0.6));
    propTo(1, 'arrow', nx + fx * L, ay, nz + fz * L, c.ax, ay, c.az, 0.7, k, PIERCE_CORE).h = L;
    card({ tile: 'flare', x: nx + fx * L, y: ay, z: nz + fz * L, size: 2 + 3 * seg(T3, T4), life: 0.08, hot: 1, color: PIERCE_CORE });
    if (Math.floor(t * 20) % 2 === 0) jolt(nx + fx * L * rnd(Math.floor(t * 20), 3), ay, nz + fz * L * rnd(Math.floor(t * 20), 3), 1, Math.floor(t * 20));
  }
  if (on(T3)) sound('bow', c.px, c.pz, 90, 1);
  if (on(T3 + 0.25)) sound('charge', c.px, c.pz, 90, 1);
  // Loosed: the arrow flies, a beam behind it.
  if (during(T4, T5)) {
    const k = easeIn(seg(T4, T5));
    const sx = nx + fx * L;
    const sz = nz + fz * L;
    const px = lerp(sx, c.ax, k);
    const pz = lerp(sz, c.az, k);
    const py = lerp(ay, g + 1.2, k);
    propTo(1, 'arrow', px, py, pz, c.ax, g + 1.2, c.az, 0.8, 1, PIERCE_CORE).h = L;
    propTo(2, 'beam', sx, ay, sz, px, py, pz, 1.8 * (1 - k * 0.3), 0.85, PIERCE);
  }
  if (on(T4)) {
    frame(0.05, '#ffffff');
    lines(1);
    punch(0.7);
    card({ tile: 'ripples', x: nx + fx * L, y: ay, z: nz + fz * L, size: 5, grow: 5, life: 0.4, face: 'yaw', yaw: c.yaw, hot: 1, color: PIERCE_CORE });
    sound('dive', c.ax, c.az, 120, 1);
  }
  if (on(T5)) {
    crater(c.ax, c.az, 8);
    frame(0.1, '#ffffff');
    wham(1.7, PIERCE_CORE);
    flash(1);
    each((v, i) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3, PIERCE_CORE);
      fling(v, c.ax, c.az, 4 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.06);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 50, grow: 1.3, life: 0.55, hot: 1, color: '#ffffff', hold: 0.45 });
    card({ tile: 'cross', x: c.ax, y: g + 3, z: c.az, size: 30, grow: 1.3, life: 0.35, hot: 1, color: PIERCE_CORE });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      strike(c.ax + Math.sin(a) * 9, g, c.az + Math.cos(a) * 9, 30, 1.2, 0.6, i + 20);
    }
    boom(c.ax, g, c.az, 11, PIERCE, '#1a0a26');
    shock(c.ax, c.az, 40, 0.7, 0, PIERCE);
    shock(c.ax, c.az, 52, 1, 0.06, PIERCE_CORE, 'ring');
    sparks(c.ax, g + 2, c.az, 80, 20, { life: 1.2, size: 0.34, color: '#ffffff', fadeTo: PIERCE, gravity: 6, drag: 0.6 });
    light(c.ax, g + 4, c.az, 18, 56, 1.3, PIERCE);
    sound('explosion', c.ax, c.az, 140, 1);
    sound('finisher', c.ax, c.az, 140, 1);
  }
  if (during(T5 + 0.05, T5 + 1.3)) prop(3, 'dome', c.ax, g, c.az, 14 + 12 * easeOut(seg(T5, T5 + 1.3)), 1 - seg(T5 + 0.4, T5 + 1.3), PIERCE);
  slow(t < T5 ? 0.03 : lerp(0.12, 0.55, seg(T5 + 0.3, c.dur)));

  // Right in the archer's face; close on the foe as the fire takes; from the ground before the archer, looking up as
  // the warrior stands; from beside its shoulder along the arrow, then close on the arrow's point; chasing it in; wide
  // as it lands, the warrior still standing over the field.
  if (t < T1) onMe(0.12, lerp(2.1, 1.7, seg(0, T1)), 0.02, -6, 0.03, 0.74);
  else if (t < T2 - 0.25) cam(c.ax, g + 1.3, c.az, 0.6 + (t - T1) * 0.5, 6.5, 0.1, 2, -0.05);
  else if (t < T3) camAt(X(9.5, 3.5), up(0.1), Z(9.5, 3.5), c.px, base + H * lerp(0.3, 0.55, easeOut(seg(T2 - 0.25, T2 + 0.5))), c.pz, 20, 0.05);
  else if (t < T3 + 0.65) camAt(X(-5, 8), base + H * 0.72, Z(-5, 8), nx + fx * L * 0.6, ay, nz + fz * L * 0.6, 12, 0.05);
  else if (t < T4) camAt(nx + fx * (L + 4.5) + fz * 2.4, ay + 0.8, nz + fz * (L + 4.5) - fx * 2.4, nx + fx * L * 0.5, ay, nz + fz * L * 0.5, 8, -0.06);
  else if (t < T5) cam(c.ax, g + 1.5, c.az, Math.PI - 0.35, lerp(18, 9, seg(T4, T5)), 0.15, 10, 0.08);
  else camAt(AX(11, -13), g + 4, AZ(11, -13), lerp(c.ax, c.px, 0.35), g + 5, lerp(c.az, c.pz, 0.35), 16, -0.04);
}
defineMove('heavenpiercer', 'Heavenpiercer', heavenpiercer, 5.4, 24, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Skypiercer: Heavenfall.

/**
 * Heavenfall. The caster goes straight up and is gone. Above the cloud the lance grows as long as a ship's mast, with
 * the storm wound round it; and then caster and lance come back down together, on the foe's head, as one bolt.
 */
function heavenfall() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.55; // the leap
  const T2 = 0.95; // aloft
  const T3 = 2.1; // the dive
  const T4 = 2.4; // the ground
  const SKY = 30;
  dusk(0.8, T4 + 0.4, 0.3, '#08081c');
  blaze(clamp01(seg(0, 0.4)));
  const hx = AX(-3);
  const hz = AZ(-3);
  if (t < T1) stand(c.px, c.pz);
  else if (t < T2) stand(lerp(c.px, hx, seg(T1, T2)), lerp(c.pz, hz, seg(T1, T2)), c.yaw, SKY * easeOut(seg(T1, T2)));
  else if (t < T3) stand(hx, hz, c.yaw, SKY + Math.sin(t * 2) * 0.3);
  else stand(lerp(hx, AX(-1), easeIn(seg(T3, T4))), lerp(hz, AZ(-1), easeIn(seg(T3, T4))), c.yaw, SKY * (1 - easeIn(seg(T3, T4))));
  if (on(0)) {
    act('Jump_Start', T1, true);
    sound('charge', c.px, c.pz, 60, 0.8);
  }
  if (on(T1)) {
    act('Jump_Idle', T2 - T1, true);
    streak(c.px, up(0.2), c.pz, c.px, up(0.2) + 14, c.pz, 0.5, 0.4, c.core);
    shock(c.px, c.pz, 10, 0.4);
    sparks(c.px, ground(c.px, c.pz) + 0.3, c.pz, 20, 8, { life: 0.6, size: 0.3, color: c.core, fadeTo: c.color, gravity: 6, drag: 2 }, true);
    shake(0.5);
    sound('dive', c.px, c.pz, 60, 0.8);
  }
  if (on(T2)) act('Spellcast_Raise', T3 - T2, true);
  if (on(T3 - 0.1)) act('2H_Melee_Attack_Stab', 0.5, true);
  if (t < T1) beats(0.05, T1, 5, (i) => bolt(st.p.x + (rnd(i, 1) - 0.5) * 3, up(1.6), st.p.z + (rnd(i, 2) - 0.5) * 3, st.p.x, up(0.1), st.p.z, 0.12, 0.14));

  // The lance: grown over the caster's head, the storm round it; then down with them.
  if (t >= T2 && t < T4 + 0.3) {
    const grow = easeOut(seg(T2, T2 + 0.5));
    const fall = easeIn(seg(T3, T4));
    const L = 20 * grow;
    const px = st.p.x + Math.sin(c.yaw) * 0.6;
    const pz = st.p.z + Math.cos(c.yaw) * 0.6;
    const py = up(1.2) + 4 * (1 - fall);
    // (Its point down at the foe, its butt up and back.)
    propTo(0, 'spear', px - Math.sin(c.yaw) * 4 * (1 - fall), py + L * 0.5, pz - Math.cos(c.yaw) * 4 * (1 - fall), lerp(px, c.ax, 0.5 + fall * 0.5), py - L * 0.5, lerp(pz, c.az, 0.5 + fall * 0.5), L, 1 - seg(T4 + 0.1, T4 + 0.3)).h = t * 2;
    if (t < T3) {
      prop(1, 'cloud', hx, g + SKY + 11, hz, 26, 0.7 * grow).h = 0.25; // (overhead: under them it would hide the whole field)
      beats(T2 + 0.1, T3 - 0.1, 9, (i) => {
        const a = rnd(i, 7) * TAU;
        bolt(px + Math.sin(a) * 6, py + (rnd(i, 8) - 0.3) * 12, pz + Math.cos(a) * 6, px, py + (rnd(i, 9) - 0.5) * 8, pz, 0.2, 0.18);
        light(px, py, pz, 6, 30, 0.15);
        if (i % 3 === 0) sound('thunder', hx, hz, 80, 0.5);
        const v = V(i);
        if (v) {
          // The storm reaches down for them while they wait.
          bolt(px, py - 6, pz, v.hx, v.hy + 1.5, v.hz, 0.16, 0.16);
          chip(v, 0.03);
          hitFx(v.hx, v.hy + 1.5, v.hz, 1.5);
          actOn(v, 'Hit_A', 0.25);
        }
      });
    } else lines(1);
  }
  if (t >= T2 && t < T4) pin();
  if (on(T3)) sound('dive', c.ax, c.az, 80, 1);
  if (on(T4)) {
    wham(1.6, c.core);
    each((v) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 10, 7, 0.05);
    });
    boom(c.ax, g, c.az, 8);
    pillar(c.ax, c.az, 4, 34, 0.7, c.core);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + 0.3;
      const r = 6 + rnd(i, 2) * 5;
      bolt(c.ax, g + 10 + rnd(i, 4) * 8, c.az, c.ax + Math.sin(a) * r, g + 0.2, c.az + Math.cos(a) * r, 0.3, 0.3);
      card({ tile: 'crackle', x: c.ax + Math.sin(a) * r, y: g + 0.12, z: c.az + Math.cos(a) * r, size: 3.5, grow: 1.5, life: 0.5, face: 'ground', hot: 1, rot: a });
    }
    shock(c.ax, c.az, 26, 0.5, 0, c.core);
    shock(c.ax, c.az, 36, 0.8, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 6);
    light(c.ax, g + 3, c.az, 12, 50, 1.4, c.core);
    sound('thunder', c.ax, c.az, 80, 1);
    sound('slam', c.ax, c.az, 80, 1);
  }
  held(T4);

  // Close as the storm gathers on the caster; under them as they go; beside them in the sky, the field far below; down
  // with the lance; and out.
  if (t < T1) onMe(0.6, lerp(2.8, 2.3, seg(0, T1)), -0.1, -4, 0.05, 0.5);
  else if (t < T2 + 0.05) camAt(X(2.5, 3), g + 0.8, Z(2.5, 3), st.p.x, up(0.5), st.p.z, 18, 0.1);
  else if (t < T3) camAt(hx - Math.sin(c.yaw) * 7 + Math.cos(c.yaw) * lerp(6, 4, seg(T2, T3)), g + SKY + 5, hz - Math.cos(c.yaw) * 7 - Math.sin(c.yaw) * lerp(6, 4, seg(T2, T3)), lerp(hx, c.ax, 0.35), g + SKY - 3, lerp(hz, c.az, 0.35), 14, 0.08);
  else if (t < T4 + 0.1) camAt(AX(3, 13), g + 2, AZ(3, 13), c.ax, g + lerp(12, 2.5, easeIn(seg(T3, T4))), c.az, 18, -0.05);
  else cam(c.ax, g + 1.6, c.az, Math.PI * 0.5 + 0.4, lerp(12, 17, easeOut(seg(T4, c.dur))), 0.18, 8, 0.04);
}
defineMove('heavenfall', 'Heavenfall', heavenfall, 3.7, 20, 6.5);

// ---------------------------------------------------------------------------------------------------------------------
// Twin Fangs: Stormfang.

/**
 * Stormfang. The knives take the lightning, and the caster throws: a fan of them, and another, and another, each a
 * blade of light trailing sparks, until they stand in the ground all round the foe. Lightning runs between them, a
 * cage, and holds everyone inside. The caster goes in faster than sight with one hand full of thunder, through the
 * foe; and everything goes white.
 */
function stormfang() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = FANG;
  c.core = FANG_CORE;
  const T1 = 0.55; // the first fan
  const T2 = 1.35; // all in: the cage
  const T3 = 2.0; // in
  const T4 = 2.3; // through
  const T5 = 2.5; // white
  const N = 10;
  dusk(0.85, T5 + 0.5, 0.35, '#020c18');
  blaze(clamp01(seg(0, 0.4)) * (1 - seg(T5, T5 + 0.3)));
  // Where each knife lands: a ring round the foe.
  const knife = (i: number) => {
    const a = (i / N) * TAU + 0.3;
    const d = 3.2 + (i % 2) * 1.4;
    return { x: c.ax + Math.sin(a) * d, z: c.az + Math.cos(a) * d };
  };
  const dash = easeIn(seg(T3, T4));
  if (t < T3) stand(c.px, c.pz, c.yaw);
  else stand(lerp(c.px, AX(2.6), dash), lerp(c.pz, AZ(2.6), dash), c.yaw);
  if (t >= T3 && t < T4) vanish();
  if (on(0)) {
    act('Dualwield_Melee_Attack_Stab', T1, true);
    sound('cast_lightning', c.px, c.pz, 60, 1);
  }
  for (let i = 0; i < 3; i++) if (on(T1 - 0.1 + i * 0.25)) act(i % 2 ? 'Dualwield_Melee_Attack_Chop' : 'Dualwield_Melee_Attack_Slice', 0.25, true);
  if (on(T4)) act('Unarmed_Melee_Attack_Punch_A', 0.4, true);
  // Lightning crawling over the caster's hands while it gathers.
  if (t < T1) beats(0, T1, 5, (i) => jolt(X(0.5, i % 2 ? 0.5 : -0.5), up(0.55), Z(0.5, i % 2 ? 0.5 : -0.5), 0.6, i));
  // The knives, three fans of them: out of the caster's hands, across, and into the ground round the foe.
  for (let i = 0; i < N; i++) {
    const t0 = T1 + Math.floor(i / 4) * 0.25 + (i % 4) * 0.04;
    const land = t0 + 0.3;
    const p = knife(i);
    if (t >= t0 && t < T5) {
      const k = easeIn(seg(t0, land));
      const sx = X(0.6, (i % 2 ? 1 : -1) * 0.4);
      const sz = Z(0.6, (i % 2 ? 1 : -1) * 0.4);
      const sy = up(0.6);
      const x = lerp(sx, p.x, k);
      const z = lerp(sz, p.z, k);
      const y = lerp(sy, ground(p.x, p.z) + 0.5, k) + Math.sin(k * Math.PI) * 1.2;
      // (Point first on the way; standing in the ground, point down, when it's there.)
      if (k < 1) propTo(i, 'dagger', x, y, z, x - (p.x - sx) * 0.05, y + 0.1, z - (p.z - sz) * 0.05, 1.6, 1, FANG);
      else propTo(i, 'dagger', p.x, ground(p.x, p.z) + 0.9, p.z, p.x, ground(p.x, p.z) + 3, p.z, 1.6, 1 - seg(T5, T5 + 0.1), FANG);
    }
    if (on(t0)) sound('swing', c.px, c.pz, 60, 0.5);
    if (on(land)) {
      jolt(p.x, ground(p.x, p.z) + 0.6, p.z, 0.9, i);
      floor('crackle', p.x, p.z, 2.4, 0.5, { rot: i, hot: 1 });
      const v = V(i);
      if (v) {
        chip(v, 0.03);
        hitFx(vx(v), midY(v), vz(v), 1.4);
      }
      shake(0.12);
      if (i % 2 === 0) sound('hit', p.x, p.z, 60, 0.6);
    }
  }
  if (t < T1) pin();
  // The cage: lightning from knife to knife, and across.
  if (during(T2, T5)) beats(T2, T5, 12, (i) => {
    const a = knife(i % N);
    const b = knife((i * 3 + 4) % N);
    bolt(a.x, ground(a.x, a.z) + 1.2, a.z, b.x, ground(b.x, b.z) + 1.4 + (i % 3) * 0.4, b.z, 0.35, 0.18, i % 2 ? '#ffffff' : FANG);
    if (i % 3 === 0) sound('thunder', c.ax, c.az, 80, 0.35);
  });
  if (t >= T1 && t < T5) each((v, i) => hold(v, v.hx, v.hy + 0.4 * seg(T2, T2 + 0.3) + 0.05 * Math.sin(t * 40 + i), v.hz, false, 0));
  if (on(T2)) {
    floor('crackle', c.ax, c.az, 12, T5 - T2, { hot: 1, alpha: 0.8, hold: 0.9, color: FANG });
    each((v) => {
      chip(v, 0.06);
      sparks(vx(v), midY(v), vz(v), 10, 6, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: FANG, drag: 4 });
    });
    lines(0.6);
    sound('cast_lightning', c.ax, c.az, 80, 1);
  }
  // In: a hand full of thunder.
  if (during(T3 - 0.2, T4 + 0.1)) {
    const hx = st.p.x + Math.sin(c.yaw) * 0.7;
    const hz = st.p.z + Math.cos(c.yaw) * 0.7;
    card({ tile: 'arcs', x: hx, y: up(0.55), z: hz, size: 2.6, life: 0.06, hot: 1, rot: t * 30 });
    card({ tile: 'flare', x: hx, y: up(0.55), z: hz, size: 2.2, life: 0.06, hot: 1, color: '#ffffff' });
  }
  if (on(T3)) {
    streak(c.px, up(0.55), c.pz, AX(2.6), g + 1.2, AZ(2.6), 1.2, 0.3, '#ffffff');
    sound('blink', c.px, c.pz, 70, 1);
  }
  if (on(T4)) {
    const v = V(0);
    card({ tile: 'lance', x: c.ax, y: g + 1.3, z: c.az, size: 3, stretch: 4, life: 0.25, face: 'yaw', yaw: c.yaw + Math.PI / 2, hot: 1, color: '#ffffff' });
    if (v) hitFx(vx(v), midY(v), vz(v), 3.4, '#ffffff');
    frame(0.06, '#000000');
    punch(0.8);
    lines(1);
    sound('slam', c.ax, c.az, 80, 1);
  }
  // White: a blast of cloud and light, and everyone thrown.
  if (on(T5)) {
    crater(c.ax, c.az, 7.5);
    wham(1.5, '#ffffff');
    flash(0.9);
    each((v, i) => {
      finish(v, 0.78);
      hitFx(vx(v), midY(v), vz(v), 3, '#ffffff');
      fling(v, c.ax, c.az, 4 + (i % 3) * 1.5, 6 + (i % 2) * 3, 0.06);
    });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      card({ tile: 'puff', x: c.ax + Math.sin(a) * 3, y: g + 1.5, z: c.az + Math.cos(a) * 3, size: 9, grow: 1.6, life: 1.3, delay: i * 0.02, color: '#eef8ff', alpha: 0.9, smoke: true, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: 2 });
    }
    card({ tile: 'flare', x: c.ax, y: g + 2, z: c.az, size: 30, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    strike(c.ax, g, c.az, 26, 1.6, 0.5, 3);
    shock(c.ax, c.az, 30, 0.6, 0, FANG);
    shock(c.ax, c.az, 38, 0.9, 0.06, '#ffffff', 'ring');
    sparks(c.ax, g + 1.5, c.az, 50, 16, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: FANG, gravity: 6, drag: 0.8 });
    light(c.ax, g + 3, c.az, 14, 44, 1.2, FANG);
    sound('thunder', c.ax, c.az, 100, 1);
    sound('finisher', c.ax, c.az, 100, 1);
  }
  slow(t < T5 ? 0.04 : lerp(0.12, 0.55, seg(T5 + 0.3, c.dur)));

  // Close in front on the hands; behind the shoulder as the knives go; high over the cage; low and side on for the
  // thrust; wide as it goes white.
  if (t < T1) onMe(0.3, lerp(2.6, 2.2, seg(0, T1)), -0.02, -4, -0.04, 0.6);
  else if (t < T2) shoulder(1.4, 3.2, 1.4, AX(0), g + 1, AZ(0), 6, 0.04);
  else if (t < T3) cam(c.ax, g + 1.2, c.az, 2.6 + 0.6 * seg(T2, T3), 13, 0.6, 6, 0.04);
  else if (t < T5) cam(c.ax, g + 1.3, c.az, Math.PI * 0.55, 7.5, 0.05, 10, 0.1);
  else cam(c.ax, g + 1.6, c.az, 2.2, lerp(11, 17, easeOut(seg(T5, c.dur))), 0.22, 8, -0.04);
}
defineMove('stormfang', 'Stormfang', stormfang, 3.9, 16, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Worldbreaker: Mountainfall.

/**
 * Mountainfall. The hammer goes up and grows. The first blow is only to the ground: a ridge of rock runs out from it
 * under the foe and everyone there is thrown into the air. The second blow meets them on the way down, with the hammer
 * as big as the hill it's about to make.
 */
function mountainfall() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.95; // the first blow
  const T2 = 1.55; // the leap
  const T3 = 2.35; // the second
  const T4 = 2.55; // the ground
  const HIGH = 9;
  dusk(0.6, T4 + 0.5, 0.35);
  blaze(clamp01(seg(0, 0.5)));
  const lx = AX(-3.4);
  const lz = AZ(-3.4);
  if (t < T2) stand(c.px, c.pz);
  else stand(lerp(c.px, lx, easeOut(seg(T2, T2 + 0.35))), lerp(c.pz, lz, easeOut(seg(T2, T2 + 0.35))), c.yaw, HIGH * (t < T3 ? easeOut(seg(T2, T2 + 0.4)) : 1 - easeIn(seg(T3, T4 + 0.08))));
  if (on(0)) {
    act('Spellcast_Raise', T1 - 0.2, true);
    sound('rumble', c.px, c.pz, 60, 0.9);
  }
  if (on(T1 - 0.2)) act('2H_Melee_Attack_Chop', 0.45, true);
  if (on(T2)) act('Spellcast_Raise', T3 - T2, true);
  if (on(T3 - 0.12)) act('2H_Melee_Attack_Chop', 0.5, true);
  // Stones come up off the ground round the caster while the hammer grows.
  if (t < T1) beats(0.1, T1 - 0.15, 8, (i) => {
    const a = rnd(i, 1) * TAU;
    card({ tile: 'debris', x: c.px + Math.sin(a) * (2 + rnd(i, 2) * 3), y: ground(c.px, c.pz) + 0.2, z: c.pz + Math.cos(a) * (2 + rnd(i, 2) * 3), size: 0.8 + rnd(i, 3), life: 0.9, vy: 3.5, spin: 3, color: '#8a6a48', body: 1, hot: 0 });
  });
  // The great hammer, over the caster's hands: raised, brought down, raised higher, brought down for good.
  if (t < T4 + 0.3) {
    const big = t < T2 ? 7 * easeOut(seg(0.1, 0.7)) : lerp(7, 15, easeOut(seg(T2, T2 + 0.5)));
    const swing = t < T1 - 0.2 ? -0.3 : t < T1 ? lerp(-0.3, 1.5, easeIn(seg(T1 - 0.2, T1))) : t < T2 ? lerp(1.5, -0.3, sm(seg(T1 + 0.15, T2))) : t < T3 ? -0.35 : lerp(-0.35, 1.6, easeIn(seg(T3, T4)));
    const hx = st.p.x + Math.sin(c.yaw) * 0.5;
    const hz = st.p.z + Math.cos(c.yaw) * 0.5;
    const hy = up(0.8);
    propTo(8, 'hammer', hx, hy, hz, hx + Math.sin(c.yaw) * Math.sin(swing) * big, hy + Math.cos(swing) * big, hz + Math.cos(c.yaw) * Math.sin(swing) * big, big, 1 - seg(T4 + 0.1, T4 + 0.3)).h = c.yaw + Math.PI / 2;
  }
  // The ridge: rock standing up in a line from the first blow to under the foe.
  const ridge = (i: number) => ({ x: lerp(X(2.5), c.ax, i / 7), z: lerp(Z(2.5), c.az, i / 7) });
  if (t >= T1 && t < T3 + 0.1) {
    for (let i = 0; i < 8; i++) {
      const q = ridge(i);
      const k = easeOut(seg(T1 + i * 0.045, T1 + i * 0.045 + 0.1)) * (1 - seg(T3 - 0.3, T3 + 0.1));
      if (k <= 0) continue;
      propTo(i, 'crag', q.x + (rnd(i, 4) - 0.5) * 1.4, ground(q.x, q.z), q.z + (rnd(i, 5) - 0.5) * 1.4, q.x + Math.sin(c.yaw), 0, q.z + Math.cos(c.yaw), 0.8 + rnd(i, 6) * 0.6, 1).h = (2.5 + i * 0.5 + rnd(i, 7) * 1.5) * k;
    }
  }
  if (on(T1)) {
    wham(0.8);
    shock(X(2), Z(2), 14, 0.4);
    sound('slam', c.px, c.pz, 80, 1);
  }
  beats(T1, T1 + 8 * 0.045, 8, (i) => {
    const q = ridge(i);
    card({ tile: 'debris', x: q.x, y: ground(q.x, q.z) + 0.6, z: q.z, size: 2.4, grow: 1.6, life: 0.45, vy: 4, rot: rnd(i, 8) * TAU, color: '#8a6a48', body: 1, hot: 0 });
    sparks(q.x, ground(q.x, q.z) + 0.3, q.z, 8, 7, { life: 0.6, size: 0.3, color: c.core, fadeTo: '#5a3d22', gravity: 14, drag: 1 });
    shake(0.3);
  });
  if (on(T1 + 0.36)) {
    chipAll(0.25);
    each((v) => {
      hitFx(v.hx, v.hy + 1, v.hz, 2.4);
      actOn(v, 'Hit_B', 0.4);
    });
    sound('hit_heavy', c.ax, c.az, 80, 1);
  }
  // Thrown up by the ridge, hanging, and met there.
  if (t >= T1 + 0.36 && t < T4) {
    const drop = easeIn(seg(T3 + 0.1, T4));
    each((v, i) => aloft(v, i, (5 + (i % 3) * 0.9) * easeOut(seg(T1 + 0.36, T1 + 0.8)) * (1 - drop), 0.1));
    each((v, i) => (v.spin = t * 2.5 + i));
  }
  if (t >= T3) lines(1);
  if (on(T4)) {
    wham(1.7, c.core);
    each((v) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3.2);
      fling(v, c.ax, c.az, 8, 5, 0.05);
    });
    boom(c.ax, g, c.az, 9, c.color, '#4a3a2a');
    for (let i = 0; i < 12; i++) {
      const a = rnd(i, 11) * TAU;
      card({ tile: 'debris', x: c.ax + Math.sin(a) * 2, y: g + 0.8, z: c.az + Math.cos(a) * 2, size: 1.6 + rnd(i, 12) * 1.6, life: 0.9, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 4 + rnd(i, 13) * 5, spin: 5, rot: a, color: '#8a6a48', body: 1, hot: 0 });
    }
    shock(c.ax, c.az, 26, 0.5, 0, c.core);
    shock(c.ax, c.az, 38, 0.9, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 7);
    light(c.ax, g + 2, c.az, 10, 44, 1.3, c.core);
    sound('slam', c.ax, c.az, 80, 1);
    sound('rumble', c.ax, c.az, 80, 1);
    sound('explosion', c.ax, c.az, 80, 0.8);
  }
  // The hill it leaves: a crown of rock round where it landed.
  if (t >= T4) {
    const k = easeOut(seg(T4, T4 + 0.14));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      const r = 4.2 + rnd(i, 21) * 2.2;
      const x = c.ax + Math.sin(a) * r;
      const z = c.az + Math.cos(a) * r;
      propTo(i, 'crag', x, ground(x, z), z, x + Math.sin(a), 0, z + Math.cos(a), 1.1 + rnd(i, 22) * 0.9, 1 - seg(c.dur - 0.3, c.dur)).h = (4 + rnd(i, 23) * 4.5) * k;
    }
  }
  held(T4, t < T1 ? 0.1 : 0.04);

  // Low before the caster as the hammer grows; along the ridge as it runs; from under them up at the hammer; down on
  // the blow; and wide on what's left.
  if (t < T1 - 0.1) onMe(0.4, lerp(3.3, 2.7, seg(0, T1)), -0.28, 10, -0.05, 0.35);
  else if (t < T2 + 0.1) camAt(X(1, 9), g + 2, Z(1, 9), lerp(X(4), c.ax, seg(T1, T2)), g + 2.4, lerp(Z(4), c.az, seg(T1, T2)), 14, 0.05);
  else if (t < T3) camAt(AX(3.5, 5), g + 0.8, AZ(3.5, 5), AX(-2), g + 9.5, AZ(-2), 20, 0.08);
  else if (t < T4 + 0.1) camAt(AX(0, 16), g + 5, AZ(0, 16), AX(-1), g + 4, AZ(-1), 16, -0.04);
  else cam(c.ax, g + 2, c.az, Math.PI * 0.5 + 0.4, lerp(13, 18, easeOut(seg(T4, c.dur))), 0.22, 8, 0.04);
}
defineMove('mountainfall', 'Mountainfall', mountainfall, 4, 15, 7.5);

// ---------------------------------------------------------------------------------------------------------------------
// Gale Fans: Dancing Tempest.

/**
 * Dancing Tempest. The caster turns once, fans wide, and the air turns with them: two whirlwinds stand up either side
 * of the foe and walk in, carrying everyone they meet round and up, cut at by the wind the whole way. They meet. The
 * fans snap shut; the sky lets go of everything at once.
 */
function tempest() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.65; // the whirlwinds stand
  const T2 = 2.3; // they meet
  const T3 = 3.15; // the fans shut
  const N = 14;
  dusk(0.55, T3 + 0.4, 0.4);
  blaze(clamp01(seg(0, 0.5)));
  stand(c.px, c.pz, c.yaw + (t < T1 ? sm(seg(0.05, T1)) * TAU : 0));
  if (on(0)) {
    act('2H_Melee_Attack_Spinning', T1, true);
    sound('cast_wind', c.px, c.pz, 60, 1);
    card({ tile: 'swirl', x: c.px, y: ground(c.px, c.pz) + 0.1, z: c.pz, size: 3, grow: 3, life: T1, face: 'ground', spin: 9, hot: 0.7 });
  }
  if (on(T1)) act('Spellcast_Raise', T3 - T1 - 0.15, true);
  if (on(T3 - 0.15)) act('Dualwield_Melee_Attack_Chop', 0.5, true);

  // The two: round the heart, closing; and then the one.
  const closing = sm(seg(T1, T2));
  const R = lerp(7, 0, closing);
  const ang = c.yaw + Math.PI / 2 + t * 1.6;
  const one = easeOut(seg(T2, T2 + 0.3));
  if (t >= T1 - 0.2 && t < T3 + 0.2) {
    const a = easeOut(seg(T1 - 0.2, T1 + 0.2)) * (1 - seg(T3, T3 + 0.2));
    if (t < T2 + 0.1) {
      for (let i = 0; i < 2; i++) {
        const x = c.ax + Math.sin(ang + i * Math.PI) * R;
        const z = c.az + Math.cos(ang + i * Math.PI) * R;
        prop(i, 'twister', x, ground(x, z), z, 3.2, a * (1 - one)).h = 13;
      }
    }
    if (t >= T2) prop(2, 'twister', c.ax, g, c.az, lerp(3.5, 7.5, one), a * one).h = lerp(13, 26, one);
  }
  if (on(T1)) {
    shake(0.4);
    sound('cast_wind', c.ax, c.az, 80, 1);
  }
  if (on(T2)) {
    wham(0.8, c.core);
    shock(c.ax, c.az, 20, 0.5);
    sound('boom', c.ax, c.az, 80, 1);
  }
  // Those caught: taken off their feet, carried round the heart, higher and closer in.
  if (t >= T1 + 0.2 && t < T3) {
    each((v, i) => {
      const k = sm(seg(T1 + 0.2 + i * 0.05, T2));
      const a0 = Math.atan2(v.hx - c.ax, v.hz - c.az);
      const r0 = Math.hypot(v.hx - c.ax, v.hz - c.az);
      const a = a0 + k * 5 + one * (t - T2) * 7;
      const r = lerp(r0, 1.4 + (i % 3) * 0.9, k);
      hold(v, c.ax + Math.sin(a) * r, g + k * (3 + (i % 4) * 1.2) + one * (4 + (i % 3) * 2.2), c.az + Math.cos(a) * r, k > 0.5, t * 5 + i);
    });
  }
  // Blades of wind through them, from all sides.
  const step = (T3 - 0.2 - (T1 + 0.4)) / N;
  run(T1 + 0.4, step, N, 0.22, (i, k) => {
    const v = V(i);
    const x = v ? v.x : c.ax;
    const y = v ? midY(v) : g + 4;
    const z = v ? v.z : c.az;
    const a = rnd(i, 1) * TAU;
    const d = lerp(-7, 7, k);
    propTo(3 + (i % 5), 'crescent', x + Math.sin(a) * d, y, z + Math.cos(a) * d, x + Math.sin(a) * (d + 1), y, z + Math.cos(a) * (d + 1), 4.2, Math.sin(k * Math.PI)).h = (i % 3) * 0.45;
  });
  beats(T1 + 0.4 + 0.11, T3 - 0.09, N, (i) => {
    const v = V(i);
    if (!v) return;
    chip(v, 0.03);
    slashAt(v.x, midY(v), v.z, 3, rnd(i, 3) * Math.PI, c.core);
    sparks(v.x, midY(v), v.z, 6, 7, { life: 0.3, size: 0.22, color: c.core, fadeTo: c.color, drag: 4 });
    shake(0.18);
    if (i % 2 === 0) sound('swing', v.x, v.z, 80, 0.7);
  });
  if (on(T3)) {
    crater(c.ax, c.az, 7.5);
    wham(1.4, c.core);
    each((v, i) => {
      finish(v, 0.58);
      hitFx(vx(v), midY(v), vz(v), 2.6);
      fling(v, c.ax, c.az, 7 + (i % 3) * 2, 2, 0.15);
    });
    // The wind let go: blades thrown out all round.
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      card({ tile: 'crescent', x: c.ax + Math.sin(a) * 2, y: g + 1.5 + (i % 3) * 1.5, z: c.az + Math.cos(a) * 2, size: 5, stretch: 1.8, life: 0.5, vx: Math.sin(a) * 26, vz: Math.cos(a) * 26, face: 'ground', rot: -a + Math.PI / 2, hot: 0.9, color: i % 2 ? c.core : c.color });
    }
    card({ tile: 'swirl', x: c.ax, y: g + 0.15, z: c.az, size: 8, grow: 3, life: 0.7, face: 'ground', spin: 12, hot: 0.8 });
    shock(c.ax, c.az, 28, 0.5, 0, c.core);
    shock(c.ax, c.az, 38, 0.8, 0.08, c.color, 'ring');
    light(c.ax, g + 4, c.az, 9, 44, 1.2, c.core);
    sound('explosion', c.ax, c.az, 80, 0.8);
    sound('cast_wind', c.ax, c.az, 80, 1);
  }
  held(T3, t < T1 ? 0.15 : 0.04);

  // Round the caster as they turn; wide as the whirlwinds walk in; from the foot of the one, up it; and out.
  if (t < T1) onMe(0.6 - 0.9 * seg(0, T1), 3.2, 0.05, 0, 0.04, 0.5);
  else if (t < T2) cam(c.ax, g + 4, c.az, 2.6 - 0.7 * seg(T1, T2), lerp(20, 16, seg(T1, T2)), 0.2, 12, 0.03);
  else if (t < T3) camAt(AX(-7, 3), g + 0.8, AZ(-7, 3), c.ax, g + lerp(8, 11, seg(T2, T3)), c.az, 22, 0.1 * Math.sin(t * 3));
  else cam(c.ax, g + 3, c.az, 2.3, lerp(14, 20, easeOut(seg(T3, c.dur))), 0.22, 10, -0.04);
}
defineMove('tempest', 'Dancing Tempest', tempest, 4.2, 16, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Sealing Tags: Ninefold Seal.

/**
 * Ninefold Seal. Nine slips of paper leave the caster's hand and hang in a ring round the foe. Their ink lights; lines
 * join them; a wall goes up between, and what's inside it belongs to the caster now. One hand sign. The wall closes
 * to a point, and the point goes off.
 */
function ninefold() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.85; // the ring's set
  const T2 = 1.35; // the wall's up
  const T3 = 3.05; // the sign
  const T4 = 3.4; // it goes off
  const N = 9;
  const R = 6.6;
  dusk(0.85, T4 + 0.4, 0.4);
  blaze(clamp01(seg(0, 0.4)) * 0.8);
  stand(c.px, c.pz);
  if (on(0)) {
    act('Throw', 0.6, true);
    sound('page', c.px, c.pz, 60, 1);
  }
  if (on(T1)) act('Spellcasting', T3 - T1, true);
  if (on(T3 - 0.15)) act('Interact', 0.5, true);

  const at = (i: number) => {
    const a = c.yaw + (i / N) * TAU;
    return { x: c.ax + Math.sin(a) * R, y: g + 2.6, z: c.az + Math.cos(a) * R };
  };
  // The seals: from the hand out to their places, one after another; lit once the ring's whole; burnt up at the end.
  if (t < T4 + 0.1) {
    for (let i = 0; i < N; i++) {
      const q = at(i);
      const k = easeOut(seg(0.12 + i * 0.05, 0.12 + i * 0.05 + 0.3));
      if (k <= 0) continue;
      const pr = prop(i, 'seal', lerp(X(0.8), q.x, k), lerp(up(0.7), q.y, k) + Math.sin(k * Math.PI) * 2, lerp(Z(0.8), q.z, k), 1.5, 1 - seg(T4, T4 + 0.1));
      pr.h = seg(T1, T1 + 0.3);
      pr.tx = c.ax;
      pr.tz = c.az;
    }
  }
  if (on(T1)) {
    flash(0.25);
    shake(0.3);
    // Lines from each to the third along: a nine-pointed star over them.
    for (let i = 0; i < N; i++) {
      const a = at(i);
      const b = at((i + 4) % N);
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);
      card({ tile: 'trace', x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2, size: 0.6, stretch: Math.hypot(b.x - a.x, b.z - a.z) * 2.2, life: T4 - T1, face: 'ground', rot: -yaw + Math.PI / 2, hot: 1, hold: 0.95, color: i % 2 ? c.core : c.color });
      flare(a.x, a.y, a.z, 2, 0.4);
    }
    card({ tile: 'heptagram', x: c.ax, y: g + 0.12, z: c.az, size: R * 2.4, grow: 1.05, life: T4 - T1, face: 'ground', spin: 0.7, hot: 0.8, hold: 0.95 });
    card({ tile: 'compass', x: c.ax, y: g + 0.1, z: c.az, size: R * 3, grow: 1.05, life: T4 - T1, face: 'ground', spin: -0.4, hot: 0.5, alpha: 0.6, hold: 0.95 });
    sound('shimmer', c.ax, c.az, 80, 1);
  }
  // The wall, and what goes on behind it.
  if (t >= T1 + 0.2 && t < T4) {
    const shut = easeIn(seg(T3, T4));
    prop(10, 'dome', c.ax, g, c.az, R * easeOut(seg(T1 + 0.2, T2)) * (1 - shut * 0.92), 0.8);
  }
  if (t >= T1 && t < T4) {
    const shut = easeIn(seg(T3, T4));
    each((v) => hold(v, lerp(v.hx, c.ax, shut * 0.85), v.hy + shut * 1.5, lerp(v.hz, c.az, shut * 0.85), false, 0, 1 - shut * 0.4));
  }
  if (on(T2)) {
    for (let i = 0; i < 7; i++) {
      const a = rnd(i, 3) * TAU;
      const r = Math.sqrt(rnd(i, 4)) * R * 0.8;
      card({ book: 'fire', loop: 24, phase: i * 5, x: c.ax + Math.sin(a) * r, y: g - 0.1, z: c.az + Math.cos(a) * r, size: 2.6, tall: 1.6, life: T3 - T2 + 0.2, face: 'stand', color: c.color, hot: 0.4, body: 1 });
    }
    sound('cast_dark', c.ax, c.az, 80, 1);
  }
  beats(T2 + 0.1, T3 - 0.1, 12, (i) => {
    const v = V(i);
    const q = at(i % N);
    if (!v) return;
    bolt(q.x, q.y, q.z, v.x, midY(v), v.z, 0.2, 0.2, c.core);
    chip(v, 0.03);
    hitFx(v.x, midY(v), v.z, 1.7);
    actOn(v, i % 2 ? 'Hit_A' : 'Hit_B', 0.25);
    shake(0.2);
    light(v.x, midY(v), v.z, 3, 10, 0.15);
    if (i % 2 === 0) sound('hit_spell', v.x, v.z, 80, 0.7);
  });
  if (on(T3)) {
    lines(1);
    sound('gather', c.ax, c.az, 80, 1);
  }
  if (t >= T3 && t < T4) prop(11, 'void', c.ax, g + 2, c.az, 2.4 * easeOut(seg(T3, T4 - 0.1)), 1);
  if (on(T4)) {
    wham(1.6, c.color);
    each((v) => {
      finish(v, 0.64);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 9, 7, 0.05);
    });
    boom(c.ax, g, c.az, 9, c.color, '#1c0a2a');
    card({ book: 'blast', x: c.ax, y: g + 3, z: c.az, size: 13, grow: 1.4, life: 0.7, color: c.color, hot: 0.4, body: 0.9 });
    pillar(c.ax, c.az, 4, 26, 0.7, c.color);
    for (let i = 0; i < N; i++) {
      const q = at(i);
      card({ book: 'blast', x: q.x, y: q.y, z: q.z, size: 2.6, life: 0.4, color: c.color, hot: 0.8 });
      sparks(q.x, q.y, q.z, 8, 5, { life: 0.7, size: 0.26, color: c.core, fadeTo: c.color, gravity: 5, drag: 2 });
    }
    shock(c.ax, c.az, 26, 0.5, 0, c.core);
    shock(c.ax, c.az, 36, 0.8, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 6);
    light(c.ax, g + 2, c.az, 10, 44, 1.3, c.color);
    sound('explosion', c.ax, c.az, 80, 1);
  }
  held(T4, t < T1 ? 0.1 : 0.03);

  // Behind the hand as the seals leave it; high over the ring as it closes; close on the caster making the sign; low
  // at the wall as it shuts; and wide.
  if (t < 0.55) camAt(X(-2.6, 1.4), up(0.9), Z(-2.6, 1.4), lerp(X(2), c.ax, seg(0, 0.55)), g + 2, lerp(Z(2), c.az, seg(0, 0.55)), 6, 0.06);
  else if (t < T2 + 0.5) cam(c.ax, g + 1.5, c.az, 2.2 + 0.8 * seg(0.55, T2 + 0.5), lerp(17, 14, seg(0.55, T2 + 0.5)), 0.62, 10, 0.04);
  else if (t < T3 - 0.35) cam(c.ax, g + 2.2, c.az, 0.7 + 0.5 * seg(T2 + 0.5, T3 - 0.35), 12.5, 0.12, 8, -0.05);
  else if (t < T3 + 0.1) onMe(0.4, 2.3, -0.02, -6, 0.06, 0.62);
  else if (t < T4 + 0.05) camAt(AX(-3, 9), g + 1.3, AZ(-3, 9), c.ax, g + 2.2, c.az, 12, -0.06);
  else cam(c.ax, g + 2, c.az, 2.4, lerp(13, 19, easeOut(seg(T4, c.dur))), 0.2, 8, 0.04);
}
defineMove('ninefold', 'Ninefold Seal', ninefold, 4.6, 18, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Aether Cannon: Starbreaker.

/**
 * Starbreaker. The cannon comes up and is held there. Rings of light stand in the air before its mouth, one after
 * another, each bigger; everything in sight that glows is drawn down the barrel. A held breath. Then a beam as wide as
 * a road, for as long as the caster can stand against it, and whatever was at the far end is no longer there.
 */
function starbreaker() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 1.5; // the held breath
  const T2 = 1.75; // fire
  const T3 = 3.25; // the end of it
  const T4 = 3.45; // the far end goes off
  const RINGS = 4;
  dusk(0.8, T4 + 0.4, 0.5);
  blaze(clamp01(seg(0, 0.8)));
  // Driven back, a step, by the firing of it.
  const recoil = 2.2 * easeOut(seg(T2, T3));
  stand(X(-recoil), Z(-recoil));
  // (The cannon's mouth: on his right shoulder.)
  const mx = st.p.x + Math.sin(c.yaw) * 1.3 + Math.cos(c.yaw) * GUN_SIDE;
  const mz = st.p.z + Math.cos(c.yaw) * 1.3 - Math.sin(c.yaw) * GUN_SIDE;
  const my = up(0.62);
  const far = c.dist + 14;
  if (on(0)) {
    act('2H_Ranged_Aiming', T2, true);
    sound('charge', c.px, c.pz, 60, 1);
  }
  if (on(T2)) act('2H_Ranged_Shoot', 0.4, true);
  if (on(0.9)) sound('gather', c.px, c.pz, 60, 1);
  // The rings before the muzzle, and the light going in.
  beats(0.15, 1.1, RINGS, (i) => {
    const d = 2 + i * 1.7;
    const x = mx + Math.sin(c.yaw) * d;
    const z = mz + Math.cos(c.yaw) * d;
    standing(i % 2 ? 'heptagram' : 'compass', x, my, z, 2 + i * 1.3, T3 - st.t, c.yaw, 1.08, (i % 2 ? -1 : 1) * (2.5 - i * 0.4));
    standing('ring', x, my, z, 0.5, 0.4, c.yaw, 5 + i * 3, 0);
    shake(0.15 + i * 0.05);
    sound('shimmer', x, z, 60, 0.6);
  });
  if (t < T1) {
    beats(0.1, T1 - 0.1, 12, (i) => gather(mx, my, mz, 5 + rnd(i) * 4, 7, 0.35, i * 9));
    prop(0, 'orb', mx, my, mz, 0.2 + 1.2 * easeIn(seg(0, T1)), 0.95);
    prop(14, 'circle', st.p.x, ground(st.p.x, st.p.z) + 0.08, st.p.z, 3.2 * easeOut(seg(0, 0.5)), 0.9);
    shake(0.25 * seg(0.4, T1));
  } else if (t < T2) {
    // The breath: everything drawn tight, a hair of light to the mark.
    prop(0, 'orb', mx, my, mz, 1.4 - 0.9 * seg(T1, T2), 1);
    streak(mx, my, mz, c.ax, g + 1.4, c.az, 0.05, 0.05, c.core);
  }
  if (on(T2)) {
    wham(1.3, c.core);
    sound('explosion', c.px, c.pz, 80, 1);
    sound('thunder', c.px, c.pz, 80, 0.7);
    for (let i = 0; i < 3; i++) standing('ring', mx + Math.sin(c.yaw) * (1 + i * 2), my, mz + Math.cos(c.yaw) * (1 + i * 2), 1.5, 0.5, c.yaw, 9 + i * 3, 0);
  }
  // The beam, and those in it driven down its length.
  if (t >= T2 && t < T4 + 0.15) {
    const w = t < T3 ? 2.3 * easeOut(seg(T2, T2 + 0.12)) * (1 + Math.sin(t * 55) * 0.07) : 2.3 * (1 - easeIn(seg(T3, T4 + 0.15)));
    const ex = mx + Math.sin(c.yaw) * far;
    const ez = mz + Math.cos(c.yaw) * far;
    propTo(1, 'beam', mx, my, mz, ex, my + 0.6, ez, w, 1);
    propTo(2, 'beam', mx, my, mz, ex, my + 0.6, ez, w * 0.45, 1, c.core);
    prop(0, 'orb', mx, my, mz, w * 0.9, 1);
    if (t < T3) {
      shake(0.55);
      lines(0.7);
      each((v, i) => {
        const push = 7 * easeOut(seg(T2, T3));
        hold(v, v.hx + Math.sin(c.yaw) * push + Math.sin(t * 40 + i) * 0.15, v.hy + 0.5 + Math.abs(Math.sin(t * 9 + i)) * 0.5, v.hz + Math.cos(c.yaw) * push + Math.cos(t * 37 + i) * 0.15, i % 2 === 0, t * 4 + i);
      });
    }
  }
  beats(T2 + 0.05, T3 - 0.05, 14, (i) => {
    chipAll(0.03);
    each((v, j) => {
      if ((i + j) % 2) return;
      card({ book: 'hit', x: v.x, y: midY(v), z: v.z, size: 2.4, life: 0.25, color: c.color, hot: 0.9, rot: rnd(i, j) * TAU });
      sparks(v.x, midY(v), v.z, 5, 9, { life: 0.35, size: 0.24, color: c.core, fadeTo: c.color, drag: 3 });
    });
    const d = 3 + rnd(i, 3) * (far - 6);
    card({ tile: 'ripples', x: mx + Math.sin(c.yaw) * d, y: my, z: mz + Math.cos(c.yaw) * d, size: 3, grow: 2.6, life: 0.3, face: 'yaw', yaw: c.yaw, hot: 0.8 });
    scorch(mx + Math.sin(c.yaw) * d, mz + Math.cos(c.yaw) * d, 1.6);
    if (i % 3 === 0) sound('rumble', c.ax, c.az, 80, 0.7);
  });
  if (t >= T3 && t < T4) each((v) => hold(v, v.hx + Math.sin(c.yaw) * 7, v.hy + 0.6, v.hz + Math.cos(c.yaw) * 7, true));
  if (on(T4)) {
    const bx = c.ax + Math.sin(c.yaw) * 7;
    const bz = c.az + Math.cos(c.yaw) * 7;
    wham(1.7, c.core);
    each((v) => {
      finish(v, 0.55);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, st.p.x, st.p.z, 9, 7, 0.05);
    });
    boom(bx, g, bz, 11);
    pillar(bx, bz, 5, 30, 0.8, c.core);
    shock(bx, bz, 28, 0.5, 0, c.core);
    shock(bx, bz, 40, 0.9, 0.08, c.color, 'ring');
    scorch(bx, bz, 7);
    light(bx, g + 3, bz, 12, 50, 1.5, c.core);
    sound('explosion', bx, bz, 80, 1);
    sound('slam', bx, bz, 80, 1);
  }
  held(T4, t < T2 ? 0.1 : 0.03);

  // Beside the cannon as the rings stand up; down the barrel from before it; side on and wide for the beam; behind
  // the caster, braced against it; and the far end.
  if (t < 0.9) camAt(X(1.5, 3.4), up(0.7), Z(1.5, 3.4), X(2.5, GUN_SIDE), up(0.62), Z(2.5, GUN_SIDE), lerp(2, -3, seg(0, 0.9)), 0.05);
  else if (t < T2) camAt(X(9.5, -1.2), up(0.55), Z(9.5, -1.2), X(0, GUN_SIDE), up(0.62), Z(0, GUN_SIDE), lerp(-4, -10, seg(0.9, T2)), -0.06);
  else if (t < T2 + 0.7) camAt(X(c.dist * 0.5, 16), g + 3, Z(c.dist * 0.5, 16), X(c.dist * 0.5), g + 1.6, Z(c.dist * 0.5), 18, 0.03);
  else if (t < T3 + 0.05) camAt(st.p.x - Math.sin(c.yaw) * 4 + Math.cos(c.yaw) * 2.2, up(1.15), st.p.z - Math.cos(c.yaw) * 4 - Math.sin(c.yaw) * 2.2, c.ax, g + 1.5, c.az, 10, 0.07 + 0.02 * Math.sin(t * 30));
  else cam(c.ax + Math.sin(c.yaw) * 7, g + 2, c.az + Math.cos(c.yaw) * 7, Math.PI * 0.5 + 0.4, lerp(14, 20, easeOut(seg(T4, c.dur))), 0.2, 8, -0.04);
}
defineMove('starbreaker', 'Starbreaker', starbreaker, 4.6, 24, 5.5);

// ---------------------------------------------------------------------------------------------------------------------
// Earth staffs: Colossus.

/**
 * Colossus. The staff strikes the ground and the horizon stands up: a beast of stone and night, taller than anything on
 * the field, its tails opening across the sky. One eye opens. It looks at the foe; light comes down round them in
 * shafts; it gathers a sun before its jaws and breathes it out, and the caster is a small dark shape before a wall of
 * gold.
 */
function colossus() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = AMBER;
  c.core = AMBER_CORE;
  const T1 = 0.6; // the staff comes down
  const T2 = 1.75; // it has risen: the eye opens
  const T3 = 2.55; // it looks: shafts of light
  const T4 = 3.35; // the sun before its jaws
  const T5 = 4.1; // breathed out
  const T6 = 4.3; // gold
  const H = 38;
  const EYE = '#ff2a1c';
  dusk(0.9, T6 + 0.6, 0.4, '#0a0608');
  blaze(clamp01(seg(0, 0.4)));
  stand(c.px, c.pz, c.yaw);
  if (on(0)) {
    act('2H_Melee_Attack_Chop', T1 + 0.2, true);
    sound('swing_heavy', c.px, c.pz, 70, 1);
  }
  if (on(T3)) act('Spellcast_Raise', T5 - T3, true);
  if (on(T5)) act('Spellcast_Shoot', 0.5, true);
  // It stands beyond the foe, facing back over them at the caster.
  const bx = AX(36);
  const bz = AZ(36);
  const bg = ground(bx, bz);
  const rise = sm(seg(T1 + 0.1, T2));
  const sink = seg(T6 + 0.5, c.dur);
  const byy = bg - 2 - H * 0.8 * (1 - rise) - H * 0.5 * easeIn(sink);
  if (t >= T1) propTo(0, 'behemoth', bx, byy, bz, c.px, 0, c.pz, H, 1 - sink * 0.6, t < T2 ? '#5a1410' : EYE).h = easeOut(seg(T2 - 0.5, T3));
  // (Its eye and its jaws, as the script needs them.)
  const ex = bx - Math.sin(c.yaw) * H * 0.52;
  const ez = bz - Math.cos(c.yaw) * H * 0.52;
  const ey = byy + H * 0.63;
  const my = byy + H * 0.5;
  // The staff comes down: the ground cracks from the caster out to the horizon.
  if (on(T1)) {
    shock(c.px, c.pz, 30, 0.7, 0, '#a08868', 'puffRing');
    for (let i = 0; i < 7; i++) floor('crackle', X(4 + i * 6, (rnd(i, 101) - 0.5) * 5), Z(4 + i * 6, (rnd(i, 101) - 0.5) * 5), 8, 2, { rot: rnd(i, 102) * TAU, hot: 0.9, color: AMBER, delay: i * 0.05 });
    wham(0.9, AMBER_CORE);
    sound('slam', c.px, c.pz, 110, 1);
    sound('rumble', c.px, c.pz, 140, 1);
  }
  if (during(T1, T2)) beats(T1, T2, 12, (i) => {
    const a = (rnd(i, 103) - 0.5) * 1.6;
    const d = 14 + rnd(i, 104) * 14;
    sparks(bx + Math.cos(c.yaw) * d * a, bg + 1, bz - Math.sin(c.yaw) * d * a, 26, 16, { life: 1.8, size: 0.9, color: '#6a5a4a', fadeTo: '#2a2018', gravity: 12, drag: 0.3, glow: false });
    card({ tile: 'puff', x: bx + Math.cos(c.yaw) * d * a, y: bg + 3, z: bz - Math.sin(c.yaw) * d * a, size: 12, grow: 2.2, life: 1.6, smoke: true, color: '#3a3038', alpha: 0.7, vy: 3 });
    shake(0.35 + i * 0.03);
    if (i % 4 === 0) sound('boom', bx, bz, 160, 0.7);
  });
  if (t < T6) pin();
  // The eye: a slit, then wide.
  if (during(T2, T3 + 0.15)) prop(1, 'eye', ex, ey, ez, H * 0.11, 1, EYE).h = easeOut(seg(T2 + 0.1, T2 + 0.45));
  if (on(T2 + 0.1)) {
    frame(0.05, EYE);
    card({ tile: 'ripples', x: ex, y: ey, z: ez, size: 8, grow: 5, life: 0.6, hot: 0.8, color: EYE });
    each((v) => {
      chip(v, 0.06);
      actOn(v, 'Hit_A', 0.4);
    });
    shake(0.9);
    sound('boom', bx, bz, 160, 1);
    sound('appear', bx, bz, 160, 1);
  }
  // It looks at them: light comes down in shafts all round.
  if (during(T3, T4 + 0.3)) beats(T3, T4 + 0.3, 9, (i) => {
    const v = V(i);
    const a = rnd(i, 105) * TAU;
    const d = 1.5 + rnd(i, 106) * 6;
    const x = (v ? vx(v) : c.ax) + Math.sin(a) * d;
    const z = (v ? vz(v) : c.az) + Math.cos(a) * d;
    pillar(x, z, 1.6, 34, 0.55, AMBER_CORE);
    floor('shock', x, z, 3, 0.5, { grow: 3, color: AMBER });
    sparks(x, ground(x, z) + 0.3, z, 12, 7, { life: 0.8, size: 0.3, color: AMBER_CORE, fadeTo: AMBER, gravity: 8, drag: 0.8 });
    if (v) {
      chip(v, 0.03);
      hitFx(vx(v), midY(v), vz(v), 1.8, AMBER_CORE);
    }
    shake(0.3);
    sound('hit_spell', x, z, 110, 0.8);
  });
  // The sun before its jaws: light drawn in from all round.
  const mx = bx - Math.sin(c.yaw) * H * 0.62;
  const mz = bz - Math.cos(c.yaw) * H * 0.62;
  if (during(T4, T5)) {
    const k = easeOut(seg(T4, T5 - 0.1));
    prop(2, 'orb', mx, my, mz, 1 + 5.5 * k, 1, AMBER);
    gather(mx, my, mz, 16, 3, 0.3, Math.floor(t * 30), AMBER_CORE);
  }
  if (on(T4)) sound('charge', mx, mz, 160, 1);
  // Breathed out: a beam from its jaws to the foe.
  if (during(T5, T6 + 0.5)) {
    const k = easeIn(seg(T5, T6));
    propTo(3, 'beam', mx, my, mz, lerp(mx, c.ax, k), lerp(my, g + 1, k), lerp(mz, c.az, k), 4.5 * (1 - seg(T6 + 0.1, T6 + 0.5)), 1, AMBER_CORE);
    prop(2, 'orb', mx, my, mz, 6.5 * (1 - seg(T6, T6 + 0.5)), 1, AMBER);
  }
  if (on(T5)) {
    lines(1);
    frame(0.04, AMBER_CORE);
    sound('dive', mx, mz, 160, 1);
  }
  if (on(T6)) {
    crater(c.ax, c.az, 8);
    frame(0.12, '#ffffff');
    wham(1.9, '#ffffff');
    flash(1);
    each((v, i) => {
      finish(v, 0.72);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 4 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.08);
    });
    card({ tile: 'flare', x: c.ax, y: g + 5, z: c.az, size: 80, grow: 1.25, life: 0.9, hot: 1, color: '#ffffff', hold: 0.6 });
    for (let i = 0; i < 5; i++) card({ book: i % 2 ? 'boom' : 'blast', x: c.ax + (rnd(i, 107) - 0.5) * 14, y: g + 3 + rnd(i, 108) * 6, z: c.az + (rnd(i, 109) - 0.5) * 14, size: 22, grow: 1.5, life: 1.2, delay: i * 0.06, hot: 0.9, color: i % 2 ? AMBER : AMBER_CORE, rot: i * 1.9 });
    boom(c.ax, g, c.az, 14, AMBER, '#3a2a1a');
    shock(c.ax, c.az, 50, 0.8, 0, AMBER);
    shock(c.ax, c.az, 64, 1.2, 0.08, '#a08868', 'puffRing');
    sparks(c.ax, g + 2, c.az, 110, 24, { life: 1.6, size: 0.5, color: AMBER_CORE, fadeTo: '#5a2a0a', gravity: 10, drag: 0.5 });
    light(c.ax, g + 5, c.az, 26, 80, 1.6, AMBER);
    sound('explosion', c.ax, c.az, 160, 1);
    sound('finisher', c.ax, c.az, 160, 1);
  }
  if (during(T6 + 0.05, T6 + 1.5)) prop(4, 'dome', c.ax, g, c.az, 16 + 16 * easeOut(seg(T6, T6 + 1.5)), 1 - seg(T6 + 0.6, T6 + 1.5), AMBER_CORE);
  slow(t < T6 ? 0.03 : lerp(0.12, 0.55, seg(T6 + 0.3, c.dur)));

  // Low before the caster as the staff comes down; from behind the caster, the foe small before the horizon as it
  // stands up; into its eye; back behind the foe, the whole of it against the sky, its light coming down; up into its
  // jaws; then from behind the caster again, a dark shape before the wall of gold.
  if (t < T1 + 0.1) onMe(0.45, 4.2, 0.07, 6, 0.04, 0.45);
  else if (t < T2) camAt(X(-5.5, 2.6), up(0.9), Z(-5.5, 2.6), lerp(c.ax, bx, 0.6), bg + H * lerp(0.1, 0.42, rise), lerp(c.az, bz, 0.6), 4, 0.04);
  else if (t < T3) camAt(lerp(ex, c.ax, lerp(0.42, 0.36, seg(T2, T3))), ey - 1, lerp(ez, c.az, lerp(0.42, 0.36, seg(T2, T3))), ex, ey, ez, -4, 0.05);
  else if (t < T4) camAt(AX(-7, 3.5), g + 0.9, AZ(-7, 3.5), lerp(c.ax, bx, 0.75), bg + H * 0.45, lerp(c.az, bz, 0.75), 10, -0.04);
  else if (t < T5) camAt(AX(6, -5), g + 1, AZ(6, -5), mx, my, mz, 14, 0.07);
  else if (t < T6 + 0.9) camAt(X(-4.5, -1.8), up(0.55), Z(-4.5, -1.8), c.ax, g + 4, c.az, 16, 0.03);
  else cam(c.ax, g + 4, c.az, Math.PI * 0.68, lerp(24, 34, easeOut(seg(T6 + 0.9, c.dur))), 0.26, 10, -0.04);
}
defineMove('colossus', 'Colossus', colossus, 5.8, 20, 8);
