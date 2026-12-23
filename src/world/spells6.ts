/* Blood Draw: Emeric's own magic (see blood.ts), as he first wrote it out: it takes from nobody but whoever casts it. You
   open your hand, and whichever of the eight kinds of blood comes up, that's the spell, as often as they come up in
   people. The eight are his, turned round to be yours. These are the four commonest, thrown in passing;
   for the other four the world stops (moves15.ts). */
import { type Blood, BLOODS, RED, splash } from './blood';
import { beats, card, defineAct, easeIn, easeOut, ground, lerp, light, on, prop, propTo, rnd, seg, shake, sound, sparks, st } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, ringOut } from './spells';

const TAU = Math.PI * 2;
const DEEP = '#8a0f22';
const PALE = '#ffd0d4';
/** How long it's in the air. (His takes longer: he wants you to see it.) */
export const DRAW = 0.85;
/** How long each lasts, once it's come up. */
const LASTS: Partial<Record<Blood, number>> = { 'O+': 2.4, 'A+': 1.8, 'B+': 2.2, 'O−': 3.2 };
export const DRAW_MOST = DRAW + Math.max(...Object.values(LASTS));

const living = (u?: Unit) => (u && u.state !== 'dead' ? u : undefined);

/** Each of them, from the moment it's come up at `T`; `W` is your power. */
const KINDS: Partial<Record<Blood, (T: number, W: number) => void>> = {
  // Red Rain: a great drop for each of them, and one for whoever it was meant for, over and over.
  'O+'(T, W) {
    const c = st.c;
    const N = 10;
    const FALL = 0.4;
    for (let i = 0; i < N; i++) {
      const at = T + 0.05 + i * 0.16;
      if (on(at)) {
        const near = st.kit.foes(c.ax, c.az, 15);
        const u = i % 3 === 0 ? (living(c.victims[0]?.u) ?? near[0]) : near[i];
        const a = rnd(i, c.key) * TAU;
        const far = 3 + 7 * rnd(i, c.key + 1);
        c.mem[i * 2] = u ? u.x + u.vx * FALL : c.ax + Math.sin(a) * far;
        c.mem[i * 2 + 1] = u ? u.z + u.vz * FALL : c.az + Math.cos(a) * far;
      }
      if (st.t < at) continue;
      const [x, z] = [c.mem[i * 2], c.mem[i * 2 + 1]];
      const y = ground(x, z);
      if (st.t < at + FALL) {
        const h = lerp(24, 0.6, easeIn(seg(at, at + FALL)));
        prop(i * 2, 'circle', x, y + 0.1, z, 3.4, 0.4 + 0.5 * seg(at, at + FALL), RED);
        propTo(i * 2 + 1, 'beam', x, y + h + 3.6, z, x, y + h, z, 0.42, 1, RED).m = 2;
      }
      if (!on(at + FALL)) continue;
      st.kit.blast(x, y + 0.5, z, 3.4, W * 1.25, 0.6);
      splash(x, z, 3.6, 4);
      sound('hit_spell', x, z, 55, 0.7);
      shake(0.25 * felt(x, z));
    }
  },

  // Open Vein: it runs out from you along the ground, and takes their feet from under them.
  'A+'(T, W) {
    const c = st.c;
    const { px: x, pz: z } = c;
    const y = ground(x, z);
    const R = 21;
    const reach = (t: number) => 1 + Math.max(0, t - T) * 16;
    const r = reach(st.t);
    if (on(T)) {
      splash(x, z, 4, 3);
      shake(0.5);
      sound('explosion', x, z, 80, 0.6);
    }
    if (r > R) return;
    const fade = 1 - (r / R) ** 3;
    prop(0, 'circle', x, y + 0.25, z, r, fade, RED);
    prop(1, 'circle', x, y + 0.5, z, r * 0.95, 0.9 * fade, DEEP);
    const r0 = st.t - st.dt <= T ? 0 : reach(st.t - st.dt);
    for (const u of st.kit.foes(x, z, r + 1)) {
      const d = Math.hypot(u.x - x, u.z - z);
      if (d < r0 || d >= r || c.mem.includes(u.uid)) continue;
      c.mem.push(u.uid);
      st.kit.hurt(u, W * 4, false);
      st.kit.launch(u, 9, 0.15, ((u.x - x) / (d || 1)) * 5, ((u.z - z) / (d || 1)) * 5);
      splash(u.x, u.z, 2, 4);
      sound('hit_spell', u.x, u.z, 45, 0.6);
    }
    beats(T, T + (R - 1) / 16, 18, (i) => {
      for (let j = 0; j < 10; j++) {
        const a = (j / 10) * TAU + i * 0.7;
        const qx = x + Math.sin(a) * r;
        const qz = z + Math.cos(a) * r;
        sparks(qx, ground(qx, qz) + 0.2, qz, 2, 5, { life: 0.5, size: 0.42, color: RED, fadeTo: DEEP, gravity: 13, drag: 1 });
      }
    });
  },

  // Brambles: five rows of thorns run out at them, and whoever they come up under is held there.
  'B+'(T, W) {
    const { px: x, pz: z, yaw } = st.c;
    if (on(T)) sound('rumble', x, z, 60, 0.7);
    for (let r = 0; r < 5; r++) {
      for (let j = 0; j < 7; j++) {
        const at = T + 0.05 + j * 0.07;
        if (st.t < at || st.t > at + 1.6) continue;
        const a = yaw + (r - 2) * 0.27;
        const far = 3 + j * 2.9;
        const qx = x + Math.sin(a) * far;
        const qz = z + Math.cos(a) * far;
        const y = ground(qx, qz);
        const lean = rnd(j, r) * TAU;
        const up = Math.min(1, (st.t - at) / 0.08) * (1 - seg(at + 1.2, at + 1.6));
        propTo(r * 7 + j, 'shard', qx, y - 0.3, qz, qx + Math.sin(lean) * 0.9, y + 3, qz + Math.cos(lean) * 0.9, 0.46, 1, RED).h = (2.8 + 0.28 * j) * up;
        if (!on(at)) continue;
        for (const u of st.kit.foes(qx, qz, 1.9)) {
          st.kit.hurt(u, W * 2.8, false);
          st.kit.stun(u, 2);
        }
        if ((r + j) % 2 === 0) splash(qx, qz, 1.5, 2.2);
        if (r === 2) {
          sound('hit_spell', qx, qz, 50, 0.6);
          shake(0.25 * felt(qx, qz));
        }
      }
    }
  },

  // Given Freely: O negative goes to anybody. Everyone on your side, wherever they've got to.
  'O−'(T, W) {
    const p = st.p;
    if (on(T)) {
      st.kit.ward(W * 5);
      sound('shimmer', p.x, p.z, 80, 1);
      ringOut(p.x, p.z, 2, 34, 0.9, { color: RED });
      light(p.x, p.y + 2, p.z, 9, 26, 0.6, PALE);
    }
    beats(T, T + 3, 9, () => {
      for (const u of st.kit.mend(W * 1.1, 45).slice(0, 14)) card({ tile: 'glint', x: u.x, y: u.y + 1.6, z: u.z, size: 1.4, life: 0.5, vy: 2, hot: 1, color: PALE });
      card({ tile: 'cross', x: p.x, y: p.y + 2.2, z: p.z, size: 1.3, life: 0.5, vy: 2, hot: 1, color: PALE });
    });
    const out = 1 - seg(T + 2.7, T + 3.1);
    prop(0, 'pool', p.x, p.y + 0.08, p.z, 5 * easeOut(seg(T, T + 0.4)) * out, 0.85, RED).h = 2;
    const side = st.sim.units.filter((u) => u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 45).slice(0, 12);
    side.forEach((u, i) => {
      const q = ((st.t - T) * 0.9 + i * 0.37) % 1;
      prop(1 + i, 'orb', lerp(p.x, u.x, q), lerp(p.y + 1.4, u.y + 1.2, q) + 2 * Math.sin(q * Math.PI), lerp(p.z, u.z, q), 0.24 * out, 1, RED);
    });
    for (let i = 0; i < 5; i++) {
      const a = i * (TAU / 5) + st.t * 2.4;
      prop(14 + i, 'orb', p.x + Math.sin(a) * 1.5, p.y + 1.2 + 0.5 * Math.sin(st.t * 3 + i), p.z + Math.cos(a) * 1.5, 0.2 * out, 1, i % 2 ? RED : PALE);
    }
  },
};

