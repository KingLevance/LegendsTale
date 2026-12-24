/* Grudgestar: what it does as it goes round you, and how it looks. (Its rules and numbers are in grudge.ts; sim.ts moves it
   and feeds it.) */
import { bolt, card, clamp01, defineAct, flash, light, on, prop, propTo, punch, rnd, seg, shake, sm, sound, sparks, st, streak, easeOut } from './cutaway';
import { GRUDGE_BREAKS, GRUDGE_PULLS, grudgeArcs, grudgePull } from './grudge';
import { BOLT, casting, felt, floor, jolt, ringOut, smoke, STORM, strike, wham } from './spells';

const TAU = Math.PI * 2;
/** It isn't over till it's let go or runs dry. */
const EVER = 3600;

/** A point on its skin. */
function skin(x: number, y: number, z: number, r: number, i: number, salt: number): [number, number, number] {
  const a = rnd(i, salt) * TAU;
  const u = rnd(i, salt + 1) * 2 - 1;
  const s = Math.sqrt(1 - u * u);
  return [x + Math.sin(a) * s * r, y + u * r, z + Math.cos(a) * s * r];
}

defineAct('grudgestar', EVER, () => {
  const { c, p } = st;
  const g = p.grudge;
  // (Gone: let go, run dry, or you're not here to hold it. Each has its own way of showing it.)
  if (!g || g.born !== c.mem[0]) {
    if (!g || c.mem[0] !== undefined) {
      c.t = c.dur;
      return;
    }
    c.mem[0] = g.born;
    casting(1.2, 'swirl');
    sound('cast_lightning', p.x, p.z, 60, 0.9);
    sound('gather', p.x, p.z, 60, 0.8);
  }
  const { x, y, z, r } = g;
  const kit = st.kit;
  const n = Math.floor(st.t * 30);
  // (Before the lens it thins, or a big one would shut out the fight each time round.)
  const near = clamp01((Math.cos(g.a - g.cam) - 0.35) * 2) * clamp01((r - 0.5) * 1.6);
  const a = 1 - 0.78 * near;
  const thin = 1 - 0.55 * near;
  const throb = 1 + 0.06 * Math.sin(st.t * 9) + 0.04 * rnd(n);

  prop(0, 'grudge', x, y, z, r * throb, a, STORM).k = clamp01(r / 2);
  light(x, y, z, (1.6 + 1.2 * r) * (0.7 + 0.5 * rnd(n, 3)), 6 + 4 * r, 0.09, STORM);
  // It crackles and pops: arcs crawl over its skin, and now and then one leaps off it.
  const lively = 0.5 + 0.35 * r;
  for (let i = 0; i < 2; i++) {
    if (rnd(n, 11 + i) > lively) continue;
    const [ax, ay, az] = skin(x, y, z, r * 1.02, n, 20 + i * 5);
    const [bx, by, bz] = skin(x, y, z, r * 1.08, n, 40 + i * 5);
    bolt(ax, ay, az, bx, by, bz, 0.035 + 0.03 * r, 0.09, i ? BOLT : '#ffffff');
  }
  if (rnd(n, 60) < 0.16) {
    const [ax, ay, az] = skin(x, y, z, r, n, 61);
    card({ tile: 'crackle', x: ax, y: ay, z: az, size: 0.5 + 0.8 * r, grow: 1.7, life: 0.16, rot: rnd(n, 63) * TAU, hot: 1, alpha: a, color: STORM });
    sparks(ax, ay, az, 5, 3 + 2 * r, { life: 0.35, size: 0.16, color: '#ffffff', fadeTo: STORM, gravity: 6, drag: 2 });
  }
  if (rnd(n, 70) < 0.05 * r) {
    const e = rnd(n, 71) * TAU;
    const d = r * 1.3 + rnd(n, 72) * 1.6;
    const gx = x + Math.sin(e) * d;
    const gz = z + Math.cos(e) * d;
    bolt(x, y, z, gx, kit.ground(gx, gz) + 0.1, gz, 0.07 + 0.03 * r, 0.14, BOLT);
    sparks(gx, kit.ground(gx, gz) + 0.15, gz, 5, 4, { life: 0.3, size: 0.16, color: '#ffffff', fadeTo: STORM, gravity: 8 });
  }

  // Its lightning finds whoever's near it.
  g.zap -= st.dt;
  if (g.zap <= 0) {
    const arcs = grudgeArcs(r);
    const all = kit.foes(x, z, arcs.reach);
    g.zap = all.length ? arcs.every : 0.12;
    all.slice(0, arcs.n).forEach((u, i) => {
      const uy = u.y + u.def.scale * 1.1;
      bolt(x, y, z, u.x, uy, u.z, (0.06 + 0.03 * r) * thin, 0.16, '#ffffff');
      bolt(x, y, z, u.x, uy, u.z, (0.11 + 0.05 * r) * thin, 0.12, BOLT);
      jolt(u.x, uy, u.z, (0.4 + 0.12 * r) * thin, n + i);
      kit.hurt(u, g.pow * arcs.worth, false);
      kit.stun(u, 0.3);
    });
    if (all.length) sound(r > 1.2 ? 'cast_lightning' : 'hit_spell', x, z, 45, 0.3 + 0.12 * r);
  }

  // Big enough, it draws them to it, and what's lying about goes round it.
  const pull = grudgePull(r);
  if (pull > 0) {
    const reach = grudgeArcs(r).reach + 3;
    for (const u of kit.foes(x, z, reach)) kit.pull(u, x, z, pull * st.dt);
    const k = sm(clamp01((r - GRUDGE_PULLS) * 2.5));
    for (let i = 0; i < 6; i++) {
      const w = st.t * (1.9 - i * 0.12) + (i / 6) * TAU;
      const d = r * (1.35 + 0.35 * rnd(i, 80));
      const rx = x + Math.sin(w) * d;
      const rz = z + Math.cos(w) * d;
      const ry = y + Math.sin(w + i * 1.7) * r * 0.45;
      const o = propTo(10 + i, 'crag', rx, ry, rz, rx + Math.sin(w * 2), 0, rz + Math.cos(w * 2), (0.1 + 0.13 * rnd(i, 81)) * r * k, k * a, '#6d5a78');
      o.h = (0.2 + 0.2 * rnd(i, 82)) * r * k;
    }
    if (n % 6 === 0 && n !== Math.floor((st.t - st.dt) * 30)) {
      const e = rnd(n, 90) * TAU;
      const d = r + 2 + rnd(n, 91) * 3;
      const fx = x + Math.sin(e) * d;
      const fz = z + Math.cos(e) * d;
      streak(fx, kit.ground(fx, fz) + 0.3, fz, x + Math.sin(e) * r, y, z + Math.cos(e) * r, 0.07, 0.22, STORM);
    }
  }
  // Bigger still, nothing stands where it's been.
  if (r > GRUDGE_BREAKS) {
    kit.crush(x, z, r * 0.95);
    g.bite -= st.dt;
    if (g.bite <= 0) {
      g.bite = 1.3;
      const gy = kit.ground(x, z);
      if (g.bites++ < 8) kit.dig(x, z, 0.9 + r * 0.75);
      smoke(x, gy + 0.4, z, 1.6 + r, 3, 1, n, '#7a6a72');
      sparks(x, gy + 0.3, z, 14, 6 + r, { life: 0.8, size: 0.3, color: '#8a7488', fadeTo: '#2a2230', gravity: 15, drag: 0.6, glow: false });
      floor('crackle', x, z, r * 2.6, 0.5, { grow: 1.2, color: STORM });
      shake(0.3 * felt(x, z));
      sound('rumble', x, z, 60, 0.6);
    }
  }
});

