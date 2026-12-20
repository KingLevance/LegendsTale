/* The arms' special moves: one for each of the ten weapons that aren't a staff. Cutaways like the first six (see
   moves.ts, whose phrases these borrow): the world stops, the camera is placed shot by shot, power gathers, and the
   whole of it comes down. They're drawn with the stage's newer props (props2.ts): chains of light out of gates in the
   air, the weapons themselves grown as tall as towers, blades of wind, seals, whirlwinds, rock.

   Each reads the same way: the beats (T1, T2...), the caster, those caught, the props, what lands when, and last the
   camera, shot by shot. Times are real seconds from the cast. */
import { act, actOn, AX, AZ, beats, blaze, bolt, cam, camAt, card, chip, chipAll, clamp01, crater, CutVictim, dark, during, each, easeIn, easeOut, finish, flash, fling, frame, ground, GUN_SIDE, hold, lerp, light, lines, midY, on, pin, prop, propTo, punch, rnd, scorch, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, vanish, vx, vz, X, Z } from './cutaway';
import { aloft, boom, defineMove, dusk, flare, gather, gy, hitFx, onMe, pillar, shock, shoulder, slashAt, wham } from './moves';

const TAU = Math.PI * 2;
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
// Gravewind Scythe: Grim Waltz.

/**
 * Grim Waltz. The scythe goes round over the caster's head, once, twice; then its blade is thrown out on a chain of
 * shadow, hooks the foe and hauls them in. An uppercut takes them off the ground and the caster goes up after them:
 * four turns of the scythe in the air, each cutting, each turning them over. Then the caster is above them, and the
 * last stroke brings them down into the ground hard enough to break it.
 */
