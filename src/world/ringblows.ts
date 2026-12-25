/* What the Commonwood does (see commonwood.ts for how it looks, rootties.ts for the roots, arms.ts and arms2.ts for how a
   blow's script reads).

   It's thrown. It goes from one of them to the next and comes back to your hand, and everybody it touches is tied to whoever it
   touched before, by a root out of the ground between them. While that holds, what hurts one hurts the others too, and
   wherever one's dragged the rest must follow.

   There's one ring. A throw keeps its own time: out, round and back by the moment the next is due, however far off they
   were, so it's always in the hand to be thrown (`flight`). Each script says where it is (`fly`); the ring in the hand is what's
   drawn there. And a newer throw takes it from an older one, wherever it had got to. */
import { chest, hy, impact, pw, swish } from './arms';
import { defineAct, during, easeIn, easeOut, flash, ground, lerp, light, lines, on, propTo, punch, rnd, scorch, seg, shake, sm, sound, sparks, st } from './cutaway';
import type { Unit } from './sim';
import { floor, ringOut } from './spells';

const TAU = Math.PI * 2;
export const SAP = '#9dea4e';
/** The same, down in the bark of a root. */
export const DEEP = '#4f8a22';
const DUST = '#a08a66';
const LEAF = '#7cc24e';

/** Its size, from its middle to the middle of the wood. */
export const RING_R = 0.5;
/** Where a script has the ring: its middle, from its bearer's feet, the world's way round; which way it's facing, how far
    round it's gone, how many times its own size it is, and how far it's out of the hand (0: in it; 1: gone). */
export interface Disc {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  spin: number;
  size: number;
  near: number;
  /** Going slowly enough to be seen for what it is. */
  still?: boolean;
}

/** How far it'll look for the next of them, and how many of them each kind of throw goes through. */
export const HOP = 8.5;
export const THROUGH = [3, 3, 6];
/** How long a throw of the ring takes, all told, at its ordinary pace; when it's let go, and when it's caught. (The body's
    side of it is in cuts.ts, to the same times.) */
export const THROWS = [
  { time: 0.66, off: 0.13, home: 0.56 },
  { time: 0.66, off: 0.13, home: 0.56 },
  { time: 1.16, off: 0.32, home: 0.92 },
] as const;
/** How fast this throw's to be gone through: quicker, for somebody whose blows come quicker. */
export const paceOf = (cooldown: number, nominal: number) => Math.min(1.25, Math.max(0.45, cooldown / nominal));

// ---------------------------------------------------------------------------------------------------------------------
// The ring in the air.

/** What a throw keeps in mind: whom it goes to, and where it was as it left each. */
interface Throw {
  to: Unit[];
  from: { x: number; y: number; z: number };
  at: number;
  /** Whom it's been through already. */
  been: Set<number>;
}
const throws = new Map<number, Throw>();
function begin(): Throw {
  if (throws.size > 6) throws.delete(throws.keys().next().value!);
  const t: Throw = { to: [], from: { x: st.p.x, y: st.p.y + 1.2, z: st.p.z }, at: 0, been: new Set() };
  throws.set(st.c.key, t);
  st.p.thrown = st.c.key;
  st.p.pace = 1;
  return t;
}
/** Is it still this blow's to say where the ring is? */
const mine = () => st.p.thrown === st.c.key;

/** The ring's here. `n`: which way its face is; `near`: how far out of the hand. */
export function fly(x: number, y: number, z: number, nx: number, ny: number, nz: number, spin: number, near = 1, size = 1, still = false) {
  const p = st.p;
  p.disc = { x: x - p.x, y: y - p.y, z: z - p.z, nx, ny, nz, spin, size, near, still };
}
/** Leaves, knocked loose. */
function leaves(x: number, y: number, z: number, n: number, speed: number) {
  sparks(x, y, z, n, speed, { life: 0.9, size: 0.26, color: LEAF, fadeTo: '#c9b64a', gravity: 5, drag: 2.2, glow: false });
}
/** Bitten by it, on its way through. */
function bite(u: Unit, mult: number, size: number) {
  st.kit.hurt(u, pw() * mult, false);
  impact(u.x, chest(u), u.z, size, SAP);
  leaves(u.x, chest(u), u.z, 5, 5);
  sound(size > 1.3 ? 'hit_heavy' : 'hit', u.x, u.z, 45, 0.75);
  shake(0.12 * size);
  st.kit.landed?.();
}
/** Back in the hand, and the weight of it felt. */
function caught(k: number) {
  const [x, y, z] = [st.p.x + Math.sin(st.p.yaw) * 0.7, hy(1.25), st.p.z + Math.cos(st.p.yaw) * 0.7];
  sound('ringcatch', x, z, 30, 0.55 + 0.3 * k);
  leaves(x, y, z, 3 + Math.round(4 * k), 3);
  shake(0.1 + 0.25 * k);
}