/** A blow goes into it: from where it'd have landed, round you, to the star. (`rad`: how much of your health it was.) */
defineAct('grudgestar.feed', 0.4, () => {
  if (!on(0)) return;
  const { c, p } = st;
  const g = p.grudge;
  if (!g) return;
  const k = Math.min(1, 0.35 + c.rad! * 5);
  bolt(c.ax, c.ay, c.az, g.x, g.y, g.z, 0.08 + 0.12 * k, 0.2, '#ff9ad0');
  for (let i = 0; i < 3; i++) streak(c.ax + (rnd(i) - 0.5) * 0.7, c.ay + (rnd(i, 1) - 0.5) * 0.9, c.az + (rnd(i, 2) - 0.5) * 0.7, g.x, g.y, g.z, 0.06 + 0.05 * k, 0.24, i ? '#ff6fb8' : '#ffffff');
  card({ tile: 'ripples', x: g.x, y: g.y, z: g.z, size: g.r * 2.4, grow: 1.6, life: 0.28, hot: 0.8, alpha: 0.7, color: '#ff9ad0' });
  sound('hit_spell', c.ax, c.az, 45, 0.3 + 0.4 * k);
});

/** It goes off, at the size it had got to. (`count`: how big, in hundredths; `rad`: how far it reaches.) */
defineAct('grudgestar.burst', 1.8, () => {
  const { c, kit } = st;
  const x = c.ax;
  const y = c.ay;
  const z = c.az;
  const r = c.count! / 100;
  const R = c.rad!;
  const big = clamp01((r - 0.4) / 1.3);
  const GO = 0.22;
  // It falls in on itself...
  if (st.t < GO) {
    const k = seg(0, GO);
    prop(0, 'grudge', x, y, z, r * (1 - 0.75 * k), 1, k > 0.6 ? BOLT : STORM).k = 1;
    light(x, y, z, 4 * k, 14, 0.1, STORM);
  }
  if (on(0)) {
    sound('charge', x, z, 70, 0.7);
    for (let i = 0; i < 12; i++) {
      const [ax, ay, az] = skin(x, y, z, r * 2.6 + 1, i, c.key);
      streak(ax, ay, az, x, y, z, 0.1, GO, i % 3 ? STORM : BOLT);
    }
  }
  // ...and lets go of all of it.
  if (on(GO)) {
    const gy = kit.ground(x, z);
    const hit = kit.blast(x, gy + 0.8, z, R, c.pow!, 0.7 + 0.7 * big);
    if (r > 0.8) kit.dig(x, z, Math.min(6.5, 1.4 + r * 2.4));
    hit.slice(0, 12).forEach((u, i) => {
      bolt(x, y, z, u.x, u.y + u.def.scale, u.z, 0.07 + 0.05 * big, 0.28, i % 2 ? BOLT : '#ffffff');
      kit.stun(u, 0.6 + 0.8 * big);
    });
    wham(0.5 + 0.6 * big);
    if (big > 0.6) flash(0.12 * big);
    punch(0.5 + 0.5 * big);
    card({ tile: 'flare', x, y, z, size: R * 0.55, grow: 1.4, life: 0.14, hot: 0.4, alpha: 0.7, color: STORM });
    card({ tile: 'burst', x, y, z, size: R * 0.45, grow: 1.7, life: 0.24, hot: 0.4, alpha: 0.7, color: STORM });
    ringOut(x, z, r, R * 2, 0.5, { color: STORM });
    ringOut(x, z, r * 0.6, R * 1.5, 0.65, { color: BOLT, hot: 0.8 });
    floor('crackle', x, z, R * 1.1, 1.5, { grow: 1.15, alpha: 0.55, color: STORM });
    sparks(x, y, z, Math.round(30 + 50 * big), 10 + 8 * big, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: STORM, gravity: 9, drag: 1.4 });
    smoke(x, gy + 0.6, z, R * 0.5, Math.round(4 + 5 * big), 1.4, c.key, '#4a3f58');
    for (let i = 0; i < 6 + 6 * big; i++) {
      const e = ((i + rnd(i, c.key)) / (6 + 6 * big)) * TAU;
      const d = R * (0.5 + 0.45 * rnd(i, c.key + 1));
      const ex = x + Math.sin(e) * d;
      const ez = z + Math.cos(e) * d;
      bolt(x, y, z, ex, kit.ground(ex, ez) + 0.2, ez, 0.06 + 0.05 * big, 0.3 + 0.2 * rnd(i, 7), i % 3 ? BOLT : '#ffffff');
    }
    sound('explosion', x, z, 90, 0.6 + 0.4 * big);
    sound('thunder', x, z, 90, 0.5 + 0.5 * big);
  }
  if (st.t > GO) {
    const k = seg(GO, GO + 0.55);
    if (k < 1) prop(2, 'dome', x, y - r * 0.4, z, r + (R - r) * easeOut(k), 0.3 * (1 - k), STORM);
    light(x, y + 1, z, 2.6 * (1 - k) * (0.5 + 0.5 * big), R * 2, 0.1, STORM);
  }
  // A great one leaves the air full of it for a moment.
  if (big > 0.5) for (const [i, at] of [0.45, 0.62, 0.8, 1.05].entries())
    if (on(at)) {
      const e = rnd(i, c.key + 9) * TAU;
      const d = R * (0.3 + 0.5 * rnd(i, c.key + 10));
      const ex = x + Math.sin(e) * d;
      const ez = z + Math.cos(e) * d;
      strike(ex, kit.ground(ex, ez) + 0.1, ez, 16, 0.18, 0.2, i + c.key);
      sound('cast_lightning', ex, ez, 60, 0.5);
    }
});
