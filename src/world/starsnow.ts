/* Starsnow: Starfall coming in on Whiteout (see duets.ts). Nothing gets up out of the snow this time. It's the snow. (whiteout.ts leaves
   it lying, and falling; snow.ts lights it from under; props35.ts has what was coming down all along.) */
import { act, apart, aside, bareHands, camAt, card, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vanish, vx, vz } from './cutaway';
import { audience, roomFor } from './krampus';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { stage } from './moves8';
import { lord } from './snowfield';
import { type Beat, flow, type Stance } from './stance';

const GOLD = '#ffe2a0';
const PALE = '#fff8e6';
const ICE = '#9fd0ff';
const NIGHT = '#070c24';

export const SS = {
  apart: 0.4, // the star there was comes to bits
  land: 1.5, // one flake, on the end of a finger
  lit: 1.95, // and it isn't one
  all: 2.65, // nor's any of them
  fall: 3.95, // and down they all come, at once, and slowly
  down: 7.3,
  tip: 8.35, // the one on the finger's let go
  touch: 9.15,
  blow: 9.42,
  clear: 10.65,
  end: 12.9,
};
/** How high up the highest of them is. */
const TALL = 15;

const OFFERED: Partial<Stance> = { drop: 0.04, twist: 0.2, r: [-0.1, 0.16, 0.9], rp: 0.6, l: [0.38, -0.86, 0.02], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.12 };
const GAZED: Partial<Stance> = { drop: 0.04, lean: -0.12, twist: 0.1, r: [-0.14, 0.2, 0.88], rp: 0.6, l: [0.4, -0.82, 0.06], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.12], nod: -0.5 };
const TIPPED: Partial<Stance> = { drop: 0.08, lean: 0.12, twist: 0.25, r: [-0.05, -0.04, 0.96], rp: 0.05, l: [0.42, -0.8, -0.08], rf: [-0.32, 0, 0.16], lf: [0.32, 0, -0.14], nod: 0.06 };
const COVERED: Partial<Stance> = { drop: 0.3, lean: -0.1, r: [-0.05, 0.42, 0.6], rp: 0.8, l: [0.3, 0.3, 0.6], lp: 0.8, rf: [-0.5, 0, -0.3], lf: [0.46, 0, 0.35], nod: 0.1 };
const EASED: Partial<Stance> = { drop: 0.04, lean: -0.14, r: [-0.42, -0.82, 0.08], l: [0.42, -0.82, 0.08], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: -0.6 };
/** Those in it: looking up; a hand out, to catch one; and what's that under them? */
const LOOKED: Partial<Stance> = { drop: 0.06, lean: -0.16, r: [-0.42, -0.72, 0.25], l: [0.42, -0.7, 0.25], rf: [-0.32, 0, 0.12], lf: [0.32, 0, -0.14], nod: -0.6 };
const CAUGHT_ONE: Partial<Stance> = { ...LOOKED, lean: -0.05, r: [-0.2, 0.1, 0.8], rp: 0.7, nod: -0.25 };
const UNDERFOOT: Partial<Stance> = { drop: 0.14, lean: 0.25, r: [-0.7, -0.3, 0.3], l: [0.7, -0.25, 0.35], rf: [-0.4, 0, 0.2], lf: [0.4, 0.12, -0.12], nod: 0.55 };

