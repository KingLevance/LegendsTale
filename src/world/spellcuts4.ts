/* The great spells, second telling (see spellcuts3.ts): Gravemoon, Skyfang Drake and Abyss Orbs, each a long scene of
   this game's own making with the caster in it throughout. */
import { act, apart, AX, AZ, beats, camAt, card, chip, clamp01, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor, jolt, strike } from './spells';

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
 * Skyfang Drake. Lightning comes down the raised staff, and what winds up round the caster from their feet isn't a
 * bolt but a drake of it. They run at the foe, the drake running the air over their shoulder like a banner; they
 * plant a foot and throw the staff's head forward, and it goes past them, takes the foe up in its jaws, and turns a
 * loop over the field with them. Then it comes down nose first. The caster is already walking.
 */
function stormdrake() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = SKY_BLUE;
  c.core = SKY_CORE;
  const S1 = 0.55; // lightning down the staff
  const S2 = 1.2; // the run
  const S3 = 2.6; // the throw: it takes them
  const S4 = 3.1; // the loop
  const S5 = 5.0; // nose down
  const S6 = 5.6; // lands
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  const RUN = Math.max(0, D - 6.5);
  dark(t < S6 ? 0.68 * sm(seg(0, 0.5)) : 0.68 * (1 - seg(S6 + 0.4, S6 + 1.2)), STORMY);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  const ran = sm(seg(S2, S3 - 0.15)) * RUN;
  stand(X(ran), Z(ran), c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // The drake's head: winding up round the caster; over their shoulder on the run; out to the foe; round the loop;
  // and down.
  let hx: number, hy: number, hz: number, tx: number, ty: number, tz: number, arc: number;
  const LC = g + 13;
  const LR = 7.5;
  if (t < S2) {
    const k = seg(S1, S2);
    const a = c.yaw + k * TAU * 1.5;
    hx = px + Math.sin(a) * 1.6;
    hz = pz + Math.cos(a) * 1.6;
    hy = g0 + 0.4 + k * 3.4;
    tx = px + Math.sin(a - 2.2) * 1.6;
    tz = pz + Math.cos(a - 2.2) * 1.6;
    ty = g0 + 0.2;
    arc = 1.2;
  } else if (t < S3) {
    hx = px + sx * 4.5 + cz * 0.9;
    hz = pz + cz * 4.5 - sx * 0.9;
    hy = up(1.45) + 0.4 * Math.sin(t * 9);
    tx = px - sx * 6;
    tz = pz - cz * 6;
    ty = up(0.9);
    arc = 1.4;
  } else {
    const out = easeOut(seg(S3, S4));
    const loop = seg(S4, S5) * TAU;
    const dive = easeIn(seg(S5, S6));
    const lx = c.ax - Math.sin(loop) * LR * sx;
    const lz = c.az - Math.sin(loop) * LR * cz;
    const ly = LC - Math.cos(loop) * LR;
    hx = t < S4 ? lerp(px + sx * 4.5, c.ax, out) : lerp(lx, c.ax, dive);
    hz = t < S4 ? lerp(pz + cz * 4.5, c.az, out) : lerp(lz, c.az, dive);
    hy = t < S4 ? lerp(up(1.45), LC - LR, out) : t < S5 ? ly : lerp(LC - LR, g + 1, dive) + (1 - dive) * 0;
    if (t >= S5) hy = lerp(LC + LR * 0.6, g + 1, dive);
    tx = px - sx * 2;
    tz = pz - cz * 2;
    ty = up(1.2);
    arc = t < S4 ? 2 : 6;
  }
  if (t >= S1 && t < S6 + 0.25) {
    propTo(1, 'serpent', tx, ty, tz, hx, hy, hz, t < S2 ? 0.32 : lerp(0.45, 1.25, easeOut(seg(S3, S4))), clamp01(seg(S1, S1 + 0.2) * (1 - seg(S6, S6 + 0.25))), SKY_BLUE).h = arc;
    if (Math.floor(t * 30) % 2 === 0) arcs(hx, hy, hz, 3);
    light(hx, hy, hz, 5, 12, 0.08, SKY_BLUE);
  }
  if (on(0)) {
    act('Spellcast_Raise', S2, true);
    sound('charge', c.px, c.pz, 70, 0.8);
  }
  if (on(S1)) {
    strike(c.px + sx * 0.5, up(1.3), c.pz + cz * 0.5, 22, 0.5, 0.25, 3);
    jolt(c.px + sx * 0.5, up(1.3), c.pz + cz * 0.5, 1.4, 4);
    flash(0.6);
    shake(0.6);
    sound('thunder', c.px, c.pz, 110, 1);
    sound('cast_lightning', c.px, c.pz, 90, 1);
  }
  if (on(S2)) {
    act('Running_B', S3 - S2 - 0.15, true);
    shock(c.px, c.pz, 10, 0.4, 0, SKY_BLUE, 'ring');
    sound('cast_whoosh', c.px, c.pz, 80, 1);
  }
  if (t > S2 && t < S3 && Math.floor(t * 30) % 3 === 0) {
    arcs(px, g0 + 0.3, pz, 3, 4);
    floor('crackle', px, pz, 2.4, 0.3, { color: SKY_BLUE, hot: 0.9, rot: rnd(Math.floor(t * 30), 1) * TAU });
  }
  if (on(S3 - 0.15)) act('Spellcast_Shoot', 0.7, true);
  if (on(S3)) {
    lines(1);
    punch(0.5);
    shock(px, pz, 12, 0.4, 0, SKY_CORE, 'ring');
    sound('dive', px, pz, 110, 1);
  }
  // Taken: in its jaws, round the loop.
  if (t < S4) pin();
  else if (t < S6) each((v, i) => {
    const k = sm(seg(S4, S4 + 0.3));
    hold(v, lerp(v.hx, hx + ((i % 3) - 1) * 0.7, k), lerp(v.hy, hy - 0.8 + (i % 2) * 0.6, k), lerp(v.hz, hz + ((i % 2) - 0.5) * 0.9, k), false, (t - S4) * 5 + i);
  });
  if (on(S4)) {
    each((v) => {
      chip(v, 0.1);
      jolt(vx(v), midY(v), vz(v), 1.2, 7);
    });
    wham(0.7, SKY_CORE);
    sound('hit_heavy', c.ax, c.az, 110, 1);
    sound('cast_lightning', c.ax, c.az, 110, 0.9);
    act('Idle', 1, true);
  }
  if (t > S4 && t < S5) beats(S4, S5, 10, (i) => {
    jolt(hx, hy, hz, 1, i);
    each((v) => chip(v, 0.015));
    if (i % 3 === 0) sound('cast_lightning', c.ax, c.az, 110, 0.5);
  });
  if (on(S5)) {
    act('Walking_A', c.dur - S5, true);
    lines(1);
    sound('dive', c.ax, c.az, 130, 1);
  }
  if (on(S6)) {
    wham(1.9, SKY_CORE);
    flash(1);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, SKY_CORE);
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 48, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 4, z: c.az, size: 24, life: 0.8, hot: 1, color: SKY_BLUE });
    shock(c.ax, c.az, 44, 0.7, 0, SKY_CORE);
    shock(c.ax, c.az, 58, 1, 0.08, SKY_BLUE, 'puffRing');
    floor('crackle', c.ax, c.az, 20, 1.6, { color: SKY_BLUE, hot: 1, grow: 1.4 });
    arcs(c.ax, g + 2, c.az, 120, 20);
    light(c.ax, g + 5, c.az, 18, 60, 1.2, SKY_BLUE);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('thunder', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > S6 && t < S6 + 1.2) prop(2, 'dome', c.ax, g, c.az, 10 + 12 * easeOut(seg(S6, S6 + 1.2)), 1 - seg(S6, S6 + 1.2), SKY_BLUE);
  if (t > S6 + 0.1) beats(S6 + 0.1, c.dur - 0.3, 9, (i) => {
    const a = c.yaw + (rnd(i, 51) - 0.5) * Math.PI;
    const d = 3 + rnd(i, 52) * 9;
    strike(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d), c.az + Math.cos(a) * d, 20, 0.3, 0.2, i);
    jolt(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d) + 0.5, c.az + Math.cos(a) * d, 1.2, i);
    if (i % 2 === 0) sound('thunder', c.ax, c.az, 120, 0.5);
  });
  slow(t < S6 ? 0.03 : lerp(0.12, 0.6, seg(S6 + 0.3, c.dur)));

  // Round the caster as it winds up; beside the run, then ahead of it; from behind them as it goes; from the field
  // under the loop; under its nose as it comes down; and before the caster, walking away from the light.
  if (t < S2) {
    onMe(0.7 - t * 0.9, 4.2, 0.02, 4, 0.03, 0.6);
    key(4, '#e4f6ff');
  } else if (t < S2 + 0.75) {
    camAt(px + cz * 6.5 + sx * 2.5, up(0.4), pz - sx * 6.5 + cz * 2.5, px + sx * 1.5, up(0.8), pz + cz * 1.5, 10, -0.04);
    key(3.5, '#e4f6ff');
  } else if (t < S3) {
    camAt(X(RUN + 5, -1.6), g0 + 0.5, Z(RUN + 5, -1.6), px, up(0.9), pz, 10, 0.05);
    key(4, '#e4f6ff', 14);
  } else if (t < S4) shoulder(-1.8, 3.4, 0.7, c.ax, g + 3, c.az, 12, 0.05);
  else if (t < S5) camAt(AX(-3, 14), g + 1.2, AZ(-3, 14), c.ax, LC - 1, c.az, 18, 0.04);
  else if (t < S6) camAt(AX(5, 3), g + 0.7, AZ(5, 3), c.ax, lerp(g + 12, g + 3, seg(S5, S6)), c.az, 20, 0.1);
  else {
    camAt(X(RUN - 5, 1.6), g0 + 0.6, Z(RUN - 5, 1.6), lerp(px, c.ax, 0.4), g + 3.5, lerp(pz, c.az, 0.4), 14, -0.03);
    key(3, '#e4f6ff', 14);
  }
  if (t >= S5) stand(X(RUN - 3.2 * sm(seg(S5, c.dur))), Z(RUN - 3.2 * sm(seg(S5, c.dur))), c.yaw + Math.PI);
}
defineMove('stormdrake', 'Skyfang Drake', stormdrake, 7.6, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Abyss Orbs (storm).

const ABYSS = '#6a8cff';
const ABYSS_CORE = '#e6ecff';
const INK = '#06060f';

/**
 * Abyss Orbs. The staff cracks down and the caster's shadow runs out from under them like ink; six black orbs come up
 * out of it and turn about their knees. They walk at the foe, and one by one the orbs drop back into the ground and
 * run under it; where each comes up, it comes up as a spike of black rock with someone on the end of it. A raised
 * hand calls them out of the spikes and together over the field into one. The hand closes: the one orb drinks
 * everything toward it, and then gives it all back.
 */
function abyssorbs() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = ABYSS;
  c.core = ABYSS_CORE;
  const O1 = 0.7; // the staff: the shadow runs out
  const O2 = 1.5; // the walk; the first orb goes
  const STEP = 0.36;
  const O3 = O2 + 6 * STEP + 0.25; // all six up; the hand raised
  const O4 = O3 + 1.1; // one orb; the hand closes
  const O5 = O4 + 0.85; // it gives it back
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const HI = g + 11;
  dark(t < O5 ? 0.72 * sm(seg(0.1, O1 + 0.2)) : 0.72 * (1 - seg(O5 + 0.4, O5 + 1.2)), INK);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  const w = sm(seg(O2, O3)) * 3.2;
  stand(X(w), Z(w), c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('2H_Melee_Attack_Chop', O1 + 0.3, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  if (on(O1)) {
    floor('ripples', c.px, c.pz, 2, 0.8, { grow: 5, color: ABYSS, hot: 0.6 });
    shock(c.px, c.pz, 12, 0.5, 0, ABYSS, 'ring');
    shake(0.5);
    sound('slam', c.px, c.pz, 80, 1);
  }
  if (t >= O1 && t < O3) prop(15, 'pool', px, g0, pz, lerp(1, 7, easeOut(seg(O1, O1 + 0.5))), 0.85 * (1 - seg(O3 - 0.4, O3)), '#1a1838').h = 0.4;
  if (on(O2)) act('Walking_A', O3 - O2, true);
  // Where each spike stands: under one of those caught.
  const spot = (i: number) => {
    const v = V(i);
    const a = (i / 6) * TAU;
    return v && i < c.victims.length ? { x: v.hx, z: v.hz } : { x: c.ax + Math.sin(a) * 3.5, z: c.az + Math.cos(a) * 3.5 };
  };
  for (let i = 0; i < 6; i++) {
    const go = O2 + i * STEP;
    const hit = go + 0.3;
    const s = spot(i);
    const a = t * 2.4 + (i / 6) * TAU;
    const tipH = 5 + (i % 3) * 1.3;
    const tip = ground(s.x, s.z) + tipH;
    const merge = sm(seg(O3 + 0.15 + i * 0.05, O4 - 0.1));
    if (t < go) {
      // About the caster's knees.
      const up0 = easeOut(seg(O1 + 0.1 + i * 0.07, O1 + 0.5 + i * 0.07));
      if (t > O1 + 0.1 + i * 0.07) prop(i, 'void', px + Math.sin(a) * 1.25, g0 - 0.5 + 1.2 * up0 + 0.1 * Math.sin(t * 5 + i), pz + Math.cos(a) * 1.25, 0.26, 1, ABYSS);
    } else if (t < hit) {
      // Under the ground: a furrow running to them.
      const k = easeIn(seg(go, hit));
      const x = lerp(px, s.x, k);
      const z = lerp(pz, s.z, k);
      if (Math.floor(t * 60) % 2 === 0) {
        floor('ripples', x, z, 1.6, 0.4, { grow: 2, color: ABYSS, hot: 0.7 });
        sparks(x, ground(x, z) + 0.2, z, 4, 3, { life: 0.5, size: 0.22, color: ABYSS_CORE, fadeTo: ABYSS, gravity: 8, drag: 1 });
      }
    } else if (t < O4) {
      // Out of the spike's point, and up to the others.
      prop(i, 'void', lerp(s.x, c.ax, merge), lerp(tip + 0.8, HI, merge), lerp(s.z, c.az, merge), lerp(0.45, 1.3, merge), 1, ABYSS);
    }
    if (on(go)) {
      sound('poof', px, pz, 70, 0.8);
      floor('ripples', px + Math.sin(a) * 1.5, pz + Math.cos(a) * 1.5, 1.2, 0.4, { grow: 3, color: ABYSS, hot: 0.7 });
    }
    // The spike, and whoever's on it.
    if (t >= hit && t < O4 + 0.3) propTo(6 + i, 'crag', s.x, ground(s.x, s.z), s.z, c.ax, g, c.az, 1.3, 1 - seg(O4, O4 + 0.3), '#2a2a4a').h = tipH * easeOut(seg(hit, hit + 0.14));
    if (on(hit)) {
      sparks(s.x, ground(s.x, s.z) + 0.4, s.z, 22, 9, { life: 0.8, size: 0.28, color: ABYSS_CORE, fadeTo: ABYSS, gravity: 14, drag: 0.6 });
      shock(s.x, s.z, 8, 0.35, 0, ABYSS, 'ring');
      shake(0.45);
      sound('hit_heavy', s.x, s.z, 100, 0.9);
      const v = V(i);
      if (v && i < c.victims.length) {
        chip(v, 0.08);
        hitFx(vx(v), midY(v), vz(v), 1.6, ABYSS_CORE);
      }
    }
  }
  // Those caught: thrown up on their spike and held on its point; then drawn up to the one orb.
  const drink = easeIn(seg(O4, O5));
  each((v, i) => {
    const hit = O2 + (i % 6) * STEP + 0.3;
    if (t < hit) hold(v, v.hx, v.hy, v.hz);
    else if (t < O5) {
      const k = easeOut(seg(hit, hit + 0.16));
      const tipH = 5 + ((i % 6) % 3) * 1.3;
      hold(v, lerp(v.hx, c.ax, drink), lerp(lerp(v.hy, v.hy + tipH - 0.6, k), HI - 1, drink), lerp(v.hz, c.az, drink), k > 0.9, drink * 6 + i, 1 - 0.4 * drink);
    }
  });
  if (on(O3)) {
    act('Spellcast_Raise', O4 - O3, true);
    sound('gather', c.ax, c.az, 110, 1);
  }
  if (t >= O4 - 0.1 && t < O5 + 0.1) prop(0, 'void', c.ax, HI, c.az, lerp(3.2, 7.5, easeOut(seg(O4 - 0.1, O4 + 0.3))) * (1 - 0.8 * easeIn(seg(O5 - 0.2, O5))), 1, ABYSS);
  if (on(O4)) {
    act('Spellcast_Shoot', 0.7, true);
    wham(0.6, ABYSS_CORE);
    sound('charge', c.ax, c.az, 120, 1);
    for (let i = 0; i < 6; i++) {
      const s = spot(i);
      sparks(s.x, ground(s.x, s.z) + 3, s.z, 16, 8, { life: 0.8, size: 0.3, color: '#3a3a5a', fadeTo: '#101020', gravity: 14, drag: 0.5 });
    }
  }
  if (t > O4 && t < O5) {
    gather(c.ax, HI, c.az, 16, 4, 0.25, Math.floor(t * 30), ABYSS);
    shake(0.3);
    each((v) => chip(v, 0.004));
  }
  if (on(O5)) {
    wham(1.9, ABYSS_CORE);
    flash(1);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, ABYSS_CORE);
      fling(v, c.ax, c.az, 8 + (i % 3) * 1.5, 3 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: HI, z: c.az, size: 54, grow: 1.4, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: HI - 3, z: c.az, size: 28, life: 0.8, hot: 1, color: ABYSS });
    shock(c.ax, c.az, 46, 0.7, 0, ABYSS_CORE);
    shock(c.ax, c.az, 60, 1, 0.08, ABYSS, 'puffRing');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      strike(c.ax + Math.sin(a) * 6, ground(c.ax + Math.sin(a) * 6, c.az + Math.cos(a) * 6), c.az + Math.cos(a) * 6, HI - g, 0.35, 0.3, i);
    }
    sparks(c.ax, HI, c.az, 130, 22, { life: 1.2, size: 0.3, color: ABYSS_CORE, fadeTo: ABYSS, gravity: 8, drag: 0.6 });
    light(c.ax, HI - 2, c.az, 18, 60, 1.2, ABYSS);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > O5 && t < O5 + 1.1) prop(1, 'dome', c.ax, g, c.az, 12 + 12 * easeOut(seg(O5, O5 + 1.1)), 1 - seg(O5, O5 + 1.1), ABYSS);
  slow(t < O5 ? 0.03 : lerp(0.12, 0.6, seg(O5 + 0.3, c.dur)));

  // Low before the caster as the orbs come up; behind them as the first two go; at the ground among the foe for the
  // next two; from the side for the last; behind and under the raised hand; the hand; and wide.
  const n = Math.floor((t - O2) / STEP);
  if (t < O2) {
    onMe(0.35 + t * 0.2, 4, 0.03, 4, 0.03, 0.35);
    key(3.5, '#dfe6ff');
  } else if (t < O3 && n < 2) shoulder(1.5, 3.2, 0.75, c.ax, g + 2, c.az, 10, -0.04);
  else if (t < O3 && n < 4) camAt(AX(6.5, -4), g + 0.7, AZ(6.5, -4), c.ax, g + 3.5, c.az, 18, 0.06);
  else if (t < O3) camAt(AX(-2, 15), g + 2, AZ(-2, 15), c.ax, g + 4, c.az, 12, -0.03);
  else if (t < O4) shoulder(-1.7, 3.6, 0.3, c.ax, g + 7 + 2 * seg(O3, O4), c.az, 16, 0.05);
  else if (t < O4 + 0.45) {
    camAt(px + sx * 2.2 - cz * 1.1, up(0.8), pz + cz * 2.2 + sx * 1.1, px, up(0.72), pz, 2, -0.05);
    key(4.5, '#dfe6ff');
  } else camAt(AX(-13, 12), g + 1.6, AZ(-13, 12), c.ax, g + 7, c.az, 14, 0.04);
}
defineMove('abyssorbs', 'Abyss Orbs', abyssorbs, 7.9, 20, 7.5);
