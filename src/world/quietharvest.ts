/* Quiet Harvest: Reaper's Toll coming in on Rend Reality (see duets.ts). The souls torn out under the black sun don't go into it: they
   stop, and draw up in a line; and what they're lined up for stands up out of the sea. (rend.ts has what comes before; props21.ts
   the other world, and the cut across it; props34.ts the scythe.) */
import { act, apart, blaze, bonus, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { BLOOD, BLOOD_CORE } from './moves7';
import { duetBy } from './duets';
import { RR, SUN } from './rend';
import { feedBlade, SLICES_PER_SOUL, SOULS_TAKEN } from './soulblade';
import { floor } from './spells';
import { flow, glide, type Stance } from './stance';

const SOUL = '#a8dcff';
const PALE = '#eaf6ff';

export const QH = {
  line: 0.95, // they turn, and draw up
  sea: 2.2, // it comes up out of the water
  up: 3.95, // all of it
  hand: 4.35, // the caster's hand, let fall
  tip: 4.75, // over it goes, to the one side
  swing: 5.3, // one swing
  swung: 7.35,
  cut: 7.45, // a line, all the way across
  slip: 7.95, // and the two halves of it aren't in line any more
  part: 8.35,
  home: 8.95,
  blow: 10.17,
  end: 12.4,
};

const STOOD: Partial<Stance> = { drop: 0.03, r: [-0.34, -0.9, 0.08], l: [0.34, -0.9, 0.08], rf: [-0.3, 0, 0.06], lf: [0.3, 0, -0.06], nod: -0.1 };
const CALLED: Partial<Stance> = { drop: 0.06, lean: -0.08, r: [-0.3, 0.88, 0.3], l: [0.36, -0.88, 0.02], rp: 0.7, rf: [-0.35, 0, 0.14], lf: [0.35, 0, -0.12], nod: -0.3 };
const LET: Partial<Stance> = { drop: 0.05, twist: 0.2, r: [0.35, -0.6, 0.6], l: [0.36, -0.88, 0.02], rf: [-0.35, 0, 0.14], lf: [0.35, 0, -0.12], nod: 0.12 };
/** A finger to their lips. */
const HUSHED: Partial<Stance> = { drop: 0.04, l: [-0.24, 0.12, 0.4], r: [-0.34, -0.9, 0.08], rf: [-0.3, 0, 0.08], lf: [0.3, 0, -0.06], nod: 0.06, look: -0.12 };
const EMPTIED: Partial<Stance> = { drop: 0.82, lean: 0.45, r: [-0.4, -0.88, 0.2], l: [0.4, -0.88, 0.2], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.75 };
const STILL: Partial<Stance> = { drop: 0.05, lean: 0.02, r: [-0.4, -0.85, 0.12], l: [0.4, -0.85, 0.12], rf: [-0.32, 0, 0.05], lf: [0.32, 0, -0.08] };

const L = 46; // how tall it stands
const FOOT = 53; // how far off its foot is
const ROW = 36; // and how far from that they're drawn up
const LEAD = 0.64; // how far ahead of its head the edge is, there (radians, about its foot)

/**
 * Quiet Harvest. They stop where they are, all those souls, half way to the sun; and look round. They come down over the
 * water, and draw up in a line, and wait. The sea lifts, a long way off, and a scythe comes up out of it as tall as a tower,
 * in front of the sun. The caster's had a hand up for it, and lets it fall. And there's not a sound: one swing, slow, from the
 * one side to the other, and each of them goes out as it comes by. Then there's a line across the sun. The top half of that
 * world slides off the bottom, and it's day behind it; and they're all home, and standing where they were. The caster has their back
 * to them, and a finger to their lips. And then it's got to them.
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
  c.color = away ? BLOOD : PALE;
  c.core = away ? BLOOD_CORE : '#ffffff';
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const n = Math.floor(t * 30);
  slow(t < QH.end - 0.9 ? 0.03 : 0.4);
  if (t < QH.blow) apart();
  showAll();
  blaze(0.3);
  const after = seg(QH.blow, QH.blow + 0.6);
  dark(away ? 0.8 * (1 - easeIn(seg(QH.part, QH.home))) : 0.3 * (1 - after), away ? '#180206' : '#0a0e16');
  drain(away ? 0 : 0.8 * (1 - after));

  // The Demon Sword's had its share, as it would have: of those it hadn't got to yet, too.
  if (on(0) && c.blade === 'demonblade') {
    const turned = duetBy('quietharvest')!.turns;
    each((v, i) => {
      if (RR.first + (i / many) * 1.2 + 0.8 > turned) bonus(v, 0.4);
    });
    st.p.slices += SLICES_PER_SOUL * c.victims.length;
    feedBlade(st.p, SOULS_TAKEN * c.victims.length);
  }

  // ---- The caster.
  const turn = seg(QH.home, QH.home + 0.001);
  stand(c.px, c.pz, c.yaw + Math.PI * turn, away ? RY - ground(c.px, c.pz) : 0);
  pose(flow(t, [[0, STOOD], [QH.sea - 0.5, STOOD], [QH.sea + 0.35, CALLED], [QH.hand, CALLED], [QH.hand + 0.3, LET], [QH.swing, LET], [QH.swing + 0.6, STOOD], [QH.home, HUSHED, 'cut'], [QH.blow + 0.35, HUSHED], [QH.blow + 1, STOOD]]));
  if (on(0)) act('Idle', QH.end, true);
  const p = st.p;

  // ---- The scythe: up out of it; leaned over to the one side; and round.
  const risen = sm(seg(QH.sea, QH.up));
  const over = sm(seg(QH.tip, QH.swing));
  const swept = seg(QH.swing, QH.swung);
  const ang = lerp(lerp(0, -1.5, over), 1.35, swept * (0.55 + 0.45 * swept));
  const lean = lerp(0.1, 1.4, over);
  const [bx, bz] = [-Math.sin(c.yaw + ang), -Math.cos(c.yaw + ang)]; // (from its foot, toward its head)
  const fx = X(FOOT);
  const fz = Z(FOOT);
  const foot = RY - (L + 2) * (1 - risen);
  // ---- The souls: where each of them is drawn up, and when it comes to him.
  const place = (i: number) => (many < 2 ? 0 : ((i + 0.5) / many - 0.5) * Math.min(0.42, 0.075 * many));
  const comes = (i: number) => {
    // (When the edge gets round as far as he is.)
    let [a, b] = [0, 1];
    for (let j = 0; j < 12; j++) {
      const m = (a + b) / 2;
      if (lerp(-1.5, 1.35, m * (0.55 + 0.45 * m)) + LEAD < place(i)) a = m;
      else b = m;
    }
    return lerp(QH.swing, QH.swung, a);
  };
  if (away) {
    const wave = t - QH.sea;
    const world = prop(0, 'rend', p.x, RY, p.z, 0, 1, BLOOD);
    Object.assign(world, { m: 0, k: c.yaw, ty: RY, tx: fx, tz: fz, r: wave > 0 && wave < 2.6 ? 1 + wave * 14 : 0, h: 0.25 + 0.3 * risen });
    world.ny = 1 + easeOut(seg(QH.cut, QH.cut + 0.28));
    world.nx = 0.085 * sm(seg(QH.slip, QH.home - 0.1)) + 0.5 * easeIn(seg(QH.part, QH.home));
    world.nz = 0.003 * seg(QH.slip, QH.part) + 0.62 * easeIn(seg(QH.part, QH.home));
    if (t > QH.sea - 0.05 && t < QH.home) {
      const edge = share(many, (i) => seg(comes(i), comes(i) + 0.1));
      const gone = seg(QH.swung + 0.1, QH.slip + 0.1);
      const s = propTo(1, 'tollscythe', fx, foot, fz, fx + bx * Math.sin(lean) * L, foot + Math.cos(lean) * L, fz + bz * Math.sin(lean) * L, L, 1 - gone, SOUL);
      // (Its blade goes the way it's swung; and before that, out across the sun.)
      [s.nx, s.ny, s.nz] = [-Math.cos(c.yaw + ang), 0, Math.sin(c.yaw + ang)];
      [s.h, s.k, s.m] = [RY, Math.max(0.3 * sm(seg(QH.up - 0.2, QH.hand)), 0.35 + 0.65 * edge) * seg(QH.up - 0.2, QH.up + 0.2), 1 - seg(QH.up, QH.swing)];
      // The sheet of light it leaves behind it.
      if (t > QH.swing + 0.05 && t < QH.slip) {
        const at = (y: number, x: number) => {
          const [hx, hy, hz] = [bx * Math.sin(lean), Math.cos(lean), bz * Math.sin(lean)];
          return [fx + (hx * y + s.nx * x) * L, foot + hy * y * L, fz + (hz * y + s.nz * x) * L];
        };
        const [a, b] = [at(0.72, 0.68), at(0.95, 0.2)];
        const w = propTo(2, 'wake', a[0], a[1], a[2], b[0], b[1], b[2], 1, 0.75 * (1 - gone), SOUL);
        [w.h, w.m, w.k] = [0.75, 1, t];
      }
    }
    light(X(5.5, 1.5), RY + 6, Z(5.5, 1.5), 12, 28, 0.08, '#ffd0c4');
  }

  // ---- What there is of it to hear; and after they've been let go, nothing.
  if (on(0)) sound('shimmer', p.x, p.z, 130, 0.8);
  if (on(QH.line)) sound('cast_ice', p.x, p.z, 130, 0.35);
  if (on(QH.sea)) {
    sound('rumble', p.x, p.z, 150, 1);
    sound('cast_dark', p.x, p.z, 150, 1);
    shake(0.5);
  }
  if (t > QH.sea && t < QH.up) {
    shake(0.16);
    if (tick(20)) for (let i = 0; i < 3; i++) {
      // The sea coming off it.
      const y = 2 + (L * risen - 2) * rnd(n, i);
      const k = y > L * 0.62 * risen ? -10 * rnd(n, i + 5) * 2 : (rnd(n, i + 5) - 0.5) * 2;
      card({ tile: 'puff', x: fx + cz * k, y: RY + y, z: fz - sx * k, size: 2.6, grow: 2, life: 1, vy: -12, color: '#ff8a78', alpha: 0.35 });
      sparks(fx + cz * k, RY + y, fz - sx * k, 3, 2, { life: 1, size: 0.4, color: '#ffd0c4', fadeTo: BLOOD, gravity: 14, drag: 0.4 });
    }
    if (tick(5)) floor('ripples', fx, fz, 7, 1.4, { y: RY + 0.1, color: BLOOD, grow: 3, hot: 0.8 });
  }
  if (on(QH.sea + 0.5)) sound('splash', fx, fz, 200, 1);
  if (on(QH.up - 0.1)) {
    sound('clang_big', p.x, p.z, 150, 0.8);
    shake(0.6);
    card({ tile: 'glint', x: fx + bx * 5 - cz * 16, y: RY + L * 0.96, z: fz + bz * 5 + sx * 16, size: 14, grow: 1.4, life: 0.4, hot: 1, color: PALE });
  }

  // ---- Those caught: what's left of them, on the water; and what isn't.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    const s = v.u.def.scale;
    if (t >= QH.blow) return;
    if (!away) {
      // Home, and not a mark on them.
      seize(v, v.hx, v.hy, v.hz);
      v.y = v.big ? v.hy : ground(v.hx, v.hz);
      v.stance = flow(t, [[0, STILL]]);
      return;
    }
    const a = i * 2.4 + 0.7;
    const r = i ? 1.9 * Math.sqrt(i) : 0;
    const [d, e] = [10.5 + Math.cos(a) * r * 0.6 + (v.big ? 1.5 : 0), Math.sin(a) * r * 1.2];
    seize(v, X(d, e), RY, Z(d, e));
    v.y = RY;
    v.u.yaw = c.yaw;
    v.stance = flow(t, [[0, EMPTIED]]);
    // His soul: where it's stopped; its place in the line; and out.
    const at = comes(i);
    const phi = place(i);
    const [ra, rb] = [-Math.sin(c.yaw + phi) * ROW, -Math.cos(c.yaw + phi) * ROW];
    const halt = [X(14 + 5 * rnd(i, 31), (rnd(i, 32) - 0.5) * 13), RY + 4.5 + 4.5 * rnd(i, 33), Z(14 + 5 * rnd(i, 31), (rnd(i, 32) - 0.5) * 13)];
    const own = 0.5 * rnd(i, 34);
    const k = sm(seg(QH.line + own, QH.line + own + 1));
    const bob = 0.12 * Math.sin(t * 1.7 + i * 1.3);
    const out = seg(at, at + 0.6);
    if (out < 1) {
      const [x, z] = [lerp(halt[0], fx + ra, k), lerp(halt[2], fz + rb, k)];
      const y = lerp(halt[1], RY + 5.4, k) + bob - 1.2 * k * (1 - k);
      // (Gone the way it was going, as it goes.)
      const pull = 7 * easeIn(out);
      const [gx, gz] = [-Math.cos(c.yaw + phi), Math.sin(c.yaw + phi)];
      const size = 1.9 * Math.min(1.6, s);
      const hang = lerp(lerp(2.6, 1.3, k), 1, out) * size;
      const soul = propTo(6 + i, 'soul', x + gx * pull, y, z + gz * pull, x + gx * pull * 0.3 + sx * 0.4 * (1 - k), y - hang * (1 - out), z + gz * pull * 0.3 + cz * 0.4 * (1 - k), size, (1 - easeIn(out)) * 0.95, SOUL);
      soul.h = lerp(lerp(0.45, 0.06, k), 1, out);
      // (They look this way and that; then all the one way.)
      const w = c.yaw + (1 - k) * 2.2 * Math.sin(t * 1.9 + i * 2.1) + (t > QH.sea + 0.3 ? 0 : Math.PI);
      [soul.nx, soul.nz] = [Math.sin(w), Math.cos(w)];
      if (i % 3 === 0 && !out) light(x, y, z, 2.2, 7, 0.06, SOUL);
    }
    if (on(at)) {
      chip(v, 0.05);
      card({ tile: 'glint', x: fx + ra, y: RY + 5.4, z: fz + rb, size: 4.4, grow: 1.5, life: 0.35, hot: 1, color: PALE });
      sparks(fx + ra, RY + 5.4, fz + rb, 22, 4, { life: 1.5, size: 0.3, color: '#ffffff', fadeTo: SOUL, gravity: -0.6, drag: 1.4 });
      floor('ripples', X(d, e), Z(d, e), 1.8, 1.1, { y: RY + 0.06, color: SOUL, grow: 2.6, hot: 0.8 });
    }
  });

  // ---- Home: a line in the air, and everybody quiet.
  const FIELD = Math.max(8, Math.hypot(c.ax - c.px, c.az - c.pz));
  const CUT = 1.35;
  if (on(QH.home)) {
    flash(0.4);
    streak(X(FIELD, -46), g0 + CUT + 0.4, Z(FIELD, -46), X(FIELD, 46), g0 + CUT + 2.2, Z(FIELD, 46), 0.09, QH.blow - QH.home + 0.15, PALE);
  }
  if (on(QH.blow)) {
    frame(0.09, '#f2f9ff');
    impact(0.22);
    flash(0.9);
    punch(1.7);
    shake(2.2);
    lines(1);
    // Everything that's stood in the way of it, from one side to the other.
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 1.9;
      const [d, e] = [Math.cos(a) * (FIELD + 3), Math.sin(a) * (FIELD + 6)];
      crush(X(d, e), Z(d, e), 6.5);
      shock(X(d, e), Z(d, e), 12, 0.7, Math.abs(i - 4) * 0.03, '#c8c0b0', 'puffRing');
      if (i % 2 === 0) crater(X(d, e), Z(d, e), 2.6);
      sparks(X(d, e), ground(X(d, e), Z(d, e)) + CUT, Z(d, e), 16, 14, { life: 1.1, size: 0.42, color: '#ffffff', fadeTo: SOUL, gravity: 10, drag: 0.6 }, true);
    }
    each((v, i) => {
      const [x, y, z] = [vx(v), midY(v), vz(v)];
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(x, y, z, 3 * v.u.def.scale, i % 2 ? PALE : SOUL);
      card({ tile: 'slice', x, y, z, size: 8 * v.u.def.scale, grow: 1.6, life: 0.45, hot: 1, color: PALE, rot: 0.05, body: 0.4 });
      fling(v, c.px, c.pz, 9 + (i % 3) * 2, 9 + (i % 2) * 3, 0.1);
    });
    for (let q = 0; q < 3; q++) streak(X(FIELD - 2 + q * 2, -50), g0 + CUT + 0.3 * q, Z(FIELD - 2 + q * 2, -50), X(FIELD - 2 + q * 2, 50), g0 + CUT + 1.8 + 0.4 * q, Z(FIELD - 2 + q * 2, 50), 0.9 - 0.25 * q, 0.5 + 0.1 * q, q ? SOUL : '#ffffff');
    shock(X(FIELD), Z(FIELD), 70, 1.1, 0, PALE);
    light(X(FIELD), g0 + 6, Z(FIELD), 26, 90, 1, PALE);
    sound('explosion', X(FIELD), Z(FIELD), 200, 1);
    sound('finisher', X(FIELD), Z(FIELD), 200, 1);
    sound('swing_heavy', X(FIELD), Z(FIELD), 200, 1);
    sound('thunder', X(FIELD), Z(FIELD), 200, 0.7);
  }
  if (t > QH.blow && t < QH.blow + 0.7) {
    // It, going on: away over the land.
    const k = seg(QH.blow, QH.blow + 0.7);
    for (let j = 0; j < 2; j++) {
      const s = propTo(3 + j, 'slash', X(FIELD + 60 * easeOut(k) - 3 * j), g0 + CUT + 1 + 9 * k + j, Z(FIELD + 60 * easeOut(k) - 3 * j), X(FIELD + 90), g0 + CUT + 2 + 9 * k + j, Z(FIELD + 90), 24 + 60 * easeOut(k), (1 - easeIn(k)) * (j ? 0.6 : 1), j ? SOUL : PALE);
      [s.h, s.m] = [0, 0.03];
    }
  }
  // (And what it had of them, let go, drifting up.)
  if (t > QH.blow + 0.5 && t < QH.end - 0.3 && tick(12)) for (let i = 0; i < 2; i++) sparks(X(FIELD + (rnd(n, i) - 0.5) * 24, (rnd(n, i + 3) - 0.5) * 30), g0 + 0.6 + 4 * rnd(n, i + 6), Z(FIELD + (rnd(n, i) - 0.5) * 24, (rnd(n, i + 3) - 0.5) * 30), 1, 0.5, { life: 1.8, size: 0.32, color: '#ffffff', fadeTo: SOUL, gravity: -1.6, drag: 0.5 });

  // ---- The shots.
  if (t < QH.line + 0.35) {
    // In among them, stopped.
    const k = seg(0, QH.line + 0.35);
    camAt(X(8.6 + 0.5 * k, -4.4 + 1.1 * k), RY + 5 + 0.3 * k, Z(8.6 + 0.5 * k, -4.4 + 1.1 * k), X(20, 1), RY + 7, Z(20, 1), 14, 0.03 * Math.sin(t));
  } else if (t < QH.sea + 0.1) {
    // Down on the water, along the line of them.
    const k = sm(seg(QH.line, QH.sea));
    camAt(X(13.4, -12 + 1.2 * k), RY + 4.6, Z(13.4, -12 + 1.2 * k), X(18.4, 1), RY + 5.6, Z(18.4, 1), 10, -0.02);
  } else if (t < QH.hand - 0.05) {
    // At the caster's back, low: how far up it goes.
    const k = sm(seg(QH.sea, QH.up));
    camAt(X(-4.6 - 1.2 * k, 1.9), RY + 1.1, Z(-4.6 - 1.2 * k, 1.9), X(20, 0.4), RY + lerp(5.6, 13.5, k), Z(20, 0.4), lerp(20, 34, k), 0.02 * k);
    key(3.5, '#ffc4bc', 9);
  } else if (t < QH.tip + 0.1) {
    // The hand comes down.
    const k = sm(seg(QH.hand, QH.tip));
    camAt(X(1.1, 3 - 0.25 * k), RY + 1.3, Z(1.1, 3 - 0.25 * k), p.x, up(0.78), p.z, 0, 0.02);
    key(4.5, '#ffd8d0', 7);
  } else if (t < QH.swung + 0.02) {
    // And from down on the water, among what's left of them: it goes by overhead, all of it.
    const [d, e, h, ld, lh, f] = glide(t, [[QH.tip + 0.1, 3.4, -4.6, 1.1, 18, 8.6, 34], [QH.swing + 0.9, 4, -2.6, 1.1, 18, 8, 32], [QH.swung, 2.6, 1.6, 1.3, 19, 7.4, 30]]);
    camAt(X(d, e), RY + h, Z(d, e), X(ld), RY + lh, Z(ld), f, lerp(-0.05, 0.05, swept));
    key(3.5, '#ffc4bc', 10);
  } else if (away) {
    // The sun, and a line through it.
    const k = sm(seg(QH.cut, QH.part));
    const go = easeIn(seg(QH.part, QH.home));
    const h = 1.5 + 0.2 * k;
    camAt(X(-5.2 + 0.6 * k + 6 * go, -1.5 + 1.2 * go), RY + h + 3 * go, Z(-5.2 + 0.6 * k + 6 * go, -1.5 + 1.2 * go), X(30), RY + h + 3 * go + 32 * Math.tan(SUN.high * 0.86), Z(30), 10 + 8 * go, 0.02);
    key(3, '#ffc4bc', 9);
  } else if (t < QH.blow + 0.75) {
    // Their face, a finger to it; and behind them, everybody.
    const k = seg(QH.home, QH.blow);
    const b = easeOut(seg(QH.blow, QH.blow + 0.5));
    const [x, z] = [X(-3.3 + 0.35 * k - 0.5 * b, 1.15), Z(-3.3 + 0.35 * k - 0.5 * b, 1.15)];
    let top = up(0.72);
    for (let i = 0; i <= 5; i++) top = Math.max(top, ground(lerp(x, p.x, i / 6), lerp(z, p.z, i / 6)) + 0.9);
    camAt(x, top, z, X(1.5, -0.35), up(0.86), Z(1.5, -0.35), 4 + 8 * b, 0.02);
    key(4, '#eef4ff', 7);
  } else {
    const k = sm(seg(QH.blow + 0.75, QH.end));
    const [x, z] = [X(-7 - 1.5 * k, -5), Z(-7 - 1.5 * k, -5)];
    camAt(x, Math.max(ground(x, z) + 1.4, g0 + 4.4 + 1.2 * k), z, X(FIELD * 0.7), g0 + 1.4, Z(FIELD * 0.7), 12, 0);
  }
}
/** How much of it, taken all round. */
const share = (many: number, f: (i: number) => number) => {
  let sum = 0;
  for (let i = 0; i < many; i++) sum += f(i);
  return sum / many;
};
defineMove('quietharvest', 'Quiet Harvest', quietharvest, QH.end, 22, 14);
setBlast('quietharvest', 20);
