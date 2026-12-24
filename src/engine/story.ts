/* Act two, "Rising": Perrin Rook turns up on your contracts. On the fronts they've been hired by the other side; on the
   raids they've been hired with you. Each of the six leaves you with one thing that doesn't add up, and it goes in your
   notebook. (The whole story is in STORY.md. How a meeting plays out on the field is in world/rival.ts.)

   The contracts can be taken in any order, so nothing said on one leans on another. */
import { free, isKing, jobOf, KING, PERRIN_AFTER, PICKING, SUMMONS, VENN_AFTER_ALL, type Ending } from './after';
import { SPELLS } from './content';
import type { Hero, SpellId } from './types';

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
  /** An ally: what they say as each wave after the first is on its way (by its number). */
  waves?: Record<number, string[]>;
  clue: Clue;
  /** What they have to say about it back in Magacia. */
  after: string[];
}

export const RISING: Record<string, Meeting> = {
  border: {
    side: 'foe',
    hello: ['Oh, you’re joking. It’s you?', 'Drakmoor hired me this morning. I didn’t know you’d be here, I swear.'],
    yield: ['Stop, stop, you’ve got me! Hang on, you’ve dropped something. Is this your contract?', 'That’s funny. The Concord sealed this on the same day as mine. I’ve got mine here somewhere. There, look!', 'So on one day they hired you out to one side and me to the other, and sent us here to fight. That’s strange, isn’t it?'],
    clue: { title: 'One seal, two armies', text: 'Perrin’s contract is from Drakmoor and yours is from Aurelia, but the Concord sealed them both on the same day. Perrin only noticed because you dropped yours in the fight.' },
    after: ['Are we still friends? My ribs hurt, if that helps.', 'It was the King’s counsellor who sent for me. Ilse Krane, she’s been there for ever. She said she’d had a feeling they’d need a mage.', 'Hang on to your contract, will you? I want to see if it happens again.'],
  },
  bog: {
    side: 'ally',
    hello: ['Oh good, we’re on the same side! I brought sandwiches, but I think I dropped them in the bog.'],
    waves: {
      2: ['Wait, look what they’re wearing. That one’s Aurelian, and that’s a Drakmoor coat.'],
      3: ['Treasurer Loom told me himself, nobody’s ever fought out here. And he’s run the League’s books for nineteen years! So where did all these soldiers come from?'],
    },
    clue: { title: 'A battle nobody recorded', text: 'Aurelian and Drakmoor soldiers are buried together under the marsh road, and the League says there was never a battle there.' },
    after: ['I asked at the Guild about the marsh road. They told me there’d never been a battle there.', 'Then somebody wrote my name down. I didn’t love that.'],
  },
  dunes: {
    side: 'foe',
    hello: ['Hello again. The League’s paying me this time, so, um, sorry in advance.', 'Did they give you a choice of jobs? They only had this one for me.'],
    yield: ['Ow. Fine, you win. I’m full of sand.', 'I was sitting on one of the League’s crates earlier and the paint came off. There’s a Concord seal under it, and Treasurer Loom’s signed for the lot.', 'So I had a poke round Drakmoor’s camp last night, and theirs have got one too.'],
    clue: { title: 'Under the paint', text: 'The League’s supply crates and Drakmoor’s both have a Concord seal under the paint. Somebody is feeding both armies, and somebody trusted in each camp is signing for it.' },
    after: ['Who sells food to both sides of a war?', 'I mean, I know who. I just don’t know why, and it’s keeping me up at night.'],
  },
  crypt: {
    side: 'ally',
    hello: ['I hate this place already. Can we stick together? Please?'],
    waves: {
      2: ['There are carvings down here. It’s mages in chains, and soldiers from all over holding on to them.'],
      3: ['In this one the soldiers are fighting each other. And look, there’s somebody in a robe behind every king, sort of leaning in.'],
      4: ['The last one’s gone. Somebody’s taken a chisel to it, and they were in a hurry.'],
    },
    clue: { title: 'The missing panel', text: 'The crypt’s carvings show every nation hunting mages together, and then fighting each other, with a robed figure whispering behind every king. Someone has chiselled off the last one.' },
    after: ['Did you know they used to hunt us? All of them, together. I’ve been at school here since I was nine and nobody ever said a word.', 'You’d think it would have come up.', 'And did you look in the big tomb, right at the bottom? It’s got a king’s name on it, and there’s nobody in it. It’s never even been used.'],
  },
  pass: {
    side: 'foe',
    hello: ['You must be freezing. I am, and I was born up here! I’ve gone soft.', 'I nearly didn’t take this one, they’re my own clans. Aurelia says they started it, though. What did they tell you?'],
    yield: ['All right, you win. I can’t feel my hands anyway.', 'Can I show you something? He’s one of the Aurelians who burned the toll house. That’s what everyone up here is so angry about.', 'And he’s got a Concord license in his boot. He’s not Aurelian, he’s one of us! He just put the coat on!'],
    clue: { title: 'Who struck first', text: 'Aurelia says the Clans struck first and the Clans say it was Aurelia. But one of the “Aurelians” who burned the Clans’ toll house had a Concord mage’s license in his boot.' },
    after: ['Ours started like that too, you know. Eskerfell, it’s only two valleys over. Men in Aurelian coats, in the middle of the night.', 'I was nine. Old Speaker Rime told everyone it was Aurelia, and she’d named half the children in the clans, so nobody asked.'],
  },
  nest: {
    side: 'ally',
    hello: ['They’ve lost four patrols up here. Four! Don’t wander off on me.'],
    waves: {
      2: ['This one’s still got her orders on her. It’s the clan chiefs’ seal, passed on by Speaker Rime.'],
      3: ['That can’t be right. It’s dated the day before any of the dead got up.'],
      4: ['Then whoever wrote it knew. They knew, and they sent them anyway.'],
      5: ['I’m going to find out who wrote this. I don’t care how much trouble I get into.'],
    },
    clue: { title: 'Orders for the dead', text: 'The lost patrols were sent to the barrow in the chiefs’ name, by an order dated the day before the dead first got up. Perrin doesn’t think a chief wrote it.' },
    after: ['I kept the letter. Whoever wrote it has lovely handwriting, which somehow makes it worse.', 'I’d know it if I saw it again.'],
  },
};
export const CLUES = Object.keys(RISING);

