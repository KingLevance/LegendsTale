/* Hollin, the night the Sundering's given its cause (act four; what's said is in engine/story.ts). A village at the foot
   of Frostmark Pass, five houses, and raiders in Aurelian coats who aren't Aurelian.

     overthrow   they come at it from all round, three lots of them, and some have torches: those don't stop to fight. Any
                 that gets to a house and is let stand there burns it. Lose all five and it's lost.
     uphold      you're wearing one of the coats. Stand at a house and it burns. The village fights you for each, till Perrin's
                 there: he knows your magic, so there's to be no more of it.

   Then Perrin's in front of you, and sees what there is to see. (And, if it's you in the coat, comes after you: chase.ts.) The sim runs it (`stepCause`). */
import { HOLLIN, HUNTED, type Path } from '../engine/story';
import type { Obstacle } from './arena';
import { type Chase, type ChaseKit, makeChase, SMOKE, stepChase } from './chase';
import { beats, card, defineAct, light, on, propTo, rnd, seg, shake, sound, sparks, st, streak } from './cutaway';
import { say, sayNext, type Rival } from './rival';
import { ARRIVE } from './rook';
import type { Sim, Unit } from './sim';
import { landed } from './wings';

export interface House {
  o: Obstacle;
  /** Alight, or gone; and how long somebody's stood at it with a torch. */
  lost: boolean;
  hold: number;
}
export interface Cause {
  path: Path;
  /** (`hunt`, `held`: uphold only. He's after you; and he's got you.) */
  stage: 'raid' | 'end' | 'hunt' | 'held' | 'after' | 'done';
  t: number;
  /** The middle of the village. */
  x: number;
  z: number;
  houses: House[];
  wave: number;
  pause: number;
  /** Who has a torch, and which house it's for. */
  torches: { u: Unit; i: number }[];
  /** Nothing left standing. */
  failed: boolean;
  /** Perrin's about, and he'd know you by anything you cast: no spells, no weapon, no dashing off. */
  hush: boolean;
  chase: Chase | null;
}
export interface CauseKit extends ChaseKit {
  /** You can hardly move, for so long. */
  hold(sec: number): void;
  /** So many of the other side, from all round (or from up the hill). */
  raid(n: number, big: boolean): Unit[];
  called(): number;
  /** It's alight. */
  burn(o: Obstacle): void;
  rook(x: number, z: number): Unit;
  remove(u: Unit): void;
  /** Whoever's left of the other side makes off. */
  scatter(): void;
  feed(text: string): void;
}

const WAVES = [
  [7, 1],
  [9, 2],
  [10, 3],
];
const TORCH = 4.5;
const LIGHT = 1.3;
const NEAR = 3.4;
const FROM = 24;

export const makeCause = (path: Path, houses: Obstacle[]): Cause => ({
  path,
  stage: 'raid',
  t: 0,
  x: houses.reduce((n, o) => n + o.x, 0) / houses.length,
  z: houses.reduce((n, o) => n + o.z, 0) / houses.length,
  houses: houses.map((o) => ({ o, lost: false, hold: 0 })),
  wave: 0,
  pause: 3,
  torches: [],
  failed: false,
  hush: false,
  chase: null,
});
const quiet = (r: Rival) => !r.line && !r.queue.length;
/** Nobody's fighting, or running: what's said waits for you. */
export const calmCause = (s: Cause) => s.stage !== 'raid' && s.stage !== 'hunt';
export const standing = (s: Cause) => s.houses.filter((h) => !h.lost).length;

