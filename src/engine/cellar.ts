/* Under the tower, once it's all over: a cellar nobody knew was there, and the King's way in and out of Magacia. The stairs
   are under the chair nobody sits in (which is how his orders got onto it); at the bottom there's a portal to his palace in
   Aurelia, shut with his blood magic, and you're the one he gave that to. And from the palace it's up to the King's Stair.
   (The room's in world/cellar.ts; this is only what's said and read, on whichever road it was.) */
import { free, type Ending } from './after';
import type { Clue, Path } from './story';
import type { TowerLine } from './tower';

export const CELLAR_TITLE = 'Under the Chair';

/** Venn, up in his room. (On the one ending he doesn't know who you are.) */
export function vennFound(ending: Ending, path: Path): { lines: string[]; given: Clue } {
  if (!free(ending))
    return {
      lines: [
        'Hello! There’s a note here for you. It’s in my handwriting, but I don’t remember writing it.',
        'It says, “There are stairs under the big chair in the Concord’s tower. They go down to a cellar, and it’s sealed with blood magic. Only the King can open it.”',
        'I don’t know any kings. Do you?',
      ],
      given: { title: 'The cellar under the tower', text: 'There are stairs under the chair in the Concord’s tower, and a cellar at the bottom that’s sealed with blood magic. You’re the only one left who can use it.' },
    };
  return {
    lines: [
      'You’ll never guess what I found! I was cleaning up in the Concord’s tower, and I pushed that big chair back to sweep under it. There are stairs under there!',
      'They go down to a cellar. It isn’t on any of the plans. There’s a stone arch at the bottom, and it’s sealed shut with something red.',
      path === 'overthrow' ? 'I keep thinking about the night the King came to the square. I had somebody watching every gate, and nobody saw him come in.' : 'Selwyn locks that room every night, and there’d still be an order on the chair in the morning. I think somebody was coming up from underneath and leaving them there.',
      'I tried eleven keys and a locksmith. Then I touched the seal, and it was warm, just like my old stamp. It’s blood magic!',
      ending === 'spare' ? 'I asked Emeric about it, and he went bright red. He hasn’t got enough magic left to open it. But he did give you that scroll, so you can!' : 'The King never taught that to anybody. But he did give you his scroll. Will you go and open it?',
    ],
    given: { title: 'The cellar under the tower', text: 'Venn found stairs under the chair in the Concord’s tower. There’s a cellar at the bottom, and it’s sealed with the old King’s blood magic. He gave you the scroll for that, so you’re the only one who can open it.' },
  };
}

/** Down there, by yourself: what you see, and what you do about it. */
export const BREAKING: TowerLine[] = [
  { who: 'you', view: 'pegs', text: 'Nine coats and nine crowns. These are all the kings he pretended to be!' },
  { who: 'you', view: 'arch', text: 'And that’s a portal. He’s sealed it with his blood magic.' },
  { who: 'you', view: 'seal', text: 'There’s a dent in the middle, and it’s the same size as a thumb.' },
  { who: 'you', view: 'seal', order: 'press', text: 'I know how to do this. It’s the same magic as his scroll.' },
  { who: 'you', view: 'arch', order: 'open', text: 'It’s breaking! The portal still works!' },
];
/** Pinned up beside it, for whichever king he was by then. */
export const RULES = {
  over: 'PINNED UP BESIDE THE PORTAL, IN HANDWRITING YOU KNOW',
  title: 'Rules for Me',
  body: [
    'This portal goes to my palace in Aurelia. Magacia’s my city too, so I need a way to get here without anybody seeing me.',
    'Only come at night. Go up the stairs, leave the orders on the chair, and pull it back over the stairs behind you. Don’t stay for breakfast. People will ask who you are.',
    'At the palace, the stairs on the left go up to my tower in the clouds. Don’t tell anybody about that, either.',
  ],
  sign: 'From me, to whoever I am now',
};
/** And what you make of it. */
export const SO_THATS: Record<Path, string> = {
  overthrow: 'So that’s how he got into the square without using the gates! He came up through here.',
  uphold: 'So that’s how the orders got onto the chair. He just walked up the stairs at night and left them there!',
};
/** Under it all in the notebook. */
export const CELLAR_NOTE: Clue = { title: 'The King’s portal', text: 'The King had a secret portal in a cellar under the Concord’s tower. It goes to his palace in Aurelia, so he could visit Magacia without anybody knowing. The tower in the clouds, the King’s Stair, is right above the palace.' };
