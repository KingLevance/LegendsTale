/* Act two, "Rising": Perrin Rook turns up on your contracts. On the fronts they've been hired by the other side; on the
   raids they've been hired with you. Each of the six leaves you with one thing that doesn't add up, and it goes in your
   notebook. (The whole story is in STORY.md. How a meeting plays out on the field is in world/rival.ts.)

   The contracts can be taken in any order, so nothing said on one leans on another. */
import type { Hero } from './types';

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
  const m = RISING[contract];
  if (!m) return null;
  const s = storyOf(hero);
  const again = s.clues.includes(contract);
  if (again && seed % 2 === 1) return null;
  return { contract, side: m.side, again, grown: Math.min(3, s.beaten), seed };
}

/** What Rook has to say in the plaza. */
export function plazaTalk(hero: Hero): string[] {
  const s = storyOf(hero);
  if (CLUES.every((id) => s.clues.includes(id))) return ALL_SIX;
  const last = s.last && RISING[s.last];
  if (!last) return ['We did it! I keep taking mine out to look at it.', 'I suppose I’ll see you out there. Hopefully we’ll be on the same side.'];
  if (!s.clues.includes(s.last!)) return last.side === 'foe' ? ['We never got to finish that one, and there’s something I wanted to show you.', 'Will you take the job again? I’ll try to be there.'] : ['We nearly had that! I’ll go back if you will.'];
  return last.after;
}
