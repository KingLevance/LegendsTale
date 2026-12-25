/* What Winterkeep does (see frostaxe.ts for how it looks, arms.ts and arms2.ts for how a blow's script reads).

   Whoever one of its blows fells doesn't fall. They're kept: stood where they were, frozen through, till they thaw and go
   over, or till it's brought down hard. That, wound up or out of the air, breaks every one of them near you, and each that
   breaks goes into whoever's standing by. (The sim does the keeping: see `keep` there.) */
import { ax, az, arcFx, chest, hy, impact, pw, struck, swish } from './arms';
import { beats, card, defineAct, during, easeIn, easeOut, flash, ground, lerp, light, lines, on, propTo, punch, rnd, seg, shake, sound, sparks, st } from './cutaway';
import { floor, ringOut, shatter } from './spells';

const TAU = Math.PI * 2;
const ICE = '#8fdcff';
const PALE = '#eafaff';

/** The whole length of it, butt to tip, and where along that the hand is. */
export const AXE_LONG = 2.86;
export const AXE_GRIP = 1.02;
/** How long one's kept, how many at once, how far off the blow that breaks them is felt, and what each does then (in blows
    of yours), and how far round it. */
export const KEPT = 16;
export const KEPT_MOST = 12;
export const BREAK_REACH = 22;
export const BREAK_WORTH = 1.7;
export const BREAK_WIDE = 4;
/** Which blows keep. */
export const KEEPS = /^(arm|heavy|air|dash)\.axe/;

/** Points of ice up out of the ground at (x, z), up at `t0` and sunk again by `t1`. */
function spikes(slot: number, n: number, x: number, z: number, wide: number, tall: number, t0: number, t1: number, salt: number) {
  const up = easeOut(seg(t0, t0 + 0.1)) * (1 - easeIn(seg(t1 - 0.3, t1)));
  if (up <= 0) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(i, salt) * 0.8;
    const r = wide * (0.35 + 0.65 * rnd(i, salt + 1));
    const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
    propTo(slot + i, 'spire', px, ground(px, pz), pz, x - Math.sin(a) * 2, 0, z - Math.cos(a) * 2, 0.5 + 0.3 * rnd(i, salt + 2), 1).h = tall * (0.55 + 0.7 * rnd(i, salt + 3)) * up;
  }
}
function cold(x: number, z: number, wide: number) {
  floor('puffRing', x, z, wide * 0.6, 0.5, { grow: 2.6, color: '#c4e6f8', alpha: 0.45 });
  sparks(x, ground(x, z) + 0.4, z, 14, 6, { life: 0.6, size: 0.22, color: '#ffffff', fadeTo: ICE, gravity: 9, drag: 1.4 }, true);
  sound('cast_ice', x, z, 40, 0.7);
}

// Round, down, and all the way round.
defineAct('arm.axe0', 0.62, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.16, 0.36, 4, 6.6, 1.3, 0.12, ICE);
  if (on(0.24)) struck(4, 1.35, 1.25, { push: 1.4, size: 1.4 });
});
defineAct('arm.axe1', 1, () => {
  const c = st.c;
  if (on(0)) swish(true);
  arcFx(0, 0.16, 0.3, 2.8, 4.4, 1.6, 1, ICE);
  if (on(0.28)) {
    struck(4.2, 0.7, 1.4, { size: 1.6 });
    [c.mem[0], c.mem[1]] = [ax(2.7), az(2.7)];
    cold(c.mem[0], c.mem[1], 2);
    shake(0.25);
  }
  if (st.t >= 0.28) spikes(1, 4, c.mem[0], c.mem[1], 1.1, 1.9, 0.28, 0.95, c.key);
});
defineAct('arm.axe2', 1.2, () => {
  const p = st.p;
  if (on(0)) swish(true);
  if (during(0.2, 0.56)) {
    // (The whole ring of it, drawn after the edge.)
    const k = seg(0.2, 0.52);
    const a = p.yaw + 1.9 - TAU * easeOut(k);
    const r = lerp(2.8, 4.6, k);
    propTo(0, 'crescent', p.x + Math.sin(a) * r * 0.55, hy(1.2), p.z + Math.cos(a) * r * 0.55, p.x + Math.sin(a) * r, hy(1.2), p.z + Math.cos(a) * r, 6.6, 1 - k * k, ICE);
  }
  if (on(0.42)) {
    struck(5, Math.PI, 2.1, { push: 1.6, size: 1.8 });
    floor('shock', p.x, p.z, 2.4, 0.5, { grow: 3.6, color: ICE });
    ringOut(p.x, p.z, 2, 10, 0.4, { color: PALE });
    cold(p.x, p.z, 4);
    light(p.x, hy(1.2), p.z, 6, 12, 0.3, ICE);
    shake(0.4);
    punch(0.3);
  }
});

