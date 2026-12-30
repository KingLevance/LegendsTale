/* Every type the game rules use. The engine is plain TypeScript with no React Native imports, so it runs under Jest
   as-is and the real-time world (src/world) can report what happens to it as Actions. */
import type { Ending } from './after';
import type { BoonId } from './climb';
import type { BaitId, Catch, RodId, Tackle } from './fishing';
import type { PetAge, PetKind, SnackId } from './pets';
import type { Found } from './records';
import type { Path, Story } from './story';


export type School = 'fire' | 'frost' | 'storm';
/** What a spell or a weapon is made of: the three schools, raw mana, and the four you meet later. */
export type Element = School | 'arcane' | 'earth' | 'wind' | 'shadow' | 'light';
export type SpellId = 'firebolt' | 'fireball' | 'meteor' | 'flamewave' | 'frostshard' | 'icelance' | 'frostnova' | 'blizzard' | 'spark' | 'chainlightning' | 'thunderclap' | 'volley' | 'arcaneorb' | 'mend' | 'ward'
  // The second book (spells2.ts): four to each of the eight elements.
  | 'phoenix' | 'hellgate' | 'dragonbreath' | 'supernova' | 'glacierpath' | 'absolutezero' | 'frozencoffin' | 'winterspears' | 'judgment' | 'lightningstep' | 'tempestorb' | 'stormwrath' | 'singularity' | 'prismray' | 'thousandblades' | 'chronolock' | 'earthenfangs' | 'titansthrow' | 'worldshaker' | 'bulwark' | 'vacuumblades' | 'cyclone' | 'downburst' | 'eyeofstorm' | 'graspingdark' | 'nightpiercer' | 'eclipse' | 'reaperstoll' | 'dawnlances' | 'sanctuary' | 'starfall' | 'halo'
  // The third book (spells3.ts).
  | 'riftrend' | 'genesis' | 'galecrescent' | 'pyrebeast' | 'skyspiral' | 'thunderfang' | 'hundredpalms' | 'tidewyrm' | 'blackpyre' | 'gravemoon' | 'stormdrake' | 'abyssorbs' | 'heavenbreak'
  // The fourth (spells4.ts).
  | 'rampart' | 'dawnsentinel'
  // The shield of hexagons (lattice.ts, spells5.ts).
  | 'latticeward'
  // The star that takes your blows for you (grudge.ts, spells7.ts).
  | 'grudgestar'
  // The judge that weighs you against them (scales.ts, spells8.ts).
  | 'scalesoftruth'
  // Locusts, that keep them busy (locusts.ts, spells9.ts).
  | 'locustswarm'
  // Snow, and what gets up out of it (snowfield.ts, whiteout.ts).
  | 'whiteout'
  // No wind at all, and then all of it (stillwind.ts).
  | 'stillwind'
  // Emeric Lorne's own (spells6.ts).
  | 'blooddraw'
  // The King's: only ever won, on his Stair (longwaydown.ts, subjugate.ts).
  | 'longwaydown'
  | 'subjugate'
  // What's lying about, brought to you (gather.ts, spells10.ts).
  | 'mercenary'
  | 'medic'
  | 'dowser'
  | 'quartermaster'
  | 'windborne'
  // Snakes out of the dark, and your own shadow to go about in (spells12.ts, shade.ts).
  | 'nestofnight'
  | 'shadowtravel'
  | 'slipstream'
  // (spells13.ts.)
  | 'quicksand'
  // Hundreds of swords, and then one (bladechoir.ts).
  | 'bladechoir'
  // Something that eats what they've got, and gives it to you (parasite.ts, spells14.ts).
  | 'parasite'
  // Weather (weather.ts, spells15.ts).
  | 'downpour' | 'snowstorm' | 'drought';

