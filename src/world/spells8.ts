/* Scales of Truth: the judge's coming, how it hangs behind the fight while you're weighed, and the two ways it can end. (What's
   weighed, and what it comes to, are in scales.ts; the judge itself is in props17.ts, and how it moves
   in judgement.ts.) */
import { act, actOn, apart, aside, camAt, card, chip, crater, crush, dark, defineAct, dusk, each, easeIn, easeOut, finish, flash, fling, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, smite, sound, sparks, st, stand, streak, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, setDuel, shock } from './moves';
import { heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { AGAINST, FOR, RISE, wander } from './judgement';
import { handOf, onJudge, panOf, WEIGHING } from './scales';
import { casting, floor, motes, ringOut } from './spells';
import { flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc93c';
const PALE = '#fff2c4';
const RED = '#ff4a3a';
const NIGHT = '#0c0a1c';
/** How tall it is while it weighs you, and when it finds. */
const TALL = 10.4;
const GREAT = 16;
/** How much further to your left it goes than where it came down, while you fight. */
const ASIDE = -2;
/** The steepest you have to look up at its face, from behind you: any more, and it's behind what's written across the top. */
const STEEP = 0.15;
/** How far off the ground it hangs. */
const HOVER = 1.5;

/** A feather, coming down slowly. */
function feather(x: number, y: number, z: number, salt: number, color?: string) {
  card({ tile: 'glint', x: x + (rnd(salt) - 0.5) * 9, y: y + rnd(salt, 1) * 6, z: z + (rnd(salt, 2) - 0.5) * 9, size: 0.5 + 0.5 * rnd(salt, 3), grow: 0.8, life: 1.8, vy: -2.2, rot: rnd(salt, 4) * TAU, hot: 0.8, color: color ?? (salt % 3 ? GOLD : PALE) });
}

// Its coming, in five shots. From behind you: night, and the clouds draw back; something falls out of them, shut up in its own
// wings, and stops dead a hand's breadth off the ground. Close to: it turns there, quite silent; and it opens, all of it at
// once. It lets the pans of its scales fall from its hands, and they come up short on their chains, one and then the other;
// the twelve hours light up round its head. And from behind you again, how big it is.
defineMove(
  'scales.rise',
  'Scales of Truth',
  () => {
    const { c, p, t } = st;
    const s = p.scales;
    if (!s) return;
    const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
    const n = Math.floor(t * 30);
    const R = RISE;
    const g = ground(s.x, s.z);
    // (By where it hangs: `d` toward you, `e` across.)
    const away = Math.hypot(c.px - s.x, c.pz - s.z);
    const [ux, uz] = [(c.px - s.x) / away, (c.pz - s.z) / away];
    const at = (d: number, e: number, h: number, low = 0.8) => {
      const [x, z] = [s.x + ux * d + uz * e, s.z + uz * d - ux * e];
      return { x, y: Math.max(ground(x, z) + low, g + h), z };
    };
    const yaw = Math.atan2(ux, uz);
    // Down like a hammer, and it never lands: it's caught on nothing, and sinks a little, and hangs. Up, as it opens.
    const fell = Math.pow(seg(R.dive, R.land), 1.5);
    const caught = t > R.land ? -0.75 * Math.exp(-(t - R.land) * 5) * Math.sin((t - R.land) * 9) : 0;
    const up = lerp(74, 1.3, fell) + caught + (HOVER - 1.3) * sm(seg(R.burst + 0.05, R.burst + 0.8)) + 1.5 * Math.sin(Math.PI * seg(R.burst + 0.05, R.burst + 1.1));
    const feet = { x: s.x, y: g + up, z: s.z };
    const on_ = (x: number, y: number, z: number) => onJudge(feet, TALL, yaw, x, y, z);
    dark(0.78 * sm(seg(0, 0.6)) * (1 - 0.3 * seg(R.burst + 0.1, R.burst + 0.25)) * (1 - 0.75 * sm(seg(R.wide, R.end))), NIGHT);
    slow(lerp(0.12, 0.03, seg(0, 0.4)));

    // --- You call it.
    pose(flow(t, [[0, EASY], [0.3, CALLED], [R.land - 0.02, CALLED], [R.land + 0.12, BRACED], [R.burst, BRACED], [R.burst + 0.2, WINDBLOWN], [R.wide, WINDBLOWN], [R.wide + 0.6, CALLED], [R.end, EASY]]));
    if (on(0)) {
      act('Idle', c.dur, true);
      casting(1.6, 'compass');
      sound('cast_light', c.px, c.pz, 120, 1);
      sound('rumble', c.px, c.pz, 120, 0.9);
    }
    const open = sm(seg(R.open, R.open + 0.6)) * (1 - sm(seg(R.wide + 0.2, R.end)));
    if (open > 0) prop(1, 'skyhole', s.x, g + 50, s.z, 44, 0.85 * open, GOLD).h = open;
    if (on(R.open)) {
      sound('boom', s.x, s.z, 200, 0.7);
      sound('charge', c.px, c.pz, 120, 0.8);
    }
    // (A few feathers, before anything.)
    if (t > 0.2 && t < R.land && tick(14)) feather(s.x, g + 8 + 10 * rnd(n, 60), s.z, n + 900);

    // --- It falls.
    if (t > R.dive) {
      const j = propTo(0, 'judge', feet.x, feet.y, feet.z, c.px, g, c.pz, TALL, 1, GOLD);
      [j.k, j.m, j.h] = [1, t, g];
      j.nx = 0;
    }
    if (on(R.dive)) {
      sound('dive', s.x, s.z, 240, 1);
      sound('swing_heavy', s.x, s.z, 240, 0.8);
    }
    if (t > R.dive && t < R.land + 0.1) {
      const m = feet.y + TALL * 0.6;
      light(s.x, m, s.z, 9, 44, 0.08, PALE);
      // (What it leaves behind it as it comes: long gold lines, and feathers.)
      if (t < R.land) for (let i = 0; i < 7; i++) {
        const w = rnd(n, i) * TAU;
        const r = 1.5 + 3.5 * rnd(n, i + 20);
        streak(s.x + Math.sin(w) * r, m + 6 + 26 * rnd(n, i + 4), s.z + Math.cos(w) * r, s.x + Math.sin(w) * r * 0.7, m - 3, s.z + Math.cos(w) * r * 0.7, 0.1 + 0.16 * rnd(n, i + 9), 0.34, i % 3 ? GOLD : '#ffffff');
      }
      shake(0.4 * fell);
    }
    if (on(R.land)) {
      crush(s.x, s.z, 6);
      flash(0.1);
      punch(1);
      shake(1);
      for (const id of ['explosion', 'slam', 'clang_big'] as const) sound(id, s.x, s.z, 240, 1);
      heave(s.x, s.z, 5, 6);
      for (let i = 0; i < 3; i++) shock(s.x, s.z, 14 + 10 * i, 0.6, 0.07 * i, i % 2 ? PALE : GOLD);
      floor('crackle', s.x, s.z, 14, 3, { grow: 1.1, color: GOLD });
      sparks(s.x, g + 0.5, s.z, 44, 19, { life: 1, size: 0.36, color: '#ffffff', fadeTo: GOLD, gravity: 15, drag: 0.8 }, true);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        card({ tile: 'smoke', x: s.x + Math.sin(a) * 3, y: g + 1, z: s.z + Math.cos(a) * 3, size: 4, grow: 2.6, life: 1.2 + 0.4 * rnd(i), smoke: true, alpha: 0.45, color: '#b8a888', vx: Math.sin(a) * 18, vz: Math.cos(a) * 18 });
      }
    }
    // (And everyone there turns to look at it.)
    each((v, i) => {
      if (on(R.land + 0.02 * i)) actOn(v, 'Idle', R.end - R.land, true);
      if (t > R.land + 0.02 * i) v.stance = { ...REST, ...flow(t, [[R.land, WARY], [R.land + 0.1, BRACED], [R.land + 0.7, WARY], [R.burst + 0.05, WARY], [R.burst + 0.2, WINDBLOWN], [R.wide - 0.2, WARY]]) };
    });

    // --- It opens.
    if (t > R.land + 0.2 && t < R.burst && tick(9)) feather(s.x, g + 5, s.z, n);
    if (on(R.burst - 0.3)) sound('gather', s.x, s.z, 200, 1);
    if (on(R.burst + 0.12)) {
      for (const id of ['cast_wind', 'boom', 'finisher'] as const) sound(id, s.x, s.z, 240, 1);
      flash(0.1);
      shake(0.9);
      punch(0.8);
      lines(0.8);
      const m = on_(0, 1.2, -0.3);
      card({ tile: 'flare', ...m, size: 20, grow: 1.6, life: 0.35, hot: 0.4, alpha: 0.7, color: GOLD });
      ringOut(s.x, s.z, 4, 50, 0.8, { color: GOLD });
      ringOut(s.x, s.z, 2, 32, 0.6, { color: PALE });
      for (let i = 0; i < 44; i++) {
        const b = on_((rnd(i, 21) - 0.5) * 2, 0.6 + rnd(i, 22) * 1.2, 0.1);
        card({ tile: 'glint', ...b, size: 0.6 + rnd(i, 23), life: 1.4 + rnd(i, 26), vx: (b.x - s.x) * 2.4, vz: (b.z - s.z) * 2.4 + (rnd(i, 24) - 0.5) * 8, vy: 6 - 7 * rnd(i, 25), hot: 0.8, color: i % 3 ? GOLD : PALE });
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        card({ tile: 'smoke', x: s.x + Math.sin(a) * 4, y: g + 0.8, z: s.z + Math.cos(a) * 4, size: 3, grow: 2.4, life: 1, smoke: true, alpha: 0.3, color: '#c8b898', vx: Math.sin(a) * 22, vz: Math.cos(a) * 22 });
      }
    }
    if (t > R.burst) {
      prop(3, 'circle', s.x, g + 0.15, s.z, 7.5 * easeOut(seg(R.burst, R.burst + 0.5)), 0.9, GOLD);
      const m = on_(0, 1.4, 0.8);
      light(m.x, m.y, m.z, 5, 34, 0.08, PALE);
      if (t < R.end - 0.6 && tick(14)) feather(s.x, g + 9, s.z, n + 400);
    }

    // --- The pans: one, and the other; and the hours.
    if (on(R.drop)) sound('swing_2', s.x, s.z, 200, 0.8);
    for (const side of [1, -1] as const) {
      if (!on(R.taut + (side > 0 ? 0 : 0.05))) continue;
      sound('clang_big', s.x, s.z, 240, 1);
      sound(side > 0 ? 'shimmer' : 'chain', s.x, s.z, 240, 1);
      shake(0.5);
      const q = panOf(feet, TALL, yaw, side, 1, t, 0);
      card({ tile: 'glint', ...q, size: 5, grow: 1.6, life: 0.4, hot: 1, color: PALE, rot: 0.3 });
      sparks(q.x, q.y, q.z, 16, 6, { life: 0.7, size: 0.24, color: PALE, fadeTo: GOLD, gravity: 9, drag: 1 });
    }
    if (on(R.hours)) sound('cast_light', s.x, s.z, 240, 0.8);
    if (on(R.wide - 0.08)) {
      sound('bell', s.x, s.z, 240, 1);
      card({ tile: 'flare', ...on_(0, 1.74, -0.1), size: 9, grow: 1.5, life: 0.4, hot: 0.7, color: GOLD });
    }

    // --- The lens.
    if (t < R.land + 0.18) {
      const e = at(away + 4.6, 1.9, 1.1);
      const look = t < R.dive ? lerp(3, 28, sm(seg(0.1, R.dive))) : lerp(28, 5, easeOut(fell) * fell);
      camAt(e.x, e.y, e.z, s.x, g + look, s.z, 16, 0.03);
    } else if (t < R.drop - 0.1) {
      // (Low before it, going round it; and thrown back as it opens.)
      const near = sm(seg(R.land + 0.18, R.burst));
      const back_ = easeOut(seg(R.burst + 0.06, R.burst + 0.55));
      aside();
      const e = at(lerp(lerp(15, 12, near), 13.4, back_), lerp(lerp(8, 4.5, near), 2.4, back_), lerp(2.2, 1.4, back_));
      camAt(e.x, e.y, e.z, s.x, g + lerp(lerp(6, 7, near), 8.7, back_), s.z, lerp(4, 18, back_), lerp(-0.07 * (1 - near), 0.04, back_));
    } else if (t < R.wide) {
      // (Down the arm to the pan as it falls; and up to its face.)
      aside();
      const k = sm(seg(R.taut + 0.16, R.wide - 0.3));
      const e = on_(lerp(1.5, 0.3, k), lerp(0.85, 1.5, k), lerp(2.0, 1.75, k));
      const l = on_(lerp(0.3, 0, k), lerp(1.28, 1.66, k), lerp(0.1, 0.1, k));
      camAt(e.x, e.y, e.z, l.x, l.y, l.z, lerp(14, 4, k), 0.07 * (1 - k));
      key(2.6, '#fff2dc', 12);
    } else {
      const k = sm(seg(R.wide, R.end));
      const e = at(away + lerp(4.2, 5.8, k), lerp(3.2, 2.7, k), lerp(1.2, 2.2, k));
      camAt(e.x, e.y, e.z, s.x, g + lerp(8.5, 6.6, k), s.z, lerp(8, 2, k));
    }
  },
  RISE.end,
  34,
  15,
  0,
);
setBlast('scales.rise', 0);

/** Where the lens is, more or less, as you fight: so far over your feet (and twice that behind you); and how far off the judge is. */
const EYE = 4.4;
const POST = 26;
/** How long what's been weighed is on its way to its pan. */
const FLIES = 0.5;
/** The most of it on its way there at once, and where in `mem` that's kept: eight numbers each. */
const FLYING = 6;
const M = { gone: 0, done: 1, taken: 2, lastDone: 3, lastTaken: 4, side: 5, x: 6, y: 7, z: 8, tilt: 9, come: 10, inDone: 11, inTaken: 12, next: 13, low: 14, first: 15 };

defineAct('scalesoftruth', 3600, () => {
  const { c, p } = st;
  const m = c.mem;
  const s = p.scales;
  if (on(0)) {
    // (Whether you've seen it come. If not, it's simply there, in a moment.)
    for (let i = 0; i < M.first + FLYING * 8; i++) m[i] = 0;
    m[M.lastDone] = m[M.lastTaken] = -9;
    m[M.come] = s?.come ? 1 : 0;
    if (!s?.come) sound('cast_light', p.x, p.z, 80, 1);
  }
  if (s) [m[M.x], m[M.y], m[M.z], m[M.tilt]] = [s.x, s.y, s.z, s.tilt];
  else if (!m[M.gone]) m[M.gone] = st.t;
  const gone = m[M.gone] ? seg(m[M.gone], m[M.gone] + 0.9) : 0;
  if (gone >= 1 || m[M.x] === undefined) {
    c.t = c.dur;
    return;
  }
  const tilt = m[M.tilt];
  const rise = m[M.come] ? 1 : sm(seg(0, 0.6));
  // (It's never still: it wanders about over there, and comes nearer the worse it's going for you.)
  const w = wander(st.t, tilt);
  // (Off to the one side, clear of what's written across the top of the screen. And up a slope from you it keeps lower, and then
  // stands further off, or you'd not see its face.)
  const settled = sm(seg(0, 1.5));
  m[M.low] += (p.y - m[M.low]) * (on(0) ? 1 : Math.min(1, st.dt * 1.2));
  const high = Math.max(0, m[M.y] + HOVER + TALL * 0.92 - m[M.low] - EYE - STEEP * (POST + EYE * 2));
  const sunk = Math.min(3, high);
  w.up -= sunk * settled;
  w.d -= (4 + Math.min(20, (high - sunk) / STEEP)) * settled;
  w.e = 0.7 * w.e + ASIDE * settled;
  const away = Math.hypot(p.x - m[M.x], p.z - m[M.z]) || 1;
  const [ux, uz] = [(p.x - m[M.x]) / away, (p.z - m[M.z]) / away];
  const at = { x: m[M.x] + ux * w.d + uz * w.e, y: m[M.y] + HOVER + w.up + 3 * easeIn(gone), z: m[M.z] + uz * w.d - ux * w.e };
  const yaw = Math.atan2(p.x - at.x, p.z - at.z);
  // (Close by, it's thinned: it mustn't hide who's behind it.)
  const near = Math.hypot(p.x - at.x, p.z - at.z);
  const a = rise * (1 - gone) * (near < 11 ? 0.45 : 1);
  const tint = tilt < -0.06 ? RED : GOLD;
  const j = propTo(0, 'judge', at.x, at.y, at.z, p.x, at.y, p.z, TALL, a, GOLD);
  [j.k, j.m, j.h] = [0, st.t, m[M.y]];
  j.nx = tilt;
  [j.ny, j.nz] = [m[M.inDone], m[M.inTaken]];
  // The day dims a little for it, and more the longer it's there.
  const last = s ? Math.max(0, 1 - (WEIGHING - s.t) / 3.2) : 0;
  dusk((0.26 + 0.18 * last) * a, tilt < -0.06 ? '#2a0f1c' : '#1a1838');
  const n = Math.floor(st.t * 11);
  // (What its hem burns away to.)
  if (a > 0.5 && !m[M.gone] && n !== Math.floor((st.t - st.dt) * 11)) {
    const [v, r] = [rnd(n, 71) * TAU, 0.6 + 2 * rnd(n, 72)];
    card({ tile: 'glint', x: at.x + Math.sin(v) * r, y: at.y - 0.6 + 1.4 * rnd(n, 73), z: at.z + Math.cos(v) * r, size: 0.4 + 0.5 * rnd(n, 74), grow: 0.4, life: 1.2, vy: -1.5, spin: 2, hot: 1, color: n % 3 ? tint : PALE });
  }
  // (On the ground as it is now: there may be a crater there that there wasn't when it came.)
  prop(1, 'circle', at.x, ground(at.x, at.z) + 0.15, at.z, 6 * rise, 0.8 * a, tint);
  light(at.x, at.y + TALL * 0.8, at.z, 5 * a, 28, 0.1, tilt < -0.06 ? '#ffb0a0' : PALE);
  if (m[M.gone]) {
    if (st.t - st.dt < m[M.gone]) sound('shimmer', p.x, p.z, 80, 0.7);
    return;
  }
  if (!s) return;
  // What's been done goes up out of whoever it was done to, over the fight, and down into the pan it belongs in. (It's not in
  // the pan till it gets there: that's when it drags on it.)
  const put = (i: 0 | 1, all: number, x: number, h: number, z: number) => {
    const by = all - m[M.done + i];
    if (by < 0.012 || st.t - m[M.lastDone + i] < 0.13) return;
    const slot = M.first + (m[M.next]++ % FLYING) * 8;
    // (Whatever was in that place is put in now.)
    if (m[slot + 5]) m[M.inDone + m[slot + 4]] += m[slot + 5];
    m[slot] = st.t;
    m[slot + 1] = x;
    m[slot + 2] = h;
    m[slot + 3] = z;
    m[slot + 4] = i;
    m[slot + 5] = by;
    m[slot + 6] = (rnd(m[M.next], 5) - 0.5) * 9;
    m[M.done + i] = all;
    m[M.lastDone + i] = st.t;
  };
  const hit = st.kit.foes(p.x, p.z, 26).find((u) => u.flash > 0.1);
  put(0, s.done, hit?.x ?? p.x, (hit?.y ?? p.y) + 1.4, hit?.z ?? p.z);
  put(1, s.taken, p.x, p.y + 1.4, p.z);
  for (let f = 0; f < FLYING; f++) {
    const o = M.first + f * 8;
    const by = m[o + 5];
    if (!by) continue;
    const side = m[o + 4] ? -1 : 1;
    const color = side > 0 ? GOLD : RED;
    const pan = panOf(at, TALL, yaw, side, 0, st.t, tilt);
    const big = Math.min(1, 0.25 + by * 3);
    const where = (k: number) => {
      const b = k * (0.35 + 0.65 * k);
      const arch = 4 * k * (1 - k);
      return { x: lerp(m[o + 1], pan.x, b) + uz * m[o + 6] * arch * 0.5, y: lerp(m[o + 2], pan.y, b) + arch * 3.4, z: lerp(m[o + 3], pan.z, b) - ux * m[o + 6] * arch * 0.5 };
    };
    const k = Math.min(1, (st.t - m[o]) / FLIES);
    const [from, to] = [where(Math.max(0, k - (st.dt * 1.4) / FLIES - 0.03)), where(k)];
    streak(from.x, from.y, from.z, to.x, to.y, to.z, 0.16 + 0.3 * big, 0.22, color);
    streak(from.x, from.y, from.z, to.x, to.y, to.z, 0.06 + 0.12 * big, 0.12, '#ffffff');
    if (k < 1) continue;
    // In it goes.
    m[M.inDone + (side > 0 ? 0 : 1)] += by;
    m[o + 5] = 0;
    card({ tile: 'flare', ...pan, size: 2.4 + 4 * big, grow: 1.6, life: 0.32, hot: 0.6, color });
    sparks(pan.x, pan.y, pan.z, 5 + Math.round(9 * big), 5, { life: 0.7, size: 0.26, color: PALE, fadeTo: color, gravity: 10, drag: 1 });
    if (big > 0.6) sound('chain', p.x, p.z, 80, 0.4);
  }
  // It's gone over to the other side.
  const side = Math.abs(tilt) < 0.06 ? m[M.side] : Math.sign(tilt);
  if (side !== m[M.side]) {
    if (m[M.side]) {
      ringOut(at.x, at.z, 3, 24, 0.7, { color: tint });
      card({ tile: 'flare', ...onJudge(at, TALL, yaw, 0, 1.74, -0.1), size: 8, grow: 1.5, life: 0.4, hot: 0.5, color: tint });
    }
    m[M.side] = side;
    sound('clang_big', p.x, p.z, 80, 0.45);
  }
  // The last few seconds, tolled.
  if (s.t > 9 && Math.floor(s.t) !== Math.floor(s.t - st.dt)) {
    sound('bell', p.x, p.z, 80, 0.8);
    ringOut(at.x, at.z, 2, 20 + 6 * (s.t - 9), 0.8, { color: tint });
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// The verdict. Both begin the same way: it holds out what you've done and what's been done to you, and one of them goes down.
//
// For you: the other pan bursts. It shuts its fist on the light in the one that's left, and draws it up out of there, a sword;
// salutes you with it; and comes at them, low, wings out, and through the lot of them with its edge; over your head; and there
// it is, behind you, over your shoulder, its sword in the sky, its hand held out at them. It brings it down over you. Day.
//
// Against you: everything goes out. It isn't there. You're alone, in the dark, and a feather comes down. Then it's behind you.
// Its wings come round you both, and its face down to yours. It stands up with the sword in both hands, its point over your
// head, and puts it straight down.

const EASY: Partial<Stance> = { drop: 0.04, r: [-0.34, -0.88, 0.1], l: [0.34, -0.88, 0.1], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.05] };
const CALLED: Partial<Stance> = { drop: 0.12, lean: -0.08, r: [-0.4, -0.75, 0.15], l: [0.2, 0.75, 0.62], lp: 1, rf: [-0.4, 0, -0.2], lf: [0.4, 0, 0.2], nod: -0.35 };
const LET_FALL: Partial<Stance> = { drop: 0.36, lean: 0.4, r: [-0.45, -0.7, -0.1], l: [0.1, -0.45, 0.88], lp: 1, rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.4], nod: -0.15 };
const WINDBLOWN: Partial<Stance> = { drop: 0.5, lean: 0.5, r: [-0.3, 0.2, 0.7], l: [0.35, 0.3, 0.7], rf: [-0.5, 0, -0.45], lf: [0.45, 0, 0.4], nod: 0.1 };
const LOOKING_UP: Partial<Stance> = { drop: 0.1, lean: -0.25, r: [-0.5, -0.7, -0.1], l: [0.5, -0.7, -0.1], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.1], nod: -0.7 };
const BRACED: Partial<Stance> = { drop: 0.4, lean: -0.15, r: [-0.15, 0.7, 0.6], l: [0.15, 0.75, 0.6], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.3], nod: 0.1 };
const DUCKED: Partial<Stance> = { drop: 0.62, lean: 0.55, r: [-0.45, -0.2, 0.7], l: [0.4, -0.1, 0.75], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35], nod: -0.3 };
const DOWN: Partial<Stance> = { drop: 0.72, lean: 0.8, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.5 };
/** In the dark: looking about, one way and the other. */
const HUNTED: Partial<Stance> = { drop: 0.22, lean: 0.12, twist: 0.4, r: [-0.3, -0.35, 0.65], l: [0.35, -0.3, 0.6], rf: [-0.42, 0, -0.2], lf: [0.42, 0, 0.25], nod: 0.05 };
const HUNTED2: Partial<Stance> = { ...HUNTED, twist: -0.45, nod: -0.05 };
const FROZEN: Partial<Stance> = { drop: 0.3, lean: 0.24, r: [-0.24, -0.4, 0.55], l: [0.24, -0.4, 0.55], rf: [-0.34, 0, 0], lf: [0.34, 0, 0.05], nod: 0.35 };

