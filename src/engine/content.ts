/* The game's data: spells, staffs, robes, ranks, nations, soldiers and contracts. Add new ones here; the rest of the
   game reads from these tables. */
import { STAIR } from './climb';
import { HUNTS } from './quests';
import type { ContractDef, NationDef, NationId, RankDef, School, SpellDef, SpellId, StaffDef, StaffId, UnitDef, UnitKind } from './types';

/** Playtesting: every weapon and outfit is free and unlocked at any rank. Set to false to bring
    back gold prices and rank locks (the prices and ranks below are kept as they are). */
export const FREE_GEAR = false;
/** The level a mage has to have reached to be taught a spell, by the spell's rank. (About where they'd be on earning that
    rank: it only holds back someone who's been skipping their fights.) A scroll found on the field asks for nothing. */
export const SPELL_LEVEL = [1, 2, 4, 6, 9];
/** Playtesting: every contract starts with your special move ready, and the meter fills four times as fast. Set to
    false for the meter to fill only from the fighting, from empty. */
export const SPECIALS_READY = false;

/** Skin tones, light to dark (null: the figures' own). They show on the outfits that leave a face bare. */
export const SKIN_TONES: { name: string; color: string; own?: true }[] = [
  { name: 'Porcelain', color: '#f8d8c4' },
  { name: 'Fair', color: '#f4b993', own: true },
  { name: 'Golden', color: '#dda36c' },
  { name: 'Tan', color: '#c2855a' },
  { name: 'Bronze', color: '#a2683f' },
  { name: 'Brown', color: '#7f4d2f' },
  { name: 'Deep brown', color: '#5f3722' },
  { name: 'Ebony', color: '#432619' },
];
/** Dyes for the wardrobe: any of these for the robe or the hat. */
export const DYES: { name: string; color: string }[] = [
  { name: 'Midnight', color: '#2b3a8c' },
  { name: 'Sky', color: '#5b9ae8' },
  { name: 'Teal', color: '#2fa39a' },
  { name: 'Moss', color: '#4f9a3a' },
  { name: 'Sun', color: '#e8c14a' },
  { name: 'Ember', color: '#e0762e' },
  { name: 'Crimson', color: '#c0303a' },
  { name: 'Rose', color: '#e06aa8' },
  { name: 'Violet', color: '#7b4fd0' },
  { name: 'Snow', color: '#eae6f2' },
  { name: 'Ash', color: '#7a7a88' },
  { name: 'Coal', color: '#2a2630' },
];

export const RANKS: RankDef[] = [
  { name: 'Novice', renown: 0 },
  { name: 'Apprentice', renown: 120 },
  { name: 'Journeyman', renown: 400 },
  { name: 'Adept', renown: 1000 },
  { name: 'Magus', renown: 2200 },
  { name: 'Archmage', renown: 4500 },
  // Past what the guild ever expected of anybody: each of these is worth something of its own.
  { name: 'Sage', renown: 8000, perk: 'Your spells cost 8% less mana.' },
  { name: 'Oracle', renown: 14000, perk: 'Your special move is ready 15% sooner.' },
  { name: 'Ascendant', renown: 23000, perk: 'Your spells come back 10% sooner.' },
  { name: 'Legend', renown: 36000, perk: 'Everything you cast is 10% stronger.' },
];
/** What the ranks past Archmage are worth, by the rank it takes (see `perk`): what's off a spell's mana and its
    cooldown, and what's added to the special move's meter and to your power. */
export const PERKS = { thrift: { rank: 6, by: 0.08 }, surge: { rank: 7, by: 0.15 }, ease: { rank: 8, by: 0.1 }, power: { rank: 9, by: 0.1 } } as const;
/** How many dashes a mage has in them at once, by rank, and how long each takes to come back (seconds: a little less with
    every rank). */
export const DASHES = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4];
export const DASH_BACK = 1.8;
export const DASH_EASE = 0.045;
/** As far as a mage can go. (Anybody who'd got further before there was an end to it keeps what they have.) */
export const MAX_LEVEL = 100;

export const SCHOOLS: Record<School, { name: string; description: string; spell: SpellId; color: string }> = {
  fire: { name: 'School of Embers', description: 'Burns hot and hits hard. Starts with Firebolt.', spell: 'firebolt', color: '#ff7a3d' },
  frost: { name: 'School of Frost', description: 'Slows whatever it touches. Starts with Frost Shard.', spell: 'frostshard', color: '#6fd3ff' },
  storm: { name: 'School of Tempests', description: 'Lightning that leaps between foes. Starts with Spark.', spell: 'spark', color: '#c79bff' },
};

export const ELEMENT_COLOR = { fire: '#ff7a3d', frost: '#6fd3ff', storm: '#c79bff', arcane: '#ffe27a', earth: '#d9a24a', wind: '#7df2c2', shadow: '#c44dff', light: '#fff3c4' } as const;
/** The white-hot heart of each. */
export const ELEMENT_CORE = { fire: '#fff1a8', frost: '#f2fcff', storm: '#ffffff', arcane: '#fffbe6', earth: '#fff0c8', wind: '#f0fff8', shadow: '#ffd9ff', light: '#ffffff' } as const;

