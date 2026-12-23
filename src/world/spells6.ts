/* Blood Draw: Emeric's own magic (see blood.ts), as he first wrote it out: it takes from nobody but whoever casts it. You
   open your hand, and whichever of the eight kinds of blood comes up, that's the spell, as often as they come up in
   people. The eight are his, turned round to be yours: the commonest is a good spell, and the rarest is the last word. */
import { type Blood, BLOODS, RED, splash } from './blood';
import { beats, card, defineAct, during, dusk, easeIn, easeOut, flash, ground, lerp, light, on, prop, propTo, rnd, seg, shake, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, floor, ringOut, wham } from './spells';

const TAU = Math.PI * 2;
const DEEP = '#8a0f22';
const PALE = '#ffd0d4';
/** How long it's in the air. (His takes longer: he wants you to see it.) */
export const DRAW = 0.85;
/** How long each lasts, once it's come up. */
const LASTS: Record<Blood, number> = { 'O+': 2.4, 'A+': 1.8, 'B+': 2.2, 'O−': 3.2, 'A−': 3.1, 'AB+': 4.4, 'B−': 2.7, 'AB−': 3.9 };
export const DRAW_MOST = DRAW + Math.max(...Object.values(LASTS));

const living = (u?: Unit) => (u && u.state !== 'dead' ? u : undefined);
const dig = (x: number, z: number, r: number) => st.kit.dig(x, z, r);