/** How far off it is, across the heart of it, when it begins. */
const OFF = 13.5;
/** Of a few places the lens might stand (from the heart of it: along, and across), the one with least standing between it and
 *  (`d`, `e`): the earlier ones first. */
function clearest(spots: number[][], d: number, e: number, PX: (d: number, e?: number) => number, PZ: (d: number, e?: number) => number) {
  let [best, least] = [0, Infinity];
  spots.forEach(([sd, se], i) => {
    const [ex, ez, fx, fz] = [PX(sd, se), PZ(sd, se), PX(d, e), PZ(d, e)];
    const cost = st.sim.arena.obstacles.reduce((m, o) => {
      if (o.broken) return m;
      const k = Math.max(0, Math.min(1, ((o.x - ex) * (fx - ex) + (o.z - ez) * (fz - ez)) / ((fx - ex) ** 2 + (fz - ez) ** 2)));
      const off = Math.hypot(ex + (fx - ex) * k - o.x, ez + (fz - ez) * k - o.z);
      // (Nor stood right by the lens, in the corner of the picture.)
      return m + (off < o.r + 1.5 ? o.r * (o.h ?? 2) * (1.2 - k) : 0) + (Math.hypot(ex - o.x, ez - o.z) < o.r + 7 ? 5 + (o.h ?? 2) : 0);
    }, i * 0.4);
    if (cost < least) [best, least] = [i, cost];
  });
  return best;
}
/** Its two pans, up to where one's gone down and the other's burst. `way`: 1 for you, -1 against. Says where the one that's gone
 *  down is. */
