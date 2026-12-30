/* Bosses that cast. The better ones know the same spells you do, and use them on you.

     small   one of their school's, where you're standing: a ring on the ground says where and how wide, and then it's
             the spell itself (its own script: see spells.ts), played from their side of it
     great   one of the great ones, that stops the world: they stand and call it, and a ring closes on you while they do.
             Be out of it when it shuts, or hit them hard enough that they lose the thread. Else you're in it (foecut.ts)

   Which boss knows what is in `knows`. The sim owns the world; this decides, and asks it through a `CastKit`. */
import { SPELLS } from '../engine/content';
import type { Element, SpellId } from '../engine/types';
import { beats, card, defineAct, dusk, easeIn, easeOut, light, on, prop, rnd, seg, shake, sm, sound, sparks, st } from './cutaway';
import type { Sim, Unit } from './sim';
import { round } from './wits';
import { felt, floor, ringOut } from './spells';

/** Its school's smaller spells: how wide the ring is, how long after it's drawn the spell begins, and what it's worth (of all the
 *  health of somebody who's ready for them: not of yours). */
interface Small {
  id: SpellId;
  wide: number;
  tell: number;
  worth: number;
}
const s = (id: SpellId, wide: number, tell: number, worth: number): Small => ({ id, wide, tell, worth });
export const SMALL: Record<Element, Small[]> = {
  fire: [s('meteor', 5, 0.5, 0.35), s('hellgate', 4.6, 0.75, 0.32)],
  frost: [s('blizzard', 5.2, 0.8, 0.32), s('frozencoffin', 3.6, 0.8, 0.32)],
  storm: [s('judgment', 4.4, 0.6, 0.35), s('tempestorb', 4.8, 0.7, 0.3)],
  arcane: [s('singularity', 4.8, 0.7, 0.32), s('starfall', 5.4, 0.6, 0.35)],
  earth: [s('titansthrow', 4.8, 0.4, 0.35), s('quicksand', 5.2, 0.5, 0.32)],
  wind: [s('downburst', 5, 0.7, 0.32), s('cyclone', 4.6, 0.8, 0.3)],
  shadow: [s('reaperstoll', 4.8, 0.7, 0.32), s('eclipse', 5.2, 0.5, 0.35)],
  light: [s('dawnlances', 4.8, 0.7, 0.32), s('thousandblades', 4.8, 0.6, 0.32)],
};
/** Its great one: the scene, what it's called, and how fast it's played (it's you that's waiting for it to be over). */
export interface Great {
  id: string;
  name: string;
  pace: number;
  worth: number;
}
export const GREAT: Record<Element, Great> = {
  fire: { id: 'sunfall', name: 'Sunfall', pace: 0.85, worth: 0.8 },
  frost: { id: 'tidewyrm', name: SPELLS.tidewyrm.name, pace: 1.3, worth: 0.85 },
  storm: { id: 'thunderfang', name: SPELLS.thunderfang.name, pace: 1.1, worth: 0.8 },
  arcane: { id: 'hundredpalms', name: SPELLS.hundredpalms.name, pace: 1.1, worth: 0.8 },
  earth: { id: 'gravemoon', name: SPELLS.gravemoon.name, pace: 1.4, worth: 0.91 },
  wind: { id: 'stillwind', name: SPELLS.stillwind.name, pace: 1.1, worth: 0.8 },
  shadow: { id: 'blackpyre', name: SPELLS.blackpyre.name, pace: 1.15, worth: 0.85 },
  light: { id: 'heavenpiercer', name: 'Heavenpiercer', pace: 1.1, worth: 0.8 },
};

/** How long they take to call one, how wide its ring is, and how much of their health it takes to stop them. */
export const CALL = 3;
export const CALL_WIDE = 13;
export const BREAKS = 0.05;
/** With how much of their health left they call one: the first, and a second if they know enough. */
const CALLS = [0.6, 0.25];
/** ...and somebody who's more than one school's worth of mage: a great one from each. */
const CALLS_ALL = [0.75, 0.5, 0.25];

export interface FoeCast {
  stage: 'none' | 'small' | 'call';
  t: number;
  wait: number;
  /** Which, and where it's coming down. */
  small: Small | null;
  x: number;
  z: number;
  /** Their health when they began to call it; how many they've called; how many small ones. */
  hp: number;
  greats: number;
  n: number;
  told?: boolean;
  /** What they're made of. */
  el: Element;
  /** A mage who never kept to one school: these, turn about, with hardly a breath between, and often two at a time. */
  schools?: Element[];
  /** That was the first of two. */
  again?: boolean;
}
export const makeCast = (el: Element): FoeCast => ({ el, stage: 'none', t: 0, wait: 6, small: null, x: 0, z: 0, hp: 0, greats: 0, n: 0 });

/** What a boss knows: nothing (0), its school's smaller spells (1), a great one (2), and time to call it twice (3). `step`: which
 *  step of the King's Stair they're on; else how hard the job is that they're at the end of. */
