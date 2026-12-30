/* How rare a spell is, and what it does, in as few words as will fit by a thumb: for the names that come up by the spell
   buttons, the card you get for holding one, and the lists. (No React here.) */
import { SKIES, SPELLS } from './content';
import { fit, type Fit, inForm } from './affinity';
import { inWeather, isWeather, type WeatherId } from './weather';
import type { Element, SpellDef, SpellId } from './types';

export interface Rarity {
  name: string;
  color: string;
  stars: number;
}
/** By the rank it's taught at; and past them all, the ones nobody teaches. */
export const RARITIES: Rarity[] = [
  { name: 'Common', color: '#c9cede', stars: 1 },
  { name: 'Uncommon', color: '#6fe08a', stars: 2 },
  { name: 'Rare', color: '#5cb8ff', stars: 3 },
  { name: 'Epic', color: '#cf8bff', stars: 4 },
  { name: 'Legendary', color: '#ffc94a', stars: 5 },
  { name: 'Mythic', color: '#ff6b8f', stars: 6 },
];
export const rarityOf = (s: Pick<SpellDef, 'rank' | 'secret'>): Rarity => RARITIES[s.secret ? RARITIES.length - 1 : Math.min(RARITIES.length - 2, s.rank)];

/** ...and a weapon's, or a form's: a Mythic one is somebody's own, and there's only the one of it. */
export const gearRarity = (d: { rank: number }): Rarity => RARITIES[Math.min(RARITIES.length - 1, d.rank)];

const n = (x: number) => Math.round(x).toLocaleString('en-US');

/** What it'd do in this mage's hands, in a word or two: a number if there's one to give. */
export function amountOf(s: SpellDef, power: number): { amount: string; of: string } {
  const a = s.potency * power;
  if (s.id === 'blooddraw') return { amount: '1 of 8', of: 'which one’s luck' };
  if (s.id === 'subjugate') return { amount: 'Knockout', of: 'for anybody much weaker' };
  if (s.flies) return { amount: 'Flight', of: `for ${s.flies} seconds` };
  if (s.sinks) return { amount: '+20%', of: 'a second to your next shadow spell' };
  if (s.slips) return { amount: 'Dodges', of: `everything, for ${s.slips} seconds` };
  if (s.gathers) return s.gathers.of.length > 1 ? { amount: 'All of it', of: 'gold, health, mana and scrolls' } : { amount: { gold: 'Gold', health: 'Health', mana: 'Mana', scroll: 'Scrolls' }[s.gathers.of[0]], of: 'off the ground, to you' };
  if (s.id === 'locustswarm') return { amount: 'Distracts', of: 'no damage' };
  if (isWeather(s.id)) return SKIES[s.id];
  if (s.id === 'parasite') return { amount: '+1 a second', of: 'Attack and Defense, out of theirs' };
  if (s.id === 'scalesoftruth') return { amount: `${n(a)}+`, of: 'damage' };
  if (s.id === 'grudgestar') return { amount: `${n(a)}+`, of: 'damage, more the more it takes' };
  if (s.id === 'rampart') return { amount: n(a * 0.8 * 7), of: 'blocked, by seven stones' };
  if (s.kind === 'heal') return { amount: `+${n(a)}`, of: 'health' };
  if (s.id === 'latticeward') return { amount: n(a), of: 'blocked by each plate' };
  if (s.kind === 'ward') return { amount: n(a), of: 'blocked' };
  if (s.kind === 'raise') return { amount: n(a * 0.3), of: 'damage a blow, from a helper' };
  return { amount: n(a), of: 'damage' };
}

/** Who it reaches. */
export function reachOf(s: SpellDef): string {
  if (s.flies || s.sinks || s.slips) return 'You';
  if (s.gathers) return `From ${s.gathers.reach} m around, for ${s.gathers.sec}s`;
  if (s.kind === 'chain') return `Leaps to ${s.jumps} more`;
  if (s.kind === 'volley') return 'A spread of missiles';
  if (s.kind === 'ward') return 'Guards you';
  if (s.kind === 'heal') return s.radius ? `You and friends within ${s.radius} m` : 'You';
  if (isWeather(s.id)) return 'The whole field';
  if (s.id === 'parasite') return 'One foe, then it spreads';
  if (s.kind === 'raise') return '';
  if (!s.radius) return 'Where you’re aiming';
  return `${s.kind === 'nova' ? 'All round you' : 'Everyone'} within ${s.radius} m`;
}

/** One of the buttons' tags. */
export interface SpellTag {
  id: SpellId;
  name: string;
  rarity: Rarity;
  amount: string;
  of: string;
  reach: string;
  cost: string;
  /** Strong against whoever you're facing, or weak (see affinity.ts). */
  fit?: Fit;
}
/** Does it hurt anybody? (What mends or guards you is the same whatever you're wearing and whoever's there.) */
const harms = (s: SpellDef) => s.kind !== 'heal' && s.kind !== 'ward' && s.kind !== 'raise' && s.kind !== 'gather' && s.kind !== 'wings' && s.kind !== 'shade' && s.kind !== 'slip' && s.id !== 'locustswarm';
/** What the form you're in makes of it: a share of what it'd be otherwise. */
export const inFormOf = (s: SpellDef, form?: Element) => (harms(s) ? inForm(s.element, form) : 1);
/** (`form`, `foe`: what the form you're in is made of, and whoever you're facing; `sky`: the weather.) */
export function tagOf(id: SpellId, power: number, form?: Element, foe?: Element, sky?: WeatherId): SpellTag {
  const s = SPELLS[id];
  const cost = s.blood ? `${Math.round(s.blood * 100)}% health` : `${s.mana} mana`;
  return { id, name: s.name, rarity: rarityOf(s), ...amountOf(s, power * inFormOf(s, form) * (harms(s) ? inWeather(sky, s.element, id) : 1)), fit: harms(s) ? fit(s.element, foe) : 0, reach: reachOf(s), cost: `${cost} · ${s.cooldown}s` };
}

/** The orders a list of them can go in. (By damage: what's no blow at all goes last.) */
export type SpellOrder = 'school' | 'rarity' | 'damage';
const hurts = (s: SpellDef) => (s.kind === 'heal' || s.kind === 'ward' || s.kind === 'raise' || s.kind === 'gather' || s.kind === 'wings' || s.kind === 'shade' || s.kind === 'slip' || s.id === 'blooddraw' ? -1 : s.potency);
export function inOrder(all: SpellDef[], by: SpellOrder): SpellDef[] {
  if (by === 'school') return all;
  const [first, then] = by === 'rarity' ? [(s: SpellDef) => rarityOf(s).stars, hurts] : [hurts, (s: SpellDef) => rarityOf(s).stars];
  return [...all].sort((a, b) => first(b) - first(a) || then(b) - then(a));
}
