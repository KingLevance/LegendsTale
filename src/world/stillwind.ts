/* Stillwind: wind's great spell. You breathe in, and there's no wind left anywhere: leaves hang where they were, nobody
   moves, there isn't a sound. You go from one of them to the next too fast to follow, and cut each of them, and nothing
   comes of it. You stop on the far side with your back to them. You breathe out; and it all happens at once.

   (Its props are in props27.ts. When it's quiet, and for how long, is `still` in audio/voices.ts.) */
import { act, actOn, apart, blaze, camAt, card, chip, crater, crush, type CutVictim, dark, drain, each, easeIn, easeOut, fell, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, midY, mouth, on, pose, prop, propTo, punch, ribbon, rnd, seg, seize, shake, showAll, slow, sm, solo, sound, sparks, st, stand, streak, up, vanish, vx, vz } from './cutaway';
import { SEA_LEVEL } from './arena';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG, stage, WARY } from './moves8';
import { flow, type Beat, type Stance } from './stance';

const TAU = Math.PI * 2;
const JADE = '#46e6ae';
const PALE = '#e9fff5';
const LEAF = '#5fc98a';
const GREY = '#1c2a2b';

/** The breath in; not a breath of wind left; down, and gone; the last cut; stopped, on the far side; the breath out; and it
 *  all comes at once; up with an arm; the great blade; the caster looks up; done. */
export const SW = { still: 1.2, low: 1.65, go: 2.1, last: 4.35, land: 4.6, out: 5.85, wind: 6.25, high: 6.95, arm: 7.75, blow: 8.2, close: 9.35, end: 11.4 };
/** How many cuts there's time to see. */
const CUTS = [5, 8] as const;
/** How high they're thrown. */
const HIGH = 13;

const EASY: Partial<Stance> = { drop: 0.05, r: [-0.42, -0.84, 0.1], l: [0.4, -0.86, 0.08], rf: [-0.28, 0, 0.08], lf: [0.28, 0, -0.08], nod: 0.1 };
const BREATHED: Partial<Stance> = { drop: 0.02, lean: -0.2, r: [-0.86, -0.4, -0.12], l: [0.86, -0.4, -0.12], lp: 0.5, rf: [-0.36, 0, 0.14], lf: [0.36, 0, -0.18], nod: -0.32 };
const HELD: Partial<Stance> = { ...BREATHED, lean: -0.1, r: [-0.66, -0.7, 0.06], l: [0.66, -0.7, 0.06], nod: 0.16 };
const CROUCHED: Partial<Stance> = { drop: 0.82, lean: 0.72, hip: -0.3, twist: -0.55, r: [-0.6, -0.4, -0.62], l: [0.2, -0.5, 0.72], rf: [-0.42, 0, -0.75], lf: [0.36, 0, 0.5], nod: -0.6, look: 0.4 };
/** Four ways to cut somebody on the way by: up across, flat across, down, and turned right round with the back of the arm. */
const CUT_UP: Partial<Stance> = { drop: 0.42, lean: 0.1, hip: 0.3, twist: 0.75, r: [0.2, 0.72, 0.62], l: [0.7, -0.45, -0.5], rf: [-0.45, 0, -0.62], lf: [0.36, 0, 0.62], nod: -0.2 };
const CUT_FLAT: Partial<Stance> = { drop: 0.62, lean: 0.35, hip: -0.3, twist: -0.8, r: [-0.95, 0.08, 0.12], l: [0.5, -0.2, 0.75], rf: [-0.4, 0, 0.66], lf: [0.44, 0, -0.66], nod: -0.25 };
const CUT_DOWN: Partial<Stance> = { drop: 0.72, lean: 0.6, twist: 0.3, r: [-0.12, -0.62, 0.75], l: [0.62, 0.2, -0.6], rf: [-0.42, 0, -0.6], lf: [0.4, 0, 0.66], nod: -0.5 };
const CUT_BACK: Partial<Stance> = { drop: 0.5, lean: 0.2, hip: 0.5, twist: 1.0, r: [0.62, 0.05, 0.72], l: [0.55, 0.5, -0.6], rf: [-0.5, 0, 0.3], lf: [0.45, 0, -0.55], nod: -0.15, look: -0.3 };
const WAYS = [CUT_UP, CUT_FLAT, CUT_DOWN, CUT_BACK];
/** How the cut each leaves lies: the plane of it, tipped to either side of level (radians), and how far round it goes. */
export const TIPS = [0.85, 0.08, -1.15, 0.3];

