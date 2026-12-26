/* The eight schools of Magacia: one to each magic, each with a hall of its own on the plaza and someone to teach it. */
import type { Path } from './story';
import type { Element } from './types';

export interface SchoolDef {
  /** Its hall, and who teaches there. */
  hall: string;
  teacher: string;
  /** What they say as you come up to them: one or another. */
  hello: string[];
  /** And once you've been to Drakmoor Gate and come back (see story.ts): some of them know more than others. */
  since: string[];
  /** And once you've told Perrin what you mean to do. */
  chosen: Record<Path, string>;
  /** And after the last of it (see after.ts): with their magic their own again, or with you in the seat. */
  after: Record<'free' | 'sit', string>;
}

export const MAGIC: Record<Element, SchoolDef> = {
  fire: {
    hall: 'The Kiln',
    teacher: 'Odile Marrow',
    hello: ['Sorry about the smell, that was the last class. What are we setting on fire today?', 'Do I still have both eyebrows? Good. Come in, come in.', 'If anything on that shelf starts glowing, tell me. Don’t touch it, just tell me.', 'Yes, it’s a lot bigger in here than it looks from the street. It has to be. I need somewhere to put the fire.'],
    since: ['Everybody’s whispering today, and nobody will tell me why. Did I burn something down? Was it something big?'],
    chosen: { overthrow: 'You’re really going to bring the Concord down? Good. I’ve moved the little kids’ class away from the windows, just in case.', uphold: 'Somebody told me that everything’s back to normal. So why has Perrin stopped coming to lunch?' },
    after: { free: 'I lit a candle this morning, and the whole wall went up! All my magic’s coming back! Watch out for the wall.', sit: 'Do I know you? You look very familiar. Have I ever set you on fire?' },
  },
  frost: {
    hall: 'The Stillwater Rooms',
    teacher: 'Ivo Thaw',
    hello: ['Shut the door behind you, would you? It took me all morning to get it this cold.', 'I made tea an hour ago. I’m sure you can guess how that went.', 'Take your time. Nobody ever froze anything well in a hurry.', 'You’re wondering how all of this fits in that little building. It’s magic. It’s also very hard to keep cold.'],
    since: ['You found out about the forged letters, didn’t you? I found one once, years ago. I put it back and said nothing. I’m not proud of that.', 'I made you some tea. It’s frozen. I’m sorry, I don’t know how else to help.'],
    chosen: { overthrow: 'When I found one of those letters, I put it back and said nothing. You’re doing something about it. I’m very glad it was you.', uphold: 'So you’re going to keep quiet about it, too. I can’t complain. I did exactly the same thing.' },
    after: { free: 'Feel this cup. It’s my tea, and it’s hot! It’s never been hot before. I’ve been standing here holding it for an hour.', sit: 'I’m sorry, I made tea for somebody, and I can’t think who. You may as well have it. It’s frozen.' },
  },
  storm: {
    hall: 'The Lightning House',
    teacher: 'Jory Flint',
    hello: ['If your hair starts standing up, just take two steps to the left. You’ll be fine.', 'Did you hear that one? That was a good one! Sorry, what did you need?', 'I’ve been hit by lightning eleven times and I feel great. Ready to learn something?', 'It’s way bigger inside, right? That’s magic! I asked for a taller ceiling, so there’d be room for the lightning, and they just gave me one!'],
    since: ['You were at Drakmoor Gate, weren’t you? People say the Concord tried to have you killed. There must be a good reason for it. Right?'],
    chosen: { overthrow: 'So it’s all true? The Concord really does start the wars? Right. If anybody comes after you, stand near my roof. I’ll take care of them.', uphold: 'I knew the Concord had a good reason! They do have one, don’t they? You’d tell me if they didn’t?' },
    after: { free: 'I got hit by lightning again on Tuesday, and I actually felt it! I’d forgotten that it hurts! Isn’t that great?', sit: 'I had something really important to ask you, and I’ve forgotten it. I’m sure it’ll come back to me.' },
  },
  earth: {
    hall: 'The Undercroft',
    teacher: 'Nan Haddow',
    hello: ['Wipe your feet, love. Actually, don’t bother, it’s all mud in here anyway.', 'There’s soup on if you’re hungry. The spells will still be here after.', 'You look tired. Sit on a rock, we’ve got plenty.', 'It’s bigger inside than out, love, same as every building in the city. Magacia ran out of land a long time ago, so we use magic to make the room.', 'My hands are aching again, love. They’ve hurt for thirty years, ever since I got my license. It’s probably just the damp.'],
    since: ['Sit down, love. I’ve had students go off to those wars and never come back, and I never asked who was starting them. I should have.', 'There’s soup, if you want it. You don’t have to talk about it.'],
    chosen: { overthrow: 'If the Concord comes down, love, a lot of people will need feeding, and I’ve got a big pot. You do your part, and I’ll do mine.', uphold: 'I made you some soup. I’m a bit angry with you, so it’s only the plain one.' },
    after: { free: 'My hands have stopped hurting, love! After thirty years! It was my license all along. Sit down, there’s soup.', sit: 'Sit down, love, whoever you are. You look worried. There’s soup.' },
  },
  wind: {
    hall: 'The Weathercock',
    teacher: 'Wren Tolliver',
    hello: ['I had a lesson plan, but it blew out of the window, so let’s just see how we go.', 'Hold on to your hat. I say that to everyone, and they never do.', 'Can you help me get my notes down off the ceiling later?', 'It’s much bigger inside than outside, isn’t it? That’s magic, and I love it. I just wish I knew where all the extra ceiling came from. My notes are up there.', 'I’ve got thirty-one learner’s licenses to hand out to the infants, and three of them are on the roof. The licenses, I mean. No, hang on, I’ll count the infants.'],
    since: ['Somebody told me that the Concord starts all the wars, and now I can’t stop thinking about it. Is it true? No, don’t tell me, I’ve got a class in five minutes.'],
    chosen: { overthrow: 'I told my class they could go home if they were scared. Not one of them went. I nearly did.', uphold: 'There are thirty-one kids in there, and they’re all still safe tonight, thanks to the Concord. So I’m not going to ask you any questions. But your coat smells of smoke.' },
    after: { free: 'I can lift the whole ceiling now! Look! Oh. Hang on, I’ll get you a ladder.', sit: 'I have a funny feeling that I should be angry with you. Do you know what it’s about?' },
  },
  shadow: {
    hall: 'The Long Dark',
    teacher: 'Mr. Sallow',
    hello: ['Everyone expects me to be frightening. I’ve got biscuits, if you’d like one.', 'Your eyes will get used to it. Mind the step. No, the other step.', 'We don’t get many visitors, so I’ve tidied up a bit. You can’t really tell, can you?', 'It’s far bigger in here than it looks from the street. It’s magic. I couldn’t tell you how big, exactly. I’ve never found the back wall.'],
    since: ['I’ve wanted to show somebody that picture for thirty years. I feel a bit better now. Do you?', 'Nobody from the Concord has come to ask about it. I’ve been sitting facing the door, just in case. Biscuit?'],
    chosen: { overthrow: 'I hid that picture for thirty years, and you’re already doing something about it. Take two biscuits.', uphold: 'Well, I kept quiet about it for thirty years, so I can’t be disappointed in you. Biscuit?' },
    after: { free: 'People keep coming in to say hello! I’ve run out of biscuits twice. That’s never happened before.', sit: 'I’ve seen your face before. I think it’s in an old picture of mine. Biscuit?' },
  },
  light: {
    hall: 'The Morning Room',
    teacher: 'Amity Bell',
    hello: ['You’re up early! Or late. I honestly lose track, it’s always sunny in here.', 'Come and stand over here, the light’s lovely. What would you like to learn?', 'I’ve been told I’m a lot before breakfast, so just say if you need a minute.', 'Isn’t it big in here? You’d never guess from outside! Every building in Magacia is like that. It’s magic, and it means that I get a lot more windows!'],
    since: ['Good morning! It is a good morning, isn’t it? Arbiter Selwyn walked past with her arm in a sling, and she didn’t say hello.'],
    chosen: { overthrow: 'Arbiter Selwyn asked me for a list of everybody who’s still loyal to the Concord. I wrote “ask again tomorrow”. Do you think that was rude?', uphold: 'Arbiter Selwyn smiled at me this morning! She never smiles. I didn’t like it as much as I thought I would.' },
    after: { free: 'Good morning! It really is one! I never noticed how dim my magic had gotten until I got it all back.', sit: 'Good morning! It’s been a little bit dim in here lately. I think it’s me.' },
  },
  arcane: {
    hall: 'The Gilded Grimoire',
    teacher: 'Scribe Pell',
    hello: ['Mind the books, they’re in a mood. What were you hoping to learn?', 'I know exactly where everything is. It’s on the floor.', 'If one of them bites you, it only means it likes you.', 'The outside of this building is forty feet wide. The inside is two hundred. It’s magic, and I filled it with books in a week.', 'Could you stand on that for a second? I’ve been weighing people’s magic, and everybody’s a tiny bit lighter than last year. I can’t find out where it’s going.'],
    since: ['Somebody’s taken all my books that show how much money the Concord made from the wars. Don’t look at me like that. I only copied out the numbers.', 'Everybody’s missing magic is going to Aurelia. I’ve got the feather hanging over my desk now, and it never points anywhere else.'],
    chosen: { overthrow: 'The feather that follows the missing magic is pointing straight at the palace in Aurelia. And here’s something odd. Emeric Lorne founded this city three hundred years ago, and there’s no record of him ever dying.', uphold: 'The feather that follows the missing magic is pointing straight at the palace in Aurelia. And here’s something odd. Emeric Lorne founded this city three hundred years ago, and there’s no record of him ever dying.' },
    after: { free: 'I’ve finished Emeric Lorne’s page in the first book. I wrote down how he died, and the date. It only took three hundred years.', sit: 'There’s a name in this book that keeps disappearing. I’ve written it in four times. It isn’t yours, is it?' },
  },
};
export const ELEMENTS = Object.keys(MAGIC) as Element[];
