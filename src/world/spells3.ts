/* The third book: spells after reference clips the player sent. Staged like the rest (see spells.ts and spells2.ts,
   whose phrases these borrow): cast in the thick of the fight, nothing stops, and the camera is yours.

   - Rend Reality: a cut that hangs in the air and opens, the world round it cracks like glass, and shatters.
   - Genesis: two motes over a well of gravity fall into each other; a violet blast turns to gold, a star stands in the
     sky, bursts, and gold comes down out of it all over the field.
   - Crescent Gale: one clean cut of wind that wraps round its mark, and round again.
   - Pyre Beast: a beast of flame rises out of the ground behind the caster, gathers a black heart of fire in its jaws
     and spits it; where it lands, a dome of fire.
   - Skyfall Spiral: a drilling kick that throws its mark into the sky, a sphere of wind as big as a house wound up over
     them, and brought down.
   - Twin Thunderfangs: lightning in both hands, a path zigzagged through all of them faster than sight, and a bolt
     down through the middle.
   - Hundredfold Palms: in on the mark with a flurry of open-hand strikes, twice as many each beat, a last double palm
     that sends them flying, and a spinning dome of force that throws back everyone else.
   - Tidewyrm: a whirlpool opens before the caster, the water stands up in a column, and a dragon of it climbs into
     the sky and comes down on them.
   - Black Pyre: black flame catches on them, is drawn up into a prism of violet crystal that holds them, throws blades
     of black fire out across the ground, and shatters.
   - Gravemoon: a black core thrown into the sky tears the ground up into itself, a moon of rock round it, and the moon
     comes down.
   - Skyfang Drake: a ball of lightning wound up in the sky over them lashes the ground, unwinds into a dragon of
     lightning, and the dragon dives.
   - Abyss Orbs: six black orbs about the caster are thrown one by one, a cut of blue lightning across them all, and
     the orbs fall into one another and implode, leaving the ground cracked and glowing. */
import { beats, bolt, card, crater, defineAct, during, dusk, easeIn, easeOut, flash, frame, ground, lerp, light, lines, on, prop, propTo, rnd, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, floor, hand, jolt, kick, mark, motes, ringOut, smoke, strike, wham } from './spells';

const TAU = Math.PI * 2;
const pw = () => st.c.pow ?? 0;
/** The spell's heart keeps to whoever it was cast at until `until`. */
function follow(until: number) {
  const u = mark();
  if (u && st.t < until) {
    st.c.ax = u.x;
    st.c.az = u.z;
  }
  st.c.ay = ground(st.c.ax, st.c.az);
}
const glow = (x: number, y: number, z: number, power: number, reach: number, color = st.c.color) => light(x, y, z, power, reach, 0.1, color);

// ---------------------------------------------------------------------------------------------------------------------
// (Rend Reality is a cutaway: moves4.ts.)

// ---------------------------------------------------------------------------------------------------------------------
// Genesis (light: violet that turns to gold).

const VIOLET = '#a06aff';
const VIOLET_CORE = '#efe2ff';
const GOLD = '#ffc24a';
const GOLD_CORE = '#fff4c8';