export function stepCause(s: Cause, r: Rival, sim: Sim, dt: number, kit: CauseKit): { x: number; z: number } | null {
  const p = sim.player;
  const said = HOLLIN[s.path];
  const up = s.path === 'uphold';
  const here = p.down === 0 && !p.travel;
  s.t += dt;
  const hint = (text: string, time = 0.5) => Object.assign(r, { hint: text, hintLeft: time });
  if (s.stage === 'raid') {
    if (r.said === 0) {
      if (!here || !landed(p)) return null;
      r.said = 1;
      say(r, said.hello);
    }
    const lose = (h: House) => {
      h.lost = true;
      kit.burn(h.o);
      const left = standing(s);
      kit.feed(up ? (left ? `${left} to go.` : 'That’s all of them.') : left ? `They’ve got a house! ${left} left standing.` : 'There’s nothing left of Hollin.');
    };
    if (up) {
      if (s.wave === 0 && here) {
        s.wave = 1;
        kit.raid(7, false);
      }
      let near: House | null = null;
      let nd = Infinity;
      for (const h of s.houses) {
        if (h.lost) continue;
        // (Your own spells do for a house as well as a torch would.)
        if ((h.o.fire || h.o.broken) && !s.hush) h.hold = LIGHT;
        const d = Math.hypot(h.o.x - p.x, h.o.z - p.z) - h.o.r;
        if (here && d < NEAR) h.hold += dt;
        else if (h.hold < LIGHT) h.hold = 0;
        if (h.hold >= LIGHT) {
          lose(h);
          const gone = s.houses.length - standing(s);
          if (gone === 1) sayNext(r, said.second);
          if (gone === 3) {
            // (He's only up the hill.)
            sayNext(r, said.third);
            s.hush = true;
            s.t = 0;
            kit.scatter();
            kit.feed('Perrin’s here, and he knows your magic. No more spells!');
          }
          if (gone < 3) kit.raid(3, false);
          continue;
        }
        if (d < nd) {
          nd = d;
          near = h;
        }
      }
      if (near) {
        hint(s.hush && s.t < 7 && nd >= NEAR ? 'No more spells! Perrin knows your magic.' : nd < NEAR ? 'Setting it alight...' : `Get to a house and stand by it · ${Math.max(5, Math.round(nd / 5) * 5)} m`);
        return null;
      }
      if (!here || !quiet(r) || s.houses.some((h) => h.hold < LIGHT) || !landed(p)) return null;
      kit.scatter();
    } else {
      s.torches = s.torches.filter((q) => q.u.state !== 'dead');
      for (const q of s.torches) {
        let h = s.houses[q.i];
        if (h.lost) {
          // On to the next nearest.
          const next = s.houses.filter((o) => !o.lost).sort((a, b) => Math.hypot(a.o.x - q.u.x, a.o.z - q.u.z) - Math.hypot(b.o.x - q.u.x, b.o.z - q.u.z))[0];
          if (!next) break;
          h = next;
          q.i = s.houses.indexOf(h);
        }
        q.u.going = { x: h.o.x, z: h.o.z, near: h.o.r + 1.4 };
        if (Math.hypot(h.o.x - q.u.x, h.o.z - q.u.z) < h.o.r + 2.4 && q.u.stun <= 0 && q.u.down <= 0 && (h.hold += dt) > TORCH) lose(h);
      }
      if (!standing(s)) {
        s.failed = true;
        return null;
      }
      const left = kit.called();
      if (left) {
        hint(s.torches.length ? `Stop the ones with torches! ${s.torches.length} left` : 'Drive them off', 0.5);
        s.pause = 3;
        return null;
      }
      if (!here || (s.pause -= dt) > 0) return null;
      if (s.wave < WAVES.length) {
        const [n, torches] = WAVES[s.wave++];
        const men = kit.raid(n, s.wave === WAVES.length);
        const homes = s.houses.map((h, i) => ({ h, i })).filter((q) => !q.h.lost);
        s.torches = men.filter((u) => u.def.kind === 'soldier').slice(0, torches).map((u, i) => ({ u, i: homes[(i * 2 + s.wave) % homes.length].i }));
        for (const q of s.torches) q.u.torch = true;
        if (s.wave === 2) sayNext(r, said.second);
        if (s.wave === 3) sayNext(r, said.third);
        return null;
      }
      if (!quiet(r) || !landed(p)) return null;
    }
    r.hintLeft = 0;
    // Perrin, in front of you (and to one side, so you aren't in the way of them).
    const u = kit.rook(p.x + Math.sin(p.yaw) * 5.5 + Math.cos(p.yaw) * 3, p.z + Math.cos(p.yaw) * 5.5 - Math.sin(p.yaw) * 3);
    r.rook = u;
    u.leap = FROM;
    u.rook!.mark = { x: p.x, z: p.z };
    kit.act('rook.arrive', u.x, u.z);
    s.stage = 'end';
    s.t = 0;
    // (The camera looks a little to the right of them, or you'd be standing in the way.)
    const a = Math.atan2(u.x - p.x, u.z - p.z) - 0.6;
    return { x: p.x + Math.sin(a) * 7, z: p.z + Math.cos(a) * 7 };
  }
  const u = r.rook;
  if (s.stage === 'end' && u) {
    u.rook!.mark = { x: p.x, z: p.z };
    u.leap = s.t < ARRIVE ? FROM * Math.min(1, Math.max(0, (ARRIVE - s.t) / 0.22)) : 0;
    if (s.t < ARRIVE) return null;
    if (r.said === 1) {
      r.said = 2;
      r.outcome = 'met';
      say(r, said.end);
      return null;
    }
    if (!quiet(r)) return null;
    if (up) {
      s.stage = 'hunt';
      s.chase = makeChase(s.x, s.z);
      return null;
    }
    kit.act('rook.vanish', u.x, u.z, u);
    s.stage = 'after';
    s.t = 0;
  } else if (s.stage === 'hunt' && u) {
    const c = s.chase!;
    const was = c.stage;
    stepChase(c, r, sim, dt, kit);
    // (The way you're to go, as it clears.)
    if (was === 'fell' && c.stage === 'hunt') return c.banks[1];
    if (c.stage !== 'away') return null;
    s.stage = 'held';
    s.t = 0;
    s.pause = 0;
    kit.act('cause.gone', u.x, u.z);
    const from = c.banks[c.banks.length - 1];
    const d = Math.hypot(c.out.x - from.x, c.out.z - from.z);
    kit.put(u, p.x + ((c.out.x - from.x) / d) * 1.7, p.z + ((c.out.z - from.z) / d) * 1.7);
    u.rook!.home = { x: u.x, z: u.z };
    kit.act('cause.here', u.x, u.z);
    say(r, HUNTED.held);
    return { x: u.x, z: u.z };
  } else if (s.stage === 'held' && u) {
    // By the coat.
    kit.hold(0.2);
    u.rook!.mark = { x: p.x, z: p.z };
    const cry = HUNTED.held[2][1];
    const last = s.houses.reduce((a, b) => (Math.hypot(a.o.x - p.x, a.o.z - p.z) < Math.hypot(b.o.x - p.x, b.o.z - p.z) ? a : b)).o;
    if (r.line === cry && !s.pause) {
      s.pause = 1;
      kit.act('cause.fall', last.x, last.z);
      return { x: last.x, z: last.z };
    }
    // (He looks round at it.)
    if (r.line === cry || r.line === HUNTED.held[3]) u.rook!.mark = { x: last.x, z: last.z };
    if (!quiet(r)) return null;
    kit.act('rook.vanish', u.x, u.z, u);
    s.stage = 'after';
    s.t = 0;
  } else if (s.stage === 'after') {
    if (u && s.t > 0.2) {
      kit.remove(u);
      r.rook = null;
      say(r, said.after);
    }
    if (!u && s.t > 1 && quiet(r)) s.stage = 'done';
  }
  return null;
}

