/* Which icon stands for what: names of the badges in Icon.tsx. */
import type { Element, OutfitDef, OutfitId, SpellId, StaffDef, WeaponKind } from '../engine/types';
import type { StationId } from '../world/arena';

/** Each kind of magic, by the best known of its spells. */
export const ELEMENT_ICON: Record<Element, string> = { fire: 'fireball', frost: 'frostshard', storm: 'spark', earth: 'earthenfangs', wind: 'galecrescent', shadow: 'graspingdark', light: 'halo', arcane: 'arcaneorb' };

/** Every outfit has its portrait. */
export const OUTFIT_ICON = (id: OutfitId): string => `wear_${id}`;

/** Every spell has a badge of its own, under its id. */
export const SPELL_ICON = (id: SpellId): string => id;

const WEAPON_ICON: Record<WeaponKind, string> = { staff: 'staff', grimoire: 'grimoire', sword: 'sword', chains: 'chains', scythe: 'scythe', gauntlets: 'gauntlets', bow: 'bow', spear: 'spear', daggers: 'daggers', hammer: 'hammer', fans: 'fans', talismans: 'talismans', cannon: 'cannon', drum: 'drum', mirror: 'mirror', strings: 'puppet', axe: 'axe', flail: 'flail', ring: 'throwring' };
/** The kinds there are of more than one element: a badge for each. */
const OF_EACH = new Set<WeaponKind>(['staff', 'grimoire', 'sword', 'spear']);
/** A weapon's badge, in its own element's colour. */
export const weaponIcon = (w: Pick<StaffDef, 'kind' | 'element'>): string => (OF_EACH.has(w.kind) ? `${w.kind}_${w.element}` : WEAPON_ICON[w.kind]);

/** What's on a weapon's card, and a form's. (With some of them what's in one hand doesn't tell you what it is: those have their badge.) */
const HALF = new Set<WeaponKind>(['drum', 'chains', 'strings', 'flail']);
export const weaponArt = (w: Pick<StaffDef, 'id' | 'kind' | 'element'>) => (HALF.has(w.kind) ? { art: weaponIcon(w), badge: true, marked: true, element: w.element } : { art: `cut_${w.id}`, element: w.element });
export const formArt = (o: Pick<OutfitDef, 'id' | 'element'>) => ({ art: `cut_${o.id}`, element: o.element });

const STATION_ICON: Record<StationId, string> = { hob: 'galecrescent', meet: 'treat', pet: 'treat', contracts: 'contracts', staffs: 'staff', school: 'grimoire', teacher: 'grimoire', leave: 'contracts', tower: 'contracts', arbiter: 'staff', lodge: 'lantern', tansy: 'lantern', petroom: 'pets', tuck: 'pets', reed: 'rod_earth', fish: 'rod_earth', cellar: 'lantern', seal: 'kingsmark', cells: 'lock', inmate: 'lock', mine: 'lantern', neighbor: 'spear', desk: 'notes', study: 'lantern', venn: 'contracts', bed: 'bed', robes: 'robes', rook: 'spear' };

/** The badge for whoever or whatever you're standing by: a school's door and its teacher have their own element's. */
export const stationIcon = (s: { id: StationId; school?: Element }): string => ((s.id === 'school' || s.id === 'teacher') && s.school ? ELEMENT_ICON[s.school] : STATION_ICON[s.id]);
