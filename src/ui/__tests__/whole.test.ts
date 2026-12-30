/* Names on cards: never broken in the middle of a word. */
import { describe, expect, it } from '@jest/globals';
import { wholeSize } from '../whole';

describe('a name on a card', () => {
  it('is written smaller only when its longest word wouldn’t fit', () => {
    expect(wholeSize('Spark', 17, 100)).toBe(17);
    expect(wholeSize('Chain Lightning', 17, 100)).toBe(17);
    expect(wholeSize('Thunderclap', 17, 100)).toBeLessThan(15.5);
    expect(wholeSize('Thunderclap', 17, 100)).toBeGreaterThan(14);
    expect(wholeSize('Battle-Staff', 17, 80)).toBe(17);
  });
  it('waits to be told how much room there is, and never goes too small to read', () => {
    expect(wholeSize('Thunderclap', 17, 0)).toBe(17);
    expect(wholeSize('Quartermaster', 17, 20)).toBe(10);
  });
});
