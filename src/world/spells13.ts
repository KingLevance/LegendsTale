/* Quicksand: the ground under them goes soft, and turns, and takes them down with it. The small sink to the chest and can do
   nothing about it but thrash; the great only to the knee, and slowly. Then it goes back to being stone, with them in it, and
   breaks them out. (What it's drawn with is props30.ts; the sinking itself is `mire` in sim.ts.) */
import { beats, card, defineAct, during, easeIn, easeOut, ground, light, on, prop, propTo, rnd, seg, shake, sm, sound, sparks, st } from './cutaway';
import { casting, floor, ringOut, smoke, wham } from './spells';

const TAU = Math.PI * 2;
const SAND = '#d9a45c';
const DUST = '#a98250';
/** When it's open; when it shuts, and is stone; and how long that's there to be seen. */
const OPEN = 0.55;
const SHUT = 5.4;
const BREAK = SHUT + 0.32;
export const QUICK_END = BREAK + 1.7;
/** How much of what it's worth is done bit by bit as they go down, and in how many bits. */
const SLOWLY = 0.4;
const BITS = 9;
/** How deep they go, for somebody one tall: the small, and the great. */
export const CHEST = 1.05;
export const KNEE = 0.42;

/** How far out it's open, `t` seconds in. */
export const pitOut = (t: number, r: number) => r * 1.03 * Math.min(1, Math.max(0, (t - 0.08) / (OPEN + 0.1))) * (t > QUICK_END - 0.4 ? 0 : 1);

