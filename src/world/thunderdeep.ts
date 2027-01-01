/* Thunderdeep: what Tidewyrm turns into when Skyfang Drake is carried with it, and you say so in time (see duets.ts). The sea's
   already in over the field when the lightning gets to it. (oversea.ts has where Tidewyrm leaves things; drakeway.ts the way the
   drakes go; props23.ts the sea with lightning in it.) */
import * as THREE from 'three';
import { act, apart, bareHands, beats, bolt, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { drakeway, END, OFF, PACE, THICK } from './drakeway';
import { freshFlood } from './floodwater';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG } from './moves8';
import { FOAM, overSea, WATER } from './oversea';
import { type Beat, flow, type Stance } from './stance';
import { along } from './wyrmway';

const BLUE = '#4fc8ff';
const CORE = '#eafaff';
const STORM = '#0a0d22';
const DEEP = '#03101e';

const D = {
  spark: 0.35, // a hand up out of the sea, and the clouds come over
  strike: 1.25, // it comes down on the wyrm, and stays in it
  drakes: 2.15, // and out of the same clouds, two more
  off: 3.5, // (they leave the ring)
  hand: 4.0, // a hand, pulled down
  turn: 4.45,
  take: 5.1,
  plunge: 5.75, // all three of them into the sea
  step: 6.55, // whoever called them steps up off the water
  lit: 7.35, // and it's all lit
  blow: 8.45, // and all of it goes back where it came from
  ebb: 9.35,
  end: 11.3,
};

const LOW: Partial<Stance> = { drop: 0.05, r: [-0.4, -0.8, 0.2], l: [0.4, -0.84, 0.05], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: -0.15 };
const RAISED: Partial<Stance> = { drop: 0.03, lean: -0.2, twist: 0.15, r: [-0.16, 0.97, 0.16], l: [0.5, -0.72, -0.1], rf: [-0.36, 0, 0.2], lf: [0.36, 0, -0.22], nod: -0.45 };
const PULLED: Partial<Stance> = { drop: 0.45, lean: 0.36, twist: 0.35, r: [-0.24, -0.64, 0.52], l: [0.62, -0.35, -0.4], rf: [-0.46, 0, 0.36], lf: [0.44, 0, -0.42], nod: 0.05 };
const RISING: Partial<Stance> = { lean: -0.06, r: [-0.62, -0.5, 0.25], l: [0.62, -0.5, 0.25], rp: 0.7, lp: 0.7, rf: [-0.14, -0.96, 0.05], lf: [0.18, -0.78, 0.3], hang: 1, nod: 0.3 };
const CLOSED: Partial<Stance> = { ...RISING, lean: 0.1, r: [-0.12, -0.05, 0.62], l: [0.5, -0.62, -0.1], nod: 0.35 };
const FLUNG: Partial<Stance> = { ...RISING, lean: -0.25, r: [-0.4, 0.9, 0.12], l: [0.45, 0.86, 0.12], nod: -0.5 };
const RESTED: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.1 };
const AFLOAT: Partial<Stance> = { lean: -0.1, r: [-0.8, 0.35, 0.4], l: [0.8, 0.3, 0.4], rf: [-0.25, -0.85, 0.2], lf: [0.25, -0.85, -0.2], hang: 1, nod: -0.15 };
const SHOCKED: Partial<Stance> = { lean: -0.42, r: [-0.95, 0.2, -0.1], l: [0.95, 0.2, -0.1], rf: [-0.4, -0.85, -0.2], lf: [0.4, -0.85, 0.2], hang: 1, nod: -0.6 };

const at = new THREE.Vector3();
const spray = (x: number, y: number, z: number, n: number, speed: number, size = 0.3, spread = 1) => sparks(x, y, z, n, speed, { life: 1.1, size, color: FOAM, fadeTo: WATER, gravity: 13, drag: 0.4, spread });
const arcs = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: BLUE, drag: 4 });

/**
 * Thunderdeep (11.3 s, after 8.9 s of Tidewyrm). The wyrm's wound round them, up there against the moon. The clouds come over it;
 * whoever called it has a hand up, and it's the wyrm that's struck, and it keeps it. Two drakes of the same come down out of
 * the clouds and go round it. A hand's pulled down: all three, and everybody, into the sea. Then nothing. It goes flat. There
 * are lights going round, down there. The caster steps up off the water, for they know what's coming: and the whole sea
 * lights, from the middle to the edge of the world, with everybody else still in it. And up it all goes, sea and lightning
 * together, back into the clouds.
 */
