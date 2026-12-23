/* The Sword of Nine Kings' special move: The Nine Kings. The sword goes up to the sky, and with each name that lights on
   it a king stands up out of the ground. They go through the middle of them, one after another, first to last, and each
   becomes his own sword, as tall as a house. Those come down in a ring, and it's a crown, with everyone who's to be struck
   on their knees in it. Then they get up again all round the field, taller than the towers, and all ten of you bring it
   down together; and when it's done they kneel to you. See moves.ts for how a move reads. */
import { act, aside, actOn, apart, blaze, bladeTip, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, pillar, setBlast, shock } from './moves';
import { felt, heave } from './moves2';
import { stage, WARY } from './moves8';
import { type Beat, flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc94a';
const PALE = '#fff1cc';
const BLUE = '#5a86ff';

const TN = {
  names: 0.4, // the first of them lights
  read: 1.15, // and the ninth
  plant: 1.5, // the sword's point into the ground
  first: 1.6, // the first king stands up
  stood: 2.25,
  go: 2.45, // the first goes through
  last: 4.35, // and the ninth
  turn: 4.65, // they lift their swords, and are swords
  hung: 5.45, // hanging in the sky, all nine
  fall: 5.65, // the first comes down
  shut: 6.6, // and the last: it's a crown
  rise: 7.05, // they get up again, all round you, as tall as towers
  risen: 8.65,
  whole: 8.9, // each has his own name in his hand
  swing: 9.5,
  blow: 9.82, // they land, all nine
  burst: 9.86,
  calm: 11.35,
  end: 14,
};
/** Up to the sky in one hand; its point in the ground; up over the head, both hands to it; and down; and at the side, as
    it's carried. */
const RAISED: Partial<Stance> = { drop: 0.06, lean: -0.12, twist: -0.12, r: [-0.28, 0.95, 0.12], l: [0.42, -0.72, 0.3], rt: [-0.1, 1, 0.04], rf: [-0.36, 0, -0.1], lf: [0.36, 0, 0.14], nod: -0.3 };
const OVER: Partial<Stance> = { drop: 0.1, lean: 0.1, r: [-0.1, 0.35, 0.92], l: [0.1, 0.28, 0.92], rt: [0, -1, 0.25], rf: [-0.45, 0, -0.25], lf: [0.4, 0, 0.3] };
const PLANTED: Partial<Stance> = { drop: 0.42, lean: 0.3, r: [0.1, -0.4, 0.68], l: [0.02, -0.45, 0.68], rt: [0, -1, 0.1], rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.35], nod: -0.2 };
const HIGH: Partial<Stance> = { drop: 0.28, lean: -0.3, r: [-0.12, 0.95, 0.05], l: [0.16, 0.92, 0.08], rt: [0, 1, -0.4], rf: [-0.5, 0, -0.4], lf: [0.45, 0, 0.4], nod: -0.25 };
const DOWN: Partial<Stance> = { drop: 0.66, lean: 0.8, r: [-0.02, -0.25, 0.92], l: [0.02, -0.3, 0.9], rt: [0, -0.12, 1], rf: [-0.6, 0, -0.5], lf: [0.5, 0, 0.55], nod: -0.5 };
const EASY: Partial<Stance> = { drop: 0.04, lean: -0.04, twist: -0.1, r: [-0.4, -0.85, 0.15], l: [0.3, -0.88, 0.1], rt: [-0.25, -0.5, 0.8], rf: [-0.34, 0, 0], lf: [0.34, 0, 0.08] };
/** On their knees, and held there. */
const KNELT: Partial<Stance> = { drop: 0.62, lean: 0.75, r: [-0.4, -0.75, 0.45], l: [0.4, -0.7, 0.5], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: 0.35 };

const N = 9;
const RING = 9;
/** The nine as swords: how long, how far out they stand, how high they hang, and how much of them goes in the ground. */
const LONG = 11;
const CROWN = 8.4;
const HANG = 15;
const SUNK = 3;
/** Them, at the end: how tall, and how far behind you the first of them stands. */
const TALL = 28;
const BEHIND = 9;
const easeInOut = (k: number) => k * k * (3 - 2 * k);