defineAct('genesis', 5.2, () => {
  const c = st.c;
  follow(0.6);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 18;
  const T1 = 1.3; // they meet
  const T2 = 1.9; // violet to gold
  const T3 = 2.6; // a star stands in the sky
  const T4 = 3.1; // it bursts
  const T5 = 3.3; // and the gold comes down
  const H = 6;
  const SKY = 34;
  if (on(0)) {
    casting(1.6, 'heptagram');
    sound('charge', st.p.x, st.p.z, 60, 1);
    sound('gather', x, z, 90, 0.8);
  }
  dusk(0.55 * sm(seg(0, 0.6)) * (1 - seg(T5 + 1.2, T5 + 1.9)), '#06041a');
  // A well of gravity on the ground, and two motes going round each other over it, closer and closer.
  if (st.t < T1) {
    const k = seg(0, T1);
    const spin = st.t * (3 + 9 * k * k);
    const d = 3.2 * (1 - easeIn(k));
    for (let i = 0; i < 2; i++) {
      const a = spin + i * Math.PI;
      prop(i, 'orb', x + Math.sin(a) * d, y + H + Math.cos(a * 0.5) * 0.4, z + Math.cos(a) * d, 0.9 + 0.5 * k, 1, VIOLET);
    }
    prop(2, 'circle', x, y + 0.1, z, r * 0.45 * easeOut(seg(0, 0.4)), 0.8, VIOLET);
    glow(x, y + H, z, 3 + 4 * k, r, VIOLET);
    for (const u of st.kit.foes(x, z, r * 0.8)) st.kit.pull(u, x, z, 0.05 + 0.08 * k);
  }
  beats(0.1, T1, 6, (i) => {
    floor('swirl', x, z, r * 0.9, 0.5, { grow: 0.6, spin: -6, alpha: 0.7, color: VIOLET, rot: i });
    motes(x, z, r * 0.7, 5, i * 9, VIOLET_CORE, 5);
  });
  // They meet: a flash of violet and white, two great lenses of it crossed.
  if (on(T1)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r * 0.6, pw() * 0.35, 1.2);
    frame(0.05, VIOLET_CORE);
    flash(0.6 * k);
    shake(0.6 * k);
    card({ tile: 'light', x, y: y + H, z, size: r * 2.2, stretch: 0.55, grow: 1.3, life: 0.5, rot: 0.7, hot: 1, color: VIOLET });
    card({ tile: 'light', x, y: y + H, z, size: r * 2.2, stretch: 0.55, grow: 1.3, life: 0.5, rot: -0.7, hot: 1, color: VIOLET });
    card({ tile: 'flare', x, y: y + H, z, size: r * 2, grow: 1.3, life: 0.3, hot: 1, color: '#ffffff' });
    sound('explosion', x, z, 110, 0.8);
  }
  // The cloud of it, violet, burning through to gold.
  if (during(T1, T3 + 0.4)) {
    const gold = sm(seg(T1 + 0.3, T2 + 0.2));
    const col = gold > 0.5 ? GOLD : VIOLET;
    beats(T1 + 0.05, T3, 8, (i) => {
      for (let j = 0; j < 3; j++) {
        const a = rnd(i, j) * TAU;
        card({ tile: 'puff', x: x + Math.sin(a) * r * 0.25, y: y + H + (rnd(i, j + 5) - 0.5) * 2, z: z + Math.cos(a) * r * 0.25, size: r * 0.5, grow: 1.6, life: 0.8, hot: 0.9, color: col, body: 0.5 });
      }
      sparks(x, y + H, z, 10, 6, { life: 0.8, size: 0.3, color: gold > 0.5 ? GOLD_CORE : VIOLET_CORE, fadeTo: col, drag: 1.5, spread: r * 0.3 });
    });
  }
  // Gold: a column of it down into the ground, and a star cross across the whole field.
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r * 0.8, pw() * 0.3, 1.6);
    wham(1.1 * k);
    card({ tile: 'cross', x, y: y + 1, z, size: r * 3.2, grow: 1.3, life: 0.6, hot: 1, color: GOLD });
    card({ tile: 'flare', x, y: y + 1, z, size: r * 2.4, grow: 1.4, life: 0.35, hot: 1, color: GOLD_CORE });
    floor('impact', x, z, r * 1.4, 0.45, { grow: 1.8, hot: 1, color: GOLD });
    ringOut(x, z, 3, r * 3.5, 0.6, { hot: 1, color: GOLD });
    light(x, y + 3, z, 12, r * 4, 0.9, GOLD);
    sound('slam', x, z, 110, 1);
  }
  if (during(T2, T2 + 0.6)) prop(3, 'pillar', x, y, z, 1.4 * (1 - seg(T2 + 0.3, T2 + 0.6)), 1 - seg(T2 + 0.35, T2 + 0.6), GOLD).h = H + 2;
  // A star stands in the sky over the field, and bursts like a firework.
  const sy = y + SKY;
  if (during(T3, T4)) {
    const k = seg(T3, T4);
    card({ tile: 'star', x, y: sy, z, size: 2 + 4 * k, life: 0.06, rot: st.t * 2, hot: 1, color: GOLD_CORE });
    glow(x, sy, z, 3 + 5 * k, 40, GOLD);
  }
  if (on(T3)) sound('shimmer', x, z, 120, 1);
  if (on(T4)) {
    card({ tile: 'star', x, y: sy, z, size: 16, grow: 1.6, life: 0.4, hot: 1, color: GOLD_CORE });
    sparks(x, sy, z, 90, 26, { life: 1.4, size: 0.4, color: GOLD_CORE, fadeTo: GOLD, gravity: 6, drag: 0.4 }, true);
    flash(0.3);
    sound('explosion', x, z, 140, 0.7);
  }
  // The gold comes down: falling stars all over the field, each landing on somebody or near them.
  const N = 14;
  const foes = st.kit.foes(x, z, r);
  for (let i = 0; i < N; i++) {
    const t0 = T5 + i * 0.1;
    const land = t0 + 0.32;
    const u = foes.length && i % 3 !== 2 ? foes[i % foes.length] : null;
    const a = rnd(i, 21) * TAU;
    const d = Math.sqrt(rnd(i, 22)) * r;
    const fx = i < c.mem.length / 2 ? c.mem[i * 2] : u ? u.x : x + Math.sin(a) * d;
    const fz = i < c.mem.length / 2 ? c.mem[i * 2 + 1] : u ? u.z : z + Math.cos(a) * d;
    if (on(t0)) {
      // (Where it lands is chosen as it falls, and kept.)
      c.mem[i * 2] = fx;
      c.mem[i * 2 + 1] = fz;
    }
    const fy = ground(fx, fz);
    if (during(t0, land)) {
      const k = easeIn(seg(t0, land));
      const hx = x + (rnd(i, 23) - 0.5) * 12;
      const hz = z + (rnd(i, 24) - 0.5) * 12;
      propTo(4 + (i % 10), 'comet', lerp(hx, fx, k), lerp(sy, fy, k), lerp(hz, fz, k), fx, fy, fz, 0.9, 1, GOLD);
    }
    if (on(land)) {
      st.kit.blast(fx, fy + 0.4, fz, 4, pw() * 0.09, 0.8);
      card({ tile: 'flare', x: fx, y: fy + 1, z: fz, size: 7, grow: 1.4, life: 0.25, hot: 1, color: GOLD_CORE });
      card({ tile: 'cross', x: fx, y: fy + 1, z: fz, size: 6, grow: 1.3, life: 0.3, hot: 1, color: GOLD });
      floor('impact', fx, fz, 4, 0.35, { grow: 1.7, hot: 1, color: GOLD });
      sparks(fx, fy + 0.5, fz, 14, 8, { life: 0.6, size: 0.3, color: GOLD_CORE, fadeTo: GOLD, gravity: 10, drag: 1 });
      shake(0.25 * felt(fx, fz));
      if (i % 2 === 0) sound('explosion', fx, fz, 80, 0.5);
    }
  }
  if (on(T5 + N * 0.1 + 0.3)) {
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.15, 1.4);
    crater(x, z, r * 0.5);
    wham(1.2 * felt(x, z));
    card({ tile: 'flare', x, y: y + 2, z, size: r * 3, grow: 1.3, life: 0.3, hot: 1, color: GOLD_CORE });
    sound('finisher', x, z, 120, 1);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Crescent Gale (wind).

