/* The Demon Sword's Blood Eclipse, second telling: the sun is put out, bled into the sword, and given back all at once along
   the line of a single blow. (See moves.ts for how a cut reads; props22.ts for the sky and the blade.) */
import { act, actOn, apart, beats, blaze, bladeTip, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, X, Z } from './cutaway';
import type { CutVictim } from './cutaway';
import { defineMove, gather, hitFx, shock, wham } from './moves';
import { BLOOD, BLOOD_CORE } from './moves7';
import { floor } from './spells';
import { type Beat, flow, type Stance } from './stance';

const DAY = '#fff0dc';

/** How high the sun stands (it's always the way the caster faces), and how far across it is from its middle (radians): as
    great as it has to be for a blade to be seen against it. */
export const SOL = { high: 0.47, wide: 0.15 };

export const EC = {
  up: 0.5, // the sword's pointed at it
  bite: 0.95, // something slides over it
  total: 2.75, // and it's gone
  red: 3.4, // it turns, and starts to run
  fall: 3.8, // down out of the sky
  drink: 4.35, // into the sword
  rise: 5.4, // and up, as a blade as tall as the sky
  swing: 6.95,
  hit: 7.3,
  burst: 8.0, // the light comes back, out of the cut
  open: 8.6, // and out of the sun
  turn: 9.75,
  end: 11.6,
};

const CALM: Partial<Stance> = { drop: 0.06, r: [-0.42, -0.86, 0.12], rt: [-0.3, -0.4, 0.86], edge: 1, l: [0.4, -0.86, 0.1], rf: [-0.36, 0, 0.08], lf: [0.36, 0, -0.08], nod: 0.2 };
const RAISED: Partial<Stance> = { drop: 0.04, lean: -0.14, twist: 0.22, r: [-0.12, 0.9, 0.42], rt: [0, 0.88, 0.48], edge: 1, l: [0.62, -0.62, -0.2], rf: [-0.4, 0, 0.18], lf: [0.42, 0, -0.24], nod: -0.34 };
const LOADED: Partial<Stance> = { drop: 0.3, lean: 0.02, r: [-0.2, 0.84, 0.36], rt: [0, 1, 0.12], edge: 1, l: [0.16, 0.8, 0.4], rf: [-0.52, 0, 0.12], lf: [0.52, 0, -0.12], nod: -0.2 };
const HELD: Partial<Stance> = { drop: 0.12, lean: -0.2, r: [-0.16, 0.93, 0.16], rt: [0, 1, 0], edge: 1, l: [0.12, 0.88, 0.2], rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.34], nod: -0.24 };
const DOWN: Partial<Stance> = { drop: 0.46, lean: 0.62, r: [-0.14, -0.3, 0.92], rt: [0, -0.06, 1], edge: 1, l: [0.12, -0.34, 0.9], rf: [-0.5, 0, 0.62], lf: [0.46, 0, -0.62], nod: -0.3 };
const DONE: Partial<Stance> = { drop: 0.04, twist: -0.12, r: [-0.62, -0.66, 0.16], rt: [-0.5, -0.72, 0.42], edge: 1, l: [0.36, -0.88, 0], rf: [-0.38, 0, 0.12], lf: [0.36, 0, -0.1], nod: 0.06 };
const BODY: Beat[] = [[0, CALM], [0.18, CALM], [EC.up, RAISED], [EC.drink, RAISED], [EC.drink + 0.3, LOADED], [EC.rise - 0.05, LOADED], [EC.rise + 0.2, HELD], [EC.swing, HELD], [EC.hit - 0.04, DOWN], [EC.open + 0.5, DOWN], [EC.turn + 0.35, DONE]];

const embers = (x: number, y: number, z: number, n: number, speed = 2.2) => sparks(x, y, z, n, speed, { life: 1.3, size: 0.26, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -1.6, drag: 1.2 });

