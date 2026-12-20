// Moves that are choreography first: the caster is moved through them beat by beat (dashing, circling, climbing,
// tumbling), the strokes of the weapon are ribbons that follow where it went, and the camera is cut as a fight scene
// is cut. Each was scripted against a reference watched frame by frame; the beats' times are the reference's.

import { act, apart, AX, AZ, beats, bolt, cam, camAt, card, chip, chipAll, crater, CutVictim, dark, during, each, easeOut, finish, flash, fling, frame, ground, hold, lerp, light, lines, midY, on, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, tumble, up, vx, vz } from './cutaway';
import { boom, defineMove, gy, hitFx, shock } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const PI = Math.PI;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Gravewind Scythe: Crimson Requiem.

const CRIMSON = '#ff2a4a';
const CRIMSON_CORE = '#ffd6de';
const PETAL = '#ff3355';
const WINE = '#5a0010';

/** Petals of red thrown off a point. */
function petals(x: number, y: number, z: number, n: number, speed: number, ring = false, life = 1.2) {
  sparks(x, y, z, n, speed, { life, size: 0.24, color: PETAL, fadeTo: WINE, gravity: 0.8, drag: 1.4, spread: 1.2 }, ring);
}

/**
 * Crimson Requiem, beat for beat. A low turn with the scythe sweeping the ground; the caster stands, the blade planted,
 * petals wheeling round them. They drop, and are across the field in one rising stroke; twice round the foe, each
 * circuit a ring of red cut through them, then back the other way; a chop, a cross of needles, and through them to the
 * far side. A black star opens over the foe and takes them up into it: a blood moon. Close on the caster: the scythe
 * laid back, a turn that leaves a coil of white round them, a star of light. They're gone to the edge of the field,
 * run a ring round it, and climb a pillar of red in a spiral to the moon; a great crescent at the top, a somersault
 * down and away, a landing. One last stroke from the ground up through the moon: the cut hangs across the sky, then
 * breaks, and everything in it falls. The caster straightens, and turns the scythe behind their back.
 */
