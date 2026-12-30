/* The weapons nobody sells. Each of the eight teachers knows where one is (Ivo Thaw, Nan Haddow and Wren Tolliver know of two), and each has a reason for asking you: talk to
   people, find out what it was, win a contract or hunt something down, and it's yours. A weapon you've earned this way is
   "storied" (you know where it came from) and hits harder for it, so a quest is worth doing even for one you already have.

   A quest is a list of steps, one after another. `hero.quests` keeps how many of each are done; the first step is always
   being asked, so a quest that's been turned down (or never heard) isn't in there at all.

   (How people talk is in STORY.md. What the hunted do in a fight is in world/hunt.ts.) */
import { pellWaiting } from './feather';
import { MAGIC } from './schools';
import { plusSnacks, type PetKind, type SnackId } from './pets';
import { PET_HUNTS, PET_QUESTS } from './petquests';
import { RANKS } from './ranks';
import type { ContractDef, Element, Hero, HuntDef, OutfitId, QuestId, StaffId, Who } from './types';

/** Who can be talked to: a teacher, or somebody with a stall; or Hob Merriweather, once he's down off the roof. */
export type { Who } from './types';
export type { QuestId };
export interface Gift {
  staff?: StaffId;
  outfit?: OutfitId;
  gold?: number;
  /** A friend, for good; and what to feed it. */
  pet?: PetKind;
  snacks?: Partial<Record<SnackId, number>>;
}
export type Step = { goal: string; gives?: Gift } & ({ kind: 'talk'; who: Who; lines: string[] } | { kind: 'meet'; pet: PetKind; lines: string[] } | { kind: 'win' | 'hunt'; contract: string });
export interface QuestDef {
  id: QuestId;
  name: string;
  /** What it's about, for the board and the notebook. */
  about: string;
  /** What it leads to: a weapon, or a pet. */
  staff?: StaffId;
  pet?: PetKind;
  /** The rank it's offered at. */
  rank: number;
  /** Which teacher asks, when it isn't the one it's named after; and what they have to have had from you first. */
  from?: Element;
  /** ...or whoever does, if it's none of them. */
  by?: Who;
  after?: QuestId;
  /** It tells what Selwyn does at Drakmoor Gate (that mages gave the nations those weapons, and meant them to fight), so nobody asks it of you till you've heard it from her. */
  told?: true;
  /** What they say if you drop in while you're on it (true however far you've got). */
  still: string;
  steps: Step[];
}

const talk = (who: Who, goal: string, lines: string[], gives?: Gift): Step => ({ kind: 'talk', who, goal, lines, gives });
const win = (contract: string, goal: string): Step => ({ kind: 'win', contract, goal });
const hunt = (contract: string, goal: string, gives?: Gift): Step => ({ kind: 'hunt', contract, goal, gives });

