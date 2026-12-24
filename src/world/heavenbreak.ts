/* Heavenbreak, second telling: a finger drawn across the air, and the sky is cut. It was only ever glass, with a moon
   painted on it, and it comes down. (See moves.ts and spellcuts.ts for how a cut reads; props20.ts for the glass.) */
import { act, apart, aside, bareHands, beats, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { blitz, blitzing, blitzShot } from './moves7';
import { CRANED, FLAT, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GLASS = '#ff4a4a';
const SHINE = '#ffe9d2';
const DUSK = '#12040f';

const HB = {
  lift: 0.35, // a finger, held up
  draw: 0.85, // and drawn across
  drawn: 1.6,
  cut: 2.05, // a line across the sky, and across the moon
  slip: 2.7, // the two halves of it slide
  web: 3.0, // and the whole of it cracks, out from there
  look: 4.15, // those under it look up
  first: 4.75, // one piece
  fall: 5.05, // and then the rest
  tip: 7.35, // only the moon left; it leans out
  edge: 8.25, // and seen from the side, it's as thin as a plate
  one: 9.0, // half of it lands
  two: 9.4, // and the other half
  end: 14.8,
};

const STOOD: Partial<Stance> = { drop: 0.05, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.12 };
const RAISED: Partial<Stance> = { drop: 0.08, twist: 0.3, r: [0.2, 0.28, 0.88], l: [0.38, -0.86, 0.02], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.05, look: 0.2 };
const ACROSS: Partial<Stance> = { drop: 0.12, twist: -0.42, r: [-0.88, 0.42, 0.3], l: [0.4, -0.8, -0.1], rf: [-0.34, 0, 0.16], lf: [0.34, 0, -0.16], nod: 0.02, look: -0.25 };
const LOWERED: Partial<Stance> = { drop: 0.06, twist: -0.1, r: [-0.6, -0.72, 0.1], l: [0.38, -0.86, 0.02], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: -0.25 };
const OPENED: Partial<Stance> = { drop: 0.1, lean: -0.14, r: [-0.92, 0.12, 0.15], l: [0.92, 0.12, 0.15], rp: 0.4, lp: 0.4, rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.24], nod: -0.45 };
const CALLED: Partial<Stance> = { drop: 0.02, lean: -0.16, r: [-0.2, 0.96, 0.12], l: [0.5, -0.7, -0.12], rf: [-0.36, 0, 0.22], lf: [0.36, 0, -0.26], nod: -0.4 };
const BROUGHT: Partial<Stance> = { drop: 0.4, lean: 0.3, twist: 0.2, r: [-0.15, -0.55, 0.75], l: [0.6, -0.5, -0.3], rf: [-0.5, 0, 0.35], lf: [0.45, 0, -0.45], nod: -0.1 };
const PALM: Partial<Stance> = { drop: 0.06, twist: 0.12, r: [-0.4, -0.1, 0.62], rp: -0.8, l: [0.38, -0.86, 0.05], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.22 };
const COWED: Partial<Stance> = { ...FLAT, drop: 0.6, lean: 0.55, r: [-0.4, 0.55, 0.45], l: [0.4, 0.6, 0.4], nod: 0.35 };

/**
 * Heavenbreak (14.8 s). The caster draws one finger across the air in front of them, slowly, and lets the hand fall.
 * Nothing. Then there's a line across the whole of the sky, and across the red moon in it; the two halves of the moon slip
 * past one another; and the sky cracks, out from the line and all the way down to the ground, because it's glass. One
 * piece of it comes down and stands in the earth among them. Then the rest, and where each was there's a light, till
 * there's nothing left up there but the moon. That leans out of its place: it's flat. It turns over once as it falls,
 * comes in two along the cut, and they land one across the other, on their edges. The caster has a last small piece of the
 * sky come down into their palm.
 */
function heavenbreak() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick } = stage();
  c.color = GLASS;
  c.core = SHINE;
  const sword = blitzing(); // (the Demon Sword has its say, once all this is down)
  const BACK = sword ? 13.25 : 12.3;
  if (!sword) bareHands();
  const AT = sword ? from : Math.min(from, -9.5);
  const open = sm(seg(HB.fall, HB.tip)); // how much of the sky has gone
  dark(t < HB.fall ? 0.72 * sm(seg(0, 0.5)) : lerp(0.72, 0.6, open) * (1 - easeIn(seg(HB.end - 0.7, HB.end))), DUSK);
  if (t < HB.end - 0.06) apart();
  if (t >= HB.cut) showAll();
  else aside();
  slow(t < HB.two ? 0.03 : sword ? 0.12 : lerp(0.2, 0.8, seg(HB.two + 0.4, HB.two + 1.4)));
  if (on(0)) act('Idle', HB.end, true);

  // ---- The caster.
  const last = t >= BACK;
  const me = last ? AT - 1 : t < HB.cut ? from : AT;
  stand(PX(me), PZ(me), last ? c.yaw + Math.PI : c.yaw);
  const p = st.p;
  const mine: Beat[] = [[0, STOOD], [HB.lift, STOOD], [HB.draw - 0.1, RAISED], [HB.draw, RAISED], [HB.drawn, ACROSS], [HB.drawn + 0.15, ACROSS], [HB.cut, LOWERED], [HB.fall, LOWERED], [HB.fall + 0.6, OPENED], [HB.tip - 0.2, OPENED], [HB.tip + 0.3, CALLED], [HB.one - 0.12, CALLED], [HB.one, BROUGHT], [HB.two + 0.5, BROUGHT], [HB.two + 1.4, STOOD], [BACK, PALM, 'cut'], [HB.end - 0.7, PALM], [HB.end - 0.2, STOOD]];

  // ---- The sky.
  const RISE = 0.42; // (how high the moon stands in it, radians)
  const web = easeOut(seg(HB.web, HB.web + 0.9)) * 0.55 + 0.45 * sm(seg(HB.web + 0.5, HB.look + 0.4));
  const sky = prop(0, 'glasssky', PX(0), g0, PZ(0), easeOut(seg(HB.cut, HB.cut + 0.22)), sm(seg(0.1, 0.7)) * (1 - easeIn(seg(HB.end - 0.7, HB.end))), GLASS);
  sky.tx = sx * Math.cos(RISE);
  sky.ty = Math.sin(RISE);
  sky.tz = cz * Math.cos(RISE);
  sky.h = web;
  sky.k = open;
  sky.m = easeOut(seg(HB.slip, HB.slip + 0.25)) * 0.7 + 0.5 * seg(HB.slip + 0.25, HB.tip);
  sky.nx = 0;
  sky.ny = t < HB.tip + 0.25 ? 1 : 0;
  sky.nz = 1 + 0.6 * (1 - seg(HB.two, HB.two + 0.5)) * seg(HB.two - 0.01, HB.two);

  // ---- Those caught: a look up, arms over their heads, and that's all there's time for.
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, SHINE);
  });
  each((v, i) => {
    if (t >= HB.two) return;
    hold(v, v.hx, v.hy, v.hz);
    const d = 0.09 * (i % 5);
    v.stance = flow(t, [[0, WARY], [HB.cut + 0.2 + d, WARY], [HB.cut + 0.7 + d, CRANED], [HB.first + d, CRANED], [HB.first + 0.35 + d, COWED], [HB.tip + d, COWED], [HB.tip + 0.5 + d, CRANED], [HB.one, CRANED], [HB.one + 0.1, FLAT]]);
  });

  // ---- The line, drawn in the air; and then in the sky.
  const h = grip();
  const m = c.mem;
  if (on(HB.lift)) sound('cast_light', p.x, p.z, 60, 0.6);
  if (on(HB.draw)) {
    m[1] = h.x;
    m[2] = h.y + 0.12;
    m[3] = h.z;
    sound('shimmer', p.x, p.z, 80, 1);
  }
  if (t > HB.draw && t < HB.cut) {
    if (t < HB.drawn + 0.05) {
      m[4] = h.x;
      m[5] = h.y + 0.12;
      m[6] = h.z;
    }
    const w = propTo(1, 'wire', m[1], m[2], m[3], m[4], m[5], m[6], 0.035, 1, SHINE);
    w.h = 0;
    w.k = 0;
    w.m = 0;
    if (t < HB.drawn && tick(40)) sparks(h.x, h.y + 0.12, h.z, 1, 0.5, { life: 0.4, size: 0.07, color: SHINE, fadeTo: GLASS, gravity: 2 });
    light(h.x, h.y + 0.2, h.z, 2.2, 5, 0.08, SHINE);
  }
  if (on(HB.cut)) {
    flash(0.18);
    punch(0.3);
    sound('block', p.x, p.z, 130, 1);
  }
  if (on(HB.slip)) {
    shake(0.5);
    sound('slam', p.x, p.z, 130, 0.8);
    sound('rumble', p.x, p.z, 130, 0.8);
  }
  if (t > HB.web && t < HB.look) beats(HB.web, HB.look, 6, (i) => {
    shake(0.45 - 0.04 * i);
    sound(i % 2 ? 'cast_ice' : 'clang_big', p.x, p.z, 130, 1 - 0.1 * i);
  });

  // ---- One piece of it; and then the rest.
  const f0 = c.victims[0];
  const oneX = f0 ? f0.hx - sx * 1.7 + cz * 1.2 : PX(-1.7, 1.2);
  const oneZ = f0 ? f0.hz - cz * 1.7 - sx * 1.2 : PZ(-1.7, 1.2);
  const lands = (x: number, z: number, size: number) => {
    const y = ground(x, z);
    card({ tile: 'flare', x, y: y + 0.4, z, size, life: 0.18, face: 'camera', hot: 1, color: SHINE });
    sparks(x, y + 0.3, z, 9, 7, { life: 0.7, size: 0.16, color: SHINE, fadeTo: GLASS, gravity: 14, drag: 1 });
  };
  const RAIN = HB.tip - HB.fall - 0.7;
  const burst = easeOut(seg(HB.one, HB.one + 0.75));
  if (t > HB.first - 0.9 && burst < 1) {
    const a = prop(2, 'panes', oneX, g0, oneZ, 0.01, 1, GLASS);
    a.m = 2.6;
    a.h = t - (HB.first - 0.9);
    a.nx = 0;
    a.k = burst;
    // (Only the near ones and the far ones: they stand all about the field.)
    if (t > HB.fall - 0.4) {
      const b = prop(3, 'panes', PX(0.5), g0, PZ(0.5), 13, 1, GLASS);
      b.h = t - (HB.fall - 0.4);
      b.nx = RAIN;
      b.k = burst;
      const d = prop(4, 'panes', PX(9), g0, PZ(9), 34, 1, GLASS);
      d.h = t - (HB.fall - 0.2);
      d.nx = RAIN;
      d.k = burst;
    }
  }
  if (on(HB.first)) {
    lands(oneX, oneZ, 3);
    shake(0.5);
    sound('cast_ice', oneX, oneZ, 120, 1);
    sound('hit_heavy', oneX, oneZ, 120, 0.7);
  }
  if (t > HB.fall + 0.3 && t < HB.tip) {
    beats(HB.fall + 0.4, HB.tip - 0.1, 26, (i) => {
      const v = c.victims[i % Math.max(1, c.victims.length)];
      const a = rnd(i, 1) * TAU;
      const r = i % 2 ? 1.2 : 3 + 9 * rnd(i, 2);
      const x = (v && i % 2 ? v.hx : PX(0)) + Math.cos(a) * r;
      const z = (v && i % 2 ? v.hz : PZ(0)) + Math.sin(a) * r;
      lands(x, z, 2 + 2 * rnd(i, 3));
      if (v && i % 2) {
        chip(v, 0.03);
        v.u.flash = Math.min(v.u.flash, 0.04);
        hitFx(vx(v), midY(v), vz(v), 1.5, SHINE);
      }
      if (i % 3 === 0) sound(i % 2 ? 'cast_ice' : 'hit_spell', x, z, 120, 0.8);
    });
    if (tick(9)) shake(0.28);
  }
  // (What comes in where it was.)
  if (t > HB.fall && t < HB.end - 0.4) {
    light(PX(4), g0 + 16, PZ(4), 8 * open, 60, 0.08, '#ffd9a8');
    if (tick(12)) {
      const n = Math.floor(t * 12);
      for (let j = 0; j < 2; j++) card({ tile: 'glint', x: PX(-2 + (rnd(n, j) - 0.5) * 22, (rnd(n, j + 3) - 0.5) * 22), y: g0 + 6 + 5 * rnd(n, j + 6), z: PZ(-2 + (rnd(n, j) - 0.5) * 22, (rnd(n, j + 3) - 0.5) * 22), size: 0.25 + 0.4 * rnd(n, j + 9), life: 2, vy: -2.6, spin: 3, hot: 1, color: SHINE });
    }
  }

  // ---- The moon. `turn`: how far it's gone over; `swing`: turned about, seen from above; `roll`: round in its own plane.
  const R = 14;
  const plate = (i: number, half: number, d: number, e: number, y: number, turn: number, swing: number, roll: number, hot = 0, gone = 0) => {
    const fx = sx * Math.cos(swing) + cz * Math.sin(swing);
    const fz = cz * Math.cos(swing) - sx * Math.sin(swing);
    const [ct, sn] = [Math.cos(turn), Math.sin(turn)];
    const pr = prop(i, 'flatmoon', PX(d, e), y, PZ(d, e), R, 1, GLASS);
    pr.nx = -fx * ct;
    pr.ny = -sn;
    pr.nz = -fz * ct;
    // (Along it, and up it, for whoever it faces.)
    const [ax, az] = [-fz, fx];
    const [bx, by, bz] = [-fx * sn, ct, -fz * sn];
    pr.tx = ax * Math.cos(roll) + bx * Math.sin(roll);
    pr.ty = by * Math.sin(roll);
    pr.tz = az * Math.cos(roll) + bz * Math.sin(roll);
    pr.h = half;
    pr.k = hot;
    pr.m = gone;
  };
  const CUT = 0.333; // (the slope of the line across it)
  const D0 = AT - 4 + 50 * Math.cos(RISE);
  const Y0 = g0 + 1 + 50 * Math.sin(RISE);
  const DEEP = g0 + R * 0.66; // where the middle of it comes to rest, its edge in the ground
  if (t > HB.tip + 0.25 && t < HB.end) {
    const gone = easeIn(seg(HB.end - 2.1, HB.end - 0.5));
    if (t < HB.edge) {
      const k = seg(HB.tip + 0.25, HB.edge);
      plate(5, 0, lerp(D0, 10, easeIn(k)), 0, lerp(Y0, g0 + 34, sm(k)), 1.25 * easeIn(k), 0, CUT * (1 - k));
    } else {
      // Over it goes, and apart: one half first, its round edge down (it was the upper, till it turned over); the other
      // turning about to come down the same way.
      const over = Math.PI * easeOut(seg(HB.edge - 0.5, HB.one - 0.25));
      const a = easeIn(seg(HB.edge, HB.one));
      const b = easeIn(seg(HB.edge + 0.1, HB.two));
      plate(5, 1, lerp(10, 1, a), lerp(0, -6, a), lerp(g0 + 34, DEEP, a), t < HB.one ? over : Math.PI - 0.16, 0.5 * a, 0.36 * a, 0.9 * seg(HB.one, HB.one + 0.1) * (1 - 0.6 * seg(HB.two, HB.two + 2)), gone);
      plate(6, -1, lerp(10, 6, b), lerp(0, 8, b), lerp(g0 + 35, DEEP + 1.5, b), t < HB.two ? over : Math.PI + 0.12, -0.55 * b, Math.PI * sm(seg(HB.edge + 0.15, HB.two - 0.1)) - 0.42 * b, 0.9 * seg(HB.two, HB.two + 0.1) * (1 - 0.6 * seg(HB.two, HB.two + 2)), gone);
    }
  }
  if (on(HB.tip + 0.25)) {
    flash(0.2);
    punch(0.5);
    shake(0.7);
    sound('rumble', p.x, p.z, 130, 1);
    sound('clang_big', p.x, p.z, 130, 1);
  }
  if (on(HB.edge - 0.1)) sound('dive', PX(0), PZ(0), 140, 1);
  if (on(HB.one)) {
    impact(0.12);
    flash(0.5);
    punch(1.2);
    shake(1.6);
    strike(0.2, 3);
    crush(PX(1.5), PZ(1.5), 10);
    shock(PX(1.5), PZ(1.5), 40, 1, 0, SHINE);
    sound('slam', PX(1), PZ(1), 150, 1);
    sound('clang_big', PX(1), PZ(1), 150, 1);
  }
  if (on(HB.two)) {
    frame(0.1, '#2a0008');
    impact(0.24);
    flash(1);
    punch(1.9);
    shake(2);
    lines(0.8);
    crush(PX(2), PZ(2), 14);
    crater(PX(2), PZ(2), 8);
    shock(PX(2), PZ(2), 75, 1.5, 0.05, SHINE);
    shock(PX(2), PZ(2), 48, 1.2, 0.2, GLASS, 'ring');
    light(PX(2), g0 + 8, PZ(2), 30, 90, 1.4, SHINE);
    each((v, i) => {
      if (sword) chip(v, 0.55);
      else finish(v, 0.7);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, SHINE);
      if (sword) fling(v, PX(2), PZ(2), 6 + (i % 3) * 2, 6 + (i % 2) * 3, 0.15);
      else fling(v, p.x, p.z, 4 + (i % 3) * 2, 9 + (i % 2) * 3, 0.12);
    });
    for (let i = 0; i < 40; i++) card({ tile: 'glint', x: PX(2 + (rnd(i, 21) - 0.5) * 10), y: g0 + 1 + 5 * rnd(i, 22), z: PZ(2 + (rnd(i, 21) - 0.5) * 10), size: 0.5 + rnd(i, 23), life: 1.6, vx: (rnd(i, 24) - 0.5) * 34, vy: 8 + 16 * rnd(i, 25), vz: (rnd(i, 26) - 0.5) * 34, spin: 6, hot: 1, color: i % 3 ? SHINE : GLASS });
    sound('explosion', PX(0), PZ(0), 150, 1);
    sound('finisher', PX(0), PZ(0), 150, 1);
    sound('clang_big', PX(0), PZ(0), 150, 1);
  }

  // ---- The last of it, down into the caster's hand.
  if (last && t < HB.end - 0.25) {
    const k = sm(seg(BACK, BACK + 0.8));
    const y = lerp(h.y + 1.5, h.y + 0.16, k);
    card({ tile: 'glint', x: h.x, y, z: h.z, size: 0.34 + 0.05 * Math.sin(t * 9), life: 0.05, face: 'camera', rot: t * 1.4, hot: 1, color: SHINE });
    light(h.x, y + 0.2, h.z, 2.5, 5, 0.08, SHINE);
    if (on(BACK + 0.8)) sound('shimmer', p.x, p.z, 60, 1);
  }

  // ---- The shots.
  if (t < HB.cut - 0.02) {
    // Close, from in front: their hand crosses between.
    const k = sm(seg(0, HB.cut));
    const e = eye(me + lerp(3.4, 2.9, k), lerp(0.9, 0.2, k), 1.3);
    camAt(e.x, up(0.7), e.z, PX(me), up(0.78), PZ(me), -4);
    key(3.5, '#ffd2c8', 7);
  } else if (t < HB.look) {
    // Low behind them, and the whole of the sky.
    const k = sm(seg(HB.cut, HB.look));
    const e = eye(AT - 3.6 - 1.6 * k, -1.7, 0.75);
    camAt(e.x, e.y, e.z, PX(AT + 8), g0 + 5.6, PZ(AT + 8), 6 + 6 * k);
    key(4, '#ffb8b0', 9);
  } else if (t < HB.fall + 0.35) {
    // Down among them: what are they looking at?
    const k = sm(seg(HB.look, HB.fall + 0.35));
    const e = eye(-6.4 + 0.6 * k, 4.6 - 0.8 * k, 0.75);
    camAt(e.x, e.y, e.z, PX(1), g0 + lerp(2.7, 1.9, k), PZ(1), 8, -0.05);
    key(5, '#ffd2c0', 12);
  } else if (t < HB.tip) {
    // Behind the caster, up and back: it all comes down.
    const k = sm(seg(HB.fall + 0.35, HB.tip));
    const e = eye(AT - 6 - 2.5 * k, 2.4 - 0.8 * k, 1.3 + 0.7 * k);
    camAt(e.x, e.y, e.z, PX(2), g0 + 6.8, PZ(2), 13);
    key(4, '#ffd9b0', 11);
  } else if (t < HB.edge) {
    // The moon, over their head.
    const k = easeIn(seg(HB.tip + 0.2, HB.edge));
    const e = eye(AT - 4, 1.2, 0.7);
    camAt(e.x, e.y, e.z, PX(AT + 9), g0 + lerp(7.2, 12.5, k), PZ(AT + 9), 14);
    key(4, '#ffd9b0', 9);
  } else if (t < HB.one - 0.1) {
    // From under it: a line, falling.
    const k = seg(HB.edge, HB.one);
    const e = eye(-8.5, 3, 0.7);
    camAt(e.x, e.y, e.z, PX(3), g0 + lerp(17, 9.5, easeIn(k)), PZ(3), 18, -0.06);
    key(4, '#ffd9b0', 9);
  } else if (!last) {
    // Back behind the caster, and what's standing in the field now.
    const k = sm(seg(HB.one - 0.1, BACK));
    const e = eye(AT - 7 - 4 * k, -3.2, 1.3 + 1.2 * k);
    camAt(e.x, e.y, e.z, PX(3), g0 + 7.5, PZ(3), 14);
    key(4.5, '#ffe2c4', 12);
  } else {
    // Their face, over the last piece of it.
    const k = sm(seg(BACK, HB.end));
    const e = eye(me - lerp(3.5, 3.1, k), lerp(-1.5, -1.2, k), 0.95, 0.5);
    camAt(e.x, e.y, e.z, PX(me, 0.35), up(0.95), PZ(me, 0.35), 6, 0.02);
    key(5, '#ffe2c4', 9);
  }

  // ---- With the Demon Sword in hand: through every one of them while they hang over it all.
  const inAir = (v: (typeof c.victims)[number]) => ({ x: v.u.x, y: v.u.y + v.u.def.scale * 0.9, z: v.u.z });
  const phase = blitz(HB.two + 0.55, inAir, 0, (v, i) => {
    finish(v, 0.3);
    fling(v, p.x, p.z, 2 + (i % 3), -14, 0);
  });
  if (phase) blitzShot(phase, inAir, 0);
  else pose(flow(t, mine));
}
defineMove('heavenbreak', 'Heavenbreak', heavenbreak, HB.end, 22, 9);
setBlast('heavenbreak', 16);
