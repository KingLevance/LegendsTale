/* Locust Swarm: whom the locusts go for, and how long they keep them at it. They do no harm at all. One with locusts on
   him has forgotten whoever he was after (you, above all): he staggers about swatting, and fights nobody till they've gone.
   (sim.ts keeps him at it, swat.ts is how he looks doing it, spells9.ts is the swarm.) */

/** Seconds of it; and for the great (a Warlord, one that's hunted, one you're duelling), who have more to mind. */
export const SWARM = 9;
export const SWARM_GREAT = 3.5;
/** How many foes they go round, how far from where they're sent; and whoever's this near you, or after you, as well. */
export const SWARM_FOES = 18;
export const SWARM_REACH = 13;
export const SWARM_NEAR = 12;
export const SWARM_AFTER = 30;
/** How far they'll go to somebody else, when the one they're on falls. */
export const SWARM_ON = 11;

interface Mark {
  x: number;
  z: number;
  target: unknown;
}

/** Those they go for, out of `foes`: whoever's after you first, then the nearest to where they were sent. */
export function swarmed<T extends Mark>(foes: T[], you: { x: number; z: number }, at: { x: number; z: number }): T[] {
  const worth = (u: T) => {
    const near = Math.hypot(u.x - you.x, u.z - you.z);
    const there = Math.hypot(u.x - at.x, u.z - at.z);
    if (u.target === 'player' && near < SWARM_AFTER) return near - 100;
    return near < SWARM_NEAR || there < SWARM_REACH ? Math.min(near, there) : Infinity;
  };
  return foes
    .map((u) => ({ u, k: worth(u) }))
    .filter((o) => o.k < Infinity)
    .sort((a, b) => a.k - b.k)
    .slice(0, SWARM_FOES)
    .map((o) => o.u);
}

/** A number from 0 to 1 that's this one's own, for this turn of his. */
export const whim = (uid: number, turn: number) => {
  const v = Math.sin(uid * 91.7 + turn * 47.3) * 43758.5453;
  return v - Math.floor(v);
};