const spell = (s: SpellDef) => s;
export const SPELLS: Record<SpellId, SpellDef> = {
  firebolt: spell({ id: 'firebolt', name: 'Firebolt', description: 'A fast missile that bursts on impact.', element: 'fire', kind: 'bolt', potency: 2.1, mana: 12, cooldown: 1.2, radius: 0, jumps: 0, price: 0, rank: 0 }),
  fireball: spell({ id: 'fireball', name: 'Fireball', description: 'Bursts in a pillar of fire and leaves the ground burning.', element: 'fire', kind: 'blast', potency: 2.9, mana: 28, cooldown: 5, radius: 6, jumps: 0, price: 180, rank: 1 }),
  meteor: spell({ id: 'meteor', name: 'Meteor', description: 'A burning rock out of the sky: it breaks apart and leaves a crater on fire.', element: 'fire', kind: 'blast', potency: 5.8, mana: 60, cooldown: 18, radius: 16, jumps: 0, price: 1500, rank: 3, sky: true }),
  flamewave: spell({ id: 'flamewave', name: 'Flame Wave', description: 'Two walls of fire roll out from where you stand, one after the other.', element: 'fire', kind: 'nova', potency: 2.3, mana: 34, cooldown: 9, radius: 11, jumps: 0, price: 500, rank: 1 }),
  frostshard: spell({ id: 'frostshard', name: 'Frost Shard', description: 'An icy dart that freezes its target.', element: 'frost', kind: 'bolt', potency: 2.1, mana: 12, cooldown: 1.2, radius: 0, jumps: 0, price: 0, rank: 0 }),
  icelance: spell({ id: 'icelance', name: 'Ice Lance', description: 'One heavy spear of ice that runs through a whole line and freezes them.', element: 'frost', kind: 'bolt', potency: 5.3, mana: 26, cooldown: 5, radius: 0, jumps: 0, price: 420, rank: 1 }),
  frostnova: spell({ id: 'frostnova', name: 'Frost Nova', description: 'Ice bursts out of the ground around you and freezes all it reaches.', element: 'frost', kind: 'nova', potency: 5.6, mana: 30, cooldown: 8, radius: 10, jumps: 0, price: 220, rank: 1 }),
  blizzard: spell({ id: 'blizzard', name: 'Blizzard', description: 'A storm of hail over a whole banner, then a glacier down the middle of it. Combo: hold the Moonlit Grimoire. Use its special move, then tap the button that pops up.', element: 'frost', kind: 'blast', potency: 13.5, mana: 52, cooldown: 16, radius: 17, jumps: 0, price: 1400, rank: 3, sky: true }),
  spark: spell({ id: 'spark', name: 'Spark', description: 'Lightning that leaps to one more foe.', element: 'storm', kind: 'chain', potency: 1.8, mana: 12, cooldown: 1.2, radius: 7, jumps: 1, price: 0, rank: 0 }),
  chainlightning: spell({ id: 'chainlightning', name: 'Chain Lightning', description: 'Lightning leaps through five foes, stuns them, then goes off in all of them.', element: 'storm', kind: 'chain', potency: 2.8, mana: 34, cooldown: 7, radius: 9, jumps: 5, price: 650, rank: 2 }),
  thunderclap: spell({ id: 'thunderclap', name: 'Thunderclap', description: 'You call a bolt down on yourself: everyone near is thrown back and stunned.', element: 'storm', kind: 'nova', potency: 6.8, mana: 36, cooldown: 9, radius: 10, jumps: 0, price: 800, rank: 2 }),
  volley: spell({ id: 'volley', name: 'Arcane Volley', description: 'Seven seeking missiles that spread out over the foes in front of you.', element: 'arcane', kind: 'volley', potency: 1, mana: 24, cooldown: 4, radius: 0, jumps: 5, price: 350, rank: 1 }),
  arcaneorb: spell({ id: 'arcaneorb', name: 'Arcane Orb', description: 'A slow ball of raw mana: it lashes what it passes, drags them in and bursts.', element: 'arcane', kind: 'blast', potency: 7.3, mana: 38, cooldown: 8, radius: 9, jumps: 0, price: 900, rank: 2 }),
  mend: spell({ id: 'mend', name: 'Mend', description: 'Heals you and allies standing close.', element: 'arcane', kind: 'heal', potency: 1.6, mana: 30, cooldown: 10, radius: 7, jumps: 0, price: 150, rank: 0 }),
  ward: spell({ id: 'ward', name: 'Arcane Ward', description: 'A shield for six seconds that throws back everyone near as it goes up.', element: 'arcane', kind: 'ward', potency: 1.7, mana: 25, cooldown: 14, radius: 0, jumps: 0, price: 300, rank: 1 }),
  // The second book: four to each element, each a show of its own (spells2.ts).
  phoenix: spell({ id: 'phoenix', name: 'Phoenix Dive', description: 'A bird of fire off your hand, through everyone in its road, and up in a blaze where it lands.', element: 'fire', kind: 'bolt', potency: 6.2, mana: 36, cooldown: 9, radius: 4, jumps: 0, price: 950, rank: 2 }),
  hellgate: spell({ id: 'hellgate', name: 'Hellgate', description: 'Six pillars of fire stand up in a ring, one after another, and then the gate itself opens up the middle.', element: 'fire', kind: 'blast', potency: 9.8, mana: 46, cooldown: 14, radius: 13, jumps: 0, price: 1700, rank: 3 }),
  dragonbreath: spell({ id: 'dragonbreath', name: "Dragon's Breath", description: 'A roaring cone of fire for as long as the breath lasts. It goes where you turn. Combo: hold the Hearthfire Grimoire. Use its special move, then tap the button that pops up.', element: 'fire', kind: 'bolt', potency: 7.5, mana: 40, cooldown: 10, radius: 0, jumps: 0, price: 1100, rank: 2 }),
  supernova: spell({ id: 'supernova', name: 'Supernova', description: 'A sun raised over your head. It swells, falls in on itself, and then takes the field with it.', element: 'fire', kind: 'nova', potency: 12, mana: 70, cooldown: 22, radius: 22, jumps: 0, price: 4200, rank: 4 }),
  glacierpath: spell({ id: 'glacierpath', name: 'Glacier Path', description: 'A road of ice spires out of the ground ahead of you, each taller than the last. Whoever stands on it is frozen there.', element: 'frost', kind: 'bolt', potency: 4.3, mana: 30, cooldown: 7, radius: 0, jumps: 0, price: 600, rank: 1 }),
  absolutezero: spell({ id: 'absolutezero', name: 'Absolute Zero', description: 'A wave of cold leaves everyone it passes standing in a block of ice. A breath later, every block breaks at once.', element: 'frost', kind: 'nova', potency: 13.5, mana: 64, cooldown: 20, radius: 20, jumps: 0, price: 4000, rank: 4 }),
  frozencoffin: spell({ id: 'frozencoffin', name: 'Frozen Coffin', description: 'Ice closes round one foe until they stand inside a crystal as tall as a house. Then it bursts.', element: 'frost', kind: 'blast', potency: 10.5, mana: 44, cooldown: 12, radius: 6, jumps: 0, price: 1300, rank: 2 }),
  winterspears: spell({ id: 'winterspears', name: "Winter's Armory", description: 'Eight spears of ice hang in the air behind you, then go one after another, each to its own mark.', element: 'frost', kind: 'volley', potency: 2.3, mana: 38, cooldown: 9, radius: 0, jumps: 8, price: 1200, rank: 2 }),
  judgment: spell({ id: 'judgment', name: 'Judgment Bolt', description: 'One bolt as wide as a tower, straight down. It leaps on from there to whoever stands near. Combo: carry Twin Thunderfangs too. Cast Twin Thunderfangs, then tap the button that pops up.', element: 'storm', kind: 'blast', potency: 9.7, mana: 48, cooldown: 13, radius: 10, jumps: 0, price: 1900, rank: 3, sky: true }),
  lightningstep: spell({ id: 'lightningstep', name: 'Lightning Step', description: 'You are a bolt of lightning from here to the far side of them, and everyone between is struck.', element: 'storm', kind: 'bolt', potency: 5.5, mana: 28, cooldown: 6, radius: 0, jumps: 0, price: 1000, rank: 2 }),
  tempestorb: spell({ id: 'tempestorb', name: 'Tempest Orb', description: 'A ball of lightning drifts across the field, lashing everyone it passes, and bursts where it stops.', element: 'storm', kind: 'bolt', potency: 9, mana: 40, cooldown: 11, radius: 8, jumps: 0, price: 1250, rank: 2 }),
  stormwrath: spell({ id: 'stormwrath', name: 'Wrath of the Storm', description: 'A thunderhead over the whole of a fight, and for three seconds bolt after bolt out of it, each on somebody.', element: 'storm', kind: 'blast', potency: 6.4, mana: 58, cooldown: 18, radius: 18, jumps: 0, price: 2600, rank: 3, sky: true }),
  singularity: spell({ id: 'singularity', name: 'Singularity', description: 'A point of nothing opens in the middle of them and draws everything in. Then it shuts, and it all comes back out at once. Combo: hold the Aether Cannon. Use its special move, then tap the button that pops up.', element: 'arcane', kind: 'blast', potency: 9.3, mana: 50, cooldown: 15, radius: 15, jumps: 0, price: 2100, rank: 3 }),
  prismray: spell({ id: 'prismray', name: 'Prism Ray', description: 'White light through a crystal: every colour there is, fanned across the field for a second and a half. It goes where you turn.', element: 'arcane', kind: 'bolt', potency: 9.5, mana: 46, cooldown: 12, radius: 0, jumps: 0, price: 2000, rank: 3 }),
  thousandblades: spell({ id: 'thousandblades', name: 'Thousand Blades', description: 'A wheel of light opens in the sky and blades as long as lances fall out of it. Then all of them go up at once.', element: 'arcane', kind: 'blast', potency: 8.1, mana: 52, cooldown: 15, radius: 12, jumps: 0, price: 2300, rank: 3, sky: true }),
  chronolock: spell({ id: 'chronolock', name: 'Chrono Lock', description: 'A clock face on the ground round you. Everyone on it stops for three seconds, and each tick costs them. Combo: carry Skyfang Drake too. Cast Skyfang Drake, then tap the button that pops up.', element: 'arcane', kind: 'nova', potency: 6.2, mana: 42, cooldown: 15, radius: 13, jumps: 0, price: 1500, rank: 2 }),
  earthenfangs: spell({ id: 'earthenfangs', name: 'Earthen Fangs', description: 'A stamp, and rock comes up out of the ground ahead of you in a spreading wedge, throwing whoever stood there.', element: 'earth', kind: 'bolt', potency: 4.4, mana: 30, cooldown: 7, radius: 0, jumps: 0, price: 650, rank: 1 }),
  titansthrow: spell({ id: 'titansthrow', name: "Titan's Throw", description: 'A boulder the size of a cart, torn out of the ground and thrown. It lands like a house falling. Combo: carry Gravemoon too. Cast Gravemoon, then tap the button that pops up.', element: 'earth', kind: 'blast', potency: 8.4, mana: 42, cooldown: 11, radius: 9, jumps: 0, price: 1400, rank: 2 }),
  worldshaker: spell({ id: 'worldshaker', name: 'Worldshaker', description: 'Three blows into the ground. Each time a ring of rock stands up further out and everyone is thrown off their feet. Combo: hold the War Drum. Use its special move, then tap the button that pops up.', element: 'earth', kind: 'nova', potency: 9.8, mana: 48, cooldown: 14, radius: 16, jumps: 0, price: 2200, rank: 3 }),
  bulwark: spell({ id: 'bulwark', name: 'Stone Bulwark', description: "Rock stands up all round you and throws back whoever was close. What's left of it turns blows for a while after.", element: 'earth', kind: 'ward', potency: 2.4, mana: 34, cooldown: 16, radius: 0, jumps: 0, price: 1100, rank: 2 }),
  vacuumblades: spell({ id: 'vacuumblades', name: 'Vacuum Blades', description: 'Three cuts of the hand, five blades of wind. They go through whatever they meet and keep going.', element: 'wind', kind: 'bolt', potency: 4.2, mana: 26, cooldown: 5, radius: 0, jumps: 0, price: 550, rank: 1 }),
  cyclone: spell({ id: 'cyclone', name: 'Cyclone', description: 'A whirlwind that drags them in, takes them off the ground, turns them over and over, and throws them out. Combo: carry Pyre Beast too. Cast Pyre Beast, then tap the button that pops up.', element: 'wind', kind: 'blast', potency: 8.2, mana: 44, cooldown: 12, radius: 10, jumps: 0, price: 1350, rank: 2 }),
  downburst: spell({ id: 'downburst', name: 'Downburst', description: 'The sky comes down: a column of air as wide as a courtyard, straight onto them. They stay where it put them.', element: 'wind', kind: 'blast', potency: 8, mana: 40, cooldown: 11, radius: 13, jumps: 0, price: 1500, rank: 2, sky: true }),
  eyeofstorm: spell({ id: 'eyeofstorm', name: 'Eye of the Storm', description: 'A wall of wind goes round you, wider and wider, with blades riding it. You walk in the still middle. Combo: hold the Gale Fans. Use its special move, then tap the button that pops up.', element: 'wind', kind: 'nova', potency: 9.8, mana: 46, cooldown: 14, radius: 15, jumps: 0, price: 2000, rank: 3 }),
  graspingdark: spell({ id: 'graspingdark', name: 'Grasping Dark', description: 'Chains come up out of the ground and take hold of each of them. While they hold, they drink, and it comes to you.', element: 'shadow', kind: 'blast', potency: 8.6, mana: 40, cooldown: 12, radius: 9, jumps: 0, price: 1300, rank: 2 }),
  nightpiercer: spell({ id: 'nightpiercer', name: 'Nightpiercer', description: 'A lance of darkness through everything in front of you. The air stays torn behind it, then the tear lets go.', element: 'shadow', kind: 'bolt', potency: 5.1, mana: 36, cooldown: 8, radius: 0, jumps: 0, price: 1150, rank: 2 }),
  eclipse: spell({ id: 'eclipse', name: 'Eclipse', description: 'A black sun over the field. Everything under it burns, and when it has burnt long enough the sun comes down. Combo: carry Genesis too. Cast Genesis, then tap the button that pops up.', element: 'shadow', kind: 'blast', potency: 13.5, mana: 72, cooldown: 24, radius: 20, jumps: 0, price: 4400, rank: 4, sky: true }),
  nestofnight: spell({ id: 'nestofnight', name: 'Nest of Night', description: 'The ground cracks black all round you, and eight snakes as tall as houses come up out of it. They bite whoever’s nearest, again and again, and then all at once. Combo: carry Black Pyre too. Cast Black Pyre, then tap the button that pops up. The Puppet Strings’ special move works too.', element: 'shadow', kind: 'nova', potency: 6.5, mana: 52, cooldown: 15, radius: 17, jumps: 0, price: 2600, rank: 3 }),
  // (See world/shade.ts for how it goes, and world/spells12.ts.)
  shadowtravel: spell({ id: 'shadowtravel', name: 'Shadow Travel', description: 'You sink into your own shadow, and nothing can hurt you there. Every second you stay under makes your next shadow spell 20% stronger, up to 5 seconds. Come up whenever you like: press it again, cast something else, attack or jump.', element: 'shadow', kind: 'shade', potency: 0, mana: 34, cooldown: 32, radius: 0, jumps: 0, sinks: 5, price: 2200, rank: 2 }),
  reaperstoll: spell({ id: 'reaperstoll', name: "Reaper's Toll", description: 'A scythe as tall as a tower stands up out of the dark and is swung through the whole of them at once. Combo: carry Rend Reality too. Cast Rend Reality, then tap the button that pops up.', element: 'shadow', kind: 'blast', potency: 9, mana: 44, cooldown: 12, radius: 10, jumps: 0, price: 2100, rank: 3 }),
  dawnlances: spell({ id: 'dawnlances', name: 'Lances of Dawn', description: 'Six spears of light fall in a ring round them and cage them in light. Then the whole ring goes up in one pillar.', element: 'light', kind: 'blast', potency: 12, mana: 48, cooldown: 13, radius: 11, jumps: 0, price: 2200, rank: 3 }),
  sanctuary: spell({ id: 'sanctuary', name: 'Sanctuary', description: 'A circle of morning where you stand. Inside it you and yours are mended with every pulse, and theirs are burnt.', element: 'light', kind: 'heal', potency: 2.3, mana: 44, cooldown: 13, radius: 9, jumps: 0, price: 1200, rank: 2 }),
  starfall: spell({ id: 'starfall', name: 'Starfall', description: 'Night over one field, and the stars come down out of it one after another, and stay where they land. The last is the largest. Combo: carry Whiteout too. Cast Whiteout, then tap the button that pops up.', element: 'light', kind: 'blast', potency: 7.6, mana: 60, cooldown: 18, radius: 19, jumps: 0, price: 3800, rank: 4, sky: true }),
  halo: spell({ id: 'halo', name: 'Halo of Judgment', description: 'A ring of light drops from over your head and goes out across the field. Everyone it passes is blinded, and a shaft comes down on each.', element: 'light', kind: 'nova', potency: 9.8, mana: 46, cooldown: 14, radius: 18, jumps: 0, price: 2400, rank: 3 }),
  // The third book (spells3.ts).
  riftrend: spell({ id: 'riftrend', name: 'Rend Reality', description: 'You cut the sky. Giant hands come through and heave the world open, and everyone you\'ve caught is dragged under a black sun, where their souls are torn out of them. Then the hands rip that world in two and drop them back out of it. With the Demon Sword in hand the blade takes the souls instead: they fill it, and each one is three swings that hurl a slice through everything, for as long as there are souls in it. Combo: carry Reaper’s Toll too. Cast this, then tap the button that pops up. Or carry Hundredfold Palms, and cast that first.', element: 'shadow', kind: 'blast', potency: 14.5, mana: 66, cooldown: 20, radius: 15, jumps: 0, price: 4300, rank: 4 }),
  genesis: spell({ id: 'genesis', name: 'Genesis', description: 'One spark in the dark, and then the whole sky. You turn a galaxy, wind it to a star, and throw it: they go round it among its worlds till it dies, and comes down as golden rain. Combo: carry Eclipse too. Cast this, then tap the button that pops up. Or carry Gravemoon, and cast that first.', element: 'light', kind: 'blast', potency: 16.5, mana: 72, cooldown: 24, radius: 18, jumps: 0, price: 4600, rank: 4, sky: true }),
  galecrescent: spell({ id: 'galecrescent', name: 'Crescent Gale', description: 'One clean cut of wind that wraps round its mark, and round again.', element: 'wind', kind: 'blast', potency: 4.2, mana: 20, cooldown: 4, radius: 4.5, jumps: 0, price: 450, rank: 1 }),
  pyrebeast: spell({ id: 'pyrebeast', name: 'Pyre Beast', description: 'You whistle, and a phoenix comes down out of the evening. You ride it up over the clouds and send it. It goes into the ground at your foes’ feet, and comes up again as big as the sky. Combo: carry Cyclone too. Cast this, then tap the button that pops up.', element: 'fire', kind: 'blast', potency: 14, mana: 74, cooldown: 26, radius: 18, jumps: 0, price: 4800, rank: 4 }),
  skyspiral: spell({ id: 'skyspiral', name: 'Skyfall Spiral', description: 'A cloak of wind, a drill that carries them across the land, and a sphere of wind that throws them so high the land curves away.', element: 'wind', kind: 'blast', potency: 14.5, mana: 66, cooldown: 22, radius: 16, jumps: 0, price: 4200, rank: 4, archived: true }),
  thunderfang: spell({ id: 'thunderfang', name: 'Twin Thunderfangs', description: 'Lightning in both hands: the first carries them off through the dark, striking back and forth; the second is hurled through the web it leaves, and one great bolt brings it all down. Combo: carry Judgment Bolt too. Cast this, then tap the button that pops up.', element: 'storm', kind: 'blast', potency: 8.6, mana: 42, cooldown: 12, radius: 11, jumps: 0, price: 2200, rank: 3 }),
  hundredpalms: spell({ id: 'hundredpalms', name: 'Hundredfold Palms', description: 'Four palms, eight, sixteen, thirty-two, on their feet and off them; then the last goes clean through and throws them the length of the field. Combo: carry Rend Reality too. Cast this, then tap the button that pops up.', element: 'arcane', kind: 'blast', potency: 7.9, mana: 38, cooldown: 11, radius: 8, jumps: 0, price: 1900, rank: 2 }),
  tidewyrm: spell({ id: 'tidewyrm', name: 'Tidewyrm', description: 'One drop falls from your finger, and the sea comes in over the whole field. A wyrm comes up under your foes, throws them into the sky in a ball of water, and dives down through them. Combo: carry Skyfang Drake or Whiteout too. Cast this, then tap the button that pops up.', element: 'frost', kind: 'blast', potency: 14.5, mana: 64, cooldown: 22, radius: 15, jumps: 0, price: 4200, rank: 4 }),
  blackpyre: spell({ id: 'blackpyre', name: 'Black Pyre', description: 'You throw a small black flame at the sky, and the sky burns away like paper. A black sun comes out of the hole and drags your foes up into its ring. You crush it to a drop, and where the drop lands, everything burns. Combo: carry Nest of Night too. Cast this, then tap the button that pops up.', element: 'shadow', kind: 'blast', potency: 16.5, mana: 68, cooldown: 24, radius: 14, jumps: 0, price: 4400, rank: 4 }),
  rampart: spell({ id: 'rampart', name: 'Stone Rampart', description: "A wall of standing stones between you and them. It stops them and what they shoot, and nothing of yours, till they break through it. When its time is up it breaks loose and ploughs out over whoever's behind it.", element: 'earth', kind: 'raise', potency: 4.5, mana: 34, cooldown: 18, radius: 0, jumps: 0, price: 1400, rank: 2 }),
  dawnsentinel: spell({ id: 'dawnsentinel', name: 'Dawn Sentinel', description: 'A knight of light comes down on a shaft of morning and fights at your side for twenty seconds. Every few seconds the light goes out of it: they burn, and you are mended.', element: 'light', kind: 'raise', potency: 7, mana: 58, cooldown: 32, radius: 0, jumps: 0, price: 2800, rank: 3 }),
  latticeward: spell({ id: 'latticeward', name: 'Lattice Ward', description: "Hexagons of light. Tap, and for six seconds a plate of them snaps in wherever a blow comes from, behind you too. Hold, and they close into a ball round you and whoever's near, for as long as your mana lasts. Cast it just as a blow lands and the pieces fly back at whoever threw it.", element: 'arcane', kind: 'ward', potency: 1, mana: 30, cooldown: 12, radius: 0, jumps: 0, price: 1800, rank: 2 }),
  scalesoftruth: spell({ id: 'scalesoftruth', name: 'Scales of Truth', description: 'A blindfolded judge falls out of the sky, shut up in its own wings, and hangs over the fight with a pan of its scales from either hand. For twelve seconds the harm you do goes into one, and the harm that’s done to you into the other, and it leans to the heavier. Do more, and its sword falls on them, harder the further ahead you are. Take more, and it falls on you. It has never been known to kill whoever called it.', element: 'light', kind: 'raise', potency: 22, mana: 70, cooldown: 40, radius: 0, jumps: 0, price: 4800, rank: 4 }),
  locustswarm: spell({ id: 'locustswarm', name: 'Locust Swarm', description: 'Locusts by the thousand come up out of the earth behind you and break over your enemies. They don’t do any harm. But for nine seconds everyone they settle on forgets about you and staggers about trying to swat them away. Whoever’s after you gets them first, and when one falls, his locusts move on to the next.', element: 'earth', kind: 'raise', potency: 0, mana: 44, cooldown: 26, radius: 0, jumps: 0, price: 2400, rank: 2 }),
  grudgestar: spell({ id: 'grudgestar', name: 'Grudgestar', description: 'A black star of storm goes round you and takes every blow that was meant for you, and grows by it. The bigger it is, the more of them its lightning reaches, until it’s dragging them in and tearing up the ground. It drinks mana by its size, and none comes back while it’s up. When you can’t feed it any more, it goes off. Tap again to let it go sooner.', element: 'storm', kind: 'raise', potency: 5, mana: 34, cooldown: 24, radius: 0, jumps: 0, price: 4000, rank: 3 }),
  gravemoon: spell({ id: 'gravemoon', name: 'Gravemoon', description: 'Rocks pull together into a moon of stone around them; it burns as it falls, and you leap and split it with lightning. Combo: carry Genesis or Titan’s Throw too. Cast this, then tap the button that pops up.', element: 'earth', kind: 'blast', potency: 19, mana: 76, cooldown: 28, radius: 16, jumps: 0, price: 4800, rank: 4 }),
  stormdrake: spell({ id: 'stormdrake', name: 'Skyfang Drake', description: 'A bolt caught in the hand and driven into the ground runs to each of them and chains them where they stand; a ball of storm gathers overhead, and its lightning becomes two drakes that dive. Whoever’s still standing after that can’t move for a few seconds. Combo: carry Chrono Lock too. Cast this, then tap the button that pops up. Or carry Tidewyrm, and cast that first.', element: 'storm', kind: 'blast', potency: 18, mana: 72, cooldown: 26, radius: 16, jumps: 0, price: 4600, rank: 4 }),
  abyssorbs: spell({ id: 'abyssorbs', name: 'Abyss Orbs', description: 'Black orbs strike, a ridge of black rock runs at them, and lightning from your staff closes on one point and cracks the ground open.', element: 'storm', kind: 'blast', potency: 11, mana: 52, cooldown: 16, radius: 10, jumps: 0, price: 3200, rank: 3, archived: true }),
  heavenbreak: spell({ id: 'heavenbreak', name: 'Heavenbreak', description: 'You draw one finger across the air, and the sky is cut in two. It was only ever glass. It comes down on your foes in pieces, and the red moon comes down last, in two halves. With the Demon Sword in hand it doesn’t end there, and the blade is fed on everyone caught. Combo: carry Stillwind too. Cast Stillwind, then tap the button that pops up.', element: 'shadow', kind: 'blast', potency: 18, mana: 80, cooldown: 26, radius: 18, jumps: 0, price: 5000, rank: 4, sky: true }),
  whiteout: spell({ id: 'whiteout', name: 'Whiteout', description: 'Snow comes down over the whole field, and lies. Then something gets up out of it. A few foes in the snow get a snowman; more, a wolf; more again, a yeti. Bring a crowd, and it is the oldest winter there is. Catch a boss in it, and Krampus comes for them. Combo: carry Starfall too. Cast this, then tap the button that pops up. Or carry Tidewyrm, and cast that first.', element: 'frost', kind: 'blast', potency: 7.2, mana: 66, cooldown: 24, radius: 24, jumps: 0, price: 4600, rank: 4 }),
  stillwind: spell({ id: 'stillwind', name: 'Stillwind', description: 'You breathe in, and there’s no wind left. You cut every one of them on your way past, and nothing happens. Then you breathe out, and it all lands at once: up they go, and the sky’s cut open over them. Combo: carry Heavenbreak too. Cast this, then tap the button that pops up.', element: 'wind', kind: 'blast', potency: 16, mana: 68, cooldown: 24, radius: 17, jumps: 0, price: 4600, rank: 4 }),
  // Emeric Lorne's own school, which he never taught to anybody (its eight are in world/spells6.ts).
  blooddraw: spell({ id: 'blooddraw', name: 'Blood Draw', description: 'Open your hand and see which kind of blood comes up. Each of the eight is a different spell, they come up as often as they do in people, and the rarer it is the worse it is for them. It costs a little of yours.', element: 'shadow', kind: 'blast', potency: 1, mana: 0, blood: 0.07, cooldown: 13, radius: 0, jumps: 0, price: 0, rank: 4, secret: true }),
  // (Nobody teaches it or sells it: the scroll's won on the King's Stair, and nowhere else.)
  longwaydown: spell({ id: 'longwaydown', name: 'The Long Way Down', description: 'You put your foot on a step that isn’t there, and then it is. Everybody the King was ever scared of is waiting on the way up, and you’re waiting at the top. It’s a long way down.', element: 'earth', kind: 'blast', potency: 19.5, mana: 86, cooldown: 30, radius: 18, jumps: 0, price: 0, rank: 4, secret: true }),
  subjugate: spell({ id: 'subjugate', name: 'Subjugate', description: 'You look at them the way the King used to, and you don’t lift a finger. Anybody much weaker than you drops where they stand, out cold. Anybody closer to your strength goes down on one knee. And if somebody’s still standing after that, they’re a match for you.', element: 'arcane', kind: 'nova', potency: 0, mana: 80, cooldown: 45, radius: 42, jumps: 0, price: 0, rank: 4, secret: true }),
  // (No harm in any of them: they save you the walk. See world/gather.ts.)
  mercenary: spell({ id: 'mercenary', name: 'Mercenary', description: 'You were paid to be here, and you mean to be paid again. Any gold lying about gets up and comes to you.', element: 'earth', kind: 'gather', potency: 0, mana: 8, cooldown: 20, radius: 0, jumps: 0, gathers: { of: ['gold'], reach: 26, sec: 12 }, price: 80, rank: 0 }),
  medic: spell({ id: 'medic', name: 'Medic', description: 'Any health the fallen leave behind comes to you, if you’re hurt. If you’re not, it stays where it is until you are.', element: 'light', kind: 'gather', potency: 0, mana: 12, cooldown: 20, radius: 0, jumps: 0, gathers: { of: ['health'], reach: 26, sec: 12 }, price: 100, rank: 0 }),
  dowser: spell({ id: 'dowser', name: 'Dowser', description: 'Some people can find water with a stick. You can find mana. Whatever’s lying about comes to you when you’re running short.', element: 'frost', kind: 'gather', potency: 0, mana: 5, cooldown: 20, radius: 0, jumps: 0, gathers: { of: ['mana'], reach: 26, sec: 12 }, price: 100, rank: 0 }),
  quartermaster: spell({ id: 'quartermaster', name: 'Quartermaster', description: 'Nothing gets left on the field. Gold, health and mana all come to you, and if somebody’s dropped a spell scroll, that comes from wherever it fell.', element: 'wind', kind: 'gather', potency: 0, mana: 16, cooldown: 22, radius: 0, jumps: 0, gathers: { of: ['gold', 'health', 'mana', 'scroll'], reach: 32, sec: 12 }, price: 450, rank: 1 }),
  // (See world/spells13.ts.)
  quicksand: spell({ id: 'quicksand', name: 'Quicksand', description: 'The ground under them turns to sand, and the sand turns round and round and takes them down. Soldiers sink to the chest and can’t fight, and big enemies sink to the knee and slow down. Then it goes back to stone with them still in it, and throws them out.', element: 'earth', kind: 'blast', potency: 9.4, mana: 48, cooldown: 15, radius: 9, jumps: 0, price: 2300, rank: 3 }),
  // (See world/wings.ts for the flying, and world/spells11.ts.)
  windborne: spell({ id: 'windborne', name: 'Windborne', description: 'The wind lends you a pair of wings and throws you into the air on them. Look up or down to climb or dive, hold jump to go higher, and tap it to drop. When they start to thin out, find somewhere to land.', element: 'wind', kind: 'wings', potency: 0, mana: 44, cooldown: 80, radius: 0, jumps: 0, flies: 45, price: 2000, rank: 2 }),
  // (See world/slip.ts.)
  slipstream: spell({ id: 'slipstream', name: 'Slipstream', description: 'For a while the wind moves you before you know you need to. Whatever’s thrown at you, you’ve just stepped out of the way of it, and you can fight on while it does. Even a boss’s greatest spell goes by you.', element: 'wind', kind: 'slip', potency: 0, mana: 38, cooldown: 32, radius: 0, jumps: 0, slips: 7, price: 2600, rank: 3 }),
};
/** What it brings you, in words. */
const gathered = (s: SpellDef) => (s.gathers!.of.length > 1 ? 'gold, health, mana and scrolls' : s.gathers!.of[0]);
/** What a spell does and what it costs, in a few words, for a mage of this much power. */
export function spellWords(s: SpellDef, power: number): { school: string; what: string; cost: string } {
  const amount = Math.round(s.potency * power);
  const what = s.id === 'blooddraw' ? 'one of eight spells' : s.flies ? `wings to fly on, for ${s.flies} seconds` : s.sinks ? `nothing can hurt you, and your next shadow spell gets 20% stronger every second, for ${s.sinks} seconds` : s.slips ? `nothing can hit you, for ${s.slips} seconds` : s.gathers ? `brings you ${gathered(s)} from ${s.gathers.reach} m around, for ${s.gathers.sec} seconds` : s.kind === 'heal' ? `heals ${amount}` : s.id === 'latticeward' ? `each plate takes ${amount}` : s.kind === 'ward' ? `absorbs ${amount}` : s.id === 'subjugate' ? 'no damage, but anybody much weaker than you is out cold' : s.id === 'locustswarm' ? 'no damage, up to 18 foes distracted for 9 seconds' : s.id === 'scalesoftruth' ? `strikes for ${amount} to ${Math.round((amount * 64) / 22)}, or takes up to 40% of your health` : s.id === 'grudgestar' ? `takes your blows, bursts for ${amount} to ${Math.round(amount * 13.5)}` : s.id === 'rampart' ? `seven stones, ${Math.round(amount * 0.8)} each` : s.kind === 'raise' ? `${Math.round(amount * 5)} health, ${Math.round(amount * 0.3)} a blow` : `${amount} damage`;
  return { school: s.id === 'blooddraw' ? 'blood (shadow)' : s.element, what, cost: s.blood ? `${Math.round(s.blood * 100)}% of your health` : s.id === 'grudgestar' ? `${s.mana} mana, then more as it grows` : `${s.mana} mana` };
}

