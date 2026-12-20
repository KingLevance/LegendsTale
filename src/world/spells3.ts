/* The third book: spells after reference clips the player sent. Staged like the rest (see spells.ts and spells2.ts,
   whose phrases these borrow): cast in the thick of the fight, nothing stops, and the camera is yours.

   - Rend Reality: a cut that hangs in the air and opens, the world round it cracks like glass, and shatters.
   - Genesis: two motes over a well of gravity fall into each other; a violet blast turns to gold, a star stands in the
     sky, bursts, and gold comes down out of it all over the field.
   - Crescent Gale: one clean cut of wind that wraps round its mark, and round again. */
import { beats, card, crater, defineAct, during, dusk, easeIn, easeOut, flash, frame, ground, lerp, light, lines, on, prop, propTo, punch, rnd, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, floor, kick, mark, motes, ringOut, smoke, wham } from './spells';

const TAU = Math.PI * 2;
const pw = () => st.c.pow ?? 0;
/** The spell's heart keeps to whoever it was cast at until `until`. */
function follow(until: number) {
  const u = mark();
  if (u && st.t < until) {
    st.c.ax = u.x;
    st.c.az = u.z;
  }
  st.c.ay = ground(st.c.ax, st.c.az);
}
const glow = (x: number, y: number, z: number, power: number, reach: number, color = st.c.color) => light(x, y, z, power, reach, 0.1, color);

// ---------------------------------------------------------------------------------------------------------------------
// Rend Reality (shadow, in a demon's red).

const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';

defineAct('riftrend', 3.4, () => {
  const c = st.c;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  follow(0.35);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 14;
  const T1 = 0.35; // the cut hangs in the air
  const T2 = 1.0; // it opens
  const T3 = 1.7; // the world cracks
  const T4 = 2.35; // and shatters
  const H = 3.2;
  const across = c.yaw + Math.PI / 2;
  const sx = Math.sin(across);
  const sz = Math.cos(across);
  const L = r * 0.9;
  if (on(0)) {
    casting(1.3, 'heptagram');
    kick(1.2);
    sound('swing_heavy', st.p.x, st.p.z, 70, 1);
  }
  dusk(0.85 * sm(seg(T1, T3)) * (1 - seg(T4 + 0.3, T4 + 0.9)), '#1a0004');
  // The cut: a line of light thrown across them, left hanging in the air.
  if (on(T1)) {
    streak(x - sx * L, y + H - 0.8, z - sz * L, x + sx * L, y + H + 0.8, z + sz * L, 0.35, T2 - T1 + 0.1, BLOOD_CORE);
    frame(0.04, '#000000');
    shake(0.4);
    lines(0.6);
    sound('slam', x, z, 80, 0.6);
  }
  // It opens: an eye of red light along the cut, wider and wider, and through it the dark.
  if (during(T2 - 0.1, T4)) {
    const k = easeOut(seg(T2 - 0.1, T3));
    card({ tile: 'light', x, y: y + H, z, size: L * 2.2, stretch: 0.05 + 0.25 * k, life: 0.06, face: 'yaw', yaw: c.yaw, rot: 0.15, hot: 1, color: BLOOD });
    card({ tile: 'trace', x, y: y + H, z, size: L * 0.9, stretch: 4.5, life: 0.06, face: 'yaw', yaw: c.yaw, rot: 0.15, hot: 1, color: BLOOD_CORE });
    prop(0, 'void', x, y + H, z, 0.6 + 2.4 * k, 1, BLOOD);
    glow(x, y + H, z, 4 + 4 * k, r * 2, BLOOD);
    // Whoever is near is drawn toward the tear.
    if (st.t < T4) for (const u of st.kit.foes(x, z, r)) st.kit.pull(u, x, z, 0.06);
  }
  if (on(T2)) {
    sound('portal_open', x, z, 100, 1);
    sound('rumble', x, z, 100, 0.8);
  }
  beats(T2, T3, 5, (i) => {
    for (const u of st.kit.foes(x, z, r * 0.6)) st.kit.hurt(u, pw() * 0.04, false);
    sparks(x, y + H, z, 10, 6, { life: 0.7, size: 0.28, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -3, drag: 1.2, spread: L * 0.5 });
    if (i % 2 === 0) shake(0.15);
  });
  // The world cracks: lines of red running out from the tear through the air and over the ground.
  beats(T3, T4, 6, (i) => {
    const a = rnd(i, 3) * TAU;
    const d = r * (0.3 + rnd(i, 4) * 0.6);
    card({ tile: 'crackle', x: x + Math.sin(a) * d * 0.4, y: y + H + (rnd(i, 5) - 0.5) * 3, z: z + Math.cos(a) * d * 0.4, size: r * (0.7 + 0.4 * rnd(i, 6)), grow: 1.2, life: T4 - st.t + 0.15, face: 'yaw', yaw: c.yaw, rot: a, hot: 1, color: BLOOD, hold: 0.9 });
    floor('crackle', x + Math.sin(a) * d * 0.5, z + Math.cos(a) * d * 0.5, r * 1.2, T4 - st.t + 0.2, { rot: a, hot: 1, color: BLOOD, hold: 0.9 });
    shake(0.2 + i * 0.05);
    sound('block', x, z, 90, 0.5);
  });
  // It shatters: everything inside it breaks like glass, and the pieces are thrown out.
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.75, 1.9);
    st.kit.stop(0.1);
    crater(x, z, r * 0.55);
    frame(0.07, '#ffffff');
    flash(0.6 * k);
    wham(1.4 * k);
    punch(k);
    card({ tile: 'flare', x, y: y + H, z, size: r * 4, grow: 1.4, life: 0.32, hot: 1, color: BLOOD_CORE });
    card({ tile: 'impact', x, y: y + H, z, size: r * 2.4, grow: 1.6, life: 0.45, face: 'yaw', yaw: c.yaw, hot: 1, color: BLOOD });
    card({ tile: 'debris', x, y: y + H, z, size: r * 2, grow: 2, life: 0.7, face: 'yaw', yaw: c.yaw, hot: 0.8, color: BLOOD });
    for (let i = 0; i < 3; i++) sparks(x, y + H, z, 40, 14 + i * 7, { life: 1.1, size: 0.45 - i * 0.08, color: i ? BLOOD : '#ffffff', fadeTo: '#2a0006', gravity: 10, drag: 0.6, spread: L * 0.4 });
    ringOut(x, z, 3, r * 4, 0.6, { hot: 1, color: BLOOD });
    ringOut(x, z, 2, r * 3, 0.9, { tile: 'puffRing', smoke: true, delay: 0.08, color: '#2a0a0e', alpha: 0.7 });
    smoke(x, y + 2, z, r, 8, 2.6, 5, '#2a0a0e');
    light(x, y + 3, z, 14, r * 6, 1, BLOOD);
    sound('explosion', x, z, 120, 1);
    sound('finisher', x, z, 120, 1);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light: violet that turns to gold).