function harvest() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.55; // the hook flies
  const T2 = 0.8; // it bites, and they're hauled in
  const T3 = 1.25; // the uppercut
  const T4 = 1.5; // in the air: four turns
  const T5 = 2.75; // above them
  const T6 = 3.05; // into the ground
  const NEAR = 1.7;
  const HIGH = 6.5;
  dusk(0.8, T6 + 0.5, 0.35);
  blaze(clamp01(seg(0, 0.4)));
  // Where they're put: the foe first, the rest in a knot round them (so the whole of it goes up together).
  const inK = easeIn(seg(T2, T3 - 0.1));
  const upK = easeOut(seg(T3, T4 + 0.1));
  const downK = easeIn(seg(T5 + 0.05, T6));
  const fx = lerp(AX(0), X(NEAR + 0.6), inK);
  const fz = lerp(AZ(0), Z(NEAR + 0.6), inK);
  const fy = ground(fx, fz) + (HIGH * upK + 0.4 * Math.sin(t * 9) * seg(T4, T5)) * (1 - downK);
  // The caster: where they stand till the uppercut, then up beside them, then over them, then down with them.
  const lift = t < T3 ? 0 : t < T5 ? HIGH * easeOut(seg(T3, T4)) - 0.9 : (HIGH + 1.4) * (1 - downK);
  const orbit = t < T4 ? 0 : t < T5 ? seg(T4, T5) * TAU * 1.5 : TAU * 1.5;
  const px = t < T4 ? c.px : fx - Math.sin(c.yaw + orbit) * NEAR;
  const pz = t < T4 ? c.pz : fz - Math.cos(c.yaw + orbit) * NEAR;
  stand(t >= T5 ? fx - Math.sin(c.yaw) * 0.6 : px, t >= T5 ? fz - Math.cos(c.yaw) * 0.6 : pz, c.yaw + orbit, Math.max(0, lift));
  if (on(0)) {
    act('2H_Melee_Attack_Spinning', T1, false);
    sound('cast_dark', c.px, c.pz, 60, 1);
  }
  if (on(T1 - 0.1)) {
    act('2H_Melee_Attack_Stab', 0.35, true);
    sound('swing_heavy', c.px, c.pz, 60, 0.8);
  }
  if (on(T2 + 0.15)) act('2H_Melee_Idle', 0.3, true);
  if (on(T3 - 0.12)) act('2H_Melee_Attack_Slice', 0.35, true);
  for (let i = 0; i < 4; i++) if (on(T4 + i * 0.3)) act(i % 2 ? '2H_Melee_Attack_Slice' : '2H_Melee_Attack_Spin', 0.32, true);
  if (on(T5 - 0.05)) act('2H_Melee_Attack_Chop', 0.45, true);

  // The twirl: a ring of shadow turning round the caster as the scythe goes round.
  if (t < T1) beats(0, T1, 3, (i) => card({ tile: 'crescent', x: c.px, y: up(0.8), z: c.pz, size: 4.2, grow: 1.15, life: 0.22, face: 'ground', rot: i * 2.1, spin: 14, hot: 0.8 }));
  // The hook: out on its chain to the foe, and back with them on it.
  if (t >= T1 && t < T3) {
    const out = easeOut(seg(T1, T2));
    const tx = lerp(X(1), fx, out);
    const tz = lerp(Z(1), fz, out);
    propTo(0, 'chain', X(0.6), up(0.55), Z(0.6), tx, ground(tx, tz) + 1.2, tz, 0.4, 1, '#2a0a36').h = 0.4 * (1 - out);
    prop(1, 'scythe', tx, ground(tx, tz) + 1.2, tz, 1.6, 1).h = c.yaw;
  }
  if (t >= T2 && t < T6 + 0.05) {
    each((v, i) => {
      const a = (i / Math.max(1, c.victims.length)) * TAU + 0.6;
      const off = i === 0 ? 0 : 1.1 + (i % 3) * 0.35;
      const x = lerp(i === 0 ? v.hx : v.hx, fx + Math.sin(a) * off, i === 0 ? 1 : clamp01(inK * 1.3));
      const z = lerp(v.hz, fz + Math.cos(a) * off, i === 0 ? 1 : clamp01(inK * 1.3));
      const y = i === 0 ? fy : lerp(v.hy, fy - 0.3 + Math.sin(i * 2.1) * 0.5, clamp01(inK * 1.3));
      hold(v, i === 0 ? fx : x, y, i === 0 ? fz : z, false, t >= T4 ? (t - T4) * (7 + i) : 0);
    });
  } else if (t < T2) pin();
  if (on(T2)) {
    const v = V(0);
    if (v) {
      chip(v, 0.06);
      hitFx(vx(v), midY(v), vz(v), 2.4);
      actOn(v, 'Hit_A', 0.3);
    }
    shake(0.4);
    lines(0.5);
    sound('block', c.ax, c.az, 60, 0.9);
  }
  // The uppercut.
  if (on(T3)) {
    each((v) => chip(v, 0.08));
    card({ tile: 'crescent', x: fx, y: ground(fx, fz) + 1.6, z: fz, size: 6.5, stretch: 1.5, grow: 1.3, life: 0.3, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: 1.35, hot: 1, hold: 0.2 });
    card({ tile: 'trace', x: fx, y: ground(fx, fz) + 2.5, z: fz, size: 2.4, stretch: 5, life: 0.25, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: 1.45, color: c.core, hot: 1 });
    card({ tile: 'puffRing', x: fx, y: ground(fx, fz) + 0.15, z: fz, size: 3, grow: 3, life: 0.6, face: 'ground', smoke: true, color: '#3a2a3a', alpha: 0.7 });
    frame(0.05, '#000000');
    shake(0.6);
    punch(0.6);
    lines(0.8);
    sound('swing_heavy', fx, fz, 70, 1);
  }
  // The turns in the air: each a crescent laid round them at its own slant, a cut, and the dark torn off them.
  for (let i = 0; i < 4; i++) {
    const at = T4 + i * 0.3 + 0.12;
    if (!on(at)) continue;
    const rot = [0.4, -0.9, 2.2, -2.6][i];
    const face = c.yaw + orbit + Math.PI / 2;
    card({ tile: 'crescent', x: fx, y: fy + 1, z: fz, size: 5.5, stretch: 1.7, grow: 1.25, life: 0.26, face: 'yaw', yaw: face, rot, hot: 1, hold: 0.25 });
    card({ tile: 'crescent', x: fx, y: fy + 1, z: fz, size: 7, stretch: 1.4, grow: 1.1, life: 0.2, face: 'yaw', yaw: face, rot: rot + 0.15, color: '#14020c', alpha: 0.7, smoke: true });
    slashAt(fx, fy + 1, fz, 4.5, rot + 1.2, c.core);
    each((v) => {
      chip(v, 0.07);
      hitFx(vx(v), midY(v), vz(v), 1.8);
      sparks(vx(v), midY(v), vz(v), 10, 7, { life: 0.5, size: 0.28, color: c.core, fadeTo: '#14020c', gravity: 6, drag: 2 });
    });
    shake(0.35);
    punch(0.4);
    sound(i % 2 ? 'swing_heavy' : 'swing', fx, fz, 60, 0.9);
    sound('hit_heavy', fx, fz, 60, 0.7);
  }
  // Above them: the scythe up, and down.
  if (during(T5 - 0.1, T6 + 0.15)) {
    const k = sm(seg(T5, T6));
    const hx = X(0.4);
    const hz = Z(0.4);
    const hy = up(0.9);
    const L = 4.2;
    const lean = lerp(-0.6, 2.4, k);
    propTo(2, 'scythe', hx, hy, hz, hx + Math.sin(c.yaw) * Math.sin(lean) * L, hy + Math.cos(lean) * L, hz + Math.cos(c.yaw) * Math.sin(lean) * L, L, 1 - seg(T6 + 0.05, T6 + 0.15)).h = c.yaw + Math.PI * 0.5;
  }
  if (on(T5)) {
    flare(fx, fy + 3, fz, 4, 0.35, c.core);
    sound('dive', fx, fz, 80, 1);
  }
  if (on(T6)) {
    const hx = fx;
    const hz = fz;
    wham(1.4, c.color);
    crater(hx, hz, 7.5);
    each((v, i) => {
      finish(v, 0.8);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, hx, hz, 4 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.05);
    });
    boom(hx, ground(hx, hz), hz, 8, c.color, '#1a0a1a');
    card({ tile: 'crescent', x: hx, y: ground(hx, hz) + 0.3, z: hz, size: 12, stretch: 1.6, grow: 1.4, life: 0.4, face: 'ground', rot: c.yaw, hot: 1 });
    shock(hx, hz, 26, 0.55, 0, c.color);
    shock(hx, hz, 34, 0.8, 0.06, c.core, 'ring');
    pillar(hx, hz, 2.5, 16, 0.5, c.core);
    sparks(hx, ground(hx, hz) + 0.6, hz, 40, 14, { life: 1, size: 0.34, color: '#8a6a58', fadeTo: '#2a1a14', gravity: 18, drag: 0.6, glow: false });
    light(hx, ground(hx, hz) + 2, hz, 10, 36, 1, c.color);
    sound('slam', hx, hz, 80, 1);
    sound('finisher', hx, hz, 80, 1);
  }
  slow(t < T6 ? 0.03 : lerp(0.12, 0.55, seg(T6 + 0.3, c.dur)));

  // Low and close on the twirl; down the chain as it bites; side on for the uppercut, looking up; round and round them
  // in the air, tipped over; over the caster's shoulder looking down for the stroke; and low and wide as it lands.
  if (t < T1) onMe(0.6 + t * 1.5, 3.2, -0.12, 6, 0.06, 0.6);
  // (Well out to the side and above: low and right behind, the lens sits in the scythe's aura on his back.)
  else if (t < T2 + 0.1) shoulder(1.8, 3.6, 2.3, AX(0), g + 1.1, AZ(0), -6, 0.03);
  else if (t < T3 + 0.2) camAt(X(1.2, 6.5), g + 0.8, Z(1.2, 6.5), fx, fy + 1, fz, 10, -0.08);
  else if (t < T5) cam(fx, fy + 0.8, fz, Math.PI * 0.5 + orbit * 0.6, 6.2, 0.12 + 0.1 * Math.sin(t * 2), 12, 0.22 * Math.sin(t * 3));
  else if (t < T6) camAt(X(-1.6, 1.5), up(1.3), Z(-1.6, 1.5), fx, fy, fz, 8, 0.05);
  else cam(fx, ground(fx, fz) + 1.4, fz, Math.PI * 0.35, lerp(9, 15, easeOut(seg(T6, c.dur))), 0.18, 8, -0.04);
}
defineMove('harvest', 'Grim Waltz', harvest, 3.9, 16, 7);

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
// Dawnstring Bow: Rain of Dawn.

