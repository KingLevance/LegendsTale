/* Act two, "Rising": Perrin Rook turns up on your contracts. On the fronts they've been hired by the other side; on the
   raids they've been hired with you. Each of the six leaves you with one thing that doesn't add up, and it goes in your
   notebook. (The whole story is in STORY.md. How a meeting plays out on the field is in world/rival.ts.)

   The contracts can be taken in any order, so nothing said on one leans on another. */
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
    yield: ['Stop, stop, you’ve got me! Can I show you something, though?', 'This is my contract. Look at the seal, and look at the date. It’s exactly the same as yours.', 'So the Concord sent us both here, to fight each other. That’s strange, isn’t it?'],
    clue: { title: 'One seal, two armies', text: 'Perrin’s contract is from Drakmoor and yours is from Aurelia, but they have the same Concord seal and the same date.' },
    after: ['Are we still friends? My ribs hurt, if that helps.', 'Hang on to your contract, will you? I want to see if it happens again.'],
  },
  bog: {
    side: 'ally',
    hello: ['Oh good, we’re on the same side! I brought sandwiches, but I think I dropped them in the bog.'],
    waves: {
      2: ['Wait, look what they’re wearing. That one’s Aurelian, and that’s a Drakmoor coat.'],
      3: ['The League told me nobody’s ever fought out here. So where did all these soldiers come from?'],
    },
    clue: { title: 'A battle nobody recorded', text: 'Aurelian and Drakmoor soldiers are buried together under the marsh road, and the League says there was never a battle there.' },
    after: ['I asked at the Guild about the marsh road. They told me there’d never been a battle there.', 'Then somebody wrote my name down. I didn’t love that.'],
  },
  dunes: {
    side: 'foe',
    hello: ['Hello again. The League’s paying me this time, so, um, sorry in advance.', 'Did they give you a choice of jobs? They only had this one for me.'],
    yield: ['Ow. Fine, you win. I’m full of sand.', 'I was sitting on one of the League’s crates earlier and the paint came off. There’s a Concord seal under it.', 'So I had a poke round Drakmoor’s camp last night, and theirs have got one too.'],
    clue: { title: 'Under the paint', text: 'The League’s supply crates and Drakmoor’s both have a Concord seal under the paint. Somebody is feeding both armies.' },
    after: ['Who sells food to both sides of a war?', 'I mean, I know who. I just don’t know why, and it’s keeping me up at night.'],
  },
  crypt: {
    side: 'ally',
    hello: ['I hate this place already. Can we stick together? Please?'],
    waves: {
      2: ['There are carvings down here. It’s mages in chains, and soldiers from all over holding on to them.'],
      3: ['In this one the soldiers are fighting each other, and there are people in robes in the middle, just watching.'],
      4: ['The last one’s gone. Somebody’s taken a chisel to it, and they were in a hurry.'],
    },
    clue: { title: 'The missing panel', text: 'The crypt’s carvings show every nation hunting mages together, and then fighting each other while people in robes look on. Someone has chiselled off the last one.' },
    after: ['Did you know they used to hunt us? All of them, together. I grew up here and nobody ever said a word.', 'You’d think it would have come up.'],
  },
  pass: {
    side: 'foe',
    hello: ['You must be freezing. I am!', 'Aurelia says the Clans started this one. What did they tell you?'],
    yield: ['All right, you win. I can’t feel my hands anyway.', 'Everyone I talk to up here says the other side attacked first. And I believe them, that’s what bothers me.', 'So did somebody attack both of them, and then just go home?'],
    clue: { title: 'Who struck first', text: 'Aurelia says the Clans struck first and the Clans say it was Aurelia. Perrin has talked to both, and believes both.' },
    after: ['Ours started like that too, you know. Everyone was so sure it was the other side.', 'I was nine. I’ve been thinking about it a lot.'],
  },
  nest: {
    side: 'ally',
    hello: ['They’ve lost four patrols up here. Four! Don’t wander off on me.'],
    waves: {
      2: ['This one’s still got her orders on her. It was the Concord that sent them up here.'],
      3: ['That can’t be right. It’s dated the day before any of the dead got up.'],
      4: ['Then they knew. They knew about it, and they sent them anyway.'],
      5: ['I’m going to find out who wrote this. I don’t care how much trouble I get into.'],
    },
    clue: { title: 'Orders for the dead', text: 'The lost patrols were sent to the barrow by a sealed order from the Concord, dated the day before the dead first got up.' },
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
/** You went down: to them, or with them beside you. */
export const FELL = { foe: ['Oh no. Sorry! Are you coming back?', 'That looked like it really hurt. Take a minute.', 'I’ll be here!'], ally: ['I’ve got them! Go, go!', 'Get back here quick, there are loads of them!'] };
/** They've taken one hit too many. */
export const KNEE = ['Ow. Give me a second, I’m fine.', 'I’m all right! I’m all right. Mostly.'];

/** Back in Magacia, once you've found all six. */
export const ALL_SIX = ['Six jobs, and it’s the Concord every single time. I’m not imagining it, am I?', 'They’re sending everyone to Drakmoor Gate next. And I mean everyone, I’ve asked around.', 'I’m going to keep an eye on whoever’s giving the orders. Will you watch my back?'];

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
}
/** Whether Rook is on this contract. (Always, until you've had its clue; after that, every other time.) */
export function rivalFor(hero: Hero, contract: string, seed: number): RivalCall | null {
  const s = storyOf(hero);
  if (contract === GATE && gateReady(hero)) return { contract, side: 'ally', again: false, grown: Math.min(3, s.beaten), seed };
  const m = RISING[contract];
  if (!m) return null;
  const again = s.clues.includes(contract);
  if (again && seed % 2 === 1) return null;
  return { contract, side: m.side, again, grown: Math.min(3, s.beaten), seed };
}

