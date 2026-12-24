/* Scales of Truth: the judge that stands behind the fight while you're weighed, and the two ways it can end. (What's
   weighed, and what it comes to, are in scales.ts; the judge itself is in props17.ts.) */
import { act, actOn, back, camAt, card, crater, crush, dark, defineAct, each, easeOut, finish, flash, fling, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, smite, sound, sparks, st, stand, streak, vx, vz } from './cutaway';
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
// The verdict, in three shots. The beam makes up its mind; what was weighed runs down out of the pan and is made into a
// sword, before its face; then, from behind you, it goes up into the sky and the sword with it, until it's as long as a
// street; and it comes down. The land's cut first. A moment after, the cut opens.

const V = {
  tip: 0.95, // the beam goes over
  draw: 1.45, // the light leaves the pan
  drawn: 2.35, // and is a sword
  look: 2.55, // its eyes, behind the band
  wide: 3.05, // from behind you: its wings go out
  aloft: 4.25, // up in the clouds, and the sword as long as it'll be
  coil: 4.75, // drawn back; everything holds its breath
  fall: 5.1,
  hit: 5.42, // cut
  open: 5.86, // and the cut opens
  gone: 7.5,
};
const END = 9;
/** How far off the ground it goes, and how far on the lens stands to see it come down. */
const RISES = 6.5;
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
  const climb = sm(seg(V.wide + 0.1, V.aloft));
  const plunge = sm(seg(V.fall + 0.05, V.hit));
  const height = RISES * climb * (1 - 0.72 * plunge) * (1 - sm(seg(V.open + 0.5, V.gone)));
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
  J.k = sm(seg(V.draw, V.drawn)) + sm(seg(V.wide + 0.1, V.wide + 0.95)) + sm(seg(V.aloft, V.coil)) + Math.pow(seg(V.fall, V.hit), 1.5) + sm(seg(V.open + 0.55, V.gone));
  const snap = back(seg(V.wide, V.wide + 0.3));
  J.h = 0.3 + 1.5 * snap - 0.75 * Math.pow(Math.sin(Math.PI * seg(V.wide + 0.3, V.wide + 0.8)), 2) - 0.6 * Math.pow(Math.sin(Math.PI * seg(V.wide + 0.8, V.aloft + 0.1)), 2) + 0.15 * seg(V.aloft, V.coil) - 1.5 * sm(seg(V.open + 0.6, V.gone));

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
    // ... and another, from low behind you, looking up; carried round to the side as the sword's drawn back, to see it
    // all the way down. (To whichever side has less standing in the way.)
    if (c.mem[1] === undefined) {
      const inWay = (e: number) => st.sim.arena.obstacles.reduce((m, o) => {
        const [dx, dz] = [o.x - PX(3), o.z - PZ(3)];
        const across = (dx * Math.cos(c.yaw) - dz * Math.sin(c.yaw)) * e;
        const along = Math.abs(dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw));
        return m + (!o.broken && across > 2 && across < 23 + o.r && along < o.r + 9 * (1 - across / 30) ? o.r * (o.h ?? 2) : 0);
      }, 0);
      c.mem[1] = inWay(-1) < inWay(1) ? -1 : 1;
    }
    const e = c.mem[1];
    const rise = sm(seg(V.wide, V.aloft));
    const round = sm(seg(V.aloft - 0.35, V.fall));
    const settle = sm(seg(V.open + 0.35, END));
    const a = eye(lerp(-behind - 4.6, -behind - 6.4, rise), e * 3, 1.5, 0.9);
    // (It ends on whoever it fell on: the land and the judge over it; or you.)
    const [bd, bs, bh, ld, lh] = behind ? [-5.5, 19, 6, 4.5, 6] : [-4.5, 7, 2.2, 1.6, 2.4];
    const b = eye(lerp(-4, bd, settle), e * lerp(23, bs, settle), lerp(4.6, bh, settle), 1);
    camAt(lerp(a.x, b.x, round), lerp(a.y, b.y, round), lerp(a.z, b.z, round), PX(lerp(8, lerp(4.5, ld, settle), round)), g0 + lerp(lerp(7.5, 15.5, rise), lerp(lerp(11, 6, plunge), lh, settle), round), PZ(lerp(8, lerp(4.5, ld, settle), round)), lerp(12, 20, Math.max(rise, round)) - 6 * settle, -0.05 * e * round * (1 - plunge));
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