export const STAFFS: Record<StaffId, StaffDef> = {
  wand: { id: 'wand', name: 'Apprentice Wand', description: 'Standard issue. Everyone starts somewhere.', kind: 'staff', element: 'arcane', power: 0, hit: 1.15, rate: 0.45, price: 0, rank: 0, special: 'beginnersluck' },
  oakstaff: { id: 'oakstaff', name: 'Oak Battle-Staff', description: 'Sturdy and reliable, with more punch.', kind: 'staff', element: 'arcane', power: 5, hit: 1.07, rate: 0.42, price: 200, rank: 0, special: 'elderwood' },
  emberrod: { id: 'emberrod', name: 'Ember Rod', description: 'Spits fire quickly.', kind: 'staff', element: 'fire', power: 12, hit: 0.88, rate: 0.34, price: 600, rank: 1 },
  stormcaller: { id: 'stormcaller', name: 'Stormcaller', description: 'Crackles with barely held lightning.', kind: 'staff', element: 'storm', power: 22, hit: 0.92, rate: 0.36, price: 1600, rank: 2, from: 'found' },
  archstaff: { id: 'archstaff', name: "Archmage's Staff", description: 'The mark of a legend.', kind: 'staff', element: 'frost', power: 42, hit: 0.77, rate: 0.3, price: 4200, rank: 4, from: 'quest' },
  stoneheart: { id: 'stoneheart', name: 'Stoneheart Staff', description: 'A staff of living rock with a coal burning in its head. Its special move wakes a titan out of the earth.', kind: 'staff', element: 'earth', power: 32, hit: 0.92, rate: 0.36, price: 3000, rank: 3, from: 'quest', special: 'colossus' },
  // Grimoires float at your side and throw their pages, which seek out foes on their own; every fourth cast tears loose
  // a storm of them.
  wornbook: { id: 'wornbook', name: 'Worn Grimoire', description: "Somebody's first spellbook: the margins are full of corrections.", kind: 'grimoire', element: 'arcane', power: 3, hit: 0.93, rate: 0.46, price: 150, rank: 0, color: '#7a4e2c', trim: '#d6a35c' },
  hearthbook: { id: 'hearthbook', name: 'Hearthfire Grimoire', description: 'Its pages are warm, and smell faintly of woodsmoke. Combo: carry Dragon’s Breath too. Use your special move, then tap the button that pops up.', kind: 'grimoire', element: 'fire', power: 12, hit: 0.83, rate: 0.42, price: 700, rank: 1, color: '#a63a24', trim: '#ffcf33', special: 'blazetale' },
  runecodex: { id: 'runecodex', name: 'Runebound Codex', description: "Bound in iron runes, to keep what's written in it from getting out.", kind: 'grimoire', element: 'storm', power: 22, hit: 0.8, rate: 0.4, price: 1500, rank: 2, from: 'found', color: '#2f4a7a', trim: '#ffe14d', special: 'wordunbound' },
  moonbook: { id: 'moonbook', name: 'Moonlit Grimoire', description: 'Its ink shines silver, and can only be read by moonlight. Combo: carry Blizzard too. Use your special move, then tap the button that pops up.', kind: 'grimoire', element: 'frost', power: 32, hit: 0.79, rate: 0.38, price: 2800, rank: 3, from: 'found', color: '#3d5a80', trim: '#cfe8ff', special: 'moonread' },
  abyssbook: { id: 'abyssbook', name: 'Abyssal Grimoire', description: "Written by no one. It turns its own pages, and they're never the same twice.", kind: 'grimoire', element: 'shadow', power: 42, hit: 0.73, rate: 0.34, price: 4800, rank: 4, from: 'quest', color: '#2b2140', trim: '#b388ff', special: 'unwritten' },
  // A blade of pure mana: it hums, it cuts through anything, and it turns missiles back on whoever threw them. It drinks
  // your mana while it's lit, and gutters out when you run dry.
  manasword: { id: 'manasword', name: 'Mana Sword', description: 'A blade of living mana. Deflects missiles; burns mana while lit.', kind: 'sword', element: 'arcane', power: 12, hit: 0.73, rate: 0.36, price: 1200, rank: 1, color: '#4fd8ff' },
  // A demon's sword: a black blade in a crimson glow, and wings of red crystal at your back while it's lit. Its special
  // move is its own (Blood Eclipse, in eclipse.ts).
  demonblade: { id: 'demonblade', name: 'Demon Sword', description: 'A black blade in a crimson glow; wings of red crystal open at your back. Jump twice and you fly: look up or down to climb or dive, hold jump to climb straight up, and tap jump to drop. Strike from the air and you swoop. But it’s always hungry: the wings burn the souls in it, and with none left they take your health. Land blows, light or heavy, to feed it. Its special move puts out the sun, drinks it down, and brings it back as a sword.', kind: 'sword', element: 'shadow', power: 32, hit: 0.73, rate: 0.36, price: 2600, rank: 3, from: 'quest', color: '#ff2438', special: 'bloodeclipse' },
  // Emeric Lorne's (see king.ts), and then yours. It's steel: it wants no mana to stay lit.
  ninecrown: { id: 'ninecrown', name: 'Sword of Nine Kings', description: 'Nine names are cut into the blade, all in the same handwriting, because they were all the same man. It never runs out of mana. Its special move calls up the nine of them, one at a time.', kind: 'sword', element: 'arcane', power: 50, hit: 0.73, rate: 0.36, price: 6000, rank: 4, from: 'won', color: '#ffd98a', trim: '#2546b8', special: 'ninekings' },
  // The arms: thirteen ways to fight that aren't a staff. Each has its own combo (ARMS in sim.ts) and its own special move.
  titanfists: { id: 'titanfists', name: 'Titan Gauntlets', description: 'Stone fists wreathed in flame. Fast, close and relentless: the fourth blow is a kick that sends them flying.', kind: 'gauntlets', element: 'fire', power: 12, hit: 0.76, rate: 0.24, price: 800, rank: 1, from: 'quest' },
  twinfangs: { id: 'twinfangs', name: 'Twin Fangs', description: 'Two knives of black ice. Quick cuts, and the third puts you behind your mark.', kind: 'daggers', element: 'frost', power: 12, hit: 0.69, rate: 0.22, price: 700, rank: 1 },
  galefans: { id: 'galefans', name: 'Gale Fans', description: 'Each sweep throws a blade of wind through a whole line; the third raises a whirlwind. Combo: carry Eye of the Storm too. Use your special move, then tap the button that pops up.', kind: 'fans', element: 'wind', power: 12, hit: 1.3, rate: 0.36, price: 900, rank: 1, from: 'quest', color: '#e9fff6', trim: '#2fa37c' },
  spiritchains: { id: 'spiritchains', name: 'Spirit Chains', description: 'Chains of light out of your sleeves. They lash from a long way off, and the third drags everyone it catches to your feet.', kind: 'chains', element: 'arcane', power: 12, hit: 1.15, rate: 0.4, price: 900, rank: 1, color: '#ffd966' },
  dawnbow: { id: 'dawnbow', name: 'Dawnstring Bow', description: 'Looses arrows of light, fast and far. Every third splits into five.', kind: 'bow', element: 'light', power: 12, hit: 0.66, rate: 0.4, price: 1000, rank: 1 },
  sealtags: { id: 'sealtags', name: 'Sealing Tags', description: 'Paper seals that stick where they land, then burst. The third throw is a whole fan of them.', kind: 'talismans', element: 'shadow', power: 22, hit: 0.6, rate: 0.42, price: 1200, rank: 2, from: 'found', color: '#f3ead2', trim: '#c44dff' },
  skypiercer: { id: 'skypiercer', name: 'Skypiercer', description: 'A lance that thrusts through a whole rank at a time, and sweeps wide on the third.', kind: 'spear', element: 'storm', power: 22, hit: 1.1, rate: 0.4, price: 1400, rank: 2, from: 'quest' },
  reaper: { id: 'reaper', name: 'Gravewind Scythe', description: "A reaper's blade. Wide, slow arcs, and a crescent of shadow thrown off the last.", kind: 'scythe', element: 'shadow', power: 22, hit: 0.95, rate: 0.5, price: 1800, rank: 2, from: 'found' },
  worldbreaker: { id: 'worldbreaker', name: 'Worldbreaker', description: 'A hammer too heavy to swing twice quickly. The ground breaks where it lands, and everyone near with it.', kind: 'hammer', element: 'earth', power: 22, hit: 1.65, rate: 0.7, price: 2000, rank: 2, from: 'found' },
  aethercannon: { id: 'aethercannon', name: 'Aether Cannon', description: 'A cannon carried on the shoulder. Slow, heavy shells of raw mana that burst among them. Combo: carry Singularity too. Use your special move, then tap the button that pops up.', kind: 'cannon', element: 'arcane', power: 32, hit: 2.1, rate: 0.8, price: 2400, rank: 3, from: 'found', color: '#3a4a6a', trim: '#ffe27a' },
  wardrum: { id: 'wardrum', name: 'War Drum', description: 'Slung at the waist, and felt before it is heard. Every beat goes out through the ground, and your soldiers near you hit harder and faster while it lasts. Combo: carry Worldshaker too. Use your special move, then tap the button that pops up.', kind: 'drum', element: 'earth', power: 22, hit: 1.05, rate: 0.42, price: 1500, rank: 2, from: 'found', color: '#8e2b1f', trim: '#e8b64a' },
  dawnmirror: { id: 'dawnmirror', name: 'Dawnglass Mirror', description: 'A round shield polished till it kept the sunrise. Hold the heavy attack to stand behind it: whatever strikes it goes in, and all of it comes back out when you let go.', kind: 'mirror', element: 'light', power: 22, hit: 0.95, rate: 0.36, price: 1700, rank: 2, from: 'quest', color: '#cfeaff', trim: '#e8b64a' },
  heartstrings: { id: 'heartstrings', name: 'Puppet Strings', description: 'Ten threads nobody else can see. They cut, and they drag; and the heavy attack ties them to a foe, who fights for you until they snap. Combo: carry Nest of Night too. Use your special move, then tap the button that pops up.', kind: 'strings', element: 'shadow', power: 32, hit: 1.05, rate: 0.38, price: 2200, rank: 3, from: 'found', color: '#6e4326', trim: '#ff5d8f' },
  // One of the four given to the nations' rulers (see STORY.md), and the only one that was never fed. (Its blows: world/axeblows.ts.)
  winterkeep: { id: 'winterkeep', name: 'Winterkeep', description: 'A great axe of black ice. Somebody gave it to the Clans, and they’re the only people who ever said no. Whoever it fells stays standing, frozen. Bring it down hard, and they all break at once.', kind: 'axe', element: 'frost', power: 36, hit: 1.45, rate: 0.62, price: 0, rank: 3, from: 'quest', color: '#bdf0ff', trim: '#7b1f2b' },
  // Another of the four, and the only one that was still at work. (Its blows: world/flailblows.ts.)
  holdfast: { id: 'holdfast', name: 'Holdfast', description: 'An iron flail that never lets go of anything. Everybody it fells leaves a sword and a helmet stuck to the ball, so all through a fight it gets bigger, hits harder and reaches further. Hold the heavy attack to throw it: whoever’s in the way comes back with it.', kind: 'flail', element: 'earth', power: 36, hit: 1.4, rate: 0.6, price: 0, rank: 3, from: 'quest', color: '#ff9a3c', trim: '#7d1f1a' },
  // The last of the four: they sawed it up between them. (Its blows: world/ringblows.ts.)
  commonwood: { id: 'commonwood', name: 'Commonwood', description: 'A throwing ring cut from the heart of a giant tree. It goes from one enemy to the next and comes back to your hand, and it ties everyone it touches together with roots. Hurt one of them, and the others feel it too.', kind: 'ring', element: 'earth', power: 36, hit: 1.05, rate: 0.66, price: 0, rank: 3, from: 'quest', color: '#9dea4e', trim: '#3fae5a' },
  // Off the King's Stair (see climb.ts), and got no other way. What each does besides is in stairblows.ts.
  tenthstep: { id: 'tenthstep', name: 'Tenth Step', description: 'A glaive with ten steps cut up the back of its blade, and an echo caught in it. Each blow that lands lights a step and hits harder, and on the tenth an echo of you strikes too.', kind: 'spear', element: 'light', power: 46, hit: 0.83, rate: 0.38, price: 0, rank: 4, from: 'stair', color: '#a9d2ff', trim: '#e6b84a', special: 'mindthestep' },
  longshadow: { id: 'longshadow', name: 'Long Shadow', description: 'By the end the King was scared of his own shadow. This is what it was holding. Whatever you cut, your shadow cuts too, a moment later and twice as far away.', kind: 'scythe', element: 'shadow', power: 54, hit: 0.68, rate: 0.46, price: 0, rank: 4, from: 'stair', color: '#ff9a3c', trim: '#c08a3e', special: 'afraidofthedark' },
};