export const QUESTS: Record<QuestId, QuestDef> = {
  wind: {
    id: 'wind',
    name: 'The Lesson Plan',
    about: 'Wren Tolliver’s lesson plan for the whole of next term blew out of a window, and the pages came down all over the city. Wren would like them back, and has something good put by for whoever finds them.',
    staff: 'galefans',
    rank: 0,
    still: 'Any sign of my lesson plan? I’ve had to teach the whole morning from memory. We did ducks.',
    steps: [
      talk('wind', 'Talk to Wren Tolliver at the Weathercock.', [
        'Oh, thank goodness, somebody with legs. You know my lesson plan? I had it this morning, and then I opened a window.',
        'It’s got the whole of next term in it, and my shopping, and a drawing of a duck I was quite pleased with.',
        'It’ll have come down somewhere in the city. Would you have a look for me? I’ll owe you one. I’ll owe you a really good one.',
      ]),
      talk('bim', 'Ask Bim at the Changing Room if any paper has blown in.', [
        'Paper? Yes, it came straight in the door while I was halfway through turning somebody into a knight. It stuck. You can still read “duck” on his breastplate.',
        'That’s only half of it, mind. The other half went up. I watched it go, right over the Lightning House.',
        'And if you find the page with the shopping on, tell Wren I’ve still got some of that thread. It’s on there twice.',
      ]),
      talk('storm', 'Ask Jory Flint at the Lightning House what went over the roof.', [
        'That was a lesson plan? I thought it was a kite! It went up past my lightning rod, and the biggest bolt I’ve seen all year came down and hit it.',
        'It’s mostly ash now, sorry. There was one page that got away, though. It went over the wall, out towards the border.',
        'I’d look up the banner poles. Things always end up on a banner pole.',
      ]),
      win('border', 'Win the Border Skirmish, and look for the last page up the banner poles.'),
      talk(
        'wind',
        'Take the last page back to Wren Tolliver.',
        [
          'You found it! And it’s the duck! Oh, that’s the only page I really needed.',
          'Right, I said I’d owe you one. These were my teacher’s. She used to turn a whole rank of soldiers over with them, and then go round and apologise to each of them.',
          'I’ve always been a bit scared of them, if I’m honest. They open by themselves if you leave a window ajar.',
          'Be careful with the left one. It’s got a temper.',
        ],
        { staff: 'galefans', gold: 100 },
      ),
    ],
  },
  fire: {
    id: 'fire',
    name: 'Second Place',
    about: 'Six years ago Odile Marrow bet a pair of stone gauntlets on a pit fight, and lost. The champion who won them is still wearing them, and Odile wants them back.',
    staff: 'titanfists',
    rank: 0,
    still: 'Have you got my gauntlets yet? No, no, take your time. I’ve only been waiting for six years.',
    steps: [
      talk('fire', 'Talk to Odile Marrow at the Kiln.', [
        'Do you gamble? Don’t. I had a pair of gauntlets once. They were stone, with a fire in each fist, and I bet them on myself in a pit fight and came second.',
        'There were only two of us in it.',
        'He’s called Grusk, and he’s still got them on. Would you go and get them back for me? I’d go myself, but he’d be so nice about it.',
      ]),
      talk('orla', 'Ask Orla about Odile’s gauntlets.', [
        'Odile’s gauntlets? I’ve re-riveted those twice. I know exactly how they come off, and it isn’t by pulling.',
        'There’s a catch on the left wrist. He won’t know about it. I put a tag on everything I sell, and nobody has ever read one.',
        'So he can’t get them off, can he? He’ll have had them on for six years. I should think he’s quite cross by now.',
      ]),
      hunt('pit', 'Find Grusk at the fighting pits in the red sands, and go for the catch.'),
      talk(
        'fire',
        'Bring the gauntlets back to Odile Marrow.',
        [
          'You got them! And how was he? Was he nice about it? He was, wasn’t he. That’s so annoying.',
          'No, no, you keep them. I’ve just remembered what they did to the last kitchen, and I’ve only just finished paying for this one.',
          'Mind the thumbs. They stay hot for a good hour after you’ve stopped.',
        ],
        { staff: 'titanfists', gold: 100 },
      ),
    ],
  },
  earth: {
    id: 'earth',
    name: 'Something Warm',
    about: 'Nan Haddow has a staff made of living rock that used to belong to her mother. The coal that kept it warm has gone, and Nan thinks something took it.',
    staff: 'stoneheart',
    rank: 1,
    still: 'There you are, love. I’ve put a blanket round Mother’s staff, but it’s still as cold as anything without that coal.',
    steps: [
      talk('earth', 'Talk to Nan Haddow in the Undercroft.', [
        'Sit down, love, I want to ask you something, and I don’t ask people for things very often.',
        'There’s a staff in the back that was my mother’s. It’s living rock. It used to be warm, and it’d shuffle about at night and knock the pans off the wall.',
        'It’s gone cold on me. The coal’s gone out of it. I think something took it, and I think I know what, but I’d like Odile to tell me I’m wrong.',
      ]),
      talk('fire', 'Ask Odile Marrow at the Kiln about the coal.', [
        'A coal that burns inside living rock? That’s a hearthstone. You can’t light one of those. Believe me, I’ve tried, that’s what happened to the ceiling.',
        'They don’t go out, either. So it’s still burning somewhere, and I’d bet you something’s sitting on it to keep warm.',
        'Try the marsh. There’s been steam coming up past the bridge all winter. I’d been assuming that was my fault.',
      ]),
      hunt('bramble', 'Go to the marsh, past the bridge, and find out what’s sitting on the coal.'),
      talk(
        'earth',
        'Take the coal back to Nan Haddow.',
        [
          'You’ve got it! Oh, it’s still warm. Pop it in the top there, love, and mind your fingers, it nips.',
          'And it was out there all on its own? For a hundred years? Oh, that’s no good. I’ll take some soup out to the marsh on Sunday.',
          'You have the staff. No, I mean it, I’m too old to chase it round the kitchen. It likes being talked to, so say good morning to it.',
        ],
        { staff: 'stoneheart', gold: 250 },
      ),
    ],
  },
  storm: {
    id: 'storm',
    name: 'The One That Missed',
    about: 'A bolt of lightning over Frostmark Pass turned in the air and went to somebody else. Jory Flint wants to know who’s up there, and why it likes them better.',
    staff: 'skypiercer',
    rank: 1,
    still: 'Found out who’s up there yet? I stood out on the roof all night, and nothing hit me. Nothing! It’s like it’s forgotten me!',
    steps: [
      talk('storm', 'Talk to Jory Flint at the Lightning House.', [
        'You know I’ve been hit by lightning eleven times? I want to tell you about the bolt that missed.',
        'I was up at Frostmark Pass with my lightning rod in the air, minding my own business. The bolt came down, and then it turned! It went off sideways over the ridge, to somebody else!',
        'Somebody up there is better at catching lightning than I am, and it’s been bothering me for a year. Ivo grew up near there. Would you ask him? He says I’m too loud.',
      ]),
      talk('frost', 'Ask Ivo Thaw in the Stillwater Rooms who’s up on the ridge.', [
        'Well, he is too loud. Shut the door, please.',
        'That’ll be Captain Harrow, who held that pass in my grandmother’s day. When the war finished they sent word for everyone to come down, and nobody thought to tell Harrow.',
        'You can still see a light up there when there’s a storm on. It’s someone standing on the ridge with a spear in the air, waiting to be relieved. We used to leave bread out.',
        'I don’t think Harrow will come down for being asked. But I’ve always thought that somebody ought to go up.',
      ]),
      hunt('ridge', 'Climb to the ridge over Frostmark Pass and relieve Captain Harrow.'),
      talk(
        'storm',
        'Tell Jory Flint what was on the ridge.',
        [
          'Sixty years? In all that weather? And I thought I was keen.',
          'Is that the spear? Can I hold it? No. No, you’re right. I’d get hit by lightning again, and that’d be twelve.',
          'You’d better keep it, then. It’s your watch now, isn’t it? If it starts humming, just hold it a bit further away from your face.',
        ],
        { staff: 'skypiercer', gold: 250 },
      ),
    ],
  },
  light: {
    id: 'light',
    name: 'Nobody in the Glass',
    about: 'Every mirror on Amity Bell’s side of the plaza has gone missing, and so has the great Dawnglass from the school hall. Somebody’s been collecting them.',
    staff: 'dawnmirror',
    rank: 1,
    still: 'Good morning! Have you found the Dawnglass? One of the little ones drew me a picture of my hair, and I really hope it’s wrong.',
    steps: [
      talk('light', 'Talk to Amity Bell in the Morning Room.', [
        'Good morning! Can I ask you something odd? How do I look? No, really, I’ve no idea. I haven’t got a mirror. Nobody on this side of the plaza has, they’ve all gone.',
        'The big one’s gone from the hall, too. The Dawnglass. It had kept a bit of every sunrise since the place was built, and I used to do my hair in it.',
        'I’d go and look for it, but I’ve got the little ones all week. Would you ask around for me? Try Bim first. Nobody knows more people who care what they look like.',
      ]),
      talk('bim', 'Ask Bim at the Changing Room about the missing mirrors.', [
        'Mine went on Tuesday. I’ve been telling people what they look like instead, and it isn’t going well.',
        'I’ve got one customer, up at the old ruins, who only ever comes in after dark. He’s had nine faces off me and brought back every one. He says he can’t tell if they suit him.',
        'Do you know, I’ve never once seen him in the glass? I always thought I’d hung it at a funny angle.',
      ]),
      hunt('glass', 'Call on Bim’s customer at the old ruins, after dark.'),
      talk(
        'light',
        'Take the Dawnglass back to Amity Bell.',
        [
          'You’ve found it! Oh. Oh no. Has my hair been like this the whole time? Did everyone know?',
          'I think you should have it, actually. I got on much better when I was guessing, and the little ones liked the bow.',
          'It gives back whatever you put in, so stand behind it if anyone’s cross with you. And smile at it in the mornings, it’s used to that.',
        ],
        { staff: 'dawnmirror', gold: 250 },
      ),
    ],
  },
  shadow: {
    id: 'shadow',
    name: 'With the Compliments of the City',
    about: 'Mr. Sallow can hear a sword calling from under the floor of the Long Dark. It hasn’t been fed for a long time, and nobody can say whose it was.',
    staff: 'demonblade',
    rank: 1,
    told: true,
    still: 'I can still hear that sword at night. I’ve tried humming over it. Please be careful, won’t you?',
    steps: [
      talk('shadow', 'Talk to Mr. Sallow in the Long Dark.', [
        'Have you got a minute? I’ve been hearing something under the floor at night, and it isn’t the pipes.',
        'It’s a sword. It’s calling out, the way they do when they haven’t been fed. I used to be able to tell you which was which, and I don’t know this one at all.',
        'I don’t want to worry anybody. But would you ask Scribe Pell if there’s a black sword written down somewhere? Say it’s for me.',
      ]),
      talk('arcane', 'Ask Scribe Pell at the Gilded Grimoire about a black sword.', [
        'A black sword. There’s nothing under B, and nothing under S. Hang on, there’s something here under K, and somebody’s crossed it out.',
        'They’ve crossed it out very hard. You can still read it from the back, though, if you hold it up to the window. “To the King of Karrow, one sword, as a gift. You’ve won. The mages surrender.”',
        'I’ve worked here for thirty years and I’ve never heard of a Karrow. There are four kingdoms. Everybody knows there are four.',
        'Orla might know the sword, even if she doesn’t know the king. And could I have that page back when you’re done? I’m not supposed to have shown you.',
      ]),
      talk('orla', 'Ask Orla about the King of Karrow’s sword.', [
        'Where did you hear about that? My gran used to tell us that one to make us go to bed.',
        'In those days every nation hunted mages. So the mages told the King of Karrow that he’d won, and gave him a sword to prove it. He was so pleased with it that he never asked why they’d made it so good.',
        'It was the best sword anyone ever made. You could win any fight you liked with it, and all it wanted was feeding. So the king fed it his enemies, and then he ran out of enemies.',
        'So he fed it Karrow. He fed it nearly every town he had, till there wasn’t enough left to call a country.',
        'It wasn’t the sword that got him, though. My gran said it was a mage, and by the morning there was somebody new in his chair, and a new name for what was left. That’s why you won’t find Karrow on a map. She’d never say what the new name was.',
        'They buried him in his armour and called him the Hollow King. You’ll have seen that name up on the Contract Board. If I wanted to know where the sword went, I’d start with him.',
      ]),
      win('crypt', 'Win the Crypt of the Hollow King, and see what he was buried with.'),
      talk('shadow', 'Tell Mr. Sallow what was in the Hollow King’s tomb.', [
        'An empty scabbard. Oh dear. And the lid was broken from the inside, you said?',
        'Then it isn’t lost, it’s got up. You can’t feed something a whole kingdom and expect it to go on being a sword. It’ll have a mouth by now. I expect it’s got legs.',
        'I can still hear it at night, saying its name, but it’s a long way off now. It calls itself Karrowmaw. It’s gone back to the last place it ate, because it can’t think of anywhere else to go.',
        'You don’t have to do this, you know. But if you’re going to, have something to eat first. Here, take two.',
      ]),
      hunt('karrow', 'Go to what’s left of Karrow, and put an end to Karrowmaw.', { staff: 'demonblade' }),
      talk(
        'shadow',
        'Go back to Mr. Sallow.',
        [
          'You’ve got it on your back, haven’t you? I can hear it. Well, I can’t, and that’s the thing, it’s gone quiet. I’m sorry to say I think it likes you.',
          'There were clothes with it as well. I’ve given them a wash for you. The tail came up lovely.',
          'I keep thinking about that page of Pell’s. It says that the mages surrendered, but it wasn’t a surrender at all. Somebody gave the king that sword because they knew what it would do to him. And it was a mage. It was one of us.',
          'I’ve let my tea go cold. Off you go. And please don’t feed it anybody you know.',
        ],
        { outfit: 'hellkin', gold: 400 },
      ),
    ],
  },
  frost: {
    id: 'frost',
    name: 'Keep the Tea Warm',
    about: 'Forty years ago the last archmage went up to the old barrow to shut something in, and asked Ivo Thaw to keep the tea warm. Somebody ought to go and look.',
    staff: 'archstaff',
    rank: 2,
    still: 'I made the pot again this morning. I’ll go on making it till somebody can tell me what happened to her.',
    steps: [
      talk('frost', 'Talk to Ivo Thaw in the Stillwater Rooms.', [
        'Sit down. I’ll tell you this quickly, while I’m still in the mood to.',
        'Magacia used to have an archmage. The last one was called Hesper Vane, and she taught me. Forty years ago she went up to the old barrow to shut something in, and she told me to keep the tea warm.',
        'I’ve made a pot every morning since. I’m not a fool, I know what forty years means. I’d just like somebody to go and look, so that I can stop.',
      ]),
      win('nest', 'Win the Frozen Barrow, and look for any sign of the archmage.'),
      talk('arcane', 'Ask Scribe Pell to read what was written on the barrow door.', [
        'You copied this off a door? Your handwriting’s dreadful. Let me see. “Do not let it out.” And then underneath, a bit smaller, “I mean it, Ivo.”',
        'She’s shut it in with her own staff, look, straight through the lock. That’s why it’s held for forty years, and I’m afraid that’s why it’s starting to go. They run down in the end, like candles.',
        'If you’re going to go in, I’d go in soon. Does he know about the second bit? You should tell him about the second bit.',
      ]),
      hunt('warden', 'Go through the barrow door, and deal with what the archmage shut in.'),
      talk(
        'frost',
        'Take the staff back to Ivo Thaw.',
        [
          'So that’s that, then. And she wrote my name on it. She never could let a thing go without having the last word.',
          'It’s hers, and it ought to be out in the weather with somebody. It’d only sit in a cupboard with me. She’d have liked you, and she didn’t like many people.',
          'I think I might have coffee tomorrow.',
        ],
        { staff: 'archstaff', gold: 500 },
      ),
    ],
  },
  clans: {
    id: 'clans',
    name: 'They Said No',
    about: 'Ivo Thaw went up to the barrow to pay his respects, and found another door at the back of it. There’s old Clan writing on it, a lot of names, and something very cold behind.',
    staff: 'winterkeep',
    rank: 2,
    from: 'frost',
    after: 'frost',
    told: true,
    still: 'I keep thinking about that second door. I’ve still got chalk all over my good coat from it. Let me know what you find, won’t you?',
    steps: [
      talk('frost', 'Talk to Ivo Thaw in the Stillwater Rooms.', [
        'I went up to the barrow. I thought I should see where Hesper finished up. She was my teacher, you remember. I took her a flask of tea.',
        'We had it wrong, you know. That thing you fought wasn’t what she’d shut in. She’d left it there on guard. There’s another door, right at the back, and that’s the one she was worried about.',
        'It’s much older than she was. It’s covered in Clan writing, and I can’t read a word of it, so I took a rubbing. Would you show it to Scribe Pell for me?',
      ]),
      talk('arcane', 'Ask Scribe Pell to read the writing from the second door.', [
        'This is three hundred years old, from when all four nations were hunting mages. It starts, “The mages have surrendered. They sent our chief an axe, and they said it would win us any fight.”',
        'Then it says, “We asked what it eats. They would not tell us. So we said no.”',
        'The rest of it is names. I’ve counted them, and there are three hundred and twelve. I think these are the people who’re buried behind that door.',
        'I don’t understand why saying no would kill anybody, though. Orla’s family have been smiths since before Magacia was built. She might know.',
      ]),
      talk('orla', 'Ask Orla about the axe the Clans turned down.', [
        'So that’s where it went. My gran knew about that axe. It was called Winterkeep, and it was made the same way as the sword that ruined Karrow, a country that isn’t there anymore. You feed it people, and it wins your wars.',
        'You can’t melt a thing like that, and if you throw it away, somebody finds it. The Clans were losing badly by then. Sooner or later, one of them would’ve picked it up.',
        'So the chief had it carried into the barrow, and she sat down in front of it so nobody could get past her. Her name was Hild. The whole clan went in after her, and they shut the door behind them.',
        'It was never fed, not once. Gran said it changed, being shut in with them for all that time. It doesn’t eat people. It just keeps them where they are.',
        'If that door’s giving out, then somebody will get that axe. I’d rather it was you. You’ll have to ask her for it, though, and I don’t think she’ll say yes straight away.',
      ]),
      hunt('hild', 'Go through the second door, and ask Chief Hild for the axe.'),
      talk(
        'frost',
        'Tell Ivo Thaw what was behind the second door.',
        [
          'She just gave it to you? After three hundred years? You must have said the right thing. Or you didn’t say the wrong one.',
          'All four nations were offered something like that, and the Clans were the only ones who asked what it would cost. I’m from the Clans myself, and nobody ever told me. I’d have been a lot politer to them.',
          'I’m going to have those names cut again, properly, where people can see them. You look after the axe. When it’s quiet, I think you can hear them.',
          'I’ve put the kettle on, by the way. Old habits.',
        ],
        { staff: 'winterkeep', gold: 500 },
      ),
    ],
  },
  gate: {
    id: 'gate',
    name: 'Bread for Drakmoor',
    about: 'Nan Haddow’s sister cooks for the gatekeepers in Drakmoor. The gate’s been shut ever since the siege, nobody can get it open, and the city’s running out of food.',
    staff: 'holdfast',
    rank: 3,
    from: 'earth',
    after: 'earth',
    told: true,
    still: 'I haven’t heard from Bess, love. I’m baking for that gate opening, so there’ll be a cart ready when it does.',
    steps: [
      talk('earth', 'Talk to Nan Haddow in the Undercroft.', [
        'I’ve got a sister in Drakmoor, love. Bess. She cooks for the gatekeepers, and I’ve sent her a cart of bread every month for thirty years.',
        'This month the cart came back, and all the bread was still on it. The great gate’s shut, and it won’t open. It won’t open for carts, and it won’t open for anybody.',
        'Drakmoor can’t grow enough to feed itself. If that gate stays shut, there’s a whole city in there that’s going to starve.',
        'Orla’s family made half the iron in that country. Would you go and ask her what’s wrong with it?',
      ]),
      talk('orla', 'Ask Orla why Drakmoor’s gate won’t open.', [
        'There’s no lock on that gate. There’s a chain, and there’s a great iron weight on the end of it, and the weight’s what holds it shut.',
        'My gran got a good look at it once. She said it isn’t a weight at all. It’s a flail, and it’s called Holdfast. A king of Drakmoor was given it three hundred years ago, and it was made the same way as the sword that ruined Karrow, a country that isn’t there anymore.',
        'It keeps the sword and the helmet of everybody it beats, so every fight makes it heavier. In the end nobody could lift it. So they hung it on the gate, and they thought that was the end of it.',
        'But it still needs feeding. All of them do. If nobody’s been using it, then what’s it been eating? Ask Scribe Pell. Drakmoor writes everything down.',
      ]),
      talk('arcane', 'Ask Scribe Pell for Drakmoor’s records about the gate.', [
        'Drakmoor’s records! They’re wonderful. They never throw anything away. Here we are: “Keepers of the Gate”. It’s a list of everybody who’s ever looked after that chain.',
        'Oh. Oh, that’s not good. There’s a new gatekeeper every year, for nearly three hundred years. None of them ever retired. It just says “died at the gate”, over and over.',
        'That’s how it’s been fed. Whoever holds the chain, it takes them, a little bit at a time. And I don’t think anybody up there’s noticed. They only think it’s an unlucky job.',
        'The last one’s different, though. His name’s Dunstan, and he’s been there for nineteen years. There’s a note here from last month. It says, “He won’t let go of the chain, and he won’t let us near him.”',
        'I think he’s worked it out. If he never lets go, it can’t have anybody else.',
      ]),
      hunt('chainhouse', 'Go to Drakmoor’s gate, and get the chain away from Dunstan.'),
      talk(
        'earth',
        'Tell Nan Haddow that the gate’s open.',
        [
          'Bess wrote to me! The gate’s wide open, and the carts are going in. She says the line for bread goes all the way around the square.',
          'And there’s a big quiet man sitting by her oven. He keeps opening and closing his hands. She’s told him that he’s staying for as long as he likes.',
          'Nineteen years, love. He did that so nobody else would have to, and he never told a soul. Somebody should’ve asked him.',
          'You keep hold of that flail, so nobody hangs it on a gate again. And if it ever feels like it’s the one keeping hold of you, put it down and come and have some soup.',
        ],
        { staff: 'holdfast', gold: 500 },
      ),
    ],
  },
  league: {
    id: 'league',
    name: 'A Piece Each',
    about: 'Wren Tolliver’s hometown is being pulled down by roots, and everybody in it’s too tired to get out of bed. It all started with a piece of wood that’s been in the town hall for three hundred years.',
    staff: 'commonwood',
    rank: 3,
    from: 'wind',
    after: 'wind',
    told: true,
    still: 'My aunt’s written again. She fell asleep halfway through the letter. Please hurry, if you can.',
    steps: [
      talk('wind', 'Talk to Wren Tolliver at the Weathercock.', [
        'I need some help, and for once I haven’t lost anything. It’s about the town I grew up in. It’s called Larkwell, it’s in the Verdane League, and my aunt’s the mayor.',
        'She sent me this box. There’s an old piece of wood in it, and a note that says, “Please get this away from us.” I left it on my table last night, and by this morning it had put roots through the floor.',
        'She says there are roots like that all over Larkwell, and they’re pulling the houses down. Everybody who lives there is tired all the time, too. Some of them can’t get out of bed.',
        'It’s been in the town hall for three hundred years, and nobody remembers what it is. Would you take it to Scribe Pell, and find out?',
      ]),
      talk('arcane', 'Ask Scribe Pell what the piece of wood is.', [
        'Oh, I know what this is! It’s been sawed, look, here and here. It’s a quarter of a ring. It’s in the League’s council papers from three hundred years ago, when all four nations were hunting mages.',
        'The League had a giant tree in a town called Elderhay, and all its towns used to meet there. Then the mages surrendered. They offered to make a weapon out of the heart of that tree. It would win any fight, and nobody else would have one.',
        'It was Elderhay’s tree, so the mayor had to decide. That was Rowan Ashdown. Ashdown said yes, they cut the tree down, and the mages made a throwing ring out of it. They called it Commonwood, because it was meant to belong to everybody.',
        'Then the towns couldn’t agree on who should look after it. None of them trusted the others with it. So they sawed it in four, and each town took a piece home: Larkwell, Threeferry, Corncross and Elderhay.',
        'It doesn’t say why it would start growing. Orla makes weapons here in the city, and her family know about things like this. Try her.',
      ]),
      talk('orla', 'Ask Orla why the piece of wood is growing roots.', [
        'My gran told me about this ring. It was made the same way as the sword that ruined Karrow, a country that isn’t there anymore. It wins your wars for you, and it lives on people. I don’t think anybody told the League about that part.',
        'Sawing it up didn’t stop it. Every piece has been living off its own town, a little bit at a time. That’s why everybody in Larkwell’s so tired.',
        'And the roots are the four pieces looking for each other. They want to be one ring again, and they’ll pull down every town in between to do it. So bring me all four, and I’ll put it back together. Then it can leave those people alone.',
        'You’ve got Larkwell’s piece already. I’d start with Threeferry. They’ll trade you anything for anything over there, and what they want is for somebody to clear the dead off the marsh road.',
      ]),
      win('bog', 'Win Marsh Road Bones, and Threeferry will trade you its piece.'),
      hunt('nightwatch', 'Go to Corncross, and get its piece from Captain Fennick.'),
      hunt('elderhay', 'Go to Elderhay, and get the last piece from Mayor Ashdown.'),
      talk('orla', 'Take all four pieces to Orla.', [
        'Is that all four? Hold it still for me. I’m going to pin it together with bronze.',
        'There. Did you see that? It’s put out a leaf. It’s stopped pulling, too. I think that’s all it wanted.',
        'So Rowan Ashdown was still there, after all this time, trying to grow that tree back. Well, it’s made from the heart of it. If you throw it as hard as you can, I think it might grow again, for a minute or so.',
        'It’ll still want feeding, like all of them do. But if you’re out there fighting with it, it won’t need anybody’s town. Go and tell Wren.',
      ]),
      talk(
        'wind',
        'Tell Wren Tolliver that the ring’s in one piece.',
        [
          'I just got a letter from my aunt! All the roots in Larkwell dried up in one night, and everybody’s out of bed. She says they’re having a dance, because nobody’s sleepy.',
          'All four towns want to know who’s got the ring now. I was worried about that. None of them would ever let one of the others have it.',
          'So I told them it’s you, and that you’re not from any of them. They held a vote, and all four said yes. My aunt says it’s the first thing they’ve agreed on in three hundred years.',
          'So it’s yours. And if you do get that tree to grow, please don’t do it in here. I’ve only just had the floor fixed.',
        ],
        { staff: 'commonwood', gold: 500 },
      ),
    ],
  },
  arcane: {
    id: 'arcane',
    name: 'Two Hundred Years Overdue',
    about: 'A book that nobody wrote is two hundred and six years overdue. Scribe Pell thinks it’s time somebody went round to ask for it.',
    staff: 'abyssbook',
    rank: 2,
    still: 'Still no book? I’ve written Mortimer another letter. That makes four hundred and twelve.',
    steps: [
      talk('arcane', 'Talk to Scribe Pell at the Gilded Grimoire.', [
        'You’re not squeamish about fines, are you? I’ve got a book out that’s two hundred and six years overdue.',
        'It’s the Abyssal Grimoire. Nobody wrote it. It turned up on the shelf one morning with a stamp already in it, and some fool lent it out.',
        'I’ve sent letters. We’ve all sent letters. I think it’s time somebody went round. The card just says “Mortimer, crypts”, so I’d ask Sallow.',
      ]),
      talk('shadow', 'Ask Mr. Sallow in the Long Dark if he knows a Mortimer.', [
        'Oh, Mortimer! Is he still going? His name’s in the register for the evening class. It’s in there for about a hundred and fifty years.',
        'He took a book out to finish one chapter before bed. But that one writes itself a new chapter whenever you get near the end, so he’s never been to bed.',
        'He’ll be at the back of the ruins with a candle. Be kind to him if he’ll let you, won’t you? He’s only tired.',
      ]),
      hunt('overdue', 'Find Mortimer at the back of the ruins, and get the book back.'),
      talk(
        'arcane',
        'Take the Abyssal Grimoire back to Scribe Pell.',
        [
          'Thank you. Now, the fine comes to eleven thousand gold, and I don’t suppose he had it on him. No. Well, I’ve waited this long.',
          'You’d better take it out yourself. No, properly, you have to sign here. If it’s on loan then it isn’t on my shelf, and if it isn’t on my shelf it can’t look at me.',
          'It’s due back in two weeks. That was a joke. Please don’t bring it back.',
        ],
        { staff: 'abyssbook', gold: 500 },
      ),
    ],
  },
  ...PET_QUESTS,
};
export const QUEST_LIST = Object.values(QUESTS);
/** Whose it is: the teacher who asks. */
export const giver = (q: QuestDef): Element => q.from ?? (q.id as Element);
/** Who you'd actually go and see. */
export const asker = (q: QuestDef): Who => q.by ?? giver(q);
/** The quest that leads to a weapon, or an outfit. */
export const questFor = (id: string): QuestDef | undefined => QUEST_LIST.find((q) => (!!q.staff && q.staff === id) || q.steps.some((s) => s.gives?.outfit === id));
/** What earning a weapon by its quest does for its power. */
export const STORIED = 0.08;

