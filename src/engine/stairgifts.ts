/* What there is to be won on the King's Stair, besides the pay: something on every one of the first hundred steps, once
   each, and on the hundredth the best thing there is. Past that there's always something every fifth step, for as long as
   anybody can keep it up. It's yours the moment the step's won, however the rest of the climb goes (see `claim` in game.ts).

   Every fifth is a big one: a form, a weapon, a spell, or one of your own weapons kingforged (made over, for good, as
   strong as anything there is). In between: a little more of something for good (GAINS), something to help on the Stair
   itself (PERKS), a trail to leave behind you, a title to go by, a scroll, a purse.

   `hero.gifts` says which have been had, by step, and what each turned out to be. Everything's told from that and from the
   furthest you've ever got, never from where you started: so starting part-way up can't skip one, or give it twice, and
   whoever'd been up there before there was anything to win is owed what they passed. */
import { lapOf, ROUNDS, stepAt } from './climb';
import { OUTFITS, SPELLS, STAFFS } from './content';
import type { Hero, OutfitId, SpellId, StaffDef, StaffId, TitleId, TrailId } from './types';
import { KNACKS } from './knacks';

/** A little more of something, for good: what it's called, and what it does (`by`: a share, so 0.03 is 3%). */
export type GainId = 'heart' | 'might' | 'mana' | 'spring' | 'ease' | 'fury' | 'guard' | 'quick' | 'feet';
/** (`most`: all of it there'll ever be, whatever the ladder adds up to. Together that's a mage about a third stronger
    and a third harder to put down: a head start on the top of the Stair, and not so much that nothing else is a fight.) */
export const GAINS: Record<GainId, { name: string; does: (pct: string) => string; most: number }> = {
  heart: { name: 'A Good Breakfast', does: (p) => `${p} more health, for good.`, most: 0.25 },
  might: { name: 'A Heavier Hand', does: (p) => `All your magic hits ${p} harder, for good.`, most: 0.2 },
  mana: { name: 'A Deeper Well', does: (p) => `${p} more mana, for good.`, most: 0.25 },
  spring: { name: 'Deep Breaths', does: (p) => `Your mana comes back ${p} faster, for good.`, most: 0.25 },
  ease: { name: 'Quick Study', does: (p) => `Your spells are ready again ${p} sooner, for good.`, most: 0.1 },
  fury: { name: 'A Short Temper', does: (p) => `Your special move fills up ${p} faster, for good.`, most: 0.25 },
  guard: { name: 'Thick Skin', does: (p) => `Everything hurts you ${p} less, for good.`, most: 0.1 },
  quick: { name: 'Loose Wrists', does: (p) => `Your weapon’s ${p} quicker, for good.`, most: 0.1 },
  feet: { name: 'Good Shoes', does: (p) => `Your dashes come back ${p} sooner, for good.`, most: 0.15 },
};

/** Something that's only of any use up there, but it's of use every time. */
export type PerkId = 'head' | 'again' | 'wide' | 'life' | 'rest' | 'key';
export const PERKS_UP: Record<PerkId, { name: string; means: string; more?: string }> = {
  head: { name: 'A Running Start', means: 'You get something to take with you before every climb.', more: 'One more thing to take with you before every climb.' },
  again: { name: 'Second Thoughts', means: 'Once a climb, you can swap what you’re offered for something else.', more: 'You can swap what you’re offered one more time each climb.' },
  wide: { name: 'Spoiled for Choice', means: 'You’re offered four things after every step instead of three.' },
  life: { name: 'Somebody Up There', means: 'You start every climb with one more life.' },
  rest: { name: 'A Comfy Landing', means: 'You get 10% more of your health back between steps.', more: 'Another 10% of your health back between steps.' },
  key: { name: 'The King’s Own Key', means: 'You can start from the step after your best one, wherever that is.' },
};