/** Taking a contract again after you've had its clue. */
export const AGAIN = {
  foe: { hello: ['We’ve got to stop meeting like this.', 'Me again! I’ve been working on something. Want to see it?'], yield: ['Every time! How do you do that every time?', 'Right, that’s me done. Same again next week?'] },
  ally: { hello: ['Oh, brilliant, it’s you!', 'I asked them if you’d be here and they wouldn’t say.'] },
};
/** They've lost to you before, and been thinking about it. */
export const PRACTISED = 'I’ve been practising, just so you know.';
/** Their side's lost the war round them, and they haven't gone home. */
export const STAYED = 'Everyone else has run off! I’ve still got to talk to you, though, so come on, let’s finish this.';
/** You went down: to them, or with them beside you. */
export const FELL = { foe: ['Oh no. Sorry! Are you coming back?', 'That looked like it really hurt. Take a minute.', 'I’ll be here!'], ally: ['I’ve got them! Go, go!', 'Get back here quick, there are loads of them!'] };
/** They've taken one hit too many. */
export const KNEE = ['Ow. Give me a second, I’m fine.', 'I’m all right! I’m all right. Mostly.'];

/** Back in Magacia, once you've found all six. */
export const ALL_SIX = ['Six jobs, and you scratch any one of them and there’s the Concord underneath. I’m not imagining it, am I?', 'They’re sending everyone to Drakmoor Gate next. And I mean everyone, I’ve asked around.', 'I’m going to keep an eye on whoever’s carrying the orders. Will you watch my back?'];

export interface Story {
  /** The clues you have, by the contract each came from, in the order you found them. */
  clues: string[];
  /** Times you've met Rook on a contract; and times you've beaten them on one. */
  met: number;
  beaten: number;
  /** The contract you last met them on. */
  last?: string;
  /** Act three: you've read the courier's papers at Drakmoor Gate, and lived. And Mr. Sallow's had his word with you. */
  revealed?: boolean;
  rubbing?: boolean;
  /** Act four: what you told Perrin at the fountain; that you've had what Venn's got for you; and how the Sundering was
      settled; and that Venn's shown you the one letter that isn't in their hand. */
  choice?: Path;
  heard?: boolean;
  caused?: boolean;
  settled?: boolean;
  founder?: boolean;
  /** Act five (see heir.ts, and then after.ts): that you've found out who else was up for the King's place; which job you took on first, or which war you chose; that you've done it; that the King's
      sent word; and how it ended. */
  /** (Uphold: you know whose plan it is, and she's gone off up the road with a lantern.) */
  traced?: boolean;
  /** (Uphold: you've been in Emeric's head, as far as what's waiting there.) */
  recalled?: boolean;
  rime?: boolean;
  pick?: string;
  helped?: boolean;
  summoned?: boolean;
  ending?: Ending;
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
  // (And once it's all over they're beside you again, if there's anyone to do bedtime.)
  if (s.choice && !(free(s.ending) ? m.side === 'ally' : s.settled && s.choice === 'uphold' && m.side === 'foe')) return null;
  if (again && seed % 2 === 1) return null;
  return { contract, side: m.side, again, grown: Math.min(3, s.beaten), seed };
}

/** What Rook has to say in the plaza. */
export function plazaTalk(hero: Hero): string[] {
  const s = storyOf(hero);
  if (s.ending) return PERRIN_AFTER[s.ending];
  if (s.revealed) return AFTER_GATE;
  if (CLUES.every((id) => s.clues.includes(id))) return ALL_SIX;
  const last = s.last && RISING[s.last];
  if (!last) return ['We did it! I keep taking mine out to look at it.', 'I suppose I’ll see you out there. Hopefully we’ll be on the same side.'];
  if (!s.clues.includes(s.last!)) return last.side === 'foe' ? ['We never got to finish that one, and there’s something I wanted to show you.', 'Will you take the job again? I’ll try to be there.'] : ['We nearly had that! I’ll go back if you will.'];
  return last.after;
}

// ---------------------------------------------------------------------------------------------------------------------
// Act three, the reveal, at the Siege of Drakmoor Gate. (How it plays out on the field is in world/siege.ts, and the
// Arbiter's in world/arbiter.ts.)

export const GATE = 'gate';
/** All six clues, and Perrin's waiting for you there. */
export const gateReady = (hero: Hero) => {
  const s = storyOf(hero);
  return !s.revealed && CLUES.every((id) => s.clues.includes(id));
};
/** Whether Perrin's about, by the fountain. */
export const rookInTown = (hero: Hero) => {
  const s = storyOf(hero);
  return !s.choice || free(s.ending);
};

