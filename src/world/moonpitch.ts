/* Moonpitch: Titan's Throw coming in on Gravemoon (see duets.ts). The moon's coming down, and there's nobody going up to meet it; the
   caster puts a hand to the ground, and asks it to. (giantway.ts has how it moves; props35.ts what it's made of; spellcuts4.ts leaves
   things where this finds them.) */
import { act, apart, aside, bareHands, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { giantAt, MP, type P3, moonIn } from './giantway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const EMBER = '#ff7a2a';
const PALE = '#fff0d8';
const BLUE = '#6ad0ff';
const DUST = '#8f8474';
const NIGHT = '#0a0a12';
/** How tall it is; how far back of the middle it gets up; where it throws to. (Metres on from Gravemoon's middle.) */
const TALL = 44;
const BACK = -46;
const TO = 1;

const CALLED: Partial<Stance> = { drop: 0.16, lean: -0.05, r: [-0.4, 0.75, 0.35], l: [0.5, -0.6, 0.05], rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.25], nod: -0.4 };
const PALMED: Partial<Stance> = { drop: 0.85, lean: 0.95, twist: 0.25, r: [0.02, -0.6, 0.55], l: [0.5, -0.4, -0.5], rf: [-0.4, 0, -0.45], lf: [0.42, 0, 0.4], nod: -0.3 };
const STOOD: Partial<Stance> = { drop: 0.03, lean: -0.05, r: [-0.4, -0.84, 0.05], l: [0.4, -0.84, 0.05], rf: [-0.32, 0, 0.1], lf: [0.32, 0, -0.1], nod: -0.05 };
/** What the giant does, they do; or the other way about. */
const HANDS_UP: Partial<Stance> = { drop: 0.1, lean: -0.1, r: [-0.4, 0.88, 0.3], l: [0.4, 0.88, 0.3], rp: -0.6, lp: -0.6, rf: [-0.44, 0, -0.15], lf: [0.44, 0, 0.2], nod: -0.3 };
const TOOK_IT: Partial<Stance> = { drop: 0.6, lean: 0.08, r: [-0.45, 0.62, 0.35], l: [0.45, 0.62, 0.35], rp: -0.6, lp: -0.6, rf: [-0.5, 0, -0.2], lf: [0.5, 0, 0.25], nod: -0.15 };
const APART: Partial<Stance> = { drop: 0.08, lean: 0.05, r: [-0.42, 0.05, 0.62], l: [0.42, 0.05, 0.62], rf: [-0.4, 0, -0.1], lf: [0.4, 0, 0.12], nod: 0.12 };
const PRESSED: Partial<Stance> = { ...APART, r: [-0.12, 0.0, 0.66], l: [0.12, 0.0, 0.66] };
const KNEE_UP: Partial<Stance> = { drop: 0, lean: -0.25, twist: -0.9, look: 0.85, r: [-0.5, 0.05, -0.35], l: [0.2, 0.15, 0.6], rf: [-0.1, 0, -0.05], lf: [0.12, 0.62, 0.5], nod: 0 };
const REACHED: Partial<Stance> = { drop: 0.3, lean: -0.12, twist: -0.9, look: 0.85, r: [-0.6, 0.6, -0.5], l: [0.2, 0.1, 0.85], rf: [-0.12, 0, -0.5], lf: [0.14, 0, 0.75], nod: 0 };
const PITCHED: Partial<Stance> = { drop: 0.42, lean: 0.75, twist: 0.8, look: -0.4, r: [0.5, -0.35, 0.7], l: [0.6, -0.4, -0.5], rf: [-0.15, 0.25, -0.6], lf: [0.14, 0, 0.6], nod: -0.45 };
const DUSTED: Partial<Stance> = { drop: 0.04, r: [-0.1, 0.0, 0.62], l: [0.12, 0.05, 0.6], rp: 0.7, lp: -0.7, rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.1], nod: 0.15 };
const LOOKED_UP: Partial<Stance> = { ...STOOD, lean: -0.1, nod: -0.6 };
const FIST: Partial<Stance> = { drop: 0.1, lean: -0.02, twist: -0.4, r: [-0.3, -0.05, 0.1], l: [0.4, -0.84, 0.0], rf: [-0.32, 0, -0.2], lf: [0.3, 0, 0.2], nod: -0.1 };
const BUMPED: Partial<Stance> = { drop: 0.08, lean: 0.14, twist: 0.45, r: [0.04, 0.14, 0.95], l: [0.42, -0.8, -0.1], rf: [-0.32, 0, -0.2], lf: [0.3, 0, 0.25], nod: -0.15 };
const WAVED: Partial<Stance> = { drop: 0.03, lean: -0.05, r: [-0.5, 0.8, 0.12], l: [0.38, -0.86, 0.02], rp: 0.4, rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.1], nod: -0.15 };

