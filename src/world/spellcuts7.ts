/* The great spells, third telling: Black Pyre and Genesis, each a scene of this game's own making with the caster in it
   from first to last (see moves.ts and spellcuts.ts for how a cut reads, props11.ts for what these two are made of). */
import { act, aside, apart, bareHands, beats, camAt, card, chip, clamp01, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, gripL, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { FALLS, meteorAt, RAIN } from './meteors';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------------
// Black Pyre (shadow).

const PYRE = '#9a3dff';
const PYRE_CORE = '#f0d8ff';
const NIGHT = '#0a0316';

const BP = {
  lit: 0.35, // a black flame over their palm
  tip: 1.5, // the hand turned over: it falls
  land: 1.8, // where it lands the ground takes fire
  ring: 2.55, // round them
  leap: 2.75, // it stands up, a wall
  up: 3.5, // and closes, and throws them up
  sea: 4.5, // the whole field goes
  climb: 5.4, // a mountain of it climbs to them
  peak: 6.6,
  draw: 7.2, // all of it drawn up into one place
  sun: 8.0, // a black sun
  fist: 9.9, // the hand shut
  fall: 10.4, // brought down
  hit: 11.35,
  away: 13.1, // walking out of it
  end: 15.2,
};

const PALM: Partial<Stance> = { drop: 0.08, lean: 0.02, twist: 0.15, r: [-0.42, -0.08, 0.6], rp: -0.8, l: [0.4, -0.85, 0.05], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.2 };
const TIPPED: Partial<Stance> = { ...PALM, r: [-0.35, -0.12, 0.75], rp: 1, nod: 0.3 };
const RISEN: Partial<Stance> = { drop: 0.3, lean: -0.12, r: [-0.75, 0.45, 0.35], l: [0.75, 0.45, 0.35], rp: -0.6, lp: -0.6, rf: [-0.48, 0, 0.25], lf: [0.48, 0, -0.3], nod: -0.2 };
const REACHING: Partial<Stance> = { drop: 0.2, lean: -0.22, twist: 0.12, r: [-0.2, 0.96, 0.2], l: [0.5, -0.6, -0.15], rf: [-0.45, 0, 0.25], lf: [0.45, 0, -0.3], nod: -0.5 };
const DRAGGED: Partial<Stance> = { drop: 0.8, lean: 0.7, twist: -0.2, r: [-0.1, -0.6, 0.72], l: [0.6, -0.15, -0.35], rf: [-0.55, 0, 0.5], lf: [0.5, 0, -0.6], nod: -0.45 };
const STROLL_R: Partial<Stance> = { drop: 0.1, lean: 0.04, rf: [-0.14, 0.04, 0.42], lf: [0.14, 0.05, -0.45], r: [-0.34, -0.88, -0.24], l: [0.34, -0.84, 0.3], nod: 0.06 };
const STROLL_L: Partial<Stance> = { ...STROLL_R, rf: [-0.14, 0.05, -0.45], lf: [0.14, 0.04, 0.42], r: [-0.34, -0.84, 0.3], l: [0.34, -0.88, -0.24] };
const STOOD: Partial<Stance> = { drop: 0.05, lean: 0, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.1 };

/** A pyre standing on the ground there. */
function pyreAt(slot: number, x: number, z: number, r: number, h: number, seed: number, a = 1) {
  const p = prop(slot, 'pyre', x, ground(x, z), z, r, a, PYRE);
  p.h = h;
  p.k = 0;
  p.m = seed;
  return p;
}
/** A tongue of violet fire, there and gone. */
const flicker = (x: number, z: number, size: number, salt: number, lift = 0) => card({ book: 'fire', loop: 26, phase: rnd(salt, 2) * 32, x, y: ground(x, z) - 0.2 + lift, z, size: size * (0.7 + 0.6 * rnd(salt, 3)), tall: 1.7, life: 0.55, face: 'stand', color: PYRE, hot: 0.7, alpha: 0.9 });
const embers = (x: number, y: number, z: number, n: number, spread: number, rise = 3) => sparks(x, y, z, n, 2.5, { life: 1.4, size: 0.2, color: PYRE_CORE, fadeTo: PYRE, gravity: -rise, drag: 0.8, spread });

/**
 * Black Pyre (15.2 s). A black flame, burning only at its edge, stands on the caster's palm. They turn the hand over; it
 * drops; where it lands the ground takes fire and it runs out at the foe and round them, stands up in a wall, closes, and
 * throws them into the sky. The whole field goes: the land burns black and splits, pyres stand up all over it, and a
 * mountain of it climbs to where they hang. Then every flame on the field is drawn up into one place, and there's a black
 * sun there with a ring of fire about it and them going round in the ring. The caster shuts their hand on it and drags it
 * down. A breath of nothing; and it goes up as high as the sky. The caster walks out of it, their back to it, embers
 * coming down like snow.
 */
function blackpyre() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = PYRE;
  c.core = PYRE_CORE;
  bareHands();
  const AT = Math.min(from, -9.5);
  const MID = 7; // (where the sun hangs, and comes down: beyond where they stood)
  const HIGH = g0 + 16;
  const SUN = 6.4;
  dark(t < BP.hit ? 0.72 * sm(seg(0, 0.6)) + 0.18 * sm(seg(BP.leap, BP.sea)) : 0.95 * (1 - sm(seg(BP.end - 0.9, BP.end - 0.1))), NIGHT);
  if (t < BP.end - 0.06) apart();
  if (t >= BP.tip) showAll();
  else aside();
  slow(t < BP.hit ? 0.03 : lerp(0.3, 0.8, seg(BP.hit + 0.3, BP.hit + 1.2)));
  if (on(0)) act('Idle', BP.end, true);

  // ---- The caster.
  const gone = t >= BP.away;
  const steps = (t - BP.away) / 0.42;
  const mine: Beat[] = [[0, STOOD], [BP.lit, PALM], [BP.tip - 0.05, PALM], [BP.tip + 0.14, TIPPED], [BP.ring, TIPPED], [BP.leap + 0.1, RISEN], [BP.draw, RISEN], [BP.sun, REACHING], [BP.fall, REACHING], [BP.fall + 0.22, DRAGGED], [BP.away - 0.3, DRAGGED], [BP.away, STOOD, 'cut']];
  for (let i = 0; i < 4; i++) mine.push([BP.away + 0.42 * (i + 0.5), i % 2 ? STROLL_L : STROLL_R]);
  mine.push([BP.away + 1.9, STOOD]);
  pose(flow(t, mine));
  const me = gone ? lerp(AT - 1, AT - 4.2, clamp01(steps / 4.3)) : t < BP.tip ? from : AT; // (moved while the shot changes)
  stand(PX(me), PZ(me), gone ? c.yaw + Math.PI : c.yaw);
  const p = st.p;

  // ---- Those caught.
  const lift = easeOut(seg(BP.up, BP.up + 0.9));
  const hung = g0 + 14;
  const drawn = sm(seg(BP.draw + 0.1, BP.sun + 0.5));
  const drop = easeIn(seg(BP.fall, BP.hit));
  const sunY = lerp(HIGH, g0 + 1, drop);
  each((v, i) => {
    if (t >= BP.hit) return;
    const lone = c.victims.length < 2;
    if (t < BP.up) {
      hold(v, v.hx, v.hy, v.hz);
      v.stance = flow(t, [[0, WARY], [BP.ring, WARY], [BP.leap + 0.2, CRANED]]);
      return;
    }
    // Up out of the ring; hung there, turning; then round in the disc of the sun, and down with it.
    const a0 = i * 2.4 + 0.5;
    const spread = lone ? 0 : 1.6 + 0.9 * Math.sqrt(i);
    const hx = lerp(v.hx, PX(Math.cos(a0) * spread, Math.sin(a0) * spread), lift);
    const hz = lerp(v.hz, PZ(Math.cos(a0) * spread, Math.sin(a0) * spread), lift);
    const hy = lerp(v.hy, hung + 0.9 * Math.sin(t * 2 + i * 1.7), lift);
    const w = a0 + 1.5 * (t - BP.draw) + 5 * drop;
    const out_ = SUN * (1.75 + 0.22 * (i % 3)) * (1 - 0.45 * drop);
    const d = MID + Math.cos(w) * out_;
    const e = Math.sin(w) * out_;
    hold(v, lerp(hx, PX(d, e), drawn), lerp(hy, sunY + (Math.cos(w) * 0.8 - Math.sin(w) * 0.2) * out_ * (1 - drop), drawn), lerp(hz, PZ(d, e), drawn), true, 2.2 * lift + 2 * drop, 1);
    v.stance = { ...flow(0, [[0, HUNG]]) };
    if (t > BP.up && t < BP.up + 0.9 && tick(20)) embers(v.x, v.y, v.z, 2, 0.4, -2);
    if (drawn > 0.5 && tick(15)) sparks(v.x, v.y + 0.6, v.z, 1, 0.8, { life: 0.7, size: 0.3, color: PYRE_CORE, fadeTo: PYRE, drag: 2 });
  });
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, PYRE);
  });

  // ---- The flame on the palm, and let fall.
  if (t < BP.land) {
    const h = grip();
    const f = easeIn(seg(BP.tip + 0.05, BP.land));
    const born = easeOut(seg(BP.lit - 0.1, BP.lit + 0.3));
    const y = lerp(h.y + 0.06, ground(h.x, h.z), f);
    const b = prop(1, 'pyre', h.x, y + 0.02, h.z, 0.17 * born, 1, PYRE);
    b.h = 0.55 * born * (1 + 0.12 * Math.sin(t * 9));
    b.k = 0;
    b.m = 1;
    if (tick(14)) embers(h.x, y + 0.3, h.z, 1, 0.1, 2);
    light(h.x, y + 0.5, h.z, 3 * born, 6, 0.08, PYRE);
  }
  if (on(BP.lit - 0.1)) {
    sound('cast_fire', p.x, p.z);
    sound('cast_dark', p.x, p.z);
  }

  // ---- It lands: the fire runs out to them, two lines of it, and round.
  if (on(BP.land)) {
    shake(0.4);
    sound('slam', p.x, p.z);
    sound('cast_fire', p.x, p.z, 80, 1);
    shock(p.x, p.z, 9, 0.5, 0, PYRE_CORE);
  }
  const RING = 6.4;
  if (t > BP.land && t < BP.sea + 0.6) {
    // (A path burnt out from the caster's feet...)
    const run = sm(seg(BP.land, BP.ring));
    const out_ = 1 - sm(seg(BP.sea, BP.sea + 0.6));
    for (let i = 0; i < 8; i++) {
      const at = (i + 0.5) / 8;
      const k = clamp01((run - at) * 9);
      if (k <= 0) continue;
      const side = i % 2 ? 1 : -1;
      const d = lerp(AT + 0.9, -RING, at);
      const e = side * (1 + 0.6 * at);
      pyreAt(2 + i, PX(d, e), PZ(d, e), 0.8, (1.9 + 0.9 * rnd(i, 3)) * easeOut(k) * out_, i + 2);
    }
    const s = prop(0, 'blackland', PX(AT / 2), g0, PZ(AT / 2), -AT / 2 + 2.6, seg(BP.land, BP.land + 0.1), PYRE);
    s.h = 0.15 + 0.85 * run;
    s.k = 1;
    // (...and the wall of it round them: up, and in on them.)
    const w = prop(10, 'pyre', PX(0), g0 - 0.3, PZ(0), lerp(RING, 2.6, sm(seg(BP.leap + 0.35, BP.up + 0.1))), seg(BP.ring - 0.1, BP.ring), PYRE);
    w.h = lerp(0.8, 7, easeOut(seg(BP.ring, BP.leap + 0.35))) + 13 * easeOut(seg(BP.up - 0.05, BP.up + 0.7)) - 12 * sm(seg(BP.up + 0.9, BP.sea + 0.6));
    w.k = 1 - 0.55 * seg(BP.up, BP.up + 0.5);
    w.m = 4;
    light(PX(0), g0 + 4, PZ(0), 10, 26, 0.08, PYRE);
    if (t > BP.ring && t < BP.sea && tick(20)) {
      const j = Math.floor(t * 20);
      for (let i = 0; i < 3; i++) flicker(PX(Math.cos(j + i * 2.1) * w.r, Math.sin(j + i * 2.1) * w.r), PZ(Math.cos(j + i * 2.1) * w.r, Math.sin(j + i * 2.1) * w.r), 3.4, j * 3 + i);
    }
  }
  if (on(BP.ring)) sound('rumble', PX(0), PZ(0), 100, 1);
  if (on(BP.leap)) {
    shake(0.7);
    strike(0.07);
    sound('explosion', PX(0), PZ(0), 100, 0.7);
  }
  if (on(BP.up)) {
    flash(0.35);
    punch(0.8);
    shake(1);
    lines(0.7);
    strike(0.12, 2.4);
    shock(PX(0), PZ(0), 22, 0.6, 0, PYRE_CORE);
    embers(PX(0), g0 + 2, PZ(0), 40, 2.5, 6);
    sound('boom', PX(0), PZ(0), 110, 1);
    sound('cast_whoosh', PX(0), PZ(0), 110, 1);
  }

  // ---- The field goes.
  const LAND = 27;
  const suck = easeIn(seg(BP.draw, BP.sun + 0.2)); // (all of it drawn up)
  if (t > BP.sea) {
    const s = prop(0, 'blackland', PX(1), g0, PZ(1), LAND, 1 - seg(BP.end - 0.9, BP.end - 0.15), PYRE);
    s.h = easeOut(seg(BP.sea, BP.sea + 1.4));
    s.k = 1 - 0.55 * suck + 0.55 * seg(BP.hit, BP.hit + 0.1) - 0.75 * seg(BP.hit + 0.8, BP.end - 0.5);
  }
  if (on(BP.sea)) {
    shake(1);
    flash(0.3);
    sound('explosion', PX(0), PZ(0), 120, 1);
    sound('rumble', PX(0), PZ(0), 120, 1);
  }
  const FIELD = 9;
  if (t > BP.sea && t < BP.sun + 0.4)
    for (let i = 0; i < FIELD; i++) {
      const at = BP.sea + 0.12 + i * 0.14;
      const a = i * 2.4 + 0.9;
      const r = 9 + 11 * ((i * 0.618) % 1);
      const d = 2 + Math.cos(a) * r;
      const e = Math.sin(a) * r;
      // (None where the caster is, nor right in front of the lens.)
      const x = PX(Math.max(d, AT + 5.5), e + (d < AT + 5.5 ? Math.sign(e || 1) * 5 : 0));
      const z = PZ(Math.max(d, AT + 5.5), e + (d < AT + 5.5 ? Math.sign(e || 1) * 5 : 0));
      const k = seg(at, at + 0.35);
      if (on(at)) {
        shake(0.4);
        embers(x, ground(x, z) + 1, z, 14, 1.4, 6);
        if (i % 3 === 0) sound('boom', x, z, 110, 0.6);
      }
      const tall = 6.5 + 5 * rnd(i, 7);
      // (Drawn up thin as they go.)
      if (k > 0) pyreAt(2 + i, x, z, (2.1 + rnd(i, 8)) * easeOut(k) * (1 - 0.75 * suck), tall * easeOut(k) * (1 + 0.9 * suck), i, 1 - seg(BP.sun, BP.sun + 0.35));
      if (k > 0 && suck < 0.3 && (Math.floor(t * 24) + i) % 5 === 0 && tick(24)) flicker(x + (rnd(i, Math.floor(t * 24)) - 0.5) * 3, z, 3.6, i + Math.floor(t * 24));
      if (suck > 0 && t < BP.sun + 0.3) {
        const y0 = ground(x, z) + tall * (1 + 0.9 * suck) * 0.7;
        const w = propTo(20 + i, 'wire', x, y0, z, PX(MID), HIGH, PZ(MID), 0.3, suck * (1 - seg(BP.sun, BP.sun + 0.3)), PYRE);
        w.h = 0;
        w.k = 0.5;
        w.m = 0.35;
        w.nx = i;
        w.nz = 1;
      }
    }
  // The mountain: up to them, its head closing over them.
  if (t > BP.climb && t < BP.sun + 0.3) {
    const k = sm(seg(BP.climb, BP.peak));
    const x = lerp(PX(0), PX(MID), suck * 0.6);
    const z = lerp(PZ(0), PZ(MID), suck * 0.6);
    const m = prop(11, 'pyre', x, g0 - 0.5, z, lerp(3, 8.5, k) * (1 - 0.7 * suck), 1 - seg(BP.sun, BP.sun + 0.3), PYRE);
    m.h = lerp(4, 19, k) + 7 * suck;
    m.k = 0;
    m.m = 11;
    light(PX(0), g0 + 9, PZ(0), 14 * k, 44, 0.08, PYRE);
    if (tick(10)) embers(x, g0 + 6, z, 5, 5, 5);
    if (suck < 0.3 && tick(15)) for (let i = 0; i < 2; i++) {
      // (Real fire up its flanks.)
      const j = Math.floor(t * 15) * 2 + i;
      const a = rnd(j, 1) * TAU;
      const y = rnd(j, 2);
      flicker(x + Math.cos(a) * m.r * (1 - 0.8 * y), z + Math.sin(a) * m.r * (1 - 0.8 * y), 4.6, j, m.h * y * 0.8);
    }
  }
  if (on(BP.climb)) sound('cast_fire', PX(0), PZ(0), 120, 1);
  if (on(BP.peak)) {
    crush(PX(MID), PZ(MID), 9);
    strike(0.12, 2.6);
    punch(0.6);
    shake(0.8);
    sound('explosion', PX(0), PZ(0), 120, 0.8);
  }
  if (on(BP.draw)) {
    sound('charge', PX(0), PZ(0), 120, 1);
    sound('cast_wind', PX(0), PZ(0), 120, 1);
  }

  // ---- The black sun.
  if (t > BP.sun - 0.45 && t < BP.hit) {
    const born = seg(BP.sun - 0.45, BP.sun + 0.35);
    const s = prop(13, 'blacksun', PX(MID), sunY, PZ(MID), SUN * (easeOut(born) + 0.12 * Math.sin(born * Math.PI)) * (1 + 0.02 * Math.sin(t * 5)) * (1 - 0.35 * drop), 1, PYRE);
    s.h = 1 + 0.35 * seg(BP.fist, BP.fist + 0.2);
    s.k = sm(seg(BP.sun, BP.sun + 0.7));
    s.m = 0.2 + 0.25 * drop;
    light(PX(MID), sunY - 2, PZ(MID), 16, 60, 0.08, PYRE);
    // (What's loose on the ground goes up to it.)
    if (tick(12)) {
      const a = rnd(Math.floor(t * 12), 5) * TAU;
      const r = 6 + 9 * rnd(Math.floor(t * 12), 6);
      const x = PX(MID + Math.cos(a) * r, Math.sin(a) * r);
      const z = PZ(MID + Math.cos(a) * r, Math.sin(a) * r);
      sparks(x, ground(x, z) + 0.5, z, 3, 1, { life: 1.6, size: 0.24, color: PYRE_CORE, fadeTo: PYRE, gravity: -9, drag: 0.4, spread: 1 });
    }
  }
  if (on(BP.sun)) {
    flash(0.45);
    shake(1.1);
    strike(0.12, 2.6);
    sound('portal_open', PX(MID), PZ(MID), 130, 1);
    sound('boom', PX(MID), PZ(MID), 130, 1);
  }
  if (t > BP.sun + 0.4 && t < BP.fall) beats(BP.sun + 0.4, BP.fall, 5, () => strike(0.03, 1.5));
  if (on(BP.fist)) {
    punch(0.7);
    shake(0.6);
    sound('hit_heavy', p.x, p.z, 80, 1);
  }
  if (on(BP.fall)) {
    lines(0.9);
    sound('dive', PX(MID), PZ(MID), 130, 1);
  }

  // ---- Down.
  if (on(BP.hit)) {
    frame(0.1, '#120022');
    impact(0.22);
    flash(1);
    punch(1.6);
    shake(2);
    crush(PX(MID), PZ(MID), 13);
    crater(PX(MID), PZ(MID), 8);
    shock(PX(MID), PZ(MID), 70, 1.5, 0.05, PYRE_CORE);
    shock(PX(MID), PZ(MID), 48, 1.2, 0.2, PYRE, 'ring');
    light(PX(MID), g0 + 9, PZ(MID), 34, 100, 1.6, PYRE);
    card({ tile: 'flare', x: PX(MID), y: g0 + 6, z: PZ(MID), size: 60, life: 1.3, face: 'camera', color: PYRE, hot: 0.6 });
    for (let i = 0; i < 3; i++) card({ book: 'boom', x: PX(MID + (i - 1) * 6, (i - 1) * 4), y: g0 + 8 + 3 * (i % 2), z: PZ(MID + (i - 1) * 6, (i - 1) * 4), size: 24, life: 1.1, delay: 0.05 + 0.1 * i, face: 'camera', color: PYRE, hot: 0.6 });
    each((v, i) => {
      const a = i * 2.4;
      if (!v.big) {
        v.x = PX(MID + Math.cos(a) * 2.5, Math.sin(a) * 2.5);
        v.z = PZ(MID + Math.cos(a) * 2.5, Math.sin(a) * 2.5);
        v.u.x = v.x;
        v.u.z = v.z;
        v.y = ground(v.x, v.z) + 0.5;
      }
      finish(v, 0.5);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, PYRE_CORE);
      fling(v, PX(MID), PZ(MID), 7 + (i % 3) * 2, 11 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(MID), PZ(MID), 150, 1);
    sound('finisher', PX(MID), PZ(MID), 150, 1);
  }
  if (t > BP.hit) {
    const k = seg(BP.hit, BP.hit + 0.45);
    // A dome of it out over the field, eaten away; and a column up through the clouds.
    const o = prop(14, 'umbra', PX(MID), g0 - 1.5, PZ(MID), 11.5 * easeOut(k) + 1.5 * seg(BP.hit + 0.4, BP.hit + 1.6), 1, PYRE);
    o.h = seg(BP.hit + 0.55, BP.hit + 1.7);
    if (t > BP.hit + 1.75) o.a = 0;
    const fade = 1 - sm(seg(BP.away + 0.6, BP.end - 0.3));
    const col = prop(15, 'pyre', PX(MID), g0 - 1, PZ(MID), 4.4 * easeOut(seg(BP.hit, BP.hit + 0.3)) * (0.35 + 0.65 * fade), 1 - seg(BP.end - 0.5, BP.end - 0.1), PYRE);
    col.h = lerp(8, 46, easeOut(seg(BP.hit + 0.05, BP.hit + 0.55))) * (0.14 + 0.86 * fade);
    col.k = 0.45;
    col.m = 15;
    for (let i = 0; i < 7; i++) {
      const at = BP.hit + 0.35 + i * 0.05;
      const a = (i / 7) * TAU + 0.45;
      const up_ = easeOut(seg(at, at + 0.3));
      if (up_ > 0) pyreAt(2 + i, PX(MID + Math.cos(a) * 12, Math.sin(a) * 12), PZ(MID + Math.cos(a) * 12, Math.sin(a) * 12), 1.7 * (0.4 + 0.6 * fade), (6 + 4 * rnd(i, 9)) * up_ * (0.2 + 0.8 * fade), i + 20, 1 - seg(BP.end - 0.5, BP.end - 0.1));
    }
    if (t < BP.end - 0.6 && tick(12)) {
      // (Embers coming down like snow.)
      const j = Math.floor(t * 12);
      for (let i = 0; i < 4; i++) sparks(p.x + (rnd(j * 4 + i, 1) - 0.5) * 16, up(1) + 2 + 5 * rnd(j * 4 + i, 2), p.z + (rnd(j * 4 + i, 3) - 0.5) * 16, 1, 0.6, { life: 2.4, size: 0.15, color: PYRE_CORE, fadeTo: PYRE, gravity: 1, drag: 1.4 });
    }
    if (t < BP.away) light(PX(MID), g0 + 7, PZ(MID), 16 * fade, 50, 0.08, PYRE);
    if (t < BP.end - 0.5 && tick(20)) for (let i = 0; i < 3; i++) {
      const j = Math.floor(t * 20) * 3 + i;
      const a = rnd(j, 1) * TAU;
      const r = t < BP.hit + 1.2 ? 12 : 2 + 11 * rnd(j, 2);
      flicker(PX(MID + Math.cos(a) * r, Math.sin(a) * r), PZ(MID + Math.cos(a) * r, Math.sin(a) * r), 4.4 * (0.4 + 0.6 * fade), j);
    }
  }

  // ---- The shots.
  if (t < BP.tip) {
    // Close: the caster's face over the flame.
    const k = sm(seg(0, BP.tip));
    const e = eye(me + lerp(3.1, 2.3, k), lerp(1.2, 0.8, k), 1.35);
    camAt(e.x, up(0.62), e.z, PX(me + 0.25, -0.22), up(0.66), PZ(me + 0.25, -0.22), -8);
    key(3.5, '#d9b8ff', 7);
  } else if (t < BP.ring) {
    // Low behind them as it lands and runs.
    const k = sm(seg(BP.tip, BP.ring));
    const e = eye(me - lerp(2.4, 3.6, k), -1.9, lerp(1.1, 1.7, k));
    camAt(e.x, e.y, e.z, PX(lerp(me + 2, 0, k)), g0 + lerp(0.5, 1.4, k), PZ(lerp(me + 2, 0, k)), 0);
  } else if (t < BP.up + 0.05) {
    const k = sm(seg(BP.ring, BP.up));
    const e = eye(me - lerp(3.6, 5, k), -2.4, lerp(1.7, 2.1, k));
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(1.6, 3.6, k), PZ(0), 2);
  } else if (t < BP.sea) {
    // Under them as they go.
    const k = seg(BP.up, BP.sea);
    const e = eye(-9.5, 5.5, 1.6);
    camAt(e.x, e.y, e.z, PX(0), lerp(g0 + 3, hung - 1.5, easeOut(k)), PZ(0), 4, -0.08);
  } else if (t < BP.draw) {
    // Out and round: the whole field of it, the caster small in front.
    const k = sm(seg(BP.sea, BP.draw));
    const a = lerp(-0.55, 0.3, k);
    const far = lerp(24, 29, k);
    const e = eye(-Math.cos(a) * far, Math.sin(a) * far, lerp(5, 7.5, k), 1.5);
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(4.5, 8.5, k), PZ(0), 4);
  } else if (t < BP.fist - 0.02) {
    // Behind them and low: them, and it.
    const k = sm(seg(BP.draw, BP.fist));
    const e = eye(me - lerp(8.5, 7, k), lerp(2.6, 1.9, k), 1.1, 0.5);
    camAt(e.x, e.y, e.z, PX(MID), lerp(g0 + 9, HIGH - 6.2, sm(seg(BP.draw, BP.sun + 0.5))), PZ(MID), 8);
    key(4, '#c9a2ff', 11);
  } else if (t < BP.fall + 0.12) {
    // The hand against it, shut.
    const e = eye(me - 3, 1.7, 0.7);
    camAt(e.x, up(0.45), e.z, PX(me + 1, -0.1), up(1.3), PZ(me + 1, -0.1), 8, 0.06);
    key(4, '#d9b8ff', 7);
  } else if (t < BP.away) {
    // Off to the side, all of it in one: it comes down; it goes up.
    const k = sm(seg(BP.hit, BP.away));
    const e = eye(-13 - 4 * k, 27 + 8 * k, 5 + 5 * k, 2);
    camAt(e.x, e.y, e.z, PX(lerp(-1, 1, k)), t < BP.hit ? lerp(g0 + 11, g0 + 6, drop) : g0 + 7 + 2.5 * k, PZ(lerp(-1, 1, k)), 6);
  } else {
    // In front of them as they walk out of it.
    const k = sm(seg(BP.away, BP.end));
    const e = eye(me - lerp(3.4, 3.9, k), lerp(-1.1, -0.7, k), 1.0, 0.6);
    camAt(e.x, e.y, e.z, PX(me), up(0.95), PZ(me), 0, 0.03);
    key(9, '#d9b8ff', 9);
  }
}
defineMove('blackpyre', 'Black Pyre', blackpyre, BP.end, 22, 12);
setBlast('blackpyre', 16);

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light).

