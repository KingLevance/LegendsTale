/* The great spells, second telling (see spellcuts3.ts): Skyfall Spiral, Twin Thunderfangs and Genesis, each a scene
   of this game's own making with the caster in it throughout. */
import { act, apart, AX, AZ, beats, bolt, camAt, card, chip, clamp01, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor, jolt, strike } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];
const D_ = (c: { px: number; pz: number; ax: number; az: number }) => Math.max(4, Math.hypot(c.ax - c.px, c.az - c.pz));

// ---------------------------------------------------------------------------------------------------------------------
// Skyfall Spiral (wind).

const SKY = '#7fd4ff';
const SKY_CORE = '#ffffff';
const HAZE = '#04121a';

const gust = (x: number, y: number, z: number, n: number, speed = 6) => sparks(x, y, z, n, speed, { life: 0.6, size: 0.24, color: SKY_CORE, fadeTo: SKY, gravity: -1, drag: 2 });

const CLOAK = '#ff8a4a';
const CLOAK_CORE = '#ffe2b0';

/** The cloak of fire-coloured wind round the caster, spiked like flame. */
function cloak(x: number, y: number, z: number, k: number) {
  if (Math.floor(st.t * 30) % 2) return;
  const i = Math.floor(st.t * 30);
  card({ tile: 'flame', x, y, z, size: 1.9 * k, tall: 1.5, life: 0.22, face: 'stand', color: i % 4 ? CLOAK : CLOAK_CORE, hot: 0.8, alpha: 0.85 });
}
/** Three ribbons of wind turning round an axis: the drill. */
function drill(x: number, y: number, z: number, ax: number, az: number, r: number, a: number) {
  const px = az;
  const pz = -ax;
  for (let i = 0; i < 3; i++) {
    const s = st.t * 22 + (i * TAU) / 3;
    const ox = px * Math.cos(s) * r;
    const oy = Math.sin(s) * r;
    const oz = pz * Math.cos(s) * r;
    ribbon(10 + i, x - ax * i * 0.6, y, z - az * i * 0.6, x - ax * i * 0.6 + ox, y + oy, z - az * i * 0.6 + oz, 3.6, 0.35, a, i === 1 ? CLOAK : SKY, ax, 0, az);
  }
}

/**
 * Skyfall Spiral, cut to its reference beat for beat (17.8 s). The caster's aura, then a cloak of fire-coloured wind
 * bursts out round them. A spinning strike up close, a white flash; they turn into a drill of wind and go through
 * the foe, carrying them far across the land in a white wake into a crag. Close as the drill grinds into their back;
 * a sphere of wind forms in the caster's hand, a flash, the hand close, a swing of it, the caster's face, the sphere
 * filling the frame, the foe from behind as it comes; it goes in. The foe is thrown so high the land curves away;
 * they fall through cloud; a crater from above, rings in the ground; a dome of fire goes up over it. The foe drops
 * out of the sky, the caster stands in the smoke, and it's over.
 */
