/* Stormwaltz: Eye of the Storm coming in on Dancing Tempest (see duets.ts). The wind's in three-time. (moves8.ts has the flower; props36.ts the
   room.) */
import { act, actOn, apart, aside, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, tap, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG, stage, THROWN } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const JADE = '#2fd79a';
const MIST = '#e6fff4';
const PINK = '#ff8fbd';
const NIGHT = '#0b1626';

const SW = {
  open: 0.55, // the flower lets go
  room: 1.35, // and there's a room
  bow: 1.6,
  one: 2.0, // two, three
  ask: 4.1, // may I
  take: 4.75,
  fast: 6.5,
  stop: 8.05, // and stop
  shut: 8.5, // two fans
  blow: 8.62,
  thanks: 10.45,
  end: 11.9,
};
const ROOM = 14.5;
/** Where the caster's left standing, off the line a little; and where they take their bow, clear of what the storm's dug up. */
const MID = -4.6;
const OFF = -3;
const OUT = -10;

// (A fan's as long as an arm, and opens nearly flat: wherever a hand is, its fan's pointed out from there, away from the face and whatever hat's
// over it. Left to lie as the wrist does, it went through both.)
const SPUN: Partial<Stance> = { r: [-0.92, 0.25, 0.1], l: [0.92, 0.1, -0.1], rt: [-0.95, 0.2, 0], lt: [0.95, 0.1, 0], rf: [-0.08, -0.98, 0.05], lf: [0.45, -0.45, 0.35], hang: 1 };
const WELCOME: Partial<Stance> = { drop: 0.1, lean: -0.1, r: [-0.88, 0.22, 0.3], l: [0.88, 0.22, 0.3], rt: [-0.95, 0.25, 0.15], lt: [0.95, 0.25, 0.15], rf: [-0.3, 0, 0.15], lf: [0.3, 0, -0.15], nod: -0.15 };
const LEADS_R: Partial<Stance> = { drop: 0.1, lean: 0.05, tip: 0.1, r: [-0.85, 0.5, 0.25], l: [0.6, 0, 0.6], rt: [-0.9, 0.4, 0.1], lt: [0.9, 0.05, 0.4], rf: [-0.3, 0, 0.15], lf: [0.3, 0, -0.1], nod: -0.05 };
const LEADS_L: Partial<Stance> = { ...LEADS_R, tip: -0.1, r: [-0.6, 0, 0.6], l: [0.85, 0.5, 0.25], rt: [-0.9, 0.05, 0.4], lt: [0.9, 0.4, 0.1] };
const LEADS_D: Partial<Stance> = { ...LEADS_R, tip: 0, drop: 0.2, r: [-0.5, -0.25, 0.7], l: [0.5, -0.25, 0.7], rt: [-0.85, -0.1, 0.5], lt: [0.85, -0.1, 0.5], nod: 0.12 };
const ASKS: Partial<Stance> = { drop: 0.3, lean: 0.6, r: [-0.75, 0.1, -0.3], l: [0.2, -0.2, 0.85], rt: [-0.9, 0, -0.4], lt: [0.35, -0.15, 0.9], rf: [-0.2, 0, -0.5], lf: [0.2, 0, 0.35], nod: -0.1 };
const HOLDS: Partial<Stance> = { drop: 0.02, lean: -0.12, r: [-0.85, 0.4, 0.35], l: [0.5, 0.4, 0.75], rt: [-0.95, 0.2, 0.2], lt: [0.7, 0.25, 0.65], rf: [-0.3, 0, 0.25], lf: [0.3, 0.12, -0.35], nod: -0.3 };
const STOPPED: Partial<Stance> = { drop: 0.25, lean: -0.1, twist: 0.35, r: [-0.88, 0.5, 0.05], l: [0.85, -0.3, 0.3], rt: [-0.9, 0.42, 0], lt: [0.92, -0.35, 0.15], rf: [-0.35, 0, 0.4], lf: [0.4, 0, -0.5], nod: -0.1, look: -0.2 };
/** The one brought down flat on the other, out in front and well under the chin. */
const SNAPS: Partial<Stance> = { drop: 0.4, lean: 0.22, r: [0.16, -0.42, 0.74], l: [-0.16, -0.36, 0.74], rt: [-0.2, -0.5, 0.84], lt: [0.2, -0.45, 0.86], rk: [1, 0, 0], lk: [1, 0, 0], rf: [-0.35, 0, 0.35], lf: [0.4, 0, -0.45], nod: 0.02 };
/** Down, one foot behind; the arms go out and back, and the face stays up to be seen. */
const THANKS: Partial<Stance> = { drop: 0.42, lean: 0.4, r: [-0.88, -0.08, -0.15], l: [0.88, -0.08, -0.15], rt: [-0.97, 0.05, -0.2], lt: [0.97, 0.05, -0.2], rf: [-0.1, 0, -0.55], lf: [0.18, 0, 0.25], nod: -0.12 };
/** Two of them, a hand on a shoulder and the other hand out: who leads, and who doesn't. */
const HAND_A: Partial<Stance> = { drop: 0.05, lean: -0.05, r: [-0.75, 0.3, 0.45], l: [0.2, 0.05, 0.7], rf: [-0.28, 0, 0.3], lf: [0.28, 0, -0.25], nod: -0.1 };
const HAND_B: Partial<Stance> = { drop: 0.05, lean: -0.1, r: [-0.15, 0.2, 0.68], l: [0.75, 0.3, 0.45], rf: [-0.28, 0, -0.25], lf: [0.28, 0, 0.3], nod: -0.25, look: 0.35 };

