/* Slipstream, to look at: the wind that has you while it's going, what's left where you were when a blow lands there, and the
   slow look at a near miss. (What it does is in sim.ts: slipBy, stepSlip; the ways of letting one by are in slip.ts.) */
import { beats, cam, card, clamp01, defineAct, drain, easeOut, ground, lerp, light, lines, on, prop, ribbon, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, X, Z } from './cutaway';
import { defineMove } from './moves';
import { posed, type Way } from './slip';
import { floor, ringOut } from './spells';
import { REST, type Stance } from './stance';

const WIND = '#7dffd0';
const PALE = '#eafff6';
const TAU = Math.PI * 2;
/** What the world has over it all the time it's going (never longer than this). */
const LONGEST = 40;

/** The wind that has you: two turns of it round you, that thin out as the time goes. */
defineAct('slipstream', LONGEST, () => {
  const { c, p, t } = st;
  const s = p.slip;
  if (on(0)) {
    c.mem[0] = 0;
    sound('cast_wind', p.x, p.z, 60, 1);
    sound('gather', p.x, p.z, 50, 0.5);
    floor('shock', p.x, p.z, 2, 0.5, { grow: 4, color: WIND, hot: 0.8 });
    ringOut(p.x, p.z, 1.2, 9, 0.5, { color: WIND });
    sparks(p.x, p.y + 0.4, p.z, 34, 7, { life: 0.8, size: 0.3, color: PALE, fadeTo: WIND, gravity: -3, drag: 2.4 }, true);
    light(p.x, p.y + 1, p.z, 5, 10, 0.4, WIND);
  }
  if (!s && t > 0.1) {
    // (Gone: one last breath of it.)
    if (c.mem[0] === 0) {
      ringOut(p.x, p.z, 1, 4, 0.4, { color: WIND, alpha: 0.6 });
      sound('cast_whoosh', p.x, p.z, 40, 0.4);
      c.mem[0] = c.t;
    }
    if (c.t > c.mem[0] + 0.1) c.dur = Math.min(c.dur, c.t);
    return;
  }
  const left = s?.left ?? 8;
  // (Nearly out: it stutters.)
  const a = clamp01(t / 0.25) * (left < 1.6 ? 0.35 + 0.65 * (Math.sin(t * 24) > 0 ? 1 : 0) : 1);
  for (let i = 0; i < 3; i++) {
    const w = t * (5.4 - i) * (i % 2 ? -1 : 1) + i * 2.1;
    const h = [0.22, 0.95, 1.65][i];
    const r = [1.25, 0.95, 0.75][i];
    ribbon(i, p.x, p.y + h, p.z, p.x + Math.sin(w) * r, p.y + h + 0.16 * Math.sin(w * 0.7), p.z + Math.cos(w) * r, 2.3, [0.15, 0.09, 0.06][i], a * [0.85, 0.6, 0.45][i], i ? PALE : WIND, 0.14 * Math.sin(t + i), 1, 0.12);
  }
  beats(0.1, LONGEST, LONGEST * 5, (i) => {
    const w = rnd(i, 1) * TAU;
    card({ tile: 'wisp', x: p.x + Math.sin(w) * 0.9, y: p.y + 0.15, z: p.z + Math.cos(w) * 0.9, size: 0.7, grow: 0.5, life: 0.55, vy: 1.7, rot: i, color: WIND, hot: 0.5, alpha: 0.5 * a });
  });
});

/** Where you were when it landed. */
defineAct('slipstream.past', 0.5, () => {
  const { c, t } = st;
  const { px: x, py: y, pz: z, yaw } = c;
  if (on(0)) {
    sound('blink', x, z, 40, 0.5);
    sound('swing', x, z, 40, 0.6);
    card({ tile: 'crescent', x: x + Math.sin(yaw) * 0.4, y: y + 1.35, z: z + Math.cos(yaw) * 0.4, size: 2.4, grow: 1.6, life: 0.24, color: WIND, rot: (c.count ?? 0) * 2.1, hot: 0.85 });
    floor('ring', x, z, 1.2, 0.3, { grow: 2.4, color: WIND, alpha: 0.7 });
  }
  const e = prop(0, 'echo', x, y, z, 2.05, 0.6 * (1 - t / 0.5), WIND);
  e.tx = x + Math.sin(yaw);
  e.tz = z + Math.cos(yaw);
  e.h = [1, 3, 5, 2][(c.count ?? 0) % 4];
});

