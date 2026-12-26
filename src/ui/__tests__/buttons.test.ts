/* The buttons over the fight: all on the screen and none on top of another, whichever way they're laid out. */
import { describe, expect, it } from '@jest/globals';
import { footOf, layoutButtons, PEEK, RING, staffAt, type ButtonLayout } from '../buttons';

const SCREENS: [string, number, number, { left: number; right: number; bottom: number }][] = [
  ['iPhone Pro', 874, 402, { left: 62, right: 62, bottom: 20 }],
  ['iPhone Pro Max', 956, 440, { left: 62, right: 62, bottom: 20 }],
  ['iPhone mini', 812, 375, { left: 50, right: 50, bottom: 21 }],
  ['iPhone SE', 667, 375, { left: 0, right: 0, bottom: 0 }],
  ['iPad', 1180, 820, { left: 0, right: 0, bottom: 20 }],
];
const LAYOUTS: ButtonLayout[] = ['standard', 'ring'];

describe('the buttons', () => {
  for (const [name, w, h, edge] of SCREENS)
    for (const layout of LAYOUTS)
      it(`fit an ${name}, ${layout}`, () => {
        const all = layoutButtons(layout, w, h, edge);
        expect(all[0].id).toBe('cast');
        for (const b of all) {
          expect([b.id, b.x - b.r >= 0 && b.x + b.r <= w && b.y - b.r >= 0 && b.y + b.r <= h]).toEqual([b.id, true]);
          // (Clear of each other even by the 8 points round each that count as on it.)
          for (const o of all) if (o !== b) expect([b.id, o.id, Math.hypot(b.x - o.x, b.y - o.y) > b.r + o.r + (o.id === 'cast' || b.id === 'cast' ? 0 : 8)]).toEqual([b.id, o.id, true]);
        }
      });

  it('keep what’s drawn round them on the ring off the foot of the screen, and out of its rounded corner', () => {
    const phone: (typeof SCREENS)[number] = ['iPhone 16', 852, 393, { left: 59, right: 59, bottom: 21 }];
    for (const [name, w, h, edge] of [phone, ...SCREENS]) {
      const hub = staffAt('ring', w, h, edge);
      expect(h - hub.y - RING).toBeGreaterThanOrEqual(7);
      const corner = !edge.right ? 0 : name === 'iPhone mini' ? 44 : name === 'iPhone 16' ? 55 : 62; // (how round each one's screen is)
      for (const b of layoutButtons('ring', w, h, edge)) {
        // A controller's mark, at the lower right (see TouchControls), and the glow while it can still be seen.
        if (b.id.startsWith('spell')) continue;
        const [x, y] = [b.x + b.r * 0.7, b.y + b.r * 0.7];
        expect([name, b.id, h - y - 13 >= 8, b.id === 'target' ? h - b.y - b.r * 1.45 >= 0 : true]).toEqual([name, b.id, true, true]);
        const [dx, dy] = [x - (w - corner), y - (h - corner)];
        if (dx > 0 && dy > 0) expect([name, b.id, Math.hypot(dx, dy) + 13 <= corner - 4]).toEqual([name, b.id, true]);
      }
    }
  });

  it('are all on the one ring when you ask for it, and the next spell waits clear of them', () => {
    for (const [, w, h, edge] of SCREENS) {
      const all = layoutButtons('ring', w, h, edge);
      const hub = staffAt('ring', w, h, edge);
      for (const b of all) if (['target', 'special', 'heavy'].includes(b.id)) expect(Math.hypot(b.x - hub.x, b.y - hub.y)).toBeCloseTo(RING, 5);
      const a = (PEEK.ring.deg * Math.PI) / 180;
      const [x, y] = [hub.x - Math.cos(a) * 96, hub.y - Math.sin(a) * 96];
      expect(y + 17).toBeLessThanOrEqual(h);
      for (const b of all) expect(Math.hypot(b.x - x, b.y - y)).toBeGreaterThan(b.r + 17);
      // What's written along the foot of the screen stops short of them.
      expect(w - footOf('ring', w, h, edge)).toBeLessThan(all[1].x - all[1].r);
    }
  });
});
