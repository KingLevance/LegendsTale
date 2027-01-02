/* Iron Remembers (Holdfast's special move; it's what it says over Drakmoor's gate). The ball's let fall, and every sword and
   helmet on the field wakes up. It takes them all: out of the grass, and out of the hands of whoever's there. Then it's sent
   up on its chain, up over the clouds, till it's as big as a house, and up there everybody it ever beat opens their eyes. And
   then it's hauled back down. (See moves.ts and moves8.ts for how a move reads, ironprops.ts for what's seen.) */
import {
  act, actOn, apart, aside, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd,
  seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand,
} from './cutaway';
import { see, shot } from './clearshot';
import { ballAt, EMBER, IRON_MOST } from './flailblows';
import { defineMove, setBlast, shock } from './moves';
import { isTrying } from './newlook';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const HOT = '#ff8a34';
const PALE = '#fff0c8';
const DUST = '#a89272';

export const IR = {
  drop: 0.55, // the ball, on the ground
  wake: 0.95, // everything iron hears it
  whirl: 1.95, // up, and round
  tear: 2.35, // out of their hands
  loft: 4.7, // and let go
  cloud: 5.7, // out over the top of the clouds
  eyes: 6.75, // everybody it remembers
  peak: 7.3,
  turn: 8.0, // the chain over their shoulder
  first: 8.45, // one pull
  yank: 9.0, // and another
  under: 9.5, // it's coming
  land: 10.7,
  rain: 11.75, // and everything it had, coming down after it
  call: 13.1, // back to hand
  end: 14.3,
};
/** How far off the middle of them is, at the least; how big it gets (its radius), and how high the clouds are. */
const OFF = 14;
const HOUSE = 7.5;
const CLOUDS = 78;

