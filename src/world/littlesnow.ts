/* A Little Snow: Blizzard coming in on Read by Moonlight (see duets.ts). It begins to snow on the page. (moves10.ts has the lake, the moon
   and the reading; props36.ts the globe.) */
import { act, actOn, apart, bareHands, camAt, card, chip, crater, dark, each, easeIn, easeOut, fell, finish, flash, fling, frame, grip, gripL, ground, impact, key, lerp, light, lines, midY, on, pose, prop, punch, rnd, seg, seize, shake, showAll, slow, sm, sound, sparks, st, stand, streak, up, vx, vz } from './cutaway';
import { defineMove, hitFx, setBlast, shock } from './moves';
import { CRANED, FLAT, HUNG, stage, THROWN, WARY } from './moves8';
import { inHand, quiet, READING } from './moves10';
import { type Beat, flow, type Stance } from './stance';

const TAU = Math.PI * 2;
const SILVER = '#bcd8ff';
const SNOW = '#e8f3ff';
const DEEP = '#050a18';

const LS = {
  flake: 0.72, // one, on the page
  glass: 2.05, // and out through the glass of it
  peer: 3.1, // a face, as big as the sky
  over: 4.15, // over it goes
  shook: 4.55,
  in: 4.95,
  out: 5.45,
  right: 5.95, // and the right way up again
  pretty: 6.15,
  finger: 7.25, // round and round
  slip: 8.35,
  blow: 8.82,
  shrug: 9.95,
  end: 11.3,
};

const LOOKS_UP: Partial<Stance> = { ...READING, nod: -0.55, lean: -0.1 };
const HOLDS: Partial<Stance> = { drop: 0.08, lean: 0.02, r: [-0.05, -0.42, 0.78], l: [0.05, -0.42, 0.78], rp: 0.35, lp: 0.35, rf: [-0.34, 0, 0.12], lf: [0.34, 0, -0.12], nod: -0.04 };
const PEERS: Partial<Stance> = { ...HOLDS, drop: 0.24, lean: 0.16, nod: -0.3 };
const SHOOK_A: Partial<Stance> = { ...HOLDS, drop: 0.25, lean: 0.05, r: [-0.05, 0.05, 0.8], l: [0.05, 0.05, 0.8], nod: 0.05, tip: 0.06 };
const SHOOK_B: Partial<Stance> = { ...HOLDS, drop: 0.3, lean: 0.25, r: [-0.05, -0.55, 0.72], l: [0.05, -0.55, 0.72], nod: 0.2, tip: -0.06 };
const FINGER: Partial<Stance> = { drop: 0.06, lean: -0.06, r: [-0.78, 0.6, 0.35], rp: 0.2, l: [0.4, -0.55, -0.05], lp: 0.6, rf: [-0.3, 0, 0.1], lf: [0.32, 0, 0], nod: -0.2, look: -0.3 };
const GRABS: Partial<Stance> = { drop: 0.55, lean: 0.75, r: [-0.2, -0.25, 0.95], l: [0.2, -0.3, 0.92], rf: [-0.35, 0, 0.55], lf: [0.4, 0.1, -0.7], nod: -0.35 };
const WINCED: Partial<Stance> = { drop: 0.5, lean: -0.3, r: [-0.35, 0.55, 0.45], l: [0.35, 0.55, 0.45], rp: 0.9, lp: 0.9, rf: [-0.45, 0, 0.45], lf: [0.45, 0, -0.4], nod: 0.2 };
const SHRUGS: Partial<Stance> = { drop: 0.02, lean: -0.08, r: [-0.72, -0.12, 0.38], l: [0.72, -0.12, 0.38], rp: 0.85, lp: 0.85, rf: [-0.28, 0, 0.05], lf: [0.28, 0, -0.05], nod: 0.05, tip: 0.1 };

/** Where each of them stands in the globe (across, and away, in shares of it): clear of the house. */
const SPOTS: [number, number][] = [[0.04, 0.2], [0.27, 0.27], [0.1, -0.16], [0.36, 0.0], [-0.14, 0.38], [0.18, 0.47], [-0.12, -0.32], [0.42, 0.36], [0.24, -0.36], [-0.32, 0.4], [0.0, 0.52], [0.5, -0.16]];
const FLOOR = -0.41;

