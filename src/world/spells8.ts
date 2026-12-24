/* Scales of Truth: the judge that stands behind the fight while you're weighed, and the two ways it can end. (What's
   weighed, and what it comes to, are in scales.ts; the judge itself is in props17.ts.) */
import { act, actOn, camAt, card, crater, crush, dark, defineAct, each, easeIn, easeOut, finish, flash, fling, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, smite, sound, sparks, st, stand, streak, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, setDuel, shock } from './moves';
import { heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { onJudge, panOf } from './scales';
import { casting, floor, motes, ringOut } from './spells';
import { flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc93c';
const PALE = '#fff2c4';
const RED = '#ff4a3a';
const NIGHT = '#0c0a1c';
const TALL = 9.6;
const GREAT = 18;

/** A feather, coming down slowly. */
function feather(x: number, y: number, z: number, salt: number) {
  card({ tile: 'glint', x: x + (rnd(salt) - 0.5) * 9, y: y + rnd(salt, 1) * 6, z: z + (rnd(salt, 2) - 0.5) * 9, size: 0.5 + 0.5 * rnd(salt, 3), grow: 0.8, life: 1.8, vy: -2.2, rot: rnd(salt, 4) * TAU, hot: 0.8, color: salt % 3 ? GOLD : PALE });
}

defineAct('scalesoftruth', 3600, () => {
  const { c, p } = st;
  const m = c.mem;
  const s = p.scales;
  // m: when it began to go (0: it hasn't); how much was in each pan; when each was last seen to go in.
  if (on(0)) {
    m.push(0, 0, 0, -9, -9, 0);
    casting(1.6, 'compass');
    sound('cast_light', p.x, p.z, 80, 1);
    sound('rumble', p.x, p.z, 80, 0.7);
  }
  if (s) [m[6], m[7], m[8], m[9]] = [s.x, s.y, s.z, s.tilt];
  else if (!m[0]) m[0] = st.t;
  const gone = m[0] ? seg(m[0], m[0] + 0.9) : 0;
  if (gone >= 1 || m[6] === undefined) {
    c.t = c.dur;
    return;
  }
  const at = { x: m[6], y: m[7], z: m[8] };
  const rise = easeOut(seg(0.2, 2));
  const y = at.y - 5 * (1 - rise) + 0.25 * Math.sin(st.t * 0.9);
  const yaw = Math.atan2(p.x - at.x, p.z - at.z);
  // (Close by, it's thinned: it mustn't hide who's behind it.)
  const near = Math.hypot(p.x - at.x, p.z - at.z);
  const a = rise * (1 - gone) * (near < 11 ? 0.45 : 1);
  const j = propTo(0, 'judge', at.x, y, at.z, p.x, y, p.z, TALL, a, GOLD);
  j.h = 0.35 * rise;
  j.nx = m[9];
  prop(1, 'circle', at.x, at.y + 0.15, at.z, 5.5 * rise, 0.8 * a, GOLD);
  light(at.x, y + TALL * 0.8, at.z, 5 * a, 26, 0.1, PALE);
  if (on(0.3)) {
    card({ tile: 'column', x: at.x, y: at.y - 0.3, z: at.z, size: 9, tall: 26, life: 1.5, face: 'stand', hot: 0.5, alpha: 0.7, hold: 0.4, color: GOLD });
    ringOut(at.x, at.z, 2, 22, 0.8, { color: GOLD });
    sound('shimmer', p.x, p.z, 80, 1);
  }
  if (on(1.6)) {
    sound('clang_big', p.x, p.z, 80, 0.7);
    shake(0.35);
  }
  if (m[0]) {
    if (st.t - st.dt < m[0]) sound('shimmer', p.x, p.z, 80, 0.7);
    return;
  }
  if (!s) return;
  // What's been done goes into the pan it belongs in.
  const put = (i: 1 | 2, now: number, side: 1 | -1, x: number, h: number, z: number, color: string) => {
    if (now - m[i] < 0.02 || st.t - m[2 + i] < 0.14) return;
    const pan = panOf({ ...at, y }, TALL, yaw, side, s.tilt);
    const big = Math.min(1, (now - m[i]) * 3);
    for (let n = 0; n < 2; n++) streak(x + (rnd(n, i) - 0.5) * 0.6, h + n * 0.3, z, pan.x, pan.y, pan.z, 0.07 + 0.08 * big, 0.32, n ? '#ffffff' : color);
    card({ tile: 'flare', x: pan.x, y: pan.y, z: pan.z, size: 1.6 + 2 * big, grow: 1.5, life: 0.3, hot: 0.7, color });
    m[i] = now;
    m[2 + i] = st.t;
  };
  const hit = st.kit.foes(p.x, p.z, 26).find((u) => u.flash > 0.1);
  put(1, s.done, 1, hit?.x ?? p.x, (hit?.y ?? p.y) + 1.4, hit?.z ?? p.z, GOLD);
  put(2, s.taken, -1, p.x, p.y + 1.4, p.z, RED);
  // The beam's gone over to the other side.
  const side = Math.abs(s.tilt) < 0.06 ? m[5] : Math.sign(s.tilt);
  if (side !== m[5]) {
    m[5] = side;
    sound('clang_big', p.x, p.z, 80, 0.45);
  }
  // The last few seconds, struck like a clock.
  if (s.t > 9 && Math.floor(s.t) !== Math.floor(s.t - st.dt)) sound('block', p.x, p.z, 80, 0.7);
});

// ---------------------------------------------------------------------------------------------------------------------
// The verdict. Both begin on the scales, as the beam makes up its mind; and on its face, as the sword lights.

const V = { tip: 0.95, face: 1.55, wide: 2.6, fall: 3.55, hit: 4, gone: 5.8 };
const EASY: Partial<Stance> = { drop: 0.04, r: [-0.34, -0.88, 0.1], l: [0.34, -0.88, 0.1], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.05] };
const CALLED: Partial<Stance> = { drop: 0.12, lean: 0.1, r: [-0.4, -0.75, 0.15], l: [0.12, 0.2, 0.97], lp: 1, rf: [-0.4, 0, -0.2], lf: [0.4, 0, 0.2], nod: -0.1 };
const LET_FALL: Partial<Stance> = { drop: 0.3, lean: 0.4, r: [-0.45, -0.7, -0.1], l: [0.1, -0.45, 0.88], lp: 1, rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.4], nod: -0.15 };
const LOOKING_UP: Partial<Stance> = { drop: 0.1, lean: -0.25, r: [-0.5, -0.7, -0.1], l: [0.5, -0.7, -0.1], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.1], nod: -0.6 };
const BRACED: Partial<Stance> = { drop: 0.4, lean: -0.15, r: [-0.15, 0.7, 0.6], l: [0.15, 0.75, 0.6], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.3], nod: 0.2 };
const DOWN: Partial<Stance> = { drop: 0.72, lean: 0.8, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.5 };

