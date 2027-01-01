/* Two more of the game's own, told at length: Mountainfall (the Worldbreaker) and Dancing Tempest (the Gale Fans). Every
   stance is given limb by limb (see stance.ts). See moves.ts for how a move reads. */
import { act, actOn, apart, bareHands, beats, camAt, card, chip, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, gripL, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, tap, tumble, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;

/** What both are laid out by: places on the line of the move, `d` on from where the foe stood and `e` to the caster's
 *  left; the ground there as it was before it was broken; and a way of the caster's own body, out in the world. */
export function stage() {
  const c = st.c;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const PX = (d: number, e = 0) => c.ax + sx * d + cz * e;
  const PZ = (d: number, e = 0) => c.az + cz * d - sx * e;
  if (c.mem[0] === undefined) c.mem[0] = ground(c.ax, c.az);
  const g0 = c.mem[0];
  /** The lens somewhere, never less than `low` off the land there. */
  // (`h` is over the ground where they are; but close up to the caster it's over the ground where *they're* standing, or on
  // a slope it'd be looking down on their hat.)
  const eye = (d: number, e: number, h: number, low = 0.7) => {
    const [x, z] = [PX(d, e), PZ(d, e)];
    const { x: px, z: pz } = st.p;
    const by = Math.min(1, Math.max(0, (7.5 - Math.hypot(x - px, z - pz)) / 3));
    return { x, y: Math.max(ground(x, z) + low, g0 + (by > 0 ? (ground(px, pz) - g0) * by : 0) + h), z };
  };
  const own = (x: number, y: number, z: number) => {
    const yaw = st.p.yaw;
    const x1 = x * Math.cos(c.roll) - y * Math.sin(c.roll);
    const y1 = x * Math.sin(c.roll) + y * Math.cos(c.roll);
    const y2 = y1 * Math.cos(c.tilt) - z * Math.sin(c.tilt);
    const z2 = y1 * Math.sin(c.tilt) + z * Math.cos(c.tilt);
    const w = Math.hypot(x, y, z) || 1;
    return { x: (x1 * Math.cos(yaw) + z2 * Math.sin(yaw)) / w, y: y2 / w, z: (z2 * Math.cos(yaw) - x1 * Math.sin(yaw)) / w };
  };
  const from = -Math.max(3, Math.hypot(c.ax - c.px, c.az - c.pz)); // (where the caster began, on the line)
  return { c, t: st.t, sx, cz, PX, PZ, g0, eye, own, from, n: Math.floor(st.t * 30), tick: (hz: number) => Math.floor(st.t * hz) !== Math.floor((st.t - st.dt) * hz) };
}

export const WARY: Partial<Stance> = { drop: 0.3, lean: 0.2, r: [-0.45, -0.35, 0.6], l: [0.45, -0.25, 0.65], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35] };
export const HUNG: Partial<Stance> = { lean: -0.35, r: [-0.85, 0.35, 0.1], l: [0.8, 0.5, 0.1], rf: [-0.3, -0.75, 0.45], lf: [0.3, -0.85, -0.2], hang: 1, nod: 0.3 };

// ---------------------------------------------------------------------------------------------------------------------
// Worldbreaker: Mountainfall.

const FIRE = '#ff6a14';
const EMBER = '#ffc766';
const SOOT = '#120a08';
const DIRT = '#7a5636';

/** The hammer's weight on the ground beside them, both hands to it; over the shoulder; and brought down. */
const LEANT: Partial<Stance> = { drop: 0.2, lean: 0.3, r: [-0.35, -0.55, 0.65], l: [0.05, -0.65, 0.7], rf: [-0.45, 0, 0.1], lf: [0.45, 0, -0.2], nod: 0.25 };
const HOISTED: Partial<Stance> = { drop: 0.32, lean: -0.12, twist: -0.35, r: [-0.45, 0.35, 0.3], l: [0.1, 0.1, 0.75], rf: [-0.5, 0, -0.3], lf: [0.5, 0, 0.35], nod: -0.05 };
const LEAPT: Partial<Stance> = { lean: -0.35, r: [-0.3, 0.88, -0.25], l: [0.2, 0.9, -0.2], rf: [-0.25, -0.45, -0.5], lf: [0.25, -0.5, 0.45], hang: 1, nod: 0.1 };
const STRUCK: Partial<Stance> = { drop: 0.72, lean: 0.95, r: [-0.05, -0.4, 0.85], l: [-0.1, -0.5, 0.75], rf: [-0.55, 0, 0.35], lf: [0.5, 0, -0.55], nod: -0.5 };
/** Drawn back low behind; and heaved up through the ground. */
const LOADED: Partial<Stance> = { drop: 0.7, lean: 0.55, hip: -0.4, twist: -1.1, r: [-0.5, -0.65, 0.2], l: [-0.1, -0.7, 0.55], rf: [-0.6, 0, -0.35], lf: [0.5, 0, 0.55], nod: -0.3 };
const HEAVED: Partial<Stance> = { drop: 0.1, lean: -0.4, hip: 0.35, twist: 0.6, r: [0.1, 0.85, 0.45], l: [0.4, 0.85, 0.3], rf: [-0.35, 0, -0.45], lf: [0.45, 0, 0.35], nod: -0.45 };
const SPRUNG: Partial<Stance> = { lean: 0.35, twist: -0.4, r: [-0.6, -0.1, -0.45], l: [0.6, 0.45, 0.5], rf: [-0.2, -0.95, -0.35], lf: [0.2, -0.35, 0.65], hang: 1, nod: -0.5 };
const SPRUNG_L: Partial<Stance> = { ...SPRUNG, twist: 0.4, rf: [-0.2, -0.35, 0.65], lf: [0.2, -0.95, -0.35] };
const RIDING: Partial<Stance> = { drop: 0.7, lean: 0.8, r: [-0.1, -0.5, 0.75], l: [0.1, -0.6, 0.7], rf: [-0.55, 0, 0.3], lf: [0.55, 0, -0.5], nod: -0.45 };
/** Standing on it, the hammer across the shoulders. */
const ATOP: Partial<Stance> = { drop: 0.12, lean: -0.05, twist: -0.12, r: [-0.4, -0.3, 0.45], l: [0.62, -0.6, 0.05], rf: [-0.36, 0, 0.2], lf: [0.36, 0, -0.2], nod: 0.12 };
export const THROWN: Partial<Stance> = { drop: 0.55, lean: 0.35, r: [-0.8, 0.05, 0.4], l: [0.8, -0.05, 0.45], rf: [-0.6, 0, 0.3], lf: [0.6, 0, -0.35], nod: 0.2 };
export const CRANED: Partial<Stance> = { drop: 0.45, lean: -0.25, r: [-0.6, 0.35, 0.5], l: [0.55, 0.5, 0.45], rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.4], nod: -0.7 };
export const FLAT: Partial<Stance> = { drop: 0.85, lean: 0.8, r: [-0.6, -0.5, 0.6], l: [0.6, -0.55, 0.55], rf: [-0.5, 0, 0.45], lf: [0.5, 0, -0.6], nod: 0.4 };

const WB = {
  leap: 0.8, // off the ground, the hammer over them
  hit: 1.2, // down: the ground cracks in a ring
  load: 1.7,
  heave: 2.12, // and up: all of it comes out
  hop: 3.0, // up the pieces of it
  top: 4.3, // over it
  grown: 5.15, // the hammer as big as what's under it
  swing: 5.35,
  meet: 5.55, // it lands
  ground: 6.0, // and so does the rest
  rise: 7.0, // the mountain
  end: 9.6,
};

/**
 * Mountainfall. The hammer's hoisted, and brought down at the edge of them: the ground cracks in a ring, burning. The
 * next is swung up from below, and the whole of what's in the ring comes out of the earth and goes up, with everyone on
 * it. The caster goes up after it from one flying rock to the next, till they're over it, and the hammer grows till its
 * head's as broad as the land underneath. It comes down on that, and that comes down on the ground, and breaks. Quiet;
 * the cracks burn; and then a mountain stands up out of it, with the caster on top.
 */
