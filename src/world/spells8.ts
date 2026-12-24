/* Scales of Truth: the judge's coming, how it stands behind the fight while you're weighed, and the two ways it can end. (What's
   weighed, and what it comes to, are in scales.ts; the judge itself is in props17.ts, and how it moves
   in judgement.ts.) */
import { act, actOn, camAt, card, crater, crush, dark, defineAct, each, easeOut, finish, flash, fling, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, smite, sound, sparks, st, stand, streak, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, setDuel, shock } from './moves';
import { heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { BEAT, RISE, V } from './judgement';
import { onJudge, panOf } from './scales';
import { casting, floor, motes, ringOut } from './spells';
import { flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc93c';
const PALE = '#fff2c4';
const RED = '#ff4a3a';
const NIGHT = '#0c0a1c';
const TALL = 10.8;
const GREAT = 18;
/** How far off the ground it hangs. */
const HOVER = 2.1;

/** A feather, coming down slowly. */
function feather(x: number, y: number, z: number, salt: number) {
  card({ tile: 'glint', x: x + (rnd(salt) - 0.5) * 9, y: y + rnd(salt, 1) * 6, z: z + (rnd(salt, 2) - 0.5) * 9, size: 0.5 + 0.5 * rnd(salt, 3), grow: 0.8, life: 1.8, vy: -2.2, rot: rnd(salt, 4) * TAU, hot: 0.8, color: salt % 3 ? GOLD : PALE });
}

// Its coming, in five shots. From behind you: night, and the clouds draw back; a star falls out of them, and lands past the
// fight like a hammer. Close to: it's wrapped in its own wings, and quite still. They're thrown open. It lets the scales
// fall from its hand, and they come up short on their chains; its eyes light. And from behind you again, how big it is.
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
    // (By where it stands: `d` toward you, `e` across.)
    const away = Math.hypot(c.px - s.x, c.pz - s.z);
    const [ux, uz] = [(c.px - s.x) / away, (c.pz - s.z) / away];
    const at = (d: number, e: number, h: number, low = 0.8) => {
      const [x, z] = [s.x + ux * d + uz * e, s.z + uz * d - ux * e];
      return { x, y: Math.max(ground(x, z) + low, g + h), z };
    };
    const yaw = Math.atan2(ux, uz);
    const fell = Math.pow(seg(R.dive, R.land), 1.6);
    // Down like a hammer; and up a little, when its wings open.
    const up = lerp(62, 0.15, fell) + (HOVER - 0.15) * sm(seg(R.burst, R.burst + 0.7)) + 0.9 * Math.sin(Math.PI * seg(R.burst, R.burst + 0.9));
    const feet = { x: s.x, y: g + up, z: s.z };
    const on_ = (x: number, y: number, z: number) => onJudge(feet, TALL, yaw, x, y, z);
    dark(0.72 * sm(seg(0, 0.6)) * (1 - 0.45 * seg(R.burst, R.burst + 0.15)) * (1 - sm(seg(R.wide, R.end))), NIGHT);
    slow(lerp(0.12, 0.03, seg(0, 0.4)));

    // --- You call it.
    pose(flow(t, [[0, EASY], [0.3, CALLED], [R.land - 0.02, CALLED], [R.land + 0.12, BRACED], [R.burst - 0.1, WINDBLOWN], [R.wide, WINDBLOWN], [R.wide + 0.6, CALLED], [R.end, EASY]]));
    if (on(0)) {
      act('Idle', c.dur, true);
      casting(1.6, 'compass');
      sound('cast_light', c.px, c.pz, 120, 1);
      sound('rumble', c.px, c.pz, 120, 0.9);
    }
    const open = sm(seg(R.open, R.open + 0.6)) * (1 - sm(seg(R.wide + 0.2, R.end)));
    if (open > 0) prop(1, 'skyhole', s.x, g + 44, s.z, 40, 0.85 * open, GOLD).h = open;
    if (on(R.open)) {
      sound('boom', s.x, s.z, 200, 0.7);
      sound('charge', c.px, c.pz, 120, 0.8);
      card({ tile: 'column', x: s.x, y: g - 0.3, z: s.z, size: 8, tall: 46, life: R.land - R.open, face: 'stand', hot: 0.4, alpha: 0.45, hold: 0.6, color: GOLD });
    }

    // --- It falls.
    if (t > R.dive) {
      const j = propTo(0, 'judge', feet.x, feet.y, feet.z, c.px, g, c.pz, TALL, 1, GOLD);
      [j.k, j.m] = [1, t];
      j.nx = 0.5 * Math.exp(-(t - R.taut) * 1.3) * Math.sin((t - R.taut) * 7) * seg(R.taut, R.taut + 0.05);
    }
    if (on(R.dive)) {
      sound('dive', s.x, s.z, 240, 1);
      sound('swing_heavy', s.x, s.z, 240, 0.8);
    }
    if (t > R.dive && t < R.land + 0.3) {
      const m = feet.y + TALL * 0.5;
      propTo(2, 'beam', s.x, m, s.z, s.x, m + 34, s.z, 5.5 * (1 - seg(R.land, R.land + 0.3)), 1, GOLD).m = 2;
      light(s.x, m, s.z, 9, 44, 0.08, PALE);
      if (t < R.land) for (let i = 0; i < 3; i++) streak(s.x + (rnd(n, i) - 0.5) * 7, m + 4 + 14 * rnd(n, i + 4), s.z + (rnd(n, i + 8) - 0.5) * 7, s.x, m, s.z, 0.2, 0.3, i ? GOLD : '#ffffff');
      shake(0.35 * fell);
    }
    if (on(R.land)) {
      crush(s.x, s.z, 6);
      flash(0.16);
      punch(1);
      shake(1);
      for (const id of ['explosion', 'slam', 'clang_big'] as const) sound(id, s.x, s.z, 240, 1);
      pillar(s.x, s.z, 3.4, 44, 0.7, GOLD);
      heave(s.x, s.z, 4.5, 6);
      for (let i = 0; i < 3; i++) shock(s.x, s.z, 12 + 9 * i, 0.6, 0.07 * i, i % 2 ? PALE : GOLD);
      floor('crackle', s.x, s.z, 13, 3, { grow: 1.1, color: GOLD });
      sparks(s.x, g + 0.5, s.z, 44, 17, { life: 1, size: 0.36, color: '#ffffff', fadeTo: GOLD, gravity: 15, drag: 0.8 }, true);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        card({ tile: 'smoke', x: s.x + Math.sin(a) * 3, y: g + 1, z: s.z + Math.cos(a) * 3, size: 4, grow: 2.6, life: 1.2 + 0.4 * rnd(i), smoke: true, alpha: 0.5, color: '#b8a888', vx: Math.sin(a) * 15, vz: Math.cos(a) * 15 });
      }
    }
    // (And everyone there turns to look at it.)
    each((v, i) => {
      if (on(R.land + 0.02 * i)) actOn(v, 'Idle', R.end - R.land, true);
      if (t > R.land + 0.02 * i) v.stance = { ...REST, ...flow(t, [[R.land, WARY], [R.land + 0.1, BRACED], [R.land + 0.7, WARY], [R.burst + 0.05, WARY], [R.burst + 0.2, WINDBLOWN], [R.wide - 0.2, WARY]]) };
    });

    // --- Its wings.
    if (t > R.land + 0.3 && t < R.burst && tick(9)) feather(s.x, g + 5, s.z, n);
    if (on(R.burst - 0.25)) sound('gather', s.x, s.z, 200, 1);
    if (on(R.burst + 0.1)) {
      for (const id of ['cast_wind', 'boom', 'finisher'] as const) sound(id, s.x, s.z, 240, 1);
      flash(0.12);
      shake(0.9);
      punch(0.8);
      lines(0.9);
      const m = on_(0, 1.1, 0);
      card({ tile: 'flare', ...m, size: 22, grow: 1.5, life: 0.45, hot: 0.5, color: GOLD });
      ringOut(s.x, s.z, 4, 46, 0.8, { color: GOLD });
      ringOut(s.x, s.z, 2, 30, 0.6, { color: PALE });
      for (let i = 0; i < 40; i++) {
        const b = on_((rnd(i, 21) - 0.5) * 2, 0.6 + rnd(i, 22) * 1.2, 0.1);
        card({ tile: 'glint', ...b, size: 0.6 + rnd(i, 23), life: 1.4 + rnd(i, 26), vx: (b.x - s.x) * 2.4, vz: (b.z - s.z) * 2.4 + (rnd(i, 24) - 0.5) * 8, vy: 5 - 7 * rnd(i, 25), hot: 0.8, color: i % 3 ? GOLD : PALE });
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        card({ tile: 'smoke', x: s.x + Math.sin(a) * 4, y: g + 0.8, z: s.z + Math.cos(a) * 4, size: 3, grow: 2.4, life: 1, smoke: true, alpha: 0.3, color: '#c8b898', vx: Math.sin(a) * 20, vz: Math.cos(a) * 20 });
      }
    }
    if (t > R.burst) {
      prop(3, 'circle', s.x, g + 0.15, s.z, 6.5 * easeOut(seg(R.burst, R.burst + 0.5)), 0.9, GOLD);
      const m = on_(0, 1.3, 0.6);
      light(m.x, m.y, m.z, 6, 34, 0.08, PALE);
      if (t < R.end - 0.6 && tick(12)) feather(s.x, g + 9, s.z, n + 400);
    }

    // --- The scales; and its eyes.
    if (on(R.drop)) sound('swing_2', s.x, s.z, 200, 0.8);
    if (on(R.taut)) {
      sound('clang_big', s.x, s.z, 240, 1);
      sound('shimmer', s.x, s.z, 240, 1);
      shake(0.45);
      const h = on_(0.49, 1.32, 0.42);
      card({ tile: 'glint', ...h, size: 5, grow: 1.6, life: 0.4, hot: 1, color: PALE, rot: 0.3 });
      for (const e of [-1, 1]) {
        const q = on_(0.49 + 0.29 * e, 0.98, 0.42);
        sparks(q.x, q.y, q.z, 14, 5, { life: 0.7, size: 0.22, color: PALE, fadeTo: GOLD, gravity: 9, drag: 1 });
      }
    }
    if (on(R.eyes)) {
      sound('clang_big', s.x, s.z, 240, 0.6);
      sound('cast_light', s.x, s.z, 240, 0.8);
      for (const e of [-1, 1]) {
        const q = on_(e * 0.045, 1.665, 0.2);
        card({ tile: 'flare', ...q, size: 0.7, grow: 1.25, life: R.wide - R.eyes + 0.1, hot: 0.9, hold: 0.7, color: GOLD });
        card({ tile: 'glint', ...q, size: 1.8, grow: 1.4, life: R.wide - R.eyes + 0.1, hot: 1, hold: 0.4, color: PALE });
      }
    }

    // --- The lens.
    if (t < R.land + 0.2) {
      const e = at(away + 4.6, 1.9, 1.1);
      const look = t < R.dive ? lerp(3, 26, sm(seg(0.1, R.dive))) : lerp(26, 3.4, easeOut(fell) * fell);
      camAt(e.x, e.y, e.z, s.x, g + look, s.z, 14, 0.03);
    } else if (t < R.drop - 0.12) {
      // (Low before it, creeping closer; and thrown back as its wings open.)
      const near = sm(seg(R.land + 0.2, R.burst));
      const back_ = easeOut(seg(R.burst + 0.06, R.burst + 0.5));
      const e = at(lerp(lerp(12.5, 10, near), 15.5, back_), lerp(lerp(4.5, 2.4, near), 1.2, back_), lerp(1.5, 1.2, back_));
      camAt(e.x, e.y, e.z, s.x, g + lerp(lerp(3.9, 4.9, near), 6.6, back_), s.z, lerp(0, 16, back_), -0.05 * (1 - near));
    } else if (t < R.wide) {
      const k = sm(seg(R.taut + 0.1, R.eyes));
      const e = on_(lerp(0.98, 0.16, k), lerp(1.12, 1.52, k), lerp(1.75, 1.15, k));
      const l = on_(lerp(0.45, 0, k), lerp(1.18, 1.64, k), lerp(0.3, 0.1, k));
      camAt(e.x, e.y, e.z, l.x, l.y, l.z, 2, 0.05 * (1 - k));
      key(2.6, '#fff2dc', 12);
    } else {
      const k = sm(seg(R.wide, R.end));
      const e = at(away + lerp(4.6, 6.6, k), lerp(2.4, -1.5, k), lerp(1.4, 3.2, k));
      camAt(e.x, e.y, e.z, s.x, g + lerp(5.8, 4, k), s.z, lerp(8, 2, k));
    }
  },
  RISE.end,
  34,
  15,
  0,
);
setBlast('scales.rise', 0);

