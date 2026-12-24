import { describe, expect, it } from '@jest/globals';
import { ENDINGS } from '../after';
import { newGame } from '../game';
import { CLUES, storySoFar, type Story } from '../story';

describe('the story so far', () => {
  it('has something to say, and something new, wherever you are in it', () => {
    const all: Partial<Story>[] = [{}, { clues: ['border'] }, { clues: [...CLUES] }, { clues: [...CLUES], revealed: true }];
    for (const choice of ['overthrow', 'uphold'] as const) {
      const at: Partial<Story> = { clues: [...CLUES], revealed: true, choice };
      all.push({ ...at });
      for (const more of [{ heard: true, caused: true }, { settled: true }, { founder: true }, { rime: true }, { pick: choice === 'uphold' ? 'border' : 'bog', helped: true }, { summoned: true }, { ending: ENDINGS[choice][0] }] as Partial<Story>[]) all.push({ ...at, ...Object.assign(at, more) });
    }
    const told = [storySoFar({ ...newGame(1, 'Aria', 'fire').hero, licensed: false }), ...all.map((story) => storySoFar({ ...newGame(1, 'Aria', 'fire').hero, licensed: true, story: { clues: [], ...story } as Story }))].map((lines) => {
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.length).toBeLessThanOrEqual(4);
      expect(lines.join(' ')).not.toMatch(/undefined|\{|—/);
      return lines.join(' ');
    });
    expect(new Set(told).size).toBe(told.length);
  });
});
