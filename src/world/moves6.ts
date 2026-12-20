/* Stormfang (the Twin Fangs) told again at length, as a scene of this game's own making: the knives thrown up to
   catch the lightning, six cuts through the foe faster than sight that draw a star on the ground, and the star paid
   out all at once when the blades are crossed. See moves.ts for how a move reads. */
import { act, apart, beats, camAt, card, chip, crater, CutVictim, dark, each, easeOut, finish, flash, fling, ground, key, lerp, light, lines, midY, on, pin, prop, propTo, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, gy, hitFx, shock, wham } from './moves';
import { floor, jolt, strike } from './spells';

const TAU = Math.PI * 2;
const FANG = '#3fd0ff';
const FANG_CORE = '#e8fbff';
const GLOOM = '#04101a';
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];
const arcs = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: FANG, drag: 4 });

/**
 * Stormfang. Both knives go up, turning, and the sky finds them: two bolts, and they come back down into the hands
 * lit. Then six cuts, each from one side of the foe to the other too fast to follow: an afterimage left where each
 * began, a line of light left where it went, until the lines make a star with the foe at its heart. The fighter stops
 * outside it with their back turned and crosses the blades. That's when the star goes off.
 */
function stormfang() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = FANG;
  c.core = FANG_CORE;
  const F1 = 0.75; // caught, lit
  const F2 = 1.0; // the first cut
  const STEP = 0.4;
  const F3 = F2 + 6 * STEP; // out of it, back turned
  const F4 = F3 + 1.0; // the blades crossed: the star goes off
  const R = 6;
  const g0 = ground(c.px, c.pz);
  dark(t < F4 ? 0.7 * sm(seg(0.1, 0.6)) : 0.7 * (1 - seg(F4 + 0.4, F4 + 1.2)), GLOOM);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  // The star's points: each cut goes from one to the next, across the middle.
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  const pt = (i: number) => {
    const a = a0 + i * (TAU * 5) / 12;
    return { x: c.ax + Math.sin(a) * R, z: c.az + Math.cos(a) * R };
  };
  const n = Math.max(0, Math.min(5, Math.floor((t - F2) / STEP)));
  const kc = easeOut(seg(F2 + n * STEP, F2 + n * STEP + 0.16));
  const A = pt(n);
  const B = pt(n + 1);
  const end = pt(6);
  if (t < F2) stand(lerp(c.px, pt(0).x, sm(seg(F1, F2))), lerp(c.pz, pt(0).z, sm(seg(F1, F2))), c.yaw);
  else if (t < F3) stand(lerp(A.x, B.x, kc), lerp(A.z, B.z, kc), Math.atan2(B.x - A.x, B.z - A.z));
  else stand(end.x, end.z, Math.atan2(end.x - c.ax, end.z - c.az));
  const px = st.p.x;
  const pz = st.p.z;
  // The knives, up and back.
  if (on(0)) {
    act('Throw', 0.4, true);
    sound('swing', c.px, c.pz, 60, 1);
  }
  if (t < F1) {
    const k = seg(0.1, F1);
    const y = up(0.7) + 6 * Math.sin(k * Math.PI);
    for (let s = -1; s <= 1; s += 2) {
      const x = c.px + Math.cos(c.yaw) * s * 0.5;
      const z = c.pz - Math.sin(c.yaw) * s * 0.5;
      const a = t * 22 * s;
      propTo(14 + (s > 0 ? 1 : 0), 'dagger', x, y, z, x + Math.sin(c.yaw) * Math.sin(a), y + Math.cos(a), z + Math.cos(c.yaw) * Math.sin(a), 1.1, 1, t > 0.38 ? FANG_CORE : '#9fb4c8');
      if (t > 0.4) arcs(x, y, z, 2, 4);
    }
  }
  for (let s = 0; s < 2; s++) if (on(0.36 + s * 0.1)) {
    const x = c.px + Math.cos(c.yaw) * (s ? 0.5 : -0.5);
    const z = c.pz - Math.sin(c.yaw) * (s ? 0.5 : -0.5);
    strike(x, up(0.7) + 5.4, z, 20, 0.35, 0.22, s);
    jolt(x, up(0.7) + 5.4, z, 1.2, s);
    flash(0.5);
    shake(0.5);
    sound('thunder', c.px, c.pz, 110, 0.9);
  }
  if (on(F1)) {
    act('Dualwield_Melee_Attack_Chop', 0.3, true);
    arcs(c.px, up(0.7), c.pz, 30, 8);
    shock(c.px, c.pz, 10, 0.4, 0, FANG, 'ring');
    sound('cast_lightning', c.px, c.pz, 90, 1);
  }
  // The cuts.
  for (let i = 0; i < 6; i++) {
    const at = F2 + i * STEP;
    if (t < at) continue;
    const p = pt(i);
    const q = pt(i + 1);
    const drawn = t < F4 ? easeOut(seg(at, at + 0.16)) : 1;
    const hot = t < F4 ? 0.55 + 0.25 * Math.sin(t * 30 + i) + 0.6 * seg(F3 + 0.4, F4) : 1 - seg(F4, F4 + 0.5);
    if (hot > 0) propTo(i, 'beam', p.x, ground(p.x, p.z) + 1.1, p.z, lerp(p.x, q.x, drawn), ground(q.x, q.z) + 1.1, lerp(p.z, q.z, drawn), t < F4 ? 0.1 + 0.12 * seg(F3 + 0.4, F4) : 0.9, Math.min(1, hot), FANG_CORE);
    // The afterimage where it began.
    if (t < at + 0.55) {
      const e = propTo(6 + i, 'echo', p.x, ground(p.x, p.z), p.z, q.x, 0, q.z, c.ph, 0.8 * (1 - seg(at + 0.1, at + 0.55)), FANG);
      e.h = 5;
    }
    if (on(at)) {
      act(i % 2 ? 'Dualwield_Melee_Attack_Stab' : 'Dualwield_Melee_Attack_Chop', STEP, true);
      lines(0.7);
      sound('swing_heavy', p.x, p.z, 90, 0.9);
      arcs(p.x, ground(p.x, p.z) + 1, p.z, 12, 6);
    }
    if (on(at + 0.08)) {
      // Whoever's nearest the line takes it.
      const v = V(i);
      if (v) {
        chip(v, 0.07);
        hitFx(vx(v), midY(v), vz(v), 1.8, FANG_CORE);
        jolt(vx(v), midY(v), vz(v), 0.9, i);
      }
      const mx = (p.x + q.x) / 2;
      const mz = (p.z + q.z) / 2;
      card({ tile: 'crescent', x: mx, y: g + 1.2, z: mz, size: 6, stretch: 2, life: 0.25, face: 'ground', rot: -Math.atan2(q.x - p.x, q.z - p.z) + Math.PI / 2, hot: 1, color: FANG_CORE });
      shake(0.35);
      sound('hit', mx, mz, 90, 1);
    }
  }
  if (t < F4) pin();
  if (on(F3)) {
    act('Blocking', F4 - F3 + 0.3, true);
    floor('star', c.ax, c.az, R * 2.3, F4 - F3, { color: FANG, hot: 0.8 });
    sound('shimmer', c.ax, c.az, 100, 1);
  }
  if (t > F3 && t < F4) {
    if (Math.floor(t * 30) % 4 === 0) arcs(px, up(0.7), pz, 3, 3);
    light(px, up(0.8), pz, 2 + 3 * seg(F3, F4), 6, 0.08, FANG);
  }
  if (on(F4)) {
    wham(1.9, FANG_CORE);
    flash(1);
    crater(c.ax, c.az, 7);
    card({ tile: 'glint', x: px, y: up(0.75), z: pz, size: 3, life: 0.3, hot: 1, color: '#ffffff' });
    for (let i = 0; i < 6; i++) {
      const p = pt(i);
      strike(p.x, ground(p.x, p.z), p.z, 24, 0.4, 0.3, i);
      jolt(p.x, ground(p.x, p.z) + 0.6, p.z, 1.4, i);
    }
    strike(c.ax, g, c.az, 30, 0.9, 0.4, 9);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, FANG_CORE);
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 11 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 46, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 3, z: c.az, size: 22, life: 0.8, hot: 1, color: FANG });
    shock(c.ax, c.az, 40, 0.7, 0, FANG_CORE);
    shock(c.ax, c.az, 54, 1, 0.08, FANG, 'puffRing');
    floor('crackle', c.ax, c.az, 18, 1.5, { color: FANG, hot: 1, grow: 1.4 });
    arcs(c.ax, g + 2, c.az, 120, 20);
    light(c.ax, g + 4, c.az, 18, 55, 1.2, FANG);
    sound('clang_big', px, pz, 90, 1);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('thunder', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > F4 && t < F4 + 1.1) prop(12, 'dome', c.ax, g, c.az, 9 + 11 * easeOut(seg(F4, F4 + 1.1)), 1 - seg(F4, F4 + 1.1), FANG);
  if (t > F4 + 0.15) beats(F4 + 0.15, c.dur - 0.3, 7, (i) => {
    const a = rnd(i, 61) * TAU;
    const d = 2 + rnd(i, 62) * 8;
    strike(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d), c.az + Math.cos(a) * d, 18, 0.28, 0.2, i);
  });
  if (on(F4 + 0.5)) act('Idle', 1.5, true);
  slow(t < F4 ? 0.03 : lerp(0.12, 0.6, seg(F4 + 0.3, c.dur)));

  // Under the knives as they go up and the sky finds them; then a cut to each cut: at its far end, looking back up
  // the line; from above, the star being drawn; beside it; and round again. The face over the crossed blades. Wide.
  if (t < F2) {
    camAt(px + Math.sin(c.yaw) * 2.4 + Math.cos(c.yaw) * 1.2, g0 + 0.4, pz + Math.cos(c.yaw) * 2.4 - Math.sin(c.yaw) * 1.2, px, up(0.9) + 2.2 * Math.sin(seg(0.1, F1) * Math.PI), pz, 16, 0.06);
    key(4, '#e4f8ff');
  } else if (t < F3) {
    const dx = B.x - A.x;
    const dz = B.z - A.z;
    const len = Math.hypot(dx, dz) || 1;
    if (n % 3 === 0) {
      camAt(B.x + (dx / len) * 3.2 + (dz / len) * 1.1, g + 0.9, B.z + (dz / len) * 3.2 - (dx / len) * 1.1, c.ax, g + 1.2, c.az, 12, n ? -0.06 : 0.06);
      key(4, '#e4f8ff', 12);
    } else if (n % 3 === 1) camAt(c.ax + Math.sin(a0) * 4, g + 17, c.az + Math.cos(a0) * 4, c.ax, g, c.az, 8, n * 0.2);
    else camAt(c.ax + (dz / len) * 11, g + 1.6, c.az - (dx / len) * 11, c.ax, g + 1.4, c.az, 10, 0.05);
  } else if (t < F4) {
    const ox = Math.sin(st.p.yaw);
    const oz = Math.cos(st.p.yaw);
    camAt(px + ox * 2.6 + oz * 0.8, up(0.7), pz + oz * 2.6 - ox * 0.8, px, up(0.7), pz, lerp(8, 3, sm(seg(F3, F4))), 0.04);
    key(4.5, '#e4f8ff');
  } else camAt(end.x + Math.sin(st.p.yaw) * 5 + Math.cos(st.p.yaw) * 2, g + 0.7, end.z + Math.cos(st.p.yaw) * 5 - Math.sin(st.p.yaw) * 2, lerp(px, c.ax, 0.5), g + 4, lerp(pz, c.az, 0.5), 16, -0.04);
}
defineMove('stormfang', 'Stormfang', stormfang, 6.4, 16, 7);