function weighed(at: { x: number; y: number; z: number }, yaw: number, way: 1 | -1, tip: number, heart: [number, number]) {
  const tint = way > 0 ? GOLD : RED;
  const { t } = st;
  const what = way > 0 ? 2 : 3;
  if (on(0)) {
    act('Idle', st.c.dur, true);
    sound('charge', ...heart, 200, 0.7);
    sound('chain', ...heart, 200, 0.6);
  }
  const pan = panOf(at, GREAT, yaw, way, what, t, 0);
  if (on(tip)) {
    sound('clang_big', ...heart, 200, 1);
    sound('boom', ...heart, 200, 0.9);
    shake(0.7);
    punch(0.6);
    card({ tile: 'flare', ...pan, size: 7, grow: 1.5, life: 0.35, hot: 0.6, color: tint });
    sparks(pan.x, pan.y, pan.z, 30, 9, { life: 0.8, size: 0.34, color: PALE, fadeTo: tint, gravity: 9, drag: 1 });
  }
  if (on(tip + 0.12)) {
    const other = panOf(at, GREAT, yaw, way > 0 ? -1 : 1, what, t, 0);
    sound('hit_spell', ...heart, 200, 1);
    sound('shimmer', ...heart, 200, 0.7);
    card({ tile: 'flare', ...other, size: 5, grow: 1.7, life: 0.25, hot: 0.8, color: way > 0 ? RED : GOLD });
    sparks(other.x, other.y, other.z, 40, 13, { life: 1, size: 0.3, color: '#ffffff', fadeTo: way > 0 ? RED : GOLD, gravity: 13, drag: 0.6 });
  }
  // (The two of them held out, close to: from under the one that's going down, and in to its face.)
  const on_ = (x: number, y: number, z: number) => onJudge(at, GREAT, yaw, x, y, z);
  const k = sm(seg(tip - 0.15, tip + 0.2));
  const e = on_(way * lerp(0.25, 0.75, k), lerp(1.2, 1, k), lerp(2.6, 2.3, k));
  const l = on_(way * lerp(0, 0.12, k), lerp(1.24, 1.2, k), 0.1);
  camAt(e.x, e.y, e.z, l.x, l.y, l.z, 8, way * 0.09 * k);
  key(3, '#fff2dc', 14);
  return pan;
}

