/* The Long Shadow's Afraid of the Dark. (See moves.ts for how a cut reads, shadeway.ts for the shadow's own timetable and
   what it does by it, shadeprops.ts for how it's drawn.) */
import { act, actOn, apart, back, blaze, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, key, lerp, light, lines, on, pose, prop, punch, rnd, seg, seize, shake, slow, sm, sound, sparks, st, stand } from './cutaway';
import type { CutVictim } from './cutaway';
import { see, shot } from './clearshot';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { heave } from './moves2';
import { CRANED, FLAT, WARY } from './moves8';
import { AD, onBlade, type Rig, shadeAt } from './shadeway';
import { type Beat, flow, type Stance } from './stance';
import { inside } from './stairfall';

const DUSK = '#ff9a3c';
const VIOLET = '#8a4cff';
const NIGHT = '#0c0612';

/** The scythe stood beside them; a look round at the ground; a step back from it, and up at it; down under it; and it put
    over the shoulder, as if nothing had happened. */
const STOOD: Partial<Stance> = { drop: 0.05, r: [-0.56, -0.42, 0.42], rt: [0, 1, 0.02], l: [0.36, -0.9, 0.06], rf: [-0.34, 0, 0.08], lf: [0.34, 0, -0.06], nod: 0.06 };
const PUZZLED: Partial<Stance> = { ...STOOD, lean: 0.16, nod: 0.5, look: -0.1 };
const BACKED: Partial<Stance> = { drop: 0.24, lean: -0.12, r: [-0.58, -0.4, 0.4], rt: [-0.12, 1, -0.05], l: [0.62, -0.4, 0.5], rf: [-0.44, 0, -0.42], lf: [0.4, 0, 0.3], nod: 0.35 };
const AWED: Partial<Stance> = { ...BACKED, lean: -0.24, nod: -0.42, l: [0.55, -0.1, 0.55] };
const DUCKED: Partial<Stance> = { drop: 0.6, lean: 0.55, r: [-0.6, -0.4, 0.4], rt: [-0.1, 1, 0], l: [0.24, 0.62, 0.5], rf: [-0.5, 0, 0.4], lf: [0.5, 0, -0.45], nod: 0.35 };
// (The arms left to how a scythe's carried when nobody's fighting: across the shoulders. See `backCarry` in characters.ts.)
const SHOULDERED: Partial<Stance> = { ...STOOD, rt: [0, 0, 0], rs: 1, ls: 1, nod: -0.04 };
const ASIDE: Partial<Stance> = { ...SHOULDERED, nod: 0.24, look: -0.12 };
const BODY: Beat[] = [
  [0, STOOD],
  [AD.cut1 + 0.05, STOOD],
  [AD.cut1 + 0.4, PUZZLED],
  [AD.cut2 + 0.1, PUZZLED],
  [AD.cut2 + 0.4, BACKED],
  [AD.rise + 0.2, BACKED],
  [AD.stood, AWED],
  [AD.fall, AWED],
  [AD.land - 0.1, DUCKED],
  [AD.day - 0.5, DUCKED],
  [AD.day + 0.35, STOOD],
  [AD.shoulder, STOOD],
  [AD.shoulder + 0.5, SHOULDERED],
  [AD.caught - 0.3, SHOULDERED],
  [AD.caught - 0.02, ASIDE],
  [AD.end, ASIDE],
];

const rig: Rig = { x: 0, y: 0, a: 0, side: 1, lean: 0, look: 0, drop: 0, eyes: 0 };

/**
 * Afraid of the Dark (14.6 s). The caster stands there with the scythe beside them, and the sun goes down at their back. Their
 * shadow runs out over the field, under everybody's feet and on past them. Then it lifts its scythe, and the caster hasn't.
 * It cuts everybody's legs from under them, twice, lying flat on the ground. It stops; it looks round at them; it opens its
 * eyes. It gets up. It stands there against the last of the sun with its scythe over its head, as tall as a church, and
 * then it lies down again, on top of them. The sun comes back up, rather quickly. The caster puts the scythe on their
 * shoulder, and the shadow, back at their feet and still holding its own out, notices, and hurries to do the same.
 */