/**
 * Moonpitch (12.6 s, after 9.5 s of Gravemoon). The moon's nearly down. The caster kneels, and puts a palm on the ground. Behind them the field
 * gets up: turf, pines, a bit of somebody's wall and all; and it goes on getting up. It catches the moon. It presses that between its hands, once,
 * twice, three times, till it's a good size to throw. The caster lifts a knee, and so does the giant. After, it goes down on one of
 * them, and puts out a hand; and somebody very small gives it a bump with their fist. Then it's a field again.
 */
function moonpitch() {
  const { c, t, sx, cz, tick, n } = stage();
  c.color = t < MP.palm ? BLUE : EMBER;
  c.core = PALE;
  bareHands();
  // (Gravemoon's middle: a little beyond the first of them.)
  const f0 = c.victims[0];
  const [ax, az] = [f0 ? f0.hx : c.ax, f0 ? f0.hz : c.az];
  const [fx, fz] = [ax + sx * 3, az + cz * 3];
  const FX = (d: number, e = 0) => fx + sx * d + cz * e;
  const FZ = (d: number, e = 0) => fz + cz * d - sx * e;
  c.mem[1] ??= ground(fx, fz);
  c.mem[2] ??= ground(FX(BACK), FZ(BACK));
  const gF = c.mem[1];
  const lens = (d: number, e: number, h: number, low = 0.8) => ({ x: FX(d, e), y: Math.max(ground(FX(d, e), FZ(d, e)) + low, gF + h), z: FZ(d, e) });
  slow(t < MP.blow ? 0.03 : t < MP.end - 0.9 ? 0.05 : 0.4);
  if (t < MP.end - 0.3) apart();
  const after = sm(seg(MP.blow + 0.4, MP.clear + 0.3));
  dark(lerp(0.65, 0.84, seg(MP.palm, MP.stood)) * (1 - after), NIGHT);

  // ---- The giant.
  const w = giantAt(t);
  /** Where the end of its finger is, when it's put one out; and the giant's height is trimmed for that to be where they can reach. */
  const tip: P3 = [-0.022, 0.03, 0.815];
  const [HX, HZ] = [FX(BACK + tip[2] * TALL, tip[0] * TALL), FZ(BACK + tip[2] * TALL, tip[0] * TALL)];
  c.mem[3] ??= Math.max(...[-0.17, -0.1, 0].map((o) => ground(FX(BACK + (tip[2] + o) * TALL, tip[0] * TALL), FZ(BACK + (tip[2] + o) * TALL, tip[0] * TALL))));
  const gG = c.mem[2] + (c.mem[3] - c.mem[2]) * sm(seg(MP.clear, MP.kneel + 0.75));
  const seat = (p: P3) => ({ x: FX(BACK + p[2] * TALL, p[0] * TALL), y: gG + p[1] * TALL, z: FZ(BACK + p[2] * TALL, p[0] * TALL) });
  // ---- The moon: as it was coming; in its hands; and thrown.
  const got = moonIn(Math.min(t, MP.let));
  const inHand = seat(got.at);
  const aim = { x: FX(TO), y: gF + 2.5, z: FZ(TO) };
  const start = { x: fx, y: gF + 75.5, z: fz };
  const caught = sm(seg(0, MP.catch));
  const fall = lerp(seg(0, MP.catch) * 0.35, 1, easeIn(seg(MP.stood - 0.6, MP.catch)));
  const moon = t < MP.catch
    ? { x: lerp(start.x, inHand.x, caught), y: lerp(start.y, inHand.y, fall), z: lerp(start.z, inHand.z, caught) }
    : t < MP.let ? inHand
    : (() => { const k = seg(MP.let, MP.blow); return { x: lerp(inHand.x, aim.x, k), y: lerp(inHand.y, aim.y, k) + 3 * k * (1 - k), z: lerp(inHand.z, aim.z, k) }; })();
  const heat = t < MP.pack ? 0.2 + 0.15 * seg(MP.stood, MP.catch) : lerp(0.35, 0.75, seg(MP.pats[0], MP.pats[2])) + 0.25 * seg(MP.let, MP.blow);
  if (t < MP.blow + 0.03) {
    const m = prop(8, 'moon', moon.x, moon.y, moon.z, got.r * 2, 1, '#ff6a2a');
    [m.h, m.k, m.m] = [heat, lerp(0.25, 0.1, seg(MP.pack, MP.wind)), 0];
    light(moon.x, moon.y - got.r, moon.z, 7, 60, 0.08, EMBER);
    if (tick(30) && (t < MP.catch || t > MP.wind)) sparks(moon.x, moon.y, moon.z, t > MP.let ? 14 : 4, 5, { life: 0.9, size: 1.1, color: PALE, fadeTo: EMBER, gravity: -2, drag: 0.7, spread: got.r * 0.8 });
  }
  const made = seg(MP.rise, MP.stood - 0.1);
  const gone = seg(MP.gone, MP.gone + 1.25);
  if (made > 0 && gone < 1) {
    const g = propTo(1, 'fieldgiant', FX(BACK), gG, FZ(BACK), moon.x, moon.y, moon.z, TALL, 1 + after, '#ffb45a');
    Object.assign(g, { nx: sx, nz: cz, h: t, k: made, m: gone, ny: 1 + 0.8 * seg(MP.stood - 0.5, MP.catch) * (1 - seg(MP.clear, MP.kneel + 0.5)) });
    if (t > MP.blow) [g.tx, g.ty, g.tz] = [FX(TO), gF + 5 - 400 * after, FZ(TO)];
  }
  const thud = (p: P3, size: number, loud: number) => {
    const { x, z } = seat(p);
    const y = ground(x, z);
    shock(x, z, size, 0.7, 0, DUST, 'puffRing');
    sparks(x, y + 0.6, z, 26, 12, { life: 1, size: 0.6, color: '#c9b79a', fadeTo: '#4a4034', gravity: 14, drag: 0.7 }, true);
    for (let i = 0; i < 4; i++) card({ tile: 'smoke', smoke: true, x: x + 5 * Math.cos(i * 1.6), y: y + 1.6, z: z + 5 * Math.sin(i * 1.6), size: 7, grow: 1.9, life: 1.1, alpha: 0.4, color: DUST });
    shake(loud);
    sound('slam', x, z, 220, 1);
  };
  if (on(MP.rise)) {
    crush(FX(BACK), FZ(BACK), 17);
    crush(FX(BACK + 18), FZ(BACK + 18), 12);
    sound('blast_earth', FX(BACK), FZ(BACK), 220, 1);
    sound('rumble', FX(BACK), FZ(BACK), 220, 1);
  }
  if (t > MP.rise && t < MP.stood && tick(16)) {
    shake(0.35);
    const a = rnd(n, 1) * Math.PI * 2;
    const [d, e] = [BACK + Math.cos(a) * 12, Math.sin(a) * 14];
    const [x, z] = [FX(d, e), FZ(d, e)];
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 1.5, z, size: 6 + 5 * rnd(n, 2), grow: 1.8, life: 1.2, alpha: 0.35, color: DUST });
    sparks(x, ground(x, z) + 1, z, 5, 9, { life: 1.1, size: 0.6, color: '#7c6b50', fadeTo: '#3a3024', gravity: 12, drag: 0.5 }, true);
    // (What's still coming off its shoulders.)
    const s = seat([0.3 * (rnd(n, 3) - 0.5), w.chest[1], w.chest[2]]);
    sparks(s.x, s.y, s.z, 5, 2, { life: 1.6, size: 0.55, color: '#8a7758', fadeTo: '#3a3024', gravity: 16, drag: 0.3, spread: 4 });
  }
  if (on(MP.rise + 1.05)) thud(giantAt(MP.rise + 1.05).legs[0][2], 26, 1.1);
  if (on(MP.stood - 0.15)) {
    sound('boom', FX(BACK), FZ(BACK), 220, 0.9);
    shake(0.8);
  }
  if (on(MP.catch)) {
    frame(0.07, '#ffe9cf');
    flash(0.5);
    punch(1.1);
    lines(0.7);
    thud(w.legs[0][2], 34, 1.9);
    thud(w.legs[1][2], 34, 0);
    shock(moon.x, moon.z, 60, 0.9, 0, PALE);
    sparks(moon.x, moon.y - 11, moon.z, 60, 16, { life: 1.3, size: 1.1, color: PALE, fadeTo: EMBER, gravity: 9, drag: 0.5 });
    sound('explosion', moon.x, moon.z, 220, 0.9);
  }
  MP.pats.forEach((at, i) => {
    if (!on(at)) return;
    shake(1);
    punch(0.6);
    flash(0.16);
    shock(moon.x, moon.z, 30 - 5 * i, 0.5, 0, EMBER);
    sparks(moon.x, moon.y, moon.z, 46, 17, { life: 1.2, size: 1, color: PALE, fadeTo: i % 2 ? '#6a5a50' : EMBER, gravity: 13, drag: 0.4 });
    card({ tile: 'smoke', smoke: true, x: moon.x, y: moon.y, z: moon.z, size: 20, grow: 1.6, life: 0.7, alpha: 0.4, color: DUST });
    sound('slam', moon.x, moon.z, 220, 0.9);
    sound('hit_heavy', moon.x, moon.z, 220, 1);
  });
  if (on(MP.wind)) sound('gather', FX(BACK), FZ(BACK), 220, 1);
  if (on(MP.step)) {
    thud(w.legs[0][2], 36, 1.6);
    sound('swing_heavy', FX(BACK), FZ(BACK), 220, 1);
  }
  if (on(MP.let)) {
    sound('dive', fx, fz, 220, 1);
    sound('cast_whoosh', fx, fz, 220, 1);
    lines(1);
    shock(moon.x, moon.z, 40, 0.4, 0, PALE);
  }

  // ---- The caster: under the moon; then a little back, with room for it behind them; and off to the side, by its hand.
  const meet = t >= MP.clear + 0.1;
  if (meet) stand(HX + sx * 1.1, HZ + cz * 1.1, c.yaw + Math.PI);
  else if (t >= MP.rise + 0.2) stand(FX(-10), FZ(-10), c.yaw);
  else stand(FX(-4.5), FZ(-4.5), c.yaw);
  const line: Beat[] = [[0, CALLED], [0.22, CALLED], [MP.palm, PALMED], [MP.rise + 0.2, PALMED, 'cut'], [MP.stood - 0.6, PALMED], [MP.stood - 0.1, STOOD], [MP.catch - 0.5, STOOD], [MP.catch - 0.12, HANDS_UP], [MP.catch, HANDS_UP], [MP.catch + 0.28, TOOK_IT], [MP.pack - 0.55, TOOK_IT], [MP.pack - 0.1, APART]];
  for (const p of MP.pats) line.push([p - 0.13, APART], [p, PRESSED]);
  line.push([MP.wind - 0.1, PRESSED], [MP.wind + 0.45, KNEE_UP], [MP.step - 0.2, KNEE_UP], [MP.step, REACHED], [MP.let - 0.06, REACHED], [MP.let + 0.16, PITCHED], [MP.blow + 0.5, PITCHED]);
  line.push([MP.clear + 0.1, DUSTED, 'cut'], [MP.kneel + 0.2, LOOKED_UP], [MP.bump - 0.6, LOOKED_UP], [MP.bump - 0.25, FIST], [MP.bump - 0.1, FIST], [MP.bump, BUMPED], [MP.bump + 0.3, BUMPED], [MP.gone + 0.15, STOOD], [MP.gone + 0.6, WAVED], [MP.end - 0.5, WAVED], [MP.end - 0.1, STOOD]);
  const now = flow(t, line);
  if (t > MP.gone + 0.6 && t < MP.end - 0.5) now.r = [-0.5 + 0.16 * Math.sin(t * 11), 0.8, 0.12];
  pose(now);
  if (on(0)) act('Idle', MP.end, true);
  const p = st.p;
  const h = grip();
  if (t < MP.palm + 0.1) {
    const k = 1 - seg(MP.palm, MP.palm + 0.1);
    prop(13, 'orb', h.x, h.y, h.z, 0.24 * k, 0.95, BLUE);
    light(h.x, h.y, h.z, 2.4 * k, 7, 0.08, BLUE);
  }
  if (on(MP.palm)) {
    const [x, z] = [h.x, h.z];
    shock(x, z, 34, 0.8, 0, BLUE);
    shock(x, z, 20, 0.7, 0.05, DUST, 'puffRing');
    sparks(x, ground(x, z) + 0.2, z, 26, 7, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: BLUE, gravity: 9, drag: 0.8 }, true);
    shake(0.9);
    sound('slam', x, z, 160, 0.8);
    sound('drum', x, z, 200, 1);
  }
  if (on(MP.bump)) {
    // (It's the least of anything there's been.)
    card({ tile: 'burst', x: h.x - sx * 0.15, y: h.y, z: h.z - cz * 0.15, size: 1.5, grow: 1.5, life: 0.25, hot: 1, color: PALE });
    shock(p.x, p.z, 7, 0.5, 0, DUST, 'puffRing');
    sound('block', p.x, p.z, 120, 1);
    shake(0.25);
  }

  // ---- Those caught: in the moon, then out of it; and they've time to see it coming back.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= MP.blow) {
      fell(v, MP.blow, 3, 0.9);
      return;
    }
    const a = i * 2.4;
    const r = Math.min(4.6, 1.5 * Math.sqrt(i + 0.4));
    const [x, z] = v.big ? [v.hx, v.hz] : [FX(TO + Math.cos(a) * r, Math.sin(a) * r), FZ(TO + Math.cos(a) * r, Math.sin(a) * r)];
    const out = MP.pats[i % 3] - 0.02;
    const down = out + 0.95;
    if (v.big) {
      seize(v, x, ground(x, z), z);
      v.u.yaw = c.yaw + Math.PI;
    } else if (t < out) {
      hold(v, moon.x, moon.y, moon.z, true, 1, 0.5);
      v.stance = null;
      return;
    } else {
      const k = seg(out, down);
      hold(v, lerp(moon.x, x, k), lerp(gG + 30, ground(x, z), k * k) + 14 * k * (1 - k), lerp(moon.z, z, k), k < 1, k < 1 ? 7 : 0, 1);
      v.u.yaw = c.yaw + Math.PI;
      if (on(down)) {
        shock(x, z, 5, 0.4, 0, DUST, 'puffRing');
        sound('hit_heavy', x, z, 120, 0.6);
        chip(v, 0.08);
      }
    }
    const o = 0.12 * rnd(i, 4);
    v.stance = v.big ? flow(t, [[0, CRANED], [MP.wind + 0.6, CRANED], [MP.let, FLAT]]) : t < down ? { ...flow(0, [[0, HUNG]]) } : flow(t, [[down, FLAT], [down + 0.18 + o, FLAT], [down + 0.45 + o, CRANED]]);
  });
  if (on(MP.catch + 0.02)) each((v) => chip(v, 0.08));

  // ---- And it comes back.
  if (on(MP.blow)) {
    frame(0.09, '#fff1e0');
    impact(0.22);
    flash(1);
    punch(1.8);
    shake(2.6);
    lines(1);
    crush(aim.x, aim.z, 14);
    crater(aim.x, aim.z, 7);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? EMBER : PALE);
      fling(v, aim.x - sx * 4, aim.z - cz * 4, 11 + (i % 3) * 3, 11 + (i % 2) * 4, 0.1);
    });
    card({ tile: 'flare', x: aim.x, y: gF + 5, z: aim.z, size: 44, grow: 1.4, life: 0.45, hot: 1, color: PALE });
    shock(aim.x, aim.z, 86, 1.3, 0, PALE);
    shock(aim.x, aim.z, 54, 1.2, 0.12, EMBER, 'ring');
    shock(aim.x, aim.z, 40, 1.3, 0.05, DUST, 'puffRing');
    light(aim.x, gF + 7, aim.z, 36, 110, 1.3, EMBER);
    for (let i = 0; i < 6; i++) sparks(FX(TO + Math.cos(i) * 4), gF + 2, FZ(TO, Math.sin(i) * 4), 30, 26, { life: 1.5, size: 0.9, color: PALE, fadeTo: i % 2 ? EMBER : '#5a4a40', gravity: 15, drag: 0.35 }, true);
    for (let i = 0; i < 9; i++) card({ tile: 'smoke', smoke: true, x: FX(TO + 9 * Math.cos(i * 0.7)), y: gF + 3, z: FZ(TO, 9 * Math.sin(i * 0.7)), size: 11, grow: 2, life: 1.5, alpha: 0.42, color: DUST });
    sound('explosion', aim.x, aim.z, 240, 1);
    sound('finisher', aim.x, aim.z, 240, 1);
    sound('boom', aim.x, aim.z, 240, 1);
    sound('slam', aim.x, aim.z, 240, 1);
  }
  if (t > MP.blow && t < MP.clear + 0.4) {
    const k = seg(MP.blow, MP.clear + 0.4);
    const v = prop(4, 'nova', aim.x, gF + 5, aim.z, 40, 1 - seg(MP.blow + 0.9, MP.clear + 0.4), EMBER);
    [v.h, v.nx, v.ny, v.nz] = [k, 0, 1, 0];
  }
  if (on(MP.kneel + 0.4)) thud([w.legs[1][1][0], 0, w.legs[1][1][2]], 22, 0.9);
  if (on(MP.kneel + 0.75)) thud([-0.12, 0, 0.7], 10, 0.4);
  if (on(MP.gone + 0.1)) {
    sound('blast_earth', FX(BACK + 14), FZ(BACK + 14), 220, 0.8);
    sound('rumble', FX(BACK + 14), FZ(BACK + 14), 220, 0.9);
  }
  if (t > MP.gone + 0.2 && t < MP.gone + 1.5 && tick(16)) {
    shake(0.3);
    const [d, e] = [BACK + 14 + 26 * (rnd(n, 1) - 0.5), 24 * (rnd(n, 2) - 0.5)];
    const [x, z] = [FX(d, e), FZ(d, e)];
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 1.5, z, size: 6 + 4 * rnd(n, 3), grow: 2, life: 1.3, alpha: 0.35, color: '#a89c84' });
    sparks(x, ground(x, z) + 1, z, 5, 7, { life: 0.9, size: 0.45, color: '#7c6b50', fadeTo: '#3f5a2a', gravity: 12, drag: 0.5 }, true);
  }

  // ---- The shots.
  /** A light on the caster, from the side of (`d`, `e`). */
  const lamp = (d: number, e: number, power: number, color: string) => {
    const [x, z] = [FX(d, e) - p.x, FZ(d, e) - p.z];
    const l = Math.hypot(x, z) || 1;
    light(p.x + (x / l) * 1.9 + (z / l) * 0.8, up(1) + 0.6, p.z + (z / l) * 1.9 - (x / l) * 0.8, power, 6, 0.08, color);
  };
  const near = (d: number, e: number, y: number, td: number, te: number) => {
    let o = y;
    for (let i = 0; i <= 6; i++) o = Math.max(o, ground(FX(lerp(d, td, i / 8), lerp(e, te, i / 8)), FZ(lerp(d, td, i / 8), lerp(e, te, i / 8))) + 0.75);
    return o;
  };
  if (t < MP.rise + 0.2) {
    // A hand up, for a moon; and it's put to the ground instead.
    aside();
    const k = sm(seg(0.15, MP.palm + 0.1));
    const [d, e] = [-4.5 + 3.6, -2.3 + 0.4 * k];
    camAt(FX(d, e), near(d, e, up(lerp(0.55, 0.5, k)), -4.5, 0), FZ(d, e), FX(-4.5 + 0.3 * k), up(lerp(1.25, 0.55, k)), FZ(-4.5 + 0.3 * k), lerp(14, 8, k), 0.04);
    key(3.5, '#cfe4ff', 7);
  } else if (t < 2.15) {
    // And behind them, the field gets up.
    aside();
    const k = seg(MP.rise + 0.2, 2.15);
    const [d, e] = [-10 + 5.2 + 0.4 * k, 1.9];
    camAt(FX(d, e), near(d, e, ground(FX(-10), FZ(-10)) + 0.75, -10, 0), FZ(d, e), FX(-24, -1.5), gG + lerp(6.5, 15, sm(k)), FZ(-24, -1.5), 22, -0.03);
    lamp(d, e, 5, '#ffe0c0');
  } else if (t < MP.catch - 0.2) {
    // All of it; and what it got up for.
    showAll();
    const k = sm(seg(2.15, MP.catch - 0.2));
    const e = lens(14 - 6 * k, 58 - 4 * k, 17);
    camAt(e.x, e.y, e.z, FX(-24), gG + lerp(31, 29, k), FZ(-24), 24, 0.03);
  } else if (t < MP.pack - 0.25) {
    // From by its foot.
    showAll();
    const k = sm(seg(MP.catch - 0.2, MP.pack - 0.25));
    const e = lens(BACK + 32 + 2 * k, 13, 2.2, 1);
    camAt(e.x, e.y, e.z, FX(BACK + 7), gG + lerp(31, 26, k), FZ(BACK + 7), 30, -0.06);
    light(FX(BACK + 26, 8), gG + 16, FZ(BACK + 26, 8), 6, 50, 0.08, '#ffd2a0');
  } else if (t < MP.wind - 0.05) {
    // Pat, pat, pat.
    showAll();
    const k = seg(MP.pack - 0.25, MP.wind);
    camAt(FX(BACK + 52 - 3 * k, 17 - 3 * k), gG + 27, FZ(BACK + 52 - 3 * k, 17 - 3 * k), FX(BACK + 12), gG + 28, FZ(BACK + 12), 12, 0.03);
    light(FX(BACK + 34, 10), gG + 40, FZ(BACK + 34, 10), 6, 50, 0.08, '#ffd2a0');
  } else if (t < MP.step - 0.08) {
    // One knee; and another.
    aside();
    const k = sm(seg(MP.wind - 0.05, MP.step - 0.08));
    const [d, e] = [-10 + 4.7 - 0.4 * k, 2.6];
    camAt(FX(d, e), near(d, e, ground(FX(-10), FZ(-10)) + 0.6, -10, 0), FZ(d, e), FX(-24, 0.2), gG + 13.5, FZ(-24, 0.2), 24, 0.04);
    lamp(d, e, 6, '#ffe6cc');
  } else if (t < MP.let + 0.04) {
    // From the side: all its weight.
    showAll();
    const k = seg(MP.step - 0.08, MP.let);
    const e = lens(BACK + 24 + 5 * k, -50, 17, 9);
    camAt(e.x, e.y, e.z, FX(BACK + 13 + 5 * k), gG + 21, FZ(BACK + 13 + 5 * k), 22, -0.05);
  } else if (t < MP.blow) {
    // From where it's going.
    showAll();
    const e = lens(TO + 9, 2.6, 1.3, 0.8);
    camAt(e.x, e.y, e.z, FX(BACK + 20), gF + lerp(13, 9, seg(MP.let, MP.blow)), FZ(BACK + 20), 16, 0.05);
  } else if (t < MP.clear + 0.1) {
    const k = easeOut(seg(MP.blow, MP.clear + 0.1));
    showAll();
    const e = lens(18 + 9 * k, 34 + 9 * k, 9 + 4 * k, 1.5);
    camAt(e.x, e.y, e.z, FX(-10), gF + 12, FZ(-10), 22, 0.05 * (1 - k));
  } else if (t < MP.gone + 0.05) {
    // Somebody very small, and a hand.
    aside();
    const k = sm(seg(MP.clear + 0.1, MP.bump - 0.1));
    const [d, e] = [BACK + tip[2] * TALL + lerp(9, 2.1, k), tip[0] * TALL + lerp(-8.5, -5, k)];
    camAt(FX(d, e), near(d, e, p.y + lerp(1.8, 1.4, k), BACK + tip[2] * TALL + 1.25, tip[0] * TALL), FZ(d, e), FX(BACK + tip[2] * TALL - lerp(9, 0.6, k), tip[0] * TALL), p.y + lerp(11, 1.7, k), FZ(BACK + tip[2] * TALL - lerp(9, 0.6, k), tip[0] * TALL), lerp(22, 8, k), 0);
    lamp(d, e, 3.5, '#fff0dc');
  } else {
    // And it's a field.
    aside();
    const k = sm(seg(MP.gone + 0.05, MP.end));
    const [d, e] = [BACK + tip[2] * TALL + 1.25 + lerp(4.6, 5.6, k), tip[0] * TALL + 1.7];
    camAt(FX(d, e), near(d, e, p.y + 1.5, BACK + tip[2] * TALL + 1.25, tip[0] * TALL), FZ(d, e), FX(BACK + 16, -3), gG + lerp(8, 3, k), FZ(BACK + 16, -3), lerp(20, 14, k), 0);
    lamp(d, e, 4, '#fff0dc');
  }
}
defineMove('moonpitch', 'Moonpitch', moonpitch, MP.end, 22, 14);
setBlast('moonpitch', 20);
