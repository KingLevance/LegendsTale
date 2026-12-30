/* Which magic beats which. The eight elements stand round a wheel, and each one beats the next two: that's the whole of it.
   (So each is beaten by the two before it, none's better than the rest, and there's nothing to learn by heart but the order.)

   It counts three ways:
   - What you hit has an element, or hasn't (`foeElement`): the two that beat it do more to it, the two it beats do less.
   - The form you're in has one, or hasn't (OUTFITS): its own element does more for you, and the two that beat it do less.
     That's part of resonance (see resonanceOf in game.ts): how well your weapon, your form and your spells match.
   - And the two that beat your form hurt you more, and the two it beats hurt you less.
   Two of the same element are nothing special to each other. It's only ever between you and them: the armies hit each other
   as hard as they always did. How it's drawn is in components/Elements.tsx. */
import { STAIR } from './climb';
import type { Biome, ContractDef, Element, NationId, UnitKind } from './types';

export const WHEEL: readonly Element[] = ['fire', 'frost', 'wind', 'earth', 'storm', 'light', 'shadow', 'arcane'];

/** What a blow's worth against somebody it's strong against, and weak against. */
export const STRONG = 1.4;
export const WEAK = 0.7;
/** What the form you're in does to your own blows: of its element, and of the two that beat it. */
export const MATCH = 1.15;
export const CLASH = 0.85;
/** What it does to theirs: of the two that beat it, and of the two it beats. */
export const HURTS_MORE = 1.2;
export const HURTS_LESS = 0.8;

/** Who an element beats, and who beats it. */
const by = (e: Element, n: number) => WHEEL[(WHEEL.indexOf(e) + n + WHEEL.length) % WHEEL.length];
export const beats = (e: Element): [Element, Element] => [by(e, 1), by(e, 2)];
export const beatenBy = (e: Element): [Element, Element] => [by(e, -1), by(e, -2)];

/** Why, in a line each: what it does to the first it beats, and to the second. */
export const WHY: Record<Element, [string, string]> = {
  fire: ['Fire melts ice.', 'The harder the wind blows, the higher a fire burns.'],
  frost: ['Frost freezes the air until it can’t move.', 'Ice gets into the cracks and splits stone.'],
  wind: ['Wind wears stone down to sand.', 'Wind blows the storm clouds away.'],
  earth: ['Lightning goes into the ground and stops there.', 'Light can’t get through stone.'],
  storm: ['Storm clouds cover up the sun.', 'Lightning lights up the dark.'],
  light: ['It can’t be dark where there’s light.', 'Light shows you how the trick is done.'],
  shadow: ['Shadow swallows loose magic.', 'Shadow puts a flame out.'],
  arcane: ['Arcane magic takes the heat out of a fire.', 'Arcane magic turns ice back into water.'],
};

/** How each does against each, worked out once: this is asked for every blow that lands. */
const FIT = Object.fromEntries(WHEEL.map((a) => [a, Object.fromEntries(WHEEL.map((b) => [b, beats(a).includes(b) ? 1 : beatenBy(a).includes(b) ? -1 : 0]))])) as Record<string, Record<Element, Fit> | undefined>;
/** Strong (1), weak (-1), or neither. */
export type Fit = 1 | 0 | -1;
/** How a blow of `a` does against somebody of `b`. (An arrow's nothing in particular, and nor are most people.) */
export const fit = (a: string | undefined, b: Element | undefined): Fit => (a && b && FIT[a]?.[b]) || 0;

/** ...as a share of what it'd be worth against anybody else. */
export const against = (a: string | undefined, b: Element | undefined): number => {
  const f = fit(a, b);
  return f > 0 ? STRONG : f < 0 ? WEAK : 1;
};
/** What your form makes of a blow of yours. */
export const inForm = (a: string | undefined, form: Element | undefined): number => (form && a === form ? MATCH : fit(a, form) > 0 ? CLASH : 1);
/** What your form makes of a blow of somebody else's. */
export const borne = (theirs: string | undefined, form: Element | undefined): number => {
  const f = fit(theirs, form);
  return f > 0 ? HURTS_MORE : f < 0 ? HURTS_LESS : 1;
};

// ---------------------------------------------------------------------------------------------------------------------
// Who's what.

