/* Act two, "Rising": Perrin Rook turns up on your contracts. On the fronts they've been hired by the other side; on the
   raids they've been hired with you. Each of the six leaves you with one thing that doesn't add up, and it goes in your
   notebook. (The whole story is in STORY.md. How a meeting plays out on the field is in world/rival.ts.)

   The contracts open one at a time (see contractLock in game.ts), but a save from before they did may have won them in any
   order, so nothing said on one leans on another. */
import { ENDING, free, isKing, jobOf, KING, PERRIN_AFTER, PICKING, SUMMONS, VENN_AFTER_ALL, VENN_FOUND, VENN_STAIR, type Ending } from './after';
import { CELLAR_TITLE, vennFound } from './cellar';
import { CONTRACTS, SPELLS } from './content';
import { featherLeft, hangsAt, pellWaiting, type Feather } from './feather';
import { HEIR } from './heir';
import { BELL, EMBERS, FOUND, HAND, MATCHED, RECORDS, STONES, TOMBS, TRUCE } from './records';
import type { Hero, HuntDef, SpellId } from './types';

export interface Clue {
  title: string;
  text: string;
}
export interface Meeting {
  side: 'foe' | 'ally';
  /** Said as they arrive (a foe), or as you land beside them (an ally). */
  hello: string[];
  /** A foe, beaten: what they tell you before they go. */
  yield?: string[];
  /** An ally: what they shout as each wave after the first is on its way (by its number). Nothing you'd need to have heard. */
  waves?: Record<number, string[]>;
  /** An ally: what they've found, once the last wave's down and it's quiet. The win waits for it (see `lastWord` in world/rival.ts). */
  found?: string[];
  clue: Clue;
  /** What they have to say about it back in Magacia. */
  after: string[];
}

export const RISING: Record<string, Meeting> = {
  border: {
    side: 'foe',
    hello: ['Oh no, it’s you! Drakmoor hired me yesterday. I didn’t know you’d be on the other side!', 'A job’s a job, though. Sorry in advance!'],
    yield: ['Okay, okay, you win! Wait, you dropped your contract. Look at the date on it.', 'Mine has the same date. That’s the day before the fighting started here!', 'The Concord hired us both out for a war that hadn’t begun yet. How did it know there was going to be one?'],
    clue: { title: 'Hired before the war began', text: 'You were hired to fight for Aurelia, and Perrin was hired to fight for Drakmoor. Both contracts were signed the day before the fighting started. The Concord knew there was going to be a war.' },
    after: ['No hard feelings about the fight, right? My ribs will be fine.', 'I asked some of the Drakmoor soldiers. Their King’s adviser sent for a mage before anybody had attacked anybody.', 'Hang on to your contracts from now on. I want to see if this happens again.'],
  },
  bog: {
    side: 'ally',
    hello: ['Oh good, we’re on the same side! I brought sandwiches, but I dropped them in the swamp.'],
    waves: {
      2: ['Here come some more! Why are dead people always so muddy?'],
      3: ['That one’s big! Stay behind me. No, wait, I’ll stay behind you.'],
    },
    found: ['Wait, before we go. Look at what these dead people are wearing. That’s an Aurelian soldier’s coat, and that one’s from Drakmoor.', 'So there was a battle here once. But the League says nobody has ever fought on this road. Somebody’s hiding it.'],
    clue: { title: 'A battle nobody will admit to', text: 'The dead under the marsh road were soldiers from Aurelia and Drakmoor, so there was once a battle on that road. The Verdane League’s records say there never was. Somebody is hiding it.' },
    after: ['I asked about that battle at the Concord’s office. They said it never happened, and then they wrote down my name for asking.', 'All those people died, and somebody wants it forgotten. I don’t like it.'],
  },
  dunes: {
    side: 'foe',
    hello: ['Hi again. The Verdane League hired me this time, so I have to fight you. Sorry!', 'I didn’t even pick this job. The Concord picked it for me.'],
    yield: ['Okay, you win. But I found something, and you need to hear it.', 'The League’s food crates have the Concord’s seal on them, with paint over it. I sneaked into Drakmoor’s camp last night, and theirs do too.', 'The Concord is secretly feeding both armies. It’s helping both sides keep fighting!'],
    clue: { title: 'Feeding both armies', text: 'The food crates in both camps have the Concord’s seal hidden under a coat of paint. The Concord is secretly feeding both armies, so that neither one has to give up and go home.' },
    after: ['The Concord gets a share of every contract. More war means more contracts. I really hope that isn’t the reason.', 'I thought about quitting. But if we stop taking jobs, we’ll never find out what’s going on.'],
  },
  crypt: {
    side: 'ally',
    hello: ['I hate this place already. Can we stick together? Please?'],
    waves: {
      2: ['Something just touched my ankle. Please tell me that was you.'],
      3: ['They keep coming up through the floor! That’s cheating!'],
      4: ['Something big’s coming up the stairs. I really hate this place!'],
    },
    found: ['It’s gone quiet. Look at the walls. There are pictures carved all the way along.', 'In this one, soldiers from every nation are putting mages in chains. They used to hunt us!', 'And in this one, the nations have stopped hunting mages, and they’re fighting each other.', 'The picture in between is gone. Somebody smashed it, so nobody could see what changed.'],
    clue: { title: 'The missing picture', text: 'The crypt’s carvings show all the nations hunting mages together. Then they stop, and start fighting each other instead. The picture that showed what changed has been smashed on purpose.' },
    after: ['Every nation used to hunt mages, and nobody at school ever told us. That’s a really big thing to leave out.', 'Something made them stop, and fight each other instead. I want to know what was in that picture.', 'And next to the Hollow King’s tomb there’s a bigger one. It says “King Aldwin” on it, but it’s empty. Nobody was ever buried in it.'],
  },
  pass: {
    side: 'foe',
    hello: ['You must be freezing. I grew up here, and I’m freezing!', 'Aurelia hired me. I nearly said no, after what they did to my village. But I wanted to get into their camp and ask some questions. They say the Clans started this. What did the Clans tell you?'],
    yield: ['All right, you win. I have to tell you something.', 'The Clans went to war because Aurelian soldiers burned down one of their toll houses. One of the men who did it is in our camp, and I got a good look at him.', 'He isn’t a soldier at all. He’s a mage from Magacia! I’ve seen him at the Contract Board, and he’s got a Concord license in his boot!'],
    clue: { title: 'Mages dressed as soldiers', text: 'The Clans went to war because men in Aurelian coats burned down their toll house. One of those men was a Concord mage in disguise. So the Concord did it, and let Aurelia take the blame.' },
    after: ['My village was burned down when I was nine. It was called Eskerfell. I was the only one who got out. I saw men in Aurelian coats that night, just like this time.', 'I had nowhere to go, so Nan took me in at her school in Magacia, the Undercroft. Thirty-one little kids live there now, and every one of them lost their home in a war too. I read to them at bedtime.', 'Speaker Rime was the one who told everybody that Aurelia burned Eskerfell. She speaks for the chiefs of all the Clans, and she names every baby that’s born there. She named me. But she’s the one who said Aurelia burned that toll house, too.'],
  },
  nest: {
    side: 'ally',
    hello: ['The Clans have sent four patrols up here, and not one of them came back. Stay close to me.'],
    waves: {
      2: ['They’re climbing out of the ice! Watch your feet!'],
      3: ['I can’t feel my fingers. Can you feel your fingers?'],
      4: ['There are so many of them! Keep going!'],
      5: ['That one’s huge! You take the front, and I’ll take the part that’s further away!'],
    },
    found: ['It’s over. Come and look at this. This soldier still has her orders on her.', 'They say, “The dead have woken up in the barrow. Go and stop them.” But look at the date. That’s the day before the dead woke up!', 'So whoever wrote this knew it was going to happen. Maybe they made it happen. And they sent those soldiers up here to die.', 'I’m going to find out who wrote this letter. I don’t care how much trouble I get into.'],
    clue: { title: 'Orders written too early', text: 'The lost patrols were sent to fight the dead in the barrow. But their orders were written the day before the dead woke up. Whoever wrote them knew what was coming, and may have woken the dead themselves. They sent the soldiers to die.' },
    after: ['I kept the letter. The handwriting’s really neat, and every g ends in a little curl. I’ll know it if I ever see it again.', 'Whoever wrote it sent four patrols to die. I want to know why.'],
  },
};
export const CLUES = Object.keys(RISING);

