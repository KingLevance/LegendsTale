/* What Holdfast does (see holdfast.ts for how it looks, arms.ts and arms2.ts for how a blow's script reads).

   It never lets go of anything. Whoever one of its blows fells leaves their sword and their helmet stuck to the ball, and
   for the rest of the fight it's that much bigger: it hits harder, and it reaches further. (The sim does the counting: see
   `take` there.) And wherever it's thrown, whoever was in its way comes back with it.

   Each script says where the ball is (`ballAt`), so what's swung is the ball in your hand and nothing's drawn twice. */
import { ax, az, chest, hy, impact, pw, struck, swish } from './arms';
import { card, defineAct, during, easeIn, easeOut, flash, ground, lerp, light, lines, on, prop, punch, rnd, scorch, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import { floor, ringOut } from './spells';

const TAU = Math.PI * 2;
export const EMBER = '#ff9a3c';
const PALE = '#fff0c8';
const DUST = '#a89272';

/** The ball with nothing on it (its radius), how much that is again once it's got all it can hold, and how far it hangs. */
export const BALL = 0.21;
export const BALL_GROWS = 0.3;
export const CHAIN_HANGS = 0.92;
/** How many it can hold; and what that's worth, all told, to its blows and to how far they reach (metres). */
export const IRON_MOST = 30;
export const IRON_WORTH = 0.36;
export const IRON_REACH = 1.5;
/** Which blows take. */
export const TAKES = /^(arm|heavy|air|dash)\.flail/;
/** What a blow of it is worth, with so much on it. */
export const weighed = (iron: number) => 1 + (IRON_WORTH * Math.min(IRON_MOST, iron)) / IRON_MOST;

const has = () => Math.min(1, st.p.iron / IRON_MOST);
const longer = () => IRON_REACH * has();
/** The ball's here, just now. */
export function ballAt(x: number, y: number, z: number, gone = false) {
  const p = st.p;
  p.ball = { x: x - p.x, y: y - p.y, z: z - p.z, gone };
}
/** Round you: `a` from the way you face, `r` out, `y` up. */
const round = (a: number, r: number, y: number) => ballAt(st.p.x + Math.sin(st.p.yaw + a) * r, hy(y), st.p.z + Math.cos(st.p.yaw + a) * r);

/** The ground, where it's come down: `wide` across, and `k` as hard as it gets. */
function thump(x: number, z: number, wide: number, k: number) {
  const y = ground(x, z);
  floor('debris', x, z, wide * 0.7, 0.9, { grow: 1.8, color: '#6a5a48', alpha: 0.85 });
  floor('puffRing', x, z, wide * 0.5, 0.6, { grow: 3, color: DUST, alpha: 0.55 });
  ringOut(x, z, 1, wide * 2.4, 0.4, { color: PALE, alpha: 0.7 });
  sparks(x, y + 0.3, z, Math.round(12 + 16 * k), 8 + 5 * k, { life: 0.6, size: 0.24, color: '#ffffff', fadeTo: EMBER, gravity: 15, drag: 1 }, true);
  sparks(x, y + 0.3, z, Math.round(8 + 8 * k), 5, { life: 0.9, size: 0.9, grow: 1.8, color: DUST, alpha: 0.45, gravity: 2, drag: 2, glow: false }, true);
  light(x, y + 1, z, 3 + 4 * k, 9 + 6 * k, 0.25, EMBER);
  sound('slam', x, z, 60, 0.7 + 0.3 * k);
  sound('clang_big', x, z, 60, 0.35 + 0.35 * k);
  shake(0.3 + 0.5 * k);
  punch(0.25 + 0.5 * k);
}
/** A ribbon after it, from where it was to where it is. (Say so every step it's swung; the script's scratch keeps the place.) */
function trail() {
  const { mem } = st.c;
  const b = st.p.ball;
  if (!b) return;
  const [x, y, z] = [st.p.x + b.x, st.p.y + b.y, st.p.z + b.z];
  if (mem[10] !== undefined) {
    const w = 0.16 + 0.22 * has();
    streak(mem[10], mem[11], mem[12], x, y, z, w, 0.17, EMBER);
    streak(mem[10], mem[11], mem[12], x, y, z, w * 0.35, 0.1, PALE);
  }
  [mem[10], mem[11], mem[12]] = [x, y, z];
}

/** Once round the front of you, from one side to the other. */
function sweep(way: number) {
  const R = 3.9 + longer();
  if (on(0)) swish(true);
  if (during(0.04, 0.5)) {
    const k = seg(0.1, 0.36);
    const a = way * lerp(-2.3, 2, k * k * (3 - 2 * k));
    const r = lerp(1.2, R, Math.sin(Math.PI * Math.min(1, seg(0.06, 0.24) * 0.5 + seg(0.24, 0.5) * 0.45)));
    round(a, r, 1.1);
    if (k > 0.05 && k < 1) trail();
  }
  if (on(0.23)) struck(R + 0.6, 1.35, 1.2, { push: 1.2, size: 1.4 + 0.5 * has() });
}
defineAct('arm.flail0', 0.52, () => sweep(1));
defineAct('arm.flail1', 0.52, () => sweep(-1));
// Up over, and down before you.
defineAct('arm.flail2', 1.05, () => {
  const c = st.c;
  if (on(0)) swish(true);
  const d = 3.6 + longer();
  if (st.t < 0.36) {
    const a = lerp(-0.9, Math.PI, easeIn(seg(0.04, 0.36)));
    const r = lerp(1.4, d, seg(0.04, 0.36));
    ballAt(ax(-Math.cos(a) * r), hy(1.2) + Math.sin(a) * (r + 0.4) - 1 * seg(0.28, 0.36), az(-Math.cos(a) * r));
    if (st.t > 0.1) trail();
  }
  if (on(0.36)) {
    [c.mem[0], c.mem[1]] = [ax(d), az(d)];
    for (const u of st.kit.foes(c.mem[0], c.mem[1], 2.9 + 0.8 * has())) {
      st.kit.hurt(u, pw() * 2.2, false);
      impact(u.x, chest(u), u.z, 1.8);
      st.kit.shove(u, st.p.x, st.p.z, 1);
    }
    st.kit.landed?.();
    st.kit.stop(0.06);
    thump(c.mem[0], c.mem[1], 4 + 1.5 * has(), 0.35 + 0.3 * has());
  }
  if (st.t >= 0.36 && st.t < 0.86) {
    const k = sm(seg(0.56, 0.86));
    ballAt(lerp(c.mem[0], ax(1.3, 0.4), k), lerp(ground(c.mem[0], c.mem[1]) + 0.2, hy(0.5), k) + Math.sin(k * Math.PI) * 0.7, lerp(c.mem[1], az(1.3, 0.4), k));
  }
});

/** Whom each throw of it has gone through, by its key (the last few are kept). */
const caught = new Map<number, Set<number>>();
/** Thrown, as far as the chain goes; and hauled back in, with everybody who was in the way of it. */
defineAct('heavy.flail', 1.15, () => {
  const c = st.c;
  const k = c.rad ?? 1;
  const L = 8 + 4.5 * k + longer();
  const at = (d: number): [number, number] => [c.px + Math.sin(c.yaw) * d, c.pz + Math.cos(c.yaw) * d];
  if (on(0)) {
    swish(true);
    if (caught.size > 6) caught.delete(caught.keys().next().value!);
    caught.set(c.key, new Set());
  }
  const mine = caught.get(c.key) ?? new Set<number>();
  if (st.t < 0.22) {
    const u = seg(0.02, 0.2);
    const d = lerp(1, L, u);
    const [x, z] = at(d);
    ballAt(x, lerp(c.py + 2.2, ground(x, z) + 0.3, u) + Math.sin(u * Math.PI) * 0.9, z);
    trail();
    for (const o of st.kit.foes(x, z, 2)) {
      if (mine.has(o.uid)) continue;
      mine.add(o.uid);
      st.kit.hurt(o, pw() * (1.4 + 1.6 * k), false); // (gone clean through: the longer it was wound up, the harder)
      impact(o.x, chest(o), o.z, 1.6);
    }
  }
  if (on(0.2)) {
    const [x, z] = at(L);
    for (const u of st.kit.foes(x, z, 3.6 + 1.4 * k + 0.6 * has())) {
      mine.add(u.uid);
      st.kit.hurt(u, pw() * 3.4, false);
      st.kit.stun(u, 0.6);
      impact(u.x, chest(u), u.z, 2);
    }
    st.kit.landed?.();
    st.kit.stop(0.05 + 0.05 * k);
    thump(x, z, 5.5 + 2 * k, 0.5 + 0.5 * k);
    scorch(x, z, 1.2 + 0.5 * k);
    lines(0.3 * k);
    if (k > 0.98) flash(0.1);
  }
  // (And it's hanging on to them.)
  if (st.t >= 0.2 && st.t < 0.98) {
    const u = easeIn(seg(0.44, 0.84));
    const [x, z] = at(lerp(L, 1.6, u));
    ballAt(x, lerp(ground(x, z) + 0.25, hy(0.7), sm(seg(0.76, 0.96))), z);
    if (u > 0.02 && u < 1) sparks(x, ground(x, z) + 0.2, z, 3, 4, { life: 0.5, size: 0.8, grow: 1.8, color: DUST, alpha: 0.4, gravity: 1, drag: 2, glow: false });
  }
  if (on(0.44)) {
    sound('chain', c.px, c.pz, 50, 0.9);
    swish();
  }
  // (Home it comes, and whoever it went through gets it in the back.)
  if (on(0.8)) {
    for (const u of st.kit.foes(c.px, c.pz, 6)) {
      if (!mine.has(u.uid)) continue;
      st.kit.hurt(u, pw() * 1.4 * k, false);
      impact(u.x, chest(u), u.z, 1.4);
    }
  }
  for (const t0 of [0.48, 0.56, 0.64, 0.72, 0.8]) {
    if (!on(t0)) continue;
    for (const u of st.kit.foes(c.px, c.pz, L + 6)) if (mine.has(u.uid)) st.kit.pull(u, at(2.4)[0], at(2.4)[1], L / 5);
  }
});
/** Wound up, it goes round and round over your head (`t`: for how long it's been). */
export function wind(p: { x: number; y: number; z: number; yaw: number; ball?: unknown }, t: number) {
  const a = 6 * t + 5 * Math.min(1.2, t) ** 2;
  const k = Math.min(1, t / 0.3);
  const r = 1.5 * k + 0.4;
  p.ball = { x: Math.sin(p.yaw - a) * r, y: 1.2 + 1.9 * k, z: Math.cos(p.yaw - a) * r };
}
// Out of the air, and the ground with it.
defineAct('air.flail', 0.9, () => {
  const c = st.c;
  if (on(0)) {
    const [x, z] = [ax(1.8), az(1.8)];
    [c.mem[0], c.mem[1]] = [x, z];
    for (const u of st.kit.foes(x, z, 5.8 + longer())) {
      st.kit.hurt(u, pw() * 3.8, false);
      impact(u.x, chest(u), u.z, 1.8);
      if (u.def.kind !== 'boss') st.kit.launch(u, 5, 0, 0, 0);
    }
    st.kit.landed?.();
    st.kit.stop(0.08);
    thump(x, z, 7 + 2 * has(), 1);
    scorch(x, z, 2.4);
    lines(0.4);
  }
  const k = sm(seg(0.4, 0.8));
  if (st.t < 0.8) ballAt(lerp(c.mem[0], ax(1.2, 0.5), k), lerp(ground(c.mem[0], c.mem[1]) + 0.1, hy(0.5), k), lerp(c.mem[1], az(1.2, 0.5), k));
});
// All the way round you as you slide, and everyone it meets a step nearer.
defineAct('dash.flail', 0.6, () => {
  const R = 4.6 + longer();
  if (on(0)) swish(true);
  if (st.t < 0.42) {
    const k = easeOut(seg(0, 0.36));
    const a = -2.6 + TAU * 1.05 * k;
    const r = lerp(1.4, R, Math.sin(Math.PI * Math.min(0.62, k)));
    round(a, r, 0.9);
    if (k < 0.97) trail();
  }
  if (on(0.13)) {
    struck(R + 0.5, Math.PI, 2.7, { pull: 2, stun: 0.4, size: 1.7 });
    st.kit.stop(0.05);
    floor('puffRing', st.p.x, st.p.z, 3, 0.5, { grow: 2.6, color: DUST, alpha: 0.4 });
    shake(0.4);
    punch(0.35);
  }
});

/** What somebody it's just felled has left behind, on its way to the ball: their sword, and their helmet. */
defineAct('flail.take', 0.62, () => {
  const c = st.c;
  const p = st.p;
  const s = c.rad ?? 1;
  const u = easeIn(seg(0.14, 0.58));
  const to = p.ball ?? { x: Math.sin(p.yaw) * 0.8, y: 0.5, z: Math.cos(p.yaw) * 0.8 };
  const up = Math.sin(Math.min(1, seg(0, 0.58)) * Math.PI) * 1.6;
  if (st.t < 0.58) for (let i = 0; i < 2; i++) {
    const q = prop(i, 'irontake', lerp(c.ax, p.x + to.x, u), lerp(c.ay + (i ? 2 : 1.1) * s, p.y + to.y, u) + up * (i ? 1.2 : 0.8), lerp(c.az, p.z + to.z, u), (i ? 0.52 : 1.15) * s);
    [q.m, q.k] = [i, st.t * (9 + 5 * rnd(c.key, i)) + i * 2];
  }
  if (on(0.57)) {
    const [x, y, z] = [p.x + to.x, p.y + to.y, p.z + to.z];
    sound('block', x, z, 40, 0.6);
    sparks(x, y, z, 7, 5, { life: 0.3, size: 0.18, color: '#ffffff', fadeTo: EMBER, drag: 4 });
    card({ tile: 'spikes', x, y, z, size: 1.1, grow: 1.8, life: 0.14, hot: 0.8, color: PALE, rot: rnd(c.key) * TAU });
  }
});
