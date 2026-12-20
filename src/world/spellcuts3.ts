/* The great spells, second telling: Tidewyrm and Black Pyre as long scenes of their own making, with the caster in
   them from first to last (see spellcuts.ts for how a spell cut reads). Nothing here follows anyone else's scene: the
   beats, the creatures and the shots are this game's. */
import { act, apart, AX, AZ, beats, camAt, card, chip, clamp01, crater, CutVictim, dark, each, easeIn, easeOut, finish, flash, fling, frame, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, solo, sound, sparks, st, stand, streak, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor } from './spells';

const TAU = Math.PI * 2;
const V = (i: number): CutVictim | undefined => st.c.victims[i % Math.max(1, st.c.victims.length)];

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
 * Black Pyre, cut to its reference beat for beat (15.7 s). The caster's aura goes up and a wall of violet fire
 * breaks out round them and runs at the foe; a jet of it takes them in the face (close, white), an impact frame, a
 * black slash, and they go up into a grey sky. A long look up at them, tiny, the specks of black fire rising after
 * them, a glint. A spike of fire climbs to them; two close looks as they tumble. Then the field erupts: pillars of
 * pink fire across it. A low wave of black fire rolls over the ground, streaked violet, and a dark mass gathers. The
 * caster's eyes, close. A lance of fire thrown up; a black cone climbs to the foe and folds into a dome with the light
 * inside it. Whiteout. Violet fire turns round a black blot in the sky; then the wide shot from behind the caster,
 * black pillars standing on the field and dying out, and the foe drops out of the sky.
 */
