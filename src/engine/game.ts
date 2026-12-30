/* The game rules as a pure reducer: reduce(state, action) returns a new state and never mutates the old one. */
import { lookedIn } from './petroom';
import { BAITS, buyBait, buyRod, catchWords, firstRod, landed, RODS, TIN, hookBait, holdRod } from './fishing';
import { feed, growsAt, petAge, PETS, plusSnacks, snackAt, snacksFrom } from './pets';
import { formLine } from './affinity';
import { ENDED_GOLD, ENDING, free, isKing, jobOf, KING, KINGS_SPELL, KINGS_SWORD, WHOLE } from './after';
import { lessonFor, STARTERS } from './forms';
import { asker, QUESTS, huntOpen, questsWon, stepOn, stepsDone, STORIED } from './quests';
import { BELL, EMBERS, FOUND, NIGHT_IDS, RECORDS } from './records';
import { ENOUGH, hangsAt, PELL_GOLD, pellScroll, pellWaiting, PLACES } from './feather';
import { CAUSE, cellarWaiting, cellsWaiting, CHOICE, choosing, climbing, comparing, following, GATE, LANTERN_ID, heirWaiting, letterFor, isCause, nightNow, picking, rematch, RISING, sallowScroll, sallowWaiting, SETTLED_GOLD, storyGoal, storyOf, SUNDERING, vennWaiting } from './story';
import { setTesting, testing, whileTesting } from './testing';
import { keeps, payFor, STAIR, STEPS, TOP_GOLD } from './climb';
import { canEnchant, enchantCost, enchantOf, essenceClimbed, essenceWon, formOf, FULL, plusEssence } from './enchant';
import { forgedBy, gainsOf, giftAt, giftGold, giftWords, MARK_POWER, marksOf, owedGifts, type Perks, perksOf, powerOf, purseOf, TOP } from './stairgifts';
import { noticed, shown } from './bag';
import { CONTRACT_BY_ID, CONTRACTS, DASH_BACK, DASH_EASE, DASHES, FREE_GEAR, MAX_LEVEL, OUTFITS, PERKS, RANKS, SCHOOLS, SPELLS, STAFFS, STIPEND, TITHE } from './content';
import { betterGrade, gradeOf } from './grade';
import { BASE, grow } from './levels';
import { opened, opensAt } from './opens';
import { asPosted, atLevel, rungsOf } from './harder';
import { rng } from './rng';
import type { StairRun, Loadout, TitleId, TrailId, OutfitDef, OutfitId, SpellId, StaffDef, Action, Appearance, BattleReport, ContractDef, ContractResult, Element, GameState, Hero, Payout, School } from './types';

const LOG_LIMIT = 30;

export const DEFAULT_APPEARANCE: Appearance = { hat: true, cape: true, weapon: true, robeColor: null, hatColor: null, capeColor: null, skin: null, hair: null, hairColor: null, outfit: null, headwear: 'own' };

/** How the hero looks (an older save without a wardrobe gets the defaults). */
export function appearanceOf(hero: Pick<Hero, 'appearance'>): Appearance {
  return { ...DEFAULT_APPEARANCE, ...hero.appearance };
}

/** The outfit they're seen in: another's look, if they've put one over it. */
export const outfitSeen = (hero: Pick<Hero, 'appearance' | 'loadout'>): OutfitDef => OUTFITS[appearanceOf(hero).outfit ?? hero.loadout.outfit];

/** How they're drawn: the outfit they're seen in, and the hat it comes with if it's one of ours. */
export function seenAs(hero: Pick<Hero, 'appearance' | 'loadout'>): Appearance & { outfit: OutfitDef['id'] } {
  const app = appearanceOf(hero);
  const o = outfitSeen(hero);
  return { ...app, outfit: o.id, headwear: app.headwear === 'own' ? (o.hat ?? 'own') : app.headwear };
}

/** The colour of its cloth as worn: a dye if one's chosen, else its own (null: as the figure comes). */
export function robeColorOf(hero: Pick<Hero, 'appearance' | 'loadout'>): string | null {
  return appearanceOf(hero).robeColor ?? outfitSeen(hero).color;
}

/** Experience needed to go from `level` to the next: a little more every time. (What the first arc's missions are worth is set
    against this: they bring you to about forty by the King, and he's of the fiftieth. See THE WAY UP in content.ts.) */
export const xpToNext = (level: number): number => Math.round(100 + 15 * level + 1.05 * level * level);
/** Nowhere further to go. */
export const topLevel = (hero: Pick<Hero, 'level'>) => hero.level >= MAX_LEVEL;
/** So much more experience, and whatever levels that comes to. */
function wiser(hero: Hero, xp: number): Hero {
  let next = { ...hero, xp: hero.xp + xp };
  while (!topLevel(next) && next.xp >= xpToNext(next.level)) next = { ...next, xp: next.xp - xpToNext(next.level), level: next.level + 1 };
  return topLevel(next) ? { ...next, xp: 0 } : next;
}

/** How far up they've got (an index into RANKS): it goes by their level, and never down. */
export function rankOf(hero: Pick<Hero, 'level' | 'rank'>): number {
  let r = hero.rank ?? 0;
  for (let i = 0; i < RANKS.length; i++) if (hero.level >= RANKS[i].level) r = Math.max(r, i);
  return r;
}

/** The next thing the guild will call them, and when (undefined: there's nothing past what they are). */
export const nextRank = (hero: Pick<Hero, 'level' | 'rank'>) => RANKS.slice(rankOf(hero)).find((r) => r.name !== RANKS[rankOf(hero)].name);
/** What a step up brings, in words. */
export const rankGift = (rank: number) => [RANKS[rank].perk, DASHES[rank] > (DASHES[rank - 1] ?? 1) ? `You can dash ${DASHES[rank]} times in a row now.` : 'Your dash comes back sooner.'].filter(Boolean).join(' ');

/** The most of your health one blow can drink back. */
export const LEECH_MOST = 0.1;

