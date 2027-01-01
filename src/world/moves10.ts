/* The grimoires' moves, one to each book: Full Stop (worn), Once Upon a Blaze (hearthfire), The Word Unbound (runebound),
   Read by Moonlight (moonlit) and The Unwritten (abyssal). Every stance is given limb by limb (see stance.ts). See
   moves.ts for how a move reads. */
import { act, actOn, apart, bareHands, beats, bolt, camAt, card, chip, clamp01, crater, crush, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, gripL, grip, ground, hold, impact, key, lerp, light, lines, march, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, tap, up, vx, vz, slot } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { FLAT, stage, THROWN, WARY } from './moves8';
import { dust } from './moves9';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const place = (i: number, r0 = 2.2, step = 1) => ({ a: i * 2.4, r: r0 + step * Math.sqrt(i) });

/** The book held open on the left palm, read from; held shut against them; and what the other hand does. */
export const READING: Partial<Stance> = { drop: 0.08, lean: 0.05, l: [0.1, -0.3, 0.62], lp: 0.8, r: [-0.35, -0.75, 0.25], rf: [-0.34, 0, 0.15], lf: [0.34, 0, -0.15], nod: 0.28 };
const POINTED: Partial<Stance> = { ...READING, drop: 0.2, twist: 0.3, r: [-0.1, 0.2, 0.95], nod: 0, rf: [-0.4, 0, 0.35], lf: [0.4, 0, -0.35] };
export const RAISED: Partial<Stance> = { ...READING, lean: -0.15, twist: -0.1, r: [-0.35, 0.92, 0.1], nod: -0.25 };
export const SHUTS: Partial<Stance> = { ...READING, r: [0.12, -0.18, 0.62], rp: 0.8, nod: 0.15 };
/** The book thrown out ahead, open, to land where it will. */
const DREW: Partial<Stance> = { drop: 0.4, lean: 0.1, twist: 0.8, r: [0.1, -0.2, 0.6], l: [0.75, -0.1, -0.2], rf: [-0.5, 0, 0.35], lf: [0.5, 0, -0.4] };
const TOSSED: Partial<Stance> = { drop: 0.45, lean: 0.35, twist: -0.6, r: [-0.75, -0.1, -0.2], l: [0.1, -0.05, 0.95], rf: [-0.5, 0, 0.5], lf: [0.5, 0, -0.5], nod: -0.15 };
export const PANIC: Partial<Stance> = { drop: 0.3, lean: 0.1, twist: 0.3, r: [-0.45, 0.6, 0.3], l: [0.5, 0.35, 0.4], rf: [-0.4, 0, 0.35], lf: [0.4, 0, -0.35], nod: -0.2 };

/** The book in the caster's hand: `m` whose (and how far a leaf of it has turned), open by `h`. */
export function inHand(slot: number, own: (x: number, y: number, z: number) => { x: number; y: number; z: number }, m: number, h: number, glow: number, color: string, a = 1, flat = 0) {
  const at = gripL();
  // (`flat`: shut and laid down across the palm, a cover up, instead of propped up to be read. Its covers shut toward
  // where its open pages would face: so that's to the side.)
  const top_ = flat ? own(0, 0.12, 0.99) : own(0, 0.55, 0.83);
  const n = flat ? own(-1, 0, 0) : own(0, 0.83, -0.55);
  const in_ = flat ? -0.24 : 0.06;
  const x = at.x + n.x * in_;
  const y = at.y + 0.08;
  const z = at.z + n.z * in_;
  const b = propTo(slot, 'grimoire', x, y, z, x + top_.x, y + top_.y, z + top_.z, 0.72, a, color);
  b.nx = n.x;
  b.ny = n.y;
  b.nz = n.z;
  b.h = h;
  b.k = glow;
  b.m = m;
  return b;
}
/** Leaves turning on their own, one after another, `hz` a second. */
export const turning = (t: number, hz: number) => 0.02 + 0.95 * ((t * hz) % 1);
/** How high the open pages of a book `r` tall stand over its spine, `e` out from it (as props10.ts builds it). */
export const pageAt = (e: number, r: number) => {
  const x = Math.min(0.7, Math.abs(e) / r);
  return r * (0.075 * Math.pow(Math.sin(Math.min(1, (x / 0.7) * 1.25 + 0.06) * Math.PI * 0.72), 0.8) + 0.012);
};
/** The height a great book lies at, clear of the land under it (found once: the land may be broken later). */
export function level(slot: number, PX: (d: number, e?: number) => number, PZ: (d: number, e?: number) => number) {
  const c = st.c;
  if (c.mem[slot] === undefined) {
    // (On a slope: a little into the high side, a little off the low.)
    let most = ground(c.ax, c.az);
    let sum = most;
    for (let i = 0; i < 8; i++) {
      const y = ground(PX(Math.cos((i / 8) * TAU) * 6, Math.sin((i / 8) * TAU) * 6), PZ(Math.cos((i / 8) * TAU) * 6, Math.sin((i / 8) * TAU) * 6));
      most = Math.max(most, y);
      sum += y;
    }
    c.mem[slot] = 0.25 * most + (0.75 * sum) / 9 - 0.2;
  }
  return c.mem[slot];
}
/** The great book: flown out from the caster's hand to where it's wanted, growing; on its back there, open by `open`. */
export function greatBook(s: ReturnType<typeof stage>, y: number, out: number, open: number, m: number, glow: number, color: string, R: number, a = 1) {
  const { PX, PZ, sx, cz, from } = s;
  const k = sm(out);
  const d = lerp(from + 1, 0, k);
  const r = lerp(0.72, R, k * k);
  // (Turning over once on the way, and flat when it gets there.)
  const over = TAU * k;
  const h = lerp(up(0.6), y + 0.035 * R, k) + 6 * Math.sin(Math.PI * k);
  const b = propTo(27, 'grimoire', PX(d), h, PZ(d), PX(d) + sx * Math.cos(over), h + Math.sin(over), PZ(d) + cz * Math.cos(over), r, a, color);
  b.nx = -sx * Math.sin(over);
  b.ny = Math.cos(over);
  b.nz = -cz * Math.sin(over);
  b.h = open;
  b.k = glow;
  b.m = m;
  return b;
}
export const quiet = (v: CutVictim) => (v.u.flash = Math.min(v.u.flash, 0.04));

// ---------------------------------------------------------------------------------------------------------------------
// The Worn Grimoire: Full Stop.

const RED = '#d8202c';
const INKY = '#120d14';

const CRUSH: Partial<Stance> = { drop: 0.35, lean: 0.05, r: [-0.55, 0.1, 0.65], l: [0.55, 0.1, 0.65], rp: 0.5, lp: 0.5, rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: 0 };
const CRUSHED: Partial<Stance> = { drop: 0.55, lean: 0.25, r: [0.28, -0.05, 0.55], l: [-0.28, 0.05, 0.55], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: 0.2 };
const STABBED: Partial<Stance> = { drop: 0.7, lean: 0.6, twist: 0.2, r: [-0.05, -0.55, 0.75], l: [0.6, -0.1, -0.3], rf: [-0.55, 0, 0.45], lf: [0.5, 0, -0.6], nod: -0.4 };

const FS = {
  slide: 0.75, // the page
  under: 1.25,
  ring: 1.85, // a ring round them, in red
  ringed: 2.7,
  strike: 2.95, // and struck out, one after another
  crumple: 4.65,
  ball: 5.25,
  stop: 6.1,
  end: 8.3,
};

/**
 * Full Stop. A page is torn out of the book and slides away over the grass, growing, till it goes under everyone's feet;
 * the writing comes up on it. A red pen as tall as a tower follows the caster's finger: a ring drawn round them, as you'd
 * mark a mistake; and each of them struck out. The caster crumples the air between their hands, and the page crumples up
 * with everyone in it. And the pen comes down on that, point first: full stop.
 */