/** What the mage wears: how they look, and what it does for them (see outfits.ts). */
export type OutfitId = 'wizard' | 'knight' | 'ranger' | 'wildheart' | 'lich' | 'dread' | 'duelist' | 'wayfarer' | 'paladin' | 'blackiron' | 'gravecrown' | 'warchief' | 'witch' | 'ninja' | 'cleric' | 'regalia' | 'toysoldier' | 'druid' | 'vampire' | 'thornling' | 'skywarden' | 'hellkin'
  // Put together out of more than one figure, or another's colors (scripts/mix-models.mjs).
  | 'forgehand' | 'lorekeeper' | 'stitched' | 'firstfire' | 'thicket' | 'magpie' | 'morningstar' | 'thunderguard' | 'galerunner' | 'bearlord' | 'frostwolf'
  | 'seraph' | 'pixie' | 'hartknight' | 'cinderhelm' | 'tidecaller' | 'stormwitch' | 'sandblade' | 'whitebishop'
  | 'corsair' | 'moondancer' | 'roseknight' | 'paleking' | 'highwayman' | 'starhorn' | 'stormskald' | 'snowchief'
  // Won on the King's Stair (stairgifts.ts).
  | 'coldwarden' | 'karrow' | 'oldking' | 'starself' | 'kingsfear';
/** What can be won on the King's Stair to leave behind you, and to be called (see stairgifts.ts). */
export type TrailId = 'embers' | 'snow' | 'petals' | 'bubbles' | 'goldleaf' | 'static' | 'soot' | 'colors';
export type TitleId = 'uninvited' | 'outofbreath' | 'headache' | 'baddream' | 'neighbor' | 'twicecrowned' | 'stillhere' | 'nearly' | 'scared';
/** Where a weapon or an outfit comes from: a shop, the spoils of a contract, somebody's thanks (see quests.ts), or a step
    of the King's Stair (stairgifts.ts). */
export type Source = 'shop' | 'found' | 'quest' | 'won' | 'stair';
/** What's on your head: the outfit's own hat, or one of the others. */
/** A way of wearing your hair (see HAIR in outfits.ts). */
export type HairId = 'tied' | 'short' | 'waves' | 'loose' | 'high' | 'buns' | 'curls' | 'goatee' | 'mane' | 'beard';
export type HatId = 'own' | 'wizard' | 'helm' | 'furs' | 'hood' | 'ragged' | 'horned' | 'crown' | 'straw';
export type StaffId = 'wand' | 'oakstaff' | 'emberrod' | 'stormcaller' | 'archstaff' | 'wornbook' | 'hearthbook' | 'runecodex' | 'moonbook' | 'abyssbook' | 'manasword' | 'demonblade' | 'ninecrown' | 'stoneheart' | 'spiritchains' | 'reaper' | 'titanfists' | 'dawnbow' | 'skypiercer' | 'twinfangs' | 'worldbreaker' | 'galefans' | 'sealtags' | 'aethercannon' | 'wardrum' | 'dawnmirror' | 'heartstrings' | 'tenthstep' | 'longshadow' | 'winterkeep' | 'holdfast' | 'commonwood';
/** What a weapon is: a staff (fires bolts), a grimoire (floats beside you and throws homing pages), the mana sword (a
    blade of light that burns mana while it's lit), or one of the arms (each fights its own way: see ARMS in sim.ts). */
export type WeaponKind = 'staff' | 'grimoire' | 'sword' | 'chains' | 'scythe' | 'gauntlets' | 'bow' | 'spear' | 'daggers' | 'hammer' | 'fans' | 'talismans' | 'cannon' | 'drum' | 'mirror' | 'strings' | 'axe' | 'flail' | 'ring';
export type NationId = 'aurelia' | 'drakmoor' | 'verdane' | 'frostmark';
export type Biome = 'plains' | 'desert' | 'snow' | 'ruins';
export type UnitKind = 'soldier' | 'archer' | 'brute' | 'fiend' | 'spitter' | 'boss' | 'mage';

/** How a spell behaves when cast. */
export type SpellKind =
  | 'bolt' // one fast missile
  | 'blast' // a missile that bursts, hurting everything nearby
  | 'raise' // something of yours called up, that stays a while
  | 'nova' // a burst around the caster
  | 'volley' // a fan of missiles (`jumps` of them)
  | 'chain' // strikes a target, then leaps to others close by
  | 'gather' // brings what's lying on the field to you
  | 'wings' // wings of your own, for a while
  | 'shade' // down into your own shadow, for a while
  | 'slip' // nothing thrown at you lands, for a while
  | 'heal' // mends the caster and nearby allies
  | 'ward'; // a shield that soaks up damage for a while

/** What a spell brings you off the ground, from how far (metres), and for how long (seconds). */
export interface GatherDef {
  of: ('gold' | 'health' | 'mana' | 'scroll')[];
  reach: number;
  sec: number;
}

