// Great spells that are a fight scene: the caster goes in on their mark and the camera goes in with them, cut as the
// reference is cut. (See moves3.ts for the same thing done for a weapon, and spellcuts.ts for the spells that are a
// spectacle seen from further off.) The beats' times are the reference's own.

import { act, apart, AX, AZ, beats, cam, camAt, card, chip, crater, CutVictim, dark, during, each, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, tumble, up, vanish, vx, vz } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, shock } from './moves';
import { fires, floor } from './spells';

const TAU = Math.PI * 2;
const PI = Math.PI;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Hundredfold Palms.

const PALM = '#4fc4ff';
const PALM_CORE = '#e8fbff';
const DUST = '#a39a80';

/**
 * Hundredfold Palms, beat for beat. Blue fire stands up round the caster; the light goes; they drop into a stance.
 * Two hops and they're on their mark: two palms, seen from the side. Then close, cut fast: a palm, a palm with a jet of
 * blue out the far side of the foe, a third; the foe's face; the caster's arms a blur; then there are four of them
 * round the foe, striking in turn. From behind; from the other side. The foe is off their feet, laid out in the air and
 * turning, a burst of blue wherever a hand lands; the caster is over them, and drives them down. They land, draw the
 * last palm back with a ball of blue in it; close, closer, the hand goes out. A sphere of blue spins up round them, a
 * lance of it goes through the foe with rings of air standing behind, and the foe is thrown the length of the field,
 * past the camera, into the ground.
 */
