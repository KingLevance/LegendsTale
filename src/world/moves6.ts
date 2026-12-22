/* Stormfang (the Twin Fangs): a blade of blue lightning and a blade of gold, one in each hand, and what they call up out of the
   ground. The game's own from end to end; every stance of it is given limb by limb (see stance.ts), and the blades are
   held in the hands wherever those are (`grip`, `gripL`). */
import { act, actOn, apart, bareHands, bolt, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, gripL, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tumble, up, vx, vz } from './cutaway';
import { defineMove, setBlast, shock } from './moves';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const BLUE = '#2f9bff';
const GOLD = '#ffae1f';
const PALE = '#e4f3ff';
const NIGHT = '#070a1c';

// The stances of the caster.
/** Arms crossed low at the hips; and both blades drawn. */
const CROSSED: Partial<Stance> = { drop: 0.42, lean: 0.4, r: [0.3, -0.6, 0.5], l: [-0.3, -0.5, 0.6], rf: [-0.45, 0, 0.3], lf: [0.45, 0, -0.35], nod: 0.15 };
const DRAWN: Partial<Stance> = { drop: 0.55, lean: 0.35, r: [-0.85, -0.3, 0.05], l: [0.85, -0.3, 0.05], rf: [-0.55, 0, 0.35], lf: [0.5, 0, -0.5], nod: -0.35 };
const COILED: Partial<Stance> = { drop: 0.75, lean: 0.75, twist: 0.25, r: [-0.75, -0.2, -0.55], l: [0.75, -0.2, -0.55], rf: [-0.4, 0, 0.6], lf: [0.4, 0, -0.9], nod: -0.65 };
/** Cutting through someone, one way and the other. */
const CUT_R: Partial<Stance> = { drop: 0.45, lean: 0.55, twist: 0.7, r: [0.35, -0.1, 0.85], l: [0.85, 0.1, -0.4], rf: [-0.3, 0, 0.85], lf: [0.35, 0, -0.9], nod: -0.4 };
const CUT_L: Partial<Stance> = { drop: 0.45, lean: 0.55, twist: -0.7, r: [-0.85, 0.1, -0.4], l: [-0.35, -0.1, 0.85], rf: [-0.35, 0, -0.9], lf: [0.3, 0, 0.85], nod: -0.4 };
/** Sliding to a stop with their back to it all; and the blades brought together. */
const SKID: Partial<Stance> = { drop: 0.8, lean: 0.55, hip: 0.3, twist: -0.3, r: [-0.85, 0.05, -0.35], l: [0.75, -0.35, 0.35], rf: [-0.4, 0, 0.75], lf: [0.45, 0, -0.9], nod: -0.3 };
const PARTED: Partial<Stance> = { drop: 0.3, lean: 0.1, r: [-0.9, 0.1, 0.3], l: [0.9, 0.1, 0.3], rf: [-0.4, 0, 0.35], lf: [0.4, 0, -0.35] };
const CLASHED: Partial<Stance> = { drop: 0.38, lean: 0.22, r: [0.05, 0, 0.72], l: [-0.05, 0.05, 0.68], rf: [-0.42, 0, 0.35], lf: [0.42, 0, -0.35], nod: 0.12 };
const GATHERED: Partial<Stance> = { drop: 0.85, lean: 0.7, r: [-0.6, -0.5, -0.5], l: [0.6, -0.5, -0.5], rf: [-0.35, 0, 0.3], lf: [0.35, 0, -0.3], nod: -0.5 };
/** Going up, turning, both arms out; and at the top, both blades up to the storm. */
const TURNING: Partial<Stance> = { lean: 0.15, twist: 0.35, r: [-0.95, 0.1, 0.1], l: [0.95, -0.1, -0.1], rf: [-0.15, -0.9, -0.3], lf: [0.15, -0.5, 0.45], hang: 1 };
const OFFERED: Partial<Stance> = { lean: -0.25, r: [-0.45, 0.88, 0.1], l: [0.45, 0.88, 0.1], rf: [-0.2, -0.95, -0.1], lf: [0.2, -0.6, 0.35], hang: 1, nod: -0.45 };
const REARED: Partial<Stance> = { lean: -0.4, r: [-0.25, 0.9, -0.35], l: [0.25, 0.9, -0.35], rf: [-0.25, -0.4, -0.5], lf: [0.25, -0.35, 0.3], hang: 1, nod: 0.1 };
/** Brought down across each other into the ground. */
const DOWN: Partial<Stance> = { drop: 0.85, lean: 0.95, r: [0.25, -0.5, 0.75], l: [-0.25, -0.5, 0.75], rf: [-0.6, 0, 0.45], lf: [0.55, 0, -0.55], nod: -0.6 };
/** The jaws are the arms: thrown open, and brought together. */
const OPEN: Partial<Stance> = { drop: 0.5, lean: -0.15, r: [-0.88, 0.45, 0.05], l: [0.88, 0.45, 0.05], rf: [-0.6, 0, 0.2], lf: [0.6, 0, -0.2], nod: -0.15 };
const SHUT: Partial<Stance> = { drop: 0.72, lean: 0.6, r: [0.22, 0.05, 0.85], l: [-0.22, -0.1, 0.85], rf: [-0.6, 0, 0.35], lf: [0.6, 0, -0.35], nod: -0.4 };
const AWAY: Partial<Stance> = { drop: 0.22, lean: 0.08, twist: -0.15, r: [-0.72, -0.62, 0.1], l: [0.72, -0.62, 0.1], rf: [-0.42, 0, 0.3], lf: [0.4, 0, -0.35], nod: 0.18 };
const EASED: Partial<Stance> = { drop: 0.08, lean: 0.02, r: [-0.35, -0.88, 0.12], l: [0.35, -0.88, 0.12], rf: [-0.32, 0, 0.12], lf: [0.32, 0, -0.12] };