export interface SpellDef {
  id: SpellId;
  name: string;
  description: string;
  element: Element;
  kind: SpellKind;
  /** Damage (or healing, or shield strength) as a multiple of the caster's attack. */
  potency: number;
  mana: number;
  cooldown: number;
  /** Burst or chain reach, in metres (0 for single-target). */
  radius: number;
  /** How many extra targets a chain leaps to (or missiles in a volley). */
  jumps: number;
  /** A blast that falls from the sky onto its target. */
  sky?: boolean;
  price: number;
  /** Rank (index into RANKS) needed to buy it. */
  rank: number;
  /** Taken out of the game for now: not sold, not found, not carried into battle (kept to be reworked). */
  archived?: boolean;
  /** Taught by nobody, and in nobody's spoils: it has to be given to you. */
  secret?: boolean;
  gathers?: GatherDef;
  /** How long you can fly for (seconds). */
  flies?: number;
  /** How long you can stay in your own shadow for (seconds). */
  sinks?: number;
  /** How long nothing can land on you for (seconds). */
  slips?: number;
  /** What it costs you in health: a share of all you could have. (It never takes the last of it.) */
  blood?: number;
}

export interface StaffDef {
  id: StaffId;
  name: string;
  description: string;
  kind: WeaponKind;
  element: Element;
  /** What it adds to your attack, in hundredths of what your level gives you (30: nearly a third more). */
  power: number;
  /** What one of its own blows is worth, so that quick ones and slow ones come to about the same in the end. (Spells go by
      your attack alone, whatever's in your hand.) */
  hit: number;
  /** Seconds between basic attacks (staff bolts, grimoire pages, sword swings). */
  rate: number;
  /** Grimoires: cover and trim. The sword: its blade. */
  color?: string;
  trim?: string;
  price: number;
  rank: number;
  /** Where it's got (missing: the shop). */
  from?: Source;
  /** Its own special move, in place of the one its kind of weapon gives (see MOVE_OF in world/moves.ts). */
  special?: string;
}

export interface OutfitDef {
  id: OutfitId;
  name: string;
  description: string;
  /** What it's good for, in a few words. */
  good: string;
  /** What it's made of, if it's anything in particular (see affinity.ts). */
  element?: Element;
  hp: number;
  defense: number;
  mana: number;
  /** The rest are explained in outfits.ts. */
  regen: number;
  speed: number;
  haste: number;
  power: number;
  leech: number;
  thorns: number;
  /** It's got wings, and they work (see world/formwings.ts). */
  flies?: boolean;
  /** Its cloth, where that isn't as the figure comes. */
  color: string | null;
  /** The hat it comes with, where that isn't the figure's own. */
  hat?: HatId;
  dyes: 'all' | 'cape' | 'none';
  hats: boolean;
  bare: boolean;
  price: number;
  rank: number;
  from: Source;
}

export interface RankDef {
  name: string;
  /** The level it comes at. */
  level: number;
  /** What comes with it, in words (what it does is in PERKS). */
  perk?: string;
}

export interface NationDef {
  id: NationId;
  name: string;
  /** Banner colour: soldiers, flags and HUD. */
  color: string;
  motto: string;
}

export interface UnitDef {
  kind: UnitKind;
  name: string;
  /** How many blows of a mage who's ready for them they'll stand. */
  hp: number;
  /** What one of theirs is worth: against each other, in the same measure; and against you, as a share of that mage's health. */
  damage: number;
  harm: number;
  /** How well they're covered, against others of their level. */
  guard: number;
  speed: number;
  /** Attack reach: short for melee, long for those who shoot. */
  range: number;
  /** Seconds between attacks. */
  rate: number;
  ranged: boolean;
  scale: number;
  /** What a kill's worth: gold and experience go by it. */
  bounty: number;
}

export type ContractKind =
  | 'front' // join an army: two sides, reinforcements, banners to capture
  | 'raid'; // a small warband against waves of monsters and a boss