const hand = { x: 0, y: 0, z: 0 };
/** About where the hand is that'll catch it: ahead, `s` to the right. (It's drawn into the hand itself at the last.) */
const home = (s: number, y = 1.25, d = 1.2) => {
  const { p } = st;
  hand.x = p.x + Math.sin(p.yaw) * d + Math.cos(p.yaw) * s;
  hand.y = p.y + y;
  hand.z = p.z + Math.cos(p.yaw) * d - Math.sin(p.yaw) * s;
  return hand;
};
const alive = (u: Unit) => u.state !== 'dead';
/** Everybody a throw will go to, each the nearest to the last. */
function choose(n: number): Unit[] {
  const { c, p, kit } = st;
  const out: Unit[] = [];
  let at: { x: number; z: number } = p;
  // (Nobody in particular? Then whoever's nearest, of those ahead.)
  const ahead = (u: Unit) => (u.x - p.x) * Math.sin(c.yaw) + (u.z - p.z) * Math.cos(c.yaw) > 0.8 * Math.hypot(u.x - p.x, u.z - p.z);
  let next: Unit | undefined = c.victims.find((v) => alive(v.u))?.u ?? kit.foes(p.x, p.z, 12).find(ahead);
  while (out.length < n) {
    if (out.length) next = kit.foes(at.x, at.z, HOP).find((u) => !out.includes(u));
    if (!next) break;
    out.push(next);
    at = next;
  }
  return out;
}