export { HAIR, HAIR_COLORS, HAIRED, HATS, OUTFITS } from './outfits';
export { HUNTS } from './quests';

export const NATIONS: Record<NationId, NationDef> = {
  aurelia: { id: 'aurelia', name: 'Kingdom of Aurelia', color: '#3f7fe0', motto: 'By sun and shield.' },
  drakmoor: { id: 'drakmoor', name: 'Kingdom of Drakmoor', color: '#d8433a', motto: 'Iron remembers.' },
  verdane: { id: 'verdane', name: 'Verdane League', color: '#3fae5a', motto: 'Many roots, one tree.' },
  frostmark: { id: 'frostmark', name: 'Frostmark Clans', color: '#8fd6e8', motto: 'Winter keeps its own.' },
};

export const UNITS: Record<UnitKind, UnitDef> = {
  soldier: { kind: 'soldier', name: 'Soldier', hp: 3.2, damage: 0.37, harm: 0.075, guard: 1, speed: 5, range: 1.9, rate: 1.3, ranged: false, scale: 1, bounty: 4 },
  archer: { kind: 'archer', name: 'Archer', hp: 2.1, damage: 0.34, harm: 0.068, guard: 0.8, speed: 4.6, range: 22, rate: 2.2, ranged: true, scale: 0.95, bounty: 5 },
  brute: { kind: 'brute', name: 'Champion', hp: 9.4, damage: 0.74, harm: 0.15, guard: 1.25, speed: 3.8, range: 2.4, rate: 1.9, ranged: false, scale: 1.35, bounty: 14 },
  fiend: { kind: 'fiend', name: 'Skeleton', hp: 2.2, damage: 0.3, harm: 0.062, guard: 0.9, speed: 5.6, range: 1.8, rate: 1.2, ranged: false, scale: 0.85, bounty: 4 },
  spitter: { kind: 'spitter', name: 'Bone Mage', hp: 1.8, damage: 0.34, harm: 0.068, guard: 0.7, speed: 4, range: 18, rate: 2.4, ranged: true, scale: 0.9, bounty: 5 },
  mage: { kind: 'mage', name: 'War Mage', hp: 2, damage: 0.3, harm: 0.062, guard: 0.7, speed: 4.2, range: 18, rate: 2.4, ranged: true, scale: 1, bounty: 10 },
  boss: { kind: 'boss', name: 'Bone Warlord', hp: 52, damage: 1.1, harm: 0.22, guard: 1.1, speed: 3.6, range: 3.4, rate: 2.2, ranged: false, scale: 2.4, bounty: 80 },
};