function ninekings() {
  const { c, t, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = GOLD;
  c.core = PALE;
  const HOME = Math.min(from, -17);
  const night = t < TN.blow ? lerp(0.35, 0.72, sm(seg(TN.plant - 0.12, TN.first))) * sm(seg(0, TN.names)) + 0.14 * sm(seg(TN.rise, TN.whole)) : 0.78 * (1 - sm(seg(TN.burst + 1.1, TN.calm + 0.3)));
  dark(night, '#0a0d28');
  if (t < TN.end - 0.06) apart();
  // (Whoever stands close is out of the way of the opening: it's shot from in front.)
  if (t >= TN.plant - 0.15) showAll();
  else aside();
  slow(t < TN.burst ? 0.03 : lerp(0.25, 0.8, seg(TN.burst + 0.4, TN.calm)));
  blaze(t < TN.calm - 0.3 ? 1 : 1 - seg(TN.calm - 0.3, TN.end - 0.4));
  if (on(0)) act('Idle', TN.end, true);

  // ---- You.
  // (Once it's done the sword comes down to your side, and stays there: that's how you're left.)
  const line: Beat[] = [[0, EASY], [0.34, RAISED], [TN.read + 0.02, RAISED], [TN.plant - 0.13, OVER], [TN.plant, PLANTED], [TN.rise + 0.1, PLANTED], [TN.risen - 0.3, HIGH], [TN.swing, { ...HIGH, lean: -0.42, drop: 0.36 }], [TN.blow - 0.04, DOWN], [TN.calm - 0.35, { ...DOWN, drop: 0.55 }], [TN.calm + 0.35, EASY], [TN.end, EASY]];
  pose(flow(t, line));
  // (They're moved while the shot changes: never slid back with the lens on them.)
  const d = t < TN.plant - 0.15 ? from : HOME;
  stand(PX(d), PZ(d), c.yaw);
  const p = st.p;

  // ---- The names, one at a time, up the blade; and the sky answers.
  if (on(0.3)) {
    sound('cast_light', p.x, p.z, 80, 0.9);
    pillar(p.x, p.z, 2.2, 40, 1.2, GOLD);
  }
  for (let i = 0; i < N; i++) {
    if (!on(lerp(TN.names, TN.read, i / (N - 1)))) continue;
    const b = bladeTip();
    const h = c.hand ?? { x: 0, y: 2.3, z: 0 };
    const q = 0.22 + 0.78 * (i / (N - 1));
    const [x, y, z] = [lerp(p.x + h.x, b.x, q), lerp(p.y + h.y, b.y, q), lerp(p.z + h.z, b.z, q)];
    card({ tile: 'cross', x, y, z, size: 1 + 0.16 * i, grow: 1.5, life: 0.28, hot: 1, color: i % 2 ? PALE : GOLD });
    sound('shimmer', p.x, p.z, 60, 0.4 + 0.06 * i);
    light(x, y, z, 1.5 + 0.3 * i, 9, 0.22, GOLD);
  }
  if (on(TN.plant)) {
    sound('clang_big', p.x, p.z, 80, 1);
    sound('hit_spell', p.x, p.z, 80, 0.8);
    shake(0.7);
    heave(p.x, p.z, 1.6, 6);
    for (let i = 0; i < 3; i++) shock(p.x, p.z, 14 + 12 * i, 0.7, i * 0.08, i % 2 ? BLUE : GOLD);
  }

  // ---- The nine. Each stands up in his place on the ring, goes across, and stands where he's ended.
  const go = (i: number) => lerp(TN.go, TN.last, Math.pow(i / (N - 1), 0.7));
  const born = (i: number) => lerp(TN.first, TN.stood, i / (N - 1));
  const angle = (i: number) => c.yaw + 0.35 + ((i * 4) % N) * (TAU / N);
  const spot = (i: number, far = RING) => {
    const x = c.ax + Math.sin(angle(i)) * far;
    const z = c.az + Math.cos(angle(i)) * far;
    return { x, y: ground(x, z), z };
  };
  for (let i = 0; i < N; i++) {
    const b = born(i);
    const T = go(i);
    if (t < b || t > TN.turn + 0.5) continue;
    const k = t < T - 0.12 ? 0 : easeInOut(seg(T - 0.12, T + 0.12));
    const q = spot(i, lerp(RING, -RING, k));
    const rise = easeOut(seg(b, b + 0.28));
    // (He turns round once he's through; and goes up into his sword.)
    const toward = (k >= 1 && t > T + 0.3) || k <= 0 ? { x: c.ax, z: c.az } : spot(i, -RING - 4);
    const e = propTo(i, 'kingecho', q.x, q.y - 1.6 * (1 - rise), q.z, toward.x, 0, toward.z, 3.1, 0.92 * rise * (1 - seg(TN.turn + 0.2, TN.turn + 0.48)), i % 2 ? BLUE : GOLD);
    e.h = t > TN.turn - 0.15 ? 6 : t > T - 0.16 && t < T + 0.4 ? 1 + (i % 4) : 0;
    if (on(b)) {
      sound('open', q.x, q.z, 60, 0.4 + 0.04 * i);
      card({ tile: 'column', x: q.x, y: q.y, z: q.z, size: 2.4, tall: 5, life: 0.4, face: 'stand', hot: 0.8, color: i % 2 ? BLUE : GOLD });
      shock(q.x, q.z, 6, 0.4, 0, i % 2 ? BLUE : GOLD);
    }
    // His road, which stays there after him.
    if (t > T - 0.12 && t < TN.turn + 0.35) {
      const a = spot(i);
      const w = (0.16 + 0.8 * Math.exp(-Math.max(0, t - T) * 7)) * (1 - sm(seg(TN.turn - 0.1, TN.turn + 0.1)));
      propTo(N + i, 'beam', a.x, a.y + 1.5, a.z, q.x, q.y + 1.5, q.z, w, 0.85, i % 2 ? BLUE : GOLD).m = 1;
    }
    if (!on(T)) continue;
    const f = i / (N - 1);
    sound(i % 2 ? 'swing' : 'swing_heavy', c.ax, c.az, 80, 1);
    sound('hit_heavy', c.ax, c.az, 80, 0.6 + 0.3 * f);
    punch(0.25 + 0.3 * f);
    shake(0.4 + 0.35 * f);
    card({ tile: 'flare', x: c.ax, y: g0 + 1.8, z: c.az, size: 7 + 4 * f, grow: 1.4, life: 0.22, hot: 1, color: PALE });
    each((v, j) => {
      chip(v, 0.04);
      if ((i + j) % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.8, i % 2 ? BLUE : GOLD);
    });
  }
  // (And the cut each leaves hanging in the air for a moment.)
  for (let i = 0; i < N; i++) {
    const T = go(i);
    if (t < T || t > T + 0.2) continue;
    const k = seg(T, T + 0.2);
    const a = angle(i) + Math.PI;
    propTo(18 + (i % 2), 'slash', c.ax + Math.sin(a) * 3 * k, g0 + 1.5, c.az + Math.cos(a) * 3 * k, c.ax + Math.sin(a) * 12, g0 + 1.5, c.az + Math.cos(a) * 12, 10 + 5 * k, 1 - k, PALE).h = i % 3 === 1 ? 0.8 : 0.15;
  }

  // ---- Nine swords in the sky; and down they come, and that's a crown.
  if (on(TN.turn)) {
    sound('charge', c.ax, c.az, 120, 1);
    lines(0.5);
  }
  const drop = (i: number) => lerp(TN.fall, TN.shut, Math.pow(i / (N - 1), 0.8));
  const post = (i: number) => spot(i, -CROWN);
  if (t > TN.turn && t < TN.calm) for (let i = 0; i < N; i++) {
    const q = post(i);
    const T = drop(i);
    const made = easeOut(seg(TN.turn + 0.1 + 0.04 * i, TN.hung - 0.1));
    if (made <= 0) continue;
    const down = easeIn(seg(T - 0.2, T));
    // (Its point: out of his hand and up into the sky, hanging a moment, and into the ground.)
    const foot = q.y + lerp(lerp(2, HANG, made) + 0.35 * Math.sin(t * 2.2 + i), -SUNK, down);
    // (Thrown out when it goes up, end over end.)
    const out = seg(TN.burst, TN.calm);
    const far = 26 * easeOut(out);
    const a = angle(i) + Math.PI;
    const [bx, bz] = [q.x + Math.sin(a) * far, q.z + Math.cos(a) * far];
    const by = foot + LONG / 2 + (out > 0 ? 34 * out - 40 * out * out : 0);
    const tip = Math.PI + out * (5 + (i % 3) * 2);
    const [ux, uy] = [Math.sin(tip), Math.cos(tip)];
    const L = LONG * made;
    const s = propTo(20 + i, 'crownblade', bx - (Math.sin(a) * ux * L) / 2, by - (uy * L) / 2, bz - (Math.cos(a) * ux * L) / 2, bx + (Math.sin(a) * ux * L) / 2, by + (uy * L) / 2, bz + (Math.cos(a) * ux * L) / 2, 1.7, made * (1 - Math.max(0, (out - 0.45) / 0.55)), i % 2 ? BLUE : GOLD);
    s.h = a;
    // (His name's lit on it till it goes to the one there'll be.)
    s.k = t < TN.risen + 0.04 * i ? 1 : 0;
    s.m = t < TN.shut ? 0.55 + 0.45 * down : lerp(0.8, 0.25, seg(TN.risen, TN.whole));
    if (on(T)) {
      const f = i / (N - 1);
      sound('clang_big', q.x, q.z, 120, 0.7 + 0.3 * f);
      sound('slam', q.x, q.z, 120, 0.7);
      shake(0.65 + 0.35 * f);
      punch(0.2 + 0.2 * f);
      heave(q.x, q.z, 2.6, 5);
      shock(q.x, q.z, 11, 0.45, 0, i % 2 ? BLUE : GOLD);
      card({ tile: 'column', x: q.x, y: q.y, z: q.z, size: 3.4, tall: 14, life: 0.4, face: 'stand', hot: 0.9, color: i % 2 ? BLUE : GOLD });
      crush(q.x, q.z, 2.5);
      each((v) => chip(v, 0.02));
    }
    // The band of it, from each to the next one round.
    if (t > TN.shut && t < TN.blow) {
      const n = { x: c.ax + Math.sin(a + TAU / N) * CROWN, z: c.az + Math.cos(a + TAU / N) * CROWN };
      const w = 0.24 * easeOut(seg(TN.shut, TN.shut + 0.14)) + 0.5 * Math.exp(-(t - TN.shut) * 6);
      propTo(N + i, 'beam', q.x, q.y + 1.3, q.z, n.x, ground(n.x, n.z) + 1.3, n.z, w, 0.9, GOLD).m = 2;
    }
  }
  if (on(TN.shut)) {
    sound('explosion', c.ax, c.az, 120, 0.7);
    flash(0.2);
    impact(0.07);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 18 + 7 * i, 0.5, 0.06 * i, i % 2 ? BLUE : GOLD);
    light(c.ax, g0 + 4, c.az, 10, 30, 0.5, GOLD);
  }
  if (t > TN.shut && t < TN.burst) prop(29, 'circle', c.ax, g0 + 0.15, c.az, CROWN * 2.1 * easeOut(seg(TN.shut, TN.shut + 0.25)), 0.85, GOLD);

  // ---- Them. The first behind you, and the rest on round from him, to either side.
  const giant = d - BEHIND;
  const order = (i: number) => Math.min(i, N - i);
  const wake = (i: number) => TN.rise + 0.17 * order(i);
  const seat = (i: number, far = -giant) => {
    const a = c.yaw + Math.PI + (i * TAU) / N;
    return { x: c.ax + Math.sin(a) * far, z: c.az + Math.cos(a) * far };
  };
  if (on(TN.rise)) {
    sound('rumble', p.x, p.z, 200, 1);
    sound('charge', p.x, p.z, 200, 1);
    for (let i = 0; i < 4; i++) shock(PX(giant), PZ(giant), 20 + 10 * i, 0.9, 0.1 * i, i % 2 ? BLUE : GOLD);
  }
  for (let i = 0; i < N; i++) {
    const q = seat(i);
    const T = wake(i);
    if (on(T)) {
      sound('slam', q.x, q.z, 200, 0.8);
      shock(q.x, q.z, 16, 0.7, 0, i % 2 ? BLUE : GOLD);
      card({ tile: 'column', x: q.x, y: ground(q.x, q.z), z: q.z, size: 10, tall: 34, life: 0.6, face: 'stand', hot: 0.8, color: i % 2 ? BLUE : GOLD });
    }
    if (t > T && t < T + 0.9 && tick(10)) heave(q.x + 7 * (rnd(n, i) - 0.5), q.z + 7 * (rnd(n, i + 9) - 0.5), 3, 2);
    if (t <= T || t >= TN.end - 0.25) continue;
    const k = easeOut(seg(T, T + 0.95));
    const hue = i % 2 ? BLUE : GOLD;
    const e = propTo(i, 'kingecho', q.x, ground(q.x, q.z) - TALL * 1.05 * (1 - k), q.z, c.ax, 0, c.az, TALL, 0.95 * (1 - sm(seg(TN.end - 1.15 + 0.08 * order(i), TN.end - 0.55 + 0.08 * order(i)))), hue);
    // (0 as he gets up, his sword out before him; 1 over his head; 2 drawn right back; 3 down; 4 on his knee.)
    const down = easeIn(seg(TN.swing, TN.blow));
    e.m = 1 + (t < TN.whole ? sm(seg(T + 0.4, T + 1.1)) : t < TN.swing ? 1 + sm(seg(TN.whole, TN.swing)) : t < TN.calm - 0.5 ? 2 + down : 3 + sm(seg(TN.calm - 0.5, TN.calm + 0.3)));
    e.k = sm(seg(TN.risen - 0.1, TN.whole)) * (1 - seg(TN.end - 1.2, TN.end - 0.6));
    e.nx = i;
    // (Each of the nine gives its name to his sword.)
    const at = seat(i, -giant - 1);
    const tip = { x: at.x, y: g0 + TALL * 1.6, z: at.z };
    const go2 = seg(TN.risen - 0.25 + 0.02 * i, TN.whole);
    if (go2 > 0 && go2 < 1) {
      const from2 = post(i);
      prop(30 + i, 'orb', lerp(from2.x, tip.x, go2), lerp(from2.y + 6, tip.y, go2) + 8 * Math.sin(go2 * Math.PI), lerp(from2.z, tip.z, go2), 1.1, 1, hue);
    }
    if (on(TN.whole)) card({ tile: 'flare', x: tip.x, y: tip.y, z: tip.z, size: 26, grow: 1.4, life: 0.5, hot: 1, color: hue });
  }
  if (t > TN.rise && t < TN.risen) shake(0.3);
  if (on(TN.whole)) {
    sound('clang_big', p.x, p.z, 200, 1);
    sound('cast_light', p.x, p.z, 200, 1);
    flash(0.3);
    punch(0.6);
    shake(0.9);
    light(c.ax, g0 + 30, c.az, 20, 90, 0.5, GOLD);
    for (let i = 0; i < 3; i++) shock(p.x, p.z, 18 + 12 * i, 0.6, 0.05 * i, i % 2 ? BLUE : GOLD);
  }
  if (on(TN.swing + 0.05)) {
    sound('swing_heavy', p.x, p.z, 200, 1);
    lines(0.9);
  }

  // ---- They land: nine lines, all to the one place.
  if (on(TN.blow)) sound('clang_big', c.ax, c.az, 240, 1);
  if (t >= TN.blow && t < TN.burst + 0.9) for (let i = 0; i < N; i++) {
    const k = seg(TN.burst, TN.burst + 0.9);
    const q = seat(i, -giant - 7);
    propTo(N + i, 'beam', q.x, ground(q.x, q.z) + 0.8, q.z, c.ax, g0 + 0.8, c.az, 2.6 * (1 - easeIn(k)), 0.95 * (1 - k * k), i % 2 ? BLUE : GOLD).m = 2;
  }
  // ---- And then all of it at once.
  if (on(TN.burst)) {
    sound('explosion', c.ax, c.az, 240, 1);
    sound('finisher', c.ax, c.az, 240, 1);
    impact(0.15);
    felt(1);
    flash(0.6);
    for (let i = 0; i < 5; i++) shock(c.ax, c.az, 18 + 11 * i, 0.75, 0.06 * i, i % 2 ? BLUE : GOLD);
    pillar(c.ax, c.az, 9, 90, 1.3, GOLD);
    sparks(c.ax, g0 + 1.5, c.az, 80, 21, { life: 1.6, size: 0.5, color: '#ffffff', fadeTo: GOLD, gravity: 12, drag: 0.8 }, true);
    light(c.ax, g0 + 5, c.az, 24, 90, 0.8, GOLD);
    crush(c.ax, c.az, 17);
    each((v, i) => {
      finish(v, 0.4);
      hitFx(vx(v), midY(v), vz(v), 3, PALE);
      const side = rnd(i, 7) < 0.5 ? -1 : 1;
      fling(v, PX(-6, side * 2), PZ(-6, side * 2), 10 + 4 * rnd(i, 100), 13 + 4 * rnd(i, 101));
    });
  }
  // (And once more, straight up out of the middle of them, and the light of it running back along the ground.)
  if (on(TN.burst + 0.4)) {
    sound('explosion', c.ax, c.az, 260, 1);
    pillar(c.ax, c.az, 6, 70, 1.3, GOLD);
    pillar(c.ax, c.az, 3, 70, 1.5, '#ffffff');
    light(c.ax, g0 + 8, c.az, 26, 90, 1.1, GOLD);
    for (let i = 0; i < 5; i++) shock(c.ax, c.az, 14 + 9 * i, 0.9, 0.08 * i, i % 2 ? BLUE : GOLD);
    sparks(c.ax, g0 + 2, c.az, 80, 26, { life: 1.6, size: 0.6, color: '#ffffff', fadeTo: GOLD, gravity: 10, drag: 0.6 }, true);
    shake(1);
    for (let i = 0; i < 2 * N; i++) {
      const a = (i / (2 * N)) * TAU;
      const [x, z] = [c.ax + Math.sin(a) * 6.5, c.az + Math.cos(a) * 6.5];
      card({ tile: 'column', x, y: ground(x, z) - 0.2, z, size: 4.5, tall: 12 + 8 * rnd(i, 7), life: 0.9, delay: 0.03 * (i % 6), face: 'stand', hot: 0.8, color: i % 2 ? BLUE : GOLD });
    }
  }
  // (The ground goes up along every one of them, from the middle out.)
  for (let j = 0; j < 4; j++) {
    if (!on(TN.burst + 0.06 * j)) continue;
    if (!j) crater(c.ax, c.az, 8);
    for (let i = 0; i < N; i++) {
      const q = seat(i, 4.5 + 4.6 * j);
      if (j === 2 && i % 3 === 0) crater(q.x, q.z, 3.6);
      heave(q.x, q.z, 3.6, 2);
      card({ tile: 'column', x: q.x, y: ground(q.x, q.z) - 0.2, z: q.z, size: 5.5, tall: 22 - 4 * j + 6 * rnd(i, 4 + j), life: 0.8, face: 'stand', hot: 0.8, color: i % 2 ? BLUE : GOLD });
    }
    shake(1);
  }
  if (t >= TN.burst && t < TN.burst + 0.85) {
    const k = seg(TN.burst, TN.burst + 0.85);
    prop(29, 'dome', c.ax, g0, c.az, 6 + 20 * easeOut(k), 0.75 * (1 - k * k), GOLD);
  }
  // ---- Down on their knees to you, all nine. And they go the way they came: up, in sparks.
  if (on(TN.calm)) {
    sound('slam', p.x, p.z, 240, 1);
    shake(0.7);
    for (let i = 0; i < N; i++) {
      const q = seat(i);
      heave(q.x, q.z, 4, 3);
      shock(q.x, q.z, 13, 0.6, 0, i % 2 ? BLUE : GOLD);
    }
  }
  if (t > TN.end - 1.3 && t < TN.end - 0.3 && tick(16)) for (let i = 0; i < N; i++) {
    const q = seat(i);
    sparks(q.x + 9 * (rnd(n, i) - 0.5), g0 + TALL * (0.1 + 0.6 * rnd(n, i + 5)), q.z + 9 * (rnd(n, i + 20) - 0.5), 3, 2.5, { life: 1.4, size: 0.7, color: '#ffffff', fadeTo: i % 2 ? BLUE : GOLD, gravity: -5, drag: 1.2 });
  }
  if (on(TN.calm + 0.2)) sound('shimmer', p.x, p.z, 80, 0.9);

  // ---- Those in the middle: turned about to each as he comes, and knocked from one to the next; and put on their knees.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', TN.end, true);
    if (t >= TN.burst) return;
    let n = -1;
    while (n < N - 1 && t >= go(n + 1)) n++;
    const s = spot(Math.min(N - 1, n + 1));
    v.u.yaw = t < TN.first || t > TN.last + 0.2 ? Math.atan2(p.x - v.hx, p.z - v.hz) : Math.atan2(s.x - v.hx, s.z - v.hz);
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 4.5);
    const inn = sm(seg(TN.first, TN.go));
    const knock = n < 0 ? 0 : Math.exp(-(t - go(n)) * 9);
    const a = n < 0 ? 0 : angle(n) + Math.PI;
    hold(v, lerp(v.hx, c.ax + ((v.hx - c.ax) / far) * r, inn) + Math.sin(a) * knock, g0 + 0.4 * knock, lerp(v.hz, c.az + ((v.hz - c.az) / far) * r, inn) + Math.cos(a) * knock);
    if (v.big) return;
    v.stance = flow(t, [[0, WARY], [TN.turn, WARY], [TN.hung, { ...WARY, nod: -0.6, lean: -0.1 }], [TN.shut - 0.05, { ...WARY, nod: -0.6 }], [TN.shut + 0.14, KNELT], [TN.end, KNELT]]);
    v.stance = { ...REST, ...v.stance, tip: 0.5 * knock * (i % 2 ? 1 : -1) };
  });

  // ---- The shots.
  if (t < TN.plant - 0.15) {
    // From low down in front of you, and up the sword to the sky.
    const k = sm(seg(0.05, TN.plant - 0.2));
    const o = eye(d + lerp(3.4, 4.4, k), lerp(-2.2, -1.5, k), p.y - g0 + lerp(0.9, 0.7, k), 0.4);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(1.6, 2.9, k), p.z, lerp(0, 10, k), lerp(-0.08, 0.04, k));
    key(8, '#fff2dc', 12);
  } else if (t < TN.go - 0.18) {
    // They stand up all round.
    const k = seg(TN.plant - 0.15, TN.go - 0.18);
    const a = lerp(Math.PI - 0.75, Math.PI + 0.35, k);
    const o = eye(Math.cos(a) * 13, Math.sin(a) * 13, lerp(2.6, 4.6, k), 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1.8, c.az, 4, 0);
    key(4, '#dfe6ff', 26);
  } else if (t < go(3) + 0.1) {
    // The first of them, from low down.
    const k = seg(TN.go - 0.18, go(3) + 0.1);
    const a = lerp(2.1, 2.5, k);
    const o = eye(Math.cos(a) * 11.5, Math.sin(a) * 11.5, 2, 1.2);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 14, 0.05);
    key(2.3, '#fff2dc', 18);
  } else if (t < go(6) + 0.06) {
    const k = seg(go(3) + 0.1, go(6) + 0.06);
    const a = lerp(-2.4, -2.0, k);
    const o = eye(Math.cos(a) * 12, Math.sin(a) * 12, 3.4, 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 14, -0.06);
    key(2.3, '#fff2dc', 18);
  } else if (t < TN.turn - 0.02) {
    // From over the top: the star they've drawn.
    const k = sm(seg(go(6) + 0.06, TN.turn));
    const o = eye(lerp(-8, -6, k), 0.5, lerp(19, 23, k));
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + 1, PZ(-0.5), 10, lerp(-0.1, 0.1, k));
    key(2.2, '#fff2dc', 30);
  } else if (t < TN.fall - 0.12) {
    // From in among them, looking straight up: nine points.
    const k = sm(seg(TN.turn, TN.fall - 0.12));
    const o = eye(lerp(-5.2, -4, k), 1.2, 0.7, 0.5);
    camAt(o.x, o.y, o.z, PX(lerp(1.5, -1.2, k)), g0 + lerp(9, 17, k), PZ(lerp(1.5, -1.2, k)), 6, lerp(-0.25, 0.2, k));
    key(3, '#dfe6ff', 20);
  } else if (t < TN.shut - 0.06) {
    // And down they come, from the side.
    const k = seg(TN.fall - 0.12, TN.shut);
    const a = lerp(2.25, 1.75, k);
    const o = eye(Math.cos(a) * 21, Math.sin(a) * 21, 2.2, 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(7.5, 4.6, k), c.az, 14, -0.03);
    key(2.2, '#fff2dc', 28);
  } else if (t < TN.rise + 0.12) {
    // A crown.
    const k = sm(seg(TN.shut - 0.06, TN.rise + 0.12));
    const o = eye(lerp(-15, -17, k), 2, lerp(17, 19, k));
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 12, lerp(0.06, 0, k));
    key(2.2, '#fff2dc', 30);
  } else if (t < TN.rise + 1.05) {
    // You, and who's getting up behind you.
    const k = sm(seg(TN.rise + 0.12, TN.rise + 1.05));
    const o = eye(d + lerp(5.5, 7.5, k), lerp(-5, -8.5, k), p.y - g0 + lerp(0.8, 2.4, k), 0.6);
    camAt(o.x, o.y, o.z, PX(lerp(d, d - 5, k)), p.y + lerp(3, 15, k), PZ(lerp(d, d - 5, k)), lerp(12, 28, k), lerp(0.08, 0, k));
    key(7, '#fff2dc', 16);
  } else if (t < TN.whole - 0.1) {
    // And it isn't only him: from the middle of it, looking up, and round.
    const k = sm(seg(TN.rise + 1.05, TN.whole - 0.1));
    const a = lerp(Math.PI - 0.5, Math.PI + 2.3, k);
    const o = eye(-Math.cos(a) * 2, -Math.sin(a) * 2, 1.5, 1);
    camAt(o.x, o.y, o.z, PX(Math.cos(a) * 14, Math.sin(a) * 14), g0 + 12.5, PZ(Math.cos(a) * 14, Math.sin(a) * 14), 34, lerp(0.1, -0.05, k));
    key(3, '#fff2dc', 40);
  } else if (t < TN.burst + 0.34) {
    // All nine, from up over the roofs; and in the same breath, down.
    const k = seg(TN.whole - 0.1, TN.burst);
    const q = easeOut(seg(TN.burst, TN.burst + 0.34));
    const o = eye(lerp(-47, -32, k) - 3 * q, lerp(25, 16, k), lerp(35, 46, k) + 2 * q, 8);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(15, 4, easeIn(k)), c.az, lerp(16, 20, k), lerp(0.05, -0.02, k));
    key(3, '#fff2dc', 70);
  } else if (t < TN.calm - 0.3) {
    // From between two of them, with it all going up in front.
    const k = easeOut(seg(TN.burst + 0.34, TN.calm - 0.3));
    const o = eye(-lerp(18.5, 21.5, k), lerp(6.7, 7.8, k), lerp(2, 3.4, k), 0.8);
    camAt(o.x, o.y, o.z, PX(0), g0 + lerp(8, 9, k), PZ(0), 28, lerp(-0.05, 0, k));
    key(4, '#fff2dc', 20);
  } else {
    // You; and back, and up, till you can see them all.
    const k = sm(seg(TN.calm - 0.3, TN.end - 0.5));
    const o = eye(d + lerp(5, 17, k), lerp(-2.6, -6.5, k), p.y - g0 + lerp(1.2, 9, k), 0.6);
    camAt(o.x, o.y, o.z, PX(d - 1), p.y + lerp(3.4, 8, k), PZ(d - 1), lerp(18, 26, k), 0);
    key(7, '#fff2dc', 20);
  }
}
defineMove('ninekings', 'The Nine Kings', ninekings, TN.end, 20, 8, 32);
setBlast('ninekings', 17);