defineAct('quicksand', QUICK_END, () => {
  const { c, kit, t } = st;
  const { ax: x, az: z } = c;
  const y = ground(x, z);
  const R = c.rad || 9;
  const pow = c.pow ?? 0;
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('rumble', x, z, 80, 1);
    sound('cast_whoosh', x, z, 60, 0.5);
    ringOut(x, z, 1, R * 1.1, 0.5, { color: c.color });
    shake(0.3);
  }

  // ---- The pit.
  const stone = seg(SHUT, SHUT + 0.26);
  const pit = prop(0, 'quicksand', x, y, z, R * 1.12, 1 - easeIn(seg(QUICK_END - 0.6, QUICK_END)), c.color);
  pit.h = easeOut(seg(0.08, OPEN + 0.25));
  // (It turns faster and faster, and stops dead.)
  const to = Math.min(t, SHUT);
  pit.m = to * 0.55 + 0.07 * to * to;
  pit.k = stone;
  pit.ny = t < SHUT ? 0.25 + 0.6 * sm(seg(OPEN, SHUT)) : 1 - 0.85 * seg(BREAK, QUICK_END - 0.4);
  if (during(OPEN, SHUT)) light(x, y + 1, z, 2.5, R * 1.6, 0.1, c.color);
  // Sand running in over the lip, all round; and a haze of it hanging over the whole.
  if (during(0.2, SHUT)) {
    for (let i = Math.floor(st.t * 22) - Math.floor((st.t - st.dt) * 22); i > 0; i--) {
      const n = Math.floor(st.t * 22) + i;
      const a = rnd(n, 1) * TAU;
      const r = R * (0.8 + 0.25 * rnd(n, 2));
      const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      sparks(px, ground(px, pz) + 0.35, pz, 2, 1.6, { life: 0.7, size: 0.26, color: '#f0cb8a', fadeTo: SAND, gravity: 5, drag: 1.5, glow: false });
      if (n % 5 === 0) smoke(px, ground(px, pz) + 0.3, pz, 1.7, 1, 1.1, n, DUST);
    }
  }
  beats(OPEN, SHUT, 5, (i) => {
    sound('rumble', x, z, 70, 0.5 + 0.08 * i);
    shake(0.08 + 0.03 * i);
  });

  // ---- And who's in it.
  if (during(OPEN, SHUT)) {
    const caught = kit.foes(x, z, R);
    caught.forEach((u, i) => {
      const near = 1 - Math.hypot(u.x - x, u.z - z) / R;
      const deep = kit.mire(u, (0.26 + 0.26 * near) * st.dt, CHEST, KNEE);
      if (deep <= 0) return;
      kit.pull(u, x, z, (0.8 + 1.3 * near) * st.dt);
      // (In past the knee, a soldier's done fighting: he's only trying to get out.)
      if (deep > KNEE * 1.05) kit.pester(u, 0.3);
      if (i < 8 && Math.floor((t + i * 0.13) * 3) !== Math.floor((t + i * 0.13 - st.dt) * 3)) {
        floor('puffRing', u.x, u.z, 1.1 * u.def.scale, 0.5, { grow: 1.7, smoke: true, color: SAND, alpha: 0.75 });
        sparks(u.x, u.y + 0.25, u.z, 3, 2.2, { life: 0.5, size: 0.22, color: '#f0cb8a', fadeTo: SAND, gravity: 9, drag: 0.6, glow: false });
      }
    });
    beats(OPEN + 0.5, SHUT - 0.1, BITS, () => {
      for (const u of caught) {
        // (Without lighting them up white each time: it's a steady thing, and they're to be seen going down.)
        const was = u.flash;
        kit.hurt(u, (pow * SLOWLY) / BITS, false);
        if (u.state !== 'dead') u.flash = was;
      }
    });
  }

  // ---- It shuts: from the middle out, all at once stone, and nobody moves.
  if (on(SHUT)) {
    kit.stop(0.05);
    shake(0.7);
    sound('slam', x, z, 100, 0.9);
    ringOut(x, z, 1, R, 0.25, { color: c.core, hot: 0.9 });
    for (const u of kit.foes(x, z, R)) {
      kit.mire(u, 0, CHEST, KNEE);
      kit.stun(u, BREAK - SHUT + 0.3);
    }
  }
  if (during(SHUT, BREAK)) for (const u of kit.foes(x, z, R)) kit.mire(u, 0, CHEST, KNEE);
  // ---- And breaks.
  for (let i = 0; i < 9; i++) {
    const a = c.yaw + ((i + 0.5) / 9) * TAU;
    // (None right in front of whoever's watching.)
    if (Math.cos(a - c.yaw) < -0.8 || !during(BREAK, QUICK_END - 0.1)) continue;
    const r = R * (0.42 + 0.34 * (i % 2));
    const [px, pz] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
    const pr = propTo(1 + i, 'crag', px, ground(px, pz), pz, px + Math.sin(a), 0, pz + Math.cos(a), 0.8 + 0.35 * rnd(i, 4), 1, c.color);
    pr.h = Math.max(0.01, (1.9 + 1.5 * rnd(i, 5)) * easeOut(seg(BREAK, BREAK + 0.12)) * (1 - easeIn(seg(QUICK_END - 0.6, QUICK_END - 0.12))));
  }
  if (on(BREAK)) {
    for (const u of kit.foes(x, z, R)) kit.mire(u, -9, CHEST, KNEE);
    kit.blast(x, y + 0.5, z, R * 1.03, pow * (1 - SLOWLY), 1.05, true);
    kit.stop(0.06);
    wham(1);
    ringOut(x, z, 2, R * 1.7, 0.45, { hot: 0.9 });
    ringOut(x, z, 1.5, R * 1.35, 0.75, { tile: 'puffRing', smoke: true, delay: 0.04, color: DUST, alpha: 0.75 });
    floor('crackle', x, z, R * 1.9, 1.6, { grow: 1.1, alpha: 0.85, color: c.color });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      sparks(x + Math.sin(a) * R * 0.55, y + 0.5, z + Math.cos(a) * R * 0.55, 9, 10, { life: 1.1, size: 0.36, color: '#b58a58', fadeTo: '#4a3520', gravity: 19, drag: 0.5, glow: false });
      card({ tile: 'smoke', x: x + Math.sin(a) * R * 0.6, y: y + 1.2, z: z + Math.cos(a) * R * 0.6, size: 3.4, grow: 1.7, life: 1.2, vy: 2.4, face: 'camera', color: DUST, alpha: 0.55 });
    }
    light(x, y + 2, z, 9, R * 3, 0.4, c.color);
    sound('slam', x, z, 110, 1);
    sound('boom', x, z, 110, 0.8);
  }
});
