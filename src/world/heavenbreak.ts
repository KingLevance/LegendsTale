/* Heavenbreak, second telling: a finger drawn across the air, and the sky is cut. It was only ever glass, with a moon
   painted on it, and it comes down. (See moves.ts and spellcuts.ts for how a cut reads; props20.ts for the glass.) */
import { act, actOn, apart, aside, bareHands, beats, blaze, bonus, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, tumble, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { BLOOD, BLOOD_CORE, blitzing } from './moves7';
import { CRANED, FLAT, HUNG, stage, WARY } from './moves8';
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
/** With the Demon Sword in hand, the halves are left standing as two walls with those caught hung between them. */
const HS = {
  guard: 9.95, // the blade up, and red drawn in to it
  go: 10.55, // off one wall and on to the other, through everyone
  home: 12.45, // back where they started
  shut: 12.75, // the walls come round,
  whole: 13.2, // and it's a moon again, with all of them on it
  cut: 14.05, // and every cut opens, the first one with them
  turn: 15.0,
  end: 16.6,
};
/** How many times they cross. */
const PASSES = 11;

const STOOD: Partial<Stance> = { drop: 0.05, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.12 };
const RAISED: Partial<Stance> = { drop: 0.08, twist: 0.3, r: [0.2, 0.28, 0.88], l: [0.38, -0.86, 0.02], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.05, look: 0.2 };
const ACROSS: Partial<Stance> = { drop: 0.12, twist: -0.42, r: [-0.88, 0.42, 0.3], l: [0.4, -0.8, -0.1], rf: [-0.34, 0, 0.16], lf: [0.34, 0, -0.16], nod: 0.02, look: -0.25 };
const LOWERED: Partial<Stance> = { drop: 0.06, twist: -0.1, r: [-0.6, -0.72, 0.1], l: [0.38, -0.86, 0.02], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: -0.25 };
const OPENED: Partial<Stance> = { drop: 0.1, lean: -0.14, r: [-0.92, 0.12, 0.15], l: [0.92, 0.12, 0.15], rp: 0.4, lp: 0.4, rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.24], nod: -0.45 };
const CALLED: Partial<Stance> = { drop: 0.02, lean: -0.16, r: [-0.2, 0.96, 0.12], l: [0.5, -0.7, -0.12], rf: [-0.36, 0, 0.22], lf: [0.36, 0, -0.26], nod: -0.4 };
const BROUGHT: Partial<Stance> = { drop: 0.4, lean: 0.3, twist: 0.2, r: [-0.15, -0.55, 0.75], l: [0.6, -0.5, -0.3], rf: [-0.5, 0, 0.35], lf: [0.45, 0, -0.45], nod: -0.1 };
const PALM: Partial<Stance> = { drop: 0.06, twist: 0.12, r: [-0.4, -0.1, 0.62], rp: -0.8, l: [0.38, -0.86, 0.05], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.22 };
/** The Demon Sword up before them; flat out, the blade ahead; gathered against a wall; and held out to the side, done. */
const GUARD: Partial<Stance> = { drop: 0.42, lean: 0.24, twist: -0.5, r: [-0.1, -0.15, 0.62], rt: [0.5, 0.75, 0.3], edge: 1, l: [0.2, -0.2, 0.6], rf: [-0.55, 0, -0.4], lf: [0.5, 0, 0.45], nod: -0.1, look: 0.35 };
const FLOWN: Partial<Stance> = { hang: 1, lean: 0.2, twist: 0.5, r: [-0.5, 0.35, 0.72], rt: [-0.35, 0.5, 0.8], edge: 1, l: [0.55, -0.5, -0.5], rf: [-0.18, -0.95, -0.3], lf: [0.2, -0.7, -0.1], nod: -0.6 };
const KICKED: Partial<Stance> = { drop: 0.6, lean: 0.45, r: [-0.6, -0.2, -0.5], rt: [-0.4, 0.3, -0.85], edge: 1, l: [0.4, -0.4, 0.6], rf: [-0.42, 0, 0.15], lf: [0.42, 0, -0.15], nod: -0.6 };
const SLID: Partial<Stance> = { drop: 0.55, lean: 0.3, twist: -0.4, r: [-0.85, -0.3, -0.1], rt: [-0.8, 0.1, -0.55], edge: 1, l: [0.45, -0.6, 0.45], rf: [-0.55, 0, -0.35], lf: [0.5, 0, 0.45], nod: -0.15 };
const STILL: Partial<Stance> = { drop: 0.05, twist: -0.1, r: [-0.72, -0.55, 0.1], rt: [-0.6, -0.5, 0.55], edge: 1, l: [0.38, -0.86, 0.02], rf: [-0.36, 0, 0.14], lf: [0.34, 0, -0.14], nod: -0.22 };
/** Flat against the moon, arms and legs out. */
const PINNED: Partial<Stance> = { lean: -0.12, r: [-0.86, 0.48, -0.1], l: [0.86, 0.48, -0.1], rf: [-0.5, -0.84, 0], lf: [0.5, -0.84, 0], hang: 1, nod: 0.35 };
const COWED: Partial<Stance> = { ...FLAT, drop: 0.6, lean: 0.55, r: [-0.4, 0.55, 0.45], l: [0.4, 0.6, 0.4], nod: 0.35 };

