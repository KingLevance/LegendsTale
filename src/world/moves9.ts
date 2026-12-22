/* Two that bind: Heaven's Fetters (the Spirit Chains) and Ninefold Seal (the Sealing Tags). Every stance is given limb
   by limb (see stance.ts). See moves.ts for how a move reads. */
import { act, actOn, apart, bareHands, beats, camAt, card, chip, clamp01, crater, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, gripL, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, tap, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { FLAT, stage, THROWN, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
/** Where the i-th of those caught is drawn to about the middle: round and out, none on another. */
const place = (i: number, r0 = 2.2, step = 1) => ({ a: i * 2.4, r: r0 + step * Math.sqrt(i) });

// ---------------------------------------------------------------------------------------------------------------------
// Spirit Chains: Heaven's Fetters.

const GOLD = '#ffc53d';
const PALE = '#fff3cf';
const NIGHT = '#0c1024';

const WHEEL: Partial<Stance> = { drop: 0.3, lean: 0.05, twist: -0.3, r: [-0.35, 0.85, 0.1], l: [0.75, -0.1, 0.4], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35], nod: 0.05 };
const WHEEL2: Partial<Stance> = { ...WHEEL, twist: 0.35, r: [0.1, 0.85, 0.2], l: [0.6, -0.35, 0.55] };
const PLANTED: Partial<Stance> = { drop: 0.85, lean: 0.85, r: [-0.3, -0.75, 0.55], l: [0.3, -0.75, 0.55], rf: [-0.5, 0, -0.55], lf: [0.5, 0, 0.45], nod: -0.55 };
const CROSSED: Partial<Stance> = { drop: 0.55, lean: -0.25, twist: -0.25, r: [0.35, 0.05, 0.6], l: [-0.35, -0.1, 0.65], rf: [-0.55, 0, 0.5], lf: [0.5, 0, -0.45], nod: -0.1 };
const COILED: Partial<Stance> = { drop: 0.9, lean: 0.6, twist: -0.8, r: [-0.45, -0.7, -0.2], l: [-0.1, -0.7, 0.4], rf: [-0.55, 0, -0.4], lf: [0.5, 0, 0.45], nod: -0.4 };
const HURLED: Partial<Stance> = { drop: 0.02, lean: -0.4, r: [-0.2, 0.95, 0.25], l: [0.2, 0.95, 0.25], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: -0.6 };
/** Turned away from it, the chain over the shoulder: braced; and thrown into it. */
const BRACED: Partial<Stance> = { drop: 0.35, lean: 0.25, twist: 0.2, r: [0.05, 0.2, 0.35], l: [-0.35, 0.3, 0.3], rf: [-0.35, 0, -0.5], lf: [0.35, 0, 0.45], nod: -0.1 };
const HAULED: Partial<Stance> = { drop: 0.75, lean: 1.0, twist: 0.1, r: [0.1, -0.05, 0.75], l: [-0.15, 0.05, 0.75], rf: [-0.4, 0, -0.95], lf: [0.4, 0, 0.55], nod: -0.75 };
const HAULED_L: Partial<Stance> = { ...HAULED, twist: -0.1, rf: [-0.4, 0, 0.55], lf: [0.4, 0, -0.95] };
/** Up straight, one arm held out to it; and the fist shut. */
const REACHED: Partial<Stance> = { drop: 0.12, lean: -0.05, twist: 0.35, r: [-0.2, 0.15, 0.95], l: [0.45, -0.75, -0.1], rp: 0.6, rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.3], nod: 0.05 };
const SHUT: Partial<Stance> = { drop: 0.35, lean: 0.1, twist: -0.35, r: [-0.45, 0.05, 0.35], l: [0.55, -0.5, 0.35], rf: [-0.5, 0, 0.35], lf: [0.5, 0, -0.4], nod: 0.1 };
const STRUNG: Partial<Stance> = { lean: -0.2, r: [-0.85, 0.5, -0.05], l: [0.85, 0.5, -0.05], rf: [-0.25, -0.9, -0.2], lf: [0.25, -0.9, -0.25], hang: 1, nod: 0.35 };

const FT = {
  cast: 0.7, // into the ground
  burst: 1.3, // and out of it, round them
  bound: 1.85,
  yank: 2.45,
  hurl: 3.1, // up
  catch: 3.6, // on something
  pull: [4.05, 4.6, 5.15],
  land: 5.85,
  shut: 7.05,
  end: 9.3,
};

/**
 * Heaven's Fetters. The chains are wheeled overhead and driven into the ground; they run under it, breaking out and in
 * like something swimming, and come up in a ring round everyone, over, and down on them, one to each. A heave, and
 * they're strung up in the air between them. The caster hurls the last two at the sky. The clouds open, and the chains
 * have hold of something. They turn their back to it, and haul: once, twice, and at the third it comes: the anchor that
 * heaven hangs from, down through the hole. It stands there in the ground. Letters light on it, foot to ring; the hand
 * shuts; and it all goes back up at once.
 */