defineAct('scalesoftruth', 3600, () => {
  const { c, p } = st;
  const m = c.mem;
  const s = p.scales;
  // m: when it began to go (0: it hasn't); how much was in each pan; when each was last seen to go in.
  if (on(0)) {
    // (The last of them: whether you've seen it come. If not, it's simply there, in a moment.)
    m.push(0, 0, 0, -9, -9, 0);
    m[10] = s?.come ? 1 : 0;
    if (!m[10]) sound('cast_light', p.x, p.z, 80, 1);
  }
  if (s) [m[6], m[7], m[8], m[9]] = [s.x, s.y, s.z, s.tilt];
  else if (!m[0]) m[0] = st.t;
  const gone = m[0] ? seg(m[0], m[0] + 0.9) : 0;
  if (gone >= 1 || m[6] === undefined) {
    c.t = c.dur;
    return;
  }
  const at = { x: m[6], y: m[7], z: m[8] };
  const rise = m[10] ? 1 : sm(seg(0, 0.6));
  // (Up on the beat of its wings, a little after it.)
  const y = at.y + HOVER + 0.4 * Math.min(1, st.t) * Math.sin(st.t * BEAT - 1.9);
  const yaw = Math.atan2(p.x - at.x, p.z - at.z);
  // (Close by, it's thinned: it mustn't hide who's behind it.)
  const near = Math.hypot(p.x - at.x, p.z - at.z);
  const a = rise * (1 - gone) * (near < 11 ? 0.45 : 1);
  const j = propTo(0, 'judge', at.x, y, at.z, p.x, at.y, p.z, TALL, a, GOLD);
  j.k = 0;
  j.m = st.t;
  j.nx = m[9];
  // (What its hem burns away to.)
  if (a > 0.5 && !m[0] && Math.floor(st.t * 9) !== Math.floor((st.t - st.dt) * 9)) {
    const n = Math.floor(st.t * 9);
    const [w, r] = [rnd(n, 71) * TAU, 0.6 + 1.5 * rnd(n, 72)];
    card({ tile: 'glint', x: at.x + Math.sin(w) * r, y: y + 0.7 + 0.8 * rnd(n, 73), z: at.z + Math.cos(w) * r, size: 0.35 + 0.4 * rnd(n, 74), grow: 0.4, life: 1.1, vy: -1.3, spin: 2, hot: 1, color: n % 3 ? GOLD : PALE });
  }
  prop(1, 'circle', at.x, at.y + 0.15, at.z, 5.5 * rise, 0.8 * a, GOLD);
  light(at.x, y + TALL * 0.8, at.z, 5 * a, 26, 0.1, PALE);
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
// The verdict, in three shots. The beam makes up its mind; what was weighed runs down out of the pan and is made into a
// sword, before its face; then, from behind you, it goes up into the sky and the sword with it, until it's as long as a
// street; and it comes down. The land's cut first. A moment after, the cut opens.

const END = 9;
/** How far off the ground it goes, and how far on the lens stands to see it come down. */
const RISES = 6.5;
/** Where the lens might stand to see the land cut (from the heart of it: along, and across), the best of them first. */
const SIDES = [[-4, 23], [-4, -23], [-11, 20], [-11, -20], [-17, 13], [-17, -13], [-20, 7], [-20, -7]];
const EASY: Partial<Stance> = { drop: 0.04, r: [-0.34, -0.88, 0.1], l: [0.34, -0.88, 0.1], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.05] };
const CALLED: Partial<Stance> = { drop: 0.12, lean: -0.08, r: [-0.4, -0.75, 0.15], l: [0.2, 0.75, 0.62], lp: 1, rf: [-0.4, 0, -0.2], lf: [0.4, 0, 0.2], nod: -0.35 };
const LET_FALL: Partial<Stance> = { drop: 0.36, lean: 0.4, r: [-0.45, -0.7, -0.1], l: [0.1, -0.45, 0.88], lp: 1, rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.4], nod: -0.15 };
const WINDBLOWN: Partial<Stance> = { drop: 0.5, lean: 0.5, r: [-0.3, 0.2, 0.7], l: [0.35, 0.3, 0.7], rf: [-0.5, 0, -0.45], lf: [0.45, 0, 0.4], nod: 0.1 };
const LOOKING_UP: Partial<Stance> = { drop: 0.1, lean: -0.25, r: [-0.5, -0.7, -0.1], l: [0.5, -0.7, -0.1], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.1], nod: -0.7 };
const BRACED: Partial<Stance> = { drop: 0.4, lean: -0.15, r: [-0.15, 0.7, 0.6], l: [0.15, 0.75, 0.6], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.3], nod: 0.1 };
const DOWN: Partial<Stance> = { drop: 0.72, lean: 0.8, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.5 };

