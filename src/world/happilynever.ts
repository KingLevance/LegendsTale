/* Happily Never After: Dragon's Breath coming in on Once Upon a Blaze (see duets.ts). The story isn't over: there's another page. (moves10.ts
   has the book, and what's on the page before; props36.ts the dragon, its fire, and the letters.) */
import { act, actOn, apart, bareHands, camAt, card, chip, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, gripL, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, stage, THROWN, WARY } from './moves8';
import { DUSKY, FLAME, greatBook, inHand, level, pageAt, PANIC, quiet, READING, SHUTS, WARM, WIDE } from './moves10';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;

const HN = {
  lick: 0.28, // a thumb
  turn: 0.62, // and the page
  over: 1.45,
  pop: 1.6, // a castle
  rise: 2.15, // and what lives in it
  up: 3.0,
  roar: 3.35,
  breath: 4.25,
  real: 4.8, // and then it isn't card
  out: 6.15,
  the: 6.5, // T, H, E,
  end_: 7.4, // E, N,
  blow: 8.0, // D
  shut: 9.45,
  end: 10.3,
};
const LETTERS: [number, number, number, number][] = [
  // (which, along, across, when)
  [0, 6.6, 5, HN.the], [1, 6.6, 0, HN.the + 0.24], [2, 6.6, -5, HN.the + 0.48],
  [2, -3.6, 5, HN.end_], [3, -3.6, 0, HN.end_ + 0.22], [4, -3.6, -5.2, HN.blow],
];

const LICKS: Partial<Stance> = { ...READING, r: [0.06, 0.42, 0.5], nod: 0.2, l: [0.4, -0.8, 0.1] };
const TAKES: Partial<Stance> = { drop: 0.3, lean: 0.3, twist: 0.6, r: [0.75, -0.35, 0.6], l: [0.45, -0.7, -0.1], rf: [-0.45, 0, 0.35], lf: [0.45, 0, -0.35], nod: 0.1 };
const TURNS: Partial<Stance> = { drop: 0.25, lean: 0.05, twist: -0.6, r: [-0.95, 0.25, 0.25], l: [0.45, -0.7, -0.1], rf: [-0.45, 0, 0.35], lf: [0.45, 0, -0.35], nod: -0.1 };
const READS: Partial<Stance> = { drop: 0.1, lean: -0.1, r: [-0.5, 0.45, 0.55], l: [0.45, 0.35, 0.6], rf: [-0.34, 0, 0.15], lf: [0.34, 0, -0.15], nod: -0.2 };
const CLAWS: Partial<Stance> = { drop: 0.5, lean: 0.4, r: [-0.45, 0.65, 0.6], l: [0.45, 0.65, 0.6], rp: 0.2, lp: 0.2, rf: [-0.55, 0, 0.4], lf: [0.55, 0, -0.35], nod: -0.05 };
const CONDUCTS: Partial<Stance> = { drop: 0.12, lean: -0.08, r: [-0.4, 0.95, 0.2], l: [0.45, -0.6, 0.2], rf: [-0.34, 0, 0.15], lf: [0.34, 0, -0.15], nod: -0.2 };
const DROPS: Partial<Stance> = { ...CONDUCTS, drop: 0.25, lean: 0.12, r: [-0.3, 0.1, 0.95], nod: 0 };

/**
 * Happily Never After. The village is burning nicely. The caster licks their thumb, and turns the page. It comes over like the side of a
 * barn, and the village goes flat under it. On the next page there's a castle; and out of the castle, fold by fold, there comes a
 * dragon, all of card. It roars, and rattles. It breathes, and that's card too: and everyone on the page stops running, and looks at
 * it. And then it catches. The letters come down out of the sky, one at a time, each on somebody: THE. And END. The caster shuts the book.
 */