// ---------------------------------------------------------------------------------------------------------------------
// The hunted. Each is a contract of its own: something out there to put down, on a field that's like one you know. You go
// alone: it was you that was asked. (So there are fewer in the way than a raid of the same tier would send.)

const foe = (id: string, name: string, description: string, on: Pick<ContractDef, 'like' | 'biome' | 'tier' | 'employer' | 'level'>, h: HuntDef): ContractDef => ({
  id, name, description, kind: 'raid', ...on, rank: 0, allies: 0, enemies: 2 + on.tier, reserves: 2,
  pay: [0, 120, 260, 520, 900][on.tier], xp: 5 * Math.round((20 + 3 * on.level + 0.2 * on.level ** 2) * 0.8), hunt: h,
});
export const HUNTS: ContractDef[] = [
  foe('pit', 'The Red Pit', 'Grusk has been champion here for six years, and he can’t take his gloves off. He’s expecting somebody.', { like: 'dunes', biome: 'desert', tier: 1, level: 5, employer: 'drakmoor' }, {
    name: 'Grusk', element: 'fire', model: 'orcBrute', as: 'champion', scale: 1.9, hp: 80, moves: ['ring', 'lines'], at: [24, -50], seek: 'Grusk is in the pit, among the old ribs', sign: '#ff8a4a',
    hello: ['Did Odile send you? Is she well? Tell her I can’t open doors!', 'We’ll still have to fight, though. There’s a crowd, and I can’t let them down.'],
    half: ['Oh, that was good! You’re really good! Do that again!'],
    end: ['They’re off! Look at my hands! I’d forgotten I had thumbs!'],
  }),
  foe('bramble', 'Past the Bridge', 'Steam’s been coming up off the marsh all winter. Something’s sitting on Nan’s coal.', { like: 'bog', biome: 'plains', tier: 2, level: 12, employer: 'verdane' }, {
    name: 'The Bramble King', element: 'earth', model: 'plantWarrior', as: 'warlord', scale: 2.3, hp: 115, moves: ['marks', 'lines', 'grasp'], at: [1, -54], seek: 'Follow the steam, over the bridge', sign: '#eef6f4',
    hello: ['It’s mine. It’s warm. I was cold for a hundred years.', 'You’ve got a fire at home, haven’t you? Go and sit by that one!'],
    half: ['No! It’ll go dark again!'],
    end: ['Oh. Is it winter already?'],
  }),
  foe('ridge', 'The Ridge', 'There’s somebody up there with a spear in the air, and there has been for sixty years.', { like: 'pass', biome: 'snow', tier: 2, level: 14, employer: 'frostmark' }, {
    name: 'Captain Harrow', element: 'storm', model: 'blackKnight', as: 'warlord', scale: 1.8, hp: 115, moves: ['marks', 'ring', 'marks'], at: [-2, -50], seek: 'Climb to the spear on the ridge', sign: '#b79cff',
    hello: ['Halt! Who goes there? Are you the relief?', 'You’re very late. I’ll have to be sure you can hold it.'],
    half: ['Good! Again! They’ll come at you harder than this!'],
    end: ['That’ll do. It’s your watch now.', 'Would it be all right if I sat down?'],
  }),
  foe('glass', 'Four Hundred Mirrors', 'Bim’s most particular customer lives up here. He doesn’t get many callers.', { like: 'crypt', biome: 'ruins', tier: 2, level: 16, employer: 'aurelia' }, {
    name: 'Count Vesper', element: 'light', model: 'vampire', as: 'knight', scale: 1.5, hp: 110, moves: ['lines', 'grasp', 'marks'], at: [0, -52], seek: 'The Count is at home, in the ruined church', sign: '#fff0b8',
    hello: ['Good evening. You’re not Bim.', 'I’ve got four hundred and twelve mirrors, and I’m not in any of them. Do you know what that does to a person?'],
    half: ['Is my hair all right? Be honest. No, don’t!'],
    end: ['You could have just told me I looked nice.'],
  }),
  foe('karrow', 'What’s Left of Karrow', 'It was a kingdom once. Whatever ate it has gone back there.', { like: 'crypt', biome: 'ruins', tier: 3, level: 30, employer: 'aurelia' }, {
    name: 'Karrowmaw', element: 'shadow', model: 'karrow', as: 'warlord', scale: 2.5, hp: 110, moves: ['marks', 'ring', 'grasp', 'lines'], at: [0, -52], seek: 'Karrowmaw is in what’s left of the church', sign: '#a35ae0',
    guards: { name: 'Sworn King', say: 'Get up, my kings. There’s somebody at the door.', tell: 'The kings take your hits for Karrowmaw! Hit hard enough and it goes right through.' },
    hello: ['Another one. They always send me one more.', 'I was a gift, did they tell you that? Somebody tied a ribbon on me.'],
    half: ['I ate a whole kingdom, and I never once felt full!'],
    end: ['Pick me up, then. Go on. You’ll be hungry by the morning.'],
  }),
  foe('warden', 'Behind the Barrow Door', 'Hesper Vane shut something in here forty years ago, and her staff’s nearly run down.', { like: 'nest', biome: 'snow', tier: 3, level: 22, employer: 'frostmark' }, {
    name: 'The Barrow Warden', element: 'frost', model: 'frostGolem', as: 'warlord', scale: 2.5, hp: 95, moves: ['ring', 'marks', 'grasp'], at: [0, -34], seek: 'Find the barrow door', sign: '#8fdcff',
    guards: { name: 'Lost Patrol', say: 'Come and help me with the door, all of you.', tell: 'The lost patrol’s taking your hits for him! Hit hard enough and it goes right through.' },
    hello: ['She said she’d only be a minute.', 'I’ve counted all of them. Are you her?'],
    half: ['You’re very warm. Please stop it.'],
    end: ['She isn’t coming back, is she?'],
  }),
  foe('hild', 'Behind the Second Door', 'Three hundred and twelve people went into the barrow to keep something shut in there. They’re still doing it.', { like: 'nest', biome: 'snow', tier: 3, level: 36, employer: 'frostmark' }, {
    name: 'Chief Hild', element: 'frost', model: 'barbarian', as: 'champion', dye: '#a9dcf6', holds: 'winterkeep', scale: 2.1, hp: 105, moves: ['lines', 'ring', 'marks', 'grasp'], at: [0, -34], seek: 'Find the second door, at the back of the barrow', sign: '#bdf0ff',
    guards: { name: 'Hild’s Clan', say: 'On your feet, everyone. Somebody’s come for it.', tell: 'Her clan takes your hits for Chief Hild! Hit hard enough and it goes right through.' },
    hello: ['Put it down. I don’t care who you are, we said no.', 'My people could have won with this, and I let them lose. You’re not having it.'],
    half: ['You haven’t asked me what it does. Everybody asks that first.'],
    end: ['All right. You carry it, then.', 'We’ll come if you need us. We’re all still here.'],
  }),
  foe('chainhouse', 'The Weight on the Gate', 'Drakmoor’s great gate won’t open. The man who looks after the chain hasn’t let go of it for nineteen years.', { like: 'gate', biome: 'ruins', tier: 3, level: 38, employer: 'drakmoor' }, {
    name: 'Dunstan', element: 'earth', model: 'blackKnight', as: 'champion', dye: '#b9a58c', holds: 'holdfast', scale: 2.2, hp: 99, moves: ['ring', 'grasp', 'lines', 'ring'], at: [0, -7], seek: 'Go up the road to the great gate', sign: '#ff9a3c',
    guards: { name: 'Old Gatekeeper', say: 'Gatekeepers! Take hold of the chain with me!', tell: 'The gatekeepers take your hits for Dunstan! Hit hard enough and it goes right through.' },
    hello: ['The gate’s shut. Go home, please.', 'If I let go of this, it’ll take somebody else. So I’m not letting go.'],
    half: ['Don’t pull it! You don’t know what it does to people!'],
    end: ['It’s let go of me. Look, I can open my hands.', 'Can somebody open the gate now? Everybody’s hungry.'],
  }),
  foe('nightwatch', 'The Night Watch at Corncross', 'Captain Fennick has guarded Corncross’s piece of the ring for eleven nights without any sleep, because she doesn’t trust anybody else to do it.', { like: 'border', biome: 'plains', tier: 2, level: 32, employer: 'verdane' }, {
    name: 'Captain Fennick', element: 'wind', model: 'rogueHooded', as: 'knight', dye: '#3fae5a', scale: 1.9, hp: 112, moves: ['lines', 'ring', 'lines', 'marks'], at: [-8, -48], seek: 'Captain Fennick is in the watch camp, over the bridge', sign: '#9dea4e',
    hello: ['Stop there! Did Threeferry send you? Everybody wants our piece.', 'I’ve been awake for eleven nights looking after this. You’ll have to beat me for it.'],
    half: ['I wasn’t asleep! I was resting my eyes!'],
    end: ['All right, you win. Nobody can say I just gave it away.', 'You look after it now. I’m going to bed.'],
  }),
  foe('elderhay', 'The Last Mayor of Elderhay', 'Everybody left Elderhay a long time ago, except for the mayor who let the giant tree be cut down. Ashdown still has the last piece, and wants the other three.', { biome: 'plains', tier: 3, level: 40, employer: 'verdane' }, {
    name: 'Mayor Ashdown', element: 'earth', model: 'plantWarrior', as: 'warlord', dye: '#c9a25a', scale: 2.2, hp: 86, moves: ['marks', 'lines', 'grasp', 'marks'], at: [0, -45], seek: 'Mayor Ashdown is by the stump of the giant tree', sign: '#9dea4e',
    guards: { name: 'Elderhay Councilor', say: 'Councilors, please stand up. We’re taking a vote.', tell: 'The councilors take your hits for Mayor Ashdown! Hit hard enough and it goes right through.' },
    hello: ['You’ve brought the other three pieces. Give them to me, please.', 'I let them cut our tree down. If I have all four, I can grow it back.'],
    half: ['I know what it would do to the towns! I just want to see it again!'],
    end: ['Take it, then. I’ve held on to it for too long.', 'If you ever get it to grow, let people sit under it.'],
  }),
  foe('overdue', 'One More Page', 'Mortimer’s at the back of the ruins with a candle. He’s been about to go to bed for two hundred years.', { like: 'crypt', biome: 'ruins', tier: 3, level: 24, employer: 'aurelia' }, {
    name: 'Mortimer', element: 'shadow', model: 'necromancer', as: 'boneMage', scale: 1.7, hp: 85, moves: ['marks', 'grasp', 'lines', 'marks'], at: [0, -52], seek: 'Look for the candle, at the back of the ruins', sign: '#ffc46a',
    guards: { name: 'Footnote', say: 'Will you all deal with this, please? I’m reading.', tell: 'The footnotes take your hits for Mortimer! Hit hard enough and it goes right through.' },
    hello: ['Shh! I’m nearly at the end.', 'I’ve only got a page left. I’ve only ever got a page left.'],
    half: ['Don’t tell me what happens!'],
    end: ['Oh, thank goodness. Somebody’s shut it.'],
  }),
  ...PET_HUNTS.map(([id, name, description, on, h]) => foe(id, name, description, on, h)),
];