function fullstop() {
  const { c, t, PX, PZ, g0, eye, own, from, tick } = stage();
  c.color = RED;
  c.core = '#fff4e0';
  bareHands();
  const R = 11;
  const AT = Math.min(from, -10.5);
  const many = c.victims.length;
  dark(t < FS.stop ? 0.64 * sm(seg(0, 0.5)) : 0.74 * (1 - sm(seg(FS.stop + 0.7, FS.end - 0.4))), INKY);
  if (t < FS.end - 0.06) apart();
  showAll();
  slow(t < FS.stop ? 0.03 : lerp(0.35, 0.8, seg(FS.stop + 0.3, FS.stop + 0.9)));
  if (on(0)) act('Idle', FS.end, true);

  // ---- The pen: where its point is.
  const each1 = Math.min(0.24, 1.5 / Math.max(4, many)); // (from one of them to the next)
  const cross = (i: number) => {
    const v = c.victims[i];
    const s = v ? v.u.def.scale : 1;
    const a = i % 2 ? -1 : 1;
    const x = v ? vx(v) : c.ax;
    const z = v ? vz(v) : c.az;
    const y = v ? midY(v) : g0 + 1.2;
    const at = (k: number) => ({ x: x + (PX(0, 1) - PX(0)) * a * k * 1.35 * s, y: y - k * 0.75 * s, z: z + (PZ(0, 1) - PZ(0)) * a * k * 1.35 * s });
    return { a: at(-1), b: at(1) };
  };
  const pen = () => {
    if (t < FS.ringed + 0.05) {
      const k = sm(seg(FS.ring, FS.ringed));
      const a = (k - 0.5) * TAU;
      const r = R * (0.47 + 0.02 * k);
      const x = PX(Math.cos(a) * r, Math.sin(a) * r);
      const z = PZ(Math.cos(a) * r, Math.sin(a) * r);
      return { x, y: ground(x, z) + 0.1 + 9 * (1 - easeOut(seg(FS.ring - 0.4, FS.ring))), z };
    }
    if (t < FS.crumple - 0.1) {
      const q = Math.max(0, (t - FS.strike) / each1);
      const i = Math.min(many - 1, Math.floor(q));
      const s = cross(Math.max(0, i));
      const k = t < FS.strike ? 0 : i === many - 1 ? clamp01((q - i) / 0.55) : Math.min(1, (q - i) / 0.55);
      const nx = i < many - 1 ? cross(i + 1).a : { x: s.b.x, y: s.b.y + 5, z: s.b.z };
      const f = sm(clamp01((q - i - 0.55) / 0.45));
      const lead = t < FS.strike ? sm(seg(FS.ringed, FS.strike)) : 1;
      const px = lerp(lerp(s.a.x, s.b.x, k), nx.x, f);
      const py = lerp(lerp(s.a.y, s.b.y, k), nx.y, f);
      const pz = lerp(lerp(s.a.z, s.b.z, k), nx.z, f);
      const z0 = { x: PX(-R * 0.49), y: g0 + 0.2, z: PZ(-R * 0.49) };
      return { x: lerp(z0.x, px, lead), y: lerp(z0.y, py, lead) + 2 * Math.sin(Math.PI * lead), z: lerp(z0.z, pz, lead) };
    }
    const lift = sm(seg(FS.crumple - 0.1, FS.ball));
    const fall = easeIn(seg(FS.stop - 0.16, FS.stop));
    const x = lerp(c.mem[1] ?? c.ax, c.ax, lift);
    const z = lerp(c.mem[2] ?? c.az, c.az, lift);
    return { x, y: lerp(lerp(c.mem[3] ?? g0 + 4, g0 + 13, lift), g0 - 1.5, fall), z };
  };
  const nib = pen();
  if (t < FS.crumple - 0.1) {
    c.mem[1] = nib.x;
    c.mem[2] = nib.z;
    c.mem[3] = nib.y;
  }
  if (t > FS.ring - 0.5) {
    const a = seg(FS.ring - 0.5, FS.ring - 0.3) * (1 - seg(FS.end - 0.7, FS.end - 0.1));
    const upright = sm(seg(FS.crumple, FS.ball));
    const lean = lerp(0.42, 0, upright) + 0.06 * Math.exp(-Math.max(0, t - FS.stop) * 4) * Math.sin((t - FS.stop) * 34) * seg(FS.stop, FS.stop + 0.01);
    const q = propTo(0, 'quill', nib.x, nib.y, nib.z, nib.x + (PX(-0.5, -0.8) - c.ax) * lean, nib.y + 1, nib.z + (PZ(-0.5, -0.8) - c.az) * lean, 15, a, RED);
    q.m = c.yaw + 0.5 + 0.3 * Math.sin(t * 3) * (1 - upright);
    if (t < FS.crumple - 0.2 && t > FS.ring && tick(20)) sparks(nib.x, nib.y + 0.2, nib.z, 2, 2.4, { life: 0.5, size: 0.16, color: RED, fadeTo: '#6a0a12', gravity: 9, glow: false });
  }

  // ---- The caster.
  const mine: Beat[] = [[0, READING], [0.42, READING], [0.55, { ...READING, r: [0.05, -0.2, 0.6] }], [FS.slide, { ...POINTED, r: [-0.85, 0.2, 0.4], twist: -0.5 }], [FS.under, { ...POINTED, r: [-0.85, 0.2, 0.4], twist: -0.5 }], [FS.ring - 0.35, RAISED], [FS.ring - 0.1, POINTED]];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8 - 0.5) * TAU;
    mine.push([lerp(FS.ring, FS.ringed, i / 8), { ...POINTED, r: [-0.15 + 0.45 * Math.sin(a), 0.15 + 0.35 * Math.cos(a), 0.85], twist: 0.3 + 0.2 * Math.sin(a) }]);
  }
  for (let i = 0; i < many; i++) {
    const a = i % 2 ? -1 : 1;
    mine.push([FS.strike + each1 * i, { ...POINTED, r: [-0.15 - 0.5 * a, 0.5, 0.65], twist: 0.2 - 0.35 * a }], [FS.strike + each1 * (i + 0.55), { ...POINTED, r: [-0.15 + 0.5 * a, -0.35, 0.75], twist: 0.2 + 0.35 * a, drop: 0.35 }]);
  }
  mine.push([FS.crumple - 0.12, CRUSH], [FS.crumple, CRUSH], [FS.ball, CRUSHED], [FS.ball + 0.3, CRUSHED], [FS.stop - 0.3, { ...RAISED, l: [0.6, -0.2, 0.3] }], [FS.stop - 0.14, { ...RAISED, l: [0.6, -0.2, 0.3], lean: -0.3 }], [FS.stop, STABBED], [FS.stop + 0.7, STABBED], [FS.stop + 1.15, READING], [FS.end - 0.6, READING], [FS.end - 0.45, SHUTS], [FS.end, SHUTS]);
  pose(flow(t, mine));
  stand(PX(lerp(from, AT, sm(seg(0.5, FS.under)))), PZ(lerp(from, AT, sm(seg(0.5, FS.under)))));
  const p = st.p;
  const away = t > FS.crumple - 0.1 && t < FS.stop + 0.9;
  if (!away) inHand(26, own, t < 0.6 ? turning(t, 3) : 0, t < 0.25 ? easeOut(seg(0, 0.25)) : 1 - easeIn(seg(FS.end - 0.55, FS.end - 0.42)), 0.35, '#ffd9a0');
  else inHand(26, own, 0, 1, 0.35, '#ffd9a0', t < FS.ball ? 1 - seg(FS.crumple - 0.1, FS.crumple) : seg(FS.stop + 0.9, FS.stop + 1));

  // ---- The page: out of the book, and under them.
  if (on(FS.slide - 0.2)) {
    sound('page', p.x, p.z);
    sound('cast_whoosh', p.x, p.z);
  }
  const crush = seg(FS.crumple, FS.ball);
  if (t > FS.slide - 0.15 && t < FS.ball) {
    const k = sm(seg(FS.slide - 0.15, FS.under));
    const d = lerp(AT + 3, 0, k);
    const l = prop(1, 'leaf', PX(d), g0, PZ(d), lerp(1.2, R, k) * (1 - 0.8 * easeIn(crush)), 1, RED);
    l.m = c.yaw + 2.2 * easeIn(crush);
    l.k = seg(FS.under - 0.15, FS.ring + 0.3);
    l.h = sm(seg(FS.ring, FS.ringed));
    l.nx = Math.min(1, crush * 2.5);
  }
  if (on(FS.under - 0.15)) {
    sound('cast_wind', c.ax, c.az);
    shake(0.4);
  }
  if (on(FS.ring)) {
    sound('slam', nib.x, nib.z);
    shake(0.5);
    punch(0.4);
  }
  beats(FS.ring, FS.ringed, 6, (i) => {
    sound('swing', nib.x, nib.z, 60, 0.8);
    each((v, j) => {
      if (j % 6 === i) tap(v, 0.03);
    });
  });

  // ---- Those on it.
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', FS.end, true);
    const at = FS.strike + each1 * (i + 0.3);
    if (on(at)) {
      chip(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2, RED);
      sparks(vx(v), midY(v), vz(v), 16, 6, { life: 0.7, size: 0.26, color: RED, fadeTo: '#5a0810', gravity: 11, glow: false });
      sound('hit_heavy', vx(v), vz(v));
      shake(0.4);
      punch(0.25);
    }
    if (t > at - 0.12 && t < FS.ball) {
      const s = cross(i);
      const b = propTo(slot(i, 2, 14), 'brush', s.a.x, s.a.y, s.a.z, s.b.x, s.b.y, s.b.z, 0.85 * v.u.def.scale, 1 - seg(FS.crumple + 0.2, FS.crumple + 0.45), RED);
      b.h = seg(FS.strike + each1 * i, FS.strike + each1 * (i + 0.55));
      b.m = i;
    }
    if (v.big || t >= FS.stop) return;
    const q = place(i, many > 1 ? 1.9 : 0.1, 0.95);
    const k = sm(seg(FS.under - 0.1, FS.ring + 0.2));
    const w = easeIn(crush);
    const a = q.a + 3 * w;
    const x = lerp(v.hx, PX(Math.cos(a) * q.r * (1 - w), Math.sin(a) * q.r * (1 - w)), k);
    const z = lerp(v.hz, PZ(Math.cos(a) * q.r * (1 - w), Math.sin(a) * q.r * (1 - w)), k);
    hold(v, x, 0, z, false, 5 * w, Math.max(0.001, 1 - easeIn(seg(FS.crumple + 0.25, FS.ball))));
    v.y = ground(x, z) + 0.9 * Math.sin(Math.PI * seg(FS.under - 0.12, FS.under + 0.3)) + 0.7 * Math.sin(Math.PI * seg(at, at + 0.3)) + 2 * w;
    v.u.yaw = Math.atan2(p.x - x, p.z - z);
    v.stance = flow(t, [[0, WARY], [FS.under - 0.12, WARY], [FS.under + 0.05, THROWN], [FS.under + 0.45, WARY], [at - 0.06, WARY], [at + 0.05, THROWN], [FS.crumple, { ...THROWN, drop: 0.7 }], [FS.crumple + 0.3, FLAT]]);
  });

  // ---- Crumpled up; and the point.
  if (on(FS.crumple)) {
    sound('page', c.ax, c.az);
    sound('gather', c.ax, c.az);
    shake(0.6);
  }
  beats(FS.crumple + 0.1, FS.ball + 0.1, 5, () => {
    sound('page', c.ax, c.az);
    shake(0.35);
    each((v) => tap(v, 0.02));
  });
  const BALL = 3.4;
  if (t > FS.crumple + 0.2 && t < FS.stop + 0.03) {
    const k = easeOut(seg(FS.crumple + 0.2, FS.ball));
    const b = prop(1 + 16, 'crumple', c.ax, g0 + lerp(1, BALL + 0.6, k) + 0.25 * Math.sin(t * 3) * k, c.az, BALL * k * (1 - 0.08 * Math.abs(Math.sin(t * 16)) * (1 - seg(FS.ball, FS.ball + 0.2))), 1, RED);
    b.h = 1 - 0.55 * seg(FS.stop - 0.03, FS.stop + 0.03);
    b.m = c.yaw + 4 * k + (t - FS.ball) * 0.5;
  }
  if (on(FS.stop - 0.18)) sound('dive', c.ax, c.az);
  if (on(FS.stop)) {
    sound('explosion', c.ax, c.az, 120);
    sound('slam', c.ax, c.az, 120);
    sound('finisher', c.ax, c.az, 120);
    impact(0.17);
    flash(0.35);
    shake(1.7);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 4);
    shock(c.ax, c.az, 30, 0.7, 0, '#fff4e0');
    shock(c.ax, c.az, 22, 0.8, 0.06, RED);
    // The full stop: a great round blot, and what's thrown up out of it.
    card({ tile: 'ragged', x: c.ax, y: g0 + 0.3, z: c.az, size: 13, grow: 1.25, life: FS.end - FS.stop - 0.2, face: 'ground', color: RED, hot: 0, body: 1, alpha: 0.9 });
    card({ tile: 'burst', x: c.ax, y: g0 + 2.5, z: c.az, size: 11, grow: 1.6, life: 0.35, color: RED, hot: 0.4 });
    for (let i = 0; i < 3; i++) sparks(c.ax, g0 + 1.2, c.az, 40, 10 + 5 * i, { life: 1.2, size: 0.5 - 0.1 * i, color: RED, fadeTo: '#5a0810', gravity: 14, drag: 0.4, glow: false }, i > 0);
    each((v, i) => {
      if (!v.big) {
        hold(v, PX(Math.cos(i * 2.4), Math.sin(i * 2.4)), 0, PZ(Math.cos(i * 2.4), Math.sin(i * 2.4)));
        v.y = g0 + 2;
      }
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, RED);
      fling(v, c.ax, c.az, 9 + 4 * rnd(i, 120), 11 + 5 * rnd(i, 121));
    });
  }
  if (t > FS.stop) {
    const k = seg(FS.stop, FS.end);
    const w = prop(18, 'pages', c.ax, g0 + 1 + 6 * easeOut(Math.min(1, k * 3)) - 5 * k, c.az, 3 + 9 * easeOut(Math.min(1, k * 2.4)), (1 - seg(FS.end - 0.5, FS.end - 0.05)) * 0.9, RED);
    w.h = 5;
    w.tx = t * 0.5;
  }
  if (on(FS.end - 0.45)) {
    sound('block', p.x, p.z);
    sound('page', p.x, p.z);
  }

  // ---- The shots.
  if (t < FS.slide - 0.1) {
    const k = seg(0, FS.slide);
    const o = eye(from + lerp(3.1, 2.7, k), lerp(1.7, 1.2, k), 1.6, 0.95);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 0, 0.04);
    key(3, '#ffeacb', 7);
  } else if (t < FS.ring - 0.3) {
    // After the page, low, and up to see it lie there.
    const k = sm(seg(FS.slide - 0.1, FS.ring - 0.3));
    const o = eye(lerp(AT - 2.5, -13, k), lerp(-2.6, -4, k), lerp(2.4, 8, k), 1.8);
    camAt(o.x, o.y, o.z, PX(lerp(-3, -0.8, k)), g0 + 0.6, PZ(lerp(-3, -0.8, k)), 10, 0.02);
    key(2.6, '#ffeacb', 22);
  } else if (t < FS.strike - 0.08) {
    // High over it: the ring.
    const k = sm(seg(FS.ring - 0.3, FS.strike));
    const o = eye(lerp(-15, -13.5, k), lerp(-6, 1, k), lerp(13, 14, k), 8);
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + 2.6, PZ(-0.5), 12, -0.03);
    key(3, '#ffeacb', 30);
  } else if (t < FS.crumple - 0.05) {
    // In among them, for the strokes.
    const k = seg(FS.strike - 0.08, FS.crumple);
    const o = eye(lerp(-8.8, -7.4, k), lerp(-3.4, 2.4, k), 2.6, 1.5);
    camAt(o.x, o.y, o.z, PX(0), g0 + 1.9, PZ(0), 10, 0.04);
    key(3, '#ffeacb', 16);
  } else if (t < FS.ball + 0.1) {
    // Past the hands that do it.
    const k = seg(FS.crumple - 0.05, FS.ball);
    const o = eye(AT - lerp(3, 2.6, k), lerp(-2.2, -1.9, k), 2.2, 1.3);
    camAt(o.x, o.y, o.z, PX(-2), g0 + 2, PZ(-2), 4, 0.02);
    key(3, '#ffeacb', 9);
  } else if (t < FS.stop + 0.35) {
    // Up at it: the ball, and the point over it.
    const k = sm(seg(FS.ball + 0.1, FS.stop - 0.1));
    const o = eye(lerp(-7, -8, k), lerp(9, 8.4, k), 1.7, 1.1);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(3.8, 7, k * (1 - seg(FS.stop - 0.15, FS.stop) * 0.5)), c.az, 14, -0.05);
    key(3, '#ffeacb', 18);
  } else {
    const k = sm(seg(FS.stop + 0.35, FS.end));
    const o = eye(AT - lerp(6.5, 4.4, k), lerp(-4.2, -2.6, k), lerp(3, 2.2, k), 1.3);
    camAt(o.x, o.y, o.z, PX(lerp(-3, -6, k)), g0 + lerp(4.5, 2.6, k), PZ(lerp(-3, -6, k)), 8, 0.02);
    key(3, '#ffeacb', 10);
  }
}
defineMove('fullstop', 'Full Stop', fullstop, FS.end, 18, 8);
setBlast('fullstop', 20);

