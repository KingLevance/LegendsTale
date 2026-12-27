/* The magical pets: one to each element, and three ages to each. How they look is in world/petlook.ts, how they move in
   world/petway.ts, how they fight in world/pet.ts, and how you come by each in petquests.ts.

   The first of them's there to be found as soon as you've been shown Lantern House, and the rest as you go up in rank. One comes along with you at a time, round the city, into any ordinary
   contract, and up the King's Stair. It can't be killed: hurt badly enough it's knocked out, and it's up again in a while. What's won on the
   King's Stair feeds them, and enough of that and one grows: bigger, stronger, and
   with something new it can do. */
import type { Element, Hero } from './types';

export const PET_KINDS = ['emberbear', 'rimehare', 'skyray', 'starowl', 'slatepangolin', 'windsprite', 'umbercat', 'dawnfawn'] as const;
export type PetKind = (typeof PET_KINDS)[number];
export const PET_AGES = ['baby', 'teen', 'adult'] as const;
export type PetAge = (typeof PET_AGES)[number];
export const PET_ELEMENT: Record<PetKind, Element> = { emberbear: 'fire', rimehare: 'frost', skyray: 'storm', starowl: 'arcane', slatepangolin: 'earth', windsprite: 'wind', umbercat: 'shadow', dawnfawn: 'light' };
/** How big: tall (the ray: across), a mage being about 1.7. */
export const PET_SIZE: Record<PetKind, readonly [number, number, number]> = {
  emberbear: [0.6, 1.05, 1.7], rimehare: [0.6, 1.1, 1.7], skyray: [0.9, 1.7, 3.2], starowl: [0.5, 0.85, 1.35], slatepangolin: [0.5, 0.8, 1.25], windsprite: [0.55, 0.95, 1.5], umbercat: [0.5, 0.95, 1.4], dawnfawn: [0.7, 1.4, 2.2],
};

export interface PetDef {
  /** What it's called, and what it is. */
  name: string;
  species: string;
  /** What it's like, in a line. */
  line: string;
  /** What it does for you in a fight: as a baby, and what each age adds to that. */
  does: readonly [string, string, string];
}
export const PETS: Record<PetKind, PetDef> = {
  emberbear: {
    name: 'Crumpet', species: 'Ember Bear', line: 'Always warm, always hungry, and heavier than he looks.',
    does: ['Growls, and nearby enemies go for him and leave you alone.', 'His paws knock people off their feet.', 'Slams the ground, and everything around him catches fire.'],
  },
  rimehare: {
    name: 'Button', species: 'Frost Hare', line: 'Very brave, for a rabbit. Don’t say rabbit.',
    does: ['Kicks one enemy, and freezes them solid.', 'Thumps her foot, and freezes everybody near her.', 'Her thump reaches twice as far, and hurts.'],
  },
  skyray: {
    name: 'Zip', species: 'Storm Ray', line: 'Thinks the sky is the sea. Nobody has told him.',
    does: ['Lightning that jumps from one enemy to two more.', 'It jumps to four more, and stuns them.', 'Dives, and calls lightning down on everybody under him.'],
  },
  starowl: {
    name: 'Quill', species: 'Star Owl', line: 'Has read every book in the city, and has some notes.',
    does: ['Gives you some mana back, over and over.', 'Your spells are ready again sooner, too.', 'Drops stars on your enemies while she’s at it.'],
  },
  slatepangolin: {
    name: 'Cobble', species: 'Slate Pangolin', line: 'Worries about everything, so that you don’t have to.',
    does: ['Puts a shield of stone around you.', 'The shield’s twice as strong, and there’s one at once when you’re badly hurt.', 'Curls up, and rolls straight through your enemies.'],
  },
  windsprite: {
    name: 'Whim', species: 'Wind Sprite', line: 'The only one of them who can talk. She chooses not to.',
    does: ['You run and strike faster while she’s near, and her wind cuts whoever comes close.', 'A whirlwind drags your enemies together, for you to hit all at once.', 'Calls a gale that throws a whole crowd into the air, and everything you do hits harder while it blows.'],
  },
  umbercat: {
    name: 'Soot', species: 'Umber Cat', line: 'He was here first. Wherever you are.',
    does: ['Comes out of an enemy’s own shadow for one very hard hit.', 'Can’t be hit while he’s in the shadows, and comes out of them more often.', 'Three of him come out at once.'],
  },
  dawnfawn: {
    name: 'Clover', species: 'Dawn Fawn', line: 'Flowers come up where she’s been. Mind the carpet.',
    does: ['Heals you a little, over and over.', 'Heals you more, and everybody on your side near you.', 'Once a fight, when you’d have fallen, she gets you up instead.'],
  },
};

