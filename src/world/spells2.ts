/* More spells: thirty-two of them, four to an element, each staged as large as a special move but (like the first
   fifteen, in spells.ts, whose phrases these borrow) cast in the thick of the fight: nothing stops, and the camera is
   yours. They use every prop the stage has: suns, black hearts, beams, blades and spears of light as tall as towers,
   spires of ice, crags, whirlwinds, chains.

   Each reads the same way: what it is, its beats (seconds from the cast), and what lands when. Damage is in shares of
   what the spell is worth (`pow`), so that someone who stands in the whole of it takes about one `pow`: a spell that
   strikes many times scales each strike by how many there are to strike (`share`), so that it is neither wasted on a
   crowd nor a death sentence for one. */
import { beats, bolt, card, clamp01, crater, defineAct, during, dusk, easeIn, easeOut, flash, frame, ground, lerp, light, lines, on, prop, propTo, punch, ribbon, rnd, scorch, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import type { PropKind } from './cutaway';
import type { Unit } from './sim';
import { BOLT, casting, felt, fireburst, fires, floor, hand, jolt, kick, mark, motes, ringOut, shatter, smoke, STORM, strike, wham } from './spells';

const TAU = Math.PI * 2;
const pw = () => st.c.pow ?? 0;
const chest = (u: Unit) => u.y + u.def.scale * 1.1;
/** A point `d` along the way the spell was cast and `s` to its right, from where it was cast. */
const lx = (d: number, s = 0) => st.c.px + Math.sin(st.c.yaw) * d + Math.cos(st.c.yaw) * s;
const lz = (d: number, s = 0) => st.c.pz + Math.cos(st.c.yaw) * d - Math.sin(st.c.yaw) * s;
/** The same from where the caster stands and faces now (for what stays in the hand). */
const ax = (d: number, s = 0) => st.p.x + Math.sin(st.p.yaw) * d + Math.cos(st.p.yaw) * s;
const az = (d: number, s = 0) => st.p.z + Math.cos(st.p.yaw) * d - Math.sin(st.p.yaw) * s;

/** The spell's heart keeps to whoever it was cast at until `until` (then it is where it is). */
function follow(until: number) {
  const u = mark();
  if (u && st.t < until) {
    st.c.ax = u.x;
    st.c.az = u.z;
  }
  st.c.ay = ground(st.c.ax, st.c.az);
}
/** Their living within `w` of the line from one point to another. */
function along(x1: number, z1: number, x2: number, z2: number, w: number): Unit[] {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const l2 = dx * dx + dz * dz || 1;
  return st.kit.foes((x1 + x2) / 2, (z1 + z2) / 2, Math.sqrt(l2) / 2 + w).filter((u) => {
    const k = clamp01(((u.x - x1) * dx + (u.z - z1) * dz) / l2);
    return Math.hypot(u.x - (x1 + dx * k), u.z - (z1 + dz * k)) < w + u.def.scale * 0.5;
  });
}
/** What one strike of `strikes` is worth when there are `n` to share them: about the whole of the spell on each of up
    to five (a strike on one of a crowd catches its neighbours too), less on each of a greater crowd. */
const share = (n: number, strikes: number) => (pw() * Math.min(Math.max(n, 1), 5) * (n > 1 ? 0.55 : 1)) / strikes;
/** Where the i-th of a rain of strikes over the heart falls: on somebody (`who`), or anywhere within `r`. */
function rainSpot(i: number, r: number, foes: Unit[], salt = 0) {
  const u = foes.length && i % 3 !== 2 ? foes[Math.floor(i * 0.67) % foes.length] : undefined;
  const a = rnd(i, salt + 3) * TAU;
  const d = Math.sqrt(rnd(i, salt + 4)) * r;
  const x = u ? u.x : st.c.ax + Math.sin(a) * d;
  const z = u ? u.z : st.c.az + Math.cos(a) * d;
  return { x, z, y: ground(x, z) };
}
/** A spike (of rock, or of ice) that comes up out of the ground at `t0`, stands, and has gone back down by `t1`:
    `lean` is the way it leans (radians), if it does. */
function spike(slot: number, kind: 'crag' | 'spire', x: number, z: number, h: number, r: number, t0: number, t1: number, lean?: number, color = st.c.color) {
  if (!during(t0, t1)) return;
  const up = easeOut(seg(t0, t0 + 0.12)) * (1 - easeIn(seg(t1 - 0.4, t1)));
  const pr = propTo(slot, kind, x, ground(x, z), z, lean === undefined ? x : x + Math.sin(lean), 0, lean === undefined ? z : z + Math.cos(lean), r, 1, color);
  pr.h = Math.max(0.01, h * up);
}
/** Stone thrown up, and the dust after it. */
function rubble(x: number, y: number, z: number, n: number, speed: number) {
  sparks(x, y, z, n, speed, { life: 1.1, size: 0.34, color: '#8a6a48', fadeTo: '#3a2a1c', gravity: 18, drag: 0.5, glow: false });
}
const dust = (x: number, y: number, z: number, size: number, n: number) => smoke(x, y, z, size, n, 1.4, n * 7, '#7a6650');
/** A great weapon (or anything with a point) dropped from `h` overhead to stand in the ground at (x,z): falling from
    `t0` for `fall` seconds, standing till `t1`. Returns true the frame it lands. */
function plant(slot: number, kind: PropKind, x: number, z: number, long: number, h: number, t0: number, fall: number, t1: number, color = st.c.color): boolean {
  if (during(t0, t1)) {
    const k = easeIn(seg(t0, t0 + fall));
    const y = ground(x, z);
    const top = lerp(y + h + long, y + long * 0.82, k);
    propTo(slot, kind, x, top, z, x, top - long, z, long, (1 - seg(t1 - 0.25, t1)) * clamp01(seg(t0, t0 + 0.05) * 3), color).h = slot * 1.3;
  }
  return on(t0 + fall);
}
/** Light for as long as something lasts (asked for every frame). */
const glow = (x: number, y: number, z: number, power: number, reach: number, color = st.c.color) => light(x, y, z, power, reach, 0.1, color);

// ---------------------------------------------------------------------------------------------------------------------
// FIRE.

// Phoenix Dive: a bird of fire off the hand, through everyone in its road, and up in a blaze where its flight ends.
defineAct('phoenix', 1.9, () => {
  const c = st.c;
  const T0 = 0.28;
  const T1 = 1.15;
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('cast_fire', st.p.x, st.p.z, 50, 1);
    c.mem[0] = Math.max(14, Math.min(30, c.dist + 6));
  }
  const far = c.mem[0] || 20;
  if (st.t < T0) {
    const h = hand();
    prop(0, 'comet', h.x, h.y + 0.8 * seg(0, T0), h.z, 1.4 * easeOut(seg(0, T0)), 1);
    glow(h.x, h.y, h.z, 5, 8);
  }
  if (on(T0)) {
    kick(1.6);
    sound('dive', st.p.x, st.p.z, 60, 0.8);
  }
  if (during(T0, T1)) {
    const k = seg(T0, T1);
    const d = lerp(1.5, far, k * k * (3 - 2 * k));
    const x = lx(d);
    const z = lz(d);
    const y = ground(x, z) + 1.9 + Math.sin(k * Math.PI) * 0.8;
    const flap = Math.sin(st.t * 22) * 0.35;
    propTo(0, 'comet', x, y, z, lx(d + 6), y, lz(d + 6), 1.7, 1);
    // Its wings: two blades of fire swept back from the body, beating.
    for (const s of [-1, 1]) propTo(s < 0 ? 1 : 2, 'crescent', lx(d - 0.8, s * 2.1), y + 0.4 + flap, lz(d - 0.8, s * 2.1), lx(d + 3, s * 5), y + 0.4, lz(d + 3, s * 5), 5.2, 0.95, s < 0 ? c.color : '#ffd27a').h = s * (0.35 + flap);
    glow(x, y, z, 9, 16);
    beats(T0, T1, 12, (i) => {
      for (const u of st.kit.blast(x, y, z, 3.4, pw() * 0.13, 0.5, true)) card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 2.6, life: 0.3, hot: 1, color: '#ffd27a' });
      const gx = lx(d - 1.5);
      const gz = lz(d - 1.5);
      fires(gx, gz, 1.4, 3, i * 9 + c.key, 1.5, 1.1);
      card({ book: 'blast', x: gx, y: y - 0.3, z: gz, size: 3.6, grow: 1.5, life: 0.5, rot: rnd(i, 2) * TAU, hot: 0.9 });
      sparks(gx, y, gz, 10, 7, { life: 0.7, size: 0.3, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 6, drag: 1.5 });
      shake(0.14 * felt(x, z));
    });
  }
  if (on(T1)) {
    const x = lx(far);
    const z = lz(far);
    const y = ground(x, z);
    st.kit.blast(x, y + 0.5, z, 6.5, pw() * 0.6, 1.4);
    st.kit.stop(0.05);
    fireburst(x, y, z, 9);
    fireburst(x, y + 2, z, 5, 4);
    ringOut(x, z, 2, 17, 0.5);
    ringOut(x, z, 1.5, 12, 0.65, { tile: 'ripples', delay: 0.05, color: '#ffd27a' });
    scorch(x, z, 3.2);
    fires(x, z, 4, 8, c.key, 2, 1.6);
    smoke(x, y + 1.5, z, 5, 6, 2.2);
    light(x, y + 2, z, 12, 30, 0.8);
    wham(felt(x, z));
    sound('explosion', x, z, 90, 1);
  }
  // It rises again out of its own fire, and is gone.
  if (during(T1, T1 + 0.5)) {
    const k = easeOut(seg(T1, T1 + 0.5));
    const x = lx(far);
    const z = lz(far);
    const y = ground(x, z) + 2 + k * 9;
    propTo(0, 'comet', x, y, z, x, y + 6, z, 1.6 * (1 - k * 0.6), 1 - k);
    for (const s of [-1, 1]) propTo(s < 0 ? 1 : 2, 'crescent', lx(far, s * 2.4), y - 0.5, lz(far, s * 2.4), lx(far, s * 5), y + 6, lz(far, s * 5), 5.5, (1 - k) * 0.9).h = 1;
  }
});

// Hellgate: a ring of six pillars of fire, one after another round the mark, and then the gate itself up the middle.
defineAct('hellgate', 3.4, () => {
  const c = st.c;
  follow(0.45);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 8;
  const T1 = 0.6;
  const T2 = 2.1;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 0.7);
    sound('rumble', x, z, 80, 0.8);
  }
  dusk(0.4 * sm(seg(0, 0.4)) * (1 - seg(T2 + 0.4, T2 + 1.2)), '#2a0a04');
  if (st.t < T2 + 0.3) prop(0, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.4)), 0.9 * (1 - seg(T2, T2 + 0.3)), '#ff5a2a');
  const at = (i: number) => ({ px: x + Math.sin((i / 6) * TAU + c.yaw) * r * 0.62, pz: z + Math.cos((i / 6) * TAU + c.yaw) * r * 0.62 });
  for (let i = 0; i < 6; i++) {
    const t0 = T1 + i * 0.2;
    if (!during(t0, t0 + 0.9)) continue;
    const { px, pz } = at(i);
    prop(1 + i, 'pillar', px, ground(px, pz), pz, 1.7 * (1 - 0.4 * seg(t0 + 0.4, t0 + 0.9)), 1 - seg(t0 + 0.55, t0 + 0.9)).h = 12 * easeOut(seg(t0, t0 + 0.15));
  }
  beats(T1, T1 + 1.2, 6, (i) => {
    const { px, pz } = at(i);
    const py = ground(px, pz);
    st.kit.blast(px, py + 0.5, pz, 3.4, pw() * 0.24, 0.7, true);
    fireburst(px, py, pz, 3.4, i * 3);
    ringOut(px, pz, 1, 8, 0.35);
    scorch(px, pz, 1.4);
    light(px, py + 3, pz, 7, 18, 0.5);
    shake(0.3 * felt(px, pz));
    sound('cast_fire', px, pz, 70, 0.7);
  });
  if (during(T2, T2 + 1.2)) prop(7, 'pillar', x, y, z, r * 0.5 * (1 - 0.5 * seg(T2 + 0.6, T2 + 1.2)), 1 - seg(T2 + 0.7, T2 + 1.2)).h = r * 3 * easeOut(seg(T2, T2 + 0.2));
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.75, 1.7);
    st.kit.stop(0.08);
    frame(0.04, '#fff1c8');
    flash(0.4 * k);
    wham(1.1 * k);
    fireburst(x, y, z, r * 1.5);
    card({ tile: 'flare', x, y: y + 2, z, size: r * 4, grow: 1.4, life: 0.3, hot: 1, color: '#fff1c8' });
    floor('impact', x, z, r * 2, 0.4, { grow: 2, hot: 1, color: c.core });
    ringOut(x, z, 3, r * 4.2, 0.55);
    ringOut(x, z, 2, r * 3, 0.8, { tile: 'puffRing', smoke: true, delay: 0.08, color: '#4a3c36', alpha: 0.6 });
    fires(x, z, r * 0.8, 12, c.key, 2.2, 2);
    sparks(x, y + 0.5, z, 60, 20, { life: 1.4, size: 0.36, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 14, drag: 0.5 });
    smoke(x, y + 2, z, r, 9, 3);
    scorch(x, z, r * 0.6);
    light(x, y + 3, z, 14, r * 6, 1);
    sound('explosion', x, z, 110, 1);
    sound('slam', x, z, 110, 0.8);
  }
});

// Dragon's Breath: a roaring cone of fire out of the hands for as long as the breath lasts; it goes where you turn.
defineAct('dragonbreath', 2.1, () => {
  const c = st.c;
  const T0 = 0.25;
  const T1 = 1.75;
  const REACH = 12;
  if (on(0)) {
    casting(1.2);
    sound('charge', st.p.x, st.p.z, 50, 0.6);
  }
  if (on(T0)) {
    kick(1.8);
    sound('cast_fire', st.p.x, st.p.z, 60, 1);
    sound('rumble', st.p.x, st.p.z, 60, 0.9);
  }
  if (!during(T0, T1)) return;
  const h = hand();
  const sx = Math.sin(st.p.yaw);
  const sz = Math.cos(st.p.yaw);
  // The breath: roaring out along the ground, licking up at its end, and burning out from the hand when it's done.
  const out = easeOut(seg(T0, T0 + 0.28));
  const low = ground(ax(REACH * 1.15), az(REACH * 1.15));
  const b = propTo(0, 'breath', h.x + sx * 0.5, h.y + 0.1, h.z + sz * 0.5, ax(REACH * 1.15), low + 2.6, az(REACH * 1.15), 5.8, 1, '#ff6a1c');
  b.h = out;
  b.k = easeIn(seg(T1 - 0.35, T1));
  glow(ax(5), h.y + 0.5, az(5), 13, 24, '#ff7a2a');
  shake(0.2);
  beats(T0, T1, 22, (i) => {
    // The fire itself: gouts thrown down the cone, swelling as they go.
    for (let j = 0; j < 2; j++) {
      const a = (rnd(i, j + 1) - 0.5) * 0.7;
      const vx = Math.sin(st.p.yaw + a) * 19;
      const vz = Math.cos(st.p.yaw + a) * 19;
      card({ book: 'blast', x: h.x + sx * 4, y: h.y + 0.2, z: h.z + sz * 4, size: 2.2, grow: 2.6, life: 0.5, vx, vz, vy: 0.6, rot: rnd(i, j + 5) * TAU, spin: 2, hot: 0.95, color: j ? '#ffd27a' : c.color });
    }
    card({ tile: 'ragged', x: h.x + sx * 1.6, y: h.y, z: h.z + sz * 1.6, size: 1.6, grow: 3.4, life: 0.4, vx: sx * 22, vz: sz * 22, rot: rnd(i, 9) * TAU, hot: 1, color: c.core });
    sparks(h.x + sx * 2, h.y, h.z + sz * 2, 6, 16, { life: 0.6, size: 0.28, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 3, drag: 1.2 });
    if (i % 2 === 0) {
      for (const u of st.kit.sweep(st.p.x, st.p.z, st.p.yaw, REACH, 0.42, pw() * 0.095)) card({ book: 'fire', x: u.x, y: u.y, z: u.z, size: 2.2, tall: 1.5, life: 0.5, face: 'stand', hot: 0.9 });
      const d = 4 + rnd(i, 3) * (REACH - 4);
      fires(ax(d, (rnd(i, 4) - 0.5) * d * 0.6), az(d, (rnd(i, 4) - 0.5) * d * 0.6), 1.2, 2, i + c.key, 1.6, 1.4);
    }
    if (i === 20) scorch(ax(REACH * 0.6), az(REACH * 0.6), 3);
  });
});

