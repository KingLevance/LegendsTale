/* The Contract Board, sorted: the story's own work, the side quests, and the contracts anybody can take. Each contract is
   under one of them and no other, so nobody sets out on the wrong sort of thing by mistake. */
import { CAUSES, CONTRACT_BY_ID, CONTRACTS, HUNTS, KINGS, LANTERNS, STAIRS } from './content';
import { contractLock } from './game';
import { trackedGoal } from './goal';
import { nextStep, underWay } from './quests';
import { storyGoal, storyOf, SUNDERING } from './story';
import type { ContractDef, Hero } from './types';

export type BoardTab = 'main' | 'side' | 'contracts';

/** The story's: what it's asking for now, and whatever of it can be gone back to. */
export function storyContracts(hero: Hero): ContractDef[] {
  if (hero.licensed === false) return [];
  const now = storyGoal(hero)?.contract;
  const again = [...CAUSES, ...LANTERNS, ...KINGS].filter((c) => !contractLock(hero, c)).map((c) => c.id);
  return [...new Set([...(now ? [now] : []), ...again, ...(storyOf(hero).settled ? [SUNDERING] : [])])].map((id) => CONTRACT_BY_ID[id]);
}
/** Anybody's. */
export function openContracts(hero: Hero): ContractDef[] {
  const story = storyContracts(hero);
  // (The King's Stair first, once there is one.)
  return [...(contractLock(hero, STAIRS) ? [] : [STAIRS]), ...CONTRACTS.filter((c) => !story.includes(c))];
}
/** Hunts done with, for another go. (One that's still wanted is on its quest.) */
export const oldHunts = (hero: Hero): ContractDef[] =>
  HUNTS.filter((h) => hero.completed[h.id] && !underWay(hero).some((q) => ((s) => s?.kind === 'hunt' && s.contract === h.id)(nextStep(hero, q.id))));

/** Which to open it at: wherever what you're following is. */
export const boardTab = (hero: Hero): BoardTab => (hero.licensed === false ? 'main' : trackedGoal(hero)?.side ? 'side' : storyGoal(hero)?.contract ? 'main' : 'contracts');
