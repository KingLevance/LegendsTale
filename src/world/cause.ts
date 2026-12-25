/* Hollin, the night the Sundering's given its cause (act four; what's said is in engine/story.ts). A village at the foot
   of Frostmark Pass, five houses, and raiders in Aurelian coats who aren't Aurelian.

     overthrow   they come at it from all round, three lots of them, and some have torches: those don't stop to fight. Any
                 that gets to a house and is let stand there burns it. Lose all five and it's lost.
     uphold      you're wearing one of the coats. Stand at a house and it burns. The village fights you for each.

   Then Perrin gets there, and sees what there is to see. The sim runs it (`stepCause`). */
import { HOLLIN, type Path } from '../engine/story';
import type { Obstacle } from './arena';
import { beats, card, defineAct, light, rnd, seg, sound, sparks, st } from './cutaway';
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
  stage: 'raid' | 'end' | 'after' | 'done';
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
}
export interface CauseKit {
  /** So many of the other side, from all round (or from up the hill). */
  raid(n: number, big: boolean): Unit[];
  called(): number;
  /** It's alight. */
  burn(o: Obstacle): void;
  rook(x: number, z: number): Unit;
  remove(u: Unit): void;
  /** Whoever's left of the other side makes off. */
  scatter(): void;
  act(id: string, x: number, z: number, u?: Unit): void;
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
});
const quiet = (r: Rival) => !r.line && !r.queue.length;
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
        if (h.o.fire || h.o.broken) h.hold = LIGHT;
        const d = Math.hypot(h.o.x - p.x, h.o.z - p.z) - h.o.r;
        if (here && d < NEAR) h.hold += dt;
        else if (h.hold < LIGHT) h.hold = 0;
        if (h.hold >= LIGHT) {
          lose(h);
          const gone = s.houses.length - standing(s);
          if (gone === 1) sayNext(r, said.second);
          if (gone === 3) sayNext(r, said.third);
          if (standing(s)) kit.raid(gone === 4 ? 4 : 3, gone === 3);
          continue;
        }
        if (d < nd) {
          nd = d;
          near = h;
        }
      }
      if (near) {
        hint(nd < NEAR ? 'Setting it alight...' : `Get to a house and stand by it · ${Math.max(5, Math.round(nd / 5) * 5)} m`);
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