// ---------------------------------------------------------------------------------------------------------------------
// The Hearthfire Grimoire: Once Upon a Blaze.

export const FLAME = '#ff8a24';
export const WARM = '#ffe2a0';
export const DUSKY = '#1a0b10';

const BLOWN: Partial<Stance> = { drop: 0.12, lean: 0.16, r: [0.2, 0.28, 0.42], rp: 1, l: [0.4, -0.8, 0.1], rf: [-0.3, 0, 0.2], lf: [0.32, 0, -0.2], nod: 0.1 };
export const WIDE: Partial<Stance> = { drop: 0.25, lean: -0.18, r: [-0.95, 0.1, 0.15], l: [0.95, 0.1, 0.15], rp: 0.5, lp: 0.5, rf: [-0.45, 0, 0.3], lf: [0.45, 0, -0.35], nod: -0.1 };
export const CLAPPED: Partial<Stance> = { drop: 0.45, lean: 0.25, r: [0.24, 0, 0.8], l: [-0.24, 0, 0.8], rp: 0.4, lp: 0.4, rf: [-0.45, 0, 0.45], lf: [0.45, 0, -0.45], nod: -0.1 };

const BT = {
  throw: 0.65,
  land: 1.3,
  pop: 1.45,
  ember: 2.95,
  lit: 3.85,
  wide: 5.2,
  clap: 5.75,
  end: 8.2,
};

/**
 * Once Upon a Blaze. The book's thrown out, and comes down open on the field as broad as a village green, with everyone
 * standing on its pages. A village stands up out of it, cut out of card: pines, cottages, a tower, a church, their
 * windows lit. All's quiet. The caster blows one ember off their palm, and it drifts in over the roofs, and comes down
 * on one. It all goes up. The caster claps their hands, and so does the book.
 */
function blazetale() {
  const s = stage();
  const { c, t, PX, PZ, eye, own, from, n, tick } = s;
  c.color = FLAME;
  c.core = WARM;
  bareHands();
  const R = 17;
  const AT = Math.min(from, -12.2);
  const y0 = level(1, PX, PZ);
  const top = (e: number) => y0 + 0.035 * R + pageAt(e, R);
  dark(t < BT.clap ? 0.72 * sm(seg(0, 0.8)) : 0.76 * (1 - sm(seg(BT.clap + 0.8, BT.end - 0.4))), DUSKY);
  if (t < BT.end - 0.06) apart();
  showAll();
  slow(t < BT.clap ? 0.03 : lerp(0.35, 0.8, seg(BT.clap + 0.3, BT.clap + 0.9)));
  if (on(0)) act('Idle', BT.end, true);

  // ---- The caster.
  const mine: Beat[] = [[0, READING], [0.32, READING], [BT.throw - 0.1, DREW], [BT.throw + 0.05, TOSSED], [BT.land, TOSSED], [BT.land + 0.4, { ...READING, l: [0.4, -0.85, 0.1], nod: 0 }], [BT.ember - 0.35, { ...BLOWN, lean: 0 }], [BT.ember - 0.12, { ...BLOWN, lean: -0.1 }], [BT.ember, BLOWN], [BT.ember + 0.5, BLOWN], [BT.wide - 0.3, { ...BLOWN, r: [-0.4, -0.7, 0.2] }], [BT.wide, WIDE], [BT.clap - 0.3, WIDE], [BT.clap, CLAPPED], [BT.clap + 0.7, CLAPPED], [BT.clap + 1.1, { ...READING, l: [0.4, -0.85, 0.1], nod: 0.05 }], [BT.end, { ...READING, l: [0.4, -0.85, 0.1], nod: 0.05 }]];
  pose(flow(t, mine));
  const d0 = lerp(from, AT, sm(seg(BT.throw, BT.land + 0.2)));
  stand(PX(d0), PZ(d0));
  const p = st.p;

  // ---- The book.
  const shut = easeIn(seg(BT.clap - 0.3, BT.clap));
  if (t < BT.throw) inHand(26, own, 1 + (t < 0.5 ? turning(t, 3) : 0), easeOut(seg(0, 0.25)), 0.7, FLAME);
  else {
    const gone = seg(BT.end - 1, BT.end - 0.25);
    const b = greatBook(s, y0, seg(BT.throw, BT.land), t < BT.clap ? lerp(0.45, 1, easeOut(seg(BT.throw + 0.1, BT.land))) * (1 - shut) : 0, 1, 0.25 + 0.5 * seg(BT.lit, BT.wide) + (t > BT.clap ? 0.6 * Math.exp(-(t - BT.clap) * 1.5) : 0), FLAME, R, 1 - gone);
    if (t > BT.land) b.y = y0 + 0.035 * R;
  }
  if (on(BT.throw)) {
    sound('swing_heavy', p.x, p.z);
    sound('cast_whoosh', p.x, p.z);
    lines(0.4);
  }
  if (on(BT.land)) {
    crush(c.ax, c.az, 11);
    sound('slam', c.ax, c.az);
    sound('page', c.ax, c.az);
    shake(0.9);
    punch(0.6);
    for (let i = 0; i < 10; i++) dust(PX(Math.cos((i / 10) * TAU) * 9, Math.sin((i / 10) * TAU) * 12), PZ(Math.cos((i / 10) * TAU) * 9, Math.sin((i / 10) * TAU) * 12), 2.6, 3);
  }

  // ---- The village.
  const VILLAGE: [number, number, number, number][] = [
    // (along, across, what, how tall)
    [5.8, -7.6, 2.1, 7], [6.6, -3.6, 1.2, 4.6], [6.8, 4, 3.3, 7.6], [5, 8, 1.4, 4.4], [1.2, 9.6, 0.5, 5], [-3.4, 9, 1.6, 3.8], [1.6, -10, 0.2, 5.4], [-2.8, -9.2, 1.7, 3.8], [6.9, 0.4, 0.8, 5.6], [7, -10.2, 0.4, 5], [7, 10.6, 0.3, 5.6], [-6.2, -9.8, 0.6, 3.6], [-6.4, 10, 0.9, 3.4], [3.6, 6.2, 0.1, 3.2],
  ];
  const catches = (i: number) => BT.lit + (i === 2 ? 0 : 0.18 + 0.055 * i);
  VILLAGE.forEach(([d, e, m, tall], i) => {
    const at = BT.pop + 0.075 * i;
    const k = seg(at, at + 0.3);
    if (k <= 0 || t > BT.clap - 0.02) return;
    const x = PX(d, e * (1 - 0.97 * shut));
    const z = PZ(d, e * (1 - 0.97 * shut));
    const y = lerp(top(e), y0 + Math.abs(e) * 0.9, shut);
    // (Up past straight, and back.)
    const h = prop(i, 'popup', x, y - 0.05, z, tall, sm(seg(at + 0.4, at + 0.7)), FLAME);
    h.m = m;
    h.h = Math.min(1.12, 1.12 * easeOut(k)) - 0.12 * sm(seg(at + 0.3, at + 0.45)) - 0.9 * shut;
    h.k = 0.78 * seg(catches(i), BT.clap);
    h.nx = PX(-1) - PX(0);
    h.nz = PZ(-1) - PZ(0);
    if (on(at)) {
      sound(i % 3 ? 'page' : 'tap', x, z);
      shake(0.14);
      card({ tile: 'puffRing', x, y: y + 0.1, z, size: 1.4, grow: 2.4, life: 0.35, face: 'ground', color: WARM, hot: 0.2 });
    }
    if (t > catches(i) && t < BT.clap - 0.1 && tick(15) && (n + i) % 2 === 0) {
      const burnt = 0.78 * seg(catches(i), BT.clap);
      card({ book: 'fire', loop: 26, phase: rnd(n + i, 2) * 32, x: x + (rnd(n, i) - 0.5) * tall * 0.4, y: y + tall * (0.75 - burnt * 0.8), z: z + (rnd(n, i + 5) - 0.5) * tall * 0.2, size: tall * (0.45 + 0.4 * burnt), tall: 1.4, life: 0.45, face: 'stand', color: FLAME, hot: 0.3 });
      if (i % 3 === 0) sparks(x, y + tall * 0.7, z, 2, 3, { life: 1.1, size: 0.16, color: '#fff0c0', fadeTo: FLAME, gravity: -3, drag: 1 });
    }
  });
  if (t > BT.pop + 0.6 && t < BT.lit && tick(14)) light(c.ax, y0 + 4, c.az, 3, 18, 0.12, WARM);

  // ---- One ember.
  const roof = { x: PX(6.8, 4), y: top(4) + 6.6, z: PZ(6.8, 4) };
  if (t > BT.ember - 0.4 && t < BT.lit) {
    const h = grip();
    const k = seg(BT.ember, BT.lit);
    const x = lerp(h.x, roof.x, sm(k)) + 0.9 * Math.sin(k * 11) * Math.sin(Math.PI * k);
    const y = lerp(h.y + 0.12, roof.y, k) + 3.2 * Math.sin(Math.PI * k) + 0.4 * Math.sin(k * 17) * Math.sin(Math.PI * k);
    const z = lerp(h.z, roof.z, sm(k)) + 0.9 * Math.cos(k * 9) * Math.sin(Math.PI * k);
    card({ tile: 'light', x, y, z, size: 1.3 + 1.7 * Math.sin(Math.PI * k), life: 0.05, color: FLAME, hot: 0.9 });
    card({ tile: 'glint', x, y, z, size: 0.8 + 1.6 * Math.sin(Math.PI * k), life: 0.05, color: '#ffffff', hot: 1 });
    if (tick(20)) sparks(x, y, z, 1, 0.4, { life: 0.8, size: 0.12, color: WARM, fadeTo: FLAME, gravity: -0.5, drag: 1 });
    if (tick(20)) light(x, y, z, 2.4, 6, 0.08, FLAME);
  }
  if (on(BT.ember)) sound('cast_wind', p.x, p.z, 60, 0.5);
  if (on(BT.lit)) {
    sound('cast_fire', c.ax, c.az);
    sound('explosion', c.ax, c.az, 80, 0.6);
    shake(0.6);
    punch(0.4);
    card({ tile: 'flare', x: roof.x, y: roof.y, z: roof.z, size: 9, life: 0.3, color: FLAME, hot: 0.7 });
  }
  if (t > BT.lit && t < BT.clap && tick(12)) {
    light(c.ax, y0 + 4, c.az, 5 + 7 * seg(BT.lit, BT.clap), 24, 0.1, FLAME);
    shake(0.1 + 0.2 * seg(BT.lit, BT.clap));
    // Fire running over the pages.
    for (let i = 0; i < 3; i++) {
      const d = (rnd(n * 3 + i, 1) - 0.5) * 15;
      const e = (rnd(n * 3 + i, 2) - 0.5) * 21;
      card({ book: 'fire', loop: 26, phase: rnd(n, i) * 32, x: PX(d, e), y: top(e) - 0.2, z: PZ(d, e), size: 1.6 + 1.6 * seg(BT.lit, BT.clap), tall: 1.4, life: 0.5, face: 'stand', color: FLAME, hot: 0.3 });
    }
  }
  if (on(BT.lit + 0.7)) sound('cast_fire', c.ax, c.az);

  // ---- Those on it.
  beats(BT.lit + 0.35, BT.clap - 0.3, 6, (i) => each((v, j) => {
    chip(v, 0.085);
    if ((i + j) % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.6, FLAME);
  }));
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', BT.end, true);
    if (on(BT.land + 0.02)) chip(v, 0.05);
    if (v.big || t >= BT.clap) return;
    const q = place(i, c.victims.length > 1 ? 1.9 : 1, 1.05);
    const k = sm(seg(BT.throw + 0.25, BT.land));
    const d = Math.cos(q.a) * q.r - 0.5;
    const e = Math.sin(q.a) * q.r * (1 - 0.95 * shut);
    const x = lerp(v.hx, PX(d, e), k);
    const z = lerp(v.hz, PZ(d, e), k);
    hold(v, x, 0, z);
    const floor = t < BT.land ? ground(x, z) : top(e);
    v.y = lerp(ground(v.hx, v.hz), Math.max(floor, ground(x, z)), k) + 2.2 * Math.sin(Math.PI * seg(BT.land - 0.35, BT.land + 0.12));
    const hot = t > BT.lit + 0.3;
    v.u.yaw = hot ? t * (i % 2 ? 2.2 : -2.6) + i : Math.atan2(p.x - x, p.z - z) + (t > BT.pop + 0.3 ? 1.6 * Math.sin(t * 1.1 + i * 2) : 0);
    const flap = Math.floor(t * 5 + i) % 2 === 0;
    v.stance = hot
      ? { ...flow(t * 5 + i - Math.floor(t * 5 + i), [[0, flap ? PANIC : THROWN], [1, flap ? THROWN : PANIC]]) }
      : flow(t, [[0, WARY], [BT.land - 0.4, WARY], [BT.land - 0.15, THROWN], [BT.land + 0.35, WARY], [BT.pop + 0.5, { ...WARY, nod: -0.4, lean: 0 }], [BT.lit, { ...WARY, nod: -0.5, lean: -0.1 }]]);
  });

  // ---- The end.
  if (on(BT.clap - 0.3)) sound('swing_heavy', c.ax, c.az, 120);
  if (on(BT.clap)) {
    sound('explosion', c.ax, c.az, 120);
    sound('slam', c.ax, c.az, 120);
    sound('finisher', c.ax, c.az, 120);
    impact(0.17);
    flash(0.4);
    shake(1.8);
    punch(1);
    lines(1);
    shock(c.ax, c.az, 36, 0.7, 0, WARM);
    each((v, i) => {
      if (!v.big) {
        hold(v, PX((i % 5) - 2, 0), 0, PZ((i % 5) - 2, 0));
        v.y = y0 + 12.6;
      }
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, FLAME);
      fling(v, PX(0, i % 2 ? 1 : -1), PZ(0, i % 2 ? 1 : -1), 6 + 5 * rnd(i, 120), 9 + 5 * rnd(i, 121));
    });
    // Out of the edges of it, all the fire there was.
    for (let i = 0; i < 9; i++) {
      const d = (i - 4) * 1.9;
      card({ book: 'blast', x: PX(d), y: y0 + 13.4, z: PZ(d), size: 5.5, life: 0.6, color: FLAME, hot: 0.4, vy: 4 });
      card({ book: 'fire', loop: 26, phase: i * 4, x: PX(d), y: y0 + 12.4, z: PZ(d), size: 5, tall: 1.8, life: 0.9, face: 'stand', color: FLAME, hot: 0.3 });
      sparks(PX(d), y0 + 13, PZ(d), 10, 9, { life: 1.4, size: 0.3, color: '#fff0c0', fadeTo: FLAME, gravity: 5, drag: 0.6 });
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) card({ book: 'fire', loop: 26, phase: i * 6, x: PX(8.4 * s), y: y0 + 1 + i * 2.3, z: PZ(8.4 * s), size: 3.6, life: 0.6, color: FLAME, hot: 0.3, vx: (PX(s) - PX(0)) * 7, vz: (PZ(s) - PZ(0)) * 7 });
  }
  if (t > BT.clap && t < BT.end - 0.4 && tick(14)) {
    const d = (rnd(n, 5) - 0.5) * 15;
    const k = 1 - seg(BT.clap, BT.end - 0.4);
    card({ book: 'fire', loop: 26, phase: rnd(n, 2) * 32, x: PX(d), y: y0 + 12.6, z: PZ(d), size: 1.2 + 3 * k, tall: 1.5, life: 0.5, face: 'stand', color: FLAME, hot: 0.3 });
    sparks(PX(d), y0 + 12 * rnd(n, 7), PZ(d), 3, 2, { life: 1.6, size: 0.2, color: WARM, fadeTo: FLAME, gravity: -2, drag: 1 });
    light(c.ax, y0 + 12, c.az, 8 * k, 26, 0.1, FLAME);
  }

  // ---- The shots.
  if (t < BT.throw - 0.05) {
    const k = seg(0, BT.throw);
    const o = eye(from + lerp(3, 2.6, k), lerp(-1.8, -1.4, k), 1.6, 0.95);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 0, -0.04);
    key(3, '#ffdcae', 7);
  } else if (t < BT.ember - 0.5) {
    // Up and over it, to see what it is.
    const k = sm(seg(BT.throw - 0.05, BT.land + 0.3));
    const f = sm(seg(BT.land + 0.3, BT.ember));
    const o = eye(lerp(from - 4, -21, k) + 7 * f, lerp(-3, -9, k) + 9 * f, lerp(3, 13, k) - 5 * f, 2.4);
    camAt(o.x, o.y, o.z, PX(lerp(-2, 1, k)), y0 + lerp(2.4, 1.8, k) + 0.9 * f, PZ(lerp(-2, 1, k)), 10, 0.02);
    key(2.6, '#ffdcae', 28);
  } else if (t < BT.ember + 0.22) {
    // Close: off the palm.
    const k = seg(BT.ember - 0.5, BT.ember + 0.22);
    const o = eye(AT + lerp(2.7, 2.4, k), lerp(-1.3, -1, k), 1.5, 0.9);
    camAt(o.x, o.y, o.z, p.x, up(0.68), p.z, -4, 0.03);
    key(3, '#ffdcae', 6);
  } else if (t < BT.lit + 0.15) {
    // In the street, looking up at it come.
    const k = sm(seg(BT.ember + 0.22, BT.lit));
    camAt(PX(lerp(-5.4, -4, k), -3.4), top(3.4) + 1.5, PZ(lerp(-5.4, -4, k), -3.4), PX(lerp(2, 5.4, k), lerp(0.5, 3.2, k)), y0 + lerp(5, 5.6, k), PZ(lerp(2, 5.4, k), lerp(0.5, 3.2, k)), 14, -0.04);
    key(2, '#ffdcae', 14);
  } else if (t < BT.wide - 0.05) {
    // It all goes up.
    const k = seg(BT.lit + 0.15, BT.wide);
    const o = eye(lerp(-14, -12.5, k), lerp(5, -4, k), lerp(5.6, 4.6, k), 2.4);
    camAt(o.x, o.y, o.z, PX(1.4), y0 + 2.8, PZ(1.4), 10, -0.02);
    key(2.4, '#ffc890', 24);
  } else {
    // From behind the caster: their arms, and it.
    const k = seg(BT.wide - 0.05, BT.clap);
    const b = easeOut(seg(BT.clap, BT.end));
    const o = eye(AT - lerp(5.6, 4.6, k) - 4 * b, lerp(-2.6, -2.2, k) - 1.4 * b, lerp(2.2, 1.9, k) + 1 * b, 1.1);
    camAt(o.x, o.y, o.z, PX(-1), y0 + lerp(4.6, 6.6, easeIn(k)) - 0.6 * b, PZ(-1), 20, 0.02);
    key(2.6, '#ffc890', 12);
  }
}
defineMove('blazetale', 'Once Upon a Blaze', blazetale, BT.end, 18, 8);
setBlast('blazetale', 20);

