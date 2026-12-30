/* A simple bot plays every contract with gear that fits its tier. It guards against the game becoming unwinnable or a
   battle never ending (a foe stuck where nothing can reach it, say). Print the report with BOT_REPORT=1 to tune balance. */
import { describe, expect, it } from '@jest/globals';
import { CONTRACTS } from '../../engine/content';
import { newGame } from '../../engine/game';
import type { Hero } from '../../engine/types';
import { GEAR, play } from './botPlay';

describe('a bot with fitting gear', () => {
  const base = newGame(1, 'Bot', 'fire').hero;
  for (const c of CONTRACTS) {
    it(`wins ${c.name}`, () => {
      const r = play(c.id, { ...base, ...GEAR[c.tier], level: c.level } as Hero, 11);
      if (process.env.BOT_REPORT) console.log(c.id, JSON.stringify(r));
      expect(r.result).toBe('victory');
      // The grade's par is set by what this bot does (see engine/grade.ts): it should earn a B or better everywhere.
      expect(['S', 'A', 'B']).toContain(r.grade);
    });
  }
});
