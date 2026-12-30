/* Pell's feather. Everybody's magic is a tiny bit lighter than it was, and Scribe Pell means to find out where it's going:
   a feather on a string gets pulled along by any magic that's drifting past, so hang it up in two places, draw a line on a
   map from each, and it's going wherever they cross. You carry it, on the contracts you've got anyway (any two of the six
   Perrin's on); and once the choice is made, Pell's got it down to one building.

   (Where it comes in the story is in STORY.md. What there is to do on the field is in world/featherpost.ts.) */
import type { Hero, SpellId } from './types';

export interface Feather {
  /** The contracts it's been hung up on. */
  hung: string[];
  /** Pell's drawn the two lines; and the rest of them. */
  crossed?: boolean;
  palace?: boolean;
}
/** Places it can be hung: what Pell calls each, and where it is on the map (of 1 by 1, north at the top). */
export const PLACES: Record<string, { name: string; x: number; y: number }> = {
  border: { name: 'the border', x: 0.4, y: 0.56 },
  bog: { name: 'the Marsh Road', x: 0.42, y: 0.9 },
  dunes: { name: 'the Dune Line', x: 0.2, y: 0.82 },
  crypt: { name: 'the old crypt', x: 0.72, y: 0.88 },
  pass: { name: 'Frostmark Pass', x: 0.62, y: 0.12 },
  nest: { name: 'the Frozen Barrow', x: 0.26, y: 0.15 },
};
export const PALACE = { x: 0.82, y: 0.42 };
/** How wide the map is for its height. */
export const MAP_WIDE = 1.75;
export const ENOUGH = 2;

export type Telling = 'ask' | 'cross' | 'palace';
type Asked = Pick<Hero, 'story' | 'licensed'>;
const had = (hero: Asked) => hero.story?.feather;

/** What Pell's got to say to you about it, if anything. */
export function pellWaiting(hero: Asked): Telling | null {
  const s = hero.story;
  if (!s || hero.licensed === false || s.ending) return null;
  // (Once they've been told what's what they needn't be sent back for it: Pell finds out without you.)
  if (s.choice) return had(hero)?.palace ? null : 'palace';
  if (s.letters || s.revealed) return carrying(hero) ? 'cross' : null;
  if (!s.feather) return s.clues.length ? 'ask' : null;
  return !s.feather.crossed && s.feather.hung.length >= ENOUGH ? 'cross' : null;
}
/** Two lines, and nobody's drawn them yet. */
const carrying = (hero: Asked) => !!had(hero) && !had(hero)!.crossed && had(hero)!.hung.length >= ENOUGH;
/** You've got it with you, and it's still to be hung up somewhere. */
export const featherLeft = (hero: Asked) => (had(hero) && !had(hero)!.crossed && !hero.story!.choice ? Math.max(0, ENOUGH - had(hero)!.hung.length) : 0);
/** There's a place for it on this contract. */
export const hangsAt = (hero: Asked, contract: string) => featherLeft(hero) > 0 && contract in PLACES && !had(hero)!.hung.includes(contract);
/** Which way it pulls from there, as a heading on the field (which has its north up the field, as the map does). */
export const pullFrom = (contract: string) => Math.atan2((PALACE.x - PLACES[contract].x) * MAP_WIDE, PALACE.y - PLACES[contract].y);

/** What Pell says, and how much of the map's drawn while it's said: how many of your lines, and then Pell's own. */
export interface Drawn {
  text: string;
  lines?: number;
  own?: boolean;
  /** They've crossed. */
  cross?: boolean;
}
export function pellSays(hero: Asked, telling: Telling): Drawn[] {
  const f = had(hero);
  if (telling === 'ask')
    return [
      { text: 'You’re Perrin’s friend, aren’t you? Would you stand on that scale for a second? Don’t worry, it weighs your magic, not you.' },
      { text: 'I thought so. I weigh everybody on the day they get their license, and you’re a tiny bit lighter than you were. So is every other mage in the city. Nobody’s noticed.' },
      { text: 'Magic doesn’t just disappear. It must be going somewhere. So I made this. It’s a feather on a string, and if there’s any magic drifting past, it gets pulled the same way.' },
      { text: 'It can only show me a direction, though. If somebody hung it up in two different places, I could draw a line on my map from each of them. Wherever the two lines cross, that’s where our magic’s going.' },
      { text: 'You get sent all over the place. Will you take it with you, and hang it up in two of the places you’re sent to? Stand next to it and keep still until it stops swinging.' },
    ];
  if (telling === 'cross') {
    const [a, b] = f!.hung.map((id) => PLACES[id].name);
    return [
      { text: 'You’re back! Did it point anywhere? Hang on, let me get the big map out.', lines: 0 },
      { text: `So this line’s from ${a}. Our magic is going somewhere along here.`, lines: 1 },
      { text: `And this one’s from ${b}.`, lines: 2 },
      { text: 'Look! They cross in Aurelia. That’s where everybody’s missing magic is going.', lines: 2, cross: true },
      { text: 'So somebody in Aurelia is taking a little bit of magic from every mage in this city, every single day. I’ve no idea who, and I don’t know how they’re doing it.', lines: 2, cross: true },
      { text: 'I’m going to hang the feather up over my desk, and I’ll tell you if it moves. Thank you for doing this. I’ve got something for you.', lines: 2, cross: true },
    ];
  }
  const mine = f?.crossed ? 2 : 0;
  return [
    ...(mine ? [] : [{ text: 'You know that everybody’s magic has been getting lighter? I made a feather on a string that gets pulled along by it, so I could find out where it’s going. It pointed at Aurelia.', lines: 0 }]),
    { text: '“Somewhere in Aurelia” wasn’t good enough for me. So I went over there with the feather, and I hung it up in three more places.', lines: mine },
    { text: 'All three lines go to the same building. It’s the King’s palace.', lines: mine, own: true, cross: true },
    { text: 'And there’s one more thing. When I stood right outside the palace, the feather pointed straight up. I looked, and there’s nothing up there but clouds.', lines: mine, own: true, cross: true },
    { text: 'I don’t know what a king wants with our magic. But I thought you should hear it.', lines: mine, own: true, cross: true },
  ];
}
/** Where Pell hung it, over there. */
export const OWN = [{ x: 0.95, y: 0.7 }, { x: 0.96, y: 0.2 }, { x: 0.7, y: 0.3 }];

/** For the notebook. */
export const FEATHER_NOTE = {
  crossed: { title: 'Where the magic goes', text: 'Every mage in Magacia is slowly losing magic. You hung Scribe Pell’s feather up in two places to see which way it was pulled, and the two lines cross in Aurelia. Somebody there is taking it.' },
  palace: { title: 'The King’s palace', text: 'Scribe Pell hung the feather up in three more places, and every line leads to the same building: the King’s palace, in Aurelia. That’s where everybody’s missing magic is going. Right outside it, the feather pointed straight up, at nothing but clouds.' },
};
/** What it's worth to Pell: the first of these you don't know, or gold. */
export const PELL_SCROLLS: SpellId[] = ['chronolock', 'singularity', 'latticeward', 'arcaneorb', 'volley'];
export const pellScroll = (hero: Pick<Hero, 'spells'>): SpellId | null => PELL_SCROLLS.find((id) => !hero.spells.includes(id)) ?? null;
export const PELL_GOLD = 300;
