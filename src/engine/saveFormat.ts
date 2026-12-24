/* Turning a game into text and back, kept apart from storage so it can be tested. Old or broken saves come back as
   null (a fresh start) rather than crashing the app. When GameState changes shape, bump `version` and migrate here. */
import { KINGS_SPELL, KINGS_SWORD } from './after';
import { OUTFITS, SCHOOLS, SPELLS } from './content';
import { FROM_ROBE } from './outfits';
import { stockUp } from './testing';
import type { GameState, OutfitId } from './types';

/** A hero from when robes did the work and outfits were only for show. */
interface Robed {
  robes?: string[];
  outfits?: OutfitId[];
  loadout: { robe?: string; outfit?: OutfitId };
  appearance?: { outfit?: OutfitId | null };
}
/** They keep what they were seen in, and what each of their robes has become. */
function dress(h: Robed) {
  if (h.outfits) return;
  const seen = h.appearance?.outfit;
  const worn = FROM_ROBE[h.loadout.robe ?? ''] ?? 'wizard';
  h.outfits = [...new Set<OutfitId>(['wizard', ...(h.robes ?? []).map((r) => FROM_ROBE[r]).filter(Boolean), worn, ...(seen && seen in OUTFITS ? [seen] : [])])];
  h.loadout.outfit = seen && seen in OUTFITS && seen !== 'wizard' ? seen : worn;
  if (h.appearance) h.appearance.outfit = null;
  delete h.robes;
  delete h.loadout.robe;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<GameState>;
    if (s.version !== 2 || !s.hero || !(s.hero.school in SCHOOLS) || !s.hero.loadout) return null;
    // (Archived spells come out of the loadout.)
    // (Empty slots from the days of three fixed slots go too: the wheel holds only what's carried.)
    s.hero.loadout.spells = s.hero.loadout.spells.filter((id) => id && SPELLS[id] && !SPELLS[id].archived);
    dress(s.hero as unknown as Robed);
    // (Whoever saw the end of it before there was a sword to be given, or a scroll with it, has them now.)
    if (s.hero.story?.ending) {
      if (!s.hero.staffs.includes(KINGS_SWORD)) s.hero.staffs.push(KINGS_SWORD);
      if (!s.hero.spells.includes(KINGS_SPELL)) {
        s.hero.spells.push(KINGS_SPELL);
        s.hero.loadout.spells.push(KINGS_SPELL);
      }
    }
    // (Told about Hollin at the board, before there was a tower to be told it in, and not been yet: asked up there now.)
    const at = s.hero.story;
    if (at?.choice === 'uphold' && at.heard && !at.invited && !at.caused) delete at.heard;
    s.hero = stockUp(s.hero);
    return s as GameState;
  } catch {
    return null;
  }
}