/** Taking a contract again after you've had its clue. */
export const AGAIN = {
  foe: { hello: ['We’ve got to stop meeting like this.', 'Me again! I’ve been working on something. Want to see it?'], yield: ['Every time! How do you do that every time?', 'Right, that’s me done. Same again next week?'] },
  ally: { hello: ['Oh, brilliant, it’s you!', 'I asked them if you’d be here and they wouldn’t say.'] },
};
/** They've lost to you before, and been thinking about it: once, twice, and every time. */
export const PRACTISED = ['I’ve been practising, just so you know. I can cast proper spells now!', 'I’ve learned a really big spell since last time. I nearly blew up the shed.', 'Every time you get better, I train until I’ve caught up. So here I am again!'];
/** Their side's lost the war round them, and they haven't gone home. */
export const STAYED = 'Everyone else has run off! I’ve still got to talk to you, though, so come on, let’s finish this.';
/** You went down: to them, or with them beside you. */
export const FELL = { foe: ['Oh no. Sorry! Are you coming back?', 'That looked like it really hurt. Take a minute.', 'I’ll be here!'], ally: ['I’ve got them! Go, go!', 'Get back here quick, there are loads of them!'] };
/** They've taken one hit too many. */
/** You're going under, and they're coming for whoever's doing it. */
export const RESCUE = ['Hang on, I’m coming!', 'Get off them! GET OFF!', 'Behind you! No, stay there, I’ve got it!'];
export const KNEE = ['Ow. Give me a second, I’m fine.', 'I’m all right! I’m all right. Mostly.'];

/** Back in Magacia, once you've found all six. */
export const ALL_SIX = ['Let’s put it all together. The Concord knows about wars before they start. It feeds both armies, it burns things down and blames somebody else, and it sends soldiers off to die. The Concord is causing these wars.', 'What we don’t know is who’s giving the orders, or why.', 'The next big battle is at Drakmoor Gate. Meet me there. If the Concord’s sending orders to the armies, somebody has to carry them.'];

export interface Story {
  /** The clues you have, by the contract each came from, in the order you found them. */
  clues: string[];
  /** Times you've met Rook on a contract; and times you've beaten them on one. */
  met: number;
  beaten: number;
  /** The contract you last met them on. */
  last?: string;
  /** Act three (see records.ts): you've got the courier's letters back to camp; worked out whose hand they're in; been
      through the Record House; and been back to the gate when the bell rang, and lived. And Mr. Sallow's had his word
      with you. */
  letters?: boolean;
  matched?: boolean;
  searched?: boolean;
  revealed?: boolean;
  rubbing?: boolean;
  /** Scribe Pell's feather: where you've hung it, and what it's shown (see feather.ts). */
  feather?: Feather;
  /** Act four: what you told Perrin at the fountain; that you've had what Venn's got for you; and how the Sundering was
      settled; and that Venn's shown you the one letter that isn't in their hand. */
  choice?: Path;
  /** (Uphold: you've been asked up to the Concord's tower, which is where you hear it: see tower.ts.) */
  invited?: boolean;
  heard?: boolean;
  /** (Uphold: the warnings you leave under Perrin's door, one before Hollin and one before the war you choose: how many you
      have, and whether you've the next one written and in your hand. See lodge.ts.) */
  warned?: number;
  wrote?: boolean;
  caused?: boolean;
  settled?: boolean;
  founder?: boolean;
  /** (Overthrow: you've got the records out of the fire.) */
  saved?: boolean;
  /** Act five (see heir.ts, and then after.ts): that you've found out who else was up for the King's place; which job you took on first, or which war you chose; that you've done it; that the King's
      sent word; and how it ended. */
  /** You know whose plan it is. (Uphold: and she's gone off up the road with a lantern. Overthrow: and she's to be asked, down in the cells.) */
  traced?: boolean;
  /** (Uphold: you've been in Emeric's head, as far as what's waiting there.) */
  recalled?: boolean;
  rime?: boolean;
  pick?: string;
  helped?: boolean;
  /** Venn's shown you the drawings of the tombs; and you've been up the hill to see them. */
  stones?: boolean;
  tombed?: boolean;
  summoned?: boolean;
  ending?: Ending;
  /** After it all: Venn's told you what's under the chair in the tower; and you've broken the seal down there (see cellar.ts). */
  cellar?: 'told' | 'open';
}
export const storyOf = (hero: Hero): Story => hero.story ?? { clues: [], met: 0, beaten: 0 };

/** How Rook comes into a contract: what the field is told of it. */
export interface RivalCall {
  contract: string;
  side: 'foe' | 'ally';
  /** You've already had what they came to tell you. */
  again: boolean;
  /** How many times you've beaten them: they learn from it. */
  grown: number;
  seed: number;
  /** The Sundering, the way it goes on the road you've chosen (see world/sunder.ts); or Hollin, or the King. */
  path?: Path;
  /** It's the job you picked, after the Sundering (see JOBS in after.ts), and on which road. */
  job?: Path;
  /** It has a script of its own, that sees to Perrin as well (search.ts, embers.ts and tombs.ts, in world); and which road
      it's on, for whoever's there and what they say. */
  staged?: boolean;
  road?: Path;
  /** You've been through what he remembers, and needn't again (see mind.ts). */
  recalled?: boolean;
  /** What the war you picked came to, for when you're asked. */
  toll?: string;
}
/** Whether Rook is on this contract. (Always, until you've had its clue; after that, every other time.
    `other`: the Sundering again, once it's settled, to see how the other road would have gone. It changes nothing.) */
export function rivalFor(hero: Hero, contract: string, seed: number, other = false): RivalCall | null {
  const s = storyOf(hero);
  if (contract === GATE && gateReady(hero)) return { contract, side: 'ally', again: false, grown: Math.min(3, s.beaten), seed };
  const ally = { contract, side: 'ally' as const, again: false, grown: Math.min(3, s.beaten), seed };
  if (contract === RECORDS) return nightNow(hero) === RECORDS ? { ...ally, staged: true } : null;
  if (contract === BELL) return nightNow(hero) === BELL ? ally : null;
  if (contract === EMBERS) return nightNow(hero) === EMBERS ? { ...ally, staged: true, road: 'overthrow' } : null;
  // (On the one road Perrin's beside you. On the other you go by yourself, and nobody's to know.)
  if (contract === TOMBS) return nightNow(hero) === TOMBS ? { ...ally, road: s.choice, ...(s.choice === 'uphold' && { staged: true }) } : null;
  if (contract === SUNDERING && s.choice && (!s.settled || other)) return { contract, side: 'foe', again: false, grown: 3, seed, path: s.settled ? otherPath(s.choice) : s.choice };
  if (s.choice && contract === CAUSE[s.choice] && !s.caused) return { contract, side: 'ally', again: false, grown: 3, seed, path: s.choice };
  // (The King's there for whoever's been sent for; and after that, whenever you like, on either road. It's the last word on
  // it only the once.)
  if (isKing(contract)) {
    if (!s.choice || !s.summoned || (!s.ending && KING[s.choice] !== contract)) return null;
    return { contract, side: 'foe', again: !!s.ending, grown: 3, seed, path: contract === KING.uphold ? 'uphold' : 'overthrow', toll: jobOf('uphold', s.pick)?.toll, recalled: s.recalled };
  }
  if (contract === LANTERN_ID) return following(hero) ? { contract, side: 'ally', again: false, grown: 3, seed, path: 'uphold' } : null;
  if (s.choice && s.pick === contract && !s.helped) return { contract, side: s.choice === 'overthrow' ? 'ally' : 'foe', again: false, grown: 3, seed, job: s.choice };
  const m = RISING[contract];
  if (!m) return null;
  const again = s.clues.includes(contract);
  // (They've other things to do than turn up for work, after that. They did say they'd be back, though, on the one road.)
  // (And once it's all over they're back: beside you on the raids, and against you on the fronts, blunted swords and all.)
  if (s.choice && !free(s.ending) && !(s.settled && s.choice === 'uphold' && m.side === 'foe')) return null;
  // (Once it's over the old fronts are war games, and there's nowhere he'd sooner be.)
  if (again && seed % 2 === 1 && !free(s.ending)) return null;
  return { contract, side: m.side, again, grown: Math.min(3, s.beaten), seed };
}