/**
 * Heavenbreak (14.8 s). The caster draws one finger across the air in front of them, slowly, and lets the hand fall.
 * Nothing. Then there's a line across the whole of the sky, and across the red moon in it; the two halves of the moon slip
 * past one another; and the sky cracks, out from the line and all the way down to the ground, because it's glass. One
 * piece of it comes down and stands in the earth among them. Then the rest, and where each was there's a light, till
 * there's nothing left up there but the moon. That leans out of its place: it's flat. It turns over once as it falls,
 * comes in two along the cut, and they land one across the other, on their edges. The caster has a last small piece of the
 * sky come down into their palm.
 *
 * With the Demon Sword in hand (16.6 s) the halves come down on their cut edges, one to either side of those caught, who are
 * thrown up between them; and the caster goes from one wall to the other and back, through all of them, leaving a thread of
 * red at every crossing. Then the walls swing round and shut, and it's a moon again, whole, with all of them flat against
 * it. A breath; and every cut opens at once, and the moon goes along with them.
 */
function heavenbreak() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick } = stage();
  c.color = GLASS;
  c.core = SHINE;
  const sword = blitzing(); // (the Demon Sword has its say, once all this is down)
  const BACK = sword ? HS.turn : 12.3;
  const END = sword ? HS.end : HB.end;
  c.dur = END;
  if (!sword) bareHands();
  const AT = Math.min(from, -9.5);
  const open = sm(seg(HB.fall, HB.tip)); // how much of the sky has gone
  dark(t < HB.fall ? 0.72 * sm(seg(0, 0.5)) : lerp(0.72, 0.6, open) * (1 - easeIn(seg(END - 0.7, END))), DUSK);
  if (t < END - 0.06) apart();
  if (t >= HB.cut) showAll();
  else aside();
  slow(t < HB.two ? 0.03 : sword ? lerp(0.03, 0.85, seg(HS.cut, HS.cut + 0.5)) : lerp(0.2, 0.8, seg(HB.two + 0.4, HB.two + 1.4)));
  if (on(0)) act('Idle', END, true);

  // ---- From one wall to the other: where they push off each time (`spot(0)` and the last are on the ground).
  const WALL_IN = 7.5;
  const spot = (j: number) => {
    if (j <= 0 || j >= PASSES) return { x: PX(AT), y: g0 + 0.1, z: PZ(AT), side: 0 };
    const side = j % 2 ? -1 : 1;
    const d = 2 + 5.8 * Math.sin(j * 2.1 + 0.4);
    return { x: PX(d, side * WALL_IN), y: g0 + 1.6 + 7.4 * rnd(j, 51), z: PZ(d, side * WALL_IN), side };
  };
  /** When each crossing sets off (they come quicker and quicker). */
  const sets = (j: number) => HS.go + (HS.home - HS.go) * (j / PASSES) * (1.4 - (0.4 * j) / PASSES);
  /** Who's in the way of the `j`th. */
  const struck = (j: number) => {
    const n = c.victims.length;
    return n >= PASSES ? c.victims.map((_, i) => i).filter((i) => i % PASSES === j) : [j % n];
  };
  const through = (j: number) => {
    const v = c.victims[struck(j)[0]];
    return { x: vx(v), y: midY(v), z: vz(v) };
  };
  const crossing = () => {
    let j = 0;
    while (j < PASSES - 1 && t >= sets(j + 1)) j++;
    const [a, b] = [spot(j), spot(j + 1)];
    const m = through(j);
    const k = seg(sets(j), sets(j + 1));
    const go = Math.min(1, k / 0.72);
    // (By way of whoever's between: to them, and on.)
    const [p0, p1, w] = go < 0.5 ? [a, m, go * 2] : [m, b, go * 2 - 1];
    const x = lerp(p0.x, p1.x, w);
    const z = lerp(p0.z, p1.z, w);
    const y = lerp(p0.y, p1.y, w);
    const way = Math.atan2(b.x - a.x, b.z - a.z);
    if (go < 1 || !b.side) {
      stand(x, z, way, y - ground(x, z) - 0.4);
      tumble(0.9);
      pose(flow(0, [[0, FLOWN]]));
      if (tick(60)) card({ tile: 'glint', x, y: y + 0.4, z, size: 1.5, life: 0.3, face: 'camera', color: BLOOD, hot: 0.9 });
    } else {
      // Feet to the wall, gathered to go again.
      stand(x, z, c.yaw, y - ground(x, z));
      tumble(0, (b.side * Math.PI) / 2);
      pose(flow(0, [[0, KICKED]]));
    }
  };

  // ---- The caster.
  const last = t >= BACK;
  const me = last ? AT - 1 : t < HB.cut ? from : AT;
  if (sword && t > HS.go && t < HS.home) crossing();
  else {
    stand(PX(me), PZ(me), last ? c.yaw + Math.PI : c.yaw);
    tumble(0);
  }
  const p = st.p;
  const mine: Beat[] = [[0, STOOD], [HB.lift, STOOD], [HB.draw - 0.1, RAISED], [HB.draw, RAISED], [HB.drawn, ACROSS], [HB.drawn + 0.15, ACROSS], [HB.cut, LOWERED], [HB.fall, LOWERED], [HB.fall + 0.6, OPENED], [HB.tip - 0.2, OPENED], [HB.tip + 0.3, CALLED], [HB.one - 0.12, CALLED], [HB.one, BROUGHT], [HB.two + 0.5, BROUGHT], [HB.two + 1.4, STOOD], [BACK, PALM, 'cut'], [END - 0.7, PALM], [END - 0.2, STOOD]];

  // ---- The sky.
  const RISE = 0.42; // (how high the moon stands in it, radians)
  const web = easeOut(seg(HB.web, HB.web + 0.9)) * 0.55 + 0.45 * sm(seg(HB.web + 0.5, HB.look + 0.4));
  const sky = prop(0, 'glasssky', PX(0), g0, PZ(0), easeOut(seg(HB.cut, HB.cut + 0.22)), sm(seg(0.1, 0.7)) * (1 - easeIn(seg(END - 0.7, END))), GLASS);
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
  // (Where each hangs between the walls; and then against the moon.)
  const hung = (i: number) => {
    const many = Math.max(1, c.victims.length);
    const a = i * 2.4 + 0.6;
    const w = Math.sqrt((i + 0.5) / many);
    const up1 = sm(seg(HB.two, HB.two + 0.6));
    const k = easeIn(seg(HS.shut + 0.1, HS.whole));
    const v = c.victims[i];
    const d0 = (v.hx - c.ax) * sx + (v.hz - c.az) * cz;
    const e0 = (v.hx - c.ax) * cz - (v.hz - c.az) * sx;
    const bob = 0.18 * Math.sin(t * 2.2 + i * 2) * up1 * (1 - k);
    const d = lerp(lerp(d0, 2 + 5.5 * (((i * 0.618) % 1) - 0.4), up1), 5.6, k);
    const e = lerp(lerp(e0, Math.cos(a) * w * 4.6, up1), Math.cos(a) * w * 6.6, k);
    const y = lerp(lerp(v.hy, g0 + 5 + Math.sin(a) * w * 3.4, up1), g0 + 9 + Math.sin(a) * w * 5.2, k) + bob;
    return { x: PX(d, e), y, z: PZ(d, e) };
  };
  each((v, i) => {
    if (sword && t >= HB.two && t < HS.cut) {
      const h = hung(i);
      hold(v, h.x, h.y, h.z);
      if (!v.big) {
        v.u.yaw = c.yaw + Math.PI + (1 - seg(HS.shut, HS.whole)) * (0.8 * Math.sin(t * 0.9 + i * 1.7));
        v.stance = flow(t, [[HB.two, FLAT], [HB.two + 0.3, HUNG], [HS.whole - 0.04, HUNG], [HS.whole, PINNED]]);
      }
      return;
    }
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
  if (t > HB.fall && t < END - 0.4) {
    light(PX(4), g0 + 16, PZ(4), 8 * open, 60, 0.08, '#ffd9a8');
    if (tick(12)) {
      const n = Math.floor(t * 12);
      for (let j = 0; j < 2; j++) card({ tile: 'glint', x: PX(-2 + (rnd(n, j) - 0.5) * 22, (rnd(n, j + 3) - 0.5) * 22), y: g0 + 6 + 5 * rnd(n, j + 6), z: PZ(-2 + (rnd(n, j) - 0.5) * 22, (rnd(n, j + 3) - 0.5) * 22), size: 0.25 + 0.4 * rnd(n, j + 9), life: 2, vy: -2.6, spin: 3, hot: 1, color: SHINE });
    }
  }

  // ---- The moon. `turn`: how far it's gone over; `swing`: turned about, seen from above; `roll`: round in its own plane.
  const R = 14;
  const plate = (i: number, half: number, d: number, e: number, y: number, turn: number, swing: number, roll: number, hot = 0, gone = 0, r = R) => {
    const fx = sx * Math.cos(swing) + cz * Math.sin(swing);
    const fz = cz * Math.cos(swing) - sx * Math.sin(swing);
    const [ct, sn] = [Math.cos(turn), Math.sin(turn)];
    const pr = prop(i, 'flatmoon', PX(d, e), y, PZ(d, e), r, 1, GLASS);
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
  const WALL = 8.5; // (how far out each half stands)
  const FOOT = g0 - 0.9;
  const [SHUT_R, SHUT_D] = [13, 6];
  const SHUT_Y = g0 + SHUT_R - 1.2;
  const CUT = 0.333; // (the slope of the line across it)
  const D0 = AT - 4 + 50 * Math.cos(RISE);
  const Y0 = g0 + 1 + 50 * Math.sin(RISE);
  const DEEP = g0 + R * 0.66; // where the middle of it comes to rest, its edge in the ground
  // The Demon Sword's: down on their cut edges, one each side, facing in; and then round like a pair of doors, their edges
  // going up on end as they come together. (`a`, `b`: how far down each is.)
  const walls = (a: number, b: number, gone: number) => {
    const k = easeIn(seg(HS.shut, HS.whole));
    const r = lerp(R, SHUT_R, k);
    const hot = t < HS.home ? 0.25 * seg(HB.one, HB.one + 0.1) + 0.45 * seg(HS.go, HS.home) : t < HS.cut ? 0.7 - 0.45 * k : 0.25 + 1.6 * seg(HS.cut, HS.cut + 0.25);
    [a, b].forEach((f, j) => {
      const side = j ? 1 : -1; // (1: to the caster's left)
      const y = t < HB.two ? lerp(g0 + 34 + j, FOOT, f) : lerp(FOOT, SHUT_Y, k);
      plate(5 + j, -side, lerp(lerp(10, 2, f), SHUT_D, k), side * lerp(lerp(0.01, WALL, f), 0, sm(k)), y, t < HB.two ? lerp(1.25, TAU, Math.min(1, f * 1.05)) : 0, side * (Math.PI / 2) * f * (1 - k), j ? Math.PI * lerp(1, 1.5, k) : -Math.PI * 0.5 * k, hot, gone, r);
    });
  };
  if (t > HB.tip + 0.25 && t < END) {
    const gone = sword ? sm(seg(HS.cut, HS.cut + 1.5)) : easeIn(seg(END - 2.1, END - 0.5));
    if (t < HB.edge) {
      const k = seg(HB.tip + 0.25, HB.edge);
      plate(5, 0, lerp(D0, 10, easeIn(k)), 0, lerp(Y0, g0 + 34, sm(k)), 1.25 * easeIn(k), 0, CUT * (1 - k));
    } else {
      // Over it goes, and apart: one half first, its round edge down (it was the upper, till it turned over); the other
      // turning about to come down the same way.
      const over = Math.PI * easeOut(seg(HB.edge - 0.5, HB.one - 0.25));
      const a = easeIn(seg(HB.edge, HB.one));
      const b = easeIn(seg(HB.edge + 0.1, HB.two));
      if (sword) walls(a, b, gone);
      else {
      plate(5, 1, lerp(10, 1, a), lerp(0, -6, a), lerp(g0 + 34, DEEP, a), t < HB.one ? over : Math.PI - 0.16, 0.5 * a, 0.36 * a, 0.9 * seg(HB.one, HB.one + 0.1) * (1 - 0.6 * seg(HB.two, HB.two + 2)), gone);
      plate(6, -1, lerp(10, 6, b), lerp(0, 8, b), lerp(g0 + 35, DEEP + 1.5, b), t < HB.two ? over : Math.PI + 0.12, -0.55 * b, Math.PI * sm(seg(HB.edge + 0.15, HB.two - 0.1)) - 0.42 * b, 0.9 * seg(HB.two, HB.two + 0.1) * (1 - 0.6 * seg(HB.two, HB.two + 2)), gone);
      }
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
    if (sword) for (const side of [-1, 1]) for (let i = 0; i < 4; i++) crater(PX(-6 + 5.5 * i, side * WALL), PZ(-6 + 5.5 * i, side * WALL), 1.8);
    else crater(PX(2), PZ(2), 8);
    shock(PX(2), PZ(2), 75, 1.5, 0.05, SHINE);
    shock(PX(2), PZ(2), 48, 1.2, 0.2, GLASS, 'ring');
    light(PX(2), g0 + 8, PZ(2), 30, 90, 1.4, SHINE);
    each((v, i) => {
      if (sword) chip(v, 0.55);
      else finish(v, 0.7);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, SHINE);
      if (!sword) fling(v, p.x, p.z, 4 + (i % 3) * 2, 9 + (i % 2) * 3, 0.12);
    });
    for (let i = 0; i < 40; i++) card({ tile: 'glint', x: PX(2 + (rnd(i, 21) - 0.5) * 10), y: g0 + 1 + 5 * rnd(i, 22), z: PZ(2 + (rnd(i, 21) - 0.5) * 10), size: 0.5 + rnd(i, 23), life: 1.6, vx: (rnd(i, 24) - 0.5) * 34, vy: 8 + 16 * rnd(i, 25), vz: (rnd(i, 26) - 0.5) * 34, spin: 6, hot: 1, color: i % 3 ? SHINE : GLASS });
    sound('explosion', PX(0), PZ(0), 150, 1);
    sound('finisher', PX(0), PZ(0), 150, 1);
    sound('clang_big', PX(0), PZ(0), 150, 1);
  }

  // ---- The last of it, down into the caster's hand.
  if (last && !sword && t < END - 0.25) {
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
  } else if (sword && !last) {
    if (t < HS.guard) {
      // Behind them, between the walls.
      const k = sm(seg(HB.one - 0.1, HS.guard));
      const e = eye(AT - 7.5 + 1.2 * k, -1.6, 1.3);
      camAt(e.x, e.y, e.z, PX(3), g0 + 5.6, PZ(3), 16);
      key(4.5, '#ffe2c4', 12);
    } else if (t < HS.go) {
      const k = sm(seg(HS.guard, HS.go));
      const e = eye(AT + 3.4 - 0.7 * k, -1.3, 0.85);
      camAt(e.x, e.y, e.z, p.x, up(0.62), p.z, 6, -0.05);
      key(4.5, '#ffd0c8', 9);
    } else if (t < sets(6)) {
      // Down the middle, after them.
      const k = seg(HS.go, sets(6));
      const e = eye(-6.6 + 1.4 * k, 0.7, 2.4);
      camAt(e.x, e.y, e.z, PX(3), g0 + 5.2, PZ(3), 14, 0.06 * Math.sin(k * 5));
      key(4, '#ffc4c0', 16);
    } else if (t < HS.home) {
      // And from the far end, under them.
      const k = seg(sets(6), HS.home);
      const e = eye(10.8 - 1.2 * k, 1.5, 1.2);
      camAt(e.x, e.y, e.z, PX(0), g0 + 5.4, PZ(0), 16, -0.08 + 0.1 * k);
      key(4, '#ffc4c0', 16);
    } else if (t > HS.whole + 0.16 && t < HS.cut - 0.24) {
      // In on them, stuck there.
      const k = seg(HS.whole, HS.cut);
      const e = eye(-6.2 + 1.2 * k, -2.4, 4.6);
      camAt(e.x, e.y, e.z, PX(SHUT_D, 0.2), g0 + 8.4, PZ(SHUT_D, 0.2), 6, -0.05);
      key(5, '#ffd8c8', 18);
    } else {
      // At their back, as it shuts; and comes apart.
      const k = sm(seg(HS.home, HS.turn));
      const e = eye(AT - 4.2 - 1.2 * k, -1.7, 0.9);
      camAt(e.x, e.y, e.z, PX(SHUT_D - 4), g0 + 8.2, PZ(SHUT_D - 4), 16, 0.02);
      key(4.5, '#ffd8c8', 11);
    }
  } else if (!last) {
    // Back behind the caster, and what's standing in the field now.
    const k = sm(seg(HB.one - 0.1, BACK));
    const e = eye(AT - 7 - 4 * k, -3.2, 1.3 + 1.2 * k);
    camAt(e.x, e.y, e.z, PX(3), g0 + 7.5, PZ(3), 14);
    key(4.5, '#ffe2c4', 12);
  } else {
    // Their face, over the last piece of it.
    const k = sm(seg(BACK, END));
    const e = eye(me - lerp(3.5, 3.1, k), lerp(-1.5, -1.2, k), 0.95, 0.5);
    camAt(e.x, e.y, e.z, PX(me, 0.35), up(0.95), PZ(me, 0.35), 6, 0.02);
    key(5, '#ffe2c4', 9);
  }

  // ---- With the Demon Sword in hand.
  if (sword) swordplay();
  else pose(flow(t, mine));
  function swordplay() {
    blaze(t < HS.go ? 0.4 + 0.6 * seg(HB.two, HS.guard) : 1);
    if (t < HS.go || t > HS.home)
      pose(flow(t, [...mine.filter((b) => b[0] < HB.one + 0.1), [HB.two + 0.2, BROUGHT], [HS.guard, GUARD], [HS.go, GUARD], [HS.home, SLID, 'cut'], [HS.whole, SLID], [HS.whole + 0.5, STILL], [HS.turn - 0.01, STILL], [HS.turn, STILL, 'cut']]));
    if (on(HS.guard)) sound('charge', p.x, p.z, 110, 1);
    if (t > HS.guard && t < HS.go) {
      const k = seg(HS.guard, HS.go);
      shake(0.08 + 0.2 * k);
      light(p.x, g0 + 1.4, p.z, 3 + 5 * k, 9, 0.06, BLOOD);
      if (tick(40))
        for (let j = 0; j < 3; j++) {
          const a = rnd(Math.floor(t * 40) * 3 + j, 40) * TAU;
          card({ tile: 'glint', x: p.x + Math.cos(a) * 3, y: g0 + 0.5 + rnd(j, Math.floor(t * 40)) * 1.8, z: p.z + Math.sin(a) * 3, size: 0.4, life: 0.3, vx: -Math.cos(a) * 9.5, vz: -Math.sin(a) * 9.5, face: 'camera', color: BLOOD_CORE, hot: 1 });
        }
    }
    // The crossings: a cut in passing, a kick at the wall, and a thread left hanging all the way.
    const n = c.victims.length;
    for (let j = 0; j < PASSES; j++) {
      const [t0, t1] = [sets(j), sets(j + 1)];
      if (t < t0) break;
      const [a, b] = [spot(j), spot(j + 1)];
      const at = t0 + (t1 - t0) * 0.36;
      const land = t0 + (t1 - t0) * 0.72;
      const m = through(j);
      if (on(t0)) sound(j % 2 ? 'swing_heavy' : 'cast_whoosh', a.x, a.z, 120, 0.8);
      if (on(at)) {
        shake(0.35);
        for (const i of struck(j)) {
          const v = c.victims[i];
          bonus(v, 0.04 * Math.min(1, n / PASSES));
          actOn(v, 'Hit_A', 0.3, true);
          card({ tile: 'crescent', x: vx(v), y: midY(v), z: vz(v), size: 3.6, grow: 1.4, life: 0.32, face: 'camera', color: BLOOD_CORE, hot: 1, rot: rnd(j, 41) * TAU });
          sparks(vx(v), midY(v), vz(v), 12, 8, { life: 0.45, size: 0.22, color: BLOOD_CORE, fadeTo: BLOOD, drag: 3 });
        }
        sound('hit_spell', m.x, m.z, 110, 0.6);
      }
      if (b.side && on(land)) {
        shake(0.45);
        card({ tile: 'shock', x: b.x - cz * b.side * 1.2, y: b.y + 0.9, z: b.z + sx * b.side * 1.2, size: 1.6, grow: 2, life: 0.35, face: 'camera', color: SHINE, hot: 1 });
        sparks(b.x, b.y, b.z, 16, 8, { life: 0.6, size: 0.18, color: SHINE, fadeTo: GLASS, gravity: 12, drag: 1 });
        sound('block', b.x, b.z, 120, 0.7);
      }
      if (t < HS.shut + 0.12) {
        const fade = 1 - seg(HS.shut, HS.shut + 0.12);
        const [g1, g2] = [seg(t0, at), seg(at, land)];
        const ends = [[a, m, g1], [m, b, g2]] as const;
        ends.forEach(([u, v, g], q) => {
          const mine1 = !j && !q ? fade * (1 - seg(t1, t1 + 0.3)) : fade; // (the first would be under the lens)
          if (g <= 0 || mine1 <= 0) return;
          const w = propTo(10 + j * 2 + q, 'wire', u.x, u.y + 0.3, u.z, lerp(u.x, v.x, g), lerp(u.y, v.y, g) + 0.3, lerp(u.z, v.z, g), 0.13, mine1, BLOOD);
          Object.assign(w, { h: 0, k: 0.5, m: 0, nx: j * 3 + q, nz: 1 });
        });
      }
    }
    if (t > HS.go && t < HS.home) light(PX(2), g0 + 5, PZ(2), 7, 22, 0.08, BLOOD);
    if (on(HS.home)) {
      sound('slam', p.x, p.z, 110, 0.7);
      shock(p.x, p.z, 7, 0.4, 0, BLOOD, 'puffRing');
      sparks(p.x, g0 + 0.2, p.z, 20, 6, { life: 0.5, size: 0.2, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 8, drag: 2 });
    }
    // Shut.
    if (on(HS.shut)) sound('rumble', PX(4), PZ(4), 150, 1);
    if (t > HS.shut && t < HS.whole) shake(0.15 + 0.5 * seg(HS.shut, HS.whole));
    if (on(HS.whole)) {
      flash(0.35);
      punch(0.9);
      shake(1.4);
      sound('clang_big', PX(4), PZ(4), 160, 1);
      sound('slam', PX(4), PZ(4), 160, 1);
      sound('hit_heavy', PX(4), PZ(4), 160, 1);
      shock(PX(SHUT_D), PZ(SHUT_D), 30, 0.9, 0, SHINE);
      card({ tile: 'lance', x: PX(SHUT_D - 0.5), y: SHUT_Y, z: PZ(SHUT_D - 0.5), size: 2.4, tall: SHUT_R * 2.2, life: 0.35, hot: 1, color: SHINE });
      for (let i = 0; i < 18; i++) card({ tile: 'glint', x: PX(SHUT_D - 0.6), y: g0 + 18 * rnd(i, 61), z: PZ(SHUT_D - 0.6), size: 0.5 + 0.6 * rnd(i, 62), life: 1, vx: cz * (rnd(i, 63) - 0.5) * 22 - sx * 4, vy: 5 * rnd(i, 64), vz: -sx * (rnd(i, 63) - 0.5) * 22 - cz * 4, spin: 6, hot: 1, color: SHINE });
    }
    // A breath; every cut there, faint, waiting to open.
    if (t > HS.whole + 0.25 && t < HS.cut && tick(20))
      each((v, i) => card({ tile: 'trace', x: vx(v), y: midY(v), z: vz(v), size: 0.5, stretch: 7, life: 0.1, face: 'camera', color: BLOOD_CORE, hot: 1, rot: 0.6 + (i % 2) * 1.6, alpha: 0.6 * seg(HS.whole + 0.25, HS.cut) }));
    if (on(HS.cut - 0.12)) sound('block', p.x, p.z, 120, 1);
    if (on(HS.cut)) {
      impact(0.2);
      flash(0.8);
      shake(1.8);
      punch(1.6);
      lines(1);
      const face = SHUT_D - 0.7;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        const w = i ? 5.5 : 0;
        const at = { x: PX(face, Math.cos(a) * w), y: SHUT_Y + Math.sin(a) * w, z: PZ(face, Math.cos(a) * w) };
        card({ tile: 'trace', ...at, size: i ? 1.4 : 2.4, stretch: 12, grow: 1.4, life: 0.6, delay: i * 0.02, face: 'camera', color: i % 2 ? '#ffffff' : BLOOD_CORE, hot: 1, rot: rnd(i, 66) * Math.PI });
        card({ tile: 'burst', ...at, size: 6, grow: 1.8, life: 0.4, delay: i * 0.03, face: 'camera', color: BLOOD, hot: 0.7 });
      }
      each((v, i) => {
        const [x, y, z] = [vx(v), midY(v), vz(v)];
        for (const s of [0.7, 0.7 + Math.PI / 2]) card({ tile: 'trace', x, y, z, size: 1.4, stretch: 5, grow: 1.3, life: 0.5, face: 'camera', color: s < 1 ? '#ffffff' : BLOOD_CORE, hot: 1, rot: s });
        sparks(x, y, z, 24, 9, { life: 0.8, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, gravity: 12, drag: 1.5 });
        bonus(v, 0.35, false);
        finish(v, 0.3);
        fling(v, PX(SHUT_D + 3), PZ(SHUT_D + 3), 3 + 2 * (i % 3), -5, 0);
      });
      light(PX(3), g0 + 8, PZ(3), 24, 60, 1, BLOOD);
      sound('finisher', PX(2), PZ(2), 170, 1);
      sound('explosion', PX(2), PZ(2), 170, 1);
      sound('cast_ice', PX(2), PZ(2), 170, 1);
    }
    if (t > HS.cut && t < HS.cut + 1.7) {
      const k = seg(HS.cut, HS.cut + 1.7);
      const pr = prop(33, 'shards', PX(SHUT_D - 1), SHUT_Y - 7 * k * k, PZ(SHUT_D - 1), 9, 1 - easeIn(k), GLASS);
      pr.h = easeOut(k) * 0.8;
    }
  }
}
defineMove('heavenbreak', 'Heavenbreak', heavenbreak, HB.end, 22, 9);
setBlast('heavenbreak', 16);
