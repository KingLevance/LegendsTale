/* Two spells of the dark. Nest of Night: the ground cracks black round you, and snakes as tall as houses come up out of it,
   hang there looking for somebody, and bite, one after another and then all together. Shadow Travel: you go down into your
   own shadow and get about as that (how it goes is shade.ts; sim.ts keeps it), and come up with whatever you've stored.
   (What they're drawn with is props28.ts.) */
import { beats, card, defineAct, dusk, easeIn, easeOut, ground, lerp, light, on, prop, propTo, rnd, seg, shake, sm, sound, sparks, st } from './cutaway';
import type { Unit } from './sim';
import { casting, floor, ringOut, smoke } from './spells';
import { SHADE_MOST } from './shade';

const TAU = Math.PI * 2;
const VIOLET = '#b04dff';
const BLACK = '#0d0616';
const chest = (u: Unit) => u.y + u.def.scale * 1.15;

// ---------------------------------------------------------------------------------------------------------------------
// Nest of Night.

const SNAKES = 8;
const ROUNDS = 3;
/** When the first of them's up, the first bite, how far apart, and how long from one of a snake's bites to its next. */
const UP = 0.4;
const BITES = 1.5;
const APART = 0.1;
const AGAIN = 0.85;
const TOGETHER = BITES + ROUNDS * AGAIN + 0.35;
const LEAVE = TOGETHER + 0.75;
export const NEST_END = LEAVE + 1.35;
/** They come up in a ring, but for a gap behind you, for you to be seen through. */
const NARROW = 0.72;
/** How far from its hole one can bite. */
const REACH = 19;

interface Snake {
  /** Its hole, how tall it stands, how thick it is, and which way round the ring it is. */
  x: number;
  y: number;
  z: number;
  tall: number;
  thick: number;
  /** Who it's after this time, and where they are (or were). */
  u: Unit | null;
  tx: number;
  ty: number;
  tz: number;
}
const NESTS = new WeakMap<object, Snake[]>();