export interface BattleStats {
  maxHp: number;
  maxMana: number;
  /** Mana regained each second. */
  manaRegen: number;
  level: number;
  /** Your attack: what everything you cast is so many times of. */
  power: number;
  /** The same for your weapon's own blows, which some weapons land a good deal oftener than others. */
  hit: number;
  /** What gets in the way of a blow (see levels.ts). */
  defense: number;
  /** Seconds between staff bolts. */
  rate: number;
  speed: number;
  /** Dashes to spend, one after another, and how long each takes to come back. */
  dashes: number;
  dashBack: number;
  /** What the ranks past Apprentice bring (see PERKS): off a spell's mana, off its cooldown, and on the special's meter. */
  thrift: number;
  ease: number;
  surge: number;
  /** The share of the harm you do that comes back as health, and of a close blow that goes back to who struck it. */
  leech?: number;
  thorns?: number;
  /** The form's got wings (what it costs to be up on them is in world/sim.ts). */
  flies?: boolean;
  /** The share of any harm that never gets to them; and what they've won to help them on the King's Stair. */
  guard?: number;
  climber?: Perks;
  /** How hard the weapon rings with the spells carried (see resonanceOf): 0 to 3. Its share is already in `power`. */
  resonance: number;
  /** What the form they're in is made of, if it's anything: what that does for each blow is in affinity.ts. */
  form?: Element;
  /** And which it is, for its knack (see knacks.ts, and world/knack.ts). */
  knack?: OutfitId;
}

/** Resonance: how well what you've got on matches. Every spell in your three slots that is of your weapon's own element sets
    the weapon ringing, one level for each. A ringing weapon is stronger (this much more of your attack, by level), and it shows
    (see the scene). The form you're in has an element too, and that's felt blow by blow (see affinity.ts). */
export const RESONANCE_POWER = [0, 0.08, 0.16, 0.25];
export const RESONANCE_NAME = ['', 'Resonance I', 'Resonance II', 'Resonance III'];

/** What to tell the player about it: where they stand, how to raise it, and what the form they're in does to it. */
export function resonanceNote(hero: Pick<Hero, 'loadout'>): string {
  return `${weaponNote(hero)} ${formLine(OUTFITS[hero.loadout.outfit].element, STAFFS[hero.loadout.staff])}`;
}
function weaponNote(hero: Pick<Hero, 'loadout'>): string {
  const staff = STAFFS[hero.loadout.staff];
  const n = resonanceOf(hero);
  if (!n) return `Carry ${staff.element} spells to match your ${staff.name}. One gives +8% attack, two +16%, three +25%. That’s resonance.`;
  const up = Math.round(RESONANCE_POWER[n] * 100);
  return `✦ ${RESONANCE_NAME[n]}: ${n} of your spells ${n === 1 ? 'is' : 'are'} ${staff.element}, like your ${staff.name}. Your attack is up ${up}%.${n < 3 ? ' Carry more to raise it.' : ''}`;
}

export function resonanceOf(hero: Pick<Hero, 'loadout'>): number {
  const element = STAFFS[hero.loadout.staff].element;
  return Math.min(3, hero.loadout.spells.filter((id) => id && SPELLS[id].element === element).length);
}

/** As strong as anybody gets, whatever they're carrying: for trying things out (see testing.ts). */
const BEST = {
  level: MAX_LEVEL,
  storied: Object.values(STAFFS).map((d) => d.id),
  story: { ending: true } as unknown as Hero['story'],
  gifts: Object.fromEntries(Array.from({ length: TOP }, (_, i) => [i + 1, 'x'])),
  forged: ['all'] as Hero['forged'],
};
/** How much quicker on their feet each step makes them (Apprentice +25%, and no quicker after that: any faster and
    there'd be no steering them). */
export const RANK_SPEED = 0.05;

type Who = Pick<Hero, 'level' | 'loadout'> & Partial<Pick<Hero, 'rank' | 'storied' | 'story' | 'gifts' | 'forged' | 'kept' | 'enchanted'>>;
/** What puts something into a number: their level, their rank, what they've got on, what they've won. */
export type From = 'level' | 'attack' | 'rank' | 'weapon' | 'storied' | 'resonance' | 'form' | 'whole' | 'stair' | 'marks';
/** How much of it (`adds`: all of these together are the whole number), and what share that was (`by`), if it was one. */
export interface Part {
  from: From;
  adds: number;
  by?: number;
}
/** The numbers there's something to be said about. (`pace`: attacks a second.) */
export type StatId = 'maxHp' | 'maxMana' | 'manaRegen' | 'power' | 'hit' | 'pace' | 'defense' | 'speed' | 'dashes' | 'dashBack' | 'thrift' | 'ease' | 'surge' | 'guard' | 'leech' | 'thorns';

/** A number being put together: so much, and shares on top of that. */
function made(from: From, much: number) {
  const parts: Part[] = [{ from, adds: much }];
  const it = {
    n: much,
    parts,
    plus: (f: From, more: number) => {
      parts.push({ from: f, adds: more });
      it.n += more;
      return it;
    },
    /** Shares of all there is so far, added up before they're put to it. */
    by: (...shares: [From, number][]) => {
      for (const [f, k] of shares) parts.push({ from: f, adds: it.n * k, by: k });
      it.n *= shares.reduce((sum, [, k]) => sum + k, 1);
      return it;
    },
  };
  return it;
}

/** What the hero brings to a fight: level, weapon and outfit together. */
export const battleStats = (who: Who): BattleStats => workOut(who).stats;
/** ...and where each of the numbers comes from: the parts of it add up to it. (Nothing's left in that adds nothing.) */
export function statParts(who: Who): Record<StatId, Part[]> {
  const all = workOut(who).parts;
  return Object.fromEntries(Object.entries(all).map(([id, parts]) => [id, parts.filter((p) => Math.abs(p.adds) > 1e-9)])) as Record<StatId, Part[]>;
}

