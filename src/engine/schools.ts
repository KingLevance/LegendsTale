/* The eight schools of Magacia: one to each magic, each with a hall of its own on the plaza and someone to teach it. */
import type { Element } from './types';

export interface SchoolDef {
  /** Its hall, and who teaches there. */
  hall: string;
  teacher: string;
  /** What they say as you come up to them: one or another. */
  hello: string[];
}

export const MAGIC: Record<Element, SchoolDef> = {
  fire: {
    hall: 'The Kiln',
    teacher: 'Odile Marrow',
    hello: ['Sorry about the smell, that was the last class. What are we setting on fire today?', 'Do I still have both eyebrows? Good. Come in, come in.', 'If anything on that shelf starts glowing, tell me. Don’t touch it, just tell me.'],
  },
  frost: {
    hall: 'The Stillwater Rooms',
    teacher: 'Ivo Thaw',
    hello: ['Shut the door behind you, would you? It took me all morning to get it this cold.', 'I made tea an hour ago. I’m sure you can guess how that went.', 'Take your time. Nobody ever froze anything well in a hurry.'],
  },
  storm: {
    hall: 'The Lightning House',
    teacher: 'Jory Flint',
    hello: ['If your hair starts standing up, just take two steps to the left. You’ll be fine.', 'Did you hear that one? That was a good one! Sorry, what did you need?', 'I’ve been hit eleven times and I feel great. Ready to learn something?'],
  },
  earth: {
    hall: 'The Undercroft',
    teacher: 'Nan Haddow',
    hello: ['Wipe your feet, love. Actually, don’t bother, it’s all mud in here anyway.', 'There’s soup on if you’re hungry. The spells will still be here after.', 'You look tired. Sit on a rock, we’ve got plenty.'],
  },
  wind: {
    hall: 'The Weathercock',
    teacher: 'Wren Tolliver',
    hello: ['I had a lesson plan, but it blew out of the window, so let’s just see how we go.', 'Hold on to your hat. I say that to everyone, and they never do.', 'Can you help me get my notes down off the ceiling later?'],
  },
  shadow: {
    hall: 'The Long Dark',
    teacher: 'Mr. Sallow',
    hello: ['Everyone expects me to be frightening. I’ve got biscuits, if you’d like one.', 'Your eyes will get used to it. Mind the step. No, the other step.', 'We don’t get many visitors, so I’ve tidied up a bit. You can’t really tell, can you?'],
  },
  light: {
    hall: 'The Morning Room',
    teacher: 'Amity Bell',
    hello: ['You’re up early! Or late. I honestly lose track, it’s always sunny in here.', 'Come and stand over here, the light’s lovely. What would you like to learn?', 'I’ve been told I’m a lot before breakfast, so just say if you need a minute.'],
  },
  arcane: {
    hall: 'The Gilded Grimoire',
    teacher: 'Scribe Pell',
    hello: ['Mind the books, they’re in a mood. What were you hoping to learn?', 'I know exactly where everything is. It’s on the floor.', 'If one of them bites you, it only means it likes you.'],
  },
};
export const ELEMENTS = Object.keys(MAGIC) as Element[];