export const knows = (tier: number, step?: number) => (step !== undefined ? (step < 4 ? 0 : step < 8 ? 1 : step < 20 ? 2 : 3) : tier < 2 ? 0 : tier < 3 ? 1 : tier < 4 ? 2 : 3);

export interface CastKit {
  /** One of the smaller ones, from their side. `worth`: a share of all the health of somebody who's ready for them. */
  spell(id: SpellId, x: number, z: number, wide: number, worth: number): void;
  /** You're in it. */
  great(g: Great): void;
  act(id: string, o: { x: number; y: number; z: number; pow: number; rad?: number; targets?: Unit[] }): void;
  hint(text: string, sec: number): void;
  /** Wide open, for this long. */
  open(sec: number): void;
}

/** One step of it. True while they're in the middle of one (and doing nothing else). `free`: they've nothing else on just now. */
export function stepFoeCast(sim: Sim, f: FoeCast, u: Unit, dt: number, rank: number, free: boolean, kit: CastKit): boolean {
  const p = sim.player;
  const calls = f.schools ? CALLS_ALL : CALLS;
  const up = p.down <= 0 && !p.travel && !p.shade;
  const d = Math.hypot(p.x - u.x, p.z - u.z);
  f.t += dt;
  if (rank <= 0) return false;
  if (u.stun > 0 || u.air > 0) {
    // (Staggered out of it.)
    if (f.stage === 'call') {
      f.stage = 'none';
      f.wait = 5;
      kit.act('foecast.lost', { x: u.x, y: u.y, z: u.z, pow: 0 });
    } else if (f.stage === 'small') Object.assign(f, { stage: 'none', wait: 3 });
    return false;
  }
  const face = () => {
    u.yaw += Math.atan2(Math.sin(Math.atan2(p.x - u.x, p.z - u.z) - u.yaw), Math.cos(Math.atan2(p.x - u.x, p.z - u.z) - u.yaw)) * Math.min(1, 7 * dt);
    u.vx = u.vz = 0;
    u.moving = false;
  };
  if (f.stage === 'none') {
    const ready = free && (u.state === 'move' || u.state === 'recover') && u.charge <= 0 && up && d < 30;
    const due = rank >= 2 && f.greats < (f.schools?.length ?? rank - 1) && u.hp / u.maxHp <= calls[f.greats];
    if (up) f.wait -= dt;
    if (!ready || sim.cut || (f.wait > 0 && !(due && f.t > 2.5))) return false;
    f.t = 0;
    if (f.schools) f.el = f.schools[(due ? f.greats : f.n) % f.schools.length];
    if (due) {
      f.stage = 'call';
      f.greats++;
      f.hp = u.hp;
      u.target = 'player';
      Object.assign(u, { state: 'windup', timer: CALL + 0.1, swing: 0 });
      u.blows++;
      kit.act('foecast.call', { x: u.x, y: u.y, z: u.z, pow: 0, rad: CALL_WIDE, targets: [u] });
      kit.hint(`${GREAT[f.el].name}! Leave the ring, or hit hard to stop it!`, CALL);
      return true;
    }
    const all = SMALL[f.el];
    f.small = all[(f.schools ? Math.floor(f.n / f.schools.length) : f.n) % all.length];
    f.n++;
    f.stage = 'small';
    // (Where you are, and a little of where you're off to.)
    f.x = p.x + p.vx * 0.25;
    f.z = p.z + p.vz * 0.25;
    // (The best of them, if you're running one way and never stopping: where that'll have got you by the time it lands.)
    if ((sim.battle?.hunt?.stair ?? 0) > 20 && (sim.wits?.steady ?? 0) > 0.6 && (sim.wits?.pace ?? 0) > 3) Object.assign(f, round(sim, f.small.tell + 0.3));
    if (sim.arena.ring) {
      const k = Math.min(1, (sim.arena.ring - 1) / (Math.hypot(f.x, f.z) || 1));
      f.x *= k;
      f.z *= k;
    }
    u.target = 'player';
    Object.assign(u, { state: 'windup', timer: f.small.tell + 0.5, swing: 0 });
    u.blows++;
    kit.act('foecast.mark', { x: f.x, y: sim.arena.heightAt(f.x, f.z), z: f.z, pow: f.small.tell, rad: f.small.wide });
    if (!f.told) {
      f.told = true;
      kit.hint(`${SPELLS[f.small.id].name}! Get out of the ring.`, 2.5);
    }
    return true;
  }
  face();
  if (f.stage === 'small') {
    const m = f.small!;
    if (f.t - dt < m.tell && f.t >= m.tell) kit.spell(m.id, f.x, f.z, m.wide, m.worth);
    if (f.t >= m.tell + 0.5) {
      f.again = !!f.schools && !f.again;
      Object.assign(f, { stage: 'none', t: 0, wait: f.again ? 0 : f.schools ? 3 + 2 * sim.random() : 11 - 2 * rank + 3 * sim.random() });
      Object.assign(u, { state: 'move', timer: 0 });
    }
    return true;
  }
  // Calling a great one.
  if (u.hp <= f.hp - u.maxHp * BREAKS) {
    Object.assign(f, { stage: 'none', t: 0, wait: 8 });
    Object.assign(u, { state: 'move', timer: 0 });
    kit.act('foecast.lost', { x: u.x, y: u.y, z: u.z, pow: 0 });
    kit.hint('You stopped it! They’re wide open!', 3);
    kit.open(2.6);
    return true;
  }
  if (f.t < CALL) return true;
  Object.assign(f, { stage: 'none', t: 0, wait: 9 });
  Object.assign(u, { state: 'move', timer: 0 });
  // (Gone just as it shuts counts as gone.)
  if (up && d <= CALL_WIDE + 0.3 && !p.dash) kit.great(GREAT[f.el]);
  else {
    kit.act('foecast.lost', { x: u.x, y: u.y, z: u.z, pow: 0 });
    if (up) kit.hint('It closed on nothing! They’re wide open!', 3);
    kit.open(2.6);
  }
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------

const WARN = '#ff9a3a';
/** Where one of the smaller ones is coming down (`pow`: how long till it begins; it's a moment more till it lands). */
defineAct('foecast.mark', 2.4, () => {
  const { ax: x, ay: y, az: z, rad = 4 } = st.c;
  const T = (st.c.pow ?? 0.7) + 0.55;
  if (on(0)) sound('gather', x, z, 50, 0.6);
  if (st.t >= T + 0.25) return;
  const k = seg(0, T);
  const out = 1 - seg(T, T + 0.25);
  prop(0, 'circle', x, y + 0.1, z, rad, (0.45 + 0.55 * k) * out, WARN);
  prop(1, 'circle', x, y + 0.13, z, Math.max(0.2, rad * k), 0.75 * out);
  beats(0, T, 16, (i) => {
    const a = rnd(i, 1) * Math.PI * 2;
    card({ tile: 'glint', x: x + Math.sin(a) * rad, y: y + 0.2, z: z + Math.cos(a) * rad, size: 0.6, life: 0.5, vy: 2.4, hot: 0.7 });
  });
});

/** A great one being called: the ring round them, and a line coming in from its edge as the time goes. */
defineAct('foecast.call', CALL + 0.3, () => {
  const { c, t } = st;
  const u = c.victims[0]?.u;
  const { ax: x, ay: y, az: z, rad = CALL_WIDE } = c;
  if (on(0)) {
    sound('charge', x, z, 120, 1);
    c.mem[0] = 0;
  }
  // (Given up on, one way or the other: it goes out.)
  if (!u || u.state !== 'windup') c.mem[0] = Math.min(1, (c.mem[0] ?? 0) + st.dt * 5);
  const a = 1 - (c.mem[0] ?? 0);
  if (a <= 0) return;
  const k = seg(0, CALL);
  dusk(0.42 * a * sm(seg(0, 0.7)), '#0a0716');
  prop(0, 'circle', x, y + 0.1, z, rad, a * (0.75 + 0.25 * Math.sin(t * (6 + 12 * k))), WARN);
  prop(1, 'circle', x, y + 0.14, z, Math.max(0.3, rad * (1 - easeIn(k))), a * 0.9);
  prop(2, 'pillar', x, y, z, 1.1 + 0.5 * k, 0.5 * a * easeOut(seg(0, 0.8))).h = 16 * easeOut(seg(0, 1));
  prop(3, 'circle', x, y + 6 + 1.5 * k, z, 2 + 5 * easeOut(k), 0.9 * a);
  beats(0, CALL - 0.1, 9 + 16 * k, (i) => {
    const w = rnd(i, 1) * Math.PI * 2;
    const r = rad * (0.3 + 0.7 * rnd(i, 2));
    card({ tile: 'wisp', x: x + Math.sin(w) * r, y: y + 0.4, z: z + Math.cos(w) * r, size: 0.9 + rnd(i, 3), life: 0.8, vy: 3 + 5 * k, rot: i, hot: 0.6, alpha: 0.7 });
  });
  beats(0.6, CALL - 0.1, 2 + k, () => {
    ringOut(x, z, rad * 1.02, rad * 0.35, 0.5, { alpha: 0.5 });
    shake(0.2 * felt(x, z) * (0.5 + k));
  });
  light(x, y + 5, z, 3 + 5 * k, 22, 0.1);
});

/** ...and lost. */
defineAct('foecast.lost', 0.8, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('barrier_break', x, z, 80, 0.9);
  ringOut(x, z, 2, 16, 0.5);
  floor('crackle', x, z, 5, 0.8, { alpha: 0.7 });
  sparks(x, y + 3, z, 40, 9, { life: 0.8, size: 0.36, color: '#ffffff', fadeTo: st.c.color, gravity: 7, drag: 1.4 });
  light(x, y + 3, z, 8, 18, 0.25);
});
