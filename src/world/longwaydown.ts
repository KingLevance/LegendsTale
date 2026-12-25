/* The Long Way Down, the King's own: a foot put down on a step that isn't there. The rest of his tower comes up after it,
   under everybody; they go up the outside of it, from one to the next of all those he was ever scared of, and at the top
   somebody's sitting in his chair, who has been waiting. Then there's no floor. (See moves.ts for how a cut reads; stairway.ts
   for when and where; tower.ts and stonekin.ts for what's seen.) */
import {
  apart, aside, bareHands, beats, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, fell, finish, flash, fling, ground, hold, impact, key, lerp, light, lines, march, on, pose, prop, propTo,
  punch, rnd, scorch, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, vanish,
} from './cutaway';
import { boom, defineMove, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage, THROWN, WARY } from './moves8';
import { ARRIVED, BOTTOM, flight, lensAt, lensHigh, LIFT, LW, MEETS, OUT, type Post, R, ROUND, STUB, sunk, TALL, TOP, WAITING } from './stairway';
import { type Beat, flow, type Stance } from './stance';

type S = Partial<Stance>;
const TAU = Math.PI * 2;
const GOLD = '#ffc24a';
const PALE = '#ffe9c4';
const DUST = '#d8c6c0';
const NIGHT = '#120d2e';

/** How far the chair is from the middle, and how high its seat is off the floor. */
const CHAIR = 3.5;
const SEAT = 1.13;
/** How far from the middle it ends. */
const OFF = 8.8;

/** How far off the lens is on the way up, and how wide. */
const BACK_OFF = 14;
const WIDER = 6;

const STOOD: S = { drop: 0.03, r: [-0.34, -0.86, 0.06], l: [0.34, -0.86, 0.06], rf: [-0.24, 0, 0.06], lf: [0.24, 0, -0.06], nod: 0.1 };
/** A foot up, and on to nothing; and the weight on to it. */
const LIFTED: S = { drop: 0.06, lean: 0.1, r: [-0.5, -0.72, -0.12], l: [0.5, -0.7, 0.25], rf: [-0.2, 0.72, 0.52], lf: [0.2, 0, -0.08], nod: 0.34 };
const TRIED: S = { drop: 0.06, lean: 0.16, r: [-0.52, -0.7, -0.1], l: [0.5, -0.7, 0.3], rf: [-0.2, 0.42, 0.66], lf: [0.2, 0, -0.1], nod: 0.4 };
const LOOKED: S = { walk: 1, rs: 0.7, ls: 0.7, nod: -0.3, r: [-0.4, -0.8, 0.1], l: [0.4, -0.8, 0.1] };
const RAN: S = { walk: 1, rs: 1, ls: 1, lean: 0.14, nod: -0.22 };
/** In the chair: chin on a fist; a look over the edge; back, with a foot up; and it comes down. */
const SEATED = { hang: 1, rf: [-0.28, -0.52, 0.62] as [number, number, number], lf: [0.3, -0.5, 0.66] as [number, number, number] };
const WAITED: S = { ...SEATED, lean: 0.24, tip: 0.12, twist: 0.12, r: [0.16, 0.2, 0.36], l: [0.52, -0.42, 0.42], nod: -0.2, look: -0.1 };
const TAPPING: S = { ...WAITED, lf: [0.3, -0.24, 0.8] };
const OVER: S = { ...SEATED, lean: 0.92, r: [-0.4, -0.5, 0.55], l: [0.45, -0.5, 0.5], nod: 0.55 };
const HEARD: S = { ...OVER, lean: 0.8, nod: 0.35, look: 0.25 };
const BACK: S = { ...SEATED, lean: -0.12, r: [-0.6, -0.42, 0.42], l: [0.6, -0.42, 0.42], nod: 0.02 };
const HEEL: S = { ...BACK, lean: -0.2, rf: [-0.24, 0.12, 0.82], nod: 0.16 };
const DOWN: S = { ...BACK, lean: 0.12, rf: [-0.26, -0.62, 0.6], nod: 0.2 };
const RODE: S = { ...SEATED, lean: -0.16, r: [-0.62, -0.36, 0.4], l: [0.62, -0.36, 0.4], nod: 0.12, rf: [-0.3, -0.4, 0.75], lf: [0.32, -0.4, 0.75] };
const JOLTED: S = { ...SEATED, lean: 0.3, r: [-0.62, -0.42, 0.4], l: [0.62, -0.42, 0.4], nod: 0.35 };
const RISEN: S = { drop: 0.25, lean: 0.42, r: [-0.45, -0.55, 0.35], l: [0.45, -0.55, 0.35], rf: [-0.26, 0, 0.1], lf: [0.26, 0, -0.08], nod: 0.1 };
const DUSTED: S = { drop: 0.03, lean: 0.06, r: [0.1, -0.55, 0.5], l: [0.3, -0.85, 0.05], rf: [-0.24, 0, 0.06], lf: [0.24, 0, -0.06], nod: 0.3 };
const STROLLED: S = { walk: 1, rs: 1, ls: 1, nod: 0.12 };

/** Flat on their fronts, looking up. */
const SPRAWLED: S = { drop: 0.95, lean: 1.25, r: [-0.6, -0.1, 0.75], l: [0.6, -0.1, 0.7], rf: [-0.35, 0.05, -0.75], lf: [0.35, 0.05, -0.7], nod: 0.1 };
/** How far `x` is from `a` to `b` (either way about), 0..1. */
const part = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
/** Where in the clump each of them is. */
const spot = (i: number, n: number) => {
  const a = i * 2.4;
  const r = n < 2 ? 0 : 0.45 + 1.15 * Math.sqrt((i + 0.3) / n);
  return [Math.cos(a) * r, 0.75 * Math.sin(i * 1.7) * Math.min(1, n / 3), Math.sin(a) * r * 0.8];
};