const c = (x: ContractDef) => x;
/** The way up: each opens once you've won the one before it and hold its rank (see contractLock). What each is worth in
    renown brings you to the rank for the next, so nobody has to take the same one twice. How hard each is was set with a
    mage as they'd be by then, played carelessly: the first two are to be got through by anybody. */
export const CONTRACTS: ContractDef[] = [
  c({ id: 'bog', name: 'Marsh Road Bones', description: 'The dead are walking the old marsh road again, and the Verdane League will pay you to put them back down. You’ll have a few soldiers with you.', kind: 'raid', tier: 1, rank: 0, employer: 'verdane', biome: 'plains', allies: 3, enemies: 6, reserves: 3, level: 1, pay: 100, renown: 50, xp: 70 }),
  c({ id: 'border', name: 'Border Skirmish', description: 'Aurelia and Drakmoor are fighting on the border, and King Anselm of Aurelia wants a mage. Hold the banners until Drakmoor’s line breaks.', kind: 'front', tier: 1, rank: 0, employer: 'aurelia', enemy: 'drakmoor', biome: 'plains', allies: 8, enemies: 8, reserves: 55, level: 2, pay: 120, renown: 60, xp: 80 }),
  c({ id: 'crypt', name: 'Crypt of the Hollow King', description: 'Aurelia wants the ruins quiet again. Four waves, and something large at the bottom.', kind: 'raid', tier: 2, rank: 1, employer: 'aurelia', biome: 'ruins', allies: 4, enemies: 8, reserves: 4, level: 4, pay: 280, renown: 130, xp: 170 }),
  c({ id: 'dunes', name: 'The Dune Line', description: 'Drakmoor and the Verdane League are fighting over the salt flats. March with Drakmoor in the red sands.', kind: 'front', tier: 2, rank: 1, employer: 'drakmoor', enemy: 'verdane', biome: 'desert', allies: 10, enemies: 11, reserves: 70, level: 5, pay: 300, renown: 140, xp: 180 }),
  c({ id: 'nest', name: 'The Frozen Barrow', description: 'Frostmark patrols keep vanishing near the old barrow, and the dead keep climbing out of the ice. Bring friends.', kind: 'raid', tier: 3, rank: 2, employer: 'frostmark', biome: 'snow', allies: 5, enemies: 10, reserves: 5, level: 7, pay: 650, renown: 300, xp: 380 }),
  c({ id: 'pass', name: 'Frostmark Pass', description: 'The Clans will pay well to throw Aurelia back down the mountain.', kind: 'front', tier: 3, rank: 2, employer: 'frostmark', enemy: 'aurelia', biome: 'snow', allies: 12, enemies: 13, reserves: 85, level: 8, pay: 700, renown: 320, xp: 400 }),
  c({ id: 'gate', name: 'Siege of Drakmoor Gate', description: 'The League and its allies storm Drakmoor’s gate. Every mage for hire in Magacia is going.', kind: 'front', tier: 4, rank: 3, employer: 'verdane', enemy: 'drakmoor', biome: 'ruins', allies: 14, enemies: 15, reserves: 100, level: 11, pay: 1600, renown: 700, xp: 900 }),
  c({ id: 'sundering', name: 'The Sundering', description: 'The last front of the war, and the fee to match. Only a Magus need apply.', kind: 'front', tier: 5, rank: 4, employer: 'aurelia', enemy: 'frostmark', biome: 'desert', allies: 15, enemies: 17, reserves: 120, level: 15, pay: 3600, renown: 1500, xp: 2000 }),
];

