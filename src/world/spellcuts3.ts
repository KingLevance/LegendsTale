/* The great spells, second telling: Tidewyrm and Black Pyre as long scenes of their own making, with the caster in
   them from first to last (see spellcuts.ts for how a spell cut reads). Nothing here follows anyone else's scene: the
   beats, the creatures and the shots are this game's. */
import { act, apart, AX, AZ, beats, camAt, card, chip, clamp01, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------------
// Tidewyrm (frost, in water's blue).

const WATER = '#2fa8ff';
const FOAM = '#e8fbff';
const DEEP = '#03101e';

/** Water thrown up off a point. */
const spray = (x: number, y: number, z: number, n: number, speed: number) => sparks(x, y, z, n, speed, { life: 0.9, size: 0.3, color: FOAM, fadeTo: WATER, gravity: 15, drag: 0.5 });
/** A wall of water standing up for a moment. */
const wall = (x: number, z: number, size: number, tall: number, life: number, i: number) => card({ tile: 'column', x, y: ground(x, z), z, size, tall, grow: 1.3, life, delay: (i % 5) * 0.03, face: 'stand', color: i % 2 ? FOAM : WATER, hot: 0.8 });

/**
 * Tidewyrm. The caster turns once on the spot, the staff trailing a ribbon of water, and plants it: the ground under
 * the foe goes to deep water and starts to turn, carrying them round. The caster runs the rim of it against the
 * current, the water standing up in their wake, then leaps for the middle. The wyrm comes up under the leap and takes
 * them on its crown, climbing; below, the pool lets go of those it holds and they rise in a ball of water. From its
 * head the caster points down. They step off into the air as it dives; it goes through the ball jaws first and into
 * the ground, and the caster comes down in the rain.
 */
function tidewyrm() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = WATER;
  c.core = FOAM;
  const W1 = 1.0; // the staff planted
  const W2 = 1.45; // deep water under them; the run
  const W3 = 3.3; // the leap
  const W4 = 3.75; // the wyrm, up under it
  const W5 = 5.3; // on high; the ball of water
  const W6 = 6.5; // it dives
  const W7 = 7.2; // through them and into the ground
  const R = 11;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const TOP = g + 17;
  const BALL = g + 6.5;
  dark(t < W7 ? 0.55 * sm(seg(0.1, 0.7)) : 0.55 * (1 - seg(W7 + 0.3, W7 + 1.1)), DEEP);
  if (t > 0.25 && t < c.dur - 0.4) apart();

  // The wyrm's head, wherever it is.
  const climb = easeOut(seg(W4, W4 + 1.1));
  const dive = easeIn(seg(W6, W7));
  const turn = 0.6 + t * 1.5;
  const coil = 4.2 * (1 - dive);
  const hx = c.ax + Math.sin(turn) * coil;
  const hz = c.az + Math.cos(turn) * coil;
  const hy = lerp(lerp(g - 1, TOP, climb), BALL - 2.5, dive);

  // The caster: the turn, the run round the rim, the leap, the ride, the step off, the landing.
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  const rimR = Math.max(R * 0.8, Math.min(13, Math.hypot(c.px - c.ax, c.pz - c.az)));
  const run = sm(seg(W2, W3));
  const ra = a0 + run * 2.5;
  const rx = c.ax + Math.sin(ra) * rimR;
  const rz = c.az + Math.cos(ra) * rimR;
  if (t < W2) stand(c.px, c.pz, c.yaw + TAU * sm(seg(0.1, W1 - 0.15)));
  else if (t < W3) stand(lerp(c.px, rx, clamp01(run * 4)), lerp(c.pz, rz, clamp01(run * 4)), ra + Math.PI / 2);
  else if (t < W4 + 0.45) {
    const k = seg(W3, W4 + 0.45);
    const x = lerp(rx, hx, k);
    const z = lerp(rz, hz, k);
    stand(x, z, Math.atan2(c.ax - rx, c.az - rz), lerp(0, Math.max(0, hy + 1.1 - ground(x, z)), k) + 5 * Math.sin(k * Math.PI));
  } else if (t < W6 + 0.1) stand(hx, hz, turn + Math.PI / 2, hy + 1.1 - ground(hx, hz));
  else {
    // Off its head and into the air; down as the water comes down.
    const k = seg(W6 + 0.1, W7 + 0.9);
    const x = lerp(c.ax + sx * -4, c.px, sm(k));
    const z = lerp(c.az + cz * -4, c.pz, sm(k));
    stand(x, z, c.yaw, Math.max(0, (TOP + 2 - ground(x, z)) * (1 - easeIn(k)) + 2.5 * Math.sin(k * Math.PI)));
  }
  if (on(0)) {
    act('2H_Melee_Attack_Spin', W1, true);
    sound('cast_ice', c.px, c.pz, 70, 1);
  }
  if (t < W1) {
    const a = st.p.yaw;
    ribbon(4, c.px, up(0.35), c.pz, c.px + Math.sin(a) * 1.7, up(0.3), c.pz + Math.cos(a) * 1.7, -2.6 * seg(0.1, 0.5), 0.5, 1 - seg(W1 - 0.2, W1), WATER);
    if (Math.floor(t * 30) % 2 === 0) spray(c.px + Math.sin(a) * 1.7, up(0.3), c.pz + Math.cos(a) * 1.7, 3, 3);
  }
  if (on(W1)) {
    act('Spellcast_Shoot', 0.45, true);
    floor('ripples', c.px, c.pz, 2, 0.7, { grow: 6, color: FOAM, hot: 0.8 });
    shock(c.px, c.pz, 12, 0.45, 0, FOAM, 'ring');
    spray(X(0.7), ground(c.px, c.pz) + 0.3, Z(0.7), 30, 7);
    shake(0.5);
    sound('slam', c.px, c.pz, 80, 1);
  }
  // Ripples run from the staff to where they stand.
  if (t > W1 && t < W2) beats(W1, W2, 5, (i) => {
    const k = (i + 1) / 5;
    floor('ripples', lerp(c.px, c.ax, k), lerp(c.pz, c.az, k), 2 + k * 3, 0.5, { grow: 2.5, color: i % 2 ? FOAM : WATER, hot: 0.7 });
  });
  if (on(W2)) {
    act('Running_B', W3 - W2, true);
    shock(c.ax, c.az, 26, 0.6, 0, FOAM, 'puffRing');
    for (let i = 0; i < 8; i++) wall(c.ax + Math.sin((i / 8) * TAU) * 3, c.az + Math.cos((i / 8) * TAU) * 3, 5, 2.6, 0.7, i);
    spray(c.ax, g + 1, c.az, 60, 14);
    each((v) => chip(v, 0.06));
    shake(0.7);
    sound('boom', c.ax, c.az, 100, 0.9);
    sound('cast_wind', c.ax, c.az, 100, 1);
  }
  // The deep water, turning.
  if (t >= W2 && t < W7 + 0.5) prop(3, 'pool', c.ax, g, c.az, lerp(3, R * 1.75, easeOut(seg(W2, W2 + 0.7))), 1 - seg(W7 + 0.1, W7 + 0.5), WATER).h = 1;
  // The run: water standing up behind every stride.
  if (t > W2 && t < W3) beats(W2 + 0.1, W3, 12, (i) => {
    wall(st.p.x, st.p.z, 2.4, 2.2, 0.55, i);
    spray(st.p.x, st.p.y + 0.3, st.p.z, 8, 5);
    each((v) => chip(v, 0.012));
  });
  // Those caught: carried round and drawn in; then lifted in a ball of water; then let go.
  if (t < W2) pin();
  else if (t < W7) each((v, i) => {
    const k = seg(W2, W5 - 0.3);
    const b0 = Math.atan2(v.hx - c.ax, v.hz - c.az);
    const d0 = Math.max(2.5, Math.hypot(v.hx - c.ax, v.hz - c.az));
    const b = b0 - sm(k) * 4.5 - i * 0.3 * k - seg(W5 - 0.3, W7) * 3;
    const lift = sm(seg(W5 - 0.3, W5 + 0.5));
    const d = lerp(lerp(d0, 2 + (i % 3) * 0.9, sm(k)), 0.7 + (i % 3) * 0.6, lift);
    hold(v, c.ax + Math.sin(b) * d, lerp(g + 0.25 + 0.25 * Math.sin(t * 7 + i), BALL - 1 + ((i % 3) - 1) * 0.9, lift), c.az + Math.cos(b) * d, false, t * 4 + i);
  });
  if (t >= W5 - 0.3 && t < W7) prop(2, 'orb', c.ax, BALL, c.az, 6.5 * easeOut(seg(W5 - 0.3, W5 + 0.5)), 0.55, WATER);
  if (on(W5 - 0.3)) {
    spray(c.ax, g + 0.5, c.az, 50, 12);
    shock(c.ax, c.az, 16, 0.5, 0, FOAM, 'ring');
    sound('appear', c.ax, c.az, 100, 0.8);
  }
  // The leap, and the wyrm up under it.
  if (on(W3)) {
    act('Jump_Idle', 1, true);
    spray(rx, ground(rx, rz) + 0.3, rz, 20, 7);
    sound('cast_whoosh', rx, rz, 80, 1);
  }
  if (t >= W4 && t < W7 + 0.25) {
    const pr = propTo(1, 'serpent', c.ax, g - 1.5, c.az, hx, hy, hz, 1.8, clamp01(seg(W4, W4 + 0.15) * (1 - seg(W7, W7 + 0.25))), WATER);
    pr.h = 4 + 9 * Math.sin(dive * Math.PI);
    if (Math.floor(t * 24) % 2 === 0) spray(hx, hy, hz, 3, 5);
  }
  if (on(W4)) {
    for (let i = 0; i < 8; i++) wall(c.ax + (rnd(i, 31) - 0.5) * 5, c.az + (rnd(i, 32) - 0.5) * 5, 6, 3.2, 0.8, i);
    spray(c.ax, g + 1, c.az, 70, 18);
    shake(0.9);
    punch(0.6);
    sound('appear', c.ax, c.az, 120, 1);
    sound('boom', c.ax, c.az, 120, 0.8);
  }
  if (on(W4 + 0.45)) act('Idle', 1, true);
  if (on(W5)) {
    act('Spellcast_Shoot', 0.6, true);
    sound('charge', hx, hz, 100, 0.8);
  }
  if (on(W6)) {
    act('Jump_Idle', 1.6, true);
    lines(1);
    sound('dive', c.ax, c.az, 120, 1);
  }
  if (on(W7)) {
    wham(1.6, FOAM);
    flash(0.9);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, FOAM);
      fling(v, c.ax, c.az, 5 + (i % 3) * 1.5, 4 + (i % 2) * 3, 0.08);
    });
    card({ tile: 'flare', x: c.ax, y: BALL, z: c.az, size: 40, grow: 1.3, life: 0.45, hot: 1, color: '#ffffff', hold: 0.4 });
    spray(c.ax, BALL, c.az, 120, 24);
    light(c.ax, BALL, c.az, 14, 50, 1.2, WATER);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (on(W7 + 0.12)) {
    crater(c.ax, c.az, 7);
    shake(1);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const d = i % 2 ? 4 : 8;
      wall(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d, 9, 3.4, 1.1, i);
    }
    shock(c.ax, c.az, 40, 0.7, 0, FOAM);
    shock(c.ax, c.az, 52, 1, 0.08, WATER, 'puffRing');
  }
  if (t > W7 && t < W7 + 1.1) prop(0, 'pillar', c.ax, g, c.az, 8 * (1 - 0.5 * seg(W7, W7 + 1.1)), 1 - seg(W7, W7 + 1.1), FOAM).h = 30;
  // What went up comes down: rain.
  if (t > W7 + 0.2) beats(W7 + 0.2, c.dur, 10, (i) => {
    const a = rnd(i, 41) * TAU;
    sparks(c.ax + Math.sin(a) * 9, g + 16, c.az + Math.cos(a) * 9, 22, 6, { life: 1.1, size: 0.26, color: FOAM, fadeTo: WATER, gravity: 30, drag: 0.2 });
  });
  if (on(W7 + 0.85)) {
    act('Jump_Land', 0.6, true);
    spray(c.px, ground(c.px, c.pz) + 0.2, c.pz, 20, 6);
    floor('ripples', c.px, c.pz, 2, 0.6, { grow: 4, color: FOAM, hot: 0.7 });
  }
  slow(t < W7 ? 0.03 : lerp(0.12, 0.6, seg(W7 + 0.3, c.dur)));

  // Round the caster as they turn; over their shoulder down the ripples; beside them as they run, the water beyond;
  // from the water as they leap and it comes up; on its crown with them; the whole of it from the side; from under
  // the ball as it comes down; and behind where they land, the rain coming down.
  if (t < W1) {
    onMe(0.9 - t * 0.9, 3.8, 0.1, 2, 0.03, 0.45);
    key(4, '#dff4ff');
  } else if (t < W2) shoulder(1.2, 2.8, 0.7, c.ax, g + 1, c.az, 6, -0.03);
  else if (t < W2 + 1.1) {
    const ox = Math.sin(ra + 0.5) * (rimR + 5.5);
    const oz = Math.cos(ra + 0.5) * (rimR + 5.5);
    camAt(c.ax + ox, g + 1.3, c.az + oz, lerp(st.p.x, c.ax, 0.35), g + 1.4, lerp(st.p.z, c.az, 0.35), 8, 0.05);
    key(3, '#dff4ff');
  } else if (t < W3) camAt(c.ax + sx * 2, g + 27, c.az + cz * 2, c.ax, g, c.az, 6, (t - W2) * 0.25);
  else if (t < W4 + 0.45) camAt(c.ax + Math.sin(ra + Math.PI) * 9, g + 0.8, c.az + Math.cos(ra + Math.PI) * 9, c.ax, lerp(g + 4, g + 10, seg(W3, W4 + 0.45)), c.az, 20, 0.08);
  else if (t < W5 + 0.55) {
    const o = turn + 0.35;
    camAt(c.ax + Math.sin(o) * (coil + 8.5), hy + 3.6, c.az + Math.cos(o) * (coil + 8.5), hx, hy + 1.5, hz, 8, -0.05);
    key(5, '#dff4ff', 14);
  } else if (t < W6) camAt(AX(-2, 15), g + 1.4, AZ(-2, 15), c.ax, g + 10, c.az, 16, 0.04);
  else if (t < W7) camAt(AX(4.5, 2), g + 2.4, AZ(4.5, 2), c.ax, lerp(g + 13, BALL + 1, seg(W6, W7)), c.az, 22, 0.1);
  else shoulder(2.6, 6.5, 0.55, c.ax, g + 4, c.az, 10, -0.04);
}
defineMove('tidewyrm', 'Tidewyrm', tidewyrm, 8.9, 22, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Black Pyre (shadow).

const PYRE = '#a64dff';
const PYRE_CORE = '#f0d8ff';
const SOOT = '#0c0214';

/** A flame that gives no light: black at its heart, a violet edge behind it. */
function blackFlame(x: number, y: number, z: number, size: number, life: number, salt = 0) {
  card({ book: 'fire', loop: 26, phase: rnd(salt, 2) * 32, x, y, z, size: size * 1.35, tall: 1.5, life, face: 'stand', color: PYRE, hot: 0.6, alpha: 0.95, body: 0.3, delay: rnd(salt, 1) * 0.05 });
  card({ tile: 'flame', x, y, z, size, tall: 1.6, life, face: 'stand', color: SOOT, smoke: true, alpha: 0.95, delay: rnd(salt, 1) * 0.05 });
}
/** Embers of it, going up. */
const cinders = (x: number, y: number, z: number, n: number, spread = 1) => sparks(x, y, z, n, 3, { life: 1.2, size: 0.24, color: PYRE_CORE, fadeTo: PYRE, gravity: -2.5, drag: 1, spread });

/**
 * Black Pyre. The light goes; a single black flame stands on the caster's open hand. They tip the hand and let it
 * fall. Where it lands it runs: a line of black fire along the ground to the foe, where it parts and closes round
 * them in a ring. The caster walks the burning line, unhurried, a tongue of it standing up at every step. At the ring
 * they raise both hands and the ring climbs into a pyre taller than the trees, those inside lifted in it. They close
 * a fist. The pyre folds down into one point of dark, and the point goes off.
 */
function blackpyre() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PYRE;
  c.core = PYRE_CORE;
  const P1 = 1.1; // the flame let fall
  const P2 = 1.4; // it lands, and runs
  const P3 = 2.5; // the ring closes
  const P4 = 3.0; // the walk
  const P5 = 5.2; // hands up: the pyre
  const P6 = 6.7; // the fist: it folds in
  const P7 = 7.3; // the point goes off
  const RING = 6;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  const WALK = Math.max(0, D - RING - 2.2);
  dark(t < P7 ? 0.82 * sm(seg(0, 0.5)) : 0.82 * (1 - seg(P7 + 0.4, P7 + 1.2)), SOOT);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  const w = sm(seg(P4, P5 - 0.2)) * WALK;
  stand(X(w), Z(w), c.yaw);
  const hand = { x: st.p.x + sx * 0.45 + cz * 0.42, y: up(0.66), z: st.p.z + cz * 0.45 - sx * 0.42 };
  if (on(0)) {
    act('Spellcast_Raise', P1, true);
    sound('cast_dark', c.px, c.pz, 70, 1);
  }
  // The flame on the hand.
  if (t < P1) {
    if (Math.floor(t * 20) % 3 === 0) blackFlame(hand.x, hand.y, hand.z, 0.5 + 0.25 * seg(0, P1), 0.3, Math.floor(t * 20));
    if (Math.floor(t * 30) % 4 === 0) cinders(hand.x, hand.y + 0.3, hand.z, 2, 0.3);
    light(hand.x, hand.y + 0.3, hand.z, 2.5, 4, 0.08, PYRE);
  }
  if (on(P1)) act('Throw', 0.5, true);
  // It falls.
  if (t >= P1 && t < P2) prop(0, 'orb', X(0.9), lerp(hand.y, ground(c.px, c.pz) + 0.2, easeIn(seg(P1, P2))), Z(0.9), 0.35, 1, PYRE);
  if (on(P2)) {
    floor('ripples', X(0.9), Z(0.9), 1.5, 0.5, { grow: 4, color: PYRE, hot: 0.7 });
    blackFlame(X(0.9), ground(c.px, c.pz), Z(0.9), 1.6, 0.7, 3);
    shake(0.3);
    sound('cast_fire', c.px, c.pz, 80, 1);
  }
  // The line runs to them; it burns until the pyre takes it.
  const head = lerp(0.9, D - RING, easeIn(seg(P2, P3 - 0.25)));
  if (t > P2 && t < P6) beats(P2, P6, 110, (i) => {
    const d = 0.9 + rnd(i, 5) * (head - 0.9);
    const s = (rnd(i, 6) - 0.5) * 0.7;
    blackFlame(X(d, s), ground(X(d, s), Z(d, s)), Z(d, s), 1 + rnd(i, 7) * 0.7, 0.55, i);
  });
  if (t > P2 && t < P3 - 0.25 && Math.floor(t * 30) % 2 === 0) {
    blackFlame(X(head), ground(X(head), Z(head)), Z(head), 1.8, 0.4, Math.floor(t * 30));
    cinders(X(head), ground(X(head), Z(head)) + 0.5, Z(head), 3, 0.5);
  }
  // The ring: two arms of it, round them from the near side and meeting behind.
  const closed = seg(P3 - 0.25, P3 + 0.3);
  if (t > P3 - 0.25 && t < P6) beats(P3 - 0.25, P6, 120, (i) => {
    const a = c.yaw + Math.PI + (rnd(i, 8) * 2 - 1) * Math.PI * closed;
    const x = c.ax + Math.sin(a) * RING;
    const z = c.az + Math.cos(a) * RING;
    blackFlame(x, ground(x, z), z, 1.3 + rnd(i, 9) * 1.2 + 2.5 * seg(P5, P5 + 0.6), 0.6, i);
    if (i % 4 === 0) each((v) => chip(v, 0.008));
  });
  if (on(P3 + 0.3)) {
    shock(c.ax, c.az, RING * 2.4, 0.5, 0, PYRE, 'ring');
    floor('heptagram', c.ax, c.az, RING * 2.2, P6 - P3, { color: PYRE, hot: 0.5, alpha: 0.7, spin: 0.3 });
    sound('shimmer', c.ax, c.az, 100, 1);
    shake(0.4);
  }
  // The walk: a tongue of it at every step.
  if (on(P4)) act('Walking_A', P5 - P4, true);
  if (t > P4 && t < P5 - 0.2) beats(P4, P5 - 0.2, 7, (i) => {
    const side = i % 2 ? 1.3 : -1.3;
    const x = st.p.x + cz * side;
    const z = st.p.z - sx * side;
    card({ tile: 'column', x, y: ground(x, z), z, size: 1.6, tall: 3.2, grow: 1.2, life: 0.6, face: 'stand', color: PYRE, hot: 0.6 });
    blackFlame(x, ground(x, z), z, 2.2, 0.6, i);
    cinders(x, ground(x, z) + 1, z, 6, 0.5);
    sound('poof', st.p.x, st.p.z, 60, 0.6);
  });
  // The pyre.
  if (on(P5)) {
    act('Spellcast_Raise', P6 - P5, true);
    shock(c.ax, c.az, 30, 0.6, 0, PYRE, 'puffRing');
    shake(0.9);
    punch(0.5);
    sound('rumble', c.ax, c.az, 120, 1);
    sound('boom', c.ax, c.az, 120, 0.7);
    each((v) => chip(v, 0.08));
  }
  const rise = easeOut(seg(P5, P5 + 0.8));
  const fold = easeIn(seg(P6, P7));
  if (t >= P5 && t < P7) {
    prop(1, 'pillar', c.ax, g, c.az, RING * 2 * (1 - 0.94 * fold), 0.9, PYRE).h = 26 * rise * (1 - 0.8 * fold);
    prop(2, 'pillar', c.ax, g, c.az, RING * 1.1 * (1 - 0.94 * fold), 0.95, SOOT).h = 30 * rise * (1 - 0.8 * fold);
    if (t < P6) beats(P5, P6, 26, (i) => {
      const a = rnd(i, 11) * TAU;
      const d = rnd(i, 12) * RING;
      blackFlame(c.ax + Math.sin(a) * d, g + rnd(i, 13) * 14 * rise, c.az + Math.cos(a) * d, 4 + rnd(i, 14) * 3, 0.7, i);
      cinders(c.ax + Math.sin(a) * d, g + 8 + rnd(i, 15) * 12, c.az + Math.cos(a) * d, 5, 2);
      each((v) => chip(v, 0.012));
    });
  }
  // Those inside: held, then lifted and turned in it, then drawn to the point.
  if (t < P5) pin();
  else if (t < P7) each((v, i) => {
    const k = sm(seg(P5, P5 + 1));
    const a = (i / Math.max(1, c.victims.length)) * TAU + (t - P5) * 1.6;
    const d = lerp(Math.hypot(v.hx - c.ax, v.hz - c.az), 2.4, k) * (1 - fold);
    hold(v, c.ax + Math.sin(a) * d, lerp(v.hy, lerp(g + 5 + (i % 3) * 1.6, g + 4.5, fold), k), c.az + Math.cos(a) * d, false, (t - P5) * 3 + i, 1 - 0.45 * fold);
  });
  // The fist.
  if (on(P6)) {
    act('Spellcast_Shoot', 0.6, true);
    lines(0.4);
    sound('charge', c.ax, c.az, 120, 1);
  }
  if (t >= P6 && t < P7 + 0.1) prop(3, 'void', c.ax, g + 4.5, c.az, lerp(7, 1.2, fold), 1, PYRE);
  if (t >= P6 && t < P7) gather(c.ax, g + 4.5, c.az, 12, 3, 0.25, Math.floor(t * 30), PYRE);
  if (on(P7)) {
    wham(1.7, PYRE_CORE);
    flash(1);
    crater(c.ax, c.az, 8);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, PYRE_CORE);
      fling(v, c.ax, c.az, 7 + (i % 3) * 1.5, 9 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 4.5, z: c.az, size: 50, grow: 1.4, life: 0.5, hot: 1, color: PYRE_CORE, hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 5, z: c.az, size: 26, life: 0.8, hot: 1, color: PYRE });
    shock(c.ax, c.az, 44, 0.7, 0, PYRE_CORE);
    shock(c.ax, c.az, 58, 1, 0.08, PYRE, 'puffRing');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      const d = 3 + (i % 3) * 3;
      blackFlame(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d), c.az + Math.cos(a) * d, 2.2 + (i % 3) * 0.6, 1.5, i);
    }
    cinders(c.ax, g + 4, c.az, 120, 9);
    light(c.ax, g + 5, c.az, 16, 55, 1.2, PYRE);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > P7 && t < P7 + 1.1) prop(4, 'dome', c.ax, g, c.az, 12 + 12 * easeOut(seg(P7, P7 + 1.1)), 1 - seg(P7, P7 + 1.1), PYRE);
  if (t > P7 + 0.2) beats(P7 + 0.2, c.dur, 10, (i) => {
    const a = rnd(i, 21) * TAU;
    const d = 2 + rnd(i, 22) * 9;
    blackFlame(c.ax + Math.sin(a) * d, ground(c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d), c.az + Math.cos(a) * d, 2 + rnd(i, 23) * 2, 0.9, i);
  });
  slow(t < P7 ? 0.03 : lerp(0.12, 0.6, seg(P7 + 0.3, c.dur)));

  // Close on the hand and the face over it; at the ground, running ahead of the fire; from above as the ring closes;
  // ahead of the caster as they walk it, drawing back; behind them, low, as the pyre climbs; the fist; and wide.
  if (t < P1) {
    camAt(st.p.x + sx * 2.3 + cz * 1.2, up(0.72), st.p.z + cz * 2.3 - sx * 1.2, hand.x, up(0.7), hand.z, 2, 0.04);
    key(3.5, '#e6d2ff');
  } else if (t < P2) {
    camAt(st.p.x + sx * 3.2 + cz * 1.6, ground(c.px, c.pz) + 0.35, st.p.z + cz * 3.2 - sx * 1.6, X(0.9), ground(c.px, c.pz) + 0.7, Z(0.9), 6, -0.04);
    key(3, '#e6d2ff');
  } else if (t < P3 - 0.25) camAt(X(head - 1.5, 3.6), ground(X(head), Z(head)) + 0.6, Z(head - 1.5, 3.6), X(head + 5), ground(X(head), Z(head)) + 1, Z(head + 5), 12, 0.05);
  else if (t < P4) camAt(c.ax - sx * 13 + cz * 5, g + 7.5, c.az - cz * 13 - sx * 5, c.ax, g + 1, c.az, 8, 0.04 + (t - P3) * 0.1);
  else if (t < P5) {
    camAt(X(w + 4.2 + (t - P4) * 0.5, -1.1), up(0.3), Z(w + 4.2 + (t - P4) * 0.5, -1.1), st.p.x, up(0.62), st.p.z, 4, 0.05);
    key(4, '#e6d2ff');
  } else if (t < P6) shoulder(-1.6, 4 + (t - P5) * 0.8, 0.25, c.ax, g + 3 + 9 * rise, c.az, 14, -0.05);
  else if (t < P7) {
    camAt(st.p.x + sx * 2.1 - cz * 1.1, up(0.78), st.p.z + cz * 2.1 + sx * 1.1, st.p.x, up(0.7), st.p.z, 2, -0.06);
    key(4.5, '#e6d2ff');
  } else camAt(AX(-RING - 9, 9), g + 2.2, AZ(-RING - 9, 9), c.ax, g + 5, c.az, 12, 0.04);
}
defineMove('blackpyre', 'Black Pyre', blackpyre, 8.9, 22, 8);