// Of those struck.
const WARY: Partial<Stance> = { drop: 0.3, lean: 0.2, r: [-0.45, -0.35, 0.6], l: [0.45, -0.25, 0.65], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35] };
const STOPPED: Partial<Stance> = { drop: 0.18, lean: -0.15, r: [-0.7, -0.1, 0.5], l: [0.75, 0.05, 0.45], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.35], nod: 0.35 };
const HUNG: Partial<Stance> = { lean: -0.35, r: [-0.85, 0.35, 0.1], l: [0.8, 0.5, 0.1], rf: [-0.3, -0.75, 0.45], lf: [0.3, -0.85, -0.2], hang: 1, nod: 0.3 };
const FLOORED: Partial<Stance> = { drop: 0.7, lean: 0.7, r: [-0.55, -0.55, 0.6], l: [0.55, -0.6, 0.55], rf: [-0.5, 0, 0.35], lf: [0.5, 0, -0.45], nod: 0.4 };

// The beats, in seconds.
const A1 = 0.5; // the blades drawn
const B0 = 1.15; // through them, one by one
const B1 = 2.85; // the last of them
const C1 = 3.5; // the blades brought together: every cut opens
const D0 = 4.0; // up, round and round, through them
const D1 = 5.25; // the top
const E0 = 5.6; // the storm comes down into the blades
const E1 = 6.35; // reared back
const F0 = 6.5; // down
const F1 = 6.82; // the blades land
const G0 = 7.2; // the teeth come up out of the ground
const G1 = 7.98; // and shut
const H0 = 8.4; // all of it goes off
const DUR = 10.2;

/**
 * Stormfang. The knives become lightning: a blade of it drawn in each hand, blue and gold. Then a line of light from one of them to
 * the next, and an X left burning on each, and the caster sliding to a stop beyond with their back to it. They bring
 * the two blades together, and every cut opens at once. Up after them, turning, cutting each again on the way; at the
 * top the storm comes down into the blades, and they're as long as houses; and they're brought down across each other.
 * The ground answers: two rows of teeth rise either side. The caster throws their arms wide, and shuts them.
 */