/**
 * A Little Snow. A flake comes down on the page. The caster looks up; so does everyone. It's snowing, on the lake, on the pines, on the little
 * house with its windows lit: and it's all in a globe of glass, and the caster's holding it. They look in. Those in it look
 * out. They turn it over, and give it a good shake. They hold it up, to see it come down, and it's very pretty. They spin it on
 * the end of a finger, and they're good at that. Not that good.
 */
function littlesnow() {
  const { c, t, sx, cz, PX, PZ, g0, eye, own, n, tick } = stage();
  c.color = SILVER;
  c.core = '#ffffff';
  bareHands();
  const D0 = 7.4;
  const R = 0.62;
  dark(t < LS.blow ? 0.86 : 0.8 * (1 - sm(seg(LS.shrug - 0.3, LS.end - 0.05))), DEEP);
  if (t < LS.end - 0.3) apart();
  showAll();
  slow(t < LS.blow ? 0.03 : 0.5);
  if (on(0)) act('Idle', LS.end, true);
  const small = t >= LS.glass && t < LS.blow;

  // ---- The caster.
  stand(PX(D0), PZ(D0));
  const line: Beat[] = [[0, READING], [LS.flake, READING], [LS.flake + 0.22, { ...READING, nod: 0.45 }], [LS.flake + 0.5, LOOKS_UP], [LS.glass - 0.02, LOOKS_UP], [LS.glass, HOLDS, 'cut'], [LS.peer - 0.3, HOLDS], [LS.peer, PEERS], [LS.over - 0.15, PEERS], [LS.over, HOLDS], [LS.over + 0.3, { ...HOLDS, r: [-0.12, -0.2, 0.8], l: [0.12, -0.2, 0.8] }]];
  for (let i = 0; i < 11; i++) line.push([LS.shook + i * 0.12, i % 2 ? SHOOK_A : SHOOK_B]);
  line.push([LS.right, HOLDS], [LS.pretty, { ...HOLDS, r: [-0.05, -0.2, 0.82], l: [0.05, -0.2, 0.82], nod: -0.2 }], [LS.finger - 0.3, { ...HOLDS, r: [-0.05, -0.2, 0.82], l: [0.05, -0.2, 0.82], nod: -0.2 }], [LS.finger, FINGER], [LS.slip - 0.35, FINGER], [LS.slip - 0.18, { ...FINGER, r: [-0.95, 0.5, 0.2], lean: 0.1, tip: 0.18 }], [LS.slip, { ...FINGER, r: [-0.4, 0.55, 0.7], lean: 0.2, tip: -0.14 }], [LS.slip + 0.2, GRABS], [LS.blow - 0.03, GRABS], [LS.blow + 0.1, WINCED], [LS.shrug - 0.45, WINCED], [LS.shrug - 0.2, { drop: 0.05, nod: 0.45, lean: 0.1 }], [LS.shrug, SHRUGS], [LS.shrug + 0.65, SHRUGS], [LS.end, { ...SHRUGS, r: [-0.45, -0.6, 0.3], l: [0.45, -0.6, 0.3], tip: 0 }]);
  pose(flow(t, line));
  const p = st.p;
  const [hr, hl] = [grip(), gripL()];

  // ---- The night it was being read by; and the book.
  if (t < LS.glass) {
    inHand(26, own, 3, 1, 0.8, SILVER);
    const lake = prop(0, 'stillwater', PX(-3), g0, PZ(-3), 18, 1, SILVER);
    Object.assign(lake, { h: 1, k: 1 - 0.7 * seg(LS.flake, LS.glass), tx: PX(34), tz: PZ(34), m: 1, nx: PX(D0), nz: PZ(D0), ny: 0 });
    const moon = prop(3, 'silvermoon', PX(34), g0 + 13, PZ(34), 10.5, 1, SILVER);
    moon.m = c.yaw + 0.4 + (5.6 + t) * 0.05;
    const k = seg(0.05, LS.flake);
    const f = { x: PX(D0 + 0.62) + 0.25 * Math.sin(k * 7) * (1 - k), y: lerp(up(1.35), up(0.42) + 0.12, k), z: PZ(D0 + 0.62) + 0.25 * Math.cos(k * 6) * (1 - k) };
    const s = prop(4, 'snowstar', f.x, f.y, f.z, 0.17, seg(0, 0.1) * (1 - seg(LS.flake + 0.4, LS.flake + 0.7)), SNOW);
    Object.assign(s, { h: 3, k: 0, m: t * 1.4, ny: 0.4 });
    if (on(LS.flake)) {
      sound('shimmer', p.x, p.z, 60, 0.8);
      card({ tile: 'glint', x: f.x, y: f.y, z: f.z, size: 1.1, life: 0.35, color: '#ffffff', hot: 1 });
    }
  }
  // Snow, all about.
  if (t > 0.3 && tick(30)) for (let i = 0; i < (small ? 3 : 7); i++) {
    const a = rnd(n * 7 + i, 1) * TAU;
    const [r, d] = [1.5 + 11 * rnd(n * 7 + i, 2), t < LS.glass ? 1 : D0 + 1];
    card({ tile: 'light', x: PX(d) + Math.sin(a) * r, y: g0 + 2 + 6 * rnd(n * 7 + i, 3), z: PZ(d) + Math.cos(a) * r, size: 0.1 + 0.13 * rnd(n * 7 + i, 4), life: 2.4, vx: 0.5 * Math.sin(n), vy: -1.7 - rnd(n, i), vz: 0.4, color: '#ffffff', hot: 0.9, alpha: 0.9, even: true });
  }

  // ---- The globe: where it's held, how it's turned, and everything in it with it.
  const E = { x: cz, z: -sx };
  const shaking = seg(LS.shook, LS.shook + 0.15) * (1 - seg(LS.right - 0.12, LS.right));
  const theta = Math.PI * sm(seg(LS.over, LS.over + 0.32)) + Math.PI * sm(seg(LS.right - 0.25, LS.right)) + shaking * 0.35 * Math.sin(t * 27) + (t > LS.finger ? 0.1 * Math.sin(t * 9) * seg(LS.finger, LS.finger + 0.2) + 0.55 * Math.sin((t - LS.slip) * 14) * seg(LS.slip - 0.45, LS.slip) * (1 - seg(LS.slip, LS.slip + 0.1)) + 2.4 * easeIn(seg(LS.slip, LS.blow)) : 0);
  const mid = { x: (hr.x + hl.x) / 2, y: (hr.y + hl.y) / 2, z: (hr.z + hl.z) / 2 };
  const onto = sm(seg(LS.finger - 0.22, LS.finger));
  // (Upside down, it's held by the glass.)
  const under = R * (1.05 - 0.2 * Math.abs(Math.sin(theta / 2)));
  let G = { x: lerp(mid.x + sx * 0.44, hr.x, onto), y: lerp(mid.y + under, hr.y + 1.12 * R + 0.13, onto) + 0.6 * Math.sin(Math.PI * onto), z: lerp(mid.z + cz * 0.44, hr.z, onto) };
  if (t >= LS.slip) {
    if (!c.mem[5]) [c.mem[5], c.mem[6], c.mem[7]] = [G.x, G.y, G.z];
    const k = seg(LS.slip, LS.blow);
    const [x1, z1] = [PX(D0 + 2.1, -0.4), PZ(D0 + 2.1, -0.4)];
    G = { x: lerp(c.mem[5], x1, k), y: lerp(c.mem[6], ground(x1, z1) + 0.35, k * k) + 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.5)) * (1 - k), z: lerp(c.mem[7], z1, k) };
  }
  const round = t < LS.finger ? 0 : 15 * (t - LS.finger) * seg(LS.finger, LS.finger + 0.4);
  const [ct, sn] = [Math.cos(theta), Math.sin(theta)];
  /** A place in it (across, up, away; shares of it), out in the world. */
  const inside = (a: number, h: number, b: number) => {
    const [a1, b1] = [a * Math.cos(round) + b * Math.sin(round), b * Math.cos(round) - a * Math.sin(round)];
    const [e, y] = [a1 * ct + h * sn, h * ct - a1 * sn];
    return { x: G.x + R * (E.x * e + sx * b1), y: G.y + R * y, z: G.z + R * (E.z * e + cz * b1) };
  };
  const indoors = (t >= LS.glass && t < LS.glass + 0.42) || (t >= LS.peer && t < LS.over - 0.02) || (t >= LS.in && t < LS.out);
  if (small) {
    const w = prop(5, 'snowglobe', G.x, G.y, G.z, R, 1, SNOW);
    Object.assign(w, { nx: E.x * sn, ny: ct, nz: E.z * sn, ty: c.yaw + round, k: Math.max(0.12, t < LS.pretty + 0.2 ? seg(LS.over, LS.shook) * (1 - 0.94 * sm(seg(LS.right, LS.right + 0.5))) : 0.06 + 0.4 * seg(LS.finger, LS.finger + 0.5)), tz: 0.16 * t, h: 1, m: 0.9 * seg(LS.blow - 0.03, LS.blow), tx: indoors ? 1 : 0 });
    light(G.x + sx * 0.9, G.y + 0.7, G.z + cz * 0.9, 1.6, 3.2, 0.06, '#cfe4ff');
  }
  if (on(LS.glass)) sound('shimmer', p.x, p.z, 80, 1);
  if (on(LS.glass + 0.3)) sound('bell', p.x, p.z, 80, 0.5);
  if (on(LS.over)) sound('swing', p.x, p.z, 80, 0.8);
  for (let i = 0; i < 11; i++) if (on(LS.shook + 0.12 * i)) {
    sound(i % 3 === 1 ? 'hit' : 'tap', p.x, p.z, 80, 0.9);
    if (i % 2) sound('swing', p.x, p.z, 80, 0.6);
    shake(t > LS.in && t < LS.out ? 0.9 : 0.3);
  }
  if (on(LS.pretty)) sound('shimmer', p.x, p.z, 80, 1);
  for (let i = 0; i < 4; i++) if (on(LS.finger + 0.27 * i)) sound('cast_whoosh', p.x, p.z, 80, 0.4);
  if (on(LS.slip)) sound('swing', p.x, p.z, 80, 1);

  // ---- Those in it.
  each((v, i) => {
    quiet(v);
    if (on(0)) actOn(v, 'Idle', LS.end, true);
    v.silver = t < LS.flake + 0.55;
    for (const [at, k] of [[LS.shook + 0.12, 0.09], [LS.shook + 0.36, 0.09], [LS.in + 0.1, 0.09], [LS.in + 0.36, 0.09], [LS.right - 0.1, 0.08], [LS.finger + 0.5, 0.06]] as const) if (on(at)) chip(v, k);
    if (t >= LS.blow) {
      fell(v, LS.blow, 7, 1.15);
      return;
    }
    const size = (v.big ? 0.058 : 0.09) * (R / 0.62);
    const half = 1.1 * v.u.def.scale * size;
    if (!small) {
      if (t < LS.flake + 0.55) return;
      // (Not silver any more: they look up at it too.)
      v.held = true;
      Object.assign(v, { x: vx(v), z: vz(v) });
      v.stance = flow(t, [[LS.flake + 0.55, CRANED], [LS.glass, { ...CRANED, look: 0.4 }]]);
      return;
    }
    const [a0, b0] = SPOTS[i % 12];
    let [a, b, h] = [a0, b0, FLOOR];
    const facing = Math.atan2(-sx, -cz);
    let [roll, yaw] = [theta, facing + 0.5 * Math.sin(i * 2.3) * (t < LS.peer ? 1 : 0.2)];
    let stance: Stance = flow(t, [[LS.glass, WARY], [LS.peer - 0.3, WARY], [LS.peer, CRANED], [LS.over, CRANED], [LS.over + 0.15, THROWN]]);
    const loose = seg(LS.over + 0.08, LS.over + 0.4) * (1 - seg(LS.right - 0.1, LS.right + 0.12));
    if (loose > 0) {
      // Round and round, and into each other.
      const q = t * (9 + 3 * rnd(i, 1)) + i * 2.1;
      const wild = seg(LS.shook, LS.shook + 0.1);
      a = lerp(a, lerp(a0 * 0.9, 0.52 * Math.sin(q), wild), loose);
      b = lerp(b, lerp(b0 * 0.9, 0.5 * Math.cos(q * 0.83 + i), wild), loose);
      h = lerp(h, lerp(0.72 - a0 * a0 - b0 * b0, 0.42 * Math.sin(q * 1.37 + i * 3), wild), loose);
      roll = theta + lerp(0, t * (i % 2 ? 9 : -11) + i, loose * Math.max(0.4, wild));
      stance = flow(t * 5 + i - Math.floor(t * 5 + i), [[0, HUNG], [0.5, THROWN], [1, HUNG]]);
    } else if (t > LS.right) {
      // As they came down: some of them on their heads, up to here in it.
      const head = i % 3 === 1 && !v.big;
      const flat = i % 3 === 2;
      roll = theta + (head ? Math.PI - 0.2 : flat ? 1.45 : 0);
      h = FLOOR + (head ? -half / R * 0.55 : flat ? 0.02 : -half / R * 0.35);
      stance = head ? flow(t * 3 + i - Math.floor(t * 3 + i), [[0, { ...HUNG, hang: 0, rf: [-0.4, 0.3, 0.3], lf: [0.4, 0, -0.3] }], [0.5, { ...HUNG, hang: 0, rf: [-0.4, 0, -0.3], lf: [0.4, 0.3, 0.3] }], [1, { ...HUNG, hang: 0, rf: [-0.4, 0.3, 0.3], lf: [0.4, 0, -0.3] }]]) : flat ? flow(t, [[0, FLAT]]) : flow(t, [[0, { drop: 0.6, lean: 0.1, nod: 0.3, r: [-0.6, -0.3, 0.3], l: [0.6, -0.3, 0.3] }]]);
      const out = seg(LS.finger + 0.1, LS.finger + 0.7);
      if (out > 0) {
        // (And then the way anything goes, spun.)
        const l = Math.hypot(a, b) || 1;
        [a, b] = [lerp(a, (a / l) * 0.66, out), lerp(b, (b / l) * 0.66, out)];
        h = lerp(h, -0.2 + 0.3 * rnd(i, 5), out);
        stance = flow(t, [[0, HUNG]]);
        roll = theta + i;
      }
    }
    // (By their middles, from there down to their feet.)
    const m = inside(a, h, b);
    const [ux, uy, uz] = loose > 0.5 ? [0, 0, 0] : [E.x * Math.sin(roll), Math.cos(roll), E.z * Math.sin(roll)];
    yaw += loose > 0.3 ? i : round;
    seize(v, m.x + ux * half, m.y + uy * half - half, m.z + uz * half, size);
    v.u.yaw = yaw;
    v.roll = roll;
    v.stance = stance;
  });

  // ---- Oh.
  if (on(LS.blow)) {
    const [x, z] = [PX(D0 + 2.1, -0.4), PZ(D0 + 2.1, -0.4)];
    const y = ground(x, z);
    frame(0.08, '#ffffff');
    impact(0.16);
    flash(0.8);
    shake(2.1);
    punch(1.3);
    lines(1);
    sound('blast_frost', x, z, 220, 1);
    sound('explosion', x, z, 220, 1);
    sound('finisher', x, z, 220, 1);
    sound('cast_ice', x, z, 220, 1);
    shock(x, z, 46, 0.8, 0, '#ffffff');
    crater(x, z, 5);
    light(x, y + 3, z, 26, 60, 0.8, SILVER);
    card({ tile: 'flare', x, y: y + 1.4, z, size: 24, grow: 1.4, life: 0.4, hot: 1, color: SNOW });
    card({ tile: 'burst', x, y: y + 1.4, z, size: 13, grow: 2.2, life: 0.4, hot: 0.8, color: SILVER });
    sparks(x, y + 0.8, z, 70, 19, { life: 1.3, size: 0.32, color: '#ffffff', fadeTo: SILVER, gravity: 9, drag: 0.6 });
    for (let i = 0; i < 26; i++) {
      const a = rnd(i, 1) * TAU;
      const s = 7 + 13 * rnd(i, 2);
      // (Glass.)
      card({ tile: 'debris', body: 1, x, y: y + 0.7, z, size: 0.35 + 0.7 * rnd(i, 3), life: 1.2, vx: Math.sin(a) * s, vy: 4 + 9 * rnd(i, 4), vz: Math.cos(a) * s, spin: 9 * (rnd(i, 5) - 0.5), rot: rnd(i, 6) * TAU, color: '#dff0ff', hot: 0.6 });
      if (i < 12) streak(x, y + 0.8, z, x + Math.sin(a) * s * 0.9, y + 1 + 6 * rnd(i, 7), z + Math.cos(a) * s * 0.9, 0.14, 0.22, '#ffffff');
    }
    each((v, i) => {
      const a = c.yaw + ((i % 7) - 3) * 0.42;
      Object.assign(v, { x: x + Math.sin(a) * 1.3, y: y + 0.8, z: z + Math.cos(a) * 1.3, scale: 1, spin: 0, roll: 0, silver: false });
      finish(v, 0.45);
      hitFx(vx(v), midY(v), vz(v), 2.6, SILVER);
      Object.assign(v.u, { x: v.x, y: v.y, z: v.z });
      fling(v, PX(D0), PZ(D0), 8 + 5 * rnd(i, 8), 10 + 4 * rnd(i, 9), 0.1);
    });
  }
  if (t > LS.blow) {
    const [x, z] = [PX(D0 + 2.1, -0.4), PZ(D0 + 2.1, -0.4)];
    const y = ground(x, z);
    const h = t - LS.blow;
    const fade = 1 - seg(LS.end - 0.6, LS.end - 0.05);
    Object.assign(prop(6, 'snowburst', x, y, z, 13, 1 - seg(LS.blow + 1.4, LS.blow + 2), SNOW), { h, k: 0.25, m: 1 });
    Object.assign(prop(7, 'snowburst', x, y, z, 11, 1 - seg(LS.blow + 1.4, LS.blow + 2), SNOW), { h, k: 0.9, m: 2 });
    const s = prop(4, 'snowstar', x, y + 5.4, z, 6.5 * easeOut(seg(LS.blow + 0, LS.blow + 0.35)), (1 - seg(LS.blow + 0.5, LS.blow + 1.1)) * 0.95, SNOW);
    Object.assign(s, { h: 4, k: 0, m: 0.5 * h, ny: 1 - seg(LS.blow + 0, LS.blow + 0.5) });
    // What it's left lying about: a good deal more snow than was ever in it.
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.35;
      const r = 3.6 + 4.6 * rnd(i, 31);
      const [x1, z1] = [x + Math.sin(a) * r, z + Math.cos(a) * r];
      if (Math.hypot(x1 - p.x, z1 - p.z) < 2.6) continue;
      Object.assign(prop(8 + i, 'drift', x1, ground(x1, z1) - 0.15, z1, 1.4 + 1.1 * rnd(i, 32), fade, SNOW), { h: (0.8 + 0.8 * rnd(i, 33)) * easeOut(seg(LS.blow + 0.12, LS.blow + 0.5)) * (0.4 + 0.6 * fade), m: i });
    }
  }
  if (on(LS.shrug)) sound('tap', p.x, p.z, 50, 0.5);

  // ---- The shots.
  if (t < LS.flake + 0.42) {
    // The page; and one flake.
    const k = sm(seg(0, LS.flake + 0.2));
    const o = eye(D0 + lerp(2.5, 2, k), lerp(-1.5, -1.1, k), lerp(1.9, 1.75, k), 0.9);
    camAt(o.x, o.y, o.z, PX(D0 + 0.25), up(0.62), PZ(D0 + 0.25), -8, 0.03);
    key(2.8, '#dfeaff', 6);
  } else if (t < LS.glass) {
    // Them, looking up; and away from them.
    const k = seg(LS.flake + 0.42, LS.glass);
    const o = eye(lerp(8.6, 11, k), lerp(4.2, 3.4, k), lerp(2.4, 4.4, k), 1.2);
    camAt(o.x, o.y, o.z, PX(1), g0 + 1.4, PZ(1), 6, 0);
    key(2.4, '#dfeaff', 14);
  } else if (t < LS.peer) {
    // The same; and on back, out through the glass.
    const k = easeOut(seg(LS.glass, LS.peer - 0.1));
    const q = inside(lerp(0.12, -0.2, k), lerp(-0.12, 0.35, k), lerp(0.78, 3.7, k));
    const f = { x: lerp(G.x, p.x + sx * 0.4, 0.55 * k), y: lerp(G.y - 0.16 * R, up(0.64), 0.6 * k), z: lerp(G.z, p.z + cz * 0.4, 0.55 * k) };
    camAt(q.x, Math.max(q.y, ground(q.x, q.z) + 0.7), q.z, f.x, f.y, f.z, lerp(12, -4, k), 0);
  } else if (t < LS.over - 0.02) {
    // From in there.
    const k = seg(LS.peer, LS.over);
    const q = inside(0.1, lerp(0.12, 0.2, k), 0.84);
    camAt(q.x, q.y, q.z, p.x + sx * 0.25, up(0.74), p.z + cz * 0.25, 10, 0.04 * Math.sin(t * 2));
    key(2.2, '#dfeaff', 4);
  } else if (t >= LS.in && t < LS.out) {
    // In there with them, while it goes on.
    const q = inside(0.1, 0.1, 0.72);
    camAt(q.x, q.y, q.z, p.x - sx * 1.2, G.y - 0.1, p.z - cz * 1.2, 18, 0.35 * Math.sin(t * 25));
  } else if (t < LS.pretty - 0.1) {
    const k = seg(LS.over, LS.pretty);
    const o = eye(D0 + 3.1 - 0.3 * k, -0.9 + 0.5 * k, 1.5, 0.85);
    camAt(o.x, o.y, o.z, p.x + sx * 0.5, up(0.58), p.z + cz * 0.5, -4, 0.03 * Math.sin(t * 20) * shaking);
    key(3, '#dfeaff', 6);
  } else if (t < LS.finger - 0.2) {
    // Isn't it pretty.
    const k = sm(seg(LS.pretty - 0.1, LS.finger - 0.2));
    const [x, z] = [G.x + sx * lerp(2, 1.62, k) + E.x * lerp(0.7, 0.35, k), G.z + cz * lerp(2, 1.62, k) + E.z * lerp(0.7, 0.35, k)];
    camAt(x, Math.max(ground(x, z) + 0.6, G.y + 0.2), z, G.x, G.y + 0.06, G.z, -6, 0);
    key(1.6, '#dfeaff', 4);
  } else if (t < LS.blow) {
    const k = seg(LS.finger - 0.2, LS.slip);
    const f = easeIn(seg(LS.slip, LS.blow));
    const o = eye(D0 + 4.3 - 0.4 * k, -1.2 + 0.5 * k, 1.5 - 0.3 * f, 0.7);
    camAt(o.x, o.y, o.z, lerp(p.x + sx * 0.4, G.x, 0.4 * f), lerp(up(0.98), G.y + 0.5, 0.6 * f), lerp(p.z + cz * 0.4, G.z, 0.4 * f), -2, 0.02);
    key(3, '#dfeaff', 7);
  } else if (t < LS.shrug - 0.35) {
    const k = easeOut(seg(LS.blow, LS.shrug - 0.35));
    const o = eye(D0 + 6 + 2 * k, -12 - 3 * k, 2.6 + 0.8 * k, 1.2);
    camAt(o.x, o.y, o.z, PX(D0 + 1.4 - 1.5 * k), g0 + 3, PZ(D0 + 1.4 - 1.5 * k), 8, 0.02);
    key(2.6, '#dfeaff', 22);
  } else {
    const k = sm(seg(LS.shrug - 0.35, LS.end));
    const o = eye(D0 + 3.3 - 0.5 * k, 0.8 - 0.3 * k, 1.45, 0.8);
    camAt(o.x, o.y, o.z, p.x, up(0.62), p.z, -5, 0);
    key(3, '#eef4ff', 7);
  }
}
defineMove('littlesnow', 'A Little Snow', littlesnow, LS.end, 18, 8);
setBlast('littlesnow', 33);
