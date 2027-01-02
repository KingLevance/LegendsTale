/* Whoever's hunted, or is waiting on the King's Stair, on one of the new bodies, if those are being tried (see newlook.ts): those of them
   who are people. Each in the nearest there is to what he's always worn, with his own hair and colors. (The rest aren't anybody
   you'd meet: beasts, and bones, and the big ones.) */
import type { CharacterOpts } from './characters';
import type { ModelName } from './models';
import { isTrying } from './newlook';
import { inRanks } from './ranked';

type Dress = Pick<CharacterOpts, 'outfit' | 'dye' | 'capeDye' | 'hatDye' | 'shawlDye' | 'hair' | 'hairColor' | 'skin' | 'cape'>;
/** By the figure each had before: what he has on, and the color of it if he's none of his own. */
const DRESSED: Partial<Record<ModelName, Dress & { outfit: ModelName }>> = {
  blackKnight: { outfit: 'suitBlackIron', dye: '#5a55a0' },
  vampire: { outfit: 'suitVampire', dye: '#8f2138', hair: 'mane', hairColor: '#c8b08e', skin: '#f8d8c4' },
  plantWarrior: { outfit: 'suitThornling', dye: '#3f9a50', hairColor: '#3c5a34' },
  barbarian: { outfit: 'suitWildheart', dye: '#3f6fa8', hairColor: '#7a4c2c' },
  rogueHooded: { outfit: 'suitRanger' },
  necromancer: { outfit: 'suitPaleKing', dye: '#4b3a6b', hairColor: '#f1f0f4' },
};
/** The model he's drawn with: the one he's always had, or what he has on now. */
export const huntedIn = (model: ModelName): ModelName => (isTrying() && DRESSED[model]?.outfit) || inRanks(model, true);
/** What he's made with, all told (nothing more than a figure, if there's none of that for him: `plainly`). */
export function huntedAs(model: ModelName, dye?: string, plainly = model): Dress {
  const d = isTrying() ? DRESSED[model] : undefined;
  return d ? { ...d, dye: dye ?? d.dye } : { outfit: plainly, dye };
}
