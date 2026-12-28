/* Crown of Moons: what Gravemoon turns into when Genesis is carried with it, and you say so in time (see duets.ts). The stone moon's
   hung over the field, with everybody inside it, waiting to be broken; and the caster throws it somewhere else. (props11.ts has the
   galaxy and its worlds; spellcuts4.ts leaves things where this finds them.) */
import { act, apart, bareHands, beats, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, type PropKind, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG, stage } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffd070';
const PALE = '#fff6dc';
const VIOLET = '#a98cff';
const NIGHT = '#06041a';
/** Gravemoon's own: when it began to come down, when it would have been broken, and when this comes in. */
const [BEGAN, BROKEN, CAME] = [7.2, 13.5, 9.53];

const M = {
  spark: 0.15, // gold, in a palm that had lightning in it
  out: 0.95, // the sky goes, and there's more behind it
  toss: 1.55, // the moon's thrown up into it
  heart: 2.6, // and gets to the middle
  ring: 3.55, // where there was one, there are eight
  under: 4.3,
  arms: 5.3, // two arms, brought down
  first: 5.75, // they come down, one after another, in a ring
  last: 7.0,
  hush: 7.15, // the old one, over the top of them all
  drop: 7.8,
  blow: 8.4,
  clear: 9.35,
  end: 11.4,
};
/** What they are, and how big. */
const MOONS: { kind: PropKind; m: number; r: number; color: string }[] = [
  { kind: 'silvermoon', m: 0, r: 6.2, color: '#dfe8ff' },
  { kind: 'world', m: 1, r: 6.6, color: GOLD },
  { kind: 'world', m: 2, r: 5.4, color: '#bfe8ff' },
  { kind: 'world', m: 4, r: 6, color: VIOLET },
  { kind: 'silvermoon', m: 0, r: 5.2, color: GOLD },
  { kind: 'world', m: 3, r: 6.2, color: '#ff8a4a' },
  { kind: 'world', m: 0, r: 5.6, color: '#8fd0ff' },
  { kind: 'world', m: 2, r: 6.4, color: '#cfeaff' },
];
/** How far out they stand. */
const OUT = 18;

const LOOKED: Partial<Stance> = { drop: 0.04, twist: 0.1, r: [-0.3, -0.3, 0.72], rp: 0.9, l: [0.4, -0.84, 0.04], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.36 };
const HEFTED: Partial<Stance> = { drop: 0.5, lean: 0.25, r: [-0.36, -0.4, 0.5], l: [0.36, -0.4, 0.5], rp: 0.9, lp: 0.9, rf: [-0.4, 0, 0.2], lf: [0.4, 0, -0.2], nod: -0.35 };
const THREW: Partial<Stance> = { drop: 0, lean: -0.24, r: [-0.3, 0.95, 0.2], l: [0.3, 0.95, 0.2], rp: 0.6, lp: 0.6, rf: [-0.36, 0, 0.18], lf: [0.36, 0, -0.18], nod: -0.6 };
const HOVERED: Partial<Stance> = { lean: -0.1, r: [-0.86, 0.3, 0.2], l: [0.86, 0.3, 0.2], rp: 0.8, lp: 0.8, rf: [-0.12, -0.97, 0.06], lf: [0.2, -0.76, 0.34], hang: 1, nod: -0.35 };
const LIFTED: Partial<Stance> = { ...HOVERED, lean: -0.2, r: [-0.35, 0.92, 0.1], l: [0.35, 0.92, 0.1], nod: -0.5 };
const BROUGHT: Partial<Stance> = { ...HOVERED, lean: 0.25, r: [-0.5, -0.55, 0.6], l: [0.5, -0.55, 0.6], rp: -0.6, lp: -0.6, nod: 0.3 };
const ONE_UP: Partial<Stance> = { ...HOVERED, lean: -0.12, twist: 0.2, r: [-0.14, 0.97, 0.16], l: [0.6, -0.6, 0.1], nod: -0.2 };
const CLOSED: Partial<Stance> = { ...HOVERED, lean: 0.2, twist: -0.25, r: [-0.1, -0.5, 0.8], l: [0.62, -0.5, -0.2], nod: 0.25 };
const STOOD: Partial<Stance> = { drop: 0.03, r: [-0.38, -0.86, 0.06], l: [0.38, -0.86, 0.06], rf: [-0.28, 0, 0.1], lf: [0.28, 0, -0.1], nod: -0.4 };
const COWED: Partial<Stance> = { drop: 0.55, lean: 0.3, r: [-0.35, 0.5, 0.4], l: [0.3, 0.6, 0.35], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: -0.5 };