/** One throw of the chain. `side`: which hand's side it goes out by (1: its right); `q`: its pace. */
function thrown(step: 0 | 1 | 2, side: number, mult: number) {
  const { c, kit } = st;
  const plan = THROWS[step];
  if (on(0)) {
    c.mem[0] = paceOf(st.p.staffCd, plan.time);
    begin().to = choose(THROUGH[step]);
    st.p.pace = c.mem[0];
    swish(step === 2);
  }
  const q = c.mem[0];
  const f = throws.get(c.key);
  if (!f || !mine()) return;
  const [t0, t1] = [plan.off * q, plan.home * q];
  const big = step === 2 ? 1 : 0;
  if (st.t < t0) return void (c.mem[1] = 0); // (still in the hand)
  if (on(t0)) {
    f.from = { ...home(0.7 * side) };
    sound('ringthrow', st.p.x, st.p.z, 45, 0.7 + 0.3 * big);
    if (big) {
      floor('puffRing', st.p.x, st.p.z, 2, 0.5, { grow: 2.4, color: DUST, alpha: 0.4 });
      punch(0.2);
    }
  }
  if (st.t >= t1) {
    if (on(t1)) caught(big);
    return;
  }
  // Where each leg of it ends: at each of them in turn, or (nobody about) at the far end of the throw; and then home.
  const legs = Math.max(1, f.to.length) + 1;
  const k = (st.t - t0) / (t1 - t0);
  // (The first and the last are the long ones.)
  const span = f.to.length > 1 ? 1.5 : 1.15;
  const all = span * 2 + (legs - 2);
  const upTo = (j: number) => (j <= 0 ? 0 : j >= legs ? 1 : (span + (j - 1)) / all);
  const near = Math.min(1, Math.min(st.t - t0, t1 - st.t) / (0.05 * q));
  while (f.at < legs - 1 && k >= upTo(f.at + 1)) {
    // Here it meets one of them.
    const u = f.to[f.at];
    if (u) {
      if (alive(u)) {
        bite(u, mult * (f.at ? 0.8 : 1), 1.1 + 0.5 * big);
        const last = f.to[f.at - 1];
        if (last) kit.tie?.(last, u);
        if (big) kit.stun(u, 0.4);
      }
      f.from = { x: u.x, y: chest(u), z: u.z };
    } else {
      f.from = { x: c.px + Math.sin(c.yaw) * 11, y: c.py + 1.3, z: c.pz + Math.cos(c.yaw) * 11 };
    }
    f.at++;
    if (f.at === legs - 1) {
      if (big && f.to.length > 1) {
        // (All of them on the one root, and the ring going home with the end of it.)
        for (const o of f.to) if (alive(o)) kit.pull(o, st.p.x, st.p.z, 2.4);
        sound('rootcreak', f.from.x, f.from.z, 50, 0.8);
      }
      kit.stop(0.02 + 0.03 * big);
    }
  }
  const j = f.at;
  const back = j === legs - 1;
  const u = sm(Math.min(1, (k - upTo(j)) / (upTo(j + 1) - upTo(j)))) * 0.35 + 0.65 * Math.min(1, (k - upTo(j)) / (upTo(j + 1) - upTo(j)));
  const to = back ? home(-0.35 * side) : (f.to[j] ?? null);
  const [tx, ty, tz] = back ? [hand.x, hand.y, hand.z] : f.to[j] ? [f.to[j].x, chest(f.to[j]), f.to[j].z] : [c.px + Math.sin(c.yaw) * 11, c.py + 1.3, c.pz + Math.cos(c.yaw) * 11];
  if (!to && !back && f.to.length) return;
  const [dx, dz] = [tx - f.from.x, tz - f.from.z];
  const far = Math.hypot(dx, dz) || 1;
  // (A thrown ring goes round by a bend: out by the side it left from, home by the other.)
  const bow = Math.sin(Math.PI * u) * Math.min(3.6, far * 0.32) * side * (back ? (f.to.length > 1 ? 1 : -1) : j % 2 ? -1 : 1);
  const x = f.from.x + dx * u + (dz / far) * bow * -1;
  const z = f.from.z + dz * u - (dx / far) * bow * -1;
  let y = lerp(f.from.y, ty, u) + Math.sin(Math.PI * u) * 0.5;
  y = Math.max(y, ground(x, z) + 0.35);
  const lean = 0.45 * side * (back ? -1 : 1);
  fly(x, y, z, (dz / far) * lean, 1, (-dx / far) * lean, TAU * Math.round(6 + 5 * big) * k * -side, near, 1 + (0.5 + 0.6 * big) * (back ? 1 - easeOut(seg(lerp(t0, t1, upTo(j)), t1)) : 1));
  // (On its way, it cuts whoever's in the way too, once.)
  if (back && f.to.length < 2) for (const o of kit.foes(x, z, 1.1)) if (!f.been.has(o.uid)) {
    f.been.add(o.uid);
    bite(o, mult * 0.5, 0.9);
  }
  if (!f.to.length) for (const o of kit.foes(x, z, 1.2)) if (!f.been.has(o.uid)) {
    f.been.add(o.uid);
    bite(o, mult * 0.8, 1);
  }
}
defineAct('arm.ring0', 0.75, () => thrown(0, 1, 1.15));
defineAct('arm.ring1', 0.75, () => thrown(1, -1, 1.15));
defineAct('arm.ring2', 1.2, () => thrown(2, 1, 2));

// ---------------------------------------------------------------------------------------------------------------------
// Roots.