function stormfang() {
  const c = st.c;
  const t = st.t;
  c.color = BLUE;
  c.core = PALE;
  // (The knives themselves till the lightning's drawn, and again once it's gone.)
  if (t >= A1 && t < DUR - 0.52) bareHands();
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // (to the caster's left)
  const qz = -sx;
  const ox = c.ax;
  const oz = c.az;
  /** A place on the ground: `d` on from where the foe stood, `e` to the caster's left. */
  const PX = (d: number, e = 0) => ox + sx * d + qx * e;
  const PZ = (d: number, e = 0) => oz + cz * d + qz * e;
  if (c.mem[0] === undefined) c.mem[0] = ground(ox, oz);
  const g0 = c.mem[0]; // (as it was, before it's broken)
  const many = c.victims.length;
  const n = Math.floor(t * 30);
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);
  const from = -Math.max(3, Math.hypot(c.ax - c.px, c.az - c.pz)); // (where the caster began, on the line)

  dark(t < H0 ? 0.62 * sm(seg(0, 0.4)) + 0.14 * seg(D1, E0) : 0.76 * (1 - sm(seg(H0 + 0.5, DUR - 0.2))), NIGHT);
  if (t < DUR - 0.06) apart();
  showAll();
  slow(t < H0 ? 0.03 : lerp(0.35, 0.8, seg(H0 + 0.15, H0 + 0.6))); // (they're to be seen thrown)

  // ---- The way through them: a leg for each (round and back again when they're few), and the last one's far side.
  const legs = Math.max(5, Math.min(8, many));
  const each1 = (B1 - B0) / legs;
  /** Who a leg is for: from one side of them to the other and back, so its lines cross. */
  const line = c.victims.slice(0, 8).sort((a, b) => (a.hx - b.hx) * qx + (a.hz - b.hz) * qz);
  const whom = (j: number): CutVictim | undefined => (line.length ? line[j % 2 ? (line.length - 1 - (j >> 1) % line.length) : (j >> 1) % line.length] : undefined);
  const way: { x: number; z: number; yaw: number; mx: number; mz: number }[] = [];
  let wx = PX(from);
  let wz = PZ(from);
  for (let j = 0; j < legs; j++) {
    const v = whom(j);
    const mx = v ? v.hx : ox;
    const mz = v ? v.hz : oz;
    const a = Math.atan2(mx - wx, mz - wz) + (j ? 0.4 : 0);
    const over = 1.7 + 0.7 * (v?.u.def.scale ?? 1);
    wx = mx + Math.sin(a) * over;
    wz = mz + Math.cos(a) * over;
    way.push({ x: wx, z: wz, yaw: a, mx, mz });
  }

  // ---- The caster.
  const mine: Beat[] = [
    [0, CROSSED],
    [A1 - 0.06, CROSSED],
    [A1 + 0.08, DRAWN],
    [B0 - 0.3, DRAWN],
    [B0 - 0.08, COILED],
    [B0, CUT_R],
  ];
  for (let j = 1; j < legs; j++) mine.push([B0 + each1 * j - 0.05, j % 2 ? CUT_R : CUT_L], [B0 + each1 * j + 0.06, j % 2 ? CUT_L : CUT_R]);
  mine.push([B1 - 0.02, legs % 2 ? CUT_R : CUT_L], [B1 + 0.12, SKID], [B1 + 0.32, SKID], [C1 - 0.1, PARTED], [C1, CLASHED], [C1 + 0.2, CLASHED], [D0 - 0.08, GATHERED], [D0 + 0.12, TURNING], [D1 - 0.1, TURNING], [D1 + 0.2, OFFERED], [E1 - 0.1, OFFERED], [E1 + 0.05, REARED], [F1 - 0.1, REARED], [F1, DOWN], [G0, DOWN], [G0 + 0.3, OPEN], [G1 - 0.07, OPEN], [G1, SHUT], [H0, SHUT], [H0 + 0.12, AWAY, 'cut'], [DUR - 0.55, AWAY], [DUR - 0.15, EASED]);
  pose(flow(t, mine));
  if (on(0)) act('Idle', DUR, true);

  const END = 6.2; // (how far beyond they stop)
  const HIGH = 13.5;
  const BACK = -8.6; // (where they come down, on the near side of it all)
  /** Up and round, once and a half, from beyond to the near side. */
  const helix = (k: number) => {
    const a = Math.PI * 3 * k;
    const r = lerp(END, 4.6, Math.min(1, k * 3));
    return { d: Math.cos(a) * r, e: Math.sin(a) * r, h: 0.4 + (HIGH - 1.5) * Math.pow(k, 0.85), a };
  };
  let leg = -1;
  if (t < B0) stand(PX(from), PZ(from), c.yaw);
  else if (t < B1) {
    leg = Math.min(legs - 1, Math.floor((t - B0) / each1));
    const k = seg(B0 + each1 * leg, B0 + each1 * (leg + 1));
    const a = leg ? way[leg - 1] : { x: PX(from), z: PZ(from) };
    const b = way[leg];
    // (Across in a third of it; the rest is sliding on out of the cut, and turning for the next.)
    const m = k < 0.4 ? 0.88 * easeOut(k / 0.4) : 0.88 + 0.12 * easeOut((k - 0.4) / 0.6);
    const next = way[leg + 1];
    const turn = next ? Math.atan2(Math.sin(next.yaw - b.yaw), Math.cos(next.yaw - b.yaw)) * sm(Math.max(0, (k - 0.62) / 0.38)) : 0;
    stand(lerp(a.x, b.x, m), lerp(a.z, b.z, m), b.yaw + turn);
  } else if (t < D0) {
    const l = way[legs - 1];
    const k = easeOut(seg(B1, B1 + 0.3));
    const turn = Math.atan2(Math.sin(c.yaw - l.yaw), Math.cos(c.yaw - l.yaw));
    stand(lerp(l.x, PX(END), k), lerp(l.z, PZ(END), k), l.yaw + turn * Math.min(1, k * 1.4));
  } else if (t < D1) {
    const h = helix(sm(seg(D0, D1)) * 0.4 + 0.6 * seg(D0, D1));
    const x = PX(h.d, h.e);
    const z = PZ(h.d, h.e);
    stand(x, z, c.yaw + TAU * 4 * seg(D0, D1), g0 + h.h - ground(x, z));
    tumble(0.25 * Math.sin(Math.PI * seg(D0, D1)));
  } else if (t < F1) {
    const [d, h] = glide(t, [[D1, -4.6, HIGH - 1.1], [E0, -7.2, HIGH], [E1, BACK + 0.4, HIGH + 0.6], [F0, BACK, HIGH + 0.9]]);
    const k = easeIn(seg(F0, F1));
    const x = PX(d);
    const z = PZ(d);
    stand(x, z, c.yaw, lerp(g0 + h - ground(x, z), 0, k));
    tumble(-0.25 * seg(E1, F0) * (1 - k) + 0.3 * Math.sin(Math.PI * k));
  } else stand(PX(BACK), PZ(BACK), t < H0 + 0.12 ? c.yaw : c.yaw + Math.PI);
  const p = st.p;

  // ---- Those caught.
  const top = (i: number) => (many < 2 ? 0.55 : 0.2 + 0.68 * (i / (many - 1))); // (how far up the way round each is met)
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.04);
    const s = v.u.def.scale;
    v.u.yaw = Math.atan2(PX(from) - v.hx, PZ(from) - v.hz);
    if (on(0)) actOn(v, 'Idle', DUR, true);
    if (v.big) return;
    const j = line.indexOf(v);
    const shiver = (rnd(n, i) - 0.5) * 0.06;
    if (t < C1 + 0.06) {
      const cut = j >= 0 && way.some((w, q) => whom(q) === v && t > B0 + each1 * (q + 0.25));
      hold(v, v.hx + (cut ? shiver : 0), 0, v.hz);
      v.stance = flow(t, cut ? [[0, STOPPED]] : [[0, WARY]]);
      return;
    }
    // Thrown up by it, each to where the caster will meet them; drawn together as the blades grow; beaten down.
    const m = helix(top(i));
    const mx = PX(m.d * 1.12, m.e * 1.12);
    const mz = PZ(m.d * 1.12, m.e * 1.12);
    const a = i * 2.4;
    const r = i === 0 ? 0 : 1.2 + 0.32 * Math.sqrt(i) * 1.6;
    const cx = PX(Math.cos(a) * r, Math.sin(a) * r);
    const cz1 = PZ(Math.cos(a) * r, Math.sin(a) * r);
    const kUp = easeOut(seg(C1 + 0.06, C1 + 0.75));
    const kIn = sm(seg(E0, E1));
    const kDown = easeIn(seg(F1 - 0.05, F1 + 0.12));
    const x = lerp(lerp(v.hx, mx, kUp), cx, kIn);
    const z = lerp(lerp(v.hz, mz, kUp), cz1, kIn);
    const high = lerp(lerp(ground(v.hx, v.hz), g0 + m.h + 0.4, kUp), g0 + 5.5 + (i % 4) * 0.9, kIn);
    if (t < H0) {
      const crushed = t > G1 ? 0.12 * Math.sin(t * 90 + i) : 0;
      hold(v, x + shiver + crushed, 0, z, false, t < F1 ? 1.1 * kUp + 2.2 * seg(D0, F1) * (i % 2 ? 1 : -1) : 0);
      v.y = lerp(high, ground(x, z), kDown);
      v.stance = flow(t, [[C1, STOPPED], [C1 + 0.2, HUNG], [F1, HUNG], [F1 + 0.15, FLOORED]]);
      v.roll = t < F1 ? 0.4 * kUp * (i % 2 ? 1 : -1) : 0;
      if (t < E0) v.u.yaw += i;
    }
    if (on(H0)) {
      v.y = ground(x, z) + 0.6 * s;
    }
  });

  // ---- The blades.
  /** A way the caster's own body has (x to their left, y up, z ahead), out in the world. */
  const own = (x: number, y: number, z: number) => {
    const x1 = x * Math.cos(c.roll) - y * Math.sin(c.roll);
    const y1 = x * Math.sin(c.roll) + y * Math.cos(c.roll);
    const y2 = y1 * Math.cos(c.tilt) - z * Math.sin(c.tilt);
    const z2 = y1 * Math.sin(c.tilt) + z * Math.cos(c.tilt);
    const w = Math.hypot(x, y, z) || 1;
    return { x: (x1 * Math.cos(p.yaw) + z2 * Math.sin(p.yaw)) / w, y: y2 / w, z: (z2 * Math.cos(p.yaw) - x1 * Math.sin(p.yaw)) / w };
  };
  const flip = (j: number) => (j % 2 ? 1 : 0);
  // (Which way each points, the right's then the left's: both given for the cuts, where they differ.)
  const ways: number[][] = [[0, 0.8, -0.3, 0.5, -0.8, -0.3, 0.5], [A1 - 0.06, 0.8, -0.3, 0.5, -0.8, -0.3, 0.5], [A1 + 0.08, -0.9, -0.1, 0.55, 0.9, -0.1, 0.55], [B0 - 0.3, -0.9, -0.1, 0.55, 0.9, -0.1, 0.55], [B0 - 0.05, -0.6, 0.1, -0.9, 0.6, 0.1, -0.9]];
  for (let j = 0; j < legs; j++) {
    const s = flip(j) ? -1 : 1;
    ways.push([B0 + each1 * j + 0.06, ...(s > 0 ? [0.9, 0.05, 0.4, 0.7, 0.3, -0.7] : [-0.7, 0.3, -0.7, -0.9, 0.05, 0.4])]);
  }
  ways.push([B1 + 0.12, -0.8, 0.15, -0.6, 0.9, -0.1, 0.35], [B1 + 0.32, -0.8, 0.15, -0.6, 0.9, -0.1, 0.35], [C1 - 0.1, -0.75, 0.6, 0.2, 0.75, 0.6, 0.2], [C1, 0.62, 0.75, 0.2, -0.62, 0.75, 0.2], [C1 + 0.2, 0.62, 0.75, 0.2, -0.62, 0.75, 0.2], [D0 - 0.08, -0.6, -0.1, -0.8, 0.6, -0.1, -0.8], [D0 + 0.12, -1, 0.05, -0.15, 1, 0.05, 0.15], [D1 - 0.1, -1, 0.05, -0.15, 1, 0.05, 0.15], [D1 + 0.2, -0.3, 0.95, 0.05, 0.3, 0.95, 0.05], [E1 - 0.1, -0.3, 0.95, 0.05, 0.3, 0.95, 0.05], [E1 + 0.05, -0.4, 0.85, -0.35, 0.4, 0.85, -0.35], [F1 - 0.13, -0.4, 0.88, -0.25, 0.4, 0.88, -0.25], [F1 - 0.06, -0.25, 0.75, 0.6, 0.25, 0.75, 0.6], [F1, 0.24, -0.04, 0.97, -0.24, -0.04, 0.97]);
  const W = glide(t, ways);
  const GREAT = 12.5;
  const long = t < E0 ? 1.65 * easeOut(seg(A1, A1 + 0.12)) : lerp(1.65, GREAT, sm(seg(E0 + 0.05, E1)));
  const hands = [
    { at: grip(), w: own(W[0], W[1], W[2]), color: BLUE },
    { at: gripL(), w: own(W[3], W[4], W[5]), color: GOLD },
  ];
  // (The great ones break off in the ground, and burn out there; afterward there's a small one in each hand again.)
  const held = t < F1 + 0.02;
  hands.forEach((h, i) => {
    const again = t > H0 + 0.12;
    const L = again ? 1.65 * (1 - seg(DUR - 0.75, DUR - 0.5)) : long;
    if ((!held && !again) || t < A1 || L < 0.03) return;
    const w = again ? own(i ? 0.6 : -0.6, -0.55, 0.3) : h.w;
    const thick = again ? 0.11 : lerp(0.11, 0.62, seg(E0 + 0.05, E1));
    const tx = h.at.x + w.x * L;
    const ty = h.at.y + w.y * L;
    const tz = h.at.z + w.z * L;
    const b = propTo(i, 'fang', h.at.x - w.x * 0.18, h.at.y - w.y * 0.18, h.at.z - w.z * 0.18, tx, ty, tz, thick, 1, h.color);
    const o = own(i ? 0.3 : -0.3, 0.2, -1);
    b.nx = o.x;
    b.ny = o.y;
    b.nz = o.z;
    b.h = 0.12;
    b.m = i;
    if (n % 2 === i && tick(30)) light(h.at.x + w.x * L * 0.6, h.at.y + w.y * L * 0.6 + 0.4, h.at.z + w.z * L * 0.6, 1 + L * 0.35, 3 + L, 0.05, h.color);
    if (tick(14)) bolt(h.at.x, h.at.y, h.at.z, tx, ty, tz, 0.02 + thick * 0.08, 0.06, h.color);
    // What it leaves behind it in the air.
    if (!again) {
      const great = t > E1;
      const k = propTo(24 + i, 'wake', h.at.x, h.at.y, h.at.z, tx, ty, tz, 1, seg(A1, A1 + 0.05), h.color);
      k.h = great ? 0.3 : t > D0 - 0.05 ? 0.5 : 0.2;
      k.m = great ? 0.75 : 0.5;
      k.k = t;
    }
  });

  // Drawn: a crack from each, and threads of it off the points into the ground.
  if (on(A1)) {
    sound('cast_lightning', p.x, p.z);
    sound('swing_heavy', p.x, p.z);
    shake(0.35);
    flash(0.15);
    shock(p.x, p.z, 6, 0.45, 0, PALE);
    for (const h of hands) sparks(h.at.x, h.at.y, h.at.z, 16, 7, { life: 0.4, size: 0.16, color: '#ffffff', fadeTo: h.color, drag: 3 });
  }
  if (t > A1 + 0.1 && t < B0 - 0.1 && tick(9)) {
    const h = hands[n % 2];
    const x = h.at.x + h.w.x * 1.6;
    const z = h.at.z + h.w.z * 1.6;
    const gx = x + (rnd(n, 4) - 0.5) * 1.4;
    const gz = z + (rnd(n, 5) - 0.5) * 1.4;
    bolt(x, h.at.y + h.w.y * 1.6, z, gx, ground(gx, gz), gz, 0.05, 0.12, h.color);
    sparks(gx, ground(gx, gz) + 0.05, gz, 4, 3, { life: 0.3, size: 0.12, color: '#ffffff', fadeTo: h.color, gravity: 6 });
  }

  // ---- Through them.
  /** An X on someone, `size` across, square to the lens. */
  const mark = (v: CutVictim, size: number, wide: number, life: number) => {
    const x = vx(v);
    const y = midY(v);
    const z = vz(v);
    const a = c.shot.yaw;
    const r = size / 2;
    const near = 0.7 * v.u.def.scale;
    const cx = x + Math.sin(a) * near;
    const cz1 = z + Math.cos(a) * near;
    streak(cx - Math.cos(a) * r, y - r, cz1 + Math.sin(a) * r, cx + Math.cos(a) * r, y + r, cz1 - Math.sin(a) * r, wide, life, BLUE);
    streak(cx - Math.cos(a) * r, y + r, cz1 + Math.sin(a) * r, cx + Math.cos(a) * r, y - r, cz1 - Math.sin(a) * r, wide, life, GOLD);
  };
  // (Burning on each from when they're cut till they open.)
  if (t > B0 && t < C1 + 0.06 && tick(20)) each((v, i) => {
    const j = way.findIndex((_, q) => whom(q) === v);
    if (t > (j < 0 ? B1 - 0.1 : B0 + each1 * (j + 0.24))) mark(v, 2.3 * v.u.def.scale, 0.06 + 0.03 * rnd(n, i), 0.14);
  });
  for (let j = 0; j < legs; j++) {
    const at = B0 + each1 * j;
    const w = way[j];
    const a = j ? way[j - 1] : { x: PX(from), z: PZ(from) };
    if (on(at)) {
      sound(j % 2 ? 'swing' : 'swing_heavy', w.mx, w.mz);
      sparks(a.x, ground(a.x, a.z) + 0.1, a.z, 8, 5, { life: 0.35, size: 0.16, color: '#ffffff', fadeTo: j % 2 ? GOLD : BLUE, gravity: 8 });
    }
    // The line of it, left hanging: all of them together, a star over the field.
    const k = seg(at, at + each1 * 0.4);
    if (k > 0 && t < C1 + 0.1) {
      const y0 = ground(a.x, a.z) + 1.05;
      const y1 = ground(w.x, w.z) + 1.05;
      const l = propTo(2 + j, 'wire', a.x, y0, a.z, lerp(a.x, w.x, easeOut(k)), lerp(y0, y1, easeOut(k)), lerp(a.z, w.z, easeOut(k)), t > C1 - 0.02 ? 0.42 : 0.24, 1 - 0.35 * seg(at + 0.3, at + 0.6) * (t < C1 - 0.05 ? 1 : 0), j % 2 ? GOLD : BLUE);
      l.h = 0;
      l.k = t > C1 - 0.02 ? 0.5 : 0.12;
      l.m = 0.3;
      l.nx = j;
    }
    if (on(at + each1 * 0.24)) {
      const v = whom(j);
      if (v) {
        chip(v, 0.05);
        mark(v, 3.8 * v.u.def.scale, 0.2, 0.16);
        const y = midY(v);
        card({ tile: 'flare', x: w.mx, y, z: w.mz, size: 2.2, life: 0.12, hot: 1, color: j % 2 ? GOLD : BLUE });
        sparks(w.mx, y, w.mz, 12, 7, { life: 0.35, size: 0.16, color: '#ffffff', fadeTo: j % 2 ? GOLD : BLUE, drag: 3 });
      }
      sound('hit', w.mx, w.mz);
      shake(0.3);
      punch(0.25);
    }
  }
  // (More of them than there are legs: the last cut leaps to the rest.)
  if (on(B1 - 0.1)) each((v) => {
    if (line.includes(v)) return;
    bolt(p.x, up(0.55), p.z, vx(v), midY(v), vz(v), 0.12, 0.25, PALE);
    chip(v, 0.05);
  });
  if (t > B1 && t < B1 + 0.3 && tick(24)) sparks(p.x, p.y + 0.08, p.z, 5, 4, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: n % 2 ? GOLD : BLUE, gravity: 7 });

  // ---- The blades brought together: every cut opens.
  if (on(C1)) {
    const x = p.x + Math.sin(p.yaw) * 0.75;
    const z = p.z + Math.cos(p.yaw) * 0.75;
    sound('clang_big', p.x, p.z);
    card({ tile: 'flare', x, y: up(0.85), z, size: 3, life: 0.16, hot: 1, color: PALE });
    sparks(x, up(0.85), z, 22, 7, { life: 0.45, size: 0.13, color: '#ffffff', fadeTo: GOLD, gravity: 6 });
    punch(0.5);
  }
  if (on(C1 + 0.06)) {
    sound('thunder', ox, oz);
    sound('explosion', ox, oz);
    impact(0.12);
    lines(0.8);
    each((v, i) => {
      const x = vx(v);
      const y = midY(v);
      const z = vz(v);
      const s = v.u.def.scale;
      chip(v, 0.14);
      mark(v, 7 * s, 0.7, 0.32);
      card({ tile: 'burst', x, y, z, size: 1.8 * s, grow: 1.8, life: 0.24, hot: 0.7, color: i % 2 ? GOLD : BLUE, rot: rnd(i, 2) * TAU });
      sparks(x, y, z, 14, 9, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: i % 2 ? GOLD : BLUE, gravity: 5, drag: 1.5 });
      shock(x, z, 4 * s, 0.4, 0, i % 2 ? GOLD : BLUE);
      light(x, y, z, 6, 8, 0.3, i % 2 ? GOLD : BLUE);
    });
  }

  // ---- Up, through each of them.
  if (on(D0)) {
    sound('cast_whoosh', p.x, p.z);
    shake(0.5);
    crater(p.x, p.z, 1.6);
    shock(p.x, p.z, 7, 0.45, 0, PALE);
    sparks(p.x, p.y + 0.1, p.z, 24, 8, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: BLUE, gravity: 6 }, true);
  }
  each((v, i) => {
    // (When the caster comes by them: the way up isn't at one speed.)
    const k = (T: number) => sm(T) * 0.4 + 0.6 * T;
    let lo = 0;
    let hi = 1;
    for (let q = 0; q < 12; q++) {
      const mid = (lo + hi) / 2;
      if (k(mid) < top(i)) lo = mid;
      else hi = mid;
    }
    if (!on(D0 + (D1 - D0) * lo)) return;
    const x = vx(v);
    const y = midY(v);
    const z = vz(v);
    chip(v, 0.08);
    sound('hit_heavy', x, z);
    if (v.big) bolt(p.x, up(0.5), p.z, x, y, z, 0.15, 0.2, PALE);
    card({ tile: 'slice', x, y, z, size: 4 * v.u.def.scale, grow: 1.3, life: 0.24, hot: 1, color: i % 2 ? GOLD : BLUE, rot: rnd(i, 8) * TAU, body: 0.4 });
    card({ tile: 'flare', x, y, z, size: 1.6, life: 0.12, hot: 1, color: PALE });
    sparks(x, y, z, 12, 8, { life: 0.4, size: 0.18, color: '#ffffff', fadeTo: i % 2 ? GOLD : BLUE, drag: 2 });
    shake(0.3);
  });

  // ---- The storm, and what it puts into the blades.
  const sky = g0 + HIGH + 19;
  if (t > D1 - 0.5 && t < H0 + 0.9) prop(26, 'cloud', PX(-5), sky, PZ(-5), 13, sm(seg(D1 - 0.5, E0)) * (1 - seg(H0 + 0.4, H0 + 0.9)), '#8fb8ff').h = (t > E0 && t < E1 ? 0.3 : 0) + 0.7 * (1 - seg(H0, H0 + 0.3)) * (t > H0 ? 1 : 0);
  if (on(E0)) {
    sound('thunder', p.x, p.z);
    sound('charge', p.x, p.z);
    flash(0.3);
  }
  if (t > E0 && t < E1 - 0.05) {
    if (tick(15)) for (const h of hands) {
      const x = h.at.x + h.w.x * long;
      const y = h.at.y + h.w.y * long;
      const z = h.at.z + h.w.z * long;
      bolt(x + (rnd(n, 6) - 0.5) * 7, sky - 2, z + (rnd(n, 7) - 0.5) * 7, x, y, z, 0.28, 0.14, h.color);
      card({ tile: 'flare', x, y, z, size: 3.4, life: 0.1, hot: 1, color: h.color });
    }
    shake(0.22);
  }
  if (on(E1)) {
    sound('swing_heavy', p.x, p.z);
    lines(0.6);
  }
  if (on(F0)) sound('dive', p.x, p.z);

  // ---- Down across each other.
  const base = g0;
  if (on(F1)) {
    sound('slam', ox, oz);
    sound('finisher', ox, oz);
    impact(0.14);
    flash(0.4);
    shake(1.3);
    punch(1);
    lines(1);
    crater(PX(0), PZ(0), 2.8);
    shock(ox, oz, 20, 0.6, 0, PALE);
    each((v, i) => {
      chip(v, 0.14);
      sparks(vx(v), base + 1, vz(v), 10, 9, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: i % 2 ? GOLD : BLUE, gravity: 7 });
    });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      card({ tile: 'smoke', x: ox + Math.sin(a) * 3, y: base + 0.8, z: oz + Math.cos(a) * 3, size: 3, grow: 2, life: 1.1, color: '#20253c', alpha: 0.5, smoke: true, vx: Math.sin(a) * 4, vz: Math.cos(a) * 4, vy: 0.8, rot: a });
    }
  }
  // (What they cut, burning on the ground: a great X, till the end of it.)
  if (t >= F1 && t < H0) for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1;
    const y = base + 0.25;
    const l = propTo(2 + i, 'wire', PX(-8, 2.2 * s), y, PZ(-8, 2.2 * s), PX(8, -2.6 * s), y, PZ(8, -2.6 * s), 1.1 - 0.5 * seg(F1, G0), 1, i ? GOLD : BLUE);
    l.h = 0;
    l.k = 1 - 0.6 * seg(F1, G0);
    l.m = 0.35;
    l.nx = i;
  }

  // ---- The jaws: two rows of teeth out of the ground, thrown open, and shut.
  const ROW = 6;
  if (on(G0)) {
    sound('rumble', ox, oz);
    sound('gather', ox, oz);
  }
  if (t > G0 - 0.05 && t < H0 + 0.12) {
    const shut = easeIn(seg(G1 - 0.09, G1));
    const wide = sm(seg(G0 + 0.3, G1 - 0.2));
    const quake = t > G1 ? 0.12 : t < G0 + 0.4 ? 0.06 : 0;
    for (let i = 0; i < ROW * 2; i++) {
      const s = i < ROW ? 1 : -1; // (gold on the left hand, blue on the right)
      const q = i % ROW;
      const color = s > 0 ? GOLD : BLUE;
      const d = -6.2 + ((q + (s > 0 ? 0.5 : 0)) / (ROW - 0.5)) * 12.6;
      const e = 7.4 * Math.sqrt(Math.max(0.15, 1 - (d / 7.8) ** 2)) + 0.6;
      const rise = easeOut(seg(G0 + 0.04 * q, G0 + 0.04 * q + 0.3));
      if (on(G0 + 0.04 * q)) {
        sparks(PX(d, e * s), base + 0.2, PZ(d, e * s), 8, 7, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: color, gravity: 9 });
        shake(0.4);
      }
      if (rise <= 0) continue;
      const tall = 9.2 + 2.8 * Math.sin((q / (ROW - 1)) * Math.PI);
      // Its point: out and up when it's open; over the top of them and past the middle when it's shut.
      const outE = lerp(e + 0.6, e + 3.4, wide);
      const pe = lerp(outE, -0.9, shut) * s + (rnd(n, i) - 0.5) * quake;
      const ph = lerp(tall * rise, 3.4, shut) + (rnd(n, i + 20) - 0.5) * quake;
      const x = PX(d, e * s);
      const z = PZ(d, e * s);
      const y = ground(x, z) - 0.25;
      const f = propTo(6 + i, 'fang', x, y, z, PX(d * lerp(1, 0.86, shut), pe), base + ph, PZ(d * lerp(1, 0.86, shut), pe), 1.25 * (0.4 + 0.6 * rise), 1 - seg(H0, H0 + 0.12), color);
      f.nx = qx * s * 0.7;
      f.ny = 0.9;
      f.nz = qz * s * 0.7;
      f.h = lerp(0.3, 0.7, shut);
      f.k = t > H0 ? 0 : 1;
      f.m = i;
    }
    light(PX(0, 5), base + 3, PZ(0, 5), 9, 14, 0.08, GOLD);
    light(PX(0, -5), base + 3, PZ(0, -5), 9, 14, 0.08, BLUE);
    // Lightning from the caster's hands along each row as they hold them open, and after they're shut.
    if (t > G0 + 0.25 && tick(12)) for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const h = hands[i];
      bolt(h.at.x, h.at.y, h.at.z, PX(-6, 4.4 * s), base + 0.4, PZ(-6, 4.4 * s), 0.12, 0.12, h.color);
    }
  }
  if (on(G1 - 0.09)) sound('swing_heavy', ox, oz);
  if (on(G1)) {
    sound('clang_big', ox, oz);
    sound('slam', ox, oz);
    frame(0.05, '#dcebff');
    shake(1.2);
    punch(0.9);
    lines(0.8);
    each((v) => chip(v, 0.12));
    for (let i = 0; i < 7; i++) {
      const d = -5.5 + i * 1.8;
      sparks(PX(d), base + 3, PZ(d), 9, 9, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: i % 2 ? GOLD : BLUE, gravity: 8 });
    }
  }
  if (t > G1 + 0.05 && t < H0 && tick(20)) {
    const a = rnd(n, 31) * TAU;
    bolt(PX(Math.sin(a) * 5, Math.cos(a) * 5), base + 0.4, PZ(Math.sin(a) * 5, Math.cos(a) * 5), PX(Math.sin(a + 2.4) * 2, Math.cos(a + 2.4) * 2), base + 3.6, PZ(Math.sin(a + 2.4) * 2, Math.cos(a + 2.4) * 2), 0.14, 0.12, n % 2 ? GOLD : BLUE);
  }

  // ---- And it all goes off.
  if (on(H0)) {
    sound('explosion', ox, oz);
    sound('thunder', ox, oz);
    impact(0.18);
    flash(0.7);
    shake(1.6);
    punch(1);
    crater(ox, oz, 6);
    shock(ox, oz, 32, 0.8, 0, PALE);
    shock(ox, oz, 24, 0.9, 0.08, GOLD);
    each((v, i) => {
      finish(v, 0.3);
      fling(v, PX(-3, 3 * (rnd(i, 1) - 0.5)), PZ(-3, 3 * (rnd(i, 1) - 0.5)), 9 + 4 * rnd(i, 3), 11 + 4 * rnd(i, 4));
    });
    card({ book: 'blast', x: ox, y: base + 3, z: oz, size: 11, life: 0.8, color: BLUE, hot: 0.8 });
    card({ tile: 'light', x: ox, y: base + 3, z: oz, size: 13, grow: 1.3, life: 0.3, color: PALE, hot: 0.7 });
    sparks(ox, base + 1, oz, 60, 18, { life: 0.9, size: 0.34, color: '#ffffff', fadeTo: BLUE, gravity: 9, drag: 0.6 });
    sparks(ox, base + 1, oz, 40, 14, { life: 1.1, size: 0.3, color: '#fff3d0', fadeTo: GOLD, gravity: 9, drag: 0.6 });
    // (Out along the ground as far as it reaches: whoever's hit by it out there can see it come.)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + 0.2;
      let x = ox;
      let z = oz;
      for (let q = 1; q <= 4; q++) {
        const b = a + (rnd(i, q + 40) - 0.5) * 0.5;
        const X2 = ox + Math.sin(b) * q * 4;
        const Z2 = oz + Math.cos(b) * q * 4;
        bolt(x, ground(x, z) + 0.3, z, X2, ground(X2, Z2) + 0.3, Z2, 0.26 - q * 0.04, 0.3 + q * 0.06, i % 2 ? GOLD : BLUE);
        x = X2;
        z = Z2;
      }
    }
  }
  // (Two great bolts wound together, up into the cloud.)
  if (t > H0 && t < H0 + 0.85) {
    const k = 1 - seg(H0 + 0.35, H0 + 0.85);
    for (let i = 0; i < 2; i++) {
      const a = t * 9 + i * Math.PI;
      const w = propTo(2 + i, 'wire', ox + Math.sin(a) * 1.3, base - 0.3, oz + Math.cos(a) * 1.3, PX(-5) + Math.sin(a) * 2, sky, PZ(-5) + Math.cos(a) * 2, 2.2 * (0.3 + 0.7 * k), Math.min(1, k * 1.6), i ? GOLD : BLUE);
      w.h = 0;
      w.k = 0.55 * k;
      w.m = 0.5;
      w.nx = i;
    }
    light(ox, base + 5, oz, 26 * k, 34, 0.08, PALE);
  }
  if (t > H0 + 0.1 && t < H0 + 1.1 && tick(12)) {
    const a = rnd(n, 60) * TAU;
    const r = 2 + 5 * rnd(n, 61);
    const x = ox + Math.sin(a) * r;
    const z = oz + Math.cos(a) * r;
    const x2 = x + (rnd(n, 62) - 0.5) * 3;
    const z2 = z + (rnd(n, 63) - 0.5) * 3;
    bolt(x, ground(x, z) + 0.1, z, x2, ground(x2, z2) + 0.2, z2, 0.07, 0.14, n % 2 ? GOLD : BLUE);
  }

  // ---- The shots.
  const eye = (d: number, e: number, h: number, low = 0.7) => ({ x: PX(d, e), y: Math.max(ground(PX(d, e), PZ(d, e)) + low, g0 + h), z: PZ(d, e) });
  if (t < B0) {
    // From in front, low: the blades drawn, and in a little.
    const k = sm(seg(0, B0));
    const d = lerp(4.1, 3.5, k);
    const e = lerp(1.5, 0.7, k);
    const x = PX(from + d, e);
    const z = PZ(from + d, e);
    camAt(x, Math.max(ground(x, z) + 0.5, p.y + 0.75), z, p.x, up(0.5), p.z, 2, 0.04);
    key(2.6, '#dfeaff', 8);
  } else if (t < B1 + 0.05) {
    // From up behind and to one side: all of them, and the star as it's drawn.
    const k = seg(B0, B1);
    const o = eye(lerp(-9.5, -7.6, k), lerp(5.2, 3.2, k), lerp(5.4, 6.2, k), 3.4);
    camAt(o.x, o.y, o.z, PX(0.4), g0 + 0.8, PZ(0.4), 4, 0);
    key(1.3, '#dfeaff', 16);
  } else if (t < D0 - 0.05) {
    // In front of them, low, with it all behind.
    const k = sm(seg(B1, D0));
    const o = eye(lerp(END + 4.6, END + 4.1, k), lerp(-1.9, -1.4, k), 0.9, 0.6);
    const mx = PX(END - 1, 0.5);
    const mz = PZ(END - 1, 0.5);
    camAt(o.x, o.y, o.z, mx, up(0.62), mz, 6, -0.04);
    key(2.4, '#dfeaff', 14);
  } else if (t < D1 + 0.1) {
    // From the side, going up with them.
    const k = sm(seg(D0 - 0.05, D1));
    const o = eye(lerp(1, -5, k), 13.5, lerp(2.4, 9, k), 1.6);
    camAt(o.x, o.y, o.z, PX(lerp(1.5, -1.5, k)), Math.max(g0 + 2.6, up(0.5) - 1.4), PZ(lerp(1.5, -1.5, k)), 6, 0.03);
    key(3, '#dfeaff', 18);
  } else if (t < E1 + 0.05) {
    // Under them, the storm over their head; and back, as the blades grow.
    const k = sm(seg(E0 - 0.1, E1));
    const o = eye(lerp(-3.4, -8.2, k), lerp(2.4, 9.5, k), lerp(HIGH - 1.0, HIGH - 4.6, k));
    camAt(o.x, o.y, o.z, p.x, up(lerp(0.75, 2.1, k)), p.z, lerp(0, 6, k), 0.05);
    key(2.6, '#dfeaff', 14);
  } else if (t < F1 + 0.3) {
    // Off to the side and back of it: down they come, and the blades over and down across everyone.
    const k = seg(E1, F1);
    const o = eye(lerp(-9, -8, k), lerp(13.5, 10.5, k), lerp(8.5, 2.9, k), 1.6);
    camAt(o.x, o.y, o.z, PX(-4.6, 0), g0 + lerp(12.2, 3.4, easeIn(k)), PZ(-4.6, 0), 12, 0);
    key(3, '#dfeaff', 20);
  } else if (t < H0 + 0.55) {
    // From behind them, low: their arms, and the jaws.
    const k = sm(seg(F1 + 0.3, H0));
    const o = eye(BACK - lerp(5.6, 4.8, k), 0.9, 4.4, 3.2);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 3.3, PZ(-1), 12, 0);
  } else {
    // In front of them again, walking out of it.
    const k = sm(seg(H0 + 0.55, DUR));
    const o = eye(BACK - lerp(4.4, 3.7, k), lerp(1.5, 1.0, k), 1.3, 1.3);
    camAt(o.x, Math.max(o.y, p.y + 1.9), o.z, p.x, up(0.5), p.z, 6, 0.03);
    key(1.7, '#eef2ff', 8);
  }
}

defineMove('stormfang', 'Stormfang', stormfang, DUR, 16, 11);
setBlast('stormfang', 16);
