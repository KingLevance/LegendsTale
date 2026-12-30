/* Names on cards: never broken in the middle of a word. */
import { describe, expect, it } from '@jest/globals';
import { lineSize, wholeSize } from '../whole';

describe('a name on a card', () => {
  it('is written smaller only when its longest word wouldn’t fit', () => {
    expect(wholeSize('Spark', 17, 100)).toBe(17);
    expect(wholeSize('Chain Lightning', 17, 100)).toBe(17);
    expect(wholeSize('Thunderclap', 17, 100)).toBeLessThan(15.5);
    expect(wholeSize('Thunderclap', 17, 100)).toBeGreaterThan(14);
    expect(wholeSize('Battle-Staff', 17, 80)).toBe(17);
  });
  it('and a number, only when it wouldn’t fit on its line', () => {
    expect(lineSize('873', 20.5, 60)).toBe(20.5);
    expect(lineSize('4,006', 20.5, 62)).toBeGreaterThan(18);
    expect(lineSize('153,270', 20.5, 62)).toBeLessThan(15);
    expect(lineSize('153,270', 20.5, 62)).toBeGreaterThan(13);
    expect(lineSize('1,253,270', 20.5, 62)).toBeGreaterThan(10);
  });
  it('waits to be told how much room there is, and never goes too small to read', () => {
    expect(wholeSize('Thunderclap', 17, 0)).toBe(17);
    expect(wholeSize('Quartermaster', 17, 20)).toBe(10);
  });
});