const F = FOR;
defineMove(
  'scales.for',
  'Scales of Truth',
  () => {
    const { c, t, PX, PZ, g0, eye, tick, n } = stage();
    const me = Math.max(5, Math.hypot(c.ax - c.px, c.az - c.pz));
    const heart: [number, number] = [PX(0), PZ(0)];
    // Where it is: across from you; low, through them, and over your head; and behind you.
    const behind = t >= F.over;
    const [d0, d1] = [OFF, -me - 6];
    const dive = seg(F.fly + 0.12, F.past + 0.12);
    const plunge = sm(seg(F.fall + 0.05, F.hit));
    const d = behind ? -me - 10.5 + 2.5 * plunge * (1 - sm(seg(F.open + 0.5, F.gone))) : lerp(d0, d1, 0.3 * dive + 0.7 * dive * dive);
    const skim = sm(seg(F.fly + 0.1, F.sweep - 0.08));
    const lift = behind
      ? lerp(0.3, HOVER - 0.4, sm(seg(F.over - 0.1, F.over + 0.8))) + 1.1 * sm(seg(F.aloft - 0.3, F.fall)) - 3 * plunge * (1 - sm(seg(F.open + 0.4, F.bow))) - 1 * sm(seg(F.bow, F.gone))
      : HOVER + 0.3 * Math.sin(t * 3) * (1 - skim) + 2.2 * Math.sin(Math.PI * seg(F.fly - 0.1, F.sweep - 0.12)) - 8.4 * skim + 8 * sm(seg(F.sweep + 0.08, F.past + 0.1));
    const gj = ground(PX(Math.max(d, -me - 12)), PZ(Math.max(d, -me - 12)));
    const at = { x: PX(d), y: gj + lift, z: PZ(d) };
    const yaw = behind ? c.yaw : c.yaw + Math.PI;
    const on_ = (x: number, y: number, z: number) => onJudge(at, GREAT, yaw, x, y, z);
    const fade = 1 - sm(seg(F.gone + 0.05, F.gone + 0.42));
    const forged = easeOut(seg(F.draw + 0.2, F.drawn));
    const spent = sm(seg(F.open + 0.2, F.open + 0.8));
    const aim = behind ? 3 : -40;
    const J = propTo(0, 'judge', at.x, at.y, at.z, PX(aim), g0 - 0.6, PZ(aim), GREAT, fade, GOLD);
    [J.k, J.m, J.h] = [2, t, gj];
    J.nx = 0;
    J.nz = forged * (1 - spent);
    J.ny = 1 + 0.45 * sm(seg(F.fly, F.fly + 0.3)) + 0.9 * sm(seg(F.over + 0.3, F.aloft));

    // Night over all of it; and then the day comes back, and more than came.
    dark(lerp(0.45, 0.8, sm(seg(F.over, F.aloft))) * (1 - sm(seg(F.open, F.open + 0.3))), NIGHT);
    slow(t < F.fly ? 0.03 : t < F.past ? 0.05 : t < F.open ? 0.02 : lerp(0.25, 0.9, seg(F.open + 0.4, F.gone)));
    pose(flow(t, [[0, EASY], [F.fly, EASY], [F.fly + 0.3, BRACED], [F.sweep - 0.05, DUCKED], [F.past + 0.1, DUCKED], [F.over + 0.35, CALLED], [F.fall, CALLED], [F.hit, LET_FALL], [F.open, LET_FALL], [F.open + 0.12, WINDBLOWN], [F.open + 0.7, WINDBLOWN], [F.gone, EASY]]));
    stand(PX(-me), PZ(-me), c.yaw);
    // (While it's you that's looked at, nobody's in the way.)
    if (behind && t < F.fall + 0.03) aside();
    else if (t < F.bow) showAll();
    prop(1, 'circle', PX(d), gj + 0.15, PZ(d), 8 * (behind ? sm(seg(F.over + 0.1, F.aloft)) : 1 - skim), 0.9 * fade, GOLD);

    const pan = weighed(at, yaw, 1, F.tip, heart);
    // --- Its fist shuts on what's in the pan, and draws it up, and it's a sword.
    const fist = handOf(at, GREAT, yaw, 1, 2, t, 0);
    if (on(F.draw)) {
      sound('gather', ...heart, 200, 1);
      sound('cast_light', ...heart, 200, 1);
    }
    if (t > F.draw && t < F.drawn && tick(60)) {
      for (let i = 0; i < 4; i++) {
        const a = rnd(n, i) * TAU;
        const r = 1.6 + 1.4 * rnd(n, i + 4);
        const low = lerp(pan.y, fist.y, rnd(n, i + 8) * 0.6);
        streak(pan.x + Math.sin(a) * r, low - 1.5, pan.z + Math.cos(a) * r, fist.x, fist.y + 0.4, fist.z, 0.12 + 0.14 * rnd(n, i + 12), 0.24, i % 2 ? GOLD : '#ffffff');
      }
      sparks(fist.x, fist.y, fist.z, 4, 5, { life: 0.5, size: 0.26, color: '#ffffff', fadeTo: GOLD, gravity: 7, drag: 1 });
    }
    if (t > F.draw + 0.2 && t < F.fly) light(fist.x, fist.y + 4, fist.z, 2.2 * forged, 16, 0.08, GOLD);
    if (on(F.drawn - 0.1)) {
      sound('equip', ...heart, 200, 1);
      sound('shimmer', ...heart, 200, 1);
      card({ tile: 'glint', x: fist.x, y: fist.y + 8, z: fist.z, size: 8, grow: 1.6, life: 0.4, hot: 1, color: PALE, rot: 0.3 });
      shake(0.4);
      ringOut(PX(d0), PZ(d0), 3, 30, 0.7, { color: GOLD });
    }
    if (t > F.tip && t < F.salute) {
      const k = sm(seg(F.draw + 0.05, F.drawn));
      const e = on_(lerp(0.75, 1.15, k), lerp(1, 0.6, k), lerp(2.3, 2.1, k));
      const l = on_(lerp(0.12, 0.1, k), lerp(1.2, 1.72, k), 0.1);
      camAt(e.x, e.y, e.z, l.x, l.y, l.z, lerp(8, 16, k), lerp(0.09, -0.06, k));
      key(3, '#fff2dc', 14);
    } else if (t >= F.salute && t < F.fly) {
      const k = seg(F.salute, F.fly);
      const e = on_(lerp(0.34, 0.24, k), 1.6, lerp(1.75, 1.5, k));
      const l = on_(0.04, 1.62, 0.1);
      camAt(e.x, e.y, e.z, l.x, l.y, l.z, 0, 0);
      key(3, '#fff2dc', 12);
    }
    if (on(F.salute + 0.26)) {
      sound('clang_big', ...heart, 200, 0.6);
      card({ tile: 'glint', ...on_(0.1, 1.95, 0.5), size: 3.4, grow: 1.5, life: 0.3, hot: 1, color: PALE, rot: 0.2 });
    }

    // --- At them.
    if (on(F.fly)) {
      sound('cast_wind', ...heart, 200, 1);
      sound('dive', ...heart, 200, 1);
      shake(0.5);
    }
    if (t > F.fly + 0.1 && t < F.past) {
      lines(0.5 * skim);
      shake(0.5 * skim);
      for (let i = 0; i < 3; i++) {
        const e = (rnd(n, i) - 0.5) * 24;
        const y = gj + 1 + 7 * rnd(n, i + 3);
        streak(PX(d + 5, e), y, PZ(d + 5, e), PX(d + 13, e), y + 0.5, PZ(d + 13, e), 0.12, 0.25, i ? GOLD : '#ffffff');
      }
    }
    if (on(F.sweep - 0.1)) sound('swing_heavy', ...heart, 240, 1);
    if (on(F.sweep + 0.05)) {
      // (One line of light, through every one of them; and for a moment that's all.)
      flash(0.14);
      punch(1);
      shake(1);
      sound('clang_big', ...heart, 240, 1);
      sound('blink', ...heart, 240, 1);
      each((v) => {
        chip(v, 0.2);
        hitFx(vx(v), midY(v), vz(v), 1.8, GOLD);
      });
      streak(PX(1.5, 13), g0 + 1.7, PZ(1.5, 13), PX(-0.5, -13), g0 + 1.1, PZ(-0.5, -13), 0.5, 0.75, GOLD);
      streak(PX(1.5, 13), g0 + 1.7, PZ(1.5, 13), PX(-0.5, -13), g0 + 1.1, PZ(-0.5, -13), 0.18, 0.75, '#ffffff');
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        card({ tile: 'smoke', x: heart[0] + Math.sin(a) * 4, y: g0 + 0.8, z: heart[1] + Math.cos(a) * 4, size: 3, grow: 2.4, life: 1, smoke: true, alpha: 0.35, color: '#b8a888', vx: Math.sin(a) * 12, vz: Math.cos(a) * 12 });
      }
    }
    if (t > F.fly + 0.4 && t < F.over + 0.5 && tick(30)) for (let i = 0; i < 2; i++) feather(PX(d), at.y + 6, PZ(d), n * 2 + i);
    if (t >= F.fly && t < F.over) {
      const k = sm(seg(F.fly, F.past));
      const e = eye(-me - 5.2 + 0.8 * k, 2.6 - 1.1 * k, 1.1, 0.8);
      const up = lerp(lerp(8, 4.2, seg(F.fly, F.sweep)), 13, easeIn(seg(F.sweep + 0.1, F.past + 0.05)));
      camAt(e.x, e.y, e.z, PX(2), g0 + up, PZ(2), 18, 0.1 * k);
    }

    // --- Behind you.
    if (on(F.over)) {
      sound('boom', PX(-me), PZ(-me), 200, 1);
      sound('charge', PX(-me), PZ(-me), 200, 1);
    }
    const parted = sm(seg(F.over + 0.2, F.aloft)) * (1 - sm(seg(F.open, F.gone)));
    if (parted > 0) prop(2, 'skyhole', PX(-me - 14), g0 + 46, PZ(-me - 14), 46, 0.8 * parted, GOLD).h = parted;
    if (t > F.over + 0.4 && t < F.fall && tick(40)) {
      const h = handOf(at, GREAT, yaw, 1, 2, t, 0);
      for (let i = 0; i < 2; i++) {
        const a = rnd(n, 5 + i) * TAU;
        const r = 5 + 5 * rnd(n, 11 + i);
        const y = h.y + 12 * rnd(n, 9 + i);
        streak(h.x + Math.sin(a) * r, y - 5 + 9 * rnd(n, 6 + i), h.z + Math.cos(a) * r, h.x, y, h.z, 0.08, 0.24, i ? GOLD : '#ffffff');
      }
    }
    if (on(F.aloft)) {
      sound('shimmer', PX(-me), PZ(-me), 200, 1);
      sound('bell', PX(-me), PZ(-me), 200, 1);
      const h = handOf(at, GREAT, yaw, 1, 2, t, 0);
      card({ tile: 'glint', x: h.x, y: h.y + 15, z: h.z, size: 11, grow: 1.5, life: 0.5, hot: 1, color: PALE, rot: 0.2 });
    }
    if (behind && t < F.fall + 0.03) {
      // (You, and what's come up at your back.)
      const k = easeOut(seg(F.over, F.fall));
      const e = eye(-me + lerp(5.2, 7.6, k), lerp(2.2, 1.9, k), 0.75, 0.6);
      camAt(e.x, e.y, e.z, PX(-me - 5), g0 + lerp(4.8, 7, k), PZ(-me - 5), lerp(18, 11, k), lerp(-0.06, 0, k));
      key(3, '#fff2dc', 10);
    }

    // --- It comes down.
    if (on(F.fall)) {
      sound('swing_heavy', ...heart, 240, 1);
      sound('dive', ...heart, 240, 1);
    }
    if (t > F.fall && t < F.hit) {
      lines(0.6 * seg(F.fall, F.hit));
      shake(0.4 * seg(F.fall, F.hit));
    }
    const [from, long] = [-me + 2.2, me + 6.5];
    if (on(F.hit)) {
      impact(0.1);
      punch(1);
      shake(1);
      sound('clang_big', ...heart, 240, 1);
      sound('blink', ...heart, 240, 1);
      sparks(PX(0), g0 + 0.5, PZ(0), 40, 16, { life: 0.7, size: 0.32, color: '#ffffff', fadeTo: GOLD, gravity: 14, drag: 1 });
    }
    if (t >= F.hit && t < F.open + 0.5) {
      const run = easeOut(seg(F.hit, F.hit + 0.16));
      const w = t < F.open ? 0.24 + 0.05 * Math.sin(t * 60) : 0.24 + 1.6 * seg(F.open, F.open + 0.18) * (1 - seg(F.open + 0.18, F.open + 0.5));
      propTo(3, 'beam', PX(from), g0 + 0.7, PZ(from), PX(from + long * run), g0 + 0.7, PZ(from + long * run), w * 2, 1, GOLD).m = 2;
      light(PX(2), g0 + 2, PZ(2), 3, 18, 0.08, GOLD);
    }
    // And it opens, from before your feet on through them.
    const steps = 8;
    for (let i = 0; i < steps; i++) {
      if (!on(F.open + i * 0.05)) continue;
      const e = from + (long * (i + 0.6)) / steps;
      const [x, z] = [PX(e), PZ(e)];
      pillar(x, z, 1.5 + 0.2 * i, 34 + 14 * rnd(i, 31), 0.8, GOLD);
      heave(x, z, 2.4, 4);
      if (i % 2 === 0) card({ book: 'blast', x, y: ground(x, z) + 2.4, z, size: 7, life: 0.6, color: GOLD, hot: 0.5 });
      sparks(x, ground(x, z) + 0.5, z, 12, 15, { life: 1, size: 0.34, color: '#ffffff', fadeTo: GOLD, gravity: 16, drag: 0.6 });
      for (const side of [-1, 1]) streak(x, g0 + 0.5, z, PX(e, side * (9 + 7 * rnd(i, 33))), g0 + 1.5 + 4 * rnd(i, 34), PZ(e, side * (9 + 7 * rnd(i, 33))), 0.2, 0.3, side > 0 ? GOLD : '#ffffff');
      sound('boom', x, z, 240, 0.8);
    }
    if (on(F.open)) {
      flash(0.2);
      shake(1);
      punch(1);
      lines(0.9);
      sound('finisher', ...heart, 240, 1);
      sound('explosion', ...heart, 240, 1);
      sound('slam', ...heart, 240, 1);
      for (let i = 0; i < 3; i++) shock(...heart, 15 + 9 * i, 0.6, 0.06 * i, i % 2 ? PALE : GOLD);
      floor('crackle', ...heart, 12, 2.2, { grow: 1.1, color: GOLD });
      crater(c.ax, c.az, 5.5);
      crush(c.ax, c.az, 9);
      each((v, i) => {
        finish(v, 0.8);
        hitFx(vx(v), midY(v), vz(v), 2.6, GOLD);
        // (Away from you, all of them.)
        const a = c.yaw + Math.PI + (rnd(i, 3) - 0.5) * 1.4;
        fling(v, vx(v) + Math.sin(a) * 6, vz(v) + Math.cos(a) * 6, 10 + 5 * rnd(i, 4), 11 + 5 * rnd(i, 5));
      });
    }
    if (t > F.open && t < F.open + 0.9) {
      shake(0.55 * (1 - seg(F.open, F.open + 0.9)));
      light(PX(2), g0 + 4, PZ(2), 7 * (1 - seg(F.open, F.open + 0.9)), 40, 0.08, GOLD);
    }
    if (t >= F.open + 0.05 && t < F.gone + 0.6) {
      const f = prop(4, 'rift', heart[0], 0, heart[1], 9, 1 - sm(seg(F.gone - 0.6, F.gone + 0.5)), GOLD);
      [f.h, f.k, f.m] = [0, seg(F.open, F.open + 0.4), 0];
    }
    // Whoever it's found against is held where they are: cut once, and waiting on the rest.
    each((v, i) => {
      if (on(0)) actOn(v, 'Idle', c.dur, true);
      if (t >= F.open) return;
      const up = sm(seg(F.sweep + 0.05, F.sweep + 0.5));
      const near = Math.max(1, Math.hypot(v.hx - c.ax, v.hz - c.az) / 5.5);
      const [x, z] = [c.ax + (v.hx - c.ax) / near, c.az + (v.hz - c.az) / near];
      seize(v, x, ground(x, z) + up * (0.7 + (t < F.hit ? 0.12 * Math.sin(t * 5 + i) : 0)), z);
      v.stance = { ...REST, ...(up > 0.15 ? HUNG : t > F.fly + 0.2 ? BRACED : WARY) };
      if (i < 10) prop(6 + i, 'circle', x, ground(x, z) + 0.12, z, 1.3 * v.u.def.scale * up, 0.9, GOLD);
    });
    if (t >= F.fall + 0.03) {
      // (From the side: you, very small, and it over you; and in to the two of you as the day comes back.)
      if (c.mem[1] === undefined) c.mem[1] = clearest(SIDES, -me * 0.5 - 3, 0, (d1, e1) => PX(d1 - me * 0.5 - 3, e1), (d1, e1) => PZ(d1 - me * 0.5 - 3, e1));
      const [sd, se] = SIDES[c.mem[1]];
      const mid = -me * 0.5 - 3;
      const settle = sm(seg(F.open + 0.45, F.gone + 0.2));
      if (t > F.bow) aside();
      const b = eye(lerp(mid + sd, -me + 6.5, settle), lerp(se, Math.sign(se) * 4.2, settle), lerp(4.2, 1.5, settle), 1);
      camAt(b.x, b.y, b.z, PX(lerp(mid, -me - 4, settle)), g0 + lerp(8, 6.4, settle), PZ(lerp(mid, -me - 4, settle)), lerp(22, 20, settle));
      key(3, '#fff2dc', 12);
    }

    // --- Its sword goes to feathers; it bows its head to you; and so does the rest of it.
    if (t > F.open + 0.2 && t < F.open + 0.9 && tick(40)) {
      const k = rnd(n, 41);
      const h = handOf(at, GREAT, yaw, 1, 2, t, 0);
      for (let i = 0; i < 2; i++) feather(lerp(h.x, PX(0), k), lerp(h.y, g0, k) - 2, lerp(h.z, PZ(0), k), n * 2 + i);
    }
    if (t > F.open + 0.3 && t < F.end && tick(18)) feather(PX(-me), g0 + 7, PZ(-me), n);
    if (on(F.gone + 0.05)) {
      // (All at once, as a flock goes up.)
      sound('shimmer', ...heart, 200, 1);
      sound('cast_wind', ...heart, 200, 0.6);
      card({ tile: 'flare', ...on_(0, 1.2, 0), size: 14, grow: 1.7, life: 0.5, hot: 0.5, alpha: 0.7, color: GOLD });
      for (let i = 0; i < 46; i++) {
        const e = on_((rnd(i, 51) - 0.5) * (i % 2 ? 2.6 : 0.8), 0.2 + 1.6 * rnd(i, 52), 0);
        card({ tile: 'glint', ...e, size: 0.8 + 1.1 * rnd(i, 53), life: 0.9 + 0.5 * rnd(i, 54), vx: (e.x - at.x) * 0.5, vz: (e.z - at.z) * 0.5, vy: 3 + 9 * rnd(i, 55), spin: 2, hot: 0.8, color: i % 3 ? GOLD : PALE });
      }
    }
    if (t >= F.gone && t < F.gone + 0.8 && tick(30)) for (let i = 0; i < 2; i++) {
      const e = on_((rnd(n, i) - 0.5) * 2.4, 0.4 + rnd(n, i + 2) * 1.6, 0);
      card({ tile: 'glint', ...e, size: 1.4, life: 0.9, vy: 5, hot: 0.8, color: i ? GOLD : PALE });
    }
    if (t > F.open && t < F.gone && n % 7 === 0) motes(c.ax, c.az, 6, 2, n, GOLD, 4);
  },
  FOR.end,
  34,
  12,
  14,
);
/** Where the lens might stand to see it come down, from halfway between it and them (along, and across). */
const SIDES = [[3, 23], [3, -23], [8, 21], [8, -21], [-5, 22], [-5, -22], [14, 15], [14, -15]];
setBlast('scales.for', 17);