defineAct('nestofnight', NEST_END, () => {
  const { c, kit, t } = st;
  const R = c.rad || 17;
  const pow = c.pow ?? 0;
  if (on(0)) {
    casting(1.2, 'heptagram');
    sound('cast_dark', c.px, c.pz, 90, 1);
    sound('rumble', c.px, c.pz, 90, 0.8);
    NESTS.set(
      c,
      Array.from({ length: SNAKES }, (_, i) => {
        // (Left and right by turns, from the front round to the back; the furthest back stand tallest, to come over your head.)
        const round = ((i >> 1) + 0.5) * (TAU / SNAKES) * NARROW;
        const a = c.yaw + (i % 2 ? -round : round);
        const behind = (i >> 1) / 3;
        const r = 5 + 0.9 * rnd(i, 1);
        const [x, z] = [c.px + Math.sin(a) * r, c.pz + Math.cos(a) * r];
        return { x, y: ground(x, z), z, tall: 4.4 + 2.1 * behind + 1.1 * rnd(i, 2), thick: 0.5 + 0.1 * rnd(i, 3), u: null, tx: 0, ty: 0, tz: 0 };
      }),
    );
  }
  const nest = NESTS.get(c);
  if (!nest) return;
  const going = seg(LEAVE, NEST_END - 0.25);
  dusk(0.34 * sm(seg(0, 0.5)) * (1 - going), '#08030f');

  // The ground, black under you and cracking outward; and a hole at the end of every crack.
  const pool = prop(39, 'ink', c.px, c.py, c.pz, 6.6, 1 - sm(seg(LEAVE + 0.3, NEST_END - 0.1)), VIOLET);
  Object.assign(pool, { k: easeOut(seg(0, 0.35)) * (1 - easeIn(seg(LEAVE + 0.2, NEST_END - 0.1))), ty: easeOut(seg(0.12, 0.5)), tx: 0, h: 0.35, m: 0, nx: Math.sin(c.yaw), nz: Math.cos(c.yaw), ny: 0 });
  nest.forEach((s, i) => {
    const up = UP + 0.055 * ((i * 5) % SNAKES);
    const off = LEAVE + 0.08 * ((i * 5) % SNAKES);
    const hole = prop(20 + i, 'ink', s.x, s.y, s.z, 2.5 + s.thick * 1.6, 1, VIOLET);
    Object.assign(hole, { k: easeOut(seg(up - 0.12, up + 0.14)) * (1 - easeIn(seg(off + 0.35, off + 0.8))), ty: 0, tx: 0, h: 0.3, m: i * 2.3 + 0.4, nx: 0, nz: 1, ny: 0 });
    if (on(up)) {
      sparks(s.x, s.y + 0.4, s.z, 16, 9, { life: 0.8, size: 0.4, color: '#2a1040', fadeTo: '#0a0410', gravity: 14, drag: 0.8, glow: false });
      smoke(s.x, s.y + 0.4, s.z, 2.6, 2, 0.9, i, BLACK);
      light(s.x, s.y + 1.2, s.z, 2.4, 7, 0.5, VIOLET);
      if (i % 3 === 0) sound('cast_whoosh', s.x, s.z, 70, 0.55);
    }
  });
  if (on(UP)) {
    shake(0.45);
    ringOut(c.px, c.pz, 2, 15, 0.55, { color: VIOLET });
  }

  // Them.
  const near = t < TOGETHER + 0.05 ? kit.foes(c.px, c.pz, R) : [];
  const count = Math.max(1, near.length);
  // (About the whole of the spell on each of a few of them, less on each of many.)
  const each = (pow * Math.min(count, 5) * (count > 1 ? 0.55 : 1)) / (SNAKES * ROUNDS);
  const fwd = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
  nest.forEach((s, i) => {
    const up = UP + 0.055 * ((i * 5) % SNAKES);
    const off = LEAVE + 0.08 * ((i * 5) % SNAKES);
    if (t < up || t > off + 0.95) return;
    // Which bite it's on (3: the one they do together), and when that lands.
    const turn = (i * 3) % SNAKES;
    const first = BITES + turn * APART;
    const n = Math.min(ROUNDS, Math.max(0, Math.ceil((t - first - 0.5) / AGAIN)));
    const lands = n === ROUNDS ? TOGETHER + 0.012 * i : first + n * AGAIN;
    // (Who it's after: somebody of its own each time, and it follows them till it strikes.)
    if (on(lands - 0.42)) {
      const reach = near.filter((u) => Math.hypot(u.x - s.x, u.z - s.z) < REACH);
      s.u = reach.length ? reach[(i + n * 3) % reach.length] : null;
      const d = 6 + 6 * rnd(i, n + 5);
      const w = (rnd(i, n + 9) - 0.5) * 9;
      const [x, z] = [c.px + fwd.x * d + fwd.z * w, c.pz + fwd.z * d - fwd.x * w];
      Object.assign(s, { tx: x, ty: ground(x, z) + 0.5, tz: z });
    }
    if (s.u && t < lands - 0.05) Object.assign(s, { tx: s.u.x, ty: chest(s.u), tz: s.u.z });

    // Where its head hangs, swaying, over toward them.
    const rise = easeOut(seg(up, up + 0.55));
    const sway = t * 1.7 + i * 2.1;
    const over = 1.6 + 0.35 * s.tall;
    const hang = {
      x: s.x + fwd.x * over + fwd.z * Math.sin(sway) * 0.9,
      y: s.y + s.tall * (1 + 0.05 * Math.sin(sway * 1.3)),
      z: s.z + fwd.z * over - fwd.x * Math.sin(sway) * 0.9,
    };
    // (The bite: drawn back, out like a whip, held for a moment, and back.)
    const back = sm(seg(lands - 0.4, lands - 0.11)) * (1 - seg(lands - 0.11, lands - 0.04));
    const out = easeIn(seg(lands - 0.11, lands)) * (1 - sm(seg(lands + 0.13, lands + 0.44)));
    const aimed = s.tx || s.tz ? { x: s.tx, z: s.tz } : { x: s.x + fwd.x * 9, z: s.z + fwd.z * 9 };
    const [ax, az] = [aimed.x - hang.x, aimed.z - hang.z];
    const d = Math.hypot(ax, az) || 1;
    // (The end of its snout's what gets there: the back of its head's a way behind that.)
    const long = s.thick * 2.2;
    const worry = out > 0.95 ? Math.sin(t * 60 + i) * 0.16 : 0;
    const x = lerp(hang.x - (ax / d) * 1.5 * back, s.tx - (ax / d) * long * 0.8 + (az / d) * worry, out);
    const z = lerp(hang.z - (az / d) * 1.5 * back, s.tz - (az / d) * long * 0.8 - (ax / d) * worry, out);
    const y = lerp(hang.y + 0.9 * back, s.ty + long * 0.75, out);
    const pr = propTo(i, 'nightsnake', s.x, s.y - 1.2, s.z, lerp(s.x, x, sm(rise)), lerp(s.y - 1.6, y, rise), lerp(s.z, z, sm(rise)), s.thick, 1, VIOLET);
    const [hx, hy, hz] = [aimed.x - x, (s.ty || s.y) - y, aimed.z - z];
    const far = Math.hypot(hx, hy, hz) || 1;
    // (Coming up it looks up; then it looks at whoever it's after.)
    const look = sm(seg(up + 0.2, up + 0.6));
    pr.nx = lerp(fwd.x * 0.3, hx / far, look);
    pr.ny = lerp(1, lerp(Math.max(-0.45, hy / far), hy / far, Math.max(back, out)), look);
    pr.nz = lerp(fwd.z * 0.3, hz / far, look);
    pr.h = lerp(0.5, s.tall * (1 - 0.35 * out), rise);
    // (Its mouth: a crack as it hangs there, wide as it goes, and shut on them.)
    pr.m = 0.14 + 0.08 * Math.sin(sway * 2) + 0.5 * seg(up + 0.1, up + 0.35) * (1 - seg(up + 0.7, up + 1)) + 0.85 * Math.max(back, seg(lands - 0.11, lands - 0.05)) * (1 - seg(lands - 0.02, lands + 0.03));
    pr.k = seg(off, off + 0.9);
    if (on(off + 0.1)) sparks(x, y, z, 14, 4, { life: 0.9, size: 0.3, color: '#24103a', fadeTo: BLACK, gravity: -2, drag: 1.6, glow: false });

    if (on(lands)) {
      const all = n === ROUNDS;
      const got = kit.blast(s.tx, s.ty, s.tz, all ? 3.6 : 2.3, all ? (pow * 0.5 * Math.min(count, 5) * (count > 1 ? 0.55 : 1)) / SNAKES : each, all ? 0.45 : 0, false);
      for (const u of got) kit.stun(u, all ? 0.6 : 0.3);
      card({ tile: 'cross', x: s.tx, y: s.ty, z: s.tz, size: all ? 4.2 : 3, grow: 1.35, life: 0.16, hot: 1, color: VIOLET, rot: rnd(i, n) * 3 });
      card({ tile: 'burst', x: s.tx, y: s.ty, z: s.tz, size: 2.4, grow: 1.7, life: 0.24, hot: 0.7, color: VIOLET, rot: i });
      sparks(s.tx, s.ty, s.tz, 12, 9, { life: 0.5, size: 0.24, color: '#e6c4ff', fadeTo: VIOLET, drag: 2.4, gravity: 6 });
      smoke(s.tx, s.ty - 0.4, s.tz, 2, 1, 0.6, i + n * 9, BLACK);
      sound(all || i % 2 ? 'hit_heavy' : 'block', s.tx, s.tz, 80, all ? 0.7 : 0.42);
      if (all) floor('ripples', s.tx, s.tz, 4.4, 2, { color: VIOLET, hot: 0.4, rot: i });
      if (!all && i % 2) shake(0.14);
    }
  });
  if (on(BITES - 0.5)) sound('dive', c.px, c.pz, 90, 0.45);
  if (on(TOGETHER)) {
    shake(0.8);
    sound('blast_shadow', c.px, c.pz, 110, 0.9);
    light(c.px + fwd.x * 6, c.py + 2, c.pz + fwd.z * 6, 6, 18, 0.4, VIOLET);
  }
  beats(LEAVE, NEST_END - 0.3, 5, (i) => smoke(c.px + (rnd(i, 1) - 0.5) * 9, c.py + 0.3, c.pz + (rnd(i, 2) - 0.5) * 9, 1.6, 1, 0.8, i, BLACK));
});