const SLID: Partial<Stance> = { drop: 0.66, lean: 0.36, twist: -0.4, r: [-0.88, -0.2, -0.2], l: [0.4, -0.7, 0.5], rf: [-0.52, 0, -0.5], lf: [0.46, 0, 0.5], nod: -0.1 };
const STOOD: Partial<Stance> = { drop: 0.04, r: [-0.52, -0.8, 0.06], l: [0.38, -0.88, 0.04], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: 0.38 };
const SIGHED: Partial<Stance> = { ...STOOD, lean: 0.12, drop: 0.09, nod: 0.5 };
/** An arm up, without looking round; and what comes after. */
const READY: Partial<Stance> = { drop: 0.34, lean: 0.14, twist: 0.35, r: [0.05, -0.75, 0.55], l: [0.6, -0.65, -0.3], rf: [-0.42, 0, -0.25], lf: [0.4, 0, 0.3], nod: 0.2 };
const ARM_UP: Partial<Stance> = { drop: 0.06, lean: -0.16, twist: -0.3, r: [-0.36, 0.93, 0.1], l: [0.62, -0.72, -0.16], rf: [-0.4, 0, 0.2], lf: [0.38, 0, -0.2], nod: -0.1 };
const EASED: Partial<Stance> = { drop: 0.05, lean: -0.06, r: [-0.44, -0.84, 0.08], l: [0.42, -0.86, 0.04], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: -0.42, look: 0.35 };

/** Where each cut's made: who's there, which way it goes through them, and where the caster's carried to by it. */
interface Pass {
  v?: CutVictim;
  x: number;
  z: number;
  y: number;
  size: number;
  yaw: number;
  /** Where they set off from, and where they end up. */
  from: [number, number];
  to: [number, number];
  at: number;
}

/** The way through them, and where it ends up: `far` on and `aside`, clear of the last of them. (The same each time it's asked, for
 *  as long as they're the same people: what comes after this has the same cuts. See skyshear.ts.) */
export function wayThrough() {
  const { c, PX, PZ, from, sx, cz } = stage();
  const S = SW;
  // The way through them: the nearest first, and as often as there's time for if there are only a few.
  const line = c.victims.slice().sort((a, b) => a.hx * sx + a.hz * cz - (b.hx * sx + b.hz * cz));
  const many = Math.min(CUTS[1], Math.max(CUTS[0], line.length));
  const path: Pass[] = [];
  let [lx, lz] = [PX(from), PZ(from)];
  for (let j = 0; j < many; j++) {
    const v = line.length ? line[Math.floor((j * Math.max(line.length, many)) / many) % line.length] : undefined;
    const [x, z] = v ? [v.hx, v.hz] : [PX(3 * Math.sin(j * 2.2), 5 * Math.cos(j * 1.7)), PZ(3 * Math.sin(j * 2.2), 5 * Math.cos(j * 1.7))];
    const size = v?.u.def.scale ?? 1;
    // (Through them, and never quite straight.)
    const yaw = Math.atan2(x - lx, z - lz) + (j ? (j % 2 ? 0.45 : -0.45) : 0.12);
    const side = 0.62 * size * (j % 2 ? 1 : -1);
    const far = 1.5 + 0.9 * size;
    const to: [number, number] = [x + Math.sin(yaw) * far + Math.cos(yaw) * side, z + Math.cos(yaw) * far - Math.sin(yaw) * side];
    path.push({ v, x, z, y: (v ? v.hy : ground(x, z)) + 1.15 * size, size, yaw, from: [lx, lz], to, at: S.go + 0.08 + (S.last - S.go - 0.08) * (1 - (1 - j / many) ** 1.55) });
    [lx, lz] = to;
  }
  // (Well clear of the last of them; and never off the edge of the world.)
  const { arena } = st.sim;
  let far = Math.min(17, Math.max(8.5, ...line.map((v) => (v.hx - c.ax) * sx + (v.hz - c.az) * cz + 5.5)));
  const lost = (d: number, e: number) => (arena.round ? Math.hypot(PX(d, e), PZ(d, e)) > (arena.walk ?? arena.halfX) - 4 : Math.abs(PX(d, e)) > arena.halfX - 4 || Math.abs(PZ(d, e)) > arena.halfZ - 4);
  while (far > 5 && lost(far, 0)) far -= 0.5;
  // (On dry land, if there's any to one side or the other.)
  const dry = (e: number) => !lost(far, e) && ground(PX(far, e), PZ(far, e)) > SEA_LEVEL + 0.15 && ground(PX(far + 2.5, e), PZ(far + 2.5, e)) > SEA_LEVEL + 0.15;
  let aside = [0, 2, -2, 4, -4, 6, -6].find(dry) ?? 0;
  // (With no room at all beyond them: out to one side.)
  if (lost(far, aside)) {
    aside = lost(0, 9) ? -9 : 9;
    while (far > -12 && lost(far, aside)) far -= 0.5;
  }
  return { path, many, far, aside };
}

