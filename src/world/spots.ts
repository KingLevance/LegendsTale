/* Two places, and whether one's in sight of the other. */
export type Spot = { x: number; z: number };

/** Somebody at `from`, looking `yaw`, has it in front of them: within so much to each side, and so far off. */
export function seesInto(from: Spot, yaw: number, at: Spot, wide: number, reach: number): boolean {
  const dx = at.x - from.x;
  const dz = at.z - from.z;
  const off = Math.atan2(dx, dz) - yaw;
  return Math.hypot(dx, dz) < reach && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < wide;
}
