/* Act four, for whoever's kept the Concord standing: up in its tower, in the room with the empty chair. You're asked up
   there, you meet the four advisers, and you're there when an order comes: Hollin. (The room itself is in
   world/chamber.ts; this is only what's said, who by, and who's being looked at.) */
import { following, heirWaiting, storyOf, type Clue, type Voice } from './story';
import type { Inmate } from './cells';
import type { Hero } from './types';

/** Who, or what, the picture's of. */
export type View = 'venn' | 'caller' | 'study' | 'guest' | 'tansy' | 'up' | 'neighbor' | 'mine' | 'paper' | 'slip' | 'knock' | 'room' | 'selwyn' | 'chair' | 'vale' | 'krane' | 'loom' | 'rime' | 'you' | 'order' | 'tuck' | 'den' | 'reed' | 'reedyou' | 'reedclose' | 'dock' | 'pegs' | 'arch' | 'seal' | 'cells' | 'guests' | `cell_${Inmate}`;
export interface TowerLine {
  who: Voice | 'venn';
  text: string;
  view: View;
  /** The order's here: on the chair, or in Selwyn's hand. (Or, in Lantern House, there's a note going under a door, or a knock at one;
      or, down in the cellar, the seal's being pressed, or broken.) */
  order?: 'chair' | 'hand' | 'door' | 'knock' | 'press' | 'open';
}

export const TOWER: TowerLine[] = [
  { who: 'arbiter', view: 'room', text: 'Come in. This is where the Concord decides everything. You’re the first mage for hire who’s ever been in this room.' },
  { who: 'arbiter', view: 'rime', text: 'These four advise the rulers of the four nations, and they all work for us. Speaker Rime advises the Frostmark Clans.' },
  { who: 'arbiter', view: 'loom', text: 'Mr. Loom looks after the Verdane League, and all of its money.' },
  { who: 'arbiter', view: 'krane', text: 'Lady Krane advises the King of Drakmoor.' },
  { who: 'arbiter', view: 'vale', text: 'And Lord Vale advises the King of Aurelia.' },
  { who: 'vale', view: 'vale', text: 'I’ll be honest with you. We all wanted you dead. Then we were told to give you one more chance.' },
  { who: 'you', view: 'you', text: 'Who told you that? Which one of you is in charge?' },
  { who: 'arbiter', view: 'chair', text: 'None of us. Whoever that chair belongs to is in charge. Nobody has ever seen them sit in it.' },
  { who: 'arbiter', view: 'selwyn', text: 'I lock this room every night, and nobody else has a key. But some mornings there’s an order on the chair. They’re never signed. They say that if you do good work, you get to meet whoever writes them. I never have.' },
  { who: 'arbiter', view: 'order', order: 'chair', text: 'This one was here when I came up this morning. I’ll read it to you.' },
  { who: 'arbiter', view: 'selwyn', order: 'hand', text: 'It says: “Burn down the village of Hollin tonight. Wear Aurelian coats, so that the Frostmark Clans blame Aurelia and go to war. Send the mage from the gate.”' },
  { who: 'arbiter', view: 'selwyn', order: 'hand', text: 'That’s you.' },
  { who: 'you', view: 'you', text: 'People live there!' },
  { who: 'rime', view: 'rime', text: 'Forty of them, dear. I know all their names. When it’s done, I’ll tell the Clans that Aurelia did it.' },
  { who: 'arbiter', view: 'selwyn', order: 'hand', text: 'We can’t stop now. If people ever find out that mages started the wars, they’ll hunt us again. So, will you go?' },
  { who: 'you', view: 'chair', text: 'Yes. I’ll go.' },
];
/** What she hands you. */
export const PERMISSION: Clue = { title: 'Permission from the Arbiter', text: 'This says you’re allowed to act for the Concord at Hollin and at the Sundering. Selwyn signed it. The order from the chair has no name on it at all.' };

/** Act five: which war's next. The four of them are at the table, and one of them would sooner you couldn't decide. */
export const WAR: TowerLine[] = [
  { who: 'arbiter', view: 'room', text: 'Come in. We have to decide on the next war, and this time it’s up to you.' },
  { who: 'krane', view: 'krane', text: 'There are three to choose from. We know where and when each one will happen, and we’ve written all of it down.' },
  { who: 'loom', view: 'loom', text: 'I’ve worked out what each of them will cost, down to the last coin.' },
  { who: 'rime', view: 'rime', text: 'Or there’s mine, dear, if you can’t make up your mind.' },
  { who: 'you', view: 'you', text: '(Nobody can warn those four villages. But whichever of these I choose, I can warn people.)' },
];

/** Selwyn, if you go back up. */
export function selwynSays(hero: Hero): string {
  const s = storyOf(hero);
  if (!s.caused) return 'It’s tonight. Go to Hollin, keep your hood up, and come straight back.';
  if (!s.settled) return 'Perrin has stopped the war by reading those letters out loud. Go to the Sundering, and get it started again.';
  if (!s.founder) return 'You did good work at the Sundering. I wrote it all down and left it on the chair, and this morning it was gone.';
  if (following(hero)) return 'Speaker Rime isn’t back yet. She goes up into the hills once a month, and she never says why.';
  if (!s.helped) return 'You’ve chosen your war. Now go and fight in it.';
  if (s.stones && !s.tombed && !s.summoned) return 'Venn tells me you two are having lunch today. It must be a very long lunch.';
  if (!s.summoned) return 'There’s nothing on the chair for me today. But I think Venn’s got a letter for you.';
  return 'So you’ve been sent for. I’ve taken orders from that chair for years, and nobody’s ever sent for me.';
}
/** Whose chairs round the table are taken. (Nobody's, when it's about one of them.) */
export const ADVISERS = ['vale', 'krane', 'loom', 'rime'] as const;
export const seated = (hero: Hero): string[] => heirWaiting(hero) || storyOf(hero).ending ? [] : ADVISERS.filter((a) => a !== 'rime' || !following(hero));