const EASY: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.4, 0.6], rt: [-0.2, 0.55, 0.8], l: [0.34, -0.78, 0.22], rf: [-0.34, 0, 0.1], lf: [0.34, 0, -0.1] };
const UPON: Partial<Stance> = { drop: 0.03, lean: -0.12, r: [-0.3, 0.6, 0.45], rt: [-0.1, 0.8, 0.5], l: [0.4, -0.5, 0.3], rf: [-0.36, 0, 0.1], lf: [0.36, 0, -0.15], nod: -0.1 };
const LET: Partial<Stance> = { drop: 0.24, lean: 0.3, r: [-0.3, -0.55, 0.62], rt: [-0.05, -0.25, 0.95], l: [0.42, -0.6, 0.1], rf: [-0.42, 0, 0.3], lf: [0.4, 0, -0.35], nod: 0.25 };
const LISTEN: Partial<Stance> = { ...LET, drop: 0.2, lean: 0.16, nod: 0.02, look: 0.3 };
const WOUND: Partial<Stance> = { drop: 0.34, lean: 0.22, twist: -0.7, r: [-0.5, -0.3, -0.1], rt: [-0.6, 0.2, -0.6], l: [0.3, -0.1, 0.65], rf: [-0.48, 0, -0.35], lf: [0.46, 0, 0.35] };
const WHIRL: Partial<Stance> = { drop: 0.2, lean: -0.12, r: [-0.16, 0.95, 0.1], rt: [0, 0.98, 0.1], l: [0.6, -0.25, 0.25], rf: [-0.5, 0, 0.12], lf: [0.5, 0, -0.12], nod: -0.2 };
const CROUCH: Partial<Stance> = { drop: 0.5, lean: 0.3, twist: -0.4, r: [-0.45, 0.1, 0.1], rt: [-0.5, 0.5, -0.5], l: [0.2, 0.2, 0.5], rf: [-0.52, 0, -0.3], lf: [0.52, 0, 0.35], nod: -0.3 };
const THROWN: Partial<Stance> = { drop: 0, lean: -0.36, r: [-0.14, 0.98, 0.16], rt: [0, 0.98, 0.2], l: [0.14, 0.95, 0.2], rf: [-0.42, 0, 0.05], lf: [0.42, 0, -0.2], nod: -0.6 };
/** (Their back to it now: the chain over the right shoulder, both hands on it.) */
const OVER: Partial<Stance> = { drop: 0.26, lean: 0.12, r: [-0.02, 0.12, 0.42], rt: [0.1, 0.75, -0.62], l: [-0.3, -0.05, 0.55], rf: [-0.4, 0, -0.45], lf: [0.4, 0, 0.45], nod: 0.05 };
const PULL: Partial<Stance> = { drop: 0.46, lean: 0.6, r: [0, -0.2, 0.75], rt: [0.1, 0.55, -0.82], l: [-0.22, -0.34, 0.72], rf: [-0.42, 0, -0.75], lf: [0.4, 0, 0.55], nod: -0.2 };
const HEAVE: Partial<Stance> = { drop: 0.66, lean: 1.02, r: [0.05, -0.52, 0.66], rt: [0.1, 0.35, -0.93], l: [-0.12, -0.66, 0.58], rf: [-0.44, 0, -0.95], lf: [0.42, 0, 0.62], nod: -0.5 };
const DONE: Partial<Stance> = { ...HEAVE, nod: 0.1 };
const RISEN: Partial<Stance> = { drop: 0.04, r: [-0.34, -0.72, 0.4], rt: [-0.15, -0.1, 0.98], l: [0.36, -0.84, 0.05], rf: [-0.32, 0, -0.08], lf: [0.32, 0, 0.12], nod: 0.12 };
const TUG: Partial<Stance> = { drop: 0.14, lean: -0.1, twist: 0.3, r: [-0.42, 0.1, 0.5], rt: [-0.1, 0.8, 0.5], l: [0.42, -0.6, 0.1], rf: [-0.4, 0, -0.1], lf: [0.4, 0, 0.1] };
const BODY: Beat[] = [
  [0, EASY], [IR.drop - 0.2, UPON], [IR.drop, LET], [IR.wake + 0.2, LET], [IR.wake + 0.6, LISTEN], [IR.whirl - 0.15, LISTEN], [IR.whirl + 0.1, WOUND], [IR.whirl + 0.45, WHIRL], [IR.loft - 0.35, WHIRL], [IR.loft - 0.12, CROUCH],
  [IR.loft + 0.12, THROWN], [IR.turn - 0.05, THROWN], [IR.turn, OVER, 'cut'], [IR.first - 0.08, OVER], [IR.first + 0.12, PULL], [IR.yank - 0.12, { ...OVER, drop: 0.3 }], [IR.yank + 0.14, HEAVE], [IR.land + 0.1, HEAVE], [IR.land + 0.5, DONE],
  [IR.rain + 0.1, DONE], [IR.rain + 0.8, RISEN], [IR.call - 0.1, RISEN], [IR.call + 0.12, TUG], [IR.end - 0.4, TUG], [IR.end, EASY],
];
/** Foes: their swords won't keep still; gone; holding on to the ground; looking up after it; and not wanting to look. */
const GRIPS: Partial<Stance> = { drop: 0.16, lean: 0.12, r: [-0.24, -0.2, 0.62], l: [-0.05, -0.2, 0.62], rf: [-0.42, 0, -0.2], lf: [0.42, 0, 0.2], nod: 0.32 };
const GONE: Partial<Stance> = { drop: 0.12, lean: -0.2, r: [-0.35, 0.72, 0.5], l: [0.45, 0.35, 0.5], rf: [-0.4, 0, -0.25], lf: [0.4, 0, 0.25], nod: -0.4 };
const DRAGGED: Partial<Stance> = { drop: 0.32, lean: -0.42, r: [-0.7, 0.05, 0.4], l: [0.7, 0.1, 0.35], rf: [-0.34, 0, 0.45], lf: [0.34, 0, 0.55], nod: 0.15 };
const AFTER: Partial<Stance> = { drop: 0.08, lean: -0.16, r: [-0.4, -0.72, 0.15], l: [0.4, -0.72, 0.15], rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.15], nod: -0.62 };
const UNDER: Partial<Stance>[] = [
  { drop: 0.4, lean: -0.25, r: [-0.3, 0.75, 0.4], l: [0.25, 0.8, 0.4], rf: [-0.5, 0, -0.2], lf: [0.5, 0, 0.2], nod: -0.3 },
  { drop: 0.5, lean: 0.35, r: [-0.05, 0.6, 0.35], l: [0.05, 0.6, 0.35], rf: [-0.4, 0, -0.35], lf: [0.4, 0, 0.3], nod: 0.5 },
  { drop: 0.18, lean: 0.2, twist: 0.9, r: [-0.6, 0.2, 0.4], l: [0.6, 0.3, -0.2], rf: [-0.4, 0, -0.5], lf: [0.4, 0, 0.5], nod: -0.2 },
];

