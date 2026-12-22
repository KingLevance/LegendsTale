/* The three newest arms: a drum, a mirror and a puppeteer's strings. All of what each does is here: its chain
   (`arm.<kind><step>`), its heavy blow, and its blows from the air and out of a blink. See arms.ts and arms2.ts for how
   the rest are done, and sim.ts for the rules behind them: `rouse` (your soldiers hearing the drum), `guarded` (what
   strikes the mirror goes into it) and `string` (one of theirs, for a while, one of yours). */
import { arcFx, ax, az, chest, hy, impact, loose, pw, struck, swish } from './arms';
import { beats, bolt, card, clamp01, defineAct, during, easeIn, easeOut, flash, ground, lerp, light, lines, on, propTo, punch, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { floor, mark, motes, ringOut, smoke } from './spells';

const TAU = Math.PI * 2;
const lvl = () => st.c.rad ?? 1;
function thud(k: number) {
  st.kit.stop(0.04 + 0.05 * k);
  shake(0.35 + 0.5 * k);
  punch(0.25 + 0.4 * k);
  if (k > 0.98) lines(0.45);
}

// ---------------------------------------------------------------------------------------------------------------------
// War Drum: every beat goes out through the ground in a ring that throws whoever it reaches, and rouses your own.

/** One beat, from (x,z): felt `r` round it, and heard further than that. */
function beat(x: number, z: number, r: number, mult: number, big: number, toss = 0) {
  const c = st.c;
  const y = ground(x, z);
  const hit = st.kit.blast(x, y + 0.4, z, r, pw() * mult, toss, true);
  for (const u of hit) {
    st.kit.stun(u, 0.15 + 0.2 * big);
    st.kit.shove(u, x, z, 0.4 + 0.5 * big);
    impact(u.x, chest(u), u.z, 0.8 + 0.3 * big);
  }
  // The skin's own marks, going out over the ground.
  ringOut(x, z, 1, r * 2.1, 0.32 + 0.08 * big);
  floor('ripples', x, z, 1.2, 0.4 + 0.1 * big, { grow: r * 1.6, alpha: 0.8 });
  floor('puffRing', x, z, 1.6, 0.6, { grow: r * 1.1, color: '#c9b08a', alpha: 0.5, hot: 0 });
  for (let i = 0; i < 8 + 6 * big; i++) {
    const a = rnd(i, c.key) * TAU;
    const d = r * (0.35 + 0.6 * rnd(i, c.key + 1));
    const px = x + Math.sin(a) * d;
    const pz = z + Math.cos(a) * d;
    // (Everything loose on the ground jumps.)
    card({ tile: 'debris', x: px, y: ground(px, pz) + 0.1, z: pz, size: 0.3 + 0.35 * rnd(i, 3) * big, life: 0.45, delay: d * 0.02, vy: 1.6 + 1.6 * big, hot: 0.1, color: '#9a7a52' });
  }
  for (const u of st.kit.rouse(9 + r, 4)) {
    card({ tile: 'light', x: u.x, y: u.y + 0.1, z: u.z, size: 1.1, tall: 2, life: 0.4, delay: 0.1, face: 'stand', hot: 0.7, alpha: 0.8 });
    card({ tile: 'glint', x: u.x, y: u.y + 2.3 * u.def.scale, z: u.z, size: 0.9, grow: 1.5, life: 0.35, delay: 0.1, hot: 1, color: c.core });
  }
  light(x, y + 1.2, z, 3 + 2 * big, 8 + r, 0.2);
  sound(big > 1.2 ? 'boom' : 'drum', x, z, 70, 0.6 + 0.3 * big);
  if (big > 1.2) sound('drum', x, z, 80, 1);
  shake(0.14 + 0.2 * big);
  return hit;
}
/** The note itself, up off the skin. */
function note(k: number) {
  const x = ax(0.55);
  const z = az(0.55);
  card({ tile: 'ripples', x, y: hy(0.95), z, size: 0.5 * k, grow: 3.4, life: 0.26, face: 'ground', hot: 1, color: st.c.core });
  card({ tile: 'flare', x, y: hy(1.05), z, size: 1.5 * k, grow: 1.4, life: 0.14, hot: 1 });
}
const tapAct = () => {
  if (!on(0.12)) return;
  note(1);
  const hit = beat(ax(1.1), az(1.1), 5, 0.95, 0.6);
  if (hit.length) st.kit.stop(0.03);
};
defineAct('arm.drum0', 0.45, tapAct);
defineAct('arm.drum1', 0.45, tapAct);
defineAct('arm.drum2', 0.8, () => {
  if (on(0)) swish(true);
  if (!on(0.26)) return;
  note(2);
  beat(ax(1.1), az(1.1), 7.5, 1.7, 1.3, 0.5);
  scorch(ax(1.1), az(1.1), 1.4);
  thud(0.5);
});
// Wound up: a roll, and the last of it goes out in three waves, each wider.
defineAct('heavy.drum', 1.1, () => {
  const k = lvl();
  const c = st.c;
  if (on(0.12)) {
    c.mem[0] = ax(1.2);
    c.mem[1] = az(1.2);
    note(2.6);
    flash(0.06 * k);
    thud(k);
  }
  for (let i = 0; i < 3; i++) if (on(0.12 + i * 0.17)) {
    beat(c.mem[0], c.mem[1], 4.5 + (2 + 1.6 * k) * i, [3.2, 2, 1.6][i], 1.4, i === 2 && k > 0.6 ? 0.8 : 0);
    if (i < 2) floor('crackle', c.mem[0], c.mem[1], 5 + 4 * i, 0.7, { grow: 1.3, rot: i });
  }
  if (on(0.14)) {
    // The horn call that goes with it: a banner of light over everyone who heard.
    for (const u of st.kit.rouse(14 + 8 * k, 5 + 4 * k)) motes(u.x, u.z, 0.6, 4, u.uid, c.color, 5);
    card({ tile: 'column', x: c.mem[0], y: ground(c.mem[0], c.mem[1]) - 0.2, z: c.mem[1], size: 3 + 2 * k, tall: 4, life: 0.5, face: 'stand', hot: 0.9, hold: 0.3 });
  }
});
defineAct('air.drum', 0.9, () => {
  if (!on(0)) return;
  const x = ax(0.8);
  const z = az(0.8);
  note(2.4);
  beat(x, z, 7, 3.4, 1.6, 1);
  st.kit.dig(x, z, 2.6);
  smoke(x, ground(x, z) + 0.3, z, 3, 6, 1, st.c.key, '#6b5a48');
  thud(0.8);
});
defineAct('dash.drum', 0.5, () => {
  if (!on(0.1)) return;
  note(1.6);
  for (const u of beat(ax(1.4), az(1.4), 4.6, 2.6, 1)) st.kit.stun(u, 0.8);
  thud(0.4);
});

// ---------------------------------------------------------------------------------------------------------------------
// Dawnglass Mirror: a blow with its face, one with its edge, and then the dawn let out of it. Held up, it drinks what
// strikes it (`st.c.count`, when it's let go: how much).

/** Where its face is, and a glint across it. */
const glassAt = (d = 0.9) => ({ x: ax(d, 0.15), y: hy(1.35), z: az(d, 0.15) });
function glintAct(k: number) {
  const m = glassAt();
  card({ tile: 'cross', x: m.x, y: m.y, z: m.z, size: 2.6 * k, grow: 1.5, life: 0.18, hot: 1, color: '#ffffff' });
  card({ tile: 'flare', x: m.x, y: m.y, z: m.z, size: 2.8 * k, grow: 1.4, life: 0.2, hot: 1 });
  light(m.x, m.y, m.z, 3 * k, 9, 0.18);
}
defineAct('arm.mirror0', 0.42, () => {
  if (on(0)) swish();
  // A great round of light driven out ahead of the bash.
  if (during(0.06, 0.3)) {
    const k = seg(0.06, 0.3);
    const d = lerp(1, 3.6, easeOut(k));
    propTo(0, 'glass', ax(d), hy(1.3), az(d), ax(d + 4), hy(1.3), az(d + 4), 2.4 + 0.8 * k, 0.75 * (1 - k * k)).k = 0.5 + 0.5 * k;
  }
  if (!on(0.12)) return;
  glintAct(1);
  for (const u of struck(3.6, 1, 1.15, { push: 1.2, size: 1.2 })) st.kit.stun(u, 0.3);
  card({ tile: 'shock', ...glassAt(1.6), size: 1.6, grow: 2.6, life: 0.22, face: 'yaw', yaw: st.p.yaw, hot: 1 });
  sound('block', st.p.x, st.p.z, 40, 0.6);
});
defineAct('arm.mirror1', 0.42, () => {
  if (on(0)) swish();
  arcFx(0, 0.05, 0.3, 4.6, 6.5, 1.25, 0.08);
  if (!on(0.12)) return;
  struck(4.6, 1.5, 1.1, { size: 1.1 });
  glintAct(0.8);
});
/** Light out of the mirror's face: `L` long, `w` across, hurting along it `n` times over what's between `t0` and `t1`. */
function shaft(t0: number, t1: number, L: number, w: number, n: number, mult: number, flat = 0) {
  if (st.t < t0 || st.t > t1 + 0.14) return;
  const u = mark();
  const m = glassAt();
  const far = u ? Math.max(4, Math.hypot(u.x - m.x, u.z - m.z)) : L;
  const drop = u ? chest(u) - m.y : -0.4;
  const grow = easeOut(seg(t0, t0 + 0.06)) * (1 - easeIn(seg(t1, t1 + 0.14)));
  const wide = w * grow * (1 + 0.08 * Math.sin(st.t * 80));
  propTo(1, 'beam', m.x, m.y, m.z, ax(L), m.y + Math.max(-1.4, (drop / far) * L), az(L), wide, 0.95);
  beats(t0, t1, n, () => {
    for (const v of st.kit.sweep(st.p.x, st.p.z, st.p.yaw, L, 0.24 + w * 0.06, (pw() * mult + flat) / n)) {
      impact(v.x, chest(v), v.z, 0.9 + 0.3 * w);
      st.kit.shove(v, st.p.x, st.p.z, 0.4);
    }
    light(m.x, m.y, m.z, 5, 14, 0.12);
    shake(0.12 + 0.1 * w);
  });
}
defineAct('arm.mirror2', 0.8, () => {
  if (on(0.1)) glintAct(1.4);
  if (on(0.16)) card({ tile: 'compass', ...glassAt(1.1), size: 2.6, grow: 1.3, life: 0.4, face: 'yaw', yaw: st.p.yaw, spin: 3, hot: 1 });
  if (on(0.16)) sound('cast_light', st.p.x, st.p.z, 50, 0.8);
  shaft(0.16, 0.5, 15, 0.7, 4, 2.2);
});
/** Something goes into it. */
defineAct('mirror.catch', 0.45, () => {
  if (!on(0)) return;
  const c = st.c;
  const d = Math.hypot(c.ax - st.p.x, c.az - st.p.z) || 1;
  const m = glassAt(0.85);
  const x = lerp(m.x, st.p.x + ((c.ax - st.p.x) / d) * 0.9, 0.3);
  const z = lerp(m.z, st.p.z + ((c.az - st.p.z) / d) * 0.9, 0.3);
  // (Rings going in, not out.)
  for (let i = 0; i < 2; i++) card({ tile: 'ripples', x, y: m.y, z, size: 2.4 - i * 0.6, grow: 0.15, life: 0.26, delay: i * 0.06, face: 'yaw', yaw: st.p.yaw, hot: 1 });
  card({ tile: 'cross', x, y: m.y, z, size: 1.8, grow: 1.3, life: 0.14, hot: 1, color: '#ffffff' });
  for (let i = 0; i < 6; i++) {
    const a = rnd(i, c.key) * TAU;
    card({ tile: 'glint', x: x + Math.cos(st.p.yaw) * Math.sin(a) * 1.3, y: m.y + Math.cos(a) * 1.3, z: z - Math.sin(st.p.yaw) * Math.sin(a) * 1.3, size: 0.5, grow: 0.4, life: 0.24, hot: 1, vx: (-Math.cos(st.p.yaw) * Math.sin(a) * 1.3) / 0.24, vy: (-Math.cos(a) * 1.3) / 0.24, vz: (Math.sin(st.p.yaw) * Math.sin(a) * 1.3) / 0.24 });
  }
  sound('block', x, z, 40, 0.8);
  sound('shimmer', x, z, 30, 0.35);
  shake(0.12);
});
defineAct('heavy.mirror', 1.1, () => {
  const k = lvl();
  const owed = st.c.count ?? 0;
  // (The more there is in it to give back, the wider it comes.)
  const full = clamp01(owed / (pw() * 10 + 1));
  if (on(0.08)) {
    glintAct(2 + full);
    sound('cast_light', st.p.x, st.p.z, 70, 1);
    if (full > 0.2) sound('explosion', st.p.x, st.p.z, 70, 0.8);
    flash(0.08 + 0.2 * full);
    ringOut(st.p.x, st.p.z, 1.5, 7 + 6 * full, 0.35);
    card({ tile: 'compass', ...glassAt(1.1), size: 3 + 1.5 * k + 2 * full, grow: 1.4, life: 0.6, face: 'yaw', yaw: st.p.yaw, spin: 4, hot: 1 });
    thud(Math.max(k, full));
  }
  shaft(0.1, 0.6 + 0.2 * full, 16 + 10 * k + 6 * full, 0.55 + 0.35 * k + 0.9 * full, 5, 6, owed * 1.6);
  if (on(0.62)) {
    const g = ax(12);
    motes(g, az(12), 3, 8 + Math.round(14 * full), st.c.key, st.c.color, 4);
  }
});
defineAct('air.mirror', 0.9, () => {
  // Down on its face: the light goes out flat, all round.
  if (!on(0)) return;
  const { x, z } = st.p;
  const y = ground(x, z);
  for (const u of st.kit.blast(x, y + 0.4, z, 6, pw() * 3.4, 0.9)) {
    st.kit.stun(u, 0.9);
    impact(u.x, chest(u), u.z, 1.3);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + st.p.yaw;
    streak(x, y + 0.5, z, x + Math.sin(a) * 7, y + 0.6, z + Math.cos(a) * 7, 0.22, 0.28);
  }
  floor('compass', x, z, 5, 0.6, { grow: 1.8, spin: 3, hot: 1 });
  card({ tile: 'column', x, y: y - 0.2, z, size: 3, tall: 5, life: 0.4, face: 'stand', hot: 1, hold: 0.3 });
  ringOut(x, z, 1.5, 13, 0.4);
  sound('cast_light', x, z, 60, 0.9);
  sound('slam', x, z, 60, 0.7);
  thud(0.7);
});
defineAct('dash.mirror', 0.5, () => {
  if (on(0)) swish(true);
  if (during(0, 0.26)) propTo(0, 'glass', ax(1.6), hy(1.25), az(1.6), ax(6), hy(1.25), az(6), 3.2, 0.7 * (1 - seg(0.1, 0.26))).k = 0.6;
  if (!on(0.1)) return;
  for (const u of struck(4, 1.1, 2.8, { push: 4, size: 1.8, toss: 5 })) st.kit.stun(u, 0.9);
  glintAct(2);
  thud(0.5);
});

// ---------------------------------------------------------------------------------------------------------------------
// Puppet Strings: a cut across with the threads of one hand, then of both; then they catch, and drag what they caught
// together. Wound up, they're tied on: and whoever is on the end of them fights for you.

const THREAD = '#ff5d8f';
const PALE = '#ffe3ec';
const pink = () => {
  st.c.color = THREAD;
  st.c.core = PALE;
};
/** Five threads swept across ahead of you: from the hand on `side`, `L` long, from one side round to the other. */
function rake(t0: number, t1: number, side: number, L: number, slot: number) {
  if (!during(t0, t1)) return;
  const k = easeOut(seg(t0, t0 + (t1 - t0) * 0.6));
  const a = 1 - easeIn(seg(t0 + (t1 - t0) * 0.55, t1));
  const from = { x: ax(0.5, side), y: hy(1.4), z: az(0.5, side) };
  for (let i = 0; i < 5; i++) {
    const w = st.p.yaw + side * 2.4 * lerp(1.1, -1.1, k) * 0.9 - side * (i - 2) * 0.12;
    const l = L * (0.82 + 0.06 * i);
    propTo(slot + i, 'beam', from.x, from.y, from.z, st.p.x + Math.sin(w) * l, hy(0.7 + 0.32 * i), st.p.z + Math.cos(w) * l, 0.045, a).m = 2;
  }
}
/** The cut they leave in the air. */
function slit(side: number, L: number, y: number, tip: number) {
  streak(ax(L * 0.55, -side * L * 0.6), hy(y - tip), az(L * 0.55, -side * L * 0.6), ax(L * 0.75, side * L * 0.6), hy(y + tip), az(L * 0.75, side * L * 0.6), 0.045, 0.2, THREAD);
}
defineAct('arm.strings0', 0.45, () => {
  pink();
  if (on(0)) swish();
  rake(0.03, 0.34, 0.5, 9, 0);
  if (!on(0.13)) return;
  struck(9, 0.7, 1.05, { size: 0.9 });
  for (let i = 0; i < 3; i++) slit(1, 7, 1 + 0.35 * i, 0.4);
});
defineAct('arm.strings1', 0.45, () => {
  pink();
  if (on(0)) swish();
  rake(0.03, 0.34, 0.5, 9, 0);
  rake(0.03, 0.34, -0.5, 9, 5);
  if (!on(0.14)) return;
  struck(9, 0.7, 1.2, { size: 1 });
  slit(1, 7, 1.2, 1);
  slit(-1, 7, 1.2, 1);
});
/** A thread from your hand to somebody, taut. */
function tie(slot: number, u: Unit, side: number, out: number, a: number, w = 0.05) {
  const h = { x: ax(0.6, side), y: hy(1.45), z: az(0.6, side) };
  propTo(slot, 'beam', h.x, h.y, h.z, lerp(h.x, u.x, out), lerp(h.y, chest(u), out), lerp(h.z, u.z, out), w, a).m = 2;
}
defineAct('arm.strings2', 0.95, () => {
  pink();
  const p = st.p;
  if (on(0)) swish(true);
  // (Up to six of those ahead.)
  const all = st.kit.foes(ax(5.5), az(5.5), 6).slice(0, 6);
  const out = easeOut(seg(0.05, 0.16));
  const a = (1 - easeIn(seg(0.55, 0.75))) * clamp01(out * 3);
  if (st.t < 0.75) all.forEach((u, i) => tie(i, u, i % 2 ? 0.4 : -0.4, out, a));
  if (on(0.16)) for (const u of all) {
    st.kit.hurt(u, pw() * 0.8, false);
    st.kit.stun(u, 0.6);
    impact(u.x, chest(u), u.z, 0.8);
  }
  // Pulled up, and in, all to the one place.
  const x = ax(4);
  const z = az(4);
  if (on(0.3)) {
    for (const u of all) st.kit.pull(u, x, z, 5);
    sound('swing_heavy', p.x, p.z, 40, 0.8);
  }
  if (on(0.5) && all.length) {
    for (const u of all) {
      st.kit.hurt(u, pw() * 1.1, false);
      st.kit.launch(u, 5, 0, 0, 0);
    }
    card({ tile: 'burst', x, y: hy(1.2), z, size: 3.4, grow: 1.6, life: 0.3, hot: 1, color: PALE });
    ringOut(x, z, 1, 8, 0.35);
    sound('hit_heavy', x, z, 50, 0.9);
    thud(0.35);
  }
});
/** How long they dance for you, by how long it was wound. */
const DANCE = (k: number) => 5 + 5 * k;
defineAct('heavy.strings', 1.1, () => {
  pink();
  const c = st.c;
  const k = lvl();
  const many = 1 + Math.round(2 * k);
  const near = () => {
    const u = mark();
    const all = st.kit.foes(u ? u.x : ax(6), u ? u.z : az(6), u ? 5 : 6);
    return (u ? [u, ...all.filter((o) => o !== u)] : all).slice(0, many);
  };
  if (on(0)) {
    swish(true);
    sound('cast_dark', st.p.x, st.p.z, 50, 0.8);
    kept.set(c.key, near());
  }
  const who = kept.get(c.key) ?? [];
  const out = easeOut(seg(0.04, 0.2));
  const a = (1 - easeIn(seg(0.5, 0.8))) * clamp01(out * 3);
  if (st.t < 0.8) who.forEach((u, i) => {
    tie(i * 2, u, 0.45, out, a, 0.06);
    tie(i * 2 + 1, u, -0.45, out, a, 0.06);
  });
  if (on(0.2)) {
    for (const u of who) {
      if (u.state === 'dead') continue;
      st.kit.hurt(u, pw() * 5, false);
      impact(u.x, chest(u), u.z, 1.3, THREAD);
    }
    thud(0.6 * k);
  }
  // The knots pulled tight.
  if (on(0.34)) for (const u of who) {
    if (u.state !== 'dead') st.kit.string(u, DANCE(k));
  }
  if (st.t >= c.dur - 0.05) kept.delete(c.key);
});
const kept = new Map<number, Unit[]>();
/** One on your strings: the threads up out of them into nowhere, and a cross over their head that rocks as they go. */
defineAct('strung', 12, () => {
  pink();
  const u = st.c.victims[0]?.u;
  if (!u) return;
  const s = u.def.scale;
  if (on(0)) {
    card({ tile: 'column', x: u.x, y: u.y - 0.2, z: u.z, size: 1.8, tall: 6, life: 0.5, face: 'stand', hot: 1, hold: 0.3 });
    ringOut(u.x, u.z, 0.8, 5, 0.35);
    sound('charge', u.x, u.z, 40, 0.5);
  }
  if (!u.strung || u.state === 'dead') {
    st.c.t = st.c.dur;
    return;
  }
  const h = u.y + 4.6 * s * easeOut(seg(0, 0.25));
  const rock = 0.3 * Math.sin(st.t * 7 + u.uid);
  const a = 0.95 * Math.min(1, u.strung * 2);
  const cr = propTo(0, 'cross', u.x, h, u.z, u.x + Math.sin(u.yaw), h, u.z + Math.cos(u.yaw), 1.7 * s, a);
  cr.h = rock;
  cr.k = 0.18 * Math.sin(st.t * 5);
  const lx = Math.cos(u.yaw);
  const lz = -Math.sin(u.yaw);
  for (const [i, e, top, d] of [[1, 0.42, 1.35, 0.85], [2, -0.42, 1.35, -0.85], [3, 0, 2.1, 0]] as const) {
    propTo(i, 'beam', u.x + lx * d * s, h + Math.sin(rock) * d * s, u.z + lz * d * s, u.x + lx * e * s, u.y + top * s, u.z + lz * e * s, 0.03, a).m = 2;
  }
});
defineAct('strung.snap', 0.7, () => {
  pink();
  const u = st.c.victims[0]?.u;
  if (!u || !on(0)) return;
  if (u.state !== 'dead') {
    st.kit.hurt(u, pw(), false);
    st.kit.stun(u, 1.4);
  }
  for (let i = 0; i < 6; i++) {
    const a = rnd(i, st.c.key) * TAU;
    bolt(u.x, chest(u) + 0.6, u.z, u.x + Math.sin(a) * 1.6, chest(u) + 1.8 + rnd(i, 3), u.z + Math.cos(a) * 1.6, 0.04, 0.2, THREAD);
  }
  sparks(u.x, chest(u) + 1, u.z, 16, 5, { life: 0.6, size: 0.2, color: PALE, fadeTo: THREAD, gravity: 8, drag: 1.5 });
  impact(u.x, chest(u), u.z, 1.4, THREAD);
  sound('bow', u.x, u.z, 40, 0.8);
});
defineAct('air.strings', 0.9, () => {
  pink();
  // Ten threads straight down, and everyone under them hung up by them.
  const c = st.c;
  if (on(0)) {
    swish(true);
    const l = loose(40);
    const d = Math.min(9, Math.hypot(l.to.x - st.p.x, l.to.z - st.p.z));
    c.mem[0] = ax(d);
    c.mem[1] = az(d);
  }
  const [x, z] = c.mem;
  const y = ground(x, z);
  if (during(0, 0.5)) {
    const k = easeOut(seg(0, 0.14));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      const r = i % 2 ? 3.4 : 1.8;
      const px = x + Math.sin(a) * r;
      const pz = z + Math.cos(a) * r;
      const s = i % 2 ? 0.4 : -0.4;
      propTo(i, 'beam', ax(0.5, s), hy(1.3), az(0.5, s), lerp(ax(0.5, s), px, k), lerp(hy(1.3), y, k), lerp(az(0.5, s), pz, k), 0.05, 1 - easeIn(seg(0.3, 0.5))).m = 2;
    }
  }
  if (on(0.14)) {
    for (const u of st.kit.blast(x, y + 0.4, z, 4.6, pw() * 3, 0)) {
      st.kit.launch(u, 7, 0.35, 0, 0);
      impact(u.x, chest(u), u.z, 1.1);
    }
    ringOut(x, z, 1.5, 9, 0.35);
    floor('crackle', x, z, 5, 0.6, { grow: 1.3 });
    thud(0.5);
  }
});
defineAct('dash.strings', 0.5, () => {
  pink();
  if (on(0)) swish(true);
  // Spun right round you, a wheel of them.
  if (during(0.02, 0.34)) for (let i = 0; i < 8; i++) {
    const a = st.p.yaw + (i / 8) * TAU + easeOut(seg(0.02, 0.3)) * 3.4;
    propTo(i, 'beam', st.p.x, hy(1.3), st.p.z, st.p.x + Math.sin(a) * 6, hy(1), st.p.z + Math.cos(a) * 6, 0.05, 1 - easeIn(seg(0.2, 0.34))).m = 2;
  }
  if (!on(0.12)) return;
  struck(6, Math.PI, 2.6, { push: 1.5, size: 1.3 });
  ringOut(st.p.x, st.p.z, 2, 12, 0.3);
  thud(0.4);
});
