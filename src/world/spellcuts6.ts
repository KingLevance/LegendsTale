/* The great spells, second telling (see spellcuts3.ts): Skyfall Spiral, Twin Thunderfangs and Genesis, each a scene
   of this game's own making with the caster in it throughout. */
import { act, apart, tumble,
  beside, beats, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gy, hitFx, shock, wham } from './moves';
import { floor, jolt } from './spells';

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
  slow(t < W20 ? 0.04 : 0.3);
  // The caster: stand; the strike; the drill flies; stands for the sphere; and after.
  const carry = easeIn(seg(W5, W6));
  // Dash in, strike, punch the drill into them, then sprint after them across the field.
  const sX = fx0 - sx * 1.4;
  const sZ = fz0 - cz * 1.4;
  if (t < W5 + 0.15) {
    const k = sm(seg(W1 + 0.25, W2));
    stand(lerp(c.px, sX, k), lerp(c.pz, sZ, k), c.yaw);
  } else if (t < W8) {
    const k = sm(seg(W5 + 0.15, W7));
    stand(lerp(sX, cX, k), lerp(sZ, cZ, k), c.yaw);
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
    // The rest go with them, packed tight on the far side of the mark from the caster (out of the close shots).
    else if (t > W4 && t < W15) {
      const j = st.c.victims.indexOf(v) - 1;
      const row = 1.3 + 0.55 * Math.floor(j / 2);
      const side = (j % 2 ? 0.35 : -0.35) * Math.min(1, row / 2);
      hold(v, fx + sx * row + qx * side, fy + 0.2 * (j % 3), fz + cz * row + qz * side, true, 1);
    } else if (t > W15) beside(v, fx, fy, fz, 1.2, true, 4);
    else beside(v, fx, fy, fz, 2.2, t > W4, t > W15 ? 4 : t > W4 ? 1 : 0);
  });
  // 0–0.85: the aura; 0.85: the cloak bursts out round them, and stays.
  if (on(0)) {
    act('Spellcast_Raise', W1, true);
    sound('charge', px, pz, 90, 1);
  }
  if (t < W1) {
    prop(4, 'twister', px, ground(px, pz), pz, 0.9 + 0.4 * seg(0, W1), 0.7 * sm(seg(0, 0.4)), SKY).h = 2.6;
    gust(px, up(0.4), pz, 1, 3);
  }
  if (on(W1)) {
    flash(0.3);
    card({ tile: 'ring', x: px, y: up(0.5), z: pz, size: 3, grow: 3, life: 0.4, face: 'camera', color: CLOAK_CORE, hot: 0.9 });
    sparks(px, up(0.6), pz, 30, 9, { life: 0.7, size: 0.3, color: CLOAK_CORE, fadeTo: CLOAK, drag: 2 });
    shake(0.5);
    sound('cast_fire', px, pz, 100, 1);
  }
  if (t > W1 && t < W21) {
    const burst = t < W1 + 0.4 ? 1 + 0.8 * (1 - seg(W1, W1 + 0.4)) : 1;
    prop(4, 'twister', px, st.p.y, pz, 1.3 * burst, 0.6 * (1 - seg(W21 - 0.4, W21)), CLOAK).h = 2.8;
  }
  if (on(W1 + 0.25)) act('Running_B', W2 - W1 - 0.25);
  // 2.15: the spinning strike; 3.15 white.
  if (on(W2)) {
    act('2H_Melee_Attack_Spin', 0.9, true);
    sound('swing_heavy', px, pz, 90, 1);
  }
  if (t > W2 && t < W3 + 0.2) ribbon(13, px, up(0.5), pz, px + qx * 1.6, up(0.4), pz + qz * 1.6, -5.5 * easeOut(seg(W2, W2 + 0.4)), 0.6, 1 - seg(W3, W3 + 0.2), SKY_CORE);
  if (on(W2 + 0.3)) {
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 1.6, SKY);
    each((v) => chip(v, 0.08));
    sound('hit', fx0, fz0, 90, 1);
  }
  if (on(W3)) {
    flash(0.3);
    each((v) => chip(v, 0.06));
    sound('hit_heavy', fx0, fz0, 90, 1);
  }
  // 3.5: a punch drives a drill of wind into them; it carries them off in a white wake, the caster sprinting after.
  if (on(W4)) {
    act('Unarmed_Melee_Attack_Punch_B', 0.8, true);
    lines(0.8);
    sound('dive', px, pz, 100, 1);
  }
  if (on(W5 + 0.15)) act('Running_B', W7 - W5 - 0.15);
  if (t > W4 && t < W7) {
    const grow = easeOut(seg(W4, W4 + 0.3)) * (1 - seg(W7 - 0.3, W7));
    drill(fx - sx * 0.5, fy, fz - cz * 0.5, sx, cz, (0.8 + 0.2 * Math.sin(t * 9)) * grow, 0.9 * grow);
    if (t > W5 && t < W6) {
      if (Math.floor(t * 30) % 2 === 0) {
        const j = Math.floor(t * 30);
        card({ tile: 'puff', x: fx + qx * (rnd(j, 31) - 0.5) * 2, y: ground(fx, fz) + 0.5, z: fz + qz * (rnd(j, 31) - 0.5) * 2, size: 2.2, grow: 2.2, life: 1.1, vy: 1.5, face: 'camera', color: '#b8ae9c', smoke: true, alpha: 0.7 });
      }
      if (Math.floor(t * 20) % 2 === 0) sparks(fx, ground(fx, fz) + 0.2, fz, 4, 5, { life: 0.6, size: 0.4, color: '#c8c0b0', fadeTo: '#7a7060', gravity: 4, drag: 2 });
    }
  }
  if (on(W5)) {
    wham(1, SKY);
    hitFx(fx0, ground(fx0, fz0) + 1.2, fz0, 2.2, CLOAK);
    each((v) => chip(v, 0.1));
    sound('slam', fx0, fz0, 100, 1);
  }
  // Driven into the ground itself, which breaks open under them.
  if (on(W6)) {
    shake(0.9);
    crater(fx1, fz1, 3);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      card({ tile: 'puff', x: fx1 + Math.cos(a) * 1.5, y: g1 + 1, z: fz1 + Math.sin(a) * 1.5, size: 4, grow: 2, life: 1.4, vx: Math.cos(a) * 4, vy: 2, vz: Math.sin(a) * 4, face: 'camera', color: '#a09890', smoke: true, alpha: 0.8 });
    }
    sparks(fx1, g1 + 0.5, fz1, 24, 8, { life: 1, size: 0.6, color: '#8a8070', fadeTo: '#4a4440', gravity: 8, drag: 1 });
    each((v) => chip(v, 0.1));
    sound('explosion', fx1, fz1, 110, 1);
  }
  // 7.5: hit lines; 7.8: the sphere forms; 8.15 flash; it stays in the hand until it goes in.
  if (on(W7 + 0.1)) act('Unarmed_Melee_Attack_Punch_A', 0.7, true);
  if (on(W7 + 0.35)) {
    shake(0.5);
    hitFx(fx, fy + 0.4, fz, 1.6, SKY_CORE);
    each((v) => chip(v, 0.06));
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
    prop(0, 'orb', ox, oy, oz, 0.55 * k, 0.8, SKY);
    prop(1, 'circle', ox, oy, oz, 1.1 * k, 0.55, SKY_CORE).h = t * 14;
    if (Math.floor(t * 30) % 3 === 0) card({ tile: 'swirl', x: ox, y: oy, z: oz, size: 1.8 * k, life: 0.2, spin: 9, face: 'camera', color: SKY, hot: 0.5 });
    if (Math.floor(t * 30) % 4 === 0) gust(ox, oy, oz, 3, 4);
    light(ox, oy, oz, 1.5, 4, 0.08, SKY);
  }
  if (on(W9)) {
    flash(0.3);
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
    each((v) => chip(v, 0.12));
    sound('hit_spell', fx, fz, 120, 1);
    sound('cast_wind', fx, fz, 120, 1);
  }
  // 12.15: up past the clouds, a point of blue light; 12.8: falling through cloud.
  if (t > W15 && t < W18) {
    prop(0, 'orb', fx, fy, fz, 0.8, 0.6, SKY);
  }
  // Up a spiral of wind into the sky, through a bank of cloud, and back down it.
  if (t > W15 && t < W18) {
    const a = sm(seg(W15, W15 + 0.2)) * (1 - seg(W17, W17 + 0.4));
    prop(3, 'twister', fx, g1, fz, 2.6, 0.8 * a, SKY).h = Math.max(1, fy - g1);
    prop(6, 'cloud', fx, g1 + 30, fz, 26, 0.8 * sm(seg(W15, W16)) * (1 - seg(W18 - 0.2, W18)), '#e8eef4').h = 0.2;
  }
  if (on(W16)) sound('cast_wind', fx, fz, 140, 1);
  // 13.5: the crater, rings in the ground; 14.15: the dome of fire.
  if (on(W18)) {
    crater(fx, fz, 4);
    floor('ripples', fx, fz, 6, 1.2, { grow: 2.5, color: '#b0a898', hot: 0.2 });
    floor('ring', fx, fz, 4, 0.9, { grow: 3, color: SKY_CORE, hot: 0.6 });
    shake(1.2);
    each((v) => chip(v, 0.1));
    sound('slam', fx, fz, 140, 1);
  }
  if (t > W19 && t < W20 + 0.5) {
    const k = easeOut(seg(W19, W19 + 0.8));
    const a = 1 - seg(W20, W20 + 0.5);
    prop(5, 'twister', fx, g1, fz, 3 + 6 * k, a, SKY).h = 6 + 34 * k;
    prop(2, 'twister', fx, g1, fz, 1.5 + 3 * k, 0.8 * a, CLOAK).h = 4 + 26 * k;
    if (Math.floor(t * 15) % 2 === 0) {
      const j = Math.floor(t * 15);
      const ang = rnd(j, 41) * TAU;
      card({ tile: 'puff', x: fx + Math.cos(ang) * 6 * k, y: g1 + 1, z: fz + Math.sin(ang) * 6 * k, size: 6, grow: 1.8, life: 1.2, vx: Math.cos(ang) * 8, vz: Math.sin(ang) * 8, face: 'camera', color: '#c8c0b0', smoke: true, alpha: 0.7 });
    }
    light(fx, g1 + 6, fz, 7, 30, 0.08, SKY);
  }
  if (on(W19)) {
    flash(0.6);
    shake(1.5);
    each((v) => {
      finish(v, 0.5);
      fling(v, fx, fz, 2, 14, 0.4);
    });
    floor('ring', fx, fz, 6, 0.8, { grow: 4, color: SKY_CORE, hot: 0.6 });
    sound('cast_wind', fx, fz, 150, 1);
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
    camAt(px - qx * 4.2 - sx * 1.2, up(1), pz - qz * 4.2 - cz * 1.2, lerp(px, fx0, 0.5), up(0.5), lerp(pz, fz0, 0.5), -6, 0.1);
  } else if (t < W4) {
    camAt(px - qx * 4.5 - sx * 1.5, up(0.9), pz - qz * 4.5 - cz * 1.5, lerp(px, fx0, 0.5), up(0.5), lerp(pz, fz0, 0.5), -8);
  } else if (t < W5) {
    // Over the caster's shoulder: the punch, the drill boring into them.
    camAt(px - sx * 3.2 + qx * 1.4, up(1), pz - cz * 3.2 + qz * 1.4, fx0, ground(fx0, fz0) + 1, fz0, 0);
  } else if (t < W6 - 0.4) {
    // Running alongside: the drill driving them across the field, the dust boiling up behind.
    camAt(fx - sx * 3 + qx * 4.5, fy + 1.2, fz - cz * 3 + qz * 4.5, fx - sx * 1.5, fy, fz - cz * 1.5, -4);
  } else if (t < W7) {
    camAt(fx1 + sx * 6 - qx * 7, g1 + 2.5, fz1 + cz * 6 - qz * 7, fx1, g1 + 1, fz1, -6);
  } else if (t < W8) {
    // The caster arrives and puts them into the ground.
    camAt(lerp(px, fx, 0.5) + qx * 5, fy + 1.4, lerp(pz, fz, 0.5) + qz * 5, lerp(px, fx, 0.5), fy + 0.3, lerp(pz, fz, 0.5), -6);
  } else if (t < W10) {
    // The sphere forming, over the caster's shoulder (the foe beyond, not in the lens).
    camAt(px - sx * 2.5 - qx * 2.2, up(0.9), pz - cz * 2.5 - qz * 2.2, hand.x, hand.y, hand.z, -8);
  } else if (t < W11) {
    camAt(hand.x + qx * 1.9 + sx * 0.5, hand.y + 0.4, hand.z + qz * 1.9 + cz * 0.5, hand.x, hand.y + 0.2, hand.z, -10);
  } else if (t < W14) {
    // The swing, wide enough to read: the caster, the sphere, the foe ahead.
    camAt(px - qx * 4.5 - sx * 1.2, up(0.9), pz - qz * 4.5 - cz * 1.2, lerp(px, fx, 0.4), up(0.6), lerp(pz, fz, 0.4), -6, -0.05);
  } else if (t < W15) {
    camAt(lerp(px, fx, 0.5) + qx * 5.5 + sx * 0.5, fy + 1.6, lerp(pz, fz, 0.5) + qz * 5.5 + cz * 0.5, lerp(px, fx, 0.5), up(0.6), lerp(pz, fz, 0.5), -6);
  } else if (t < W16) {
    camAt(fx - qx * 3, fy + 0.6, fz - qz * 3, fx, fy + 0.6, fz, -8);
  } else if (t < W18) {
    // From the ground: up the spiral, into the cloud, and back down it.
    camAt(fx - sx * 12 + qx * 7, g1 + 1.2, fz - cz * 12 + qz * 7, fx, lerp(g1 + 4, fy, 0.8), fz, 8);
  } else if (t < W19) {
    camAt(fx - sx * 1, g1 + 22, fz - cz * 1, fx, g1, fz, -4);
  } else if (t < W20) {
    camAt(fx - sx * 22 + qx * 6, g1 + 2.5, fz - cz * 22 + qz * 6, fx, g1 + 13, fz, 8);
  } else if (t < W21) {
    camAt(px - qx * 6 - sx * 3, up(0.9), pz - qz * 6 - cz * 3, lerp(px, fx, 0.6), g1 + 4, lerp(pz, fz, 0.6), -4);
  } else {
    camAt(px - qx * 7 - sx * 2, g1 + 1.6, pz - qz * 7 - cz * 2, lerp(px, fx, 0.5), g1 + 1, lerp(pz, fz, 0.5), -6);
  }
}
defineMove('skyspiral', 'Skyfall Spiral', skyspiral, 17.8, 20, 12);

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
  slow(t < T10 ? 0.04 : 0.3);
  // The caster: the dash and the stab; arms up, calling the storm down; a leap straight up over the foe; and down out
  // of the sky with the great bolt, landing in it beside them.
  const aX = fx - sx * 1.4;
  const aZ = fz - cz * 1.4;
  const lX = fx - sx * 0.8; // where they come down
  const lZ = fz - cz * 0.8;
  const PEAK = 8;
  const TS = T7 + 0.22; // the slam
  if (t < T1) {
    const k = easeIn(seg(0, T1));
    stand(lerp(c.px + sx * Math.max(0, D - 6), aX, k), lerp(c.pz + cz * Math.max(0, D - 6), aZ, k), c.yaw);
  } else if (t < T6) stand(aX, aZ, c.yaw);
  else if (t < T7) {
    // Up fast, a flip at the top, hung there a moment while the storm charges the blades.
    const k = easeOut(seg(T6, T6 + 0.35));
    stand(lerp(aX, lX, k), lerp(aZ, lZ, k), c.yaw, PEAK * k + 0.5 * seg(T6 + 0.35, T7));
    tumble(-sm(seg(T6 + 0.08, T6 + 0.55)) * TAU);
  } else if (t < TS) {
    // Straight down like a dropped stone, pitched forward over the blades.
    stand(lX, lZ, c.yaw, (PEAK + 0.5) * (1 - easeIn(seg(T7, TS))));
    tumble(0.45);
  } else stand(lX, lZ, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // The foe: held in the storm, then out of the smoke at T10.
  each((v, i) => {
    if (t >= T10) return;
    const pop = t > T8 ? 1.4 * easeOut(seg(T8, T8 + 0.3)) * (1 - easeIn(seg(T9 + 0.6, T10))) : 0;
    hold(v, v.hx, v.hy + pop + (t > T3 ? 0.4 + 0.15 * Math.sin(t * 40 + i) : 0), v.hz, false, 0);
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
    each((v) => chip(v, 0.12));
    sound('hit_spell', fx, fz, 100, 1);
  }
  // 1.0: the storm of lines round the foe.
  // (Strikes from above onto them and the ground round them, on the far side from the lens: no lines across it.)
  if (t > T3 && t < T4) beats(T3, T4, 18, (i) => {
    const v = V(i % Math.max(1, st.c.victims.length));
    const a = Math.atan2(sx, cz) + (rnd(i, 1) - 0.5) * 2.4;
    const r = 1.2 + rnd(i, 3) * 2.5;
    const tx = (v ? v.x : fx) + Math.sin(a) * r * (i % 2);
    const tz = (v ? v.z : fz) + Math.cos(a) * r * (i % 2);
    bolt(tx + (rnd(i, 4) - 0.5) * 8, gF + 23, tz + (rnd(i, 2) - 0.5) * 8, tx, ground(tx, tz) + (i % 2 ? 0 : 1), tz, 0.12, 0.14, i % 3 ? '#ffffff' : BOLT_BLUE);
    if (i % 2 === 0) card({ tile: 'flare', x: tx, y: ground(tx, tz) + 1, z: tz, size: 1.6, life: 0.12, face: 'camera', color: '#cfe4ff', hot: 1 });
  });
  if (t > T3 && t < T4 && Math.floor(t * 10) % 2 === 0) {
    each((v) => chip(v, 0.03));
  }
  // Arms up: they call it down.
  if (on(T2)) act('Spellcast_Raise', T6 - T2, true);
  if (on(T3)) sound('thunder', fx, fz, 120, 1);
  // A storm cloud over the field from the rain on: every bolt comes out of it, and lights it from inside.
  if (t > T3 && t < T10 + 0.6) {
    const a = sm(seg(T3, T4)) * (1 - seg(T10, T10 + 0.6));
    const lit = (t > T8 && t < T10) || (t > T5 && t < T5 + 0.3) || (t > T3 && t < T4) ? (Math.floor(t * 20) % 3 ? 0.9 : 0.2) : 0.08;
    prop(2, 'cloud', fx, gF + 24, fz, 30, a, '#28303e').h = lit;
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
    const hy = gF + 2 + 21 * k; // (up into the cloud)
    // (Out of the caster's raised hands, up into the cloud.)
    if (Math.floor(t * 20) % 2 === 0) bolt(px, up(1.05), pz, px + qx * 0.5, Math.max(up(1.3), hy), pz + qz * 0.5, 0.12, 0.1, '#ffffff');
    card({ tile: 'flare', x: px + qx * 0.5, y: Math.max(up(1.3), hy), z: pz + qz * 0.5, size: 1.2, life: 0.06, face: 'camera', color: '#cfe4ff', hot: 1 });
    card({ tile: 'flare', x: px, y: up(1.05), z: pz, size: 1, life: 0.06, face: 'camera', color: '#ffffff', hot: 1 });
  }
  if (on(T4)) sound('cast_lightning', fx, fz, 120, 1);
  if (on(T5)) {
    bolt(fx - qx * 10, gF + 23, fz - qz * 10, fx + qx * 6, gF + 2, fz + qz * 6, 0.3, 0.4, '#ffffff');
    flash(0.3);
    sound('thunder', fx, fz, 140, 1);
  }
  // 3.0: the leap and the flip; at the top a bolt drops out of the cloud into the blades and they blaze.
  if (on(T6)) {
    act('Jump_Start', 0.3, true);
    lines(0.5);
    sound('dive', px, pz, 100, 1);
  }
  if (on(T6 + 0.3)) act('Jump_Idle', 0.6, true);
  if (t > T6 + 0.5 && t < TS) {
    const i = Math.floor(t * 30);
    for (const h of hands) {
      if (i % 2 === 0) bolt(h.x + (rnd(i, 16) - 0.5) * 3, gF + 24, h.z + (rnd(i, 17) - 0.5) * 3, h.x, h.y, h.z, 0.14, 0.06, i % 4 ? '#ffffff' : BOLT_BLUE);
      card({ tile: 'flare', x: h.x, y: h.y, z: h.z, size: 1.8, life: 0.06, face: 'camera', color: '#cfe4ff', hot: 1 });
    }
    light(px, up(0.6), pz, 4, 10, 0.08, STORM_BLUE);
  }
  if (on(T6 + 0.5)) sound('cast_lightning', px, pz, 120, 1);
  // 3.67: the dive, a white trail up behind them; 3.89: they slam down blades first.
  if (on(T7 - 0.05)) act('Dualwield_Melee_Attack_Chop', 0.5, true);
  if (t > T7 && t < TS + 0.15) {
    const top = st.p.y + PEAK + 0.5;
    streak(px, top, pz, px, Math.min(top, up(0.9)), pz, 0.5, 0.12, '#ffffff');
    streak(px, top, pz, px, Math.min(top, up(0.9)), pz, 1.2, 0.12, BOLT_BLUE);
  }
  // The field: from the slam, lightning runs out over the ground in every direction, and the ground crackles.
  const R = 14 * easeOut(seg(TS, TS + 0.6));
  const field = t > TS && t < T10 ? 1 - seg(T9 + 0.6, T10) : 0;
  if (on(TS)) {
    wham(1.4, BOLT_BLUE);
    shake(1.6);
    crater(lX, lZ, 3.5);
    shock(lX, lZ, 16, 0.5, 0, BOLT_BLUE);
    shock(lX, lZ, 28, 0.8, 0.1, '#cfe4ff');
    hitFx(lX, gF + 0.6, lZ, 3, BOLT_BLUE);
    sparks(lX, gF + 0.4, lZ, 40, 12, { life: 0.7, size: 0.35, color: '#ffffff', fadeTo: BOLT_BLUE, drag: 3 });
    each((v) => chip(v, 0.12));
    sound('slam', lX, lZ, 120, 1);
    sound('thunder', lX, lZ, 140, 1);
  }
  if (field > 0) {
    const i = Math.floor(t * 20);
    if (i % 2 === 0) for (let b = 0; b < 9; b++) {
      // A branch along the ground, out from the slam to the edge of the field.
      const a = (b / 9) * TAU + rnd(i, b + 20) * 0.6;
      // (In short hops that follow the lie of the land, so it never runs into a hill.)
      const reach = R * (0.75 + 0.25 * rnd(i, b + 40));
      let x0 = lX;
      let z0 = lZ;
      for (let h = 1; h <= 4; h++) {
        const r = (reach * h) / 4;
        const w = a + 0.25 * Math.sin(h * 2.1 + b + i);
        const x1 = lX + Math.cos(w) * r;
        const z1 = lZ + Math.sin(w) * r;
        bolt(x0, ground(x0, z0) + 0.3, z0, x1, ground(x1, z1) + 0.3, z1, (0.26 - h * 0.04) * field, 0.1, b % 3 ? '#cfe4ff' : '#ffffff');
        x0 = x1;
        z0 = z1;
      }
    }
    if (i % 3 === 0) floor('ripples', lX, lZ, R * 2, 0.15, { color: BOLT_BLUE, hot: 0.9 * field });
    beats(TS, T10, 40, (j) => {
      const a = rnd(j, 50) * TAU;
      const r = R * Math.sqrt(rnd(j, 51));
      jolt(lX + Math.cos(a) * r, ground(lX + Math.cos(a) * r, lZ + Math.sin(a) * r) + 0.4, lZ + Math.sin(a) * r, 1.3, j);
    });
    light(lX, gF + 1, lZ, 6 * field, R + 4, 0.08, STORM_BLUE);
  }
  // 4.6: the sky answers. The great bolt comes down onto the blades, and the field erupts in columns up into the cloud.
  if (t > T8 && t < T8 + 0.7) beats(T8, T8 + 0.7, 16, (j) => {
    const a = (j / 16) * TAU * 2.3;
    const r = 3 + (j % 4) * 3;
    const x = lX + Math.cos(a) * r;
    const z = lZ + Math.sin(a) * r;
    bolt(x, ground(x, z), z, x + (rnd(j, 60) - 0.5) * 4, gF + 24, z + (rnd(j, 61) - 0.5) * 4, 0.3, 0.25, j % 2 ? '#ffffff' : BOLT_BLUE);
    card({ tile: 'flare', x, y: ground(x, z) + 0.5, z, size: 3, life: 0.2, face: 'camera', color: '#cfe4ff', hot: 1 });
    floor('ring', x, z, 2.5, 0.5, { grow: 1.5, color: BOLT_BLUE, hot: 0.8 });
  });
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
    // One great channel, re-struck every few frames, and a bolt onto each of the others; no solid column.
    if (Math.floor(t * 20) % 2 === 0) {
      const i = Math.floor(t * 20);
      bolt(fx + (rnd(i, 8) - 0.5) * 2, gF + 23, fz + (rnd(i, 9) - 0.5) * 2, fx, gF, fz, 0.3 * a + 0.08, 0.1, '#ffffff');
      each((v, j) => {
        if (j === 0 || (i + j) % 3) return;
        bolt(fx + (rnd(i + j, 10) - 0.5) * 10, gF + 23, fz + (rnd(i + j, 11) - 0.5) * 10, v.x, v.y + 1, v.z, 0.14 * a + 0.04, 0.1, BOLT_BLUE);
      });
    }
    card({ tile: 'flare', x: fx, y: gF + 0.6, z: fz, size: 6 * a + 1, life: 0.06, face: 'camera', color: '#bcd8ff', hot: 1 });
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
      fling(v, fx + qx * 2, fz + qz * 2, 6, 5, 0.1);
    });
    sparks(fx, gF + 0.6, fz, 20, 6, { life: 1, size: 0.4, color: '#ffb060', fadeTo: '#ff5020', gravity: 6, drag: 1 });
    sound('hit_heavy', fx, fz, 100, 1);
  }
  if (on(T10 + 0.2)) act('Idle', 1, true);
  // The shots.
  if (t < T1) {
    camAt(X(-2, 4), g + 2.2, Z(-2, 4), X(D * 0.6), g + 1.2, Z(D * 0.6), -6);
  } else if (t < T2) {
    camAt(aX - sx * 3 + qx * 3, up(0.6), aZ - cz * 3 + qz * 3, fx, gF + 1, fz, -8);
  } else if (t < T3) {
    camAt(px - sx * 2.6 - qx * 1.8, up(1.1), pz - cz * 2.6 - qz * 1.8, fx, gF + 1.3, fz, -12);
  } else if (t < T4) {
    camAt(fx - sx * 1.5 + qx * 6, gF + 2.2, fz - cz * 1.5 + qz * 6, fx, gF + 1.4, fz, -6, 0.08);
  } else if (t < T6) {
    camAt(fx - sx * 10 - qx * 4, gF + 2, fz - cz * 10 - qz * 4, fx + qx * 2, gF + 8, fz + qz * 2, 0);
  } else if (t < T7) {
    // From the ground, looking up: the leap, the flip against the storm, the blades taking the lightning.
    camAt(lX - sx * 5 + qx * 4, gF + 1, lZ - cz * 5 + qz * 4, px, up(0.5), pz, -6, 0.08);
  } else if (t < T8) {
    // Wide and a little high: they drop out of the sky, slam down, and the field races out across the ground.
    const k = sm(seg(T7, T8));
    camAt(lX - sx * lerp(8, 9, k) + qx * lerp(6, 7, k), gF + lerp(3, 6, k), lZ - cz * lerp(8, 9, k) + qz * lerp(6, 7, k), lX, gF + lerp(3, 0.3, k), lZ, 2);
  } else if (t < T10) {
    camAt(fx - sx * 16 + qx * 4, gF + 3, fz - cz * 16 + qz * 4, fx, gF + 6, fz, -4);
  } else {
    camAt(lX + qx * 6 - sx * 2, gF + 1.8, lZ + qz * 6 - cz * 2, lerp(lX, fx, 0.5), gF + 0.8, lerp(lZ, fz, 0.5), -6);
  }
}
defineMove('thunderfang', 'Twin Thunderfangs', thunderfang, 7.9, 20, 11);

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light).