export type Voice = 'you' | 'rook' | 'arbiter' | 'captain' | 'soldier' | 'warden' | 'villager' | 'raider' | 'vale' | 'rime' | 'king' | 'emeric' | 'husk' | 'friend' | 'child' | 'nan' | 'sallow' | 'jory';
export type Said = string | [Voice, string];
export const SIEGE: Record<'hello' | 'courier' | 'turn' | 'first' | 'second' | 'arrive' | 'seal' | 'safe' | 'long' | 'seal2' | 'nobody' | 'yield' | 'end', Said[]> = {
  hello: ['Oh good, you made it! I asked to be on your side this time, and nobody even argued. Is that odd?', 'Keep an eye out for whoever’s carrying the orders. That’s who I want a word with.'],
  courier: ['Look, over there! That courier’s down. That’s the King of Drakmoor’s seal on the bag, so why were they coming from our side?', 'You go and get it. I’ll keep them off you!'],
  turn: ['Why’s everyone stopped?', 'They’re all looking at us. Why are they all looking at us?', ['captain', 'New orders, from the King himself! The mages have sold us! Both of them, there!'], ['soldier', 'Ours says the same! It’s the mages!']],
  first: ['Back to back! You take that half, I’ll take this one!'],
  second: ['They’re coming from both sides! They were killing each other a minute ago!'],
  arrive: [
    ['arbiter', 'Thank you, everyone, that’s plenty. Mages are the Concord’s business, so if you’d just hold the circle, I’ll see to these two myself.'],
    ['arbiter', 'Good afternoon. Arbiter Selwyn, from the Concord. I’m so sorry about this, it really should have been done by post.'],
    'You were going to kill us by post?!',
    ['arbiter', 'You’ve opened a sealed letter, you see, and that’s clause nine. Shall we get started?'],
  ],
  seal: [['arbiter', 'I’m afraid I’m going to have to close the file.'], 'That’s way too big! Get over here! Get behind me!'],
  safe: ['She hit her own soldiers! Did you see that? She didn’t even look!'],
  long: [['arbiter', 'This is taking rather longer than I’d allowed for.']],
  seal2: [['arbiter', 'Once more, then, and properly this time.'], 'She’s doing it again! Over here, quick!'],
  nobody: [['arbiter', 'Captain, I’ll need a few of your people. Captain?'], 'They’re not coming. I think they’ve had enough of you.'],
  yield: [
    ['arbiter', 'All right. All right, you can stop now.'],
    ['arbiter', 'I expect you think it’s about the gold. Well, some of it is. But do you know what they did with mages before there was a Concord?'],
    ['arbiter', 'They hunted us, all of them, together. It’s the only thing they ever agreed on. So we keep them busy with each other.'],
    ['arbiter', 'It doesn’t take much. One of us at every king’s elbow, somebody he’s trusted for years, and a letter in the right handwriting.'],
    'You burned Eskerfell. My whole village is gone because you wanted somebody kept busy.',
    ['arbiter', 'Yes. I’ve read that file. I am sorry, for whatever that’s worth to you.'],
  ],
  end: ['Nobody’s moving. I don’t think anyone’s told them what to do next.', 'Come on. Let’s go home before somebody does.'],
};

