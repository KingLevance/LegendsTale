/* What's seen of the pets' magic, and what it does to whoever it's done to (pet.ts says when). Small, next to yours: they're
   there to help. `rad` is how big the pet is, or how far it goes, whichever it's asking about; `count`, for how long. */
import { beats, bolt, card, defineAct, during, easeIn, easeOut, ground, lerp, light, on, prop, propTo, punch, rnd, seg, shake, sound, sparks, st } from './cutaway';
import type { Unit } from './sim';
import { BOLT, felt, fireburst, fires, floor, jolt, motes, ringOut, shatter, smoke, STORM, strike } from './spells';

const TAU = Math.PI * 2;
const pow = () => st.c.pow ?? 0;
const mid = (u: Unit) => ({ x: u.x, y: u.y + u.def.scale * 1.05, z: u.z });

/** Here it is. */
defineAct('pet.come', 0.9, () => {
  const c = st.c;
  if (!on(0)) return;
  const s = c.rad || 1;
  floor('compass', c.ax, c.az, 1.6 * s + 0.8, 0.7, { grow: 1.3, spin: 2.5, alpha: 0.8, hot: 0.7 });
  card({ tile: 'flare', x: c.ax, y: c.ay + 0.5 * s, z: c.az, size: 2.2 * s, grow: 1.4, life: 0.3, hot: 0.8 });
  motes(c.ax, c.az, 0.6 * s + 0.3, 12, c.key, c.color, 2.4);
  sound('appear', c.ax, c.az, 30, 0.5);
});
/** It likes that. */
defineAct('pet.love', 3, () => {
  const c = st.c;
  const s = c.rad || 1;
  beats(0.2, 2.8, 9, (i) => {
    const a = rnd(i, c.key) * TAU;
    card({ tile: 'glint', x: c.ax + Math.sin(a) * 0.4 * s, y: c.ay + 0.5 * s + 0.2, z: c.az + Math.cos(a) * 0.4 * s, size: 0.35 + rnd(i, 4) * 0.25, grow: 0.5, life: 1.1, vy: 0.7, hot: 1 });
  });
});
/** A swipe, a kick, a shove with its shoulder. (`count`: they're off their feet for that long; or, from the hare, frozen.) */
defineAct('pet.paw', 0.6, () => {
  const c = st.c;
  const v = c.victims[0];
  if (!v || !on(0.26)) return;
  const u = v.u;
  const m = mid(u);
  if (u.state === 'dead' || Math.hypot(u.x - c.ax, u.z - c.az) > 6) return;
  st.kit.hurt(u, pow(), false);
  card({ tile: 'impact', ...m, size: 1.5, grow: 1.6, life: 0.2, hot: 1, rot: rnd(1, c.key) * TAU });
  sparks(m.x, m.y, m.z, 7, 4, { life: 0.35, size: 0.16, color: '#ffffff', fadeTo: c.color, gravity: 8 });
  sound('hit', u.x, u.z, 30, 0.7);
  if (!c.count) return;
  if (c.element === 'frost') {
    st.kit.freeze(u, c.count);
    shatter(m.x, m.y, m.z, 0.8);
    sound('cast_ice', u.x, u.z, 40, 0.6);
  } else {
    st.kit.stun(u, c.count);
    st.kit.shove(u, c.ax, c.az, 1.4);
    card({ tile: 'flare', ...m, size: 2.6, grow: 1.3, life: 0.2, hot: 1 });
  }
});
/** A bit of light, thrown. */
defineAct('pet.bolt', 0.8, () => {
  const c = st.c;
  const v = c.victims[0];
  if (!v) return;
  const s = c.rad || 1;
  const from = { x: c.ax, y: c.ay + 0.7 * s, z: c.az };
  const m = mid(v.u);
  if (on(0.12)) {
    card({ tile: 'flare', ...from, size: 1.2 * s, grow: 1.4, life: 0.2, hot: 1 });
    sound('cast_light', c.ax, c.az, 26, 0.35);
  }
  if (during(0.12, 0.4)) {
    const k = seg(0.12, 0.4);
    prop(0, 'orb', lerp(from.x, m.x, k), lerp(from.y, m.y, k) + Math.sin(k * Math.PI) * 0.8, lerp(from.z, m.z, k), 0.2 + 0.08 * s, 1);
  }
  if (on(0.4)) {
    st.kit.hurt(v.u, pow(), false);
    card({ tile: 'cross', ...m, size: 1.8, grow: 1.5, life: 0.22, hot: 1, color: c.core });
    sparks(m.x, m.y, m.z, 8, 4, { life: 0.4, size: 0.16, color: '#ffffff', fadeTo: c.color });
    sound('hit_spell', v.u.x, v.u.z, 30, 0.45);
  }
});
/** One, and on to the next, and the next. */
defineAct('pet.zap', 0.8, () => {
  const c = st.c;
  c.victims.forEach((v, i) => {
    if (!on(0.16 + i * 0.07) || v.u.state === 'dead') return;
    const a = i ? mid(c.victims[i - 1].u) : { x: c.ax, y: c.ay, z: c.az };
    const m = mid(v.u);
    bolt(a.x, a.y, a.z, m.x, m.y, m.z, 0.14, 0.2, BOLT);
    jolt(m.x, m.y, m.z, 0.6, i + c.key);
    st.kit.hurt(v.u, pow(), false);
    if (c.count) st.kit.stun(v.u, c.count);
  });
  if (on(0.16)) sound('cast_lightning', c.ax, c.az, 40, 0.5);
});
/** He's right here! Look at him! */
defineAct('pet.growl', 1.2, () => {
  const c = st.c;
  if (on(0.15)) {
    ringOut(c.ax, c.az, 1, c.rad ?? 11, 0.6, { color: '#ff9a4a', alpha: 0.7 });
    fires(c.ax, c.az, 1.4, 6, c.key, 0.9, 0.8);
    light(c.ax, c.ay + 1, c.az, 4, 10, 0.5);
    sound('rumble', c.ax, c.az, 50, 0.9);
  }
  if (on(0.4)) ringOut(c.ax, c.az, 1, (c.rad ?? 11) * 0.8, 0.6, { color: '#ffc46a', alpha: 0.5 });
});
defineAct('pet.stamp', 1.6, () => {
  const c = st.c;
  if (!on(0.3)) return;
  const r = c.rad ?? 5.5;
  const k = felt(c.ax, c.az);
  st.kit.blast(c.ax, c.ay + 0.4, c.az, r, pow(), 0.7);
  floor('debris', c.ax, c.az, r * 1.1, 1.3, { grow: 1.3, hot: 0.5 });
  floor('crackle', c.ax, c.az, r * 1.4, 1.4, { grow: 1.1, hot: 0.8 });
  ringOut(c.ax, c.az, 1, r * 2.1, 0.4);
  fireburst(c.ax, c.ay, c.az, 2.4, c.key);
  fires(c.ax, c.az, r * 0.85, 14, c.key, 1.4, 1.3);
  shake(0.45 * k);
  punch(0.25 * k);
  sound('slam', c.ax, c.az, 70, 0.8);
  sound('cast_fire', c.ax, c.az, 60, 0.7);
});
defineAct('pet.thump', 1.9, () => {
  const c = st.c;
  const r = c.rad ?? 5;
  const T = 0.3;
  if (on(T)) {
    st.kit.blast(c.ax, c.ay + 0.4, c.az, r, pow(), 0, true);
    for (const u of st.kit.foes(c.ax, c.az, r)) st.kit.freeze(u, c.count || 1.6);
    // (And the ground cracks, right out to the edge of it: that's hers, in petfrost.ts.)
    ringOut(c.ax, c.az, 0.8, r * 2.1, 0.45, { color: '#cdf2ff', alpha: 0.55 });
    sparks(c.ax, c.ay + 0.4, c.az, 22, 6, { life: 0.8, size: 0.2, color: '#ffffff', fadeTo: '#8fdcff', gravity: 9 }, true);
    shake(0.25 * felt(c.ax, c.az));
    sound('cast_ice', c.ax, c.az, 60, 0.8);
    sound('drum', c.ax, c.az, 50, 0.8);
  }
  if (during(T, 1.8)) {
    const k = Math.min(easeOut(seg(T, T + 0.14)), 1 - easeIn(seg(1.45, 1.8)));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + c.key;
      const d = r * (0.45 + 0.4 * rnd(i, c.key));
      const [x, z] = [c.ax + Math.sin(a) * d, c.az + Math.cos(a) * d];
      propTo(i, 'spire', x, ground(x, z), z, c.ax, c.ay, c.az, 0.3 + rnd(i, 3) * 0.2).h = (0.8 + rnd(i, 5) * 0.9) * k;
    }
  }
});
defineAct('pet.dive', 1.6, () => {
  const c = st.c;
  if (on(0)) sound('dive', c.ax, c.az, 50, 0.7);
  if (during(0, 0.5)) {
    const k = seg(0, 0.5);
    prop(0, 'circle', c.ax, c.ay + 7, c.az, 4 * easeOut(k), 0.8 * k, STORM);
  }
  c.victims.forEach((v, i) => {
    if (!on(0.5 + i * 0.09) || v.u.state === 'dead') return;
    const { x, y, z } = v.u;
    strike(x, y, z, 14, 0.28, 0.24, i + c.key);
    jolt(x, y + 0.8, z, 0.9, i);
    st.kit.hurt(v.u, pow(), false);
    st.kit.stun(v.u, 0.9);
    if (!i) {
      sound('thunder', x, z, 80, 0.7);
      shake(0.3 * felt(x, z));
    }
  });
});
/** Something of its own, to you. */
defineAct('pet.gift', 1.2, () => {
  const c = st.c;
  const p = st.p;
  const s = c.rad || 1;
  for (let i = 0; i < 3; i++) {
    const [a, b] = [0.1 + i * 0.12, 0.55 + i * 0.12];
    if (!during(a, b)) continue;
    const k = easeIn(seg(a, b));
    prop(i, 'orb', lerp(c.ax, p.x, k) + Math.sin(k * Math.PI) * (i - 1) * 0.8, lerp(c.ay + 0.6 * s, p.y + 1, k) + Math.sin(k * Math.PI) * 1.1, lerp(c.az, p.z, k), 0.16, 1);
  }
  if (on(0.62)) {
    floor('compass', p.x, p.z, 2.4, 0.7, { grow: 1.2, spin: 2, alpha: 0.75 });
    motes(p.x, p.z, 0.9, 12, c.key, c.color, 3);
    light(p.x, p.y + 1, p.z, 2.5, 7, 0.4);
    // (And everybody near, from the deer, once she's older.)
    if (c.element === 'light' && c.count) ringOut(p.x, p.z, 1, 20, 0.6, { alpha: 0.5 });
    sound('shimmer', p.x, p.z, 40, 0.5);
  }
});
defineAct('pet.shell', 1.3, () => {
  const c = st.c;
  const p = st.p;
  const s = c.rad || 1;
  if (on(0)) sound('block', c.ax, c.az, 40, 0.6);
  // Plates of stone, up out of the ground and round you.
  for (let i = 0; i < 6; i++) {
    if (!during(0.05 + i * 0.04, 1.2)) continue;
    const a = (i / 6) * TAU + st.t * 1.6;
    const k = easeOut(seg(0.05 + i * 0.04, 0.4)) * (1 - easeIn(seg(0.9, 1.2)));
    const [x, z] = [p.x + Math.sin(a) * 1.15, p.z + Math.cos(a) * 1.15];
    propTo(i, 'spire', x, p.y + 0.1, z, p.x, p.y, p.z, 0.32 * k).h = 1.7 * k;
  }
  if (on(0.35)) {
    ringOut(p.x, p.z, 0.8, 5, 0.4);
    floor('compass', p.x, p.z, 2.6, 0.7, { grow: 1.15, spin: 1.4 });
    smoke(c.ax, c.ay + 0.2, c.az, 0.8 * s, 3, 0.6, c.key, '#b9a184');
    sound('blast_earth', p.x, p.z, 40, 0.5);
  }
});
defineAct('pet.stars', 1.8, () => {
  const c = st.c;
  if (on(0)) sound('shimmer', c.ax, c.az, 50, 0.6);
  c.victims.forEach((v, i) => {
    const at = 0.35 + i * 0.17;
    const u = v.u;
    if (during(at - 0.3, at)) {
      const k = easeIn(seg(at - 0.3, at));
      propTo(i, 'comet', u.x + 3 * (1 - k), u.y + 9 * (1 - k) + 0.6, u.z + 2 * (1 - k), u.x, u.y, u.z, 0.45);
    }
    if (!on(at)) return;
    st.kit.blast(u.x, u.y + 0.5, u.z, 2.3, pow(), 0.4);
    card({ tile: 'flare', x: u.x, y: u.y + 0.7, z: u.z, size: 3.4, grow: 1.4, life: 0.22, hot: 1 });
    ringOut(u.x, u.z, 0.6, 5, 0.35);
    sparks(u.x, u.y + 0.5, u.z, 10, 5, { life: 0.5, size: 0.2, color: '#ffffff', fadeTo: c.color, gravity: 9 });
    sound('hit_spell', u.x, u.z, 45, 0.6);
  });
});
/** Gone from there, and out of their own shadow. */
defineAct('pet.pounce', 0.9, () => {
  const c = st.c;
  if (on(0)) {
    smoke(c.ax, c.ay + 0.3, c.az, 1, 4, 0.5, c.key, '#2a1a3a');
    sound('blink', c.ax, c.az, 40, 0.6);
  }
  c.victims.forEach((v, i) => {
    const at = 0.2 + i * 0.12;
    const u = v.u;
    if (on(at - 0.14)) floor('puff', u.x, u.z, 1.6, 0.5, { grow: 1.5, smoke: true, color: '#1c1028', hot: 0 });
    if (!on(at) || u.state === 'dead') return;
    const m = mid(u);
    st.kit.hurt(u, pow(), false);
    for (const k of [-1, 0, 1]) card({ tile: 'cross', x: m.x, y: m.y + k * 0.22, z: m.z, size: 2.2, grow: 1.5, life: 0.18, delay: 0.02 * (k + 1), hot: 1, rot: 0.7 + rnd(i, c.key) });
    card({ tile: 'impact', ...m, size: 2, grow: 1.7, life: 0.22, hot: 1 });
    sparks(m.x, m.y, m.z, 9, 6, { life: 0.35, size: 0.18, color: '#ffffff', fadeTo: c.color });
    sound('hit_heavy', u.x, u.z, 40, 0.5);
  });
});
defineAct('pet.bowl', 0.6, () => {
  const c = st.c;
  const v = c.victims[0];
  if (!v || !on(0)) return;
  st.kit.hurt(v.u, pow(), false);
  st.kit.launch(v.u, 5.5, 0, Math.sin(c.yaw) * 6, Math.cos(c.yaw) * 6);
  const m = mid(v.u);
  card({ tile: 'impact', ...m, size: 2.2, grow: 1.6, life: 0.22, hot: 1 });
  smoke(v.u.x, v.u.y + 0.2, v.u.z, 1.2, 3, 0.6, c.key, '#b9a184');
  sound('hit_heavy', v.u.x, v.u.z, 45, 0.7);
});
/** A flick of her fingers. */
defineAct('pet.cuts', 0.7, () => {
  const c = st.c;
  if (on(0.1)) sound('cast_wind', c.ax, c.az, 30, 0.35);
  c.victims.forEach((v, i) => {
    const at = 0.12 + i * 0.06;
    const m = mid(v.u);
    if (during(at, at + 0.2)) {
      const k = seg(at, at + 0.2);
      card({ tile: 'twirl', x: lerp(c.ax, m.x, k), y: lerp(c.ay + 0.4 * (c.rad || 1), m.y, k), z: lerp(c.az, m.z, k), size: 0.9, life: 0.14, rot: st.t * 22 + i, hot: 0.9 });
    }
    if (!on(at + 0.2) || v.u.state === 'dead') return;
    st.kit.hurt(v.u, pow(), false);
    card({ tile: 'cross', ...m, size: 1.8, grow: 1.6, life: 0.16, hot: 1, rot: 0.6 + rnd(i, c.key) * 0.8, color: c.core });
    sparks(m.x, m.y, m.z, 5, 5, { life: 0.3, size: 0.14, color: '#ffffff', fadeTo: c.color });
  });
});
/** Come here, all of you. */
const whirl = (x: number, y: number, z: number, r: number, tall: number, k: number) => {
  for (let i = 0; i < 4; i++) {
    const h = (i + 0.5) / 4;
    prop(i, 'circle', x, y + h * tall, z, r * (0.35 + h * 0.65) * k, 0.55 * k).h = 0;
  }
};
defineAct('pet.whirl', 2, () => {
  const c = st.c;
  const r = c.rad ?? 9;
  const END = 1.5;
  if (on(0)) sound('cast_wind', c.ax, c.az, 60, 0.9);
  if (st.t < END) {
    whirl(c.ax, c.ay, c.az, 2.4, 4.5, easeOut(seg(0, 0.4)));
    for (const u of st.kit.foes(c.ax, c.az, r)) st.kit.pull(u, c.ax, c.az, 0.11);
    beats(0, END, 16, (i) => {
      const a = i * 1.9;
      const d = r * (0.4 + rnd(i, 2) * 0.5);
      card({ tile: 'twirl', x: c.ax + Math.sin(a) * d * 0.4, y: c.ay + rnd(i, 5) * 3.6, z: c.az + Math.cos(a) * d * 0.4, size: 2.6, grow: 0.7, life: 0.35, rot: a, spin: 9, hot: 0.6, alpha: 0.7 });
      sparks(c.ax + Math.sin(a) * d, ground(c.ax, c.az) + 0.4, c.az + Math.cos(a) * d, 2, 2, { life: 0.5, size: 0.16, color: '#ffffff', fadeTo: c.color });
    });
  }
  if (on(END)) {
    st.kit.blast(c.ax, c.ay + 0.6, c.az, 4.6, pow(), 0.5, true);
    ringOut(c.ax, c.az, 1, 12, 0.4);
    card({ tile: 'flare', x: c.ax, y: c.ay + 1.2, z: c.az, size: 5, grow: 1.5, life: 0.25, hot: 1 });
    shake(0.25 * felt(c.ax, c.az));
    sound('hit_heavy', c.ax, c.az, 60, 0.7);
  }
});
/** All of it, at once. */
defineAct('pet.gale', 2.6, () => {
  const c = st.c;
  const r = c.rad ?? 10;
  const UP = 0.55;
  if (on(0)) {
    sound('gather', c.ax, c.az, 80, 0.8);
    floor('compass', c.ax, c.az, r * 1.6, 1.4, { grow: 1.1, spin: 3, alpha: 0.7 });
  }
  if (st.t < 1.9) whirl(c.ax, c.ay, c.az, r * 0.6, 9, easeOut(seg(0.1, UP)) * (1 - easeIn(seg(1.4, 1.9))));
  if (on(UP)) {
    for (const u of st.kit.foes(c.ax, c.az, r)) {
      const a = Math.atan2(u.x - c.ax, u.z - c.az) + 1.5;
      st.kit.hurt(u, pow(), false);
      st.kit.stun(u, 1.4);
      st.kit.launch(u, 11 + rnd(u.uid, 3) * 3, 0.5, Math.sin(a) * 2.6, Math.cos(a) * 2.6);
    }
    ringOut(c.ax, c.az, 1.5, r * 2.2, 0.5);
    card({ tile: 'column', x: c.ax, y: c.ay - 0.2, z: c.az, size: r * 0.7, tall: 2.4, life: 0.8, face: 'stand', hot: 0.6, hold: 0.4 });
    sparks(c.ax, c.ay + 0.6, c.az, 34, 11, { life: 1.1, size: 0.24, color: '#ffffff', fadeTo: c.color, gravity: -2, drag: 1.4 }, true);
    shake(0.5 * felt(c.ax, c.az));
    punch(0.3 * felt(c.ax, c.az));
    sound('cast_wind', c.ax, c.az, 90, 1);
    sound('boom', c.ax, c.az, 80, 0.6);
  }
  beats(UP, 1.7, 14, (i) => {
    const a = i * 2.3;
    const d = r * 0.55 * (0.4 + rnd(i, 8) * 0.6);
    card({ tile: 'twirl', x: c.ax + Math.sin(a) * d, y: c.ay + 1 + rnd(i, 9) * 6, z: c.az + Math.cos(a) * d, size: 4, grow: 0.8, life: 0.4, rot: a, spin: 8, hot: 0.6, alpha: 0.6 });
  });
});
/** No, you don't. */
defineAct('pet.save', 1.8, () => {
  const p = st.p;
  const c = st.c;
  if (during(0, 1.4)) {
    const a = easeOut(seg(0, 0.2)) * (1 - easeIn(seg(0.8, 1.4)));
    propTo(0, 'beam', p.x, p.y + 16, p.z, p.x, p.y, p.z, 1.3 * a + 0.05, 0.6 * a);
    prop(1, 'circle', p.x, p.y + 0.12, p.z, 3 * easeOut(seg(0, 0.4)), 0.9 * a);
  }
  if (!on(0)) return;
  card({ tile: 'flare', x: p.x, y: p.y + 1.1, z: p.z, size: 6, grow: 1.4, life: 0.4, hot: 1 });
  ringOut(p.x, p.z, 1, 14, 0.6);
  motes(p.x, p.z, 1.6, 26, c.key, '#fff3b8', 5);
  for (const u of st.kit.foes(p.x, p.z, 5)) st.kit.shove(u, p.x, p.z, 3);
  shake(0.3);
  sound('holy', p.x, p.z, 60, 0.9);
});
