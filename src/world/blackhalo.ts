/* Black Halo: Eclipse coming in on Genesis (see duets.ts). There's a new star, brought down over the caster's hands, and it's the only
   light there is; and they shut one of them on it. (spellcuts7.ts leaves things where this finds them; props35.ts has the ring.) */
import { act, apart, aside, bareHands, camAt, card, chip, clamp01, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, gripL, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, streak, up, vanish, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, stage, WARY } from './moves8';
import { floor } from './spells';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffbe3d';
const PALE = '#fff4c8';
const RING = '#ffcf8a';
const VIOLET = '#9a6cff';
const BLACK = '#000001';

export const BH = {
  take: 0.45, // brought down to one hand
  shut: 1.35, // and that's shut
  ring: 2.25, // a line of light, a long way up
  full: 3.15,
  hits: [3.75, 4.2, 4.6, 4.95, 5.25, 5.5, 5.72],
  over: 6.2, // it tips
  flat: 7.1, // and hangs over all of them, like a crown
  low: 8.45, // the fist's brought down, and so is that
  blow: 8.8,
  clear: 9.95,
  open: 10.25, // and it's opened
  end: 12.6,
};

const ALOFT: Partial<Stance> = { drop: 0.12, lean: -0.1, r: [-0.3, 0.93, 0.14], l: [0.3, 0.93, 0.14], rp: -0.4, lp: -0.4, rf: [-0.42, 0, 0.2], lf: [0.42, 0, -0.25], nod: -0.42 };
const HELD: Partial<Stance> = { drop: 0.05, r: [-0.05, 0.22, 0.82], rp: 0.7, l: [0.4, -0.84, 0.04], rf: [-0.32, 0, 0.14], lf: [0.32, 0, -0.14], nod: 0.12 };
const SHUT: Partial<Stance> = { ...HELD, rp: 0, r: [-0.03, 0.18, 0.74], nod: 0.16 };
const CUT_A: Partial<Stance> = { drop: 0.5, lean: 0.35, twist: 0.6, r: [0.45, 0.1, 0.85], l: [0.5, -0.4, -0.6], rf: [-0.5, 0, -0.5], lf: [0.45, 0, 0.55], nod: -0.1 };
const CUT_B: Partial<Stance> = { drop: 0.35, lean: 0.1, twist: -0.8, r: [-0.95, 0.15, 0.2], l: [0.2, 0.1, 0.8], rf: [-0.55, 0, 0.35], lf: [0.5, 0, -0.35], nod: 0 };
const CUT_C: Partial<Stance> = { lean: 0.3, twist: 0.3, r: [0.1, -0.7, 0.75], l: [0.6, 0.6, -0.2], rf: [-0.2, -0.6, -0.55], lf: [0.25, -0.45, 0.5], hang: 1, nod: 0.3 };
const RAISED: Partial<Stance> = { drop: 0.06, lean: -0.12, r: [-0.2, 0.97, 0.1], l: [0.45, -0.8, -0.05], rf: [-0.38, 0, 0.18], lf: [0.38, 0, -0.2], nod: -0.35 };
const LOWERED: Partial<Stance> = { drop: 0.22, lean: 0.2, r: [-0.14, -0.05, 0.85], l: [0.5, -0.72, -0.2], rf: [-0.44, 0, 0.24], lf: [0.44, 0, -0.28], nod: 0.1 };
const CLENCHED: Partial<Stance> = { drop: 0.4, lean: 0.4, twist: 0.25, r: [0.08, -0.4, 0.6], l: [0.6, -0.5, -0.35], rf: [-0.5, 0, 0.3], lf: [0.48, 0, -0.35], nod: 0.2 };
const OPENED: Partial<Stance> = { drop: 0.03, r: [-0.16, -0.22, 0.78], rp: -0.9, l: [0.38, -0.86, 0.04], rf: [-0.3, 0, 0.1], lf: [0.3, 0, -0.1], nod: 0.25 };
/** Shut on it, and looked at. */
const KEPT: Partial<Stance> = { ...OPENED, rp: 0, r: [-0.14, -0.26, 0.74], nod: 0.32 };
const LET_GO: Partial<Stance> = { ...OPENED, lean: -0.12, r: [-0.25, 0.1, 0.85], nod: -0.45 };
/** Those in it, who can't see a thing: hands out in front of them; and struck out of nowhere. */
const BLIND: Partial<Stance> = { drop: 0.18, lean: 0.12, r: [-0.3, 0.1, 0.85], l: [0.35, 0.05, 0.8], rp: 0.7, lp: 0.7, rf: [-0.4, 0, 0.2], lf: [0.4, 0, -0.2], nod: -0.05 };
const REELED: Partial<Stance> = { drop: 0.28, lean: -0.45, twist: 0.5, r: [-0.95, 0.2, 0.1], l: [0.9, 0.4, 0.1], rf: [-0.4, 0, -0.4], lf: [0.42, 0, 0.3], nod: -0.4 };

