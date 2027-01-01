/* The shapes a mage can take (see forms.ts for how, and why it makes a difference). A form is its look and what it does
   for you, both: no two share a figure, and each is good at something. The look of any form you know can be worn over the
   one that's doing the work. (They're called outfits in the code and in saves, from when Bim was a tailor.) */
import type { HairId, HatId, OutfitDef, OutfitId } from './types';

/** `hp`, `defense` and `power` (what it adds to your attack), `speed` and `haste` are shares (0.1: a tenth more than your level
    gives you: see levels.ts); `mana` is added on, and `regen` is mana a second; `leech` is the share of the harm you do that comes back as health; `thorns` the share of a blow at close
    quarters that goes back to whoever struck it. (`dyes`: what takes a dye, its cloth and cape or only its cape;
    `hats`: its head is bare under its own hat, so any other fits; `bare`: your skin shows. `element`: what it's made of, if
    it's anything in particular: see affinity.ts.)
    The numbers written out below are what each is good at. A form's also all the armor there is, so on top of that each gives
    what its rank does (WORTH): a rarer one's a good deal better at everything than a common one, whichever you've a mind to. */
const o = (d: Pick<OutfitDef, 'id' | 'name' | 'description' | 'good' | 'price' | 'rank' | 'from'> & Partial<OutfitDef>): OutfitDef => ranked({ hp: 0, defense: 0, mana: 0, regen: 0, speed: 0, haste: 0, power: 0, leech: 0, thorns: 0, color: null, dyes: 'all', hats: false, bare: false, ...d });
/** What a form of each rank adds to your health and your defense, and to your attack, whatever sort it is. (A well turned out
    mage of the hundredth level, whom the hardest fights are measured by, has 60% on their health, 50% on their defense and 130%
    on their attack, with half of that last from their weapon: so somebody in a good form of the fourth rank is up to them.) */
export const WORTH: [number, number][] = [[0, 0], [0.1, 0.04], [0.2, 0.08], [0.32, 0.13], [0.45, 0.18], [0.5, 0.22]];
function ranked(d: OutfitDef): OutfitDef {
  const [body, power] = WORTH[d.rank];
  const sum = (a: number, b: number) => Math.round((a + b) * 100) / 100;
  return { ...d, hp: sum(d.hp, body), defense: sum(d.defense, body), power: sum(d.power, power) };
}