function hundredpalms() {
  const c = st.c;
  const t = st.t;
  if (t > 0.25 && t < st.c.dur - 0.45) apart();
  const g = gy();
  c.color = PALM;
  c.core = PALM_CORE;
  const P1 = 0.5; // the light goes; the stance
  const P3 = 1.5; // two hops in
  const P4 = 1.75; // the first palms, from the side
  const P5 = 2.38; // close: three strikes, three cuts
  const P6 = 3.1; // the foe, front on
  const P7 = 3.25; // arms a blur
  const P8 = 3.62; // afterimages
  const P9 = 3.88; // from behind them
  const P10 = 4.25; // off their feet
  const P11 = 5.1; // over them
  const P12 = 5.5; // close on the foe laid out in the air
  const P13 = 6.0; // lands; draws the last palm back
  const P14 = 6.5; // over the shoulder
  const P15 = 6.75; // close: the last palm
  const P16 = 7.85; // the sphere
  const P17 = 8.0; // the lance
  const P18 = 8.7; // thrown past the camera
  const P19 = 9.5; // into the ground
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const f = V(0);
  const LAND = 21;
  dark(sm(seg(P1 - 0.1, P1 + 0.25)) * 0.72 * (1 - seg(P19 + 0.2, P19 + 0.8)), '#060a16');

  // The caster.
  let x = c.px;
  let z = c.pz;
  let yaw = c.yaw;
  let lift = 0;
  if (t >= P3 && t < P4) {
    const k = seg(P3, P4);
    x = lerp(c.px, AX(-1.4), k);
    z = lerp(c.pz, AZ(-1.4), k);
    lift = 0.8 * Math.abs(Math.sin(k * TAU));
  } else if (t >= P4 && t < P9) {
    x = AX(-1.4);
    z = AZ(-1.4);
  } else if (t >= P9 && t < P10) {
    x = AX(1.4);
    z = AZ(1.4);
    yaw = c.yaw + PI;
  } else if (t >= P10 && t < P11) {
    x = AX(-1.1);
    z = AZ(-1.1);
  } else if (t >= P11 && t < P13) {
    const k = seg(P11, P13);
    x = AX(lerp(-1.1, -2.2, sm(seg(P12, P13))));
    z = AZ(lerp(-1.1, -2.2, sm(seg(P12, P13))));
    lift = 3.6 * Math.sin(PI * Math.pow(k, 0.7));
    tumble(0.7 * Math.sin(PI * k));
  } else if (t >= P13) {
    x = AX(-2.2);
    z = AZ(-2.2);
  }
  stand(x, z, yaw, lift);
  if (during(P6, P7) || during(P9 - 0.04, P9 + 0.03)) vanish();
  const hx = x + Math.sin(yaw) * 0.7;
  const hz = z + Math.cos(yaw) * 0.7;
  const hy = up(0.62);

  if (on(0)) {
    act('Spellcast_Raise', P1, true);
    sound('charge', c.px, c.pz, 70, 1);
  }
  if (on(P1)) {
    act('Blocking', P3 - P1, true);
    sound('cast_wind', c.px, c.pz, 70, 0.8);
  }
  if (on(P3)) act('Jump_Idle', P4 - P3, true);
  if (on(P13)) act('Jump_Land', 0.15, true);
  if (on(P13 + 0.15)) act('Spellcast_Long', P15 - P13, true);
  if (on(P15 + 0.7)) act('Spellcast_Shoot', 0.3, true);
  if (on(P16)) act('Spellcast_Raise', 0.15, true);
  if (on(P17)) act('Spellcast_Shoot', 0.25, true);

  // The foe they've marked: shaken where they stand; then off their feet, laid out in the air and turning; driven down;
  // hanging a moment in front of the last palm; and thrown the length of the field.
  let fx = c.ax;
  let fy = g;
  let fz = c.az;
  if (f) {
    fx = f.hx;
    fy = f.hy;
    fz = f.hz;
    if (t < P10) hold(f, f.hx, f.hy + (t >= P4 ? 0.12 * Math.abs(Math.sin(t * 31)) : 0), f.hz, false, t >= P4 ? 0.25 * Math.sin(t * 23) : 0);
    else if (t < P14) {
      const upK = easeOut(seg(P10, P10 + 0.3));
      const downK = seg(P11 + 0.25, P13);
      fx = lerp(f.hx, AX(0.8), seg(P10, P13));
      fz = lerp(f.hz, AZ(0.8), seg(P10, P13));
      fy = f.hy + 2.4 * upK - 0.9 * downK;
      hold(f, fx, fy, fz, true, (t - P10) * 5.5);
    } else if (t < P17 + 0.08) {
      fx = AX(1.6);
      fz = AZ(1.6);
      fy = f.hy + lerp(1.5, 0.7, seg(P14, P17));
      hold(f, fx, fy, fz, false, (t - P14) * 1.5);
    } else if (t < P19) {
      const k = seg(P17 + 0.08, P19);
      const d = lerp(1.6, LAND, easeOut(k) * 0.55 + k * 0.45);
      fx = AX(d);
      fz = AZ(d);
      fy = lerp(f.hy + 0.7, ground(AX(LAND), AZ(LAND)), k) + 2.6 * Math.sin(PI * k);
      hold(f, fx, fy, fz, true, (t - P17) * 9);
    }
  }
  if (t < P17) each((v, i) => i && hold(v, v.hx, v.hy, v.hz));
  if (t < P16) solo(f);
  /** A palm lands: blue bursts out of them where it struck. */
  const palm = (v: CutVictim | undefined, frac: number, size = 1.2) => {
    if (!v) return;
    const px = vx(v) + (rnd(st.t * 91, 3) - 0.5) * 0.5;
    const py = midY(v) + (rnd(st.t * 91, 4) - 0.5) * 0.7;
    const pz = vz(v) + (rnd(st.t * 91, 5) - 0.5) * 0.5;
    chip(v, frac);
    hitFx(px, py, pz, size);
    card({ tile: 'burst', x: px, y: py, z: pz, size: size * 1.6, grow: 1.7, life: 0.22, hot: 1, color: PALM });
    sparks(px, py, pz, 6, 6, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: PALM, drag: 3 });
    sound('hit', px, pz, 60, 0.7);
  };
  const strike = (i: number, len = 0.14) => act(i % 3 === 2 ? 'Unarmed_Melee_Attack_Kick' : i % 2 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', len, true);

  // Blue fire round them; then lightning in it as the light goes.
  if (on(0) || on(0.25))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + t * 3;
      card({ book: 'fire', loop: 26, phase: i * 6, x: c.px + Math.sin(a) * 0.9, y: ground(c.px, c.pz) - 0.1, z: c.pz + Math.cos(a) * 0.9, size: 2.6, tall: 1.7, life: 0.55, face: 'stand', hot: 1, color: PALM });
    }
  if (t < P1) light(c.px, up(0.5), c.pz, 5, 10, 0.1, PALM);
  if (during(P1, P3 - 0.3)) beats(P1, P3 - 0.3, 6, (i) => {
    card({ tile: 'arcs', x: c.px, y: up(0.5), z: c.pz, size: 3.4, life: 0.16, rot: rnd(i, 7) * TAU, hot: 1, color: PALM });
    sparks(c.px, up(0.1), c.pz, 6, 3, { life: 0.5, size: 0.16, color: PALM_CORE, fadeTo: PALM, gravity: -3, drag: 2 });
  });
  if (on(P1)) floor('thickRing', c.px, c.pz, 2, 0.4, { grow: 3, hot: 1, color: PALM });
  if (on(P3)) {
    floor('puffRing', c.px, c.pz, 2, 0.4, { grow: 2, color: DUST, smoke: true, alpha: 0.6 });
    sound('blink', c.px, c.pz, 60, 0.8);
  }
  // The first palms.
  beats(P4 + 0.05, P5 - 0.1, 2, (i) => {
    strike(i, 0.2);
    palm(f, 0.03, 1.8);
    lines(1);
    punch(0.6);
    shake(0.4);
  });
  // Close: a palm; a palm with a jet of blue out the far side of them; a third.
  beats(P5 + 0.02, P6 - 0.08, 3, (i) => {
    strike(i, 0.18);
    palm(f, 0.03, 1.5);
    shake(0.4);
    if (i === 1) {
      streak(fx, g + 1.2, fz, AX(4.5), g + 1.5, AZ(4.5), 0.5, 0.22, PALM);
      card({ tile: 'jet', x: AX(1.6), y: g + 1.25, z: AZ(1.6), size: 3.2, life: 0.2, face: 'yaw', yaw: c.yaw + PI / 2, hot: 1, color: PALM_CORE });
    }
  });
  if (on(P6)) palm(f, 0.02, 1.4);
  // Arms a blur: strokes of white crossing in front of them, a palm on every one.
  if (during(P7, P8)) {
    for (let i = 0; i < 2; i++) {
      const a = t * 30 + i * PI;
      const s = i ? 1 : -1;
      ribbon(3 + i, x + sx * 0.5, hy, z + cz * 0.5, x + sx * 0.5 + cz * Math.cos(a) * 1.05 * s, hy + Math.sin(a) * 0.8, z + cz * 0.5 - sx * Math.cos(a) * 1.05 * s, 2.4 * s, 0.5, 0.9, '#ffffff', sx, 0, cz);
    }
  }
  beats(P7, P8, 6, (i) => {
    strike(i, 0.1);
    palm(f, 0.02);
    shake(0.25);
  });
  // Afterimages: three more of them round the foe, each caught mid-strike.
  if (t >= P8 && t < P11) {
    const air = t >= P10;
    const step = Math.floor(t * (air ? 9 : 7));
    for (let i = 0; i < 3; i++) {
      const a = c.yaw + PI + (i + 1) * (TAU / 4) + (air ? step * 1.3 : 0);
      const r = air ? 1.5 : 1.45;
      const ex = fx + Math.sin(a) * r;
      const ez = fz + Math.cos(a) * r;
      const pr = propTo(i, 'echo', ex, ground(ex, ez), ez, fx, 0, fz, c.ph, 0.45 + 0.4 * Math.abs(Math.sin(t * 19 + i * 2)), i === 1 ? '#f2e2c0' : PALM);
      pr.h = 1 + ((step + i) % 3);
    }
  }
  beats(P8, P9, 5, (i) => {
    strike(i, 0.1);
    palm(f, 0.02);
    palm(V(1 + (i % 3)), 0.02, 1);
    shake(0.25);
  });
  beats(P9 + 0.03, P10 - 0.03, 4, (i) => {
    strike(i, 0.1);
    palm(f, 0.02);
    shake(0.3);
  });
  if (on(P9)) sound('blink', x, z, 50, 0.7);
  // Off their feet: laid out in the air, a burst of blue wherever a hand lands.
  if (on(P10)) {
    act('Unarmed_Melee_Attack_Kick', 0.2, true);
    palm(f, 0.03, 2.2);
    lines(1);
    punch(0.7);
    shake(0.5);
    sound('hit_heavy', fx, fz, 70, 1);
  }
  beats(P10 + 0.1, P11, 9, (i) => {
    strike(i, 0.1);
    palm(f, 0.02, 1.4);
    palm(V(1 + (i % 4)), 0.015, 1);
    shake(0.25);
  });
  // Over them, and down.
  if (on(P11)) {
    act('Jump_Idle', 0.3, true);
    sound('dive', x, z, 60, 0.7);
  }
  beats(P11 + 0.15, P12, 3, (i) => {
    strike(i, 0.1);
    palm(f, 0.02, 1.6);
  });
  if (on(P12 + 0.1)) {
    palm(f, 0.03, 2.4);
    streak(fx, fy + 3.4, fz, fx, fy + 0.6, fz, 0.5, 0.25, PALM);
    shake(0.5);
    sound('hit_heavy', fx, fz, 70, 1);
  }
  if (on(P13)) {
    floor('puffRing', x, z, 2, 0.5, { grow: 2.4, color: DUST, smoke: true, alpha: 0.6 });
    shake(0.3);
  }
  // The last palm drawn back, a ball of blue in it.
  if (t >= P13 + 0.1 && t < P17) {
    const k = easeOut(seg(P13 + 0.1, P14));
    prop(5, 'orb', hx - sx * 0.5, hy, hz - cz * 0.5, 0.14 + 0.24 * k, 1, PALM);
    if (Math.floor(t * 20) % 2 === 0) gather(hx - sx * 0.5, hy, hz - cz * 0.5, 1.1, 2, 0.2, Math.floor(t * 20), PALM_CORE);
  }
  if (on(P13 + 0.1)) sound('gather', x, z, 60, 1);
  // Close, closer: the world behind them is one burst of orange, and the hand goes out.
  if (during(P15, P16)) {
    const side = t < P15 + 0.35;
    const bx = side ? x - cz * 6 : x - sx * 6;
    const bz = side ? z + sx * 6 : z - cz * 6;
    card({ tile: 'light', x: bx, y: hy, z: bz, size: 40, life: 0.06, hot: 0.2, color: '#ff7a12', body: 1 });
    card({ tile: 'burst', x: bx, y: hy, z: bz, size: 30, life: 0.06, hot: 0.7, color: '#ffb030', rot: t * 0.6 });
  }
  if (on(P15 + 0.7)) {
    flash(0.5);
    shake(0.6);
    punch(0.8);
    sound('cast_whoosh', x, z, 70, 1);
  }
  // The sphere: blue spun up round them.
  if (t >= P16 && t < P17 + 0.5) {
    const k = easeOut(seg(P16, P17));
    prop(6, 'dome', x, ground(x, z), z, 5.2 * k, 1 - seg(P17 + 0.2, P17 + 0.5), PALM);
  }
  if (on(P16)) {
    floor('swirl', x, z, 9, 0.7, { hot: 1, color: PALM, spin: 9 });
    shock(x, z, 18, 0.45, 0, PALM);
    each((v, i) => {
      if (!i) return;
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 2.4);
      fling(v, x, z, 7 + (i % 3) * 1.5, 6 + (i % 2) * 2, 0.05);
    });
    shake(0.7);
    sound('boom', x, z, 100, 1);
    sound('cast_wind', x, z, 100, 1);
  }
  // The lance: blue from the palm through the foe, and rings of air standing in a row behind them.
  if (t >= P17 && t < P17 + 0.55) {
    const out = 1 - seg(P17 + 0.3, P17 + 0.55);
    propTo(7, 'beam', hx, hy, hz, AX(9), g + 1.2, AZ(9), 0.7, out, PALM);
  }
  if (on(P17)) {
    palm(f, 0.1, 3.4);
    for (let i = 0; i < 4; i++) card({ tile: 'thickRing', x: AX(2.6 + i * 2.1), y: g + 1.2, z: AZ(2.6 + i * 2.1), size: 3 + i * 1.6, grow: 1.9, life: 0.6, delay: i * 0.05, face: 'yaw', yaw: c.yaw, hot: 0.6, alpha: 0.75, color: '#ffffff' });
    frame(0.06, PALM_CORE);
    flash(0.6);
    lines(1);
    punch(1);
    shake(0.9);
    sound('cast_lightning', x, z, 100, 1);
    sound('hit_heavy', fx, fz, 100, 1);
  }
  if (during(P18, P19)) lines(0.8);
  // Into the ground: a ring of rock thrown up, a dome of dust.
  const lx = AX(LAND);
  const lz = AZ(LAND);
  if (t >= P19 && t < P19 + 0.9)
    for (let i = 0; i < 6; i++) {
      const a = c.yaw + (i / 6) * TAU + 0.4;
      const px = lx + Math.sin(a) * 1.9;
      const pz = lz + Math.cos(a) * 1.9;
      propTo(8 + i, 'crag', px, ground(px, pz), pz, px + Math.sin(a), 0, pz + Math.cos(a), 0.9, 1 - seg(P19 + 0.6, P19 + 0.9), '#8a8068').h = (2.2 + rnd(i, 9) * 2) * easeOut(seg(P19, P19 + 0.12));
    }
  if (on(P19)) {
    if (f) {
      finish(f, 0.85);
      hitFx(lx, ground(lx, lz) + 1, lz, 3.4);
      fling(f, x, z, 7, 5, 0);
    }
    crater(lx, lz, 5);
    boom(lx, ground(lx, lz), lz, 6, '#e8dcc0', '#6a624e');
    for (let i = 0; i < 6; i++) card({ tile: 'puff', x: lx + (rnd(i, 11) - 0.5) * 4, y: ground(lx, lz) + 0.8 + rnd(i, 12) * 1.4, z: lz + (rnd(i, 13) - 0.5) * 4, size: 3.4, grow: 1.7, life: 1.3, color: DUST, smoke: true, alpha: 0.75, vy: 0.5 });
    shock(lx, lz, 20, 0.5, 0, '#d8ccb0');
    sparks(lx, ground(lx, lz) + 0.5, lz, 40, 9, { life: 1.1, size: 0.3, color: '#d8ccb0', fadeTo: '#5a5244', gravity: 9, drag: 0.6 });
    frame(0.05, '#ffffff');
    shake(1);
    punch(0.8);
    sound('slam', lx, lz, 100, 1);
    sound('finisher', lx, lz, 100, 1);
    sound('rumble', lx, lz, 100, 0.8);
  }
  slow(t < P19 ? 0.03 : lerp(0.2, 0.7, seg(P19 + 0.2, c.dur)));

  // The camera. Side on and wide for the fire, the stance and the hops in; nearer for the first palms. Then the close
  // cuts: low at the caster's side; under them against the sky; their other side; the foe's face; over the foe's
  // shoulder at the blur of arms; turning round all of them; from one side, then the other, as the foe is struck from
  // behind; low and wide as they go up; under the leap; close on the foe in the air. Low on the caster as they land and
  // draw back; over their shoulder; their arm, their face, the hand, against the burst. Low and wide for the sphere;
  // high behind them for the lance; on the ground far down the field as the foe comes past; and wide where they land.
  const mx = lerp(c.px, c.ax, 0.55);
  const mz = lerp(c.pz, c.az, 0.55);
  const wide = Math.max(8, c.dist * 0.95);
  if (t < P3) camAt(mx + cz * wide, g + 1.7, mz - sx * wide, mx, g + 1.2, mz, 0, 0);
  else if (t < P5) camAt(AX(-1, 6.5), g + 1.3, AZ(-1, 6.5), AX(-0.6), g + 1.1, AZ(-0.6), 0, 0);
  else if (t < P5 + 0.22) camAt(AX(-1, -2.1), up(0.3), AZ(-1, -2.1), x, up(0.62), z, -6, 0.08);
  else if (t < P5 + 0.46) camAt(AX(0.2, 0.9), g + 0.35, AZ(0.2, 0.9), x, up(0.8), z, 2, -0.1);
  else if (t < P6) camAt(AX(-2.0, 1.9), up(0.5), AZ(-2.0, 1.9), AX(-0.7), g + 1.1, AZ(-0.7), -4, 0.06);
  else if (t < P7) camAt(AX(-1.5, 0.3), g + 1.45, AZ(-1.5, 0.3), fx, g + 1.3, fz, -8, 0);
  else if (t < P8) camAt(AX(1.9, 0.75), g + 1.75, AZ(1.9, 0.75), x, up(0.62), z, 0, -0.05);
  else if (t < P9) cam(c.ax, g + 1.1, c.az, PI * 0.5 + (t - P8) * 2.2, 5.4, 0.12, 4, 0);
  else if (t < P10) camAt(AX(0.3, t < P9 + 0.19 ? -4.4 : 4.4), g + 0.8, AZ(0.3, t < P9 + 0.19 ? -4.4 : 4.4), c.ax, g + 1.1, c.az, 2, t < P9 + 0.19 ? 0.05 : -0.05);
  else if (t < P11) camAt(AX(-0.5, t < P10 + 0.45 ? 5.6 : -5), g + 0.6, AZ(-0.5, t < P10 + 0.45 ? 5.6 : -5), fx, g + 1.7, fz, 8, 0.06);
  else if (t < P12) camAt(AX(-3.6, 3), g + 0.5, AZ(-3.6, 3), fx, g + 2.7, fz, 10, -0.06);
  else if (t < P13) camAt(AX(0.9, 2.5), fy + 1.1, AZ(0.9, 2.5), fx, fy + 0.9, fz, -4, 0.05);
  else if (t < P14) camAt(x + sx * 1.7 - cz * 1.3, ground(x, z) + 0.45, z + cz * 1.7 + sx * 1.3, x, up(0.72), z, 0, 0.1);
  else if (t < P15) camAt(x - sx * 1.7 + cz * 0.75, up(0.9), z - cz * 1.7 - sx * 0.75, fx, fy + 0.9, fz, 4, 0.03);
  else if (t < P15 + 0.35) camAt(x + cz * 1.45 + sx * 0.35, up(0.64), z - sx * 1.45 + cz * 0.35, x + sx * 0.25, up(0.62), z + cz * 0.25, -14, 0.05);
  else if (t < P15 + 0.7) camAt(x + sx * 1.5 - cz * 0.7, up(0.84), z + cz * 1.5 + sx * 0.7, x, up(0.82), z, -16, -0.06);
  else if (t < P16) camAt(x + sx * 2.3 + cz * 0.25, up(0.56), z + cz * 2.3 - sx * 0.25, x, up(0.62), z, -6, 0);
  else if (t < P17) camAt(AX(-9.5, -6), g + 0.7, AZ(-9.5, -6), x, up(0.9), z, 8, 0.04);
  else if (t < P18) camAt(x - sx * 5 - cz * 3, up(0) + 3.6, z - cz * 5 + sx * 3, AX(2), g + 1.2, AZ(2), 2, 0.04);
  else if (t < P19) camAt(AX(14.5, 1.3), ground(AX(14.5, 1.3), AZ(14.5, 1.3)) + 0.4, AZ(14.5, 1.3), fx, fy + 0.6, fz, 14, 0.05);
  else cam(lx, ground(lx, lz) + 1, lz, PI + 0.6, lerp(9, 12, easeOut(seg(P19, c.dur))), 0.3, 4, 0);
  if ((t >= P5 && t < P8) || (t >= P12 && t < P16)) key(4, '#dff0ff');
}
defineMove('hundredpalms', 'Hundredfold Palms', hundredpalms, 10.3, 14, 6);

