/* You and Perrin, in on the same great move (see duets.ts): when he can be, and where there's the room for it. The scene itself is
   backtoback.ts; sim.ts begins it, and sees to what it's worth. */
import type { Obstacle } from './arena';
import type { Cut, CutFriend } from './cutaway';
import { awaits } from './rival';
import type { Sim, Unit } from './sim';

/** As far off as he can be and still get to you in a bolt of lightning. */
const NEAR = 30;
/** Gone altogether, in the middle of a leap of his own (see `u.leap` in rook.ts). */
const GONE = 40;

/** Perrin, if he's beside you on this job: on his feet, and not away in the sky, nor in the middle of telling you something. */
export function atYourSide(sim: Sim): Unit | null {
  const r = sim.battle?.rival;
  const u = r?.rook;
  if (!r || !u?.rook || r.call.side !== 'ally' || u.team !== 0 || u.state === 'dead') return null;
  if (u.rook.role !== 'fight' || r.knee > 0 || u.down > 0 || u.rook.king || u.rook.arb || awaits(r)) return null;
  if ((u.leap ?? 0) > GONE || !sim.units.includes(u)) return null;
  return Math.hypot(u.x - sim.player.x, u.z - sim.player.z) < NEAR ? u : null;
}

/** How far short of what they're fighting the two of them stand, for something this big; and how far back they come out of it. */
export const standsOff = (size: number) => (size > 1.7 ? 3.1 : 2.5) + 0.6 * size;
export const endsAt = (size: number) => standsOff(size) + 7.4;

/** In the way: something to fall over, or stood in front of the lens. (What'll break is knocked down for them, but it's left lying about.) */
const blocks = (o: Obstacle, r: number) => !o.broken && o.h > 0.4 && o.r > 0 && r < 60;

/** The way in with the most room: which way they'd be facing for it (near enough `yaw`, if it's all one), and which side it can be seen
    from. Nothing in it stands inside a house, and there isn't a hill in front of the lens. */
export function wayIn(sim: Sim, x: number, z: number, size: number, yaw: number): { yaw: number; side: 1 | -1 } {
  const { arena } = sim;
  const near = arena.obstacles.filter((o) => blocks(o, Math.hypot(o.x - x, o.z - z)));
  const g = arena.heightAt(x, z);
  const M = -standsOff(size);
  const E = -endsAt(size);
  let best: { yaw: number; side: 1 | -1 } = { yaw, side: 1 };
  let least = Infinity;
  for (let i = 0; i < 12; i++) {
    const a = yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 6);
    const [sx, cz] = [Math.sin(a), Math.cos(a)];
    for (const side of [1, -1] as const) {
      // (Where they stand; and where the lens does, that only has to be out in the open.)
      let bad = 0.35 * Math.ceil(i / 2) + (side < 0 ? 0.1 : 0);
      for (const [d, e, r, k] of [[M, 0, 2.6, 6], [M - 3, 0, 1.6, 4], [E, 0, 2.2, 6], [E + 2.5, 0, 1.4, 3], [M, 6 * side, 1.8, 3], [M - 1, 9.5 * side, 1.5, 3], [0, 13 * side, 2, 2], [-3, 20 * side, 2.5, 2], [E - 4, 2 * side, 1.5, 3]]) {
        const [px, pz] = [x + sx * d + cz * e, z + cz * d - sx * e];
        for (const o of near) {
          const gap = Math.hypot(o.x - px, o.z - pz) - o.r - r;
          if (gap < 0) bad += k * (o.hp === undefined ? 1 : 0.6);
        }
        bad += 0.5 * Math.max(0, Math.abs(arena.heightAt(px, pz) - g) - 0.6);
        if (!arena.round && (Math.abs(px) > arena.halfX - 3 || Math.abs(pz) > arena.halfZ - 3)) bad += k * 1.5;
        if (arena.ring && Math.hypot(px, pz) > arena.ring && Math.abs(e) < 1) bad += k;
      }
      if (bad < least) [least, best] = [bad, { yaw: a, side }];
    }
  }
  return best;
}

/** Take hold of him for it: whatever he was in the middle of is over with. */
export function joinsIn(sim: Sim, u: Unit, side: 1 | -1): CutFriend {
  const m = u.rook!;
  Object.assign(m, { move: 'rest', wait: 0.5, t: 0, step: 0, bolts: [], next: undefined });
  Object.assign(u, { state: 'move', timer: 0, leap: 0, roll: 0, dodge: 0, guard: 0, brace: 0, stun: 0, charge: 0, air: 0, vy: 0, kvx: 0, kvz: 0, moving: false, vx: 0, vz: 0, shocked: 0, frozen: 0, flash: 0 });
  sim.acts = sim.acts?.filter((a) => !a.id.startsWith('rook.'));
  // (This is his follow-up. He doesn't do the other as well.)
  sim.battle!.rival!.surge = sim.player.surge;
  return { u, full: 0, dealt: 0, hx: u.x, hy: u.y, hz: u.z, big: false, held: true, x: u.x, y: u.y, z: u.z, spin: 0, flat: false, scale: 1, iced: false, hidden: false, gait: null, side };
}

/** He's where it has him, whatever else is going on; and there's nothing can touch him (nor is he on fire, or any of that). */
export function holdsHim(sim: Sim, c: Cut, hp: number) {
  const f = c.friend!;
  if (f.tidy) (sim.arena.dug ??= []).push({ ...f.tidy, r: 2, flat: true, way: c.yaw, clear: 9 });
  f.tidy = undefined;
  Object.assign(f.u, { x: f.x, y: f.y, z: f.z, air: 0, vy: 0, kvx: 0, kvz: 0, down: 0, stun: 0, flash: 0, slow: 0, burn: 0, frozen: 0, shocked: 0 });
  f.u.hp = Math.max(f.u.hp, hp);
}