// ---------------------------------------------------------------------------------------------------------------------
// The Runebound Codex: The Word Unbound.

const VOLT = '#ffd83a';
const BLUE = '#6fb4ff';
const STEEL = '#0a0f22';

const STRAINED: Partial<Stance> = { drop: 0.4, lean: 0.15, l: [0.05, -0.2, 0.62], lp: 0.8, r: [0.1, -0.05, 0.62], rp: 0.6, rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.35], nod: 0.2 };
const FLUNG_OPEN: Partial<Stance> = { drop: 0.3, lean: -0.3, l: [0.25, -0.15, 0.7], lp: 0.8, r: [-0.85, 0.4, 0.05], rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.45], nod: -0.25 };
const BROUGHT: Partial<Stance> = { drop: 0.75, lean: 0.55, l: [0.35, -0.2, 0.5], lp: 0.8, r: [-0.1, -0.6, 0.75], rp: 0.9, rf: [-0.55, 0, 0.45], lf: [0.5, 0, -0.6], nod: -0.4 };

const WU = {
  snap: [0.4, 0.62, 0.84],
  set: 1.55, // the bands about them
  arc: 1.85,
  line: 4.15, // one over another
  write: 4.35, // seven strokes
  read: 5.45,
  fall: 5.6,
  land: 5.85,
  end: 8.2,
};

/**
 * The Word Unbound. Three bands of iron hold the book shut; one after another they give. They fly out, grown as wide as a
 * house, and turn about everyone every way at once, lightning leaping in across them. Then they stand one over another,
 * like the barrel of something; and what was written in the book, that they were there to keep in it, is written on the
 * sky: seven strokes, each with its thunder. The caster reads it out. It comes down through all three.
 */
