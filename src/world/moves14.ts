/* The Sword of Nine Kings' special move: The Nine Kings. The names light up the blade one at a time, and with each of them
   a king stands up out of the ground. They go through the middle of them, one after another, first to last. And then all
   nine lift their swords together, and it's one sword, and you bring it down. See moves.ts for how a move reads. */
import { act, actOn, apart, blaze, camAt, card, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { draw, felt, heave } from './moves2';
import { HUNG, stage, WARY } from './moves8';
import { type Beat, flow, REST, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffc94a';
const PALE = '#fff1cc';
const BLUE = '#5a86ff';

const TN = {
  names: 0.4, // the first of them lights
  read: 1.2, // and the ninth
  plant: 1.5, // the sword's point into the ground
  first: 1.65, // the first king stands up
  stood: 2.45,
  go: 2.75, // the first goes through
  last: 5.05, // and the ninth
  raise: 5.35, // all nine swords go up
  whole: 5.95, // and are one
  swing: 6.2,
  blow: 6.55,
  calm: 7.45,
  salute: 7.8,
  end: 9,
};
/** Up before the face; into the ground; up over the head, both hands to it; and down. */
const HELD: Partial<Stance> = { drop: 0.04, lean: -0.03, r: [0.12, 0.1, 0.5], l: [0.02, -0.05, 0.52], rt: [0, 1, 0.05], rf: [-0.3, 0, 0], lf: [0.3, 0, 0.05], nod: 0.12 };
const LIFTED: Partial<Stance> = { ...HELD, r: [0.1, 0.6, 0.4], l: [0.05, 0.5, 0.42], rt: [0, -1, 0.1], nod: -0.15 };
const PLANTED: Partial<Stance> = { drop: 0.42, lean: 0.3, r: [0.1, -0.4, 0.62], l: [0.02, -0.45, 0.62], rt: [0, -1, 0.1], rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.35], nod: -0.2 };
const HIGH: Partial<Stance> = { drop: 0.3, lean: -0.3, r: [-0.08, 0.92, 0.1], l: [0.12, 0.88, 0.15], rt: [0, 1, -0.35], rf: [-0.5, 0, -0.4], lf: [0.45, 0, 0.4], nod: -0.3 };
const DOWN: Partial<Stance> = { drop: 0.62, lean: 0.75, r: [-0.02, -0.25, 0.92], l: [0.02, -0.3, 0.9], rt: [0, -0.15, 1], rf: [-0.6, 0, -0.5], lf: [0.5, 0, 0.55], nod: -0.45 };
const EASY: Partial<Stance> = { drop: 0.04, lean: -0.04, twist: -0.1, r: [-0.4, -0.85, 0.15], l: [0.3, -0.88, 0.1], rt: [-0.25, -0.5, 0.8], rf: [-0.34, 0, 0], lf: [0.34, 0, 0.08] };

const N = 9;
const RING = 9;

function ninekings() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = GOLD;
  c.core = PALE;
  const HOME = Math.min(from, -16);
  dark(t < TN.blow ? lerp(0.4, 0.66, sm(seg(TN.plant - 0.12, TN.first))) * sm(seg(0, TN.names)) : 0.5 * (1 - sm(seg(TN.blow + 0.3, TN.calm + 0.4))), '#0b0f2a');
  if (t < TN.end - 0.06) apart();
  showAll();
  slow(t < TN.blow ? 0.03 : lerp(0.3, 0.8, seg(TN.blow + 0.3, TN.calm)));
  blaze(t < TN.calm ? 1 : 1 - seg(TN.calm, TN.end));
  if (on(0)) act('Idle', TN.end, true);

  // ---- You.
  const line: Beat[] = [[0, EASY], [0.3, HELD], [TN.read + 0.02, HELD], [TN.plant - 0.1, LIFTED], [TN.plant, PLANTED], [TN.raise - 0.1, PLANTED], [TN.raise + 0.25, HIGH], [TN.swing, { ...HIGH, lean: -0.42, drop: 0.36 }], [TN.blow - 0.03, DOWN], [TN.calm, { ...DOWN, drop: 0.55 }], [TN.calm + 0.3, EASY], [TN.salute - 0.05, EASY], [TN.salute + 0.2, HELD], [TN.end - 0.3, HELD], [TN.end, EASY]];
  pose(flow(t, line));
  const d = lerp(from, HOME, sm(seg(0, 0.35)));
  stand(PX(d), PZ(d), c.yaw);
  const p = st.p;

  // ---- The names, one at a time, up the blade.
  for (let i = 0; i < N; i++) {
    const at = lerp(TN.names, TN.read, i / (N - 1));
    if (!on(at)) continue;
    const b = c.tip ?? { x: 0, y: 3, z: 0 };
    const q = 0.25 + 0.75 * (i / (N - 1));
    const [x, y, z] = [p.x + lerp(0, b.x, q), p.y + lerp(1.2, b.y, q), p.z + lerp(0, b.z, q)];
    card({ tile: 'cross', x, y, z, size: 1.1 + 0.1 * i, grow: 1.4, life: 0.25, hot: 1, color: i % 2 ? PALE : GOLD });
    sound('shimmer', p.x, p.z, 60, 0.4 + 0.06 * i);
    light(x, y, z, 1.5 + 0.2 * i, 8, 0.2, GOLD);
  }
  if (on(TN.plant)) {
    sound('clang_big', p.x, p.z, 80, 1);
    sound('hit_spell', p.x, p.z, 80, 0.8);
    shake(0.6);
    heave(p.x, p.z, 1.6, 6);
    for (let i = 0; i < 3; i++) shock(p.x, p.z, 14 + 10 * i, 0.7, i * 0.08, i % 2 ? BLUE : GOLD);
  }

  // ---- The nine. Each stands up in his place on the ring, goes across, and stands where he's ended.
  const go = (i: number) => lerp(TN.go, TN.last, Math.pow(i / (N - 1), 0.72));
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
    if (t < b) continue;
    const gone = TN.calm + 0.1 * i;
    const fade = i === N - 1 ? 1 - seg(TN.end - 0.45, TN.end - 0.15) : 1 - seg(gone, gone + 0.3);
    if (fade <= 0) continue;
    const k = t < T - 0.12 ? 0 : easeInOut(seg(T - 0.12, T + 0.12));
    const q = spot(i, lerp(RING, -RING, k));
    const rise = easeOut(seg(b, b + 0.28));
    const back = k >= 1 && t > T + 0.3;
    // (He turns round once he's through. The last of them comes back to you, at the end.)
    const home = i === N - 1 && t > TN.calm + 0.1;
    const x = home ? PX(d + 3.1, 1.1) : q.x;
    const z = home ? PZ(d + 3.1, 1.1) : q.z;
    const toward = home ? { x: p.x, z: p.z } : back || k <= 0 ? { x: c.ax, z: c.az } : spot(i, -RING - 4);
    const e = propTo(i, 'kingecho', x, (home ? ground(x, z) : q.y) - 1.6 * (1 - rise), z, toward.x, 0, toward.z, 3.1, 0.92 * rise * fade, i % 2 ? BLUE : GOLD);
    e.h = home ? (t > TN.salute + 0.15 ? 6 : 0) : t > TN.raise && t < TN.blow + 0.2 ? 6 : t > T - 0.16 && t < T + 0.4 ? 1 + (i % 4) : 0;
    if (on(b)) {
      sound('open', q.x, q.z, 60, 0.4 + 0.04 * i);
      card({ tile: 'column', x: q.x, y: q.y, z: q.z, size: 2.4, tall: 4, life: 0.4, face: 'stand', hot: 0.8, color: i % 2 ? BLUE : GOLD });
      shock(q.x, q.z, 6, 0.4, 0, i % 2 ? BLUE : GOLD);
    }
    // His road, which stays there after him.
    if (t > T - 0.12 && t < TN.raise + 0.35) {
      const a = spot(i);
      const w = (0.16 + 0.75 * Math.exp(-Math.max(0, t - T) * 7)) * (1 - sm(seg(TN.raise, TN.raise + 0.35)));
      propTo(N + i, 'beam', a.x, a.y + 1.5, a.z, q.x, q.y + 1.5, q.z, w, 0.85, i % 2 ? BLUE : GOLD).m = 1;
    }
    if (!on(T)) continue;
    const f = i / (N - 1);
    const s = propTo(20, 'slash', c.ax, g0 + 1.5, c.az, c.ax - Math.sin(angle(i)), g0 + 1.5, c.az - Math.cos(angle(i)), 10, 1, PALE);
    s.h = i % 3 === 1 ? 0.8 : 0.15;
    sound(i % 2 ? 'swing' : 'swing_heavy', c.ax, c.az, 80, 1);
    sound('hit_heavy', c.ax, c.az, 80, 0.6 + 0.3 * f);
    punch(0.25 + 0.25 * f);
    shake(0.4 + 0.3 * f);
    card({ tile: 'flare', x: c.ax, y: g0 + 1.8, z: c.az, size: 7 + 3 * f, grow: 1.4, life: 0.22, hot: 1, color: PALE });
    each((v, j) => {
      chip(v, 0.05);
      if ((i + j) % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.8, i % 2 ? BLUE : GOLD);
    });
  }
  // (And the cut each leaves hanging in the air for a moment.)
  for (let i = 0; i < N; i++) {
    const T = go(i);
    if (t <= T || t > T + 0.2) continue;
    const k = seg(T, T + 0.2);
    const a = angle(i) + Math.PI;
    propTo(20 + (i % 2), 'slash', c.ax + Math.sin(a) * 3 * k, g0 + 1.5, c.az + Math.cos(a) * 3 * k, c.ax + Math.sin(a) * 12, g0 + 1.5, c.az + Math.cos(a) * 12, 9 + 5 * k, 1 - k, PALE).h = i % 3 === 1 ? 0.8 : 0.15;
  }

  // ---- One sword.
  if (on(TN.raise)) {
    sound('charge', p.x, p.z, 120, 1);
    sound('cast_light', p.x, p.z, 120, 0.8);
    lines(0.5);
  }
  if (t > TN.raise && t < TN.calm + 0.2) {
    const made = seg(TN.raise + 0.1, TN.whole);
    const turn = easeIn(seg(TN.swing, TN.blow));
    // (Straight up over you, a little back; and over, and down along the line to them.)
    const a = lerp(-0.22, Math.PI / 2 + 0.03, turn);
    const len = 27 * easeOut(made);
    const hx = PX(d + lerp(0, 1.6, turn));
    const hz = PZ(d + lerp(0, 1.6, turn));
    const hy = p.y + lerp(4.3, 1.2, turn);
    if (len > 1) {
      const s = propTo(22, 'crownblade', hx, hy, hz, hx + Math.sin(c.yaw) * Math.sin(a) * len, hy + Math.cos(a) * len, hz + Math.cos(c.yaw) * Math.sin(a) * len, 2, 1 - seg(TN.blow + 0.55, TN.calm + 0.1), GOLD);
      // (It turns its edge to them as it comes to be whole.)
      s.h = c.yaw + (Math.PI / 2) * sm(seg(TN.whole - 0.1, TN.swing));
      s.k = Math.floor(9 * seg(TN.raise + 0.2, TN.whole) + 0.01);
      s.m = 0.5 + 0.5 * seg(TN.whole, TN.swing);
    }
    // (Each of the nine gives his light to it.)
    if (t < TN.whole) for (let i = 0; i < N; i++) {
      const q = spot(i, -RING);
      const k = seg(TN.raise + 0.05 * i, TN.whole);
      if (k > 0 && k < 1) prop(23 + i, 'orb', lerp(q.x, hx, k), lerp(q.y + 3.6, hy + 9, k) + 5 * Math.sin(k * Math.PI), lerp(q.z, hz, k), 0.5, 1, i % 2 ? BLUE : GOLD);
    }
    if (t < TN.swing && tick(20)) draw({ x: hx, y: hy + 9, z: hz }, 5, 4, Math.floor(t * 30), PALE, 0.25);
  }
  if (on(TN.whole)) {
    sound('clang_big', p.x, p.z, 160, 1);
    flash(0.25);
    punch(0.6);
    shake(0.7);
    light(p.x, p.y + 8, p.z, 12, 50, 0.4, GOLD);
    for (let i = 0; i < 3; i++) shock(p.x, p.z, 16 + 8 * i, 0.5, 0.05 * i, i % 2 ? BLUE : GOLD);
  }
  if (on(TN.swing + 0.05)) sound('swing_heavy', p.x, p.z, 160, 1);
  if (on(TN.blow)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.13);
    felt(1);
    flash(0.45);
    // The furrow it leaves: all the way from you to well past them.
    for (let i = 0; i < 6; i++) crater(PX(d + 7 + i * 4.2), PZ(d + 7 + i * 4.2), 3.2 + (i === 2 || i === 3 ? 1.6 : 0));
    for (let i = 0; i < 9; i++) {
      const s = d + 5 + i * 2.8;
      heave(PX(s, i % 2 ? 1.6 : -1.6), PZ(s, i % 2 ? 1.6 : -1.6), 3.4, 5);
      card({ tile: 'column', x: PX(s), y: g0 - 0.2, z: PZ(s), size: 5, tall: 11 + 4 * rnd(i, 4), life: 0.6, delay: 0.02 * i, face: 'stand', hot: 0.9, color: i % 2 ? GOLD : PALE });
    }
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 16 + 9 * i, 0.6, 0.05 * i, i % 2 ? BLUE : GOLD);
    sparks(c.ax, g0 + 1.5, c.az, 60, 17, { life: 1.3, size: 0.42, color: '#ffffff', fadeTo: GOLD, gravity: 12, drag: 0.9 }, true);
    light(c.ax, g0 + 4, c.az, 16, 60, 0.6, GOLD);
    each((v, i) => {
      finish(v, 0.4);
      hitFx(vx(v), midY(v), vz(v), 2.8, PALE);
      const side = rnd(i, 7) < 0.5 ? -1 : 1;
      fling(v, PX(-6, side * 2), PZ(-6, side * 2), 9 + 3 * rnd(i, 100), 10 + 3 * rnd(i, 101));
    });
  }
  // A wall of light, standing along the cut.
  if (t >= TN.blow && t < TN.blow + 0.8) {
    const k = seg(TN.blow, TN.blow + 0.8);
    propTo(33, 'beam', PX(d + 3), g0 + 0.6, PZ(d + 3), PX(d + 30), g0 + 0.6, PZ(d + 30), 3.4 * (1 - easeIn(k)), 0.9 * (1 - k * k), GOLD);
  }
  for (let i = 0; i < N - 1; i++) {
    if (!on(TN.calm + 0.1 * i)) continue;
    const q = spot(i, -RING);
    sparks(q.x, q.y + 1.6, q.z, 14, 2.5, { life: 1.3, size: 0.3, color: '#ffffff', fadeTo: i % 2 ? BLUE : GOLD, gravity: -3, drag: 1.4 });
    sound('shimmer', q.x, q.z, 60, 0.4);
  }
  if (on(TN.salute + 0.15)) {
    // (He puts his sword up to you; and you to him.)
    sound('block', p.x, p.z, 50, 0.7);
    const b = c.tip ?? { x: 0, y: 3, z: 0 };
    card({ tile: 'cross', x: p.x + b.x, y: p.y + b.y, z: p.z + b.z, size: 1.8, grow: 1.5, life: 0.35, hot: 1, color: '#ffffff' });
  }

  // ---- Those in the middle: turned about to each as he comes, and knocked from one to the next.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', TN.end, true);
    if (t >= TN.blow) return;
    let n = -1;
    while (n < N - 1 && t >= go(n + 1)) n++;
    const s = spot(Math.min(N - 1, n + 1));
    v.u.yaw = t < TN.first ? Math.atan2(p.x - v.hx, p.z - v.hz) : Math.atan2(s.x - v.hx, s.z - v.hz);
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 4.5);
    const inn = sm(seg(TN.first, TN.go));
    const knock = n < 0 ? 0 : Math.exp(-(t - go(n)) * 9);
    const a = n < 0 ? 0 : angle(n) + Math.PI;
    const lift = 0.12 * Math.max(0, n) + 1.4 * sm(seg(TN.raise, TN.whole));
    hold(v, lerp(v.hx, c.ax + ((v.hx - c.ax) / far) * r, inn) + Math.sin(a) * knock, g0 + (n < 0 ? 0 : lift + 0.5 * knock), lerp(v.hz, c.az + ((v.hz - c.az) / far) * r, inn) + Math.cos(a) * knock);
    if (v.big) return;
    v.stance = n < 0 ? { ...REST, ...WARY } : { ...REST, ...HUNG, tip: 0.5 * knock * (i % 2 ? 1 : -1) };
  });

  // ---- The shots.
  if (t < TN.plant - 0.12) {
    // Up the blade, past your face.
    const k = sm(seg(0, TN.plant - 0.12));
    const o = eye(d + lerp(3.6, 2.9, k), lerp(-1.6, -0.9, k), p.y - g0 + lerp(1.1, 1.7, k), 0.5);
    camAt(o.x, o.y, o.z, p.x, up(lerp(0.7, 0.98, k)), p.z, 2, lerp(-0.05, 0.02, k));
    key(9, '#fff2dc', 12);
  } else if (t < TN.go - 0.2) {
    // They stand up all round.
    const k = seg(TN.plant - 0.12, TN.go - 0.2);
    const a = lerp(Math.PI - 0.75, Math.PI + 0.35, k);
    const o = eye(Math.cos(a) * 15, Math.sin(a) * 15, lerp(2.2, 4.4, k), 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2.4, c.az, 18, 0);
    key(2.2, '#dfe6ff', 24);
  } else if (t < go(3) + 0.12) {
    // The first of them, from low down.
    const k = seg(TN.go - 0.2, go(3) + 0.12);
    const a = lerp(2.1, 2.5, k);
    const o = eye(Math.cos(a) * 11.5, Math.sin(a) * 11.5, 2, 1.2);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 14, 0.05);
    key(2.3, '#fff2dc', 18);
  } else if (t < go(6) + 0.08) {
    const k = seg(go(3) + 0.12, go(6) + 0.08);
    const a = lerp(-2.4, -2.0, k);
    const o = eye(Math.cos(a) * 12, Math.sin(a) * 12, 3.4, 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 14, -0.06);
    key(2.3, '#fff2dc', 18);
  } else if (t < TN.raise) {
    // From over the top: the star they've drawn.
    const k = sm(seg(go(6) + 0.08, TN.raise));
    const o = eye(lerp(-8, -6, k), 0.5, lerp(20, 23, k));
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + 1, PZ(-0.5), 10, lerp(-0.1, 0.1, k));
    key(2.2, '#fff2dc', 30);
  } else if (t < TN.swing) {
    // Up at you, and what's over you.
    const k = sm(seg(TN.raise, TN.swing));
    const o = eye(d + lerp(15, 18, k), lerp(-10, -13, k), lerp(1.4, 2, k), 0.8);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(4, 11, k), p.z, 24, 0.05);
    key(8, '#fff2dc', 16);
  } else if (t < TN.calm - 0.1) {
    // From out to the side, for the whole length of it.
    const k = sm(seg(TN.swing, TN.calm - 0.1));
    const o = eye(lerp(-5, -4, k), lerp(-23, -26, k), lerp(6, 8, k), 2);
    camAt(o.x, o.y, o.z, PX(-4), g0 + lerp(7, 3, sm(seg(TN.swing, TN.blow))), PZ(-4), 18, 0);
    key(2.2, '#fff2dc', 34);
  } else {
    // The two of you.
    const k = sm(seg(TN.calm - 0.1, TN.end));
    const o = eye(d + 1.6, lerp(-4.6, -4, k), p.y - g0 + 1.6, 0.8);
    camAt(o.x, o.y, o.z, PX(d + 1.5, 0.4), up(0.62), PZ(d + 1.5, 0.4), 2, 0);
    key(8, '#fff2dc', 12);
  }
}
const easeInOut = (k: number) => k * k * (3 - 2 * k);
defineMove('ninekings', 'The Nine Kings', ninekings, TN.end, 20, 8);
setBlast('ninekings', 12);
