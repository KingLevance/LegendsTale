/* The Tenth Step's Mind the Step. (See moves.ts for how a cut reads, stairfall.ts for where every step and ring of it is and
   when, lightstair.ts for the steps of light, stonerings.ts for the ones it leaves.) */
import { tiersAt } from './arena';
import { act, apart, aside, bareHands, blaze, camAt, card, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, impact, key, lerp, light, lines, march, on, pose, prop, propTo, punch, rnd, seg, seize, shake, slow, sm, sound, sparks, st, stand, streak, tiers } from './cutaway';
import type { CutVictim } from './cutaway';
import { see, shot } from './clearshot';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { heave } from './moves2';
import { CRANED, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';
import { brokenAt, type Climb, climberAt, footAt, inside, MS, ringsUp, ringWide, type Step, STEPS, stepsLit, sunkAt, thudAt, TOP, wideOf } from './stairfall';

const GOLD = '#ffd27a';
const DUST = '#cbbda0';
/** How far out the rings go, and how far beyond that whoever does it stands: which is where they'll walk back up to. */
const R = 10.5;
const OFF = 1.25;
/** How far to one side of the middle they come down (it's the glaive that goes in there). */
const ASIDE = 0.78;

/** The glaive stood by them; dipped; and up it goes. */
const STOOD: Partial<Stance> = { drop: 0.05, r: [-0.8, -0.42, 0.36], rt: [-0.15, 1, 0.02], l: [0.36, -0.9, 0.06], rf: [-0.34, 0, 0.06], lf: [0.34, 0, -0.06], nod: 0.04 };
const DIPPED: Partial<Stance> = { ...STOOD, drop: 0.34, lean: 0.12, r: [-0.7, -0.66, 0.36], l: [0.5, -0.8, -0.2], nod: 0.16 };
const THROWN: Partial<Stance> = { drop: 0, lean: -0.1, r: [-0.6, 0.74, 0.34], rt: [-0.1, 1, 0.02], l: [0.48, -0.75, -0.35], rf: [-0.34, 0, 0.06], lf: [0.34, 0, -0.06], nod: -0.12 };
/** Empty handed, and going for a walk. (`s`: which foot's in front, 1 the left.) */
const EASY: Partial<Stance> = { drop: 0.04, r: [-0.36, -0.86, 0.14], l: [0.36, -0.88, 0.1], rf: [-0.3, 0, 0], lf: [0.3, 0, 0], nod: 0.06 };
const feet = (s: number, front: [number, number, number], behind: [number, number, number]): Partial<Stance> => ({ lf: [0.26, ...(s > 0 ? front : behind).slice(1)] as [number, number, number], rf: [-0.26, ...(s > 0 ? behind : front).slice(1)] as [number, number, number] });
const DOWN = (s: number, k: number): Partial<Stance> => ({ drop: 0.26 + 0.22 * k, lean: 0.2 + 0.16 * k, twist: -0.22 * s, r: [-0.5, -0.62 + 0.2 * k, s * 0.5 + 0.05], l: [0.5, -0.62 + 0.2 * k, -s * 0.5 + 0.05], nod: -0.2 * k, ...feet(s, [0, 0, 0.2], [0, 0.3, -0.62]) });
const OVER = (s: number, k: number): Partial<Stance> => ({ hang: 1, lean: 0.12 + 0.1 * k, twist: -0.2 * s, r: [-0.62, -0.5 + 0.42 * k, s * 0.55], l: [0.62, -0.5 + 0.42 * k, -s * 0.55], nod: -0.12, ...feet(s, [0, -0.52, 0.6], [0, -0.98, -0.34 - 0.2 * k]) });
/** On the last of them: a hand held out to the side, without looking; what comes into it; and a look down. */
const ATTOP: Partial<Stance> = { ...EASY, drop: 0.05 };
const ASKING: Partial<Stance> = { ...EASY, r: [-0.86, 0.02, 0.4], rp: 0.9, l: [0.36, -0.88, 0.1], nod: 0.02 };
const CAUGHT: Partial<Stance> = { ...STOOD, drop: 0.2, lean: 0.05, r: [-0.86, -0.3, 0.36], l: [0.46, -0.84, 0.02] };
const LOOKING: Partial<Stance> = { ...STOOD, lean: 0.1, nod: 0.5 };
const BENT: Partial<Stance> = { ...STOOD, drop: 0.36, lean: 0.3, nod: 0.4, l: [0.5, -0.7, -0.3] };
/** Over it goes, out to the side of them, till it's point down; down with it; and in. */
const TURNED: Partial<Stance> = { hang: 1, lean: 0.05, r: [-0.86, -0.1, 0.36], rt: [-1, -0.05, 0.12], l: [0.7, 0.1, -0.2], rf: [-0.24, -0.6, 0.35], lf: [0.26, -0.9, -0.1], nod: 0.3 };
const DIVING: Partial<Stance> = { hang: 1, lean: 0.24, r: [-0.72, 0.02, 0.4], rt: [0.03, -1, 0.02], l: [0.82, 0.4, -0.3], rf: [-0.2, -0.5, 0.42], lf: [0.26, -0.92, -0.32], nod: 0.55 };
const IN: Partial<Stance> = { drop: 0.72, lean: 0.5, r: [-0.7, -0.3, 0.45], rt: [0.03, -1, 0.02], l: [0.78, -0.3, -0.4], rf: [-0.46, 0, 0.35], lf: [0.5, 0, -0.55], nod: 0.35 };
const RISEN: Partial<Stance> = { ...IN, drop: 0.12, lean: 0.06, r: [-0.7, -0.34, 0.4], l: [0.38, -0.86, 0.08], rf: [-0.36, 0, 0.1], lf: [0.34, 0, -0.1], nod: 0.2 };
const HAULED: Partial<Stance> = { ...RISEN, drop: 0, lean: -0.1, r: [-0.66, 0.6, 0.34], l: [0.5, -0.6, 0.1], nod: 0 };
const OUT: Partial<Stance> = { ...HAULED, r: [-0.86, 0.1, 0.34], rt: [-0.98, -0.18, 0.16] };
/** Up out of it; a toe caught on the last of them; and a look round, as if it was somebody else. */
const WALKING: Partial<Stance> = { drop: 0, walk: 1, ls: 0.85, lean: 0.14, r: [-0.8, -0.4, 0.38], rt: [-0.18, 1, 0.05], l: [0.36, -0.9, 0.06], nod: 0.05 };
const TRIPPED: Partial<Stance> = { drop: 0.36, lean: 0.72, r: [-0.76, -0.12, 0.62], rt: [-0.3, 0.94, 0.22], l: [0.62, 0.05, 0.62], rf: [-0.26, 0.2, -0.7], lf: [0.28, 0, 0.5], nod: -0.42 };
const SAVED: Partial<Stance> = { ...STOOD, drop: 0.16, lean: 0.12, l: [0.5, -0.7, 0.2] };
const SEEN: Partial<Stance> = { ...STOOD, lean: 0.12, nod: 0.44 };
const PRODDING: Partial<Stance> = { ...SEEN, lf: [0.28, 0.1, 0.66] };
const BODY: Beat[] = (() => {
  const b: Beat[] = [[0, STOOD], [0.1, STOOD], [MS.toss - 0.14, DIPPED], [MS.toss, THROWN], [MS.toss + 0.12, THROWN], [MS.first - 0.3, EASY], [MS.first - 0.14, OVER(1, 0)]];
  for (let i = 0; i < STEPS; i++) {
    const s = i % 2 ? -1 : 1;
    const k = i / (STEPS - 1);
    const at = footAt(i);
    b.push([at, DOWN(s, k)]);
    if (i === STEPS - 1) break;
    const stride = footAt(i + 1) - at;
    b.push([at + stride * 0.24, DOWN(s, k)], [at + stride * 0.48, OVER(-s, k)], [at + stride * 0.84, OVER(-s, k)]);
  }
  b.push([MS.top + 0.2, ATTOP], [MS.reach - 0.12, ATTOP], [MS.reach + 0.12, ASKING], [MS.catch - 0.02, ASKING], [MS.catch + 0.06, CAUGHT], [MS.catch + 0.4, STOOD]);
  b.push([MS.line - 0.25, STOOD], [MS.line + 0.1, LOOKING], [MS.hop - 0.2, LOOKING], [MS.hop, BENT], [MS.hop + 0.16, TURNED], [MS.drop + 0.04, DIVING], [MS.land - 0.03, DIVING], [MS.land + 0.02, IN], [MS.rise, IN]);
  b.push([MS.rise + 0.3, RISEN], [MS.rip - 0.06, RISEN], [MS.rip + 0.1, HAULED], [MS.rip + 0.22, OUT], [MS.rip + 0.42, STOOD], [MS.walk, STOOD], [MS.walk + 0.2, WALKING], [MS.stub - 0.05, WALKING]);
  b.push([MS.stub + 0.1, TRIPPED], [MS.stub + 0.22, TRIPPED], [MS.stub + 0.5, SAVED], [MS.turn, STOOD], [MS.turn + 0.45, SEEN], [MS.turn + 0.62, SEEN], [MS.turn + 0.74, PRODDING], [MS.turn + 0.84, { ...PRODDING, lf: [0.28, 0.02, 0.7] }], [MS.turn + 1.02, SEEN], [MS.end, { ...SEEN, nod: 0.36 }]);
  return b;
})();

const at: Step = { x: 0, y: 0, z: 0, lit: 0, gone: 0, slid: 0 };
const way: Climb = { x: 0, y: 0, z: 0, nx: 0, nz: 0, far: 0, gy: 0, bow: 0 };

/**
 * Mind the Step (15.4 s). The glaive's thrown straight up out of the picture, and the caster puts a foot on a step of light
 * that wasn't there; and one on the next. There are ten, each a longer stride than the last, up and over everybody. On the
 * tenth they hold out a hand, and the glaive comes back down into it. The steps slide in under them, one over the other; they
 * step off, and go through all ten, point first, and each that breaks goes into the blade, till it's a lance of light from the
 * sky to the ground. The ground goes down in ten rings, one inside the other, with everybody on it. The caster gets up in
 * the middle of that, has the glaive out of the floor, and walks up out of it, and the light in the blade goes out a step
 * at a time. The last one's a little higher than they thought.
 */
function mindthestep() {
  const c = st.c;
  const t = st.t;
  const A = st.sim.arena;
  c.color = GOLD;
  c.core = '#ffffff';
  if (c.mem[0] === undefined) {
    const pit = tiersAt(A, c.ax, c.az, R);
    // (Stood just outside where it'll be, on the side they're on already, or as near that as there's room.)
    let turn = 0;
    for (const off of [0, 0.3, -0.3, 0.6, -0.6, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI]) {
      const [x, z] = [pit.x - Math.sin(c.yaw + off) * (pit.r + OFF), pit.z - Math.cos(c.yaw + off) * (pit.r + OFF)];
      if (!inside(A, x, z, 1.5) || A.obstacles.some((o) => !o.broken && o.h > 0.4 && Math.hypot(o.x - x, o.z - z) < o.r + 0.9)) continue;
      // (And nothing on the way back out that'll still be there: a banner, a crag.)
      const inWay = (q: { x: number; z: number }, r: number) => {
        const along = Math.max(0, Math.min(1, ((q.x - pit.x) * (x - pit.x) + (q.z - pit.z) * (z - pit.z)) / (pit.r + OFF) ** 2));
        return Math.hypot(pit.x + (x - pit.x) * along - q.x, pit.z + (z - pit.z) * along - q.z) < r;
      };
      if (A.points.some((q) => inWay(q, 1.8)) || A.obstacles.some((o) => o.maxHp === undefined && o.h > 0.4 && inWay(o, o.r + 0.8))) continue;
      turn = off;
      break;
    }
    c.mem.push(pit.x, pit.z, pit.r, pit.deep, c.yaw + turn, ground(pit.x, pit.z));
  }
  const [mx, mz, rad, deep, yaw, gM] = c.mem;
  const w = ringWide(rad);
  const nx = Math.sin(yaw);
  const nz = Math.cos(yaw);
  const far = rad + OFF;
  /** From the middle of it: on the way they went, and to their left. */
  const X = (d: number, e = 0) => mx + nx * d + nz * e;
  const Z = (d: number, e = 0) => mz + nz * d - nx * e;
  const [px, pz] = [X(-far), Z(-far)];
  const g0 = ground(px, pz);
  Object.assign(way, { x: px, y: g0, z: pz, nx, nz, far, gy: gM, bow: 2.2 });
  const lit = stepsLit(t);

  const high = t < MS.land ? sm(seg(MS.first + 1, MS.top)) : 1 - sm(seg(MS.land + 0.1, MS.rise));
  dark(0.26 * high + 0.14 * seg(MS.hop, MS.land) * high, '#1b2140');
  // (The rest of the world gets just long enough for them to fall in it.)
  slow(t < MS.land ? 0.03 : t < MS.sunk + 0.1 ? 0.9 : 0.03);
  if (t < MS.end - 0.05) apart();
  blaze(lit ? 0.35 + 0.05 * lit : 0);
  if (on(0)) act('Idle', MS.end, true);

  // --- Whoever's doing it: up, and over, and down; and up again.
  /** How high the ground is where they are, on the way out: a step at a time. */
  const rings = t < MS.walk ? 0 : ringsUp(t);
  if (t < MS.land) {
    climberAt(way, t, at);
    const e = ASIDE * sm(seg(MS.hop, MS.drop));
    const [x, z] = [at.x + nz * e, at.z - nx * e];
    stand(x, z, yaw, at.y - ground(x, z));
  } else {
    const over = easeOut(seg(MS.stub, MS.stub + 0.42));
    const d = rings * w + (OFF - 0.05) * over;
    const e = ASIDE * (1 - sm(seg(MS.walk, MS.walk + 0.7)));
    const [x, z] = [X(-d, e), Z(-d, e)];
    const about = Math.PI * (sm(seg(MS.rip + 0.08, MS.walk + 0.02)) + sm(seg(MS.turn, MS.turn + 0.42)));
    // (Feet on the stone, not on the slope it's laid on.)
    const floorOf = (n: number) => (n >= STEPS ? ground(X(-rad - 0.3 * w), Z(-rad - 0.3 * w)) + 0.06 : ground(X(n ? -(n + 0.5) * w : 0), Z(n ? -(n + 0.5) * w : 0)) + 0.02);
    const n = Math.floor(rings);
    const y = lerp(floorOf(n), floorOf(Math.min(STEPS, n + 1)), n >= STEPS ? 0 : sm(seg01(rings - n, 0.62, 1)));
    // (And down with it, a thud at a time.)
    const yet = t < MS.sunk ? (gM - ground(mx, mz)) * (1 - sunkAt(STEPS - 1, t) / STEPS) : 0;
    stand(x, z, yaw + about, y + yet - ground(x, z));
    if (t > MS.walk && t < MS.stub) march(rings * w);
  }
  pose(flow(t, BODY));
  const p = st.p;
  const feetY = p.y + c.lift;

  // --- The glaive: up, and out of the picture; and back.
  if (t >= MS.toss && t < MS.catch) bareHands();
  const h = grip();
  if (on(MS.toss)) {
    c.mem[6] = h.x;
    c.mem[7] = h.y;
    c.mem[8] = h.z;
    sound('swing_heavy', p.x, p.z, 90, 1);
    sound('cast_whoosh', p.x, p.z, 90, 0.7);
    streak(h.x, h.y + 1, h.z, h.x, h.y + 16, h.z, 0.16, 0.3, '#ffffff');
    shake(0.25);
    punch(0.3);
  }
  if (t >= MS.toss && t < MS.toss + 0.7) {
    const y = c.mem[7] + 34 * (t - MS.toss);
    const g = propTo(1, 'loosestep', c.mem[6], y, c.mem[8], c.mem[6] - 0.1, y + 1, c.mem[8], 1);
    g.h = yaw + 9 * (t - MS.toss);
  }
  const FALLS = 0.46;
  if (t > MS.catch - FALLS && t < MS.catch) {
    const y = h.y + 17 * (1 - seg(MS.catch - FALLS, MS.catch));
    const g = propTo(1, 'loosestep', h.x, y, h.z, h.x - 0.1, y + 1, h.z, 1);
    g.h = yaw + 7 * (MS.catch - t);
  }
  if (on(MS.catch - FALLS)) sound('dive', p.x, p.z, 120, 0.55);
  if (on(MS.catch)) {
    sound('block', p.x, p.z, 120, 0.9);
    sound('bell', p.x, p.z, 160, 0.8);
    card({ tile: 'puffRing', x: h.x, y: h.y, z: h.z, size: 0.8, grow: 3.4, life: 0.4, color: '#ffffff', face: 'ground', hot: 0.7 });
    sparks(h.x, h.y, h.z, 10, 3, { life: 0.5, size: 0.16, color: '#ffffff', fadeTo: GOLD, gravity: 5, drag: 2 });
    shake(0.2);
  }

  // --- The steps.
  for (let i = 0; i < STEPS; i++) {
    if (on(footAt(i))) {
      sound('shimmer', p.x, p.z, 120, 0.35 + 0.05 * i);
      sound('tap', p.x, p.z, 80, 0.8);
      if (i > 4) sound('cast_light', p.x, p.z, 120, 0.12 + 0.05 * (i - 4));
      light(at.x, at.y + 0.7, at.z, 3.4 + 0.3 * i, 7 + 0.4 * i, 0.34, GOLD);
      sparks(at.x, at.y + 0.05, at.z, 7 + i, 2.6 + 0.2 * i, { life: 0.55, size: 0.15, color: '#ffffff', fadeTo: GOLD, gravity: 5, drag: 1.6 }, true);
    }
    if (on(MS.line + 0.034 * i + 0.16)) sound('tap', mx, mz, 160, 0.5 + 0.05 * i);
    if (!on(brokenAt(i))) continue;
    // (They come at them quicker and quicker: each has a little less said about it.)
    const k = 1 - i / (STEPS - 1);
    const y = feetY - 0.4;
    sound(k < 0.5 ? 'hit_spell' : 'block', mx, mz, 170, 0.8);
    sound('shimmer', mx, mz, 170, 0.6 + 0.4 * k);
    card({ tile: 'thickRing', x: mx, y, z: mz, size: wideOf(i, 1) * 2, grow: 2.6, life: 0.32, color: GOLD, face: 'ground', hot: 0.9 });
    card({ tile: 'flare', x: mx, y, z: mz, size: 2 + 2 * k, life: 0.12, color: '#ffffff', hot: 1 });
    light(mx, y, mz, 6 + 5 * k, 16, 0.16, GOLD);
    shake(0.18 + 0.4 * k);
    punch(0.12 + 0.4 * k);
  }
  if (t > footAt(0) - 0.05 && t < MS.land + 0.02) {
    const s = prop(0, 'lightstair', px, g0, pz, far);
    Object.assign(s, { nx, nz, ty: gM, k: way.bow, h: t, tx: mx, tz: mz, m: feetY - 1.4 });
  }

  // --- Off it, point down.
  if (on(MS.hop + 0.02)) sound('swing', p.x, p.z, 120, 0.9);
  if (on(MS.drop + 0.06)) {
    sound('dive', mx, mz, 180, 1);
    lines(0.8);
  }
  if (t > MS.drop && t < MS.land) lines(0.35 + 0.5 * seg(MS.drop, MS.land));
  if (t > brokenAt(STEPS - 1) && t < MS.land + 0.5) {
    // (As many steps up the back of it as have gone into it.)
    let many = 0;
    for (let i = 0; i < STEPS; i++) many += easeOut(seg(brokenAt(i), brokenAt(i) + 0.07));
    const gone = seg(MS.land + 0.08, MS.land + 0.5);
    const k = many / STEPS;
    const y = Math.max(t < MS.land ? gM - 1.6 : -99, h.y - 3.3);
    const l = propTo(2, 'steplance', mx, t < MS.land ? y : ground(mx, mz) - 1, mz, mx, (t < MS.land ? feetY : gM) + lerp(2, 38, k * k), mz, (0.5 + 0.75 * k) * (1 - 0.8 * easeIn(gone)), 1 - gone);
    l.h = many;
    l.k = k;
  }

  // --- And the ground goes.
  if (on(MS.land)) {
    tiers(mx, mz, rad, deep, yaw);
    // (Down they go, but not on top of whoever's just come down there, nor in the way back out.)
    each((v) => {
      const [dx, dz] = [v.hx - mx, v.hz - mz];
      let d = dx * nx + dz * nz;
      let e = dx * nz - dz * nx;
      const clear = v.big ? 4.4 : 3.6;
      const out = Math.hypot(d, e);
      if (out < clear) [d, e] = out < 0.3 ? [clear * 0.7, -clear * 0.7] : [(d / out) * clear, (e / out) * clear];
      if (d < 1.5 && Math.abs(e) < clear) e = e < 0 ? -clear : clear;
      v.hx = X(d, e);
      v.hz = Z(d, e);
      v.hy = ground(v.hx, v.hz);
    });
    frame(0.05, '#fff6de');
    impact(0.12);
    flash(0.45);
    shake(1.5);
    punch(1);
    lines(1);
    sound('finisher', mx, mz, 190, 1);
    sound('explosion', mx, mz, 190, 1);
    sound('clang_big', mx, mz, 190, 0.8);
    light(mx, gM + 3, mz, 16, 44, 0.8, GOLD);
    shock(mx, mz, 30, 0.8, 0, GOLD, 'shock');
    shock(mx, mz, 20, 0.55, 0.05, '#ffffff', 'puffRing');
    for (let q = 0; q < 10; q++) {
      const a = (q / 10) * Math.PI * 2;
      sparks(mx + Math.sin(a), gM + 0.8, mz + Math.cos(a), 8, 15, { life: 1.1, size: 0.32, color: '#ffffff', fadeTo: GOLD, gravity: 14, drag: 0.7 });
    }
  }
  for (let s = 0; s < STEPS; s++) {
    if (!on(thudAt(s))) continue;
    // Each thud: everything inside this ring, another step down; and what's shaken off the edge it leaves.
    const out = rad - s * w;
    const many = Math.max(4, Math.round(out * 1.1));
    const k = s / (STEPS - 1);
    sound(s % 2 ? 'slam' : 'rumble', mx, mz, 180, 0.95 - 0.4 * k);
    sound('block', mx, mz, 180, 0.7);
    shake(0.85 - 0.35 * k);
    for (let q = 0; q < many; q++) {
      const a = ((q + rnd(q, s) * 0.8) / many) * Math.PI * 2;
      const [x, z] = [mx + Math.sin(a) * out, mz + Math.cos(a) * out];
      const y = lerp(gM, ground(mx, mz), k);
      card({ tile: 'smoke', smoke: true, x, y: y + 0.3, z, size: 1.3 + 0.5 * rnd(q, s + 20), grow: 1.9, life: 0.8, color: DUST, alpha: 0.42, vx: -Math.sin(a) * 1.4, vz: -Math.cos(a) * 1.4, vy: 1.1 });
      if (q % 2) card({ tile: 'debris', smoke: true, x, y: y + 0.4, z, size: 0.22 + 0.3 * rnd(q, s + 40), life: 0.8, vx: -Math.sin(a) * 3, vz: -Math.cos(a) * 3, vy: 4 + 3 * rnd(q, s + 50), spin: 6, color: '#b9ab8d' });
    }
  }

  // --- Up, and out.
  if (on(MS.rip)) {
    sound('clang_big', p.x, p.z, 110, 0.45);
    sound('swing', p.x, p.z, 110, 0.8);
    shake(0.3);
    heave(mx, mz, 1.6, 5, DUST);
    sparks(mx, ground(mx, mz) + 0.3, mz, 14, 5, { life: 0.6, size: 0.18, color: '#ffffff', fadeTo: GOLD, gravity: 10, drag: 1 });
  }
  if (t > MS.walk && t < MS.stub + 0.1) {
    const was = stepsLit(t - st.dt);
    if (was > lit && lit > 0) {
      sound('tap', p.x, p.z, 90, 0.7);
      sound('shimmer', p.x, p.z, 90, 0.06 + 0.03 * lit);
    }
  }
  if (t > MS.walk && t < MS.stub + 0.05) {
    // (What's left of the light stands over its blade; and it's a step shorter with every one they climb.)
    const f = rings - Math.floor(rings);
    const many = STEPS - Math.floor(rings) + 1 - easeOut(Math.min(1, f / 0.3));
    const left = Math.min(STEPS, rings < 1 ? STEPS : many);
    const up = 1.5 + (1.5 + 0.92 * left) * 0.34;
    const l = propTo(2, 'steplance', h.x - 0.18 * Math.cos(p.yaw) * up, h.y + up, h.z + 0.18 * Math.sin(p.yaw) * up, h.x - 0.18 * Math.cos(p.yaw) * 1.5, h.y + 1.5, h.z + 0.18 * Math.sin(p.yaw) * 1.5, 0.34, 0.75 * seg(MS.walk, MS.walk + 0.12) * Math.min(1, left));
    l.h = Math.ceil(left);
    l.k = 0.3;
  }
  if (on(MS.stub)) {
    sound('block', p.x, p.z, 90, 0.9);
    sound('tap', p.x, p.z, 90, 1);
    shake(0.22);
    const [x, z] = [X(-rad + 0.1), Z(-rad + 0.1)];
    sparks(x, ground(x, z) + 0.3, z, 6, 2, { life: 0.4, size: 0.12, color: '#ffffff', fadeTo: DUST, gravity: 9, drag: 1 });
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 0.25, z, size: 0.5, grow: 2, life: 0.6, color: DUST, alpha: 0.4, vy: 0.5 });
  }
  if (on(MS.turn + 0.84)) sound('tap', p.x, p.z, 90, 0.8);

  // --- Those caught: they watch it go over their heads.
  each((v: CutVictim, i) => {
    if (t < MS.land) {
      seize(v, v.hx, v.hy, v.hz);
      const [x, z] = t < MS.catch ? [p.x, p.z] : [mx, mz];
      const d = Math.hypot(x - v.hx, z - v.hz);
      const to = d > 1.2 ? Math.atan2(x - v.hx, z - v.hz) : yaw + Math.PI;
      if (c.mem[100 + i] === undefined) c.mem[100 + i] = Math.atan2(px - v.hx, pz - v.hz);
      const turn = Math.atan2(Math.sin(to - c.mem[100 + i]), Math.cos(to - c.mem[100 + i]));
      c.mem[100 + i] += turn * Math.min(1, st.dt * 5);
      v.u.yaw = c.mem[100 + i];
      const late = 0.25 * rnd(i, 22);
      const up = { ...CRANED, drop: 0.2, r: [-0.45, -0.6, 0.35] as [number, number, number], l: [0.45, -0.6, 0.35] as [number, number, number] };
      v.stance = flow(t, [[0, WARY], [MS.toss + 0.1 + late, WARY], [MS.toss + 0.4 + late, up], [MS.line + late, up], [MS.line + 0.5 + late, CRANED]]);
      return;
    }
    if (on(MS.land)) {
      v.stance = null;
      finish(v, 0.7);
      hitFx(v.hx, v.y + 1.1 * v.u.def.scale, v.hz, 2.6, GOLD);
      // (The floor goes out from under them; and they go after it.)
      const [dx, dz] = [v.hx - v.u.x, v.hz - v.u.z];
      const vy = 5.5 + 2 * rnd(i, 26);
      const air = (vy + Math.sqrt(vy * vy + 48 * Math.max(0, v.u.y - v.hy))) / 24;
      fling(v, v.u.x - dx, v.u.z - dz, Math.max(0.6, (1.5 * Math.hypot(dx, dz)) / air), vy, 0);
    }
    fell(v, MS.land, 1.4);
  });

  // --- The lens.
  if (t < MS.first - 0.2) {
    // Up it goes, and they don't look.
    shot(0, sm(seg(0, MS.first - 0.2)), (k, s) => see(X(-far + 3.5 - 0.2 * k, s * (1.5 + 0.3 * k)), g0 + 0.7, Z(-far + 3.5 - 0.2 * k, s * (1.5 + 0.3 * k)), px, g0 + 1.75 - 0.35 * sm(seg(MS.toss + 0.1, MS.first - 0.2)), pz, 4, 0.04));
    key(3.4, '#fff2dc', 8);
  } else if (t < footAt(2) + 0.06) {
    // A foot, on something that wasn't there.
    shot(1, seg(MS.first - 0.2, footAt(2)), (k, s) => see(X(-far + 1.7 + 0.5 * k, s * -(3.6 + 0.4 * k)), g0 + 0.7 + 0.5 * k, Z(-far + 1.7 + 0.5 * k, s * -(3.6 + 0.4 * k)), at.x + nx * 0.5, lerp(g0, at.y, 0.8) + 0.95, at.z + nz * 0.5, 0, -0.05 * (1 - k)));
    key(2.6, '#fff2dc', 8);
  } else if (t < footAt(6) - 0.12) {
    // From among those it's going over.
    shot(2, seg(footAt(2) + 0.06, footAt(6)), (k, s) => see(lerp(X(0), at.x + nx * 5.4, 0.8) + s * nz * 3, gM + 0.8 + 0.34 * Math.max(0, at.y - gM - 2), lerp(Z(0), at.z + nz * 5.4, 0.8) - s * nx * 3, lerp(X(-8.4, 1), at.x, 0.92), lerp(gM + 2.4, at.y + 0.9, 0.92), lerp(Z(-8.4, 1), at.z, 0.92), 2, 0.07));
    key(5, '#fff2dc', 12);
  } else if (t < footAt(8) + 0.2) {
    // And over their shoulder, straight down: how far off the ground's got.
    const k = seg(footAt(6) - 0.12, footAt(8) + 0.2);
    camAt(at.x - nx * (2.9 - 0.4 * k) + nz * 2.1, at.y + 4.5 + 0.7 * k, at.z - nz * (2.9 - 0.4 * k) - nx * 2.1, at.x + nx * 1.5, at.y - 2.6, at.z + nz * 1.5, 12, 0.12 - 0.1 * k);
    key(4, '#fff2dc', 9);
  } else if (t < MS.line + 0.05) {
    // The top of it. A hand held out; and what comes into it.
    const k = sm(seg(footAt(8) + 0.2, MS.line));
    const y = gM + TOP;
    camAt(X(2.7 - 0.35 * k, -2.5 + 0.2 * k), y + 1.0, Z(2.7 - 0.35 * k, -2.5 + 0.2 * k), X(-1.35, -0.45), y + 1.75, Z(-1.35, -0.45), 0, -0.03);
    key(3.4, '#fff2dc', 9);
  } else if (t < MS.hop + 0.02) {
    // From right under it all.
    aside();
    const k = sm(seg(MS.line + 0.05, MS.hop));
    camAt(X(0.5, 0.2), gM + 0.8 + 0.3 * k, Z(0.5, 0.2), X(-0.02), gM + TOP, Z(-0.02), 4 - 5 * k, 0.1 * (1 - k));
  } else if (t < brokenAt(3)) {
    // Down with them.
    const k = seg(MS.hop, brokenAt(3));
    camAt(X(1.5 - 1.2 * k, 7.4 + 1.6 * k), feetY + lerp(0.6, 2.4, k), Z(1.5 - 1.2 * k, 7.4 + 1.6 * k), X(0, 0.3), feetY + lerp(0.6, -0.7, sm(k)), Z(0, 0.3), 8 + 6 * k, -0.05 - 0.05 * k);
    key(3.4, '#fff2dc', 12);
  } else if (t < MS.rise) {
    // And from off to one side: all of it, the last of the way, and what it does to the ground; without looking away.
    const wide = lerp(13.5, 16.4, sm(seg(MS.land - 0.1, MS.sunk)));
    shot(3, seg(brokenAt(3), MS.rise), (k, s) => see(X(-4 - k, s * wide), gM + lerp(3, 9, sm(seg(MS.land - 0.1, MS.sunk + 0.1))), Z(-4 - k, s * wide), X(0), gM + lerp(5.6, -1, sm(seg(brokenAt(3), MS.land + 0.12))), Z(0), 12, 0.03 * (1 - k), 1.5));
    key(2, '#fff2dc', 24);
  } else if (t < MS.walk + 0.12) {
    // Stood in the middle of it.
    const g1 = ground(mx, mz);
    if (c.mem[9] === undefined) {
      // (Somewhere, even if there's nothing to choose between them.)
      c.mem[9] = 0;
      // (From wherever there's nobody lying in the way.)
      let best = -1;
      for (const a of [0.7, -0.7, 1.05, -1.05, 0.35, -0.35, 1.4, -1.4]) {
        let room = 3.4 - 0.2 * Math.abs(a);
        const by = (q: { x: number; z: number }, wide: number) => {
          const [dx, dz] = [q.x - mx, q.z - mz];
          const d = dx * nx + dz * nz;
          const e = dx * nz - dz * nx;
          const along = Math.max(0, Math.min(5.4, d * Math.cos(a) + e * Math.sin(a)));
          room = Math.min(room, Math.hypot(d - along * Math.cos(a), e - along * Math.sin(a)) - wide);
        };
        each((v) => by(v.u, v.big ? 1 : 0));
        for (const q of A.points) by(q, 1.4);
        if (room > best) [best, c.mem[9]] = [room, a];
      }
    }
    const [fx, fz] = [4.7 * Math.cos(c.mem[9]), 4.7 * Math.sin(c.mem[9])];
    shot(4, sm(seg(MS.rise, MS.walk + 0.12)), (k, s) => see(X(fx - 0.3 * k, s * fz), g1 + 1.2 + 0.4 * k, Z(fx - 0.3 * k, s * fz), X(-0.2, 0.4), g1 + 1.35 + 0.15 * k, Z(-0.2, 0.4), 6, 0.02));
    key(3, '#fff2dc', 9);
  } else {
    // From the top of it, as they come up; and past them, once they've got there.
    const d = Math.min(rad + OFF, rings * w + (rings >= STEPS ? OFF : 0));
    const k = sm(seg(MS.walk + 0.12, MS.stub));
    const back = sm(seg(MS.turn - 0.1, MS.end));
    shot(5, k, (q, s) => see(X(-(rad + 4.7 + 0.5 * back), s * (2.5 - 0.5 * q - 0.5 * back)), g0 + 2.7 - 1.1 * q + 1.1 * back, Z(-(rad + 4.7 + 0.5 * back), s * (2.5 - 0.5 * q - 0.5 * back)), X(-lerp(d, rad - 2.4, back), 0), lerp(feetY + 1.15, g0 + 0.75, back), Z(-lerp(d, rad - 2.4, back), 0), lerp(-15, 2, q), 0));
    key(1.8, '#fff2dc', 10);
  }
}
const seg01 = (v: number, a: number, b: number) => (v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a));
defineMove('mindthestep', 'Mind the Step', mindthestep, MS.end, 20, 8, 34);
setBlast('mindthestep', 24);
