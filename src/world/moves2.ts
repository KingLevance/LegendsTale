/* The special moves of five of the arms: Titans' Applause (the Titan Gauntlets), Heavenfall (Skypiercer), Starbreaker (the Aether
   Cannon), Beginner's Luck (the Apprentice Wand) and Elderwood (the Oak Battle-Staff). See moves.ts for how a move reads,
   and moves8.ts for `stage`, which these are laid out by. */
import { act, actOn, apart, back, bareHands, beats, bolt, camAt, card, chip, clamp01, crater, dark, each, easeIn, easeOut, finish, flash, fling, grip, gripL, ground, GUN_SIDE, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, scorch, seg, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tumble, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage, THROWN, WARY } from './moves8';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
type P3 = { x: number; y: number; z: number };

/** Dust and clods thrown out of the ground at a place. */
export function heave(x: number, z: number, size: number, many: number, dirt = '#7a5636') {
  for (let i = 0; i < many; i++) {
    const a = (i / many) * TAU + rnd(i, size);
    const y = ground(x, z);
    card({ tile: 'smoke', x: x + Math.sin(a) * size * 0.4, y: y + size * 0.12, z: z + Math.cos(a) * size * 0.4, size: size * 0.5, grow: 2.2, life: 1.2, color: dirt, alpha: 0.5, smoke: true, vx: Math.sin(a) * size * 0.7, vz: Math.cos(a) * size * 0.7, vy: 0.8, hot: 0 });
    card({ tile: 'debris', x: x + Math.sin(a) * size * 0.2, y: y + 0.6, z: z + Math.cos(a) * size * 0.2, size: size * (0.12 + 0.12 * rnd(i, 3)), life: 0.9, vx: Math.sin(a) * size, vz: Math.cos(a) * size, vy: size * (0.5 + 0.5 * rnd(i, 4)), spin: 5, rot: a, color: dirt, body: 1, hot: 0 });
  }
}
/** Light running in to a place from `r` all round it. */
export function draw(at: P3, r: number, many: number, salt: number, color: string, life = 0.32) {
  for (let i = 0; i < many; i++) {
    const a = rnd(i, salt) * TAU;
    const b = rnd(i, salt + 1) * 2 - 1;
    const h = Math.sqrt(1 - b * b);
    card({ tile: 'light', x: at.x + Math.sin(a) * h * r, y: at.y + b * r, z: at.z + Math.cos(a) * h * r, size: 0.7, life, hot: 0.8, color, vx: (-Math.sin(a) * h * r) / life, vy: (-b * r) / life, vz: (-Math.cos(a) * h * r) / life, even: true });
  }
}
/** A great blow: everything at once. */
export function felt(k: number) {
  impact(0.09 + 0.05 * k);
  shake(0.9 + 0.6 * k);
  punch(clamp01(0.6 + 0.3 * k));
  lines(clamp01(0.5 + 0.4 * k));
}

// ---------------------------------------------------------------------------------------------------------------------
// Titan Gauntlets: Titans' Applause.

const TA = {
  ring: 0.55, // the fists knocked together
  down: 1.1, // one put through the ground
  rise: 1.42, // up out of it, under them, comes a titan's
  first: 2.1, // the first of the eight
  last: 4.0,
  wide: 4.25, // both drawn wide apart
  clap: 4.95,
  fall: 5.5, // and down
  land: 5.75,
  end: 7.2,
};
const FIRE = '#ff7a1c';
const EMBER = '#ffd27a';
const GUARD: Partial<Stance> = { drop: 0.3, lean: 0.12, twist: -0.25, r: [-0.2, 0.05, 0.55], l: [0.2, 0.1, 0.7], rf: [-0.45, 0, -0.35], lf: [0.4, 0, 0.35] };
const KNOCK: Partial<Stance> = { drop: 0.25, lean: -0.05, r: [0.12, -0.12, 0.66], l: [-0.12, -0.12, 0.66], rf: [-0.5, 0, 0], lf: [0.5, 0, 0], nod: 0.12 };
const APART: Partial<Stance> = { drop: 0.25, lean: -0.15, r: [-0.75, 0, 0.35], l: [0.75, 0, 0.35], rf: [-0.5, 0, 0], lf: [0.5, 0, 0] };
const COCKED: Partial<Stance> = { drop: 0.3, lean: -0.1, twist: -0.7, r: [-0.55, 0.65, -0.25], l: [0.35, 0.1, 0.75], rf: [-0.45, 0, -0.45], lf: [0.4, 0, 0.4], nod: 0.2 };
const THROUGH: Partial<Stance> = { drop: 0.8, lean: 1.05, twist: 0.35, r: [-0.1, -0.85, 0.5], l: [0.5, 0.2, -0.35], rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.45], nod: -0.5 };
const JAB_R: Partial<Stance> = { drop: 0.38, lean: 0.3, hip: 0.3, twist: 0.7, r: [0.1, 0.35, 0.92], l: [0.35, 0, 0.35], rf: [-0.4, 0, -0.4], lf: [0.4, 0, 0.4], nod: -0.35 };
const JAB_L: Partial<Stance> = { drop: 0.38, lean: 0.3, hip: -0.3, twist: -0.7, r: [-0.35, 0, 0.35], l: [-0.1, 0.35, 0.92], rf: [-0.4, 0, -0.4], lf: [0.4, 0, 0.4], nod: -0.35 };
const WIDE: Partial<Stance> = { drop: 0.2, lean: -0.38, r: [-0.98, 0.18, -0.1], l: [0.98, 0.18, -0.1], rf: [-0.6, 0, 0], lf: [0.6, 0, 0], nod: -0.4 };
const CLAPPED: Partial<Stance> = { drop: 0.5, lean: 0.35, r: [0.16, 0.2, 0.95], l: [-0.16, 0.2, 0.95], rf: [-0.6, 0, 0.1], lf: [0.6, 0, -0.1], nod: -0.5 };
const RAISED: Partial<Stance> = { drop: 0.1, lean: -0.3, r: [-0.1, 0.98, 0.1], l: [0.1, 0.98, 0.1], rf: [-0.5, 0, 0.1], lf: [0.5, 0, -0.1], nod: -0.4 };
const HAMMERED: Partial<Stance> = { drop: 0.85, lean: 1, r: [0.05, -0.65, 0.7], l: [-0.05, -0.65, 0.7], rf: [-0.6, 0, 0.1], lf: [0.6, 0, -0.1], nod: -0.55 };
/** Shaking the sting out of a hand. */
const STING = (k: number): Partial<Stance> => ({ drop: 0.06, lean: 0.08, r: [-0.4 + 0.12 * k, -0.35, 0.65], l: [0.35, -0.8, 0.2], rf: [-0.35, 0, 0], lf: [0.35, 0, 0], nod: 0.3, look: -0.4 });