/** Something to leave behind you when you run (drawn in world/trail.ts); worn, or not, in the inventory. */
export const TRAILS: Record<TrailId, { name: string; line: string }> = {
  embers: { name: 'Embers', line: 'Sparks come off your heels. Mind the curtains.' },
  snow: { name: 'First Snow', line: 'It snows a little, wherever you’ve just been.' },
  petals: { name: 'Petals', line: 'Pink ones. Somebody has to sweep them up.' },
  bubbles: { name: 'Bubbles', line: 'Nobody’s ever been scared of these, and that’s their loss.' },
  goldleaf: { name: 'Gold Leaf', line: 'It looks like money falling out of your pockets.' },
  static: { name: 'Static', line: 'Small lightning at your heels. Don’t shake hands with anybody.' },
  soot: { name: 'Soot and Smoke', line: 'You leave a dark cloud behind you, like bad news.' },
  colors: { name: 'Nine Colors', line: 'Every color there was in the King’s crowns, one after another.' },
};
/** What people can call you: it goes after your name. */
export const TITLES: Record<TitleId, { after: string; line: string }> = {
  uninvited: { after: 'the Uninvited', line: 'Nobody asked you up here.' },
  outofbreath: { after: 'the Out of Breath', line: 'Twenty-two flights is a lot.' },
  headache: { after: 'the Warden’s Headache', line: 'The Cold Warden came up with this one.' },
  baddream: { after: 'the King’s Bad Dream', line: 'He had a few. You’re the one that kept coming.' },
  neighbor: { after: 'the Noisy Neighbor', line: 'All that jumping, right over somebody’s head.' },
  twicecrowned: { after: 'the Twice Crowned', line: 'You’ve picked up two of his by now. He won’t miss them.' },
  stillhere: { after: 'Who Is Still Here', line: 'The echoes have started saying it when they see you.' },
  nearly: { after: 'Who Is Nearly There', line: 'Three more. Don’t look down.' },
  scared: { after: 'Who Scared the King', line: 'It’s true, too.' },
};
/** What they go by, on a line of its own (null: nothing yet). */
export const goesBy = (hero: Pick<Hero, 'appearance'>) => {
  const after = hero.appearance?.title && TITLES[hero.appearance.title]?.after;
  return after ? after[0].toUpperCase() + after.slice(1) : null;
};
/** A name, and what they go by. */
export const titled = (hero: Pick<Hero, 'name' | 'appearance'>) => (hero.appearance?.title && TITLES[hero.appearance.title] ? `${hero.name} ${TITLES[hero.appearance.title].after}` : hero.name);

/** What each weapon adds once it's been kingforged (see StaffDef), for the ones there's a step for. The higher the step the
    more it's worth, so the first of them don't make the Stair's own weapons (20 and 60) look poor. */
export const FORGED: Partial<Record<StaffId, number>> = {
  dawnbow: 36, titanfists: 36, skypiercer: 40, twinfangs: 38, galefans: 40, reaper: 44, spiritchains: 44, aethercannon: 47, wardrum: 48, sealtags: 48, dawnmirror: 50, heartstrings: 50,
};
/** ...and once the King's Forge itself is won, and they're all as good as they get. */
export const forgedPower = (s: StaffDef, all = false) => (all ? undefined : FORGED[s.id]) ?? Math.max(55, s.power + 6);
export const isForged = (hero: Partial<Pick<Hero, 'forged'>>, id: StaffId) => !!hero.forged && (hero.forged.includes(id) || hero.forged.includes('all'));
/** How strong it is in this mage's hands, before anything else is counted. */
export const powerOf = (hero: Partial<Pick<Hero, 'forged'>>, id: StaffId) => (isForged(hero, id) ? forgedPower(STAFFS[id], hero.forged!.includes('all')) : STAFFS[id].power);