/** What a hunted thing can do besides fight (see world/hunt.ts). */
export type HuntMove = 'marks' | 'ring' | 'lines' | 'grasp' | 'rush' | 'leap' | 'bars' | 'toll';
/** The side quests: the eight teachers' own, three more of theirs, and the one that leads to each of the pets. */
/** Whoever'd have something to say about a quest: a teacher, by their school, or somebody else in the city. */
export type Who = Element | 'orla' | 'bim' | 'venn' | 'hob';
export type QuestId = Element | 'clans' | 'gate' | 'league' | `pet-${Element}`;

/** What a contract's out to put down, when it's one of its own (see HUNTS in quests.ts). */
export interface HuntDef {
  name: string;
  element: Element;
  /** Its figure (a name in world/models.ts), and which of ours it's armed like. */
  model: 'barbarian' | 'orcBrute' | 'plantWarrior' | 'blackKnight' | 'vampire' | 'boneGolem' | 'karrow' | 'frostGolem' | 'necromancer' | 'rogueHooded'
    | 'bNurse' | 'bStove' | 'bTailor' | 'bBridge' | 'bAdmiral' | 'bMoth' | 'bToad' | 'bBell' | 'bBoar' | 'bKeeper';
  as: 'warlord' | 'champion' | 'knight' | 'boneMage';
  scale: number;
  /** What colour it wears (its side's, if not said), and one of your own weapons for it to be holding. */
  dye?: string;
  holds?: StaffId;
  /** Never seen to set foot on anything (see `floats` in manners.ts). */
  floats?: boolean;
  /** Its health, in blows of your weapon. */
  hp: number;
  moves: HuntMove[];
  /** Where it's to be found, on the map's plan (see world/places.ts); what you're told on the way there; and the colour
      of what's coming up from the spot, to be seen from across the field. */
  at: [number, number];
  seek: string;
  sign: string;
  /** Those it can call on to stand in front of it. */
  guards?: { name: string; say: string; tell: string };
  hello: string[];
  half: string[];
  end: string[];
}

export interface ContractDef {
  id: string;
  name: string;
  description: string;
  kind: ContractKind;
  tier: number;
  /** Rank (index into RANKS) needed to take it. */
  rank: number;
  employer: NationId;
  /** Fronts only: the army you face. */
  enemy?: NationId;
  /** Who's really behind it, where that isn't the nation whose colors are on the field: said on its card, and as it loads, in place of the nations. */
  from?: string;
  biome: Biome;
  /** Soldiers on the field per side (front), or allies in your warband (raid). */
  allies: number;
  enemies: number;
  /** Fronts: reinforcements each side can spend. Raids: number of waves. */
  reserves: number;
  /** The contract whose country it's fought in, if it hasn't its own; and what's to be hunted there. */
  like?: string;
  hunt?: HuntDef;
  /** What the essence in it is of, where it's one mage you're up against (the rest goes by who's there: see enchant.ts). */
  essence?: Element;
  /** The level of everybody who's in it, and what you'd want to be yourself (see levels.ts). */
  level: number;
  pay: number;
  xp: number;
}

export interface Loadout {
  staff: StaffId;
  outfit: OutfitId;
  /** The spells carried, as many as you like, in the order they come round on the wheel: three at a time are on the
      buttons, and a spin turns the next ones up (see WorldRuntime.spin). (A null is skipped.) */
  spells: (SpellId | null)[];
}

