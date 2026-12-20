/* The great spells, second telling (see spellcuts3.ts): Skyfall Spiral, Twin Thunderfangs and Genesis, each a scene
   of this game's own making with the caster in it throughout. */
import { act, apart, AX, AZ, beats, camAt, card, chip, clamp01, crater, dark, each, easeIn, easeOut, finish, flash, fling, ground, hold, key, lerp, light, lines, midY, on, pin, prop, propTo, punch, ribbon, rnd, seg, shake, slow, sm, sound, sparks, st, stand, up, vx, vz, X, Z } from './cutaway';
import { defineMove, gather, gy, hitFx, onMe, shock, shoulder, wham } from './moves';
import { floor, jolt, strike } from './spells';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------------------------------
// Skyfall Spiral (wind).

const SKY = '#7fd4ff';
const SKY_CORE = '#ffffff';
const HAZE = '#04121a';

const gust = (x: number, y: number, z: number, n: number, speed = 6) => sparks(x, y, z, n, speed, { life: 0.6, size: 0.24, color: SKY_CORE, fadeTo: SKY, gravity: -1, drag: 2 });

/**
 * Skyfall Spiral. The caster runs: round the foe in a ring that tightens, a wake of wind standing up behind them
 * until the ring is a whirlwind with everyone caught turning in it. They don't stop. The next lap is up its wall, and
 * the next, to the top, and off the top into the sky; and the wind goes after them, the whole column of it drawn out
 * thin with those it holds strung along it. At the height of the leap they turn over and come down, and the column
 * comes down behind them like a lash: one, two, three, each of them cracked against the ground in a row.
 */
