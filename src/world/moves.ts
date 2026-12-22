/* The special moves: one for each staff's element, one for the grimoires and one for the mana sword. Each is a cutaway
   (see cutaway.ts), after the great moves of Godwars: the world stops, the camera is placed shot by shot, power gathers,
   and then the whole of it comes down. Blows land a chip at a time inside it; only the finisher may fell anyone.

   Every script below reads the same way: the beats (T1, T2...), the caster, the props, what lands when, and last the
   camera, shot by shot. Times are real seconds from the cast. */
import type { Element, WeaponKind } from '../engine/types';
import {
  act,
  actOn,
  AX,
  AZ,
  back,
  beats,
  blast,
  blaze,
  bolt,
  cam,
  camAt,
  card,
  chip,
  chipAll,
  clamp01,
  CutVictim,
  dark,
  cutDef,
  defineCut,
  each,
  easeIn,
  easeOut,
  finish,
  flash,
  fling,
  frame,
  impact,
  ground,
  hold,
  lerp,
  light,
  lines,
  midY,
  on,
  pin,
  prop,
  punch,
  propTo,
  rnd,
  scorch,
  crater,
  seg,
  shake,
  slow,
  sm,
  sound,
  sparks,
  streak,
  st,
  stand,
  up,
  vanish,
  vx,
  vz,
  X,
  Z,
} from './cutaway';
import type { FxTile } from './fxkit';

/** The move each weapon gives: a staff's by its element (the newer elements borrow the nearest of the four), and every
    other kind of weapon its own (the arms' are in moves2.ts). */
export const MOVE_OF: Record<Exclude<WeaponKind, 'staff'> | Element, string> = {
  fire: 'sunfall',
  frost: 'zero',
  storm: 'verdict',
  arcane: 'collapse',
  earth: 'colossus',
  wind: 'verdict',
  shadow: 'collapse',
  light: 'collapse',
  grimoire: 'pages',
  sword: 'severance',
  chains: 'fetters',
  scythe: 'harvest',
  gauntlets: 'barrage',
  bow: 'heavenpiercer',
  spear: 'heavenfall',
  daggers: 'stormfang',
  hammer: 'mountainfall',
  fans: 'tempest',
  talismans: 'ninefold',
  cannon: 'starbreaker',
};

// ---------------------------------------------------------------------------------------------------------------------
// Phrases the moves share.

/** What the world's light turns to while a move of each element is thrown. */
export const NIGHT: Record<Element, string> = { fire: '#1c0805', frost: '#03101e', storm: '#08081c', arcane: '#0f0818', earth: '#140c04', wind: '#04140e', shadow: '#0a0312', light: '#14120a' };

/** The light goes out over `inT`, holds at `k`, and comes back from `outAt`. */
export function dusk(k: number, outAt: number, inT = 0.4, tint = NIGHT[st.c.element]) {
  dark(sm(seg(0, inT)) * k * (1 - seg(outAt, outAt + 0.7)), tint);
}

/** The shot on the caster where they stand: `yawOff` round them (0: from the foe's side, looking back at them). */
export function onMe(yawOff: number, d: number, pitch = 0, fov = 0, roll = 0, h = 0.55) {
  cam(st.p.x, up(h), st.p.z, yawOff, d, pitch, fov, roll);
}

/** From behind the caster's shoulder (`side` to their right, `back` behind, eye at `h` of their height), at a point. */
export function shoulder(side: number, behind: number, h: number, tx: number, ty: number, tz: number, fov = 0, roll = 0) {
  const sx = Math.sin(st.c.yaw);
  const cx = Math.cos(st.c.yaw);
  camAt(st.p.x - sx * behind + cx * side, up(h), st.p.z - cx * behind - sx * side, tx, ty, tz, fov, roll);
}

/** The moment a great blow lands: a frame of pure light, the flash, the shake, the lens, the lines. */
export function wham(k = 1, tint = '#ffffff') {
  // (The great blows get an anime impact frame, the picture flashing to its negative; the lesser a frame of tone.)
  if (k >= 1.2) impact(0.08 + 0.05 * k);
  else frame(0.06, tint);
  flash(0.55 * k);
  shake(0.9 * k);
  punch(k);
  lines(k);
}

/** The ground under the move's heart. */
export const gy = () => ground(st.c.ax, st.c.az);
/** How tall someone caught stands. */
export const tall = (v: CutVictim) => v.u.def.scale * 2.2;

// Effects, built from the atlas cards and the particles.

/** A soft glow and a star: light itself. */
export function flare(x: number, y: number, z: number, size: number, life = 0.5, color = st.c.color) {
  card({ tile: 'light', x, y, z, size, grow: 1.5, life, color, hot: 1 });
  card({ tile: 'star', x, y, z, size: size * 0.7, grow: 1.9, life: life * 0.8, color, hot: 0.9, rot: rnd(x * 7 + z) * 6, spin: 1.2 });
}

/** A hit: the flipbook spark, a burst and a few glints thrown. */
export function hitFx(x: number, y: number, z: number, size = 1.6, color = st.c.color) {
  card({ book: 'hit', x, y, z, size, life: 0.32, color, hot: 0.8, rot: rnd(x + y * 3 + z * 5) * 6 });
  card({ tile: 'spikes', x, y, z, size: size * 0.5, grow: 2, life: 0.22, color, hot: 1, rot: rnd(x * 3 + z) * 6 });
  sparks(x, y, z, 10, 7, { life: 0.3, size: 0.22, color: st.c.core, fadeTo: color, drag: 5 });
}

/** A great explosion: the flipbook fireball, a burst, a white heart, smoke rolling up and embers flung out. */
export function boom(x: number, y: number, z: number, size: number, color = st.c.color, smoke = '#2a1d22') {
  card({ book: 'boom', x, y: y + size * 0.25, z, size: size * 1.25, life: 1.0, color, hot: 0.55 });
  card({ tile: 'burst', x, y, z, size: size * 0.6, grow: 2.2, life: 0.4, color, hot: 1, rot: rnd(x + z) * 6 });
  card({ tile: 'light', x, y, z, size: size * 1.4, grow: 1.3, life: 0.35, color: st.c.core, hot: 1, hold: 0.3 });
  for (let i = 0; i < 5; i++) {
    const a = rnd(i, x + z) * Math.PI * 2;
    card({ tile: 'smoke', x: x + Math.sin(a) * size * 0.2, y: y + size * 0.1, z: z + Math.cos(a) * size * 0.2, size: size * 0.55, grow: 2.2, life: 1.6, delay: 0.12 + i * 0.04, color: smoke, alpha: 0.55, smoke: true, vy: size * 0.35, vx: Math.sin(a) * size * 0.25, vz: Math.cos(a) * size * 0.25, rot: a, spin: 0.4 });
  }
  sparks(x, y, z, Math.round(30 + size * 6), 6 + size * 1.6, { life: 0.9, size: 0.3, color: st.c.core, fadeTo: color, gravity: 8, drag: 1.2 });
  sparks(x, y, z, 20, 3 + size * 0.5, { life: 1.3, size: 0.5, color, fadeTo: smoke, gravity: -1.5, drag: 2 });
  light(x, y + 1, z, 5, size * 4, 0.9);
}