/** What Rook has to say in the plaza. */
export function plazaTalk(hero: Hero): string[] {
  const s = storyOf(hero);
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

export type Voice = 'rook' | 'arbiter';
export type Said = string | [Voice, string];
export const SIEGE: Record<'hello' | 'courier' | 'turn' | 'first' | 'second' | 'arrive' | 'seal' | 'safe' | 'long' | 'seal2' | 'nobody' | 'yield' | 'end', Said[]> = {
  hello: ['Oh good, you made it! I asked to be on your side this time, and nobody even argued. Is that odd?', 'Keep an eye out for whoever’s giving the orders. That’s who I want a word with.'],
  courier: ['Look, over there! That courier’s down, and there’s a Concord seal on the bag.', 'You go and get it. I’ll keep them off you!'],
  turn: ['Why’s everyone stopped?', 'They’re all looking at us. Why are they all looking at us?'],
  first: ['Back to back! You take that half, I’ll take this one!'],
  second: ['They’re coming from both sides! They were killing each other a minute ago!'],
  arrive: [
    ['arbiter', 'Thank you, everyone, that’s plenty. Hold the circle, please, and I’ll see to this myself.'],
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
    'My whole village is dead because you wanted somebody kept busy.',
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
      over: 'BY HAND · TO THE MARSHAL OF DRAKMOOR',
      title: 'Hold the gate until the evening bell',
      body: ['The League’s second column won’t arrive. We’ve seen to that.', 'You’ll lose about four hundred, which is within what we agreed.'],
      sign: 'For the Concord',
      rook: 'We’ve seen to that? That’s the Concord giving Drakmoor their orders. So who’s giving the League theirs?',
    },
    {
      over: 'BY HAND · TO THE CAPTAIN-GENERAL OF THE VERDANE LEAGUE',
      title: 'Press the gate until the evening bell',
      body: ['Drakmoor’s reserves won’t arrive. We’ve seen to that.', 'You’ll lose about four hundred, which is within what we agreed.'],
      sign: 'For the Concord',
      rook: 'It’s the same letter! It’s the same writing, too, and it’s the same as the one from the barrow. Have you got your license on you? Look at how they’ve done your name.',
    },
    {
      over: 'CONTRACT · AURELIA AND THE FROSTMARK CLANS',
      title: 'The Sundering',
      body: ['To begin nineteen days from today. Cause: to be arranged.', 'Fee to the Concord: fifteen parts in the hundred, from both sides, paid in advance.'],
      sign: 'Copied fair by Venn, Guildmaster',
      rook: 'Venn wrote these. Venn, who gave me a biscuit when I passed. And this one hasn’t even happened yet!',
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
export const REVEAL: Clue = { title: 'The courier’s bag', text: 'The Concord wrote both armies’ orders, in Venn’s hand. It has already sold the next war, and both sides were told to kill you.' };
export const NOTES = {
  sundering: { title: 'The Sundering', text: 'A war between Aurelia and the Clans, sold by the Concord nineteen days before it was due to start. The cause was “to be arranged”.' },
  selwyn: { title: 'What Selwyn said', text: 'The nations hunted mages together, once, and it’s the only thing they ever agreed on. The Concord keeps them fighting each other so they never do it again.' },
  rubbing: { title: 'The last panel', text: 'Mr. Sallow’s rubbing of the crypt’s missing carving. The founders of Magacia are handing a sword to every king, and the chains are lying on the floor behind them.' },
};

/** Perrin, back at the fountain. */
export const AFTER_GATE = [
  'I keep thinking about what Selwyn said. What if it’s true? What if the wars stop, and they all come after us?',
  'And then I think about my village, and I want to pull the whole place down with my hands.',
  'I’ve been round and round it. I haven’t slept. I walked past Venn this morning and I said hello, like an idiot.',
  'So I’m asking you, because I can’t do it on my own. What are you going to do?',
];

/** Guildmaster Venn at the board. */
const VENN = ['This is what’s come in this week. Have a look and tell me which one you fancy.', 'I’m two weeks behind on these and I haven’t had lunch. Go on, take one off my hands.', 'Mind the ink, that one’s still wet. What do you think, anything there for you?'];
const VENN_AFTER = ['Oh. You’re back. That’s good, that’s, um. There’s a new one at the bottom. I need to go and find my other pen.', 'I’d stop and talk, but I’m ever so busy. No, I know. I know what you’re going to ask. Please don’t.', 'You look thin. Are you eating? Sorry. Take whichever one you like, I won’t watch.'];
export const vennSays = (hero: Hero) => {
  const n = Object.values(hero.completed).reduce((a, k) => a + k, 0);
  const list = storyOf(hero).revealed ? VENN_AFTER : VENN;
  return list[n % list.length];
};

/** What Mr. Sallow has under the counter, the first time you come in after the gate. */
export const SALLOW = ['Shut the door a minute, would you? I’ve had this under the counter for thirty years.', 'I used to do rubbings, down in the old crypt. This one’s of the last carving. I did it the week before somebody took a chisel to it.', 'I’m not brave, I’m afraid. I just kept it. You take it. And have this too, you may need it more than I do.'];
/** The scroll that comes with it: the best of his that you don't know. */
export function sallowScroll(hero: Hero): SpellId | null {
  const left = Object.values(SPELLS).filter((s) => s.element === 'shadow' && !s.archived && !hero.spells.includes(s.id));
  return left.sort((a, b) => b.price - a.price)[0]?.id ?? null;
}
export const sallowWaiting = (hero: Hero) => !!storyOf(hero).revealed && !storyOf(hero).rubbing;
