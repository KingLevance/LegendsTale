/* The weather a mage can bring down on a field: rain, snow, or none for a very long time. There's one at a time, it's there for
   everybody, and it goes by itself. (sim.ts keeps it, spells15.ts is it being called, weatherview.ts is how it looks.) */
import type { Element } from './types';

export type WeatherId = 'downpour' | 'snowstorm' | 'drought';
export const isWeather = (id: string | undefined): id is WeatherId => id === 'downpour' || id === 'snowstorm' || id === 'drought';

/** How long each lasts, in seconds. */
export const LASTS = 30;
/** What fire's worth in the rain and in a drought; water in either; and ice in the snow. (1: what it's always worth.) */
export const WORTH = { fire: { downpour: 0.35, drought: 1.5 }, water: { downpour: 1.6, drought: 0.5 }, ice: { snowstorm: 1.5 } } as const;
/** How much slower the snow makes your enemies. */
export const WADE = 0.25;

/** Of what's frost by its school, what's water and not ice (and which of those that are two spells in one have the sea in them). */
const WATER = new Set(['tidewyrm', 'thunderdeep', 'wyrmglass']);
/** What magic of this kind is worth in this weather. (`id`: which spell it is, if it's one.) */
export function inWeather(w: WeatherId | undefined, element: Element | string, id?: string): number {
  if (!w) return 1;
  const kind = id && WATER.has(id) ? 'water' : element === 'fire' ? 'fire' : element === 'frost' ? 'ice' : null;
  return (kind && (WORTH[kind] as Partial<Record<WeatherId, number>>)[w]) || 1;
}

export interface Weather {
  id: WeatherId;
  /** How long it's been going, and how long it's got. */
  t: number;
  left: number;
  /** Where it was called from: it goes out from there. */
  x: number;
  z: number;
}
export const calls = (id: WeatherId, x: number, z: number): Weather => ({ id, t: 0, left: LASTS, x, z });
/** How far out from there it's got. */
export const FAST = 24;
export const reachOf = (w: Weather) => 4 + w.t * FAST;
