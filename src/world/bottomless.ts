/* Bottomless: Singularity coming in on Starbreaker (see duets.ts). The star falls in on itself, and there's a hole; and the same hole underfoot. (moves2.ts has the star; props36.ts
   what's seen down it.) */
import { act, actOn, apart, aside, bareHands, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, ground, GUN_SIDE, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, streak, tap, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { BENEATH, felt, heave, STAR_UP } from './moves2';
import { CRANED, HUNG, stage, THROWN, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffce5a';
const AETHER = '#7fc4ff';
const VIOLET = '#a98bff';

const BL = {
  dim: 0.12, // the star starts in on itself
  pinch: 0.55, // and that's all of it, and all of them
  sky: 0.8, // a hole up there, where it was
  under: 1.2, // and one down here
  fall: 1.5,
  watch: 2.35,
  down: 3.25, // (the view from the top)
  aim: 4.15,
  fire: 4.62, // one more thing down it
  shell: 4.72,
  light: 5.6, // so fast it's all one
  snap: 7.05,
  blow: 7.13,
  late: 8.35, // oh yes, him
  shut: 8.75,
  end: 10.1,
};
/** From one hole to the other. */
const TOP = 15;
const R = 5.8;

const STOOD: Partial<Stance> = { drop: 0.06, lean: -0.02, r: [-0.42, -0.3, 0.3], l: [0.42, -0.3, 0.3], rp: 0.6, lp: 0.6, rf: [-0.32, 0, 0.05], lf: [0.32, 0, -0.05] };
/** A hand up to it, as if it were there to be had; and shut; and brought down. */
const REACHES: Partial<Stance> = { drop: 0.06, lean: -0.12, r: [-0.28, 0.72, 0.62], l: [0.45, -0.7, 0.1], lp: 0.6, rf: [-0.34, 0, 0.2], lf: [0.34, 0, -0.25], nod: -0.5 };
const TAKES: Partial<Stance> = { ...REACHES, r: [-0.3, 0.55, 0.42], nod: -0.45 };
const BRINGS: Partial<Stance> = { drop: 0.3, lean: 0.25, r: [-0.36, -0.45, 0.62], l: [0.55, -0.4, -0.2], lp: 0.6, rf: [-0.4, 0, 0.3], lf: [0.4, 0, -0.35], nod: 0.05 };
const SNAPS: Partial<Stance> = { drop: 0.05, lean: -0.05, r: [-0.34, 0.42, 0.62], l: [0.42, -0.3, 0.3], lp: 0.6, rf: [-0.32, 0, 0.05], lf: [0.32, 0, -0.05], nod: 0.05 };
const SNAPPED: Partial<Stance> = { ...SNAPS, r: [-0.46, 0.2, 0.7], nod: 0.14 };

/**
 * Bottomless. The caster puts a hand up to the star, over there above everybody, and shuts it; and the star falls in on itself, with all of them
 * that were on it, till it's a hole in the sky. The hand comes down; and under it there's another, in the ground, and it's the
 * same one. Everybody falls into the one and out of the other, and into the one. The caster watches them go by, up and down,
 * up and down, quicker and quicker. Then puts a shell down there with them. It comes round, and round; it's all one
 * light. A snap of the fingers, and there's only ground there. That's everybody. No: one more.
 */
function bottomless() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = VIOLET;
  c.core = '#fff3cf';
  // (Just where the shot left them; and nearer, once there's something to be near to.)
  const AT = t < BL.watch - 0.1 ? from - 4.4 : -10.5;
  if (c.mem[1] === undefined) {
    let y = g0;
    for (let i = 0; i < 16; i++) y = Math.max(y, ground(PX(Math.cos((i / 16) * TAU) * (i % 2 ? R : R * 0.55), Math.sin((i / 16) * TAU) * (i % 2 ? R : R * 0.55)), PZ(Math.cos((i / 16) * TAU) * (i % 2 ? R : R * 0.55), Math.sin((i / 16) * TAU) * (i % 2 ? R : R * 0.55))));
    c.mem[1] = Math.min(y, g0 + 2.2) + 0.12;
  }
  // (Once it's opened it lies where the ground's got to; the one above stays where it is.)
  const y0 = c.mem[2] ?? c.mem[1];
  const H = c.mem[1] + TOP - y0;
  dark(t < BL.blow ? 0.8 : 0.42 * (1 - sm(seg(BL.shut - 0.1, BL.end - 0.05))), '#080618');
  if (t < BL.end - 0.3) apart();
  if (t < BL.late + 0.55) showAll();
  else aside();
  // (Let what the hole threw up come down again.)
  slow(t < BL.blow ? (t > BL.under && t < BL.under + 1.5 ? 0.9 : 0.03) : 0.75);

  // ---- How far they've fallen, altogether.
  const fell1 = (at: number) => {
    const u = Math.max(0, at - BL.fall);
    return u < 3.4 ? 7.5 * u * u : 7.5 * 11.56 + 51 * (u - 3.4) + 9 * (u - 3.4) ** 2;
  };

  // ---- The caster: nothing to do but watch.
  stand(PX(AT), PZ(AT));
  const armed = t < BL.dim || (t > BL.aim - 0.05 && t < BL.light + 0.3);
  if (on(0)) act('2H_Ranged_Aiming', BL.dim, true);
  if (on(BL.dim)) act('Idle', BL.aim, true);
  if (on(BL.aim - 0.05)) act('2H_Ranged_Aiming', BL.fire - BL.aim + 0.05, true);
  if (on(BL.fire)) act('2H_Ranged_Shoot', 1, true);
  if (on(BL.light + 0.3)) act('Idle', BL.end, true);
  if (!armed) {
    bareHands();
    const line: Beat[] = [[BL.dim, { ...STOOD, nod: -0.4 }], [BL.dim + 0.16, REACHES], [BL.pinch - 0.1, REACHES], [BL.pinch, TAKES], [BL.under - 0.16, TAKES], [BL.under, BRINGS], [BL.fall + 0.1, BRINGS], [BL.watch - 0.3, STOOD]];
    pose(t < BL.watch - 0.3 ? flow(t, line) : t < BL.aim ? { ...flow(0, [[0, STOOD]]), nod: -0.42 + 0.85 * ((fell1(t) / H) % 1) } : flow(t, [[BL.light + 0.3, STOOD], [BL.snap - 0.42, STOOD], [BL.snap - 0.2, SNAPS], [BL.snap - 0.05, SNAPS], [BL.snap, SNAPPED], [BL.late - 0.75, SNAPPED], [BL.late - 0.5, STOOD], [BL.late - 0.35, { ...STOOD, nod: -0.55 }], [BL.late - 0.05, { ...STOOD, nod: -0.4 }], [BL.late, { ...STOOD, nod: 0.1, drop: 0.2 }], [BL.late + 0.7, STOOD], [BL.end, { ...STOOD, nod: -0.05 }]]));
  }
  const p = st.p;

  // ---- The star, in on itself.
  const high = c.mem[1] + TOP + 2.6;
  const star = { x: PX(0), y: lerp(g0 + STAR_UP, high, sm(seg(0, BL.pinch))), z: PZ(0) };
  const inward = easeIn(seg(BL.dim, BL.pinch));
  if (t < BL.pinch - 0.1) {
    const s = prop(0, 'newstar', star.x, star.y, star.z, lerp(0.9, 0.3, inward), 1, GOLD);
    s.h = 1 - 0.5 * inward;
    // (Only till its heart's there, which has a light of its own: there are only so many to go round.)
    if (t < BL.dim && tick(20)) light(star.x, star.y, star.z, 11, 40, 0.12, GOLD);
  }
  // (A black heart to it; and everything round about going in.)
  const heart = 1.7 * easeOut(seg(BL.dim, BL.pinch)) * (1 - easeIn(seg(BL.sky - 0.12, BL.sky + 0.06)));
  if (heart > 0.02) prop(9, 'void', star.x, star.y, star.z, heart, 1, VIOLET);
  if (t < BL.sky - 0.1 && tick(24)) {
    const a = rnd(n, 51) * TAU;
    const r = 7 + 5 * rnd(n, 52);
    const [x, y] = [star.x + cz * Math.cos(a) * r, star.y + Math.sin(a) * r];
    const z = star.z - sx * Math.cos(a) * r;
    streak(x, y, z, lerp(x, star.x, 0.6), lerp(y, star.y, 0.6), lerp(z, star.z, 0.6), 0.1, 0.2, n % 2 ? '#fff3cf' : VIOLET);
  }
  if (on(0.05)) sound('gather', c.ax, c.az, 200, 1);
  if (on(BL.dim)) sound('cast_dark', c.ax, c.az, 200, 0.8);
  if (on(BL.pinch)) {
    sound('tap', p.x, p.z, 100, 1);
    shake(0.4);
    card({ tile: 'glint', ...star, size: 9, life: 0.3, hot: 1, color: '#ffffff' });
    card({ tile: 'puffRing', ...star, size: 9, grow: 0.2, life: 0.25, hot: 0.8, color: VIOLET });
  }

  // ---- The holes.
  const slip = fell1(t) / H;
  const all1 = sm(seg(BL.shell + 0.2, BL.light + 0.4));
  const skyR = R * easeOut(seg(BL.sky, BL.sky + 0.22)) * (1 - easeIn(seg(BL.shut, BL.shut + 0.14)));
  const lowR = R * easeOut(seg(BL.under, BL.under + 0.22)) * (t < BL.snap ? 1 : 1 - seg(BL.snap, BL.blow));
  if (skyR > 0.02) {
    const w = prop(1, 'well', PX(0), high, PZ(0), skyR, 1, VIOLET);
    Object.assign(w, { h: H, k: all1 * (1 - seg(BL.blow, BL.blow + 0.3)), m: 0 });
  }
  if (lowR > 0.02) {
    const w = prop(2, 'well', PX(0), y0, PZ(0), lowR, 1, VIOLET);
    Object.assign(w, { h: H, k: all1, m: 0 });
  }
  if (on(BL.sky)) {
    sound('portal_open', c.ax, c.az, 200, 1);
    shake(0.6);
    card({ tile: 'shock', x: c.ax, y: y0 + H + 2.5, z: c.az, size: 6, grow: 4, life: 0.5, face: 'ground', hot: 0.8, color: VIOLET });
  }
  if (on(BL.under)) {
    sound('portal_open', c.ax, c.az, 200, 1);
    crush(c.ax, c.az, R + 1.5);
    // (Whatever stands up through it is gone down it.)
    crater(c.ax, c.az, R + 1);
    let y = -99;
    for (let i = 0; i < 24; i++) {
      const [a, q] = [i * 2.4, R * Math.sqrt((i + 1) / 24)];
      y = Math.max(y, ground(c.ax + Math.sin(a) * q, c.az + Math.cos(a) * q));
    }
    c.mem[2] = Math.max(-0.1, Math.min(y, c.mem[1])) + 0.15;
    shake(0.8);
    punch(0.5);
    shock(c.ax, c.az, 20, 0.5, 0, VIOLET);
  }
  if (t > BL.under && t < BL.snap && tick(12)) light(c.ax, y0 + 2, c.az, 6 + 10 * all1, 24, 0.14, all1 > 0.5 ? '#fff3cf' : VIOLET);

  // ---- Those falling: into the one, out of the other.
  const many = c.victims.length;
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', BL.end, true);
    if (t >= BL.blow) {
      if (!v.big) return;
      // (He's a long way down it still.)
      if (t < BL.late - 0.34) {
        seize(v, PX(1.6), y0 + H, PZ(1.6), 0.002);
        return;
      }
      if (on(BL.late - 0.34)) Object.assign(v.u, { x: PX(1.6), y: y0 + H - 1, z: PZ(1.6) });
      fell(v, BL.late - 0.34, 0, 0.34);
      return;
    }
    const a = i * 2.4 + 0.5;
    const r = many > 1 ? Math.min(R * 0.66, 1.4 + 0.95 * Math.sqrt(i)) : 0;
    const tall = 2.1 * v.u.def.scale;
    // (Out at the top one after another.)
    // (And the great, who are too heavy for any star: they were stood there looking up at it, and it's their ground that goes.)
    const lag = v.big ? 0.3 : 0.13 * i;
    const s = fell1(t - lag);
    if (v.big && t < BL.under + 0.36) {
      const k = seg(BL.under + 0.04, BL.under + 0.36);
      if (k > 0) seize(v, lerp(v.hx, PX(Math.cos(a) * r, Math.sin(a) * r), k), y0, lerp(v.hz, PZ(Math.cos(a) * r, Math.sin(a) * r), k), Math.max(0.002, 1 - easeIn(k)));
      v.stance = flow(t, [[0, WARY], [BL.pinch, WARY], [BL.sky + 0.1, CRANED], [BL.under, CRANED], [BL.under + 0.15, THROWN]]);
      return;
    }
    if (!v.big && t < BL.pinch) {
      // Round it, and in.
      const turn = (t + 4.56) * 2.4 + 3 * inward;
      const q = (i / Math.max(1, many)) * TAU + turn;
      const w = lerp(2, 0.1, inward);
      seize(v, star.x + cz * Math.cos(q) * w, star.y + Math.sin(q) * w - 1 + inward, star.z - sx * Math.cos(q) * w, Math.max(0.002, 1 - 0.95 * inward));
      Object.assign(v, { flat: true, spin: (t + 4.56) * 7 + i });
      v.stance = flow(0, [[0, HUNG]]);
      return;
    }
    if (t < BL.fall + lag) {
      seize(v, PX(Math.cos(a) * r, Math.sin(a) * r), y0 + H, PZ(Math.cos(a) * r, Math.sin(a) * r), 0.002);
      return;
    }
    const round = s / (H + tall);
    const k = round % 1;
    const [x, z] = [PX(Math.cos(a) * r, Math.sin(a) * r), PZ(Math.cos(a) * r, Math.sin(a) * r)];
    const y = lerp(y0 + H + 2.2, y0 - tall * 0.8, k);
    // (Through it feet first: what's gone in is gone.)
    const left = Math.min(1, Math.max(0.002, (y + tall - y0) / tall), Math.max(0.002, ((y0 + H + 2.6 - y) / tall) * 1.4));
    seize(v, x, Math.max(y, y0), z, left);
    v.spin = i % 3 === 0 ? 0.4 * Math.sin(t * 3 + i) : 0.2 * Math.sin(t * 5 + i);
    v.roll = 0.3 * Math.sin(t * 4 + i * 2);
    v.u.yaw = Math.atan2(-sx, -cz) + 0.8 * Math.sin(t * 1.3 + i * 2);
    const flap = Math.floor(t * 7 + i) % 2 === 0;
    v.stance = flow(t * 7 + i - Math.floor(t * 7 + i), flap ? [[0, HUNG], [1, THROWN]] : [[0, THROWN], [1, HUNG]]);
    if (t < BL.fall + lag + 0.3) v.stance = flow(t, [[0, { ...CRANED, hang: 1 }]]);
    // The speed of them.
    const fast = seg(BL.fall + 1.3, BL.aim);
    if (fast > 0 && tick(24)) streak(x, y + 2, z, x, Math.min(y0 + H + 2, y + 2 + 9 * fast), z, 0.12 * v.u.def.scale, 0.1, i % 2 ? AETHER : '#e2d6ff');
  });
  // (Each time round's one more bump; then too many to count.)
  for (const [at, k] of [[BL.fall + 1, 0.06], [BL.watch + 0.5, 0.06], [BL.down + 0.3, 0.06], [BL.down + 0.7, 0.06]] as const) if (on(at)) each((v) => chip(v, k));
  if (t > BL.fall && t < BL.snap) {
    // (The air of it, going by you: the same, sooner and sooner.)
    const now = Math.floor(slip);
    if (now !== Math.floor(fell1(t - st.dt) / H) && tick(9)) sound('cast_whoosh', c.ax, c.az, 160, Math.min(0.8, 0.35 + 0.05 * now));
  }

  // ---- And a shell after them.
  if (on(BL.fire)) {
    const [mx, mz] = [p.x + sx * 1.3 + cz * GUN_SIDE, p.z + cz * 1.3 - sx * GUN_SIDE];
    sound('explosion', p.x, p.z, 180, 1);
    sound('boom', p.x, p.z, 180, 1);
    felt(0.7);
    flash(0.25);
    card({ book: 'blast', x: mx, y: up(0.62), z: mz, size: 3.4, life: 0.35, hot: 0.55, color: GOLD });
    light(mx, up(0.7), mz, 8, 20, 0.25, GOLD);
    shock(p.x, p.z, 12, 0.4, 0, '#fff3cf');
    propTo(3, 'beam', mx, up(0.62), mz, c.ax, y0 + 0.4, c.az, 0.5, 1, GOLD);
  }
  if (t > BL.fire && t < BL.shell) {
    const k = seg(BL.fire, BL.shell);
    propTo(3, 'beam', lerp(p.x, c.ax, k * 0.6), lerp(up(0.62), y0, k * 0.6), lerp(p.z, c.az, k * 0.6), c.ax, y0 + 0.4, c.az, 0.7 * (1 - k * 0.6), 1, GOLD);
  }
  if (t > BL.shell && t < BL.snap) {
    const u = t - BL.shell;
    const k = ((24 * u + 40 * u * u) / H) % 1;
    const s = lerp(1.1, 2.6, all1);
    const y = lerp(y0 + H + 2.4, y0, k);
    prop(4, 'newstar', c.ax, y, c.az, s * 0.7, 1, GOLD).h = 1;
    propTo(5, 'beam', c.ax, y, c.az, c.ax, Math.min(y0 + H + 2.4, y + 9 + 12 * all1), c.az, s * 0.7, 0.8, GOLD).m = 2;
    // The column it comes to.
    if (all1 > 0) for (let i = 0; i < 2; i++) propTo(6 + i, 'beam', c.ax, y0, c.az, c.ax, y0 + H + 2.6, c.az, (i ? 7.5 : 3.6) * all1 * (1 + 0.08 * Math.sin(t * 50 + i)), (i ? 0.4 : 0.85) * all1, i ? VIOLET : '#fff3cf').m = 2;
    if (tick(24)) {
      sparks(c.ax, y, c.az, 8, 7 + 8 * all1, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: n % 2 ? GOLD : AETHER, gravity: 9, drag: 1 });
      shake(0.2 + 0.7 * all1);
      if (all1 > 0.3) card({ tile: 'shock', x: c.ax, y: y0 + 0.2, z: c.az, size: 7, grow: 2.6, life: 0.3, face: 'ground', hot: 0.8, color: n % 2 ? GOLD : VIOLET });
    }
    if (tick(12)) each((v) => {
      tap(v, 0.012);
      v.u.flash = 0;
      if (rnd(n, v.u.uid) > 0.6) hitFx(vx(v), midY(v), vz(v), 1.7, GOLD);
    });
    if (all1 > 0.2) lines(0.5 * all1);
  }
  if (on(BL.light - 0.2)) sound('charge', c.ax, c.az, 220, 1);

  // ---- Snap.
  if (on(BL.snap)) {
    const h = grip();
    sound('tap', p.x, p.z, 100, 1);
    sound('clang_big', p.x, p.z, 100, 0.4);
    card({ tile: 'glint', ...h, size: 1.6, life: 0.2, hot: 1, color: '#ffffff' });
  }
  if (on(BL.blow)) {
    frame(0.08, '#fff3cf');
    impact(0.18);
    flash(0.8);
    shake(2.4);
    punch(1.4);
    lines(1);
    heave(c.ax, c.az, 11, 15);
    crater(c.ax, c.az, 9);
    for (const id of ['explosion', 'blast_arcane', 'slam', 'finisher']) sound(id, c.ax, c.az, 240, 1);
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 24 + 12 * i, 0.6 + 0.12 * i, 0.05 * i, i % 2 ? GOLD : VIOLET);
    light(c.ax, y0 + 4, c.az, 28, 70, 0.8, '#fff3cf');
    for (let i = 0; i < 9; i++) card({ book: 'blast', x: c.ax + 5 * Math.sin(i * 2.4) * rnd(i, 1), y: g0 + 1 + 3 * rnd(i, 2), z: c.az + 5 * Math.cos(i * 2.4) * rnd(i, 1), size: 6, life: 0.6, delay: 0.03 * i, color: i % 2 ? VIOLET : GOLD, hot: 0.6 });
    sparks(c.ax, g0 + 1, c.az, 80, 22, { life: 1.3, size: 0.36, color: '#ffffff', fadeTo: GOLD, gravity: 9, drag: 0.6 }, true);
    each((v, i) => {
      const a = i * 2.4 + 0.5;
      if (!v.big) Object.assign(v, { x: PX(Math.cos(a) * 1.6, Math.sin(a) * 1.6), y: y0 + 0.6, z: PZ(Math.cos(a) * 1.6, Math.sin(a) * 1.6), scale: 1, roll: 0 });
      if (!v.big) Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      finish(v, 0.45);
      hitFx(PX(Math.cos(a) * 1.6, Math.sin(a) * 1.6), g0 + 1.4, PZ(Math.cos(a) * 1.6, Math.sin(a) * 1.6), 2.8, GOLD);
      fling(v, c.ax, c.az, 8 + 5 * rnd(i, 1), 10 + 5 * rnd(i, 2), 0.1);
    });
  }
  // (It was falling as fast as anything can. Now there's something in the way.)
  if (t > BL.blow && t < BL.late) {
    const k = seg(BL.blow, BL.late - 0.1);
    const v = prop(8, 'nova', c.ax, g0 + 4, c.az, 42, 1 - seg(BL.blow + 0.75, BL.late - 0.05), GOLD);
    Object.assign(v, { h: k, nx: 0, ny: 1, nz: 0 });
    const q = seg(BL.blow, BL.blow + 0.42);
    if (q < 1) for (let i = 0; i < 2; i++) propTo(6 + i, 'beam', c.ax, g0 - 0.5, c.az, c.ax, y0 + H + 2.6, c.az, (i ? 11 : 6) * (1 - easeIn(q)), i ? 0.5 : 1, i ? VIOLET : '#fff3cf').m = 2;
    if (tick(20) && k < 0.6) {
      const a = rnd(n, 31) * TAU;
      card({ tile: 'smoke', smoke: true, x: c.ax + Math.sin(a) * 6, y: g0 + 1.2, z: c.az + Math.cos(a) * 6, size: 5, grow: 2.4, life: 0.9, vx: Math.sin(a) * 20, vz: Math.cos(a) * 20, vy: 2, alpha: 0.5, color: '#8f86b0' });
    }
  }
  const late = c.victims.some((v) => v.big);
  if (late && on(BL.late - 0.34)) sound('dive', c.ax, c.az, 160, 1);
  if (late && on(BL.late)) {
    sound('explosion', c.ax, c.az, 200, 0.8);
    shake(1.5);
    punch(0.7);
    heave(PX(1.6), PZ(1.6), 4, 10);
    shock(PX(1.6), PZ(1.6), 22, 0.5, 0, VIOLET);
  }
  if (on(BL.shut + 0.1)) {
    sound('blink', c.ax, c.az, 200, 1);
    card({ tile: 'glint', x: c.ax, y: y0 + H + 2.6, z: c.az, size: 7, life: 0.35, hot: 1, color: '#ffffff' });
  }

  // ---- The shots.
  if (t < BL.watch - 0.1) {
    // The same look as before: them, and it, and what's under it. (And round a little and up, to see down into the one below.)
    const k = sm(seg(BL.pinch, BL.watch));
    const o = eye(AT - lerp(BENEATH.back, 5.5, k), lerp(BENEATH.side, -11, k), lerp(BENEATH.high, 10.5, k), 1.2);
    camAt(o.x, o.y, o.z, PX(-1), lerp(g0 + BENEATH.look, y0 + H * 0.5, k), PZ(-1), lerp(BENEATH.fov, 18, k), 0.01 * k);
    key(2.8, '#fff0d0', 20);
    light(p.x - sx * 1.4, up(1.5), p.z - cz * 1.4, 4.5, 8, 0.08, t < BL.pinch ? '#ffe2b0' : '#cdbcff');
  } else if (t < BL.down - 0.02) {
    // Up and down, up and down.
    const k = seg(BL.watch - 0.1, BL.down);
    const o = eye(AT - lerp(2.3, 1.9, k), lerp(-4.6, -4.2, k), 1.7, 0.9);
    camAt(o.x, o.y, o.z, PX(AT + 3.1, 0.6), up(0.95), PZ(AT + 3.1, 0.6), 10, 0);
    key(3.2, '#fff0d0', 12);
  } else if (t < BL.aim) {
    // From the edge of the one, down the other.
    const k = seg(BL.down, BL.aim);
    const a = lerp(2.6, 3.4, k);
    camAt(PX(Math.cos(a) * 5.4, Math.sin(a) * 5.4), y0 + 11.5 - 1.6 * k, PZ(Math.cos(a) * 5.4, Math.sin(a) * 5.4), PX(-0.2), y0, PZ(-0.2), 14, 0.15 * k);
    key(2.4, '#fff0d0', 20);
  } else if (t < BL.shell + 0.1) {
    const o = eye(AT - 3.6, 2.6, 2, 1);
    camAt(o.x, o.y, o.z, PX(-3), y0 + 1.4, PZ(-3), 6, -0.02);
    key(3, '#fff0d0', 12);
  } else if (t < BL.light) {
    // At the edge of it, looking up.
    const k = seg(BL.shell, BL.light);
    const o = eye(lerp(-8.4, -9.4, k), lerp(6, 5, k), 1.3, 0.8);
    camAt(o.x, o.y, o.z, PX(0), y0 + lerp(8, 7, k), PZ(0), 24, 0.04);
    key(2.6, '#fff0d0', 24);
  } else if (t < BL.snap - 0.38) {
    const k = sm(seg(BL.light, BL.snap - 0.38));
    const o = eye(lerp(-15, -17.5, k), lerp(13, 10, k), lerp(4.4, 3.4, k), 2);
    camAt(o.x, o.y, o.z, PX(-3), y0 + H * 0.46, PZ(-3), 20, 0.03 * Math.sin(t * 30) * k);
    key(2.6, '#fff0d0', 34);
  } else if (t < BL.blow - 0.01) {
    const o = eye(AT + 2.3, -1.3, 1.6, 0.9);
    camAt(o.x, Math.max(p.y + 1.35, ground(o.x, o.z) + 0.6), o.z, p.x, up(0.66), p.z, -6, -0.02);
    key(3.2, '#fff0d0', 6);
  } else if (t < BL.late + 0.55) {
    const k = easeOut(seg(BL.blow, BL.late));
    const o = eye(-18 - 4 * k, 15 + 3 * k, 2.8 + 1.4 * k, 1.6);
    camAt(o.x, o.y, o.z, PX(-2.5), y0 + lerp(4, 6.6, sm(seg(BL.blow + 0.35, BL.late - 0.35))) - 2.6 * seg(BL.late - 0.3, BL.late), PZ(-2.5), 20, 0.02);
    key(2.4, '#fff0d0', 34);
  } else {
    const k = sm(seg(BL.late + 0.55, BL.end));
    const o = eye(AT + lerp(3.4, 2.8, k), lerp(1.7, 1.1, k), 1.4, 0.85);
    camAt(o.x, Math.max(p.y + 1.3, ground(o.x, o.z) + 0.6), o.z, p.x, up(0.62), p.z, -4, 0);
    key(3, '#fff0d0', 7);
  }
}
defineMove('bottomless', 'Bottomless', bottomless, BL.end, 22, 9);
setBlast('bottomless', 24);
