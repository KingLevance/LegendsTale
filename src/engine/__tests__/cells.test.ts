/* Under the castle: who's in the cells, when you can go down there, and what they've got to say. */
import { describe, expect, it } from '@jest/globals';
import { epilogue, LORNE, type Ending } from '../after';
import { ajar, cellsOpen, cellTalk, inCells, INMATES } from '../cells';
import { CELL, HEIR } from '../heir';
import { battleStats, newGame } from '../game';
import { cellsWaiting, type Path } from '../story';
import type { Hero } from '../types';
import { makeCellsSim, makeHubSim } from '../../world/sim';
import { bayOf } from '../../world/arena';
import { wayOf } from '../../world/guide';
import { trackedGoal } from '../goal';

const at = (choice: Path, more: object = {}): Hero => {
  const { hero } = newGame(1, 'Bot', 'fire');
  const story = { clues: [], met: 6, beaten: 0, letters: true, matched: true, searched: true, revealed: true, rubbing: true, choice, heard: true, caused: true, settled: true, founder: true, saved: true, ...more };
  return { ...hero, licensed: true, housed: true, hosted: true, petroom: {}, shaping: 9, level: 20, story } as unknown as Hero;
};
const over = (choice: Path, ending: Ending) => at(choice, { traced: true, rime: true, pick: 'x', helped: true, ending });

describe('the cells', () => {
  it('open when there’s somebody to ask, and stay open', () => {
    expect(cellsOpen(at('overthrow', { settled: undefined, founder: undefined }))).toBe(false);
    expect(cellsOpen(at('overthrow'))).toBe(false);
    const asked = at('overthrow', { traced: true });
    expect([cellsWaiting(asked), cellsOpen(asked), inCells(asked)]).toEqual([true, true, ['vale', 'rime']]);
    expect(cellsOpen(at('overthrow', { traced: true, rime: true }))).toBe(true);
    // (On the other road they're all still at the table.)
    expect([cellsOpen(at('uphold', { traced: true })), cellsWaiting(at('uphold', { traced: true }))]).toEqual([false, false]);
  });

  it('are where you’re shown to, and where she is', () => {
    const hero = at('overthrow', { traced: true });
    const stats = battleStats(hero);
    expect(wayOf(makeHubSim(stats), trackedGoal(hero))!.say).toBe('Go down to the cells');
    const sim = makeCellsSim(stats, { inside: inCells(hero), over: false, asking: false });
    expect(wayOf(sim, trackedGoal(hero))!.say).toBe('Talk to Speaker Rime');
    expect(makeHubSim(stats, false, 'cells').player.z).toBeLessThan(-44);
    expect(new Set(INMATES.map(bayOf)).size).toBe(4);
  });

  it('have all four advisers in it once it’s over, and not only her; and nobody at all if nothing’s changed', () => {
    for (const [path, ending] of [['overthrow', 'finish'], ['overthrow', 'spare'], ['uphold', 'open']] as [Path, Ending][]) {
      const hero = over(path, ending);
      expect([...inCells(hero)].sort()).toEqual(['krane', 'loom', 'rime', 'vale']);
      expect(INMATES.filter((who) => !ajar(who, true))).toEqual(['rime']);
      const told = epilogue(ending, path).map((p) => p.text).join(' ');
      expect(told).toMatch(/the cells under the castle/);
      // (And why the one who forged the letters and the one who carried them aren't.)
      expect(told).toMatch(/asked to be locked up for it. The nations said no/);
      expect(told).toMatch(/didn’t lock her up, because she never planned a war/);
      for (const who of INMATES) for (const n of [0, 1, 2, 3]) for (const [says, text] of cellTalk(hero, who, n)) {
        expect(['you', who]).toContain(says);
        expect(text).not.toMatch(/['"—]/);
      }
    }
    expect([inCells(over('uphold', 'sit')), cellsOpen(over('uphold', 'sit'))]).toEqual([[], false]);
  });

  it('say why it was never Perrin, and never Selwyn, on either road', () => {
    const words = (lines: (string | [string, string])[]) => lines.map((l) => (typeof l === 'string' ? l : l[1])).join(' ');
    for (const said of [words(CELL), words(LORNE.uphold.rest!)]) {
      expect(said).toMatch(/you’re kind, .*keep a secret/);
      expect(said).toMatch(/Selwyn.*(lead|leader)/);
    }
    expect(HEIR.overthrow.follow).toHaveLength(1);
  });
});
