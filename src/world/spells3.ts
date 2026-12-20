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
import { beats, bolt, card, clamp01, crater, defineAct, during, dusk, easeIn, easeOut, flash, frame, ground, lerp, light, lines, on, prop, propTo, punch, rnd, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, fires, floor, hand, jolt, kick, mark, motes, ringOut, smoke, strike, wham } from './spells';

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
// Rend Reality (shadow, in a demon's red).

const BLOOD = '#ff2438';
const BLOOD_CORE = '#ffd0d4';

defineAct('riftrend', 3.4, () => {
  const c = st.c;
  c.color = BLOOD;
  c.core = BLOOD_CORE;
  follow(0.35);
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const r = c.rad || 14;
  const T1 = 0.35; // the cut hangs in the air
  const T2 = 1.0; // it opens
  const T3 = 1.7; // the world cracks
  const T4 = 2.35; // and shatters
  const H = 3.2;
  const across = c.yaw + Math.PI / 2;
  const sx = Math.sin(across);
  const sz = Math.cos(across);
  const L = r * 0.9;
  if (on(0)) {
    casting(1.3, 'heptagram');
    kick(1.2);
    sound('swing_heavy', st.p.x, st.p.z, 70, 1);
  }
  dusk(0.85 * sm(seg(T1, T3)) * (1 - seg(T4 + 0.3, T4 + 0.9)), '#1a0004');
  // The cut: a line of light thrown across them, left hanging in the air.
  if (on(T1)) {
    streak(x - sx * L, y + H - 0.8, z - sz * L, x + sx * L, y + H + 0.8, z + sz * L, 0.35, T2 - T1 + 0.1, BLOOD_CORE);
    frame(0.04, '#000000');
    shake(0.4);
    lines(0.6);
    sound('slam', x, z, 80, 0.6);
  }
  // It opens: an eye of red light along the cut, wider and wider, and through it the dark.
  if (during(T2 - 0.1, T4)) {
    const k = easeOut(seg(T2 - 0.1, T3));
    card({ tile: 'light', x, y: y + H, z, size: L * 2.2, stretch: 0.05 + 0.25 * k, life: 0.06, face: 'yaw', yaw: c.yaw, rot: 0.15, hot: 1, color: BLOOD });
    card({ tile: 'trace', x, y: y + H, z, size: L * 0.9, stretch: 4.5, life: 0.06, face: 'yaw', yaw: c.yaw, rot: 0.15, hot: 1, color: BLOOD_CORE });
    prop(0, 'void', x, y + H, z, 0.6 + 2.4 * k, 1, BLOOD);
    glow(x, y + H, z, 4 + 4 * k, r * 2, BLOOD);
    // Whoever is near is drawn toward the tear.
    if (st.t < T4) for (const u of st.kit.foes(x, z, r)) st.kit.pull(u, x, z, 0.06);
  }
  if (on(T2)) {
    sound('portal_open', x, z, 100, 1);
    sound('rumble', x, z, 100, 0.8);
  }
  beats(T2, T3, 5, (i) => {
    for (const u of st.kit.foes(x, z, r * 0.6)) st.kit.hurt(u, pw() * 0.04, false);
    sparks(x, y + H, z, 10, 6, { life: 0.7, size: 0.28, color: BLOOD_CORE, fadeTo: BLOOD, gravity: -3, drag: 1.2, spread: L * 0.5 });
    if (i % 2 === 0) shake(0.15);
  });
  // The world cracks: lines of red running out from the tear through the air and over the ground.
  beats(T3, T4, 6, (i) => {
    const a = rnd(i, 3) * TAU;
    const d = r * (0.3 + rnd(i, 4) * 0.6);
    card({ tile: 'crackle', x: x + Math.sin(a) * d * 0.4, y: y + H + (rnd(i, 5) - 0.5) * 3, z: z + Math.cos(a) * d * 0.4, size: r * (0.7 + 0.4 * rnd(i, 6)), grow: 1.2, life: T4 - st.t + 0.15, face: 'yaw', yaw: c.yaw, rot: a, hot: 1, color: BLOOD, hold: 0.9 });
    floor('crackle', x + Math.sin(a) * d * 0.5, z + Math.cos(a) * d * 0.5, r * 1.2, T4 - st.t + 0.2, { rot: a, hot: 1, color: BLOOD, hold: 0.9 });
    shake(0.2 + i * 0.05);
    sound('block', x, z, 90, 0.5);
  });
  // It shatters: everything inside it breaks like glass, and the pieces are thrown out.
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.75, 1.9);
    st.kit.stop(0.1);
    crater(x, z, r * 0.55);
    frame(0.07, '#ffffff');
    flash(0.6 * k);
    wham(1.4 * k);
    punch(k);
    card({ tile: 'flare', x, y: y + H, z, size: r * 4, grow: 1.4, life: 0.32, hot: 1, color: BLOOD_CORE });
    card({ tile: 'impact', x, y: y + H, z, size: r * 2.4, grow: 1.6, life: 0.45, face: 'yaw', yaw: c.yaw, hot: 1, color: BLOOD });
    card({ tile: 'debris', x, y: y + H, z, size: r * 2, grow: 2, life: 0.7, face: 'yaw', yaw: c.yaw, hot: 0.8, color: BLOOD });
    for (let i = 0; i < 3; i++) sparks(x, y + H, z, 40, 14 + i * 7, { life: 1.1, size: 0.45 - i * 0.08, color: i ? BLOOD : '#ffffff', fadeTo: '#2a0006', gravity: 10, drag: 0.6, spread: L * 0.4 });
    ringOut(x, z, 3, r * 4, 0.6, { hot: 1, color: BLOOD });
    ringOut(x, z, 2, r * 3, 0.9, { tile: 'puffRing', smoke: true, delay: 0.08, color: '#2a0a0e', alpha: 0.7 });
    smoke(x, y + 2, z, r, 8, 2.6, 5, '#2a0a0e');
    light(x, y + 3, z, 14, r * 6, 1, BLOOD);
    sound('explosion', x, z, 120, 1);
    sound('finisher', x, z, 120, 1);
  }
});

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

