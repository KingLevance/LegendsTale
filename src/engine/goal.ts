/* The one thing you're being shown on the screen in Magacia: the story, once it's asking something of you, or whichever
   quest you're following. And who to go to about it, which is where the arrow points (see world/guide.ts). */
import { bagGoal } from './bag';
import { CONTRACT_BY_ID, CONTRACTS, ELEMENT_COLOR, STAIRS } from './content';
import { dockGoal } from './fishing';
import { lessonGoal } from './forms';
import { contractLock, rankOf } from './game';
import { houseGoal } from './lodge';
import { petsOf } from './pets';
import { newIn, tuckGoal } from './petroom';
import { animalAbout, asker, giver, nextStep, offersOf, QUEST_LIST, type QuestId, teller, underWay, whereIs, type Who } from './quests';
import { cellsWaiting, choosing, comparing, letterFor, storyGoal, storyOf, towerWaiting, vennWaiting } from './story';
import type { Hero } from './types';

export interface Goal {
  title: string;
  goal: string;
  color: string;
  /** Whoever you'd see about it. (A contract's always the board, and so Venn.) */
  who: Who | 'rook' | 'yard' | 'arbiter' | 'tansy' | 'desk' | 'door' | 'study' | 'bag' | 'pet' | 'tuck' | 'reed' | 'cells';
  /** The contract it's done on, if it's one off the board. */
  board?: string;
  /** It's a side quest, and not the story. */
  side?: boolean;
  /** ...and what's next on it is on a contract that hasn't opened yet. */
  shut?: boolean;
  /** It's only that somebody's got something to ask. */
  ask?: boolean;
}
const STORY = '#b79cff';

/** The story, and once that's over, the Stair, till they've been up it. (It used to just turn up on the board, and nobody said.) */
type Main = Partial<NonNullable<ReturnType<typeof storyGoal>>> & { title: string; goal: string; stair?: boolean };
const mainGoal = (hero: Hero): Main | null =>
  storyGoal(hero) ?? (storyOf(hero).ending && !hero.stair ? { title: STAIRS.name, goal: 'Go through the King’s portal, in the cellar under the Concord’s tower. It’s on the Contract Board, too.', stair: true } : null);
/** And whoever's got nothing else to do, and pets still to find, is told who to ask: at their own school first. */
function petGoal(hero: Hero): Goal | null {
  const about = animalAbout(hero, rankOf(hero));
  if (!about) return null;
  // (Not a `side` one: that's only for a quest you've got, and there isn't one yet.)
  return { title: 'Strange Animals', goal: `There’s ${petsOf(hero).length ? 'another' : 'a'} strange animal about. Ask ${about.name}, ${about.where}.`, color: ELEMENT_COLOR[giver(about.quest)], who: asker(about.quest) };
}

/** The first of them's somewhere you're sent, before the first contract; but only till it's been asked about. */
const firstPet = (hero: Hero): Goal | null => (newIn(hero) && !petsOf(hero).length && !underWay(hero).length ? petGoal(hero) : null);

/** Everything you could be following just now, always in the same order, and which of them you are: for going round them
 *  one at a time. (None while there's a lesson to be got through: that comes first.) */
export function following(hero: Hero): { ids: (QuestId | 'story' | 'dock')[]; at: number } {
  const now = trackedGoal(hero);
  if (!now || houseGoal(hero) || bagGoal(hero) || lessonGoal(hero) || tuckGoal(hero) || firstPet(hero)) return { ids: [], at: 0 };
  const on = underWay(hero);
  const ids = [...(mainGoal(hero) ? ['story' as const] : []), ...QUEST_LIST.filter((q) => on.includes(q)).map((q) => q.id), ...(dockGoal(hero) ? ['dock' as const] : [])];
  // (It isn't one of them: they'd be going back to the first.)
  if (now.ask) return { ids, at: -1 };
  if (now.who === 'reed') return { ids, at: ids.length - 1 };
  return { ids, at: Math.max(0, ids.indexOf(now.side && on[0] ? on[0].id : 'story')) };
}

/** Who the story sends you to, just now. */
export const whoNow = (hero: Hero, stair?: boolean): Goal['who'] => (choosing(hero) || comparing(hero) ? 'rook' : cellsWaiting(hero) ? 'cells' : towerWaiting(hero) || stair ? 'arbiter' : vennWaiting(hero) ? 'study' : letterFor(hero) ? (storyOf(hero).wrote ? 'door' : 'desk') : 'venn');

export function trackedGoal(hero: Hero): Goal | null {
  // (Somebody new to the city: where they live, what they've got, and an animal to look for. Then it's the story.)
  const lesson = houseGoal(hero) ?? bagGoal(hero) ?? lessonGoal(hero) ?? tuckGoal(hero) ?? firstPet(hero);
  if (lesson) return lesson;
  // (Somebody they've asked the way to.)
  const word = hero.asking && offersOf(hero, rankOf(hero)).find((o) => o.who === hero.asking);
  if (word) return { title: word.quest.name, goal: `${teller(word.who)} has something to ask you, ${whereIs(word.quest)}.`, color: ELEMENT_COLOR[giver(word.quest)], who: word.who, ask: true };
  // (The Sky Dock waits till there's nothing else to follow, or you've said you'd rather go there first.)
  if (hero.todock && dockGoal(hero)) return dockGoal(hero);
  const main = mainGoal(hero);
  const q = underWay(hero)[0];
  // (The story, once it's got going, unless you've said you'd rather follow something else.)
  if (main && (!q || !(hero.aside ?? !(storyOf(hero).letters || storyOf(hero).revealed)))) return { title: main.title, goal: main.goal, color: STORY, who: whoNow(hero, main.stair), board: main.contract && CONTRACT_BY_ID[main.contract].name };
  if (!q) return dockGoal(hero) ?? petGoal(hero);
  const step = nextStep(hero, q.id)!;
  // (It's on a contract that isn't open yet: what to do about that comes first, or they'd be sent to a shut door.)
  const lock = !('contract' in step) ? null : contractLock(hero, CONTRACT_BY_ID[step.contract]);
  if ('contract' in step && lock) {
    const up = CONTRACTS.find((c) => !hero.completed[c.id] && !contractLock(hero, c));
    return { title: q.name, side: true, shut: true, goal: `${CONTRACT_BY_ID[step.contract].name} isn’t open yet. ${up ? `Win ${up.name}` : lock.replace(/ first$/, '')} first, in the Contracts tab.`, color: ELEMENT_COLOR[giver(q)], who: 'venn' };
  }
  return { title: q.name, side: true, goal: step.goal, color: ELEMENT_COLOR[giver(q)], who: step.kind === 'talk' ? step.who : step.kind === 'meet' ? 'pet' : 'venn', board: !('contract' in step) ? undefined : CONTRACT_BY_ID[step.contract].name };
}