// Supernova: a sun raised over your head, swelling; a held breath as it falls in on itself; and then everything.
defineAct('supernova', 3.6, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 12;
  const T1 = 1.6;
  const T2 = 1.95;
  if (on(0)) {
    casting(1.6, 'heptagram');
    sound('charge', p.x, p.z, 60, 1);
    sound('gather', p.x, p.z, 60, 0.8);
  }
  dusk(0.55 * sm(seg(0, 0.8)) * (1 - seg(T2 + 0.3, T2 + 1.2)), '#2a0a04');
  if (st.t < T2) {
    const grow = easeOut(seg(0, T1));
    const fall = easeIn(seg(T1, T2));
    const y = p.y + 2.4 + 5.5 * grow;
    prop(0, 'orb', p.x, y, p.z, lerp(0.5, 5.2, grow) * (1 - 0.92 * fall), 1, fall > 0 ? '#fff1c8' : c.color);
    glow(p.x, y, p.z, 6 + 12 * grow, 30);
    shake(0.08 + 0.12 * grow);
    beats(0.1, T1, 16, (i) => {
      // Everything nearby is drawn up into it.
      const a = rnd(i, 1) * TAU;
      const d = 5 + rnd(i, 2) * 6;
      card({ tile: 'glint', x: p.x + Math.sin(a) * d, y: p.y + 0.3, z: p.z + Math.cos(a) * d, size: 0.7, life: 0.5, vx: (-Math.sin(a) * d) / 0.5, vz: (-Math.cos(a) * d) / 0.5, vy: (y - p.y) / 0.5, hot: 1, color: i % 2 ? '#ffd27a' : c.color });
      floor('ring', p.x, p.z, r * 1.6, 0.45, { grow: 0.1, alpha: 0.5, color: '#ff7a3d' });
    });
  }
  if (on(T1)) {
    flash(0.25);
    sound('shimmer', p.x, p.z, 60, 1);
  }
  if (on(T2)) {
    const x = p.x;
    const z = p.z;
    const y = ground(x, z);
    c.mem[0] = x;
    c.mem[1] = z;
    st.kit.blast(x, y + 0.5, z, r * 1.05, pw(), 1.8);
    st.kit.stop(0.1);
    frame(0.06, '#fff1c8');
    flash(0.7);
    wham(1.3);
    fireburst(x, y + 2, z, r * 1.7);
    for (let i = 0; i < 5; i++) fireburst(x + Math.sin(i * 1.26) * r * 0.6, y, z + Math.cos(i * 1.26) * r * 0.6, r * 0.8, i * 4 + 3);
    card({ tile: 'flare', x, y: y + 3, z, size: r * 6, grow: 1.4, life: 0.4, hot: 1, color: '#fff1c8' });
    floor('impact', x, z, r * 2.4, 0.45, { grow: 2, hot: 1, color: c.core });
    ringOut(x, z, 4, r * 5, 0.6);
    ringOut(x, z, 3, r * 4, 0.8, { tile: 'ripples', delay: 0.06, color: '#ffd27a' });
    ringOut(x, z, 2, r * 3, 1, { tile: 'puffRing', smoke: true, delay: 0.1, color: '#4a3c36', alpha: 0.6 });
    floor('crackle', x, z, r * 2, 2.2, { grow: 1.2, rot: rnd(5) * TAU, alpha: 0.9 });
    sparks(x, y + 2, z, 80, 26, { life: 1.5, size: 0.38, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 12, drag: 0.5 });
    fires(x, z, r * 0.9, 16, c.key, 2.2, 2.4);
    smoke(x, y + 2, z, r * 1.1, 12, 3.2);
    scorch(x, z, r * 0.6);
    light(x, y + 3, z, 16, r * 7, 1.2);
    sound('explosion', x, z, 120, 1);
    sound('slam', x, z, 120, 1);
    sound('rumble', x, z, 120, 1);
  }
  if (during(T2, T2 + 0.5)) prop(1, 'dome', c.mem[0], ground(c.mem[0], c.mem[1]), c.mem[1], lerp(2, r * 1.25, easeOut(seg(T2, T2 + 0.5))), 1 - seg(T2, T2 + 0.5), '#ffb347');
});

// ---------------------------------------------------------------------------------------------------------------------
// FROST.

// Glacier Path: a road of ice spires out of the ground ahead of you, each taller than the last; whoever stands on it is
// run up on them and frozen there.
defineAct('glacierpath', 2.4, () => {
  const c = st.c;
  const N = 10;
  const at = (i: number) => {
    const d = 3 + i * 2.3;
    const s = Math.sin(i * 2.4) * 0.7;
    return { x: lx(d, s), z: lz(d, s) };
  };
  if (on(0)) {
    casting(1.2);
    sound('cast_ice', st.p.x, st.p.z, 50, 1);
    floor('lattice', st.p.x, st.p.z, 3, 0.5, { grow: 1.6, alpha: 0.6 });
  }
  for (let i = 0; i < N; i++) {
    const q = at(i);
    const last = i === N - 1;
    spike(i, 'spire', q.x, q.z, last ? 8 : 3.4 + i * 0.3, last ? 2.2 : 1 + i * 0.06, 0.14 + i * 0.05, 1.9 + i * 0.03, c.yaw + Math.sin(i * 1.9) * 0.8, '#bfe9ff');
  }
  beats(0.14, 0.14 + N * 0.05, N, (i) => {
    const q = at(i);
    const y = ground(q.x, q.z);
    const last = i === N - 1;
    for (const u of st.kit.blast(q.x, y + 0.5, q.z, last ? 4.2 : 2.5, pw() * (last ? 0.6 : 0.5), last ? 1 : 0.4, true)) st.kit.freeze(u, 2.4);
    shatter(q.x, y + 1.2, q.z, last ? 2 : 0.9);
    floor('ripples', q.x, q.z, 1, 0.4, { grow: last ? 9 : 5, color: '#dff4ff' });
    card({ tile: 'puff', smoke: true, x: q.x, y: y + 0.5, z: q.z, size: 2.4, grow: 2, life: 0.9, color: '#dff4ff', alpha: 0.35 });
    light(q.x, y + 1.5, q.z, 4, 10, 0.3);
    shake((last ? 0.5 : 0.16) * felt(q.x, q.z));
    if (i % 3 === 0 || last) sound(last ? 'slam' : 'cast_ice', q.x, q.z, 70, 0.7);
  });
  // They go back to glitter.
  beats(1.5, 1.9, N, (i) => {
    const q = at(i);
    sparks(q.x, ground(q.x, q.z) + 1.5, q.z, 8, 4, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: c.color, gravity: 9, drag: 1 });
  });
});

// Absolute Zero: the cold gathers to you; then a wave of it goes out, and everyone it passes stands in a block of ice.
// A breath later, every block breaks at once.
defineAct('absolutezero', 3.1, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 11;
  const T1 = 0.85;
  const T2 = 2.35;
  if (on(0)) {
    casting(1.5, 'heptagram');
    sound('gather', p.x, p.z, 60, 1);
    c.mem[0] = p.x;
    c.mem[1] = p.z;
  }
  if (st.t < T1) {
    c.mem[0] = p.x;
    c.mem[1] = p.z;
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  dusk(0.5 * sm(seg(0, 0.5)) * (1 - seg(T2 + 0.1, T2 + 0.7)), '#061426');
  beats(0.05, T1, 7, (i) => {
    floor('ring', x, z, r * 2, 0.4, { grow: 0.08, alpha: 0.7, color: '#bfe9ff' });
    motes(x, z, r * 0.8, 6, i * 7, '#dff4ff', -1);
    card({ tile: 'swirl', x, y: y + 1.5, z, size: r * 1.6, grow: 0.2, life: 0.45, spin: -6, alpha: 0.5, color: '#dff4ff' });
  });
  if (during(T1, T1 + 0.45)) prop(15, 'dome', x, y, z, lerp(1, r * 1.05, easeOut(seg(T1, T1 + 0.45))), 0.9 * (1 - seg(T1 + 0.2, T1 + 0.45)), '#bfe9ff');
  if (on(T1)) {
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw() * 0.3, 0, true)) st.kit.freeze(u, 3.4);
    frame(0.04, '#dff4ff');
    wham(0.7);
    ringOut(x, z, 2, r * 2.2, 0.45, { color: '#ffffff' });
    ringOut(x, z, 1.5, r * 2, 0.6, { tile: 'ripples', delay: 0.05, color: '#bfe9ff' });
    floor('lattice', x, z, r * 2, T2 - T1 + 0.3, { grow: 1.02, alpha: 0.2, hot: 0.2, hold: 0.9 });
    floor('crackle', x, z, r * 1.8, T2 - T1 + 0.3, { grow: 1.05, alpha: 0.6, color: '#dff4ff', rot: rnd(1) * TAU });
    light(x, y + 2, z, 10, r * 3, 0.6);
    sound('cast_ice', x, z, 90, 1);
    sound('boom', x, z, 90, 0.6);
  }
  // Each one caught, in their own block, till it breaks.
  if (during(T1 + 0.05, T2)) {
    st.kit.foes(x, z, r + 1).slice(0, 12).forEach((u, i) => {
      const pr = prop(i, 'spire', u.x, u.y - 0.2, u.z, 1.5 * u.def.scale, 0.85, '#bfe9ff');
      pr.h = 3.1 * u.def.scale * easeOut(seg(T1 + 0.05, T1 + 0.25));
    });
  }
  if (on(T2)) {
    const caught = st.kit.blast(x, y + 0.5, z, r + 1, pw() * 0.7, 0.5, true);
    crater(x, z, r * 0.55);
    for (const u of caught.slice(0, 14)) shatter(u.x, chest(u), u.z, 1.6);
    st.kit.stop(0.07);
    wham(1);
    flash(0.3);
    ringOut(x, z, 3, r * 2.6, 0.5, { color: '#ffffff' });
    sparks(x, y + 1, z, 50, r * 1.6, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 8, drag: 1 }, true);
    light(x, y + 2, z, 12, r * 4, 0.6);
    sound('clang_big', x, z, 90, 0.8);
    sound('explosion', x, z, 90, 0.5);
  }
});

// Frozen Coffin: ice closes round one foe from every side until they stand in the heart of a crystal as tall as a
// house. Then the hand shuts, and it bursts.
defineAct('frozencoffin', 2.4, () => {
  const c = st.c;
  const T1 = 1.5;
  follow(T1);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 4;
  if (on(0)) {
    casting(1.2);
    sound('cast_ice', st.p.x, st.p.z, 50, 1);
    const u = mark();
    if (u) st.kit.freeze(u, T1 + 0.3);
  }
  if (st.t < T1) {
    const k = easeOut(seg(0.08, 0.9));
    // The heart of it, and five great facets leaning in.
    prop(0, 'spire', x, y - 0.3, z, 2.3 * k, 0.8, '#bfe9ff').h = 7.5 * k;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + c.yaw;
      const ki = easeOut(seg(0.12 + i * 0.1, 0.5 + i * 0.1));
      const px = x + Math.sin(a) * 2.1;
      const pz = z + Math.cos(a) * 2.1;
      propTo(1 + i, 'spire', px, ground(px, pz) - 0.2, pz, x, 0, z, 1.3 * ki, 0.9, '#dff4ff').h = Math.max(0.01, (4 + (i % 2) * 1.4) * ki);
    }
    glow(x, y + 2, z, 4 + 3 * k, 12, '#bfe9ff');
    beats(0.12, 0.62, 5, (i) => {
      const a = (i / 5) * TAU + c.yaw;
      shatter(x + Math.sin(a) * 2.1, y + 1, z + Math.cos(a) * 2.1, 0.7);
      floor('ripples', x, z, 1, 0.4, { grow: 6, color: '#dff4ff' });
      shake(0.15 * felt(x, z));
      sound('cast_ice', x, z, 70, 0.5);
    });
    beats(0.9, T1, 4, (i) => card({ tile: 'glint', x: x + (rnd(i, 1) - 0.5) * 2, y: y + 1 + rnd(i, 2) * 5, z: z + (rnd(i, 3) - 0.5) * 2, size: 1.4, life: 0.25, hot: 1, color: '#ffffff' }));
  }
  if (on(T1)) {
    st.kit.blast(x, y + 0.5, z, r, pw(), 0.9);
    st.kit.stop(0.08);
    frame(0.03, '#dff4ff');
    wham(0.9 * felt(x, z));
    shatter(x, y + 2, z, 4);
    shatter(x, y + 5, z, 2.5);
    card({ tile: 'flare', x, y: y + 3, z, size: 12, grow: 1.4, life: 0.25, hot: 1, color: '#ffffff' });
    card({ tile: 'impact', x, y: y + 3, z, size: 7, grow: 1.6, life: 0.35, hot: 1, color: c.core });
    ringOut(x, z, 1.5, r * 4, 0.45, { color: '#ffffff' });
    sparks(x, y + 3, z, 60, 16, { life: 1.1, size: 0.34, color: '#ffffff', fadeTo: c.color, gravity: 14, drag: 0.6 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      streak(x, y + 2.5, z, x + Math.sin(a) * 7, y + 1 + rnd(i, 2) * 5, z + Math.cos(a) * 7, 0.3, 0.3, '#ffffff');
    }
    floor('crackle', x, z, r * 2.4, 1.6, { grow: 1.2, alpha: 0.7, color: '#dff4ff' });
    light(x, y + 3, z, 12, 26, 0.6);
    sound('clang_big', x, z, 90, 1);
    sound('explosion', x, z, 90, 0.6);
  }
});

