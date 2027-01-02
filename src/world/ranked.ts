/* Who stands in for whom in an army, on the new bodies. Only their names, by itself, for those who've no business with models (see
   hunted.ts, which the battles themselves ask). */
import type { ModelName } from './models';
import { isTrying } from './newlook';

/** The same soldiers on the new bodies, for when those are being tried (see newlook.ts). Each is made light enough to be drawn as many
    times over as the one it stands for; anybody who isn't here yet is as he was. */
const RANKS: Partial<Record<ModelName, ModelName>> = { knight: 'menKnight', blackKnight: 'menBlack', rogueHooded: 'menHooded', barbarian: 'menBarb', rogue: 'menRogue', ranger: 'menRanger', paladin: 'menPaladin', orcBrute: 'menOrc', mage: 'menMage' };
/** ...and the same one with all there is of him, for when there's only the one and he's the one you've come for. */
const ALONE: Partial<Record<ModelName, ModelName>> = { orcBrute: 'bigOrc', karrow: 'bigKarrow' };
/** Which of them is to be fetched; and which there is, if it hasn't come. */
export const inRanks = (n: ModelName, alone = false): ModelName => (isTrying() && ((alone && ALONE[n]) || RANKS[n])) || n;