function afraid() {
  const c = st.c;
  const t = st.t;
  const A = st.sim.arena;
  c.color = DUSK;
  c.core = '#fff0d8';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  // (Stood far enough off them for the shadow to have somewhere to lie: as far as the field allows.)
  if (c.mem[0] === undefined) {
    let far = Math.max(4, Math.hypot(c.ax - c.px, c.az - c.pz));
    while (far < 15 && inside(A, c.ax - sx * (far + 0.5), c.az - cz * (far + 0.5), 3)) far += 0.5;
    c.mem.push(far, ground(c.ax, c.az), ground(c.ax - sx * far, c.az - cz * far));
  }
  const [D, gA, g0] = c.mem;
  const X = (d: number, e = 0) => c.ax + sx * (d - D) + cz * e;
  const Z = (d: number, e = 0) => c.az + cz * (d - D) - sx * e;
  const px = X(0);
  const pz = Z(0);
  /** How tall it is (so that its blade comes down where they stand). */
  const H = Math.max(9, D / 1.12);
  const at = (d: number, e: number, h: number, x: number, y: number, z: number, fov = 0, roll = 0) => see(X(d, e), h, Z(d, e), x, y, z, fov, roll);
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);

  // The day: down behind the caster, and gone; and back.
  const gone = sm(seg(AD.sink, AD.slip));
  const again = easeOut(seg(AD.day, AD.noon));
  const late = t < AD.day ? gone : 1 - again;
  const sunHigh = t < AD.day ? lerp(0.62, 0.17, gone) - 0.05 * seg(AD.slip, AD.land) : lerp(0.12, 0.75, again);
  dark((0.1 + 0.5 * seg(AD.cut2, AD.stood)) * late, t < AD.stood ? '#1c0d1c' : NIGHT);
  drain(0.22 * late);
  slow(t < AD.burst ? 0.03 : lerp(0.1, 0.9, seg(AD.burst, AD.day)));
  if (t < AD.end - 0.05) apart();
  blaze(0.1 + 0.2 * late);
  stand(px, pz, c.yaw);
  pose(flow(t, BODY));
  if (on(0)) {
    act('Idle', AD.end, true);
    sound('cast_dark', px, pz, 100, 0.7);
  }
  const inSky = t < AD.end - 0.7 ? easeOut(seg(0, 0.3)) : 1 - sm(seg(AD.end - 0.7, AD.end - 0.05));
  Object.assign(prop(3, 'lowsun', px, g0, pz, 1, inSky, DUSK), { nx: -sx, nz: -cz, h: sunHigh, k: late });

  // The shadow.
  const grown = easeIn(seg(AD.sink, AD.long));
  const long = t < AD.day ? lerp(1.1, H, grown) : lerp(H, 1.7, easeOut(seg(AD.day, AD.noon)));
  const broad = t < AD.day ? lerp(1.6, H * 0.5, grown) + H * 0.36 * sm(seg(AD.rise, AD.stood)) : lerp(H * 0.86, 2.1, easeOut(seg(AD.day, AD.noon)));
  // (Up off the ground head last, hanging back a little at the top; and down like a door.)
  const got = back(seg(AD.rise, AD.stood)) * 1.5;
  const falls = Math.pow(seg(AD.fall, AD.land), 2.6);
  const up = t < AD.fall ? (t < AD.rise ? 0 : got) + 0.03 * Math.sin(t * 1.4) * seg(AD.stood, AD.over) : 1.5 * (1 - falls);
  const behind = t < AD.fall ? 0.9 * Math.sin(Math.PI * seg(AD.rise, AD.stood)) : -0.55 * Math.sin(Math.PI * seg(AD.fall, AD.land));
  const shows = t < AD.end - 0.35 ? easeOut(seg(0.1, 0.8)) : 1 - seg(AD.end - 0.35, AD.end);
  const s = prop(0, 'shade', px, g0, pz, broad, shows, DUSK);
  Object.assign(s, { h: long, nx: sx, nz: cz, k: Math.max(0, up), ny: behind, ty: 0, m: t, tz: t < AD.land ? 0 : Math.max(0, 1 - seg(AD.burst + 0.5, AD.burst + 1.5)) });
  shadeAt(0, t, rig);
  if (on(AD.sink + 0.2)) sound('rumble', px, pz, 140, 0.6);
  if (on(AD.long - 0.5)) sound('shimmer', X(D), Z(D), 140, 0.5);

  // It strikes, and nobody else has moved.
  if (on(AD.slip + 0.1)) sound('charge', X(D), Z(D), 130, 0.6);
  for (const [i, at] of [AD.cut1, AD.cut2].entries()) {
    if (on(at - 0.12)) sound('swing_heavy', X(D), Z(D), 150, 1);
    if (!on(at)) continue;
    const way = i ? 1 : -1;
    for (let q = 0; q < 9; q++) {
      const a = lerp(-0.85, 0.85, q / 8) * way;
      const r = H * 1.42;
      const [x, z] = [X(H * 0.2 + Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.5), Z(H * 0.2 + Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.5)];
      const y = ground(x, z);
      card({ tile: 'smoke', smoke: true, x, y: y + 0.4, z, size: 1.6, grow: 2, life: 0.8, delay: q * 0.012, color: '#4a3530', alpha: 0.55, vy: 0.8 });
      sparks(x, y + 0.2, z, 5, 6, { life: 0.6, size: 0.24, color: '#fff0d0', fadeTo: DUSK, gravity: 9, drag: 1 });
      crush(x, z, 1.6);
    }
    shake(0.7);
    punch(0.5);
    lines(0.6);
    sound('hit_heavy', X(D), Z(D), 150, 1);
    each((v) => {
      chip(v, 0.11);
      hitFx(v.hx, v.hy + 0.5 * v.u.def.scale, v.hz, 1.8, VIOLET);
    });
  }

  // It looks round; it opens its eyes; it gets up.
  if (on(AD.turn)) sound('shimmer', X(H), Z(H), 140, 0.7);
  if (on(AD.eyes)) {
    sound('drum', X(H), Z(H), 160, 1);
    shake(0.25);
  }
  if (on(AD.rise)) {
    sound('rumble', X(H * 0.5), Z(H * 0.5), 170, 1);
    sound('rise', X(H * 0.5), Z(H * 0.5), 170, 0.9);
  }
  if (t > AD.rise && t < AD.stood) {
    shake(0.12 + 0.2 * seg(AD.rise, AD.stood));
    if (tick(24)) {
      const n = Math.floor(t * 24);
      const [d, e] = [H * 0.9 * rnd(n, 5), (rnd(n, 6) - 0.5) * H * 0.9];
      card({ tile: 'smoke', smoke: true, x: X(d, e), y: ground(X(d, e), Z(d, e)) + 0.4, z: Z(d, e), size: 1.4 + 1.4 * rnd(n, 7), grow: 1.8, life: 1.1, color: '#1c1018', alpha: 0.6, vy: 1.6 });
    }
  }
  if (on(AD.stood)) sound('drum', px, pz, 170, 1);
  if (on(AD.over - 0.35)) sound('swing_heavy', px, pz, 170, 0.9);
  if (on(AD.over)) sound('drum', px, pz, 170, 1);
  if (on(AD.fall)) {
    sound('dive', X(D), Z(D), 170, 1);
    lines(0.8);
  }

  // It lies down.
  if (on(AD.land)) {
    frame(0.12, '#030105');
    shake(1.3);
    sound('slam', X(D), Z(D), 180, 1);
  }
  if (on(AD.burst)) {
    flash(0.4);
    shake(1.5);
    punch(1);
    lines(1);
    sound('finisher', X(D), Z(D), 180, 1);
    sound('explosion', X(D), Z(D), 180, 1);
    sound('boom', X(D), Z(D), 180, 1);
    // (All along the blade of it, from the shaft out to the point: cut into the ground for good.)
    shadeAt(0, AD.land, rig);
    for (let i = 0; i < 8; i++) {
      const q = (i + 0.4) / 8;
      const [e, d] = onBlade(rig, q);
      const [x, z] = [X(d * H, -e * broad), Z(d * H, -e * broad)];
      crater(x, z, 2.3 - 1.1 * Math.abs(q - 0.4));
      crush(x, z, 3);
      heave(x, z, 3 + 1.4 * rnd(i, 3), 4, '#5a4038');
      shock(x, z, 9, 0.6, i * 0.02, i % 2 ? VIOLET : DUSK, 'shock');
      sparks(x, ground(x, z) + 0.6, z, 14, 13, { life: 1.1, size: 0.34, color: '#fff0d8', fadeTo: i % 2 ? VIOLET : DUSK, gravity: 13, drag: 0.7 });
      card({ tile: 'light', x, y: ground(x, z) + 3.4, z, size: 8, stretch: 0.28, life: 0.7, delay: i * 0.018, color: DUSK, face: 'stand', hot: 0.9 });
    }
    light(X(D), gA + 4, Z(D), 14, 42, 0.8, DUSK);
  }
  if (t > AD.burst + 0.1 && t < AD.day + 0.4 && tick(16)) {
    const n = Math.floor(t * 16);
    const [e, d] = onBlade(rig, rnd(n, 11));
    if (t < AD.day) sparks(X(d * H, -e * broad), ground(X(d * H, -e * broad), Z(d * H, -e * broad)) + 0.4, Z(d * H, -e * broad), 3, 2, { life: 1.3, size: 0.26, color: DUSK, fadeTo: '#4a1a80', gravity: -2, drag: 1.2 });
  }
  if (on(AD.day)) sound('cast_light', px, pz, 150, 0.8);
  // (Let go of, so that it goes up where it's kept.)
  if (on(AD.shoulder - 0.25)) act('Idle', 0.05);
  if (on(AD.shoulder)) sound('swing', px, pz, 100, 0.8);
  if (on(AD.shoulder + 0.42)) sound('block', px, pz, 100, 0.35);
  // (The shadow, catching up.)
  if (on(AD.caught - 0.06)) sound('swing', px, pz, 100, 0.6);
  if (on(AD.caught + 0.1)) sound('block', px, pz, 100, 0.25);

  // --- Those caught.
  each((v: CutVictim, i) => {
    const home = Math.atan2(px - v.hx, pz - v.hz);
    const away = home + Math.PI;
    if (t < AD.burst) {
      // Off their feet, twice; then back from it, looking up; and down with their arms over their heads.
      const from = AD.rise + 0.2 + 0.25 * rnd(i, 21);
      const run = 1.6 * sm(seg(from, from + 1));
      const trip = (at: number) => (t > at && t < at + 0.7 ? 0.75 * Math.sin(Math.PI * seg(at, at + 0.4)) : 0);
      const y = v.hy + trip(AD.cut1) + trip(AD.cut2);
      seize(v, v.hx + Math.sin(away) * run, y, v.hz + Math.cos(away) * run);
      v.u.yaw = home;
      v.roll = 0.9 * (trip(AD.cut1) - trip(AD.cut2)) * (i % 2 ? 1 : 0.7);
      if (on(AD.cut1)) actOn(v, 'Hit_B', 0.5, true);
      if (on(AD.cut2)) actOn(v, 'Hit_A', 0.5, true);
      if (t > AD.cut1 + 0.5) {
        const fear = { ...WARY, look: 0.4 * Math.sin(t * 3 + i * 2) };
        v.stance = flow(t, [[AD.cut1 + 0.5, WARY], [AD.cut2, WARY], [AD.cut2 + 0.35, FLAT], [AD.still + 0.2 * rnd(i, 22), FLAT], [AD.turn + 0.4, fear], [from, fear], [from + 0.7, CRANED], [AD.over + 0.3 * rnd(i, 23), CRANED], [AD.fall + 0.1, FLAT]]);
      }
      return;
    }
    if (on(AD.burst)) {
      const w = v.u.def.scale;
      v.stance = null;
      v.roll = 0;
      finish(v, 0.7);
      hitFx(v.hx, v.hy + 1.1 * w, v.hz, 3, DUSK);
      const side = (v.hx - px) * cz - (v.hz - pz) * sx >= 0 ? 1 : -1;
      fling(v, X(D - 2, side * -0.5), Z(D - 2, side * -0.5), 8 + 3 * rnd(i, 25), 10 + 4 * rnd(i, 26), 0.1);
      if (i < 4) sound(i % 2 ? 'hit_heavy' : 'hit_2', v.hx, v.hz, 140, 0.8);
    }
    // (One of the great goes up, and comes down on a knee where they were; and stays there till it's over.)
    fell(v, AD.burst, 3);
  });

  // --- The lens.
  if (t < 1.35) {
    // Up at them, the sun going down behind.
    shot(10, sm(seg(0, 1.35)), (k, s) => at(3.4 - 0.3 * k, s * (1.1 - 0.5 * k), g0 + 0.75, px, g0 + 1.75, pz, 0, 0.03));
    key(2.6, '#ffe2c0', 7);
  } else if (t < AD.slip) {
    // Over their shoulder: how far it goes.
    shot(0, sm(seg(1.35, AD.slip)), (k, s) => at(-4.2 - 1.2 * k, s * 2.6, g0 + 3.4 + 2.2 * k, X(6 + 4 * k), g0, Z(6 + 4 * k), 6, 0));
    key(3, '#ffc890', 12);
  } else if (t < AD.cut1 - 0.14) {
    // Both of them, from the side: one's lifted its scythe.
    shot(1, seg(AD.slip, AD.cut1), (k, s) => at(H * 0.34, s * (-H * 0.86 + 0.6 * k), g0 + H * 0.52, X(H * 0.56), g0 - 0.5, Z(H * 0.56), 4, 0.03));
    key(3, '#ffc890', 14);
  } else if (t < AD.cut2 - 0.2) {
    // On the ground, as it comes through.
    shot(2, seg(AD.cut1 - 0.14, AD.cut2 - 0.2), (k, s) => at(D + 5.4 - 0.4 * k, s * -2.6, gA + 2.2, X(D - 1.6), gA + 0.7, Z(D - 1.6), 6, -0.05));
    key(4, '#ffd0a0', 14);
  } else if (t < AD.still) {
    // Their face: they aren't doing it.
    shot(3, seg(AD.cut2 - 0.2, AD.still), (k, s) => at(3.7 - 0.4 * k, s * 1.9, g0 + 2.2, X(0.25), g0 + 1.35, Z(0.25), 4, -0.03));
    key(4.5, '#ffd8b0', 8);
  } else if (t < AD.rise + 0.1) {
    // Down on its head, as that comes round.
    shot(4, sm(seg(AD.still, AD.rise)), (k, s) => at(H * 0.98 - 0.12 * H * k, s * (H * 0.05), g0 + H * lerp(0.62, 0.4, k), X(H * 0.82), g0, Z(H * 0.82), -4 - 6 * k, 0.05 * (1 - k)));
    key(2, '#ffc890', 12);
  } else if (t < AD.over - 0.15) {
    // Up it gets, with the sun behind it.
    shot(5, sm(seg(AD.rise + 0.1, AD.stood + 0.1)), (k, s) => at(D + 8.4 + 0.8 * k, s * (2.4 - 0.8 * k), gA + 0.9, X(D * lerp(0.55, 0.2, k)), g0 + H * lerp(0.12, 0.66, k), Z(D * lerp(0.55, 0.2, k)), lerp(6, 22, k), 0.04 * (1 - k)));
    key(4, '#ffb070', 15);
  } else if (t < AD.fall + 0.06) {
    // From among them.
    shot(6, seg(AD.over - 0.15, AD.fall), (k, s) => at(D + 4.2 - 0.6 * k, s * -1.5, gA + 0.8, X(1), g0 + H * 0.92, Z(1), 24, -0.05 + 0.03 * k));
    key(3.4, '#ffb070', 12);
  } else if (t < AD.burst) {
    // And down.
    shot(7, easeIn(seg(AD.fall, AD.land)), (k, s) => at(D + 3.4, s * -1.1, gA + 0.7, X(lerp(1, D * 0.7, k)), g0 + H * lerp(0.95, 0.85, k), Z(lerp(1, D * 0.7, k)), 26, -0.02));
  } else if (t < AD.day - 0.1) {
    // What it's cut.
    shot(8, easeOut(seg(AD.burst, AD.day)), (k, s) => at(D * 0.7 - 2 * k, s * (-11 - 3.6 * k), gA + 6.4 + 3.4 * k, X(D * 0.86), gA + 1.2 * (1 - k), Z(D * 0.86), 12, 0.05 * (1 - k)));
    key(3, '#ffc890', 20);
  } else {
    // Them, and it, on the ground in front of them.
    shot(9, sm(seg(AD.day - 0.1, AD.caught)), (k, s) => at(4.9 - 0.4 * k, s * (3 - 0.5 * k), g0 + 2.5, X(0.75), g0 + 0.95, Z(0.75), 2, 0));
    key(1.2, '#fff0d8', 7);
  }
}
defineMove('afraidofthedark', 'Afraid of the Dark', afraid, AD.end, 20, 8, 33);
setBlast('afraidofthedark', 17);