/** A shock ring racing out along the ground. */
export function shock(x: number, z: number, size: number, life = 0.5, delay = 0, color = st.c.color, tile: FxTile = 'thickRing') {
  card({ tile, x, y: ground(x, z) + 0.12, z, size: size * 0.15, grow: 1 / 0.15, life, delay, color, face: 'ground', hot: 0.7 });
}

/** A column of light standing up out of the ground, `w` across, `h` tall. */
export function pillar(x: number, z: number, w: number, h: number, life = 0.8, color = st.c.color, delay = 0) {
  const y = ground(x, z) + h / 2;
  for (let i = 0; i < 2; i++) card({ tile: 'light', x, y, z, size: h, stretch: w / h, grow: 1.05, life, delay, color, face: 'yaw', yaw: st.c.yaw + i * Math.PI * 0.5, hot: 0.9 });
  card({ tile: 'light', x, y, z, size: h * 1.1, stretch: (w * 0.35) / h, life: life * 0.7, delay, color: st.c.core, hot: 1, hold: 0.3 });
}

/** Streaks of light drawn in toward a point from all round it (power gathering). */
export function gather(x: number, y: number, z: number, r: number, n: number, life: number, salt: number, color = st.c.color) {
  for (let i = 0; i < n; i++) {
    const a = rnd(i, salt) * Math.PI * 2;
    const b = (rnd(i, salt + 1) - 0.5) * 2;
    const dx = Math.sin(a) * Math.sqrt(1 - b * b) * r;
    const dy = b * r;
    const dz = Math.cos(a) * Math.sqrt(1 - b * b) * r;
    card({ tile: 'glint', x: x + dx, y: y + dy, z: z + dz, size: 0.5 + rnd(i, salt + 2) * 0.6, grow: 0.3, life, color, hot: 1, vx: -dx / life, vy: -dy / life, vz: -dz / life });
  }
}

/** A slash of light across someone, at an angle. */
export function slashAt(x: number, y: number, z: number, size: number, rot: number, color = st.c.color) {
  card({ tile: 'crescent', x, y, z, size, stretch: 1.9, grow: 1.25, life: 0.22, color, hot: 1, rot, hold: 0.2 });
  card({ tile: 'trace', x, y, z, size: size * 0.5, stretch: 4, grow: 1.6, life: 0.16, color: st.c.core, hot: 1, rot });
}

/** Where someone held aloft is put: lifted `h` off where they stood, swaying a little. */
export function aloft(v: CutVictim, i: number, h: number, sway = 0.12) {
  const t = st.t;
  hold(v, v.hx + Math.sin(t * 2.3 + i) * sway, v.hy + h + Math.sin(t * 3.1 + i * 1.7) * sway, v.hz + Math.cos(t * 2.7 + i) * sway);
}

/** A move whose blast is drawn wider than those it holds: everyone within `r` of its heart is hit when it lands. */
export const setBlast = (id: string, r: number) => {
  const d = cutDef(id);
  if (d) d.blast = r;
};
/** Make a move a duel: against one, and only that one. */
export const setDuel = (id: string) => {
  const d = cutDef(id);
  if (d) d.duel = true;
};
export const defineMove = (id: string, name: string, run: () => void, dur: number, reach = 16, area = 6.5, worth = 24, around = false, speed = 1) => defineCut(id, { name, run, dur, reach, area, worth, around, speed });

// ---------------------------------------------------------------------------------------------------------------------
// Fire: Sunfall.

/**
 * Sunfall. The staff goes up; the light runs out of the world and into a point high over the field, and the point
 * becomes a sun. The staff comes down. So does the sun.
 */
