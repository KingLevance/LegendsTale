/* Rend Reality, second telling. A cut drawn up the sky; the hands of whatever's on the other side come through and heave the
   world open on another; and when it's had what it wanted of those caught, they take hold of that one too, and tear it in
   two to let the caster home. (See moves.ts and spellcuts.ts for how a cut reads; props21.ts for the tear and the hands.) */
import { act, actOn, apart, blaze, bladeTip, bonus, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, X, Z } from './cutaway';
import type { CutVictim } from './cutaway';
import { defineMove, setBlast, shock, wham } from './moves';
import { BLOOD, BLOOD_CORE } from './moves7';
import { feedBlade, SLICES_PER_SOUL, SOULS_TAKEN } from './soulblade';
import { floor } from './spells';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
/** The pale blue of a soul: the one cold thing in all that red. */
const SOUL = '#a8dcff';
const DAY = '#fff0dc';

/** How high the black sun stands over the horizon, and how far across it is from its middle (radians). */
export const SUN = { high: 0.27, wide: 0.17 };

export const RR = {
  cut: 0.42, // drawn up from the ground
  split: 0.62, // and it goes on up, past the roofs
  reach: 1.2, // fingers, through it
  one: 1.8, // a heave
  two: 2.4, // and another
  in: 3.05, // after them
  there: 3.45,
  slam: 5.45, // the hands come down out of the sun, either side of them
  first: 6.05, // the first soul goes
  last: 9.35, // and the last is taken
  turn: 9.55, // the caster's back to it all
  claw: 9.95, // the hands sink into the sky behind them
  crack: 10.25,
  give: 10.75, // a heave
  rip: 11.15, // and it goes in two
  land: 11.72, // those caught come down out of it
  end: 13.5,
};

const COCKED: Partial<Stance> = { drop: 0.3, twist: -0.65, lean: 0.22, r: [-0.5, -0.72, -0.3], l: [0.45, -0.4, 0.5], rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.35], nod: -0.05, look: 0.4 };
const DRAWN: Partial<Stance> = { drop: 0.04, twist: 0.35, lean: -0.16, r: [-0.05, 0.92, 0.42], l: [0.6, -0.65, -0.25], rf: [-0.36, 0, 0.25], lf: [0.4, 0, -0.3], nod: -0.3 };
const WATCHED: Partial<Stance> = { drop: 0.08, twist: 0.1, r: [-0.55, -0.7, 0.2], l: [0.45, -0.8, 0.1], rf: [-0.36, 0, 0.1], lf: [0.36, 0, -0.12], nod: -0.25 };
const BRACED: Partial<Stance> = { drop: 0.22, lean: 0.3, twist: 0.1, r: [-0.5, -0.4, 0.5], l: [0.5, 0.25, 0.7], lp: 0.8, rf: [-0.5, 0, -0.4], lf: [0.45, 0, 0.4], nod: -0.2 };
const CALM: Partial<Stance> = { drop: 0.03, r: [-0.34, -0.9, 0.08], l: [0.34, -0.9, 0.08], rf: [-0.3, 0, 0.06], lf: [0.3, 0, -0.06], nod: 0.08 };
const BOWED: Partial<Stance> = { drop: 0.05, r: [-0.34, -0.9, 0.1], l: [0.3, -0.45, 0.42], lp: 0.4, rf: [-0.3, 0, 0.06], lf: [0.3, 0, -0.06], nod: 0.42 };
const LIFTED: Partial<Stance> = { drop: 0.05, r: [-0.34, -0.9, 0.05], l: [0.55, 0.25, 0.55], lp: 0.9, rf: [-0.32, 0, 0.08], lf: [0.32, 0, -0.08], nod: -0.12 };
const SHUT: Partial<Stance> = { drop: 0.12, lean: 0.1, r: [-0.45, -0.85, -0.05], l: [0.85, -0.35, 0.1], rf: [-0.4, 0, 0.1], lf: [0.4, 0, -0.1], nod: 0.1 };
const BODY: Beat[] = [[0, CALM], [0.2, COCKED], [RR.cut - 0.06, COCKED], [RR.cut + 0.1, DRAWN], [RR.split + 0.35, DRAWN], [RR.reach + 0.2, WATCHED], [RR.one, WATCHED], [RR.one + 0.25, BRACED], [RR.there - 0.02, BRACED], [RR.there, CALM, 'cut'], [RR.turn, BOWED, 'cut'], [RR.claw + 0.15, BOWED], [RR.crack + 0.2, LIFTED], [RR.rip - 0.04, LIFTED], [RR.rip + 0.12, SHUT], [RR.land + 0.5, SHUT], [RR.land + 1, CALM]];

const embers = (x: number, y: number, z: number, n: number, speed = 2.2) => sparks(x, y, z, n, speed, { life: 1.3, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -1.6, drag: 1.2 });

