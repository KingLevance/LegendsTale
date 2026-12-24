import { describe, expect, it } from '@jest/globals';
import { dashOf, follow, startPath, swiped } from '../swipe';

/** A finger down at 100, 200 and moved on by each step (ms, points across, points down), then lifted where it is. */
function finger(...steps: [number, number, number][]) {
  let [t, x, y] = [1000, 100, 200];
  const p = startPath(t, x, y);
  for (const [dt, dx, dy] of steps) follow(p, (t += dt), (x += dx), (y += dy));
  return swiped(p, t + 8, x, y);
}
const times = <T,>(n: number, v: T) => Array.from({ length: n }, () => v);

describe('a swipe on the left', () => {
  it('is a dash, quick or not so quick', () => {
    expect(finger(...times(6, [16, 10, 0] as [number, number, number]))!.x).toBeGreaterThan(50);
    // (A quarter of a second, which used to count as steering.)
    expect(finger(...times(16, [16, -4, 0] as [number, number, number]))!.x).toBeLessThan(-40);
    // (And one that eased off just before it lifted.)
    expect(finger(...times(5, [16, 0, -12] as [number, number, number]), ...times(6, [16, 0, 0] as [number, number, number]))!.y).toBeLessThan(-40);
  });

  it('is a dash out of a run, going by how it left the glass and not where it had been', () => {
    const s = finger(...times(20, [16, 0, -3] as [number, number, number]), ...times(60, [16, 0, 0] as [number, number, number]), ...times(5, [16, 14, 0] as [number, number, number]))!;
    expect(s.x).toBeGreaterThan(50);
    expect(Math.abs(s.y)).toBeLessThan(5);
  });

  it('isn’t one if the thumb only tapped, steered, or rolled a little as it lifted', () => {
    expect(finger([16, 3, 2])).toBeNull();
    expect(finger(...times(40, [16, 2, 0] as [number, number, number]))).toBeNull();
    expect(finger(...times(40, [16, 0, -1.5] as [number, number, number]), ...times(4, [16, 5, 3] as [number, number, number]))).toBeNull();
  });

  it('goes where it was pointed, though the camera has turned since', () => {
    const still = dashOf({ x: 30, y: -40 }, 0);
    expect(still.x).toBeCloseTo(30);
    expect(still.y).toBeCloseTo(40);
    // (As the world has it: see the dash in sim.ts.)
    const world = (d: { x: number; y: number }, yaw: number) => [Math.cos(yaw) * d.x - Math.sin(yaw) * d.y, -Math.sin(yaw) * d.x - Math.cos(yaw) * d.y];
    const [a, b] = [world(still, 1.1), world(dashOf({ x: 30, y: -40 }, 0.5), 1.6)];
    expect(b[0]).toBeCloseTo(a[0]);
    expect(b[1]).toBeCloseTo(a[1]);
  });
});
