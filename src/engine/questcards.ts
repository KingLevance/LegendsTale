/* The Quests page, a card to each thing there is to do (see components/QuestPage.tsx): what you do, who to or who with, where
   that is, and what it pays. All of it's told from the quests and the story themselves; there's nothing here to keep up. */
import { contractLock, rankOf } from './game';
import { CONTRACT_BY_ID, STAIRS } from './content';
import { dockGoal } from './fishing';
import { type Goal, trackedGoal, whoNow } from './goal';
import { type PetKind, PETS } from './pets';
import { asker, giver, nextStep, offersOf, QUEST_LIST, type QuestDef, questDone, teller, underWay, whereIs } from './quests';
import { NIGHT_IDS, RECORDS } from './records';
import { MAGIC } from './schools';
import { LANTERN_ID, storyGoal, storyOf } from './story';
import type { ContractDef, Element, Hero, StaffId, Who } from './types';

/** Whose portraits there are (assets/icons/head_*.png: see scripts/heads.cjs). */
export const HEADS = new Set(['venn', 'rook', 'rime', 'tuck', 'reed', 'orla', 'bim', 'hob', 'fire', 'frost', 'storm', 'earth', 'wind', 'shadow', 'light', 'arcane',
  'pit', 'bramble', 'ridge', 'glass', 'karrow', 'warden', 'hild', 'chainhouse', 'nightwatch', 'elderhay', 'overdue', 'coldcinder', 'longwinter', 'jars', 'rockbreaker', 'gullet', 'temper', 'lamplighter', 'snuffer', 'headmaster']);

export type Sort = 'story' | 'on' | 'new' | 'done';
export interface QuestCard {
  id: string;
  sort: Sort;
  title: string;
  /** What you do (Talk to, Defeat), and who or what to. */
  verb: string;
  who: string;
  /** The picture of them (a name in ui/Icon.tsx). */
  face: string;
  /** Where, and what that's part of. */
  place: string;
  within?: string;
  /** What the next of it pays, if it's a job; and what the whole of it leads to. */
  pay?: number;
  xp?: number;
  staff?: StaffId;
  pet?: PetKind;
  /** It's this that the arrow's pointing to. */
  following?: boolean;
  /** Not open yet, and why. */
  lock?: string | null;
}

/** The badge for a contract: what sort of a fight it is. */
export const contractIcon = (c: ContractDef) => (c.hunt && !NIGHT_IDS.includes(c.id) ? 'hunt' : c.id === LANTERN_ID || c.id === RECORDS ? 'lantern' : c.kind === 'front' ? 'front' : 'raid');

type On = Pick<QuestCard, 'verb' | 'who' | 'face' | 'place' | 'within' | 'pay' | 'xp' | 'lock'>;
/** Something that's done by taking a contract. */
function onContract(hero: Hero, c: ContractDef): On {
  const lock = contractLock(hero, c);
  const at = { place: c.name, within: c.id === RECORDS ? undefined : `Level ${c.level}`, pay: c.pay || undefined, xp: c.xp || undefined, lock };
  if (c.hunt) return { verb: 'Defeat', who: c.hunt.name, face: HEADS.has(c.id) ? `head_${c.id}` : contractIcon(c), ...at };
  return { verb: c.kind === 'front' ? 'Win the battle' : 'Win', who: c.name, face: contractIcon(c), ...at, place: 'Contract Board' };
}
/** ...and something that's done by going to see somebody. */
const toSee = (who: Who): On => ({ verb: 'Talk to', who: teller(who), face: `head_${who}`, place: who in MAGIC ? MAGIC[who as Element].hall : who === 'orla' ? 'Orla’s shop' : who === 'bim' ? 'The Changing Room' : who === 'venn' ? 'Contract Board' : 'The plaza', within: 'Magacia' });