function mountainfall() {
  const { c, t, PX, PZ, g0, eye, own, from, n, tick } = stage();
  c.color = FIRE;
  c.core = EMBER;
  bareHands();
  const R = 8.6; // (the ring)
  const EDGE = -R - 1.1; // (where they stand to strike it)
  const HIGH = 14;
  const PEAK = 6.2;
  dark(t < WB.rise ? 0.5 * sm(seg(0, 0.5)) + 0.18 * seg(WB.top, WB.grown) : 0.68 * (1 - sm(seg(WB.rise + 0.6, WB.end - 0.4))), SOOT);
  if (t < WB.end - 0.06) apart();
  showAll();
  slow(t < WB.rise ? 0.03 : lerp(0.35, 0.8, seg(WB.rise + 0.2, WB.rise + 0.7)));
  if (on(0)) act('Idle', WB.end, true);

  // ---- The land: up out of its place, hanging there, and beaten back down into it.
  const out = t >= WB.heave;
  const lift = t < WB.meet ? HIGH * easeOut(seg(WB.heave, WB.hop + 0.35)) + 0.25 * Math.sin(t * 2.2) * seg(WB.hop, WB.top) : lerp(HIGH, -0.7, easeIn(seg(WB.meet, WB.ground)));
  const lean = out && t < WB.meet ? 0.2 * Math.sin(Math.PI * seg(WB.heave, WB.hop + 0.5)) + 0.03 * Math.sin(t * 1.7) : 0;
  const nx = -Math.sin(c.yaw) * lean;
  const nz = -Math.cos(c.yaw) * lean;
  const broke = easeOut(seg(WB.ground, WB.ground + 0.5));
  if (out && t < WB.ground + 0.34) {
    const l = prop(0, 'island', c.ax, g0 + lift, c.az, R, 1 - seg(WB.ground + 0.2, WB.ground + 0.34), FIRE);
    l.nx = nx;
    l.ny = 1;
    l.nz = nz;
    l.m = c.yaw;
    l.h = t < WB.meet ? 0.55 : 1;
    l.k = 0.9 * broke;
  }

  // ---- The caster.
  const mine: Beat[] = [
    [0, LEANT], [0.15, LEANT], [0.5, HOISTED], [WB.leap - 0.05, { ...HOISTED, drop: 0.7 }], [WB.leap + 0.12, LEAPT], [WB.hit - 0.1, LEAPT], [WB.hit, STRUCK], [WB.hit + 0.25, STRUCK],
    [WB.load, LOADED], [WB.heave - 0.1, LOADED], [WB.heave, { ...LOADED, twist: 0.1, lean: 0.2, r: [-0.1, -0.5, 0.8], l: [0.1, -0.5, 0.8] }], [WB.heave + 0.12, HEAVED], [WB.hop - 0.25, HEAVED], [WB.hop - 0.05, { ...LOADED, drop: 0.85 }],
  ];
  const HOPS = 4;
  const hop = (WB.top - WB.hop) / HOPS;
  for (let i = 0; i < HOPS; i++) mine.push([WB.hop + hop * i + 0.08, i % 2 ? SPRUNG_L : SPRUNG], [WB.hop + hop * (i + 1) - 0.05, i === HOPS - 1 ? LEAPT : { ...THROWN, drop: 0.75, nod: -0.5 }]);
  mine.push([WB.swing, LEAPT], [WB.meet, { ...STRUCK, hang: 1, rf: [-0.25, -0.7, -0.3], lf: [0.25, -0.5, 0.35] }], [WB.meet + 0.12, RIDING], [WB.ground + 0.02, { ...RIDING, drop: 0.85 }], [WB.ground + 0.5, { ...RIDING, lean: 0.65 }], [WB.rise - 0.12, { ...RIDING, lean: 0.6, drop: 0.6 }], [WB.rise, { ...STRUCK, drop: 0.9 }], [WB.rise + 0.25, { ...STRUCK, drop: 0.8 }], [WB.rise + 0.75, ATOP], [WB.end, ATOP]);
  pose(flow(t, mine));

  /** The pieces they go up by: where each hangs. */
  const stone = (i: number) => {
    const at = [[EDGE - 1.6, 3.4, 4.6], [EDGE + 0.4, -3.6, 9.6], [EDGE - 1.2, 2.6, 15], [-6.5, -1.8, 20]][i];
    return { d: at[0], e: at[1], h: at[2] };
  };
  const OVER = HIGH + 10.5;
  const TOP = -8.5; // (over the near edge of it: the hammer's head comes down in the middle)
  const peak = PEAK * easeOut(seg(WB.rise, WB.rise + 0.28)) * (1 - easeIn(seg(WB.end - 0.55, WB.end - 0.1)));
  if (t < WB.leap) stand(PX(from), PZ(from), c.yaw);
  else if (t < WB.hop) {
    const k = seg(WB.leap, WB.hit);
    const d = lerp(from, EDGE, k);
    stand(PX(d), PZ(d), c.yaw, 3.2 * Math.sin(Math.PI * Math.pow(k, 0.8)));
  } else if (t < WB.top) {
    const i = Math.min(HOPS - 1, Math.floor((t - WB.hop) / hop));
    const k = seg(WB.hop + hop * i, WB.hop + hop * (i + 1));
    const a = i ? stone(i - 1) : { d: EDGE, e: 0, h: ground(PX(EDGE), PZ(EDGE)) - g0 };
    const b = i === HOPS - 1 ? { d: TOP, e: 0, h: OVER } : stone(i);
    const x = PX(lerp(a.d, b.d, k), lerp(a.e, b.e, k));
    const z = PZ(lerp(a.d, b.d, k), lerp(a.e, b.e, k));
    const bow = i === HOPS - 1 ? 0 : 1.6;
    const y = i === HOPS - 1 ? lerp(a.h, b.h, easeOut(k)) : lerp(a.h, b.h, k) + bow * Math.sin(Math.PI * k);
    const turn = Math.atan2((b.e - a.e) * 0.6, Math.max(2, Math.abs(b.d - a.d)));
    stand(x, z, c.yaw + turn * Math.sin(Math.PI * k), g0 + y - ground(x, z));
    if (i === HOPS - 1) tumble(TAU * sm(k));
  } else if (t < WB.rise) {
    const y = t < WB.meet ? OVER + 0.7 * Math.sin(Math.PI * seg(WB.top, WB.swing)) - (OVER - HIGH - 3.4) * easeIn(seg(WB.swing - 0.05, WB.meet)) : lift + 3.4 * (1 - seg(WB.meet, WB.meet + 0.15)) + 0.1;
    const d = t < WB.meet ? lerp(TOP, -17.2, sm(seg(WB.top, WB.meet))) : lerp(-17.2, 0, sm(seg(WB.ground + 0.1, WB.ground + 0.7)));
    const hopped = t > WB.ground ? 1.2 * Math.sin(Math.PI * seg(WB.ground + 0.1, WB.ground + 0.7)) : 0;
    const x = PX(d);
    const z = PZ(d);
    stand(x, z, c.yaw, Math.max(0, g0 + y - ground(x, z)) * (1 - seg(WB.ground, WB.ground + 0.1)) + hopped);
  } else stand(c.ax, c.az, c.yaw + Math.PI * sm(seg(WB.rise + 0.35, WB.rise + 0.75)), peak);
  const p = st.p;

  // ---- The hammer: held by the haft, and growing.
  const GREAT = 23;
  const long = lerp(2.5, GREAT, sm(seg(WB.top + 0.1, WB.grown))) + (2.5 - GREAT) * sm(seg(WB.ground + 0.12, WB.ground + 0.45));
  const W = glide(t, [
    [0, -0.1, -0.8, 0.7], [0.15, -0.1, -0.8, 0.7], [0.5, -0.35, 0.65, -0.7], [WB.leap, -0.35, 0.5, -0.85], [WB.leap + 0.12, -0.05, 0.75, -0.65], [WB.hit - 0.1, 0, 0.9, -0.4], [WB.hit - 0.04, 0, 0.75, 0.7], [WB.hit, 0, -0.35, 0.95], [WB.hit + 0.25, 0, -0.35, 0.95],
    [WB.load, -0.75, -0.25, -0.65], [WB.heave - 0.1, -0.75, -0.25, -0.65], [WB.heave - 0.03, -0.4, -0.6, 0.6], [WB.heave + 0.03, 0, 0.1, 1], [WB.heave + 0.12, 0.3, 0.95, 0.15], [WB.hop - 0.25, 0.3, 0.95, -0.1], [WB.hop, -0.5, 0.1, -0.85],
    [WB.top - 0.1, -0.4, 0.2, -0.85], [WB.top + 0.12, 0, 0.95, -0.25], [WB.swing - 0.02, 0, 0.86, -0.5], [WB.swing + 0.09, 0, 0.8, 0.6], [WB.meet, 0, -0.12, 1], [WB.ground + 0.1, 0, -0.12, 1], [WB.ground + 0.5, 0, -0.45, 0.9], [WB.rise - 0.12, 0, 0.5, 0.86], [WB.rise, 0, -0.5, 0.86], [WB.rise + 0.25, 0, -0.5, 0.86], [WB.rise + 0.75, -0.72, 0.5, -0.48], [WB.end, -0.72, 0.5, -0.48],
  ]);
  const w = own(W[0], W[1], W[2]);
  // (Which way its face looks: the way it's going, square to the haft.)
  const f = own(0, W[2], -W[1]);
  const hand = grip();
  const back = lerp(0.36, 0.1, seg(WB.top + 0.1, WB.grown)) * long;
  const m = propTo(1, 'maul', hand.x - w.x * back, hand.y - w.y * back, hand.z - w.z * back, hand.x + w.x * (long - back), hand.y + w.y * (long - back), hand.z + w.z * (long - back), long, 1, FIRE);
  m.nx = f.x;
  m.ny = f.y;
  m.nz = f.z;
  m.k = t < WB.hit ? seg(0.2, 0.7) : 1;
  const head = { x: hand.x + w.x * (long - back) * 0.86, y: hand.y + w.y * (long - back) * 0.86, z: hand.z + w.z * (long - back) * 0.86 };
  if (t > 0.25 && t < WB.end - 0.6) {
    const sweeps = (t > WB.leap && t < WB.hit + 0.15) || (t > WB.heave - 0.12 && t < WB.hop + 0.1) || (t > WB.swing - 0.05 && t < WB.meet + 0.2);
    const k = propTo(24, 'wake', hand.x, hand.y, hand.z, head.x, head.y, head.z, 1, sweeps ? 0.95 : 0, FIRE);
    k.h = 0.24;
    k.m = 0.6;
    k.k = t;
    if (tick(24)) {
      sparks(head.x, head.y, head.z, 2, 1.2 + long * 0.2, { life: 0.6, size: 0.12 + long * 0.018, color: '#fff0c0', fadeTo: FIRE, gravity: -1.5, drag: 1 });
      if (n % 2) light(head.x, head.y + 0.3, head.z, 2 + long * 0.5, 4 + long, 0.08, FIRE);
    }
  }

  // ---- Those on it.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (on(0)) actOn(v, 'Idle', WB.end, true);
    if (v.big) return;
    v.u.yaw = Math.atan2(PX(EDGE) - v.hx, PZ(EDGE) - v.hz);
    const dx = v.hx - c.ax;
    const dz = v.hz - c.az;
    const far = Math.hypot(dx, dz);
    // (Drawn in off the edge as it cracks; none of them right where the hammer's to land.)
    const a = far < 0.3 ? c.yaw + 0.4 : Math.atan2(dx, dz);
    const r = lerp(far, Math.min(far, R * 0.7), sm(seg(WB.hit, WB.load)));
    const x = c.ax + Math.sin(a) * r;
    const z = c.az + Math.cos(a) * r;
    if (t >= WB.rise) return;
    const jolt = 1.3 * Math.sin(Math.PI * seg(WB.hit + 0.02, WB.hit + 0.4)) + 1.8 * Math.sin(Math.PI * seg(WB.heave + 0.1, WB.heave + 0.7));
    const thud = 2.2 * Math.sin(Math.PI * seg(WB.ground, WB.ground + 0.45));
    hold(v, x, 0, z);
    const on1 = g0 + lift - (nx * (x - c.ax) + nz * (z - c.az));
    v.y = t < WB.heave ? ground(x, z) + jolt : t < WB.ground ? lerp(ground(x, z), on1, seg(WB.heave, WB.heave + 0.1)) + jolt : ground(x, z) + thud;
    v.stance = flow(t, [[0, WARY], [WB.hit, WARY], [WB.hit + 0.1, THROWN], [WB.top, THROWN], [WB.top + 0.35 + 0.05 * (i % 4), CRANED], [WB.meet, CRANED], [WB.meet + 0.06, FLAT]]);
  });

  // ---- The first blow: a ring, and spokes, burning.
  const rim = (a: number, r: number) => ({ x: c.ax + Math.sin(a) * r, z: c.az + Math.cos(a) * r });
  if (on(WB.leap)) sound('cast_whoosh', p.x, p.z);
  const quake = (x: number, z: number, size: number, many: number) => {
    for (let i = 0; i < many; i++) {
      const a = (i / many) * TAU + rnd(i, size);
      card({ tile: 'smoke', x: x + Math.sin(a) * size * 0.4, y: ground(x, z) + size * 0.12, z: z + Math.cos(a) * size * 0.4, size: size * 0.5, grow: 2.2, life: 1.2, color: DIRT, alpha: 0.5, smoke: true, vx: Math.sin(a) * size * 0.7, vz: Math.cos(a) * size * 0.7, vy: size * 0.12, rot: a, spin: 0.3 });
      card({ tile: 'debris', x: x + Math.sin(a) * size * 0.2, y: ground(x, z) + 0.6, z: z + Math.cos(a) * size * 0.2, size: size * (0.12 + 0.12 * rnd(i, 3)), life: 0.9, vx: Math.sin(a) * size, vz: Math.cos(a) * size, vy: size * (0.5 + 0.5 * rnd(i, 4)), spin: 5, rot: a, color: '#6a4c34', body: 1, hot: 0 });
    }
  };
  if (on(WB.hit)) {
    sound('slam', p.x, p.z);
    sound('rumble', c.ax, c.az);
    frame(0.05, EMBER);
    shake(1);
    punch(0.7);
    lines(0.6);
    shock(PX(EDGE + 1.6), PZ(EDGE + 1.6), 12, 0.45, 0, EMBER);
    quake(PX(EDGE + 1.6), PZ(EDGE + 1.6), 5, 7);
  }
  if (t > WB.hit && t < WB.heave + 0.06) {
    const f = prop(23, 'rift', c.ax, 0, c.az, R, 1, FIRE);
    f.k = seg(WB.hit, WB.hit + 0.55);
    f.h = 1;
    f.m = c.yaw + Math.PI;
    if (tick(12)) {
      const q = rim(rnd(n, 65) * TAU, R);
      sparks(q.x, ground(q.x, q.z) + 0.2, q.z, 6, 6, { life: 0.6, size: 0.2, color: '#fff0c0', fadeTo: FIRE, gravity: 5 });
      if (t > WB.load) shake(0.3);
    }
  }
  if (on(WB.hit + 0.3)) each((v) => {
    chip(v, 0.07);
    hitFx(vx(v), midY(v), vz(v), 1.8, FIRE);
  });

  // ---- The second: out it comes.
  if (on(WB.heave)) {
    sound('explosion', c.ax, c.az);
    sound('boom', c.ax, c.az);
    sound('rumble', c.ax, c.az);
    impact(0.12);
    shake(1.4);
    punch(1);
    lines(0.9);
    crater(c.ax, c.az, R * 0.92);
    for (let i = 0; i < 5; i++) {
      const q = rim((i / 5) * TAU, R);
      quake(q.x, q.z, 4.5, 4);
    }
    shock(c.ax, c.az, 24, 0.5, 0, EMBER);
  }
  if (on(WB.heave + 0.06)) each((v) => {
    chip(v, 0.1);
    hitFx(vx(v), midY(v), vz(v), 2, FIRE);
  });
  if (t > WB.heave && t < WB.meet && tick(18)) {
    // (Earth running off the bottom of it.)
    const a = rnd(n, 70) * TAU;
    const r = R * Math.sqrt(rnd(n, 71)) * 0.8;
    card({ tile: 'debris', x: c.ax + Math.sin(a) * r, y: g0 + lift - R * 0.5 * (1 - r / R) - 0.8, z: c.az + Math.cos(a) * r, size: 0.5 + 0.7 * rnd(n, 72), life: 0.9, vy: -7, spin: 4, rot: a, color: '#6a4c34', body: 1, hot: 0 });
  }

  // ---- Up the pieces of it.
  for (let i = 0; i < HOPS - 1; i++) {
    const s = stone(i);
    const rise = easeOut(seg(WB.heave + 0.05 * i, WB.hop + 0.2 * i));
    const left = WB.hop + hop * (i + 1); // (when they're off it again)
    const fall = Math.max(0, t - left);
    const y = g0 + lerp(-1, s.h, rise) - 14 * fall * fall;
    if (t < WB.heave || fall > 1) continue;
    const l = prop(2 + i, 'island', PX(s.d, s.e), y, PZ(s.d, s.e), 1.5 + 0.2 * i, seg(WB.heave, WB.heave + 0.15), FIRE);
    l.nx = 0.15 * Math.sin(t * 2 + i);
    l.ny = 1;
    l.nz = 0.15 * Math.cos(t * 2.3 + i);
    l.m = i * 2 + t * 0.4;
    l.h = 0.5;
    l.k = 0.8 * easeOut(Math.min(1, fall * 2.2));
    if (on(left)) {
      sound('hit_heavy', p.x, p.z);
      shake(0.45);
      punch(0.25);
      sparks(PX(s.d, s.e), g0 + s.h, PZ(s.d, s.e), 16, 7, { life: 0.5, size: 0.22, color: '#fff0c0', fadeTo: FIRE, gravity: 6 }, true);
      card({ tile: 'puffRing', x: PX(s.d, s.e), y: g0 + s.h + 0.1, z: PZ(s.d, s.e), size: 2, grow: 2.4, life: 0.4, color: '#e8d2b4', face: 'ground', hot: 0.2 });
    }
  }
  if (on(WB.hop)) {
    sound('cast_whoosh', p.x, p.z);
    shake(0.4);
  }

  // ---- The hammer grows; and lands.
  if (on(WB.top + 0.1)) {
    sound('charge', p.x, p.z);
    sound('cast_fire', p.x, p.z);
  }
  if (t > WB.top + 0.1 && t < WB.grown && tick(20)) for (let i = 0; i < 3; i++) {
    const a = rnd(n * 3 + i, 80) * TAU;
    const b = rnd(n * 3 + i, 81) * 2 - 1;
    const r = 7;
    const s = 0.3;
    card({ tile: 'light', x: head.x + Math.sin(a) * r, y: head.y + b * r, z: head.z + Math.cos(a) * r, size: 0.7, life: s, hot: 0.8, color: EMBER, vx: (-Math.sin(a) * r) / s, vy: (-b * r) / s, vz: (-Math.cos(a) * r) / s, even: true });
  }
  if (on(WB.grown)) {
    sound('gather', p.x, p.z);
    card({ tile: 'flare', x: head.x, y: head.y, z: head.z, size: 14, life: 0.3, hot: 0.9, color: EMBER });
    shake(0.5);
  }
  if (on(WB.swing)) sound('dive', p.x, p.z);
  if (on(WB.meet)) {
    sound('clang_big', c.ax, c.az);
    sound('slam', c.ax, c.az);
    impact(0.13);
    shake(1.5);
    punch(1);
    lines(1);
    card({ tile: 'burst', x: head.x, y: g0 + HIGH + 0.6, z: head.z, size: 9, grow: 2, life: 0.3, hot: 0.9, color: FIRE });
    card({ tile: 'puffRing', x: c.ax, y: g0 + HIGH + 0.4, z: c.az, size: 8, grow: 3, life: 0.5, color: EMBER, face: 'ground', hot: 0.6 });
    sparks(head.x, g0 + HIGH + 0.6, head.z, 50, 16, { life: 0.8, size: 0.32, color: '#fff0c0', fadeTo: FIRE, gravity: 5, drag: 0.8 }, true);
    each((v) => chip(v, 0.18));
  }
  if (t > WB.meet && t < WB.ground && tick(30)) for (let i = 0; i < 4; i++) {
    // (It burns, going down.)
    const a = rnd(n * 4 + i, 90) * TAU;
    card({ book: 'fire', x: c.ax + Math.sin(a) * R * 0.85, y: g0 + lift - 1, z: c.az + Math.cos(a) * R * 0.85, size: 4, tall: 1.5, grow: 1.2, life: 0.32, color: '#ff9440', hot: 0.35, vy: 7 });
  }
  if (on(WB.ground)) {
    sound('explosion', c.ax, c.az);
    sound('slam', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.16);
    flash(0.4);
    shake(1.8);
    punch(1);
    lines(1);
    shock(c.ax, c.az, 34, 0.7, 0, EMBER);
    card({ book: 'blast', x: c.ax, y: g0 + 2, z: c.az, size: 12, life: 0.7, color: FIRE, hot: 0.5 });
    for (let i = 0; i < 7; i++) {
      const q = rim((i / 7) * TAU, R * 0.8);
      quake(q.x, q.z, 6, 4);
    }
    each((v) => chip(v, 0.18));
  }

  // ---- Quiet, but for the cracks; and the mountain.
  if (t > WB.ground + 0.1 && t < WB.end - 0.05) {
    const k = sm(seg(WB.ground + 0.3, WB.rise - 0.05));
    const f = prop(23, 'rift', c.ax, 0, c.az, 13, 1 - 0.6 * seg(WB.rise + 0.4, WB.end - 0.8) - 0.4 * seg(WB.end - 0.8, WB.end - 0.1), FIRE);
    f.k = Math.max(0.12, k);
    f.h = 0;
    f.m = 0;
    if (t < WB.rise && tick(12)) {
      light(c.ax, g0 + 1.5, c.az, 3 + 8 * k, 20, 0.1, FIRE);
      shake(0.12 + 0.35 * k);
    }
  }
  if (on(WB.ground + 0.55)) sound('rumble', c.ax, c.az);
  if (on(WB.rise - 0.1)) sound('swing_heavy', c.ax, c.az);
  if (t >= WB.rise) {
    // One in the middle, with the caster on it; and two rings of it leaning out from there.
    const gone = 1 - seg(WB.end - 0.5, WB.end - 0.08);
    const base = Math.min(g0, ground(c.ax, c.az));
    const cool = 1 - 0.55 * seg(WB.rise + 0.5, WB.end - 0.8);
    const tall = Math.max(0.05, peak + (ground(c.ax, c.az) - base) + 0.9);
    const mid = propTo(5, 'spike', c.ax - Math.sin(c.yaw) * 0.1, base - 0.4, c.az, c.ax, base + 9, c.az, 4.2, 1, FIRE);
    mid.h = tall;
    mid.k = cool;
    mid.m = 1;
    for (let i = 0; i < 17; i++) {
      const outer = i >= 7;
      const many = outer ? 10 : 7;
      const j = outer ? i - 7 : i;
      const a = (j / many) * TAU + 0.35 * rnd(i, 110) + (outer ? 0.25 : 0);
      const q = rim(a, (outer ? 8.6 : 4.8) + 1.4 * rnd(i, 111));
      const at = WB.rise + (outer ? 0.12 : 0.03) + 0.05 * rnd(i, 112);
      const k = easeOut(seg(at, at + 0.16)) * gone;
      if (k <= 0) continue;
      // (Low on the side it's looked at from.)
      const near = Math.max(0, -Math.cos(a - c.yaw - 0.3));
      if (outer && near > 0.75) continue;
      const y = ground(q.x, q.z) - 0.4;
      const s = propTo(6 + i, 'spike', q.x, y, q.z, q.x + Math.sin(a) * 0.45, y + 1, q.z + Math.cos(a) * 0.45, (outer ? 1.3 : 1.6) + 0.8 * rnd(i, 113), 1, FIRE);
      s.h = (outer ? 4.6 + 3.6 * rnd(i, 114) : 3.4 + 1.8 * rnd(i, 114)) * k * (1 - 0.6 * near);
      s.k = cool;
      s.m = i * 1.7;
      if (on(at)) sparks(q.x, ground(q.x, q.z) + 0.4, q.z, 8, 9, { life: 0.7, size: 0.26, color: '#fff0c0', fadeTo: FIRE, gravity: 8 });
    }
  }
  if (on(WB.rise)) {
    sound('explosion', c.ax, c.az);
    sound('boom', c.ax, c.az);
    sound('slam', c.ax, c.az);
    impact(0.18);
    flash(0.45);
    shake(1.8);
    punch(1);
    lines(1);
    shock(c.ax, c.az, 40, 0.8, 0, EMBER);
    shock(c.ax, c.az, 30, 0.9, 0.08, FIRE);
    each((v, i) => {
      finish(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 3, FIRE);
      fling(v, c.ax, c.az, 10 + 4 * rnd(i, 120), 12 + 4 * rnd(i, 121));
    });
    quake(c.ax, c.az, 9, 12);
    sparks(c.ax, g0 + 1, c.az, 60, 17, { life: 1.1, size: 0.34, color: '#fff0c0', fadeTo: FIRE, gravity: 9, drag: 0.5 }, true);
  }
  if (t > WB.rise + 0.4 && t < WB.end - 0.3 && tick(10)) {
    const q = rim(rnd(n, 130) * TAU, 2 + 9 * rnd(n, 131));
    sparks(q.x, ground(q.x, q.z) + 1, q.z, 2, 1, { life: 1.6, size: 0.14, color: EMBER, fadeTo: FIRE, gravity: -1.6, drag: 0.6 });
  }
  if (on(WB.end - 0.5)) {
    sound('rumble', c.ax, c.az);
    quake(c.ax, c.az, 7, 9);
  }

  // ---- The shots.
  if (t < WB.leap) {
    // From in front, low: the weight of it.
    const k = sm(seg(0, WB.leap));
    const x = PX(from + lerp(4.2, 3.7, k), lerp(-1.9, -1.2, k));
    const z = PZ(from + lerp(4.2, 3.7, k), lerp(-1.9, -1.2, k));
    camAt(x, Math.max(ground(x, z) + 0.6, p.y + 0.7), z, p.x, up(0.6), p.z, 6, -0.04);
    key(2.2, '#ffe6c8', 8);
  } else if (t < WB.heave - 0.12) {
    // Up behind them and to the side: the ring running round everyone.
    const k = seg(WB.leap, WB.heave);
    const o = eye(lerp(EDGE - 5, EDGE - 3.4, k), lerp(-5.5, -4, k), lerp(8.5, 10.5, k), 5);
    camAt(o.x, o.y, o.z, PX(-2.6), g0 + 0.4, PZ(-2.6), 12, 0);
    key(2, '#ffe6c8', 20);
  } else if (t < WB.hop - 0.1) {
    // From the side, low and far enough off to see the whole of it go.
    const k = sm(seg(WB.heave - 0.12, WB.hop));
    const o = eye(-7, lerp(17, 20, k), 2.2, 1.6);
    camAt(o.x, o.y, o.z, PX(-3), g0 + lerp(2.6, 9, k), PZ(-3), 10, 0.03);
    key(3, '#ffe6c8', 26);
  } else if (t < WB.top + 0.05) {
    // Going up with them, out past the stones.
    const k = seg(WB.hop, WB.top);
    const o = eye(EDGE - lerp(9, 7.5, k), lerp(9, 6, k), Math.max(2.4, up(0.5) - g0 - 1.2 - 1.2 * k), 1.6);
    camAt(o.x, o.y, o.z, lerp(p.x, PX(-4), 0.3), up(0.5) + 0.4, lerp(p.z, PZ(-4), 0.3), 10, -0.04);
    key(2.6, '#ffe6c8', 16);
  } else if (t < WB.swing + 0.03) {
    // From down among them, looking up at it.
    const k = sm(seg(WB.top, WB.grown));
    camAt(PX(lerp(4.4, 5.4, k), 4.6), g0 + HIGH + 1, PZ(lerp(4.4, 5.4, k), 4.6), PX(-9), g0 + HIGH + lerp(9, 11.5, k), PZ(-9), 14, 0.05);
    key(4, '#ffe6c8', 14);
  } else if (t < WB.ground + 0.42) {
    // From far off: down, all of it.
    const k = seg(WB.meet, WB.ground);
    const o = eye(-7, 25, 6.5, 3);
    camAt(o.x, o.y, o.z, PX(-4), g0 + lerp(14.5, 3.6, sm(k)), PZ(-4), 12, 0);
    key(3, '#ffe6c8', 34);
  } else if (t < WB.rise + 0.3) {
    // Over them: the cracks; and back as it comes up.
    const k = sm(seg(WB.ground + 0.42, WB.rise));
    const b = easeOut(seg(WB.rise, WB.rise + 0.3));
    const o = eye(lerp(-9, -7, k) - 10 * b, lerp(-6, -4.5, k) - 5 * b, lerp(8, 6.5, k) + 1.5 * b, 4);
    camAt(o.x, o.y, o.z, c.ax, g0 + lerp(0.8, 4.2, b), c.az, 6 + 6 * b, 0);
    key(2.6, '#ffe6c8', 16);
  } else {
    // Looking up at them on top of it.
    const k = sm(seg(WB.rise + 0.3, WB.end));
    const o = eye(lerp(-14, -8.4, k), lerp(-4.5, -2.8, k), lerp(5.6, 6.6, k), 2.4);
    camAt(o.x, o.y, o.z, p.x, up(lerp(0.2, 0.4, k)), p.z, lerp(8, -2, k), -0.03);
    key(4, '#ffe6c8', 16);
  }
}
defineMove('mountainfall', 'Mountainfall', mountainfall, WB.end, 15, 9);
setBlast('mountainfall', 20);

