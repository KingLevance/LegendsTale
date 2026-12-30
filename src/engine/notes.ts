/* Everything you've written down (the Notes page of the book, and components/NotesPage.tsx): the story so far, what you've found
   out since, what didn't add up, and the King's own pages. The newest of each comes first. */
import { ENDING, jobOf, RETURNED, SUMMONS } from './after';
import { CELLAR_NOTE } from './cellar';
import { CONTRACT_BY_ID } from './content';
import { FEATHER_NOTE } from './feather';
import { HEIR } from './heir';
import { FOUND, MATCHED, STONES } from './records';
import { STAIR_PAGES } from './stairpages';
import { CAUSED, CHOICE, type Clue, CLUES, NOTES, REVEAL, RISING, storyOf, storySoFar } from './story';
import { PERMISSION } from './tower';
import type { Hero } from './types';

export interface Note {
  id: string;
  title: string;
  text: string[];
  icon: string;
  /** Which contract it turned up on. */
  from?: string;
  /** What's over it, if it's the first of its sort. */
  head?: string;
}

export function notesOf(hero: Hero): Note[] {
  const { clues, revealed, rubbing, choice, invited, heard, caused, settled, founder, rime, pick, helped, summoned, ending, letters, matched, searched, saved, stones, tombed, feather, cellar } = storyOf(hero);
  const pell: Clue[] = [...(feather?.palace ? [FEATHER_NOTE.palace] : []), ...(feather?.crossed ? [FEATHER_NOTE.crossed] : [])];
  const done = helped && jobOf(choice, pick)?.done;
  const since: Clue[] = [...(ending ? [ENDING[ending].told] : []), ...(summoned && choice === 'overthrow' ? [RETURNED] : []), ...(summoned ? [SUMMONS[choice!].given] : []), ...(tombed ? [FOUND.tombed] : []), ...(stones && choice ? [STONES[choice].given] : []), ...(done ? [done] : []), ...(rime ? [HEIR[choice!].note] : []), ...(saved && choice === 'overthrow' ? [FOUND.saved] : []), ...(founder ? [choice === 'uphold' ? NOTES.hand : NOTES.founder] : []), ...(settled ? [CHOICE[choice!].settled, NOTES.letters] : []), ...(caused ? [CAUSED[choice!]] : []), ...(choice === 'uphold' ? (heard ? [PERMISSION, NOTES.chair] : invited ? [CHOICE.uphold.given] : []) : heard ? [CHOICE[choice!].given] : [])];
  // (As much of it as you've worked out so far.)
  const first: Clue[] = [...(searched ? [NOTES.eskerfell, NOTES.courts, NOTES.sundering] : []), ...(matched ? [MATCHED] : []), ...(letters ? [FOUND.letters] : [])];
  const found = revealed ? [...(cellar === 'open' ? [CELLAR_NOTE] : []), ...since, ...(rubbing ? [NOTES.rubbing] : []), NOTES.selwyn, REVEAL, ...pell, ...first] : [...pell, ...first];
  const left = CLUES.filter((id) => !clues.includes(id));
  const headed = (head: string, all: Note[]) => all.map((n, i) => (i ? n : { ...n, head }));
  return [
    { id: 'story', title: 'The story so far', text: storySoFar(hero), icon: 'grimoire' },
    ...headed('WHAT YOU’VE FOUND OUT', found.map((n) => ({ id: n.title, title: n.title, text: [n.text], icon: 'notes' }))),
    ...headed(`THINGS THAT DON’T ADD UP · ${clues.length} OF ${CLUES.length}`, [
      ...clues.map((id) => ({ id: `clue-${id}`, title: RISING[id].clue.title, text: [RISING[id].clue.text], icon: 'raid', from: CONTRACT_BY_ID[id].name })),
      ...(clues.length && left.length ? [{ id: 'left', title: 'Still to find', text: ['Perrin keeps spotting them. There’s nothing yet from:', ...left.map((id) => CONTRACT_BY_ID[id].name)], icon: 'lock' }] : []),
    ]),
    ...headed('THE KING’S PAGES', STAIR_PAGES.slice(0, hero.pages ?? 0).map((p, i) => ({ id: `page-${i}`, title: `Page ${i + 1}`, text: [...p.body, `Signed, ${p.sign}`], icon: 'kingsmark' })).reverse()),
    ...headed('MONEY', hero.tithed ? [{ id: 'tithe', title: 'The tithe', text: [`The Concord has taken ${hero.tithed.toLocaleString('en-US')} gold on the wars you’ve fought in so far.`], icon: 'front' }] : []),
  ];
}
