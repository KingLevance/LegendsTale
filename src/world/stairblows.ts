/* What the two weapons off the King's Stair do besides cut (see stairarms.ts for how they look, arms.ts and arms2.ts for the
   blows of their kinds, which are theirs too).

   The Tenth Step: every blow of it that lands climbs a step (a heavy one, three). Each step's worth a little more on the
   next blow, and you slip back to the bottom if you leave off. On the tenth, an echo of you steps out of the blade and
   runs the whole line through, and you start again.
   The Long Shadow: a moment behind each blow your shadow strikes the same blow, along the ground, twice as far off. */
import { card, defineAct, during, easeIn, easeOut, flash, ground, lerp, light, lines, on, prop, propTo, punch, rnd, seg, shake, sm, sound, sparks, st, streak } from './cutaway';
import { chest, impact } from './arms';
import { shadeLasts } from './shadeway';
import { floor, ringOut } from './spells';
import { STEPS } from './stairfall';

/** How many steps are lit, and how long since the last was. */
export interface Lit {
  n: number;
  ago: number;
}
/** What each is worth on a blow, and how long they last once you leave off. */
export const STEP_WORTH = 0.03;
export const STEP_LASTS = 4.5;

/** A moment more without one: they go out all together. */
export function cooled(c: Lit | undefined, dt: number): Lit {
  if (!c) return { n: 0, ago: 0 };
  c.ago += dt;
  if (c.ago > STEP_LASTS) c.n = 0;
  return c;
}
/** What your blows are multiplied by. */
export const climbed = (c: Lit | undefined) => 1 + STEP_WORTH * (c?.n ?? 0);
/** A blow has landed (`what`: its script). Says whether that was the tenth. */
export function climbOn(c: Lit, what: string): boolean {
  const many = /^heavy\./.test(what) ? 3 : /^(arm|air|dash)\./.test(what) ? 1 : 0;
  if (!many) return false;
  c.n += many;
  c.ago = 0;
  if (c.n < STEPS) return false;
  c.n = 0;
  return true;
}

/** How far the echo runs, and what it's worth. */
const RUN = 12;
export const ECHO_WORTH = 3.2;
defineAct('echo.tenth', 1.15, () => {
  const c = st.c;
  const at = (d: number, s = 0) => ({ x: c.px + Math.sin(c.yaw) * d + Math.cos(c.yaw) * s, z: c.pz + Math.cos(c.yaw) * d - Math.sin(c.yaw) * s });
  // Out from behind your shoulder, and through them; and it stands a moment at the far end.
  const go = seg(0.16, 0.38);
  const d = lerp(-0.6, RUN - 1.5, easeOut(go));
  const q = at(d, lerp(-1, -0.2, go));
  const ahead = at(d + 4, lerp(-1, -0.2, go));
  const e = propTo(0, 'stairecho', q.x, Math.max(ground(q.x, q.z), lerp(c.py, ground(q.x, q.z), go)), q.z, ahead.x, 0, ahead.z, 2.5, 0.95 * easeOut(seg(0, 0.08)) * (1 - sm(seg(0.7, 1.1))), c.color);
  e.h = go > 0 ? 2 : 0;
  if (on(0)) {
    sound('bell', c.px, c.pz, 60, 0.9);
    ringOut(c.px, c.pz, 1, 7, 0.4, { alpha: 0.7 });
    light(c.px, c.py + 1.6, c.pz, 6, 12, 0.3);
  }
  if (on(0.16)) sound('dive', c.px, c.pz, 50, 0.8);
  if (during(0.18, 0.5)) {
    const k = seg(0.18, 0.5);
    const a = at(d - 5 * (1 - k * 0.6));
    propTo(1, 'spear', a.x, ground(a.x, a.z) + 1.5, a.z, ahead.x, ground(ahead.x, ahead.z) + 1.4, ahead.z, 7, (1 - k * k) * 0.8);
  }
  if (!on(0.3)) return;
  const hit = st.kit.sweep(c.px, c.pz, c.yaw, RUN, 0.3, (c.pow ?? 0) * ECHO_WORTH);
  for (const u of hit) {
    impact(u.x, chest(u), u.z, 1.8);
    st.kit.launch(u, 7, 0, Math.sin(c.yaw) * 5, Math.cos(c.yaw) * 5);
  }
  const [a, b] = [at(0.5), at(RUN + 1)];
  streak(a.x, c.py + 1.4, a.z, b.x, ground(b.x, b.z) + 1.4, b.z, 0.9, 0.34);
  // (Its steps, all the way along.)
  for (let i = 1; i <= 5; i++) {
    const s = at((RUN * i) / 5, i % 2 ? 0.5 : -0.5);
    floor('shock', s.x, s.z, 0.6, 0.45, { grow: 4, delay: i * 0.03, alpha: 0.8 });
    sparks(s.x, ground(s.x, s.z) + 0.3, s.z, 5, 5, { life: 0.5, size: 0.22, color: c.core, fadeTo: c.color, gravity: 6, drag: 1.5 });
  }
  st.kit.stop(hit.length ? 0.07 : 0);
  shake(0.5);
  punch(0.4);
  lines(0.5);
  flash(0.12);
  sound('hit_heavy', c.px, c.pz, 50, 0.9);
});

