import { describe, expect, it } from '@jest/globals';
import { drape, fitCape, nape, type Back } from '../capefit';

/** A back: as far out as `z` says, by height, and coming round to the front at the sides. */
function back(z: (y: number) => number): Back {
  const b: Back = { low: -0.95, tall: 0.06, wide: 0.07, rows: 24, cols: 8, z: new Float32Array(24 * 8).fill(NaN) };
  for (let r = 0; r < b.rows; r++) {
    const y = b.low + r * b.tall;
    if (y < -0.75 || y > 0.4) continue;
    for (let c = 0; c < 5; c++) b.z[r * b.cols + c] = z(y) + 0.015 * c * c * 0.5;
  }
  return b;
}
/** A cape as the models have them: hung low, and widest in the middle. */
function cape() {
  const p: number[] = [];
  for (const [y, w] of [[0.16, 0.29], [-0.1, 0.42], [-0.4, 0.48], [-0.7, 0.46], [-1.04, 0.38]]) for (const k of [-1, -0.5, 0, 0.5, 1]) p.push(w * k, y, -0.2);
  return p;
}
const rows = (p: number[]) => [0, 1, 2, 3, 4].map((r) => Array.from({ length: 5 }, (_, c) => p.slice((r * 5 + c) * 3, (r * 5 + c) * 3 + 3)));
const plain = back((y) => -0.2 - 0.1 * Math.max(0, -y));

describe('a cape cut to whoever wears it', () => {
  it('hangs from the collar, with its hem where it was', () => {
    const p = cape();
    fitCape(p, plain, 0.3);
    expect(Math.max(...rows(p)[0].map((q) => q[1]))).toBeCloseTo(0.3, 2);
    expect(Math.min(...p.filter((_, i) => i % 3 === 1))).toBeCloseTo(-1.04, 2);
  });

  it('only ever gets wider on the way down', () => {
    const p = cape();
    fitCape(p, plain, 0.3);
    const w = rows(p).map((r) => Math.max(...r.map((q) => Math.abs(q[0]))));
    for (let i = 1; i < w.length; i++) expect(w[i]).toBeGreaterThanOrEqual(w[i - 1] - 1e-3);
    expect(w[4]).toBeLessThanOrEqual(0.5);
  });

  it('is outside of him everywhere, and never comes back in under what sticks out', () => {
    const belted = back((y) => (Math.abs(y + 0.4) < 0.05 ? -0.34 : -0.2));
    const p = cape();
    fitCape(p, belted, 0.3);
    const lies = drape(belted, 0.3);
    for (let i = 0; i < p.length; i += 3) expect(p[i + 2]).toBeLessThan(lies(p[i], p[i + 1]));
    const mid = rows(p).map((r) => r[2][2]);
    for (let i = 1; i < mid.length; i++) expect(mid[i]).toBeLessThanOrEqual(mid[i - 1] + 1e-3);
    expect(mid[4]).toBeLessThan(-0.34);
  });

  it('goes in under a collar that stands out over the nape', () => {
    expect(nape(plain, 0.3)).toBeCloseTo(0.3, 2);
    const collared = back((y) => (y > 0.22 ? -0.3 : -0.2));
    const at = nape(collared, 0.3);
    expect(at).toBeLessThan(0.27);
    expect(at).toBeGreaterThan(0.1);
  });
});
