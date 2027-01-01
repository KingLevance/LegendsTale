/* Skyshear: what Stillwind turns into when Heavenbreak is carried with it, and you say so in time (see duets.ts). Everyone's been
   cut, and nothing's come of it; the caster's on the far side, with their back to them, and breathes out. And there's still no wind.
   (stillwind.ts has the cuts, and where they were made; props33.ts the sky.) */
import { act, apart, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, mouth, on, pose, prop, propTo, punch, ribbon, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { stage } from './moves8';
import { type Beat, flow, type Stance } from './stance';
import { TIPS, wayThrough } from './stillwind';

const TAU = Math.PI * 2;
const JADE = '#46e6ae';
const PALE = '#e9fff5';
const LEAF = '#5fc98a';
const GREY = '#1c2a2b';
const DAWN = '#ffe9b8';

const K = {
  finger: 0.55, // one finger, up
  first: 0.95, // the first cut goes up off the one it was made on; and there's a line across the sky
  every: 0.235,
  hush: 3.05, // eight of them; and nothing
  slide: 3.35, // the pieces slip
  look: 3.75, // those under it look up
  fall: 4.45, // the hand's let drop
  land: 5.15, // the first of it's on the ground
  great: 6.35, // one left, over all of them
  blow: 7.45,
  clear: 8.35,
  end: 10.6,
};
const CUTS = 8;

const STOOD: Partial<Stance> = { drop: 0.04, r: [-0.52, -0.8, 0.06], l: [0.38, -0.88, 0.04], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: 0.38 };
const SIGHED: Partial<Stance> = { ...STOOD, lean: 0.12, drop: 0.09, nod: 0.5 };
const POINTED: Partial<Stance> = { drop: 0.04, lean: -0.06, twist: -0.1, r: [-0.34, 0.92, 0.18], l: [0.4, -0.86, 0.02], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.3 };
const DROPPED: Partial<Stance> = { drop: 0.12, lean: 0.1, twist: 0.16, r: [-0.5, -0.82, 0.24], l: [0.42, -0.85, 0], rf: [-0.34, 0, 0.16], lf: [0.34, 0, -0.16], nod: 0.44 };
const EASED: Partial<Stance> = { drop: 0.05, lean: -0.06, r: [-0.44, -0.84, 0.08], l: [0.42, -0.86, 0.04], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: -0.42, look: 0.35 };
/** Those who've been cut and don't know it: feeling for where; looking up; and arms over their heads. */
const FELT: Partial<Stance> = { drop: 0.12, lean: 0.12, r: [0.1, -0.25, 0.42], l: [0.6, -0.55, 0.2], rf: [-0.32, 0, 0.16], lf: [0.32, 0, -0.16], nod: 0.4 };
const GAPED: Partial<Stance> = { drop: 0.1, lean: -0.2, r: [-0.55, -0.5, 0.3], l: [0.55, -0.5, 0.3], rf: [-0.34, 0, 0.2], lf: [0.34, 0, -0.2], nod: -0.7 };
const COWED: Partial<Stance> = { drop: 0.6, lean: 0.3, r: [-0.25, 0.75, 0.35], l: [0.22, 0.8, 0.3], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: 0.2 };

/**
 * Skyshear (10.6 s, after 6 s of Stillwind). The breath goes out; and no wind comes. The caster hasn't turned round. They put up a
 * finger; and one of the cuts that's been hanging there lights, and goes up, and there's the same line across the sky, from one side
 * of the world to the other. And the next. Eight of them. Then it isn't a sky, only eight cuts with pieces of one between
 * them; and the pieces slip. Behind it's morning. The hand's let fall. It comes down in panes, as big as houses, and stands about
 * the field; and there's one piece left, over the lot of them. When that breaks, so does everything they cut.
 */
function skyshear() {
  const { c, t, PX, PZ, g0, eye, sx, cz, tick, n } = stage();
  c.color = JADE;
  c.core = PALE;
  const { path, far, aside } = wayThrough();
  const [fx, fz] = [PX(far, aside), PZ(far, aside)];
  if (t < K.end - 0.06) apart();
  showAll();
  slow(t < K.blow ? 0.02 : lerp(0.15, 0.7, seg(K.blow + 0.4, K.end)));
  const after = seg(K.blow, K.blow + 0.6);
  // (The colour comes back only as what was in the way of it goes.)
  const gone = easeIn(seg(K.fall, K.great));
  drain(0.85 * (1 - 0.45 * gone) * (1 - sm(after)));
  dark(0.4 * (1 - 0.35 * gone) * (1 - easeOut(after)), GREY);
  if (on(0)) act('Idle', K.end, true);
  const made = (j: number) => K.first + K.every * j;

  // ---- The caster: on the far side, with their back to it, from first to last.
  pose(flow(t, [[0, STOOD], [0.18, SIGHED], [K.finger - 0.15, SIGHED], [K.finger + 0.18, POINTED], [K.fall - 0.05, POINTED], [K.fall + 0.14, DROPPED], [K.blow + 0.1, DROPPED], [K.clear - 0.1, DROPPED], [K.clear + 0.6, EASED], [K.end, EASED]] as Beat[]));
  stand(fx, fz, c.yaw);
  const p = st.p;
  const h = grip();

  // ---- Leaves, stopped where they were; then blown away with all the rest.
  const go = Math.max(0, t - K.blow);
  const leaves = prop(0, 'adrift', PX(0), g0 - 0.3, PZ(0), 21, 1 - 0.9 * seg(K.blow + 0.4, K.clear), LEAF);
  [leaves.nx, leaves.nz, leaves.ny] = [-sx * 0.8 + cz * 0.6, -cz * 0.8 - sx * 0.6, 7];
  [leaves.k, leaves.h, leaves.m] = [3.05 + 0.02 * t + 9 * go, easeOut(seg(K.blow, K.blow + 1)), 2.4 * seg(K.blow, K.clear)];
  const near = prop(9, 'adrift', fx, ground(fx, fz) - 0.2, fz, 9, 0.8, LEAF);
  [near.nx, near.nz, near.ny, near.k] = [sx, cz, 4.5, 5 * go * (1 - 0.4 * seg(K.clear, K.end))];

  // ---- The sky.
  const nth = Math.floor((t - K.first) / K.every);
  const cut = t < K.first ? 0 : Math.min(CUTS, nth + easeOut(Math.min(1, (t - made(nth)) / 0.16)));
  const sky = prop(1, 'cutsky', 0, 0, 0, 1, 1 - sm(seg(K.blow + 0.05, K.blow + 1.2)), DAWN);
  [sky.nx, sky.nz, sky.h] = [sx, cz, cut];
  sky.k = easeIn(seg(K.slide, K.fall + 0.5)) * 0.9 + 0.1 * seg(K.fall, K.great);
  sky.m = lerp(0, 0.9, seg(K.fall - 0.05, K.great)) + 0.1 * seg(K.great, K.blow - 0.3);

  // ---- Every cut's still hanging where it was made. They go up, one after another.
  const spare = seg(K.blow + 0.05, K.blow + 0.35);
  path.forEach((q, j) => {
    if (spare >= 1) return;
    const lit = Math.max(seg(made(j) - 0.12, made(j)) * (1 - 0.7 * seg(made(j) + 0.1, made(j) + 0.5)), seg(K.blow - 0.25, K.blow));
    const tip = TIPS[j % 4];
    const way = j % 2 ? -1 : 1;
    const w = { x: Math.cos(q.yaw) * Math.sin(tip), y: Math.cos(tip), z: -Math.sin(q.yaw) * Math.sin(tip) };
    const a0 = q.yaw + way * 1.75;
    const flat = { x: Math.sin(a0), z: Math.cos(a0) };
    const over = flat.x * w.x + flat.z * w.z;
    const r = (1.85 + 2.6 * spare) * q.size;
    ribbon(12 + j, q.x, q.y, q.z, q.x + (flat.x - over * w.x) * r, q.y - over * w.y * r, q.z + (flat.z - over * w.z) * r, way * 3.5, (0.62 + 0.5 * lit) * q.size, (0.7 + 0.3 * lit) * (1 - spare), lit > 0.4 ? '#ffffff' : JADE, w.x, w.y, w.z);
  });
  for (let j = 0; j < CUTS; j++) {
    const at = made(j);
    if (t < at - 0.14 || t > at + 0.34) continue;
    const q = path[j % path.length];
    const k = easeIn(seg(at - 0.14, at + 0.3));
    // (Away from the lens, up, and as wide as you like.)
    const [x, y, z] = [q.x + sx * 46 * k, q.y + 42 * k, q.z + cz * 46 * k];
    const s = propTo(4 + (j % 4), 'slash', x, y, z, x + sx, y + 0.9, z + cz, 3 + 44 * k, Math.min(1, 4 * (1 - k)), j % 2 ? PALE : JADE);
    [s.h, s.m] = [0, TIPS[j % 4] * 0.8];
    if (on(at)) {
      sound(j % 2 ? 'swing_heavy' : 'swing', fx, fz, 160, 0.9);
      sound('cast_ice', fx, fz, 160, 0.35 + 0.05 * j);
      shake(0.2 + 0.05 * j);
      punch(0.22);
      if (j === 0 || j === CUTS - 1) lines(0.4);
      card({ tile: 'glint', x: q.x, y: q.y, z: q.z, size: 2.4 * q.size, grow: 1.4, life: 0.2, hot: 1, color: PALE });
      if (q.v) {
        chip(q.v, 0.03);
        q.v.u.flash = Math.min(q.v.u.flash, 0.04);
      }
    }
  }
  if (on(0.12)) {
    // The breath; and that's all there is.
    for (let i = 0; i < 3; i++) card({ tile: 'smoke', smoke: true, x: p.x + sx * (0.5 + 0.1 * i), y: mouth().y, z: p.z + cz * (0.5 + 0.1 * i), size: 0.24 + 0.1 * i, grow: 2.6, life: 0.7, alpha: 0.5, color: '#ffffff', vx: sx * 0.6, vy: 0.1, vz: cz * 0.6 });
    sound('cast_wind', p.x, p.z, 60, 0.4);
  }
  if (on(K.finger + 0.12)) {
    sound('shimmer', p.x, p.z, 90, 0.9);
    card({ tile: 'glint', x: h.x, y: h.y + 0.12, z: h.z, size: 1.3, grow: 1.4, life: 0.25, hot: 1, color: PALE });
  }

  // ---- It slips.
  if (on(K.slide)) {
    sound('clang_big', fx, fz, 180, 0.8);
    sound('rumble', fx, fz, 180, 0.9);
    shake(0.7);
  }
  if (t > K.slide && t < K.fall) shake(0.16 + 0.3 * seg(K.slide, K.fall));
  if (on(K.slide + 0.55)) sound('block', fx, fz, 180, 0.9);

  // ---- And comes down.
  if (on(K.fall + 0.08)) {
    sound('explosion', fx, fz, 180, 0.7);
    sound('cast_ice', fx, fz, 180, 1);
    flash(0.3);
    shake(1);
  }
  const broken = seg(K.blow, K.blow + 0.9);
  if (t > K.fall - 0.1 && broken < 1) {
    // (Those among them, those round about, and those a long way off.)
    [[3, -1, 14, 0.1, 1.7], [10, 8, 34, 0, 2.1]].forEach(([slot, d, r, late, over]) => {
      const a = prop(slot, 'panes', PX(d), g0, PZ(d), r, 1, PALE);
      [a.h, a.nx, a.k, a.nz] = [t - (K.fall - 0.1 + late), over, broken, 1];
    });
  }
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, PALE);
  });
  if (t > K.land && t < K.great + 0.3) {
    const i = Math.floor((t - K.land) / 0.15);
    if (i !== Math.floor((t - st.dt - K.land) / 0.15)) {
      const a = rnd(i, 1) * TAU;
      const r = 3 + 10 * rnd(i, 2);
      const [x, z] = [PX(Math.cos(a) * r, Math.sin(a) * r), PZ(Math.cos(a) * r, Math.sin(a) * r)];
      sparks(x, ground(x, z) + 0.4, z, 12, 8, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: JADE, gravity: 13, drag: 0.4 }, true);
      shock(x, z, 7, 0.4, 0, PALE, 'puffRing');
      shake(0.5);
      sound(i % 2 ? 'cast_ice' : 'slam', x, z, 130, 0.6);
      if (i % 2) strike(0.025, 1.3);
    }
  }
  // The last of it: one, as big as the field.
  if (t > K.great - 0.1 && t < K.blow + 0.9) {
    const big = prop(23, 'panes', PX(0), g0, PZ(0), 0.01, 1, PALE);
    [big.m, big.h, big.nx, big.k, big.nz] = [13, t - (K.blow - 0.9), 0, broken, 1];
  }
  if (on(K.great)) sound('rumble', PX(0), PZ(0), 180, 1);
  if (on(K.great + 0.45)) sound('dive', PX(0), PZ(0), 180, 1);

  // ---- Those caught.
  each((v, i) => {
    if (t >= K.blow) return;
    const own = (i * 0.37) % 0.3;
    hold(v, v.hx, v.hy, v.hz);
    v.stance = flow(t, [[0, FELT], [K.first + own, FELT], [K.hush + own, FELT], [K.look + own, GAPED], [K.fall + 0.2 + own, GAPED], [K.land + own * 0.5, COWED], [K.great - 0.1 + own, COWED], [K.great + 0.25 + own, GAPED], [K.blow, GAPED]]);
  });

  if (on(K.blow)) {
    frame(0.09, '#f4fff9');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.1);
    lines(1);
    crush(PX(0), PZ(0), 13);
    crater(PX(0), PZ(0), 7);
    shock(PX(0), PZ(0), 72, 1.2, 0, PALE);
    shock(PX(0), PZ(0), 46, 1.1, 0.14, JADE, 'ring');
    light(PX(0), g0 + 8, PZ(0), 30, 90, 1.2, DAWN);
    each((v, i) => {
      const [x, y, z] = [vx(v), midY(v), vz(v)];
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(x, y, z, 3.2 * v.u.def.scale, i % 2 ? PALE : JADE);
      for (let q = 0; q < 2; q++) card({ tile: 'slice', x, y, z, size: (8 - 2 * q) * v.u.def.scale, grow: 1.5, life: 0.4, delay: 0.05 * q, hot: 1, color: q ? JADE : PALE, rot: rnd(i, 5 + q) * TAU, body: 0.4 });
      fling(v, PX(0), PZ(0), 6 + (i % 3) * 2, 12 + (i % 2) * 3, 0.12);
    });
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      sparks(PX(Math.cos(a) * 6, Math.sin(a) * 6), g0 + 2 + i, PZ(Math.cos(a) * 6, Math.sin(a) * 6), 22, 15, { life: 1.4, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? JADE : DAWN, gravity: 11, drag: 0.4 }, true);
    }
    sound('explosion', PX(0), PZ(0), 200, 1);
    sound('finisher', PX(0), PZ(0), 200, 1);
    sound('cast_ice', PX(0), PZ(0), 200, 1);
    sound('cast_whoosh', PX(0), PZ(0), 200, 1);
  }
  // (Every cut that was made goes off at once, as long as the field.)
  if (t >= K.blow && t < K.blow + 0.5) path.slice(0, 6).forEach((q, j) => {
    const k = seg(K.blow, K.blow + 0.5);
    const s = propTo(24 + j, 'slash', q.x, q.y + 26 * k, q.z, q.x + Math.sin(q.yaw), q.y + 26 * k + 1.4, q.z + Math.cos(q.yaw), 8 + 40 * easeOut(k), 1 - easeIn(k), j % 2 ? PALE : JADE);
    [s.h, s.m] = [0, TIPS[j % 4]];
  });
  // And there's the wind.
  if (on(K.blow + 0.3)) sound('cast_wind', fx, fz, 200, 1);
  if (t > K.blow + 0.1 && t < K.end - 0.4 && tick(14)) for (let i = 0; i < 2; i++) {
    const [d, e] = [(rnd(n, i) - 0.5) * 40, (rnd(n, i + 4) - 0.5) * 40];
    sparks(PX(d, e), g0 + 2 + 10 * rnd(n, i + 8), PZ(d, e), 1, 0.6, { life: 1.7, size: 0.22, color: '#ffffff', fadeTo: DAWN, gravity: 2.4, drag: 0.5 });
  }

  // ---- The shots.
  if (t < K.first - 0.12) {
    // Their face; and all of them, a long way behind, stopped.
    const k = sm(seg(0, K.first));
    const e = eye(far + 3.1 - 0.35 * k, aside + 0.9, 1.35, 0.6);
    camAt(e.x, e.y, e.z, PX(far, aside - 0.5), up(0.72 + 0.1 * k), PZ(far, aside - 0.5), -2);
    key(2.6, '#e9fff5', 6);
  } else if (t < K.look + 0.05) {
    // From behind the lot of them, low: the caster a long way off; and the sky.
    const k = seg(K.first, K.look);
    const e = eye(-13.5 - 2.5 * k, -3.4 + 1.6 * k, 1.1, 0.7);
    camAt(e.x, e.y, e.z, PX(14), g0 + 11.5 + 2 * k, PZ(14), 26, 0.03 * k);
    key(4, '#e9fff5', 14);
  } else if (t < K.fall - 0.02) {
    // Whoever's nearest, looking up.
    const v = c.victims[0];
    const [x, z] = [v ? vx(v) : PX(0), v ? vz(v) : PZ(0)];
    const y = v ? midY(v) : g0 + 1;
    const size = v?.u.def.scale ?? 1;
    const k = sm(seg(K.look, K.fall));
    const w = (v?.u.yaw ?? c.yaw + Math.PI) + 0.5;
    const [ex, ez] = [x + Math.sin(w) * (3.6 - 0.5 * k) * size, z + Math.cos(w) * (3.6 - 0.5 * k) * size];
    camAt(ex, Math.max(ground(ex, ez) + 0.5, y - 0.5 * size), ez, x, y + 0.55 * size, z, 2, 0.05);
    key(3, '#fff0d0', 6);
  } else if (t < K.great - 0.02) {
    // The hand's let fall; and behind them, the sky is.
    const k = seg(K.fall, K.great);
    const e = eye(-15 - 2 * k, -4 - 1.5 * k, 1.8 + 1.6 * k, 0.9);
    camAt(e.x, e.y, e.z, PX(12), g0 + 10, PZ(12), 26, -0.03);
    key(4, '#fff0d0', 14);
  } else if (t < K.blow) {
    // Under the last of it.
    const k = sm(seg(K.great, K.blow));
    const e = eye(-9, 3 - 2 * k, 1, 0.7);
    camAt(e.x, e.y, e.z, PX(1), g0 + lerp(13, 9, k), PZ(1), 24, 0.09 * k);
    key(5, '#fff0d0', 14);
  } else if (t < K.clear) {
    // And the caster, who doesn't look round, with all of it going up behind them. (Near, and low to them: the land may drop away.)
    const k = seg(K.blow, K.clear);
    const [x, z] = [PX(far + 3.5 + 0.7 * k, aside + 1.3), PZ(far + 3.5 + 0.7 * k, aside + 1.3)];
    // (Over whatever the land does between them.)
    let top = up(0.6);
    for (let i = 0; i <= 6; i++) top = Math.max(top, ground(lerp(x, PX(far, aside), i / 6), lerp(z, PZ(far, aside), i / 6)) + 0.9);
    camAt(x, top, z, PX(far - 1, aside), up(0.95), PZ(far - 1, aside), 14, -0.03);
    key(3, '#fff0d0', 9);
  } else {
    const k = sm(seg(K.clear, K.end));
    // (From whichever side there's nobody huge still standing in the way.)
    let [d, off, most] = [4.4, -1.7, -99];
    for (const [d1, off1] of [[4.4, -1.7], [4.4, 1.7], [3.2, -2.4], [3.2, 2.4], [2.4, -2.8], [2.4, 2.8]]) {
      let room = 1.5;
      each((v) => {
        if (!v.big) return;
        for (let i = 0; i <= 5; i++) room = Math.min(room, Math.hypot(vx(v) - PX(far - (d1 * i) / 5, aside + (off1 * i) / 5), vz(v) - PZ(far - (d1 * i) / 5, aside + (off1 * i) / 5)) - 0.9 * v.u.def.scale);
      });
      if (room > most + 0.01) [d, off, most] = [d1, off1, room];
    }
    const e = eye(far - d - 0.8 * k, aside + off, 1.1, 0.5);
    camAt(e.x, e.y, e.z, PX(far + 4, aside), up(0.8) + lerp(1.2, 2.6, k), PZ(far + 4, aside), 8);
    key(3, '#fff0d0', 7);
  }
}
defineMove('skyshear', 'Skyshear', skyshear, K.end, 22, 14);
setBlast('skyshear', 40);
