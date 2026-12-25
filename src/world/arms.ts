/* The arms: what the weapons that aren't a staff do when you strike with them. Every blow of every chain is a script
   of its own (see cutaway.ts: Act), named `arm.<kind><step>` and started by the sim the moment you press (see ARMS in
   sim.ts, which keeps only the timing and the footwork). A script both shows the blow and lands it: the hero's own
   animation is played by the scene, and here the blade of force, the chain, the arrow or the fist of light is drawn,
   and at the beat the arm comes through, whoever is in its way is struck.

   What's thrown (an arrow, a blade of wind, a seal, a shell) is a missile with a script of its own where it lands
   (`<name>.hit`), as the spells' are. Damage is in multiples of the caster's power (`pow`). */
import { card, clamp01, defineAct, during, easeOut, flash, ground, GUN_SIDE, GUN_UP, lerp, light, lines, on, prop, propTo, punch, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { floor, jolt, mark, ringOut, shatter, smoke, STORM } from './spells';

const TAU = Math.PI * 2;
export const pw = () => st.c.pow ?? 0;
/** A point `d` ahead of the hero as they stand now and `s` to their right; and a height on them. */
export const ax = (d: number, s = 0) => st.p.x + Math.sin(st.p.yaw) * d + Math.cos(st.p.yaw) * s;
export const az = (d: number, s = 0) => st.p.z + Math.cos(st.p.yaw) * d - Math.sin(st.p.yaw) * s;
export const hy = (k = 1.3) => st.p.y + k;
/** The same, along the way the blow was first struck (for what's let go and no longer turns with you). */
export const cx = (d: number, s = 0) => st.c.px + Math.sin(st.c.yaw) * d + Math.cos(st.c.yaw) * s;
export const cz = (d: number, s = 0) => st.c.pz + Math.cos(st.c.yaw) * d - Math.sin(st.c.yaw) * s;
export const chest = (u: Unit) => u.y + u.def.scale * 1.1;

/** The mark a blow leaves where it lands. */
export function impact(x: number, y: number, z: number, size = 1, color = st.c.color) {
  card({ book: 'hit', x, y, z, size: 1.9 * size, life: 0.28, color, hot: 0.85, rot: rnd(x * 3 + z) * TAU });
  card({ tile: 'spikes', x, y, z, size: 0.9 * size, grow: 2.2, life: 0.18, color: st.c.core, hot: 1, rot: rnd(x + z * 5) * TAU });
  sparks(x, y, z, Math.round(6 + size * 5), 6 + size * 2, { life: 0.3, size: 0.22, color: st.c.core, fadeTo: color, drag: 4 });
}

interface Blow {
  push?: number;
  pull?: number;
  stun?: number;
  /** Thrown up off their feet (and away) this hard. */
  toss?: number;
  size?: number;
  quiet?: boolean;
}
/** The blow lands: everyone within `reach` and `arc` of the way you face takes `mult` of your power. */
export function struck(reach: number, arc: number, mult: number, o: Blow = {}): Unit[] {
  const p = st.p;
  const hit = st.kit.sweep(p.x, p.z, p.yaw, reach, arc, pw() * mult);
  for (const u of hit) {
    impact(u.x, chest(u), u.z, o.size ?? 1);
    if (o.push) st.kit.shove(u, p.x, p.z, o.push);
    if (o.pull) st.kit.pull(u, p.x, p.z, o.pull);
    if (o.stun) st.kit.stun(u, o.stun);
    if (o.toss) {
      const d = Math.hypot(u.x - p.x, u.z - p.z) || 1;
      st.kit.launch(u, o.toss, 0, ((u.x - p.x) / d) * o.toss * 1.3, ((u.z - p.z) / d) * o.toss * 1.3);
    }
  }
  if (hit.length) {
    st.kit.landed?.();
    st.kit.stop(0.025 + 0.02 * (o.size ?? 1));
    shake(0.22 * (o.size ?? 1));
    if (!o.quiet) sound((o.size ?? 1) > 1.4 ? 'hit_heavy' : 'hit', p.x, p.z, 40, 0.8);
  }
  return hit;
}

/** A blade of force thrown off a swing: from your hands out to `reach` between `from` and `to`, `wide` across, lying
    flat or (`upright` toward 1) on edge. */
export function arcFx(slot: number, from: number, to: number, reach: number, wide: number, y = 1.2, upright = 0, color = st.c.color, alpha = 1) {
  if (!during(from, to)) return;
  const k = seg(from, to);
  const d = lerp(0.6, reach, easeOut(k));
  propTo(slot, 'crescent', ax(d), hy(y), az(d), ax(d + 1), hy(y), az(d + 1), wide * (0.55 + 0.45 * k), (1 - k * k) * alpha, color).h = upright;
}
/** The whoosh of a swing. */
export const swish = (heavy = false) => sound(heavy ? 'swing_heavy' : 'swing', st.p.x, st.p.z, 30, 0.7);
/** Where a missile let go now should be sent: at the one struck at (led, if they're moving), else straight ahead. */
export function loose(speed: number, side = 0, up = 1.4) {
  const from = { x: ax(0.7, side), y: hy(up), z: az(0.7, side) };
  const u = mark();
  if (u) {
    const lead = Math.hypot(u.x - st.p.x, u.z - st.p.z) / speed;
    const x = u.x + (u.vx || 0) * lead;
    const z = u.z + (u.vz || 0) * lead;
    return { from, to: { x, y: ground(x, z) + u.def.scale * 0.9, z } };
  }
  return { from, to: { x: ax(40), y: hy(1.1), z: az(40) } };
}
/** The same shot turned `a` radians aside (a fan of them). */
export function fanned(aim: { from: { x: number; y: number; z: number }; to: { x: number; y: number; z: number } }, a: number) {
  const dx = aim.to.x - aim.from.x;
  const dz = aim.to.z - aim.from.z;
  return { x: aim.from.x + dx * Math.cos(a) + dz * Math.sin(a), y: aim.to.y, z: aim.from.z + dz * Math.cos(a) - dx * Math.sin(a) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Titan Gauntlets: jab, cross, hook, and a kick that sends them flying. Every blow throws a fist of fire ahead of it.

function punchAct(side: number, reach: number, arc: number, mult: number, big: number, at = 0.08) {
  if (on(0)) swish();
  // The fist of light thrown ahead of your own.
  // (As big as you are, and out beside you where it can be seen past your own back.)
  if (during(at - 0.06, at + 0.2)) {
    const k = seg(at - 0.06, at + 0.2);
    const d = lerp(0.3, reach * 1.25, easeOut(k));
    const s = side * (2.2 - k);
    propTo(0, 'fist', ax(d, s), hy(1.7), az(d, s), ax(d + 1, s * 0.6), hy(1.6), az(d + 1, s * 0.6), 2.1 * big, 1 - k * k * k);
  }
  if (on(at)) {
    struck(reach, arc, mult, { size: big });
    const x = ax(reach * 0.8, side);
    const z = az(reach * 0.8, side);
    streak(ax(0.4, side * 2), hy(1.7), az(0.4, side * 2), ax(reach * 1.3, side), hy(1.6), az(reach * 1.3, side), 0.5 * big, 0.2);
    card({ tile: 'ripples', x, y: hy(1.6), z, size: 1.1 * big, grow: 3.4, life: 0.24, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
    card({ tile: 'shock', x, y: hy(1.6), z, size: 1.6 * big, grow: 2.6, life: 0.2, face: 'yaw', yaw: st.p.yaw, hot: 1, color: st.c.core });
    card({ book: 'blast', x, y: hy(1.5), z, size: 2.3 * big, grow: 1.4, life: 0.32, rot: rnd(st.c.key) * TAU, hot: 0.9 });
    sparks(x, hy(1.5), z, 8, 9, { life: 0.35, size: 0.26, color: '#ffe9a8', fadeTo: st.c.color, gravity: 6, drag: 2 });
    light(x, hy(1.5), z, 4 * big, 9, 0.18);
  }
}
defineAct('arm.gauntlets0', 0.4, () => punchAct(0.35, 2.6, 0.9, 1, 1));
defineAct('arm.gauntlets1', 0.4, () => punchAct(-0.35, 2.6, 0.9, 1, 1));
defineAct('arm.gauntlets2', 0.45, () => punchAct(0.2, 2.8, 1.2, 1.3, 1.5, 0.1));
defineAct('arm.gauntlets3', 0.7, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.08, 0.24, 3.4, 4.5, 0.9, 0.25);
  if (!on(0.14)) return;
  const hit = struck(3.1, 1, 2.2, { toss: 6.5, size: 1.8 });
  const x = ax(2);
  const z = az(2);
  card({ book: 'blast', x, y: hy(1), z, size: 3.4, grow: 1.5, life: 0.5, hot: 0.9 });
  card({ book: 'boom', x, y: hy(1.2), z, size: 3, life: 0.6, hot: 0.7 });
  ringOut(x, z, 1.2, 6, 0.35);
  sparks(x, hy(1), z, 18, 9, { life: 0.6, size: 0.3, color: '#ffe9a8', fadeTo: '#c8280c', gravity: 9, drag: 1.2 });
  light(x, hy(1), z, 6, 12, 0.3);
  if (hit.length) {
    punch(0.45);
    shake(0.55);
    sound('explosion', x, z, 50, 0.6);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Twin Fangs: a cross-cut, a double thrust, and then you're behind them (the sim puts you there) with both blades down.

defineAct('arm.daggers0', 0.35, () => {
  if (on(0)) swish();
  // (Kept small and clear, close as you are: two cuts you can see your foe between.)
  arcFx(0, 0.02, 0.18, 3.4, 3.6, 1.5, 0.4, st.c.color, 0.6);
  arcFx(1, 0.05, 0.21, 3.4, 3.2, 1.2, -0.4, st.c.color, 0.6);
  if (on(0.07)) struck(2.8, 1.1, 1);
});
defineAct('arm.daggers1', 0.35, () => {
  if (on(0)) swish();
  // A great fang of ice thrown out ahead of each of your own.
  if (during(0.02, 0.26)) {
    const k = seg(0.02, 0.26);
    const d = lerp(0, 2.2, easeOut(k));
    [-1, 1].forEach((s, i) => propTo(i, 'dagger', ax(d, s * 1.1), hy(1.75), az(d, s * 1.1), ax(d + 4, s * 0.2), hy(1.3), az(d + 4, s * 0.2), 2.6, 1 - k * k * k));
  }
  if (!on(0.07)) return;
  struck(3.4, 0.6, 1.1);
  for (const s of [-1, 1]) streak(ax(0.5, s), hy(1.7), az(0.5, s), ax(4.4, s * 0.25), hy(1.3), az(4.4, s * 0.25), 0.3, 0.22);
  card({ tile: 'cross', x: ax(3.2), y: hy(1.4), z: az(3.2), size: 2.6, grow: 1.5, life: 0.18, hot: 1, color: st.c.core });
});
defineAct('arm.daggers2', 0.6, () => {
  const c = st.c;
  if (on(0)) {
    // The line you went along: from where you were to where you are.
    streak(c.px, c.py + 1.2, c.pz, st.p.x, st.p.y + 1.2, st.p.z, 0.16, 0.3, c.color);
    card({ tile: 'puffRing', x: c.px, y: c.py + 0.2, z: c.pz, size: 1.2, grow: 2.2, life: 0.35, alpha: 0.4, face: 'ground' });
    sound('blink', st.p.x, st.p.z, 30, 0.8);
  }
  arcFx(0, 0.06, 0.24, 3.6, 6.5, 1.4, 0.55);
  arcFx(1, 0.06, 0.24, 3.6, 6.5, 1.4, -0.55, c.core);
  if (!on(0.12)) return;
  const hit = struck(3.1, 1.4, 2.4, { size: 1.6 });
  for (const u of hit) {
    st.kit.freeze(u, 1);
    shatter(u.x, chest(u), u.z, 0.9);
  }
  if (hit.length) {
    punch(0.35);
    lines(0.4);
    sound('cast_ice', st.p.x, st.p.z, 40, 0.7);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Gale Fans: a blade of wind off each sweep, and with both fans together a whirlwind that walks out through them.

function galeAct(side: number, upright: number) {
  if (on(0)) {
    swish();
    sound('cast_wind', st.p.x, st.p.z, 30, 0.5);
  }
  if (!on(0.1)) return;
  const a = loose(30, side, 1.25);
  st.kit.shoot(a.from, a.to, 30, pw(), 0, 1.1, { spell: upright ? 'gale.up' : 'gale', pierce: true, life: 0.5 });
  card({ tile: 'swirl', x: a.from.x, y: a.from.y, z: a.from.z, size: 1.6, grow: 2, life: 0.3, spin: 9, hot: 0.7 });
  card({ tile: 'ripples', x: a.from.x, y: a.from.y, z: a.from.z, size: 0.7, grow: 3, life: 0.22, face: 'yaw', yaw: st.p.yaw, hot: 0.8 });
}
defineAct('arm.fans0', 0.4, () => galeAct(0.4, 0));
defineAct('arm.fans1', 0.4, () => galeAct(-0.4, 1));
defineAct('arm.fans2', 1.7, () => {
  const c = st.c;
  const t = st.t;
  if (on(0)) {
    swish(true);
    sound('cast_wind', st.p.x, st.p.z, 40, 0.9);
    floor('swirl', st.p.x, st.p.z, 3, 0.5, { grow: 1.8, spin: 8, alpha: 0.8 });
  }
  if (t < 0.15) return;
  // It walks out the way you sent it, 13 steps over its life.
  const k = seg(0.15, 1.6);
  const d = 2 + 13 * k;
  const x = cx(d, Math.sin(t * 5) * 0.8);
  const z = cz(d, Math.sin(t * 5) * 0.8);
  const y = ground(x, z);
  const a = clamp01(seg(0.15, 0.35)) * (1 - seg(1.4, 1.65));
  prop(0, 'twister', x, y, z, 2.6, a).h = 7;
  if (during(0.2, 1.55)) {
    const i = Math.floor(t / 0.24);
    if (i !== Math.floor(st.c.prev / 0.24)) {
      const last = t > 1.3;
      for (const u of st.kit.blast(x, y, z, 3, pw() * 0.55, last ? 0.8 : 0, true)) if (!last) st.kit.pull(u, x, z, 1.2);
      floor('swirl', x, z, 5, 0.4, { grow: 1.4, spin: 10, alpha: 0.6, rot: i });
      sparks(x, y + 0.4, z, 8, 6, { life: 0.5, size: 0.25, color: c.core, fadeTo: c.color, gravity: -4, drag: 1.5 }, true);
    }
  }
});
function galeHit() {
  if (!on(0)) return;
  const c = st.c;
  card({ tile: 'swirl', x: c.ax, y: c.ay, z: c.az, size: 1.4, grow: 2.2, life: 0.3, spin: 12, hot: 0.8 });
  card({ tile: 'trace', x: c.ax, y: c.ay, z: c.az, size: 1.6, stretch: 3, grow: 1.5, life: 0.18, rot: rnd(c.key) * TAU, hot: 1, color: c.core });
  sparks(c.ax, c.ay, c.az, 7, 6, { life: 0.3, size: 0.2, color: c.core, fadeTo: c.color, drag: 4 });
}
defineAct('gale.hit', 0.35, galeHit);
defineAct('gale.up.hit', 0.35, galeHit);
defineAct('vacuum.hit', 0.35, galeHit);
defineAct('vacuum.up.hit', 0.35, galeHit);
defineAct('vacuum.great.hit', 0.35, galeHit);

// ---------------------------------------------------------------------------------------------------------------------
// Spirit Chains: a chain lashed out a long way from each hand in turn, then both swung right round, dragging everyone
// they catch to your feet.

const LASH = 9.5;
function lashAct(side: number) {
  const u = mark();
  // Out to the one struck at (or its full length), then back.
  const far = u ? Math.min(LASH, Math.hypot(u.x - st.p.x, u.z - st.p.z) + 0.6) : LASH;
  if (on(0)) swish();
  if (during(0.03, 0.42)) {
    const out = easeOut(seg(0.03, 0.15)) * (1 - seg(0.26, 0.42));
    const pr = propTo(0, 'chain', ax(0.5, side * 2), hy(1.6), az(0.5, side * 2), ax(0.5 + far * out, side * 2 * (1 - out)), hy(1.25), az(0.5 + far * out, side * 2 * (1 - out)), 0.36, clamp01(out * 4));
    pr.h = 0.5 * (1 - out) + 0.08;
    card({ tile: 'flare', x: pr.tx, y: pr.ty, z: pr.tz, size: 1.5, life: 0.07, hot: 1, color: st.c.core });
  }
  if (!on(0.14)) return;
  struck(far + 0.4, 0.22, 1.1);
  const x = ax(far);
  const z = az(far);
  card({ tile: 'spikes', x, y: hy(1.25), z, size: 2.2, grow: 2.2, life: 0.22, hot: 1, color: st.c.core });
  card({ tile: 'shock', x, y: hy(1.25), z, size: 1.4, grow: 2.6, life: 0.22, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
  sparks(x, hy(1.25), z, 12, 8, { life: 0.3, size: 0.2, color: st.c.core, fadeTo: st.c.color, drag: 4 });
  sound('block', x, z, 40, 0.5);
}
defineAct('arm.chains0', 0.45, () => lashAct(0.4));
defineAct('arm.chains1', 0.45, () => lashAct(-0.4));
defineAct('arm.chains2', 0.75, () => {
  const R = 8;
  if (on(0)) swish(true);
  // Both chains swung round from one side to the other.
  if (during(0.05, 0.5)) {
    const k = seg(0.08, 0.32);
    const a = st.p.yaw + lerp(-1.7, 1.7, k);
    const alpha = clamp01(seg(0.05, 0.1) * 3) * (1 - seg(0.36, 0.5));
    for (let i = 0; i < 2; i++) {
      const b = a - i * 0.35;
      const r = R - i * 2.2;
      propTo(i, 'chain', ax(0.4, i ? -0.4 : 0.4), hy(1.3), az(0.4, i ? -0.4 : 0.4), st.p.x + Math.sin(b) * r, hy(1 + i * 0.3), st.p.z + Math.cos(b) * r, 0.36, alpha).h = 0.3;
    }
  }
  if (!on(0.2)) return;
  const hit = struck(R, 1.5, 1.5, { pull: 5.5, size: 1.3 });
  ringOut(st.p.x, st.p.z, 2, R * 2, 0.35, { alpha: 0.6 });
  if (hit.length) {
    punch(0.3);
    sound('clang_big', st.p.x, st.p.z, 40, 0.6);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Dawnstring Bow: arrows of light, and every third time five at once that go through whatever they meet.

export function looseFx(k = 1) {
  const x = ax(0.9);
  const z = az(0.9);
  card({ tile: 'ripples', x, y: hy(1.4), z, size: 0.6 * k, grow: 3.4, life: 0.22, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
  card({ tile: 'cross', x, y: hy(1.4), z, size: 1.8 * k, grow: 1.4, life: 0.14, hot: 1, color: st.c.core });
  light(x, hy(1.4), z, 2.5 * k, 8, 0.2);
  sound('bow', x, z, 40, 0.8);
}
function arrowAct() {
  if (!on(0.14)) return;
  const a = loose(80);
  st.kit.shoot(a.from, a.to, 80, pw(), 0, 0.3, { spell: 'arrow' });
  looseFx();
}
defineAct('arm.bow0', 0.3, arrowAct);
defineAct('arm.bow1', 0.3, arrowAct);
defineAct('arm.bow2', 0.4, () => {
  if (!on(0.18)) return;
  const a = loose(80);
  for (let i = -2; i <= 2; i++) st.kit.shoot(a.from, fanned(a, i * 0.09), 80, pw() * 0.7, 0, 0.3, { spell: 'arrow', pierce: true, life: 0.7 });
  looseFx(1.6);
  floor('compass', st.p.x, st.p.z, 2.6, 0.4, { grow: 1.3, spin: 4, alpha: 0.8 });
  shake(0.2);
});
defineAct('arrow.hit', 0.35, () => {
  if (!on(0)) return;
  const c = st.c;
  card({ tile: 'cross', x: c.ax, y: c.ay, z: c.az, size: 2, grow: 1.4, life: 0.18, hot: 1, color: c.core });
  card({ tile: 'flare', x: c.ax, y: c.ay, z: c.az, size: 1.5, grow: 1.6, life: 0.22, hot: 1 });
  card({ tile: 'ripples', x: c.ax, y: c.ay, z: c.az, size: 0.5, grow: 3.5, life: 0.25, face: 'yaw', yaw: c.yaw, hot: 0.9 });
  sparks(c.ax, c.ay, c.az, 9, 8, { life: 0.3, size: 0.2, color: c.core, fadeTo: c.color, drag: 4 });
  light(c.ax, c.ay, c.az, 2.5, 7, 0.18);
});

// ---------------------------------------------------------------------------------------------------------------------
// Sealing Tags: a seal thrown sticks where it lands, its ink lights, and it bursts. The third throw is three at once,
// each after a different foe.

function tagAct(n: number) {
  if (!on(0.12)) return;
  const a = loose(34);
  const u = mark();
  const others = u ? st.kit.foes(u.x, u.z, 12).filter((o) => o !== u) : [];
  const seeks = n === 1 ? [u] : [others[0] ?? u, u, others[1] ?? u];
  seeks.forEach((seek, i) => st.kit.shoot(a.from, fanned(a, (i - (n - 1) / 2) * 0.3), 34, pw() * 0.35, 0, 0.3, { spell: 'seal', seek: seek ?? undefined }));
  card({ tile: 'heptagram', x: a.from.x, y: a.from.y, z: a.from.z, size: 0.8 * (n > 1 ? 1.6 : 1), grow: 2.2, life: 0.3, face: 'yaw', yaw: st.p.yaw, spin: 4, hot: 0.8 });
  sound('page', st.p.x, st.p.z, 30, 0.8);
}
defineAct('arm.talismans0', 0.3, () => tagAct(1));
defineAct('arm.talismans1', 0.3, () => tagAct(1));
defineAct('arm.talismans2', 0.35, () => tagAct(3));
defineAct('seal.hit', 1.1, () => {
  const c = st.c;
  const u = c.victims[0]?.u;
  const stuck = u && u.state !== 'dead';
  const x = stuck ? u.x : c.ax;
  const z = stuck ? u.z : c.az;
  const y = stuck ? chest(u) + 0.3 : c.ay;
  const FUSE = 0.5;
  // Stuck fast, its ink coming alight.
  if (st.t < FUSE) {
    const pr = prop(0, 'seal', x, y, z, 1.3, 1);
    pr.h = seg(0, FUSE);
    pr.tx = st.p.x;
    pr.tz = st.p.z;
  }
  if (on(0.02)) floor('heptagram', x, z, 2.2, FUSE, { grow: 1.6, spin: 5, alpha: 0.7 });
  if (!on(FUSE)) return;
  st.kit.blast(x, y, z, 3.2, pw() * 3, 0.3, true);
  card({ book: 'blast', x, y, z, size: 3.6, grow: 1.5, life: 0.5, hot: 0.6, body: 0.7 });
  card({ tile: 'flare', x, y, z, size: 4, grow: 1.4, life: 0.18, hot: 1, color: c.core });
  card({ tile: 'heptagram', x, y, z, size: 2.6, grow: 1.8, life: 0.35, spin: -6, hot: 0.9 });
  ringOut(x, z, 1, 6.4, 0.35);
  smoke(x, y, z, 2.4, 4, 0.9, c.key, '#1c0a2a');
  sparks(x, y, z, 16, 8, { life: 0.5, size: 0.28, color: c.core, fadeTo: c.color, gravity: 4, drag: 2 });
  light(x, y, z, 5, 12, 0.3);
  shake(0.3 * clamp01(1.2 - Math.hypot(x - st.p.x, z - st.p.z) / 30));
  sound('boom', x, z, 50, 0.7);
});

// ---------------------------------------------------------------------------------------------------------------------
// Skypiercer: two thrusts that run a whole rank through (a lance of light thrown ahead of each), then a wide sweep.

function thrustAct(side: number) {
  const R = 5.6;
  if (on(0)) swish();
  if (during(0.05, 0.3)) {
    const k = seg(0.05, 0.3);
    const d = lerp(-1, 3, easeOut(k));
    const s = side + Math.sign(side) * 0.8;
    propTo(0, 'spear', ax(d, s), hy(1.7), az(d, s), ax(d + 5, s * 0.5), hy(1.5), az(d + 5, s * 0.5), 7, 1 - k * k * k);
  }
  if (!on(0.12)) return;
  const hit = struck(R, 0.28, 1.2, { quiet: true });
  streak(ax(0.6, side), hy(1.5), az(0.6, side), ax(R + 2.5, side), hy(1.4), az(R + 2.5, side), 0.4, 0.24);
  for (const u of hit) jolt(u.x, chest(u), u.z, 0.6, u.uid);
  if (hit.length) sound('cast_lightning', st.p.x, st.p.z, 40, 0.5);
}
defineAct('arm.spear0', 0.4, () => thrustAct(0.3));
defineAct('arm.spear1', 0.4, () => thrustAct(-0.1));
defineAct('arm.spear2', 0.65, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.1, 0.34, 5.2, 9, 1.15, 0, STORM);
  arcFx(1, 0.13, 0.37, 4.6, 7.5, 1.15, 0, st.c.core);
  if (!on(0.2)) return;
  const hit = struck(5.2, 1.7, 1.7, { push: 2.5, size: 1.4 });
  for (const u of hit) jolt(u.x, chest(u), u.z, 0.8, u.uid);
  ringOut(st.p.x, st.p.z, 2, 11, 0.3, { alpha: 0.5 });
});

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: two great sweeps, then right round, and a crescent of shadow let go off the end of it.

function reapAct(upright: number) {
  if (on(0)) swish(true);
  arcFx(0, 0.08, 0.3, 4.6, 8, 1.2, upright);
  arcFx(1, 0.12, 0.34, 4, 6.5, 1.2, upright, '#2a0f3d');
  if (!on(0.16)) return;
  const hit = struck(4.3, 1.5, 1.3, { size: 1.3 });
  for (const u of hit) card({ tile: 'wisp', x: u.x, y: chest(u), z: u.z, size: 1.6, grow: 1.8, life: 0.5, vy: 2, body: 0.6, hot: 0.4 });
}
defineAct('arm.scythe0', 0.5, () => reapAct(0.15));
defineAct('arm.scythe1', 0.5, () => reapAct(-0.35));
defineAct('arm.scythe2', 0.8, () => {
  const c = st.c;
  if (on(0)) swish(true);
  arcFx(0, 0.14, 0.4, 4.8, 9, 1.2, 0);
  if (!on(0.24)) return;
  const hit = struck(4.7, Math.PI, 1.8, { push: 1.5, size: 1.5 });
  floor('thickRing', st.p.x, st.p.z, 3, 0.35, { grow: 3.4, alpha: 0.9, body: 0.5 });
  floor('twirl', st.p.x, st.p.z, 9, 0.4, { grow: 1.2, spin: -14, alpha: 0.7, body: 0.5 });
  // The crescent thrown on through them.
  const a = loose(26, 0, 1.2);
  st.kit.shoot(a.from, { x: a.to.x, y: a.from.y, z: a.to.z }, 26, pw() * 1.2, 0, 1.6, { spell: 'reap', pierce: true, life: 0.65 });
  sound('cast_dark', st.p.x, st.p.z, 40, 0.8);
  if (hit.length) punch(0.3);
  light(st.p.x, hy(1.2), st.p.z, 4, 12, 0.3, c.color);
});
defineAct('reap.hit', 0.4, () => {
  if (!on(0)) return;
  const c = st.c;
  card({ tile: 'crescent', x: c.ax, y: c.ay, z: c.az, size: 3, stretch: 1.8, grow: 1.3, life: 0.22, rot: rnd(c.key) * TAU, hot: 1, body: 0.4 });
  card({ tile: 'wisp', x: c.ax, y: c.ay, z: c.az, size: 1.8, grow: 1.8, life: 0.5, vy: 2, body: 0.6, hot: 0.4 });
  sparks(c.ax, c.ay, c.az, 8, 6, { life: 0.4, size: 0.24, color: c.core, fadeTo: c.color, drag: 3 });
});

// ---------------------------------------------------------------------------------------------------------------------
// Worldbreaker: the ground breaks where it comes down. An overhead blow, a great swing, and then the leap: everyone
// near is thrown, and rock stands up out of the ground round where it landed.

/** The ground struck at a point `d` ahead: everyone within `r` hurt (and thrown, the nearer the harder). */
export function quake(d: number, r: number, mult: number, stun: number, big: boolean, scar = r * 0.6) {
  const x = ax(d);
  const z = az(d);
  const y = ground(x, z);
  const hit = st.kit.blast(x, y, z, r, pw() * mult, big ? 1 : 0.3, false);
  for (const u of hit) st.kit.stun(u, stun);
  if (hit.length) st.kit.landed?.();
  floor('impact', x, z, r * 1.5, 2.4, { rot: rnd(st.c.key) * TAU, alpha: 0.85, color: '#2a1c10', body: 1, hot: 0 });
  floor('crackle', x, z, r * 1.2, 0.5, { grow: 1.6, rot: rnd(st.c.key + 1) * TAU, hot: 1 });
  ringOut(x, z, 1, r * 2.1, 0.4);
  for (let i = 0; i < (big ? 9 : 5); i++) {
    const a = rnd(i, st.c.key) * TAU;
    card({ tile: 'debris', x: x + Math.sin(a) * r * 0.3, y: y + 0.4, z: z + Math.cos(a) * r * 0.3, size: 0.9 + rnd(i, 3) * 0.9, life: 0.55, vx: Math.sin(a) * r * 1.1, vz: Math.cos(a) * r * 1.1, vy: 2 + rnd(i, 4) * 3, spin: 6, rot: a, color: '#8a6a48', body: 1, hot: 0 });
  }
  smoke(x, y + 0.3, z, r * 0.9, big ? 7 : 4, 1.1, st.c.key, '#6b5a48');
  sparks(x, y + 0.3, z, big ? 26 : 14, 7 + r, { life: 0.7, size: 0.28, color: st.c.core, fadeTo: '#5a3d22', gravity: 14, drag: 1 });
  light(x, y + 1, z, big ? 7 : 4, r * 3, 0.3);
  scorch(x, z, scar);
  st.kit.stop(big ? 0.08 : 0.045);
  shake(big ? 1 : 0.55);
  punch(big ? 0.7 : 0.3);
  sound('slam', x, z, 60, big ? 1 : 0.75);
  if (big) {
    flash(0.1);
    sound('rumble', x, z, 60, 0.7);
  }
  return { x, y, z };
}
defineAct('arm.hammer0', 0.6, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.18, 0.32, 2.6, 4, 1.6, 1);
  if (on(0.3)) quake(2.4, 3.8, 1.3, 0.4, false);
});
defineAct('arm.hammer1', 0.55, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.12, 0.34, 4.2, 7.5, 1.1, 0.1);
  if (on(0.22)) struck(3.9, 1.4, 1.2, { push: 3, size: 1.5 });
});
defineAct('arm.hammer2', 1.3, () => {
  const c = st.c;
  if (on(0)) swish(true);
  if (on(0.42)) {
    const q = quake(2.8, 6.2, 2.2, 1, true);
    c.mem[0] = q.x;
    c.mem[1] = q.y;
    c.mem[2] = q.z;
  }
  if (st.t < 0.42) return;
  // Rock thrown up in a ring round the blow, standing a moment, sinking back.
  const up = easeOut(seg(0.42, 0.54)) * (1 - seg(1, 1.3));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + rnd(i, c.key);
    const r = 2.6 + rnd(i, c.key + 2) * 2.4;
    const x = c.mem[0] + Math.sin(a) * r;
    const z = c.mem[2] + Math.cos(a) * r;
    const pr = propTo(i, 'crag', x, ground(x, z), z, x + Math.sin(a), 0, z + Math.cos(a), 0.6 + rnd(i, c.key + 3) * 0.5, 1);
    pr.h = (2.2 + rnd(i, c.key + 4) * 2.2) * up;
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Aether Cannon: a shell of raw mana that bursts where it lands; every third, held a moment and let go far bigger.

export function muzzle(k: number) {
  const x = ax(1.3, GUN_SIDE);
  const z = az(1.3, GUN_SIDE);
  card({ tile: 'jet', x: ax(2, GUN_SIDE), y: hy(GUN_UP), z: az(2, GUN_SIDE), size: 2.2 * k, grow: 1.5, life: 0.16, hot: 1, rot: rnd(st.c.key) * TAU });
  card({ tile: 'ripples', x, y: hy(GUN_UP), z, size: 0.8 * k, grow: 3.4, life: 0.25, face: 'yaw', yaw: st.p.yaw, hot: 0.9 });
  card({ tile: 'flare', x, y: hy(GUN_UP), z, size: 2.4 * k, grow: 1.5, life: 0.16, hot: 1, color: st.c.core });
  smoke(x, hy(GUN_UP), z, 0.9 * k, 3, 0.6, st.c.key, '#555060');
  light(x, hy(GUN_UP), z, 5 * k, 10, 0.2);
  shake(0.25 * k);
  sound('boom', x, z, 50, 0.6 * k);
}
function shellAct() {
  if (!on(0.14)) return;
  const a = loose(40, GUN_SIDE, GUN_UP);
  st.kit.shoot(a.from, a.to, 40, pw(), 3.6, 0.5, { spell: 'shell' });
  muzzle(1);
}
defineAct('arm.cannon0', 0.3, shellAct);
defineAct('arm.cannon1', 0.3, shellAct);
defineAct('arm.cannon2', 0.6, () => {
  const c = st.c;
  if (on(0)) sound('charge', st.p.x, st.p.z, 40, 0.7);
  if (st.t < 0.32) {
    // Light drawn into the bore.
    const x = ax(1.3, GUN_SIDE);
    const z = az(1.3, GUN_SIDE);
    if (Math.floor(st.t / 0.05) !== Math.floor(c.prev / 0.05)) {
      const a = rnd(st.t * 97, c.key) * TAU;
      const b = (rnd(st.t * 31, c.key) - 0.5) * 2;
      card({ tile: 'glint', x: x + Math.sin(a) * 1.6, y: hy(GUN_UP) + b, z: z + Math.cos(a) * 1.6, size: 0.6, grow: 0.3, life: 0.22, hot: 1, vx: (-Math.sin(a) * 1.6) / 0.22, vy: -b / 0.22, vz: (-Math.cos(a) * 1.6) / 0.22 });
    }
    prop(0, 'orb', x, hy(GUN_UP), z, 0.2 + 0.5 * seg(0, 0.32), 0.9);
  }
  if (!on(0.32)) return;
  const a = loose(46, GUN_SIDE, GUN_UP);
  st.kit.shoot(a.from, a.to, 46, pw() * 1.8, 5.6, 0.9, { spell: 'shell.big' });
  muzzle(1.8);
  punch(0.3);
});
function shellHit() {
  if (!on(0)) return;
  const c = st.c;
  const r = c.rad || 3.6;
  const y = ground(c.ax, c.az);
  const k = clamp01(1.15 - Math.hypot(c.ax - st.p.x, c.az - st.p.z) / 42);
  card({ book: 'blast', x: c.ax, y: y + r * 0.3, z: c.az, size: r * 1.5, grow: 1.4, life: 0.55, hot: 0.9, rot: rnd(c.key) * TAU });
  card({ book: 'boom', x: c.ax, y: y + r * 0.35, z: c.az, size: r * 1.4, life: 0.8, hot: 0.7 });
  card({ tile: 'flare', x: c.ax, y: y + 0.5, z: c.az, size: r * 2, grow: 1.5, life: 0.2, hot: 1, color: c.core });
  ringOut(c.ax, c.az, 1, r * 2.2, 0.4);
  floor('impact', c.ax, c.az, r * 1.2, 2, { rot: rnd(c.key + 1) * TAU, alpha: 0.7, color: '#1c1410', body: 1, hot: 0 });
  smoke(c.ax, y + 0.5, c.az, r * 0.7, 4, 1.1, c.key);
  sparks(c.ax, y + 0.4, c.az, Math.round(14 + r * 3), 6 + r, { life: 0.8, size: 0.3, color: c.core, fadeTo: c.color, gravity: 9, drag: 1.2 });
  light(c.ax, y + 1, c.az, 4 + r, r * 3.5, 0.35);
  scorch(c.ax, c.az, r * 0.5);
  shake(0.2 * r * k);
  punch(0.1 * r * k);
  sound('explosion', c.ax, c.az, 60, 0.8);
}
defineAct('shell.hit', 0.9, shellHit);
defineAct('shell.big.hit', 0.9, shellHit);

// ---------------------------------------------------------------------------------------------------------------------
// The swords (the Mana Sword, the Demon Sword): every swing a great swirl of the blade's colour round you. Up, and a
// sweep that wraps you in a whirl of it, with dust thrown off the ground; then a flash at the blade and the whirl the
// other way; and the third a whole turn, both at once. (Only the look: the sim's swing lands the blow.)

/** The swirl a sweep leaves round you: `dir` 1 one way, -1 the other; `big` its size. Swooshes of the blade's colour
 *  laid round you at the waist, each turning, one inside another (no ball of light: streaks, with the ground showing
 *  through between them). */
export function whirl(at: number, dir: number, big: number) {
  if (!on(at)) return;
  const p = st.p;
  const y = hy(0.95);
  for (let j = 0; j < 4; j++) {
    const size = (7.2 - j * 1.1) * big;
    card({ tile: 'twirl', x: p.x, y: y + j * 0.08, z: p.z, size, grow: 1.12 + j * 0.05, life: 0.34 + j * 0.04, face: 'ground', spin: -dir * (8 + j * 2.5), rot: p.yaw + j * 1.7, hot: j === 3 ? 0.7 : 0.3, alpha: 0.95, color: j === 3 ? st.c.core : st.c.color });
  }
  card({ tile: 'swirl', x: p.x, y: y - 0.05, z: p.z, size: 7.6 * big, grow: 1.15, life: 0.4, face: 'ground', spin: -dir * 6, rot: p.yaw, hot: 0.25, alpha: 0.7 });
  // Dust off the ground in a ring.
  const g = ground(p.x, p.z);
  card({ tile: 'puffRing', x: p.x, y: g + 0.15, z: p.z, size: 3.4 * big, grow: 2.4, life: 0.7, alpha: 0.45, face: 'ground', color: '#b9b4c4' });
  sparks(p.x, g + 0.3, p.z, 10, 5 * big, { life: 0.8, size: 0.6, color: '#8d8898', fadeTo: '#4a4652', drag: 3, gravity: -0.5 }, true);
  // Motes of it flung off.
  sparks(p.x, y, p.z, 14, 8 * big, { life: 0.5, size: 0.2, color: st.c.core, fadeTo: st.c.color, drag: 2.5 }, true);
  light(p.x, y, p.z, 2 * big, 7, 0.12);
}
/** Up and over: a flash of the blade as it's raised. */
function raise(at: number) {
  if (on(at)) card({ tile: 'glint', x: ax(0.2, 0.3), y: hy(2.3), z: az(0.2, 0.3), size: 0.9, grow: 1.5, life: 0.16, hot: 1, color: st.c.core });
}
/** What a cut throws off as it goes by, the way it's going (`dir` 1: to your left): the blade's own light is drawn behind it
 *  (see SwingTrail), so this is only sparks off the end of it, and dust off the ground. */
function wake(at: number, dir: number) {
  if (!on(at)) return;
  const p = st.p;
  for (let i = 0; i < 14; i++) {
    const a = p.yaw + dir * (-0.9 + 2 * (i / 13));
    const [x, z, y] = [p.x + Math.sin(a) * 2.3, p.z + Math.cos(a) * 2.3, hy(1.25 - 0.7 * (i / 13) * dir + (dir < 0 ? -0.5 : 0))];
    const go = p.yaw + dir * (-0.9 + 2 * (i / 13) + Math.PI / 2);
    card({ tile: 'glint', x, y, z, size: 0.32 + 0.2 * rnd(i, st.c.key), life: 0.28 + 0.2 * rnd(i, 3), vx: Math.sin(go) * 7 + Math.sin(a) * 3, vz: Math.cos(go) * 7 + Math.cos(a) * 3, vy: 1 + 2 * rnd(i, 5), face: 'camera', hot: 1, color: i % 3 ? st.c.color : st.c.core });
  }
  const g = ground(p.x, p.z);
  sparks(ax(1.4), g + 0.3, az(1.4), 6, 4, { life: 0.6, size: 0.6, color: '#8d8898', fadeTo: '#4a4652', drag: 3, gravity: -0.5 }, true);
  light(ax(1.2), hy(1.2), az(1.2), 3, 8, 0.12);
}
defineAct('blade0', 0.5, () => {
  wake(0.14, 1);
});
defineAct('blade1', 0.5, () => {
  // The flash at the blade as it turns back.
  if (on(0.08)) {
    card({ tile: 'star', x: ax(0.9, -0.4), y: hy(1.3), z: az(0.9, -0.4), size: 1, grow: 1.4, life: 0.1, hot: 1, color: st.c.core, spin: 2 });
  }
  wake(0.14, -1);
});
defineAct('blade2', 0.75, () => {
  raise(0.04);
  // A whole turn: the whirl both ways at once, bigger, and the ground shaken.
  whirl(0.22, 1, 1.3);
  if (on(0.22)) {
    card({ tile: 'twirl', x: st.p.x, y: hy(1.2), z: st.p.z, size: 8, grow: 1.15, life: 0.4, face: 'ground', spin: 9, rot: 2, hot: 0.7 });
    card({ tile: 'shock', x: st.p.x, y: ground(st.p.x, st.p.z) + 0.2, z: st.p.z, size: 3, grow: 2.6, life: 0.35, face: 'ground', hot: 0.9 });
    shake(0.25);
    punch(0.3);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// The Demon Sword with souls in it (see hurlSlice in sim.ts): the slice leaving the blade, and what it does to each it
// goes through.

defineAct('soulslice', 0.4, () => {
  if (!on(0)) return;
  const c = st.c;
  const big = c.rad ?? 1;
  card({ tile: 'slice', x: c.ax, y: c.ay, z: c.az, size: 5 * big, grow: 1.5, life: 0.2, hot: 1, body: 0.6, color: c.color, rot: rnd(c.key) * TAU });
  card({ tile: 'flare', x: c.ax, y: c.ay, z: c.az, size: 4 * big, grow: 1.4, life: 0.16, hot: 1, color: c.core });
  card({ tile: 'shock', x: c.ax, y: ground(c.ax, c.az) + 0.2, z: c.az, size: 2.5 * big, grow: 2.4, life: 0.3, face: 'ground', hot: 0.9 });
  sparks(c.ax, c.ay, c.az, 16, 10, { life: 0.4, size: 0.26, color: c.core, fadeTo: c.color, drag: 2.5 });
  light(c.ax, c.ay, c.az, 7 * big, 14, 0.18);
  shake(0.3 * big);
  punch(0.25 * big);
  sound('swing_heavy', c.ax, c.az, 80, 1);
  sound('cast_dark', c.ax, c.az, 70, 0.6);
});
const sliceHit = () => {
  if (!on(0)) return;
  const c = st.c;
  const red = '#ff2438';
  card({ tile: 'trace', x: c.ax, y: c.ay, z: c.az, size: 1.6, stretch: 5, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff', rot: rnd(c.key) * TAU });
  card({ book: 'hit', x: c.ax, y: c.ay, z: c.az, size: 3.6, life: 0.32, hot: 0.9, color: red, rot: rnd(c.key, 1) * TAU });
  sparks(c.ax, c.ay, c.az, 14, 9, { life: 0.55, size: 0.28, color: '#ffd6da', fadeTo: red, gravity: 9, drag: 1.6 });
  light(c.ax, c.ay, c.az, 5, 9, 0.16, red);
  shake(0.12);
  sound('hit_heavy', c.ax, c.az, 60, 0.7);
};
for (const k of ['a', 'b', 'c']) defineAct(`soulslice.${k}.hit`, 0.4, sliceHit);