function longwaydown() {
  const { c, t, sx, cz, PX, PZ, from, n, tick } = stage();
  bareHands();
  apart();
  slow(t < LW.blow ? 0.03 : lerp(0.2, 0.75, seg(LW.blow + 0.7, LW.blow + 1.7)) * lerp(1, 0.1, seg(LW.rest, LW.rise)));

  // Where it stands: on them, and never on the caster; and to one side of the great, who are put back where they stood.
  if (c.mem[4] === undefined) {
    c.mem[4] = Math.max(0, from + 9.6);
    c.mem[5] = 0;
    if (c.victims.some((v) => v.big)) {
      const room = (e: number) => st.sim.arena.obstacles.reduce((s, o) => s + (Math.hypot(o.x - PX(c.mem[4], e), o.z - PZ(c.mem[4], e)) < 9 + o.r ? o.r : 0), 0) + 0.02 * Math.hypot(PX(0, e), PZ(0, e));
      c.mem[5] = room(8.5) < room(-8.5) ? 8.5 : -8.5;
    }
    c.mem[6] = c.pz;
  }
  const [D0, E0] = [c.mem[4], c.mem[5]];
  const [mx, mz] = [PX(D0, E0), PZ(D0, E0)];
  if (c.mem[7] === undefined) c.mem[7] = ground(mx, mz);
  const gM = c.mem[7];
  const [TX, TZ] = [(a: number, r: number) => PX(D0 - Math.cos(a) * r, E0 + Math.sin(a) * r), (a: number, r: number) => PZ(D0 - Math.cos(a) * r, E0 + Math.sin(a) * r)];
  const at = (a: number, r: number, h: number) => ({ x: TX(a, r), y: gM + h, z: TZ(a, r) });
  const g1 = ground(c.px, c.pz);
  const many = c.victims.length;

  // ---- The tower: up; off its feet when a foot is lifted; and down with it.
  const picked = t < LW.slam ? sm(seg(LW.foot + 0.16, LW.heel - 0.05)) : 1 - easeIn(seg(LW.slam, LW.blow));
  const down = t > LW.blow ? sunk(t - LW.blow) : 0;
  const floor = TALL + picked * LIFT - down;
  // (The lowest of the ground round what's left of it, once that's been broken: on a hill there's more of it left, down that side.)
  if (t > LW.blow && c.mem[11] === undefined) {
    c.mem[11] = gM;
    for (let i = 0; i < 12; i++) c.mem[11] = Math.min(c.mem[11], ground(TX((i / 12) * TAU, R + 0.4), TZ((i / 12) * TAU, R + 0.4)));
    c.mem[11] = Math.max(c.mem[11], gM - 9);
  }
  const under = c.mem[11] ?? gM;
  if (t > LW.burst - 0.05 && t < LW.end) {
    const k = prop(0, 'kingtower', mx, gM, mz, R, 0.35 + 0.9 * seg(LW.foot, LW.heel) * (t < LW.blow ? 1 : 0));
    [k.nx, k.nz, k.h, k.k, k.ny, k.ty] = [-sx, -cz, t, picked, c.key, under];
    k.m = sm(seg(LW.crumble - 0.4, LW.end - 0.15));
  }
  const gone = seg(LW.crumble, LW.end - 0.35);
  if (t > LW.over - 0.5 && t < LW.end) {
    const k = prop(1, 'kingtop', mx, gM + floor, mz, R, 0.4 + 0.8 * Math.max(Math.exp(-Math.max(0, t - LW.tap) * 3) * seg(LW.tap - 0.05, LW.tap), seg(LW.foot, LW.heel) * (1 - seg(LW.blow, LW.blow + 0.6))));
    [k.nx, k.nz, k.ty] = [-sx, -cz, under];
    k.h = easeOut(seg(LW.tap + 0.03, LW.tap + 0.34)) * (1 - sm(seg(LW.lean + 0.55, LW.foot + 0.3)));
    k.k = gone;
  }

  // ---- The sky it goes up through; and the day comes back when it's down.
  const sky = sm(seg(LW.burst + 0.5, LW.grown + 0.4)) * (1 - sm(seg(LW.blow + 0.25, LW.rest + 0.2)));
  const late = t < LW.wide || (t > LW.heel && t < LW.slam) ? sm(seg(LW.grown, LW.heap - 0.2)) : 0.8;
  if (sky > 0) {
    const k = prop(2, 'stairsky', mx, gM, mz, 1, sky);
    [k.nx, k.nz, k.k] = [sx, cz, late];
  }
  dark(Math.max(0.52 * sky, 0.62 * sky * late), t < LW.shaft ? '#3a2350' : NIGHT);

  // ---- The steps up to it.
  const [md, me] = [D0 - Math.cos(MEETS.a) * MEETS.r, E0 + Math.sin(MEETS.a) * MEETS.r];
  const [fd, fe] = [from + 0.62, 0];
  const long = Math.hypot(md - fd, me - fe);
  const steps = Math.min(27, Math.ceil(long / 0.74));
  const [ux, uz] = [(PX(md, me) - PX(fd, fe)) / long, (PZ(md, me) - PZ(fd, fe)) / long];
  const run = long / steps;
  // (The first of them as steep as stairs are, however far there is to go.)
  const climb = MEETS.h + gM - g1;
  const bend = Math.max(1, Math.min(2.6, (0.44 * steps) / Math.max(1, climb)));
  const rise = (i: number) => climb * (1 - (1 - Math.min(1, i / steps)) ** bend);
  const come = seg(LW.step - 0.05, LW.step + 0.14) + seg(LW.step2 - 0.07, LW.step2 + 0.12) + seg(LW.step3 - 0.07, LW.step3 + 0.12) + (steps - 3) * easeIn(seg(LW.run, LW.burst + 0.75)) ** 0.8;
  if (t > LW.step - 0.05 && t < 5) {
    const k = prop(3, 'kingsteps', PX(fd, fe), g1 + rise(1), PZ(fd, fe), run);
    [k.nx, k.nz, k.h, k.m, k.k, k.tx, k.ny] = [ux, uz, come, climb - rise(1), steps * seg(4.2, 5), steps, bend];
    // (Each comes with a knock, and a ring of gold under it.)
    const [was, is] = [c.mem[8] ?? 0, Math.floor(come + 0.12)];
    for (let i = was; i < is; i++) {
      const [x, y, z] = [PX(fd, fe) + ux * run * i, g1 + rise(i + 1), PZ(fd, fe) + uz * run * i];
      sound('block', x, z, 60, i < 3 ? 0.9 : 0.35);
      if (i < 3) sound('bell', x, z, 60, 0.3 + 0.12 * i);
      card({ tile: 'thickRing', x, y: y - 0.1, z, size: 0.9, grow: 3.2, life: 0.45, color: GOLD, face: 'ground', hot: 0.8 });
      if (i < 10) sparks(x, y - 0.1, z, i < 3 ? 12 : 5, 2, { life: 0.6, size: 0.14, color: PALE, fadeTo: GOLD, gravity: 3, drag: 1.5 }, true);
      if (i < 3) light(x, y + 0.4, z, 6, 6, 0.35, GOLD);
    }
    c.mem[8] = is;
  }

  // ---- The caster.
  const seated = t >= LW.over - 0.4;
  const line: Beat[] = [
    [0, STOOD], [0.12, STOOD], [LW.step - 0.2, LIFTED], [LW.step, TRIED], [LW.step + 0.12, TRIED], [LW.step + 0.36, { ...LOOKED, nod: 0.3 }], [LW.step3, LOOKED], [LW.run, LOOKED], [LW.run + 0.35, RAN], [4.6, RAN],
    [LW.over - 0.4, WAITED, 'cut'], [LW.tap - 0.3, WAITED], [LW.tap - 0.1, TAPPING], [LW.tap, WAITED], [LW.shaft, WAITED], [LW.lean - 0.2, OVER], [LW.thud - 0.04, OVER], [LW.thud + 0.1, HEARD], [LW.thud + 0.2, HEARD],
    [LW.foot - 0.12, BACK], [LW.foot, BACK], [LW.foot + 0.3, HEEL], [LW.slam - 0.09, HEEL], [LW.slam - 0.02, DOWN], [LW.blow, DOWN], [LW.blow + 0.3, RODE], [LW.rest - 0.05, RODE], [LW.rest + 0.08, JOLTED], [LW.rest + 0.5, WAITED],
    [LW.rise - 0.05, WAITED], [LW.rise + 0.2, RISEN], [LW.rise + 0.42, DUSTED], [LW.walk - 0.02, DUSTED], [LW.walk + 0.12, STROLLED], [LW.ground - 0.12, STROLLED], [LW.ground + 0.12, STOOD],
  ];
  pose(flow(t, line));
  const outX = PX(D0 - OFF, E0);
  const outZ = PZ(D0 - OFF, E0);
  const [w0, w1] = [CHAIR - 0.75, -OFF]; // (from in front of the chair, to the ground)
  if (!seated) {
    // Up the first of them, and away; and at the wall, on round it by the tower's own, till that's between them and the lens.
    const first = sm(seg(LW.step + 0.1, LW.step + 0.4));
    const gone1 = first + sm(seg(LW.step2 - 0.08, LW.step2 + 0.24)) + sm(seg(LW.step3 - 0.06, LW.step3 + 0.25)) + (steps - 3) * easeIn(seg(LW.run, ARRIVED)) ** 0.75;
    const more = Math.max(0, t - ARRIVED) * Math.max(7, Math.min(10, ((steps - 3) * 1.5 * run) / (ARRIVED - LW.run)));
    const d = first * 0.62 + Math.max(0, gone1 - 1) * run + more;
    const q = Math.max(0, d - 0.62 - long) / ROUND.long;
    const k = Math.min(1, Math.max(0, d - 0.62) / long);
    const x = first < 1 ? PX(from + 0.62 * first) : PX(fd, fe) + (PX(md, me) - PX(fd, fe)) * k;
    const z = first < 1 ? PZ(from + 0.62 * first) : PZ(fd, fe) + (PZ(md, me) - PZ(fd, fe)) * k;
    if (t > LW.step + 0.12) march(d, t > LW.run + 0.3 ? 'Running_A' : 'Walking_A');
    stand(x, z, first < 1 ? c.yaw : Math.atan2(ux, uz));
    // (On whichever step it is, not through it.)
    c.lift = Math.max(0, g1 + rise(gone1 + more / run) - st.p.y);
    if (q > 0) {
      const a = MEETS.a - ROUND.turn * q;
      const [p, ahead] = [at(a, ROUND.r, 0), at(a - 0.1, ROUND.r, 0)];
      const [ox, oz] = [ahead.x - p.x, ahead.z - p.z];
      const o = Math.hypot(ox, oz);
      const come1 = sm(Math.min(1, q / 1.6));
      stand(p.x, p.z, Math.atan2(lerp(ux, ox / o, come1), lerp(uz, oz / o, come1)));
      c.lift = Math.max(0, gM + MEETS.h + ROUND.rise * (q + 0.35 * come1) - st.p.y);
      if (a < lensAt(t) - ROUND.hid) vanish();
    }
  } else if (t < LW.walk) {
    const up1 = sm(seg(LW.rise, LW.rise + 0.35));
    stand(PX(D0 + lerp(CHAIR, w0, up1), E0), PZ(D0 + lerp(CHAIR, w0, up1), E0), c.yaw + Math.PI);
    c.lift = Math.max(0, gM + floor + lerp(SEAT - 0.62, 0, up1) - st.p.y);
  } else {
    // Down off it, on steps that are there when they're wanted.
    const k = seg(LW.walk, LW.ground);
    const far = (w0 - w1) * lerp(k, sm(k), 0.4);
    const d = w0 - far;
    // (And stood still, once down.)
    if (t < LW.ground) march(far);
    stand(PX(D0 + d, E0), PZ(D0 + d, E0), c.yaw + Math.PI);
    const top = gM + STUB;
    const out = part(d, -R - 0.1, w1 + 0.3);
    const gE = ground(outX, outZ);
    c.lift = Math.max(0, (d > -R ? top : lerp(top, gE, out)) - st.p.y);
  }
  const p = st.p;
  if (t > LW.rise && t < LW.end) {
    const gE = ground(outX, outZ);
    const n1 = 6;
    const [r1, drop] = [(OFF - R - 0.3) / n1, (gE - gM - STUB) / (n1 + 1)];
    const k = prop(3, 'kingsteps', PX(D0 - R - 0.42, E0), gM + STUB + drop, PZ(D0 - R - 0.42, E0), r1);
    [k.nx, k.nz, k.m, k.tx] = [-sx, -cz, drop * n1, n1];
    k.h = n1 * seg(LW.walk - 0.1, LW.ground - 0.55);
    k.k = n1 * seg(LW.ground - 0.35, LW.end - 0.5);
    const [was, is] = [c.mem[9] ?? 0, Math.floor(k.h + 0.12)];
    for (let i = was; i < is; i++) {
      const [x, y, z] = [k.x - sx * r1 * i, k.y + drop * i, k.z - cz * r1 * i];
      sound('block', x, z, 50, 0.6);
      card({ tile: 'thickRing', x, y: y - 0.05, z, size: 0.9, grow: 2.6, life: 0.4, color: GOLD, face: 'ground', hot: 0.7 });
    }
    c.mem[9] = is;
  }

  // ---- Those caught.
  const put = (v: CutVictim, x: number, y: number, z: number, k: number) => (v.big ? seize(v, x, y, z, k) : hold(v, x, y, z, false, 0, k));
  const f = { ...flight(Math.max(LW.burst + 0.95, t)) };
  const [cx, cy, czz] = [TX(f.a, f.r), gM + f.h, TZ(f.a, f.r)];
  const last = WAITING.reduce<Post | null>((l, q) => (t >= q.off ? q : l), null);
  const held = WAITING.find((q) => t >= q.at && t < q.off);
  each((v, i) => {
    const own = rnd(i, 3);
    const size = v.u.def.scale;
    const small = Math.min(1, 1.55 / size);
    const [ox, oy, oz] = spot(i, many);
    v.iced = false;
    if (t < LW.burst) {
      put(v, v.hx, ground(v.hx, v.hz), v.hz, 1);
      v.stance = flow(t, [[1.2, WARY], [1.75, { ...WARY, nod: 0.55 }], [LW.burst - 0.05, { ...THROWN, nod: 0.6 }]]);
    } else if (t < LW.heap) {
      // Off the ground, all together; and up.
      const k = seg(LW.burst, LW.burst + 0.95);
      const s = lerp(1, small, k);
      const tight = held ? (held.who === 'maw' ? 0.62 : 0.72) : 1;
      let [x, y, z] = [cx + (sx * oz + cz * ox) * tight, cy + oy * tight - size * s, czz + (cz * oz - sx * ox) * tight];
      if (k < 1) {
        const e = easeOut(k);
        const up1 = gM + 12.5 + oy - size * s;
        [x, y, z] = [lerp(v.hx, x, k), lerp(v.hy, up1, e), lerp(v.hz, z, k)];
      }
      const land = seg(LW.heap - 0.16, LW.heap);
      if (land > 0) y = lerp(y, gM + TALL + 0.02, land);
      if (held?.who === 'maw') y += -2.6 * sm(seg(held.at + 0.24, held.at + 0.34)) * (1 - sm(seg(held.off - 0.12, held.off)));
      if (held?.who === 'maw') y = Math.max(y, gM + held.high + 0.05);
      put(v, x, y, z, s);
      v.iced = held?.who === 'warden' && t > held.at + 0.05;
      const turning = held ? 0 : 1;
      const since = last ? t - last.off : t - LW.burst;
      const rate = (own > 0.5 ? 1 : -1) * (4.6 + 3 * own);
      v.spin = turning * rate * since * (1 - land) + (held && !v.iced ? 0.2 * Math.sin(t * 9 + i) : 0);
      v.roll = turning * (own - 0.5) * 2.4 * Math.sin(since * 5) * (1 - land);
      v.stance = v.iced ? flow(0, [[0, HUNG]]) : flow(t + own * 0.12, [[LW.burst, THROWN], [LW.burst + 0.3, HUNG], [LW.heap - 0.1, HUNG], [LW.heap, FLAT]]);
    } else if (t < LW.tap + 0.06) {
      const [x, z] = [TX(0, 0.4) + (sx * oz + cz * ox) * 1.2, TZ(0, 0.4) + (cz * oz - sx * ox) * 1.2];
      const bounce = 0.4 * Math.sin(Math.PI * seg(LW.heap, LW.heap + 0.24));
      put(v, x, gM + TALL + bounce, z, small);
      v.u.yaw = c.yaw;
      // (Down on their hands, so there's seeing who's over them.)
      v.stance = flow(t - own * 0.15, [[LW.heap, SPRAWLED], [LW.heap + 0.5, SPRAWLED], [LW.heap + 0.85, { ...SPRAWLED, nod: -0.75 }], [LW.tap, { ...SPRAWLED, nod: -0.7 }]]);
    } else if (t < LW.blow) {
      // Down the middle of it.
      const k = Math.max(0, t - LW.tap - 0.06);
      const whole = LW.thud - LW.tap - 0.06 + own * 0.08;
      const fallen = Math.min(1, k / whole);
      const h = TALL * (1 - fallen ** 1.75);
      put(v, TX(0, 0.4) + (sx * oz + cz * ox) * lerp(1.05, 1.3, fallen), gM + h, TZ(0, 0.4) + (cz * oz - sx * ox) * lerp(1.05, 1.3, fallen), small);
      v.spin = fallen < 1 ? (own - 0.5) * 5 * fallen : 0;
      v.stance = fallen < 1 ? flow(t, [[LW.tap, SPRAWLED], [LW.tap + 0.35, HUNG]]) : flow(t, [[LW.foot, FLAT], [LW.foot + 0.6, { ...CRANED, drop: 0.7, nod: -0.8 }]]);
    } else if (v.big) fell(v, LW.blow, 2.2, 0.95);
  });

  // ---- The ground comes up under them.
  if (on(LW.run)) {
    sound('rumble', mx, mz, 180, 1);
    sound('gather', mx, mz, 120, 0.6);
  }
  if (t > LW.run && t < LW.burst + 0.9) shake(0.1 + 0.35 * seg(LW.run, LW.burst));
  if (t > LW.run && t < LW.burst && tick(24)) {
    const a = rnd(n, 1) * TAU;
    const r = R * (0.7 + 0.5 * rnd(n, 2));
    sparks(mx + Math.cos(a) * r, ground(mx + Math.cos(a) * r, mz + Math.sin(a) * r) + 0.1, mz + Math.sin(a) * r, 3, 2.4, { life: 0.8, size: 0.8, grow: 2, color: DUST, alpha: 0.5, gravity: -0.5, drag: 2, glow: false });
  }
  if (on(LW.burst)) {
    sound('explosion', mx, mz, 200, 1);
    sound('slam', mx, mz, 200, 1);
    shake(1.3);
    punch(0.7);
    lines(0.4);
    crush(mx, mz, 15);
    shock(mx, mz, 26, 0.7, 0, PALE);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rnd(i, 5);
      const [x, z] = [mx + Math.cos(a) * R, mz + Math.sin(a) * R];
      card({ tile: 'smoke', smoke: true, x, y: gM + 1.2, z, size: 3.6, grow: 2.2, life: 1.3, hold: 0.25, rot: a, color: DUST, alpha: 1.1, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 1.6 });
      sparks(x, gM + 0.6, z, 7, 9, { life: 1.3, size: 0.5, color: '#6d5a63', gravity: 14, drag: 0.4, glow: false });
    }
    each((v) => chip(v, 0.04));
  }
  if (t > LW.burst && t < LW.grown && tick(20)) {
    const a = rnd(n, 7) * TAU;
    sparks(mx + Math.cos(a) * R * 1.1, gM + 0.4, mz + Math.sin(a) * R * 1.1, 4, 5, { life: 1, size: 1, grow: 2, color: DUST, alpha: 0.5, gravity: 2, drag: 1.6, glow: false });
  }
  // (And a knock for every course of it that goes on.)
  beats(LW.grown, LW.over - 0.5, 26, (i) => sound('block', mx, mz, 90, 0.18 + 0.1 * rnd(i, 9)));

  // ---- Everybody he was ever scared of.
  WAITING.forEach((q, i) => meet(q, i));
  function meet(q: Post, i: number) {
    const shown = t < LW.tap ? t > q.at - 1.35 && t < q.off + 1.35 : t < LW.lean + 0.1 && t > LW.shaft - 0.05;
    const looking = t >= LW.tap;
    const [x, z] = [TX(q.a, looking ? R + 1.15 : OUT), TZ(q.a, looking ? R + 1.15 : OUT)];
    const y = gM + q.high;
    // (Turned along the wall, to meet them; or in at the door.)
    const [fa, fr] = looking ? [q.a, 0] : [q.a - q.side * 0.7, OUT * 1.02];
    const [dx, dz] = [TX(fa, fr) - x, TZ(fa, fr) - z];
    const d = Math.hypot(dx, dz) || 1;
    const s = t - q.at;
    // (Down the middle they're only seen as they go by: never more than three at once.)
    const by = looking ? Math.abs(shaftLens(t) - q.high + 6) < 12 : true;
    if (shown && by) {
      const slot = 4 + (i % 3);
      const e = prop(slot, 'echostone', x, y, z, q.tall, looking ? 1.2 : 0.25 + 0.4 * part(s, -1.2, 0) + 0.45 * Math.exp(-Math.abs(s) * 7), q.color);
      [e.nx, e.nz, e.m, e.h, e.k] = [dx / d, dz / d, i, looking ? t : s, looking ? 1 : 0];
    }
    if (looking) return;
    const near = seg(q.at - 1.1, q.at) * (1 - seg(q.off + 0.5, q.off + 1.1));
    if (near > 0) light(TX(q.a, OUT + 3.4), y + 3.4, TZ(q.a, OUT + 3.4), 1.6 * near, 12, 0.08, q.color);
    const hit = on(q.at);
    const sent = on(q.off);
    const [hx, hy, hz] = [cx, cy, czz];
    if (hit) {
      each((v) => chip(v, q.worth * (q.off > q.at ? 0.5 : 1)));
      shake(0.5);
    }
    if (sent) {
      if (q.off > q.at) each((v) => chip(v, q.worth * 0.5));
      shake(0.9);
      punch(0.55);
      flash(0.1);
      card({ book: 'hit', x: hx, y: hy, z: hz, size: 3.6, life: 0.3, color: q.color, hot: 0.8, rot: i });
      card({ tile: 'spikes', x: hx, y: hy, z: hz, size: 2.8, grow: 2.2, life: 0.24, color: q.color, hot: 1, rot: i * 2 });
      card({ tile: 'light', x: hx, y: hy, z: hz, size: 3.6, grow: 1.3, life: 0.18, color: q.color, hot: 0.6, alpha: 0.5 });
      light(hx, hy, hz, 6, 16, 0.25, q.color);
      // (Stone dust knocked off whoever it was, and the wind of them going.)
      sparks(hx, hy, hz, 16, 8, { life: 0.8, size: 0.3, color: DUST, gravity: 9, drag: 1, glow: false });
      sound('hit_heavy', hx, hz, 100, 1);
      sound('slam', hx, hz, 100, 0.55);
    }
    if (s > -0.5 && s < 0.1 && on(q.at - (q.who === 'champion' ? 0.28 : 0.2))) sound(q.who === 'scholar' ? 'page' : 'swing_heavy', x, z, 80, 0.9);
    if (q.who === 'champion') {
      if (s > -0.14 && s < 0.12 && tick(40)) sparks(lerp(x, hx, 0.75), hy - 1.6 + 8 * (s + 0.1), lerp(z, hz, 0.75), 4, 2, { life: 0.5, size: 0.5, color: '#ffd080', fadeTo: q.color, gravity: -2, drag: 2 });
      if (sent) {
        sound('blast_fire', hx, hz, 110, 0.9);
        card({ book: 'boom', x: hx, y: hy + 0.6, z: hz, size: 5, life: 0.8, color: q.color, hot: 0.55 });
        sparks(hx, hy, hz, 26, 11, { life: 0.9, size: 0.34, color: '#ffe0a0', fadeTo: q.color, gravity: 6, drag: 1 });
      }
    } else if (q.who === 'captain') {
      if (sent) {
        sound('thunder', hx, hz, 130, 0.9);
        // (One stroke, and it goes on from each of them to the next.)
        card({ tile: 'slice', x: hx, y: hy, z: hz, size: 7.5, life: 0.22, color: q.color, hot: 1, face: 'yaw', yaw: Math.atan2(TX(q.a, 1) - mx, TZ(q.a, 1) - mz), rot: -0.35 });
        let [px, py, pz] = [x + (dx / d) * 1.6, y + 2.6, z + (dz / d) * 1.6];
        each((v) => {
          const vy = v.y + v.u.def.scale * 0.8;
          propBolt(px, py, pz, v.x, vy, v.z, q.color);
          [px, py, pz] = [v.x, vy, v.z];
        });
      }
      if (s > 0 && s < 0.5 && many && tick(16)) {
        const v = c.victims[n % many];
        const w = c.victims[(n * 3 + 1) % many];
        propBolt(v.x, v.y + 1, v.z, w.x, w.y + 0.6, w.z, q.color);
      }
    } else if (q.who === 'bramble') {
      // Out of the wall either side of him, round them, and over his head.
      const out = easeOut(seg(q.at - 0.3, q.at)) * (1 - sm(seg(q.off + 0.05, q.off + 0.4)));
      if (out > 0.02) for (let j = 0; j < 3; j++) {
        const a = q.a + q.side * (0.1 + 0.16 * j);
        const end = [hx + Math.cos(j * 2.1 + t) * 0.7, hy - 0.4 + j * 0.5, hz + Math.sin(j * 2.1 + t) * 0.7];
        const r1 = propTo(10 + j, 'root', TX(a, R + 0.2), y + 0.6 + 1.3 * j, TZ(a, R + 0.2), end[0], end[1], end[2], 0.36, 1, '#8a9a5a');
        [r1.h, r1.k, r1.m] = [out, 0.9 + 0.5 * j, j + 1];
      }
      if (hit) sound('hit', hx, hz, 90, 0.9);
      if (sent) {
        sound('blast_earth', hx, hz, 110, 0.7);
        sparks(hx, hy, hz, 24, 8, { life: 1.2, size: 0.26, color: '#c8f08a', fadeTo: '#5a8a30', gravity: 4, drag: 1.4 });
      }
    } else if (q.who === 'warden') {
      if (s > -0.32 && s < 0.08 && tick(40)) sparks(lerp(x, hx, 0.4), y + 2.9, lerp(z, hz, 0.4), 4, 2.4, { life: 0.4, size: 0.5, grow: 1.6, color: '#e8fbff', fadeTo: q.color, gravity: 0, drag: 1 });
      if (hit) {
        sound('cast_ice', hx, hz, 100, 1);
        card({ tile: 'light', x: hx, y: hy, z: hz, size: 6, grow: 1.2, life: 0.3, color: q.color, hot: 0.7 });
      }
      if (sent) {
        sound('blast_frost', hx, hz, 120, 1);
        sparks(hx, hy, hz, 46, 12, { life: 0.9, size: 0.28, color: '#ffffff', fadeTo: q.color, gravity: 10, drag: 0.8 });
      }
    } else if (q.who === 'scholar') {
      // His book, in the air by his hand; and what comes off the page is under them.
      const [bx, by, bz] = [x + (dx / d) * 1.25, y + 2.25, z + (dz / d) * 1.25];
      if (s > -1.3 && s < 1.2) {
        const b = propTo(13, 'tome', bx, by, bz, bx + dx / d, by - 0.4, bz + dz / d, 1.1, 1, q.color);
        b.h = 1;
      }
      const k = easeOut(seg(q.at - 0.16, q.at)) * (1 - seg(q.off + 0.2, q.off + 0.5));
      if (k > 0) {
        const o = prop(14, 'circle', hx, y + 1.2, hz, 3.1 * k, k, q.color);
        o.h = 1;
      }
      if (sent) {
        sound('blast_arcane', hx, hz, 110, 0.8);
        sound('shimmer', hx, hz, 90, 0.8);
        const w = prop(15, 'pillar', hx, y + 1, hz, 2.2, 1, q.color);
        w.h = 9;
        sparks(hx, hy - 1, hz, 24, 9, { life: 0.8, size: 0.26, color: '#ffffff', fadeTo: q.color, gravity: -4, drag: 1.4 });
      }
      if (s > 0.1 && s < 0.42) {
        const w = prop(15, 'pillar', hx, y + 1, hz, 2.2 * (1 - part(s, 0.1, 0.42)), 1 - part(s, 0.1, 0.42), q.color);
        w.h = 9 + 20 * s;
      }
    } else if (q.who === 'maw') {
      if (hit) sound('hit_heavy', hx, hz, 90, 1);
      if (on(q.at + 0.34)) {
        // Down on the stones in front of it.
        sound('slam', hx, hz, 140, 1);
        shake(1.3);
        punch(0.8);
        flash(0.2);
        card({ tile: 'thickRing', x: hx, y: y + 0.15, z: hz, size: 1.4, grow: 6.5, life: 0.5, color: q.color, face: 'ground', hot: 0.8 });
        card({ book: 'hit', x: hx, y: y + 0.8, z: hz, size: 6.5, life: 0.34, color: q.color, hot: 0.7 });
        sparks(hx, y + 0.4, hz, 30, 9, { life: 1.2, size: 0.45, color: '#8c7a86', gravity: 14, drag: 0.5, glow: false });
        for (let j = 0; j < 6; j++) card({ tile: 'smoke', smoke: true, x: hx, y: y + 0.6, z: hz, size: 2.6, grow: 2.2, life: 0.9, color: DUST, alpha: 0.5, vx: 6 * Math.cos(j), vz: 6 * Math.sin(j), vy: 1 });
      }
      if (sent) sound('blast_shadow', hx, hz, 120, 0.8);
    }
  }
  function propBolt(x: number, y: number, z: number, x2: number, y2: number, z2: number, color: string) {
    st.sim.cues.push({ type: 'bolt', x, y, z, x2, y2, z2, color, width: 0.16, life: 0.2 });
  }

  // ---- The top of it: a heap of them, and somebody in the chair.
  if (on(LW.heap)) {
    sound('slam', mx, mz, 90, 0.9);
    shake(0.7);
    each((v) => chip(v, TOP));
    sparks(TX(0, 0.4), gM + TALL + 0.2, TZ(0, 0.4), 22, 5, { life: 0.9, size: 0.7, grow: 2, color: DUST, alpha: 0.5, gravity: 1, drag: 2, glow: false }, true);
  }
  if (on(LW.heap + 0.35)) sound('bell', mx, mz, 90, 0.7);
  if (on(LW.tap)) {
    sound('block', p.x, p.z, 60, 1);
    sound('charge', mx, mz, 80, 0.4);
    card({ tile: 'thickRing', x: mx, y: gM + TALL + 0.1, z: mz, size: 1, grow: 5.4, life: 0.35, color: GOLD, face: 'ground', hot: 0.8 });
    shake(0.3);
  }
  if (on(LW.tap + 0.1)) sound('dive', mx, mz, 120, 0.9);
  if (on(LW.thud)) {
    sound('slam', mx, mz, 200, 0.8);
    shake(0.55);
    each((v) => chip(v, BOTTOM));
    // (A breath of dust, a long time after, up out of the hole.)
    for (let i = 0; i < 5; i++) card({ tile: 'smoke', smoke: true, x: mx + rnd(i, 41) - 0.5, y: gM + TALL - 1.5, z: mz + rnd(i, 42) - 0.5, size: 1.8, grow: 2, life: 1.1, delay: 0.12, color: DUST, alpha: 0.4, vy: 3.4 });
  }
  // ---- A foot comes up, and forty metres of tower with it.
  if (on(LW.foot + 0.05)) {
    sound('charge', mx, mz, 160, 1);
    sound('rumble', mx, mz, 200, 1);
  }
  if (t > LW.foot + 0.15 && t < LW.blow) {
    shake(0.18 + 0.3 * seg(LW.foot, LW.heel));
    if (t > LW.wide - 0.1 && tick(30)) {
      const a = rnd(n, 51) * TAU;
      const r = R * Math.sqrt(rnd(n, 52));
      sparks(mx + Math.cos(a) * r, gM + picked * LIFT - 1.5, mz + Math.sin(a) * r, 4, 1.4, { life: 1.1, size: 0.5, color: '#6d5a63', gravity: 13, drag: 0.3, spread: 1.4, glow: false });
      sparks(mx + Math.cos(a) * R * 1.2, gM + 0.3, mz + Math.sin(a) * R * 1.2, 2, 3, { life: 1, size: 1.1, grow: 2, color: DUST, alpha: 0.45, gravity: 0, drag: 2, glow: false });
    }
  }
  if (on(LW.slam)) {
    sound('swing_heavy', mx, mz, 200, 1);
    lines(0.5);
  }
  // ---- And both come down.
  if (on(LW.blow)) {
    // (Broken open all round it; what it stood on is what's left. The heart of the blast is still the middle.)
    c.pit = { x: mx, z: mz, r: 9 };
    for (const [d, e, r] of [[1, 9.5, 4.2], [1, -9.5, 4.2], [8, 5.6, 4], [8, -5.6, 4]]) crater(PX(D0 + d, E0 + e), PZ(D0 + d, E0 + e), r);
    crush(mx, mz, 24);
    for (const [d, e, r] of [[12, 0, 2.2], [-6, 9, 2], [-6, -9, 2]]) scorch(PX(D0 + d, E0 + e), PZ(D0 + d, E0 + e), r);
    each((v, i) => {
      const [ox, , oz] = spot(i, many);
      finish(v, 0.5);
      // (Out from under it, whichever way they lay, and never up the way the caster comes down.)
      const a = many < 2 ? 0.5 : Math.atan2(ox, oz);
      const side = Math.abs(a) > 2.3 ? (a < 0 ? -2.1 : 2.1) : a;
      if (!v.big) fling(v, v.x - (sx * Math.cos(side) + cz * Math.sin(side)), v.z - (cz * Math.cos(side) - sx * Math.sin(side)), 13 + 5 * rnd(i, 61), 12 + 4 * rnd(i, 62));
    });
    sound('explosion', mx, mz, 260, 1);
    sound('finisher', mx, mz, 260, 0.9);
    impact(0.14);
    shake(1.6);
    punch(1);
    flash(0.35);
    lines(0.7);
    boom(mx, gM + 1.5, mz, 15, GOLD, '#5a4a55');
    shock(mx, mz, 62, 1, 0, PALE);
    shock(mx, mz, 40, 0.8, 0.12, GOLD);
    for (let i = 0; i < 6; i++) card({ book: 'boom', x: mx + Math.cos(i * 1.05) * (R + 1.5), y: gM + 2.2, z: mz + Math.sin(i * 1.05) * (R + 1.5), size: 9, life: 0.9, delay: 0.03 * i, color: GOLD, hot: 0.6 });
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + 0.2 * rnd(i, 71);
      const v = 5 + 5 * rnd(i, 72);
      card({ tile: 'smoke', smoke: true, x: mx + Math.cos(a) * R, y: gM + 1.6 + 1.5 * rnd(i, 73), z: mz + Math.sin(a) * R, size: 7, grow: 2.2, life: 1.9 + 0.5 * rnd(i, 74), hold: 0.4, rot: a, spin: 0.3, color: i % 3 ? DUST : '#b39fa4', alpha: 1.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.6 });
    }
    sparks(mx, gM + 1, mz, 60, 20, { life: 1.4, size: 0.4, color: PALE, fadeTo: GOLD, gravity: 12, drag: 0.6 });
  }
  if (t > LW.blow && t < LW.rest) {
    // Course after course of it, and none of it stops.
    shake(0.75 * (1 - 0.5 * seg(LW.blow, LW.rest)));
    if (tick(14)) {
      const a = rnd(n, 81) * TAU;
      const [x, z] = [mx + Math.cos(a) * R * 1.1, mz + Math.sin(a) * R * 1.1];
      card({ tile: 'smoke', smoke: true, x, y: gM + 1.6, z, size: 5, grow: 2, life: 1.2, hold: 0.25, rot: a, color: DUST, alpha: 1, vx: Math.cos(a) * 5, vz: Math.sin(a) * 5, vy: 2.4 });
      sparks(x, gM + 1, z, 5, 11, { life: 1.1, size: 0.42, color: '#7d6a74', gravity: 14, drag: 0.4, glow: false });
    }
    beats(LW.blow + 0.2, LW.rest, 9, (i) => {
      sound(i % 2 ? 'slam' : 'block', mx, mz, 200, 0.5);
      shock(mx, mz, 26, 0.5, 0, DUST);
    });
  }
  if (on(LW.rest)) {
    sound('slam', mx, mz, 200, 1);
    shake(1);
    shock(mx, mz, 24, 0.7, 0, PALE);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      card({ tile: 'smoke', smoke: true, x: mx + Math.cos(a) * R, y: gM + 0.8, z: mz + Math.sin(a) * R, size: 3.4, grow: 2, life: 1.1, color: DUST, alpha: 0.45, vx: Math.cos(a) * 6, vz: Math.sin(a) * 6, vy: 0.8 });
    }
  }
  if (on(LW.crumble + 0.1)) {
    sound('rumble', mx, mz, 90, 0.7);
    sound('hit_heavy', mx, mz, 90, 0.6);
  }
  if (t > LW.crumble && t < LW.end - 0.6 && tick(18)) sparks(PX(D0 + 3.5, E0) + 2 * rnd(n, 91) - 1, gM + STUB + 0.6, PZ(D0 + 3.5, E0) + 2 * rnd(n, 92) - 1, 3, 2, { life: 1, size: 0.8, grow: 2, color: DUST, alpha: 0.5, gravity: 1, drag: 2, glow: false });

  // ---- The shots.
  if (t < 3.9) {
    // A foot, and what it's put on; and then back and up out of the way of everything else.
    const a = sm(seg(LW.step2, LW.run + 0.1));
    const b = sm(seg(LW.run - 0.05, LW.burst + 0.9));
    if (t < LW.run + 0.1) aside();
    else showAll();
    const w = at(lensAt(3.9), BACK_OFF, lensHigh(3.9));
    // (From their left, unless that's a hill; and with them, however steep it is.)
    const hill = (e: number) => ground(PX(from - 2.2, e), PZ(from - 2.2, e)) + ground(PX(from + 1.75, e), PZ(from + 1.75, e));
    if (c.mem[12] === undefined) c.mem[12] = hill(2.4) > hill(-2.4) + 2 ? -1 : 1;
    const s = c.mem[12];
    const more = Math.max(0, st.p.y + c.lift + lerp(0.3, 1.1, a) - g1 - lerp(0.72, 2.6, a)) * seg(LW.step, LW.step2);
    const [ed, ee] = [from + lerp(1.75, -2.2, a), s * lerp(2.15, 2.5, a)];
    const ex = lerp(PX(ed, ee), w.x, b);
    const ez = lerp(PZ(ed, ee), w.z, b);
    const ey = Math.max(ground(ex, ez) + 0.45, lerp(g1 + lerp(0.62, 1.7, a) + 0.7 * more, w.y, b));
    const l = at(lensAt(3.9), 4, lensHigh(3.9) + 1.4);
    camAt(ex, ey, ez, lerp(PX(from + lerp(0.42, 5, a), lerp(0, -0.8 * s, a)), l.x, b), lerp(g1 + lerp(0.72, 2.6, a) + more, l.y, b), lerp(PZ(from + lerp(0.42, 5, a), lerp(0, -0.8 * s, a)), l.z, b), lerp(lerp(-8, 4, a), WIDER, b), 0.03 * (1 - b));
    if (t < LW.run + 0.2) key(3.5, '#fff2dc', 9);
  } else if (t < LW.shaft) {
    // Up with them; and over the wall at the top, and down on to the floor of it.
    showAll();
    const a = lensAt(t);
    const u = sm(seg(LW.over - 0.15, LW.heap + 0.1));
    const v = sm(seg(LW.heap + 0.05, LW.tap - 0.1));
    const q = sm(seg(LW.tap - 0.1, LW.shaft));
    const e = at(a, lerp(lerp(BACK_OFF, 7.4, u), 3.3, v), lerp(lerp(lensHigh(t), TALL + 5.6, u), TALL + 2.85, v));
    const m = at(a, lerp(lerp(4, -1.2, u), -2.6, v), lerp(lerp(lensHigh(t) + 1.4, TALL + 1.4, u), TALL + 2.1, v) - 0.8 * q);
    camAt(e.x, e.y, e.z, m.x, m.y, m.z, lerp(lerp(WIDER, 8, u), -4, v), 0.04 * Math.sin(t * 1.1) * (1 - u));
    if (u > 0.5) key(3.2, '#ffe6c8', 12);
  } else if (t < LW.lean) {
    // From under them, all the way.
    showAll();
    const h = shaftLens(t);
    camAt(TX(0.4, 1.6), gM + h, TZ(0.4, 1.6), TX(0, 0.1), gM + h + 10, TZ(0, 0.1), 26, 0.5 * seg(LW.shaft, LW.lean));
    light(TX(0, 0), gM + h + 3, TZ(0, 0), 7, 13, 0.08, PALE);
  } else if (t < LW.wide || (t >= LW.heel && t < LW.slam)) {
    // Theirs: over the edge, and back; and a heel.
    aside();
    const heel = t >= LW.heel;
    const k = heel ? 1 : sm(seg(LW.thud + 0.15, LW.wide));
    const fl = floor;
    const e = heel ? at(Math.PI - 0.5, 1.35, fl + 0.55) : at(Math.PI - lerp(1.0, 0.72, k), lerp(1.9, 1.3, k), fl + lerp(1.5, 1.25, k));
    const m = heel ? at(Math.PI, CHAIR - 0.6, fl + 0.75) : at(Math.PI, CHAIR - 0.3, fl + lerp(1.35, 1.5, k));
    camAt(e.x, e.y, e.z, m.x, m.y, m.z, heel ? -6 : 4, heel ? 0.1 : 0.03);
    key(4, '#ffe6c8', 9);
  } else {
    // All of it, from as far off as it takes; and then nobody but them.
    showAll();
    const b = sm(seg(LW.blow + 0.5, LW.rest + 0.5));
    const q = sm(seg(LW.rest + 0.2, LW.walk + 0.5));
    if (c.mem[10] === undefined) {
      // (From wherever there's least in the way.)
      let best = Infinity;
      for (const a of [0.4, -0.4, 0, 0.8, -0.8, 1.2, -1.2]) {
        const [x, z] = [TX(a, 27), TZ(a, 27)];
        let sum = Math.abs(a) * 0.1 + Math.max(0, ground(x, z) - gM - 5);
        for (const o of st.sim.arena.obstacles) {
          // (The nearer it is to the lens, the more of the picture it takes up.)
          const [vx1, vz1] = [(mx - x) / 27, (mz - z) / 27];
          const k = Math.max(0, Math.min(18, (o.x - x) * vx1 + (o.z - z) * vz1));
          if (Math.hypot(o.x - x - vx1 * k, o.z - z - vz1 * k) < o.r + 3 + k * 0.6) sum += o.r * (1.2 - k / 18);
        }
        if (sum < best - 0.05) [best, c.mem[10]] = [sum, a];
      }
    }
    const a = c.mem[10];
    const far = at(a * lerp(1, 0.7, b), lerp(27, 21, b), 0);
    const gE = ground(outX, outZ);
    const near = { x: PX(D0 - OFF - 4.2, E0 + 1.5), z: PZ(D0 - OFF - 4.2, E0 + 1.5) };
    const ex = lerp(far.x, near.x, q);
    const ez = lerp(far.z, near.z, q);
    const low = Math.max(ground(ex, ez) + 0.8, lerp(gM + lerp(12, 6.5, b), gE + 1.75, q));
    const wide = lerp(gM + lerp(17.5, 5, b), Math.max(gE + 1.35, p.y + c.lift + 1.15), q);
    camAt(ex, low, ez, lerp(mx, lerp(mx, p.x, 0.85), q), wide, lerp(mz, lerp(mz, p.z, 0.85), q), lerp(lerp(24, 12, b), -2, q), 0.02 * (1 - q));
    if (q > 0.4) key(3 * q);
  }
}

/** How high the lens is, down the middle: always a little under them. */
function shaftLens(t: number) {
  const k = Math.max(0, Math.min(1, (t - LW.tap - 0.06) / (LW.thud - LW.tap - 0.06)));
  return Math.max(1.2, TALL * (1 - k ** 1.75) - lerp(7, 3.2, seg(LW.shaft, LW.lean)));
}

defineMove('longwaydown', 'The Long Way Down', longwaydown, LW.end, 20, 14);
setBlast('longwaydown', 38);