/** What's on a step. (A weapon or a scroll is the first on its list that you haven't got.) */
export type GiftRow =
  | { form: OutfitId; title?: TitleId }
  | { staff: StaffId[] }
  | { scroll: SpellId[] }
  | { forge: StaffId[] }
  | { forge: 'all' }
  | { gain: GainId; by: number }
  | { perk: PerkId }
  | { trail: TrailId }
  | { title: TitleId }
  | { purse: true }
  | { mark: true };
const gain = (id: GainId, pct: number): GiftRow => ({ gain: id, by: pct / 100 });

/** From step 1, five to a line: the last on each line's a big one, and the last of every second line's bigger. */
const LADDER_ROWS: GiftRow[] = [
  // 1: as it happened
  gain('heart', 3), { perk: 'again' }, gain('might', 2), { scroll: ['meteor', 'judgment', 'thousandblades', 'hellgate'] }, { forge: ['dawnbow'] },
  gain('spring', 5), { trail: 'embers' }, gain('guard', 2), { title: 'uninvited' }, { form: 'coldwarden' },
  // 2
  gain('mana', 5), { perk: 'head' }, gain('fury', 5), { trail: 'snow' }, { forge: ['titanfists'] },
  gain('heart', 3), { scroll: ['supernova', 'absolutezero', 'starfall', 'singularity'] }, gain('ease', 2), { purse: true },
  { staff: ['tenthstep'] },
  // 3
  gain('might', 2), { title: 'outofbreath' }, gain('quick', 2), { perk: 'rest' }, { forge: ['skypiercer'] },
  gain('feet', 7), { trail: 'petals' }, gain('heart', 3), { perk: 'again' }, { form: 'karrow' },
  // 4
  gain('spring', 6), { scroll: ['eclipse', 'riftrend', 'dawnsentinel', 'stormwrath'] }, gain('might', 3), { title: 'headache' }, { forge: ['twinfangs'] },
  gain('guard', 2), { perk: 'life' }, gain('mana', 6), { trail: 'bubbles' },
  { scroll: ['longwaydown'] },
  // 5: half way
  gain('fury', 6), { purse: true }, gain('heart', 4), { perk: 'head' }, { forge: ['galefans'] },
  gain('ease', 2), { title: 'baddream' }, gain('might', 3), { scroll: ['tidewyrm', 'blackpyre', 'prismray', 'reaperstoll'] }, { form: 'oldking' },
  // 6
  gain('quick', 2), { trail: 'goldleaf' }, gain('heart', 4), { perk: 'again' }, { forge: ['reaper'] },
  gain('spring', 7), { title: 'neighbor' }, gain('might', 3), { purse: true },
  { staff: ['longshadow'] },
  // 7
  gain('guard', 3), { perk: 'key' }, gain('mana', 7), { scroll: ['whiteout', 'stormdrake', 'genesis', 'halo'] }, { forge: ['spiritchains'] },
  gain('heart', 4), { trail: 'static' }, gain('fury', 7), { perk: 'rest' }, { form: 'starself' },
  // 8
  gain('ease', 3), { title: 'twicecrowned' }, gain('might', 3), { perk: 'head' }, { forge: ['aethercannon'] },
  gain('quick', 3), { scroll: ['pyrebeast', 'grudgestar', 'worldshaker', 'eyeofstorm'] }, gain('feet', 8), { purse: true }, { forge: ['dawnmirror', 'heartstrings'] },
  // 9
  gain('heart', 4), { trail: 'soot' }, gain('spring', 7), { perk: 'again' }, { forge: ['wardrum', 'sealtags'] },
  gain('mana', 7), { title: 'stillhere' }, gain('might', 4), { scroll: ['gravemoon', 'scalesoftruth', 'blizzard', 'dawnlances'] },
  { scroll: ['subjugate'] },
  // 10
  gain('guard', 3), { purse: true }, gain('ease', 3), { perk: 'wide' }, { forge: 'all' },
  gain('fury', 7), { title: 'nearly' }, gain('quick', 3), { trail: 'colors' }, { form: 'kingsfear', title: 'scared' },
];
export const LADDER: Record<number, GiftRow> = Object.fromEntries(LADDER_ROWS.map((r, i) => [i + 1, r]));
export const TOP = LADDER_ROWS.length;
/** Big ones: every fifth. */
export const isBig = (step: number) => step % 5 === 0;
/** ...and from there on: every so many steps, and every other one of those is a mark. */
const EVERY = 5;