/**
 * Rain of Dawn. One arrow, drawn a long time and let go straight up. Where it stops, the sky opens: a wheel of light
 * over the whole fight, and out of it arrows without number. The last one down is the first one, come back.
 */
function dawnrain() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.95; // loosed
  const T2 = 1.4; // the sky opens
  const T3 = 1.75; // the rain
  const T4 = 3.3; // the last arrow
  const T5 = 3.55; // lands
  const SKY = 24;
  const R = 7.5;
  const N = 34;
  dusk(0.7, T5 + 0.4);
  blaze(clamp01(seg(0, 0.6)) * (1 - seg(T1, T1 + 0.3)));
  stand(c.px, c.pz);
  if (on(0)) {
    act('Ranged_Bow_Draw', T1, true);
    sound('charge', c.px, c.pz, 60, 0.8);
  }
  if (on(T1)) act('Ranged_Bow_Release', 0.5, true);
  if (t < T1) {
    prop(14, 'circle', st.p.x, ground(st.p.x, st.p.z) + 0.08, st.p.z, 2.6 * easeOut(seg(0, 0.4)), 0.9);
    beats(0.1, T1 - 0.05, 7, (i) => gather(X(0.8), up(0.95), Z(0.8), 3, 5, 0.3, i * 5));
  }
  // The one arrow, up; and the wheel it opens.
  if (t >= T1 && t < T2) {
    const k = easeOut(seg(T1, T2));
    propTo(0, 'arrow', lerp(X(0.8), c.ax, k), lerp(up(0.95), g + SKY, k), lerp(Z(0.8), c.az, k), c.ax, g + SKY + 6, c.az, 0.22, 1).h = 4.5;
  }
  if (on(T1)) {
    flash(0.25);
    shake(0.4);
    streak(X(0.8), up(0.95), Z(0.8), c.ax, g + SKY, c.az, 0.3, 0.5, c.core);
    sound('bow', c.px, c.pz, 60, 1);
  }
  if (t >= T2 && t < T5 + 0.3) {
    const a = easeOut(seg(T2, T2 + 0.3)) * (1 - seg(T5, T5 + 0.3));
    prop(15, 'circle', c.ax, g + SKY, c.az, 11 * easeOut(seg(T2, T2 + 0.35)), a);
  }
  if (on(T2)) {
    flare(c.ax, g + SKY, c.az, 14, 0.7, c.core);
    card({ tile: 'ring', x: c.ax, y: g + SKY, z: c.az, size: 2, grow: 12, life: 0.6, face: 'ground', hot: 1, color: c.core });
    light(c.ax, g + SKY - 3, c.az, 10, 50, 1.8, c.core);
    sound('shimmer', c.ax, c.az, 80, 1);
  }
  // The rain: each arrow from the wheel to the ground, somewhere in the fight (as often as not on somebody).
  const step = (T4 - T3) / N;
  const spot = (i: number) => {
    const v = i % 2 === 0 ? V(i >> 1) : undefined;
    const a = rnd(i, 3) * TAU;
    const r = Math.sqrt(rnd(i, 4)) * R;
    const x = v ? v.hx : c.ax + Math.sin(a) * r;
    const z = v ? v.hz : c.az + Math.cos(a) * r;
    return { v, x, z, y: ground(x, z) };
  };
  run(T3, step, N, 0.2, (i, k) => {
    const s = spot(i);
    const sxk = lerp(c.ax + (s.x - c.ax) * 0.7, s.x, k);
    const szk = lerp(c.az + (s.z - c.az) * 0.7, s.z, k);
    propTo(1 + (i % 12), 'arrow', sxk, lerp(g + SKY, s.y + 0.4, k), szk, s.x, s.y - 4, s.z, 0.34, 1).h = 6;
  });
  beats(T3 + 0.2, T4 + 0.2, N, (i) => {
    const s = spot(i);
    card({ tile: 'light', x: s.x, y: s.y + 5, z: s.z, size: 10, stretch: 0.2, life: 0.35, color: c.core, hot: 1, hold: 0.4 });
    card({ tile: 'cross', x: s.x, y: s.y + 0.6, z: s.z, size: 3.4, grow: 1.5, life: 0.22, color: c.core, hot: 1 });
    card({ book: 'blast', x: s.x, y: s.y + 0.9, z: s.z, size: 3, grow: 1.4, life: 0.35, hot: 0.9, rot: rnd(i, 5) * TAU });
    card({ tile: 'ring', x: s.x, y: s.y + 0.1, z: s.z, size: 0.8, grow: 6, life: 0.35, face: 'ground', hot: 0.9 });
    sparks(s.x, s.y + 0.3, s.z, 6, 6, { life: 0.4, size: 0.22, color: c.core, fadeTo: c.color, gravity: 6, drag: 2 });
    if (s.v) {
      chip(s.v, 0.028);
      actOn(s.v, i % 4 ? 'Hit_A' : 'Hit_B', 0.25);
    }
    shake(0.16);
    if (i % 3 === 0) sound('hit_spell', s.x, s.z, 80, 0.5);
  });
  if (t >= T3 && t < T5) pin();
  // The first one, come back: as wide as a tree.
  if (t >= T4 && t < T5 + 0.15) {
    const k = easeIn(seg(T4, T5));
    propTo(13, 'arrow', c.ax, lerp(g + SKY, g + 0.5, k), c.az, c.ax, g - 5, c.az, 0.9, 1 - seg(T5, T5 + 0.15)).h = 15;
    lines(0.8);
  }
  if (on(T5)) {
    wham(1.5, c.core);
    each((v) => {
      finish(v, 0.5);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 7, 6, 0.05);
    });
    boom(c.ax, g, c.az, 8, c.color, '#3a3424');
    pillar(c.ax, c.az, 4.5, 30, 0.8, c.core);
    shock(c.ax, c.az, 24, 0.5, 0, c.core);
    shock(c.ax, c.az, 34, 0.8, 0.08, c.color, 'ring');
    scorch(c.ax, c.az, 5);
    light(c.ax, g + 3, c.az, 11, 46, 1.4, c.core);
    sound('explosion', c.ax, c.az, 80, 1);
  }
  held(T5);

  // Low by the caster, the bow bent at the sky; up the arrow's road; high over the fight as it rains; and wide for the
  // last.
  if (t < T1) camAt(X(-2.2, 1.9), up(0.25), Z(-2.2, 1.9), X(0.6), up(1.05), Z(0.6), lerp(4, -4, seg(0, T1)), 0.07);
  else if (t < T3 - 0.05) camAt(X(-5, 3), g + 1.2, Z(-5, 3), c.ax, g + lerp(8, SKY, easeOut(seg(T1, T2))), c.az, 16, 0.04);
  else if (t < T4 + 0.05) cam(c.ax, g + 3, c.az, 2.5 + 0.7 * seg(T3, T4), lerp(19, 16, seg(T3, T4)), 0.5, 12, 0.03);
  else cam(c.ax, g + 4, c.az, 0.9, lerp(17, 19, easeOut(seg(T5, c.dur))), 0.12, 14, -0.04);
}
defineMove('dawnrain', 'Rain of Dawn', dawnrain, 4.7, 22, 8);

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
// Twin Fangs: Stillness.

