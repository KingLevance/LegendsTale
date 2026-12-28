/* Sky fishing, off the dock on the southwest side of Magacia. The magic that holds the city up leaks out at its edges, and
   out over the clouds it cools and sets: into snacks, mostly, that pets love. Now and then a bottle comes up with a spell
   scroll in it, and nobody knows why. The cloudfins get to it first: hook one and it drops what's in its mouth (world/cloudfish.ts). Reed keeps the dock, gives away the first rod, and sells the rest.

   Two things make a rod or a bait any good: lure (bites come sooner) and luck (what comes up is better). A rod's bought
   once, and kept; bait comes in tins, and one's used up with every catch. What you've got of it all is `hero.fishing`.
   Reed won't sell the better of it to somebody who's hardly fished: every catch makes them better at it (`skillOf`, ten levels),
   and gold's no way round that. A catch is worth a little ordinary XP as well, and more the better they are; always a good
   deal less than fighting for as long (see `xpOf`).
   How a cast goes, moment by moment, is in world/fishing.ts; the dock itself is world/dock.ts. */
import { SPELLS } from './content';
import type { Goal } from './goal';
import { petsOf, plusSnacks, type SnackId, SNACKS } from './pets';
import { testing } from './testing';
import type { TowerLine } from './tower';
import type { Hero, SpellId } from './types';

export const ROD_IDS = ['spare', 'willow', 'copper', 'heron', 'starline'] as const;
export type RodId = (typeof ROD_IDS)[number];
export const BAIT_IDS = ['crumbs', 'pennies', 'jam'] as const;
export type BaitId = (typeof BAIT_IDS)[number];

interface Gear {
  name: string;
  line: string;
  price: number;
  /** How good at fishing they've to be to buy it. */
  skill: number;
  lure: number;
  luck: number;
}
/** `color`: the rod's own, and its float's. */
export const RODS: Record<RodId, Gear & { color: string; float: string }> = {
  spare: { name: 'Reed’s Spare Rod', line: 'It’s a stick, but it’s a good stick.', price: 0, skill: 1, lure: 1, luck: 1, color: '#9a7148', float: '#e8503a' },
  willow: { name: 'Willow Rod', line: 'It bends a lot. Things bite just to see it bend.', price: 350, skill: 2, lure: 3, luck: 1, color: '#7fa05a', float: '#ffd24a' },
  copper: { name: 'Copper Rod', line: 'Slow, but it’s always been lucky. Reed won’t say how.', price: 500, skill: 4, lure: 1, luck: 3, color: '#c97a45', float: '#5fd0a8' },
  heron: { name: 'Heron Rod', line: 'Light as a feather, and very quick.', price: 1500, skill: 6, lure: 5, luck: 2, color: '#8fb4d8', float: '#ff8fb0' },
  starline: { name: 'Starline Rod', line: 'The line’s spun from starlight. It glows a bit.', price: 3600, skill: 9, lure: 4, luck: 4, color: '#6a5bd0', float: '#ffe27a' },
};
/** How many come in a tin. */
export const TIN = 10;
export const BAITS: Record<BaitId, Gear & { color: string }> = {
  crumbs: { name: 'Cookie Crumbs', line: 'Reed’s lunch, mostly.', price: 40, skill: 1, lure: 2, luck: 0, color: '#d8a860' },
  pennies: { name: 'Lucky Pennies', line: 'They’re shiny, and somebody wished on every one.', price: 70, skill: 3, lure: 0, luck: 2, color: '#e8a050' },
  jam: { name: 'Moon Jam', line: 'It’s sticky, it glows, and it works on everything.', price: 150, skill: 5, lure: 2, luck: 2, color: '#b9a0ff' },
};
/** The most there is of either, with the best of both. */
export const MOST = 6;

export interface Tackle {
  rods: RodId[];
  /** The one they use. */
  rod: RodId;
  /** The bait that's on the hook, if there's any left of it; and how much they've got of each. */
  bait?: BaitId;
  baits?: Partial<Record<BaitId, number>>;
  /** How many times something's come up. */
  caught?: number;
  /** What that's come to, toward being better at it (see `skillOf`). */
  skill?: number;
  /** What the last one did for them: XP, and a new level of either sort if it came to that (for showing). */
  last?: { xp: number; skill?: number; level?: number };
}

// ---- How good at it they are.

