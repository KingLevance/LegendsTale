/* The great spells, second telling (see spellcuts3.ts): Gravemoon, Skyfang Drake and Abyss Orbs, each a long scene of
   this game's own making with the caster in it throughout. */
import { act, apart, AX, AZ, beats, bolt, camAt, card, chip, clamp01, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { fires, floor, jolt, strike } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Gravemoon (earth).

const PALE = '#e9e2c8';
const BONE = '#fffdf0';
const CAIRN = '#7d705c';
const DUSK = '#0a0a12';

const dust = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 1.1, size: 0.3, color: '#d8c8a8', fadeTo: '#5a4a38', gravity: 10, drag: 0.8 });

/**
 * Gravemoon. The staff draws a circle and the circle answers under the foe: slabs of stone stand up round them and
 * lean together into a cairn. The caster walks to it, with a pale moon climbing the sky beyond, and lays a hand on
 * the stone. Then they turn their back and walk away, and behind them the moon comes down, slow and enormous, and
 * sits on the grave. The caster doesn't look round.
 */
function gravemoon() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PALE;
  c.core = BONE;
  const G1 = 0.9; // the circle drawn
  const G2 = 1.2; // the slabs
  const G3 = 2.2; // the walk; the moon rises
  const G4 = 3.7; // a hand on the stone
  const G5 = 4.5; // they turn and walk away; it comes down
  const G6 = 6.0; // it sits on the grave
  const PEN = 4.2;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  const WALK = Math.max(0, D - PEN - 1.6);
  dark(t < G6 ? 0.78 * sm(seg(0.2, G2)) : 0.78 * (1 - seg(G6 + 0.5, G6 + 1.4)), DUSK);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  const w = t < G5 ? sm(seg(G3, G4 - 0.1)) * WALK : WALK - Math.min(WALK, 4.5) * sm(seg(G5 + 0.3, G6 + 0.6));
  stand(X(w), Z(w), c.yaw + Math.PI * sm(seg(G5, G5 + 0.35)));
  if (on(0)) {
    act('2H_Melee_Attack_Spin', G1, true);
    sound('gather', c.px, c.pz, 70, 1);
  }
  if (t < G1) {
    const a = c.yaw + TAU * seg(0.1, G1);
    sparks(c.px + Math.sin(a) * 1.5, ground(c.px, c.pz) + 0.1, c.pz + Math.cos(a) * 1.5, 2, 1.5, { life: 0.6, size: 0.22, color: BONE, fadeTo: PALE, gravity: -1, drag: 2 });
  }
  if (on(0.15)) floor('ring', c.px, c.pz, 3.2, G1 + 0.3, { color: PALE, hot: 0.8 });
  if (on(G1)) {
    act('Spellcast_Shoot', 0.5, true);
    floor('heptagram', c.ax, c.az, PEN * 2.6, G6 - G1, { color: PALE, hot: 0.6, spin: 0.25 });
    shock(c.ax, c.az, PEN * 3, 0.5, 0, PALE, 'ring');
    sound('shimmer', c.ax, c.az, 100, 1);
  }
  // The slabs, leaning together.
  const sunk = easeIn(seg(G6, G6 + 0.25));
  for (let i = 0; i < 8; i++) {
    const at = G2 + i * 0.09;
    if (t < at || t > G6 + 0.3) continue;
    const a = (i / 8) * TAU + 0.2;
    const x = c.ax + Math.sin(a) * PEN;
    const z = c.az + Math.cos(a) * PEN;
    propTo(2 + i, 'crag', x, ground(x, z), z, c.ax, g, c.az, 2.3, 1, CAIRN).h = (7.5 + (i % 2) * 1.5) * easeOut(seg(at, at + 0.25)) * (1 - 0.9 * sunk);
    if (on(at)) {
      dust(x, ground(x, z) + 0.4, z, 14, 7);
      shake(0.35);
      sound('slam', x, z, 90, 0.7);
      each((v) => chip(v, 0.025));
    }
  }
  if (on(G3)) act('Walking_A', G4 - G3, true);
  // The moon: up over the far side of the field, then down onto the cairn.
  const MR = 11;
  if (t >= G3 && t < G6 + 0.5) {
    const k = sm(seg(G3, G5));
    const d = easeIn(seg(G5 + 0.2, G6));
    const mx = c.ax + sx * lerp(26, 0, k * 0.6 + d * 0.4);
    const mz = c.az + cz * lerp(26, 0, k * 0.6 + d * 0.4);
    const my = lerp(lerp(g - 4, g + 30, k), g + 7.5 + MR * 0.5, d);
    prop(0, 'orb', mx, my, mz, MR * (1 + 0.5 * d), (1 - seg(G6 + 0.1, G6 + 0.5)) * clamp01(k * 3), PALE);
    light(mx, my - MR * 0.5, mz, 4 + 8 * d, 50, 0.08, PALE);
  }
  if (on(G4)) {
    act('Interact', G5 - G4, true);
    light(st.p.x + sx, up(0.6), st.p.z + cz, 6, 10, 0.6, BONE);
    sparks(st.p.x + sx * 0.9, up(0.62), st.p.z + cz * 0.9, 16, 3, { life: 0.8, size: 0.22, color: BONE, fadeTo: PALE, gravity: -1.5, drag: 1.5 });
    for (let i = 0; i < 8; i++) card({ tile: 'trace', x: c.ax + Math.sin((i / 8) * TAU + 0.2) * PEN, y: g + 4, z: c.az + Math.cos((i / 8) * TAU + 0.2) * PEN, size: 1.2, tall: 5, life: G6 - G4, face: 'stand', hot: 1, color: BONE, delay: i * 0.06 });
    sound('shimmer', c.ax, c.az, 100, 1);
    each((v) => chip(v, 0.05));
  }
  if (on(G5)) {
    act('Walking_A', G6 + 0.6 - G5, true);
    sound('rumble', c.ax, c.az, 130, 1);
  }
  if (t > G5 + 0.2 && t < G6) shake(0.25 + 0.5 * seg(G5 + 0.2, G6));
  if (t < G6) pin();
  if (on(G6)) {
    wham(1.8, BONE);
    crater(c.ax, c.az, 10);
    each((v, i) => {
      finish(v, 0.75);
      hitFx(vx(v), midY(v), vz(v), 3, BONE);
      fling(v, c.ax, c.az, 9 + (i % 3) * 1.5, 5 + (i % 2) * 2, 0.1);
    });
    boom(c.ax, g + 2, c.az, 16, PALE, '#5a4a38');
    dust(c.ax, g + 1, c.az, 120, 22);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 34 + i * 14, 0.7 + i * 0.2, i * 0.08, i % 2 ? PALE : BONE, i === 2 ? 'puffRing' : 'thickRing');
    floor('ragged', c.ax, c.az, 11, 2.5, { grow: 1.5, color: PALE, hot: 0.7 });
    card({ tile: 'flare', x: c.ax, y: g + 5, z: c.az, size: 46, grow: 1.3, life: 0.5, hot: 1, color: BONE, hold: 0.4 });
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(G6 + 0.6)) act('Idle', 1.5, true);
  if (t > G6 + 0.2) beats(G6 + 0.2, c.dur, 8, (i) => dust(c.ax + (rnd(i, 1) - 0.5) * 12, g + 6 + rnd(i, 2) * 6, c.az + (rnd(i, 3) - 0.5) * 12, 14, 3));
  slow(t < G6 ? 0.03 : lerp(0.12, 0.6, seg(G6 + 0.3, c.dur)));

  // Above the caster as the circle's drawn; low among the slabs as they close; ahead of the caster on the walk, the
  // moon coming up behind the cairn; the hand on the stone; then before them as they walk off, all of it behind them.
  if (t < G1) {
    camAt(c.px - sx * 2 + cz * 2.5, up(1.9), c.pz - cz * 2 - sx * 2.5, c.px, up(0.3), c.pz, 6, 0.04);
    key(4, '#f4eedc');
  } else if (t < G3) camAt(AX(-PEN - 5, 3), g + 0.7, AZ(-PEN - 5, 3), c.ax, g + 3.5 + 2 * seg(G2, G3), c.az, 16, -0.05);
  else if (t < G4) {
    camAt(X(w - 3.2, 1.7), up(0.55), Z(w - 3.2, 1.7), c.ax, g + 5 + 4 * seg(G3, G4), c.az, 14, 0.03);
    key(2.5, '#f4eedc');
  } else if (t < G5) {
    camAt(st.p.x + cz * 2.6 + sx * 0.4, up(0.7), st.p.z - sx * 2.6 + cz * 0.4, st.p.x + sx * 0.7, up(0.62), st.p.z + cz * 0.7, 3, -0.04);
    key(4.5, '#f4eedc');
  } else {
    camAt(X(w - 3.6, -1.3), up(0.25), Z(w - 3.6, -1.3), lerp(st.p.x, c.ax, 0.25), up(0.8) + 1.2, lerp(st.p.z, c.az, 0.25), 16, 0.03);
    key(3.5, '#f4eedc', 14);
  }
}
defineMove('gravemoon', 'Gravemoon', gravemoon, 8.2, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Skyfang Drake (storm).

const SKY_BLUE = '#4fc8ff';
const SKY_CORE = '#eafaff';
const STORMY = '#08081c';

const arcs = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: SKY_BLUE, drag: 4 });