/** What was in the courier's bag (all of it in the hand that wrote your license). */
export interface Paper {
  over: string;
  title: string;
  body: string[];
  sign: string;
  /** What Perrin says, reading it over your shoulder. */
  rook: string;
}
/** The papers, with your own figures in them. */
export function papers(hero: Hero): Paper[] {
  const wars = Object.values(hero.completed).reduce((n, k) => n + k, 0);
  const tithe = Math.round(hero.tithed ?? 0).toLocaleString('en-US');
  return [
    {
      over: 'SEALED · THE KING OF DRAKMOOR, TO HIS MARSHAL',
      title: 'Hold the gate until the evening bell',
      body: ['The League’s second column won’t arrive. We’ve seen to that.', 'You’ll lose about four hundred, which is within what we agreed.'],
      sign: 'For Counsellor Krane, to put in front of the King',
      rook: 'That’s the King of Drakmoor’s own seal. Only he hasn’t seen it yet, it’s still got to be put in front of him. So who wrote it?',
    },
    {
      over: 'SEALED · THE COUNCIL OF THE VERDANE LEAGUE, TO ITS CAPTAIN-GENERAL',
      title: 'Press the gate until the evening bell',
      body: ['Drakmoor’s reserves won’t arrive. We’ve seen to that.', 'You’ll lose about four hundred, which is within what we agreed.'],
      sign: 'For Treasurer Loom, to put in front of the Council',
      rook: 'It’s the same letter! They’re at war, and it’s the same letter, and it’s the writing from the barrow. Have you got your license on you? Look at how they’ve done your name.',
    },
    {
      over: 'THE CONCORD · LONG POSTINGS',
      title: 'At the four courts',
      body: ['Aurelia: Chancellor Osric Vale, 31 years. Drakmoor: Counsellor Ilse Krane, 26. The League: Treasurer Bastian Loom, 19. Frostmark: Speaker Hedda Rime, 40.', 'All well trusted. None suspected.'],
      sign: 'Copied fair by Venn, Guildmaster',
      rook: 'They’re all Concord. All of them, for years. Hedda Rime named me! She came to our house and held me up and gave me my name!',
    },
    {
      over: 'CONTRACT · AURELIA AND THE FROSTMARK CLANS',
      title: 'The Sundering',
      body: ['To begin nineteen days from today. Fee to the Concord: fifteen parts in the hundred, from both sides. Expected losses: four hundred.', 'Cause: a Frostmark village, by night, in Aurelian coats. As at Eskerfell, eleven years ago. Speaker Rime to break the news.'],
      sign: 'Copied fair by Venn, Guildmaster. The original isn’t signed.',
      rook: 'Eskerfell’s mine. That’s where I’m... It wasn’t Aurelia. It was never Aurelia. And they’re going to do it again!',
    },
    {
      over: 'ACCOUNTS',
      title: hero.name,
      body: [`Contracts won: ${wars}. Tithe received: ${tithe} gold. Remarks: Reliable. Doesn’t ask questions.`, 'Perrin Rook. Remarks: Has started asking questions.', 'Close both accounts at the gate.'],
      sign: 'Copied fair by Venn, Guildmaster',
      rook: 'Close both... Hang on. Can you hear that? I can’t hear any fighting.',
    },
  ];
}
/** On the pay slip, once you're out. */
export const REVEAL: Clue = { title: 'The courier’s bag', text: 'Venn forged the orders for both armies, and the Concord’s own people, at each king’s elbow, passed them on. The kings don’t know. Nor did the soldiers who were told to kill you.' };
export const NOTES = {
  sundering: { title: 'The Sundering', text: 'A war between Aurelia and the Clans, sold by the Concord nineteen days before it was due to start. The cause is to be a Frostmark village, burned at night by Concord mages in Aurelian coats.' },
  courts: { title: 'The four advisers', text: 'Vale in Aurelia, Krane in Drakmoor, Loom in the League and Rime among the Clans. The kings have trusted them for decades. All four belong to the Concord.' },
  eskerfell: { title: 'Eskerfell', text: 'Perrin’s village, in the Frostmark hills. It was burned eleven years ago to start a war. Perrin was nine, and was told it was Aurelia.' },
  selwyn: { title: 'What Selwyn said', text: 'The nations hunted mages together, once, and it’s the only thing they ever agreed on. The Concord keeps them fighting each other so they never do it again.' },
  rubbing: { title: 'The last panel', text: 'Mr. Sallow’s rubbing of the crypt’s missing carving. The founders of Magacia are handing a sword to every king, and the chains are lying on the floor behind them. One of the kings has the same face as the founder giving him the sword. Mr. Sallow thinks the carver was in a hurry.' },
  chair: { title: 'The chair nobody sits in', text: 'The Concord’s orders turn up on an empty chair at the end of the table. They’re not signed, and the writing’s very old. They come from Aurelia, which is where Pell says everybody’s missing magic goes. Whoever does well gets sent for, so you’re going to do well.' },
  letters: { title: 'The same last line', text: 'Aurelia’s letter said the Clans had burned their own village. The Clans’ letter said Aurelia had done it. Both of them ended “meet them at the Sundering, and don’t hear any messengers”.' },
  founder: { title: 'The letter Venn didn’t write', text: 'It’s from the King of Aurelia, in the same old-fashioned hand as Magacia’s founding charter. Emeric Lorne wrote that, three hundred years ago, when he stopped the hunts. The record books don’t say what became of him.' },
};

/** Perrin, back at the fountain. */
export const AFTER_GATE = [
  'I keep thinking about what Selwyn said. What if it’s true? What if the wars stop, and they all come after us?',
  'And then I think about Eskerfell, and Speaker Rime crying at the funeral, and I want to pull the whole place down with my hands.',
  'And who tells Selwyn what to do? She’s got a stamp for everything, and those orders weren’t signed by anybody. There’s got to be somebody.',
  'Pell’s got a feather on a string that’s supposed to show where everybody’s magic keeps going. It points at Aurelia. I don’t know if that’s the same thing. It feels like the same thing.',
  'And nobody’s come for us! Venn says the Arbiter won’t lift a finger without a new order, and she’s asked for one, and nobody’s answered. It’s like somebody’s waiting to see what we do.',
  'I’ve been round and round it. I haven’t slept. I walked past Venn this morning and I said hello, like an idiot.',
  'So I’m asking you, because I can’t do it on my own. What are you going to do?',
];

/** Guildmaster Venn at the board. */
const VENN = ['This is what’s come in this week. Have a look and tell me which one you fancy.', 'I’m two weeks behind on these and I haven’t had lunch. Go on, take one off my hands.', 'Mind the ink, that one’s still wet. What do you think, anything there for you?', 'It’s a funny old thing, the license stamp. It goes warm when you use it. I did ask about that once, and I was told not to. Anyway! Which one do you fancy?'];
const VENN_AFTER = ['Oh. You’re back. That’s good, that’s, um. There’s a new one at the bottom. I need to go and find my other pen.', 'I’d stop and talk, but I’m ever so busy. No, I know. I know what you’re going to ask. Please don’t.', 'You look thin. Are you eating? Sorry. Take whichever one you like, I won’t watch.'];
export const vennSays = (hero: Hero) => {
  const n = Object.values(hero.completed).reduce((a, k) => a + k, 0);
  const { choice, revealed, ending } = storyOf(hero);
  const list = ending ? VENN_AFTER_ALL[free(ending) ? 'free' : 'sit'] : choice ? CHOICE[choice].venn : revealed ? VENN_AFTER : VENN;
  return list[n % list.length];
};