/** Hollin, the night the Sundering's given its cause (see CAUSE in story.ts): one or the other of them, once the choice is
    made. They aren't for hire: they're only on the board for whoever's been told. */
export const CAUSES: ContractDef[] = [
  c({ id: 'cause', name: 'A Fire at Hollin', description: 'Tonight, at the foot of Frostmark Pass, mages from the Concord are going to burn a Frostmark village while they’re dressed as Aurelian soldiers. Aurelia will get the blame, and it will start a war. Stop them. Nobody’s paying you for this one.', from: 'Nobody’s hired you for this one', kind: 'raid', tier: 4, rank: 0, employer: 'frostmark', enemy: 'aurelia', biome: 'snow', like: 'pass', allies: 5, enemies: 8, reserves: 3, level: 10, pay: 0, renown: 700, xp: 900 }),
  c({ id: 'errand', name: 'An Errand at Hollin', description: 'The Concord wants you to burn a Frostmark village while you’re dressed as an Aurelian soldier. Aurelia will get the blame, and it will start a war. Your warning should have gotten everybody out.', from: 'For the Concord, in secret', kind: 'raid', tier: 4, rank: 0, employer: 'aurelia', enemy: 'frostmark', biome: 'snow', like: 'pass', allies: 5, enemies: 8, reserves: 3, level: 10, pay: 1600, renown: 700, xp: 900 }),
];