function applause() {
  const { c, t, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = FIRE;
  c.core = EMBER;
  const HIGH = 9.5;
  const AT = Math.max(from, -11); // (where they stand to it)
  const BLOWS = 8;
  dark(t < TA.wide ? 0.42 * sm(seg(0, 0.5)) : t < TA.land ? 0.42 + 0.35 * sm(seg(TA.wide, TA.clap)) : 0.77 * (1 - 0.3 * seg(TA.land, TA.land + 0.1)) * (1 - sm(seg(TA.land + 0.3, TA.end - 0.4))), '#160806');
  if (t < TA.end - 0.06) apart();
  showAll();
  slow(t < TA.land ? 0.03 : lerp(0.3, 0.8, seg(TA.land + 0.2, TA.land + 0.8)));
  if (on(0)) act('Idle', TA.end, true);
  /** When each of the eight lands: quicker and quicker. */
  const when = (i: number) => lerp(TA.first, TA.last, Math.pow(i / (BLOWS - 1), 0.72));

  // ---- The caster, who does with their own two what the titan's do over there.
  const mine: Beat[] = [[0, GUARD], [0.3, APART], [TA.ring, KNOCK], [TA.ring + 0.12, { ...KNOCK, r: [0.02, -0.1, 0.7], l: [-0.02, -0.1, 0.7] }], [0.9, COCKED], [TA.down - 0.08, COCKED], [TA.down, THROUGH], [TA.rise, THROUGH], [TA.rise + 0.2, { ...RAISED, l: [0.4, -0.2, 0.4] }], [TA.first - 0.18, GUARD]];
  for (let i = 0; i < BLOWS; i++) mine.push([when(i) - 0.05, i % 2 ? JAB_L : JAB_R], [when(i) + 0.04, i % 2 ? JAB_L : JAB_R]);
  mine.push([TA.wide + 0.12, WIDE], [TA.clap - 0.07, WIDE], [TA.clap, CLAPPED], [TA.clap + 0.25, CLAPPED], [TA.fall - 0.05, RAISED], [TA.land, HAMMERED], [TA.land + 0.55, HAMMERED], [TA.land + 0.95, STING(0)]);
  for (let i = 0; i < 6; i++) mine.push([TA.land + 1.02 + i * 0.07, STING(i % 2 ? -1 : 1)]);
  pose(flow(t, mine));
  stand(PX(lerp(from, AT, sm(seg(0.55, 0.9)))), PZ(lerp(from, AT, sm(seg(0.55, 0.9)))), c.yaw);
  const p = st.p;

  // ---- The titan's own: up from under; then one to each side of them.
  const press = sm(seg(TA.clap, TA.clap + 0.05));
  if (t >= TA.rise - 0.05 && t < TA.first - 0.1) {
    const h = g0 - 9 + 17 * easeOut(seg(TA.rise - 0.05, TA.rise + 0.2)) - 14 * easeIn(seg(TA.rise + 0.42, TA.first - 0.1));
    propTo(0, 'fist', c.ax, h - 5, c.az, c.ax, h + 5, c.az, 10, 1, FIRE).m = 2;
  }
  for (const s of [-1, 1]) {
    // (The right: the caster's own right side.)
    const born = TA.first - 0.35 + (s > 0 ? 0.15 : 0);
    if (t < born || t > TA.end - 0.4) continue;
    let e = 13;
    let y = HIGH;
    let shove = 0;
    for (let i = 0; i < BLOWS; i++) {
      if ((i % 2 ? 1 : -1) !== s) continue;
      const w = when(i);
      const quick = i > 4 ? 0.12 : 0.17;
      const k = t < w ? easeIn(seg(w - quick, w)) : 1 - sm(seg(w + 0.05, w + quick + 0.12));
      shove = Math.max(shove, k);
      if (k > 0.02) y = HIGH + (rnd(i, 5) - 0.5) * 2.4 * k;
    }
    e = lerp(11, 3.9, shove);
    if (t > TA.last + 0.1) e = lerp(e, 17, sm(seg(TA.last + 0.1, TA.wide + 0.2)));
    if (t > TA.clap - 0.1) e = lerp(17, 3.6, easeIn(seg(TA.clap - 0.1, TA.clap)));
    if (t > TA.fall) y = lerp(HIGH + 3 * sm(seg(TA.clap + 0.25, TA.fall)), 1.6, easeIn(seg(TA.fall, TA.land)));
    else if (t > TA.clap + 0.25) y = HIGH + 3 * sm(seg(TA.clap + 0.25, TA.fall));
    if (t > TA.land) y = 1.6 + 0.1 * Math.sin(t * 3);
    const show = easeOut(seg(born, born + 0.22)) * (1 - seg(TA.end - 0.9, TA.end - 0.4));
    const L = 8.6;
    // (Knuckles to them; and brought down, knuckles to the ground.)
    const tip = sm(seg(TA.fall - 0.1, TA.land));
    const dx = -s * Math.cos(tip * 1.25);
    const dy = -Math.sin(tip * 1.25);
    const fx = PX(0, -s * -e);
    const fz = PZ(0, -s * -e);
    const wx = Math.cos(c.yaw) * dx;
    const wz = -Math.sin(c.yaw) * dx;
    propTo(1 + (s > 0 ? 1 : 0), 'fist', fx - wx * L * 0.5, g0 + y - dy * L * 0.5, fz - wz * L * 0.5, fx + wx * L * 0.5, g0 + y + dy * L * 0.5, fz + wz * L * 0.5, L, show, FIRE).m = 2;
    if (on(born + 0.02)) {
      card({ tile: 'flare', x: fx, y: g0 + y, z: fz, size: 13, life: 0.3, hot: 0.8, color: EMBER });
      sound('appear', fx, fz);
      shake(0.4);
    }
    if (tick(20) && show > 0.5) sparks(fx, g0 + y - 3, fz, 3, 3, { life: 0.8, size: 0.3, color: '#fff0c0', fadeTo: FIRE, gravity: -3, drag: 1 });
  }

  // ---- Those between them.
  const heat = seg(TA.clap, TA.fall);
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', TA.end, true);
    if (t >= TA.land) return;
    v.u.yaw = Math.atan2(p.x - v.hx, p.z - v.hz);
    const a = rnd(i, 20) * TAU;
    const r = (0.8 + 1.7 * rnd(i, 21)) * (v.big ? 0.3 : 1) * lerp(1, 0.4, press);
    const lift = easeOut(seg(TA.rise + 0.06, TA.rise + 0.5));
    if (t < TA.rise + 0.06) hold(v, v.hx, t > TA.down ? 0.4 * Math.abs(Math.sin(t * 24 + i)) * seg(TA.down, TA.rise) : 0, v.hz);
    else {
      // Knocked from one side to the other, and back.
      let side = 0;
      for (let j = 0; j < BLOWS; j++) if (t > when(j)) side = (j % 2 ? -1 : 1) * 2.3 * Math.exp(-(t - when(j)) * 5) * Math.min(1, (t - when(j)) * 18);
      const y = t < TA.clap ? HIGH - 0.8 + 0.7 * Math.sin(t * 2 + i) + (rnd(i, 22) - 0.5) * 2 : t < TA.fall ? HIGH + 3 * sm(seg(TA.clap + 0.25, TA.fall)) - 0.9 : lerp(HIGH + 2, 0.4, easeIn(seg(TA.fall, TA.land)));
      hold(v, lerp(v.hx, c.ax + Math.sin(a) * r, lift) + Math.cos(c.yaw) * side, y * lift, lerp(v.hz, c.az + Math.cos(a) * r, lift) - Math.sin(c.yaw) * side, true, t * (3 + 3 * rnd(i, 23)) + i * 2, v.big ? 0.6 : 1);
    }
    v.stance = flow(t, [[0, WARY], [TA.down, WARY], [TA.down + 0.1, THROWN], [TA.rise + 0.1, THROWN], [TA.rise + 0.25, HUNG]]);
  });

  // ---- What's heard and seen of each blow.
  const hands = grip();
  if (on(TA.ring)) {
    sound('clang_big', p.x, p.z);
    card({ tile: 'flare', x: hands.x, y: hands.y, z: hands.z, size: 4.5, life: 0.25, hot: 1, color: EMBER });
    sparks(hands.x, hands.y, hands.z, 40, 9, { life: 0.6, size: 0.2, color: '#fff0c0', fadeTo: FIRE, gravity: 6 }, true);
    shock(p.x, p.z, 7, 0.4, 0, EMBER);
    shake(0.6);
    punch(0.4);
  }
  if (t > TA.ring && t < TA.land + 0.3 && tick(24)) for (const h of [grip(), gripL()]) card({ book: 'fire', x: h.x, y: h.y + 0.1, z: h.z, size: 0.9, tall: 1.3, grow: 1.3, life: 0.26, color: '#ff9440', hot: 0.4, vy: 1.4 });
  if (on(TA.down)) {
    sound('slam', p.x, p.z);
    sound('rumble', c.ax, c.az);
    felt(0.4);
    heave(PX(AT + 1), PZ(AT + 1), 3.5, 7);
    shock(PX(AT + 1), PZ(AT + 1), 9, 0.4, 0, EMBER);
  }
  // (It runs along under the ground, to them.)
  beats(TA.down + 0.02, TA.rise - 0.02, 6, (i) => {
    const d = lerp(AT + 2, 0, i / 5);
    heave(PX(d), PZ(d), 2 + i * 0.4, 4);
    sparks(PX(d), ground(PX(d), PZ(d)) + 0.2, PZ(d), 9, 5, { life: 0.6, size: 0.24, color: '#fff0c0', fadeTo: FIRE, gravity: 6 });
    shake(0.3 + i * 0.07);
  });
  if (t > TA.down && t < TA.first) {
    const f = prop(3, 'rift', c.ax, 0, c.az, 7, 1 - seg(TA.first - 0.4, TA.first), FIRE);
    f.k = seg(TA.down + 0.1, TA.rise + 0.05);
  }
  if (on(TA.rise)) {
    sound('explosion', c.ax, c.az);
    sound('boom', c.ax, c.az);
    felt(0.8);
    crater(c.ax, c.az, 3.6);
    heave(c.ax, c.az, 8, 12);
    shock(c.ax, c.az, 20, 0.5, 0, EMBER);
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 2.4, FIRE);
    });
  }
  for (let i = 0; i < BLOWS; i++) if (on(when(i))) {
    const s = i % 2 ? 1 : -1;
    const x = PX(0, s * 1.4);
    const z = PZ(0, s * 1.4);
    sound(i % 2 ? 'hit_heavy' : 'slam', c.ax, c.az, 80, 0.9);
    shake(0.55 + 0.06 * i);
    punch(0.35 + 0.05 * i);
    lines(0.35);
    card({ book: 'blast', x, y: g0 + HIGH, z, size: 7, life: 0.4, color: FIRE, hot: 0.6, rot: i });
    card({ tile: 'puffRing', x, y: g0 + HIGH, z, size: 5, grow: 3, life: 0.35, color: EMBER, face: 'yaw', yaw: c.yaw + Math.PI / 2, hot: 0.7 });
    sparks(x, g0 + HIGH, z, 24, 13, { life: 0.6, size: 0.3, color: '#fff0c0', fadeTo: FIRE, gravity: 6, drag: 1 }, true);
    light(x, g0 + HIGH, z, 9, 26, 0.18, FIRE);
    each((v, j) => {
      chip(v, 0.045);
      if ((i + j) % 2) hitFx(vx(v), midY(v), vz(v), 1.8, FIRE);
    });
  }
  if (on(TA.wide)) sound('gather', p.x, p.z);
  if (on(TA.clap - 0.12)) sound('swing_heavy', p.x, p.z);
  if (on(TA.clap)) {
    sound('explosion', c.ax, c.az);
    sound('clang_big', c.ax, c.az);
    sound('slam', c.ax, c.az);
    impact(0.2);
    flash(0.5);
    shake(1.7);
    punch(1);
    lines(1);
    for (const f of [0, 0.07, 0.14]) card({ tile: 'puffRing', x: c.ax, y: g0 + HIGH, z: c.az, size: 8 + f * 40, grow: 4, life: 0.55, delay: f, color: EMBER, face: 'yaw', yaw: c.yaw + Math.PI / 2, hot: 0.7 });
    card({ tile: 'burst', x: c.ax, y: g0 + HIGH, z: c.az, size: 17, grow: 1.6, life: 0.35, hot: 0.9, color: FIRE });
    sparks(c.ax, g0 + HIGH, c.az, 80, 22, { life: 0.9, size: 0.34, color: '#fff0c0', fadeTo: FIRE, gravity: 5, drag: 0.8 }, true);
    shock(c.ax, c.az, 32, 0.6, 0.05, EMBER);
    each((v) => chip(v, 0.12));
  }
  if (t > TA.clap && t < TA.land) {
    // What's between their hands now, and shines out through the fingers.
    const y = g0 + (t < TA.fall ? HIGH + 3 * sm(seg(TA.clap + 0.25, TA.fall)) : lerp(HIGH + 3, 1.6, easeIn(seg(TA.fall, TA.land))));
    prop(4, 'orb', c.ax, y, c.az, 2 + 3.4 * heat, 0.95, FIRE);
    if (tick(15)) {
      const a = rnd(n, 40) * TAU;
      streak(c.ax, y, c.az, c.ax + Math.sin(a) * 11, y + (rnd(n, 41) - 0.5) * 16, c.az + Math.cos(a) * 11, 0.3, 0.16, EMBER);
      light(c.ax, y, c.az, 10, 34, 0.12, FIRE);
      shake(0.3 + 0.4 * heat);
    }
  }
  if (on(TA.fall)) sound('dive', c.ax, c.az);
  if (on(TA.land)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    sound('slam', c.ax, c.az);
    impact(0.2);
    flash(0.5);
    shake(1.9);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 7);
    scorch(c.ax, c.az, 2);
    heave(c.ax, c.az, 11, 14);
    shock(c.ax, c.az, 42, 0.8, 0, EMBER);
    shock(c.ax, c.az, 30, 0.9, 0.1, FIRE);
    for (let i = 0; i < 3; i++) card({ book: 'boom', x: c.ax + (i - 1) * 4, y: g0 + 4 + (i === 1 ? 2 : 0), z: c.az, size: 13 + (i === 1 ? 5 : 0), life: 1, delay: i * 0.05, hot: 0.7, color: '#ffb060' });
    sparks(c.ax, g0 + 1.5, c.az, 90, 21, { life: 1.2, size: 0.36, color: '#fff0c0', fadeTo: FIRE, gravity: 9, drag: 0.5 }, true);
    light(c.ax, g0 + 4, c.az, 14, 60, 0.7, FIRE);
    each((v, i) => {
      finish(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 3, FIRE);
      fling(v, c.ax, c.az, 11 + 4 * rnd(i, 50), 10 + 4 * rnd(i, 51));
    });
  }
  if (t > TA.land + 0.2 && t < TA.end - 0.3 && tick(14)) {
    const a = rnd(n, 60) * TAU;
    const r = 7 * Math.sqrt(rnd(n, 61));
    const x = c.ax + Math.sin(a) * r;
    const z = c.az + Math.cos(a) * r;
    card({ tile: 'smoke', x, y: ground(x, z) + 0.6, z, size: 2.4, grow: 2, life: 1.3, vy: 2, color: '#3a2a24', alpha: 0.4, smoke: true, hot: 0 });
    sparks(x, ground(x, z) + 0.5, z, 2, 1, { life: 1.5, size: 0.16, color: EMBER, fadeTo: FIRE, gravity: -2, drag: 0.6 });
  }

  // ---- The shots.
  if (t < 0.82) {
    const k = sm(seg(0, 0.82));
    const o = eye(from + lerp(3.4, 2.7, k), lerp(-1.1, -0.5, k), 1, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.55), p.z, 2, -0.04);
    key(2.4, '#ffe2c0', 7);
  } else if (t < TA.rise - 0.08) {
    const k = seg(0.82, TA.rise);
    const o = eye(lerp(AT - 1.4, AT + 1, k), lerp(-6.2, -7, k), 1.5, 0.9);
    camAt(o.x, o.y, o.z, PX(lerp(AT + 0.6, -3, sm(k))), g0 + 1, PZ(lerp(AT + 0.6, -3, sm(k))), 8, 0.03);
    key(2.4, '#ffe2c0', 14);
  } else if (t < TA.first - 0.2) {
    // Under it, off to the side: up they go.
    const k = easeOut(seg(TA.rise - 0.08, TA.first - 0.2));
    const o = eye(-10, lerp(12, 14, k), 1.4, 1.1);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(2.5, 7, k), c.az, 14, -0.04);
    key(3, '#ffe2c0', 24);
  } else if (t < when(4) + 0.08) {
    // Over the caster's shoulder: theirs, small, in front; the titan's, over there.
    const k = seg(TA.first - 0.2, when(4));
    const o = eye(AT - lerp(4.2, 3.4, k), lerp(-2.6, 0.4, k), lerp(1.4, 1.1, k), 0.6);
    camAt(o.x, o.y, o.z, PX(0), g0 + 7, PZ(0), 16, 0.03 * Math.sin(t * 3));
    key(3, '#ffe2c0', 12);
  } else if (t < TA.wide - 0.05) {
    // In among them.
    const k = seg(when(4), TA.wide);
    const a = c.yaw + Math.PI + lerp(0.5, 1.3, k);
    camAt(c.ax + Math.sin(a) * 13, g0 + 6.4, c.az + Math.cos(a) * 13, c.ax, g0 + HIGH, c.az, 14, 0.08 * Math.sin(t * 5));
    key(3.4, '#ffe2c0', 24);
  } else if (t < TA.clap - 0.14) {
    // The caster's arms, wide.
    const k = sm(seg(TA.wide - 0.05, TA.clap));
    const o = eye(AT + lerp(4.2, 3.4, k), lerp(0.8, 0.3, k), 0.9, 0.6);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 8, 0.02);
    key(3, '#ffd6a0', 8);
  } else if (t < TA.land + 0.75) {
    const k = sm(seg(TA.clap, TA.fall));
    const d = seg(TA.fall, TA.land);
    const o = eye(AT - lerp(8, 12, k), lerp(-3, -4, k), lerp(4.4, 5.4, k), 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(lerp(HIGH - 1.5, HIGH, k), 3, sm(d)), c.az, 10, -0.02);
    key(3, '#ffe2c0', 26);
  } else {
    const k = sm(seg(TA.land + 0.75, TA.end));
    const o = eye(AT + lerp(3.6, 3, k), lerp(-1.8, -1.2, k), p.y - g0 + 1.1, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.55), p.z, 2, 0.02);
    key(2.6, '#ffe2c0', 7);
  }
}
defineMove('barrage', "Titans' Applause", applause, TA.end, 14, 7);
setBlast('barrage', 21);

// ---------------------------------------------------------------------------------------------------------------------
// Skypiercer: Heavenfall.

const HF = {
  aim: 0.55,
  toss: 0.95, // let go, straight up
  pierce: 1.45, // through the clouds
  come: 2.3, // something comes back out of them
  leap: 2.75,
  perch: 3.5, // the caster on the butt of it
  drive: 3.85,
  land: 4.15,
  bolt: 5.15, // the whole sky, down the length of it
  hop: 5.75,
  down: 6.25,
  end: 7.1,
};
const STORM = '#8f7bff';
const PALE = '#e9e4ff';
const POISED: Partial<Stance> = { drop: 0.35, lean: -0.42, twist: -0.75, r: [-0.45, 0.5, -0.45], l: [0.3, 0.85, 0.4], rf: [-0.4, 0, -0.55], lf: [0.4, 0, 0.45], nod: -0.45 };
const LOOSED: Partial<Stance> = { drop: 0.15, lean: 0.12, twist: 0.6, r: [-0.05, 0.95, 0.3], l: [0.55, -0.3, -0.25], rf: [-0.35, 0, -0.45], lf: [0.4, 0, 0.35], nod: -0.6 };
const WATCHING: Partial<Stance> = { drop: 0.05, lean: -0.12, r: [-0.4, -0.72, 0.15], l: [0.4, -0.75, 0.1], rf: [-0.4, 0, -0.1], lf: [0.4, 0, 0.1], nod: -0.75 };
const CROUCHED: Partial<Stance> = { drop: 0.95, lean: 0.7, r: [-0.3, -0.7, 0.35], l: [0.55, 0.1, -0.35], rf: [-0.28, 0, 0.25], lf: [0.28, 0, -0.2], nod: -0.2 };
const UPWARD: Partial<Stance> = { lean: 0.1, r: [-0.3, 0.9, 0.2], l: [0.55, -0.5, -0.3], rf: [-0.2, -0.95, -0.3], lf: [0.2, -0.45, 0.5], hang: 1, nod: -0.6 };

