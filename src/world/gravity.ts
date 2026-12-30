/* Gravity. Nearly everything a boss does is done along the ground, so whoever stays up on the wing gets out of all of it. They've
   an answer to that: any of the great ones, once you've been up there too long, puts a weight over your head.

     watch   how long you've been on the wing lately (coming down for a bit counts for you)
     close   it's over you, wherever you go, and coming down: be on the ground by then, or dash as it shuts
     weigh   else down you come, hard; and there's no opening them again till it's off you. (You can jump, but not half as
             high: over a ring, if you're quick about it, and no more than that.)

   The sim owns the world; this decides, and asks it through a `GravityKit`. */
import { beats, card, defineAct, easeIn, light, on, prop, rnd, shake, sound, sparks, st } from './cutaway';
import type { Player, Sim, Unit } from './sim';
import { floor, ringOut } from './spells';

export interface Gravity {
  stage: 'watch' | 'close' | 'weigh';
  t: number;
  /** How long you've been up there, lately; and how long till anybody can do this again. */
  aloft: number;
  wait: number;
  by: Unit | null;
}
export const makeGravity = (): Gravity => ({ stage: 'watch', t: 0, aloft: 0, wait: 0, by: null });

/** On the wing for this long is too long; how long it takes to close; how long you're held down by it; and how long till the next. */
export const TOO_LONG = 4;
export const CLOSES = 1.2;
export const WEIGHED = 6;
const AGAIN = 10;
/** What's left of the spring in a jump: under half the height, and a quarter of a second clear of a ring on the ground. */
export const HEAVY_JUMP = 0.68;
/** How far off they can do it from. */
const REACH = 45;
/** How fast you come down, and what that does to you (a share of the health of somebody who's ready for them). */
export const DOWN = 48;
const HARM = 0.06;

/** Up on open wings, and nothing else going on. */
export const onWing = (p: Player) => !!p.wings?.open && !p.onGround && !p.travel && !p.shade && p.down <= 0;

export interface GravityKit {
  /** Whoever's here that could, and has a mind to. */
  who(): Unit | null;
  /** `share`: of all the health of somebody who's ready for them. */
  hurt(share: number, by: Unit): void;
  act(id: string, o: { x: number; y: number; z: number; pow: number; targets?: Unit[] }): void;
  hint(text: string, sec: number): void;
}

/** One step of it. */
export function stepGravity(sim: Sim, g: Gravity, dt: number, kit: GravityKit) {
  const p = sim.player;
  g.t += dt;
  g.wait = Math.max(0, g.wait - dt);
  p.weighed = Math.max(0, (p.weighed ?? 0) - dt);
  if (g.stage === 'watch') {
    g.aloft = onWing(p) ? g.aloft + dt : Math.max(0, g.aloft - dt * 0.7);
    if (g.aloft < TOO_LONG || g.wait > 0 || !onWing(p)) return;
    const u = kit.who();
    if (!u || Math.hypot(u.x - p.x, u.z - p.z) > REACH) return;
    Object.assign(g, { stage: 'close', t: 0, by: u });
    kit.act('gravity.close', { x: p.x, y: p.y, z: p.z, pow: 0, targets: [u] });
    kit.hint('Gravity! Land, or dash just as it closes!', CLOSES + 0.6);
    return;
  }
  if (g.stage === 'close') {
    const u = g.by!;
    // (Put down, or knocked senseless: they lose hold of it.)
    const lost = u.state === 'dead' || u.stun > 0 || u.air > 0;
    if (!lost && g.t < CLOSES) return;
    const caught = !lost && onWing(p) && !p.dash && p.safe <= 0;
    // (Got out of: you've earned a bit longer up there.)
    Object.assign(g, { stage: caught ? 'weigh' : 'watch', t: 0, aloft: 0, wait: caught ? AGAIN : AGAIN / 2, by: caught ? u : null });
    if (!caught) return kit.act('gravity.lost', { x: p.x, y: p.y, z: p.z, pow: 0 });
    p.weighed = WEIGHED;
    Object.assign(p, { wings: null, winged: p.winged, settling: false, plunge: 0, hover: 0, dash: null, vx: p.vx * 0.15, vz: p.vz * 0.15, vy: -DOWN });
    kit.act('gravity.weigh', { x: p.x, y: p.y, z: p.z, pow: 0 });
    kit.hint(`No flying for ${WEIGHED} seconds, and you can hardly jump!`, 3);
    return;
  }
  // Coming down: and when you're there, you know about it.
  if (!p.onGround && g.t < 2) return;
  if (p.down <= 0 && p.onGround) {
    kit.hurt(HARM, g.by!);
    kit.act('gravity.land', { x: p.x, y: p.y, z: p.z, pow: 0 });
  }
  Object.assign(g, { stage: 'watch', t: 0, aloft: 0, by: null });
}

