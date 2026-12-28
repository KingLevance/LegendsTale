/* Quiet Harvest: Reaper's Toll coming in on Rend Reality (see duets.ts). The souls torn out under the black sun don't go into it: they
   stop. Something else has come for them. (rend.ts has what comes before; props21.ts the other world, and the cut across it, and the
   hands; reaperprops.ts who it is; props34.ts the scythe.) */
import { act, apart, blaze, bonus, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tap, up, vx, vz, X, Z } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { BLOOD, BLOOD_CORE } from './moves7';
import { duetBy } from './duets';
import { RR } from './rend';
import { feedBlade, SLICES_PER_SOUL, SOULS_TAKEN } from './soulblade';
import { floor } from './spells';
import { flow, glide, type Stance } from './stance';

const SOUL = '#a8dcff';
const PALE = '#eaf6ff';

export const QH = {
  sea: 0.7, // it starts up out of the water
  up: 2.45, // all of it
  eyes: 2.62, // it looks
  wind: 3.2, // the caster draws back; and so does it
  one: 3.78, // there
  two: 4.98, // and back
  lean: 5.62, // it bends down to see who's left
  three: 6.6, // through all of it: the sea, and the sun, and the sky
  cut: 6.84,
  part: 7.12, // the two halves of that world come away
  home: 7.6, // and there's this one behind it. And it's in this one, too
  blow: 8.02,
  gone: 9.5,
  end: 10.9,
};

const STOOD: Partial<Stance> = { drop: 0.03, r: [-0.34, -0.9, 0.08], l: [0.34, -0.9, 0.08], rf: [-0.3, 0, 0.06], lf: [0.3, 0, -0.06], nod: -0.1 };
const RAISED: Partial<Stance> = { drop: 0.08, lean: -0.1, r: [-0.4, 0.85, 0.25], l: [0.5, -0.75, 0.1], rp: 0.7, rf: [-0.38, 0, 0.14], lf: [0.38, 0, -0.14], nod: -0.35 };
/** Drawn back to the one side, both hands on nothing; and swept across to the other. */
const DRAWN: Partial<Stance> = { drop: 0.3, twist: -1.05, lean: 0.12, r: [-0.8, 0.12, -0.5], l: [0.05, 0.05, 0.55], rf: [-0.55, 0, -0.25], lf: [0.5, 0, 0.35], nod: -0.1, look: 0.7 };
const SWEPT: Partial<Stance> = { drop: 0.36, twist: 1.0, lean: 0.3, r: [0.45, -0.05, 0.75], l: [0.9, 0.1, -0.35], rf: [-0.5, 0, 0.35], lf: [0.55, 0, -0.3], nod: -0.05, look: -0.5 };
const OVER: Partial<Stance> = { drop: 0.12, twist: -0.7, lean: -0.22, r: [-0.45, 0.85, -0.25], l: [0.15, 0.8, 0.2], rp: 0.4, lp: 0.4, rf: [-0.5, 0, 0], lf: [0.5, 0, 0.1], nod: -0.3 };
/** A finger to their lips. */
const HUSHED: Partial<Stance> = { drop: 0.04, twist: 0, lean: 0, l: [-0.24, 0.12, 0.4], r: [-0.34, -0.9, 0.08], rf: [-0.3, 0, 0.08], lf: [0.3, 0, -0.06], nod: 0.06, look: -0.12 };
const EMPTIED: Partial<Stance> = { drop: 0.82, lean: 0.45, r: [-0.4, -0.88, 0.2], l: [0.4, -0.88, 0.2], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.75 };
const COWERED: Partial<Stance> = { drop: 0.5, lean: -0.3, r: [-0.45, 0.6, 0.5], l: [0.45, 0.6, 0.5], rf: [-0.45, 0, 0.3], lf: [0.45, 0, -0.3], nod: -0.5 };

const H = 44; // how tall it stands
const L = 29; // and what it carries
const FAR = 39; // how far off it is, over there: so that what it swings comes round through the middle of them
const TAU = Math.PI * 2;

/** How it holds what it carries, by its own lights (a share of its height: to its left, up, and out in front of it): the middle of where
 *  its hands are; which way the haft goes (round it, 0 straight out in front and to its left from there; and up); how far that's turned over
 *  in its hands; and how far it's bent over itself. */
