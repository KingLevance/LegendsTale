/* Starsnow: Starfall coming in on Whiteout (see duets.ts). Nothing gets up out of the snow this time. It's the snow. (whiteout.ts leaves
   it lying, and falling; snow.ts lights it from under; props35.ts has what was coming down all along.) */
import { act, apart, aside, bareHands, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vanish, vx, vz } from './cutaway';
import { audience, roomFor } from './krampus';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { FLAT, HUNG, stage } from './moves8';
import { lord } from './snowfield';
import { type Beat, flow, type Stance } from './stance';

const GOLD = '#ffe2a0';
const PALE = '#fff8e6';
const ICE = '#9fd0ff';
const NIGHT = '#070c24';

export const SS = {
  apart: 0.4, // the star there was comes to bits
  land: 1.35, // one flake, on the end of a finger
  lit: 1.75, // and it isn't one
  all: 2.3, // nor's any of them
  fall: 3.2, // and down they all come, at once, and slowly
  down: 5.75,
  tip: 6.45, // the one on the finger's let go
  touch: 7.05,
  burst: 7.25, // and up it all goes again, and everybody with it
  gather: 8.0, // to the one place
  made: 9.35, // one star
  call: 9.95, // a hand up; and down
  blow: 11.0,
  clear: 12.2,
  end: 14.2,
};
/** How high up it is, that one; and how big. */
const OVER = 30;
const WIDE = 24;
/** How high up the highest of them is. */
const TALL = 15;

const OFFERED: Partial<Stance> = { drop: 0.04, twist: 0.2, r: [-0.1, 0.16, 0.9], rp: 0.6, l: [0.38, -0.86, 0.02], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.12 };
const GAZED: Partial<Stance> = { drop: 0.04, lean: -0.12, twist: 0.1, r: [-0.14, 0.2, 0.88], rp: 0.6, l: [0.4, -0.82, 0.06], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.12], nod: -0.5 };
const TIPPED: Partial<Stance> = { drop: 0.08, lean: 0.12, twist: 0.25, r: [-0.05, -0.04, 0.96], rp: 0.05, l: [0.42, -0.8, -0.08], rf: [-0.32, 0, 0.16], lf: [0.32, 0, -0.14], nod: 0.06 };
const COVERED: Partial<Stance> = { drop: 0.3, lean: -0.1, r: [-0.05, 0.42, 0.6], rp: 0.8, l: [0.3, 0.3, 0.6], lp: 0.8, rf: [-0.5, 0, -0.3], lf: [0.46, 0, 0.35], nod: 0.1 };
const EASED: Partial<Stance> = { drop: 0.04, lean: -0.14, r: [-0.42, -0.82, 0.08], l: [0.42, -0.82, 0.08], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: -0.6 };
/** A hand put up to it, and shut; and brought down. */
const REACHED: Partial<Stance> = { drop: 0.05, lean: -0.18, twist: -0.1, r: [-0.16, 0.97, 0.18], l: [0.42, -0.78, -0.08], rf: [-0.36, 0, 0.16], lf: [0.36, 0, -0.16], nod: -0.55 };
const PULLED: Partial<Stance> = { drop: 0.5, lean: 0.5, twist: 0.45, r: [0.2, -0.62, 0.72], l: [0.5, -0.4, -0.6], rf: [-0.5, 0, 0.45], lf: [0.5, 0, -0.45], nod: 0.05 };
/** Those in it: looking up; a hand out, to catch one; and what's that under them? */
const LOOKED: Partial<Stance> = { drop: 0.06, lean: -0.16, r: [-0.42, -0.72, 0.25], l: [0.42, -0.7, 0.25], rf: [-0.32, 0, 0.12], lf: [0.32, 0, -0.14], nod: -0.6 };
const CAUGHT_ONE: Partial<Stance> = { ...LOOKED, lean: -0.05, r: [-0.2, 0.1, 0.8], rp: 0.7, nod: -0.25 };
const UNDERFOOT: Partial<Stance> = { drop: 0.14, lean: 0.25, r: [-0.7, -0.3, 0.3], l: [0.7, -0.25, 0.35], rf: [-0.4, 0, 0.2], lf: [0.4, 0.12, -0.12], nod: 0.55 };

