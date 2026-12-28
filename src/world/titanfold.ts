/* Titanfold: Rend Reality coming in on Hundredfold Palms (see duets.ts). The last palm goes through whoever it's on and cracks the sky
   behind the caster; the hands on the other side come through over their shoulders, and copy them: whatever the caster does,
   they do, as big as houses. (palms.ts has what comes before; props21.ts the tear and the hands.) */
import { act, apart, aside, bareHands, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, solo, sound, sparks, st, stand, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { BLOOD, BLOOD_CORE } from './moves7';
import { CRANED, FLAT, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const PALM = '#2fb8ff';
const PALM_CORE = '#e4fbff';
const DUST = '#b5a08c';

export const TF = {
  crack: 0.5, // out of the palm that's on him, and back over the caster's head
  tear: 0.78, // and up the sky behind them
  come: 1.35, // the hands, through it, over their shoulders
  try: 2.1, // one hand's put up; and so is the other
  fist: 2.6, // and shut
  four: 3.2,
  eight: 4.55,
  sixteen: 5.85,
  wide: 6.95, // arms out
  blow: 7.97, // and together
  part: 8.75,
  bow: 9.35, // a palm to a palm
  gone: 9.9,
  end: 11.2,
};

const HELD: Partial<Stance> = { drop: 0.5, lean: 0.28, hip: 0.5, twist: 0.7, r: [0.05, 0.1, 1], l: [0.6, -0.2, -0.65], rp: 1, lp: 0.5, rf: [-0.3, 0, 0.95], lf: [0.4, 0, -0.9], nod: -0.15 };
const READY: Partial<Stance> = { drop: 0.32, lean: 0.12, r: [-0.45, 0.05, 0.6], l: [0.45, 0.05, 0.6], rp: 0.9, lp: 0.9, rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.25], nod: -0.1 };
/** One hand held up to look at. */
const SHOWN: Partial<Stance> = { drop: 0.1, r: [-0.5, 0.75, 0.35], l: [0.38, -0.85, 0.1], rp: 1, rf: [-0.4, 0, 0.12], lf: [0.4, 0, -0.1], nod: -0.25, look: -0.4 };
const SHUT: Partial<Stance> = { ...SHOWN, rp: 0, r: [-0.45, 0.6, 0.45] };
const RIGHT: Partial<Stance> = { drop: 0.45, lean: 0.4, hip: 0.45, twist: 0.6, r: [0.1, -0.05, 1], l: [0.6, 0.55, -0.4], rp: 1, lp: 0.7, rf: [-0.35, 0, 0.8], lf: [0.45, 0, -0.7], nod: -0.25 };
const LEFT: Partial<Stance> = { drop: 0.45, lean: 0.4, hip: -0.45, twist: -0.6, l: [-0.1, -0.05, 1], r: [-0.6, 0.55, -0.4], lp: 1, rp: 0.7, lf: [0.35, 0, 0.8], rf: [-0.45, 0, -0.7], nod: -0.25 };
const WIDE: Partial<Stance> = { drop: 0.35, lean: -0.22, r: [-0.98, 0.2, -0.1], l: [0.98, 0.2, -0.1], rp: 0.8, lp: 0.8, rf: [-0.6, 0, 0.25], lf: [0.6, 0, -0.2], nod: -0.25 };
const CLAPPED: Partial<Stance> = { drop: 0.5, lean: 0.35, r: [0.18, 0, 0.92], l: [-0.18, 0, 0.92], rp: 0.5, lp: 0.5, rf: [-0.6, 0, 0.3], lf: [0.6, 0, -0.25], nod: 0.05 };
const PARTED: Partial<Stance> = { drop: 0.2, lean: 0.08, r: [-0.5, -0.05, 0.75], l: [0.5, -0.05, 0.75], rp: 0.7, lp: 0.7, rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.15], nod: 0.1 };
const THANKED: Partial<Stance> = { drop: 0.06, lean: 0.3, r: [0.28, 0.1, 0.5], l: [-0.28, 0.1, 0.5], rp: 1, lp: 1, rf: [-0.3, 0, 0.05], lf: [0.3, 0, -0.05], nod: 0.5 };
const EASED: Partial<Stance> = { drop: 0.04, r: [-0.32, -0.9, 0.08], l: [0.32, -0.9, 0.08], rf: [-0.32, 0, 0.1], lf: [0.32, 0, -0.08], nod: -0.05 };