// ---------------------------------------------------------------------------------------------------------------------

const VIOLET = '#a878ff';
const DEEP = '#4a2a9a';
/** Over your head and coming down: a ring for how long there is, and all that's loose in the air going the same way. */
defineAct('gravity.close', CLOSES + 0.1, () => {
  const { sim, p, c } = st;
  const g = sim.battle?.gravity;
  if (on(0)) sound('charge', p.x, p.z, 60, 0.9);
  if (!g || g.stage !== 'close') return;
  const k = Math.min(1, g.t / CLOSES);
  const top = p.y + 6.5 - 4 * easeIn(k);
  prop(0, 'circle', p.x, top, p.z, 2.6, 0.5 + 0.5 * k, VIOLET);
  prop(1, 'circle', p.x, top + 0.05, p.z, 2.6 * (1 + 1.6 * (1 - k)), 0.85, VIOLET);
  prop(2, 'circle', p.x, sim.arena.heightAt(p.x, p.z) + 0.12, p.z, 1.6, 0.35 + 0.4 * k, VIOLET);
  beats(0, CLOSES, 26, (i) => {
    const a = rnd(i, 1) * Math.PI * 2;
    const r = 0.6 + 2 * rnd(i, 2);
    card({ tile: 'glint', x: p.x + Math.sin(a) * r, y: top, z: p.z + Math.cos(a) * r, size: 0.5, life: 0.35, vy: -14, color: VIOLET, hot: 0.6 });
  });
  // (And whose doing it is.)
  const u = c.victims[0]?.u;
  if (u && u.state !== 'dead') prop(3, 'circle', u.x, u.y + 0.12, u.z, 1.3 * u.def.scale * (0.8 + 0.2 * Math.sin(st.t * 14)), 0.8, VIOLET);
});
/** ...on nothing. */
defineAct('gravity.lost', 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('barrier_break', x, z, 50, 0.5);
  sparks(x, y + 2.4, z, 26, 6, { life: 0.6, size: 0.3, color: VIOLET, fadeTo: DEEP, drag: 2 });
});
/** ...on you: and it's on you for as long as it lasts, round your feet, with the last of it going as it lifts. */
defineAct('gravity.weigh', WEIGHED + 0.3, () => {
  const { p } = st;
  if (on(0)) {
    sound('cast_dark', p.x, p.z, 60, 1);
    light(p.x, p.y + 2, p.z, 8, 16, 0.3);
  }
  const left = p.weighed ?? 0;
  if (left <= 0 || p.down > 0) return;
  const y = p.y + 0.1;
  const a = Math.min(1, left * 2);
  prop(0, 'circle', p.x, y, p.z, 1.25, 0.75 * a, VIOLET);
  // (How long there is of it.)
  prop(1, 'circle', p.x, y + 0.03, p.z, 0.25 + (left / WEIGHED), 0.6 * a, VIOLET);
  beats(0, WEIGHED, 9, (i) => {
    const w = rnd(i, 1) * Math.PI * 2;
    card({ tile: 'glint', x: p.x + Math.sin(w) * 0.9, y: p.y + 2.4, z: p.z + Math.cos(w) * 0.9, size: 0.34, life: 0.4, vy: -6, color: VIOLET, hot: 0.5, alpha: a });
  });
});
defineAct('gravity.land', 0.9, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('hit_heavy', x, z, 60, 1);
  shake(0.5);
  ringOut(x, z, 0.6, 6, 0.35);
  floor('crackle', x, z, 3, 0.9, { alpha: 0.7 });
  sparks(x, y + 0.2, z, 30, 7, { life: 0.7, size: 0.4, color: '#d8c8a8', fadeTo: DEEP, gravity: 12, drag: 1.2 });
  light(x, y + 1, z, 7, 14, 0.2);
});
