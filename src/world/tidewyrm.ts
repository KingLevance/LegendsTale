/* Tidewyrm: a drop falls from a fingertip, and the sea comes in over the field. There's something in it. (See moves.ts and
   spellcuts.ts for how a cut reads; wyrmway.ts for the way it goes; props23.ts for the sea and what's in it.) */
import * as THREE from 'three';
import { act, apart, bareHands, beats, camAt, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, lines, on, pose, prop, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up } from './cutaway';
import { freshFlood } from './floodwater';
import { defineMove, setBlast, gy } from './moves';
import { HUNG } from './moves8';
import { type Beat, flow, REST as EASE, type Stance } from './stance';
import { along, BOW, HIGH, longOf, MARK, SNOUT, swell } from './wyrmway';

const TAU = Math.PI * 2;
const WATER = '#2fa8ff';
const FOAM = '#e8fbff';
const DEEP = '#03101e';

const TW = {
  gather: 0.25, // a drop, at the end of a finger
  drop: 0.95, // it falls
  ring: 1.2, // and the sea comes out from it
  flood: 1.5, // and up, and them with it
  still: 3.1, // still, with the moon on it
  under: 3.35, // and something goes by underneath
  whirl: 4.7, // the sea turns, and opens under them
  breach: 5.75, // up it comes
  coil: 7.3, // round them, in a ball of water, over the sea
  hand: 8.9, // from down there, a hand closed
  turn: 9.6, // over the top
  take: 10.35, // down through them
  slam: 10.95, // and into the sea
  ebb: 11.75, // it all goes away again
  back: 12.7, // but it comes back up, once,
  bowed: 13.65, // to put its head down
  touch: 14.0,
  gone: 14.55, // and it's only water
  end: 15.6,
};
/** How far round they turn to it when it comes back (clear of the hole they've just made). */
const ASIDE = 1.9;
/** How deep the sea comes in. */
const TIDE = 5;

const HELD_OUT: Partial<Stance> = { drop: 0.04, twist: 0.2, r: [-0.12, 0.12, 0.92], rp: 0.35, l: [0.38, -0.86, 0.02], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.22 };
const LET_GO: Partial<Stance> = { ...HELD_OUT, r: [-0.14, 0.02, 0.9], rp: -0.5, nod: 0.38 };
const RAISED: Partial<Stance> = { drop: 0.02, lean: -0.12, r: [-0.62, 0.42, 0.55], l: [0.62, 0.42, 0.55], rp: 0.7, lp: 0.7, rf: [-0.34, 0, 0.14], lf: [0.34, 0, -0.14], nod: -0.2 };
const CALLING: Partial<Stance> = { drop: 0.04, lean: -0.24, r: [-0.5, 0.88, 0.25], l: [0.5, 0.88, 0.25], rp: 0.6, lp: 0.6, rf: [-0.38, 0, 0.18], lf: [0.38, 0, -0.2], nod: -0.5 };
const REACHED: Partial<Stance> = { drop: 0.04, lean: -0.15, twist: 0.15, r: [-0.12, 0.9, 0.42], rp: 0.4, l: [0.45, -0.75, -0.1], rf: [-0.36, 0, 0.2], lf: [0.36, 0, -0.2], nod: -0.45 };
const PULLED: Partial<Stance> = { drop: 0.42, lean: 0.34, twist: 0.3, r: [-0.28, -0.62, 0.52], l: [0.62, -0.4, -0.35], rf: [-0.46, 0, 0.36], lf: [0.44, 0, -0.42], nod: 0.05 };
const REST: Partial<Stance> = { drop: 0.03, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0 };
const TOUCHED: Partial<Stance> = { drop: 0.03, lean: 0.06, twist: 0.16, r: [-0.1, 0.24, 0.94], rp: -0.7, l: [0.38, -0.84, 0.04], rf: [-0.3, 0, 0.2], lf: [0.3, 0, -0.14], nod: -0.24 };
const CASTER: Beat[] = [
  [0, REST], [TW.gather, HELD_OUT], [TW.drop - 0.05, HELD_OUT], [TW.drop + 0.1, LET_GO], [TW.ring + 0.3, LET_GO], [TW.flood + 0.5, RAISED], [TW.whirl, RAISED], [TW.breach - 0.25, { ...RAISED, drop: 0.3, lean: 0.12, r: [-0.6, -0.3, 0.6], l: [0.6, -0.3, 0.6] }],
  [TW.breach + 0.05, CALLING], [TW.hand - 0.3, CALLING], [TW.hand + 0.12, REACHED], [TW.hand + 0.42, REACHED], [TW.hand + 0.58, PULLED], [TW.slam + 0.3, PULLED], [TW.ebb + 0.6, REST], [TW.bowed - 0.1, REST], [TW.touch, TOUCHED], [TW.gone + 0.3, TOUCHED], [TW.end - 0.1, REST],
];
/** Afloat, and not liking it. */
const AFLOAT: Partial<Stance> = { lean: -0.1, r: [-0.8, 0.35, 0.4], l: [0.8, 0.3, 0.4], rf: [-0.25, -0.85, 0.2], lf: [0.25, -0.85, -0.2], hang: 1, nod: -0.15 };