/** Whoever and wherever the goal in the corner means. */
const SEE: Partial<Record<Goal['who'], On>> = {
  rook: { verb: 'Talk to', who: 'Perrin', face: 'head_rook', place: 'By the fountain', within: 'Magacia' },
  yard: { verb: 'Go to', who: 'The training yard', face: 'exam', place: 'Through the arch', within: 'Magacia' },
  arbiter: { verb: 'Go up to', who: 'The Concord’s tower', face: 'contracts', place: 'Top of the plaza', within: 'Magacia' },
  tansy: { verb: 'Go to', who: 'Your room', face: 'lantern', place: 'Lantern House', within: 'Magacia' },
  desk: { verb: 'Write a letter', who: 'At your desk', face: 'notes', place: 'Your room', within: 'Lantern House' },
  door: { verb: 'Take the letter to', who: 'Perrin’s door', face: 'head_rook', place: 'Lantern House', within: 'Magacia' },
  study: { verb: 'Talk to', who: 'Grandmaster Venn', face: 'head_venn', place: 'Venn’s room', within: 'Lantern House' },
  bag: { verb: 'Open', who: 'This book', face: 'bag', place: 'Right here' },
  pet: { verb: 'Find', who: 'Somebody new', face: 'pets', place: 'In the city', within: 'Magacia' },
  tuck: { verb: 'Talk to', who: 'Mr. Tuck', face: 'head_tuck', place: 'The green door', within: 'Lantern House' },
  reed: { verb: 'Talk to', who: 'Reed', face: 'head_reed', place: 'The Sky Dock', within: 'Magacia' },
  cells: { verb: 'Talk to', who: 'Speaker Rime', face: 'head_rime', place: 'The cells', within: 'Under the castle' },
};
const where = (g: Goal): On => SEE[g.who] ?? toSee(g.who as Who);

function side(hero: Hero, q: QuestDef): On {
  const step = nextStep(hero, q.id)!;
  if (step.kind === 'talk') return toSee(step.who);
  if (step.kind === 'meet') return { verb: 'Find', who: PETS[step.pet].species, face: 'pets', place: 'In the city', within: 'Magacia' };
  return onContract(hero, CONTRACT_BY_ID[step.contract]);
}

/** All of them: the story first, then what you're on, whoever's got something to ask, and what's been done. */
export function questCards(hero: Hero): QuestCard[] {
  const now = trackedGoal(hero);
  const out: QuestCard[] = [];
  const main = storyGoal(hero);
  const c = main?.contract ? CONTRACT_BY_ID[main.contract] : undefined;
  const active = underWay(hero);
  // (Being shown round: there's that first, and it isn't one of the rest.)
  const other = now && !now.side && !now.ask && now.title !== main?.title && now.who !== 'reed' && now.title !== STAIRS.name;
  if (other) out.push({ id: 'first', sort: 'story', title: now.title, ...where(now), following: true });
  if (main) {
    const stands: On = c ? onContract(hero, c) : hero.licensed === false ? { verb: 'Sit for', who: 'Your license', face: 'exam', place: 'Contract Board', within: 'Magacia' } : main.job ? { ...toSee('venn'), verb: 'Take a job from' } : where({ who: whoNow(hero) } as Goal);
    out.push({ id: 'story', sort: 'story', title: main.title, ...stands, following: now?.title === main.title });
  } else if (storyOf(hero).ending && !hero.stair) out.push({ id: 'story', sort: 'story', title: STAIRS.name, verb: 'Go up', who: 'The King’s Stair', face: 'kingsmark', place: 'The cellar', within: 'Under the tower', following: now?.title === STAIRS.name });
  for (const q of active) out.push({ id: q.id, sort: 'on', title: q.name, ...side(hero, q), staff: q.staff, pet: q.pet, following: !!now?.side && active[0].id === q.id });
  const dock = dockGoal(hero);
  if (dock) out.push({ id: 'dock', sort: 'on', title: dock.title, ...where(dock), following: now?.who === dock.who });
  for (const { quest, who } of offersOf(hero, rankOf(hero))) out.push({ id: `ask-${who}`, sort: 'new', title: quest.name, ...toSee(who), place: whereIs(quest).replace(/^(at|outside) (the )?/, (_, w: string) => (w === 'outside' ? 'Outside the ' : 'The ')), staff: quest.staff, pet: quest.pet, following: !!now?.ask && now.who === who });
  for (const q of QUEST_LIST) if (questDone(hero, q.id)) out.push({ id: q.id, sort: 'done', title: q.name, verb: 'Done for', who: teller(asker(q)), face: `head_${asker(q)}`, place: MAGIC[giver(q)].hall, within: 'Magacia', staff: q.staff, pet: q.pet });
  return out;
}
