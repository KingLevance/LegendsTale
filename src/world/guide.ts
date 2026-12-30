/* Which way to go. In Magacia, to whoever the quest you're following wants you to see; on a contract, to whatever's next
   to be dealt with; and a few words of what that is. (How it's drawn is in guideview.ts.) */
import type { Goal } from '../engine/goal';
import { whoAt } from './arena';
import { chaseWay } from './chase';
import { nightWay } from './night';
import { hushed } from './stalk';
import type { Sim } from './sim';

export interface Way {
  x: number;
  z: number;
  /** What's there to be done, in a few words. */
  say: string;
  /** Near enough to see it for yourself: no arrow within this. */
  near: number;
}

/** Where it points just now, or null for no arrow. */
export function wayOf(sim: Sim, goal: Goal | null): Way | null {
  const p = sim.player;
  if (sim.cut || p.travel || p.down > 0) return null;
  if (sim.arena.kind === 'hub') {
    // (Your bag's on the screen, and not out there: see HubHud.)
    if (!goal || goal.who === 'bag') return null;
    const at = sim.arena.stations;
    // (Lantern House: up to your own door, and in to the desk; or to Perrin's; or Venn's, and in.)
    const { lodge } = sim.arena;
    const housed = goal.who === 'tansy' || goal.who === 'desk' || goal.who === 'door' || goal.who === 'study' || goal.who === 'tuck';
    const to = lodge && at.find((q) => q.id === (!housed ? 'leave' : lodge.place === 'room' ? (goal.who === 'desk' ? 'desk' : 'leave') : lodge.place === 'study' ? (goal.who === 'study' ? 'venn' : 'leave') : lodge.place === 'pets' ? (goal.who === 'tuck' ? 'tuck' : 'leave') : goal.who === 'tuck' ? 'petroom' : goal.who === 'study' ? 'study' : goal.who === 'desk' ? 'mine' : goal.who === 'door' ? 'neighbor' : 'tansy'));
    const inside = sim.arena.school ?? ((sim.arena.tower || sim.arena.cellar ? 'arbiter' : sim.arena.cells && 'cells'));
    const yard = sim.arena.yard;
    if (goal.who === 'yard' && yard) return { x: yard.x, z: yard.z, say: 'Hit a dummy in the training yard', near: yard.r };
    // (Inside a school there's its teacher, or the way out.)
    const s = to ?? (inside
      ? (inside === goal.who && at.find((q) => q.id === 'teacher' || q.id === 'arbiter' || q.id === 'cellar' || q.id === 'seal' || (q.id === 'inmate' && q.who === 'rime'))) || at.find((q) => q.id === 'leave')
      : (goal.who === 'rook' ? at.find((q) => q.id === 'rook') : at.find((q) => (housed ? q.id === 'lodge' : whoAt(q) === goal.who))) || at.find((q) => q.id === 'contracts'));
    // (Your pet's always about, so it's no reason not to be shown the way. In the Pet Room, whichever it is you've gone up to it.)
    if (!s || (sim.near && (sim.near.id !== 'pet' || sim.den))) return null;
    const say = s.id === 'leave' ? (sim.arena.cellar || sim.arena.cells ? 'Back up the stairs' : 'Out by the door') : s.id === 'cellar' ? 'Go down the stairs' : s.id === 'seal' ? (sim.arena.cellar === 'open' ? 'Go through the portal' : 'Look at the portal') : s.id === 'cells' ? 'Go down to the cells' : s.id === 'tower' ? 'Go into the Concord’s tower' : s.id === 'lodge' ? 'Go into Lantern House' : s.id === 'petroom' ? 'Go through the green door' : s.id === 'mine' ? 'Go up to your room' : s.id === 'study' ? 'Go into Venn’s room' : s.id === 'desk' ? 'Write to Perrin, at your desk' : s.id === 'neighbor' ? 'Slip it under Perrin’s door' : goal.board ? `Take “${goal.board}” at the Contract Board` : goal.who === 'rook' ? 'Talk to Perrin' : s.away ? `Go to the ${s.name}` : `Talk to ${s.keeper}`;
    return { x: s.x, z: s.z, say, near: 4 };
  }
  const b = sim.battle;
  // (Not in the exam, where you're told; nor after Speaker Rime, where finding her's the point; nor with the King, who's
  // in front of you.)
  // (Nor on the King's Stair, where there's only the one of them.)
  if (!b || b.result || b.exam || hushed(b.stalk) || b.king || b.climb) return null;
  // (Your blood's being read, where the arrow would be.)
  if (sim.acts?.some((a) => a.id === 'blooddraw')) return null;
  const to = (o: { x: number; z: number }, near: number, say: string): Way => ({ x: o.x, z: o.z, say, near });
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
  // (The nights between have scripts of their own, and know what's next.)
  if (b.night) {
    const next = nightWay(b.night, sim);
    if (next) return to(next.at, next.near, next.say);
    if (b.night.kind === 'records') return null;
  }
  // (Pell's feather first: it's by where you came down, and it's a moment's work.)
  if (b.feather && b.feather.read < 0) return to(b.feather, 2.6, b.feather.up < 0 ? 'Hang up Pell’s feather' : 'Stand still by the feather');
  // (A hunt's about one thing: where it is, and then it.)
  if (b.hunt && !b.hunt.who && !b.night) return to(b.hunt.lair, 6, b.hunt.def.seek);
  if (b.hunt?.who && b.hunt.who.state !== 'dead') return to(b.hunt.who, 12, `Beat ${b.hunt.def.name}`);
  if (b.sunder?.stage === 'posts') {
    const post = nearest(b.sunder.posts.filter((q) => !q.done));
    if (post) return to(post, 5, 'Put out the post');
  }
  if (b.siege?.stage === 'case') return to(b.siege, 3, 'Get the courier’s bag');
  if (b.siege?.stage === 'run') return to(b.siege.camp, 8, 'Take the bag back to camp');
  if (b.siege?.stage === 'meet' && b.siege.captain) return to(b.siege.captain, 4, 'Show the League’s captain');
  if (b.siege?.stage === 'cross' && b.siege.marshal) return to(b.siege.marshal, 4, 'Show Drakmoor’s marshal');
  if (b.siege && (b.siege.stage === 'reading' || b.siege.stage === 'home' || (b.siege.day === 2 && !b.siege.turned))) return null;
  if (b.cause?.path === 'uphold') {
    const c = b.cause;
    const house = c.stage === 'raid' && nearest(c.houses.filter((h) => !h.lost).map((h) => h.o));
    if (house) return to(house, house.r + 3.4, 'Burn the house');
    const next = c.chase && chaseWay(c.chase);
    return next ? to(next.at, next.near, next.say) : null;
  }
  const torch = b.cause && nearest(b.cause.torches.map((q) => q.u).filter((u) => u.state !== 'dead'));
  if (torch) return to(torch, 10, 'Stop the torches');
  const turned = !!b.siege?.turned || !!b.sunder && b.sunder.stage !== 'posts';
  if (b.points.length && !turned) {
    const banner = nearest(b.points.filter((q) => q.owner !== 0));
    if (banner) return to(banner, 9, 'Take the banner');
  }
  const all = foes();
  const foe = nearest(all);
  return foe && to(foe, 14, all.length > 1 ? 'Beat the enemy' : `Beat the last of them`);
}