// ---------------------------------------------------------------------------------------------------------------------
// Where the mage has got to.

type Asked = Pick<Hero, 'quests' | 'tracked' | 'story' | 'housed'>;
/** The level they'd ask it of you at: a little short of whatever it is you'd be sent to put down. (The first few are for
    anybody, or there'd be nobody with a pet for you when you're first told about them.) */
export function askedAt(q: QuestDef): number {
  const first = q.steps.find((s) => s.kind === 'hunt');
  return q.rank ? Math.max(RANKS[q.rank].level, (first?.kind === 'hunt' ? HUNTS.find((h) => h.id === first.contract)!.level : 0) - 4) : 1;
}
export const readyFor = (hero: Pick<Hero, 'level' | 'rank'>, rank: number, q: QuestDef) => rank >= q.rank && (hero.level >= askedAt(q) || (hero.rank ?? 0) >= q.rank);
export const stepsDone = (hero: Asked, id: QuestId) => hero.quests?.[id] ?? 0;
export const questDone = (hero: Asked, id: QuestId) => stepsDone(hero, id) >= QUESTS[id].steps.length;
/** Whether it has to wait: for the story (see `told`), or, with the pets, till you've been shown where one would live. */
export const held = (hero: Asked, q: QuestDef) => (!!q.told && !hero.story?.revealed) || (!!q.pet && !hero.housed && !hero.story);
/** Whether they'd ask it of you yet. */
export const ripe = (hero: Asked & Pick<Hero, 'level' | 'rank'>, rank: number, q: QuestDef) => readyFor(hero, rank, q) && (!q.after || questDone(hero, q.after)) && !held(hero, q);
/** What's next on it: undefined once it's done. (Before it's begun, that's being asked.) */
export const nextStep = (hero: Asked, id: QuestId): Step | undefined => QUESTS[id].steps[stepsDone(hero, id)];
/** Those under way: the one being followed first. */
export const underWay = (hero: Asked): QuestDef[] => QUEST_LIST.filter((q) => stepsDone(hero, q.id) > 0 && !questDone(hero, q.id)).sort((a, b) => Number(b.id === hero.tracked) - Number(a.id === hero.tracked));