/** Roots up out of the ground round (x, z) and over to the other side, up at `t0` and gone again by `t1`. */
function roots(slot: number, n: number, x: number, z: number, wide: number, tall: number, t0: number, t1: number, salt: number, over = 1) {
  const up = easeOut(seg(t0, t0 + 0.16));
  const a = 1 - seg(t1 - 0.25, t1);
  if (up <= 0 || a <= 0) return;
  for (let i = 0; i < n; i++) {
    const b = (i / n) * TAU + rnd(i, salt) * 0.9;
    const r = wide * (0.8 + 0.4 * rnd(i, salt + 1));
    const [px, pz] = [x + Math.sin(b) * r, z + Math.cos(b) * r];
    const [qx, qz] = [x - Math.sin(b + 0.5) * r * over, z - Math.cos(b + 0.5) * r * over];
    const q = propTo(slot + i, 'root', px, ground(px, pz) - 0.2, pz, qx, ground(qx, qz) - 0.2 + (over > 0.5 ? 0 : tall), qz, 0.2 + 0.1 * rnd(i, salt + 2), a, DEEP);
    [q.h, q.k, q.m] = [up, tall * (0.8 + 0.4 * rnd(i, salt + 3)) * up, i + salt];
  }
}
function broken(x: number, z: number, wide: number, k: number) {
  const y = ground(x, z);
  floor('debris', x, z, wide * 0.7, 0.9, { grow: 1.8, color: '#5b4630', alpha: 0.85 });
  floor('puffRing', x, z, wide * 0.5, 0.6, { grow: 2.8, color: DUST, alpha: 0.5 });
  ringOut(x, z, 1, wide * 2.2, 0.4, { color: SAP, alpha: 0.6 });
  leaves(x, y + 0.4, z, Math.round(8 + 12 * k), 6 + 4 * k);
  sparks(x, y + 0.3, z, Math.round(6 + 8 * k), 6, { life: 0.8, size: 0.8, grow: 1.8, color: DUST, alpha: 0.45, gravity: 3, drag: 2, glow: false }, true);
  light(x, y + 1, z, 2.5 + 3 * k, 8 + 6 * k, 0.25, SAP);
  sound('slam', x, z, 60, 0.55 + 0.4 * k);
  sound('rootcreak', x, z, 60, 0.5 + 0.4 * k);
  shake(0.25 + 0.5 * k);
}
/** Each of these to the next, and the last to the first. */
function tieAll(all: Unit[]) {
  for (let i = 1; i < all.length; i++) st.kit.tie?.(all[i - 1], all[i]);
  if (all.length > 2) st.kit.tie?.(all[all.length - 1], all[0]);
}

/** How long it's gone for, thrown hard, out of the air and out of a dash; and how long before you can strike again. (There's no
    waiting to be had out of it: strike, and it comes to the hand.) */
export const HEAVY = { off: 0.15, there: 0.36, tight: 0.8, home: 1.06, next: 0.86 };
export const AIR = { off: 0.12, home: 0.86, next: 0.7 };
export const DASH = { off: 0.07, home: 0.66, next: 0.56 };

/* Bowled along the ground, as big as a cartwheel. It runs right round the lot of them, and the roots it leaves behind it draw
   tight: they're all in one knot when it bursts. */