function sunfall() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.55; // the sun is lit
  const T2 = 1.45; // thrown down
  const T3 = 2.2; // it lands
  const SKY = 15;
  // The sun hangs over the middle of the line, a little past the foe.
  const sx = lerp(c.px, c.ax, 0.7);
  const sz = lerp(c.pz, c.az, 0.7);
  const sy = g + SKY;
  dusk(0.8, T3 + 0.4, 0.5);
  stand(c.px, c.pz);
  if (on(0)) act('Spellcast_Raise', T2, true);
  if (on(T2 - 0.1)) act('Spellcast_Shoot', 0.6, true);
  blaze(seg(0, 0.4) * (1 - seg(T3, T3 + 0.4)));
  if (t < T3) pin();

  // The sun: drawn out of the dark, swelling, white at the heart.
  if (t < T2) {
    const r = lerp(0.2, 3.4, easeOut(seg(0.15, T1 + 0.5))) + Math.sin(t * 9) * 0.08;
    prop(0, 'orb', sx, sy, sz, r, clamp01(seg(0.1, 0.3) * 2));
    prop(1, 'orb', sx, sy, sz, r * 1.7, 0.35 * seg(0.2, T1), c.core);
    if (t < T1 + 0.4) beats(0.1, T1 + 0.4, 6, (i) => gather(sx, sy, sz, 7, 8, 0.45, i * 3));
    beats(0.1, T2, 8, (i) => card({ tile: 'flame', x: sx, y: sy, z: sz, size: r * 2.4, grow: 1.4, life: 0.5, color: c.color, hot: 0.8, rot: i * 1.3, spin: 1.5 }));
    if (on(T1)) {
      flash(0.35);
      shake(0.25);
      flare(sx, sy, sz, 9, 0.6);
      light(sx, sy, sz, 4, 40, 1.2);
    }
  }
  // The fall: slow, enormous, its tail streaming back up to where it hung.
  if (t >= T2 && t < T3) {
    const k = easeIn(seg(T2, T3));
    const x = lerp(sx, c.ax, k);
    const y = lerp(sy, g + 1.2, k);
    const z = lerp(sz, c.az, k);
    propTo(0, 'comet', x, y, z, c.ax, g, c.az, lerp(3.4, 2.6, k));
    prop(1, 'orb', x, y, z, 4.5, 0.3, c.core);
    slow(0.08);
    lines(0.5 + k * 0.5);
    shake(0.15 + k * 0.4);
    beats(T2, T3, 7, (i) => sparks(x, y, z, 14, 4, { life: 0.7, size: 0.55, color: c.core, fadeTo: c.color, gravity: -2, drag: 2 }, i % 2 === 0));
    // The heat reaches them before it does.
    beats(T2 + 0.2, T3 - 0.05, 3, (i) => {
      chipAll(0.05);
      if (i === 0) each((v) => actOn(v, 'Hit_A', 0.5));
    });
    // The ground under it already burning.
    if (on(T2 + 0.3)) card({ tile: 'sigil', x: c.ax, y: g + 0.1, z: c.az, size: 6, grow: 1.6, life: T3 - T2, color: c.color, face: 'ground', spin: 1.2, hot: 0.6 });
  }
  if (on(T3)) {
    wham(1.3, '#ffe0b0');
    boom(c.ax, g + 1, c.az, 12);
    boom(c.ax, g + 3.5, c.az, 7, c.core);
    scorch(c.ax, c.az, 7.5);
    // A ring of fire left burning round the crater.
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + rnd(i, 50);
      const r = 3 + rnd(i, 51) * 4;
      const x = c.ax + Math.sin(a) * r;
      const z = c.az + Math.cos(a) * r;
      card({ tile: 'flame', x, y: ground(x, z) + 1, z, size: 2.2 + rnd(i, 52) * 1.4, grow: 1.4, life: 1.8, delay: 0.1 + rnd(i, 53) * 0.3, color: c.color, hot: 0.7, vy: 0.8, spin: (rnd(i, 54) - 0.5) * 2 });
    }
    shock(c.ax, c.az, 22, 0.6);
    shock(c.ax, c.az, 32, 0.9, 0.1, c.core, 'ring');
    pillar(c.ax, c.az, 6, 26, 1.0);
    sparks(c.ax, g + 0.5, c.az, 60, 18, { life: 0.8, size: 0.8, grow: 1.5, color: c.color, fadeTo: '#3a1208', drag: 3 }, true);
    light(c.ax, g + 3, c.az, 9, 45, 1.6, c.core);
    blast(c.ax, c.az, 0.85, 7, 9, 0.12);
  }
  // Aftershocks round the edge.
  beats(T3 + 0.15, T3 + 0.75, 4, (i) => {
    const a = c.yaw + i * 2.1 + rnd(i, 4);
    const r = 3 + rnd(i, 5) * 3;
    boom(c.ax + Math.sin(a) * r, g + 0.5, c.az + Math.cos(a) * r, 3.5);
    shake(0.35);
  });
  if (t >= T3) {
    slow(lerp(0.1, 0.55, seg(T3 + 0.3, c.dur)));
    const k = seg(T3, T3 + 0.9);
    if (k < 1) propTo(2, 'beam', c.ax, g, c.az, c.ax, g + 30, c.az, 4 * (1 - k * k), 1 - k);
  }

  // The caster from low in front, the sun swelling over them; then from behind them, up at it; riding it down; and the
  // field from the side as it goes up.
  if (t < T1) onMe(0.3, lerp(3.4, 4.2, seg(0, T1)), -0.22, 4, 0.04, 0.6);
  else if (t < T2) shoulder(1.6, 4.8, 0.2, lerp(st.p.x, sx, 0.5), lerp(up(1.1), sy, 0.48), lerp(st.p.z, sz, 0.5), 22, 0.06 - 0.12 * seg(T1, T2));
  else if (t < T3) {
    const k = easeIn(seg(T2, T3));
    const y = lerp(sy, g + 1.2, k);
    camAt(X(-3) + Math.cos(c.yaw) * 6, lerp(g + 4, g + 2.2, k), Z(-3) - Math.sin(c.yaw) * 6, lerp(sx, c.ax, k), y - 1, lerp(sz, c.az, k), 12, 0.08);
  } else cam(c.ax, g + 2, c.az, Math.PI * 0.5 + 0.5, lerp(12, 17, easeOut(seg(T3, c.dur))), 0.12 + 0.1 * seg(T3, c.dur), 8, -0.05);
}
defineMove('sunfall', 'Sunfall', sunfall, 4.0, 18, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Frost: Absolute Zero.

/**
 * Absolute Zero. The staff is set down. A circle of frost runs out over the ground, and everything in it stops: ice
 * comes up round them, over them. A breath of nothing. Then a closed hand, and all of it breaks.
 */
function zero() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.5; // the circle is drawn
  const T2 = 1.6; // all is ice
  const T3 = 2.45; // it shatters
  const n = c.victims.length;
  dusk(0.72, T3 + 0.4, 0.5);
  stand(c.px, c.pz);
  if (on(0)) act('Spellcast_Long', T1 + 0.3, true);
  if (on(T2 - 0.05)) act('Spellcast_Raise', 0.8, true);
  if (on(T3 - 0.15)) act('Spellcast_Shoot', 0.6, true);
  blaze(seg(0, 0.3) * (1 - seg(T3 + 0.2, T3 + 0.6)));
  if (t < T3) pin();

  // The circle, opening out from under the foe and turning slowly.
  const R = 8;
  if (t < T3 + 0.2) {
    const k = easeOut(seg(0.1, T1 + 0.4));
    prop(0, 'circle', c.ax, g + 0.08, c.az, R * k, 0.9 * (1 - seg(T3, T3 + 0.2)), c.core);
  }
  beats(0.1, T2, 6, (i) => shock(c.ax, c.az, R * 2.2, 0.7, 0, i % 2 ? c.core : c.color, i % 2 ? 'ring' : 'twirl'));
  // A spire comes up round each one caught, then round the edge.
  const spires = Math.min(14, Math.max(8, n * 2));
  for (let i = 0; i < spires; i++) {
    const at = T1 + (i / spires) * (T2 - T1);
    if (t < at || t >= T3) continue;
    let x: number;
    let z: number;
    let h: number;
    if (i < n * 2 && i < 10) {
      const v = c.victims[i >> 1];
      const a = c.yaw + (i % 2 ? 1 : -1) * 0.9 + rnd(i, 3);
      const r = 0.5 + 0.35 * v.u.def.scale;
      x = v.hx + Math.sin(a) * r;
      z = v.hz + Math.cos(a) * r;
      h = tall(v) * (1.1 + rnd(i, 4) * 0.4);
    } else {
      const a = (i / spires) * Math.PI * 2 + rnd(i, 1);
      const r = R * (0.55 + rnd(i, 2) * 0.35);
      x = c.ax + Math.sin(a) * r;
      z = c.az + Math.cos(a) * r;
      h = 2.4 + rnd(i, 4) * 2.4;
    }
    const k = back(seg(at, at + 0.22));
    const sp = propTo(1 + i, 'spire', x, ground(x, z), z, c.ax, 0, c.az, 0.55 + h * 0.12, 1, i % 3 ? c.color : c.core);
    sp.h = h * k;
    if (on(at)) {
      sparks(x, ground(x, z) + 0.3, z, 8, 3, { life: 0.5, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 8 });
      shake(0.12);
    }
  }
  // Each one freezes, in turn.
  each((v, i) => {
    const at = T1 + 0.15 + (i / Math.max(1, n)) * (T2 - T1 - 0.3);
    if (t >= at && t < T3) v.iced = true;
    if (on(at)) {
      chip(v, 0.08);
      actOn(v, 'Hit_A', 0.25, true);
      hitFx(v.hx, midY(v), v.hz, 2, c.core);
      card({ tile: 'twirl', x: v.hx, y: g + 0.1, z: v.hz, size: 1, grow: 3, life: 0.5, color: c.color, face: 'ground', spin: 3 });
    }
  });
  // The breath of nothing: snow hanging in the air.
  if (on(T2)) {
    for (let i = 0; i < 26; i++) {
      const a = rnd(i, 11) * Math.PI * 2;
      const r = rnd(i, 12) * R;
      card({ tile: 'glint', x: c.ax + Math.sin(a) * r, y: g + 0.5 + rnd(i, 13) * 4, z: c.az + Math.cos(a) * r, size: 0.25 + rnd(i, 14) * 0.3, life: T3 - T2 + 0.6, color: '#ffffff', hot: 1, vy: -0.25, spin: 1 });
    }
  }
  if (t >= T2 && t < T3) {
    slow(0);
    dark(0.85 + 0.1 * seg(T2, T3), NIGHT.frost);
  }
  if (on(T3)) {
    wham(1.25, '#eafcff');
    each((v) => {
      v.iced = false;
      const y = midY(v);
      hitFx(v.hx, y, v.hz, 3, c.core);
      card({ tile: 'spikes', x: v.hx, y, z: v.hz, size: 3.4, grow: 2.4, life: 0.4, color: c.color, hot: 1 });
      card({ tile: 'light', x: v.hx, y, z: v.hz, size: 5, grow: 1.4, life: 0.3, color: c.core, hot: 1 });
      sparks(v.hx, y, v.hz, 40, 13, { life: 1.0, size: 0.4, color: '#ffffff', fadeTo: c.color, gravity: 16, drag: 0.8 });
      for (let k = 0; k < 6; k++) {
        const a = rnd(k, v.u.uid) * Math.PI * 2;
        card({ tile: 'glint', x: v.hx, y, z: v.hz, size: 0.9, life: 0.7, color: '#ffffff', hot: 1, vx: Math.sin(a) * 8, vy: 3 + rnd(k, 9) * 5, vz: Math.cos(a) * 8, spin: 8 });
      }
    });
    for (let i = 0; i < spires; i++) {
      const pr = c.props[1 + i];
      sparks(pr.x, pr.y + pr.h * 0.5, pr.z, 12, 8, { life: 0.8, size: 0.4, color: c.core, fadeTo: c.color, gravity: 14, drag: 0.6 });
      card({ tile: 'burst', x: pr.x, y: pr.y + pr.h * 0.5, z: pr.z, size: pr.h * 0.6, grow: 1.8, life: 0.35, color: c.color, hot: 1 });
    }
    shock(c.ax, c.az, R * 3, 0.6, 0, c.core);
    shock(c.ax, c.az, R * 4, 0.9, 0.08, c.color, 'ring');
    flare(c.ax, g + 2, c.az, 12, 0.5, c.core);
    sparks(c.ax, g + 0.3, c.az, 50, 14, { life: 1.4, size: 1.6, grow: 2.5, color: '#dff6ff', alpha: 0.35, gravity: -0.5, drag: 3, glow: false }, true);
    light(c.ax, g + 3, c.az, 8, 40, 1.4, c.core);
    blast(c.ax, c.az, 0.84, 5, 8, 0.1);
    crater(c.ax, c.az, 7.5);
  }
  if (t >= T3) slow(lerp(0.12, 0.55, seg(T3 + 0.3, c.dur)));

  // The caster setting the staff down, close; the circle from above as it runs out; round the field among the ice;
  // close on the foe, frozen; and the shatter from wide.
  const f = c.victims[0];
  if (t < T1) onMe(-0.5, lerp(2.8, 3.4, seg(0, T1)), 0.05, -2, -0.05, 0.5);
  else if (t < T2) cam(c.ax, g + 1, c.az, 0.9 + seg(T1, T2) * 0.9, lerp(11, 9, sm(seg(T1, T2))), lerp(0.55, 0.22, sm(seg(T1, T2))), 6, 0.03);
  else if (t < T3) {
    const k = seg(T2, T3);
    if (f) camAt(f.hx + Math.sin(c.yaw + 2.6) * lerp(3.2, 2.6, k), f.hy + tall(f) * 0.6, f.hz + Math.cos(c.yaw + 2.6) * lerp(3.2, 2.6, k), f.hx, f.hy + tall(f) * 0.5, f.hz, -4, 0.04);
    else cam(c.ax, g + 1.2, c.az, 2.4, 5, 0.1, -4);
  } else cam(c.ax, g + 1.5, c.az, Math.PI * 0.5 + 0.6, lerp(10, 15, easeOut(seg(T3, c.dur))), 0.25, 6, -0.04);
}
defineMove('zero', 'Absolute Zero', zero, 3.8, 15, 7.5);