function heavenfall() {
  const { c, t, PX, PZ, g0, eye, own, from, n, tick } = stage();
  c.color = STORM;
  c.core = PALE;
  bareHands();
  const SKY = 44; // (the clouds)
  const L = 30; // (the great one)
  const DEEP = 5;
  dark(t < HF.land ? 0.72 * sm(seg(HF.pierce - 0.3, HF.come)) + 0.15 * seg(0, 0.4) * (1 - seg(HF.pierce, HF.come)) : 0.72 * (1 - sm(seg(HF.bolt + 0.5, HF.end - 0.3))), '#07071c');
  if (t < HF.end - 0.06) apart();
  showAll();
  slow(t < HF.bolt ? 0.03 : lerp(0.3, 0.8, seg(HF.bolt + 0.2, HF.bolt + 0.8)));
  if (on(0)) act('Idle', HF.end, true);

  // ---- The great lance: out of the hole in the clouds, slowly; then all at once.
  const point = t < HF.drive ? lerp(SKY + 2, SKY - 20, easeOut(seg(HF.come, HF.drive))) : lerp(SKY - 20, -DEEP, easeIn(seg(HF.drive, HF.land)));
  const butt = point + L;
  const shrink = 1 - easeIn(seg(HF.hop, HF.down - 0.1));
  if (t >= HF.come && t < HF.down - 0.1) {
    const w = propTo(0, 'spear', c.ax, g0 + point + L * (1 - 0.672), c.az, c.ax, g0 + point + L, c.az, L, clamp01(shrink * 1.6), STORM);
    // (Its grip is a third of the way up it; hung point down.)
    w.y = g0 + point + L * 0.672;
    w.ty = w.y - L;
    w.h = t * 1.2;
  }

  // ---- The caster.
  pose(flow(t, [[0, { ...WARY }], [HF.aim, POISED], [HF.toss - 0.08, POISED], [HF.toss, LOOSED], [HF.toss + 0.3, LOOSED], [HF.pierce, WATCHING], [HF.leap - 0.18, WATCHING], [HF.leap, { ...CROUCHED, nod: -0.8 }], [HF.leap + 0.1, UPWARD], [HF.perch - 0.12, UPWARD], [HF.perch, CROUCHED], [HF.hop, CROUCHED], [HF.hop + 0.1, { ...UPWARD, nod: 0.2 }], [HF.down - 0.05, { ...UPWARD, r: [-0.5, 0.5, 0.4], nod: 0.3 }], [HF.down, CROUCHED], [HF.down + 0.25, CROUCHED], [HF.end - 0.15, { drop: 0.1, r: [-0.62, -0.15, 0.4], l: [0.4, -0.75, 0.1], rf: [-0.4, 0, 0], lf: [0.4, 0, 0.1] }]]));
  const top = (h: number, x: number, z: number) => g0 + h - ground(x, z);
  if (t < HF.leap) stand(PX(from), PZ(from), c.yaw);
  else if (t < HF.perch) {
    const k = seg(HF.leap, HF.perch);
    const x = PX(lerp(from, -0.1, k));
    const z = PZ(lerp(from, -0.1, k));
    stand(x, z, c.yaw, lerp(0, top(butt, x, z), easeOut(k)) + 4 * Math.sin(Math.PI * k));
    tumble(TAU * sm(clamp01((k - 0.35) / 0.6)));
  } else if (t < HF.hop) stand(c.ax, c.az, c.yaw, top(butt, c.ax, c.az));
  else {
    const k = seg(HF.hop, HF.down);
    const x = PX(lerp(0, -4.5, k));
    const z = PZ(lerp(0, -4.5, k));
    stand(x, z, c.yaw, Math.max(0, lerp(top(L - DEEP, x, z), 0, easeIn(k)) + 3 * Math.sin(Math.PI * k)));
  }
  if (t < HF.leap || t >= HF.perch) tumble(0);
  const p = st.p;

  // ---- The spear itself: in the hand; thrown; in the hand again.
  const hand = grip();
  if (t < HF.toss) {
    const W = glide(t, [[0, 0, 0.6, 0.8], [HF.aim, -0.05, 0.9, 0.42], [HF.toss, 0, 0.94, 0.3]]);
    const w = own(W[0], W[1], W[2]);
    propTo(1, 'spear', hand.x, hand.y, hand.z, hand.x + w.x * 3, hand.y + w.y * 3, hand.z + w.z * 3, 3.1, 1, STORM);
    if (t > 0.2 && tick(16)) {
      const q = own(rnd(n, 1) - 0.5, rnd(n, 2) - 0.3, rnd(n, 3) - 0.5);
      bolt(hand.x + w.x * 1.8, hand.y + w.y * 1.8, hand.z + w.z * 1.8, hand.x + w.x + q.x * 1.6, hand.y + w.y + q.y * 1.6, hand.z + w.z + q.z * 1.6, 0.05, 0.09, PALE);
      light(hand.x, hand.y + 1.5, hand.z, 3 + 2 * rnd(n, 4), 8, 0.08, STORM);
    }
  } else if (t < HF.pierce) {
    const k = easeIn(seg(HF.toss, HF.pierce));
    const x = lerp(hand.x, c.ax, k);
    const z = lerp(hand.z, c.az, k);
    const y = lerp(p.y + 3, g0 + SKY, k);
    propTo(1, 'spear', x, y, z, x, y + 3, z, 3.1 + 2 * k, 1, STORM);
    if (tick(30)) streak(x, y - 5 - 8 * k, z, x, y, z, 0.35, 0.3, PALE);
  } else if (t > HF.down - 0.1) {
    const w = own(0.02, 1, 0.12);
    propTo(1, 'spear', hand.x, hand.y, hand.z, hand.x + w.x * 3, hand.y + w.y * 3, hand.z + w.z * 3, 3.1, seg(HF.down - 0.1, HF.down), STORM);
  }

  // ---- The sky.
  if (t > HF.toss + 0.1 && t < HF.end - 0.2) {
    const gone = 1 - seg(HF.bolt + 0.4, HF.end - 0.3);
    const hole = prop(2, 'skyhole', c.ax, g0 + SKY, c.az, 46, seg(HF.toss + 0.1, HF.pierce) * gone, STORM);
    hole.h = 0.12 * seg(HF.pierce, HF.pierce + 0.2) + 0.45 * easeOut(seg(HF.come - 0.15, HF.drive));
    if (tick(9) && t > HF.pierce && gone > 0.4) {
      const a = rnd(n, 10) * TAU;
      const r = 9 + 16 * rnd(n, 11);
      bolt(c.ax + Math.sin(a) * r, g0 + SKY - 1, c.az + Math.cos(a) * r, c.ax + Math.sin(a + 0.5) * (r - 6), g0 + SKY - 4, c.az + Math.cos(a + 0.5) * (r - 6), 0.35, 0.14, PALE);
      light(c.ax, g0 + SKY - 5, c.az, 6, 60, 0.1, STORM);
      if (n % 3 === 0) sound('thunder', c.ax, c.az, 90, 0.35);
    }
  }
  if (on(HF.toss)) {
    sound('swing_heavy', p.x, p.z);
    sound('dive', p.x, p.z);
    shock(p.x, p.z, 8, 0.4, 0, PALE);
    heave(p.x, p.z, 2.6, 6);
    shake(0.6);
    punch(0.5);
    lines(0.5);
  }
  if (on(HF.pierce)) {
    sound('boom', c.ax, c.az);
    sound('thunder', c.ax, c.az);
    card({ tile: 'puffRing', x: c.ax, y: g0 + SKY - 1, z: c.az, size: 8, grow: 5, life: 0.8, color: PALE, face: 'ground', hot: 0.6 });
    card({ tile: 'flare', x: c.ax, y: g0 + SKY - 2, z: c.az, size: 22, life: 0.35, hot: 1, color: PALE });
    flash(0.15);
    shake(0.5);
  }
  // (And in the quiet, small things lift off the ground.)
  if (t > HF.pierce + 0.2 && t < HF.drive && tick(16)) {
    const a = rnd(n, 15) * TAU;
    const r = 2 + 9 * rnd(n, 16);
    const x = c.ax + Math.sin(a) * r;
    const z = c.az + Math.cos(a) * r;
    sparks(x, ground(x, z) + 0.2, z, 1, 0.4, { life: 1.4, size: 0.2, color: PALE, fadeTo: STORM, gravity: -3, drag: 0.4 });
  }
  if (on(HF.come)) {
    sound('rumble', c.ax, c.az);
    sound('gather', c.ax, c.az);
  }
  if (t > HF.come && t < HF.drive && tick(8)) shake(0.18 + 0.2 * seg(HF.come, HF.drive));
  if (on(HF.leap)) {
    sound('cast_whoosh', p.x, p.z);
    shock(PX(from), PZ(from), 7, 0.35, 0, PALE);
    streak(PX(from), g0 + 0.5, PZ(from), PX(from * 0.6), g0 + 15, PZ(from * 0.6), 0.4, 0.35, PALE);
  }
  if (on(HF.perch)) {
    sound('clang_big', p.x, p.z);
    shake(0.5);
    card({ tile: 'puffRing', x: p.x, y: g0 + butt, z: p.z, size: 2.5, grow: 3, life: 0.4, color: PALE, face: 'ground', hot: 0.7 });
  }
  if (on(HF.drive)) {
    sound('dive', c.ax, c.az);
    sound('swing_heavy', c.ax, c.az);
    lines(1);
  }
  if (t > HF.drive && t < HF.land) lines(0.9);

  // ---- Those under it.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', HF.end, true);
    if (t >= HF.bolt) return;
    if (v.big) {
      hold(v, v.hx, 0, v.hz);
      return;
    }
    const dx = v.hx - c.ax;
    const dz = v.hz - c.az;
    const far = Math.hypot(dx, dz);
    const a = far < 0.3 ? i * 2.4 : Math.atan2(dx, dz);
    // (Thrown back off it as it lands, and held there by what's running through them.)
    const r = lerp(far, Math.max(2.6, Math.min(6.5, far + 1.2)), easeOut(seg(HF.land, HF.land + 0.25)));
    const x = c.ax + Math.sin(a) * r;
    const z = c.az + Math.cos(a) * r;
    const j = t > HF.land + 0.25 ? 0.09 : 0;
    v.u.yaw = t < HF.pierce ? Math.atan2(PX(from) - v.hx, PZ(from) - v.hz) : a + Math.PI;
    hold(v, x + j * Math.sin(t * 61 + i), (t > HF.land ? 1.6 * Math.sin(Math.PI * seg(HF.land, HF.land + 0.3)) + 0.9 * sm(seg(HF.land + 0.2, HF.land + 0.6)) : 0) + 0.15 * Math.sin(t * 3 + i) * seg(HF.land + 0.4, HF.land + 0.6), z + j * Math.cos(t * 53 + i));
    v.stance = flow(t, [[0, WARY], [HF.toss, WARY], [HF.toss + 0.35 + 0.05 * (i % 4), CRANED], [HF.drive, CRANED], [HF.drive + 0.15, FLAT], [HF.land, FLAT], [HF.land + 0.2, HUNG]]);
  });
  const ringed = (k: number, r: number) => {
    const a = k * TAU + 0.4;
    return { x: c.ax + Math.sin(a) * r, z: c.az + Math.cos(a) * r };
  };
  if (on(HF.land)) {
    sound('slam', c.ax, c.az);
    sound('thunder', c.ax, c.az);
    sound('explosion', c.ax, c.az);
    impact(0.16);
    flash(0.4);
    shake(1.7);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 5.5);
    heave(c.ax, c.az, 8, 12);
    shock(c.ax, c.az, 32, 0.6, 0, PALE);
    shock(c.ax, c.az, 22, 0.8, 0.08, STORM);
    for (let i = 0; i < 9; i++) {
      const q = ringed(i / 9, 6 + 6 * rnd(i, 30));
      bolt(c.ax, g0 + 5 + 9 * rnd(i, 31), c.az, q.x, ground(q.x, q.z) + 0.1, q.z, 0.35, 0.3, PALE);
      card({ tile: 'crackle', x: q.x, y: ground(q.x, q.z) + 0.12, z: q.z, size: 3.5, grow: 1.5, life: 0.5, face: 'ground', hot: 1, rot: i });
    }
    each((v) => {
      chip(v, 0.2);
      hitFx(vx(v), midY(v), vz(v), 2.4, STORM);
    });
  }
  // Held: it runs down the haft and out through every one of them.
  beats(HF.land + 0.3, HF.bolt - 0.12, 9, (i) => {
    const h = 3 + 4 * (i % 3);
    each((v, j) => {
      if ((i + j) % 2) return;
      bolt(c.ax, g0 + h, c.az, vx(v), midY(v), vz(v), 0.2, 0.13, PALE);
      card({ tile: 'crackle', x: vx(v), y: midY(v), z: vz(v), size: 2.4, life: 0.14, hot: 1, rot: i, color: PALE });
      chip(v, 0.025);
    });
    light(c.ax, g0 + h, c.az, 7, 26, 0.1, STORM);
    shake(0.35);
    if (i % 3 === 0) sound('cast_lightning', c.ax, c.az, 80, 0.7);
    const q = ringed(rnd(i, 35), 8);
    bolt(c.ax, g0 + 2, c.az, q.x, ground(q.x, q.z), q.z, 0.14, 0.12, PALE);
  });
  if (on(HF.bolt - 0.3)) sound('charge', c.ax, c.az);
  if (t > HF.bolt - 0.35 && t < HF.bolt) dark(0.86, '#050514');
  if (on(HF.bolt)) {
    sound('thunder', c.ax, c.az, 120, 1);
    sound('finisher', c.ax, c.az);
    sound('explosion', c.ax, c.az);
    impact(0.2);
    flash(0.6);
    shake(2);
    punch(1);
    lines(1);
    for (let i = 0; i < 5; i++) bolt(c.ax + (rnd(i, 40) - 0.5) * 9, g0 + SKY, c.az + (rnd(i, 41) - 0.5) * 9, c.ax + (rnd(i, 42) - 0.5) * 1.5, g0 + (i ? 2 : L - DEEP), c.az + (rnd(i, 43) - 0.5) * 1.5, 1.1 - 0.12 * i, 0.4 + 0.06 * i, PALE);
    for (let i = 0; i < 14; i++) {
      const q = ringed(i / 14, 9 + 7 * rnd(i, 44));
      bolt(c.ax, g0 + 1.5, c.az, q.x, ground(q.x, q.z) + 0.1, q.z, 0.4, 0.36, PALE);
      heave(q.x, q.z, 2.4, 3);
    }
    card({ tile: 'column', x: c.ax, y: g0, z: c.az, size: 9, tall: 5, life: 0.5, face: 'stand', hot: 1, color: STORM });
    card({ tile: 'burst', x: c.ax, y: g0 + 2.5, z: c.az, size: 19, grow: 1.6, life: 0.35, hot: 1, color: STORM });
    shock(c.ax, c.az, 46, 0.8, 0, PALE);
    shock(c.ax, c.az, 34, 0.9, 0.1, STORM);
    sparks(c.ax, g0 + 2, c.az, 90, 21, { life: 1.1, size: 0.34, color: '#ffffff', fadeTo: STORM, gravity: 6, drag: 0.6 }, true);
    light(c.ax, g0 + 6, c.az, 16, 70, 0.6, PALE);
    each((v, i) => {
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 3, STORM);
      fling(v, c.ax, c.az, 12 + 4 * rnd(i, 45), 10 + 4 * rnd(i, 46));
    });
  }
  if (t > HF.bolt + 0.1 && t < HF.end - 0.5 && tick(12)) {
    const q = ringed(rnd(n, 50), 2 + 7 * rnd(n, 51));
    bolt(q.x, ground(q.x, q.z) + 0.1, q.z, q.x + (rnd(n, 52) - 0.5) * 3, ground(q.x, q.z) + 1.4 * rnd(n, 53), q.z + (rnd(n, 54) - 0.5) * 3, 0.07, 0.12, PALE);
  }
  if (on(HF.hop)) sound('cast_whoosh', p.x, p.z);
  if (on(HF.down)) {
    sound('slam', p.x, p.z, 50, 0.6);
    shake(0.4);
    heave(p.x, p.z, 2, 5);
    shock(p.x, p.z, 5, 0.3, 0, PALE);
  }

  // ---- The shots.
  if (t < HF.toss - 0.06) {
    const k = sm(seg(0, HF.toss));
    const o = eye(from + lerp(3.4, 2.4, k), lerp(-2.6, -2.9, k), 0.6, 0.45);
    camAt(o.x, o.y, o.z, p.x, up(0.75), p.z, 6, -0.05);
    key(2.6, '#e6e2ff', 7);
  } else if (t < HF.pierce + 0.35) {
    // From down behind them, after it.
    const k = easeOut(seg(HF.toss, HF.pierce));
    const o = eye(from - 4.4, -1.8, 0.7, 0.5);
    camAt(o.x, o.y, o.z, PX(lerp(from, from * 0.45, k)), g0 + lerp(4, 17, k), PZ(lerp(from, from * 0.45, k)), 20, 0.02);
    key(2.2, '#e6e2ff', 10);
  } else if (t < HF.come + 0.05) {
    // Those underneath, looking up.
    const k = seg(HF.pierce + 0.35, HF.come);
    const o = eye(lerp(-5.4, -4.8, k), lerp(3, 2.2, k), 1, 0.7);
    camAt(o.x, o.y, o.z, PX(0.4), g0 + 1.7, PZ(0.4), 4, 0.03);
    key(2.6, '#e6e2ff', 9);
  } else if (t < HF.leap + 0.1) {
    // What they see.
    const k = sm(seg(HF.come, HF.leap));
    const o = eye(-3.6, 1.6, 0.9, 0.7);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(22, 24, k), c.az, 24, 0.06 - 0.05 * k);
    key(1.6, '#e6e2ff', 12);
  } else if (t < HF.drive - 0.02) {
    // Up there with it.
    const k = sm(seg(HF.leap, HF.drive));
    const o = eye(-9, lerp(-24, -15, k), lerp(20, butt + 3.5, k), 4);
    camAt(o.x, o.y, o.z, lerp(p.x, c.ax, 0.3), lerp(up(0.5), g0 + butt - 4, 0.25), lerp(p.z, c.az, 0.3), 10, -0.04);
    key(3, '#e6e2ff', 24);
  } else if (t < HF.land + 0.55) {
    // Off to one side, the whole height of it.
    const o = eye(-12, 27, 7, 3);
    camAt(o.x, o.y, o.z, PX(-1), g0 + lerp(16, 12, easeOut(seg(HF.drive, HF.land))), PZ(-1), 20, 0);
    key(3, '#e6e2ff', 40);
  } else if (t < HF.bolt - 0.06) {
    const k = seg(HF.land + 0.55, HF.bolt);
    const o = eye(lerp(-11, -9.6, k), lerp(-6.5, -4, k), 1.5, 0.9);
    camAt(o.x, o.y, o.z, c.ax, g0 + 4.2, c.az, 14, 0.05);
    key(2.8, '#e6e2ff', 16);
  } else if (t < HF.hop + 0.05) {
    const k = easeOut(seg(HF.bolt, HF.hop));
    const o = eye(lerp(-20, -24, k), lerp(11, 13, k), 5, 2.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + 13, c.az, 20, -0.02);
    key(3, '#e6e2ff', 34);
  } else {
    const k = sm(seg(HF.hop, HF.end));
    const o = eye(lerp(-9.2, -8, k), lerp(-2.8, -2.2, k), ground(PX(-4.5), PZ(-4.5)) - g0 + 0.9, 0.7);
    camAt(o.x, o.y, o.z, PX(-4.4), Math.max(ground(PX(-4.5), PZ(-4.5)) + 1.3, Math.min(up(0.55), g0 + 9)), PZ(-4.4), 6, 0.03);
    key(3, '#e6e2ff', 9);
  }
}
defineMove('heavenfall', 'Heavenfall', heavenfall, HF.end, 20, 7);
setBlast('heavenfall', 23);