const VIOLET = '#a06aff';
const VIOLET_CORE = '#efe2ff';
const GOLD = '#ffc24a';
const GOLD_CORE = '#fff4c8';

defineAct('genesis', 5.2, () => {
  const c = st.c;
  follow(0.6);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 18;
  const T1 = 1.3; // they meet
  const T2 = 1.9; // violet to gold
  const T3 = 2.6; // a star stands in the sky
  const T4 = 3.1; // it bursts
  const T5 = 3.3; // and the gold comes down
  const H = 6;
  const SKY = 34;
  if (on(0)) {
    casting(1.6, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 1);
    sound('gather', x, z, 90, 0.8);
  }
  dusk(0.55 * sm(seg(0, 0.6)) * (1 - seg(T5 + 1.2, T5 + 1.9)), '#06041a');
  // A well of gravity on the ground, and two motes going round each other over it, closer and closer.
  if (st.t < T1) {
    const k = seg(0, T1);
    const spin = st.t * (3 + 9 * k * k);
    const d = 3.2 * (1 - easeIn(k));
    for (let i = 0; i < 2; i++) {
      const a = spin + i * Math.PI;
      prop(i, 'orb', x + Math.sin(a) * d, y + H + Math.cos(a * 0.5) * 0.4, z + Math.cos(a) * d, 0.9 + 0.5 * k, 1, VIOLET);
    }
    prop(2, 'circle', x, y + 0.1, z, r * 0.45 * easeOut(seg(0, 0.4)), 0.8, VIOLET);
    glow(x, y + H, z, 3 + 4 * k, r, VIOLET);
    for (const u of st.kit.foes(x, z, r * 0.8)) st.kit.pull(u, x, z, 0.05 + 0.08 * k);
  }
  beats(0.1, T1, 6, (i) => {
    floor('swirl', x, z, r * 0.9, 0.5, { grow: 0.6, spin: -6, alpha: 0.7, color: VIOLET, rot: i });
    motes(x, z, r * 0.7, 5, i * 9, VIOLET_CORE, 5);
  });
  // They meet: a flash of violet and white, two great lenses of it crossed.
  if (on(T1)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r * 0.6, pw() * 0.35, 1.2);
    frame(0.05, VIOLET_CORE);
    flash(0.6 * k);
    shake(0.6 * k);
    card({ tile: 'light', x, y: y + H, z, size: r * 2.2, stretch: 0.55, grow: 1.3, life: 0.5, rot: 0.7, hot: 1, color: VIOLET });
    card({ tile: 'light', x, y: y + H, z, size: r * 2.2, stretch: 0.55, grow: 1.3, life: 0.5, rot: -0.7, hot: 1, color: VIOLET });
    card({ tile: 'flare', x, y: y + H, z, size: r * 2, grow: 1.3, life: 0.3, hot: 1, color: '#ffffff' });
    sound('explosion', x, z, 110, 0.8);
  }
  // The cloud of it, violet, burning through to gold.
  if (during(T1, T3 + 0.4)) {
    const gold = sm(seg(T1 + 0.3, T2 + 0.2));
    const col = gold > 0.5 ? GOLD : VIOLET;
    beats(T1 + 0.05, T3, 8, (i) => {
      for (let j = 0; j < 3; j++) {
        const a = rnd(i, j) * TAU;
        card({ tile: 'puff', x: x + Math.sin(a) * r * 0.25, y: y + H + (rnd(i, j + 5) - 0.5) * 2, z: z + Math.cos(a) * r * 0.25, size: r * 0.5, grow: 1.6, life: 0.8, hot: 0.9, color: col, body: 0.5 });
      }
      sparks(x, y + H, z, 10, 6, { life: 0.8, size: 0.3, color: gold > 0.5 ? GOLD_CORE : VIOLET_CORE, fadeTo: col, drag: 1.5, spread: r * 0.3 });
    });
  }
  // Gold: a column of it down into the ground, and a star cross across the whole field.
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r * 0.8, pw() * 0.3, 1.6);
    wham(1.1 * k);
    card({ tile: 'cross', x, y: y + 1, z, size: r * 3.2, grow: 1.3, life: 0.6, hot: 1, color: GOLD });
    card({ tile: 'flare', x, y: y + 1, z, size: r * 2.4, grow: 1.4, life: 0.35, hot: 1, color: GOLD_CORE });
    floor('impact', x, z, r * 1.4, 0.45, { grow: 1.8, hot: 1, color: GOLD });
    ringOut(x, z, 3, r * 3.5, 0.6, { hot: 1, color: GOLD });
    light(x, y + 3, z, 12, r * 4, 0.9, GOLD);
    sound('slam', x, z, 110, 1);
  }
  if (during(T2, T2 + 0.6)) prop(3, 'pillar', x, y, z, 1.4 * (1 - seg(T2 + 0.3, T2 + 0.6)), 1 - seg(T2 + 0.35, T2 + 0.6), GOLD).h = H + 2;
  // A star stands in the sky over the field, and bursts like a firework.
  const sy = y + SKY;
  if (during(T3, T4)) {
    const k = seg(T3, T4);
    card({ tile: 'star', x, y: sy, z, size: 2 + 4 * k, life: 0.06, rot: st.t * 2, hot: 1, color: GOLD_CORE });
    glow(x, sy, z, 3 + 5 * k, 40, GOLD);
  }
  if (on(T3)) sound('shimmer', x, z, 120, 1);
  if (on(T4)) {
    card({ tile: 'star', x, y: sy, z, size: 16, grow: 1.6, life: 0.4, hot: 1, color: GOLD_CORE });
    sparks(x, sy, z, 90, 26, { life: 1.4, size: 0.4, color: GOLD_CORE, fadeTo: GOLD, gravity: 6, drag: 0.4 }, true);
    flash(0.3);
    sound('explosion', x, z, 140, 0.7);
  }
  // The gold comes down: falling stars all over the field, each landing on somebody or near them.
  const N = 14;
  const foes = st.kit.foes(x, z, r);
  for (let i = 0; i < N; i++) {
    const t0 = T5 + i * 0.1;
    const land = t0 + 0.32;
    const u = foes.length && i % 3 !== 2 ? foes[i % foes.length] : null;
    const a = rnd(i, 21) * TAU;
    const d = Math.sqrt(rnd(i, 22)) * r;
    const fx = i < c.mem.length / 2 ? c.mem[i * 2] : u ? u.x : x + Math.sin(a) * d;
    const fz = i < c.mem.length / 2 ? c.mem[i * 2 + 1] : u ? u.z : z + Math.cos(a) * d;
    if (on(t0)) {
      // (Where it lands is chosen as it falls, and kept.)
      c.mem[i * 2] = fx;
      c.mem[i * 2 + 1] = fz;
    }
    const fy = ground(fx, fz);
    if (during(t0, land)) {
      const k = easeIn(seg(t0, land));
      const hx = x + (rnd(i, 23) - 0.5) * 12;
      const hz = z + (rnd(i, 24) - 0.5) * 12;
      propTo(4 + (i % 10), 'comet', lerp(hx, fx, k), lerp(sy, fy, k), lerp(hz, fz, k), fx, fy, fz, 0.9, 1, GOLD);
    }
    if (on(land)) {
      st.kit.blast(fx, fy + 0.4, fz, 4, pw() * 0.09, 0.8);
      card({ tile: 'flare', x: fx, y: fy + 1, z: fz, size: 7, grow: 1.4, life: 0.25, hot: 1, color: GOLD_CORE });
      card({ tile: 'cross', x: fx, y: fy + 1, z: fz, size: 6, grow: 1.3, life: 0.3, hot: 1, color: GOLD });
      floor('impact', fx, fz, 4, 0.35, { grow: 1.7, hot: 1, color: GOLD });
      sparks(fx, fy + 0.5, fz, 14, 8, { life: 0.6, size: 0.3, color: GOLD_CORE, fadeTo: GOLD, gravity: 10, drag: 1 });
      shake(0.25 * felt(fx, fz));
      if (i % 2 === 0) sound('explosion', fx, fz, 80, 0.5);
    }
  }
  if (on(T5 + N * 0.1 + 0.3)) {
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.15, 1.4);
    crater(x, z, r * 0.5);
    wham(1.2 * felt(x, z));
    card({ tile: 'flare', x, y: y + 2, z, size: r * 3, grow: 1.3, life: 0.3, hot: 1, color: GOLD_CORE });
    sound('finisher', x, z, 120, 1);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Crescent Gale (wind).