defineAct('galecrescent', 1.1, () => {
  const c = st.c;
  follow(0.15);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 4;
  if (on(0)) {
    kick(1);
    sound('swing', st.p.x, st.p.z, 60, 1);
  }
  // Twice round: a crescent of wind laid round them, turning fast, dust thrown off it, and a cut.
  for (let i = 0; i < 2; i++) {
    const t0 = 0.12 + i * 0.36;
    if (!on(t0)) continue;
    const rot = rnd(i, c.key) * TAU;
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.5, 0.6, true);
    for (const u of st.kit.foes(x, z, r)) st.kit.stun(u, 0.3);
    card({ tile: 'crescent', x, y: y + 1, z, size: r * 1.6, grow: 1.25, life: 0.34, face: 'ground', rot, spin: 16, hot: 1, hold: 0.35 });
    card({ tile: 'crescent', x, y: y + 1.3, z, size: r * 1.25, grow: 1.35, life: 0.3, face: 'ground', rot: rot + 2.4, spin: 20, hot: 1, color: c.core });
    card({ tile: 'twirl', x, y: y + 1.1, z, size: r * 1.5, grow: 1.3, life: 0.3, rot, spin: -10, hot: 0.9 });
    card({ tile: 'crescent', x, y: y + 1.1, z, size: r * 1.4, stretch: 1.5, grow: 1.2, life: 0.22, face: 'yaw', yaw: c.yaw + Math.PI / 2, rot: i ? -0.5 : 0.5, hot: 1, hold: 0.3 });
    card({ tile: 'puffRing', x, y: y + 0.15, z, size: r * 0.6, grow: 3, life: 0.6, face: 'ground', smoke: true, color: '#b9c4b0', alpha: 0.6 });
    sparks(x, y + 1, z, 16, 9, { life: 0.4, size: 0.24, color: c.core, fadeTo: c.color, drag: 3 }, true);
    shake(0.25 * felt(x, z));
    sound(i ? 'swing_heavy' : 'swing', x, z, 60, 0.9);
    sound('hit_magic', x, z, 60, 0.6);
  }
});

