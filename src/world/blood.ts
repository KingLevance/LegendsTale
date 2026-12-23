/* Emeric Lorne's own magic, that he never let anybody teach: blood. He opens his hand on the sword, and whichever of the
   eight kinds of blood it comes up as, that's the spell. They come up as often as they do in people, so the commonest is
   the kindest and the rarest is very nearly the end of you. What each does to you is in king.ts (`bleed`); here's the lot
   itself, and what it all looks like. */
import { beats, card, defineAct, dusk, easeIn, easeOut, flash, ground, lerp, light, on, prop, propTo, rnd, scorch, seg, shake, sound, sparks, st, streak } from './cutaway';
import { felt, floor, ringOut } from './spells';

export type Blood = 'O+' | 'A+' | 'B+' | 'O−' | 'A−' | 'AB+' | 'B−' | 'AB−';
interface Lot {
  /** Out of a hundred. */
  odds: number;
  name: string;
  told: string;
  /** Shares of your health. */
  harm: number;
}
/** Commonest first. */
export const BLOOD: Record<Blood, Lot> = {
  'O+': { odds: 38, name: 'Red Rain', told: 'It’s raining where you stand. Keep moving!', harm: 0.09 },
  'A+': { odds: 34, name: 'Open Vein', told: 'It’s coming along the ground. Jump over it!', harm: 0.11 },
  'B+': { odds: 9, name: 'Brambles', told: 'Thorns! Step between the rows', harm: 0.14 },
  'O−': { odds: 7, name: 'Given Freely', told: 'He’s mending himself! Hit him till he stops', harm: 0 },
  'A−': { odds: 6, name: 'Red Scythes', told: 'Two blades, coming round. Jump over them!', harm: 0.18 },
  'AB+': { odds: 3, name: 'Takes From Anyone', told: 'He’s drinking your health! Get right away from him', harm: 0.05 },
  'B−': { odds: 2, name: 'Undertow', told: 'It’s dragging you in. Get out before it goes off!', harm: 0.3 },
  'AB−': { odds: 1, name: 'The Last Drop', told: 'The rarest there is! Get to the light, now!', harm: 0.65 },
};
export const BLOODS = Object.keys(BLOOD) as Blood[];
/** Rolled so many times over, and the rarest of them kept. */
export function rollBlood(random: () => number, times = 1): Blood {
  let best = 0;
  for (let i = 0; i < times; i++) {
    let left = random() * 100;
    let n = 0;
    while (n < BLOODS.length - 1 && (left -= BLOOD[BLOODS[n]].odds) >= 0) n++;
    best = Math.max(best, n);
  }
  return BLOODS[best];
}

export const RED = '#ff2b45';
const DEEP = '#8a0f22';
const PALE = '#ffd0d4';
/** How long it's in the air; how long till each lands, once it's come up. */
export const LOT = 1.35;
export const BT = { rain: 0.95, vein: 1, thorn: 0.9, sweep: 1.1, tide: 1.8, last: 3.6 };
export const VEIN_SPEED = 11.5;
export const TIDE_WIDE = 9;
export const LIGHT_WIDE = 3.2;
export const THORN = { rows: 8, n: 7, gap: 3, wide: 1.25, each: 0.08 };
export const MEND_TIME = 4.5;

const who = () => st.c.victims[0]?.u;
const king = () => st.sim.battle?.king;

/** A splash of it, up off the ground. */
export function splash(x: number, z: number, size: number, tall: number) {
  const y = ground(x, z);
  floor('burst', x, z, size * 2.2, 0.45, { grow: 1.2, color: RED });
  card({ tile: 'column', x, y, z, size, tall, life: 0.42, face: 'stand', hot: 0.5, color: RED });
  sparks(x, y + 0.4, z, 10, 8, { life: 0.7, size: 0.34, color: RED, fadeTo: DEEP, gravity: 15, drag: 0.8 });
}