function skyspiral() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = SKY;
  c.core = SKY_CORE;
  const Y1 = 0.6; // off the mark
  const Y2 = 2.6; // the ring's a whirlwind; up its wall
  const Y3 = 4.4; // off the top
  const Y4 = 5.3; // the height of it: they turn over
  const Y5 = 5.9; // the lash: the first of them
  const GAP = 0.13;
  const TOP = 15;
  const PEAK = 26;
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const n = Math.max(1, c.victims.length);
  const Y6 = Y5 + n * GAP + 0.15; // the caster lands
  dark(t < Y6 ? 0.6 * sm(seg(0.1, 0.8)) : 0.6 * (1 - seg(Y6 + 0.3, Y6 + 1.1)), HAZE);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  // The caster's path: round, and in; round, and up; off; over; down.
  const a0 = Math.atan2(c.px - c.ax, c.pz - c.az);
  const d0 = Math.hypot(c.px - c.ax, c.pz - c.az);
  const lap = easeIn(seg(Y1, Y2)) * TAU * 1.5 + seg(Y2, Y3) * TAU * 2;
  const ra = a0 + lap;
  const rr = lerp(d0, 6.5, sm(seg(Y1, Y2 - 0.4)));
  const climb = sm(seg(Y2, Y3));
  let lift = TOP * climb;
  let x = c.ax + Math.sin(ra) * rr;
  let z = c.az + Math.cos(ra) * rr;
  let yaw = ra + Math.PI / 2;
  if (t >= Y3) {
    const k = seg(Y3, Y4);
    const d = easeIn(seg(Y4, Y6));
    x = lerp(x, c.ax - sx * 3, sm(k));
    z = lerp(z, c.az - cz * 3, sm(k));
    lift = t < Y4 ? lerp(TOP, PEAK, easeOut(k)) : PEAK * (1 - d);
    yaw = c.yaw;
  }
  if (t < Y1) stand(c.px, c.pz, c.yaw);
  else stand(x, z, yaw, lift);
  const px = st.p.x;
  const pz = st.p.z;
  if (on(0)) {
    act('2H_Melee_Idle', Y1, true);
    sound('cast_wind', c.px, c.pz, 70, 1);
  }
  if (t < Y1) gather(c.px, up(0.3), c.pz, 3, 2, 0.3, Math.floor(t * 30), SKY);
  if (on(Y1)) {
    act('Running_B', Y3 - Y1, true);
    shock(c.px, c.pz, 12, 0.4, 0, SKY, 'ring');
    lines(0.8);
    sound('cast_whoosh', c.px, c.pz, 80, 1);
  }
  // The wake: a band of wind standing up behind every stride, and winding up the wall as they climb.
  if (t > Y1 && t < Y3) {
    ribbon(4, c.ax, up(0.4), c.az, px, up(0.4), pz, -Math.min(5.5, lap), 1.2 + climb, 0.9, SKY_CORE).k = climb * 0.9;
    if (Math.floor(t * 30) % 2 === 0) gust(px, up(0.2), pz, 3, 4);
    beats(Y1, Y3, 22, () => each((v) => chip(v, 0.008)));
  }
  // The whirlwind.
  const wound = easeOut(seg(Y2 - 0.6, Y2 + 0.5));
  const drawn = easeIn(seg(Y3, Y4));
  if (t > Y2 - 0.6 && t < Y5) prop(6, 'twister', c.ax, g, c.az, lerp(3, 12, wound) * (1 - 0.75 * drawn), 0.9 * Math.min(1, wound * 3), SKY).h = lerp(4, TOP + 2, wound) + (PEAK - TOP) * drawn;
  if (on(Y2 - 0.6)) {
    shock(c.ax, c.az, 26, 0.6, 0, SKY_CORE, 'puffRing');
    shake(0.6);
    sound('rumble', c.ax, c.az, 120, 0.8);
    sound('cast_wind', c.ax, c.az, 120, 1);
  }
  // Those caught: turned in it; then strung up along it; then cracked down in a row, one after another.
  const row = (i: number) => {
    const o = (i - (n - 1) / 2) * 3.2;
    return { x: c.ax + cz * o, z: c.az - sx * o };
  };
  each((v, i) => {
    const hit = Y5 + i * GAP;
    if (t < Y2 - 0.6) hold(v, v.hx, v.hy, v.hz);
    else if (t < hit) {
      const k = sm(seg(Y2 - 0.6, Y2 + 0.4));
      const a = (i / n) * TAU - (t - Y2) * 4;
      const d = lerp(Math.hypot(v.hx - c.ax, v.hz - c.az), 2.4 * (1 - 0.8 * drawn), k);
      const y = lerp(v.hy, lerp(g + 2 + (i % 3) * 1.5, g + 5 + ((i + 1) / n) * (PEAK - 8), drawn), k);
      const s = row(i);
      const fall = easeIn(seg(hit - 0.16, hit));
      hold(v, lerp(c.ax + Math.sin(a) * d, s.x, fall), lerp(y, ground(s.x, s.z) + 0.3, fall), lerp(c.az + Math.cos(a) * d, s.z, fall), false, t * 6 + i);
    }
    if (on(hit)) {
      const s = row(i);
      finish(v, 0.7);
      hitFx(s.x, ground(s.x, s.z) + 1, s.z, 2.6, SKY_CORE);
      card({ tile: 'column', x: s.x, y: ground(s.x, s.z), z: s.z, size: 4, tall: 4, life: 0.4, face: 'stand', hot: 1, color: SKY_CORE });
      shock(s.x, s.z, 16, 0.45, 0, SKY_CORE, 'ring');
      crater(s.x, s.z, 3.2);
      gust(s.x, ground(s.x, s.z) + 0.5, s.z, 30, 12);
      fling(v, s.x - sx, s.z - cz, 3 + (i % 3), 6 + (i % 2) * 2, 0.06);
      shake(0.7);
      flash(0.3);
      sound('slam', s.x, s.z, 120, 1);
      sound('hit_heavy', s.x, s.z, 120, 0.8);
    }
  });
  if (on(Y3)) {
    act('Jump_Idle', Y6 - Y3, true);
    lines(1);
    punch(0.5);
    sound('cast_whoosh', px, pz, 100, 1);
  }
  if (on(Y4)) {
    wham(0.6, SKY_CORE);
    sound('dive', c.ax, c.az, 130, 1);
  }
  // The lash: what's left of the column, following them down.
  if (t > Y4 && t < Y6) {
    const k = seg(Y4, Y6);
    ribbon(5, c.ax, g + PEAK * (1 - k) + 6, c.az, px, up(0.5), pz, 2.4, 1.6, 0.9, SKY_CORE, cz, 0, -sx);
  }
  if (on(Y6)) {
    act('Jump_Land', 0.6, true);
    wham(1.6, SKY_CORE);
    shock(px, pz, 40, 0.7, 0, SKY_CORE);
    shock(px, pz, 54, 1, 0.08, SKY, 'puffRing');
    gust(px, st.p.y + 0.5, pz, 90, 16);
    light(px, st.p.y + 3, pz, 14, 45, 1, SKY);
    sound('explosion', px, pz, 130, 0.9);
    sound('finisher', px, pz, 130, 1);
  }
  slow(t < Y6 ? 0.03 : lerp(0.12, 0.6, seg(Y6 + 0.3, c.dur)));

  // Low before the caster as they set off; beside the run, the foe beyond; from above as the ring tightens; from the
  // ground as they go up the wall; from the top as they leave it; under them at the height of it; the row from the
  // side as it's cracked down; and low before them where they land.
  if (t < Y1) {
    onMe(0.4, 3.6, 0.04, 2, 0.03, 0.4);
    key(4, '#e6f8ff');
  } else if (t < Y1 + 0.9) {
    camAt(c.ax + Math.sin(ra + 0.45) * (rr + 5), g + 1, c.az + Math.cos(ra + 0.45) * (rr + 5), lerp(px, c.ax, 0.3), g + 1.3, lerp(pz, c.az, 0.3), 10, 0.05);
    key(3.5, '#e6f8ff');
  } else if (t < Y2) camAt(c.ax - sx * 5, g + 22, c.az - cz * 5, c.ax, g, c.az, 8, (t - Y1) * 0.25);
  else if (t < Y2 + 1.0) camAt(AX(-13, 7), g + 0.8, AZ(-13, 7), c.ax, g + 4 + 4 * climb, c.az, 18, 0.06);
  else if (t < Y3) {
    camAt(c.ax + Math.sin(ra + 0.5) * (rr + 6), up(0.9), c.az + Math.cos(ra + 0.5) * (rr + 6), px, up(0.5), pz, 12, -0.08);
    key(4, '#e6f8ff', 14);
  } else if (t < Y4) camAt(AX(-10, 6), g + 1, AZ(-10, 6), px, up(0.4) - 4, pz, 20, 0.08);
  else if (t < Y5) {
    camAt(px + sx * 4 + cz * 2, up(0.5) - 3.5, pz + cz * 4 - sx * 2, px, up(0.5), pz, 12, -0.1);
    key(4, '#e6f8ff', 14);
  } else if (t < Y6) camAt(AX(-9, 1.5), g + 4.5, AZ(-9, 1.5), c.ax, g + 1.5, c.az, 18, 0.04);
  else camAt(px + sx * 5 + cz * 2.2, st.p.y + 0.6, pz + cz * 5 - sx * 2.2, px, up(0.5), pz, 12, 0.04);
}
defineMove('skyspiral', 'Skyfall Spiral', skyspiral, 8.2, 20, 8);