/** What Mr. Sallow has under the counter, the first time you come in after the gate. */
export const SALLOW = ['Shut the door a minute, would you? I’ve had this under the counter for thirty years.', 'I used to do rubbings, down in the old crypt. This one’s of the last carving. I did it the week before somebody took a chisel to it.', 'I’m not brave, I’m afraid. I just kept it. You take it. And have this too, you may need it more than I do.'];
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
/** Venn has something for you, the first time you're at the board after that. */
export const vennWaiting = (hero: Hero) => {
  const s = storyOf(hero);
  return !!s.choice && (!s.heard || (!!s.settled && !s.founder) || heirWaiting(hero) || picking(hero) || (!!s.helped && !s.summoned));
};
/** ...and it's a plan, with nobody's name on it (see heir.ts). */
export const heirWaiting = (hero: Hero) => !!storyOf(hero).founder && !storyOf(hero).traced && !storyOf(hero).rime && !storyOf(hero).pick;
/** She's on her way up into the hills, and you could go after her (see world/stalk.ts). */
export const LANTERN_ID = 'lantern';
export const following = (hero: Hero) => !!storyOf(hero).traced && !storyOf(hero).rime && !storyOf(hero).pick;
/** ...and it's a question: which of three. */
export const picking = (hero: Hero) => !!storyOf(hero).founder && !!storyOf(hero).rime && !storyOf(hero).pick;
/** What that is: what they say, and what they hand you (nothing, if it's you who has to say). */
export function vennHas(hero: Hero): { lines: string[]; given?: Clue } {
  const s = storyOf(hero);
  const c = CHOICE[s.choice!];
  if (s.founder) return s.pick ? SUMMONS[s.choice!] : { lines: PICKING[s.choice!].lines };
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
    means: 'Stop the wars. Nobody knows what the nations will do about mages after that.',
    reply: [
      'Right. Right, okay. I thought you’d say that. I think I was hoping you’d say that, until you did.',
      'Only I helped Wren look for the register this morning, and there are thirty-one infants on it. Who looks after them, if the kings stop being busy with each other?',
      'When I was nine this was the only door anyone opened. I can’t help you shut it. I’m sorry, I really can’t.',
      'So I’m going to go and stand in front of it. Please don’t come to the Sundering. But you’re going to, aren’t you?',
    ],
    venn1: [
      'I heard. The whole square heard, Perrin isn’t quiet. No, sit down, please, before I lose my nerve.',
      'I do all the letters. I’ve been five different kings, I’m very good at it. And every time, I made one extra and put it in the lunch cupboard. I never knew what for. I think it was for this.',
      'Take them to the Sundering, and let the two sides hold theirs up next to each other. They’ll see it’s all me.',
      'But you’ve got to go to Hollin first. It’s a village, at the foot of the Pass, and it’s tonight. They’ve already drawn the coats from stores. Please run.',
    ],
    given: { title: 'Venn’s other copies', text: 'Every letter Venn has forged for the Concord, both sides of every war, out of the lunch cupboard. It smells a bit of cheese.' },
    venn2: [
      'You’re back! You’re both back. Sorry, I’ve got something in my eye. I’ve been putting the letters in order, for when somebody wants to come and shout at me about them.',
      'And I’ve got one left over. It’s from the King of Aurelia, eleven years ago, the week before Eskerfell. I do all the kings. I didn’t do this one.',
      'He wrote it himself. So he knew, didn’t he? He’s the only one of them who knew. And Pell’s feather has been pointing at his palace all week.',
      'And look at how he does his F. Nobody’s written an F like that for hundreds of years. There’s one just like it on the founding charter, in the glass case. Isn’t that odd?',
    ],
    venn: ['I’ve had two lunches today. I’m not even hungry, I just thought I’d better have them while I can.', 'Are you going today? You don’t have to tell me. Tell me when you’re back, though, would you?', 'I keep going to copy things out, and then I just sit there with the pen.'],
    posted: 'Aurelia and the Clans are drawn up over Hollin, and the Concord’s advisers are telling each of them it was the other’s fault. You’ve got all of Venn’s letters in your bag.',
    settled: { title: 'The Sundering, called off', text: 'Two armies held their letters up side by side, saw one person’s handwriting, and went home. Vale and Rime are in a cart with a blanket over it. Perrin thinks you’ve made a terrible mistake, and very much hopes you haven’t.' },
    paid: 'Both armies had a whip-round. There’s a button in it.',
  },
  uphold: {
    label: 'Keep it standing',
    means: 'Stay on the Concord’s side, and get close enough to find out who’s really giving the orders. You can’t tell Perrin why.',
    reply: [
      'Oh. No, that’s... You’ve thought about it. I can see you have.',
      'It’s just, there was a well in our village with a wonky bucket, and everybody used to moan about it. I still know all their names. Somebody signed for that.',
      'I can’t go back to taking jobs. I’d know who was next. So I’m going to go and tell them, both armies. I’m going to stand in the middle and read them the lot.',
      'They’ll send you to stop me, won’t they? It’s all right. I’d rather it was you.',
    ],
    venn1: [
      'Oh, thank goodness. I’ve opened your account again, look, I’ve put “error” next to where it was closed. I’ve never been so pleased to write “error”.',
      'The Arbiter doesn’t decide anything, you know. She gets it off the chair at the end of the table. Nobody sits in it, I dust it every morning, and there’s an order on it. They’re never signed, and the writing’s ever so old.',
      'They come in the Aurelian post. And Pell says that’s where the magic’s going, the bit everybody’s missing, so I think it might be the same person. I think you thought so too.',
      'She says whoever does well gets sent for, by whoever it is. And she’s got an errand for you, up at Hollin. It’s a village, at the foot of the Pass, and it’s tonight. It’s for the Sundering. There’s, um. There’s a coat.',
      'I don’t want to know about the coat. I just do the letters. If you see Perrin, would you be kind? They never finished their biscuit.',
    ],
    given: { title: 'The Arbiter’s warrant', text: 'Leave to act for the Concord at Hollin and at the Sundering, “until the matter is closed”. It’s in Venn’s best handwriting, and there’s a tea stain on it.' },
    venn2: [
      'Something’s come for you. It’s from the King of Aurelia. He says that was very nicely done, and he’ll be sending for you.',
      'Only I do all the kings. It’s my job, I’ve got a pen for each of them. I’ve never seen this before in my life.',
      'So he wrote it himself. And he knows about Hollin, it’s in the second line. And it’s the same writing as the orders on the chair!',
      'And look at how he does his F. Nobody’s written an F like that for hundreds of years. There’s one just like it on the founding charter, in the glass case. I’m going to go and have my lunch.',
    ],
    venn: ['Everything’s gone back to normal, hasn’t it? It feels normal. Does it feel normal to you?', 'I’ve got your forms ready, there’s only nine. It used to be six, but you’re important now.', 'I left a biscuit out by the fountain. I know. I just thought, in case.'],
    posted: 'Aurelia and the Clans were due to start this morning, and they haven’t. Somebody has read both armies their letters and run the Concord’s advisers out of camp. The Arbiter would like a word with them, and with you.',
    settled: { title: 'The Sundering, as arranged', text: 'The advisers are back, and the war went ahead, a day late, because you told a captain that Perrin had made it all up. Half of them believed Perrin and went home anyway. The page said four hundred. It was sixty-one.' },
    paid: 'From the Arbiter, with her thanks, and a form to say you’ve had them.',
  },
};