/**
 * Skyfang Drake, cut to its reference beat for beat (18 s), with a ball of storm where the reference pulls a moon of
 * rock together. The caster's aura flares; they step in, dash, and a black blow throws the foe up onto a crag. The
 * screen goes dark; looking up, a ball of thunderhead gathers over the crag. The caster's hand, close; their arm goes
 * up and lightning comes down out of the ball into it. The lightning takes a shape: a drake's head, close. Two drakes
 * of it wind round the ball. The caster's face, close. The arm comes down, lightning running along it; the drakes
 * dive (one, then the other). Whiteout, a burst on the foe, a dome of lightning on the horizon with the caster small
 * against it; arcs sweep the field, and the wide shot: pillars of lightning standing, the foe falling, the caster.
 */
function stormdrake() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = SKY_BLUE;
  c.core = SKY_CORE;
  const S1 = 1.33; // the step in, then the dash
  const S2 = 1.67; // the black blow
  const S3 = 2.33; // on the crag
  const S4 = 3.0; // dark
  const S5 = 3.33; // the ball gathers
  const S6 = 5.33; // the hand
  const S7 = 6.0; // the arm up: lightning into it
  const S8 = 7.67; // the drake's head
  const S9 = 9.0; // two drakes round the ball
  const S10 = 12.0; // the face
  const S11 = 13.0; // the arm comes down
  const S12 = 13.67; // they dive
  const S13 = 14.33; // whiteout
  const S14 = 14.67; // the burst
  const S15 = 15.0; // the dome on the horizon
  const S16 = 16.33; // arcs across the field
  const S17 = 17.33; // the pillars; the foe falls
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const D = Math.max(4, Math.hypot(fx0 - c.px, fz0 - c.pz));
  const aX = fx0 - sx * 1.6; // where the dash ends
  const aZ = fz0 - cz * 1.6;
  const rX = fx0 + sx * 7; // the crag
  const rZ = fz0 + cz * 7;
  const gR = ground(rX, rZ);
  const CRAG = 3.2;
  const BALL = 12;
  const bX = rX + sx * 4; // the ball, over and beyond the crag
  const bZ = rZ + cz * 4;
  const bY = gR + 24;
  dark(t < S4 ? 0.45 * seg(0, S1) : t < S5 ? 0.97 : t < S15 ? 0.72 : 0.6 * (1 - seg(S17, c.dur)), STORMY);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < S15 ? 0.04 : 0.3);
  // The caster: a step in, the dash, then they stay where it ended.
  const step = t < S1 ? 1.2 * sm(seg(0.4, S1)) : 0;
  if (t < S1) stand(X(step), Z(step), c.yaw);
  else {
    const k = easeIn(seg(S1, S2));
    stand(lerp(X(1.2), aX, k), lerp(Z(1.2), aZ, k), c.yaw);
  }
  const px = st.p.x;
  const pz = st.p.z;
  // The foe: up onto the crag and laid on it until the dive.
  const thrown = easeOut(seg(S2, S3));
  const fx = lerp(fx0, rX, thrown);
  const fz = lerp(fz0, rZ, thrown);
  const fy = lerp(ground(fx0, fz0), gR + CRAG, thrown) + 2.5 * Math.sin(thrown * Math.PI);
  each((v, i) => {
    if (t >= S17) return;
    if (i === 0) hold(v, fx, fy, fz, t > S3, t > S2 && t < S3 ? 3 : 0);
    else hold(v, v.hx, v.hy, v.hz);
  });
  // 0–1.33: the aura flares; a step in.
  if (on(0)) {
    act('Spellcast_Raise', 0.8, true);
    sound('charge', px, pz, 28, 1);
  }
  if (t < S1) {
    if (Math.floor(t * 30) % 2 === 0) card({ tile: 'flame', x: px, y: ground(px, pz), z: pz, size: 1.6, tall: 1.8, life: 0.35, face: 'stand', color: SKY_BLUE, hot: 0.8, alpha: 0.8 });
    if (t < 0.6) arcs(px, up(0.5), pz, 2, 5);
    light(px, up(0.6), pz, 3, 6, 0.08, SKY_BLUE);
  }
  if (on(0.8)) act('Walking_A', 0.53, true);
  // 1.33: the dash; the black blow.
  if (on(S1)) {
    act('Running_B', 0.34, true);
    sound('dive', px, pz, 28, 1);
    lines(0.5);
  }
  if (t > S1 && t < S2) sparks(px, ground(px, pz) + 0.2, pz, 3, 3, { life: 0.5, size: 0.5, color: '#8a8070', fadeTo: '#5a5248', gravity: 2, drag: 2 });
  if (on(S2)) {
    act('Unarmed_Melee_Attack_Punch_A', 0.6, true);
    card({ tile: 'burst', x: fx0, y: ground(fx0, fz0) + 1.2, z: fz0, size: 4, grow: 1.4, life: 0.3, face: 'camera', color: STORMY, smoke: true });
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 2, SKY_BLUE);
    wham(1, STORMY);
    if (f0) chip(f0, 0.12);
    sound('hit_heavy', fx0, fz0, 28, 1);
  }
  // The crag they land on.
  if (t > S2 && t < S17) for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.5;
    const x = rX + Math.cos(a) * 1.4;
    const z = rZ + Math.sin(a) * 1.4;
    propTo(2 + i, 'crag', x, ground(x, z), z, rX, gR, rZ, 2.2, 1, '#4a4652').h = (CRAG + 0.4 + i * 0.6) * (t < S14 ? 1 : 1 - seg(S14, S14 + 0.3));
  }
  if (on(S3)) {
    shake(0.5);
    sparks(rX, gR + CRAG, rZ, 14, 4, { life: 1, size: 0.6, color: '#8a8070', fadeTo: '#3a3640', gravity: 3, drag: 1.5 });
    sound('slam', rX, rZ, 28, 1);
  }
  // 3.33: the ball of storm gathers over the crag; lightning plays in it the rest of the way.
  if (t > S5 && t < S13) {
    const k = easeOut(seg(S5, S6));
    prop(0, 'cloud', bX, bY, bZ, BALL * 2 * (0.4 + 0.6 * k), 0.95, STORMY).h = 0.3 + 0.7 * seg(S7, S8);
    prop(1, 'orb', bX, bY, bZ, BALL * 0.8 * k, 0.35 + 0.4 * seg(S7, S9), SKY_BLUE);
    if (t < S6) beats(S5, S6, 60, (i) => {
      const a = rnd(i, 1) * TAU;
      const e = (rnd(i, 2) - 0.3) * 2;
      const r = BALL * 2.2;
      card({ tile: 'puff', x: bX + Math.cos(a) * r, y: bY + e * 4, z: bZ + Math.sin(a) * r, size: 3, vx: -Math.cos(a) * 9, vy: -e * 3, life: 0.9, face: 'camera', color: '#2a2c44', smoke: true });
    });
    if (Math.floor(t * 10) % 3 === 0) {
      const i = Math.floor(t * 10);
      const a = rnd(i, 3) * TAU;
      bolt(bX + Math.cos(a) * BALL * 0.9, bY + (rnd(i, 4) - 0.5) * BALL, bZ + Math.sin(a) * BALL * 0.9, bX + Math.cos(a + 1.2) * BALL * 0.8, bY + (rnd(i, 5) - 0.5) * BALL, bZ + Math.sin(a + 1.2) * BALL * 0.8, 0.16, 0.12, SKY_CORE);
    }
    light(bX, bY, bZ, 4 + 6 * seg(S7, S9), 30, 0.08, SKY_BLUE);
  }
  if (on(S5)) sound('thunder', bX, bZ, 78, 0.8);
  // 5.33: the hand; 6.0: the arm up, and lightning comes down out of the ball into it.
  if (on(S6)) act('Spellcast_Raise', 2.4, true);
  const hand = { x: px + sx * 0.2 + qx * 0.35, y: up(1.05), z: pz + cz * 0.2 + qz * 0.35 };
  if (t > S6 && t < S8) {
    if (Math.floor(t * 30) % 3 === 0) arcs(hand.x, hand.y, hand.z, 3, 4);
    light(hand.x, hand.y, hand.z, 2 + 3 * seg(S6, S8), 5, 0.08, SKY_BLUE);
  }
  if (t > S7 && t < S8) beats(S7, S8, 12, (i) => {
    bolt(bX + (rnd(i, 6) - 0.5) * 6, bY - BALL * 0.7, bZ + (rnd(i, 7) - 0.5) * 6, hand.x, hand.y, hand.z, 0.2, 0.18, SKY_CORE);
    card({ tile: 'flare', x: hand.x, y: hand.y, z: hand.z, size: 2.4, life: 0.15, face: 'camera', color: SKY_CORE, hot: 1 });
  });
  if (on(S7)) {
    flash(0.3);
    sound('cast_lightning', px, pz, 58, 1);
  }
  if (on(S7 + 0.7)) sound('thunder', px, pz, 78, 1);
  // 7.67–13.67: the drakes. First one head, close; then two winding round the ball.
  const drake = (i: number, phase: number, a: number) => {
    const s = t * 0.9 + phase;
    const tx = bX + Math.cos(s) * BALL * 1.6;
    const tz = bZ + Math.sin(s) * BALL * 1.6;
    const hx = bX + Math.cos(s + 1.6) * BALL * 1.5;
    const hz = bZ + Math.sin(s + 1.6) * BALL * 1.5;
    propTo(5 + i, 'serpent', tx, bY - 3 + i * 4, tz, hx, bY + 1 - i * 3, hz, 1.6, a, SKY_BLUE).h = 7;
    if (Math.floor(t * 20) % 3 === i) arcs(hx, bY + 1 - i * 3, hz, 4, 6);
  };
  if (t > S8 && t < S12) {
    const a = seg(S8, S8 + 0.3);
    drake(0, 0, a);
    if (t > S9 - 0.2) drake(1, Math.PI, seg(S9 - 0.2, S9 + 0.2));
  }
  if (on(S8)) sound('thunder', bX, bZ, 78, 1);
  if (on(S9)) sound('cast_lightning', bX, bZ, 78, 1);
  // 13.0: the arm comes down, lightning running along it; 13.67: the drakes dive, one then the other.
  if (on(S11)) {
    act('2H_Melee_Attack_Chop', 0.9, true);
    sound('cast_whoosh', px, pz, 28, 1);
  }
  if (t > S11 && t < S12) {
    if (Math.floor(t * 30) % 2 === 0) bolt(hand.x, hand.y, hand.z, px + sx * 0.6, up(0.4), pz + cz * 0.6, 0.1, 0.1, SKY_CORE);
    arcs(px + sx * 0.4, up(0.6), pz + cz * 0.4, 2, 4);
  }
  if (t > S12 && t < S13) for (let i = 0; i < 2; i++) {
    const k = easeIn(seg(S12 + i * 0.25, S13));
    const side = i ? -1 : 1;
    const sxo = bX + qx * side * 6;
    const szo = bZ + qz * side * 6;
    const hx = lerp(sxo, fx, k);
    const hy = lerp(bY, fy, k);
    const hz = lerp(szo, fz, k);
    propTo(5 + i, 'serpent', sxo, bY + 10, szo, hx, hy, hz, 1.8, 1, SKY_BLUE).h = 4 * (1 - k);
    arcs(hx, hy, hz, 3, 7);
  }
  if (on(S12)) sound('dive', fx, fz, 78, 1);
  // 14.33: whiteout; 14.67: the burst on the foe; 15.0: the dome on the horizon.
  if (on(S13)) {
    flash(1);
    shake(1.4);
    each((v) => chip(v, 0.2));
    sound('explosion', fx, fz, 88, 1);
    sound('thunder', fx, fz, 88, 1);
  }
  if (t > S14 && t < S15 + 0.1) beats(S14, S15, 8, (i) => {
    const a = (i / 8) * TAU;
    bolt(fx, fy + 1, fz, fx + Math.cos(a) * 6, fy + 1 + (rnd(i, 8) - 0.5) * 5, fz + Math.sin(a) * 6, 0.12, 0.25, SKY_CORE);
    jolt(fx, fy + 1, fz, 2, i);
  });
  if (t > S15 && t < S16 + 0.3) {
    const k = easeOut(seg(S15, S15 + 0.5));
    const a = 1 - seg(S16, S16 + 0.3);
    prop(0, 'dome', fx, gR, fz, 16 * k, 0.8 * a, SKY_BLUE);
    prop(1, 'orb', fx, gR + 2, fz, 10 * k, 0.4 * a, SKY_CORE);
    if (Math.floor(t * 20) % 2 === 0) {
      const i = Math.floor(t * 20);
      const b = rnd(i, 9) * TAU;
      bolt(fx, gR + 4, fz, fx + Math.cos(b) * 14 * k, gR + 4 + rnd(i, 10) * 10, fz + Math.sin(b) * 14 * k, 0.1, 0.12, SKY_CORE);
    }
    light(fx, gR + 6, fz, 8, 40, 0.08, SKY_BLUE);
  }
  if (on(S15)) sound('rumble', fx, fz, 88, 1);
  // 16.33: arcs sweeping the field.
  if (t > S16 && t < S17) beats(S16, S17, 18, (i) => {
    const s1 = (rnd(i, 11) - 0.5) * 16;
    const d1 = D * 0.3 + rnd(i, 12) * D;
    const y = ground(X(d1, s1), Z(d1, s1)) + 0.4 + rnd(i, 13) * 1.5;
    bolt(X(d1, s1 - 8), y, Z(d1, s1 - 8), X(d1 + 3, s1 + 8), y + 0.6, Z(d1 + 3, s1 + 8), 0.09, 0.3, i % 2 ? SKY_CORE : SKY_BLUE);
  });
  if (on(S16)) sound('cast_lightning', px, pz, 58, 1);
  // 17.33: pillars of lightning standing; the foe drops.
  if (t > S17) {
    const a = 1 - seg(S17 + 0.3, c.dur);
    for (let i = 0; i < 4; i++) {
      const s = (i - 1.5) * 5;
      const d = D + 2 + (i % 2) * 3;
      const x = X(d, s);
      const z = Z(d, s);
      prop(8 + i, 'pillar', x, ground(x, z), z, 0.7, 0.9 * a, SKY_CORE).h = 30;
      if (Math.floor(t * 20) % 4 === i) arcs(x, ground(x, z) + 0.5, z, 3, 5);
    }
  }
  if (on(S17)) {
    act('Idle', 1, true);
    each((v) => {
      finish(v, 0.5);
      fling(v, px, pz, 1.5, -2, 0);
    });
    sound('hit_heavy', fx, fz, 28, 1);
  }
  // The shots.
  if (t < S2) {
    const k = t / S2;
    camAt(X(-3 + k * 2, 5.5), g + 2.2, Z(-3 + k * 2, 5.5), X(D * 0.5), g + 1.4, Z(D * 0.5), -10);
  } else if (t < S3) {
    camAt(lerp(px, fx0, 0.5) + qx * 5 - sx * 2, g + 1.2, lerp(pz, fz0, 0.5) + qz * 5 - cz * 2, fx0, g + 1.3, fz0, -12);
  } else if (t < S5) {
    // Low under the crag, the foe laid on it.
    camAt(rX - sx * 6 + qx * 2.5, gR + 0.8, rZ - cz * 6 + qz * 2.5, rX, gR + CRAG + 0.6, rZ, -7);
  } else if (t < S6) {
    // Looking up at the ball as it gathers, the field small below.
    camAt(X(D * 0.35, 4), g + 1.4, Z(D * 0.35, 4), bX, bY - 2, bZ, 0);
  } else if (t < S7) {
    // The hand, close.
    camAt(hand.x - sx * 1.2 - qx * 1.1, hand.y - 0.2, hand.z - cz * 1.2 - qz * 1.1, hand.x, hand.y, hand.z, -17);
  } else if (t < S8) {
    // Behind the caster, the arm up, the ball over them.
    camAt(px - sx * 3.2 - qx * 1.5, up(0.4), pz - cz * 3.2 - qz * 1.5, bX, bY - 4, bZ, -2);
  } else if (t < S9) {
    // The drake's head, close.
    const s = t * 0.9 + 1.6;
    const hx = bX + Math.cos(s) * BALL * 1.5;
    const hz = bZ + Math.sin(s) * BALL * 1.5;
    camAt(hx + Math.cos(s) * 7, bY + 3, hz + Math.sin(s) * 7, hx, bY + 1, hz, -12);
  } else if (t < S10) {
    // The two of them round the ball.
    camAt(bX - sx * 34 + qx * 4, bY - 4, bZ - cz * 34 + qz * 4, bX, bY, bZ, -7);
  } else if (t < S11) {
    camAt(px + sx * 1.7, up(0.74), pz + cz * 1.7, px, up(0.74), pz, -22);
  } else if (t < S12) {
    camAt(px + sx * 1.6 + qx * 2, up(1.1), pz + cz * 1.6 + qz * 2, px, up(0.7), pz, -10);
  } else if (t < S13) {
    // The dive, one side then the other.
    const side = t < S12 + 0.33 ? 1 : -1;
    camAt(fx - sx * 10 + qx * side * 10, fy + 12, fz - cz * 10 + qz * side * 10, lerp(bX, fx, 0.5), lerp(bY, fy, 0.6), lerp(bZ, fz, 0.5), -2);
  } else if (t < S15) {
    camAt(fx - sx * 7 + qx * 3, fy + 2, fz - cz * 7 + qz * 3, fx, fy + 1, fz, -7);
  } else if (t < S16) {
    // The dome on the horizon, the caster small against it.
    camAt(px - sx * 9 - qx * 3, g + 1.6, pz - cz * 9 - qz * 3, fx, gR + 6, fz, -10);
  } else if (t < S17) {
    camAt(X(D * 0.4, -6), g + 1.5, Z(D * 0.4, -6), X(D * 0.8, 2), g + 1.2, Z(D * 0.8, 2), -2);
  } else {
    camAt(X(-5, 1), up(1.4), Z(-5, 1), X(D + 2), g + 4, Z(D + 2), -7);
  }
}
defineMove('stormdrake', 'Skyfang Drake', stormdrake, 18.0, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Abyss Orbs (storm).

const ABYSS = '#6a8cff';
const ABYSS_CORE = '#e6ecff';
const INK = '#06060f';

/**
 * Abyss Orbs, cut to its reference beat for beat (14.5 s). Close on the caster, black orbs ringed in violet turning
 * round them; the orbs go out in a spinning ring and strike white. Far off, a star where they hit. One orb draws out
 * into a staff in the caster's hand. A ridge of black rock rises behind the caster and runs at the foe, spikes
 * shooting out along the ground. The caster's face, an orb beside it. The staff goes up under a dark sky, the orbs
 * round it, and lightning leaves it: a white flash, then close looks at face and hand as the lightning winds round
 * them, a burst of it from the hand. From high above, the lightning closes on one point on the ground; whiteout. The
 * ground from above, cracked and glowing, a blue line through it; then the caster standing in the fires, the orbs
 * back round them.
 */
function abyssorbs() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = ABYSS;
  c.core = ABYSS_CORE;
  const O1 = 0.67; // the orbs go out
  const O2 = 1.33; // they strike: white
  const O3 = 2.0; // the star far off
  const O4 = 2.33; // an orb draws out into a staff
  const O5 = 3.0; // the ridge of rock rises
  const O6 = 4.0; // its spikes run at the foe
  const O7 = 5.0; // the face, an orb beside it
  const O8 = 6.0; // the staff goes up
  const O9 = 6.67; // lightning leaves it
  const O10 = 7.33; // white
  const O11 = 7.67; // close: face, hand, face
  const O12 = 9.67; // the burst from the hand
  const O13 = 10.67; // from above: it closes on one point
  const O14 = 11.33; // whiteout
  const O15 = 12.0; // the cracked ground from above
  const O16 = 13.67; // the caster in the fires
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  dark(t < O14 ? (t < O8 ? 0.55 : 0.8) * sm(seg(0, 0.4)) : 0.5 * (1 - seg(O16, c.dur)), INK);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < O15 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // Those caught: lifted on the spikes, held there through the lightning, let go at the whiteout.
  const lift = t < O6 + 0.3 ? 0 : 2.2 * easeOut(seg(O6 + 0.3, O6 + 0.5));
  each((v, i) => {
    if (t >= O14) return;
    hold(v, v.hx, v.hy + lift * (i === 0 ? 1 : 0.6), v.hz, false, t > O9 && t < O14 ? 0.4 : 0);
  });
  // The orbs: round the caster, out in a spinning ring to the foe, back round the caster.
  const N = 6;
  const out = t > O1 && t < O3 + 0.6;
  for (let i = 0; i < N; i++) {
    if (t > O9 && t < O16) continue;
    const a0 = (i / N) * TAU + t * (out ? 9 : 1.2);
    let x = px + Math.cos(a0) * 1.4;
    let y = up(0.6) + Math.sin(a0 * 2) * 0.25;
    let z = pz + Math.sin(a0) * 1.4;
    if (out) {
      const k = t < O2 ? easeIn(seg(O1, O2)) : 1 - easeOut(seg(O3, O3 + 0.6));
      const r = 1.2 + 0.6 * k;
      const cx = lerp(px + sx * 1.2, fx, k);
      const cy = lerp(up(0.6), gF + 1.2, k);
      const czz = lerp(pz + cz * 1.2, fz, k);
      x = cx + qx * Math.cos(a0) * r;
      y = cy + Math.sin(a0) * r;
      z = czz + qz * Math.cos(a0) * r;
    }
    if (t > O8 && t < O9) {
      const k = easeOut(seg(O8, O9));
      x = lerp(x, px + sx * 0.3 + Math.cos(a0) * 0.6, k);
      y = lerp(y, up(1.25), k);
      z = lerp(z, pz + cz * 0.3 + Math.sin(a0) * 0.6, k);
    }
    prop(i, 'void', x, y, z, 0.32, 1, ABYSS);
  }
  if (on(0)) {
    act('Spellcasting', O1, true);
    sound('cast_dark', px, pz, 28, 1);
  }
  if (on(O1)) {
    act('Spellcast_Shoot', 0.6, true);
    sound('cast_whoosh', px, pz, 28, 1);
  }
  if (out && t < O2) ribbon(12, lerp(px, fx, easeIn(seg(O1, O2))), up(0.6), lerp(pz, fz, easeIn(seg(O1, O2))), lerp(px, fx, easeIn(seg(O1, O2))) + qx * 1.6, up(0.6), lerp(pz, fz, easeIn(seg(O1, O2))) + qz * 1.6, -5, 0.4, 0.7, ABYSS, sx, 0, cz);
  if (on(O2)) {
    flash(0.9);
    hitFx(fx, gF + 1.2, fz, 2.6, ABYSS_CORE);
    each((v) => chip(v, 0.12));
    sparks(fx, gF + 1.2, fz, 30, 10, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: ABYSS, drag: 3 });
    sound('hit_spell', fx, fz, 38, 1);
  }
  if (on(O3)) card({ tile: 'star', x: fx, y: gF + 2, z: fz, size: 4, grow: 1.5, life: 0.5, face: 'camera', color: '#ffffff', hot: 1 });
  // 2.33: an orb draws out into a staff in the caster's hand.
  const hand = { x: px + sx * 0.35 - qx * 0.4, z: pz + cz * 0.35 - qz * 0.4 };
  const staff = t > O4 ? easeOut(seg(O4, O5)) : 0;
  if (t > O4) {
    const top = up(t > O8 ? 1.55 : 1.15);
    propTo(6, 'beam', hand.x, lerp(top, up(0), staff), hand.z, hand.x, top, hand.z, 0.09, 1, INK);
    prop(7, 'crescent', hand.x, top + 0.25, hand.z, 0.35 * staff, 1, ABYSS);
  }
  if (on(O4)) {
    act('Interact', 0.6, true);
    sound('shimmer', px, pz, 18, 1);
  }
  // 3.0: a ridge of black rock rises behind the caster; 4.0: its spikes run out along the ground at the foe.
  const NS = 6;
  for (let i = 0; i < NS; i++) {
    const d = lerp(1.5, D, i / (NS - 1));
    const s = 3.2 + (i % 2) * 0.9;
    const x = X(d, s);
    const z = Z(d, s);
    const at = i === 0 ? O5 : O6 + (i / NS) * 0.5;
    if (t < at || t > O14 + 0.3) continue;
    propTo(8 + i, 'crag', x, ground(x, z), z, X(d + 3, s - 1), 0, Z(d + 3, s - 1), 2 + (i % 3) * 0.5, 1, '#1a1826').h = (5 + (i % 2) * 2.5) * easeOut(seg(at, at + 0.2)) * (1 - seg(O14, O14 + 0.3));
  }
  if (t > O6 && t < O6 + 0.6) beats(O6, O6 + 0.6, 20, (i) => {
    const d = lerp(0, D, i / 20);
    const s = (rnd(i, 1) - 0.5) * 2.5;
    const x = X(d, s);
    const z = Z(d, s);
    propTo(14 + (i % 2), 'crag', x, ground(x, z), z, X(d + 2, s), 0, Z(d + 2, s), 1.1, 1, '#1a1826').h = 3.2;
    sparks(x, ground(x, z) + 0.4, z, 5, 5, { life: 0.6, size: 0.4, color: '#4a4660', fadeTo: '#1a1826', gravity: 8, drag: 1 });
  });
  if (on(O5)) {
    shake(0.5);
    sound('rumble', px, pz, 38, 1);
  }
  if (on(O6)) {
    act('2H_Melee_Attack_Stab', 0.6, true);
    sound('slam', px, pz, 38, 1);
  }
  if (on(O6 + 0.4)) {
    shake(0.7);
    hitFx(fx, gF + 1.5, fz, 2, ABYSS);
    each((v) => chip(v, 0.12));
    sound('hit_heavy', fx, fz, 38, 1);
  }
  // 6.0: the staff up; 6.67: lightning leaves it for the foe.
  const tip = { x: hand.x, y: up(1.6), z: hand.z };
  if (on(O8)) {
    act('Spellcast_Raise', 1.4, true);
    sound('charge', px, pz, 38, 1);
  }
  if (t > O8 && t < O9 && Math.floor(t * 30) % 3 === 0) arcs(tip.x, tip.y, tip.z, 3, 4);
  if (t > O9 && t < O10 + 0.2) beats(O9, O10 + 0.2, 10, (i) => {
    bolt(tip.x, tip.y, tip.z, fx + (rnd(i, 2) - 0.5) * 2, f0 ? midY(f0) : gF + 1.2, fz + (rnd(i, 3) - 0.5) * 2, 0.28, 0.25, i % 2 ? ABYSS_CORE : '#7fd4ff');
    jolt(fx, gF + 1.6, fz, 1.6, i);
  });
  if (on(O9)) {
    act('Spellcast_Shoot', 0.8, true);
    each((v) => chip(v, 0.12));
    sound('cast_lightning', px, pz, 58, 1);
    sound('thunder', fx, fz, 78, 1);
  }
  if (on(O10)) flash(0.8);
  // 7.67–10.33: the lightning winding round the caster, close; the burst from the hand.
  if (t > O11 && t < O13) {
    if (Math.floor(t * 20) % 2 === 0) {
      const i = Math.floor(t * 20);
      const a = rnd(i, 4) * TAU;
      bolt(px + Math.cos(a) * 1.2, up(0.2 + rnd(i, 5) * 1.2), pz + Math.sin(a) * 1.2, px + Math.cos(a + 2) * 0.9, up(0.3 + rnd(i, 6)), pz + Math.sin(a + 2) * 0.9, 0.05, 0.12, '#7fd4ff');
    }
    light(px + sx * 0.6, up(0.9), pz + cz * 0.6, 1.5, 3, 0.08, '#7fd4ff');
  }
  const palm = { x: px + sx * 0.55 + qx * 0.35, y: up(0.75), z: pz + cz * 0.55 + qz * 0.35 };
  if (on(O12)) {
    act('Spellcast_Shoot', 0.8, true);
    sound('cast_lightning', px, pz, 58, 1);
  }
  if (t > O12 && t < O13) {
    card({ tile: 'flare', x: palm.x, y: palm.y, z: palm.z, size: 2 + 3 * seg(O12, O13), life: 0.1, face: 'camera', color: '#7fd4ff', hot: 1 });
    if (Math.floor(t * 30) % 2 === 0) {
      const i = Math.floor(t * 30);
      const a = rnd(i, 7) * TAU;
      bolt(palm.x, palm.y, palm.z, palm.x + Math.cos(a) * 3 + sx * 2, palm.y + Math.sin(a) * 2, palm.z + Math.sin(a) * 3 + cz * 2, 0.12, 0.1, '#ffffff');
    }
  }
  // 10.67: from above, the lightning closes on one point.
  if (t > O13 && t < O14) {
    const k = seg(O13, O14);
    beats(O13, O14, 16, (i) => {
      const a = (i / 16) * TAU * 3;
      const r = 16 * (1 - k * 0.6);
      bolt(fx + Math.cos(a) * r, gF + 0.5, fz + Math.sin(a) * r, fx, gF + 0.3, fz, 0.24, 0.2, i % 2 ? '#ffffff' : '#7fd4ff');
    });
    floor('ripples', fx, fz, 6, 0.3, { grow: 0.3, color: '#7fd4ff', hot: 0.8 });
    light(fx, gF + 1, fz, 6, 14, 0.08, '#7fd4ff');
  }
  if (on(O14)) {
    flash(1);
    shake(1.5);
    crater(fx, fz, 4.5);
    each((v) => {
      finish(v, 0.6);
      fling(v, fx, fz, 8, 7, 0.1);
    });
    sound('explosion', fx, fz, 88, 1);
    sound('finisher', fx, fz, 88, 1);
  }
  // 12.0: the ground from above, cracked and glowing, a blue line through it.
  if (t > O15) {
    if (on(O15)) for (let i = 0; i < 14; i++) {
      const a = rnd(i, 8) * TAU;
      const r = 2 + rnd(i, 9) * 9;
      floor('ragged', fx + Math.cos(a) * r, fz + Math.sin(a) * r, 1.5 + rnd(i, 10) * 2, c.dur - O15, { color: '#ff5a1a', hot: 0.8 });
    }
    if (t < O16) streak(X(D - 10, 0.5), gF + 0.3, Z(D - 10, 0.5), X(D + 10, 0.5), gF + 0.3, Z(D + 10, 0.5), 0.35, 0.1, '#7fd4ff');
    if (Math.floor(t * 10) % 2 === 0) {
      const i = Math.floor(t * 10);
      const a = rnd(i, 11) * TAU;
      const r = 2 + rnd(i, 12) * 8;
      fires(fx + Math.cos(a) * r, fz + Math.sin(a) * r, 0.5, 1, i, 1.2, 0.8, '#ff6a2a');
      sparks(fx + Math.cos(a) * r, gF + 0.3, fz + Math.sin(a) * r, 2, 2, { life: 1.2, size: 0.2, color: '#ffb070', fadeTo: '#ff3a10', gravity: -2, drag: 1 });
    }
  }
  if (on(O16)) act('Idle', 1, true);
  // The shots.
  if (t < O1) {
    camAt(px + sx * 2.2 + qx * 0.6, up(0.85), pz + cz * 2.2 + qz * 0.6, px, up(0.75), pz, -14);
  } else if (t < O2) {
    camAt(px - sx * 3 + qx * 2.2, up(0.7), pz - cz * 3 + qz * 2.2, lerp(px, fx, 0.4), up(0.5), lerp(pz, fz, 0.4), -10);
  } else if (t < O3) {
    camAt(fx - sx * 4 + qx * 2, gF + 1.6, fz - cz * 4 + qz * 2, fx, gF + 1.2, fz, -7);
  } else if (t < O4) {
    camAt(X(-6, 4), g + 9, Z(-6, 4), fx, gF + 1, fz, -12);
  } else if (t < O5) {
    // The staff drawn out, low and close.
    camAt(hand.x + sx * 2.6 - qx * 1.4, up(0.25), hand.z + cz * 2.6 - qz * 1.4, hand.x, up(0.7), hand.z, -14);
  } else if (t < O6) {
    camAt(X(1.5, -6), g + 1.4, Z(1.5, -6), X(1.5, 3), g + 2.4, Z(1.5, 3), -7);
  } else if (t < O7) {
    // Down the line of the spikes, from low.
    camAt(X(-5, -2), g + 2.4, Z(-5, -2), X(D), g + 1.4, Z(D), -7);
  } else if (t < O8) {
    camAt(px + sx * 1.8 - qx * 0.5, up(0.76), pz + cz * 1.8 - qz * 0.5, px, up(0.74), pz, -22);
  } else if (t < O10) {
    camAt(X(2, -7), g + 0.9, Z(2, -7), X(D * 0.45, 0), g + 2.4, Z(D * 0.45, 0), -4);
  } else if (t < O11) {
    camAt(px - sx * 2.5 + qx * 2, up(1), pz - cz * 2.5 + qz * 2, fx, gF + 1.4, fz, -7);
  } else if (t < O12) {
    // Face from the side; the hand; face from the front.
    if (t < 8.33) camAt(px + qx * 1.8 + sx * 0.8, up(0.76), pz + qz * 1.8 + cz * 0.8, px, up(0.72), pz, -20, 0.1);
    else if (t < 8.67) camAt(palm.x + sx * 1.1 - qx * 0.6, palm.y + 0.3, palm.z + cz * 1.1 - qz * 0.6, palm.x, palm.y, palm.z, -17);
    else camAt(px + sx * 1.6, up(0.75), pz + cz * 1.6, px, up(0.73), pz, -24, -0.08);
  } else if (t < O13) {
    camAt(px + sx * 2.6 + qx * 0.5, up(0.7), pz + cz * 2.6 + qz * 0.5, px, up(0.7), pz, -12);
  } else if (t < O16) {
    // From high above.
    camAt(fx - sx * 1.5, gF + 26, fz - cz * 1.5, fx, gF, fz, -7);
  } else {
    camAt(px + sx * 6 + qx * 1.5, up(1.2), pz + cz * 6 + qz * 1.5, px, up(0.6), pz, -12);
  }
}
defineMove('abyssorbs', 'Abyss Orbs', abyssorbs, 14.5, 20, 7.5);