// ---------------------------------------------------------------------------------------------------------------------
// Aether Cannon: Starbreaker.

const SB = {
  ring: 0.55, // the first of the rings
  rings: 1.75, // the last
  hush: 2.35,
  fire: 2.75,
  hit: 2.9,
  stop: 4.0, // high over where it hit them, it stops
  burst: 4.6,
  wind: 4.85, // and is felt, here
  rain: 5.55, // what's left of them comes down
  end: 7.1,
};
const GOLD = '#ffce5a';
const AETHER = '#7fc4ff';
/** From behind the one who sent it, them and the star and the ground under it all in the one picture: how far back, how far over, how high up,
 *  and how high it looks. (Bottomless takes over from this very shot.) */
export const BENEATH = { back: 8.7, side: -4.5, high: 3.4, look: 8, fov: 12 };
/** How far over the ground it stops. */
export const STAR_UP = 18.4;

function starbreaker() {
  const { c, t, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = GOLD;
  c.core = '#fff3cf';
  const RINGS = 6;
  dark(t < SB.fire ? 0.8 * sm(seg(0.2, SB.rings)) : 0.8 * (1 - 0.55 * seg(SB.burst, SB.burst + 0.2)) * (1 - sm(seg(SB.rain, SB.end - 0.4))), '#060a1c');
  if (t < SB.end - 0.06) apart();
  showAll();
  slow(t < SB.rain ? 0.03 : lerp(0.35, 0.8, seg(SB.rain + 0.2, SB.rain + 0.7)));
  // Driven back along the ground by it, heels dug in.
  const slid = 4.4 * easeOut(seg(SB.fire, SB.fire + 0.8));
  stand(PX(from - slid), PZ(from - slid), c.yaw);
  const p = st.p;
  if (on(0)) {
    act('2H_Ranged_Aiming', SB.fire, true);
    sound('equip', p.x, p.z);
  }
  if (on(SB.fire)) act('2H_Ranged_Shoot', 0.9, true);
  if (on(SB.wind + 0.9)) act('Idle', SB.end - SB.wind, true);
  const mx = p.x + Math.sin(c.yaw) * 1.3 + Math.cos(c.yaw) * GUN_SIDE;
  const mz = p.z + Math.cos(c.yaw) * 1.3 - Math.sin(c.yaw) * GUN_SIDE;
  const my = up(0.62);
  // (The line it's laid along: over their heads by a little, up into the sky.)
  const way = { x: Math.sin(c.yaw) * 0.955, y: 0.296, z: Math.cos(c.yaw) * 0.955 };
  const low = { x: Math.sin(c.yaw), z: Math.cos(c.yaw) };
  const along = (d: number): P3 => ({ x: mx + low.x * d, y: my + 0.12 * d, z: mz + low.z * d });

  // ---- The barrel it ought to have: ring after ring of it, out ahead, each clanking home and turning.
  for (let i = 0; i < RINGS; i++) {
    const at = lerp(SB.ring, SB.rings, i / (RINGS - 1));
    const q = along(1.2 + i * 0.72);
    const k = back(seg(at, at + 0.2));
    const blown = easeOut(seg(SB.fire + 0.02 * i, SB.fire + 0.5));
    if (t < at || blown >= 1) continue;
    const r = (0.62 + 0.27 * i) * k * (1 + 1.4 * blown);
    const o = prop(i, i % 2 ? 'mandala' : 'cog', q.x + (1 - seg(at, at + 0.2)) * 3 * Math.cos(c.yaw) * (i % 2 ? 1 : -1), q.y, q.z, r, 1 - blown, i % 2 ? AETHER : GOLD);
    o.nx = -way.x;
    o.ny = -0.12;
    o.nz = -way.z;
    const spin = (i % 2 ? -1 : 1) * (0.6 * t + 7 * Math.pow(Math.max(0, t - SB.rings), 2));
    o.m = spin;
    o.k = 1;
    o.h = 0;
    if (on(at + 0.12)) {
      sound(i % 2 ? 'shimmer' : 'clang_big', p.x, p.z, 60, 0.6);
      shake(0.25 + 0.05 * i);
      card({ tile: 'puffRing', x: q.x, y: q.y, z: q.z, size: r * 1.4, grow: 1.9, life: 0.3, color: GOLD, face: 'yaw', yaw: c.yaw, hot: 0.7 });
      sparks(q.x, q.y, q.z, 14, 5, { life: 0.4, size: 0.18, color: '#ffffff', fadeTo: GOLD, gravity: 4 }, true);
    }
  }
  // The stars come down out of the sky into it.
  if (t > 0.7 && t < SB.hush && tick(13)) {
    const a = c.yaw + (rnd(n, 1) - 0.5) * 2.4;
    const q = along(8);
    const x = q.x + Math.sin(a) * (14 + 12 * rnd(n, 2));
    const z = q.z + Math.cos(a) * (14 + 12 * rnd(n, 2));
    const y = g0 + 16 + 12 * rnd(n, 3);
    const s = 0.42;
    card({ tile: 'glint', x, y, z, size: 0.8, life: s, hot: 1, color: n % 3 ? '#fff3cf' : AETHER, vx: (q.x - x) / s, vy: (q.y - y) / s, vz: (q.z - z) / s, even: true });
    streak(x, y, z, lerp(x, q.x, 0.55), lerp(y, q.y, 0.55), lerp(z, q.z, 0.55), 0.09, 0.22, '#fff3cf');
  }
  if (t < SB.fire) {
    const m = along(0.2);
    prop(7, 'orb', m.x, m.y, m.z, 0.18 + 0.4 * sm(seg(SB.ring, SB.hush)) - 0.3 * seg(SB.hush, SB.fire), 1, GOLD);
    if (t < SB.hush && tick(12)) draw(m, 2.4, 3, n, '#fff3cf', 0.24);
    if (tick(10)) light(m.x, m.y, m.z, 1.5 + 2 * seg(SB.ring, SB.hush), 11, 0.12, GOLD);
  }
  if (on(0.3)) sound('charge', p.x, p.z);
  if (on(SB.rings)) sound('gather', p.x, p.z);
  // (The hush: a ring drawn in tight round them.)
  if (t > SB.hush - 0.15 && t < SB.hit) prop(8, 'circle', c.ax, g0 + 0.12, c.az, lerp(15, 5.4, easeOut(seg(SB.hush - 0.15, SB.fire))), seg(SB.hush - 0.15, SB.hush), GOLD);
  if (on(SB.hush)) sound('tap', p.x, p.z);

  // ---- The star, and those on the front of it.
  const run = seg(SB.hit, SB.stop);
  // (Out over the fields, and round and up, till it's right over where it started: what goes up from there comes down there.)
  const flies = (k: number): P3 => {
    const u = lerp(k, easeOut(k), 0.6);
    const d = 15 * Math.sin(Math.PI * u);
    return { x: PX(d), y: g0 + 1.4 + (STAR_UP - 1.4) * sm(u), z: PZ(d) };
  };
  const star: P3 = t < SB.hit ? { x: lerp(mx, c.ax, seg(SB.fire, SB.hit)), y: lerp(my, g0 + 1.4, seg(SB.fire, SB.hit)), z: lerp(mz, c.az, seg(SB.fire, SB.hit)) } : flies(run);
  const size = t < SB.hit ? 1.4 : t < SB.stop ? lerp(1.8, 3.4, run) : lerp(3.4, 0.5, easeIn(seg(SB.stop + 0.1, SB.burst)));
  if (t >= SB.fire && t < SB.burst) {
    const s = prop(9, 'newstar', star.x, star.y, star.z, size, 1, GOLD);
    s.h = 1;
    s.k = 0;
    if (t < SB.stop) {
      const b = t < SB.hit + 0.18 ? { x: mx, y: my, z: mz } : flies(Math.max(0, run - 0.2));
      propTo(10, 'beam', b.x, b.y, b.z, star.x, star.y, star.z, size * 0.45, 0.6 * (1 - 0.6 * run), GOLD);
      if (tick(24)) sparks(star.x, star.y, star.z, 6, 5, { life: 0.9, size: 0.34, color: '#ffffff', fadeTo: n % 2 ? GOLD : AETHER, gravity: 2, drag: 1 });
      lines(0.8 * (1 - run));
    }
    if (tick(15)) light(star.x, star.y, star.z, 11, 40, 0.12, GOLD);
  }
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', SB.end, true);
    if (t >= SB.rain) return;
    const a = (i / Math.max(1, c.victims.length)) * TAU;
    if (t < SB.hit) {
      hold(v, v.hx, 0, v.hz);
      v.u.yaw = Math.atan2(p.x - v.hx, p.z - v.hz);
    } else if (t < SB.burst + 0.06) {
      // Carried off on it; and as it stops, hung about it.
      const turn = t * 2.4;
      const r = lerp(3.1, 4.6, sm(seg(SB.stop - 0.4, SB.stop))) * lerp(1, 0.35, easeIn(seg(SB.stop + 0.15, SB.burst)));
      const f = lerp(2, 0, seg(SB.stop - 0.4, SB.stop));
      const x = star.x + low.x * f + Math.cos(c.yaw) * Math.cos(a + turn) * r;
      const z = star.z + low.z * f - Math.sin(c.yaw) * Math.cos(a + turn) * r;
      const k = sm(seg(SB.hit, SB.hit + 0.18));
      hold(v, lerp(v.hx, x, k), Math.max(0, (star.y + Math.sin(a + turn) * r - 1 - ground(x, z)) * k), lerp(v.hz, z, k), true, t * 7 + i, v.big ? 0.6 : 1);
    } else {
      // Down, each a falling star of their own, back to where all this began.
      const k = seg(SB.burst + 0.06 + 0.03 * (i % 5), SB.rain);
      const r = 1.6 + 5 * rnd(i, 10);
      const tx = c.ax + Math.sin(a) * r;
      const tz = c.az + Math.cos(a) * r;
      const x = lerp(star.x, tx, k);
      const z = lerp(star.z, tz, k);
      hold(v, x, Math.max(0, lerp(star.y - ground(x, z), 0, easeIn(k)) + 2 * Math.sin(Math.PI * k)), z, true, t * 11 + i, v.big ? 0.6 : 1);
      if (tick(30)) {
        card({ tile: 'light', x, y: v.y + 1, z, size: 1.8, life: 0.4, hot: 0.8, color: GOLD });
        sparks(x, v.y + 1, z, 2, 1, { life: 0.6, size: 0.24, color: '#ffffff', fadeTo: GOLD, gravity: 1 });
      }
    }
    v.stance = flow(t, [[0, WARY], [SB.rings, WARY], [SB.hush, THROWN], [SB.hit, THROWN], [SB.hit + 0.1, HUNG]]);
  });

  if (on(SB.fire)) {
    sound('explosion', p.x, p.z);
    sound('boom', p.x, p.z);
    sound('thunder', p.x, p.z, 80, 0.6);
    felt(1);
    flash(0.15);
    const m = along(1);
    card({ book: 'blast', x: m.x, y: m.y, z: m.z, size: 4, life: 0.35, hot: 0.55, color: GOLD });
    for (let i = 0; i < 4; i++) {
      const q = along(1 + i * 2.4);
      card({ tile: 'puffRing', x: q.x, y: q.y, z: q.z, size: 2.5 + i, grow: 3.4, life: 0.4, delay: i * 0.03, color: '#fff3cf', face: 'yaw', yaw: c.yaw, hot: 0.8 });
    }
    light(m.x, m.y, m.z, 7, 30, 0.3, GOLD);
    shock(p.x, p.z, 14, 0.45, 0, '#fff3cf');
  }
  // (The furrows their heels leave.)
  if (t > SB.fire && t < SB.fire + 0.7 && tick(20)) for (const s of [-0.3, 0.3]) {
    const x = p.x + Math.cos(c.yaw) * s;
    const z = p.z - Math.sin(c.yaw) * s;
    card({ tile: 'smoke', x, y: p.y + 0.2, z, size: 0.9, grow: 2.2, life: 0.8, color: '#7a5636', alpha: 0.55, smoke: true, vx: low.x * 2, vz: low.z * 2, vy: 0.8, hot: 0 });
    sparks(x, p.y + 0.1, z, 3, 4, { life: 0.4, size: 0.14, color: '#ffe0a0', fadeTo: '#7a5636', gravity: 9 });
  }
  if (on(SB.hit)) {
    sound('slam', c.ax, c.az);
    sound('hit_heavy', c.ax, c.az);
    felt(0.6);
    crater(c.ax, c.az, 4);
    heave(c.ax, c.az, 5, 9);
    shock(c.ax, c.az, 18, 0.4, 0, GOLD);
    each((v) => {
      chip(v, 0.18);
      hitFx(vx(v), midY(v), vz(v), 2.4, GOLD);
    });
  }
  beats(SB.hit + 0.15, SB.stop, 7, (i) => {
    each((v, j) => {
      chip(v, 0.03);
      if ((i + j) % 2) hitFx(vx(v), midY(v), vz(v), 1.6, GOLD);
    });
    shake(0.3);
    card({ tile: 'puffRing', x: star.x, y: star.y, z: star.z, size: 4, grow: 3, life: 0.5, color: '#fff3cf', face: 'yaw', yaw: c.yaw, hot: 0.6 });
  });
  if (on(SB.stop)) sound('gather', c.ax, c.az);
  if (t > SB.stop && t < SB.burst - 0.08 && tick(20)) draw(star, 9, 6, n, n % 2 ? '#fff3cf' : AETHER, 0.3);
  if (on(SB.burst - 0.1)) dark(0.95, '#02030a');
  if (on(SB.burst)) {
    sound('explosion', star.x, star.z, 140, 1);
    sound('finisher', star.x, star.z, 140, 1);
    impact(0.2);
    flash(0.65);
    shake(1.2);
    each((v) => chip(v, 0.14));
    sparks(star.x, star.y, star.z, 90, 26, { life: 1.6, size: 0.5, color: '#ffffff', fadeTo: GOLD, gravity: 3, drag: 0.7 }, true);
    light(star.x, star.y, star.z, 18, 90, 0.9, '#fff3cf');
  }
  if (t >= SB.burst && t < SB.end - 0.1) {
    const f = prop(11, 'nova', star.x, star.y, star.z, 17, 1 - seg(SB.end - 1, SB.end - 0.1), GOLD);
    f.h = 0.8 * Math.pow(seg(SB.burst, SB.end), 0.45);
    f.nx = 0.3;
    f.ny = 0.9;
    f.nz = 0.3;
  }
  // (And the heart of it, straight down, on whoever was too big to be taken up.)
  if (t > SB.burst + 0.12 && t < SB.rain) {
    const y = lerp(star.y, g0 + 0.6, easeIn(seg(SB.burst + 0.12, SB.rain)));
    propTo(12, 'comet', c.ax, y, c.az, c.ax, g0, c.az, 1.3, 1, GOLD);
    if (tick(24)) sparks(c.ax, y, c.az, 6, 4, { life: 0.7, size: 0.34, color: '#ffffff', fadeTo: GOLD, gravity: 2, drag: 1 });
  }
  if (on(SB.wind)) {
    sound('cast_wind', p.x, p.z);
    sound('rumble', p.x, p.z);
    shake(0.9);
    for (let i = 0; i < 16; i++) {
      const s = (rnd(i, 60) - 0.5) * 16;
      const x = PX(-2, s);
      const z = PZ(-2, s);
      card({ tile: 'smoke', x, y: ground(x, z) + 0.5 + rnd(i, 61) * 1.5, z, size: 2.6, grow: 1.8, life: 0.8, color: '#cdb890', alpha: 0.4, smoke: true, vx: -low.x * 17, vz: -low.z * 17, hot: 0 });
      streak(x, ground(x, z) + 0.6 + 2.6 * rnd(i, 62), z, x - low.x * 7, ground(x, z) + 0.6 + 2.6 * rnd(i, 62), z - low.z * 7, 0.05, 0.3, '#fff3cf');
    }
  }
  if (on(SB.rain)) {
    sound('explosion', c.ax, c.az);
    sound('slam', c.ax, c.az);
    impact(0.12);
    flash(0.3);
    shake(1.6);
    punch(1);
    lines(0.7);
    crater(c.ax, c.az, 7.5);
    heave(c.ax, c.az, 8, 10);
    shock(c.ax, c.az, 34, 0.7, 0, GOLD);
    each((v, i) => {
      finish(v, 0.35);
      hitFx(vx(v), ground(vx(v), vz(v)) + 1, vz(v), 3.4, GOLD);
      card({ book: 'boom', x: vx(v), y: ground(vx(v), vz(v)) + 1.6, z: vz(v), size: 5, life: 0.7, delay: 0.03 * (i % 4), hot: 0.8, color: '#ffd890' });
      sparks(vx(v), ground(vx(v), vz(v)) + 0.5, vz(v), 14, 11, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: GOLD, gravity: 8 }, true);
      fling(v, c.ax, c.az, 6 + 3 * rnd(i, 70), 6 + 3 * rnd(i, 71));
    });
  }
  // The last of it, drifting down over everything.
  if (t > SB.burst + 0.3 && t < SB.end - 0.3 && tick(15)) {
    const x = PX(lerp(-12, 10, rnd(n, 80)), (rnd(n, 81) - 0.5) * 22);
    const z = PZ(lerp(-12, 10, rnd(n, 80)), (rnd(n, 81) - 0.5) * 22);
    sparks(x, g0 + 8 + 5 * rnd(n, 82), z, 1, 0.6, { life: 1.8, size: 0.24, color: '#ffffff', fadeTo: n % 3 ? GOLD : AETHER, gravity: 2.4, drag: 0.7 });
  }
  if (t > SB.fire + 0.4 && t < SB.end - 0.2 && tick(12)) card({ tile: 'smoke', x: mx, y: my, z: mz, size: 0.5, grow: 2.6, life: 1, vy: 1.4, color: '#c8c0b8', alpha: 0.4, smoke: true, hot: 0 });

  // ---- The shots.
  if (t < SB.ring + 0.05) {
    const k = sm(seg(0, SB.ring));
    const o = eye(from + lerp(3.2, 3.6, k), lerp(2.2, 2.6, k), 0.8, 0.5);
    camAt(o.x, o.y, o.z, p.x, up(0.58), p.z, 4, 0.05);
    key(2.6, '#fff0d0', 7);
  } else if (t < SB.hush - 0.05) {
    // Alongside it, back as it builds.
    const k = sm(seg(SB.ring, SB.hush));
    const o = eye(from + lerp(2.6, 4.4, k), lerp(-4.4, -6.8, k), lerp(1.4, 1.1, k), 0.8);
    camAt(o.x, o.y, o.z, PX(from + lerp(1.2, 2.9, k)), my + lerp(0, 0.4, k), PZ(from + lerp(1.2, 2.9, k)), 6, -0.04);
    key(2.6, '#fff0d0', 14);
  } else if (t < SB.fire - 0.02) {
    // Down the bore, from the end that matters.
    const k = seg(SB.hush, SB.fire);
    const q = along(lerp(9.4, 8.4, k));
    camAt(q.x, q.y + 0.1, q.z, mx, my, mz, -6 - 6 * k, 0);
    key(2.4, '#fff0d0', 12);
  } else if (t < SB.hit + 0.12) {
    const o = eye(from - 6 - slid * 0.6, -2.4, 2.4, 1.2);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 1.6, PZ(-1), 10, 0.02);
    key(3, '#fff0d0', 14);
  } else if (t < SB.rain + 0.55) {
    // After it, till it's got away from you; and there it is, over all of them, over you; and down it comes. All the one look.
    const e = seg(SB.stop, SB.burst);
    const f = sm(seg(SB.burst + 0.1, SB.rain));
    const far = eye(from - slid - lerp(lerp(BENEATH.back + 0.8, BENEATH.back, sm(e)), 1.5, f), lerp(BENEATH.side, -5.6, f), lerp(BENEATH.high, 2.6, f), 1.2);
    const u = (t - SB.hit - 0.12) / (SB.stop - SB.hit - 0.12);
    const k = sm(Math.min(1, Math.max(0, (u - 0.3) / 0.7)));
    const d = (star.x - c.ax) * low.x + (star.z - c.az) * low.z;
    const near = { x: PX(d * 0.5 - 11.5, -3), y: Math.max(g0 + 2.4, star.y * 0.55 + g0 * 0.45 + 1.4), z: PZ(d * 0.5 - 11.5, -3) };
    const q = u < 1 ? { x: lerp(near.x, far.x, k), y: lerp(near.y, far.y, k), z: lerp(near.z, far.z, k) } : far;
    camAt(q.x, q.y, q.z, lerp(star.x, PX(-1), k), lerp(star.y, g0 + lerp(BENEATH.look, 3, f), k), lerp(star.z, PZ(-1), k), 12, 0.05 * Math.sin(Math.PI * Math.min(1, u)));
    key(2.6, '#fff0d0', 20);
    // (And some of it on the one who's looking.)
    if (t > SB.stop - 0.25 && t < SB.burst) light(p.x - low.x * 1.4, up(1.5), p.z - low.z * 1.4, 4.5, 8, 0.08, '#ffe2b0');
  } else {
    const k = sm(seg(SB.rain + 0.55, SB.end));
    const o = eye(from - slid + lerp(3.8, 3.1, k), lerp(-1.6, -1, k), 0.95, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, 4, -0.03);
    key(2.8, '#fff0d0', 7);
  }
}
defineMove('starbreaker', 'Starbreaker', starbreaker, SB.end, 24, 6.5);
setBlast('starbreaker', 18);