const GOLD = '#ffbe3d';
const GOLD_CORE = '#fff4c8';
const VIOLET = '#a06aff';
const BEFORE = '#010104';

const GN = {
  open: 2.1, // hands opened: a spark
  rise: 2.3,
  high: 4.0, // it stops
  hush: 4.35,
  bang: 4.9, // everything
  full: 7.3,
  galaxy: 7.5, // a galaxy, turned by hand
  wind: 9.4, // wound up
  star: 10.9, // a star
  down: 11.6, // brought down to the hand
  held: 12.6,
  throw: 14.0,
  taken: 14.5, // thrown: it takes them up with it
  far: 15.4, // among its worlds
  flare1: 16.7,
  near: 17.2, // close, going round with them
  flare2: 18.2,
  old: 18.9, // the star grows old
  shrink: 20.1,
  nova: 20.5,
  fall: 21.3, // streamers coming down
  rain: 22.5, // the golden rain
  last: 26.0, // the heart of it
  under: 27.2,
  end: 30,
};

const CUPPED: Partial<Stance> = { drop: 0.1, lean: 0.1, r: [0.18, -0.1, 0.5], l: [-0.18, -0.1, 0.5], rp: 0.9, lp: 0.9, rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.12], nod: 0.35 };
const OFFERED: Partial<Stance> = { drop: 0.06, lean: -0.05, r: [-0.3, 0.05, 0.75], l: [0.3, 0.05, 0.75], rp: -0.9, lp: -0.9, rf: [-0.32, 0, 0.12], lf: [0.32, 0, -0.14], nod: -0.1 };
const GAZING: Partial<Stance> = { ...OFFERED, lean: -0.18, r: [-0.4, -0.3, 0.55], l: [0.4, -0.3, 0.55], nod: -0.5 };
const FLUNG: Partial<Stance> = { drop: 0.25, lean: -0.25, r: [-0.9, 0.42, 0.05], l: [0.9, 0.42, 0.05], rp: -0.5, lp: -0.5, rf: [-0.46, 0, 0.25], lf: [0.46, 0, -0.35], nod: -0.4 };
const TURN_A: Partial<Stance> = { drop: 0.15, lean: -0.12, twist: 0.35, r: [-0.6, 0.75, 0.3], l: [0.7, 0.1, 0.55], rf: [-0.42, 0, 0.22], lf: [0.42, 0, -0.28], nod: -0.4 };
const TURN_B: Partial<Stance> = { ...TURN_A, twist: -0.35, r: [-0.7, 0.1, 0.55], l: [0.6, 0.75, 0.3] };
const GATHERED: Partial<Stance> = { drop: 0.2, lean: -0.1, r: [0.12, 0.62, 0.62], l: [-0.12, 0.62, 0.62], rp: 0.6, lp: 0.6, rf: [-0.4, 0, 0.2], lf: [0.4, 0, -0.25], nod: -0.45 };
const ALOFT: Partial<Stance> = { drop: 0.12, lean: -0.1, r: [-0.3, 0.93, 0.14], l: [0.3, 0.93, 0.14], rp: -0.4, lp: -0.4, rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.25], nod: -0.42 };
const HOVE: Partial<Stance> = { drop: 0.45, lean: 0.5, twist: -0.3, r: [-0.1, 0.05, 0.98], l: [0.45, -0.2, 0.7], rf: [-0.5, 0, 0.5], lf: [0.45, 0, -0.6], nod: -0.35 };
const LEADS_A: Partial<Stance> = { drop: 0.08, lean: 0, twist: 0.2, r: [-0.25, 0.5, 0.75], l: [0.55, -0.2, 0.55], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.14], nod: 0.05 };
const LEADS_B: Partial<Stance> = { ...LEADS_A, twist: -0.2, r: [-0.6, -0.1, 0.6], l: [0.25, 0.5, 0.75] };
const CLOSED: Partial<Stance> = { drop: 0.15, lean: 0.08, r: [0.06, 0.12, 0.62], l: [0.4, -0.75, 0.05], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.1 };