/** What the two have in common: the judge, `off` past the heart of it; the two shots it opens with; and the blow's timing. */
function judged(off: number, way: 1 | -1) {
  const s = stage();
  const { t, PX, PZ, g0 } = s;
  const at = { x: PX(off), y: ground(PX(off), PZ(off)), z: PZ(off) };
  const yaw = st.c.yaw + Math.PI;
  const on_ = (x: number, y: number, z: number) => onJudge(at, GREAT, yaw, x, y, z);
  const lift = sm(seg(V.wide - 0.35, V.fall - 0.3));
  const down = easeIn(seg(V.fall, V.hit));
  const fade = 1 - sm(seg(V.gone, V.gone + 0.9));
  // (It hangs, trembling; and then it goes right down.)
  const wobble = 0.22 * Math.sin(t * 7) * (1 - 0.6 * seg(0, V.tip));
  const settled = 1 - Math.exp(-(t - V.tip) * 5) * Math.cos((t - V.tip) * 13);
  const tilt = way * (t < V.tip ? wobble * way : settled);
  const lit = sm(seg(V.face + 0.15, V.face + 0.6));
  const J = propTo(0, 'judge', at.x, at.y, at.z, PX(0), g0 - 0.5, PZ(0), GREAT, fade, GOLD);
  J.h = lerp(0.3, 1, sm(seg(V.wide, V.fall - 0.3)));
  // (Its work done, the sword goes out.)
  [J.nx, J.nz, J.k, J.m] = [tilt, lit * (1 - sm(seg(V.hit + 0.45, V.hit + 0.85))), lift, down];
  dark(0.42 * (1 - sm(seg(V.gone - 0.4, V.gone + 0.8))), NIGHT);
  slow(t < V.hit ? 0.03 : lerp(0.2, 0.8, seg(V.hit + 0.4, V.gone)));
  prop(1, 'circle', at.x, at.y + 0.15, at.z, 7, 0.9 * fade, way > 0 ? GOLD : RED);

  if (on(0)) {
    act('Idle', st.c.dur, true);
    sound('charge', PX(0), PZ(0), 200, 0.7);
  }
  if (on(V.tip)) {
    const pan = panOf(at, GREAT, yaw, way, 0.9);
    sound('clang_big', PX(0), PZ(0), 200, 1);
    sound('boom', PX(0), PZ(0), 200, 0.9);
    shake(0.5);
    card({ tile: 'flare', ...pan, size: 5, grow: 1.4, life: 0.3, hot: 0.6, color: way > 0 ? GOLD : RED });
    sparks(pan.x, pan.y, pan.z, 26, 7, { life: 0.8, size: 0.3, color: PALE, fadeTo: way > 0 ? GOLD : RED, gravity: 9, drag: 1 });
  }
  if (on(V.face + 0.15)) {
    sound('cast_light', PX(0), PZ(0), 200, 1);
    sound('shimmer', PX(0), PZ(0), 200, 1);
  }
  if (t < V.face) {
    const k = sm(seg(0, V.face));
    const e = on_(0.62 - 0.1 * k, 1.02, lerp(1.75, 1.5, k));
    const l = on_(0.45, 1.12, 0.35);
    camAt(e.x, e.y, e.z, l.x, l.y, l.z, 0, 0.04 * way * seg(V.tip, V.face));
  } else if (t < V.wide) {
    const k = sm(seg(V.face, V.wide));
    const e = on_(lerp(-0.34, -0.24, k), lerp(1.36, 1.3, k), lerp(1.05, 0.9, k));
    const l = on_(-0.04, lerp(1.6, 1.62, k), 0.05);
    camAt(e.x, e.y, e.z, l.x, l.y, l.z, 2);
  }
  // The blow itself, from its sword's side: all of the way it comes.
  if (t >= V.fall && t < V.hit + 0.85) {
    const k = seg(V.fall, V.hit + 0.85);
    // (From whichever side has less standing in the way.)
    if (st.c.mem[1] === undefined) {
      const inWay = (e: number) => st.sim.arena.obstacles.reduce((n, o) => {
        const [dx, dz] = [o.x - PX(6), o.z - PZ(6)];
        const across = (dx * Math.cos(st.c.yaw) - dz * Math.sin(st.c.yaw)) * e;
        const along = Math.abs(dx * Math.sin(st.c.yaw) + dz * Math.cos(st.c.yaw));
        return n + (!o.broken && across > 2 && across < 21 + o.r && along < o.r + 9 * (1 - across / 30) ? o.r * (o.h ?? 2) : 0);
      }, 0);
      st.c.mem[1] = inWay(-1) < inWay(1) ? -1 : 1;
    }
    const e = s.eye(lerp(4, 3, k), st.c.mem[1] * lerp(20, 18.5, k), 4.4, 1);
    camAt(e.x, e.y, e.z, PX(6), g0 + 7.2 - 1.6 * sm(seg(V.fall, V.hit)), PZ(6), 10);
    key(4, '#fff2dc', 14);
  }
  // The sword drinks the light as it goes up.
  if (t > V.wide && t < V.fall && s.tick(20)) {
    const a = rnd(s.n, 5) * TAU;
    const tip = on_(-0.35, 2.6, 0);
    streak(tip.x + Math.sin(a) * 9, tip.y + 5 * rnd(s.n, 6) - 3, tip.z + Math.cos(a) * 9, tip.x, tip.y, tip.z, 0.14, 0.25, s.n % 2 ? GOLD : '#ffffff');
  }
  if (on(V.wide)) sound('charge', PX(0), PZ(0), 200, 1);
  if (on(V.fall)) sound('swing_heavy', PX(0), PZ(0), 200, 1);
  if (t > V.hit && t < V.gone + 0.6 && s.tick(16)) feather(PX(off * 0.6), g0 + 5, PZ(off * 0.6), s.n);
  if (on(V.gone)) sound('shimmer', PX(0), PZ(0), 200, 0.8);
  if (t >= V.gone && t < V.gone + 0.8 && s.tick(24)) {
    const e = on_((rnd(s.n) - 0.5) * 1.2, rnd(s.n, 1) * 1.8, 0);
    card({ tile: 'glint', ...e, size: 1.3, life: 0.8, vy: 5, hot: 0.8, color: GOLD });
  }
  return { ...s, at, on_, lift, down, fade };
}

