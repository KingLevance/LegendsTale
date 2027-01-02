/* Winter Keeps Its Own (Winterkeep's special move). The axe goes into the ground, and it snows till there's nothing else. Out
   of the white, behind you, come the people who lay down beside it so that nobody would ever pick it up: their chief first,
   and then all of them. They go through whoever's there, and leave them stood in ice; and then it's quiet, and you and the
   chief swing it together. (See moves.ts and moves8.ts for how a move reads, frostprops.ts for what's seen.) */
import {
  act, actOn, apart, aside, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, impact, key, lerp, light, lines, on, pose, prop, propTo, punch, rnd,
  seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand,
} from './cutaway';
import { see, shot } from './clearshot';
import { AXE_GRIP, AXE_LONG } from './axeblows';
import { defineMove, setBlast, shock } from './moves';
import { isTrying } from './newlook';
import { freshSnow } from './snowfield';
import { shatter } from './spells';
import { type Beat, flow, glide, type Stance } from './stance';

const TAU = Math.PI * 2;
const ICE = '#8fdcff';
const SNOW = '#f4faff';
const PALE = '#b9cfe4';
const DEAD = '#86bdec';

export const WK = {
  lift: 0.3, // both hands to it, and up
  drive: 0.95, // into the ground
  out: 1.05, // the frost runs out from it
  meets: 1.9, // and gets to them
  white: 2.5, // and there's nothing but snow
  eyes: 3.3, // somebody's there
  come: 3.7, // a lot of somebodies
  chief: 5.75, // the first of them's beside you
  look: 6.0,
  nod: 6.45,
  raise: 7.3, // all of them
  go: 8.15,
  past: 8.75, // through them
  hush: 10.5, // and gone
  haul: 11.1, // out of the ground with it
  grown: 12.35, // as big as it ever was
  swing: 12.55,
  land: 13.05,
  bow: 14.35,
  fade: 15.05,
  end: 16.3,
};
/** How far off the middle of them is, at the least; and how fast the dead come on. */
const OFF = 11.5;
const RUN = 13.5;
/** How long the great axe is. */
const GREAT = 27;

