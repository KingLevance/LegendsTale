/* What a mage wears. An outfit is its look and what it does for you, both: no two share a figure, and each is good at
   something. The wardrobe can still put the look of any outfit you own over the one that's doing the work. */
import type { HatId, OutfitDef, OutfitId } from './types';

/** `hp`, `mana`, `ward` are added on; `regen` is mana a second; `speed`, `haste` and `power` are shares (0.1: a tenth
    more); `leech` is the share of the harm you do that comes back as health; `thorns` the share of a blow at close
    quarters that goes back to whoever struck it. (`dyes`: what takes a dye, its cloth and cape or only its cape;
    `hats`: its head is bare under its own hat, so any other fits; `bare`: your skin shows.) */
const o = (d: Pick<OutfitDef, 'id' | 'name' | 'description' | 'good' | 'price' | 'rank' | 'from'> & Partial<OutfitDef>): OutfitDef => ({ hp: 0, mana: 0, ward: 0, regen: 0, speed: 0, haste: 0, power: 0, leech: 0, thorns: 0, color: null, dyes: 'all', hats: false, bare: false, ...d });

export const OUTFITS: Record<OutfitId, OutfitDef> = {
  // The tailor's.
  wizard: o({ id: 'wizard', name: 'Traveler’s Robe', description: 'Pointed hat, long robe. It’s been slept in, and it’s forgiven you.', good: 'Everyone starts here', regen: 1, color: '#5b6fd8', hats: true, bare: true, price: 0, rank: 0, from: 'shop' }),
  duelist: o({ id: 'duelist', name: 'Duelist’s Tunic', description: 'A laced tunic and a short cape, cut for moving fast.', good: 'Quick hands and feet', hp: 20, speed: 0.06, haste: 0.05, dyes: 'cape', hats: true, bare: true, price: 220, rank: 0, from: 'shop' }),
  wayfarer: o({ id: 'wayfarer', name: 'Wayfarer’s Kit', description: 'A scarf, a travelling cape and a quiver you’ll never need.', good: 'A bit of everything', hp: 35, mana: 25, ward: 1, speed: 0.03, dyes: 'cape', hats: true, bare: true, price: 280, rank: 0, from: 'shop' }),
  witch: o({ id: 'witch', name: 'Hedge Witch', description: 'Orange wool, round glasses and a hat with room in it. The pockets are full of string.', good: 'Mana that keeps coming', hp: 10, mana: 50, regen: 2.5, hats: true, bare: true, price: 340, rank: 0, from: 'shop' }),
  knight: o({ id: 'knight', name: 'Spellblade Plate', description: 'Full plate and a plumed helm, for mages who like the front line.', good: 'Tough, a little slow', hp: 90, ward: 4, speed: -0.04, hats: true, bare: true, price: 650, rank: 1, from: 'shop' }),
  ninja: o({ id: 'ninja', name: 'Nightrunner', description: 'Dark cloth, a red sash and soft shoes. The headband was somebody else’s idea.', good: 'The fastest there is', hp: 25, speed: 0.14, haste: 0.08, bare: true, price: 850, rank: 1, from: 'shop' }),
  cleric: o({ id: 'cleric', name: 'Ironveil Habit', description: 'A nun’s habit over mail, with studs on the knuckles. She was a very particular sort of nun.', good: 'Steady: health, mana and ward', hp: 70, mana: 30, ward: 3, regen: 1, bare: true, price: 950, rank: 1, from: 'shop' }),
  paladin: o({ id: 'paladin', name: 'Dawnguard Plate', description: 'Bright plate and a winged great helm. Shines even at dusk.', good: 'A wall you can wear', hp: 140, ward: 7, speed: -0.04, dyes: 'cape', price: 1900, rank: 2, from: 'shop' }),
  regalia: o({ id: 'regalia', name: 'Archmage Regalia', description: 'Cloth of gold and a crown. People stand up when you come in, and then don’t know what to do.', good: 'The best of the best robes', hp: 150, mana: 80, ward: 6, regen: 2, power: 0.06, color: '#e8c14a', hat: 'crown', hats: true, bare: true, price: 3600, rank: 4, from: 'shop' }),
  // Out in the field.
  ranger: o({ id: 'ranger', name: 'Nightcloak', description: 'A hooded cloak and soft boots. Nobody hears you coming.', good: 'Quick, with mana to spare', hp: 45, mana: 30, speed: 0.09, bare: true, price: 0, rank: 1, from: 'found' }),
  toysoldier: o({ id: 'toysoldier', name: 'Parade Dress', description: 'A tall hat, brass buttons, and a key in the back that nobody has explained. Please don’t wind it.', good: 'Attacks keep time, fast', hp: 60, mana: 20, haste: 0.12, hats: true, bare: true, price: 0, rank: 1, from: 'found' }),
  wildheart: o({ id: 'wildheart', name: 'Wildheart Furs', description: 'Furs, horns and a great cloak, from the far north.', good: 'Healthy, and hits hard', hp: 130, ward: 2, power: 0.05, hats: true, bare: true, price: 0, rank: 2, from: 'found' }),
  druid: o({ id: 'druid', name: 'Antler Hood', description: 'Leaves, bark and a full set of antlers. Mind the doorways.', good: 'Mana like a spring', hp: 70, mana: 70, regen: 4, bare: true, price: 0, rank: 2, from: 'found' }),
  vampire: o({ id: 'vampire', name: 'Midnight Coat', description: 'A wine-red coat, a great deal of lace and a pair of small wings. It’s always a bit cold in it.', good: 'Drinks back 3% of your damage', hp: 60, mana: 20, power: 0.06, leech: 0.03, bare: true, price: 0, rank: 2, from: 'found' }),
  thornling: o({ id: 'thornling', name: 'Thornling', description: 'Grown, not sewn. It’s asleep most of the time, and it likes you.', good: 'Whoever hits you is hit back', hp: 110, ward: 3, regen: 1.5, thorns: 0.6, price: 0, rank: 3, from: 'found' }),
  skywarden: o({ id: 'skywarden', name: 'Skywarden', description: 'Blue feathers, a proud beak and a sash. An illusion, mostly. You do get the hang of the beak.', good: 'Fast, sharp and hard to pin', hp: 70, mana: 20, speed: 0.12, haste: 0.06, power: 0.04, price: 0, rank: 3, from: 'found' }),
  blackiron: o({ id: 'blackiron', name: 'Black Iron', description: 'Heavy dark plate, broad shoulders and a long cape.', good: 'The heaviest ward going', hp: 200, ward: 10, speed: -0.06, dyes: 'cape', price: 0, rank: 3, from: 'found' }),
  lich: o({ id: 'lich', name: 'Bonecaller', description: 'An illusion of bare bones under a ragged hat. Unsettles the allies.', good: 'Deep mana, strong spells', hp: 15, mana: 120, regen: 2, power: 0.1, dyes: 'none', hats: true, price: 0, rank: 3, from: 'found' }),
  dread: o({ id: 'dread', name: 'Dread Knight', description: 'The look of a fallen champion, helm and all.', good: 'Takes it, and gives it back', hp: 170, ward: 5, power: 0.05, thorns: 0.25, dyes: 'cape', hats: true, price: 0, rank: 3, from: 'found' }),
  gravecrown: o({ id: 'gravecrown', name: 'Gravecrown', description: 'An illusion of a crowned skull in burial robes.', good: 'Raw power, and little else', hp: 20, mana: 60, power: 0.18, dyes: 'none', hats: true, price: 0, rank: 4, from: 'found' }),
  warchief: o({ id: 'warchief', name: 'Warchief', description: 'An illusion of an orc chieftain, tusks and all.', good: 'More health than anyone needs', hp: 260, ward: 4, power: 0.04, speed: -0.03, dyes: 'none', price: 0, rank: 4, from: 'found' }),
  // Earned.
  hellkin: o({ id: 'hellkin', name: 'Hellkin', description: 'Horns, a tail and a very old leather vest. It came with the sword, and it seems to have opinions.', good: 'Power, and 4% of it back as health', hp: 90, speed: 0.05, power: 0.14, leech: 0.04, bare: true, price: 0, rank: 3, from: 'quest' }),
};

/** Hats, for any outfit with a bare head under its own. */
export const HATS: Record<HatId, { id: HatId; name: string }> = {
  own: { id: 'own', name: 'Outfit’s own' },
  wizard: { id: 'wizard', name: 'Wizard hat' },
  hood: { id: 'hood', name: 'Hood' },
  straw: { id: 'straw', name: 'Straw hat' },
  crown: { id: 'crown', name: 'Crown' },
  helm: { id: 'helm', name: 'Plumed helm' },
  furs: { id: 'furs', name: 'Bear hood' },
  ragged: { id: 'ragged', name: 'Ragged hat' },
  horned: { id: 'horned', name: 'Horned helm' },
};

/** What the four robes of the older saves are now. */
export const FROM_ROBE: Record<string, OutfitId> = { traveler: 'wizard', battlerobe: 'knight', runedmantle: 'cleric', regalia: 'regalia' };