// ---- Growing up.

export type SnackId = 'biscuit' | 'tart' | 'cake';
export const SNACK_IDS = ['biscuit', 'tart', 'cake'] as const;
export const SNACKS: Record<SnackId, { name: string; many: string; line: string; worth: number }> = {
  biscuit: { name: 'Spark Biscuit', many: 'Spark Biscuits', line: 'A little magic, baked twice. It fizzes.', worth: 1 },
  tart: { name: 'Moonberry Tart', many: 'Moonberry Tarts', line: 'The berries only come out at night.', worth: 3 },
  cake: { name: 'Starfire Cake', many: 'Starfire Cakes', line: 'There’s a real star in the middle. Blow on it first.', worth: 8 },
};
/** How much each has to have eaten to be a teen, and grown. (The sprite takes the longest, and is worth it.) */
const EATS: [number, number] = [10, 40];
const EATS_SPRITE: [number, number] = [16, 64];
export const growsAt = (kind: PetKind) => (kind === 'windsprite' ? EATS_SPRITE : EATS);
export function ageOf(kind: PetKind, fed: number): PetAge {
  const [teen, grown] = growsAt(kind);
  return fed >= grown ? 'adult' : fed >= teen ? 'teen' : 'baby';
}
export const AGE_NAME: Record<PetAge, string> = { baby: 'Baby', teen: 'Teen', adult: 'Grown' };
type Keeper = Pick<Hero, 'pets' | 'pet' | 'snacks'>;
export const petsOf = (hero: Keeper): PetKind[] => PET_KINDS.filter((k) => hero.pets?.[k] !== undefined);
export const petAge = (hero: Keeper, kind: PetKind): PetAge => ageOf(kind, hero.pets?.[kind] ?? 0);
/** Who's with you, if anybody is. */
export const petWith = (hero: Keeper): { kind: PetKind; age: PetAge } | null => (hero.pet && hero.pets?.[hero.pet] !== undefined ? { kind: hero.pet, age: petAge(hero, hero.pet) } : null);
/** How far it's got toward its next age (0..1), and how much more it'd have to eat; nothing, once it's grown. */
export function growing(kind: PetKind, fed: number): { next: PetAge; share: number; left: number } | null {
  const [teen, grown] = growsAt(kind);
  if (fed >= grown) return null;
  const [from, to] = fed >= teen ? [teen, grown] : [0, teen];
  return { next: fed >= teen ? 'adult' : 'teen', share: (fed - from) / (to - from), left: to - fed };
}

export function plusSnacks(a: Hero['snacks'], b: Hero['snacks']): NonNullable<Hero['snacks']> {
  const out = { ...a };
  for (const id of SNACK_IDS) if (b?.[id]) out[id] = (out[id] ?? 0) + b[id];
  return out;
}
/** What a step of the King's Stair has on it for them, every time it's won: a biscuit; every fifth a tart; every tenth a cake. */
export const snackAt = (step: number): SnackId => (step % 10 === 0 ? 'cake' : step % 5 === 0 ? 'tart' : 'biscuit');
export function snacksFrom(from: number, to: number): NonNullable<Hero['snacks']> {
  const out: NonNullable<Hero['snacks']> = {};
  for (let s = from; s <= to; s++) out[snackAt(s)] = (out[snackAt(s)] ?? 0) + 1;
  return out;
}
/** "2 Spark Biscuits and a Moonberry Tart." */
export function snackWords(all: Hero['snacks']): string {
  const parts = SNACK_IDS.filter((id) => all?.[id]).map((id) => (all![id] === 1 ? `a ${SNACKS[id].name}` : `${all![id]} ${SNACKS[id].many}`));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');
}
/** Given one: it's eaten, if there's any to give and it's still growing. */
export function feed(hero: Hero, kind: PetKind, snack: SnackId): Hero {
  const fed = hero.pets?.[kind];
  if (fed === undefined || !(hero.snacks?.[snack]) || !growing(kind, fed)) return hero;
  return { ...hero, pets: { ...hero.pets, [kind]: fed + SNACKS[snack].worth }, snacks: { ...hero.snacks, [snack]: hero.snacks[snack]! - 1 } };
}
/** How much they've all been fed, all told. */
export const petsFed = (hero: Keeper): number => PET_KINDS.reduce((n, k) => n + (hero.pets?.[k] ?? 0), 0);