/** The slow ones: three ways through, one into the next, and how it ends. */
const LOOKS: { ways: [Way, Way, Way]; side: number }[] = [
  { ways: ['sway', 'turn', 'nod'], side: 1 },
  { ways: ['left', 'under', 'turn'], side: -1 },
  { ways: ['nod', 'right', 'sway'], side: 1 },
  { ways: ['bend', 'turn', 'left'], side: -1 },
];
const EASY: Stance = { ...REST, drop: 0.03, r: [-0.26, -0.92, 0.05], l: [0.26, -0.92, 0.05], rp: 0.25, lp: 0.25 };
const T1 = 0.55;
const T2 = 1.05;
const DUR = 1.5;
/** It goes past your face, and you watch it go. */
function near() {
  const { c, t } = st;
  const { ways, side } = LOOKS[((c.count ?? 1) - 1) % LOOKS.length];
  showAll();
  slow(0.03);
  drain(0.45 * sm(seg(0, 0.12)) * (1 - seg(DUR - 0.2, DUR)));
  // Round what's coming, on the slant.
  const k = sm(seg(0.05, T2 + 0.2));
  const [x, z] = [X(0.35 * k, side * 0.95 * k), Z(0.35 * k, side * 0.95 * k)];
  const spin = (i: number, a: number, b: number) => (ways[i] === 'turn' ? side * TAU * sm(seg(a, b)) : 0);
  stand(x, z, c.yaw + spin(0, 0, T1) + spin(1, T1, T2) + spin(2, T2, DUR));
  const i = t < T1 ? 0 : t < T2 ? 1 : 2;
  const into = sm(seg([0, T1, T2][i], [0.14, T1 + 0.22, T2 + 0.2][i]));
  c.stance = t > DUR - 0.18 ? { ...EASY, tip: 0 } : i ? posed(ways[i], into, ways[i - 1]) : posed(ways[0], into);
  if (on(0)) {
    sound('blink', c.px, c.pz, 60, 0.9);
    sound('cast_whoosh', c.px, c.pz, 60, 0.7);
    shake(0.12);
  }
  // What it was meant for.
  const e = prop(0, 'echo', c.px, c.py, c.pz, c.ph, 0.55 * (1 - seg(0.15, 0.9)), WIND);
  e.tx = c.ax;
  e.tz = c.az;
  e.h = 1;
  // The blow itself, going through where you were: thin, bright, and very slow.
  const g = seg(0, T2 + 0.1);
  const h = c.py + 1.72;
  for (let j = 0; j < 3; j++) {
    const o = (j - 1) * 0.16;
    const from = lerp(2.6, -0.4, easeOut(g)) - j * 0.2;
    const r = ribbon(1 + j, X(from + 1.4, o), h + o * 0.6, Z(from + 1.4, o), X(from - 1.2, o - 0.3 * side), h + o * 0.6 - 0.1, Z(from - 1.2, o - 0.3 * side), 0.9 * side, 0.09 - j * 0.02, (1 - seg(0.7, 1.15)) * (0.9 - j * 0.22), j ? PALE : '#ffffff', 0.05, 1, 0.1);
    void r;
  }
  beats(0, T2, 9, (n) => {
    const s = n % 2 ? 1 : -1;
    const o = s * (0.6 + rnd(n, 1) * 1.2);
    card({ tile: 'slice', x: X(1.4, o), y: c.py + 0.5 + rnd(n, 2) * 1.7, z: Z(1.4, o), size: 2.4, life: 0.45, color: n % 3 ? WIND : PALE, hot: 0.8, alpha: 0.5, vx: -Math.sin(c.yaw) * 4, vz: -Math.cos(c.yaw) * 4 });
  });
  const w = t * 6;
  ribbon(4, x, c.py + 0.9, z, x + Math.sin(w) * 1.15, c.py + 0.9 + 0.35 * Math.sin(w * 0.6), z + Math.cos(w) * 1.15, 3, 0.12, 0.7, WIND, 0.25, 1, 0.15);
  light(X(1.3, side), c.py + 2.3, Z(1.3, side), 1.5, 7, 0.08, PALE);
  lines(0.25 * (1 - seg(0.2, 0.5)));
  // Right in by the face, from the side it goes by on; then down and round, for the feet.
  const y = Math.max(c.py, ground(x, z));
  if (t < T1) cam(x, y + 1.55, z, 0.75 * side, lerp(2.7, 2.35, seg(0, T1)), 0.04, -4, 0.1 * side);
  else cam(x, y + 1.05, z, lerp(1.0, 0.35, sm(seg(T1, DUR))) * -side, lerp(3.9, 4.4, seg(T1, DUR)), 0.09, 2, -0.08 * side);
}
defineMove('slipstream.near', 'Slipstream', near, DUR, 16, 0, 0);