interface Hit { at: number; side: 1 | -1; pair: number; d: number; e: number }
/** Every blow of it: by which hand (1: the caster's left), of which pair, and where it comes down. */
const HITS: Hit[] = (() => {
  const out: Hit[] = [];
  for (let i = 0; i < 4; i++) out.push({ at: TF.four + 0.14 + i * 0.32, side: i % 2 ? 1 : -1, pair: 0, d: [0.5, -0.8, 1.6, 0][i], e: [-3, 3, -3.4, 3.2][i] });
  for (let i = 0; i < 8; i++) out.push({ at: TF.eight + 0.12 + i * 0.15, side: i % 2 ? 1 : -1, pair: i % 4 < 2 ? 0 : 1, d: ((i * 7) % 5) - 1.6, e: (i % 2 ? 1 : -1) * (2.4 + ((i * 3) % 4) * 0.7) });
  for (let i = 0; i < 16; i++) out.push({ at: TF.sixteen + 0.1 + i * 0.062, side: i % 2 ? 1 : -1, pair: Math.floor(i / 2) % 4, d: ((i * 5) % 7) - 3, e: (i % 2 ? 1 : -1) * (1.6 + ((i * 3) % 5) * 0.95) });
  return out;
})();
const S = 7.4; // how long one of the hands is

/**
 * Titanfold. The palm's still on him. Out of it a crack runs back over the caster's head and up the sky, and it opens on a black sun;
 * and out of that come two hands, over their shoulders, and stop. The caster puts a hand up. So does it. The caster shuts it. So
 * does it. Then four, eight, sixteen, more hands coming through for each; and then the caster opens their arms, and the
 * hands go out to either side of everybody there, and the caster claps.
 */
