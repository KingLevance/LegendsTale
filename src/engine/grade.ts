/* The grade a contract ends with: S, A, B, C or D, from how you fought.

   Out of 100: up to 60 for the harm you did (a second, against what a mage with gear that fits the contract does: its
   "par"), up to 25 for staying on your feet (harm taken, against your own health; and every fall costs more), and 15
   for winning. A lost contract is never better than a C.

   The par is tied to the game's balance: a bot plays every contract with fitting gear in world/__tests__/bot.test.ts,
   and must earn a B or better. If that test fails after combat numbers change, retune `parDps` here. */
import { parOf } from './levels';
import type { BattleReport, ContractDef, Grade } from './types';

export const GRADES: Grade[] = ['S', 'A', 'B', 'C', 'D'];
/** The score each grade starts at. */
const FROM: Record<Grade, number> = { S: 90, A: 78, B: 64, C: 48, D: 0 };
export const GRADE_COLOR: Record<Grade, string> = { S: '#ffd54a', A: '#6fe08a', B: '#6fb8ff', C: '#c9c4d8', D: '#ff6b5e' };
export const GRADE_WORD: Record<Grade, string> = { S: 'Legendary', A: 'Masterful', B: 'Well fought', C: 'You got paid', D: 'Rough day' };

/** The harm a second a mage with gear that fits this contract does (armies give you more to hit than a raid does). */
export function parDps(c: Pick<ContractDef, 'kind' | 'level' | 'hunt'> & { id?: string }): number {
  // (A hunt you go on alone, with a walk to it and one great foe at the end: there's less to hit, and nobody to keep the rest off.)
  // (At the fire it's boxes you're there for, and there aren't many to stop you.)
  // (The first fronts are easier marks than the rest: there's less to hit, and a new mage hits it with less.)
  const on = Math.min(1, (c.level - 1) / 14);
  return parOf(c.level).attack * (c.kind === 'front' ? 2.3 + 2.8 * on : (2.3 + 1.6 * on) * (c.hunt ? 0.52 : c.id === 'embers' ? 0.7 : 1));
}

export interface Graded {
  grade: Grade;
  score: number;
  /** Harm done a minute. */
  perMinute: number;
  /** The three parts of the score: out of 60, 25 and 15. */
  damage: number;
  survival: number;
  outcome: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function gradeOf(c: Pick<ContractDef, 'kind' | 'level' | 'hunt'> & { id?: string }, r: BattleReport, victory: boolean, maxHp: number): Graded {
  const dps = r.time >= 1 ? r.dealt / r.time : 0;
  // Par earns four fifths of the marks for harm; a quarter more than par, all of them.
  const damage = 60 * clamp01(dps / parDps(c) / 1.25);
  // Taking four times your health over the fight (healed and shielded back each time) leaves nothing here.
  const survival = Math.max(0, 25 * clamp01(1 - r.taken / Math.max(1, maxHp) / 4) - 10 * r.falls);
  const outcome = victory ? 15 : 0;
  const score = Math.round(damage + survival + outcome);
  let grade = GRADES.find((g) => score >= FROM[g]) ?? 'D';
  if (!victory && GRADES.indexOf(grade) < GRADES.indexOf('C')) grade = 'C';
  return { grade, score, perMinute: Math.round(dps * 60), damage: Math.round(damage), survival: Math.round(survival), outcome };
}

/** The better of two grades (either may be missing). */
export function betterGrade(a: Grade | undefined, b: Grade | undefined): Grade | undefined {
  if (!a) return b;
  if (!b) return a;
  return GRADES.indexOf(a) <= GRADES.indexOf(b) ? a : b;
}
