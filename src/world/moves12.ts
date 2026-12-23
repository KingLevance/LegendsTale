/* The Dawnglass Mirror's special move: A Thousand Dawns. Eight great mirrors stand up round them. You catch the first light
   of a morning on your own, and let it go: it leaps from glass to glass through the middle of them till there's no room
   left between, and then all of it goes up at once. See moves.ts for how a move reads. */
import { act, aside, actOn, apart, camAt, card, chip, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { draw, felt, heave } from './moves2';
import { CRANED, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const DAWN = '#ffc766';
const PALE = '#fff3d4';

const TD = {
  tap: 0.5, // its foot struck on the ground
  ring: 0.95, // the first of the eight stands up
  stood: 1.95,
  shaft: 2.35, // the light comes down
  tilt: 3.2, // and is turned on them
  last: 5.0, // the last of the eight leaps
  full: 5.55, // every glass blazing
  blow: 6.0,
  calm: 6.9,
  wink: 7.7,
  end: 8.3,
};
const PLANT: Partial<Stance> = { drop: 0.3, lean: 0.2, r: [-0.4, -0.7, 0.2], l: [0.12, -0.6, 0.6], rf: [-0.5, 0, -0.25], lf: [0.45, 0, 0.3], nod: -0.1 };
const LIFTED: Partial<Stance> = { drop: 0.08, lean: -0.15, r: [-0.5, -0.6, 0.1], l: [0.15, 0.55, 0.65], rf: [-0.45, 0, -0.2], lf: [0.4, 0, 0.2], nod: -0.2 };
const HIGH: Partial<Stance> = { drop: 0.04, lean: -0.3, r: [0.0, 0.75, 0.45], l: [0.15, 0.92, 0.3], rf: [-0.45, 0, -0.2], lf: [0.4, 0, 0.25], nod: -0.5 };
const TURNED: Partial<Stance> = { drop: 0.42, lean: 0.12, twist: -0.1, r: [0.08, -0.05, 0.8], l: [0.08, 0.02, 0.85], rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.45], nod: 0.05 };
const PUSH: Partial<Stance> = { ...TURNED, drop: 0.5, lean: 0.3, l: [0.05, 0.08, 0.96], r: [0.1, 0, 0.9] };
const TURN_AWAY: Partial<Stance> = { drop: 0.05, lean: 0, twist: 0.3, r: [-0.35, -0.85, 0.15], l: [0.25, -0.6, 0.55], rf: [-0.36, 0, 0], lf: [0.36, 0, 0.1] };
/** Looking into it, and putting the hat straight. */
const VAIN: Partial<Stance> = { drop: 0.04, lean: 0.02, twist: 0.1, r: [-0.28, 0.72, 0.28], l: [0.2, 0.1, 0.78], rf: [-0.34, 0, 0.05], lf: [0.36, 0, -0.05], nod: 0.05, look: 0.15 };
/** An arm thrown up before the eyes. */
const DAZZLED: Partial<Stance> = { drop: 0.35, lean: -0.15, r: [0.1, 0.32, 0.6], l: [0.7, -0.1, 0.35], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.3], nod: 0.5, look: 0.4 };

const N = 8;
const RING = 10.5;
const SIZE = 5.2;