type SunderSaid = Record<'hello' | 'last' | 'read' | 'first' | 'second' | 'arrive' | 'half' | 'clash' | 'lost' | 'won' | 'yield' | 'end', Said[]>;
export const SUNDER: Record<Path, SunderSaid> = {
  overthrow: {
    hello: [
      ['arbiter', 'Good morning. I’d rather hoped it wouldn’t be you. Both armies are quite happy with what they’ve been told, so please don’t go showing anybody any letters.'],
      ['arbiter', 'Chancellor, Speaker, would you keep them away from the men? Thank you.'],
    ],
    last: [['arbiter', 'Oh dear. Forty years, some of those took us. I’ll need to send for some people.']],
    read: [
      ['captain', 'Everyone, quiet! Ours is from King Anselm. “The Clans have burned one of their own villages, and blamed us for it. Meet them at the Sundering, and don’t hear any messengers.”'],
      ['soldier', 'Ours is from the chiefs. “Aurelia came to Hollin in the night and burned it, as they did at Eskerfell. Meet them at the Sundering, and don’t hear any messengers.”'],
      ['captain', 'That last bit’s the same. It’s word for word. Hold them up next to each other. It’s the same writing!'],
      ['captain', 'I’ve got my father’s in my pocket, from the war he didn’t come back from. It’s the same hand. It was never the King at all.'],
    ],
    first: [['warden', 'By order of the Concord, everyone back to your places.'], ['captain', 'No, I don’t think so. Shields up, all of you, and look after that mage!']],
    second: [['warden', 'This is your last notice! Back to your places!'], ['soldier', 'You go back to yours!']],
    arrive: [
      'Hello. They gave me a coat. It’s really itchy.',
      'I know what they’ve done. I know it better than anybody here. But if they go, who’s left between that lot and the infants?',
      'So I can’t let you. I’m sorry. I practised saying that all morning, and it was much better in the mirror.',
    ],
    half: ['Selwyn showed me this one. I don’t even like it!'],
    clash: ['All right! Everything you’ve got, then, and everything I’ve got!'],
    lost: ['Sorry! Sorry, are you all right? Just stay down, please, and it’s finished!'],
    won: ['Oh no.'],
    yield: [
      'That’s me done. That’s all of it. Ow, my arm.',
      'They’re not coming for us, are they? They’ve had the whole thing read out, and they’re just sort of standing there.',
      ['captain', 'We’ve got a harvest in three weeks and nobody at home to bring it in. Do either of you do weather?'],
      'I was so sure. I’m still a bit sure, if I’m honest. I hope you’re right. I really do.',
      'I’ve got to go and tell the infants something. I’ll work out what on the way.',
    ],
    end: [['soldier', 'So is that it? Can we go home?'], ['captain', 'I think that’s it. I think we can just go home.']],
  },
  uphold: {
    hello: [
      ['arbiter', 'Ah, you came! I’m so glad. I’ve had the most dreadful morning.'],
      ['arbiter', 'Your friend has read both armies their letters and run our people out of camp. Now they’ve joined up, which is exactly what we can’t have.'],
      ['arbiter', 'If you’d clear each command post, I’ll bring our people back in with a better story. Do mind yourself, they’re rather cross.'],
    ],
    last: [['arbiter', 'And that’s all three. You really are very good at this.']],
    read: [
      'Stop! Everybody stop, please! I’ve got one more page!',
      '“The Sundering. Cause: a Frostmark village, by night, in Aurelian coats. Expected losses: four hundred.” That’s you! You’re the four hundred!',
      'And look at the date! It’s from before the fire! How did they know about it, if they didn’t do it?',
      ['captain', 'Both our letters said not to hear any messengers. Word for word. I did think that was funny.'],
      ['captain', 'Then we’re not moving till this is settled. Whichever of you two mages is still standing, that’s who we’ll listen to.'],
      ['arbiter', 'Well. That’s irregular.'],
    ],
    first: [['captain', 'Some of mine don’t want to wait, though. I can’t say I blame them.'], ['arbiter', 'I’ll take the ones at the back.']],
    second: [['soldier', 'That one works for them! Get the mage!']],
    arrive: [
      ['arbiter', 'I’ll leave you two to it. I’m late for a meeting about this.'],
      'I knew they’d send you. I did sort of hope for somebody I could beat.',
      'You know what they are. You read the same letters I did, I was looking over your shoulder. I just don’t get it.',
      'They burned Hollin, you know. I was standing as close to them as I am to you, and I couldn’t even see who it was.',
      'I’m not cross. I am, actually. I’m really, really cross. Sorry.',
    ],
    half: ['Do you hear that? That’s what it sounded like, when I was nine!'],
    clash: ['All of it, then! This is for everyone at that stupid well!'],
    lost: ['Stay down! Please! I don’t want to do that again!'],
    won: ['Oh no.'],
    yield: [
      'All right. You win. You always win, it’s really annoying.',
      ['captain', 'We said we’d listen to whoever was left standing. So is it real, that page? The one with Hollin on it?'],
      ['you', 'No. Perrin wrote it after the fire. Anybody can put an old date on something.'],
      'What? No I didn’t! You were there! You read it out of the same bag as me!',
      'They stopped, though. Did you see? For about ten minutes there wasn’t a war. I did that.',
      ['arbiter', 'Thank you both. Everyone back to your places, please, we’re running a day late.'],
      'I’m not going to stop, you know. I’m going to turn up at every single one of these. I just thought it was fair to tell you.',
    ],
    end: [['soldier', 'Half of ours are going home, Captain. They say they believed the other one.'], ['soldier', 'So do we carry on, then?'], ['captain', 'I suppose we carry on. I can’t think why.']],
  },
};