function wordunbound() {
  const { c, t, PX, PZ, g0, eye, own, from, sx, cz, tick, n } = stage();
  c.color = VOLT;
  c.core = '#ffffff';
  bareHands();
  const AT = Math.min(from, -12);
  const HEART = 4.2;
  const SKY = 23;
  dark(t < WU.land ? 0.62 * sm(seg(0, 0.6)) + 0.12 * seg(WU.line, WU.write) : 0.76 * (1 - sm(seg(WU.land + 0.8, WU.end - 0.4))), STEEL);
  if (t < WU.end - 0.06) apart();
  showAll();
  slow(t < WU.land ? 0.03 : lerp(0.35, 0.8, seg(WU.land + 0.3, WU.land + 0.9)));
  if (on(0)) act('Idle', WU.end, true);

  // ---- The caster: the word written with a finger, stroke for stroke.
  const STROKES: [number, number][] = [[0, 0.78], [0, -0.78], [0.55, 0.7], [-0.55, 0.12], [-0.55, -0.4], [0.6, 0.06], [0.6, -0.5], [0, -0.78]];
  const mine: Beat[] = [[0, STRAINED]];
  WU.snap.forEach((a, i) => mine.push([a - 0.02, STRAINED], [a + 0.05, { ...STRAINED, lean: -0.1, drop: 0.25 + 0.1 * i }], [a + 0.14, STRAINED]));
  mine.push([1.02, STRAINED], [1.15, FLUNG_OPEN], [WU.arc + 0.2, FLUNG_OPEN], [WU.arc + 0.6, POINTED], [WU.line - 0.2, POINTED], [WU.line, RAISED]);
  STROKES.forEach(([x, y], i) => mine.push([lerp(WU.write, WU.read - 0.1, i / 7), { ...POINTED, r: [-0.2 - x * 0.6, 0.35 + y * 0.6, 0.7], lean: -0.15, nod: -0.3 }]));
  mine.push([WU.read + 0.02, RAISED], [WU.fall, RAISED], [WU.land, BROUGHT], [WU.land + 0.8, BROUGHT], [WU.land + 1.25, READING], [WU.end - 0.6, READING], [WU.end - 0.45, SHUTS], [WU.end, SHUTS]);
  pose(flow(t, mine));
  const d0 = lerp(from, AT, sm(seg(0.9, WU.set)));
  stand(PX(d0), PZ(d0));
  const p = st.p;
  const wild = t > 1 && t < WU.land;
  const b = inHand(26, own, 2 + (wild ? turning(t, 5) : 0), 0.04 * Math.sin(t * 40) * seg(0, 0.2) * (1 - seg(0.95, 1)) + 0.05 + 0.95 * easeOut(seg(1, 1.12)) - 0.95 * easeIn(seg(WU.end - 0.55, WU.end - 0.42)), wild ? 1 : 0.4 * seg(0, 0.4), VOLT);
  if (wild && tick(16)) {
    light(b.x, b.y + 0.4, b.z, 4, 7, 0.08, VOLT);
    const a = rnd(n, 1) * TAU;
    bolt(b.x, b.y + 0.1, b.z, b.x + Math.sin(a) * 1.2, b.y + 0.8 + rnd(n, 2), b.z + Math.cos(a) * 1.2, 0.06, 0.12, VOLT);
  }

  // ---- The bands.
  for (let i = 0; i < 3; i++) {
    const a = WU.snap[i];
    const top_ = own(0, 0.55, 0.83);
    const side = own(1, 0, 0);
    const go = seg(a, WU.set - 0.1 + 0.06 * i);
    const k = sm(go);
    const line = sm(seg(WU.line - 0.35, WU.line));
    const gone = seg(WU.end - 1, WU.end - 0.3);
    // (About the book: two across it and one down it. Then out.)
    const bx = lerp(b.x, c.ax, k);
    const bz = lerp(b.z, c.az, k);
    const by = lerp(b.y, g0 + HEART + line * (i - 1) * 4.2 + line * 1.4, k) + 3.5 * Math.sin(Math.PI * k);
    const r = lerp(0.48, [6.3, 7.4, 8.5][i] * (1 - 0.12 * line * (2 - i)), k * k);
    const spin = 1.6 + 5 * easeIn(seg(WU.arc, WU.line - 0.3));
    const w = t * spin * 0.6 + i * 2.1;
    const n0 = i === 2 ? side : top_;
    const wx = Math.sin(w) * Math.cos(i * 1.3 + t);
    const wy = Math.cos(w);
    const wz = Math.sin(w) * Math.sin(i * 1.3 + t);
    const land = t > WU.land ? easeIn(seg(WU.land + 0.05, WU.land + 0.5 + 0.12 * i)) : 0;
    const q = prop(i, 'ironring', bx, lerp(by, ground(bx, bz) + 0.5 + i * 0.1, land), bz, r * (1 + 0.18 * land), 1 - gone, VOLT);
    q.nx = lerp(lerp(n0.x, wx, k), 0.12 * Math.sin(i * 3) * land, line);
    q.ny = lerp(lerp(n0.y, wy, k), 1, line);
    q.nz = lerp(lerp(n0.z, wz, k), 0.1 * Math.cos(i * 2) * land, line);
    q.m = t * (i % 2 ? -1.4 : 1.4) * (1 + 2 * line);
    q.k = t < a ? 0 : Math.min(1, 0.5 + 0.5 * k) * (1 - 0.6 * seg(WU.land + 0.3, WU.land + 1));
    if (on(a)) {
      sound('clang_big', p.x, p.z);
      shake(0.5 + 0.15 * i);
      punch(0.3);
      frame(0.04, VOLT);
      sparks(b.x, b.y, b.z, 18, 6, { life: 0.5, size: 0.14, color: '#ffffff', fadeTo: VOLT, gravity: 7 });
    }
    if (on(WU.set - 0.1 + 0.06 * i)) {
      sound('clang_big', c.ax, c.az);
      shake(0.35);
    }
  }
  if (on(1.02)) {
    sound('thunder', p.x, p.z);
    sound('cast_whoosh', p.x, p.z);
    lines(0.5);
  }

  // ---- Those inside them.
  const many = c.victims.length;
  const spot = (i: number) => {
    const q = place(i, many > 1 ? 1.5 : 0, 0.72);
    const a = q.a + 0.7 * t;
    return { x: PX(Math.cos(a) * q.r, Math.sin(a) * q.r), z: PZ(Math.cos(a) * q.r, Math.sin(a) * q.r), h: HEART - 1.4 + 1.1 * Math.sin(i * 2.1) };
  };
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', WU.end, true);
    if (v.big || t >= WU.land) return;
    const q = spot(i);
    const k = sm(seg(WU.set - 0.35, WU.arc));
    const x = lerp(v.hx, q.x, k);
    const z = lerp(v.hz, q.z, k);
    hold(v, x, 0, z);
    v.y = lerp(ground(v.hx, v.hz), g0 + q.h + 0.15 * Math.sin(t * 3 + i), k);
    v.roll = 0.35 * Math.sin(t * 1.4 + i) * k;
    v.u.yaw = Math.atan2(p.x - x, p.z - z) + 0.5 * Math.sin(t + i * 2);
    const jolt = Math.exp(-(((t - WU.arc) * 6 + i * 0.37) % 1) * 3) * during01(WU.arc, WU.line);
    v.stance = flow(t, [[0, WARY], [WU.set - 0.35, WARY], [WU.arc, { lean: -0.2, r: [-0.75 - 0.15 * jolt, 0.45, 0.2], l: [0.75 + 0.15 * jolt, 0.3, 0.2], rf: [-0.3, -0.8 + 0.2 * jolt, 0.2], lf: [0.3, -0.75, -0.25], hang: 1, nod: -0.1 }], [WU.line, { lean: -0.2, r: [-0.75, 0.45, 0.2], l: [0.75, 0.3, 0.2], rf: [-0.3, -0.8, 0.2], lf: [0.3, -0.75, -0.25], hang: 1, nod: -0.1 }], [WU.write + 0.3, { lean: -0.35, r: [-0.6, 0.4, 0.4], l: [0.6, 0.3, 0.4], rf: [-0.25, -0.85, 0.1], lf: [0.25, -0.8, -0.2], hang: 1, nod: -0.75 }]]);
  });

  // ---- Lightning in across them.
  beats(WU.arc, WU.line - 0.15, 16, (i) => {
    const v = c.victims[i % Math.max(1, many)];
    const a = rnd(i, 4) * TAU;
    const r = 7.6;
    const e = (rnd(i, 5) - 0.4) * 1.6;
    const fx = c.ax + Math.sin(a) * Math.cos(e) * r;
    const fy = Math.max(g0 + 0.4, g0 + HEART + Math.sin(e) * r);
    const fz = c.az + Math.cos(a) * Math.cos(e) * r;
    const tx = v ? vx(v) : c.ax;
    const ty = v ? midY(v) : g0 + HEART;
    const tz = v ? vz(v) : c.az;
    const w = propTo(4 + (i % 4), 'wire', fx, fy, fz, tx, ty, tz, 0.9, 1, i % 2 ? BLUE : VOLT);
    w.h = 0;
    w.k = 0.6;
    w.m = 0.6;
    w.nz = 0;
    c.mem[20 + (i % 4) * 7] = t;
    [fx, fy, fz, tx, ty, tz].forEach((q, j) => (c.mem[21 + (i % 4) * 7 + j] = q));
    if (v) {
      chip(v, Math.min(0.09, (0.42 * many) / 16));
      hitFx(tx, ty, tz, 1.9, VOLT);
    }
    light(tx, ty, tz, 7, 14, 0.12, i % 2 ? BLUE : VOLT);
    shake(0.3 + 0.02 * i);
    if (i % 2 === 0) sound('hit_spell', tx, tz);
    if (i % 5 === 0) sound('thunder', c.ax, c.az, 80, 0.6);
  }, 0.85);
  for (let i = 0; i < 4; i++) {
    const at = c.mem[20 + i * 7];
    if (at === undefined || t - at > 0.2 || t > WU.line) continue;
    const q = (j: number) => c.mem[21 + i * 7 + j];
    const w = propTo(4 + i, 'wire', q(0), q(1), q(2), q(3), q(4), q(5), 0.9, 1 - (t - at) / 0.2, i % 2 ? BLUE : VOLT);
    w.h = 0;
    w.k = 0.6;
    w.m = 0.6;
    w.nx = i;
    w.nz = 0;
  }

  // ---- The word.
  if (on(WU.line)) {
    sound('clang_big', c.ax, c.az);
    shake(0.6);
    punch(0.4);
  }
  if (t > WU.write - 0.05 && t < WU.land) {
    const k = seg(WU.write, WU.read - 0.1);
    const f = easeIn(seg(WU.fall, WU.land));
    const y = g0 + lerp(SKY, 0.6, f);
    const w = propTo(8, 'rune', c.ax, y, c.az, c.ax - sx, y, c.az - cz, 11 * (1 - 0.25 * f), 1, VOLT);
    w.ny = -1;
    w.nx = w.nz = 0;
    w.h = 0;
    w.k = k;
  }
  beats(WU.write, WU.read - 0.1, 7, (i) => {
    sound('thunder', c.ax, c.az, 140, 0.55 + 0.06 * i);
    sound('drum', c.ax, c.az, 140, 0.8);
    shake(0.35 + 0.05 * i);
    flash(0.08);
    light(c.ax, g0 + SKY - 3, c.az, 14, 40, 0.15, VOLT);
    const [x, y] = STROKES[i];
    const a = { x: PX(-y * 11, -x * 11), z: PZ(-y * 11, -x * 11) };
    bolt(a.x, g0 + SKY + 14, a.z, a.x, g0 + SKY, a.z, 0.5, 0.16, '#ffffff');
  });
  if (on(WU.read)) {
    sound('charge', p.x, p.z);
    flash(0.12);
  }
  if (on(WU.fall)) {
    sound('dive', c.ax, c.az, 140);
    lines(0.8);
  }
  for (let i = 0; i < 3; i++) if (on(lerp(WU.fall, WU.land, 0.72 + 0.09 * i))) {
    shake(0.8);
    sound('clang_big', c.ax, c.az);
  }
  if (on(WU.land)) {
    sound('explosion', c.ax, c.az, 140);
    sound('thunder', c.ax, c.az, 140);
    sound('finisher', c.ax, c.az, 140);
    impact(0.17);
    flash(0.45);
    shake(1.8);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 3.5);
    shock(c.ax, c.az, 36, 0.7, 0, '#ffffff');
    shock(c.ax, c.az, 26, 0.85, 0.07, VOLT);
    each((v, i) => {
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, VOLT);
      fling(v, c.ax, c.az, 10 + 4 * rnd(i, 120), 11 + 4 * rnd(i, 121));
    });
    for (let i = 0; i < 8; i++) {
      const [x, y] = STROKES[i % 8];
      sparks(PX(-y * 8, -x * 8), g0 + 1, PZ(-y * 8, -x * 8), 12, 9, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: VOLT, gravity: 6 });
    }
  }
  if (t > WU.land && t < WU.end - 0.2) {
    // Burnt into the ground; and the sky still answering it.
    const k = 1 - seg(WU.end - 1.2, WU.end - 0.25);
    const w = prop(8, 'rune', c.ax, g0, c.az, 9, k, VOLT);
    w.h = 1;
    w.k = 1;
    w.tx = c.ax;
    if (t < WU.land + 1.1) {
      const v = prop(9, 'veil', c.ax, g0 - 1, c.az, 3 + 5 * easeOut(seg(WU.land, WU.land + 0.2)), 1 - seg(WU.land + 0.2, WU.land + 1.1), VOLT);
      v.h = 26;
      if (tick(14)) {
        const [x, y] = STROKES[n % 8];
        const q = { x: PX(-y * 8, -x * 8), z: PZ(-y * 8, -x * 8) };
        bolt(q.x + 3 * (rnd(n, 1) - 0.5), g0 + 30, q.z + 3 * (rnd(n, 2) - 0.5), q.x, ground(q.x, q.z), q.z, 0.4, 0.16, n % 2 ? BLUE : '#ffffff');
        light(q.x, g0 + 3, q.z, 9, 24, 0.12, n % 2 ? BLUE : VOLT);
        shake(0.4);
      }
    } else if (tick(10)) light(c.ax, g0 + 1.5, c.az, 4 * k, 16, 0.12, VOLT);
  }
  if (on(WU.end - 0.45)) sound('clang_big', p.x, p.z);

  // ---- The shots.
  if (t < 1) {
    const k = seg(0, 1);
    const o = eye(from + lerp(2.7, 2.2, k), lerp(-1.5, -0.9, k), 1.65, 1);
    camAt(o.x, o.y, o.z, lerp(p.x, b.x, 0.5), lerp(up(0.62), b.y, 0.4), lerp(p.z, b.z, 0.5), -3, 0.05);
    key(3, '#fff0c8', 6);
  } else if (t < WU.arc) {
    const k = sm(seg(1, WU.arc));
    const o = eye(lerp(from - 3, -17, k), lerp(-2.4, -7, k), lerp(2.6, 5.4, k), 2);
    camAt(o.x, o.y, o.z, PX(lerp(-3, 0, k)), g0 + lerp(2.6, 4.4, k), PZ(lerp(-3, 0, k)), 12, 0.03);
    key(2.6, '#fff0c8', 24);
  } else if (t < WU.line - 0.25) {
    // Round it, close.
    const k = seg(WU.arc, WU.line - 0.25);
    const o = eye(-15 * Math.cos(0.5 + 1.1 * k), -15 * Math.sin(0.5 + 1.1 * k), lerp(3, 4.4, k), 1.6);
    camAt(o.x, o.y, o.z, c.ax, g0 + HEART, c.az, 10, 0.06 * Math.sin(t * 2));
    key(2.6, '#fff0c8', 20);
  } else if (t < WU.fall + 0.03) {
    // Under it, up the barrel, to the sky.
    const k = sm(seg(WU.line - 0.25, WU.write + 0.4));
    const o = eye(lerp(-12, -14, k), lerp(-3, -1.5, k), lerp(2.4, 1.1, k), 0.8);
    camAt(o.x, o.y, o.z, PX(lerp(0, -1.5, k)), g0 + lerp(5, 14.5, k), PZ(lerp(0, -1.5, k)), lerp(12, 26, k), 0);
    key(3, '#fff0c8', 14);
  } else if (t < WU.land + 0.5) {
    const k = seg(WU.fall, WU.land + 0.5);
    const o = eye(-14, 18, 8, 3);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(10, 4, easeOut(Math.min(1, k * 2))), c.az, 16, -0.03);
    key(3, '#fff0c8', 34);
  } else {
    const k = sm(seg(WU.land + 0.5, WU.end));
    const o = eye(AT - lerp(5, 3.4, k), lerp(-3.6, -2.4, k), lerp(4.4, 2.8, k), 1.6);
    camAt(o.x, o.y, o.z, PX(lerp(-2, -7, k)), g0 + 1.6, PZ(lerp(-2, -7, k)), 10, 0.02);
    key(3, '#fff0c8', 9);
  }
}
const during01 = (a: number, b: number) => (st.t >= a && st.t < b ? 1 : 0);
defineMove('wordunbound', 'The Word Unbound', wordunbound, WU.end, 18, 8);
setBlast('wordunbound', 20);

