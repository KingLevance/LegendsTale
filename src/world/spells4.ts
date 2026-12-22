/* The fourth book, and what happens where one element meets what another has left on a foe.

   The meetings (sim.ts decides when: see `meet`; these are what's seen of them, and what they do to those near):
   - melt: fire on ice. The ice goes to water, and whoever was in it is wet.
   - shatter: a heavy blow, or earth, on ice. It breaks, and the pieces fly.
   - conduct: lightning on the wet. It goes on to everyone wet round them.
   - firestorm: wind on something burning. A whirl of fire that drags in whoever is near.

   The spells:
   - Stone Rampart: a wall raised between you and them. It stops them and what they shoot, not what you do; and when its
     time is up it breaks loose and ploughs out over whoever is on the far side.
   - Dawn Sentinel: a knight of light comes down on a shaft of morning and fights beside you for a while. */
import type { Obstacle } from './arena';
import { beats, bolt, card, defineAct, during, easeIn, easeOut, ground, lerp, light, on, prop, propTo, punch, rnd, scorch, seg, shake, sm, sound, sparks, st } from './cutaway';
import type { Unit } from './sim';
import { casting, felt, fireburst, fires, floor, jolt, kick, motes, ringOut, shatter, smoke, STORM, wham } from './spells';

const TAU = Math.PI * 2;
const pw = () => st.c.pow ?? 0;
/** What a script keeps from one frame to the next that isn't a number (by its cast's own key; forgotten as it ends). */
const walls = new Map<number, Obstacle[]>();
const sworn = new Map<number, Unit>();

// ---------------------------------------------------------------------------------------------------------------------
// Where the elements meet.

defineAct('meet.melt', 0.6, () => {
  const c = st.c;
  if (!on(0)) return;
  const s = c.rad || 1;
  smoke(c.ax, c.ay + 0.8 * s, c.az, 2.2 * s, 5, 0.9, c.key, '#e8f4f8');
  sparks(c.ax, c.ay + 1.2 * s, c.az, 14, 4, { life: 0.7, size: 0.2, color: '#e8fbff', fadeTo: '#4aa8e0', gravity: 12 });
  floor('ripples', c.ax, c.az, 1.2 * s, 0.6, { grow: 2.6, color: '#8fd4f0', hot: 0.4 });
  sound('cast_ice', c.ax, c.az, 40, 0.5);
});

defineAct('meet.shatter', 0.9, () => {
  const c = st.c;
  const y = c.ay + 1.2;
  if (on(0)) {
    const k = felt(c.ax, c.az);
    const was = c.victims[0]?.u;
    // The pieces: to whoever stands near.
    for (const u of st.kit.foes(c.ax, c.az, c.rad ?? 4.5)) {
      if (u === was) continue;
      st.kit.hurt(u, pw(), false);
      u.slow = Math.max(u.slow, 2.5);
      jag(c.ax, y, c.az, u.x, u.y + u.def.scale, u.z);
    }
    shatter(c.ax, y, c.az, 2);
    card({ tile: 'spikes', x: c.ax, y, z: c.az, size: 3.4, grow: 1.9, life: 0.22, hot: 1, color: '#e8fbff', rot: rnd(1, c.key) * TAU });
    floor('debris', c.ax, c.az, 3, 0.9, { grow: 2.4, color: '#bfeaff', hot: 0.4 });
    ringOut(c.ax, c.az, 1.5, 9, 0.35, { color: '#cdf2ff' });
    light(c.ax, y, c.az, 7, 14, 0.3, '#9fe4ff');
    shake(0.5 * k);
    punch(0.35 * k);
    st.kit.stop(0.06);
    sound('hit_heavy', c.ax, c.az, 60, 1);
    sound('cast_ice', c.ax, c.az, 60, 1);
  }
  // Eight great splinters out along the ground, spinning.
  const t = seg(0, 0.55);
  if (t < 1) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + rnd(i, c.key);
    const d = 0.6 + 4.6 * easeOut(t) * (0.7 + 0.5 * rnd(i, c.key + 1));
    const h = 1.2 + Math.sin(Math.PI * t) * (0.8 + rnd(i, c.key + 2)) - 1.1 * t;
    const x = c.ax + Math.sin(a) * d;
    const z = c.az + Math.cos(a) * d;
    const pr = propTo(i, 'shard', x, c.ay + h, z, x + Math.sin(a), c.ay + h + 0.6 - 1.4 * t, z + Math.cos(a), 0.16 + 0.1 * rnd(i, c.key + 3), 1 - easeIn(t), '#cdf2ff');
    pr.h = 0.9 + 0.7 * rnd(i, c.key + 4);
  }
});
const jag = (x: number, y: number, z: number, x2: number, y2: number, z2: number) => {
  for (let i = 1; i < 5; i++) sparks(lerp(x, x2, i / 5), lerp(y, y2, i / 5), lerp(z, z2, i / 5), 3, 1.5, { life: 0.4, size: 0.2, color: '#ffffff', fadeTo: '#7fdcff' });
  card({ tile: 'impact', x: x2, y: y2, z: z2, size: 1.3, grow: 1.6, life: 0.22, hot: 1, color: '#e8fbff' });
};