export function causeLabel(s: Cause): string {
  if (s.stage === 'hunt') return 'Get away from Perrin';
  const n = standing(s);
  return s.path === 'uphold' ? `Houses alight: ${s.houses.length - n} of ${s.houses.length}` : `Houses standing: ${n} of ${s.houses.length}`;
}

/** A house well alight: up the walls, out of the roof, and the smoke going up over the hill. */
const BURN = 60;
defineAct('cause.fire', BURN, () => {
  const { ax: x, ay: y, az: z } = st.c;
  // (`rad`, `count`: how wide it is, and how tall.)
  const R = st.c.rad ?? 4;
  const H = st.c.count ?? 9;
  const k = Math.min(1, 0.35 + st.t / 5) * (1 - 0.6 * seg(24, 40)) * (1 - seg(BURN - 8, BURN));
  // (It comes down to a heap of itself.)
  const tall = H * (0.95 - 0.7 * seg(16, 19));
  beats(0, BURN, BURN * 4, (i) => {
    // (Round the walls it comes out of, and up through the roof.)
    const roof = i % 3 === 0;
    const a = i * 2.4 + rnd(i);
    const out = R * (roof ? 0.35 : 1.15);
    const fx = x + Math.sin(a) * out;
    const fz = z + Math.cos(a) * out;
    const up = y + (roof ? tall * 0.75 : rnd(i, 2) * tall * 0.35);
    card({ book: 'fire', loop: 22, phase: i * 5, x: fx, y: up, z: fz, size: (roof ? 6.5 : 4.4 + rnd(i, 3) * 2) * k, tall: 1.35, life: 1.7, hold: 0.7, face: 'stand', color: i % 2 ? '#ffb060' : '#ff8a3c', hot: 0.8 });
    if (i % 4 === 0) card({ tile: 'smoke', smoke: true, x: x + rnd(i, 5) * 2 - 1, y: y + tall + 2.5, z, size: 6 * k, grow: 2.2, life: 4, vy: 4, vx: 1.2, rot: a, color: '#2a2530', alpha: 0.6 });
    sparks(fx, up + 2, fz, 4, 2.6, { life: 2, size: 0.24, color: '#ffe0a0', fadeTo: '#ff4a10', gravity: -4, drag: 0.8 });
    if (i % 2 === 0) light(x + Math.sin(a) * R * 1.5, y + 4, z + Math.cos(a) * R * 1.5, (14 + 5 * rnd(i, 4)) * k, 36, 0.8, '#ff8a3a');
    if (i % 18 === 0) sound('cast_fire', x, z, 50, 0.35);
  });
});

