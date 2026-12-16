/* Turning a game into text and back, kept apart from storage so it can be tested. Old or broken saves come back as
   null (a fresh start) rather than crashing the app. When GameState changes shape, bump `version` and migrate here. */
import { CLASSES } from './content';
import type { GameState } from './types';

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<GameState>;
    if (s.version !== 1 || !s.hero || !(s.hero.classId in CLASSES)) return null;
    return s as GameState;
  } catch {
    return null;
  }
}