defineAct('heavy.ring', 1.7, () => {
  const { c, kit, p } = st;
  const k = c.rad ?? 1;
  const T = HEAVY;
  if (on(0)) {
    begin();
    p.staffCd = T.next;
    swish(true);
    // (Round whoever it's sent at, and those with them.)
    const u = kit.foes(c.ax, c.az, 2)[0];
    const far = Math.max(3.8, Math.min(15, Math.hypot((u?.x ?? c.ax) - p.x, (u?.z ?? c.az) - p.z)));
    [c.mem[0], c.mem[1], c.mem[2]] = [p.x + Math.sin(c.yaw) * far, p.z + Math.cos(c.yaw) * far, far];
  }
  const [mx, mz, far] = c.mem;
  // (Never round you too, however near they are.)
  const R = Math.min(3.6 + 2.6 * k, far - 1.4);
  if (!mine()) return;
  const size = 1 + (1 + 1.5 * k) * Math.min(seg(T.off, T.there), 1 - seg(T.tight, T.home - 0.05));
  const lift = RING_R * 1.15 * size;
  if (on(T.off)) {
    sound('ringthrow', p.x, p.z, 60, 1);
    punch(0.25 * k);
  }
  if (st.t >= T.off && st.t < T.tight) {
    // In at the near side of them, and round.
    const enter = far - R;
    let x: number;
    let z: number;
    let [vx, vz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
    if (st.t < T.there) {
      const u = seg(T.off, T.there);
      x = lerp(p.x + vx, c.px + vx * enter, u);
      z = lerp(p.z + vz, c.pz + vz * enter, u);
    } else {
      const a = c.yaw + Math.PI + TAU * seg(T.there, T.tight);
      x = mx + Math.sin(a) * R;
      z = mz + Math.cos(a) * R;
      [vx, vz] = [Math.cos(a), -Math.sin(a)];
    }
    const y = ground(x, z) + lift;
    fly(x, y, z, vz, 0.12, -vx, -TAU * 5 * (st.t - T.off), Math.min(1, seg(T.off, T.off + 0.05)), size);
    sparks(x, y - lift, z, 2, 5, { life: 0.5, size: 0.6, grow: 1.7, color: DUST, alpha: 0.45, gravity: 2, drag: 2, glow: false });
    for (const o of kit.foes(x, z, 0.8 + 0.5 * size)) if (!throws.get(c.key)?.been.has(o.uid)) {
      throws.get(c.key)?.been.add(o.uid);
      bite(o, 1 + k, 1.3);
    }
  }
  // The roots it leaves, right round after it; and drawn in.
  const shut = easeIn(seg(T.tight - 0.12, T.tight + 0.06));
  const gone = 1 - seg(1.35, 1.65);
  if (st.t > T.there && gone > 0) for (let i = 0; i < 8; i++) {
    const g = seg(T.there + (i / 8) * (T.tight - T.there), T.there + ((i + 1.4) / 8) * (T.tight - T.there));
    if (g <= 0) continue;
    const r = lerp(R, 1.5, shut);
    const at = (j: number, w: number) => [mx + Math.sin(c.yaw + Math.PI + (j / 8) * TAU + shut) * r * w, mz + Math.cos(c.yaw + Math.PI + (j / 8) * TAU + shut) * r * w] as const;
    const [ax, az] = at(i - 0.15, 1);
    const [bx, bz] = at(i + 1.2, i % 2 ? 0.92 : 1.06);
    const q = propTo(i, 'root', ax, ground(ax, az) - 0.05 + 0.5 * shut, az, bx, ground(bx, bz) + 0.25 + 0.5 * shut, bz, 0.26 + 0.1 * k, gone, DEEP);
    [q.h, q.k, q.m] = [g, 0.7 + 0.5 * shut, i];
  }
  if (on(T.tight - 0.12)) sound('rootcreak', mx, mz, 70, 1);
  if (during(T.tight - 0.12, T.tight + 0.03)) for (const u of kit.foes(mx, mz, R + 1.2)) kit.pull(u, mx, mz, R * 0.22);
  if (on(T.tight)) {
    const all = kit.foes(mx, mz, R * 0.75 + 1.6);
    for (const u of all) {
      kit.hurt(u, pw() * (all.length > 1 ? 3.6 : 4.2), false);
      impact(u.x, chest(u), u.z, 1.8, SAP);
      kit.stun(u, 0.5 + 0.5 * k);
    }
    tieAll(all.slice(0, 7));
    if (all.length) kit.landed?.();
    kit.stop(0.04 + 0.05 * k);
    broken(mx, mz, 3.5 + 1.6 * k, k);
    scorch(mx, mz, 1.2);
    lines(0.3 * k);
    punch(0.3 + 0.3 * k);
    if (k > 0.98) flash(0.08);
    [c.mem[4], c.mem[5]] = [mx, mz];
  }
  // Up out of the middle of it, and home.
  if (st.t >= T.tight && st.t < T.home) {
    const u = sm(seg(T.tight, T.home));
    const h = home(0.3, 1.3);
    const x = lerp(mx, h.x, u);
    const z = lerp(mz, h.z, u);
    const y = lerp(ground(mx, mz) + 1, h.y, u) + Math.sin(Math.PI * u) * 2.6;
    fly(x, y, z, Math.sin(c.yaw) * 0.4, 1, Math.cos(c.yaw) * 0.4, TAU * 4 * (u - 1), Math.min(1, (T.home - st.t) / 0.06), size);
  }
  if (on(T.home)) caught(0.6);
});

/* Thrown down out of the air: it skips three times, as a flat stone does off water, and the roots come up wherever it's touched. */
defineAct('air.ring', 1.3, () => {
  const { c, kit, p } = st;
  const T = AIR;
  const SKIPS = 3;
  if (on(0)) {
    begin();
    p.staffCd = Math.max(p.staffCd, T.next);
    swish(true);
    const d = Math.max(2.5, Math.min(12, Math.hypot(c.ax - p.x, c.az - p.z)));
    // (The first on the one it's aimed at, or a little before you; the others on from there.)
    c.mem[2] = d;
  }
  const at = (i: number) => {
    const d = c.mem[2] + i * 3.4;
    return [c.px + Math.sin(c.yaw + (i % 2 ? 0.05 : -0.05) * i) * d, c.pz + Math.cos(c.yaw + (i % 2 ? 0.05 : -0.05) * i) * d] as const;
  };
  const t = (i: number) => T.off + 0.12 + i * 0.13;
  if (on(T.off) && mine()) {
    sound('ringthrow', p.x, p.z, 60, 1);
  }
  for (let i = 0; i < SKIPS; i++) {
    const [x, z] = at(i);
    if (on(t(i))) {
      const all = kit.foes(x, z, 3.1);
      for (const u of all) {
        kit.hurt(u, pw() * (i ? 1.5 : 2.3), false);
        impact(u.x, chest(u), u.z, 1.5, SAP);
        if (u.def.kind !== 'boss') kit.launch(u, 5.5, 0, Math.sin(c.yaw) * 3.4, Math.cos(c.yaw) * 3.4);
      }
      tieAll(all.slice(0, 4));
      if (all.length) kit.landed?.();
      if (!i) kit.stop(0.05);
      broken(x, z, 3 + 0.4 * i, 0.35 + 0.2 * i);
      if (i === SKIPS - 1) scorch(x, z, 1.4);
    }
    roots(i * 3, 3, x, z, 1.1 + 0.2 * i, 1.6 + 0.5 * i, t(i), 1.2, c.key + i * 7);
  }
  if (!mine() || st.t < T.off) return;
  const last = t(SKIPS - 1);
  if (st.t < last) {
    let i = 0;
    while (i < SKIPS - 1 && st.t >= t(i)) i++;
    const first = i === 0;
    const u = first ? seg(T.off, t(0)) : seg(t(i - 1), t(i));
    const [bx, bz] = at(i);
    const [ax, az] = first ? [p.x + Math.sin(c.yaw) * 0.6, p.z + Math.cos(c.yaw) * 0.6] : at(i - 1);
    const y0 = first ? hy(1.5) : ground(ax, az) + 0.3;
    const x = lerp(ax, bx, u);
    const z = lerp(az, bz, u);
    const y = lerp(y0, ground(bx, bz) + 0.3, u) + (first ? 0 : Math.sin(Math.PI * u) * 1.1);
    fly(x, y, z, -Math.sin(c.yaw) * 0.3, 1, -Math.cos(c.yaw) * 0.3, -TAU * 14 * (st.t - T.off), Math.min(1, seg(T.off, T.off + 0.04)), 1.5);
  } else if (st.t < T.home) {
    const u = sm(seg(last, T.home));
    const [ax, az] = at(SKIPS - 1);
    const h = home(0.45, 1.35);
    const x = lerp(ax, h.x, u) + Math.cos(c.yaw) * Math.sin(Math.PI * u) * 2;
    const z = lerp(az, h.z, u) - Math.sin(c.yaw) * Math.sin(Math.PI * u) * 2;
    const y = lerp(ground(ax, az) + 0.4, h.y, u) + Math.sin(Math.PI * u) * 1.8;
    fly(x, y, z, Math.cos(c.yaw) * 0.5, 1, -Math.sin(c.yaw) * 0.5, TAU * 4 * (u - 1), Math.min(1, (T.home - st.t) / 0.06), lerp(1.5, 1, u));
  }
  if (on(T.home)) caught(0.5);
});

/* Scooped up off the ground as you come out of the dash: it takes them up off their feet, turns over at the top, and the roots
   that went up with it haul them all down again. */
defineAct('dash.ring', 1.2, () => {
  const { c, kit, p } = st;
  const T = DASH;
  const [peak, down] = [0.28, 0.46];
  if (on(0)) {
    begin();
    p.staffCd = T.next;
    swish(true);
    const d = Math.max(1.8, Math.min(8, Math.hypot(c.ax - p.x, c.az - p.z)));
    [c.mem[0], c.mem[1]] = [c.px + Math.sin(c.yaw) * d, c.pz + Math.cos(c.yaw) * d];
  }
  const [mx, mz] = c.mem;
  const y0 = ground(mx, mz);
  if (on(T.off + 0.06)) {
    const all = kit.foes(mx, mz, 3);
    for (const u of all) {
      kit.hurt(u, pw() * 1.3, false);
      impact(u.x, chest(u), u.z, 1.4, SAP);
      kit.launch(u, 8.5, 0.05, 0, 0);
      throws.get(c.key)?.been.add(u.uid);
    }
    tieAll(all.slice(0, 5));
    if (all.length) kit.landed?.();
    sound('ringthrow', p.x, p.z, 50, 0.9);
    floor('debris', mx, mz, 2, 0.8, { grow: 1.7, color: '#5b4630', alpha: 0.8 });
    leaves(mx, y0 + 0.5, mz, 8, 7);
    shake(0.25);
  }
  if (st.t > T.off) {
    // (Up with them, each its own way; and all of them let down at once.)
    const up = easeOut(seg(T.off + 0.04, peak)) * (1 - easeIn(seg(peak + 0.06, down)));
    const a = 1 - seg(0.75, 1);
    if (a > 0) for (let i = 0; i < 4; i++) {
      const b = (i / 4) * TAU + 0.6;
      const r = 1.5 + 0.4 * (i % 2);
      const [x, z] = [mx + Math.sin(b) * r, mz + Math.cos(b) * r];
      const q = propTo(i, 'root', x, ground(x, z) - 0.2, z, mx - Math.sin(b) * 0.9, y0 + 0.4 + 4 * up, mz - Math.cos(b) * 0.9, 0.24, a, DEEP);
      [q.h, q.k, q.m] = [Math.min(1, easeOut(seg(T.off + 0.04, peak)) + 0.001), 0.8 + up, i + c.key];
    }
  }
  if (on(down)) {
    for (const u of kit.foes(mx, mz, 5)) {
      if (!throws.get(c.key)?.been.has(u.uid)) continue;
      if (u.def.kind !== 'boss') kit.launch(u, -26, 0, 0, 0);
      kit.hurt(u, pw() * 2.2, false);
      kit.stun(u, 0.7);
      impact(u.x, y0 + 0.9, u.z, 1.7, SAP);
    }
    kit.stop(0.06);
    broken(mx, mz, 3.6, 0.7);
    punch(0.4);
  }
  if (!mine() || st.t < T.off || st.t >= T.home) {
    if (on(T.home) && mine()) caught(0.7);
    return;
  }
  const h = home(0.4, 1.7, 0.6);
  let [x, y, z] = [0, 0, 0];
  if (st.t < peak) {
    const u = easeOut(seg(T.off, peak));
    [x, y, z] = [lerp(p.x + Math.sin(c.yaw) * 0.8, mx, Math.min(1, u * 1.3)), lerp(p.y + 0.4, y0 + 6.2, u), lerp(p.z + Math.cos(c.yaw) * 0.8, mz, Math.min(1, u * 1.3))];
  } else {
    const u = seg(peak, T.home);
    const e = u * u * (3 - 2 * u);
    [x, y, z] = [lerp(mx, h.x, e), lerp(y0 + 6.2, h.y, u * u) + 0.7 * Math.sin(Math.PI * u), lerp(mz, h.z, e)];
  }
  const tip = seg(T.off, T.home) * Math.PI;
  fly(x, y, z, Math.sin(c.yaw) * -Math.cos(tip), 0.35 + Math.sin(tip), Math.cos(c.yaw) * -Math.cos(tip), TAU * 7 * seg(T.off, T.home), Math.min(1, seg(T.off, T.off + 0.03), (T.home - st.t) / 0.05), 1.3);
});