function thousanddawns() {
  const { c, t, PX, PZ, g0, eye, from, tick } = stage();
  c.color = DAWN;
  c.core = PALE;
  const HOME = Math.min(from, -17.5);
  dark(t < TD.blow ? 0.68 * sm(seg(0, TD.tap)) - 0.15 * sm(seg(TD.tilt, TD.last)) : 0.53 * (1 - sm(seg(TD.blow + 0.3, TD.end - 0.5))), '#0a0c22');
  if (t < TD.end - 0.06) apart();
  // (Whoever stands close is out of the way of the opening: it's shot from in front.)
  if (t >= TD.ring - 0.02) showAll();
  else aside();
  slow(t < TD.blow ? 0.03 : lerp(0.3, 0.8, seg(TD.blow + 0.3, TD.calm)));
  if (on(0)) act('Idle', TD.end, true);

  // ---- The caster.
  const line: Beat[] = [[0, TURNED], [0.3, { ...PLANT, drop: 0.08, l: [0.15, 0.1, 0.7] }], [TD.tap - 0.06, { ...PLANT, drop: 0.08, l: [0.15, 0.1, 0.7] }], [TD.tap, PLANT], [TD.stood, PLANT], [TD.stood + 0.25, LIFTED], [TD.shaft, HIGH], [TD.tilt - 0.18, HIGH], [TD.tilt, TURNED], [TD.last, TURNED], [TD.full - 0.1, TURNED], [TD.full, PUSH], [TD.blow + 0.4, PUSH], [TD.calm, TURN_AWAY], [TD.calm + 0.4, VAIN], [TD.end, VAIN]];
  pose(flow(t, line));
  // (They're moved while the shot changes: never slid back with the lens on them.)
  const d = t < TD.ring - 0.02 ? from : HOME;
  stand(PX(d), PZ(d), c.yaw + (t > TD.blow + 0.4 ? 0.5 * sm(seg(TD.blow + 0.4, TD.calm)) : 0));
  const p = st.p;
  /** The face of the one you carry. */
  const own = { x: p.x + Math.sin(p.yaw) * 0.85, y: up(t > TD.stood + 0.1 && t < TD.tilt - 0.1 ? 0.98 : 0.66), z: p.z + Math.cos(p.yaw) * 0.85 };

  // ---- The eight. (The one straight across from you is the first the light meets.)
  const spot = (i: number) => {
    const a = c.yaw + ((i + 0.5) / N) * TAU;
    const x = c.ax + Math.sin(a) * RING;
    const z = c.az + Math.cos(a) * RING;
    return { x, y: Math.max(g0, ground(x, z)) + SIZE * 0.52, z };
  };
  const born = (i: number) => lerp(TD.ring, TD.stood - 0.25, i / (N - 1));
  // Its road: across and across, so that every leap goes by the middle.
  const road = [0, 3, 6, 1, 4, 7, 2, 5];
  const leap = (j: number) => lerp(TD.tilt + 0.12, TD.last, Math.pow(j / N, 0.7));
  const gone = t >= TD.blow;
  for (let i = 0; i < N; i++) {
    const b = born(i);
    if (t < b || gone) continue;
    const s = spot(i);
    const k = easeOut(seg(b, b + 0.22));
    const m = propTo(i, 'glass', s.x, s.y - (1 - k) * SIZE, s.z, c.ax, s.y, c.az, SIZE * (0.4 + 0.6 * k), 1, DAWN);
    const j = road.indexOf(i);
    const lit = leap(j);
    // (Lit as the light reaches it; and filling, at the end.)
    m.k = t < lit ? 0.12 : lerp(0.4, 0.62, seg(TD.last, TD.full)) + 0.5 * Math.exp(-(t - lit) * 7) + 0.5 * easeIn(seg(TD.full, TD.blow));
    if (on(b)) {
      sound('open', s.x, s.z, 70, 0.6);
      sound('shimmer', s.x, s.z, 70, 0.5);
      heave(s.x, s.z, 1.6, 4);
      card({ tile: 'cross', x: s.x, y: s.y, z: s.z, size: 5, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
      shake(0.3);
    }
  }
  if (on(TD.tap)) {
    sound('clang_big', p.x, p.z, 70, 0.8);
    shake(0.5);
    heave(p.x, p.z, 1.4, 5);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 12 + 6 * i, 0.6, i * 0.08);
  }

  // ---- The light. Down out of the sky into your glass...
  if (t > TD.shaft && t < TD.blow) {
    const k = easeOut(seg(TD.shaft, TD.shaft + 0.18)) * (1 - easeIn(seg(TD.full, TD.blow)));
    propTo(10, 'beam', own.x - 5, own.y + 40, own.z + 3, own.x, own.y, own.z, 0.6 * k, 0.85 * k, DAWN).m = 2;
    light(own.x, own.y, own.z, 2.5 * k, 10, 0.08, DAWN);
  }
  if (on(TD.shaft)) {
    sound('cast_light', p.x, p.z, 80, 1);
    flash(0.25);
    card({ tile: 'cross', x: own.x, y: own.y, z: own.z, size: 4, grow: 1.5, life: 0.3, hot: 1, color: '#ffffff' });
    card({ tile: 'flare', x: own.x, y: own.y, z: own.z, size: 3.4, grow: 1.4, life: 0.3, hot: 1 });
    punch(0.4);
  }
  if (t > TD.shaft && t < TD.tilt && tick(14)) draw(own, 2.2, 2, Math.floor(t * 30), PALE, 0.12);
  // ...and out of it, from glass to glass. Each length of its road stays lit.
  let head = own;
  for (let j = 0; j < N; j++) {
    const to = spot(road[j]);
    const t0 = j ? leap(j - 1) : TD.tilt;
    const t1 = leap(j);
    if (t >= t0 && !gone) {
      const k = seg(t0, t1);
      const w = (0.2 + 0.3 * Math.exp(-Math.max(0, t - t1) * 6) + 0.6 * easeIn(seg(TD.full, TD.blow))) * (j ? 1 : 1.3);
      propTo(11 + j, 'beam', head.x, head.y, head.z, lerp(head.x, to.x, k), lerp(head.y, to.y, k), lerp(head.z, to.z, k), w, 0.95, j % 2 ? PALE : DAWN).m = 1;
    }
    if (on(t1)) {
      sound('hit_spell', to.x, to.z, 80, 0.8);
      sound('shimmer', to.x, to.z, 80, 0.6 + 0.05 * j);
      shake(0.45 + 0.05 * j);
      punch(0.25);
      card({ tile: 'cross', x: to.x, y: to.y, z: to.z, size: 6, grow: 1.4, life: 0.25, hot: 1, color: '#ffffff' });
      card({ tile: 'flare', x: to.x, y: to.y, z: to.z, size: 6, grow: 1.4, life: 0.3, hot: 1 });
      each((v, i) => {
        chip(v, 0.055);
        if ((i + j) % 2 === 0) hitFx(vx(v), midY(v), vz(v), 1.4, PALE);
      });
    }
    head = to;
  }
  // They fill.
  if (t > TD.last && t < TD.blow && tick(20)) for (let i = 0; i < N; i++) {
    const s = spot(i);
    draw(s, 3, 2, i + Math.floor(t * 20) * 9, PALE, 0.22);
  }
  if (on(TD.last + 0.05)) sound('charge', c.ax, c.az, 90, 1);
  // From every glass at once, to the middle; and up.
  if (t > TD.full && t < TD.blow) {
    const k = easeIn(seg(TD.full, TD.blow));
    for (let i = 0; i < N; i++) {
      const s = spot(i);
      propTo(20 + i, 'beam', s.x, s.y, s.z, c.ax, g0 + 2, c.az, 0.3 + 1.1 * k, 0.9, i % 2 ? PALE : DAWN).m = 1;
    }
    prop(30, 'orb', c.ax, g0 + 2.4, c.az, 0.6 + 2.6 * k, 0.95, PALE);
    shake(0.3 + 0.5 * k);
  }
  if (on(TD.full)) {
    sound('cast_light', c.ax, c.az, 90, 1);
    lines(0.6);
    punch(0.6);
  }
  if (on(TD.blow)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.12);
    felt(1);
    flash(0.4);
    crater(c.ax, c.az, 6.5);
    heave(c.ax, c.az, 7, 9);
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 15 + 8 * i, 0.6, 0.05 * i, i % 2 ? PALE : DAWN);
    // Eight mirrors, in pieces; each piece with some of it still in.
    for (let i = 0; i < N; i++) {
      const s = spot(i);
      card({ tile: 'burst', x: s.x, y: s.y, z: s.z, size: 7, grow: 1.6, life: 0.35, hot: 0.9, color: PALE });
      sparks(s.x, s.y, s.z, 22, 9, { life: 1.8, size: 0.34, color: '#ffffff', fadeTo: DAWN, gravity: 4, drag: 1.2 });
      for (let j = 0; j < 5; j++) card({ tile: 'glint', x: s.x, y: s.y + (rnd(j, i) - 0.5) * 3, z: s.z, size: 1.1 + rnd(j, i + 9), grow: 0.5, life: 1.6, hot: 1, spin: 5, color: j % 2 ? '#ffffff' : DAWN, vx: (rnd(j, i + 20) - 0.5) * 9, vy: 2 + 5 * rnd(j, i + 30), vz: (rnd(j, i + 40) - 0.5) * 9 });
    }
    each((v, i) => {
      finish(v, 0.4);
      hitFx(vx(v), midY(v), vz(v), 2.6, PALE);
      fling(v, c.ax, c.az, 8 + 3 * rnd(i, 100), 11 + 3 * rnd(i, 101));
    });
  }
  // The pillar of it, going up.
  if (t >= TD.blow && t < TD.blow + 0.95) {
    const k = seg(TD.blow, TD.blow + 0.95);
    const w = 5.2 * (1 - easeIn(k)) * easeOut(seg(TD.blow, TD.blow + 0.07));
    propTo(31, 'beam', c.ax, g0 - 0.5, c.az, c.ax, g0 + 60, c.az, w, 0.9 * (1 - k * k), DAWN);
    light(c.ax, g0 + 4, c.az, 12 * (1 - k), 50, 0.08, DAWN);
  }
  if (t > TD.blow + 0.2 && t < TD.end - 0.3 && tick(16)) {
    // What's left of the glass comes down like snow.
    for (let i = 0; i < 3; i++) {
      const n = Math.floor(t * 30) * 3 + i;
      card({ tile: 'glint', x: PX(HOME + (rnd(n, 1) - 0.3) * 12), y: g0 + 3 + 4 * rnd(n, 2), z: PZ(HOME + (rnd(n, 1) - 0.3) * 12, (rnd(n, 3) - 0.5) * 12), size: 0.4, grow: 0.7, life: 1.2, vy: -2.2, spin: 6, hot: 1, color: n % 2 ? '#ffffff' : DAWN });
    }
  }
  if (on(TD.wink)) {
    // (Yes. Very good.)
    sound('pickup', p.x, p.z, 40, 0.7);
    card({ tile: 'cross', x: own.x + 0.25, y: own.y + 0.4, z: own.z, size: 1.9, grow: 1.5, life: 0.35, hot: 1, color: '#ffffff' });
  }

  // ---- Those in the middle.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', TD.end, true);
    if (t >= TD.blow) return;
    // (Their own faces, whichever way they turn: they look at one glass and then at another.)
    const n = Math.floor(seg(TD.ring, TD.tilt) * 5 + i * 0.4);
    const s = spot((n * 3 + i) % N);
    const toward = t < TD.ring + 0.2 ? Math.atan2(p.x - v.hx, p.z - v.hz) : Math.atan2(s.x - v.hx, s.z - v.hz);
    let dy = toward - (c.mem[10 + i] ?? toward);
    while (dy > Math.PI) dy -= TAU;
    while (dy < -Math.PI) dy += TAU;
    c.mem[10 + i] = (c.mem[10 + i] ?? toward) + dy * Math.min(1, st.dt * 9);
    v.u.yaw = c.mem[10 + i];
    const far = Math.hypot(v.hx - c.ax, v.hz - c.az) || 1;
    const r = Math.min(far, 5.5);
    const inn = sm(seg(TD.ring, TD.stood));
    const lift = 2.2 * easeIn(seg(TD.full, TD.blow));
    hold(v, lerp(v.hx, c.ax + ((v.hx - c.ax) / far) * r, inn), g0 + lift, lerp(v.hz, c.az + ((v.hz - c.az) / far) * r, inn));
    if (v.big) return;
    v.stance = t < TD.tilt ? flow(t, [[0, WARY], [TD.stood, WARY], [TD.stood + 0.3, CRANED], [TD.tilt, CRANED]]) : t < TD.full ? flow(t, [[TD.tilt, CRANED], [TD.tilt + 0.25, DAZZLED], [TD.full, { ...DAZZLED, tip: 0.15 * Math.sin(t * 20 + i) }]]) : flow(t, [[TD.full, DAZZLED], [TD.blow, HUNG]]);
  });

  // ---- The shots.
  if (t < TD.ring - 0.02) {
    const k = sm(seg(0, TD.ring));
    const o = eye(d + lerp(4.4, 3.5, k), lerp(-1.7, -1.3, k), 1.1, 0.6);
    camAt(o.x, o.y, o.z, p.x, up(0.5), p.z, 3, 0);
    key(2.8, '#fff2dc', 8);
  } else if (t < TD.stood + 0.05) {
    // Round them as they stand up.
    const k = seg(TD.ring, TD.stood);
    const a = lerp(-0.5, 0.7, k);
    const o = eye(-Math.cos(a) * 7.4, Math.sin(a) * 7.4, 2.4, 1.2);
    camAt(o.x, o.y, o.z, PX(Math.cos(a) * 3), g0 + 2.4, PZ(Math.cos(a) * 3, -Math.sin(a) * 3), 18, 0);
    key(2.2, '#dfe6ff', 20);
  } else if (t < TD.tilt - 0.1) {
    // It comes.
    const k = sm(seg(TD.stood, TD.tilt));
    const o = eye(d + lerp(5.4, 4.4, k), lerp(-2.8, -2, k), 0.6, 0.4);
    camAt(o.x, o.y, o.z, p.x, up(0.85), p.z, 8, 0.03);
    key(2.8, '#fff2dc', 9);
  } else if (t < leap(1)) {
    // Over your shoulder, and away.
    const o = eye(d - 4.4, 2, 3.2, 1.4);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 2.6, PZ(-1), 12, 0);
    key(2.2, '#fff2dc', 30);
  } else if (t < leap(5)) {
    // In the thick of it, low.
    const k = seg(leap(1), leap(5));
    const a = lerp(2.25, 2.46, k);
    const o = eye(Math.cos(a) * 14, Math.sin(a) * 14, 3.4, 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + 2, c.az, 14, 0.04);
    key(2.4, '#fff2dc', 18);
  } else if (t < TD.full + 0.02) {
    // From above: the whole of the star it has drawn.
    const k = sm(seg(leap(5), TD.full));
    const o = eye(lerp(-9, -7, k), 0.5, lerp(24, 21, k));
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + 1, PZ(-0.5), 10, lerp(-0.12, 0.05, k));
    key(2.2, '#fff2dc', 30);
  } else if (t < TD.calm - 0.12) {
    const k = sm(seg(TD.full, TD.calm));
    const o = eye(lerp(-24, -28, k), lerp(9, 11, k), 3, 1.6);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(4, 9, sm(seg(TD.blow, TD.blow + 0.4))), c.az, 14, 0);
    key(2.2, '#fff2dc', 34);
  } else {
    const k = sm(seg(TD.calm - 0.12, TD.end));
    const o = eye(d + lerp(3.4, 2.9, k), lerp(-1.4, -1, k), p.y - g0 + 1.35, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 0, 0);
    key(2.8, '#fff2dc', 7);
  }
}
defineMove('thousanddawns', 'A Thousand Dawns', thousanddawns, TD.end, 20, 8);
setBlast('thousanddawns', 13);