/** Every one that's kept, near enough: broken, from here outward. Says how many there were. */
function breakAll(x: number, z: number): number {
  const n = st.kit.breakKept?.(x, z, BREAK_REACH, pw() * BREAK_WORTH) ?? 0;
  if (n) {
    st.kit.stop(0.06);
    shake(0.5 + 0.05 * n);
    lines(0.4);
  }
  return n;
}
defineAct('heavy.axe', 1.5, () => {
  const c = st.c;
  const k = c.rad ?? 1;
  if (on(0)) swish(true);
  arcFx(0, 0.04, 0.17, 3, 5.4, 1.8, 1, ICE);
  const at = (d: number, s = 0) => [c.px + Math.sin(c.yaw) * d + Math.cos(c.yaw) * s, c.pz + Math.cos(c.yaw) * d - Math.sin(c.yaw) * s];
  if (on(0.16)) {
    const [x, z] = [ax(2.8), az(2.8)];
    [c.mem[0], c.mem[1]] = [x, z];
    for (const u of st.kit.foes(x, z, 4.4 + 1.6 * k)) {
      st.kit.hurt(u, pw() * 4.6, false);
      impact(u.x, chest(u), u.z, 2);
    }
    st.kit.landed?.();
    breakAll(x, z);
    cold(x, z, 5);
    ringOut(x, z, 2, 14 + 10 * k, 0.5, { color: ICE, alpha: 0.6, hot: 0.3 });
    light(x, ground(x, z) + 1.5, z, 5, 14, 0.3, ICE);
    st.kit.stop(0.05 + 0.05 * k);
    shake(0.5 + 0.5 * k);
    punch(0.5 + 0.4 * k);
    if (k > 0.98) flash(0.12);
    sound('slam', x, z, 60, 1);
    sound('bell', x, z, 60, 0.35);
  }
  if (st.t < 0.16) return;
  spikes(1, 6, c.mem[0], c.mem[1], 2.2, 3, 0.16, 1.35, c.key);
  // (And a crack of it runs on ahead.)
  const n = Math.round(2 + 4 * k);
  for (let i = 0; i < n; i++) {
    const t0 = 0.24 + 0.06 * i;
    const [x, z] = at(5.6 + 1.9 * i, (i % 2 ? 0.5 : -0.5) * (1 + 0.2 * i));
    spikes(7 + i * 2, 2, x, z, 0.7, 2.6 + 0.2 * i, t0, 1.45, c.key + i);
    if (on(t0)) for (const u of st.kit.foes(x, z, 1.9)) st.kit.hurt(u, pw() * 1.3, false);
  }
  // (Frozen only once it's all gone by: ice breaks at the next heavy thing that hits it, and that's to be your next blow.)
  if (on(0.62)) {
    const far = 5.6 + 1.9 * n;
    for (const u of st.kit.foes(c.px, c.pz, far)) {
      const [dx, dz] = [u.x - c.px, u.z - c.pz];
      const d = dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw);
      if (d > 0 && Math.abs(dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) < (d < 6 ? 4.2 : 2.4)) st.kit.freeze(u, 0.8 + 0.9 * k);
    }
  }
});
defineAct('air.axe', 1.2, () => {
  const c = st.c;
  if (on(0)) {
    const [x, z] = [ax(1), az(1)];
    [c.mem[0], c.mem[1]] = [x, z];
    for (const u of st.kit.foes(x, z, 6)) {
      st.kit.hurt(u, pw() * 3.9, false);
      impact(u.x, chest(u), u.z, 1.8);
      st.kit.freeze(u, 1);
    }
    st.kit.landed?.();
    breakAll(x, z);
    cold(x, z, 6);
    ringOut(x, z, 2, 18, 0.5, { color: PALE });
    light(x, ground(x, z) + 1.5, z, 9, 18, 0.35, ICE);
    st.kit.stop(0.08);
    shake(0.8);
    punch(0.6);
    lines(0.4);
    sound('slam', x, z, 60, 1);
  }
  spikes(0, 9, c.mem[0], c.mem[1], 4.4, 2.8, 0, 1.1, c.key);
});
defineAct('dash.axe', 0.6, () => {
  if (on(0)) swish(true);
  arcFx(0, 0.04, 0.28, 4.8, 8.4, 0.9, 0.05, ICE);
  if (on(0.13)) {
    for (const u of struck(4.8, 1.5, 2.9, { size: 1.8 })) st.kit.freeze(u, 0.6);
    cold(st.p.x, st.p.z, 3);
    st.kit.stop(0.06);
    shake(0.45);
    punch(0.4);
  }
});

/** One of the kept, breaking (`count`: how long till it does; `rad`: how far it's felt). */
defineAct('axe.break', 1.5, () => {
  const c = st.c;
  const t0 = c.count ?? 0;
  const u = c.victims[0]?.u;
  if (!u || !on(t0)) return;
  if (u.state !== 'dead' || (u.kept ?? 0) <= 0) return;
  u.kept = -1;
  const s = u.def.scale;
  const y = u.y + 1.1 * s;
  for (const o of st.kit.foes(u.x, u.z, c.rad ?? BREAK_WIDE)) {
    st.kit.hurt(o, pw(), false);
    impact(o.x, chest(o), o.z, 1.2, ICE);
  }
  shatter(u.x, y, u.z, 1.7 * s);
  card({ tile: 'spikes', x: u.x, y, z: u.z, size: 2 * s, grow: 1.8, life: 0.16, hot: 0.5, alpha: 0.7, color: ICE, rot: rnd(u.uid) * TAU });
  beats(t0, t0 + 0.001, 1, () => floor('debris', u.x, u.z, 2 * s, 0.8, { grow: 2.2, color: '#bfeaff', alpha: 0.7 }));
  sparks(u.x, y, u.z, 11, 9, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: ICE, gravity: 15, drag: 0.8 });
  light(u.x, y, u.z, 2.5, 9, 0.2, ICE);
  sound('cast_ice', u.x, u.z, 60, 0.9);
  sound('hit_heavy', u.x, u.z, 50, 0.5);
  shake(0.22);
});