const EASY: Partial<Stance> = { drop: 0.04, r: [-0.3, -0.5, 0.55], rt: [0.1, 0.9, 0.35], l: [0.3, -0.7, 0.4], rf: [-0.34, 0, 0.1], lf: [0.34, 0, -0.1] };
const LIFTED: Partial<Stance> = { drop: 0.02, lean: -0.28, r: [-0.12, 0.92, 0.05], rt: [0, 0.7, -0.7], l: [0.12, 0.9, 0.1], rf: [-0.4, 0, -0.15], lf: [0.4, 0, 0.2], nod: -0.25 };
/** (Its head's in the ground before them, and they're down on it with both hands.) */
const DRIVEN: Partial<Stance> = { drop: 0.52, lean: 0.62, r: [-0.05, -0.35, 0.8], rt: [0.02, -0.66, 0.75], l: [0.02, -0.2, 0.75], rf: [-0.45, 0, -0.45], lf: [0.45, 0, 0.35], nod: 0.2 };
const HEARD: Partial<Stance> = { ...DRIVEN, nod: -0.25 };
const AWARE: Partial<Stance> = { ...DRIVEN, drop: 0.46, lean: 0.5, nod: -0.05, look: 0.35 };
/** Up, one hand still on it; and up at him. */
const RISEN: Partial<Stance> = { drop: 0.08, lean: 0.16, r: [-0.14, -0.62, 0.66], rt: [0.02, -0.72, 0.7], l: [0.44, -0.84, 0.06], rf: [-0.34, 0, -0.1], lf: [0.34, 0, 0.16], nod: 0.02 };
const LOOKED: Partial<Stance> = { ...RISEN, nod: -0.42, look: 0.95, twist: 0.12 };
const HAULED: Partial<Stance> = { drop: 0.5, lean: 0.3, twist: -0.6, r: [-0.45, -0.55, 0.25], rt: [-0.5, -0.45, -0.7], l: [0.0, -0.6, 0.5], rf: [-0.5, 0, -0.4], lf: [0.5, 0, 0.45], nod: -0.15 };
const HELD: Partial<Stance> = { drop: 0.03, lean: -0.32, r: [-0.14, 0.95, 0], rt: [0, 0.72, -0.68], l: [0.14, 0.93, 0.04], rf: [-0.44, 0, -0.2], lf: [0.44, 0, 0.3], nod: -0.35 };
const SWUNG: Partial<Stance> = { drop: 0.6, lean: 0.85, r: [-0.04, -0.4, 0.88], rt: [0.02, -0.3, 0.95], l: [0.04, -0.5, 0.78], rf: [-0.5, 0, -0.5], lf: [0.5, 0, 0.5], nod: -0.45 };
const AFTER: Partial<Stance> = { ...RISEN, r: [-0.4, -0.62, 0.42], rt: [0.2, -0.5, 0.8] };
const LAST: Partial<Stance> = { ...AFTER, nod: -0.2, look: 0.95 };
const BODY: Beat[] = [
  [0, EASY], [WK.lift, LIFTED], [WK.drive - 0.14, LIFTED], [WK.drive, DRIVEN], [WK.white + 0.4, DRIVEN], [WK.eyes + 0.1, HEARD], [WK.come + 0.9, HEARD], [WK.come + 1.3, AWARE], [WK.chief - 0.15, AWARE], [WK.look + 0.25, LOOKED],
  [WK.nod + 0.5, LOOKED], [WK.raise - 0.1, RISEN], [WK.hush, RISEN], [WK.haul - 0.1, RISEN], [WK.haul + 0.2, HAULED], [WK.haul + 0.55, HELD], [WK.swing, HELD], [WK.land - 0.12, { ...HELD, lean: 0.2, r: [-0.1, 0.5, 0.75], l: [0.1, 0.45, 0.7], rt: [0, 0.75, 0.65] }], [WK.land, SWUNG], [WK.land + 0.75, SWUNG],
  [WK.bow - 0.1, AFTER], [WK.bow + 0.15, LAST], [WK.fade + 0.7, LAST], [WK.end - 0.1, AFTER],
];
/** Foes: cold; something's coming; and as they were when it went through them. */
const COLD: Partial<Stance> = { drop: 0.14, lean: 0.24, r: [0.02, -0.38, 0.5], l: [-0.02, -0.34, 0.5], nod: 0.15 };
const SEEN: Partial<Stance> = { drop: 0.2, lean: -0.12, r: [-0.6, -0.1, 0.5], l: [0.6, 0, 0.5], rf: [-0.42, 0, -0.3], lf: [0.42, 0, 0.2], nod: -0.15 };
const CAUGHT: Partial<Stance>[] = [
  { drop: 0.26, lean: -0.2, twist: 0.3, r: [-0.55, 0.55, 0.5], l: [0.5, 0.4, 0.6], rf: [-0.44, 0, -0.35], lf: [0.44, 0, 0.3], nod: -0.2 },
  { drop: 0.1, lean: 0.3, twist: -0.4, r: [-0.8, 0.1, -0.3], l: [0.5, -0.2, 0.7], rf: [-0.3, 0, 0.5], lf: [0.36, 0.1, -0.55], nod: -0.1 },
  { drop: 0.45, lean: 0.15, r: [-0.3, 0.6, 0.6], l: [0.2, 0.7, 0.55], rf: [-0.5, 0, 0.2], lf: [0.5, 0, -0.3], nod: 0.25 },
];