function skyspiral() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = SKY;
  c.core = SKY_CORE;
  const W1 = 0.85; // the cloak bursts out
  const W2 = 2.15; // the spinning strike
  const W3 = 3.15; // white flash
  const W4 = 3.5; // the drill
  const W5 = 4.15; // it hits; they're carried off
  const W6 = 5.8; // into the crag
  const W7 = 6.5; // close: the drill in their back
  const W8 = 7.8; // the sphere forms
  const W9 = 8.15; // flash
  const W10 = 9.15; // the hand, close
  const W11 = 9.8; // the swing
  const W12 = 10.5; // the face
  const W13 = 10.8; // the sphere fills the frame
  const W14 = 11.15; // behind the foe
  const W15 = 11.8; // it goes in
  const W16 = 12.15; // thrown up past the clouds
  const W17 = 12.8; // falling through cloud
  const W18 = 13.5; // the crater from above
  const W19 = 14.15; // the dome of fire
  const W20 = 15.15; // the foe drops; the caster in the smoke
  const W21 = 16.85; // stands; it's over
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const CARRY = 14;
  const fx1 = fx0 + sx * CARRY; // where the drill leaves them
  const fz1 = fz0 + cz * CARRY;
  const g1 = ground(fx1, fz1);
  const cX = fx1 - sx * 1.5; // where the caster stands for the sphere
  const cZ = fz1 - cz * 1.5;
  dark(t < W19 ? 0.45 * sm(seg(0, W1)) + 0.15 * seg(W4, W5) : 0.6 * (1 - seg(W21, c.dur)), HAZE);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < W20 ? 0.04 : 0.3);
  // The caster: stand; the strike; the drill flies; stands for the sphere; and after.
  const carry = easeIn(seg(W5, W6));
  if (t < W2) stand(c.px, c.pz, c.yaw);
  else if (t < W4) {
    const k = easeOut(seg(W2, W2 + 0.3));
    stand(lerp(c.px, fx0 - sx * 1.4, k), lerp(c.pz, fz0 - cz * 1.4, k), c.yaw);
  } else if (t < W8) {
    const d = t < W5 ? -1.4 - 3 * (1 - easeIn(seg(W4, W5))) : -1.2;
    const bx = lerp(fx0, fx1, carry) + sx * d;
    const bz = lerp(fz0, fz1, carry) + cz * d;
    stand(bx, bz, c.yaw, 0.9);
  } else stand(cX, cZ, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // The foe: knocked by the strike, carried by the drill, then up, and down into the crater.
  const knock = t > W2 + 0.3 ? 0.8 * easeOut(seg(W2 + 0.3, W3)) : 0;
  let fx = lerp(fx0, fx1, carry) + sx * knock;
  let fz = lerp(fz0, fz1, carry) + cz * knock;
  let fy = ground(fx, fz) + (t > W4 ? 0.9 : 0);
  if (t > W15) {
    fx = fx1 + sx * 2;
    fz = fz1 + cz * 2;
    const upk = easeOut(seg(W15, W17));
    const down = easeIn(seg(W17, W18));
    fy = g1 + 0.9 + 46 * upk * (1 - down);
  }
  each((v, i) => {
    if (t >= W19) return;
    if (i === 0) hold(v, fx, fy, fz, t > W4, t > W15 ? 4 : t > W4 ? 1 : 0);
    else hold(v, v.hx, v.hy, v.hz);
  });
  // 0–0.85: the aura; 0.85: the cloak bursts out round them, and stays.
  if (on(0)) {
    act('Spellcast_Raise', W1, true);
    sound('charge', px, pz, 90, 1);
  }
  if (t < W1) {
    if (Math.floor(t * 30) % 2 === 0) card({ tile: 'flame', x: px, y: ground(px, pz), z: pz, size: 1.5, tall: 1.8, life: 0.3, face: 'stand', color: SKY, hot: 0.8, alpha: 0.8 });
    gust(px, up(0.4), pz, 1, 3);
  }
  if (on(W1)) {
    flash(0.3);
    card({ tile: 'burst', x: px, y: up(0.6), z: pz, size: 5, grow: 1.5, life: 0.5, face: 'camera', color: CLOAK, hot: 0.9 });
    sparks(px, up(0.6), pz, 30, 9, { life: 0.7, size: 0.3, color: CLOAK_CORE, fadeTo: CLOAK, drag: 2 });
    shake(0.5);
    sound('cast_fire', px, pz, 100, 1);
  }
  if (t > W1 && t < W21) cloak(px, ground(px, pz) + (t > W4 && t < W8 ? 0.6 : 0), pz, t < W1 + 0.4 ? 1 + 1.2 * (1 - seg(W1, W1 + 0.4)) : 1);
  // 2.15: the spinning strike; 3.15 white.
  if (on(W2)) {
    act('2H_Melee_Attack_Spin', 0.9, true);
    sound('swing_heavy', px, pz, 90, 1);
  }
  if (t > W2 && t < W3 + 0.2) ribbon(13, px, up(0.5), pz, px + qx * 1.6, up(0.4), pz + qz * 1.6, -5.5 * easeOut(seg(W2, W2 + 0.4)), 0.6, 1 - seg(W3, W3 + 0.2), SKY_CORE);
  if (on(W2 + 0.3)) {
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 1.6, SKY);
    if (f0) chip(f0, 0.08);
    sound('hit', fx0, fz0, 90, 1);
  }
  if (on(W3)) {
    flash(0.7);
    if (f0) chip(f0, 0.06);
    sound('hit_heavy', fx0, fz0, 90, 1);
  }
  // 3.5: the drill; it goes through them and carries them off in a white wake.
  if (on(W4)) {
    act('Jump_Idle', 3, true);
    lines(0.8);
    sound('dive', px, pz, 100, 1);
  }
  if (t > W4 && t < W8) {
    drill(px + sx * 0.6, up(0.4), pz + cz * 0.6, sx, cz, 1 + 0.3 * Math.sin(t * 9), 0.9);
    if (t > W5) {
      streak(lerp(fx0, fx, 0.2), ground(fx, fz) + 1, lerp(fz0, fz, 0.2), fx, fy, fz, 0.35, 0.3, SKY_CORE);
      if (Math.floor(t * 20) % 2 === 0) sparks(fx, ground(fx, fz) + 0.2, fz, 4, 5, { life: 0.6, size: 0.4, color: '#c8c0b0', fadeTo: '#7a7060', gravity: 4, drag: 2 });
    }
  }
  if (on(W5)) {
    wham(1, SKY);
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 2.2, CLOAK);
    if (f0) chip(f0, 0.1);
    sound('slam', fx0, fz0, 100, 1);
  }
  // The crag they're driven into.
  const crX = fx1 + sx * 3;
  const crZ = fz1 + cz * 3;
  if (t > W4 && t < W8) propTo(6, 'crag', crX, ground(crX, crZ), crZ, fx1, g1, fz1, 3.5, 1, '#5a5460').h = t < W6 ? 7 : 7 * (1 - 0.6 * seg(W6, W6 + 0.3));
  if (on(W6)) {
    shake(0.9);
    card({ tile: 'puff', x: crX, y: g1 + 2, z: crZ, size: 7, grow: 1.5, life: 1.2, face: 'camera', color: '#a09890', smoke: true });
    sparks(crX, g1 + 2, crZ, 24, 8, { life: 1, size: 0.6, color: '#8a8070', fadeTo: '#4a4440', gravity: 8, drag: 1 });
    if (f0) chip(f0, 0.1);
    sound('explosion', crX, crZ, 110, 1);
  }
  // 7.5: hit lines; 7.8: the sphere forms; 8.15 flash; it stays in the hand until it goes in.
  if (on(W7 + 1)) {
    hitFx(fx, fy + 0.4, fz, 1.6, SKY_CORE);
    if (f0) chip(f0, 0.06);
  }
  const hand = { x: px + sx * 0.55 + qx * 0.3, y: up(0.72), z: pz + cz * 0.55 + qz * 0.3 };
  if (on(W8)) {
    act('Spellcast_Raise', 2, true);
    sound('cast_wind', px, pz, 100, 1);
  }
  if (t > W8 && t < W15 + 0.2) {
    const k = easeOut(seg(W8, W9 + 0.5));
    let ox = hand.x;
    let oy = hand.y + 0.2;
    let oz = hand.z;
    if (t > W11 && t < W15) {
      const s = easeOut(seg(W11, W11 + 0.4));
      ox = lerp(px - qx * 1, hand.x, s);
      oy = lerp(up(0.9), hand.y + 0.2, s);
      oz = lerp(pz - qz * 1, hand.z, s);
    }
    if (t >= W15) {
      const s = easeIn(seg(W15, W15 + 0.2));
      ox = lerp(hand.x, fx, s);
      oy = lerp(hand.y, fy, s);
      oz = lerp(hand.z, fz, s);
    }
    prop(0, 'orb', ox, oy, oz, 0.55 * k, 0.95, SKY);
    prop(1, 'circle', ox, oy, oz, 1.1 * k, 0.8, SKY_CORE).h = t * 14;
    if (Math.floor(t * 30) % 3 === 0) card({ tile: 'swirl', x: ox, y: oy, z: oz, size: 1.8 * k, life: 0.2, spin: 9, face: 'camera', color: SKY, hot: 0.5 });
    if (Math.floor(t * 30) % 4 === 0) gust(ox, oy, oz, 3, 4);
    light(ox, oy, oz, 1.5, 4, 0.08, SKY);
  }
  if (on(W9)) {
    flash(0.6);
    sound('shimmer', px, pz, 90, 1);
  }
  if (on(W11)) {
    act('2H_Melee_Attack_Slice', 0.7, true);
    sound('swing_heavy', px, pz, 90, 1);
  }
  if (t > W11 && t < W12) ribbon(13, px, up(0.7), pz, px - qx * 1.4, up(0.9), pz - qz * 1.4, 3.4 * easeOut(seg(W11, W11 + 0.4)), 0.7, 1 - seg(W11 + 0.4, W12), SKY);
  if (on(W15)) {
    act('Unarmed_Melee_Attack_Punch_A', 0.6, true);
    flash(0.8);
    wham(1.3, SKY);
    if (f0) chip(f0, 0.12);
    sound('hit_spell', fx, fz, 120, 1);
    sound('cast_wind', fx, fz, 120, 1);
  }
  // 12.15: up past the clouds, a point of blue light; 12.8: falling through cloud.
  if (t > W15 && t < W18) {
    prop(0, 'orb', fx, fy, fz, 1.6, 0.9, SKY);
    if (Math.floor(t * 20) % 2 === 0) card({ tile: 'puff', x: fx + (rnd(Math.floor(t * 20), 1) - 0.5) * 8, y: fy - 3, z: fz + (rnd(Math.floor(t * 20), 2) - 0.5) * 8, size: 6, vy: t > W17 ? 18 : -18, life: 0.5, face: 'camera', color: '#f0f4f8', smoke: true, alpha: 0.8 });
  }
  if (on(W16)) sound('cast_wind', fx, fz, 140, 1);
  // 13.5: the crater, rings in the ground; 14.15: the dome of fire.
  if (on(W18)) {
    crater(fx, fz, 4);
    floor('ripples', fx, fz, 6, 1.2, { grow: 2.5, color: '#b0a898', hot: 0.2 });
    floor('ring', fx, fz, 4, 0.9, { grow: 3, color: SKY_CORE, hot: 0.6 });
    shake(1.2);
    if (f0) chip(f0, 0.1);
    sound('slam', fx, fz, 140, 1);
  }
  if (t > W19 && t < W20 + 0.5) {
    const k = easeOut(seg(W19, W19 + 0.8));
    const a = 1 - seg(W20, W20 + 0.5);
    prop(2, 'dome', fx, g1, fz, 14 * k, 0.9 * a, CLOAK);
    prop(3, 'dome', fx, g1, fz, 9 * k, 0.8 * a, CLOAK_CORE);
    light(fx, g1 + 4, fz, 9, 30, 0.08, CLOAK);
  }
  if (on(W19)) {
    flash(0.6);
    shake(1.5);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx, fz, 2, 14, 0.4);
    });
    sound('explosion', fx, fz, 150, 1);
    sound('finisher', fx, fz, 150, 1);
  }
  // The smoke round the caster after, black specks in it.
  if (t > W20 && t < W21 + 0.5) {
    if (Math.floor(t * 12) % 2 === 0) card({ tile: 'puff', x: px + (rnd(Math.floor(t * 12), 3) - 0.5) * 6, y: g1 + 1, z: pz + (rnd(Math.floor(t * 12), 4) - 0.5) * 6, size: 4, life: 1, face: 'camera', color: '#3a3038', smoke: true });
    sparks(px, up(0.8), pz, 1, 2, { life: 1.5, size: 0.25, color: '#120a10', gravity: -1, drag: 1, spread: 3 });
  }
  if (on(W21)) act('Idle', 1, true);
  // The shots.
  if (t < W2) {
    camAt(X(-3, 3), g + 1.6, Z(-3, 3), X(D_(c) * 0.45), g + 1.2, Z(D_(c) * 0.45), -8);
  } else if (t < W3) {
    camAt(px + qx * 2.6 + sx * 1.2, up(0.6), pz + qz * 2.6 + cz * 1.2, lerp(px, fx0, 0.5), up(0.6), lerp(pz, fz0, 0.5), -10, 0.15);
  } else if (t < W4) {
    camAt(px - qx * 2.4 - sx * 0.5, up(0.5), pz - qz * 2.4 - cz * 0.5, fx0, ground(fx0, fz0) + 1, fz0, -12);
  } else if (t < W5) {
    // From behind the drill, down the line it flies.
    camAt(px - sx * 3.2, up(0.7), pz - cz * 3.2, fx0, ground(fx0, fz0) + 1, fz0, 4);
  } else if (t < W6 - 0.4) {
    camAt(fx0 - sx * 3 + qx * 18, g + 7, fz0 - cz * 3 + qz * 18, lerp(fx0, fx1, 0.5), g1 + 1, lerp(fz0, fz1, 0.5), -10);
  } else if (t < W7) {
    camAt(fx1 + sx * 10 - qx * 12, g1 + 4, fz1 + cz * 10 - qz * 12, crX, g1 + 2, crZ, -12);
  } else if (t < W8) {
    camAt(fx + qx * 4.2 - sx * 1.5, fy + 1.2, fz + qz * 4.2 - cz * 1.5, lerp(px, fx, 0.6), fy + 0.4, lerp(pz, fz, 0.6), -14, 0.12);
  } else if (t < W10) {
    camAt(px + sx * 2.4 + qx * 1.4, up(0.8), pz + cz * 2.4 + qz * 1.4, hand.x, hand.y, hand.z, -12);
  } else if (t < W11) {
    camAt(hand.x + sx * 1.3 - qx * 0.6, hand.y + 0.4, hand.z + cz * 1.3 - qz * 0.6, hand.x, hand.y + 0.2, hand.z, -18);
  } else if (t < W12) {
    camAt(px - qx * 3.2 + sx * 0.4, up(0.7), pz - qz * 3.2 + cz * 0.4, px, up(0.7), pz, -10, -0.1);
  } else if (t < W13) {
    camAt(px + sx * 1.7, up(0.74), pz + cz * 1.7, px, up(0.73), pz, -20);
  } else if (t < W14) {
    camAt(hand.x + sx * 1.1, hand.y + 0.3, hand.z + cz * 1.1, hand.x, hand.y + 0.2, hand.z, -10);
  } else if (t < W15) {
    camAt(fx + sx * 2.2 + qx * 1.2, fy + 1.1, fz + cz * 2.2 + qz * 1.2, px, up(0.7), pz, -12);
  } else if (t < W16) {
    camAt(fx - qx * 3, fy + 0.6, fz - qz * 3, fx, fy + 0.6, fz, -8);
  } else if (t < W17) {
    // So high the land falls away below.
    camAt(fx - sx * 6, fy + 10, fz - cz * 6, fx, fy - 40, fz, 10);
  } else if (t < W18) {
    camAt(fx + qx * 5, fy + 2, fz + qz * 5, fx, fy, fz, -6, 0.3);
  } else if (t < W19) {
    camAt(fx - sx * 1, g1 + 22, fz - cz * 1, fx, g1, fz, -4);
  } else if (t < W20) {
    camAt(fx - sx * 26 + qx * 6, g1 + 3, fz - cz * 26 + qz * 6, fx, g1 + 6, fz, -6);
  } else if (t < W21) {
    camAt(px - sx * 4 + qx * 2, up(1), pz - cz * 4 + qz * 2, fx, g1 + 4, fz, -6);
  } else {
    camAt(px - qx * 7 - sx * 2, g1 + 1.6, pz - qz * 7 - cz * 2, lerp(px, fx, 0.5), g1 + 1, lerp(pz, fz, 0.5), -6);
  }
}
defineMove('skyspiral', 'Skyfall Spiral', skyspiral, 17.8, 20, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Twin Thunderfangs (storm).

const STORM_BLUE = '#5ab8ff';
const BOLT_BLUE = '#bfe6ff';
const MURK = '#06081a';

const zap = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: STORM_BLUE, drag: 4 });