const gold = (x: number, y: number, z: number, n: number, speed: number, size = 0.24, life = 1.3) => sparks(x, y, z, n, speed, { life, size, color: '#ffffff', fadeTo: GOLD, gravity: 0, drag: 1.1 });
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Crown of Moons (11.4 s, after 9.5 s of Gravemoon). The lightning in the caster's hand has gone gold; and the sky goes out like a
 * lamp, and there's a galaxy where it was. The stone moon's thrown up into the middle of that. There's a light; and there are eight,
 * none like another, going round in a ring, and those who were shut in the rock hung under it with no weight at all. Two arms are
 * brought down. The moons come down with them, one, and one, and one, half into the ground, in a circle, like the points of
 * a crown, with everybody inside. It's quiet; and somebody looks up. The old one's still to come.
 */
function crownofmoons() {
  const { c, t, sx, cz, tick, n } = stage();
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  // (Gravemoon's middle: a little beyond the first of them.)
  const f0 = c.victims[0];
  const [ax, az] = [f0 ? f0.hx : c.ax, f0 ? f0.hz : c.az];
  const [fx, fz] = [ax + sx * 3, az + cz * 3];
  const FX = (d: number, e = 0) => fx + sx * d + cz * e;
  const FZ = (d: number, e = 0) => fz + cz * d - sx * e;
  c.mem[1] ??= ground(fx, fz);
  const gF = c.mem[1];
  const lens = (d: number, e: number, h: number, low = 0.8) => ({ x: FX(d, e), y: Math.max(ground(FX(d, e), FZ(d, e)) + low, gF + h), z: FZ(d, e) });
  const HUB = { x: FX(34), y: gF + 92, z: FZ(34) };
  const gone = sm(seg(M.end - 1.2, M.end - 0.05));
  dark((t < M.blow ? lerp(0.5, 0.72, seg(0, M.out)) : 0.66) * (1 - gone), NIGHT);
  slow(t < M.blow ? 0.03 : lerp(0.1, 0.55, seg(M.clear, M.end)));
  if (t < M.end - 0.06) apart();
  showAll();
  if (on(0)) act('Idle', M.end, true);

  // ---- The caster: under it, looking at their hand; then out over the edge of things; and down.
  const away = t >= M.heart;
  const flown = away ? 1 - sm(seg(M.clear + 0.1, M.clear + 1.1)) : 0;
  pose(flow(t, [[0, LOOKED], [M.toss - 0.42, LOOKED], [M.toss - 0.12, HEFTED], [M.toss, HEFTED], [M.toss + 0.12, THREW], [M.heart - 0.02, THREW], [M.heart, HOVERED, 'cut'], [M.under + 0.2, HOVERED], [M.arms - 0.05, LIFTED], [M.arms + 0.12, LIFTED], [M.first, BROUGHT], [M.last, BROUGHT], [M.hush + 0.35, ONE_UP], [M.drop - 0.06, ONE_UP], [M.drop + 0.1, CLOSED], [M.clear, CLOSED], [M.clear + 0.4, HOVERED], [M.clear + 1.05, HOVERED], [M.clear + 1.35, STOOD], [M.end, STOOD]] as Beat[]));
  if (away) stand(FX(-OUT - 6.5), FZ(-OUT - 6.5), c.yaw, flown * (3.4 + 0.18 * Math.sin(t * 1.6)));
  else stand(ax - sx * 1.5, az - cz * 1.5, c.yaw);
  const p = st.p;
  const h = grip();

  // ---- A spark of gold in the palm.
  if (t < M.toss) {
    const k = sm(seg(M.spark, M.toss - 0.3));
    const s = prop(2, 'newstar', h.x + sx * 0.1, h.y + 0.1, h.z + cz * 0.1, 0.03 + 0.06 * k, seg(M.spark, M.spark + 0.25), GOLD);
    [s.h, s.k] = [0.35, 0];
    light(h.x + sx * 0.5, h.y + 0.1, h.z + cz * 0.5, 0.5 + 0.7 * k, 4, 0.08, GOLD);
    if (tick(14)) gold(h.x, h.y + 0.2, h.z, 2, 0.6, 0.08, 0.6);
  }
  if (on(M.spark)) sound('shimmer', p.x, p.z, 80, 0.9);

  // ---- The sky goes; and there's all that.
  const came = seg(M.out, M.out + 0.9);
  if (came > 0) {
    const s = propTo(0, 'cosmos', 0, 0, 0, sx * 30, 60, cz * 30, 1, 1 - gone);
    [s.h, s.k, s.m] = [0.05 + 0.95 * easeOut(came), 0.7 * easeOut(seg(M.blow, M.blow + 0.4)) * (1 - 0.6 * seg(M.clear, M.end)), 0.03 * t];
    const lit = 1 - 0.55 * seg(M.under, M.arms) * (1 - seg(M.blow, M.clear));
    const g = prop(1, 'galaxy', HUB.x, HUB.y, HUB.z, 58 * (0.7 + 0.3 * easeOut(came)), sm(came) * lit * (1 - gone), VIOLET);
    [g.m, g.k, g.h] = [0.5 * t + 1.2 * easeIn(seg(M.toss, M.heart)), 0.12 * Math.sin(Math.PI * seg(M.heart, M.heart + 0.7)), Math.max(0.6 * Math.exp(-3 * Math.max(0, t - M.heart)) * (t > M.heart ? 1 : 0), 0.8 * seg(M.blow, M.blow + 0.5))];
    [g.nx, g.ny, g.nz] = [-sx * 0.42, -0.86, -cz * 0.42];
  }
  if (on(M.out)) {
    sound('portal_open', fx, fz, 160, 1);
    sound('gather', fx, fz, 160, 0.8);
    flash(0.3);
    shake(0.5);
  }

  // ---- The stone moon: hung there; thrown.
  const y0 = gF + lerp(80, 47, easeIn(clamp01((CAME + Math.min(t, M.toss) - BEGAN) / (BROKEN - BEGAN))));
  if (t < M.heart) {
    const k = seg(M.toss, M.heart);
    const q = 0.25 * k + 0.75 * k * k;
    const m = prop(3, 'moon', lerp(fx, HUB.x, q), lerp(y0, HUB.y, easeOut(k)), lerp(fz, HUB.z, q), 26 * lerp(1, 0.18, q), 1, '#ff6a2a');
    [m.h, m.k, m.m] = [0.24 + 0.5 * k, 0.25, 0];
    if (k > 0 && tick(30)) sparks(m.x, m.y, m.z, 6, 6, { life: 1.1, size: 1.3, color: PALE, fadeTo: '#ff7a2a', gravity: 0, drag: 0.8, spread: 6 * (1 - q) });
  }
  if (on(M.toss)) {
    sound('cast_whoosh', p.x, p.z, 160, 1);
    sound('boom', p.x, p.z, 160, 0.9);
    shake(1.2);
    punch(0.9);
    lines(0.6);
    shock(p.x, p.z, 26, 0.7, 0, PALE);
    gold(h.x, h.y + 0.3, h.z, 30, 7);
  }

  // ---- A light in the middle of it; and there are eight.
  const strike = (frac: number, size = 1.9) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, GOLD);
  });
  if (on(M.heart)) {
    frame(0.07, '#fff4d8');
    flash(0.9);
    impact(0.12);
    shake(1.4);
    sound('explosion', fx, fz, 180, 0.9);
    sound('cast_light', fx, fz, 180, 1);
    sound('appear', fx, fz, 180, 1);
  }
  if (t >= M.heart && t < M.heart + 1.5) {
    const k = seg(M.heart, M.heart + 1.5);
    const w = prop(4, 'nova', HUB.x, HUB.y, HUB.z, 40, 1 - seg(M.heart + 1, M.heart + 1.5), GOLD);
    [w.h, w.nx, w.ny, w.nz] = [k, -sx * 0.42, -0.86, -cz * 0.42];
  }
  const landing = (i: number) => M.first + ((M.last - M.first) * ((i * 3) % 8)) / 7; // (never the next one round)
  const RING = gF + 30;
  if (t >= M.heart) MOONS.forEach((w, i) => {
    const born = easeOut(seg(M.heart + 0.03 * i, M.ring));
    // (Its last turn's slowed so each stops over its own place.)
    const turned = 0.42 * (Math.min(t, M.first) - M.first);
    const a = (i / 8) * TAU + TAU / 16 + turned;
    const at = landing(i);
    const k = easeIn(seg(at - 0.5, at));
    const [gx, gz] = [FX(Math.cos(a) * OUT, Math.sin(a) * OUT), FZ(Math.cos(a) * OUT, Math.sin(a) * OUT)];
    const r = w.r;
    const rest = Math.min(ground(gx, gz), gF + 3) + r * 0.16;
    const x = lerp(HUB.x, gx, born);
    const z = lerp(HUB.z, gz, born);
    const high = RING + 5.5 * Math.sin(a + 0.6) + 0.5 * Math.sin(t * 1.1 + i);
    const y = t < at ? lerp(lerp(HUB.y, high, born), rest, k) : rest;
    if (t < M.blow + 0.12) {
      // (All of them, lit from inside, when it's time.)
      const glow = seg(M.drop, M.blow);
      const m = propTo(5 + i, w.kind, x, y, z, HUB.x, HUB.y, HUB.z, r * (0.2 + 0.8 * born), 1, w.color);
      if (w.kind === 'world') [m.k, m.m, m.h] = [t < at ? 0.5 * t + i : 0.5 * at + i, w.m, 0];
      else [m.m, m.k, m.h] = [i + (t < at ? 0.2 * t : 0.2 * at), glow, 0];
      if (glow > 0) card({ tile: 'light', x, y, z, size: r * (1.6 + glow), life: 0.05, face: 'camera', color: GOLD, alpha: 0.45 * glow, hot: 0.6 });
      if (k > 0 && t < at && tick(30)) sparks(x, y + r * 0.4, z, 5, 3, { life: 0.8, size: 0.9, color: PALE, fadeTo: w.color, gravity: -4, drag: 0.6, spread: r * 0.35 });
    }
    if (on(at)) {
      crush(gx, gz, r * 0.75);
      crater(gx, gz, r * 0.62);
      shock(gx, gz, 17, 0.55, 0, PALE, 'puffRing');
      shock(gx, gz, 12, 0.5, 0, w.color);
      sparks(gx, rest + 0.5, gz, 18, 10, { life: 0.9, size: 0.4, color: '#d8c8a8', fadeTo: '#5a4a38', gravity: 14, drag: 0.6 }, true);
      card({ tile: 'smoke', smoke: true, x: gx, y: rest + 1, z: gz, size: r * 1.2, grow: 2, life: 0.9, alpha: 0.4, color: '#8d8296' });
      light(gx, rest + 3, gz, 9, 24, 0.4, w.color);
      shake(0.85);
      punch(0.3);
      strike(0.018, 1.2);
      sound('slam', gx, gz, 140, 0.9);
      if (i % 2) sound('rumble', gx, gz, 140, 0.8);
    }
  });
  if (on(M.arms + 0.15)) {
    sound('swing_heavy', p.x, p.z, 120, 1);
    sound('dive', fx, fz, 160, 0.9);
  }

  // ---- Those caught.
  each((v: CutVictim, i) => {
    if (t >= M.blow) return;
    const a = i * 2.4 + 0.6;
    const r = Math.min(6.5, 1.4 + 1.25 * Math.sqrt(i));
    const [x, z] = [FX(Math.cos(a) * r, Math.sin(a) * r), FZ(Math.cos(a) * r, Math.sin(a) * r)];
    if (t < M.heart) {
      // (In the rock, where Gravemoon has them.)
      hold(v, lerp(fx, HUB.x, seg(M.toss, M.heart)), lerp(y0, HUB.y, easeOut(seg(M.toss, M.heart))), lerp(fz, HUB.z, seg(M.toss, M.heart)), true, 1, 0.5);
      v.stance = null;
      return;
    }
    const down = easeIn(seg(M.arms + 0.15 + 0.05 * (i % 5), M.first + 0.12 + 0.05 * (i % 5)));
    const high = 9 + 7 * rnd(i, 2) + 0.7 * Math.sin(t * 0.9 + i * 2);
    hold(v, x, lerp(gF + high, ground(x, z), down), z, false, 0.5 * (1 - down) * (i % 2 ? 1 : -1));
    v.roll = (1 - down) * (0.9 * Math.sin(t * 0.6 + i * 1.7) + 0.5 * Math.sin(i * 2.1));
    v.stance = flow(t, v.big ? [[0, HUNG], [M.heart, COWED], [M.blow, COWED]] : [[0, HUNG], [M.first, HUNG], [M.first + 0.4, COWED], [M.blow, COWED]]);
  });
  if (on(M.ring)) strike(0.12, 1.8);
  if (t > M.heart && t < M.arms && tick(12)) {
    const [d, e] = [(rnd(n, 1) - 0.5) * 34, (rnd(n, 2) - 0.5) * 34];
    sparks(FX(d, e), gF + 1 + 22 * rnd(n, 3), FZ(d, e), 1, 0.3, { life: 2.4, size: 0.2, color: '#ffffff', fadeTo: rnd(n, 4) > 0.5 ? GOLD : VIOLET, gravity: -0.6, drag: 0.6 });
  }
  if (t > M.heart && t < M.blow) light(fx, gF + 18, fz, 9, 46, 0.08, '#d8ccff');

  // ---- And the old one.
  if (t > M.hush - 0.1 && t < M.blow + 0.05) {
    const k = easeIn(seg(M.drop, M.blow));
    const near = sm(seg(M.hush - 0.1, M.drop));
    const y = lerp(gF + 76 - 10 * near, gF + 5, k);
    const m = prop(3, 'moon', fx, y, fz, 25, sm(seg(M.hush - 0.1, M.hush + 0.3)), '#ffb648');
    [m.h, m.k, m.m] = [0.14 + 0.7 * easeIn(seg(M.hush, M.blow)), 0.35 - 0.25 * seg(M.hush, M.blow), 0];
    if (k > 0 && tick(30)) sparks(fx, y + 9, fz, 10, 7, { life: 0.8, size: 1.4, color: PALE, fadeTo: '#ff8a2a', gravity: -8, drag: 0.5, spread: 9 });
  }
  if (on(M.hush)) {
    sound('gather', fx, fz, 180, 1);
    sound('rumble', fx, fz, 180, 0.7);
  }
  if (on(M.drop)) {
    sound('dive', fx, fz, 180, 1);
    sound('cast_whoosh', p.x, p.z, 180, 1);
  }
  if (t > M.drop && t < M.blow) shake(0.4 + 0.6 * seg(M.drop, M.blow));

  if (on(M.blow)) {
    frame(0.1, '#fff8e4');
    impact(0.24);
    flash(1);
    punch(1.8);
    shake(2.3);
    crush(fx, fz, 15);
    crater(fx, fz, 10);
    shock(fx, fz, 84, 1.5, 0, PALE);
    shock(fx, fz, 54, 1.2, 0.18, GOLD, 'ring');
    light(fx, gF + 9, fz, 36, 110, 1.4, GOLD);
    gold(fx, gF + 6, fz, 70, 18, 0.5, 1.9);
    each((v, i) => {
      const a = i * 2.4;
      if (!v.big) [v.x, v.z] = [FX(Math.cos(a) * 2.5, Math.sin(a) * 2.5), FZ(Math.cos(a) * 2.5, Math.sin(a) * 2.5)];
      v.y = ground(v.x, v.z) + (v.big ? 0 : 0.4);
      v.roll = 0;
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, PALE);
      fling(v, fx, fz, 9 + (i % 3) * 2, 12 + (i % 2) * 3, 0.15);
    });
    sound('explosion', fx, fz, 200, 1);
    sound('finisher', fx, fz, 200, 1);
    sound('boom', fx, fz, 200, 1);
  }
  // (Each goes as a star does, one round after another.)
  if (t > M.blow) {
    const w0 = prop(4, 'nova', fx, gF + 6, fz, 38, 1 - seg(M.blow + 1.2, M.blow + 1.7), GOLD);
    [w0.h, w0.nx, w0.ny, w0.nz] = [seg(M.blow, M.blow + 1.7), 0, 1, 0];
    MOONS.forEach((w, i) => {
      const at = M.blow + 0.12 + 0.07 * i;
      if (t < at || t > at + 1.1) return;
      const a = (i / 8) * TAU + TAU / 16;
      const [gx, gz] = [FX(Math.cos(a) * OUT, Math.sin(a) * OUT), FZ(Math.cos(a) * OUT, Math.sin(a) * OUT)];
      const q = prop(5 + i, 'nova', gx, gF + 3, gz, 13, 1 - seg(at + 0.7, at + 1.1), w.color);
      [q.h, q.nx, q.ny, q.nz] = [seg(at, at + 1.1), Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5];
      if (on(at)) {
        shake(0.6);
        gold(gx, gF + 4, gz, 14, 11, 0.4);
        sound(i % 2 ? 'explosion' : 'cast_light', gx, gz, 160, 0.55);
      }
    });
    // What's left of them, coming down.
    if (t < M.end - 0.7 && tick(18)) for (let i = 0; i < 2; i++) sparks(FX((rnd(n, i) - 0.5) * 50, (rnd(n, i + 4) - 0.5) * 50), gF + 9 + 10 * rnd(n, i + 8), FZ((rnd(n, i) - 0.5) * 50, (rnd(n, i + 4) - 0.5) * 50), 1, 0.3, { life: 2.2, size: 0.26, color: PALE, fadeTo: GOLD, gravity: 1.6, drag: 0.7 });
  }
  if (t > M.toss && t < M.heart) beats(M.toss + 0.2, M.heart, 3, () => sound('shimmer', fx, fz, 160, 0.6));

  // ---- The shots.
  const D0 = -4.5; // (where the caster is, before they're away)
  if (t < 1.12) {
    // The hand, and their face over it, lit from under.
    const k = sm(seg(0, 1.12));
    const e = lens(D0 + 2.6 - 0.25 * k, -0.95, 1.35, 0.7);
    camAt(e.x, Math.max(e.y, up(0.72)), e.z, FX(D0 + 0.2), lerp(up(0.66), up(0.8), k), FZ(D0 + 0.2), -4, 0.02);
    key(2.4, '#ffe2a8', 6);
  } else if (t < M.heart) {
    // From behind them: up it goes.
    const k = seg(1.12, M.heart);
    const e = lens(D0 - 7.5 - 2 * k, 1.8, 0.9, 0.5);
    camAt(e.x, e.y, e.z, FX(24), gF + lerp(46, 66, sm(k)), FZ(24), 24, 0.04);
    key(3, '#e9dcff', 11);
  } else if (t < M.under) {
    // Out in front of the caster: eight of them, coming down out of it into their ring.
    const k = sm(seg(M.heart, M.under));
    const e = lens(-41, 9 - 5 * k, 7);
    camAt(e.x, e.y, e.z, FX(8), gF + lerp(52, 27, k), FZ(8), 20, -0.03);
    key(3, '#e9dcff', 20);
  } else if (t < M.arms - 0.1) {
    // Among those hung there, looking straight up through the ring.
    const k = seg(M.under, M.arms);
    const e = lens(-9 + 1.5 * k, 2.5 * k, 3.5);
    camAt(e.x, e.y, e.z, FX(3.5), gF + 27, FZ(3.5), 24, 0.25 * k - 0.1);
    key(5, '#e9dcff', 18);
  } else if (t < M.first + 0.02) {
    // Two arms.
    const k = seg(M.arms - 0.1, M.first);
    camAt(FX(-OUT - 2.9, -1.7), up(0.15), FZ(-OUT - 2.9, -1.7), FX(-OUT - 6.5), up(lerp(0.85, 0.62, k)), FZ(-OUT - 6.5), 2, -0.05);
    key(9, '#ffe2a8', 8);
    light(FX(-OUT - 4.4, -1.5), up(0.8), FZ(-OUT - 4.4, -1.5), 5, 8, 0.08, GOLD);
  } else if (t < M.hush + 0.02) {
    // From high up: the crown.
    const k = sm(seg(M.first, M.hush));
    const a = 2.5 + 0.55 * k;
    const e = lens(Math.cos(a) * 41, Math.sin(a) * 41, lerp(17, 30, k), 3);
    camAt(e.x, e.y, e.z, fx, gF + 3, fz, 14);
    key(5, '#e9dcff', 40);
  } else if (t < M.drop + 0.12) {
    // On the ground, in the middle of it; and up.
    const k = sm(seg(M.hush, M.drop - 0.1));
    const e = lens(-11.5, -1.5, 1.4, 0.9);
    camAt(e.x, e.y, e.z, FX(lerp(4, 1, k)), gF + lerp(5, 26, k), FZ(lerp(4, 1, k)), 22, 0.05 * k);
    key(5, '#ffe2b8', 18);
  } else if (t < M.clear + 0.1) {
    const k = seg(M.drop, M.clear);
    const e = lens(-54 - 5 * k, 15, 12 + 4 * k, 3);
    camAt(e.x, e.y, e.z, fx, gF + lerp(21, 13, sm(seg(M.drop, M.blow))), fz, 16, 0.03);
  } else {
    const k = sm(seg(M.clear, M.end));
    const e = lens(-OUT - 13 - 1.5 * k, 1.9, 1.6, 0.6);
    camAt(e.x, e.y, e.z, FX(-OUT), gF + lerp(6, 11, k), FZ(-OUT), 14);
    key(3, '#ffe2b8', 9);
  }
}
defineMove('crownofmoons', 'Crown of Moons', crownofmoons, M.end, 22, 14);
setBlast('crownofmoons', 22);