/**
 * Stormwaltz. The flower opens out, and out, till it's a floor; what's blowing round it stands up into walls, with windows in them, and a
 * gallery. They come down on it lightly, in twos. One, two, three. They don't seem able to help it. The caster beats time with the fans,
 * and goes to the biggest of them, and bows; and off they go. One two three. The walls are going round now, onetwothree,
 * nobody's feet are on the floor. And stop. Two fans shut; and so does the room: all of it, and all that was going round in it, wound up
 * into one storm as tall as the sky, with everybody who'd danced.
 */
function stormwaltz() {
  const { c, t, PX, PZ, g0, eye, n, tick } = stage();
  c.color = JADE;
  c.core = MIST;
  if (c.mem[1] === undefined) {
    let y = g0;
    for (let i = 0; i < 24; i++) {
      const [a, r] = [i * 2.4, ROOM * Math.sqrt((i + 1) / 24)];
      y = Math.max(y, ground(c.ax + Math.sin(a) * r, c.az + Math.cos(a) * r));
    }
    c.mem[1] = Math.min(y, g0 + 3.4) + 0.35;
  }
  const floor = c.mem[1];
  dark(t < SW.blow ? 0.82 : 0.82 * (1 - sm(seg(SW.blow + 0.1, SW.thanks))), NIGHT);
  if (t < SW.end - 0.3) apart();
  // (The last of it's the caster's: nobody at their shoulder with an axe as big as they are.)
  const bows = t >= SW.thanks - 0.4;
  if (bows) aside();
  else showAll();
  slow(t < SW.blow ? 0.03 : 0.8);
  if (on(0)) act('Idle', SW.end, true);

  // ---- The time: how many beats gone; slowly at first.
  const beatsAt = (at: number) => {
    const u = Math.max(0, Math.min(at, SW.stop) - SW.one);
    const v = Math.max(0, Math.min(at, SW.stop) - SW.take);
    return u / 0.31 + 0.5 * v * v * 0.95;
  };
  const beat = beatsAt(t);
  const b1 = beat % 1;
  const three = Math.floor(beat) % 3;
  const wild = sm(seg(SW.fast, SW.stop - 0.2));
  if (t > SW.one && t < SW.stop && (Math.floor(beat) !== Math.floor(beatsAt(t - st.dt)) || on(SW.one))) {
    sound(three ? 'tap' : 'drum', c.ax, c.az, 160, three ? 0.55 : 0.7);
    if (!three) {
      sound('shimmer', c.ax, c.az, 160, 0.35);
      shake(0.15 + 0.4 * wild);
      if (t > SW.take) sound('swing', c.ax, c.az, 160, 0.4 + 0.3 * wild);
    }
  }

  // ---- The flower; and the room it turns into.
  if (t < SW.open + 0.35) {
    const k = sm(seg(0, SW.open + 0.35));
    const f = prop(0, 'bloom', c.ax, lerp(g0 + 5.2, floor + 0.3, k), c.az, lerp(8.5, ROOM, k), 1 - seg(SW.open, SW.open + 0.35), JADE);
    Object.assign(f, { k: 1, h: 6, m: 0, nx: c.yaw + t * 1.4, nz: 0.42 });
  }
  const up1 = easeOut(seg(SW.open, SW.room + 0.25));
  const fall1 = easeIn(seg(SW.blow - 0.1, SW.blow + 0.05));
  const turned = 0.018 * t + 0.02 * Math.max(0, t - SW.take) + 0.14 * wild * Math.max(0, t - SW.fast);
  if (t > SW.open - 0.05 && t < SW.blow + 0.05) {
    const w = prop(1, 'ballroom', c.ax, floor, c.az, ROOM * lerp(1, 0.16, fall1), seg(SW.open - 0.05, SW.open + 0.35), JADE);
    Object.assign(w, { h: Math.max(0.3, 27 * up1), m: turned, k: Math.max(1 - sm(seg(SW.open + 0.3, SW.room + 0.3)), wild), nx: three || t < SW.one || t > SW.stop ? 0 : 1 - b1, ny: 0 });
  }
  if (on(SW.open)) {
    sound('cast_wind', c.ax, c.az, 200, 1);
    sound('unfurl', c.ax, c.az, 200, 1);
    crush(c.ax, c.az, ROOM * 0.8);
    shake(0.6);
  }
  if (on(SW.room)) {
    sound('bell', c.ax, c.az, 200, 0.6);
    sound('shimmer', c.ax, c.az, 200, 1);
    punch(0.4);
  }
  // Lights, hung in the air round it; blossom going by.
  if (t > SW.room && t < SW.blow) {
    if (tick(15)) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + turned * TAU;
      card({ tile: 'light', x: c.ax + Math.sin(a) * ROOM * 0.9, y: floor + 5.6 + 0.3 * Math.sin(t * 2 + i), z: c.az + Math.cos(a) * ROOM * 0.9, size: 1.5 + (three ? 0 : 0.7 * (1 - b1)), life: 0.09, color: i % 3 ? '#ffe9b8' : PINK, hot: 0.8, even: true });
    }
    if (tick(10)) light(c.ax, floor + 6, c.az, 5, 24, 0.14, '#fff0d4');
    if (tick(20)) {
      const a = rnd(n, 1) * TAU;
      const r = ROOM * (0.3 + 0.6 * rnd(n, 2));
      const s = 3 + 14 * wild;
      card({ tile: 'puff', body: 1, stretch: 1.8, x: c.ax + Math.sin(a) * r, y: floor + 1 + 7 * rnd(n, 3), z: c.az + Math.cos(a) * r, size: 0.24, life: 1.2, vx: Math.cos(a) * s, vz: -Math.sin(a) * s, vy: -0.8 + 3 * wild, rot: rnd(n, 4) * TAU, spin: 3, color: n % 2 ? PINK : '#ffd3e2', hot: 0 });
    }
  }

  // ---- Who they'll ask: the biggest there is.
  const them = c.victims.find((v) => v.big) ?? c.victims[0];
  const size = them?.u.def.scale ?? 1;
  const apart1 = 1.05 + 0.75 * size;
  const spin1 = beatsAt(t) - beatsAt(SW.take);
  const circle = t < SW.take ? 0 : (spin1 / 3) * 0.62 * TAU;
  const travel = t < SW.take ? 0 : (spin1 / 3) * 0.2 * TAU;
  const pairR = 4.2 * sm(seg(SW.take, SW.take + 0.9)) * (1 - 0.5 * wild) * (1 - sm(seg(SW.stop - 0.3, SW.stop)));
  // (The two of them, about the middle of the two of them: a = where; it turns, and goes round.)
  const pair = { x: c.ax + Math.sin(c.yaw + Math.PI + travel) * pairR, z: c.az + Math.cos(c.yaw + Math.PI + travel) * pairR };
  const facing = c.yaw + circle;

  // ---- The caster.
  const line: Beat[] = [[0, SPUN], [SW.open + 0.25, SPUN], [SW.room - 0.1, WELCOME], [SW.bow - 0.1, WELCOME], [SW.one - 0.12, WELCOME]];
  for (let i = 0; i < 7; i++) line.push([SW.one + i * 0.31, [LEADS_D, LEADS_R, LEADS_L][i % 3]]);
  line.push([SW.ask + 0.12, ASKS], [SW.take - 0.18, ASKS], [SW.take, HOLDS], [SW.stop - 0.05, HOLDS], [SW.stop + 0.12, STOPPED], [SW.shut - 0.1, STOPPED], [SW.shut, SNAPS], [SW.blow + 0.45, SNAPS], [SW.thanks - 0.35, WELCOME], [SW.thanks, THANKS], [SW.thanks + 0.65, THANKS], [SW.end, WELCOME]);
  const s0 = flow(t, line);
  const dancing = t > SW.take && t < SW.stop;
  pose(dancing ? { ...s0, drop: s0.drop + (three ? 0 : 0.18 * (1 - b1)), tip: 0.12 * Math.sin((beat / 3) * TAU) } : s0);
  // (In the middle of it; then to them; then round with them; and back in the middle, alone.)
  const HOME = -5.2;
  const with1 = { x: pair.x - (Math.sin(facing) * apart1) / 2, z: pair.z - (Math.cos(facing) * apart1) / 2 };
  const own1 = { x: PX(t < SW.room ? 0 : lerp(0, HOME, sm(seg(SW.room - 0.1, SW.one)))), z: PZ(t < SW.room ? 0 : lerp(0, HOME, sm(seg(SW.room - 0.1, SW.one)))) };
  const to = sm(seg(SW.ask - 0.35, SW.ask)) * (1 - sm(seg(SW.stop - 0.2, SW.stop + 0.1)));
  // (Moved while there's nothing to be seen for the light, and not with the lens on them.)
  const left = t < SW.blow + 0.03 ? MID : OUT;
  const mid = { x: PX(left, OFF), z: PZ(left, OFF) };
  const [x0, z0] = t < SW.stop - 0.25 ? [lerp(own1.x, with1.x, to), lerp(own1.z, with1.z, to)] : [lerp(mid.x, with1.x, to), lerp(mid.z, with1.z, to)];
  const spun = t < SW.room ? 9 * (1 - seg(0, SW.room)) ** 2 : 0;
  const out = t > SW.blow + 0.3 ? (Math.PI - 0.38) * sm(seg(SW.blow + 0.5, SW.blow + 0.95)) : 0;
  const lifted = lerp(5.2 + g0 - floor, 0, sm(seg(0, SW.room))) + 1.7 * wild * (1 - sm(seg(SW.stop - 0.15, SW.stop + 0.1)));
  const under = t < SW.blow ? floor : lerp(floor, ground(x0, z0), sm(seg(SW.blow + 0.1, SW.blow + 0.7)));
  stand(x0, z0, (dancing ? facing : c.yaw) + spun + out, Math.max(0, under + lifted - ground(x0, z0)));
  const p = st.p;

  // ---- The company: two and two, going round.
  const rest = c.victims.filter((v) => v !== them);
  const pairs = Math.max(1, Math.ceil(rest.length / 2));
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', SW.end, true);
    if (t >= SW.blow) {
      fell(v, SW.blow, 6, 1);
      return;
    }
    const airy = 1 - sm(seg(0.1, SW.room));
    // Where the flower had them.
    const a0 = i * 2.4 + t * 1.2;
    const petal = { x: c.ax + Math.sin(a0) * 7.6, z: c.az + Math.cos(a0) * 7.6, y: g0 + 4.6 };
    let to1: { x: number; z: number; y: number; yaw: number };
    let stance: Stance;
    if (v === them) {
      const wait = { x: PX(3.4, 1), z: PZ(3.4, 1) };
      const w1 = { x: pair.x + (Math.sin(facing) * apart1) / 2, z: pair.z + (Math.cos(facing) * apart1) / 2 };
      const k = sm(seg(SW.ask - 0.2, SW.take));
      to1 = { x: lerp(wait.x, w1.x, k), z: lerp(wait.z, w1.z, k), y: floor + 1.7 * wild, yaw: facing + Math.PI };
      stance = flow(t, [[0, HUNG], [SW.room, THROWN], [SW.room + 0.3, { drop: 0.1 }], [SW.one, { drop: 0.05, look: 0.5 }], [SW.one + 0.9, { drop: 0.05, look: -0.5 }], [SW.ask - 0.1, { drop: 0.05, nod: 0.3, look: 0 }], [SW.ask + 0.15, { drop: 0.05, nod: 0.45, lean: -0.12, r: [-0.3, 0, 0.6], l: [0.3, 0, 0.6] }], [SW.take - 0.1, { drop: 0.05, nod: 0.4, look: 0.3 }], [SW.take + 0.1, { ...HAND_B, nod: 0.3 }], [SW.fast, { ...HAND_B, nod: 0.3 }], [SW.stop, { ...HUNG, hang: 1 }]]);
      if (dancing) stance = { ...stance, tip: -0.14 * Math.sin((beat / 3) * TAU) };
    } else {
      const j = rest.indexOf(v);
      const [q, lead] = [Math.floor(j / 2), j % 2 === 0];
      // (Each pair turns about itself, and they all go round the room: the caster beats, and they go.)
      const go = beat / 3;
      const a = (q / pairs) * TAU + go * 0.42 + 0.9 + turned;
      const r = (pairs > 5 && q % 2 ? 6.4 : 9) + 2.8 * sm(seg(SW.ask - 0.4, SW.ask + 0.2)) * (1 - sm(seg(SW.fast, SW.fast + 0.5)));
      const f = a + Math.PI / 2 + go * 0.55 * TAU * (q % 2 ? -1 : 1);
      const gap = (0.62 + 0.42 * wild) * (lead ? -1 : 1);
      const hop = t > SW.one && t < SW.stop ? 0.16 * Math.sin(Math.PI * b1) * (three ? 1 : 0.4) : 0;
      to1 = { x: c.ax + Math.sin(a) * r + Math.sin(f) * gap, z: c.az + Math.cos(a) * r + Math.cos(f) * gap, y: floor + hop + (1.6 + 2.4 * rnd(q, 3)) * wild, yaw: lead ? f : f + Math.PI };
      const step: Partial<Stance> = lead ? HAND_A : HAND_B;
      const other: Partial<Stance> = { ...step, rf: step.lf && [-0.28, 0, step.lf[2]], lf: step.rf && [0.28, 0, step.rf[2]] };
      const odd = Math.floor(beat) % 2 === 0;
      stance = t < SW.one ? flow(t, [[0, HUNG], [SW.room - 0.2, HUNG], [SW.room, THROWN], [SW.bow - 0.1, { drop: 0.1, nod: 0.3, look: 0.4 }], [SW.bow + 0.15, { drop: 0.1, lean: 0.5, nod: 0.3, r: [0.1, -0.3, 0.5] }], [SW.one, step]]) : t < SW.stop ? { ...flow(b1, odd ? [[0, step], [1, other]] : [[0, other], [1, step]]), tip: 0.12 * Math.sin(go * TAU + q), hang: wild } : flow(t, [[SW.stop, HUNG]]);
    }
    const k = 1 - airy;
    const still = seg(SW.stop, SW.stop + 0.1) * (0.12 * Math.sin(t * 30 + i));
    seize(v, lerp(petal.x, to1.x, k) + still, Math.max(lerp(petal.y, to1.y, k), ground(lerp(petal.x, to1.x, k), lerp(petal.z, to1.z, k))), lerp(petal.z, to1.z, k));
    v.u.yaw = to1.yaw + airy * (t * 2 + i);
    v.stance = stance;
    // (It tells on you, dancing.)
    if (t > SW.fast && t < SW.stop && tick(10)) {
      tap(v, 0.028);
      v.u.flash = 0;
    }
  });
  for (const at of [SW.one + 0.93, SW.one + 1.86, SW.take + 0.6, SW.take + 1.3]) if (on(at)) each((v, i) => {
    chip(v, 0.07);
    card({ tile: 'slice', x: vx(v), y: midY(v), z: vz(v), size: 2.4, grow: 1.4, life: 0.24, hot: 1, color: i % 2 ? PINK : JADE, rot: rnd(i, at) * TAU, body: 0.3 });
  });
  if (wild > 0.1 && t < SW.stop && tick(20)) {
    const a = rnd(n, 5) * TAU;
    const [r, y] = [ROOM * (0.45 + 0.4 * rnd(n, 6)), floor + 1 + 8 * rnd(n, 7)];
    card({ tile: 'slice', x: c.ax + Math.sin(a) * r, y, z: c.az + Math.cos(a) * r, size: 7, grow: 1.4, life: 0.25, face: 'ground', rot: a, color: n % 2 ? JADE : MIST, hot: 0.6, alpha: 0.6 });
    shake(0.3 * wild);
  }
  if (on(SW.fast)) sound('cast_wind', c.ax, c.az, 220, 1);
  if (on(SW.fast + 0.8)) sound('charge', c.ax, c.az, 220, 0.8);
  if (on(SW.stop)) {
    sound('hit_heavy', p.x, p.z, 160, 0.8);
    punch(0.7);
    shake(0.5);
  }

  // ---- Shut.
  if (on(SW.shut)) {
    sound('clang_big', p.x, p.z, 160, 0.6);
    sound('page', p.x, p.z, 160, 1);
    card({ tile: 'glint', x: p.x + Math.sin(p.yaw) * 0.8, y: up(0.55), z: p.z + Math.cos(p.yaw) * 0.8, size: 2.4, life: 0.25, hot: 1, color: '#ffffff' });
  }
  if (on(SW.blow)) {
    const y = floor + 1.5;
    frame(0.07, MIST);
    impact(0.17);
    flash(0.7);
    shake(2.2);
    punch(1.4);
    lines(1);
    for (const id of ['explosion', 'blast_wind', 'slam', 'finisher']) sound(id, c.ax, c.az, 240, 1);
    crater(PX(4), PZ(4), 7.5);
    light(c.ax, y + 2, c.az, 24, 70, 0.7, MIST);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 26 + 13 * i, 0.6 + 0.12 * i, 0.06 * i, [MIST, PINK, JADE][i]);
    card({ tile: 'swirl', x: c.ax, y, z: c.az, size: 12, grow: 3, life: 0.7, face: 'ground', spin: 12, color: MIST, hot: 0.6 });
    for (let i = 0; i < 30; i++) {
      const a = rnd(i, 1) * TAU;
      const s = 9 + 14 * rnd(i, 2);
      card({ tile: i % 3 ? 'puff' : 'smoke', smoke: i % 3 === 0, body: 1, stretch: i % 3 ? 1.8 : 1, x: c.ax + Math.sin(a) * 2, y: y + 5 * rnd(i, 3), z: c.az + Math.cos(a) * 2, size: i % 3 ? 0.35 : 4, grow: i % 3 ? 1 : 2.2, life: 1.6, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: 5 * rnd(i, 4), spin: 5, color: i % 3 ? PINK : '#cfe6e2', alpha: i % 3 ? 1 : 0.6, hot: 0 });
    }
    sparks(c.ax, y, c.az, 60, 20, { life: 1.2, size: 0.3, color: '#ffffff', fadeTo: PINK, gravity: 4, drag: 0.7 });
    each((v, i) => {
      const a = (i / Math.max(1, c.victims.length)) * TAU + 0.4;
      if (!v.big) Object.assign(v, { x: c.ax + Math.sin(a) * 2.6, z: c.az + Math.cos(a) * 2.6, y });
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 2.8, i % 2 ? PINK : JADE);
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      fling(v, PX(MID), PZ(MID), 7 + 5 * rnd(i, 5), 17 + 9 * rnd(i, 6), 0.35);
    });
  }
  // What it was all along.
  if (t > SW.blow && t < SW.thanks) {
    const k = easeOut(seg(SW.blow, SW.blow + 0.75));
    const gone = sm(seg(SW.blow + 0.95, SW.thanks - 0.1));
    const w = prop(2, 'pyrespire', c.ax, g0 - 0.3, c.az, lerp(2.4, 6.5, k) + 5 * gone, 1 - gone, JADE);
    Object.assign(w, { h: lerp(6, 62, k), nx: lerp(5, 25, k) + 12 * gone, m: 5 * t, k: 0, ny: 0, nz: 1.4 * k });
    const q = seg(SW.blow, SW.blow + 0.8);
    if (q < 1) propTo(3, 'gale', c.ax, g0 + 0.8, c.az, c.ax, g0 + 4.8, c.az, 9 + 34 * easeOut(q), 0.95 * (1 - q * q), MIST).k = 0.35;
    if (gone < 0.6) {
      shake(0.55 * (1 - gone));
      if (tick(30)) {
        // (Everything it's picked up, going up it: stone, and all that blossom.)
        const a = rnd(n, 21) * TAU;
        const r = 5 + 3 * rnd(n, 22);
        const petal = n % 3;
        card({ tile: petal ? 'puff' : 'debris', body: 1, stretch: petal ? 1.8 : 1, x: c.ax + Math.sin(a) * r, y: g0 + 1 + 16 * k * rnd(n, 23), z: c.az + Math.cos(a) * r, size: petal ? 0.5 : 0.7, life: 0.7, vx: Math.cos(a) * 24, vz: -Math.sin(a) * 24, vy: 17, spin: 8, color: petal ? PINK : '#5a4a3a', hot: 0 });
      }
      if (tick(9)) {
        const a = rnd(n, 24) * TAU;
        card({ tile: 'smoke', smoke: true, x: c.ax + Math.sin(a) * 7, y: g0 + 1.4, z: c.az + Math.cos(a) * 7, size: 6, grow: 2, life: 0.8, vx: Math.cos(a) * 15 + Math.sin(a) * 6, vz: -Math.sin(a) * 15 + Math.cos(a) * 6, alpha: 0.5, color: '#cfe6e2' });
      }
    }
    if (tick(12)) light(c.ax, g0 + 9, c.az, 20 * (1 - gone), 50, 0.12, MIST);
  }
  if (t > SW.blow && t < SW.end - 0.3 && tick(9)) {
    const [d, e] = [(rnd(n, 11) - 0.5) * 12, (rnd(n, 12) - 0.5) * 12];
    card({ tile: 'puff', body: 1, stretch: 1.8, x: p.x + d, y: up(1) + 3 * rnd(n, 13), z: p.z + e, size: 0.22, life: 2, vx: 0.8, vy: -1.3, vz: 0.5, rot: rnd(n, 14) * TAU, spin: 3, color: PINK, hot: 0 });
  }

  // ---- The shots.
  const from1 = (a: number, r: number, h: number, tx: number, ty: number, tz: number, fov = 0, roll = 0) => {
    const [x, z] = [c.ax + Math.sin(c.yaw + a) * r, c.az + Math.cos(c.yaw + a) * r];
    camAt(x, Math.max(floor + h, ground(x, z) + 0.6), z, tx, ty, tz, fov, roll);
  };
  if (t < SW.one - 0.05) {
    // Down out of the sky, into it, as it stands up.
    const k = sm(seg(0, SW.room + 0.2));
    from1(Math.PI + lerp(-0.3, 0.75, k), lerp(5, 11.8, k), lerp(24, 2.4, k), PX(lerp(0, 1.5, k)), floor + lerp(0, 3.8, k), PZ(lerp(0, 1.5, k)), lerp(4, 16, k), 0.03);
    key(3, '#eafff6', 26);
  } else if (t < SW.one + 1.02) {
    // Among them.
    const k = seg(SW.one, SW.one + 1.02);
    from1(Math.PI + lerp(0.75, 0.2, k), 12, lerp(1.5, 1.8, k), PX(1.5), floor + 2.6, PZ(1.5), 12, 0);
    key(3, '#eafff6', 20);
  } else if (t < SW.ask - 0.3) {
    // One, two, three.
    const k = seg(SW.one + 1.02, SW.ask);
    const o = eye(HOME + lerp(3.1, 2.8, k), lerp(-2, -1.3, k), floor - g0 + 1.4, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, 4, 0.03 * Math.sin((beat / 3) * TAU));
    key(3, '#eafff6', 8);
  } else if (t < SW.take + 0.12) {
    // May I?
    const k = sm(seg(SW.ask - 0.3, SW.take));
    from1(-Math.PI / 2 - 0.35 + 0.2 * k, 7.4 + 0.5 * size, 1.7, c.ax, floor + 0.9 + 0.75 * size, c.az, 2, 0);
    key(3, '#eafff6', 14);
  } else if (t < SW.fast + 0.25) {
    // Round and round.
    const k = seg(SW.take + 0.12, SW.fast + 0.25);
    const a = c.yaw - 1.2 + travel * 0.7 + 0.5 * k;
    const r = 4.6 + 1.3 * size;
    const [x, z] = [pair.x + Math.sin(a) * r, pair.z + Math.cos(a) * r];
    camAt(x, Math.max(floor + 1.5, ground(x, z) + 0.6), z, pair.x, floor + 1 + 0.7 * size, pair.z, 10, 0.06 * Math.sin((beat / 3) * TAU));
    key(3, '#eafff6', 14);
  } else if (t < SW.stop - 0.02) {
    // From the top of the storm.
    const k = seg(SW.fast + 0.25, SW.stop);
    from1(0.6 + 2 * k, lerp(4.5, 2.5, k), lerp(24, 20, k), c.ax, floor, c.az, 6, 0.4 * k);
    key(4, '#eafff6', 34);
  } else if (t < SW.blow - 0.02) {
    const k = seg(SW.stop, SW.blow);
    const o = eye(MID + lerp(3.9, 3.3, k), OFF + lerp(-1.5, -1.1, k), floor - g0 + 1.4, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.6), p.z, 0, 0.03);
    key(3.2, '#eafff6', 7);
  } else if (!bows) {
    const k = easeOut(seg(SW.blow, SW.thanks - 0.4));
    const o = eye(-20 - 6 * k, 13 + 4 * k, 2.6 + 0.6 * k, 1.4);
    camAt(o.x, o.y, o.z, PX(-0.5), g0 + lerp(6, 15, k), PZ(-0.5), 24, 0.03);
    key(2.6, '#eafff6', 34);
  } else {
    const k = sm(seg(SW.thanks - 0.4, SW.end));
    // (Up at the face, whatever's on top of it: from no higher than the chin.)
    const o = eye(OUT - lerp(4.4, 3.7, k), OFF + lerp(1.9, 1.5, k), ground(p.x, p.z) - g0 + 1.25, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.56), p.z, 0, 0.01);
    key(3, '#fff2f6', 8);
  }
}
defineMove('stormwaltz', 'Stormwaltz', stormwaltz, SW.end, 18, 9);
setBlast('stormwaltz', 26);