/** What Rook has to say in the plaza. */
export function plazaTalk(hero: Hero): string[] {
  const s = storyOf(hero);
  if (s.ending) return PERRIN_AFTER[s.ending];
  if (s.revealed) return s.feather?.crossed ? AFTER_GATE.map((l) => (l.startsWith('And Scribe Pell') ? AND_PELL : l)) : AFTER_GATE;
  if (s.searched) return BEFORE_BELL;
  if (s.matched) return BEFORE_RECORDS;
  if (s.letters) return HAND.before;
  if (CLUES.every((id) => s.clues.includes(id))) return ALL_SIX;
  const last = s.last && RISING[s.last];
  if (!last) return ['We did it! We’re real mages now! I keep taking my license out to look at it.', 'I guess I’ll see you out there. I hope we’re on the same side.'];
  if (!s.clues.includes(s.last!)) return last.side === 'foe' ? ['We never got to finish that one, and there’s something I wanted to show you.', 'Will you take the job again? I’ll try to be there.'] : ['We nearly had that! I’ll go back if you will.'];
  return last.after;
}

// ---------------------------------------------------------------------------------------------------------------------
// Act three, the reveal: at the Siege of Drakmoor Gate, in the Record House, and at the gate again when the bell rings. (What's
// said along the way is in records.ts, how it plays out on the field is in world/siege.ts and world/search.ts, and the Arbiter's
// in world/arbiter.ts.)

export const GATE = 'gate';
/** All six clues, and Perrin's waiting for you there. */
export const gateReady = (hero: Hero) => {
  const s = storyOf(hero);
  return !s.letters && !s.revealed && CLUES.every((id) => s.clues.includes(id));
};
/** Perrin's by the fountain with the letters, and a lot of other people's handwriting. */
export const comparing = (hero: Hero) => !!storyOf(hero).letters && !storyOf(hero).matched && !storyOf(hero).revealed;
/** Which of the quieter ones it's time for, if it's time for any. */
export const nightNow = (hero: Hero): string | null => {
  const s = storyOf(hero);
  if (s.matched && !s.searched && !s.revealed) return RECORDS;
  if (s.searched && !s.revealed) return BELL;
  if (s.choice === 'overthrow' && s.founder && !s.saved && !s.rime && !s.pick) return EMBERS;
  if (s.stones && !s.tombed && !s.summoned) return TOMBS;
  return null;
};
/** Whether Perrin's about, by the fountain. */
export const rookInTown = (hero: Hero) => {
  const s = storyOf(hero);
  return !s.choice || free(s.ending);
};

export type Voice = 'you' | 'venn' | 'rook' | 'arbiter' | 'captain' | 'marshal' | 'soldier' | 'warden' | 'villager' | 'raider' | 'vale' | 'krane' | 'loom' | 'rime' | 'tansy' | 'king' | 'emeric' | 'husk' | 'friend' | 'child' | 'nan' | 'sallow' | 'jory' | 'tuck' | 'reed';
export type Said = string | [Voice, string];
export const SIEGE: Record<'hello' | 'courier' | 'turn' | 'first' | 'second' | 'arrive' | 'seal' | 'safe' | 'long' | 'seal2' | 'nobody' | 'yield' | 'end', Said[]> = {
  hello: ['You made it! I asked to fight on your side, and for once they just said yes. That’s a little strange.', 'Watch for a courier, somebody carrying letters. We need to see those orders.'],
  courier: ['That courier’s down, and that’s a Concord bag! The Concord is carrying letters between the armies!', 'Go and get the bag! I’ll keep the soldiers off you!'],
  turn: TRUCE.turn,
  first: ['Both armies are after us! Stand with your back to mine!'],
  second: ['Here come more, from both sides! They were fighting each other yesterday!'],
  arrive: [
    ['arbiter', 'Thank you, everyone. That’s enough. The Concord deals with its own mages, so I’ll handle these two myself.'],
    ['arbiter', 'First, a soundproof dome. The soldiers can still see us, but they can’t hear a word we say.'],
    ['arbiter', 'I’m Arbiter Selwyn. I enforce the Concord’s rules. I’m sorry about this. You were both very good workers.'],
    'You told two whole armies to kill us?!',
    ['arbiter', 'You two ask too many questions, and now you know that mages start the wars. If people ever find that out, they’ll hunt us all again. I can’t let you walk away.'],
  ],
  seal: [['arbiter', 'Hold still, please. This will be over in a moment.'], 'That’s going to hit everything! Get over here, inside my ward!'],
  safe: ['She hit her own soldiers! She didn’t even look!'],
  long: [['arbiter', 'You’re both a good deal stronger than your files say.']],
  seal2: [['arbiter', 'Once more, then.'], 'She’s doing it again! Get inside my ward, quick!'],
  nobody: [['arbiter', 'I’m waving for more soldiers. They can see me. Why is nobody coming?'], 'They’re not going to help you anymore. You just blew half of them up!'],
  yield: [
    ['arbiter', 'All right. You’ve won. Please stop. The dome is still up, so I can tell you why we do this.'],
    ['arbiter', 'You think we start wars for the money. That’s part of it. But do you know what the nations did to mages, before there was a Concord?'],
    ['arbiter', 'They hunted us. All four nations, together. So three hundred years ago, mages tricked them into fighting each other instead, and we’ve kept it going ever since.'],
    ['arbiter', 'Now we can never stop. If people find out that mages started the wars, they’ll hunt us again.'],
    'So you burned down my village? I was nine!',
    ['arbiter', 'Yes. I carried the order there myself, and I never asked what was in it. I am sorry, if that’s worth anything to you.'],
  ],
  end: ['Selwyn’s gone! I don’t think that’s the last we’ll see of her.', 'The soldiers aren’t stopping us. Nobody’s giving them orders anymore. Come on. Let’s go home before that changes.'],
};

/** Something with writing on it that you've stopped to read (all of it in the hand that wrote your license): what was in the
    courier's bag, and in the Record House. */
export interface Paper {
  over: string;
  title: string;
  body: string[];
  sign: string;
  /** What Perrin says, reading it over your shoulder (or whoever else it is). */
  rook: string;
  by?: Voice;
}
/** On the pay slip, once you're out. */
export const REVEAL: Clue = { title: 'The Concord starts the wars', text: 'Venn forges orders for both armies, and each ruler’s adviser hands them over as if they were real. The advisers secretly work for the Concord. The rulers have no idea, and neither did the soldiers who were told to kill you.' };
export const NOTES = {
  sundering: { title: 'The Sundering', text: 'The Sundering is the dry valley between Aurelia and the Frostmark Clans, and the Concord’s next war will be fought there. To start it, Concord mages will burn a Frostmark village while they’re dressed as Aurelian soldiers.' },
  courts: { title: 'The four advisers', text: 'Every ruler has one adviser they trust the most, and all four of those advisers secretly work for the Concord. The Frostmark Clans’ adviser is Speaker Rime, who gave Perrin his name.' },
  eskerfell: { title: 'Eskerfell', text: 'This was Perrin’s village. The Concord burned it eleven years ago to start a war, and blamed Aurelia. Perrin was nine, and has believed it ever since.' },
  selwyn: { title: 'Why the Concord does it', text: 'All the nations used to hunt mages together. Mages tricked them into fighting each other instead, and the Concord has kept it going ever since. Selwyn says it can never stop: if people find out that mages started the wars, they’ll hunt mages again.' },
  rubbing: { title: 'What the missing picture showed', text: 'Mr. Sallow copied the crypt’s smashed carving a week before somebody destroyed it. It shows the mages who founded Magacia on their knees, giving a weapon to the leader of every nation. It looks like they’re giving up. But in the very next picture, the nations have stopped hunting mages and started fighting each other. Why would a present do that?' },
  chair: { title: 'The empty chair', text: 'Somebody leaves the Concord’s orders on an empty chair at night, in a locked room, and nobody signs them. Even Arbiter Selwyn doesn’t know who writes them. Whoever does good work gets to meet the person in charge, so you’re going to do good work until you find out who it is.' },
  letters: { title: 'Two forged letters', text: 'Aurelia’s letter said the Clans had burned their own village and blamed Aurelia for it. The Clans’ letter said Aurelia had burned it. Both were in the same handwriting, and both ended with the same line: “Don’t listen to any messengers.”' },
  founder: { title: 'The letter Venn didn’t write', text: 'Venn has a letter that he didn’t forge. Nobody signed it, and the handwriting is very old-fashioned. It’s the same writing as the orders that Selwyn brings Venn to copy out. Whoever wrote it is in charge of the Concord, and Venn has no idea who that is.' },
};