function winterkeeps() {
  const { c, t, sim } = st;
  c.color = ICE;
  c.core = SNOW;
  const [sx, cz] = [Math.sin(c.yaw), Math.cos(c.yaw)];
  const f0 = c.victims[0];
  const far = f0 ? Math.hypot(f0.hx - c.px, f0.hz - c.pz) : 0;
  const D = Math.max(OFF, far);
  const back = f0 ? D - far : 0;
  /** From the caster: `d` on, and `e` to their left. */
  const X = (d: number, e = 0) => c.px + sx * d + cz * e;
  const Z = (d: number, e = 0) => c.pz + cz * d - sx * e;
  const G = (d: number, e = 0) => ground(X(d, e), Z(d, e));
  if (c.mem[0] === undefined) c.mem.push(ground(c.px, c.pz), G(D), 0);
  const [g0, gM] = c.mem;
  const [mx, mz] = [X(D), Z(D)];
  const n = Math.floor(t * 30);
  const tick = (hz: number) => Math.floor(t * hz) !== Math.floor((t - st.dt) * hz);

  // (Let go of long enough for them all to come down again; and then held, for goodbye.)
  slow(t > WK.land + 0.05 ? lerp(0.85, 0.03, seg(WK.land + 1, WK.land + 1.35)) : 0.02);
  if (t < WK.land) apart();
  if (t < WK.out || (t >= WK.white && t < WK.past) || t >= WK.bow - 0.35) aside();
  else showAll();
  stand(c.px, c.pz, c.yaw);
  if (on(0)) act('Idle', WK.end, true);
  const body = flow(t, BODY);
  // (The new ones have the arms to keep both hands on it; and have it lie out past their shoulder after, and not through that.)
  if (isTrying()) {
    body.both = glide(t, [[0, 0], [WK.lift, 1], [WK.chief - 0.15, 1], [WK.look + 0.25, 0], [WK.haul - 0.1, 0], [WK.haul + 0.2, 1], [WK.land + 0.75, 1], [WK.bow - 0.1, 0]])[0];
    body.grip = -0.32;
    const k = seg(WK.land + 0.75, WK.bow - 0.1);
    body.rt = [lerp(body.rt[0], 0.5, k), body.rt[1], body.rt[2]];
  }
  pose(body);
  const p = st.p;

  // --- The snow.
  if (on(WK.out)) {
    sim.snow = freshSnow(c.px, c.pz);
    sound('cast_whoosh', p.x, p.z, 120, 0.9);
  }
  const snow = sim.snow;
  if (snow && t >= WK.out) {
    const k = easeOut(seg(WK.out, WK.white));
    snow.reach = 3 + 86 * k;
    snow.deep = sm(seg(WK.out, WK.white + 0.3));
    if (sim.flood) sim.flood.deep = Math.min(sim.flood.deep, 1 - snow.deep);
    snow.fall = seg(WK.out, WK.white) * (1 - 0.72 * sm(seg(WK.hush - 0.2, WK.hush + 0.6))) * (1 - 0.4 * seg(WK.end - 1, WK.end));
    snow.heap = snow.deep;
    const gust = 11 * (1 - sm(seg(WK.eyes, WK.come))) + 9 * seg(WK.go - 0.1, WK.go + 0.3) * (1 - seg(WK.hush - 0.4, WK.hush)) + 1.2;
    snow.wind = [sx * gust + cz * 1.5 * Math.sin(t), cz * gust - sx * 1.5 * Math.sin(t)];
    snow.age = 0;
  }
  const whited = sm(seg(WK.out + 0.4, WK.white + 0.2));
  // (It comes across in sheets, behind you: whatever's back there comes out of that, and nothing else is to be seen.)
  if (t > WK.white - 0.5 && t < WK.hush - 0.4 && tick(t < WK.come + 0.5 ? 15 : 9)) for (let i = 0; i < 2; i++) {
    const [d, e] = [-15 - 5 * rnd(n, 61 + i), (rnd(n, 63 + i) - 0.5) * 40];
    card({ tile: 'smoke', smoke: true, x: X(d, e), y: g0 + 1.5 + 3.5 * rnd(n, 65 + i), z: Z(d, e), size: 13, grow: 1.4, life: 2.4, color: '#dde9f5', alpha: 0.75, vx: cz * 3, vz: -sx * 3, rot: rnd(n, 67 + i) * TAU, spin: 0.15 });
  }
  // (White all the while they're there; and then the cold blue of the evening after.)
  dark(t < WK.hush ? 0.74 * whited : 0.62 * (1 - 0.7 * sm(seg(WK.land, WK.land + 0.6)) - 0.3 * seg(WK.fade, WK.end)), t < WK.hush ? PALE : '#1d3f63');

  if (on(WK.lift - 0.2)) sound('swing_heavy', p.x, p.z, 80, 0.8);
  if (on(WK.drive)) {
    const [hx, hz] = [X(1.7), Z(1.7)];
    sound('slam', p.x, p.z, 120, 1);
    sound('cast_ice', p.x, p.z, 120, 1);
    sound('bell', p.x, p.z, 120, 0.5);
    impact(0.1);
    shake(1);
    punch(0.7);
    shock(hx, hz, 12, 0.5, 0, SNOW, 'puffRing');
    sparks(hx, ground(hx, hz) + 0.3, hz, 26, 8, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: ICE, gravity: 9, drag: 1 }, true);
    light(hx, g0 + 1, hz, 8, 20, 0.5, ICE);
  }
  // The frost, running out to them: points of it up on either side of its way, and round where they are.
  if (t >= WK.out && t < WK.eyes) {
    const run = lerp(2, D + 5, seg(WK.out, WK.meets + 0.15));
    for (let i = 0; i < 24; i++) {
      const road = i < 12;
      const a = (i / 12) * TAU + rnd(i, 4);
      const d = road ? 2.6 + (i * (D - 4)) / 12 : D + Math.cos(a) * (4.6 + 2 * rnd(i, 5));
      const e = road ? (i % 2 ? 1 : -1) * (0.9 + 1.1 * rnd(i, 6)) : Math.sin(a) * (4.6 + 2 * rnd(i, 5));
      const k = easeOut(Math.min(1, Math.max(0, (run - d) / 1.6))) * (1 - seg(WK.white, WK.eyes));
      if (k <= 0) continue;
      const s = propTo(16 + i, 'spire', X(d, e), G(d, e), Z(d, e), X(d + 2, e * 1.4), 0, Z(d + 2, e * 1.4), 0.45 + 0.35 * rnd(i, 7), 1);
      s.h = (road ? 1.4 : 2.6) * (0.6 + 0.7 * rnd(i, 8)) * k;
    }
    if (t < WK.meets && tick(24)) {
      card({ tile: 'smoke', smoke: true, x: X(run, rnd(n, 9) * 2 - 1), y: G(run) + 0.4, z: Z(run, rnd(n, 9) * 2 - 1), size: 1.6, grow: 2, life: 0.7, color: SNOW, alpha: 0.5, vy: 0.8 });
      sparks(X(run), G(run) + 0.3, Z(run), 6, 5, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: ICE, gravity: 8, drag: 1 });
      shake(0.2);
    }
  }
  if (on(WK.meets)) {
    sound('cast_ice', mx, mz, 120, 1);
    each((v) => chip(v, 0.05));
    shock(mx, mz, 16, 0.6, 0, SNOW, 'puffRing');
  }

  // --- The dead. The chief, to the left of you; four more near enough to know; and all the rest.
  const steps = (WK.chief - WK.come) * 1.55;
  const marched = steps * Math.min(1, seg(WK.come, WK.chief));
  const gone = seg(WK.fade, WK.fade + 0.75);
  if (t >= WK.eyes && gone < 1) {
    const k = sm(seg(WK.eyes, WK.chief));
    const d = lerp(-5.6, 0.1, seg(WK.eyes + 0.3, WK.chief));
    const e = lerp(2.9, 2.05, k);
    const walks = t > WK.eyes + 0.3 && t < WK.chief;
    const q = prop(0, 'clansman', X(d, e), G(d, e), Z(d, e), 3.35, 0.97 * seg(WK.eyes, WK.eyes + 0.7) * (1 - gone), DEAD);
    const turn = 0.75 * sm(seg(WK.look - 0.2, WK.look + 0.2)) * (1 - sm(seg(WK.raise - 0.35, WK.raise - 0.1))) + 0.75 * sm(seg(WK.bow - 0.15, WK.bow + 0.15));
    [q.nx, q.nz] = [Math.sin(c.yaw - turn), Math.cos(c.yaw - turn)];
    q.k = d + 6;
    q.m = walks ? 1 : 0;
    // (On his shoulder; his foot of it on the ground; up; and down again with yours.)
    q.h = glide(t, [[WK.chief, 0], [WK.look, 1], [WK.raise - 0.05, 1], [WK.raise + 0.2, 2], [WK.go + 0.4, 2], [WK.go + 1, 1], [WK.haul, 1], [WK.haul + 0.55, 2], [WK.swing, 2], [WK.swing + 0.1, 3], [WK.land, 4], [WK.land + 0.75, 4], [WK.bow - 0.2, 1]])[0];
    q.ty = sm(seg(WK.nod, WK.nod + 0.22)) * (1 - sm(seg(WK.nod + 0.45, WK.nod + 0.7))) + sm(seg(WK.bow + 0.2, WK.bow + 0.4)) * (1 - 0.6 * sm(seg(WK.fade, WK.fade + 0.4)));
    if (gone > 0 && tick(30)) for (let i = 0; i < 4; i++) sparks(X(d, e) + (rnd(n, i) - 0.5) * 1.4, G(d, e) + 3.2 * rnd(n, i + 9), Z(d, e) + (rnd(n, i + 5) - 0.5) * 1.4, 2, 1, { life: 1.1, size: 0.2, color: '#ffffff', fadeTo: ICE, gravity: -0.8, drag: 0.8, vx: sx * 2, vz: cz * 2 });
  }
  const ran = Math.max(0, t - WK.go) * RUN * easeOut(seg(WK.go, WK.go + 0.35));
  const until = D + 13;
  if (t >= WK.come && t < WK.hush + 0.2) {
    const front: [number, number][] = [[-2.3, -2.7], [-2.9, 4.9], [-3.4, -5.8], [-4.4, 7.6]];
    front.forEach(([d0, e], i) => {
      const d = d0 - steps + marched + ran * (1 + 0.04 * i);
      const see = seg(WK.come + 0.15 * i, WK.come + 0.6 + 0.15 * i) * Math.min(1, Math.max(0, (until - d) / 4));
      if (see <= 0) return;
      const q = prop(1 + i, 'clansman', X(d, e), G(d, e), Z(d, e), 2.45 + 0.1 * rnd(i, 3), 0.94 * see, DEAD);
      [q.nx, q.nz] = [sx, cz];
      q.k = t < WK.go ? marched : ran;
      q.m = t < WK.come || (t >= WK.chief && t < WK.go) ? 0 : t < WK.go ? 1 : 2;
      // (Through whoever's there, as they come to them.)
      const at = Math.min(1, Math.max(0, (d - (D - 3.4)) / 2.4));
      q.h = t < WK.go ? glide(t, [[WK.raise + 0.05 * i, 0], [WK.raise + 0.25 + 0.05 * i, 2]])[0] : 2 + Math.min(1, ran / 4) + at;
    });
    const r = prop(5, 'clanranks', X(-5.4 - steps), 0, Z(-5.4 - steps), 2.15, 0.9, DEAD);
    [r.nx, r.nz] = [sx, cz];
    r.m = t >= WK.go ? 3 : t >= WK.raise + 0.12 ? 2 : t < WK.chief ? 1 : 0;
    // (On the run, from as far as they'd come.)
    r.k = marched + ran;
    r.h = Math.max(0.001, easeOut(seg(WK.come, WK.come + 1.5)));
    r.ty = seg(WK.come - 0.1, WK.come + 0.2);
    r.tx = until + 5.4 + steps;
    if (t < WK.chief && marched > 0 && Math.floor(marched / 0.8) !== Math.floor((marched - 1.55 * st.dt) / 0.8)) {
      // (All of them, on the one foot.)
      sound('slam', X(-4), Z(-4), 120, 0.35 + 0.3 * seg(WK.come, WK.chief));
      shake(0.14 + 0.16 * seg(WK.come, WK.chief));
    }
  }
  if (on(WK.eyes)) sound('gather', p.x, p.z, 120, 0.6);
  if (on(WK.raise)) {
    sound('clang_big', p.x, p.z, 120, 0.7);
    sound('charge', p.x, p.z, 120, 0.7);
    shake(0.4);
  }
  if (on(WK.go)) {
    sound('rumble', p.x, p.z, 160, 1);
    sound('dive', p.x, p.z, 160, 0.9);
    punch(0.7);
    lines(0.7);
  }
  if (t > WK.go && t < WK.hush - 0.2 && tick(20)) {
    shake(0.32);
    const [d, e] = [ran - 3 - 4 * rnd(n, 21), (rnd(n, 22) - 0.5) * 16];
    if (d < until) card({ tile: 'smoke', smoke: true, x: X(d, e), y: G(d, e) + 0.6, z: Z(d, e), size: 2.4, grow: 2.2, life: 0.9, color: SNOW, alpha: 0.55, vx: sx * 5, vz: cz * 5, vy: 1 });
  }

  // --- Whoever they're after.
  each((v: CutVictim, i) => {
    v.u.flash = Math.min(v.u.flash, 0.03);
    if (on(0)) actOn(v, 'Idle', WK.end, true);
    const [dx, dz] = [v.hx - c.px, v.hz - c.pz];
    const d = dx * sx + dz * cz + back * sm(seg(WK.meets - 0.3, WK.meets + 0.35));
    const e = dx * cz - dz * sx;
    const [x, z] = [X(d, e), Z(d, e)];
    const at = WK.go + Math.max(0.35, (d + 4.4) / RUN) + 0.1 + 0.05 * rnd(i, 31);
    if (t < WK.land) {
      if (v.big) seize(v, x, ground(x, z), z);
      else hold(v, x, ground(x, z), z);
      v.u.yaw = c.yaw + Math.PI;
      v.iced = t >= at;
      const late = 0.3 * rnd(i, 30);
      const to = CAUGHT[(v.u.uid + i) % CAUGHT.length];
      v.stance = t >= at ? { ...flow(1, [[0, to]]) } : flow(t, [[0, {}], [WK.meets, {}], [WK.meets + 0.2, COLD], [WK.come + late, COLD], [WK.come + 0.5 + late, SEEN], [at - 0.12, SEEN], [at, to]]);
      if (on(at)) {
        chip(v, 0.12);
        const y = v.u.y + 1.1 * v.u.def.scale;
        card({ tile: 'spikes', x, y, z, size: 2.2 * v.u.def.scale, grow: 2, life: 0.25, color: SNOW, hot: 1, rot: rnd(i) * TAU });
        sparks(x, y, z, 14, 6, { life: 0.7, size: 0.24, color: '#ffffff', fadeTo: ICE, gravity: 8, drag: 1, vx: sx * 5, vz: cz * 5 });
        sound('cast_ice', x, z, 120, 0.8);
        sound('hit_heavy', x, z, 120, 0.6);
        shake(0.4);
      }
      return;
    }
    if (on(WK.land)) {
      v.iced = false;
      v.stance = null;
      finish(v, 0.75);
      const y = v.u.y + 1.1 * v.u.def.scale;
      shatter(x, y, z, 2 * v.u.def.scale);
      // (There's nothing left of whoever that was the end of: they were ice.)
      if (v.u.state === 'dead' && !v.big) v.u.kept = -1;
      else fling(v, X(D - 8), Z(D - 8), 9 + 3 * rnd(i, 40), 8 + 3 * rnd(i, 41));
    }
  });

  // --- Its own size.
  if (on(WK.haul)) {
    sound('swing_heavy', p.x, p.z, 120, 1);
    sound('cast_ice', p.x, p.z, 120, 0.8);
    sparks(X(1.6), g0 + 0.3, Z(1.6), 20, 6, { life: 0.7, size: 0.22, color: '#ffffff', fadeTo: ICE, gravity: 9, drag: 1 });
    shake(0.35);
  }
  if (t > WK.haul + 0.35 && t < WK.end) {
    const grows = sm(seg(WK.haul + 0.4, WK.grown));
    // (Round from over behind you, up over the top, and down on the middle of them.)
    const a = t < WK.swing ? lerp(1.92, 2.1, sm(seg(WK.grown - 0.2, WK.swing))) : lerp(2.1, 0.07, easeIn(seg(WK.swing, WK.land)));
    const melts = seg(WK.land + 0.5, WK.land + 1.2);
    const foot = { d: D + 1.5 - GREAT * 0.8, y: Math.max(g0, gM) + (t < WK.land ? 2.6 : 1.1) };
    if (melts < 1) {
      const [ux, uy] = [Math.cos(a), Math.sin(a)];
      const q = propTo(6, 'iceaxe', X(foot.d), foot.y, Z(foot.d), X(foot.d + ux * GREAT), foot.y + uy * GREAT, Z(foot.d + ux * GREAT), GREAT, 1 - melts, ICE);
      // (Its edge goes first: square to its length, the way it's falling.)
      [q.nx, q.ny, q.nz] = [sx * uy, -ux, cz * uy];
      q.h = grows;
      const h = GREAT * ((AXE_GRIP + 1.2) / AXE_LONG);
      const [hx, hy, hz] = [X(foot.d + ux * h), foot.y + uy * h, Z(foot.d + ux * h)];
      if (t < WK.grown && tick(20)) for (let i = 0; i < 3; i++) {
        const [b, u, r] = [rnd(n * 3 + i, 50) * TAU, rnd(n * 3 + i, 51) * 2 - 1, 8];
        card({ tile: 'light', x: hx + Math.sin(b) * r, y: hy + u * r, z: hz + Math.cos(b) * r, size: 0.8, life: 0.35, hot: 0.8, color: SNOW, vx: (-Math.sin(b) * r) / 0.35, vy: (-u * r) / 0.35, vz: (-Math.cos(b) * r) / 0.35, even: true });
      }
      if (t > WK.swing && t < WK.land && tick(30)) {
        sparks(hx, hy, hz, 8, 5, { life: 0.7, size: 0.4, color: '#ffffff', fadeTo: ICE, gravity: 4, drag: 1 });
        lines(0.5);
      }
      if (melts > 0 && tick(24)) sparks(X(foot.d + ux * GREAT * rnd(n, 52)), foot.y + 1.5, Z(foot.d + ux * GREAT * rnd(n, 52)), 10, 4, { life: 1, size: 0.34, color: '#ffffff', fadeTo: ICE, gravity: 3, drag: 1 });
    }
  }
  if (on(WK.haul + 0.45)) sound('gather', p.x, p.z, 140, 0.9);
  if (on(WK.grown)) {
    sound('shimmer', p.x, p.z, 140, 1);
    shake(0.5);
    flash(0.12);
  }
  if (on(WK.swing)) sound('dive', mx, mz, 180, 1);
  if (on(WK.land)) {
    frame(0.05, '#eafcff');
    impact(0.16);
    flash(0.5);
    shake(1.8);
    punch(1);
    lines(1);
    for (const s of ['finisher', 'explosion', 'slam', 'cast_ice', 'clang_big']) sound(s, mx, mz, 200, 1);
    crush(mx, mz, 7);
    crater(mx, mz, 8);
    shock(mx, mz, 38, 0.8, 0, SNOW, 'shock');
    shock(mx, mz, 26, 0.6, 0.06, ICE, 'puffRing');
    light(mx, gM + 3, mz, 14, 46, 0.9, ICE);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      sparks(mx + Math.sin(a) * 2, gM + 1, mz + Math.cos(a) * 2, 7, 15, { life: 1.3, size: 0.4, color: '#ffffff', fadeTo: ICE, gravity: 13, drag: 0.5 });
      card({ tile: 'smoke', smoke: true, x: mx + Math.sin(a) * 4, y: gM + 1.4, z: mz + Math.cos(a) * 4, size: 5, grow: 2.2, life: 1.6, color: SNOW, alpha: 0.7, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, vy: 1.5, rot: a, spin: 0.3 });
    }
    // (And the ones it had kept already.)
    for (const u of sim.units) if (u.state === 'dead' && (u.kept ?? 0) > 0) {
      u.kept = -1;
      shatter(u.x, u.y + 1.1 * u.def.scale, u.z, 1.8 * u.def.scale);
    }
  }
  if (t >= WK.land && t < WK.land + 3.2) for (let i = 0; i < 4; i++) {
    const q = prop(10 + i, 'snowburst', X(D + 1 - i * 3.4, i % 2 ? 1.5 : -1.5), G(D + 1 - i * 3.4), Z(D + 1 - i * 3.4, i % 2 ? 1.5 : -1.5), 7 - i, 1, SNOW);
    [q.h, q.k, q.m] = [t - WK.land, 1 - 0.15 * i, i];
  }
  if (on(WK.fade)) sound('cast_whoosh', p.x, p.z, 120, 0.5);

  // --- The lens.
  if (t < WK.out) {
    // Up it goes; and in.
    const k = sm(seg(0, WK.drive));
    shot(0, k, (q, s) => see(X(4.6 - 0.5 * q, s * (2.3 - 0.4 * q)), g0 + 1 - 0.2 * q, Z(4.6 - 0.5 * q, s * (2.3 - 0.4 * q)), X(0.4), g0 + 1.75 - 0.5 * q, Z(0.4), 6, 0.03));
    key(2.6, '#e8f4ff', 9);
  } else if (t < WK.white) {
    // Along the ground after it.
    const k = sm(seg(WK.out, WK.white));
    shot(1, k, (q, s) => see(X(lerp(-1.6, D - 7.6, q), s * lerp(2.4, 3.4, q)), g0 + lerp(1.3, 1.5, q), Z(lerp(-1.6, D - 7.6, q), s * lerp(2.4, 3.4, q)), X(D), lerp(g0, gM, q) + 1.1, Z(D), 8, 0.02));
    key(2.4, '#e8f4ff', 20);
  } else if (t < WK.chief - 0.35) {
    // Nobody else in the world. And then there's somebody behind them.
    const k = sm(seg(WK.white, WK.chief - 0.35));
    camAt(X(3.7 + 0.9 * k, -1.25 + 0.5 * k), g0 + 1.05 + 0.55 * k, Z(3.7 + 0.9 * k, -1.25 + 0.5 * k), X(-1.6, 0.35 + 0.4 * k), g0 + 1.2 + 0.4 * k, Z(-1.6, 0.35 + 0.4 * k), 2 + 6 * k, 0.03 * (1 - k));
    key(1.8, '#e8f4ff', 7);
  } else if (t < WK.raise - 0.1) {
    // The two of them.
    const k = sm(seg(WK.chief - 0.35, WK.raise));
    camAt(X(3.5 - 0.3 * k, -0.7), g0 + 1.25, Z(3.5 - 0.3 * k, -0.7), X(0, 1.02), g0 + 1.95, Z(0, 1.02), 2, -0.03);
    key(2, '#e8f4ff', 8);
  } else if (t < WK.past + 0.1) {
    // All of them; and past the lens.
    const k = sm(seg(WK.raise - 0.1, WK.go));
    camAt(X(6 + 0.6 * k, 0.5), g0 + 1.15, Z(6 + 0.6 * k, 0.5), X(-2, 0.9), g0 + 2 + 0.2 * k, Z(-2, 0.9), 14, 0.02);
    key(2.2, '#e8f4ff', 14);
  } else if (t < WK.hush) {
    // Through them.
    const k = seg(WK.past + 0.1, WK.hush);
    shot(4, k, (q, s) => see(X(D + 6.4 - 1.4 * q, s * (7.8 - 0.8 * q)), gM + 1.7, Z(D + 6.4 - 1.4 * q, s * (7.8 - 0.8 * q)), X(D - 1.6), gM + 1.3, Z(D - 1.6), 8, 0.05 * (1 - q)));
    key(2.8, '#e8f4ff', 18);
  } else if (t < WK.haul + 0.35) {
    // Nobody. Just them, stood in it; and you, a way off.
    const k = sm(seg(WK.hush, WK.haul + 0.35));
    shot(5, k, (q, s) => see(X(D + 5.6 - 0.5 * q, s * (3.1 - 0.5 * q)), gM + 1.5, Z(D + 5.6 - 0.5 * q, s * (3.1 - 0.5 * q)), X(1), lerp(gM, g0, 0.7) + 1.35, Z(1), -4, 0));
    key(2.4, '#e8f4ff', 14);
  } else if (t < WK.swing) {
    // It comes together over them, behind.
    const k = sm(seg(WK.haul + 0.35, WK.swing));
    shot(6, k, (q, s) => see(X(-6 - 1 * q, s * (11 + 5 * q)), g0 + 0.7, Z(-6 - 1 * q, s * (11 + 5 * q)), X(-2.5 - 4 * q), g0 + lerp(2.4, 9.5, q), Z(-2.5 - 4 * q), 30, 0.05 * (1 - q)));
    key(3.4, '#cfe8ff', 26);
  } else if (t < WK.bow - 0.35) {
    // From far enough off to see it all come down.
    const k = sm(seg(WK.land, WK.bow - 0.35));
    shot(7, k, (q, s) => see(X(D * 0.42 - 1.5 * q, s * (23 + 1.5 * q)), Math.max(g0, gM) + 2.6, Z(D * 0.42 - 1.5 * q, s * (23 + 1.5 * q)), X(D * 0.42), Math.max(g0, gM) + lerp(9, 3.2, sm(seg(WK.swing + 0.1, WK.land + 0.1))), Z(D * 0.42), 20, 0.02, 2.5));
    key(2.4, '#e8f4ff', 30);
  } else {
    // And him, before he goes.
    const k = sm(seg(WK.bow - 0.35, WK.end));
    camAt(X(3.9 + 0.8 * k, -0.9), g0 + 1.3, Z(3.9 + 0.8 * k, -0.9), X(0, 1.02 - 0.75 * sm(seg(WK.fade + 0.4, WK.end))), g0 + 1.8 - 0.3 * k, Z(0, 1.02 - 0.75 * sm(seg(WK.fade + 0.4, WK.end))), 2, 0.02);
    key(2.2, '#e8f4ff', 9);
  }
}
defineMove('winterkeeps', 'Winter Keeps Its Own', winterkeeps, WK.end, 20, 8, 34);
setBlast('winterkeeps', 23);
