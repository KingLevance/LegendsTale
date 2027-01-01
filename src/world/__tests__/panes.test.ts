import { describe, expect, it } from '@jest/globals';
import { glaze, PANES } from '../panes';
import { CONTRACTS } from '../../engine/content';
import { makeBattlefield } from '../arena';
import { beamsOf } from '../sunbeams';

/** So many corners, as a mesh keeps them. */
const mesh = (at: [number, number, number][], faces: [number, number, number][]) => ({
  pos: { count: at.length, getX: (i: number) => at[i][0], getY: (i: number) => at[i][1], getZ: (i: number) => at[i][2] },
  nor: { getX: (i: number) => faces[i][0], getZ: (i: number) => faces[i][2] },
});

describe('the light in the windows', () => {
  it('finds the corners of a pane, and nothing of the frame round it or the wall behind', () => {
    const [x, y, z, way, w, h] = PANES.house[0];
    expect(way).toBe(0);
    const out: [number, number, number] = [0, 0, 1];
    const { pos, nor } = mesh(
      [[x - w, y - h, z], [x + w, y + h, z], [x + w, y + h, z], [x - w, y - h, z + 0.05], [x + w * 3, y, z]],
      [out, out, [1, 0, 0], out, out], // (a corner of the frame is in the same place, but faces aside)
    );
    const color = new Float32Array(15).fill(0.5);
    const foot = new Float32Array(10);
    expect(glaze('house', pos, nor, color, foot, 'warm')).toBe(2);
    expect([foot[1], foot[3], foot[5], foot[7], foot[9]]).toEqual([-1, -1, 0, 0, 0]);
    // Where in the window each is, across and up.
    for (const [i, k] of [[0, 0], [1, 0], [3, 1], [4, 1]]) expect(color[i]).toBeCloseTo(k, 2);
    expect(color[6]).toBe(0.5);
    expect(glaze('well', pos, nor, color, foot, 'warm')).toBe(0);
  });
});

describe('shafts of sunlight', () => {
  const trees = (n: number) => {
    const a = makeBattlefield(CONTRACTS.find((c) => c.id === 'border')!, 1);
    const tree = a.obstacles.find((o) => o.kind === 'tree')!;
    return { ...a, obstacles: Array.from({ length: n }, (_, i) => ({ ...tree, x: (i % 20) * 4 - 40, z: Math.floor(i / 20) * 4 - 40, h: 7 })) };
  };
  it('lie along the sun’s light, and land on the ground by their tree', () => {
    const a = trees(4);
    const list = beamsOf(a, [40, 40]);
    expect(list.length).toBeGreaterThan(5);
    for (const b of list) {
      expect(Math.hypot(...b.to)).toBeCloseTo(1, 5);
      expect(b.to[1]).toBeCloseTo(Math.sin((40 * Math.PI) / 180), 5);
      expect(b.y).toBeCloseTo(a.heightAt(b.x, b.z) - 0.2, 5);
      expect(Math.min(...a.obstacles.map((o) => Math.hypot(o.x - b.x, o.z - b.z)))).toBeLessThan(12);
    }
  });
  it('are never more than a phone can draw, and there are none where there are no trees', () => {
    expect(beamsOf(trees(400), [40, 40]).length).toBeLessThan(300);
    expect(beamsOf(trees(0), [40, 40])).toEqual([]);
  });
});