defineAct('meet.conduct', 0.75, () => {
  const c = st.c;
  const from = c.victims[0];
  if (!from) return;
  const mid = (u: Unit) => u.y + u.def.scale * 1.1;
  if (on(0)) {
    sound('cast_lightning', c.ax, c.az, 70, 1);
    if (c.victims.length > 2) sound('thunder', c.ax, c.az, 70, 0.5);
    shake(0.4 * felt(c.ax, c.az));
  }
  beats(0, 0.42, 4, (i) => {
    c.victims.forEach((v, j) => {
      const u = v.u;
      if (j) bolt(from.u.x, mid(from.u), from.u.z, u.x, mid(u), u.z, 0.12, 0.13);
      if (i % 2 === 0) jolt(u.x, mid(u), u.z, 0.9, i * 7 + j);
      floor('arcs', u.x, u.z, 2.4, 0.28, { grow: 1.7, rot: rnd(i, j) * TAU, color: STORM, hot: 0.9 });
    });
  });
});

defineAct('meet.firestorm', 2.7, () => {
  const c = st.c;
  const x = c.ax;
  const z = c.az;
  const y = ground(x, z);
  const r = c.rad ?? 6;
  const T1 = 2.2;
  const k = easeOut(seg(0, 0.35)) * (1 - easeIn(seg(T1, 2.65)));
  if (on(0)) {
    sound('cast_fire', x, z, 80, 1);
    sound('cast_wind', x, z, 80, 1);
    fireburst(x, y + 0.6, z, 3, c.key);
    ringOut(x, z, 1.5, 13, 0.45, { color: '#ffb46a' });
    scorch(x, z, 2.6);
    wham(0.5 * felt(x, z));
  }
  prop(0, 'twister', x, y, z, 3.4 * k, 1, '#ff8a2a').h = 10.5 * k;
  prop(1, 'twister', x, y, z, 2 * k, 1, '#ffd070').h = 8 * k;
  prop(2, 'pillar', x, y, z, 1.5 * k, 0.8 * k, '#ff7a2a').h = 7.5 * k;
  light(x, y + 2.5, z, 7 * k, 22, 0.1, '#ff9a40');
  beats(0.1, T1, 9, (i) => {
    for (let j = 0; j < 5; j++) {
      const a = i * 1.9 + j * 1.7;
      const h = 0.3 + j * 1.7;
      const d = (1 + 0.32 * j) * 1.5;
      card({ book: 'fire', loop: 26, phase: i * 7 + j * 11, x: x + Math.sin(a) * d, y: y + h, z: z + Math.cos(a) * d, size: 2.6 + j * 0.7, tall: 1.3, life: 0.5, vy: 3, hot: 0.85, face: 'stand', color: '#ff9a4a' });
    }
    sparks(x, y + 1, z, 9, 7, { life: 1, size: 0.3, color: '#ffe0a0', fadeTo: '#d8301a', gravity: -9, drag: 1.4 }, true);
    if (i % 2 === 0) fires(x, z, r * 0.6, 4, i + c.key, 1.5, 0.7);
  });
  beats(0.15, T1, 5, () => {
    for (const u of st.kit.foes(x, z, r)) {
      st.kit.pull(u, x, z, 0.9);
      st.kit.hurt(u, pw() * 0.16, false);
    }
  });
  if (on(T1)) {
    for (const u of st.kit.blast(x, y + 0.5, z, r, pw() * 0.35, 1.2)) st.kit.stun(u, 0.4);
    fireburst(x, y + 1, z, 3.6, c.key + 5);
    ringOut(x, z, 2, 16, 0.45, { color: '#ffd29a' });
    shake(0.45 * felt(x, z));
    sound('explosion', x, z, 80, 0.7);
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Stone Rampart (earth).

const RAMPART = 12;
const STONES = 7;
const OFF = 5.6; // how far ahead of you
defineAct('rampart', RAMPART + 1.4, () => {
  const c = st.c;
  const fx = Math.sin(c.yaw);
  const fz = Math.cos(c.yaw);
  // (Bent a little round you at the ends.)
  const at = (i: number) => {
    const s = (i - (STONES - 1) / 2) * 1.75;
    const d = OFF - s * s * 0.045;
    return { x: c.px + fx * d + fz * s, z: c.pz + fz * d - fx * s, s };
  };
  const rise = (i: number) => 0.12 + Math.abs(i - (STONES - 1) / 2) * 0.06;
  const tall = (i: number) => 2.5 + 0.55 * rnd(i, c.key) + (i === 3 ? 0.35 : 0);
  let stones = walls.get(c.key);
  if (on(0)) {
    casting(1.3, 'heptagram');
    sound('rumble', c.px, c.pz, 60, 1);
    walls.set(c.key, (stones = []));
  }
  if (!stones) return;
  for (let i = 0; i < STONES; i++) {
    const p = at(i);
    const y = ground(p.x, p.z);
    if (on(rise(i))) {
      for (const u of st.kit.foes(p.x, p.z, 1.7)) {
        st.kit.hurt(u, pw() * 0.35, false);
        st.kit.launch(u, 7.5, 0, fx * 6, fz * 6);
      }
      stones[i] = st.kit.raise(p.x, p.z, 1.05, tall(i), pw() * 0.8);
      sparks(p.x, y + 0.4, p.z, 14, 9, { life: 1, size: 0.32, color: '#a07a50', fadeTo: '#3a2a1c', gravity: 18, drag: 0.5, glow: false });
      smoke(p.x, y + 0.4, p.z, 2.4, 3, 1.1, i * 9, '#7a6650');
      floor('crackle', p.x, p.z, 3.4, 1.6, { grow: 1.2, color: c.color, alpha: 0.8 });
      sound('slam', p.x, p.z, 50, 0.6);
      shake(0.22);
    }
    const o = stones[i];
    if (!o) continue;
    if (o.broken && c.mem[i] === undefined) {
      c.mem[i] = st.t;
      sparks(p.x, y + 1.2, p.z, 26, 8, { life: 1, size: 0.36, color: '#a07a50', fadeTo: '#3a2a1c', gravity: 18, drag: 0.5, glow: false });
      smoke(p.x, y + 1, p.z, 2.6, 4, 1.2, i * 5, '#7a6650');
      sound('hit_heavy', p.x, p.z, 50, 0.9);
      st.kit.lower([o]);
    }
    if (o.broken || st.t > RAMPART) continue;
    // (Struck, it jumps; near the end, it strains to be off.)
    const hurt = Math.max(0, 1 - (o.hp ?? 0) / (o.maxHp ?? 1));
    const tremble = 0.05 * sm(seg(RAMPART - 0.9, RAMPART)) * Math.sin(st.t * 60 + i);
    const pr = propTo(i, 'crag', p.x + tremble, y - 0.15 - 0.5 * hurt, p.z, p.x + fx + tremble, 0, p.z + fz, 1.3, 1, c.color);
    pr.h = tall(i) * easeOut(seg(rise(i), rise(i) + 0.16));
  }
  // A course of light along its foot, so it's seen for a spell and not one more rock.
  beats(0.7, RAMPART - 0.4, 14, (n) => {
    const i = (n * 3) % STONES;
    if (stones![i]?.broken) return;
    const p = at(i);
    card({ tile: 'glint', x: p.x + (rnd(n) - 0.5) * 1.4, y: ground(p.x, p.z) + 0.4 + rnd(n, 2) * 1.8, z: p.z, size: 0.5, grow: 0.5, life: 0.9, vy: 0.8, hot: 1, color: c.core });
  });
  if (on(RAMPART - 0.9)) sound('rumble', c.px, c.pz, 60, 0.9);
  // Its time up, what's left breaks loose and ploughs out.
  if (on(RAMPART)) {
    st.kit.lower(stones);
    if (stones.some((o) => o && !o.broken)) {
      sound('boom', c.px, c.pz, 70, 0.9);
      shake(0.5);
    }
  }
  if (st.t > RAMPART) for (let i = 0; i < STONES; i++) {
    if (!stones[i] || stones[i].broken) continue;
    const p = at(i);
    const gone = 0.85 + 0.35 * rnd(i, c.key + 8);
    const k = seg(RAMPART, RAMPART + gone);
    if (k >= 1 && !on(RAMPART + gone)) continue;
    const d = 13 * easeOut(k);
    const x = p.x + fx * d + fz * p.s * 0.35 * k;
    const z = p.z + fz * d - fx * p.s * 0.35 * k;
    const y = ground(x, z);
    if (k < 1) {
      const pr = propTo(10 + i, 'crag', x, y - 0.2 - 2.2 * easeIn(seg(RAMPART + gone * 0.7, RAMPART + gone)), z, x + fx, 0, z + fz, 1.4, 1, c.color);
      pr.h = tall(i) * (1 + 0.35 * Math.sin(Math.PI * k));
      if (Math.floor(st.t * 14) !== Math.floor((st.t - 0.034) * 14)) {
        smoke(x, y + 0.3, z, 2, 1, 0.9, i + Math.floor(st.t * 14), '#7a6650');
        sparks(x, y + 0.3, z, 5, 6, { life: 0.7, size: 0.3, color: '#a07a50', fadeTo: '#3a2a1c', gravity: 16, drag: 0.5, glow: false });
      }
    }
    for (const u of st.kit.foes(x, z, 1.7)) {
      const id = 100 + i * 1e6 + u.uid;
      if (c.mem[id]) continue;
      c.mem[id] = 1;
      st.kit.hurt(u, pw() * 0.45, false);
      st.kit.launch(u, 8, 0, fx * 8, fz * 8);
      sound('hit_heavy', x, z, 40, 0.6);
    }
    if (on(RAMPART + gone)) {
      sparks(x, y, z, 24, 8, { life: 1, size: 0.34, color: '#a07a50', fadeTo: '#3a2a1c', gravity: 18, drag: 0.5, glow: false });
      smoke(x, y, z, 2.4, 3, 1.1, i, '#7a6650');
    }
  }
  if (st.t >= c.dur) walls.delete(c.key);
});

// ---------------------------------------------------------------------------------------------------------------------
// Dawn Sentinel (light).

const VIGIL = 20;
const DOWN = 0.7;
defineAct('dawnsentinel', VIGIL + 0.8, () => {
  const c = st.c;
  const p = st.p;
  if (on(0)) {
    casting(1.4, 'compass');
    sound('cast_light', p.x, p.z, 60, 1);
    c.mem[0] = p.x + Math.sin(c.yaw) * 4 + Math.cos(c.yaw) * 1.6;
    c.mem[1] = p.z + Math.cos(c.yaw) * 4 - Math.sin(c.yaw) * 1.6;
  }
  const x = c.mem[0];
  const z = c.mem[1];
  const y = ground(x, z);
  // The shaft it comes down.
  if (during(0.1, 1.5)) {
    const a = easeOut(seg(0.1, 0.4)) * (1 - easeIn(seg(1, 1.5)));
    propTo(0, 'beam', x, y + 26, z, x, y, z, 1.7 * a + 0.05, 0.6 * a, c.color);
    prop(1, 'circle', x, y + 0.12, z, 3.6 * easeOut(seg(0.1, 0.5)), 0.95 * a, c.color);
    light(x, y + 2, z, 6 * a, 20, 0.1, c.color);
  }
  if (st.t < DOWN && st.t > 0.25) {
    const k = easeIn(seg(0.25, DOWN));
    prop(2, 'orb', x, lerp(y + 22, y + 1.4, k), z, 0.9, 1, c.color);
  }
  if (on(DOWN)) {
    for (const u of st.kit.blast(x, y + 0.5, z, 6, pw() * 0.5, 1.1)) st.kit.stun(u, 0.5);
    const u = st.kit.summon(x, z, 'Dawn Sentinel', 1.75, pw() * 5, pw() * 0.3);
    u.yaw = c.yaw;
    sworn.set(c.key, u);
    wham(0.8);
    card({ tile: 'flare', x, y: y + 1.6, z, size: 9, grow: 1.4, life: 0.3, hot: 1, color: c.core });
    card({ tile: 'cross', x, y: y + 2, z, size: 7, grow: 1.5, life: 0.35, hot: 1, color: '#ffffff' });
    ringOut(x, z, 2, 15, 0.45);
    floor('crackle', x, z, 6, 1.6, { grow: 1.2, color: c.color });
    motes(x, z, 4, 16, c.key, c.color, 5);
    sound('slam', x, z, 80, 1);
    sound('shimmer', x, z, 80, 1);
  }
  const u = sworn.get(c.key);
  if (!u) return;
  const s = u.def.scale;
  const fell = u.state === 'dead';
  if (fell || st.t > VIGIL) {
    // Back up into the light it came from.
    sworn.delete(c.key);
    st.kit.dismiss(u);
    card({ tile: 'column', x: u.x, y: u.y - 0.2, z: u.z, size: 2.6, tall: 7, life: 0.7, face: 'stand', hot: 1, hold: 0.3, color: c.color });
    card({ tile: 'flare', x: u.x, y: u.y + s, z: u.z, size: 6, grow: 1.5, life: 0.35, hot: 1, color: c.core });
    motes(u.x, u.z, 1.6, 26, c.key, '#ffffff', 8);
    ringOut(u.x, u.z, 1, 8, 0.4);
    sound(fell ? 'poof' : 'shimmer', u.x, u.z, 60, 1);
    c.t = Math.max(c.t, VIGIL + 0.1);
    return;
  }
  // Too far from you, with nobody to fight: it's at your side again, in a flash.
  if (!u.target && Math.hypot(u.x - p.x, u.z - p.z) > 20) {
    motes(u.x, u.z, 1, 10, c.key, '#ffffff', 7);
    u.x = p.x + Math.cos(p.yaw) * 3;
    u.z = p.z - Math.sin(p.yaw) * 3;
    u.y = ground(u.x, u.z);
    card({ tile: 'column', x: u.x, y: u.y - 0.2, z: u.z, size: 2.4, tall: 6, life: 0.4, face: 'stand', hot: 1, color: c.color });
    sound('blink', u.x, u.z, 40, 0.6);
  }
  // Its halo; and the light off it.
  const halo = prop(3, 'circle', u.x - Math.sin(u.yaw) * 0.12 * s, u.y + 2.42 * s, u.z - Math.cos(u.yaw) * 0.12 * s, 0.44 * s, 0.95 * sm(seg(DOWN, DOWN + 0.4)), c.color);
  halo.h = 0;
  light(u.x, u.y + 1.6 * s, u.z, 2.2, 9, 0.1, c.color);
  beats(DOWN + 0.3, VIGIL - 0.2, 70, (i) => {
    card({ tile: 'glint', x: u.x + (rnd(i) - 0.5) * 1.6, y: u.y + rnd(i, 1) * 2 * s, z: u.z + (rnd(i, 2) - 0.5) * 1.6, size: 0.45, grow: 0.4, life: 0.8, vy: 1.2, hot: 1, color: i % 2 ? '#ffffff' : c.color });
  });
  // Every few seconds, the morning goes out of it: they're burnt and it (and you, if you're by it) mended.
  beats(DOWN + 3, VIGIL - 1, 5, () => {
    const hit = st.kit.blast(u.x, u.y + 0.5, u.z, 6, pw() * 0.22, 0.5, true);
    for (const o of hit) card({ tile: 'column', x: o.x, y: o.y, z: o.z, size: 1.6, tall: 4, life: 0.35, face: 'stand', hot: 1, hold: 0.4, color: c.color });
    if (Math.hypot(p.x - u.x, p.z - u.z) < 7) st.kit.mend(pw() * 0.12, 7);
    ringOut(u.x, u.z, 1.4, 12, 0.5);
    floor('compass', u.x, u.z, 5, 0.6, { grow: 1.5, spin: 1.5, alpha: 0.5, color: c.color });
    card({ tile: 'cross', x: u.x, y: u.y + 1.4 * s, z: u.z, size: 5, grow: 1.4, life: 0.3, hot: 1, color: '#ffffff' });
    sound('cast_light', u.x, u.z, 60, 0.7);
  });
  if (on(DOWN + 0.05)) kick(1.4);
});
