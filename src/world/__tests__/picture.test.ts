import { describe, expect, it } from '@jest/globals';
import { pixelsOf, shrunk, upright } from '../picture';

describe('the size of the picture', () => {
  it('goes by where the view is laid out, whichever way up the phone was when it was made', () => {
    const [standing, lying] = [{ w: 402, h: 874 }, { w: 874, h: 402 }];
    // (Three pixels to the point: drawn at two, and stretched.)
    expect(pixelsOf(standing, 3)).toEqual({ w: 804, h: 1748 });
    expect(pixelsOf(lying, 3)).toEqual({ w: 1748, h: 804 });
    expect([upright(standing), upright(lying)]).toEqual([true, false]);
    // (Older ones, at two or fewer, are drawn at just what they are.)
    expect([shrunk(3), shrunk(2), shrunk(1), pixelsOf(lying, 2).w, pixelsOf(lying, 1).w]).toEqual([1.5, 1, 1, 1748, 874]);
  });
});