/** What it takes to be at each level, from the second up. */
const SKILL = [40, 130, 270, 460, 700, 1000, 1360, 1800, 2400];
export const TOP_SKILL = SKILL.length + 1;
/** What a catch teaches. (Even a boot's practice.) */
const TEACHES = { biscuit: 10, tart: 18, cake: 40, scroll: 35, gold: 10, junk: 6 };
/** ...and what it's worth in XP, to a beginner. */
const WORTH = { biscuit: 6, tart: 10, cake: 25, scroll: 25, gold: 5, junk: 2 };
const sortOf = (c: Catch): keyof typeof WORTH => (c.kind === 'snack' ? c.snack : c.kind);
/** (Whoever was fishing before any of this was counted has what they caught to show for it.) */
const learned = (t: Tackle | undefined) => t?.skill ?? (t?.caught ?? 0) * 11;
/** Their level, and how far it is to the next (`need`: nought at the top). */
export function skillOf(t: Tackle | undefined): { level: number; into: number; need: number } {
  const n = learned(t);
  const level = SKILL.filter((s) => n >= s).length + 1;
  const from = SKILL[level - 2] ?? 0;
  return level === TOP_SKILL ? { level, into: 0, need: 0 } : { level, into: n - from, need: SKILL[level - 1] - from };
}
/** The XP in a catch, for somebody this good. */
export const xpOf = (c: Catch, skill: number): number => Math.round(WORTH[sortOf(c)] * (1 + 0.5 * (skill - 1)));
/** What Reed starts selling them at a level. */
export const sellsAt = (skill: number): string[] => [...Object.values(RODS), ...Object.values(BAITS)].filter((g) => skill > 1 && g.skill === skill).map((g) => g.name);

/** What their rod and bait come to between them. */
export function powerOf(t: Tackle | undefined): { lure: number; luck: number } {
  if (!t) return { lure: 1, luck: 1 };
  const [r, b] = [RODS[t.rod], t.bait && t.baits?.[t.bait] ? BAITS[t.bait] : null];
  return { lure: Math.min(MOST, r.lure + (b?.lure ?? 0)), luck: Math.min(MOST, r.luck + (b?.luck ?? 0)) };
}
/** How long it might be before something comes to the float, seconds: the least and the most. */
export const waitFor = (lure: number): [number, number] => [11 - (lure - 1), 28 - 2.4 * (lure - 1)];

// ---- What comes up.

/** Things nobody would want: what each is, and what happens to it. (`shape`: how it looks, in world/dock.ts.) */
export const JUNK = [
  { id: 'boot', name: 'An Old Boot', joke: 'It’s full of cloud. You pour it out, and throw it back.' },
  { id: 'sock', name: 'One Sock', joke: 'Somebody has the other one. You throw it back, and wish it luck.' },
  { id: 'sign', name: 'A “No Fishing” Sign', joke: 'You didn’t see it. You throw it back.' },
  { id: 'hook', name: 'Another Fishing Hook', joke: 'Somebody’s holding the other end. You both let go.' },
  { id: 'cloud', name: 'A Very Small Cloud', joke: 'It’s only a baby. You put it back to grow.' },
  { id: 'spoon', name: 'A Soup Spoon', joke: 'No soup. You throw it back.' },
  { id: 'hat', name: 'A Very Tiny Wizard Hat', joke: 'Whoever it belongs to will want it. You throw it back.' },
  { id: 'letter', name: 'A Wet Letter', joke: '“Dear neighbors upstairs, please stop dropping boots.” You drop it.' },
  { id: 'knob', name: 'A Doorknob', joke: 'Somewhere, somebody’s stuck in a room. You throw it back.' },
  { id: 'teapot', name: 'A Teapot', joke: 'It’s still warm. You put it back, and say sorry.' },
] as const;
export type JunkId = (typeof JUNK)[number]['id'];
export const junkOf = (id: JunkId) => JUNK.find((j) => j.id === id)!;

export type Catch = { kind: 'snack'; snack: SnackId } | { kind: 'scroll'; spell: SpellId } | { kind: 'gold'; gold: number; bottle?: boolean } | { kind: 'junk'; junk: JunkId };