/** The sword coming down at (x,z), along the line of it. */
function blow(size: number) {
  const { PX, PZ, g0 } = stage();
  const { c } = st;
  impact(0.12);
  flash(0.3);
  shake(1);
  punch(1);
  lines(0.8);
  sound('finisher', c.ax, c.az, 240, 1);
  sound('explosion', c.ax, c.az, 240, 1);
  sound('slam', c.ax, c.az, 240, 1);
  pillar(c.ax, c.az, 3 * size, 42, 0.8, GOLD);
  for (let i = 0; i < 3; i++) shock(c.ax, c.az, (13 + 8 * i) * size, 0.55, 0.05 * i, i % 2 ? PALE : GOLD);
  floor('crackle', c.ax, c.az, 11 * size, 2, { grow: 1.1, color: GOLD });
  light(c.ax, g0 + 3, c.az, 6, 40 * size, 0.5, GOLD);
  for (let i = -2; i < 4; i++) heave(PX(i * 2.2 * size), PZ(i * 2.2 * size), 2.4 * size, 5);
}

const FOR = { end: 7.2 };
defineMove(
  'scales.for',
  'Scales of Truth',
  () => {
    const { t, PX, PZ, g0, eye, from, n } = judged(13.5, 1);
    const { c } = st;
    pose(flow(t, [[0, EASY], [V.wide, EASY], [V.wide + 0.35, CALLED], [V.fall, CALLED], [V.hit, LET_FALL], [V.gone - 0.4, LET_FALL], [V.gone + 0.2, EASY]]));
    stand(PX(Math.min(from, -5)), PZ(Math.min(from, -5)), c.yaw);
    showAll();
    // Whoever it's found against is held where they are, a hand's breadth off the ground.
    each((v, i) => {
      if (on(0)) actOn(v, 'Idle', c.dur, true);
      if (t >= V.hit) return;
      const up = sm(seg(V.wide - 0.2, V.wide + 0.5));
      const near = Math.max(1, Math.hypot(v.hx - c.ax, v.hz - c.az) / 5.5);
      const [x, z] = [c.ax + (v.hx - c.ax) / near, c.az + (v.hz - c.az) / near];
      seize(v, x, ground(x, z) + up * (0.7 + 0.12 * Math.sin(t * 5 + i)), z);
      v.stance = { ...REST, ...(up > 0.3 ? HUNG : WARY) };
      if (i < 10) prop(4 + i, 'circle', x, ground(x, z) + 0.12, z, 1.3 * v.u.def.scale * up, 0.9, GOLD);
    });
    if (t >= V.wide && (t < V.fall || t >= V.hit + 0.85)) {
      const k = sm(seg(V.wide, V.fall));
      const o = seg(V.hit + 0.5, FOR.end);
      const d = Math.min(from, -5);
      const e = eye(d - lerp(4.4, 3.6, k) - 1.5 * o, lerp(3.4, 2.6, k) + 2.2 * o, 1.7 + 0.9 * o, 1);
      camAt(e.x, e.y, e.z, PX(5), g0 + lerp(7.4, 6.6, k) - 1.8 * sm(seg(V.fall, V.hit + 0.1)), PZ(5), 10);
      key(4, '#fff2dc', 12);
    }
    if (on(V.wide + 0.1)) ringOut(c.ax, c.az, 2, 16, 0.6, { color: GOLD });
    if (on(V.hit)) {
      blow(1);
      crater(c.ax, c.az, 5.5);
      crush(c.ax, c.az, 9);
      each((v, i) => {
        finish(v, 1);
        hitFx(vx(v), midY(v), vz(v), 2.6, GOLD);
        const a = Math.atan2(vx(v) - c.ax, vz(v) - c.az) + (rnd(i, 3) - 0.5);
        fling(v, vx(v) + Math.sin(a) * 6, vz(v) + Math.cos(a) * 6, 9 + 4 * rnd(i, 4), 11 + 5 * rnd(i, 5));
      });
    }
    if (t > V.hit && t < V.gone && n % 7 === 0) motes(c.ax, c.az, 6, 2, n, GOLD, 4);
  },
  FOR.end,
  34,
  12,
  14,
);
setBlast('scales.for', 17);

