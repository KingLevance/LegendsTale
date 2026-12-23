/* The one thing you're being shown on the screen in Magacia: the story, once it's asking something of you, or whichever
   quest you're following. And who to go to about it, which is where the arrow on the ground points (see world/guide.ts). */
import { ELEMENT_COLOR } from './content';
import { nextStep, underWay, type Who } from './quests';
import { choosing, storyGoal, storyOf } from './story';
import type { Hero } from './types';

export interface Goal {
  title: string;
  goal: string;
  color: string;
  /** Whoever you'd see about it. (A contract's always the board, and so Venn.) */
  who: Who | 'rook';
}
const STORY = '#b79cff';

export function trackedGoal(hero: Hero): Goal | null {
  const main = storyGoal(hero);
  const q = underWay(hero)[0];
  if (main && (!q || storyOf(hero).revealed)) return { title: main.title, goal: main.goal, color: STORY, who: choosing(hero) ? 'rook' : 'venn' };
  if (!q) return null;
  const step = nextStep(hero, q.id)!;
  return { title: q.name, goal: step.goal, color: ELEMENT_COLOR[q.id], who: step.kind === 'talk' ? step.who : 'venn' };
}
