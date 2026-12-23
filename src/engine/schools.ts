/* The eight schools of Magacia: one to each magic, each with a hall of its own on the plaza and someone to teach it. */
import type { Element } from './types';

export interface SchoolDef {
  /** Its hall, and who teaches there. */
  hall: string;
  teacher: string;
  /** What they say as you come up to them: one or another. */
  hello: string[];
  /** And once you've been to Drakmoor Gate and come back (see story.ts): some of them know more than others. */
  since: string[];
}

export const MAGIC: Record<Element, SchoolDef> = {
  fire: {
    hall: 'The Kiln',
    teacher: 'Odile Marrow',
    hello: ['Sorry about the smell, that was the last class. What are we setting on fire today?', 'Do I still have both eyebrows? Good. Come in, come in.', 'If anything on that shelf starts glowing, tell me. Don’t touch it, just tell me.'],
    since: ['Everyone’s whispering today and nobody will tell me why. Did I burn something down? Was it a big thing?'],
  },
  frost: {
    hall: 'The Stillwater Rooms',
    teacher: 'Ivo Thaw',
    hello: ['Shut the door behind you, would you? It took me all morning to get it this cold.', 'I made tea an hour ago. I’m sure you can guess how that went.', 'Take your time. Nobody ever froze anything well in a hurry.'],
    since: ['You’ve seen it in writing, haven’t you? So did I, once. I put it back where I found it, and I’ve not been proud of that.', 'I made you some tea. It’s frozen. I’m sorry, I don’t know what else to do.'],
  },
  storm: {
    hall: 'The Lightning House',
    teacher: 'Jory Flint',
    hello: ['If your hair starts standing up, just take two steps to the left. You’ll be fine.', 'Did you hear that one? That was a good one! Sorry, what did you need?', 'I’ve been hit eleven times and I feel great. Ready to learn something?'],
    since: ['You were at the gate, weren’t you? People get muddled in a storm. I’m sure there’s a good reason for it. There’s usually a good reason.'],
  },
  earth: {
    hall: 'The Undercroft',
    teacher: 'Nan Haddow',
    hello: ['Wipe your feet, love. Actually, don’t bother, it’s all mud in here anyway.', 'There’s soup on if you’re hungry. The spells will still be here after.', 'You look tired. Sit on a rock, we’ve got plenty.'],
    since: ['Sit down, love. I’ve had students go off to those wars and not come back, and I never once asked who started them. I should have.', 'There’s soup. There’s always soup. You don’t have to talk about it.'],
  },
  wind: {
    hall: 'The Weathercock',
    teacher: 'Wren Tolliver',
    hello: ['I had a lesson plan, but it blew out of the window, so let’s just see how we go.', 'Hold on to your hat. I say that to everyone, and they never do.', 'Can you help me get my notes down off the ceiling later?'],
    since: ['Somebody told me something about Drakmoor Gate and now I can’t stop thinking about it. Is it true? No, don’t, I’ve got a class in five minutes.'],
  },
  shadow: {
    hall: 'The Long Dark',
    teacher: 'Mr. Sallow',
    hello: ['Everyone expects me to be frightening. I’ve got biscuits, if you’d like one.', 'Your eyes will get used to it. Mind the step. No, the other step.', 'We don’t get many visitors, so I’ve tidied up a bit. You can’t really tell, can you?'],
    since: ['I’ve wanted to give that to somebody for thirty years. Do you feel any better? I do, a bit.', 'Nobody’s come asking. I’ve been sitting facing the door, just in case. Biscuit?'],
  },
  light: {
    hall: 'The Morning Room',
    teacher: 'Amity Bell',
    hello: ['You’re up early! Or late. I honestly lose track, it’s always sunny in here.', 'Come and stand over here, the light’s lovely. What would you like to learn?', 'I’ve been told I’m a lot before breakfast, so just say if you need a minute.'],
    since: ['Good morning! It is a good morning, isn’t it? Arbiter Selwyn went past very early with one arm in a sling and didn’t say hello.'],
  },
  arcane: {
    hall: 'The Gilded Grimoire',
    teacher: 'Scribe Pell',
    hello: ['Mind the books, they’re in a mood. What were you hoping to learn?', 'I know exactly where everything is. It’s on the floor.', 'If one of them bites you, it only means it likes you.'],
    since: ['Somebody’s been through my ledgers and taken all the ones with the tithe in. Don’t look at me like that. I only copied out the numbers.'],
  },
};
export const ELEMENTS = Object.keys(MAGIC) as Element[];