function thunderdeep() {
  const s = overSea();
  const { c, t, PX, PZ, eye, from, tick, MID, fx, fz, gF, L, ballY, sx, cz, n } = s;
  c.color = BLUE;
  c.core = CORE;
  bareHands();
  const struck = t - D.blow;
  const out = easeIn(seg(D.ebb, D.ebb + 1.05));
  const level = lerp(L, Math.min(gF, s.gC) - 2.2, out);
  dark(0.72 * (1 - seg(D.end - 0.9, D.end - 0.05)), DEEP);
  s.night(1, 3.6 * seg(D.end - 1.2, D.end - 0.05));
  slow(t < D.ebb ? 0.03 : lerp(0.15, 0.5, seg(D.ebb + 0.6, D.end)));
  if (t < D.end - 0.06) apart();
  showAll();
  if (on(0)) act('Idle', D.end, true);

  // ---- The caster: on the water; up off it; and let down again.
  pose(flow(t, [[0, LOW], [0.1, LOW], [D.spark + 0.35, RAISED], [D.hand - 0.05, RAISED], [D.hand + 0.12, RAISED], [D.hand + 0.3, PULLED], [D.plunge + 0.4, PULLED], [D.step - 0.05, LOW], [D.step + 0.35, RISING], [D.lit - 0.3, RISING], [D.lit - 0.04, CLOSED], [D.blow - 0.12, CLOSED], [D.blow + 0.08, FLUNG], [D.ebb, FLUNG], [D.ebb + 0.9, RISING], [D.ebb + 1.25, RESTED], [D.end, RESTED]] as Beat[]));
  const off = 2.6 * sm(seg(D.step, D.step + 0.6)) * (1 - sm(seg(D.ebb + 0.15, D.ebb + 1.2)));
  stand(c.px, c.pz, c.yaw, s.afloat(level) + off);
  const [px, pz] = [c.px, c.pz];
  if (off > 0.05) {
    // (What they're standing on: there isn't much of it.)
    const w = prop(9, 'surge', px, level - 0.4, pz, 0.35, 0.8 * Math.min(1, off), FOAM);
    [w.h, w.k, w.m, w.nx] = [off + 0.5, 0.35, 0.35, 1.4];
  }

  // ---- The sea.
  const under = seg(D.plunge + 0.45, D.lit - 0.25);
  const sunk = 5 * easeOut(seg(D.plunge, D.plunge + 0.12)) * (1 - sm(seg(D.plunge + 0.2, D.plunge + 0.75))) + (struck > 0 ? 6 * easeOut(Math.min(1, struck / 0.1)) * (1 - seg(D.blow + 0.4, D.ebb + 0.3)) : 0);
  const ring = struck > 0 ? 66 * easeOut(Math.min(1, struck / 1.4)) : 40 * easeOut(seg(D.plunge, D.plunge + 1.1));
  const tall = struck > 0 ? 9 * Math.min(1, struck / 0.12) * (1 - seg(D.blow + 0.4, D.blow + 1.2)) : t > D.plunge ? 4 * (1 - seg(D.plunge + 0.2, D.plunge + 0.75)) : 0;
  const wet = 1 - 0.9 * seg(D.ebb + 0.85, D.ebb + 1.1);
  if (t < D.ebb + 1.1) {
    if (t < D.lit) {
      // (Something going round, down there: brighter, and faster.)
      const p = s.sea('sea', level, seg(D.plunge + 0.45, D.plunge + 0.8) * Math.min(1, (1 - under) * 8), Math.atan2(cz, sx) + 2 + 9 * (0.6 * under + 0.4 * under * under), sunk, ring, tall, wet);
      p.a = wet;
    } else s.sea('voltsea', level, 90 * easeOut(seg(D.lit, D.lit + 0.45)), (1 + 0.5 * seg(D.blow - 0.3, D.blow)) * (1 - seg(D.blow + 0.35, D.ebb + 0.2)), sunk, ring, tall, wet);
  }

  // ---- The clouds, over the moon.
  const come = sm(seg(0.1, D.strike));
  const gone = 1 - seg(D.end - 1.4, D.end - 0.3);
  const over = L + 47;
  for (let i = 0; i < 3; i++) {
    const w = 2.1 * i + 0.4;
    const far = 34 * (1 - come) + (i ? 15 : 0);
    const p = prop(10 + i, 'cloud', fx + Math.cos(w) * far, over + (i ? 5 : 0), fz + Math.sin(w) * far, i ? 44 : 56, 0.93 * come * gone, STORM);
    p.h = 0.16 + 0.5 * Math.max(0, Math.sin(t * 9 + i * 2)) * (Math.floor(t * 7 + i) % 3 ? 0 : 1) + (struck > 0 ? 0.9 * (1 - seg(D.blow, D.blow + 0.8)) : 0);
  }

  // ---- The wyrm; and what's in it from when it's struck.
  const has = seg(D.strike, D.strike + 0.08);
  if (t < D.plunge + 0.8) {
    const w = s.wyrm(D.turn, D.take, D.plunge);
    w.p.ty = 0.25 + has * (0.9 + 0.5 * rnd(Math.floor(t * 17), 3));
    along(0, w.at, at);
    const place = (far: number) => {
      along(0, far, at);
      return [fx + cz * at.x + sx * at.z, L + at.y, fz - sx * at.x + cz * at.z] as const;
    };
    if (has > 0 && t < D.plunge && tick(24)) {
      const q = Math.floor(t * 24);
      // (It runs along it, and off it, one coil to the next.)
      for (let i = 0; i < 3; i++) {
        const far = w.at - 4 - 44 * rnd(q, i);
        const [x, y, z] = place(far);
        const [x2, y2, z2] = place(far - 3.5 - 2 * rnd(q, i + 4));
        const o = 2.6;
        if (y > L) bolt(x + (rnd(q, i + 8) - 0.5) * o, y + 2, z + (rnd(q, i + 9) - 0.5) * o, x2, y2 + 1.8, z2, 0.09, 0.12, CORE);
        if (i === 0 && y > L) arcs(x, y, z, 5, 9);
      }
      const [hx, hy, hz] = place(w.at);
      arcs(hx, hy, hz, 4, 7);
      light(hx, hy, hz, 9, 24, 0.08, BLUE);
    }
    if (on(D.strike)) {
      const [hx, hy, hz] = place(w.at);
      for (let i = 0; i < 4; i++) bolt(fx + 9 * (rnd(i, 1) - 0.5), over - 6, fz + 9 * (rnd(i, 2) - 0.5), hx, hy + 1, hz, i ? 0.16 : 0.42, 0.34 + 0.05 * i, i ? BLUE : '#ffffff');
      arcs(hx, hy, hz, 40, 16);
      card({ tile: 'flare', x: hx, y: hy, z: hz, size: 26, life: 0.24, face: 'camera', hot: 1, color: CORE });
    }
  }
  if (on(D.spark)) sound('charge', px, pz, 90, 1);
  if (t > D.spark && t < D.strike + 0.1) {
    const h = grip();
    light(h.x, h.y + 0.2, h.z, 4, 9, 0.08, BLUE);
    if (tick(22)) {
      arcs(h.x, h.y + 0.12, h.z, 3, 3);
      bolt(h.x, h.y + 0.1, h.z, h.x + 1.1 * (rnd(n, 1) - 0.5), h.y + 0.5 + 0.7 * rnd(n, 2), h.z + 1.1 * (rnd(n, 3) - 0.5), 0.022, 0.08, CORE);
    }
  }
  if (on(D.spark + 0.2)) sound('rumble', fx, fz, 150, 0.8);
  if (on(D.strike)) {
    impact(0.12);
    flash(0.55);
    shake(1.5);
    punch(0.9);
    sound('thunder', fx, fz, 170, 1);
    sound('cast_lightning', fx, fz, 170, 1);
  }

  // ---- The drakes.
  const bY = L + 40;
  const drake = (i: number) => {
    const far = OFF[i] + PACE * (t - D.off) + (END[i] - OFF[i] - PACE * (D.plunge - D.off)) * seg(D.off, D.plunge) ** 2;
    const place = (f: number) => {
      const p = drakeway(i, f, at);
      return { x: fx + cz * p.x + sx * p.z, y: bY + p.y, z: fz - sx * p.x + cz * p.z };
    };
    const h = place(far);
    const b = place(far - 9);
    const p = propTo(5 + i, 'serpent', fx, bY, fz, b.x, b.y + 5, b.z, THICK, seg(D.drakes + 0.2 * i, D.drakes + 0.25 + 0.2 * i), BLUE);
    [p.nx, p.nz, p.h, p.m] = [sx, cz, far, i];
    if (t > D.turn || Math.floor(t * 20) % 3 === i) arcs(h.x, h.y, h.z, 3, 6);
    // (And between them and it.)
    if (tick(9) && t < D.turn) bolt(h.x, h.y, h.z, fx + 8 * (rnd(n, i) - 0.5), ballY + 6 * (rnd(n, i + 3) - 0.5), fz + 8 * (rnd(n, i + 5) - 0.5), 0.07, 0.14, CORE);
  };
  if (t > D.drakes && t < D.plunge) {
    drake(0);
    drake(1);
  }
  for (const i of [0, 1])
    if (on(D.drakes + 0.2 * i)) {
      sound(i ? 'cast_lightning' : 'thunder', fx, fz, 170, 1);
      shake(0.7);
      flash(0.18);
    }
  if (on(D.hand + 0.2)) {
    sound('cast_whoosh', px, pz, 90, 1);
    shake(0.3);
  }
  if (on(D.turn)) sound('dive', fx, fz, 170, 1);

  // ---- Those caught.
  const float = (i: number) => {
    const a = i * 2.4 + 0.25 * (t - D.plunge);
    const r = 2.2 + 1.35 * Math.sqrt(i);
    return { x: fx + Math.cos(a) * r, z: fz + Math.sin(a) * r };
  };
  each((v, i) => {
    if (t >= D.blow) return;
    const h = s.hung(v, i);
    if (t < D.plunge) {
      const k = easeIn(seg(D.take, D.plunge));
      hold(v, h.x, lerp(h.y, L - 3, k), h.z, false, 1.1 + 0.8 * rnd(i, 6) + (k ? 3 : 0));
      v.stance = { ...flow(0, [[0, HUNG]]) };
      return;
    }
    // (Up again, a head at a time, in a sea with nothing in it.)
    const w = float(i);
    const size = v.u.def.scale;
    const rise = sm(seg(D.plunge + 0.35 + 0.05 * (i % 5), D.plunge + 0.95 + 0.05 * (i % 5)));
    const jolt = t > D.lit + 0.08 ? 0.22 * (rnd(Math.floor(t * 24), i) - 0.5) : 0;
    hold(v, w.x + jolt, L + lerp(-4, -1.15 * size + 0.14 * Math.sin(t * 2.4 + i * 1.7), rise) + (jolt ? 0.25 : 0), w.z - jolt);
    v.stance = t > D.lit + 0.05 ? { ...flow(0, [[0, SHOCKED]]) } : { ...flow(0, [[0, AFLOAT]]) };
  });
  const strike = (frac: number, size: number) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, BLUE);
  });
  if (on(D.strike + 0.06)) strike(0.09, 2);
  if (t < D.turn) beats(D.drakes + 0.5, D.turn, 6, () => strike(0.02, 1.4));
  if (t < D.plunge) s.ball(7).h = 0.05 * has + 0.09 * seg(D.take - 0.4, D.take);
  if (t > D.strike && t < D.plunge) light(fx, ballY - 3, fz, 12, 34, 0.08, BLUE);

  // ---- In they all go.
  if (t > D.take && t < D.plunge) lines(0.7);
  if (on(D.plunge)) {
    impact(0.16);
    flash(0.6);
    shake(2);
    punch(1);
    strike(0.12, 2.6);
    spray(fx, L + 1, fz, 90, 24, 0.6, 5);
    for (let i = 0; i < 5; i++) bolt(fx + 5 * (rnd(i, 21) - 0.5), over - 6, fz + 5 * (rnd(i, 22) - 0.5), fx, L, fz, 0.3, 0.3, CORE);
    sound('explosion', fx, fz, 180, 1);
    sound('thunder', fx, fz, 180, 0.7);
    sound('splash', fx, fz, 180, 1);
  }
  s.burst(3, D.plunge, 1.1, 30, 13);
  if (t > D.plunge + 0.5 && t < D.lit && tick(5)) light(fx, L - 1, fz, 3, 14, 0.2, BLUE);
  if (on(D.plunge + 0.9)) sound('rumble', fx, fz, 130, 0.5);
  if (on(D.step)) sound('cast_ice', px, pz, 90, 0.6);

  // ---- And it's lit.
  if (on(D.lit)) {
    frame(0.06, '#dff6ff');
    flash(0.7);
    shake(1.6);
    punch(1.1);
    strike(0.12, 2.6);
    sound('thunder', fx, fz, 190, 1);
    sound('cast_lightning', fx, fz, 190, 1);
    sound('boom', fx, fz, 190, 0.8);
  }
  if (t > D.lit && t < D.blow) {
    light(fx, L + 2, fz, 22, 60, 0.08, BLUE);
    shake(0.4 + 0.5 * seg(D.lit, D.blow));
    if (tick(26)) {
      for (let i = 0; i < 3; i++) {
        const a = rnd(n, i) * 6.283;
        const r = 3 + 22 * rnd(n, i + 5);
        const [x, z] = [fx + Math.cos(a) * r, fz + Math.sin(a) * r];
        bolt(x, L, z, x + 3 * (rnd(n, i + 9) - 0.5), L + 2 + 5 * rnd(n, i + 12), z + 3 * (rnd(n, i + 14) - 0.5), 0.06, 0.12, CORE);
        spray(x, L + 0.2, z, 3, 5, 0.22, 0.5);
      }
      const v = c.victims[n % Math.max(1, c.victims.length)];
      if (v) {
        const a = float((n + 3) % Math.max(2, c.victims.length));
        bolt(vx(v), midY(v), vz(v), a.x, L + 0.6, a.z, 0.07, 0.12, '#ffffff');
      }
    }
    beats(D.lit + 0.15, D.blow - 0.15, 4, () => strike(0.03, 1.6));
  }

  // ---- And up.
  if (on(D.blow)) {
    frame(0.1, '#ffffff');
    impact(0.22);
    flash(1);
    shake(2.3);
    punch(1.7);
    crush(fx, fz, 14);
    crater(fx, fz, 8);
    shock(fx, fz, 80, 1.4, 0, CORE);
    shock(fx, fz, 50, 1.1, 0.16, BLUE, 'ring');
    light(fx, L + 12, fz, 40, 120, 1.2, BLUE);
    each((v, i) => {
      if (v.big) Object.assign(v, { x: v.hx, y: v.hy, z: v.hz });
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.2, CORE);
      fling(v, fx, fz, 8 + (i % 3) * 2, 14 + (i % 2) * 4, 0.12);
    });
    spray(fx, L + 1, fz, 110, 30, 0.7, 6);
    sound('explosion', fx, fz, 200, 1);
    sound('finisher', fx, fz, 200, 1);
    sound('thunder', fx, fz, 200, 1);
  }
  s.burst(3, D.blow, 1.9, 58, 16);
  s.burst(4, D.blow + 0.05, 1.5, 30, 40);
  if (t > D.blow && t < D.blow + 1.25) {
    const k = seg(D.blow, D.blow + 1.25);
    const b = propTo(8, 'beam', fx, L - 2, fz, fx, over - 2, fz, 6.5 * (1 - 0.75 * k) * (0.85 + 0.3 * rnd(n, 2)), 1 - easeIn(k), '#9fdcff');
    b.h = 1;
    if (tick(28)) for (let i = 0; i < 4; i++) {
      const a = rnd(n, i) * 6.283;
      const r = 3 + 12 * rnd(n, i + 4) * (0.4 + k);
      bolt(fx + Math.cos(a) * r, L, fz + Math.sin(a) * r, fx + Math.cos(a + 0.7) * r * 1.6, over - 4, fz + Math.sin(a + 0.7) * r * 1.6, 0.16, 0.16, i % 2 ? BLUE : '#ffffff');
    }
    shake(0.9 * (1 - k));
  }
  if (on(D.ebb)) sound('cast_ice', fx, fz, 130, 1);
  if (on(D.strike)) st.sim.snow = undefined;
  if (on(D.ebb + 0.4)) st.sim.flood = freshFlood(st.sim.arena, fx, fz);
  const rain = seg(D.blow + 0.5, D.blow + 1) * (1 - seg(D.end - 0.8, D.end - 0.1));
  if (rain > 0) prop(13, 'downpour', px, Math.max(level, ground(px, pz)), pz, 1, rain, FOAM);
  if (t > D.ebb + 0.4 && tick(3) && t < D.end - 0.7) {
    // (The last of it, in the clouds.)
    const a = rnd(n, 41) * 6.283;
    bolt(fx + Math.cos(a) * 24, over - 5, fz + Math.sin(a) * 24, fx + Math.cos(a + 0.5) * 34, over - 14, fz + Math.sin(a + 0.5) * 34, 0.12, 0.18, BLUE);
  }

  // ---- The shots.
  if (t < D.strike) {
    // Behind them, low: a hand up, and the clouds shutting on the moon.
    const k = sm(seg(0, D.strike));
    const e = { x: PX(from - 3.6 + 0.7 * k, 1.7), y: Math.max(L + 0.7, up(0.35)), z: PZ(from - 3.6 + 0.7 * k, 1.7) };
    camAt(e.x, e.y, e.z, PX(MID, -1), lerp(up(1.1) + 5, L + 25, k), PZ(MID, -1), 18, 0.03);
    key(3, '#bfe6ff', 9);
  } else if (t < D.drakes) {
    // Off to the side: the wyrm, and it going in.
    const k = seg(D.strike, D.drakes);
    camAt(PX(MID - 25 + 3 * k, -25), L + 13, PZ(MID - 25 + 3 * k, -25), fx, ballY + 5, fz, 14, -0.05);
    key(6, '#bfe6ff', 40);
  } else if (t < D.hand) {
    // Round the three of them.
    const a = -2.25 + 0.75 * seg(D.drakes, D.hand);
    camAt(fx + (cz * Math.sin(a) + sx * Math.cos(a)) * 50, L + 7, fz + (-sx * Math.sin(a) + cz * Math.cos(a)) * 50, fx, ballY + 4, fz, 16, 0.06);
  } else if (t < D.turn) {
    // The hand.
    const e = { x: PX(from + 2.7, 1.2), z: PZ(from + 2.7, 1.2) };
    camAt(e.x, up(0.38), e.z, PX(from), up(0.72), PZ(from), 4, 0.06);
    key(9, '#d6f0ff', 9);
    light(PX(from + 1.6, 1.4), up(0.95), PZ(from + 1.6, 1.4), 5, 7, 0.08, '#cfeaff');
  } else if (t < D.plunge + 0.42) {
    // Down with them.
    const k = easeIn(seg(D.turn, D.plunge));
    const b = seg(D.plunge, D.plunge + 0.42);
    camAt(PX(MID - 30 - 5 * b, 11), L + 9 + 3 * b, PZ(MID - 30 - 5 * b, 11), fx, lerp(ballY + 6, L + 4, k) + 6 * b, fz, 14, 0.05);
  } else if (t < D.step) {
    // From right over it: nobody; heads; and something under them.
    const k = seg(D.plunge + 0.42, D.step);
    camAt(PX(MID - 19 + 2 * k), L + 15 - 3 * k, PZ(MID - 19 + 2 * k), fx, L - 1, fz, 6, 0.06 - 0.1 * k);
    key(4, '#bfe6ff', 40);
  } else if (t < D.lit) {
    // One of them isn't in it any more.
    const k = sm(seg(D.step, D.lit));
    const e = { x: PX(from + 4.6 - 0.5 * k, -2), z: PZ(from + 4.6 - 0.5 * k, -2) };
    camAt(e.x, L + 0.75, e.z, PX(from), L + lerp(1.4, 3.1, k), PZ(from), 6, -0.04);
    key(3, '#bfe6ff', 9);
  } else if (t < D.blow) {
    // All of it, over their shoulder.
    const k = seg(D.lit, D.blow);
    camAt(PX(from - 6.5 - k, 3.2), L + 7 + k, PZ(from - 6.5 - k, 3.2), PX(MID + 4), L + 0.5, PZ(MID + 4), 12, 0.03);
  } else if (t < D.ebb + 0.7) {
    // And from a long way off, for there's no nearer place to see it from.
    const k = easeOut(seg(D.blow, D.ebb + 0.7));
    camAt(PX(MID - 44 - 9 * k, 20), L + 7 + 3 * k, PZ(MID - 44 - 9 * k, 20), fx, L + 21 + 3 * k, fz, 16, -0.04);
  } else {
    const k = sm(seg(D.ebb + 0.7, D.end));
    const e = eye(from + 4.2 - 0.6 * k, 1.9 - 0.4 * k, 1.1, 0.6);
    camAt(e.x, Math.max(e.y, level + 0.6, up(0.45)), e.z, PX(from), up(0.68), PZ(from), 6);
    key(3, '#cfeaff', 7);
  }
}
defineMove('thunderdeep', 'Thunderdeep', thunderdeep, D.end, 22, 14);
setBlast('thunderdeep', 40);
