/* The one thing you're being shown on the screen in Magacia: the story, once it's asking something of you, or whichever
   quest you're following. And who to go to about it, which is where the arrow points (see world/guide.ts). */
import { bagGoal } from './bag';
import { CONTRACT_BY_ID, CONTRACTS, ELEMENT_COLOR, STAIRS } from './content';
import { lessonGoal } from './forms';
import { contractLock } from './game';
import { houseGoal } from './lodge';
import { asker, giver, nextStep, QUEST_LIST, QUESTS, stepsDone, type QuestId, underWay, type Who } from './quests';
import { choosing, comparing, letterFor, storyGoal, storyOf, towerWaiting, vennWaiting } from './story';
import type { Hero } from './types';

export interface Goal {
  title: string;
  goal: string;
  color: string;
  /** Whoever you'd see about it. (A contract's always the board, and so Venn.) */
  who: Who | 'rook' | 'yard' | 'arbiter' | 'tansy' | 'desk' | 'door' | 'study' | 'bag' | 'pet';
  /** The contract it's done on, if it's one off the board. */
  board?: string;
  /** It's a side quest, and not the story. */
  side?: boolean;
  /** ...and what's next on it is on a contract that hasn't opened yet. */
  shut?: boolean;
}
const STORY = '#b79cff';

/** The story, and once that's over, the Stair, till they've been up it. (It used to just turn up on the board, and nobody said.) */
type Main = Partial<NonNullable<ReturnType<typeof storyGoal>>> & { title: string; goal: string; stair?: boolean };
const mainGoal = (hero: Hero): Main | null =>
  storyGoal(hero) ?? (storyOf(hero).ending && !hero.stair ? { title: STAIRS.name, goal: `There’s something new on the Contract Board. Try ${STAIRS.name.replace(/^The/, 'the')}, at the top of the Contracts tab.`, stair: true } : null);
/** And whoever hasn't got a pet, nor anything else to do, is told who to ask: at their own school first. */
function petGoal(hero: Hero): Goal | null {
  if (!storyOf(hero).ending || Object.keys(hero.pets ?? {}).length) return null;
  const all = QUEST_LIST.filter((q) => q.pet && stepsDone(hero, q.id) === 0);
  const q = all.find((o) => giver(o) === hero.school) ?? all[0];
  return q ? { title: 'Strange Animals', side: true, goal: 'All eight schools have seen a strange animal about. Ask any of the teachers, and you might end up with a pet.', color: ELEMENT_COLOR[giver(q)], who: asker(QUESTS[q.id]) } : null;
}

/** Everything you could be following just now, always in the same order, and which of them you are: for going round them
 *  one at a time. (None while there's a lesson to be got through: that comes first.) */
export function following(hero: Hero): { ids: (QuestId | 'story')[]; at: number } {
  const now = trackedGoal(hero);
  if (!now || houseGoal(hero) || bagGoal(hero) || lessonGoal(hero)) return { ids: [], at: 0 };
  const on = underWay(hero);
  const ids = [...(mainGoal(hero) ? ['story' as const] : []), ...QUEST_LIST.filter((q) => on.includes(q)).map((q) => q.id)];
  return { ids, at: Math.max(0, ids.indexOf(now.side ? on[0].id : 'story')) };
}

export function trackedGoal(hero: Hero): Goal | null {
  const lesson = houseGoal(hero) ?? bagGoal(hero) ?? lessonGoal(hero);
  if (lesson) return lesson;
  const main = mainGoal(hero);
  const q = underWay(hero)[0];
  // (The story, once it's got going, unless you've said you'd rather follow something else.)
  if (main && (!q || !(hero.aside ?? !(storyOf(hero).letters || storyOf(hero).revealed)))) return { title: main.title, goal: main.goal, color: STORY, who: main.pell ? 'arcane' : choosing(hero) || comparing(hero) ? 'rook' : towerWaiting(hero) ? 'arbiter' : vennWaiting(hero) ? 'study' : letterFor(hero) ? (storyOf(hero).wrote ? 'door' : 'desk') : 'venn', board: main.contract && CONTRACT_BY_ID[main.contract].name };
  if (!q) return petGoal(hero);
  const step = nextStep(hero, q.id)!;
  // (It's on a contract that isn't open yet: what to do about that comes first, or they'd be sent to a shut door.)
  const lock = !('contract' in step) ? null : contractLock(hero, CONTRACT_BY_ID[step.contract]);
  if ('contract' in step && lock) {
    const up = CONTRACTS.find((c) => !hero.completed[c.id] && !contractLock(hero, c));
    return { title: q.name, side: true, shut: true, goal: `${CONTRACT_BY_ID[step.contract].name} isn’t open yet. ${up ? `Win ${up.name}` : lock.replace(/ first$/, '')} first, in the Contracts tab.`, color: ELEMENT_COLOR[giver(q)], who: 'venn' };
  }
  return { title: q.name, side: true, goal: step.goal, color: ELEMENT_COLOR[giver(q)], who: step.kind === 'talk' ? step.who : step.kind === 'meet' ? 'pet' : 'venn', board: !('contract' in step) ? undefined : CONTRACT_BY_ID[step.contract].name };
}