const VIOLET = '#a06aff';
const VIOLET_CORE = '#efe2ff';
const GOLD = '#ffc24a';
const GOLD_CORE = '#fff4c8';
const BEFORE = '#04030c';

/**
 * Genesis, cut to its reference beat for beat (36 s). Violet flares whip round the caster; an orb leaves them and
 * climbs, a sigil turning on the ground below it, and hangs over the horizon. Two rings cross through it and it goes
 * off white across the sky; the white draws in to a violet cloud of stars that hangs there; it turns to gold, burning,
 * and lets a column of gold down onto the foe: a great four-pointed star bursts on the ground with them in it. They're
 * thrown up through the sky; far up in the dark they're a star themselves. The star bursts; gold streamers open out
 * of it, wider and wider, and come down: a rain of golden meteors over the whole field. The caster stands under it,
 * the star above them.
 */
/** Gold motes drawn in to a point. */
function gatherGold(x: number, y: number, z: number, salt: number) {
  for (let i = 0; i < 3; i++) {
    const a = rnd(salt * 3 + i, 32) * TAU;
    const e = (rnd(salt * 3 + i, 33) - 0.3) * 1.4;
    const r = 2.5;
    const dx = Math.cos(a) * Math.cos(e) * r;
    const dy = Math.sin(e) * r;
    const dz = Math.sin(a) * Math.cos(e) * r;
    card({ tile: 'glint', x: x + dx, y: y + dy, z: z + dz, size: 0.35, life: 0.35, vx: -dx * 2.8, vy: -dy * 2.8, vz: -dz * 2.8, face: 'camera', color: GOLD_CORE, hot: 1 });
  }
}

