/* Which icon stands for what: names of the badges in Icon.tsx. */
import type { SpellId, WeaponKind } from '../engine/types';
import type { StationId } from '../world/arena';

/** Every spell has a badge of its own, under its id. */
export const SPELL_ICON = (id: SpellId): string => id;

export const WEAPON_ICON: Record<WeaponKind, string> = { staff: 'staff', grimoire: 'grimoire', sword: 'sword', chains: 'chains', scythe: 'scythe', gauntlets: 'gauntlets', bow: 'bow', spear: 'spear', daggers: 'daggers', hammer: 'hammer', fans: 'fans', talismans: 'talismans', cannon: 'cannon', drum: 'drum', mirror: 'mirror', strings: 'puppet' };

export const STATION_ICON: Record<StationId, string> = { contracts: 'contracts', staffs: 'staff', school: 'grimoire', teacher: 'grimoire', leave: 'contracts', robes: 'robes', rook: 'spear' };
