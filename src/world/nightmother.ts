/* Nightmother: what Black Pyre turns into when Nest of Night is carried with it, and you say so in time (see duets.ts). The black
   sun that's come over the field was never a sun. (See blackpyre.ts, whose sky and ground these are; props32.ts for the eyes;
   props28.ts for the snakes.) */
import type { CutVictim } from './cutaway';
import { act, apart, bareHands, beats, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG, stage } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const VIOLET = '#9a3dff';
const PALE = '#f0d8ff';
const NIGHT = '#0a0316';
const BLACK = '#0d0616';

const N = {
  slit: 0.45, // the black of it draws in to a slit
  look: 0.95, // it looks down at them
  blink: 1.5,
  nest: 1.95, // and out of the burnt ground come its young
  up: 3.35, // and they look up: there's the rest of it
  bites: 4.1, // the young ones first
  rear: 5.0,
  strike: 5.45, // then it
  shut: 5.9, // dark
  eyes: 6.2, // and somebody's in here with them
  hers: 7.35,
  hit: 8.35,
  out: 10.1,
  end: 10.6,
};
/** Where Black Pyre has everything by now (see there): how far off the sun hangs, how high and how big. */
const MID = 13;
const RISE = 51;
const SUN = 10.6;
const YOUNG = 8;

const REACHING: Partial<Stance> = { drop: 0.15, lean: -0.2, twist: 0.12, r: [-0.2, 0.92, 0.35], l: [0.5, -0.6, -0.15], rf: [-0.45, 0, 0.25], lf: [0.45, 0, -0.3], nod: -0.5 };
const LETGO: Partial<Stance> = { drop: 0.02, lean: -0.06, r: [-0.42, -0.62, 0.3], l: [0.42, -0.72, 0.15], rp: -0.6, rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.1], nod: -0.45 };
const LOW: Partial<Stance> = { drop: 0.34, lean: 0.24, r: [-0.62, -0.7, 0.3], l: [0.62, -0.7, 0.3], rp: 0.9, lp: 0.9, rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.2], nod: 0.15 };
const CALLED: Partial<Stance> = { drop: 0.12, lean: -0.16, r: [-0.85, 0.42, 0.3], l: [0.85, 0.42, 0.3], rp: -0.6, lp: -0.6, rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.2], nod: -0.4 };
const BADE: Partial<Stance> = { drop: 0.3, lean: 0.22, twist: 0.3, r: [-0.1, -0.35, 0.92], l: [0.55, -0.5, -0.4], rp: 0.5, rf: [-0.4, 0, 0.5], lf: [0.45, 0, -0.4], nod: 0.05 };
const STOOD: Partial<Stance> = { drop: 0.05, lean: 0, r: [-0.36, -0.88, 0.06], l: [0.36, -0.88, 0.06], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.05 };

const embers = (x: number, y: number, z: number, n: number, spread: number, rise = 3) => sparks(x, y, z, n, 2.5, { life: 1.4, size: 0.2, color: PALE, fadeTo: VIOLET, gravity: -rise, drag: 0.8, spread });

/**
 * Nightmother (10.6 s, after 7.4 s of Black Pyre). The sun's over the field and they're going round it. The black of it draws in to a
 * slit; there are lids to it; it looks down at them, and blinks. Out of the ground that Black Pyre burnt come eight
 * snakes, round the caster, and every one of them's looking up. Then the rest of her comes down through the hole in the
 * sky. Her young have a bite each at what's hanging there. She rears back over them all; and that's the last anybody sees, for
 * they're inside. It's dark in there. Eyes open in it, two by two, and hers last of all. Outside, she's gone down into the ground head
 * first, all the length of her from the sky to the field, and black fire winds up her as she did.
 */