// ---------------------------------------------------------------------------------------------------------------------
// Pyre Beast (fire).

const EMBER = '#ff6a1f';
const EMBER_CORE = '#fff0b0';

defineAct('pyrebeast', 5.0, () => {
  const c = st.c;
  c.color = EMBER;
  c.core = EMBER_CORE;
  follow(2.7);
  const r = c.rad || 18;
  const T1 = 0.5; // it rises
  const T2 = 1.35; // it roars
  const T3 = 2.55; // the heart is crushed small
  const T4 = 2.8; // and spat
  const T5 = 3.15; // where it lands
  // The beast stands beside where the caster cast from, a step ahead, looking where the spell was thrown (beside, not
  // behind: the camera is behind the caster, and would see only its back with the heart in its jaws hidden).
  // (Well out to the side, so that looking in at them it's turned three-quarters to the camera.)
  const bx = c.px + Math.sin(c.yaw) * 4 + Math.cos(c.yaw) * 9.5;
  const bz = c.pz + Math.cos(c.yaw) * 4 - Math.sin(c.yaw) * 9.5;
  const by = ground(bx, bz) - 0.4;
  const H = 9;
  const rise = easeOut(seg(T1, T2));
  const fade = seg(T5 + 0.3, T5 + 1.2);
  const size = H * (0.25 + 0.75 * rise);
  // Its mouth: where the heart is gathered.
  // (Toward where it looks, just past the end of its snout.)
  const lk = Math.atan2(c.ax - bx, c.az - bz);
  const mx = bx + Math.sin(lk) * size * 0.62;
  const mz = bz + Math.cos(lk) * size * 0.62;
  const my = by + size * 0.72;
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  if (on(0)) {
    casting(1.6, 'heptagram');
    sound('cast_fire', st.p.x, st.p.z, 80, 1);
  }
  // The caster goes up in flame first.
  if (st.t < T2) beats(0, T1, 4, (i) => {
    fires(st.p.x, st.p.z, 1.6, 3, i, 2.2, 0.8);
    card({ tile: 'flame', x: st.p.x, y: ground(st.p.x, st.p.z), z: st.p.z, size: 2.6, tall: 2.4, life: 0.6, face: 'stand', hot: 0.9, color: EMBER });
  });
  dusk(0.55 * sm(seg(0.2, T2)) * (1 - fade), '#1a0602');
  if (during(T1, T5 + 1.2)) {
    const jaw = st.t < T2 ? sm(seg(T2 - 0.25, T2)) : st.t < T3 ? 0.6 + 0.15 * Math.sin(st.t * 9) : st.t < T4 ? 0.25 : 1 - seg(T4, T4 + 0.5) * 0.8;
    propTo(0, 'beast', bx, by - 3 * (1 - rise), bz, x, y, z, size, clamp01(rise * 1.4) * (1 - fade), EMBER).h = jaw;
    // Flame licking up it all the while.
    // (Along its shoulders, back and arms, small: enough to burn, not so much as to hide it.)
    beats(T1, T5 + 0.6, 10, (i) => {
      const a = rnd(i, 21) * TAU;
      const d = size * (0.22 + 0.12 * rnd(i, 22));
      card({ book: 'fire', x: bx + Math.sin(a) * d, y: by + size * (0.2 + 0.45 * rnd(i, 23)), z: bz + Math.cos(a) * d, size: size * 0.2, life: 0.6, hot: 0.6, color: EMBER, alpha: 0.6 * (1 - fade) });
    }, 0.5);
    glow(bx, by + size * 0.6, bz, 10 * (1 - fade), size * 2, EMBER);
  }
  if (on(T1)) {
    ringOut(bx, bz, 2, 16, 0.6, { color: EMBER, hot: 1 });
    sparks(bx, by + 1, bz, 40, 10, { life: 1.1, size: 0.4, color: EMBER_CORE, fadeTo: EMBER, gravity: -2, drag: 1 });
    sound('rumble', bx, bz, 120, 1);
  }
  // The roar: a ring of heat off it, and the ground shakes.
  if (on(T2)) {
    card({ tile: 'ripples', x: mx, y: my, z: mz, size: 4, grow: 6, life: 0.5, face: 'yaw', yaw: c.yaw, hot: 0.8, color: EMBER });
    ringOut(bx, bz, 3, 30, 0.7, { tile: 'puffRing', smoke: true, color: '#3a2014', alpha: 0.6 });
    wham(0.9 * felt(bx, bz));
    lines(0.6);
    sound('boom', bx, bz, 120, 1);
    sound('explosion', bx, bz, 120, 0.5);
  }
  // The heart: fire and black drawn into the open jaws, round and round, then crushed small.
  if (during(T2, T4)) {
    const k = st.t < T3 ? easeOut(seg(T2, T3)) : 1 - 0.7 * seg(T3, T4);
    prop(1, 'void', mx, my, mz, 0.4 + 1.5 * k, 1, EMBER);
    prop(2, 'orb', mx, my, mz, 0.3 + 0.9 * k, 0.8, EMBER);
    beats(T2, T3, 8, (i) => {
      const a = rnd(i, 31) * TAU;
      const d = 6 + rnd(i, 32) * 6;
      card({ tile: 'glint', x: mx + Math.sin(a) * d, y: my + (rnd(i, 33) - 0.3) * d, z: mz + Math.cos(a) * d, size: 1.2, grow: 0.3, life: 0.35, hot: 1, color: i % 2 ? EMBER_CORE : '#2a0a04', vx: -Math.sin(a) * d / 0.35, vz: -Math.cos(a) * d / 0.35 });
    });
    if (st.t < T3) motes(mx, mz, 6, 2, Math.floor(st.t * 10), EMBER, 6);
  }
  if (on(T3)) {
    card({ tile: 'flare', x: mx, y: my, z: mz, size: 8, grow: 0.4, life: 0.25, hot: 1, color: EMBER_CORE });
    shake(0.4);
    sound('charge', mx, mz, 90, 1);
  }
  // Spat: the heart flies to where it was thrown.
  if (during(T4, T5)) {
    const k = easeIn(seg(T4, T5));
    const hx = lerp(mx, x, k);
    const hy = lerp(my, y + 1, k) + Math.sin(k * Math.PI) * 2;
    const hz = lerp(mz, z, k);
    prop(1, 'void', hx, hy, hz, 1.6, 1, EMBER);
    propTo(3, 'comet', hx, hy, hz, x, y, z, 2.2, 1, EMBER);
  }
  if (on(T4)) {
    kick(2);
    streak(mx, my, mz, x, y + 1, z, 1.2, 0.35, EMBER_CORE);
    lines(0.8);
    sound('cast_fire', mx, mz, 100, 1);
  }
  // A dome of fire.
  if (during(T5, T5 + 1.6)) {
    const k = easeOut(seg(T5, T5 + 0.5));
    prop(4, 'dome', x, y, z, r * 1.3 * k, 1 - seg(T5 + 0.8, T5 + 1.6), EMBER);
  }
  if (on(T5)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.85, 2.2);
    st.kit.stop(0.12);
    crater(x, z, r * 0.6);
    frame(0.08, '#ffffff');
    flash(0.8 * k);
    wham(1.6 * k);
    card({ tile: 'flare', x, y: y + 3, z, size: r * 4, grow: 1.4, life: 0.4, hot: 1, color: EMBER_CORE });
    card({ book: 'boom', x, y: y + r * 0.35, z, size: r * 1.6, life: 1.3, hot: 0.6, color: EMBER });
    fires(x, z, r * 0.8, 14, 5, 3.4, 2.2);
    for (let i = 0; i < 3; i++) sparks(x, y + 2, z, 50, 16 + i * 8, { life: 1.4, size: 0.5 - i * 0.1, color: i ? EMBER : '#ffffff', fadeTo: '#3a1206', gravity: 10, drag: 0.5, spread: r * 0.3 });
    ringOut(x, z, 4, r * 4.5, 0.7, { hot: 1, color: EMBER });
    ringOut(x, z, 3, r * 3.5, 1.1, { tile: 'puffRing', smoke: true, delay: 0.1, color: '#3a2014', alpha: 0.75 });
    smoke(x, y + 3, z, r * 1.1, 10, 3.2, 7, '#2e1a12');
    light(x, y + 4, z, 18, r * 6, 1.3, EMBER);
    sound('explosion', x, z, 140, 1);
    sound('finisher', x, z, 140, 1);
  }
  // It burns on a little.
  beats(T5 + 0.3, T5 + 1.5, 4, () => st.kit.blast(x, y + 0.5, z, r * 0.6, pw() * 0.04, 0, true));
});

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