/**
 * Black Halo (12.6 s, after 13.3 s of Genesis). The star that lit everything is over the caster's hands. They bring it down to one of them, have a look
 * at it, and shut it; and there's no light left at all. Then a line of it, thin as a thread, round something black, a long way up.
 * There's a fight going on under it that nobody can see: only where each blow lands, for as long as it takes to land. Then the
 * ring tips over, and it's hanging over all of them. The fist comes down, and so does the ring. When it's over, they open their hand,
 * and give the day back.
 */
function blackhalo() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = t < BH.shut ? GOLD : RING;
  c.core = PALE;
  bareHands();
  const AT = Math.min(from, -9);
  slow(t < BH.blow ? 0.02 : t < BH.end - 0.9 ? 0.05 : 0.4);
  if (t < BH.end - 0.3) apart();
  // (How long ago the last blow in the dark was; and for a moment, there's light to see by.)
  const hits = BH.hits.filter((h) => t >= h);
  const last = hits.length - 1;
  const lit = last >= 0 && t < BH.over ? Math.exp(-(t - BH.hits[last]) * 13) : 0;
  const shut = seg(BH.shut - 0.12, BH.shut + 0.4);
  const back = easeOut(seg(BH.blow + 0.1, BH.blow + 1.3));
  dark(t < BH.blow ? lerp(0.93, 0.992, shut) - 0.07 * lit : 0.9 * (1 - back), t < BH.shut ? '#1c1006' : BLACK);
  if (t < BH.shut + 0.1) {
    const s = propTo(0, 'cosmos', 0, 0, 0, PX(24) - PX(-8), 17, PZ(24) - PZ(-8), 1, 1 - shut);
    [s.h, s.k, s.m] = [1, 0.8, 0.02 * (13.3 + t) + 0.25];
  }
  // (Nothing to be seen of the world at all: only what there's light on.)
  if (t >= BH.shut + 0.75 && t < BH.flat - 0.1) prop(4, 'murk', PX(46), g0 + 14, PZ(46), 1, 1, '#000003');

  // ---- The caster.
  const S = BH.hits.map((_, i) => {
    // (By one of them, then by another: always the other side.)
    const v = c.victims[(i * 2) % Math.max(1, c.victims.length)];
    const a = i * 2.2 + 0.6;
    const far = v ? 1.25 * v.u.def.scale + 0.35 : 0;
    const [x, z] = v ? [v.hx + Math.sin(a) * far, v.hz + Math.cos(a) * far] : [PX(0), PZ(0)];
    return { v, x, z, yaw: a + Math.PI, up: i % 3 === 2 ? 1.1 * (v?.u.def.scale ?? 1) : 0, how: [CUT_A, CUT_B, CUT_C][i % 3] };
  });
  const fighting = t > BH.hits[0] - 0.12 && t < BH.over - 0.05;
  if (fighting) {
    const i = Math.max(0, last);
    const s = S[i];
    if (last < 0 || t - BH.hits[i] > 0.24) vanish();
    stand(s.x, s.z, s.yaw, s.up);
  } else stand(PX(AT), PZ(AT), c.yaw);
  const line: Beat[] = [[0, ALOFT], [BH.take - 0.3, ALOFT], [BH.take + 0.25, HELD], [BH.shut - 0.15, HELD], [BH.shut, SHUT], [BH.hits[0] - 0.13, SHUT]];
  BH.hits.forEach((h, i) => line.push([h - 0.05, S[i].how, 'cut'], [h + 0.25, S[i].how]));
  line.push([BH.over - 0.04, SHUT, 'cut'], [BH.over + 0.45, RAISED], [BH.flat + 0.2, RAISED], [BH.low, LOWERED], [BH.blow - 0.08, LOWERED], [BH.blow, CLENCHED], [BH.clear - 0.1, CLENCHED], [BH.open - 0.05, KEPT], [BH.open + 0.35, KEPT], [BH.open + 0.6, OPENED], [BH.open + 1.0, OPENED], [BH.open + 1.5, LET_GO]);
  pose(flow(t, line));
  if (on(0)) act('Idle', BH.end, true);
  const p = st.p;
  const h = grip();

  // ---- The star, brought down, and shut in a hand.
  if (t < BH.shut + 0.05) {
    const l = gripL();
    const k = sm(seg(BH.take - 0.3, BH.take + 0.3));
    const y0 = Math.max(h.y, l.y) + 1.0;
    const [x, y, z] = [lerp((h.x + l.x) / 2, h.x + sx * 0.12, k), lerp(y0, h.y + 0.24, k), lerp((h.z + l.z) / 2, h.z + cz * 0.12, k)];
    const close = seg(BH.shut - 0.16, BH.shut);
    const s = prop(1, 'newstar', x, lerp(y, h.y, close), z, lerp(0.62, 0.13, k) * (1 - 0.6 * close), 1, GOLD);
    [s.h, s.k] = [1, 0];
    light(x + sx * 0.3 * k, y + 0.15, z + cz * 0.3 * k, lerp(8, 3.4, k) * (1 - close), lerp(26, 7, k), 0.08, GOLD);
    if (tick(20)) sparks(x, y, z, 1, 0.7, { life: 0.8, size: 0.1, color: '#ffffff', fadeTo: GOLD, drag: 1.5 });
  }
  if (t > BH.shut - 0.1 && t < BH.shut + 0.45) {
    // (It gets out between their fingers, and then it doesn't.)
    const k = 1 - seg(BH.shut, BH.shut + 0.42);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + 0.4;
      streak(h.x, h.y, h.z, h.x + (cz * Math.cos(a)) * 1.3 * k, h.y + Math.sin(a) * 1.3 * k, h.z - sx * Math.cos(a) * 1.3 * k, 0.03 * k, 0.05, i % 2 ? PALE : GOLD);
    }
    card({ tile: 'light', x: h.x, y: h.y, z: h.z, size: 1.1 * k, life: 0.05, hot: 0.8, color: GOLD });
    light(h.x + sx * 0.4, h.y, h.z + cz * 0.4, 2 * k, 4, 0.08, GOLD);
  }
  if (on(BH.take)) sound('shimmer', p.x, p.z, 80, 0.8);
  if (on(BH.shut - 0.05)) sound('block', p.x, p.z, 90, 1);
  if (on(BH.shut)) {
    sound('drum', p.x, p.z, 200, 1);
    sound('cast_dark', p.x, p.z, 160, 0.9);
    shake(0.4);
  }

  // ---- The ring.
  if (t > BH.ring && t < BH.blow) {
    const tip = sm(seg(BH.over, BH.flat));
    const down = sm(seg(BH.flat + 0.2, BH.low));
    const cinch = easeIn(seg(BH.low + 0.05, BH.blow));
    const turn = tip * (Math.PI / 2 - 0.004);
    const size = lerp(lerp(10.5, 8.6, tip), 2.2, cinch);
    const y = lerp(lerp(g0 + 15.5, g0 + 13.5, tip), g0 + 1.5, down);
    const d = lerp(15, 0, tip);
    const r = prop(2, 'corona', PX(d), y, PZ(d), size, 1, RING);
    const up1 = Math.sin(turn);
    Object.assign(r, { nx: -sx * Math.cos(turn), ny: up1, nz: -cz * Math.cos(turn), h: 0.95 + 0.5 * lit + 0.5 * cinch, k: 1 - seg(BH.over + 0.1, BH.over + 0.5), m: easeOut(seg(BH.ring, BH.full)), ty: y + Math.max(1.4 * (1 - seg(BH.ring + 0.1, BH.full + 0.3)), 0.5 * cinch) });
    // (It lights what's near under it, a little; and what it comes down to, a lot.)
    const near = 1.4 + 1.4 * tip + 7 * down + 14 * cinch;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.5;
      light(PX(d + Math.cos(a) * size * 0.7 * tip, Math.sin(a) * size * 0.7), y - 1.5 * tip - 9 * (1 - tip), PZ(d + Math.cos(a) * size * 0.7 * tip, Math.sin(a) * size * 0.7), near, 15, 0.08, RING);
    }
    if (down > 0.1 && tick(20)) {
      const a = rnd(n, 4) * TAU;
      sparks(PX(Math.cos(a) * size, Math.sin(a) * size), y, PZ(Math.cos(a) * size, Math.sin(a) * size), 2, 1, { life: 0.8, size: 0.16, color: '#ffffff', fadeTo: GOLD, gravity: 3, drag: 1 });
    }
  }
  if (on(BH.ring)) sound('shimmer', PX(12), PZ(12), 200, 1);
  if (on(BH.ring + 0.3)) sound('charge', PX(12), PZ(12), 200, 0.5);
  if (on(BH.over)) sound('portal_open', PX(0), PZ(0), 200, 0.8);
  if (on(BH.flat + 0.2)) sound('charge', PX(0), PZ(0), 200, 1);
  if (on(BH.low + 0.05)) sound('dive', PX(0), PZ(0), 200, 0.9);

  // ---- What's going on under it.
  BH.hits.forEach((at, i) => {
    if (!on(at)) return;
    const { v, x, z, yaw } = S[i];
    if (!v) return;
    const [ex, ey, ez] = [v.hx, v.hy + 1.05 * v.u.def.scale, v.hz];
    const [ox, oz] = [Math.cos(yaw), -Math.sin(yaw)];
    const w = 2.6 + 0.5 * v.u.def.scale;
    const tilt = [0.5, -0.7, 1.3][i % 3];
    streak(ex - ox * w, ey - tilt * w * 0.6, ez - oz * w, ex + ox * w, ey + tilt * w * 0.6, ez + oz * w, 0.2, 0.26, i % 2 ? PALE : RING);
    hitFx(ex, ey, ez, 1.9, GOLD);
    light((x + ex) / 2, ey + 1.6, (z + ez) / 2, 13, 13, 0.2, PALE);
    sparks(ex, ey, ez, 14, 8, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 1 });
    chip(v, 0.05);
    v.u.flash = Math.min(v.u.flash, 0.03);
    shake(0.55);
    punch(0.35);
    sound(i % 2 ? 'hit_heavy' : 'hit_spell', ex, ez, 150, 0.9);
    sound('swing_heavy', ex, ez, 150, 0.6);
  });

  // ---- Those caught.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.035);
    if (t >= BH.blow) {
      fell(v, BH.blow, 5, 0.95);
      return;
    }
    let struck = -9;
    BH.hits.forEach((at, j) => t >= at && S[j].v === v && (struck = at));
    // (Blundering about; and knocked about. And drawn in as it shuts.)
    const m = sm(seg(BH.shut + 0.3, BH.hits[0])) * (1 - sm(seg(BH.over, BH.flat)));
    const cinch = easeIn(seg(BH.low, BH.blow));
    const wx = 0.35 * Math.sin(t * 1.3 + i * 2) * m;
    const wz = 0.35 * Math.cos(t * 1.1 + i * 1.7) * m;
    const x = lerp(v.hx + wx, PX(0), 0.45 * cinch);
    const z = lerp(v.hz + wz, PZ(0), 0.45 * cinch);
    hold(v, x, ground(x, z), z);
    v.u.yaw = Math.atan2(PX(AT) - v.hx, PZ(AT) - v.hz) + 1.1 * Math.sin(t * 0.9 + i * 2.3) * m;
    v.look = 0.8 * Math.sin(t * 2.1 + i * 1.9) * m;
    const o = 0.15 * rnd(i, 3);
    v.stance = flow(t, [[0, CRANED], [BH.shut, CRANED], [BH.shut + 0.5 + o, BLIND], [BH.over + 0.2 + o, BLIND], [BH.over + 0.55 + o, CRANED], [BH.low - 0.5 + o, CRANED], [BH.low, FLAT]]);
    if (t - struck < 0.5) v.stance = flow(t - struck, [[0, REELED], [0.22, REELED], [0.5, BLIND]]);
    if (t < BH.take) v.stance = flow(0, [[0, i % 2 ? CRANED : WARY]]);
  });

  // ---- Down it comes.
  if (on(BH.blow)) {
    frame(0.09, '#fff6e0');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.4);
    lines(1);
    crush(PX(0), PZ(0), 13);
    crater(PX(0), PZ(0), 7.5);
    each((v, i) => {
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3 * v.u.def.scale, i % 2 ? GOLD : VIOLET);
      fling(v, PX(0), PZ(0), 8 + (i % 3) * 2, 11 + (i % 2) * 4, 0.12);
    });
    card({ tile: 'column', x: PX(0), y: g0 - 0.5, z: PZ(0), size: 10, tall: 9, life: 0.7, face: 'stand', hot: 1, hold: 0.35, color: GOLD, body: 0.4 });
    card({ tile: 'flare', x: PX(0), y: g0 + 2.5, z: PZ(0), size: 38, grow: 1.4, life: 0.45, hot: 1, color: PALE });
    shock(PX(0), PZ(0), 80, 1.2, 0, PALE);
    shock(PX(0), PZ(0), 52, 1.2, 0.1, GOLD, 'ripples');
    floor('impact', PX(0), PZ(0), 26, 0.6, { grow: 1.8, hot: 1, color: PALE });
    light(PX(0), g0 + 6, PZ(0), 34, 110, 1.2, PALE);
    for (let i = 0; i < 6; i++) sparks(PX(Math.cos(i) * 3), g0 + 1, PZ(0, Math.sin(i) * 3), 30, 23, { life: 1.4, size: 0.42, color: '#ffffff', fadeTo: i % 2 ? GOLD : VIOLET, gravity: 12, drag: 0.4 }, true);
    sound('explosion', PX(0), PZ(0), 220, 1);
    sound('finisher', PX(0), PZ(0), 220, 1);
    sound('cast_light', PX(0), PZ(0), 220, 1);
  }
  if (t > BH.blow && t < BH.clear + 0.4) {
    // Out it goes again, over the whole field, and the day's behind it.
    const k = easeOut(seg(BH.blow, BH.clear + 0.4));
    for (let i = 0; i < 2; i++) {
      const r = prop(2 + i, 'corona', PX(0), g0 + 1.2 + 5 * i * k, PZ(0), 3 + (62 - 26 * i) * k, 1 - seg(BH.blow + 0.5, BH.clear + 0.4), RING);
      Object.assign(r, { nx: -sx * 0.004, ny: 1, nz: -cz * 0.004, h: 1.5 * (1 - 0.5 * k), k: 0, m: 1, ty: r.y });
    }
  }

  // ---- And it's let go.
  if (t > BH.open + 0.45) {
    const k = seg(BH.open + 0.95, BH.end - 0.5);
    const e = easeIn(k);
    const born = easeOut(seg(BH.open + 0.45, BH.open + 0.7));
    if (c.mem[4] === undefined || k <= 0) [c.mem[4], c.mem[5], c.mem[6]] = [h.x + sx * 0.05, h.y + 0.22, h.z + cz * 0.05];
    const [x, y, z] = [c.mem[4] + sx * 16 * e, c.mem[5] + 26 * e, c.mem[6] + cz * 16 * e];
    if (k < 1) {
      const s = prop(1, 'newstar', x, y, z, 0.11 * born + 0.9 * e, 1, GOLD);
      [s.h, s.k] = [1, 0];
      light(x, y + 0.2, z, 2.4 * born + 8 * e, 6 + 40 * e, 0.08, GOLD);
      if (tick(20)) sparks(x, y, z, 1 + Math.floor(3 * clamp01(e * 4)), 0.8, { life: 0.9, size: 0.1 + 0.2 * e, color: '#ffffff', fadeTo: GOLD, gravity: 1, drag: 1.2 });
    }
  }
  if (on(BH.open + 0.5)) sound('shimmer', p.x, p.z, 100, 1);
  if (on(BH.open + 1)) sound('cast_light', p.x, p.z, 120, 0.7);
  if (on(BH.end - 0.5)) {
    flash(0.3);
    const [x, y, z] = [c.mem[4] + sx * 16, c.mem[5] + 26, c.mem[6] + cz * 16];
    card({ tile: 'flare', x, y, z, size: 30, grow: 1.5, life: 0.5, hot: 1, color: PALE });
    shock(x, z, 40, 0.8, 0, PALE);
  }

  // ---- The shots.
  if (t < BH.shut + 0.75) {
    // The hand; and it's shut.
    const k = sm(seg(BH.take - 0.35, BH.take + 0.45));
    aside();
    const [d, e, y, ty] = [lerp(5.2, 2.1, k), lerp(-2.6, -1.25, k), lerp(0.5, 0.86, k), lerp(1.25, 0.82, k)];
    camAt(PX(AT + d, e), Math.max(ground(PX(AT + d, e), PZ(AT + d, e)) + 0.6, up(y)), PZ(AT + d, e), PX(AT + 0.3, -0.1), up(ty), PZ(AT + 0.3, -0.1), lerp(12, -4, k), 0.02);
    key(lerp(4, 1.6, k) * (1 - seg(BH.shut, BH.shut + 0.42)), GOLD, 8);
  } else if (t < BH.hits[0] - 0.1) {
    // Nothing. And then, not nothing.
    const k = seg(BH.shut + 0.75, BH.hits[0]);
    showAll();
    const e = eye(-13.5 + 0.8 * k, 1.5, 1.5, 0.8);
    camAt(e.x, e.y, e.z, PX(10), g0 + 9.5 - 1.2 * k, PZ(10), 18, 0);
  } else if (t < BH.over - 0.05) {
    // By the light of what's being done to them.
    showAll();
    const i = Math.max(0, last);
    const a = [[-9, -5, 2], [-8, 5.5, 1.4], [-9.5, 0.6, 3.2]][Math.floor(i / 2.4) % 3];
    const k = seg(BH.hits[0], BH.over);
    const e = eye(a[0] + 0.8 * k, a[1], a[2], 0.8);
    camAt(e.x, e.y, e.z, PX(2), g0 + 4.2, PZ(2), 18, 0.03 * (i % 2 ? 1 : -1));
  } else if (t < BH.flat - 0.1) {
    // It tips over, on to them.
    const k = sm(seg(BH.over, BH.flat));
    showAll();
    const e = eye(AT - 4.2 - 0.6 * k, 2.4, 1.0, 0.7);
    camAt(e.x, e.y, e.z, PX(3), g0 + lerp(8.6, 7.4, k), PZ(3), 22, 0);
  } else if (t < BH.low - 0.35) {
    // From in there with them.
    const k = sm(seg(BH.flat - 0.1, BH.low - 0.35));
    showAll();
    const e = eye(6.4 - 0.8 * k, -4.6 + 1 * k, 0.8, 0.5);
    camAt(e.x, e.y, e.z, PX(-1.5), g0 + lerp(8.4, 4.4, k), PZ(-1.5), 26, 0.06 * (1 - k));
  } else if (t < BH.blow) {
    // From over it all, and it closes.
    const k = seg(BH.low - 0.35, BH.blow);
    showAll();
    camAt(PX(-12 + k), g0 + 13 - 1.5 * k, PZ(-12 + k), PX(-0.5), g0 + 0.8, PZ(-0.5), 16, -0.05);
  } else if (t < BH.clear + 0.1) {
    const k = easeOut(seg(BH.blow, BH.clear + 0.1));
    showAll();
    const e = eye(-16 - 12 * k, -11 - 5 * k, 4 + 4.5 * k, 1.4);
    camAt(e.x, e.y, e.z, PX(0), g0 + 5.5, PZ(0), 20, 0.05 * (1 - k));
  } else if (t < BH.open + 1.06) {
    // An open hand.
    const k = sm(seg(BH.clear + 0.1, BH.open + 1.06));
    aside();
    const [d, e] = [AT + 2.6 - 0.3 * k, -1.7 + 0.2 * k];
    camAt(PX(d, e), Math.max(ground(PX(d, e), PZ(d, e)) + 0.5, up(0.82)), PZ(d, e), PX(AT + 0.35, -0.1), up(0.72), PZ(AT + 0.35, -0.1), 0, 0);
    key(3.5, '#fff0d0', 8);
  } else {
    // And up it goes.
    const k = sm(seg(BH.open + 1.06, BH.end));
    showAll();
    const [d, e] = [AT - 3.6 - 0.8 * k, 1.5];
    let y = up(0.5);
    for (let i = 0; i <= 5; i++) y = Math.max(y, ground(PX(lerp(d, AT, i / 6), lerp(e, 0, i / 6)), PZ(lerp(d, AT, i / 6), lerp(e, 0, i / 6))) + 0.7);
    camAt(PX(d, e), y, PZ(d, e), PX(AT + 6), lerp(up(1.1), up(1) + 3.8, k), PZ(AT + 6), lerp(10, 27, k), 0);
    key(3.5, '#fff0d0', 8);
  }
}
defineMove('blackhalo', 'Black Halo', blackhalo, BH.end, 22, 14);
setBlast('blackhalo', 40);
