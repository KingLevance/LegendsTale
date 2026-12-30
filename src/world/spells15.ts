/* The weather being called: Downpour, Snowstorm and Drought. Each is a hand put up, the sky doing as it's told, and then it's
   there; from then on it's kept in sim.ts and drawn by weatherview.ts. */
import { bolt, card, defineAct, easeOut, flash, ground, light, on, prop, rnd, seg, shake, sm, sound, sparks, st } from './cutaway';
import { casting, floor, hand, ringOut, smoke } from './spells';

const TAU = Math.PI * 2;
/** When it's there. */
const COMES = 0.55;

const RAIN = '#7fb4e8';
defineAct('downpour', 3, () => {
  const { c, p, kit } = st;
  const y = c.py + 17;
  // Clouds, out of nowhere, over your head and then over everybody's.
  const there = easeOut(seg(0, 0.8)) * (1 - sm(seg(2, 3)));
  const wide = 9 + 24 * easeOut(seg(0.1, 1.6));
  prop(0, 'cloud', p.x, y, p.z, wide, 0.9 * there, '#5d7390').h = on(0.9) || on(1.5) ? 0.9 : 0.12;
  if (on(0)) {
    casting(1.4, 'ripples');
    sound('cast_whoosh', p.x, p.z, 60, 0.7);
    sound('rumble', p.x, p.z, 120, 0.9);
  }
  if (on(0.25)) {
    const h = hand();
    card({ tile: 'column', x: h.x, y: h.y, z: h.z, size: 2.2, tall: 8, life: 0.5, face: 'stand', hot: 0.4, hold: 0.4, color: RAIN, body: 0.3 });
    sparks(h.x, h.y, h.z, 16, 7, { life: 0.7, size: 0.2, color: '#d8efff', fadeTo: RAIN, gravity: 9, drag: 1.2 });
  }
  if (on(COMES)) {
    kit.weather('downpour');
    ringOut(p.x, p.z, 1.5, 26, 0.9, { tile: 'ripples', color: RAIN });
    shake(0.2);
  }
  // (And it's a storm, not a shower: it comes down out of the cloud a long way off, behind them, where it's to be seen.)
  for (const [i, at] of [0.9, 1.5].entries()) {
    if (!on(at)) continue;
    const [fx, fz] = [-Math.sin(c.yaw), -Math.cos(c.yaw)];
    for (let k = 0; k < 3; k++) {
      const far = 34 + 9 * k;
      const w = (i ? -1 : 1) * (k - 0.6) * 13 + 5 * rnd(k, i);
      const [x, z] = [p.x + fx * far + fz * w, p.z + fz * far - fx * w];
      bolt(x + 4 * rnd(k, i + 5), y + 6, z, x, ground(x, z), z, 0.75 - 0.12 * k, 0.4, c.color);
      light(x, y - 8, z, 9, 26, 0.3, c.color);
    }
  }
  if (on(0.9)) {
    flash(0.22);
    sound('thunder', p.x, p.z, 140, 0.7);
  }
});

const ICE = '#cfeeff';
defineAct('snowstorm', 2.6, () => {
  const { p, kit } = st;
  if (on(0)) {
    casting(1.4, 'swirl');
    sound('cast_ice', p.x, p.z, 60, 0.8);
    sound('cast_wind', p.x, p.z, 100, 0.9);
  }
  // It comes round you first, and then it's let go.
  for (const [i, at] of [0.05, 0.2, 0.35].entries()) if (on(at)) card({ tile: 'swirl', x: p.x, y: p.y + 0.5 + i * 0.8, z: p.z, size: 3 + i * 0.8, grow: 2, life: 0.6, spin: 9, rot: i * 2.1, hot: 0.1, color: ICE });
  if (on(COMES)) {
    kit.weather('snowstorm');
    sound('cast_wind', p.x, p.z, 120, 1);
    shake(0.25);
    ringOut(p.x, p.z, 1.5, 30, 1, { color: ICE });
    floor('spikes', p.x, p.z, 5, 0.9, { grow: 1.8, color: ICE, alpha: 0.7, rot: rnd(3) * TAU });
    light(p.x, p.y + 2, p.z, 6, 24, 0.6, '#dff4ff');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + rnd(i) * 0.4;
      smoke(p.x + Math.sin(a) * 3, p.y + 0.4, p.z + Math.cos(a) * 3, 2.4, 1, 1.1, i, '#e8f4ff');
    }
    sparks(p.x, p.y + 1, p.z, 40, 14, { life: 1, size: 0.2, color: '#ffffff', fadeTo: ICE, gravity: 2, drag: 1.4 }, true);
  }
});

const HEAT = '#ffb14a';
defineAct('drought', 2.8, () => {
  const { p, kit, c } = st;
  if (on(0)) {
    casting(1.4, 'compass');
    sound('cast_fire', p.x, p.z, 60, 0.8);
  }
  // The sun's a long way off, and then it isn't.
  const near = sm(seg(0.1, 0.8)) * (1 - sm(seg(1.7, 2.8)));
  if (near > 0.01) prop(0, 'newstar', c.px - Math.sin(c.yaw) * 6, c.py + 24, c.pz - Math.cos(c.yaw) * 6, 2.4 + 2.2 * near, near, HEAT);
  if (on(COMES)) {
    kit.weather('drought');
    sound('blast_fire', p.x, p.z, 120, 0.7);
    shake(0.25);
    flash(0.25);
    light(p.x, p.y + 6, p.z, 12, 40, 1.1, '#ffd08a');
    ringOut(p.x, p.z, 1.5, 32, 1.1, { color: HEAT, hot: 1 });
    ringOut(p.x, p.z, 1, 22, 1.4, { tile: 'crackle', color: '#ff7a2a', delay: 0.08 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      smoke(p.x + Math.sin(a) * 4, p.y + 0.3, p.z + Math.cos(a) * 4, 2.2, 1, 1, i, '#c9a26a');
    }
    sparks(p.x, p.y + 0.4, p.z, 34, 9, { life: 1.1, size: 0.22, color: '#ffe0a0', fadeTo: '#ff5a1e', gravity: -3, drag: 1.6 }, true);
  }
});