/** What the two have in common: the judge, `off` past the heart of it, all it does, and the lens on it. `behind`: how far
 *  back from the heart of it you are; `big`: how much is broken. */
function judged(off: number, way: 1 | -1, behind: number, big: number) {
  const s = stage();
  const { t, PX, PZ, g0, eye, tick, n } = s;
  const { c } = st;
  const tint = way > 0 ? GOLD : RED;
  const heart: [number, number] = [PX(0), PZ(0)];
  // It climbs on two beats of its wings, hangs there, and comes down behind the blow.
  const climb = sm(seg(V.wide + 0.15, V.aloft));
  const plunge = sm(seg(V.fall + 0.05, V.hit));
  const beats = 0.5 * Math.sin(Math.PI * seg(V.wide + 0.1, V.wide + 0.75)) + 0.35 * Math.sin((t - V.aloft) * 2.4) * seg(V.aloft, V.aloft + 0.3) * (1 - seg(V.fall - 0.1, V.fall));
  const height = HOVER + (RISES * climb + beats) * (1 - 0.8 * plunge) * (1 - sm(seg(V.open + 0.5, V.gone)));
  const d = off - 3 * plunge * (1 - sm(seg(V.open + 0.6, V.gone)));
  const at = { x: PX(d), y: ground(PX(off), PZ(off)) + height, z: PZ(d) };
  const yaw = c.yaw + Math.PI;
  const on_ = (x: number, y: number, z: number) => onJudge(at, GREAT, yaw, x, y, z);
  const fade = 1 - sm(seg(V.gone + 0.2, V.gone + 1.1));
  // (The beam hangs, trembling; and then it goes right down.)
  const wobble = 0.22 * Math.sin(t * 7) * (1 - 0.6 * seg(0, V.tip));
  const settled = 1 - Math.exp(-(t - V.tip) * 5) * Math.cos((t - V.tip) * 13);
  const forged = easeOut(seg(V.draw + 0.35, V.drawn));
  const grown = sm(seg(V.wide + 0.55, V.aloft + 0.1));
  const spent = sm(seg(V.open + 0.25, V.open + 0.85));
  const J = propTo(0, 'judge', at.x, at.y, at.z, PX(-1.5), g0 - 0.6, PZ(-1.5), GREAT, fade, tint);
  J.nx = way * (t < V.tip ? wobble * way : settled) * (1 - sm(seg(V.gone - 0.7, V.gone)));
  J.nz = forged * (1 - spent);
  J.ny = 0.95 + 2.7 * grown;
  J.k = 2;
  J.m = t;

  // Night comes down as it goes up, and is let go when the cut opens.
  dark(lerp(0.45, 0.86, climb) * (1 - 0.45 * seg(V.open, V.open + 0.25)) * (1 - sm(seg(V.gone - 0.4, V.gone + 0.9))), way > 0 ? NIGHT : '#1a0508');
  slow(t < V.hit ? 0.03 : t < V.open ? 0.02 : lerp(0.25, 0.85, seg(V.open + 0.4, V.gone)));
  prop(1, 'circle', PX(off), ground(PX(off), PZ(off)) + 0.15, PZ(off), 7 + 5 * climb, 0.9 * fade, tint);
  // The clouds draw back from over it, and the light that comes through is what the sword's drinking.
  const parted = sm(seg(V.wide + 0.4, V.aloft));
  if (parted > 0 && fade > 0) prop(2, 'skyhole', PX(off), g0 + 44, PZ(off), 46, 0.8 * parted * fade, tint).h = parted;

  // --- The beam goes over.
  if (on(0)) {
    act('Idle', c.dur, true);
    sound('charge', ...heart, 200, 0.7);
  }
  const pan = panOf(at, GREAT, yaw, way, way * J.nx);
  if (on(V.tip)) {
    sound('clang_big', ...heart, 200, 1);
    sound('boom', ...heart, 200, 0.9);
    shake(0.5);
    card({ tile: 'flare', ...pan, size: 5, grow: 1.4, life: 0.3, hot: 0.6, color: tint });
    sparks(pan.x, pan.y, pan.z, 26, 7, { life: 0.8, size: 0.3, color: PALE, fadeTo: tint, gravity: 9, drag: 1 });
  }
  // --- And is made into a sword: ribbons of it from the pan, round before its breast, to its hand; and up.
  if (on(V.draw)) {
    sound('gather', ...heart, 200, 1);
    sound('cast_light', ...heart, 200, 1);
  }
  const fist = on_(-0.02, 1.3, 0.42);
  if (t > V.draw && t < V.drawn && tick(60)) {
    for (let i = 0; i < 3; i++) {
      const u = ((n * 0.071 + i / 3) % 1) * 0.92;
      const path = (k: number) => {
        const turn = k * 3.4 + i * 2.1;
        const wide = 1.5 * Math.sin(Math.PI * k);
        const m = on_(lerp(0.2, -0.02, k), lerp(0.95, 1.3, k), 0.45);
        const f = sm(k);
        return { x: lerp(pan.x, m.x, f) + Math.sin(turn) * wide * Math.cos(yaw), y: lerp(pan.y, fist.y, f) + Math.cos(turn) * wide, z: lerp(pan.z, m.z, f) - Math.sin(turn) * wide * Math.sin(yaw) };
      };
      const [a, b] = [path(u), path(u + 0.09)];
      streak(a.x, a.y, a.z, b.x, b.y, b.z, 0.16 + 0.12 * u, 0.3, i ? tint : '#ffffff');
    }
    sparks(fist.x, fist.y + 2.6 * forged, fist.z, 3, 4, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: tint, gravity: 7, drag: 1 });
  }
  if (t > V.draw + 0.2 && t < V.wide) light(fist.x, fist.y + 3, fist.z, 7 * forged, 22, 0.08, tint);
  if (on(V.drawn - 0.12)) {
    const tip = on_(0.02, 2.35, 0.45);
    sound('equip', ...heart, 200, 1);
    sound('shimmer', ...heart, 200, 1);
    card({ tile: 'glint', ...tip, size: 5, grow: 1.6, life: 0.4, hot: 1, color: PALE, rot: 0.3 });
    shake(0.25);
  }
  // Its eyes, alight behind the band.
  if (on(V.look)) {
    sound('clang_big', ...heart, 200, 0.7);
    for (const e of [-1, 1]) {
      const a = on_(e * 0.045, 1.665, 0.2);
      card({ tile: 'flare', ...a, size: 1, grow: 1.25, life: V.wide - V.look + 0.1, hot: 0.9, hold: 0.7, color: tint });
      card({ tile: 'glint', ...a, size: 2.6, grow: 1.4, life: V.wide - V.look + 0.1, hot: 1, hold: 0.4, color: PALE });
    }
  }

  // --- Its wings go out.
  if (on(V.wide)) {
    sound('cast_wind', ...heart, 200, 1);
    sound('boom', ...heart, 200, 1);
    shake(0.7);
    ringOut(PX(off), PZ(off), 3, 34, 0.7, { color: tint });
    for (let i = 0; i < 8; i++) card({ tile: 'smoke', x: PX(off) + Math.sin((i / 8) * TAU) * 4, y: at.y + 1, z: PZ(off) + Math.cos((i / 8) * TAU) * 4, size: 3, grow: 2.6, life: 1.1, smoke: true, alpha: 0.35, color: '#b8a888', vx: Math.sin((i / 8) * TAU) * 12, vz: Math.cos((i / 8) * TAU) * 12 });
    for (let i = 0; i < 26; i++) {
      const b = on_((rnd(i, 21) - 0.5) * 2.2, 1.2 + rnd(i, 22) * 0.8, -0.1);
      card({ tile: 'glint', ...b, size: 0.7 + rnd(i, 23), life: 1.6, vx: (b.x - at.x) * 1.4, vz: (b.z - at.z) * 1.4 + (rnd(i, 24) - 0.5) * 6, vy: 2 - 4 * rnd(i, 25), hot: 0.8, color: i % 3 ? tint : PALE });
    }
  }
  if (on(V.wide + 0.55)) sound('swing_heavy', ...heart, 200, 0.7);
  if (on(V.wide + 0.6)) sound('charge', ...heart, 200, 1);
  // The light runs up into the sword from all round, faster and faster.
  if (t > V.wide + 0.55 && t < V.coil && tick(40)) {
    for (let i = 0; i < 2; i++) {
      const a = rnd(n, 5 + i) * TAU;
      const h = on_(-0.3, 2.1 + 2.6 * grown * rnd(n, 9 + i), 0.05);
      const r = 7 + 8 * rnd(n, 11 + i);
      streak(h.x + Math.sin(a) * r, h.y - 5 + 9 * rnd(n, 6 + i), h.z + Math.cos(a) * r, h.x, h.y, h.z, 0.16, 0.24, i ? tint : '#ffffff');
    }
  }
  // Up there it's still. One bright point runs from the hilt to the end of it.
  if (on(V.coil - 0.02)) {
    sound('shimmer', ...heart, 200, 1);
    const p = on_(-0.35, 2.2, -0.1);
    card({ tile: 'glint', ...p, size: 9, grow: 1.5, life: 0.45, hot: 1, color: PALE, rot: 0.2 });
  }

  // --- It comes down.
  if (on(V.fall)) {
    sound('swing_heavy', ...heart, 240, 1);
    sound('dive', ...heart, 240, 1);
  }
  if (t > V.fall && t < V.hit) {
    lines(0.6 * seg(V.fall, V.hit));
    shake(0.4 * seg(V.fall, V.hit));
  }
  // The land's cut: a black instant, and then only a line of light, and no sound.
  const from = -behind * 0.62;
  const [far, long] = [off - 2, off - 2 - from];
  if (on(V.hit)) {
    impact(0.1);
    punch(1);
    shake(1);
    sound('clang_big', ...heart, 240, 1);
    sound('blink', ...heart, 240, 1);
    sparks(PX(from), g0 + 0.5, PZ(from), 40, 16, { life: 0.7, size: 0.32, color: '#ffffff', fadeTo: tint, gravity: 14, drag: 1 });
  }
  if (t >= V.hit && t < V.open + 0.5) {
    const run = easeOut(seg(V.hit, V.hit + 0.16));
    const w = t < V.open ? 0.24 + 0.05 * Math.sin(t * 60) : 0.24 + 1.6 * seg(V.open, V.open + 0.18) * (1 - seg(V.open + 0.18, V.open + 0.5));
    const cut = propTo(3, 'beam', PX(from), g0 + 0.7, PZ(from), PX(from + long * run), g0 + 0.7, PZ(from + long * run), w * 2, 1, tint);
    cut.m = 2;
    light(PX(2), g0 + 2, PZ(2), 3, 18, 0.08, tint);
  }
  // And it opens, from its point back to its hilt.
  const steps = 7;
  for (let i = 0; i < steps; i++) {
    if (!on(V.open + i * 0.045)) continue;
    const e = from + (long * (i + 0.3)) / steps;
    const [x, z] = [PX(e), PZ(e)];
    pillar(x, z, (2.6 - 0.15 * i) * big, 34 + 14 * rnd(i, 31), 0.75, tint);
    heave(x, z, 3 * big, 4);
    if (i % 2 === 0) card({ book: 'blast', x, y: ground(x, z) + 2.4, z, size: 8 * big, life: 0.6, color: tint, hot: 0.6 });
    sparks(x, ground(x, z) + 0.5, z, 12, 15, { life: 1, size: 0.34, color: '#ffffff', fadeTo: tint, gravity: 16, drag: 0.6 });
    for (const side of [-1, 1]) streak(x, g0 + 0.5, z, PX(e, side * (9 + 7 * rnd(i, 33)) * big), g0 + 1.5 + 4 * rnd(i, 34), PZ(e, side * (9 + 7 * rnd(i, 33)) * big), 0.2, 0.3, side > 0 ? tint : '#ffffff');
    sound('boom', x, z, 240, 0.8);
  }
  if (on(V.open)) {
    flash(0.22);
    shake(1);
    punch(1);
    lines(0.9);
    sound('finisher', ...heart, 240, 1);
    sound('explosion', ...heart, 240, 1);
    sound('slam', ...heart, 240, 1);
    for (let i = 0; i < 3; i++) shock(...heart, (15 + 9 * i) * big, 0.6, 0.06 * i, i % 2 ? PALE : tint);
    floor('crackle', ...heart, 12 * big, 2.2, { grow: 1.1, color: tint });
  }
  if (t > V.open && t < V.open + 0.9) {
    shake(0.55 * (1 - seg(V.open, V.open + 0.9)));
    light(PX(2), g0 + 4, PZ(2), 7 * (1 - seg(V.open, V.open + 0.9)), 40, 0.08, tint);
  }
  if (t >= V.open + 0.05 && t < V.gone + 0.6) {
    const f = prop(4, 'rift', heart[0], 0, heart[1], 9 * big, 1 - sm(seg(V.gone - 0.6, V.gone + 0.5)), tint);
    [f.h, f.k, f.m] = [0, seg(V.open, V.open + 0.4), 0];
  }

  // --- The sword goes to feathers; so, by and by, does the rest of it.
  if (t > V.open + 0.25 && t < V.open + 0.85 && tick(40)) {
    const k = rnd(n, 41);
    const h = on_(-0.1, 1.15, 0.5);
    for (let i = 0; i < 2; i++) feather(lerp(h.x, PX(from), k), lerp(h.y, g0, k) - 2, lerp(h.z, PZ(from), k), n * 2 + i);
  }
  if (t > V.open + 0.3 && t < V.gone + 0.6 && tick(16)) feather(PX(off * 0.4), g0 + 6, PZ(off * 0.4), n);
  if (on(V.gone)) sound('shimmer', ...heart, 200, 0.8);
  if (t >= V.gone + 0.1 && t < V.gone + 0.9 && tick(30)) {
    const e = on_((rnd(n) - 0.5) * 1.2, rnd(n, 1) * 1.8, 0);
    card({ tile: 'glint', ...e, size: 1.3, life: 0.8, vy: 5, hot: 0.8, color: tint });
  }

  // --- The lens. One look, from the scales across to the sword and up it to its face...
  if (t < V.wide) {
    const k = sm(seg(V.tip + 0.25, V.drawn));
    const u = sm(seg(V.drawn, V.wide));
    const e = on_(lerp(lerp(0.62, 0.26, k), 0.1, u), lerp(1.02, 1.36, k), lerp(lerp(1.7, 2.05, k), 1.25, u));
    const l = on_(lerp(0.45, 0.02, k), lerp(lerp(1.12, 1.5, k), 1.62, u), 0.3);
    camAt(e.x, e.y, e.z, l.x, l.y, l.z, 4 * k - 2 * u, 0.05 * way * seg(V.tip, V.draw) * (1 - k));
  } else {
    // ... another, from low behind you, looking up; carried in under it as the sword's swung out, to be there when it
    // comes down; and as it lands, one from the side, on the cut. (From wherever has least standing in the way.)
    if (c.mem[1] === undefined) {
      const cost = SIDES.map(([d, e], i) => st.sim.arena.obstacles.reduce((m, o) => {
        if (o.broken) return m;
        const [ex, ez, fx, fz] = [PX(d, e), PZ(d, e), PX(3), PZ(3)];
        const k = Math.max(0, Math.min(1, ((o.x - ex) * (fx - ex) + (o.z - ez) * (fz - ez)) / ((fx - ex) ** 2 + (fz - ez) ** 2)));
        const off_ = Math.hypot(ex + (fx - ex) * k - o.x, ez + (fz - ez) * k - o.z);
        return m + (off_ < o.r + 1.5 ? o.r * (o.h ?? 2) * (1.2 - k) : 0);
      }, i * 0.4));
      c.mem[1] = cost.indexOf(Math.min(...cost));
    }
    const [away, across] = SIDES[c.mem[1]];
    if (t < V.hit + 0.07) {
      const rise = sm(seg(V.wide, V.aloft));
      const under = sm(seg(V.aloft - 0.3, V.fall));
      const down = Math.pow(seg(V.fall + 0.1, V.hit), 2);
      const a = eye(lerp(-behind - 4.6, -behind - 5.6, rise), 3, 1.5, 0.9);
      const b = eye(behind ? -Math.max(6.8, Math.min(behind - 1.2, 9)) : -7.6, 2.2, behind ? 1.2 : 0.9, 0.7);
      camAt(lerp(a.x, b.x, under), lerp(a.y, b.y, under), lerp(a.z, b.z, under), PX(9, -1.5 * under), g0 + lerp(lerp(lerp(7.5, 14, rise), 14.5, under), 8, down), PZ(9, -1.5 * under), lerp(12, lerp(18, 24, under), rise), 0.09 * under * (1 - 2 * down));
    } else {
      // (It ends on whoever it fell on: the land and the judge over it; or you.)
      const settle = sm(seg(V.open + 0.35, END));
      const [near, bh, ld, lh] = behind ? [0.85, 6, 4.5, 6] : [0.36, 2.2, 1.6, 2.4];
      const b = eye(away * lerp(1, near, settle), across * lerp(1, near, settle), lerp(4.6, bh, settle), 1);
      camAt(b.x, b.y, b.z, PX(lerp(4.5, ld, settle)), g0 + lerp(7, lh, settle), PZ(lerp(4.5, ld, settle)), 20 - 6 * settle);
    }
    key(3.4, '#fff2dc', 12);
  }
  return { ...s, plunge };
}