/** What the shadow's blow is worth of yours, how far off it reaches, and how long after yours it lands. */
export const SHADE_WORTH = 0.45;
export const SHADE_REACH = 8.6;
export const SHADE_AFTER = 0.26;

/** Your shadow, a beat late: `which` of its cuts, how long it is, and what of your power it lands. */
function shadeAct(which: number, worth: number, reach: number, arc: number, after = SHADE_AFTER, heavy = false) {
  const c = st.c;
  const p = st.p;
  const lasts = shadeLasts(which);
  const t = st.t - (after - 0.2);
  // (It starts at your feet and runs out; and back in to them after.)
  const out = easeOut(seg(after - 0.2, after)) * (1 - easeIn(seg(after - 0.2 + lasts * 0.62, after - 0.2 + lasts)));
  if (t > 0 && t < lasts) {
    const pr = prop(0, 'shade', p.x, p.y, p.z, lerp(1.6, heavy ? 3.4 : 2.7, out), 0.9 * Math.min(1, out * 2.2));
    Object.assign(pr, { h: Math.max(0.4, (reach / 1.42) * out), nx: Math.sin(c.yaw), nz: Math.cos(c.yaw), ny: 0, ty: which, m: t, tz: Math.max(0, 1 - Math.abs(st.t - after) / 0.12) });
  }
  if (!on(after)) return;
  const hit = st.kit.sweep(p.x, p.z, c.yaw, reach, arc, (c.pow ?? 0) * worth);
  for (const u of hit) {
    const y = ground(u.x, u.z);
    card({ tile: 'crescent', x: u.x, y: y + 0.5, z: u.z, size: 2.2 * u.def.scale, stretch: 1.9, grow: 1.3, life: 0.24, rot: (rnd(u.uid, c.key) - 0.5) * 0.6, hot: 0.5, body: 0.7, color: '#7a3cff' });
    sparks(u.x, y + 0.4, u.z, heavy ? 9 : 5, 4, { life: 0.5, size: 0.26, color: '#ffb066', fadeTo: '#5a22a8', gravity: -2, drag: 2 });
    if (heavy) st.kit.launch(u, 6.5, 0, 0, 0);
  }
  if (!hit.length) return;
  if (heavy) shake(0.4);
  sound(heavy ? 'hit_heavy' : 'hit_spell', p.x + Math.sin(c.yaw) * reach * 0.6, p.z + Math.cos(c.yaw) * reach * 0.6, 40, heavy ? 0.9 : 0.55);
}
defineAct('shade.arm0', 1, () => shadeAct(1, 1.3 * SHADE_WORTH, SHADE_REACH, 0.9));
defineAct('shade.arm1', 1, () => shadeAct(2, 1.3 * SHADE_WORTH, SHADE_REACH, 0.9));
defineAct('shade.arm2', 1.1, () => shadeAct(3, 1.8 * SHADE_WORTH, SHADE_REACH + 1, 1.4, 0.34));
// (Drawn back, it's had time to grow: as far again as you held it.)
defineAct('shade.heavy', 1.3, () => shadeAct(4, 5 * SHADE_WORTH, SHADE_REACH + 7 * (st.c.rad ?? 0), 1.1, 0.4, true));
defineAct('shade.air', 1.1, () => shadeAct(2, 3.8 * SHADE_WORTH, SHADE_REACH, Math.PI, 0.3, true));
defineAct('shade.dash', 1, () => shadeAct(1, 2.8 * SHADE_WORTH, SHADE_REACH, 0.8));

