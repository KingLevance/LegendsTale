/* Black Pyre, fourth telling: a black flame small enough to stand on a palm, thrown up at the sky, and the sky catches.
   (See moves.ts and spellcuts.ts for how a cut reads; props19.ts for the fire; props11.ts for the black sun.) */
import { act, apart, aside, bareHands, beats, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const PYRE = '#9a3dff';
const PYRE_CORE = '#f0d8ff';
const NIGHT = '#0a0316';

const BP = {
  lit: 0.3, // a black flame over their palm
  toss: 1.5, // thrown up
  touch: 2.35, // it meets the sky, and the sky catches
  torn: 4.7, // burnt open from one side to the other
  land: 3.75, // and the ground under the foe
  up: 5.0, // they go up in it
  sun: 5.2, // out of the hole comes a black sun
  near: 7.3, // and hangs over the field
  fist: 8.55, // the hand shut on it
  gone: 9.0, // nothing left of it but a drop
  hit: 9.95, // which lands
  back: 12.2, // the caster, and what they've lit behind them
  out: 13.5, // put out between finger and thumb
  end: 14.9,
};

const PALM: Partial<Stance> = { drop: 0.08, lean: 0.02, twist: 0.15, r: [-0.42, -0.08, 0.6], rp: -0.8, l: [0.4, -0.85, 0.05], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.2 };
const DIPPED: Partial<Stance> = { ...PALM, drop: 0.3, lean: 0.12, r: [-0.4, -0.5, 0.5], nod: 0.05 };
const THROWN: Partial<Stance> = { drop: -0.02, lean: -0.2, twist: 0.1, r: [-0.25, 0.98, 0.15], rp: -0.4, l: [0.5, -0.7, -0.15], rf: [-0.4, 0, 0.25], lf: [0.4, 0, -0.3], nod: -0.6 };
const WATCHING: Partial<Stance> = { ...THROWN, drop: 0.05, lean: -0.14, r: [-0.45, -0.8, 0.1], nod: -0.55 };
const RISEN: Partial<Stance> = { drop: 0.25, lean: -0.12, r: [-0.75, 0.45, 0.35], l: [0.75, 0.45, 0.35], rp: -0.6, lp: -0.6, rf: [-0.48, 0, 0.25], lf: [0.48, 0, -0.3], nod: -0.3 };
const REACHING: Partial<Stance> = { drop: 0.15, lean: -0.2, twist: 0.12, r: [-0.2, 0.92, 0.35], l: [0.5, -0.6, -0.15], rf: [-0.45, 0, 0.25], lf: [0.45, 0, -0.3], nod: -0.5 };
const STOOD: Partial<Stance> = { drop: 0.05, lean: 0, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.1 };
const SHUT: Partial<Stance> = { ...PALM, r: [-0.36, 0.02, 0.58], rp: 0.5, nod: 0.12 };

const embers = (x: number, y: number, z: number, n: number, spread: number, rise = 3) => sparks(x, y, z, n, 2.5, { life: 1.4, size: 0.2, color: PYRE_CORE, fadeTo: PYRE, gravity: -rise, drag: 0.8, spread });

/**
 * Black Pyre (14.9 s). The caster throws the flame off their palm straight up. It's a spark by the time it meets the sky,
 * and the sky catches like paper: a hole in it, its edge alight, burning wider and wider till there's no sky left, only
 * what was behind it, and burning scraps of it coming down. The ground goes the same way, and everyone on it is taken up in
 * black fire. Out of the hole comes a black sun, and they go round it. The caster shuts a hand on it, and it's a drop, and
 * every fire goes out. It falls. It lands; and there's a pyre from there to where the sky was. The caster has their back to
 * it, the same small flame on their palm; they close their fingers on that, and it all goes out.
 */
function blackpyre() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = PYRE;
  c.core = PYRE_CORE;
  bareHands();
  const AT = Math.min(from, -9.5);
  const MID = 13; // (where the sun hangs and the drop lands: well beyond where they stood)
  const HIGH = g0 + 51; // (it's a sun: it's got to be looked up at)
  const SUN = 10.6;
  const lit = t < BP.out + 0.12;
  dark(lit ? 0.6 * sm(seg(0, 0.6)) + 0.37 * sm(seg(BP.touch + 0.3, BP.torn - 0.3)) * (1 - 0.3 * seg(BP.gone, BP.gone + 0.05)) : 0.85 * (1 - easeOut(seg(BP.out + 0.12, BP.end - 0.3))), NIGHT);
  if (t < BP.end - 0.06) apart();
  if (t >= BP.toss) showAll();
  else aside();
  slow(t < BP.hit ? 0.03 : lerp(0.3, 0.8, seg(BP.hit + 0.3, BP.hit + 1.2)));
  if (on(0)) act('Idle', BP.end, true);

  // ---- The caster.
  const last = t >= BP.back;
  const mine: Beat[] = [[0, STOOD], [BP.lit, PALM], [BP.toss - 0.3, PALM], [BP.toss - 0.08, DIPPED], [BP.toss + 0.12, THROWN], [BP.toss + 0.7, THROWN], [BP.touch + 0.5, WATCHING], [BP.up - 0.3, WATCHING], [BP.up, RISEN], [BP.near - 0.7, RISEN], [BP.near - 0.1, REACHING], [BP.hit - 0.1, REACHING], [BP.back, PALM, 'cut'], [BP.out - 0.05, PALM], [BP.out + 0.1, SHUT], [BP.end - 0.9, SHUT], [BP.end - 0.3, STOOD]];
  pose(flow(t, mine));
  const me = last ? AT - 1 : t < BP.toss ? from : lerp(from, AT, sm(seg(BP.toss, BP.toss + 0.3)));
  stand(PX(me), PZ(me), last ? c.yaw + Math.PI : c.yaw);
  const p = st.p;

  // ---- Those caught.
  const drawn = sm(seg(BP.near - 1.1, BP.near));
  const shut = easeIn(seg(BP.fist + 0.05, BP.gone));
  const fallen = easeIn(seg(BP.gone + 0.12, BP.hit));
  const lone = c.victims.length < 2;
  each((v, i) => {
    if (t >= BP.hit) return;
    if (t < BP.up) {
      hold(v, v.hx, v.hy, v.hz);
      v.stance = flow(t, [[0, WARY], [BP.touch - 0.1, WARY], [BP.touch + 0.5, CRANED]]);
      return;
    }
    // Up in the fire one after another; then round in the disc of the sun; and into it.
    const a0 = i * 2.4 + 0.5;
    const spread = lone ? 0 : 1.6 + 0.9 * Math.sqrt(i);
    const go = BP.up + 0.07 * (i % 6);
    const lift = easeIn(seg(go, go + 0.5)) * 0.35 + 0.65 * easeOut(seg(go + 0.25, BP.near - 0.8));
    const w = a0 + 1.5 * (t - BP.up) + 7 * shut;
    const out_ = SUN * (1.75 + 0.22 * (i % 3)) * (1 - shut);
    const d = MID + Math.cos(w) * out_;
    const e = Math.sin(w) * out_;
    const y = lerp(v.hy, g0 + 13 + 0.7 * Math.sin(t * 2 + i * 1.7), lift);
    hold(v, lerp(lerp(v.hx, PX(Math.cos(a0) * spread, Math.sin(a0) * spread), lift), PX(d, e), drawn), lerp(y, HIGH + (Math.cos(w) * 0.8 - Math.sin(w) * 0.2) * out_, drawn), lerp(lerp(v.hz, PZ(Math.cos(a0) * spread, Math.sin(a0) * spread), lift), PZ(d, e), drawn), true, 2.2 * lift + 4 * shut, Math.max(0.03, 1 - 1.02 * shut));
    v.stance = { ...flow(0, [[0, HUNG]]) };
    if (t < BP.fist && tick(15)) sparks(v.x, v.y + 0.6, v.z, 1, 0.8, { life: 0.7, size: 0.3, color: PYRE_CORE, fadeTo: PYRE, drag: 2 });
  });
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, PYRE);
  });

  // ---- The flame on the palm: at the start of it, and at the end.
  const h = grip();
  if (t < BP.toss || (last && t < BP.out + 0.12)) {
    const born = last ? 1 - seg(BP.out, BP.out + 0.1) : easeOut(seg(BP.lit - 0.1, BP.lit + 0.3));
    const b = prop(1, 'blackfire', h.x, h.y + 0.05, h.z, 0.22 * born, 1, PYRE);
    b.h = 0.6 * born;
    b.k = 0;
    b.m = 1;
    if (tick(14)) embers(h.x, h.y + 0.3, h.z, 1, 0.1, 2);
    light(h.x, h.y + 0.5, h.z, 3 * born, 6, 0.08, PYRE);
  }
  if (on(BP.lit - 0.1)) {
    sound('cast_fire', p.x, p.z);
    sound('cast_dark', p.x, p.z);
  }

  // ---- Thrown: up, and up, till it's a spark; and what it meets there.
  const SX = PX(48);
  const SZ = PZ(48);
  const SY = g0 + 43;
  const m = c.mem;
  if (on(BP.toss)) {
    m[0] = h.x;
    m[1] = h.y;
    m[2] = h.z;
    sound('cast_whoosh', p.x, p.z, 80, 1);
    sound('cast_fire', p.x, p.z, 80, 1);
  }
  if (t >= BP.toss && t < BP.touch + 0.05) {
    const k = easeOut(seg(BP.toss, BP.touch)) * 0.6 + 0.4 * seg(BP.toss, BP.touch);
    const at = (q: number): [number, number, number] => [lerp(m[0], SX, q), lerp(m[1], SY, q) + 9 * Math.sin(q * Math.PI), lerp(m[2], SZ, q)];
    const [x, y, z] = at(k);
    const [bx, by, bz] = at(Math.max(0, k - 0.16));
    const b = prop(1, 'blackfire', x, y - 0.4, z, lerp(0.26, 1.5, k), 1, PYRE);
    b.h = lerp(0.8, 3.4, k);
    b.k = 0.3;
    b.m = 1;
    const w = propTo(2, 'wire', bx, by, bz, x, y, z, lerp(0.1, 0.5, k), 1, PYRE);
    w.h = 0;
    w.k = 0.6;
    w.m = 0.2;
    if (tick(30)) embers(x, y, z, 2, 0.3 + k, 2);
    light(x, y, z, 6, 14, 0.08, PYRE);
  }
  const open = t < BP.out ? 0.018 * easeOut(seg(BP.touch, BP.touch + 0.25)) + 0.3 * sm(seg(BP.touch + 0.2, BP.land + 0.2)) + 0.682 * easeIn(seg(BP.land - 0.45, BP.torn)) : 1 - easeIn(seg(BP.out + 0.05, BP.out + 0.6));
  if (t >= BP.touch && open > 0) {
    // (Lit where the spark met it, from wherever it's seen.)
    const s = prop(0, 'skyfire', PX(0), g0, PZ(0), 1, 1, PYRE);
    const eyes = PX(-14);
    s.tx = SX - eyes;
    s.ty = SY - g0;
    s.tz = SZ - PZ(-14);
    if (t > BP.gone + 0.06) {
      // (Behind the pyre, from there on, so it stands black against it.)
      const e = last ? eye(me - 3.3, -1.35, 1) : eye(MID - 20, 32, 3);
      s.tx = PX(MID) - e.x;
      s.tz = PZ(MID) - e.z;
      s.ty = Math.hypot(s.tx, s.tz) * (last ? 0.4 : 0.3);
    }
    s.h = open;
    s.k = t < BP.hit ? 1 - 0.75 * shut : 1.2;
    s.m = t < BP.hit ? 0.12 * seg(BP.gone + 0.06, BP.hit) : (1 + 0.8 * (1 - seg(BP.hit, BP.hit + 0.9)) + 0.07 * Math.sin(t * 11)) * (1 - seg(BP.out, BP.out + 0.12));
    const a = prop(3, 'skyash', PX(-2), g0 - 1, PZ(-2), 17, sm(seg(BP.touch + 0.9, BP.touch + 1.8)) * (1 - seg(BP.out, BP.out + 0.5)), PYRE);
    a.h = 1;
  }
  if (on(BP.touch)) {
    flash(0.25);
    shake(0.4);
    sound('hit_heavy', p.x, p.z, 120, 0.8);
    sound('portal_open', p.x, p.z, 120, 0.8);
  }
  if (on(BP.touch + 0.5)) {
    sound('cast_fire', p.x, p.z, 120, 1);
    sound('rumble', p.x, p.z, 120, 1);
  }

  // ---- And the ground, out from under them.
  const LAND = 27;
  const stood = 1 - shut; // (every fire there is, put out when the hand shuts)
  if (t > BP.land && t < BP.end) {
    const s = prop(4, 'blackland', PX(4), g0, PZ(4), t < BP.gone ? LAND : 42, 1 - seg(BP.out + 0.05, BP.out + 0.7), PYRE);
    s.h = easeOut(seg(BP.land, BP.land + 1.5));
    s.k = t < BP.hit ? 1 - 0.9 * shut : lerp(1.3, 0.6, seg(BP.hit + 0.6, BP.back));
  }
  if (t > BP.land && t < BP.gone) {
    const w = prop(5, 'wildfire', PX(MID), g0, PZ(MID), 21, stood, PYRE);
    w.h = 0.75 * sm(seg(BP.land + 0.1, BP.land + 1.6));
    w.k = Math.max(0.55 * sm(seg(BP.near - 1, BP.near)), 1.4 * shut);
    w.m = 0;
    light(PX(0), g0 + 4, PZ(0), 12 * stood, 34, 0.08, PYRE);
    // (One for each of them, and they go up in it.)
    each((v, i) => {
      if (i > 9) return;
      const lit_ = easeOut(seg(BP.land + 0.25 + 0.06 * i, BP.land + 0.75 + 0.06 * i));
      const rise = v.big ? 0 : sm(seg(BP.up, BP.up + 1.1));
      const f = prop(8 + i, 'blackfire', vx(v), lerp(ground(v.hx, v.hz), v.y - 1.6, rise), vz(v), (v.big ? 2.6 : 1.25) * lit_, 1 - drawn, PYRE);
      f.h = (v.big ? 7 : 3.4) * lit_ * (1 + 0.5 * rise);
      f.k = 0;
      f.m = i + 3;
    });
  }
  if (on(BP.land)) {
    shake(0.8);
    strike(0.07);
    sound('explosion', PX(0), PZ(0), 100, 0.8);
  }
  if (on(BP.up)) {
    punch(0.7);
    shake(1);
    lines(0.6);
    strike(0.12, 2.4);
    shock(PX(0), PZ(0), 20, 0.6, 0, PYRE);
    embers(PX(0), g0 + 2, PZ(0), 40, 3.5, 7);
    sound('boom', PX(0), PZ(0), 110, 1);
    sound('cast_wind', PX(0), PZ(0), 110, 1);
  }

  // ---- The black sun: far off through the hole, and nearer, and over the field.
  if (t > BP.sun - 0.9 && t < BP.gone + 0.02) {
    const come = sm(seg(BP.sun - 0.3, BP.near));
    const s = prop(6, 'blacksun', lerp(SX, PX(MID), come), lerp(SY, HIGH, come), lerp(SZ, PZ(MID), come), lerp(9.5 * easeOut(seg(BP.sun - 0.9, BP.sun)), SUN, come) * (1 + 0.02 * Math.sin(t * 5)) * (1 - 0.95 * shut), 1, PYRE);
    s.h = 0.7 + 0.35 * come + 0.5 * shut;
    s.k = sm(seg(BP.near - 1.3, BP.near)) * (1 - 0.5 * shut);
    s.m = 0.2 + 1.2 * shut;
    light(PX(MID - 4), g0 + 21, PZ(MID - 4), 18 * come, 70, 0.08, PYRE);
    // (What's loose on the ground goes up to it.)
    if (tick(14)) {
      const a = rnd(Math.floor(t * 14), 5) * TAU;
      const r = 5 + 9 * rnd(Math.floor(t * 14), 6);
      const x = PX(MID + Math.cos(a) * r, Math.sin(a) * r);
      const z = PZ(MID + Math.cos(a) * r, Math.sin(a) * r);
      sparks(x, ground(x, z) + 0.5, z, 3, 1, { life: 1.6, size: 0.24, color: PYRE_CORE, fadeTo: PYRE, gravity: -9, drag: 0.4, spread: 1 });
    }
  }
  if (on(BP.sun)) {
    sound('charge', PX(MID), PZ(MID), 130, 1);
    sound('rumble', PX(MID), PZ(MID), 130, 1);
  }
  if (on(BP.near - 0.1)) {
    shake(0.9);
    strike(0.12, 2.6);
    crush(PX(MID), PZ(MID), 9);
    sound('boom', PX(MID), PZ(MID), 130, 1);
  }
  if (t > BP.near && t < BP.fist) beats(BP.near, BP.fist, 5, () => strike(0.03, 1.5));
  if (on(BP.fist)) {
    punch(0.8);
    shake(0.7);
    lines(0.6);
    sound('hit_heavy', p.x, p.z, 80, 1);
    sound('cast_dark', p.x, p.z, 120, 1);
  }

  // ---- A drop of it. Nothing else moves.
  if (t >= BP.gone && t < BP.hit) {
    const y = lerp(HIGH, g0 + 0.5, fallen);
    const s = prop(6, 'blacksun', PX(MID), y, PZ(MID), 0.62, 1, PYRE);
    s.h = 1.25;
    s.k = 0;
    s.m = 0;
    const w = propTo(2, 'wire', PX(MID), Math.min(HIGH, y + 13 * fallen + 0.2), PZ(MID), PX(MID), y, PZ(MID), 0.24, 1, PYRE_CORE);
    w.h = 0;
    w.k = 0;
    w.m = 0;
    light(PX(MID), Math.max(y, g0 + 3), PZ(MID), 9 + 9 * fallen, 34, 0.08, PYRE);
  }

  // ---- It lands.
  if (on(BP.hit)) {
    frame(0.1, '#120022');
    impact(0.24);
    flash(1);
    punch(1.8);
    shake(2);
    crush(PX(MID), PZ(MID), 13);
    crater(PX(MID), PZ(MID), 8);
    shock(PX(MID), PZ(MID), 75, 1.5, 0.05, PYRE_CORE);
    shock(PX(MID), PZ(MID), 48, 1.2, 0.2, PYRE, 'ring');
    light(PX(MID), g0 + 9, PZ(MID), 34, 100, 1.6, PYRE);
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
      fling(v, PX(MID), PZ(MID), 9 + (i % 3) * 2, 12 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(MID), PZ(MID), 150, 1);
    sound('finisher', PX(MID), PZ(MID), 150, 1);
    sound('boom', PX(MID), PZ(MID), 150, 1);
  }
  if (t >= BP.hit && lit) {
    // The pyre: as high as the sky was; a skirt of it about the foot; and the whole field alight, out from it.
    const out_ = 1 - easeIn(seg(BP.out, BP.out + 0.12));
    const tall = easeOut(seg(BP.hit, BP.hit + 0.55));
    const a = prop(8, 'blackfire', PX(MID), g0 - 9, PZ(MID), (16.5 + 1.2 * Math.sin(t * 1.7)) * easeOut(seg(BP.hit, BP.hit + 0.25)) * out_, 1, PYRE);
    a.h = lerp(14, 69, tall) * out_; // (from down in the hole it's made)
    a.k = 0;
    a.m = 31;
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1;
      const f = prop(9 + i, 'blackfire', PX(MID - 3 + 2.4 * i, side * (9 + 1.6 * i)), g0 - 6, PZ(MID - 3 + 2.4 * i, side * (9 + 1.6 * i)), 6.5 * easeOut(seg(BP.hit + 0.08 * i, BP.hit + 0.4 + 0.08 * i)) * out_, 1, PYRE);
      f.h = (25 + 8 * rnd(i, 4)) * easeOut(seg(BP.hit + 0.08 * i, BP.hit + 0.6 + 0.08 * i)) * out_;
      f.k = 0;
      f.m = 40 + i;
    }
    const w = prop(5, 'wildfire', PX(MID), g0, PZ(MID), 26, out_, PYRE);
    w.h = 0.85 * easeOut(seg(BP.hit + 0.1, BP.hit + 1));
    w.k = 0.4 * (1 - seg(BP.hit, BP.hit + 1.2));
    w.m = 1;
    w.ny = 1.6;
    light(PX(MID), g0 + 8, PZ(MID), 26, 80, 0.08, PYRE);
    if (tick(15)) embers(PX(MID), g0 + 2, PZ(MID), 8, 9, 12);
    if (t < BP.hit + 1.6 && tick(8)) shake(0.35);
  }

  // ---- And out.
  if (on(BP.out)) {
    sound('swing', p.x, p.z, 60, 1);
    sound('hit_heavy', p.x, p.z, 60, 0.6);
    flash(0.12);
    shake(0.35);
    for (let i = 0; i < 4; i++) card({ tile: 'smoke', x: PX(MID + (i - 1.5) * 5, (i % 2 ? 1 : -1) * 4), y: g0 + 5 + 5 * i, z: PZ(MID + (i - 1.5) * 5, (i % 2 ? 1 : -1) * 4), size: 16, life: 1.3, face: 'camera', color: '#2a1838', alpha: 0.5 });
  }
  if (t > BP.out + 0.05 && t < BP.out + 0.9 && tick(12)) card({ tile: 'smoke', x: h.x, y: h.y + 0.25, z: h.z, size: 0.35, life: 0.7, face: 'camera', color: '#cbb8e0', alpha: 0.35 });

  // ---- The shots.
  if (t < BP.toss - 0.02) {
    // Close: their face over the flame.
    const k = sm(seg(0, BP.toss));
    const e = eye(me + lerp(3.1, 2.4, k), lerp(1.2, 0.85, k), 1.35);
    camAt(e.x, up(0.62), e.z, PX(me + 0.25, -0.22), up(0.68), PZ(me + 0.25, -0.22), -8);
    key(3.5, '#d9b8ff', 7);
  } else if (t < BP.land - 0.02) {
    // Low behind them: it goes up, and it catches; back, and back, as there's more of it.
    const k = sm(seg(BP.toss, BP.touch));
    const q = sm(seg(BP.touch, BP.land));
    const e = eye(AT - lerp(3, 5.5, k) - 3 * q, -1.5 - 0.6 * q, lerp(0.8, 1.1, q));
    camAt(e.x, e.y, e.z, PX(AT + 8), g0 + lerp(3.2, 6.6, k) - 0.5 * q, PZ(AT + 8), 4 + 8 * q);
    key(4, '#c9a2ff', 9);
  } else if (t < BP.up + 0.35) {
    // Down among them, and it's all round them.
    const k = sm(seg(BP.land, BP.up + 0.35));
    const e = eye(-7.5 + 0.8 * k, 5.2 - 1.6 * k, 0.8);
    camAt(e.x, e.y, e.z, PX(0.5), g0 + lerp(1.7, 3.2, k * k), PZ(0.5), 6, -0.05);
    key(5, '#d9b8ff', 12);
  } else if (t < BP.fist - 0.02) {
    // Behind the caster: them going up to it, and it coming down to them.
    const k = sm(seg(BP.up + 0.35, BP.near));
    const q = sm(seg(BP.near, BP.fist));
    const e = eye(me - lerp(9.5, 11, k) + 1.2 * q, lerp(2.9, 2.2, k), 0.9, 0.5);
    camAt(e.x, e.y, e.z, PX(MID), g0 + lerp(10, 21.5, k), PZ(MID), lerp(10, 18, k));
    key(4, '#c9a2ff', 11);
  } else if (t < BP.gone + 0.06) {
    // The hand against it, shut.
    // (From down behind them, looking up along the arm.)
    const e = eye(me - 2.1, 0.5, 0.4, 0.35);
    camAt(e.x, e.y, e.z, PX(me + 0.6, -0.1), up(1.35), PZ(me + 0.6, -0.1), 14, 0.05);
    key(4, '#d9b8ff', 7);
  } else if (t < BP.back) {
    // Off to the side: the whole empty field and one thing falling. Then this.
    const k = sm(seg(BP.hit, BP.back));
    // (Down with it as it falls.)
    const e = eye(MID - 15 - 9 * k, 25 + 13 * k, 2.4 + 2.6 * k, 1.4);
    camAt(e.x, e.y, e.z, PX(MID - 5 + k), t < BP.hit ? g0 + lerp(25, 7, fallen) : g0 + 7 + 7.5 * sm(seg(BP.hit, BP.hit + 0.8)), PZ(MID - 5 + k), lerp(14, 8, fallen));
  } else {
    // Their face over the flame again; and look what's behind them.
    const k = sm(seg(BP.back, BP.end));
    const e = eye(me - lerp(3.5, 3.1, k), lerp(-1.5, -1.2, k), 0.95, 0.5);
    camAt(e.x, e.y, e.z, PX(me, 0.35), up(0.95), PZ(me, 0.35), 6, 0.02);
    key(8, '#d9b8ff', 9);
  }
}
defineMove('blackpyre', 'Black Pyre', blackpyre, BP.end, 22, 12);
setBlast('blackpyre', 16);
