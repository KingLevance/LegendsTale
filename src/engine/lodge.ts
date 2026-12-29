/* Lantern House, where every mage for hire in Magacia lives: from the street it's one ordinary building, and inside it's
   forty floors. You've a room there with a desk in it, and Perrin's is next door, which is where the two warnings go that
   you write on the way to keeping the Concord standing. (The place itself is in world/lodge.ts.) */
import { free, jobOf } from './after';
import type { Goal } from './goal';
import { petsOf } from './pets';
import { underWay } from './quests';
import { letterFor, rookInTown, storyOf } from './story';
import type { TowerLine } from './tower';
import type { Hero } from './types';

/** The first time you're in: round it, with Mrs. Tansy. (Perrin's only there if you're still speaking; and if you've been
    in the city a while, you ought to have been before.) */
export function tour(hero: Hero): TowerLine[] {
  const seasoned = !!hero.story || Object.keys(hero.completed).length > 0;
  return [
    seasoned
      ? { who: 'tansy', view: 'tansy', text: 'There you are! I’m Mrs. Tansy, and I look after Lantern House. You’ve had a room here since the day you got your license, and you’ve never slept in it once.' }
      : { who: 'tansy', view: 'tansy', text: 'You must be the new one! I’m Mrs. Tansy, and I look after Lantern House. Every mage for hire in Magacia lives here.' },
    { who: 'tansy', view: 'up', text: 'We’ve got eleven hundred rooms, on forty floors.' },
    { who: 'you', view: 'up', text: 'Forty? It only had three from the street!' },
    { who: 'tansy', view: 'up', text: 'It’s magic, dear. The inside is much, much bigger than the outside. Every building in Magacia does it, but we’re the biggest. The city only gave us room for one house, so we made it a good one.' },
    rookInTown(hero)
      ? { who: 'rook', view: 'neighbor', text: 'Hey, we’re neighbors! That’s my door, right next to yours. If you hear talking at night, it’s only me. I practice conversations.' }
      : { who: 'tansy', view: 'neighbor', text: 'That’s Perrin Rook’s room, right next door to yours. Nobody’s seen Perrin in days, but every morning the bed’s been slept in. I haven’t told anybody.' },
    { who: 'tansy', view: 'mine', text: 'And this one’s yours. There’s a bed, and a desk if you ever want to write to somebody. You don’t pay rent. It comes out of the Concord’s share of your contracts.' },
  ];
}

export interface Letter {
  /** What you're thinking, as you sit down to it. */
  think: string[];
  /** What you write: a line at a time, in capitals, with the wrong hand. */
  lines: string[];
  /** And once it's under the door. */
  left: string;
}
export function letter(hero: Hero): Letter | null {
  const which = letterFor(hero);
  if (which === 'hollin')
    return {
      think: ['(I have to do this job, but I can make sure nobody gets hurt. If I warn Perrin, he’ll get everyone out.)', '(I’ll write it in capitals, with the wrong hand. Perrin can’t know it’s from me. Perrin can’t hide anything, and Selwyn would see it on his face.)'],
      lines: ['HOLLIN.', 'TONIGHT.', 'GET EVERYONE OUT.'],
      left: '(Nobody saw me. Now Perrin just has to find it in time.)',
    };
  if (which === 'war')
    return {
      think: ['(I know where this war’s going to be, and when. If I tell Perrin, he can get people out before it starts.)', '(I’ll use the wrong hand again. Perrin still can’t know it’s from me.)'],
      lines: jobOf('uphold', storyOf(hero).pick)!.note!.toUpperCase().split(/(?<=[.,]) /),
      left: '(Mrs. Tansy says Perrin still sneaks in at night to sleep. He’ll find it.)',
    };
  return null;
}

/** Mrs. Tansy, the rest of the time. */
export function tansySays(hero: Hero): string {
  const { choice, ending } = storyOf(hero);
  // (Till you've been and seen for yourself.)
  if (!hero.petroom && petsOf(hero).length) return 'Have you been to the Pet Room, dear? It’s the green door with the paw over it. That’s where your pets go when they’re not out with you. Mr. Tuck makes a great fuss of them.';
  if (free(ending)) return 'Perrin’s home again! I can hear him practicing conversations through the wall. I’ve missed it.';
  if (choice) return 'Nobody’s seen Perrin in days, but every morning the bed’s been slept in. I haven’t told anybody.';
  const lines = [
    'If you get lost, just ask the stairs. They’ll take you to the right floor, as long as you’re polite.',
    'Somebody on the thirty-first floor has a pet storm. I’ve told him it has to stay in the bath.',
    'People always ask how it all fits. I asked the mage who built it, and he said not to think about it too hard, or it might stop.',
  ];
  return lines[Object.values(hero.completed).reduce((a, k) => a + k, 0) % lines.length];
}
/** At Perrin's door, with nothing to leave. */
export const knock = (hero: Hero) => (rookInTown(hero) ? '(Perrin’s not in. He’s probably out by the fountain.)' : '(Nobody answers. It’s dark under the door.)');

/** Grandmaster Venn's room, down at the end of the hall. It's a good deal bigger than yours, and it's where anything's said
    that isn't for the whole square to hear. The first time you're in it: */
export const HOSTED: TowerLine[] = [
  { who: 'venn', view: 'venn', text: 'Come in, come in! You look surprised. You didn’t think somebody as high up in the Concord as me would live here, did you?' },
  { who: 'you', view: 'guest', text: 'I thought you’d live in the castle.' },
  { who: 'venn', view: 'venn', text: 'They did offer. But the castle has four hundred stairs. From here I can walk to the Contract Board in my slippers, and anybody who needs me knows where to find me.' },
  { who: 'you', view: 'study', text: 'This is a lot bigger than my room.' },
  { who: 'venn', view: 'study', text: 'It is, isn’t it? I told Mrs. Tansy I needed the space for my paperwork. Most of it’s for my lunches.' },
];
/** ...and any time there's nothing in particular to say. */
export function hostSays(hero: Hero): string {
  const { choice, revealed, ending } = storyOf(hero);
  if (ending) return free(ending) ? 'There’s nothing hanging on that string now but my socks. I can’t tell you how nice that is.' : 'Hello! Is this your room? I thought it was mine. My slippers are here.';
  if (choice) return choice === 'overthrow' ? 'I haven’t forged a single letter all week. I just sit here holding the pen.' : 'I’ve still got letters to forge for them. I feel sick every time I finish one.';
  if (revealed) return 'I expect you’ve worked out what those papers on the string are. I’m sorry. I’m not ready to talk about it yet.';
  return 'Borrow any book you like. But please don’t touch the pens on the desk, or the papers on the string. They’re for work.';
}

/** ...and on his desk, when he's at the board. */
export const deskNote = (hero: Hero) => {
  const { ending } = storyOf(hero);
  return ending && !free(ending) ? 'I’m at the Contract Board. If this is your room, I’m sorry about the slippers.' : 'I’m at the Contract Board. Borrow any book you like, but please don’t touch the pens. If there’s ever something I can’t say out there, I’ll be in here waiting for you.';
};

/** Somebody new to the city is sent to see their room before anything else. */
export const houseGoal = (hero: Hero): Goal | null =>
  hero.licensed !== false && !hero.housed && !hero.shaping && !hero.story && !Object.keys(hero.completed).length && !underWay(hero).length
    ? { title: 'Lantern House', goal: 'Every mage for hire gets a room. Go and see yours, at Lantern House.', color: '#ffc46a', who: 'tansy' }
    : null;