/** Each nation's soldiers and archers, and then its champions and war mages: so no one element does for a whole army. */
const NATION: Record<NationId, [Element, Element]> = {
  aurelia: ['light', 'arcane'], // By sun and shield, and with the best mages money can buy.
  drakmoor: ['fire', 'earth'], // Forges, and what comes out of them.
  verdane: ['earth', 'wind'], // Roots, and leaves.
  frostmark: ['frost', 'storm'], // Up a mountain, in the weather.
};
/** The dead are whatever they've been lying in: the skeletons, and the mages among them. */
const DEAD: Record<Biome, [Element, Element]> = {
  plains: ['earth', 'arcane'],
  ruins: ['shadow', 'frost'],
  snow: ['frost', 'arcane'],
  desert: ['fire', 'arcane'],
};
/** Whoever gets them up again. */
const WARLORD: Element = 'shadow';
/** The Concord's own people, wherever they turn up. */
export const CONCORD: Element = 'arcane';

/** What somebody on a contract is. (Anybody with a name of their own has an element of their own: a hunt's or a step's is in
    its row; Perrin's and Selwyn's are given them in sim.ts. The King's got all eight, so nothing's strong against him.) */
export function foeElement(c: Pick<ContractDef, 'employer' | 'enemy' | 'biome'>, team: 0 | 1, kind: UnitKind): Element | undefined {
  if (kind === 'boss') return WARLORD;
  if (kind === 'fiend' || kind === 'spitter') return DEAD[c.biome][kind === 'spitter' ? 1 : 0];
  const nation = team === 0 ? c.employer : c.enemy;
  return nation && NATION[nation][kind === 'brute' || kind === 'mage' ? 1 : 0];
}

/** Who you'll be up against, for the board: what they're called, and what they are. */
export function foesOf(c: ContractDef): { who: string; element: Element }[] {
  if (c.id === STAIR) return [];
  const of = (who: string, kind: UnitKind) => ({ who, element: foeElement(c, 1, kind)! });
  const hunted = c.hunt ? [{ who: c.hunt.name, element: c.hunt.element }] : [];
  if (c.enemy) return [...hunted, of('Soldiers', 'soldier'), of('Champions and mages', 'brute')];
  if (!c.enemies) return hunted;
  return [...hunted, of('Skeletons', 'fiend'), of('Bone Mages', 'spitter'), ...(c.hunt ? [] : [of(c.id === 'crypt' ? 'The Hollow King' : 'Their Warlord', 'boss')])];
}

// ---------------------------------------------------------------------------------------------------------------------
// In words.

const pct = (k: number) => `${Math.round(Math.abs(k - 1) * 100)}%`;
const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

/** What a form's element does for you, all of it. */
export function formNote(e?: Element): string {
  if (!e) return 'This form has no element, so every kind of magic works the same for you.';
  const [a, b] = beatenBy(e);
  const [c, d] = beats(e);
  return `${upper(e)} spells and attacks hit ${pct(MATCH)} harder in this form. ${upper(a)} and ${b} beat ${e}, so they hit ${pct(CLASH)} softer when you use them, and they hurt you ${pct(HURTS_MORE)} more. ${upper(c)} and ${d} hurt you ${pct(HURTS_LESS)} less.`;
}

/** ...and just what it does for the weapon in your hand, for the end of what's said about resonance. */
export function formLine(form: Element | undefined, weapon: { name: string; element: Element }): string {
  const e = weapon.element;
  if (!form) return 'Your form has no element, so it makes no difference.';
  if (form === e) return `Your form is ${e} too, so ${e} spells and attacks hit another ${pct(MATCH)} harder.`;
  if (inForm(e, form) < 1) return `But your form is ${form}, and ${e} beats ${form}, so ${e} spells and your ${weapon.name} hit ${pct(CLASH)} softer. Another form would suit it better.`;
  return `Your form is ${form}, so ${form} spells hit ${pct(MATCH)} harder, and ${beatenBy(form).join(' and ')} spells hit ${pct(CLASH)} softer.`;
}

/** One element, to whoever's in that form: what it beats, and what the form makes of it. */
export function elementNote(e: Element, form?: Element): string {
  const wheel = `${upper(e)} beats ${beats(e).join(' and ')}, and loses to ${beatenBy(e).join(' and ')}.`;
  if (!form) return `${wheel} Your form has no element, so none of them is anything special to you.`;
  if (e === form) return `${wheel} It’s what your form is, so your ${e} spells and attacks hit ${pct(MATCH)} harder.`;
  const f = fit(e, form);
  if (f > 0) return `${wheel} Your form is ${form}, so your ${e} hits ${pct(CLASH)} softer, and theirs hurts you ${pct(HURTS_MORE)} more.`;
  if (f < 0) return `${wheel} Your form is ${form}, so theirs hurts you ${pct(HURTS_LESS)} less.`;
  return `${wheel} It’s nothing special to your form.`;
}