const chest = (u: Unit) => u.y + u.def.scale * 1.1;

// (Pyre Beast is a cutaway of its own: spellcuts2.ts.)


// ---------------------------------------------------------------------------------------------------------------------
// Skyfall Spiral (wind, in sky blue).

const SKY = '#7fd4ff';
const SKY_CORE = '#ffffff';

defineAct('skyspiral', 4.6, () => {
  const c = st.c;
  c.color = SKY;
  c.core = SKY_CORE;
  follow(0.3);
  const r = c.rad || 16;
  const T1 = 0.3; // the drill goes in
  const T2 = 0.55; // and throws them up
  const T3 = 2.3; // the sphere starts down
  const T4 = 3.2; // and lands
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  // (Low enough to be seen from behind the caster.)
  const H = 8.5;
  if (on(0)) {
    casting(1.3, 'compass');
    card({ tile: 'swirl', x: st.p.x, y: st.p.y + 1, z: st.p.z, size: 4, grow: 1.6, life: 0.35, face: 'ground', spin: 14, hot: 0.9 });
    sound('cast_wind', st.p.x, st.p.z, 70, 1);
  }
  // The drilling kick: in along the ground in a spiral of wind, onto the mark.
  if (on(T1)) {
    const x0 = st.p.x;
    const z0 = st.p.z;
    const d = Math.hypot(x - x0, z - z0);
    const stop = Math.max(0, d - 1.8);
    st.kit.leap(x0 + ((x - x0) / (d || 1)) * stop, z0 + ((z - z0) / (d || 1)) * stop);
    streak(x0, ground(x0, z0) + 1.2, z0, st.p.x, st.p.y + 1.2, st.p.z, 1.2, 0.3, SKY_CORE);
    for (let i = 0; i < 5; i++) {
      const k = (i + 1) / 6;
      card({ tile: 'swirl', x: lerp(x0, st.p.x, k), y: lerp(ground(x0, z0), st.p.y, k) + 1.2, z: lerp(z0, st.p.z, k), size: 2.6, grow: 1.4, life: 0.3, delay: k * 0.05, face: 'yaw', yaw: c.yaw, spin: 20, hot: 1 });
    }
    sound('dive', x, z, 90, 1);
  }
  if (on(T2)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, 4.5, pw() * 0.2, 2.5);
    for (const u of st.kit.foes(x, z, 4.5)) st.kit.stun(u, 2.8);
    card({ tile: 'impact', x, y: y + 1.2, z, size: 6, grow: 1.6, life: 0.3, hot: 1 });
    card({ tile: 'jet', x, y, z, size: 4, tall: 4, life: 0.6, face: 'stand', hot: 1 });
    for (let i = 0; i < 6; i++) card({ tile: 'swirl', x, y: y + 1 + i * 2.2, z, size: 3.2 + i * 0.4, grow: 1.3, life: 0.5, delay: i * 0.04, face: 'ground', spin: 16, hot: 0.9 });
    frame(0.05, '#ffffff');
    wham(1.1 * k);
    sound('slam', x, z, 100, 1);
  }
  // Wound up over them: a sphere of wind, rings turning round it every way, and the air drawn into it.
  const k = easeOut(seg(T2 + 0.1, T3));
  const fall = easeIn(seg(T3, T4));
  const sy = y + H * (1 - fall) + 2 * fall;
  const R = 1 + 3.8 * k;
  if (during(T2 + 0.1, T4)) {
    prop(0, 'orb', x, sy, z, R, 1, SKY);
    beats(T2 + 0.1, T4, 14, (i) => {
      card({ tile: i % 2 ? 'ring' : 'swirl', x, y: sy, z, size: R * 2.6, grow: 1.15, life: 0.28, face: 'yaw', yaw: rnd(i, 41) * TAU, rot: rnd(i, 42) * TAU, spin: 18, hot: 0.9, color: i % 3 ? SKY : SKY_CORE });
    }, 0.6);
    if (st.t < T3) beats(T2 + 0.1, T3, 8, (i) => {
      const a = rnd(i, 51) * TAU;
      const d = R * 3;
      card({ tile: 'glint', x: x + Math.sin(a) * d, y: sy + (rnd(i, 52) - 0.5) * d, z: z + Math.cos(a) * d, size: 1.1, grow: 0.3, life: 0.3, hot: 1, vx: -Math.sin(a) * d / 0.3, vz: -Math.cos(a) * d / 0.3 });
    });
    glow(x, sy, z, 8 + 8 * k, 14 + R * 4, SKY);
    // Under it, the ground's dust is drawn round and round.
    floor('swirl', x, z, r * (0.6 + 0.6 * fall), 0.1, { rot: st.t * (3 + 6 * fall), alpha: 0.4 + 0.5 * fall, hot: 0.3, color: SKY });
    for (const u of st.kit.foes(x, z, r)) st.kit.pull(u, x, z, 0.03 + 0.05 * fall);
  }
  if (on(T3)) {
    lines(0.6);
    sound('portal_open', x, z, 120, 0.8);
  }
  if (on(T4)) {
    const kk = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.72, 2.3);
    st.kit.stop(0.12);
    crater(x, z, r * 0.55);
    frame(0.08, '#ffffff');
    flash(0.9 * kk);
    wham(1.6 * kk);
    prop(1, 'dome', x, y, z, r * 1.1, 1, SKY);
    card({ tile: 'flare', x, y: y + 3, z, size: r * 4.5, grow: 1.3, life: 0.45, hot: 1, color: SKY_CORE });
    for (let i = 0; i < 3; i++) ringOut(x, z, 3 + i, r * (3 + i), 0.6 + i * 0.25, { hot: 1, color: i === 1 ? '#ff6a8a' : SKY, delay: i * 0.06 });
    ringOut(x, z, 3, r * 3.2, 1.2, { tile: 'puffRing', smoke: true, color: '#c8d8e8', alpha: 0.6, delay: 0.08 });
    smoke(x, y + 2, z, r, 9, 2.8, 11, '#b8c8d8');
    for (let i = 0; i < 2; i++) sparks(x, y + 2, z, 50, 18 + i * 10, { life: 1, size: 0.4, color: '#ffffff', fadeTo: SKY, gravity: 6, drag: 0.6, spread: r * 0.3 });
    light(x, y + 4, z, 18, r * 6, 1.2, SKY);
    sound('explosion', x, z, 140, 1);
    sound('finisher', x, z, 140, 1);
  }
  if (during(T4 + 0.05, T4 + 1.2)) prop(1, 'dome', x, y, z, r * (1.1 + 0.3 * seg(T4, T4 + 1.2)), 1 - seg(T4 + 0.3, T4 + 1.2), SKY);
});