/**
 * Starsnow (14.2 s, after 4 s of Whiteout). The star of ice over them comes to bits, and nothing gets up. A flake comes down on the caster's finger, the way one
 * did before; and this one's warm, and it's lit. They look up. So's the next, and the next to that, all the way out: it's never been
 * snow. It stops where it is; and then it all comes down, every one of them at once, slowly; and where each goes into the snow, there's a
 * light under it. Soon there's nothing in the sky, and all of it's under everybody's feet. But for the one on the caster's finger.
 * That's let go last; and all of it goes up at once, with them in it. Up there it comes together, all of it, and it's one star. The caster puts
 * up a hand, and shuts it on that; and pulls it down.
 */
function starsnow() {
  const { c, t, sx, cz, tick, n } = stage();
  const { sim, dt } = st;
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  // (Where Whiteout has everybody: driven back, if they were near.)
  const f0 = c.victims[0];
  const boss = c.victims.some((v) => lord(v.u));
  const far = f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0;
  const D = Math.max(12.5, far, boss ? roomFor(f0) : 0);
  const [fx, fz] = [c.px + sx * D, c.pz + cz * D];
  const X = (e: number, d: number) => fx + cz * e + sx * d;
  const Z = (e: number, d: number) => fz - sx * e + cz * d;
  c.mem[1] ??= ground(fx, fz);
  const gF = c.mem[1];
  const at = (e: number, y: number, d: number, te: number, ty: number, td: number, fov = 0, roll = 0) => camAt(X(e, d), Math.max(y, ground(X(e, d), Z(e, d)) + 0.7), Z(e, d), X(te, td), ty, Z(te, td), fov, roll);
  slow(t < SS.blow ? 0.02 : t < SS.end - 0.9 ? 0.05 : 0.4);
  if (t < SS.end - 0.3) apart();
  const night = sm(seg(SS.lit, SS.all + 0.5));
  const after = sm(seg(SS.clear, SS.end - 0.3));
  dark(lerp(0.24, 0.84, night) * (1 - after), night > 0.02 ? NIGHT : '#a9bfd8');

  // ---- The snow that's lying: a light under it for every one that's come down.
  const snow = sim.snow;
  const fell1 = seg(SS.fall, SS.down);
  const run = seg(SS.touch, SS.burst);
  if (snow) {
    snow.age = 0;
    snow.deep = snow.heap = Math.min(1, Math.max(snow.deep, 0.7) + dt);
    snow.reach = Math.max(snow.reach, Math.min(90, snow.reach + 60 * dt));
    snow.fall = Math.min(snow.fall, 1 - sm(seg(SS.apart, SS.all)));
    snow.wind = [snow.wind[0] * (1 - 2 * dt), snow.wind[1] * (1 - 2 * dt)];
    snow.lit = t < SS.burst ? sm(fell1) + 1.5 * run * run : t < SS.blow ? 1.3 * (1 - easeOut(seg(SS.burst, SS.burst + 0.8))) + 0.9 * easeIn(seg(SS.call, SS.blow)) : 1.6 * (1 - easeOut(seg(SS.blow, SS.blow + 1.2)));
    if (t > SS.burst) snow.deep = 1 - 0.2 * seg(SS.burst, SS.burst + 0.3) - 0.3 * seg(SS.blow, SS.blow + 0.3);
  }

  // ---- The one on the finger.
  const cg = st.p.y;
  const [hx, hy, hz] = [c.px - cz * 0.1 + sx * 0.72, up(0.66) - 0.24, c.pz + sx * 0.1 + cz * 0.72];
  const gone = seg(SS.tip, SS.touch);
  const [TX, TZ] = [c.px + sx * 1.5, c.pz + cz * 1.5];
  const tg = ground(TX, TZ);
  if (t > SS.apart + 0.3 && t < SS.touch + 0.05) {
    const k = seg(SS.apart + 0.3, SS.land);
    const sway = 0.28 * Math.sin(t * 5) * (1 - k);
    const lit = sm(seg(SS.lit, SS.lit + 0.35));
    let [x, y, z] = [hx + cz * sway, hy + 0.17 + 1.1 * (1 - easeOut(k)), hz - sx * sway];
    if (gone > 0) {
      const w = 0.12 * Math.sin(gone * 9) * gone;
      [x, y, z] = [lerp(hx + sx * 0.1, TX, easeOut(gone)) + cz * w, lerp(y, tg + 0.06, gone * gone * 0.4 + gone * 0.6), lerp(hz + cz * 0.1, TZ, easeOut(gone)) - sx * w];
    }
    if (lit < 1) {
      const f = prop(1, 'snowstar', x, y, z, 0.13, 1 - lit, '#f4faff');
      [f.h, f.k, f.m, f.ny] = [2, 0, t * 1.1, 0.5];
    }
    if (lit > 0) {
      const s = 0.85 + 0.15 * Math.sin(t * 7);
      card({ tile: 'glint', x, y, z, size: 0.62 * lit * s, life: 0.05, hot: 1, color: PALE });
      card({ tile: 'light', x, y, z, size: 0.4 * lit * s, life: 0.05, hot: 0.4, alpha: 0.35, color: GOLD });
      light(x, y + 0.1, z, 2.2 * lit * s, 6, 0.08, GOLD);
      if (tick(16)) sparks(x, y, z, 1, 0.4, { life: 0.7, size: 0.05, color: '#ffffff', fadeTo: GOLD, gravity: 0.4, drag: 1 });
    }
  }
  if (on(SS.land)) sound('cast_ice', c.px, c.pz, 70, 0.5);
  if (on(SS.lit)) {
    sound('shimmer', c.px, c.pz, 120, 1);
    sparks(hx, hy + 0.17, hz, 12, 1.4, { life: 0.8, size: 0.07, color: '#ffffff', fadeTo: GOLD, drag: 1.5 });
  }

  // ---- The star that isn't going to be anything.
  if (t < SS.apart + 0.12) {
    const k = seg(0, SS.apart);
    const f = prop(2, 'snowstar', X(0, 6), gF + 11, Z(0, 6), 4.2 * (1 + 0.12 * k + 1.2 * easeIn(seg(SS.apart, SS.apart + 0.12))), 1 - seg(SS.apart, SS.apart + 0.12), '#f4faff');
    [f.h, f.k, f.m, f.ny] = [boss ? 4 : 3, 6, 4.05 * 0.35 + t * 0.35, 0.4 + 0.6 * k];
  }
  if (on(SS.apart)) {
    crush(fx, fz, 7);
    sound('cast_ice', fx, fz, 160, 1);
    sound('cast_wind', fx, fz, 160, 0.6);
    for (let i = 0; i < 3; i++) sparks(X(0, 6), gF + 11, Z(0, 6), 40, 7 + 4 * i, { life: 2.2, size: 0.22, color: '#ffffff', fadeTo: ICE, gravity: 2, drag: 1.4 });
  }

  // ---- All the rest.
  {
    const show = sm(seg(SS.apart, SS.all - 0.3)) * (1 - seg(SS.made, SS.made + 0.1));
    const w = propTo(0, 'starflakes', fx, gF - 0.4, fz, c.px, 0, c.pz, 46, show, GOLD);
    w.h = TALL;
    w.m = seg(SS.all, SS.all + 1.05);
    w.k = t < SS.fall ? -0.9 * (1 - easeOut(seg(SS.apart, SS.all + 0.4))) : TALL * 1.03 * lerp(easeIn(fell1), fell1, 0.6);
    // (Up, and slower and slower, till it's pulled in.)
    w.nx = t > SS.burst ? 1.15 * easeOut(seg(SS.burst, SS.burst + 1.5)) + 0.001 : 0;
    w.ny = seg(SS.gather, SS.made);
    if (w.ny > 0) {
      // (To where it's being made.)
      const off = sm(seg(SS.gather, SS.made + 0.3));
      [w.tx, w.ty, w.tz] = [X(-7 * off, 5 * off), gF + OVER, Z(-7 * off, 5 * off)];
    }
  }
  // ---- What they make.
  const made = sm(seg(SS.gather + 0.35, SS.made + 0.15));
  const drop = easeIn(seg(SS.call + 0.12, SS.blow));
  const aside1 = sm(seg(SS.gather, SS.made + 0.3)) * (1 - drop);
  const [SX, SY, SZ] = [X(-7 * aside1, 5 * aside1), gF + lerp(OVER, 1.5, drop), Z(-7 * aside1, 5 * aside1)];
  if (t > SS.gather + 0.35 && t < SS.blow + 0.25) {
    const beat = 1 + 0.05 * Math.sin(t * 9) + 0.35 * (1 - easeOut(seg(SS.made, SS.made + 0.4))) * (t > SS.made ? 1 : 0);
    const s = propTo(33, 'greatstar', SX, SY, SZ, X(-16, 16), gF + 74, Z(-16, 16), WIDE * (0.25 + 0.75 * made) * (1 + 0.25 * drop) * beat, 1 - seg(SS.blow, SS.blow + 0.25), GOLD);
    [s.h, s.k, s.m, s.nx] = [0.3 + 0.7 * made, 0.35 * made + 0.9 * drop, 0.25 * t + 2.2 * drop, 0.75 * seg(SS.call + 0.12, SS.call + 0.6)];
    light(SX, SY - 4, SZ, 16 * made + 16 * drop, 90, 0.08, PALE);
    if (t > SS.call && tick(40)) for (let i = 0; i < 3; i++) sparks(SX + (rnd(n, i) - 0.5) * 9, SY + 4, SZ + (rnd(n, i + 4) - 0.5) * 9, 3, 5, { life: 1.1, size: 0.6, color: '#ffffff', fadeTo: i % 2 ? GOLD : ICE, gravity: -3, drag: 0.6 });
  }
  if (on(SS.gather)) {
    sound('gather', fx, fz, 220, 1);
    sound('charge', fx, fz, 220, 0.8);
  }
  if (on(SS.made)) {
    flash(0.45);
    punch(0.7);
    shake(0.9);
    sound('cast_light', fx, fz, 220, 1);
    sound('shimmer', fx, fz, 220, 1);
    for (let i = 0; i < 3; i++) sparks(SX, SY, SZ, 34, 16 + 6 * i, { life: 1.6, size: 0.6, color: '#ffffff', fadeTo: i % 2 ? GOLD : ICE, gravity: 1, drag: 0.9 });
  }
  if (on(SS.call + 0.12)) {
    sound('dive', fx, fz, 220, 1);
    sound('rumble', fx, fz, 220, 1);
  }
  if (t > SS.call + 0.12 && t < SS.blow) shake(0.2 + 0.7 * drop);
  if (on(SS.all)) sound('gather', fx, fz, 200, 0.9);
  for (let i = 0; i < 5; i++) if (on(SS.all + 0.18 * i)) sound('shimmer', X(0, -8 + 8 * i), Z(0, -8 + 8 * i), 200, 0.7 - 0.08 * i);
  if (on(SS.fall)) sound('rumble', fx, fz, 200, 0.4);
  if (t > SS.fall + 0.5 && t < SS.down && tick(9)) sound(n % 4 ? 'tap' : 'cast_ice', X(20 * (rnd(n, 1) - 0.5), 0), Z(20 * (rnd(n, 1) - 0.5), 0), 90, 0.16);
  if (t > SS.fall + 0.6 && t < SS.burst && (t < SS.down + 0.45 || t > SS.tip + 0.4)) for (let i = 0; i < 3; i++) {
    // (They're lit by it, from underneath.)
    const a = i * 2.1 + 0.5;
    const k = sm(seg(SS.fall + 0.6, SS.down));
    light(X(Math.sin(a) * 4.5, Math.cos(a) * 4.5), gF + 0.3, Z(Math.sin(a) * 4.5, Math.cos(a) * 4.5), (3.4 + 6 * run) * k, 13, 0.08, i % 2 ? ICE : GOLD);
  }

  // Lines from one to the next of them, the way there are on a chart.
  const N = 15;
  if (t > SS.fall + 1.9 && t < SS.burst) {
    const star = (i: number): [number, number] => {
      const a = i * 2.7 + 0.4 * rnd(i, 31);
      const r = 5 + 8.5 * rnd(i, 32);
      return [X(Math.sin(a) * r, Math.cos(a) * r), Z(Math.sin(a) * r, Math.cos(a) * r)];
    };
    for (let i = 0; i < N; i++) {
      const k = easeOut(seg(SS.fall + 1.9 + 0.06 * i, SS.fall + 2.2 + 0.06 * i));
      if (k <= 0) continue;
      const [[x, z], [x2, z2]] = [star(i), star(i + 1)];
      const [ex, ez] = [lerp(x, x2, k), lerp(z, z2, k)];
      // (Bent over the land in between.)
      const m = [(x + ex) / 2, (z + ez) / 2];
      [[x, z, m[0], m[1]], [m[0], m[1], ex, ez]].forEach(([a, b, d, e], j) => {
        const w = propTo(3 + i * 2 + j, 'wire', a, ground(a, b) + 0.3, b, d, ground(d, e) + 0.3, e, 0.13 + 0.12 * run, 0.85, PALE);
        Object.assign(w, { h: 0, k: 0.25, m: 0, nx: i, nz: 1, ny: 0 });
      });
      if (tick(20)) card({ tile: 'glint', x, y: ground(x, z) + 0.32, z, size: 1.5 + 0.4 * Math.sin(t * 5 + i), life: 0.07, hot: 1, color: i % 2 ? PALE : ICE });
    }
  }

  // ---- The caster.
  stand(c.px, c.pz, c.yaw);
  const line: Beat[] = [[0, OFFERED], [SS.lit + 0.1, OFFERED], [SS.all - 0.05, GAZED], [SS.down + 0.3, GAZED], [SS.down + 0.7, OFFERED], [SS.tip - 0.12, OFFERED], [SS.tip + 0.1, TIPPED], [SS.burst, TIPPED], [SS.burst + 0.18, COVERED], [SS.gather, COVERED], [SS.gather + 0.5, GAZED], [SS.made + 0.1, GAZED], [SS.made + 0.45, REACHED], [SS.call, REACHED], [SS.call + 0.22, PULLED], [SS.clear - 0.1, PULLED], [SS.clear + 0.6, EASED]];
  pose(flow(t, line));
  if (on(0)) act('Idle', SS.end, true);

  // ---- Those in it.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= SS.blow) {
      fell(v, SS.blow, 5, 1);
      return;
    }
    if (t > SS.burst + 0.03) {
      // Up with it, all of them, and left hanging there; and it's between them and the sky.
      const k = easeOut(seg(SS.burst, SS.burst + 1));
      const a = i * 2.4 + 0.6 + 0.35 * (t - SS.burst);
      const r = i ? Math.min(7, 2 * Math.sqrt(i) + 0.6) : 0;
      const [x, z] = [X(Math.cos(a) * r, Math.sin(a) * r), Z(Math.cos(a) * r, Math.sin(a) * r)];
      const s = v.u.def.scale;
      const high = (i ? 7.5 + 4 * rnd(i, 41) : 8.5) + 0.3 * Math.sin(t * 1.8 + i) - (i ? 6 : 6.5) * easeIn(seg(SS.blow - 0.2, SS.blow));
      seize(v, x, gF + high * k, z, 1 - 0.25 * Math.max(0, Math.min(1, s - 1.6)));
      v.y = gF + high * k;
      v.u.yaw = c.yaw + Math.PI + 0.9 * Math.sin(i * 2.3 + t * 0.5);
      v.roll = 0.35 * Math.sin(i * 2.1 + t);
      v.stance = flow(t, [[0, t > SS.call + 0.4 ? { ...HUNG, ...FLAT, hang: 1 } : HUNG]]);
      return;
    }
    let [x, z] = [v.hx + sx * (D - far), v.hz + cz * (D - far)];
    if (boss && i) {
      const [e, d] = audience(i, c.victims.length, f0);
      [x, z] = [X(e, d), Z(e, d)];
    }
    seize(v, x, ground(x, z), z);
    v.u.yaw = Math.atan2(c.px - x, c.pz - z) + 0.7 * Math.sin(i * 2.1);
    const o = 0.3 * rnd(i, 5);
    const hop = 0.5 + 0.5 * Math.sin(t * 5 + i * 2);
    v.stance = flow(t, [[0, LOOKED], [SS.fall + 0.8 + o, LOOKED], [SS.fall + 1.1 + o, i % 3 === 0 ? CAUGHT_ONE : LOOKED], [SS.fall + 1.6 + o, i % 3 === 0 ? CAUGHT_ONE : LOOKED], [SS.fall + 1.9 + o, UNDERFOOT]]);
    if (t > SS.fall + 1.8 + o) v.stance.lf = [0.4, 0.16 * hop, -0.12];
    v.look = 0.5 * Math.sin(t * 1.5 + i * 1.9);
  });

  // ---- And the last of it.
  if (on(SS.tip)) sound('dive', c.px, c.pz, 60, 0.3);
  if (on(SS.touch)) {
    sound('shimmer', c.px, c.pz, 200, 1);
    sound('charge', fx, fz, 200, 1);
    shock(TX, TZ, 60, 0.45, 0, GOLD);
    sparks(TX, tg + 0.1, TZ, 20, 3, { life: 0.6, size: 0.1, color: '#ffffff', fadeTo: GOLD, gravity: 4, drag: 1 });
  }
  if (run > 0 && run < 1) shake(0.5 * run);
  if (on(SS.burst)) {
    flash(0.7);
    punch(1);
    shake(1.4);
    crush(fx, fz, 8);
    each((v, i) => {
      chip(v, 0.12);
      hitFx(v.hx, midY(v), v.hz, 2.2 * v.u.def.scale, i % 2 ? GOLD : ICE);
    });
    shock(fx, fz, 50, 1, 0, PALE);
    light(fx, gF + 4, fz, 18, 60, 0.7, PALE);
    sound('explosion', fx, fz, 200, 0.7);
    sound('cast_light', fx, fz, 200, 1);
  }
  if (on(SS.blow)) {
    frame(0.09, '#fffaf0');
    impact(0.2);
    flash(1);
    punch(1.7);
    shake(2.3);
    lines(1);
    crush(fx, fz, 15);
    crater(fx, fz, 9);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? GOLD : ICE);
      fling(v, fx, fz, 4 + (i % 3) * 2, 17 + (i % 2) * 4, 0.15);
    });
    card({ tile: 'column', x: fx, y: gF, z: fz, size: 26, tall: 4, life: 0.6, face: 'stand', hot: 1, hold: 0.4, color: GOLD, body: 0.5 });
    card({ tile: 'flare', x: fx, y: gF + 3, z: fz, size: 46, grow: 1.4, life: 0.5, hot: 1, color: '#ffffff' });
    shock(fx, fz, 90, 1.2, 0, PALE);
    shock(fx, fz, 50, 1.2, 0.1, ICE, 'ripples');
    light(fx, gF + 5, fz, 18, 90, 0.9, PALE);
    for (let i = 0; i < 5; i++) sparks(X(5 * Math.cos(i * 1.3), 5 * Math.sin(i * 1.3)), gF + 0.6, Z(5 * Math.cos(i * 1.3), 5 * Math.sin(i * 1.3)), 34, 22, { life: 1.5, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? GOLD : ICE, gravity: 7, drag: 0.5 });
    sound('explosion', fx, fz, 220, 1);
    sound('finisher', fx, fz, 220, 1);
    sound('cast_light', fx, fz, 220, 1);
  }
  for (let i = 0; i < 26; i++) {
    // (Up out of it, wherever one went in.)
    const s = SS.burst + (i < 6 ? 0 : 0.018 * i);
    if (!on(s)) continue;
    const a = i * 2.4;
    const r = i ? 2.4 * Math.sqrt(i) + 1 : 0;
    const [x, z] = [X(Math.sin(a) * r, Math.cos(a) * r), Z(Math.sin(a) * r, Math.cos(a) * r)];
    card({ tile: 'column', x, y: ground(x, z) - 0.3, z, size: (i ? 1.6 + 1.6 * rnd(i, 8) : 7), tall: i ? 9 : 5, life: 0.55 + 0.35 * rnd(i, 9), face: 'stand', hot: 0.9, hold: 0.35, color: [GOLD, ICE, '#ffc0dc'][i % 3], body: 0.35 });
    if (i % 4 === 0) shock(x, z, 7, 0.4, 0, PALE);
  }
  if (on(SS.blow)) for (let i = 0; i < 12; i++) {
    // (Six points to it, where it's gone in.)
    const a = (i / 6) * Math.PI;
    const r = i % 2 ? 11 : 19;
    const [x, z] = [X(Math.sin(a) * r, Math.cos(a) * r), Z(Math.sin(a) * r, Math.cos(a) * r)];
    card({ tile: 'column', x, y: ground(x, z) - 0.3, z, size: 4, tall: 7, life: 0.7, delay: 0.03 + 0.05 * (i % 2 ? 0 : 1), face: 'stand', hot: 1, hold: 0.35, color: [GOLD, ICE, '#ffc0dc'][i % 3], body: 0.35 });
  }
  if (t > SS.blow && t < SS.blow + 3) for (let i = 0; i < 2; i++) {
    const w = prop(35 + i, 'snowburst', fx, gF - 0.3, fz, [26, 19][i], 0.6 * (1 - seg(SS.blow + 0.9, SS.blow + 1.9)), '#f4faff');
    [w.h, w.k, w.m] = [t - SS.blow, i ? 0.95 : 0.15, i + 2];
  }

  // ---- The shots.
  if (t < SS.apart + 0.45) {
    const k = sm(seg(0, SS.apart + 0.45));
    showAll();
    at(-2.3, gF + 1.6, -Math.min(D - 2, 10.5) + 0.8, 0, gF + lerp(6, 6.6, k), 2, 20, 0.03);
  } else if (t < SS.all) {
    // One flake, on the end of a finger.
    const k = sm(seg(SS.apart + 0.45, SS.all));
    aside();
    camAt(c.px + cz * lerp(1.2, 0.9, k) + sx * lerp(2.05, 1.7, k), up(0.74), c.pz - sx * lerp(1.2, 0.9, k) + cz * lerp(2.05, 1.7, k), c.px - cz * 0.05 + sx * 0.5, up(0.74), c.pz + sx * 0.05 + cz * 0.5, -10);
    key(2.6, lerp(0, 1, night) > 0.4 ? '#ffe8bc' : '#eaf4ff', 6);
  } else if (t < SS.fall - 0.05) {
    // And out over their shoulder: all of them.
    const k = easeOut(seg(SS.all, SS.fall));
    showAll();
    at(lerp(1.4, 3.4, k), cg + lerp(1.9, 3.1, k), -D - lerp(2.4, 6.4, k), 0, gF + lerp(3, 5.4, k), 0, lerp(8, 20, k), 0.02);
    key(3, '#dfe8ff', 9);
  } else if (t < SS.fall + 1.35) {
    // Down among those it's coming down on.
    const k = seg(SS.fall - 0.05, SS.fall + 1.35);
    showAll();
    at(5.8 - 1.2 * k, gF + 0.9, -7.4 + 0.5 * k, -0.6, gF + lerp(4.6, 2.7, sm(k)), 0.5, 18, -0.03);
    key(3.5, '#dfe8ff', 14);
  } else if (t < SS.fall + 1.95) {
    // It's under them.
    const k = seg(SS.fall + 1.35, SS.fall + 1.95);
    showAll();
    at(-4.6 + 0.5 * k, gF + 2.7, -5 + 0.6 * k, 0.5, gF + 0.5, 0.6, 12, 0.04);
  } else if (t < SS.down + 0.1) {
    // From where the sky was.
    const k = sm(seg(SS.fall + 1.95, SS.down + 0.1));
    showAll();
    at(3, gF + 22 + 5 * k, -13 - 2 * k, 0, gF, 0.6, 22, 0.1 - 0.14 * k);
  } else if (t < SS.tip + 0.3) {
    // All but one.
    const k = sm(seg(SS.down + 0.1, SS.tip + 0.3));
    aside();
    camAt(c.px - cz * lerp(1.15, 1.0, k) + sx * lerp(1.95, 1.75, k), up(0.7), c.pz + sx * lerp(1.15, 1.0, k) + cz * lerp(1.95, 1.75, k), c.px - cz * 0.08 + sx * 0.52, up(0.72 - 0.06 * k), c.pz + sx * 0.08 + cz * 0.52, -10);
    key(5, '#ffe8bc', 7);
  } else if (t < SS.burst) {
    // Down, and down; and them, behind it.
    const k = sm(seg(SS.tip + 0.3, SS.burst));
    showAll();
    vanish(); // (they'd have an elbow in it)
    const [x, z] = [TX - sx * 1.35 - cz * 1.35, TZ - cz * 1.35 + sx * 1.35];
    camAt(x, Math.max(ground(x, z), tg) + 0.5, z, TX + sx * 3, tg + lerp(0.75, 0.5, k), TZ + cz * 3, 8, -0.03);
  } else if (t < SS.gather) {
    // Up they go, and the camera with them.
    const k = easeOut(seg(SS.burst, SS.gather));
    showAll();
    at(-6 - 2 * k, gF + 1.2 + 1.5 * k, -10 - 2 * k, 0, gF + lerp(3, 12, k), 0.5, 26, 0.05);
  } else if (t < SS.made + 0.15) {
    // From among them: what it's all going to.
    const k = sm(seg(SS.gather, SS.made + 0.15));
    showAll();
    at(3.5 + 1.5 * k, gF + 2.4, -13 - 2 * k, -4.5 * k, gF + lerp(15, 21, k), 1 + 2 * k, 32, -0.05 + 0.09 * k);
  } else if (t < SS.call + 0.3) {
    // The caster under it, a hand up; and shut.
    const k = seg(SS.made + 0.15, SS.call + 0.3);
    aside();
    const [x, z] = [c.px - sx * (3.1 - 0.4 * k) + cz * 1.2, c.pz - cz * (3.1 - 0.4 * k) - sx * 1.2];
    camAt(x, Math.max(ground(x, z) + 0.45, cg + 0.5), z, lerp(c.px, SX, 0.5), lerp(up(1), SY, 0.42), lerp(c.pz, SZ, 0.5), 28, 0.05);
    key(4, '#fff0d0', 9);
  } else if (t < SS.blow) {
    // Down on all of them; and there's nothing else in the sky.
    const k = seg(SS.call + 0.3, SS.blow);
    showAll();
    at(9 - k, gF + 1.6, -15 + 1.5 * k, 0, gF + lerp(16, 6, easeIn(k)), 0.5, 32, -0.07 * k);
    key(3, '#fff0d0', 14);
  } else if (t < SS.clear + 0.2) {
    const k = easeOut(seg(SS.blow, SS.clear + 0.2));
    showAll();
    at(9 + 9 * k, gF + 2.2 + 5 * k, -18 - 9 * k, 0, gF + 6 + 2 * k, 1, 28, 0.05 * (1 - k));
  } else {
    // And it's snowing again, a little: gold.
    const k = sm(seg(SS.clear + 0.2, SS.end));
    if (tick(30)) sparks(c.px + sx * 6 + (rnd(n, 61) - 0.5) * 16, cg + 6 + 3 * rnd(n, 62), c.pz + cz * 6 + (rnd(n, 63) - 0.5) * 16, 1, 0.5, { life: 3, size: 0.12, color: '#ffffff', fadeTo: GOLD, gravity: 1.1, drag: 1 });
    at(-2.2 + 0.4 * k, cg + 1.2, -D - 4.4 - 0.7 * k, 0.6, cg + lerp(4.4, 2.2, k), -D + 6, lerp(20, 12, k), 0);
    key(3.5, '#dfe8ff', 9);
  }
}
defineMove('starsnow', 'Starsnow', starsnow, SS.end, 22, 14);
setBlast('starsnow', 45);