export interface Hero {
  name: string;
  school: School;
  level: number;
  /** Experience towards the next level. */
  xp: number;
  /** The last arc there was when their level was counted: missing from before the levels were spread out over the first of
      them (see saveFormat.ts). */
  arc?: number;
  gold: number;
  /** A rank they'd already got to when ranks went by something besides level: never any lower than that (see rankOf). */
  rank?: number;
  kills: number;
  staffs: StaffId[];
  outfits: OutfitId[];
  spells: SpellId[];
  loadout: Loadout;
  /** Three sets of gear to change between, the one being worn among them (its entry is out of date while it is: see
      `loadout`); and which that is. (Missing until the first change.) */
  sets?: (Loadout | null)[];
  set?: number;
  /** The weapons they've earned by finding out where they came from (they hit harder for it: see quests.ts). */
  storied?: StaffId[];
  /** How many steps of each quest are done, by whose it is; and the one being followed. */
  quests?: Partial<Record<QuestId, number>>;
  tracked?: QuestId;
  /** ...or who they're on their way to, to hear what they've to ask. */
  asking?: Who;
  /** Whether that's been picked over the story (or the story over it), if you've said. */
  aside?: boolean;
  /** They'd sooner not have the arrow on the ground that shows the way. */
  unguided?: boolean;
  /** Nor the note in the corner that says what they're on. */
  unnoted?: boolean;
  /** How far they've got with changing shape: 1 with one to try out, 2 once it's been tried, 3 when Bim's done (see
      forms.ts). */
  shaping?: 1 | 2 | 3;
  /** Being shown how to change what they're carrying: 1 to be shown, 2 once they have been (see bag.ts). */
  bag?: Partial<Record<'staff' | 'spells' | 'outfit', 1 | 2>>;
  /** The pets they've made friends with: how much each has been fed; and which of them comes along (see pets.ts). */
  pets?: Partial<Record<PetKind, number>>;
  pet?: PetKind | null;
  /** What there is in their pockets to feed them. */
  snacks?: Partial<Record<SnackId, number>>;
  /** The most steps of the King's Stair they've ever won (see climb.ts). */
  stair?: number;
  /** How many of the old King's pages they've read there (see stairpages.ts). */
  pages?: number;
  /** A run up it that was never finished (the game was shut), as it stood when its last step was won: there to go on with.
      And the highest one they've got to that keeps, the same way: they can always go up again from there. */
  run?: StairRun;
  rest?: StairRun;
  /** What they've had for it, by step: what it was, or 'gold' in place of it (see stairgifts.ts); and which of those
      they've not been shown on a pay slip yet. */
  gifts?: Record<number, string>;
  newGifts?: number[];
  /** Weapons that have been kingforged there ('all': every one of them). */
  forged?: (StaffId | 'all')[];
  /** They've been shown round Lantern House (see lodge.ts). */
  housed?: boolean;
  /** ...and they've been in Venn's room there, and been surprised at it. */
  hosted?: boolean;
  /** ...and in the Pet Room, where Mr. Tuck last saw each of their pets at this age (see petroom.ts). */
  petroom?: Partial<Record<PetKind, PetAge>>;
  /** Their rods and bait, once Reed's given them the first (see fishing.ts). */
  fishing?: Tackle;
  /** They'd sooner find the Sky Dock than whatever else they're following. */
  todock?: boolean;
  /** What's come out of whoever they've beaten, by what it's of; and how many times each form's been enchanted with it (see
      enchant.ts). */
  essence?: Partial<Record<Element, number>>;
  enchanted?: Partial<Record<OutfitId, 1 | 2 | 3>>;
  /** Playtesting with everything there is (see testing.ts): what they really have, and had on. */
  kept?: Pick<Hero, 'staffs' | 'outfits' | 'spells' | 'pets' | 'pet' | 'snacks' | 'loadout' | 'sets' | 'set' | 'enchanted'> & {
    /** ...but as strong as they really are, and no stronger. */
    own?: boolean;
  };
  /** Contracts won since the spoils last had a weapon or an outfit in them. */
  dry?: number;
  /** How the mage looks, apart from what they have equipped (missing from older saves: the defaults then). */
  appearance?: Appearance;
  /** How many times each contract has been won. */
  completed: Record<string, number>;
  /** The highest of the harder levels each has been won at (see harder.ts). */
  harder?: Record<string, number>;
  /** The best grade earned on each contract (missing from older saves). */
  grades?: Record<string, Grade>;
  /** False until the Concord has licensed them (missing from saves older than the exam: those mages have long been
      working, and count as licensed). */
  licensed?: boolean;
  /** Gold the Concord has taken as its tithe on their contracts so far. */
  tithed?: number;
  /** Perrin Rook, and what doesn't add up (missing from saves older than that part of the story). */
  story?: Story;
}

/** The wardrobe: show or hide the hat, the cape and the weapon, and dye the outfit, hat and cape any colour (null: as
    they come). Purely for looks: none of it changes what the gear does. */