// ---------------------------------------------------------------------------------------------------------------------
// Pyre Beast.

const GOLD = '#ffb02a';
const GOLD_CORE = '#fff2c0';
const EMBER = '#ff5a14';
const MANA = '#58b8ff';

/**
 * Pyre Beast, beat for beat. Blue fire round the caster, and the light going; then it turns to gold, a pillar of it
 * through them, a ring of fire on the ground, and they stand burning. They're a streak of flame across the field: a
 * blow, another, and a claw of fire three strokes wide that throws everyone it catches far down the field. Close on
 * the caster: the lunge, the arm, the open hand. They rise off the ground; everything goes dark but them; fire climbs
 * out of the earth behind them and it has a face. The caster's hands come together: a spark, and a bead of black
 * between them that grows. Seen from in front, the caster hangs before the beast's open jaws with the black ball
 * swelling beyond them, drawing the dark in, a red heart waking in it till it's all fire, then white. The beast's eye;
 * the caster's. It's loosed: the beast seen whole, braced, fire spraying from its jaws; the ball crossing the field;
 * from behind those it's meant for as it comes, the ground lifting toward it; and it fills the world. From high and
 * far away: a red point, a thread of red straight up, and a dome of white fire that swells over the whole field with
 * flames standing round its rim, and takes the sky with it.
 */