// ---------------------------------------------------------------------------------------------------------------------
// Storm: Thunderking's Verdict.

/**
 * Thunderking's Verdict. The caster rises; a thunderhead rolls in low over the field, lit from inside. It strikes:
 * once, again, faster, each a sentence passed on someone. It goes quiet, and white. Then the verdict.
 */
function verdict() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.75; // the storm is over them
  const T2 = 2.0; // the strikes stop
  const T3 = 2.45; // the verdict
  const HIGH = 12;
  const n = c.victims.length;
  dusk(0.88, T3 + 0.5, 0.45);
  stand(c.px, c.pz, c.yaw, 0.9 * easeOut(seg(0, T1)) * (1 - easeIn(seg(T3 + 0.4, c.dur))));
  if (on(0)) act('Spellcast_Raise', T2, true);
  if (on(T3 - 0.2)) act('Spellcast_Shoot', 0.7, true);
  blaze(0.6 + 0.4 * Math.abs(Math.sin(t * 13)));
  if (t < T2 + 0.05) each((v, i) => aloft(v, i, 0.3 * seg(T1, T1 + 0.3), 0.05));
  else if (t < T3) pin();

  // The thunderhead, rolling in, and lit inside it.
  const rC = 10 * easeOut(seg(0, T1));
  const lit = t >= T2 && t < T3 ? seg(T2, T3) : 0;
  if (t < T3 + 0.8) prop(0, 'cloud', c.ax, g + HIGH, c.az, rC, 1 - seg(T3 + 0.3, T3 + 0.8), lit > 0 ? c.core : c.color).h = lit;
  beats(0.15, T3, 14, (i) => {
    const a = rnd(i, 1) * Math.PI * 2;
    const b = a + 1 + rnd(i, 2) * 2;
    const r = rC * 0.6;
    bolt(c.ax + Math.sin(a) * r, g + HIGH - 0.5, c.az + Math.cos(a) * r, c.ax + Math.sin(b) * r, g + HIGH - 1, c.az + Math.cos(b) * r, 0.18, 0.18, c.color);
    light(c.ax, g + HIGH, c.az, 2, 20, 0.15);
  });
  // A thread of light from the staff up into it.
  if (t > 0.3 && t < T3) propTo(1, 'beam', st.p.x, up(1.05), st.p.z, c.ax, g + HIGH - 1, c.az, 0.08, 0.6 + 0.4 * Math.sin(t * 40), c.core);
  // The strikes, coming faster.
  beats(T1, T2, 9, (i) => {
    const v = c.victims[i % Math.max(1, n)];
    const x = v ? v.x : AX(rnd(i, 7) * 4 - 2, rnd(i, 8) * 4 - 2);
    const z = v ? v.z : AZ(rnd(i, 7) * 4 - 2, rnd(i, 8) * 4 - 2);
    const y = v ? midY(v) : ground(x, z);
    const sx = x + (rnd(i, 9) - 0.5) * 6;
    const sz = z + (rnd(i, 10) - 0.5) * 6;
    bolt(sx, g + HIGH - 1, sz, x, y, z, 0.5, 0.28);
    bolt(sx, g + HIGH - 1, sz, x, y, z, 0.25, 0.2, c.color);
    hitFx(x, y, z, 2.6);
    flare(x, y, z, 4, 0.25, c.core);
    card({ tile: 'light', x: sx, y: g + HIGH - 1.2, z: sz, size: 6, life: 0.3, color: c.color, hot: 1 });
    shock(x, z, 5, 0.35, 0, c.color, 'ring');
    light(x, y + 1, z, 5, 18, 0.25, c.core);
    flash(0.25);
    shake(0.4);
    if (v) {
      chip(v, 0.06);
      actOn(v, 'Hit_A', 0.3);
    }
  }, 0.75);
  // The hush: the cloud goes white, the world holds its breath.
  if (t >= T2 && t < T3) {
    slow(0);
    beats(T2, T3, 3, () => gather(c.ax, g + HIGH - 1, c.az, 9, 10, 0.3, t * 10, c.core));
  }
  if (on(T3)) {
    wham(1.45, '#efeaff');
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      bolt(c.ax + Math.sin(a) * 3, g + HIGH + 2, c.az + Math.cos(a) * 3, c.ax, g, c.az, 0.7, 0.45);
    }
    each((v) => {
      bolt(c.ax, g + HIGH, c.az, v.x, midY(v), v.z, 0.45, 0.5);
      hitFx(v.x, midY(v), v.z, 3);
    });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rnd(i, 20);
      const r = 6 + rnd(i, 21) * 5;
      bolt(c.ax, g + 0.2, c.az, c.ax + Math.sin(a) * r, ground(c.ax + Math.sin(a) * r, c.az + Math.cos(a) * r) + 0.2, c.az + Math.cos(a) * r, 0.3, 0.5, c.color);
    }
    card({ book: 'hit', x: c.ax, y: g + 2, z: c.az, size: 12, life: 0.45, color: c.color, hot: 1 });
    flare(c.ax, g + 2, c.az, 14, 0.6, c.core);
    shock(c.ax, c.az, 26, 0.55, 0, c.core);
    shock(c.ax, c.az, 34, 0.85, 0.08, c.color, 'ring');
    card({ tile: 'bolt', x: c.ax, y: g + 0.15, z: c.az, size: 9, grow: 1.6, life: 0.7, color: c.color, face: 'ground', hot: 1, rot: c.yaw });
    sparks(c.ax, g + 0.5, c.az, 90, 16, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: c.color, gravity: 6, drag: 2 });
    light(c.ax, g + 4, c.az, 10, 50, 1.2, c.core);
    scorch(c.ax, c.az, 6);
    blast(c.ax, c.az, 0.46, 6, 10, 0.15);
  }
  if (t >= T3) {
    slow(lerp(0.1, 0.55, seg(T3 + 0.3, c.dur)));
    const k = seg(T3, T3 + 0.7);
    if (k < 1) propTo(2, 'beam', c.ax, g + HIGH + 20, c.az, c.ax, g, c.az, 3.2 * (1 - k * k), 1, c.core);
    // It crackles on a while.
    beats(T3 + 0.1, c.dur - 0.3, 7, (i) => {
      const a = rnd(i, 30) * Math.PI * 2;
      const r = 2 + rnd(i, 31) * 6;
      const x = c.ax + Math.sin(a) * r;
      const z = c.az + Math.cos(a) * r;
      bolt(c.ax, g + 0.4, c.az, x, ground(x, z) + 0.3, z, 0.2, 0.2, c.color);
    });
  }

  // Low behind the caster as they rise and the cloud rolls in; round the field as it strikes, closing in; the
  // caster's face in the hush; and the verdict from far off.
  if (t < T1) shoulder(-1.2, 3.4, 0.3, c.ax, g + HIGH * 0.7, c.az, 10, -0.08);
  else if (t < T2) cam(c.ax, g + 1.6, c.az, 0.7 + 1.1 * seg(T1, T2), lerp(11, 8.5, seg(T1, T2)), 0.12, 6, 0.04 * Math.sin(t * 2));
  else if (t < T3) onMe(0.25, lerp(3.6, 3.1, seg(T2, T3)), -0.34, 14, 0.03, 0.8);
  else cam(c.ax, g + 3, c.az, Math.PI * 0.5 - 0.5, lerp(14, 19, easeOut(seg(T3, c.dur))), 0.05, 10, 0.05);
}
defineMove('verdict', "Thunderking's Verdict", verdict, 3.9, 17, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Arcane: Void Collapse.

/**
 * Void Collapse. A hand pushed out, and the air over the foe tears: a black heart, light pouring into it. Everything
 * near it is dragged in, round and round, smaller and smaller, into nothing. Nothing at all, for a breath. Then
 * everything it took comes back out at once, as light.
 */
function collapse() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.45; // the tear opens
  const T2 = 1.9; // it closes on them
  const T3 = 2.35; // it bursts
  const cy = g + 2.6;
  dusk(0.92, T3 + 0.3, 0.35, '#08040f');
  stand(c.px, c.pz);
  if (on(0)) act('Spellcast_Shoot', 0.5, true);
  if (on(T1)) act('Spellcasting', T2 - T1, true);
  if (on(T2)) act('Spellcast_Raise', 0.6, true);
  blaze(seg(0, 0.3));

  // The void: opening, swelling, then collapsing to a point.
  let r = 0;
  if (t < T1) r = 0.6 * easeOut(seg(0.05, T1));
  else if (t < T2) r = lerp(0.6, 2.4, easeOut(seg(T1, T2 - 0.4)));
  else if (t < T3) r = 2.4 * (1 - easeIn(seg(T2, T3 - 0.05)));
  if (r > 0.02) prop(0, 'void', c.ax, cy, c.az, r, 1);
  if (t < T3) prop(1, 'circle', c.ax, g + 0.08, c.az, 4 + r * 2.2, 0.7 * seg(0, T1), c.color);
  if (on(T1)) {
    flash(0.3);
    shake(0.3);
    flare(c.ax, cy, c.az, 4, 0.4, c.color);
    shock(c.ax, c.az, 12, 0.5);
  }
  // Light (and dust, and anything not nailed down) pouring in.
  if (t > 0.1 && t < T3) beats(0.1, T3, 16, (i) => gather(c.ax, cy, c.az, 9, 9, 0.5, i * 7, i % 2 ? c.color : c.core));
  // Those caught, dragged in and round it, smaller as they go.
  const n = c.victims.length;
  each((v, i) => {
    if (t >= T3) return;
    const pull = easeIn(seg(T1 - 0.1, T2));
    const crush = seg(T2, T3 - 0.05);
    const a0 = Math.atan2(v.hx - c.ax, v.hz - c.az);
    const d0 = Math.hypot(v.hx - c.ax, v.hz - c.az);
    const a = a0 + 5 * pull * pull + i * 0.2 + t * 2 * pull;
    const d = lerp(d0, 1.6 + r * 0.6 + (i % 3) * 0.5, pull) * (1 - crush);
    const y = lerp(v.hy, cy - tall(v) * 0.4 + Math.sin(i * 1.7) * 0.8 * (1 - crush), pull);
    hold(v, c.ax + Math.sin(a) * d, y, c.az + Math.cos(a) * d, pull > 0.5, t * 6 * pull, lerp(1, 0.75, pull) * (1 - 0.9 * crush));
  });
  beats(T1 + 0.2, T2, 6, (i) => {
    const v = c.victims[i % Math.max(1, n)];
    if (!v) return;
    chip(v, 0.05);
    hitFx(v.x, midY(v), v.z, 1.6);
    if (i === 0) each((u) => actOn(u, 'Jump_Idle', 2, true));
  });
  if (t >= T1 && t < T2) {
    lines(0.45);
    shake(0.12);
    slow(0.02);
  }
  if (t >= T2 && t < T3) {
    slow(0);
    dark(0.98, '#040208');
  }
  if (on(T3)) {
    wham(1.5, c.core);
    frame(0.09, c.core);
    boom(c.ax, cy, c.az, 9, c.color, '#3b2a4a');
    flare(c.ax, cy, c.az, 16, 0.7, c.core);
    card({ tile: 'sigil', x: c.ax, y: cy, z: c.az, size: 6, grow: 3.5, life: 0.7, color: c.color, hot: 1, spin: 2 });
    for (let i = 0; i < 3; i++) shock(c.ax, c.az, 18 + i * 10, 0.5 + i * 0.2, i * 0.08, i % 2 ? c.core : c.color, i === 1 ? 'ring' : 'thickRing');
    sparks(c.ax, cy, c.az, 120, 20, { life: 0.9, size: 0.35, color: c.core, fadeTo: c.color, drag: 2.2 });
    sparks(c.ax, cy, c.az, 40, 8, { life: 1.4, size: 0.9, grow: 1.4, color: c.color, fadeTo: '#5a2a8a', drag: 1.5 });
    light(c.ax, cy, c.az, 10, 45, 1.5, c.core);
    each((v) => {
      v.u.x = c.ax + Math.sin(c.yaw * 3 + v.u.uid) * 1.2;
      v.u.z = c.az + Math.cos(c.yaw * 3 + v.u.uid) * 1.2;
      v.u.y = cy - tall(v) * 0.5;
    });
    blast(c.ax, c.az, 0.72, 9, 7, 0.1);
    crater(c.ax, c.az, 7.5);
  }
  if (t >= T3) {
    slow(lerp(0.12, 0.6, seg(T3 + 0.3, c.dur)));
    const k = seg(T3, T3 + 0.6);
    if (k < 1) prop(2, 'orb', c.ax, cy, c.az, 3 + 9 * easeOut(k), 1 - k, c.core);
    if (k < 1) prop(3, 'dome', c.ax, g, c.az, 5 + 14 * easeOut(k), 0.8 * (1 - k));
  }

  // From behind the hand as it opens; slowly round it as it feeds, closing in; tight on the point; and from far out.
  if (t < T1) shoulder(1.0, 2.6, 0.55, c.ax, cy, c.az, -2, 0.05);
  else if (t < T2) cam(c.ax, cy - 0.5, c.az, 0.5 - 1.2 * sm(seg(T1, T2)), lerp(10, 7, sm(seg(T1, T2))), 0.12, lerp(4, -2, seg(T1, T2)), 0.15 * sm(seg(T1, T2)));
  else if (t < T3) cam(c.ax, cy, c.az, -0.7, lerp(6, 4.5, seg(T2, T3)), 0.05, -8, 0.15);
  else cam(c.ax, cy - 0.5, c.az, Math.PI * 0.5 + 0.3, lerp(11, 17, easeOut(seg(T3, c.dur))), 0.1, 10, -0.04);
}
defineMove('collapse', 'Void Collapse', collapse, 3.7, 16, 6.5);