const HOLD: number[][] = [
  [0, -0.27, 0.47, -0.03, 0, 1.5, 0, 0.02],
  [QH.eyes + 0.1, -0.27, 0.47, -0.03, 0, 1.5, 0, 0.1],
  [QH.wind - 0.05, -0.27, 0.45, 0.04, -0.5, 1.2, 0, 0.3],
  [QH.one - 0.12, -0.2, 0.47, 0.2, -2.05, 0.3, 0, -0.12],
  [QH.one, -0.2, 0.47, 0.2, -2.15, 0.32, 0, -0.12],
  [QH.one + 0.52, 0.12, 0.41, 0.25, 1.6, -0.52, 0, 0.42],
  [QH.one + 0.8, 0.16, 0.44, 0.22, 1.95, -0.1, 0.5, 0.3],
  [QH.two, 0.2, 0.47, 0.2, 2.1, 0.32, Math.PI, -0.05],
  [QH.two + 0.48, -0.12, 0.41, 0.25, -1.6, -0.52, Math.PI, 0.42],
  [QH.lean, -0.2, 0.46, 0.2, -1.9, 0, Math.PI, 0.5],
  [QH.lean + 0.55, -0.24, 0.6, 0.12, -2.3, 0.75, TAU, 1.05],
  [QH.three - 0.12, -0.1, 0.72, 0.1, -2.5, 0.85, TAU, 0.75],
  [QH.three, -0.1, 0.7, 0.12, -2.45, 0.8, TAU, 0.7],
  [QH.three + 0.36, 0.16, 0.42, 0.24, 1.7, -0.12, TAU, 0.3],
  [QH.home - 0.01, 0.18, 0.44, 0.22, 2, 0, TAU, 0.2],
  [QH.home, -0.14, 0.56, 0.18, -1.75, 0.35, TAU, 0.05],
  [QH.blow + 0.18, 0.14, 0.39, 0.26, 1.75, -0.55, TAU, 0.5],
  [QH.blow + 0.7, 0.2, 0.46, 0.2, 2.2, 0.1, TAU, 0.25],
  [QH.gone, 0.22, 0.52, 0.16, 2.3, 0.5, TAU, 0.05],
];

/**
 * Quiet Harvest. The souls stop half way to the sun, and look round. Behind them the sea stands up; and it's a hood, and shoulders, and it
 * goes on up in front of the sun till the sun's a ring behind its head. It opens its eyes. The caster draws back, with nothing in
 * their hands; and it does, with what it's got in its. There, through half of them, and back, through the rest. It bends down, a
 * long way, to see if that's everybody. Then it swings at all of it, and the whole of that world comes in two, and through the gap
 * there's this one: and it's standing in this one, over everybody, and it hasn't finished.
 */