export interface Appearance {
  hat: boolean;
  cape: boolean;
  weapon: boolean;
  robeColor: string | null;
  hatColor: string | null;
  capeColor: string | null;
  /** The mage's skin (null: as the figures come). */
  skin: string | null;
  /** The hair, and its colour (null, or missing from older saves: as the figure comes). */
  hair?: HairId | null;
  hairColor?: string | null;
  /** An enchanted form's glow, if it's not wanted (missing: it shows). */
  glow?: boolean;
  /** Another outfit's look over the one that's worn (null: none). */
  outfit: OutfitId | null;
  /** Which hat, when one is shown (missing from older saves: the outfit's own). */
  headwear: HatId;
  /** Won on the King's Stair: what they leave behind them, and what goes after their name (none, if they've not said). */
  trail?: TrailId | null;
  title?: TitleId | null;
}

export interface ContractResult {
  contract: string;
  /** Taken at a harder level than its own (see harder.ts). */
  level?: number;
  victory: boolean;
  kills: number;
  /** Gold picked up on the field. */
  loot: number;
  /** How you fought (missing: no grade is given). */
  report?: BattleReport;
  /** Perrin Rook was there: you beat them, they fought beside you, or neither was settled. */
  rival?: 'beaten' | 'beside' | 'met';
  /** Whatever there was to be read there has been (see records.ts). */
  papers?: boolean;
  /** Pell's feather was hung up there, and it pointed somewhere (see feather.ts). */
  feather?: boolean;
  /** What you did about the King (see after.ts). */
  ending?: Ending;
  /** A scroll that turned up: read in the fighting, or still lying there when it was won. */
  scroll?: SpellId;
  /** The King's Stair: the step you started from, and the last one you won. */
  climb?: { from: number; to: number };
}

/** Going up the King's Stair, as it stands once step `to` is won (and nothing's been picked for it yet): what they've been
    given, the lives they've left and how much of their health, and what they've done since `from`. */
export interface StairRun {
  from: number;
  to: number;
  boons: BoonId[];
  lives: number;
  hp: number;
  swaps: number;
  kills: number;
  loot: number;
}

/** How a contract was fought: the harm you did (and the most in one blow), the harm you took, how often you fell, and
    the seconds you fought (from landing to the end, special moves aside). */
export interface BattleReport {
  dealt: number;
  best: number;
  taken: number;
  falls: number;
  time: number;
}

/** The mark a contract ends with (see grade.ts). */
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';

/** What the last contract paid, for the results screen. */
export interface Payout {
  contract: string;
  /** The harder level it was taken at; and the next one, if winning this has put it on the board. */
  level?: number;
  opened?: number;
  victory: boolean;
  gold: number;
  xp: number;
  kills: number;
  /** A piece of gear found in the spoils, if any. */
  drop: string | null;
  /** The quests it moved on, and which step of each it was. */
  quests?: { id: QuestId; step: number }[];
  /** Which it is, if it's a weapon or an outfit. */
  dropId?: StaffId | OutfitId;
  /** A spell learned from a scroll that turned up in the fighting. */
  scroll?: SpellId;
  /** Essence, by what it's of (see enchant.ts). */
  essence?: Partial<Record<Element, number>>;
  /** What the Concord took on top of it, from whoever hired you (missing from older saves). */
  tithe?: number;
  levelsGained: number;
  rankUp: string | null;
  /** ...or a step up that hasn't got a name of its own (an index into RANKS). */
  step?: number;
  /** The clue that came out of it, by the contract it belongs to (see story.ts); or that Rook had something to tell you
      and you never heard it. */
  clue?: string;
  missed?: boolean;
  /** Pell's feather was hung up there: how many places that makes. */
  feather?: number;
  /** You've been to Drakmoor Gate, and know. */
  revealed?: boolean;
  /** Something else you've found out along the way (see FOUND in records.ts). */
  found?: Found;
  /** Hollin's burned, or hasn't; and the Sundering's settled: on which road. */
  caused?: Path;
  settled?: Path;
  /** You've followed Speaker Rime to where she was going, and beaten her. */
  followed?: boolean;
  /** The job you picked, done (which); and how all of it ended. */
  helped?: string;
  ended?: Ending;
  /** How it was fought and the grade it earned (missing from older saves), and whether that's your best there yet. */
  report?: BattleReport;
  grade?: Grade;
  score?: number;
  perMinute?: number;
  newBest?: boolean;
  /** The King's Stair: the step started from, the last one won, whether you'd ever been to the top of it before, and the
      steps that had something on them for you. */
  climb?: { from: number; to: number; best: number; topped?: boolean; gifts?: number[]; snacks?: Partial<Record<SnackId, number>> };
}