// ---------------------------------------------------------------------------------------------------------------------
// Twin Thunderfangs (storm).

const STORM_BLUE = '#5ab8ff';
const BOLT_BLUE = '#bfe6ff';
const MURK = '#06081a';

const zap = (x: number, y: number, z: number, n: number, speed = 7) => sparks(x, y, z, n, speed, { life: 0.3, size: 0.22, color: '#ffffff', fadeTo: STORM_BLUE, drag: 4 });

/**
 * Twin Thunderfangs. Two bolts come down, one into each open hand, and stay: two hooked blades of lightning. The
 * caster turns once and throws them wide, left and right. They go out round the foe like a pair of jaws closing,
 * cross behind them, and come back through the middle of them from behind. The caster catches one in each hand
 * without looking, brings the two together overhead, and what they make comes down between the foe.
 */
function thunderfang() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = STORM_BLUE;
  c.core = BOLT_BLUE;
  const N1 = 0.5; // the bolts, into the hands
  const N2 = 1.3; // the turn; thrown
  const N3 = 2.5; // they cross behind the foe
  const N4 = 3.3; // back through them; caught
  const N5 = 4.2; // brought together: the bolt
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const D = Math.hypot(c.ax - c.px, c.az - c.pz);
  dark(t < N5 ? 0.7 * sm(seg(0, 0.5)) : 0.7 * (1 - seg(N5 + 0.4, N5 + 1.2)), MURK);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  stand(c.px, c.pz, c.yaw + TAU * sm(seg(N2 - 0.45, N2)));
  const hand = (s: number) => ({ x: c.px + cz * s * 0.6 + sx * 0.3, y: up(t > N4 ? lerp(0.7, 1.25, sm(seg(N4, N5))) : 0.62), z: c.pz - sx * s * 0.6 + cz * 0.3 });
  // Where each fang is: in the hand; out and round (a wide arc to its side); crossing behind; back through the middle.
  const fang = (s: number) => {
    const h = hand(t > N4 ? s * (1 - seg(N4, N5)) : s);
    if (t < N2 || t >= N4) return { x: h.x, y: h.y, z: h.z, dx: sx, dz: cz };
    if (t < N3) {
      const k = sm(seg(N2, N3));
      const fwd = k * (D + 6);
      const side = Math.sin(k * Math.PI) * 9 * s;
      return { x: X(fwd, side), y: lerp(h.y, g + 1.6, k), z: Z(fwd, side), dx: sx * Math.cos(k * 2) + cz * s * Math.sin(k * 2), dz: cz * Math.cos(k * 2) - sx * s * Math.sin(k * 2) };
    }
    const k = easeIn(seg(N3, N4));
    const fwd = lerp(D + 6, 0.6, k);
    const side = -Math.sin(k * Math.PI) * 1.6 * s;
    return { x: X(fwd, side), y: lerp(g + 1.6, h.y, k), z: Z(fwd, side), dx: -sx, dz: -cz };
  };
  for (let s = -1; s <= 1; s += 2) {
    if (t < N1 || t > N5 + 0.1) continue;
    const f = fang(s);
    const pr = propTo(s > 0 ? 1 : 0, 'crescent', f.x, f.y, f.z, f.x + f.dx, f.y, f.z + f.dz, t < N2 || t >= N4 ? 1.3 : 3.4, 1, s > 0 ? BOLT_BLUE : STORM_BLUE);
    pr.h = t < N2 || t >= N4 ? 1 : 0;
    if (Math.floor(t * 30) % 2 === 0) zap(f.x, f.y, f.z, 2, 4);
    if (t > N2 && t < N4 && Math.floor(t * 30) % 2 === 0) floor('crackle', f.x, f.z, 2.2, 0.35, { color: STORM_BLUE, hot: 0.9, rot: rnd(Math.floor(t * 30), s + 2) * TAU });
  }
  if (on(0)) {
    act('Spellcast_Raise', N2 - 0.45, true);
    sound('charge', c.px, c.pz, 70, 0.8);
  }
  for (let s = 0; s < 2; s++) if (on(N1 - 0.12 + s * 0.12)) {
    const h = hand(s ? 1 : -1);
    strike(h.x, h.y, h.z, 22, 0.4, 0.22, s);
    jolt(h.x, h.y, h.z, 1.1, s);
    flash(0.5);
    shake(0.5);
    sound('thunder', c.px, c.pz, 110, 0.9);
  }
  if (on(N2 - 0.45)) act('2H_Melee_Attack_Spin', 0.6, true);
  if (on(N2)) {
    lines(1);
    shock(c.px, c.pz, 12, 0.4, 0, BOLT_BLUE, 'ring');
    sound('swing_heavy', c.px, c.pz, 90, 1);
    sound('cast_lightning', c.px, c.pz, 100, 1);
    act('Idle', 1.5, true);
  }
  if (on(N3)) {
    wham(0.6, BOLT_BLUE);
    jolt(X(D + 6), g + 1.6, Z(D + 6), 2, 5);
    sound('clang_big', c.ax, c.az, 110, 0.9);
  }
  // Back through them.
  if (t > N3 && t < N4) beats(N3 + 0.15, N4 - 0.1, 6, (i) => {
    each((v, j) => {
      if ((i + j) % 2) return;
      chip(v, 0.07);
      hitFx(vx(v), midY(v), vz(v), 1.6, BOLT_BLUE);
      jolt(vx(v), midY(v), vz(v), 0.9, i + j);
    });
    shake(0.4);
    sound('hit', c.ax, c.az, 100, 1);
  });
  if (on(N4)) {
    act('Spellcast_Raise', N5 - N4, true);
    zap(c.px, up(0.7), c.pz, 30, 8);
    shock(c.px, c.pz, 9, 0.35, 0, STORM_BLUE, 'ring');
    sound('block', c.px, c.pz, 80, 1);
  }
  if (t > N4 && t < N5) gather(c.px + sx * 0.3, up(1.3), c.pz + cz * 0.3, 4, 2, 0.25, Math.floor(t * 30), STORM_BLUE);
  if (t < N5) pin();
  if (on(N5)) {
    act('Spellcast_Shoot', 0.6, true);
    wham(1.9, BOLT_BLUE);
    flash(1);
    crater(c.ax, c.az, 7);
    strike(c.ax, g, c.az, 34, 1.2, 0.45, 9);
    for (let i = 0; i < 6; i++) strike(c.ax + Math.sin((i / 6) * TAU) * 4, g, c.az + Math.cos((i / 6) * TAU) * 4, 26, 0.35, 0.3, i);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, BOLT_BLUE);
      jolt(vx(v), midY(v), vz(v), 1.4, i);
      fling(v, c.ax, c.az, 6 + (i % 3) * 1.5, 10 + (i % 2) * 3, 0.1);
    });
    card({ tile: 'flare', x: c.ax, y: g + 3, z: c.az, size: 46, grow: 1.3, life: 0.5, hot: 1, color: '#ffffff', hold: 0.4 });
    card({ book: 'blast', x: c.ax, y: g + 3, z: c.az, size: 22, life: 0.8, hot: 1, color: STORM_BLUE });
    shock(c.ax, c.az, 40, 0.7, 0, BOLT_BLUE);
    shock(c.ax, c.az, 54, 1, 0.08, STORM_BLUE, 'puffRing');
    floor('crackle', c.ax, c.az, 18, 1.5, { color: STORM_BLUE, hot: 1, grow: 1.4 });
    zap(c.ax, g + 2, c.az, 120, 20);
    light(c.ax, g + 4, c.az, 18, 55, 1.2, STORM_BLUE);
    sound('explosion', c.ax, c.az, 130, 1);
    sound('thunder', c.ax, c.az, 130, 1);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  if (t > N5 && t < N5 + 1.1) prop(2, 'dome', c.ax, g, c.az, 9 + 11 * easeOut(seg(N5, N5 + 1.1)), 1 - seg(N5, N5 + 1.1), STORM_BLUE);
  slow(t < N5 ? 0.03 : lerp(0.12, 0.6, seg(N5 + 0.3, c.dur)));

  // Under the hands as the bolts come down; round the turn; from above as the jaws close round the foe; behind the
  // foe as the fangs cross and come back at the lens; the catch, close; and from the side as it comes down.
  if (t < N2 - 0.45) {
    camAt(X(2.6, 1.1), g0 + 0.5, Z(2.6, 1.1), c.px, up(0.85), c.pz, 12, 0.05);
    key(4, '#e4f2ff');
  } else if (t < N2 + 0.15) {
    onMe(0.9 - (t - N2 + 0.45) * 1.2, 4.2, 0.08, 4, -0.03, 0.6);
    key(4, '#e4f2ff');
  } else if (t < N3 - 0.15) camAt(lerp(c.px, c.ax, 0.5) - sx * 6, g + 20, lerp(c.pz, c.az, 0.5) - cz * 6, lerp(c.px, c.ax, 0.6), g, lerp(c.pz, c.az, 0.6), 12, 0.04);
  else if (t < N4 - 0.25) camAt(X(D + 12, 1.5), g + 1.3, Z(D + 12, 1.5), c.ax, g + 1.6, c.az, 14, -0.05);
  else if (t < N5) {
    camAt(X(2.8, -1.2), up(0.55), Z(2.8, -1.2), c.px, up(0.95), c.pz, lerp(8, 4, sm(seg(N4, N5))), 0.05);
    key(4.5, '#e4f2ff');
  } else shoulder(2.4, 5.5, 0.6, c.ax, g + 5, c.az, 14, -0.04);
}
defineMove('thunderfang', 'Twin Thunderfangs', thunderfang, 6.0, 20, 7);

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light).

