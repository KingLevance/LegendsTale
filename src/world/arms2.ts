/* The other three ways to strike with every weapon, besides its chain (arms.ts): a heavy blow wound up and let go
   (`heavy.<kind>`; `st.c.rad` is how far it was wound, 0..1, and its power is already scaled by it), a blow out of the
   air (`air.<kind>`), and a blow straight out of a blink (`dash.<kind>`). The sim keeps the timing and the footwork
   (see heavyBlow, airBlow and dashBlow there): the weapons that fight close come down with you, and theirs starts as you
   land; the others loose theirs from up there. */
import { ax, az, chest, arcFx, fanned, hy, impact, loose, looseFx, muzzle, pw, quake, struck, swish, whirl } from './arms';
import { card, clamp01, defineAct, during, easeIn, easeOut, flash, ground, GUN_SIDE, GUN_UP, lerp, light, lines, on, prop, propTo, punch, ribbon, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { fires, floor, jolt, mark, motes, ringOut, shatter, smoke, STORM, strike } from './spells';

const TAU = Math.PI * 2;
const lvl = () => st.c.rad ?? 1;
const full = () => lvl() > 0.98;
/** Every blow of these is felt: the more so the longer it was wound. */
function thud(k: number) {
  st.kit.stop(0.04 + 0.05 * k);
  shake(0.35 + 0.5 * k);
  punch(0.25 + 0.4 * k);
  if (k > 0.98) lines(0.45);
}
/** The place on the ground out ahead: at the one struck at if they're within `far`, else that far off. */
function spot(far: number) {
  const u = mark();
  const d = u ? Math.min(far, Math.hypot(u.x - st.p.x, u.z - st.p.z)) : far;
  const x = ax(d);
  const z = az(d);
  return { x, y: ground(x, z), z, d };
}
/** A place the script chose at its start, kept through it. */
function kept(make: () => { x: number; y: number; z: number }) {
  const m = st.c.mem;
  if (m[7] === undefined || on(0)) {
    const s = make();
    m[4] = s.x;
    m[5] = s.y;
    m[6] = s.z;
    m[7] = 1;
  }
  return { x: m[4], y: m[5], z: m[6] };
}

// ---------------------------------------------------------------------------------------------------------------------
// Winding up: light drawn in to the hands, a ring on the ground closing on your feet, and a flash when it's full. It
// lasts as long as the button's held (the sim keeps `p.charge`).

defineAct('charge', 5, () => {
  const p = st.p;
  const c = st.c;
  if (!(p.charge > 0)) return;
  const k = clamp01(p.charge / CHARGE_FULL);
  const y = hy(1.25);
  if (on(0)) sound('charge', p.x, p.z, 30, 0.6);
  if (Math.floor(st.t / 0.06) !== Math.floor(c.prev / 0.06)) {
    const a = rnd(st.t * 91, c.key) * TAU;
    const b = (rnd(st.t * 37, c.key) - 0.4) * 2.4;
    const r = 2.6 - k;
    card({ tile: 'glint', x: p.x + Math.sin(a) * r, y: y + b, z: p.z + Math.cos(a) * r, size: 0.4 + 0.4 * k, grow: 0.3, life: 0.26, hot: 1, vx: (-Math.sin(a) * r) / 0.26, vy: -b / 0.26, vz: (-Math.cos(a) * r) / 0.26 });
    if (k >= 1) sparks(p.x, ground(p.x, p.z) + 0.2, p.z, 3, 3, { life: 0.5, size: 0.24, color: c.core, fadeTo: c.color, gravity: -5, drag: 1 }, true);
  }
  prop(0, 'circle', p.x, ground(p.x, p.z) + 0.1, p.z, lerp(4.4, 1.9, easeOut(k)), 0.35 + 0.5 * k);
  if (k >= 1 && !c.mem[0]) {
    c.mem[0] = 1;
    card({ tile: 'flare', x: p.x, y, z: p.z, size: 4.5, grow: 1.5, life: 0.22, hot: 1, color: c.core });
    ringOut(p.x, p.z, 1.5, 7, 0.3);
    light(p.x, y, p.z, 5, 10, 0.25);
    sound('shimmer', p.x, p.z, 30, 0.8);
  }
});
/** Seconds to wind a heavy blow all the way (as in sim.ts). */
export const CHARGE_FULL = 0.9;

// ---------------------------------------------------------------------------------------------------------------------
// Titan Gauntlets: a fist of fire as big as a cart, driven through a whole rank; a meteor of a landing; a shoulder
// charge.

defineAct('heavy.gauntlets', 0.7, () => {
  const k = lvl();
  const R = 6 + 4 * k;
  if (on(0)) swish(true);
  if (during(0.04, 0.42)) {
    const u = seg(0.04, 0.42);
    const d = lerp(0, R, easeOut(u));
    propTo(0, 'fist', ax(d), hy(1.9), az(d), ax(d + 1), hy(1.8), az(d + 1), 3.4 + 2.2 * k, 1 - u * u * u);
    if (Math.floor(st.t / 0.04) !== Math.floor(st.c.prev / 0.04)) fires(ax(d), az(d), 1.2, 2, st.t * 50, 2, 0.6);
  }
  if (!on(0.12)) return;
  struck(R, 0.55, 7, { push: 4 * k, size: 2, toss: k > 0.6 ? 7 : 0 });
  card({ book: 'blast', x: ax(2.6), y: hy(1.6), z: az(2.6), size: 5 + 2 * k, grow: 1.5, life: 0.5, hot: 0.9 });
  card({ tile: 'shock', x: ax(2.6), y: hy(1.6), z: az(2.6), size: 2.6, grow: 3, life: 0.28, face: 'yaw', yaw: st.p.yaw, hot: 1, color: st.c.core });
  light(ax(3), hy(1.5), az(3), 8, 14, 0.3);
  thud(k);
  sound('explosion', st.p.x, st.p.z, 50, 0.7);
});
defineAct('air.gauntlets', 0.9, () => {
  if (!on(0)) return;
  const q = quake(0.6, 5.4, 4, 0.7, true, 1.6);
  card({ book: 'boom', x: q.x, y: q.y + 1.6, z: q.z, size: 7, life: 0.8, hot: 0.8 });
  fires(q.x, q.z, 4, 10, st.c.key, 2, 1);
});
defineAct('dash.gauntlets', 0.5, () => {
  if (during(0, 0.24)) propTo(0, 'fist', ax(1.6), hy(1.4), az(1.6), ax(2.6), hy(1.4), az(2.6), 3, 1 - seg(0.1, 0.24));
  if (on(0)) swish(true);
  if (!on(0.12)) return;
  struck(3.6, 1, 3, { push: 3, stun: 0.7, size: 1.8 });
  card({ book: 'blast', x: ax(1.8), y: hy(1.3), z: az(1.8), size: 3.6, grow: 1.5, life: 0.4, hot: 0.9 });
  thud(0.4);
});

// ---------------------------------------------------------------------------------------------------------------------
// Twin Fangs: a storm of cuts too quick to follow; both blades down out of the sky and a flower of ice; a cut clean
// through them, felt a moment after.

defineAct('heavy.daggers', 0.95, () => {
  const k = lvl();
  const n = Math.round(5 + 5 * k);
  if (on(0)) swish(true);
  const at = kept(() => spot(3));
  for (let i = 0; i < n; i++) {
    const t = 0.05 + (i / n) * 0.55;
    if (!on(t)) continue;
    const a = rnd(i, st.c.key) * TAU;
    const y = at.y + 1.2;
    const b = (rnd(i, 5) - 0.5) * 2.4;
    streak(at.x - Math.sin(a) * 3.6, y - b, at.z - Math.cos(a) * 3.6, at.x + Math.sin(a) * 3.6, y + b, at.z + Math.cos(a) * 3.6, 0.17, 0.24, i % 2 ? st.c.core : st.c.color);
    struck(4.4, 1.2, 9 / n, { size: 0.8 });
    if (i % 2) swish();
  }
  if (!on(0.72)) return;
  for (const u of st.kit.foes(at.x, at.z, 4)) {
    st.kit.freeze(u, 0.6 + k);
    shatter(u.x, chest(u), u.z, 0.9);
  }
  card({ tile: 'cross', x: at.x, y: at.y + 1.3, z: at.z, size: 5, grow: 1.4, life: 0.22, hot: 1, color: st.c.core });
  ringOut(at.x, at.z, 1, 8, 0.35);
  thud(k * 0.7);
  sound('cast_ice', at.x, at.z, 50, 0.9);
});
defineAct('air.daggers', 1.3, () => {
  const c = st.c;
  const at = kept(() => ({ x: ax(0.8), y: ground(ax(0.8), az(0.8)), z: az(0.8) }));
  if (on(0)) {
    for (const u of st.kit.blast(at.x, at.y, at.z, 4.6, pw() * 4, 0.3, false)) st.kit.freeze(u, 1.2);
    shatter(at.x, at.y + 1, at.z, 2);
    ringOut(at.x, at.z, 1, 10, 0.4);
    thud(0.5);
    sound('cast_ice', at.x, at.z, 50, 1);
  }
  const up = easeOut(seg(0, 0.1)) * (1 - easeIn(seg(0.9, 1.25)));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd(i, c.key);
    const x = at.x + Math.sin(a) * 2.6;
    const z = at.z + Math.cos(a) * 2.6;
    propTo(i, 'spire', x, ground(x, z), z, at.x, 0, at.z, 0.7, 1).h = 2.6 * up * (0.7 + 0.5 * rnd(i, 3));
  }
});
defineAct('dash.daggers', 0.6, () => {
  const c = st.c;
  if (on(0)) {
    swish(true);
    streak(c.px, c.py + 1.2, c.pz, ax(5), hy(1.2), az(5), 0.28, 0.4, c.color);
  }
  arcFx(0, 0.02, 0.2, 4, 5, 1.3, 0.3, c.color, 0.7);
  if (on(0.1)) struck(4.4, 0.9, 1.4, { size: 1.2 });
  // (And the cuts open.)
  if (on(0.38)) {
    for (const u of struck(5, 1.6, 2, { size: 1.4 })) card({ tile: 'slice', x: u.x, y: chest(u), z: u.z, size: 4, grow: 1.3, life: 0.24, hot: 1, rot: rnd(u.uid) * TAU, color: c.core });
    thud(0.3);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Gale Fans: a great crescent of wind; a storm fanned straight down that lifts you as it flattens them; a gust that
// throws the front rank down.

defineAct('heavy.fans', 0.8, () => {
  const k = lvl();
  if (on(0)) {
    swish(true);
    sound('cast_wind', st.p.x, st.p.z, 50, 1);
  }
  if (on(0.14)) {
    const a = loose(30, 0, 1.3);
    for (let i = -1; i <= 1; i++) {
      if (i && k < 0.6) continue;
      const to = fanned(a, i * 0.3);
      st.kit.shoot(a.from, { ...to, y: a.from.y }, 30, pw() * (i ? 2 : 5), 0, i ? 1.4 : 2.8, { spell: i ? 'vacuum.up' : 'vacuum.great', pierce: true, life: 0.8 });
    }
    card({ tile: 'swirl', x: a.from.x, y: a.from.y, z: a.from.z, size: 3, grow: 2.4, life: 0.35, spin: 12, hot: 0.8 });
    ringOut(st.p.x, st.p.z, 1.5, 9, 0.35);
    thud(k * 0.6);
  }
});
defineAct('air.fans', 1.1, () => {
  const at = kept(() => spot(7));
  if (on(0)) {
    swish(true);
    sound('cast_wind', at.x, at.z, 50, 1);
  }
  // Down from your hands, and out along the ground.
  if (during(0, 0.5)) {
    const p = prop(0, 'twister', at.x, at.y, at.z, 3.4, 1 - seg(0.25, 0.5));
    p.h = 9;
  }
  if (on(0.16)) {
    for (const u of st.kit.blast(at.x, at.y, at.z, 5.6, pw() * 3.4, 0, true)) {
      st.kit.shove(u, at.x, at.z, 3);
      st.kit.stun(u, 0.8);
    }
    for (let i = 0; i < 3; i++) floor('swirl', at.x, at.z, 4 + i * 2, 0.45, { grow: 1.8, spin: 10 - i * 3, alpha: 0.7 });
    ringOut(at.x, at.z, 1, 13, 0.4);
    smoke(at.x, at.y + 0.3, at.z, 4, 6, 0.9, st.c.key, '#b9c9be');
    thud(0.4);
  }
});
defineAct('dash.fans', 0.5, () => {
  if (on(0)) {
    swish(true);
    sound('cast_wind', st.p.x, st.p.z, 40, 0.8);
  }
  arcFx(0, 0, 0.26, 6, 8, 1.1, 0.1);
  if (on(0.08)) {
    struck(6, 1.1, 2.6, { push: 5, size: 1.2 });
    floor('swirl', ax(2), az(2), 6, 0.4, { grow: 1.5, spin: 14, alpha: 0.7 });
    thud(0.3);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Spirit Chains: everyone in reach hauled in and slammed; a chain down on each from above; a lash as you arrive.

/** Whom each such blow has hold of, by its key (the last few are kept). */
const hooked = new Map<number, Unit[]>();

defineAct('heavy.chains', 1, () => {
  if (hooked.size > 6) hooked.delete(hooked.keys().next().value!);
  const k = lvl();
  const R = 8 + 4 * k;
  const c = st.c;
  if (on(0)) {
    swish(true);
    hooked.set(c.key, st.kit.foes(st.p.x, st.p.z, R).slice(0, 6));
  }
  const out = easeOut(seg(0.02, 0.18)) * (1 - seg(0.55, 0.75));
  const those = hooked.get(c.key) ?? [];
  those.forEach((u, i) => {
    if (u.state === 'dead' || out <= 0) return;
    const s = i % 2 ? 0.5 : -0.5;
    propTo(i, 'chain', ax(0.4, s), hy(1.3), az(0.4, s), lerp(st.p.x, u.x, out), lerp(hy(1.3), chest(u), out), lerp(st.p.z, u.z, out), 0.4, 1).h = 0.15;
  });
  if (on(0.2)) {
    for (const u of those) {
      if (u.state === 'dead') continue;
      st.kit.hurt(u, pw() * 1.4, false);
      st.kit.stun(u, 0.7);
      impact(u.x, chest(u), u.z);
    }
    sound('clang_big', st.p.x, st.p.z, 50, 0.8);
    shake(0.3);
  }
  // Hauled in over a few beats, and then down.
  for (const t of [0.26, 0.32, 0.38, 0.44]) if (on(t)) for (const u of those) st.kit.pull(u, ax(2), az(2), R / 4);
  if (on(0.56)) quake(2, 5, 3.2, 0.8, k > 0.6, 1.6);
});
defineAct('air.chains', 0.9, () => {
  const c = st.c;
  if (on(0)) {
    hooked.set(c.key, st.kit.foes(st.p.x, st.p.z, 9).slice(0, 7));
    quake(0.4, 4.2, 2, 0.4, false, 1.6);
    sound('clang_big', st.p.x, st.p.z, 50, 0.9);
  }
  // A chain down out of the air on each of them, pinning them.
  const those = hooked.get(c.key) ?? [];
  those.forEach((u, i) => {
    const t0 = 0.05 + i * 0.05;
    if (u.state === 'dead') return;
    if (during(t0, t0 + 0.45)) {
      const d = easeIn(seg(t0, t0 + 0.1));
      propTo(i, 'chain', u.x, u.y + 11, u.z, u.x, lerp(u.y + 11, u.y, d), u.z, 0.42, 1 - seg(t0 + 0.3, t0 + 0.45)).h = 0.02;
    }
    if (on(t0 + 0.1)) {
      st.kit.hurt(u, pw() * 2.2, false);
      st.kit.stun(u, 1);
      impact(u.x, chest(u), u.z, 1.2);
      ringOut(u.x, u.z, 0.6, 4, 0.25);
      shake(0.2);
    }
  });
});
defineAct('dash.chains', 0.6, () => {
  if (on(0)) swish(true);
  if (during(0, 0.4)) {
    const a = st.p.yaw + lerp(-2.2, 2.2, easeOut(seg(0, 0.3)));
    for (let i = 0; i < 2; i++) propTo(i, 'chain', st.p.x, hy(1.2), st.p.z, st.p.x + Math.sin(a - i * 0.5) * 6.5, hy(1), st.p.z + Math.cos(a - i * 0.5) * 6.5, 0.38, 1 - seg(0.28, 0.4)).h = 0.2;
  }
  if (on(0.12)) {
    struck(6.5, 2.2, 2.6, { pull: 3, stun: 0.5, size: 1.3 });
    sound('clang_big', st.p.x, st.p.z, 40, 0.6);
    thud(0.3);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: one arrow as long as a lance, through everything; a rain of them down from where you hang; three
// loosed as you slide.

defineAct('heavy.bow', 0.8, () => {
  const k = lvl();
  const c = st.c;
  // The shaft of light it leaves hangs there a moment, thinning.
  if (st.t < 0.5) {
    const u = mark();
    const L = 26 + 16 * k;
    const fade = 1 - easeIn(seg(0.12, 0.5));
    const d = u ? Math.max(3, Math.hypot(u.x - st.p.x, u.z - st.p.z)) : 30;
    const y1 = hy(1.4) + (((u ? chest(u) : hy(1.1)) - hy(1.4)) / d) * L;
    propTo(0, 'beam', ax(0.8), hy(1.4), az(0.8), ax(L), y1, az(L), (0.28 + 0.3 * k) * fade + 0.03, 0.9 * fade);
    propTo(1, 'arrow', ax(lerp(1, L, seg(0, 0.3))), lerp(hy(1.4), y1, seg(0, 0.3)), az(lerp(1, L, seg(0, 0.3))), ax(L + 4), y1, az(L + 4), 0.4, 1 - seg(0.25, 0.32)).h = 6;
  }
  if (on(0)) {
    const a = loose(110);
    const dx = a.to.x - a.from.x;
    const dz = a.to.z - a.from.z;
    const d = Math.hypot(dx, dz) || 1;
    const L = 26 + 16 * k;
    // All along its way at once: it's as good as light.
    const far = { x: a.from.x + (dx / d) * L, z: a.from.z + (dz / d) * L };
    const y1 = ground(far.x, far.z) + 1.2;
    streak(a.from.x, a.from.y, a.from.z, far.x, y1, far.z, 0.7 + 0.6 * k, 0.35, c.color);
    streak(a.from.x, a.from.y, a.from.z, far.x, y1, far.z, 0.3, 0.45, c.core);
    for (const u of st.kit.foes(st.p.x + (dx / d) * L * 0.5, st.p.z + (dz / d) * L * 0.5, L * 0.55)) {
      const s = ((u.x - st.p.x) * dx + (u.z - st.p.z) * dz) / d;
      const off = Math.abs((u.x - st.p.x) * dz - (u.z - st.p.z) * dx) / d;
      if (s < 0 || s > L || off > 1.3 + u.def.scale * 0.5) continue;
      st.kit.hurt(u, pw() * 6, false);
      st.kit.shove(u, st.p.x, st.p.z, 1.5);
      impact(u.x, chest(u), u.z, 1.7);
    }
    for (let i = 1; i < 6; i++) {
      const f = i / 6;
      const x = lerp(a.from.x, far.x, f);
      const z = lerp(a.from.z, far.z, f);
      card({ tile: 'ripples', x, y: lerp(a.from.y, y1, f), z, size: 2, grow: 3, life: 0.45, face: 'yaw', yaw: Math.atan2(dx, dz), hot: 1, color: c.core });
    }
    st.kit.blast(far.x, y1, far.z, 2.5, pw(), 0, false);
    looseFx(2.6);
    thud(k);
    flash(0.06 * k);
    sound('cast_light', st.p.x, st.p.z, 60, 0.9);
  }
});
defineAct('air.bow', 1.5, () => {
  const at = kept(() => spot(12));
  if (on(0)) {
    looseFx(1.4);
    floor('compass', at.x, at.z, 7, 1.3, { spin: 1.4, alpha: 0.8 });
  }
  const N = 14;
  for (let i = 0; i < N; i++) {
    const t = 0.14 + i * 0.07;
    if (st.t < t - 0.02) break;
    const a = rnd(i, st.c.key) * TAU;
    // (Every third of them true to where you aimed; the rest scattered about it.)
    const d = i % 3 === 0 ? 0.5 : Math.sqrt(rnd(i, st.c.key + 1)) * 4.6;
    const x = at.x + Math.sin(a) * d;
    const z = at.z + Math.cos(a) * d;
    const y = ground(x, z);
    if (during(t, t + 0.14)) {
      const k = seg(t, t + 0.14);
      const h = lerp(13, 0, k);
      propTo(i, 'arrow', x, y + h, z, x, y - 3, z, 0.16, 1).h = 3;
    }
    if (on(t + 0.14)) {
      st.kit.blast(x, y, z, 2, pw() * 0.75, 0, true);
      card({ tile: 'cross', x, y: y + 0.6, z, size: 2, grow: 1.4, life: 0.18, hot: 1, color: st.c.core });
      ringOut(x, z, 0.4, 3, 0.22);
      if (i % 3 === 0) sound('hit_spell', x, z, 40, 0.5);
    }
  }
});
defineAct('dash.bow', 0.4, () => {
  if (!on(0.02)) return;
  const a = loose(90);
  for (let i = -1; i <= 1; i++) st.kit.shoot(a.from, fanned(a, i * 0.05), 90, pw() * 1.2, 0, 0.35, { spell: 'arrow', pierce: true, life: 0.6 });
  looseFx(1.8);
  thud(0.2);
});

// ---------------------------------------------------------------------------------------------------------------------
// Sealing Tags: a ring of them laid round the foe that all go at once; five dropped from the air; one left where you
// were, for whoever followed.

function sealRing(x: number, z: number, r: number, n: number, fuse: number, mult: number) {
  const y = ground(x, z);
  if (st.t < fuse) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + st.t * 0.8;
      const k = easeOut(clamp01((st.t - i * 0.025) / 0.18));
      const pr = prop(i, 'seal', lerp(st.p.x, x + Math.sin(a) * r, k), lerp(hy(1.4), y + 1.5, k), lerp(st.p.z, z + Math.cos(a) * r, k), 1.5, k);
      pr.h = seg(0.1, fuse);
      pr.tx = x;
      pr.tz = z;
    }
  }
  if (on(0.06)) floor('heptagram', x, z, r * 2.4, fuse, { spin: 3, alpha: 0.9 });
  if (!on(fuse)) return;
  for (const u of st.kit.blast(x, y, z, r + 1.2, pw() * mult, 0.5, true)) st.kit.stun(u, 0.8);
  card({ book: 'boom', x, y: y + 1.6, z, size: r * 2.4, life: 0.8, hot: 0.7 });
  card({ tile: 'heptagram', x, y: y + 1.2, z, size: r * 1.6, grow: 2, life: 0.4, spin: -6, hot: 0.9 });
  card({ tile: 'column', x, y, z, size: r * 1.4, tall: 5, life: 0.35, face: 'stand', hot: 0.8 });
  ringOut(x, z, 1.5, r * 3.4, 0.45);
  smoke(x, y + 1, z, r, 6, 1, st.c.key, '#1c0a2a');
  light(x, y + 1.5, z, 8, r * 5, 0.35);
  thud(0.5);
  sound('explosion', x, z, 60, 0.8);
}
defineAct('heavy.talismans', 1.2, () => {
  const k = lvl();
  const at = kept(() => spot(16));
  if (on(0)) sound('page', st.p.x, st.p.z, 40, 1);
  sealRing(at.x, at.z, 2.6 + 1.8 * k, Math.round(5 + 3 * k), 0.6, 8.5);
});
defineAct('air.talismans', 1, () => {
  const at = kept(() => spot(7));
  if (on(0)) sound('page', st.p.x, st.p.z, 40, 1);
  sealRing(at.x, at.z, 3.2, 5, 0.4, 5);
});
defineAct('dash.talismans', 0.9, () => {
  // (Where you blinked from is behind you; what follows you walks into it.)
  const at = kept(() => ({ x: ax(1.5), y: 0, z: az(1.5) }));
  sealRing(at.x, at.z, 2.4, 4, 0.3, 3.8);
});

// ---------------------------------------------------------------------------------------------------------------------
// Skypiercer: a lance of lightning the length of the street; down like a bolt out of the sky; a run-through.

defineAct('heavy.spear', 0.7, () => {
  const k = lvl();
  const R = 9 + 5 * k;
  if (on(0)) swish(true);
  if (during(0, 0.4)) {
    const u = seg(0, 0.4);
    const d = lerp(-2, R - 6, easeOut(u));
    propTo(0, 'spear', ax(d), hy(1.6), az(d), ax(d + 5), hy(1.5), az(d + 5), 11 + 3 * k, 1 - u * u * u);
  }
  if (!on(0.1)) return;
  const hit = struck(R, 0.24, 6, { push: 2 + 2 * k, size: 1.8 });
  streak(ax(0.5), hy(1.5), az(0.5), ax(R + 3), hy(1.4), az(R + 3), 1, 0.3, STORM);
  for (let i = 2; i <= 4; i++) if (k > 0.5) strike(ax((R * i) / 4), ground(ax((R * i) / 4), az((R * i) / 4)), az((R * i) / 4), 9, 0.2, 0.22, i);
  for (const u of hit) {
    jolt(u.x, chest(u), u.z, 1, u.uid);
    st.kit.stun(u, 0.6 * k);
  }
  thud(k);
  sound('thunder', st.p.x, st.p.z, 60, 0.7);
});
defineAct('air.spear', 1, () => {
  if (!on(0)) return;
  const q = quake(0.6, 5, 4, 0.8, true, 1.6);
  strike(q.x, q.y, q.z, 24, 0.5, 0.3, 1);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + rnd(st.c.key);
    strike(q.x + Math.sin(a) * 3.6, q.y, q.z + Math.cos(a) * 3.6, 10, 0.18, 0.26, i + 2);
  }
  for (const u of st.kit.foes(q.x, q.z, 5)) jolt(u.x, chest(u), u.z, 1, u.uid);
  sound('thunder', q.x, q.z, 70, 0.9);
});
defineAct('dash.spear', 0.5, () => {
  if (on(0)) swish(true);
  if (during(0, 0.28)) {
    const u = seg(0, 0.28);
    propTo(0, 'spear', ax(u * 3), hy(1.4), az(u * 3), ax(u * 3 + 5), hy(1.4), az(u * 3 + 5), 8, 1 - u * u);
  }
  if (!on(0.1)) return;
  for (const u of struck(7.5, 0.35, 3.4, { size: 1.5, stun: 0.4 })) jolt(u.x, chest(u), u.z, 0.8, u.uid);
  streak(ax(-3), hy(1.4), az(-3), ax(8), hy(1.4), az(8), 0.6, 0.28, STORM);
  thud(0.4);
});

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: the whole field reaped at the knee; the blade hooked down out of the air; a cut through as you go.

defineAct('heavy.scythe', 0.9, () => {
  const k = lvl();
  const R = 6 + 3 * k;
  if (on(0)) swish(true);
  if (during(0.04, 0.5)) {
    const u = easeOut(seg(0.04, 0.4));
    const a = st.p.yaw + lerp(-2.2, 1.9, u);
    const pr = propTo(0, 'scythe', st.p.x, hy(1.1), st.p.z, st.p.x + Math.sin(a) * 5, hy(1.1), st.p.z + Math.cos(a) * 5, R, 1 - seg(0.26, 0.42));
    pr.h = Math.PI / 2;
  }
  arcFx(1, 0.1, 0.4, R * 0.7, R * 1.7, 1.1, 0);
  if (!on(0.2)) return;
  const hit = struck(R, Math.PI, 5, { size: 1.8, pull: 1.5 });
  for (const u of hit) card({ tile: 'wisp', x: u.x, y: chest(u), z: u.z, size: 2.2, grow: 1.8, life: 0.7, vy: 2.6, body: 0.6, hot: 0.5 });
  // (Some of what it takes, it gives.)
  if (hit.length) st.kit.mend(pw() * 0.25 * Math.min(6, hit.length), 0);
  floor('twirl', st.p.x, st.p.z, R * 2, 0.5, { grow: 1.15, spin: -12, alpha: 0.8, body: 0.5 });
  ringOut(st.p.x, st.p.z, 2, R * 2.2, 0.4);
  thud(k);
  sound('cast_dark', st.p.x, st.p.z, 50, 0.9);
});
defineAct('air.scythe', 1, () => {
  if (!on(0)) return;
  const q = quake(1.4, 5, 3.8, 0.5, true, 1.6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rnd(st.c.key);
    st.kit.shoot({ x: q.x, y: q.y + 1, z: q.z }, { x: q.x + Math.sin(a) * 10, y: q.y + 1, z: q.z + Math.cos(a) * 10 }, 22, pw() * 0.8, 0, 1.2, { spell: 'reap', pierce: true, life: 0.32 });
  }
  sound('cast_dark', q.x, q.z, 50, 0.9);
});
defineAct('dash.scythe', 0.5, () => {
  if (on(0)) swish(true);
  arcFx(0, 0, 0.26, 5.5, 9, 1.1, -0.15);
  if (on(0.1)) {
    struck(5.6, 1.7, 2.8, { size: 1.5 });
    thud(0.35);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Worldbreaker: a blow the ground runs from; and from the air, a crater; and out of a dash, a swing that clears the road.

defineAct('heavy.hammer', 1.5, () => {
  const k = lvl();
  const c = st.c;
  const n = Math.round(3 + 4 * k);
  if (on(0)) swish(true);
  if (on(0.16)) {
    quake(2.6, 4 + k, 3, 0.8, true, 1.6);
    if (k > 0.9) st.kit.dig(ax(2.6), az(2.6), 3);
  }
  // The break runs on ahead: a rank of rock thrown up, each further off and bigger.
  for (let i = 0; i < n; i++) {
    const t0 = 0.24 + i * 0.07;
    if (st.t < t0) break;
    const d = 4.8 + i * 2.1;
    const x = c.px + Math.sin(c.yaw) * d;
    const z = c.pz + Math.cos(c.yaw) * d;
    const y = ground(x, z);
    const up = easeOut(seg(t0, t0 + 0.1)) * (1 - easeIn(seg(1.05, 1.45)));
    for (let j = 0; j < 2; j++) {
      const s = (j ? 1 : -1) * (0.8 + 0.12 * i);
      const px = x + Math.cos(c.yaw) * s;
      const pz = z - Math.sin(c.yaw) * s;
      propTo(i * 2 + j, 'crag', px, ground(px, pz), pz, px + Math.cos(c.yaw) * s, 0, pz - Math.sin(c.yaw) * s, 0.9 + 0.1 * i, 1).h = (2.4 + 0.35 * i) * up;
    }
    if (on(t0)) {
      for (const u of st.kit.blast(x, y, z, 2.6, pw() * 2.4, 0.9, true)) st.kit.stun(u, 0.6);
      smoke(x, y + 0.3, z, 2.2, 3, 0.9, i, '#6b5a48');
      shake(0.4);
      sound('slam', x, z, 60, 0.6);
    }
  }
});
defineAct('air.hammer', 1.4, () => {
  const c = st.c;
  if (on(0)) {
    const q = quake(0.8, 7, 4.4, 1.2, true, 1.6);
    st.kit.dig(q.x, q.z, 3.6);
    c.mem[0] = q.x;
    c.mem[1] = q.z;
    ringOut(q.x, q.z, 2, 18, 0.55);
    thud(1);
  }
  const up = easeOut(seg(0, 0.12)) * (1 - easeIn(seg(0.9, 1.35)));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rnd(i, c.key) * 0.4;
    const x = c.mem[0] + Math.sin(a) * 4.6;
    const z = c.mem[1] + Math.cos(a) * 4.6;
    propTo(i, 'crag', x, ground(x, z), z, x + Math.sin(a) * 2, 0, z + Math.cos(a) * 2, 1, 1).h = (2.4 + 1.8 * rnd(i, 7)) * up;
  }
});
defineAct('dash.hammer', 0.6, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.04, 0.3, 5, 9, 1.2, 0.05);
  if (on(0.14)) {
    struck(5, 1.7, 3, { toss: 8, size: 2 });
    ringOut(st.p.x, st.p.z, 2, 10, 0.3);
    thud(0.6);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Aether Cannon: the barrel emptied in one unbroken beam; a shell straight down that throws you back up; point blank.

defineAct('heavy.cannon', 1.1, () => {
  const k = lvl();
  const L = 18 + 14 * k;
  const c = st.c;
  if (on(0)) {
    muzzle(2.4);
    flash(0.08 * k);
    sound('boom', st.p.x, st.p.z, 60, 1);
  }
  const u = mark();
  const D = 0.7;
  if (st.t < D + 0.15) {
    const x0 = ax(1.4, GUN_SIDE);
    const z0 = az(1.4, GUN_SIDE);
    const y0 = hy(GUN_UP);
    const grow = easeOut(seg(0, 0.08)) * (1 - easeIn(seg(D, D + 0.15)));
    const drop = u ? chest(u) - y0 : -0.6;
    const far = u ? Math.max(6, Math.hypot(u.x - x0, u.z - z0)) : L;
    const y1 = y0 + (drop / far) * L;
    const w = (0.7 + 0.7 * k) * grow * (1 + 0.12 * Math.sin(st.t * 70));
    propTo(0, 'beam', x0, y0, z0, ax(L, GUN_SIDE * 0.3), y1, az(L, GUN_SIDE * 0.3), w, 0.95);
    prop(1, 'orb', x0, y0, z0, 0.9 * grow + 0.2, 0.9);
    if (Math.floor(st.t / 0.1) !== Math.floor(c.prev / 0.1) || on(0)) {
      for (const v of st.kit.sweep(st.p.x, st.p.z, st.p.yaw, L, 0.1, pw() * 0.85)) {
        impact(v.x, chest(v), v.z, 1.1);
        st.kit.shove(v, st.p.x, st.p.z, 0.5);
      }
      const gx = ax(L * 0.8);
      const gz = az(L * 0.8);
      card({ book: 'blast', x: gx, y: ground(gx, gz) + 1, z: gz, size: 3 + 2 * k, grow: 1.4, life: 0.35, hot: 0.9, rot: rnd(st.t) * TAU });
      light(x0, y0, z0, 6, 14, 0.14);
      shake(0.3 + 0.2 * k);
    }
  }
  if (on(D)) smoke(ax(1.6, GUN_SIDE), hy(GUN_UP), az(1.6, GUN_SIDE), 1.6, 5, 1, c.key, '#555060');
});
defineAct('air.cannon', 0.8, () => {
  if (!on(0)) return;
  const at = spot(6);
  st.kit.shoot({ x: ax(0.6), y: hy(1), z: az(0.6) }, { x: at.x, y: at.y, z: at.z }, 46, pw() * 3, 5.6, 0.9, { spell: 'shell.big' });
  muzzle(1.8);
  thud(0.4);
});
defineAct('dash.cannon', 0.6, () => {
  if (!on(0.02)) return;
  muzzle(2);
  for (const u of struck(6.5, 0.75, 3.2, { push: 5, size: 1.8 })) st.kit.stun(u, 0.5);
  card({ book: 'blast', x: ax(2.6), y: hy(1.3), z: az(2.6), size: 6, grow: 1.5, life: 0.45, hot: 0.9 });
  thud(0.5);
});

// ---------------------------------------------------------------------------------------------------------------------
// The swords: a cut that goes on without you; a blade planted in the ground and the light let out of it; a draw-cut.

defineAct('heavy.sword', 0.8, () => {
  const k = lvl();
  const c = st.c;
  const R = 6 + 3 * k;
  if (on(0)) swish(true);
  if (during(0, 0.36)) {
    // The blade itself, grown to a giant's for the length of one swing.
    const a = st.p.yaw + lerp(-1.6, 1.6, easeOut(seg(0.02, 0.24)));
    propTo(0, 'blade', st.p.x, hy(1.2), st.p.z, st.p.x + Math.sin(a) * R, hy(1.1), st.p.z + Math.cos(a) * R, 1.1 + 0.5 * k, 1 - seg(0.22, 0.36));
  }
  whirl(0.1, 1, 1.2 + 0.4 * k);
  if (!on(0.12)) return;
  struck(R, 1.6, 6, { size: 1.9 });
  if (k > 0.6) {
    const a = loose(32, 0, 1.2);
    st.kit.shoot(a.from, { x: a.to.x, y: a.from.y, z: a.to.z }, 32, pw() * 2.4, 0, 2, { spell: c.element === 'shadow' ? 'swordwave.red' : 'swordwave', pierce: true, life: 0.7 });
  }
  light(st.p.x, hy(1.2), st.p.z, 7, 14, 0.25, c.color);
  thud(k);
});
defineAct('air.sword', 0.9, () => {
  const c = st.c;
  if (on(0)) {
    const q = quake(0.5, 5.4, 4, 0.5, false, 1.6);
    whirl(0, 1, 1.5);
    card({ tile: 'column', x: q.x, y: q.y, z: q.z, size: 3, tall: 9, life: 0.4, face: 'stand', hot: 0.9 });
    ringOut(q.x, q.z, 1, 12, 0.4);
    thud(0.7);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + st.c.yaw;
    const k = seg(0.02, 0.4);
    if (k <= 0 || k >= 1) continue;
    const x = c.px + Math.sin(a) * (1 + 4 * k);
    const z = c.pz + Math.cos(a) * (1 + 4 * k);
    const y = ground(x, z);
    propTo(i, 'blade', x, y - 0.5, z, x, y + 3.6 * (1 - k), z, 0.5, 1 - k);
  }
});
defineAct('dash.sword', 0.6, () => {
  const c = st.c;
  if (on(0)) swish(true);
  whirl(0.04, -1, 1);
  if (on(0.08)) {
    struck(5, 1.2, 3.4, { size: 1.6 });
    streak(ax(-4), hy(1.1), az(-4), ax(6), hy(1.1), az(6), 0.4, 0.3, c.core);
    thud(0.4);
  }
});
const waveHit = () => {
  if (on(0)) impact(st.c.ax, st.c.ay, st.c.az, 1.4);
};
defineAct('swordwave.hit', 0.35, waveHit);
defineAct('swordwave.red.hit', 0.35, waveHit);

// ---------------------------------------------------------------------------------------------------------------------
// The staffs: what each is made of, let go all at once. One script for them all, in the staff's own element.

/** The element's mark on a place: what a burst of it leaves there, and does to those caught. */
function elemental(x: number, y: number, z: number, r: number, hit: Unit[], salt: number) {
  switch (st.c.element) {
    case 'fire':
      fires(x, z, r * 0.8, 8, salt, 2, 1);
      card({ book: 'boom', x, y: y + r * 0.4, z, size: r * 1.7, life: 0.8, hot: 0.8 });
      scorch(x, z, r * 0.6);
      sound('cast_fire', x, z, 50, 0.8);
      break;
    case 'frost':
      for (const u of hit) st.kit.freeze(u, 1.1);
      shatter(x, y + 1, z, r * 0.4);
      floor('impact', x, z, r * 1.8, 1.6, { color: '#cfefff', alpha: 0.6 });
      sound('cast_ice', x, z, 50, 0.8);
      break;
    case 'storm':
      for (const u of hit.slice(0, 5)) {
        strike(u.x, u.y, u.z, 14, 0.24, 0.26, u.uid);
        st.kit.stun(u, 0.7);
      }
      if (!hit.length) strike(x, y, z, 14, 0.3, 0.26, salt);
      sound('thunder', x, z, 60, 0.7);
      break;
    case 'earth':
      for (const u of hit) st.kit.stun(u, 0.8);
      smoke(x, y + 0.3, z, r, 6, 1, salt, '#6b5a48');
      floor('impact', x, z, r * 1.6, 2, { color: '#2a1c10', body: 1, hot: 0, alpha: 0.8 });
      sound('slam', x, z, 60, 0.9);
      break;
    default:
      motes(x, z, r, 16, salt);
      card({ tile: 'compass', x, y: y + 1.2, z, size: r, grow: 1.8, life: 0.4, spin: 4, hot: 0.8 });
      sound('cast_light', x, z, 50, 0.8);
  }
}
defineAct('heavy.staff', 0.9, () => {
  const k = lvl();
  const at = kept(() => spot(26));
  const T = 0.22;
  if (on(0)) {
    sound('cast_whoosh', st.p.x, st.p.z, 40, 1);
    card({ tile: 'ripples', x: ax(1), y: hy(1.8), z: az(1), size: 1.4, grow: 3.4, life: 0.3, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
  }
  if (st.t < T) {
    const u = seg(0, T);
    const x = lerp(ax(1), at.x, u);
    const z = lerp(az(1), at.z, u);
    const pr = propTo(0, 'comet', x, lerp(hy(1.9), at.y + 1, u), z, at.x, at.y + 1, at.z, 0.7 + 0.8 * k, 1, st.c.color);
    pr.h = pr.r;
  }
  if (!on(T)) return;
  const r = 3.4 + 2.2 * k;
  const hit = st.kit.blast(at.x, at.y, at.z, r, pw() * 5, k > 0.6 ? 0.7 : 0, false);
  elemental(at.x, at.y, at.z, r, hit, st.c.key);
  card({ tile: 'flare', x: at.x, y: at.y + 1, z: at.z, size: r * 2.2, grow: 1.4, life: 0.2, hot: 1, color: st.c.core });
  ringOut(at.x, at.z, 1, r * 2.6, 0.4);
  light(at.x, at.y + 1.5, at.z, 6 + 3 * k, r * 4, 0.35);
  if (full()) flash(0.06);
  thud(k * clamp01(1.3 - Math.hypot(at.x - st.p.x, at.z - st.p.z) / 40));
});
defineAct('air.staff', 1, () => {
  // Seven, let fall in a ring about where you're looking and one in the heart of it.
  const at = kept(() => spot(9));
  for (let i = 0; i < 7; i++) {
    const t = 0.02 + i * 0.05;
    const a = (i / 6) * TAU;
    const d = i === 6 ? 0 : 2.8;
    const x = at.x + Math.sin(a) * d;
    const z = at.z + Math.cos(a) * d;
    const y = ground(x, z);
    if (during(t, t + 0.2)) {
      const u = seg(t, t + 0.2);
      const pr = propTo(i, 'comet', lerp(st.p.x, x, u), lerp(hy(2.2), y + 0.3, u), lerp(st.p.z, z, u), x, y, z, i === 6 ? 0.7 : 0.4, 1);
      pr.h = pr.r;
    }
    if (on(t + 0.2)) {
      const hit = st.kit.blast(x, y, z, i === 6 ? 3.4 : 2.2, pw() * (i === 6 ? 1.6 : 0.8), i === 6 ? 0.4 : 0, true);
      if (i === 6) {
        elemental(x, y, z, 3.4, hit, st.c.key);
        thud(0.4);
      }
      card({ book: 'hit', x, y: y + 0.8, z, size: 2.6, life: 0.3, hot: 0.9 });
      ringOut(x, z, 0.6, 5, 0.3);
    }
  }
});
defineAct('dash.staff', 0.5, () => {
  // Swept round you as you come out of it.
  if (on(0)) sound('cast_whoosh', st.p.x, st.p.z, 40, 1);
  arcFx(0, 0, 0.24, 3, 7, 1.2, 0);
  if (!on(0.06)) return;
  const hit = struck(5, Math.PI, 2.6, { push: 3.5, size: 1.3 });
  ringOut(st.p.x, st.p.z, 1, 11, 0.35);
  floor('swirl', st.p.x, st.p.z, 7, 0.4, { grow: 1.3, spin: 12, alpha: 0.6 });
  elemental(st.p.x, ground(st.p.x, st.p.z), st.p.z, 3, hit.slice(0, 3), st.c.key);
  thud(0.3);
});

// ---------------------------------------------------------------------------------------------------------------------
// The grimoires: a chapter read out at once (a river of pages), pages rained down, and the book slammed shut.

defineAct('heavy.grimoire', 1.1, () => {
  const k = lvl();
  const c = st.c;
  const at = kept(() => spot(16));
  if (on(0)) sound('page', st.p.x, st.p.z, 40, 1);
  // A swarm of pages, out to the foe, and there it opens round them.
  if (st.t < 0.9) {
    const u = easeOut(seg(0, 0.26));
    const p = prop(0, 'pages', lerp(ax(0.8), at.x, u), lerp(hy(0.8), at.y, u), lerp(az(0.8), at.z, u), lerp(0.9, 2.6 + k, seg(0.2, 0.34)), 1 - seg(0.72, 0.9));
    p.h = lerp(1.2, 4.5, seg(0.2, 0.34));
    if (st.t > 0.24) for (let i = 0; i < 3; i++) ribbon(1 + i, at.x, at.y + 0.8 + i * 1.2, at.z, at.x + Math.sin(st.t * 11 + i * 2) * (2.6 + k), at.y + 0.8 + i * 1.2, at.z + Math.cos(st.t * 11 + i * 2) * (2.6 + k), 3.2, 0.5, 0.8 * (1 - seg(0.65, 0.85)), i % 2 ? c.core : c.color);
  }
  for (let i = 0; i < 5; i++)
    if (on(0.3 + i * 0.1)) {
      const last = i === 4;
      const hit = st.kit.blast(at.x, at.y, at.z, 3 + 1.4 * k, pw() * (last ? 2 : 1), last ? 0.6 : 0, true);
      card({ tile: 'swirl', x: at.x, y: at.y + 1, z: at.z, size: 4, grow: 1.4, life: 0.25, spin: 12, hot: 0.7 });
      if (last) {
        elemental(at.x, at.y, at.z, 4, hit, c.key);
        thud(k * 0.7);
      }
    }
});
defineAct('air.grimoire', 1.1, () => {
  const at = kept(() => spot(7));
  if (on(0)) sound('page', st.p.x, st.p.z, 40, 1);
  if (st.t < 0.8) prop(0, 'pages', at.x, at.y + lerp(5, 0, seg(0, 0.2)), at.z, 4, 1 - seg(0.55, 0.8)).h = 5;
  for (let i = 0; i < 4; i++) if (on(0.18 + i * 0.12)) st.kit.blast(at.x, at.y, at.z, 4.6, pw() * 1.1, i === 3 ? 0.5 : 0, true);
  if (on(0.54)) {
    elemental(at.x, at.y, at.z, 4, st.kit.foes(at.x, at.z, 4), st.c.key);
    ringOut(at.x, at.z, 1, 11, 0.4);
    thud(0.4);
  }
});
defineAct('dash.grimoire', 0.6, () => {
  const b = easeIn(seg(0, 0.14));
  if (st.t < 0.34) {
    const p = propTo(0, 'tome', ax(2.4), hy(1.4), az(2.4), ax(6), hy(1.4), az(6), 3.2, 1 - seg(0.2, 0.34));
    p.h = 1 - b;
  }
  if (!on(0.14)) return;
  struck(5, 1, 3, { push: 4, stun: 0.6, size: 1.6 });
  card({ tile: 'shock', x: ax(2.4), y: hy(1.4), z: az(2.4), size: 2.6, grow: 3, life: 0.28, face: 'yaw', yaw: st.p.yaw, hot: 1 });
  thud(0.45);
  sound('slam', st.p.x, st.p.z, 40, 0.7);
});