/**
 * Blood Eclipse (11.6 s). The caster points the sword at the sun, in broad day, and something black slides over it. The day
 * goes, and the colour with it; those caught turn round to see. When the last of it's covered there's a hush, and a ring of
 * white fire; then the ring turns red and begins to run, down the sky, and it comes down into the sword. All that was in the
 * sun is in there now, and the caster can barely hold it. It goes up from their hands as a blade that stands across the
 * sun, black at the heart like it. They bring it down. For a moment there's nothing but a line on the ground; then the light
 * comes back all at once, out of the cut, and what covered the sun goes to pieces, and the day runs out over the sky from it.
 */
function bloodeclipse() {
  const c = st.c;
  const t = st.t;
  const night = t < EC.total ? sm(seg(EC.bite + 0.35, EC.total)) * 0.9 + 0.1 * seg(EC.total - 0.1, EC.total) : 1;
  const dawn = easeIn(seg(EC.open, EC.open + 0.85));
  const red = sm(seg(EC.red, EC.red + 0.5));
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  if (c.mem[0] === undefined) c.mem[0] = ground(c.px, c.pz);
  const g0 = c.mem[0];
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const D = Math.min(16, Math.max(8, Math.hypot(c.ax - c.px, c.az - c.pz)));
  slow(t < EC.open ? 0.03 : lerp(0.08, 0.95, seg(EC.open, EC.end)));
  if (t > EC.up && t < EC.turn) apart();
  blaze(1);
  dark((t < EC.total - 0.12 ? 0.6 : 0.82) * night * (1 - dawn), t < EC.red ? '#0b0a12' : '#14030a');
  drain(0.75 * sm(seg(EC.total - 0.4, EC.total)) * (1 - 0.7 * red) * (1 - seg(EC.burst, EC.burst + 0.1)));
  stand(c.px, c.pz, c.yaw + Math.PI * sm(seg(EC.turn, EC.turn + 0.4)));
  pose(flow(t, BODY));
  const px = c.px;
  const pz = c.pz;
  if (on(0)) {
    act('Idle', EC.end, true);
    sound('cast_dark', px, pz, 90, 0.8);
  }

  // --- The sun.
  const cracked = t < EC.open ? 0.45 * easeOut(seg(EC.hit, EC.burst)) : lerp(0.45, 1, seg(EC.open, EC.open + 0.22));
  const sky = prop(3, 'totality', px, g0, pz, 0, 1, BLOOD);
  Object.assign(sky, { h: t < EC.open + 0.22 ? 1 - seg(EC.bite, EC.total) : 1, k: night * (1 - seg(EC.open + 0.75, EC.open + 1.1)), m: red, nx: sx, nz: cz, tx: seg(EC.red + 0.1, EC.rise), ty: t < EC.hit ? 0 : cracked, tz: t < EC.open ? -1 : lerp(-0.1, 3.9, dawn) });
  if (on(EC.up - 0.1)) {
    sound('equip', px, pz, 90, 1);
    sound('swing_heavy', px, pz, 90, 0.7);
  }
  if (on(EC.up)) {
    const tip = bladeTip();
    card({ tile: 'flare', x: tip.x, y: tip.y, z: tip.z, size: 1.6, life: 0.35, hot: 1, color: BLOOD_CORE });
    sound('shimmer', px, pz, 100, 0.8);
  }
  if (on(EC.bite)) sound('rumble', px, pz, 150, 0.8);
  if (on(EC.total - 1)) sound('charge', px, pz, 150, 0.8);
  if (on(EC.total)) {
    flash(0.22);
    shake(0.4);
    sound('boom', px, pz, 160, 1);
    shock(px, pz, 26, 1.1, 0, '#c8ccdc', 'puffRing');
  }
  if (on(EC.red)) {
    sound('appear', px, pz, 160, 1);
    sound('rumble', px, pz, 160, 1);
  }

  // --- What comes down out of it.
  const hand = grip();
  const tip = bladeTip();
  if (t > EC.fall && t < EC.rise + 0.12) {
    // (From just under the sun, as it's seen from here.)
    const far = 30;
    const e = SOL.high - SOL.wide;
    const [ux, uy, uz] = [X(far * Math.cos(e)), g0 + 1 + far * Math.sin(e), Z(far * Math.cos(e))];
    const pr = propTo(4, 'sunsword', ux, uy, uz, tip.x, tip.y, tip.z, t < EC.drink ? 0.32 : lerp(0.4, 0.26, seg(EC.drink, EC.rise)), 1 - seg(EC.rise, EC.rise + 0.1), BLOOD);
    Object.assign(pr, { m: 1, h: Math.pow(seg(EC.fall, EC.drink), 1.4), k: 0 });
  }
  if (on(EC.drink)) {
    wham(0.9, BLOOD_CORE);
    shock(px, pz, 12, 0.6, 0, BLOOD, 'shock');
    sound('slam', px, pz, 140, 1);
    sound('cast_fire', px, pz, 140, 1);
  }
  if (t > EC.drink && t < EC.rise) {
    const k = seg(EC.drink, EC.rise);
    shake(0.12 + 0.4 * k);
    card({ tile: 'flare', x: tip.x, y: tip.y, z: tip.z, size: 1.1 + 1.3 * k + 0.3 * Math.sin(t * 40), life: 0.06, hot: 1, color: BLOOD_CORE });
    if (tick(30)) {
      const n = Math.floor(t * 30);
      sparks(tip.x, tip.y, tip.z, 5, 6, { life: 0.55, size: 0.22, color: '#ffffff', fadeTo: BLOOD, gravity: 14, drag: 0.8 });
      const [e, d] = [(rnd(n, 1) - 0.5) * 7, (rnd(n, 2) - 0.5) * 7];
      card({ tile: 'debris', smoke: true, x: X(d, e), y: ground(X(d, e), Z(d, e)) + 0.1, z: Z(d, e), size: 0.15 + 0.3 * rnd(n, 3), life: 0.9, vy: 2.5 + 3 * rnd(n, 4), spin: 5, color: '#2c1c20' });
    }
    beats(EC.drink + 0.1, EC.rise - 0.2, 3, (i) => {
      floor('ragged', px, pz, 2.6 + i * 1.3, EC.hit - t, { grow: 1.5, color: BLOOD, hot: 0.8, rot: i * 2 });
      gather(tip.x, tip.y, tip.z, 5, 14, 0.4, i, BLOOD_CORE);
      sound('cast_fire', px, pz, 120, 0.6);
    });
  }

  // --- The blade: straight up from the hands; then over, and down along the field.
  const LONG = 21;
  const lean = t < EC.swing ? 0.05 * Math.sin(t * 2.6) : lerp(-0.16, Math.PI / 2 + 0.02, Math.pow(seg(EC.swing + 0.04, EC.hit), 2.4));
  const drawn = t < EC.swing ? lerp(0, -0.16, sm(seg(EC.swing - 0.35, EC.swing))) + lean : lean;
  const along = (d: number) => ({ x: hand.x + sx * Math.sin(drawn) * d, y: hand.y + Math.cos(drawn) * d, z: hand.z + cz * Math.sin(drawn) * d });
  if (t > EC.rise && t < EC.burst) {
    const grow = Math.pow(seg(EC.rise, EC.rise + 0.42), 0.6);
    const [a, b] = [along(0.5), along(LONG)];
    if (t < EC.hit + 0.16) {
      const pr = propTo(1, 'sunsword', a.x, a.y, a.z, b.x, b.y, b.z, lerp(0.4, 1.25, easeOut(seg(EC.rise, EC.rise + 0.5))), 1 - seg(EC.hit + 0.06, EC.hit + 0.16), BLOOD);
      Object.assign(pr, { h: grow, k: 1 - easeOut(seg(EC.rise + 0.1, EC.rise + 0.6)), m: 0 });
      const mid = along(4);
      light(mid.x - sx * 2, mid.y, mid.z - cz * 2, 9, 30, 0.08, BLOOD);
    }
    if (t > EC.swing && t < EC.hit + 0.12) {
      const pr = propTo(24, 'wake', a.x, a.y, a.z, b.x, b.y, b.z, 1, 0.9, BLOOD);
      Object.assign(pr, { h: 0.16, m: 0.9, k: t });
    }
    if (t < EC.swing) {
      shake(0.1);
      if (tick(24)) {
        const p = along(LONG * rnd(Math.floor(t * 24), 6) * grow);
        embers(p.x, p.y, p.z, 4, 3);
      }
    }
  }
  if (on(EC.rise)) {
    wham(1.1, BLOOD_CORE);
    flash(0.3);
    shock(px, pz, 20, 0.7, 0, BLOOD, 'shock');
    shock(px, pz, 13, 0.5, 0.06, BLOOD_CORE, 'ring');
    sound('explosion', px, pz, 160, 1);
    sound('portal_open', px, pz, 160, 1);
  }
  if (on(EC.swing)) {
    lines(1);
    sound('dive', px, pz, 160, 1);
    sound('swing_heavy', px, pz, 160, 1);
  }

  // --- The blow: a line, and nothing else. Then all of the sun, out of it.
  const FAR = 28;
  const wall = seg(EC.burst, EC.burst + 0.2) * (1 - sm(seg(EC.open + 0.5, EC.open + 1.2)));
  if (on(EC.hit)) {
    impact(0.12);
    shake(1.2);
    punch(1);
    sound('slam', X(D), Z(D), 170, 1);
    sound('finisher', X(D), Z(D), 170, 1);
    each((v) => chip(v, 0.3));
  }
  if (t > EC.hit && t < EC.open + 1.4) {
    // (Laid just over the ground, the length of it.)
    const go = easeOut(seg(EC.hit, EC.hit + 0.18));
    const n = 7;
    for (let i = 0; i < n; i++) {
      const [d0, d1] = [1.2 + ((FAR - 1.2) * i) / n, 1.2 + ((FAR - 1.2) * (i + 1)) / n];
      if (go * n < i) break;
      const pr = propTo(8 + i, 'sunsword', X(d0), Math.max(ground(X(d0), Z(d0)), g0 - 2) + 0.12, Z(d0), X(d1), Math.max(ground(X(d1), Z(d1)), g0 - 2) + 0.12, Z(d1), 0.09 + 0.1 * wall, 1 - seg(EC.open + 0.6, EC.open + 1.4), BLOOD);
      Object.assign(pr, { m: 1, h: 1, k: 1 });
    }
  }
  if (wall > 0) {
    const n = 3;
    for (let i = 0; i < n; i++) {
      const [d0, d1] = [1 + i * 8.6, 11.2 + i * 8.6];
      const y = Math.min(ground(X(d0), Z(d0)), ground(X(d1), Z(d1))) - 0.3;
      const pr = propTo(16 + i, 'sunsword', X(d0), y, Z(d0), X(d1), y, Z(d1), 13 + 3 * (i % 2), 1, DAY);
      Object.assign(pr, { m: 2, h: wall, k: 0 });
    }
    light(X(D * 0.6, 3), g0 + 4, Z(D * 0.6, 3), 16 * wall, 40, 0.08, '#ffc8a0');
  }
  if (on(EC.burst)) {
    flash(0.5);
    wham(1.4, DAY);
    shake(1.4);
    lines(1);
    sound('explosion', X(D), Z(D), 180, 1);
    sound('boom', X(D), Z(D), 180, 1);
    sound('cast_light', X(D), Z(D), 180, 1);
    for (let i = 0; i < 9; i++) {
      const d = 4.2 + i * 2.75;
      crater(X(d), Z(d), 1.9 + 0.7 * rnd(i, 31));
      crush(X(d), Z(d), 3.4);
      shock(X(d), Z(d), 9, 0.6, i * 0.03, i % 2 ? BLOOD : DAY, 'shock');
      sparks(X(d), g0 + 0.6, Z(d), 16, 13, { life: 1.1, size: 0.34, color: '#ffffff', fadeTo: BLOOD, gravity: 13, drag: 0.7 });
    }
  }
  if (on(EC.open)) {
    flash(0.55);
    shake(1);
    punch(0.8);
    frame(0.05, DAY);
    sound('thunder', px, pz, 180, 1);
    sound('cast_light', px, pz, 180, 1);
  }
  if (t > EC.open && t < EC.open + 1.6) {
    // What covered it, coming down in pieces.
    const far = 34;
    const k = seg(EC.open, EC.open + 1.6);
    const pr = prop(20, 'shards', X(far * Math.cos(SOL.high)), g0 + 1 + far * Math.sin(SOL.high) - 9 * k * k, Z(far * Math.cos(SOL.high)), 7, 1 - easeIn(k), '#1a0408');
    pr.h = easeOut(k) * 0.9;
  }
  if (t > EC.open + 0.3 && tick(20)) {
    const n = Math.floor(t * 20);
    embers(X(2 + 22 * rnd(n, 41), (rnd(n, 42) - 0.5) * 5), g0 + 0.3 + rnd(n, 43), Z(2 + 22 * rnd(n, 41), (rnd(n, 42) - 0.5) * 5), 3, 1.6);
  }

  // --- Those caught.
  each((v: CutVictim, i) => {
    const away = Math.atan2(v.hx - px, v.hz - pz);
    const see = EC.bite + 0.55 + 0.5 * rnd(i, 71);
    const back = EC.rise + 0.15 + 0.3 * rnd(i, 72);
    if (t < EC.burst) {
      // Round to see where the day's gone; round again at what's behind them; and off, or trying to be.
      const run = t > back + 0.4 ? 1.7 * sm(seg(back + 0.4, EC.hit)) : 0;
      hold(v, v.hx + Math.sin(away) * run, v.hy, v.hz + Math.cos(away) * run);
      if (!v.big) {
        const way = t < see ? away + Math.PI : t < back ? c.yaw + (rnd(i, 73) - 0.5) * 0.5 : t < back + 0.4 ? away + Math.PI : away;
        v.u.yaw = way;
        v.look = t > see && t < see + 0.7 ? 0.7 * Math.sin((t - see) * 7 + i) : 0;
      }
      if (on(see)) actOn(v, 'Hit_A', 0.4, true);
      if (on(EC.total + 0.15 + 0.3 * rnd(i, 74))) actOn(v, i % 3 ? 'Blocking' : 'Dodge_Backward', 0.5, true);
      if (on(back)) actOn(v, 'Dodge_Backward', 0.4, true);
      if (on(back + 0.4)) actOn(v, i % 2 ? 'Running_A' : 'Running_B', 0.45, true);
      if (on(EC.hit)) actOn(v, 'Hit_B', 0.6, true);
      return;
    }
    if (on(EC.burst + 0.03)) {
      const s = v.u.def.scale;
      finish(v, 0.7);
      hitFx(v.hx, v.hy + 1.1 * s, v.hz, 3, DAY);
      // (Off to whichever side of the cut they were on.)
      const side = (v.hx - px) * cz - (v.hz - pz) * sx >= 0 ? 1 : -1;
      const d = (v.hx - px) * sx + (v.hz - pz) * cz;
      fling(v, X(d - 1.5, side * -1.5), Z(d - 1.5, side * -1.5), 7 + 3 * rnd(i, 75), 9 + 4 * rnd(i, 76), 0.1);
      if (i < 4) sound(i % 2 ? 'hit_heavy' : 'hit_2', v.hx, v.hz, 140, 0.8);
    }
  });

  // --- The lens.
  if (t < EC.bite + 0.15) {
    // On them, low, from in front: the sword goes up past the lens.
    const k = sm(seg(0, EC.bite + 0.15));
    camAt(X(3.6 - 0.5 * k, -1.8), g0 + 0.7, Z(3.6 - 0.5 * k, -1.8), px, up(0.62 + 0.2 * k), pz, 4, -0.06);
  } else if (t < 2.05) {
    // Over their shoulder, up the sword, at what it's pointing to.
    const k = seg(EC.bite + 0.15, 2.05);
    camAt(X(-4.4 + 0.7 * k, 1.5), g0 + 0.8, Z(-4.4 + 0.7 * k, 1.5), X(10, 0.4), g0 + 5.6, Z(10, 0.4), 2, 0.02);
    key(3 * night, '#ffe8e0', 9);
  } else if (t < EC.total - 0.12) {
    // The faces of those caught, turned up to it, as the light goes off them.
    const k = seg(2.05, EC.total);
    camAt(X(D + 5.4 - 0.5 * k, 1.4 - 0.5 * k), g0 + 1, Z(D + 5.4 - 0.5 * k, 1.4 - 0.5 * k), X(D - 1), g0 + 1.5, Z(D - 1), -4, -0.03);
    key(9 * (1 - 0.75 * k), '#fff0d8', 16);
  } else if (t < EC.fall + 0.1) {
    // The sun, or where it was.
    const k = seg(EC.total - 0.12, EC.fall + 0.1);
    camAt(X(-6 + k, 0), g0 + 0.9, Z(-6 + k, 0), X(4, 0), g0 + 0.9 + (10 - k) * Math.tan(SOL.high - 0.03), Z(4, 0), -20 + 3 * k, 0.03 * k);
  } else if (t < EC.drink) {
    // And down with it to the sword.
    const k = sm(seg(EC.fall + 0.1, EC.drink));
    camAt(X(-5.4 + 0.8 * k, -1.6), g0 + 0.7, Z(-5.4 + 0.8 * k, -1.6), X(5, 0.9), g0 + lerp(5.8, 4.4, k), Z(5, 0.9), 6, 0.04);
    key(4, '#ffb8b0', 9);
  } else if (t < EC.rise) {
    const k = seg(EC.drink, EC.rise);
    camAt(X(3.3 - 0.7 * k, -1.5 - 0.3 * k), g0 + 0.55, Z(3.3 - 0.7 * k, -1.5 - 0.3 * k), px, up(0.95), pz, 6, -0.05 + 0.04 * Math.sin(t * 5));
    key(4.5, '#ffd0c8', 9);
  } else if (t < EC.swing + 0.05) {
    // How tall it is.
    const k = easeOut(seg(EC.rise, EC.rise + 0.5));
    const k2 = seg(EC.rise, EC.swing);
    camAt(X(lerp(-8, -11, k) + 0.8 * k2, -0.35), g0 + 0.7, Z(lerp(-8, -11, k) + 0.8 * k2, -0.35), X(0, -0.35), g0 + lerp(4.6, 7.7, k), Z(0, -0.35), 16, 0.02 - 0.03 * k2);
    key(5, '#ffb0a8', 20);
  } else if (t < EC.hit) {
    // From where it's going to land.
    camAt(X(D + 4, 4.2), g0 + 1, Z(D + 4, 4.2), X(2, 0), g0 + lerp(9.5, 4, easeIn(seg(EC.swing, EC.hit))), Z(2, 0), 18, -0.1);
  } else if (t < EC.burst) {
    // Over it all: a line.
    const k = seg(EC.hit, EC.burst);
    camAt(X(-5 + 0.6 * k, 5), g0 + 7.4, Z(-5 + 0.6 * k, 5), X(9), g0, Z(9), 8, 0.1);
    key(3, '#ffd0c8', 20);
  } else if (t < EC.open) {
    const k = easeOut(seg(EC.burst, EC.open));
    camAt(X(6 - k, -13 - 2 * k), g0 + 2.2, Z(6 - k, -13 - 2 * k), X(11, 0), g0 + 4.2, Z(11, 0), 12, 0.05 * (1 - k));
  } else if (t < EC.turn) {
    // At their back, as the day comes over them.
    const k = easeOut(seg(EC.open, EC.turn));
    camAt(X(-5 - 2.5 * k, 2), g0 + 1 + 0.6 * k, Z(-5 - 2.5 * k, 2), X(8), g0 + lerp(6.4, 5, k), Z(8), 12, 0.02);
    key(3, DAY, 12);
  } else {
    // Their face, and it over their shoulder.
    const k = sm(seg(EC.turn, EC.end));
    camAt(X(-4.1 - 0.6 * k, 1), g0 + 0.9, Z(-4.1 - 0.6 * k, 1), X(1, -0.4), g0 + 2.1, Z(1, -0.4), 8, 0.02);
    key(3.2, DAY, 7);
  }
}
defineMove('bloodeclipse', 'Blood Eclipse', bloodeclipse, EC.end, 20, 8);