/** Each mark makes whatever you've got from the Stair (its forms, its weapons) hit this much harder. */
export const MARK_POWER = 0.03;
export const marksOf = (hero: Partial<Pick<Hero, 'gifts'>>) => Object.values(hero.gifts ?? {}).filter((g) => g === 'mark').length;

export function rowAt(step: number): GiftRow | null {
  if (step <= TOP) return LADDER[step] ?? null;
  return (step - TOP) % EVERY ? null : (step - TOP) % (EVERY * 2) ? { purse: true } : { mark: true };
}
/** The first step past `n` with anything on it. */
export function giftAfter(n: number): number {
  let s = Math.max(0, Math.floor(n)) + 1;
  while (!rowAt(s)) s++;
  return s;
}
/** All of them they've had, as they're written on the ladder. */
const hadRows = (hero: Partial<Pick<Hero, 'gifts'>>) => Object.keys(hero.gifts ?? {}).map((n) => LADDER[Number(n)]).filter(Boolean);

/** Everything they've got more of for good, by now. */
export function gainsOf(hero: Partial<Pick<Hero, 'gifts'>>): Record<GainId, number> {
  const out = { heart: 0, might: 0, mana: 0, spring: 0, ease: 0, fury: 0, guard: 0, quick: 0, feet: 0 };
  if (hero.gifts) for (const r of hadRows(hero)) if ('gain' in r) out[r.gain] = Math.min(GAINS[r.gain].most, out[r.gain] + r.by);
  return out;
}
/** ...and what they've got to help them on the Stair: how many of each. */
export type Perks = Record<PerkId, number>;
export function perksOf(hero: Partial<Pick<Hero, 'gifts'>>): Perks {
  const out: Perks = { head: 0, again: 0, wide: 0, life: 0, rest: 0, key: 0 };
  if (hero.gifts) for (const r of hadRows(hero)) if ('perk' in r) out[r.perk]++;
  return out;
}
export const trailsOf = (hero: Pick<Hero, 'gifts' | 'kept'>): TrailId[] => (hero.kept ? (Object.keys(TRAILS) as TrailId[]) : hadRows(hero).flatMap((r) => ('trail' in r ? [r.trail] : [])));
export const titlesOf = (hero: Pick<Hero, 'gifts'>): TitleId[] => hadRows(hero).flatMap((r) => ('title' in r && r.title ? [r.title] : []));

/** What's paid for having it already; and what's in a purse, which comes with some renown. */
export const giftGold = (step: number) => 1500 + 200 * step;
export const purseOf = (step: number) => ({ gold: 2 * giftGold(step), renown: 40 * step });

export type GiftKind = 'form' | 'staff' | 'scroll' | 'forge' | 'gain' | 'perk' | 'trail' | 'title' | 'purse' | 'mark';
/** One of them: what it is, and what it'd be for this mage. (`instead`: it's something they've got, so it's gold. `fresh`:
    a weapon they haven't got that comes with its forging.) */
export interface StairGift {
  step: number;
  kind: GiftKind;
  /** The form, weapon, spell or whatever it is. */
  id?: string;
  instead?: number;
  fresh?: StaffId[];
}
/** What they really have, if they're only trying everything out (see testing.ts). */
const mine = (hero: Hero) => hero.kept ?? hero;