defineMove(
  'scales.for',
  'Scales of Truth',
  () => {
    const back_ = Math.max(5, Math.hypot(st.c.ax - st.c.px, st.c.az - st.c.pz));
    const { t, PX, PZ, n } = judged(13.5, 1, back_, 1);
    const { c } = st;
    pose(flow(t, [[0, EASY], [V.wide, EASY], [V.wide + 0.4, CALLED], [V.fall, CALLED], [V.hit, LET_FALL], [V.open, LET_FALL], [V.open + 0.15, WINDBLOWN], [V.open + 0.8, WINDBLOWN], [V.gone, EASY]]));
    stand(PX(-back_), PZ(-back_), c.yaw);
    showAll();
    // Whoever it's found against is held where they are, a hand's breadth off the ground; and, cut, for a moment more.
    each((v, i) => {
      if (on(0)) actOn(v, 'Idle', c.dur, true);
      if (t >= V.open) return;
      const up = sm(seg(V.wide + 0.1, V.wide + 0.7));
      const near = Math.max(1, Math.hypot(v.hx - c.ax, v.hz - c.az) / 5.5);
      const [x, z] = [c.ax + (v.hx - c.ax) / near, c.az + (v.hz - c.az) / near];
      seize(v, x, ground(x, z) + up * (0.7 + (t < V.hit ? 0.12 * Math.sin(t * 5 + i) : 0)), z);
      v.stance = { ...REST, ...(up > 0.3 ? HUNG : WARY) };
      if (i < 10) prop(6 + i, 'circle', x, ground(x, z) + 0.12, z, 1.3 * v.u.def.scale * up, 0.9, GOLD);
    });
    if (on(V.open)) {
      crater(c.ax, c.az, 5.5);
      crush(c.ax, c.az, 9);
      each((v, i) => {
        finish(v, 1);
        hitFx(vx(v), midY(v), vz(v), 2.6, GOLD);
        const a = Math.atan2(vx(v) - c.ax, vz(v) - c.az) + (rnd(i, 3) - 0.5);
        fling(v, vx(v) + Math.sin(a) * 6, vz(v) + Math.cos(a) * 6, 9 + 4 * rnd(i, 4), 11 + 5 * rnd(i, 5));
      });
    }
    if (t > V.open && t < V.gone && n % 7 === 0) motes(c.ax, c.az, 6, 2, n, GOLD, 4);
  },
  END,
  34,
  12,
  14,
);
setBlast('scales.for', 17);