function happilynever() {
  const s = stage();
  const { c, t, sx, cz, PX, PZ, eye, own, from, n, tick } = s;
  c.color = FLAME;
  c.core = WARM;
  bareHands();
  const R = 17;
  const AT = Math.min(from, -12.2);
  const y0 = level(1, PX, PZ);
  const top = (e: number) => y0 + 0.035 * R + pageAt(e, R);
  dark(t < HN.blow ? 0.8 : lerp(0.86, 0, sm(seg(HN.shut + 0.05, HN.end - 0.05))), DUSKY);
  if (t < HN.end - 0.3) apart();
  showAll();
  slow(t < HN.blow ? 0.03 : 0.5);
  if (on(0)) act('Idle', HN.end, true);

  // ---- The caster: reads it to them, with all the voices.
  stand(PX(AT), PZ(AT));
  const mine: Beat[] = [[0, { ...WIDE, drop: 0.2 }], [HN.lick, LICKS], [HN.lick + 0.1, LICKS], [HN.turn - 0.06, TAKES], [HN.turn + 0.02, TAKES], [HN.turn + 0.4, TURNS], [HN.over, TURNS], [HN.pop, READS], [HN.up, READS], [HN.roar, CLAWS], [HN.breath, CLAWS], [HN.breath + 0.2, { ...CLAWS, lean: 0.65 }], [HN.out, CLAWS]];
  LETTERS.forEach(([, , , at]) => mine.push([at - 0.13, CONDUCTS], [at, DROPS]));
  mine.push([HN.blow + 0.55, DROPS], [HN.blow + 0.85, { ...READING, r: [-0.35, -0.75, 0.25] }], [HN.shut - 0.18, READING], [HN.shut, SHUTS], [HN.end, { ...SHUTS, nod: -0.05 }]);
  pose(flow(t, mine));
  const p = st.p;

  // ---- The book, and the leaf of it.
  const gone = seg(HN.blow + 0.85, HN.blow + 1.35);
  const leaf = sm(seg(HN.turn, HN.over));
  const lit = t < HN.turn ? 0.75 : 0.25 + 0.6 * seg(HN.real, HN.out);
  if (gone < 1) {
    const b = greatBook(s, y0, 1, 1, 1 + (leaf < 1 && t > HN.turn ? 0.02 + 0.95 * leaf : 0), lit, FLAME, R, 1 - gone);
    b.y = y0 + 0.035 * R;
  }
  if (t > HN.blow + 0.8) inHand(26, own, 1, 1 - easeIn(seg(HN.shut - 0.12, HN.shut)), 0.7 * (1 - seg(HN.shut, HN.shut + 0.4)), FLAME, seg(HN.blow + 0.8, HN.blow + 1.1), t > HN.shut - 0.05 ? 1 : 0);
  if (on(HN.turn)) {
    sound('swing_heavy', c.ax, c.az, 150);
    sound('cast_whoosh', c.ax, c.az, 150);
    sound('page', c.ax, c.az, 150, 1);
  }
  if (on(HN.turn + 0.5)) {
    crush(c.ax, c.az, 13);
    sound('poof', c.ax, c.az, 150, 1);
  }
  if (on(HN.over - 0.06)) {
    sound('slam', c.ax, c.az, 150);
    shake(0.9);
    punch(0.5);
    lines(0.5);
    for (let i = 0; i < 14; i++) card({ tile: 'puffRing', x: PX(lerp(-8, 8, i / 13), 6), y: top(6) + 0.3, z: PZ(lerp(-8, 8, i / 13), 6), size: 1.6, grow: 2.2, life: 0.4, face: 'ground', color: WARM, hot: 0.1, alpha: 0.6 });
  }
  if (t > HN.turn + 0.15 && t < HN.over && tick(24)) {
    // (What was burning, blown off it.)
    const d = (rnd(n, 5) - 0.5) * 15;
    sparks(PX(d, lerp(-8, 8, leaf)), y0 + 3 + 4 * rnd(n, 6), PZ(d, lerp(-8, 8, leaf)), 5, 6, { life: 1, size: 0.24, color: WARM, fadeTo: FLAME, gravity: -1, drag: 0.8 });
  }

  // ---- What was on the last page: burnt down, and gone flat under the leaf.
  const OLD: [number, number, number, number][] = [[5.8, -7.6, 2.1, 7], [6.6, -3.6, 1.2, 4.6], [6.8, 4, 3.3, 7.6], [5, 8, 1.4, 4.4], [1.2, 9.6, 0.5, 5], [-3.4, 9, 1.6, 3.8], [1.6, -10, 0.2, 5.4]];
  if (t < HN.turn + 0.5) OLD.forEach(([d, e, m, tall], i) => {
    const down = easeIn(seg(HN.turn, HN.turn + 0.42 + 0.02 * i));
    const h = prop(i, 'popup', PX(d, e), top(e) - 0.05, PZ(d, e), tall, 1, FLAME);
    Object.assign(h, { m, h: 1 - 0.96 * down, k: 0.5 + 0.1 * t, nx: -sx, nz: -cz });
    if (tick(15) && (n + i) % 2 === 0) card({ book: 'fire', loop: 26, phase: rnd(n + i, 2) * 32, x: PX(d, e) + rnd(n, i) - 0.5, y: top(e) + tall * 0.25 * (1 - down), z: PZ(d, e), size: tall * 0.7 * (1 - 0.6 * down), tall: 1.4, life: 0.35, face: 'stand', color: FLAME, hot: 0.3 });
  });

  // ---- The castle, and what comes out of the middle of it.
  const burn = seg(HN.real + 0.5, HN.blow + 0.75);
  const CASTLE: [number, number, number, number][] = [[7.4, -4.6, 2.3, 10], [7.4, 4.6, 2.6, 10], [7.7, -8.4, 2.5, 7.4], [7.7, 8.4, 2.2, 7.4], [4.4, -9.8, 0.3, 4.2], [4.2, 9.9, 0.7, 4.4], [0.5, -10.6, 0.2, 3.6], [-0.4, 10.6, 0.5, 3.6], [-5, -10.2, 0.8, 3], [-5.4, 10.2, 0.1, 3.2]];
  if (t < HN.blow + 0.9) CASTLE.forEach(([d, e, m, tall], i) => {
    const at = HN.pop + 0.05 * i;
    const k = seg(at, at + 0.26);
    if (k <= 0) return;
    const h = prop(7 + i, 'popup', PX(d, e), top(e) - 0.05, PZ(d, e), tall, 1, FLAME);
    Object.assign(h, { m, h: 1.12 * easeOut(k) - 0.12 * sm(seg(at + 0.26, at + 0.4)), k: Math.min(1, burn * (1 + 0.3 * rnd(i, 4))), nx: -sx, nz: -cz });
    if (on(at)) {
      sound(i % 2 ? 'page' : 'tap', PX(d, e), PZ(d, e), 120);
      shake(0.18);
    }
    if (burn > 0 && burn < 0.9 && tick(12) && (n + i) % 3 === 0) card({ book: 'fire', loop: 26, phase: rnd(n + i, 2) * 32, x: PX(d, e + (rnd(n, i) - 0.5) * 2), y: top(e) + tall * (0.7 - burn * 0.7), z: PZ(d, e), size: tall * 0.4, tall: 1.4, life: 0.4, face: 'stand', color: FLAME, hot: 0.3 });
  });
  const DR = 11.5;
  const stood = easeOut(seg(HN.rise, HN.rise + 0.35)) * 0.55 + 0.45 * easeOut(seg(HN.rise + 0.45, HN.up));
  const open = sm(seg(HN.roar - 0.12, HN.roar + 0.05)) * (1 - sm(seg(HN.roar + 0.5, HN.roar + 0.65))) + sm(seg(HN.breath - 0.12, HN.breath)) * (1 - sm(seg(HN.out, HN.out + 0.25)));
  const lean = 0.85 * sm(seg(HN.breath - 0.15, HN.breath + 0.1)) * (1 - sm(seg(HN.out, HN.out + 0.35))) - 0.3 * sm(seg(HN.roar + 0.5, HN.breath - 0.3)) * (1 - seg(HN.breath - 0.15, HN.breath));
  const sweep = t < HN.breath ? 0.35 * Math.sin((t - HN.rise) * 2.4) : -0.95 * Math.cos(((t - HN.breath) / (HN.out - HN.breath)) * TAU * 0.95) * (1 - seg(HN.out, HN.out + 0.3));
  const D0 = 6.6;
  const yD = top(1.5);
  if (stood > 0 && burn < 0.98) {
    const g = prop(17, 'paperdragon', PX(D0), yD - 0.1, PZ(D0), DR, 1 + 0.12 * seg(HN.breath - 0.4, HN.breath), FLAME);
    Object.assign(g, { nx: -sx, nz: -cz, h: stood, tx: open, ty: Math.max(0, lean), tz: seg(HN.up - 0.2, HN.up) * (1 - 0.6 * seg(HN.breath, HN.breath + 0.2)), m: sweep, ny: 0.35 * lean + (t > HN.roar - 0.1 && t < HN.roar + 0.6 ? -0.4 * open : 0), k: Math.min(1, burn * 1.1) });
  }
  for (const [at, id] of [[HN.rise, 'page'], [HN.rise + 0.16, 'page'], [HN.rise + 0.45, 'unfurl'], [HN.up - 0.1, 'page']] as const) if (on(at)) {
    sound(id, PX(D0), PZ(D0), 160, 1);
    shake(0.3);
  }
  // (Where the mouth of it is: see props36.ts.)
  const reach = Math.max(0, lean);
  const mouth = { d: D0 - DR * (0.2 + 0.4 * reach) - 3.4, e: -0.5 * DR * sweep - 2.1 * sweep, y: yD + DR * (0.86 - 0.21 * reach) - 1.6 * (reach + 0.1) };
  if (on(HN.roar)) {
    sound('cast_fire', PX(D0), PZ(D0), 200, 1);
    sound('page', PX(D0), PZ(D0), 200, 1);
    sound('rumble', PX(D0), PZ(D0), 200, 1);
    shake(1);
    punch(0.8);
    lines(0.7);
    for (let i = 0; i < 26; i++) card({ tile: 'puff', body: 1, stretch: 1.6, x: PX(mouth.d, mouth.e), y: mouth.y, z: PZ(mouth.d, mouth.e), size: 0.2 + 0.3 * rnd(i, 1), life: 1.2, rot: rnd(i, 2) * TAU, spin: 8 * (rnd(i, 3) - 0.5), vx: -sx * 9 * rnd(i, 4) + (rnd(i, 5) - 0.5) * 9, vy: 4 * rnd(i, 6) - 2, vz: -cz * 9 * rnd(i, 4) + (rnd(i, 7) - 0.5) * 9, hot: 0, color: ['#e2492a', '#f5912c', '#ffd85a'][i % 3] });
  }
  // The fire of it: card, let out in a rattle; and then fire.
  const aim = { d: lerp(-1, -4.5, seg(HN.breath, HN.out)), e: -7.5 * sweep };
  if (t > HN.breath && t < HN.out + 0.2) {
    const l = propTo(18, 'paperfire', PX(mouth.d, mouth.e), mouth.y, PZ(mouth.d, mouth.e), PX(aim.d - 2, aim.e), top(aim.e) + 0.6, PZ(aim.d - 2, aim.e), 1.15, 1, FLAME);
    l.h = easeOut(seg(HN.breath, HN.breath + 0.16)) * (1 - seg(HN.out, HN.out + 0.2));
    l.k = 0.72 * seg(HN.real, HN.real + 0.7);
  }
  if (on(HN.breath)) {
    sound('unfurl', PX(D0), PZ(D0), 200, 1);
    sound('page', PX(D0), PZ(D0), 200, 1);
    shake(0.5);
  }
  if (on(HN.real)) {
    sound('blast_fire', c.ax, c.az, 220, 1);
    sound('explosion', c.ax, c.az, 220, 0.9);
    flash(0.35);
    shake(1.3);
    punch(1);
    lines(0.8);
  }
  if (t > HN.real && t < HN.out + 0.1) {
    if (tick(30)) for (let i = 0; i < 7; i++) {
      const k = rnd(n * 7 + i, 1);
      const w = 0.4 + 2.6 * k;
      card({ book: 'fire', loop: 26, phase: rnd(n * 7 + i, 2) * 32, x: lerp(PX(mouth.d, mouth.e), PX(aim.d - 2, aim.e), k) + (rnd(n * 7 + i, 3) - 0.5) * w, y: lerp(mouth.y, top(aim.e) - 0.3, k) + (rnd(n * 7 + i, 4) - 0.5) * w * 0.6, z: lerp(PZ(mouth.d, mouth.e), PZ(aim.d - 2, aim.e), k) + (rnd(n * 7 + i, 5) - 0.5) * w, size: 2 + 4.6 * k, life: 0.36, rot: rnd(n * 7 + i, 6) * TAU, color: FLAME, hot: 0.45, vx: (PX(aim.d, aim.e) - PX(mouth.d, mouth.e)) * 0.5, vz: (PZ(aim.d, aim.e) - PZ(mouth.d, mouth.e)) * 0.5 });
      card({ book: 'fire', loop: 26, phase: rnd(n * 7 + i, 8) * 32, x: PX(aim.d + (rnd(n * 7 + i, 9) - 0.5) * 7, aim.e + (rnd(n * 7 + i, 10) - 0.5) * 6), y: top(aim.e) - 0.3, z: PZ(aim.d + (rnd(n * 7 + i, 9) - 0.5) * 7, aim.e + (rnd(n * 7 + i, 10) - 0.5) * 6), size: 1.8 + 2 * rnd(n, i), tall: 1.4, life: 0.7, face: 'stand', color: FLAME, hot: 0.35 });
    }
    if (tick(12)) {
      light(PX(aim.d, aim.e), top(0) + 3, PZ(aim.d, aim.e), 14, 26, 0.12, FLAME);
      shake(0.35);
    }
  }
  if (t > HN.out && t < HN.blow + 0.9 && tick(15)) for (let i = 0; i < 2; i++) {
    const [d, e] = [(rnd(n, 21 + i) - 0.5) * 15, (rnd(n, 23 + i) - 0.5) * 20];
    card({ book: 'fire', loop: 26, phase: rnd(n, 25) * 32, x: PX(d, e), y: top(e) - 0.2, z: PZ(d, e), size: 1.3 + 1.4 * rnd(n, 26), tall: 1.4, life: 0.6, face: 'stand', color: FLAME, hot: 0.3 });
    if (tick(8)) light(c.ax, y0 + 6, c.az, 9, 26, 0.16, FLAME);
  }

  // ---- The letters.
  LETTERS.forEach(([m, d, e, at], i) => {
    if (t < at - 0.3 || gone >= 1) return;
    const k = easeIn(seg(at - 0.3, at));
    const T = 4.3;
    const wob = t > at ? 0.13 * Math.exp(-(t - at) * 5) * Math.sin((t - at) * 26) : 0;
    const y = lerp(top(e) + 21, top(e) - 0.05, k);
    const l = prop(20 + i, 'cardletter', PX(d, e), y, PZ(d, e), T * (t > at && t < at + 0.08 ? 0.94 : 1), 1, FLAME);
    Object.assign(l, { m, nx: -sx, nz: -cz, ny: wob + (rnd(i, 61) - 0.5) * 0.14, h: 0.05, k: 0.98 * seg(HN.blow + 0.15, HN.blow + 1.5) * (0.85 + 0.15 * rnd(i, 62)) });
    if (on(at) && at < HN.blow) {
      sound('slam', PX(d, e), PZ(d, e), 200, 1);
      sound('drum', PX(d, e), PZ(d, e), 200, 1);
      shake(1.1);
      punch(0.6);
      shock(PX(d, e), PZ(d, e), 14, 0.45, 0, WARM);
      card({ tile: 'puffRing', x: PX(d - 0.6, e), y: top(e) + 0.3, z: PZ(d - 0.6, e), size: 4, grow: 2.4, life: 0.4, face: 'ground', color: WARM, hot: 0.2 });
      sparks(PX(d - 0.8, e), top(e) + 0.4, PZ(d - 0.8, e), 16, 9, { life: 0.8, size: 0.22, color: WARM, fadeTo: FLAME, gravity: 9 });
    }
  });

  // ---- Those on it: under the leaf; at the foot of the castle; and one to a letter.
  const count = c.victims.length;
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', HN.end, true);
    // (The boss has the last letter; the rest, the others.)
    const which = v.big || (count === 1 && i === 0) ? 5 : i % 5;
    const [, ld, le, at] = LETTERS[which];
    for (const [w, k] of [[HN.over, 0.04], [HN.real + 0.15, 0.09], [HN.real + 0.6, 0.09], [HN.real + 1.05, 0.09], [Math.min(at, HN.blow - 0.1), 0.13]] as const) if (on(w)) {
      chip(v, k);
      if (w > HN.over) hitFx(vx(v), midY(v), vz(v), 1.9, FLAME);
    }
    if (t >= HN.blow) {
      fell(v, HN.blow, 5, 1);
      return;
    }
    const q = { a: i * 2.4, r: (count > 1 ? 1.8 : 0.6) + 1.05 * Math.sqrt(i) };
    let d = Math.cos(q.a) * q.r - 2.2;
    let e = Math.sin(q.a) * q.r * 1.25;
    // (The biggest of them out to the side: it's not him they've come to see.)
    if (v.big) [d, e] = [lerp(d, -1, sm(seg(HN.turn, HN.over))), lerp(e, -7, sm(seg(HN.turn, HN.over)))];
    // Away from it, all over the page; and back to where their letter's theirs.
    const run = v.big ? 0 : seg(HN.breath + 0.05, HN.breath + 0.5) * (1 - sm(seg(HN.out, HN.out + 0.3)));
    const a = t * (i % 2 ? 2.6 : -2.9) + i * 1.7;
    d = lerp(d, -4 + 2.6 * Math.cos(a) * (0.6 + 0.4 * rnd(i, 3)), run);
    e = lerp(e, 6.4 * Math.sin(a) * (0.6 + 0.4 * rnd(i, 4)), run);
    const go = sm(seg(HN.out, HN.out + 0.32 + 0.3 * rnd(i, 5)));
    d = lerp(d, ld - 0.25 - (i > 5 ? 0.8 : 0), go);
    e = lerp(e, le + (i > 5 ? 1.5 : 0), go);
    const hop = 2.6 * Math.sin(Math.PI * seg(HN.over - 0.42, HN.over + 0.1)) + 0.5 * Math.sin(Math.PI * seg(HN.roar, HN.roar + 0.25));
    const flat = t >= at;
    const y = top(e) + hop;
    if (v.big) seize(v, PX(d, e), y, PZ(d, e));
    else {
      hold(v, PX(d, e), 0, PZ(d, e), flat);
      v.y = y + (flat ? 0.15 : 0);
    }
    const back = Math.atan2(-sx, -cz);
    v.u.yaw = run > 0.02 && t < HN.out ? Math.atan2(PX(0, Math.cos(a) * (i % 2 ? 1 : -1)) - PX(0), PZ(0, Math.cos(a) * (i % 2 ? 1 : -1)) - PZ(0)) : t > HN.pop + 0.4 && t < HN.out ? back + Math.PI + 0.35 * Math.sin(t * 3 + i) : back + 0.4 * Math.sin(t * 7 + i);
    const flap = Math.floor(t * 6 + i) % 2 === 0;
    v.stance = flat ? flow(t, [[at, FLAT]]) : flow(t, [[0, flap ? PANIC : THROWN], [HN.turn, flap ? PANIC : THROWN], [HN.turn + 0.3, CRANED], [HN.over - 0.35, CRANED], [HN.over - 0.2, THROWN], [HN.over + 0.25, WARY], [HN.rise, WARY], [HN.up, CRANED], [HN.roar, CRANED], [HN.roar + 0.1, THROWN], [HN.roar + 0.55, WARY], [HN.breath, WARY], [HN.breath + 0.1, flap ? PANIC : THROWN], [HN.out, flap ? PANIC : THROWN], [HN.out + 0.35, WARY], [Math.max(HN.out + 0.4, at - 0.35), WARY], [Math.max(HN.out + 0.5, at - 0.2), CRANED]]);
  });

  // ---- D.
  if (on(HN.blow)) {
    const [, d, e] = LETTERS[5];
    frame(0.06, WARM);
    impact(0.17);
    flash(0.6);
    shake(2.2);
    punch(1.3);
    lines(1);
    sound('explosion', c.ax, c.az, 230, 1);
    sound('slam', c.ax, c.az, 230, 1);
    sound('finisher', c.ax, c.az, 230, 1);
    shock(PX(d, e), PZ(d, e), 44, 0.8, 0, WARM);
    card({ tile: 'puffRing', x: PX(d - 0.6, e), y: top(e) + 0.4, z: PZ(d - 0.6, e), size: 8, grow: 3, life: 0.5, face: 'ground', color: WARM, hot: 0.4 });
    light(PX(-2), y0 + 5, PZ(-2), 24, 50, 0.8, FLAME);
    each((v, i) => {
      if (!v.big) {
        const [, ld, le] = LETTERS[i % 5];
        hold(v, PX(ld - 1.4, le), 0, PZ(ld - 1.4, le));
        v.y = top(le) + 0.5;
      }
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 2.6, FLAME);
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      fling(v, PX(6), PZ(6), 6 + 4 * rnd(i, 1), 8 + 4 * rnd(i, 2), 0.08);
    });
    for (let i = 0; i < 12; i++) {
      const [dd, ee] = [(rnd(i, 71) - 0.5) * 15, (rnd(i, 72) - 0.5) * 20];
      card({ book: 'blast', x: PX(dd, ee), y: top(ee) + 0.6, z: PZ(dd, ee), size: 3 + 3 * rnd(i, 73), life: 0.55, delay: 0.03 * i, color: FLAME, hot: 0.4, vy: 3 });
      sparks(PX(dd, ee), top(ee) + 0.5, PZ(dd, ee), 8, 10, { life: 1.4, size: 0.3, color: '#fff0c0', fadeTo: FLAME, gravity: 5, drag: 0.6 });
    }
  }
  if (t > HN.blow && t < HN.shut && tick(14)) sparks(PX((rnd(n, 5) - 0.5) * 15), y0 + 1 + 4 * rnd(n, 7), PZ((rnd(n, 5) - 0.5) * 15), 3, 2, { life: 1.6, size: 0.2, color: WARM, fadeTo: FLAME, gravity: -2, drag: 1 });
  if (on(HN.shut)) {
    const g = gripL();
    sound('slam', p.x, p.z, 60, 0.6);
    sound('page', p.x, p.z, 60, 1);
    shake(0.12);
    card({ tile: 'puffRing', x: g.x, y: g.y + 0.4, z: g.z, size: 0.7, grow: 2.2, life: 0.4, color: WARM, hot: 0.2 });
    sparks(g.x, g.y + 0.4, g.z, 10, 2.4, { life: 0.8, size: 0.1, color: WARM, fadeTo: FLAME, gravity: -1, drag: 1 });
  }

  // ---- The shots.
  if (t < HN.turn - 0.03) {
    const k = seg(0, HN.turn);
    const o = eye(AT + lerp(2.7, 2.3, k), lerp(-1.2, -0.8, k), 1.55, 0.9);
    camAt(o.x, o.y, o.z, p.x, up(0.68), p.z, -4, 0.02);
    key(3.2, '#ffdcae', 6);
    if (on(HN.lick + 0.05)) card({ tile: 'glint', ...grip(), size: 0.7, life: 0.2, color: '#ffffff', hot: 1 });
  } else if (t < HN.over + 0.12) {
    // Over the caster's shoulder: the leaf, coming over.
    const k = sm(seg(HN.turn - 0.03, HN.over));
    const o = eye(AT - lerp(5, 7, k), lerp(3.4, 2.2, k), lerp(3.2, 5.4, k), 1.2);
    camAt(o.x, o.y, o.z, PX(0), y0 + lerp(3.4, 4.2, k), PZ(0), 12, 0.03);
    key(2.4, '#ffdcae', 26);
  } else if (t < HN.roar - 0.14) {
    // Down on the page, with them: up it goes.
    const k = sm(seg(HN.over + 0.12, HN.up));
    camAt(PX(lerp(-8.6, -9.6, k), lerp(5.4, 4, k)), top(4) + lerp(1.1, 1.5, k), PZ(lerp(-8.6, -9.6, k), lerp(5.4, 4, k)), PX(lerp(2, 4, k)), y0 + lerp(2.6, 6.4, k), PZ(lerp(2, 4, k)), 16, -0.04);
    key(2.6, '#ffdcae', 26);
  } else if (t < HN.breath - 0.25) {
    // Its face.
    const k = easeOut(seg(HN.roar - 0.14, HN.breath - 0.25));
    camAt(PX(mouth.d - lerp(7.4, 8.6, k), -2.8), y0 + 7.8, PZ(mouth.d - lerp(7.4, 8.6, k), -2.8), PX(5.4, 0), y0 + 9.7, PZ(5.4, 0), 10, 0.06);
    key(2.8, '#ffdcae', 14);
  } else if (t < HN.out + 0.12) {
    // From the side: it, and them, and what's between.
    const k = seg(HN.breath - 0.25, HN.out);
    camAt(PX(lerp(-11, -12.6, k), lerp(9.6, 6.6, k)), y0 + lerp(3.9, 5.2, k), PZ(lerp(-11, -12.6, k), lerp(9.6, 6.6, k)), PX(0.6, -0.4), y0 + 4.6, PZ(0.6, -0.4), 10, -0.03);
    key(2.4, '#ffc890', 26);
  } else if (t < HN.blow + 0.8) {
    // So it can be read.
    const k = seg(HN.out + 0.12, HN.blow);
    const b = easeOut(seg(HN.blow, HN.blow + 0.8));
    camAt(PX(-15.5 + 1.4 * k - 1.4 * b), y0 + 13 - 0.8 * k + 0.6 * b, PZ(-15.5 + 1.4 * k - 1.4 * b), PX(0.4), y0 + 2.2, PZ(0.4), 6, 0);
    key(2.6, '#ffc890', 26);
  } else {
    // And that's that.
    const k = sm(seg(HN.blow + 0.8, HN.end));
    const o = eye(AT + lerp(3.1, 2.5, k), lerp(1.7, 1.1, k), 1.45, 0.85);
    camAt(o.x, o.y, o.z, p.x, up(0.63), p.z, -5, -0.02);
    key(3.2, '#ffdcae', 6);
  }
}
defineMove('happilynever', 'Happily Never After', happilynever, HN.end, 18, 8);
setBlast('happilynever', 28);