function quietharvest() {
  const c = st.c;
  const t = st.t;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  if (c.mem[0] === undefined) c.mem[0] = ground(c.px, c.pz);
  const g0 = c.mem[0];
  const RY = g0 + 140; // (where rend.ts has it)
  const away = t < QH.home;
  const many = Math.max(1, c.victims.length);
  const FIELD = Math.max(8, Math.hypot(c.ax - c.px, c.az - c.pz));
  c.color = away ? BLOOD : SOUL;
  c.core = away ? BLOOD_CORE : '#ffffff';
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const n = Math.floor(t * 30);
  slow(t < QH.end - 0.9 ? 0.03 : 0.4);
  if (t < QH.blow) apart();
  showAll();
  blaze(0.3);
  const left = sm(seg(QH.blow + 0.5, QH.gone)); // (how far gone it is)
  dark(away ? 0.8 * (1 - easeIn(seg(QH.part, QH.home))) : 0.72 * (1 - left), away ? '#180206' : '#0a0610');
  drain(away ? 0 : 0.35 * (1 - left));

  // The Demon Sword's had its share, as it would have: of those it hadn't got to yet, too.
  if (on(0) && c.blade === 'demonblade') {
    const turned = duetBy('quietharvest')!.turns;
    each((v, i) => {
      if (RR.first + (i / many) * 1.2 + 0.8 > turned) bonus(v, 0.4);
    });
    st.p.slices += SLICES_PER_SOUL * c.victims.length;
    feedBlade(st.p, SOULS_TAKEN * c.victims.length);
  }

  // ---- The caster: whatever they do, it does.
  const turn = t >= QH.blow + 0.75 ? 1 : 0;
  stand(c.px, c.pz, c.yaw + Math.PI * turn, away ? RY - ground(c.px, c.pz) : 0);
  pose(flow(t, [[0, STOOD], [QH.sea + 0.2, STOOD], [QH.sea + 0.8, RAISED], [QH.wind, RAISED], [QH.one - 0.15, DRAWN], [QH.one, DRAWN], [QH.one + 0.4, SWEPT], [QH.two - 0.1, SWEPT], [QH.two + 0.4, DRAWN], [QH.lean + 0.3, STOOD], [QH.three - 0.2, OVER], [QH.three, OVER], [QH.three + 0.3, SWEPT], [QH.home, OVER, 'cut'], [QH.home + 0.12, OVER], [QH.blow + 0.08, SWEPT], [QH.blow + 0.7, SWEPT], [QH.blow + 0.75, HUSHED, 'cut'], [QH.end - 0.7, HUSHED], [QH.end - 0.3, STOOD]]));
  if (on(0)) act('Idle', QH.end, true);
  const p = st.p;

  // ---- It.
  const floorY = away ? RY : g0;
  const D = away ? FAR : FIELD + 27;
  const risen = away ? sm(seg(QH.sea, QH.up)) : 1;
  const base = floorY - H * 1.12 * (1 - risen) - (away ? 0 : 4 * left);
  const held = (when: number) => glide(when, HOLD);
  const [hx, hy, hz, phi, theta, over, bow] = held(t);
  /** A place on it (or about it), in the world. (Bent over as it is, if it's a part of it: as in reaperprops.ts.) */
  const at = (x: number, y: number, z: number, own = false): [number, number, number] => {
    const q = own ? Math.pow(Math.max(0, y - 0.2), 1.4) : 0;
    const f = D - (z + bow * q) * H;
    return [X(f, -x * H), base + (y - 0.42 * bow * bow * q) * H, Z(f, -x * H)];
  };
  /** The same, for a direction. */
  const toward = (x: number, y: number, z: number): [number, number, number] => [-x * cz - z * sx, y, x * sx - z * cz];
  const haft: [number, number, number] = [Math.sin(phi) * Math.cos(theta), Math.sin(theta), Math.cos(phi) * Math.cos(theta)];
  const e1 = [Math.cos(phi), 0, -Math.sin(phi)];
  const e2 = [-Math.sin(phi) * Math.sin(theta), Math.cos(theta), -Math.cos(phi) * Math.sin(theta)];
  const edgeWay = [0, 1, 2].map((k) => e1[k] * Math.cos(over) + e2[k] * Math.sin(over));
  const along = (d: number, e = 0): [number, number, number] => at(hx + ((haft[0] * d + edgeWay[0] * e) * L) / H, hy + ((haft[1] * d + edgeWay[1] * e) * L) / H, hz + ((haft[2] * d + edgeWay[2] * e) * L) / H);
  const swings: [number, number][] = [[QH.one, QH.one + 0.52], [QH.two, QH.two + 0.48], [QH.three, QH.three + 0.36], [QH.home, QH.blow + 0.18]];
  const swinging = swings.findIndex(([a, b]) => t >= a && t < b + 0.12);
  const eyes = away ? seg(QH.eyes, QH.eyes + 0.12) : 1;
  const there = t > QH.sea - 0.05 && (away || left < 1);
  const solid = away ? 1 : 1 - left;
  const wet = away ? 1 - 0.75 * seg(QH.up, QH.lean) : 0;
  const water = away ? RY : -1e4;
  if (away) {
    const wave = t - QH.sea - 0.3;
    const world = prop(0, 'rend', p.x, RY, p.z, 0, 1, BLOOD);
    Object.assign(world, { m: 0, k: c.yaw, ty: RY, tx: X(D), tz: Z(D), r: wave > 0 && wave < 2.6 ? 1 + wave * 16 : 0, h: 0.25 + 0.75 * risen });
    world.ny = 1 + easeOut(seg(QH.cut, QH.cut + 0.2));
    world.nx = 0.085 * sm(seg(QH.cut + 0.15, QH.part)) + 0.5 * easeIn(seg(QH.part, QH.home));
    world.nz = 0.003 * seg(QH.cut + 0.15, QH.part) + 0.62 * easeIn(seg(QH.part, QH.home));
    light(X(5.5, 1.5), RY + 6, Z(5.5, 1.5), 12, 28, 0.08, '#ffd0c4');
  }
  if (there) {
    const [bx, by, bz] = [X(D), base, Z(D)];
    const body = prop(1, 'reaper', bx, by, bz, H, solid, SOUL);
    Object.assign(body, { nx: -sx, nz: -cz, ny: bow, h: water, k: eyes, m: wet, ty: away ? 0 : 1, tx: Math.max(0.25 * eyes, sm(seg(QH.lean + 0.3, QH.lean + 0.75)) * (1 - 0.6 * seg(QH.three, QH.three + 0.3)), away ? 0 : 1 - 0.7 * seg(QH.blow, QH.blow + 0.4)) });
    const [foot, head] = [along(-0.42), along(0.58)];
    const s = propTo(2, 'tollscythe', ...foot, ...head, L, solid, SOUL);
    [s.nx, s.ny, s.nz] = toward(edgeWay[0], edgeWay[1], edgeWay[2]);
    Object.assign(s, { h: water, k: 0.35 * eyes + (swinging >= 0 ? 0.65 : 0), m: wet * 0.35 });
    // Its arms: a hand high on the haft, and one low, whichever's nearer to which.
    [-1, 1].forEach((side, j) => {
      const grips = [along(0.2), along(-0.2)];
      const rightHigh = haft[0] * side > 0 ? 0 : 1;
      const wrist0 = grips[rightHigh];
      const shoulder = at(side * 0.165, 0.7, 0.02, true);
      const gap = Math.hypot(wrist0[0] - shoulder[0], wrist0[1] - shoulder[1], wrist0[2] - shoulder[2]);
      const elbow: [number, number, number] = [0, 1, 2].map((k) => (shoulder[k] + wrist0[k]) / 2) as [number, number, number];
      const bent = Math.max(0, 0.42 * H - gap) * 0.55 + 0.03 * H;
      const outward = toward(side * 0.7, -0.75, -0.1);
      for (let k = 0; k < 3; k++) elbow[k] += outward[k] * bent;
      // (The wrist's short of the haft: it's the hand that's on it.)
      const back = [0, 1, 2].map((k) => elbow[k] - wrist0[k]);
      const len = Math.hypot(back[0], back[1], back[2]) || 1;
      const wrist = [0, 1, 2].map((k) => wrist0[k] + (back[k] / len) * 2.2) as [number, number, number];
      const cuff = propTo(3 + j, 'reapersleeve', ...shoulder, ...wrist, H, solid, SOUL);
      Object.assign(cuff, { nx: elbow[0], ny: elbow[1], nz: elbow[2], h: water, k: eyes, m: wet });
      const hand = propTo(5 + j, 'titanhand', ...elbow, ...wrist, 4.6, solid, SOUL);
      const palm = toward(edgeWay[0], edgeWay[1], edgeWay[2]);
      Object.assign(hand, { nx: palm[0], ny: palm[1], nz: palm[2], h: 0.86, k: 0.15 + 0.4 * eyes, m: side });
    });
    // The sheet of light it leaves behind it.
    if (swinging >= 0 && t < swings[swinging][1] + 0.1) for (const [j, [inner, outer]] of [[0.42, 0.62], [0.62, 0.72]].entries()) {
      const [a, b] = [along(inner, 0.7 - 0.4 * j), along(outer, 0.1)];
      const w = propTo(7 + j, 'wake', ...a, ...b, 1, 0.8 * solid, j ? PALE : SOUL);
      [w.h, w.m, w.k] = [0.5, 1, t];
    }
    if (eyes) {
      const e = at(0, 0.87, 0.14, true);
      light(e[0], e[1], e[2], 10 * eyes * solid, 26, 0.08, SOUL);
    }
  }

  // ---- What there is of it to hear.
  if (on(0)) sound('shimmer', p.x, p.z, 130, 0.8);
  if (on(QH.sea)) {
    sound('rumble', p.x, p.z, 150, 1);
    sound('cast_dark', p.x, p.z, 150, 1);
    shake(0.6);
  }
  if (t > QH.sea && t < QH.up) {
    shake(0.24);
    if (tick(24)) for (let i = 0; i < 5; i++) {
      // The sea coming off it.
      const y = 0.15 + 0.85 * rnd(n, i);
      const [x, q, z] = at((rnd(n, i + 5) - 0.5) * (y > 0.75 ? 0.14 : 0.44), y, 0.12);
      if (q < RY) continue;
      card({ tile: 'puff', x, y: q, z, size: 3.4, grow: 2, life: 0.9, vy: -13, color: '#ff8a78', alpha: 0.32 });
      sparks(x, q, z, 3, 2, { life: 1, size: 0.45, color: '#ffd0c4', fadeTo: BLOOD, gravity: 14, drag: 0.4 });
    }
    if (tick(5)) floor('ripples', X(D - 3), Z(D - 3), 14, 1.4, { y: RY + 0.1, color: BLOOD, grow: 3, hot: 0.8 });
  }
  if (on(QH.sea + 0.35)) sound('splash', X(D), Z(D), 200, 1);
  if (on(QH.eyes)) {
    const [x, y, z] = at(0, 0.885, 0.16, true);
    card({ tile: 'flare', x, y, z, size: 9, grow: 1.5, life: 0.35, hot: 1, color: SOUL });
    sound('finisher', p.x, p.z, 150, 0.9);
    sound('cast_ice', p.x, p.z, 150, 0.6);
    shake(0.9);
    punch(0.6);
  }
  swings.forEach(([a], i) => {
    if (!on(a)) return;
    sound('swing_heavy', p.x, p.z, 200, 1);
    sound(i > 1 ? 'thunder' : 'cast_wind', p.x, p.z, 200, 0.9);
    if (i < 3) shake(0.4);
  });

  // ---- Those caught: what's left of them, on the water; and what isn't.
  const HALF = QH.one + 0.6;
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    const s = v.u.def.scale;
    if (t >= QH.blow) return;
    if (!away) {
      // Home; and look what's come with them.
      seize(v, v.hx, v.hy, v.hz);
      v.y = v.big ? v.hy : ground(v.hx, v.hz);
      v.u.yaw = c.yaw;
      v.stance = flow(t, [[0, COWERED]]);
      return;
    }
    const a = i * 2.4 + 0.7;
    const r = i ? 1.9 * Math.sqrt(i) : 0;
    const [d, e] = [10.5 + Math.cos(a) * r * 0.6 + (v.big ? 1.5 : 0), Math.sin(a) * r * 1.2];
    seize(v, X(d, e), RY, Z(d, e));
    v.y = RY;
    v.u.yaw = c.yaw;
    v.stance = flow(t, [[0, EMPTIED]]);
    // His soul: where it's stopped; back from what's coming; and out, one way or the other.
    const [sd, se, sh] = [lerp(15 + 5 * rnd(i, 31), 11.5 + 4 * rnd(i, 35), sm(seg(QH.sea + 0.2, QH.sea + 1.4))), (((i + 0.5) / many - 0.5) * Math.min(17, 3 * many) + (rnd(i, 32) - 0.5) * 2) || 0, 4.2 + 3.2 * rnd(i, 33)];
    const first = i % 2 === 0;
    const [from, to] = first ? swings[0] : swings[1];
    const mine = Math.atan2(-se, FAR - sd);
    let [lo, hi] = [from, to];
    for (let j = 0; j < 10; j++) {
      const m = (lo + hi) / 2;
      const w = held(m)[3];
      if (first ? w + 0.45 < mine : w - 0.45 > mine) lo = m;
      else hi = m;
    }
    const cutAt = lo;
    const out = seg(cutAt, cutAt + 0.5);
    const [gx, gz] = first ? [-cz, sx] : [cz, -sx];
    const bob = 0.14 * Math.sin(t * 1.7 + i * 1.3) + (t > QH.eyes ? 0.08 * Math.sin(t * 34 + i) : 0);
    const [x, y, z] = [X(sd, se), RY + sh + bob, Z(sd, se)];
    if (out < 1) {
      const pull = 11 * easeOut(out);
      const size = 1.9 * Math.min(1.6, s);
      const hang = lerp(1.7, 1.1, out) * size;
      const soul = propTo(9 + i, 'soul', x + gx * pull, y + 1.5 * out, z + gz * pull, x + gx * pull * 0.2, y - hang, z + gz * pull * 0.2, size, (1 - easeIn(out)) * 0.95, SOUL);
      soul.h = lerp(0.25, 1, out);
      // (They look round; and up.)
      const w = c.yaw + Math.PI * (1 - sm(seg(QH.sea + 0.1 + 0.3 * rnd(i, 36), QH.sea + 0.6 + 0.3 * rnd(i, 36)))) + 0.2 * Math.sin(t * 1.9 + i * 2.1);
      [soul.nx, soul.nz] = [Math.sin(w), Math.cos(w)];
      if (i % 3 === 0 && !out) light(x, y, z, 2.2, 7, 0.06, SOUL);
    }
    if (on(cutAt)) {
      chip(v, 0.07);
      hitFx(x, y, z, 2.6, SOUL);
      card({ tile: 'slice', x, y, z, size: 9, grow: 1.5, life: 0.35, hot: 1, color: PALE, rot: first ? 0.12 : -0.12 });
      card({ tile: 'glint', x, y, z, size: 5, grow: 1.5, life: 0.35, hot: 1, color: PALE });
      sparks(x, y, z, 26, 7, { life: 1.3, size: 0.34, color: '#ffffff', fadeTo: SOUL, gravity: -0.6, drag: 1.4 });
      floor('ripples', X(d, e), Z(d, e), 1.8, 1.1, { y: RY + 0.06, color: SOUL, grow: 2.6, hot: 0.8 });
      sound('hit_spell', x, z, 140, 0.8);
      shake(0.5);
    }
    if (on(QH.three + 0.2)) tap(v, 0.03);
  });
  // The water's thrown up along the way it goes.
  if (away && swinging >= 0 && t < swings[swinging][1] && tick(30)) {
    const [x, , z] = along(0.55, 0.3);
    for (let i = 0; i < 2; i++) card({ tile: 'puff', x: x + (rnd(n, i) - 0.5) * 4, y: RY + 0.6, z: z + (rnd(n, i + 3) - 0.5) * 4, size: 3.2, grow: 2.4, life: 0.7, vy: 9, color: '#ff9a88', alpha: 0.4 });
    sparks(x, RY + 0.3, z, 8, 9, { life: 0.9, size: 0.4, color: '#ffd0c4', fadeTo: BLOOD, gravity: 15, drag: 0.5 });
  }
  if (on(HALF) || on(QH.two + 0.56)) punch(0.5);
  if (on(QH.cut)) {
    frame(0.07, '#fff2ee');
    flash(0.5);
    punch(1.1);
    shake(1.4);
    sound('finisher', p.x, p.z, 200, 1);
    sound('explosion', p.x, p.z, 200, 0.8);
  }

  // ---- Home.
  if (on(QH.home)) {
    flash(0.35);
    shake(0.8);
    sound('rumble', p.x, p.z, 200, 1);
  }
  if (on(QH.blow)) {
    frame(0.09, '#f2f9ff');
    impact(0.22);
    flash(1);
    punch(1.8);
    shake(2.4);
    lines(1);
    // Everything that's stood in the way of it, from one side to the other.
    for (let i = 0; i < 11; i++) {
      const a = (i / 10 - 0.5) * 2.1;
      const [d, e] = [FIELD + 27 - Math.cos(a) * 27, Math.sin(a) * 27];
      crush(X(d, e), Z(d, e), 6.5);
      shock(X(d, e), Z(d, e), 14, 0.7, i * 0.02, '#c8c0b0', 'puffRing');
      if (i % 2 === 0) crater(X(d, e), Z(d, e), 3);
      const y = ground(X(d, e), Z(d, e));
      sparks(X(d, e), y + 1, Z(d, e), 22, 16, { life: 1.2, size: 0.45, color: '#ffffff', fadeTo: SOUL, gravity: 10, drag: 0.6 }, true);
      card({ tile: 'column', x: X(d, e), y, z: Z(d, e), size: 5, tall: 3, life: 0.45, delay: i * 0.02, face: 'stand', hot: 1, hold: 0.3, color: SOUL, body: 0.4 });
    }
    each((v, i) => {
      const [x, y, z] = [vx(v), midY(v), vz(v)];
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(x, y, z, 3.4 * v.u.def.scale, i % 2 ? PALE : SOUL);
      card({ tile: 'slice', x, y, z, size: 10 * v.u.def.scale, grow: 1.6, life: 0.45, hot: 1, color: PALE, rot: 0.05, body: 0.4 });
      fling(v, X(FIELD, -8), Z(FIELD, -8), 10 + (i % 3) * 2, 11 + (i % 2) * 3, 0.1);
    });
    for (let q = 0; q < 3; q++) streak(X(FIELD - 1 + q, -50), g0 + 2 + 0.4 * q, Z(FIELD - 1 + q, -50), X(FIELD - 1 + q, 50), g0 + 1 + 0.3 * q, Z(FIELD - 1 + q, 50), 1 - 0.25 * q, 0.5 + 0.1 * q, q ? SOUL : '#ffffff');
    shock(X(FIELD), Z(FIELD), 76, 1.1, 0, PALE);
    shock(X(FIELD), Z(FIELD), 46, 1.1, 0.1, SOUL, 'ripples');
    light(X(FIELD), g0 + 6, Z(FIELD), 30, 100, 1, PALE);
    sound('explosion', X(FIELD), Z(FIELD), 220, 1);
    sound('finisher', X(FIELD), Z(FIELD), 220, 1);
    sound('thunder', X(FIELD), Z(FIELD), 220, 0.8);
  }
  if (t > QH.blow && t < QH.blow + 0.7) {
    // It, going on: away over the land.
    const k = seg(QH.blow, QH.blow + 0.7);
    for (let j = 0; j < 2; j++) {
      const s = propTo(3 + j, 'slash', X(FIELD + 60 * easeOut(k) - 3 * j), g0 + 2 + 1 + 9 * k + j, Z(FIELD + 60 * easeOut(k) - 3 * j), X(FIELD + 90), g0 + 2 + 2 + 9 * k + j, Z(FIELD + 90), 24 + 60 * easeOut(k), (1 - easeIn(k)) * (j ? 0.6 : 1), j ? SOUL : PALE);
      [s.h, s.m] = [0, 0.03];
    }
  }
  // (And what it had of them, let go, drifting up.)
  if (t > QH.blow + 0.4 && t < QH.end - 0.3 && tick(20)) for (let i = 0; i < 3; i++) sparks(X(FIELD + (rnd(n, i) - 0.5) * 24, (rnd(n, i + 3) - 0.5) * 30), g0 + 0.6 + 4 * rnd(n, i + 6), Z(FIELD + (rnd(n, i) - 0.5) * 24, (rnd(n, i + 3) - 0.5) * 30), 1, 0.5, { life: 1.8, size: 0.32, color: '#ffffff', fadeTo: SOUL, gravity: -1.6, drag: 0.5 });

  // (It goes as it came for them to: in lights, from the ground up.)
  if (!away && t > QH.blow + 0.5 && t < QH.gone && tick(30)) for (let i = 0; i < 4; i++) {
    const y = rnd(n, i + 40);
    const [x, q, z] = at((rnd(n, i + 44) - 0.5) * (y > 0.75 ? 0.16 : 0.44), y, 0.1, true);
    sparks(x, q, z, 3, 2, { life: 1.3, size: 0.6, color: '#ffffff', fadeTo: SOUL, gravity: -3, drag: 0.7 });
  }

  // ---- The shots.
  if (t < QH.sea + 0.25) {
    // In among them, stopped; and they look round.
    const k = seg(0, QH.sea + 0.25);
    camAt(X(8.6 + 0.7 * k, -4.4 + 1.3 * k), RY + 5 + 0.3 * k, Z(8.6 + 0.7 * k, -4.4 + 1.3 * k), X(20, 1), RY + 7, Z(20, 1), 14, 0.03 * Math.sin(t));
  } else if (t < QH.eyes - 0.02) {
    // At the caster's back, low: how far up it goes.
    const k = sm(seg(QH.sea, QH.up));
    camAt(X(-3.6 - 1.4 * k, 1.7), RY + 1, Z(-3.6 - 1.4 * k, 1.7), X(FAR, 0.6), RY + lerp(6, 21, k), Z(FAR, 0.6), lerp(14, 24, k), 0.02 * k);
    key(3.5, '#ffc4bc', 9);
  } else if (t < QH.wind + 0.08) {
    // It looks down.
    const k = seg(QH.eyes, QH.wind);
    const [x, y, z] = at(0.15 - 0.07 * k, 0.76, 0.56 - 0.1 * k);
    const f = at(0.01, 0.875, 0.05, true);
    camAt(x, y, z, f[0], f[1], f[2], 2, 0.06 - 0.04 * k);
  } else if (t < QH.one + 0.14) {
    // The two of them, the one like the other.
    const k = sm(seg(QH.wind, QH.one + 0.14));
    camAt(X(-3 - 0.6 * k, -2.1), RY + 1.1, Z(-3 - 0.6 * k, -2.1), X(FAR, 5), RY + 17, Z(FAR, 5), 24, -0.05);
    key(4, '#ffd8d0', 8);
  } else if (t < QH.two - 0.1) {
    // From down on the water, among what's left of them: it goes by overhead, all of it.
    const [d, e, h, ld, lh] = glide(t, [[QH.one + 0.14, 3.6, -3.4, 1.1, 20, 11.5], [QH.one + 0.6, 4, -1.6, 1.1, 20, 11], [QH.two, 3.4, 0.4, 1.2, 20, 12.5]]);
    camAt(X(d, e), RY + h, Z(d, e), X(ld), RY + lh, Z(ld), 28, lerp(-0.08, 0.06, seg(QH.one, QH.one + 0.6)));
    key(3.5, '#ffc4bc', 10);
  } else if (t < QH.lean) {
    // And back: from out to the side, high.
    const k = sm(seg(QH.two - 0.1, QH.lean));
    camAt(X(3 + 2 * k, 19), RY + 8 - 2 * k, Z(3 + 2 * k, 19), X(19, -1), RY + 13, Z(19, -1), 24, 0.07);
  } else if (t < QH.three - 0.06) {
    // It bends down; and there's nothing else in the picture.
    const k = sm(seg(QH.lean, QH.three - 0.1));
    const f = at(0, 0.85, 0.04, true);
    camAt(X(7.5 + 1.2 * k, 1.6 - 0.6 * k), RY + 1.3, Z(7.5 + 1.2 * k, 1.6 - 0.6 * k), lerp(X(20), f[0], 0.85), lerp(RY + 14, f[1], 0.9), lerp(Z(20), f[2], 0.85), 16 - 16 * k, -0.06 * k);
    key(3, '#c8e4ff', 8);
  } else if (away) {
    // All of it, and a line through it.
    const k = sm(seg(QH.three, QH.part));
    const go = easeIn(seg(QH.part, QH.home));
    const h = 1.5 + 0.2 * k;
    camAt(X(-6 + 0.6 * k + 5 * go, -1.8 + 1.2 * go), RY + h + 2 * go, Z(-6 + 0.6 * k + 5 * go, -1.8 + 1.2 * go), X(30), RY + h + 2 * go + 15, Z(30), 24, 0.03);
    key(3, '#ffc4bc', 9);
  } else if (t < QH.blow + 0.75) {
    // This world, and it over it.
    const b = easeOut(seg(QH.blow, QH.blow + 0.5));
    const [x, z] = [X(-6.4 - 1.6 * b, 2.6), Z(-6.4 - 1.6 * b, 2.6)];
    camAt(x, Math.max(ground(x, z) + 0.9, g0 + 1.3), z, X(FIELD + 14), g0 + lerp(16, 13, b), Z(FIELD + 14), 24, lerp(-0.04, 0.05, b));
    key(4, '#d8ecff', 9);
  } else {
    // Their face, a finger to it; and behind them it goes.
    const k = seg(QH.blow + 0.75, QH.end);
    const [x, z] = [X(-3.5 - 0.5 * k, 1.35), Z(-3.5 - 0.5 * k, 1.35)];
    let top = g0 + 0.95;
    for (let i = 0; i <= 5; i++) top = Math.max(top, ground(lerp(x, p.x, i / 6), lerp(z, p.z, i / 6)) + 0.75);
    camAt(x, top, z, X(6, -1), top + 2.6, Z(6, -1), 18, 0.02);
    key(4.5, '#eef4ff', 7);
  }
}
defineMove('quietharvest', 'Quiet Harvest', quietharvest, QH.end, 22, 14);
setBlast('quietharvest', 22);