// ---------------------------------------------------------------------------------------------------------------------
// Gale Fans: Dancing Tempest.

const JADE = '#2fd79a';
const MIST = '#e6fff4';
const PINK = '#ff8fbd';
const DUSK = '#0b1626';

const BOWED: Partial<Stance> = { drop: 0.25, lean: 0.35, r: [0.2, -0.3, 0.6], l: [-0.2, -0.15, 0.6], rf: [-0.15, 0, 0.35], lf: [0.2, 0, -0.35], nod: 0.35 };
const OPENED: Partial<Stance> = { drop: 0.3, lean: -0.1, twist: 0.25, r: [-0.85, 0.45, 0.2], l: [0.85, -0.3, 0.25], rf: [-0.3, 0, 0.5], lf: [0.35, 0, -0.45], nod: -0.05, look: -0.25 };
const DRAWN: Partial<Stance> = { drop: 0.6, lean: 0.35, hip: -0.3, twist: -0.9, r: [-0.75, -0.45, -0.35], l: [-0.25, -0.35, 0.7], rf: [-0.5, 0, -0.35], lf: [0.45, 0, 0.6], nod: -0.2 };
const SWEPT: Partial<Stance> = { drop: 0.35, lean: -0.15, hip: 0.3, twist: 0.8, r: [0.15, 0.75, 0.6], l: [0.8, 0.5, -0.25], rf: [-0.35, 0, 0.5], lf: [0.4, 0, -0.55], nod: -0.35 };
/** In the air: one leg out behind, one fan ahead and the other trailing; turning; and the same the other way about. */
const GLIDE_R: Partial<Stance> = { lean: 0.45, twist: 0.35, r: [-0.15, 0.35, 0.9], l: [0.85, 0.25, -0.4], rf: [-0.12, -0.95, 0.05], lf: [0.2, -0.4, -0.85], hang: 1, nod: -0.45 };
const GLIDE_L: Partial<Stance> = { lean: 0.45, twist: -0.35, r: [-0.85, 0.25, -0.4], l: [0.15, 0.35, 0.9], rf: [-0.2, -0.4, -0.85], lf: [0.12, -0.95, 0.05], hang: 1, nod: -0.45 };
const WHIRL: Partial<Stance> = { lean: 0, r: [-0.92, 0.25, 0.1], l: [0.92, 0.1, -0.1], rf: [-0.08, -0.98, 0.05], lf: [0.45, -0.45, 0.35], hang: 1 };
const FLIPPED: Partial<Stance> = { lean: -0.4, r: [-0.7, 0.55, 0.1], l: [0.7, 0.55, 0.1], rf: [-0.12, -0.9, 0.3], lf: [0.15, -0.8, 0.5], hang: 1, nod: -0.3 };
/** The great fans are the arms: folded, thrown wide, drawn back, and swept across. */
const FOLDED: Partial<Stance> = { drop: 0.6, lean: 0.5, r: [0.3, -0.35, 0.65], l: [-0.3, -0.25, 0.7], rf: [-0.35, 0, 0.35], lf: [0.35, 0, -0.4], nod: 0.2 };
const SPREAD: Partial<Stance> = { drop: 0.18, lean: -0.18, r: [-0.8, 0.6, 0.1], l: [0.8, 0.6, 0.1], rf: [-0.42, 0, 0.25], lf: [0.42, 0, -0.25], nod: -0.2 };
const HELD: Partial<Stance> = { drop: 0.55, lean: -0.1, r: [-0.85, 0.35, -0.5], l: [0.85, 0.35, -0.5], rf: [-0.5, 0, 0.3], lf: [0.5, 0, -0.35], nod: -0.15 };
const LOOSED: Partial<Stance> = { drop: 0.6, lean: 0.55, r: [0.35, 0.1, 0.85], l: [-0.35, -0.05, 0.85], rf: [-0.5, 0, 0.55], lf: [0.45, 0, -0.65], nod: -0.45 };
/** And a look back, one fan held up beside the face (clear of it, and of any hat) and the other low. */
const COY: Partial<Stance> = { drop: 0.1, lean: 0.04, twist: -0.2, tip: 0.05, r: [-0.88, 0.3, 0.32], l: [0.75, -0.5, -0.15], rt: [-0.75, 0.65, 0.1], rf: [-0.15, 0, 0.3], lf: [0.28, 0, -0.2], nod: 0.04, look: 0.12 };
const ADRIFT: Partial<Stance> = { lean: -0.15, r: [-0.8, 0.45, 0.25], l: [0.75, 0.6, 0.2], rf: [-0.3, -0.85, 0.3], lf: [0.3, -0.7, -0.35], hang: 1, nod: -0.2 };