// ---------------------------------------------------------------------------------------------------------------------
// Shadow Travel.

const WIDE = 2.15;

/** Your shadow with you in it: at your feet, going the way you're going. (`mem`: that way, and how fast.) */
defineAct('shadowtravel', 21, () => {
  const { c, p, t } = st;
  const s = p.shade;
  if (on(0)) {
    c.mem.push(Math.sin(p.yaw), Math.cos(p.yaw), 0);
    sound('cast_dark', p.x, p.z, 60, 0.9);
    floor('ripples', p.x, p.z, 5, 0.6, { grow: 0.15, alpha: 0.8, hot: 0.6, color: VIOLET });
    smoke(p.x, p.y + 0.2, p.z, 2, 4, 0.7, 2, BLACK);
    sparks(p.x, p.y + 1.6, p.z, 26, 4, { life: 0.6, size: 0.34, color: '#2a1240', fadeTo: BLACK, gravity: 10, drag: 1.4, glow: false });
  }
  if (!s) return void (c.dur = Math.min(c.dur, t));
  const m = c.mem;
  const v = Math.hypot(p.vx, p.vz);
  const dash = !!p.dash;
  const k = 1 - Math.exp(-(v > 0.6 || dash ? 11 : 3) * st.dt);
  const [wx, wz] = dash ? [p.dash!.x, p.dash!.z] : v > 0.6 ? [p.vx / v, p.vz / v] : [m[0], m[1]];
  m[0] += (wx - m[0]) * k;
  m[1] += (wz - m[1]) * k;
  m[2] += ((dash ? 1.4 : Math.min(1, v / 9)) - m[2]) * k;
  const l = Math.hypot(m[0], m[1]) || 1;
  const stored = Math.min(1, s.t / SHADE_MOST);
  const beat = 1 - ((s.t % 1) / 0.35 < 1 ? (s.t % 1) / 0.35 : 1);
  const pool = prop(0, 'ink', p.x, p.y, p.z, WIDE * (1 + 0.25 * stored + 0.05 * beat), 1, VIOLET);
  Object.assign(pool, { k: easeOut(seg(0, 0.3)), h: 0.25 + 0.75 * stored + 0.5 * beat, ty: 0, tx: m[2], m: 0, nx: m[0] / l, nz: m[1] / l, ny: Math.max(0.001, sm(seg(0.35, 0.6))) });
  // What it leaves on the ground behind it, that closes up again.
  beats(0.3, 20.4, v > 3 || dash ? 26 : 5, (i) => floor('puff', p.x - (m[0] / l) * 1.1 + (rnd(i, 1) - 0.5) * 0.9, p.z - (m[1] / l) * 1.1 + (rnd(i, 2) - 0.5) * 0.9, 1.3 + rnd(i, 3) * 0.7, 0.5, { smoke: true, color: BLACK, alpha: 0.7, rot: i, grow: 0.5 }));
  beats(0.5, SHADE_MOST + 0.4, 4 + 14 * stored, (i) => {
    const a = rnd(i, 4) * TAU;
    card({ tile: 'wisp', x: p.x + Math.sin(a) * 0.8, y: p.y + 0.2, z: p.z + Math.cos(a) * 0.8, size: 0.7 + 0.5 * stored, grow: 0.4, life: 0.6, vy: 1.6 + stored, rot: i, hot: 0.4, alpha: 0.7, color: VIOLET });
  });
  // Another second of it.
  beats(1, 20.2, 1, (i) => {
    ringOut(p.x, p.z, 1.4, 3.4 + 2.6 * stored, 0.4, { color: VIOLET, alpha: 0.35 + 0.55 * stored });
    if (i % 5 === 4 || stored >= 1) {
      sound('gather', p.x, p.z, 40, 0.25 + 0.35 * stored);
      light(p.x, p.y + 0.6, p.z, 2 + 3 * stored, 8, 0.35, VIOLET);
    }
  });
});

