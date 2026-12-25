/* Pyre Beast: a great bird of fire called down to the arm as a falconer calls a hawk; ridden up out of the end of the day,
   over the clouds; and sent. It goes into the ground at their feet, and comes out of it again as big as the sky. (See
   moves.ts for how a cut reads; phoenixway.ts for when each thing happens and how the bird goes; phoenix.ts and props25.ts for
   what's seen.) */
import {
  act, apart, aside, bareHands, beats, bonus, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo,
  punch, rnd, scorch, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, tumble, vx, vz,
} from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage, WARY } from './moves8';
import { CLOUDS, leapAt, PB, R, saddle, track, wayAt } from './phoenixway';
import { fires } from './spells';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffb02a';
const PALE = '#fff2c0';
const EMBER = '#ff5a14';
const DUSK = '#42040f';
const SMOKE = '#2a1a1c';

/** How big the one that comes up out of the ground is; and the little one. */
const VAST = 11.3;
const LITTLE = 0.46;
/** How far off the caster is by the end of it, at least; and how far out the feathers stand. */
const OFF = -14;
const PEN = 6.2;

const STOOD: Partial<Stance> = { drop: 0.03, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.26, 0, 0.08], lf: [0.26, 0, -0.08], nod: 0.12 };
/** The arm out for it; two fingers to the mouth; and looking back over the shoulder, where it's coming from. */
const HELD: Partial<Stance> = { drop: 0.08, lean: -0.05, twist: -0.12, r: [-0.62, 0.42, 0.55], l: [0.4, -0.82, 0.05], rf: [-0.34, 0, 0.16], lf: [0.32, 0, -0.16], nod: -0.12 };
const WHISTLED: Partial<Stance> = { ...HELD, lean: -0.12, l: [-0.16, 0.12, 0.42], nod: -0.2 };
const GLANCED: Partial<Stance> = { ...HELD, twist: 0.35, look: 0.85, nod: -0.1 };
const CROUCHED: Partial<Stance> = { drop: 0.62, lean: 0.62, twist: 0.15, r: [-0.62, -0.35, -0.55], l: [0.6, -0.35, -0.55], rf: [-0.32, 0, 0.2], lf: [0.34, 0, -0.26], nod: -0.35 };
const SPRUNG: Partial<Stance> = { lean: -0.15, r: [-0.75, 0.6, 0.25], l: [0.75, 0.55, 0.25], rf: [-0.2, -0.95, -0.25], lf: [0.22, -0.55, 0.5], hang: 1, nod: 0.05 };
const TUCKED: Partial<Stance> = { lean: 0.3, r: [-0.85, 0.2, 0.2], l: [0.85, 0.25, 0.15], rf: [-0.22, -0.5, 0.4], lf: [0.24, -0.62, 0.05], hang: 1, nod: 0.4 };
const REACHING: Partial<Stance> = { lean: 0.35, r: [-0.75, -0.05, 0.4], l: [0.75, -0.05, 0.4], rf: [-0.3, -0.75, 0.35], lf: [0.32, -0.7, 0.2], hang: 1, nod: 0.3 };
/** On its back: taking the weight of it; low, a hand in its feathers; flat along its neck, going up; and stood up. */
const TOOK: Partial<Stance> = { drop: 0.78, lean: 0.85, r: [-0.3, -0.75, 0.45], l: [0.6, -0.2, 0.3], rf: [-0.42, 0, 0.34], lf: [0.42, 0, -0.36], nod: -0.45 };
const RODE: Partial<Stance> = { drop: 0.52, lean: 0.55, r: [-0.25, -0.75, 0.55], l: [0.72, -0.05, 0.2], rf: [-0.42, 0, 0.32], lf: [0.42, 0, -0.34], nod: -0.4 };
const CLUNG: Partial<Stance> = { drop: 0.74, lean: 1.1, r: [-0.25, -0.35, 0.85], l: [0.25, -0.35, 0.85], rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.45], nod: -0.75 };
const CREST: Partial<Stance> = { drop: 0.12, lean: -0.12, r: [-0.8, 0.45, 0.2], l: [0.8, 0.45, 0.2], rf: [-0.36, 0, 0.18], lf: [0.36, 0, -0.18], nod: -0.2 };
const COILED: Partial<Stance> = { drop: 0.6, lean: 0.5, r: [-0.55, -0.5, -0.4], l: [0.55, -0.5, -0.4], rf: [-0.34, 0, 0.2], lf: [0.34, 0, -0.2], nod: 0.1 };
/** Off its back, backwards, one arm still out after it; and falling, spread on the air. */
const SENT: Partial<Stance> = { lean: -0.2, r: [-0.15, 0.1, 0.98], rp: 0.6, l: [0.8, 0.2, -0.3], rf: [-0.25, -0.85, 0.3], lf: [0.28, -0.7, 0.45], hang: 1, nod: 0.35 };
const SPREAD: Partial<Stance> = { lean: 0.15, r: [-0.85, 0.35, 0.05], l: [0.85, 0.35, 0.05], rf: [-0.4, -0.75, -0.35], lf: [0.4, -0.75, -0.35], hang: 1, nod: -0.4 };
/** Down again on the air it threw up: hanging in it; down on a knee and a hand; and looking up at it. */
const DRIFTED: Partial<Stance> = { lean: 0.12, r: [-0.85, 0.3, 0.1], l: [0.85, 0.35, 0.1], rf: [-0.22, -0.9, 0.12], lf: [0.26, -0.65, 0.42], hang: 1, nod: 0.05 };
const LANDED: Partial<Stance> = { drop: 0.8, lean: 0.75, twist: 0.15, r: [-0.35, -0.82, 0.4], l: [0.7, 0.05, -0.45], rf: [-0.36, 0, -0.42], lf: [0.44, 0, 0.4], nod: -0.1 };
const GAZED: Partial<Stance> = { drop: 0.72, lean: 0.4, r: [-0.4, -0.75, 0.35], l: [0.45, -0.45, 0.45], rf: [-0.36, 0, -0.42], lf: [0.44, 0, 0.4], nod: -0.75 };
const BRACED: Partial<Stance> = { drop: 0.78, lean: 0.75, r: [-0.3, 0.12, 0.75], l: [0.3, 0.2, 0.72], rf: [-0.36, 0, -0.42], lf: [0.44, 0, 0.4], nod: 0.2 };
const PERCH: Partial<Stance> = { drop: 0.05, lean: -0.03, twist: -0.05, r: [-0.72, 0.06, 0.62], l: [0.38, -0.84, 0.04], rf: [-0.3, 0, 0.14], lf: [0.3, 0, -0.14], nod: 0.02, look: -0.3 };
const DIPPED: Partial<Stance> = { ...PERCH, drop: 0.12, r: [-0.7, -0.1, 0.62], nod: 0.14, look: -0.55 };
const LOOSED: Partial<Stance> = { ...PERCH, drop: 0.02, lean: -0.12, r: [-0.45, 0.82, 0.35], nod: -0.45, look: -0.1 };