// Winter's Armory: eight spears of ice hang in the air behind you, each out of a gate of its own; then they go, one
// after another, each to its own mark.
const ARMORY = 8;
defineAct('winterspears', 1.7, () => {
  const c = st.c;
  const n = Math.max(1, Math.min(ARMORY, c.count || ARMORY));
  const T1 = 0.6;
  // Where the i-th hangs: a fan over and behind the shoulders.
  const hang = (i: number) => {
    const a = (i - (n - 1) / 2) * 0.42;
    return { x: ax(-1.2 - Math.abs(a) * 0.6, Math.sin(a) * 4.2), y: st.p.y + 2.6 + Math.cos(a) * 2.2, z: az(-1.2 - Math.abs(a) * 0.6, Math.sin(a) * 4.2) };
  };
  const whom = (i: number) => {
    const v = c.victims.filter((q) => q.u.state !== 'dead');
    return v.length ? v[i % v.length].u : undefined;
  };
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('gather', st.p.x, st.p.z, 50, 0.8);
  }
  beats(0.04, 0.4, n, (i) => {
    const q = hang(i);
    card({ tile: 'compass', x: q.x, y: q.y, z: q.z, size: 1.7, grow: 1.1, life: T1 + i * 0.06 - st.t + 0.2, face: 'yaw', yaw: st.p.yaw, spin: 2, hot: 0.35, alpha: 0.6, hold: 0.85 });
    card({ tile: 'ring', x: q.x, y: q.y, z: q.z, size: 0.5, grow: 4.5, life: 0.3, face: 'yaw', yaw: st.p.yaw, hot: 0.6, alpha: 0.7 });
    sound('cast_ice', q.x, q.z, 40, 0.4);
  });
  for (let i = 0; i < n; i++) {
    const t0 = 0.06 + i * 0.045;
    const t1 = T1 + i * 0.06;
    if (!during(t0, t1)) continue;
    const q = hang(i);
    const u = whom(i);
    const k = easeOut(seg(t0, t0 + 0.2));
    // (Half there while they hang: eight of them full bright, between you and the field, is a wall of glare.)
    propTo(i, 'shard', q.x, q.y, q.z, u ? u.x : ax(30), u ? chest(u) : st.p.y + 1, u ? u.z : az(30), 0.36 * k, lerp(0.25, 0.5, k), '#bfe9ff').h = 3.4 * k;
  }
  beats(T1, T1 + n * 0.06, n, (i) => {
    const q = hang(i);
    const u = whom(i);
    const to = u ? { x: u.x, y: chest(u), z: u.z } : { x: ax(40, (i - n / 2) * 3), y: st.p.y + 1.2, z: az(40, (i - n / 2) * 3) };
    st.kit.shoot(q, to, 64, pw(), 0, 0.45, { spell: 'winterspear', seek: u });
    card({ tile: 'cross', x: q.x, y: q.y, z: q.z, size: 2.4, grow: 1.4, life: 0.16, hot: 1, color: '#ffffff' });
    card({ tile: 'ripples', x: q.x, y: q.y, z: q.z, size: 0.6, grow: 4, life: 0.25, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
    shake(0.1);
    sound('swing', q.x, q.z, 40, 0.6);
  });
});
defineAct('winterspear.hit', 0.6, () => {
  const c = st.c;
  if (!on(0)) return;
  const u = c.victims[0]?.u;
  if (u) st.kit.freeze(u, 1.6);
  for (const o of st.kit.foes(c.ax, c.az, 2.4)) if (o !== u) st.kit.hurt(o, pw() * 0.3, false);
  shatter(c.ax, c.ay, c.az, 1.5);
  card({ book: 'hit', x: c.ax, y: c.ay, z: c.az, size: 3.2, life: 0.3, hot: 1, color: '#dff4ff' });
  if (c.ay - ground(c.ax, c.az) < 2.5) floor('ripples', c.ax, c.az, 1, 0.4, { grow: 6, color: '#dff4ff' });
  light(c.ax, c.ay, c.az, 4, 10, 0.3);
  shake(0.14 * felt(c.ax, c.az));
  sound('cast_ice', c.ax, c.az, 60, 0.6);
});

// ---------------------------------------------------------------------------------------------------------------------
// STORM.

// Judgment Bolt: the sky marks one place, and one bolt as wide as a tower comes down on it. What it doesn't kill it
// leaves reeling, and it leaps on from there to whoever stands near.
defineAct('judgment', 2.3, () => {
  const c = st.c;
  const T1 = 0.85;
  follow(T1 - 0.15);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 6;
  const SKY = 34;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 0.8);
  }
  dusk(0.5 * sm(seg(0, 0.3)) * (1 - seg(T1 + 0.3, T1 + 1.1)), '#08081c');
  if (st.t < T1 + 0.5) {
    prop(0, 'cloud', x, y + SKY, z, r * 3.2, 0.8 * easeOut(seg(0, 0.5)) * (1 - seg(T1 + 0.2, T1 + 0.5)), STORM).h = 0.2 + seg(T1 - 0.3, T1);
    prop(1, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.35)), 0.9 * (1 - seg(T1, T1 + 0.2)), STORM);
  }
  beats(0.15, T1 - 0.1, 6, (i) => {
    // Feelers down out of the cloud, finding the place.
    const a = rnd(i, 1) * TAU;
    bolt(x + Math.sin(a) * 5, y + SKY - 3, z + Math.cos(a) * 5, x + Math.sin(a) * r * rnd(i, 2), y + 0.2, z + Math.cos(a) * r * rnd(i, 2), 0.1, 0.14, BOLT);
    floor('ring', x, z, r * 2, 0.3, { grow: 0.15, alpha: 0.6, color: STORM });
    if (i % 2 === 0) sound('cast_lightning', x, z, 70, 0.4);
  });
  if (on(T1)) {
    const k = felt(x, z);
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw(), 1.5)) st.kit.stun(u, 1.6);
    st.kit.stop(0.09);
    for (let i = 0; i < 4; i++) bolt(x + (rnd(i, 3) - 0.5) * 10, y + SKY, z + (rnd(i, 4) - 0.5) * 10, x, y + 0.3, z, 0.9 - i * 0.18, 0.5 - i * 0.07);
    card({ tile: 'column', x, y, z, size: 9, tall: 5, life: 0.4, face: 'stand', hot: 1, hold: 0.5, color: STORM, body: 0.5 });
    card({ tile: 'light', x, y, z, size: 16, tall: 2.6, life: 0.5, face: 'stand', hot: 0.4, color: STORM, body: 0.3 });
    card({ tile: 'flare', x, y: y + 2, z, size: r * 4, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    frame(0.05, '#e6d6ff');
    flash(0.5 * k);
    wham(1.2 * k);
    floor('arcs', x, z, r * 2.4, 0.7, { grow: 1.3, hot: 1, color: STORM, body: 0.5, rot: rnd(5) * TAU });
    floor('crackle', x, z, r * 2, 1.6, { grow: 1.3, rot: rnd(6) * TAU, alpha: 0.9, color: STORM, body: 0.4 });
    ringOut(x, z, 2, r * 4, 0.5, { hot: 1, color: STORM, body: 0.4 });
    ringOut(x, z, 1.5, r * 3, 0.65, { tile: 'ripples', delay: 0.05, color: STORM });
    sparks(x, y + 0.5, z, 60, r * 3, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: c.color, drag: 3 }, true);
    scorch(x, z, r * 0.5);
    light(x, y + 3, z, 16, r * 8, 0.8, STORM);
    sound('thunder', x, z, 130, 1);
    sound('slam', x, z, 110, 1);
    // ...and on, to whoever stands just outside it.
    st.kit.foes(x, z, r * 2.3).filter((u) => Math.hypot(u.x - x, u.z - z) > r).slice(0, 6).forEach((u, i) => {
      bolt(x, y + 1.5, z, u.x, chest(u), u.z, 0.22, 0.4, BOLT);
      jolt(u.x, chest(u), u.z, 1, i);
      st.kit.hurt(u, pw() * 0.3, false);
      st.kit.stun(u, 0.7);
    });
  }
  beats(T1 + 0.15, T1 + 1.1, 10, (i) => {
    const a = rnd(i, 30) * TAU;
    const d = r * rnd(i, 31);
    jolt(x + Math.sin(a) * d, y + 0.4, z + Math.cos(a) * d, 0.6, i + 40);
  });
});

// Lightning Step: you are a bolt of lightning from here to the far side of them, and everyone between is struck.
defineAct('lightningstep', 0.9, () => {
  const c = st.c;
  if (on(0)) casting(1, 'compass');
  if (on(0.08)) {
    const x0 = st.p.x;
    const z0 = st.p.z;
    const y0 = st.p.y + 1.2;
    const far = Math.max(9, Math.min(24, c.dist + 4.5));
    st.kit.leap(lx(far), lz(far));
    const x1 = st.p.x;
    const z1 = st.p.z;
    const y1 = st.p.y + 1.2;
    const hit = along(x0, z0, x1, z1, 2.6);
    hit.forEach((u, i) => {
      st.kit.hurt(u, pw(), false);
      st.kit.stun(u, 0.9);
      jolt(u.x, chest(u), u.z, 1.3, i);
      card({ tile: 'arcs', x: u.x, y: chest(u), z: u.z, size: 3.4, grow: 1.4, life: 0.5, delay: 0.12, hot: 1, color: STORM, body: 0.4, rot: i });
    });
    for (let i = 0; i < 3; i++) bolt(x0, y0 + i * 0.3, z0, x1, y1 + i * 0.3, z1, 0.6 - i * 0.18, 0.4 - i * 0.06, i ? BOLT : '#ffffff');
    streak(x0, y0, z0, x1, y1, z1, 0.7, 0.3, STORM);
    for (let i = 1; i <= 5; i++) {
      const k = i / 6;
      const gx = lerp(x0, x1, k);
      const gz = lerp(z0, z1, k);
      floor('crackle', gx, gz, 3.4, 1.1, { grow: 1.3, rot: rnd(i, 1) * TAU, alpha: 0.8, color: STORM, body: 0.4 });
      card({ tile: 'flare', x: gx, y: lerp(y0, y1, k), z: gz, size: 3, grow: 1.5, life: 0.2, delay: k * 0.05, hot: 1, color: STORM, body: 0.3 });
    }
    ringOut(x0, z0, 1, 9, 0.35, { color: STORM });
    ringOut(x1, z1, 1.5, 12, 0.4, { color: STORM, hot: 1 });
    jolt(x1, y1, z1, 1.6, 9);
    sparks(x1, y1, z1, 30, 12, { life: 0.4, size: 0.28, color: '#ffffff', fadeTo: c.color, drag: 3 }, true);
    light(x1, y1, z1, 10, 24, 0.4, STORM);
    flash(0.22);
    lines(0.6);
    shake(0.5);
    if (hit.length) {
      st.kit.stop(0.05);
      punch(0.5);
    }
    sound('thunder', x1, z1, 90, 0.9);
    sound('blink', x0, z0, 60, 1);
  }
});

// Tempest Orb: a ball of lightning let go to drift across the field, lashing out at everyone it passes; it bursts
// where it stops.
defineAct('tempestorb', 3.7, () => {
  const c = st.c;
  const r = c.rad || 6;
  const T0 = 0.3;
  const T1 = 3.3;
  const k = seg(T0, T1);
  const d = 1.6 + 16 * k;
  const x = st.t < T0 ? hand().x : lx(d);
  const z = st.t < T0 ? hand().z : lz(d);
  const y = st.t < T0 ? hand().y : ground(x, z) + 2.4 + Math.sin(st.t * 3) * 0.3;
  if (on(0)) {
    casting(1.2);
    sound('cast_lightning', st.p.x, st.p.z, 50, 1);
  }
  if (st.t < T1) {
    const big = easeOut(seg(0, T0));
    prop(0, 'orb', x, y, z, 1.35 * big * (1 + 0.08 * Math.sin(st.t * 31)), 1, '#7a5cff');
    glow(x, y, z, 10, 22, STORM);
    dusk(0.3 * big * (1 - seg(T1, T1 + 0.4)), '#0a0a26');
    // Held to whoever's near by arcs that never let go, and to the ground where there's nobody.
    const near = st.t > T0 ? st.kit.foes(x, z, r).slice(0, 6) : [];
    for (let i = 0; i < 6; i++) {
      const u = near[i];
      const a = (i / 6) * TAU + st.t * 2.4;
      const gx = x + Math.sin(a) * (2.6 + (i % 2) * 1.4) * big;
      const gz = z + Math.cos(a) * (2.6 + (i % 2) * 1.4) * big;
      const w = u ? propTo(1 + i, 'wire', x, y, z, u.x, chest(u), u.z, 0.42, 0.9, '#6f5cff') : propTo(1 + i, 'wire', x, y, z, gx, ground(gx, gz), gz, 0.3, 0.7 * big, '#5a48ff');
      w.h = 0;
      w.k = u ? 0.25 : 0.1;
      w.m = 0.9;
      w.nx = i * 3;
    }
    // Two bands of it, turning about it either way.
    for (let i = 0; i < 2; i++) {
      const a = st.t * (i ? -9 : 11);
      ribbon(8 + i, x, y, z, x + Math.sin(a) * 2.9 * big, y, z + Math.cos(a) * 2.9 * big, (i ? -1 : 1) * 4.2, 0.45, 0.7 * big, i ? '#8f7bff' : '#5a48ff', i ? 0.5 : -0.5, 1, 0.2);
    }
  }
  beats(T0, T1, 12, (i) => {
    const near = st.kit.foes(x, z, r).slice(0, 4);
    near.forEach((u, j) => {
      bolt(x, y, z, u.x, chest(u), u.z, 0.2, 0.2, j ? BOLT : '#ffffff');
      jolt(u.x, chest(u), u.z, 0.7, i * 5 + j);
      st.kit.hurt(u, pw() * 0.085, false);
      st.kit.stun(u, 0.25);
    });
    // (And the ground under it, when there's nobody.)
    const a = rnd(i, 1) * TAU;
    bolt(x, y, z, x + Math.sin(a) * 3, ground(x, z) + 0.1, z + Math.cos(a) * 3, 0.12, 0.18, BOLT);
    card({ tile: 'arcs', x, y, z, size: 4.2, grow: 1.3, life: 0.25, rot: rnd(i, 2) * TAU, hot: 1, color: STORM, body: 0.35 });
    floor('crackle', x, z, 3, 0.6, { grow: 1.3, rot: rnd(i, 3) * TAU, alpha: 0.6, color: STORM });
    if (near.length) shake(0.1 * felt(x, z));
    if (i % 3 === 0) sound('cast_lightning', x, z, 70, 0.5);
  });
  if (on(T1)) {
    for (const u of st.kit.blast(x, y, z, r, pw() * 0.45, 1.1)) st.kit.stun(u, 0.8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      bolt(x, y, z, x + Math.sin(a) * r, ground(x, z) + 0.3, z + Math.cos(a) * r, 0.2, 0.4, BOLT);
    }
    jolt(x, y, z, 3, 7);
    card({ tile: 'flare', x, y, z, size: r * 3, grow: 1.4, life: 0.25, hot: 1, color: STORM, body: 0.3 });
    ringOut(x, z, 1.5, r * 3, 0.45, { color: STORM, hot: 1 });
    floor('arcs', x, z, r * 2, 0.6, { grow: 1.3, hot: 1, color: STORM, body: 0.5 });
    light(x, y, z, 12, r * 5, 0.5, STORM);
    wham(0.8 * felt(x, z));
    sound('thunder', x, z, 100, 0.9);
  }
});