/**
 * Rend Reality (13.5 s). The caster cuts upward and the cut doesn't stop: it runs on up the sky. The colour goes out of
 * the world. Fingers come through it, each as long as a man; the hands take hold of either lip of it and heave, and heave
 * again, and it's open from the ground to over the roofs on a black sun, and everything loose goes in: those caught, off
 * their feet, and the caster after them. They come down on a still sea under that sun and lose their heads. The hands come
 * down out of the sun to either side of them, and one after another their souls are torn out and up into it; or, if it's
 * the Demon Sword that's in hand, it's held up and they go into that (and for a while after it hurls a slice at every
 * swing). The caster turns their back. Behind them the hands sink into the red sky itself, and rip the whole of it in two,
 * sun and all, with the daylight behind it; and those caught are dropped out of it, back where they were taken from.
 */
function riftrend() {
  const c = st.c;
  const t = st.t;
  c.color = t < RR.turn ? BLOOD : '#ffb8a4'; // (what lights the caster, too: daylight's behind this last sky)
  c.core = BLOOD_CORE;
  // The Demon Sword drinks them itself.
  const sword = c.blade === 'demonblade';
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  if (c.mem[0] === undefined) c.mem[0] = ground(c.px, c.pz);
  const g0 = c.mem[0];
  const away = t > RR.there && t < RR.turn;
  const back = t >= RR.turn;
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  // (The other world is far above this one, so nothing of this one shows there. It goes in two down here, though, with this
  // one behind it.)
  const RY = g0 + 140;
  slow(0.03);
  if (t > 0.3 && t < RR.rip) apart();
  blaze(t < RR.cut + 0.3 || (sword && away) ? 1 : 0.3);
  dark(t < RR.there ? 0.5 * sm(seg(0.2, RR.reach)) : t < RR.rip ? 0.8 : 0.8 * (1 - sm(seg(RR.rip, RR.rip + 0.5))), t < RR.there ? '#0a0406' : '#180206');
  drain(t < RR.there ? 0.85 * sm(seg(RR.cut, RR.split + 0.4)) : 0);
  // (The move never carries the caster anywhere: they come back to the very spot they left.)
  stand(c.px, c.pz, back && t < RR.land + 0.65 ? c.yaw + Math.PI * (1 - sm(seg(RR.land + 0.3, RR.land + 0.65))) : c.yaw, away ? RY - ground(c.px, c.pz) : 0);
  if (!(sword && t > RR.first - 0.5 && t < RR.turn)) pose(flow(t, BODY));
  const px = c.px;
  const pz = c.pz;

  const OFF = 11; // (how far off the middle of those caught is, over there)

  // --- The cut, and the tear.
  const D = Math.min(15, Math.max(10, Math.hypot(c.ax - px, c.az - pz) + 3.5)); // (how far ahead of the caster it is)
  const L = 11;
  const W = 6;
  const [ox, oz, oy] = [X(D), Z(D), g0 + 9.4];
  const heave = (a: number, b: number) => {
    const k = seg(a, b);
    return k * k * k * (k * (6 * k - 15) + 10);
  };
  const open = 0.035 * sm(seg(RR.reach - 0.1, RR.reach + 0.35)) + 0.3 * heave(RR.one, RR.one + 0.38) + 0.04 * sm(seg(RR.one + 0.38, RR.two)) + 0.62 * heave(RR.two, RR.two + 0.45);
  if (on(0.14)) sound('charge', px, pz, 80, 0.7);
  if (on(RR.cut)) {
    sound('swing_heavy', px, pz, 100, 1);
    sound('finisher', px, pz, 110, 0.8);
    frame(0.05, BLOOD_CORE);
    shake(0.5);
  }
  if (t > RR.cut && t < RR.there) {
    const grow = easeOut(seg(RR.cut, RR.split + 0.25));
    const pr = prop(3, 'rend', ox, oy, oz, L * Math.max(0.05, grow), sm(seg(RR.cut, RR.cut + 0.08)), BLOOD);
    // (It's drawn from the ground up.)
    pr.y = lerp(g0 + 0.5, oy, grow);
    Object.assign(pr, { ty: g0, tz: W, h: open, k: c.yaw, m: 1, nx: -sx, nz: -cz });
    light(ox - sx * 2, g0 + 4, oz - cz * 2, 6 + 22 * open, 26, 0.08, BLOOD);
    if (t < RR.split + 0.25) sparks(ox, pr.y + pr.r * 0.9, oz, 4, 5, { life: 0.6, size: 0.35, color: '#ffffff', fadeTo: BLOOD, gravity: 7, drag: 1 });
    // The hands: out of the dark behind it, round its lips.
    const hold1 = sm(seg(RR.reach, RR.reach + 0.45));
    if (t > RR.reach - 0.05)
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1; // (1: the caster's left)
        const late = sm(seg(RR.reach + 0.12 * j, RR.reach + 0.5 + 0.12 * j));
        const hy = g0 + (j ? 6.2 : 9.2) + 0.25 * Math.sin(t * 23 + j) * seg(RR.one, RR.one + 0.1) * (1 - seg(RR.two + 0.4, RR.there));
        // (How far the lip's been drawn back there: as in props21.ts.)
        const v = (hy - oy) / L;
        const lip = open * W * Math.pow(Math.max(0, 1 - v * v), 0.62);
        const deep = lerp(5, 0.75, late);
        const S = 5;
        const wx = X(D + deep, side * (lip - 0.75));
        const wz = Z(D + deep, side * (lip - 0.75));
        const h = propTo(5 + j, 'titanhand', X(D + deep + 12, side * (lip - 3)), hy - 3.5, Z(D + deep + 12, side * (lip - 3)), wx, hy, wz, S, 1, BLOOD);
        Object.assign(h, { h: lerp(0.12, 0.78, sm(seg(RR.reach + 0.35 + 0.12 * j, RR.one))), k: 0.3 + 0.7 * seg(RR.one, RR.two), m: -2 * side, nx: cz * side, ny: 0.12, nz: -sx * side });
        if (on(RR.reach + 0.45 + 0.12 * j)) {
          shake(0.45);
          sound('hit_heavy', ox, oz, 130, 0.9);
          embers(X(D - 0.5, side * lip), hy, Z(D - 0.5, side * lip), 26, 5);
        }
      }
    if (hold1 > 0 && t > RR.one) shake(0.12 + 0.35 * open);
    // Everything loose goes in.
    if (t > RR.one) {
      if (tick(40))
        for (let j = 0; j < 3; j++) {
          const n = Math.floor(t * 40) * 3 + j;
          const [e, d, y] = [(rnd(n, 1) - 0.5) * 20, D * (0.05 + 0.75 * rnd(n, 2)), 0.3 + 5 * rnd(n, 3)];
          const T = 0.5;
          const [fx, fz] = [X(d, e), Z(d, e)];
          const [tx, tz] = [X(D + 1, e * 0.08), Z(D + 1, e * 0.08)];
          card({ tile: j ? 'debris' : 'puff', smoke: !!j || undefined, x: fx, y: g0 + y, z: fz, size: j ? 0.3 + 0.5 * rnd(n, 4) : 1.6, life: T, vx: (tx - fx) / T, vy: (6 - y) / T, vz: (tz - fz) / T, spin: 6, color: j ? '#3a2a2a' : '#c8b8b8', alpha: j ? 1 : 0.3 });
        }
      // Pieces of the ground with it.
      for (let i = 0; i < 4; i++) {
        const t0 = RR.one + 0.1 + i * 0.28;
        const k = seg(t0, t0 + 0.95);
        if (k <= 0 || k >= 1) continue;
        const e0 = (i % 2 ? 1 : -1) * (3.5 + 1.6 * i);
        const d0 = D * 0.55 + i;
        const e = lerp(e0, 0, easeIn(k));
        const d = lerp(d0, D + 0.5, easeIn(k));
        const pr = prop(8 + i, 'island', X(d, e), g0 + 6 * sm(k) + 0.2, Z(d, e), 1.1 * (1 - 0.6 * easeIn(k)), 1, BLOOD);
        Object.assign(pr, { nx: Math.sin(k * 5 + i), ny: Math.cos(k * 5), nz: Math.sin(k * 3) * 0.5, m: i + k * 4, h: 0.3, k: 0.4 * k });
        if (on(t0)) floor('puffRing', X(d0, e0), Z(d0, e0), 1.5, 0.6, { grow: 2.4, smoke: true, color: '#6a5a55', alpha: 0.6 });
      }
    }
  }
  if (on(RR.reach)) sound('appear', px, pz, 100, 1);
  for (const [at, k] of [[RR.one, 0.8], [RR.two, 1.3]]) {
    if (!on(at + 0.08)) continue;
    shake(k);
    punch(0.5 * k);
    lines(0.7 * k);
    sound('rumble', ox, oz, 140, 1);
    sound(k > 1 ? 'portal_open' : 'slam', ox, oz, 140, 1);
    embers(ox, g0 + 6, oz, 40, 9);
    shock(ox, oz, 11 * k, 0.6, 0, BLOOD, 'shock');
    if (k > 1) {
      crush(ox, oz, 5);
      flash(0.4);
    }
  }

  // --- The other world.
  if (away) {
    const pr = prop(3, 'rend', px, RY, pz, 0, 1, BLOOD);
    const slam = t - RR.slam;
    Object.assign(pr, { m: 0, k: c.yaw, ty: RY, tx: X(11), tz: Z(11), r: slam > 0 && slam < 2.5 ? 2 + slam * 15 : 0, h: sword ? 0 : sm(seg(RR.first + 1, RR.last)) });
    // (Only the few brightest lights are drawn at a time: one, for all of them, from the lens's side of them.)
    if (sword && t > RR.last - 0.75) light(X(2.6, -1.6), RY + 2.6, Z(2.6, -1.6), 5, 9, 0.08, '#ffd8d0');
    else if (t > RR.there + 0.95) light(X(OFF - 6.5, 1.5), RY + 5.5, Z(OFF - 6.5, 1.5), 13, 26, 0.08, '#ffd0c4');
  }
  if (on(RR.there)) {
    flash(0.5);
    sound('explosion', px, pz, 120, 0.7);
    sound('cast_dark', px, pz, 120, 1);
  }

  // Those caught, stood about the water anyhow, some way off: lost, they start this way and that, stop, look round, start
  // again; one here and there goes down on the water. Then they're lifted off it one after another, their souls dragged
  // out of them, and drop where they hung.
  const n = Math.max(1, c.victims.length);
  const STEP = 0.6;
  /** Where one of them is at a turn of his panic (the `k`th), and which way he sets off. */
  const spot = (i: number, k: number) => {
    const a = i * 2.4 + 0.7;
    const r = i ? 2.1 * Math.sqrt(i) + 0.5 * rnd(i, 60) : 0;
    const w = 1.5 * rnd(i, 61 + k) * (k ? 1 : 0);
    const b2 = rnd(i, 80 + k) * TAU;
    const along = OFF + Math.cos(a) * r * 0.75 + Math.cos(b2) * w * 0.7 + (c.victims[i]?.big ? 4 : (c.victims[i]?.u.def.scale ?? 1) > 1.25 ? 3 : 0);
    const side = Math.sin(a) * r + Math.sin(b2) * w;
    return { x: X(along, side), z: Z(along, side) };
  };
  const cower = (i: number) => i % 4 === 2;
  const LAST = 3;
  const lands = (i: number) => RR.there + 0.42 + 0.3 * rnd(i, 59);
  const panic = (i: number) => {
    const t1 = lands(i) + 0.3;
    const k = Math.max(0, Math.min(LAST, Math.floor((t - t1) / STEP) + 1));
    const from = spot(i, Math.max(0, k - 1));
    const to = spot(i, k);
    const at = t1 + (k - 1) * STEP;
    const go = k ? sm(seg(at, at + 0.34)) : 1;
    return { k, at, go, x: lerp(from.x, to.x, go), z: lerp(from.z, to.z, go), way: Math.atan2(to.x - from.x, to.z - from.z) };
  };
  const leaves = (i: number) => RR.first + (i / n) * 1.2;
  // Where the souls go: into the sun (as far off as anything is), or the blade.
  const goal = sword ? bladeTip() : { x: X(34), y: RY + 1.5 + 34 * Math.tan(SUN.high), z: Z(34) };
  /** Where the soul of the `i`th is at a time: out of his chest, up over him, and away in a curve to what takes it. */
  const soulAt = (i: number, time: number) => {
    const p = panic(i);
    const t0 = leaves(i);
    const s = c.victims[i].u.def.scale;
    const k1 = time <= t0 + 0.2 ? 0 : Math.min(1, (time - t0 - 0.2) / 0.55);
    const k2 = Math.max(0, Math.min(1, (time - t0 - 0.75) / 1.35));
    const w = k2 * k2 * (1.4 - 0.4 * k2);
    const hx = p.x + Math.sin(time * 7 + i) * 0.12 * k1;
    const hy = RY + 0.55 + (1.5 + 1.7 * easeOut(k1)) * s;
    const hz = p.z + Math.cos(time * 6 + i) * 0.12 * k1;
    // (By way of a point off to one side and high, each its own, so they stream in from all round.)
    const mx = (hx + goal.x) / 2 + cz * (rnd(i, 95) - 0.5) * 9;
    const my = Math.max(hy, goal.y) + 1 + 2.5 * rnd(i, 96);
    const mz = (hz + goal.z) / 2 - sx * (rnd(i, 95) - 0.5) * 9;
    const u = 1 - w;
    return { x: u * u * hx + 2 * u * w * mx + w * w * goal.x, y: u * u * hy + 2 * u * w * my + w * w * goal.y, z: u * u * hz + 2 * u * w * mz + w * w * goal.z, k1, w };
  };
  // The hands, down out of the sun on either side of them; and as the souls go, the fingers close.
  if (away && t > RR.slam - 0.75) {
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1;
      const at = RR.slam + 0.09 * j;
      const k = easeIn(seg(at - 0.7, at));
      const rise = sm(seg(RR.first - 0.1, RR.last));
      const [d1, e1, y1] = [OFF + 4.5, side * 7.6, RY + 0.9 + 2 * rise];
      const [d0, e0, y0] = [44, side * 2, RY + 14];
      const [d, e] = [lerp(d0, d1, k), lerp(e0, e1, Math.sqrt(k))];
      const y = lerp(y0, y1, k * k) + 9 * k * (1 - k);
      const h = propTo(5 + j, 'titanhand', X(62, side * 3), RY + 18, Z(62, side * 3), X(d, e), y, Z(d, e), 7, sm(seg(at - 0.7, at - 0.5)), BLOOD);
      // (Spread to come down flat; then turned in and up, clawing at what's between them.)
      Object.assign(h, { h: lerp(lerp(0.5, 0.06, k), 0.55 + 0.12 * Math.sin(t * 5 + j), rise ? Math.min(1, rise * 2) : 0), k: 0.35 + 0.65 * rise, m: side, nx: -cz * side * rise, ny: lerp(-1, 0.15, sm(Math.min(1, rise * 1.6))), nz: sx * side * rise });
      if (on(at)) {
        shake(1.1);
        punch(0.6);
        sound('slam', X(d1, e1), Z(d1, e1), 150, 1);
        sound('explosion', X(d1, e1), Z(d1, e1), 150, 0.7);
        for (const size of [5, 9]) floor('shock', X(d1 - 2.5, e1), Z(d1 - 2.5, e1), size, 0.8, { y: RY + 0.08, color: BLOOD, grow: 2.2, hot: 0.8 });
        sparks(X(d1 - 2.5, e1), RY + 0.3, Z(d1 - 2.5, e1), 60, 11, { life: 0.9, size: 0.4, color: BLOOD_CORE, fadeTo: '#5a0a10', gravity: 20, drag: 0.6 });
        card({ tile: 'burst', x: X(d1 - 2.5, e1), y: RY + 1.2, z: Z(d1 - 2.5, e1), size: 6, grow: 1.7, life: 0.35, color: BLOOD, hot: 0.6 });
      }
    }
  }
  if (away || (t > RR.one && t < RR.there)) showAll();
  each((v: CutVictim, i) => {
    const t0 = leaves(i);
    const s = v.u.def.scale;
    const down = t0 + 0.8; // the thread snaps: he drops
    // (Even the great are brought here: it's another world, and they come back to where they stood.)
    const put = (x: number, y: number, z: number, spin = 0, scale = 1) => {
      hold(v, x, y, z, false, spin, scale);
      if (v.big) Object.assign(v, { held: true, flat: false, x, y, z });
    };
    if (t < RR.there) {
      // Dug in; dragged; and off their feet.
      const go = RR.one + 0.15 + 0.45 * rnd(i, 71);
      const off = go + 0.4;
      const drag = 1.3 * sm(seg(go, off));
      const k = easeIn(seg(off, off + 0.6));
      const [dx, dz] = [ox - v.hx, oz - v.hz];
      const dl = Math.hypot(dx, dz) || 1;
      const m = Math.min(1, (drag / dl) * (1 - k) + k);
      put(v.hx + dx * m, lerp(v.hy, g0 + 5.5, k) + 1.4 * Math.sin(k * 3.1) * (0.5 + rnd(i, 72)), v.hz + dz * m, k * (5 + 3 * rnd(i, 73)), 1 - 0.55 * k);
      if (t > RR.reach && t < off) v.u.yaw = Math.atan2(dx, dz);
      if (on(RR.reach + 0.1 + 0.2 * rnd(i, 74))) actOn(v, 'Dodge_Backward', 0.5, true);
      if (on(go)) actOn(v, 'Blocking', 0.4, true);
      if (on(off)) actOn(v, 'Jump_Idle', 1.2, true);
      return;
    }
    if (t >= RR.turn) {
      // Dropped out of it over where they were taken from.
      const at = RR.land + 0.22 * rnd(i, 75);
      if (t < at) {
        const k = seg(RR.rip + 0.1, at);
        put(v.hx, v.hy + 13 * (1 - k * k), v.hz, (1 - k) * (rnd(i, 76) - 0.5) * 3);
      }
      if (on(at)) {
        finish(v, 0.5);
        fling(v, px, pz, 1.5, 2.5, 0);
        shock(v.hx, v.hz, 4.5 * s, 0.45, 0, DAY, 'puffRing');
        sparks(v.hx, v.hy + 0.4, v.hz, 14, 6, { life: 0.6, size: 0.3, color: DAY, fadeTo: BLOOD, gravity: 12, drag: 1.4 });
        sound(i % 2 ? 'hit_heavy' : 'hit_2', v.hx, v.hz, 120, 0.8);
      }
      return;
    }
    const p = panic(i);
    const lit = lands(i);
    const low = cower(i) && p.k >= 2;
    if (t < lit) {
      const k = seg(RR.there, lit);
      put(p.x, RY + 11 * (1 - k * k), p.z, (1 - k) * (rnd(i, 76) - 0.5) * 5);
    } else if (t < t0) {
      put(p.x, RY, p.z);
      // Which way he faces: the way he runs, then snatching round; his head goes ahead of the rest of him.
      const beat = Math.floor((t - p.at) / 0.19);
      const turn = (rnd(i * 7 + p.k, 90 + beat) - 0.5) * 1.1;
      v.u.yaw = p.k ? p.way + (p.go < 1 || low ? 0 : turn) : c.yaw + Math.PI + (rnd(i, 58) - 0.5) * 2.4;
      v.look = p.go < 1 && p.k ? 0 : 1.05 * Math.sin((t - RR.there) * (8 + 3 * rnd(i, 57)) + i * 2);
      for (let k = 1; k <= LAST; k++) {
        const at = lit + 0.3 + (k - 1) * STEP;
        if (at >= t0) break;
        if (on(at)) {
          if (cower(i) && k === 2) actOn(v, 'Lie_Down', 0.45, true);
          else if (!low) actOn(v, k % 2 ? 'Running_A' : 'Running_B', 0.36, true);
          floor('ripples', p.x, p.z, 1.1 * s, 0.7, { y: RY + 0.06, color: BLOOD, grow: 2.4, hot: 0.7 });
        }
        if (on(at + 0.36) && !low && at + 0.36 < t0) actOn(v, ['Dodge_Backward', 'Blocking', 'Hit_A', 'Hit_B'][Math.floor(rnd(i * 5 + k, 56) * 4)], 0.3, true);
      }
    } else {
      // Lifted by the chest, head thrown back, arms hanging; then let drop.
      const lift = 0.9 * sm(seg(t0, t0 + 0.4)) * (1 - easeIn(seg(down, down + 0.22)));
      put(p.x, RY + lift, p.z, -0.4 * sm(seg(t0, t0 + 0.35)) * (1 - seg(down, down + 0.2)));
      v.u.yaw = Math.atan2((sword ? px : X(34)) - p.x, (sword ? pz : Z(34)) - p.z);
    }
    if (on(lit)) {
      actOn(v, 'Jump_Land', 0.3, true);
      floor('ripples', p.x, p.z, 2 * s, 1, { y: RY + 0.06, color: BLOOD, grow: 3, hot: 0.9 });
      sparks(p.x, RY + 0.2, p.z, 14, 6, { life: 0.5, size: 0.28, color: BLOOD_CORE, fadeTo: '#5a0a10', gravity: 16, drag: 0.8 });
      sound('hit_1', p.x, p.z, 110, 0.6);
    }
    if (on(t0)) {
      actOn(v, 'Jump_Idle', 0.9, true);
      card({ tile: 'flare', x: p.x, y: RY + 1.2 * s, z: p.z, size: 2.6 * s, life: 0.35, hot: 1, color: SOUL });
      sparks(p.x, RY + 1.2 * s, p.z, 14, 4, { life: 0.6, size: 0.2, color: '#ffffff', fadeTo: SOUL, gravity: -3, drag: 1.5 });
      sound('cast_dark', p.x, p.z, 120, 0.5);
    }
    if (on(down)) {
      // (What the sword does to them over and above the spell.)
      if (sword) bonus(v, 0.4);
      chip(v, 0.5);
      actOn(v, 'Death_A', 0.7, true);
      floor('ripples', p.x, p.z, 1.8 * s, 1, { y: RY + 0.06, color: BLOOD, grow: 2.8, hot: 0.9 });
      sound('poof', p.x, p.z, 120, 0.6);
    }
    // His soul.
    if (t > t0 + 0.2 && t < t0 + 2.1) {
      const h = soulAt(i, t);
      const tail = h.w > 0.03 ? soulAt(i, t - 0.17) : { x: p.x, y: RY + 1.1 * s, z: p.z };
      const near = 1 - 0.6 * easeIn(h.w);
      const pr = propTo(12 + i, 'soul', h.x, h.y, h.z, tail.x, tail.y, tail.z, 1.75 * s * near, sm(seg(t0 + 0.2, t0 + 0.45)), SOUL);
      pr.h = Math.min(1, 0.25 * h.k1 + h.w * 1.6);
      // (Looking back at what it was, or the lens's way.)
      pr.nx = c.shot.x + Math.sin(c.shot.yaw) * c.shot.d - h.x;
      pr.nz = c.shot.z + Math.cos(c.shot.yaw) * c.shot.d - h.z;
      if (!i) light(h.x, h.y, h.z, 2.4, 6, 0.06, SOUL);
      if (h.w > 0.02) sparks(h.x, h.y, h.z, 2, 0.8, { life: 0.8, size: 0.34, color: '#ffffff', fadeTo: SOUL, drag: 1 });
    }
    if (on(t0 + 2.1)) {
      if (sword) {
        shake(0.2);
        card({ tile: 'shock', x: goal.x, y: goal.y, z: goal.z, size: 1.2, grow: 2.6, life: 0.25, face: 'camera', color: BLOOD, hot: 1 });
        sparks(goal.x, goal.y, goal.z, 10, 6, { life: 0.35, size: 0.2, color: BLOOD_CORE, fadeTo: BLOOD, drag: 3 });
      } else {
        shake(0.15);
        card({ tile: 'flare', x: goal.x, y: goal.y, z: goal.z, size: 9, life: 0.3, hot: 0.9, color: BLOOD_CORE });
      }
      sound('shimmer', goal.x, goal.z, 130, 0.4);
    }
  });

  // With the Demon Sword: held up, for what's coming to it; and at the last of them it blazes.
  if (sword) {
    if (on(RR.first - 0.45)) {
      act('Spellcast_Raise', RR.turn - RR.first + 0.45, true);
      sound('charge', px, pz, 110, 1);
    }
    if (t > RR.first && t < RR.turn) {
      const tip = bladeTip();
      const full = seg(RR.first + 1.3, RR.last);
      card({ tile: 'flare', x: tip.x, y: tip.y, z: tip.z, size: 0.8 + 1.8 * full, life: 0.06, hot: 1, color: BLOOD_CORE });
      light(tip.x, tip.y, tip.z, 2 + 5 * full, 12, 0.08, BLOOD);
    }
    if (on(RR.last - 0.05) && c.victims.length) {
      const tip = bladeTip();
      wham(0.7, BLOOD_CORE);
      sparks(tip.x, tip.y, tip.z, 50, 11, { life: 0.8, size: 0.3, color: BLOOD_CORE, fadeTo: BLOOD, drag: 2 });
      card({ tile: 'shock', x: tip.x, y: tip.y, z: tip.z, size: 2, grow: 5, life: 0.45, face: 'camera', color: BLOOD, hot: 1 });
      sound('finisher', px, pz, 130, 0.9);
      // From here each swing hurls a slice, so many for each soul (see hurlSlice in sim.ts), on top of any still in it.
      st.p.slices += SLICES_PER_SOUL * c.victims.length;
      feedBlade(st.p, SOULS_TAKEN * c.victims.length);
    }
  }

  // --- And that one's torn too: the whole of the picture behind the caster, from the sun out.
  if (back) {
    const wide = 0.035 * sm(seg(RR.crack, RR.give)) + 0.17 * heave(RR.give, RR.give + 0.25) + 1.5 * heave(RR.rip - 0.03, RR.rip + 0.42);
    const F = 3.4; // (how far behind the caster it hangs)
    const oh = g0 + 1.2 + (F + 2.8) * Math.tan(SUN.high);
    if (t < RR.rip + 0.5) {
      const pr = prop(3, 'rend', X(F), oh, Z(F), lerp(0.05, 14, easeIn(seg(RR.crack, RR.give + 0.15))), 1, BLOOD);
      Object.assign(pr, { ty: g0, tz: 4.6, h: t < RR.crack ? 0 : wide, k: c.yaw, m: 2, nx: -sx, nz: -cz });
      for (let j = 0; j < 2; j++) {
        const side = j ? 1 : -1;
        const reach = sm(seg(RR.turn + 0.15 + 0.08 * j, RR.claw + 0.1 * j));
        const e = side * (lerp(6.5, 1.35, reach) + wide * 4.6);
        const y = oh + (j ? 1.1 : 0.45) + 0.05 * Math.sin(t * 27 + j * 2) * seg(RR.crack, RR.give);
        const h = propTo(5 + j, 'titanhand', X(F - 0.9, e + side * 12), y + 4.2, Z(F - 0.9, e + side * 12), X(F - 0.42, e), y, Z(F - 0.42, e), 2.1, 1, BLOOD);
        Object.assign(h, { h: lerp(0.15, 0.85, sm(seg(RR.claw - 0.1, RR.crack + 0.05))), k: seg(RR.claw, RR.give), m: 2 * side, nx: sx, ny: 0, nz: cz });
        if (on(RR.claw + 0.1 * j)) {
          shake(0.5);
          sound('hit_heavy', px, pz, 120, 1);
          sparks(X(F - 0.3, e - side), y, Z(F - 0.3, e - side), 24, 4, { life: 0.5, size: 0.16, color: '#ffffff', fadeTo: BLOOD_CORE, gravity: 5, drag: 1.5 });
        }
      }
    }
    if (t > RR.crack && t < RR.rip) shake(0.08 + 0.3 * seg(RR.crack, RR.rip));
    if (on(RR.crack)) sound('charge', px, pz, 130, 1);
    if (on(RR.give + 0.06)) {
      shake(0.9);
      punch(0.4);
      sound('rumble', px, pz, 140, 1);
      sound('thunder', px, pz, 140, 0.8);
    }
    if (on(RR.rip + 0.08)) {
      flash(0.45);
      lines(1);
      punch(1);
      sound('explosion', px, pz, 150, 1);
      sound('portal_open', px, pz, 150, 1);
      sound('finisher', px, pz, 150, 1);
      for (let i = 0; i < 26; i++) {
        // (Scraps of it, going to ash.)
        const e = (rnd(i, 21) - 0.5) * 9;
        card({ tile: 'debris', x: X(F - 0.5, e), y: g0 + 0.8 + 5 * rnd(i, 22), z: Z(F - 0.5, e), size: 0.25 + 0.4 * rnd(i, 23), life: 1 + rnd(i, 24), vx: cz * e * 0.9 - sx * 2, vy: 1.5 * rnd(i, 25), vz: -sx * e * 0.9 - cz * 2, spin: 5, color: i % 3 ? '#4a0a10' : '#ff5a40', smoke: i % 3 ? true : undefined });
      }
    }
    if (on(RR.land + 0.04)) {
      wham(1.1, BLOOD_CORE);
      sound('slam', X(8), Z(8), 150, 1);
      sound('explosion', X(8), Z(8), 150, 1);
      // The scar it leaves, straight on from where they stand.
      for (let i = 0; i < 4; i++) {
        const d = 5.5 + i * 3.1;
        crater(X(d, (rnd(i, 31) - 0.5) * 1.5), Z(d, (rnd(i, 31) - 0.5) * 1.5), 2.1 + 0.8 * rnd(i, 32));
        crush(X(d), Z(d), 3.4);
        shock(X(d), Z(d), 8, 0.55, i * 0.05, i % 2 ? BLOOD : DAY, 'shock');
        card({ tile: 'column', x: X(d), y: g0 + 2.6, z: Z(d), size: 6, stretch: 0.4, life: 0.5, delay: i * 0.05, face: 'yaw', yaw: c.yaw, color: BLOOD, hot: 0.8 });
      }
    }
  }

  // --- The lens.
  if (t < RR.split) {
    // On the caster as they draw it: from in front, low; the cut goes up past the lens.
    const k = sm(seg(0, RR.split));
    camAt(X(3.7 - 0.5 * k, -1.7), g0 + 0.75, Z(3.7 - 0.5 * k, -1.7), px, up(0.62 + 0.12 * k), pz, 2, -0.08);
    key(4, '#ffd8dc', 9);
  } else if (t < RR.in) {
    // Behind them, on the ground, looking up at the height of it.
    const k = seg(RR.split, RR.in);
    camAt(X(-3.6 + 1.6 * k, 2.4 + 0.4 * k), g0 + 0.8, Z(-3.6 + 1.6 * k, 2.4 + 0.4 * k), X(D, 0.3), g0 + lerp(6.8, 7.4, k), Z(D, 0.3), 14 + 6 * k, 0.03 * Math.sin(t * 3));
    key(3.5, '#ffe4e4', 9);
  } else if (t < RR.there) {
    const k = easeIn(seg(RR.in, RR.there));
    camAt(lerp(X(-2, 2.8), X(D - 0.6), k), lerp(g0 + 0.8, g0 + 5.4, k), lerp(Z(-2, 2.8), Z(D - 0.6), k), X(D + 8), g0 + lerp(10, 7.6, k), Z(D + 8), 20 + 12 * k, 0.12 * k);
    lines(0.9 * k);
  } else if (t < RR.there + 0.95) {
    // How small they are under it.
    const k = easeOut(seg(RR.there, RR.there + 0.95));
    camAt(X(-7.5 + 2 * k, 2.6 - 0.6 * k), RY + 1.5, Z(-7.5 + 2 * k, 2.6 - 0.6 * k), X(12), RY + 4.1, Z(12), 14, 0);
    key(3.5, '#ffc0b8', 9);
  } else if (t < RR.slam - 0.35) {
    // In close among them, never quite steady.
    const k = seg(RR.there + 0.95, RR.slam);
    const j = 0.08;
    camAt(X(OFF - 7.4 + 1.4 * k, 2.6 - 1.6 * k), RY + 1.45 + j * Math.sin(t * 13), Z(OFF - 7.4 + 1.4 * k, 2.6 - 1.6 * k), X(OFF, -0.2) + j * Math.sin(t * 9), RY + 1.75 + j * Math.sin(t * 11), Z(OFF, -0.2), 12, 0.03 * Math.sin(t * 2.3));
  } else if (!sword || t < RR.first) {
    if (t < RR.turn) {
      // Low at their backs, looking up past them: the hands on either side, and up into the sun.
      const k = sm(seg(RR.slam - 0.35, RR.last));
      camAt(X(OFF - 8.8 + 1.6 * k, -1.8 + 1.4 * k), RY + 1 + 0.5 * k, Z(OFF - 8.8 + 1.6 * k, -1.8 + 1.4 * k), X(OFF + 3), RY + lerp(3.4, 4.2, k), Z(OFF + 3), 20, 0.02);
    }
  } else if (t < RR.last - 0.75) {
    // Over their shoulder, past the raised sword, at them: the souls come out of them and down the lens into the blade.
    const k = sm(seg(RR.first, RR.last - 0.75));
    camAt(X(-3.4 + 0.4 * k, 2 - 0.3 * k), RY + 1.4 - 0.3 * k, Z(-3.4 + 0.4 * k, 2 - 0.3 * k), X(OFF - 2, 0.6), RY + 3.2, Z(OFF - 2, 0.6), 12, 0.02);
    key(4, '#ffc4c8', 8);
  } else if (t < RR.turn) {
    // And before the caster, low and close: the last of them go into the blade, and it blazes.
    const k = sm(seg(RR.last - 0.75, RR.turn));
    camAt(X(3.7 - 0.7 * k, -1.7 + 0.6 * k), RY + 0.8, Z(3.7 - 0.7 * k, -1.7 + 0.6 * k), px, RY + 1.85, pz, 12, -0.03);
    key(4, '#ffc4c8', 9);
  }
  if (back) {
    // Their face, and the red sky over their shoulder; then back, and wide, as it goes.
    const k = easeOut(seg(RR.rip - 0.02, RR.land + 0.35));
    const push = 0.35 * sm(seg(RR.turn, RR.rip));
    camAt(X(lerp(-2.9 + push, -7, k), lerp(0.5, 1.8, k)), g0 + lerp(1.3, 2.4, k), Z(lerp(-2.9 + push, -7, k), lerp(0.5, 1.8, k)), X(lerp(3.4, 7, k), lerp(0.45, 0, k)), g0 + lerp(4.1, 1.9, k), Z(lerp(3.4, 7, k), lerp(0.45, 0, k)), lerp(4, 14, k), 0.02 * (1 - k));
    // (In front of them, not of what's behind them.)
    light(X(-2.6, 1.6), g0 + 2.6, Z(-2.6, 1.6), lerp(4.5, 1, k), 9, 0.08, '#ffe2d4');
  }
}
defineMove('riftrend', 'Rend Reality', riftrend, RR.end, 20, 8);
setBlast('riftrend', 18);