/** Them: shrinking from it; and looking for a way out. */
const COWED: Partial<Stance> = { drop: 0.5, lean: 0.45, r: [-0.35, 0.3, 0.5], l: [0.3, 0.42, 0.48], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: 0.3 };

const glow = (x: number, y: number, z: number, n: number, speed: number, size = 0.3, life = 1.2) => sparks(x, y, z, n, speed, { life, size, color: PALE, fadeTo: EMBER, gravity: -2, drag: 0.9 });
const out: number[] = [0, 0, 0, 0];

function pyrebeast() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  const AT = Math.min(from, OFF);
  const g1 = ground(c.px, c.pz);
  // Which side it's all watched from: the clearer (1: from the caster's right; -1: from their left).
  if (c.mem[4] === undefined) {
    const walls = (s: number) => st.sim.arena.obstacles.reduce((sum, o) => sum + (Math.hypot(o.x - PX(from + 7, -9.5 * s), o.z - PZ(from + 7, -9.5 * s)) < o.r + 5 ? o.r : 0), 0);
    c.mem[4] = walls(1) <= walls(-1) ? 1 : -1;
  }
  const side = c.mem[4];
  const level = g1 - g0;

  // ---- The world: held; and the end of the day come down on it.
  const day = sm(seg(PB.arm - 0.2, PB.answer - 0.1)) * (1 - sm(seg(PB.off + 0.1, PB.end - 0.1)));
  // (Nothing's lit but where it went in, for as long as nothing happens.)
  const hushed = t < PB.blow ? easeOut(seg(PB.strike, PB.strike + 0.12)) : 0;
  // (Banners and the like are put away while it's over 0.5: they're back in the glare as the wings come down, not in the quiet.)
  dark((lerp(0.58, 0.48, seg(PB.sweep + 0.1, PB.sweep + 0.25)) + 0.24 * hushed) * day, DUSK);
  slow(t < PB.blow ? 0.03 : lerp(0.22, 0.85, seg(PB.blow + 0.5, PB.blow + 1.4)) * lerp(1, 0.08, seg(PB.sweep + 0.4, PB.ash + 0.3)));
  if (t < PB.end - 0.06) apart();
  if (on(0)) act('Idle', PB.end, true);
  const over = t >= PB.cloud && t < PB.gone;
  // (The sun's low behind the caster, and off on the other side from the lens.)
  const [sunX, sunZ] = [-sx * 0.92 + cz * 0.4 * side, -cz * 0.92 - sx * 0.4 * side];

  // ---- The phoenix that's ridden.
  const w = wayAt(t, from, level, side);
  const yaw0 = c.yaw;
  const [bx, by, bz] = [PX(w.d, w.e), g0 + w.h, PZ(w.d, w.e)];
  // (Which way it's going: up to the caster, along its own path; then on down the line.)
  const w2 = wayAt(t + 0.12, from, level, side);
  const veer = t < PB.aboard ? Math.atan2(w2.e - w.e, Math.max(0.6, w2.d - w.d)) * (1 - seg(4.1, PB.aboard)) : 0;
  const way = yaw0 + veer;
  const speed = Math.min(2.2, Math.hypot(w2.d - w.d, w2.e - w.e) / 0.12 / 16);
  const rise = (w2.h - w.h) / 0.12 / 16;
  const flying = t > PB.answer - 0.2 && t < PB.gone;
  if (flying) {
    const cp = Math.cos(w.climb);
    const ph = propTo(0, 'phoenix', bx, by, bz, bx + Math.sin(way) * cp * 9, by + Math.sin(w.climb) * 9, bz + Math.cos(way) * cp * 9, R, seg(PB.answer - 0.2, PB.answer + 0.3), GOLD);
    [ph.h, ph.m, ph.ny, ph.nz] = [t, w.lean, speed, rise];
    // (A long way off it's only a light, and that's what's seen first.)
    const far = 1 - seg(PB.answer + 0.5, 2.9);
    if (far > 0 && tick(30)) card({ tile: 'light', x: bx, y: by, z: bz, size: 5 + 15 * far * seg(PB.answer - 0.2, PB.answer + 0.25), life: 0.08, alpha: 0.5, hot: 0.8, color: GOLD });
    light(bx, by - 1.5, bz, 15, 30, 0.08, GOLD);
    if (tick(24)) sparks(bx - Math.sin(way) * 5, by - 0.6, bz - Math.cos(way) * 5, 3, 2.2, { life: 1.4, size: 0.34, color: PALE, fadeTo: EMBER, gravity: 1.2, drag: 0.8, spread: 2.4 });
  }

  // ---- The caster.
  const rides = t >= PB.aboard && t < PB.tip;
  const mine: Beat[] = [
    [0, STOOD], [PB.arm - 0.12, { ...STOOD, drop: 0.12 }], [PB.arm + 0.3, HELD], [PB.whistle - 0.18, HELD], [PB.whistle, WHISTLED], [PB.whistle + 0.4, WHISTLED], [PB.whistle + 0.75, HELD], [2.2, HELD], [2.45, GLANCED], [2.85, GLANCED],
    [PB.crouch, HELD], [PB.leap - 0.2, CROUCHED], [PB.leap, CROUCHED], [PB.leap + 0.14, SPRUNG], [PB.leap + 0.3, SPRUNG], [PB.leap + 0.5, TUCKED], [PB.leap + 0.7, TUCKED], [PB.aboard - 0.1, REACHING], [PB.aboard + 0.14, TOOK], [PB.aboard + 0.5, RODE], [PB.beat + 0.1, RODE], [PB.beat + 0.45, CLUNG],
    [8.5, CLUNG], [PB.top - 0.25, RODE], [PB.top + 0.05, CREST], [PB.tip - 0.4, CREST], [PB.tip - 0.08, COILED], [PB.tip + 0.16, SENT], [PB.tip + 0.55, SENT], [PB.tip + 0.95, SPREAD], [PB.gone, SPREAD],
    [PB.blow, SPREAD], [PB.land - 1, DRIFTED], [PB.land - 0.06, DRIFTED], [PB.land + 0.08, LANDED], [PB.land + 0.4, LANDED], [PB.land + 0.75, GAZED], [PB.sweep, GAZED], [PB.sweep + 0.2, BRACED], [PB.ash + 0.2, BRACED], [PB.ash + 0.7, GAZED],
    [PB.stir - 0.2, { ...GAZED, nod: -0.1 }], [PB.stir + 0.75, STOOD], [PB.stir + 1.15, PERCH], [PB.perch - 0.02, PERCH], [PB.perch + 0.12, DIPPED], [PB.perch + 0.45, { ...PERCH, look: -0.6 }], [PB.off - 0.3, { ...PERCH, look: -0.6 }], [PB.off - 0.12, DIPPED],
    [PB.off + 0.1, LOOSED], [PB.off + 0.65, LOOSED], [PB.end - 0.05, STOOD],
  ];
  pose(flow(t, mine));
  if (t < PB.leap) stand(c.px, c.pz);
  else if (t < PB.tip) {
    // Up, high, and it goes under them, head first; down on its back, behind its neck; and with it from there.
    const own = saddle(t, way, w.climb, w.lean, R);
    // (Come down a little far on, and carried back to where they'll ride.)
    const slip = 0.5 * (1 - easeOut(seg(PB.aboard, PB.aboard + 0.4)));
    let [px, py, pz] = [bx + own.x + Math.sin(way) * slip, by + own.y, bz + own.z + Math.cos(way) * slip];
    if (!rides) {
      const w1 = wayAt(PB.aboard, from, level, side);
      const s1 = saddle(PB.aboard, yaw0, w1.climb, w1.lean, R);
      const j = leapAt(t, g0 + w1.h + s1.y - g1);
      px = lerp(c.px, PX(w1.d, w1.e) + s1.x + sx * slip, j.along);
      pz = lerp(c.pz, PZ(w1.d, w1.e) + s1.z + cz * slip, j.along);
      py = g1 + j.high;
    }
    const tip1 = rides ? -w.climb * seg(PB.aboard, PB.aboard + 0.3) : 0;
    tumble(tip1, 0);
    // (Tipped about their middle: the feet stay where they are.)
    const half = c.ph * 0.5;
    const back = half * Math.sin(tip1);
    stand(px + Math.sin(way) * back, pz + Math.cos(way) * back, yaw0, 0);
    c.lift = Math.max(0, py + half * (Math.cos(tip1) - 1) - st.p.y);
  } else if (t < PB.gone) {
    // Up off its back, and falling after it.
    const w0 = wayAt(PB.tip, from, level, side);
    const s0 = saddle(PB.tip, yaw0, w0.climb, w0.lean, R);
    const a = t - PB.tip;
    const d = 2 * a; // (up and a little on, and it goes from under them: clear of its tail as that comes up)
    stand(PX(w0.d, w0.e) + s0.x + sx * d, PZ(w0.d, w0.e) + s0.z + cz * d, yaw0);
    c.lift = g0 + w0.h + s0.y + 5 * a - 7.5 * a * a - st.p.y;
    tumble(lerp(0, 1.0, sm(seg(PB.tip + 0.5, PB.tip + 1.05))) - 0.35 * Math.sin(Math.PI * seg(PB.tip, PB.tip + 0.6)), 0);
  } else {
    // Down on the hot air it threw up, and on to the near edge of what it did.
    const k = seg(PB.blow + 0.7, PB.land);
    const slid = 1.6 * (1 - easeOut(seg(PB.land, PB.land + 0.6)));
    stand(PX(AT + slid * 0.6, 0), PZ(AT + slid * 0.6, 0), yaw0);
    c.lift = t < PB.land ? 24 * (1 - k) * (1 - 0.55 * k) : 0;
    c.hidden = t < PB.blow + 0.7;
    if (t < PB.land) tumble(0.12 * Math.sin(t * 3), 0.08 * Math.sin(t * 2.1));
  }
  const p = st.p;

  // ---- Those caught.
  const many = c.victims.length;
  const put = (v: CutVictim, x: number, z: number, y = 0) => (v.big ? seize(v, v.hx, v.hy, v.hz) : hold(v, x, ground(x, z) + y, z));
  each((v, i) => {
    if (t >= PB.blow) {
      return fell(v, PB.blow, 1.6, 0.8);
    }
    const own = (i * 0.37) % 0.25;
    if (t < PB.gone) {
      // Blown flat where they stand by the one great beat; and up again after.
      const hit = PB.beat + 0.16;
      const [dx, dz] = [v.hx - c.ax, v.hz - c.az];
      const d = Math.hypot(dx, dz) || 1;
      const back = v.big ? 0 : 1.6 * easeOut(seg(hit, hit + 0.45));
      put(v, v.hx + (dx / d) * back, v.hz + (dz / d) * back, 0.9 * Math.sin(Math.PI * seg(hit, hit + 0.4)) * (v.big ? 0 : 1));
      v.stance = flow(t, [[0, WARY], [PB.answer + 0.4 + own, WARY], [PB.answer + 0.9 + own, CRANED], [PB.beat + 0.1, CRANED], [hit + 0.1, v.big ? COWED : HUNG], [hit + 0.36, v.big ? COWED : FLAT], [PB.gone, FLAT]]);
      return;
    }
    // Penned.
    const a = many > 1 ? i * 2.4 : 0;
    const r = many > 1 ? 0.9 + 0.62 * Math.sqrt(i) : 0;
    put(v, PX(Math.cos(a) * r, Math.sin(a) * r), PZ(Math.cos(a) * r, Math.sin(a) * r));
    v.stance = flow(t, [[PB.gone, FLAT], [PB.gone + 0.2 + own, FLAT], [PB.gone + 0.5 + own, COWED], [PB.gone + 0.95, COWED], [PB.gone + 1.15 + own, CRANED], [PB.through + 0.35, CRANED], [PB.strike - 0.1, COWED], [PB.blow, COWED]]);
    v.u.yaw = lerp(c.yaw + Math.PI + 1.6 * (rnd(i, 3) - 0.5) + 1.1 * Math.sin(t * 2.4 + i * 2), yaw0, sm(seg(PB.through - 0.2, PB.through + 0.2)));
    v.look = 0.5 * Math.sin(t * 5 + i * 1.7) * (1 - seg(PB.gone + 1, PB.through));
  });
  // (A blow's flash fades by the world's own clock, which is hardly going.)
  if (t > PB.blow + 0.35) for (const u of st.sim.units) u.flash = 0;
  const strike = (frac: number, size = 1.8) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.05);
    hitFx(vx(v), midY(v), vz(v), size, GOLD);
  });

  // ---- The end of the day.
  if (day > 0.01) {
    const s = prop(1, 'emberdusk', PX(0), g0, PZ(0), 1, day, GOLD);
    [s.nx, s.nz, s.m] = [sunX, sunZ, over ? 1 : 0];
    const E = c.mem; // (where the lens was, a frame ago)
    [s.tx, s.ty, s.tz] = [PX(27) - (E[1] ?? PX(-10)), g0 + 43 - (E[2] ?? g0), PZ(27) - (E[3] ?? PZ(-10))];
    s.k = t < PB.gone ? 0 : t < PB.strike ? 0.25 * easeIn(seg(PB.gone, PB.through)) + 0.75 * easeOut(seg(PB.through, PB.through + 0.45)) : 1 - easeOut(seg(PB.strike, PB.strike + 0.22));
  }

  // ---- The call.
  if (on(PB.arm)) sound('swing', c.px, c.pz, 50, 0.5);
  if (on(PB.whistle + 0.03)) {
    sound('shimmer', c.px, c.pz, 120, 1);
    sound('cast_light', c.px, c.pz, 120, 0.7);
  }
  if (t > PB.whistle && t < PB.whistle + 0.36 && tick(8)) card({ tile: 'ring', x: c.px + sx * 0.4, y: p.y + c.ph * 0.8, z: c.pz + cz * 0.4, size: 0.2, grow: 16, life: 0.8, alpha: 0.07, hot: 0.3, color: PALE });
  if (on(PB.answer)) {
    sound('cast_fire', c.px, c.pz, 120, 0.8);
    sound('rumble', c.px, c.pz, 120, 0.6);
  }
  if (on(2.9)) sound('dive', c.px, c.pz, 120, 1);
  if (on(3.55)) sound('cast_whoosh', c.px, c.pz, 120, 1);
  // Its fire laid along the ground where it comes in low; and the wind of it.
  if (t > 3.2 && t < 5.1) {
    beats(3.2, 5.1, 9, (i) => fires(bx, bz, 1.6, 3, i + 20, 1.5, 0.9, GOLD));
    if (tick(10)) {
      const a = rnd(n, 4) * TAU;
      sparks(bx + Math.sin(a) * 4, ground(bx, bz) + 0.3, bz + Math.cos(a) * 4, 3, 4, { life: 1.1, size: 1.1, grow: 2, color: '#8a6a58', alpha: 0.35, gravity: -0.4, drag: 1.6, glow: false });
    }
  }
  if (t > 3.1 && t < 4.4) beats(3.1, 4.4, 6, () => crush(bx, bz, 3.5));
  if (on(PB.leap)) {
    sound('cast_whoosh', p.x, p.z, 80, 1);
    shock(c.px, c.pz, 6, 0.5, 0, PALE);
    sparks(c.px, g1 + 0.2, c.pz, 14, 4, { life: 0.8, size: 0.9, grow: 2, color: '#a08a78', alpha: 0.5, gravity: 1, drag: 2, glow: false }, true);
  }
  if (on(PB.aboard + 0.02)) {
    sound('slam', p.x, p.z, 90, 0.8);
    shake(0.45);
    glow(p.x, by + 0.8, p.z, 26, 4);
  }
  // One great beat.
  const beat = PB.beat + 0.12;
  if (on(PB.beat - 0.3)) sound('gather', bx, bz, 120, 0.6);
  if (on(beat)) {
    sound('cast_wind', PX(0), PZ(0), 140, 1);
    sound('explosion', PX(0), PZ(0), 140, 0.9);
    shake(1.1);
    punch(0.8);
    lines(0.5);
    strike(0.14, 2);
    crush(PX(0), PZ(0), 7);
    shock(PX(0), PZ(0), 26, 0.7, 0, PALE);
    fires(PX(0), PZ(0), 9, 14, 40, 2, 1.3, GOLD);
    sparks(PX(0), g0 + 0.5, PZ(0), 30, 11, { life: 1.1, size: 1.3, grow: 2.4, color: '#7d5a48', alpha: 0.45, gravity: 0, drag: 2.2, glow: false }, true);
  }
  if (t > beat && t < beat + 1.1) {
    const k = seg(beat, beat + 1.1);
    const f = prop(3, 'firewall', PX(0), g0, PZ(0), 2 + 15 * easeOut(k), 1, GOLD);
    [f.h, f.k] = [2.6 * (1 - 0.3 * k), easeIn(k)];
  }
  if (on(6.35) || on(PB.cloud - 0.35)) sound('cast_wind', PX(0), PZ(0), 140, 0.7);

  // ---- Over the clouds.
  if (over) {
    const s = prop(2, 'cloudsea', PX(10), g0 + CLOUDS, PZ(10), 1, 1, GOLD);
    [s.nx, s.nz] = [sunX, sunZ];
    const down = t > PB.tip;
    [s.tx, s.tz] = [PX(down ? 14.6 : 15.4), PZ(down ? 14.6 : 15.4)];
    s.k = down ? 0.95 * seg(11.05, 11.25) : easeIn(seg(PB.cloud, 7.98)) * (1 - 0.75 * seg(8.1, 9.2));
    s.h = down ? 7 * easeOut(seg(11.22, 11.6)) : 3.4 * easeOut(seg(7.98, 8.35)) * (1 - 0.6 * seg(8.5, 9.6));
    if (on(8.0)) {
      sound('cast_wind', PX(15), PZ(15), 160, 1);
      sound('cast_fire', PX(15), PZ(15), 160, 1);
      shake(0.5);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        sparks(PX(15.4) + Math.sin(a) * 2.4, g0 + CLOUDS + 1, PZ(15.4) + Math.cos(a) * 2.4, 2, 5, { life: 1.7, size: 2.6, grow: 2, color: '#f0a878', alpha: 0.3, gravity: 1.5, drag: 1.3, glow: false });
      }
      glow(PX(15.4), g0 + CLOUDS + 2, PZ(15.4), 40, 8, 0.4, 1.6);
    }
    if (on(PB.top)) {
      // It cries out.
      sound('appear', PX(19), PZ(19), 160, 1);
      sound('cast_light', PX(19), PZ(19), 160, 1);
      flash(0.18);
      for (let i = 0; i < 3; i++) card({ tile: 'ring', x: bx, y: by + 3, z: bz, size: 2.5, grow: 13, life: 1, delay: i * 0.16, alpha: 0.13, hot: 0.5, color: PALE });
      glow(bx, by, bz, 50, 9, 0.4, 1.7);
    }
    if (on(PB.tip)) sound('cast_whoosh', bx, bz, 160, 1);
    if (on(PB.tip + 0.35)) sound('dive', bx, bz, 160, 1);
    if (t > 10.95) {
      const cp = Math.cos(w.climb);
      const q = propTo(4, 'stoop', bx + sx * cp * 5.5, by + Math.sin(w.climb) * 5.5, bz + cz * cp * 5.5, bx - sx * cp * 14, by - Math.sin(w.climb) * 14, bz - cz * cp * 14, 2.6, 0.5 * seg(10.95, 11.2), GOLD);
      q.k = 0;
    }
    if (on(11.24)) {
      sound('boom', PX(14), PZ(14), 160, 0.9);
      shake(0.6);
      glow(PX(14.6), g0 + CLOUDS + 1, PZ(14.6), 40, 10, 0.4, 1.5);
    }
  }

  // ---- Its feathers, come down round them: and there's no way out.
  if (t >= PB.gone && t < PB.blow + 0.5) {
    const q = prop(5, 'quills', PX(0), g0, PZ(0), PEN, 1, GOLD);
    q.ty = g0 + 5.4;
    q.h = t - (PB.gone + 0.12);
    q.k = easeIn(seg(PB.blow, PB.blow + 0.5));
    q.m = seg(PB.through, PB.strike) + seg(PB.strike, PB.blow);
    beats(PB.gone + 0.12, PB.gone + 0.95, 8, (i) => {
      sound(i % 2 ? 'clang_big' : 'hit_heavy', PX(0), PZ(0), 110, 0.5);
      shake(0.3);
      const a = yaw0 + 2.2 * ((((i * 5) % 16) / 15) * 2 - 1);
      const [x, z] = [PX(0) + Math.sin(a) * PEN, PZ(0) + Math.cos(a) * PEN];
      glow(x, ground(x, z) + 0.3, z, 8, 3.5);
      fires(x, z, 0.6, 2, i + 60, 1, 1.4, GOLD);
    });
    light(PX(0), g0 + 4, PZ(0), 9 * seg(PB.gone + 0.3, PB.gone + 0.9), 20, 0.08, GOLD);
  }
  if (on(PB.gone + 0.6)) strike(0.1, 1.6);

  // ---- The clouds burn open, and it comes.
  if (on(PB.through)) {
    sound('portal_open', PX(0), PZ(0), 160, 1);
    sound('cast_fire', PX(0), PZ(0), 160, 1);
    flash(0.15);
  }
  if (t >= PB.through && t < PB.strike + 0.02) {
    const k = seg(PB.through + 0.1, PB.strike);
    const q = 0.55 * k + 0.45 * easeIn(k);
    const [d, y] = [lerp(30, 0, q), lerp(48, 0.3, q)];
    const [ux, uy] = [30 / Math.hypot(30, 48), 48 / Math.hypot(30, 48)];
    const ph = propTo(0, 'phoenix', PX(d + ux * 4.6), g0 + y + uy * 4.6, PZ(d + ux * 4.6), PX(d), g0 + y, PZ(d), R, 1, GOLD);
    [ph.h, ph.ny, ph.nz] = [t, 1.6, -1.8];
    const s = propTo(4, 'stoop', PX(d), g0 + y, PZ(d), PX(d + ux * 26), g0 + y + uy * 26, PZ(d + ux * 26), 3, seg(PB.through + 0.1, PB.through + 0.25), GOLD);
    s.k = 0.6;
    light(PX(d), g0 + y + 1, PZ(d), 14 + 14 * k, 40 + 20 * k, 0.08, PALE);
    if (tick(30)) glow(PX(d + 2), g0 + y + 3, PZ(d + 2), 3, 3, 0.4, 0.9);
    shake(0.25 + 0.35 * k);
  }
  if (on(PB.through + 0.3)) sound('dive', PX(0), PZ(0), 160, 1);
  // Into the ground, like a needle. Nothing else happens.
  if (on(PB.strike)) {
    flash(0.85);
    sound('hit_heavy', PX(0), PZ(0), 160, 1);
    sound('clang_big', PX(0), PZ(0), 160, 0.8);
    shock(PX(0), PZ(0), 18, 0.35, 0, PALE, 'ring');
  }
  if (t >= PB.strike && t < PB.land + 1.2) {
    const k = easeOut(seg(PB.strike, PB.blow));
    const f = prop(6, 'rift', PX(0), g0, PZ(0), 17, 1 - seg(PB.land, PB.land + 1.2), GOLD);
    [f.k, f.h] = [0.35 * seg(PB.strike, PB.strike + 0.1) + 0.8 * k, 0];
    if (t < PB.blow) {
      light(PX(0), g0 + 1.2, PZ(0), 26 * k, 36, 0.08, PALE);
      if (tick(20)) {
        const a = rnd(n, 9) * TAU;
        const r = 8 * Math.sqrt(rnd(n, 10));
        const [x, z] = [PX(0) + Math.sin(a) * r, PZ(0) + Math.cos(a) * r];
        sparks(x, ground(x, z) + 0.2, z, 3, 0.8, { life: 0.8, size: 0.16, color: PALE, fadeTo: GOLD, gravity: -7, drag: 0.2 });
      }
    }
  }

  // ---- Out of it again, as big as the sky.
  if (on(PB.blow)) {
    frame(0.08, '#fff0c8');
    impact(0.2);
    flash(1);
    punch(1.8);
    shake(2);
    crush(PX(0), PZ(0), 27);
    crater(PX(0), PZ(0), 8.5);
    shock(PX(0), PZ(0), 80, 1.5, 0.05, PALE);
    shock(PX(0), PZ(0), 50, 1.1, 0.22, GOLD, 'ring');
    light(PX(0), g0 + 10, PZ(0), 36, 110, 1.6, GOLD);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4;
      const [x, z] = [PX(Math.cos(a) * 6, Math.sin(a) * 6), PZ(Math.cos(a) * 6, Math.sin(a) * 6)];
      card({ book: 'boom', x, y: ground(x, z) + 3.5, z, size: 11, grow: 1.6, life: 0.9, delay: 0.05 * i, alpha: 0.9, hot: 0.8, color: GOLD });
    }
    glow(PX(0), g0 + 2, PZ(0), 90, 20, 0.5, 1.8);
    each((v, i) => {
      finish(v, 0.5);
      v.u.flash = Math.min(v.u.flash, 0.05);
      hitFx(vx(v), midY(v), vz(v), 3.4, PALE);
      const a = i * 2.4;
      fling(v, PX(Math.cos(a) * 0.4, Math.sin(a) * 0.4), PZ(Math.cos(a) * 0.4, Math.sin(a) * 0.4), 10 + (i % 3) * 2.5, 13 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(0), PZ(0), 180, 1);
    sound('finisher', PX(0), PZ(0), 180, 1);
    sound('boom', PX(0), PZ(0), 180, 1);
  }
  if (t >= PB.blow && t < PB.ash + 1.5) {
    const a = t - PB.blow;
    const up = easeOut(seg(PB.blow, PB.blow + 0.95));
    const dip = 0.18 * Math.sin(Math.PI * seg(PB.sweep - 0.45, PB.sweep + 0.15)) - 0.12 * seg(PB.sweep, PB.sweep + 0.3);
    const y = g0 + VAST * (lerp(-1.0, 1.72, up) + 0.03 * Math.sin(a * 2) + dip + 0.5 * easeIn(seg(PB.ash, PB.ash + 1.5)));
    // (Standing back at first, so its wings go up in front of the lens and not through it.)
    const bd = 1 + 7 * (1 - sm(seg(PB.blow + 0.1, PB.blow + 0.8)));
    const b = prop(0, 'firebird', PX(bd), y, PZ(bd), VAST, 1, GOLD);
    [b.tx, b.tz] = [PX(bd) - sx * 5, PZ(bd) - cz * 5]; // (its face to whoever sent it)
    [b.h, b.k, b.ny, b.nz] = [t, sm(seg(PB.ash, PB.ash + 1.5)), 0, -0.55 + 1.6 * (1 - up)];
    const lit = 1 - seg(PB.ash + 0.1, PB.ash + 1.3);
    light(PX(-4), g0 + 14, PZ(-4), 30 * lit, 95, 0.08, GOLD);
    if (tick(15)) glow(PX(8 * (rnd(n, 11) - 0.5)), g0 + 1 + 10 * rnd(n, 12), PZ(8 * (rnd(n, 11) - 0.5)), 6, 8, 0.45, 2);
    if (t > PB.ash && t < PB.ash + 1.3) {
      // (And up it goes, in embers.)
      const [e, h] = [30 * (rnd(n, 13) - 0.5), VAST * (1.6 + 1.2 * rnd(n, 14))];
      glow(PX(1, e), g0 + h + Math.abs(e) * 0.25, PZ(1, e), 7, 3, 0.5, 2.2);
    }
    // What's burning at the foot of it.
    const f = prop(4, 'firewall', PX(0), g0, PZ(0), 8.2, lit, GOLD);
    [f.h, f.k] = [6 * easeOut(seg(PB.blow, PB.blow + 0.5)) * (0.75 + 0.25 * lit), 0.32 + 0.55 * (1 - lit)];
  }
  // The wall of it, out over the whole field; and again as the wings come down.
  const wall = (at: number, reach: number, high: number, long: number) => {
    if (t < at || t > at + long) return;
    const k = seg(at, at + long);
    const f = prop(3, 'firewall', PX(0), g0, PZ(0), 9 + (reach - 9) * easeOut(k), 1, GOLD);
    [f.h, f.k] = [high * (1 - 0.4 * k), 0.1 + 0.9 * k * k];
  };
  wall(PB.blow, 40, 8, 2);
  wall(PB.sweep + 0.1, 40, 6, 1.7);
  if (on(PB.open - 0.15)) {
    // It cries out over all of it.
    sound('appear', PX(0), PZ(0), 180, 1);
    sound('cast_fire', PX(0), PZ(0), 180, 1);
    shake(0.8);
    lines(0.4);
  }
  if (t > PB.blow && t < PB.ash + 0.8 && tick(8)) shake(0.3);
  if (on(PB.sweep - 0.4)) sound('gather', PX(0), PZ(0), 160, 1);
  if (on(PB.sweep + 0.1)) {
    sound('cast_wind', PX(0), PZ(0), 180, 1);
    sound('explosion', PX(0), PZ(0), 180, 1);
    shake(1.5);
    punch(1);
    flash(0.3);
    lines(0.6);
    // (All the burning still to come of it, there and then: nobody's left alight when it's quiet.)
    each((v) => {
      const owed = v.u.burn * v.u.burnDps;
      if (owed >= 1 && v.full > 0) bonus(v, owed / v.full, false);
      v.u.burn = v.u.burnDps = 0;
    });
    // (Burnt in under each wing, out to the tips.)
    for (const side of [1, -1]) for (const [d, e, r] of [[1.5, 11.5, 3.6], [3, 17.5, 2.8]]) scorch(PX(d, side * e), PZ(d, side * e), r);
    shock(PX(0), PZ(0), 60, 1, 0, PALE);
  }

  // ---- The caster comes down before it.
  if (on(PB.land)) {
    sound('slam', p.x, p.z, 80, 0.9);
    shake(0.5);
    shock(p.x, p.z, 7, 0.5, 0, PALE);
    sparks(p.x, p.y + 0.2, p.z, 16, 4.5, { life: 0.9, size: 0.9, grow: 2, color: '#a08a78', alpha: 0.5, gravity: 1, drag: 2, glow: false }, true);
  }
  if (t > PB.land && t < PB.land + 0.5 && tick(20)) sparks(p.x + sx * 0.6, p.y + 0.1, p.z + cz * 0.6, 2, 1.5, { life: 0.8, size: 0.7, grow: 2, color: '#a08a78', alpha: 0.4, gravity: 0, drag: 2, glow: false });
  if (t > PB.blow + 0.3) {
    // The land it leaves: burnt black, and glowing in its cracks; and ash coming down on it.
    const s = prop(7, 'blackland', PX(0), g0, PZ(0), 36, 1 - sm(seg(PB.end - 1.2, PB.end - 0.05)), EMBER);
    s.h = easeOut(seg(PB.blow + 0.3, PB.blow + 2));
    s.k = lerp(1, 0.25, seg(PB.ash, PB.stir + 1));
    // (Embers of it, and ash, coming down on everything.)
    if (t > PB.ash && t < PB.off && tick(24)) {
      const [d, e] = [AT + 1 + 9 * rnd(n, 21), 9 * (rnd(n, 22) - 0.5)];
      sparks(PX(d, e), ground(PX(d, e), PZ(d, e)) + 6 + 3 * rnd(n, 23), PZ(d, e), 1, 0.5, n % 3 ? { life: 3, size: 0.13, color: PALE, fadeTo: EMBER, gravity: 0.5, drag: 0.6 } : { life: 3.2, size: 0.11, color: '#b8a8a4', alpha: 0.7, gravity: 0.45, drag: 0.6, glow: false });
    }
  }
  if (on(PB.ash)) {
    sound('cast_fire', PX(0), PZ(0), 160, 0.8);
    sound('shimmer', PX(0), PZ(0), 160, 0.8);
  }

  // ---- And something small gets up out of the ashes.
  if (t > PB.stir - 0.3 && t < PB.end) {
    const h = grip();
    const perch = [h.x - sx * 0.1, h.y + 0.36, h.z - cz * 0.1];
    const D0 = AT + 5;
    const gA = ground(PX(D0, -1.5), PZ(D0, -1.5));
    if (t < PB.stir && tick(20)) glow(PX(D0, -1.5), gA + 0.2, PZ(D0, -1.5), 2, 1.2, 0.12, 0.7);
    if (on(PB.stir)) {
      sound('poof', PX(D0), PZ(D0), 60, 0.9);
      glow(PX(D0, -1.5), gA + 0.4, PZ(D0, -1.5), 22, 3, 0.16, 0.9);
      sparks(PX(D0, -1.5), gA + 0.2, PZ(D0, -1.5), 8, 2, { life: 1.2, size: 0.8, grow: 2, color: SMOKE, alpha: 0.5, gravity: -0.6, drag: 1.5, glow: false });
    }
    if (t >= PB.stir) {
      track(t, [[PB.stir, 0, -1.5, 0.1], [PB.stir + 0.35, 0.1, -1.4, 1.35], [PB.stir + 0.62, 0.16, -1.9, 0.95], [PB.stir + 1.0, 0.42, -0.4, 1.9], [PB.perch - 0.35, 0.86, -1.7, 2.5], [PB.perch, 1, -1, 0]], out);
      const near = sm(seg(PB.stir + 0.9, PB.perch));
      const [d, e] = [lerp(D0, AT + 0.9, out[0]), out[1]];
      let x = lerp(PX(d, e), perch[0], near * near);
      let y = lerp(gA + out[2], perch[1] + Math.max(0, out[2] - 0.2) * 0.4, near * near);
      let z = lerp(PZ(d, e), perch[2], near * near);
      let [ax, ay, az] = [perch[0] - PX(D0), 0.6, perch[2] - PZ(D0)];
      const away = t - PB.off;
      if (t >= PB.perch) {
        [x, y, z] = perch;
        [ax, ay, az] = [-sx, 0, -cz];
        // (Turned about on the arm, to look at them.)
        const turn = 0.5 * sm(seg(PB.perch + 0.4, PB.perch + 0.7));
        [ax, az] = [ax * Math.cos(turn) + az * Math.sin(turn), az * Math.cos(turn) - ax * Math.sin(turn)];
      }
      if (away > 0) {
        // Up off it, round, and home.
        const w1 = 0.9 * away;
        const r = 7 * away * away + 1.4 * away;
        x += (sx * Math.cos(w1) + cz * Math.sin(w1)) * r;
        z += (cz * Math.cos(w1) - sx * Math.sin(w1)) * r;
        y += 1.6 * away + 5.5 * away * away;
        [ax, ay, az] = [sx * Math.cos(w1 * 1.6) + cz * Math.sin(w1 * 1.6), 0.75, cz * Math.cos(w1 * 1.6) - sx * Math.sin(w1 * 1.6)];
      }
      const b = propTo(0, 'phoenix', x, y, z, x + ax, y + ay * 0.35, z + az, LITTLE * easeOut(seg(PB.stir, PB.stir + 0.25)), 1 - seg(PB.end - 0.25, PB.end - 0.05), GOLD);
      const still = t >= PB.perch && away <= 0;
      [b.h, b.nx, b.ny, b.nz] = [t, 1, still ? 0 : 0.7, still ? 0 : 0.2];
      light(x, y + 0.3, z, 3.2, 6, 0.08, GOLD);
      if (tick(still ? 5 : 18)) glow(x, y - 0.2, z, 1, 0.5, 0.11, 0.8);
      beats(PB.stir + 0.1, PB.perch, 6, () => sound('swing', x, z, 40, 0.35));
    }
    if (on(PB.perch)) {
      sound('pickup', p.x, p.z, 50, 0.8);
      glow(h.x, h.y + 0.2, h.z, 12, 1.6, 0.12, 0.7);
    }
    if (on(PB.off)) {
      sound('cast_whoosh', p.x, p.z, 60, 0.8);
      sound('shimmer', p.x, p.z, 60, 0.7);
      glow(h.x, h.y + 0.3, h.z, 16, 2.4, 0.14, 0.9);
    }
  }

  // ---- The shots.
  if (t < PB.answer) {
    // The caster, from low in front, and the day going behind them.
    aside();
    const k = sm(seg(0, PB.answer));
    const e = eye(from + lerp(3.3, 2.7, k), lerp(-1.9, -1.2, k) * side, level + lerp(0.9, 1.15, k), 0.5);
    camAt(e.x, e.y, e.z, PX(from, -0.12), g1 + lerp(1.45, 1.62, k), PZ(from, -0.12), -4, 0.02);
    key(4.5);
  } else if (t < PB.cloud) {
    // All in one: it comes out of the sun behind them, down over the land, under them, and up; the lens backs out of its way
    // and turns to follow it.
    showAll();
    const k = sm(seg(PB.answer, 3.85));
    const u = sm(seg(PB.beat + 0.2, PB.cloud));
    // (And up, to look down on to its back as they land there, over the near wing.)
    const over1 = sm(seg(3.75, 4.75)) * (1 - sm(seg(5.05, PB.beat + 0.1)));
    const e = eye(from + lerp(lerp(2.9, 8.5, k), 6, u), lerp(lerp(-1.6, -10, k), -11, u) * side, level * (1 - u) + lerp(1.15, 3.1, k) + 4.2 * over1, 0.8);
    const m = sm(seg(2.7, 4.2)); // (off them, and on to it)
    const low = 1 - seg(4.6, 5.8);
    const mx = lerp(PX(from - 1.2, 1.2 * side), lerp(bx, p.x, 0.35 * low), m);
    const mz = lerp(PZ(from - 1.2, 1.2 * side), lerp(bz, p.z, 0.35 * low), m);
    const my = lerp(g1 + 2.1, by + 0.6 - 1.6 * seg(5.1, 5.6) * (1 - seg(5.9, 6.4)), m);
    camAt(e.x, e.y, e.z, mx, my, mz, lerp(lerp(-2, 10, k), 6, u), 0.02);
    if (t < 3) key(3.5);
  } else if (over) {
    // Nothing but cloud, and the sun; then it.
    const k = sm(seg(PB.cloud, PB.top));
    const j = sm(seg(PB.tip + 0.1, 11.45));
    const d = lerp(lerp(50, 34.5, k), 31, j);
    const e = lerp(lerp(-9, -8.5, k), -11, j) * side;
    const ex = [PX(d, e), g0 + lerp(lerp(CLOUDS + 9, CLOUDS + 22.5, k), CLOUDS + 33, j), PZ(d, e)];
    const rose = sm(seg(7.7, 8.7));
    const [tx, ty, tz] = [lerp(PX(15), bx, rose), lerp(g0 + CLOUDS + 6, by + 0.8, rose), lerp(PZ(15), bz, rose)];
    const down = sm(seg(PB.tip + 0.3, 11.4));
    camAt(ex[0], ex[1], ex[2], lerp(tx, PX(14.5), down), lerp(ty, g0 + CLOUDS + 3, down), lerp(tz, PZ(14.5), down), lerp(4, 12, down), lerp(0.03, -0.12, down));
    key(3);
  } else {
    // Theirs: down among the feathers, looking up; then back out of the way of it, all the one shot; and in again, to the
    // caster, when it's quiet.
    showAll();
    const u = sm(seg(PB.through - 0.55, PB.through + 0.25));
    const v = sm(seg(PB.strike - 0.12, PB.strike + 0.2));
    const b = easeOut(seg(PB.blow, PB.blow + 1.1)) * 0.86 + 0.14 * sm(seg(PB.blow + 0.6, PB.land));
    const q = sm(seg(PB.ash + 0.2, PB.stir + 1.25));
    const q2 = sm(seg(PB.ash + 0.1, PB.stir + 0.35));
    const near = -8.2;
    const farD = AT - 10;
    const gM = ground(PX(AT), PZ(AT));
    const d = lerp(lerp(lerp(near, near - 1, seg(PB.gone, PB.strike)), near - 5, sm(seg(PB.strike, PB.blow))), farD, b);
    // (Where it's all seen from at the last: wherever there's least in front of the lens.)
    if (c.mem[5] === undefined) {
      let best = Infinity;
      for (const e of [-4, 4, 0, -8, 8]) {
        const [x, z] = [PX(farD, e * side), PZ(farD, e * side)];
        let sum = Math.abs(e) * 0.01;
        for (const o of st.sim.arena.obstacles) {
          const along = Math.max(0, Math.min(14, (o.x - x) * sx + (o.z - z) * cz));
          if (Math.hypot(o.x - x - sx * along, o.z - z - cz * along) < o.r + 3 + along * 0.7) sum += o.r;
        }
        if (sum < best - 0.05) [best, c.mem[5]] = [sum, e * side];
      }
    }
    const e = eye(lerp(d, AT - 3.5, q), lerp(lerp(2.6 * side, c.mem[5], b), -2.1, q), lerp(lerp(1.2, gM - g0 + 1.25, b), 2 + gM - g0, q), lerp(0.75, 1, b));
    const [m1, m2, m3] = [lerp(lerp(lerp(2, 10, u), 0, v), 0, b), 0, lerp(lerp(lerp(2.4, 11.5, u), 1.8, v), 12.4, b)];
    const off = sm(seg(PB.off, PB.end - 0.3));
    const [ld, le] = [lerp(m1, lerp(AT + 5, AT + 2, q), q2), lerp(m2, -0.8, q2)];
    camAt(e.x, e.y, e.z, PX(ld, le), lerp(g0 + m3, gM + lerp(1.9, 1.5, q) + 1.6 * off, q2), PZ(ld, le), lerp(lerp(lerp(8, 20, u), 25, b), -2, q), 0.02 * (1 - q));
    if (q > 0.5) key(2.5);
  }
  const s = c.shot;
  if (t > PB.leap && t < PB.gone) {
    // (Their own colours, whatever's burning behind them.)
    const [lx, ly, lz] = [s.x + Math.sin(s.yaw) * Math.cos(s.pitch) * s.d - p.x, s.y + Math.sin(s.pitch) * s.d - p.y, s.z + Math.cos(s.yaw) * Math.cos(s.pitch) * s.d - p.z];
    const far = 2.6 / Math.max(1, Math.hypot(lx, ly, lz));
    light(p.x + lx * far, p.y + c.lift + 1.6 + ly * far, p.z + lz * far, 5, 5, 0.08, '#fff2dc');
  }
  [c.mem[1], c.mem[2], c.mem[3]] = [s.x + Math.sin(s.yaw) * Math.cos(s.pitch) * s.d, s.y + Math.sin(s.pitch) * s.d, s.z + Math.cos(s.yaw) * Math.cos(s.pitch) * s.d];
}

defineMove('pyrebeast', 'Pyre Beast', pyrebeast, PB.end, 20, 13);
setBlast('pyrebeast', 38);