// ---------------------------------------------------------------------------------------------------------------------
// Apprentice Wand: Beginner's Luck.

const BL = {
  drawn: 0.75, // a circle, carefully
  pop: 0.95, // and out of it: that
  gone: 1.9, // it gets there
  look: 2.05,
  shake1: 2.45,
  shake2: 2.75,
  glow: 3.05,
  kick: 3.5, // off it goes, and them with it
  climb: 5.5,
  stall: 6.0,
  burst: 6.35,
  rain: 6.95,
  seat: 7.0,
  end: 8.3,
};
const SPARK = '#ffe27a';
const HUES = ['#ff7ab8', '#ffe27a', '#7fe3ff', '#b79bff', '#9dff9a', '#ffb05c'];
const EARNEST: Partial<Stance> = { drop: 0.12, lean: 0.18, r: [-0.2, 0.1, 0.85], l: [0.55, -0.45, -0.1], rf: [-0.3, 0, 0.3], lf: [0.3, 0, -0.3], nod: 0.1, rt: [0, 0.35, 0.95] };
const PEER: Partial<Stance> = { drop: 0.06, lean: 0.12, r: [-0.05, 0.12, 0.42], l: [0.35, -0.75, 0.2], rf: [-0.3, 0, 0], lf: [0.3, 0, 0], nod: 0.22, tip: 0.12, rt: [0.3, 0.95, 0.1] };
const RATTLE = (s: number): Partial<Stance> => ({ drop: 0.12, lean: 0.12, r: [-0.4, 0.15 + 0.3 * s, 0.55], l: [0.4, -0.6, 0.2], rf: [-0.35, 0, 0.1], lf: [0.35, 0, -0.1], nod: 0.15, rt: [0, 0.8, 0.6] });
const ALARM: Partial<Stance> = { drop: 0.3, lean: -0.3, r: [0.1, 0.25, 0.85], l: [-0.1, 0.2, 0.85], rf: [-0.4, 0, -0.2], lf: [0.4, 0, 0.35], nod: 0.05, rt: [0, 0.6, 0.8] };
const DRAGGED = (k: number): Partial<Stance> => ({ lean: 0.35, r: [-0.08, 0.96, 0.2], l: [0.08, 0.96, 0.2], rf: [-0.22, -0.9 + 0.25 * k, -0.45 + 0.35 * k], lf: [0.22, -0.9 - 0.2 * k, -0.45 - 0.3 * k], hang: 1, nod: -0.3, rt: [0, 1, 0.2] });
const NOTHING: Partial<Stance> = { lean: 0, r: [-0.35, 0.65, 0.4], l: [0.6, 0.1, 0.3], rf: [-0.25, -0.9, 0.1], lf: [0.25, -0.9, 0.1], hang: 1, nod: 0.45, rt: [0.1, 1, 0.1] };
const WHEE: Partial<Stance> = { lean: -0.45, r: [-0.75, 0.7, 0.1], l: [0.75, 0.75, 0.1], rf: [-0.35, -0.5, 0.75], lf: [0.35, -0.55, 0.7], hang: 1, nod: -0.4 };
const SEATED: Partial<Stance> = { drop: 1, lean: -0.12, r: [-0.45, -0.75, -0.15], l: [0.45, -0.75, -0.15], rf: [-0.35, 0.06, 0.9], lf: [0.35, 0.06, 0.9], nod: 0.1, rt: [-0.2, 0.75, 0.6] };