/** Each of them, from the moment it's come up at `T`; `W` is your power. */
const KINDS: Record<Blood, (T: number, W: number) => void> = {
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

  // Red Scythes: two blades go round you, each as long as a street.
  'A−'(T, W) {
    const p = st.p;
    const c = st.c;
    const END = T + 2.8;
    if (st.t > END) return;
    const R = 19;
    const w = 5.4;
    const at = (t: number) => c.yaw - 1.2 + w * Math.max(0, t - T - 0.15);
    const a0 = at(st.t - st.dt);
    const a = at(st.t);
    const long = R * easeOut(seg(T, T + 0.2)) * (1 - easeIn(seg(END - 0.25, END)));
    for (const u of st.kit.foes(p.x, p.z, long)) {
      const b = Math.atan2(u.x - p.x, u.z - p.z);
      const past = (((b - a0) % Math.PI) + Math.PI) % Math.PI;
      if (past >= a - a0) continue;
      st.kit.hurt(u, W * 2.1, false);
      st.kit.shove(u, p.x, p.z, 0.8);
      splash(u.x, u.z, 1.6, 3);
      sound('hit_blade', u.x, u.z, 40, 0.6);
    }
    for (let i = 0; i < 2; i++) {
      const b = a + i * Math.PI;
      // (Faint as it goes behind you: that's where you're watched from.)
      const seen = lerp(0.12, 1, Math.min(1, Math.max(0, (Math.cos(b - c.yaw) + 0.75) * 1.4)));
      const y = p.y + 0.75;
      const [x1, z1] = [p.x + Math.sin(b) * long, p.z + Math.cos(b) * long];
      const y1 = ground(x1, z1) + 0.75;
      propTo(i * 3, 'beam', p.x + Math.sin(b), y, p.z + Math.cos(b), x1, y1, z1, 0.6, seen, RED).m = 2;
      propTo(i * 3 + 1, 'beam', p.x + Math.sin(b), y, p.z + Math.cos(b), x1, y1, z1, 0.22, seen, PALE).m = 2;
      const s = propTo(i * 3 + 2, 'crescent', p.x + Math.sin(b - 0.25) * long * 0.62, y + 0.1, p.z + Math.cos(b - 0.25) * long * 0.62, p.x + Math.sin(b + 1.3) * long, y, p.z + Math.cos(b + 1.3) * long, 7, 0.55 * seen, RED);
      s.h = 0.1;
    }
    beats(T + 0.15, END - 0.2, 5, () => {
      sound('swing_heavy', p.x, p.z, 80, 0.9);
      shake(0.2);
    });
  },

  // Takes From Anyone: AB positive has from everybody. Up to ten of them, and it all comes to you.
  'AB+'(T, W) {
    const p = st.p;
    const c = st.c;
    const END = T + 4;
    if (st.t > END) return;
    const held = st.kit.foes(p.x, p.z, 26).slice(0, 10);
    if (on(T)) {
      sound('shimmer', p.x, p.z, 80, 1);
      sound('cast_dark', p.x, p.z, 80, 0.8);
      ringOut(p.x, p.z, 26, 3, 0.6, { color: RED });
    }
    dusk(0.35 * Math.min(1, (st.t - T) * 3) * (1 - seg(END - 0.4, END)), '#2a030c');
    prop(0, 'pool', p.x, p.y + 0.08, p.z, 5, 0.9, RED).h = -5;
    const k = seg(T, T + 0.35);
    held.forEach((u, i) => {
      const at = (q: number) => [lerp(u.x, p.x, q), lerp(u.y + 1.1, p.y + 1.6, q) + Math.sin(q * Math.PI) * 1.3, lerp(u.z, p.z, q)] as const;
      Object.assign(propTo(1 + i, 'wire', ...at(0), ...at(k), 0.12, 1, RED), { k: 0.8, m: 0.4, nx: i, nz: c.key });
      const q = (st.t * 1.4 + i * 0.31) % 1;
      if (q < k) prop(12 + i, 'orb', ...at(q), 0.18 + 0.14 * q, 1, i % 2 ? RED : PALE);
    });
    beats(T + 0.35, END, 9, () => {
      for (const u of held) {
        st.kit.hurt(u, W * 1.25, false);
        st.kit.stun(u, 0.5);
        st.kit.pull(u, p.x, p.z, 0.5);
      }
      if (held.length) st.kit.mend(W * (0.5 + 0.16 * held.length), 0);
      sound('drum', p.x, p.z, 60, 0.9);
      light(p.x, p.y + 1.5, p.z, 5, 12, 0.3, RED);
    });
  },

  // Undertow: round, and in; and then it goes off.
  'B−'(T, W) {
    const { ax: x, az: z } = st.c;
    const y = ground(x, z);
    const GO = T + 1.7;
    const R = 20;
    if (on(T)) {
      sound('rumble', x, z, 100, 1);
      sound('cast_wind', x, z, 90, 0.8);
    }
    if (st.t < GO) {
      const k = seg(T, GO);
      dusk(0.3 * k, '#2a030c');
      prop(0, 'circle', x, y + 0.14, z, lerp(R, 5, k), 0.9, RED);
      prop(1, 'pool', x, y + 0.08, z, R * 0.75 * easeOut(seg(T, T + 0.3)), 1, RED).h = -7;
      prop(2, 'twister', x, y, z, 1 + 2.6 * k, 0.85, RED).h = 3 + 5 * k;
      for (const u of st.kit.foes(x, z, R)) st.kit.pull(u, x, z, 13 * st.dt);
      beats(T, GO, 44, (i) => {
        const a = i * 2.4;
        const far = 9 + rnd(i) * 10;
        streak(x + Math.sin(a) * far, y + 0.3, z + Math.cos(a) * far, x + Math.sin(a + 0.6) * 3, y + 0.5, z + Math.cos(a + 0.6) * 3, 0.18, 0.3, RED);
      });
      return;
    }
    if (!on(GO)) return;
    st.kit.crush(x, z, 7);
    st.kit.blast(x, y + 0.5, z, 11, W * 12, 1.5, true);
    dig(x, z, 6);
    floor('burst', x, z, 24, 0.55, { grow: 1.15, color: RED });
    ringOut(x, z, 2, 34, 0.5, { color: RED });
    ringOut(x, z, 2, 26, 0.7, { color: PALE });
    for (let i = 0; i < 14; i++) splash(x + Math.sin(i * 0.45) * (2 + (i % 3) * 3), z + Math.cos(i * 0.45) * (2 + (i % 3) * 3), 2.8, 8);
    light(x, y + 2, z, 15, 40, 0.4, RED);
    st.kit.stop(0.08);
    wham(1);
    sound('explosion', x, z, 160, 1);
  },

  // The Last Drop: one time in a hundred, and it's for all of them.
  'AB−'(T, W) {
    const { ax: x, az: z, key } = st.c;
    const y = ground(x, z);
    const GO = T + 2.5;
    dusk(0.8 * Math.min(1, (st.t - T) * 2) * (1 - seg(GO + 0.6, GO + 1.3)), '#3a0410');
    if (on(T)) {
      sound('rumble', x, z, 220, 1);
      sound('charge', x, z, 220, 1);
      sound('thunder', x, z, 220, 0.8);
      shake(0.8);
    }
    if (st.t < GO) {
      const k = seg(T, GO);
      prop(0, 'circle', x, y + 0.12, z, 40 * easeOut(seg(T, T + 0.5)), 1, RED);
      prop(1, 'circle', x, y + 0.14, z, 40 * (1 - k), 0.9, PALE);
      // (A drop goes up out of each of them, to where it's coming down from.)
      st.kit.foes(x, z, 70).slice(0, 24).forEach((u, i) => {
        const q = ((st.t - T) * 0.8 + i * 0.29) % 1;
        prop(6 + i, 'orb', lerp(u.x, x, q), lerp(u.y + 1.2, y + 30, q * q), lerp(u.z, z, q), 0.32, 1, i % 2 ? RED : PALE);
      });
      beats(T + 0.2, GO, 6, () => {
        sound('drum', st.p.x, st.p.z, 60, 1);
        shake(0.2);
      });
    }
    // (It hangs there over them, where you can see it, before it comes down.)
    const point = lerp(lerp(40, 7.5, easeOut(seg(T, T + 1.2))), -2, easeIn(seg(GO - 0.25, GO)));
    const fade = Math.min(1, (st.t - T) * 1.4) * (1 - seg(GO + 0.7, GO + 1.3));
    if (fade > 0) propTo(2, 'greatblade', x, y + point + 32, z, x, y + point, z, 1.3, fade, RED).h = 0.6;
    if (during(GO, GO + 0.5)) prop(3, 'dome', x, y, z, lerp(3, 60, easeOut(seg(GO, GO + 0.5))), 0.6 * (1 - seg(GO, GO + 0.5)), RED);
    if (!on(GO)) return;
    const all = st.kit.foes(x, z, 70);
    all.forEach((u, i) => {
      const far = Math.hypot(u.x - x, u.z - z) || 1;
      if (i < 22) splash(u.x, u.z, 2.8, 7);
      st.kit.hurt(u, W * 24, false);
      st.kit.launch(u, 13 + 4 * rnd(i, key), 0.4, ((u.x - x) / far) * 8, ((u.z - z) / far) * 8);
    });
    st.kit.crush(x, z, 13);
    dig(x, z, 9);
    flash(0.45);
    for (let i = 0; i < 4; i++) ringOut(x, z, 2, 50 + i * 16, 0.6 + i * 0.15, { color: i % 2 ? PALE : RED });
    light(x, y + 4, z, 20, 70, 0.6, RED);
    st.kit.stop(0.14);
    wham(1.6);
    sound('explosion', x, z, 260, 1);
    sound('boom', x, z, 260, 1);
    sound('thunder', x, z, 260, 1);
  },
};

defineAct('blooddraw', DRAW_MOST, () => {
  const c = st.c;
  const p = st.p;
  const n = c.count ?? 0;
  const kind = BLOODS[n];
  const y = p.y + 4;
  if (on(0)) {
    c.dur = DRAW + LASTS[kind];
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
    if (n >= 5) {
      sound('boom', p.x, p.z, 160, 1);
      shake(0.25 + 0.1 * n);
    }
  }
  KINDS[kind](DRAW, c.pow ?? 0);
});
