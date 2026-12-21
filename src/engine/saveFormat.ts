/* Turning a game into text and back, kept apart from storage so it can be tested. Old or broken saves come back as
   null (a fresh start) rather than crashing the app. When GameState changes shape, bump `version` and migrate here. */
import { SCHOOLS, SPELLS } from './content';
import type { GameState } from './types';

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
    return s as GameState;
  } catch {
    return null;
  }
}