// Wrath of the Storm: a thunderhead over the whole of a fight, and for three seconds bolt after bolt out of it, each
// on somebody.
defineAct('stormwrath', 4.3, () => {
  const c = st.c;
  follow(0.4);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 11;
  const N = 15;
  const T1 = 0.7;
  const T2 = 3.6;
  const SKY = 24;
  if (on(0)) {
    casting(1.5, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 0.8);
    sound('rumble', x, z, 100, 1);
  }
  dusk(0.5 * sm(seg(0, 0.5)) * (1 - seg(T2 + 0.1, T2 + 0.7)), '#08081c');
  prop(0, 'cloud', x, y + SKY, z, r * 2.4, 0.85 * easeOut(seg(0, 0.6)) * (1 - seg(T2, T2 + 0.6)), STORM).h = 0.25;
  if (st.t < T2) prop(1, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.4)), 0.6 * (1 - seg(T2 - 0.3, T2)), STORM);
  beats(T1, T2, N, (i) => {
    const foes = st.kit.foes(x, z, r);
    const s = rainSpot(i, r, foes, c.key);
    strike(s.x, s.y, s.z, SKY, 0.4, 0.26, i);
    for (const u of st.kit.blast(s.x, s.y + 0.5, s.z, 3.2, share(foes.length, N), 0.6, true)) st.kit.stun(u, 0.6);
    jolt(s.x, s.y + 0.6, s.z, 1.5, i);
    floor('crackle', s.x, s.z, 4, 1.2, { grow: 1.3, rot: rnd(i, 8) * TAU, alpha: 0.8, color: STORM, body: 0.4 });
    ringOut(s.x, s.z, 1, 9, 0.35, { color: STORM });
    scorch(s.x, s.z, 2.4);
    light(s.x, s.y + 2, s.z, 9, 26, 0.3, STORM);
    shake(0.35 * felt(s.x, s.z));
    if (i % 2 === 0) flash(0.1 * felt(s.x, s.z));
    sound(i % 2 ? 'cast_lightning' : 'thunder', s.x, s.z, 110, 0.7);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// ARCANE.

// Singularity: a point of nothing opened in the middle of them. For two seconds it draws in everything near; then it
// shuts, and what it took in comes back out all at once.
defineAct('singularity', 3.3, () => {
  const c = st.c;
  follow(0.3);
  const x = c.ax;
  const z = c.az;
  const y = c.ay + 2.6;
  const r = c.rad || 9;
  const T0 = 0.3;
  const T1 = 2.4;
  const T2 = 2.6;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('portal_open', x, z, 90, 1);
  }
  dusk(0.45 * sm(seg(0, 0.4)) * (1 - seg(T2, T2 + 0.6)), '#0a0616');
  if (during(0.1, T2)) {
    prop(0, 'void', x, y, z, 2.4 * easeOut(seg(0.1, T0 + 0.2)) * (1 - 0.9 * easeIn(seg(T1, T2))), 1, '#b98cff');
    prop(1, 'circle', x, c.ay + 0.1, z, r * easeOut(seg(0.1, 0.5)), 0.5 * (1 - seg(T1, T2)), '#b98cff');
  }
  beats(T0, T1, 18, (i) => {
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.pull(u, x, z, 0.55);
      if (i % 3 === 0) st.kit.hurt(u, pw() * 0.07, false);
    }
    // Light, dust and the ground itself streaming into it.
    for (let j = 0; j < 3; j++) {
      const a = rnd(i, j) * TAU;
      const d = r * (0.5 + rnd(i, j + 4) * 0.6);
      const sx = x + Math.sin(a) * d;
      const sz = z + Math.cos(a) * d;
      card({ tile: 'glint', x: sx, y: c.ay + 0.4, z: sz, size: 0.8, grow: 0.3, life: 0.45, vx: (x - sx) / 0.45, vz: (z - sz) / 0.45, vy: 2.2 / 0.45, hot: 1, color: j ? '#b98cff' : c.core });
    }
    floor('swirl', x, z, r * 1.8, 0.5, { grow: 0.2, spin: 7, alpha: 0.45, color: '#b98cff', rot: i });
    if (i % 4 === 0) sound('gather', x, z, 80, 0.5);
    shake(0.06 * felt(x, z));
  });
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, c.ay + 0.5, z, r * 0.85, pw() * 0.75, 1.7);
    st.kit.stop(0.08);
    frame(0.04, '#e9dcff');
    wham(1.1 * k);
    card({ tile: 'flare', x, y, z, size: r * 4, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    card({ tile: 'heptagram', x, y, z, size: r, grow: 2.2, life: 0.5, spin: 5, hot: 0.9, color: '#b98cff' });
    card({ book: 'blast', x, y, z, size: r * 1.4, grow: 1.5, life: 0.6, hot: 0.7, body: 0.5, color: '#b98cff' });
    ringOut(x, z, 2, r * 3.6, 0.5, { hot: 1 });
    ringOut(x, z, 1.5, r * 2.8, 0.7, { tile: 'ripples', delay: 0.05, color: '#b98cff' });
    sparks(x, y, z, 70, 22, { life: 1, size: 0.34, color: c.core, fadeTo: '#7a4dff', gravity: 6, drag: 1 });
    scorch(x, z, r * 0.55);
    light(x, y, z, 14, r * 6, 0.8, '#b98cff');
    sound('explosion', x, z, 110, 1);
    sound('boom', x, z, 110, 1);
  }
  if (during(T2, T2 + 0.45)) prop(2, 'dome', x, c.ay, z, lerp(1, r, easeOut(seg(T2, T2 + 0.45))), 1 - seg(T2, T2 + 0.45), '#b98cff');
});

// Prism Ray: white light between the hands, a cut crystal in front of it, and out of the crystal every colour there is,
// fanned wide across the field. It goes where you turn. Then the crystal bursts.
const SEVEN = ['#ff5a6e', '#ff9f43', '#ffe14d', '#5dff8f', '#4dd8ff', '#6f8bff', '#c77dff'];
defineAct('prismray', 2.6, () => {
  const T0 = 0.5;
  const T1 = 1.95;
  const REACH = 32;
  const h = hand();
  const gx = ax(2);
  const gz = az(2);
  dusk(0.4 * sm(seg(0.05, T0)) * (1 - seg(T1, T1 + 0.4)), '#0c0a1e');
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 1);
    sound('shimmer', st.p.x, st.p.z, 60, 0.8);
  }
  if (st.t < T1) {
    // The crystal comes together out of the seven colours.
    const k = easeOut(seg(0.05, 0.4));
    prop(6, 'gem', gx, h.y, gz, 1.7 * k * (1 + 0.04 * Math.sin(st.t * 30) * seg(T0, T0 + 0.1)), k).m = st.t * (st.t < T0 ? 7 : 2.5);
    if (st.t < T0)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + st.t * 6;
        const r = 2.4 * (1 - easeIn(seg(0.05, T0)));
        card({ tile: 'light', x: gx + Math.cos(st.p.yaw) * Math.cos(a) * r, y: h.y + Math.sin(a) * r, z: gz - Math.sin(st.p.yaw) * Math.cos(a) * r, size: 0.75, life: 0.09, hot: 0.4, color: SEVEN[i] });
      }
  }
  if (on(T0)) {
    kick(2.4);
    flash(0.15);
    shake(0.4);
    SEVEN.forEach((col, i) => card({ tile: 'ring', x: gx, y: h.y, z: gz, size: 1 + i * 0.55, grow: 2, life: 0.35, delay: i * 0.03, face: 'yaw', yaw: st.p.yaw, hot: 0.1, alpha: 0.55, color: col }));
    sound('boom', st.p.x, st.p.z, 70, 1);
    sound('shimmer', st.p.x, st.p.z, 70, 1);
  }
  if (on(T1)) {
    // The crystal goes: a burst of every colour, and what's left of the light down the line.
    SEVEN.forEach((col, i) => {
      sparks(gx, h.y, gz, 9, 9, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: col, gravity: 5, drag: 1.6 });
      card({ tile: 'ring', x: ax(4 + i * 4), y: h.y, z: az(4 + i * 4), size: 2 + i * 0.4, grow: 2.2, life: 0.45, delay: i * 0.03, face: 'yaw', yaw: st.p.yaw, hot: 0.3, color: col });
    });
    sound('cast_ice', st.p.x, st.p.z, 70, 1);
  }
  if (!during(T0, T1 + 0.2)) return;
  const ex = ax(REACH);
  const ez = az(REACH);
  const w = easeOut(seg(T0, T0 + 0.14)) * (1 - seg(T1, T1 + 0.2));
  // White in; every colour out.
  if (st.t < T1) propTo(0, 'beam', h.x, h.y, h.z, gx, h.y, gz, 0.12 * w, 1, '#ffffff');
  // (Wide at the far end; what it burns is what it covers.)
  const WIDE = 7;
  propTo(1, 'spectrum', gx, h.y, gz, ex, h.y - 0.3, ez, 0.8 * w, Math.min(1, w * 1.2)).h = WIDE * w;
  const hue = SEVEN[Math.floor(st.t * 14) % 7];
  glow(ax(9), h.y, az(9), 4, 12, hue);
  shake(0.14);
  beats(T0, T1, 11, (i) => {
    along(h.x, h.z, ex, ez, WIDE).forEach((u, j) => {
      const dx = u.x - gx;
      const dz = u.z - gz;
      const far = dx * Math.sin(st.p.yaw) + dz * Math.cos(st.p.yaw);
      if (Math.abs(dx * Math.cos(st.p.yaw) - dz * Math.sin(st.p.yaw)) > Math.max(2.2, WIDE * Math.pow(clamp01(far / REACH), 0.62))) return;
      st.kit.hurt(u, pw() * 0.092, false);
      st.kit.shove(u, st.p.x, st.p.z, 0.35);
      const col = SEVEN[(i + j) % 7];
      card({ tile: 'burst', x: u.x, y: chest(u), z: u.z, size: 2.2, grow: 1.6, life: 0.22, hot: 0.5, color: col, rot: rnd(i, u.uid) * TAU });
      sparks(u.x, chest(u), u.z, 4, 7, { life: 0.4, size: 0.24, color: '#ffffff', fadeTo: col, drag: 2, gravity: 4 });
    });
    // Rings of one colour after another run down it.
    card({ tile: 'ring', x: ax(3), y: h.y, z: az(3), size: 1.4, grow: 2, life: 0.4, face: 'yaw', yaw: st.p.yaw, vx: Math.sin(st.p.yaw) * 44, vz: Math.cos(st.p.yaw) * 44, hot: 0.1, alpha: 0.5, color: SEVEN[i % 7] });
    if (i % 3 === 0) sound('cast_light', st.p.x, st.p.z, 60, 0.5);
  });
});

// Thousand Blades: a wheel of light opens in the sky, and out of it fall blades as long as a lance, one after another,
// each to stand in the ground where it fell. Then all of them go up at once.
defineAct('thousandblades', 3.1, () => {
  const c = st.c;
  follow(0.4);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 7;
  const N = 14;
  const T1 = 0.55;
  const T2 = 2.45;
  const SKY = 17;
  const step = 0.115;
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('shimmer', x, z, 90, 1);
  }
  dusk(0.3 * sm(seg(0, 0.4)) * (1 - seg(T2, T2 + 0.5)), '#0a0616');
  if (st.t < T2 + 0.2) {
    prop(15, 'circle', x, y + SKY + 5, z, r * 2 * easeOut(seg(0, 0.4)), 0.9 * (1 - seg(T2, T2 + 0.2)));
    prop(14, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.4)), 0.6 * (1 - seg(T2, T2 + 0.2)));
  }
  const foes = st.kit.foes(x, z, r);
  for (let i = 0; i < N; i++) {
    const s = rainSpot(i, r * 0.9, st.t < T1 + i * step + 0.02 ? foes : [], c.key);
    // (Where each one falls is settled as it's let go: remembered, so it stands where it landed.)
    if (on(T1 + i * step)) {
      c.mem[2 + i * 2] = s.x;
      c.mem[3 + i * 2] = s.z;
    }
    const bx = c.mem[2 + i * 2];
    const bz = c.mem[3 + i * 2];
    if (bx === undefined) continue;
    if (plant(i, 'dagger', bx, bz, 4.6, SKY, T1 + i * step, 0.2, T2 + 0.25)) {
      const by = ground(bx, bz);
      st.kit.blast(bx, by + 0.5, bz, 2.7, share(foes.length, N) * 0.7, 0.3, true);
      card({ tile: 'cross', x: bx, y: by + 0.5, z: bz, size: 3.4, grow: 1.4, life: 0.2, hot: 1, color: c.core });
      card({ tile: 'light', x: bx, y: by + 5, z: bz, size: 9, stretch: 0.16, life: 0.3, hot: 1, hold: 0.4, color: c.core });
      floor('ring', bx, bz, 0.8, 0.35, { grow: 7, hot: 0.9 });
      sparks(bx, by + 0.3, bz, 8, 7, { life: 0.4, size: 0.24, color: c.core, fadeTo: c.color, gravity: 6, drag: 2 });
      light(bx, by + 1, bz, 5, 12, 0.25);
      shake(0.2 * felt(bx, bz));
      sound(i % 2 ? 'hit_spell' : 'block', bx, bz, 80, 0.6);
    }
  }
  if (on(T2)) {
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.3, 0.9, true);
    crater(x, z, r * 0.6);
    for (let i = 0; i < N; i++) {
      const bx = c.mem[2 + i * 2];
      const bz = c.mem[3 + i * 2];
      if (bx === undefined) continue;
      card({ tile: 'column', x: bx, y: ground(bx, bz), z: bz, size: 2.4, tall: 5, life: 0.35, face: 'stand', hot: 1, hold: 0.5 });
      card({ tile: 'flare', x: bx, y: ground(bx, bz) + 1, z: bz, size: 5, grow: 1.4, life: 0.25, hot: 1, color: c.core });
    }
    ringOut(x, z, 2, r * 3.4, 0.5, { hot: 1 });
    wham(0.9 * felt(x, z));
    flash(0.25 * felt(x, z));
    light(x, y + 2, z, 12, r * 5, 0.6);
    sound('explosion', x, z, 100, 0.8);
    sound('shimmer', x, z, 100, 1);
  }
});