/** What somebody has to say to you about a quest, if anything: something you've come to ask, or something they'd ask. */
export function wordWith(hero: Hero, rank: number, who: Who): { quest: QuestDef; step: Step & { kind: 'talk' }; offer: boolean } | null {
  if (hero.licensed === false) return null;
  for (const quest of underWay(hero)) {
    const step = nextStep(hero, quest.id);
    if (step?.kind === 'talk' && step.who === who) return { quest, step, offer: false };
  }
  // (An animal before a weapon: it's the animal that anybody's been sent to ask about.)
  const offers = QUEST_LIST.filter((q) => asker(q) === who && stepsDone(hero, q.id) === 0 && ripe(hero, rank, q));
  const quest = offers.find((q) => q.pet) ?? offers[0];
  if (quest) return { quest, step: quest.steps[0] as Step & { kind: 'talk' }, offer: true };
  return null;
}
/** Whoever's got something to ask you, and the first thing they'd ask: one to a person, as that's what you'd hear. */
export const offersOf = (hero: Hero, rank: number): { who: Who; quest: QuestDef }[] =>
  [...new Set(QUEST_LIST.map(asker))].flatMap((who) => {
    const w = wordWith(hero, rank, who);
    return w?.offer ? [{ who, quest: w.quest }] : [];
  });