function workOut(who: Who): { stats: BattleStats; parts: Record<StatId, Part[]> } {
  const hero = who.kept && !who.kept.own ? { ...who, ...BEST } : who;
  const staff = STAFFS[hero.loadout.staff];
  const worn = formOf(hero, hero.loadout.outfit);
  const n = hero.level - 1;
  const resonance = resonanceOf(hero);
  const rank = rankOf(hero);
  const perk = (what: keyof typeof PERKS) => (rank >= PERKS[what].rank ? PERKS[what].by : 0);
  // (All of your own magic, once there's nobody taking a share of it.)
  const whole = hero.story?.ending ? WHOLE : { power: 0, mana: 0 };
  // (The King's marks: only on what came from his Stair.)
  const marks = worn.from === 'stair' || staff.from === 'stair' ? MARK_POWER * marksOf(hero) : 0;
  // (And whatever they've won there to keep: see GAINS.)
  const more = gainsOf(hero);
  // (Every bit of it adds to the rest: see levels.ts.)
  const g = grow(hero.level);
  const attack = made('level', BASE.attack * g).by(['weapon', powerOf(hero, staff.id) / 100], ['resonance', RESONANCE_POWER[resonance]], ['form', worn.power], ['marks', marks], ['stair', more.might], ['whole', whole.power], ['rank', perk('power')], ['storied', hero.storied?.includes(staff.id) ? STORIED : 0]);
  const health = made('level', BASE.health * g).by(['form', worn.hp], ['stair', more.heart]);
  const defense = made('level', BASE.defense * g).by(['form', worn.defense]);
  const mana = made('level', 100 + 2.5 * n).plus('form', worn.mana).plus('whole', whole.mana).by(['stair', more.mana]);
  const regen = made('level', 6 + 0.15 * n).plus('form', worn.regen).by(['stair', more.spring]);
  const quick = made('weapon', 1).by(['form', worn.haste]).by(['stair', more.quick]);
  const speed = made('level', 7).by(['rank', RANK_SPEED * Math.min(5, rank)]).by(['form', worn.speed]);
  const dashBack = made('level', DASH_BACK).by(['rank', -DASH_EASE * rank]).by(['stair', -more.feet]);
  const ease = made('rank', perk('ease')).plus('stair', more.ease * (1 - perk('ease')));
  const surge = made('rank', perk('surge')).plus('stair', more.fury);
  const power = Math.round(attack.n);
  const stats: BattleStats = {
    level: hero.level,
    maxHp: Math.round(health.n),
    maxMana: Math.round(mana.n),
    manaRegen: regen.n,
    power,
    hit: power * staff.hit,
    defense: Math.round(defense.n),
    rate: staff.rate / quick.n,
    speed: speed.n,
    dashes: DASHES[rank],
    dashBack: dashBack.n,
    thrift: perk('thrift'),
    ease: ease.n,
    surge: surge.n,
    leech: worn.leech,
    thorns: worn.thorns,
    ...(worn.flies && { flies: true }),
    ...(more.guard && { guard: more.guard }),
    ...(hero.gifts && { climber: perksOf(hero) }),
    resonance,
    ...(worn.element && { form: worn.element }),
    knack: worn.id,
  };
  const all = (from: From, adds: number): Part[] => [{ from, adds }];
  const parts: Record<StatId, Part[]> = {
    maxHp: health.parts,
    maxMana: mana.parts,
    manaRegen: regen.parts,
    power: attack.parts,
    // (Your attack, and what this weapon makes of it.)
    hit: [{ from: 'attack', adds: power }, { from: 'weapon', adds: power * (staff.hit - 1), by: staff.hit - 1 }],
    pace: quick.parts.map((p) => ({ ...p, adds: p.adds / staff.rate })),
    defense: defense.parts,
    speed: speed.parts,
    dashes: [...all('level', DASHES[0]), ...all('rank', DASHES[rank] - DASHES[0])],
    dashBack: dashBack.parts,
    thrift: all('rank', stats.thrift),
    ease: ease.parts,
    surge: surge.parts,
    guard: all('stair', more.guard),
    leech: all('form', worn.leech),
    thorns: all('form', worn.thorns),
  };
  return { stats, parts };
}

/** Why a contract can't be taken yet, or null if it can. */
export function contractLock(hero: Hero, c: ContractDef): string | null {
  if (hero.licensed === false) return 'Needs a Mage License';
  // (A war that hasn't started: it goes up on the board after you've read about it.)
  if (c.id === 'sundering' && !hero.story?.revealed && !hero.completed[c.id]) return 'Not posted yet';
  const s = storyOf(hero);
  if (c.id === SUNDERING && s.revealed && !s.settled) {
    if (!s.choice) return 'Perrin is waiting for you, by the fountain';
    if (!s.caused) return 'Go to Hollin first';
    return null;
  }
  // (Nobody goes till somebody's been warned.)
  if (letterFor(hero) && c.id === (s.caused ? s.pick : CAUSE.uphold)) return 'Warn Perrin first, from Lantern House';
  if (isCause(c.id)) return s.choice && s.heard && !s.caused && CAUSE[s.choice] === c.id ? null : 'Nobody’s told you about it yet';
  if (NIGHT_IDS.includes(c.id)) return nightNow(hero) === c.id ? null : 'Nobody’s told you about it yet';
  if (c.id === LANTERN_ID) return following(hero) || rematch(hero) ? null : 'Nobody’s told you about it yet';
  // (The one in the square's down the road that's been put away: only for whoever went that way before it was.)
  if (isKing(c.id)) return s.summoned && (KING[s.choice!] === c.id || (s.ending && c.id === KING.uphold)) ? null : 'Nobody’s told you about it yet';
  // (Nobody knows it's there till the King's dealt with. Or while you're trying things out.)
  // (And the way there's been found. Whoever'd been up it before there was one to find isn't kept off it.)
  if (c.id === STAIR) return s.cellar === 'open' || (s.ending && hero.stair) || testing(hero) ? null : 'Nobody knows about it yet';
  if (c.hunt) return huntOpen(hero, c.id) ? null : 'Nobody’s told you about it yet';
  // (All of them, while you're trying things out; and nobody's kept from what the story's waiting on.)
  if (testing(hero) || storyGoal(hero)?.contract === c.id) return null;
  const at = CONTRACTS.indexOf(c);
  // (Whoever's won it, or any further up, has been this way before there was an order to it.)
  if (at < 1 || CONTRACTS.slice(at).some((o) => hero.completed[o.id])) return null;
  if (!hero.completed[CONTRACTS[at - 1].id]) return `Win ${CONTRACTS[at - 1].name} first`;
  if (rankOf(hero) < c.rank) return `Reach level ${RANKS[c.rank].level} first`;
  return null;
}

export function newGame(seed: number, name: string, school: School): GameState {
  const first = SCHOOLS[school].spell;
  const hero: Hero = {
    name: name.trim() || 'Wanderer',
    school,
    level: 1,
    xp: 0,
    arc: 1,
    gold: 60,
    kills: 0,
    staffs: ['wand'],
    outfits: ['wizard'],
    spells: [first],
    loadout: { staff: 'wand', outfit: 'wizard', spells: [first] },
    completed: {},
    licensed: false,
  };
  return { version: 2, seed, hero, outings: 0, lastPayout: null, log: [`${hero.name} arrives in Magacia to sit for a license.`] };
}

function withLog(state: GameState, ...lines: string[]): GameState {
  return { ...state, log: [...lines.reverse(), ...state.log].slice(0, LOG_LIMIT) };
}

/** Why a teacher won't teach them this yet (gold aside), or null if they will. */
export function spellLock(hero: Pick<Hero, 'rank' | 'level'>, id: SpellId): string | null {
  return opened(hero, SPELLS[id]) ? null : `level ${opensAt(SPELLS[id])}`;
}

/** A new spell known: it goes straight onto the wheel. */
const learn = (h: Hero, id: SpellId): Hero => ({ ...h, spells: [...h.spells, id], loadout: { ...h.loadout, spells: [...h.loadout.spells.filter((s) => s), id] } });