// ---------------------------------------------------------------------------------------------------------------------
// Hundredfold Palms (arcane).

defineAct('hundredpalms', 3.0, () => {
  const c = st.c;
  follow(0.25);
  const r = c.rad || 8;
  const T1 = 0.25; // in
  const T2 = 1.55; // the double palm
  const T3 = 1.9; // the spin
  const u = mark();
  if (on(0)) {
    casting(1.1, 'heptagram');
    floor('sigil', st.p.x, st.p.z, 5, 1.8, { spin: 1.2, hot: 0.7, alpha: 0.8 });
    sound('shimmer', st.p.x, st.p.z, 70, 1);
  }
  if (on(T1) && u) {
    st.kit.leap(u.x - Math.sin(c.yaw) * 1.4, u.z - Math.cos(c.yaw) * 1.4);
    sound('blink', st.p.x, st.p.z, 60, 1);
  }
  // The strikes: 2, 4, 8, 16, 32 to a beat, each a palm of light on the mark and a ring off it.
  const counts = [2, 4, 8, 16, 32];
  counts.forEach((n, j) => {
    const a = T1 + 0.1 + j * 0.24;
    beats(a, a + 0.22, Math.min(n, 8), (i) => {
      const v = mark();
      const hx = v ? v.x : c.ax;
      const hz = v ? v.z : c.az;
      const hy = v ? chest(v) : c.ay + 1.2;
      const side = (rnd(i, j + 60) - 0.5) * 1.2;
      const ox = Math.cos(c.yaw) * side;
      const oz = -Math.sin(c.yaw) * side;
      const py = hy + (rnd(i, j + 61) - 0.5) * 1.1;
      // (Big enough to read from behind the caster: a ring off each palm, a burst where it lands, the arm a streak.)
      card({ tile: 'ripples', x: hx + ox - Math.sin(c.yaw) * 0.5, y: py, z: hz + oz - Math.cos(c.yaw) * 0.5, size: 1.6, grow: 2.4, life: 0.22, face: 'yaw', yaw: c.yaw, hot: 1 });
      card({ tile: 'impact', x: hx + ox, y: py, z: hz + oz, size: 2.6, grow: 1.5, life: 0.14, hot: 1, rot: rnd(i, j) * TAU });
      card({ tile: 'glint', x: hx + ox, y: py, z: hz + oz, size: 1.8, grow: 0.5, life: 0.12, hot: 1, color: c.core });
      streak(st.p.x + ox * 0.5, py, st.p.z + oz * 0.5, hx + ox, py, hz + oz, 0.45, 0.12, c.color);
      if (v) {
        st.kit.hurt(v, (pw() * 0.45) / 40, true);
        st.kit.stun(v, 0.5);
      }
      if (i % 2 === 0) sound('hit', hx, hz, 60, 0.5);
    });
    if (on(a)) {
      const v = mark();
      if (v) card({ tile: 'compass', x: v.x, y: v.y + 0.1, z: v.z, size: 2 + j * 0.6, grow: 1.3, life: 0.25, face: 'ground', hot: 0.8, spin: 4 });
      lines(0.2 + j * 0.08);
      shake(0.1 + j * 0.05);
    }
  });
  // The double palm: they're sent flying.
  if (on(T2)) {
    const v = mark();
    const hx = v ? v.x : c.ax;
    const hz = v ? v.z : c.az;
    const hy = v ? chest(v) : c.ay + 1.2;
    if (v) {
      st.kit.hurt(v, pw() * 0.25, true);
      st.kit.shove(v, st.p.x, st.p.z, 14);
    }
    card({ tile: 'ripples', x: hx, y: hy, z: hz, size: 2, grow: 4, life: 0.35, face: 'yaw', yaw: c.yaw, hot: 1 });
    card({ tile: 'flare', x: hx, y: hy, z: hz, size: 6, grow: 1.3, life: 0.2, hot: 1, color: c.core });
    frame(0.05, '#ffffff');
    wham(1);
    sound('slam', hx, hz, 90, 1);
  }
  // The spin: a dome of force turning round the caster, throwing back everyone near.
  if (during(T3, T3 + 0.9)) {
    const k = easeOut(seg(T3, T3 + 0.25));
    const px = st.p.x;
    const pz = st.p.z;
    const py = st.p.y;
    prop(0, 'dome', px, py, pz, r * 0.9 * k, 1 - seg(T3 + 0.5, T3 + 0.9));
    beats(T3, T3 + 0.7, 7, (i) => card({ tile: 'swirl', x: px, y: py + 0.6 + (i % 3) * 0.8, z: pz, size: r * 1.7, grow: 1.1, life: 0.25, face: 'ground', rot: i, spin: -22, hot: 0.9 }));
    floor('swirl', px, pz, r * 2.2, 0.1, { rot: -st.t * 14, alpha: 0.7, hot: 0.5 });
  }
  if (on(T3)) {
    const kk = felt(st.p.x, st.p.z);
    st.kit.blast(st.p.x, st.p.y + 0.5, st.p.z, r, pw() * 0.3, 2);
    ringOut(st.p.x, st.p.z, 2, r * 3, 0.5, { hot: 1 });
    ringOut(st.p.x, st.p.z, 2, r * 2.5, 0.9, { tile: 'puffRing', smoke: true, color: '#8a7a64', alpha: 0.6 });
    wham(0.9 * kk);
    sound('cast_wind', st.p.x, st.p.z, 90, 1);
    sound('explosion', st.p.x, st.p.z, 90, 0.5);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Tidewyrm (frost, in water's blue).

const WATER = '#2fa8ff';
const WATER_CORE = '#e8f8ff';

defineAct('tidewyrm', 4.2, () => {
  const c = st.c;
  c.color = WATER;
  c.core = WATER_CORE;
  follow(1.9);
  const r = c.rad || 15;
  const T1 = 0.9; // the water stands up
  const T2 = 1.3; // the dragon climbs out of it
  const T3 = 1.9; // at the top
  const T4 = 2.6; // down on them
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  // The pool: before the caster, off to one side so the camera behind them sees it.
  const px = c.px + Math.sin(c.yaw) * 4 + Math.cos(c.yaw) * 3;
  const pz = c.pz + Math.cos(c.yaw) * 4 - Math.sin(c.yaw) * 3;
  const py = ground(px, pz);
  if (on(0)) {
    casting(1.3, 'compass');
    sound('cast_ice', st.p.x, st.p.z, 70, 1);
  }
  if (during(0, T4)) {
    const k = easeOut(seg(0, T1));
    floor('swirl', px, pz, 2 + 7 * k, 0.1, { rot: -st.t * 6, hot: 0.6, alpha: 0.85, color: WATER });
    floor('ripples', px, pz, 3 + 8 * k, 0.1, { rot: st.t * 2, hot: 0.4, alpha: 0.6, color: WATER_CORE });
  }
  beats(0.1, T1, 6, (i) => sparks(px, py + 0.3, pz, 10, 4, { life: 0.8, size: 0.3, color: WATER_CORE, fadeTo: WATER, gravity: 9, drag: 0.6, spread: 2 + i * 0.6 }));
  // The column.
  if (during(T1 - 0.2, T3 + 0.3)) {
    const k = easeOut(seg(T1 - 0.2, T1 + 0.3)) * (1 - seg(T3, T3 + 0.3));
    prop(0, 'twister', px, py, pz, 3.2, k, WATER).h = 11 * k;
  }
  if (on(T1)) sound('rumble', px, pz, 90, 0.8);
  // The dragon: its head up out of the column to the top, then over and down on them; its tail follows it in.
  if (during(T2, T4 + 0.5)) {
    const up = easeOut(seg(T2, T3));
    const down = easeIn(seg(T3, T4));
    const ax = px + Math.sin(c.yaw) * 3;
    const az = pz + Math.cos(c.yaw) * 3;
    const ay = py + 15;
    const hx = lerp(lerp(px, ax, up), x, down);
    const hy = lerp(lerp(py + 1, ay, up), y + 0.5, down);
    const hz = lerp(lerp(pz, az, up), z, down);
    const tail = seg(T4 - 0.2, T4 + 0.5);
    propTo(1, 'serpent', lerp(px, x, tail), lerp(py, y, tail), lerp(pz, z, tail), hx, hy, hz, 1.3, 1 - seg(T4 + 0.2, T4 + 0.5), WATER).h = 4 + 5 * (1 - down);
    sparks(hx, hy, hz, 3, 3, { life: 0.6, size: 0.3, color: WATER_CORE, fadeTo: WATER, gravity: 8, drag: 0.8 });
    glow(hx, hy, hz, 8, 16, WATER);
  }
  if (on(T2)) {
    card({ tile: 'puffRing', x: px, y: py + 11, z: pz, size: 4, grow: 3, life: 0.6, face: 'ground', smoke: true, color: '#d8f0ff', alpha: 0.7 });
    sound('dive', px, pz, 100, 1);
  }
  if (on(T3)) lines(0.6);
  // The crash: water thrown up and out every way, and the ground left flooded.
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.8, 2);
    st.kit.stop(0.1);
    crater(x, z, r * 0.45);
    frame(0.06, '#ffffff');
    flash(0.6 * k);
    wham(1.5 * k);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      card({ tile: 'puff', x: x + Math.sin(a) * 3, y: y + 1.5, z: z + Math.cos(a) * 3, size: 8, grow: 1.7, life: 1.4, delay: i * 0.02, color: '#e0f4ff', alpha: 0.85, smoke: true, vx: Math.sin(a) * 7, vz: Math.cos(a) * 7, vy: 4 });
    }
    card({ tile: 'jet', x, y, z, size: 8, tall: 3, life: 0.8, face: 'stand', hot: 0.8 });
    for (let i = 0; i < 3; i++) sparks(x, y + 1, z, 50, 12 + i * 6, { life: 1.4, size: 0.4 - i * 0.08, color: WATER_CORE, fadeTo: WATER, gravity: 16, drag: 0.4, spread: 2 });
    ringOut(x, z, 3, r * 3.5, 0.7, { hot: 1, color: WATER });
    ringOut(x, z, 3, r * 3, 1.1, { tile: 'puffRing', smoke: true, delay: 0.08, color: '#d8f0ff', alpha: 0.7 });
    floor('ripples', x, z, r * 1.8, 2.2, { hot: 0.5, alpha: 0.8, grow: 1.2, color: WATER });
    light(x, y + 3, z, 12, r * 5, 1, WATER);
    sound('explosion', x, z, 120, 1);
    sound('finisher', x, z, 120, 0.8);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Black Pyre (shadow).

const PYRE = '#a64dff';
const PYRE_CORE = '#f0dcff';
const PYRE_BLACK = '#1a0428';

defineAct('blackpyre', 3.8, () => {
  const c = st.c;
  c.color = PYRE;
  c.core = PYRE_CORE;
  follow(1.0);
  const r = c.rad || 14;
  const T1 = 0.35; // it catches
  const T2 = 1.0; // drawn up into a prism
  const T3 = 1.75; // blades of it out across the ground
  const T4 = 2.5; // it shatters
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const N = 8;
  if (on(0)) {
    casting(1.2, 'heptagram');
    card({ tile: 'glint', x: st.p.x + Math.sin(c.yaw) * 0.3, y: st.p.y + 1.9, z: st.p.z + Math.cos(c.yaw) * 0.3, size: 1.6, grow: 0.4, life: 0.4, hot: 1, color: '#ff3040', spin: 6 });
    sound('cast_dark', st.p.x, st.p.z, 70, 1);
  }
  dusk(0.7 * sm(seg(0, T2)) * (1 - seg(T4 + 0.3, T4 + 1)), '#0c0014');
  // Black flame on them: dark smoke rising, violet at its edges.
  if (during(T1, T4)) beats(T1, T4, 10, (i) => {
    const a = rnd(i, 131) * TAU;
    const d = rnd(i, 132) * 2.5;
    card({ book: 'fire', x: x + Math.sin(a) * d, y: y + 1.2, z: z + Math.cos(a) * d, size: 3.2, life: 0.7, hot: 0.5, color: PYRE, alpha: 0.8 });
    card({ tile: 'smoke', x: x + Math.sin(a) * d, y: y + 1.5, z: z + Math.cos(a) * d, size: 3, grow: 1.8, life: 1, color: PYRE_BLACK, alpha: 0.75, smoke: true, vy: 3 });
  });
  if (on(T1)) {
    sound('cast_fire', x, z, 90, 0.8);
    for (const u of st.kit.foes(x, z, r * 0.4)) st.kit.hurt(u, pw() * 0.08, false);
  }
  // The prism: crystal standing up round them, leaning in, and a great one in the middle.
  if (during(T2, T4)) {
    const k = easeOut(seg(T2, T2 + 0.4));
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      const sx = x + Math.sin(a) * 2.6;
      const sz = z + Math.cos(a) * 2.6;
      const sp = propTo(i, 'spire', sx, ground(sx, sz), sz, x, y, z, 1.1, 0.9, PYRE);
      sp.h = (7 + (i % 3)) * k;
    }
    prop(N, 'spire', x, y, z, 2, 0.6, PYRE).h = 11 * k;
    if (st.t < T3) for (const u of st.kit.foes(x, z, r * 0.6)) {
      st.kit.pull(u, x, z, 0.08);
      st.kit.stun(u, 0.3);
    }
    glow(x, y + 4, z, 8 * k, 20, PYRE);
  }
  if (on(T2)) {
    sound('appear', x, z, 90, 1);
    shake(0.4);
  }
  // Blades of black fire out across the ground, crystal behind each, six ways.
  beats(T3, T4 - 0.1, 6, (i) => {
    const a = (i / 6) * TAU + 0.4;
    for (let j = 0; j < 3; j++) {
      const d = 4 + j * 3;
      const sx = x + Math.sin(a) * d;
      const sz = z + Math.cos(a) * d;
      card({ tile: 'crescent', x: sx, y: ground(sx, sz) + 0.4, z: sz, size: 5, stretch: 1.6, grow: 1.2, life: 0.35, delay: j * 0.05, face: 'ground', rot: a + Math.PI / 2, hot: 1, color: PYRE });
      card({ tile: 'smoke', x: sx, y: ground(sx, sz) + 1, z: sz, size: 3, grow: 2, life: 0.9, delay: j * 0.05, color: PYRE_BLACK, alpha: 0.7, smoke: true, vy: 2 });
    }
    const ex = x + Math.sin(a) * 9;
    const ez = z + Math.cos(a) * 9;
    if (i < 7) propTo(N + 1 + (i % 6), 'spire', ex, ground(ex, ez), ez, ex + Math.sin(a), ground(ex, ez), ez + Math.cos(a), 1.3, 0.9, PYRE).h = 5;
    st.kit.sweep(x, z, a, r, 0.5, pw() * 0.05);
    shake(0.25);
    sound('swing_heavy', x, z, 90, 0.6);
  });
  if (during(T3 + 0.5, T4)) for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4;
    const ex = x + Math.sin(a) * 9;
    const ez = z + Math.cos(a) * 9;
    propTo(N + 1 + i, 'spire', ex, ground(ex, ez), ez, ex + Math.sin(a), ground(ex, ez), ez + Math.cos(a), 1.3, 0.9, PYRE).h = 5;
  }
  // It shatters.
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.62, 1.8);
    st.kit.stop(0.1);
    crater(x, z, r * 0.5);
    frame(0.07, '#000000');
    flash(0.5 * k);
    wham(1.5 * k);
    card({ tile: 'flare', x, y: y + 4, z, size: r * 3.5, grow: 1.4, life: 0.4, hot: 1, color: PYRE_CORE });
    card({ tile: 'impact', x, y: y + 4, z, size: r * 2, grow: 1.6, life: 0.45, hot: 1, color: PYRE });
    for (let i = 0; i < 3; i++) sparks(x, y + 4, z, 40, 12 + i * 6, { life: 1.2, size: 0.45 - i * 0.1, color: i ? PYRE : '#ffffff', fadeTo: PYRE_BLACK, gravity: 12, drag: 0.6, spread: 3 });
    ringOut(x, z, 3, r * 4, 0.7, { hot: 1, color: PYRE });
    ringOut(x, z, 3, r * 3.2, 1.1, { tile: 'puffRing', smoke: true, delay: 0.08, color: PYRE_BLACK, alpha: 0.8 });
    smoke(x, y + 2, z, r, 10, 3, 17, PYRE_BLACK);
    light(x, y + 4, z, 14, r * 6, 1, PYRE);
    sound('explosion', x, z, 120, 1);
    sound('finisher', x, z, 120, 1);
  }
  // And burns on where it stood.
  beats(T4 + 0.2, T4 + 1.2, 4, (i) => {
    st.kit.blast(x, y + 0.5, z, r * 0.5, pw() * 0.03, 0, true);
    card({ book: 'fire', x: x + (rnd(i, 141) - 0.5) * 6, y: y + 1, z: z + (rnd(i, 142) - 0.5) * 6, size: 3, life: 0.8, hot: 0.5, color: PYRE, alpha: 0.7 });
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Gravemoon (earth).

const MOONLIGHT = '#ffb050';

defineAct('gravemoon', 4.6, () => {
  const c = st.c;
  c.color = MOONLIGHT;
  follow(0.6);
  const r = c.rad || 16;
  const T1 = 0.6; // the core stops in the sky
  const T2 = 2.4; // the moon is whole
  const T3 = 2.9; // it falls
  const T4 = 3.35; // and lands
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const SKY = 11;
  const R = 6;
  if (on(0)) {
    casting(1.3, 'heptagram');
    kick(1.4);
    sound('cast_dark', st.p.x, st.p.z, 70, 1);
  }
  // The core: out of the hand and up into the sky over them.
  if (st.t < T1) {
    const h = hand();
    const k = easeOut(seg(0, T1));
    prop(0, 'void', lerp(h.x, x, k), lerp(h.y, y + SKY, k), lerp(h.z, z, k), 0.8, 1, MOONLIGHT);
  }
  const fall = easeIn(seg(T3, T4));
  const my = lerp(y + SKY, y + R * 0.6, fall);
  if (during(T1, T4)) {
    const k = seg(T1, T2);
    prop(1, 'planet', x, my, z, R, 1, MOONLIGHT).h = k;
    st.c.props[1].ty = y;
    if (st.t < T2) prop(0, 'void', x, my, z, 0.8 + 1.6 * k, 1 - seg(T2 - 0.4, T2), MOONLIGHT);
    // The ground torn up toward it: stones and dust rising.
    if (st.t < T2) {
      motes(x, z, r * 0.8, 2, Math.floor(st.t * 20), '#c8a070', 9);
      for (const u of st.kit.foes(x, z, r)) {
        st.kit.pull(u, x, z, 0.05);
        st.kit.stun(u, 0.3);
      }
    }
    glow(x, my, z, 6 + 6 * k, 24, MOONLIGHT);
  }
  if (on(T1)) {
    ringOut(x, z, 2, r * 2.2, 0.8, { tile: 'puffRing', smoke: true, color: '#8a7058', alpha: 0.7 });
    sound('portal_open', x, z, 120, 0.8);
    sound('rumble', x, z, 120, 1);
  }
  beats(T1, T2, 6, (i) => {
    const a = rnd(i, 151) * TAU;
    const d = rnd(i, 152) * r * 0.7;
    floor('crackle', x + Math.sin(a) * d, z + Math.cos(a) * d, 5, 1.6, { rot: a, hot: 0.8, color: MOONLIGHT });
    card({ tile: 'smoke', x: x + Math.sin(a) * d, y: y + 0.6, z: z + Math.cos(a) * d, size: 3, grow: 2, life: 1.4, color: '#8a7058', alpha: 0.6, smoke: true, vy: 5 });
    // (Those under it are shaken as the ground is torn up; not thrown, or they'd be clear of it when it lands.)
    if (i === 1) st.kit.blast(x, y + 0.5, z, r * 0.7, pw() * 0.1, 0, true);
    shake(0.15 + i * 0.04);
  });
  if (on(T3)) {
    lines(0.8);
    sound('dive', x, z, 120, 1);
  }
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.75, 2.4);
    st.kit.stop(0.14);
    crater(x, z, r * 0.65);
    frame(0.08, '#ffffff');
    flash(0.6 * k);
    wham(1.7 * k);
    card({ book: 'boom', x, y: y + r * 0.3, z, size: r * 1.5, life: 1.2, hot: 0.5, color: MOONLIGHT });
    for (let i = 0; i < 3; i++) sparks(x, y + 2, z, 50, 14 + i * 7, { life: 1.6, size: 0.6 - i * 0.12, color: '#8a7058', fadeTo: '#3a2a1a', gravity: 14, drag: 0.4, glow: false, spread: 3 });
    ringOut(x, z, 4, r * 4.5, 0.8, { hot: 0.9, color: MOONLIGHT });
    ringOut(x, z, 3, r * 3.8, 1.3, { tile: 'puffRing', smoke: true, delay: 0.1, color: '#8a7058', alpha: 0.8 });
    smoke(x, y + 3, z, r * 1.1, 10, 3.4, 19, '#6e5e4c');
    light(x, y + 4, z, 14, r * 6, 1.2, MOONLIGHT);
    sound('explosion', x, z, 140, 1);
    sound('slam', x, z, 140, 1);
  }
  if (during(T4, T4 + 0.6)) prop(1, 'planet', x, my - seg(T4, T4 + 0.6) * R, z, R, 1 - seg(T4, T4 + 0.6), MOONLIGHT).h = 1;
});

// ---------------------------------------------------------------------------------------------------------------------
// Skyfang Drake (storm).

defineAct('stormdrake', 4.4, () => {
  const c = st.c;
  c.color = STORM_BLUE;
  c.core = '#ffffff';
  follow(2.2);
  const r = c.rad || 16;
  const T1 = 0.8; // the ball swells
  const T2 = 1.8; // it unwinds into a dragon
  const T3 = 2.35; // the dive
  const T4 = 2.75; // it lands
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  const sx = x;
  const sz = z;
  const sy = y + 13;
  if (on(0)) {
    casting(1.3, 'compass');
    sound('cast_lightning', st.p.x, st.p.z, 70, 1);
  }
  dusk(0.75 * sm(seg(0, T1)) * (1 - seg(T4 + 0.4, T4 + 1.2)), '#040a18');
  if (during(0, T4 + 0.6)) prop(0, 'cloud', sx, sy + 5, sz, 14 * easeOut(seg(0, 0.6)), 1 - seg(T4, T4 + 0.6));
  // The ball: wound up in the sky, lashing the ground.
  const ballK = easeOut(seg(0.2, T2)) * (1 - seg(T2, T3));
  if (ballK > 0.01) {
    prop(1, 'orb', sx, sy, sz, 0.8 + 3 * ballK, 1, STORM_BLUE);
    if (Math.floor(st.t * 18) % 2 === 0) jolt(sx + (rnd(Math.floor(st.t * 18), 1) - 0.5) * 4, sy + (rnd(Math.floor(st.t * 18), 2) - 0.5) * 4, sz, 1.4, Math.floor(st.t * 18));
    glow(sx, sy, sz, 8 + 8 * ballK, 24, STORM_BLUE);
  }
  beats(T1, T2, 6, (i) => {
    const foes = st.kit.foes(x, z, r);
    const u = foes[i % Math.max(1, foes.length)];
    const a = rnd(i, 161) * TAU;
    const tx = u ? u.x : x + Math.sin(a) * 5;
    const tz = u ? u.z : z + Math.cos(a) * 5;
    bolt(sx, sy, sz, tx, ground(tx, tz), tz, 0.5, 0.3, '#ffffff');
    jolt(tx, ground(tx, tz) + 0.5, tz, 1.2, i);
    if (u) {
      st.kit.hurt(u, pw() * 0.05, false);
      st.kit.stun(u, 0.8);
    }
    sound('thunder', tx, tz, 100, 0.6);
  });
  // The dragon: out of the ball, once round it, and down.
  if (during(T2, T4 + 0.4)) {
    const k = seg(T2, T3);
    const dive = easeIn(seg(T3, T4));
    const a = c.yaw + k * TAU * 0.9;
    const cx = sx + Math.sin(a) * 6 * (1 - dive);
    const cz = sz + Math.cos(a) * 6 * (1 - dive);
    const hx = lerp(cx, x, dive);
    const hy = lerp(sy - 1 + 2 * Math.sin(k * Math.PI), y + 0.5, dive);
    const hz = lerp(cz, z, dive);
    const tail = seg(T4 - 0.15, T4 + 0.4);
    propTo(2, 'serpent', lerp(sx, x, tail), lerp(sy, y, tail), lerp(sz, z, tail), hx, hy, hz, 1.2, 1 - seg(T4 + 0.1, T4 + 0.4), STORM_BLUE).h = 3 * (1 - dive);
    if (Math.floor(st.t * 24) % 3 === 0) jolt(hx, hy, hz, 1, Math.floor(st.t * 24));
  }
  if (on(T2)) {
    sound('boom', sx, sz, 120, 0.8);
    lines(0.5);
  }
  if (on(T3)) sound('dive', x, z, 120, 1);
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.72, 2);
    st.kit.stop(0.12);
    crater(x, z, r * 0.5);
    frame(0.08, '#ffffff');
    flash(0.9 * k);
    wham(1.6 * k);
    prop(3, 'dome', x, y, z, r * 1.1, 1, BOLT_BLUE);
    card({ tile: 'flare', x, y: y + 3, z, size: r * 4, grow: 1.3, life: 0.45, hot: 1, color: '#ffffff', hold: 0.35 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      strike(x + Math.sin(a) * r * 0.7, y, z + Math.cos(a) * r * 0.7, 26, 1.1, 0.6, i + 40);
    }
    strike(x, y, z, 30, 2, 0.5, 47);
    ringOut(x, z, 3, r * 4, 0.6, { hot: 1, color: STORM_BLUE });
    floor('crackle', x, z, r * 1.8, 1.4, { hot: 1, color: STORM_BLUE });
    sparks(x, y + 2, z, 60, 18, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: STORM_BLUE, gravity: 6, drag: 0.8 });
    light(x, y + 5, z, 18, r * 6, 1, STORM_BLUE);
    sound('thunder', x, z, 140, 1);
    sound('finisher', x, z, 140, 1);
  }
  if (during(T4 + 0.05, T4 + 1)) prop(3, 'dome', x, y, z, r * (1.1 + 0.3 * seg(T4, T4 + 1)), 1 - seg(T4 + 0.25, T4 + 1), BOLT_BLUE);
});