// ---------------------------------------------------------------------------------------------------------------------
// The Moonlit Grimoire: Read by Moonlight.

const SILVER = '#bcd8ff';
const DEEP = '#050a18';

const POURED: Partial<Stance> = { ...READING, lean: 0.25, l: [0.1, -0.15, 0.85], lp: 0.2, r: [-0.3, -0.35, 0.65], rp: 0.5, nod: 0.3 };
/** Reading as they go: the legs a walk's, and the free arm swinging with them. */
const STROLLS: Partial<Stance> = { ...READING, drop: 0, lean: 0.04, nod: 0.24, walk: 1, rs: 1 };

const MR = {
  pour: 0.6,
  full: 2.0,
  moon: 2.1,
  risen: 3.9,
  write: 3.2,
  written: 4.55,
  walk: 4.3, // off, reading
  among: 4.62, // in among them
  past: 5.5, // and out the other side
  far: 6.34,
  stop: 6.6,
  shut: 7.0,
  end: 9.0,
};

/**
 * Read by Moonlight. The ink runs out of the book, silver, and over the grass, and lies there as still as a lake, with
 * everyone standing in it. It can't be read in the dark. So a moon comes up out of the far side of it, and there it is,
 * ring inside ring of it, shining; and where the words reach them they turn to silver, just as they stand. The caster
 * walks out across it, through the middle of them, reading, a ring going out from every step. They get to the end. They
 * shut the book.
 * (It's seventeen metres, and they're in no hurry: what's seen of it is a few steps on the near side, a few on the far side, and the last.
 * All of it in the time it's got, and they'd be going at a sprint with their nose in a book.)
 */
function moonread() {
  const { c, t, PX, PZ, g0, eye, own, from, n, tick } = stage();
  c.color = SILVER;
  c.core = '#ffffff';
  bareHands();
  const AT = Math.min(from, -10);
  const MID = -3; // (the lake's middle)
  const R = 18;
  dark(t < MR.shut ? 0.68 * sm(seg(0, 0.6)) + 0.2 * seg(MR.moon, MR.risen) : 0.88 * (1 - sm(seg(MR.shut + 0.9, MR.end - 0.35))), DEEP);
  if (t < MR.end - 0.06) apart();
  // (Those stood right in front of the walk are out of the picture for it.)
  if (t < MR.among || t > MR.far) showAll();
  slow(t < MR.shut ? 0.03 : lerp(0.35, 0.8, seg(MR.shut + 0.3, MR.shut + 0.9)));
  if (on(0)) act('Idle', MR.end, true);

  // ---- The caster: out over it, a step at a time.
  const OUT = 7.4;
  const PACE = 1.5; // (metres a second)
  const gone = PACE * (Math.max(0, Math.min(t, MR.stop) - MR.walk) - 0.5 * 0.2 * seg(MR.stop - 0.2, MR.stop) ** 2);
  const at1 = (at: number) => PACE * (at - MR.walk);
  // (Where they are, by the shot they're in. Each takes them up where the lens can have them to itself.)
  const d1 = t < MR.among ? AT + gone : t < MR.past ? -5.6 + gone - at1(MR.among) : OUT - PACE * (MR.stop - MR.walk - 0.1) + gone;
  const walking = t > MR.walk && t < MR.stop;
  pose(flow(t, [[0, READING], [0.35, READING], [MR.pour, POURED], [MR.full - 0.5, POURED], [MR.full, READING], [MR.walk, READING], [MR.walk + 0.22, STROLLS], [MR.stop - 0.16, STROLLS], [MR.stop + 0.08, { ...READING, nod: 0.3 }], [MR.shut - 0.16, { ...READING, nod: 0.3 }], [MR.shut, SHUTS], [MR.end, { ...SHUTS, nod: -0.05 }]]));
  if (walking) march(gone);
  const d0 = t < MR.walk ? lerp(from, AT, sm(seg(MR.pour, MR.full))) : d1;
  stand(PX(d0), PZ(d0));
  const p = st.p;
  const b = inHand(26, own, 3 + (walking ? turning(t - MR.walk, 1.1) : 0), easeOut(seg(0, 0.25)) - easeIn(seg(MR.shut - 0.1, MR.shut)), 0.8 * (1 - 0.7 * seg(MR.shut, MR.end)), SILVER);

  // ---- The ink.
  if (t > MR.pour - 0.1 && t < MR.full - 0.4) {
    // (Out of the pages, over the edge of them, down.)
    const k = seg(MR.pour - 0.1, MR.pour + 0.2) * (1 - seg(MR.full - 0.7, MR.full - 0.4));
    const f = own(0, 0, 1);
    for (let i = 0; i < 4; i++) {
      const s = own(1, 0, 0);
      const e = (i - 1.5) * 0.14;
      const x = b.x + f.x * 0.42 + s.x * e;
      const z = b.z + f.z * 0.42 + s.z * e;
      const w = propTo(1 + (i > 1 ? i + 2 : i), 'wire', x, b.y + 0.16, z, x + f.x * 0.3, ground(x, z), z + f.z * 0.3, 0.075 + 0.03 * (i % 2), k, SILVER);
      w.h = 0;
      w.k = 0.35;
      w.m = 0.05;
      w.nx = i;
      w.nz = 1;
    }
    if (tick(16)) sparks(b.x + f.x * 0.8, ground(b.x, b.z) + 0.2, b.z + f.z * 0.8, 4, 2.4, { life: 0.4, size: 0.12, color: '#ffffff', fadeTo: SILVER, gravity: 8 });
  }
  if (on(MR.pour)) {
    sound('shimmer', p.x, p.z);
    sound('poof', p.x, p.z);
  }
  // (Each foot as it comes down.)
  const STEP = 0.62;
  const steps = Math.floor(gone / STEP + 0.5);
  if (walking && steps > (c.mem[20] ?? 0)) {
    [c.mem[20], c.mem[21], c.mem[22]] = [steps, t, d0 + 0.3];
    sound('tap', p.x, p.z, 60, 0.8);
    sound('shimmer', p.x, p.z, 60, 0.35);
  }
  const moonAt = { d: 34, y: g0 + lerp(-11, 13, sm(seg(MR.moon, MR.risen))) };
  const lakeX = PX(lerp(AT + 1.5, MID, sm(seg(MR.pour, MR.full))));
  const lakeZ = PZ(lerp(AT + 1.5, MID, sm(seg(MR.pour, MR.full))));
  if (t > MR.pour && t < MR.end - 0.1) {
    const w = prop(0, 'stillwater', lakeX, g0, lakeZ, R, 1 - seg(MR.end - 0.9, MR.end - 0.15), SILVER);
    w.h = 0.05 + 0.95 * sm(seg(MR.pour, MR.full));
    w.k = seg(MR.write, MR.written) * (1 - seg(MR.shut, MR.shut + 0.15));
    w.tx = PX(moonAt.d);
    w.tz = PZ(moonAt.d);
    w.m = seg(MR.moon + 0.4, MR.risen) * (1 - 0.8 * seg(MR.shut + 0.2, MR.end - 0.8));
    // (The ring from each step; and from the shutting of the book, a great one.)
    const step = t >= MR.shut ? { at: MR.shut, d: OUT } : { at: c.mem[21] ?? MR.walk, d: c.mem[22] ?? AT };
    w.nx = PX(step.d);
    w.nz = PZ(step.d);
    w.ny = t > MR.walk ? Math.min(1, (t - step.at) * (t >= MR.shut ? 0.75 : 0.55) + 0.01) : 0;
  }

  // ---- The moon.
  if (t > MR.moon && t < MR.end - 0.1) {
    const m = prop(3, 'silvermoon', PX(moonAt.d), moonAt.y, PZ(moonAt.d), 10.5, sm(seg(MR.moon, MR.moon + 0.5)) * (1 - seg(MR.end - 0.9, MR.end - 0.15)), SILVER);
    m.m = c.yaw + 0.4 + t * 0.05;
    m.k = seg(MR.shut, MR.shut + 0.08) * (1 - seg(MR.shut + 0.4, MR.end - 1));
  }
  if (on(MR.moon)) sound('charge', PX(12), PZ(12), 120);
  if (on(MR.write)) sound('shimmer', c.ax, c.az);

  // ---- Those standing in it.
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', MR.end, true);
    const q = place(i, c.victims.length > 1 ? 2.6 : 2.3, 0.85);
    // (Out of the way they'll be walked past by.)
    const e0 = Math.sin(q.a + 0.9) * q.r;
    const e = Math.abs(e0) < 1.7 ? (e0 < 0 ? -1.7 - 0.3 * (i % 3) : 1.7 + 0.3 * (i % 3)) : e0;
    const d = Math.cos(q.a + 0.9) * q.r;
    const at = lerp(MR.write, MR.written, clamp01((Math.hypot(d - MID, e) / R) * 1.1 + 0.05));
    if (on(at)) {
      chip(v, 0.3);
      card({ tile: 'glint', x: vx(v), y: midY(v) + 0.4, z: vz(v), size: 2.2 * v.u.def.scale, grow: 1.4, life: 0.4, color: '#ffffff', hot: 1 });
      sound('cast_ice', vx(v), vz(v), 60, 0.6);
    }
    v.silver = t >= at && t < MR.end - 0.1;
    if (v.big || t >= MR.shut) return;
    const k = sm(seg(MR.pour + 0.3, MR.full));
    const x = lerp(v.hx, PX(d, e), k);
    const z = lerp(v.hz, PZ(d, e), k);
    hold(v, x, 0, z);
    v.y = ground(x, z);
    v.u.yaw = lerpAngle(Math.atan2(p.x - x, p.z - z), c.yaw + 0.5 * Math.sin(i * 3), sm(seg(MR.moon + 0.3, MR.moon + 0.9)));
    // (One foot up out of it, and the other; then the light on the far side; then nothing more.)
    const shuffled = 0.5 + 0.5 * Math.sin(Math.min(t, at) * 6 + i * 2);
    const caught: Partial<Stance> = { drop: 0.25, lean: 0.05 + 0.2 * ((i * 0.37) % 1), r: [-0.5, 0.1 + 0.5 * ((i * 0.61) % 1), 0.55], l: [0.45, 0.35 - 0.6 * ((i * 0.29) % 1), 0.5], rf: [-0.4, 0, 0.3 * (i % 2 ? 1 : -1)], lf: [0.4, 0, 0.3 * (i % 2 ? -1 : 1)], nod: -0.25 };
    v.stance = flow(Math.min(t, at), [[0, WARY], [MR.full - 0.4, WARY], [MR.full, { ...WARY, nod: 0.5, rf: [-0.4, 0.16 * shuffled, 0.1], lf: [0.4, 0.16 * (1 - shuffled), -0.1] }], [MR.moon + 0.6, { ...WARY, nod: 0.1 }], [MR.write + 0.3, caught], [MR.written, caught]]);
    if (t > at && tick(3) && (n + i) % 5 === 0) card({ tile: 'glint', x: vx(v) + 0.5 * (rnd(n, i) - 0.5), y: midY(v) + rnd(n, 2) - 0.4, z: vz(v), size: 0.8, life: 0.3, color: '#ffffff', hot: 1 });
  });

  // ---- The book, shut.
  if (on(MR.shut)) {
    sound('block', p.x, p.z);
    sound('cast_ice', c.ax, c.az, 120);
    sound('explosion', c.ax, c.az, 120, 0.8);
    sound('finisher', c.ax, c.az, 120);
    impact(0.14);
    flash(0.3);
    shake(1.4);
    punch(0.8);
    lines(0.7);
    shock(p.x, p.z, 44, 0.8, 0, '#ffffff');
    each((v, i) => {
      const x = vx(v);
      const y = midY(v);
      const z = vz(v);
      finish(v, 0.45);
      hitFx(x, y, z, 2.6, SILVER);
      card({ tile: 'burst', x, y, z, size: 5 * v.u.def.scale, grow: 1.5, life: 0.3, color: SILVER, hot: 0.6 });
      for (let j = 0; j < 7; j++) card({ tile: 'debris', x, y: y + 0.4 * (rnd(j, i) - 0.5), z, size: 0.3 + 0.3 * rnd(j, i + 1), life: 1.1, vx: (rnd(j, i + 2) - 0.5) * 12, vy: 3 + 6 * rnd(j, i + 3), vz: (rnd(j, i + 4) - 0.5) * 12, spin: 7, color: '#dbe9ff', hot: 0.5, body: 1 });
      sparks(x, y, z, 16, 8, { life: 1, size: 0.22, color: '#ffffff', fadeTo: SILVER, gravity: 7 });
      fling(v, x - (PX(0) - PX(1)), z - (PZ(0) - PZ(1)), 6 + 3 * rnd(i, 120), 8 + 4 * rnd(i, 121));
    });
    crater(c.ax, c.az, 2.5);
  }
  if (t > MR.shut && t < MR.end - 0.5 && tick(24)) for (let i = 0; i < 3; i++) {
    // The ink going back up, drop by drop, to where the light is.
    const a = rnd(n * 3 + i, 1) * TAU;
    const r = R * 0.85 * Math.sqrt(rnd(n * 3 + i, 2));
    const x = PX(MID) + Math.sin(a) * r;
    const z = PZ(MID) + Math.cos(a) * r;
    card({ tile: 'light', x, y: ground(x, z) + 0.2, z, size: 0.3 + 0.3 * rnd(n, i), life: 1.3, vy: 3.5 + 3 * rnd(n, i + 3), color: SILVER, hot: 0.9, even: true });
  }

  // ---- The shots.
  if (t < MR.pour + 0.45) {
    // The ink going over the edge of the page.
    const k = seg(0, MR.pour + 0.45);
    const o = eye(from + lerp(3, 2.8, k), lerp(-1.9, -1.4, k), lerp(1.7, 1.2, k), 0.75);
    camAt(o.x, o.y, o.z, p.x, up(lerp(0.6, 0.42, k)), p.z, 0, 0.04);
    key(2.6, '#dfeaff', 7);
  } else if (t < MR.moon + 0.15) {
    const k = sm(seg(MR.pour + 0.45, MR.moon + 0.15));
    const o = eye(lerp(AT - 4, -17, k), lerp(-3, -6, k), lerp(4, 9, k), 3);
    camAt(o.x, o.y, o.z, PX(-2), g0 + 0.4, PZ(-2), 12, 0.02);
    key(2.4, '#dfeaff', 26);
  } else if (t < MR.among) {
    // Low over it, to the moon coming up behind them.
    const k = sm(seg(MR.moon + 0.15, MR.among));
    const o = eye(lerp(-13.5, -12.6, k), lerp(3, 2.6, k), lerp(1.4, 2.1, k), 0.85);
    camAt(o.x, o.y, o.z, PX(6), g0 + lerp(2.4, 4.4, k), PZ(6), 10, 0);
    key(2.2, '#dfeaff', 12);
  } else if (t < MR.past) {
    // Over their shoulder, in among them: the light, and what's written, and the rings going out.
    const k = seg(MR.among, MR.past);
    const o = eye(d0 - 3.1, lerp(-2.2, -1.9, k), p.y - g0 + 1.25, 0.7);
    camAt(o.x, o.y, o.z, PX(d0 + 1.1, 0.35), up(0.42), PZ(d0 + 1.1, 0.35), 4, 0.01);
    key(2.6, '#dfeaff', 9);
  } else if (t < MR.far) {
    // And from in front: they've left them all behind, and haven't looked up.
    const k = seg(MR.past, MR.far);
    const o = eye(d0 + lerp(3.9, 3.6, k), lerp(1.7, 1.5, k), p.y - g0 + 1.2, 0.7);
    camAt(o.x, o.y, o.z, PX(d0 - 0.6, -0.4), up(0.5), PZ(d0 - 0.6, -0.4), 2, -0.01);
    key(2.8, '#dfeaff', 10);
  } else {
    // From behind them all: the caster, small, against the moon.
    const k = sm(seg(MR.far, MR.shut));
    const f = easeOut(seg(MR.shut, MR.end));
    // (Past the great, if there's one stood in the way.)
    const by = c.victims.length < 4 && c.victims.some((v) => v.big) ? 5 : 0;
    const o = eye(lerp(-7.4, -6.6, k) - 2.6 * f, lerp(0.7, 0.4, k) + by, lerp(1.7, 1.8, k) + 0.7 * f, 0.95);
    camAt(o.x, o.y, o.z, PX(12), g0 + lerp(4.2, 4.6, k), PZ(12), 6 + 5 * f, 0);
    key(2.2, '#dfeaff', 9);
  }
}
const lerpAngle = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
defineMove('moonread', 'Read by Moonlight', moonread, MR.end, 18, 8);
setBlast('moonread', 29);