function beginnersluck() {
  const { c, t, PX, PZ, g0, eye, own, from, n, tick } = stage();
  c.color = SPARK;
  c.core = '#fffbe6';
  dark(t < BL.glow ? 0.12 * sm(seg(0, 0.5)) : 0.12 + 0.5 * sm(seg(BL.glow, BL.kick)) - 0.62 * sm(seg(BL.rain + 0.2, BL.end - 0.4)), '#0d0a24');
  if (t < BL.end - 0.06) apart();
  showAll();
  slow(t < BL.rain ? 0.03 : lerp(0.3, 0.8, seg(BL.rain + 0.2, BL.rain + 0.7)));
  if (on(0)) act('Idle', BL.end, true);

  // ---- The caster: careful, puzzled, sorry.
  const kicks: Beat[] = [];
  for (let i = 0; i < 12; i++) kicks.push([BL.kick + 0.1 + i * 0.16, DRAGGED(i % 2 ? 1 : -1)]);
  pose(flow(t, [
    [0, { ...EARNEST, r: [-0.3, 0.3, 0.7] }], [0.2, { ...EARNEST, r: [-0.05, 0.3, 0.85] }], [0.38, { ...EARNEST, r: [0.1, 0.05, 0.9] }], [0.56, { ...EARNEST, r: [-0.15, -0.15, 0.9] }], [BL.drawn, { ...EARNEST, r: [-0.35, 0.1, 0.8] }], [BL.pop - 0.05, { ...EARNEST, r: [-0.3, 0.15, 0.5] }], [BL.pop, { ...EARNEST, lean: 0.35, r: [-0.1, 0.12, 0.98] }],
    [BL.gone, { ...EARNEST, lean: 0.35, r: [-0.1, 0.12, 0.98] }], [BL.look + 0.15, PEER], [BL.shake1 - 0.1, PEER], [BL.shake1 - 0.03, RATTLE(1)], [BL.shake1 + 0.05, RATTLE(-1)], [BL.shake1 + 0.13, RATTLE(1)], [BL.shake2 - 0.08, RATTLE(-1)], [BL.shake2, RATTLE(1)], [BL.shake2 + 0.08, RATTLE(-1)], [BL.glow, { ...PEER, nod: 0.1 }],
    [BL.glow + 0.14, ALARM], [BL.kick, ALARM], ...kicks, [BL.climb, DRAGGED(0)], [BL.stall - 0.05, DRAGGED(0)], [BL.stall + 0.12, NOTHING], [BL.burst - 0.05, NOTHING], [BL.burst + 0.05, WHEE], [BL.seat - 0.05, WHEE], [BL.seat, { ...SEATED, lean: 0.25 }], [BL.seat + 0.2, SEATED], [BL.end - 0.6, SEATED], [BL.end - 0.4, { ...SEATED, nod: -0.25 }],
  ]));
  // Round and round over their heads, and then straight up.
  const wild = (u: number) => {
    const a = u * 4.2;
    const wide = 7 + 1.5 * Math.sin(u * 5);
    return { d: lerp(from, 0, sm(clamp01(u * 4))) + Math.cos(a) * wide * -sm(clamp01(u * 4)), e: Math.sin(a) * wide * sm(clamp01(u * 4)), h: 1.2 + 4.6 * sm(clamp01(u * 3)) + 1.7 * Math.sin(u * 8.5) * clamp01(u * 3) };
  };
  const span = BL.climb - BL.kick;
  const flight = (at: number) => {
    const u = (at - BL.kick) / span;
    if (u < 1) return wild(Math.max(0, u));
    const w = wild(1);
    const k = seg(BL.climb, BL.stall);
    return { d: lerp(w.d, -4, sm(k)), e: lerp(w.e, 0, sm(k)), h: lerp(w.h, 21, easeOut(k)) };
  };
  if (t < BL.kick) stand(PX(from), PZ(from), c.yaw, 0);
  else if (t < BL.burst) {
    const f = flight(t);
    const q = flight(t + 0.04);
    const x = PX(f.d, f.e);
    const z = PZ(f.d, f.e);
    const yaw = t < BL.climb ? Math.atan2(PX(q.d, q.e) - x, PZ(q.d, q.e) - z) : c.yaw + Math.PI;
    stand(x, z, yaw, g0 + f.h + (t > BL.stall ? 0.15 * Math.sin(t * 8) : 0) - ground(x, z));
    tumble(t < BL.climb ? 0.75 * seg(BL.kick, BL.kick + 0.2) : 0.75 * (1 - seg(BL.climb, BL.climb + 0.2)));
  } else {
    const k = seg(BL.burst, BL.seat);
    const x = PX(lerp(-4, -8, k));
    const z = PZ(lerp(-4, -8, k));
    stand(x, z, c.yaw, Math.max(0, lerp(g0 + 21 - ground(x, z), 0, easeIn(k))));
    tumble(0);
  }
  if (t < BL.kick) tumble(0);
  const p = st.p;
  const hand = grip();
  const reach = own(0, t > BL.kick && t < BL.burst ? 1 : 0.55, t > BL.kick && t < BL.burst ? 0.2 : 0.9);
  const tip = { x: hand.x + reach.x * 0.8, y: hand.y + reach.y * 0.8, z: hand.z + reach.z * 0.8 };

  // ---- The circle; the spark; what comes of it.
  if (t < BL.pop + 0.25) {
    const m = prop(0, 'mandala', PX(from + 1.7), p.y + 1.45, PZ(from + 1.7), 0.85 * (1 + 0.5 * seg(BL.pop, BL.pop + 0.25)), 1 - seg(BL.pop, BL.pop + 0.25), SPARK);
    m.h = 0;
    m.k = seg(0.12, BL.drawn);
    m.m = 0.1 * Math.sin(t * 9);
    m.nx = -Math.sin(c.yaw);
    m.nz = -Math.cos(c.yaw);
    m.ny = 0;
    if (tick(20)) sparks(tip.x, tip.y, tip.z, 1, 0.5, { life: 0.5, size: 0.12, color: '#ffffff', fadeTo: SPARK, gravity: 1 });
  }
  if (on(0.12)) sound('shimmer', p.x, p.z, 40, 0.7);
  if (on(BL.pop)) sound('pickup', p.x, p.z, 40, 0.8);
  if (t > BL.pop && t < BL.gone) {
    // (In no hurry at all.)
    const k = seg(BL.pop, BL.gone);
    const d = lerp(from + 1.7, -1.2, easeOut(k));
    const x = PX(d, 0.35 * Math.sin(k * 9));
    const z = PZ(d, 0.35 * Math.sin(k * 9));
    const y = lerp(p.y + 1.45, ground(x, z) + 0.25, easeIn(k)) + 0.3 * Math.abs(Math.sin(k * 8)) * (1 - k);
    prop(1, 'orb', x, y, z, 0.32 * (1 - 0.4 * k) * (1 + 0.25 * Math.sin(t * 24)), 1, SPARK);
    if (tick(14)) sparks(x, y, z, 1, 0.5, { life: 0.4, size: 0.1, color: '#ffffff', fadeTo: SPARK, gravity: 2 });
  }
  if (on(BL.gone)) {
    sound('poof', c.ax, c.az, 40, 0.8);
    card({ tile: 'puffRing', x: PX(-1.2), y: ground(PX(-1.2), PZ(-1.2)) + 0.3, z: PZ(-1.2), size: 0.6, grow: 2, life: 0.5, color: '#e8e0d0', hot: 0.2 });
    each((v) => tapLight(v));
  }
  if (on(BL.shake1) || on(BL.shake2)) {
    sound('tap', p.x, p.z, 40, 0.8);
    sparks(tip.x, tip.y, tip.z, 4, 2, { life: 0.4, size: 0.12, color: '#ffffff', fadeTo: SPARK, gravity: 6 });
  }
  if (on(BL.glow)) {
    sound('charge', p.x, p.z);
    sound('gather', p.x, p.z);
  }
  if (t > BL.glow && t < BL.kick) {
    const k = seg(BL.glow, BL.kick);
    prop(1, 'orb', tip.x, tip.y, tip.z, 0.14 + 0.26 * easeIn(k), 0.9, HUES[Math.floor(t * 12) % HUES.length]);
    if (tick(20)) draw(tip, 3.4, 4, n, HUES[n % HUES.length], 0.26);
    shake(0.1 + 0.6 * k);
    if (tick(12)) light(tip.x, tip.y, tip.z, 2 + 3 * k, 12, 0.1, HUES[n % HUES.length]);
  }
  if (on(BL.kick)) {
    sound('explosion', p.x, p.z);
    sound('dive', p.x, p.z);
    felt(0.6);
    flash(0.3);
    shock(PX(from), PZ(from), 14, 0.5, 0, SPARK);
    heave(PX(from), PZ(from), 3.4, 7);
    card({ tile: 'burst', x: tip.x, y: tip.y, z: tip.z, size: 7, grow: 1.5, life: 0.3, hot: 0.9, color: HUES[0] });
  }
  /** One star out of it, burst where it lands. */
  const pops = (x: number, y: number, z: number, size: number, i: number) => {
    const col = HUES[i % HUES.length];
    card({ tile: 'star', x, y, z, size: size * 1.5, grow: 1.6, life: 0.28, hot: 0.9, color: col, rot: i });
    card({ tile: 'puffRing', x, y, z, size, grow: 2.6, life: 0.35, color: col, hot: 0.7 });
    sparks(x, y, z, 12, 7 + size, { life: 0.8, size: 0.26, color: '#ffffff', fadeTo: col, gravity: 5, drag: 1 }, true);
    light(x, y + 0.5, z, 5, 12, 0.14, col);
  };
  if (t > BL.kick && t < BL.stall) {
    // A jet of every colour out behind; and stars going everywhere but where they're told.
    const b = own(0, -0.55, -1);
    const j = propTo(1, 'spectrum', p.x, up(0.5), p.z, p.x + b.x * 9, up(0.5) + b.y * 9, p.z + b.z * 9, 1.5, 0.9, SPARK);
    j.h = 1.6;
    prop(2, 'orb', tip.x, tip.y, tip.z, 0.34 + 0.08 * Math.sin(t * 40), 0.85, HUES[n % HUES.length]);
    if (tick(20)) sparks(p.x, up(0.3), p.z, 5, 4, { life: 1, size: 0.26, color: '#ffffff', fadeTo: HUES[n % HUES.length], gravity: 4, drag: 1 });
    if (n % 9 === 0 && tick(30)) sound('cast_whoosh', p.x, p.z, 60, 0.6);
    lines(0.25);
  }
  const SHOTS = 22;
  for (let i = 0; i < SHOTS; i++) {
    const go = lerp(BL.kick + 0.3, BL.climb - 0.1, i / (SHOTS - 1));
    const lands = go + 0.32;
    if (t < go || t > lands + 0.04) continue;
    const v = c.victims.length ? c.victims[i % c.victims.length] : undefined;
    const f = flight(go);
    const x0 = PX(f.d, f.e);
    const z0 = PZ(f.d, f.e);
    const x1 = (v && i % 3 !== 2 ? vx(v) : c.ax) + (rnd(i, 90) - 0.5) * (i % 3 === 2 ? 11 : 1);
    const z1 = (v && i % 3 !== 2 ? vz(v) : c.az) + (rnd(i, 91) - 0.5) * (i % 3 === 2 ? 11 : 1);
    const y1 = ground(x1, z1) + 0.9;
    const k = seg(go, lands);
    const s = propTo(4 + (i % 9), 'fallstar', lerp(x0, x1, k), lerp(g0 + f.h, y1, k) + 3.4 * Math.sin(Math.PI * k), lerp(z0, z1, k), x1, y1, z1, 0.85, 1, HUES[i % HUES.length]);
    s.h = 3.4;
    s.m = t * 9 + i;
    if (on(lands)) {
      pops(x1, y1, z1, 2.4, i);
      scorch(x1, z1, 1);
      shake(0.3);
      if (i % 2) sound('hit_spell', x1, z1, 70, 0.7);
      else sound('boom', x1, z1, 70, 0.4);
      each((w) => {
        if (Math.hypot(vx(w) - x1, vz(w) - z1) < 3.4) chip(w, 0.05);
      });
    }
  }
  if (on(BL.stall)) sound('poof', p.x, p.z, 80, 0.9);
  if (t > BL.stall && t < BL.burst - 0.1 && tick(10)) card({ tile: 'smoke', x: tip.x, y: tip.y, z: tip.z, size: 0.4, grow: 2, life: 0.5, vy: 1.2, color: '#d8d0e0', alpha: 0.6, smoke: true, hot: 0 });
  // And then all the rest of it.
  const sky = { x: PX(-4), y: g0 + 23, z: PZ(-4) };
  if (on(BL.burst)) {
    sound('explosion', sky.x, sky.z, 120, 1);
    sound('shimmer', sky.x, sky.z, 120, 1);
    impact(0.16);
    flash(0.5);
    shake(1.2);
    HUES.forEach((col, i) => {
      const a = (i / HUES.length) * TAU;
      const x = sky.x + Math.sin(a) * 7;
      const z = sky.z + Math.cos(a) * 7;
      card({ tile: 'burst', x, y: sky.y + (i % 2) * 4, z, size: 14, grow: 1.8, life: 0.6, delay: i * 0.03, hot: 0.35, color: col });
      sparks(x, sky.y + (i % 2) * 4, z, 40, 15, { life: 1.6, size: 0.42, color: '#ffffff', fadeTo: col, gravity: 5, drag: 0.8 }, true);
    });
    light(sky.x, sky.y, sky.z, 14, 70, 0.8, '#fff3cf');
  }
  if (t > BL.burst && t < BL.end - 0.2) for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    const w = prop(16 + i, 'willow', sky.x + Math.sin(a) * 5, sky.y + 2 * i, sky.z + Math.cos(a) * 5, 11 + 3 * i, 1 - seg(BL.end - 1, BL.end - 0.2), HUES[i * 2]);
    w.h = Math.min(1, (t - BL.burst - 0.05 * i) / 1.7);
    w.k = 12;
  }
  const LAST = 14;
  for (let i = 0; i < LAST; i++) {
    const at = BL.rain - 0.05 * (i % 3);
    if (t < BL.burst + 0.05 || t > at + 0.04) continue;
    const v = c.victims.length ? c.victims[i % c.victims.length] : undefined;
    const x1 = v && i < c.victims.length * 2 ? v.hx + (rnd(i, 95) - 0.5) : c.ax + (rnd(i, 96) - 0.5) * 14;
    const z1 = v && i < c.victims.length * 2 ? v.hz + (rnd(i, 97) - 0.5) : c.az + (rnd(i, 98) - 0.5) * 14;
    const k = easeIn(seg(BL.burst + 0.05, at));
    const y1 = ground(x1, z1) + 0.6;
    const s = propTo(20 + i, 'fallstar', lerp(sky.x, x1, sm(seg(BL.burst + 0.05, at))), lerp(sky.y, y1, k), lerp(sky.z, z1, sm(seg(BL.burst + 0.05, at))), x1, y1, z1, 1.25, 1, HUES[i % HUES.length]);
    s.h = 6;
    s.m = t * 8 + i;
    if (on(at)) pops(x1, y1, z1, 4.4, i);
  }
  if (on(BL.rain)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.14);
    flash(0.4);
    shake(1.7);
    punch(1);
    lines(0.8);
    crater(c.ax, c.az, 6.5);
    heave(c.ax, c.az, 7, 9);
    HUES.forEach((col, i) => shock(c.ax, c.az, 16 + 5 * i, 0.6, 0.04 * i, col));
    each((v, i) => {
      finish(v, 0.4);
      hitFx(vx(v), midY(v), vz(v), 2.8, HUES[i % HUES.length]);
      fling(v, c.ax, c.az, 8 + 3 * rnd(i, 100), 10 + 3 * rnd(i, 101));
    });
  }
  if (on(BL.seat)) {
    sound('slam', p.x, p.z, 40, 0.5);
    heave(p.x, p.z, 1.6, 6, '#9a8a70');
    shake(0.4);
  }
  if (t > BL.seat + 0.1 && t < BL.end - 0.1 && tick(12)) card({ tile: 'smoke', x: p.x, y: up(0.62), z: p.z, size: 0.45, grow: 2.4, life: 0.9, vy: 1.3, color: '#8a8290', alpha: 0.5, smoke: true, hot: 0 });
  if (on(BL.end - 0.62)) {
    // (One more, for luck.)
    sound('pickup', p.x, p.z, 40, 0.8);
    card({ tile: 'star', x: tip.x, y: tip.y + 0.3, z: tip.z, size: 0.9, grow: 1.7, life: 0.4, hot: 0.9, color: SPARK });
    sparks(tip.x, tip.y + 0.2, tip.z, 8, 2.4, { life: 0.6, size: 0.12, color: '#ffffff', fadeTo: SPARK, gravity: 4 }, true);
  }

  // ---- Those it happens to.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', BL.end, true);
    if (t >= BL.rain) return;
    const toward = Math.atan2(PX(from) - v.hx, PZ(from) - v.hz);
    v.u.yaw = t < BL.kick ? toward : Math.atan2(p.x - v.hx, p.z - v.hz);
    const hopping = t > BL.kick + 0.5 && t < BL.climb + 0.3 ? Math.abs(Math.sin(t * 13 + i * 2)) * 0.55 : 0;
    hold(v, v.hx, hopping, v.hz);
    if (v.big) return;
    // (They watch it come, down at their feet. They look at one another.)
    const other = i % 2 ? 0.9 : -0.9;
    v.stance = flow(t, [[0, WARY], [BL.pop, WARY], [BL.gone - 0.2, { ...WARY, lean: 0.35, nod: 0.6 }], [BL.gone + 0.15, { ...WARY, lean: 0.35, nod: 0.6 }], [BL.look + 0.2, { ...WARY, drop: 0.08, nod: 0, look: other }], [BL.shake2, { ...WARY, drop: 0.08, nod: 0.05, look: other }], [BL.glow + 0.15, { drop: 0.1, nod: -0.05 }], [BL.kick, THROWN], [BL.climb, { ...FLAT, drop: 0.6 }], [BL.stall, CRANED], [BL.burst, CRANED], [BL.rain, FLAT]]);
  });

  // ---- The shots.
  if (t < BL.pop - 0.02) {
    const k = sm(seg(0, BL.pop));
    const o = eye(from + lerp(3.8, 3.4, k), lerp(-1.5, -1.2, k), 1.35, 0.8);
    camAt(o.x, o.y, o.z, PX(from + 0.4), up(0.52), PZ(from + 0.4), 2, 0);
    key(2.4, '#fff2dc', 7);
  } else if (t < BL.gone + 0.12) {
    // From the side, at its own pace.
    const k = seg(BL.pop, BL.gone);
    const d = lerp(from + 2, -1.6, k);
    const o = eye(d - 0.6, 6.4, 1.3, 0.8);
    camAt(o.x, o.y, o.z, PX(d), g0 + 0.95, PZ(d), 2, 0);
    key(2, '#fff2dc', 12);
  } else if (t < BL.look + 0.32) {
    const o = eye(-4.4, -0.9, 1.5, 1);
    camAt(o.x, o.y, o.z, PX(0.4), g0 + 1.15, PZ(0.4), 0, 0);
    key(2.4, '#fff2dc', 9);
  } else if (t < BL.kick) {
    const k = sm(seg(BL.look + 0.32, BL.kick));
    const o = eye(from + lerp(3.2, 2.5, k), lerp(-0.9, -0.6, k), 1.25, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, lerp(0, 6, k), 0.02 * Math.sin(t * 30) * k);
    key(2.4, '#fff2dc', 6);
  } else if (t < BL.kick + 0.75) {
    // (Left behind.)
    const o = eye(from - 5, -4, 1.5, 1);
    camAt(o.x, o.y, o.z, lerp(p.x, c.ax, 0.4), lerp(up(0.5), g0 + 2, 0.4), lerp(p.z, c.az, 0.4), 16, -0.03);
    key(2.6, '#fff2dc', 16);
  } else if (t < BL.kick + 1.35) {
    // With them, just ahead of it.
    const q = own(0.9, 0.35, 1);
    camAt(p.x + q.x * 4.4, up(0.6) + q.y * 3 + 0.4, p.z + q.z * 4.4, p.x, up(0.62), p.z, 14, 0.16 * Math.sin(t * 6));
    key(3, '#fff2dc', 8);
  } else if (t < BL.climb + 0.12) {
    // From among those underneath.
    const o = eye(-10, lerp(4.5, 6, seg(BL.kick + 1.35, BL.climb)), 1.5, 1);
    camAt(o.x, o.y, o.z, lerp(p.x, c.ax, 0.5), lerp(up(0.5), g0 + 2.4, 0.5), lerp(p.z, c.az, 0.5), 16, 0.03);
    key(2.8, '#fff2dc', 24);
  } else if (t < BL.burst + 0.04) {
    // Up there: oh.
    const o = own(0.35, 0, 1);
    camAt(p.x + o.x * 4, up(0.6) - 0.3, p.z + o.z * 4, p.x, up(0.6), p.z, 4, 0);
    key(3, '#fff2dc', 7);
  } else if (t < BL.rain + 0.42) {
    // All of it, from the ground.
    const k = sm(seg(BL.burst + 0.15, BL.rain));
    const o = eye(lerp(-25, -20, k), lerp(3, 2.4, k), 3, 1.6);
    camAt(o.x, o.y, o.z, PX(-3), g0 + lerp(16.5, 5, k), PZ(-3), 20, 0);
    key(2.6, '#fff2dc', 34);
  } else {
    const k = sm(seg(BL.rain + 0.42, BL.end));
    const o = eye(-8 + lerp(4.4, 3.6, k), lerp(-1.4, -0.9, k), p.y - g0 + 0.85, 0.6);
    camAt(o.x, o.y, o.z, p.x, up(0.42), p.z, 2, 0);
    key(2.8, '#fff2dc', 7);
  }
}
/** (The spark itself: it does no more than that.) */
function tapLight(v: Parameters<typeof chip>[0]) {
  chip(v, 0.002);
}
defineMove('beginnersluck', "Beginner's Luck", beginnersluck, BL.end, 16, 7);
setBlast('beginnersluck', 21);