function fetters() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  const many = c.victims.length;
  const RING = 8.5;
  const SKY = 38;
  const TALL = 17; // (the anchor)
  dark(t < FT.shut ? 0.58 * sm(seg(0, 0.5)) + 0.2 * seg(FT.hurl, FT.catch) : 0.78 * (1 - sm(seg(FT.shut + 0.7, FT.end - 0.4))), NIGHT);
  if (t < FT.end - 0.06) apart();
  showAll();
  slow(t < FT.shut ? 0.03 : lerp(0.35, 0.8, seg(FT.shut + 0.3, FT.shut + 0.9)));
  if (on(0)) act('Idle', FT.end, true);

  // ---- The caster.
  const [P1, P2, P3] = FT.pull;
  const mine: Beat[] = [[0, WHEEL], [0.17, WHEEL2], [0.34, WHEEL], [0.5, { ...WHEEL2, r: [-0.2, 0.95, -0.2], l: [0.3, 0.85, -0.1], lean: -0.25 }], [FT.cast - 0.08, { ...WHEEL2, r: [-0.2, 0.95, -0.2], l: [0.3, 0.85, -0.1], lean: -0.25 }], [FT.cast, PLANTED], [FT.yank - 0.2, PLANTED], [FT.yank, CROSSED], [FT.hurl - 0.42, CROSSED], [FT.hurl - 0.16, COILED], [FT.hurl - 0.06, COILED], [FT.hurl + 0.04, HURLED], [FT.catch + 0.05, HURLED], [P1 - 0.12, BRACED], [P1, HAULED], [P1 + 0.25, HAULED], [P2 - 0.14, BRACED], [P2, HAULED_L], [P2 + 0.25, HAULED_L], [P3 - 0.16, { ...BRACED, lean: 0.05, drop: 0.6 }], [P3 + 0.02, HAULED], [FT.land - 0.08, { ...HAULED, drop: 0.95 }], [FT.land + 0.25, { ...HAULED, drop: 0.95 }], [FT.land + 0.65, REACHED], [FT.shut - 0.14, REACHED], [FT.shut, SHUT], [FT.end, { ...SHUT, drop: 0.15, r: [-0.4, -0.6, 0.45], l: [0.45, -0.65, 0.35], twist: -0.1, lean: 0 }]];
  pose(flow(t, mine));
  const strides = 1.1 * (easeOut(seg(P1 - 0.05, P1 + 0.12)) + easeOut(seg(P2 - 0.05, P2 + 0.12)) + easeOut(seg(P3 - 0.05, P3 + 0.2)));
  const AT = Math.min(from, -RING - 2.4); // (clear of the ring)
  const mineD = lerp(from, AT, sm(seg(FT.cast - 0.55, FT.cast - 0.05))) - strides;
  const away = Math.PI * (sm(seg(FT.catch + 0.05, P1 - 0.1)) - sm(seg(FT.land + 0.3, FT.land + 0.6)));
  stand(PX(mineD), PZ(mineD), c.yaw + away, t < FT.cast ? 1.5 * Math.sin(Math.PI * seg(FT.cast - 0.45, FT.cast)) : 0);
  const p = st.p;
  const hr = grip();
  const hl = gripL();
  const chain = (slot: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, size: number, shown: number, sag: [number, number, number] = [0, 0, 0], slide = 0, heat = 0.1) => {
    const l = propTo(slot, 'links', ax, ay, az, bx, by, bz, size, 1, GOLD);
    l.h = shown;
    [l.nx, l.ny, l.nz] = sag;
    l.m = slide;
    l.k = heat;
    return l;
  };

  // ---- The two in hand: wheeled; driven in; thrown up; hauled on; and hanging.
  const top = { x: PX(0), y: g0 + SKY, z: PZ(0) };
  const down = t < P3 ? 3 * easeOut(seg(P1 - 0.04, P1 + 0.25)) + 4 * easeOut(seg(P2 - 0.04, P2 + 0.25)) : lerp(7, SKY + 3 - TALL * 0.1, easeIn(seg(P3 + 0.05, FT.land)));
  const foot = g0 + SKY + 1.5 - down - TALL * 0.02; // (the anchor's crown)
  const eyeOf = { x: PX(0.9), y: Math.max(foot, g0 - 1.6) + TALL * 0.96, z: PZ(0.9) };
  if (t < FT.cast) {
    for (let i = 0; i < 2; i++) {
      const h = i ? hl : hr;
      const a = t * 17 + i * Math.PI;
      const drop = easeIn(seg(FT.cast - 0.1, FT.cast));
      const r = 2.7 * sm(seg(0, 0.2));
      const ex = lerp(p.x + Math.sin(a) * r, PX(mineD + 1.6, i ? 0.7 : -0.7), drop);
      const ez = lerp(p.z + Math.cos(a) * r, PZ(mineD + 1.6, i ? 0.7 : -0.7), drop);
      const ey = lerp(up(1.35) + 0.4 * i, g0 - 0.4, drop);
      chain(i, h.x, h.y, h.z, ex, ey, ez, 0.3, 1, [Math.cos(a) * -0.7, 0.1, Math.sin(a) * 0.7], 0, 1.1);
    }
    if (tick(11)) sound('swing', p.x, p.z, 60, 0.7);
  } else if (t < FT.hurl) {
    for (let i = 0; i < 2; i++) {
      const h = i ? hl : hr;
      const x = PX(AT + 1.8, i ? 1 : -1);
      const z = PZ(AT + 1.8, i ? 1 : -1);
      chain(i, h.x, h.y, h.z, x, ground(x, z) - 0.4, z, 0.3, 1, [0, 0, 0], -t * 9 * (t < FT.bound ? 1 : 0));
    }
  } else if (t < FT.shut + 0.02) {
    for (let i = 0; i < 2; i++) {
      const h = i ? hl : hr;
      const held = t >= FT.catch;
      const e = held ? eyeOf : { x: top.x, y: top.y + 6, z: top.z };
      const taut = held ? seg(P1 - 0.15, P1) * (1 - seg(FT.land, FT.land + 0.3)) : 1;
      const s = (i ? 1 : -1) * 0.8;
      chain(i, h.x, h.y, h.z, e.x + cz * s * 0.3, e.y, e.z - sx * s * 0.3, held ? 0.55 : 0.5, held ? 1 : easeOut(seg(FT.hurl, FT.catch)), [cz * s * (1 - taut), -2.6 * (1 - taut), -sx * s * (1 - taut)], t < P3 ? down * 0.3 : 0, held ? 0.14 + 0.3 * seg(FT.shut - 0.5, FT.shut) : 1.15);
    }
  }

  // ---- Driven into the ground, and running through it.
  if (on(FT.cast)) {
    sound('slam', p.x, p.z);
    sound('clang_big', p.x, p.z);
    shake(0.8);
    punch(0.5);
    lines(0.5);
    shock(PX(AT + 1.8), PZ(AT + 1.8), 8, 0.4, 0, PALE);
    dust(PX(AT + 1.8), PZ(AT + 1.8), 2.4, 6);
  }
  const HOPS = 3;
  if (t > FT.cast && t < FT.burst + 0.25) for (let i = 0; i < 2; i++) for (let j = 0; j < HOPS; j++) {
    const s = i ? 1 : -1;
    const a = FT.cast + 0.05 + j * 0.15 + i * 0.05;
    const k = seg(a, a + 0.34);
    if (k <= 0 || k >= 1) continue;
    const d = (q: number) => lerp(AT + 1.8, -1, q / HOPS);
    const e = (q: number) => s * (1 + 2.6 * Math.sin((q / HOPS) * Math.PI));
    // (A back of it, over the ground and in again: up out of it at one end, gone in at the other.)
    const lift = 1.7 * Math.sin(Math.PI * k);
    chain(2 + i * HOPS + j, PX(d(j), e(j)), g0 - 0.7, PZ(d(j), e(j)), PX(d(j + 1), e(j + 1)), g0 - 0.7, PZ(d(j + 1), e(j + 1)), 0.62, 1, [0, 1.2 * lift, 0], -k * 5, 0.2);
    if (on(a)) dust(PX(d(j), e(j)), PZ(d(j), e(j)), 1.5, 4);
    if (on(a + 0.2)) dust(PX(d(j + 1), e(j + 1)), PZ(d(j + 1), e(j + 1)), 1.5, 4);
  }
  if (on(FT.cast + 0.08)) sound('rumble', c.ax, c.az);

  // ---- Out of it, in a ring; over; and down on them.
  const N = Math.min(14, Math.max(8, many));
  const spot = (i: number) => {
    const q = place(i, many > 1 ? 2.3 : 0.4, 0.95);
    return { d: Math.cos(q.a) * q.r, e: Math.sin(q.a) * q.r, h: 2.6 + 1.5 * ((i * 0.618) % 1) + (i === 0 ? 0.6 : 0) };
  };
  const fall = easeIn(seg(P3 + 0.3, FT.land));
  const taken = (i: number) => FT.burst + 0.5 + 0.03 * (i % 7);
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (on(0)) actOn(v, 'Idle', FT.end, true);
    if (on(taken(i))) {
      chip(v, 0.12);
      hitFx(vx(v), midY(v), vz(v), 1.7, GOLD);
      sound('block', vx(v), vz(v), 60, 0.6);
    }
    if (v.big || t >= FT.shut) return;
    const q = spot(i);
    const k = sm(seg(taken(i) + 0.12, FT.yank - 0.12));
    const jerk = easeOut(seg(FT.yank - 0.05, FT.yank + 0.06));
    // Driven down under it at the last, and out from its foot.
    const off = 1 + (3.4 / Math.max(1.6, Math.hypot(q.d, q.e)) - 0.2) * fall * (Math.hypot(q.d, q.e) < 3.4 ? 1 : 0);
    const x = lerp(v.hx, PX(q.d * off, q.e * off), k);
    const z = lerp(v.hz, PZ(q.d * off, q.e * off), k);
    hold(v, x, 0, z);
    const h = 0.9 * k + (q.h - 0.9) * jerk + 0.12 * Math.sin(t * 2.6 + i * 1.7) * k;
    v.y = ground(x, z) + h * (1 - fall) + 1.5 * Math.sin(Math.PI * seg(FT.land, FT.land + 0.4));
    v.roll = 0.14 * Math.sin(t * 2 + i) * k * (1 - fall);
    v.u.yaw = Math.atan2(PX(AT) - x, PZ(AT) - z);
    const wait = 0.04 * (i % 5);
    v.stance = flow(t, [[0, WARY], [taken(i), WARY], [taken(i) + 0.08, THROWN], [FT.yank - 0.1, THROWN], [FT.yank + 0.04, STRUNG], [FT.catch + 0.2 + wait, STRUNG], [FT.catch + 0.5 + wait, { ...STRUNG, nod: -0.7, lean: -0.35 }], [FT.land - 0.12, { ...STRUNG, nod: -0.7, lean: -0.35 }], [FT.land + 0.03, FLAT]]);
  });
  if (t > FT.burst && t < FT.shut) for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + 0.3;
    const at = FT.burst + 0.03 * (i % 7);
    const k = seg(at, at + 0.5);
    if (k <= 0) continue;
    const bx = PX(Math.cos(a) * RING, Math.sin(a) * RING);
    const bz = PZ(Math.cos(a) * RING, Math.sin(a) * RING);
    const v = many ? c.victims[i % many] : undefined;
    const ex = v ? vx(v) : c.ax;
    const ey = v ? midY(v) : g0 + 1;
    const ez = v ? vz(v) : c.az;
    const tight = easeOut(seg(FT.yank - 0.22, FT.yank)) * (1 - 0.35 * seg(FT.land, FT.land + 0.3));
    // (High over, and down; then drawn straight.)
    chain(8 + i, bx, ground(bx, bz) - 0.6, bz, ex, ey, ez, 0.46, easeOut(k), [cz * Math.sin(a) * 1.5 * (1 - tight), 8.2 * (1 - tight) - 0.5 * tight * seg(FT.land, FT.land + 0.2), -sx * Math.sin(a) * 1.5 * (1 - tight)], tight * 1.2, (k < 1 ? 1.2 : 0.12) + 0.3 * seg(FT.shut - 0.5, FT.shut));
    if (on(at)) dust(bx, bz, 2, 5);
  }
  if (on(FT.burst)) {
    sound('explosion', c.ax, c.az, 80, 0.8);
    sound('cast_whoosh', c.ax, c.az);
    shake(0.9);
    lines(0.4);
  }
  if (on(FT.yank)) {
    sound('clang_big', c.ax, c.az);
    sound('swing_heavy', p.x, p.z);
    frame(0.05, PALE);
    shake(0.8);
    punch(0.6);
    each((v) => {
      chip(v, 0.14);
      hitFx(vx(v), midY(v), vz(v), 1.8, GOLD);
    });
  }

  // ---- At the sky; and it has hold of something.
  if (on(FT.hurl)) {
    sound('cast_whoosh', p.x, p.z);
    sound('dive', p.x, p.z);
    shake(0.5);
    lines(0.6);
    shock(p.x, p.z, 7, 0.4, 0, PALE);
  }
  const open = 0.22 * easeOut(seg(FT.catch - 0.05, FT.catch + 0.2)) + 0.26 * easeOut(seg(P1, P1 + 0.2)) + 0.24 * easeOut(seg(P2, P2 + 0.2)) + 0.28 * easeOut(seg(P3, P3 + 0.3));
  const shutting = seg(FT.shut + 0.9, FT.end - 0.4);
  if (t > FT.hurl && t < FT.end - 0.1) prop(22, 'skyhole', top.x, top.y, top.z, 34, sm(seg(FT.hurl, FT.catch)) * (1 - seg(FT.end - 0.8, FT.end - 0.1)), GOLD).h = open * (1 - shutting);
  if (on(FT.catch)) {
    sound('clang_big', c.ax, c.az, 120);
    sound('thunder', c.ax, c.az, 120, 0.7);
    shake(0.7);
    flash(0.15);
    sparks(top.x, top.y - 1, top.z, 40, 12, { life: 0.9, size: 0.5, color: '#ffffff', fadeTo: GOLD, gravity: 4 }, true);
  }
  // The light that comes down through it.
  if (t > FT.catch) {
    const v = prop(23, 'veil', top.x, g0 - 1, top.z, 2 + 9 * open, 0.2 * open * (1 - shutting) * (1 - seg(FT.shut - 0.05, FT.shut + 0.05) * 0.5), GOLD);
    v.h = SKY + 1;
  }
  for (const [i, at] of FT.pull.entries()) if (on(at)) {
    sound(i === 2 ? 'finisher' : 'clang_big', p.x, p.z, 120);
    sound('rumble', c.ax, c.az, 120);
    shake(0.7 + 0.3 * i);
    punch(0.5 + 0.2 * i);
    if (i === 2) lines(0.8);
    dust(p.x, p.z, 1.6, 6);
    sparks(top.x, top.y - 2, top.z, 24, 9, { life: 1, size: 0.45, color: '#ffffff', fadeTo: GOLD, gravity: 7 }, true);
    each((v) => tap(v, 0.02));
  }

  // ---- The anchor.
  if (t > P1 - 0.1 && t < FT.shut + 0.22) {
    const sunk = Math.max(foot, g0 - 1.6);
    const lean = 0.11 * easeOut(seg(FT.land, FT.land + 0.2)) + 0.05 * Math.sin(t * 3) * (1 - seg(P3, FT.land));
    const a = propTo(24, 'anchor', PX(0), sunk, PZ(0), PX(lean * 9), sunk + 9, PZ(lean * 9), TALL, 1 - seg(FT.shut + 0.04, FT.shut + 0.22), GOLD);
    a.m = c.yaw + 0.35 + (t < P3 ? 0.2 * Math.sin(t * 2) : 0.9 * (1 - seg(P3, FT.land)));
    a.k = seg(FT.land + 0.35, FT.shut - 0.1);
    a.h = 0.9 * easeIn(seg(FT.shut - 0.12, FT.shut));
    if (t > P3 + 0.05 && t < FT.land && tick(30)) for (let i = 0; i < 3; i++) {
      const q = rnd(n * 3 + i, 4) * TAU;
      card({ tile: 'smoke', x: PX(0) + Math.sin(q) * 5, y: sunk + 2 + 6 * rnd(n, i), z: PZ(0) + Math.cos(q) * 5, size: 5, grow: 1.7, life: 0.5, color: '#8f95b8', alpha: 0.4, smoke: true, vy: -12 });
    }
  }
  if (on(P3 + 0.25)) sound('dive', c.ax, c.az, 120);
  if (on(FT.land)) {
    sound('explosion', c.ax, c.az, 120);
    sound('slam', c.ax, c.az, 120);
    sound('clang_big', c.ax, c.az, 120);
    impact(0.16);
    flash(0.3);
    shake(1.8);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 5.5);
    shock(c.ax, c.az, 32, 0.7, 0, PALE);
    for (let i = 0; i < 9; i++) dust(PX(Math.cos((i / 9) * TAU) * 4, Math.sin((i / 9) * TAU) * 4), PZ(Math.cos((i / 9) * TAU) * 4, Math.sin((i / 9) * TAU) * 4), 4.4, 3);
    each((v) => {
      chip(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2.4, GOLD);
    });
  }
  if (t > FT.land && t < FT.shut) {
    const f = prop(25, 'rift', c.ax, 0, c.az, 10, 1, GOLD);
    f.k = Math.max(0.1, sm(seg(FT.land, FT.shut - 0.1)));
    f.h = 0;
    f.m = 0.5;
    if (t > FT.land + 0.4 && tick(12)) {
      const k = seg(FT.land + 0.4, FT.shut);
      light(c.ax, g0 + 2 + 7 * k, c.az, 4 + 8 * k, 18, 0.1, GOLD);
      shake(0.1 + 0.3 * k);
    }
  }
  if (on(FT.land + 0.4)) sound('charge', c.ax, c.az);

  // ---- The hand shuts.
  if (on(FT.shut)) {
    sound('explosion', c.ax, c.az, 120);
    sound('boom', c.ax, c.az, 120);
    sound('finisher', c.ax, c.az, 120);
    impact(0.18);
    flash(0.5);
    shake(1.8);
    punch(1);
    lines(1);
    shock(c.ax, c.az, 40, 0.8, 0, PALE);
    shock(c.ax, c.az, 28, 0.9, 0.08, GOLD);
    card({ book: 'blast', x: c.ax, y: g0 + 3, z: c.az, size: 13, life: 0.7, color: GOLD, hot: 0.4 });
    each((v, i) => {
      finish(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD);
      fling(v, c.ax, c.az, 9 + 4 * rnd(i, 120), 11 + 4 * rnd(i, 121));
    });
    // Every chain of it to pieces.
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU + 0.3;
      for (let k = 1; k < 4; k++) sparks(PX(Math.cos(a) * RING * k * 0.28, Math.sin(a) * RING * k * 0.28), g0 + 1 + k * 0.4, PZ(Math.cos(a) * RING * k * 0.28, Math.sin(a) * RING * k * 0.28), 5, 8, { life: 1.1, size: 0.34, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 0.6 });
    }
  }
  if (t > FT.shut && t < FT.shut + 1.1) {
    // Back up the way it came: a shaft of it through the hole.
    const k = 1 - seg(FT.shut + 0.35, FT.shut + 1.1);
    for (let i = 0; i < 2; i++) {
      const v = prop(26 + i, 'veil', c.ax, g0 - 1.5, c.az, (i ? 2.2 : 4.6) * (0.6 + 0.4 * easeOut(seg(FT.shut, FT.shut + 0.15))) * (0.4 + 0.6 * k), (i ? 1 : 0.8) * k, i ? '#ffffff' : GOLD);
      v.h = SKY + 2;
    }
    light(c.ax, g0 + 4, c.az, 12 * k, 34, 0.08, GOLD);
  }
  if (t > FT.shut + 0.2 && t < FT.end - 0.3 && tick(16)) {
    const a = rnd(n, 7) * TAU;
    const r = 11 * Math.sqrt(rnd(n, 8));
    card({ tile: 'glint', x: c.ax + Math.sin(a) * r, y: g0 + 9 + 5 * rnd(n, 9), z: c.az + Math.cos(a) * r, size: 0.4 + 0.4 * rnd(n, 10), life: 1.6, vy: -5, hot: 0.8, color: n % 2 ? GOLD : '#ffffff', spin: 3 });
  }

  // ---- The shots.
  if (t < FT.cast - 0.1) {
    // In front and low, the wheel of it over them.
    const k = seg(0, FT.cast);
    const o = eye(mineD + lerp(5.6, 5, k), lerp(-2.4, -1.4, k), 1.1, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.85), p.z, 8, -0.05);
    key(2.4, '#ffe9c0', 8);
  } else if (t < FT.burst) {
    // Over the shoulder and along the ground after them.
    const k = seg(FT.cast - 0.1, FT.burst);
    const o = eye(lerp(AT - 4, AT - 2.6, k), lerp(-3.6, -2.8, k), lerp(3.6, 4, k), 2.4);
    camAt(o.x, o.y, o.z, PX(lerp(AT + 3, -1, k)), g0 + 1, PZ(lerp(AT + 3, -1, k)), 10, 0.03);
    key(2, '#ffe9c0', 16);
  } else if (t < FT.yank + 0.25) {
    // Off to the side: the ring of them, up, over and down; and the heave.
    const k = sm(seg(FT.burst, FT.yank + 0.25));
    const o = eye(lerp(-11, -13, k), lerp(-13, -9, k), lerp(5.4, 4.6, k), 2.4);
    camAt(o.x, o.y, o.z, PX(-2), g0 + lerp(4.6, 3, k), PZ(-2), 12, -0.02);
    key(3, '#ffe9c0', 28);
  } else if (t < P1 - 0.3) {
    // From behind and under them: up the chains, to the sky.
    const k = sm(seg(FT.yank + 0.25, FT.catch));
    const o = eye(AT - lerp(5, 7.5, k), lerp(2.4, 3.2, k), lerp(1.5, 1, k), 0.8);
    camAt(o.x, o.y, o.z, PX(lerp(AT, -4, k)), g0 + lerp(2.6, 14.5, k), PZ(lerp(AT, -4, k)), lerp(4, 20, k), 0.03);
    key(2.6, '#ffe9c0', 14);
  } else if (t < P3 + 0.24) {
    // In front of them now, close: their back to it, all of that sky behind.
    const k = seg(P1 - 0.3, P3 + 0.24);
    const o = eye(mineD - lerp(4.6, 5.2, k), lerp(-3.2, -2.4, k), 0.75, 0.55);
    camAt(o.x, o.y, o.z, PX(lerp(mineD, 0, 0.35)), g0 + lerp(4.2, 5.4, k), PZ(lerp(mineD, 0, 0.35)), 24, 0.04);
    key(3.4, '#ffe9c0', 8);
  } else if (t < FT.land - 0.16) {
    // Among those strung up, looking up at it come.
    const k = seg(P3 + 0.24, FT.land - 0.16);
    const o = eye(-6.5, 4.6, 1.2, 0.6);
    camAt(o.x, o.y, o.z, PX(-0.6), g0 + lerp(17, 13, k), PZ(-0.6), 22, -0.06);
    key(3, '#ffe9c0', 16);
  } else if (t < FT.land + 0.75) {
    // From far enough off to see it stand there.
    const k = easeOut(seg(FT.land - 0.16, FT.land + 0.75));
    const o = eye(lerp(-13, -15, k), lerp(17, 19, k), 5, 2.6);
    camAt(o.x, o.y, o.z, PX(-1.5), g0 + 7, PZ(-1.5), 10, -0.02);
    key(3, '#ffe9c0', 34);
  } else if (t < FT.shut + 0.02) {
    // Past the hand held out, to it.
    const k = sm(seg(FT.land + 0.75, FT.shut));
    const o = eye(mineD - lerp(3.6, 2.7, k), lerp(-2.6, -2, k), 1.7, 1);
    camAt(o.x, o.y, o.z, PX(-1), g0 + lerp(6, 5, k), PZ(-1), 14, 0.03);
    key(3, '#ffe9c0', 12);
  } else {
    // And out, all of it, the caster standing in the light of it.
    const k = easeOut(seg(FT.shut, FT.end));
    const o = eye(mineD - lerp(5, 7.4, k), lerp(-4.4, -5.4, k), lerp(2.2, 2.8, k), 1.2);
    camAt(o.x, o.y, o.z, PX(-3), g0 + lerp(6.5, 5, k), PZ(-3), 14, 0);
    key(2.6, '#ffe9c0', 14);
  }
}
defineMove('fetters', "Heaven's Fetters", fetters, FT.end, 18, 8.5);
setBlast('fetters', 15);