/**
 * Stillness. The blades cross and the cold runs out along the ground: everyone it reaches stops, rimed white, between
 * one breath and the next. The caster is not there. Lines of light hang in the air where the knives went, more and
 * more of them, a web; then the caster is back where they began, the blades go away, and the breath is let out.
 */
function stillness() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.6; // the cold lands
  const T2 = 2.25; // back
  const T3 = 2.85; // let go
  const N = 20;
  dusk(0.75, T3 + 0.4, 0.4, '#03101e');
  blaze(clamp01(seg(0, 0.4)) * (1 - seg(T2, T2 + 0.3)));
  stand(c.px, c.pz, t >= T2 ? c.yaw + Math.PI : c.yaw);
  if (t >= T1 + 0.05 && t < T2) vanish();
  if (on(0)) {
    act('Block', T1, true);
    sound('cast_ice', c.px, c.pz, 60, 1);
  }
  if (on(T2)) act('Dualwield_Melee_Attack_Slice', 0.35, true);
  if (on(T3 - 0.15)) act('Interact', 0.5, true);
  // The cold: a ring out along the ground from the caster through all of them.
  if (on(0.15)) {
    card({ tile: 'thickRing', x: c.px, y: ground(c.px, c.pz) + 0.1, z: c.pz, size: 2, grow: 22, life: T1, face: 'ground', hot: 0.8, color: c.core });
    card({ tile: 'lattice', x: c.ax, y: g + 0.1, z: c.az, size: 20, grow: 1.05, life: T3 - 0.1, delay: T1 - 0.3, face: 'ground', hot: 0.3, alpha: 0.3, hold: 0.9 });
  }
  if (on(T1)) {
    frame(0.06, '#dff4ff');
    flash(0.3);
    each((v) => {
      v.iced = true;
      chip(v, 0.05);
      sparks(v.hx, v.hy + 1.2, v.hz, 8, 4, { life: 0.6, size: 0.25, color: '#ffffff', fadeTo: c.color, gravity: 4, drag: 2 });
    });
    card({ tile: 'trace', x: st.p.x, y: up(0.5), z: st.p.z, size: 3, stretch: 4, life: 0.25, face: 'yaw', yaw: c.yaw + Math.PI / 2, hot: 1 });
    sound('blink', c.px, c.pz, 60, 1);
  }
  if (t >= T1 && t < T3) pin();
  // The web: each cut a line of light from nowhere to nowhere through someone, and it stays.
  beats(T1 + 0.1, T2 - 0.15, N, (i) => {
    const v = V(i);
    const x = v ? v.hx : c.ax;
    const z = v ? v.hz : c.az;
    const y = (v ? v.hy : g) + 0.6 + rnd(i, 4) * 1.6;
    const a = rnd(i, 1) * Math.PI;
    const tilt = (rnd(i, 2) - 0.5) * 0.9;
    const L = 5 + rnd(i, 3) * 4;
    const life = T3 - st.t;
    // (Stood on edge across the line of sight of each cut: seen as a hair of light from anywhere.)
    for (const turn of [0, Math.PI / 2]) card({ tile: 'trace', x, y, z, size: 0.5, stretch: L * 2.4, life, face: turn ? 'yaw' : 'ground', yaw: a, rot: turn ? tilt : a, color: i % 3 ? c.color : c.core, hot: 1, hold: 0.94 });
    streak(x - Math.sin(a) * L, y - tilt * L, z - Math.cos(a) * L, x + Math.sin(a) * L, y + tilt * L, z + Math.cos(a) * L, 0.16, 0.25, c.core);
    // Where the caster was, for an instant, at each end of it.
    card({ tile: 'glint', x: x + Math.sin(a) * L, y: y + tilt * L, z: z + Math.cos(a) * L, size: 2.2, grow: 0.4, life: 0.25, hot: 1, color: c.core, spin: 9 });
    if (v) chip(v, 0.014);
    shake(0.12);
    if (i % 2 === 0) sound('swing', x, z, 80, 0.6);
  }, 0.8);
  if (on(T3)) {
    crater(c.ax, c.az, 7.5);
    wham(1.3, '#dff4ff');
    each((v, i) => {
      finish(v, 0.67);
      const y = midY(v);
      for (let k = 0; k < 4; k++) slashAt(vx(v), y + (rnd(k, i) - 0.5) * 1.4, vz(v), 3.6, rnd(k, i + 5) * Math.PI, k % 2 ? c.core : c.color);
      hitFx(vx(v), y, vz(v), 3);
      sparks(vx(v), y, vz(v), 22, 9, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 12, drag: 0.8 });
      fling(v, c.ax, c.az, 3 + (i % 3), 5, 0.08);
    });
    shock(c.ax, c.az, 26, 0.6, 0, c.core);
    card({ tile: 'cross', x: c.ax, y: g + 2, z: c.az, size: 14, grow: 1.3, life: 0.3, hot: 1, color: '#ffffff' });
    light(c.ax, g + 2, c.az, 9, 40, 1.2, c.core);
    sound('finisher', c.ax, c.az, 80, 1);
    sound('cast_ice', c.ax, c.az, 80, 1);
  }
  slow(t < T1 ? 0.08 : t < T3 ? 0 : lerp(0.12, 0.55, seg(T3 + 0.3, c.dur)));

  // Close on the crossed blades; high over the web as it's drawn, turning slowly; over the caster's shoulder, back to
  // them all; and wide as it lets go.
  if (t < T1) onMe(0.3, lerp(2.5, 2.1, seg(0, T1)), -0.04, -6, -0.05, 0.62);
  else if (t < T2) cam(c.ax, g + 1.6, c.az, 2.4 + 1.1 * seg(T1, T2), lerp(15, 12.5, seg(T1, T2)), lerp(0.75, 0.5, seg(T1, T2)), 8, 0.05);
  else if (t < T3) camAt(X(-2.4, 1.1), up(0.85), Z(-2.4, 1.1), c.ax, g + 1.2, c.az, lerp(-2, -7, seg(T2, T3)), 0.06);
  else cam(c.ax, g + 1.6, c.az, 2.2, lerp(11, 16, easeOut(seg(T3, c.dur))), 0.2, 8, -0.04);
}
defineMove('stillness', 'Stillness', stillness, 3.9, 16, 7);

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