// ---------------------------------------------------------------------------------------------------------------------
// Oak Battle-Staff: Elderwood.

const EW = {
  plant: 0.55, // the staff put down in the ground
  run: 0.7, // roots
  catch: 1.3, // and they have them
  sprout: 1.55,
  grown: 3.0,
  rest: 3.75, // (it's quiet, under it)
  tap: 4.05, // the staff put down again
  gold: 4.75, // all of it
  let: 4.95, // let go
  last: 6.1, // and what's left of the light, out of it all at once
  end: 7.7,
};
const SAP = '#b8f06a';
const LEAF = '#ffd766';
const OVERHEAD: Partial<Stance> = { drop: 0.05, lean: -0.22, r: [-0.12, 0.85, 0.35], l: [0.18, 0.7, 0.4], rf: [-0.4, 0, -0.1], lf: [0.4, 0, 0.15], nod: 0.05, rt: [0, 1, 0.05] };
const PLANTED: Partial<Stance> = { drop: 0.55, lean: 0.35, r: [-0.05, 0.02, 0.72], l: [0.08, -0.2, 0.75], rf: [-0.5, 0, -0.1], lf: [0.5, 0, 0.2], nod: 0.35, rt: [0, 1, 0.04] };
const GAZING: Partial<Stance> = { drop: 0.08, lean: -0.05, r: [-0.12, 0.05, 0.72], l: [0.4, -0.75, 0.1], rf: [-0.38, 0, 0], lf: [0.38, 0, 0.1], nod: -0.5, rt: [0, 1, 0.04] };
const LIFTED: Partial<Stance> = { drop: 0.04, lean: -0.1, r: [-0.12, 0.5, 0.62], l: [0.4, -0.7, 0.15], rf: [-0.38, 0, 0], lf: [0.38, 0, 0.1], nod: 0, rt: [0, 1, 0.04] };
const ROOTED: Partial<Stance> = { lean: 0.1, r: [-0.4, -0.75, 0.2], l: [0.4, -0.75, 0.2], rf: [-0.1, -0.95, 0], lf: [0.1, -0.95, 0], hang: 1, nod: 0.25 };