const GF = {
  open: 0.55, // the fans snap open
  draw: 1.0,
  sweep: 1.3, // everyone's off their feet
  dance: 2.05, // among them
  whirl: 4.35, // the last of it, at the heart
  back: 4.75, // out, and away
  land: 5.2,
  spread: 5.45, // the great fans open
  wide: 6.25,
  hold: 6.65,
  loose: 6.95, // and sweep
  hit: 7.12,
  end: 9.5,
};

/** The line of the flower (props7.ts draws the same: change both): `u` 0..1 along it, `n` petals, folded shut by
 *  `fold`; from its heart, in shares of its size. */
export function flowerAt(u: number, n: number, fold: number): { x: number; y: number; z: number } {
  const k = Math.min(0.99999, Math.max(0, u)) * n;
  const j = Math.floor(k);
  const s = k - j;
  const far = Math.sin(Math.PI * s);
  const a = ((j * 2) / n) * TAU + fold * far * 1.8;
  const out = far + (0.36 * Math.sin(Math.PI * 0.9 * far) - far) * fold;
  const side = 0.3 * Math.sin(TAU * s) * (1 - 0.5 * fold);
  return { x: Math.sin(a) * out + Math.cos(a) * side, y: 0.14 * far + 0.91 * far * fold, z: Math.cos(a) * out - Math.sin(a) * side };
}