const NAME: Partial<Record<Who, string>> = { orla: 'Orla', bim: 'Shaper Bim', venn: 'Grandmaster Venn', hob: 'Hob Merriweather' };
/** What they're called. */
export const teller = (who: Who) => NAME[who] ?? MAGIC[who as Element].teacher;
/** Where they'd be. */
export const whereIs = (q: QuestDef) => `${q.by ? 'outside' : 'at'} ${MAGIC[giver(q)].hall.replace(/^The/, 'the')}`;
/** The quest somebody's asked of you that you're still on, when they've nothing else to say: it's what they'll talk about. */
export function busyWith(hero: Hero, rank: number, who: Who): QuestDef | null {
  if (hero.licensed === false || wordWith(hero, rank, who)) return null;
  return underWay(hero).find((q) => asker(q) === who) ?? null;
}
/** Everyone with something to say: who to mark in the city, and whether you came to ask, or they did, or they're only waiting
    to hear how you got on. */
export function waiting(hero: Hero, rank: number): Partial<Record<Who | 'pet', 'step' | 'offer' | 'busy'>> {
  const out: Partial<Record<Who | 'pet', 'step' | 'offer' | 'busy'>> = {};
  for (const who of [...(Object.keys(MAGIC) as Element[]), 'orla', 'bim', 'venn', 'hob'] as Who[]) {
    const w = wordWith(hero, rank, who);
    if (w) out[who] = w.offer ? 'offer' : 'step';
    else if (busyWith(hero, rank, who)) out[who] = 'busy';
  }
  // (Scribe Pell's part of the story too.)
  if (pellWaiting(hero)) out.arcane = 'step';
  if (petWaiting(hero)) out.pet = 'step';
  // (And the board, when a contract's what's next.)
  if (underWay(hero).some((q) => ['win', 'hunt'].includes(nextStep(hero, q.id)?.kind ?? ''))) out.venn ??= 'step';
  return out;
}
/** A strange animal somebody'd ask you about, if there's one: at your own school, first; and who'd ask, and where. */
export function animalAbout(hero: Hero, rank: number): { quest: QuestDef; name: string; where: string } | null {
  const all = QUEST_LIST.filter((q) => q.pet && stepsDone(hero, q.id) === 0 && ripe(hero, rank, q));
  const quest = all.find((q) => giver(q) === hero.school) ?? all[0];
  if (!quest) return null;
  const { teacher, hall } = MAGIC[giver(quest)];
  const at = hall.replace(/^The/, 'the');
  return { quest, name: quest.by === 'hob' ? 'Hob Merriweather' : teacher, where: quest.by ? `outside ${at}` : `at ${at}` };
}
/** Whether Hob Merriweather's down off the roof yet: he's come to ask about something. */
export const hobAbout = (hero: Hero, rank: number) => stepsDone(hero, 'pet-wind') > 0 || ripe(hero, rank, QUESTS['pet-wind']);
/** The pet that's waiting somewhere in the city to be said hello to, if one is. */
export function petWaiting(hero: Hero): (Step & { kind: 'meet' }) | null {
  for (const q of underWay(hero)) {
    const s = nextStep(hero, q.id);
    if (s?.kind === 'meet') return s;
  }
  return null;
}
/** ...and what there is to be said about it. */
export function petMeeting(hero: Hero): { quest: QuestDef; step: Step & { kind: 'meet' }; offer: false } | null {
  const quest = underWay(hero).find((q) => nextStep(hero, q.id)?.kind === 'meet');
  return quest ? { quest, step: petWaiting(hero)!, offer: false } : null;
}
/** Whether a hunt's open: it's what a quest has come to, or it's been done before. */
export const huntOpen = (hero: Hero, id: string) => (hero.completed[id] ?? 0) > 0 || underWay(hero).some((q) => {
  const s = nextStep(hero, q.id);
  return s?.kind === 'hunt' && s.contract === id;
});

