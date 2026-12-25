import { describe, expect, it } from '@jest/globals';
import type { Obstacle } from '../arena';
import { hidden } from '../clearshot';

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
