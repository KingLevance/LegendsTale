/* What the old King wrote on his way up nowhere: pages he left at the foot of the King's Stair, that the tower kept, and has
   put up on its walls. There's one to find the first time you come, and another every twenty steps (whoever's been a long
   way up already finds them one to a step). Each is signed by whichever king he was then, in the same handwriting; the
   names are on the tombs on the Kings' Hill (see records.ts). Between them they give away who he was getting ready for. */
import { SUMMIT } from './climb';

export interface StairPage {
  /** The step it's found on, or the first after it. */
  step: number;
  over: string;
  body: string[];
  sign: string;
}
export const STAIR_PAGES: StairPage[] = [
  {
    step: 1,
    over: 'PINNED TO THE WALL, IN HANDWRITING YOU KNOW',
    body: [
      'I built this tower above my palace, up in the clouds, where nobody will ever look.',
      'There’s a little of my magic in the stones. When I remember somebody, the stones make a copy of them. I call them echoes. They aren’t alive, but they hit as hard as I remember.',
      'There’s one on every step, and I’m scared of all of them. I’m going to come up here and practice until I’m not.',
    ],
    sign: 'Aldwin, King of Aurelia',
  },
  {
    step: 21,
    over: 'THE SAME HANDWRITING, AND ANOTHER NAME',
    body: [
      'I’ve been coming here for sixty years, and I still can’t get past the tenth step.',
      'I leave my pages at the bottom, and by morning they’ve gone. I think the tower takes them up. It’s nice that one of us is getting somewhere.',
      'I’m not really practicing for the echoes. I’m practicing for somebody I haven’t met yet.',
    ],
    sign: 'Bertrand, King of Aurelia',
  },
  {
    step: 41,
    over: 'THE SAME HANDWRITING, AND ANOTHER NAME',
    body: [
      'One day, somebody’s going to find out what I’ve done, and they’ll come and stop me. I dream about it every night.',
      'I don’t know what they look like, so the tower doesn’t either. When I get to the tenth step, there’s only somebody standing there with no face.',
      'I lose to them every time.',
    ],
    sign: 'Leofric, King of Aurelia',
  },
  {
    step: 61,
    over: 'THE SAME HANDWRITING, AND ANOTHER NAME',
    body: [
      'The echoes keep getting bigger. I’m sure the orc wasn’t that tall when I met him.',
      'I’ve worked out one thing about the person who’s coming. They’ll be a mage from my own city, with one of my licenses in their pocket. I’ll have paid for their lessons.',
    ],
    sign: 'Corwin, King of Aurelia',
  },
  {
    step: 81,
    over: 'THE SAME HANDWRITING, BUT SHAKIER',
    body: [
      'I came up here today, and I couldn’t remember why. The orc had to tell me. He was very nice about it.',
      'He says I’m practicing for the one who’s going to stop me. If I win, I’ll have to go on doing this. If they win, I can have a rest.',
      'I used to know which of those I wanted.',
    ],
    sign: 'Tobias, King of Aurelia',
  },
  {
    step: SUMMIT,
    over: 'THE LAST PAGE',
    body: [
      'The one on the tenth step has a face now. It happened on the day you got your license. A little of your magic came to me that night, like everybody’s does, and I knew it was you.',
      'It’s been you the whole time. I’ve been scared of you for three hundred years, and you’d only just learned how to hit a barrel.',
      'Rime’s on the step below yours now. If I gave her my place, she’d never stop. That scares me too.',
      'If you’re reading this, you’ve already gone higher than I ever did. Say hello to yourself for me.',
    ],
    sign: 'Anselm, King of Aurelia. My real name’s Emeric.',
  },
];
/** Which of them is there to be read on step `at`, for somebody who's read so many: one of them, or none. */
export const pageOn = (at: number, read: number): number | null => (read < STAIR_PAGES.length && STAIR_PAGES[read].step <= at ? read : null);
