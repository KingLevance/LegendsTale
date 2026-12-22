/* Pyre Beast and Hundredfold Palms, each cut to the timing, choreography and camera of its reference clip, with this
   game's own characters, creatures and effects. */
import { act, apart, scorch,
  bareHands, beside, beats, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, prop, propTo, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz, X, Z } from './cutaway';
import { boom, defineMove, gather, hitFx, setBlast, shock, wham } from './moves';
import { fires, floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

// ---------------------------------------------------------------------------------------------------------------------
// Pyre Beast (fire).

const GOLD = '#ffb02a';
const GOLD_CORE = '#fff2c0';
const EMBER = '#ff5a14';
const ASH = '#1c0805';

const embers = (x: number, y: number, z: number, n: number, speed = 4) => sparks(x, y, z, n, speed, { life: 1.1, size: 0.26, color: GOLD_CORE, fadeTo: EMBER, gravity: -2.5, drag: 1 });

/**
 * Pyre Beast. A dash in on a trail of fire and a blow that throws the foe back across the field; a ring of light. The
 * caster crouches and goes up in a column of flame; at the top of the leap a phoenix of fire rises under them, high over
 * the field, they land on its back, and it screams, and wheels once round the sky. Then a ball of black, growing
 * out in front of the beast, then
 * lit from within until it's a sun. A look between the two of them. The beast looses it; it crosses the field low and
 * fast, and the foe sees it come. Then from high above, a speck of fire on the plain, a shaft of light, and a dome of
 * fire swelling over everything until the world goes white.
 */
function pyrebeast() {
  const c = st.c;
  const t = st.t;
  c.color = GOLD;
  c.core = GOLD_CORE;
  const P1 = 0.6; // the foe, waiting
  const P2 = 0.8; // the blow
  const P3 = 1.05; // a ring of light
  const P4 = 1.3; // the caster crouches, gathering for the leap
  const P6 = 1.85; // up in a column of flame
  const P7 = 2.35; // the phoenix, rising out of the fire below
  const PA = 3.05; // the top of the leap, hanging there
  const P8 = 3.65; // it comes up under them, and they land on its back
  const C0 = 4.5; // it screams; then the flight, once round the sky before it makes the bomb
  const C1 = C0 + 4.2;
  const FL = C1 - 3.4;
  const P9 = 3.4 + FL; // the flight done, it hangs facing the foe
  const P11 = 4.2 + FL; // a ball of black
  const P12 = 4.5 + FL; // growing out in front of the beast
  const P13 = 5.1 + FL; // lit from within
  const P14 = 6.3 + FL; // it burns from within
  const P16 = 6.8 + FL; // loosed
  const P17 = 7.3 + FL; // the foe sees it come
  const P18 = 7.9 + FL; // it takes them
  const P19 = 9.5 + FL; // from high above
  const P20 = 10.0 + FL; // a shaft of light
  const P21 = 10.3 + FL; // the dome
  const P22 = 12.2 + FL; // the fire dies down; the phoenix comes gliding low over the field
  const Q1 = P22 + 1.25; // they leap off its back
  const Q2 = Q1 + 1.1; // and land, on the edge of what it did
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const aX = fx0 - sx * 1.8; // where the dash ends
  const aZ = fz0 - cz * 1.8;
  // (The ground as it was: the blast breaks it open, and nothing else should drop with it.)
  const gA = (c.mem[0] ??= ground(aX, aZ));
  const fbX = fx0 + sx * 12; // where the blow throws the foe
  const fbZ = fz0 + cz * 12;
  const gF = (c.mem[1] ??= ground(fbX, fbZ));
  const R = 6; // the phoenix
  const FLY = 16; // how high it flies
  const lX = aX - sx * 6;
  const lZ = aZ - cz * 6;
  const lY = gA + FLY;
  const RIDE = R * 0.27; // its back, over its middle
  // Its beak, and the ball held just off it (as big as it grows).
  const beakX = lX + sx * R * 1.02;
  const beakZ = lZ + cz * R * 1.02;
  const beakY = lY + R * 0.52;
  const mX = beakX + sx * 4.2;
  const mZ = beakZ + cz * 4.2;
  const mY = beakY;
  // The flight: a wide circle out to the right and up, and round to where it hung, facing the foe again.
  const CR = 15;
  const th = Math.PI * 2 * sm(seg(C0, C1));
  const flying = t > C0 && t < C1;
  const veer = 0.8 * sm(seg(Q1, Q1 + 1));
  const hdX = qx * Math.sin(th - veer) + sx * Math.cos(th - veer); // its heading
  const hdZ = qz * Math.sin(th - veer) + cz * Math.cos(th - veer);
  // (It rises out of the fire from below and a little behind, slowing as it comes up under them; gives as they land;
  // and leans into its turn.)
  const rise = 1 - Math.pow(1 - seg(P7, P8), 2.2);
  const give = t > P8 && t < P8 + 0.8 ? -1.1 * Math.sin(Math.PI * sm(seg(P8, P8 + 0.8))) : 0;
  // (The way down: gliding in from behind, levelling out as it comes over where they'll land; then, rid of its rider,
  // up and away to the left, burning out as it goes. `gl`: how far along, from where they land.)
  const landX = aX - sx * 5;
  const landZ = aZ - cz * 5;
  const gL = ground(landX, landZ);
  const home = t > P22;
  const gk = seg(P22, Q1);
  const off = Math.max(0, t - Q1); // how long it's been rid of them
  const gl = -20 + 12 * gk + 9.6 * off;
  const phX = home ? landX + sx * gl - qx * 5 * off * off : lX + qx * CR * (1 - Math.cos(th)) + sx * CR * Math.sin(th) - sx * 5 * (1 - rise);
  const phZ = home ? landZ + cz * gl - qz * 5 * off * off : lZ + qz * CR * (1 - Math.cos(th)) + cz * CR * Math.sin(th) - cz * 5 * (1 - rise);
  const phY = home ? gL + 5.5 + 6.5 * (1 - gk) * (1 - gk) + 6 * off * off : lY + 6 * Math.sin(th / 2) + give - (FLY - 1) * (1 - rise);
  const bank = 0.34 * Math.sin(Math.PI * seg(C0, C1)) - 0.45 * sm(seg(Q1 + 0.1, Q1 + 0.8));
  dark(t < P8 ? 0.35 * seg(0, P2) : t < P19 ? 0.55 : 0.4 * (1 - seg(P22, Q2)), ASH);
  if (t > 0.25 && t < c.dur - 0.3) apart();
  slow(t < P18 ? 0.03 : lerp(0.08, 0.4, seg(P18, c.dur)));
  // The caster: the dash; the blow; set; up, hanging at the top of the leap, and down onto the phoenix's back.
  // (Where a rider stands: over its shoulders, on its back however it leans.)
  const sitX = phX + hdX * R * 0.12 + (qx * Math.cos(th) - sx * Math.sin(th)) * RIDE * Math.sin(bank);
  const sitZ = phZ + hdZ * R * 0.12 + (qz * Math.cos(th) - cz * Math.sin(th)) * RIDE * Math.sin(bank);
  const TOP = FLY + RIDE + 3.2;
  if (t < P1) {
    const k = easeIn(seg(0, P1));
    stand(lerp(c.px, aX, k), lerp(c.pz, aZ, k), c.yaw);
  } else if (t > Q2) stand(landX, landZ, c.yaw);
  else if (t > Q1) {
    // Off its back: a push up, then a long drop, carried on by its speed, to the ground.
    const T = Q2 - Q1;
    const tau = t - Q1;
    const from = -8 + R * 0.12; // (where they stood on it, along the line, as it came over)
    const x = landX + sx * from * (1 - tau / T);
    const z = landZ + cz * from * (1 - tau / T);
    const y0 = 5.5 + RIDE;
    stand(x, z, c.yaw, Math.max(0, gL + y0 + 5 * tau - ((y0 + 5 * T) / (T * T)) * tau * tau - ground(x, z)));
  } else if (t < P6) {
    stand(aX, aZ, c.yaw);
  } else if (t < P8) {
    const k = sm(seg(P6, P8));
    const rX = lerp(aX, lX + sx * R * 0.12, k);
    const rZ = lerp(aZ, lZ + cz * R * 0.12, k);
    stand(rX, rZ, c.yaw, gA - ground(rX, rZ) + (t < PA ? TOP * easeOut(seg(P6, PA)) : TOP - 3.2 * easeIn(seg(PA, P8))));
  } else stand(sitX, sitZ, Math.atan2(hdX, hdZ), phY + RIDE * Math.cos(bank) - ground(sitX, sitZ));
  const px = st.p.x;
  const pz = st.p.z;
  // The foe: waiting; thrown back by the blow; braced as it comes; taken.
  const thrown = easeOut(seg(P2, P2 + 0.5));
  const fx = lerp(fx0, fbX, thrown);
  const fz = lerp(fz0, fbZ, thrown);
  each((v, i) => {
    if (t >= P18) return;
    const fy = ground(fx, fz) + (t > P2 && t < P2 + 0.5 ? 0.6 * Math.sin(thrown * Math.PI) : 0);
    if (i === 0) hold(v, fx, fy, fz, false, t > P2 && t < P2 + 0.5 ? 2 : 0);
    else beside(v, fx, fy, fz, 3.2, false, t > P2 && t < P2 + 0.5 ? 2 : 0);
  });
  if (on(0)) {
    act('Running_B', P1, true);
    sound('cast_fire', c.px, c.pz, 90, 1);
  }
  if (t < P1) {
    if (Math.floor(t * 30) % 2 === 0) fires(px, pz, 0.4, 2, Math.floor(t * 30), 1.4, 0.6, GOLD);
    embers(px, gA + 0.6, pz, 2, 2);
  }
  if (on(P1)) act('Unarmed_Melee_Attack_Punch_B', 0.4, true);
  if (on(P2)) {
    each((v) => chip(v, 0.06));
    hitFx(fx0, gA + 1.2, fz0, 3, GOLD_CORE);
    card({ tile: 'burst', x: fx0, y: gA + 1.2, z: fz0, size: 5, grow: 1.6, life: 0.3, hot: 1, color: EMBER });
    wham(0.8, GOLD_CORE);
    sound('hit_heavy', fx0, fz0, 110, 1);
  }
  if (on(P3)) {
    card({ tile: 'ring', x: aX, y: gA + 1.2, z: aZ, size: 3, grow: 4, life: 0.4, hot: 1, color: '#ffffff' });
    card({ tile: 'lance', x: aX, y: gA + 1.4, z: aZ, size: 0.4, tall: 4, life: 0.3, hot: 1, color: '#ffffff' });
    shock(aX, aZ, 12, 0.5, 0, GOLD_CORE, 'ring');
    sound('cast_whoosh', aX, aZ, 100, 1);
  }
  // (Crouched, gathering for the leap.)
  if (on(P4)) act('Jump_Start', P6 - P4, true);
  // Up in a column of flame; a wall of fire; the phoenix.
  if (on(P6)) {
    act('Jump_Idle', P8 - P6, true);
    card({ tile: 'column', x: aX, y: gA, z: aZ, size: 2.6, tall: 20, life: 1.1, face: 'stand', hot: 1, color: GOLD_CORE });
    sound('charge', aX, aZ, 110, 1);
  }
  if (t > P6 && t < PA) embers(px, up(0.4), pz, 3, 3);
  if (on(P8)) {
    act('Jump_Land', 0.7, true);
    sound('slam', px, pz, 90, 0.5);
  }
  if (on(P8 + 0.7)) act('Idle', Q1 - P8 - 1.0, true);
  if (on(P7)) {
    flash(0.3);
    fires(aX, aZ, 4, 26, 7, 4, 0.7, GOLD);
    fires(aX, aZ, 1.5, 12, 9, 5, 0.6, EMBER);
    sound('cast_fire', aX, aZ, 120, 1);
  }
  // (It stays under its rider until they leap off, then burns away as it climbs.)
  const shown = t < P7 ? 0 : sm(seg(P7, P7 + 0.35)) * (1 - seg(Q1 + 0.8, Q1 + 1.6));
  if (shown > 0) {
    const roar = t < C0 ? sm(seg(P8 + 0.3, P8 + 0.6)) : t > P16 && t < P16 + 0.6 ? 1 : 0.25;
    // (Its nose up as it climbs.)
    const climb = (home ? (t < Q1 ? -0.5 * (1 - gk) : 0.7 * sm(off / 0.8)) : 0) + 0.55 * (1 - rise) + 0.14 * Math.cos(th / 2) * Math.sin(Math.PI * seg(C0, C1));
    const pr = propTo(0, 'phoenix', phX, phY, phZ, phX + hdX * 20, phY + 20 * Math.tan(climb), phZ + hdZ * 20, R, shown, GOLD);
    pr.m = bank;
    // (Beak wide and burning bright while it makes the bomb.)
    const making = t > P11 && t < P16;
    pr.h = making ? 0.75 + 0.15 * Math.sin(t * 9) : roar;
    // Its wings: half folded as it climbs, flung wide as it screams, easing into the flight, and spreading again over
    // the bomb.
    pr.k = home ? lerp(0.9, 0.5, sm(seg(Q1, Q1 + 0.5))) : t < C0 ? 0.3 + 0.7 * sm(seg(P8, P8 + 0.6)) : t < P11 ? lerp(1, 0.4, sm(seg(C0, C0 + 1))) : t < P16 ? 0.4 + 0.5 * seg(P11, P16) : lerp(0.9, 0.3, sm(seg(P16 + 0.4, P16 + 1.2)));
    if (t < P8) embers(phX, phY, phZ, 5, 4);
    if (flying || home) {
      // A wake of fire behind it.
      if (Math.floor(t * 30) % 2 === 0) card({ tile: 'flame', x: phX - hdX * R * 0.9, y: phY - R * 0.25, z: phZ - hdZ * R * 0.9, size: 2.2, grow: 0.5, life: 0.7, vy: -1, hot: 0.9, color: GOLD });
      embers(phX - hdX * R, phY, phZ - hdZ * R, 3, 3);
    } else if (Math.floor(t * 30) % 2 === 0) embers(lX + (rnd(Math.floor(t * 30), 1) - 0.5) * R * 3, lY + (rnd(Math.floor(t * 30), 2) - 0.5) * R, lZ + (rnd(Math.floor(t * 30), 3) - 0.5) * R * 2, 3, 3);
  }
  if (on(P8 + 0.35)) {
    shake(0.7);
    card({ tile: 'ring', x: lX, y: lY, z: lZ, size: 8, grow: 4, life: 0.6, hot: 1, color: GOLD_CORE });
    shock(aX, aZ, 26, 0.7, 0, GOLD, 'puffRing');
    sound('rumble', lX, lZ, 130, 1);
    sound('boom', lX, lZ, 130, 0.8);
  }
  if (t > P8 + 0.35 && t < C0) shake(0.25 * (1 - seg(P8 + 0.35, C0)));
  if (on(C0)) {
    sound('cast_whoosh', lX, lZ, 130, 1);
    sound('dive', lX, lZ, 130, 0.8);
  }
  if (on(C1 - 0.4)) sound('rumble', lX, lZ, 130, 0.7);
  // The flight done, straight into it: a ball of black at its beak; growing; lit from within. (No cut to the rider
  // working magic on its back.)
  if (on(P9)) sound('gather', lX, lZ, 100, 1);
  // The ball: from the hands out before the jaws, black, then lit from within, then loosed across the field.
  // (It forms at the beak, sitting just off it as it grows; loosed, it goes straight at them, faster and faster.)
  const fly = Math.pow(seg(P16, P18), 1.6);
  const r = t < P12 ? 0.6 : t < P16 ? 0.6 + 3.4 * easeOut(seg(P12, P13 + 0.6)) : lerp(4, 2.6, seg(P16, P16 + 0.2));
  const oX = t < P16 ? beakX + sx * (r + 0.2) : lerp(mX, fbX, fly);
  const oZ = t < P16 ? beakZ + cz * (r + 0.2) : lerp(mZ, fbZ, fly);
  const oY = t < P16 ? beakY : lerp(mY, gF + 1.6, fly);
  if (t > P11 && t < P18) {
    if (t < P13) prop(2, 'void', oX, oY, oZ, r, 1);
    else {
      const m = prop(2, 'moon', oX, oY, oZ, t < P17 ? r : r * (1 + 0.5 * seg(P17, P18)), 1, EMBER);
      m.h = t < P16 ? 0.3 + 0.5 * seg(P13, P16) : 1;
      m.k = t < P16 ? 1 - 0.7 * seg(P13, P14) : 0.1;
    }
    if (t < P16 && Math.floor(t * 30) % 2 === 0) gather(oX, oY, oZ, r * 2, 8, 0.3, Math.floor(t * 30), GOLD);
    if (t < P16) {
      // The phoenix pours itself into it: fire streams off its wings and breast into the ball, and rings of heat
      // crush down onto it, faster and faster.
      const j = Math.floor(t * 30);
      for (let w = 0; w < 3; w++) {
        const side = w - 1;
        const wx = lX + qx * side * R * 1.5 - sx * R * 0.1 * Math.abs(side);
        const wy = lY + R * (side ? 0.45 : 0.1) + (rnd(j, w + 40) - 0.5) * R * 0.3;
        const wz = lZ + qz * side * R * 1.5 - cz * R * 0.1 * Math.abs(side);
        const life = 0.35;
        card({ tile: 'flame', x: wx, y: wy, z: wz, size: 1.6, grow: 0.35, life, vx: (oX - wx) / life, vy: (oY - wy) / life, vz: (oZ - wz) / life, hot: 0.9, color: w === 1 ? GOLD_CORE : GOLD });
      }
      const pace = t < P13 ? 4 : 8;
      if (Math.floor(t * pace) !== Math.floor((t - st.dt) * pace)) card({ tile: 'ring', x: oX, y: oY, z: oZ, size: r * 4, grow: 0.25, life: 1 / pace, hot: 1, color: GOLD_CORE, alpha: 0.8 });
      light(oX, oY, oZ, 6 + 6 * Math.sin(t * 18) ** 2, 18, 0.08, EMBER);
    }
    if (t > P16 && Math.floor(t * 30) % 2 === 0) {
      embers(oX, oY, oZ, 6, 5);
      card({ tile: 'puff', smoke: true, x: oX, y: ground(oX, oZ) + 0.6, z: oZ, size: 2.5, grow: 2, life: 0.8, vy: 1, alpha: 0.5, color: '#6a5444' });
    }
  }
  if (on(P11)) sound('cast_dark', beakX, beakZ, 100, 1);
  if (on(P13)) {
    light(mX, mY, mZ, 10, 24, P16 - P13, EMBER);
    sound('charge', mX, mZ, 120, 1);
  }
  if (on(P16)) {
    flash(0.5);
    card({ tile: 'flare', x: mX, y: mY, z: mZ, size: 12, life: 0.3, hot: 1, color: GOLD_CORE });
    lines(1);
    shake(0.6);
    sound('cast_fire', mX, mZ, 130, 1);
    sound('dive', mX, mZ, 130, 1);
  }
  // It takes them; from high above; a shaft of light; the dome.
  // 8.6: it lands, and it goes off right there: the fireball swells out of the point it struck, one blast.
  if (t > P18 && t < P22) {
    const k = seg(P18, P22 - 0.6);
    // (It thins away before the shot ends, and what's left is the hole it made.)
    prop(4, 'dome', fbX, gF, fbZ, 4 + 32 * easeOut(k), 1 - sm(seg(P22 - 1.1, P22 - 0.3)), GOLD);
    if (Math.floor(t * 10) !== Math.floor((t - st.dt) * 10)) fires(fbX, fbZ, 4 + 30 * easeOut(k), 18, Math.floor(t * 10), 3, 0.6, GOLD_CORE);
    shake((0.3 + 0.4 * k) * (1 - seg(P22 - 0.8, P22)));
  }
  // The ground goes with it: the heart of it blown out as it strikes, and again as the fire bears down; then, as the
  // dome swells, the field bursts open all round it (but not under where the caster will come down).
  if (on(P18 + 0.35)) scorch(fbX, fbZ, 6);
  for (let i = 0; i < 8; i++) if (on(P18 + 0.7 + i * 0.2)) {
    const a = c.yaw + (((i * 3) % 8) / 7 - 0.5) * 4.2;
    const d = 20 + (i % 3) * 4;
    const x = fbX + Math.sin(a) * d;
    const z = fbZ + Math.cos(a) * d;
    scorch(x, z, 2.8);
    boom(x, ground(x, z) + 1, z, 8, GOLD);
    shake(0.9);
    sound('explosion', x, z, 140, 0.6);
  }
  // It goes on burning in there.
  if (t > P22 - 1.2 && t < c.dur) {
    if (Math.floor(t * 8) !== Math.floor((t - st.dt) * 8)) {
      const j = Math.floor(t * 8);
      fires(fbX, fbZ, 14, 7, j, 2.6, 1, EMBER);
      card({ tile: 'puff', smoke: true, x: fbX + (rnd(j, 71) - 0.5) * 16, y: gF, z: fbZ + (rnd(j, 72) - 0.5) * 16, size: 5, grow: 2.4, life: 2, vy: 3, alpha: 0.4, color: '#4a3a34' });
    }
    light(fbX, gF + 2, fbZ, 6, 30, 0.08, EMBER);
  }
  if (on(P18)) {
    wham(1.6, GOLD_CORE);
    fires(fbX, fbZ, 3, 20, 11, 5, 0.8, GOLD);
    card({ tile: 'burst', x: fbX, y: gF + 1.5, z: fbZ, size: 10, grow: 2.2, life: 0.5, hot: 1, color: GOLD_CORE });
    boom(fbX, gF + 2, fbZ, 18, GOLD);
    shock(fbX, fbZ, 60, 1.6, 0, GOLD_CORE);
    floor('ragged', fbX, fbZ, 30, c.dur - P21, { color: EMBER, hot: 1, grow: 1.2 });
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD_CORE);
      fling(v, fbX - sx * (i ? 0 : 1), fbZ - cz * (i ? 0 : 1), 10 + (i % 3) * 2, 9 + (i % 2) * 3, 0.1);
    });
    light(fbX, gF + 6, fbZ, 20, 80, 2.4, GOLD);
    sound('explosion', fbX, fbZ, 140, 1);
    sound('finisher', fbX, fbZ, 140, 1);
    scorch(fbX, fbZ, 8.8);
  }
  // The way down: a glide in low; the leap off its back; the landing, down on one knee, and up. The phoenix climbs away
  // and burns out into embers.
  if (on(P22)) sound('cast_whoosh', landX, landZ, 130, 1);
  if (on(Q1 - 0.3)) act('Jump_Start', 0.35, true);
  if (on(Q1 + 0.05)) {
    act('Jump_Idle', Q2 - Q1, true);
    sound('dive', px, pz, 110, 0.7);
  }
  if (t > Q1 && t < Q2) embers(px, up(0.4), pz, 2, 2);
  if (t > Q1 + 0.6 && t < Q1 + 1.6) embers(phX, phY, phZ, 8, R);
  if (on(Q2)) {
    act('Jump_Land', 1, true);
    shake(0.6);
    shock(landX, landZ, 9, 0.6, 0, '#c8b090', 'puffRing');
    sparks(landX, gL + 0.2, landZ, 24, 6, { life: 0.8, size: 0.3, color: '#d8c0a0', fadeTo: '#6a5444', gravity: 8, drag: 1 });
    sound('slam', landX, landZ, 110, 0.8);
  }
  if (on(Q2 + 1)) act('Idle', 1, true);

  // Wide beside the dash; on the foe, waiting; the blow; the ring; the leap, the phoenix and the flight, all in one; wide, the caster small
  // beside the ball; the foe's eyes; the caster's; beside the ball as it crosses; behind the foe as it comes; the
  // blast; high above; and wide on the dome.
  if (t < P1) camAt(X(1.5, 6), g0 + 1.4, Z(1.5, 6), lerp(px, fx0, 0.4), gA + 1, lerp(pz, fz0, 0.4), 14, 0.02);
  else if (t < P2) {
    camAt(fx0 + sx * 3 + qx * 1.2, gA + 1.3, fz0 + cz * 3 + qz * 1.2, fx0, gA + 1.1, fz0, 10, 0);
    key(4, '#ffe6c0', 8);
  } else if (t < P4) camAt(aX + qx * 4 - sx * 1, gA + 1.2, aZ + qz * 4 - cz * 1, lerp(aX, fx, 0.5), gA + 1.1, lerp(aZ, fz, 0.5), 12, 0.04);
  else if (t < C1) {
    // From the crouch to the end of the flight it's one shot, never cut: low before the caster, feet and all; drawing
    // back and climbing with the leap, round to their side and above, so the phoenix is seen to come up under them and
    // they're seen to land on its back; still there as it screams; and as it wheels away from the lens, that falls in
    // close behind the rider for the rest of the turn.
    const k = sm(seg(P6 - 0.1, P8));
    const SIDE = 1.9;
    const w = 1.2;
    const u = th - Math.PI + SIDE;
    const past = u < -w ? 0 : u > w ? u : (u + w) ** 2 / (4 * w);
    const b = lerp(-0.3, -SIDE, k) + past; // which way round it the lens is, from ahead of where it began
    const j = sm(seg(C0, C0 + 2.6));
    const d = lerp(lerp(3.6, 18, k), R * 1.9, j) + 3 * Math.sin(Math.PI * j);
    const dX = sx * Math.cos(b) + qx * Math.sin(b);
    const dZ = cz * Math.cos(b) + qz * Math.sin(b);
    const m = sm(seg(P7, P8)); // on the caster, then on the two of them
    const cX = lerp(px, phX, m);
    const cZ = lerp(pz, phZ, m);
    const cY = lerp(up(0.45), phY + R * 0.2, m);
    camAt(
      cX + dX * d,
      lerp(lerp(gA + 0.7, lY + 9, k), phY + R * 1.15, j),
      cZ + dZ * d,
      cX + hdX * R * 2 * j,
      cY,
      cZ + hdZ * R * 2 * j,
      lerp(lerp(6, 18, k), 16, j),
      0.05 * Math.sin(Math.PI * seg(C0, C1)),
    );
    key(4.5, '#ffe6c0', lerp(10, 14, k));
  } else if (t < P12) {
    // Still behind the rider as the flight ends, easing out and round to one side as the ball starts at the beak.
    const k = sm(seg(C1, P12));
    camAt(
      lX - sx * R * lerp(1.9, 1.4, k) + qx * R * 1.8 * k,
      lY + R * lerp(1.15, 0.9, k),
      lZ - cz * R * lerp(1.9, 1.4, k) + qz * R * 1.8 * k,
      lerp(lX + sx * R * 2, mX, k),
      lerp(lY + R * 0.2, mY, k),
      lerp(lZ + cz * R * 2, mZ, k),
      16,
      0,
    );
    key(4, '#ffe6c0', 10);
  } else if (t < P16) {
    // Wide from the side: the phoenix, its rider, the ball growing and burning before it, held until it's loosed.
    const k = seg(P12, P16);
    camAt(px + qx * (17 + 3 * k) + sx * 6, up(1.6), pz + qz * (17 + 3 * k) + cz * 6, lerp(px, mX, 0.5), lerp(up(0.6), mY, 0.5), lerp(pz, mZ, 0.5), 16, 0.03);
    key(3.5, '#ffe6c0', 14);
  } else if (t < P17) camAt(oX + qx * 5 - sx * 3, ground(oX, oZ) + 1.2, oZ + qz * 5 - cz * 3, oX, oY, oZ, 14, 0.05);
  else if (t < P18) {
    camAt(fbX + sx * 3 + qx * 1.5, gF + 1, fbZ + cz * 3 + qz * 1.5, oX, oY, oZ, 14, -0.03);
    key(3, '#ffd0a0', 8);
  } else if (t < P20) {
    const k = sm(seg(P18, P20));
    camAt(fbX + qx * lerp(14, 22, k) + sx * 4, gF + lerp(3, 7, k), fbZ + qz * lerp(14, 22, k) + cz * 4, fbX, gF + lerp(2, 6, k), fbZ, 14, 0.03);
  } else if (home) {
    // One shot, low behind where they'll land and off to the right, the burning hole beyond: the phoenix comes over
    // from behind, they drop off it, and the lens comes in on them as they land.
    const k = sm(seg(Q1 - 0.1, Q2 + 0.5));
    const m = sm(seg(P22 + 0.4, Q1)); // on the two of them, then on the caster
    const cx = landX - sx * lerp(10, 6, k) + qx * lerp(13, 4.5, k);
    const cz2 = landZ - cz * lerp(10, 6, k) + qz * lerp(13, 4.5, k);
    camAt(cx, Math.max(ground(cx, cz2), gL) + lerp(2.6, 1.9, k), cz2, lerp(phX, px, m) + sx * 2.5 * k, lerp(phY, up(0.5), m), lerp(phZ, pz, m) + cz * 2.5 * k, lerp(18, 8, k), 0);
    key(3.5, '#ffe6c0', 14);
  } else if (t < P21 + 0.6) camAt(fbX + sx * 6 + qx * 24, gF + 32, fbZ + cz * 6 + qz * 24, fbX, gF, fbZ, 14, 0); // (from the side the phoenix isn't on)
  else {
    // Wide, and high enough to look down into what's left of the ground as the fire thins.
    const k = sm(seg(P21 + 0.6, P22));
    camAt(fbX + sx * 8 + qx * lerp(46, 34, k), gF + lerp(22, 19, k), fbZ + cz * 8 + qz * lerp(46, 34, k), fbX, gF - 1, fbZ, 14, 0);
  }
}
defineMove('pyrebeast', 'Pyre Beast', pyrebeast, 21.4, 20, 13);
setBlast('pyrebeast', 38);

