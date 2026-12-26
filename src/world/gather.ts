/* What's left lying on the field, brought to you: Mercenary, Medic, Dowser and Quartermaster (`gathers` in
   engine/content.ts; how it looks is spells10.ts). For as long as it lasts, everything of its kinds within reach gets up
   and flies to you. Health and mana only come if you've need of them: the rest stays where it is till you do. */
import type { GatherDef } from '../engine/types';
import type { Pickup } from './sim';

export interface Gather extends GatherDef {
  left: number;
  /** How many have reached you, and what the last of them was. */
  got: number;
  last?: Pickup['kind'];
}
/** What one mote of each is worth: a share of all you could have. */
export const MOTE = { health: 0.25, mana: 0.3 };
/** How close it comes before it's yours. */
export const CAUGHT = 1.1;

export const startGather = (d: GatherDef): Gather => ({ ...d, left: d.sec, got: 0 });

/** `need`: how much of each you're short of (0..1). */
export function stepGathers(all: Gather[], pickups: Pickup[], p: { x: number; y: number; z: number }, need: { health: number; mana: number }, dt: number): Gather[] {
  const coming = { health: 0, mana: 0 };
  for (const k of pickups) if (k.drawn !== undefined && (k.kind === 'health' || k.kind === 'mana')) coming[k.kind] += MOTE[k.kind];
  const far = (k: Pickup) => Math.hypot(k.x - p.x, k.z - p.z);
  const near = all.length ? pickups.filter((k) => k.drawn === undefined).sort((a, b) => far(a) - far(b)) : [];
  for (const g of all) {
    g.left -= dt;
    for (const k of near) {
      if (k.drawn !== undefined || !(g.of as string[]).includes(k.kind)) continue;
      // (There's only ever one scroll, and it's worth coming from anywhere.)
      if (k.kind !== 'scroll' && far(k) > g.reach) continue;
      if (k.kind === 'health' || k.kind === 'mana') {
        // (Not one that'd be more than half wasted.)
        if (need[k.kind] - coming[k.kind] < MOTE[k.kind] / 2) continue;
        coming[k.kind] += MOTE[k.kind];
      }
      k.drawn = 0;
    }
  }
  for (const k of pickups) {
    if (k.drawn === undefined) continue;
    k.drawn += dt;
    k.life = Math.max(k.life, 5);
    // Up off the ground, and then at you, faster and faster.
    const d = far(k);
    const by = Math.min(d, Math.max(0, k.drawn - 0.15) * 46 * dt);
    if (d > 0.01) {
      k.x += ((p.x - k.x) / d) * by;
      k.z += ((p.z - k.z) / d) * by;
    }
    k.y += (p.y + 0.5 + Math.min(2.2, d * 0.12) - k.y) * Math.min(1, dt * 7);
  }
  return all.filter((g) => g.left > 0);
}
/** One's reached you: whoever sent for it hears of it. */
export function caught(all: Gather[], k: Pickup): void {
  const g = all.find((q) => (q.of as string[]).includes(k.kind));
  if (g) Object.assign(g, { got: g.got + 1, last: k.kind });
}