// Chrono Lock: a clock is laid on the ground round you, its cogs standing out of the air at its edge, and everyone on
// it stops. Four strokes of it, the long hand leaping a quarter at each, and each costs them. Then time comes back all
// at once.
const BRASS = '#ffcf5e';
defineAct('chronolock', 3.9, () => {
  const c = st.c;
  const r = c.rad || 10;
  const T1 = 0.4;
  const T2 = 3.3;
  const TICK = (T2 - T1 - 0.7) / 4;
  if (on(0)) {
    casting(1.3, 'compass');
    c.mem[0] = st.p.x;
    c.mem[1] = st.p.z;
    sound('shimmer', st.p.x, st.p.z, 60, 1);
    sound('charge', st.p.x, st.p.z, 60, 0.6);
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  dusk(0.42 * sm(seg(0.1, T1)) * (1 - seg(T2, T2 + 0.35)), '#0a0c26');
  // The hands: spun up to twelve as it's laid; then a quarter a stroke, each with a little overshoot; then back round.
  let strokes = 0;
  for (let i = 0; i < 4; i++) {
    const k = seg(T1 + 0.7 + i * TICK, T1 + 0.7 + i * TICK + 0.16);
    strokes += k >= 1 ? 1 : k + 0.25 * Math.sin(k * Math.PI);
  }
  const big = c.yaw + (st.t < T1 ? -TAU * 1.5 * (1 - easeOut(seg(0, T1))) : (strokes * TAU) / 4) * -1 + TAU * 3 * easeIn(seg(T2, T2 + 0.35));
  const turn = st.t < T1 ? st.t * 6 : T1 * 6 + strokes * 0.7 + Math.max(0, st.t - T2) * 14; // (the cogs move only when it strikes)
  const a = 1 - seg(T2 + 0.15, T2 + 0.45);
  if (a > 0) {
    const f = prop(0, 'clock', x, 0, z, r, a, BRASS);
    f.h = easeOut(seg(0, T1));
    f.m = big;
    f.k = c.yaw - 0.5 - strokes * 0.13;
    for (let i = 0; i < 6; i++) {
      const q = c.yaw + ((i + 0.5) / 6) * TAU;
      const k = easeOut(seg(0.08 + i * 0.05, 0.4 + i * 0.05)) * (1 - easeIn(seg(T2 + 0.1, T2 + 0.4)));
      const R = 1.3 + (i % 2) * 0.8;
      const cx = x + Math.sin(q) * (r + 0.6);
      const cz = z + Math.cos(q) * (r + 0.6);
      const g = prop(1 + i, 'cog', cx, ground(cx, cz) + lerp(-R, 0.5 + (i % 2) * 0.5, k), cz, R, Math.min(1, k * 3), BRASS);
      g.nx = Math.sin(q);
      g.ny = 0.25;
      g.nz = Math.cos(q);
      g.m = turn * (i % 2 ? 1 : -1.6);
    }
  }
  if (on(T1)) {
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw() * 0.3, 0, true)) st.kit.stun(u, T2 - T1);
    frame(0.03, '#fff3c4');
    ringOut(x, z, 2, r * 2.2, 0.4, { hot: 0.6, color: BRASS });
    wham(0.5);
    // Dust, stopped where it was in the air.
    for (let i = 0; i < 46; i++) {
      const q = rnd(i, 1) * TAU;
      const d = Math.sqrt(rnd(i, 2)) * r * 0.95;
      const gx = x + Math.sin(q) * d;
      const gz = z + Math.cos(q) * d;
      card({ tile: 'glint', x: gx, y: ground(gx, gz) + 0.4 + rnd(i, 3) * 4, z: gz, size: 0.3 + rnd(i, 4) * 0.35, life: T2 - T1, hold: 0.95, hot: 0.8, color: i % 3 ? BRASS : '#bcd0ff' });
    }
    sound('drum', x, z, 80, 1);
    sound('block', x, z, 80, 0.8);
  }
  beats(T1 + 0.7, T2, 4, (i) => {
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.hurt(u, pw() * 0.175, false);
      card({ tile: 'compass', x: u.x, y: u.y + u.def.scale * 2.3, z: u.z, size: 1.4, grow: 1.15, life: 0.5, spin: 4, hot: 0.6, color: BRASS });
      card({ tile: 'cross', x: u.x, y: chest(u), z: u.z, size: 1.8, grow: 1.3, life: 0.18, hot: 0.8, color: c.core });
      sparks(u.x, chest(u), u.z, 5, 5, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: BRASS, drag: 3 });
    }
    ringOut(x, z, 1, r * 2, 0.45, { alpha: 0.5, hot: 0.4, color: BRASS });
    shake(0.2);
    sound(i === 3 ? 'clang_big' : 'tap', x, z, 80, 1);
    sound('drum', x, z, 80, 0.6);
  });
  if (on(T2)) {
    // Time, all at once.
    ringOut(x, z, r * 0.8, r * 2.6, 0.45, { hot: 0.8, color: '#bcd0ff' });
    motes(x, z, r, 26, c.key, BRASS, 7);
    shake(0.4 * felt(x, z));
    sound('cast_whoosh', x, z, 80, 1);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// EARTH.

// Earthen Fangs: a stamp, and rock comes up out of the ground ahead of you in a spreading wedge, row behind row,
// throwing whoever stood there.
defineAct('earthenfangs', 2, () => {
  const c = st.c;
  const ROWS = 4;
  const at = (j: number, k: number) => {
    const d = 3.2 + j * 2.9;
    const s = (k - j / 2) * 2.5;
    return { x: lx(d, s), z: lz(d, s), d };
  };
  if (on(0)) {
    casting(1.1);
    sound('slam', st.p.x, st.p.z, 50, 0.9);
    ringOut(st.p.x, st.p.z, 1, 7, 0.3, { color: c.color });
    rubble(st.p.x, st.p.y + 0.2, st.p.z, 8, 6);
    shake(0.3);
  }
  let slot = 0;
  for (let j = 0; j < ROWS; j++) {
    for (let k = 0; k <= j; k++) {
      const q = at(j, k);
      spike(slot++, 'crag', q.x, q.z, 2.6 + j * 0.9 + (k % 2) * 0.5, 0.9 + j * 0.16, 0.12 + j * 0.09, 1.5 + j * 0.06, c.yaw + (k - j / 2) * 0.5);
    }
  }
  beats(0.12, 0.12 + ROWS * 0.09, ROWS, (j) => {
    const mx = lx(3.2 + j * 2.9);
    const mz = lz(3.2 + j * 2.9);
    const my = ground(mx, mz);
    st.kit.blast(mx, my + 0.5, mz, 2 + j * 1.25, pw() * 0.45, 0.95, true);
    for (let k = 0; k <= j; k++) {
      const q = at(j, k);
      rubble(q.x, my + 0.3, q.z, 7, 8);
      floor('crackle', q.x, q.z, 3, 1.6, { grow: 1.2, alpha: 0.8, color: c.color, rot: k + j });
    }
    dust(mx, my + 0.6, mz, 2 + j, 3);
    ringOut(mx, mz, 1, 5 + j * 2.5, 0.35, { color: c.color });
    light(mx, my + 1, mz, 4, 12, 0.3);
    shake((0.25 + j * 0.1) * felt(mx, mz));
    sound(j === ROWS - 1 ? 'slam' : 'rumble', mx, mz, 70, 0.8);
  });
});

// Titan's Throw: a boulder the size of a cart torn out of the ground beside you, hung over your head, and thrown. It
// lands like a house falling.
defineAct('titansthrow', 2.7, () => {
  const c = st.c;
  const T0 = 0.55;
  const T1 = 1.3;
  follow(T0);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 6.5;
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('rumble', st.p.x, st.p.z, 50, 1);
    rubble(ax(0.5, 1.6), st.p.y + 0.3, az(0.5, 1.6), 14, 7);
    dust(ax(0.5, 1.6), st.p.y + 0.4, az(0.5, 1.6), 2, 3);
    scorch(ax(0.5, 1.6), az(0.5, 1.6), 1.2);
  }
  if (st.t < T1) {
    const lift = easeOut(seg(0, T0));
    const fly = seg(T0, T1);
    const sx = ax(0.5, 1.6 * (1 - lift));
    const sz = az(0.5, 1.6 * (1 - lift));
    const sy = st.p.y + 0.3 + 4.4 * lift;
    const bx = lerp(sx, x, fly);
    const bz = lerp(sz, z, fly);
    const by = lerp(sy, y + 1.4, fly) + Math.sin(fly * Math.PI) * 8;
    propTo(0, 'rock', bx, by, bz, fly > 0 ? x : bx, fly > 0 ? y : by + 1, fly > 0 ? z : bz, 3.2 * (0.4 + 0.6 * lift), 1);
    if (fly > 0) prop(1, 'circle', x, y + 0.1, z, r * 0.9, 0.7);
  }
  if (on(T0)) {
    kick(2);
    sound('swing_heavy', st.p.x, st.p.z, 50, 1);
    sound('dive', st.p.x, st.p.z, 60, 0.7);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.4;
    spike(2 + i, 'crag', x + Math.sin(a) * r * 0.55, z + Math.cos(a) * r * 0.55, 3 + (i % 3) * 1.1, 1.1 + (i % 2) * 0.3, T1 + 0.02 + (i % 3) * 0.03, T1 + 1.3, a);
  }
  if (on(T1)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw(), 1.6);
    st.kit.stop(0.09);
    frame(0.03, '#fff0c8');
    wham(1.1 * k);
    card({ tile: 'flare', x, y: y + 1.5, z, size: r * 3, grow: 1.4, life: 0.25, hot: 1, color: c.core });
    card({ book: 'boom', x, y: y + 1.5, z, size: r * 1.8, grow: 1.3, life: 0.7, hot: 0.6 });
    floor('impact', x, z, r * 2, 0.4, { grow: 2, hot: 1, color: c.core });
    floor('crackle', x, z, r * 2.2, 2.2, { grow: 1.2, alpha: 0.9, color: c.color });
    ringOut(x, z, 2, r * 4, 0.5);
    ringOut(x, z, 1.5, r * 3, 0.8, { tile: 'puffRing', smoke: true, delay: 0.06, color: '#6a5844', alpha: 0.7 });
    rubble(x, y + 0.5, z, 50, 16);
    dust(x, y + 1, z, r, 9);
    scorch(x, z, r * 0.55);
    light(x, y + 2, z, 10, r * 5, 0.6);
    sound('slam', x, z, 110, 1);
    sound('explosion', x, z, 110, 0.7);
    sound('rumble', x, z, 110, 1);
  }
});

// Worldshaker: the staff driven into the ground three times. Each time a ring of rock stands up further out, and
// everyone on their feet is thrown off them.
defineAct('worldshaker', 2.7, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 10;
  const T = [0.45, 0.9, 1.35];
  if (on(0)) {
    casting(1.4, 'heptagram');
    sound('charge', p.x, p.z, 50, 0.7);
    c.mem[0] = p.x;
    c.mem[1] = p.z;
  }
  if (st.t < T[0]) {
    c.mem[0] = p.x;
    c.mem[1] = p.z;
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  T.forEach((t0, k) => {
    const ring = (r * (k + 1)) / 3;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + k * 0.63;
      // (None of the outer ones straight behind you: that is where you're being watched from, and it would stand in the way.)
      if (k && Math.cos(a - c.yaw) < -0.55) continue;
      spike(k * 5 + i, 'crag', x + Math.sin(a) * ring, z + Math.cos(a) * ring, 2.4 + k * 1.1 + (i % 2) * 0.6, 0.9 + k * 0.3, t0 + 0.02, t0 + 1, a);
    }
    if (!on(t0)) return;
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw() * 0.34, 0.9, true)) st.kit.stun(u, 0.9);
    crater(x, z, ring * 0.7);
    st.kit.stop(0.04);
    wham(0.6 + k * 0.2);
    ringOut(x, z, 2, r * (1.6 + k * 0.8), 0.45, { hot: 0.9 });
    ringOut(x, z, 1.5, r * (1.2 + k * 0.7), 0.7, { tile: 'puffRing', smoke: true, delay: 0.05, color: '#6a5844', alpha: 0.7 });
    floor('crackle', x, z, ring * 2.3, 2, { grow: 1.15, alpha: 0.9, color: c.color, rot: k * 1.3 });
    floor('impact', x, z, 4 + k * 2, 0.35, { grow: 2, hot: 1, color: c.core });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + k * 0.63;
      rubble(x + Math.sin(a) * ring, y + 0.4, z + Math.cos(a) * ring, 8, 9);
    }
    dust(x, y + 0.6, z, ring, 5);
    light(x, y + 1.5, z, 8, r * 3, 0.4);
    sound('slam', x, z, 100, 1);
    sound('rumble', x, z, 100, 0.8);
  });
});

// Stone Bulwark: rock stands up all round you and throws back whoever was close; what's left of it turns blows for a
// while after.
defineAct('bulwark', 2, () => {
  const c = st.c;
  const p = st.p;
  if (on(0)) {
    c.mem[0] = p.x;
    c.mem[1] = p.z;
    casting(1.2, 'heptagram');
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + c.yaw + TAU / 16;
    // (Lower at your back, where you're watched from: a wall there would be all anyone saw.)
    const back = Math.cos(a - c.yaw) < -0.3;
    spike(i, 'crag', x + Math.sin(a) * 2.9, z + Math.cos(a) * 2.9, back ? 1.3 : 3 + (i % 2), back ? 0.9 : 1.2, 0.1 + (i % 4) * 0.02, 1.9, a);
  }
  if (on(0.1)) {
    st.kit.ward(pw());
    for (const u of st.kit.blast(x, y + 0.5, z, 5, pw() * 0.18, 1.2, true)) st.kit.stun(u, 0.6);
    ringOut(x, z, 1.5, 13, 0.4, { hot: 0.9 });
    ringOut(x, z, 1, 9, 0.7, { tile: 'puffRing', smoke: true, delay: 0.05, color: '#6a5844', alpha: 0.7 });
    floor('crackle', x, z, 7, 1.8, { grow: 1.2, alpha: 0.9, color: c.color });
    rubble(x, y + 0.4, z, 36, 10);
    dust(x, y + 0.6, z, 3.5, 6);
    card({ tile: 'flare', x, y: y + 1.2, z, size: 6, grow: 1.4, life: 0.22, hot: 1, color: c.core });
    light(x, y + 1.5, z, 7, 14, 0.4);
    shake(0.5);
    punch(0.3);
    sound('slam', x, z, 60, 1);
    sound('block', x, z, 60, 0.8);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// WIND.

// Vacuum Blades: three cuts of the hand, five blades of wind: two flat, two on edge, and one down the middle. They go
// through whatever they meet and keep going.
defineAct('vacuumblades', 0.9, () => {
  const c = st.c;
  const loose = (a: number, upright: boolean, size: number, great = false) => {
    const from = hand();
    // (Along the lie of the ground to where it's aimed, not dead level: uphill that would bury them, downhill clear every head.)
    const rise = (c.ay + 1 - from.y) / Math.max(4, c.dist);
    const to = { x: from.x + Math.sin(c.yaw + a) * 40, y: from.y + rise * 40, z: from.z + Math.cos(c.yaw + a) * 40 };
    st.kit.shoot(from, to, 36, pw() * 0.24, 0, size, { spell: great ? 'vacuum.great' : upright ? 'vacuum.up' : 'vacuum', pierce: true, life: 0.75 });
  };
  const cut = (k: number) => {
    const h = hand();
    card({ tile: 'swirl', x: h.x, y: h.y, z: h.z, size: 2 * k, grow: 2, life: 0.3, spin: 10, hot: 0.8 });
    card({ tile: 'ripples', x: h.x, y: h.y, z: h.z, size: 0.8 * k, grow: 3.4, life: 0.24, face: 'yaw', yaw: c.yaw, hot: 0.9 });
    // The air it leaves by, driven out of the way; and the ground scored under it.
    streak(h.x, h.y - 0.5, h.z, lx(26), ground(lx(26), lz(26)) + 0.4, lz(26), 0.35 * k, 0.4, '#e8fff4');
    ringOut(st.p.x, st.p.z, 1, 9 * k, 0.3, { hot: 0.6 });
    floor('swirl', lx(2.5), lz(2.5), 5 * k, 0.4, { grow: 1.8, spin: 8, alpha: 0.6 });
    sparks(lx(2), h.y - 0.8, lz(2), 10, 12, { life: 0.5, size: 0.24, color: c.core, fadeTo: c.color, gravity: 5, drag: 1.4 }, true);
    sound('swing', st.p.x, st.p.z, 40, 0.8);
    shake(0.16 * k);
  };
  if (on(0)) {
    casting(1);
    sound('cast_wind', st.p.x, st.p.z, 50, 1);
  }
  if (on(0.06)) {
    loose(-0.2, false, 1.2);
    loose(0.2, false, 1.2);
    cut(1);
  }
  if (on(0.2)) {
    loose(-0.09, true, 1.2);
    loose(0.09, true, 1.2);
    cut(1);
  }
  if (on(0.36)) {
    loose(0, false, 2.4, true);
    cut(1.8);
    kick(1.6);
    lines(0.4);
    sound('swing_heavy', st.p.x, st.p.z, 60, 1);
  }
});

// Cyclone: a whirlwind stood up in the middle of them. It drags them in, takes them off the ground, turns them over
// and over, and when it's done with them throws them out.
defineAct('cyclone', 3.7, () => {
  const c = st.c;
  follow(0.3);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 7;
  const T0 = 0.3;
  const T1 = 3.1;
  if (on(0)) {
    casting(1.3);
    sound('cast_wind', x, z, 90, 1);
  }
  if (during(0.1, T1 + 0.4)) {
    const a = easeOut(seg(0.1, 0.5)) * (1 - seg(T1, T1 + 0.4));
    const up = easeOut(seg(0.1, 0.6));
    const wide = lerp(3, 5.6, seg(0.1, T1));
    const tall = 14 * up;
    dusk(0.28 * a, '#0c2420');
    prop(0, 'twister', x, y, z, wide, a * 0.85, '#6fc9a8').h = tall;
    prop(1, 'twister', x, y, z, wide * 0.6, a * 0.45, '#9fe6cc').h = tall * 1.1;
    // The winds of it, seen: winding up from a narrow foot, faster than the eye goes round.
    for (let i = 0; i < 6; i++) {
      const top = tall * (0.45 + 0.11 * i);
      const w = wide * (0.62 + 0.085 * i);
      const e = -st.t * (9 - i * 0.6) + i * 1.05;
      const b = ribbon(2 + i, x, y + top, z, x + Math.sin(e) * w, y + top, z + Math.cos(e) * w, -5.4, 0.55 + 0.12 * i, a * 0.8, i % 2 ? '#d8fff0' : c.color);
      b.k = (top * 0.9) / 5.4;
      b.m = -0.13;
    }
    glow(x, y + 4, z, 6, 18, c.core);
  }
  beats(T0, T1, 14, (i) => {
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.pull(u, x, z, 1);
      if (Math.hypot(u.x - x, u.z - z) < 3.8) {
        const a = Math.atan2(u.x - x, u.z - z) + 1.4;
        st.kit.hurt(u, pw() * 0.05, false);
        if (i % 2 === 0) st.kit.launch(u, 6.5, 0.15, Math.sin(a) * 2, Math.cos(a) * 2);
      }
    }
    floor('swirl', x, z, r * 1.9, 0.5, { grow: 0.5, spin: 9, alpha: 0.8, rot: i });
    card({ tile: 'debris', x: x + Math.sin(i * 2.4) * 3, y: y + 0.6, z: z + Math.cos(i * 2.4) * 3, size: 0.7, vy: 7, vx: Math.cos(i * 2.4) * 5, vz: -Math.sin(i * 2.4) * 5, spin: 7, life: 1, color: '#4a3b2c', body: 1, hot: 0 });
    sparks(x, y + 0.4, z, 8, 7, { life: 0.7, size: 0.26, color: c.core, fadeTo: c.color, gravity: -5, drag: 1.4 }, true);
    if (i % 2) card({ tile: 'puff', smoke: true, x: x + Math.sin(i) * 2, y: y + 0.4, z: z + Math.cos(i) * 2, size: 2.6, grow: 2, life: 0.8, vy: 4, color: '#cfe8dc', alpha: 0.3 });
    shake(0.06 * felt(x, z));
    if (i % 4 === 0) sound('cast_wind', x, z, 80, 0.5);
  });
  if (on(T1)) {
    st.kit.blast(x, y + 0.5, z, r * 0.8, pw() * 0.35, 1.9, true);
    ringOut(x, z, 2, r * 3.4, 0.5, { hot: 0.9 });
    ringOut(x, z, 1.5, r * 2.6, 0.7, { tile: 'swirl', delay: 0.04, spin: 8 });
    card({ tile: 'flare', x, y: y + 3, z, size: r * 2, grow: 1.5, life: 0.25, hot: 1, color: c.core });
    sparks(x, y + 2, z, 40, 16, { life: 0.8, size: 0.3, color: c.core, fadeTo: c.color, gravity: 2, drag: 1 }, true);
    wham(0.8 * felt(x, z));
    sound('boom', x, z, 100, 0.9);
  }
});

// Downburst: the sky comes down. A column of air as wide as a courtyard, straight onto them, and they stay where it
// put them.
defineAct('downburst', 2, () => {
  const c = st.c;
  const T1 = 0.75;
  follow(T1 - 0.2);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 9;
  const SKY = 26;
  if (on(0)) {
    casting(1.3);
    sound('cast_wind', x, z, 90, 1);
    sound('dive', x, z, 90, 0.7);
  }
  if (st.t < T1 + 0.2) {
    prop(0, 'circle', x, y + SKY, z, r * 1.7 * easeOut(seg(0, 0.4)), 0.9 * (1 - seg(T1, T1 + 0.2)));
    prop(1, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.4)), 0.7 * (1 - seg(T1, T1 + 0.2)));
  }
  beats(0.1, T1, 10, (i) => {
    // The first of it, coming down in threads.
    const a = rnd(i, 1) * TAU;
    const d = Math.sqrt(rnd(i, 2)) * r;
    card({ tile: 'lance', x: x + Math.sin(a) * d, y: y + SKY - 2, z: z + Math.cos(a) * d, size: 0.7, tall: 8, life: 0.3, face: 'stand', vy: -(SKY - 2) / 0.3, alpha: 0.6, hot: 0.9 });
    floor('ring', x, z, r * 2, 0.3, { grow: 0.2, alpha: 0.5 });
  });
  if (on(T1)) {
    const k = felt(x, z);
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw(), 0.25)) st.kit.stun(u, 1.9);
    crater(x, z, r * 0.7);
    st.kit.stop(0.08);
    card({ tile: 'column', x, y, z, size: r * 1.7, tall: SKY / (r * 1.7), life: 0.4, face: 'stand', hot: 0.9, hold: 0.5, alpha: 0.85 });
    card({ tile: 'light', x, y, z, size: r * 2.4, tall: SKY / (r * 2.4), life: 0.5, face: 'stand', hot: 0.3, alpha: 0.6 });
    frame(0.03, '#f0fff8');
    wham(1.1 * k);
    floor('impact', x, z, r * 2.2, 0.4, { grow: 1.8, hot: 1, color: c.core });
    ringOut(x, z, 3, r * 4.4, 0.45, { hot: 1 });
    ringOut(x, z, 2, r * 3.4, 0.6, { tile: 'ripples', delay: 0.04 });
    ringOut(x, z, 2, r * 3, 0.9, { tile: 'puffRing', smoke: true, delay: 0.06, color: '#cfe8dc', alpha: 0.6 });
    floor('swirl', x, z, r * 2, 0.8, { grow: 1.3, spin: 6, alpha: 0.6 });
    sparks(x, y + 0.4, z, 60, r * 2.4, { life: 0.6, size: 0.3, color: c.core, fadeTo: c.color, drag: 2 }, true);
    light(x, y + 2, z, 12, r * 5, 0.5);
    sound('slam', x, z, 110, 1);
    sound('boom', x, z, 110, 1);
  }
  if (during(T1, T1 + 0.4)) prop(2, 'dome', x, y, z, lerp(2, r * 1.15, easeOut(seg(T1, T1 + 0.4))), 0.8 * (1 - seg(T1, T1 + 0.4)));
});