function ironremembers() {
  const { c, t } = st;
  c.color = EMBER;
  c.core = PALE;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const f0 = c.victims[0];
  const far = f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0;
  const D = Math.max(OFF, far);
  const back = f0 ? D - far : 0;
  /** From the caster: `d` on, and `e` to their left. */
  const X = (d: number, e = 0) => c.px + sx * d + cz * e;
  const Z = (d: number, e = 0) => c.pz + cz * d - sx * e;
  const G = (d: number, e = 0) => ground(X(d, e), Z(d, e));
  if (c.mem[0] === undefined) c.mem.push(ground(c.px, c.pz), G(D));
  const [g0, gM] = c.mem;
  const [mx, mz] = [X(D), Z(D)];
  const n = Math.floor(t * 30);
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const over = t >= IR.cloud && t < IR.turn;

  slow(t > IR.land + 0.05 ? lerp(0.9, 0.03, seg(IR.land + 1.9, IR.land + 2.3)) : 0.02);
  if (t < IR.land) apart();
  if (t < IR.wake || (t >= IR.loft - 0.1 && t < IR.turn) || (t >= IR.rain && t < IR.call + 0.3)) aside();
  else showAll();
  const about = t < IR.turn ? 0 : 1 - sm(seg(IR.call - 0.1, IR.call + 0.35));
  stand(c.px, c.pz, c.yaw + Math.PI * about);
  if (on(0)) act('Idle', IR.end, true);
  // (Round with it, while it's going round.)
  const body = flow(t, BODY);
  const turns = sm(seg(IR.whirl + 0.3, IR.whirl + 0.7)) * (1 - sm(seg(IR.loft - 0.4, IR.loft - 0.2)));
  const ang = 3.2 + 3.4 * (t - IR.whirl) + 1.55 * Math.max(0, t - IR.whirl) ** 2;
  body.twist += 0.3 * turns * Math.sin(ang);
  body.tip += 0.12 * turns * Math.cos(ang);
  body.r = [body.r[0] + 0.14 * turns * Math.sin(ang), body.r[1], body.r[2] + 0.14 * turns * Math.cos(ang)];
  // (Over the shoulder, and not over the neck: the new ones have one of each.)
  if (isTrying() && t >= IR.turn) {
    const k = 1 - sm(seg(IR.rain + 0.1, IR.rain + 0.8));
    body.r = [body.r[0] - 0.1 * k, body.r[1], body.r[2]];
    body.rt = [body.rt[0] - 0.42 * k, body.rt[1], body.rt[2]];
  }
  pose(body);
  const p = st.p;
  const h = c.hand;
  const hand: [number, number, number] = h ? [p.x + h.x, p.y + h.y, p.z + h.z] : [p.x, p.y + 2.2, p.z];
  // (The chain's on the end of the haft. Hung from his hand it went by way of the back of his head.)
  const end: [number, number, number] = c.tip ? [p.x + c.tip.x, p.y + c.tip.y, p.z + c.tip.z] : hand;

  // --- The light going out of the day, and coming back.
  if (over) {
    const s = prop(1, 'emberdusk', X(0), g0, Z(0), 1, 1, EMBER);
    [s.nx, s.nz, s.m] = [sx * 0.75 + cz * 0.6, cz * 0.75 - sx * 0.6, 1];
    dark(0);
  } else dark(0.5 * seg(IR.wake, IR.whirl) * (1 - seg(IR.land, IR.land + 0.7)) + 0.24 * seg(IR.under, IR.land - 0.1) * (1 - seg(IR.land, IR.land + 0.3)), '#1d0f08');

  // --- Let fall.
  const [dx, dz] = [X(1.75, -0.35), Z(1.75, -0.35)];
  const dy = ground(dx, dz);
  if (t < IR.whirl + 0.05) {
    if (t > IR.drop - 0.3) {
      const k = easeIn(seg(IR.drop - 0.16, IR.drop));
      ballAt(lerp(X(0.9, -0.6), dx, k), lerp(g0 + 2.5, dy + 0.12, k), lerp(Z(0.9, -0.6), dz, k));
    }
    if (on(IR.drop)) {
      for (const s of ['slam', 'clang_big', 'bell']) sound(s, dx, dz, 140, 1);
      impact(0.08);
      shake(0.9);
      punch(0.6);
      crater(dx, dz, 1.6);
      shock(dx, dz, 26, 0.9, 0, PALE);
      sparks(dx, dy + 0.2, dz, 26, 8, { life: 0.7, size: 0.22, color: '#ffffff', fadeTo: HOT, gravity: 13, drag: 1 }, true);
      sparks(dx, dy + 0.2, dz, 14, 5, { life: 1, size: 1, grow: 2, color: DUST, alpha: 0.4, gravity: 1, drag: 2, glow: false }, true);
      light(dx, dy + 0.8, dz, 7, 16, 0.4, EMBER);
    }
    // (Three times it sounds, and each goes further.)
    for (const [i, a] of [IR.wake, IR.wake + 0.35, IR.wake + 0.7].entries()) if (on(a)) {
      sound('bell', dx, dz, 160, 0.5 + 0.2 * i);
      shock(dx, dz, 24 + 16 * i, 0.8, 0, EMBER);
      light(dx, dy + 0.6, dz, 4 + 2 * i, 12 + 6 * i, 0.35, EMBER);
      shake(0.25 + 0.12 * i);
    }
  }

  // --- Every bit of iron there is, on its way to it.
  const grown = sm(seg(IR.whirl + 0.3, IR.loft));
  const R = t < IR.loft ? lerp(0.32, 3, grown) : t < IR.cloud ? 3.4 : t < IR.call ? lerp(5.4, HOUSE, sm(seg(IR.cloud, IR.peak))) : HOUSE;
  const wide = lerp(1.6, 6.4, grown);
  const high = lerp(1.6, 8.6, grown);
  const wx = p.x + Math.sin(ang) * wide;
  const wz = p.z + Math.cos(ang) * wide;
  const wy = g0 + high + 0.5 * Math.sin(ang * 2);
  if (t >= IR.wake - 0.05 && t < IR.loft + 0.1) {
    const q = propTo(2, 'irontide', X(D * 0.55), g0, Z(D * 0.55), wx, wy, wz, 27, 1);
    // (It lies shaking; and once the ball's going round, up it comes.)
    q.h = 0.19 * seg(IR.wake, IR.whirl) + 0.79 * seg(IR.whirl + 0.1, IR.loft - 0.05);
    q.m = 0;
    if (t < IR.whirl && tick(9)) sound('block', X(D * 0.5), Z(D * 0.5), 140, 0.25 + 0.4 * seg(IR.wake, IR.whirl));
    if (t > IR.tear && tick(12)) sound(n % 3 ? 'block' : 'hit_heavy', wx, wz, 140, 0.45);
  }
  if (on(IR.whirl + 0.25)) sound('swing_heavy', p.x, p.z, 140, 1);
  if (t > IR.whirl + 0.4 && t < IR.loft && Math.floor(ang / TAU) !== Math.floor((ang - st.dt * (3.4 + 3.1 * (t - IR.whirl))) / TAU)) {
    sound('cast_whoosh', p.x, p.z, 140, 0.5 + 0.5 * grown);
    shake(0.2 + 0.4 * grown);
    shock(p.x, p.z, 14 + 14 * grown, 0.5, 0, PALE, 'puffRing');
  }
  if (t >= IR.whirl && t < IR.loft + 1) {
    // Round and round, and then straight up.
    const up1 = t >= IR.loft ? easeIn(seg(IR.loft, IR.cloud)) : 0;
    const loose = sm(seg(IR.loft, IR.loft + 0.35));
    const [bx, by, bz] = [lerp(wx, X(3), loose), wy + up1 * (CLOUDS + 14), lerp(wz, Z(3), loose)];
    ballAt(bx, by, bz, true);
    const q = prop(3, 'ironball', bx, by, bz, R, 1);
    [q.h, q.k] = [t < IR.loft ? 0.04 + 0.5 * grown : 0.56, ang * 0.8];
    [q.nx, q.ny, q.nz] = [0.3, 1, 0.2];
    const reach = propTo(4, 'ironchain', end[0], end[1], end[2], bx, by - 0.4 * R, bz, lerp(0.15, 0.42, Math.max(grown, 0)), 1);
    reach.h = t < IR.loft ? 0 : 0.6 * (1 - up1);
    [reach.nx, reach.ny, reach.nz] = [cz, 0, -sx];
    if (tick(24)) {
      card({ tile: 'light', x: bx, y: by, z: bz, size: R * 2.7, life: 0.2, color: EMBER, hot: 0.25, alpha: 0.35 });
      if (t > IR.tear) sparks(bx, by, bz, 6, 5 + R, { life: 0.45, size: 0.3, color: '#ffffff', fadeTo: HOT, gravity: 9, drag: 1.5 });
    }
    if (t > IR.loft && tick(30)) sparks(hand[0], hand[1] + 0.2, hand[2], 7, 6, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: HOT, gravity: 12, drag: 1.5 });
  }
  if (on(IR.loft)) {
    for (const s of ['dive', 'swing_heavy', 'boom']) sound(s, p.x, p.z, 160, 1);
    shake(1);
    punch(0.9);
    lines(0.7);
    shock(p.x, p.z, 24, 0.6, 0, DUST, 'puffRing');
  }
  if (t > IR.loft && t < IR.cloud && tick(16)) sound('block', p.x, p.z, 120, 0.7);

  // --- Up there.
  if (over) {
    const rise = easeOut(seg(IR.cloud, IR.peak));
    const by = g0 + CLOUDS + lerp(-HOUSE * 1.3, 15, rise) + 0.6 * Math.sin((t - IR.peak) * 1.2) * seg(IR.peak, IR.peak + 0.3);
    const [bx, bz] = [X(14), Z(14)];
    const s = prop(5, 'cloudsea', bx, g0 + CLOUDS, bz, 1, 1, EMBER);
    [s.nx, s.nz] = [sx * 0.75 + cz * 0.6, cz * 0.75 - sx * 0.6];
    [s.tx, s.tz] = [bx, bz];
    s.k = 0.5 * (1 - 0.6 * seg(IR.cloud + 0.3, IR.peak)) + 0.35 * seg(IR.eyes, IR.eyes + 0.5);
    s.h = 7.5 * easeOut(seg(IR.cloud - 0.1, IR.cloud + 0.4)) * (1 - 0.35 * seg(IR.eyes, IR.turn));
    const q = propTo(3, 'ironball', bx, by, bz, ...lensAt(X, Z, g0, t), R, 1 + 0.9 * seg(IR.eyes, IR.eyes + 0.8));
    [q.h, q.k, q.m] = [lerp(0.56, 1, seg(IR.cloud, IR.eyes)), 0.7 * easeOut(seg(IR.cloud, IR.turn)), 1.05 * seg(IR.eyes, IR.eyes + 0.75)];
    [q.nx, q.ny, q.nz] = [0.2, 1, 0.1];
    const down = propTo(4, 'ironchain', bx, by - R * 0.92, bz, bx - 2, g0 + CLOUDS - 30, bz, 0.62, 1);
    [down.h, down.nx, down.nz] = [1.2 * Math.sin(t * 1.6), cz, -sx];
    if (on(IR.cloud + 0.02)) {
      sound('cast_wind', bx, bz, 200, 1);
      shake(0.6);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        sparks(bx + Math.sin(a) * R, g0 + CLOUDS + 1, bz + Math.cos(a) * R, 2, 6, { life: 1.8, size: 3, grow: 2, color: '#e8a888', alpha: 0.3, gravity: 1.5, drag: 1.2, glow: false });
      }
    }
    // (There's still some coming.)
    if (t < IR.eyes && tick(20)) {
      const a = rnd(n, 1) * TAU;
      const u = prop(6 + (n % 5), 'irontake', bx + Math.sin(a) * (R + 1.5), by - R * (0.2 + rnd(n, 2)), bz + Math.cos(a) * (R + 1.5), 1.6, 1);
      [u.m, u.k] = [n % 2, t * 8];
      sound('block', bx, bz, 200, 0.4);
    }
    if (on(IR.eyes)) {
      sound('gather', bx, bz, 200, 1);
      sound('bell', bx, bz, 200, 0.9);
      flash(0.08);
    }
    if (on(IR.eyes + 0.4)) {
      sound('cast_dark', bx, bz, 200, 0.8);
      shake(0.5);
      light(bx, by, bz, 10, 60, 0.9, HOT);
    }
  }

  // --- Down again.
  const fall = easeIn(seg(IR.under - 0.1, IR.land));
  const dropAt = t < IR.under - 0.1 ? CLOUDS + 14 : lerp(58, HOUSE * 0.62, fall);
  // (What's in their hand's only the haft, while there's that on the end of it.)
  if (t >= IR.cloud && t < IR.call + 0.1) ballAt(p.x, p.y + 3, p.z, true);
  if (t >= IR.turn && t < IR.end) {
    const back1 = sm(seg(IR.call + 0.1, IR.call + 0.75));
    const by = t < IR.land ? gM + dropAt : gM + HOUSE * (0.62 - 0.12 * easeOut(seg(IR.land, IR.land + 0.4)));
    if (t < IR.call + 0.1 && t > IR.yank) {
      const q = propTo(3, 'ironball', mx, by, mz, X(D + 6), gM, Z(D + 6), HOUSE, 1 + 1.6 * seg(IR.under, IR.land - 0.2) * (1 - seg(IR.land + 0.1, IR.land + 1.2)));
      [q.h, q.k, q.m] = [1, 1.4 * fall + 0.9 * easeOut(seg(IR.land, IR.land + 0.6)), 1.05 * (1 - seg(IR.rain, IR.rain + 0.8))];
      [q.nx, q.nz] = [cz, -sx];
    }
    // The chain: over their shoulder and up, and each pull goes away up it.
    const taut = seg(IR.first, IR.first + 0.1);
    if (t < IR.call + 0.1) {
      const [hx, hy, hz] = [end[0], Math.max(end[1], g0 + 0.3), end[2]];
      const l = propTo(4, 'ironchain', hx, hy, hz, mx, by - (t < IR.land ? HOUSE * 0.9 : 0), mz, t < IR.land ? 0.34 : 0.3, 1);
      l.h = t < IR.land ? 3.4 * (1 - taut) : 5 * sm(seg(IR.land, IR.land + 0.5));
      // (Slack, it falls away to whichever side of him the haft is: straight down from the end of it, it went through the leg he has out behind.)
      const out = t < IR.land ? 0 : Math.max(-1, Math.min(1, ((end[0] - p.x) * cz - (end[2] - p.z) * sx) / 0.35)) * 0.55;
      [l.nx, l.ny, l.nz] = [cz * out, -Math.sqrt(1 - out * out), -sx * out];
      const w = t < IR.yank ? seg(IR.first, IR.first + 0.5) : seg(IR.yank, IR.yank + 0.4);
      [l.m, l.k] = [w > 0 && w < 1 ? -1.6 - 2 * w : 0, w];
    }
    if (t >= IR.call + 0.1) {
      // (Everything it had's let go of; what comes back's what went out.)
      const [x, z] = [lerp(mx, X(0.9, -0.7), back1), lerp(mz, Z(0.9, -0.7), back1)];
      const y = lerp(gM + 0.8, g0 + 0.6, back1) + 3 * Math.sin(back1 * Math.PI);
      if (back1 < 1) ballAt(x, y, z);
      if (back1 > 0 && back1 < 1 && tick(24)) card({ tile: 'light', x, y, z, size: 1.6, life: 0.2, color: EMBER, hot: 0.4, alpha: 0.6 });
    }
  }
  for (const [i, a] of [IR.first, IR.yank].entries()) if (on(a)) {
    for (const s of ['clang_big', 'swing_heavy', 'rumble']) sound(s, p.x, p.z, 160, 0.7 + 0.3 * i);
    shake(0.6 + 0.5 * i);
    punch(0.4 + 0.4 * i);
    lines(0.3 + 0.4 * i);
    shock(p.x, p.z, 10 + 6 * i, 0.5, 0, DUST, 'puffRing');
    sparks(X(-0.4), g0 + 0.2, Z(-0.4), 16, 5, { life: 0.8, size: 0.9, grow: 1.8, color: DUST, alpha: 0.45, gravity: 1, drag: 2, glow: false }, true);
  }
  if (on(IR.under)) sound('dive', mx, mz, 220, 1);
  if (t > IR.under && t < IR.land) {
    const by = gM + dropAt;
    if (tick(30)) {
      // It's burning, by the time you can see it.
      for (let i = 0; i < 3; i++) {
        const a = rnd(n * 3 + i, 11) * TAU;
        card({ tile: 'smoke', smoke: true, x: mx + Math.sin(a) * HOUSE * 0.8, y: by + 2, z: mz + Math.cos(a) * HOUSE * 0.8, size: 6, grow: 1.7, life: 0.7, color: i ? '#ff8f3c' : '#5c3a28', alpha: 0.5, vy: 22, rot: a });
      }
      sparks(mx, by - HOUSE * 0.7, mz, 10, 12, { life: 0.6, size: 0.6, color: '#ffffff', fadeTo: HOT, gravity: -20, drag: 0.8 });
      shake(0.15 + 0.5 * fall);
      light(mx, by - HOUSE, mz, 6, 40, 0.12, HOT);
    }
    if (tick(6)) sparks(mx + (rnd(n, 3) - 0.5) * 14, gM + 0.2, mz + (rnd(n, 4) - 0.5) * 14, 6, 3, { life: 0.8, size: 0.8, grow: 1.6, color: DUST, alpha: 0.4, gravity: -3, drag: 1, glow: false });
  }
  if (on(IR.land)) {
    frame(0.05, '#fff3dc');
    impact(0.18);
    flash(0.5);
    shake(2);
    punch(1);
    lines(1);
    for (const s of ['finisher', 'explosion', 'slam', 'clang_big', 'boom']) sound(s, mx, mz, 240, 1);
    crush(mx, mz, 10);
    crater(mx, mz, 11);
    shock(mx, mz, 46, 0.8, 0, PALE, 'shock');
    shock(mx, mz, 32, 0.7, 0.07, DUST, 'puffRing');
    shock(mx, mz, 60, 1.1, 0.12, EMBER);
    light(mx, gM + 4, mz, 16, 60, 0.9, HOT);
    p.iron = Math.min(IRON_MOST, p.iron + c.victims.length);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      sparks(mx + Math.sin(a) * HOUSE * 0.7, gM + 0.8, mz + Math.cos(a) * HOUSE * 0.7, 9, 19, { life: 1.2, size: 0.4, color: '#ffffff', fadeTo: HOT, gravity: 16, drag: 0.5 });
      card({ tile: 'smoke', smoke: true, x: mx + Math.sin(a) * HOUSE, y: gM + 1.6, z: mz + Math.cos(a) * HOUSE, size: 6.5, grow: 2.3, life: 1.9, color: i % 3 ? DUST : '#e08a48', alpha: 0.7, vx: Math.sin(a) * 11, vz: Math.cos(a) * 11, vy: 2, rot: a, spin: 0.3 });
    }
  }
  // Swords, coming down; and they stay where they've come down, till it calls.
  if (t >= IR.land) {
    const q = prop(2, 'irontide', mx, gM + HOUSE * 0.8, mz, 25, 1);
    [q.m, q.h, q.k] = [1, (t - IR.land) * 0.85, easeIn(seg(IR.call + 0.35, IR.end - 0.1))];
    if (t < IR.rain + 0.9 && tick(13)) sound(n % 2 ? 'block' : 'hit_heavy', X(D * rnd(n, 6)), Z(D * rnd(n, 6)), 160, 0.35);
  }
  if (on(IR.call)) {
    sound('swing_heavy', p.x, p.z, 140, 1);
    sound('cast_whoosh', p.x, p.z, 140, 0.8);
    for (let i = 0; i < 16; i++) card({ tile: 'smoke', smoke: true, x: mx + (rnd(i, 1) - 0.5) * HOUSE * 1.6, y: gM + rnd(i, 2) * HOUSE * 1.3, z: mz + (rnd(i, 3) - 0.5) * HOUSE * 1.6, size: 6, grow: 1.8, life: 1.3, color: i % 3 ? DUST : '#6b5a4c', alpha: 0.8, vy: -2, rot: rnd(i) * TAU });
    sparks(mx, gM + HOUSE * 0.6, mz, 40, 12, { life: 1.1, size: 0.4, color: '#ffffff', fadeTo: HOT, gravity: 12, drag: 0.8 });
  }
  if (on(IR.call + 0.75)) {
    sound('clang_big', p.x, p.z, 120, 0.7);
    shake(0.3);
    sparks(X(0.9, -0.7), g0 + 0.6, Z(0.9, -0.7), 14, 6, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: HOT, gravity: 10, drag: 1 });
  }

  // --- Whoever it's for.
  each((v: CutVictim, i) => {
    v.u.flash = Math.min(v.u.flash, 0.03);
    if (on(0)) actOn(v, 'Idle', IR.end, true);
    const late = 0.75 * rnd(i, 30);
    const torn = IR.tear + late;
    const [ox, oz] = [v.hx - c.px, v.hz - c.pz];
    const e = ox * cz - oz * sx;
    const d0 = ox * sx + oz * cz + back * sm(seg(IR.drop, IR.wake));
    // (Mail's iron, too.)
    const slid = 2.6 * easeIn(seg(IR.whirl + 0.6, IR.loft));
    const d = lerp(d0, D, 0.25 * seg(IR.loft, IR.turn)) - slid * (1 - sm(seg(IR.loft, IR.turn)));
    const [x, z] = [X(d, e), Z(d, e)];
    if (t < IR.land) {
      if (v.big) seize(v, x, ground(x, z), z);
      else hold(v, x, ground(x, z), z);
      v.u.yaw = c.yaw + Math.PI;
      v.bare = t >= torn;
      v.stance = flow(t, [
        [0, {}], [IR.wake + 0.2, {}], [IR.wake + 0.45, GRIPS], [torn - 0.06, GRIPS], [torn + 0.08, GONE], [torn + 0.5, GONE], [torn + 0.75, DRAGGED], [IR.loft, DRAGGED], [IR.loft + 0.5, AFTER], [IR.under + 0.2 + 0.4 * late, AFTER],
        [IR.under + 0.45 + 0.4 * late, UNDER[(v.u.uid + i) % UNDER.length]],
      ]);
      // (It won't keep still in their hands.)
      if (t > IR.wake + 0.3 && t < torn) v.stance.r = [v.stance.r[0] + 0.05 * Math.sin(t * 61 + i), v.stance.r[1] + 0.06 * Math.sin(t * 73 + i * 2), v.stance.r[2]];
      if (on(torn)) {
        chip(v, 0.1);
        const y = v.u.y + 1.5 * v.u.def.scale;
        card({ tile: 'spikes', x, y, z, size: 1.8 * v.u.def.scale, grow: 2, life: 0.18, color: PALE, hot: 1, rot: rnd(i) * TAU });
        sparks(x, y, z, 10, 6, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: HOT, gravity: 8, drag: 2, vy: 5 });
        sound('clang_big', x, z, 120, 0.5);
      }
      const u = seg(torn, torn + 0.55);
      if (u > 0 && u < 1 && i < 12) {
        const q = prop(12 + i, 'irontake', lerp(x, wx, easeIn(u)), lerp(v.u.y + 1.6 * v.u.def.scale, wy, easeIn(u)) + 1.6 * Math.sin(u * Math.PI), lerp(z, wz, easeIn(u)), 1.3 * v.u.def.scale);
        [q.m, q.k] = [0, t * 14 + i];
      }
      if (slid > 0.05 && t < IR.loft && tick(10) && i < 8) sparks(x - sx * 0.5, ground(x, z) + 0.1, z - cz * 0.5, 2, 2, { life: 0.6, size: 0.7, grow: 1.6, color: DUST, alpha: 0.4, gravity: 1, drag: 2, glow: false });
      return;
    }
    if (on(IR.land)) {
      v.stance = null;
      finish(v, 0.85);
      fling(v, mx - sx * 2, mz - cz * 2, 12 + 4 * rnd(i, 40), 7 + 3 * rnd(i, 41));
    }
    if (on(IR.call + 0.4)) v.bare = false;
  });

  // --- The lens.
  const top = Math.max(g0, gM);
  if (t < IR.wake + 0.45) {
    // It's let fall.
    const k = sm(seg(0, IR.wake + 0.45));
    shot(0, k, (q, s) => see(X(4.7 - 0.9 * q, s * (2.1 - 0.5 * q)), g0 + 0.75 - 0.1 * q, Z(4.7 - 0.9 * q, s * (2.1 - 0.5 * q)), X(0.6 + 0.5 * q), g0 + 1.35 - 0.6 * q, Z(0.6 + 0.5 * q), 4, 0.03));
    key(2.6, PALE, 9);
  } else if (t < IR.whirl + 0.15) {
    // Everything in the grass, shaking; and they can't think what's the matter with their swords.
    const k = seg(IR.wake + 0.45, IR.whirl + 0.15);
    shot(1, k, (q, s) => see(X(D - 6.4 + 0.7 * q, s * 2.4), gM + 0.75, Z(D - 6.4 + 0.7 * q, s * 2.4), X(D), gM + 1.15, Z(D), 2, 0.02));
    key(2.6, PALE, 14);
  } else if (t < IR.loft + 0.05) {
    // Round it goes, and there's more of it every time.
    const k = seg(IR.whirl + 0.15, IR.loft);
    shot(2, k, (q, s) => see(X(-4.4 - 4 * q, s * (4 + 2.6 * q)), g0 + 0.9 + 0.2 * q, Z(-4.4 - 4 * q, s * (4 + 2.6 * q)), X(2.2), g0 + lerp(1.9, 5.2, sm(q)), Z(2.2), 14 + 12 * q, 0.05));
    key(3, PALE, 24);
  } else if (t < IR.cloud) {
    // And up. (From under it.)
    const k = seg(IR.loft + 0.05, IR.cloud);
    camAt(X(-2.6 - 0.6 * k, 1.5), g0 + 0.8, Z(-2.6 - 0.6 * k, 1.5), X(1.6, 0.1), g0 + lerp(6, 11, easeOut(k)), Z(1.6, 0.1), 22, 0.06 * (1 - k));
    key(2.4, PALE, 12);
  } else if (t < IR.turn) {
    const [ex, ey, ez] = lensAt(X, Z, g0, t);
    const near = sm(seg(IR.eyes - 0.2, IR.turn));
    camAt(ex, ey, ez, X(14), g0 + CLOUDS + lerp(5, 14.5, sm(seg(IR.cloud, IR.peak))), Z(14), 14 - 8 * near, 0.05 * (1 - near));
    key(5, '#ffd9a8', 60);
  } else if (t < IR.under) {
    // Their back to all of it.
    const k = seg(IR.turn, IR.under);
    camAt(X(-3.9 + 0.35 * k, -1.5), g0 + 0.85, Z(-3.9 + 0.35 * k, -1.5), X(0.4, 0.15), g0 + 1.75 - 0.25 * k, Z(0.4, 0.15), 14, -0.04);
    key(2.8, PALE, 8);
  } else if (t < IR.land - 0.32) {
    // What they can see of it.
    const k = seg(IR.under, IR.land - 0.32);
    camAt(X(D + 10, 2), gM + 0.7, Z(D + 10, 2), X(D), gM + Math.max(4.6, dropAt * lerp(0.62, 0.4, k)), Z(D), 34, 0.05);
    key(3, '#ffb070', 14);
  } else if (t < IR.rain) {
    // As big as a house.
    const k = sm(seg(IR.land - 0.32, IR.rain));
    shot(6, k, (q, s) => see(X(D * 0.4 - 1.5 * q, s * (25 + 2.5 * q)), top + 3, Z(D * 0.4 - 1.5 * q, s * (25 + 2.5 * q)), X(D * 0.52), top + 5.2, Z(D * 0.52), 14, 0));
    key(3, PALE, 34);
  } else if (t < IR.call - 0.05) {
    // They haven't looked round.
    const k = sm(seg(IR.rain, IR.call));
    camAt(X(-5 - 0.8 * k, -1.9 + 0.5 * k), g0 + 1.15, Z(-5 - 0.8 * k, -1.9 + 0.5 * k), X(1.4), g0 + 2 + 0.3 * k, Z(1.4), 10, 0.02);
    key(2.6, PALE, 12);
  } else {
    const k = sm(seg(IR.call - 0.05, IR.end));
    shot(8, k, (q, s) => see(X(-5.6 - 0.6 * q, s * (3.6 + 0.6 * q)), g0 + 2.1, Z(-5.6 - 0.6 * q, s * (3.6 + 0.6 * q)), X(3.6), g0 + 1.7, Z(3.6), 8, 0));
    key(2.6, PALE, 14);
  }
}
/** Where the lens is, up over the clouds: a way off; and then right up to it. */
function lensAt(X: (d: number, e?: number) => number, Z: (d: number, e?: number) => number, g0: number, t: number): [number, number, number] {
  const near = sm(seg(IR.eyes - 0.15, IR.turn));
  const [d, e] = [lerp(-10, 0.8, near), lerp(-13, -3.4, near)];
  return [X(d, e), g0 + CLOUDS + lerp(5.5, 12, near), Z(d, e)];
}
defineMove('ironremembers', 'Iron Remembers', ironremembers, IR.end, 20, 8, 34);
setBlast('ironremembers', 32);