// ---------------------------------------------------------------------------------------------------------------------
// The Abyssal Grimoire: The Unwritten.

const VOID = '#9a5cff';
const PALLID = '#e9d9ff';
const PIT = '#06020d';

const RECOILED: Partial<Stance> = { drop: 0.3, lean: -0.3, l: [0.35, 0.1, 0.8], lp: 1, r: [-0.2, 0.45, 0.45], rp: 1, rf: [-0.45, 0, -0.45], lf: [0.45, 0, 0.3], nod: 0.05, look: -0.35 };
const WAITED: Partial<Stance> = { drop: 0.06, lean: 0, r: [-0.38, -0.85, 0.08], l: [0.38, -0.85, 0.08], rf: [-0.3, 0, 0.08], lf: [0.3, 0, -0.08], nod: 0 };
/** (The book low, out in front of them: a head as big as theirs leaves no room for it any nearer.) */
const PATTED: Partial<Stance> = { ...WAITED, lean: 0.06, l: [0.14, -0.66, 0.7], lp: 1, r: [0.04, -0.42, 0.85], rp: 1, nod: 0.38 };

const UW = {
  go: 0.75, // out of the caster's hand by itself
  land: 1.35,
  reach: 1.65, // hands
  grab: 2.15,
  drag: 3.15, // under
  under: 3.85,
  shut: 4.35,
  eye: 4.95,
  spit: 6.05,
  back: 7.1,
  caught: 7.75,
  end: 8.7,
};

/**
 * The Unwritten. The book turns its own pages, faster and faster, and goes, out of the caster's hands; it comes down open
 * under everyone, and there's no paper in it, only dark, moving. Hands come up out of that, one for each, and take hold,
 * and take them in. It shuts. Quiet. An eye opens on the cover, and looks about; and shuts. Something doesn't agree with
 * it. It throws the lot of them back out at the sky, and comes back to hand, and is patted.
 */
