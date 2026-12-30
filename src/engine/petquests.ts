/* How you come by each of the pets (see pets.ts): one quest to a school. The first two are there as soon as you've been
   shown Lantern House, and the rest come with your rank (`RANK`), the way harder contracts do.

   Where they come from. Mages have got stronger over three hundred years, and there've been more of them, till the magic
   that went to the King was more than he could hold. So the rest was sent off, out under the city. Some of it turned into
   animals. Some of it got into things that aren't so nice, and those are after the animals. That's only told once the
   story's over (`OVERFLOW` in after.ts): in here nobody knows, and they say so.

   Each goes: a teacher's noticed something; somebody else has seen it; whatever's after it is seen off; and it's waiting
   for you in the city. Wind's is the longest and the hardest, because hers is the strongest; and it isn't Wren who asks,
   it's Hob Merriweather, who taught wind before her. */
import type { PetKind } from './pets';
import type { QuestDef, Step, Who } from './quests';
import type { ContractDef, Element, HuntDef } from './types';

const talk = (who: Who, goal: string, lines: string[]): Step => ({ kind: 'talk', who, goal, lines });
const hunt = (contract: string, goal: string): Step => ({ kind: 'hunt', contract, goal });
/** It's waiting for you, and it's yours from now on. (Something to feed it with, too.) */
const meet = (pet: PetKind, goal: string, lines: string[]): Step => ({ kind: 'meet', pet, goal, lines, gives: { pet, snacks: { biscuit: 2, tart: 1 } } });

/** The rank each is asked at. What's hunted on the way is of the tier to go with it (one more than the rank). */
const RANK: Record<Element, number> = { fire: 0, light: 0, storm: 1, shadow: 1, arcane: 1, frost: 2, earth: 2, wind: 3 };
const quest = (e: Element, pet: PetKind, name: string, about: string, still: string, steps: Step[], by?: Who): QuestDef => ({ id: `pet-${e}`, name, about, still, pet, rank: RANK[e], from: e, steps, ...(by && { by }) });

