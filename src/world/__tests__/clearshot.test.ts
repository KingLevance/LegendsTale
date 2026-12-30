import { describe, expect, it } from '@jest/globals';
import type { Obstacle } from '../arena';
import { hidden, upTo } from '../clearshot';

const flat = () => 0;
const house = (x: number, z: number, more: Partial<Obstacle> = {}) => ({ kind: 'house', x, z, r: 3, h: 6, rot: 0, s: 1, ...more }) as Obstacle;

describe('what stands in the way of a shot', () => {
  it('is a house between the lens and what it’s on, and not one behind either', () => {
    expect(hidden([], flat, 0, 1, 20, 0, 1, 0)).toBe(0);
    expect(hidden([house(0, 10)], flat, 0, 1, 20, 0, 1, 0)).toBeGreaterThan(0.5);
    expect(hidden([house(0, 28), house(0, -8), house(14, 10)], flat, 0, 1, 20, 0, 1, 0)).toBe(0);
  });
  it('is nothing the lens sees over, nor what’s already been knocked down', () => {
    expect(hidden([house(0, 10)], flat, 0, 20, 20, 0, 1, 0)).toBe(0);
    expect(hidden([house(0, 10, { broken: true }), house(0, 10, { h: 0.5 })], flat, 0, 1, 20, 0, 1, 0)).toBe(0);
  });
  it('counts for more the nearer the lens it is', () => {
    expect(hidden([house(0, 14)], flat, 0, 1, 20, 0, 1, 0)).toBeGreaterThan(hidden([house(0, 4)], flat, 0, 1, 20, 0, 1, 0));
  });
});

describe('how far back the camera may go before it’s in something', () => {
  it('is up to the edge of it, straight on or glancing', () => {
    expect(upTo(0, -6, 0, -1, 2)).toBeCloseTo(4);
    expect(upTo(1, -6, 0, -1, 2)).toBeCloseTo(6 - Math.sqrt(3));
    // (A line twice as fast gets there in half as far.)
    expect(upTo(0, -6, 0, -2, 2)).toBeCloseTo(2);
  });
  it('is as far as it likes, going by it or away from it, or from inside it', () => {
    expect(upTo(3, -6, 0, -1, 2)).toBe(Infinity);
    expect(upTo(0, -6, 0, 1, 2)).toBe(Infinity);
    expect(upTo(0, -1, 0, -1, 2)).toBe(Infinity);
  });
});