/**
 * Starsnow (12.9 s, after 4 s of Whiteout). The star of ice over them comes to bits, and nothing gets up. A flake comes down on the caster's finger, the way one
 * did before; and this one's warm, and it's lit. They look up. So's the next, and the next to that, all the way out: it's never been
 * snow. It stops where it is; and then it all comes down, every one of them at once, slowly; and where each goes into the snow, there's a
 * light under it. Soon there's nothing in the sky, and all of it's under everybody's feet. But for the one on the caster's finger.
 * That's let go last.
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
  const run = seg(SS.touch, SS.blow);
  if (snow) {
    snow.age = 0;
    snow.deep = snow.heap = Math.min(1, Math.max(snow.deep, 0.7) + dt);
    snow.reach = Math.max(snow.reach, Math.min(90, snow.reach + 60 * dt));
    snow.fall = Math.min(snow.fall, 1 - sm(seg(SS.apart, SS.all)));
    snow.wind = [snow.wind[0] * (1 - 2 * dt), snow.wind[1] * (1 - 2 * dt)];
    snow.lit = t < SS.blow ? sm(fell1) + 1.5 * run * run : 1.3 * (1 - easeOut(seg(SS.blow, SS.blow + 0.8)));
    if (t > SS.blow) snow.deep = 1 - 0.35 * seg(SS.blow, SS.blow + 0.3);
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
    const show = sm(seg(SS.apart, SS.all - 0.3)) * (1 - sm(seg(SS.end - 1.2, SS.end - 0.2)));
    const w = propTo(0, 'starflakes', fx, gF - 0.4, fz, c.px, 0, c.pz, 46, show, GOLD);
    w.h = TALL;
    w.m = seg(SS.all, SS.all + 1.05);
    w.k = t < SS.fall ? -0.9 * (1 - easeOut(seg(SS.apart, SS.all + 0.4))) : TALL * 1.03 * lerp(easeIn(fell1), fell1, 0.6);
    w.nx = t > SS.blow ? t - SS.blow + 0.001 : 0;
  }
  if (on(SS.all)) sound('gather', fx, fz, 200, 0.9);
  for (let i = 0; i < 5; i++) if (on(SS.all + 0.18 * i)) sound('shimmer', X(0, -8 + 8 * i), Z(0, -8 + 8 * i), 200, 0.7 - 0.08 * i);
  if (on(SS.fall)) sound('rumble', fx, fz, 200, 0.4);
  if (t > SS.fall + 0.5 && t < SS.down && tick(9)) sound(n % 4 ? 'tap' : 'cast_ice', X(20 * (rnd(n, 1) - 0.5), 0), Z(20 * (rnd(n, 1) - 0.5), 0), 90, 0.16);
  if (t > SS.fall + 0.6 && t < SS.blow && (t < SS.down + 0.45 || t > SS.tip + 0.4)) for (let i = 0; i < 3; i++) {
    // (They're lit by it, from underneath.)
    const a = i * 2.1 + 0.5;
    const k = sm(seg(SS.fall + 0.6, SS.down));
    light(X(Math.sin(a) * 4.5, Math.cos(a) * 4.5), gF + 0.3, Z(Math.sin(a) * 4.5, Math.cos(a) * 4.5), (3.4 + 6 * run) * k, 13, 0.08, i % 2 ? ICE : GOLD);
  }

  // Lines from one to the next of them, the way there are on a chart.
  const N = 15;
  if (t > SS.fall + 2.4 && t < SS.blow) {
    const star = (i: number): [number, number] => {
      const a = i * 2.7 + 0.4 * rnd(i, 31);
      const r = 5 + 8.5 * rnd(i, 32);
      return [X(Math.sin(a) * r, Math.cos(a) * r), Z(Math.sin(a) * r, Math.cos(a) * r)];
    };
    for (let i = 0; i < N; i++) {
      const k = easeOut(seg(SS.fall + 2.4 + 0.08 * i, SS.fall + 2.75 + 0.08 * i));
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
  const line: Beat[] = [[0, OFFERED], [SS.lit + 0.1, OFFERED], [SS.all - 0.05, GAZED], [SS.down + 0.3, GAZED], [SS.down + 0.7, OFFERED], [SS.tip - 0.12, OFFERED], [SS.tip + 0.1, TIPPED], [SS.blow, TIPPED], [SS.blow + 0.18, COVERED], [SS.clear - 0.1, COVERED], [SS.clear + 0.6, EASED]];
  pose(flow(t, line));
  if (on(0)) act('Idle', SS.end, true);

  // ---- Those in it.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= SS.blow) {
      fell(v, SS.blow, 5, 1);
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
    v.stance = flow(t, [[0, LOOKED], [SS.fall + 0.8 + o, LOOKED], [SS.fall + 1.2 + o, i % 3 === 0 ? CAUGHT_ONE : LOOKED], [SS.fall + 2 + o, i % 3 === 0 ? CAUGHT_ONE : LOOKED], [SS.fall + 2.4 + o, UNDERFOOT]]);
    if (t > SS.fall + 2.2 + o) v.stance.lf = [0.4, 0.16 * hop, -0.12];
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
  if (on(SS.blow)) {
    frame(0.09, '#fffaf0');
    impact(0.2);
    flash(1);
    punch(1.7);
    shake(2.3);
    lines(1);
    crush(fx, fz, 13);
    crater(fx, fz, 7);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? GOLD : ICE);
      fling(v, fx, fz, 4 + (i % 3) * 2, 17 + (i % 2) * 4, 0.15);
    });
    shock(fx, fz, 78, 1.2, 0, PALE);
    shock(fx, fz, 50, 1.2, 0.1, ICE, 'ripples');
    light(fx, gF + 5, fz, 18, 90, 0.9, PALE);
    for (let i = 0; i < 5; i++) sparks(X(5 * Math.cos(i * 1.3), 5 * Math.sin(i * 1.3)), gF + 0.6, Z(5 * Math.cos(i * 1.3), 5 * Math.sin(i * 1.3)), 34, 22, { life: 1.5, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? GOLD : ICE, gravity: 7, drag: 0.5 });
    sound('explosion', fx, fz, 220, 1);
    sound('finisher', fx, fz, 220, 1);
    sound('cast_light', fx, fz, 220, 1);
  }
  for (let i = 0; i < 26; i++) {
    // (Up out of it, wherever one went in.)
    const s = SS.blow + (i < 6 ? 0 : 0.018 * i);
    if (!on(s)) continue;
    const a = i * 2.4;
    const r = i ? 2.4 * Math.sqrt(i) + 1 : 0;
    const [x, z] = [X(Math.sin(a) * r, Math.cos(a) * r), Z(Math.sin(a) * r, Math.cos(a) * r)];
    card({ tile: 'column', x, y: ground(x, z) - 0.3, z, size: (i ? 1.6 + 1.6 * rnd(i, 8) : 7), tall: i ? 9 : 5, life: 0.55 + 0.35 * rnd(i, 9), face: 'stand', hot: 0.9, hold: 0.35, color: [GOLD, ICE, '#ffc0dc'][i % 3], body: 0.35 });
    if (i % 4 === 0) shock(x, z, 7, 0.4, 0, PALE);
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
  } else if (t < SS.fall + 1.75) {
    // Down among those it's coming down on.
    const k = seg(SS.fall - 0.05, SS.fall + 1.75);
    showAll();
    at(5.8 - 1.2 * k, gF + 0.9, -7.4 + 0.5 * k, -0.6, gF + lerp(4.6, 2.7, sm(k)), 0.5, 18, -0.03);
    key(3.5, '#dfe8ff', 14);
  } else if (t < SS.fall + 2.75) {
    // It's under them.
    const k = seg(SS.fall + 1.75, SS.fall + 2.75);
    showAll();
    at(-4.6 + 0.5 * k, gF + 2.7, -5 + 0.6 * k, 0.5, gF + 0.5, 0.6, 12, 0.04);
  } else if (t < SS.down + 0.45) {
    // From where the sky was.
    const k = sm(seg(SS.fall + 2.75, SS.down + 0.45));
    showAll();
    at(3, gF + 22 + 5 * k, -13 - 2 * k, 0, gF, 0.6, 22, 0.1 - 0.14 * k);
  } else if (t < SS.tip + 0.4) {
    // All but one.
    const k = sm(seg(SS.down + 0.45, SS.tip + 0.4));
    aside();
    camAt(c.px - cz * lerp(1.15, 1.0, k) + sx * lerp(1.95, 1.75, k), up(0.7), c.pz + sx * lerp(1.15, 1.0, k) + cz * lerp(1.95, 1.75, k), c.px - cz * 0.08 + sx * 0.52, up(0.72 - 0.06 * k), c.pz + sx * 0.08 + cz * 0.52, -10);
    key(5, '#ffe8bc', 7);
  } else if (t < SS.blow) {
    // Down, and down; and them, behind it.
    const k = sm(seg(SS.tip + 0.4, SS.blow));
    showAll();
    vanish(); // (they'd have an elbow in it)
    const [x, z] = [TX - sx * 1.35 - cz * 1.35, TZ - cz * 1.35 + sx * 1.35];
    camAt(x, Math.max(ground(x, z), tg) + 0.5, z, TX + sx * 3, tg + lerp(0.75, 0.5, k), TZ + cz * 3, 8, -0.03);
  } else if (t < SS.clear + 0.3) {
    const k = easeOut(seg(SS.blow, SS.clear + 0.3));
    showAll();
    at(-15 - 9 * k, gF + 4 + 4 * k, -17 - 9 * k, 0, gF + 7 + 3 * k, 1, 22, 0.05 * (1 - k));
  } else {
    // Back up they go.
    const k = sm(seg(SS.clear + 0.3, SS.end));
    at(-2.2 + 0.4 * k, cg + 1.2, -D - 4.4 - 0.7 * k, 0.6, cg + lerp(4.4, 2.2, k), -D + 6, lerp(20, 12, k), 0);
    key(3.5, '#dfe8ff', 9);
  }
}
defineMove('starsnow', 'Starsnow', starsnow, SS.end, 22, 14);
setBlast('starsnow', 20);