export const PET_QUESTS: Record<`pet-${Element}`, QuestDef> = {
  'pet-fire': quest('fire', 'emberbear', 'Paw Prints in the Ash', 'Something’s been getting into Odile Marrow’s kiln at night and eating the coal. It leaves paw prints.', 'I’ve left some coal out for the bear, just in case. I don’t even mind about the kiln. I mind a bit about the rug.', [
    talk('fire', 'Talk to Odile Marrow in the Kiln.', [
      'Something’s been getting into my kiln at night. I thought it was a student. But students don’t leave paw prints, and they don’t eat the coal.',
      'It’s a bear, and it’s made of fire! It’s only a little one. I’ve taught here for years, and I’ve never seen an animal made out of magic. Nobody knows where it came from.',
      'Nan’s oven is the only other warm place around here. Would you ask her if she’s seen it?',
    ]),
    talk('earth', 'Ask Nan Haddow if there’s been a bear in her kitchen.', [
      'So that’s who’s been at my oven! It climbed right in, love, and went to sleep next to the bread. I didn’t have the heart to move it.',
      'It ran off this morning. It wasn’t scared of me, though. There was something else out there, something big, sniffing along the wall for it.',
      'They both went off into the desert, to the old fighting pits. You’d better be quick.',
    ]),
    hunt('coldcinder', 'Go to the pits, and stop whatever’s after the cub.'),
    meet('emberbear', 'The cub followed you home. Say hello to it, outside the Kiln.', [
      'It smells your glove. Its nose is very hot.',
      'It sits down on your foot. It doesn’t look like it’s planning to move.',
    ]),
  ]),
  'pet-frost': quest('frost', 'rimehare', 'Somebody at the Door', 'Somebody keeps knocking at Ivo Thaw’s door. Whenever he opens it, there’s nobody there, and one of his gloves is missing.', 'I’ve left the door open a little, in case it knocks. I’ve still only got the one glove.', [
    talk('frost', 'Talk to Ivo Thaw in the Stillwater Rooms.', [
      'Somebody keeps knocking at my door. I open it, and there’s nobody there. This morning I thought of looking down.',
      'It’s a hare, and it’s made of frost. It thumps its foot when it wants to come in. I don’t know where it came from. I did ask. It thumped.',
      'I’d have liked it to stay, but it took one of my gloves and left. Bim says she’s been robbed as well. Would you ask her about it?',
    ]),
    talk('bim', 'Ask Bim at the Changing Room what the hare took.', [
      'That hare? It’s had a scarf, two socks and a wig from me. It isn’t wearing them. It’s building something.',
      'I think it’s a nest. It carries everything out of the gate and up to Frostmark Pass, one sock at a time.',
      'But I followed it yesterday, and there’s something else living up there. I could hear it breathing under the snow. Please go and see that it’s all right. And I’d like the wig back.',
    ]),
    hunt('longwinter', 'Go up to the pass, and deal with whatever’s under the snow.'),
    meet('rimehare', 'The hare got back to the city before you did. Say hello to her, outside the Stillwater Rooms.', [
      'She looks at you for a long time. She’s got Ivo’s glove in her mouth.',
      'She puts it down on your foot, very carefully. Then she thumps, twice.',
    ]),
  ]),
  'pet-storm': quest('storm', 'skyray', 'It Came Back to Check', 'Jory Flint was hit by lightning again, and this time the lightning came back to see if he was all right.', 'I’ve been looking up all day, in case that fish comes back! My neck really hurts!', [
    talk('storm', 'Talk to Jory Flint at the Lightning House.', [
      'You won’t believe this! I got hit by lightning this morning, and then it came back to see if I was all right!',
      'It’s a fish! It’s a flat one, with wings, and it’s made of lightning! It lives in the clouds! Nobody’s got any idea where it came from!',
      'It won’t come down, though. Every time it gets close, something scares it off. Scribe Pell’s got a book about everything. Would you ask him?',
    ]),
    talk('arcane', 'Ask Scribe Pell about a flying fish made of lightning.', [
      'It’s not a fish, it’s a ray. They’re supposed to live in the sea. I don’t suppose anybody’s told it.',
      'It eats lightning, and there hasn’t been any on the Dune Line for a week. That’s odd, because there’s been a storm out there the whole time.',
      'So somebody’s catching the lightning before it can get to it. The poor thing must be starving. Go and look for somebody with a lot of jars.',
    ]),
    hunt('jars', 'Go out to the dunes, and find whoever’s stealing the lightning.'),
    meet('skyray', 'The ray’s come down at last. Say hello to him, outside the Lightning House.', [
      'He comes down out of the clouds, slowly, and goes around you twice.',
      'He lets you touch his wing, and all your hair stands on end. He seems to think that’s very funny.',
    ]),
  ]),
  'pet-earth': quest('earth', 'slatepangolin', 'The Boulder by the Door', 'Nan Haddow has sat on the same boulder every morning for thirty years. Today it got up and left.', 'I’ve been sitting on a bucket, love, and it isn’t the same. Let me know how that boulder’s getting on, won’t you?', [
    talk('earth', 'Talk to Nan Haddow in the Undercroft.', [
      'I’ve lost a boulder, love. The big one by the door. I’ve sat on it every morning for thirty years, and today it got up and walked away.',
      'It had scales, love, and a long nose, and it looked ever so worried. I don’t know what gets into a rock to make it do that. Nobody does.',
      'It’ll be hungry, and I think it eats rocks. Orla gets a cart of ore every week. Would you ask her if she’s lost any?',
    ]),
    talk('orla', 'Ask Orla if anything’s been eating her ore.', [
      'Small thing? Rolls up in a ball? It’s eaten half a ton of my ore. I didn’t mind. It bumped my leg with its nose afterwards, to say sorry.',
      'It went back up to the mountains, where the ore comes from. But my miners won’t go up there this week. They say there’s something breaking open all the rocks to see what’s inside.',
      'And what does your boulder do when it’s frightened? It rolls up, and looks like a rock. You’d better hurry.',
    ]),
    hunt('rockbreaker', 'Go up to the mountains, and stop whatever’s breaking the rocks.'),
    meet('slatepangolin', 'Nan’s boulder is back in its place. Say hello to it, outside the Undercroft.', [
      'It’s rolled up in a ball, just where Nan’s boulder used to be. You sit down next to it, and wait.',
      'After a minute, one eye looks out. Then he unrolls, and bumps your leg with his nose.',
    ]),
  ]),
  'pet-wind': quest('wind', 'windsprite', 'The Wind’s Stopped Talking', 'Hob Merriweather taught wind before Wren Tolliver did. He’s been up on the roof of the Weathercock for twenty-two years, listening to it, and this week it stopped talking to him.', 'I’m still listening out for her. Nothing so far. I’m sure I’d notice.', [
    talk('hob', 'Talk to Hob Merriweather, outside the Weathercock.', [
      'Hello there! I’m Hob Merriweather. I used to teach wind, before Wren did. I went up on that roof to fix the weathercock, and I stopped for a minute to listen. That was twenty-two years ago.',
      'I’ve only come down because the wind’s stopped talking to me. It’s never done that before. I think it’s found somebody better to talk to.',
      'You’ve heard about the animals made of magic that keep turning up? Nobody can say where they come from. Well, this one isn’t an animal. She’s a wind sprite. She can think. There hasn’t been one in three hundred years.',
      'I’m too old to go chasing after her. Would you find her for me? Start with Wren. I’ll bet you she’s been in that classroom.',
    ]),
    talk('wind', 'Ask Wren Tolliver if there’s been a sprite in the classroom.', [
      'Hob’s come down? Off the roof? I’ve been sending his lunch up on a string for years!',
      'Somebody was in here last night, now you mention it. Every lesson plan I’ve ever lost was on my desk this morning, all in order. Even the duck.',
      'She left a footprint on the windowsill. It’s as long as my thumb. But the wind was blowing toward the mountains all night, and I don’t mean it was blowing. It was being pulled. I think it pulled her, too.',
    ]),
    hunt('gullet', 'Go up to the pass, and find out what’s pulling the wind in.'),
    talk('hob', 'Tell Hob Merriweather the wind’s been let out.', [
      'I felt that from here! The whole roof rattled! You’ve let nearly all of it out.',
      'But she hasn’t come back, and I know why. She’s gone after the last of it. There’s a storm over the border that hasn’t moved for a week, and there’s something inside it.',
      'That storm’s made of magic as well. It’s very old and very angry, and I don’t know what about. If it catches her, it’ll have a mind of its own as well.',
      'You’ll have to beat it before it does. I won’t lie to you. I don’t think you’ll have fought many things that are worse.',
    ]),
    hunt('temper', 'Go to the border, and beat the storm before it catches the sprite.'),
    meet('windsprite', 'There’s somebody sitting on Hob’s hat. Say hello to her, outside the Weathercock.', [
      'She’s sitting on Hob’s hat, swinging her feet. He hasn’t noticed.',
      'She flies around you three times, and looks at you very carefully. Then she straightens your collar.',
      'It seems she’s made up her mind. You don’t get a say in it.',
    ]),
  ], 'hob'),
  'pet-shadow': quest('shadow', 'umbercat', 'The Back Wall', 'Mr. Sallow finally found the back wall of the Long Dark. Then it opened its eyes.', 'I’ve put out another saucer. That’s three he’s had off me now. I don’t mind, as long as he’s all right.', [
    talk('shadow', 'Talk to Mr. Sallow in the Long Dark.', [
      'I found the back wall! Well, no. I thought I’d found it, and then it opened its eyes.',
      'It’s a cat, and it’s made of the dark. I’ve no idea where it came from. I put out a saucer of milk, and in the morning the saucer was gone as well.',
      'He’s not been back since, and I’d like to know that he’s all right. Cats like to be warm, don’t they? You could ask Amity Bell. Hers is the sunniest room in the city.',
    ]),
    talk('light', 'Ask Amity Bell if she’s seen a cat.', [
      'There’s a cat? I thought I had an extra shadow! It’s been lying in my window all week, and it only ever moved when I wasn’t looking!',
      'It ran away this morning, though. A man came to the door with a lantern and a sack. He said he gets rid of shadows for a living. I didn’t like him, and I like everybody!',
      'He said he’d be working at the old crypt tonight. Oh, I do hope your cat isn’t there!',
    ]),
    hunt('lamplighter', 'Go to the crypt, and stop the man with the lantern.'),
    meet('umbercat', 'There’s an extra shadow outside the Long Dark. Say hello to it.', [
      'There’s nobody here. There’s only your own shadow, and it’s got a tail.',
      'He winds around your legs, once. Then he sits down, and takes no notice of you at all.',
      'He’s put a saucer on your foot.',
    ]),
  ]),
  'pet-light': quest('light', 'dawnfawn', 'Too Loud for a Deer', 'Something’s been eating Amity Bell’s sunflowers, and they keep growing back bigger. She’d love to meet it, but she keeps scaring it away.', 'I’ve planted more sunflowers, in case the deer’s hungry! And I’ve been whispering all day! Can you tell?', [
    talk('light', 'Talk to Amity Bell in the Morning Room.', [
      'Something’s been eating my sunflowers, and they keep growing back bigger! Isn’t that wonderful?',
      'It’s a little deer, and it glows! Nobody knows where it came from! I think it came to see the sunrise!',
      'It’s very shy, though. I’ve said good morning to it nine times, and it ran away every time. I think I’m too loud. Would you ask Ivo? He’s the quietest person I know.',
    ]),
    talk('frost', 'Ask Ivo Thaw if he’s seen a deer.', [
      'A fawn came and stood in my doorway this morning. My tea went warm. I didn’t know what to do, so I drank it.',
      'I think she’s looking for people who’re hurt. I’d cut my hand, and she licked it, and now there’s no cut. Then she heard something, and she ran off toward the marsh.',
      'There’s been something on the marsh road this week, putting out all the lamps. I don’t think it’ll like her. Please be careful.',
    ]),
    hunt('snuffer', 'Go to the marsh, and stop whatever’s putting out the lights.'),
    meet('dawnfawn', 'There’s a patch of sun outside the Morning Room, and somebody’s standing in it. Say hello, quietly.', [
      'You don’t say anything. You bow to her, because it seems like the right thing to do.',
      'She bows back. Then she comes over, and puts her forehead against yours.',
    ]),
  ]),
  'pet-arcane': quest('arcane', 'starowl', 'Notes in the Margin', 'Somebody’s been correcting the books in the Gilded Grimoire, in very small writing, with a claw.', 'I found another of her notes this morning. I’d written “nobody knows”, and she’s put “yet”.', [
    talk('arcane', 'Talk to Scribe Pell at the Gilded Grimoire.', [
      'Somebody’s been correcting my books. They write in the margins, very small, with a claw. And they’re right, which is the annoying part.',
      'It’s an owl, and she’s made of magic. I’ve looked in every book I’ve got, and none of them say how that could happen. She’s written “look harder” in two of them.',
      'She only comes out in the dark, so I’ve never had a good look at her. Mr. Sallow’s got more dark than anybody. Would you ask him?',
    ]),
    talk('shadow', 'Ask Mr. Sallow if there’s an owl in the Long Dark.', [
      'Oh, the owl! She’s in most evenings. She sits up by the ceiling and puts stars on it. I’ve never had stars before.',
      'She didn’t come last night, though. An old man did. I think he was a ghost. He asked me if I’d seen “that impertinent bird”, and then he gave me a D for my handwriting.',
      'He said that he teaches up at the old crypt. I’d go tonight, if I were you. I’ll keep a biscuit for her.',
    ]),
    hunt('headmaster', 'Go to the crypt, and have a word with the old teacher.'),
    meet('starowl', 'The owl’s reading a street sign outside the Gilded Grimoire. Say hello to her.', [
      'She turns her head all the way around to look at you. Then she turns it back again.',
      'She takes hold of your sleeve, and writes something on it with one claw. It says, “You’ll do.”',
    ]),
  ]),
};

