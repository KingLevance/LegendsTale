/* The Hills Get Up: Worldshaker coming in on Earthdrum (see duets.ts). The drum's found the time it's been looking for, and it's a gallop; and
   the hills know it. (moves11.ts has the drum; props36.ts the hills.) */
import { act, actOn, apart, camAt, card, chip, crater, crush, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, ground, impact, key, lerp, light, lines, midY, on, pose, prop, punch, rnd, scorch, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { felt, heave } from './moves2';
import { CRANED, FLAT, HUNG, stage, WARY } from './moves8';
import { type Beat, flow, type Stance } from './stance';

const GOLD = '#ffc35a';
const PALE = '#fff0cc';
const DUST = '#cdb48c';

const RH = {
  drop: 0.35, // they come down off the drum, and the drum goes
  hills: 0.95, // what's behind the caster
  wake: 1.25,
  run: 2.05,
  mount: 3.32,
  first: 3.75, // over them
  ride: 4.4,
  back: 5.15, // and round, and over them again
  second: 6.05,
  off: 6.62,
  hush: 7.15,
  shade: 7.45, // there was one more
  blow: 8.15,
  lie: 9.0,
  end: 11.2,
};

const READY: Partial<Stance> = { drop: 0.22, lean: 0.08, r: [-0.12, -0.12, 0.68], l: [0.12, -0.12, 0.68], rf: [-0.48, 0, -0.2], lf: [0.48, 0, 0.2] };
const R_UP: Partial<Stance> = { ...READY, twist: -0.25, r: [-0.3, 0.75, 0.25], l: [0.02, -0.42, 0.66], drop: 0.3, lean: 0.2, nod: -0.05 };
const L_UP: Partial<Stance> = { ...READY, twist: 0.25, l: [0.3, 0.75, 0.25], r: [-0.02, -0.42, 0.66], drop: 0.3, lean: 0.2, nod: -0.05 };
const BOTH_UP: Partial<Stance> = { drop: 0.06, lean: -0.3, r: [-0.28, 0.95, 0.05], l: [0.28, 0.95, 0.05], rf: [-0.5, 0, -0.2], lf: [0.5, 0, 0.2], nod: -0.3 };
const BOTH_HIT: Partial<Stance> = { drop: 0.6, lean: 0.6, r: [-0.1, -0.4, 0.78], l: [0.1, -0.4, 0.78], rf: [-0.55, 0, -0.1], lf: [0.55, 0, 0.1], nod: -0.15 };
const ALOFT: Partial<Stance> = { lean: -0.35, r: [-0.6, 0.75, 0.1], l: [0.6, 0.75, 0.1], rf: [-0.35, -0.4, 0.3], lf: [0.35, -0.6, -0.3], hang: 1, nod: 0.1 };
const PATS: Partial<Stance> = { drop: 0.12, lean: 0.12, twist: 0.2, r: [-0.05, 0.1, 0.92], l: [0.36, -0.75, 0.1], rf: [-0.32, 0, 0.2], lf: [0.32, 0, -0.15], nod: 0.02 };

/** How high the herd stands at the shoulder; and the last of them. */
const TALL = 5.6;
const HILL = 12.5;

/**
 * The Hills Get Up. The roll on the drum changes: three beats and a rest, three beats and a rest. The drum goes back in the ground, and still
 * everything shakes. Behind the caster, along the edge of the world, the hills are getting to their feet. They shake off the
 * trees, and put their heads down. They come by, and the caster's up on the first of them, still playing, and the whole herd goes over
 * everybody there; and round; and over them again. The dust begins to settle. It gets dark. There was one more.
 */
function runninghills() {
  const { c, t, sx, cz, PX, PZ, g0, eye, from, n, tick } = stage();
  c.color = GOLD;
  c.core = PALE;
  const HOME = Math.min(from, -17);
  dark(t < RH.shade ? 0.5 : t < RH.blow ? lerp(0.5, 0.82, seg(RH.shade, RH.shade + 0.3)) : 0.5 * (1 - sm(seg(RH.lie + 0.6, RH.end - 0.05))), '#1c0f04');
  if (t < RH.end - 0.3) apart();
  showAll();
  slow(t < RH.blow ? 0.03 : 0.5);
  if (on(0)) act('Idle', RH.end, true);

  // ---- The herd: out along the line it was called from; and back along it.
  const gone = (u: number) => 34 * (Math.max(0, u) - 0.4 * (1 - Math.exp(-Math.max(0, u) / 0.4)));
  const forth = t < RH.back;
  const lead = forth ? -42 + gone(t - RH.run) : 33 - 34 * (t - RH.back);
  const way = forth ? 1 : -1;
  const backOf = (d: number) => ground(PX(d), PZ(d)) + TALL * (1.37 + 0.11 * Math.abs(Math.sin(t * 2.05 * Math.PI + 0.4)));

  // ---- The caster: plays; and is up on it, and plays; and is down again, for the last of it.
  const riding = t >= RH.mount && t < RH.off;
  const up1 = seg(RH.mount - 0.26, RH.mount);
  const down1 = seg(RH.off, RH.off + 0.35);
  const line: Beat[] = [];
  for (let i = 0; 0.1 + i * 0.36 < RH.off - 0.1; i++) {
    // (Three, and a rest.)
    const at = 0.1 + i * 0.36;
    line.push([at, R_UP], [at + 0.11, L_UP], [at + 0.2, R_UP], [at + 0.27, R_UP]);
  }
  line.push([RH.off, BOTH_UP], [RH.off + 0.15, ALOFT], [RH.off + 0.35, { ...BOTH_HIT, r: [-0.5, -0.2, 0.4], l: [0.5, -0.2, 0.4] }], [RH.hush, READY], [RH.shade, READY], [RH.shade + 0.25, BOTH_UP], [RH.blow - 0.08, BOTH_UP], [RH.blow, BOTH_HIT], [RH.blow + 0.5, BOTH_HIT], [RH.lie + 0.15, READY], [RH.lie + 0.7, PATS]);
  for (let i = 0; i < 4; i++) line.push([RH.lie + 0.85 + i * 0.3, { ...PATS, r: [-0.05, 0.28, 0.85] }], [RH.lie + 1 + i * 0.3, PATS]);
  const drumming = t < RH.off - 0.1;
  pose(up1 > 0 && up1 < 1 ? flow(t, [[RH.mount - 0.26, BOTH_UP], [RH.mount - 0.2, ALOFT], [RH.mount, ALOFT]]) : flow(t, line));
  const seat = lead - way * TALL * 0.2;
  if (riding) stand(PX(seat), PZ(seat), c.yaw + (forth ? 0 : Math.PI), backOf(lead) - ground(PX(seat), PZ(seat)));
  else if (t < RH.mount) {
    const d = lerp(HOME, seat, sm(up1));
    stand(PX(d), PZ(d), c.yaw, up1 > 0 ? lerp(0, backOf(lead) - ground(PX(d), PZ(d)), up1) + 6 * up1 * (1 - up1) : 0);
  } else {
    if (!c.mem[3]) c.mem[3] = backOf(-16.5) - ground(PX(HOME), PZ(HOME));
    const d = lerp(-16.9, HOME, down1);
    stand(PX(d), PZ(d), c.yaw, c.mem[3] * (1 - down1 * down1) + 2.4 * down1 * (1 - down1) * 2);
  }
  const p = st.p;

  // ---- The drum, going.
  if (t < RH.drop + 0.5) {
    const k = prop(0, 'kettle', c.ax, g0 + 3.1 * (1 - easeIn(seg(0.05, RH.drop + 0.4))), c.az, 17, 1, GOLD);
    k.h = 8;
    k.k = 0.8 * Math.exp(-(t % 0.18) * 9) * Math.cos((t % 0.18) * 38);
  }
  // ---- The time of it.
  if (t < RH.off + 0.6) for (let i = 0; i < 20; i++) for (const [at, vol] of [[0.1, 1], [0.21, 0.7], [0.3, 0.85]] as const) if (on(at + i * 0.36)) {
    sound('drum', p.x, p.z, 180, drumming ? vol : 0.5 * vol);
    if (t > RH.run) sound('boom', p.x, p.z, 180, 0.4 * vol);
    const near = Math.max(0, 1 - Math.abs(lead) / 46);
    shake(0.16 + 0.6 * near * near);
    if (vol === 1 && drumming) card({ tile: 'ripples', x: p.x + Math.sin(p.yaw) * 0.6, y: up(0.42), z: p.z + Math.cos(p.yaw) * 0.6, size: 1, grow: 4, life: 0.3, face: 'ground', hot: 1, color: PALE });
    // (Pebbles jump.)
    if (t < RH.run + 0.8) for (let j = 0; j < 5; j++) {
      const [d, e] = [-1 + 7 * (rnd(i + j, 1) - 0.5), 12 * (rnd(i + j, 2) - 0.5)];
      sparks(PX(d), ground(PX(d), PZ(d, e)) + 0.1, PZ(d, e), 1, 2.4, { life: 0.4, size: 0.16, color: DUST, fadeTo: '#8a7050', gravity: 14 });
    }
  }

  // ---- The hills.
  const waking = sm(seg(RH.wake, RH.wake + 0.7));
  if (t < RH.off + 1.1) {
    const h = prop(1, 'herd', PX(lead), 0, PZ(lead), TALL, t < RH.wake + 0.35 ? 0.5 : 0.5 + 0.5 * seg(RH.wake + 0.35, RH.wake + 0.6), GOLD);
    Object.assign(h, { h: 12, nx: sx * way, nz: cz * way, tx: 6.6, k: t * 2.05, ty: forth ? sm(seg(RH.run - 0.1, RH.run + 0.4)) : 1, ny: 0.3 + 0.8 * waking, m: 0.35 * seg(RH.run - 0.25, RH.run) * (1 - seg(RH.run + 0.6, RH.run + 1)) + 0.12 });
  }
  if (on(RH.wake)) {
    sound('rumble', PX(-30), PZ(-30), 260, 1);
    sound('root', PX(-30), PZ(-30), 260, 1);
    shake(0.7);
  }
  if (t > RH.wake && t < RH.wake + 0.7 && tick(20)) for (let i = 0; i < 4; i++) {
    const [d, e] = [-42 - 24 * rnd(n * 4 + i, 1), 26 * (rnd(n * 4 + i, 2) - 0.5)];
    const [x, z] = [PX(d, e), PZ(d, e)];
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 1, z, size: 4, grow: 2, life: 1.1, vy: 1.5, color: DUST, alpha: 0.5, hot: 0 });
    sparks(x, ground(x, z) + 4, z, 6, 6, { life: 1, size: 0.5, color: '#8a7050', fadeTo: '#5c8a34', gravity: 16 });
  }
  if (on(RH.wake + 0.45)) {
    // (Every one of them, its eyes.)
    sound('thunder', PX(-30), PZ(-30), 260, 0.8);
    punch(0.5);
  }
  if (on(RH.run)) {
    sound('explosion', PX(-30), PZ(-30), 260, 0.8);
    lines(0.5);
    shake(1);
  }
  // What they raise.
  if (t > RH.run + 0.1 && t < RH.off + 0.8 && tick(30)) for (let i = 0; i < 7; i++) {
    const [d, e] = [lead - way * 28 * rnd(n * 7 + i, 1), 24 * (rnd(n * 7 + i, 2) - 0.5)];
    const [x, z] = [PX(d, e), PZ(d, e)];
    if (Math.hypot(x - st.c.shot.x, z - st.c.shot.z) > 400) continue;
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 0.7, z, size: 2.4 + 1.6 * rnd(n, i), grow: 1.9, life: 0.75, vx: sx * way * 9, vz: cz * way * 9, vy: 1.6, color: DUST, alpha: 0.42, hot: 0 });
    if (i < 3) sparks(x, ground(x, z) + 0.3, z, 3, 8, { life: 0.6, size: 0.35, color: '#8a7050', fadeTo: '#5d4a34', gravity: 18 });
  }
  if (on(RH.mount)) {
    sound('swing', p.x, p.z, 120, 0.9);
    sound('hit_heavy', p.x, p.z, 120, 0.8);
  }
  for (const [at, d] of [[RH.mount - 0.1, -15], [RH.first - 0.05, -5], [RH.first + 0.15, 3], [RH.first + 0.3, 11]] as const) if (on(at)) crush(PX(d), PZ(d), 10);
  for (const at of [RH.first, RH.first + 0.25, RH.first + 0.5, RH.second, RH.second + 0.22, RH.second + 0.44]) if (on(at)) {
    sound('slam', c.ax, c.az, 220, 1);
    sound('hit_heavy', c.ax, c.az, 220, 1);
    shake(1.3);
    punch(0.5);
    lines(0.6);
    heave(PX(4 * (rnd(at, 1) - 0.5)), PZ(4 * (rnd(at, 1) - 0.5)), 3, 7);
    scorch(PX(6 * (rnd(at, 2) - 0.5)), PZ(6 * (rnd(at, 3) - 0.5)), 1.6);
  }

  // ---- Those in the way of it.
  each((v, i) => {
    v.u.flash = Math.min(v.u.flash, 0.05);
    if (on(0)) actOn(v, 'Idle', RH.end, true);
    if (t >= RH.blow) {
      fell(v, RH.blow, 6, 1.05);
      return;
    }
    const q = { a: i * 2.4 + 0.6, r: (c.victims.length > 1 ? 1.7 : 0.5) + 1.1 * Math.sqrt(i) };
    // (The biggest at the back of them: he'd hide the rest.)
    const [e0, d0] = v.big ? [1.2, 4.4] : [Math.sin(q.a) * q.r * 1.3, Math.cos(q.a) * q.r];
    // (When each of them's gone over: twice out, twice back.)
    const hits = [RH.first + 0.02 * d0 + 0.04 * (i % 3), RH.first + 0.42 + 0.09 * (i % 4), RH.second - 0.02 * d0 + 0.04 * (i % 3), RH.second + 0.36 + 0.07 * (i % 4)];
    let [d, e, h, spin] = [d0, e0, 0, 0];
    let stance: Stance = flow(t, [[0, HUNG], [RH.drop, FLAT], [RH.drop + 0.35, FLAT], [RH.hills + 0.2, { ...WARY, nod: 0.4 }], [RH.wake + 0.2, CRANED], [RH.run, CRANED], [RH.run + 0.35, { ...WARY, drop: 0.5, lean: -0.3, r: [-0.4, 0.5, 0.6], l: [0.4, 0.5, 0.6] }], [RH.first, { ...WARY, drop: 0.7, lean: -0.35, r: [-0.4, 0.6, 0.5], l: [0.4, 0.6, 0.5], nod: 0.3 }]]);
    if (t < RH.drop) h = 3.2 * (1 - easeIn(seg(0, RH.drop)));
    let was = -1;
    hits.forEach((at, j) => {
      if (on(at)) {
        chip(v, 0.12);
        hitFx(vx(v), midY(v), vz(v), 2.4);
      }
      if (t < at) return;
      was = j;
      const k = seg(at, at + 0.38);
      const s = j < 2 ? 1 : -1;
      d += s * (0.9 + 0.8 * rnd(i, j)) * easeOut(k);
      e += (rnd(i, j + 9) - 0.5) * 2.2 * k;
      h = (v.big ? 1.6 : 2.6 + 2 * rnd(i, j + 4)) * 4 * k * (1 - k);
      spin = k < 1 ? (rnd(i, j + 20) - 0.5) * 7 * k : 0;
      stance = flow(t, k < 1 ? [[at, HUNG]] : [[at, FLAT]]);
    });
    if (was === 3 && t > hits[3] + 0.38) stance = flow(t, [[RH.hush - 0.1, FLAT], [RH.hush + 0.2, { drop: 0.5, lean: 0.4, nod: 0.3, r: [-0.4, -0.7, 0.4], l: [0.4, -0.7, 0.4] }], [RH.shade + 0.05, { drop: 0.3, lean: 0.1, look: i % 2 ? 0.6 : -0.6 }], [RH.shade + 0.3, CRANED], [RH.blow - 0.15, { ...CRANED, nod: -1 }]]);
    const [x, z] = [PX(d, e), PZ(d, e)];
    seize(v, x, Math.max(ground(x, z), t < RH.drop ? g0 : -1e9) + h, z);
    v.spin = spin;
    v.stance = stance;
    v.u.yaw = Math.atan2(-sx, -cz) + (t > RH.back && t < RH.second + 0.1 ? Math.PI : 0) + 0.3 * Math.sin(i * 2);
  });

  // ---- And the last of them.
  if (t > RH.shade - 0.05) {
    const k = seg(RH.blow - 0.42, RH.blow);
    const y = g0 + 74 * (1 - k * k) * (t < RH.blow ? 1 : 0) - 0.4;
    const lying = t < RH.blow + 0.35 ? 1 : lerp(1, 0.44, sm(seg(RH.blow + 0.45, RH.lie + 0.1))) - 0.46 * easeIn(seg(RH.end - 0.75, RH.end - 0.08));
    const squash = t > RH.blow ? 0.12 * Math.exp(-(t - RH.blow) * 5) * Math.cos((t - RH.blow) * 16) : 0;
    const b = prop(2, 'herd', PX(-1.8), y, PZ(-1.8), HILL, 0.75, GOLD);
    Object.assign(b, { h: 1, nx: -sx, nz: -cz, ny: Math.max(0.001, lying - squash), k: 0.3, ty: t < RH.blow ? 0.5 : 0.5 * (1 - seg(RH.blow, RH.blow + 0.12)), m: t < RH.blow ? 0.3 : 0.1 });
    if (t < RH.blow) {
      const s = 5 + 26 * seg(RH.shade, RH.blow);
      if (tick(30)) card({ tile: 'smoke', x: c.ax, y: g0 + 0.25, z: c.az, size: s, life: 0.07, face: 'ground', color: '#120a04', alpha: 0.9, hot: 0, body: 1, smoke: true });
    }
  }
  if (on(RH.shade)) sound('gather', c.ax, c.az, 200, 1);
  if (on(RH.blow - 0.4)) sound('dive', c.ax, c.az, 240, 1);
  if (on(RH.blow)) {
    frame(0.08, PALE);
    impact(0.18);
    flash(0.6);
    felt(1);
    shake(2.6);
    punch(1.5);
    lines(1);
    crater(c.ax, c.az, 10);
    for (const id of ['explosion', 'slam', 'finisher', 'boom', 'thunder']) sound(id, c.ax, c.az, 260, 1);
    for (let i = 0; i < 4; i++) shock(c.ax, c.az, 24 + 14 * i, 0.6 + 0.14 * i, 0.06 * i, i % 2 ? PALE : GOLD);
    light(c.ax, g0 + 4, c.az, 22, 70, 0.7, GOLD);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const [x, z] = [c.ax + Math.sin(a) * 8, c.az + Math.cos(a) * 8];
      card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 1, z, size: 5, grow: 2.4, life: 1.5, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, vy: 2.5, color: DUST, alpha: 0.6, hot: 0 });
      if (i % 2) heave(x, z, 4, 12);
    }
    each((v, i) => {
      const a = c.yaw + Math.PI + ((i % 7) - 3) * 0.75;
      if (!v.big) Object.assign(v, { x: c.ax + Math.sin(a) * 7, z: c.az + Math.cos(a) * 7, y: g0 + 1.5 });
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 2.8);
      Object.assign(v.u, v.big ? { x: PX(-3, 9), y: g0 + 1, z: PZ(-3, 9) } : { x: v.x, y: v.y, z: v.z });
      fling(v, c.ax, c.az, 9 + 5 * rnd(i, 1), 10 + 5 * rnd(i, 2), 0.1);
    });
  }
  if (on(RH.blow + 0.75)) {
    sound('rumble', c.ax, c.az, 160, 0.8);
    shake(0.8);
  }
  for (let i = 0; i < 4; i++) if (on(RH.lie + 1 + i * 0.3)) sound('tap', p.x, p.z, 60, 0.7);
  if (t > RH.lie && t < RH.lie + 1.4 && tick(3)) {
    // (Its breath.)
    const [x, z] = [PX(HOME + 3.4, 0.6), PZ(HOME + 3.4, 0.6)];
    card({ tile: 'smoke', smoke: true, x, y: ground(x, z) + 0.7, z, size: 0.7, grow: 2.4, life: 0.9, vx: -sx * 2, vz: -cz * 2, color: '#efe2c8', alpha: 0.5, hot: 0 });
  }
  if (on(RH.end - 0.75)) {
    sound('rumble', c.ax, c.az, 160, 0.9);
    shake(0.5);
  }

  // ---- The shots.
  if (t < RH.hills - 0.02) {
    const k = sm(seg(0, RH.hills));
    const o = eye(HOME + lerp(3.4, 4.2, k), lerp(-1.5, -1.9, k), 1.2, 0.7);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, 4, 0.02);
    key(2.8, '#fff2dc', 8);
  } else if (t < RH.run + 0.45) {
    // Past the caster, to the edge of the world.
    const k = sm(seg(RH.hills, RH.run + 0.45));
    const o = eye(HOME + lerp(9, 7.4, k), lerp(3.6, 2.8, k), lerp(1.3, 1, k), 0.7);
    camAt(o.x, o.y, o.z, PX(-42, -3), g0 + lerp(4.4, 6, k), PZ(-42, -3), lerp(-10, -16, k), 0);
    key(2.4, '#fff2dc', 16);
  } else if (t < RH.first - 0.12) {
    // They come by.
    const k = seg(RH.run + 0.45, RH.first - 0.12);
    const o = eye(HOME + lerp(8, 13, k), lerp(-9, -10, k), lerp(1.4, 2.4, k), 0.9);
    camAt(o.x, o.y, o.z, PX(lerp(HOME - 2, HOME + 5, k)), g0 + lerp(2, 5, k), PZ(lerp(HOME - 2, HOME + 5, k)), 12, 0.04);
    key(2.6, '#fff2dc', 18);
  } else if (t < RH.ride - 0.05) {
    // Over everybody.
    const k = seg(RH.first - 0.12, RH.ride);
    const o = eye(lerp(12, 15, k), lerp(17, 15, k), lerp(4.2, 5, k), 2);
    camAt(o.x, o.y, o.z, PX(-1), g0 + 2.6, PZ(-1), 8, -0.03);
    key(2.4, '#fff2dc', 30);
  } else if (t < RH.back - 0.02) {
    // Up there.
    const k = seg(RH.ride, RH.back);
    const d = seat + TALL * lerp(1.55, 1.9, k);
    camAt(PX(d, -2.4), backOf(lead) + 1.9, PZ(d, -2.4), p.x, up(0.45), p.z, 10, 0.06);
    key(3, '#fff2dc', 12);
  } else if (t < RH.second + 0.2) {
    // And from in front of it.
    const k = seg(RH.back, RH.second + 0.2);
    const o = eye(lerp(-10.5, -12, k), lerp(5, 6.4, k), lerp(1.2, 2.2, k), 0.8);
    camAt(o.x, o.y, o.z, PX(7), g0 + 3.6, PZ(7), 6, -0.03);
    key(2.4, '#fff2dc', 26);
  } else if (t < RH.hush - 0.05) {
    // Over them; and the caster off.
    const k = seg(RH.second + 0.2, RH.hush);
    const o = eye(lerp(-6, -9, k), lerp(-19, -17, k), lerp(5, 3.6, k), 1.8);
    camAt(o.x, o.y, o.z, PX(lerp(-3, -9, k)), g0 + 3, PZ(lerp(-3, -9, k)), 10, 0.03);
    key(2.4, '#fff2dc', 30);
  } else if (t < RH.blow - 0.5) {
    // Is that it?
    const k = sm(seg(RH.hush, RH.blow - 0.5));
    const o = eye(lerp(-9.5, -8.4, k), lerp(-5, -4, k), lerp(2.2, 1.4, k), 0.8);
    camAt(o.x, o.y, o.z, PX(0.4), g0 + lerp(1.2, 2.4, k), PZ(0.4), 6, 0.02);
    key(2.2, '#fff2dc', 20);
  } else if (t < RH.lie - 0.05) {
    // No.
    const k = seg(RH.blow - 0.5, RH.blow);
    const b = easeOut(seg(RH.blow, RH.lie));
    const o = eye(-17 - 5 * b, 17 + 6 * b, 2.2 + 3 * b, 1.4);
    camAt(o.x, o.y, o.z, PX(-1), g0 + lerp(15, 7.5, k * k) - 0.8 * b, PZ(-1), 18, 0.03);
    key(2.4, '#fff2dc', 40);
  } else {
    // Good hill.
    const k = sm(seg(RH.lie - 0.05, RH.end));
    const o = eye(HOME - lerp(3.6, 2.8, k), lerp(-5.2, -4.2, k), lerp(1.7, 1.5, k), 0.9);
    camAt(o.x, o.y, o.z, PX(HOME + 2.4), up(0.8), PZ(HOME + 2.4), 4, 0);
    key(3, '#fff2dc', 10);
  }
}
defineMove('runninghills', 'The Hills Get Up', runninghills, RH.end, 20, 9);
setBlast('runninghills', 33);