function pyrebeast() {
  const c = st.c;
  const t = st.t;
  c.color = GOLD;
  c.core = GOLD_CORE;
  if (t > 0.25 && t < c.dur - 0.45) apart();
  const B1 = 1.17; // gold
  const B3 = 2.33; // a streak of flame
  const B4 = 2.67; // close on the foe: a blow
  const B5 = 3.17; // from behind them
  const B6 = 3.33; // the claw
  const B7 = 3.83; // close on the caster
  const B8 = 4.5; // they rise
  const B9 = 4.67; // dark
  const B10 = 4.83; // fire climbs
  const B11 = 5.17; // the beast's face
  const B12 = 6.17; // the hands; the bead of black
  const B13 = 7.33; // before the jaws: the ball swells
  const B14 = 8.67; // white-hot
  const B15 = 9.17; // the beast's eye; the caster's
  const B16 = 9.67; // loosed
  const B17 = 10.0; // the beast whole
  const B18 = 10.33; // the ball crossing
  const B19 = 10.67; // the beast's head
  const B20 = 10.83; // from behind them as it comes
  const B21 = 12.0; // it fills the world
  const B22 = 12.5; // from far off
  const B23 = 13.0; // the dome
  const B25 = 15.67; // white
  const B26 = 16.1; // back
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const R = 8;
  const FAR = 20;
  const nx = AX(-1.6);
  const nz = AZ(-1.6);
  const ng = ground(nx, nz);
  const lx = AX(-1.6 - R * 1.68);
  const lz = AZ(-1.6 - R * 1.68);
  const mouthY = ng + R * 0.93;
  const dx = AX(FAR);
  const dz = AZ(FAR);
  const dg = ground(dx, dz);
  dark(Math.max(sm(seg(0.7, 1.0)) * 0.7, t >= B9 && t < B11 ? 0.97 : 0, t >= B11 ? 0.82 : 0) * (1 - seg(B25, B26)), '#140803');

  // The caster.
  const dash = easeOut(seg(B3, B3 + 0.26));
  const x = lerp(c.px, nx, dash);
  const z = lerp(c.pz, nz, dash);
  const LIFT = mouthY - ng - c.ph * 0.5;
  const lift = t < B8 ? 0 : t < B25 ? LIFT * sm(seg(B8, B11 - 0.1)) + (t < B10 ? 0.9 * seg(B8, B9) * (1 - seg(B9, B10)) : 0) : LIFT * (1 - sm(seg(B25, B26)));
  stand(x, z, c.yaw, lift);
  const my = up(0.55);
  const gold = t >= B1;
  if (during(B4, B5) || during(B11, B12)) vanish();
  if (on(0)) {
    act('Spellcast_Raise', B1, true);
    sound('charge', c.px, c.pz, 70, 1);
  }
  if (on(B1)) act('Cheer', 0.5, true);
  if (on(B1 + 0.5)) act('Idle', 0.4, true);
  if (on(B3)) act('Running_B', 0.26, true);
  if (on(B4 + 0.05)) act('Unarmed_Melee_Attack_Punch_A', 0.16, true);
  if (on(B4 + 0.27)) act('Unarmed_Melee_Attack_Punch_B', 0.16, true);
  if (on(B6)) act('1H_Melee_Attack_Slice_Horizontal', 0.3, true);
  if (on(B7 + 0.34)) act('Spellcast_Shoot', 0.2, true);
  if (on(B8)) act('Jump_Idle', 0.5, true);
  if (on(B12)) act('Spellcast_Long', 2.4, true);
  if (on(B16)) act('Spellcast_Shoot', 0.3, true);
  if (on(B26)) act('Jump_Land', 0.3, true);

  // Those caught: struck where they stand; thrown far down the field by the claw; left standing there for what comes.
  const thrown = seg(B6 + 0.04, B7 + 0.5);
  if (t < B23 + 0.2) each((v, i) => {
    const k = easeOut(thrown);
    const tx = v.hx + sx * FAR * k;
    const tz = v.hz + cz * FAR * k;
    const flying = thrown > 0 && thrown < 1;
    hold(v, tx, lerp(v.hy, ground(v.hx + sx * FAR, v.hz + cz * FAR), k) + 3.2 * Math.sin(PI * thrown) + (t >= B4 && t < B6 ? 0.1 * Math.abs(Math.sin(t * 29 + i)) : 0), tz, flying, flying ? (t - B6) * (7 + i) : 0);
  });
  const hitAll = (frac: number, size: number) =>
    each((v) => {
      chip(v, frac);
      hitFx(vx(v), midY(v), vz(v), size, GOLD);
    });

  // Blue fire; then gold: a burst of it, a pillar through them, a ring of fire on the ground.
  if (on(0) || on(0.3) || on(0.6))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + t * 3;
      card({ book: 'fire', loop: 26, phase: i * 6, x: c.px + Math.sin(a) * 0.9, y: ground(c.px, c.pz) - 0.1, z: c.pz + Math.cos(a) * 0.9, size: 2.8, tall: 1.7, life: 0.5, face: 'stand', hot: 1, color: MANA });
    }
  if (during(0.75, B1)) beats(0.75, B1, 4, (i) => card({ tile: 'arcs', x: c.px, y: up(0.5), z: c.pz, size: 3.6, life: 0.15, rot: rnd(i, 7) * TAU, hot: 1, color: MANA }));
  if (on(B1)) {
    const g0 = ground(c.px, c.pz);
    card({ book: 'blast', x: c.px, y: g0 + 0.6, z: c.pz, size: 5, life: 0.5, hot: 1, color: GOLD });
    floor('thickRing', c.px, c.pz, 2, 0.6, { grow: 4.5, hot: 1, color: GOLD });
    fires(c.px, c.pz, 3.2, 12, 5, 1.6, 0.9, GOLD);
    frame(0.05, GOLD_CORE);
    flash(0.5);
    shake(0.6);
    sound('cast_fire', c.px, c.pz, 80, 1);
    sound('boom', c.px, c.pz, 80, 0.8);
  }
  if (t >= B1 + 0.1 && t < B1 + 0.6) prop(2, 'pillar', c.px, ground(c.px, c.pz), c.pz, 1.5, 1 - seg(B1 + 0.35, B1 + 0.6), GOLD).h = 26;
  // Burning: gold all over them from here on.
  if (gold && t < B25 && !(t >= B11 && t < B12)) {
    card({ tile: 'light', x, y: my, z, size: 3.2, life: 0.06, hot: 0.7, color: GOLD, alpha: 0.8 });
    if (Math.floor(t * 14) % 2 === 0) card({ tile: 'flame', x, y: up(0), z, size: 2.3, tall: 1.5, life: 0.2, face: 'stand', hot: 1, color: GOLD, alpha: 0.75 });
    light(x, my, z, 5, 9, 0.08, GOLD);
  }
  // A streak of flame across the field.
  if (on(B3)) {
    streak(c.px, up(0.5), c.pz, nx, ng + 1, nz, 1.2, 0.35, GOLD);
    streak(c.px, up(0.5), c.pz, nx, ng + 1, nz, 0.4, 0.4, '#ffffff');
    fires(lerp(c.px, nx, 0.5), lerp(c.pz, nz, 0.5), c.dist * 0.45, 8, 9, 1.4, 0.7, GOLD);
    lines(1);
    sound('blink', c.px, c.pz, 80, 1);
    sound('cast_whoosh', c.px, c.pz, 80, 1);
  }
  // A blow, and another.
  for (const at of [B4 + 0.1, B4 + 0.32])
    if (on(at)) {
      hitAll(0.03, 1.3);
      card({ tile: 'flare', x: c.ax, y: ng + 1.2, z: c.az, size: 2, life: 0.16, hot: 1, color: GOLD_CORE });
      flash(0.2);
      lines(1);
      punch(0.7);
      shake(0.6);
      sound('hit_heavy', c.ax, c.az, 80, 1);
    }
  // The claw: three strokes of fire side by side, through all of them.
  if (t >= B6 && t < B7 + 0.1) {
    const gone = 2.6 * easeOut(seg(B6, B6 + 0.16));
    for (let i = 0; i < 3; i++) {
      const a = c.yaw - 1.2 + gone;
      const r = 3.2 + i * 1.0;
      ribbon(3 + i, nx, ng + 0.4 + i * 0.5, nz, nx + Math.sin(a) * r, ng + 2.6 + i * 0.5, nz + Math.cos(a) * r, gone, 1.3, 1 - seg(B6 + 0.25, B7 + 0.1), i === 1 ? GOLD_CORE : EMBER, 0.5 * cz, 0.8, -0.5 * sx);
    }
  }
  if (on(B6 + 0.08)) {
    hitAll(0.06, 3.2);
    card({ tile: 'thickRing', x: c.ax, y: ng + 1.4, z: c.az, size: 3, grow: 4, life: 0.35, hot: 0.8, color: GOLD_CORE });
    card({ book: 'blast', x: c.ax, y: ng + 1.4, z: c.az, size: 8, life: 0.5, hot: 1, color: EMBER });
    fires(c.ax, c.az, 4, 10, 21, 1.8, 0.9, EMBER);
    frame(0.06, '#ffffff');
    flash(0.6);
    shake(0.9);
    punch(0.9);
    lines(1);
    sound('swing_heavy', c.ax, c.az, 90, 1);
    sound('explosion', c.ax, c.az, 90, 0.9);
  }
  // They rise; the dark; a seed of red under them.
  if (during(B8, B10)) card({ tile: 'flare', x, y: up(-0.3), z, size: 1.4, life: 0.06, hot: 1, color: EMBER });
  if (on(B9)) sound('portal_open', x, z, 100, 0.9);
  // Fire climbs out of the earth behind them...
  if (on(B10)) {
    for (let i = 0; i < 9; i++) {
      const s = (i - 4) * 2.2;
      const fxp = lx + sx * R * 0.6 + cz * s;
      const fzp = lz + cz * R * 0.6 - sx * s;
      card({ book: 'fire', loop: 24, phase: i * 5, x: fxp, y: ground(fxp, fzp) - 0.3, z: fzp, size: 9, tall: 1.9, life: 0.9, face: 'stand', hot: 1, color: i % 2 ? GOLD : EMBER, delay: (i % 3) * 0.05 });
    }
    shake(0.7);
    sound('cast_fire', lx, lz, 140, 1);
    sound('rumble', lx, lz, 140, 1);
  }
  if (on(B11 - 0.12)) frame(0.1, '#fff6e0');
  // ...and it has a face. The beast: braced on all fours behind them, its jaws at their back.
  if (t >= B10 && t < B22 + 0.15) {
    const pr = propTo(0, 'lion', lx, ng - 0.2, lz, lx + sx, 0, lz + cz, R, sm(seg(B10 + 0.1, B11)) * (1 - seg(B22, B22 + 0.15)), '#ff7a1a');
    pr.h = t < B13 - 0.1 ? 0.06 + 0.05 * Math.sin(t * 6) : t < B17 + 0.4 ? sm(seg(B13 - 0.1, B13 + 0.2)) : lerp(1, 0.25, seg(B17 + 0.4, B19));
    pr.k = 0.5 * sm(seg(B15, B16 - 0.08)) * (1 - easeOut(seg(B16 - 0.05, B16 + 0.08)));
  }
  if (on(B11)) {
    shake(0.5);
    sound('rumble', lx, lz, 140, 1);
    sound('drum', lx, lz, 140, 1);
  }
  if (during(B11, B12)) shake(0.12);
  // The hands come together: a spark, and a bead of black between them that grows; then out before the jaws, where
  // it swells, drawing the dark into it, till a red heart wakes in it and fills it, and it goes white.
  const ox0 = nx + sx * 3.8;
  const oz0 = nz + cz * 3.8;
  const fly = seg(B16 + 0.08, B21);
  let ox = x + sx * 0.75;
  let oy = my + 0.1;
  let oz = z + cz * 0.75;
  let orr = 0;
  if (t >= B12 + 0.66 && t < B21 + 0.1) {
    const out = sm(seg(B13 - 0.15, B13 + 0.25));
    ox = lerp(x + sx * 0.75, ox0, out);
    oz = lerp(z + cz * 0.75, oz0, out);
    oy = lerp(my + 0.1, mouthY - 0.6, out);
    orr = lerp(0.05, 0.14, seg(B12 + 0.66, B13 - 0.15)) + 0.9 * out + 2.6 * sm(seg(B13, B14)) + 0.5 * seg(B14, B16);
    if (fly > 0) {
      ox = lerp(ox0, dx, fly);
      oz = lerp(oz0, dz, fly);
      oy = lerp(mouthY - 0.6, dg + 2.6, fly);
      orr = lerp(4.2, 9, fly);
    }
    const pr = prop(1, 'moon', ox, oy, oz, orr * 2, 1, '#ff4a12');
    pr.k = 1 - sm(seg(B13 + 0.5, B14 - 0.15));
    pr.h = 0.15 + 0.85 * sm(seg(B14 - 0.2, B15));
    if (t >= B13 && t < B14 && Math.floor(t * 22) % 2 === 0) gather(ox, oy, oz, orr * 2.6, 3, 0.25, Math.floor(t * 22), i3(Math.floor(t * 22)));
    light(ox, oy, oz, 8 * (1 - pr.k), 30, 0.08, GOLD);
  }
  if (on(B12 + 0.5)) {
    card({ tile: 'star', x: x + sx * 0.75, y: my + 0.1, z: z + cz * 0.75, size: 2.2, life: 0.22, hot: 1, color: '#ffffff', rot: 0.4 });
    card({ tile: 'trace', x: x + sx * 0.75, y: my + 0.1, z: z + cz * 0.75, size: 0.8, stretch: 8, life: 0.2, hot: 1, color: '#ffffff' });
    sound('shimmer', x, z, 60, 1);
  }
  if (on(B13)) sound('gather', ox0, oz0, 140, 1);
  if (on(B13 + 0.5)) sound('charge', ox0, oz0, 140, 1);
  if (during(B14, B15)) {
    lines(0.8);
    shake(0.3);
  }
  if (on(B15 - 0.08)) frame(0.08, '#ffffff');
  if (on(B15 + 0.25)) frame(0.03, '#ffffff');
  // Loosed.
  if (on(B16 + 0.08)) {
    card({ book: 'blast', x: ox0, y: mouthY - 0.6, z: oz0, size: 12, life: 0.5, hot: 1, color: GOLD });
    sparks(ox0, mouthY - 0.6, oz0, 70, 18, { life: 0.8, size: 0.34, color: '#ffffff', fadeTo: EMBER, drag: 1.5, gravity: 2 });
    frame(0.05, GOLD_CORE);
    flash(0.7);
    shake(1);
    punch(1);
    lines(1);
    sound('explosion', ox0, oz0, 160, 1);
    sound('cast_fire', ox0, oz0, 160, 1);
    sound('thunder', ox0, oz0, 160, 0.7);
  }
  if (fly > 0 && fly < 1) {
    // (Fire streaming back off it, and the ground lifting toward it as it passes.)
    sparks(ox - sx * orr, oy, oz - cz * orr, 4, 5, { life: 0.7, size: 0.5, color: GOLD_CORE, fadeTo: EMBER, drag: 1, spread: orr * 0.7 });
    if (Math.floor(t * 16) % 2 === 0) card({ book: 'fire', x: ox - sx * orr * 1.2, y: oy - orr * 0.5, z: oz - cz * orr * 1.2, size: orr * 2.2, life: 0.4, hot: 1, color: EMBER, vx: -sx * 4, vz: -cz * 4 });
    if (t >= B20) sparks(dx - sx * 6 * (1 - fly) + (rnd(t * 60, 1) - 0.5) * 9, dg + 0.2, dz - cz * 6 * (1 - fly) + (rnd(t * 60, 2) - 0.5) * 9, 2, 3, { life: 1, size: 0.4, color: '#3a2a20', fadeTo: '#1a1008', gravity: -6, drag: 0.5 });
    shake(0.2 + 0.4 * fly);
  }
  // It fills the world.
  if (on(B21)) {
    hitAll(0.12, 4);
    frame(0.3, '#ffb040');
    flash(1);
    shake(1);
    sound('explosion', dx, dz, 200, 1);
  }
  // From far off: a red point; a thread of red straight up; and the dome.
  if (t >= B22 && t < B23 + 0.4) {
    card({ tile: 'light', x: dx, y: dg + 1, z: dz, size: 4 + 6 * seg(B22, B23), life: 0.06, hot: 0.8, color: '#ff3a10' });
    const k = seg(B22 + 0.2, B23);
    if (k > 0) prop(2, 'pillar', dx, dg, dz, 0.5 + 3 * sm(seg(B23 - 0.1, B23 + 0.2)), 1 - seg(B23 + 0.2, B23 + 0.4), '#ff4a14').h = 46 * easeOut(k);
  }
  const DOME = 46;
  if (t >= B23 && t < B26) {
    const k = easeOut(seg(B23, B23 + 0.5));
    const beat = 1 + 0.025 * Math.sin(t * 11);
    prop(3, 'dome', dx, dg, dz, DOME * (0.25 + 0.75 * k) * beat, 1 - seg(B25 + 0.1, B26), t < B23 + 0.4 ? '#fff4d0' : GOLD);
    prop(4, 'dome', dx, dg, dz, DOME * 0.72 * k * (2 - beat), (1 - seg(B25 + 0.1, B26)) * 0.9, '#ffffff');
    light(dx, dg + 6, dz, 20, 90, 0.1, GOLD);
    shake(0.25);
  }
  if (on(B23)) {
    each((v, i) => {
      finish(v, 0.7);
      fling(v, dx, dz, 5 + (i % 3) * 2, 9 + (i % 2) * 3, 0.1);
    });
    crater(dx, dz, 10);
    for (let i = 0; i < 3; i++) card({ tile: 'thickRing', x: dx, y: dg + 8 + i * 7, z: dz, size: 6, grow: 2.2, life: 0.5, delay: i * 0.07, face: 'ground', hot: 1, color: GOLD_CORE });
    shock(dx, dz, DOME * 2.6, 0.9, 0, GOLD_CORE);
    floor('thickRing', dx, dz, DOME * 2.1, 2.6, { color: '#120804', smoke: true, alpha: 0.85, grow: 1.08 });
    frame(0.08, '#ffffff');
    flash(1);
    shake(1);
    punch(1);
    sound('finisher', dx, dz, 260, 1);
    sound('explosion', dx, dz, 260, 1);
    sound('rumble', dx, dz, 260, 1);
  }
  // Flames standing all round its rim.
  beats(B23 + 0.3, B25, 6, (n) => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + n * 0.37;
      const fxp = dx + Math.sin(a) * DOME * 0.5;
      const fzp = dz + Math.cos(a) * DOME * 0.5;
      card({ book: 'fire', loop: 22, phase: i * 3, x: fxp, y: ground(fxp, fzp) - 0.2, z: fzp, size: 10, tall: 1.6, life: 0.55, face: 'stand', hot: 1, color: i % 2 ? EMBER : '#ff3010' });
    }
    if (n % 2 === 0) sound('boom', dx, dz, 260, 0.6);
  });
  if (on(B25)) {
    frame(0.42, '#ffffff');
    flash(1);
    sound('thunder', dx, dz, 260, 1);
  }
  if (on(B26)) for (let i = 0; i < 8; i++) card({ tile: 'puff', x: dx + (rnd(i, 31) - 0.5) * 16, y: dg + 1 + rnd(i, 32) * 3, z: dz + (rnd(i, 33) - 0.5) * 16, size: 7, grow: 1.6, life: 2.2, color: '#6a4a3a', smoke: true, alpha: 0.6, vy: 0.6 });
  slow(t < B25 ? 0.03 : lerp(0.1, 0.7, seg(B26, c.dur)));

  // The camera, shot for shot. (hd: the beast's head; ey: its eye.)
  const hdx = lx + sx * R * 0.95;
  const hdz = lz + cz * R * 0.95;
  const hdy = ng + R * 1.0;
  const eyx = lx + sx * R * 1.07 + cz * R * 0.2;
  const eyz = lz + cz * R * 1.07 - sx * R * 0.2;
  const eyy = ng - 0.2 + R * 1.09;
  const mx = lerp(c.px, c.ax, 0.5);
  const mz = lerp(c.pz, c.az, 0.5);
  const wide = Math.max(9, c.dist * 0.9);
  if (t < B3) camAt(mx + cz * wide, ng + 1.8, mz - sx * wide, lerp(mx, c.px, t < B1 ? 0 : 0.5), ng + 1.3, lerp(mz, c.pz, t < B1 ? 0 : 0.5), t < B1 ? 0 : -8, 0);
  else if (t < B4) camAt(mx + cz * wide, ng + 1.8, mz - sx * wide, mx, ng + 1.2, mz, 0, 0);
  else if (t < B5) camAt(AX(-2.2, 0.45), ng + 1.4, AZ(-2.2, 0.45), c.ax, ng + 1.25, c.az, -6, 0.05);
  else if (t < B6) camAt(AX(2.2, 1.6), ng + 1.6, AZ(2.2, 1.6), AX(-1), ng + 1.2, AZ(-1), 0, -0.05);
  else if (t < B7) camAt(AX(1, 7), ng + 1.2, AZ(1, 7), AX(2 + 6 * thrown), ng + 1.6, AZ(2 + 6 * thrown), 8, 0.05);
  else if (t < B7 + 0.17) camAt(nx + cz * 2.1, up(0.5), nz - sx * 2.1, x, up(0.6), z, -8, 0.06);
  else if (t < B7 + 0.34) camAt(nx + sx * 1.2 + cz * 1.2, up(0.7), nz + cz * 1.2 - sx * 1.2, x, up(0.65), z, -14, -0.05);
  else if (t < B8) camAt(nx + sx * 1.9 - cz * 0.3, up(0.8), nz + cz * 1.9 + sx * 0.3, x, up(0.78), z, -16, 0);
  else if (t < B9) camAt(nx + sx * 4, ng + 0.6, nz + cz * 4, x, my, z, 0, 0.04);
  else if (t < B11) camAt(nx + sx * 15, ng + 3, nz + cz * 15, x, lerp(my, ng + R * 0.6, seg(B10, B11)), z, lerp(-6, 16, sm(seg(B10, B11))), 0);
  else if (t < B12) camAt(hdx + sx * lerp(11.5, 9.5, seg(B11, B12)), hdy - 0.6, hdz + cz * lerp(11.5, 9.5, seg(B11, B12)), hdx, hdy - 0.3, hdz, -8, 0.02 * Math.sin(t * 9));
  else if (t < B13) camAt(x + sx * 2.1 + cz * 0.2, up(0.72), z + cz * 2.1 - sx * 0.2, x, up(0.7), z, -12, 0);
  else if (t < B14) camAt(nx + sx * 9.5 + cz * 4.6, mouthY - 1.2, nz + cz * 9.5 - sx * 4.6, nx + sx * 0.8, mouthY - 0.3, nz + cz * 0.8, lerp(8, 2, seg(B13, B14)), 0.03);
  else if (t < B15) camAt(ox0 + sx * 6.5 - cz * 2, mouthY - 1, oz0 + cz * 6.5 + sx * 2, ox0, mouthY - 0.6, oz0, lerp(-2, -10, seg(B14, B15)), 0);
  else if (t < B15 + 0.25) camAt(eyx + sx * 4.4 + cz * 2.8, eyy + 0.3, eyz + cz * 4.4 - sx * 2.8, eyx, eyy, eyz, -12, 0.04);
  else if (t < B16) camAt(x + sx * 1.3 + cz * 0.3, up(0.68), z + cz * 1.3 - sx * 0.3, x, up(0.68), z, -22, 0);
  else if (t < B17) camAt(ox0 + cz * 6 - sx * 2, mouthY - 2.4, oz0 - sx * 6 - cz * 2, ox, oy, oz, 6, 0.06);
  else if (t < B18) camAt(lx + cz * R * 2.5 + sx * R * 0.9, ng + 1.2, lz - sx * R * 2.5 + cz * R * 0.9, lx + sx * R * 0.5, ng + R * 0.7, lz + cz * R * 0.5, 14, 0.04);
  else if (t < B19) camAt(lerp(ox0, dx, 0.45) + cz * 11, ng + 3, lerp(oz0, dz, 0.45) - sx * 11, ox, oy, oz, 6, 0);
  else if (t < B20) camAt(hdx + cz * 7 + sx * 6, hdy - 1, hdz - sx * 7 + cz * 6, hdx + sx * 2, hdy - 0.4, hdz + cz * 2, 2, -0.05);
  else if (t < B21 + 0.5) camAt(dx + sx * 3.2 + cz * 1.5, dg + 1.9, dz + cz * 3.2 - sx * 1.5, lerp(dx - sx * 8, dx, fly), dg + 3, lerp(dz - cz * 8, dz, fly), 8, 0.04);
  else if (t < B26) cam(dx, dg + 2, dz, PI * 0.82, lerp(66, 56, seg(B22, B25)), 0.36, -4, 0);
  else cam(x, up(0.5), z, PI + 0.4, 9, 0.32, 2, 0);
  if ((t >= B7 && t < B9) || (t >= B12 && t < B13) || (t >= B15 + 0.25 && t < B16)) key(5, '#ffe2a0');
}
/** What the ball draws into itself: mostly dark, some blue, some ember. */
const i3 = (i: number) => (i % 3 === 0 ? '#3a5aff' : i % 3 === 1 ? '#2a1420' : '#ff5a14');
defineMove('pyrebeast', 'Pyre Beast', pyrebeast, 16.6, 20, 9);