/** Perrin at the fountain, if you're not off yet. */
const BEFORE_RECORDS = ['The Record House is out in the woods, an hour from here. We should go while it’s dark.', 'Let’s find out what else Venn’s been copying.'];
const BEFORE_BELL = ['We have to be back at Drakmoor Gate before the evening bell rings.', 'I’ve got both letters, and the page about Eskerfell. If we show the captains, they’ll have to listen. Won’t they?'];

/** Perrin, back at the fountain. */
export const AFTER_GATE = [
  'I keep thinking about what Selwyn said. If people find out that mages started the wars, they’ll hunt us again.',
  'Thirty-one little kids live at the school. They lost their homes in the wars, the same as I did. If the nations come for mages, they’ll come for them too.',
  'But the Concord burned Eskerfell, and lied to me about it for eleven years. And it’s about to burn another village, to start its next war.',
  'I want the burning to stop. But I’m scared to tell anybody the truth. I don’t know how to do both.',
  'And Scribe Pell says everybody’s magic is slowly draining away, and it’s all going to Aurelia. I don’t know if that’s part of this or not.',
  'Nobody’s come to arrest us. Venn says Selwyn’s been told to leave us alone. Somebody above her wants to see what we do next.',
  'I’ve been up all night, and I keep going around in circles. What are you going to do?',
];

/** (Said instead, to whoever hung the feather up.) */
export const AND_PELL = 'And there’s what you and Scribe Pell found out. Everybody’s magic is slowly draining away, and it’s all going to Aurelia. I don’t know if that’s part of this or not.';

/** Grandmaster Venn at the board. */
const VENN = ['These are the jobs that came in this week. Have a look and tell me which one you want.', 'I’m two weeks behind on these and I haven’t had lunch. Please, take one off my hands.', 'Careful, the ink’s still wet on that one. Do any of them look good to you?', 'You know, the stamp I use on the licenses gets warm every time. I asked about it once, and they told me never to ask again. Anyway! Which job do you want?'];
const VENN_AFTER = ['You’re back. I’m glad, I really am. I know you’ve seen my handwriting. Please don’t ask me about it today.', 'I know what you want to ask me. I’m not ready to talk about it yet. I’m sorry.', 'You look tired. Are you eating? Take whichever job you like.'];
/** (With a secret to tell you, they won't do it there: it's up in their room. See lodge.ts.) */
const VENN_AWAY = 'Not out here. Anybody could be listening. Meet me in my room, in Lantern House, and I’ll tell you there.';
/** (He's gone on ahead, and this is pinned up where he'd be.) */
const VENN_NOTE = 'I’m in my room, in Lantern House. Come and see me. I can’t say why on a board that everybody reads!';
export const vennSays = (hero: Hero, away = false) => {
  const over = storyOf(hero).ending;
  if (vennWaiting(hero)) return over ? VENN_FOUND[free(over) ? 'free' : 'sit'] : away ? VENN_NOTE : VENN_AWAY;
  if (cellarWaiting(hero)) return VENN_FOUND.told;
  const n = Object.values(hero.completed).reduce((a, k) => a + k, 0);
  const { choice, revealed, ending } = storyOf(hero);
  if (ending && !hero.stair) return VENN_STAIR[!free(ending) ? 'sit' : storyOf(hero).feather?.palace ? 'told' : 'free'];
  const list = ending ? VENN_AFTER_ALL[free(ending) ? 'free' : 'sit'] : choice ? CHOICE[choice].venn : revealed ? VENN_AFTER : VENN;
  return list[n % list.length];
};

/** What Mr. Sallow has under the counter, the first time you come in after the gate. */
export const SALLOW = ['Shut the door for a minute, would you? I’ve kept this hidden under the counter for thirty years.', 'You know the smashed picture in the old crypt? I made a copy of it, a week before somebody destroyed it. It shows mages kneeling down, and giving a weapon to the leader of every nation. Why would they give presents to the people who were hunting them?', 'I was too scared to show it to anybody. I want you to have it. And take this scroll as well, you may need it more than I do.'];
/** The scroll that comes with it: the best of his that you don't know. */
export function sallowScroll(hero: Hero): SpellId | null {
  const left = Object.values(SPELLS).filter((s) => s.element === 'shadow' && !s.archived && !s.secret && !hero.spells.includes(s.id));
  return left.sort((a, b) => b.price - a.price)[0]?.id ?? null;
}
export const sallowWaiting = (hero: Hero) => !!storyOf(hero).revealed && !storyOf(hero).rubbing;

// ---------------------------------------------------------------------------------------------------------------------
// Act four, the choice: made at the fountain, and settled at the Sundering, where Perrin's on the other side of it. (How
// it plays out on the field is in world/sunder.ts.)

export const SUNDERING = 'sundering';
/** The night the war's given its cause: you're there to stop it, or to see it's done (see world/cause.ts). */
export const CAUSE: Record<Path, string> = { overthrow: 'cause', uphold: 'errand' };
export const isCause = (id: string) => id === CAUSE.overthrow || id === CAUSE.uphold;
export type Path = 'overthrow' | 'uphold';
export const otherPath = (p: Path): Path => (p === 'overthrow' ? 'uphold' : 'overthrow');
/** Perrin's asked, and is still waiting to be told. */
export const choosing = (hero: Hero) => !!storyOf(hero).revealed && !storyOf(hero).choice;
/** Venn has something for you, in their room at Lantern House. */
export const vennWaiting = (hero: Hero) => {
  const s = storyOf(hero);
  return !!s.choice && ((!s.heard && !(s.choice === 'uphold' && s.invited)) || (!!s.settled && !s.founder) || (s.choice !== 'uphold' && (heirWaiting(hero) || picking(hero))) || (!!s.helped && !s.summoned && (!s.stones || !!s.tombed)) || (!!s.ending && !s.cellar));
};
/** ...and this time somebody else will knock, before you've gone (see RETURNS in after.ts). */
export const callerDue = (hero: Hero) => {
  const s = storyOf(hero);
  return s.choice === 'overthrow' && !!s.pick && !!s.tombed && !s.summoned && !s.ending && vennWaiting(hero);
};
/** You've been asked up to the Concord's tower, and haven't been yet (see tower.ts). */
export const climbing = (hero: Hero) => storyOf(hero).choice === 'uphold' && !!storyOf(hero).invited && !storyOf(hero).heard;
/** ...or it's the Concord's own business, and that's only ever talked about up there: the first order, the one about who's
    next in the chair, and which war it's to be. */
