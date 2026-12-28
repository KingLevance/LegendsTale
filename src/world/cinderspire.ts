/* Cinderspire: what Pyre Beast turns into when Cyclone is carried with it, and you say so in time (see duets.ts). The
   phoenix has gone over on its beak, high over the clouds; and this time the wind goes down with it. (phoenixway.ts has the way it
   flies; props33.ts the whirlwind.) */
import { act, apart, bareHands, beats, bonus, camAt, card, chip, crater, crush, type CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, propTo, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, tumble, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage } from './moves8';
import { CLOUDS, PB, R, saddle, wayAt } from './phoenixway';
import { fires } from './spells';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const GOLD = '#ffb02a';
const PALE = '#fff2c0';
const EMBER = '#ff5a14';
const WIND = '#f1e2d8';
const DUSK = '#42040f';
/** How tall it stands. */
const TALL = 64;

const C = {
  under: 1.2, // through the clouds
  foot: 1.5, // a rope of wind lets itself down out of them
  touch: 2.55, // it's on the ground
  enter: 2.85, // the phoenix comes down the inside of it
  lit: 3.2, // and it's fire, from the top to the bottom
  land: 3.95, // the caster comes down outside
  wide: 4.55,
  hands: 5.7, // two hands, brought together
  thin: 6.5, // it's a thread
  hush: 6.65,
  blow: 7.5, // and it opens
  open: 9.0,
  end: 10.9,
};

const SENT: Partial<Stance> = { lean: -0.2, r: [-0.15, 0.1, 0.98], rp: 0.6, l: [0.8, 0.2, -0.3], rf: [-0.25, -0.85, 0.3], lf: [0.28, -0.7, 0.45], hang: 1, nod: 0.35 };
const WOUND: Partial<Stance> = { lean: 0.2, twist: 0.7, r: [0.2, 0.85, 0.4], l: [0.7, 0.4, -0.5], rf: [-0.35, -0.8, -0.3], lf: [0.4, -0.7, 0.3], hang: 1, nod: 0.3 };
const SPREAD: Partial<Stance> = { lean: 0.15, r: [-0.85, 0.35, 0.05], l: [0.85, 0.35, 0.05], rf: [-0.4, -0.75, -0.35], lf: [0.4, -0.75, -0.35], hang: 1, nod: -0.4 };
const LANDED: Partial<Stance> = { drop: 0.8, lean: 0.75, twist: 0.15, r: [-0.35, -0.82, 0.4], l: [0.7, 0.05, -0.45], rf: [-0.36, 0, -0.42], lf: [0.44, 0, 0.4], nod: -0.1 };
const DROVE: Partial<Stance> = { drop: 0.42, lean: -0.12, twist: -0.15, r: [-0.7, 0.4, 0.62], l: [0.7, 0.45, 0.62], rp: -0.4, lp: -0.4, rf: [-0.44, 0, -0.32], lf: [0.44, 0, 0.34], nod: -0.4 };
const PRESSED: Partial<Stance> = { drop: 0.5, lean: 0.12, r: [-0.05, 0.1, 0.88], l: [0.05, 0.1, 0.88], rf: [-0.44, 0, -0.32], lf: [0.44, 0, 0.34], nod: 0.1 };
const HUSHED: Partial<Stance> = { ...PRESSED, drop: 0.3, lean: 0.02, r: [-0.05, 0.02, 0.72], l: [0.05, 0.02, 0.72], nod: 0.28 };
const OPENED: Partial<Stance> = { drop: 0.25, lean: -0.22, r: [-0.92, 0.34, -0.05], l: [0.92, 0.34, -0.05], rf: [-0.46, 0, -0.26], lf: [0.46, 0, 0.3], nod: -0.6 };
const STOOD: Partial<Stance> = { drop: 0.03, r: [-0.36, -0.86, 0.05], l: [0.36, -0.86, 0.05], rf: [-0.26, 0, 0.08], lf: [0.26, 0, -0.08], nod: -0.42 };
const COWED: Partial<Stance> = { drop: 0.5, lean: 0.3, r: [-0.35, 0.5, 0.4], l: [0.3, 0.6, 0.35], rf: [-0.45, 0, 0.2], lf: [0.45, 0, -0.25], nod: -0.3 };