/** Down comes a roof, or the best part of one: a crack, a crash, and smoke over everything. */
defineAct('cause.fall', 3, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) {
    sound('rootcreak', x, z, 90, 1);
    sound('charge', x, z, 40, 0.5);
  }
  if (on(0.35)) {
    sound('boom', x, z, 90, 1);
    sound('hit_heavy', x, z, 70, 0.9);
    shake(0.7);
    light(x, y + 3, z, 26, 34, 0.7, '#ff8a3a');
    sparks(x, y + 2, z, 40, 9, { life: 1.4, size: 0.3, color: '#ffe0a0', fadeTo: '#ff4a10', gravity: -9, drag: 0.8 });
    for (let i = 0; i < 7; i++) card({ book: 'fire', loop: 22, phase: i * 5, x: x + Math.sin(i * 0.9) * 2.4, y, z: z + Math.cos(i * 0.9) * 2.4, size: 3.6 + rnd(i) * 2, tall: 1.4, life: 2.2, hold: 0.6, face: 'stand', color: '#ff9a48', hot: 0.8 });
  }
  beats(0.35, 1.6, 16, (i) => card({ tile: 'smoke', smoke: true, x: x + (rnd(i) - 0.5) * 9, y: y + 1 + rnd(i, 2) * 3, z: z + (rnd(i, 3) - 0.5) * 9, size: 5, grow: 2.2, life: 2.6, vy: 0.8, rot: i * 2.4, color: '#4a4550', alpha: 0.7 }));
});
/** A bank of it, lying along the snow: to be seen from the last one, and stood in. */
defineAct('cause.smoke', 5, () => {
  const { ax: x, ay: y, az: z } = st.c;
  beats(0, 5, 15, (i) => {
    const a = i * 2.4 + rnd(i) * 0.8;
    const out = SMOKE * (0.25 + 0.7 * rnd(i, 2));
    card({ tile: 'smoke', smoke: true, x: x + Math.sin(a) * out, y: y + 0.7 + rnd(i, 3) * 1.7, z: z + Math.cos(a) * out, size: 4.6, grow: 1.35, even: true, life: 5.2, hold: 0.5, vy: 0.16, vx: 0.2, rot: a, spin: i % 2 ? 0.08 : -0.08, color: i % 3 ? '#8a8494' : '#a08c88', alpha: 0.5 });
  });
});
const STORM = '#b48cff';
/** He's seen you: the light draws in on you, and the storm gathers in the spear. */
defineAct('cause.fix', 0.75, () => {
  const u = st.c.victims[0]?.u;
  if (!u) return;
  if (on(0)) sound('charge', u.x, u.z, 60, 0.9);
  const k = seg(0, 0.75);
  const [sx, sz] = [Math.sin(u.yaw), Math.cos(u.yaw)];
  propTo(0, 'beam', u.x + sx, u.y + 1.4, u.z + sz, u.x + sx * 16, u.y + 1, u.z + sz * 16, 0.05 + 0.14 * k, 0.35 + 0.6 * k, STORM).m = 2;
  if (on(0.05)) light(u.x, u.y + 2, u.z, 10, 20, 0.7, STORM);
});
/** Gone from here, and there. (One streak of it, and you've missed him.) */
defineAct('cause.gone', 0.3, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sparks(x, y + 1.2, z, 12, 7, { life: 0.35, size: 0.24, color: '#ffffff', fadeTo: STORM, gravity: 1, drag: 3 });
  streak(x, y + 0.2, z, x, y + 4, z, 0.3, 0.22, '#e6d8ff');
});
defineAct('cause.here', 0.4, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (!on(0)) return;
  sound('cast_lightning', x, z, 60, 0.7);
  card({ tile: 'arcs', x, y: y + 1.2, z, size: 3.4, grow: 1.5, life: 0.3, color: STORM, hot: 0.9 });
  sparks(x, y + 1, z, 18, 9, { life: 0.45, size: 0.26, color: '#ffffff', fadeTo: STORM, gravity: -3, drag: 3 });
  light(x, y + 2, z, 12, 24, 0.35, STORM);
});