function blackpyre() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = PYRE;
  c.core = PYRE_CORE;
  const B1 = 1.3; // the jet hits
  const B2 = 1.67; // impact frame
  const B3 = 2.0; // the black slash
  const B4 = 2.33; // up they go
  const B5 = 2.67; // the long look up
  const B6 = 4.6; // the spike climbs
  const B7 = 5.0; // close on them, tumbling
  const B8 = 6.0; // the field erupts
  const B9 = 8.0; // the low black wave
  const B10 = 10.3; // the eyes
  const B11 = 11.3; // empty sky
  const B12 = 11.6; // the lance
  const B13 = 12.0; // the cone
  const B14 = 12.33; // the dome
  const B15 = 12.67; // whiteout
  const B16 = 13.0; // the turning fire
  const B17 = 14.3; // the wide shot
  const B18 = 15.1; // they fall
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const qx = cz; // the caster's left
  const qz = -sx;
  const f0 = V(0);
  const fx = f0 ? f0.hx : c.ax;
  const fz = f0 ? f0.hz : c.az;
  const gF = ground(fx, fz);
  const D = Math.max(4, Math.hypot(fx - c.px, fz - c.pz));
  const AH = 20; // how high they're thrown
  const lifted = t < B4 ? 0 : AH * easeOut(seg(B4, B5 + 0.5));
  const fy = gF + lifted;
  dark(t < B17 ? lerp(0.3, t < B9 ? 0.7 : 0.82, sm(seg(0, B1))) : 0.82 * (1 - seg(B17 + 0.3, c.dur)), t > 9.2 && t < B10 ? '#1c0410' : SOOT);
  if (t > 0.2 && t < c.dur - 0.3) apart();
  solo(f0);
  slow(t < B17 ? 0.04 : 0.3);
  stand(c.px, c.pz, c.yaw);
  const px = st.p.x;
  const pz = st.p.z;
  // Those caught: the foe thrown up and held high; the rest stand in it until the end.
  each((v, i) => {
    if (t >= B18) return;
    if (i === 0) hold(v, fx, fy + (t > B4 ? 0.4 * Math.sin(t * 3) : 0), fz, t > B4 && t < B17, t > B4 ? 3 : 0);
    else hold(v, v.hx, v.hy, v.hz);
  });
  if (on(0)) {
    act('Spellcast_Raise', B1, true);
    sound('cast_dark', px, pz, 28, 1);
  }
  // 0–1.3: the aura, then the wall of fire round the caster, running at the foe.
  if (t < B1 + 0.3) {
    light(px, up(0.6), pz, 3, 6, 0.08, PYRE);
    if (t < 0.35) sparks(px, up(0.5), pz, 3, 3, { life: 0.6, size: 0.3, color: PYRE_CORE, fadeTo: PYRE, gravity: -4, drag: 1, spread: 0.6 });
    beats(0.3, B1 + 0.2, 70, (i) => {
      const run = rnd(i, 1) * Math.min(D, 1.5 + D * seg(0.3, B1));
      const s = (rnd(i, 2) - 0.5) * (3.6 - run * 0.15);
      blackFlame(X(run, s), ground(X(run, s), Z(run, s)), Z(run, s), 2.4 + rnd(i, 3) * 2, 0.8, i);
    });
  }
  if (on(0.3)) {
    shake(0.3);
    sound('cast_fire', px, pz, 28, 1);
  }
  // 1.3: the jet takes them.
  if (on(B1)) {
    act('Spellcast_Shoot', 0.6, true);
    flash(0.5);
    hitFx(fx, gF + 1.2, fz, 2.4, PYRE);
    if (f0) chip(f0, 0.12);
    sound('hit_spell', fx, fz, 28, 1);
  }
  if (t > B1 && t < B2) {
    card({ tile: 'flare', x: fx - sx * 0.8, y: gF + 1.2, z: fz - cz * 0.8, size: 5, grow: 1.3, life: 0.15, face: 'camera', color: PYRE_CORE, hot: 1 });
    blackFlame(fx - sx * 1.4, gF + 0.6, fz - cz * 1.4, 2.4, 0.4, Math.floor(t * 30));
  }
  if (on(B2)) frame(0.12, '#ffffff');
  // 2.0: the black slash.
  if (t > B3 && t < B4 + 0.2) ribbon(13, fx, gF + 1.3, fz, fx + qx * 2.4, gF + 3.2, fz + qz * 2.4, 3.4 * easeOut(seg(B3, B3 + 0.12)), 0.9, 1 - seg(B4, B4 + 0.2), SOOT, sx, 0.2, cz);
  if (on(B3)) {
    wham(1, PYRE);
    if (f0) chip(f0, 0.08);
    sound('slam', fx, fz, 28, 1);
  }
  // 2.33: up into the sky, a violet trail after them.
  if (t > B4 && t < B5 + 0.5) {
    streak(fx, gF + 1, fz, fx, fy + 1, fz, 0.8, 0.25, PYRE);
    if (Math.floor(t * 30) % 2 === 0) blackFlame(fx, fy - 0.5, fz, 1.2, 0.4, Math.floor(t * 30));
  }
  if (on(B4)) sound('cast_wind', fx, fz, 28, 1);
  // The black specks going up after them, and the glint.
  if (t > B5 && t < B8) beats(B5, B8, 90, (i) => {
    const a = rnd(i, 4) * TAU;
    const r = 1 + rnd(i, 5) * 7;
    sparks(fx + Math.cos(a) * r, fy - 6 - rnd(i, 6) * 6, fz + Math.sin(a) * r, 1, 1.5, { life: 2.2, size: 0.45, color: SOOT, fadeTo: PYRE, gravity: -3, drag: 0.4 });
  });
  if (on(3.0)) card({ tile: 'glint', x: fx, y: fy + 1, z: fz, size: 2.6, grow: 1.4, life: 0.3, face: 'camera', color: '#ffffff', hot: 1 });
  // 4.6: a spike of fire climbs to them.
  if (t > B6 && t < B8) {
    const k = easeIn(seg(B6, B7));
    const top = lerp(gF, fy - 0.4, k);
    propTo(2, 'beam', fx + qx * 0.5, gF, fz + qz * 0.5, fx, top, fz, 0.9 * (1 - seg(B7 + 0.3, B8)), 1 - seg(B7 + 0.5, B8), PYRE);
    if (Math.floor(t * 30) % 2 === 0) blackFlame(fx, top - 1, fz, 2, 0.35, Math.floor(t * 30));
  }
  if (on(B7)) {
    hitFx(fx, fy + 0.8, fz, 2, PYRE);
    if (f0) chip(f0, 0.08);
    sound('hit_heavy', fx, fz, 28, 1);
  }
  // 6.0: the field erupts, pillar after pillar of pink fire.
  const PIL = 8;
  if (t > B8 && t < B9 + 0.6) {
    for (let i = 0; i < PIL; i++) {
      const at = B8 + rnd(i, 7) * 1.1;
      if (t < at) continue;
      const k = easeOut(seg(at, at + 0.3));
      const a = rnd(i, 8) * TAU;
      const r = 2 + rnd(i, 9) * 10;
      const x = fx + Math.cos(a) * r - sx * 3;
      const z = fz + Math.sin(a) * r - cz * 3;
      const p = prop(3 + i, 'pillar', x, ground(x, z), z, 2.6 + rnd(i, 10) * 2, 0.8 * (1 - seg(B9, B9 + 0.6)), PYRE);
      p.h = 34 * k;
    }
    beats(B8, B9, 40, (i) => {
      const a = rnd(i, 11) * TAU;
      const r = 2 + rnd(i, 12) * 11;
      const x = fx + Math.cos(a) * r - sx * 3;
      const z = fz + Math.sin(a) * r - cz * 3;
      card({ tile: 'column', x, y: ground(x, z), z, size: 2.6, tall: 7, grow: 1.4, life: 0.8, face: 'stand', color: PYRE, hot: 0.5 });
      blackFlame(x, ground(x, z), z, 2.2, 0.8, i);
    });
  }
  if (on(B8)) {
    act('Spellcasting', 2, true);
    shake(0.7);
    wham(1.2, PYRE);
    sound('explosion', fx, fz, 58, 1);
  }
  if (on(B8 + 0.4)) {
    each((v) => chip(v, 0.15));
    sound('boom', fx, fz, 58, 1);
  }
  // 8.0: the low black wave rolling over the ground, streaked violet; a dark mass gathers where the foe stood.
  if (t > B9 && t < B10) {
    const head = lerp(0, D + 6, seg(B9, B9 + 1.6));
    beats(B9, B10, 70, (i) => {
      const d = head - rnd(i, 13) * 4;
      const s = (rnd(i, 14) - 0.5) * 14;
      blackFlame(X(d, s), ground(X(d, s), Z(d, s)), Z(d, s), 1.6 + rnd(i, 15), 0.6, i);
    });
    beats(B9, B10, 24, (i) => {
      const s = (rnd(i, 16) - 0.5) * 12;
      const d = head - 2 - rnd(i, 17) * 3;
      streak(X(d - 3, s), ground(X(d, s), Z(d, s)) + 0.4, Z(d - 3, s), X(d + 2, s), ground(X(d, s), Z(d, s)) + 0.5, Z(d + 2, s), 0.25, 0.35, i % 2 ? PYRE : PYRE_CORE);
    });
    if (t > 9.0) prop(11, 'dome', fx, gF, fz, 7 * easeOut(seg(9.0, B10)), 0.95, SOOT);
  }
  if (on(B9)) sound('rumble', fx, fz, 58, 1);
  // 11.3–12.67: the lance thrown up; the cone climbs to the foe; folds into a dome with the light inside.
  if (on(B11)) act('Spellcast_Raise', 0.35, true);
  if (on(B12)) {
    act('Spellcast_Shoot', 0.6, true);
    sound('cast_fire', px, pz, 38, 1);
  }
  if (t > B12 && t < B13 + 0.1) {
    const k = easeIn(seg(B12, B13));
    const hx = px + sx * 0.6;
    const hz = pz + cz * 0.6;
    propTo(2, 'beam', lerp(hx, fx, k * 0.7), lerp(up(0.7), fy, k * 0.7), lerp(hz, fz, k * 0.7), lerp(hx, fx, k), lerp(up(0.7), fy, k), lerp(hz, fz, k), 1.2, 1, PYRE_CORE);
    if (Math.floor(t * 30) % 2 === 0) blackFlame(lerp(hx, fx, k), lerp(up(0.7), fy, k), lerp(hz, fz, k), 2.4, 0.3, Math.floor(t * 30));
  }
  if (t > B13 && t < B15) {
    const k = easeOut(seg(B13, B14));
    const fold = seg(B14, B15);
    propTo(11, 'crag', fx, gF, fz, fx, gF, fz, 9 * (1 - 0.5 * fold), 1, '#14061e').h = (fy - gF + 2) * k * (1 - 0.85 * fold);
    if (t > B14) {
      prop(12, 'dome', fx, gF, fz, 10 * (1 - 0.4 * fold), 1, SOOT);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + 0.4;
        streak(fx + Math.cos(a) * 3, gF, fz + Math.sin(a) * 3, fx + Math.cos(a) * 3, gF + 18, fz + Math.sin(a) * 3, 0.5, 0.12, PYRE_CORE);
      }
      light(fx, gF + 4, fz, 8, 20, 0.08, PYRE);
    }
    card({ tile: 'flare', x: fx, y: fy, z: fz, size: 5 + 4 * fold, life: 0.1, face: 'camera', color: PYRE, hot: 0.9 });
  }
  if (on(B13)) {
    shake(0.5);
    sound('portal_open', fx, fz, 58, 1);
  }
  if (on(B15)) {
    flash(1);
    shake(1.2);
    each((v) => chip(v, 0.12));
    sound('explosion', fx, fz, 78, 1);
    sound('finisher', fx, fz, 78, 1);
  }
  // 13.0–14.3: violet fire turning round a black blot in the sky.
  if (t > B16 && t < B17 + 0.4) {
    const a = 1 - seg(B17, B17 + 0.4);
    prop(12, 'void', fx, fy + 1, fz, 3.4, a, SOOT);
    for (let i = 0; i < 3; i++) {
      const s = t * 2.4 + (i * TAU) / 3;
      const r = 5 + i * 1.5;
      ribbon(13 + i, fx, fy + 1 + (i - 1) * 1.2, fz, fx + Math.cos(s) * r, fy + 1 + (i - 1) * 1.2, fz + Math.sin(s) * r, -4, 0.7, a, i === 1 ? PYRE_CORE : PYRE, 0.15 * (i - 1), 1, 0.1);
    }
    if (Math.floor(t * 20) % 2 === 0) blackFlame(fx + (rnd(Math.floor(t * 20), 18) - 0.5) * 4, fy - 1, fz + (rnd(Math.floor(t * 20), 19) - 0.5) * 4, 2.6, 0.5, Math.floor(t * 20));
  }
  // 14.3: black pillars stand on the field and die out; the foe drops out of the sky.
  if (t > B17) {
    const k = 1 - seg(B17 + 0.3, c.dur);
    for (let i = 0; i < 7; i++) {
      const s = (i - 3) * 2.2 + (rnd(i, 20) - 0.5);
      const d = D + (rnd(i, 21) - 0.5) * 3;
      const x = X(d, s);
      const z = Z(d, s);
      prop(3 + i, 'pillar', x, ground(x, z), z, 0.9 + rnd(i, 22) * 0.6, 0.95 * k, SOOT).h = (9 + rnd(i, 23) * 7) * (0.3 + 0.7 * k);
    }
    if (Math.floor(t * 12) % 2 === 0) cinders(fx, gF + 3, fz, 3, 4);
  }
  if (on(B18)) {
    each((v) => {
      finish(v, 0.5);
      fling(v, px, pz, 1.5, -2, 0);
    });
    sound('hit_heavy', fx, fz, 28, 1);
  }
  // The shots.
  const mx = (px + fx) / 2;
  const mz = (pz + fz) / 2;
  if (t < B1) {
    const k = t / B1;
    camAt(X(-1.5 + k, 6.5), g + 2, Z(-1.5 + k, 6.5), mx, g + 1.6, mz, -12);
  } else if (t < B4) {
    // Close on the foe as the jet, the frame and the slash land.
    camAt(fx - sx * 3.4 + qx * 1.2, gF + 1.4, fz - cz * 3.4 + qz * 1.2, fx, gF + 1.3, fz, 46, t > B3 ? -0.15 : 0);
  } else if (t < B5) {
    camAt(fx - sx * 5 + qx * 3, gF + 0.6, fz - cz * 5 + qz * 3, fx, fy, fz, -7);
  } else if (t < B6) {
    // The long look up: the foe tiny in a grey sky.
    const k = (t - B5) / (B6 - B5);
    camAt(fx - sx * 4 + qx * 3, gF + 1.5, fz - cz * 4 + qz * 3, fx, fy + 1 + k, fz, -20);
  } else if (t < B7) {
    camAt(fx - sx * 6 + qx * 2, fy - 4, fz - cz * 6 + qz * 2, fx, fy - 2, fz, -7);
  } else if (t < B8) {
    // Two close looks as they tumble.
    const side = t < 5.5 ? 1 : -1;
    camAt(fx + qx * 3.4 * side - sx * 1.5, fy + 1.6, fz + qz * 3.4 * side - cz * 1.5, fx, fy + 0.8, fz, 45, 0.2 * side);
  } else if (t < B9) {
    // The field erupting, from low on it.
    camAt(X(D * 0.3, 4), g + 1.2, Z(D * 0.3, 4), X(D + 1), g + 7, Z(D + 1), -4);
  } else if (t < B10) {
    // The wave from low beside it, tracking.
    const k = seg(B9, B10);
    camAt(X(lerp(-1, D, k), -7), g + 1.1, Z(lerp(-1, D, k), -7), X(lerp(2, D + 3, k), 1), g + 1.3, Z(lerp(2, D + 3, k), 1), -10, 0.06);
  } else if (t < B11) {
    // The eyes.
    camAt(px + sx * 1.7, up(0.74), pz + cz * 1.7, px, up(0.74), pz, -22);
  } else if (t < B12) {
    camAt(px - sx * 2, up(0.5), pz - cz * 2, fx, fy + 4, fz, -7);
  } else if (t < B13) {
    camAt(px - qx * 5 - sx * 3, up(0.8), pz - qz * 5 - cz * 3, X(D * 0.6), g + AH * 0.6, Z(D * 0.6), -2);
  } else if (t < B16) {
    camAt(X(D * 0.15, 5), g + 2, Z(D * 0.15, 5), fx, gF + AH * 0.5, fz, 0);
  } else if (t < B17) {
    camAt(px - sx * 3.5 - qx * 1.4, up(0.6), pz - cz * 3.5 - qz * 1.4, fx, fy, fz, -7);
  } else {
    camAt(X(-5, 0.8), up(1.4), Z(-5, 0.8), X(D), g + 4, Z(D), -10);
  }
}
defineMove('blackpyre', 'Black Pyre', blackpyre, 15.7, 22, 8);