function titanfold() {
  const { c, t, sx, cz, tick, n } = stage();
  const f0 = c.victims[0];
  if (c.mem[1] === undefined) {
    // (Where the palm has them: five on from where the first of them stood, as palms.ts has it.)
    c.mem[1] = (f0 ? f0.hx : c.ax) + sx * 5;
    c.mem[2] = (f0 ? f0.hz : c.az) + cz * 5;
    c.mem[3] = ground(c.mem[1], c.mem[2]);
  }
  const g0 = c.mem[3];
  const PX = (d: number, e = 0) => c.mem[1] + sx * d + cz * e;
  const PZ = (d: number, e = 0) => c.mem[2] + cz * d - sx * e;
  const lens = (d: number, e: number, h: number, low = 0.7) => ({ x: PX(d, e), y: Math.max(ground(PX(d, e), PZ(d, e)) + low, g0 + h), z: PZ(d, e) });
  const size = f0 ? f0.u.def.scale : 1;
  const open = sm(seg(TF.tear, TF.come + 0.15)) * (1 - easeIn(seg(TF.gone, TF.gone + 0.55)));
  c.color = t < TF.crack ? PALM : BLOOD;
  c.core = t < TF.crack ? PALM_CORE : BLOOD_CORE;
  bareHands();
  slow(t < TF.end - 0.9 ? 0.03 : 0.4);
  if (t < TF.end - 0.3) apart();
  if (t < TF.tear && f0) solo(f0);
  else if (t < TF.four - 0.12 || t > TF.part + 0.35) aside();
  else showAll();
  const after = seg(TF.gone + 0.1, TF.end - 0.4);
  dark(t < TF.crack ? 0.55 : 0.55 * (1 - sm(after)), t < TF.crack ? '#040a18' : '#12040a');
  drain(0.55 * sm(seg(TF.tear, TF.come)) * (1 - sm(after)));

  // ---- The caster.
  const line: Beat[] = [[0, HELD], [TF.crack, HELD], [TF.crack + 0.07, { ...HELD, lean: 0.45, drop: 0.6 }], [TF.tear, HELD]];
  line.push([TF.tear + 0.02, READY, 'cut'], [TF.come + 0.35, READY], [TF.try, SHOWN], [TF.fist, SHOWN], [TF.fist + 0.14, SHUT], [TF.four - 0.3, SHUT], [TF.four - 0.06, { ...LEFT, r: [-0.75, 0.6, -0.4] }]);
  HITS.forEach((h, i) => {
    const s = h.side > 0 ? LEFT : RIGHT;
    line.push([h.at - 0.02, s]);
    const next = HITS[i + 1]?.at ?? TF.wide;
    if (next - h.at > 0.12) line.push([h.at + 0.07, s]);
  });
  line.push([TF.wide + 0.4, WIDE], [TF.blow - 0.16, { ...WIDE, lean: -0.3 }], [TF.blow - 0.02, CLAPPED], [TF.part, CLAPPED], [TF.part + 0.35, PARTED], [TF.bow - 0.1, PARTED], [TF.bow + 0.15, THANKED], [TF.gone + 0.35, THANKED], [TF.gone + 0.9, EASED]);
  pose(flow(t, line));
  const back = -6.6;
  const [cd, ce] = t < TF.tear ? [-1.02 * size, 0] : [back, 0];
  stand(PX(cd, ce), PZ(cd, ce), c.yaw);
  if (on(0)) act('Idle', TF.end, true);
  const p = st.p;

  // ---- The tear, behind them.
  const D = -10.5;
  const [L, W] = [19, 12.5];
  const oy = g0 + 14;
  const shut = seg(TF.gone + 0.1, TF.gone + 0.65);
  if (t > TF.tear && shut < 1) {
    const grow = easeOut(seg(TF.tear, TF.tear + 0.45)) * (1 - easeIn(seg(TF.gone + 0.4, TF.gone + 0.65)));
    const pr = prop(0, 'rend', PX(D), lerp(g0 + 0.5, oy, grow), PZ(D), L * Math.max(0.03, grow), 1, BLOOD);
    Object.assign(pr, { ty: g0, tz: W, h: 0.02 + 0.98 * open + 0.012 * Math.sin(t * 7), k: c.yaw + Math.PI, m: 1, nx: sx, nz: cz });
    light(PX(D + 3), g0 + 9, PZ(D + 3), 5 + 13 * open, 34, 0.08, BLOOD);
    if (t < TF.tear + 0.45) sparks(PX(D), pr.y + pr.r * 0.9, PZ(D), 5, 7, { life: 0.7, size: 0.5, color: '#ffffff', fadeTo: BLOOD, gravity: 7, drag: 1 });
    // What's loose goes in.
    if (tick(24) && t > TF.come && t < TF.gone) {
      const [e, d, T] = [(rnd(n, 1) - 0.5) * 26, 10 * rnd(n, 2) - 3, 0.8];
      const [fx, fz, y] = [PX(d, e), PZ(d, e), 0.5 + 3 * rnd(n, 3)];
      card({ tile: 'debris', smoke: true, x: fx, y: g0 + y, z: fz, size: 0.25 + 0.4 * rnd(n, 4), life: T, vx: (PX(D, e * 0.4) - fx) / T, vy: (12 - y) / T, vz: (PZ(D, e * 0.4) - fz) / T, spin: 6, color: '#3a2a2a' });
    }
  }

  // ---- The hands: of each pair, one; and of each hand, its last blow and the one after.
  const raised = (side: number, k: number): [number[], number[], number[]] => [
    // (Its elbow, its wrist, and the way its palm's turned; `k` which pair: each a little further out and up.)
    [-15, side * (7.5 + 1.6 * k), 8 + 3 * k],
    [-6.2, side * (6.4 + 1.9 * k), 14.5 + 2.2 * k],
    [1, 0, -0.1],
  ];
  const struck = (h: Hit): [number[], number[], number[]] => [
    [-17, h.e * 0.9 + h.side * 2.2, 8.5],
    [h.d - 4.4, h.e, 2.7],
    [0.25, 0, -1],
  ];
  const show = (slot: number, side: number, e: number[], w: number[], f: number[], curl: number, heat: number, s = S, a = 1) => {
    const h = propTo(slot, 'titanhand', PX(e[0], e[1]), g0 + e[2], PZ(e[0], e[1]), PX(w[0], w[1]), g0 + w[2], PZ(w[0], w[1]), s, a, BLOOD);
    Object.assign(h, { h: curl, k: heat, m: side > 0 ? -2 : 2, nx: sx * f[0] + cz * f[1], ny: f[2], nz: cz * f[0] - sx * f[1] });
    return h;
  };
  const mix = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k);
  for (let q = 0; q < 4; q++) for (const side of [1, -1] as const) {
    const first = q === 0 ? TF.come : q === 1 ? TF.eight - 0.35 : TF.sixteen - 0.35 + 0.06 * q;
    if (t < first || t > TF.gone + 0.5) continue;
    const slot = 2 + q * 2 + (side > 0 ? 0 : 1);
    let [e, w, f] = raised(side, q);
    let curl = 0.1 + 0.05 * Math.sin(t * 2.4 + q + side);
    let heat = 0.35;
    // Out of the dark, and stopped.
    const come = q ? easeOut(seg(first, first + 0.3)) : sm(seg(first + (side > 0 ? 0.1 : 0), first + 0.55 + (side > 0 ? 0.1 : 0)));
    w = mix([D - 6, side * 4, 11 + q * 2], w, come);
    e = mix([D - 20, side * 4, 8], e, come);
    if (!q) curl = lerp(0.7, curl, sm(seg(first + 0.3, first + 0.75)));
    // The one that's copying: up when theirs is, and shut when theirs is. The other hangs back.
    if (!q && t < TF.four) {
      const up = sm(seg(TF.try - 0.22, TF.try + 0.12)) * (1 - sm(seg(TF.four - 0.3, TF.four)));
      if (side < 0) {
        w = mix(w, [-5.6, -5.2, 17.5], up);
        e = mix(e, [-13, -8, 7], up);
        curl = lerp(curl, 1, easeOut(seg(TF.fist + 0.1, TF.fist + 0.3)) * (1 - sm(seg(TF.four - 0.28, TF.four - 0.05))));
        heat = 0.35 + 0.5 * seg(TF.fist + 0.1, TF.fist + 0.3);
      } else {
        w = mix(w, [-9, 9, 6.5], up);
        e = mix(e, [-18, 9, 12], up);
      }
    }
    // Its blows.
    let last: Hit | null = null;
    let next: Hit | null = null;
    for (const h of HITS) {
      if (h.side !== side || h.pair !== q) continue;
      if (h.at <= t) last = h;
      else if (!next) next = h;
    }
    const gap = Math.min(0.5, (next?.at ?? 99) - (last?.at ?? -99));
    if (last) {
      const s = struck(last);
      const lift = sm(seg(last.at + gap * 0.22, last.at + gap * 0.72));
      [e, w, f] = [mix(s[0], e, lift), mix(s[1], w, lift), mix(s[2], f, lift)];
      curl = lerp(0.02, curl, lift);
      heat = lerp(1, heat, lift);
    }
    if (next && t > next.at - 0.13) {
      const s = struck(next);
      const k = easeIn(seg(next.at - 0.13, next.at));
      [e, w, f] = [mix(e, s[0], k), mix(w, s[1], k), mix(f, s[2], k)];
      heat = 0.8;
    }
    if (t > TF.wide - 0.05) {
      if (q) {
        // (The rest go back in.)
        const k = easeIn(seg(TF.wide, TF.wide + 0.45));
        if (k >= 1) continue;
        w = mix(w, [D - 5, side * 5, 12 + q], k);
        e = mix(e, [D - 20, side * 5, 9], k);
      } else {
        // Out wide of all of them, and up on their edges; and together.
        const out = sm(seg(TF.wide, TF.wide + 0.6));
        const draw = sm(seg(TF.blow - 0.4, TF.blow - 0.13));
        const clap = easeIn(seg(TF.blow - 0.13, TF.blow));
        const part = sm(seg(TF.part, TF.part + 0.45));
        const bow = sm(seg(TF.bow, TF.bow + 0.3));
        const away = easeIn(seg(TF.gone, TF.gone + 0.42));
        const E = lerp(lerp(12.5 + 1.8 * draw, 1.25, clap), 6.5, part);
        w = mix(w, [-4.6, side * E, 3.6], out);
        e = mix(e, [-17, side * lerp(15, 7, clap), 8.5], out);
        f = mix(f, [0.12, -side, 0.05], out);
        curl = lerp(curl, lerp(0.12, 0, clap), out);
        heat = lerp(heat, lerp(0.45 + 0.4 * draw, 1, clap) * (1 - 0.6 * part), out);
        // (Up, palm to palm, over the caster; and back where they came from.)
        w = mix(w, [-6.8, side * 1.15, 11.5], bow);
        e = mix(e, [-13, side * 6.5, 5], bow);
        w = mix(w, [D - 6, side * 2, 13], away);
        e = mix(e, [D - 20, side * 4, 10], away);
      }
    }
    show(slot, side, e, w, f, curl, heat, q ? S * 0.92 : S * (1 + 0.14 * sm(seg(TF.wide, TF.wide + 0.5))));
  }

  // ---- What they sound like, and what they do to the ground.
  if (on(TF.crack)) {
    frame(0.06, BLOOD_CORE);
    shake(0.9);
    punch(0.6);
    sound('hit_heavy', p.x, p.z, 140, 1);
    sound('cast_ice', p.x, p.z, 140, 1);
    if (f0) {
      const [x, y, z] = [PX(-0.45 * size), g0 + 1.25 * size, PZ(-0.45 * size)];
      hitFx(x, y, z, 2.4, BLOOD);
      chip(f0, 0.03);
    }
  }
  if (t > TF.crack && t < TF.tear && f0) {
    // It runs back along the arm, over their head, and away up behind them.
    const at = (k: number, i: number) => ({ d: lerp(-0.4 * size, D, k), h: 1.25 * size + 9 * k * k + (rnd(i, 7) - 0.5) * 0.5 * k, e: (rnd(i, 8) - 0.5) * 1.3 * k });
    const k = seg(TF.crack, TF.tear);
    for (let i = 0; i < 9; i++) {
      if (i / 9 > k) break;
      const [a, b] = [at(i / 9, i), at((i + 1) / 9, i + 1)];
      const w = propTo(12 + i, 'wire', PX(a.d, a.e), g0 + a.h, PZ(a.d, a.e), PX(b.d, b.e), g0 + b.h, PZ(b.d, b.e), 0.16, 1, BLOOD);
      Object.assign(w, { h: 0, k: 0.8, m: 0.25, nx: i, nz: 0 });
    }
  }
  if (on(TF.tear)) {
    crush(PX(back + 1), PZ(back + 1), 7); // (nothing's left standing in front of it)
    flash(0.35);
    shake(0.8);
    lines(0.7);
    sound('finisher', PX(D), PZ(D), 160, 0.9);
    sound('swing_heavy', PX(D), PZ(D), 160, 1);
  }
  if (on(TF.tear + 0.35)) sound('portal_open', PX(D), PZ(D), 160, 1);
  if (on(TF.come + 0.1)) sound('rumble', PX(D), PZ(D), 160, 1);
  if (on(TF.come + 0.6)) {
    shake(0.5);
    sound('slam', PX(D), PZ(D), 160, 0.6);
  }
  if (on(TF.try)) sound('dive', p.x, p.z, 160, 0.6);
  if (on(TF.fist + 0.24)) {
    shake(0.7);
    sound('slam', p.x, p.z, 160, 0.9);
    sound('rumble', p.x, p.z, 160, 0.6);
  }
  HITS.forEach((h, i) => {
    if (!on(h.at)) return;
    const k = i < 4 ? 1 : i < 12 ? 0.72 : 0.5;
    const [x, z] = [PX(h.d, h.e), PZ(h.d, h.e)];
    shake(0.95 * k + 0.1);
    punch(0.5 * k);
    if (i < 4) frame(0.035, BLOOD_CORE);
    if (i < 4 || i % 3 === 0) sound('slam', x, z, 150, 0.75 * k + 0.2);
    if (i < 12 && i % 2 === 0) sound('blast_earth', x, z, 150, 0.7 * k);
    shock(x, z, 13 * k + 4, 0.45, 0, i % 2 ? BLOOD : DUST, 'shock');
    shock(x, z, 9 * k + 4, 0.6, 0.03, DUST, 'puffRing');
    for (let j = 0; j < 4; j++) {
      const a = rnd(i, j) * TAU;
      card({ tile: 'smoke', smoke: true, x: x + Math.sin(a) * 2.4, y: ground(x, z) + 0.6, z: z + Math.cos(a) * 2.4, size: 2 * k + 0.8, grow: 2, life: 0.8, vx: Math.sin(a) * 5, vy: 1.6, vz: Math.cos(a) * 5, color: DUST, alpha: 0.45 });
    }
    sparks(x, ground(x, z) + 0.4, z, i < 12 ? 18 : 8, 13, { life: 0.8, size: 0.45, color: '#6a5a4a', fadeTo: '#3a2c26', gravity: 22, drag: 0.4 }, true);
    if (i < 4) {
      crater(x, z, 3.2);
      crush(x, z, 5);
    }
    const share = i < 4 ? 0.03 : i < 12 ? 0.016 : 0.008;
    each((v) => {
      chip(v, share);
      v.u.flash = Math.min(v.u.flash, 0.03);
      if (Math.hypot(vx(v) - x, vz(v) - z) < 4.5) hitFx(vx(v), v.y + v.u.def.scale, vz(v), 1.4 * k + 0.5, i % 2 ? BLOOD : PALM);
    });
  });
  if (on(TF.wide)) sound('cast_whoosh', p.x, p.z, 160, 1);
  if (on(TF.wide + 0.25)) sound('charge', p.x, p.z, 160, 0.9);

  // ---- Those caught.
  const quake = HITS.reduce((k, h) => Math.max(k, t >= h.at ? 1 - seg(h.at, h.at + 0.24) : 0), 0);
  each((v, i) => {
    v.u.yaw = c.yaw + Math.PI;
    v.u.flash = Math.min(v.u.flash, 0.035);
    // (About where they were left; and by the end of it, all in a heap in the middle.)
    const a = i * 2.4;
    const r = i ? 1.5 + 0.72 * Math.sqrt(i) + (v.big ? 1.2 : 0) : 0;
    const heap = 0.6 * sm(seg(TF.blow - 0.1, TF.blow)) + 0.15 * seg(TF.sixteen, TF.wide);
    const [x, z] = [PX(Math.cos(a) * r * (1 - heap), Math.sin(a) * r * 1.25 * (1 - heap)), PZ(Math.cos(a) * r * (1 - heap), Math.sin(a) * r * 1.25 * (1 - heap))];
    const own = (i * 0.37) % 0.2;
    if (t < TF.blow + 0.1) {
      const hop = t > TF.four && t < TF.wide ? 0.75 * quake * (0.5 + rnd(i, Math.floor(t * 5))) : 0;
      seize(v, x, 0, z);
      v.y = ground(x, z) + hop + (t > TF.blow - 0.06 ? 0.9 : 0);
      v.stance = i === 0 && t < TF.tear
        ? { ...flow(0, [[0, { drop: 0.1, lean: 0.95, r: [-0.4, -0.5, 0.75], l: [0.4, -0.6, 0.7], rf: [-0.3, -0.1, 0.35], lf: [0.3, 0, 0.1], nod: 0.6 }]]) }
        : flow(t, [[0, WARY], [TF.come + own, WARY], [TF.come + 0.4 + own, CRANED], [TF.four, CRANED], [TF.four + 0.2, FLAT], [TF.eight, FLAT], [TF.eight + 0.2, HUNG], [TF.eight + 0.45, FLAT], [TF.wide, FLAT], [TF.wide + 0.35 + own, WARY], [TF.wide + 0.6 + own, CRANED], [TF.blow - 0.05, CRANED], [TF.blow, HUNG]]);
      v.look = t > TF.wide + 0.4 && t < TF.blow ? 0.9 * Math.sin(t * 9 + i) : 0;
      return;
    }
    fell(v, TF.blow + 0.1, 3, 0.9);
    if (on(TF.blow + 0.1)) {
      // (Out of the top of it.)
      fling(v, PX(0), PZ(0), 4 + 3 * rnd(i, 21), 15 + 5 * rnd(i, 22), 0.1);
    }
  });
  if (on(TF.blow)) {
    frame(0.09, '#fff4ee');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.2);
    lines(1);
    crush(PX(0), PZ(0), 13);
    crater(PX(0), PZ(0), 7);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), v.y + v.u.def.scale, vz(v), 3 * v.u.def.scale, i % 2 ? BLOOD : PALM);
    });
    shock(PX(0), PZ(0), 70, 1.1, 0, BLOOD_CORE);
    shock(PX(0), PZ(0), 46, 1.2, 0.1, DUST, 'puffRing');
    light(PX(0), g0 + 6, PZ(0), 30, 90, 1, BLOOD_CORE);
    // The air that was between them, out of every side of it.
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU;
      const [dd, y] = [Math.cos(a), Math.sin(a)];
      card({ tile: 'smoke', smoke: true, x: PX(dd * 3), y: g0 + 5 + y * 3, z: PZ(dd * 3), size: 3.4, grow: 2.4, life: 1.1, vx: sx * dd * 20, vy: y * 20, vz: cz * dd * 20, color: DUST, alpha: 0.6 });
    }
    for (let i = 0; i < 4; i++) sparks(PX((i - 1.5) * 3), g0 + 6, PZ((i - 1.5) * 3), 30, 22, { life: 1.3, size: 0.5, color: '#ffffff', fadeTo: i % 2 ? BLOOD : PALM, gravity: 9, drag: 0.8 });
    sound('explosion', PX(0), PZ(0), 200, 1);
    sound('finisher', PX(0), PZ(0), 200, 1);
    sound('slam', PX(0), PZ(0), 200, 1);
  }
  if (t > TF.blow && t < TF.blow + 0.9) {
    // Ring behind ring of it, up and over.
    const k = seg(TF.blow, TF.blow + 0.9);
    for (let j = 0; j < 2; j++) {
      const w = propTo(24 + j, 'gale', PX(0, j ? 0.8 : -0.8), g0 + 5, PZ(0, j ? 0.8 : -0.8), PX(0, j ? 3 : -3), g0 + 5, PZ(0, j ? 3 : -3), 8 + 26 * easeOut(k), 0.9 * (1 - k * k), j ? '#fff0ea' : BLOOD_CORE);
      [w.h, w.k] = [easeOut(Math.min(1, k * 2)), 0];
    }
  }
  if (on(TF.part)) {
    sound('rumble', PX(0), PZ(0), 160, 0.8);
    shake(0.4);
  }
  if (on(TF.gone + 0.6)) {
    // Shut.
    flash(0.25);
    sound('slam', PX(D), PZ(D), 160, 0.9);
    sound('cast_dark', PX(D), PZ(D), 160, 0.8);
    card({ tile: 'light', x: PX(D), y: oy, z: PZ(D), size: 34, stretch: 0.04, life: 0.35, face: 'yaw', yaw: c.yaw, hot: 1, color: BLOOD });
    sparks(PX(D), g0 + 9, PZ(D), 60, 12, { life: 1, size: 0.4, color: '#ffffff', fadeTo: BLOOD, gravity: 6, drag: 1 });
  }

  // ---- The shots.
  /** Somewhere low in front of them, over whatever the land does in between. */
  const near = (d: number, e: number, low: number) => {
    const [x, z] = [PX(d, e), PZ(d, e)];
    let y = p.y + low;
    for (let i = 0; i <= 6; i++) y = Math.max(y, ground(lerp(x, p.x, i / 7), lerp(z, p.z, i / 7)) + 0.75);
    return { x, y, z };
  };
  if (t < TF.tear) {
    // The palm on him, still; and it goes on through.
    const k = sm(seg(0, TF.tear));
    const e = lens(-0.4 * size + 0.3 * k, 3.6 * size - 0.7 * k, 1.35 * size - 0.35 * k, 0.5);
    camAt(e.x, e.y, e.z, PX(-0.85 * size - 0.7 * k), g0 + 1.4 + 0.5 * k, PZ(-0.85 * size - 0.7 * k), -4 + 10 * k, 0.05 * k);
    key(4, t < TF.crack ? '#bfe8ff' : '#ffd0c4', 8);
  } else if (t < TF.try - 0.3) {
    // From the ground in front of them: how much there is behind them.
    const k = sm(seg(TF.tear, TF.try - 0.3));
    const e = lens(0.6 + 2.4 * k, -3 + 0.4 * k, 0.9, 0.5);
    camAt(e.x, e.y, e.z, PX(back - 1), g0 + lerp(4.6, 7.2, k), PZ(back - 1), 20 + 6 * k, 0.02);
    key(4, '#ffe0d8', 9);
  } else if (t < TF.four - 0.12) {
    // One hand; and one hand.
    const k = sm(seg(TF.try - 0.3, TF.four));
    const e = near(back + 6.2 - 0.8 * k, 2.2 - 0.3 * k, 0.75);
    camAt(e.x, e.y, e.z, PX(back + 0.4, -1.9), p.y + 6.2 + 0.5 * k, PZ(back + 0.4, -1.9), 26, 0);
    key(4.5, '#ffe0d8', 8);
  } else if (t < TF.eight - 0.02) {
    // Where they're coming down.
    const k = seg(TF.four - 0.12, TF.eight);
    const e = lens(8.6 + 1.2 * k, -5 + 2.2 * k, 2.4 + 0.5 * k, 0.9);
    camAt(e.x, e.y, e.z, PX(-3), g0 + 5.6, PZ(-3), 24, 0.03);
    light(PX(6, -4), g0 + 7, PZ(6, -4), 12, 26, 0.08, '#ffd8cc');
  } else if (t < TF.sixteen - 0.02) {
    // From the side, over the top of it.
    const k = sm(seg(TF.eight, TF.sixteen));
    const e = lens(3 + 5 * k, 19 - 1.5 * k, 7.5 - 3 * k, 1);
    camAt(e.x, e.y, e.z, PX(-4 + 1.5 * k), g0 + 5.6, PZ(-4 + 1.5 * k), 16, -0.04);
    light(PX(4, 9), g0 + 8, PZ(4, 9), 12, 26, 0.08, '#ffd8cc');
  } else if (t < TF.wide - 0.02) {
    // In front of it all, going back.
    const k = seg(TF.sixteen, TF.wide);
    const e = lens(12 + 4 * k, 4.5 - 4 * k, 2.6 + 1.8 * k, 0.8);
    camAt(e.x, e.y, e.z, PX(-4), g0 + 7.6, PZ(-4), 24, 0.05 * (1 - k));
    light(PX(7), g0 + 8, PZ(7), 12, 26, 0.08, '#ffd8cc');
  } else if (t < TF.part + 0.35) {
    const k = sm(seg(TF.wide, TF.blow));
    const j = easeOut(seg(TF.blow, TF.blow + 0.35));
    const e = lens(15.5 - 2 * k + 6 * j, 0.6, 4 - 0.6 * k + 1.4 * j, 0.9);
    camAt(e.x, e.y, e.z, PX(-4), g0 + 7.4 - 0.9 * k, PZ(-4), 24 - 2 * k, 0);
    light(PX(8), g0 + 8, PZ(8), 12, 26, 0.08, '#ffd8cc');
  } else {
    // And both bow.
    const [d, h, ly, fov] = glide(t, [[TF.part + 0.35, 1.4, 0.8, 5.6, 28], [TF.gone, 1, 0.8, 5.4, 28], [TF.gone + 0.7, -1.6, 0.9, 2.1, 12], [TF.end, -2.4, 0.9, 1.6, 7]]);
    const e = near(d, 1.6, h);
    camAt(e.x, e.y, e.z, PX(back - 0.6), p.y + ly, PZ(back - 0.6), fov, 0);
    key(4, '#ffe4dc', 9);
  }
}
defineMove('titanfold', 'Titanfold', titanfold, TF.end, 22, 14);
setBlast('titanfold', 20);