/**
 * Twin Thunderfangs, cut to its reference beat for beat (7.9 s). Lightning in both hands, the caster dashes in; the
 * hit goes white. Dark, close at the foe's shoulder; then the foe caught in a storm of lightning, line on line of it
 * across the frame. Rain in the dark; a bolt goes up like something alive, and a diagonal strike crosses the sky. The
 * caster leaps with a blade of lightning in each hand, a zigzag web of it beside them, and dives. A great forked bolt
 * comes down; it stands while dust rolls out along the ground; the foe tumbles out of the smoke, and the caster lands
 * crouched as it clears.
 */
function thunderfang() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = STORM_BLUE;
  c.core = BOLT_BLUE;
  const T1 = 0.3; // the hit: white
  const T2 = 0.67; // dark, at the foe's shoulder
  const T3 = 1.0; // the storm of lines round the foe
  const T4 = 2.0; // rain; a bolt goes up
  const T5 = 2.3; // the diagonal strike
  const T6 = 3.0; // the leap, the web
  const T7 = 3.67; // the dive
  const T8 = 4.6; // the great bolt
  const T9 = 5.0; // it stands; the dust rolls out
  const T10 = 6.6; // the foe tumbles out
  const T11 = 7.0; // the caster lands
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  dark(t < T2 ? 0.3 : t < T10 ? 0.88 : 0.88 * (1 - seg(T10, c.dur)), MURK);
  if (t > 0.15 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < T10 ? 0.04 : 0.3);
  // The caster: the dash; at the foe; the leap and dive; lands beyond.
  const aX = fx - sx * 1.4;
  const aZ = fz - cz * 1.4;
  const lX = fx + sx * 3 - qx * 2; // where they land
  const lZ = fz + cz * 3 - qz * 2;
  if (t < T1) {
    const k = easeIn(seg(0, T1));
    stand(lerp(c.px + sx * Math.max(0, D - 6), aX, k), lerp(c.pz + cz * Math.max(0, D - 6), aZ, k), c.yaw);
  } else if (t < T6) stand(aX, aZ, c.yaw);
  else if (t < T11) {
    const k = seg(T6, T11);
    const lift = 7 * Math.sin(Math.min(1, k * 1.15) * Math.PI);
    stand(lerp(aX, lX, k), lerp(aZ, lZ, k), c.yaw, Math.max(0, lift));
  } else stand(lX, lZ, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // The foe: held in the storm, then out of the smoke at T10.
  each((v, i) => {
    if (t >= T10) return;
    hold(v, v.hx, v.hy + (i === 0 && t > T3 ? 0.4 + 0.15 * Math.sin(t * 40) : 0), v.hz, false, 0);
  });
  // The blades in both hands, all the way through.
  const hands = [-1, 1].map((s) => ({ x: px + sx * 0.35 + qx * 0.4 * s, y: up(0.55), z: pz + cz * 0.35 + qz * 0.4 * s }));
  if (t < T10) for (const h of hands) {
    if (Math.floor(t * 30) % 2 === 0) bolt(h.x, h.y, h.z, h.x + sx * 0.9, h.y + 0.3, h.z + cz * 0.9, 0.06, 0.06, '#ffffff');
    if (Math.floor(t * 30) % 3 === 0) zap(h.x, h.y, h.z, 2, 4);
  }
  if (on(0)) {
    act('Running_B', T1, true);
    sound('cast_lightning', px, pz, 100, 1);
    lines(0.6);
  }
  if (on(T1)) {
    act('Dualwield_Melee_Attack_Stab', 0.6, true);
    flash(0.9);
    jolt(fx, gF + 1.2, fz, 2, 1);
    if (f0) chip(f0, 0.12);
    sound('hit_spell', fx, fz, 100, 1);
  }
  // 1.0: the storm of lines round the foe.
  if (t > T3 && t < T4) beats(T3, T4, 40, (i) => {
    const a = rnd(i, 1) * TAU;
    const b = a + 2 + rnd(i, 2) * 2;
    const r = 2.5 + rnd(i, 3) * 2;
    bolt(fx + Math.cos(a) * r, gF + rnd(i, 4) * 4, fz + Math.sin(a) * r, fx + Math.cos(b) * r, gF + rnd(i, 5) * 4, fz + Math.sin(b) * r, 0.05, 0.25, i % 3 ? '#ffffff' : BOLT_BLUE);
  });
  if (t > T3 && t < T4 && Math.floor(t * 10) % 2 === 0) {
    if (f0) chip(f0, 0.03);
  }
  if (on(T3)) {
    act('Dualwield_Melee_Attack_Chop', 0.8, true);
    sound('thunder', fx, fz, 120, 1);
  }
  // Rain in the dark from here to the dust.
  if (t > T4 && t < T10) beats(T4, T10, 160, (i) => {
    const x = fx + (rnd(i, 6) - 0.5) * 24;
    const z = fz + (rnd(i, 7) - 0.5) * 24;
    streak(x, gF + 14, z, x + 0.3, gF + 10, z, 0.04, 0.2, '#8fa8c8');
  });
  // 2.0: a bolt goes up like something alive; 2.3: the diagonal strike.
  if (t > T4 && t < T5 + 0.2) {
    const k = easeOut(seg(T4, T5));
    const hy = gF + 2 + 14 * k;
    bolt(fx + qx * 2, gF + 1, fz + qz * 2, fx + qx * 2.5, hy, fz + qz * 2.5, 0.25, 0.08, '#ffffff');
    card({ tile: 'flare', x: fx + qx * 2.5, y: hy, z: fz + qz * 2.5, size: 2.2, life: 0.08, face: 'camera', color: '#ffffff', hot: 1 });
  }
  if (on(T4)) sound('cast_lightning', fx, fz, 120, 1);
  if (on(T5)) {
    bolt(fx - qx * 14, gF + 18, fz - qz * 14, fx + qx * 6, gF + 2, fz + qz * 6, 0.35, 0.4, '#ffffff');
    flash(0.3);
    sound('thunder', fx, fz, 140, 1);
  }
  // 3.0: the leap, a zigzag web of lightning beside them; 3.67 the dive.
  if (on(T6)) {
    act('Jump_Start', 0.3, true);
    sound('dive', px, pz, 100, 1);
  }
  if (on(T6 + 0.3)) act('Jump_Idle', 1.3, true);
  if (t > T6 && t < T8) {
    const cxw = fx + qx * 3;
    const czw = fz + qz * 3;
    for (let i = 0; i < 6; i++) {
      const k0 = i / 6;
      const k1 = (i + 1) / 6;
      const y0 = gF + 1 + (i % 2) * 7;
      const y1 = gF + 1 + ((i + 1) % 2) * 7;
      if (Math.floor(t * 20) % 2 === i % 2) bolt(cxw - sx * 6 + sx * 12 * k0, y0, czw - cz * 6 + cz * 12 * k0, cxw - sx * 6 + sx * 12 * k1, y1, czw - cz * 6 + cz * 12 * k1, 0.05, 0.1, '#ffffff');
    }
  }
  if (on(T7)) {
    act('Dualwield_Melee_Attack_Chop', 0.9, true);
    lines(0.6);
  }
  // 4.6: the great forked bolt; it stands while the dust rolls out.
  if (on(T8)) {
    flash(0.8);
    shake(1.4);
    each((v) => chip(v, 0.15));
    sound('thunder', fx, fz, 150, 1);
    sound('explosion', fx, fz, 150, 1);
  }
  if (t > T8 && t < T10) {
    const a = 1 - seg(T9 + 0.8, T10);
    if (Math.floor(t * 30) % 2 === 0) {
      const i = Math.floor(t * 30);
      bolt(fx + (rnd(i, 8) - 0.5), gF + 26, fz + (rnd(i, 9) - 0.5), fx, gF, fz, 0.4 * a + 0.05, 0.08, '#ffffff');
      const yb = gF + 8 + rnd(i, 10) * 10;
      bolt(fx, yb, fz, fx + qx * 4 * (rnd(i, 11) - 0.5) * 2, yb - 3, fz + qz * 4 * (rnd(i, 11) - 0.5) * 2, 0.15, 0.08, BOLT_BLUE);
    }
    prop(0, 'pillar', fx, gF, fz, 1.6, 0.6 * a, BOLT_BLUE).h = 26;
    light(fx, gF + 3, fz, 8 * a, 24, 0.08, STORM_BLUE);
  }
  if (t > T8 && t < T10 + 0.4) beats(T8, T10, 30, (i) => {
    const a = rnd(i, 12) * TAU;
    const r = 2 + (t - T8) * 3;
    card({ tile: 'puff', x: fx + Math.cos(a) * r, y: gF + 0.8, z: fz + Math.sin(a) * r, size: 5, grow: 1.6, vx: Math.cos(a) * 4, life: 1.6, face: 'camera', color: '#7a8090', smoke: true });
  });
  if (t > T9 && t < T10) beats(T9, T10, 20, (i) => zap(fx + (rnd(i, 13) - 0.5) * 6, gF + rnd(i, 14) * 3, fz + (rnd(i, 15) - 0.5) * 6, 4, 6));
  if (on(T10)) {
    each((v) => {
      finish(v, 0.5);
      fling(v, fx - sx * 2, fz - cz * 2, 6, 5, 0.1);
    });
    sparks(fx, gF + 0.6, fz, 20, 6, { life: 1, size: 0.4, color: '#ffb060', fadeTo: '#ff5020', gravity: 6, drag: 1 });
    sound('hit_heavy', fx, fz, 100, 1);
  }
  if (on(T11)) {
    act('Jump_Land', 0.5, true);
    sound('slam', px, pz, 80, 0.7);
  }
  // The shots.
  if (t < T1) {
    camAt(X(-2, 4), g + 2.2, Z(-2, 4), X(D * 0.6), g + 1.2, Z(D * 0.6), -6);
  } else if (t < T2) {
    camAt(aX - sx * 3 + qx * 3, up(0.6), aZ - cz * 3 + qz * 3, fx, gF + 1, fz, -8);
  } else if (t < T3) {
    camAt(px - sx * 2.6 - qx * 1.8, up(1.1), pz - cz * 2.6 - qz * 1.8, fx, gF + 1.3, fz, -12);
  } else if (t < T4) {
    camAt(fx - sx * 3 + qx * 1.5, gF + 1.6, fz - cz * 3 + qz * 1.5, fx, gF + 1.4, fz, -12, 0.08);
  } else if (t < T6) {
    camAt(fx - sx * 10 - qx * 4, gF + 2, fz - cz * 10 - qz * 4, fx + qx * 2, gF + 8, fz + qz * 2, 0);
  } else if (t < T8) {
    // Beside the caster in the air, the web behind them.
    camAt(px - qx * 4.5 - sx * 1.5, up(0.6), pz - qz * 4.5 - cz * 1.5, px + qx * 2, up(0.4), pz + qz * 2, -6, t > T7 ? 0.2 : 0);
  } else if (t < T10) {
    camAt(fx - sx * 16 + qx * 4, gF + 3, fz - cz * 16 + qz * 4, fx, gF + 6, fz, -4);
  } else {
    camAt(lX - sx * 4 - qx * 3, gF + 1.6, lZ - cz * 4 - qz * 3, lerp(lX, fx, 0.5), gF + 0.8, lerp(lZ, fz, 0.5), -6);
  }
}
defineMove('thunderfang', 'Twin Thunderfangs', thunderfang, 7.9, 20, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light).