/** How likely each kind is, for this much luck (out of whatever they come to). */
export function odds(luck: number): Record<SnackId | 'scroll' | 'gold' | 'junk', number> {
  const k = luck - 1;
  return { biscuit: 47 - k, tart: 3 + 1.5 * k, cake: 0.3 + 0.35 * k, scroll: 3.5 + 0.5 * k, gold: 20, junk: 26 - 2.4 * k };
}
/** Of a hundred bottles, how many have a scroll of each rank in them. */
const SCROLLS = [64, 29, 5.5, 1.5];
/** Something they don't know, that a teacher could teach: never anything that's only won some other way (those have no price). */
export function bottled(knows: SpellId[], random: () => number): SpellId | null {
  const pool = Object.values(SPELLS).filter((s) => !s.archived && !s.secret && s.price > 0 && s.rank < SCROLLS.length && !knows.includes(s.id));
  let at = random() * SCROLLS.reduce((a, b) => a + b, 0);
  let rank = SCROLLS.findIndex((n) => (at -= n) <= 0);
  // (None of those left: one of the other plain ones. The good ones don't get any commoner for it.)
  if (!pool.some((s) => s.rank === rank)) rank = [1, 0].find((r) => pool.some((s) => s.rank === r)) ?? -1;
  const some = pool.filter((s) => s.rank === rank);
  return some.length ? some[Math.floor(random() * some.length)].id : null;
}

/** Something's on the hook: what is it? (`last`: what came up before it, so that no two duds in a row are the same.) */
export function rollCatch(hero: Pick<Hero, 'spells' | 'fishing' | 'kept'>, random: () => number, last?: Catch | null): Catch {
  // (The first thing anybody ever pulls up is what they came for.)
  if (!hero.fishing?.caught) return { kind: 'snack', snack: 'biscuit' };
  const all = odds(powerOf(hero.fishing).luck);
  if (last?.kind === 'junk') all.junk *= 0.4;
  if (last?.kind === 'scroll') all.scroll = 0;
  let at = random() * Object.values(all).reduce((a, b) => a + b, 0);
  const what = (Object.keys(all) as (keyof typeof all)[]).find((k) => (at -= all[k]) <= 0) ?? 'biscuit';
  if (what === 'gold') return { kind: 'gold', gold: 6 + Math.floor(random() * 13) };
  if (what === 'junk') {
    const left = JUNK.filter((j) => last?.kind !== 'junk' || j.id !== last.junk);
    return { kind: 'junk', junk: left[Math.floor(random() * left.length)].id };
  }
  if (what !== 'scroll') return { kind: 'snack', snack: what };
  // (Testing, they've got every spell to try: it's the ones they really know that count.)
  const spell = bottled(hero.kept?.spells ?? hero.spells, random);
  return spell ? { kind: 'scroll', spell } : { kind: 'gold', gold: 60, bottle: true };
}

/** What you're told: what it is, and a line about it. */
export function catchWords(c: Catch): { name: string; line: string } {
  if (c.kind === 'snack') return { name: `A ${SNACKS[c.snack].name}`, line: c.snack === 'biscuit' ? 'It’s in your bag, for your pets.' : c.snack === 'tart' ? 'A good one! It’s in your bag, for your pets.' : 'A rare one! It’s in your bag, for your pets.' };
  if (c.kind === 'scroll') return { name: 'A Scroll in a Bottle', line: `You learned ${SPELLS[c.spell].name}!` };
  if (c.kind === 'gold') return c.bottle ? { name: 'A Bottle of Coins', line: `${c.gold} gold, and a note: “Sorry, we’re out of scrolls.”` } : { name: 'Some Coins', line: `${c.gold} gold. Somebody’s got a hole in their pocket.` };
  const j = junkOf(c.junk);
  return { name: j.name, line: j.joke };
}

// ---- What happens to what they've got. (The spell itself is learned in game.ts, as any scroll's is.)

/** Given the first rod. */
export const firstRod = (hero: Hero): Hero => (hero.fishing ? hero : { ...hero, fishing: { rods: ['spare'], rod: 'spare' } });

/** Something's come up: it's theirs, and it had the bait. */
export function landed(hero: Hero, c: Catch): Hero {
  const t = hero.fishing;
  if (!t) return hero;
  const left = t.bait ? (t.baits?.[t.bait] ?? 0) - 1 : 0;
  const skill = learned(t) + TEACHES[sortOf(c)];
  const [was, is] = [skillOf(t).level, skillOf({ ...t, skill }).level];
  const fishing: Tackle = { ...t, caught: (t.caught ?? 0) + 1, skill, last: { xp: xpOf(c, was), ...(is > was && { skill: is }) }, ...(t.bait && { baits: { ...t.baits, [t.bait]: Math.max(0, left) }, bait: left > 0 ? t.bait : undefined }) };
  return {
    ...hero,
    fishing,
    ...(c.kind === 'gold' && { gold: hero.gold + c.gold }),
    ...(c.kind === 'snack' && { snacks: plusSnacks(hero.snacks, { [c.snack]: 1 }) }),
  };
}

