/* The one thing you're being shown on the screen in Magacia: the story, once it's asking something of you, or whichever
   quest you're following. And who to go to about it, which is where the arrow points (see world/guide.ts). */
import { CONTRACT_BY_ID, ELEMENT_COLOR } from './content';
import { lessonGoal } from './forms';
import { houseGoal } from './lodge';
import { giver, nextStep, underWay, type Who } from './quests';
import { choosing, comparing, letterFor, storyGoal, storyOf, towerWaiting, vennWaiting } from './story';
import type { Hero } from './types';

export interface Goal {
  title: string;
  goal: string;
  color: string;
  /** Whoever you'd see about it. (A contract's always the board, and so Venn.) */
  who: Who | 'rook' | 'yard' | 'arbiter' | 'tansy' | 'desk' | 'door' | 'study';
  /** The contract it's done on, if it's one off the board. */
  board?: string;
  /** It's a side quest, and not the story. */
  side?: boolean;
}
const STORY = '#b79cff';

export function trackedGoal(hero: Hero): Goal | null {
  const lesson = houseGoal(hero) ?? lessonGoal(hero);
  if (lesson) return lesson;
  const main = storyGoal(hero);
  const q = underWay(hero)[0];
  // (The story, once it's got going, unless you've said you'd rather follow something else.)
  if (main && (!q || !(hero.aside ?? !(storyOf(hero).letters || storyOf(hero).revealed)))) return { title: main.title, goal: main.goal, color: STORY, who: main.pell ? 'arcane' : choosing(hero) || comparing(hero) ? 'rook' : towerWaiting(hero) ? 'arbiter' : vennWaiting(hero) ? 'study' : letterFor(hero) ? (storyOf(hero).wrote ? 'door' : 'desk') : 'venn', board: main.contract && CONTRACT_BY_ID[main.contract].name };
  if (!q) return null;
  const step = nextStep(hero, q.id)!;
  return { title: q.name, side: true, goal: step.goal, color: ELEMENT_COLOR[giver(q)], who: step.kind === 'talk' ? step.who : 'venn', board: step.kind === 'talk' ? undefined : CONTRACT_BY_ID[step.contract].name };
}