// ---------------------------------------------------------------------------------------------------------------------
// Twin Thunderfangs (storm).

defineAct('thunderfang', 2.7, () => {
  const c = st.c;
  follow(0.3);
  const r = c.rad || 11;
  const T1 = 0.3; // gone
  const T2 = 1.3; // the last of them
  const T3 = 1.6; // the bolt down the middle
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  // Who the path runs through (kept from the first moment, nearest the middle first).
  const mem = c.mem as { path?: { x: number; y: number; z: number; u: Unit | null }[] };
  if (on(0)) {
    casting(1.2, 'compass');
    const h = hand();
    for (let i = 0; i < 2; i++) jolt(h.x + (i ? 0.5 : -0.5) * Math.cos(c.yaw), h.y, h.z - (i ? 0.5 : -0.5) * Math.sin(c.yaw), 1.2, i);
    sound('cast_lightning', st.p.x, st.p.z, 70, 1);
    const foes = st.kit.foes(x, z, r).slice(0, 7);
    const path: { x: number; y: number; z: number; u: Unit | null }[] = [{ x: st.p.x, y: st.p.y + 1.2, z: st.p.z, u: null }];
    foes.forEach((u, i) => path.push({ x: u.x + (i % 2 ? 1 : -1) * 0.6, y: chest(u), z: u.z, u }));
    // (However few there are, the path zigzags across: false corners are thrown in either side.)
    while (path.length < 7) {
      const i = path.length;
      const s = i % 2 ? 1 : -1;
      path.push({ x: x + Math.cos(c.yaw) * s * r * 0.6 + Math.sin(c.yaw) * (i - 4) * 1.6, y: y + 1.2, z: z - Math.sin(c.yaw) * s * r * 0.6 + Math.cos(c.yaw) * (i - 4) * 1.6, u: null });
    }
    mem.path = path;
  }
  const path = mem.path ?? [];
  if (on(T1)) {
    const end = path[path.length - 1];
    if (end) st.kit.leap(end.x + Math.sin(c.yaw) * 2, end.z + Math.cos(c.yaw) * 2);
    sound('blink', st.p.x, st.p.z, 60, 1);
  }
  // The path drawn one leg after another, each a fork of lightning that stays a moment, each mark on it jolted.
  beats(T1, T2, Math.max(1, path.length - 1), (i) => {
    const a = path[i];
    const b = path[i + 1];
    if (!a || !b) return;
    for (let k = 0; k < 2; k++) bolt(a.x, a.y + k * 0.25, a.z, b.x, b.y + k * 0.25, b.z, 0.35 - k * 0.12, 0.55, k ? '#ffffff' : STORM_BLUE);
    streak(a.x, a.y, a.z, b.x, b.y, b.z, 0.3, 0.25, BOLT_BLUE);
    jolt(b.x, b.y, b.z, 0.9, i);
    card({ tile: 'flare', x: b.x, y: b.y, z: b.z, size: 2, grow: 1.4, life: 0.16, hot: 0.8, color: STORM_BLUE });
    if (b.u && b.u.state !== 'dead') {
      st.kit.hurt(b.u, pw() * 0.16, false);
      st.kit.stun(b.u, 1.2);
    }
    shake(0.25);
    sound(i % 2 ? 'thunder' : 'block', b.x, b.z, 80, 0.6);
  });
  // The bolt down through the middle of them, and the dust thrown up.
  if (on(T3)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.5, 1.5);
    st.kit.stop(0.08);
    crater(x, z, r * 0.4);
    for (let i = 0; i < 3; i++) strike(x + (i - 1) * 0.8, y, z + (i - 1) * 0.5, 24, 1.4 - i * 0.3, 0.45, i);
    frame(0.06, '#ffffff');
    flash(0.6 * k);
    wham(1.3 * k);
    floor('crackle', x, z, r * 1.6, 1.2, { rot: rnd(3) * TAU, hot: 1, color: STORM_BLUE });
    ringOut(x, z, 2, r * 3.5, 0.6, { hot: 1, color: STORM_BLUE });
    ringOut(x, z, 2, r * 3, 1.2, { tile: 'puffRing', smoke: true, color: '#8a8a96', alpha: 0.7, delay: 0.08 });
    smoke(x, y + 1.5, z, r * 0.9, 8, 2.4, 13, '#7a7a88');
    light(x, y + 5, z, 16, r * 6, 0.8, STORM_BLUE);
    sound('thunder', x, z, 140, 1);
    sound('explosion', x, z, 140, 0.7);
  }
});
const STORM_BLUE = '#5ab8ff';
const BOLT_BLUE = '#bfe6ff';

// (Hundredfold Palms is a cutaway of its own: spellcuts2.ts.)

// (Tidewyrm, Black Pyre, Gravemoon, Skyfang Drake and Abyss Orbs are cutaways of their own: see spellcuts.ts.)