/** What's on the King's Stair for them, up to step `to`, if they haven't had it: theirs from now on, whatever happens. */
function claim(hero: Hero, to: number): Hero {
  for (const step of owedGifts(hero, to)) {
    const g = giftAt(hero, step)!;
    const purse = g.kind === 'purse' ? purseOf(step) : null;
    let next: Hero = { ...hero, gold: hero.gold + (purse?.gold ?? g.instead ?? 0) };
    if (!g.instead && g.kind === 'form') next = { ...next, outfits: [...next.outfits, g.id as OutfitDef['id']] };
    if (!g.instead && g.kind === 'staff') next = { ...next, staffs: [...next.staffs, g.id as StaffDef['id']] };
    if (!g.instead && g.kind === 'scroll') next = learn(next, g.id as SpellId);
    if (g.kind === 'forge') next = { ...next, staffs: [...next.staffs, ...(g.fresh ?? [])], forged: [...(next.forged ?? []), ...(g.id === 'all' ? ['all' as const] : forgedBy(g))] };
    // (The first of a sort goes straight on, so there's something to see: after that it's up to them.)
    if (g.kind === 'trail' && next.appearance?.trail === undefined) next = { ...next, appearance: { ...appearanceOf(next), trail: g.id as TrailId } };
    if (g.kind === 'title' && next.appearance?.title === undefined) next = { ...next, appearance: { ...appearanceOf(next), title: g.id as TitleId } };
    if (step === TOP) next = { ...next, appearance: { ...appearanceOf(next), title: 'scared' } };
    hero = { ...next, gifts: { ...hero.gifts, [step]: g.instead ? 'gold' : (g.id ?? g.kind) }, newGifts: [...(hero.newGifts ?? []), step] };
  }
  return hero;
}
/** ...and what the log says about those. */
/** The run they're on, written down as a step's won; and up as high as this, it keeps. (One that was never finished, and
    has been left for this, is paid for first.) */
function noteRun(state: GameState, run: StairRun): GameState {
  const old = state.hero.run;
  if (old && (old.from !== run.from || old.to >= run.to)) state = { ...state, hero: settle(state, CONTRACT_BY_ID[STAIR], false, old.kills, old.loot, undefined, old).hero };
  const { hero } = state;
  const { rest } = hero;
  const higher = !rest || run.to > rest.to || (run.to === rest.to && run.boons.length >= rest.boons.length);
  return { ...state, hero: { ...hero, run, ...(higher && keeps(run.to, !!perksOf(hero).key) && { rest: run }) } };
}
const claimed = (hero: Hero, steps: number[]) => (steps.length > 4 ? [`Took ${steps.length} things won on the King’s Stair, up to step ${steps[steps.length - 1]}.`] : steps.map((n) => `Step ${n} of the King’s Stair: ${hero.gifts![n] === 'gold' ? `${giftGold(n)} gold` : giftWords(giftAt(hero, n)!).name}.`));

/** The scroll someone on the other side is carrying on this contract, if anyone is: a spell you don't know, and it may
    be beyond what any teacher would show you yet. */
export function scrollFor(hero: Hero, contract: string, seed: number): SpellId | null {
  const c = CONTRACT_BY_ID[contract];
  const random = rng(seed ^ 0x5c011);
  if (!c || random() > 0.4 + 0.08 * c.tier) return null;
  const pool = Object.values(SPELLS).filter((s) => !s.archived && !hero.spells.includes(s.id) && s.price > 0 && s.rank <= c.tier);
  // (The better ones are rarer.)
  const weight = pool.map((s) => 1 / (1 + s.rank));
  let at = random() * weight.reduce((a, b) => a + b, 0);
  return pool.find((_, i) => (at -= weight[i]) <= 0)?.id ?? null;
}

/** Spend gold on something not yet owned, if they've got far enough. */
function buy<T extends string>(state: GameState, owned: T[], def: { id: T; name: string; price: number; rank: number; from?: StaffDef['from'] }, add: (hero: Hero) => Hero, got = 'Bought'): GameState {
  const { hero } = state;
  const price = FREE_GEAR ? 0 : def.price;
  if (owned.includes(def.id) || hero.gold < price || (!FREE_GEAR && (!opened(hero, def) || (def.from ?? 'shop') !== 'shop'))) return state;
  return withLog({ ...state, hero: add({ ...hero, gold: hero.gold - price }) }, `${FREE_GEAR && got === 'Bought' ? 'Took' : got} ${def.name}.`);
}

/** The chance of gear in the spoils of a win, before what the contract's tier and a run of bad luck add. */
const DROP = 0.3;
const FIRST_FIND: StaffDef['id'] = 'wornbook';
/** What the spoils of a contract of that tier could still have in them for this mage. */
export const spoilsOf = (hero: Pick<Hero, 'staffs' | 'outfits'>, tier: number) => [
  ...Object.values(STAFFS).filter((s) => s.from === 'found' && !hero.staffs.includes(s.id) && s.rank <= tier),
  ...Object.values(OUTFITS).filter((r) => r.from === 'found' && !hero.outfits.includes(r.id) && r.rank <= tier),
];

