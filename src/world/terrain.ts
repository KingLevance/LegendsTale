/* The shape of the land: a seeded height field over a square world. Pure maths, shared by the simulation (so things
   stand on the ground) and the scene (which builds the ground mesh from it). */
import { rng } from '../engine/rng';

export const WORLD_SIZE = 220; // metres across; the world runs from -WORLD_SIZE/2 to +WORLD_SIZE/2
export const HALF = WORLD_SIZE / 2;
/** Where you start: a campfire in a flat clearing. */
export const CAMP = { x: 0, z: 0, radius: 10 };

export interface Terrain {
  seed: number;
  heightAt(x: number, z: number): number;
  /** Tree positions (scenery that also blocks movement). */
  trees: { x: number; z: number; r: number }[];
}

export function makeTerrain(seed: number): Terrain {
  const r = rng(seed);
  // A few overlapping waves at random angles and phases make gentle rolling hills.
  const waves = Array.from({ length: 6 }, (_, i) => {
    const a = r() * Math.PI * 2;
    const f = 0.012 * Math.pow(1.9, i) * (0.8 + r() * 0.4);
    return { dx: Math.cos(a) * f, dz: Math.sin(a) * f, p: r() * 10, amp: 7 / Math.pow(2.1, i) };
  });
  const raw = (x: number, z: number) => waves.reduce((h, w) => h + Math.sin(x * w.dx + z * w.dz + w.p) * w.amp, 0);
  const campH = raw(CAMP.x, CAMP.z);
  const heightAt = (x: number, z: number) => {
    // Flatten the clearing around the camp, and raise the edge of the world into hills.
    const d = Math.hypot(x - CAMP.x, z - CAMP.z);
    const flat = Math.min(1, Math.max(0, (d - CAMP.radius) / 12));
    const edge = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - (HALF - 25));
    return campH + (raw(x, z) - campH) * flat + edge * edge * 0.05;
  };
  const trees: Terrain['trees'] = [];
  for (let tries = 0; trees.length < 260 && tries < 5000; tries++) {
    const x = (r() - 0.5) * (WORLD_SIZE - 10);
    const z = (r() - 0.5) * (WORLD_SIZE - 10);
    if (Math.hypot(x - CAMP.x, z - CAMP.z) < CAMP.radius + 4) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 4)) continue;
    trees.push({ x, z, r: 0.6 + r() * 0.5 });
  }
  return { seed, heightAt, trees };
}