defineAct('galecrescent', 1.1, () => {
  const c = st.c;
  follow(0.15);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 4;
  if (on(0)) {
    kick(1);
    sound('swing', st.p.x, st.p.z, 60, 1);
  }
  // Twice round: a crescent of wind laid round them, turning fast, dust thrown off it, and a cut.
  for (let i = 0; i < 2; i++) {
    const t0 = 0.12 + i * 0.36;
    if (!on(t0)) continue;
    const rot = rnd(i, c.key) * TAU;
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.5, 0.6, true);
    for (const u of st.kit.foes(x, z, r)) st.kit.stun(u, 0.3);
    card({ tile: 'crescent', x, y: y + 1, z, size: r * 1.6, grow: 1.25, life: 0.34, face: 'ground', rot, spin: 16, hot: 1, hold: 0.35 });
    card({ tile: 'crescent', x, y: y + 1.3, z, size: r * 1.25, grow: 1.35, life: 0.3, face: 'ground', rot: rot + 2.4, spin: 20, hot: 1, color: c.core });
    card({ tile: 'twirl', x, y: y + 1.1, z, size: r * 1.5, grow: 1.3, life: 0.3, rot, spin: -10, hot: 0.9 });
    card({ tile: 'crescent', x, y: y + 1.1, z, size: r * 1.4, stretch: 1.5, grow: 1.2, life: 0.22, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: i ? -0.5 : 0.5, hot: 1, hold: 0.3 });
    card({ tile: 'puffRing', x, y: y + 0.15, z, size: r * 0.6, grow: 3, life: 0.6, face: 'ground', smoke: true, color: '#b9c4b0', alpha: 0.6 });
    sparks(x, y + 1, z, 16, 9, { life: 0.4, size: 0.24, color: c.core, fadeTo: c.color, drag: 3 }, true);
    shake(0.25 * felt(x, z));
    sound(i ? 'swing_heavy' : 'swing', x, z, 60, 0.9);
    sound('hit_magic', x, z, 60, 0.6);
  }
});