/** Work out what a finished contract pays. Defeat still pays a little: you showed up. */
function settle(state: GameState, c: ContractDef, victory: boolean, kills: number, loot: number, report?: BattleReport, climb?: { from: number; to: number }): { hero: Hero; payout: Payout } {
  const share = victory ? 1 : 0.25;
  // (The King's Stair pays for each step you won, however it ended; and once, for getting to the top of it.)
  const best = state.hero.stair ?? 0;
  const topped = !!climb && climb.to >= STEPS.length && best < STEPS.length;
  if (climb) {
    const all = payFor(climb.from, climb.to);
    c = { ...c, pay: (all.gold + (topped ? TOP_GOLD : 0)) / share, xp: all.xp / share };
  }
  const gold = Math.round(c.pay * share) + loot;
  const xp = Math.round(c.xp * share) + kills * 4 * c.tier;
  // (The Concord's share comes from the employer, on top: it never shows as something taken from you.)
  // (With nobody left to take it, their share's yours.)
  const s = storyOf(state.hero);
  const spared = (!!s.settled && s.choice === 'overthrow') || free(s.ending);
  const tithe = spared || climb ? 0 : Math.round(c.pay * share * TITHE);
  let hero: Hero = { ...state.hero, ...(climb && climb.to > best && { stair: climb.to }), tithed: (state.hero.tithed ?? 0) + tithe, gold: state.hero.gold + gold, kills: state.hero.kills + kills };
  const rankBefore = rankOf(state.hero);
  hero = wiser(hero, xp);
  const levelsGained = hero.level - state.hero.level;
  // (Whatever was on the way up has been had already, as each step was won: this is for showing it, and to be sure of it.)
  let gifts: number[] = [];
  if (climb) {
    const { newGifts, ...rest } = claim(hero, Math.max(best, climb.to));
    gifts = newGifts ?? [];
    hero = rest;
  }
  // Spoils: a win may turn up a piece of gear you don't own yet, never above what your new rank could buy.
  let drop: string | null = null;
  let dropId: Payout['dropId'];
  if (victory) {
    hero = { ...hero, completed: { ...hero.completed, [c.id]: (hero.completed[c.id] ?? 0) + 1 } };
    const random = rng(state.seed + state.outings * 7919);
    const rank = rankOf(hero);
    // (The gear that's only to be had this way. The longer you've gone without, the likelier: never five wins running.)
    const dry = hero.dry ?? 0;
    const gear = spoilsOf(hero, c.tier);
    // (The first win of all: another weapon, if they've still only the one they came with, so there's a choice to be made.)
    const first = !Object.keys(state.hero.completed).length && hero.staffs.length === 1 && !hero.staffs.includes(FIRST_FIND);
    if (first) {
      drop = STAFFS[FIRST_FIND].name;
      dropId = FIRST_FIND;
      hero = { ...hero, staffs: [...hero.staffs, FIRST_FIND] };
    } else if (gear.length && random() < DROP + 0.05 * c.tier + 0.15 * dry) {
      const found = gear[Math.floor(random() * gear.length)];
      drop = found.name;
      dropId = found.id;
      hero = { ...hero, dry: 0 };
      if (found.id in STAFFS) hero = { ...hero, staffs: [...hero.staffs, found.id as Hero['staffs'][number]] };
      else hero = { ...hero, outfits: [...hero.outfits, found.id as Hero['outfits'][number]] };
    } else {
      hero = { ...hero, dry: gear.length ? dry + 1 : 0 };
      const spells = Object.values(SPELLS).filter((s) => !s.archived && !hero.spells.includes(s.id) && s.rank <= rank && s.rank <= c.tier && s.price > 0);
      if (spells.length && random() < 0.2) {
        const found = spells[Math.floor(random() * spells.length)];
        drop = found.name;
        hero = learn(hero, found.id);
      }
    }
  }
  // (Out of whoever was hardest to beat: see enchant.ts.)
  const essence = climb ? essenceClimbed(climb.from, climb.to) : victory ? essenceWon(c) : {};
  const some = Object.keys(essence).length > 0;
  if (some) hero = { ...hero, essence: plusEssence(hero.essence, essence) };
  const rankAfter = rankOf(hero);
  const payout: Payout = { contract: c.id, victory, gold, xp, kills, drop, ...(dropId && { dropId }), ...(some && { essence }), tithe, levelsGained, rankUp: RANKS[rankAfter].name !== RANKS[rankBefore].name ? RANKS[rankAfter].name : null, ...(rankAfter > rankBefore && { step: rankAfter }), ...(climb && { climb: { ...climb, ...(climb.to >= climb.from && { snacks: snacksFrom(climb.from, climb.to) }), best: Math.max(best, climb.to), ...(topped && { topped }), ...(gifts.length && { gifts }) }, newBest: climb.to > best, report }) };
  // The grade: for how you fought with what you went in with.
  if (report && !climb) {
    const g = gradeOf(c, report, victory, battleStats(state.hero).maxHp);
    const before = state.hero.grades?.[c.id];
    const best = betterGrade(before, g.grade)!;
    Object.assign(payout, { report, grade: g.grade, score: g.score, perMinute: g.perMinute, newBest: best !== before });
    hero = { ...hero, grades: { ...hero.grades, [c.id]: best } };
  }
  return { hero, payout };
}

/** What a contract with Perrin Rook on it adds to the story. A clue takes a win, and hearing them out: for a foe, that's
    beating them. */
function tell(hero: Hero, contract: string, victory: boolean, { rival, papers: read = false, ending }: Pick<ContractResult, 'rival' | 'papers' | 'ending'>): { hero: Hero; note: Pick<Payout, 'clue' | 'missed' | 'revealed' | 'found' | 'caused' | 'followed' | 'settled' | 'helped' | 'ended'> } {
  const at = storyOf(hero);
  if (contract === GATE && rival && !at.letters && !at.revealed) {
    if (!victory || !read) return { hero, note: { missed: true } };
    return { hero: { ...hero, story: { ...at, letters: true, last: contract } }, note: { found: 'letters' } };
  }
  if (NIGHT_IDS.includes(contract)) {
    if (nightNow(hero) !== contract || !rival || !victory) return { hero, note: {} };
    if (contract === BELL) return { hero: { ...hero, story: { ...at, revealed: true, last: contract } }, note: { revealed: true } };
    const found = contract === RECORDS ? 'searched' : contract === EMBERS ? 'saved' : 'tombed';
    return { hero: { ...hero, story: { ...at, [found]: true } }, note: { found } };
  }
  if (at.choice && contract === CAUSE[at.choice] && !at.caused) return victory && rival ? { hero: { ...hero, story: { ...at, caused: true } }, note: { caused: at.choice } } : { hero, note: {} };
  if (at.choice && contract === SUNDERING && !at.settled) return victory && rival === 'beaten' ? { hero: { ...hero, gold: hero.gold + SETTLED_GOLD, story: { ...at, settled: true, beaten: at.beaten + 1 } }, note: { settled: at.choice } } : { hero, note: {} };
  if (contract === LANTERN_ID && following(hero)) return victory ? { hero: { ...hero, story: { ...at, rime: true } }, note: { followed: true } } : { hero, note: {} };
  // (Won is done, whether or not you and Perrin settled anything.)
  if (at.pick === contract && !at.helped) return victory ? { hero: { ...hero, story: { ...at, helped: true, last: contract } }, note: { helped: contract } } : { hero, note: {} };
  if (at.choice && contract === KING[at.choice] && !at.ending) return victory && ending ? { hero: { ...(hero.spells.includes(KINGS_SPELL) ? hero : learn(hero, KINGS_SPELL)), aside: false, gold: hero.gold + ENDED_GOLD, staffs: [...new Set([...hero.staffs, KINGS_SWORD])], story: { ...at, ending } }, note: { ended: ending } } : { hero, note: {} };
  if (!rival || !RISING[contract]) return { hero, note: {} };
  const s = storyOf(hero);
  const fresh = !s.clues.includes(contract);
  const heard = victory && rival !== 'met';
  const story = { ...s, clues: fresh && heard ? [...s.clues, contract] : s.clues, met: s.met + 1, beaten: s.beaten + (rival === 'beaten' ? 1 : 0), last: contract };
  return { hero: { ...hero, story }, note: fresh ? (heard ? { clue: contract } : { missed: true }) : {} };
}