// ---------------------------------------------------------------------------------------------------------------------
// Grimoire: Thousand Pages.

/**
 * Thousand Pages. The book opens in the air before its reader and empties: a storm of pages round the foe, every one
 * an edge, lifting them, cutting and cutting. Over them the book swells, opens wide, and claps shut on them.
 */
function pages() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.6; // the pages are out
  const T2 = 2.05; // the book over them
  const T3 = 2.55; // it shuts
  const n = c.victims.length;
  dusk(0.75, T3 + 0.4, 0.4);
  stand(c.px, c.pz);
  if (on(0)) act('Spellcasting', T1 + 0.2, true);
  if (on(T1)) act('Spellcast_Long', T2 - T1, true);
  if (on(T2)) act('Spellcast_Raise', 0.5, true);
  if (on(T3 - 0.1)) act('Spellcast_Shoot', 0.6, true);
  blaze(seg(0, 0.3));

  // The book, opening before the caster; then gone up over the foe, huge, and down.
  if (t < T1 + 0.2) {
    const k = easeOut(seg(0, T1));
    const tb = prop(0, 'tome', X(0.9), up(0.6) + 0.3 * k, Z(0.9), 0.6 + 0.4 * k, 1);
    tb.h = k;
    if (on(0.2)) flare(X(0.9), up(0.6), Z(0.9), 2.4, 0.5);
    beats(0.1, T1, 6, (i) => card({ tile: 'glint', x: X(0.9), y: up(0.7), z: Z(0.9), size: 0.5, life: 0.6, color: '#ffffff', hot: 1, vx: Math.sin(c.yaw + (rnd(i, 1) - 0.5)) * 9, vy: 1 + rnd(i, 2) * 2, vz: Math.cos(c.yaw + (rnd(i, 1) - 0.5)) * 9 }));
  } else if (t >= T2 - 0.3 && t < T3 + 0.25) {
    const open = t < T3 - 0.2 ? easeOut(seg(T2 - 0.3, T2 + 0.2)) : 1 - easeIn(seg(T3 - 0.2, T3));
    // (Face down over them: its covers swing down round them as it shuts, the spine coming to rest above them.)
    const y = t < T3 - 0.2 ? lerp(g + 13, g + 8.5, easeOut(seg(T2 - 0.3, T2 + 0.2))) : lerp(g + 8.5, g + 7.6, easeIn(seg(T3 - 0.2, T3)));
    const tb = prop(0, 'tome', c.ax, y, c.az, lerp(2, 7, easeOut(seg(T2 - 0.3, T2 + 0.2))), 1 - seg(T3 + 0.05, T3 + 0.25));
    tb.h = open;
    tb.k = 1;
    if (on(T2 - 0.3)) {
      flare(c.ax, g + 10, c.az, 10, 0.5);
      shake(0.3);
    }
    if (t >= T3 - 0.2 && t < T3) lines(0.8);
  }
  // The storm of pages round them, rising.
  if (t >= T1 - 0.1 && t < T3) {
    const k = seg(T1 - 0.1, T1 + 0.3);
    const pg = prop(1, 'pages', c.ax, g, c.az, lerp(1, 4.2, easeOut(k)) * (1 - 0.6 * easeIn(seg(T2, T3))), 1);
    pg.h = 2 + 3 * k;
    pg.tx = t; // (how far round they've gone)
  }
  // Those caught, lifted into it and turned about.
  if (t < T3) {
    each((v, i) => {
      const k = sm(seg(T1, T1 + 0.5));
      aloft(v, i, k * (1.4 + (i % 3) * 0.5) - easeIn(seg(T3 - 0.2, T3)) * 1.4 * k, 0.2 * k);
      v.spin = k * Math.sin(t * 3 + i) * 0.5;
    });
  }
  // Cut and cut and cut.
  beats(T1, T2, 16, (i) => {
    const v = c.victims[i % Math.max(1, n)];
    if (!v) return;
    const y = midY(v);
    slashAt(v.x, y, v.z, 2.6, rnd(i, 3) * Math.PI);
    sparks(v.x, y, v.z, 5, 5, { life: 0.5, size: 0.35, color: '#fff7e6', fadeTo: c.color, gravity: 3, drag: 3 });
    chip(v, 0.025);
    if (i < n) actOn(v, 'Hit_A', 0.3);
    shake(0.15);
  }, 0.85);
  if (t >= T1 && t < T2) slow(0.02);
  if (t >= T2 && t < T3) slow(0);
  if (on(T3)) {
    wham(1.3, '#fff6e0');
    boom(c.ax, g + 1, c.az, 7, c.color, '#2a2230');
    shock(c.ax, c.az, 20, 0.5, 0, c.core);
    shock(c.ax, c.az, 28, 0.8, 0.08, c.color, 'ring');
    // Every page at once, thrown out.
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + rnd(i, 40);
      const s = 7 + rnd(i, 41) * 9;
      card({ tile: 'glint', x: c.ax, y: g + 1 + rnd(i, 42) * 2, z: c.az, size: 0.6 + rnd(i, 43) * 0.5, life: 0.9, color: i % 3 ? '#fff7e6' : c.color, hot: 1, vx: Math.sin(a) * s, vy: 1 + rnd(i, 44) * 5, vz: Math.cos(a) * s, spin: 6 });
    }
    sparks(c.ax, g + 1, c.az, 60, 14, { life: 1.3, size: 0.55, color: '#fffaf0', fadeTo: '#d8c8a8', gravity: 2, drag: 2.5, glow: false });
    sparks(c.ax, g + 1, c.az, 60, 12, { life: 0.8, size: 0.3, color: c.core, fadeTo: c.color, drag: 2 });
    light(c.ax, g + 2, c.az, 8, 40, 1.3, c.core);
    blast(c.ax, c.az, 0.6, 6, 8, 0.1);
    crater(c.ax, c.az, 7.5);
  }
  if (t >= T3) slow(lerp(0.12, 0.55, seg(T3 + 0.3, c.dur)));

  // The book opening, over the caster's shoulder; round the storm of pages; up at the book over them; and the clap.
  if (t < T1) shoulder(1.2, 3.3, 0.85, X(0.9), up(0.6), Z(0.9), 0, 0.04);
  else if (t < T2 - 0.3) cam(c.ax, g + 2, c.az, 0.6 + 1.6 * seg(T1, T2), lerp(9.5, 7.5, seg(T1, T2)), 0.15, 6, 0.06 * Math.sin(t * 1.5));
  else if (t < T3) camAt(AX(-8, 7), g + 3.5, AZ(-8, 7), c.ax, g + 4.5, c.az, 10, -0.05);
  else cam(c.ax, g + 1.5, c.az, Math.PI * 0.5 + 0.4, lerp(11, 16, easeOut(seg(T3, c.dur))), 0.2, 8, -0.04);
}
defineMove('pages', 'Thousand Pages', pages, 3.8, 16, 6.5);

