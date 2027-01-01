/* Wyrmglass: what Tidewyrm turns into when Whiteout is carried with it, and you say so in time (see duets.ts). The wyrm's come up out
   of the sea, with everybody in its coils; and one flake of snow comes down on the water. (oversea.ts has where Tidewyrm leaves
   things; props23.ts the sea and the wyrm, frozen; props33.ts what they are afterwards; snowfield.ts the snow it leaves.) */
import * as THREE from 'three';
import { act, apart, bareHands, beats, camAt, card, chip, crater, crush, dark, drain, each, easeIn, easeOut, finish, flash, fling, frame, grip, ground, hold, impact, key, lerp, light, lines, midY, on, pose, prop, punch, rnd, seg, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { HUNG } from './moves8';
import { overSea } from './oversea';
import { freshSnow } from './snowfield';
import { type Beat, flow, type Stance } from './stance';
import { along } from './wyrmway';

const ICE = '#8fe4ff';
const SNOW = '#f2fbff';
const NIGHT = '#050f1c';

const W = {
  flake: 0.15, // a flake of snow, off the end of a finger
  touch: 1.15, // on the water
  climb: 2.05, // the ice gets to the wyrm, and goes up it
  shut: 3.65, // and that's all of it
  lights: 3.9, // the northern lights come out
  flick: 5.75, // a finger
  crack: 6.0,
  hush: 6.95,
  go: 7.25, // it all comes down
  blow: 8.1, // on to the ice, and through it
  white: 8.35,
  clear: 9.0,
  end: 11.2,
};

const OFFERED: Partial<Stance> = { drop: 0.04, twist: 0.2, r: [-0.12, 0.2, 0.92], rp: 0.5, l: [0.38, -0.86, 0.02], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.12 };
const LET_GO: Partial<Stance> = { ...OFFERED, r: [-0.14, 0.06, 0.9], rp: -0.6, nod: 0.36 };
const WATCHED: Partial<Stance> = { drop: 0.03, lean: -0.12, r: [-0.4, -0.82, 0.08], l: [0.4, -0.84, 0.05], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: -0.38 };
const AIMED: Partial<Stance> = { drop: 0.04, twist: 0.25, r: [-0.08, 0.34, 0.94], rp: 0.2, l: [0.42, -0.84, -0.05], rf: [-0.32, 0, 0.2], lf: [0.32, 0, -0.16], nod: -0.12 };
const FLICKED: Partial<Stance> = { ...AIMED, lean: -0.08, twist: 0.05, r: [-0.2, 0.55, 0.82], rp: -0.5, nod: -0.2 };
const TURNED: Partial<Stance> = { drop: 0.05, r: [-0.42, -0.8, 0.18], l: [0.42, -0.82, 0.12], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.1], nod: 0.3 };
const PALM: Partial<Stance> = { drop: 0.06, twist: 0.12, r: [-0.38, -0.05, 0.64], rp: -0.8, l: [0.38, -0.86, 0.05], rf: [-0.3, 0, 0.12], lf: [0.3, 0, -0.12], nod: 0.24 };

const at = new THREE.Vector3();
const flakes = (x: number, y: number, z: number, n: number, speed: number, size = 0.16, spread = 1) => sparks(x, y, z, n, speed, { life: 1.6, size, color: '#ffffff', fadeTo: ICE, gravity: 2.5, drag: 1.4, spread });

/**
 * Wyrmglass (11.2 s, after 8.9 s of Tidewyrm). One flake of snow, let go off a fingertip, comes down on the sea; and the sea stops.
 * The ice goes out over it, waves and all, till it gets to the wyrm, and goes up it, coil by coil, with the top of it still
 * trying to get away; and into the ball of water, with everybody in it. Then there's no sound at all, and the northern lights
 * come out to look at what's been made. The caster lifts one finger, and flicks it. A crack goes out across the ice, and up. And the
 * whole of it comes down, and goes through; and when the white clears there's no sea, no wyrm, only snow.
 */