/** What changes what's worn and carried, and not what's owned. */
/** The spells they can carry, in the order they're listed. */
export const spellsKnown = (hero: Hero): SpellId[] => Object.values(SPELLS).filter((s) => !s.archived && hero.spells.includes(s.id)).map((s) => s.id);

const WEARING = new Set<Action['type']>(['equipStaff', 'equipOutfit', 'toggleSpell', 'carryAll', 'useSet', 'testing', 'testingOwn', 'pet', 'feed', 'petAge', 'enchant']);

export function reduce(state: GameState, action: Action): GameState {
  if (!testing(state.hero) || WEARING.has(action.type)) return step(state, action);
  let next = state;
  const hero = whileTesting(state.hero, (h) => (next = step({ ...state, hero: h }, action)).hero);
  return { ...next, hero };
}

/** One thing happening; and whether they've come by something they've to be shown how to use. */
function step(state: GameState, action: Action): GameState {
  const next = act(state, action);
  return next.hero === state.hero ? next : { ...next, hero: noticed(state.hero, next.hero) };
}

function act(state: GameState, action: Action): GameState {
  const { hero } = state;
  switch (action.type) {
    case 'buyStaff':
      return buy(state, hero.staffs, STAFFS[action.id], (h) => ({ ...h, staffs: [...h.staffs, action.id], loadout: { ...h.loadout, staff: action.id } }));
    case 'buyOutfit':
      return buy(state, hero.outfits, OUTFITS[action.id], (h) => ({ ...h, outfits: [...h.outfits, action.id], loadout: { ...h.loadout, outfit: action.id } }), 'Learned the shape:');
    case 'buySpell': {
      const def = SPELLS[action.id];
      if (def.archived || def.secret || hero.spells.includes(def.id) || hero.gold < def.price || spellLock(hero, def.id)) return state;
      return withLog({ ...state, hero: learn({ ...hero, gold: hero.gold - def.price }, def.id) }, `Learned ${def.name}.`);
    }
    case 'enchant': {
      // (For nothing, while they're testing.)
      const { id, to } = action;
      const cost = enchantCost(hero, id);
      if (!cost || to !== enchantOf(hero, id) + 1 || !hero.outfits.includes(id) || !canEnchant(id)) return state;
      const had = hero.essence?.[cost.of] ?? 0;
      const free = testing(hero);
      if (!free && (had < cost.essence || hero.gold < cost.gold)) return state;
      const paid = free ? hero : { ...hero, gold: hero.gold - cost.gold, essence: { ...hero.essence, [cost.of]: had - cost.essence } };
      const next = { ...paid, enchanted: { ...hero.enchanted, [id]: to as 1 | 2 | 3 } };
      return withLog({ ...state, hero: next }, `Enchanted ${OUTFITS[id].name}${to === FULL ? ', as far as it goes' : ''}.`);
    }
    case 'foundScroll':
      // (Theirs from that moment, however the contract goes.)
      if (hero.spells.includes(action.id)) return state;
      return withLog({ ...state, hero: learn(hero, action.id) }, `Learned ${SPELLS[action.id].name} from a scroll.`);
    case 'pageRead':
      return action.n > (hero.pages ?? 0) ? { ...state, hero: { ...hero, pages: action.n } } : state;
    case 'stepWon':
    case 'claimStair': {
      if (action.type === 'stepWon' && action.run) return reduce(noteRun(state, action.run), { type: 'stepWon', step: action.step });
      // (What's owed for steps won before there was anything on them comes with the first of either.)
      let next = claim(hero, Math.max(hero.stair ?? 0, action.type === 'stepWon' ? action.step : 0));
      const fresh = (next.newGifts ?? []).slice(hero.newGifts?.length ?? 0);
      // (And something for the pets, every time.)
      if (action.type === 'stepWon') next = { ...next, snacks: plusSnacks(next.snacks, { [snackAt(action.step)]: 1 }) };
      if (next === hero) return state;
      // (Taken at the board, they've been seen.)
      if (action.type === 'claimStair') delete next.newGifts;
      return withLog({ ...state, hero: next }, ...claimed(next, fresh));
    }
    case 'pet':
      return action.id === null || hero.pets?.[action.id] !== undefined ? { ...state, hero: { ...hero, pet: action.id } } : state;
    case 'firstRod':
      return hero.fishing ? state : withLog({ ...state, hero: firstRod(hero) }, 'Reed gave you a fishing rod.');
    case 'caught': {
      const c = action.what;
      let next = landed(hero, c);
      if (next === hero) return state;
      next = wiser(next, next.fishing!.last!.xp);
      if (next.level > hero.level) next = { ...next, fishing: { ...next.fishing!, last: { ...next.fishing!.last!, level: next.level } } };
      if (c.kind === 'scroll' && !hero.spells.includes(c.spell)) next = learn(next, c.spell);
      // (Only what's worth remembering: it'd be nothing but biscuits.)
      const { name, line } = catchWords(c);
      return c.kind === 'scroll' || (c.kind === 'snack' && c.snack === 'cake') || (c.kind === 'gold' && c.bottle) ? withLog({ ...state, hero: next }, `Fished up ${name[0].toLowerCase()}${name.slice(1)}. ${c.kind === 'scroll' ? line : ''}`.trim()) : { ...state, hero: next };
    }
    case 'buyRod':
    case 'buyBait': {
      const next = action.type === 'buyRod' ? buyRod(hero, action.id) : buyBait(hero, action.id);
      return next === hero ? state : withLog({ ...state, hero: next }, `Bought ${action.type === 'buyRod' ? `the ${RODS[action.id].name}` : `${TIN} ${BAITS[action.id].name}`}.`);
    }
    case 'tackle': {
      let next = action.rod ? holdRod(hero, action.rod) : hero;
      if (action.bait !== undefined) next = hookBait(next, action.bait);
      return next === hero ? state : { ...state, hero: next };
    }
    case 'petAge':
      return testing(hero) ? { ...state, hero: { ...hero, pets: { ...hero.pets, [action.id]: action.age === 'baby' ? 0 : growsAt(action.id)[action.age === 'teen' ? 0 : 1] } } } : state;
    case 'feed': {
      const next = feed(hero, action.id, action.snack);
      if (next === hero) return state;
      const [was, now] = [petAge(hero, action.id), petAge(next, action.id)];
      const grew = `${PETS[action.id].name} has grown! ${now === 'teen' ? 'Not a baby any more.' : 'All the way.'}`;
      return was === now ? { ...state, hero: next } : withLog({ ...state, hero: next }, grew);
    }
    case 'trailed':
      // (That far's yours, even if she beats you.)
      return storyOf(hero).trailed || !following(hero) ? state : { ...state, hero: { ...hero, story: { ...storyOf(hero), trailed: true } } };
    case 'recalled':
      // (However it goes from here, you needn't be shown it all twice.)
      return storyOf(hero).recalled ? state : { ...state, hero: { ...hero, story: { ...storyOf(hero), recalled: true } } };
    case 'rubbing': {
      if (!sallowWaiting(hero)) return state;
      const id = sallowScroll(hero);
      const has = { ...hero, story: { ...storyOf(hero), rubbing: true } };
      return withLog({ ...state, hero: id ? learn(has, id) : has }, `Mr. Sallow gave you a rubbing${id ? `, and a scroll: ${SPELLS[id].name}` : ''}.`);
    }
    case 'feather': {
      if (pellWaiting(hero) !== action.telling) return state;
      const s = storyOf(hero);
      const f = s.feather ?? { hung: [] };
      if (action.telling === 'ask') return withLog({ ...state, hero: { ...hero, story: { ...s, feather: f } } }, 'Scribe Pell gave you a feather on a string, to hang up in two places.');
      if (action.telling === 'palace') return withLog({ ...state, hero: { ...hero, story: { ...s, feather: { ...f, palace: true } } } }, 'Everybody’s missing magic is going to the King’s palace, in Aurelia.');
      const id = pellScroll(hero);
      const has = { ...hero, gold: hero.gold + (id ? 0 : PELL_GOLD), story: { ...s, feather: { ...f, crossed: true } } };
      return withLog({ ...state, hero: id ? learn(has, id) : has }, `The two lines cross in Aurelia. Scribe Pell gave you ${id ? `a scroll: ${SPELLS[id].name}` : `${PELL_GOLD} gold`}.`);
    }
    case 'match':
      return comparing(hero) ? withLog({ ...state, hero: { ...hero, story: { ...storyOf(hero), matched: true } } }, 'The forged letters are in Grandmaster Venn’s handwriting.') : state;
    case 'choose':
      // (Once, and for good.)
      if (!choosing(hero)) return state;
      return withLog({ ...state, hero: { ...hero, story: { ...storyOf(hero), choice: action.path } } }, action.path === 'overthrow' ? 'You told Perrin you’re going to bring the Concord down.' : 'You told Perrin you’re going back to work for the Concord.');
    case 'heard': {
      if (!vennWaiting(hero)) return state;
      const s = storyOf(hero);
      // (Not till you've said which.)
      if (heirWaiting(hero) || picking(hero)) return state;
      if (s.ending) return { ...state, hero: { ...hero, story: { ...s, cellar: 'told' } } };
      return { ...state, hero: { ...hero, story: { ...s, ...(s.founder ? (s.tombed ? { summoned: true } : { stones: true }) : s.heard ? { founder: true } : s.choice === 'uphold' ? { invited: true } : { heard: true }) } } };
    }
    case 'unsealed':
      return cellarWaiting(hero) ? withLog({ ...state, hero: { ...hero, story: { ...storyOf(hero), cellar: 'open' } } }, 'You opened the King’s portal, under the Concord’s tower.') : state;
    case 'ordered':
      return climbing(hero) ? { ...state, hero: { ...hero, story: { ...storyOf(hero), heard: true } } } : state;
    case 'housed':
      return hero.housed ? state : { ...state, hero: { ...hero, housed: true } };
    case 'lookedIn': {
      const next = lookedIn(hero);
      return next === hero ? state : { ...state, hero: next };
    }
    case 'hosted':
      return hero.hosted ? state : { ...state, hero: { ...hero, hosted: true } };
    case 'write':
      return letterFor(hero) ? { ...state, hero: { ...hero, story: { ...storyOf(hero), wrote: true } } } : state;
    case 'slip': {
      const which = letterFor(hero);
      const s = storyOf(hero);
      if (!which || !s.wrote) return state;
      return withLog({ ...state, hero: { ...hero, story: { ...s, wrote: undefined, warned: which === 'hollin' ? 1 : 2 } } }, 'You left a warning under Perrin’s door, with no name on it.');
    }
    case 'heir':
      return heirWaiting(hero) ? { ...state, hero: { ...hero, story: { ...storyOf(hero), founder: true, traced: true } } } : state;
    case 'questioned':
      return cellsWaiting(hero) ? { ...state, hero: { ...hero, story: { ...storyOf(hero), rime: true } } } : state;
    case 'pick': {
      const s = storyOf(hero);
      const job = jobOf(s.choice, action.id);
      if (!picking(hero) || !job) return state;
      return withLog({ ...state, hero: { ...hero, story: { ...s, pick: job.id } } }, s.choice === 'overthrow' ? `The first job: ${job.label}.` : `The next war: ${job.label}.`);
    }
    case 'equipStaff':
      return hero.staffs.includes(action.id) ? { ...state, hero: { ...hero, loadout: { ...hero.loadout, staff: action.id } } } : state;
    case 'equipOutfit':
      return hero.outfits.includes(action.id) ? { ...state, hero: { ...hero, loadout: { ...hero.loadout, outfit: action.id } } } : state;
    case 'quest':
      if (stepsDone(hero, action.id) !== action.step) return state;
      // (Somebody you went to on purpose: it's what they asked of you that you'll be following.)
      if (!action.step && hero.asking === asker(QUESTS[action.id])) return { ...state, hero: { ...stepOn({ ...hero, tracked: undefined, asking: undefined }, action.id), aside: true } };
      return { ...state, hero: stepOn(hero, action.id) };
    case 'lesson': {
      const { pick } = action;
      if (lessonFor(hero) === 'first') {
        if (!pick || !STARTERS.includes(pick)) return state;
        const has = { ...hero, shaping: 1 as const, outfits: [...new Set([...hero.outfits, pick])], loadout: { ...hero.loadout, outfit: pick } };
        // (Seen as it, too, or there'd be nothing to see.)
        return withLog({ ...state, hero: has.appearance?.outfit ? { ...has, appearance: { ...has.appearance, outfit: null } } : has }, `Learned to change your shape: ${OUTFITS[pick].name}.`);
      }
      if (hero.shaping === 1) return { ...state, hero: { ...hero, shaping: 2 } };
      return hero.shaping === 2 ? withLog({ ...state, hero: { ...hero, shaping: 3 } }, 'Learned to hold one shape under the look of another.') : state;
    }
    case 'ask':
      return { ...state, hero: { ...hero, asking: action.who, todock: undefined } };
    case 'track':
      if (action.id === 'dock') return { ...state, hero: { ...hero, todock: true, asking: undefined } };
      return { ...state, hero: { ...hero, ...(action.id === 'story' ? { aside: false } : { tracked: action.id, aside: true }), todock: undefined, asking: undefined } };
    case 'testing':
      return { ...state, hero: setTesting(hero, action.on) };
    case 'testingOwn':
      return hero.kept ? { ...state, hero: { ...hero, kept: { ...hero.kept, own: action.own || undefined } } } : state;
    case 'bag':
      return { ...state, hero: shown(hero, action.part) };
    case 'guide':
      return { ...state, hero: { ...hero, unguided: !hero.unguided } };
    case 'note':
      return { ...state, hero: { ...hero, unnoted: !hero.unnoted } };
    case 'useSet': {
      // What's on goes into its own place, and the other set comes out of its: a set not used yet starts as what's on.
      const at = hero.set ?? 0;
      if (action.n === at || action.n < 0 || action.n > 2) return state;
      const sets: (Loadout | null)[] = [0, 1, 2].map((i) => (i === at ? hero.loadout : (hero.sets?.[i] ?? null)));
      return { ...state, hero: { ...hero, sets, set: action.n, loadout: sets[action.n] ?? hero.loadout } };
    }
    case 'toggleSpell': {
      // Carried, or put away: a new one goes on the end of the wheel.
      if (!hero.spells.includes(action.id)) return state;
      const on = hero.loadout.spells.includes(action.id);
      const spells = on ? hero.loadout.spells.filter((s) => s && s !== action.id) : [...hero.loadout.spells.filter((s) => s), action.id];
      return { ...state, hero: { ...hero, loadout: { ...hero.loadout, spells } } };
    }
    case 'carryAll': {
      // (What's carried already keeps its place on the wheel; the rest go on after it.)
      const has = hero.loadout.spells.filter((s) => s);
      const these = action.of ?? spellsKnown(hero);
      const spells = action.on ? [...has, ...spellsKnown(hero).filter((id) => these.includes(id) && !has.includes(id))] : action.of ? has.filter((id) => !!id && !these.includes(id)) : [];
      return spells.length === has.length ? state : { ...state, hero: { ...hero, loadout: { ...hero.loadout, spells } } };
    }
    case 'contractFinished': {
      const posted = CONTRACT_BY_ID[action.result.contract];
      if (!posted) return state;
      const { level } = action.result;
      const c = level ? atLevel(posted, level) : asPosted(hero, posted);
      const last = action.result.scroll;
      if (last && !hero.spells.includes(last)) state = reduce(state, { type: 'foundScroll', id: last });
      const { hero: paid, payout } = settle(state, c, action.result.victory, Math.max(0, action.result.kills), Math.max(0, action.result.loot), action.result.report, action.result.climb);
      // (That's the end of that run. One left unfinished before it is still there.)
      const { climb } = action.result;
      if (climb && paid.run?.from === climb.from && paid.run.to <= climb.to) delete paid.run;
      // (And there's a harder one yet, for whoever's won this.)
      const had = rungsOf(hero, c.id);
      if (payout.victory && level && level > (paid.harder?.[c.id] ?? 0)) paid.harder = { ...paid.harder, [c.id]: level };
      Object.assign(payout, level && { level }, payout.victory && { opened: rungsOf(paid, c.id).find((l) => !had.includes(l)) });
      const told = tell(paid, c.id, action.result.victory, action.result);
      // (It's been hung up, however the fight went.)
      if (action.result.feather && hangsAt(told.hero, c.id)) {
        const s = storyOf(told.hero);
        const hung = [...s.feather!.hung, c.id];
        told.hero = { ...told.hero, story: { ...s, feather: { ...s.feather!, hung } } };
        payout.feather = hung.length;
      }
      const quests = payout.victory ? questsWon(told.hero, c.id) : { hero: told.hero, moved: [] };
      Object.assign(payout, told.note, last && { scroll: last }, quests.moved.length && { quests: quests.moved });
      const lines = payout.followed ? ['You followed Speaker Rime to Eskerfell, and beat her.'] : payout.found === 'searched' ? ['You got into the Concord’s Record House, and out again.'] : payout.climb ? [`You won ${payout.climb.to - payout.climb.from + 1} ${payout.climb.to === payout.climb.from ? 'step' : 'steps'} of the King’s Stair: +${payout.gold} gold, +${payout.xp} XP.`] : [`${payout.victory ? 'Victory' : 'Defeat'} at ${c.name}: +${payout.gold} gold, +${payout.xp} XP.`];
      if (payout.drop) lines.push(payout.dropId && payout.dropId in OUTFITS ? `Got the pattern of a new shape: ${payout.drop}.` : `Found in the spoils: ${payout.drop}.`);
      if (payout.rankUp) lines.push(`The guild names you ${payout.rankUp}.`);
      if (payout.caused) lines.push(payout.caused === 'overthrow' ? 'Hollin’s safe. The clans are marching anyway.' : 'Hollin’s burned, and the clans think Aurelia did it.');
      if (payout.settled) lines.push(`${CHOICE[payout.settled].settled.title}: +${SETTLED_GOLD} gold.`);
      if (payout.ended) lines.push(`${ENDING[payout.ended].told.title}: +${ENDED_GOLD} gold, the Sword of Nine Kings, and a scroll: ${SPELLS[KINGS_SPELL].name}.`);
      if (payout.found && payout.found !== 'searched') lines.push(`You found something out: ${FOUND[payout.found].title}.`);
      if (payout.revealed) lines.push('You know what the Concord is now.');
      if (payout.feather) lines.push(`You hung up Scribe Pell’s feather at ${PLACES[c.id].name}: ${payout.feather} of ${ENOUGH}.`);
      if (payout.clue) lines.push(`Something doesn’t add up: ${RISING[payout.clue].clue.title}.`);
      return withLog({ ...state, hero: quests.hero, outings: state.outings + 1, lastPayout: payout }, ...lines);
    }
    case 'licensed': {
      // (Sat again by someone who already holds one, it's only practice.)
      if (hero.licensed !== false) return state;
      const gold = STIPEND.gold - STIPEND.tithe;
      return withLog({ ...state, hero: { ...hero, licensed: true, gold: hero.gold + gold, tithed: (hero.tithed ?? 0) + STIPEND.tithe } }, action.passed ? 'The Concord grants you a Mage License.' : 'Licensed by the Concord, exam unfinished.');
    }
    case 'dismissPayout':
      return { ...state, lastPayout: null };
    case 'setAppearance':
      return { ...state, hero: { ...hero, appearance: { ...appearanceOf(hero), ...action.appearance } } };
  }
}