// ---------------------------------------------------------------------------------------------------------------------
// Mana sword: Mana Severance.

/**
 * Mana Severance. The blade raised over the head, the mana drawn in; one great sweep, a whirl of it round the caster,
 * and everyone caught is thrown up. Then the caster is at each of them in turn, too fast to follow, every cut a whirl
 * round its man; then high over them all, the blade grown as long as a tower, and it comes down once, through all of
 * them and the ground under them.
 */
/** A whirl of the blade's colour: streaked sheets laid round a point, turning (`face` ground: round the waist; camera:
 *  wrapped round someone as the lens sees them). */
function whirlAt(x: number, y: number, z: number, size: number, dir: number, face: 'ground' | 'camera', rot = 0) {
  const c = st.c;
  for (let j = 0; j < 3; j++)
    card({ tile: 'twirl', x, y: y + j * 0.06, z, size: size * (1 - j * 0.16), grow: 1.15 + j * 0.05, life: 0.32 + j * 0.05, face, spin: -dir * (8 + j * 3), rot: rot + j * 1.9, hot: j === 2 ? 0.7 : 0.35, alpha: 0.95, color: j === 2 ? c.core : c.color });
}
function severance() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  const T1 = 0.55; // the sweep: up they go
  const T2 = 0.85; // the blitz
  const T4 = 2.3; // high over them, the blade growing
  const T5 = 2.8; // the downstroke
  const T6 = 3.0; // through
  const n = c.victims.length;
  // (However many there are, the blitz fills its time.)
  const STEP = n ? Math.min(0.16, 1.25 / n) : 0.4;
  const T3 = T2 + STEP * Math.max(1, n);
  const HIGH = 6.5;
  dusk(0.8, T6 + 0.4, 0.35);
  blaze(clamp01(seg(0, 0.4) * 1.2));
  // Where the caster hangs for the downstroke: short of the foe, high.
  const hx = AX(-3.2);
  const hz = AZ(-3.2);
  const at = (v: CutVictim) => ({ x: v.x, y: midY(v), z: v.z });

  // The caster: raised blade; the sweep; at each in turn; above them; down.
  if (t < T2 || t >= T3) {
    if (t < T3) stand(c.px, c.pz);
    else if (t < T4) {
      stand(c.px, c.pz);
      vanish();
    } else if (t < T6 + 0.1) stand(hx, hz, c.yaw, HIGH * (t < T5 ? easeOut(seg(T4, T4 + 0.2)) : 1 - 0.25 * easeIn(seg(T5, T6))));
    else stand(hx, hz, c.yaw, HIGH * 0.75 * (1 - easeIn(seg(T6 + 0.1, T6 + 0.45))));
  } else if (n) {
    const i = Math.min(n - 1, Math.floor((t - T2) / STEP));
    const p = at(c.victims[i]);
    const from = i ? at(c.victims[i - 1]) : { x: c.px, y: up(0.5), z: c.pz };
    const dx = p.x - from.x;
    const dz = p.z - from.z;
    const dl = Math.hypot(dx, dz) || 1;
    stand(p.x + (dx / dl) * 0.9, p.z + (dz / dl) * 0.9, Math.atan2(dx, dz), Math.max(0, p.y - 1.1 - ground(p.x, p.z)));
    if (on(T2 + i * STEP)) {
      act(i % 2 ? '2H_Melee_Attack_Slice' : '1H_Melee_Attack_Slice_Horizontal', STEP, true);
      streak(from.x, from.y, from.z, p.x, p.y, p.z, 0.04, 0.25, c.core);
      whirlAt(p.x, p.y, p.z, 4.2, i % 2 ? 1 : -1, 'camera', rnd(i, 3) * Math.PI * 2);
      card({ book: 'hit', x: p.x, y: p.y, z: p.z, size: 2.2, life: 0.3, color: c.color, hot: 0.9, rot: rnd(i, 4) * 6 });
      sparks(p.x, p.y, p.z, 10, 8, { life: 0.35, size: 0.25, color: c.core, fadeTo: c.color, drag: 4 });
      light(p.x, p.y, p.z, 3, 12, 0.15);
      shake(0.25);
      chip(c.victims[i], 0.25);
      actOn(c.victims[i], 'Hit_A', 0.25);
      if (i % 2 === 0) sound('swing_heavy', p.x, p.z, 60, 0.8);
    }
  } else stand(c.px, c.pz);
  // 0: the blade raised over the head, the mana drawn in to it.
  if (on(0)) act('Spellcast_Raise', T1, true);
  if (t < T1) {
    beats(0.05, T1, 5, (i) => gather(st.p.x, up(0.55), st.p.z, 3, 6, 0.35, i * 5));
    if (on(0.2)) card({ tile: 'glint', x: st.p.x + Math.sin(c.yaw) * 0.3, y: up(1.05), z: st.p.z + Math.cos(c.yaw) * 0.3, size: 1.4, grow: 1.6, life: 0.2, hot: 1, color: c.core });
  }
  // 0.55: the sweep: a whirl round the caster, dust off the ground; up they go.
  if (on(T1)) {
    act('2H_Melee_Attack_Spin', 0.4, true);
    const px = st.p.x;
    const pz = st.p.z;
    const g0 = ground(px, pz);
    whirlAt(px, up(0.45), pz, 9, 1, 'ground', c.yaw);
    card({ tile: 'swirl', x: px, y: up(0.4), z: pz, size: 10, grow: 1.2, life: 0.45, face: 'ground', spin: -7, hot: 0.3, alpha: 0.7 });
    card({ tile: 'puffRing', x: px, y: g0 + 0.15, z: pz, size: 4.5, grow: 2.6, life: 0.8, alpha: 0.5, face: 'ground', color: '#b9b4c4' });
    sparks(px, g0 + 0.3, pz, 16, 7, { life: 0.9, size: 0.7, color: '#8d8898', fadeTo: '#4a4652', drag: 3, gravity: -0.5 }, true);
    sparks(px, up(0.45), pz, 24, 11, { life: 0.5, size: 0.22, color: c.core, fadeTo: c.color, drag: 2.5 }, true);
    flash(0.35);
    shake(0.5);
    lines(1);
    each((v) => chip(v, 0.04));
    sound('swing_heavy', px, pz, 60, 1);
  }
  // Those caught, thrown up by the sweep and kept there by the cuts.
  if (t < T6) {
    each((v, i) => {
      const k = easeOut(seg(T1, T1 + 0.25));
      const drop = easeIn(seg(T5, T6));
      aloft(v, i, k * (2 + (i % 3) * 0.6) * (1 - drop * 0.8), 0.15);
      // (Still tumbling, slower, laid out in the air, till the downstroke throws them: never stood back up.)
      v.spin = k * (Math.min(t, T3) * 4 + i + 0.8 * Math.max(0, t - T3));
      v.flat = k > 0.5;
    });
  }
  if (t >= T2 && t < T4) slow(0.0);
  // The blade: grown from the caster's hands, held high, then brought down through them.
  if (t >= T4 && t < T6 + 0.35) {
    const L = 15 * easeOut(seg(T4, T4 + 0.3));
    // Its angle from straight up, coming over to past level, down through the heart.
    const swing = t < T5 ? -0.25 * seg(T4 + 0.2, T5) : lerp(-0.25, 2.05, easeIn(seg(T5, T6)));
    const bx = st.p.x + Math.sin(c.yaw) * 0.6;
    const bz = st.p.z + Math.cos(c.yaw) * 0.6;
    const by = up(0.75);
    const tx = bx + Math.sin(c.yaw) * Math.sin(swing) * L;
    const ty = by + Math.cos(swing) * L;
    const tz = bz + Math.cos(c.yaw) * Math.sin(swing) * L;
    propTo(0, 'blade', bx, by, bz, tx, ty, tz, 1.5, 1 - seg(T6 + 0.1, T6 + 0.35));
    if (on(T4 + 0.05)) {
      flare(bx, by + 4, bz, 6, 0.5);
      // (A whirl of it round the caster as the blade grows.)
      whirlAt(st.p.x, up(0.5), st.p.z, 6, -1, 'ground', c.yaw);
      shake(0.3);
      light(bx, by + 5, bz, 6, 30, 0.8);
    }
    if (t >= T5 && t < T6) {
      lines(1);
      slow(0.05);
    } else if (t < T5) slow(0);
  }
  if (on(T4)) act('Spellcast_Raise', T5 - T4, true);
  if (on(T5 - 0.12)) act('2H_Melee_Attack_Chop', 0.55, true);
  if (on(T6)) {
    wham(1.5, c.core);
    each((v) => {
      finish(v, 0.5);
      const y = midY(v);
      whirlAt(vx(v), y, vz(v), 5, 1, 'camera', 1.2);
      hitFx(vx(v), y, vz(v), 3.2);
      fling(v, hx, hz, 8, 7, 0.1);
    });
    // The ground split along the stroke, and the whirl of it thrown out over the ground; dust.
    for (let i = 0; i < 2; i++) card({ tile: 'trace', x: AX(1.5), y: g + 0.15, z: AZ(1.5), size: 2.4 - i, stretch: 9, grow: 1.3, life: 1.1, color: i ? c.core : c.color, face: 'ground', rot: -c.yaw + Math.PI / 2, hot: 1 });
    whirlAt(AX(0), g + 0.4, AZ(0), 14, 1, 'ground', c.yaw);
    card({ book: 'boom', x: AX(0), y: g + 2, z: AZ(0), size: 10, life: 0.9, color: c.color, hot: 0.6 });
    card({ tile: 'puffRing', x: AX(0), y: g + 0.2, z: AZ(0), size: 6, grow: 3, life: 1, alpha: 0.55, face: 'ground', color: '#b9b4c4' });
    scorch(AX(0), AZ(0), 4);
    shock(c.ax, c.az, 22, 0.55, 0, c.core);
    shock(c.ax, c.az, 30, 0.8, 0.08, c.color, 'ring');
    for (let i = 0; i < 7; i++) {
      const d = -2 + i * 1.5;
      sparks(AX(d), g + 0.3, AZ(d), 12, 9, { life: 0.8, size: 0.35, color: c.core, fadeTo: c.color, gravity: 10, drag: 1 });
    }
    light(c.ax, g + 2, c.az, 9, 40, 1.3, c.core);
  }
  if (t >= T6) slow(lerp(0.12, 0.55, seg(T6 + 0.3, c.dur)));

  // Close on the blade raised; back for the sweep; round the field as they're cut, fast; low under the caster with the
  // blade grown; down the stroke; and wide on the split.
  if (t < T1) onMe(0.6, lerp(2.4, 2.1, seg(0, T1)), -0.05, -6, 0.06, 0.55);
  else if (t < T2) onMe(0.5, 4.5, 0.1, 2, 0.35, 0.4);
  else if (t < T4) cam(c.ax, g + 2.6, c.az, 1.2 + 2.4 * seg(T2, T4), lerp(9, 7.5, seg(T2, T4)), 0.1, 10, 0.12 * Math.sin(t * 4));
  else if (t < T5) camAt(AX(-1, lerp(12, 13.5, seg(T4, T5))), g + 2.2, AZ(-1, lerp(12, 13.5, seg(T4, T5))), hx, g + HIGH + 4.5, hz, 18, 0.08);
  else if (t < T6 + 0.1) camAt(AX(0.5, 14), g + 4, AZ(0.5, 14), AX(-0.8), g + 5, AZ(-0.8), 16, 0.04);
  else cam(c.ax, g + 1.5, c.az, Math.PI * 0.5 + 0.35, lerp(11, 16, easeOut(seg(T6, c.dur))), 0.18, 8, -0.05);
}
defineMove('severance', 'Mana Severance', severance, 4.3, 16, 6.5);