const glow = (x: number, y: number, z: number, n: number, speed: number, size = 0.3, life = 1.2) => sparks(x, y, z, n, speed, { life, size, color: PALE, fadeTo: EMBER, gravity: -2, drag: 0.9 });
const dust = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 1.1, size: 1.1, grow: 2, color: '#a08a78', alpha: 0.4, gravity: -0.4, drag: 1.6, glow: false }, true);

/**
 * Cinderspire (10.9 s, after 10.4 s of Pyre Beast). The caster steps off, over the clouds; but turns as they go, with an arm, and the
 * wind turns with it, round the bird, and goes down through the clouds with it. From under them: a pale rope of it lets itself down,
 * and touches. Then there's a light, high up inside. It's fire, all sixty metres, from the top to the bottom, with everybody going
 * round in it, and the phoenix climbing round the outside. The caster's come down in front of it, both hands up; brings them
 * together; and it draws in, till it's one white thread between the ground and the sky, without a sound. And they let go.
 */
function cinderspire() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, tick, n } = stage();
  c.color = GOLD;
  c.core = PALE;
  bareHands();
  const AT = Math.min(from, -15);
  const g1 = ground(c.px, c.pz);
  const level = g1 - g0;
  const over = t < C.under;
  const out = 1 - sm(seg(C.end - 1.1, C.end - 0.05));
  const hushed = t > C.hush && t < C.blow ? 1 : 0;
  const opened = easeOut(seg(C.blow, C.blow + 0.5));
  dark((0.5 + 0.26 * sm(seg(C.hands, C.thin)) * (1 - opened)) * out, DUSK);
  slow(t < C.blow ? 0.03 : lerp(0.12, 0.6, seg(C.blow + 0.7, C.end)));
  if (t < C.end - 0.06) apart();
  showAll();
  if (on(0)) act('Idle', C.end, true);

  // ---- The end of the day.
  const day = prop(1, 'emberdusk', PX(0), g0, PZ(0), 1, out, GOLD);
  [day.nx, day.nz, day.m] = [-sx * 0.92 + cz * 0.4, -cz * 0.92 - sx * 0.4, over ? 1 : 0];
  [day.tx, day.ty, day.tz] = [sx * 15, 44, cz * 15];
  day.k = over ? 0 : t < C.enter ? 0 : t < C.blow ? 0.45 * easeOut(seg(C.enter, C.lit)) * (1 - 0.8 * seg(C.hands, C.thin)) : lerp(1, 0.5, seg(C.blow + 0.5, C.open));

  // ---- The caster.
  const mine: Beat[] = [[0, SENT], [0.12, SENT], [0.42, WOUND], [0.72, SPREAD], [C.land - 0.05, SPREAD], [C.land + 0.08, LANDED], [C.land + 0.35, LANDED], [C.wide, DROVE], [C.hands, DROVE], [C.thin - 0.05, PRESSED], [C.hush + 0.1, HUSHED], [C.blow - 0.06, HUSHED], [C.blow + 0.1, OPENED], [C.open, OPENED], [C.open + 0.7, STOOD], [C.end, STOOD]];
  pose(flow(t, mine));
  const yaw0 = c.yaw;
  if (over) {
    // Up off its back, turned right round once, and falling after it.
    const w0 = wayAt(PB.tip, from, level, 1);
    const s0 = saddle(PB.tip, yaw0, w0.climb, w0.lean, R);
    stand(PX(w0.d, w0.e) + s0.x + sx * 2 * t, PZ(w0.d, w0.e) + s0.z + cz * 2 * t, yaw0 + TAU * easeOut(seg(0.2, 0.85)));
    c.lift = g0 + w0.h + s0.y + 5 * t - 7.5 * t * t - st.p.y;
    tumble(0.7 * sm(seg(0.55, 1.1)), 0);
  } else {
    stand(PX(AT), PZ(AT), yaw0);
    const k = seg(C.land - 1, C.land);
    c.lift = t < C.land ? 26 * (1 - k) * (1 - 0.35 * k) : 0;
    c.hidden = t < C.land - 1;
  }
  const p = st.p;

  // ---- Over the clouds: it goes down, and the wind with it.
  if (over) {
    const w = wayAt(PB.tip + t, from, level, 1);
    const [bx, by, bz] = [PX(w.d, w.e), g0 + w.h, PZ(w.d, w.e)];
    const cp = Math.cos(w.climb);
    const bird = propTo(0, 'phoenix', bx, by, bz, bx + sx * cp * 9, by + Math.sin(w.climb) * 9, bz + cz * cp * 9, R, 1, GOLD);
    [bird.h, bird.m, bird.ny, bird.nz] = [PB.tip + t, w.lean, 1, -1];
    light(bx, by, bz, 15, 30, 0.08, GOLD);
    if (tick(24)) glow(bx, by, bz, 4, 2.4, 0.34);
    const s = prop(2, 'cloudsea', PX(10), g0 + CLOUDS, PZ(10), 1, 1, GOLD);
    [s.nx, s.nz, s.tx, s.tz] = [day.nx, day.nz, PX(14), PZ(14)];
    s.k = 0.95 * seg(0.55, 0.8);
    s.h = 9 * easeOut(seg(0.7, 1.15));
    const k = sm(seg(0.3, 0.95));
    const wind = prop(3, 'pyrespire', PX(14), g0 + CLOUDS - 7, PZ(14), 2.2 + 2 * k, 0.75 * k, WIND);
    [wind.h, wind.nx, wind.m, wind.k, wind.ny, wind.nz] = [10 + 17 * k, 5 + 6 * k, 5 * t * t + 2 * t, 0, 0, 0.6];
    if (tick(20) && t > 0.35) {
      const a = t * 9;
      sparks(PX(14) + Math.sin(a) * 7, g0 + CLOUDS + 2, PZ(14) + Math.cos(a) * 7, 3, 4, { life: 1.3, size: 2.4, grow: 2, color: '#f0a878', alpha: 0.3, gravity: -3, drag: 1.3, glow: false });
    }
    if (on(0.02)) sound('cast_whoosh', bx, bz, 160, 1);
    if (on(0.3)) sound('cast_wind', bx, bz, 160, 1);
    if (on(0.72)) {
      sound('dive', PX(14), PZ(14), 160, 1);
      sound('boom', PX(14), PZ(14), 160, 0.8);
      shake(0.7);
      glow(PX(14), g0 + CLOUDS + 1, PZ(14), 40, 10, 0.4, 1.5);
    }
  }

  // ---- What stands on the ground.
  const down = easeIn(seg(C.foot, C.touch));
  const squeeze = easeIn(seg(C.hands, C.thin));
  const fire = easeIn(seg(C.enter + 0.1, C.lit + 0.35));
  const foot = lerp(g0 + CLOUDS + 6, g0 - 0.3, down);
  // (Round and round, and faster the thinner it is; and then hardly at all.)
  const spin = 3.2 * t + 2.4 * Math.max(0, t - C.lit) + 7 * squeeze * Math.max(0, Math.min(t, C.thin) - C.hands);
  if (t > C.under && t < C.blow + 0.45) {
    const big = seg(C.lit, C.lit + 0.6);
    const burst = easeOut(seg(C.blow, C.blow + 0.45));
    const s = prop(3, 'pyrespire', PX(0), foot, PZ(0), lerp(lerp(1.1 + 2.2 * seg(C.touch, C.touch + 0.4), 5, big), 0.32, squeeze) + 14 * burst, seg(C.under, C.under + 0.35) * (1 - burst), fire > 0 ? GOLD : WIND);
    s.h = g0 + TALL - foot;
    s.nx = lerp(lerp(13, 19, big), 0.8, squeeze) + 26 * burst;
    [s.m, s.k, s.ny, s.nz] = [spin, fire, easeIn(seg(C.hands + 0.2, C.thin)), lerp(2.4, 0.15, squeeze) * down + 1.4 * (1 - down)];
  }
  if (on(C.foot)) sound('cast_wind', PX(0), PZ(0), 160, 1);
  if (on(C.touch)) {
    sound('slam', PX(0), PZ(0), 140, 0.9);
    sound('cast_whoosh', PX(0), PZ(0), 140, 1);
    shake(0.9);
    shock(PX(0), PZ(0), 24, 0.7, 0, WIND, 'puffRing');
    dust(PX(0), g0 + 0.5, PZ(0), 34, 11);
    crush(PX(0), PZ(0), 6);
  }
  if (t > C.touch && t < C.hands + 0.4) {
    shake(0.2);
    if (tick(12)) {
      const a = rnd(n, 4) * TAU;
      dust(PX(Math.cos(a) * 7, Math.sin(a) * 7), g0 + 0.4, PZ(Math.cos(a) * 7, Math.sin(a) * 7), 3, 5);
    }
    if (t > C.lit && tick(14)) {
      fires(PX(0), PZ(0), 8, 3, n % 50, 2, 0.8, GOLD);
      const a = rnd(n, 7) * TAU;
      glow(PX(Math.cos(a) * 11, Math.sin(a) * 11), g0 + 4 + 26 * rnd(n, 8), PZ(Math.cos(a) * 11, Math.sin(a) * 11), 3, 5, 0.42, 1.5);
    }
  }
  if (t > C.lit && t < C.blow) light(PX(0), g0 + 9, PZ(0), lerp(26, 9, squeeze), lerp(80, 34, squeeze), 0.08, GOLD);

  // ---- The phoenix: down the inside of it; then climbing, round and round the outside.
  if (t > C.enter && t < C.lit + 0.12) {
    const k = seg(C.enter, C.lit + 0.1);
    const y = g0 + lerp(TALL + 4, 2, k * k * 0.6 + k * 0.4);
    const b = propTo(0, 'phoenix', PX(0), y, PZ(0), PX(0.4), y - 9, PZ(0.4), 3.6, 1, GOLD);
    [b.h, b.k, b.ny, b.nz, b.m] = [11.3, 0.6, 2, -2, 7 * k];
    light(PX(0), y, PZ(0), 22, 40, 0.08, GOLD);
    if (tick(30)) glow(PX(0), y + 3, PZ(0), 6, 3, 0.5);
  } else if (t > C.wide - 0.35 && t < C.thin) {
    const k = seg(C.wide - 0.35, C.thin);
    const a = 2.6 + 4.6 * k;
    const r = lerp(23, 7, squeeze);
    const way = a + 0.05;
    const y = g0 + lerp(9, 58, k);
    const [bx, bz] = [PX(Math.cos(a) * r, Math.sin(a) * r), PZ(Math.cos(a) * r, Math.sin(a) * r)];
    const b = propTo(0, 'phoenix', bx, y, bz, bx + PX(-Math.sin(way) * 9, Math.cos(way) * 9) - PX(0), y + 5.2, bz + PZ(-Math.sin(way) * 9, Math.cos(way) * 9) - PZ(0), 3.4, seg(C.wide - 0.35, C.wide - 0.1) * (1 - seg(C.thin - 0.12, C.thin)), GOLD);
    [b.h, b.k, b.ny, b.nz, b.m] = [6.35 + 1.1 * (t - C.wide), 0.15, 1.4, 0.8, -0.6];
    if (tick(24)) glow(bx, y, bz, 3, 2, 0.4);
  }
  const strike = (frac: number, size = 1.9) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, GOLD);
  });
  if (on(C.enter)) {
    sound('appear', PX(0), PZ(0), 160, 1);
    sound('dive', PX(0), PZ(0), 160, 1);
  }
  if (on(C.lit + 0.1)) {
    frame(0.05, '#fff0c8');
    flash(0.6);
    impact(0.1);
    shake(1.5);
    punch(1);
    lines(0.6);
    strike(0.14, 2.6);
    fires(PX(0), PZ(0), 10, 16, 40, 2.4, 1.2, GOLD);
    shock(PX(0), PZ(0), 34, 0.8, 0, PALE);
    sound('explosion', PX(0), PZ(0), 160, 1);
    sound('cast_fire', PX(0), PZ(0), 160, 1);
  }
  if (t > C.lit + 0.5 && t < C.hands) beats(C.lit + 0.5, C.hands, 6, (i) => {
    strike(0.022, 1.3);
    sound('cast_fire', PX(0), PZ(0), 150, i % 2 ? 0.7 : 0.5);
  });

  // ---- Those caught: up into it, and round.
  const put = (v: CutVictim, x: number, y: number, z: number) => (v.big ? seize(v, x, y, z) : hold(v, x, y, z));
  each((v, i) => {
    if (t >= C.blow) return;
    const own = C.touch + 0.1 + 0.07 * (i % 7);
    const k = sm(seg(own, own + 1.5));
    const [ox, oz] = [v.hx - PX(0), v.hz - PZ(0)];
    const a0 = Math.atan2(ox * cz - oz * sx, ox * sx + oz * cz);
    const y = lerp(0, (v.big ? 9 : 7) + 17 * rnd(i, 2), k) + 1.2 * k * Math.sin(t * 2.1 + i * 2);
    const wide = lerp(Math.min(16, Math.hypot(ox, oz)), 5.5 + 0.2 * y + 2.2 * rnd(i, 3), sm(seg(own, own + 0.7)));
    const r = lerp(wide, 0.5 + 0.3 * rnd(i, 3), squeeze);
    const a = a0 + (3.4 + 0.9 * rnd(i, 4)) * Math.max(0, t - own) * lerp(0.5, 1, k) + 4 * squeeze * Math.max(0, Math.min(t, C.thin) - C.hands);
    const [x, z] = [PX(Math.cos(a) * r, Math.sin(a) * r), PZ(Math.cos(a) * r, Math.sin(a) * r)];
    put(v, x, t < own ? v.hy : lerp(v.hy, g0 + y, Math.max(k, 0.01)), z);
    v.roll = 0.8 * k * Math.sin(t * 2.3 + i * 1.7);
    if (k > 0.02) v.u.yaw = a + yaw0;
    v.stance = flow(t, [[0, FLAT], [C.under, FLAT], [C.under + 0.35, CRANED], [C.touch - 0.35, CRANED], [C.touch - 0.1, COWED], [own, COWED], [own + 0.15, HUNG], [C.blow, HUNG]]);
  });

  // ---- Drawn in: a thread, and not a sound.
  if (on(C.hands)) sound('gather', PX(0), PZ(0), 160, 1);
  if (on(C.hands + 0.15)) sound('charge', p.x, p.z, 120, 0.8);
  if (t > C.hands && t < C.thin) {
    shake(0.3 + 0.5 * squeeze);
    if (tick(20)) {
      const a = rnd(n, 1) * TAU;
      const y = g0 + 2 + 20 * rnd(n, 2);
      sparks(PX(Math.cos(a) * 9, Math.sin(a) * 9), y, PZ(Math.cos(a) * 9, Math.sin(a) * 9), 4, -7, { life: 0.6, size: 0.35, color: PALE, fadeTo: GOLD, drag: 0.2, spread: 3 });
    }
  }
  if (on(C.thin)) {
    flash(0.3);
    strike(0.08, 1.6);
    card({ tile: 'thickRing', x: PX(0), y: g0 + 0.15, z: PZ(0), size: 2, grow: 16, life: 0.6, face: 'ground', color: PALE, hot: 0.8 });
  }
  if (hushed && tick(10)) glow(PX(0), g0 + 3 + 9 * rnd(n, 3), PZ(0), 1, 0.7, 0.16, 1);

  // ---- And they let go.
  if (on(C.blow)) {
    frame(0.1, '#fff6d8');
    impact(0.22);
    flash(1);
    punch(1.7);
    shake(2.2);
    crush(PX(0), PZ(0), 15);
    crater(PX(0), PZ(0), 8);
    shock(PX(0), PZ(0), 80, 1.4, 0, PALE);
    shock(PX(0), PZ(0), 52, 1.2, 0.18, GOLD, 'ring');
    light(PX(0), g0 + 9, PZ(0), 36, 110, 1.4, GOLD);
    fires(PX(0), PZ(0), 18, 26, 80, 2.6, 1.6, GOLD);
    glow(PX(0), g0 + 8, PZ(0), 60, 16, 0.5, 1.9);
    each((v, i) => {
      const a = i * 2.4;
      v.x = v.big ? v.hx : PX(Math.cos(a) * 2.5, Math.sin(a) * 2.5);
      v.z = v.big ? v.hz : PZ(Math.cos(a) * 2.5, Math.sin(a) * 2.5);
      v.y = ground(v.x, v.z) + (v.big ? 0 : 0.5);
      v.roll = 0;
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.4, PALE);
      fling(v, PX(0), PZ(0), 9 + (i % 3) * 2, 12 + (i % 2) * 3, 0.15);
    });
    sound('explosion', PX(0), PZ(0), 200, 1);
    sound('finisher', PX(0), PZ(0), 200, 1);
    sound('boom', PX(0), PZ(0), 200, 1);
  }
  if (t >= C.blow) {
    // Three rings of it, one after another; the ground black after them; and the bird, up out of the top.
    for (let i = 0; i < 3; i++) {
      const k = seg(C.blow + 0.16 * i, C.blow + 1.5 + 0.2 * i);
      if (k <= 0 || k >= 1) continue;
      const f = prop(4 + i, 'firewall', PX(0), g0, PZ(0), 3 + (36 - 9 * i) * easeOut(k), 1, GOLD);
      [f.h, f.k] = [(8 - 1.6 * i) * (1 - 0.4 * k), easeIn(k)];
    }
    const b = prop(8, 'blackland', PX(0), g0, PZ(0), 34, out, EMBER);
    [b.h, b.k] = [easeOut(seg(C.blow, C.blow + 1)), 1 - 0.75 * seg(C.open, C.end)];
    const k = seg(C.blow, C.open);
    const wheel = Math.max(0, t - C.open);
    const a = 0.5 + 0.62 * wheel;
    const q = sm(seg(C.open - 0.6, C.open + 0.7));
    const y = g0 + lerp(4 + 46 * easeOut(k), 33, q);
    const [bd, be] = [lerp(0, 12 * Math.cos(a), q), lerp(0, 17 * Math.sin(a), q)];
    const size = lerp(lerp(3, 8.2, easeOut(seg(C.blow, C.blow + 0.4))), 5, q);
    const [hd, he] = [-12 * Math.sin(a) * q, 17 * Math.cos(a) * q];
    const bird = propTo(0, 'phoenix', PX(bd, be), y, PZ(bd, be), PX(bd + hd + 0.4, be + he), y + 12 * (1 - q) + 0.5, PZ(bd + hd + 0.4, be + he), size, 1 - seg(C.end - 0.9, C.end - 0.15), GOLD);
    [bird.h, bird.k, bird.ny, bird.nz, bird.m] = [5.75 + 0.85 * (t - C.blow), 0.5 * (1 - k), 1, 1 - q, -0.35 * q];
    light(PX(bd, be), y, PZ(bd, be), 24, 70, 0.08, GOLD);
    if (tick(20)) glow(PX(bd, be), y - 2, PZ(bd, be), 5, 4, 0.5, 2);
    if (tick(12)) glow(PX((rnd(n, 1) - 0.5) * 44, (rnd(n, 2) - 0.5) * 44), g0 + 1, PZ((rnd(n, 1) - 0.5) * 44, (rnd(n, 2) - 0.5) * 44), 2, 2, 0.24, 2.4);
    if (t < C.blow + 1.3 && tick(8)) shake(0.4);
    if (on(C.blow + 0.85)) {
      sound('appear', PX(0), PZ(0), 200, 1);
      // (All the burning still to come of it, there and then, as in Pyre Beast.)
      each((v) => {
        const owed = v.u.burn * v.u.burnDps;
        if (owed >= 1 && v.full > 0) bonus(v, owed / v.full, false);
        v.u.burn = v.u.burnDps = 0;
      });
    }
  }

  // ---- The caster, come down.
  if (on(C.land)) {
    sound('slam', p.x, p.z, 80, 0.8);
    shake(0.4);
    shock(p.x, p.z, 7, 0.5, 0, PALE, 'puffRing');
    dust(p.x, p.y + 0.2, p.z, 12, 5);
  }

  // ---- The shots.
  if (over) {
    // Off to the side, and above: the bird going down, the wind going after it.
    const k = sm(seg(0, C.under));
    camAt(PX(3 - 2 * k, -17), g0 + CLOUDS + 22 - 3 * k, PZ(3 - 2 * k, -17), PX(13), g0 + lerp(CLOUDS + 19, CLOUDS + 3, k), PZ(13), 14, 0.05);
    key(3, '#ffd9a0', 24);
  } else if (t < C.enter + 0.1) {
    // From among them, looking up at it come.
    const k = seg(C.under, C.enter + 0.1);
    const e = eye(-12.5 + 1.5 * k, 3.5, 1.3, 0.8);
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(22, 11, sm(k)), PZ(0), 16, -0.04);
    key(4, '#ffd9a0', 14);
  } else if (t < C.land - 0.12) {
    // All of it, catching.
    const k = seg(C.enter + 0.1, C.land);
    const e = eye(-33 - 3 * k, 13, 2.5, 1.2);
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(30, 23, k), PZ(0), 20, 0.03);
  } else if (t < C.wide + 0.1) {
    // The caster comes down in front of it.
    const k = sm(seg(C.land - 0.12, C.wide + 0.1));
    const e = eye(AT - 5.2 + 0.6 * k, 1.8, 0.8, 0.45);
    camAt(e.x, e.y, e.z, PX(AT + 6), g0 + lerp(4, 9, k), PZ(AT + 6), 14, 0.03);
    key(3, '#ffcf90', 8);
  } else if (t < C.hands) {
    // Round it, a long way off.
    const k = seg(C.wide + 0.1, C.hands);
    const a = 2.75 + 0.35 * k;
    const e = eye(Math.cos(a) * 47, Math.sin(a) * 47, 6 + 5 * k, 2);
    camAt(e.x, e.y, e.z, PX(0), g0 + 29, PZ(0), 16, -0.03);
  } else if (t < C.thin - 0.08) {
    // Those hands, and it between them.
    const k = seg(C.hands, C.thin);
    const e = eye(AT - 3.6 + 0.5 * k, 0.95, 1.5, 0.6);
    camAt(e.x, e.y, e.z, PX(AT + 6, -0.6), p.y + lerp(4.6, 3.6, k), PZ(AT + 6, -0.6), 8);
    key(3, '#ffcf90', 7);
  } else if (t < C.blow) {
    // One line, from the bottom of the picture to the top.
    const k = seg(C.thin, C.blow);
    const e = eye(-30 + 2 * k, 6, 3, 1.2);
    camAt(e.x, e.y, e.z, PX(0), g0 + 13, PZ(0), 6 - 3 * k);
  } else if (t < C.open + 0.15) {
    const k = seg(C.blow, C.open);
    const e = eye(-44 - 5 * k, 14, 5, 2);
    camAt(e.x, e.y, e.z, PX(0), g0 + lerp(17, 31, sm(k)), PZ(0), 20, 0.04);
  } else {
    // And whoever did it, looking up at it go round.
    const k = sm(seg(C.open, C.end));
    const e = eye(AT - 6.2 - 1.2 * k, -1.9, 0.75, 0.45);
    camAt(e.x, e.y, e.z, PX(AT + 7), up(0.6) + lerp(5.5, 7.5, k), PZ(AT + 7), 14);
    key(3, '#ffd9a0', 8);
  }
}
defineMove('cinderspire', 'Cinderspire', cinderspire, C.end, 22, 14);
setBlast('cinderspire', 22);
