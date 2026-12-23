/* Which way to go. In Magacia, to whoever the quest you're following wants you to see; on a contract, to whatever's next
   to be dealt with. (How it's drawn on the ground is in guideview.ts.) */
import type { Goal } from '../engine/goal';
import { whoAt } from './arena';
import type { Sim } from './sim';

export interface Way {
  x: number;
  z: number;
  color: string;
  /** Near enough to see it for yourself: no arrow within this. */
  near: number;
}
const FIELD = '#ffd24a';

/** Where it points just now, or null for no arrow. */
export function wayOf(sim: Sim, goal: Goal | null): Way | null {
  const p = sim.player;
  if (sim.cut || p.travel || p.down > 0) return null;
  if (sim.arena.kind === 'hub') {
    if (!goal) return null;
    const at = sim.arena.stations;
    const inside = sim.arena.school;
    const yard = sim.arena.yard;
    if (goal.who === 'yard' && yard) return { x: yard.x, z: yard.z, color: goal.color, near: yard.r };
    // (Inside a school there's its teacher, or the way out.)
    const s = inside
      ? (inside === goal.who && at.find((q) => q.id === 'teacher')) || at.find((q) => q.id === 'leave')
      : (goal.who === 'rook' ? at.find((q) => q.id === 'rook') : at.find((q) => whoAt(q) === goal.who)) || at.find((q) => q.id === 'contracts');
    return s ? { x: s.x, z: s.z, color: goal.color, near: 4 } : null;
  }
  const b = sim.battle;
  // (Not in the exam, where you're told; nor after Speaker Rime, where finding her's the point; nor with the King, who's
  // in front of you.)
  if (!b || b.result || b.exam || b.stalk || b.king) return null;
  const to = (o: { x: number; z: number }, near: number): Way => ({ x: o.x, z: o.z, color: FIELD, near });
  const nearest = <T extends { x: number; z: number }>(all: T[]): T | null => {
    let best: T | null = null;
    let bd = Infinity;
    for (const o of all) {
      const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2;
      if (d < bd) [bd, best] = [d, o];
    }
    return best;
  };
  const foes = () => sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !((u.down ?? 0) > 0));
  // (A hunt's about one thing: where it is, and then it.)
  if (b.hunt && !b.hunt.who) return to(b.hunt.lair, 6);
  if (b.hunt?.who && b.hunt.who.state !== 'dead') return to(b.hunt.who, 12);
  if (b.sunder?.stage === 'posts') {
    const post = nearest(b.sunder.posts.filter((q) => !q.done));
    if (post) return to(post, 5);
  }
  if (b.siege?.stage === 'case') return to(b.siege, 3);
  const torch = b.cause && nearest(b.cause.torches.map((q) => q.u).filter((u) => u.state !== 'dead'));
  if (torch) return to(torch, 10);
  const turned = !!b.siege?.turned || !!b.sunder && b.sunder.stage !== 'posts';
  if (b.points.length && !turned) {
    const banner = nearest(b.points.filter((q) => q.owner !== 0));
    if (banner) return to(banner, 9);
  }
  const foe = nearest(foes());
  return foe && to(foe, 14);
}