function wyrmglass() {
  const s = overSea();
  const { c, t, PX, PZ, eye, from, tick, MID, fx, fz, gF, L, ballY, sx, cz, n } = s;
  const { sim } = st;
  c.color = ICE;
  c.core = SNOW;
  bareHands();
  const land = t >= W.white; // (behind all that white the sea's gone)
  dark(land ? 0.45 * (1 - sm(seg(W.end - 1.4, W.end - 0.05))) : 0.7, NIGHT);
  drain(0.35 * sm(seg(W.shut - 0.4, W.shut + 0.3)) * (1 - seg(W.go, W.go + 0.2)));
  s.night(1, 3.6 * seg(W.end - 1.2, W.end - 0.05));
  slow(t < W.blow ? 0.03 : lerp(0.1, 0.55, seg(W.clear, W.end)));
  if (t < W.end - 0.06) apart();
  showAll();
  if (on(0)) act('Idle', W.end, true);

  // ---- The caster.
  pose(flow(t, [[0, OFFERED], [W.flake + 0.15, OFFERED], [W.flake + 0.4, LET_GO], [W.touch + 0.3, LET_GO], [W.climb, WATCHED], [W.flick - 0.75, WATCHED], [W.flick - 0.35, AIMED], [W.flick - 0.03, AIMED], [W.flick + 0.05, FLICKED], [W.go, FLICKED], [W.blow - 0.15, FLICKED], [W.blow, FLICKED], [W.clear - 0.05, TURNED, 'cut'], [W.clear + 0.5, TURNED], [W.clear + 1.1, PALM], [W.end, PALM]] as Beat[]));
  stand(c.px, c.pz, c.yaw, land ? 0 : Math.max(0, L - s.gC + (t < W.touch ? 0.12 * Math.sin(t * 1.9) : 0) - 0.02));
  const [px, pz] = [c.px, c.pz];
  const h = grip();
  c.mem[3] ??= h.x;
  c.mem[4] ??= h.y;
  c.mem[5] ??= h.z;

  // ---- The flake.
  if (t < W.touch) {
    const k = seg(W.flake + 0.25, W.touch);
    const held = t < W.flake + 0.25;
    const [x0, y0, z0] = held ? [h.x, h.y, h.z] : [c.mem[3], c.mem[4], c.mem[5]];
    if (held) [c.mem[3], c.mem[4], c.mem[5]] = [h.x, h.y, h.z];
    const f = prop(3, 'snowstar', x0 + sx * 0.12 + cz * 0.22 * Math.sin(k * 7) * k, lerp(y0 + 0.14, L + 0.06, k), z0 + cz * 0.12 - sx * 0.22 * Math.sin(k * 7) * k, 0.2, 1, SNOW);
    [f.h, f.k, f.m, f.ny] = [3, 0, t * 0.9, 0.35];
    light(f.x, f.y, f.z, 1.6, 4, 0.08, ICE);
    if (tick(16)) flakes(f.x, f.y, f.z, 1, 0.3, 0.07, 0.2);
  }
  const [tx, tz] = [PX(from + 0.95), PZ(from + 0.95)];
  if (on(W.flake)) sound('shimmer', px, pz, 60, 0.6);
  if (on(W.touch)) {
    card({ tile: 'thickRing', x: tx, y: L + 0.1, z: tz, size: 0.6, grow: 14, life: 0.7, face: 'ground', color: SNOW, hot: 0.8 });
    card({ tile: 'flare', x: tx, y: L + 0.2, z: tz, size: 3, life: 0.2, face: 'camera', hot: 1, color: SNOW });
    shake(0.4);
    sound('cast_ice', px, pz, 140, 1);
  }

  // ---- The sea, and how far it's stopped, out from where the flake came down.
  const wave = 2.8;
  const reach = t < W.touch ? 0 : 0.01 + (MID - from - 4) * seg(W.touch, W.climb) + 330 * easeIn(seg(W.climb - 0.1, W.shut));
  const broken = seg(W.crack, W.hush - 0.05);
  const split = t > W.go ? 1 : broken;
  if (!land) {
    const p = s.sea('icesea', L, reach, split, 0, 4, wave);
    [p.tx, p.tz] = [tx, tz];
  }
  // (The white line of it going out from where the flake came down, over the top.)
  if (t > W.touch && t < W.touch + 1.3) {
    const far = reach;
    for (let i = 0; i < 3; i++) {
      if (!tick(30)) break;
      const a = rnd(n, i) * 6.283;
      flakes(tx + Math.cos(a) * far, L + 0.3, tz + Math.sin(a) * far, 3, 2.5, 0.22);
    }
  }
  if (t > W.touch && t < W.shut) beats(W.touch + 0.2, W.shut, 7, (i) => sound(i % 2 ? 'cast_ice' : 'block', fx, fz, 130, 0.45));

  // ---- The wyrm: still trying, till it isn't.
  const cold = 52 * sm(seg(W.climb, W.shut));
  if (t < W.go) {
    const stop = W.climb + 0.72 * (W.shut - W.climb);
    const w = s.wyrm(99, 100, 101);
    w.p.h = w.at - 0 + 1.6 * Math.min(t, stop) + 0.9 * Math.sin(Math.min(t, stop) * 6) * seg(W.climb, W.climb + 0.6);
    w.p.ty = 0.25 * (1 - seg(W.climb, W.shut));
    w.p.ny = 1 + (t > W.climb ? cold + 0.01 : 0);
    w.p.tz = split * 0.9;
    // (What comes off the edge of it as it goes up.)
    if (t > W.climb && t < W.shut && tick(24)) for (let i = 0; i < 4; i++) {
      const a = rnd(n, i) * 6.283;
      flakes(fx + Math.cos(a) * 10.4, L + cold, fz + Math.sin(a) * 10.4, 4, 2, 0.26, 1.4);
    }
    along(0, w.p.h, at);
    c.mem[6] = at.y;
  }
  const inIce = sm(seg(W.climb + 0.72, W.shut - 0.2));
  if (t < W.go) {
    const b = s.ball(4, 1);
    b.h = 0.05 * (1 - inIce);
    b.k = inIce;
  }
  if (on(W.climb)) {
    shake(0.8);
    sound('rumble', fx, fz, 150, 0.9);
  }
  if (t > W.climb && t < W.shut) shake(0.22);
  if (on(W.shut)) {
    // That's all of it: one sound, and then none.
    card({ tile: 'ring', x: fx, y: ballY + 6, z: fz, size: 10, grow: 6, life: 0.9, face: 'camera', color: SNOW, hot: 0.8 });
    flash(0.25);
    shake(0.7);
    sound('cast_ice', fx, fz, 160, 1);
    sound('clang_big', fx, fz, 160, 0.5);
  }

  // ---- Those caught.
  const freeze = W.shut - 0.45;
  each((v, i) => {
    if (t >= W.blow) return;
    const p = s.hung(v, i, freeze);
    const k = seg(W.go + 0.02 * (i % 6), W.blow);
    hold(v, lerp(p.x, fx + (p.x - fx) * 2.2, k), lerp(p.y, L - 1, k * k), lerp(p.z, fz + (p.z - fz) * 2.2, k), false, t < freeze ? 1.1 + 0.8 * rnd(i, 6) : t < W.go ? 0 : 3);
    v.iced = t > freeze && t < W.go;
    v.stance = { ...flow(0, [[0, HUNG]]) };
  });
  const strike = (frac: number, size: number) => each((v) => {
    chip(v, frac);
    v.u.flash = Math.min(v.u.flash, 0.04);
    hitFx(vx(v), midY(v), vz(v), size, SNOW);
  });
  if (on(freeze)) strike(0.12, 2);

  // ---- What it's like after that: nothing, and the lights.
  const lights = sm(seg(W.lights - 0.5, W.lights + 1.2)) * (1 - seg(W.end - 1, W.end - 0.1));
  if (lights > 0) {
    const a = prop(8, 'northlight', fx, L - 2, fz, 100, 1, ICE);
    [a.h, a.m, a.k] = [lights, 0, 0.25 + 0.6 * seg(W.go, W.blow) * (1 - seg(W.blow, W.clear))];
  }
  if (on(W.lights)) sound('shimmer', fx, fz, 160, 0.7);
  if (t > W.shut && t < W.go && tick(14)) {
    const e = { x: fx + 40 * (rnd(n, 1) - 0.5), z: fz + 40 * (rnd(n, 2) - 0.5) };
    sparks(e.x, L + 14 + 24 * rnd(n, 3), e.z, 1, 0.3, { life: 3, size: 0.22, color: '#ffffff', fadeTo: ICE, gravity: 0.7, drag: 0.6 });
  }

  // ---- One finger.
  if (on(W.flick)) {
    sound('block', px, pz, 90, 1);
    card({ tile: 'glint', x: h.x, y: h.y + 0.1, z: h.z, size: 1.4, grow: 1.5, life: 0.16, face: 'camera', hot: 1, color: SNOW });
  }
  if (t > W.crack && t < W.hush) beats(W.crack, W.hush - 0.1, 7, (i) => {
    shake(0.3 + 0.12 * i);
    sound(i % 2 ? 'block' : 'cast_ice', fx, fz, 150, 0.6 + 0.06 * i);
    const y = L + 5 * i;
    flakes(fx + 10 * (rnd(i, 1) - 0.5), y, fz + 10 * (rnd(i, 2) - 0.5), 14, 5, 0.3, 2);
    if (i % 2) strike(0.02, 1.4);
  });

  // ---- Down it comes.
  if (on(W.go)) {
    frame(0.06, '#e6fbff');
    impact(0.12);
    flash(0.6);
    shake(1.7);
    punch(1.2);
    lines(0.7);
    strike(0.14, 2.8);
    for (let i = 0; i < 7; i++) flakes(fx + 9 * Math.cos(i * 2.4), L + 5 + 6 * i, fz + 9 * Math.sin(i * 2.4), 22, 13, 0.45, 2.5);
    sound('explosion', fx, fz, 180, 0.8);
    sound('clang_big', fx, fz, 180, 1);
    sound('cast_ice', fx, fz, 180, 1);
  }
  if (t >= W.go - 0.02 && t < W.end - 0.3) {
    const y = land ? Math.min(gF, L) : L;
    const b = prop(5, 'icebreak', fx, L, fz, 1.25, 1 - seg(W.end - 1, W.end - 0.35), ICE);
    [b.nx, b.nz, b.h, b.ty] = [sx, cz, t - W.go, y - (land ? 0.4 : 0)];
    if (t < W.blow && tick(20)) shake(0.6);
  }
  if (on(W.blow)) {
    frame(0.1, '#ffffff');
    impact(0.2);
    flash(1);
    shake(2.3);
    punch(1.6);
    crush(fx, fz, 13);
    crater(fx, fz, 7);
    shock(fx, fz, 74, 1.3, 0, SNOW);
    shock(fx, fz, 48, 1.1, 0.16, ICE, 'ring');
    light(fx, L + 6, fz, 30, 100, 1, ICE);
    each((v, i) => {
      if (v.big) Object.assign(v, { x: v.hx, y: v.hy, z: v.hz });
      finish(v, 0.45);
      v.u.flash = Math.min(v.u.flash, 0.04);
      hitFx(vx(v), midY(v), vz(v), 3.2, SNOW);
      fling(v, fx, fz, 8 + (i % 3) * 2, 10 + (i % 2) * 3, 0.1);
    });
    sound('explosion', fx, fz, 200, 1);
    sound('finisher', fx, fz, 200, 1);
    sound('clang_big', fx, fz, 200, 0.8);
  }
  // (Up it goes as snow, all the sea there was.)
  if (t > W.blow - 0.02 && t < W.end) {
    for (let i = 0; i < 3; i++) {
      const w = prop(9 + i, 'snowburst', fx, (land ? gF : L) - 0.5, fz, [34, 24, 46][i], 1 - seg(W.clear - 0.2 + 0.4 * i, W.clear + 0.9 + 0.4 * i), SNOW);
      [w.h, w.k, w.m, w.nx, w.nz] = [t - W.blow, [0.55, 0.95, 0.12][i], i * 3 + 1, 0, 0];
    }
  }

  // ---- And there's snow. (It lies as long as Whiteout's does.)
  if (on(W.white)) {
    sim.snow = freshSnow(fx, fz);
    sim.flood = undefined;
  }
  if (sim.snow && land) {
    const k = easeOut(seg(W.white, W.clear + 0.4));
    Object.assign(sim.snow, { reach: 20 + 70 * k, deep: Math.max(0.5, k), fall: 0.8 * (1 - 0.4 * seg(W.end - 2, W.end)), heap: Math.max(0.5, k), wind: [cz * 1.4, -sx * 1.4], age: 0 });
  }

  // ---- The shots.
  if (t < W.touch - 0.02) {
    // The flake, close; and down with it.
    const k = sm(seg(W.flake + 0.25, W.touch));
    camAt(PX(from + 2.5, 1.25), lerp(up(0.72), L + 0.55, k), PZ(from + 2.5, 1.25), PX(from + 0.7, 0), lerp(up(0.72), L + 0.12, k), PZ(from + 0.7, 0), -10);
    key(2.4, '#cfefff', 6);
  } else if (t < W.climb - 0.05) {
    // Low over the water, the way the ice goes.
    const k = seg(W.touch, W.climb);
    camAt(PX(lerp(from - 3, from + 1, k), 3), L + lerp(2.6, 1.7, k), PZ(lerp(from - 3, from + 1, k), 3), fx, L + lerp(3, 9, k), fz, 14, 0.04);
    key(3, '#cfefff', 9);
  } else if (t < W.shut + 0.05) {
    // Up it, as it goes.
    const k = seg(W.climb, W.shut);
    const a = -2.5 + 0.55 * k;
    camAt(fx + (cz * Math.sin(a) + sx * Math.cos(a)) * 33, L + lerp(3, 20, sm(k)), fz + (-sx * Math.sin(a) + cz * Math.cos(a)) * 33, fx, L + lerp(8, HIGHER, sm(k)), fz, 10, -0.05);
    key(7, '#cfefff', 45);
  } else if (t < W.flick - 0.45) {
    // All the way round it, slowly.
    const k = seg(W.shut, W.flick - 0.45);
    const a = -2.75 + 0.75 * k;
    const r = lerp(33, 38, k);
    camAt(fx + (cz * Math.sin(a) + sx * Math.cos(a)) * r, L + lerp(11, 7, k), fz + (-sx * Math.sin(a) + cz * Math.cos(a)) * r, fx, L + 22, fz, 16, 0.02);
    key(8, '#cfefff', 60);
  } else if (t < W.crack + 0.02) {
    const k = seg(W.flick - 0.45, W.crack);
    camAt(PX(from + 2.4 - 0.2 * k, -1.35), up(0.62), PZ(from + 2.4 - 0.2 * k, -1.35), PX(from + 0.2), up(0.74), PZ(from + 0.2), -4, 0.03);
    key(3, '#cfefff', 6);
  } else if (t < W.go) {
    // Out along it, and up.
    const k = sm(seg(W.crack, W.hush));
    camAt(PX(MID - 27, -7), L + lerp(2.2, 4, k), PZ(MID - 27, -7), fx, L + lerp(2, 23, k), fz, 12, lerp(0, 0.05, k));
    key(7, '#cfefff', 45);
  } else if (t < W.clear) {
    const k = seg(W.go, W.clear);
    camAt(PX(MID - 47 - 4 * k, 15), L + 8, PZ(MID - 47 - 4 * k, 15), fx, L + lerp(22, 9, sm(seg(W.go, W.blow))), fz, 14, -0.04);
  } else {
    // And them, in the snow.
    const k = sm(seg(W.clear, W.end));
    const e = eye(from + 3.7 - 0.8 * k, 1.9 - 0.4 * k, 1.05, 0.7);
    camAt(e.x, Math.max(e.y, up(0.45), ground(e.x, e.z) + 1), e.z, PX(from), up(0.68), PZ(from), 6);
    key(3, '#dff4ff', 7);
  }
}
/** Where the ball of water is, near enough, over the sea. */
const HIGHER = 24;
defineMove('wyrmglass', 'Wyrmglass', wyrmglass, W.end, 22, 14);
setBlast('wyrmglass', 40);