/** It goes up out of his hand, and eight drops go round it, and round, till there's one. */
defineAct('blood.roll', LOT + 0.7, () => {
  const u = who();
  const k = king();
  if (!u || !k) return;
  const y = u.y + 4.1;
  const T = LOT;
  if (on(0)) {
    sound('swing', u.x, u.z, 60, 0.9);
    sound('charge', u.x, u.z, 90, 0.8);
    sparks(u.x, u.y + 1.6, u.z, 14, 5, { life: 0.6, size: 0.28, color: RED, fadeTo: DEEP, gravity: 9, drag: 1 });
  }
  const best = k.lot ? BLOODS.indexOf(k.lot.type) : 0;
  if (st.t < T) {
    const q = seg(0, T);
    const wide = 1.7 * easeOut(seg(0, 0.25)) * (1 - easeIn(seg(T - 0.2, T)));
    const spin = 15 * (1 - (1 - q) ** 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + spin;
      prop(i, 'orb', u.x + Math.sin(a) * wide, y + Math.cos(a) * wide * 0.35, u.z + Math.cos(a) * wide, 0.2, 1, i % 2 ? RED : PALE);
    }
    prop(8, 'orb', u.x, y, u.z, 0.25 + 0.45 * q, 1, RED);
    propTo(9, 'beam', u.x, u.y + 1.6, u.z, u.x, y, u.z, 0.07, 0.9, RED).m = 2;
    beats(0.1, T, 9, (i) => sound('block', u.x, u.z, 50, 0.3 + 0.05 * i));
    return;
  }
  const out = 1 - seg(T + 0.25, T + 0.7);
  // (The rarer it is, the more there is of it.)
  prop(8, 'orb', u.x, y, u.z, (0.8 + 0.16 * best) * out, 1, RED);
  prop(9, 'circle', u.x, y, u.z, (1.5 + 0.3 * best) * easeOut(seg(T, T + 0.3)), out, PALE);
  if (!on(T)) return;
  card({ tile: 'glint', x: u.x, y, z: u.z, size: 4 + best, life: 0.35, hot: 1, color: PALE });
  sparks(u.x, y, u.z, 16 + best * 5, 7 + best, { life: 0.8, size: 0.34, color: PALE, fadeTo: RED, gravity: 9, drag: 1 }, true);
  ringOut(u.x, u.z, 1, 10 + best * 4, 0.5, { color: RED });
  light(u.x, y, u.z, 7 + best, 18 + best * 3, 0.35, RED);
  sound('clang_big', u.x, u.z, 80, 0.5 + 0.06 * best);
  if (best >= 5) {
    sound('boom', u.x, u.z, 160, 1);
    shake(0.3 + 0.1 * best);
  }
});

/** O+: one great drop, where you were. */
defineAct('blood.rain', BT.rain + 0.4, () => {
  const { ax: x, ay: y, az: z, rad } = st.c as { ax: number; ay: number; az: number; rad: number };
  const T = BT.rain;
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.1, z, rad, 0.45 + 0.55 * k, RED);
    const h = lerp(26, 0.6, easeIn(seg(T - 0.42, T)));
    if (st.t > T - 0.42) propTo(1, 'beam', x, y + h + 3.4, z, x, y + h, z, 0.42, 1, RED).m = 2;
    return;
  }
  if (!on(T)) return;
  splash(x, z, rad * 1.1, 3.4);
  scorch(x, z, 0.8);
  sound('hit_spell', x, z, 55, 0.7);
  shake(0.2 * felt(x, z));
});