export function giftAt(hero: Hero, step: number): StairGift | null {
  const row = rowAt(step);
  if (!row) return null;
  const had = hero.gifts?.[step];
  const of = (kind: GiftKind, ids: string[], has: string[]): StairGift => {
    // (One that's been had is told as it was, whatever they've come by since.)
    const id = had ? (ids.find((i) => i === had) ?? ids[0]) : (ids.find((i) => !has.includes(i)) ?? ids[0]);
    return { step, kind, id, ...((had ? had === 'gold' : has.includes(id)) && { instead: giftGold(step) }) };
  };
  if ('form' in row) return of('form', [row.form], mine(hero).outfits);
  if ('staff' in row) return of('staff', row.staff, mine(hero).staffs);
  if ('scroll' in row) return of('scroll', row.scroll, mine(hero).spells);
  if ('forge' in row) {
    if (row.forge === 'all') return { step, kind: 'forge', id: 'all' };
    const fresh = had ? [] : row.forge.filter((id) => !mine(hero).staffs.includes(id));
    return { step, kind: 'forge', id: row.forge.join('+'), ...(fresh.length && { fresh }) };
  }
  if ('gain' in row) return { step, kind: 'gain', id: row.gain };
  if ('perk' in row) return { step, kind: 'perk', id: row.perk };
  if ('trail' in row) return { step, kind: 'trail', id: row.trail };
  if ('title' in row) return { step, kind: 'title', id: row.title };
  return { step, kind: 'purse' in row ? 'purse' : 'mark' };
}
/** The weapon (or two) a forging's for: none if it's all of them. */
export const forgedBy = (g: StairGift): StaffId[] => (g.kind === 'forge' && g.id !== 'all' ? (g.id!.split('+') as StaffId[]) : []);

/** As far up as they've ever won, counting a climb they're still on. */
export const reached = (hero: Hero) => Math.max(hero.stair ?? 0, ...Object.keys(hero.gifts ?? {}).map(Number));
/** What's still to come, the nearest first. */
export function nextGifts(hero: Hero, n = 1, from = reached(hero)): StairGift[] {
  const out: StairGift[] = [];
  for (let s = giftAfter(from); out.length < n; s = giftAfter(s)) if (!hero.gifts?.[s]) out.push(giftAt(hero, s)!);
  return out;
}
/** The next, whatever it is, and the next big one after it (or the one after, if the next's a big one itself). */
export function nextAndBig(hero: Hero, from = reached(hero)): [StairGift, StairGift] {
  const [next] = nextGifts(hero, 1, from);
  let s = next.step + 1;
  while (!isBig(s)) s++;
  return [next, giftAt(hero, s)!];
}
/** Steps they've won and had nothing for yet, up to `to`. */
export function owedGifts(hero: Hero, to = hero.stair ?? 0): number[] {
  const out: number[] = [];
  for (let s = giftAfter(0); s <= to; s = giftAfter(s)) if (!hero.gifts?.[s]) out.push(s);
  return out;
}

/** The step it's on, for something that's only to be had there. */
export function stepOf(id: string): number | undefined {
  const at = Object.entries(LADDER).find(([, r]) => ('form' in r ? r.form === id : 'staff' in r ? r.staff.includes(id as StaffId) : 'scroll' in r && r.scroll.includes(id as SpellId)));
  return at && Number(at[0]);
}
/** The step a weapon's kingforged at. */
export const forgedAt = (id: StaffId): number => Number(Object.entries(LADDER).find(([, r]) => 'forge' in r && r.forge !== 'all' && r.forge.includes(id))?.[0] ?? Object.entries(LADDER).find(([, r]) => 'forge' in r && r.forge === 'all')![0]);

/** Which of its sort this is, the ones below counted: so the third Good Breakfast says so. */
function nth(step: number): number {
  const r = LADDER[step];
  const same = (o: GiftRow) => ('gain' in r && 'gain' in o && o.gain === r.gain) || ('perk' in r && 'perk' in o && o.perk === r.perk);
  let n = 1;
  for (let s = 1; s < step; s++) if (same(LADDER[s])) n++;
  return n;
}
const ROMAN = ['', '', ' II', ' III', ' IV', ' V', ' VI', ' VII'];
const and = (all: string[]) => all.join(' and ');