export const towerWaiting = (hero: Hero) => cellarWaiting(hero) || (storyOf(hero).choice === 'uphold' && !storyOf(hero).ending && (climbing(hero) || heirWaiting(hero) || picking(hero)));
/** ...or it's all over, and there's a way down to be looked into, and a seal at the bottom of it (see cellar.ts). */
export const cellarWaiting = (hero: Hero) => storyOf(hero).cellar === 'told';
/** They'll let you in at the door. */
export const towerOpen = (hero: Hero) => {
  const s = storyOf(hero);
  return s.ending ? !!s.cellar : s.choice === 'uphold' && (!!s.invited || !!s.heard);
};
/** ...and it's a plan, with nobody's name on it (see heir.ts). */
export const heirWaiting = (hero: Hero) => !!storyOf(hero).founder && (storyOf(hero).choice === 'uphold' || !!storyOf(hero).saved) && !storyOf(hero).traced && !storyOf(hero).rime && !storyOf(hero).pick;
/** She's on her way up into the hills, and you could go after her (see world/stalk.ts). */
export const LANTERN_ID = 'lantern';
export const following = (hero: Hero) => storyOf(hero).choice === 'uphold' && !!storyOf(hero).traced && !storyOf(hero).rime && !storyOf(hero).pick;
/** ...or she's in a cell already, and it's down there you ask her (see cells.ts). */
export const cellsWaiting = (hero: Hero) => storyOf(hero).choice === 'overthrow' && !!storyOf(hero).traced && !storyOf(hero).rime && !storyOf(hero).pick;
/** ...and it's a question: which of three. */
export const picking = (hero: Hero) => !!storyOf(hero).founder && !!storyOf(hero).rime && !storyOf(hero).pick;
/** (Uphold.) There's a warning to be left for Perrin, before you go and do it: about Hollin, or the war you've chosen. */
export const letterFor = (hero: Hero): 'hollin' | 'war' | null => {
  const s = storyOf(hero);
  if (s.choice !== 'uphold' || !s.heard) return null;
  if (!s.caused) return s.warned ? null : 'hollin';
  return s.pick && !s.helped && (s.warned ?? 0) < 2 ? 'war' : null;
};
/** What that is: what they say, and what they hand you (nothing, if it's you who has to say). */
export function vennHas(hero: Hero): { lines: string[]; given?: Clue } {
  const s = storyOf(hero);
  if (s.ending) return vennFound(s.ending, s.choice!);
  const c = CHOICE[s.choice!];
  if (s.founder) return s.pick ? (s.tombed || s.summoned ? SUMMONS : STONES)[s.choice!] : { lines: PICKING[s.choice!].lines };
  return s.heard ? { lines: c.venn2, given: NOTES.founder } : { lines: c.venn1, given: c.given };
}
/** What the last of it's worth. */
export const SETTLED_GOLD = 2500;

export interface Choice {
  /** On the button, and what you're letting yourself in for. */
  label: string;
  means: string;
  /** What Perrin says to it, before they go. */
  reply: string[];
  /** What Venn's got for you; and what it is. */
  venn1: string[];
  given: Clue;
  /** And once it's all over: the one letter they never wrote. */
  venn2: string[];
  /** Venn, the rest of the time. */
  venn: string[];
  /** The contract, as it's put on the board. */
  posted: string;
  /** For your notebook and the pay slip, once it's over. */
  settled: Clue;
  paid: string;
}
export const CHOICE: Record<Path, Choice> = {
  overthrow: {
    label: 'Bring the Concord down',
    means: 'Show the armies the truth, and stop the wars for good. Perrin thinks mages will be hunted for it, and will try to stop you.',
    reply: [
      'I was afraid you’d say that.',
      'If you show the armies those letters, everybody will know that mages started the wars. Then they’ll come for all of us, and for the kids.',
      'When I lost my home, this city was the only place that took me in. I can’t let you put it in danger.',
      'So I have to stand in your way. Please don’t go to the Sundering. But you’re going to, aren’t you?',
    ],
    venn1: [
      'I heard what you told Perrin. Sit down for a minute, before I lose my nerve.',
      'I’m the one who forges the letters. Kings don’t write their own orders, so nobody ever wondered whose writing it was. And every time I wrote one, I made an extra copy and hid it over there, in my lunch cupboard.',
      'You only had one pair of letters at the gate, and nobody believed you. This time you’ll have all of them. Take them to the Sundering. If the two armies hold their letters side by side, they’ll see that the same person wrote both.',
      'But go to Hollin first. It’s the Frostmark village from that page you found, and the Concord is going to burn it down tonight to start the war. Please hurry.',
    ],
    given: { title: 'Venn’s copies', text: 'Venn kept a copy of every letter he ever forged for the Concord, for both sides of every war. They’re proof. They also smell a bit like cheese.' },
    venn2: [
      'You’re back safe! I’m so glad.',
      'I’ve been sorting through my copies, and I found a letter that I didn’t write. It’s the real order to burn Eskerfell. Selwyn brings me the orders to copy out, and this one must have got mixed in.',
      'Nobody signed it. But look at the handwriting. It’s very old-fashioned, like the old charter by my board. I always thought they’d learned to write from old books. Whoever it is, they’re the one who gives Selwyn her orders.',
      'There’ll be more of it at the Record House. But there’s smoke over the woods! I think Selwyn’s people are burning it down! I’ve got a cart. Will you help me save what we can?',
    ],
    venn: ['Here’s this week’s jobs. If you want to talk about anything else, come up to my room.', 'Are you going today? You don’t have to tell me. Just let me know when you’re back safe, would you?', 'I’ve had two lunches today. I eat when I’m nervous.'],
    posted: 'Aurelia and the Clans are about to go to war over Hollin, in the valley they call the Sundering. The Concord’s advisers have told each army that the other one did it. You have Venn’s copies in your bag, and they prove it’s all a lie.',
    settled: { title: 'The Sundering, called off', text: 'You showed both armies their letters, and they saw that one person had written both. They chased off the Concord’s guards, and then they went home. Speaker Rime and Aurelia’s adviser have been arrested. The Concord’s people have run away from their castle in Magacia, and the teachers have taken it over. Perrin is still afraid of what will happen to mages now.' },
    paid: 'Both armies chipped in to pay you. There’s a button in there.',
  },
  uphold: {
    label: 'Keep it standing',
    means: 'Go back to work for the Concord, so you can get close enough to find out who’s giving the orders. You can’t tell Perrin why. Perrin can’t hide anything, and the Concord would see it on his face. So Perrin will think you’ve gone over to them.',
    reply: [
      'Oh. You’re going back to work for them. You really mean it, don’t you?',
      'They burned my village. I still remember everybody’s names. I remember our well, and the bucket that always hung crooked.',
      'I said I was scared to tell people. I never said I’d help the Concord do it again! If that village burns, I’m going to the Sundering, and I’ll read those letters out loud to both armies.',
      'They’ll send you to stop me, won’t they? If it has to be somebody, I’d rather it was you.',
    ],
    venn1: [
      'Oh, thank goodness. The Concord’s taken you back. They’ve canceled the order to have you killed.',
      'You haven’t really gone over to them, have you? You want to find out who gives the orders. Don’t tell me. If I don’t know, I can’t let it slip.',
      'Arbiter Selwyn wants to see you, up in the Concord’s tower. I’ve got your invitation here.',
      'I take the letters I forge up to that door every week, and Selwyn takes them from me on the step. In all these years, they’ve never once let me inside.',
      'They’ve got a job for you. I don’t know what it is, but Selwyn wouldn’t look at me when I asked.',
    ],
    given: { title: 'An invitation', text: 'Please come to the Concord’s tower. It’s the castle at the top of the plaza, straight up the road from the fountain. Come alone, and don’t tell anybody. Signed, Arbiter Selwyn.' },
    venn2: [
      'Shut the door behind you, please. A letter came for you, and nobody signed it. It says you did good work, and that you’ll be sent for soon.',
      'I didn’t write it. But look at the handwriting. It’s very old-fashioned, and it’s the same as the orders from the empty chair! Selwyn brings those down to me to copy out, so I’d know it anywhere.',
      'So whoever’s in charge has written to you. That’s what you wanted, isn’t it? I still don’t know who it is. They write like the old charter by my board, so I always thought they’d learned from old books.',
    ],
    venn: ['Everything’s gone back to normal, hasn’t it? So why do I feel so terrible?', 'I’ve got your forms ready. There are nine of them now, because you’re important.', 'I leave a biscuit by the fountain every night, in case Perrin comes past. It’s always gone in the morning.'],
    posted: 'Aurelia and the Clans were supposed to start fighting this morning. Then Perrin read both armies their forged letters, and they stopped. The Concord wants you to beat Perrin and get the war going again.',
    settled: { title: 'The Sundering, as planned', text: 'You told both armies that Perrin’s proof was fake, and the war went ahead. But half of the soldiers believed Perrin and went home. The Concord had planned for four hundred deaths. There were sixty-one.' },
    paid: 'From Arbiter Selwyn, with her thanks.',
  },
};