const AGAINST = { end: 7 };
defineMove(
  'scales.against',
  'Scales of Truth',
  () => {
    const { t, PX, PZ, g0, eye, n } = judged(13.5, -1);
    const { c } = st;
    pose(flow(t, [[0, EASY], [V.wide, EASY], [V.wide + 0.4, LOOKING_UP], [V.fall - 0.15, LOOKING_UP], [V.fall + 0.05, BRACED], [V.hit, DOWN], [V.gone + 0.5, DOWN], [AGAINST.end - 0.1, EASY]]));
    stand(PX(0), PZ(0), c.yaw);
    prop(2, 'circle', c.ax, g0 + 0.12, c.az, 2.6 * sm(seg(V.wide, V.wide + 0.5)) * (1 - seg(V.hit, V.hit + 0.4)), 0.95, RED);
    if (t >= V.wide && (t < V.fall || t >= V.hit + 0.85)) {
      const k = sm(seg(V.wide, V.fall));
      const o = sm(seg(V.hit + 0.85, AGAINST.end));
      const e = t < V.fall ? eye(-lerp(7.4, 6.6, k), lerp(3.2, 2.6, k), 2.4, 1) : eye(-lerp(6.2, 6.8, o), lerp(2.8, 3.2, o), 1.9 + 0.4 * o, 0.8);
      if (t < V.fall) camAt(e.x, e.y, e.z, PX(5), g0 + lerp(6.8, 6.4, k), PZ(5), 12);
      else camAt(e.x, e.y, e.z, PX(3), g0 + lerp(3.9, 2.6, o), PZ(3), 12);
      key(4, '#fff2dc', 10);
    }
    if (on(V.hit)) {
      blow(0.7);
      crater(c.ax, c.az, 2.6);
      smite(c.count ?? 0.15);
      sparks(c.ax, g0 + 1.2, c.az, 30, 9, { life: 0.8, size: 0.3, color: PALE, fadeTo: RED, gravity: 10, drag: 1 }, true);
      sound('hurt', c.ax, c.az, 80, 1);
    }
    if (t > V.hit && t < V.gone && n % 9 === 0) motes(c.ax, c.az, 2, 2, n, RED, 3);
  },
  AGAINST.end,
  34,
  6,
  4,
);
setDuel('scales.against');