/** Up out of it, with what you've stored about you till it's spent. */
defineAct('shadowtravel.up', 6.6, () => {
  const { c, p, t } = st;
  const more = c.pow ?? 0; // (0..2)
  if (on(0)) {
    sound('blink', c.px, c.pz, 60, 0.8);
    if (more >= 0.5) sound('cast_dark', c.px, c.pz, 60, 0.5 + 0.2 * more);
    ringOut(c.px, c.pz, 1.2, 5 + 3 * more, 0.4, { color: VIOLET });
    smoke(c.px, c.py + 0.3, c.pz, 2.2, 4, 0.6, 5, BLACK);
    sparks(c.px, c.py + 0.5, c.pz, 22 + Math.round(16 * more), 8 + 3 * more, { life: 0.6, size: 0.34, color: '#34164e', fadeTo: BLACK, gravity: 12, drag: 1, glow: false });
    light(c.px, c.py + 1.4, c.pz, 2.5 + 2 * more, 10, 0.35, VIOLET);
  }
  if (t < 0.5) {
    const pool = prop(0, 'ink', c.px, c.py, c.pz, WIDE * 1.3, 1, VIOLET);
    Object.assign(pool, { k: 1 - easeIn(seg(0.05, 0.5)), h: 0.3 + 0.3 * more, ty: 0, tx: 0, m: 1, nx: 0, nz: 1, ny: 0 });
  }
  beats(0, 0.2, 40, (i) => {
    const a = i * 2.4;
    card({ tile: 'lance', x: c.px + Math.sin(a) * 0.9, y: c.py + 0.6, z: c.pz + Math.cos(a) * 0.9, size: 0.5, tall: 5, life: 0.26, face: 'stand', smoke: false, alpha: 0.75, hot: 0.35, vy: 9, color: VIOLET });
  });
  if (!p.steeped) return void (t > 0.5 && (c.dur = Math.min(c.dur, t)));
  // (Smoking with it.)
  beats(0.1, 6.4, 8 + 12 * more, (i) => {
    const a = rnd(i, 1) * TAU;
    const r = 0.35 + 0.35 * rnd(i, 2);
    card({ tile: i % 3 ? 'puff' : 'wisp', smoke: i % 3 !== 0, x: p.x + Math.sin(a) * r, y: p.y + 0.4 + rnd(i, 3) * 1.5, z: p.z + Math.cos(a) * r, size: 0.55 + 0.3 * more, grow: 1.5, life: 0.55, vy: 2, rot: i, color: i % 3 ? BLACK : VIOLET, alpha: 0.6, hot: 0.5 });
  });
});