function elderwood() {
  const { c, t, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = SAP;
  c.core = '#f6ffd8';
  const AT = Math.max(from, -8.5);
  const TALL = 24;
  dark(t < EW.gold ? 0.28 * sm(seg(0, 0.6)) : 0.28 + 0.34 * seg(EW.gold, EW.last) - 0.62 * sm(seg(EW.last + 0.4, EW.end - 0.3)), '#0a1408');
  if (t < EW.end - 0.06) apart();
  showAll();
  slow(t < EW.last ? 0.03 : lerp(0.3, 0.8, seg(EW.last + 0.2, EW.last + 0.8)));
  if (on(0)) act('Idle', EW.end, true);
  pose(flow(t, [[0, { ...GAZING, nod: 0 }], [0.3, OVERHEAD], [EW.plant - 0.1, OVERHEAD], [EW.plant, PLANTED], [EW.catch, PLANTED], [EW.sprout + 0.4, { ...PLANTED, nod: -0.4 }], [EW.sprout + 0.9, GAZING], [EW.rest, GAZING], [EW.tap - 0.12, LIFTED], [EW.tap, { ...PLANTED, drop: 0.2, lean: 0.12, nod: 0.1 }], [EW.tap + 0.3, { ...GAZING, nod: -0.35 }], [EW.last - 0.05, { ...GAZING, nod: -0.35 }], [EW.last + 0.1, { ...GAZING, drop: 0.25, lean: 0.15, nod: 0.1 }], [EW.last + 0.8, { ...GAZING, nod: -0.2 }]]));
  stand(PX(lerp(from, AT, sm(seg(0.05, 0.4)))), PZ(lerp(from, AT, sm(seg(0.05, 0.4)))), c.yaw);
  const p = st.p;
  const foot = { x: PX(AT + 0.75), z: PZ(AT + 0.75) };

  // ---- The tree.
  const grown = 0.04 + 0.96 * easeOut(seg(EW.sprout, EW.grown));
  const gold = sm(seg(EW.tap + 0.15, EW.gold));
  const bare = seg(EW.let, EW.last - 0.1);
  const base = Math.min(g0, ground(c.ax, c.az)) - 0.3;
  if (t >= EW.sprout && t < EW.last + 0.3) {
    const o = prop(0, 'oak', c.ax, base, c.az, TALL * (1 + 0.02 * Math.sin(t * 1.3)), 1 - seg(EW.last, EW.last + 0.3), t < EW.tap ? SAP : LEAF);
    o.h = grown;
    o.k = gold;
    o.m = bare;
    o.nx = t > EW.tap ? 1.1 * easeOut(seg(EW.tap, EW.gold)) : 0;
    o.ny = c.yaw + 0.4;
  }
  // ---- Its roots: from the staff, to it, and under everyone.
  const wilt = 1 - seg(EW.last, EW.last + 0.35);
  const lay = (x: number, z: number) => ground(x, z) + 0.05;
  for (let i = 0; i < 4; i++) {
    const s = (i - 1.5) * 1.5;
    const x = PX(-0.4, s);
    const z = PZ(-0.4, s);
    const r = propTo(1 + i, 'root', foot.x, lay(foot.x, foot.z) - 0.1, foot.z, x, lay(x, z), z, 0.34, wilt, SAP);
    r.h = easeOut(seg(EW.run + 0.04 * i, EW.catch));
    r.k = 0.35;
    r.m = i;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3;
    const R = 7 + 3 * rnd(i, 10);
    const x = c.ax + Math.sin(a) * R;
    const z = c.az + Math.cos(a) * R;
    if (t < EW.sprout) break;
    const r = propTo(5 + i, 'root', c.ax + Math.sin(a) * 0.8, base + 1.5 * grown, c.az + Math.cos(a) * 0.8, x, lay(x, z) - 0.2, z, 0.95 * grown, wilt, SAP);
    r.h = easeOut(seg(EW.sprout + 0.1, EW.sprout + 0.9));
    r.k = 0.5;
    r.m = i + 3;
  }

  // ---- Those it has: round the ankles, then up among its boughs.
  const boughs = (i: number) => {
    const a = i * 2.4 + 0.9 + c.yaw;
    const r = 5.2 + 1.2 * rnd(i, 12);
    return { x: c.ax + Math.sin(a) * r, z: c.az + Math.cos(a) * r, h: TALL * 0.3 + (i % 3) * 1.4 };
  };
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', EW.end, true);
    if (t >= EW.last) return;
    const q = boughs(i);
    const k = sm(seg(EW.sprout + 0.25, EW.grown - 0.2));
    if (v.big) hold(v, v.hx, 0, v.hz);
    else {
      const x = lerp(v.hx, q.x, k);
      const z = lerp(v.hz, q.z, k);
      const struck = t > EW.let ? 0.25 * Math.sin(t * 40 + i) : 0;
      hold(v, x + struck, lerp(t > EW.catch ? 0.35 : 0, base + q.h - ground(x, z), k) + 0.2 * Math.sin(t * 1.8 + i) * k, z);
      v.u.yaw = Math.atan2(p.x - v.hx, p.z - v.hz);
      v.stance = flow(t, [[0, WARY], [EW.run + 0.2, { ...WARY, lean: 0.4, nod: 0.6 }], [EW.catch, THROWN], [EW.sprout + 0.3, THROWN], [EW.sprout + 0.6, ROOTED], [EW.let, ROOTED], [EW.let + 0.1, HUNG]]);
    }
    // (The one that holds them: up out of the ground, or down off a bough.)
    if (t < EW.catch - 0.15 || i > 10) return;
    const y = v.y + 0.5;
    const hang = k > 0.05 && !v.big;
    const r = hang ? propTo(12 + i, 'root', c.ax + (v.x - c.ax) * 0.35, base + q.h + 3.2, c.az + (v.z - c.az) * 0.35, v.x, y + 0.9, v.z, 0.26 * k, wilt, SAP) : propTo(12 + i, 'root', v.x + Math.sin(i) * 1.6, lay(v.x, v.z) - 0.3, v.z + Math.cos(i) * 1.6, v.x, y, v.z, 0.24, wilt, SAP);
    r.h = hang ? 1 : easeOut(seg(EW.catch - 0.15, EW.catch + 0.05));
    r.k = hang ? 1.3 : 0.7;
    r.m = i;
    // (Wound round them.)
    if (t > EW.catch) {
      const w = propTo(24 + i, 'root', v.x + 0.5, y - 0.1, v.z, v.x - 0.5, y + 0.45, v.z + 0.1, 0.16, wilt, SAP);
      w.h = 1;
      w.k = 0.1;
      w.m = i + 7;
    }
  });
  if (on(EW.plant)) {
    sound('slam', p.x, p.z);
    sound('tap', p.x, p.z);
    shock(foot.x, foot.z, 8, 0.45, 0, SAP);
    heave(foot.x, foot.z, 2.4, 6);
    shake(0.7);
    punch(0.4);
  }
  if (on(EW.run)) sound('rumble', p.x, p.z);
  if (t > EW.run && t < EW.catch && tick(20)) {
    const d = lerp(AT + 1, 0, easeOut(seg(EW.run, EW.catch)));
    const s = (rnd(n, 20) - 0.5) * 5;
    const x = PX(d, s);
    const z = PZ(d, s);
    card({ tile: 'debris', x, y: ground(x, z) + 0.3, z, size: 0.7, life: 0.6, vy: 4, vx: (rnd(n, 21) - 0.5) * 4, spin: 5, color: '#6a4c34', body: 1, hot: 0 });
    card({ tile: 'smoke', x, y: ground(x, z) + 0.3, z, size: 0.9, grow: 2, life: 0.7, vy: 0.8, color: '#7a5636', alpha: 0.5, smoke: true, hot: 0 });
    shake(0.3);
  }
  if (on(EW.catch)) {
    sound('hit_heavy', c.ax, c.az);
    shake(0.6);
    each((v) => {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 1.6, SAP);
      heave(vx(v), vz(v), 1.6, 3);
    });
  }
  if (on(EW.sprout)) {
    sound('explosion', c.ax, c.az, 80, 0.7);
    sound('rumble', c.ax, c.az);
    felt(0.6);
    crater(c.ax, c.az, 4);
    heave(c.ax, c.az, 6, 10);
    shock(c.ax, c.az, 20, 0.6, 0, SAP);
  }
  if (t > EW.sprout && t < EW.grown) {
    if (tick(10)) shake(0.45 * (1 - seg(EW.sprout, EW.grown)) + 0.1);
    if (tick(15)) {
      const a = rnd(n, 25) * TAU;
      const h = TALL * grown * (0.3 + 0.6 * rnd(n, 26));
      const r = 2 + 6 * rnd(n, 27) * grown;
      sparks(c.ax + Math.sin(a) * r, base + h, c.az + Math.cos(a) * r, 5, 3, { life: 1.1, size: 0.3, color: '#f6ffd8', fadeTo: SAP, gravity: 2, drag: 1 });
    }
  }
  if (on(EW.sprout + 0.5)) {
    sound('cast_wind', c.ax, c.az, 80, 0.8);
    each((v) => chip(v, 0.06));
  }
  if (on(EW.grown - 0.35)) sound('shimmer', c.ax, c.az);
  // Leaves on the air: a few, in the quiet; then every leaf of it, round and round; then coming down over everything.
  if (t > EW.grown - 0.5 && t < EW.let) {
    const f = prop(36, 'foliage', c.ax, g0, c.az, 9, 0.9 * seg(EW.grown - 0.5, EW.grown), t < EW.tap + 0.3 ? '#8fc24a' : LEAF);
    f.h = 13;
    f.m = t * 0.4;
  }
  if (t >= EW.let && t < EW.end - 0.05) {
    const storm = seg(EW.let, EW.let + 0.35);
    const after = Math.max(0, t - EW.last);
    for (const [slot, r, col, w] of [[36, 7.5, LEAF, 1], [39, 5, '#ff9c3c', -1.3]] as const) {
      const f = prop(slot, 'foliage', c.ax, lerp(base + 5, g0, seg(EW.last, EW.last + 1.2)), c.az, r + 9 * easeOut(Math.min(1, after)), storm * (1 - seg(EW.end - 0.5, EW.end - 0.05)), col);
      f.h = lerp(12, 8, seg(EW.last, EW.last + 1.2));
      f.m = w * (t < EW.last ? 9 * (t - EW.let) : 9 * (EW.last - EW.let) + 2.4 * (1 - Math.exp(-after * 1.6)));
    }
  }
  if (on(EW.tap)) {
    sound('tap', p.x, p.z);
    sound('charge', p.x, p.z);
    shock(foot.x, foot.z, 6, 0.5, 0, LEAF);
    shake(0.4);
    light(foot.x, p.y + 0.6, foot.z, 6, 12, 0.4, LEAF);
  }
  if (t > EW.tap && t < EW.last && tick(12)) light(c.ax, base + TALL * 0.55, c.az, 3 + 8 * gold, 34, 0.13, LEAF);
  if (on(EW.let)) {
    sound('cast_wind', c.ax, c.az);
    sound('cast_whoosh', c.ax, c.az);
    shake(0.6);
    lines(0.4);
  }
  // Every leaf of it an edge.
  if (t > EW.let && t < EW.last - 0.1) {
    const w = prop(35, 'gale', c.ax, base + 1, c.az, 9, 0.5 * seg(EW.let, EW.let + 0.2) * (1 - seg(EW.last - 0.3, EW.last - 0.1)), LEAF);
    w.tx = c.ax;
    w.ty = base + 14;
    w.tz = c.az;
    w.h = 1;
    w.k = 0;
  }
  beats(EW.let + 0.1, EW.last - 0.15, 12, (i) => {
    each((v, j) => {
      if ((i + j) % 2) return;
      chip(v, 0.045);
      const a = rnd(i, j) * TAU;
      card({ tile: 'slice', x: vx(v), y: midY(v), z: vz(v), size: 2.8, grow: 1.3, life: 0.2, hot: 1, rot: a, color: LEAF });
      sparks(vx(v), midY(v), vz(v), 5, 6, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: LEAF, gravity: 4 });
    });
    if (i % 2 === 0) sound('swing', c.ax, c.az, 70, 0.6);
    shake(0.3);
  });
  if (on(EW.last - 0.3)) sound('gather', c.ax, c.az);
  if (t > EW.last - 0.35 && t < EW.last) {
    const m = { x: c.ax, y: base + TALL * 0.38, z: c.az };
    prop(37, 'orb', m.x, m.y, m.z, 0.5 + 3.4 * easeIn(seg(EW.last - 0.35, EW.last)), 1, LEAF);
    if (tick(24)) draw(m, 9, 7, n, LEAF, 0.22);
  }
  if (on(EW.last)) {
    sound('explosion', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.18);
    flash(0.5);
    shake(1.8);
    punch(1);
    lines(1);
    card({ tile: 'column', x: c.ax, y: g0, z: c.az, size: 11, tall: 4.6, life: 0.6, face: 'stand', hot: 0.9, color: LEAF });
    card({ tile: 'burst', x: c.ax, y: base + TALL * 0.38, z: c.az, size: 24, grow: 1.6, life: 0.4, hot: 0.8, color: LEAF });
    shock(c.ax, c.az, 40, 0.8, 0, LEAF);
    shock(c.ax, c.az, 28, 0.9, 0.1, SAP);
    heave(c.ax, c.az, 8, 10);
    sparks(c.ax, base + TALL * 0.4, c.az, 80, 17, { life: 1.5, size: 0.4, color: '#ffffff', fadeTo: LEAF, gravity: 4, drag: 0.7 }, true);
    each((v, i) => {
      finish(v, 0.35);
      hitFx(vx(v), midY(v), vz(v), 3, LEAF);
      fling(v, c.ax, c.az, 6 + 4 * rnd(i, 60), 4 + 3 * rnd(i, 61));
    });
  }
  // Where it stood, a small one, of its own accord.
  if (t > EW.last + 0.5) {
    const s = prop(38, 'oak', c.ax, ground(c.ax, c.az), c.az, 1.9, 1 - seg(EW.end - 0.12, EW.end), SAP);
    s.h = back(seg(EW.last + 0.5, EW.last + 0.95));
    s.ny = 1;
  }
  if (on(EW.last + 0.7)) sound('pickup', c.ax, c.az, 60, 0.7);

  // ---- The shots.
  if (t < EW.run) {
    const k = sm(seg(0, EW.run));
    const o = eye(lerp(from, AT, k) + lerp(3.8, 3.2, k), lerp(-1.6, -1.9, k), lerp(1.5, 0.9, k), 0.6);
    camAt(o.x, o.y, o.z, p.x, up(0.5), p.z, 4, -0.03);
    key(2.4, '#fff2d8', 7);
  } else if (t < EW.catch + 0.18) {
    // Low, alongside what's running.
    const k = seg(EW.run, EW.catch);
    const o = eye(lerp(AT + 1, -4.4, k), lerp(-4.6, -5.4, k), 1.2, 0.8);
    camAt(o.x, o.y, o.z, PX(lerp(AT + 3, 0, k)), g0 + 0.9, PZ(lerp(AT + 3, 0, k)), 8, 0.04);
    key(2.4, '#fff2d8', 12);
  } else if (t < EW.sprout + 0.7) {
    // At its foot, looking up it.
    const k = easeOut(seg(EW.sprout, EW.sprout + 0.7));
    const o = eye(-8.2, 4.6, 0.9, 0.7);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(1.4, 10, k), c.az, 20, 0.05);
    key(2.6, '#fff2d8', 20);
  } else if (t < EW.grown + 0.25) {
    // All of it.
    const k = sm(seg(EW.sprout + 0.7, EW.grown + 0.25));
    const o = eye(AT - lerp(10, 13, k), lerp(-9, -6.5, k), lerp(5, 6, k), 2);
    camAt(o.x, o.y, o.z, PX(-1), g0 + lerp(8, 10, k), PZ(-1), 16, 0);
    key(2.8, '#fff2d8', 34);
  } else if (t < EW.tap + 0.22) {
    // The caster, under it.
    const k = sm(seg(EW.grown + 0.25, EW.tap));
    const o = eye(AT + lerp(3.2, 2.8, k), lerp(-2.2, -1.7, k), 1, 0.6);
    camAt(o.x, o.y, o.z, p.x, up(0.56), p.z, 2, 0.02);
    key(2.6, '#fff2d8', 7);
  } else if (t < EW.let + 0.05) {
    // The gold going up it.
    const k = sm(seg(EW.tap + 0.22, EW.let));
    const o = eye(-10.5, lerp(-6, -5, k), lerp(3, 4.4, k), 1.4);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(5, 13, k), c.az, 18, -0.03);
    key(2.8, '#fff2d8', 26);
  } else if (t < EW.last - 0.4) {
    // In amongst the leaves.
    const k = seg(EW.let, EW.last - 0.4);
    const a = c.yaw + Math.PI + lerp(-0.7, 0.5, k);
    camAt(c.ax + Math.sin(a) * 13, base + 9, c.az + Math.cos(a) * 13, c.ax, base + 9, c.az, 14, 0.05 * Math.sin(t * 4));
    key(3, '#fff2d8', 22);
  } else if (t < EW.last + 0.55) {
    const k = easeOut(seg(EW.last, EW.last + 0.55));
    const o = eye(AT - lerp(8, 11, k), lerp(-5, -6, k), 4.4, 2);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(7.5, 5, k), c.az, 16, 0);
    key(3, '#fff2d8', 30);
  } else {
    // The small one, and beyond it, whoever planted it.
    const k = sm(seg(EW.last + 0.55, EW.end));
    const h = ground(c.ax, c.az);
    const o = eye(lerp(4.2, 3.6, k), lerp(1, 0.7, k), h - g0 + 0.8, 0.4);
    camAt(o.x, o.y, o.z, PX(-1), h + 1.15, PZ(-1), 0, 0);
    key(2.6, '#fff2d8', 14);
  }
}
defineMove('elderwood', 'Elderwood', elderwood, EW.end, 17, 7);
setBlast('elderwood', 24);