/** Its name, and what it is in a line. */
export function giftWords(g: StairGift): { name: string; kind: string; line: string } {
  const row = rowAt(g.step)!;
  if (g.kind === 'form') return { name: OUTFITS[g.id as OutfitId].name, kind: 'Form', line: `${KNACKS[g.id as OutfitId].does}${'title' in row && row.title ? ` And you can go by “${TITLES[row.title].after}”.` : ''}` };
  if (g.kind === 'staff') return { name: STAFFS[g.id as StaffId].name, kind: 'Weapon', line: `+${STAFFS[g.id as StaffId].power}% attack. ${DOES[g.id!] ?? firstOf(STAFFS[g.id as StaffId].description)}` };
  if (g.kind === 'scroll') return { name: SPELLS[g.id as SpellId].name, kind: 'Spell', line: DOES[g.id!] ?? firstOf(SPELLS[g.id as SpellId].description) };
  if (g.kind === 'forge') {
    const ids = forgedBy(g);
    if (!ids.length) return { name: 'The King’s Forge', kind: 'Kingforged', line: 'Every weapon you’ve got, or ever get, is made over in gold and as strong as it can be.' };
    const up = and(ids.map((id) => `${ids.length > 1 ? `${STAFFS[id].name} ` : ''}+${STAFFS[id].power}% to +${FORGED[id]}%`));
    return { name: and(ids.map((id) => STAFFS[id].name)), kind: 'Kingforged', line: `Made over in gold, for good. Attack ${up}.${g.fresh ? ` ${g.fresh.length < ids.length ? `You get the ${STAFFS[g.fresh[0]].name} too.` : `You haven’t got ${ids.length > 1 ? 'them, so they come' : 'one, so it comes'} with it.`}` : ''}` };
  }
  if ('gain' in row) return { name: GAINS[row.gain].name + ROMAN[nth(g.step)], kind: 'For good', line: GAINS[row.gain].does(`${Math.round(row.by * 100)}%`) };
  if ('perk' in row) return { name: PERKS_UP[row.perk].name + ROMAN[nth(g.step)], kind: 'On the Stair', line: (nth(g.step) > 1 && PERKS_UP[row.perk].more) || PERKS_UP[row.perk].means };
  if ('trail' in row) return { name: TRAILS[row.trail].name, kind: 'Trail', line: TRAILS[row.trail].line };
  if (g.kind === 'title') return { name: `“${TITLES[g.id as TitleId].after}”`, kind: 'Title', line: TITLES[g.id as TitleId].line };
  if (g.kind === 'purse') return { name: 'The King’s Purse', kind: 'Gold', line: `${purseOf(g.step).gold.toLocaleString('en-US')} gold, and ${purseOf(g.step).renown.toLocaleString('en-US')} renown.` };
  return { name: 'The King’s Mark', kind: 'Mark', line: `Whatever you’re using that you won here adds ${Math.round(MARK_POWER * 100)}% attack, for good.` };
}
/** What it does, for the ones whose first sentence doesn't say. */
const DOES: Record<string, string> = {
  longshadow: 'Whatever you cut, your shadow cuts too, a moment later.',
  subjugate: 'Knocks out anybody much weaker than you, and brings stronger ones to one knee.',
  longwaydown: 'Huge earth damage over a very wide area.',
  supernova: 'A sun over your head that burns everybody round you.',
  whiteout: 'Something made of snow gets up and fights for you. The bigger the crowd, the bigger it is.',
};
/** The first sentence of it. */
const firstOf = (s: string) => /^.*?[.!?](?= |$)/.exec(s)?.[0] ?? s;

/** Who's on that step. */
export const whoOn = (step: number) => stepAt(step).name;
/** What that time round's called. */
export const roundName = (step: number) => ROUNDS[Math.min(ROUNDS.length - 1, lapOf(step))].name;