/** A+: it opens round him, and runs. */
defineAct('blood.vein', BT.vein + 4, () => {
  const { ax: x, ay: y, az: z, rad: R } = st.c as { ax: number; ay: number; az: number; rad: number };
  const T = BT.vein;
  if (on(0)) sound('charge', x, z, 60, 0.6);
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'pool', x, y + 0.08, z, 3.6 * easeOut(k), 0.9, RED).h = 2;
    prop(1, 'circle', x, y + 0.13, z, lerp(8, 1.5, k), 0.8 * k, RED);
    return;
  }
  const r = 1.5 + (st.t - T) * VEIN_SPEED;
  if (r < R) {
    const fade = 1 - (r / R) ** 3;
    prop(0, 'circle', x, y + 0.25, z, r, fade, RED);
    prop(1, 'circle', x, y + 0.5, z, r * 0.96, 0.9 * fade, DEEP);
    beats(T, T + (R - 1.5) / VEIN_SPEED, 16, (i) => {
      for (let j = 0; j < 9; j++) {
        const a = (j / 9) * Math.PI * 2 + i * 0.7;
        const px = x + Math.sin(a) * r;
        const pz = z + Math.cos(a) * r;
        sparks(px, ground(px, pz) + 0.2, pz, 2, 5, { life: 0.5, size: 0.4, color: RED, fadeTo: DEEP, gravity: 13, drag: 1 });
      }
    });
  }
  if (!on(T)) return;
  splash(x, z, 4, 3);
  shake(0.45 * felt(x, z));
  sound('explosion', x, z, 80, 0.6);
});

/** B+: a row of thorns, out from him. */
defineAct('blood.thorn', BT.thorn + THORN.n * THORN.each + 0.9, () => {
  const { ax: x, az: z, yaw } = st.c as { ax: number; az: number; yaw: number };
  if (on(0)) sound('rumble', x, z, 60, 0.4);
  for (let j = 0; j < THORN.n; j++) {
    const far = 2.6 + j * THORN.gap;
    const px = x + Math.sin(yaw) * far;
    const pz = z + Math.cos(yaw) * far;
    const T = BT.thorn + j * THORN.each;
    const y = ground(px, pz);
    if (st.t < T) prop(j, 'circle', px, y + 0.1, pz, THORN.wide * (0.75 + j * 0.05), Math.min(1, Math.max(0, st.t * 6 - j * 0.35)) * (0.4 + 0.6 * seg(0, T)), RED);
    else if (st.t < T + 0.75) {
      const k = Math.min(1, (st.t - T) / 0.08) * (1 - seg(T + 0.45, T + 0.75));
      const a = yaw + rnd(j, 3) * 3;
      propTo(j, 'shard', px, y - 0.3, pz, px + Math.sin(a) * 0.9, y + 3, pz + Math.cos(a) * 0.9, 0.42, 1, RED).h = (2.6 + 0.25 * j) * k;
    }
    if (!on(T)) continue;
    splash(px, pz, 1.4, 2);
    if (j % 2 === 0) sound('hit_spell', px, pz, 45, 0.5);
    if (j % 3 === 0) shake(0.2 * felt(px, pz));
  }
});

/** O−: what he's lost comes back to him, a drop at a time. */
defineAct('blood.given', MEND_TIME + 0.2, () => {
  const u = who();
  const m = king()?.mend;
  if (!u || !m) return;
  if (on(0)) sound('shimmer', u.x, u.z, 80, 1);
  prop(0, 'veil', u.x, u.y, u.z, 1.7 + 0.1 * Math.sin(st.t * 6), 0.8, RED).h = 3.6;
  prop(1, 'pool', u.x, u.y + 0.08, u.z, 4.2, 0.8, RED).h = -3;
  for (let i = 0; i < 6; i++) {
    const q = (st.t * 0.8 + i / 6) % 1;
    const a = i * 1.05 + st.t * 0.4;
    const far = 7 * (1 - q);
    prop(2 + i, 'orb', u.x + Math.sin(a) * far, u.y + 0.4 + 1.6 * q, u.z + Math.cos(a) * far, 0.26, 1, RED);
  }
});