/** Bought from Reed: a rod's the one in your hand from then on; a tin of bait goes on the hook. */
export function buyRod(hero: Hero, id: RodId): Hero {
  const t = hero.fishing;
  if (!t || t.rods.includes(id) || hero.gold < RODS[id].price || skillOf(t).level < RODS[id].skill) return hero;
  return { ...hero, gold: hero.gold - RODS[id].price, fishing: { ...t, rods: [...t.rods, id], rod: id } };
}
export function buyBait(hero: Hero, id: BaitId): Hero {
  const t = hero.fishing;
  if (!t || hero.gold < BAITS[id].price || skillOf(t).level < BAITS[id].skill) return hero;
  return { ...hero, gold: hero.gold - BAITS[id].price, fishing: { ...t, bait: id, baits: { ...t.baits, [id]: (t.baits?.[id] ?? 0) + TIN } } };
}
export const holdRod = (hero: Hero, id: RodId): Hero => (hero.fishing?.rods.includes(id) && hero.fishing.rod !== id ? { ...hero, fishing: { ...hero.fishing, rod: id } } : hero);
/** (Nothing: a bare hook.) */
export const hookBait = (hero: Hero, id: BaitId | null): Hero =>
  hero.fishing && (hero.fishing.bait ?? null) !== id && (id === null || hero.fishing.baits?.[id]) ? { ...hero, fishing: { ...hero.fishing, bait: id ?? undefined } } : hero;

// ---- Reed, and being sent there.

/** There's a pet to feed, and nobody's said where the snacks are: that's next, once there's nothing more pressing. */
export const dockGoal = (hero: Hero): Goal | null =>
  reedWaiting(hero) ? { title: 'The Sky Dock', goal: 'Somebody’s fishing for pet snacks at the edge of the city. Find the Sky Dock, and ask for Reed.', color: '#8fd0ff', who: 'reed' } : null;
/** Reed's got a rod for them. */
export const reedWaiting = (hero: Hero): boolean => !!hero.housed && petsOf(hero).length > 0 && !hero.fishing && !testing(hero);

const reed = (text: string, view: TowerLine['view'] = 'reed'): TowerLine => ({ who: 'reed', view, text });
const you = (text: string, view: TowerLine['view'] = 'reed'): TowerLine => ({ who: 'you', view, text });
/** The first time. The rod's handed over with the last of it. */
export const MEET_REED: TowerLine[] = [
  reed('Shh. You’ll scare them off.'),
  you('Scare what off?', 'dock'),
  reed('The cloudfins. I’m Reed. This is the Sky Dock.'),
  reed('The magic that holds the city up leaks out a bit, at the edges. Out here it cools down, and it sets. Like jam.', 'dock'),
  reed('It turns into little snacks. Pets go wild for them. So do the cloudfins, and they get there first.', 'dock'),
  reed('So you hook one, and it lets go of whatever it’s got in its mouth. Then off it swims. No hard feelings.'),
  reed('Oh, and sometimes you’ll pull up a bottle, with a spell scroll in it.'),
  you('The snacks make sense. But who’s putting scrolls in bottles?', 'reedyou'),
  reed('…', 'reedclose'),
  reed('You know… I don’t know. That’s a good question. I never questioned it.', 'reedclose'),
  reed('Anyway! Have my spare rod. Stand at the end of the dock, and cast. When the float goes under, pull.'),
];
/** Not shown round Lantern House yet. */
export const REED_LATER = 'You’re new! Go and see Mrs. Tansy at Lantern House first. She worries. I’ll be here. I’m always here.';
const IDLE = [
  'Watch the float. When it goes under, pull. That’s all I know, and I’ve been doing this for years.',
  'More lure, and they bite sooner. More luck, and it’s something good. No lure and no luck, and it’s a nice sit down.',
  'I don’t sell the good rods to just anybody. Catch a few things first. It’s only fair on the rods.',
  'I’ve been thinking about those bottles. Then I had a nap, and that fixed it.',
  'If you see a cloudfin coming, get ready. If you see two, tell me. I’d like to see two.',
  'I asked a seagull about the bottles. It knew even less than I did.',
  'I caught a boot last week. I caught the other one today. They don’t match.',
  'What if somebody down there keeps catching our bottles, and wonders who’s up here? I don’t like that one. Forget I said it.',
  'Somebody asked me if I ever get bored. I said I’d think about it, and then it was Thursday.',
];
/** What Reed says when you come by, a different one each time. */
export const reedSays = (hero: Hero, n: number): string => ((hero.fishing?.caught ?? 0) === 0 ? 'Go on, then! Down to the end of the dock, and cast. I’ll watch. I’m good at watching.' : IDLE[n % IDLE.length]);