const gleam = (x: number, y: number, z: number, n: number, speed: number, spread = 0.2) => sparks(x, y, z, n, speed, { life: 0.9, size: 0.24, color: '#ffffff', fadeTo: GOLD, drag: 1.5, spread });

/** The worlds going round the new star: how far out, how big, how fast, where it begins, and which it is. */
const WORLDS = [
  { r: 5.6, size: 0.55, w: 1.5, a: 0.4, m: 3 },
  { r: 8.2, size: 0.85, w: 0.95, a: 2.6, m: 0 },
  { r: 11.4, size: 1.7, w: 0.6, a: 4.5, m: 1 },
  { r: 14.6, size: 1.05, w: 0.42, a: 1.2, m: 2 },
];

/**
 * Genesis (30 s). Everything goes out. In the dark, a spark between the caster's hands; they open them, and it goes up,
 * the only light there is. It stops. Then: all of it, the whole sky at once, clouds of violet and rose and blue and the
 * stars in them. The caster turns a galaxy with their hands, winds it up to its heart, and the heart takes light: a star.
 * They bring it down till it hangs over their head, and throw it; it takes those it hits up with it to where its worlds
 * go round it, them among them, the caster on a little world of their own, leading. It flares, and burns them; grows
 * old, and red, and huge; the caster shuts their hand; it falls in, and is a nova. It comes down in gold streamers, then
 * in a golden rain of meteors, each of them one, and last of all its heart. Where they fell, flowers of light.
 */