function stillwind() {
  const { c, t, PX, PZ, g0, eye, from, sx, cz } = stage();
  const S = SW;
  c.color = JADE;
  c.core = PALE;

  // ---- The way through them.
  const { path, many, far, aside } = wayThrough();
  const [fx, fz] = [PX(far, aside), PZ(far, aside)];

  const quiet = t >= S.still && t < S.wind;
  if (t < S.end - 0.06) apart();
  showAll();
  slow(t < S.blow ? 0.02 : lerp(0.25, 0.75, seg(S.blow + 0.3, S.close)));
  // The colour goes with the wind, and comes back with the day.
  drain(t < S.blow ? 0.85 * sm(seg(0.35, S.still)) : 0.85 * (1 - sm(seg(S.blow, S.blow + 0.5))));
  dark(t < S.blow ? 0.3 * sm(seg(0.2, S.still)) + 0.14 * sm(seg(S.wind, S.arm)) : 0.44 * (1 - easeOut(seg(S.blow + 0.05, S.blow + 0.7))), GREY);
  if (on(0)) act('Idle', c.dur, true);

  // ---- The leaves: blown across you, stopped dead, and then up with everything else.
  const drift = Math.min(t, S.still - 0.25 + 0.25 * easeOut(seg(S.still - 0.25, S.still))) * 3.2;
  const rise = easeOut(seg(S.wind, S.blow + 0.2));
  const leaves = prop(0, 'adrift', PX(0), g0 - 0.3, PZ(0), 21, seg(0, 0.35) * (1 - 0.92 * seg(S.blow + 0.2, S.close)), LEAF);
  [leaves.nx, leaves.nz, leaves.ny] = [-sx * 0.8 + cz * 0.6, -cz * 0.8 - sx * 0.6, 7];
  [leaves.k, leaves.h, leaves.m] = [drift + (t > S.wind ? (t - S.wind) * 3 : 0), rise, 2.4 * rise + 0.5 * seg(S.blow, S.end)];
  // (And round whoever it is that's come through it.)
  const after = prop(9, 'adrift', fx, ground(fx, fz) - 0.2, fz, 9, seg(S.land, S.land + 0.1) * (t < S.close ? 0.8 : 1), LEAF);
  [after.nx, after.nz, after.ny, after.k] = [sx, cz, 4.5, t < S.wind ? 0 : (t - S.wind) * (t < S.blow ? 6 : 6 - 3 * seg(S.blow, S.close))];

  // ---- The sky: one flat grey, till it's cut.
  const open = easeOut(seg(S.blow + 0.1, S.blow + 1.15));
  const sky = prop(1, 'cleft', PX(-20), g0 + 46, PZ(-20), 170, sm(seg(0.25, S.still)) * (1 - sm(seg(S.end - 0.6, S.end))), '#fff3c4');
  [sky.nx, sky.nz, sky.ty] = [cz, -sx, g0 - 1];
  [sky.k, sky.h, sky.m] = [seg(S.blow, S.blow + 0.08) * (1 - seg(S.blow + 0.4, S.blow + 0.9)), open, open * (1 - sm(seg(S.end - 0.7, S.end)))];

  // ---- The caster.
  const now = path.findIndex((p, j) => t >= p.at && t < (path[j + 1]?.at ?? S.last));
  const mine: Beat[] = [[0, EASY], [0.12, EASY], [S.still - 0.12, BREATHED], [S.still + 0.12, HELD], [S.low, HELD], [S.go - 0.12, CROUCHED], [S.go, CROUCHED]];
  path.forEach((p, j) => mine.push([p.at, WAYS[(j + 3) % 4], 'cut'], [p.at + 0.1, WAYS[j % 4]], [(path[j + 1]?.at ?? S.last) - 0.01, WAYS[j % 4]]));
  mine.push([S.last, SLID, 'cut'], [S.land, SLID], [S.land + 0.3, SLID], [S.land + 0.85, STOOD], [S.out, STOOD], [S.out + 0.3, SIGHED], [S.arm - 0.35, SIGHED], [S.arm, READY], [S.blow - 0.1, READY], [S.blow + 0.06, ARM_UP], [S.close - 0.2, ARM_UP], [S.close + 0.5, EASED], [S.end, EASED]);
  pose(flow(t, mine));
  if (now >= 0) {
    // Across to them, not seen; and through, and slower and slower out of the other side.
    const p = path[now];
    const till = path[now + 1]?.at ?? S.last;
    const k = 1 - (1 - seg(p.at, till)) ** 4;
    const ex = p.to[0] - Math.sin(p.yaw) * (p.size + 2.2);
    const ez = p.to[1] - Math.cos(p.yaw) * (p.size + 2.2);
    stand(lerp(ex, p.to[0], k), lerp(ez, p.to[1], k), p.yaw + (now % 4 === 3 ? TAU * (easeOut(seg(p.at, p.at + 0.16)) - 1) : 0));
    if (t < p.at + 0.02) vanish();
  } else if (t < S.go) stand(PX(from), PZ(from), c.yaw);
  else if (t < path[0].at) vanish();
  else {
    const d = far - 3.4 * (1 - easeOut(seg(S.last + 0.05, S.land + 0.3)));
    stand(PX(d, aside), PZ(d, aside), c.yaw);
    if (t < S.last + 0.05) vanish();
  }
  blaze(quiet && t > S.go && t < S.land ? 0.5 : 0);
  const p = st.p;

  // ---- The breath in: all there is of it, to you.
  if (on(0.15)) sound('cast_wind', p.x, p.z, 60, 0.8);
  if (t < S.still - 0.1 && Math.floor(t * 26) !== Math.floor((t - st.dt) * 26)) {
    const i = Math.floor(t * 26);
    for (let q = 0; q < 2; q++) {
      const a = c.yaw + Math.PI * (0.42 + 1.16 * rnd(i, q)); // (none of it through the lens)
      const r = 2.8 + 3 * rnd(i, q + 3);
      const [x, y, z] = [p.x + Math.sin(a) * r, up(0.25 + 0.9 * rnd(i, q + 6)), p.z + Math.cos(a) * r];
      streak(x, y, z, lerp(x, p.x, 0.62), lerp(y, up(0.6), 0.62), lerp(z, p.z, 0.62), 0.014, 0.22, PALE);
    }
  }
  if (on(S.still)) card({ tile: 'thickRing', x: p.x, y: p.y + 0.1, z: p.z, size: 1, grow: 34, life: 0.6, face: 'ground', color: PALE, hot: 0.2, alpha: 0.5 });
  // Gone.
  if (on(S.go)) {
    card({ tile: 'puffRing', x: PX(from), y: ground(PX(from), PZ(from)) + 0.12, z: PZ(from), size: 1.5, grow: 3.4, life: 0.6, face: 'ground', color: PALE, hot: 0.2 });
    punch(0.3);
  }

  // ---- What's left of each cut: the line of the blade, hung in the air; a thread from each to the next; and who you were.
  const loose = seg(S.wind, S.wind + 0.3);
  path.forEach((q, j) => {
    const cut = S.wind + 0.05 + 0.045 * j;
    if (on(q.at + 0.03)) {
      sound('swing', q.x, q.z, 60, 0.5);
      shake(0.12);
      punch(0.18);
      if (j < 2) lines(0.35);
      card({ tile: 'glint', x: q.x, y: q.y, z: q.z, size: 1.9 * q.size, grow: 1.3, life: 0.16, hot: 0.9, color: PALE });
    }
    if (t < q.at || t > cut + 0.3) return;
    const lit = seg(cut - 0.03, cut);
    const gone = seg(cut + 0.04, cut + 0.3);
    const tip = TIPS[j % 4];
    const way = j % 2 ? -1 : 1;
    // (Its plane: level, tipped over to the side of the way it was going.)
    const n = { x: Math.cos(q.yaw) * Math.sin(tip), y: Math.cos(tip), z: -Math.sin(q.yaw) * Math.sin(tip) };
    const round = 3.5 * easeOut(seg(q.at, q.at + 0.12));
    const a0 = q.yaw + way * (round - 1.75);
    // (The head of it, turned about that plane.)
    const flat = { x: Math.sin(a0), z: Math.cos(a0) };
    const over = flat.x * n.x + flat.z * n.z;
    const R = (1.85 + 1.1 * gone) * q.size;
    ribbon(12 + j, q.x, q.y, q.z, q.x + (flat.x - over * n.x) * R, q.y - over * n.y * R, q.z + (flat.z - over * n.z) * R, way * round, (0.62 + 0.4 * lit) * q.size, (0.8 + 0.2 * lit) * (1 - gone), lit ? '#ffffff' : JADE, n.x, n.y, n.z);
    if (t < S.wind + 0.3) {
      const y0 = ground(q.from[0], q.from[1]) + 0.95;
      const k = seg(q.at - 0.04, q.at + 0.05);
      propTo(20 + j, 'beam', q.from[0], y0, q.from[1], lerp(q.from[0], q.to[0], k), lerp(y0, ground(q.to[0], q.to[1]) + 0.95, k), lerp(q.from[1], q.to[1], k), 0.06 + 0.1 * loose, 0.9 * (1 - loose), PALE).m = 2;
    }
    const next = path[j + 1]?.at ?? S.last;
    const fade = seg(next, next + 0.45);
    if (t > next && fade < 1) propTo(28 + (j % 3), 'echo', q.to[0], ground(q.to[0], q.to[1]), q.to[1], q.to[0] + Math.sin(q.yaw), 0, q.to[1] + Math.cos(q.yaw), c.ph, 0.6 * (1 - fade), JADE).h = [1, 2, 5, 4][j % 4];
  });
  if (on(S.last + 0.05)) {
    crush(fx, fz, 3);
    sound('swing', fx, fz, 60, 0.4);
  }
  if (t > S.last + 0.05 && t < S.land + 0.25 && Math.floor(t * 30) !== Math.floor((t - st.dt) * 30)) card({ tile: 'smoke', smoke: true, x: p.x - sx * 0.5, y: p.y + 0.15, z: p.z - cz * 0.5, size: 0.7, grow: 2.2, life: 0.7, alpha: 0.5, color: '#b9c4b4', vx: -sx, vz: -cz });

  // ---- The breath out.
  if (on(S.out + 0.12)) {
    for (let i = 0; i < 3; i++) card({ tile: 'smoke', smoke: true, x: p.x + sx * (0.5 + 0.1 * i), y: mouth().y, z: p.z + cz * (0.5 + 0.1 * i), size: 0.24 + 0.1 * i, grow: 2.6, life: 0.7, alpha: 0.5, color: '#ffffff', vx: sx * (0.7 + 0.5 * i), vy: 0.1, vz: cz * (0.7 + 0.5 * i) });
  }

  // ---- It all comes at once.
  if (on(S.wind)) {
    sound('cast_whoosh', c.ax, c.az, 90, 1);
    sound('swing_heavy', c.ax, c.az, 90, 1);
    impact(0.1);
    shake(1);
    punch(0.7);
    lines(0.8);
    shock(c.ax, c.az, 13, 0.5, 0, PALE);
    shock(c.ax, c.az, 17, 0.6, 0.08, JADE);
    sparks(c.ax, g0 + 0.5, c.az, 40, 14, { life: 0.9, size: 0.26, color: '#ffffff', fadeTo: JADE, gravity: -6, drag: 0.8 }, true);
  }
  // (The ground's breath, going up past them.)
  if (t > S.wind && t < S.blow + 0.3 && Math.floor(t * 30) !== Math.floor((t - st.dt) * 30)) {
    const i = Math.floor(t * 30);
    for (let q = 0; q < 4; q++) {
      const [d, e] = [(rnd(i, q) - 0.5) * 22, (rnd(i, q + 5) - 0.5) * 22];
      card({ tile: 'trace', x: PX(d, e), y: g0 + 1 + 12 * rnd(i, q + 9), z: PZ(d, e), size: 2.4, stretch: 0.22, tall: 7, face: 'stand', life: 0.36, vy: 26, hot: 0.4, alpha: 0.42, color: q % 2 ? PALE : JADE });
      if (q < 2) card({ tile: 'smoke', smoke: true, x: PX(d, e), y: ground(PX(d, e), PZ(d, e)) + 0.4, z: PZ(d, e), size: 2, grow: 2, life: 0.7, alpha: 0.4, vy: 7, color: '#b9c4b4' });
    }
    shake(0.28);
  }

  // ---- Those caught.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', c.dur, true);
    const mark = path.findIndex((q) => q.v === v);
    const at = S.wind + 0.05 + 0.045 * (mark < 0 ? i % many : mark);
    if (on(at)) {
      const [x, y, z] = [vx(v), midY(v), vz(v)];
      chip(v, 0.3);
      hitFx(x, y, z, 2.2 * v.u.def.scale, JADE);
      card({ tile: 'slice', x, y, z, size: 5 * v.u.def.scale, grow: 1.4, life: 0.3, hot: 1, color: PALE, rot: rnd(i, 5) * TAU, body: 0.4 });
      sound('hit', x, z, 60, 0.7);
      if (v.big) shake(0.7);
    }
    if (on(at + 0.35)) {
      chip(v, 0.2);
      card({ tile: 'slice', x: vx(v), y: midY(v), z: vz(v), size: 4 * v.u.def.scale, grow: 1.5, life: 0.26, hot: 1, color: JADE, rot: rnd(i, 8) * TAU, body: 0.3 });
    }
    if (t >= S.blow) return;
    const k = easeOut(seg(at + 0.02, S.blow));
    const high = v.big ? 4.5 : HIGH - 3.2 + 6 * rnd(i, 2);
    const drawn = 0.25 * k;
    const [x, z] = [lerp(v.hx, c.ax, drawn) + 0.8 * k * Math.sin(t * 1.6 + i), lerp(v.hz, c.az, drawn) + 0.8 * k * Math.cos(t * 1.4 + i * 2)];
    // (Measured from where the caster's stood, if that's higher: up out of whatever hole they were in, and into sight.)
    const y = lerp(v.hy, Math.max(g0, ground(fx, fz)) + high + 0.35 * Math.sin(t * 3 + i), k);
    if (v.big) seize(v, x, y, z);
    else {
      hold(v, x, y, z);
      v.spin = 2.6 * k * (i % 2 ? 1 : -1);
    }
    v.roll = 0.5 * k * Math.sin(t * 1.3 + i * 1.7);
    v.stance = flow(t, [[0, WARY], [at, WARY], [at + 0.14, HUNG]]);
  });

  // ---- The great blade: up from under them, through all of them, and on through the sky.
  if (on(S.arm - 0.05)) sound('charge', p.x, p.z, 60, 0.6);
  if (t > S.blow - 0.16 && t < S.blow + 0.6) {
    const k = seg(S.blow - 0.16, S.blow + 0.42);
    for (let i = 0; i < 3; i++) {
      const y = g0 - 6 + 62 * k ** 1.25 - i * (1.2 + 2.6 * k);
      const s = propTo(4 + i, 'slash', PX(-1.5 * i), y, PZ(-1.5 * i), PX(-1.5 * i - 0.2), y + 1, PZ(-1.5 * i - 0.2), (30 + 26 * k) * (1 - 0.16 * i), (i ? 0.5 : 1) * Math.min(1, 5 * (1 - k)), i === 1 ? PALE : JADE);
      s.h = 0;
      s.m = Math.PI / 1.4; // (stood up on end)
    }
  }
  if (on(S.blow)) {
    sound('explosion', c.ax, c.az, 120);
    sound('finisher', c.ax, c.az, 120);
    impact(0.18);
    flash(0.5);
    shake(1.7);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 6);
    shock(c.ax, c.az, 40, 0.75, 0, PALE);
    shock(c.ax, c.az, 28, 0.85, 0.08, JADE);
    each((v, i) => {
      const [x, y, z] = [vx(v), midY(v), vz(v)];
      finish(v, 0.5);
      hitFx(x, y, z, 3 * v.u.def.scale, i % 2 ? PALE : JADE);
      card({ tile: 'slice', x, y, z, size: 6.5 * v.u.def.scale, grow: 1.5, life: 0.36, hot: 1, color: PALE, rot: (rnd(i, 11) - 0.5) * 0.6, body: 0.5 });
      if (v.big) return;
      fling(v, PX(0), PZ(0), 3 + 3 * rnd(i, 3), 13 + 5 * rnd(i, 4));
      // (Whoever lives through that has the wind knocked out of them.)
      v.u.stun = Math.max(v.u.stun, 4);
    });
    sparks(c.ax, g0 + HIGH, c.az, 70, 20, { life: 1.1, size: 0.3, color: '#ffffff', fadeTo: JADE, gravity: 5, drag: 0.8 });
  }
  each((v) => fell(v, S.blow));

  // ---- The shots.
  if (t < S.still + 0.05) {
    // In front of them, close; and in, with the breath.
    const k = sm(seg(0, S.still));
    const o = eye(from + lerp(4.4, 2.9, k), lerp(-1.5, -0.7, k), 0.9, 0.5);
    camAt(o.x, Math.max(o.y, p.y + lerp(0.9, 1.25, k)), o.z, p.x, up(lerp(0.52, 0.62, k)), p.z, 2, 0.04 * (1 - k));
    key(1.2, '#f0fff8', 5);
  } else if (t < S.go) {
    // Behind them, low: everybody, stopped, and the leaves stopped among them.
    const k = seg(S.still, S.go);
    const o = eye(from - lerp(3.6, 3.2, k), lerp(-2.2, -1.9, k), 1, 0.7);
    camAt(o.x, Math.max(o.y, p.y + 1), o.z, PX(1), g0 + 1.9, PZ(1), 6, -0.03);
    key(1.6, '#f0fff8', 12);
  } else if (now >= 0 && now < 2) {
    // Beside each of the first two, near enough to see there's no more to it than that.
    const q = path[now];
    c.shown = false;
    solo(q.v);
    const k = seg(q.at, path[now + 1].at);
    // (From the side they didn't come from, or the thread runs right through the lens.)
    const s = Math.cos(q.yaw) * (q.from[0] - q.x) - Math.sin(q.yaw) * (q.from[1] - q.z) > 0 ? -1 : 1;
    const w = Math.max(1, q.size);
    const out = (4.4 - 0.5 * k) * w;
    const [ax, az] = [q.x + Math.cos(q.yaw) * s * out + Math.sin(q.yaw) * (2.6 - 0.8 * k), q.z - Math.sin(q.yaw) * s * out + Math.cos(q.yaw) * (2.6 - 0.8 * k)];
    camAt(ax, Math.max(ground(ax, az) + 0.6, q.y - 0.1 + 0.4 * k), az, q.x + Math.sin(q.yaw) * 0.9, q.y - 0.05, q.z + Math.cos(q.yaw) * 0.9, 2, 0.06 * s);
    key(2, '#f0fff8', 9);
  } else if (t < S.last + 0.02) {
    // Up over the lot of it: one thread, back and forth, with somebody at every turn.
    const k = sm(seg(path[Math.min(2, many - 1)].at, S.last));
    const [mx, mz] = [path.reduce((s, q) => s + q.x, 0) / many, path.reduce((s, q) => s + q.z, 0) / many];
    const wide = Math.max(4.5, ...path.map((q) => Math.hypot(q.x - mx, q.z - mz)));
    const off = wide * lerp(1.15, 1, k) + 2.5;
    const a = c.yaw + Math.PI + lerp(0.95, 0.6, k);
    const [x, z] = [mx + Math.sin(a) * off, mz + Math.cos(a) * off];
    camAt(x, Math.max(ground(x, z) + 3, g0 + wide * lerp(0.85, 1.25, k) + 1.5), z, mx, g0 + 0.7, mz, lerp(2, 6, k), -0.04);
    key(3, '#f0fff8', 30);
  } else if (t < S.high) {
    // In front of them, and all of it behind them: nothing; still nothing; and then everything. They don't look round.
    const k = sm(seg(S.last, S.out));
    const o = eye(far + lerp(4.6, 3.5, k), aside + lerp(1.7, 1.15, k), 0.8, 0.5);
    const y = Math.max(o.y, p.y + lerp(0.7, 1.05, k));
    const lift = easeIn(seg(S.wind + 0.12, S.high)) * 2.6;
    camAt(o.x, y, o.z, PX(far - 1.5, aside - 0.55), up(0.62) + lift, PZ(far - 1.5, aside - 0.55), 8, -0.02);
    key(1.2, '#f0fff8', 5);
  } else if (t < S.arm - 0.02) {
    // Up there with them; and a long way down, somebody with their back to it.
    const k = seg(S.high, S.arm);
    const o = eye(lerp(-7.5, -6.4, k), lerp(-4.4, -3, k), HIGH + lerp(1.8, 3.8, k), 3);
    camAt(o.x, o.y, o.z, PX(3), g0 + lerp(8.5, 7, k), PZ(3), 12, 0.07);
    key(3, '#f0fff8', 20);
  } else if (t < S.close) {
    // Low, in front, looking up past them: an arm goes up, and the sky's opened from one side to the other.
    const k = sm(seg(S.arm, S.close));
    const o = eye(far + lerp(3.5, 4.3, k), aside + lerp(-1.5, -1.2, k), 0.4, 0.4);
    camAt(o.x, Math.max(o.y, p.y + 0.4), o.z, PX(far - 6, aside * 0.5), p.y + lerp(3.6, 5.6, sm(seg(S.arm, S.blow + 0.35))), PZ(far - 6, aside * 0.5), 26, 0.02);
    key(t < S.blow ? 1.2 : 1.9, t < S.blow ? '#f0fff8' : '#fff2cf', 7);
  } else {
    // And close: they do look, then. There's a wind again, and leaves on it.
    const k = sm(seg(S.close, S.end));
    const o = eye(far + lerp(3.5, 3, k), aside + lerp(1.7, 1.3, k), 0.7, 0.5);
    camAt(o.x, Math.max(o.y, p.y + 0.85), o.z, p.x, up(0.66), p.z, 6, -0.03);
    key(2, '#fff2cf', 5);
  }
  if (t > S.blow && t < S.end) light(PX(far - 3), g0 + 8, PZ(far - 3), 5 * open * (1 - seg(S.end - 0.6, S.end)), 26, 0.08, '#ffe9b0');
}
defineMove('stillwind', 'Stillwind', stillwind, SW.end, 22, 12);
setBlast('stillwind', 36);
