/* Whoever's hunted, or is waiting on the King's Stair, on one of the new bodies, if those are being tried (see newlook.ts): those of them
   who are people. Each in the nearest there is to what he's always worn, with his own hair and colors. (The rest aren't anybody
   you'd meet: beasts, and bones, and the big ones.) */
import type { CharacterOpts } from './characters';
import type { ModelName } from './models';
import { isTrying } from './newlook';

type Dress = Pick<CharacterOpts, 'outfit' | 'dye' | 'capeDye' | 'hatDye' | 'shawlDye' | 'hair' | 'hairColor' | 'skin' | 'glare'>;
/** By the figure each had before: what he has on, and the color of it if he's none of his own (`always`: whatever he's given, as it never showed
    on the figure he had). */
const DRESSED: Partial<Record<ModelName, Dress & { outfit: ModelName; always?: boolean }>> = {
  blackKnight: { outfit: 'menBlack' },
  vampire: { outfit: 'suitVampire', dye: '#8f2138', hair: 'mane', hairColor: '#a89a84', skin: '#f8d8c4' },
  plantWarrior: { outfit: 'suitThornling', dye: '#3f9a50', hairColor: '#2c3a20', skin: '#3a1d16', glare: '#ffe9b0', always: true },
  barbarian: { outfit: 'suitWildheart', dye: '#3f6fa8', hairColor: '#7a4c2c' },
  rogueHooded: { outfit: 'suitRanger' },
};
/** The model he's drawn with: the one he's always had, or what he has on now. */
export const huntedIn = (model: ModelName): ModelName => (isTrying() && DRESSED[model]?.outfit) || model;
/** What he's made with, all told (nothing more than the figure he had, if they aren't being tried). */
export function huntedAs(model: ModelName, dye?: string): Dress {
  const d = isTrying() ? DRESSED[model] : undefined;
  if (!d) return { outfit: model, dye };
  const { always, ...on } = d;
  return { ...on, dye: always ? on.dye : (dye ?? on.dye) };
}