const VIOLET = '#a06aff';
const VIOLET_CORE = '#efe2ff';
const GOLD = '#ffc24a';
const GOLD_CORE = '#fff4c8';
const BEFORE = '#04030c';

/**
 * Genesis. In one open hand, a mote of night; in the other, a mote of day. The caster lets them go. They rise turning
 * about each other, faster and closer, over the foe's heads, and the sky goes out round them until there is nothing
 * lit but the two of them and the caster watching. They touch. A held breath of nothing; a seed of white. Then the
 * first morning: a line of light opens at the edge of the field and crosses it like a tide, and where it has passed
 * the ground is green and gold and those it caught are carried up in it. The caster stands in it with a hand out.
 */
function genesis() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = GOLD;
  c.core = GOLD_CORE;
  const E1 = 1.1; // let go
  const E2 = 3.6; // they touch
  const E3 = 4.3; // the seed
  const E4 = 4.7; // the first morning: the line opens
  const E5 = 6.1; // it has crossed
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const HI = g + 11;
  dark(t < E4 ? lerp(0.5, 0.96, sm(seg(E1, E2))) * sm(seg(0, 0.5)) : 0.96 * (1 - seg(E4, E5 + 0.4)), BEFORE);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  stand(c.px, c.pz, c.yaw);
  const hand = (s: number) => ({ x: c.px + cz * s * 0.55 + sx * 0.4, y: up(0.66), z: c.pz - sx * s * 0.55 + cz * 0.4 });
  // The two motes: in the hands; then up and over, turning about each other, closer and faster.
  const k = sm(seg(E1, E2 - 0.5));
  const spin = seg(E1, E2);
  const ang = spin * spin * 26;
  const gap = lerp(1.1, 3.6, Math.sin(clamp01(k * 1.4) * Math.PI)) * (1 - easeIn(seg(E2 - 1, E2)));
  const mx = lerp(c.px + sx * 0.4, c.ax, k);
  const mz = lerp(c.pz + cz * 0.4, c.az, k);
  const my = lerp(up(0.66), HI, k);
  const mote = (s: number) => (t < E1 ? hand(s) : { x: mx + Math.sin(ang) * gap * s * 0.5 * cz + Math.cos(ang) * 0, y: my + Math.cos(ang) * gap * s * 0.35, z: mz - Math.sin(ang) * gap * s * 0.5 * sx });
  if (t < E2) {
    const a = mote(1);
    const b = mote(-1);
    prop(0, 'void', a.x, a.y, a.z, t < E1 ? 0.2 : 0.2 + 0.5 * k, clamp01(seg(0.15, 0.45)), VIOLET);
    prop(1, 'orb', b.x, b.y, b.z, t < E1 ? 0.22 : 0.22 + 0.55 * k, clamp01(seg(0.3, 0.6)), GOLD);
    light(b.x, b.y, b.z, 3, 8, 0.08, GOLD);
    if (t > E1 && Math.floor(t * 30) % 2 === 0) {
      sparks(a.x, a.y, a.z, 1, 0.5, { life: 0.7, size: 0.2, color: VIOLET_CORE, fadeTo: VIOLET, drag: 2 });
      sparks(b.x, b.y, b.z, 1, 0.5, { life: 0.7, size: 0.2, color: GOLD_CORE, fadeTo: GOLD, drag: 2 });
    }
  }
  if (on(0)) {
    act('Spellcasting', E1, true);
    sound('gather', c.px, c.pz, 70, 1);
  }
  if (on(E1)) {
    act('Spellcast_Raise', E2 - E1, true);
    sound('shimmer', c.px, c.pz, 80, 1);
  }
  // Stars come out as the sky goes.
  if (t > E1 + 0.6 && t < E2) beats(E1 + 0.6, E2, 40, (i) => {
    const a = rnd(i, 1) * TAU;
    const d = 8 + rnd(i, 2) * 26;
    card({ tile: 'star', x: c.ax + Math.sin(a) * d, y: g + 10 + rnd(i, 3) * 20, z: c.az + Math.cos(a) * d, size: 0.5 + rnd(i, 4) * 0.7, life: E3 - st.t, hot: 1, color: i % 3 ? VIOLET_CORE : GOLD_CORE, alpha: 0.9 });
  });
  if (t > E2 - 1 && t < E2) {
    gather(c.ax, HI, c.az, 10, 2, 0.25, Math.floor(t * 30), VIOLET);
    shake(0.2 * seg(E2 - 1, E2));
  }
  if (on(E2)) {
    flash(0.25);
    sound('blink', c.ax, c.az, 120, 1);
    act('Idle', 1, true);
  }
  // The seed.
  if (t >= E3 && t < E4 + 0.3) prop(2, 'orb', c.ax, HI, c.az, 0.3 + 1.4 * easeOut(seg(E3, E4)) + 20 * easeIn(seg(E4, E4 + 0.3)), 1 - seg(E4 + 0.1, E4 + 0.3), '#ffffff');
  if (on(E3)) {
    card({ tile: 'flare', x: c.ax, y: HI, z: c.az, size: 6, life: 0.5, hot: 1, color: '#ffffff' });
    each((v) => chip(v, 0.1));
    sound('charge', c.ax, c.az, 120, 1);
  }
  // The first morning: a line of light across the field, from beyond the foe to past the caster.
  const FAR = 16;
  const tide = lerp(FAR, -Math.max(8, Math.hypot(c.ax - c.px, c.az - c.pz) + 5), sm(seg(E4, E5)));
  if (on(E4)) {
    wham(1.2, GOLD_CORE);
    act('Spellcast_Shoot', 1.2, true);
    sound('cast_light', c.ax, c.az, 130, 1);
    sound('rumble', c.ax, c.az, 130, 0.8);
  }
  if (t > E4 && t < E5) {
    const lx = AX(tide);
    const lz = AZ(tide);
    prop(3, 'beam', lx + cz * 30, ground(lx, lz) + 0.6, lz - sx * 30, 1.4, 1, GOLD_CORE).tx = lx - cz * 30;
    const b = st.c.props[3];
    b.ty = ground(lx, lz) + 0.6;
    b.tz = lz + sx * 30;
    beats(E4, E5, 44, (i) => {
      const o = (rnd(i, 5) - 0.5) * 34;
      const x = lx + cz * o;
      const z = lz - sx * o;
      card({ tile: 'column', x, y: ground(x, z), z, size: 2.6, tall: 3.5 + rnd(i, 6) * 3, grow: 1.2, life: 0.6, face: 'stand', hot: 1, color: i % 2 ? GOLD : GOLD_CORE });
      floor('flare', x, z, 7, 1.4, { color: i % 3 ? '#b8ff8a' : GOLD, hot: 0.6, alpha: 0.6 });
      sparks(x, ground(x, z) + 0.3, z, 6, 3, { life: 1.4, size: 0.24, color: i % 2 ? '#c8ff9a' : GOLD_CORE, fadeTo: GOLD, gravity: -3, drag: 1 });
    });
    light(lx, ground(lx, lz) + 3, lz, 14, 40, 0.08, GOLD);
    shake(0.35);
  }
  // Those caught: held; taken up as it reaches them; set down hard when it's gone by.
  each((v, i) => {
    const d = (v.hx - c.ax) * sx + (v.hz - c.az) * cz;
    const reach = E4 + (E5 - E4) * clamp01((FAR - d) / (FAR + 13));
    if (t < reach) hold(v, v.hx, v.hy, v.hz);
    else if (t < E5 + 0.25) {
      const k2 = easeOut(seg(reach, reach + 0.5));
      hold(v, v.hx - sx * 2 * k2, v.hy + 4.5 * k2 + 0.4 * Math.sin(t * 5 + i), v.hz - cz * 2 * k2, false, (t - reach) * 4);
    }
    if (on(reach)) {
      chip(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2.2, GOLD_CORE);
      sound('hit_spell', vx(v), vz(v), 110, 0.9);
    }
  });
  if (on(E5 + 0.25)) {
    wham(1.5, GOLD_CORE);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD_CORE);
      fling(v, vx(v) + sx * 3, vz(v) + cz * 3, 5 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.1);
    });
    shock(c.ax, c.az, 44, 0.8, 0, GOLD_CORE);
    shock(c.ax, c.az, 58, 1.1, 0.08, GOLD, 'puffRing');
    crater(c.ax, c.az, 6);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  // After: motes of gold rising off the whole field.
  if (t > E5) beats(E5, c.dur, 18, (i) => {
    const a = rnd(i, 21) * TAU;
    const d = rnd(i, 22) * 16;
    sparks(c.ax + Math.sin(a) * d, g + 0.3, c.az + Math.cos(a) * d, 8, 2, { life: 1.6, size: 0.24, color: GOLD_CORE, fadeTo: '#b8ff8a', gravity: -3, drag: 1 });
  });
  slow(t < E5 + 0.25 ? 0.03 : lerp(0.12, 0.6, seg(E5 + 0.5, c.dur)));

  // Close on the two hands; following the motes up, the caster below; under them, the stars coming out; the caster's
  // face, lit by them, watching; the two of them alone as they touch; then low behind the foe as the line comes; and
  // beside the caster, standing in the morning.
  if (t < E1) {
    camAt(X(2.4, 0.5), up(0.72), Z(2.4, 0.5), c.px + sx * 0.4, up(0.68), c.pz + cz * 0.4, 2, 0.03);
    key(3.5, '#f4ecff');
  } else if (t < E1 + 1) camAt(X(-3.2, 2), g0 + 0.9, Z(-3.2, 2), mx, my, mz, 12, -0.04);
  else if (t < E2 - 0.9) camAt(AX(-5, 3), g + 0.7, AZ(-5, 3), mx, my, mz, 18, 0.06 + (t - E1) * 0.04);
  else if (t < E2 - 0.35) {
    camAt(X(2.3, -0.9), up(0.74), Z(2.3, -0.9), c.px, up(0.74), c.pz, 2, -0.04);
    key(6.5, '#ffe8b0');
  } else if (t < E4) camAt(c.ax - sx * 7 + cz * 2, HI - 1, c.az - cz * 7 - sx * 2, c.ax, HI, c.az, 6, (t - E2) * 0.1);
  else if (t < E4 + 0.8) camAt(AX(-9, 4), g + 0.8, AZ(-9, 4), AX(8), g + 2.5, AZ(8), 18, 0.05);
  else if (t < E5 + 0.25) camAt(AX(3, -14), g + 9, AZ(3, -14), AX(tide * 0.5), g + 1, AZ(tide * 0.5), 14, -0.04);
  else {
    camAt(X(-3.6, 2.2), g0 + 0.8, Z(-3.6, 2.2), lerp(c.px, c.ax, 0.4), g + 2.5, lerp(c.pz, c.az, 0.4), 14, 0.03);
    key(3.5, '#fff0c0', 14);
  }
}
defineMove('genesis', 'Genesis', genesis, 8.0, 22, 9);
