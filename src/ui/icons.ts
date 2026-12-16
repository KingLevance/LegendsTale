/* Emoji stand in for icon art until the game has its own. */
import type { SpellId } from '../engine/types';
import type { StationId } from '../world/arena';

export const SPELL_ICON: Record<SpellId, string> = {
  firebolt: '🔥',
  fireball: '💥',
  meteor: '☄️',
  frostshard: '❄️',
  frostnova: '🌀',
  spark: '⚡',
  chainlightning: '🌩️',
  mend: '💚',
  ward: '🛡️',
};

export const STATION_ICON: Record<StationId, string> = { contracts: '📜', staffs: '🪄', spells: '📖', robes: '🧥' };