// ---------------------------------------------------------------------------------------------------------------------
// Hundredfold Palms (arcane).

const PALM = '#4fc4ff';
const PALM_CORE = '#e8fbff';
const HUSH = '#050a14';

/**
 * Hundredfold Palms. Squared up across the field, then in at a rush. One palm, two, four; the foe's head snapping
 * back; eight, low and fast; sixteen, going round them with the hands lit blue; thirty-two, the foe off their feet.
 * A step back; close on the hand, the face, the hand. The last palm goes out with a spiral of force behind it that
 * picks the foe up and drives them away along the ground until they hit and stop.
 */
function hundredpalms() {
  const c = st.c;
  const t = st.t;
  c.color = PALM;
  c.core = PALM_CORE;
  bareHands(); // (fought with the palms: the weapon is put away for it)
  const H1 = 0.25; // in at a rush
  const H2 = 0.75; // the first palm
  const H3 = 1.0; // two, four
  const H4 = 1.75; // the foe's head snaps back
  const H5 = 2.0; // eight
  const H6 = 2.75; // sixteen, going round
  const H7 = 3.75; // thirty-two
  const H8 = 4.75; // a step back
  const H9 = 5.25; // the hand
  const H10 = 5.5; // the face
  const H11 = 5.75; // the hand again
  const H12 = 6.25; // the last palm
  const H13 = 7.2; // driven along the ground
  const H14 = 8.0; // they hit
  const H15 = 8.55; // the final blow, on them where they lie
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz;
  const qz = -sx;
  const g0 = ground(c.px, c.pz);
  const f0 = V(0);
  const fx0 = f0 ? f0.hx : c.ax;
  const fz0 = f0 ? f0.hz : c.az;
  const gF = ground(fx0, fz0);
  const crashX = fx0 + sx * 13;
  const crashZ = fz0 + cz * 13;
  const gC = ground(crashX, crashZ);
  dark(0.4 * seg(0, H1), HUSH);
  if (t > 0.25 && t < c.dur - 0.3) apart();
  slow(t < H13 ? 0.03 : lerp(0.1, 0.5, seg(H13, c.dur)));
  // How far the foe has been driven back, and how high they're lifted.
  const push = 0.3 * seg(H3, H5) + 0.5 * seg(H5, H6) + 0.4 * seg(H7, H8) + 1.2 * easeOut(seg(H8, H8 + 0.25));
  const fx = fx0 + sx * push;
  const fz = fz0 + cz * push;
  const fLift = t < H7 ? 0 : t < H8 ? 0.7 * easeOut(seg(H7, H7 + 0.3)) : 0.7 * (1 - seg(H8, H8 + 0.25));
  const aX = fx0 - sx * 1.15; // squared up to strike
  const aZ = fz0 - cz * 1.15;
  // The caster: a rush in; striking; round the foe; a step back; the last palm.
  if (t < H1) stand(c.px, c.pz, c.yaw);
  else if (t < H2) {
    const k = easeIn(seg(H1, H2 - 0.1));
    stand(lerp(c.px, aX, k), lerp(c.pz, aZ, k), c.yaw);
  } else if (t < H6) stand(aX + sx * push, aZ + cz * push, c.yaw);
  else if (t < H7) {
    const a = Math.atan2(-sx, -cz) + TAU * sm(seg(H6, H7));
    stand(fx + Math.sin(a) * 1.15, fz + Math.cos(a) * 1.15, a + Math.PI);
  } else if (t < H8) stand(fx - sx * 1.15, fz - cz * 1.15, c.yaw);
  else {
    // A step back; then, once they've hit, in after them in a flash for the final blow.
    const b = 0.6 * easeOut(seg(H8, H8 + 0.3));
    const bx = fx0 + sx * 0.6 - sx * (1.15 + b);
    const bz = fz0 + cz * 0.6 - cz * (1.15 + b);
    const k = easeIn(seg(H14 + 0.15, H14 + 0.4));
    stand(lerp(bx, crashX - sx * 1.3, k), lerp(bz, crashZ - cz * 1.3, k), c.yaw);
  }
  const px = st.p.x;
  const pz = st.p.z;
  const g = ground(px, pz);
  // The foe, until the last palm takes them.
  each((v, i) => {
    if (t >= H15) return;
    if (t >= H12 + 0.1) {
      // Driven along the ground, and down where they hit, until the final blow.
      const k = easeOut(seg(H12 + 0.1, H14));
      const x = lerp(fx, crashX, k);
      const z = lerp(fz, crashZ, k);
      const y = ground(x, z) + 0.1 + 0.7 * Math.sin(k * Math.PI);
      if (i === 0) hold(v, x, y, z, true, t < H14 ? 2 : 0);
      else beside(v, x, y, z, 2.4, true, t < H14 ? 2 : 0);
      return;
    }
    if (i === 0) {
      const jolt = t > H3 && t < H8 ? (rnd(Math.floor(t * 24), 3) - 0.5) * 0.12 : 0;
      hold(v, fx + jolt * qx, gF + fLift + (t > H4 && t < H4 + 0.2 ? 0.15 : 0), fz + jolt * qz, false, t > H7 && t < H8 ? 0.5 : 0);
    } else beside(v, fx, gF + fLift * 0.8, fz, 2.4, false, t > H7 && t < H8 ? 0.5 : 0);
  });
  // A palm: a flash of blue where it lands, a hit counted.
  const palm = (k: number, size = 1.4, right = 1) => {
    const hx = fx + qx * 0.2 * right;
    const hz = fz + qz * 0.2 * right;
    const y = gF + fLift + 1 + (rnd(k, 1) - 0.5) * 0.5;
    card({ tile: 'flare', x: hx - sx * 0.3, y, z: hz - cz * 0.3, size, life: 0.12, hot: 1, color: PALM_CORE });
    card({ tile: 'ring', x: hx - sx * 0.3, y, z: hz - cz * 0.3, size: size * 0.5, grow: 2.2, life: 0.18, hot: 1, color: PALM });
    sparks(hx, y, hz, 5, 4, { life: 0.3, size: 0.18, color: PALM_CORE, fadeTo: PALM, gravity: 0, drag: 2 });
    if (f0 && k % 4 === 0) chip(f0, 0.04);
    sound(k % 3 ? 'hit' : 'hit_spell', fx, fz, 90, 0.8);
  };
  if (on(0)) {
    act('Blocking', H1, true);
    sound('cast_light', c.px, c.pz, 80, 1);
  }
  if (on(H1)) {
    act('Running_B', H2 - H1, true);
    lines(1);
    sound('dive', c.px, c.pz, 90, 1);
  }
  if (t > H1 && t < H2) sparks(px, g + 0.3, pz, 3, 2, { life: 0.4, size: 0.2, color: PALM_CORE, fadeTo: PALM, gravity: 0, drag: 1 });
  // One; two, four.
  if (on(H2)) {
    act('Unarmed_Melee_Attack_Punch_A', 0.25, true);
    palm(0, 2.2);
  }
  for (let j = 0; j < 4; j++) {
    if (on(H3 + j * 0.15)) {
      act(j % 2 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', 0.15, true);
      palm(j + 1, 1.8, j % 2 ? 1 : -1);
    }
  }
  if (on(H4)) {
    palm(9, 2.4);
    shake(0.3);
  }
  // Eight, low and fast.
  if (t > H5 && t < H6 - 0.15) beats(H5, H6 - 0.15, 8, (i) => {
    act(i % 2 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', 0.09, true);
    palm(10 + i, 1.5, i % 2 ? 1 : -1);
  });
  // Sixteen, going round them, the hands lit; an afterimage left at each.
  if (t > H6 && t < H7) {
    beats(H6, H7, 16, (i) => {
      act(i % 2 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', 0.07, true);
      palm(20 + i, 1.6, i % 2 ? 1 : -1);
    });
    const a = Math.atan2(-sx, -cz) + TAU * sm(seg(H6, H7));
    for (let j = 0; j < 4; j++) {
      const b = a - (j + 1) * 0.55;
      const ex = fx + Math.sin(b) * 1.15;
      const ez = fz + Math.cos(b) * 1.15;
      propTo(5 + j, 'echo', ex, ground(ex, ez), ez, fx, 0, fz, c.ph, 0.55 - j * 0.12, PALM).h = 1 + (j % 2);
    }
    if (Math.floor(t * 30) % 2 === 0) sparks(px, up(0.6), pz, 3, 2, { life: 0.3, size: 0.16, color: PALM_CORE, fadeTo: PALM, gravity: 0, drag: 2 });
  }
  if (on(H6)) sound('cast_light', fx, fz, 100, 1);
  // Thirty-two, the foe off their feet.
  if (t > H7 && t < H8) {
    beats(H7, H8, 32, (i) => {
      if (i % 2 === 0) act(i % 4 ? 'Unarmed_Melee_Attack_Punch_B' : 'Unarmed_Melee_Attack_Punch_A', 0.06, true);
      palm(40 + i, 1.4, i % 2 ? 1 : -1);
    });
    lines(0.7);
    shake(0.2);
  }
  if (on(H8)) {
    act('Blocking', H12 - H8, true);
    palm(80, 3);
    sound('hit_heavy', fx, fz, 100, 1);
  }
  // The hand, the face, the hand: and a flash.
  if (on(H11 + 0.25)) flash(0.4);
  // The last palm: a spiral of force.
  if (on(H12)) {
    act('Unarmed_Melee_Attack_Punch_B', 0.6, true);
    wham(1.2, PALM_CORE);
    shake(0.7);
    sound('cast_wind', px, pz, 120, 1);
    sound('hit_heavy', fx, fz, 120, 1);
  }
  if (t > H12 && t < H13 + 0.4) {
    const k = seg(H12, H13 + 0.4);
    for (let j = 0; j < 5; j++) {
      const d = 0.6 + j * 1.1 + 6 * easeOut(k);
      const rx = px + sx * d;
      const rz = pz + cz * d;
      const r = 0.8 + j * 0.35 + k;
      ribbon(9 + j, rx, up(0.55), rz, rx + qx * r, up(0.55), rz + qz * r, -5.2, 0.35, (1 - k) * (1 - j * 0.15), j % 2 ? PALM : PALM_CORE, sx, 0, cz);
    }
  }
  if (on(H12 + 0.1)) {
    each((v) => {
      chip(v, 0.2);
      hitFx(vx(v), midY(v), vz(v), 2.4, PALM_CORE);
    });
    card({ tile: 'swirl', x: fx, y: gF + 1, z: fz, size: 6, grow: 1.8, life: 0.5, hot: 1, spin: 8, color: PALM });
  }
  if (t > H12 + 0.2 && t < H14) beats(H12 + 0.2, H14, 10, (i) => {
    const d = 2 + i * 1.4;
    const x = px + sx * d;
    const z = pz + cz * d;
    card({ tile: 'puff', smoke: true, x, y: ground(x, z) + 0.4, z, size: 2.6, grow: 2.2, life: 1.4, vy: 0.8, alpha: 0.6, color: '#b5a58c' });
  });
  if (on(H14)) {
    const gc = ground(crashX, crashZ);
    card({ tile: 'puff', smoke: true, x: crashX, y: gc + 1, z: crashZ, size: 7, grow: 1.8, life: 2, vy: 1, alpha: 0.7, color: '#b5a58c' });
    shock(crashX, crashZ, 14, 0.6, 0, '#d8ccb4', 'puffRing');
    sound('slam', crashX, crashZ, 110, 1);
  }
  // The final blow: in after them, and one palm driven down on them where they lie.
  if (on(H14 + 0.15)) {
    act('Unarmed_Melee_Attack_Punch_B', 0.7, true);
    card({ tile: 'lance', x: lerp(px, crashX, 0.5), y: gC + 1, z: lerp(pz, crashZ, 0.5), size: 0.6, tall: 6, life: 0.25, hot: 1, color: PALM_CORE, rot: Math.PI / 2 });
    sound('cast_wind', crashX, crashZ, 110, 1);
  }
  if (on(H15)) {
    wham(1.1, PALM_CORE);
    shake(1.2);
    crater(crashX, crashZ, 3.5);
    card({ tile: 'swirl', x: crashX, y: gC + 1, z: crashZ, size: 7, grow: 2, life: 0.5, hot: 1, spin: 9, color: PALM });
    card({ tile: 'burst', x: crashX, y: gC + 1, z: crashZ, size: 6, grow: 1.8, life: 0.4, hot: 1, color: PALM_CORE });
    shock(crashX, crashZ, 16, 0.6, 0, PALM_CORE, 'ring');
    sparks(crashX, gC + 1, crashZ, 50, 10, { life: 0.8, size: 0.3, color: PALM_CORE, fadeTo: PALM, gravity: 2, drag: 1.5 });
    each((v) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, PALM_CORE);
      fling(v, crashX - sx * 2, crashZ - cz * 2, 7, 6, 0.1);
    });
    sound('hit_heavy', crashX, crashZ, 130, 1);
    sound('slam', crashX, crashZ, 130, 1);
  }
  if (on(H15 + 0.7)) act('Idle', c.dur - H15, true);

  // Squared up, wide; low behind on the rush; low before the first palm; close beside for two and four; on the foe's
  // face; beside for eight; drawn back, round them, for sixteen; close for thirty-two; behind the caster; the hand,
  // the face, the hand; wide for the last palm; low on the ground as they go; and wide, still, after.
  if (t < H1) camAt(X(-3, 4.5), g0 + 1.6, Z(-3, 4.5), lerp(c.px, fx0, 0.5), gF + 1, lerp(c.pz, fz0, 0.5), 14, 0);
  else if (t < H2) camAt(px - sx * 2.6 + qx * 0.8, g + 0.5, pz - cz * 2.6 + qz * 0.8, fx0, gF + 1, fz0, 18, 0.03);
  else if (t < H3) {
    camAt(fx0 - sx * 0.5 + qx * 2.4, gF + 0.35, fz0 - cz * 0.5 + qz * 2.4, lerp(px, fx, 0.5), gF + 1.1, lerp(pz, fz, 0.5), 12, 0.06);
    key(4, '#e8f4ff', 6);
  } else if (t < H4) {
    camAt(lerp(px, fx, 0.5) + qx * 2.2 - sx * 0.4, gF + 1.2, lerp(pz, fz, 0.5) + qz * 2.2 - cz * 0.4, lerp(px, fx, 0.5), gF + 1.1, lerp(pz, fz, 0.5), 8, -0.03);
    key(4.5, '#e8f4ff', 6);
  } else if (t < H5) {
    camAt(fx + sx * 1.4 - qx * 0.4, gF + 1.6, fz + cz * 1.4 - qz * 0.4, fx, gF + 1.55, fz, 4, 0.05);
    key(5, '#e8f4ff', 5);
  } else if (t < H6) {
    camAt(lerp(px, fx, 0.5) - qx * 3.4, gF + 1, lerp(pz, fz, 0.5) - qz * 3.4, lerp(px, fx, 0.5), gF + 0.9, lerp(pz, fz, 0.5), 10, 0);
    key(4, '#e8f4ff', 8);
  } else if (t < H7) {
    const a = seg(H6, H7) * 1.4;
    camAt(fx + Math.sin(c.yaw + 1.6 + a) * 4.2, gF + 1.3, fz + Math.cos(c.yaw + 1.6 + a) * 4.2, fx, gF + 1, fz, 12, 0.02);
    key(4, '#e8f4ff', 8);
  } else if (t < H8) {
    camAt(lerp(px, fx, 0.5) + qx * 2.4 + sx * 0.6, gF + 0.7, lerp(pz, fz, 0.5) + qz * 2.4 + cz * 0.6, lerp(px, fx, 0.5), gF + 1.3, lerp(pz, fz, 0.5), 10, -0.05);
    key(4.5, '#e8f4ff', 6);
  } else if (t < H9) camAt(px - sx * 1.6 + qx * 0.7, up(0.9), pz - cz * 1.6 + qz * 0.7, fx, gF + 1, fz, 10, 0);
  else if (t < H10) {
    camAt(px + sx * 1.5 + qx * 1, up(0.5), pz + cz * 1.5 + qz * 1, px + sx * 0.4, up(0.5), pz + cz * 0.4, 4, 0.05);
    key(5, '#e8f4ff', 4);
  } else if (t < H11) {
    camAt(px + sx * 1.6 + qx * 0.5, up(0.74), pz + cz * 1.6 + qz * 0.5, px, up(0.72), pz, 3, 0);
    key(5, '#e8f4ff', 4);
  } else if (t < H12) {
    camAt(px + sx * 1.5 - qx * 1, up(0.5), pz + cz * 1.5 - qz * 1, px + sx * 0.4, up(0.5), pz + cz * 0.4, 4, -0.05);
    key(5, '#ffe8c8', 4);
  } else if (t < H13) camAt(px - sx * 2 + qx * 5, g + 2.2, pz - cz * 2 + qz * 5, px + sx * 3, g + 1, pz + cz * 3, 16, 0.02);
  else if (t < H14 + 0.15) camAt(fx0 + sx * 2 + qx * 2, gF + 0.4, fz0 + cz * 2 + qz * 2, crashX, gC + 0.6, crashZ, 16, 0.12);
  else if (t < H15 + 0.3) {
    camAt(crashX + qx * 4.6 - sx * 1.2, gC + 1.2, crashZ + qz * 4.6 - cz * 1.2, crashX - sx * 0.5, gC + 0.9, crashZ - cz * 0.5, 8, 0.05);
    key(4.5, '#e8f4ff', 6);
  } else {
    const k = sm(seg(H15 + 0.3, c.dur));
    camAt(crashX + qx * (3.6 + 2 * k) - sx * (2 + 2 * k), gC + 1 + 1.5 * k, crashZ + qz * (3.6 + 2 * k) - cz * (2 + 2 * k), crashX - sx * 0.6, gC + 0.9, crashZ - cz * 0.6, 14, 0);
    key(4, '#e8f4ff', 8);
  }
}
defineMove('hundredpalms', 'Hundredfold Palms', hundredpalms, 10.0, 14, 9);