const G = AGAINST;
const BLOOD = '#14030a';
defineMove(
  'scales.against',
  'Scales of Truth',
  () => {
    const { c, t, PX, PZ, g0, eye, tick, n } = stage();
    const heart: [number, number] = [PX(0), PZ(0)];
    // Across from you; and then not; and then at your back, stooped over you.
    const there = t >= G.alone;
    const stoop = sm(seg(G.there + 0.3, G.face + 0.1)) * (1 - sm(seg(G.raise, G.aloft)));
    const plunge = Math.pow(seg(G.fall, G.hit), 2);
    const left = sm(seg(G.leave, G.end));
    const d = there ? lerp(lerp(-9.5, -7.2, sm(seg(G.there, G.face))), -8, sm(seg(G.raise, G.aloft))) - 5 * left : OFF;
    const gj = ground(PX(d), PZ(d));
    const lift = there ? lerp(lerp(-1.2, -5.2, stoop), 0.4, sm(seg(G.raise, G.aloft))) - 3.4 * plunge * (1 - sm(seg(G.leave, G.leave + 0.6))) + 5 * easeIn(seg(G.leave + 0.3, G.end)) : HOVER + 0.3 * Math.sin(t * 3) - 1.5 * sm(seg(G.dim, G.out));
    const at = { x: PX(d), y: gj + lift, z: PZ(d) };
    const yaw = there ? c.yaw : c.yaw + Math.PI;
    const on_ = (x: number, y: number, z: number) => onJudge(at, GREAT, yaw, x, y, z);
    const a = there ? sm(seg(G.there - 0.05, G.there + 0.3)) * (1 - sm(seg(G.gone + 0.05, G.gone + 0.42))) : 1 - sm(seg(G.out - 0.22, G.out));
    const forged = easeOut(seg(G.raise + 0.15, G.aloft - 0.1));
    if (t > G.alone && t < G.there - 0.05) {
      // (Not there.)
    } else {
      const aim = there ? 0 : -40;
      // (Its point's held over your head, trembling; and then it isn't.)
      const over = lerp(4.3 + 0.12 * Math.sin(t * 31), -0.5, plunge) - 0.5 * sm(seg(G.aloft, G.fall));
      const J = propTo(0, 'judge', at.x, at.y, at.z, PX(aim), g0 + over, PZ(aim), GREAT, a, RED);
      [J.k, J.m, J.h] = [3, t, gj];
      J.nx = 0;
      J.nz = forged * (1 - sm(seg(G.leave - 0.15, G.leave + 0.35)));
      J.ny = 0.9;
    }

    // Everything goes out; and stays out.
    dark(lerp(0.45, 0.95, sm(seg(G.dim, G.out))) * (1 - 0.12 * seg(G.open, G.open + 0.1)) * (1 - sm(seg(G.gone - 0.1, G.end))), BLOOD);
    slow(t < G.open ? 0.02 : lerp(0.12, 0.85, seg(G.leave, G.end)));
    pose(flow(t, [[0, EASY], [G.out, EASY], [G.alone + 0.25, HUNTED], [G.alone + 0.5, HUNTED2], [G.there + 0.2, FROZEN], [G.face + 0.3, FROZEN], [G.raise + 0.3, LOOKING_UP], [G.fall - 0.1, LOOKING_UP], [G.fall + 0.05, BRACED], [G.open, BRACED], [G.open + 0.1, DOWN], [G.gone + 0.4, DOWN], [G.end - 0.1, EASY]]));
    stand(PX(0), PZ(0), c.yaw);

    // (Whoever else was there, they aren't now: not till it's done.)
    if (t > G.out && t < G.gone) apart();
    weighed(at, yaw, -1, G.tip, heart);
    // --- Out it goes: its arms fall, its wings shut, and that's all there is.
    if (on(G.dim)) {
      sound('cast_dark', ...heart, 200, 1);
      sound('rumble', ...heart, 200, 0.8);
    }
    if (t > G.tip && t < G.alone) {
      const k = sm(seg(G.dim, G.alone));
      const e = on_(-lerp(0.75, 0.1, k), lerp(1, 1.35, k), lerp(2.3, 2, k));
      const l = on_(-0.12 * (1 - k), lerp(1.2, 1.4, k), 0.1);
      camAt(e.x, e.y, e.z, l.x, l.y, l.z, lerp(8, 4, k), -0.09 * (1 - k));
      key(3 * (1 - k), '#ffe0d0', 14);
    }
    if (t > G.out - 0.25 && t < G.out && tick(60)) for (let i = 0; i < 4; i++) {
      const e = on_((rnd(n, i) - 0.5) * 1.4, 0.3 + 1.5 * rnd(n, i + 4), 0.1);
      card({ tile: 'smoke', ...e, size: 2.2, grow: 1.8, life: 0.7, smoke: true, alpha: 0.6, color: '#1a0a12', vy: 2, vx: (rnd(n, i + 9) - 0.5) * 9 });
    }

    // --- You, by yourself.
    prop(5, 'circle', c.ax, g0 + 0.12, c.az, 2.8 * sm(seg(G.there, G.face)) * (1 - seg(G.open, G.open + 0.4)), 0.95, RED);
    if (t > G.alone && t < G.fall && tick(7)) feather(PX(0), g0 + 4, PZ(0), n + 300, n % 2 ? RED : '#6a1a24');
    if (on(G.alone + 0.2)) sound('chain', ...heart, 90, 0.5);
    if (t > G.out && t < G.gone) light(PX(1.6), g0 + 3.2, PZ(1.6), 1.6, 9, 0.08, '#ffb8a4');

    // --- And not.
    if (on(G.there)) {
      sound('cast_wind', ...heart, 200, 1);
      sound('boom', ...heart, 200, 1);
      shake(0.6);
      card({ tile: 'flare', ...on_(0, 1.74, -0.2), size: 13, grow: 1.5, life: 0.5, hot: 0.4, color: RED });
    }
    if (t > G.there && t < G.leave + 0.6) {
      const b = on_(0, 1.5, -0.9);
      light(b.x, b.y, b.z, 6, 26, 0.08, RED);
      const f = on_(0.2, 1.4, 1.1);
      light(f.x, f.y, f.z, 2.4, 14, 0.08, '#ff8a70');
    }
    if (on(G.face)) sound('bell', ...heart, 200, 0.8);
    if (on(G.raise + 0.1)) {
      sound('charge', ...heart, 200, 1);
      sound('equip', ...heart, 200, 0.9);
    }
    if (t > G.raise + 0.15 && t < G.aloft && tick(50)) {
      const h = handOf(at, GREAT, yaw, -1, 3, t, 0);
      for (let i = 0; i < 3; i++) {
        const w = rnd(n, 5 + i) * TAU;
        const [r, y] = [5 + 4 * rnd(n, 11 + i), h.y - 5 * rnd(n, i)];
        streak(h.x + Math.sin(w) * r, y - 2 + 6 * rnd(n, 20 + i), h.z + Math.cos(w) * r * 0.4, h.x, y, h.z, 0.07, 0.24, i ? RED : '#ffd0c4');
      }
    }
    if (on(G.aloft)) sound('shimmer', ...heart, 200, 1);
    if (t >= G.alone && t < G.raise) {
      // (From before you, low; back, and up, as what's behind you is seen for what it is; and in, as it stoops.)
      const k = sm(seg(G.there + 0.05, G.there + 0.45));
      const near = sm(seg(G.face - 0.1, G.raise));
      const e = eye(lerp(lerp(3.6, 9.2, k), 6.4, near), lerp(0.5, 0.2, k) + 1.3 * near, lerp(1.2, 1, k), 0.6);
      camAt(e.x, e.y, e.z, PX(lerp(0, -3.5, k)), g0 + lerp(lerp(1.3, 5.6, k), 3.9, near), PZ(lerp(0, -3.5, k)), lerp(0, 18, k), 0.05 * near);
      key(2.6, '#ffd8cc', 8);
    } else if (t >= G.raise && t < G.fall - 0.02) {
      // (From down there with you.)
      const k = sm(seg(G.raise, G.aloft));
      const e = eye(lerp(4.2, 4.8, k), lerp(-1.4, -1.8, k), 0.5, 0.45);
      camAt(e.x, e.y, e.z, PX(-1.5), g0 + lerp(4.8, 7.6, k), PZ(-1.5), 26, -0.09);
      key(2.6, '#ffd8cc', 8);
    } else if (t >= G.fall - 0.02) {
      if (c.mem[1] === undefined) c.mem[1] = clearest(SIDES2, -3, 0, PX, PZ);
      const [sd, se] = SIDES2[c.mem[1]];
      const settle = sm(seg(G.open + 0.5, G.gone + 0.3));
      const b = eye(lerp(sd, 4.4, settle), lerp(se, Math.sign(se) * 2.6, settle), lerp(3, 1.3, settle), 0.8);
      camAt(b.x, b.y, b.z, PX(lerp(-3, -1, settle)), g0 + lerp(5.4, 1.7, settle), PZ(lerp(-3, -1, settle)), lerp(16, 8, settle), 0.05 * (1 - settle));
      key(3, '#ffd8cc', 10);
    }

    // --- Straight down.
    if (on(G.fall)) {
      sound('swing_heavy', ...heart, 240, 1);
      sound('dive', ...heart, 240, 1);
    }
    if (on(G.hit)) {
      impact(0.12);
      punch(1);
      shake(1);
      sound('clang_big', ...heart, 240, 1);
      sound('hit_heavy', ...heart, 240, 1);
    }
    if (on(G.open)) {
      crater(c.ax, c.az, 2.6);
      smite(c.count ?? 0.15);
      flash(0.16);
      shake(1);
      punch(1);
      lines(0.8);
      for (const id of ['finisher', 'explosion', 'slam'] as const) sound(id, ...heart, 240, 1);
      sound('hurt', c.ax, c.az, 80, 1);
      pillar(c.ax, c.az, 2.4, 46, 0.9, RED);
      heave(c.ax, c.az, 3, 5);
      for (let i = 0; i < 3; i++) shock(...heart, 10 + 8 * i, 0.6, 0.06 * i, i % 2 ? '#ffb0a0' : RED);
      floor('crackle', ...heart, 9, 2.2, { grow: 1.1, color: RED });
      sparks(c.ax, g0 + 1.2, c.az, 40, 11, { life: 0.9, size: 0.32, color: PALE, fadeTo: RED, gravity: 10, drag: 1 }, true);
    }
    if (t > G.open && t < G.open + 0.8) light(PX(1), g0 + 4, PZ(1), 6 * (1 - seg(G.open, G.open + 0.8)), 34, 0.08, RED);
    if (t >= G.open && t < G.end) {
      const f = prop(4, 'rift', heart[0], 0, heart[1], 5.5, 1 - sm(seg(G.gone, G.end)), RED);
      [f.h, f.k, f.m] = [0, seg(G.open, G.open + 0.4), 0];
    }

    // --- It turns its face from you, and goes out like a coal.
    if (on(G.gone)) sound('shimmer', ...heart, 200, 0.6);
    if (t >= G.leave + 0.2 && t < G.gone + 0.6 && tick(30)) for (let i = 0; i < 3; i++) {
      const e = on_((rnd(n, i) - 0.5) * 2.2, 0.2 + rnd(n, i + 2) * 1.7, 0);
      card({ tile: 'glint', ...e, size: 0.8, life: 1.1, vy: 3, hot: 0.7, color: i ? RED : '#ffb070' });
    }
    if (t > G.open && t < G.gone && n % 9 === 0) motes(c.ax, c.az, 2, 2, n, RED, 3);
  },
  AGAINST.end,
  34,
  6,
  4,
);
/** Where the lens might stand to see it put down on you (along, and across). */
const SIDES2 = [[2, 14], [2, -14], [6, 13], [6, -13], [-3, 14.5], [-3, -14.5], [10, 8], [10, -8]];
setDuel('scales.against');
