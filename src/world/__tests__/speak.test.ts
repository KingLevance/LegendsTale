import { describe, expect, it } from '@jest/globals';
import { SAID, speaking } from '../speak';

describe('somebody talking', () => {
  it('uses the empty hand, and never the one with the staff in it', () => {
    for (let n = 0; n < 6; n++) {
      for (let t = 0; t < SAID; t += 0.05) expect(speaking(t, n)).toMatchObject({ pose: { rs: 1, rp: 0, walk: 1 } });
      expect(speaking(1, n)).toMatchObject({ pose: { ls: 0 }, k: 1 });
    }
  });
  it('starts and ends with the hand where it was', () => {
    expect(speaking(0, 1)!.k).toBe(0);
    expect(speaking(SAID - 0.001, 1)!.k).toBeLessThan(0.01);
    expect(speaking(SAID, 1)).toBeNull();
  });
});