defineAct('blooddraw', DRAW_MOST, () => {
  const c = st.c;
  const p = st.p;
  const n = c.count ?? 0;
  const kind = BLOODS[n];
  const y = p.y + 4;
  if (on(0)) {
    c.dur = DRAW + (LASTS[kind] ?? 0);
    casting(1.3, 'heptagram');
    sound('swing', p.x, p.z, 60, 0.7);
    sound('charge', p.x, p.z, 60, 0.7);
    sparks(p.x, p.y + 1.5, p.z, 12, 5, { life: 0.6, size: 0.26, color: RED, fadeTo: DEEP, gravity: 9, drag: 1 });
  }
  if (st.t < DRAW) {
    // (Whoever it was meant for may walk about, or fall, while you wait to see.)
    const u = living(c.victims[0]?.u) ?? st.kit.foes(c.ax, c.az, 12)[0];
    if (u) [c.ax, c.az] = [u.x, u.z];
    const q = seg(0, DRAW);
    const wide = 1.5 * easeOut(seg(0, 0.2)) * (1 - easeIn(seg(DRAW - 0.15, DRAW)));
    const spin = 14 * (1 - (1 - q) ** 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + spin;
      prop(i, 'orb', p.x + Math.sin(a) * wide, y + Math.cos(a) * wide * 0.35, p.z + Math.cos(a) * wide, 0.18, 1, i % 2 ? RED : PALE);
    }
    prop(8, 'orb', p.x, y, p.z, 0.2 + 0.4 * q, 1, RED);
    beats(0.08, DRAW, 10, (i) => sound('block', p.x, p.z, 50, 0.25 + 0.05 * i));
    return;
  }
  if (on(DRAW)) {
    // (It's from where you are now, and the way they are.)
    [c.px, c.pz] = [p.x, p.z];
    if (Math.hypot(c.ax - p.x, c.az - p.z) > 0.5) c.yaw = Math.atan2(c.ax - p.x, c.az - p.z);
    // (The rarer it is, the more there is of it.)
    card({ tile: 'glint', x: p.x, y, z: p.z, size: 3 + n, life: 0.35, hot: 1, color: PALE });
    sparks(p.x, y, p.z, 14 + n * 5, 6 + n, { life: 0.7, size: 0.32, color: PALE, fadeTo: RED, gravity: 9, drag: 1 }, true);
    ringOut(p.x, p.z, 1, 8 + n * 3, 0.45, { color: RED });
    light(p.x, y, p.z, 5 + n, 14 + n * 3, 0.35, RED);
    sound('clang_big', p.x, p.z, 80, 0.4 + 0.07 * n);
  }
  KINDS[kind]?.(DRAW, c.pow ?? 0);
});
