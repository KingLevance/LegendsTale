/* The Puppet Strings' special move: Curtain Call. The lights go down; a spot comes up; and two great crosses come down out
   of the dark with a thread for every hand. They dance, whether they will or no, and all in step. They take their bow.
   You take yours. And then you cut the strings. See moves.ts for how a move reads. */
import { act, aside, actOn, apart, camAt, card, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, hold, impact, key, lerp, light, lines, midY, on, pose, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { felt, heave } from './moves2';
import { FLAT, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const THREAD = '#ff5d8f';
const PALE = '#ffe3ec';
const ROSE = '#e0214f';

const CC = {
  clap: 0.45, // the lights go down
  spot: 0.8,
  tied: 1.55, // the crosses come down, and every thread finds a hand
  dance: 1.95,
  step: 0.42, // one figure of it
  bow: 4.47,
  mine: 5.05, // and yours
  up: 5.75, // drawn up into the dark
  snip: 6.75,
  land: 7.25,
  rose: 8.1,
  end: 8.7,
};
const SHOW: Partial<Stance> = { drop: 0.1, lean: -0.12, r: [-0.85, 0.35, 0.3], l: [0.85, 0.35, 0.3], rf: [-0.32, 0, 0], lf: [0.32, 0, 0.1], nod: -0.15 };
const CLASP: Partial<Stance> = { drop: 0.08, lean: 0.05, r: [0.1, 0.2, 0.72], l: [-0.1, 0.2, 0.72], rf: [-0.3, 0, 0], lf: [0.3, 0, 0.1], nod: 0.1 };
/** Working them: one hand up and the other down. */
const PLAY_A: Partial<Stance> = { drop: 0.12, lean: 0.04, twist: 0.12, tip: 0.08, r: [-0.4, 0.4, 0.62], l: [0.4, -0.15, 0.75], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1] };
const PLAY_B: Partial<Stance> = { drop: 0.12, lean: 0.04, twist: -0.12, tip: -0.08, r: [-0.4, -0.15, 0.75], l: [0.4, 0.4, 0.62], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1] };
const BOW: Partial<Stance> = { drop: 0.16, lean: 1.05, r: [0.12, -0.35, 0.55], l: [0.85, 0.25, -0.3], rf: [-0.22, 0, 0.18], lf: [0.3, 0, -0.42], nod: 0.35 };
const HEAVE: Partial<Stance> = { drop: 0.1, lean: -0.3, r: [-0.35, 0.92, 0.1], l: [0.35, 0.92, 0.1], rf: [-0.45, 0, -0.1], lf: [0.45, 0, 0.15], nod: -0.35 };
const SNIP: Partial<Stance> = { drop: 0.08, lean: 0.02, twist: 0.25, r: [-0.15, 0.3, 0.88], l: [0.45, -0.75, 0], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1], nod: 0.1 };
const CATCH: Partial<Stance> = { drop: 0.05, lean: -0.05, r: [-0.45, 0.55, 0.55], l: [0.35, -0.85, 0.05], rf: [-0.34, 0, 0], lf: [0.34, 0, 0.1], nod: -0.2 };

/** The dance: four figures, and they all know it. */
const KICK_L: Partial<Stance> = { drop: 0.05, lean: -0.18, tip: 0.12, r: [-0.75, 0.6, 0.15], l: [0.75, 0.6, 0.15], rf: [-0.1, 0, 0], lf: [0.2, 0.62, 0.62] };
const KICK_R: Partial<Stance> = { drop: 0.05, lean: -0.18, tip: -0.12, r: [-0.75, 0.6, 0.15], l: [0.75, 0.6, 0.15], rf: [-0.2, 0.62, 0.62], lf: [0.1, 0, 0] };
const SWAY_L: Partial<Stance> = { drop: 0.3, lean: 0.05, tip: -0.35, r: [-0.3, 0.95, 0.05], l: [0.9, -0.1, 0.2], rf: [-0.35, 0, 0], lf: [0.65, 0, 0.1], look: 0.4 };
const SWAY_R: Partial<Stance> = { drop: 0.3, lean: 0.05, tip: 0.35, r: [-0.9, -0.1, 0.2], l: [0.3, 0.95, 0.05], rf: [-0.65, 0, 0.1], lf: [0.35, 0, 0], look: -0.4 };
const TWIRL: Partial<Stance> = { drop: 0, lean: -0.05, r: [-0.12, 1, 0], l: [0.12, 1, 0], rf: [-0.08, 0, 0], lf: [0.16, 0.45, -0.1] };
const FIGURES = [KICK_L, KICK_R, KICK_L, SWAY_L, SWAY_R, TWIRL];
const LIMP: Partial<Stance> = { ...HUNG, lean: 0.25, r: [-0.5, 0.85, 0.05], l: [0.5, 0.85, 0.05], rf: [-0.15, -0.95, 0.1], lf: [0.15, -0.95, -0.05], nod: 0.6 };