function unwritten() {
  const s = stage();
  const { c, t, PX, PZ, eye, own, from, n, tick } = s;
  c.color = VOID;
  c.core = PALLID;
  bareHands();
  const R = 16;
  const AT = Math.min(from, -11.8);
  const y0 = level(1, PX, PZ);
  const top = (e: number) => y0 + 0.035 * R + pageAt(e, R);
  dark(t < UW.spit ? 0.66 * sm(seg(0, 0.7)) + 0.14 * seg(UW.shut, UW.eye) : 0.8 * (1 - sm(seg(UW.spit + 0.8, UW.end - 0.4))), PIT);
  if (t < UW.end - 0.06) apart();
  showAll();
  slow(t < UW.spit ? 0.03 : lerp(0.35, 0.8, seg(UW.spit + 0.3, UW.spit + 0.9)));
  if (on(0)) act('Idle', UW.end, true);

  // ---- The caster.
  const mine: Beat[] = [[0, READING], [0.3, READING], [UW.go - 0.15, { ...READING, lean: -0.12, nod: 0.1 }], [UW.go, RECOILED], [UW.land + 0.2, RECOILED], [UW.grab, WAITED], [UW.eye + 0.1, WAITED], [UW.eye + 0.4, { ...WAITED, tip: 0.18, nod: 0.05 }], [UW.spit - 0.05, { ...WAITED, tip: 0.18, nod: 0.05 }], [UW.spit + 0.06, { ...RECOILED, l: [0.5, 0.3, 0.45] }], [UW.back + 0.1, { ...RECOILED, l: [0.5, 0.3, 0.45] }], [UW.caught - 0.15, { ...PATTED, r: [-0.3, -0.5, 0.4], nod: -0.2 }], [UW.caught, { ...PATTED, drop: 0.2, r: [-0.3, -0.5, 0.4] }]];
  for (let i = 0; i < 3; i++) mine.push([UW.caught + 0.22 + 0.2 * i, PATTED], [UW.caught + 0.31 + 0.2 * i, { ...PATTED, r: [0.04, -0.14, 0.85] }]);
  mine.push([UW.end, PATTED]);
  pose(flow(t, mine));
  const d0 = lerp(from, AT, sm(seg(UW.go, UW.land + 0.2)));
  stand(PX(d0), PZ(d0));
  const p = st.p;

  // ---- The book.
  const shutK = easeIn(seg(UW.shut - 0.32, UW.shut));
  const retch = t > UW.eye + 0.75 && t < UW.spit ? 0.05 * Math.abs(Math.sin(t * 26)) * seg(UW.eye + 0.75, UW.spit) : 0;
  const open = t < UW.shut ? lerp(0.5, 1, easeOut(seg(UW.go + 0.1, UW.land))) * (1 - shutK) : t < UW.spit ? retch : easeOut(seg(UW.spit - 0.02, UW.spit + 0.1)) * (1 - sm(seg(UW.back - 0.1, UW.back + 0.2)));
  if (t < UW.go) inHand(26, own, 4 + turning(t * (1 + 4 * t), 3), easeOut(seg(0, 0.2)), 0.5 + 0.5 * seg(0, UW.go), VOID);
  else if (t < UW.back) {
    const b = greatBook(s, y0, seg(UW.go, UW.land), open, 4 + (t < UW.land ? turning(t, 5) : 0), t < UW.shut ? 0.7 : 0.3 + 0.7 * seg(UW.eye + 0.7, UW.spit), VOID, R * (1 + retch));
    if (t > UW.land) b.y = y0 + 0.035 * R;
  } else if (t < UW.caught) greatBook(s, y0, 1 - seg(UW.back, UW.caught), open, 4, 0.3, VOID, R);
  else inHand(26, own, 4, 0, 0.2, VOID, 1, 1);
  if (on(0.05)) sound('page', p.x, p.z);
  beats(0.1, UW.go, 7, () => sound('page', p.x, p.z), 0.6);
  if (on(UW.go)) {
    sound('cast_dark', p.x, p.z);
    sound('cast_whoosh', p.x, p.z);
    shake(0.4);
  }
  if (on(UW.land)) {
    crush(c.ax, c.az, 11);
    sound('slam', c.ax, c.az);
    sound('cast_dark', c.ax, c.az);
    shake(1);
    punch(0.6);
    for (let i = 0; i < 10; i++) dust(PX(Math.cos((i / 10) * TAU) * 8.5, Math.sin((i / 10) * TAU) * 11.5), PZ(Math.cos((i / 10) * TAU) * 8.5, Math.sin((i / 10) * TAU) * 11.5), 2.6, 3);
  }
  if (t > UW.land && t < UW.shut && tick(12)) {
    light(c.ax, y0 + 3, c.az, 5, 18, 0.12, VOID);
    const e = (rnd(n, 1) - 0.5) * 20;
    const d = (rnd(n, 2) - 0.5) * 14;
    card({ tile: 'smoke', x: PX(d, e), y: top(e) + 0.4, z: PZ(d, e), size: 2.6, grow: 1.8, life: 1, color: '#1a0c30', smoke: true, alpha: 0.7, vy: 1.4 });
  }

  // ---- Those on it, and the hands.
  const many = c.victims.length;
  const got = (i: number) => UW.grab + 0.06 * (i % 8);
  const spot = (i: number) => {
    const q = place(i, many > 1 ? 2 : 1.4, 1);
    return { d: Math.cos(q.a) * q.r, e: Math.sin(q.a) * q.r };
  };
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', UW.end, true);
    const q = spot(i);
    const s0 = v.u.def.scale;
    if (on(got(i))) {
      chip(v, 0.2);
      hitFx(vx(v), midY(v), vz(v), 1.8, VOID);
      sound('hit_heavy', vx(v), vz(v));
      shake(0.3);
    }
    if (!v.big && t < UW.spit) {
      const k = sm(seg(UW.go + 0.25, UW.land));
      const x = lerp(v.hx, PX(q.d, q.e), k);
      const z = lerp(v.hz, PZ(q.d, q.e), k);
      const lift = 2.6 * easeOut(seg(got(i) + 0.05, got(i) + 0.45)) + (0.35 * Math.sin(t * 11 + i * 2) * seg(got(i) + 0.3, got(i) + 0.5));
      const down = easeIn(seg(UW.drag + 0.05 * (i % 5), UW.under));
      hold(v, x, 0, z, false, 0, t > UW.under ? 0.001 : 1);
      const floor = t < UW.land ? ground(x, z) : Math.max(top(q.e), ground(x, z));
      v.y = lerp(ground(v.hx, v.hz), floor, k) + 2 * Math.sin(Math.PI * seg(UW.land - 0.35, UW.land + 0.12)) + lift - (lift + 3.4 * s0) * down;
      v.roll = 0.5 * Math.sin(t * 5 + i) * seg(got(i), got(i) + 0.3) * (1 - down);
      v.u.yaw = Math.atan2(p.x - x, p.z - z) + 0.6 * Math.sin(t * 3 + i * 2) * seg(UW.reach, UW.grab);
      const flap = Math.sin(t * 13 + i * 2);
      v.stance = t > got(i) + 0.05 ? flow(0, [[0, { lean: -0.1, r: [-0.7, 0.6 + 0.3 * flap, 0.2], l: [0.7, 0.6 - 0.3 * flap, 0.2], rf: [-0.25, -0.8, 0.3 * flap], lf: [0.25, -0.8, -0.3 * flap], hang: 1, nod: -0.3 }]]) : flow(t, [[0, WARY], [UW.land - 0.4, WARY], [UW.land - 0.15, THROWN], [UW.land + 0.3, { ...WARY, nod: 0.45 }], [UW.reach + 0.1, { ...WARY, nod: 0.45 }], [UW.grab, PANIC]]);
    }
    // A hand up out of the page by each, over them, and shut on them.
    if (t > UW.reach && t < UW.under + 0.12) {
      const at = UW.reach + 0.05 * (i % 8);
      const k = easeOut(seg(at, at + 0.35));
      const g = easeIn(seg(got(i) - 0.12, got(i)));
      const down = easeIn(seg(UW.drag + 0.05 * (i % 5), UW.under));
      const a = i * 2.4 + 0.8;
      const bx = PX(q.d + Math.cos(a) * 1.9, q.e + Math.sin(a) * 1.9);
      const bz = PZ(q.d + Math.cos(a) * 1.9, q.e + Math.sin(a) * 1.9);
      const by = top(q.e) - 0.6 - 2 * down;
      const tx = vx(v);
      const ty = (v.held ? v.y : v.u.y) + 1.15 * s0;
      const tz = vz(v);
      const hx = lerp(bx, tx, 0.25 + 0.75 * g);
      const hz = lerp(bz, tz, 0.25 + 0.75 * g);
      const hy = lerp(by, lerp(top(q.e) + 4.6, ty, g), k);
      const h = propTo(slot(i, 0, 20), 'claw', bx, by, bz, hx, hy, hz, 1.15 * Math.sqrt(s0), 1 - seg(UW.under - 0.05, UW.under + 0.12), VOID);
      h.h = 1.4 * (1 - g);
      h.nx = (tx - bx) * 0.6;
      h.ny = -1 + g;
      h.nz = (tz - bz) * 0.6;
      h.m = i % 2 ? 1 : -1;
      h.k = 0.4 + 0.6 * g;
      if (on(at)) {
        sound('cast_dark', bx, bz, 60, 0.7);
        card({ tile: 'puffRing', x: bx, y: top(q.e) + 0.15, z: bz, size: 1.2, grow: 3, life: 0.5, face: 'ground', color: VOID, hot: 0.3 });
      }
    }
  });
  if (on(UW.drag)) {
    sound('gather', c.ax, c.az);
    sound('rumble', c.ax, c.az);
    each((v) => chip(v, 0.15));
  }
  if (on(UW.under - 0.05)) {
    card({ tile: 'puffRing', x: c.ax, y: top(3) + 0.2, z: c.az, size: 5, grow: 3, life: 0.6, face: 'ground', color: VOID, hot: 0.4 });
    sound('poof', c.ax, c.az);
  }
  if (on(UW.shut)) {
    sound('slam', c.ax, c.az, 120);
    sound('drum', c.ax, c.az, 120);
    shake(1.3);
    punch(0.7);
    each((v) => chip(v, 0.12));
    shock(c.ax, c.az, 18, 0.5, 0, PALLID);
    for (let i = 0; i < 6; i++) dust(PX((i - 2.5) * 3, i % 2 ? 1.6 : -1.6), PZ((i - 2.5) * 3, i % 2 ? 1.6 : -1.6), 3, 4);
  }

  // ---- The eye. (On the cover that's toward us.)
  if (t > UW.eye - 0.05 && t < UW.spit - 0.03) {
    const k = easeOut(seg(UW.eye, UW.eye + 0.2)) * (1 - seg(UW.eye + 0.72, UW.eye + 0.85)) + 0.9 * seg(UW.spit - 0.2, UW.spit - 0.1);
    const roam = 0.25 * Math.sin((t - UW.eye) * 7);
    const e = prop(20, 'eye', PX(roam, -1.5), y0 + 6.6, PZ(roam, -1.5), 3.2, seg(UW.eye - 0.05, UW.eye + 0.05), VOID);
    e.h = Math.max(0.04, k);
  }
  if (on(UW.eye)) sound('shimmer', c.ax, c.az);
  if (on(UW.eye + 0.75)) sound('rumble', c.ax, c.az);
  if (t > UW.eye + 0.75 && t < UW.spit && tick(14)) shake(0.2 + 0.5 * seg(UW.eye + 0.75, UW.spit));

  // ---- And out.
  if (on(UW.spit)) {
    sound('explosion', c.ax, c.az, 140);
    sound('cast_dark', c.ax, c.az, 140);
    sound('finisher', c.ax, c.az, 140);
    impact(0.17);
    flash(0.4);
    shake(1.8);
    punch(1);
    lines(1);
    shock(c.ax, c.az, 36, 0.7, 0, PALLID);
    shock(c.ax, c.az, 26, 0.85, 0.07, VOID);
    card({ book: 'blast', x: c.ax, y: y0 + 4, z: c.az, size: 12, life: 0.7, color: VOID, hot: 0.4 });
    each((v, i) => {
      if (!v.big) {
        hold(v, PX(Math.cos(i * 2.4) * 1.4, Math.sin(i * 2.4) * 1.4), 0, PZ(Math.cos(i * 2.4) * 1.4, Math.sin(i * 2.4) * 1.4));
        v.y = y0 + 4 + (i % 3) * 1.2;
      }
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, VOID);
      fling(v, c.ax, c.az, 7 + 4 * rnd(i, 120), 15 + 6 * rnd(i, 121));
    });
  }
  if (t > UW.spit && t < UW.back + 0.1) {
    const k = 1 - seg(UW.spit + 0.45, UW.back + 0.1);
    for (let i = 0; i < 2; i++) {
      const v = prop(21 + i, 'veil', c.ax, y0 + 0.4, c.az, (i ? 2.4 : 5) * (0.5 + 0.5 * easeOut(seg(UW.spit, UW.spit + 0.15))) * (0.4 + 0.6 * k), k, i ? PALLID : VOID);
      v.h = 30;
    }
    // (And whatever else was in there.)
    for (let i = 0; i < 6; i++) {
      const u = seg(UW.spit + 0.04 * i, UW.spit + 1 + 0.04 * i);
      if (u <= 0 || u >= 1) continue;
      const a = i * 1.05 + u * 3;
      const r = 1 + 6 * u;
      const x = c.ax + Math.sin(a) * r;
      const z = c.az + Math.cos(a) * r;
      const y = y0 + 1.5 + 17 * easeOut(u);
      const q = propTo(i, 'soul', x, y, z, c.ax + Math.sin(a - 0.5) * r * 0.7, y - 3.2, c.az + Math.cos(a - 0.5) * r * 0.7, 1.9, Math.sin(Math.PI * u), VOID);
      q.h = 0.7;
      q.nx = Math.sin(a + 1.4);
      q.nz = Math.cos(a + 1.4);
    }
    light(c.ax, y0 + 5, c.az, 12 * k, 32, 0.08, VOID);
  }
  if (on(UW.back)) sound('cast_whoosh', c.ax, c.az);
  if (on(UW.caught)) {
    sound('block', p.x, p.z);
    shake(0.3);
  }
  for (let i = 0; i < 3; i++) if (on(UW.caught + 0.22 + 0.2 * i)) sound('tap', p.x, p.z);

  // ---- The shots.
  if (t < UW.go + 0.05) {
    const k = seg(0, UW.go);
    const o = eye(from + lerp(2.9, 2.3, k), lerp(-1.6, -1, k), 1.65, 1);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, -2, 0.05 * Math.sin(t * 9) * k);
    key(2.8, '#e6d8ff', 7);
  } else if (t < UW.reach + 0.05) {
    const k = sm(seg(UW.go + 0.05, UW.land + 0.1));
    const o = eye(lerp(from - 4, -18, k), lerp(-3, -8, k), lerp(3, 11, k), 2.4);
    camAt(o.x, o.y, o.z, PX(lerp(-2, 0.4, k)), y0 + 1.2, PZ(lerp(-2, 0.4, k)), 10, 0.02);
    key(2.6, '#e6d8ff', 28);
  } else if (t < UW.shut - 0.4) {
    // Down on the page with them.
    const k = seg(UW.reach, UW.shut - 0.4);
    const o = eye(lerp(-10.4, -9, k), lerp(-5, 1.5, k), 0, 0);
    camAt(o.x, top(3) + lerp(2.4, 3.2, k), o.z, c.ax, y0 + lerp(3.4, 2.4, k), c.az, 14, 0.04 * Math.sin(t * 2));
    key(2.6, '#e6d8ff', 18);
  } else if (t < UW.eye - 0.12) {
    // From behind the caster: shut.
    const k = seg(UW.shut - 0.4, UW.eye);
    const o = eye(AT - lerp(5, 4.4, k), lerp(-3, -2.7, k), 1.9, 1);
    camAt(o.x, o.y, o.z, PX(-1), y0 + 5.4, PZ(-1), 18, 0.02);
    key(2.4, '#e6d8ff', 11);
  } else if (t < UW.spit + 0.02) {
    // The cover; the eye.
    const k = sm(seg(UW.eye - 0.12, UW.spit));
    const o = eye(lerp(-4.4, -3.4, k), lerp(-17, -13, k), 4.4, 1.6);
    camAt(o.x, o.y, o.z, c.ax, y0 + 6.4, c.az, 6, -0.03);
    key(3, '#e6d8ff', 22);
  } else if (t < UW.back + 0.12) {
    const k = easeOut(seg(UW.spit, UW.back + 0.12));
    const o = eye(lerp(-17, -20, k), lerp(-8, -9.5, k), lerp(4.4, 5.4, k), 2);
    camAt(o.x, o.y, o.z, PX(-1), y0 + lerp(6, 7.4, k), PZ(-1), 18, 0.02);
    key(2.6, '#e6d8ff', 26);
  } else {
    const k = sm(seg(UW.back + 0.12, UW.end));
    const o = eye(AT + lerp(4.4, 2.8, k), lerp(-2.4, -1.4, k), lerp(1.9, 1.6, k), 1);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, 2, 0.03);
    key(2.8, '#e6d8ff', 7);
  }
}
defineMove('unwritten', 'The Unwritten', unwritten, UW.end, 18, 8);
setBlast('unwritten', 20);