/** One step on, and whatever comes with it. */
export function stepOn(hero: Hero, id: QuestId): Hero {
  const step = nextStep(hero, id);
  if (!step) return hero;
  const g = step.gives;
  const quests = { ...hero.quests, [id]: stepsDone(hero, id) + 1 };
  const done = quests[id]! >= QUESTS[id].steps.length;
  const next: Hero = { ...hero, quests, tracked: done ? undefined : (hero.tracked ?? id) };
  if (done) next.tracked = underWay(next)[0]?.id;
  if (g?.gold) next.gold += g.gold;
  if (g?.snacks) next.snacks = plusSnacks(next.snacks, g.snacks);
  if (g?.pet) {
    next.pets = { ...next.pets, [g.pet]: next.pets?.[g.pet] ?? 0 };
    // (It comes along straight away.)
    next.pet = g.pet;
  }
  if (g?.outfit && !next.outfits.includes(g.outfit)) next.outfits = [...next.outfits, g.outfit];
  if (g?.staff) {
    if (!next.staffs.includes(g.staff)) next.staffs = [...next.staffs, g.staff];
    next.storied = [...new Set([...(next.storied ?? []), g.staff])];
  }
  return next;
}
/** A contract won: the quests that were waiting on it move on. */
export function questsWon(hero: Hero, contract: string): { hero: Hero; moved: { id: QuestId; step: number }[] } {
  const moved: { id: QuestId; step: number }[] = [];
  for (const q of underWay(hero)) {
    const s = nextStep(hero, q.id);
    if (!s || !('contract' in s) || s.contract !== contract) continue;
    moved.push({ id: q.id, step: stepsDone(hero, q.id) });
    hero = stepOn(hero, q.id);
  }
  return { hero, moved };
}
