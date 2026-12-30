/* Enchanting: Bim can work a boss's essence into a form, three times over. Each time it's worth about what a rank is (see
   WORTH in outfits.ts), and what the form's good at it's a little better at; and it glows more. A common one done three
   times is as good as one three ranks up. None goes past what the King's Stair gives, at anything: those aren't Bim's to
   touch, and don't need it.
   Essence comes out of whoever was hardest to beat, and it's of whatever they were. */
import { foeElement } from './affinity';
import { stepAt } from './climb';
import { CONTRACT_BY_ID, ELEMENT_COLOR, OUTFITS } from './content';
import { RUNGS } from './harder';
import { WORTH } from './outfits';
import type { ContractDef, Element, Hero, OutfitDef, OutfitId } from './types';

export type Essence = Partial<Record<Element, number>>;
export type Enchant = 1 | 2 | 3;
export const FULL = 3;

/** How far a form's been done (0: it hasn't). */
export const enchantOf = (hero: Pick<Hero, 'enchanted'>, id: OutfitId): 0 | Enchant => (canEnchant(id) ? (hero.enchanted?.[id] ?? 0) : 0);
export const canEnchant = (id: OutfitId) => OUTFITS[id].from !== 'stair';
/** What it takes: its own element, or arcane for the ones that haven't got one. */
export const essenceFor = (id: OutfitId): Element => OUTFITS[id].element ?? 'arcane';

const ESSENCE = [3, 6, 10];
const GOLD = [400, 700, 1100, 1600, 2200];
const DEARER = [1, 2, 3.5];
/** What the next go at it costs (null: there isn't one). */
export function enchantCost(hero: Pick<Hero, 'enchanted'>, id: OutfitId): { of: Element; essence: number; gold: number } | null {
  const n = enchantOf(hero, id);
  if (!canEnchant(id) || n >= FULL) return null;
  return { of: essenceFor(id), essence: ESSENCE[n], gold: GOLD[Math.min(4, OUTFITS[id].rank)] * DEARER[n] };
}

/** How much better it gets at what it was good at by the end of it; and how much of what it was bad at goes. */
const KEENER = 0.2;
const MENDED = 0.5;
const MADE_OF = ['hp', 'defense', 'power', 'mana', 'regen', 'speed', 'haste', 'leech', 'thorns'] as const;
/** The form as it is once that's been done to it `n` times. */
export function enchanted(d: OutfitDef, n: number): OutfitDef {
  if (!n || !canEnchant(d.id)) return d;
  const k = Math.min(FULL, n) / FULL;
  const [was, to] = [WORTH[d.rank], WORTH[Math.min(5, d.rank + FULL)]];
  const best = OUTFITS.kingsfear;
  const out = { ...d };
  for (const s of MADE_OF) {
    const of = (w: [number, number]) => (s === 'power' ? w[1] : s === 'hp' || s === 'defense' ? w[0] : 0);
    const own = d[s] - of(was);
    const more = own * (own < 0 ? 1 - MENDED * k : 1 + KEENER * k) + of(was) + (of(to) - of(was)) * k;
    const fine = s === 'mana' ? 1 : s === 'regen' ? 10 : 1000;
    out[s] = Math.max(d[s], Math.min(best[s], Math.round(more * fine) / fine));
  }
  return out;
}
/** ...on whoever it belongs to. */
export const formOf = (hero: Pick<Hero, 'enchanted'>, id: OutfitId): OutfitDef => enchanted(OUTFITS[id], enchantOf(hero, id));

/** How it shows on them: in the color of what's in it, and more of it every time. (Not under the look of a form off the
    Stair: that's got plenty going on.) */
export function glowOf(hero: Pick<Hero, 'enchanted' | 'loadout' | 'appearance'>): { color: string; n: Enchant } | undefined {
  const id = hero.loadout.outfit;
  const n = enchantOf(hero, id);
  if (!n || hero.appearance?.glow === false || !canEnchant(hero.appearance?.outfit ?? id)) return undefined;
  return { color: ELEMENT_COLOR[essenceFor(id)], n };
}

/** What a won contract has in it: a boss is worth more than an army, and an army's comes from its champions. */
export function essenceWon(c: ContractDef): Essence {
  const more = c.level !== CONTRACT_BY_ID[c.id].level ? RUNGS.indexOf(c.level) + 1 : 0;
  if (c.hunt) return { [c.hunt.element]: Math.min(4, 1 + Math.ceil(c.tier * 0.6)) + more };
  if (c.essence) return { [c.essence]: Math.ceil(c.tier / 2) + more };
  if (!c.enemies || c.id === 'stair') return {};
  const boss = c.kind === 'raid' && !c.enemy;
  const of = foeElement(c, 1, boss ? 'boss' : 'brute');
  return of ? { [of]: (boss ? Math.min(4, 1 + Math.ceil(c.tier * 0.6)) : Math.ceil(c.tier / 2)) + more } : {};
}
/** ...and what there was on every step of the Stair that was won, one after another. */
export function essenceClimbed(from: number, to: number): Essence {
  const out: Essence = {};
  for (let n = from; n <= to; n++) {
    const of = stepAt(n).element;
    out[of] = (out[of] ?? 0) + (n > 50 ? 2 : 1);
  }
  return out;
}
export function plusEssence(a: Essence | undefined, b: Essence): Essence {
  const out = { ...a };
  for (const [of, n] of Object.entries(b) as [Element, number][]) out[of] = (out[of] ?? 0) + n;
  return out;
}
