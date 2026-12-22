import { describe, expect, it } from '@jest/globals';
import { CONTRACTS } from '../../engine/content';
import { makeBattlefield, SEA_LEVEL } from '../arena';

describe('battlefields', () => {
  const fields = CONTRACTS.map((c) => ({ c, a: makeBattlefield(c, 12345 + c.tier) }));
  const inside = (a: ReturnType<typeof makeBattlefield>, f: (x: number, z: number, h: number) => void) => {
    for (let x = -a.halfX + 6; x <= a.halfX - 6; x += 2) for (let z = -a.halfZ + 6; z <= a.halfZ - 6; z += 2) f(x, z, a.heightAt(x, z));
  };

  it('are not flat: every contract has real rises and falls, and is stood on exactly as it is drawn', () => {
    for (const { c, a } of fields) {
      let lo = Infinity;
      let hi = -Infinity;
      inside(a, (_x, _z, h) => {
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
      });
      expect([c.id, hi - lo > 4]).toEqual([c.id, true]);
      // (The height anywhere is read off the mesh: at a corner of it, that corner's.)
      const g = a.grid!;
      for (const [i, j] of [[10, 10], [40, 60], [70, 100]]) expect(a.heightAt(g.x0 + i * g.cell, g.z0 + j * g.cell)).toBeCloseTo(g.h[j * (g.cols + 1) + i], 5);
    }
  });

  it('keep level, dry ground where each army musters and round each banner', () => {
    for (const { a } of fields) {
      for (const q of [...a.spawns, ...a.points]) {
        const y = a.heightAt(q.x, q.z);
        expect(y).toBeGreaterThan(SEA_LEVEL + 0.5);
        for (let k = 0; k < 8; k++) expect(Math.abs(a.heightAt(q.x + Math.sin(k) * 7, q.z + Math.cos(k) * 7) - y)).toBeLessThan(0.05);
      }
    }
  });

  it('stand their cover on dry land, and have water where the country is wet', () => {
    const wet = (id: string) => {
      let pools = 0;
      inside(fields.find((f) => f.c.id === id)!.a, (_x, _z, h) => (pools += h < SEA_LEVEL ? 1 : 0));
      return pools;
    };
    expect(wet('bog')).toBeGreaterThan(40);
    expect(wet('sundering')).toBeGreaterThan(20);
    expect(wet('border')).toBeGreaterThan(40); // (the river)
    expect(wet('gate')).toBe(0);
    for (const { a } of fields) for (const o of a.obstacles.filter((q) => !q.of)) expect(a.heightAt(o.x, o.z)).toBeGreaterThan(SEA_LEVEL);
  });

  it('give a front its camps and every field its crags, which nothing breaks', () => {
    for (const { c, a } of fields) {
      expect(a.obstacles.filter((o) => o.kind === 'tent').length).toBe(c.kind === 'front' ? 10 : 0);
      const crags = a.obstacles.filter((o) => o.kind === 'crag');
      expect(crags.length).toBeGreaterThan(0);
      for (const o of crags) expect(o.maxHp).toBeUndefined();
    }
  });
});
