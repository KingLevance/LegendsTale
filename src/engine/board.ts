/* The Contract Board, sorted: the story, the contracts anybody can take, the side quests, the King's Stair, and what's been
   done and could be done again. Each contract is under one of them and no other, so nobody sets out on the wrong sort of thing by mistake. */
import { CAUSES, CONTRACT_BY_ID, CONTRACTS, HUNTS, KINGS, LANTERNS, STAIRS } from './content';
import { hangsAt } from './feather';
import { contractLock } from './game';
import { trackedGoal } from './goal';
import { nextStep, underWay } from './quests';
import { CLUES, storyGoal, storyOf, SUNDERING } from './story';
import type { ContractDef, Hero } from './types';

export type BoardTab = 'main' | 'contracts' | 'side' | 'stair' | 'again';

/** The story's: what it's asking for now, and whatever of it can be gone back to. */
export function storyContracts(hero: Hero): ContractDef[] {
  if (hero.licensed === false) return [];
  const now = storyGoal(hero)?.contract;
  const again = [...CAUSES, ...LANTERNS, ...KINGS].filter((c) => !contractLock(hero, c)).map((c) => c.id);
  return [...new Set([...(now ? [now] : []), ...again, ...(storyOf(hero).settled ? [SUNDERING] : [])])].map((id) => CONTRACT_BY_ID[id]);
}
/** ...and of those, the ones that aren't what's to be done now. */
export const againContracts = (hero: Hero): ContractDef[] => storyContracts(hero).filter((c) => c.id !== storyGoal(hero)?.contract);
/** Anybody's, always in the one order, that of the way up them: what you can take, and then the next one after it, so that
    there's something to be working toward. Whatever's past that isn't up yet. (Which is yours to do now is marked, and the
    list opens at it: moving it to the top moved all the rest about.) */
export function openContracts(hero: Hero): ContractDef[] {
  const story = storyContracts(hero);
  const all = CONTRACTS.filter((c) => !story.includes(c));
  const open = all.filter((c) => !contractLock(hero, c));
  const next = all.find((c) => contractLock(hero, c));
  return [
    ...open,
    ...(next && (next.id !== SUNDERING || storyOf(hero).revealed) ? [next] : []),
  ];
}
/** The one of them to do now: the first you could take and haven't won. */
export const nextUp = (hero: Hero): ContractDef | undefined => openContracts(hero).find((c) => !hero.completed[c.id] && !contractLock(hero, c));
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

/** The pages there are to it just now. (Nothing but the exam till that's been passed.) */
export function boardTabs(hero: Hero): BoardTab[] {
  if (hero.licensed === false) return ['main'];
  return ['main', 'contracts', 'side', ...(contractLock(hero, STAIRS) ? [] : ['stair' as const]), ...(againContracts(hero).length || oldHunts(hero).length || Object.keys(hero.completed).length ? ['again' as const] : [])];
}
/** Which to open it at: wherever what you're following is; and once there's nothing to follow, the Stair, if there is one. */
export function boardTab(hero: Hero): BoardTab {
  const stair = !contractLock(hero, STAIRS);
  const now = trackedGoal(hero);
  const main = storyGoal(hero);
  if (hero.licensed === false) return 'main';
  // (There's somebody halfway up it.)
  if (stair && hero.run) return 'stair';
  if (now?.shut) return 'contracts';
  if (now?.side || now?.ask) return 'side';
  if (main) return main.job ? 'contracts' : 'main';
  return stair && storyOf(hero).ending ? 'stair' : 'contracts';
}