type SunderSaid = Record<'hello' | 'last' | 'read' | 'first' | 'second' | 'arrive' | 'half' | 'clash' | 'lost' | 'won' | 'yield' | 'end', Said[]>;
export const SUNDER: Record<Path, SunderSaid> = {
  overthrow: {
    hello: [
      ['arbiter', 'Good morning. I’m up here on the hill, where I can see everybody. I’d hoped it wouldn’t be you.'],
      ['arbiter', 'Both armies believe what we’ve told them, and I need it to stay that way. Advisers, keep that mage away from the soldiers, please.'],
    ],
    last: [['arbiter', 'Oh dear. It took us forty years to get those advisers in place. I’ll have to send in my guards.']],
    read: [
      ['captain', 'Quiet, everyone! Our letter’s from King Anselm. “The Clans burned their own village and blamed us for it. March to the Sundering, and don’t listen to any messengers.”'],
      ['soldier', 'Ours is from our chiefs. “Aurelia burned Hollin in the night. March to the Sundering, and don’t listen to any messengers.”'],
      ['captain', 'That last line’s exactly the same. Hold them side by side. It’s the same handwriting!'],
      ['captain', 'They’re both fakes. Somebody tricked us into fighting each other!'],
    ],
    first: [['warden', 'By order of the Concord, go back to your places and fight!'], ['captain', 'No. We’re not fighting for you anymore. Shields up, everyone, and protect that mage!']],
    second: [['warden', 'This is your last warning! Go back and fight!'], ['soldier', 'You go and fight!'], ['arbiter', 'Nobody’s doing what I tell them. I don’t know what happens now. I think I’d better go.']],
    arrive: [
      'Hi. They gave me a Concord coat. It’s really itchy.',
      'I know what the Concord did. I know it better than anybody. But now every soldier here knows that mages did it. Once they’ve had time to think, they’ll come for us, and for the kids.',
      'I have to make them think you were lying. So I can’t let you win. I’m sorry.',
    ],
    half: ['Selwyn taught me this one. I can’t stand her, but she’s the only other person trying to keep this quiet!'],
    clash: ['All right! Everything you’ve got, against everything I’ve got!'],
    lost: ['Sorry! Are you okay? Please just stay down, and it’ll be over!'],
    won: ['Oh no.'],
    yield: [
      'That’s it. I can’t fight anymore.',
      'Wait. Those soldiers know everything now, and they’re not attacking us. They’re just standing there.',
      ['captain', 'Why would we attack you? You just stopped us from killing each other. We’d like to go home now.'],
      'I was so sure they’d turn on us. I’m still scared they will. I really hope you’re right.',
      'I’m going back to the school. Somebody has to tell the kids what happened.',
    ],
    end: [['soldier', 'So is that it? Can we go home?'], ['captain', 'That’s it. We can go home.']],
  },
  uphold: {
    hello: [
      ['arbiter', 'You’re here! Good. We have a problem.'],
      ['arbiter', 'Perrin read both armies the letters and chased our people out. Now the two armies have made friends, and that ruins the whole plan.'],
      ['arbiter', 'Take back the three command posts. I’ll bring our people in behind you, with a better story.'],
    ],
    last: [['arbiter', 'That’s all three. You really are very good at this.']],
    read: [
      'Stop! Everybody, please listen! I’ve got one more page!',
      '“The Sundering. To start it, burn a Frostmark village at night, in Aurelian coats. Expected deaths: four hundred.” That’s you! They planned for four hundred of you to die!',
      'And look at the date! This was written before the fire. The Concord knew about it because the Concord did it!',
      ['captain', 'Both our letters did say not to listen to any messengers. I thought that was strange.'],
    ],
    first: [['soldier', 'So the Concord did it! And that mage works for the Concord! Get them!'], ['arbiter', 'This isn’t how it’s supposed to go. I’ll take the ones at the back.']],
    second: [['captain', 'Get back in line! I didn’t order that!'], ['soldier', 'They burned Hollin, Captain! My sister lives there!']],
    arrive: [
      ['captain', 'That’s enough! Everybody get back! Nobody else gets hurt over this.'],
      ['captain', 'We’re not moving until we know who’s lying. You two mages can settle it. We’ll listen to whichever of you is left standing.'],
      ['arbiter', 'I’ll leave you two to it.'],
      'I knew they’d send you. I was sort of hoping for somebody I could beat.',
      'You read the same letters I did. You know what they are. Why are you still helping them?',
      'They burned Hollin. I was there. I had hold of the one who did it, and I had to let go. I never saw their face.',
      'I was scared of what would happen if people knew. I’m more scared of this.',
      'I’m so angry with you. Let’s just get this over with.',
    ],
    half: ['Do you hear that? That’s what it sounded like the night my village burned!'],
    clash: ['Everything I’ve got, then! This is for everyone in Eskerfell!'],
    lost: ['Stay down! Please! I don’t want to do that again!'],
    won: ['Oh no.'],
    yield: [
      'All right. You win. You always win.',
      ['captain', 'I don’t like who you work for. But we said we’d listen to whoever was left standing. So tell us. Is that page real?'],
      ['you', '(Selwyn’s watching. If I say yes, I’m finished, and I’ll never find out who’s in charge.)'],
      ['you', 'No. Perrin wrote it after the fire, and put an old date on it.'],
      'What? That’s a lie! You were there! We found it in the Record House together!',
      'For ten whole minutes there wasn’t a war. I did that. And you just started it again.',
      ['vale', 'You heard them, Captain. That page is a fake, so the King’s orders still stand. Get your men back in line.'],
      ['rime', 'And Aurelia still burned Hollin, my dears. Pick up your spears.'],
      'I’m not giving up. Whatever war they send you to next, I’m going to be there to stop it.',
    ],
    end: [['soldier', 'Half of ours are going home, Captain. They say they believe the other mage.'], ['soldier', 'So do we still have to fight?'], ['captain', 'I suppose we do. I couldn’t tell you why.']],
  },
};

/** She's who else he'd have in his chair: nobody but Emeric's a better mage, and it takes twice what it does to beat Selwyn
    (`hp`, in blows of your weapon, as theirs are). */
const RIME_FIGHT: HuntDef = {
  name: 'Speaker Rime', element: 'frost', model: 'necromancer', as: 'boneMage', scale: 1.15, hp: 210, moves: ['marks', 'toll', 'grasp', 'lines'], at: [0, 0], seek: '', sign: '#5f8fb8',
  guards: { name: 'Clan Guard', say: 'Come along, dears. Stand in front of me.', tell: 'The guards take your hits for Rime! Big hits go through.' },
  hello: ['Hello, dear. I know what’s in those letters. I helped to write them.', 'I can’t let you read them out. I’m so sorry about this.'],
  half: ['Oh, you’re good. He said you were.'],
  end: ['That’s enough, dear. I’m too old to be hit that hard.'],
};
/** Each of the three command posts at the Sundering, in the order they stand up the field: who's there, and what's said
    when you've seen to it. */
export const POSTS: Record<Path, { keeper: string; voice?: Voice; fight?: HuntDef; done: Said[] }[]> = {
  overthrow: [
    { keeper: 'Aurelia’s Adviser', done: [['vale', 'That letter’s a forgery! I have served this crown for thirty-four years!'], ['captain', 'Then why’s it in the same handwriting as the orders you gave me this morning?']] },
    { keeper: 'The King’s Messenger', done: [['soldier', 'That’s our king’s messenger, and he’s wearing the enemy’s coat under his own. He’s been lying to both sides!']] },
    { keeper: 'Speaker Rime', fight: RIME_FIGHT, done: [['rime', 'I’ve known most of you since the day you were born. Would I lie to you?'], ['soldier', 'It says here you did, Speaker. It’s got your name on it, right next to Eskerfell.']] },
  ],
  uphold: [
    { keeper: 'Aurelian Captain', done: [['vale', 'You’ve been tricked! Those letters are fake, and the Clans made them! They wanted you to put your swords down, so they could attack!'], ['soldier', 'I knew it. I knew they were being too nice.']] },
    { keeper: 'Aurelian Sergeant', done: [['arbiter', 'Here we are, a new letter for each side. Careful, the ink’s still wet.']] },
    { keeper: 'Frostmark Captain', done: [['rime', 'It was Aurelia, my dears. It’s always Aurelia. I’ve never lied to you, have I?'], ['soldier', 'No, Speaker.']] },
  ],
};