// Eye of the Storm: the wind goes round you in a wall, wider and wider, and you walk in the still middle of it. Blades
// of wind ride it; whatever it reaches is cut and carried off.
defineAct('eyeofstorm', 3.1, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 10;
  const T0 = 0.2;
  const T1 = 2.6;
  const R = lerp(3, r, easeOut(seg(T0, T1 - 0.4)));
  if (on(0)) {
    casting(1.4);
    sound('cast_wind', p.x, p.z, 60, 1);
  }
  if (during(T0, T1 + 0.3)) {
    const a = easeOut(seg(T0, T0 + 0.3)) * (1 - seg(T1, T1 + 0.3));
    for (let i = 0; i < 5; i++) {
      const ang = st.t * 6.5 + (i / 5) * TAU;
      const bx = p.x + Math.sin(ang) * R;
      const bz = p.z + Math.cos(ang) * R;
      // (Faint as it passes behind you: that side is where you're watched from, and it would blot the field out.)
      const seen = lerp(0.1, 0.75, clamp01((Math.cos(ang - c.yaw) + 0.5) / 1.2));
      propTo(i, 'crescent', bx, p.y + 1.3 + Math.sin(st.t * 4 + i) * 0.5, bz, bx + Math.cos(ang), p.y + 1.3, bz - Math.sin(ang), 4.6, a * seen, i % 2 ? c.core : c.color).h = 0.85;
    }
    // (No whirlwind drawn round you: you'd be looking out through it. The wall is its blades, and the ground it tears.)
    prop(5, 'circle', p.x, p.y + 0.1, p.z, R, a * 0.8);
  }
  beats(T0, T1, 11, (i) => {
    for (const u of st.kit.foes(p.x, p.z, R + 1.6)) {
      st.kit.hurt(u, pw() * 0.068, false);
      // (Carried out as far as the wall has got, and no further: it isn't done with them.)
      const d = Math.hypot(u.x - p.x, u.z - p.z);
      if (d < R) st.kit.shove(u, p.x, p.z, Math.min(1.1, R - d));
      card({ tile: 'trace', x: u.x, y: chest(u), z: u.z, size: 2.2, stretch: 3, life: 0.18, rot: rnd(i, u.uid) * TAU, hot: 1, color: c.core });
    }
    floor('swirl', p.x, p.z, R * 2.2, 0.45, { grow: 1.1, spin: 10, alpha: 0.55, rot: i });
    sparks(p.x, p.y + 0.5, p.z, 10, R * 2.4, { life: 0.5, size: 0.26, color: c.core, fadeTo: c.color, gravity: -3, drag: 1.6 }, true);
    shake(0.08);
    if (i % 3 === 0) sound('cast_wind', p.x, p.z, 60, 0.5);
  });
  if (on(T1)) {
    st.kit.blast(p.x, p.y + 0.5, p.z, r + 3, pw() * 0.3, 1.5, true);
    ringOut(p.x, p.z, 3, r * 3.6, 0.5, { hot: 1 });
    ringOut(p.x, p.z, 2, r * 3, 0.7, { tile: 'swirl', delay: 0.04, spin: 8 });
    wham(0.8);
    sound('boom', p.x, p.z, 80, 0.9);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// SHADOW.

const DARK = '#1c0a2a';
/** A flame the colour of the dark (it burns on the ground as fire does). */
const darkfire = (x: number, z: number, r: number, n: number, salt: number, life = 1.2) => fires(x, z, r, n, salt, 1.9, life, '#b04dff');

// Grasping Dark: the ground under them goes black, and chains come up out of it and take hold of each one. While they
// hold, they drink: what's taken from each comes to you.
const GRASP = 8;
defineAct('graspingdark', 3.1, () => {
  const c = st.c;
  follow(0.3);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 7;
  const T0 = 0.4;
  const T1 = 2.5;
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('cast_dark', x, z, 90, 1);
  }
  dusk(0.4 * sm(seg(0, 0.4)) * (1 - seg(T1, T1 + 0.5)), '#0a0414');
  if (st.t < T1 + 0.3) {
    const a = easeOut(seg(0, 0.4)) * (1 - seg(T1, T1 + 0.3));
    prop(15, 'circle', x, y + 0.1, z, r * easeOut(seg(0, 0.4)), 0.8 * a);
    // (The ground gone black under them.)
    beats(0, T1, 12, (i) => floor('puff', x + (rnd(i, 1) - 0.5) * r, z + (rnd(i, 2) - 0.5) * r, r * 1.3, 0.9, { smoke: true, color: DARK, alpha: 0.75, rot: i, grow: 1.1 }));
    beats(0.1, T1, 9, (i) => floor('swirl', x, z, r * 2, 0.6, { grow: 0.6, spin: -3, alpha: 0.5, smoke: true, color: DARK, rot: i }));
  }
  if (on(T0)) {
    const caught = st.kit.foes(x, z, r).slice(0, GRASP);
    c.mem[0] = caught.length;
    caught.forEach((u, i) => {
      c.mem[1 + i] = u.uid;
      st.kit.stun(u, T1 - T0);
      card({ tile: 'heptagram', x: u.x, y: u.y + 0.12, z: u.z, size: 2.6, grow: 1.2, life: T1 - T0, face: 'ground', spin: 2, hot: 0.8, hold: 0.9 });
    });
    sound('block', x, z, 80, 0.8);
  }
  const held: Unit[] = [];
  // Hands of it, up out of the ground behind each of them, over, and shut on them; what they hold burns between the
  // fingers as it's drawn out.
  if (st.t >= T0 - 0.3 && st.t < T1 + 0.3) {
    const near = st.kit.foes(x, z, r + 6);
    for (let i = 0; i < Math.max(4, c.mem[0] || 0); i++) {
      const u = near.find((q) => q.uid === c.mem[1 + i]);
      if (u) held.push(u);
      const s0 = u ? u.def.scale : 1;
      const a = i * 2.4 + 0.7;
      // (With nobody to hold, it gropes about for them.)
      const tx = u ? u.x : x + Math.sin(a) * r * 0.5;
      const tz = u ? u.z : z + Math.cos(a) * r * 0.5;
      // (From behind them, as you see it: so that it's seen coming over.)
      const e = c.yaw + Math.sin(i * 2.1) * 0.9;
      const bx = tx + Math.sin(e) * 3 * s0;
      const bz = tz + Math.cos(e) * 3 * s0;
      const by = ground(bx, bz) - 0.6;
      const up = easeOut(seg(T0 - 0.3, T0 - 0.05)) * (1 - easeIn(seg(T1, T1 + 0.3)));
      const g = u ? easeIn(seg(T0 - 0.05, T0 + 0.12)) : 0;
      const ty = u ? chest(u) + 0.2 : by + 2;
      const reachY = lerp(by + 6 + 0.3 * Math.sin(st.t * 5 + i), ty, g);
      const p = propTo(i, 'claw', bx, by, bz, lerp(bx, tx, 0.3 + 0.7 * g), lerp(by, reachY, up), lerp(bz, tz, 0.3 + 0.7 * g), 2.5 * Math.sqrt(s0), Math.min(1, up * 3), c.color);
      p.h = 1.5 * (1 - g);
      p.nx = (tx - bx) * 0.6;
      p.ny = -1 + g;
      p.nz = (tz - bz) * 0.6;
      p.m = i % 2 ? 1 : -1;
      p.k = 0.5 + 0.5 * g;
      if (on(T0 - 0.28)) card({ tile: 'puff', smoke: true, x: bx, y: by + 1, z: bz, size: 2.6, grow: 1.7, life: 0.8, color: DARK, alpha: 0.85 });
    }
  }
  // And the last two, as big as houses: up out of the ground to either side, open, and shut on the lot.
  if (during(T1 - 0.8, T1 + 0.45)) {
    const up = easeOut(seg(T1 - 0.8, T1 - 0.35)) * (1 - easeIn(seg(T1 + 0.15, T1 + 0.45)));
    const clap = easeIn(seg(T1 - 0.18, T1));
    const wx = Math.cos(c.yaw);
    const wz = -Math.sin(c.yaw);
    for (const s of [-1, 1]) {
      const out = lerp(r * 0.95, 1.3, clap);
      const bx = x + wx * s * (r + 0.5);
      const bz = z + wz * s * (r + 0.5);
      const by = ground(bx, bz) - 2;
      const p = propTo(13 + (s > 0 ? 1 : 0), 'claw', bx, by, bz, x + wx * s * out, lerp(by, y + 6.2 - 2.6 * clap, up), z + wz * s * out, 4.6, 1, c.color);
      p.h = 0.6;
      p.nx = -wx * s;
      p.ny = -0.25;
      p.nz = -wz * s;
      p.m = s;
      p.k = 0.35 + 0.65 * clap;
    }
  }
  beats(T0 + 0.25, T1, 5, (i) => {
    let took = 0;
    held.forEach((u, j) => {
      took += st.kit.hurt(u, pw() * 0.14, false);
      // What's drawn out of them, on its way to you.
      const d = Math.hypot(st.p.x - u.x, st.p.z - u.z) || 1;
      const life = Math.min(0.7, d / 26);
      card({ tile: 'wisp', x: u.x, y: chest(u), z: u.z, size: 1.4, grow: 0.5, life, vx: (st.p.x - u.x) / life, vz: (st.p.z - u.z) / life, hot: 0.8, rot: i + j });
      card({ tile: 'cross', x: u.x, y: chest(u), z: u.z, size: 2, grow: 1.3, life: 0.18, hot: 1 });
    });
    if (took > 0) {
      st.kit.mend(took * 0.3, 0);
      card({ tile: 'flare', x: st.p.x, y: st.p.y + 1.2, z: st.p.z, size: 2.6, grow: 1.4, life: 0.3, delay: 0.3, hot: 0.9 });
    }
    if (held.length) shake(0.12 * felt(x, z));
    sound('cast_dark', x, z, 80, 0.4);
  });
  if (on(T1)) {
    const near = st.kit.foes(x, z, r + 6);
    for (let i = 0; i < (c.mem[0] || 0); i++) {
      const u = near.find((q) => q.uid === c.mem[1 + i]);
      if (!u) continue;
      st.kit.hurt(u, pw() * 0.3, false);
      card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 3.6, life: 0.3, hot: 1 });
      sparks(u.x, chest(u), u.z, 12, 8, { life: 0.6, size: 0.28, color: c.core, fadeTo: c.color, gravity: 6, drag: 1.5 });
    }
    ringOut(x, z, 2, r * 3, 0.45, { hot: 1 });
    ringOut(x, z, 2, r * 2.2, 0.7, { tile: 'puffRing', smoke: true, color: DARK, alpha: 0.9 });
    floor('crackle', x, z, r * 1.8, 1.4, { grow: 1.1, color: c.color, hot: 0.8 });
    crater(x, z, r * 0.4);
    wham(1 * felt(x, z));
    sound('slam', x, z, 90, 1);
    sound('clang_big', x, z, 80, 0.7);
  }
});

