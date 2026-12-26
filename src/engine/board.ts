/* The Contract Board, sorted: the story's own work, the side quests, and the contracts anybody can take. Each contract is
   under one of them and no other, so nobody sets out on the wrong sort of thing by mistake. */
import { CAUSES, CONTRACT_BY_ID, CONTRACTS, HUNTS, KINGS, LANTERNS, STAIRS } from './content';
import { hangsAt } from './feather';
import { contractLock } from './game';
import { trackedGoal } from './goal';
import { nextStep, underWay } from './quests';
import { CLUES, storyGoal, storyOf, SUNDERING } from './story';
import type { ContractDef, Hero } from './types';

export type BoardTab = 'main' | 'side' | 'contracts';

/** The story's: what it's asking for now, and whatever of it can be gone back to. */
export function storyContracts(hero: Hero): ContractDef[] {
  if (hero.licensed === false) return [];
  const now = storyGoal(hero)?.contract;
  const again = [...CAUSES, ...LANTERNS, ...KINGS].filter((c) => !contractLock(hero, c)).map((c) => c.id);
  return [...new Set([...(now ? [now] : []), ...again, ...(storyOf(hero).settled ? [SUNDERING] : [])])].map((id) => CONTRACT_BY_ID[id]);
}
/** Anybody's, always in the one order, that of the way up them: what you can take, and then the next one after it, so that
    there's something to be working toward. Whatever's past that isn't up yet. (Which is yours to do now is marked, and the
    list opens at it: moving it to the top moved all the rest about.) */
export function openContracts(hero: Hero): ContractDef[] {
  const story = storyContracts(hero);
  // (The King's Stair first, once there is one.)
  const all = CONTRACTS.filter((c) => !story.includes(c));
  const open = all.filter((c) => !contractLock(hero, c));
  const next = all.find((c) => contractLock(hero, c));
  return [
    ...(contractLock(hero, STAIRS) ? [] : [STAIRS]),
    ...open,
    ...(next && (next.id !== SUNDERING || storyOf(hero).revealed) ? [next] : []),
  ];
}
/** The one of them to do now: the first you could take and haven't won. */
export const nextUp = (hero: Hero): ContractDef | undefined => openContracts(hero).find((c) => c !== STAIRS && !hero.completed[c.id] && !contractLock(hero, c));
/** What of the story's there is to be had on a contract, or has been: so nobody goes on one again wondering if it counts. */
export function clueOn(hero: Hero, c: ContractDef): { text: string; todo: boolean } | null {
  const s = storyOf(hero);
  if (!CLUES.includes(c.id) || s.letters || s.revealed || hero.licensed === false) return null;
  const found = s.clues.includes(c.id);
  const hang = hangsAt(hero, c.id);
  return { text: `${found ? '✓ Clue found' : '◆ Perrin has a clue for you here'}${hang ? ' · ◆ Hang up Pell’s feather here' : ''}`, todo: !found || hang };
}
/** Hunts done with, for another go. (One that's still wanted is on its quest.) */
export const oldHunts = (hero: Hero): ContractDef[] =>
  HUNTS.filter((h) => hero.completed[h.id] && !underWay(hero).some((q) => ((s) => s?.kind === 'hunt' && s.contract === h.id)(nextStep(hero, q.id))));

/** Which to open it at: wherever what you're following is. */
export const boardTab = (hero: Hero): BoardTab => (hero.licensed === false ? 'main' : trackedGoal(hero)?.shut ? 'contracts' : trackedGoal(hero)?.side ? 'side' : storyGoal(hero)?.contract ? 'main' : 'contracts');