export interface GameState {
  /** Bump when the save format changes (see saveFormat.ts). */
  version: 2;
  seed: number;
  hero: Hero;
  /** Contracts taken so far (also varies the spoils). */
  outings: number;
  lastPayout: Payout | null;
  /** Newest first, capped. */
  log: string[];
}

export type Action =
  | { type: 'buyStaff'; id: StaffId }
  | { type: 'buyOutfit'; id: OutfitId }
  /** Taught by a school's teacher, for gold; or read off a scroll found on the field, for nothing. */
  | { type: 'buySpell'; id: SpellId }
  | { type: 'foundScroll'; id: SpellId }
  /** A step of the King's Stair won, while you're still up there; and whatever's owed you for steps won long since. */
  | { type: 'stepWon'; step: number; run?: StairRun }
  | { type: 'pageRead'; n: number }
  | { type: 'unsealed' }
  | { type: 'claimStair' }
  /** Who's to come along (nobody: null); and something to eat, for one of them. */
  | { type: 'pet'; id: PetKind | null }
  | { type: 'feed'; id: PetKind; snack: SnackId }
  /** Playtesting: a pet at any age you like. */
  | { type: 'petAge'; id: PetKind; age: PetAge }
  | { type: 'recalled' }
  | { type: 'trailed' }
  /** Sky fishing: Reed's spare rod, what's come up, and what's bought and used (see fishing.ts). */
  | { type: 'firstRod' }
  | { type: 'caught'; what: Catch }
  | { type: 'buyRod'; id: RodId }
  | { type: 'buyBait'; id: BaitId }
  | { type: 'tackle'; rod?: RodId; bait?: BaitId | null }
  /** What Mr. Sallow had under the counter. */
  | { type: 'rubbing' }
  /** Scribe Pell's told you about the feather, or what it's shown. */
  | { type: 'feather'; telling: 'ask' | 'cross' | 'palace' }
  /** Worked out whose handwriting it is, at the fountain. */
  | { type: 'match' }
  /** Told Perrin, at the fountain; and had whatever it is Venn's got for you. */
  | { type: 'choose'; path: Path }
  | { type: 'heard' }
  | { type: 'ordered' }
  /** (Shown round Lantern House; a warning for Perrin written, and put under the door: see lodge.ts.) */
  | { type: 'housed' }
  | { type: 'hosted' }
  /** (Been round the Pet Room with Mr. Tuck.) */
  | { type: 'lookedIn' }
  | { type: 'write' }
  | { type: 'slip' }
  | { type: 'heir' }
  | { type: 'questioned' }
  /** Which job first, or which war. */
  | { type: 'pick'; id: string }
  | { type: 'equipStaff'; id: StaffId }
  | { type: 'equipOutfit'; id: OutfitId }
  /** Bim works some essence into a form (`to`: which time it is, so a second tap can't pay twice). */
  | { type: 'enchant'; id: OutfitId; to: number }
  | { type: 'useSet'; n: number }
  // (`step`: which one of the quest's it is, so a second tap can't take two.)
  | { type: 'quest'; id: QuestId; step: number }
  | { type: 'track'; id: QuestId | 'story' | 'dock' }
  | { type: 'ask'; who: Who }
  /** The next bit of Bim's lesson: `pick` is the shape to start with. */
  | { type: 'lesson'; pick?: OutfitId }
  /** The arrow on the ground, put away or got out again. */
  | { type: 'guide' }
  | { type: 'bag'; part: 'staff' | 'spells' | 'outfit' }
  /** The note of what you're on, the same. */
  | { type: 'note' }
  /** Every weapon, outfit and spell to try, or back to your own. */
  | { type: 'testing'; on: boolean }
  | { type: 'testingOwn'; own: boolean }
  | { type: 'toggleSpell'; id: SpellId }
  /** Every spell they know carried, or every one put away. */
  /** Every spell you know, or only these of them. */
  | { type: 'carryAll'; on: boolean; of?: SpellId[] }
  | { type: 'setAppearance'; appearance: Partial<Appearance> }
  | { type: 'contractFinished'; result: ContractResult }
  | { type: 'dismissPayout' }
  /** The exam is over (or was left): they hold a license from now on. */
  | { type: 'licensed'; passed: boolean };