// ---------------------------------------------------------------------------------------------------------------------
// Abyss Orbs (storm: black orbs and blue lightning).

defineAct('abyssorbs', 3.6, () => {
  const c = st.c;
  c.color = STORM_BLUE;
  c.core = '#ffffff';
  follow(1.9);
  const r = c.rad || 10;
  const N = 6;
  const T1 = 0.5; // the first is thrown
  const T2 = 1.4; // the cut
  const T3 = 1.75; // they fall into one another
  const T4 = 2.45; // implosion
  const x = c.ax;
  const z = c.az;
  const y = c.ay;
  if (on(0)) {
    casting(1.1, 'heptagram');
    sound('cast_dark', st.p.x, st.p.z, 70, 1);
  }
  // Each orb: in its place behind the caster's shoulders, then thrown at them, then drawn in to the middle.
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI - Math.PI / 2;
    const ox = st.p.x - Math.sin(c.yaw) * 0.8 + Math.cos(c.yaw) * Math.sin(a) * 1.8;
    const oz = st.p.z - Math.cos(c.yaw) * 0.8 - Math.sin(c.yaw) * Math.sin(a) * 1.8;
    const oy = st.p.y + 1.6 + Math.cos(a) * 1.2;
    const t0 = T1 + i * 0.08;
    const land = t0 + 0.25;
    const ang = rnd(i, 171) * TAU;
    const lx = x + Math.sin(ang) * (1.5 + rnd(i, 172) * 3);
    const lz = z + Math.cos(ang) * (1.5 + rnd(i, 172) * 3);
    const ly = ground(lx, lz) + 0.8;
    let px = ox;
    let py = oy;
    let pz = oz;
    if (st.t >= t0) {
      const k = easeIn(seg(t0, land));
      px = lerp(ox, lx, k);
      py = lerp(oy, ly, k) + Math.sin(k * Math.PI) * 1.5;
      pz = lerp(oz, lz, k);
    }
    if (st.t >= T3) {
      const k = easeIn(seg(T3, T4));
      px = lerp(lx, x, k);
      py = lerp(ly, y + 2.5, k);
      pz = lerp(lz, z, k);
    }
    if (st.t < T4) prop(i, 'void', px, py, pz, 0.55, 1, STORM_BLUE);
    if (on(land)) {
      st.kit.blast(lx, ly, lz, 3, pw() * 0.05, 0.6);
      card({ tile: 'thickRing', x: lx, y: ly, z: lz, size: 1, grow: 4, life: 0.3, hot: 0.8, color: '#3a2a5a' });
      sound('hit_spell', lx, lz, 70, 0.6);
    }
  }
  // The cut: a line of blue lightning laid across all of them.
  if (on(T2)) {
    const across = c.yaw + Math.PI / 2;
    const L = r * 1.1;
    const ex = Math.sin(across) * L;
    const ez = Math.cos(across) * L;
    for (let k = 0; k < 3; k++) bolt(x - ex, y + 1.2 + k * 0.2, z - ez, x + ex, y + 1.4 + k * 0.2, z + ez, 0.5 - k * 0.12, 0.4, k ? '#ffffff' : STORM_BLUE);
    streak(x - ex, y + 1.3, z - ez, x + ex, y + 1.3, z + ez, 0.8, 0.3, BOLT_BLUE);
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.hurt(u, pw() * 0.2, false);
      st.kit.stun(u, 1);
    }
    frame(0.05, '#000000');
    lines(0.8);
    shake(0.5);
    sound('thunder', x, z, 100, 1);
  }
  // One orb: swelling, everything drawn into it, lightning round it.
  if (during(T3 + 0.3, T4)) {
    const k = easeIn(seg(T3 + 0.3, T4));
    prop(N, 'void', x, y + 2.5, z, 0.8 + 2.6 * k, 1, STORM_BLUE);
    for (const u of st.kit.foes(x, z, r)) st.kit.pull(u, x, z, 0.1);
    if (Math.floor(st.t * 20) % 2 === 0) jolt(x + (rnd(Math.floor(st.t * 20), 5) - 0.5) * 5, y + 2.5 + (rnd(Math.floor(st.t * 20), 6) - 0.5) * 4, z, 1.1, Math.floor(st.t * 20));
  }
  if (on(T4)) {
    const k = felt(x, z);
    st.kit.blast(x, y + 0.5, z, r, pw() * 0.55, 1.6);
    st.kit.stop(0.1);
    crater(x, z, r * 0.5);
    frame(0.07, '#000000');
    flash(0.5 * k);
    wham(1.4 * k);
    card({ tile: 'flare', x, y: y + 2.5, z, size: r * 3, grow: 1.4, life: 0.35, hot: 1, color: BOLT_BLUE });
    card({ tile: 'impact', x, y: y + 2.5, z, size: r * 2, grow: 1.5, life: 0.4, hot: 1, color: '#3a2a5a' });
    floor('crackle', x, z, r * 1.6, 2.4, { hot: 1, color: '#ff4a2a', hold: 0.7 });
    floor('crackle', x, z, r * 1.1, 2.4, { hot: 1, rot: 1.3, color: '#ff8a3a', hold: 0.7 });
    ringOut(x, z, 3, r * 3.5, 0.6, { hot: 1, color: STORM_BLUE });
    smoke(x, y + 2, z, r * 0.9, 8, 2.6, 23, '#2a2438');
    sparks(x, y + 2.5, z, 50, 14, { life: 0.9, size: 0.3, color: '#ffffff', fadeTo: STORM_BLUE, gravity: 6, drag: 0.8 });
    light(x, y + 3, z, 14, r * 6, 1, STORM_BLUE);
    sound('explosion', x, z, 120, 1);
    sound('finisher', x, z, 120, 0.8);
  }
});