/** What's after each of them. (Told as the rest of the hunted are: see HUNTS in quests.ts, where these are made.) */
export const PET_HUNTS: [id: string, name: string, description: string, on: Pick<ContractDef, 'like' | 'biome' | 'tier' | 'employer' | 'level'>, h: HuntDef][] = [
  ['coldcinder', 'The Last Warm Thing', 'Something’s going from fire to fire in the old pits, and putting them out by sitting on them.', { like: 'dunes', biome: 'desert', tier: 1, level: 8, employer: 'drakmoor' }, {
    name: 'Cold Cinder', element: 'fire', model: 'orcBrute', as: 'champion', dye: '#7a6a66', scale: 2.3, hp: 80, moves: ['ring', 'marks', 'grasp'], at: [24, -50], seek: 'Something’s sitting on the fire in the pits', sign: '#ff8a4a',
    hello: ['I smell something warm. Is it yours?', 'Give it to me. I’ve been cold for three hundred years.'],
    half: ['It’s so little! How’s it so warm?'],
    end: ['It came and sat on me. Did you see that?', 'Let it stay by a fire. That’s all I wanted.'],
  }],
  ['longwinter', 'Under the Snow', 'There’s a very small nest in Frostmark Pass, made of socks. Something enormous is asleep next to it, and it’s waking up.', { like: 'pass', biome: 'snow', tier: 3, level: 28, employer: 'frostmark' }, {
    name: 'The Long Winter', element: 'frost', model: 'frostGolem', as: 'warlord', scale: 2.7, hp: 115, moves: ['ring', 'lines', 'ring', 'grasp'], at: [-2, -50], seek: 'Something’s breathing under the snow', sign: '#8fdcff',
    hello: ['Something’s thumping. I can feel it through the floor.', 'I sleep till spring. If I’m up, then so is winter.'],
    half: ['THUMP, THUMP, THUMP. Do you hear it?'],
    end: ['Oh. It’s only small. It was trying to wake me up.', 'It must have thought I was dead. That’s kind.'],
  }],
  ['jars', 'Lightning in a Jar', 'Somebody’s put up four hundred poles in the dunes, with a jar under every one.', { like: 'dunes', biome: 'desert', tier: 2, level: 15, employer: 'aurelia' }, {
    name: 'Jarvis Coyle', element: 'storm', model: 'rogueHooded', as: 'knight', dye: '#5a5fd0', scale: 1.9, hp: 112, moves: ['lines', 'marks', 'lines', 'ring'], at: [24, -50], seek: 'Somebody’s out there with a lot of jars', sign: '#ffe45a',
    guards: { name: 'Jar Carrier', say: 'Boys! Somebody’s here about the jars!', tell: 'Coyle’s hiding behind his jar carriers!' },
    hello: ['Shh! You’ll frighten it. I’ve nearly got the last one.', 'Do you know what people pay for a jar of lightning?'],
    half: ['Mind the jars! MIND THE JARS!'],
    end: ['Fine. I’ll let it all out. You’ll want to stand back.', 'No, further than that.'],
  }],
  ['rockbreaker', 'What’s Inside', 'Every rock in the high pass has been broken in half, and it’s starting on the big ones.', { like: 'nest', biome: 'snow', tier: 3, level: 26, employer: 'frostmark' }, {
    name: 'The Rockbreaker', element: 'earth', model: 'boneGolem', as: 'warlord', dye: '#9a8468', scale: 2.5, hp: 110, moves: ['ring', 'ring', 'marks', 'lines'], at: [0, -34], seek: 'Follow the broken rocks', sign: '#d8b070',
    hello: ['I open them up. There’s something in one of them. I know there is.', 'That last one rolled away from me! They don’t do that!'],
    half: ['What are YOU like inside?'],
    end: ['Nothing. I’ve opened nine thousand, and there was never anything in there.', 'The outsides were nice, though. I should’ve looked.'],
  }],
  ['gullet', 'The Big Breath In', 'There hasn’t been any wind in Frostmark Pass for a week. All of it went into the same person.', { like: 'pass', biome: 'snow', tier: 4, level: 42, employer: 'frostmark' }, {
    name: 'Gullet', element: 'wind', model: 'barbarian', as: 'champion', dye: '#7fd8b8', scale: 2.8, hp: 90, moves: ['grasp', 'ring', 'lines'], at: [-2, -50], seek: 'The wind’s all going the same way', sign: '#a8ffe0',
    hello: ['Mmf! Mmf mmf!', '...Don’t make me talk! It’ll all get out!'],
    half: ['Mmf! That tickles!'],
    end: ['HAAAAAAAAAAAH.', 'Oh, that’s so much better. I only wanted to see if I could.'],
  }],
  ['temper', 'Three Hundred Years of Shouting', 'A storm’s been standing over the border for a week, and it hasn’t moved. If you listen, there are words in it.', { like: 'border', biome: 'plains', tier: 4, level: 46, employer: 'verdane' }, {
    name: 'The Old Temper', element: 'storm', model: 'necromancer', as: 'boneMage', dye: '#8d93b8', scale: 2.9, hp: 96, moves: ['marks', 'ring', 'lines'], at: [-8, -48], seek: 'Walk into the middle of the storm', sign: '#c8d4ff',
    guards: { name: 'Gust', say: 'EVERYBODY SHOUT!', tell: 'The gusts take your hits for the Old Temper! Hit hard enough and it goes right through.' },
    hello: ['THREE HUNDRED YEARS! AND NOBODY EVER LET ME SAY IT!', 'WHERE IS SHE? SHE KNOWS HOW TO SAY THINGS!'],
    half: ['I’M NOT FINISHED!', 'I’VE HARDLY STARTED!'],
    end: ['...', 'Oh. That’s all it was. I feel a lot better, actually.'],
  }],
  ['lamplighter', 'No More Shadows', 'There’s a man at the old crypt with a very bright lantern. He says that he’s only tidying up.', { like: 'crypt', biome: 'ruins', tier: 2, level: 18, employer: 'aurelia' }, {
    name: 'Mr. Wick', element: 'light', model: 'vampire', as: 'knight', dye: '#f2e2a0', scale: 2, hp: 112, moves: ['lines', 'lines', 'marks', 'ring'], at: [0, -52], seek: 'Somebody’s got a very bright lantern', sign: '#fff0b8',
    hello: ['Evening. Don’t mind me, I’m only getting rid of the dark.', 'There’s one bit of it that keeps running away. Have you seen it?'],
    half: ['Hold still! You’re casting one too!'],
    end: ['You’ve put my lantern out. It’s very dark now.', 'Do you know, I don’t hate it. It’s restful.'],
  }],
  ['snuffer', 'Lights Out', 'Every lamp on the marsh road has gone out, one after another, and somebody’s telling them good night.', { like: 'bog', biome: 'plains', tier: 1, level: 10, employer: 'verdane' }, {
    name: 'Auntie Gloam', element: 'shadow', model: 'necromancer', as: 'boneMage', dye: '#6a4a8a', scale: 2.1, hp: 68, moves: ['marks', 'grasp', 'marks', 'lines'], at: [1, -54], seek: 'Go where the lamps have gone out', sign: '#a35ae0',
    guards: { name: 'Sleepwalker', say: 'Up you get, dears. There’s a light on.', tell: 'The sleepwalkers take your hits for Auntie Gloam! Hit hard enough and it goes right through.' },
    hello: ['Put that light out, dear. Some of us are trying to sleep.', 'I’ve nearly got them all. There’s only the little one with the legs.'],
    half: ['It’s so BRIGHT! How’s anybody meant to sleep in this?'],
    end: ['Is that the sun? Is it morning already?', 'Oh. Then I must have slept after all. How lovely.'],
  }],
  ['headmaster', 'Detention', 'There’s a light on in the old crypt, and somebody in there is calling the register. Nobody’s answered it for two hundred years.', { like: 'crypt', biome: 'ruins', tier: 2, level: 20, employer: 'aurelia' }, {
    name: 'Professor Mould', element: 'arcane', model: 'necromancer', as: 'boneMage', dye: '#5a6a9a', scale: 1.9, hp: 106, moves: ['lines', 'marks', 'marks', 'grasp'], at: [0, -52], seek: 'Somebody’s calling the register', sign: '#b9a0ff',
    guards: { name: 'Prefect', say: 'Prefects! This one’s out of uniform!', tell: 'The prefects take your hits for Professor Mould! Hit hard enough and it goes right through.' },
    hello: ['You’re late. Where’s that bird? She told me I’d spelled “necessary” wrong.', 'I’ve been a teacher for two hundred years, and I’ve never once been wrong.'],
    half: ['Two Cs! It’s always had two Cs!'],
    end: ['One C, and two Ss. I see.', 'Class dismissed. And tell her thank you, please.'],
  }],
];