function genesis() {
  const c = st.c;
  const t = st.t;
  c.color = VIOLET;
  c.core = VIOLET_CORE;
  const N1 = 1.9; // the orb climbs
  const N2 = 3.4; // it hangs over the horizon
  const N3 = 6.4; // two rings cross through it
  const N4 = 7.0; // white across the sky
  const N5 = 9.5; // drawn in to a violet cloud
  const N6 = 13.5; // it turns gold
  const N7 = 15.5; // the column comes down into the caster's hands
  const N8 = 16.0; // a star held over their head
  const N9 = 20.0; // thrown at the foe: it takes them up
  const N10 = 21.0; // far up, a star
  const N11 = 24.0; // the star bursts
  const N12 = 25.0; // streamers open out
  const N13 = 30.0; // the meteor rain
  const N14 = 34.5; // the foe drops
  const N15 = 35.0; // the caster under it
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const g0 = ground(c.px, c.pz);
  const SY = gF + 22; // the orb's height
  const STAR = gF + 70; // where the foe ends up
  dark(t < N15 ? 0.85 * sm(seg(0, 1)) : 0.85 * (1 - seg(N15, c.dur)), BEFORE);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  slow(0.03);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  const fy = t < N9 ? gF : lerp(gF + 1.4, STAR, easeOut(seg(N9, N10)));
  // Those caught: on the ground until the star takes them up; a star themselves up there; then each comes down as a
  // meteor where they stood, and the rain falls on them.
  each((v, i) => {
    if (t >= N14) return;
    if (t >= N11) {
      // Thrown back out of the star as it bursts, each falls burning, end over end, down the streamers, to where they
      // stood; hits the ground like the meteor they are, bounces once, and lies there in the crater under the rain.
      const land = N13 + 0.6 + i * 0.06;
      if (t < land) {
        const k = seg(N11, land);
        hold(v, lerp(fx, v.hx, easeOut(k)), lerp(STAR, v.hy, easeIn(k)), lerp(fz, v.hz, easeOut(k)), false, t * 7 + i, 1);
      } else {
        const b = seg(land, land + 0.45);
        hold(v, v.hx, v.hy + 1.4 * Math.sin(Math.PI * b), v.hz, true, 1.4 * (1 - b) * Math.cos(b * 9), 1);
      }
      return;
    }
    const scale = t > N10 + 0.4 ? 0 : 1;
    // Each is struck where they stand and goes up from there, drawing in toward the one star as they climb.
    const up_ = easeOut(seg(N9 + i * 0.04, N10 + i * 0.04));
    hold(v, lerp(v.hx, fx, up_ * 0.85), t < N9 ? v.hy : lerp(v.hy + 1.4, STAR, up_), lerp(v.hz, fz, up_ * 0.85), t > N9, t > N9 ? 2 : 0, scale);
  });
  // 0–1.9: violet flares whip round the caster.
  if (on(0)) {
    act('Spellcasting', N1, true);
    sound('cast_dark', px, pz, 90, 1);
  }
  if (t < N1) for (let i = 0; i < 3; i++) {
    const s = t * (5 + i) + i * 2.1;
    ribbon(10 + i, px, up(0.6 + i * 0.3), pz, px + Math.cos(s) * (1.4 + i * 0.4), up(0.6 + i * 0.3), pz + Math.sin(s) * (1.4 + i * 0.4), 2.6, 0.35, 0.9 * (1 - seg(N1 - 0.3, N1)), i === 1 ? VIOLET_CORE : VIOLET, 0.3 * (i - 1), 1, 0.2);
  }
  // 1.9: the orb climbs; a sigil turns on the ground under where it hangs, until the column.
  const orbK = easeOut(seg(N1, N2 + 0.6));
  if (t > N1 && t < N3 + 0.3) {
    const ox = lerp(px, fx, orbK);
    const oz = lerp(pz, fz, orbK);
    const oy = lerp(up(1.2), SY, orbK);
    prop(0, 'orb', ox, oy, oz, 0.5 + 0.3 * orbK, 1, VIOLET);
    card({ tile: 'flare', x: ox, y: oy, z: oz, size: 2.4, life: 0.06, face: 'camera', color: VIOLET_CORE, hot: 0.8 });
  }
  if (on(N1)) {
    act('Spellcast_Shoot', 0.8, true);
    sound('cast_whoosh', px, pz, 100, 1);
  }
  if (t > N1 && t < N8) prop(1, 'circle', fx, gF + 0.1, fz, 5, 0.8, t > N6 ? GOLD : VIOLET).h = 0;
  // 6.4: two rings cross through it; 7.0 white across the sky; 9.5 drawn in to a violet cloud of stars.
  if (t > N3 && t < N4 + 0.2) for (let i = 0; i < 2; i++) {
    const a = (i ? 1 : -1) * 0.7 + t * 2;
    ribbon(10 + i, fx, SY, fz, fx + qx * 4, SY, fz + qz * 4, TAU, 0.4, 1, VIOLET_CORE, Math.sin(a) * sx, Math.cos(a), Math.sin(a) * cz);
  }
  if (on(N3)) sound('shimmer', fx, fz, 160, 1);
  if (on(N4)) {
    flash(0.8);
    shake(1);
    sound('explosion', fx, fz, 170, 1);
  }
  // The blast: a cloud boiling out from it every way, churning as it goes; then drawn back in.
  if (on(N4))
    for (let i = 0; i < 28; i++) {
      const a = rnd(i, 21) * TAU;
      const e = (rnd(i, 22) - 0.4) * 1.3;
      const sp = 5 + rnd(i, 23) * 9;
      const dx = Math.cos(a) * Math.cos(e);
      const dy = Math.sin(e);
      const dz = Math.sin(a) * Math.cos(e);
      card({ tile: 'puff', x: fx + dx * 3, y: SY + dy * 3, z: fz + dz * 3, size: 9 + rnd(i, 24) * 8, grow: 2.4, life: N5 - N4, vx: dx * sp, vy: dy * sp, vz: dz * sp, spin: (rnd(i, 25) - 0.5) * 2, face: 'camera', color: '#ffffff', hot: 0.9, alpha: 0.85 });
    }
  if (t > N4 && t < N5 - 0.6 && Math.floor(t * 10) !== Math.floor((t - st.dt) * 10))
    for (let i = 0; i < 3; i++) {
      const j = Math.floor(t * 10) * 3 + i;
      const a = rnd(j, 26) * TAU;
      const r = 6 + 16 * seg(N4, N5);
      card({ tile: 'puff', x: fx + Math.cos(a) * r, y: SY + (rnd(j, 27) - 0.5) * r * 0.6, z: fz + Math.sin(a) * r, size: 10, grow: 1.8, life: 1.2, vx: Math.cos(a) * 4, vy: 1.5, vz: Math.sin(a) * 4, spin: (rnd(j, 28) - 0.5) * 2.5, face: 'camera', color: '#f4e8ff', hot: 0.8, alpha: 0.7 });
    }
  if (t > N5 - 0.6 && t < N5 + 0.4 && Math.floor(t * 20) !== Math.floor((t - st.dt) * 20))
    for (let i = 0; i < 4; i++) {
      const j = Math.floor(t * 20) * 4 + i;
      const a = rnd(j, 29) * TAU;
      const r = 22 + rnd(j, 30) * 8;
      card({ tile: 'puff', x: fx + Math.cos(a) * r, y: SY + (rnd(j, 31) - 0.5) * 10, z: fz + Math.sin(a) * r, size: 9, grow: 0.3, life: 0.7, vx: -Math.cos(a) * r * 1.3, vy: 0, vz: -Math.sin(a) * r * 1.3, spin: 3, face: 'camera', color: '#d9b8ff', hot: 0.8, alpha: 0.8 });
    }
  if (t > N4 && t < N5 + 0.5) light(fx, SY, fz, 10, 60, 0.08, VIOLET_CORE);
  // The violet (then golden) cloud, held.
  if (t > N5 && t < N7 + 0.4) {
    const gold = seg(N6, N6 + 0.4);
    const a = 1 - seg(N7, N7 + 0.4);
    if (Math.floor(t * 20) % 2 === 0) for (let i = 0; i < 3; i++) {
      const j = Math.floor(t * 20) * 3 + i;
      card({ tile: 'puff', x: fx + qx * (rnd(j, 1) - 0.5) * 20, y: SY + (rnd(j, 2) - 0.5) * 5, z: fz + qz * (rnd(j, 1) - 0.5) * 20, size: 9, life: 0.5, face: 'camera', color: gold > 0.5 ? '#3a2008' : '#120820', smoke: true, alpha: 0.9 * a });
    }
    card({ tile: 'flare', x: fx, y: SY, z: fz, size: 20, stretch: 2.2, life: 0.06, face: 'camera', color: gold > 0.5 ? GOLD : VIOLET, hot: 0.8, alpha: a });
    if (Math.floor(t * 20) % 3 === 0) sparks(fx + qx * (rnd(Math.floor(t * 20), 3) - 0.5) * 8, SY, fz + qz * (rnd(Math.floor(t * 20), 3) - 0.5) * 8, 3, 1, { life: 0.8, size: 0.4, color: gold > 0.5 ? GOLD_CORE : '#ff9ae8', drag: 1 });
    if (t > N6 && t < N6 + 0.5) card({ tile: 'star', x: fx, y: SY, z: fz, size: 14, life: 0.1, face: 'camera', color: GOLD_CORE, hot: 1 });
    light(fx, SY, fz, 6, 50, 0.08, gold > 0.5 ? GOLD : VIOLET);
  }
  if (on(N6)) {
    flash(0.4);
    sound('cast_fire', fx, fz, 170, 1);
  }
  // 15.5: the column comes down out of the cloud into the caster's raised hands; 16.0 it's a star held over their
  // head, growing; 19.5 thrown, and 20.0 it bursts on those caught and carries them up.
  const handY = up(1.5);
  const throwAt = N9 - 0.5;
  if (on(N7)) {
    act('Spellcast_Raise', throwAt - N7, true);
    sound('cast_light', px, pz, 140, 1);
  }
  if (t > N7 && t < N8 + 0.5) {
    const k = easeIn(seg(N7, N8));
    propTo(2, 'beam', fx, SY, fz, lerp(fx, px, k), lerp(SY, handY, k), lerp(fz, pz, k), 1.1 * (1 - seg(N8, N8 + 0.5)), 1, GOLD_CORE);
  }
  if (on(N8)) {
    flash(0.5);
    shake(0.6);
    card({ tile: 'ring', x: px, y: handY, z: pz, size: 3, grow: 3, life: 0.5, face: 'camera', color: GOLD_CORE, hot: 1 });
    sparks(px, handY, pz, 30, 8, { life: 0.8, size: 0.35, color: '#ffffff', fadeTo: GOLD, drag: 1.5 });
    sound('charge', px, pz, 140, 1);
  }
  if (t > N8 && t < throwAt) {
    const k = seg(N8, throwAt);
    const sy = handY + 0.7;
    card({ tile: 'star', x: px, y: sy, z: pz, size: (2.5 + 3 * k) * (1 + 0.08 * Math.sin(t * 12)), life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
    card({ tile: 'flare', x: px, y: sy, z: pz, size: 2 + 2 * k, life: 0.06, face: 'camera', color: GOLD, hot: 0.9 });
    if (Math.floor(t * 20) % 2 === 0) gatherGold(px, sy, pz, Math.floor(t * 20));
    light(px, sy, pz, 6 + 6 * k, 20, 0.08, GOLD);
  }
  if (on(throwAt)) {
    act('Spellcast_Shoot', 0.8, true);
    sound('cast_whoosh', px, pz, 140, 1);
  }
  if (t > throwAt && t < N9) {
    const k = easeIn(seg(throwAt, N9));
    const ox = lerp(px, fx, k);
    const oy = lerp(handY + 0.7, gF + 1, k);
    const oz = lerp(pz, fz, k);
    prop(3, 'orb', ox, oy, oz, 0.9, 1, GOLD);
    card({ tile: 'star', x: ox, y: oy, z: oz, size: 4, life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
    // It splits as it goes: a star for every one of them.
    each((v, i) => {
      if (i === 0) return;
      const sx_ = lerp(px, v.hx, k);
      const sy_ = lerp(handY + 0.7, v.hy + 1, k);
      const sz_ = lerp(pz, v.hz, k);
      card({ tile: 'star', x: sx_, y: sy_, z: sz_, size: 2.4, life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
      if (Math.floor(t * 30) % 2 === 0) sparks(sx_, sy_, sz_, 2, 1, { life: 0.4, size: 0.3, color: GOLD_CORE, fadeTo: GOLD, drag: 2 });
    });
    streak(lerp(px, fx, Math.max(0, k - 0.25)), lerp(handY + 0.7, gF + 1, Math.max(0, k - 0.25)), lerp(pz, fz, Math.max(0, k - 0.25)), ox, oy, oz, 0.4, 0.2, GOLD_CORE);
  }
  if (on(N9)) {
    flash(0.8);
    shake(1.6);
    crater(fx, fz, 4);
    card({ tile: 'star', x: fx, y: gF + 1.5, z: fz, size: 18, grow: 1.4, life: 0.5, face: 'camera', color: GOLD_CORE, hot: 1 });
    card({ tile: 'flare', x: fx, y: gF + 1.5, z: fz, size: 12, life: 0.4, face: 'camera', color: GOLD, hot: 0.9 });
    sparks(fx, gF + 1.5, fz, 60, 12, { life: 1.2, size: 0.45, color: GOLD_CORE, fadeTo: GOLD, gravity: 3, drag: 0.6 });
    each((v) => {
      chip(v, 0.15);
      hitFx(vx(v), midY(v), vz(v), 2.4, GOLD_CORE);
      card({ tile: 'star', x: v.hx, y: v.hy + 1.2, z: v.hz, size: 7, grow: 1.4, life: 0.4, face: 'camera', color: GOLD_CORE, hot: 1 });
      floor('ring', v.hx, v.hz, 1.5, 0.5, { color: GOLD, grow: 2.5, hot: 0.9 });
    });
    sound('explosion', fx, fz, 170, 1);
    sound('boom', fx, fz, 170, 1);
  }
  // 20.0: thrown up through the sky; 21.0 far up, a star; 24.0 it bursts.
  if (on(N9)) lines(0.9);
  if (t > N9 && t < N10 + 0.4) {
    each((v) => {
      card({ tile: 'star', x: v.x, y: v.y + 0.8, z: v.z, size: 2.2, life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
      sparks(v.x, v.y + 0.6, v.z, 3, 1.5, { life: 0.7, size: 0.35, color: '#ffffff', fadeTo: GOLD, gravity: 3, drag: 2 });
    });
    if (Math.floor(t * 30) % 2 === 0) card({ tile: 'glint', x: fx + (rnd(Math.floor(t * 30), 4) - 0.5) * 8, y: fy - 4, z: fz + (rnd(Math.floor(t * 30), 5) - 0.5) * 8, size: 0.8, vy: -30, life: 0.3, face: 'camera', color: '#ffffff', hot: 1 });
  }
  if (t > N10 && t < N11) card({ tile: 'glint', x: fx, y: STAR, z: fz, size: 2.6 + 0.6 * Math.sin(t * 7), life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
  if (on(N11)) {
    sparks(fx, STAR, fz, 90, 18, { life: 1.2, size: 0.6, color: '#ffffff', fadeTo: GOLD, drag: 1.5 });
    card({ tile: 'ring', x: fx, y: STAR, z: fz, size: 6, grow: 3, life: 0.8, face: 'camera', color: GOLD_CORE, hot: 1 });
    each((v) => chip(v, 0.12));
    sound('explosion', fx, fz, 170, 0.8);
  }
  if (t > N11 && t < N13) card({ tile: 'star', x: fx, y: STAR, z: fz, size: 4, life: 0.06, face: 'camera', color: GOLD_CORE, hot: 1 });
  // 25.0: gold streamers open out of it, wider and wider, then come down.
  if (t > N12 && t < N13 + 0.5) beats(N12, N13, 140, (i) => {
    const spread = 6 + 60 * seg(N12, N13);
    const a = rnd(i, 6) * TAU;
    const r = spread * (0.5 + rnd(i, 7) * 0.5);
    streak(fx, STAR, fz, fx + Math.cos(a) * r, STAR - r * 0.5, fz + Math.sin(a) * r, 0.5, 1.2, i % 3 ? GOLD : GOLD_CORE);
  });
  if (on(N12)) sound('cast_light', fx, fz, 170, 1);
  // 30.0: those caught come down, each a meteor of their own, where they stood.
  each((v, i) => {
    if (on(N13 + 0.6 + i * 0.06)) {
      crater(v.hx, v.hz, 1.8);
      sparks(v.hx, v.hy + 0.3, v.hz, 14, 7, { life: 0.8, size: 0.3, color: '#cbb89a', fadeTo: '#5a4a3a', gravity: 14, drag: 1 });
      if (i < 4) {
        shake(0.35);
        sound('boom', v.hx, v.hz, 120, 0.5);
      }
      card({ tile: 'burst', x: v.hx, y: v.hy + 0.6, z: v.hz, size: 4, grow: 1.5, life: 0.5, face: 'camera', color: GOLD, hot: 0.9 });
      floor('ring', v.hx, v.hz, 2, 0.6, { color: GOLD, grow: 2.5, hot: 0.9 });
    }
  });
  // Each a meteor as it falls: burning gold, sparks streaming off.
  if (t > N11 && t < N13 + 1.4)
    each((v, i) => {
      if (t > N13 + 0.6 + i * 0.06) return;
      card({ tile: 'flame', x: v.x, y: v.y + 0.6, z: v.z, size: 3.6, grow: 0.5, life: 0.4, face: 'camera', color: GOLD, hot: 0.9 });
      if (Math.floor(t * 30) % 2 === 0) sparks(v.x, v.y + 0.6, v.z, 2, 2, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: GOLD, drag: 2 });
    });
  // The meteor rain over the field, on until the end: half of it aimed at those caught, the rest all round.
  const nV = c.victims.length;
  if (t > N13) beats(N13, c.dur, 110, (i) => {
    const tv = i % 2 === 0 && nV > 0 && t > N13 + 0.6 && t < N14 ? V((i / 2) % nV) : undefined;
    const x = tv ? vx(tv) + (rnd(i, 10) - 0.5) * 1.2 : fx + (rnd(i, 8) - 0.5) * 50 - sx * 8;
    const z = tv ? vz(tv) + (rnd(i, 11) - 0.5) * 1.2 : fz + (rnd(i, 9) - 0.5) * 50 - cz * 8;
    if (tv) hitFx(vx(tv), midY(tv), vz(tv), 1.8, GOLD_CORE);
    const gy0 = ground(x, z);
    streak(x + sx * 4, gy0 + 40, z + cz * 4, x, gy0, z, 0.3, 0.5, i % 3 ? GOLD : GOLD_CORE);
    card({ tile: 'burst', x, y: gy0 + 0.5, z, size: 2.6, grow: 1.5, life: 0.5, delay: 0.25, face: 'camera', color: GOLD, hot: 0.8 });
    if (i % 6 === 0) sound('boom', x, z, 120, 0.4);
  });
  if (t > N13 && t < N14 && Math.floor(t * 2) !== Math.floor((t - st.dt) * 2)) each((v) => chip(v, 0.04));
  if (on(N14)) {
    each((v) => {
      finish(v, 0.5);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD_CORE);
      fling(v, fx, fz, 6, 9, 0.1);
    });
  }
  if (on(N15)) act('Idle', 1, true);
  // The shots.
  if (t < N1) {
    camAt(px + sx * 3 + qx * 1.5, up(0.4), pz + cz * 3 + qz * 1.5, px, up(0.8), pz, -8);
  } else if (t < N2) {
    camAt(px - sx * 3 - qx * 1.2, up(0.3), pz - cz * 3 - qz * 1.2, lerp(px, fx, orbK), lerp(up(1.2), SY, orbK), lerp(pz, fz, orbK), 0);
  } else if (t < N3) {
    camAt(px - sx * 10, g0 + 1.4, pz - cz * 10, fx, SY - 6, fz, -6);
  } else if (t < N4) {
    camAt(fx - sx * 14, SY - 2, fz - cz * 14, fx, SY, fz, -10);
  } else if (t < N7) {
    camAt(px - sx * 10, g0 + 1.4, pz - cz * 10, fx, SY - 6, fz, -6);
  } else if (t < N8) {
    camAt(px - sx * 9 + qx * 6, g0 + 2, pz - cz * 9 + qz * 6, lerp(px, fx, 0.4), g0 + 8, lerp(pz, fz, 0.4), 8);
  } else if (t < throwAt) {
    camAt(px + sx * 3.4 + qx * 1.4, up(0.7), pz + cz * 3.4 + qz * 1.4, px, up(1.45), pz, 0);
    key(4, '#fff0c8', 8);
  } else if (t < N9) {
    camAt(px - sx * 4 + qx * 1.2, up(1.2), pz - cz * 4 + qz * 1.2, fx, gF + 1, fz, 0);
  } else if (t < N10) {
    camAt(fx - sx * 5 + qx * 2, fy - 3, fz - cz * 5 + qz * 2, fx, fy, fz, -4, 0.2);
  } else if (t < N13) {
    // Under the star; as it bursts, back and down with those it throws out, all the way to the ground.
    const k = sm(seg(N11 + 0.3, N13 + 0.3));
    camAt(fx - sx * (14 + 12 * k), gF + 10 - 4 * k, fz - cz * (14 + 12 * k), fx, Math.max(gF + 6, lerp(STAR, gF, easeIn(seg(N11, N13 + 0.6)))), fz, t > N12 ? 8 : -4);
  } else if (t < N15) {
    camAt(fx - sx * 22 + qx * 8, gF + 5, fz - cz * 22 + qz * 8, fx, gF + 4, fz, 4);
  } else {
    camAt(px - sx * 3.5 + qx * 1.2, up(0.5), pz - cz * 3.5 + qz * 1.2, px + sx * 4, up(4), pz + cz * 4, 6);
  }
}
// (Played at 1.25 times its reference's pace: 28.8 s.)
defineMove('genesis', 'Genesis', genesis, 36.0, 22, 14, 24, false, 1.25);