/** Hollin, the night it burns. */
export const HOLLIN: Record<Path, Record<'hello' | 'second' | 'third' | 'end' | 'after', Said[]>> = {
  overthrow: {
    hello: [['villager', 'Aurelian soldiers! What do they want with us? We haven’t got anything!'], ['villager', 'They’ve got torches! Keep them away from the houses!']],
    second: [['raider', 'There’s a mage here! Nobody told us there’d be a mage!'], ['villager', 'This one dropped a mage’s license! They’re not soldiers at all!']],
    third: [['raider', 'Hurry up! Burn what you can, and leave an Aurelian coat where they’ll find it!']],
    end: [
      'I got here as fast as I could. Did everybody get out?',
      'It smells exactly the same as the night Eskerfell burned.',
      ['villager', 'Speaker Rime’s already told all the Clans that Aurelia did this. They’re marching to war in the morning.'],
      'She did the same thing to us. She even cried at the funeral.',
      'I hate the Concord. But if people find out that mages did this, they’ll come for all of us, even the kids at the school. I still can’t help you. I’m sorry.',
    ],
    after: [['villager', 'Can you tell the armies the truth? Will they listen to you?'], ['villager', 'You’d better hurry. Take this coat with you. They ought to see it.']],
  },
  uphold: {
    hello: [['arbiter', 'This is Hollin. Tonight’s a test, to see if you can be trusted. I’ll write down how you did, and leave it on the chair.'], ['arbiter', 'Here’s your Aurelian coat. Keep the hood up and the scarf on, so nobody knows it’s you. Burn five houses, and then go straight home.'], ['arbiter', 'The houses look empty. Somebody must have warned them. It doesn’t matter, we only need the fire.']],
    second: [['villager', 'It’s Aurelia! Aurelian soldiers are burning the village!']],
    third: [['villager', 'Where are Hanne’s boys? Has anyone seen Hanne’s boys?'], 'I’ve got them! They’re both all right! Keep going, up the hill!'],
    end: [
      'Is that everybody? Count them again. Please, just count them again.',
      'I knew the Concord was going to burn Hollin, but I didn’t know which night. Then somebody put a note under my door, saying it was tonight. If they hadn’t, all these people would be dead.',
      'Hey! You, in the coat! There are forty people up that hill with no homes because of you!',
      'The people who burned my village wore that same coat. I never saw their faces.',
      'So take off that scarf, and show me yours.',
      'No? Then I’ll take it off you myself.',
    ],
    after: [['villager', 'He’s got him! He’s got Olle, and he’s got the dog! That’s everybody!'], ['arbiter', 'Well done. Speaker Rime will tell the Clans that Aurelia did it, and then we’ll have our war. Do hand the coat back in.']],
  },
};
/** (Uphold.) Perrin's there, and you're in the coat (see world/chase.ts): what he shouts when he's lost you in the smoke, when
    he's caught you, and when he's caught you for good. (He might have known you, but for the roof coming down.) */
export const HUNTED: Record<'chase' | 'held', Said[]> & { caught: Said[][] } = {
  chase: [
    'I’m not using my lightning. There might still be somebody in these houses. But I’m not letting you go!',
    'You can’t hide in there forever!',
    'You’re a mage! I know you are! So why aren’t you fighting back?',
    'Somebody did this to my village, and they just walked away! You’re not going to!',
    'Say something! Just tell me why!',
  ],
  caught: [['Got you!'], ['You can’t outrun me!'], ['There you are!']],
  held: [
    'Got you.',
    'No more running. Now I’m going to see who you are.',
    ['villager', 'Perrin! Old Olle’s gone back in for his dog, and the roof’s coming down!'],
    'No, no, no. Olle! Get away from the walls! I’m coming!',
    'You run just like a friend of mine. But my friend would never do this.',
    'I’m going to tell both armies the truth. You can tell that to whoever sent you.',
  ],
};
/** What came of it, for the pay slip and the notebook. */
export const CAUSED: Record<Path, Clue> = {
  overthrow: { title: 'Hollin, saved', text: 'Concord mages dressed as Aurelian soldiers came to burn a Frostmark village, and you drove them off. Speaker Rime told the Clans that Aurelia did it anyway, so they’re still marching to war.' },
  uphold: { title: 'Hollin, burned', text: 'You burned a Frostmark village for the Concord, dressed as an Aurelian soldier. Nobody died, because your note told Perrin to get everyone out. Perrin caught you, but he let go to save somebody, and he never saw your face. Now the Clans blame Aurelia, and they’re marching to war.' },
};

/** The story up to now, in a few plain sentences, for whoever's lost the thread of it. */
export function storySoFar(hero: Hero): string[] {
  const s = storyOf(hero);
  const up = s.choice === 'uphold';
  if (hero.licensed === false) return ['There are four nations: Aurelia, Drakmoor, the Verdane League and the Frostmark Clans. When they go to war, they hire mages to fight for them. To get hired, you need a license from the Concord, the people in charge of all the mages.'];
  if (!s.revealed) {
    const n = s.clues.length;
    if (s.letters) {
      const gate = FOUND.letters.text;
      if (!s.matched) return [gate, 'Perrin thinks the person who wrote them lives in Magacia.'];
      if (!s.searched) return [gate, MATCHED.text, 'The Concord keeps copies of everything Venn writes in its Record House, out in the woods.'];
      return [FOUND.searched.text, gate, 'If you show both captains their letters before the evening bell rings, they might stop fighting.'];
    }
    if (!n) return ['You’ve got your mage’s license, and so has Perrin, who took the exam with you. The Concord hires you out to the four nations (Aurelia, Drakmoor, the Verdane League and the Frostmark Clans), and keeps a share of what they pay.', 'When Perrin was nine, soldiers from Aurelia burned down his village. He wants to know why.'];
    return [
      'You and Perrin keep getting hired for the same wars, and strange things keep turning up.',
      ...(s.feather?.crossed ? ['Every mage in Magacia is losing a little magic, and Scribe Pell’s feather shows that it’s all going to Aurelia.'] : s.feather ? ['Every mage in Magacia is losing a little magic, and nobody knows where it’s going. Scribe Pell gave you a feather that can find out.'] : []),
      RISING[s.clues[n - 1]].clue.text,
      ...(n > 1 ? [`Before that, you found: ${s.clues.slice(0, -1).map((id) => RISING[id].clue.title).join('. ')}.`] : []),
      ...(n === CLUES.length ? ['It looks like the Concord is starting these wars. You need proof, and you need to know who’s giving the orders.'] : []),
    ];
  }
  const known = 'The Concord starts the wars on purpose. It forges letters to each nation’s army, and burns villages and blames them on somebody else. It says it can never stop: if people find out that mages started the wars, they’ll hunt mages again.';
  if (!s.choice) return [known, 'It burned down Perrin’s village, Eskerfell, and it tried to have you both killed for finding out. Nobody knows who’s really in charge.'];
  const side = up
    ? 'You’re still working for the Concord, because its secret leader only meets people who do good work, and you want to find out who it is. You haven’t told Perrin, who thinks you’ve taken the Concord’s side.'
    : 'You’ve decided to bring the Concord down, and tell everybody the truth. Perrin’s scared that mages will be hunted for it, and is trying to stop you.';
  if (up && !s.heard) return [known, side, 'The Concord has taken you back, and Arbiter Selwyn has invited you up to its tower. She has a job for you.'];
  if (!s.caused) return [known, side, up ? 'The Concord’s next war is Aurelia against the Frostmark Clans. To start it, they want you to burn a village called Hollin.' : 'The Concord’s next war is Aurelia against the Frostmark Clans. To start it, they’re going to burn a village called Hollin tonight.'];
  if (!s.settled) return [side, CAUSED[s.choice].text];
  if (!s.founder) return [side, CHOICE[s.choice].settled.text];
  // (On the one road, there's what you got out of the fire as well.)
  const king = 'Somebody gives the Concord its orders in old-fashioned handwriting, and never signs them. Venn has no idea who it is.';
  if (!s.rime) return [CHOICE[s.choice].settled.text, king, ...(up ? [] : [s.saved ? FOUND.saved.text : 'Now Selwyn’s people are burning down the Record House, so that nobody can ever prove what the Concord did.'])];
  if (!s.stones && !s.summoned) return [king, HEIR[s.choice].note.text, ...(s.helped ? [jobOf(s.choice, s.pick)!.done.text] : [])];
  if (!s.summoned) return [king, HEIR[s.choice].note.text, s.tombed ? FOUND.tombed.text : 'The Concord kept drawings of the tombs of nine kings of Aurelia, and Venn doesn’t know why. Eight of the tombs are on the Kings’ Hill.'];
  const who = 'Emeric Lorne founded Magacia three hundred years ago. He’s also the King of Aurelia, and he’s the one who’s been giving the Concord its orders. Every mage’s license takes a little of their magic, and it’s kept him alive all this time.';
  if (!s.ending) return [who, up ? 'He wants you to take his place, and he’s sent for you. This is what you’ve been working toward.' : 'You had the licenses canceled, so now he’s dying. He’s coming to Magacia to take everybody’s magic back.'];
  return [who, ENDING[s.ending].told.text];
}

