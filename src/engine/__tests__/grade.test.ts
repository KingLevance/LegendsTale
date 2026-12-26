import { describe, expect, it } from '@jest/globals';
import { CONTRACT_BY_ID } from '../content';
import { betterGrade, gradeOf, parDps } from '../grade';
import { newGame, reduce } from '../game';

const front = { kind: 'front', difficulty: 1 } as const;
const fought = (dps: number, o: Partial<{ taken: number; falls: number }> = {}) => ({ dealt: dps * 300, best: 50, taken: 0, falls: 0, time: 300, ...o });

describe('the grade a contract ends with', () => {
  it('rises with the harm you do', () => {
    const par = parDps(front);
    const order = [0.2, 0.6, 1, 1.3].map((k) => gradeOf(front, fought(par * k), true, 100).score);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(gradeOf(front, fought(par * 1.3), true, 100).grade).toBe('S');
    expect(gradeOf(front, fought(par), true, 100).grade).toBe('A');
    expect(gradeOf(front, fought(par * 0.2), true, 100).grade).toBe('C');
    expect(gradeOf(front, fought(0), false, 100).grade).toBe('D');
  });

  it('falls with the harm you take, and with every time you go down', () => {
    const par = parDps(front);
    const clean = gradeOf(front, fought(par), true, 100).score;
    const hurt = gradeOf(front, fought(par, { taken: 200 }), true, 100).score;
    const fell = gradeOf(front, fought(par, { taken: 200, falls: 2 }), true, 100).score;
    expect(hurt).toBeLessThan(clean);
    expect(fell).toBeLessThan(hurt);
  });

  it('is never better than a C for a lost contract', () => {
    expect(gradeOf(front, fought(parDps(CONTRACT_BY_ID.border) * 3), false, 100).grade).toBe('C');
  });

  it('asks more of you on a harder contract', () => {
    expect(parDps({ kind: 'front', difficulty: 3 })).toBeGreaterThan(parDps(front) * 3);
  });

  it('keeps the best of two grades', () => {
    expect(betterGrade('B', 'A')).toBe('A');
    expect(betterGrade('S', 'D')).toBe('S');
    expect(betterGrade(undefined, 'C')).toBe('C');
  });

  it('goes on the payout, and your best on each contract is kept', () => {
    let state = newGame(1, 'Aria', 'fire');
    const report = fought(parDps(CONTRACT_BY_ID.border) * 0.7);
    state = reduce(state, { type: 'contractFinished', result: { contract: 'border', victory: true, kills: 10, loot: 5, report } });
    expect(state.lastPayout?.grade).toBe('B');
    expect(state.lastPayout?.newBest).toBe(true);
    expect(state.lastPayout?.report?.dealt).toBe(report.dealt);
    expect(state.hero.grades?.border).toBe('B');
    // A worse outing doesn't take it away; a better one replaces it.
    state = reduce(state, { type: 'contractFinished', result: { contract: 'border', victory: false, kills: 0, loot: 0, report: fought(1) } });
    expect(state.lastPayout?.newBest).toBe(false);
    expect(state.hero.grades?.border).toBe('B');
    state = reduce(state, { type: 'contractFinished', result: { contract: 'border', victory: true, kills: 10, loot: 5, report: fought(parDps(CONTRACT_BY_ID.border) * 2) } });
    expect(state.hero.grades?.border).toBe('S');
    // (An outing with no report, from an older build, gets no grade.)
    state = reduce(state, { type: 'contractFinished', result: { contract: 'bog', victory: true, kills: 1, loot: 0 } });
    expect(state.lastPayout?.grade).toBeUndefined();
  });
});