// Nightpiercer: a lance of darkness thrown straight through everything in front of you. Where it passed, the air stays
// torn for a moment; then the tear lets go, all along its length.
defineAct('nightpiercer', 1.7, () => {
  const c = st.c;
  const REACH = 28;
  const T0 = 0.14;
  const T1 = 0.95;
  const y = c.py + 1.4;
  if (on(0)) {
    casting(1.2, 'heptagram');
    sound('cast_dark', st.p.x, st.p.z, 50, 1);
  }
  if (during(0, T0)) {
    const k = easeOut(seg(0, T0));
    propTo(0, 'spear', lx(0.6 - 3 * (1 - k), 0.8), y + 0.6, lz(0.6 - 3 * (1 - k), 0.8), lx(10), y, lz(10), 11 * k, 1).h = st.t * 9;
  }
  if (during(T0, T0 + 0.16)) {
    const d = lerp(0, REACH, seg(T0, T0 + 0.16));
    propTo(0, 'spear', lx(d - 4), y, lz(d - 4), lx(d + 6), y, lz(d + 6), 17, 1).h = st.t * 9;
    lines(0.5);
  }
  if (on(T0)) {
    kick(2);
    const hit = along(lx(0), lz(0), lx(REACH), lz(REACH), 1.9);
    hit.forEach((u, i) => {
      st.kit.hurt(u, pw() * 0.55, false);
      st.kit.stun(u, T1 - T0);
      card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 3.4, life: 0.3, hot: 1, rot: i });
    });
    streak(lx(0.5), y, lz(0.5), lx(REACH), y, lz(REACH), 0.9, 0.35);
    streak(lx(0.5), y, lz(0.5), lx(REACH), y, lz(REACH), 0.3, T1 - T0, '#ffffff');
    // The tear: dark hanging along the line, edged with light.
    for (let i = 0; i < 9; i++) {
      const d = 2 + i * 3;
      card({ tile: 'puff', smoke: true, x: lx(d), y, z: lz(d), size: 2.6, grow: 1.3, life: T1 - T0 + 0.2, color: DARK, alpha: 0.8, rot: i });
      card({ tile: 'crackle', x: lx(d), y, z: lz(d), size: 2.4, grow: 1.2, life: T1 - T0, rot: rnd(i, 1) * TAU, hot: 0.9, hold: 0.8 });
    }
    flash(0.15);
    shake(0.4);
    if (hit.length) st.kit.stop(0.05);
    sound('swing_heavy', st.p.x, st.p.z, 60, 1);
    sound('hit_heavy', lx(8), lz(8), 80, 0.8);
  }
  // The road it cut: a line of night that stays open, trembling; then black glass bursts up all along it.
  if (during(T0, T1 + 0.1)) {
    const w = propTo(1, 'wire', lx(1), y, lz(1), lx(REACH), y, lz(REACH), 1.5 * (1 - 0.5 * seg(T0, T1)) + 0.8 * easeIn(seg(T1 - 0.15, T1)), 1, c.color);
    w.h = 0;
    w.k = 0.8;
    w.m = 0.25;
    glow(lx(8), y, lz(8), 8, 20);
  }
  dusk(0.35 * seg(0, T0) * (1 - seg(T1 + 0.3, T1 + 0.7)), '#0a0416');
  for (let i = 0; i < 9; i++) {
    const d = 3 + i * 3;
    const s = (i % 2 ? 1 : -1) * 0.7;
    const at = T1 + i * 0.03;
    if (!during(at, T1 + 0.75)) continue;
    const up = easeOut(seg(at, at + 0.1)) * (1 - easeIn(seg(T1 + 0.45, T1 + 0.75)));
    const q = propTo(2 + i, 'crag', lx(d, s), ground(lx(d, s), lz(d, s)), lz(d, s), lx(d + 2, s * 2.4), 0, lz(d + 2, s * 2.4), 1.2 + rnd(i, 5) * 0.5, 1, c.color);
    q.h = (3.2 + rnd(i, 6) * 2.4) * up;
    q.m = 1;
    q.k = 0.5;
  }
  beats(T1, T1 + 0.3, 7, (i) => {
    const d = 2.5 + i * 3.9;
    const x = lx(d);
    const z = lz(d);
    st.kit.blast(x, y, z, 3.2, pw() * 0.45, 0.7, true);
    card({ book: 'blast', x, y, z, size: 5, grow: 1.4, life: 0.5, hot: 0.7, body: 0.6, rot: rnd(i, 2) * TAU });
    card({ tile: 'flare', x, y, z, size: 6, grow: 1.4, life: 0.2, hot: 1, color: c.core });
    card({ tile: 'heptagram', x, y, z, size: 2.4, grow: 1.8, life: 0.35, spin: -6, hot: 0.9 });
    ringOut(x, z, 1, 8, 0.35);
    sparks(x, y, z, 14, 9, { life: 0.6, size: 0.28, color: c.core, fadeTo: c.color, gravity: 5, drag: 1.5 });
    light(x, y, z, 7, 16, 0.3);
    shake(0.3 * felt(x, z));
    sound('boom', x, z, 90, 0.6);
  });
});

// Eclipse: a black sun over the field, and the light goes. Under it everything burns with a fire that gives none; and
// when it has burnt long enough, the sun comes down.
defineAct('eclipse', 5.1, () => {
  const c = st.c;
  follow(0.5);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 10;
  const T0 = 0.8;
  const T1 = 4;
  const T2 = 4.35;
  const SKY = 19;
  if (on(0)) {
    casting(1.6, 'heptagram');
    sound('portal_open', x, z, 110, 1);
    sound('rumble', x, z, 110, 1);
  }
  dusk(0.72 * sm(seg(0, 0.7)) * (1 - seg(T2 + 0.2, T2 + 0.75)), '#06030c');
  const fall = easeIn(seg(T1, T2));
  const sy = y + lerp(SKY, 2, fall);
  if (st.t < T2) {
    const k = easeOut(seg(0.05, T0));
    prop(0, 'void', x, sy, z, 5.5 * k * (1 - 0.5 * fall), 1);
    prop(1, 'circle', x, y + 0.1, z, r * k, 0.8, c.color);
    card({ tile: 'thickRing', x, y: sy, z, size: 13 * k * (1 - 0.5 * fall), life: 0.06, hot: 1, alpha: 0.8, color: '#ffffff' });
    glow(x, y + 2, z, 5, r * 2.5);
  }
  beats(T0, T1, 9, (i) => {
    const foes = st.kit.foes(x, z, r);
    for (const u of foes) st.kit.hurt(u, pw() * 0.075, false);
    darkfire(x, z, r * 0.95, 9, i * 13 + c.key, 1);
    // Its light, such as it is, falls on somebody.
    foes.slice(i % 2, (i % 2) + 3).forEach((u, j) => {
      streak(x, sy, z, u.x, chest(u), u.z, 0.35, 0.3);
      card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 3, life: 0.3, hot: 1, rot: i + j });
      st.kit.hurt(u, pw() * 0.02, false);
    });
    floor('swirl', x, z, r * 2, 0.6, { grow: 0.7, spin: -4, alpha: 0.5, smoke: true, color: DARK, rot: i });
    motes(x, z, r * 0.9, 5, i * 7, c.color, 4);
    shake(0.1 * felt(x, z));
    if (i % 3 === 0) sound('cast_dark', x, z, 100, 0.6);
  });
  if (on(T1)) {
    lines(0.8);
    sound('dive', x, z, 110, 1);
  }
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.4, 1.7);
    st.kit.stop(0.1);
    frame(0.05, '#e6c8ff');
    flash(0.5 * k);
    wham(1.3 * k);
    card({ tile: 'flare', x, y: y + 2, z, size: r * 5, grow: 1.4, life: 0.35, hot: 1, color: '#ffffff' });
    card({ book: 'blast', x, y: y + 2, z, size: r * 2, grow: 1.5, life: 0.8, hot: 0.7, body: 0.6 });
    card({ tile: 'heptagram', x, y: y + 2, z, size: r, grow: 2.4, life: 0.6, spin: -5, hot: 0.9 });
    floor('impact', x, z, r * 2.2, 0.4, { grow: 2, hot: 1, color: c.core });
    ringOut(x, z, 3, r * 4.6, 0.55, { hot: 1 });
    ringOut(x, z, 2, r * 3.6, 0.8, { tile: 'ripples', delay: 0.05 });
    ringOut(x, z, 2, r * 3, 1, { tile: 'puffRing', smoke: true, delay: 0.1, color: DARK, alpha: 0.7 });
    darkfire(x, z, r * 0.8, 14, c.key + 99, 2);
    sparks(x, y + 1, z, 80, 24, { life: 1.3, size: 0.36, color: c.core, fadeTo: c.color, gravity: 8, drag: 0.7 });
    smoke(x, y + 2, z, r, 10, 3, 3, DARK);
    scorch(x, z, r * 0.6);
    light(x, y + 3, z, 14, r * 6, 1);
    sound('explosion', x, z, 120, 1);
    sound('slam', x, z, 120, 1);
  }
  if (during(T2, T2 + 0.7)) prop(2, 'pillar', x, y, z, r * 0.4 * (1 - 0.5 * seg(T2 + 0.3, T2 + 0.7)), 1 - seg(T2 + 0.35, T2 + 0.7)).h = r * 2.6 * easeOut(seg(T2, T2 + 0.15));
});

// Reaper's Toll: a scythe as tall as a tower stands up out of the dark beside them, hangs a moment, and is swung
// through the whole of them at once.
defineAct('reaperstoll', 2.1, () => {
  const c = st.c;
  const T0 = 0.75;
  const T1 = 1;
  follow(T0 - 0.15);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 6.5;
  const L = 13;
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('cast_dark', x, z, 90, 1);
  }
  dusk(0.4 * sm(seg(0, 0.3)) * (1 - seg(T1, T1 + 0.6)), '#0a0414');
  if (st.t < T1 + 0.35) {
    // Its foot is planted beyond them. It stands up out of the dark, tips down low over them, and reaps: the head
    // swept round from one side to the other, level, through the whole of them, blade first.
    const LOW = 1.38; // the haft's lean from upright as it reaps: the blade comes through at a man's height
    const reach = L * Math.sin(LOW);
    const fx = x + Math.sin(c.yaw) * (reach - 1);
    const fz = z + Math.cos(c.yaw) * (reach - 1);
    const rise = easeOut(seg(0.05, 0.5));
    const drop = easeIn(seg(T0 - 0.2, T0 + 0.05));
    const swing = easeIn(seg(T0, T1));
    const ang = c.yaw + Math.PI + lerp(-1.25, 1.25, swing);
    const tilt = lerp(0.3, LOW, drop);
    const tx = fx + Math.sin(ang) * Math.sin(tilt) * L;
    const tz = fz + Math.cos(ang) * Math.sin(tilt) * L;
    const pr = propTo(0, 'scythe', fx, y - L * (1 - rise) * 0.6, fz, tx, y + Math.cos(tilt) * L, tz, L, clamp01(rise * 2) * (1 - seg(T1 + 0.1, T1 + 0.35)));
    // (The blade points the way the head is going round.)
    pr.m = 1;
    pr.nx = Math.cos(ang);
    pr.ny = 0;
    pr.nz = -Math.sin(ang);
    prop(1, 'circle', x, y + 0.1, z, r * rise, 0.8 * (1 - seg(T1, T1 + 0.2)));
    if (swing > 0 && swing < 1) propTo(2, 'crescent', x, y + 1.4, z, x + Math.cos(c.yaw), y + 1.4, z - Math.sin(c.yaw), r * 2.6, 1 - swing * swing).h = 0.1;
    glow(fx, y + 6, fz, 5, 20);
  }
  beats(0.1, T0, 5, (i) => {
    card({ tile: 'wisp', x: x + (rnd(i, 1) - 0.5) * r, y: y + 0.4, z: z + (rnd(i, 2) - 0.5) * r, size: 1.8, grow: 1.6, life: 0.6, vy: 2.5, body: 0.5, hot: 0.4 });
    floor('ring', x, z, r * 2, 0.3, { grow: 0.2, alpha: 0.5 });
  });
  if (on(T0)) {
    lines(0.7);
    sound('swing_heavy', x, z, 90, 1);
  }
  if (on(T0 + 0.17)) {
    const k = felt(x, z);
    const hit = st.kit.blast(x, y + 0.5, z, r, pw(), 1.2, true);
    for (const u of hit.slice(0, 12)) {
      card({ tile: 'wisp', x: u.x, y: chest(u), z: u.z, size: 2, grow: 1.8, life: 0.8, vy: 4, body: 0.6, hot: 0.5 });
      card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 3.6, life: 0.3, hot: 1 });
    }
    st.kit.stop(0.08);
    frame(0.03, '#e6c8ff');
    wham(1 * k);
    streak(x + Math.cos(c.yaw) * r * 1.4, y + 1.4, z - Math.sin(c.yaw) * r * 1.4, x - Math.cos(c.yaw) * r * 1.4, y + 1.4, z + Math.sin(c.yaw) * r * 1.4, 1.1, 0.4);
    ringOut(x, z, 2, r * 3.4, 0.45, { hot: 1 });
    darkfire(x, z, r * 0.8, 8, c.key, 1.4);
    sparks(x, y + 1, z, 40, 14, { life: 0.8, size: 0.3, color: c.core, fadeTo: c.color, gravity: 5, drag: 1.2 });
    light(x, y + 2, z, 10, r * 4, 0.5);
    sound('hit_heavy', x, z, 100, 1);
    sound('boom', x, z, 100, 0.8);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// LIGHT.

// Lances of Dawn: six spears of light fall and stand in a ring round them; light runs from spear to spear and holds
// them there; and then the whole ring goes up in one pillar.
defineAct('dawnlances', 2.9, () => {
  const c = st.c;
  follow(0.3);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 7;
  const N = 6;
  const T0 = 0.3;
  const T1 = 1.1;
  const T2 = 1.95;
  const L = 7;
  const at = (i: number) => ({ px: x + Math.sin((i / N) * TAU + c.yaw) * r * 0.85, pz: z + Math.cos((i / N) * TAU + c.yaw) * r * 0.85 });
  if (on(0)) {
    casting(1.4, 'compass');
    sound('cast_light', x, z, 90, 1);
  }
  for (let i = 0; i < N; i++) {
    const { px, pz } = at(i);
    if (plant(i, 'spear', px, pz, L, 20, T0 + i * 0.1, 0.18, T2 + 0.3)) {
      const py = ground(px, pz);
      st.kit.blast(px, py + 0.5, pz, 2.6, pw() * 0.15, 0.2, true);
      card({ tile: 'cross', x: px, y: py + 0.6, z: pz, size: 3, grow: 1.4, life: 0.2, hot: 0.8, color: '#ffffff' });
      card({ tile: 'light', x: px, y: py + 5, z: pz, size: 8, stretch: 0.12, life: 0.25, hot: 0.6, alpha: 0.6, hold: 0.4 });
      floor('ring', px, pz, 0.8, 0.35, { grow: 8, hot: 1 });
      sparks(px, py + 0.3, pz, 10, 8, { life: 0.5, size: 0.26, color: '#ffffff', fadeTo: c.color, gravity: 6, drag: 2 });
      light(px, py + 2, pz, 6, 14, 0.3);
      shake(0.25 * felt(px, pz));
      sound('block', px, pz, 80, 0.7);
    }
  }
  if (on(T1)) {
    for (const u of st.kit.foes(x, z, r)) st.kit.stun(u, T2 - T1 + 0.2);
    floor('compass', x, z, r * 1.9, T2 - T1 + 0.2, { grow: 1.05, spin: 1.5, alpha: 0.6, hot: 0.5, hold: 0.9 });
    sound('shimmer', x, z, 90, 1);
  }
  // The cage: light from each spear's head to the next, and to the one across.
  if (during(T1, T2)) {
    for (let i = 0; i < N; i++) {
      const a = at(i);
      const b = at((i + 1) % N);
      const top = (q: { px: number; pz: number }) => ground(q.px, q.pz) + L * 0.8;
      if (6 + i < 15) propTo(6 + i, 'beam', a.px, top(a), a.pz, b.px, top(b), b.pz, 0.16 * (1 + 0.3 * Math.sin(st.t * 30 + i)), 0.8);
    }
    prop(15, 'orb', x, y + L * 0.8, z, 0.4 + 1.1 * seg(T1, T2), 0.8, '#ffffff');
    glow(x, y + 3, z, 3 + 3 * seg(T1, T2), r * 3);
  }
  if (during(T2, T2 + 0.8)) prop(14, 'pillar', x, y, z, r * 0.6 * (1 - 0.5 * seg(T2 + 0.4, T2 + 0.8)), 1 - seg(T2 + 0.45, T2 + 0.8), '#fff3c4').h = 24 * easeOut(seg(T2, T2 + 0.15));
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.8, 1.4);
    crater(x, z, r * 0.6);
    st.kit.stop(0.08);
    frame(0.05, '#ffffff');
    flash(0.45 * k);
    wham(1.1 * k);
    card({ tile: 'flare', x, y: y + 2, z, size: r * 4.5, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    floor('impact', x, z, r * 2, 0.4, { grow: 2, hot: 1, color: '#ffffff' });
    ringOut(x, z, 2, r * 4, 0.5, { hot: 1 });
    ringOut(x, z, 1.5, r * 3, 0.7, { tile: 'ripples', delay: 0.05 });
    sparks(x, y + 1, z, 60, 20, { life: 1, size: 0.32, color: '#ffffff', fadeTo: c.color, gravity: 4, drag: 1 });
    motes(x, z, r, 20, c.key, '#ffffff', 7);
    light(x, y + 3, z, 16, r * 6, 0.9, '#ffffff');
    sound('explosion', x, z, 110, 0.8);
    sound('cast_light', x, z, 110, 1);
  }
});