const VIOLET = '#a06aff';
const VIOLET_CORE = '#efe2ff';
const GOLD = '#ffc24a';
const GOLD_CORE = '#fff4c8';
const BEFORE = '#04030c';

/**
 * Genesis. In one open hand, a mote of night; in the other, a mote of day. The caster lets them go. They rise turning
 * about each other, faster and closer, over the foe's heads, and the sky goes out round them until there is nothing
 * lit but the two of them and the caster watching. They touch. A held breath of nothing; a seed of white. Then the
 * first morning: a line of light opens at the edge of the field and crosses it like a tide, and where it has passed
 * the ground is green and gold and those it caught are carried up in it. The caster stands in it with a hand out.
 */
function genesis() {
  const c = st.c;
  const t = st.t;
  const g = gy();
  c.color = GOLD;
  c.core = GOLD_CORE;
  const E1 = 1.1; // let go
  const E2 = 3.6; // they touch
  const E3 = 4.3; // the seed
  const E4 = 4.7; // the first morning: the line opens
  const E5 = 6.1; // it has crossed
  const sx = Math.sin(c.yaw);
  const cz = Math.cos(c.yaw);
  const g0 = ground(c.px, c.pz);
  const HI = g + 11;
  dark(t < E4 ? lerp(0.5, 0.96, sm(seg(E1, E2))) * sm(seg(0, 0.5)) : 0.96 * (1 - seg(E4, E5 + 0.4)), BEFORE);
  if (t > 0.25 && t < c.dur - 0.4) apart();
  stand(c.px, c.pz, c.yaw);
  const hand = (s: number) => ({ x: c.px + cz * s * 0.55 + sx * 0.4, y: up(0.66), z: c.pz - sx * s * 0.55 + cz * 0.4 });
  // The two motes: in the hands; then up and over, turning about each other, closer and faster.
  const k = sm(seg(E1, E2 - 0.5));
  const spin = seg(E1, E2);
  const ang = spin * spin * 26;
  const gap = lerp(1.1, 3.6, Math.sin(clamp01(k * 1.4) * Math.PI)) * (1 - easeIn(seg(E2 - 1, E2)));
  const mx = lerp(c.px + sx * 0.4, c.ax, k);
  const mz = lerp(c.pz + cz * 0.4, c.az, k);
  const my = lerp(up(0.66), HI, k);
  const mote = (s: number) => (t < E1 ? hand(s) : { x: mx + Math.sin(ang) * gap * s * 0.5 * cz + Math.cos(ang) * 0, y: my + Math.cos(ang) * gap * s * 0.35, z: mz - Math.sin(ang) * gap * s * 0.5 * sx });
  if (t < E2) {
    const a = mote(1);
    const b = mote(-1);
    prop(0, 'void', a.x, a.y, a.z, t < E1 ? 0.2 : 0.2 + 0.5 * k, clamp01(seg(0.15, 0.45)), VIOLET);
    prop(1, 'orb', b.x, b.y, b.z, t < E1 ? 0.22 : 0.22 + 0.55 * k, clamp01(seg(0.3, 0.6)), GOLD);
    light(b.x, b.y, b.z, 3, 8, 0.08, GOLD);
    if (t > E1 && Math.floor(t * 30) % 2 === 0) {
      sparks(a.x, a.y, a.z, 1, 0.5, { life: 0.7, size: 0.2, color: VIOLET_CORE, fadeTo: VIOLET, drag: 2 });
      sparks(b.x, b.y, b.z, 1, 0.5, { life: 0.7, size: 0.2, color: GOLD_CORE, fadeTo: GOLD, drag: 2 });
    }
  }
  if (on(0)) {
    act('Spellcasting', E1, true);
    sound('gather', c.px, c.pz, 70, 1);
  }
  if (on(E1)) {
    act('Spellcast_Raise', E2 - E1, true);
    sound('shimmer', c.px, c.pz, 80, 1);
  }
  // Stars come out as the sky goes.
  if (t > E1 + 0.6 && t < E2) beats(E1 + 0.6, E2, 40, (i) => {
    const a = rnd(i, 1) * TAU;
    const d = 8 + rnd(i, 2) * 26;
    card({ tile: 'star', x: c.ax + Math.sin(a) * d, y: g + 10 + rnd(i, 3) * 20, z: c.az + Math.cos(a) * d, size: 0.5 + rnd(i, 4) * 0.7, life: E3 - st.t, hot: 1, color: i % 3 ? VIOLET_CORE : GOLD_CORE, alpha: 0.9 });
  });
  if (t > E2 - 1 && t < E2) {
    gather(c.ax, HI, c.az, 10, 2, 0.25, Math.floor(t * 30), VIOLET);
    shake(0.2 * seg(E2 - 1, E2));
  }
  if (on(E2)) {
    flash(0.25);
    sound('blink', c.ax, c.az, 120, 1);
    act('Idle', 1, true);
  }
  // The seed.
  if (t >= E3 && t < E4 + 0.3) prop(2, 'orb', c.ax, HI, c.az, 0.3 + 1.4 * easeOut(seg(E3, E4)) + 20 * easeIn(seg(E4, E4 + 0.3)), 1 - seg(E4 + 0.1, E4 + 0.3), '#ffffff');
  if (on(E3)) {
    card({ tile: 'flare', x: c.ax, y: HI, z: c.az, size: 6, life: 0.5, hot: 1, color: '#ffffff' });
    each((v) => chip(v, 0.1));
    sound('charge', c.ax, c.az, 120, 1);
  }
  // The first morning: a line of light across the field, from beyond the foe to past the caster.
  const FAR = 16;
  const tide = lerp(FAR, -Math.max(8, Math.hypot(c.ax - c.px, c.az - c.pz) + 5), sm(seg(E4, E5)));
  if (on(E4)) {
    wham(1.2, GOLD_CORE);
    act('Spellcast_Shoot', 1.2, true);
    sound('cast_light', c.ax, c.az, 130, 1);
    sound('rumble', c.ax, c.az, 130, 0.8);
  }
  if (t > E4 && t < E5) {
    const lx = AX(tide);
    const lz = AZ(tide);
    prop(3, 'beam', lx + cz * 30, ground(lx, lz) + 0.6, lz - sx * 30, 1.4, 1, GOLD_CORE).tx = lx - cz * 30;
    const b = st.c.props[3];
    b.ty = ground(lx, lz) + 0.6;
    b.tz = lz + sx * 30;
    beats(E4, E5, 44, (i) => {
      const o = (rnd(i, 5) - 0.5) * 34;
      const x = lx + cz * o;
      const z = lz - sx * o;
      card({ tile: 'column', x, y: ground(x, z), z, size: 2.6, tall: 3.5 + rnd(i, 6) * 3, grow: 1.2, life: 0.6, face: 'stand', hot: 1, color: i % 2 ? GOLD : GOLD_CORE });
      floor('flare', x, z, 7, 1.4, { color: i % 3 ? '#b8ff8a' : GOLD, hot: 0.6, alpha: 0.6 });
      sparks(x, ground(x, z) + 0.3, z, 6, 3, { life: 1.4, size: 0.24, color: i % 2 ? '#c8ff9a' : GOLD_CORE, fadeTo: GOLD, gravity: -3, drag: 1 });
    });
    light(lx, ground(lx, lz) + 3, lz, 14, 40, 0.08, GOLD);
    shake(0.35);
  }
  // Those caught: held; taken up as it reaches them; set down hard when it's gone by.
  each((v, i) => {
    const d = (v.hx - c.ax) * sx + (v.hz - c.az) * cz;
    const reach = E4 + (E5 - E4) * clamp01((FAR - d) / (FAR + 13));
    if (t < reach) hold(v, v.hx, v.hy, v.hz);
    else if (t < E5 + 0.25) {
      const k2 = easeOut(seg(reach, reach + 0.5));
      hold(v, v.hx - sx * 2 * k2, v.hy + 4.5 * k2 + 0.4 * Math.sin(t * 5 + i), v.hz - cz * 2 * k2, false, (t - reach) * 4);
    }
    if (on(reach)) {
      chip(v, 0.3);
      hitFx(vx(v), midY(v), vz(v), 2.2, GOLD_CORE);
      sound('hit_spell', vx(v), vz(v), 110, 0.9);
    }
  });
  if (on(E5 + 0.25)) {
    wham(1.5, GOLD_CORE);
    each((v, i) => {
      finish(v, 0.7);
      hitFx(vx(v), midY(v), vz(v), 3, GOLD_CORE);
      fling(v, vx(v) + sx * 3, vz(v) + cz * 3, 5 + (i % 3) * 1.5, 7 + (i % 2) * 3, 0.1);
    });
    shock(c.ax, c.az, 44, 0.8, 0, GOLD_CORE);
    shock(c.ax, c.az, 58, 1.1, 0.08, GOLD, 'puffRing');
    crater(c.ax, c.az, 6);
    sound('explosion', c.ax, c.az, 130, 0.9);
    sound('finisher', c.ax, c.az, 130, 1);
  }
  // After: motes of gold rising off the whole field.
  if (t > E5) beats(E5, c.dur, 18, (i) => {
    const a = rnd(i, 21) * TAU;
    const d = rnd(i, 22) * 16;
    sparks(c.ax + Math.sin(a) * d, g + 0.3, c.az + Math.cos(a) * d, 8, 2, { life: 1.6, size: 0.24, color: GOLD_CORE, fadeTo: '#b8ff8a', gravity: -3, drag: 1 });
  });
  slow(t < E5 + 0.25 ? 0.03 : lerp(0.12, 0.6, seg(E5 + 0.5, c.dur)));

  // Close on the two hands; following the motes up, the caster below; under them, the stars coming out; the caster's
  // face, lit by them, watching; the two of them alone as they touch; then low behind the foe as the line comes; and
  // beside the caster, standing in the morning.
  if (t < E1) {
    camAt(X(2.4, 0.5), up(0.72), Z(2.4, 0.5), c.px + sx * 0.4, up(0.68), c.pz + cz * 0.4, 2, 0.03);
    key(3.5, '#f4ecff');
  } else if (t < E1 + 1) camAt(X(-3.2, 2), g0 + 0.9, Z(-3.2, 2), mx, my, mz, 12, -0.04);
  else if (t < E2 - 0.9) camAt(AX(-5, 3), g + 0.7, AZ(-5, 3), mx, my, mz, 18, 0.06 + (t - E1) * 0.04);
  else if (t < E2 - 0.35) {
    camAt(X(2.3, -0.9), up(0.74), Z(2.3, -0.9), c.px, up(0.74), c.pz, 2, -0.04);
    key(6.5, '#ffe8b0');
  } else if (t < E4) camAt(c.ax - sx * 7 + cz * 2, HI - 1, c.az - cz * 7 - sx * 2, c.ax, HI, c.az, 6, (t - E2) * 0.1);
  else if (t < E4 + 0.8) camAt(AX(-9, 4), g + 0.8, AZ(-9, 4), AX(8), g + 2.5, AZ(8), 18, 0.05);
  else if (t < E5 + 0.25) camAt(AX(3, -14), g + 9, AZ(3, -14), AX(tide * 0.5), g + 1, AZ(tide * 0.5), 14, -0.04);
  else {
    camAt(X(-3.6, 2.2), g0 + 0.8, Z(-3.6, 2.2), lerp(c.px, c.ax, 0.4), g + 2.5, lerp(c.pz, c.az, 0.4), 14, 0.03);
    key(3.5, '#fff0c0', 14);
  }
}
defineMove('genesis', 'Genesis', genesis, 8.0, 22, 9);