/** A−: two of them, each as long as the ring is wide. */
defineAct('blood.sweep', BT.sweep + 3, () => {
  const u = who();
  const s = king()?.sweep;
  if (!u || !s?.blood) return;
  const y = ground(u.x, u.z);
  if (on(0)) sound('charge', u.x, u.z, 80, 0.9);
  const live = s.t > s.from;
  for (let i = 0; i < s.arms; i++) {
    const a = s.yaw + i * Math.PI;
    const at = (far: number, b = a) => [u.x + Math.sin(b) * far, u.z + Math.cos(b) * far] as const;
    const [x0, z0] = at(0.9);
    const [x1, z1] = at(26);
    const y1 = ground(x1, z1);
    if (!live) {
      propTo(i * 3, 'beam', x0, y + 0.3, z0, x1, y1 + 0.3, z1, 0.1 + 0.12 * seg(0, s.from), 0.8, RED).m = 2;
      const b = a + Math.sign(s.rate) * 0.5 * ((st.t * 2) % 1);
      const [x2, z2] = at(3, b);
      const [x3, z3] = at(13, b);
      propTo(i * 3 + 1, 'beam', x2, y + 0.25, z2, x3, y + 0.25, z3, 0.08, 0.45, RED).m = 2;
      continue;
    }
    propTo(i * 3, 'beam', x0, y + 0.55, z0, x1, y1 + 0.55, z1, 0.55 + 0.05 * Math.sin(st.t * 40), 1, RED).m = 2;
    propTo(i * 3 + 1, 'beam', x0, y + 0.55, z0, x1, y1 + 0.55, z1, 0.2, 1, PALE).m = 2;
    beats(s.from, s.from + 3, 34, (n) => {
      const [px, pz] = at(3 + rnd(n, i) * 20);
      sparks(px, ground(px, pz) + 0.5, pz, 3, 5, { life: 0.5, size: 0.3, color: RED, fadeTo: DEEP, gravity: 11, drag: 1 });
    });
  }
  if (!on(s.from)) return;
  light(u.x, y + 2, u.z, 11, 28, 0.4, RED);
  shake(0.45 * felt(u.x, u.z));
  sound('swing_heavy', u.x, u.z, 100, 1);
});

/** AB+: out of you, and up to him. */
defineAct('blood.thirst', 5.4, () => {
  const u = who();
  const s = king()?.tether;
  if (!u || !s?.blood) return;
  const p = st.p;
  if (on(0)) sound('shimmer', p.x, p.z, 60, 1);
  const k = Math.min(1, s.t / 0.7);
  const at = (q: number) => [lerp(p.x, u.x, q), lerp(p.y + 1.2, u.y + 1.5, q) + Math.sin(q * Math.PI) * 0.6, lerp(p.z, u.z, q)] as const;
  for (let j = 0; j < 3; j++) {
    const w = propTo(j, 'wire', ...at(0), ...at(k), 0.35 + 0.1 * j, 1, RED);
    Object.assign(w, { k: 0.8, m: 0.4 + 0.2 * j, nx: j, nz: 1 });
  }
  for (let i = 0; i < 5; i++) {
    const q = (st.t * 1.1 + i / 5) % 1;
    if (q < k) prop(6 + i, 'orb', ...at(q), 0.2 + 0.12 * q, 1, RED);
  }
  prop(12, 'circle', u.x, ground(u.x, u.z) + 0.1, u.z, 15, 0.35, RED);
  beats(0.7, 5, 7, () => sound('drum', p.x, p.z, 50, 0.8));
});

/** B−: round and round, and in; and then it goes off. */
defineAct('blood.tide', BT.tide + 0.9, () => {
  const u = who();
  if (!u) return;
  const { x, z } = u;
  const y = ground(x, z);
  const T = BT.tide;
  if (on(0)) {
    sound('rumble', x, z, 100, 1);
    sound('cast_wind', x, z, 90, 0.8);
  }
  if (st.t < T) {
    const k = seg(0, T);
    prop(0, 'circle', x, y + 0.14, z, TIDE_WIDE, 0.5 + 0.5 * k, RED);
    prop(1, 'pool', x, y + 0.08, z, TIDE_WIDE * 1.7 * easeOut(seg(0, 0.4)), 1, RED).h = -7;
    prop(2, 'twister', x, y, z, 1 + 2.4 * k, 0.8, RED).h = 3 + 4 * k;
    beats(0, T, 26, (i) => {
      const a = i * 2.4;
      const far = 9 + rnd(i) * 8;
      streak(x + Math.sin(a) * far, y + 0.3, z + Math.cos(a) * far, x + Math.sin(a + 0.6) * 3, y + 0.5, z + Math.cos(a + 0.6) * 3, 0.18, 0.3, RED);
    });
    return;
  }
  if (!on(T)) return;
  floor('burst', x, z, TIDE_WIDE * 2.2, 0.55, { grow: 1.15, color: RED });
  ringOut(x, z, 2, TIDE_WIDE * 3, 0.5, { color: RED });
  for (let i = 0; i < 12; i++) splash(x + Math.sin(i * 0.53) * (3 + (i % 2) * 4), z + Math.cos(i * 0.53) * (3 + (i % 2) * 4), 2.4, 6);
  light(x, y + 2, z, 15, 36, 0.4, RED);
  flash(0.15);
  shake(1 * felt(x, z));
  sound('explosion', x, z, 120, 1);
});

