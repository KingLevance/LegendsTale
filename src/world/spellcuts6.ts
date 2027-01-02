/* The great spells, second telling (see spellcuts.ts): Skyfall Spiral and Genesis, each a scene
   of this game's own making with the caster in it throughout. */
import { act, apart, bareHands, beside, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, lerp, light, lines, on, prop, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, X, Z } from './cutaway';
import { defineMove, setBlast, gy, hitFx, wham } from './moves';
import { isTrying } from './newlook';
import { floor } from './spells';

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
  // (From here on it's fists, and the thing in the hand: the new ones put their staff away for it, in the white of that.)
  if (isTrying() && t > W3) bareHands();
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
setBlast('skyspiral', 28);
