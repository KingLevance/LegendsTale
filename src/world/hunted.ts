/* Whoever's hunted, or is waiting on the King's Stair, on one of the new bodies, if those are being tried (see newlook.ts): those of them
   who are people. Each in the nearest there is to what he's always worn, with his own hair and colors. (The rest aren't anybody
   you'd meet: beasts, and bones, and the big ones.) */
import type { CharacterOpts } from './characters';
import type { ModelName } from './models';
import { isTrying } from './newlook';
import { inRanks } from './ranked';

type Dress = Pick<CharacterOpts, 'outfit' | 'dye' | 'capeDye' | 'hatDye' | 'shawlDye' | 'hair' | 'hairColor' | 'skin' | 'glasses' | 'glare' | 'shaven'>;
/** By the figure each had before: what he has on, and the color of it if he's none of his own (`always`: whatever he's given, as it never showed
    on the figure he had). */
const DRESSED: Partial<Record<ModelName, Dress & { outfit: ModelName; always?: boolean }>> = {
  blackKnight: { outfit: 'menBlack' },
  vampire: { outfit: 'suitVampire', dye: '#8f2138', hair: 'mane', hairColor: '#a89a84', skin: '#f8d8c4' },
  plantWarrior: { outfit: 'suitThornling', dye: '#3f9a50', hairColor: '#2c3a20', skin: '#3a1d16', glare: '#ffe9b0', always: true },
  barbarian: { outfit: 'suitWildheart', dye: '#3f6fa8', hairColor: '#9b999a' },
  rogueHooded: { outfit: 'suitRanger' },
};
/** ...and those who'd all the one figure between them: a crown of little skulls, and a stare. They're scholars, most of them, and very old.
    (And two who're women, in theirs as it's cut for one: see twin.ts.) */
const OLD = { outfit: 'suitVale', dye: '#4b3a6b', hair: 'mane', hairColor: '#eeece6', skin: '#e9e0d2' } as const;
const NAMED: Record<string, Dress & { outfit: ModelName }> = {
  'Chief Hild': { outfit: 'suitWildheartHers', dye: '#3f6fa8', hairColor: '#7a4c2c' },
  'Captain Fennick': { outfit: 'suitRangerHers' },
  'The Bone Scholar': { ...OLD, hair: 'beard', glasses: true },
  'The Bone Professor': { ...OLD, hair: 'beard', glasses: true },
  'Professor Mould': { ...OLD, hair: 'goatee', hairColor: '#cfd2c8', glasses: true },
  'The Old Temper': { ...OLD, hairColor: '#c3cbe6' },
  'Auntie Gloam': { outfit: 'suitTeacherOld', dye: '#6a4a8a', hair: 'loose', hairColor: '#eeeaf4', skin: '#e9dcd4' },
};
const dressOf = (model: ModelName, who = ''): (Dress & { outfit: ModelName; always?: boolean }) | undefined => (isTrying() ? (NAMED[who] ?? (model === 'necromancer' ? OLD : DRESSED[model])) : undefined);
/** The model he's drawn with: the one he's always had, or what he has on now. */
export const huntedIn = (model: ModelName, who?: string): ModelName => dressOf(model, who)?.outfit ?? inRanks(model, true);
/** What he's made with, all told (nothing more than a figure, if there's none of that for him: `plainly`). */
export function huntedAs(model: ModelName, dye?: string, plainly = model, who?: string): Dress {
  const d = dressOf(model, who);
  if (!d) return { outfit: plainly, dye };
  const { always, ...on } = d;
  return { ...on, dye: always ? on.dye : (dye ?? on.dye) };
}