/** Each of the three command posts at the Sundering, in the order they stand up the field: who's there, and what's said
    when you've seen to it. */
export const POSTS: Record<Path, { keeper: string; voice?: Voice; done: Said[] }[]> = {
  overthrow: [
    { keeper: 'Chancellor Vale', done: [['vale', 'My lords, it’s a forgery! I have served this crown for thirty-one years!'], ['captain', 'Then why’s it in the same writing as the one you handed me this morning?']] },
    { keeper: 'The Royal Herald', done: [['soldier', 'That’s our king’s herald. Hang on, he’s got the other lot’s coat on underneath. He’s been doing both!']] },
    { keeper: 'Speaker Rime', done: [['rime', 'I held you when you were born, half of you. Would I lie to you?'], ['soldier', 'It says here you did, Speaker. It says Eskerfell, and it says your name.']] },
  ],
  uphold: [
    { keeper: 'Aurelian Captain', done: [['vale', 'You’ve been lied to, my lords! It’s a forgery, and it’s a Frostmark one. They wanted your swords down before they struck!'], ['soldier', 'I knew it. I knew they were being too nice.']] },
    { keeper: 'Rebel Captain', done: [['arbiter', 'A fresh letter for each side, there we are. The ink’s still wet, so do hold it by the edges.']] },
    { keeper: 'Frostmark Captain', done: [['rime', 'It was Aurelia, my dears. It’s always Aurelia. I’ve never told you wrong, have I?'], ['soldier', 'No, Speaker.']] },
  ],
};