/**
 * Dancing Tempest. A bow, a turn, and the fans snap open on a breath of blossom. One sweep, and everyone's off the
 * ground, drifting, as if they weighed nothing. The caster goes up among them and dances, out to each and back through
 * the middle; and from above, the wind they leave behind is a flower, with someone at the tip of every petal. It folds
 * up round them. The caster's out, and down, with their back to the open field; two fans as tall as towers unfold behind
 * them, stick by stick; and their arms sweep across, and so do those.
 */
function tempest() {
  const { c, t, PX, PZ, g0, eye, own, from } = stage();
  c.color = JADE;
  c.core = MIST;
  const many = c.victims.length;
  const N = many > 5 ? 7 : 5; // petals
  const R = 8.5;
  const AIR = 5.2; // (how high it's danced)
  const NEAR = -15; // (where they come down)
  dark(t < GF.hit ? 0.42 * sm(seg(0, 0.5)) + 0.14 * seg(GF.land, GF.wide) : 0.56 * (1 - sm(seg(GF.hit + 0.6, GF.end - 0.5))), DUSK);
  if (t < GF.end - 0.06) apart();
  showAll();
  slow(t < GF.hit ? 0.03 : lerp(0.4, 0.8, seg(GF.hit + 0.2, GF.hit + 0.7)));
  if (on(0)) act('Idle', GF.end, true);

  // ---- The caster.
  const legs = N;
  const each1 = (GF.whirl - GF.dance) / legs;
  const mine: Beat[] = [[0, BOWED], [0.2, BOWED], [GF.open - 0.08, { ...FOLDED, drop: 0.35 }], [GF.open + 0.08, OPENED], [GF.draw - 0.15, OPENED], [GF.draw + 0.12, DRAWN], [GF.sweep - 0.1, DRAWN], [GF.sweep + 0.08, SWEPT], [GF.dance - 0.4, SWEPT], [GF.dance - 0.28, { ...DRAWN, drop: 0.85 }], [GF.dance - 0.1, FLIPPED]];
  for (let j = 0; j < legs; j++) {
    const a = GF.dance + each1 * j;
    mine.push([a + each1 * 0.2, j % 2 ? GLIDE_L : GLIDE_R], [a + each1 * 0.42, WHIRL], [a + each1 * 0.62, WHIRL], [a + each1 * 0.8, j % 2 ? GLIDE_R : GLIDE_L]);
  }
  mine.push([GF.whirl, WHIRL], [GF.back, WHIRL], [GF.back + 0.12, FLIPPED], [GF.land - 0.06, FLIPPED], [GF.land + 0.04, { ...FOLDED, drop: 0.85 }], [GF.spread, FOLDED], [GF.wide - 0.1, SPREAD], [GF.hold - 0.3, SPREAD], [GF.hold, HELD], [GF.loose - 0.06, HELD], [GF.hit, LOOSED], [GF.hit + 0.6, LOOSED], [GF.hit + 1.05, COY], [GF.end, COY]);
  pose(flow(t, mine));
  const gone = seg(GF.dance, GF.whirl);
  const line = (u: number, fold = 0) => {
    const q = flowerAt(u, N, fold);
    return { d: q.z * R, e: q.x * R, h: AIR + q.y * R };
  };
  if (t < GF.dance - 0.25) stand(PX(from), PZ(from), c.yaw + (t < GF.open ? TAU * sm(seg(0.12, GF.open + 0.05)) : 0));
  else if (t < GF.dance) {
    const k = seg(GF.dance - 0.25, GF.dance);
    const x = PX(lerp(from, 0, k));
    const z = PZ(lerp(from, 0, k));
    stand(x, z, c.yaw, lerp(p0(x, z) - g0, AIR, easeOut(k)) + g0 - p0(x, z));
  } else if (t < GF.whirl) {
    const a = line(gone);
    const b = line(Math.min(1, gone + 0.004));
    const x = PX(a.d, a.e);
    const z = PZ(a.d, a.e);
    const j = Math.min(legs - 1, Math.floor(gone * legs));
    const s = gone * legs - j;
    // (Round once at the tip of each: the cut.)
    const spin = TAU * sm(Math.min(1, Math.max(0, (s - 0.32) / 0.4))) * (j % 2 ? -1 : 1);
    stand(x, z, Math.atan2(PX(b.d, b.e) - x, PZ(b.d, b.e) - z) + spin, g0 + a.h - c.ph * 0.5 - ground(x, z));
    tumble(0.12, 0.3 * Math.cos(Math.PI * s) * (j % 2 ? 1 : -1));
  } else if (t < GF.back) {
    stand(PX(0), PZ(0), c.yaw + TAU * 3 * easeOut(seg(GF.whirl, GF.back)), g0 + AIR - c.ph * 0.5 + 0.8 * seg(GF.whirl, GF.back) - ground(PX(0), PZ(0)));
  } else if (t < GF.land) {
    const k = seg(GF.back, GF.land);
    const x = PX(NEAR * k);
    const z = PZ(NEAR * k);
    stand(x, z, c.yaw, Math.max(0, lerp(g0 + AIR - 0.3, ground(PX(NEAR), PZ(NEAR)), k * k) + 3.2 * Math.sin(Math.PI * k) - ground(x, z)));
    tumble(-TAU * sm(k));
  } else stand(PX(NEAR), PZ(NEAR), c.yaw + Math.PI * sm(seg(GF.hit + 0.55, GF.hit + 0.95)));
  const p = st.p;

  // ---- What the fans leave in the air.
  const hands = [{ at: grip(), s: -1, color: JADE }, { at: gripL(), s: 1, color: PINK }];
  const moving = (t > GF.open - 0.1 && t < GF.open + 0.25) || (t > GF.sweep - 0.12 && t < GF.sweep + 0.3) || (t > GF.dance - 0.2 && t < GF.land) || (t > GF.loose - 0.05 && t < GF.hit + 0.3);
  hands.forEach((h, i) => {
    // (Out along the arm: the fan's edge.)
    const sh = own(h.s * 0.25, 0, 0);
    const wx = h.at.x - (p.x + sh.x * 0.25);
    const wy = h.at.y - up(0.62);
    const wz = h.at.z - (p.z + sh.z * 0.25);
    const l = Math.hypot(wx, wy, wz) || 1;
    const k = propTo(24 + i, 'wake', h.at.x, h.at.y, h.at.z, h.at.x + (wx / l) * 0.85, h.at.y + (wy / l) * 0.85, h.at.z + (wz / l) * 0.85, 1, moving ? 0.9 : 0, h.color);
    k.h = 0.32;
    k.m = 0.85;
    k.k = t;
  });

  // ---- Blossom: about them; over the field; and all of it at once.
  const petals = (slot: number, x: number, y: number, z: number, r: number, h: number, a: number, turn: number) => {
    const b = prop(slot, 'blossom', x, y, z, r, a, JADE);
    b.h = h;
    b.m = turn;
    b.nx = b.ny = b.nz = b.k = 0;
    return b;
  };
  if (t > GF.open - 0.1 && t < GF.dance + 0.4) petals(20, PX(from), g0 - 0.2, PZ(from), 2.2 + 3.2 * easeOut(seg(GF.open, GF.draw)), 3.4, seg(GF.open - 0.1, GF.open + 0.1) * (1 - seg(GF.dance, GF.dance + 0.4)), t * 1.4 + 3 * easeOut(seg(GF.open, GF.open + 0.6)));
  const blown = seg(GF.hit, GF.end);
  if (t > GF.sweep) {
    const shut = sm(seg(GF.whirl, GF.land + 0.2));
    const b = petals(21, PX(0), g0, PZ(0), lerp(11, 4.6, shut) + 6 * easeOut(blown), 11, seg(GF.sweep, GF.sweep + 0.3) * (1 - seg(GF.end - 0.9, GF.end - 0.1)), 0.5 * t + 6 * shut * seg(GF.whirl, GF.hit));
    const w = own(0, 0.12, 1);
    b.nx = t < GF.hit ? 0 : t < GF.hit + 0.55 ? w.x : Math.sin(c.yaw);
    b.ny = 0.12;
    b.nz = t < GF.hit ? 0 : t < GF.hit + 0.55 ? w.z : Math.cos(c.yaw);
    b.k = 34 * easeOut(Math.min(1, blown * 1.4));
  }
  if (t > GF.land) petals(22, p.x, g0 - 0.3, p.z, 7, 8, 0.95 * seg(GF.land, GF.spread + 0.3) * (1 - seg(GF.end - 0.35, GF.end - 0.05)), 0.8 * t + 4 * sm(seg(GF.loose, GF.hit + 0.5)));

  // ---- Snapped open.
  if (on(0.12)) sound('swing', p.x, p.z);
  if (on(GF.open)) {
    sound('swing_heavy', p.x, p.z);
    sound('cast_wind', p.x, p.z);
    card({ tile: 'puffRing', x: p.x, y: p.y + 0.12, z: p.z, size: 1.6, grow: 4, life: 0.5, face: 'ground', color: MIST, hot: 0.4 });
    shake(0.25);
    punch(0.3);
  }
  // ---- One sweep: a wall of wind along the ground, and up they go.
  if (on(GF.sweep)) {
    sound('cast_whoosh', p.x, p.z);
    sound('cast_wind', c.ax, c.az);
    shake(0.6);
    lines(0.5);
    punch(0.5);
  }
  if (t > GF.sweep && t < GF.sweep + 0.7) for (let i = 0; i < 3; i++) {
    const k = seg(GF.sweep + 0.07 * i, GF.sweep + 0.45 + 0.07 * i);
    const d = lerp(from + 1, 9, k);
    const x = PX(d);
    const z = PZ(d);
    if (k <= 0 || k >= 1) continue;
    const s = propTo(i, 'slash', x, ground(x, z) + 0.7 + i * 0.7, z, PX(d + 1), ground(x, z) + 0.7 + i * 0.7, PZ(d + 1), 8 + 7 * k, 0.8 * Math.sin(Math.PI * k), i === 1 ? PINK : JADE);
    s.h = 0;
    s.m = 0.6;
  }
  const caught = (v: CutVictim) => GF.sweep + 0.05 + 0.3 * Math.min(1, Math.max(0, ((v.hx - PX(from)) * Math.sin(c.yaw) + (v.hz - PZ(from)) * Math.cos(c.yaw)) / (9 - from)));

  // ---- Those caught: adrift, one at the tip of each petal (and the rest close by), and then gathered in.
  const tip = (i: number) => {
    const j = i % N;
    const q = line((j + 0.5) / N);
    const more = Math.floor(i / N);
    const l = Math.hypot(q.d, q.e) || 1;
    return { j, d: q.d * (1 + (0.9 + more * 1.5) / l), e: q.e * (1 + (0.9 + more * 1.5) / l), h: q.h + 0.9 * more };
  };
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.04);
    if (on(0)) actOn(v, 'Idle', GF.end, true);
    if (on(caught(v))) {
      chip(v, 0.08);
      hitFx(vx(v), midY(v), vz(v), 1.6, JADE);
      card({ tile: 'puffRing', x: v.hx, y: v.hy + 0.15, z: v.hz, size: 1.4, grow: 3, life: 0.5, face: 'ground', color: MIST, hot: 0.4 });
    }
    if (v.big || t >= GF.hit) return;
    const q = tip(i);
    const k = sm(seg(caught(v), GF.dance + 0.15));
    const cut = GF.dance + each1 * (q.j + 0.5);
    const shut = sm(seg(GF.whirl, GF.land));
    const a = i * 2.4 + shut * 2 + 5 * seg(GF.land, GF.hit);
    const r = 0.9 + 0.55 * Math.sqrt(i) + 0.2;
    const push = 0.9 * easeOut(seg(cut, cut + 0.3)) * (1 - shut);
    const l = Math.hypot(q.d, q.e) || 1;
    const x = lerp(lerp(v.hx, PX(q.d + (q.d / l) * push, q.e + (q.e / l) * push), k), PX(Math.cos(a) * r, Math.sin(a) * r), shut);
    const z = lerp(lerp(v.hz, PZ(q.d + (q.d / l) * push, q.e + (q.e / l) * push), k), PZ(Math.cos(a) * r, Math.sin(a) * r), shut);
    hold(v, x, 0, z);
    const m = v.u.def.scale * 1.1;
    v.y = lerp(lerp(ground(v.hx, v.hz), g0 + q.h - m + 0.3 * Math.sin(t * 2.4 + i * 2), k), g0 + AIR + 2.4 + 1.1 * (i % 4) - m, shut);
    v.spin = (0.5 * Math.sin(t * 1.3 + i) + (t > cut ? 1.6 * easeOut(seg(cut, cut + 0.8)) : 0)) * k + 5 * shut * seg(GF.whirl, GF.hit);
    v.roll = 0.45 * Math.sin(t * 1.1 + i * 1.7) * k;
    v.u.yaw = Math.atan2(PX(from) - v.hx, PZ(from) - v.hz) + 0.9 * (t - GF.sweep) * k * (i % 2 ? 1 : -1);
    v.stance = flow(t, [[0, WARY], [caught(v), WARY], [caught(v) + 0.25, ADRIFT], [cut, ADRIFT], [cut + 0.08, HUNG]]);
  });

  // ---- The dance.
  if (t > GF.dance && t < GF.hit + 0.1) {
    const f = prop(4, 'bloom', PX(0), g0 + AIR, PZ(0), R, 1 - seg(GF.hit - 0.02, GF.hit + 0.1), JADE);
    f.k = t < GF.whirl ? Math.max(0.001, gone) : 1;
    f.h = N;
    f.m = sm(seg(GF.whirl + 0.05, GF.land));
    f.nx = c.yaw + 1.6 * f.m * seg(GF.whirl, GF.hit);
    f.nz = 0.42 + 0.35 * f.m + 0.12 * Math.sin(t * 9) * seg(GF.hold, GF.hit);
  }
  for (let j = 0; j < legs; j++) {
    const at = GF.dance + each1 * (j + 0.5);
    if (on(at - each1 * 0.4)) sound('swing', p.x, p.z);
    if (!on(at)) continue;
    sound('cast_wind', p.x, p.z);
    sound('hit', p.x, p.z);
    shake(0.35);
    punch(0.3);
    let hit = false;
    each((v, i) => {
      if (i % N !== j) return;
      hit = true;
      const x = vx(v);
      const y = midY(v);
      const z = vz(v);
      chip(v, 0.16);
      card({ tile: 'slice', x, y, z, size: 4.4 * v.u.def.scale, grow: 1.4, life: 0.28, hot: 1, color: JADE, rot: rnd(j, 5) * TAU, body: 0.4 });
      card({ tile: 'slice', x, y, z, size: 3.6 * v.u.def.scale, grow: 1.5, life: 0.32, delay: 0.05, hot: 1, color: PINK, rot: rnd(j, 5) * TAU + 1.9, body: 0.4 });
      hitFx(x, y, z, 2, JADE);
    });
    const q = line((j + 0.5) / N);
    sparks(PX(q.d, q.e), g0 + q.h, PZ(q.d, q.e), hit ? 14 : 8, 6, { life: 0.7, size: 0.2, color: '#fff0f6', fadeTo: PINK, gravity: 1.5, drag: 2.5 });
    light(PX(q.d, q.e), g0 + q.h, PZ(q.d, q.e), 5, 9, 0.25, JADE);
  }
  // ---- It folds up round them.
  if (on(GF.whirl)) {
    sound('gather', c.ax, c.az);
    sound('cast_wind', c.ax, c.az);
    card({ tile: 'swirl', x: c.ax, y: g0 + AIR, z: c.az, size: 6, grow: 2.4, life: 0.7, face: 'ground', spin: 10, color: MIST, hot: 0.6 });
  }
  beats(GF.whirl + 0.3, GF.hold, 12, (i) => {
    each((v, q) => {
      tap(v, 0.02);
      if (q % 3 === i % 3) card({ tile: 'slice', x: vx(v), y: midY(v), z: vz(v), size: 2.6 * v.u.def.scale, grow: 1.4, life: 0.2, hot: 1, color: i % 2 ? PINK : JADE, rot: rnd(i, q) * TAU, body: 0.3 });
    });
    if (i % 3 === 0) sound('swing', c.ax, c.az);
  });
  if (on(GF.land)) {
    sound('hit_heavy', p.x, p.z);
    shake(0.4);
    card({ tile: 'puffRing', x: p.x, y: p.y + 0.12, z: p.z, size: 1.8, grow: 3.4, life: 0.5, face: 'ground', color: MIST, hot: 0.3 });
  }

  // ---- The great fans.
  if (t > GF.spread - 0.05 && t < GF.hit + 0.7) {
    const rise = easeOut(seg(GF.spread - 0.05, GF.spread + 0.3));
    const open = sm(seg(GF.spread + 0.12, GF.wide));
    const swing = sm(seg(GF.loose - 0.02, GF.hit + 0.1));
    const reach = lerp(0, 1, sm(seg(GF.hold - 0.3, GF.hold))) * (1 - swing); // (drawn back first)
    const a = seg(GF.spread - 0.05, GF.spread + 0.1) * (1 - seg(GF.hit + 0.25, GF.hit + 0.7));
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1;
      const base = { d: NEAR - 2.6, e: 2.3 * s };
      const floor = ground(PX(base.d, base.e), PZ(base.d, base.e));
      const y = floor + 0.6 + 3.4 * sm(seg(GF.hold - 0.3, GF.loose)); // (lifted clear of the caster, to swing)
      // (Up and out; back a little; then over and across, down toward them.)
      const e = lerp(lerp(0.75, 1.05, reach), -0.95, swing) * s;
      const d = lerp(lerp(0.05, -0.45, reach), 1.15, swing);
      const h = lerp(1, 0.72, swing);
      const l = Math.hypot(e, d, h);
      const f = propTo(5 + i, 'greatfan', PX(base.d, base.e), y, PZ(base.d, base.e), PX(base.d + d / l, base.e + e / l), y + h / l, PZ(base.d + d / l, base.e + e / l), 15 * rise * (1 + 0.15 * swing), a, i ? '#ff7fb2' : '#22b98a');
      const o = { d: lerp(1, 0.45, swing), e: lerp(-0.2, -1, swing) * s };
      f.nx = Math.sin(c.yaw) * o.d + Math.cos(c.yaw) * o.e;
      f.ny = 0.05;
      f.nz = Math.cos(c.yaw) * o.d - Math.sin(c.yaw) * o.e;
      f.h = Math.max(0.02, open * lerp(1, 0.6, swing));
      f.m = floor - 0.5;
      f.k = 0.5 * Math.exp(-Math.max(0, t - GF.wide) * 5) * seg(GF.wide - 0.1, GF.wide) + 0.4 * swing;
    }
  }
  if (on(GF.spread)) {
    sound('appear', p.x, p.z);
    sound('charge', p.x, p.z);
  }
  beats(GF.spread + 0.12, GF.wide, 7, (i) => {
    sound(i === 6 ? 'swing_heavy' : 'page', p.x, p.z);
    shake(0.14);
  });
  if (on(GF.wide)) {
    shake(0.5);
    punch(0.4);
    flash(0.12);
    sound('shimmer', p.x, p.z);
  }
  if (on(GF.loose - 0.05)) {
    sound('swing_heavy', p.x, p.z);
    sound('cast_whoosh', p.x, p.z);
    lines(0.8);
  }
  // ---- Let go: the whole air goes by.
  if (t > GF.loose && t < GF.hit + 0.6) for (let i = 0; i < 4; i++) {
    const k = seg(GF.loose + 0.04 * i, GF.hit + 0.22 + 0.06 * i);
    if (k <= 0 || k >= 1) continue;
    const d = lerp(NEAR + 2, 24, k);
    const y = g0 + 4 + (i - 1.5) * 1.4;
    const s = propTo(i, 'slash', PX(d, (i - 1.5) * 1.6), y, PZ(d, (i - 1.5) * 1.6), PX(d + 1, (i - 1.5) * 1.6), y, PZ(d + 1, (i - 1.5) * 1.6), 17 + 9 * k, 0.95 * Math.min(1, 4 * (1 - k)), i % 2 ? PINK : JADE);
    s.h = [0.35, -0.35, 0.15, -0.15][i];
    s.m = 0.75;
  }
  if (on(GF.hit)) {
    sound('explosion', c.ax, c.az);
    sound('cast_wind', c.ax, c.az);
    sound('finisher', c.ax, c.az);
    impact(0.16);
    flash(0.45);
    shake(1.6);
    punch(1);
    lines(1);
    crater(c.ax, c.az, 5.5);
    shock(c.ax, c.az, 34, 0.7, 0, MIST);
    shock(c.ax, c.az, 26, 0.8, 0.07, PINK);
    card({ tile: 'burst', x: c.ax, y: g0 + AIR + 2, z: c.az, size: 7, grow: 2, life: 0.3, hot: 0.6, color: JADE });
    card({ tile: 'light', x: c.ax, y: g0 + AIR + 1, z: c.az, size: 8, grow: 1.4, life: 0.3, hot: 0.4, color: PINK });
    each((v, i) => {
      finish(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 3, i % 2 ? PINK : JADE);
      fling(v, PX(-9, 3 * (rnd(i, 1) - 0.5)), PZ(-9, 3 * (rnd(i, 1) - 0.5)), 17 + 6 * rnd(i, 2), 9 + 4 * rnd(i, 3));
    });
    sparks(c.ax, g0 + AIR, c.az, 60, 18, { life: 1, size: 0.3, color: '#ffffff', fadeTo: PINK, gravity: 4, drag: 0.8 });
  }

  // ---- The shots.
  if (t < GF.draw) {
    // From in front, low, and round a little with the turn.
    const k = sm(seg(0, GF.draw));
    const x = PX(from + lerp(4.3, 3.7, k), lerp(-1.6, 1.1, k));
    const z = PZ(from + lerp(4.3, 3.7, k), lerp(-1.6, 1.1, k));
    camAt(x, Math.max(ground(x, z) + 0.6, p.y + 0.9), z, p.x, up(0.55), p.z, 4, 0.03);
    key(2.4, '#eafff6', 8);
  } else if (t < GF.dance - 0.15) {
    // Over their shoulder: the wind out across the field, and everyone up off it.
    const k = sm(seg(GF.draw, GF.dance));
    const o = eye(from - lerp(4.6, 6.2, k), lerp(-3, -3.8, k), lerp(2.6, 3.4, k), 2);
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + lerp(1.5, 3.8, k), PZ(-0.5), 8, -0.03);
    key(2.4, '#eafff6', 18);
  } else if (t < GF.back + 0.1) {
    // In among them; and then up, and up, till it's all below: and it's a flower.
    const k = sm(seg(GF.dance + each1 * 1.2, GF.whirl - each1 * 0.6));
    const a = lerp(0.95, 0.2, k);
    const y = lerp(AIR + 4.2, AIR + 19.5, k);
    const r = lerp(15.5, 5, k);
    const x = PX(-Math.cos(a) * r, Math.sin(a) * r);
    const z = PZ(-Math.cos(a) * r, Math.sin(a) * r);
    camAt(x, g0 + y, z, PX(0), g0 + AIR + 0.4 * (1 - k), PZ(0), lerp(8, 4, k), 0);
    key(5, '#eafff6', 30);
  } else if (t < GF.spread - 0.02) {
    // From the side: them out and over, and it shutting behind them.
    const k = seg(GF.back, GF.spread);
    const o = eye(lerp(-11, -13, k), lerp(17, 15, k), 3.4, 1.8);
    camAt(o.x, o.y, o.z, PX(lerp(-6, -8.5, k)), g0 + lerp(5.4, 4.2, k), PZ(lerp(-6, -8.5, k)), 12, 0.03);
    key(3, '#eafff6', 24);
  } else if (t < GF.hold - 0.02) {
    // In front of them, low, and back: the fans, over everything.
    const k = sm(seg(GF.spread, GF.hold));
    const o = eye(NEAR + lerp(5, 10.5, k), lerp(-1.4, -0.8, k), lerp(0.9, 1.5, k), 0.8);
    camAt(o.x, o.y, o.z, p.x, p.y + lerp(1.6, 5.8, k), p.z, lerp(4, 16, k), 0);
    key(5, '#eafff6', 20);
  } else if (t < GF.hit + 0.6) {
    // From well out to the side: them, the fans over them, and what those come round on.
    const k = seg(GF.hold, GF.hit + 0.6);
    const o = eye(lerp(-6, -4.5, k), lerp(21, 19.5, k), 4.6, 2);
    camAt(o.x, o.y, o.z, PX(-7.5), g0 + 6.4, PZ(-7.5), 16, 0);
    key(4, '#eafff6', 34);
  } else {
    // In front of them again; a look back between the fans; blossom coming down.
    const k = sm(seg(GF.hit + 0.6, GF.end));
    const o = eye(NEAR - lerp(4.4, 3.3, k), lerp(1.4, 0.6, k), 1.4, 1.3);
    camAt(o.x, Math.max(o.y, p.y + 1.5), o.z, p.x, up(0.58), p.z, 2, 0.02);
    key(2.6, '#fff2f6', 8);
  }
}
const p0 = (x: number, z: number) => ground(x, z);
defineMove('tempest', 'Dancing Tempest', tempest, GF.end, 16, 9);
setBlast('tempest', 26);