/** AB−: the sky goes red, and a sword as tall as a tower comes down out of it, with one place left to stand. */
defineAct('blood.last', BT.last + 1.6, () => {
  const k = king();
  const { ax: lx, ay: ly, az: lz } = st.c;
  if (!k) return;
  const { x, z } = k;
  const y = ground(x, z);
  const T = BT.last;
  const q = seg(0, T);
  dusk(0.75 * Math.min(1, st.t * 2) * (1 - seg(T + 0.8, T + 1.6)), '#3a0410');
  if (on(0)) {
    sound('rumble', x, z, 200, 1);
    sound('charge', x, z, 200, 1);
  }
  if (st.t < T) {
    prop(0, 'circle', k.x, y + 0.12, k.z, k.r * easeOut(seg(0, 0.5)), 1, RED);
    prop(1, 'circle', k.x, y + 0.14, k.z, k.r * (1 - q), 0.9, RED);
    // The one place.
    prop(2, 'circle', lx, ly + 0.16, lz, LIGHT_WIDE, 1, '#fff6e0');
    prop(3, 'veil', lx, ly, lz, LIGHT_WIDE, 1, '#fff6e0').h = 7 + Math.sin(st.t * 5) * 0.5;
    beats(0.2, T, 8, () => sound('drum', st.p.x, st.p.z, 60, 1));
    beats(0, T, 60, (i) => {
      const a = i * 2.4;
      const far = rnd(i) * k.r;
      const px = k.x + Math.sin(a) * far;
      const pz = k.z + Math.cos(a) * far;
      if (Math.hypot(px - lx, pz - lz) > LIGHT_WIDE) sparks(px, ground(px, pz) + 0.2, pz, 2, 2, { life: 1.3, size: 0.32, color: RED, fadeTo: DEEP, gravity: -5, drag: 0.6 });
    });
  }
  const down = easeIn(seg(T - 0.5, T));
  const point = lerp(26, -2, down);
  const fade = 1 - seg(T + 0.7, T + 1.4);
  if (fade > 0) propTo(4, 'greatblade', k.x, y + point + 30, k.z, k.x, y + point, k.z, 1.1, Math.min(1, st.t * 1.2) * fade, RED).h = 0.6;
  if (!on(T)) return;
  flash(0.4);
  for (let i = 0; i < 3; i++) ringOut(k.x, k.z, 2, k.r * (2 + i * 0.5), 0.6 + i * 0.15, { color: i % 2 ? PALE : RED });
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    const far = k.r * Math.sqrt((i + 0.5) / 26);
    const px = k.x + Math.sin(a) * far;
    const pz = k.z + Math.cos(a) * far;
    if (Math.hypot(px - lx, pz - lz) > LIGHT_WIDE + 1) splash(px, pz, 2.6, 6);
  }
  light(k.x, y + 4, k.z, 20, 60, 0.6, RED);
  shake(1.6);
  sound('explosion', k.x, k.z, 220, 1);
  sound('boom', k.x, k.z, 220, 1);
  sound('thunder', k.x, k.z, 220, 1);
});