export const OUTFITS: Record<OutfitId, OutfitDef> = {
  // What Bim teaches.
  wizard: o({ id: 'wizard', name: 'Your Own Shape', description: 'You, in a pointed hat. It’s been slept in, and it’s forgiven you.', good: 'Everyone starts here', regen: 1, color: '#5b6fd8', hats: true, bare: true, price: 0, rank: 0, from: 'shop' }),
  duelist: o({ id: 'duelist', element: 'storm', name: 'Duelist', description: 'Light on its feet, and never quite faces anybody straight on. The cape’s too short to be warm.', good: 'Quick hands and feet', hp: 0.05, speed: 0.06, haste: 0.05, dyes: 'cape', hats: true, bare: true, price: 220, rank: 0, from: 'shop' }),
  wayfarer: o({ id: 'wayfarer', name: 'Wayfarer', description: 'Somebody who’s walked a very long way and didn’t mind. There’s a quiver, and you’ll never need it.', good: 'A bit of everything', hp: 0.08, defense: 0.05, mana: 25, speed: 0.03, dyes: 'cape', hats: true, bare: true, price: 280, rank: 0, from: 'shop' }),
  witch: o({ id: 'witch', element: 'fire', name: 'Hedge Witch', description: 'Red hair, round glasses and a hat with room in it. The pockets are full of string, and you don’t remember putting it there.', good: 'Mana that keeps coming', hp: 0.02, mana: 50, regen: 2.5, hats: true, bare: true, price: 340, rank: 0, from: 'shop' }),
  knight: o({ id: 'knight', element: 'arcane', name: 'Spellblade', description: 'Broad shoulders and a plumed helm, for mages who like the front line. Doors feel smaller.', good: 'Tough, a little slow', hp: 0.2, defense: 0.2, speed: -0.04, power: 0.05, hats: true, bare: true, price: 650, rank: 1, from: 'shop' }),
  ninja: o({ id: 'ninja', element: 'wind', name: 'Nightrunner', description: 'Dark cloth, a red sash and very quiet knees. The headband was somebody else’s idea.', good: 'Very fast, and very quiet', hp: 0.05, speed: 0.14, haste: 0.08, power: 0.06, bare: true, price: 850, rank: 1, from: 'shop' }),
  cleric: o({ id: 'cleric', element: 'light', name: 'Ironveil Sister', description: 'A nun, with mail on under the habit and studs on her knuckles. She was a very particular sort of nun.', good: 'Steady: health, mana and defense', hp: 0.15, defense: 0.15, mana: 30, regen: 1, power: 0.05, bare: true, price: 950, rank: 1, from: 'shop' }),
  thicket: o({ id: 'thicket', element: 'earth', name: 'Thicket', description: 'A hood, a mask and a cloak sewn all over with leaves. Stand still for long enough and something will nest in you.', good: 'Hard to hurt, and light on its feet', hp: 0.14, defense: 0.1, regen: 1, speed: 0.06, power: 0.06, dyes: 'none', bare: true, price: 800, rank: 1, from: 'shop' }),
  stormwitch: o({ id: 'stormwitch', element: 'storm', name: 'Storm Witch', description: 'Grey hair, gold spectacles and a hat that’s been struck by lightning twice. She says it was asking for it.', good: 'Quick spells, and mana for them', hp: 0.06, mana: 40, regen: 1.5, haste: 0.07, power: 0.06, dyes: 'cape', color: '#ffd640', hats: true, bare: true, price: 780, rank: 1, from: 'shop' }),
  sandblade: o({ id: 'sandblade', element: 'fire', name: 'Sandblade', description: 'A mask, a sash and a great deal of desert. There’ll be sand in your boots now, and in your bed, and in the soup.', good: 'Fast on its feet, and stings', hp: 0.08, speed: 0.1, haste: 0.05, power: 0.08, dyes: 'cape', color: '#f2e2b6', bare: true, price: 820, rank: 1, from: 'shop' }),
  paladin: o({ id: 'paladin', element: 'light', name: 'Dawnguard', description: 'Bright plate and a winged great helm. You shine even at dusk, so it’s hard to get to sleep.', good: 'A wall you can wear', hp: 0.25, defense: 0.3, speed: -0.04, power: 0.09, dyes: 'cape', price: 1900, rank: 2, from: 'shop' }),
  lorekeeper: o({ id: 'lorekeeper', element: 'arcane', name: 'Lorekeeper', description: 'Very old, very well read, and in sandals all year round. You’ll know where everything’s filed.', good: 'A great deal of mana', hp: 0.08, mana: 100, regen: 3, power: 0.08, dyes: 'none', hats: true, bare: true, price: 1700, rank: 2, from: 'shop' }),
  forgehand: o({ id: 'forgehand', element: 'fire', name: 'Forgehand', description: 'A big red beard, two good gloves and a pack full of fireworks. Bim asks that you don’t sit near the candles.', good: 'Solid, and good with its hands', hp: 0.18, defense: 0.12, haste: 0.04, power: 0.13, dyes: 'none', bare: true, price: 2200, rank: 2, from: 'shop' }),
  tidecaller: o({ id: 'tidecaller', element: 'frost', name: 'Tidecaller', description: 'A sea-blue hood, sea-blue robes and a pair of antlers she says are coral. Gulls follow you about.', good: 'Mana that comes in like the tide', hp: 0.12, mana: 70, regen: 3.5, power: 0.1, dyes: 'cape', color: '#57c0c8', bare: true, price: 1750, rank: 2, from: 'shop' }),
  hartknight: o({ id: 'hartknight', element: 'earth', name: 'Hart Knight', description: 'Bronze plate, a collar of autumn leaves and a full set of antlers. He guards a forest, and it’s never said thank you.', good: 'Tough, and grows back', hp: 0.24, defense: 0.22, regen: 1.5, power: 0.1, dyes: 'cape', color: '#d8822c', bare: true, price: 1850, rank: 2, from: 'shop' }),
  pixie: o({ id: 'pixie', element: 'wind', name: 'Pixie', description: 'Green hair, no shoes, and four wings so quick that the ground never gets a look in. Jump twice and you really fly! It takes mana in a fight, and nothing at all in town.', good: 'It flies', hp: 0.06, mana: 60, regen: 2, speed: 0.12, haste: 0.06, power: 0.12, flies: true, dyes: 'none', bare: true, price: 2900, rank: 3, from: 'shop' }),
  roseknight: o({ id: 'roseknight', element: 'earth', name: 'Rose Knight', description: 'White plate, and a rose where you’d expect a head. It’s the politest thing you’ll ever fight.', good: 'Armor, with thorns on', hp: 0.24, defense: 0.26, regen: 1, power: 0.13, thorns: 0.4, dyes: 'cape', color: '#b02850', price: 2800, rank: 3, from: 'shop' }),
  regalia: o({ id: 'regalia', element: 'arcane', name: 'Gilded Mage', description: 'Cloth of gold and a crown. People stand up when you come in, and then don’t know what to do.', good: 'The best Bim has to teach', hp: 0.25, defense: 0.2, mana: 80, regen: 2, power: 0.16, color: '#e8c14a', hat: 'crown', hats: true, bare: true, price: 3600, rank: 4, from: 'shop' }),
  // Patterns got off things beaten in the field.
  ranger: o({ id: 'ranger', element: 'shadow', name: 'Nightcloak', description: 'A hood, soft boots and a habit of standing in doorways. Nobody hears you coming.', good: 'Quick, with mana to spare', hp: 0.1, mana: 30, speed: 0.09, power: 0.08, bare: true, price: 0, rank: 1, from: 'found' }),
  toysoldier: o({ id: 'toysoldier', element: 'storm', name: 'Toy Soldier', description: 'A tall hat, brass buttons, and a key in your back that nobody has explained. Please don’t let anyone wind it.', good: 'Attacks keep time, fast', hp: 0.12, mana: 20, haste: 0.12, power: 0.08, hats: true, bare: true, price: 0, rank: 1, from: 'found' }),
  corsair: o({ id: 'corsair', element: 'wind', name: 'Corsair', description: 'A long green coat with brass buttons, and somebody else’s belt. The sea’s forty miles away and he’s sure it’s just over that hill.', good: 'Quick, and in a good mood', hp: 0.12, speed: 0.08, haste: 0.08, power: 0.07, dyes: 'none', hats: true, bare: true, price: 0, rank: 1, from: 'found' }),
  wildheart: o({ id: 'wildheart', element: 'frost', name: 'Wildheart', description: 'Somebody from the far north, a good deal bigger than you. The horns belong to the helmet, probably.', good: 'Healthy, and hits hard', hp: 0.28, defense: 0.08, power: 0.13, hats: true, bare: true, price: 0, rank: 2, from: 'found' }),
  druid: o({ id: 'druid', element: 'earth', name: 'Antlered Druid', description: 'Leaves, bark and a full set of antlers, and they’re attached. Mind the doorways.', good: 'Mana like a spring', hp: 0.15, mana: 70, regen: 4, power: 0.1, bare: true, price: 0, rank: 2, from: 'found' }),
  vampire: o({ id: 'vampire', element: 'shadow', name: 'Nightborn', description: 'Wine-red velvet, very good teeth and a pair of small wings. It’s always a bit cold in this one.', good: 'Drinks back 3% of your damage', hp: 0.12, mana: 20, power: 0.12, leech: 0.03, bare: true, price: 0, rank: 2, from: 'found' }),
  magpie: o({ id: 'magpie', element: 'wind', name: 'Magpie', description: 'Red hair, a scarf, and more pockets than anybody needs. She isn’t a thief. She’s looking after things.', good: 'Quick, light, and never out of mana', hp: 0.1, mana: 45, regen: 1.5, speed: 0.11, haste: 0.07, power: 0.09, dyes: 'none', bare: true, price: 0, rank: 2, from: 'found' }),
  stitched: o({ id: 'stitched', element: 'storm', name: 'Stitched', description: 'Somebody sewed him together in a thunderstorm, out of what they had. None of it matches, and he’s very gentle with cups.', good: 'Hard to stop, and shocks whoever hits it', hp: 0.24, defense: 0.1, regen: 1.5, power: 0.12, thorns: 0.3, dyes: 'none', price: 0, rank: 2, from: 'found' }),
  highwayman: o({ id: 'highwayman', element: 'shadow', name: 'Highwayman', description: 'A hood, a mask and a very good coat. He only ever robbed people who were rude to the horse.', good: 'Fast, and takes a little back', hp: 0.13, speed: 0.1, haste: 0.05, power: 0.12, leech: 0.02, dyes: 'cape', color: '#8f2438', bare: true, price: 0, rank: 2, from: 'found' }),
  stormskald: o({ id: 'stormskald', element: 'storm', name: 'Storm Skald', description: 'A bald head, a yellow beard and a blue cloak. He knows four hundred songs about himself.', good: 'Healthy, and hits often', hp: 0.24, haste: 0.09, power: 0.13, dyes: 'cape', color: '#2f55c8', hats: true, bare: true, price: 0, rank: 2, from: 'found' }),
  thornling: o({ id: 'thornling', element: 'earth', name: 'Thornling', description: 'It isn’t a person at all, strictly. It’s asleep most of the time, and it likes you.', good: 'Whoever hits you is hit back', hp: 0.2, defense: 0.15, regen: 1.5, thorns: 0.6, power: 0.12, price: 0, rank: 3, from: 'found' }),
  skywarden: o({ id: 'skywarden', element: 'wind', name: 'Skywarden', description: 'Blue feathers, a proud beak and a pair of wings. Jump twice and you fly! It takes mana in a fight. You do get the hang of the beak.', good: 'It flies: fast, sharp and hard to pin', hp: 0.15, mana: 20, speed: 0.12, haste: 0.06, power: 0.14, flies: true, price: 0, rank: 3, from: 'found' }),
  blackiron: o({ id: 'blackiron', element: 'storm', name: 'Black Knight', description: 'Heavy dark plate, broad shoulders and a long cape. Bim says there’s nobody else in there. She did check.', good: 'The heaviest armor going', hp: 0.3, defense: 0.45, speed: -0.06, power: 0.12, dyes: 'cape', price: 0, rank: 3, from: 'found' }),
  lich: o({ id: 'lich', element: 'arcane', name: 'Bonecaller', description: 'You, without the soft parts, under a ragged hat. It unsettles the allies.', good: 'Deep mana, strong spells', hp: 0.03, mana: 120, regen: 2, power: 0.22, dyes: 'none', hats: true, price: 0, rank: 3, from: 'found' }),
  dread: o({ id: 'dread', element: 'frost', name: 'Dread Knight', description: 'A fallen champion, helm and all. He doesn’t seem to mind you borrowing him.', good: 'Takes it, and gives it back', hp: 0.3, defense: 0.2, power: 0.14, thorns: 0.25, dyes: 'cape', hats: true, price: 0, rank: 3, from: 'found' }),
  firstfire: o({ id: 'firstfire', element: 'fire', name: 'Firstfire', description: 'The first person who ever picked up fire. He put it down again quite quickly. Then he picked it up again.', good: 'Simple. Hits very hard', hp: 0.25, defense: 0.08, speed: 0.03, haste: 0.05, power: 0.2, dyes: 'none', bare: true, price: 0, rank: 3, from: 'found' }),
  morningstar: o({ id: 'morningstar', element: 'light', name: 'Morningstar', description: 'Pink hair, gold bows and a skirt that never gets muddy. Things you’ve beaten tend to say thank you.', good: 'Quick casting, and mana to do it with', hp: 0.15, defense: 0.1, mana: 70, regen: 3, haste: 0.09, power: 0.14, dyes: 'none', bare: true, price: 0, rank: 3, from: 'found' }),
  cinderhelm: o({ id: 'cinderhelm', element: 'fire', name: 'Cinderhelm', description: 'Black plate with the fire still in it, and a burnt bear for a hat. Please don’t lean on the furniture.', good: 'Armor that hits back', hp: 0.26, defense: 0.24, power: 0.18, thorns: 0.15, dyes: 'cape', color: '#d03c20', bare: true, price: 0, rank: 3, from: 'found' }),
  whitebishop: o({ id: 'whitebishop', element: 'light', name: 'White Bishop', description: 'A skull in a clean white hood. He’s been dead for years and hasn’t missed a service.', good: 'Mana, and the power to use it', hp: 0.14, defense: 0.1, mana: 90, regen: 3, power: 0.19, dyes: 'none', price: 0, rank: 3, from: 'found' }),
  moondancer: o({ id: 'moondancer', element: 'arcane', name: 'Moondancer', description: 'Silver hair, violet silk and slippers that don’t touch the floor much. She’s only up at night, so expect to be tired.', good: 'Very quick hands and feet', hp: 0.12, mana: 40, speed: 0.13, haste: 0.11, power: 0.14, dyes: 'cape', color: '#4b46a8', bare: true, price: 0, rank: 3, from: 'found' }),
  snowchief: o({ id: 'snowchief', element: 'frost', name: 'Snow Chief', description: 'Blue all over, tusks and all, under a white bear. He isn’t cold. He’d like people to stop asking.', good: 'A great deal of health', hp: 0.38, defense: 0.16, power: 0.17, speed: -0.02, dyes: 'none', price: 0, rank: 3, from: 'found' }),
  gravecrown: o({ id: 'gravecrown', element: 'shadow', name: 'Gravecrown', description: 'A crowned skull in burial robes. You’ll keep wanting to sit down on anything with arms.', good: 'The rawest power out there', hp: 0.05, mana: 60, power: 0.28, dyes: 'none', hats: true, price: 0, rank: 4, from: 'found' }),
  warchief: o({ id: 'warchief', element: 'fire', name: 'Warchief', description: 'An orc chieftain, tusks and all. Soup takes some practice.', good: 'More health than anyone needs', hp: 0.45, defense: 0.15, power: 0.16, speed: -0.03, dyes: 'none', price: 0, rank: 4, from: 'found' }),
  thunderguard: o({ id: 'thunderguard', element: 'storm', name: 'Thunderguard', description: 'Blue plate, gold wings and a cape for standing on hills in. Lightning comes when it’s called, and sometimes when it isn’t.', good: 'Strikes fast, and strikes hard', hp: 0.2, defense: 0.2, speed: 0.03, haste: 0.1, power: 0.2, dyes: 'cape', color: '#2f5fe0', price: 0, rank: 4, from: 'found' }),
  galerunner: o({ id: 'galerunner', element: 'wind', name: 'Galerunner', description: 'She carried letters over the mountains, and the wind never once caught her up. The scarf’s so you don’t swallow flies.', good: 'The fastest shape Bim knows of', hp: 0.13, mana: 30, speed: 0.17, haste: 0.12, power: 0.17, dyes: 'cape', color: '#1fae9a', bare: true, price: 0, rank: 4, from: 'found' }),
  bearlord: o({ id: 'bearlord', element: 'earth', name: 'Bear Lord', description: 'He wears a bear. If you ask the bear, it’s the other way about. Shops go quiet when you walk in.', good: 'Health, armor, and it all grows back', hp: 0.35, defense: 0.36, regen: 1.5, power: 0.14, thorns: 0.15, speed: -0.04, dyes: 'none', bare: true, price: 0, rank: 4, from: 'found' }),
  frostwolf: o({ id: 'frostwolf', element: 'frost', name: 'Frostwolf', description: 'A white wolf that got up on its back legs and found it liked it. You’ll be able to smell soup from two streets away.', good: 'Fast, strong, and bites a little back', hp: 0.2, speed: 0.1, haste: 0.05, power: 0.21, leech: 0.02, dyes: 'cape', color: '#3f86cf', price: 0, rank: 4, from: 'found' }),
  seraph: o({ id: 'seraph', element: 'light', name: 'Seraph', description: 'White plate, and wings as long as a cart. Jump twice and you fly! It takes mana in a fight. Mind the washing lines.', good: 'It flies, and it’s no weakling', hp: 0.2, defense: 0.2, mana: 60, regen: 2, power: 0.17, flies: true, dyes: 'none', bare: true, price: 0, rank: 4, from: 'found' }),
  paleking: o({ id: 'paleking', element: 'shadow', name: 'Pale King', description: 'White hair, a gold crown and eyes that light up the room. He ruled somewhere once, and he’d like to know who’s been moving the borders.', good: 'Armor and power, and drinks a little', hp: 0.22, defense: 0.28, power: 0.21, leech: 0.03, speed: -0.03, dyes: 'cape', color: '#4a2474', hats: true, price: 0, rank: 4, from: 'found' }),
  starhorn: o({ id: 'starhorn', element: 'arcane', name: 'Starhorn', description: 'Blue skin, tall horns and a robe the color of midnight. He’s read your future, and says to bring a coat.', good: 'Deep mana, and quick to use it', hp: 0.12, mana: 120, regen: 3, haste: 0.08, power: 0.23, dyes: 'none', price: 0, rank: 4, from: 'found' }),
  // Earned.
  hellkin: o({ id: 'hellkin', element: 'shadow', name: 'Hellkin', description: 'Horns, a tail and a very old leather vest. It came with the sword, and it seems to have opinions.', good: 'Power, and 4% of it back as health', hp: 0.15, speed: 0.05, power: 0.2, leech: 0.04, bare: true, price: 0, rank: 3, from: 'quest' }),
  // Won on the King's Stair (stairgifts.ts), and better than anything above: each does its own thing better than any of
  // them, and nothing worse than the ones that were for that.
  coldwarden: o({ id: 'coldwarden', element: 'frost', name: 'Cold Warden', description: 'Ice all the way through, with a very long memory. It gave up walking centuries ago. Your tea won’t stay hot in this one.', good: 'The hardest there is to put down', hp: 0.55, defense: 0.55, mana: 60, regen: 2, power: 0.2, thorns: 0.7, dyes: 'none', price: 0, rank: 5, from: 'stair' }),
  karrow: o({ id: 'karrow', element: 'shadow', name: 'What Ate Karrow', description: 'It ate a whole country once, crowns and all, and a few of the crowns still follow it about. Have a proper breakfast first.', good: 'Drinks back 7% of your damage', hp: 0.4, defense: 0.25, mana: 60, speed: 0.05, power: 0.26, leech: 0.07, dyes: 'none', price: 0, rank: 5, from: 'stair' }),
  oldking: o({ id: 'oldking', element: 'light', name: 'The Old King', description: 'The King of Aurelia at his very best, long before his back went. People will try to kneel, so walk quickly.', good: 'Stronger magic than any king’s', hp: 0.3, defense: 0.25, mana: 200, regen: 6, power: 0.34, color: '#2c4a9e', hat: 'crown', hats: true, bare: true, price: 0, rank: 5, from: 'stair' }),
  starself: o({ id: 'starself', element: 'arcane', name: 'Your Own Echo', description: 'It’s you, made out of the night sky. It knows everything you know, and it looks as if it slept better.', good: 'Very quick, and good at everything', hp: 0.35, defense: 0.25, mana: 120, regen: 3, speed: 0.18, haste: 0.2, power: 0.26, leech: 0.03, color: '#3a3f8f', hats: true, bare: true, price: 0, rank: 5, from: 'stair' }),
  // (And the last of it, off the hundredth step: better than any of them at every single thing.)
  kingsfear: o({ id: 'kingsfear', name: 'What Scared the King', description: 'It’s you, the way he saw you every night for three hundred years. All nine of his crowns are broken, and they go where you go. You look great.', good: 'The best there is, at everything', hp: 0.7, defense: 0.6, mana: 240, regen: 8, speed: 0.2, haste: 0.24, power: 0.42, leech: 0.08, thorns: 0.8, color: '#1c1426', hats: true, bare: true, price: 0, rank: 5, from: 'stair' }),
};