function nightmother() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = VIOLET;
  c.core = PALE;
  bareHands();
  const AT = Math.min(from, -9.5);
  const HIGH = g0 + RISE;
  const inside = t >= N.shut && t < N.hit;
  dark(t < N.out ? 0.94 : 0.85 * (1 - sm(seg(N.out, N.end - 0.04))), NIGHT);
  if (t < N.end - 0.06) apart();
  showAll();
  slow(t < N.hit ? 0.03 : lerp(0.08, 0.4, seg(N.out, N.end)));
  if (on(0)) act('Idle', N.end, true);

  // ---- The caster.
  const mine: Beat[] = [[0, REACHING], [0.3, REACHING], [0.95, LETGO], [N.nest - 0.1, LETGO], [N.nest + 0.05, LOW], [N.nest + 0.35, LOW], [N.nest + 0.95, CALLED], [N.strike - 0.25, CALLED], [N.strike, BADE], [N.hit + 0.6, BADE], [N.hit + 1.3, STOOD]];
  pose(flow(t, mine));
  stand(PX(AT), PZ(AT), c.yaw);
  const [mx, mz] = [PX(AT), PZ(AT)];

  // ---- Those caught. (The great as well: there's nobody she couldn't.)
  const put = (v: CutVictim, x: number, y: number, z: number, turn: number, size = 1) => {
    hold(v, x, y, z, true, turn, size);
    if (v.big) Object.assign(v, { held: true, flat: false, spin: 0, x, y: Math.max(y, ground(x, z)), z });
  };
  const lone = c.victims.length < 2;
  const hung = (i: number) => {
    const a = i * 2.4 + 0.35 * (t - N.nest);
    const r = lone || i === 0 ? 0 : 1.6 + 1.05 * Math.sqrt(i);
    return { x: PX(MID + Math.cos(a) * r, Math.sin(a) * r), y: g0 + 11 + 0.9 * Math.sin(i * 1.9) + 0.4 * Math.sin(t * 1.6 + i), z: PZ(MID + Math.cos(a) * r, Math.sin(a) * r) };
  };
  each((v, i) => {
    if (t >= N.hit) return;
    v.stance = { ...flow(0, [[0, HUNG]]) };
    if (inside) {
      // (A long way from anywhere.)
      const a = i * 2.4 + 0.2 * t;
      const r = lone || i === 0 ? 0 : 0.9 + 0.8 * Math.sqrt(i);
      return put(v, PX(MID + Math.cos(a) * r * 0.6, Math.cos(a) * r), g0 + 220 + Math.sin(a) * r * 0.8 - (v.big ? 1.6 : 0), PZ(MID + Math.cos(a) * r * 0.6, Math.cos(a) * r), 0.5 * t + i);
    }
    // Round the sun, slower, and stopped, once it looks; let fall; and hanging there.
    const slows = Math.min(t, N.look) - (0.5 * Math.min(t, N.look) ** 2) / N.look;
    const w = i * 2.4 + 0.5 + 1.5 * (2.4 + slows);
    const o = SUN * (1.75 + 0.22 * (i % 3));
    const h = hung(i);
    const drop = v.big ? sm(seg(0.1, N.nest - 0.1)) : easeIn(seg(N.blink + 0.1, N.nest + 0.5));
    const [x, y, z] = v.big ? [v.hx, v.hy, v.hz] : [PX(MID + Math.cos(w) * o, Math.sin(w) * o), HIGH + (Math.cos(w) * 0.8 - Math.sin(w) * 0.2) * o, PZ(MID + Math.cos(w) * o, Math.sin(w) * o)];
    if (v.big && drop <= 0) return hold(v, x, y, z);
    put(v, lerp(x, h.x, drop), lerp(y, h.y - (v.big ? 1.5 : 0), drop), lerp(z, h.z, drop), 2.2 + 0.3 * t);
  });
  const strike = (v: CutVictim, frac: number, size = 1.8) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, VIOLET);
  };

  // ---- The sky burnt open, the ground burnt black, and fire on it: as they were.
  const going = 1 - easeIn(seg(N.out, N.end - 0.03));
  if (!inside) {
    const s = prop(0, 'skyfire', PX(0), g0, PZ(0), 1, 1, VIOLET);
    s.tx = PX(48) - PX(-14);
    s.ty = 43;
    s.tz = PZ(48) - PZ(-14);
    if (t >= N.hit) {
      const e = eye(MID - 20, 32, 3);
      s.tx = PX(MID) - e.x;
      s.tz = PZ(MID) - e.z;
      s.ty = Math.hypot(s.tx, s.tz) * 0.3;
    }
    s.h = going;
    s.k = t < N.hit ? 1 : 1.2;
    s.m = t < N.hit ? 0.25 * seg(N.up, N.up + 0.8) : (1.1 + 0.9 * (1 - seg(N.hit, N.hit + 1))) * (1 - seg(N.out, N.out + 0.12));
    const a = prop(3, 'skyash', PX(-2), g0 - 1, PZ(-2), 17, 1 - seg(N.out, N.end - 0.03), VIOLET);
    a.h = 1;
    const b = prop(4, 'blackland', PX(4), g0, PZ(4), t < N.hit ? 27 : 42, 1 - seg(N.out, N.end - 0.03), VIOLET);
    b.h = 1;
    b.k = t < N.hit ? 1 : lerp(1.6, 0.7, seg(N.hit + 0.6, N.out));
    // (The fire lies down for them.)
    const low = t < N.hit ? 0.75 - 0.42 * sm(seg(N.nest - 0.2, N.nest + 0.4)) : 0.85 * easeOut(seg(N.hit + 0.1, N.hit + 1));
    const w = prop(5, 'wildfire', PX(MID), g0, PZ(MID), t < N.hit ? 21 : 26, t < N.hit ? 1 : 1 - seg(N.out, N.out + 0.12), VIOLET);
    w.h = low;
    w.k = t < N.hit ? 0.55 * (1 - seg(N.nest - 0.2, N.nest + 0.4)) : 0;
    w.m = t < N.hit ? 0 : 1;
    w.ny = t < N.hit ? 1 : 1.5;
  }

  // ---- It isn't a sun.
  const isEye = sm(seg(0.12, N.slit + 0.2));
  if (t < N.up + 0.1) {
    const s = prop(6, 'blacksun', PX(MID), HIGH, PZ(MID), SUN * (1 + 0.02 * Math.sin(t * 5)), 1 - seg(0.3, 0.62), VIOLET);
    s.h = 1.05;
    s.k = 1 - isEye;
    s.m = 0.2;
    // (Down at them, and then along to who called it.)
    const down = sm(seg(N.look - 0.22, N.look));
    const e = prop(1, 'greateye', PX(MID), HIGH, PZ(MID), SUN, seg(0.1, 0.35) * (1 - seg(N.up - 0.35, N.up)), VIOLET);
    e.h = isEye;
    e.k = (0.72 + 0.28 * sm(seg(N.look, N.look + 0.16))) * (1 - sm(seg(N.blink - 0.12, N.blink)) + sm(seg(N.blink + 0.07, N.blink + 0.26)));
    e.nx = 0.5 * down * (1 - 0.6 * seg(N.blink, N.blink + 0.1)) + 0.02 * Math.sin(t * 31);
    e.ny = -0.55 * down;
    light(PX(MID - 4), g0 + 21, PZ(MID - 4), 20, 70, 0.08, VIOLET);
  }
  if (on(0.12)) {
    sound('rumble', PX(MID), PZ(MID), 130, 1);
    sound('shimmer', PX(MID), PZ(MID), 130, 0.6);
  }
  if (on(N.slit)) {
    punch(0.7);
    shake(0.7);
    sound('blast_shadow', PX(MID), PZ(MID), 150, 0.8);
  }
  if (on(N.look)) {
    shake(0.35);
    sound('hit_heavy', PX(MID), PZ(MID), 130, 0.7);
  }
  if (on(N.blink)) sound('block', PX(MID), PZ(MID), 150, 0.8);

  // ---- Her young: a ring of them, up out of the burnt ground about the caster, and all looking the one way.
  for (let i = 0; i < YOUNG && t >= N.nest && t < N.end && !inside; i++) {
    const round = ((i >> 1) + 0.62) * (TAU / YOUNG) * 0.8 * (i % 2 ? -1 : 1);
    const r = 5.2 + 1.3 * rnd(i, 1);
    const [d, e] = [AT + Math.cos(round) * r, Math.sin(round) * r];
    const [x, z] = [PX(d, e), PZ(d, e)];
    const y = ground(x, z);
    const go = N.nest + 0.08 + 0.09 * ((i * 5) % YOUNG);
    const rise = easeOut(seg(go, go + 0.6));
    const off = seg(N.out - 0.5 + 0.04 * i, N.end - 0.1);
    const tall = 4.6 + 2 * ((i >> 1) / 3) + 1.1 * rnd(i, 2);
    const thick = 0.5 + 0.1 * rnd(i, 3);
    const hole = prop(16 + i, 'ink', x, y, z, 2.5 + thick * 1.6, 1 - off, VIOLET);
    Object.assign(hole, { k: easeOut(seg(go - 0.12, go + 0.14)), ty: 0, tx: 0, h: 0.4, m: i * 2.3 + 0.4, nx: 0, nz: 1, ny: 0 });
    // (One bite each: out as far as it takes, and back.)
    const bite = N.bites + 0.1 * i;
    const v = c.victims[i % Math.max(1, c.victims.length)];
    const out = v ? easeIn(seg(bite - 0.12, bite)) * (1 - sm(seg(bite + 0.12, bite + 0.5))) : 0;
    const back = sm(seg(bite - 0.42, bite - 0.14)) * (1 - seg(bite - 0.12, bite - 0.04));
    const sway = t * 1.7 + i * 2.1;
    const [hx, hy, hz] = [PX(d + 1.2 - 1.6 * back, e + 0.8 * Math.sin(sway)), y + tall * (1 + 0.05 * Math.sin(sway * 1.3)) + 0.8 * back, PZ(d + 1.2 - 1.6 * back, e + 0.8 * Math.sin(sway))];
    const [bx, by, bz] = v ? [vx(v), midY(v), vz(v)] : [hx, hy, hz];
    const long = Math.hypot(bx - hx, by - hy, bz - hz) || 1;
    const k = out * Math.max(0, 1 - (thick * 1.9) / long);
    const pr = propTo(8 + i, 'nightsnake', x, y - 1.2, z, lerp(x, lerp(hx, bx, k), sm(rise)), lerp(y - 1.6, lerp(hy, by, k), rise), lerp(z, lerp(hz, bz, k), sm(rise)), thick, 1, VIOLET);
    // Up at her, whatever else; and at the end, at the fire.
    const to = t < N.hit ? { x: PX(MID + 16), y: g0 + lerp(RISE, 34, seg(N.up, N.rear)), z: PZ(MID + 16) } : { x: PX(MID), y: g0 + 18, z: PZ(MID) };
    const at = Math.max(back, out);
    const [lx, ly, lz] = [lerp(to.x, bx, at) - hx, lerp(to.y, by, at) - hy, lerp(to.z, bz, at) - hz];
    const l = Math.hypot(lx, ly, lz) || 1;
    const look = sm(seg(go + 0.2, go + 0.7));
    pr.nx = lerp(0.2 * Math.sin(c.yaw), lx / l, look);
    pr.ny = lerp(1, ly / l, look);
    pr.nz = lerp(0.2 * Math.cos(c.yaw), lz / l, look);
    pr.h = lerp(0.5, tall * (1 - 0.35 * out), rise);
    pr.m = 0.12 + 0.06 * Math.sin(sway * 2) + 0.55 * seg(go + 0.1, go + 0.4) * (1 - seg(go + 0.8, go + 1.1)) + 0.9 * Math.max(back, seg(bite - 0.12, bite - 0.05)) * (1 - seg(bite - 0.02, bite + 0.03));
    pr.k = off;
    if (on(go)) {
      sparks(x, y + 0.4, z, 16, 9, { life: 0.8, size: 0.4, color: '#2a1040', fadeTo: '#0a0410', gravity: 14, drag: 0.8, glow: false });
      card({ tile: 'smoke', x, y: y + 0.8, z, size: 4, grow: 1.6, life: 1, color: BLACK, alpha: 0.6, smoke: true });
      light(x, y + 1.2, z, 5, 9, 0.5, VIOLET);
      shake(0.3);
      if (i % 2 === 0) sound('cast_whoosh', x, z, 90, 0.7);
    }
    if (v && on(bite)) {
      strike(v, 0.045, 2.2);
      card({ tile: 'cross', x: bx, y: by, z: bz, size: 4, grow: 1.35, life: 0.16, hot: 1, color: VIOLET, rot: rnd(i, 7) * 3 });
      sound(i % 2 ? 'hit_heavy' : 'block', bx, bz, 110, 0.6);
      shake(0.2);
    }
  }
  if (on(N.nest)) {
    shake(1);
    sound('rumble', mx, mz, 110, 1);
    sound('cast_dark', mx, mz, 110, 1);
    shock(mx, mz, 16, 0.7, 0, VIOLET);
  }
  if (t >= N.nest && t < N.strike) light(mx, g0 + 3.5, mz, 7, 16, 0.08, VIOLET);

  // ---- And the rest of her, down through the sky.
  if (t >= N.up && !inside && t < N.hit + 1.7) {
    const come = easeOut(seg(N.up, N.up + 1.25));
    const rear = sm(seg(N.rear - 0.1, N.strike));
    const down = easeIn(seg(N.strike, N.shut));
    const wave = Math.sin(t * 1.5);
    let [d, e, y] = [lerp(lerp(60, MID + 19, come), MID + 13, rear), lerp(lerp(-16, 5, come) + 1.6 * wave, 0, rear), g0 + lerp(lerp(80, 25, come) + 1.2 * Math.sin(t * 1.9), 42, rear)];
    // (She looks at them all the way.)
    let [fd, fe, fy] = [MID - d, -e, g0 + 10 - y];
    if (t >= N.strike) [d, e, y] = [lerp(MID + 13, MID + 1, down), 0, g0 + lerp(42, 17, down)];
    if (t >= N.strike) [fd, fe, fy] = [MID - d - 0.5, 0, g0 + 10 - y - 12 * down];
    if (t >= N.hit) [d, e, y, fd, fe, fy] = [MID, 0, g0 - 16, -0.18, 0, -1];
    const l = Math.hypot(fd, fe, fy) || 1;
    const [hd, he, hy] = t >= N.hit ? [MID + 16, 0, 135] : [95, -58, 104];
    const m = propTo(39, 'nightsnake', PX(hd, he), g0 + hy, PZ(hd, he), PX(d, e), y, PZ(d, e), t >= N.hit ? 8.5 : 12, 1, VIOLET);
    m.nx = PX(fd / l, fe / l) - PX(0);
    m.ny = fy / l;
    m.nz = PZ(fd / l, fe / l) - PZ(0);
    m.h = t >= N.hit ? 4 : 24;
    m.m = 0.1 + 0.28 * sm(seg(N.up + 0.9, N.up + 1.3)) + 0.75 * sm(seg(N.rear, N.strike));
    m.k = seg(N.hit + 0.45, N.hit + 1.65);
    if (t < N.hit) light(PX(MID + 4), g0 + 16, PZ(MID + 4), 26, 60, 0.08, VIOLET);
  }
  if (on(N.up)) {
    shake(1.2);
    lines(0.5);
    sound('thunder', PX(MID), PZ(MID), 160, 0.9);
    sound('dive', PX(MID), PZ(MID), 160, 1);
    sound('blast_shadow', PX(MID), PZ(MID), 160, 0.8);
  }
  if (t > N.up && t < N.up + 1.2 && tick(10)) shake(0.45);
  if (on(N.rear)) sound('charge', PX(MID), PZ(MID), 160, 1);
  if (on(N.strike)) {
    punch(1.2);
    lines(1);
    shake(1);
    sound('dive', PX(MID), PZ(MID), 160, 1);
    sound('swing_heavy', PX(MID), PZ(MID), 160, 1);
  }

  // ---- In there.
  if (on(N.shut)) {
    frame(0.12, '#000000');
    shake(1.4);
    each((v) => strike(v, 0.16, 0.1));
    sound('hit_heavy', mx, mz, 160, 1);
    sound('slam', mx, mz, 160, 1);
  }
  if (inside) {
    const [x, y, z] = [PX(MID), g0 + 220, PZ(MID)];
    prop(38, 'murk', PX(MID + 30), y, PZ(MID + 30), 1, 1, '#0b0414');
    // (Two by two; all shut at once as hers opens; and then all of them, and it's over.)
    const many = prop(2, 'manyeyes', PX(MID + 6), y, PZ(MID + 6), 17, 1, VIOLET);
    many.h = t < N.hers - 0.1 ? 8.5 * seg(N.eyes, N.hers - 0.25) : 20;
    many.k = seg(N.hers - 0.16, N.hers - 0.08) * (1 - seg(N.hit - 0.42, N.hit - 0.34));
    if (t > N.hers - 0.05) {
      const e = prop(1, 'greateye', PX(MID + 12), y + 0.8, PZ(MID + 12), 4 + 0.9 * easeIn(seg(N.hers, N.hit)), 1, VIOLET);
      e.h = 1;
      e.k = sm(seg(N.hers, N.hers + 0.22)) * (1 - 0.35 * sm(seg(N.hers + 0.35, N.hers + 0.6)));
      e.nx = 0.015 * Math.sin(t * 40);
      e.ny = 0;
    }
    light(x, y + 1.5, z, 5 + 9 * seg(N.hers, N.hers + 0.3), 16, 0.08, VIOLET);
    if (tick(10)) embers(x, y - 3, z, 1, 5, 1.5);
  }
  beats(N.eyes, N.hers - 0.25, YOUNG / (N.hers - 0.25 - N.eyes), () => sound('block', mx, mz, 160, 0.35));
  if (on(N.hers)) {
    shake(0.6);
    sound('hit_heavy', mx, mz, 160, 1);
  }
  if (on(N.hit - 0.38)) {
    lines(1);
    each((v) => strike(v, 0.12, 2.6));
    sound('hit_heavy', mx, mz, 160, 1);
  }

  // ---- And out of there.
  if (on(N.hit)) {
    frame(0.1, '#120022');
    impact(0.24);
    flash(1);
    punch(1.8);
    shake(2);
    crush(PX(MID), PZ(MID), 15);
    crater(PX(MID), PZ(MID), 9);
    shock(PX(MID), PZ(MID), 80, 1.5, 0.05, PALE);
    shock(PX(MID), PZ(MID), 50, 1.2, 0.2, VIOLET, 'ring');
    light(PX(MID), g0 + 9, PZ(MID), 36, 110, 1.6, VIOLET);
    each((v, i) => {
      const a = i * 2.4;
      // (The great, back where they stood.)
      v.x = v.big ? v.hx : PX(MID + Math.cos(a) * 2.5, Math.sin(a) * 2.5);
      v.z = v.big ? v.hz : PZ(MID + Math.cos(a) * 2.5, Math.sin(a) * 2.5);
      v.y = ground(v.x, v.z) + (v.big ? 0 : 0.5);
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      finish(v, 0.4);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, PALE);
      fling(v, PX(MID), PZ(MID), 9 + (i % 3) * 2, 12 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(MID), PZ(MID), 150, 1);
    sound('finisher', PX(MID), PZ(MID), 150, 1);
    sound('boom', PX(MID), PZ(MID), 150, 1);
  }
  if (t >= N.hit && t < N.out + 0.12) {
    const left = 1 - easeIn(seg(N.out, N.out + 0.12));
    const a = prop(7, 'blackfire', PX(MID), g0 - 9, PZ(MID), (13 + 1.2 * Math.sin(t * 1.7)) * easeOut(seg(N.hit, N.hit + 0.25)) * left, 1, VIOLET);
    a.h = lerp(12, 58, easeOut(seg(N.hit + 0.1, N.hit + 1))) * left;
    a.k = 0;
    a.m = 31;
    // (Hers in the middle; and one each for the young, round it, one after another.)
    for (let i = 0; i < YOUNG; i++) {
      const at_ = N.hit + 0.25 + 0.07 * i;
      const w = ((i * 3) % YOUNG) * (TAU / YOUNG) + 0.35;
      const [x, z] = [PX(MID + Math.cos(w) * 17, Math.sin(w) * 17), PZ(MID + Math.cos(w) * 17, Math.sin(w) * 17)];
      const f = prop(24 + i, 'blackfire', x, Math.min(ground(x, z), g0) - 2, z, 4.4 * easeOut(seg(at_, at_ + 0.25)) * left, 1, VIOLET);
      f.h = (25 + 9 * rnd(i, 4)) * easeOut(seg(at_, at_ + 0.5)) * left;
      f.k = 0;
      f.m = 50 + i;
      if (on(at_)) {
        shake(0.5);
        sound('cast_fire', x, z, 150, 0.7);
      }
    }
    light(PX(MID), g0 + 8, PZ(MID), 28, 90, 0.08, VIOLET);
    if (tick(15)) embers(PX(MID), g0 + 2, PZ(MID), 8, 9, 12);
    if (t < N.hit + 1.6 && tick(8)) shake(0.35);
  }
  if (on(N.out)) {
    sound('poof', PX(MID), PZ(MID), 150, 1);
    for (let i = 0; i < 4; i++) card({ tile: 'smoke', x: PX(MID + (i - 1.5) * 5, (i % 2 ? 1 : -1) * 4), y: g0 + 5 + 5 * i, z: PZ(MID + (i - 1.5) * 5, (i % 2 ? 1 : -1) * 4), size: 16, life: 1.3, face: 'camera', color: '#2a1838', alpha: 0.5 });
  }

  // ---- The shots.
  if (t < N.nest - 0.02) {
    // From down behind the caster, up at it; and in on it as it looks.
    const k = sm(seg(0, N.look + 0.2));
    const e = eye(AT - 9.8 + 2.4 * k, 2.2 - 0.5 * k, 0.9, 0.5);
    camAt(e.x, e.y, e.z, PX(MID), g0 + lerp(21.5, 28, k), PZ(MID), lerp(18, 4, k), 0.03 * k);
    key(4, '#c9a2ff', 11);
  } else if (t < N.up - 0.02) {
    // Round in front, low, with the ground opening.
    const k = sm(seg(N.nest, N.up));
    // (And up over them, to where they're all looking.)
    const e = eye(AT + 9.5 + 3 * k, 0.5, lerp(1.4, 11.5, k * k));
    camAt(e.x, e.y, e.z, PX(AT, 0), g0 + lerp(1.6, 3.6, k), PZ(AT, 0), 10);
    key(5, '#d9b8ff', 12);
  } else if (t < N.strike - 0.02) {
    // From behind the whole nest of them: her, and how big she is.
    const k = sm(seg(N.up, N.rear));
    const q = sm(seg(N.rear, N.strike));
    const e = eye(AT - 9.5 + k, -1.2, 1.5 + 0.5 * k, 0.8);
    camAt(e.x, e.y, e.z, PX(MID + 4, 1.5), g0 + lerp(lerp(30, 18, k), 23, q), PZ(MID + 4, 1.5), lerp(22, 14, k), -0.05);
    key(4, '#c9a2ff', 12);
  } else if (t < N.shut) {
    // Under them, looking up.
    const e = eye(MID - 5.5, 1.4, 4);
    camAt(e.x, e.y, e.z, PX(MID + 1.5), g0 + 14, PZ(MID + 1.5), 22, 0.12 * seg(N.strike, N.shut));
    key(5, '#d9b8ff', 14);
  } else if (inside) {
    const k = sm(seg(N.shut, N.hit));
    const d = MID - 19 + 4 * k;
    camAt(PX(d), g0 + 219.6, PZ(d), PX(MID), g0 + 220, PZ(MID), 0, 0.05 * Math.sin(t * 0.7));
    key(4, '#c9a2ff', 12);
  } else {
    // Off to the side: all the length of her, and the fire going up it.
    const k = sm(seg(N.hit, N.end + 0.6));
    const e = eye(MID - 24 - 5 * k, 30 + 9 * k, 3 + 2.6 * k, 1.4);
    camAt(e.x, e.y, e.z, PX(MID - 2), g0 + lerp(17, 19, k), PZ(MID - 2), 14);
  }
}
defineMove('nightmother', 'Nightmother', nightmother, N.end, 22, 14);
setBlast('nightmother', 20);