const head = new THREE.Vector3();
const spray = (x: number, y: number, z: number, n: number, speed: number, size = 0.3, spread = 1) => sparks(x, y, z, n, speed, { life: 1.1, size, color: FOAM, fadeTo: WATER, gravity: 13, drag: 0.4, spread });

function tidewyrm() {
  const { c, t, p, sim } = st;
  const g = gy();
  c.color = WATER;
  c.core = FOAM;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const f0 = c.victims[0];
  const D = Math.max(12, f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0);
  const [fx, fz] = [c.px + sx * D, c.pz + cz * D];
  const gF = ground(fx, fz);
  /** Right of the caster, up from the sea (or the ground, before and after it), and on past them: from (0,0,0) of a place. */
  const X = (x: number, z: number, ox = fx) => ox + cz * x + sx * z;
  const Z = (x: number, z: number, oz = fz) => oz - sx * x + cz * z;
  // (And the same about them, once they've turned to it.)
  const [bs, bc] = [Math.sin(c.yaw + ASIDE), Math.cos(c.yaw + ASIDE)];
  const XB = (x: number, z: number) => c.px + bc * x + bs * z;
  const ZB = (x: number, z: number) => c.pz - bs * x + bc * z;
  const L = Math.max(gF, g) + TIDE; // (its level, when it's in)

  // The sea: in, still, turning, struck, and out.
  const came = seg(TW.ring, TW.still - 0.5);
  const inn = sm(seg(TW.flood, TW.still - 0.1));
  const out = easeIn(seg(TW.ebb, TW.ebb + 1.05));
  const level = lerp(lerp(Math.min(gF, g) - 0.35, L, inn), Math.min(gF, g) - 2.2, out);
  const low = Math.max(0, level - g);
  const whirl = sm(seg(TW.whirl, TW.breach - 0.2)) * (1 - seg(TW.breach + 0.05, TW.breach + 1.1));
  const struck = t - TW.slam;
  const sunk = 4.4 * whirl + (struck > 0 ? 4.8 * easeOut(Math.min(1, struck / 0.12)) * (1 - sm(seg(TW.slam + 0.25, TW.slam + 0.9))) : 0);
  const [bRing, sRing] = [28 * seg(TW.breach, TW.breach + 1.3), struck > 0 ? 62 * easeOut(Math.min(1, struck / 1.5)) : 0];
  const ring = struck > 0 ? sRing : bRing;
  const tall = struck > 0 ? 7.5 * Math.min(1, struck / 0.15) * (1 - seg(TW.slam + 0.5, TW.slam + 1.2)) : t > TW.breach ? 2.6 * (1 - seg(TW.breach + 0.4, TW.breach + 1.3)) : 0;
  const face = (x: number, z: number) => level + swell(Math.hypot(x - fx, z - fz), sunk, ring, tall) + 0.2 * Math.sin(t * 1.9 + x * 0.3);
  const wet = t > TW.ring && t < TW.ebb + 1.1;

  const night = sm(seg(TW.flood - 0.2, TW.flood + 0.9));
  const dawn = 3.6 * seg(TW.gone + 0.25, TW.end);
  dark(night * 0.72 * (1 - seg(TW.gone + 0.2, TW.end)), DEEP);
  const sky = prop(0, 'nightsky', fx, L, fz, 1, night, WATER);
  [sky.nx, sky.nz, sky.h] = [sx, cz, dawn];
  slow(t < TW.ebb ? 0.03 : 0.2);
  bareHands();
  if (t > 0.1 && t < TW.end - 0.3) apart();
  // (On the water, once there is any: they go up with it.)
  const rides = wet && level > g ? face(c.px, c.pz) - g : 0;
  stand(c.px, c.pz, c.yaw + ASIDE * sm(seg(TW.back + 0.1, TW.back + 0.65)), Math.max(0, rides - 0.08 * Math.min(1, low)));
  pose(flow(t, CASTER));
  const [px, pz] = [p.x, p.z];

  // The drop.
  const [dx, dz] = [X(-0.1, 0.95, px), Z(-0.1, 0.95, pz)];
  if (t < TW.ring) {
    const k = seg(TW.gather, TW.drop);
    const y = lerp(up(0.6), g, easeIn(seg(TW.drop, TW.ring)));
    if (k > 0) prop(5, 'waterball', dx, y, dz, 0.085 * sm(k), 1, WATER).h = 0.03;
    if (Math.floor(t * 40) % 2 === 0 && k < 0.9) {
      const a = rnd(Math.floor(t * 40), 3) * TAU;
      sparks(dx + Math.cos(a) * 0.5, y + 0.3 * Math.sin(a * 3), dz + Math.sin(a) * 0.5, 1, 0.1, { life: 0.3, size: 0.09, color: FOAM, fadeTo: WATER, gravity: 0, drag: 1 });
    }
  }
  if (on(0)) sound('cast_ice', px, pz, 60, 0.5);
  if (on(TW.ring)) {
    spray(dx, g + 0.1, dz, 14, 2.4, 0.12, 0.2);
    sound('cast_ice', px, pz, 110, 1);
  }
  if (on(TW.flood)) sound('rumble', fx, fz, 150, 1);
  if (wet) {
    const s = prop(1, 'sea', fx, level, fz, 1 + 300 * easeIn(came) + 5 * came, 1 - 0.9 * seg(TW.ebb + 0.85, TW.ebb + 1.1), WATER);
    [s.nx, s.nz, s.tx, s.tz, s.h, s.k, s.m] = [sx, cz, dx, dz, sunk, ring, tall];
    // (What's under it: once round and a half, and faster.)
    const by = seg(TW.under, TW.breach - 0.35);
    s.ny = seg(TW.under, TW.under + 0.5) * Math.min(1, (1 - by) * 5);
    s.ty = Math.atan2(cz, sx) + 2.4 + 6.4 * (0.75 * by + 0.25 * by * by);
  }

  // Them: afloat; swept round; thrown up; held in a ball of water; and gone down with it.
  const upK = seg(TW.breach + 0.05, TW.coil - 0.35);
  const ballY = L + HIGH + 0.35 * Math.sin(t * 1.7);
  const taken = t >= TW.take;
  each((v, i) => {
    if (t >= TW.slam) return;
    if (t < TW.flood) return hold(v, v.hx, v.hy, v.hz);
    // (Drawn in as it turns, each to a place of their own.)
    const a0 = Math.atan2(v.hz - fz, v.hx - fx);
    const r0 = Math.min(9, Math.max(1.5, Math.hypot(v.hx - fx, v.hz - fz)));
    const w = sm(seg(TW.whirl, TW.breach));
    const a = a0 + 7.5 * w * w + (t > TW.breach ? 1.2 * (t - TW.breach) : 0);
    const own = 1.1 + 1.7 * rnd(i, 4);
    const r = t < TW.breach ? lerp(r0, own + 0.8, w) : lerp(own + 0.8, own, upK);
    const x = lerp(v.hx, fx + Math.cos(a) * r, seg(TW.flood, TW.still));
    const z = lerp(v.hz, fz + Math.sin(a) * r, seg(TW.flood, TW.still));
    const s = v.u.def.scale;
    let y = Math.max(v.hy, face(x, z) - 1.15 * s + 0.16 * Math.sin(t * 2.6 + i * 1.7));
    if (t > TW.breach) y = lerp(y, ballY - 0.9 * s + 2 * (rnd(i, 9) - 0.5) * 1.8, easeOut(upK));
    // (Taken: down in front of its teeth.)
    if (taken) y = lerp(ballY, L - 3, easeIn(seg(TW.take, TW.slam)));
    hold(v, x, y, z, false, t > TW.breach ? 1.1 + 0.8 * rnd(i, 6) : 0);
    v.stance = { ...EASE, ...(t < TW.breach ? AFLOAT : HUNG) };
  });
  if (t > TW.breach + 0.25 && t < TW.take + 0.03) prop(5, 'waterball', fx, lerp(L + 6, ballY, easeOut(upK)), fz, 4.6 * easeOut(seg(TW.breach + 0.25, TW.breach + 0.95)), 0.95, WATER).h = 0.05 * (1 - seg(TW.coil, TW.coil + 0.8)) + 0.08 * seg(TW.take - 0.4, TW.take);

  // The wyrm.
  const S1 = MARK();
  const nose = SNOUT * 2.2;
  if (t > TW.breach - 0.12 && t < TW.slam + 1) {
    const s = t < TW.coil ? lerp(S1.sea - nose - 6, S1.coil + 4, easeOut(seg(TW.breach - 0.12, TW.coil))) : t < TW.turn ? lerp(S1.coil + 4, S1.coiled, seg(TW.coil, TW.turn)) : t < TW.take ? lerp(S1.coiled, S1.prey - nose, 0.35 * seg(TW.turn, TW.take) + 0.65 * easeIn(seg(TW.turn, TW.take))) : lerp(S1.prey - nose, S1.dive - nose + 4, seg(TW.take, TW.slam)) + 88 * Math.max(0, t - TW.slam);
    const w = prop(2, 'wyrm', fx, L, fz, 2.2, 1, WATER);
    [w.nx, w.nz, w.h, w.tx, w.m, w.k] = [sx, cz, s, longOf(0), 0, 0];
    w.ty = 0.25 + 0.5 * seg(TW.turn, TW.take);
    along(0, s, head);
    const [hx, hy, hz] = [X(head.x, head.z), L + head.y, Z(head.x, head.z)];
    if (t < TW.hand || t > TW.turn) key(5, '#9fe6ff', 26);
    // (Water coming off it all the way.)
    if (t < TW.slam) {
      const n = Math.floor(t * 30);
      if (n !== Math.floor((t - st.dt) * 30)) spray(hx, hy, hz, t < TW.coil || t > TW.turn ? 7 : 3, 3.5, 0.34, 2.2);
      for (let i = 0; i < 2; i++) {
        along(0, s - 6 - 50 * rnd(n, 20 + i), head);
        if (head.y > 0 && n % 2 === i) sparks(X(head.x, head.z), L + head.y - 1.6, Z(head.x, head.z), 2, 0.8, { life: 0.9, size: 0.22, color: FOAM, fadeTo: WATER, gravity: 14, drag: 0.2, spread: 1.6 });
      }
    }
  }
  if (on(TW.under)) sound('rumble', fx, fz, 130, 0.7);
  if (on(TW.whirl)) sound('dive', fx, fz, 130, 0.8);
  if (t > TW.whirl && t < TW.breach) {
    shake(0.25 * seg(TW.whirl, TW.breach));
    beats(TW.whirl + 0.2, TW.breach, 14, (i) => {
      const a = rnd(i, 11) * TAU;
      spray(fx + Math.cos(a) * 5, level + 0.2, fz + Math.sin(a) * 5, 5, 4);
    });
  }
  if (on(TW.breach)) {
    impact(0.1);
    shake(1.6);
    flash(0.35);
    punch(0.8);
    each((v) => chip(v, 0.16));
    spray(fx, L + 1, fz, 70, 20, 0.5, 4);
    sound('explosion', fx, fz, 160, 1);
    sound('finisher', fx, fz, 160, 0.8);
  }
  // Water thrown up round it, and the last of it after it.
  if (t > TW.breach - 0.02 && t < TW.breach + 2.1) {
    const k = seg(TW.breach, TW.breach + 2);
    const rise = easeOut(Math.min(1, k * 2.6)) * (1 - 0.85 * easeIn(seg(TW.breach + 0.7, TW.breach + 2)));
    const w = prop(3, 'surge', fx, L - 1.5, fz, 3 + 3.5 * k, 1 - easeIn(seg(TW.breach + 1.1, TW.breach + 2.1)), FOAM);
    [w.h, w.k, w.m, w.nx] = [19 * rise, 3 + 8 * k, 0.55 + 0.45 * k, 0.5];
    const v = prop(4, 'surge', fx, L - 1.5, fz, 5 + 13 * easeOut(k), 0.9 * (1 - easeIn(k)), FOAM);
    [v.h, v.k, v.m, v.nx] = [7.5 * rise, 3 + 4 * k, 0.9, -0.3];
  }
  if (on(TW.coil)) sound('dive', fx, fz, 130, 0.8);
  if (t > TW.coil && t < TW.take) beats(TW.coil, TW.turn, 6, () => each((v) => chip(v, 0.02)));
  if (on(TW.hand + 0.5)) {
    sound('slam', px, pz, 90, 0.8);
    shake(0.3);
  }
  if (on(TW.turn)) sound('dive', fx, fz, 160, 1);
  if (on(TW.take)) {
    impact(0.12);
    each((v) => chip(v, 0.12));
    spray(fx, ballY, fz, 60, 13, 0.5, 4);
    sound('hit_heavy', fx, fz, 160, 1);
  }
  if (t > TW.take && t < TW.slam) lines(0.7);
  if (on(TW.slam)) {
    impact(0.2);
    flash(0.8);
    shake(2.2);
    punch(1);
    crater(fx, fz, 6);
    each((v, i) => {
      finish(v, 0.5);
      fling(v, fx + 0.6 * Math.cos(i * 2.4), fz + 0.6 * Math.sin(i * 2.4), 6, 4, 0.05);
    });
    spray(fx, L + 1, fz, 90, 26, 0.6, 5);
    sound('explosion', fx, fz, 180, 1);
    sound('finisher', fx, fz, 180, 1);
  }
  if (struck > 0 && struck < 1.9) {
    const k = struck / 1.9;
    const rise = easeOut(Math.min(1, struck / 0.32)) * (1 - easeIn(seg(TW.slam + 0.45, TW.slam + 1.9)));
    const w = prop(3, 'surge', fx, level - 2, fz, 3 + 5 * easeOut(k), 1 - easeIn(k), FOAM);
    [w.h, w.k, w.m, w.nx] = [34 * rise, 4 + 12 * k, 0.6 + 0.4 * k, 0];
    const v = prop(4, 'surge', fx, level - 2, fz, 2 + sRing * 0.72, 1 - easeIn(seg(TW.slam + 0.3, TW.slam + 1.5)), FOAM);
    [v.h, v.k, v.m, v.nx] = [(14 - 7 * k) * Math.min(1, struck / 0.2), 5, 0.75, 0];
  }
  if (on(TW.ebb)) sound('cast_ice', fx, fz, 130, 1);
  // (It takes the snow with it, if there's any; and when it goes, it leaves some of itself lying.)
  if (on(TW.still)) sim.snow = undefined;
  if (on(TW.ebb + 0.4)) sim.flood = freshFlood(sim.arena, fx, fz);
  // What went up comes down.
  const rain = seg(TW.slam + 0.4, TW.slam + 1) * (1 - seg(TW.gone + 0.5, TW.end));
  if (rain > 0) prop(6, 'downpour', px, g, pz, 1, rain, FOAM);

  // It comes back, for whoever called it.
  if (t > TW.back - 0.1) {
    // (Clear of the land under its chin.)
    const bed = Math.max(g, ...[2, 5, 8, 11].map((d) => ground(XB(0, d), ZB(0, d)) - 0.5));
    const s = lerp(BOW().sea - 14, BOW().down, 1 - (1 - seg(TW.back, TW.bowed)) ** 2.2) + 0.12 * Math.sin((t - TW.bowed) * 2.2) * seg(TW.bowed - 0.3, TW.bowed + 0.2);
    const gone = seg(TW.gone, TW.gone + 0.95);
    if (gone < 1) {
      const w = prop(2, 'wyrm', px, bed, pz, 1, 1, WATER);
      [w.nx, w.nz, w.h, w.tx, w.m, w.k] = [bs, bc, s, longOf(1), 1, gone];
      w.ty = 0.08;
    }
    const k = seg(TW.back - 0.1, TW.back + 0.9);
    const [bx, bz] = [XB(-7, 25), ZB(-7, 25)];
    if (k < 1) {
      const w = prop(7, 'surge', bx, ground(bx, bz) - 0.3, bz, 1.8 + 2.4 * k, 1 - easeIn(k), FOAM);
      [w.h, w.k, w.m, w.nx] = [6 * easeOut(Math.min(1, k * 3)) * (1 - 0.7 * k), 2 + 2 * k, 0.8, 0.3];
    }
    if (gone > 0 && gone < 1 && Math.floor(t * 40) !== Math.floor((t - st.dt) * 40)) {
      for (let i = 0; i < 9; i++) {
        along(1, s + 7 - 34 * rnd(Math.floor(t * 40), 30 + i), head);
        const y = head.y * (1 - gone * gone);
        if (head.y > 0) sparks(XB(head.x, head.z), bed + y, ZB(head.x, head.z), 7, 1.6, { life: 1, size: 0.26, color: FOAM, fadeTo: WATER, gravity: 12, drag: 0.2, spread: 1.4 });
      }
    }
  }
  if (on(TW.back)) sound('dive', px, pz, 90, 0.5);
  if (on(TW.touch)) sound('cast_ice', px, pz, 60, 0.5);
  if (on(TW.gone + 0.3)) {
    const [bx, bz] = [XB(0, 5), ZB(0, 5)];
    for (let i = 0; i < 5; i++) spray(XB(0, 2 + 2.4 * i), ground(bx, bz) + 0.3, ZB(0, 2 + 2.4 * i), 14, 5, 0.3, 1.4);
    sound('dive', px, pz, 90, 0.6);
  }
  if (on(TW.gone)) sound('cast_ice', px, pz, 110, 1);
  if (on(TW.end - 0.15)) act('Idle', 0.3, true);

  // The shots.
  const at = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 0, roll = 0, ox = fx, oz = fz) => camAt(X(x, z, ox), y, Z(x, z, oz), X(tx, tz, ox), ty, Z(tx, tz, oz), fov, roll);
  if (t < TW.ring) {
    // The drop, close; and down with it.
    const k = easeIn(seg(TW.drop, TW.ring));
    at(1.5, lerp(up(0.66), g + 0.55, k), 1.9, -0.1, lerp(up(0.6), g + 0.05, k), 0.85, -14, 0, px, pz);
  } else if (t < TW.still) {
    // Out and up over their shoulder, the sea running out ahead.
    const k = easeOut(seg(TW.ring, TW.still));
    showAll();
    at(lerp(2.4, 7, k), Math.max(level, g) + lerp(1.6, 8.5, k), lerp(-1.5, -11, k), 0, Math.max(level, gF) + lerp(0.4, 1.5, k), lerp(6, D + 5, k), 4, 0, px, pz);
  } else if (t < TW.whirl) {
    // From over them, looking down into it.
    const k = seg(TW.still, TW.whirl);
    showAll();
    at(-3 + 5 * k, L + 25 - 3 * k, -12 + 2 * k, 0, L, 0.5, 2, 0.05 - 0.1 * k);
  } else if (t < TW.breach) {
    // Down at the water, as it goes round.
    const k = seg(TW.whirl, TW.breach);
    showAll();
    at(-9 + 2 * k, L + 3.4 - 0.8 * k, -11 + k, 0, L - 1.2 * k, 0, 4, -0.06);
  } else if (t < TW.coil) {
    // Up it comes, against the moon.
    const k = easeOut(seg(TW.breach, TW.coil));
    showAll();
    at(-7 - 3 * k, L + 3 + 4 * k, -19 - 11 * k, 0, L + lerp(7, 19, easeOut(seg(TW.breach, TW.breach + 0.6))), 0, 10, -0.05 * (1 - k));
  } else if (t < TW.hand) {
    // Round them, up there.
    const a = -1.95 + 0.6 * seg(TW.coil, TW.hand);
    showAll();
    camAt(X(Math.cos(a) * 34, Math.sin(a) * 34), ballY - 3, Z(Math.cos(a) * 34, Math.sin(a) * 34), fx, ballY - 0.5, fz, 8, 0.04);
  } else if (t < TW.turn) {
    // A hand, shut and pulled down, and all that over it.
    at(1.3, up(0.32), 2.6, -0.05, up(0.7), 0, 2, 0.05, px, pz);
  } else if (t < TW.take) {
    // Its face, coming over.
    const k = seg(TW.turn, TW.take);
    showAll();
    at(-15 + 3 * k, ballY - 2.5, -23 + 2 * k, -1, ballY + lerp(12, 7, sm(k)), 3, 12, -0.06);
  } else if (t < TW.ebb) {
    // Down, the whole way; and what it does to the sea.
    const k = easeIn(seg(TW.take, TW.slam));
    const o = easeOut(seg(TW.slam, TW.ebb));
    showAll();
    at(9 + 5 * o, L + 12.5 + 3 * o, -27 - 13 * o, 0, lerp(ballY - 4, L + 5, k) + 6 * o, 0, 12, 0.05);
  } else if (t < TW.back) {
    // The sea going out, and them left standing in the rain.
    const k = seg(TW.ebb, TW.back);
    showAll();
    at(3.5 - k, Math.max(level, g) + lerp(5, 1.9, sm(k)), -8.5 + 2.5 * k, 0, up(0.6), 4, 4, 0, px, pz);
  } else {
    // The two of them.
    const k = sm(seg(TW.back, TW.touch));
    showAll();
    const [cx, cy, cz1] = [lerp(5.6, 6.4, k), g + lerp(1.5, 2.3, k), lerp(-3.6, 0.4, k)];
    camAt(XB(cx, cz1), Math.max(cy, ground(XB(cx, cz1), ZB(cx, cz1)) + 0.9), ZB(cx, cz1), XB(lerp(-2, -0.3, k), lerp(8, 3.4, k)), g + lerp(4, 1.9, k), ZB(lerp(-2, -0.3, k), lerp(8, 3.4, k)), 8);
  }
}
defineMove('tidewyrm', 'Tidewyrm', tidewyrm, TW.end, 22, 12);
setBlast('tidewyrm', 46);