function curtaincall() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = THREAD;
  c.core = PALE;
  const HOME = Math.min(from, -12.5);
  const night = sm(seg(CC.clap, CC.clap + 0.12));
  // (Not so dark where the shot is on you: your face is wanted.)
  const mine = (t > CC.mine - 0.1 && t < CC.up - 0.02) || (t > CC.snip - 0.42 && t < CC.snip + 0.1);
  dark(t < CC.land ? (mine ? 0.45 : 0.8) * night : 0.8 * (1 - sm(seg(CC.land + 0.3, CC.end - 0.4))), '#0c0410');
  if (t < CC.end - 0.06) apart();
  // (Whoever stands close is out of the way of the opening: it's shot from in front.)
  if (t >= CC.spot - 0.02) showAll();
  else aside();
  slow(t < CC.land ? 0.03 : lerp(0.3, 0.8, seg(CC.land + 0.2, CC.rose)));
  if (on(0)) act('Idle', CC.end, true);
  /** Which figure of the dance they're at, and how far through it. */
  const fig = Math.floor((t - CC.dance) / CC.step);
  const thru = (t - CC.dance) / CC.step - fig;
  const dancing = t >= CC.dance && t < CC.bow;

  // ---- The caster.
  const line: Beat[] = [[0, SHOW], [CC.clap - 0.1, SHOW], [CC.clap, CLASP], [CC.spot, CLASP], [CC.spot + 0.3, HEAVE], [CC.tied, HEAVE], [CC.tied + 0.2, PLAY_A]];
  for (let i = 0; CC.dance + i * CC.step < CC.bow - 0.1; i++) line.push([CC.dance + i * CC.step + 0.16, i % 2 ? PLAY_B : PLAY_A]);
  line.push([CC.bow, PLAY_A], [CC.bow + 0.25, { ...PLAY_A, r: [-0.3, -0.5, 0.7], l: [0.3, -0.5, 0.7] }], [CC.mine, SHOW], [CC.mine + 0.22, BOW], [CC.up - 0.12, BOW], [CC.up + 0.1, HEAVE], [CC.snip - 0.45, HEAVE], [CC.snip - 0.2, SNIP], [CC.land + 0.3, SNIP], [CC.rose - 0.25, { ...CATCH, r: [-0.4, -0.4, 0.5] }], [CC.rose, CATCH], [CC.end - 0.2, CATCH]);
  pose(flow(t, line));
  // (They're moved while the shot changes: never slid back with the lens on them.)
  const d = t < CC.spot - 0.02 ? from : HOME;
  // (Turned to the house for the bow: the house is behind you.)
  const round = sm(seg(CC.mine - 0.25, CC.mine)) * (1 - sm(seg(CC.up - 0.1, CC.up + 0.12)));
  const after = sm(seg(CC.land + 0.25, CC.land + 0.6));
  stand(PX(d), PZ(d), c.yaw + Math.PI * round + 0.9 * Math.PI * after);
  const p = st.p;

  // ---- The house lights.
  if (on(CC.clap)) {
    sound('clang_big', p.x, p.z, 60, 0.5);
    sound('slam', p.x, p.z, 60, 0.5);
    shake(0.3);
  }
  const spot = easeOut(seg(CC.spot, CC.spot + 0.08)) * (1 - seg(CC.land, CC.land + 0.4));
  if (spot > 0) {
    for (const s of [-1, 1]) propTo(0 + (s > 0 ? 1 : 0), 'beam', PX(-4, s * 11), g0 + 26, PZ(-4, s * 11), PX(0.5, -s * 1.6), g0, PZ(0.5, -s * 1.6), 2.4 * spot, 0.1 * spot, s > 0 ? '#ffd9e4' : '#ffe9c4').m = 2;
    light(c.ax, g0 + 6, c.az, 4.5 * spot, 26, 0.08, '#ffe6d8');
    if (tick(4)) card({ tile: 'light', x: c.ax, y: g0 + 0.15, z: c.az, size: 15, life: 0.4, face: 'ground', hot: 0.2, alpha: 0.2, color: '#ffe0d0', even: true });
  }
  if (on(CC.spot)) {
    sound('open', c.ax, c.az, 80, 1);
    shake(0.2);
  }

  // ---- The crosses: down out of the dark, one each side; they rock as the dance goes; and up again with everyone.
  const HEIGHT = 11;
  const lift = 9 * sm(seg(CC.up, CC.up + 0.55)) + 0.25 * Math.sin(t * 9) * seg(CC.up + 0.5, CC.up + 0.7);
  const down = easeOut(seg(CC.spot + 0.1, CC.tied - 0.15));
  const cut = t >= CC.snip;
  const rock = dancing ? 0.42 * Math.sin((fig + thru) * Math.PI) : 0;
  const crossAt = (s: number) => {
    const swing = dancing ? 0.7 * Math.sin((fig + thru) * Math.PI + (s > 0 ? Math.PI : 0)) : 0;
    return { x: PX(0, s * 2.7), y: g0 + lerp(26, HEIGHT, down) + swing + lift + (cut ? 14 * easeIn(seg(CC.snip, CC.snip + 0.7)) : 0), z: PZ(0, s * 2.7) };
  };
  if (t > CC.spot + 0.1 && t < CC.snip + 0.7) for (const s of [-1, 1]) {
    const o = crossAt(s);
    const k = propTo(2 + (s > 0 ? 1 : 0), 'cross', o.x, o.y, o.z, o.x + Math.sin(c.yaw), o.y, o.z + Math.cos(c.yaw), 7.5, 1, THREAD);
    k.h = rock * s;
    k.k = dancing ? 0.2 * Math.cos((fig + thru) * Math.PI) : 0;
  }
  const threads = seg(CC.tied - 0.3, CC.tied);
  if (on(CC.tied - 0.3)) sound('swing', c.ax, c.az, 70, 0.8);
  if (on(CC.tied)) {
    sound('bow', c.ax, c.az, 80, 1);
    flash(0.12);
    shake(0.6);
    punch(0.4);
    each((v) => {
      chip(v, 0.05);
      card({ tile: 'flare', x: vx(v), y: midY(v), z: vz(v), size: 3, grow: 1.4, life: 0.2, hot: 1, color: PALE });
    });
  }
  // Every figure of it, on the beat.
  if (dancing && thru * CC.step < 0.2) for (let i = 0; i < 6; i++) if (on(CC.dance + i * CC.step + 0.01)) {
    sound('drum', c.ax, c.az, 80, 0.6);
    sound(i % 2 ? 'tap' : 'coin', c.ax, c.az, 80, 0.7);
    shake(0.22);
    shock(c.ax, c.az, 12, 0.35, 0, i % 2 ? PALE : THREAD);
    each((v) => {
      chip(v, 0.045);
      sparks(vx(v), g0 + 0.2, vz(v), 5, 4, { life: 0.4, size: 0.18, color: PALE, fadeTo: THREAD, gravity: 6, drag: 2 }, true);
    });
  }
  // Roses, thrown from the dark.
  if (t > CC.bow && t < CC.up + 0.3 && tick(15)) for (let i = 0; i < 2; i++) {
    const n = Math.floor(t * 30) * 2 + i;
    card({ tile: 'puff', body: 1, stretch: 1.9, x: PX(HOME * rnd(n, 1) * 1.2), y: g0 + 6, z: PZ(HOME * rnd(n, 1) * 1.2, (rnd(n, 2) - 0.5) * 12), size: 0.34, life: 1.5, vy: -3.6, vx: (rnd(n, 3) - 0.5) * 2, spin: 5, hot: 0, color: n % 3 ? ROSE : '#ff9ab8' });
  }
  if (on(CC.mine)) sound('shimmer', p.x, p.z, 60, 0.6);
  if (on(CC.up)) {
    sound('swing_heavy', c.ax, c.az, 80, 1);
    sound('charge', c.ax, c.az, 80, 0.7);
    shake(0.5);
    lines(0.4);
  }
  if (on(CC.snip)) {
    // Snip.
    sound('block', p.x, p.z, 80, 1);
    sound('bow', c.ax, c.az, 80, 1);
    flash(0.1);
    punch(0.7);
    const x = p.x + Math.sin(p.yaw) * 0.9;
    const z = p.z + Math.cos(p.yaw) * 0.9;
    card({ tile: 'cross', x, y: up(0.75), z, size: 2.2, grow: 1.5, life: 0.25, hot: 1, color: '#ffffff' });
    each((v) => sparks(vx(v), midY(v) + 2, vz(v), 10, 5, { life: 0.5, size: 0.2, color: PALE, fadeTo: THREAD, gravity: 8, drag: 1.4 }));
  }
  if (on(CC.land)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    sound('slam', c.ax, c.az, 90, 1);
    impact(0.12);
    felt(0.9);
    flash(0.25);
    crater(c.ax, c.az, 6.5);
    heave(c.ax, c.az, 6.5, 10);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 15 + 8 * i, 0.55, 0.05 * i, i % 2 ? PALE : THREAD);
    for (let i = 0; i < 40; i++) {
      const a = rnd(i, 61) * TAU;
      card({ tile: 'puff', body: 1, stretch: 1.9, x: c.ax, y: g0 + 1, z: c.az, size: 0.3 + 0.3 * rnd(i, 62), life: 2, vx: Math.sin(a) * 9 * rnd(i, 63), vz: Math.cos(a) * 9 * rnd(i, 63), vy: 5 + 6 * rnd(i, 64), spin: 6, hot: 0, color: i % 3 ? ROSE : '#ff9ab8' });
    }
    each((v, i) => {
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 2.6);
      fling(v, c.ax, c.az, 5 + 3 * rnd(i, 100), 6 + 2 * rnd(i, 101));
    });
  }
  // One of them comes your way.
  if (t > CC.rose - 0.9 && t < CC.end) {
    const k = seg(CC.rose - 0.9, CC.rose);
    const hx = p.x - Math.cos(p.yaw) * 0.42 + Math.sin(p.yaw) * 0.62;
    const hz = p.z + Math.sin(p.yaw) * 0.42 + Math.cos(p.yaw) * 0.62;
    if (tick(30)) card({ tile: 'puff', body: 1, stretch: 1.9, x: lerp(p.x + 3, hx, k), y: lerp(up(0.7) + 3.5, up(0.98), k * k), z: lerp(p.z + 2, hz, k), size: 0.4, life: 0.05, rot: k * 9, hot: 0, color: ROSE });
    if (on(CC.rose)) {
      sound('pickup', p.x, p.z, 40, 0.8);
      card({ tile: 'glint', x: hx, y: up(1), z: hz, size: 1.4, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    }
  }

  // ---- The company: in two rows, facing the house.
  const count = c.victims.length;
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', CC.end, true);
    if (t >= CC.land) return;
    const cols = Math.min(4, count);
    const row = Math.floor(i / cols);
    const inRow = Math.min(cols, count - row * cols);
    const side = ((i % cols) - (inRow - 1) / 2) * 2.5;
    const k = sm(seg(CC.tied, CC.dance));
    const drift = dancing && (fig === 3 || fig === 4) ? (fig === 3 ? -1 : 1) * 0.7 * Math.sin(Math.PI * Math.min(1, thru * 1.6)) : 0;
    const x = lerp(v.hx, PX(0.6 + row * 2.6, side + drift), k);
    const z = lerp(v.hz, PZ(0.6 + row * 2.6, side + drift), k);
    let h = 0.5 * Math.sin(Math.PI * k);
    if (dancing) h = 0.55 * Math.abs(Math.sin(Math.PI * thru));
    h += lift * (1 + 0.12 * Math.sin(i * 2.1)) * 0.95;
    if (cut) h *= 1 - easeIn(seg(CC.snip + 0.03, CC.land - 0.02));
    v.u.yaw = Math.atan2(PX(HOME) - v.hx, PZ(HOME) - v.hz) + (dancing && fig === 5 ? TAU * sm(Math.min(1, thru * 1.1)) : 0) + (t > CC.up ? 0.35 * Math.sin(t * 2.6 + i * 1.7) * seg(CC.up, CC.up + 0.4) : 0);
    if (t >= CC.dance) v.u.yaw += (c.yaw + Math.PI - Math.atan2(PX(HOME) - v.hx, PZ(HOME) - v.hz));
    hold(v, x, g0 + h, z);
    // Its two threads, wrist to cross.
    if (threads > 0 && !cut && i < 8) for (const s of [-1, 1]) {
      const o = crossAt(s);
      const yaw = v.u.yaw;
      const hx = x + Math.cos(yaw) * s * 0.62 * v.u.def.scale;
      const hz = z - Math.sin(yaw) * s * 0.62 * v.u.def.scale;
      const hy = g0 + h + 1.9 * v.u.def.scale;
      const fromX = o.x + Math.cos(c.yaw) * (side * 0.35);
      const fromZ = o.z - Math.sin(c.yaw) * (side * 0.35);
      propTo(6 + i * 2 + (s > 0 ? 1 : 0), 'beam', fromX, o.y, fromZ, lerp(fromX, hx, threads), lerp(o.y, hy, threads), lerp(fromZ, hz, threads), 0.05, 0.95, i % 2 ? PALE : THREAD).m = 2;
    }
    if (v.big) return;
    if (t < CC.tied) v.stance = flow(t, [[0, WARY], [CC.clap, WARY], [CC.clap + 0.25, { ...WARY, look: i % 2 ? 0.9 : -0.9, nod: -0.2 }], [CC.tied - 0.02, { ...WARY, nod: -0.5 }]]);
    else if (t < CC.dance) v.stance = flow(t, [[CC.tied, { ...WARY, nod: -0.5 }], [CC.tied + 0.1, LIMP], [CC.dance, TWIRL]]);
    else if (dancing) {
      const was = fig > 0 ? FIGURES[Math.min(5, fig - 1)] : TWIRL;
      v.stance = flow(thru, [[0, was], [0.38, FIGURES[Math.min(5, fig)]], [1, FIGURES[Math.min(5, fig)]]]);
    } else if (t < CC.up) v.stance = flow(t, [[CC.bow, TWIRL], [CC.bow + 0.22, SHOW], [CC.bow + 0.42, BOW], [CC.up - 0.05, BOW]]);
    else if (!cut) v.stance = flow(t, [[CC.up - 0.05, BOW], [CC.up + 0.15, LIMP], [CC.snip, LIMP]]);
    else v.stance = flow(t, [[CC.snip, LIMP], [CC.snip + 0.12, { ...HUNG, nod: 0.7, lean: 0.2 }], [CC.land - 0.05, FLAT]]);
  });

  // ---- The shots.
  if (t < CC.spot - 0.02) {
    const k = sm(seg(0, CC.spot));
    const o = eye(d + lerp(4, 3.4, k), lerp(-1.4, -1.1, k), 1.3, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.55), p.z, 2, 0);
    key(3, '#fff2dc', 8);
  } else if (t < CC.dance - 0.02) {
    // From the stalls: the crosses come down.
    const k = sm(seg(CC.spot, CC.dance));
    const o = eye(-15, lerp(-2.5, -1.5, k), 2.2, 1.3);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(3, 5.6, k), c.az, 14, 0);
    key(2.2, '#fff2dc', 24);
  } else if (t < CC.dance + CC.step * 3) {
    // The front row.
    const k = seg(CC.dance, CC.dance + CC.step * 3);
    const o = eye(-7.6, lerp(-2.4, 2.4, sm(k)), 1.3, 0.8);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1.7, c.az, 6, 0);
    key(2.6, '#fff2dc', 14);
  } else if (t < CC.bow - 0.02) {
    // From behind you, your hands and all of them together.
    const k = sm(seg(CC.dance + CC.step * 3, CC.bow));
    const o = eye(d - 3.6, lerp(1.8, 1.3, k), 2.7, 1.4);
    camAt(o.x, o.y, o.z, PX(-2), g0 + 3.3, PZ(-2), 8, 0);
    key(2.6, '#fff2dc', 22);
  } else if (t < CC.mine - 0.1) {
    const o = eye(-8.4, 0, 1.6, 0.9);
    camAt(o.x, o.y, o.z, c.ax, g0 + 1.5, c.az, 6, 0);
    key(2.6, '#fff2dc', 15);
  } else if (t < CC.up - 0.02) {
    // Yours: from the house, with them behind you.
    const k = sm(seg(CC.mine - 0.1, CC.up));
    const o = eye(d - lerp(4.2, 3.7, k), -0.9, 1.3, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.5), p.z, 4, 0);
    key(7, '#fff2dc', 8);
  } else if (t < CC.snip - 0.42) {
    const o = eye(-12, 7, 1.6, 1);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2.5 + lift * 0.75, c.az, 14, 0.03);
    key(2.4, '#fff2dc', 24);
  } else if (t < CC.snip + 0.1) {
    // Two fingers.
    const o = eye(d + 2.5, -1.5, 1.75, 0.9);
    camAt(o.x, o.y, o.z, p.x + Math.sin(c.yaw) * 0.35, up(0.72), p.z + Math.cos(c.yaw) * 0.35, -4, 0);
    key(7, '#fff2dc', 6);
  } else if (t < CC.land + 0.62) {
    const o = eye(-15, 8, 2.6, 1.6);
    const k = easeIn(seg(CC.snip, CC.land));
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(9, 1.8, k), c.az, 14, 0);
    key(2.4, '#fff2dc', 28);
  } else {
    const k = sm(seg(CC.land + 0.62, CC.end));
    const o = eye(d - lerp(3.6, 3, k), lerp(-0.5, -0.2, k), p.y - g0 + 1.35, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 0, 0);
    key(2.8, '#fff2dc', 7);
  }
}
defineMove('curtaincall', 'Curtain Call', curtaincall, CC.end, 18, 8);
setBlast('curtaincall', 13);