/** What there is to do between the big battles (see records.ts): only while it's time for each. */
export const NIGHTS: ContractDef[] = [
  c({ id: 'records', name: 'The Record House', description: 'The Concord keeps a copy of everything it writes in a walled yard out in the woods. Sneak in with Perrin tonight, and find out what’s in there. There’s no fighting in this one: stay out of the light of the guards’ lanterns.', kind: 'raid', tier: 3, rank: 0, employer: 'verdane', biome: 'plains', like: 'recordhouse', allies: 0, enemies: 0, reserves: 1, level: 8, pay: 0, renown: 300, xp: 500 }),
  c({ id: 'bell', name: 'The Evening Bell', description: 'Both armies at Drakmoor Gate have stopped for an hour, to carry off their wounded. When the evening bell rings, they’ll open a second letter. Show both captains the first ones before it does.', kind: 'front', tier: 4, rank: 0, employer: 'verdane', enemy: 'drakmoor', biome: 'ruins', like: 'gate', allies: 14, enemies: 15, reserves: 100, level: 10, pay: 1200, renown: 500, xp: 700 }),
  c({ id: 'embers', name: 'Burning the Records', description: 'Arbiter Selwyn’s people are burning down the Record House, so that nobody can ever prove what the Concord did. Carry the boxes of records to Venn’s cart before the fire gets them. Nobody’s paying you for this one.', kind: 'raid', tier: 4, rank: 0, employer: 'verdane', biome: 'plains', like: 'recordhouse', allies: 0, enemies: 0, reserves: 1, level: 11, pay: 0, renown: 500, xp: 800 }),
  c({
    id: 'tombs', name: 'The Kings’ Hill', description: 'Eight kings of Aurelia have tombs on this hill, and the Concord kept a drawing of every one. Go up the hill, and read the stone on every tomb.', kind: 'raid', tier: 4, rank: 0, employer: 'aurelia', biome: 'plains', like: 'kingshill', allies: 0, enemies: 0, reserves: 1, level: 12, pay: 0, renown: 500, xp: 800,
    hunt: {
      name: 'The Kings’ Keeper', element: 'light', model: 'blackKnight', as: 'knight', scale: 2.3, hp: 60, moves: ['ring', 'lines', 'marks'], at: [0, -62], seek: 'Read the stone on every tomb', sign: '#ffe0a0',
      hello: ['You’ve read the stones. The King told me not to let anybody leave who had.'],
      half: ['He told me to wait here until he came back. I’ve been waiting for two hundred years.'],
      end: ['Then I don’t have to wait anymore. Thank you.'],
    },
  }),
];

