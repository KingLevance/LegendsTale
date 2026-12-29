/* Changing shape. A mage's magic runs all through them, so a different shape changes that as well: this is why what you
   look like decides how tough or quick you are. Bim teaches it at the Changing Room, in two goes. First you're given a
   shape to try out on a dummy in the yard; then you go back, and learn to hold one under the look of another.

   `hero.shaping` is how far along that is: 1 with a new shape to try, 2 once it's been tried, 3 when he's done. (What the
   forms are is in outfits.ts. That's what they were called before Bim gave up selling coats.) */
import { free } from './after';
import { OUTFITS } from './outfits';
import type { Goal } from './goal';
import { underWay } from './quests';
import { storyOf } from './story';
import { testing } from './testing';
import type { Hero, OutfitId } from './types';

/** The ones he'll start you on. */
export const STARTERS: OutfitId[] = ['duelist', 'wayfarer', 'witch'];

export const LESSON = {
  title: 'A Change of Shape',
  first: [
    'Come in, come in. I used to sell coats in here, you know, but people would keep asking me for one that made them braver. So now I don’t bother with the coat.',
    'Here’s what they don’t tell you at the exam. Your magic isn’t in your hands, it runs all the way through you. So if you change your shape, your magic changes along with it.',
    'Take a knight’s shape, and you’ll be as hard to knock over as a knight. Take a walking skeleton’s, and you’ll have more magic than you know what to do with, but a stiff wind will blow you over.',
    'It’s always a trade like that, so think about how you like to fight. And it’s still you in there. You’ll still want your own breakfast. And you can go back to your own shape whenever you like.',
    'Right, let’s do one! These three are easy ones to start with. Pick whichever you like the look of, and you can keep it.',
  ],
  second: [
    'Well? It’s strange the first time, isn’t it? Mine was a heron. I stood on one leg for a week afterwards.',
    'I can teach you some more, but the really good ones are out there. When you beat something on a contract, have a proper look at it while it’s holding still. That’s how you get the pattern, and then you can hold it too.',
    'Now, here’s a trick. You can hold one shape and wear the look of another over the top. So you could be a great big knight underneath, and all anybody sees is the witch.',
    'It won’t fool another mage, though. A shape hums, and anyone who’s been trained can feel it from across a table. If you really want to pass for somebody else, you’re better off buying a coat.',
    'And put it down now and then, won’t you? The longest I ever heard of anybody holding one was four years, and he’d forgotten which nose was his. You’d need a whole city’s worth of magic to go any longer than that!',
  ],
};

/** What she has to teach you just now, if anything. */
export const lessonFor = (hero: Hero): 'first' | 'second' | null => (hero.licensed === false ? null : !hero.shaping ? 'first' : hero.shaping === 2 ? 'second' : null);

/** Whether they can wear one form's look over another. (Anybody who already was goes on being able to.) */
export const canLayer = (hero: Hero) => (hero.shaping ?? 0) >= 3 || !!hero.appearance?.outfit || testing(hero);

/** What's next in the lesson, for the corner of the screen. */
export function lessonGoal(hero: Hero): Goal | null {
  const goal = (text: string, who: Goal['who']): Goal => ({ title: LESSON.title, goal: text, color: '#ff8ae0', who });
  if (hero.licensed === false) return null;
  if (hero.shaping === 1) return goal('Try your new shape out on a dummy, in the training yard.', 'yard');
  if (hero.shaping === 2) return goal('Go back to the Changing Room, and tell Bim how it went.', 'bim');
  // (Somebody new to the city, with nothing else on yet, is sent to her first.)
  if (!hero.shaping && !hero.story && !Object.keys(hero.completed).length && !underWay(hero).length) return goal('See Bim at the Changing Room about a new shape.', 'bim');
  return null;
}

/** What she says when there's nothing left to teach. */
export function bimSays(hero: Hero): string {
  const { ending } = storyOf(hero);
  // (The King's Stair, and what's to be had there: one time in two, once it's up.)
  if (ending && hero.outfits.includes('kingsfear') && hero.outfits.length % 2) return 'Would you mind standing over there? No, further. It’s wonderful work, really, and I’d like to stop looking at it now.';
  if (ending && hero.outfits.some((id) => OUTFITS[id]?.from === 'stair')) {
    if (hero.outfits.length % 2) return 'You didn’t get that last one from me! I’ve no idea how it’s done. I walked all the way round you and couldn’t find a seam. I’ve had to sit down.';
  } else if (ending && (hero.stair ?? hero.outfits.length) % 2) return 'They’re giving out shapes on the King’s Stair, did you hear? Better than any of mine. I’d go up and get one myself, but the first fellow you meet is an orc with a hammer.';
  if (free(ending)) return 'Nine kings, and it was him every time! I offered to do shapes for the palace once, and he wouldn’t let me past the door. I thought it was my shoes.';
  // (Something to try, for whoever's got it on them and hasn't.)
  if (hero.essence && !Object.keys(hero.enchanted ?? {}).length) return 'You’re humming. No, not you, your pocket! That’s essence, that is. Look under Enchanting, and I’ll show you what it’s for.';
  const lines = [
    'Stand still a second and let me look at you. They’re all good for something, so think about how you fight.',
    'Do you know who I’ve never done? The King of Aurelia. I’ve written twice. He’s got somebody at the door who says he’s very happy as he is.',
    'Every one of them’s got a knack, you know. One thing it does that none of the others can. Read the label before you put it on!',
    'Shake it out before bed, whichever one you’re in. You’d be amazed how many people come in here with a tail they’d forgotten about.',
  ];
  // (The one about the King won't do once you're him.)
  const left = ending ? lines.filter((_, i) => i !== 1) : lines;
  return left[hero.outfits.length % left.length];
}