defineMove(
  'scales.against',
  'Scales of Truth',
  () => {
    const { t, PX, PZ, g0, n } = judged(13.5, -1, 0, 0.75);
    const { c } = st;
    pose(flow(t, [[0, EASY], [V.wide, EASY], [V.wide + 0.4, LOOKING_UP], [V.coil, LOOKING_UP], [V.fall + 0.05, BRACED], [V.open, BRACED], [V.open + 0.12, DOWN], [V.gone + 0.6, DOWN], [END - 0.1, EASY]]));
    stand(PX(0), PZ(0), c.yaw);
    prop(5, 'circle', c.ax, g0 + 0.12, c.az, 2.6 * sm(seg(V.wide, V.wide + 0.5)) * (1 - seg(V.open, V.open + 0.4)), 0.95, RED);
    if (on(V.open)) {
      crater(c.ax, c.az, 2.6);
      smite(c.count ?? 0.15);
      sparks(c.ax, g0 + 1.2, c.az, 30, 9, { life: 0.8, size: 0.3, color: PALE, fadeTo: RED, gravity: 10, drag: 1 }, true);
      sound('hurt', c.ax, c.az, 80, 1);
    }
    if (t > V.open && t < V.gone && n % 9 === 0) motes(c.ax, c.az, 2, 2, n, RED, 3);
  },
  END,
  34,
  6,
  4,
);
setDuel('scales.against');
