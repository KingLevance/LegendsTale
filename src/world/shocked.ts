/* Somebody with lightning going through him (what Skyfang Drake leaves of whoever's still standing): locked up stiff where
   he is, shaking, with it running up him out of the ground. He can't do a thing till it's done with him. (sim.ts holds him
   there, scene.ts draws him so.) */
import type { Bolts } from './vfx';
import { REST, type Stance } from './stance';

/** Seconds it has hold of them; and the great, this much of that. */
export const SHOCK_TIME = 4.4;
export const SHOCK_GREAT = 0.6;
const BLUE = '#4fc8ff';

/** As good as chance, and the same every time: 0..1. */
const chance = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** How `uid` stands at `t`; `k`: how far into it he is (0..1). */
export function convulsing(t: number, uid: number, k: number): Stance {
  const n = Math.floor(t * 26);
  /** A twitch: somewhere new every beat of it. */
  const tw = (salt: number, by: number) => (chance(n + uid * 13, salt) - 0.5) * 2 * by * k;
  // (Now and then it takes hold harder, and he's bent right back.)
  const surge = Math.max(0, Math.sin(t * 7 + uid * 2.1)) ** 3;
  return {
    ...REST,
    drop: (0.16 + 0.07 * surge) * k + tw(1, 0.015),
    lean: (-0.12 - 0.2 * surge) * k + tw(2, 0.05),
    twist: tw(3, 0.08),
    tip: tw(4, 0.05),
    nod: (-0.35 - 0.3 * surge) * k + tw(5, 0.12),
    look: tw(6, 0.16),
    r: [-0.62 + tw(7, 0.06), -0.42 + 0.3 * surge * k + tw(8, 0.07), 0.3 + tw(9, 0.06)],
    l: [0.62 + tw(10, 0.06), -0.42 + 0.3 * surge * k + tw(11, 0.07), 0.3 + tw(12, 0.06)],
    rf: [-0.34, 0, -0.06],
    lf: [0.34, 0, 0.1],
  };
}

/** The lightning on him this frame: up out of the ground into him, and round him. */
export function sheathe(bolts: Bolts, t: number, uid: number, x: number, y: number, z: number, scale: number, near: boolean) {
  const n = Math.floor(t * 18 + uid * 0.37);
  const seed = (n * 7919 + uid * 104729) % 2147483646;
  const at = (i: number, h: number, r: number) => {
    const a = chance(n, i + uid) * Math.PI * 2;
    return [x + Math.cos(a) * r * scale, y + h * scale, z + Math.sin(a) * r * scale] as const;
  };
  const [gx, gy, gz] = at(1, 0.05, 1.1 + 0.5 * chance(n, uid + 9));
  const [bx, by, bz] = at(2, 0.7 + 0.7 * chance(n, uid + 7), 0.34);
  bolts.draw(gx, gy, gz, bx, by, bz, BLUE, 0.05 * scale, seed + 1, 1);
  if (!near) return;
  for (let i = 0; i < 2; i++) {
    const h = 0.25 + 0.75 * i;
    const [ax, ay, az] = at(3 + i, h, 0.5);
    const [cx, cy, cz] = at(5 + i, h + 0.75, 0.46);
    bolts.draw(ax, ay, az, cx, cy, cz, BLUE, 0.036 * scale, seed + 2 + i, 1);
  }
}