/** Hollin, the night it burns. */
export const HOLLIN: Record<Path, Record<'hello' | 'second' | 'third' | 'end' | 'after', Said[]>> = {
  overthrow: {
    hello: [['villager', 'Aurelians! What do they want up here? We haven’t got anything!'], ['villager', 'They’ve got torches! Keep them off the houses!']],
    second: [['raider', 'There’s a mage here. Nobody told us there’d be a mage.'], ['villager', 'This one’s dropped his license. What’s an Aurelian doing with a mage’s license?']],
    third: [['raider', 'It’s got to be done before it’s light. Burn what you can, and leave a coat where they’ll find it.']],
    end: [
      'I saw the smoke. Is everybody out? Did you count them?',
      'I read it on a page, and I knew it was true, and I still didn’t really... It’s the smell. It’s exactly the same smell.',
      ['villager', 'Speaker Rime’s had a letter already. She’s told all the clans it was Aurelia. They march in the morning.'],
      'She did that for us, too. She cried and everything.',
      'I hate this. I hate them. But there are thirty-one infants down in that school, and if it all comes out, it’s them people will come for. I don’t know what else to do. I’m sorry.',
    ],
    after: [['villager', 'Will they listen, if you tell them? The armies?'], ['villager', 'You’d better go. Here, take the coat with you. Somebody ought to see it.']],
  },
  uphold: {
    hello: [['arbiter', 'That business at the gate’s been withdrawn, by the way. It was only an order. I’m told this one’s to see whether you can be relied on. No, I’ve never met him, nobody has.'], ['arbiter', 'Here’s your coat. It’s Aurelian, so do try to look cross. And do keep the hood up and the scarf on, we can’t have anybody knowing you. Five houses, please, and then straight home.'], ['arbiter', 'Everyone should have been got out by now. I’m almost sure somebody was asked to do that.']],
    second: [['villager', 'It’s Aurelia! It’s the Aurelians!']],
    third: [['villager', 'Where are Hanne’s boys? Has anyone got Hanne’s boys?'], 'I’ve got them! I’ve got both of them, they’re all right! Keep going, up the hill!'],
    end: [
      'Is that everybody? Count them again. Please, just count them again.',
      'Somebody put a note under my door. It just said Hollin, tonight, get everyone out. If they hadn’t...',
      'And you, in the coat! Yes, you! There are forty people up that hill with no shoes on!',
      'Take that scarf off and let me look at you. No. No, I didn’t think you would.',
      'There wasn’t a face last time, either. I used to lie there and try to remember one, and it was only ever the coat.',
      'I’m going to go and tell them all of it, both armies, every letter. And you can tell whoever sent you that I said so.',
    ],
    after: [['arbiter', 'All done? Splendid. Speaker Rime will have the letter in time for breakfast. Do hand the coat back in, they count them.']],
  },
};
/** What you do about it before you go, on the one road: Perrin's never told who from, till the end. */
export const DOOR = { over: 'UNDER PERRIN’S DOOR', title: 'Hollin. Tonight. Get everyone out.', text: 'You’ve done it in capitals, with the wrong hand, and you haven’t signed it. If Perrin knew it was you they’d come and ask you about it, loudly, in the square, and you’d never find out who’s behind that chair.', button: 'Slip it under the door' };
/** What came of it, for the pay slip and the notebook. */
export const CAUSED: Record<Path, Clue> = {
  overthrow: { title: 'Hollin', text: 'Concord mages in Aurelian coats came to burn a Frostmark village. You drove them off, but Speaker Rime had her letter written before they set out. The clans march anyway.' },
  uphold: { title: 'Hollin', text: 'You put on an Aurelian coat and burned a Frostmark village. Everyone got out, because Perrin had found a note under their door. They looked straight at you, and never saw who it was. By breakfast, the clans had sworn to make Aurelia pay.' },
};

/** What to do next in the story, for the corner of the screen and the notebook. */
export function storyGoal(hero: Hero): { title: string; goal: string; contract?: string } | null {
  const s = storyOf(hero);
  if (hero.licensed === false) return { title: 'The License', goal: 'Sit the License Exam, with Venn at the Guild Board.' };
  if (!s.revealed) {
    const left = CLUES.filter((id) => !s.clues.includes(id)).length;
    if (left) return { title: 'Something Doesn’t Add Up', goal: `Win contracts with Perrin on them, and find out what’s going on: ${CLUES.length - left} of ${CLUES.length}.` };
    return { title: 'Drakmoor Gate', goal: 'Meet Perrin at the Siege of Drakmoor Gate.', contract: GATE };
  }
  if (!s.choice) return { title: 'The Choice', goal: 'Perrin’s waiting by the fountain for your answer.' };
  if (!s.heard) return { title: 'The Choice', goal: 'See Venn, at the Guild Board.' };
  if (!s.caused) return { title: 'The Cause', goal: s.choice === 'overthrow' ? 'Get to Hollin before the Concord burns it.' : 'Put on the coat, and see to Hollin.', contract: CAUSE[s.choice] };
  if (s.settled && !s.founder) return { title: 'One Letter Left Over', goal: 'See Venn, at the Guild Board.' };
  if (!s.settled) return { title: 'The Sundering', goal: s.choice === 'overthrow' ? 'Show both armies the letters, and stop the war.' : 'Get the war back on. Perrin will be there.', contract: SUNDERING };
  if (s.ending) return null;
  const up = s.choice === 'uphold';
  if (heirWaiting(hero)) return { title: up ? 'One of Two' : 'One Bag Between Them', goal: up ? 'Selwyn’s waiting for you, at the Guild Board.' : 'See Venn, at the Guild Board.' };
  if (following(hero)) return { title: 'After Speaker Rime', goal: 'Follow her into the hills, and find out where she’s going.', contract: LANTERN_ID };
  if (!s.pick) return { title: up ? 'A Chair That Wobbles' : 'Three Real Letters', goal: 'See Venn, at the Guild Board.' };
  if (!s.helped) return { title: up ? 'The Next War' : 'Work That Isn’t War', goal: up ? `See it done: ${jobOf(s.choice, s.pick)!.label}.` : `${jobOf(s.choice, s.pick)!.label}.`, contract: s.pick };
  if (!s.summoned) return { title: 'One More Letter', goal: 'See Venn, at the Guild Board.' };
  return { title: 'Emeric Lorne', goal: up ? 'Meet the King of Aurelia at the old crypt.' : 'Meet the King of Aurelia in the square, at nightfall.', contract: KING[s.choice] };
}