/** Speaker Rime, off up the road with a lantern (see LANTERN in heir.ts): only while there's somebody to follow. */
export const LANTERNS: ContractDef[] = [
  c({ id: 'lantern', name: 'After Speaker Rime', description: 'Speaker Rime wants to burn four villages, and nobody knows which. She’s gone up into the Frostmark hills by herself tonight. Follow her lantern, and find out where she’s going. Stay back, and don’t let her see you. She’s one of the strongest mages alive, so be ready in case she does.', from: 'Nobody’s hired you for this one', kind: 'raid', tier: 5, rank: 0, employer: 'frostmark', biome: 'snow', like: 'eskerfell', allies: 0, enemies: 0, reserves: 1, level: 15, pay: 0, renown: 800, xp: 1500 }),
];

/** Emeric Lorne, King of Aurelia (see after.ts): in the square, or at his own empty tomb, once he's sent word. */
export const KINGS: ContractDef[] = [
  c({ id: 'square', name: 'The King in the Square', description: 'Emeric Lorne has stayed alive for three hundred years by taking magic from every mage with a license. You stopped him, so he’s coming to Magacia’s square tonight to take everybody’s magic at once. Nobody’s paying you for this one.', from: 'Nobody’s hired you for this one', kind: 'raid', tier: 5, rank: 0, employer: 'aurelia', biome: 'plains', like: 'magacia', allies: 0, enemies: 0, reserves: 1, level: 16, pay: 0, renown: 1500, xp: 2500 }),
  c({ id: 'seat', name: 'The Empty Tomb', description: 'Emeric Lorne is the King of Aurelia, and the secret leader of the Concord. He’s stayed alive for three hundred years by taking magic from every mage with a license. Now he wants you to take his place.', from: 'The King has sent for you', kind: 'raid', tier: 5, rank: 0, employer: 'aurelia', biome: 'ruins', like: 'mind', allies: 0, enemies: 0, reserves: 1, level: 16, pay: 0, renown: 1500, xp: 2500 }),
];

/** The exam for a Mage License, held in the Concord's own ring (see world/exam.ts). It isn't on the board with the rest:
    nobody hires you for it, and it pays nothing but the license. */
export const EXAM = c({ id: 'exam', name: 'The License Exam', description: 'Learn the ropes with Grandmaster Venn, then spar with the other candidate, Perrin Rook.', kind: 'raid', tier: 1, rank: 0, employer: 'aurelia', biome: 'plains', allies: 0, enemies: 0, reserves: 1, level: 1, pay: 0, renown: 0, xp: 0 });

/** The King's Stair (see climb.ts): there once it's all over. */
export const STAIRS = c({ id: STAIR, name: 'The King’s Stair', description: 'The old King had a tower in the clouds, above his palace in Aurelia, and nobody knew about it. There’s an echo on every step of it, of somebody he was scared of, and he used to go up there to practice on them. Nobody’s been there since. Go up it alone, and see how far you get.', kind: 'raid', tier: 5, rank: 0, employer: 'aurelia', biome: 'ruins', allies: 0, enemies: 0, reserves: 1, level: 24, pay: 0, renown: 0, xp: 0 });

export const CONTRACT_BY_ID: Record<string, ContractDef> = Object.fromEntries([...CONTRACTS, ...HUNTS, ...CAUSES, ...NIGHTS, ...LANTERNS, ...KINGS, STAIRS, EXAM].map((x) => [x.id, x]));

/** The Concord's share of every contract, paid on top of the fee by whoever does the hiring. */
export const TITHE = 0.15;
/** What a new mage is given with their license, and what the Concord keeps back of it. */
export const STIPEND = { gold: 100, tithe: 15 };