/** Ways of wearing your hair, for any form with a bare head of its own (HAIRED). */
export const HAIR: Record<HairId, { id: HairId; name: string }> = {
  tied: { id: 'tied', name: 'Tied back' },
  short: { id: 'short', name: 'Short' },
  waves: { id: 'waves', name: 'Long waves' },
  loose: { id: 'loose', name: 'Long and straight' },
  high: { id: 'high', name: 'High ponytail' },
  buns: { id: 'buns', name: 'Two buns' },
  curls: { id: 'curls', name: 'Big curls' },
  goatee: { id: 'goatee', name: 'Swept, with a goatee' },
  mane: { id: 'mane', name: 'Long, with a beard' },
  beard: { id: 'beard', name: 'Bald, with a beard' },
};
export const HAIRED = new Set<OutfitId>(['wizard', 'regalia', 'duelist', 'wayfarer', 'witch', 'knight', 'ninja', 'wildheart', 'vampire', 'oldking', 'starself', 'kingsfear']);
export const HAIR_COLORS: { name: string; color: string }[] = [
  { name: 'Black', color: '#1d1a20' },
  { name: 'Dark brown', color: '#3f2a20' },
  { name: 'Chestnut', color: '#6e4128' },
  { name: 'Auburn', color: '#8f3b22' },
  { name: 'Copper', color: '#d0672a' },
  { name: 'Honey', color: '#b98443' },
  { name: 'Golden', color: '#ecc46a' },
  { name: 'Platinum', color: '#f0e6cf' },
  { name: 'Silver', color: '#aeb4c0' },
  { name: 'White', color: '#f3f4f8' },
  { name: 'Rose', color: '#ec7fa6' },
  { name: 'Violet', color: '#8a5be0' },
  { name: 'Blue', color: '#3a6fe0' },
  { name: 'Teal', color: '#2fb3a4' },
];

/** Hats, for any form with a bare head under its own. */
export const HATS: Record<HatId, { id: HatId; name: string }> = {
  own: { id: 'own', name: 'Its own' },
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