function genesis() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = GOLD;
  c.core = GOLD_CORE;
  bareHands();
  const AT = Math.min(from, -9);
  const aloft = t >= GN.far && t < GN.nova + 0.02;
  // (How much of the dark is left: nothing to be seen but them; then the light of what's up there.)
  const gold = sm(seg(GN.wind + 0.6, GN.star + 0.2)) * (1 - 0.65 * sm(seg(GN.taken, GN.far))) + 0.45 * sm(seg(GN.nova, GN.fall)) - 0.3 * seg(GN.under, GN.end);
  dark(t < GN.bang ? 0.97 * sm(seg(0, 0.9)) : (0.97 - 0.04 * sm(seg(GN.bang, GN.bang + 0.5))) * (1 - sm(seg(GN.end - 1.1, GN.end - 0.15))), t < GN.bang ? BEFORE : gold > 0.5 ? '#1c1006' : '#0b0620');
  if (t < GN.end - 0.06) apart();
  if (t >= GN.rise + 0.25) showAll();
  else aside();
  slow(t < GN.last ? 0.03 : lerp(0.35, 0.8, seg(GN.last + 0.3, GN.last + 1)));
  if (on(0)) act('Idle', GN.end, true);

  // ---- The sky.
  if (t > GN.bang - 0.02) {
    const s = propTo(0, 'cosmos', 0, 0, 0, PX(24) - PX(-8), 17, PZ(24) - PZ(-8), 1, 1 - sm(seg(GN.end - 1.1, GN.end - 0.1)));
    s.h = t < GN.full ? 0.06 + 0.94 * Math.pow(seg(GN.bang, GN.full - 0.4), 0.8) : 1;
    s.k = clamp01(gold) * 0.8;
    s.m = 0.02 * t + 0.25 * sm(seg(GN.galaxy, GN.star)) + (aloft ? 0.09 * (t - GN.far) : 0);
  }

  // ---- Up there: the star, its worlds, and where the caster stands.
  const OY = g0 + 150;
  const OX = PX(0);
  const OZ = PZ(0);
  const age = sm(seg(GN.old, GN.shrink));
  const falls = easeIn(seg(GN.shrink, GN.nova - 0.05));
  const near = t >= GN.near && t < GN.old;
  const MINE = 17.5; // (how far out the caster's world is)
  const homeA = Math.atan2(-(PZ(-1) - PZ(0)), PX(-1) - PX(0)); // (from the star, back the way they cast it)
  const spot = (r: number, a: number, h = 0) => ({ x: OX + Math.cos(a) * r, y: OY + h, z: OZ - Math.sin(a) * r });

  // ---- The caster.
  const mine: Beat[] = [
    [0, STOOD], [0.7, CUPPED], [GN.open, CUPPED], [GN.open + 0.35, OFFERED], [GN.rise + 0.5, OFFERED], [GN.high, GAZING], [GN.bang - 0.05, GAZING], [GN.bang + 0.25, FLUNG], [GN.full, FLUNG],
    [GN.galaxy + 0.5, TURN_A], [GN.galaxy + 1.3, TURN_B], [GN.wind + 0.2, TURN_A], [GN.star - 0.2, GATHERED], [GN.down, GATHERED], [GN.held, ALOFT], [GN.throw - 0.12, { ...ALOFT, lean: -0.35, twist: 0.35 }], [GN.throw + 0.1, HOVE], [GN.taken + 0.3, HOVE],
    [GN.far, LEADS_A, 'cut'], [GN.far + 0.65, LEADS_B], [GN.flare1, LEADS_A], [GN.near, LEADS_B], [GN.old, LEADS_A], [GN.shrink - 0.25, OFFERED], [GN.shrink, CLOSED], [GN.nova, CLOSED],
    [GN.nova + 0.04, GAZING, 'cut'], [GN.fall, FLUNG], [GN.rain + 0.4, FLUNG], [GN.last - 0.5, ALOFT], [GN.last - 0.05, DRAGGED], [GN.under - 0.05, DRAGGED], [GN.under, OFFERED, 'cut'], [GN.under + 1.2, GAZING], [GN.end, STOOD],
  ];
  pose(flow(t, mine));
  const home = t < GN.rise + 0.25 ? from : AT; // (moved while the shot changes)
  if (aloft) {
    const at = spot(MINE, homeA, 2.05);
    stand(at.x, at.z, c.yaw, at.y - ground(at.x, at.z));
    const w = propTo(20, 'world', at.x, OY, at.z, OX, OY, OZ, 2.1, 1);
    w.m = 4;
    w.k = 0.3 * t;
  } else stand(PX(home), PZ(home));
  const p = st.p;
  const palms = () => {
    const a = grip();
    const b = gripL();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  };

  // ---- The spark.
  const SPARK = { x: PX(16), y: g0 + 13, z: PZ(16) };
  if (t < GN.bang) {
    const h = palms();
    const born = easeOut(seg(0.9, 1.7));
    const k = sm(seg(GN.rise, GN.high));
    const x = lerp(h.x, SPARK.x, k);
    const y = lerp(h.y + 0.12, SPARK.y, k);
    const z = lerp(h.z, SPARK.z, k);
    // (It draws itself in before it goes.)
    const small = 1 - 0.75 * easeIn(seg(GN.hush, GN.bang - 0.05));
    const s = prop(1, 'newstar', x, y, z, lerp(0.045, 0.32, k) * born * small, born, GOLD);
    s.h = 1.3;
    s.k = 0;
    card({ tile: 'glint', x, y, z, size: lerp(0.5, 5.5, k) * born * small * (0.9 + 0.1 * Math.sin(t * 13)), life: 0.05, face: 'camera', color: GOLD_CORE, hot: 1 });
    light(x, y, z, 0.35 * born + 5 * k, 4 + 22 * k, 0.08, GOLD_CORE);
    if (t > GN.rise && t < GN.high && tick(20)) gleam(x, y, z, 1, 0.5);
    if (t > GN.hush && tick(30)) {
      const j = Math.floor(t * 30);
      for (let i = 0; i < 3; i++) {
        const a = rnd(j * 3 + i, 4) * TAU;
        const r = 7 + 4 * rnd(j * 3 + i, 5);
        card({ tile: 'glint', x: x + Math.cos(a) * r * Math.abs(Math.cos(c.yaw)), y: y + Math.sin(a) * r, z: z + Math.cos(a) * r * Math.sin(c.yaw), size: 0.6, life: 0.4, vx: -Math.cos(a) * r * Math.abs(Math.cos(c.yaw)) * 2.4, vy: -Math.sin(a) * r * 2.4, vz: -Math.cos(a) * r * Math.sin(c.yaw) * 2.4, face: 'camera', color: GOLD_CORE, hot: 1 });
      }
    }
  }
  if (on(0)) sound('cast_dark', p.x, p.z);
  if (on(1.1)) sound('shimmer', p.x, p.z);
  if (on(GN.rise)) sound('cast_light', p.x, p.z);
  if (on(GN.hush)) sound('charge', p.x, p.z, 100, 1);

  // ---- All of it.
  if (on(GN.bang)) {
    frame(0.09, '#ffffff');
    flash(1);
    punch(1.4);
    shake(1.4);
    sound('explosion', p.x, p.z, 150, 1);
    sound('finisher', p.x, p.z, 150, 0.8);
  }
  if (t > GN.bang && t < GN.bang + 1.6) {
    const n = prop(2, 'nova', SPARK.x, SPARK.y, SPARK.z, 30, 1 - seg(GN.bang + 1.1, GN.bang + 1.6), GOLD);
    n.h = 0.02 + 0.98 * easeOut(seg(GN.bang, GN.bang + 1.6));
    n.nx = 0.1;
    n.ny = 1;
    n.nz = 0.35;
    if (tick(30)) gleam(SPARK.x, SPARK.y, SPARK.z, 8, 26, 1);
  }
  const skyLight = (k: number, color: string) => light(PX(-2, 4), g0 + 10, PZ(-2, 4), k, 40, 0.08, color);
  if (t > GN.bang && t < GN.wind) skyLight(7, VIOLET);

  // ---- A galaxy, turned; wound up; and its heart takes light.
  const HUB = { x: PX(34), y: g0 + 23, z: PZ(34) };
  if (t > GN.full - 0.5 && t < GN.star + 0.35) {
    const k = easeIn(seg(GN.wind, GN.star));
    const come = sm(seg(GN.full - 0.5, GN.galaxy + 0.9));
    const s = prop(3, 'galaxy', HUB.x, HUB.y, HUB.z, 27 * (0.55 + 0.45 * come) * (1 - 0.9 * k), come * (1 - seg(GN.star, GN.star + 0.35)), VIOLET);
    s.m = 1.6 * (t - GN.full) + 11 * k * k;
    s.k = k;
    s.h = sm(seg(GN.wind + 0.3, GN.star));
    // (Its face to them, tipped well over.)
    s.nx = -Math.sin(c.yaw) * 0.72;
    s.ny = -0.62;
    s.nz = -Math.cos(c.yaw) * 0.72;
  }
  if (on(GN.galaxy)) sound('shimmer', p.x, p.z, 120, 1);
  if (on(GN.wind)) sound('cast_wind', p.x, p.z, 120, 1);
  if (on(GN.star)) {
    flash(0.8);
    shake(0.9);
    punch(0.9);
    sound('boom', p.x, p.z, 140, 1);
    sound('cast_fire', p.x, p.z, 140, 1);
  }
  if (t > GN.star - 0.1 && t < GN.taken) {
    // The star: over there; then here, over their hands; and thrown.
    const lit = easeOut(seg(GN.star - 0.1, GN.star + 0.25));
    const k = sm(seg(GN.down, GN.held));
    const h = palms();
    const top_ = { x: h.x, y: h.y + 1.05, z: h.z };
    const go = easeIn(seg(GN.throw, GN.taken));
    let x = lerp(HUB.x, top_.x, k);
    let y = lerp(HUB.y, top_.y, k) + 5 * Math.sin(Math.PI * k) * (1 - k);
    let z = lerp(HUB.z, top_.z, k);
    if (t >= GN.throw) {
      if (c.mem[1] === undefined) {
        c.mem[1] = top_.x;
        c.mem[2] = top_.y;
        c.mem[3] = top_.z;
      }
      x = lerp(c.mem[1], PX(0), go);
      y = lerp(c.mem[2], g0 + 1.2, go);
      z = lerp(c.mem[3], PZ(0), go);
    }
    const pulse = 1 + 0.05 * Math.sin(t * 9);
    const s = prop(1, 'newstar', x, y, z, lerp(4.6, 0.62, Math.pow(k, 0.6)) * lit * pulse, 1, GOLD);
    s.h = 1;
    s.k = 0;
    light(x, y, z, lerp(16, 8, k), lerp(80, 26, k), 0.08, GOLD);
    if (k > 0.05 && tick(24)) gleam(x, y, z, 2, 2 + 3 * k, 0.5);
    if (t < GN.down) skyLight(9, GOLD);
    if (t >= GN.throw && tick(30)) card({ tile: 'flare', x, y, z, size: 3, life: 0.25, face: 'camera', color: GOLD, hot: 0.9 });
  }
  if (on(GN.down)) sound('cast_whoosh', p.x, p.z, 120, 1);
  if (on(GN.held)) {
    shake(0.5);
    sound('charge', p.x, p.z, 100, 1);
    const h = palms();
    card({ tile: 'ring', x: h.x, y: h.y + 1, z: h.z, size: 2, grow: 4, life: 0.6, face: 'camera', color: GOLD_CORE, hot: 1 });
  }
  if (on(GN.throw)) sound('cast_whoosh', p.x, p.z, 120, 1);

  // ---- Those caught.
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, GOLD_CORE);
  });
  const lands = (i: number) => GN.rain + 0.15 + 0.13 * i;
  each((v, i) => {
    if (t >= GN.last) return;
    if (t < GN.taken) {
      hold(v, v.hx, v.hy, v.hz);
      v.stance = flow(t, [[0, WARY], [GN.rise + 0.4, WARY], [GN.high, CRANED], [GN.taken, CRANED]]);
      return;
    }
    if (t < GN.far) {
      // Up with it.
      const k = easeIn(seg(GN.taken, GN.far));
      const a = i * 2.4;
      const r = 0.8 + 0.7 * Math.sqrt(i);
      const g = easeOut(seg(GN.taken, GN.taken + 0.4));
      hold(v, lerp(v.hx, PX(Math.cos(a) * r, Math.sin(a) * r), g), v.hy + 1.5 * g + 62 * k, lerp(v.hz, PZ(Math.cos(a) * r, Math.sin(a) * r), g), true, 3);
    } else if (t < GN.nova) {
      // Round the star, between its worlds.
      const r = (i % 2 ? 9.9 : 6.9) * (1 - 0.8 * falls);
      const a = homeA + 0.9 + i * 1.15 + (i % 2 ? 0.75 : 1.15) * (t - GN.far) + 4 * falls;
      const at = spot(r, a, 0.5 * Math.sin(t * 1.4 + i * 2));
      hold(v, at.x, at.y, at.z, true, 1.6, 1);
      if (tick(12)) gleam(at.x, at.y + 0.5, at.z, 1, 0.6);
    } else {
      // Thrown out of its end, each burning; and down, where they stood.
      const at = lands(i);
      const k = seg(GN.nova + 0.3, at);
      if (t < at) hold(v, lerp(PX(-2), v.hx, k), lerp(g0 + 60, v.hy, k), lerp(PZ(-2), v.hz, k), true, 7);
      else {
        const b = seg(at, at + 0.4);
        hold(v, v.hx, v.hy + 1.1 * Math.sin(Math.PI * b), v.hz, true, b < 1 ? 2 : 0);
      }
      if (t > GN.fall && t < at) {
        card({ tile: 'flare', x: v.x, y: v.y + 0.6, z: v.z, size: 2.8, life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
        if (tick(24)) card({ tile: 'flame', x: v.x, y: v.y + 1.2, z: v.z, size: 2.6, grow: 0.4, life: 0.4, face: 'camera', color: GOLD, hot: 0.9 });
      }
      if (on(at)) {
        crater(v.hx, v.hz, 1.8);
        chip(v, 0.05);
        v.u.flash = Math.min(v.u.flash, 0.04);
        shake(0.6);
        hitFx(v.hx, v.hy + 0.8, v.hz, 3, GOLD_CORE);
        shock(v.hx, v.hz, 8, 0.5, 0, GOLD_CORE);
        sparks(v.hx, v.hy + 0.3, v.hz, 16, 8, { life: 0.8, size: 0.26, color: GOLD_CORE, fadeTo: '#7a4a1a', gravity: 14, drag: 1 });
        sound('boom', v.hx, v.hz, 120, 0.6);
      }
    }
    v.stance = { ...flow(0, [[0, HUNG]]) };
  });
  if (on(GN.taken)) {
    flash(0.8);
    punch(1.2);
    shake(1.4);
    lines(0.8);
    strike(0.14, 2.6);
    crater(PX(0), PZ(0), 3.5);
    shock(PX(0), PZ(0), 34, 0.8, 0, GOLD_CORE);
    gleam(PX(0), g0 + 1.4, PZ(0), 50, 13, 1);
    sound('explosion', PX(0), PZ(0), 140, 1);
  }
  if (t > GN.taken && t < GN.far) {
    // (It takes them up in the middle of it.)
    const k = easeIn(seg(GN.taken, GN.far));
    const y = g0 + 2.4 + 62 * k;
    const s = prop(1, 'newstar', PX(0), y, PZ(0), 0.9 + 0.5 * k, 1, GOLD);
    s.h = 1.1;
    s.k = 0;
    light(PX(0), y, PZ(0), 14, 40, 0.08, GOLD);
    const b = propTo(4, 'beam', PX(0), g0, PZ(0), PX(0), y, PZ(0), 0.9 * (1 - 0.6 * k), 0.9, GOLD_CORE);
    b.h = 1;
    if (tick(30)) gleam(PX(0), y - 1, PZ(0), 5, 4, 0.8);
  }

  // ---- Among its worlds.
  if (aloft) {
    const flare = (at: number) => Math.max(0, 1 - Math.abs(t - at) * 4.5) + seg(at, at + 0.05) * (1 - seg(at + 0.05, at + 0.7)) * 0.7;
    const f = flare(GN.flare1) + flare(GN.flare2);
    const s = prop(1, 'newstar', OX, OY, OZ, (3 + 0.25 * f + 1.7 * age) * (1 - 0.96 * falls) * (1 + 0.012 * Math.sin(t * 7)), 1, GOLD);
    s.h = 1 + 0.55 * f;
    s.k = age * 0.95 - falls;
    light(OX, OY, OZ, 14 + 8 * f, 60, 0.08, age > 0.5 ? '#ff6a3a' : GOLD);
    WORLDS.forEach((w, i) => {
      const r = w.r * (1 - 0.85 * falls);
      const a = homeA + w.a + w.w * (t - GN.far) + 3 * falls;
      const at = spot(r, a);
      // (The nearest are swallowed as it swells; the rest go in with it.)
      const left = 1 - seg(GN.shrink + 0.1, GN.nova - 0.1);
      const o = prop(5 + i, 'orbit', OX, OY, OZ, r, 0.85 * left, '#9fb8ff');
      o.m = a;
      const b = propTo(10 + i, 'world', at.x, at.y, at.z, OX, OY, OZ, w.size * (0.3 + 0.7 * left), 1);
      b.m = w.m;
      b.k = 0.7 * t + i;
    });
    for (const at of [GN.flare1, GN.flare2])
      if (on(at)) {
        flash(0.35);
        shake(0.8);
        punch(0.6);
        strike(0.1, 2);
        card({ tile: 'ring', x: OX, y: OY, z: OZ, size: 7, grow: 4, life: 0.7, face: 'camera', color: GOLD_CORE, hot: 1 });
        gleam(OX, OY, OZ, 40, 16, 1.5);
        sound('explosion', p.x, p.z, 120, 0.7);
      }
    if (on(GN.far)) sound('shimmer', p.x, p.z, 120, 1);
    if (on(GN.old)) sound('rumble', p.x, p.z, 120, 1);
    if (t > GN.old && t < GN.shrink) {
      shake(0.12 + 0.3 * age);
      beats(GN.old + 0.2, GN.shrink, 3, () => strike(0.03, 1.5));
    }
    if (on(GN.shrink)) {
      punch(0.7);
      sound('dive', p.x, p.z, 120, 1);
    }
  }

  // ---- Its end, seen from the ground; and it comes down.
  const NY = g0 + 34;
  const NX = PX(24);
  const NZ = PZ(24);
  if (on(GN.nova)) {
    frame(0.1, '#ffffff');
    impact(0.14);
    flash(1);
    punch(1.6);
    shake(1.8);
    strike(0.1);
    sound('explosion', p.x, p.z, 160, 1);
    sound('finisher', p.x, p.z, 160, 1);
  }
  if (t > GN.nova && t < GN.rain + 1.2) {
    const n = prop(2, 'nova', NX, NY, NZ, 36, 1 - seg(GN.rain + 0.2, GN.rain + 1.2), GOLD);
    n.h = 0.03 + 0.93 * easeOut(seg(GN.nova, GN.rain + 1.2));
    n.nx = -Math.sin(c.yaw) * 0.3;
    n.ny = 1;
    n.nz = -Math.cos(c.yaw) * 0.3;
    skyLight(14 * (1 - 0.6 * seg(GN.nova, GN.rain)), GOLD);
  }
  if (t > GN.fall - 0.4 && t < GN.rain + 2) {
    const w = prop(3, 'willow', NX, NY, NZ, 40, 1 - seg(GN.rain + 1.1, GN.rain + 2), GOLD);
    w.h = 1.15 * seg(GN.fall - 0.4, GN.rain + 2);
    w.k = 38;
  }
  if (on(GN.fall)) sound('cast_light', p.x, p.z, 140, 1);

  // ---- The golden rain.
  const LONG = GN.last - GN.rain + 1.4;
  const FIELD = 25;
  const way = { x: Math.sin(c.yaw) * -0.32 + Math.cos(c.yaw) * 0.12, y: -1, z: Math.cos(c.yaw) * -0.32 - Math.sin(c.yaw) * 0.12 };
  if (t > GN.rain - FALLS && t < GN.end) {
    const m = prop(4, 'meteors', PX(3), g0, PZ(3), FIELD, 1, GOLD);
    m.h = LONG;
    m.k = t - GN.rain;
    m.nx = way.x;
    m.ny = way.y;
    m.nz = way.z;
    beats(GN.rain + (0.5 / RAIN) * LONG, GN.rain + LONG, RAIN - 1, (i) => {
      const at = meteorAt(i);
      const x = PX(3) + at.x * FIELD;
      const z = PZ(3) + at.z * FIELD;
      const y = ground(x, z);
      card({ tile: 'burst', x, y: y + 0.6, z, size: 3.2, grow: 1.6, life: 0.4, face: 'camera', color: GOLD, hot: 0.95 });
      card({ tile: 'thickRing', x, y: y + 0.12, z, size: 0.8, grow: 6, life: 0.45, face: 'ground', color: GOLD_CORE, hot: 0.8 });
      if (i % 2 === 0) sparks(x, y + 0.3, z, 7, 7, { life: 0.7, size: 0.24, color: GOLD_CORE, fadeTo: '#a8601a', gravity: 13, drag: 0.8 });
      if (i % 9 === 0) {
        shake(0.35);
        sound('boom', x, z, 100, 0.4);
      }
      if (i % 48 === 7 && Math.hypot(x - p.x, z - p.z) > 6) crater(x, z, 2.2);
    });
    if (t < GN.last + 0.2) light(PX(0), g0 + 9, PZ(0), 11, 46, 0.08, GOLD);
  }
  if (t > lands(c.victims.length) && t < GN.last) beats(lands(c.victims.length), GN.last, 5, () => strike(0.03, 2));
  // And its heart.
  if (t > GN.last - 0.9 && t < GN.last) {
    const k = seg(GN.last - 0.9, GN.last);
    const x = PX(0) - way.x * 55 * (1 - k);
    const y = g0 + 55 * (1 - k) + 1;
    const z = PZ(0) - way.z * 55 * (1 - k);
    const s = prop(1, 'newstar', x, y, z, 2.6, 1, GOLD);
    s.h = 1.2;
    s.k = 0.12;
    if (tick(30)) for (let i = 0; i < 2; i++) card({ book: 'fire', loop: 26, phase: rnd(Math.floor(t * 30), i) * 32, x: x - way.x * 3 * (i + 1), y: y + 3 * (i + 1), z: z - way.z * 3 * (i + 1), size: 6 - i, grow: 0.4, life: 0.5, face: 'camera', color: GOLD, hot: 0.9 });
    light(x, y, z, 18, 60, 0.08, GOLD);
  }
  if (on(GN.last - 0.9)) sound('dive', p.x, p.z, 140, 1);
  if (on(GN.last)) {
    frame(0.08, '#ffffff');
    impact(0.2);
    flash(1);
    punch(1.6);
    shake(2);
    crush(PX(0), PZ(0), 8);
    crater(PX(0), PZ(0), 7);
    shock(PX(0), PZ(0), 60, 1.3, 0, GOLD_CORE);
    shock(PX(0), PZ(0), 40, 1.1, 0.18, GOLD, 'ring');
    light(PX(0), g0 + 8, PZ(0), 34, 90, 1.5, GOLD);
    card({ tile: 'star', x: PX(0), y: g0 + 3, z: PZ(0), size: 24, grow: 1.3, life: 0.55, face: 'camera', color: GOLD_CORE, hot: 1 });
    gleam(PX(0), g0 + 2, PZ(0), 70, 18, 2);
    each((v, i) => {
      finish(v, 0.4);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.2, GOLD_CORE);
      fling(v, PX(0), PZ(0), 7 + (i % 3) * 2, 10 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(0), PZ(0), 160, 1);
    sound('finisher', PX(0), PZ(0), 160, 1);
  }
  if (t > GN.last && t < GN.last + 1.7) {
    const n = prop(2, 'nova', PX(0), g0 + 2, PZ(0), 17, 1 - seg(GN.last + 1.1, GN.last + 1.7), GOLD);
    n.h = 0.03 + 0.95 * easeOut(seg(GN.last, GN.last + 1.7));
    n.ny = 1;
  }

  // ---- What grows there.
  if (t > GN.last + 0.8) {
    const fade = 1 - sm(seg(GN.end - 0.9, GN.end - 0.1));
    for (let i = 0; i < 9; i++) {
      const at = GN.last + 0.9 + i * 0.13;
      const a = i * 2.4 + 0.6;
      const r = 2.2 + 1.9 * Math.sqrt(i);
      const x = PX(AT + 4.5 + Math.cos(a) * r, Math.sin(a) * r);
      const z = PZ(AT + 4.5 + Math.cos(a) * r, Math.sin(a) * r);
      const b = prop(20 + i, 'bloom', x, ground(x, z) + 0.35, z, 0.9 + 0.7 * rnd(i, 12), fade, i % 3 ? GOLD : '#c79bff');
      b.h = i % 2 ? 5 : 7;
      b.k = sm(seg(at, at + 0.9));
      b.m = 0.15;
      b.nx = i + 0.2 * t;
      b.nz = 0.11;
    }
    if (tick(14)) {
      const j = Math.floor(t * 14);
      for (let i = 0; i < 2; i++) {
        const x = p.x + (rnd(j * 2 + i, 1) - 0.5) * 18;
        const z = p.z + (rnd(j * 2 + i, 2) - 0.5) * 18;
        sparks(x, ground(x, z) + 0.2, z, 1, 0.5, { life: 2.2, size: 0.16, color: GOLD_CORE, fadeTo: GOLD, gravity: -1.2, drag: 1 });
      }
    }
    if (t > GN.under) skyLight(6 * fade, GOLD);
  }
  if (on(GN.last + 1)) sound('shimmer', p.x, p.z, 80, 1);

  // ---- The shots.
  if (t < GN.rise + 0.25) {
    // Close in the dark: a face lit from under by it.
    const k = sm(seg(0, GN.rise));
    const e = eye(home + lerp(3.4, 2.2, k), lerp(0.9, 0.5, k), 1.3);
    camAt(e.x, up(0.62), e.z, PX(home + 0.2), up(0.7), PZ(home + 0.2), -12);
    key(0.8 * sm(seg(0.9, 1.7)), '#ffe6b8', 6);
  } else if (t < GN.bang) {
    // Behind them: them, the dark, and it.
    const k = sm(seg(GN.rise, GN.bang));
    const e = eye(home - lerp(3.2, 4.6, k), lerp(1.5, 1.9, k), 1.2, 0.6);
    camAt(e.x, e.y, e.z, PX(lerp(home + 4, 10, k)), lerp(up(0.9), g0 + 6.8, k), PZ(lerp(home + 4, 10, k)), 0);
    key(1.2, '#ffe6b8', 8);
  } else if (t < GN.full - 0.1) {
    // The same place, further and further back.
    const k = easeOut(seg(GN.bang, GN.full));
    const e = eye(home - lerp(4.6, 9.5, k), lerp(1.9, 3, k), lerp(1.2, 1.9, k), 0.8);
    camAt(e.x, e.y, e.z, PX(10), lerp(g0 + 6.8, g0 + 9, k), PZ(10), lerp(2, 10, k));
    key(3, '#cdb4ff', 12);
  } else if (t < GN.down + 0.62) {
    // Beside and below them, the galaxy over their head.
    const k = sm(seg(GN.full, GN.down + 0.6));
    const e = eye(home - lerp(4.4, 3.4, k), lerp(-3.4, -2.2, k), 0.95, 0.55);
    camAt(e.x, e.y, e.z, PX(lerp(16, 18, k), lerp(-1, 0, k)), g0 + lerp(9.6, 10.6, k), PZ(lerp(16, 18, k), lerp(-1, 0, k)), 6);
    key(3, t > GN.star ? '#ffe0a0' : '#cdb4ff', 10);
  } else if (t < GN.throw - 0.05) {
    // In front of them, it coming down over their head.
    const k = sm(seg(GN.down, GN.throw));
    const e = eye(home + lerp(4.4, 3.5, k), lerp(1.8, 1.2, k), 0.8, 0.5);
    camAt(e.x, e.y, e.z, PX(home), up(lerp(1.35, 1.2, k)), PZ(home), 4);
    key(3.4, '#fff0c8', 9);
  } else if (t < GN.taken + 0.35) {
    const e = eye(home - 4.2, -2, 2);
    camAt(e.x, e.y, e.z, PX(0), g0 + 1.8, PZ(0), 2);
  } else if (t < GN.far) {
    // Looking up after it.
    const e = eye(-9, 3.6, 1.2);
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(5, 40, easeIn(seg(GN.taken + 0.35, GN.far))), PZ(0), 6, -0.08);
  } else if (near) {
    // Close by them, going round with them, the star behind.
    const k = seg(GN.near, GN.old);
    const a = homeA + 0.9 + 1.15 + 0.75 * (t - GN.far) - 0.42;
    const e = spot(14.6 - 0.8 * k, a, 1.5 - 0.6 * k);
    const at = spot(5.5, a + 0.3, 0);
    camAt(e.x, e.y, e.z, at.x, at.y, at.z, 0, 0.08);
    key(1.6, '#ffe8c0', 8);
  } else if (t < GN.nova) {
    // Over the caster's shoulder, on their little world.
    const k = t < GN.near ? sm(seg(GN.far, GN.near)) : 0.4 + 0.6 * sm(seg(GN.old, GN.nova));
    const e = spot(MINE + lerp(6.4, 5, k), homeA + lerp(0.17, 0.1, k), lerp(4.6, 4.1, k));
    camAt(e.x, e.y, e.z, OX, OY + 0.9, OZ, lerp(6, 2, k));
    key(2.6, '#d8ccff', 9);
  } else if (t < GN.rain - 0.1) {
    // The ground again, and all the sky coming down.
    const k = sm(seg(GN.nova, GN.rain));
    const e = eye(home - lerp(6.5, 8.5, k), lerp(2.6, 3.4, k), 1.4, 0.7);
    camAt(e.x, e.y, e.z, PX(14), g0 + lerp(17, 13, k), PZ(14), 12);
    key(3, '#ffe6b8', 12);
  } else if (t < GN.under) {
    // Off to the side of it, high enough to see it all.
    const k = sm(seg(GN.rain, GN.under));
    const a = lerp(-0.85, -0.45, k);
    const e = eye(-Math.cos(a) * 23, Math.sin(a) * 23, 6.5, 1.5);
    camAt(e.x, e.y, e.z, PX(-1), g0 + 3.6, PZ(-1), 6);
  } else {
    // Low in the flowers, looking up at them and the sky.
    const k = sm(seg(GN.under, GN.end));
    const e = eye(home + lerp(4.6, 5.6, k), lerp(1.7, 2.3, k), 0.75, 0.45);
    camAt(e.x, e.y, e.z, PX(home), up(1.25), PZ(home), 6);
    key(9, '#ffeccb', 11);
  }
}
defineMove('genesis', 'Genesis', genesis, GN.end, 22, 14);
setBlast('genesis', 16);