function harvest() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = CRIMSON;
  c.core = CRIMSON_CORE;
  // (The fight is theirs alone while it lasts: nobody else is in the shots.)
  if (t > 0.25 && t < c.dur - 0.45) apart();
  // (The reference's clock, less the 0.6 s before it starts.)
  const A1 = 0.3; // stands; petals
  const A2 = 1.1; // drops
  const A3 = 1.3; // the rising stroke across the field
  const A4 = 1.6; // round them
  const A5 = 2.0; // a flash through them
  const A6 = 2.1; // back round the other way
  const A7 = 2.6; // a chop
  const A8 = 2.7; // needles; through them
  const A9 = 3.1; // the ring on the ground
  const B0 = 3.4; // the black star takes them up
  const B1 = 3.8; // the blood moon
  const B2 = 4.1; // close: the scythe laid back
  const B3 = 4.2; // wound up
  const B4 = 4.4; // the turn: a coil of white
  const B5 = 4.6; // a star of light
  const B6 = 4.7; // low
  const B7 = 4.8; // gone to the edge
  const B8 = 5.0; // the ring run
  const B9 = 5.3; // up the pillar
  const C0 = 5.6; // the crescent at the top
  const C1 = 5.8; // the somersault down
  const C2 = 6.0; // lands
  const C4 = 6.2; // the last stroke
  const C5 = 6.4; // it lands on the moon
  const C6 = 6.6; // the cut hangs there
  const C7 = 7.1; // and breaks
  const C8 = 7.4; // the pieces fall
  const C9 = 7.8; // the scythe turned behind the back
  const RO = 3.4;
  const RB = 9;
  const HO = 7;
  const th0 = c.yaw + PI;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const orbit = (a: number, r: number) => ({ x: c.ax + Math.sin(a) * r, z: c.az + Math.cos(a) * r });
  const oy = g + HO;
  dark(sm(seg(0, 0.35)) * 0.88 * (1 - seg(C8, C8 + 0.7)), '#12030a');

  // Where the caster is.
  let x = c.px;
  let z = c.pz;
  let yaw = c.yaw;
  let lift = 0;
  let th = th0;
  if (t < A3) yaw = c.yaw + TAU * easeOut(seg(0, A1 - 0.04));
  else if (t < A4) {
    const k = easeOut(seg(A3, A4 - 0.08));
    x = lerp(c.px, AX(-RO), k);
    z = lerp(c.pz, AZ(-RO), k);
  } else if (t < A6) {
    th = th0 + 2.5 * PI * sm(seg(A4, A5));
    ({ x, z } = orbit(th, RO));
    yaw = t < A5 ? th + PI / 2 : th + PI;
  } else if (t < A7) {
    th = th0 + 2.5 * PI - TAU * sm(seg(A6, A7));
    ({ x, z } = orbit(th, RO));
    yaw = th - PI / 2;
  } else if (t < A8) {
    x = AX(0, -RO);
    z = AZ(0, -RO);
    yaw = c.yaw + PI / 2;
  } else if (t < B7) {
    const k = easeOut(seg(A8, A8 + 0.2));
    x = AX(0, lerp(-RO, RO * 1.5, k));
    z = AZ(0, lerp(-RO, RO * 1.5, k));
    yaw = t < A9 ? c.yaw + PI / 2 : c.yaw - PI / 2 + TAU * 2 * sm(seg(B4, B5));
  } else if (t < B8) {
    const k = easeOut(seg(B7, B8));
    x = AX(0, lerp(RO * 1.5, RB, k));
    z = AZ(0, lerp(RO * 1.5, RB, k));
    yaw = c.yaw + PI / 2;
  } else if (t < B9) {
    th = c.yaw + PI / 2 + 1.5 * PI * seg(B8, B9);
    ({ x, z } = orbit(th, RB));
    yaw = th + PI / 2;
  } else if (t < C0) {
    const k = seg(B9, C0);
    th = c.yaw + TAU + 5 * PI * sm(k);
    ({ x, z } = orbit(th, lerp(RB, 2.5, easeOut(k))));
    yaw = th + PI / 2;
    lift = (HO + 0.5) * sm(k);
  } else if (t < C1) {
    x = AX(-2.5);
    z = AZ(-2.5);
    yaw = c.yaw + PI + TAU * 1.5 * sm(seg(C0, C1));
    lift = HO + 0.5;
  } else if (t < C2) {
    const k = seg(C1, C2);
    x = AX(lerp(-2.5, -8, k));
    z = AZ(lerp(-2.5, -8, k));
    lift = (HO + 0.5) * (1 - k * k);
    tumble(-TAU * k);
  } else {
    const k = easeOut(seg(C4, C4 + 0.15));
    x = AX(-8 + 1.5 * k);
    z = AZ(-8 + 1.5 * k);
  }
  stand(x, z, yaw, lift);
  const my = up(0.5);

  // What their body does.
  if (on(0)) {
    act('2H_Melee_Attack_Spin', 0.3, true);
    sound('swing_heavy', c.px, c.pz, 70, 1);
  }
  if (on(A1)) act('2H_Melee_Idle', A2 - A1, true);
  if (on(A2)) act('Jump_Land', 0.2, true);
  if (on(A3)) act('2H_Melee_Attack_Slice', 0.3, true);
  if (on(A4)) act('2H_Melee_Attack_Spinning', A5 - A4, true);
  if (on(A6)) act('2H_Melee_Attack_Spin', A7 - A6, true);
  if (on(A7 - 0.04)) act('2H_Melee_Attack_Chop', 0.16, true);
  if (on(A8)) act('2H_Melee_Attack_Slice', 0.25, true);
  if (on(A9)) act('2H_Melee_Idle', 0.3, true);
  // (A chop played slowly: the scythe goes up and back and hangs there.)
  if (on(B2)) act('Spellcast_Raise', 0.12, true);
  if (on(B3 + 0.08)) act('Jump_Land', 0.12, true);
  if (on(B4)) act('2H_Melee_Attack_Spinning', B5 - B4, true);
  if (on(B6)) act('Jump_Land', 0.1, true);
  if (on(B7)) act('Running_B', 0.25, true);
  if (on(B8)) act('Running_B', 0.3, true);
  if (on(B9)) act('Jump_Idle', 0.3, true);
  if (on(C0)) act('2H_Melee_Attack_Spin', C1 - C0, true);
  if (on(C1)) act('Jump_Idle', 0.2, true);
  if (on(C2)) act('Jump_Land', 0.2, true);
  if (on(C4)) act('2H_Melee_Attack_Slice', 0.24, true);
  if (on(C8)) act('2H_Melee_Idle', 0.4, true);
  if (on(C9)) act('2H_Melee_Attack_Spinning', 1.0, true);
  if (on(C9 + 1.0)) act('2H_Melee_Idle', 0.4, true);

  // Those caught: where they stand, staggered by each stroke; then drawn up into the black star, and held in the moon.
  const taken = easeOut(seg(B0, B0 + 0.4));
  if (t < C7) each((v, i) => {
    const a = (i / Math.max(1, c.victims.length)) * TAU + t * 2;
    const off = i === 0 ? 0 : 0.7;
    const hop = t >= A3 && t < B0 ? 0.25 * Math.abs(Math.sin(t * 13 + i)) : 0;
    hold(v, lerp(v.hx, c.ax + Math.sin(a) * off, taken), lerp(v.hy + hop, oy - 0.8 + Math.cos(a) * off * 0.6, taken), lerp(v.hz, c.az + Math.cos(a) * off, taken), false, t >= B0 ? (t - B0) * (4 + i) : 0, lerp(1, 0.55, taken));
  });
  const cut = (frac: number, size = 1.8) =>
    each((v) => {
      chip(v, frac);
      hitFx(vx(v), midY(v), vz(v), size);
      petals(vx(v), midY(v), vz(v), 6, 5);
    });

  // 0: the low turn. The blade sweeps the ground all round them.
  if (t < A1 + 0.15) {
    const a = c.yaw + TAU * 1.15 * easeOut(seg(0, A1 - 0.04));
    ribbon(0, c.px, up(0.12), c.pz, c.px + Math.sin(a) * 3, up(0.12), c.pz + Math.cos(a) * 3, Math.min(5, TAU * 1.15 * easeOut(seg(0, A1 - 0.04))), 1.5, 1 - seg(A1 - 0.05, A1 + 0.15));
  }
  if (on(0.05)) {
    floor('thickRing', c.px, c.pz, 3, 0.4, { grow: 2.4, hot: 1, color: CRIMSON });
    petals(c.px, up(0.2), c.pz, 30, 6, true);
  }
  // Standing, the blade planted: petals wheel round them, and a mark burns over the one they've chosen.
  if (during(A1, A2)) {
    beats(A1, A2, 10, (i) => petals(c.px + Math.sin(i * 2.4) * 1.8, up(0.3 + rnd(i, 3) * 0.6), c.pz + Math.cos(i * 2.4) * 1.8, 5, 2.5, true, 0.9));
    const f = V(0);
    if (f) card({ tile: 'sigil', x: vx(f), y: midY(f) + 1.9, z: vz(f), size: 1.1, life: 0.08, hot: 1, color: CRIMSON, rot: t * 2 });
  }
  if (on(A1)) sound('shimmer', c.px, c.pz, 60, 0.8);
  // The rising stroke: from behind where they stood, up through the foe and on into the sky.
  if (on(A3)) {
    const bx = c.px - sx * 3;
    const bz = c.pz - cz * 3;
    streak(bx, g + 0.4, bz, AX(10), g + 10, AZ(10), 0.4, 0.4, CRIMSON);
    streak(bx, g + 0.4, bz, AX(13), g + 12.5, AZ(13), 0.12, 0.45, '#ffffff');
    card({ book: 'fire', x: bx, y: g, z: bz, size: 4, tall: 1.2, life: 0.4, face: 'stand', hot: 1, color: CRIMSON });
    cut(0.05, 2.2);
    frame(0.04, CRIMSON_CORE);
    lines(1);
    shake(0.6);
    punch(0.5);
    sound('blink', c.px, c.pz, 70, 1);
    sound('swing_heavy', c.ax, c.az, 80, 1);
  }
  // Round them, and back: each circuit leaves a ring of red hanging in the air, tipped a little, cutting as it goes.
  if (t >= A4 && t < A6 + 0.1) {
    const gone = 2.5 * PI * sm(seg(A4, A5));
    const h = orbit(th0 + gone, RO + 1.4);
    ribbon(0, c.ax, g + 1.2, c.az, h.x, g + 1.2, h.z, Math.min(5.4, gone), 2.5, 1 - seg(A5, A6 + 0.1), CRIMSON, 0.22 * cz, 1, -0.22 * sx);
  }
  if (t >= A6 && t < A8) {
    const gone = TAU * sm(seg(A6, A7));
    const h = orbit(th0 + 2.5 * PI - gone, RO + 1.9);
    ribbon(1, c.ax, g + 1.5, c.az, h.x, g + 1.5, h.z, -Math.min(5.6, gone), 2.8, 1 - seg(A7, A8), CRIMSON, -0.3 * cz, 1, 0.3 * sx);
  }
  beats(A4, A5, 4, (i) => {
    cut(0.035);
    shake(0.3);
    sound(i % 2 ? 'swing' : 'swing_heavy', c.ax, c.az, 70, 0.9);
  });
  beats(A6, A7, 4, (i) => {
    cut(0.035);
    shake(0.3);
    sound(i % 2 ? 'swing_heavy' : 'swing', c.ax, c.az, 70, 0.9);
  });
  if (on(A5)) {
    card({ tile: 'flare', x: c.ax, y: g + 1.3, z: c.az, size: 9, stretch: 3.2, life: 0.16, hot: 1, color: CRIMSON_CORE, hold: 0.6 });
    streak(AX(0, -9), g + 1.3, AZ(0, -9), AX(0, 9), g + 1.3, AZ(0, 9), 0.9, 0.2, '#ffffff');
    frame(0.04, CRIMSON_CORE);
    cut(0.05, 2.4);
    punch(0.7);
    sound('hit_heavy', c.ax, c.az, 80, 1);
  }
  // The chop: straight down beside them, the ground scored under it.
  if (on(A7)) {
    const hx = AX(0, -RO + 1.2);
    const hz = AZ(0, -RO + 1.2);
    streak(hx, g + 8, hz, hx, g, hz, 1.1, 0.25, '#ffffff');
    streak(hx, g + 8, hz, hx, g, hz, 2.2, 0.3, CRIMSON);
    floor('spikes', hx, hz, 7, 0.5, { grow: 1.4, hot: 1, color: CRIMSON, rot: c.yaw });
    floor('thickRing', hx, hz, 2.5, 0.35, { grow: 3, hot: 1, color: CRIMSON_CORE });
    cut(0.05, 2);
    shake(0.7);
    sound('slam', hx, hz, 80, 0.8);
  }
  // Needles of light crossing in them, and through to the far side.
  if (during(A8, A9)) beats(A8, A9 - 0.1, 5, (i) => {
    const a = rnd(i, 21) * PI;
    const tip = 0.5 * (rnd(i, 22) - 0.5);
    const dx = Math.sin(a) * 9;
    const dz = Math.cos(a) * 9;
    streak(c.ax - dx, g + 1.4 - tip * 9, c.az - dz, c.ax + dx, g + 1.4 + tip * 9, c.az + dz, 0.2, 0.3, i % 2 ? '#ffffff' : CRIMSON_CORE);
    cut(0.025, 1.4);
  });
  if (on(A8 + 0.1)) {
    streak(AX(0, -RO), g + 1.2, AZ(0, -RO), AX(0, RO * 1.5), g + 1.2, AZ(0, RO * 1.5), 1.5, 0.3, CRIMSON);
    card({ tile: 'flare', x: c.ax, y: g + 1.3, z: c.az, size: 11, stretch: 3, life: 0.22, hot: 1, color: CRIMSON, hold: 0.5 });
    frame(0.05, CRIMSON_CORE);
    lines(1);
    shake(0.6);
    sound('blink', c.ax, c.az, 80, 1);
    sound('swing_heavy', c.ax, c.az, 80, 1);
  }
  // The ring on the ground, and the air full of petals.
  if (on(A9)) {
    floor('thickRing', c.ax, c.az, 5, 0.5, { grow: 2.2, hot: 1, color: CRIMSON });
    floor('swirl', c.ax, c.az, 11, 0.7, { hot: 0.8, color: CRIMSON, spin: 5 });
    petals(c.ax, g + 0.8, c.az, 70, 7, true, 1.6);
    sound('cast_wind', c.ax, c.az, 80, 0.8);
  }
  // The black star: it opens over them with a white point in its heart, and they go up into it.
  if (t >= B0 && t < B1 + 0.25) {
    const k = easeOut(seg(B0, B1));
    prop(2, 'void', c.ax, lerp(g + 3.5, oy, k), c.az, 1.2 + 2.2 * k, 1 - seg(B1, B1 + 0.25), CRIMSON);
    card({ tile: 'star', x: c.ax, y: lerp(g + 3.5, oy, k), z: c.az, size: 2.5 + 2 * Math.sin(t * 40), life: 0.06, hot: 1, color: '#ffffff' });
  }
  if (on(B0)) {
    floor('ripples', c.ax, c.az, 6, 0.6, { grow: 2.6, hot: 1, color: CRIMSON_CORE });
    shock(c.ax, c.az, 22, 0.5, 0, CRIMSON);
    petals(c.ax, g + 1, c.az, 50, 9, true, 1.4);
    sound('portal_open', c.ax, c.az, 90, 1);
    sound('gather', c.ax, c.az, 90, 0.8);
  }
  // The blood moon: cracked, burning, a blade of blue light across it; fire turning on the ground under it.
  if (t >= B1 && t < C7) {
    const k = easeOut(seg(B1, B1 + 0.3));
    const beat = 1 + 0.04 * Math.sin(t * 9);
    const pr = prop(3, 'moon', c.ax, oy, c.az, (4.4 + 3.4 * k) * beat, 1, '#e8142c');
    pr.h = 0.04 + 0.7 * seg(C5, C6);
    pr.k = 0;
    if (t < B2) card({ tile: 'trace', x: c.ax, y: oy, z: c.az, size: 3, stretch: 9, life: 0.06, hot: 1, color: '#6aa8ff', alpha: 0.9 });
    light(c.ax, oy, c.az, 6, 26, 0.1, CRIMSON);
  }
  if (on(B1)) {
    floor('swirl', c.ax, c.az, 15, 0.6, { hot: 0.9, color: '#ff5a2a', spin: 3, alpha: 0.8 });
    card({ tile: 'flare', x: c.ax, y: oy, z: c.az, size: 26, life: 0.35, hot: 1, color: CRIMSON });
    frame(0.05, CRIMSON_CORE);
    shake(0.8);
    punch(0.8);
    chipAll(0.05);
    sound('boom', c.ax, c.az, 120, 1);
    sound('cast_fire', c.ax, c.az, 120, 1);
  }
  // Close: the scythe laid back; the stroke winds up behind it, thick as a brush's.
  if (t >= B3 && t < B4) {
    const k = easeOut(seg(B3, B4));
    const a = yaw + PI * 0.8;
    ribbon(0, x, my + 0.2, z, x + Math.sin(a) * 2.1, my + 1.1, z + Math.cos(a) * 2.1, -2.6 * k, 1.7, 1, CRIMSON, 0.3 * sx, 0.8, 0.3 * cz);
  }
  // The turn: a coil of white wound round them, a blade of light through the middle of it.
  if (t >= B4 && t < B6) {
    const gone = TAU * 2 * sm(seg(B4, B5));
    const a = c.yaw - PI / 2 + gone;
    const pr = ribbon(0, x, my + 0.3, z, x + Math.sin(a) * 2.9, my + 0.3 + Math.sin(gone) * 0.8, z + Math.cos(a) * 2.9, Math.min(7.5, gone), 1.5, 1 - seg(B5, B6), CRIMSON_CORE, 0.5 * cz, 0.75, -0.5 * sx);
    pr.m = -0.09;
    pr.k = 0.22;
    card({ tile: 'trace', x, y: my, z, size: 2.4, stretch: 10, life: 0.06, hot: 1, color: '#ffffff' });
    card({ tile: 'trace', x, y: my, z, size: 1.2, stretch: 12, life: 0.06, hot: 1, color: PETAL, rot: PI / 2 });
  }
  if (on(B4)) {
    petals(x, my, z, 40, 7, true);
    sound('swing_heavy', x, z, 70, 1);
    sound('cast_wind', x, z, 70, 0.7);
  }
  if (on(B5)) {
    card({ tile: 'star', x, y: my, z, size: 16, life: 0.22, hot: 1, color: '#ffffff', rot: 0.5, hold: 0.5 });
    card({ tile: 'flare', x, y: my, z, size: 12, life: 0.25, hot: 1, color: CRIMSON });
    frame(0.07, '#ffffff');
    flash(0.7);
    punch(1);
    shake(0.6);
    sound('clang_big', x, z, 80, 1);
  }
  if (during(B6, B7)) card({ tile: 'ring', x, y: my, z, size: 3.2, life: 0.06, hot: 1, color: CRIMSON_CORE });
  // Gone: a line of light along the edge of the world where they went.
  if (on(B7)) {
    streak(AX(0, RO * 1.5), g + 0.9, AZ(0, RO * 1.5), AX(0, RB), g + 0.9, AZ(0, RB), 0.22, 0.3, '#ffffff');
    streak(AX(-14, RB + 4), g + 1, AZ(-14, RB + 4), AX(14, RB + 4), g + 1, AZ(14, RB + 4), 0.16, 0.35, CRIMSON_CORE);
    sound('blink', x, z, 70, 1);
  }
  // The ring run: all the way round under the moon, the blade dragging a wall of red along the ground.
  if (t >= B8 && t < C0) {
    const gone = 1.5 * PI * seg(B8, B9);
    const h = orbit(c.yaw + PI / 2 + gone, RB + 0.9);
    ribbon(0, c.ax, g + 0.7, c.az, h.x, ground(h.x, h.z) + 0.7, h.z, Math.min(4.6, gone), 3.6, 1 - seg(B9, C0), CRIMSON_CORE, 0.25 * sx, 1, 0.25 * cz);
    if (t < B9) sparks(x, ground(x, z) + 0.2, z, 3, 4, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: CRIMSON, gravity: 2, drag: 2 });
  }
  if (on(B8)) sound('swing_heavy', x, z, 90, 1);
  // Up the pillar: red standing from the ground to the moon, and the stroke wound round it all the way up.
  if (t >= B9 && t < C1) {
    const k = seg(B9, C0);
    const out = 1 - seg(C0, C1);
    prop(4, 'pillar', c.ax, g, c.az, 3.2, out, CRIMSON).h = HO + 5;
    const gone = 5 * PI * sm(k);
    const pr = ribbon(1, c.ax, g + lift + 1, c.az, x, g + lift + 1, z, Math.min(9, gone), 1.7, out, CRIMSON_CORE);
    pr.k = (HO + 0.5) / (5 * PI);
    pr.m = 0.06;
  }
  if (on(B9)) {
    boom(c.ax, g, c.az, 5, CRIMSON, '#2a0810');
    floor('flare', c.ax, c.az, 16, 0.5, { hot: 1, color: '#ffffff' });
    shock(c.ax, c.az, 26, 0.5, 0, CRIMSON);
    shake(0.7);
    sound('explosion', c.ax, c.az, 100, 0.8);
    sound('dive', c.ax, c.az, 100, 1);
  }
  // At the top: one great crescent swung right round under them.
  if (t >= C0 && t < C2) {
    const gone = TAU * 1.5 * sm(seg(C0, C1));
    const a = c.yaw + PI + gone;
    const tx = AX(-2.5);
    const tz = AZ(-2.5);
    const ty = g + HO + 1.2;
    ribbon(0, tx, ty, tz, tx + Math.sin(a) * 4, ty - 1 + Math.sin(gone) * 1.2, tz + Math.cos(a) * 4, Math.min(4.6, gone), 2.8, 1 - seg(C1, C2), CRIMSON_CORE, 0.45 * sx, 0.8, 0.45 * cz);
  }
  if (on(C0)) {
    petals(x, my, z, 60, 8, true, 1.6);
    cut(0.05, 2.4);
    sound('swing_heavy', x, z, 100, 1);
  }
  // Down and away, head over heels, petals streaming off them.
  if (during(C1, C2)) petals(x, my, z, 3, 2, false, 1);
  if (on(C2)) {
    floor('puffRing', x, z, 3, 0.6, { grow: 2.6, color: '#b8a8b0', smoke: true, alpha: 0.7 });
    floor('thickRing', x, z, 2, 0.3, { grow: 3, hot: 1, color: CRIMSON_CORE });
    shake(0.5);
    sound('slam', x, z, 70, 0.7);
  }
  if (on(C2 + 0.1)) {
    card({ tile: 'trace', x: AX(-8), y: g + 0.3, z: AZ(-8), size: 3, stretch: 9, life: 0.2, face: 'ground', rot: c.yaw + PI / 2, hot: 1, color: '#ffffff' });
    sound('charge', x, z, 70, 0.8);
  }
  // The last stroke: from the ground at their feet up through the moon and out the far side of the sky.
  const hx = AX(-6);
  const hz = AZ(-6);
  const hy = ground(hx, hz) + 0.9;
  const far = { x: AX(9), y: oy + (oy - hy) * 1.1, z: AZ(9) };
  if (t >= C4 && t < C7 + 0.1) {
    const k = easeOut(seg(C4, C4 + 0.12));
    const out = 1 - seg(C7 - 0.05, C7 + 0.1);
    propTo(5, 'beam', hx, hy, hz, lerp(hx, far.x, k), lerp(hy, far.y, k), lerp(hz, far.z, k), 1.8, out, CRIMSON);
    // The cut hangs there: bands of red across the whole sky, thorns of pale light through them.
    for (let i = 0; i < 4; i++) {
      const s = [0, -3.2, 3, -6][i];
      const dy = [0, 1.8, -1.6, 3.4][i];
      const ox = cz * s;
      const oz = -sx * s;
      streak(hx + ox - sx * 6, hy + dy - 3, hz + oz - cz * 6, lerp(hx, far.x, k) + ox, lerp(hy, far.y, k) + dy, lerp(hz, far.z, k) + oz, i ? 1.0 : 0.35, 0.07, i ? CRIMSON : '#ffffff');
      if (i < 2 && t >= C5 && t < C7 - 0.1 && Math.floor(t * 12) % 2 === 0) bolt(hx + ox, hy + dy + 0.5, hz + oz, far.x + ox, far.y + dy + 0.5, far.z + oz, 0.07, 0.1, i % 2 ? '#9fb8ff' : '#ffe0ea');
    }
  }
  if (on(C4)) {
    lines(1);
    shake(0.8);
    frame(0.04, CRIMSON_CORE);
    sound('swing_heavy', x, z, 100, 1);
    sound('cast_dark', x, z, 100, 0.9);
  }
  if (on(C5)) {
    card({ tile: 'impact', x: c.ax, y: oy, z: c.az, size: 16, grow: 1.5, life: 0.3, hot: 1, color: '#bcd0ff' });
    card({ tile: 'flare', x: c.ax, y: oy, z: c.az, size: 30, life: 0.3, hot: 1, color: '#ffffff' });
    card({ tile: 'ragged', x: c.ax, y: oy, z: c.az, size: 20, grow: 1.4, life: 0.35, hot: 1, color: '#7fa8ff', rot: 1 });
    frame(0.07, '#eef2ff');
    flash(0.8);
    punch(1);
    shake(1);
    lines(1);
    chipAll(0.12);
    sound('hit_heavy', c.ax, c.az, 120, 1);
    sound('explosion', c.ax, c.az, 120, 1);
  }
  if (during(C6, C7)) shake(0.15);
  // It breaks: the moon bursts, the bands go to embers and splinters of glass, and everything in it comes down.
  if (on(C7)) {
    each((v, i) => {
      finish(v, 0.8);
      hitFx(vx(v), midY(v), vz(v), 3);
      fling(v, c.ax, c.az, 3 + (i % 3) * 1.5, -2, 0.05);
    });
    boom(c.ax, oy, c.az, 9, CRIMSON, '#2a0810');
    card({ tile: 'puff', x: c.ax, y: oy, z: c.az, size: 12, grow: 1.6, life: 1.6, color: '#7a1020', smoke: true, alpha: 0.7 });
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      sparks(lerp(hx, far.x, k), lerp(hy, far.y, k), lerp(hz, far.z, k), 14, 7, { life: 1.6, size: 0.3, color: i % 2 ? '#dfe8ff' : '#ffd0d8', fadeTo: CRIMSON, gravity: 5, drag: 0.8 });
    }
    sparks(c.ax, oy, c.az, 90, 14, { life: 1.8, size: 0.3, color: '#ff4466', fadeTo: '#3a0008', gravity: 3, drag: 0.7 });
    crater(c.ax, c.az, 6.5);
    frame(0.06, '#ffffff');
    flash(0.6);
    shake(1);
    punch(0.8);
    sound('finisher', c.ax, c.az, 120, 1);
    sound('explosion', c.ax, c.az, 120, 0.9);
  }
  if (on(C7 + 0.35)) {
    shock(c.ax, c.az, 30, 0.6, 0, CRIMSON);
    boom(c.ax, g, c.az, 6, CRIMSON, '#2a0810');
    sound('slam', c.ax, c.az, 100, 1);
  }
  if (on(C9)) sound('swing', x, z, 60, 0.8);
  if (on(C9 + 0.5)) sound('swing', x, z, 60, 0.7);
  slow(t < C7 ? 0.03 : lerp(0.12, 0.6, seg(C7 + 0.3, C9)));

  // The camera, cut as the reference is cut: wide from behind for the opening turn and the petals; low and close as
  // they drop and go; circling low while they circle; in tight for the chop and the needles; back for the ring; up at
  // the star and the moon; close on the wind-up, the coil and the star of light; left behind as they go; wide for the
  // ring run; under the climb; under the crescent; side on for the somersault; low behind them for the last stroke and
  // while it hangs; then drawing back and up to where the game's own camera waits.
  if (t < A2) cam(lerp(c.px, c.ax, 0.25), g + 1, lerp(c.pz, c.az, 0.25), PI + 0.55, 13, 0.36, 0, 0);
  else if (t < A4) camAt(c.px - sx * 3.2 + cz * 2.6, ground(c.px, c.pz) + 0.7, c.pz - cz * 3.2 - sx * 2.6, c.ax, g + 2.2, c.az, 14, 0.09);
  else if (t < A7) cam(c.ax, g + 1.3, c.az, PI * 0.55 + (t - A4) * 1.1, 7.6, 0.16, 6, 0.06 * Math.sin((t - A4) * 4));
  else if (t < A9) cam(c.ax, g + 1.2, c.az, PI * 1.35, 6.5, 0.1, 10, -0.07);
  else if (t < B0) cam(c.ax, g + 0.8, c.az, PI * 1.2, 12, 0.3, 6, 0);
  else if (t < B2) camAt(AX(-10, -5), g + 1, AZ(-10, -5), c.ax, lerp(g + 3, oy - 0.5, easeOut(seg(B0, B1))), c.az, t < B1 ? 6 : 0, 0.05);
  else if (t < B7) camAt(x - cz * 1.2 - sx * 3.4, my - 0.45, z + sx * 1.2 - cz * 3.4, x, my + 0.25, z, lerp(-4, -10, seg(B2, B5)), 0.1);
  else if (t < B8) camAt(AX(-3.4, RO * 1.5 - 1.2), g + 0.9, AZ(-3.4, RO * 1.5 - 1.2), x, my, z, 6, 0.04);
  else if (t < B9) cam(c.ax, g + 2.5, c.az, PI * 0.8, 21, 0.26, 10, 0.03);
  else if (t < C0) camAt(AX(-12, 4), g + 1.2, AZ(-12, 4), c.ax, g + 2 + lift * 0.7, c.az, 18, 0.08);
  else if (t < C1) camAt(AX(-8, -4), g + HO - 3.5, AZ(-8, -4), x, my + 0.3, z, 8, -0.1);
  else if (t < C2 + 0.1) camAt(AX(-6, 8.5), g + 1.6, AZ(-6, 8.5), x, lerp(my, g + 2, 0.4), z, 10, 0.04);
  else if (t < C7 + 0.2) camAt(AX(-10.4, 1.5), ground(AX(-10.4, 1.5), AZ(-10.4, 1.5)) + 0.7, AZ(-10.4, 1.5), AX(-2), lerp(g + 2.6, g + 4.2, seg(C4, C5)), AZ(-2), 14, -0.12);
  else if (t < C9) cam(x, up(0.5), z, PI + 0.35, lerp(5, 7, sm(seg(C7 + 0.2, C9))), lerp(0.12, 0.3, sm(seg(C7 + 0.2, C9))), 4, 0);
  else cam(x, up(0.5), z, PI + 0.35, 7, 0.3, 2, 0);
}
defineMove('harvest', 'Crimson Requiem', harvest, 9.2, 16, 7);