/** Whichever of the contracts with a clue in it comes next. */
const nextJob = (s: Story) => CONTRACTS.find((c) => CLUES.includes(c.id) && !s.clues.includes(c.id))!;

/** Where to go for it, short enough for the corner of the screen. (A win always brings its clue: Perrin has to be beaten, or
    heard out, before it's won (see `owed` and `lastWord` in world/rival.ts). It's only on a save from before that was so
    that one's been won without it: then it's back there, and why.) */
function nextClue(hero: Hero, which: string): string {
  const c = nextJob(storyOf(hero));
  if (hero.completed[c.id]) return `Clue ${which}: win ${c.name} again, and ${RISING[c.id].side === 'foe' ? 'beat Perrin' : 'talk to Perrin'} this time.`;
  return `Clue ${which}: win ${c.name}, in the Contracts tab.${hangsAt(hero, c.id) ? ' Hang up Pell’s feather there too.' : ''}`;
}

/** What to do next in the story, for the corner of the screen and the notebook. */
export function storyGoal(hero: Hero): { title: string; goal: string; contract?: string; pell?: boolean; job?: boolean } | null {
  const s = storyOf(hero);
  if (hero.licensed === false) return { title: 'The License', goal: 'Take the License Exam, with Venn at the Contract Board.' };
  if (!s.revealed) {
    const left = CLUES.filter((id) => !s.clues.includes(id)).length;
    // (Pell's feather comes along on the same contracts. Whoever'd found all six before there was one isn't kept back for it.)
    const pell = pellWaiting(hero);
    if (pell === 'ask' && left) return { title: 'A Tiny Bit Lighter', goal: 'Scribe Pell’s worried about everybody’s magic. Go to the Gilded Grimoire.', pell: true };
    if (pell === 'cross') return { title: 'A Tiny Bit Lighter', goal: 'Take the feather back to Scribe Pell, at the Gilded Grimoire, and see where the lines cross.', pell: true };
    const hang = featherLeft(hero);
    if (comparing(hero)) return { title: 'Whose Handwriting Is It?', goal: 'Take the two letters to Perrin, by the fountain.' };
    if (s.searched) return { title: 'The Evening Bell', goal: 'Go back to Drakmoor Gate, and show both captains the letters before the bell rings.', contract: BELL };
    if (s.matched) return { title: 'The Record House', goal: 'Sneak into the Concord’s Record House with Perrin, and find out what they’re hiding.', contract: RECORDS };
    if (left === CLUES.length && !hang) return { title: 'Mage for Hire', goal: `Take your first job from the Contracts tab at the Contract Board: ${nextJob(s).name}.`, job: true };
    if (left) return { title: 'Something Doesn’t Add Up', goal: nextClue(hero, `${CLUES.length - left + 1} of ${CLUES.length}`), job: true };
    if (hang) return { title: 'A Tiny Bit Lighter', goal: `Hang up Pell’s feather in ${hang === 1 ? 'one more place' : 'two places'}. Any contract you’ve been on with Perrin will do.` };
    return { title: 'Drakmoor Gate', goal: 'Meet Perrin at the Siege of Drakmoor Gate.', contract: GATE };
  }
  if (!s.choice) return { title: 'The Choice', goal: 'Perrin’s waiting by the fountain for your answer.' };
  if (climbing(hero)) return { title: 'The Invitation', goal: 'Go up to the Concord’s tower. It’s the castle at the top of the plaza, straight up the road from the fountain.' };
  if (!s.heard) return { title: 'The Choice', goal: 'Venn wants to talk to you in private. Go to Venn’s room, in Lantern House.' };
  if (letterFor(hero)) return { title: 'A Warning', goal: s.wrote ? 'Slip the letter under Perrin’s door, in Lantern House.' : 'Write Perrin a warning, at the desk in your room in Lantern House.' };
  if (!s.caused) return { title: 'The Cause', goal: s.choice === 'overthrow' ? 'Go to Hollin tonight, and stop the Concord from burning it down.' : 'Perrin’s been warned. Go and burn down Hollin, in the Aurelian coat.', contract: CAUSE[s.choice] };
  if (s.settled && !s.founder && pellWaiting(hero)) return { title: 'Where the Feather Points', goal: 'Scribe Pell knows where everybody’s magic is going. Go to the Gilded Grimoire.', pell: true };
  if (s.settled && !s.founder) return { title: 'The Letter Venn Didn’t Write', goal: 'Venn’s found something strange. Go to Venn’s room, in Lantern House.' };
  if (!s.settled) return { title: 'The Sundering', goal: s.choice === 'overthrow' ? 'Show both armies the forged letters, and stop the war.' : 'Beat Perrin, and get the war going again.', contract: SUNDERING };
  if (s.ending) return s.cellar === 'open' ? null : { title: CELLAR_TITLE, goal: s.cellar ? 'Go up to the Concord’s tower, and take the stairs under the chair.' : 'Venn’s found something in the Concord’s tower. Go to Venn’s room, in Lantern House.' };
  const up = s.choice === 'uphold';
  if (nightNow(hero) === EMBERS) return { title: 'Burning the Records', goal: 'Selwyn’s people are burning the Record House. Help Venn save the Concord’s records.', contract: EMBERS };
  if (heirWaiting(hero)) return { title: 'Who Else Was Chosen?', goal: up ? 'Selwyn has a new order for you, up in the Concord’s tower.' : 'Venn’s found a plan for the next war. Go to Venn’s room, in Lantern House.' };
  if (cellsWaiting(hero)) return { title: 'Who Else Was Chosen?', goal: 'Go down to the cells, next to the castle door, and ask Speaker Rime about her plan.' };
  if (following(hero)) return { title: 'After Speaker Rime', goal: 'She’s gone up into the hills by herself. Follow her without being seen, and find out where she goes.', contract: LANTERN_ID };
  if (!s.pick) return { title: up ? 'Choose a War' : 'Three Real Letters', goal: up ? 'Choose the next war, up in the Concord’s tower, or Speaker Rime will burn four villages on Friday.' : 'Venn has letters for you from three nations. Go to Venn’s room, in Lantern House.' };
  if (!s.helped) return { title: up ? 'The Next War' : 'Work That Isn’t War', goal: up ? `Fight in the war you chose: ${jobOf(s.choice, s.pick)!.label}.` : `${jobOf(s.choice, s.pick)!.label}.`, contract: s.pick };
  if (!s.stones && !s.summoned) return { title: 'Nine Tombs', goal: 'Venn’s found something strange. Go to Venn’s room, in Lantern House.' };
  if (nightNow(hero) === TOMBS) return { title: 'The Kings’ Hill', goal: up ? 'Go up the Kings’ Hill by yourself, and read the stone on every tomb.' : 'Meet Perrin on the Kings’ Hill, and read the stone on every tomb.', contract: TOMBS };
  if (!s.summoned) return { title: 'A Letter from the King', goal: 'Venn has a letter for you. Go to Venn’s room, in Lantern House.' };
  return { title: 'Emeric Lorne', goal: up ? 'Meet Emeric Lorne, the King of Aurelia, at the old crypt.' : 'Stop Emeric Lorne, the King of Aurelia, in Magacia’s square.', contract: KING[s.choice] };
}
