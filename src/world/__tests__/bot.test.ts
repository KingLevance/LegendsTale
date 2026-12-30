/* A simple bot plays every contract with gear that fits its tier. It guards against the game becoming unwinnable or a
   battle never ending (a foe stuck where nothing can reach it, say). Print the report with BOT_REPORT=1 to tune balance. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACTS } from '../../engine/content';
import { newGame } from '../../engine/game';
import type { Hero } from '../../engine/types';
import { HUNTS } from '../../engine/quests';
import { FIRST_JOBS } from '../hunt';
import { GEAR, play } from './botPlay';

describe('a bot with fitting gear', () => {
  const base = newGame(1, 'Bot', 'fire').hero;
  for (const c of CONTRACTS) {
    it(`wins ${c.name}`, () => {
      const r = play(c.id, { ...base, ...GEAR[c.tier], level: c.level } as Hero, 11, null, undefined, 600, c.level! > FIRST_JOBS && 'human');
      if (process.env.BOT_REPORT) console.log(c.id, JSON.stringify(r));
      expect(r.result).toBe('victory');
      // The grade's par is set by what this bot does (see engine/grade.ts), looking where it's going once the first jobs are done: it should earn a B or better everywhere.
      expect(['S', 'A', 'B']).toContain(r.grade);
    });
  }
});

/* Past the first few jobs, whoever's at the end of one is a fight: it isn't won by somebody who never looks what's coming at
   them, and it is by somebody who does, thumbs and all. */
describe('a boss, past the first jobs', () => {
  const base = newGame(1, 'Bot', 'fire').hero;
  const at = (id: string, careful: boolean | 'human', seed: number) => {
    const { level } = HUNTS.find((h) => h.id === id)!;
    return play(id, { ...base, ...GEAR[level >= 36 ? 5 : level >= 22 ? 4 : 3], level } as Hero, seed, null, undefined, 400, careful);
  };
  it('is easy only at the start', () => {
    for (const h of HUNTS) expect([h.id, h.level > FIRST_JOBS]).toEqual([h.id, !['pit', 'coldcinder'].includes(h.id)]);
  });
  it.each(['lamplighter', 'karrow', 'elderhay'])('beats whoever isn’t looking, and not whoever is (%s)', (id) => {
    expect(at(id, false, 11).result).toBe('defeat');
    expect(at(id, 'human', 11).result).toBe('victory');
  });
});