/** Earth thrown up where something goes in or comes out. */
export function dust(x: number, z: number, size: number, many: number) {
  const y = ground(x, z);
  for (let i = 0; i < many; i++) {
    const a = (i / many) * TAU + rnd(i, size);
    card({ tile: 'smoke', x: x + Math.sin(a) * size * 0.3, y: y + size * 0.15, z: z + Math.cos(a) * size * 0.3, size: size * 0.6, grow: 2.2, life: 0.8, color: '#8a6a48', alpha: 0.5, smoke: true, vx: Math.sin(a) * size * 0.9, vz: Math.cos(a) * size * 0.9, vy: size * 0.3, rot: a, spin: 0.3 });
    card({ tile: 'debris', x, y: y + 0.4, z, size: size * (0.14 + 0.12 * rnd(i, 3)), life: 0.7, vx: Math.sin(a) * size * 1.2, vz: Math.cos(a) * size * 1.2, vy: size * (1 + rnd(i, 4)), spin: 5, rot: a, color: '#6a4c34', body: 1, hot: 0 });
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Sealing Tags: Ninefold Seal.

const INK = '#c04dff';
const LIT = '#f3dcff';
const DARK = '#0d0618';

const FANNED: Partial<Stance> = { drop: 0.25, lean: 0.05, twist: -0.35, r: [0.15, 0.1, 0.62], l: [0.55, -0.55, -0.2], rf: [-0.45, 0, 0.3], lf: [0.45, 0, -0.35], nod: 0.1 };
const WOUND: Partial<Stance> = { drop: 0.45, lean: 0.1, twist: 0.85, r: [0.55, 0.15, 0.25], l: [0.3, -0.3, 0.6], rf: [-0.5, 0, 0.4], lf: [0.5, 0, -0.45], nod: 0 };
const CAST: Partial<Stance> = { drop: 0.5, lean: 0.35, twist: -0.75, r: [-0.75, 0.1, 0.6], l: [0.55, -0.3, -0.45], rf: [-0.55, 0, 0.55], lf: [0.5, 0, -0.55], nod: -0.2 };
/** Signs, quick: hands together this way and that before the chest. */
const SIGN1: Partial<Stance> = { drop: 0.25, lean: 0.08, r: [0.26, -0.08, 0.52], l: [-0.26, -0.2, 0.52], rp: 0.7, lp: 0.7, rf: [-0.4, 0, 0.15], lf: [0.4, 0, -0.2], nod: 0.15 };
const SIGN2: Partial<Stance> = { ...SIGN1, r: [0.3, 0.12, 0.45], l: [-0.22, -0.12, 0.6], rp: 1, lp: 0, twist: 0.12 };
const SIGN3: Partial<Stance> = { ...SIGN1, r: [0.22, -0.18, 0.62], l: [-0.3, 0.08, 0.42], rp: 0, lp: 1, twist: -0.12 };
const PRESSED: Partial<Stance> = { drop: 0.95, lean: 0.95, r: [-0.05, -0.75, 0.6], l: [0.55, -0.5, 0.2], rp: 1, rf: [-0.5, 0, -0.55], lf: [0.45, 0, 0.45], nod: -0.6 };
/** Walked away from it, two fingers up for the slip; looked at; and lit. */
const CAUGHT: Partial<Stance> = { drop: 0.06, lean: -0.03, twist: -0.15, r: [-0.5, 0.55, 0.35], l: [0.38, -0.85, 0.05], rf: [-0.28, 0, 0.12], lf: [0.28, 0, -0.12], nod: 0 };
const READ: Partial<Stance> = { drop: 0.06, lean: 0, twist: -0.1, r: [0.06, 0.12, 0.6], l: [0.38, -0.85, 0.05], rf: [-0.28, 0, 0.12], lf: [0.28, 0, -0.12], nod: 0.12 };
const BURNT: Partial<Stance> = { drop: 0.08, lean: -0.04, twist: -0.1, r: [-0.35, -0.55, 0.4], l: [0.38, -0.85, 0.05], rf: [-0.3, 0, 0.14], lf: [0.3, 0, -0.14], nod: 0.18 };
const WRAPPED: Partial<Stance> = { drop: 0.12, lean: 0.05, r: [-0.08, -0.85, 0.12], l: [0.08, -0.85, 0.12], rf: [-0.12, 0, 0], lf: [0.12, 0, 0], nod: 0.1 };
const CRUSHED: Partial<Stance> = { drop: 0.9, lean: 0.95, r: [-0.05, -0.6, 0.35], l: [0.05, -0.6, 0.35], rf: [-0.25, 0, 0.3], lf: [0.25, 0, -0.3], nod: 0.5 };

const NS = {
  throw: 0.55,
  wrap: 1.15,
  posts: 1.75, // nine of them, 0.11 apart
  sign: 2.95,
  palm: 3.75,
  stack: 4.2, // nine seals over them
  press: 4.95, // and down, 0.13 apart
  fold: 6.25,
  slip: 6.95, // all of it, one slip of paper
  caught: 7.45,
  burn: 8.05,
  end: 10.1,
};

/**
 * Ninefold Seal. Nine tags fanned in one hand, and thrown: they're a hundred before they get there, and everyone they
 * reach is wrapped to the chin. Nine more as tall as towers come down round them, one, two, three. Three signs, a palm
 * to the ground, and the great seal writes itself under them; nine of it hang over them, one above another; and come
 * down. Then the whole place folds shut, posts and all, into one slip of paper, which flutters off across the field to
 * the caster, who's already walking away, and puts up two fingers for it. They read it. It burns.
 */
function ninefold() {
  const { c, t, sx, cz, PX, PZ, g0, eye, own, from, n, tick } = stage();
  c.color = INK;
  c.core = LIT;
  if (t > NS.throw) bareHands();
  const N = 9;
  const R = 8;
  dark(t < NS.burn ? 0.58 * sm(seg(0, 0.5)) + 0.16 * seg(NS.palm, NS.stack) : 0.74 * (1 - sm(seg(NS.burn + 0.9, NS.end - 0.4))), DARK);
  if (t < NS.end - 0.06) apart();
  showAll();
  slow(t < NS.burn ? 0.03 : lerp(0.35, 0.8, seg(NS.burn + 0.3, NS.burn + 0.9)));
  if (on(0)) act('Idle', NS.end, true);

  // ---- The caster.
  const mine: Beat[] = [[0, FANNED], [0.22, FANNED], [NS.throw - 0.08, WOUND], [NS.throw + 0.05, CAST], [NS.posts, CAST], [NS.posts + 0.15, { ...CAST, drop: 0.3 }], [NS.sign - 0.05, SIGN1], [NS.sign + 0.2, SIGN1], [NS.sign + 0.26, SIGN2], [NS.sign + 0.45, SIGN2], [NS.sign + 0.51, SIGN3], [NS.palm - 0.12, { ...SIGN3, drop: 0.4 }], [NS.palm - 0.06, { ...PRESSED, drop: 0.4, lean: -0.1, r: [-0.1, 0.85, 0.3] }], [NS.palm, PRESSED], [NS.fold + 0.05, PRESSED], [NS.fold + 0.45, { ...CAUGHT, r: [-0.38, -0.85, 0.05] }], [NS.caught - 0.35, { ...CAUGHT, r: [-0.38, -0.85, 0.05] }], [NS.caught - 0.04, CAUGHT], [NS.caught + 0.08, CAUGHT], [NS.caught + 0.3, READ], [NS.burn, READ], [NS.burn + 0.35, BURNT], [NS.end, BURNT]];
  pose(flow(t, mine));
  const AT = Math.min(from, -R - 2.6);
  const walk = sm(seg(NS.fold + 0.2, NS.caught));
  const mineD = lerp(from, AT, sm(seg(NS.throw + 0.1, NS.posts))) - 2.6 * walk;
  const away = Math.PI * sm(seg(NS.fold + 0.1, NS.fold + 0.45));
  stand(PX(mineD), PZ(mineD), c.yaw + away + 0.25 * seg(NS.caught, NS.caught + 0.3));
  const p = st.p;
  const hand = grip();
  if (t < NS.throw) key(3, '#f4e4ff', 7);

  // ---- Nine out of the hand; and a hundred.
  if (on(NS.throw)) {
    sound('swing', p.x, p.z);
    sound('page', p.x, p.z);
    lines(0.4);
    punch(0.3);
  }
  if (t > NS.throw && t < NS.wrap + 0.1) {
    const k = seg(NS.throw, NS.wrap);
    const w = prop(20, 'papers', PX(lerp(mineD + 1, 0, sm(k))), g0 + lerp(0.3, -0.2, k), PZ(lerp(mineD + 1, 0, sm(k))), lerp(0.5, 5.5, sm(k)), 0.1 + 0.9 * easeIn(Math.min(1, k * 1.4)), INK);
    w.h = lerp(1.6, 5, k);
    w.m = t * 2.4;
    w.k = 0;
    w.ty = 0.75;
    w.nx = 0.5;
    if (tick(14)) sound('page', w.x, w.z, 60, 0.8);
  }

  // ---- Those caught: wrapped; made to kneel; and gone, into the middle of it.
  const got = (i: number) => NS.wrap - 0.12 + 0.045 * (i % 9);
  const shut = seg(NS.fold, NS.slip);
  const out = t >= NS.burn;
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (on(0)) actOn(v, 'Idle', NS.end, true);
    if (on(got(i))) {
      chip(v, 0.12);
      hitFx(vx(v), midY(v), vz(v), 1.5, INK);
      sound('page', vx(v), vz(v), 60, 1);
    }
    const size = v.u.def.scale;
    if (i < 13 && t > got(i) && t < NS.slip) {
      const k = sm(seg(got(i), got(i) + 0.3));
      const s = v.big ? 1 : 1 - easeIn(shut);
      const q = prop(i, 'papers', vx(v), (v.held ? v.y : v.u.y) + 0.12 * size * s, vz(v), lerp(1.8, 0.62, k) * size * s, 0.3 * (v.big ? 1 - seg(NS.fold, NS.slip) : 1), INK);
      q.h = lerp(2.6, 1.45 - 0.5 * seg(NS.press, NS.press + 1.1), k) * size * s;
      q.m = t * (1 - 0.95 * k) * 3;
      q.k = k;
      q.ty = 0.95 * size * s;
      q.nx = 0.25 + 0.7 * seg(NS.palm, NS.stack) * (0.7 + 0.3 * Math.sin(t * 9 + i));
    }
    if (v.big || out) return;
    const q = place(i, c.victims.length > 1 ? 1.7 : 0.1, 0.95);
    const k = sm(seg(NS.wrap + 0.2, NS.sign));
    const a = q.a + 7 * easeIn(shut);
    const r = q.r * (1 - easeIn(shut));
    const x = lerp(v.hx, PX(Math.cos(a) * r, Math.sin(a) * r), k);
    const z = lerp(v.hz, PZ(Math.cos(a) * r, Math.sin(a) * r), k);
    hold(v, x, 0, z, false, 9 * easeIn(shut), Math.max(0.001, 1 - easeIn(shut)));
    v.y = ground(x, z) + 1.9 * easeIn(shut) + 0.9 * Math.sin(Math.PI * seg(NS.palm, NS.palm + 0.35));
    v.u.yaw = Math.atan2(PX(AT) - x, PZ(AT) - z);
    v.stance = flow(t, [[0, WARY], [got(i), WARY], [got(i) + 0.18, WRAPPED], [NS.stack, WRAPPED], [NS.stack + 0.3, { ...WRAPPED, nod: -0.7, lean: -0.15 }], [NS.press, { ...WRAPPED, nod: -0.7, lean: -0.15 }], [NS.press + 1.1, CRUSHED]]);
  });

  // ---- Nine as tall as towers.
  const post = (i: number) => {
    // (Not one of them in the line from the caster.)
    const a = ((i + 0.5) / N) * TAU;
    return { d: Math.cos(a) * -R, e: Math.sin(a) * R, s: Math.cos(a), o: Math.sin(a) };
  };
  if (t > NS.posts - 0.16 && t < NS.slip) for (let i = 0; i < N; i++) {
    const o = [0, 5, 2, 7, 4, 1, 6, 3, 8][i]; // (across and across)
    const at = NS.posts + 0.11 * i;
    const q = post(o);
    const drop = seg(at - 0.16, at);
    if (drop <= 0) continue;
    const f = easeIn(shut);
    const x = PX(q.d * (1 - f), q.e * (1 - f));
    const z = PZ(q.d * (1 - f), q.e * (1 - f));
    const y = ground(PX(q.d, q.e), PZ(q.d, q.e)) - 0.3;
    // (They fall in toward the middle as it folds, over whoever's there.)
    const inn = 0.12 + 1.35 * sm(seg(NS.fold - 0.1, NS.fold + 0.45));
    const wx = -(sx * q.d + cz * q.e) / R;
    const wz = -(cz * q.d - sx * q.e) / R;
    const s = propTo(14 + (i < 6 ? i : i + 1), 'ofuda', x, y + 17 * (1 - easeIn(drop)) + 1.9 * f, z, x + wx * Math.sin(inn), y + 17 * (1 - easeIn(drop)) + 1.9 * f + Math.cos(inn), z + wz * Math.sin(inn), 8.4 * (1 - 0.95 * f), 1, INK);
    s.nx = wx * Math.cos(inn);
    s.ny = -Math.sin(inn);
    s.nz = wz * Math.cos(inn);
    s.h = 0.35 + 0.65 * sm(seg(at, at + 0.4));
    s.k = 0.2 * seg(at, at + 0.3) + 0.75 * seg(NS.palm, NS.palm + 0.4) * (0.85 + 0.15 * Math.sin(t * 7 + i));
    s.m = o * 3;
    if (on(at)) {
      sound('slam', x, z, 80, 0.9);
      if (i % 3 === 0) sound('drum', x, z, 80, 1);
      shake(0.45);
      punch(0.15);
      dust(x, z, 2.6, 5);
      shock(x, z, 6, 0.35, 0, LIT);
    }
  }

  // ---- The signs, and the palm.
  for (let i = 0; i < 3; i++) if (on(NS.sign + 0.02 + 0.25 * i)) {
    sound('tap', p.x, p.z);
    sound('shimmer', p.x, p.z, 60, 0.5);
    punch(0.2);
    const w = own(0, 0, 1);
    card({ tile: 'ring', x: p.x + w.x * 0.7, y: up(0.6), z: p.z + w.z * 0.7, size: 0.8, grow: 3, life: 0.3, face: 'yaw', yaw: c.yaw, color: INK, hot: 0.6 });
  }
  if (t > NS.sign && t < NS.palm) {
    // (Behind them as they make them, the seal, getting written.)
    const m = prop(26, 'mandala', PX(mineD - 1.6), up(0.85), PZ(mineD - 1.6), 2.6, 1 - seg(NS.palm - 0.1, NS.palm), INK);
    m.h = 0;
    m.k = 0.34 * (Math.floor(seg(NS.sign, NS.palm) * 3) + sm(clamp01(((seg(NS.sign, NS.palm) * 3) % 1) * 2)));
    m.m = t * 1.4;
    m.nx = sx;
    m.ny = 0;
    m.nz = cz;
  }
  if (on(NS.palm)) {
    sound('slam', p.x, p.z);
    sound('cast_dark', c.ax, c.az);
    frame(0.05, LIT);
    shake(1);
    punch(0.7);
    lines(0.6);
    shock(p.x, p.z, 26, 0.6, 0, LIT);
    each((v) => {
      chip(v, 0.1);
      hitFx(vx(v), midY(v), vz(v), 1.6, INK);
    });
  }
  if (t > NS.palm && t < NS.slip) {
    const m = prop(27, 'mandala', c.ax, g0, c.az, R * 1.12 * (1 - easeIn(shut)), 1, INK);
    m.h = 1;
    m.k = sm(seg(NS.palm, NS.stack));
    m.m = 0.5 * t + 5 * easeIn(shut);
    if (tick(12)) light(c.ax, g0 + 2.5, c.az, 5, 16, 0.1, INK);
  }

  // ---- Nine of it, one above another; and down.
  const HANG = 5.2;
  for (let i = 0; i < N; i++) {
    const born = NS.stack + 0.06 * i;
    const hit = NS.press + 0.13 * i;
    if (t < born || t > hit + 0.18) continue;
    const y = lerp(HANG + i * 1.15, 0.9, easeIn(seg(hit - 0.17, hit)));
    const m = prop(28 + i, 'mandala', c.ax, g0 + y, c.az, (3.6 + i * 0.4) * easeOut(seg(born, born + 0.15)), 1 - seg(hit, hit + 0.18), i % 2 ? '#ff6ad5' : INK);
    m.h = 0;
    m.k = 1;
    m.m = t * (i % 2 ? -2 : 2) + i;
    m.nx = 0;
    m.ny = 1;
    m.nz = 0;
  }
  beats(NS.press, NS.press + 0.13 * N, N, (i) => {
    sound(i === N - 1 ? 'slam' : 'hit_heavy', c.ax, c.az);
    sound('drum', c.ax, c.az, 80, 0.7 + 0.05 * i);
    shake(0.5 + 0.06 * i);
    punch(0.2);
    shock(c.ax, c.az, 10 + i * 1.2, 0.35, 0, i % 2 ? '#ff6ad5' : LIT);
    each((v) => {
      chip(v, 0.045);
      if ((i + c.victims.indexOf(v)) % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.4, INK);
    });
  });
  if (on(NS.stack)) sound('charge', c.ax, c.az);

  // ---- Folded shut.
  if (on(NS.fold)) {
    sound('gather', c.ax, c.az);
    sound('cast_whoosh', c.ax, c.az);
    shake(0.6);
  }
  if (t > NS.fold && t < NS.slip && tick(24)) for (let i = 0; i < 3; i++) {
    const a = rnd(n * 3 + i, 80) * TAU;
    const s = 0.3;
    card({ tile: 'light', x: c.ax + Math.sin(a) * 8, y: g0 + 0.5 + 5 * rnd(n, i), z: c.az + Math.cos(a) * 8, size: 0.6, life: s, hot: 0.7, color: INK, vx: (-Math.sin(a) * 8) / s, vy: 0, vz: (-Math.cos(a) * 8) / s, even: true });
  }
  if (on(NS.slip)) {
    sound('tap', c.ax, c.az);
    sound('shimmer', c.ax, c.az);
    flash(0.2);
    card({ tile: 'flare', x: c.ax, y: g0 + 2, z: c.az, size: 7, life: 0.25, hot: 0.9, color: LIT });
    card({ tile: 'puffRing', x: c.ax, y: g0 + 0.3, z: c.az, size: 4, grow: 3, life: 0.5, face: 'ground', color: LIT, hot: 0.3 });
  }
  if (t >= NS.slip && t < NS.burn + 0.5) {
    // The slip: across the field, turning over; between two fingers; and gone, from its edges in.
    const k = sm(seg(NS.slip, NS.caught));
    const fly = t < NS.caught;
    const f = own(0, 0.05, 1);
    const r = fly ? 0.62 : 0.5;
    const x = fly ? lerp(c.ax, hand.x, k) + cz * 1.6 * Math.sin(k * TAU) * (1 - k) : hand.x;
    const y = fly ? lerp(g0 + 1.7, hand.y, k) + 1.9 * Math.sin(Math.PI * k) : hand.y;
    const z = fly ? lerp(c.az, hand.z, k) - sx * 1.6 * Math.sin(k * TAU) * (1 - k) : hand.z;
    const tip = fly ? (1 - k) * 9 * k : 0;
    const s = propTo(21, 'ofuda', x, y - 0.03, z, x + Math.sin(tip) * cz, y + Math.cos(tip), z - Math.sin(tip) * sx, r * (fly ? lerp(1.9, 1, k) : 1), 1 - 0.98 * seg(NS.burn - 0.02, NS.burn + 0.4), INK);
    s.nx = fly ? Math.cos(tip * 1.3) * sx : f.x;
    s.ny = fly ? 0.3 * Math.sin(tip) : 0;
    s.nz = fly ? Math.cos(tip * 1.3) * cz : f.z;
    s.h = 1;
    s.k = 0.35 + 0.65 * seg(NS.caught, NS.burn);
    s.m = 4;
    if (!fly && tick(20)) light(x, y + 0.3, z, 2 + 4 * seg(NS.caught, NS.burn), 5, 0.08, INK);
  }
  if (on(NS.caught)) {
    sound('page', p.x, p.z);
    sound('tap', p.x, p.z);
  }

  // ---- It burns.
  if (on(NS.burn - 0.06)) sound('cast_fire', p.x, p.z);
  if (t > NS.burn - 0.05 && t < NS.burn + 0.4 && tick(24)) sparks(hand.x, hand.y + 0.25, hand.z, 3, 1.2, { life: 0.5, size: 0.1, color: '#ffffff', fadeTo: INK, gravity: -2 });
  if (on(NS.burn)) {
    sound('explosion', c.ax, c.az, 120);
    sound('boom', c.ax, c.az, 120);
    sound('finisher', c.ax, c.az, 120);
    impact(0.15);
    flash(0.35);
    shake(1.8);
    punch(0.8);
    lines(0.7);
    crater(c.ax, c.az, 6);
    shock(c.ax, c.az, 38, 0.8, 0, LIT);
    shock(c.ax, c.az, 28, 0.9, 0.08, INK);
    card({ book: 'blast', x: c.ax, y: g0 + 3.5, z: c.az, size: 15, life: 0.8, color: INK, hot: 0.4 });
    each((v, i) => {
      if (!v.big) {
        const q = place(i, 1.2, 0.5);
        hold(v, PX(Math.cos(q.a) * q.r, Math.sin(q.a) * q.r), 0, PZ(Math.cos(q.a) * q.r, Math.sin(q.a) * q.r));
        v.y = ground(v.x, v.z) + 1.4;
      }
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, INK);
      fling(v, c.ax, c.az, 8 + 4 * rnd(i, 120), 12 + 5 * rnd(i, 121));
    });
  }
  // Nine fires stood up where the nine posts were, and one in the middle of them.
  if (t > NS.burn && t < NS.burn + 1.5) {
    for (let i = 0; i <= N; i++) {
      const at = NS.burn + (i === N ? 0 : 0.05 + 0.035 * i);
      const k = easeOut(seg(at, at + 0.14)) * (1 - seg(NS.burn + 0.75, NS.burn + 1.5));
      if (k <= 0) continue;
      const q = i === N ? { d: 0, e: 0 } : post(i);
      const x = PX(q.d * 0.8, q.e * 0.8);
      const z = PZ(q.d * 0.8, q.e * 0.8);
      const v = prop(i, 'veil', x, ground(x, z) - 1.2, z, (i === N ? 3.4 : 1.15) * (0.5 + 0.5 * k), k, i === N ? LIT : INK);
      v.h = (i === N ? 26 : 11) * k;
      if (tick(14)) card({ book: 'fire', loop: 26, phase: rnd(n + i, 2) * 32, x, y: ground(x, z) - 0.2, z, size: (i === N ? 7 : 3.4) * k, tall: 1.6, life: 0.35, face: 'stand', color: INK, hot: 0.4, alpha: 0.9 });
      if (on(at)) sound('hit_spell', x, z, 80, 0.7);
    }
    light(c.ax, g0 + 4, c.az, 12, 34, 0.08, INK);
  }
  if (t > NS.burn) {
    // And paper, coming down over everything, its ink still lit.
    const k = seg(NS.burn, NS.end);
    const w = prop(20, 'papers', PX(-5), g0 + 9.5 * easeOut(Math.min(1, k * 4)) - 7.5 * k, PZ(-5), 4 + 9 * easeOut(Math.min(1, k * 2.5)), 1 - seg(NS.end - 0.5, NS.end - 0.05), INK);
    w.h = 6;
    w.m = 0.4 * t;
    w.k = 0;
    w.ty = 0.7;
    w.nx = 0.8 * (1 - k);
  }

  // ---- The shots.
  if (t < NS.throw - 0.02) {
    // Close, over the fan of them.
    const k = seg(0, NS.throw);
    const o = eye(mineD + lerp(3.2, 2.8, k), lerp(-1.3, -0.9, k), 1.5, 0.9);
    camAt(o.x, o.y, o.z, p.x, up(0.66), p.z, -2, -0.05);
  } else if (t < NS.posts - 0.12) {
    // After them, into those they're for.
    const k = sm(seg(NS.throw, NS.posts - 0.12));
    const o = eye(lerp(from - 3.4, -7.6, k), lerp(-2.4, -4.4, k), lerp(2.7, 3, k), 1.6);
    camAt(o.x, o.y, o.z, PX(lerp(-2, 0, k)), g0 + 1.1, PZ(lerp(-2, 0, k)), 6, 0.03);
    key(2.6, '#f4e4ff', 16);
  } else if (t < NS.sign - 0.08) {
    // High, for all nine.
    const k = seg(NS.posts, NS.sign);
    const o = eye(lerp(-17, -15, k), lerp(-10, -7.5, k), lerp(12, 10.5, k), 5);
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + 2.6, PZ(-0.5), 10, -0.03);
    key(3, '#f4e4ff', 30);
  } else if (t < NS.palm - 0.08) {
    // Close on the signs.
    const k = seg(NS.sign, NS.palm);
    const o = eye(mineD + lerp(3, 2.5, k), lerp(0.9, 0.5, k), 1.35, 0.85);
    camAt(o.x, o.y, o.z, p.x, up(0.66), p.z, 0, 0.04);
    key(3, '#f4e4ff', 7);
  } else if (t < NS.stack + 0.1) {
    // Over the caster, to the seal getting written.
    const k = sm(seg(NS.palm, NS.stack));
    const o = eye(mineD - lerp(3.4, 5, k), lerp(-2, -3, k), lerp(4.6, 9.5, k), 3);
    camAt(o.x, o.y, o.z, PX(-2.2), g0 + 0.6, PZ(-2.2), 12, 0.02);
    key(2.6, '#f4e4ff', 20);
  } else if (t < NS.fold + 0.12) {
    // From low outside the posts, the stack of them over everyone.
    const k = seg(NS.stack + 0.1, NS.fold);
    const o = eye(lerp(-11, -9.6, k), lerp(9.6, 7.6, k), lerp(2.3, 2.9, k), 1.4);
    camAt(o.x, o.y, o.z, PX(-0.4), g0 + lerp(5.4, 1.9, sm(seg(NS.press - 0.1, NS.fold))), PZ(-0.4), 14, -0.04);
    key(3, '#f4e4ff', 18);
  } else if (t < NS.slip + 0.12) {
    // Back, as it folds.
    const k = sm(seg(NS.fold + 0.12, NS.slip));
    const o = eye(lerp(-14, -12, k), lerp(9, 6.5, k), lerp(6.5, 4.4, k), 2.6);
    camAt(o.x, o.y, o.z, PX(0), g0 + 2.2, PZ(0), 6, -0.02);
    key(3, '#f4e4ff', 24);
  } else {
    // In front of the caster, walking off; the field behind them.
    const k = sm(seg(NS.slip + 0.12, NS.caught + 0.2));
    const b = easeOut(seg(NS.burn, NS.end));
    const o = eye(AT - 2.6 - lerp(4, 2.35, k) - 2 * b, lerp(-1.5, -0.8, k) - 0.7 * b, lerp(1.5, 1.35, k) + 0.15 * b, 0.95);
    camAt(o.x, o.y, o.z, lerp(p.x, PX(AT + 2), 0.12), up(lerp(0.72, 0.74, k)) + 0.35 * b, lerp(p.z, PZ(AT + 2), 0.12), lerp(6, 2, k) + 8 * b, 0.02);
    key(3.4, '#f4e4ff', 7);
  }
}
defineMove('ninefold', 'Ninefold Seal', ninefold, NS.end, 18, 8);
setBlast('ninefold', 15);