// Sanctuary: a circle of morning on the ground where you stand. While it lasts, you and yours inside it are mended
// with every pulse, and theirs are burnt by the same light.
defineAct('sanctuary', 4.3, () => {
  const c = st.c;
  const r = c.rad || 9;
  const T0 = 0.2;
  const T1 = 3.9;
  if (on(0)) {
    c.mem[0] = st.p.x;
    c.mem[1] = st.p.z;
    casting(1.5, 'compass');
    sound('cast_light', st.p.x, st.p.z, 60, 1);
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  if (during(0.05, T1 + 0.3)) {
    const a = easeOut(seg(0.05, 0.4)) * (1 - seg(T1, T1 + 0.3));
    prop(0, 'circle', x, y + 0.1, z, r * easeOut(seg(0.05, 0.4)), 0.95 * a);
    // (No wall of light round it: you stand inside, and would see nothing else.)
    glow(x, y + 2, z, 3 * a, r * 2.5);
  }
  beats(T0, T1 - 0.3, 5, (i) => {
    const inside = Math.hypot(st.p.x - x, st.p.z - z) < r;
    if (inside) {
      for (const u of st.kit.mend(pw() * 0.2, r)) card({ tile: 'cross', x: u.x, y: u.y + u.def.scale * 1.4, z: u.z, size: 1.8, grow: 1.4, life: 0.4, vy: 2, hot: 1, color: '#fff3c4' });
      card({ tile: 'flare', x: st.p.x, y: st.p.y + 1.2, z: st.p.z, size: 3, grow: 1.5, life: 0.35, hot: 1 });
      card({ tile: 'cross', x: st.p.x, y: st.p.y + 2.4, z: st.p.z, size: 1.6, grow: 1.4, life: 0.5, vy: 2, hot: 1, color: '#ffffff' });
    }
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.hurt(u, pw() * 0.06, false);
      st.kit.stun(u, 0.3);
      card({ tile: 'column', x: u.x, y: u.y, z: u.z, size: 1.6, tall: 4, life: 0.3, face: 'stand', hot: 1, hold: 0.5 });
    }
    floor('ring', x, z, 1, 0.6, { grow: r * 2, alpha: 0.7, hot: 0.7 });
    floor('compass', x, z, r * 1.6, 0.6, { grow: 1.15, spin: 1.2, alpha: 0.35, hot: 0.3 });
    motes(x, z, r * 0.9, 12, i * 9 + c.key, i % 2 ? '#ffffff' : c.color, 5);
    sound('shimmer', x, z, 70, 0.8);
  });
});

// Starfall: night over one field, and the stars come down out of it one after another, each where somebody stands, and
// stick there, shining, light running from each to the next: a constellation on the ground. Then the last, the largest,
// comes down in the middle of it, and they all go up together.
defineAct('starfall', 3.9, () => {
  const c = st.c;
  follow(0.4);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 10;
  const N = 18;
  const T0 = 0.6;
  const T1 = 3;
  const T2 = 3.35;
  const SKY = 32;
  const FALL = 0.42;
  const TINT = ['#ffcf4d', '#7fc4ff', '#ff9ad6'];
  const step = (T1 - T0) / N;
  if (on(0)) {
    casting(1.5, 'compass');
    sound('shimmer', x, z, 100, 1);
  }
  dusk(0.6 * sm(seg(0, 0.5)) * (1 - seg(T2 + 0.1, T2 + 0.7)), '#0a1030');
  // (The sky's own stars come out while it lasts.)
  beats(0.1, T1, 14, (i) => card({ tile: 'glint', x: x + (rnd(i, 1) - 0.5) * r * 5, y: y + 16 + rnd(i, 2) * 14, z: z + (rnd(i, 3) - 0.5) * r * 5, size: 1.2 + rnd(i, 4), life: 0.9, hot: 1, color: '#ffffff' }));
  const foes = st.kit.foes(x, z, r);
  for (let i = 0; i < N; i++) {
    const t0 = T0 + i * step;
    if (on(t0)) {
      const s = rainSpot(i, r, foes, c.key);
      c.mem[2 + i * 2] = s.x;
      c.mem[3 + i * 2] = s.z;
    }
    const sx = c.mem[2 + i * 2];
    const sz = c.mem[3 + i * 2];
    if (sx === undefined) continue;
    const sy = ground(sx, sz);
    if (during(t0, t0 + FALL)) {
      const k = seg(t0, t0 + FALL);
      const ox = -Math.sin(c.yaw) * 12 + Math.cos(c.yaw) * 5;
      const oz = -Math.cos(c.yaw) * 12 - Math.sin(c.yaw) * 5;
      const s = propTo(i % 4, 'fallstar', sx + ox * (1 - k), lerp(sy + SKY, sy + 0.6, k), sz + oz * (1 - k), sx, sy + 0.55, sz, 1.35, Math.min(1, k * 5), TINT[i % 3]);
      s.h = 16;
      s.m = st.t * 9 + i;
    }
    // Where it struck it stays, stood in the ground, till the last one lands.
    if (during(t0 + FALL, T2 + 0.02 + i * 0.012)) {
      const k = seg(t0 + FALL, t0 + FALL + 0.2);
      const s = prop(4 + i, 'fallstar', sx, sy + 0.95 + 0.3 * Math.sin(k * Math.PI) + 2.2 * easeIn(seg(T1, T2)), sz, 0.95, 1, TINT[i % 3]);
      s.h = 0;
      s.tx = sx + 1;
      s.m = i * 1.3 + (st.t > T1 ? (st.t - T1) * 14 : 0.5 * st.t);
      if (i > 0 && k > 0) {
        const px = c.mem[i * 2];
        const pz = c.mem[1 + i * 2];
        const py = ground(px, pz) + 0.6;
        const l = propTo(23 + (i % 5), 'wire', px, py, pz, lerp(px, sx, k), lerp(py, sy + 0.6, k), lerp(pz, sz, k), 0.09, 0.8 * (1 - seg(T1, T2)), '#bfe0ff');
        l.h = 0;
        l.k = 0.05;
        l.m = 0.5;
        l.nz = 0;
      }
    }
    if (on(t0 + FALL)) {
      st.kit.blast(sx, sy + 0.5, sz, 3.3, share(foes.length, N) * 0.72, 0.5, true);
      card({ tile: 'star', x: sx, y: sy + 0.8, z: sz, size: 5, grow: 1.5, life: 0.26, hot: 0.8, color: TINT[i % 3] });
      card({ book: 'hit', x: sx, y: sy + 0.8, z: sz, size: 3.4, life: 0.3, hot: 0.6, color: TINT[i % 3] });
      ringOut(sx, sz, 1, 8, 0.4, { hot: 0.6, color: TINT[i % 3] });
      sparks(sx, sy + 0.4, sz, 12, 9, { life: 0.6, size: 0.28, color: '#ffffff', fadeTo: c.color, gravity: 7, drag: 1.5 });
      light(sx, sy + 1, sz, 7, 16, 0.3);
      shake(0.25 * felt(sx, sz));
      sound(i % 2 ? 'hit_spell' : 'boom', sx, sz, 90, 0.6);
    }
  }
  if (during(T1, T2)) {
    const k = easeIn(seg(T1, T2));
    const s = propTo(22, 'fallstar', x + Math.sin(c.yaw) * 10 * (1 - k), lerp(y + SKY, y + 1.5, k), z + Math.cos(c.yaw) * 10 * (1 - k), x, y + 1.4, z, 3.2, 1, '#fff0b8');
    s.h = 30;
    s.m = st.t * 5;
    lines(0.6 * k);
  }
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.4, 1.6);
    st.kit.stop(0.08);
    frame(0.05, '#ffffff');
    flash(0.5 * k);
    wham(1.2 * k);
    card({ tile: 'star', x, y: y + 2, z, size: r * 2.6, grow: 1.5, life: 0.4, hot: 0.9, color: '#fff0b8' });
    // (And all the rest of them, thrown back up.)
    for (let i = 0; i < N; i++) {
      const sx = c.mem[2 + i * 2];
      const sz = c.mem[3 + i * 2];
      if (sx !== undefined) sparks(sx, ground(sx, sz) + 2, sz, 9, 10, { life: 1, size: 0.3, color: '#ffffff', fadeTo: TINT[i % 3], gravity: 5, drag: 1 });
    }
    card({ book: 'boom', x, y: y + 2, z, size: r * 1.6, grow: 1.3, life: 0.7, hot: 0.8 });
    floor('impact', x, z, r * 2.2, 0.4, { grow: 2, hot: 1, color: '#ffffff' });
    ringOut(x, z, 3, r * 4.4, 0.55, { hot: 1 });
    ringOut(x, z, 2, r * 3.4, 0.8, { tile: 'ripples', delay: 0.05 });
    sparks(x, y + 1, z, 80, 24, { life: 1.3, size: 0.34, color: '#ffffff', fadeTo: c.color, gravity: 9, drag: 0.7 });
    motes(x, z, r, 24, c.key, '#ffffff', 6);
    scorch(x, z, r * 0.55);
    light(x, y + 3, z, 16, r * 6, 1, '#ffffff');
    sound('explosion', x, z, 120, 1);
    sound('slam', x, z, 120, 0.8);
  }
  if (during(T2, T2 + 0.6)) prop(14, 'pillar', x, y, z, r * 0.35 * (1 - 0.5 * seg(T2 + 0.3, T2 + 0.6)), 1 - seg(T2 + 0.3, T2 + 0.6), '#fff3c4').h = 26 * easeOut(seg(T2, T2 + 0.15));
});

// Halo of Judgment: a ring of light forms over your head and wings of it at your back. The ring drops and goes out
// across the field; everyone it passes is blinded, and a shaft comes down on each.
const SHAFTS = 9;
defineAct('halo', 2.5, () => {
  const c = st.c;
  const p = st.p;
  const r = c.rad || 11;
  const T1 = 0.7;
  const T2 = 1.25;
  if (on(0)) {
    casting(1.5, 'compass');
    sound('cast_light', p.x, p.z, 60, 1);
    sound('gather', p.x, p.z, 60, 0.6);
  }
  if (st.t < T1) {
    const k = easeOut(seg(0, T1));
    prop(0, 'circle', p.x, p.y + 3.4 + k * 1.2, p.z, lerp(7, 2.4, k), 1, '#ffffff');
    glow(p.x, p.y + 3, p.z, 3 + 3 * k, 14);
  }
  if (st.t < T2 + 0.4) {
    // The wings: two great feathers of light either side of the shoulders, opening.
    const open = easeOut(seg(0.1, T1)) * (1 - seg(T2, T2 + 0.4));
    for (const s of [-1, 1]) {
      const bx = ax(-0.9, s * (1.2 + open * 1.6));
      const bz = az(-0.9, s * (1.2 + open * 1.6));
      propTo(s < 0 ? 1 : 2, 'crescent', bx, p.y + 2.2 + open, bz, ax(-0.9, s * 7), p.y + 2.2 + open * 3, az(-0.9, s * 7), 4.6 * open, 0.42 * open, '#fff3c4').h = 1;
    }
  }
  if (on(T1)) {
    const x = p.x;
    const z = p.z;
    const y = ground(x, z);
    const hit = st.kit.blast(x, y + 0.5, z, r, pw() * 0.55, 0.4, true);
    c.mem[0] = Math.min(SHAFTS, hit.length);
    hit.slice(0, SHAFTS).forEach((u, i) => {
      c.mem[1 + i] = u.uid;
      st.kit.stun(u, 2);
    });
    for (const u of hit.slice(SHAFTS)) st.kit.stun(u, 2);
    c.mem[20] = x;
    c.mem[21] = z;
    frame(0.03, '#ffffff');
    flash(0.22);
    wham(0.9);
    card({ tile: 'flare', x, y: y + 3, z, size: 8, grow: 1.5, life: 0.25, hot: 0.8, color: '#ffffff' });
    ringOut(x, z, 2, r * 2.3, 0.4, { tile: 'thickRing', hot: 1, color: '#ffffff' });
    ringOut(x, z, 1.5, r * 2.2, 0.5, { delay: 0.04, hot: 1 });
    ringOut(x, z, 1, r * 2, 0.7, { tile: 'ripples', delay: 0.08 });
    floor('compass', x, z, r * 1.8, 0.8, { grow: 1.1, alpha: 0.7, hot: 0.9 });
    sparks(x, y + 1, z, 50, r * 2.2, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: c.color, drag: 2 }, true);
    light(x, y + 3, z, 14, r * 4, 0.6, '#ffffff');
    sound('boom', x, z, 90, 1);
    sound('shimmer', x, z, 90, 1);
  }
  // The shafts: one on each of those it blinded.
  if (st.t >= T1 + 0.15) {
    const near = st.kit.foes(c.mem[20], c.mem[21], r + 8);
    for (let i = 0; i < (c.mem[0] || 0); i++) {
      const u = near.find((q) => q.uid === c.mem[1 + i]);
      if (!u) continue;
      const t0 = T2 - 0.25 + i * 0.04;
      if (during(t0, t0 + 0.5)) propTo(3 + i, 'beam', u.x, u.y + 30, u.z, u.x, u.y, u.z, 1.3 * easeOut(seg(t0, t0 + 0.1)) * (1 - seg(t0 + 0.25, t0 + 0.5)), 1, '#fff3c4');
      if (on(t0 + 0.08)) {
        st.kit.hurt(u, pw() * 0.45, false);
        card({ tile: 'flare', x: u.x, y: chest(u), z: u.z, size: 6, grow: 1.4, life: 0.22, hot: 1, color: '#ffffff' });
        card({ book: 'hit', x: u.x, y: chest(u), z: u.z, size: 4, life: 0.3, hot: 1 });
        floor('ring', u.x, u.z, 0.8, 0.4, { grow: 8, hot: 1 });
        sparks(u.x, chest(u), u.z, 12, 8, { life: 0.5, size: 0.28, color: '#ffffff', fadeTo: c.color, gravity: 4, drag: 1.5 });
        light(u.x, chest(u), u.z, 7, 16, 0.3, '#ffffff');
        shake(0.2 * felt(u.x, u.z));
        sound('hit_spell', u.x, u.z, 80, 0.7);
      }
    }
  }
});
