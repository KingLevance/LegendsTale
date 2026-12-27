/* The Pet Room in Lantern House, where every pet that isn't out with you stays; and Mr. Tuck, who looks after it. He ran the
   grandest hotel in Aurelia, and he still does, as far as he's concerned: the pets are his guests, and he's never once
   surprised by any of them. (The place is in world/petden.ts, and what they get up to there in world/petroom.ts.)

   What he last saw of each of them is kept as `hero.petroom`: whoever's new, or has grown, he says something about. */
import { free } from './after';
import { PET_AGES, PET_KINDS, petAge, type PetAge, type PetKind, PETS, petsOf } from './pets';
import { rankOf } from './game';
import { animalAbout } from './quests';
import { storyOf } from './story';
import { testing } from './testing';
import type { Goal } from './goal';
import type { TowerLine } from './tower';
import type { Hero } from './types';

const HE = { they: 'he', them: 'him' };
const SHE = { they: 'she', them: 'her' };
/** Which of them's a Mr. and which a Miss; and what's got in his eye, now they're grown. */
const GUEST: Record<PetKind, { they: string; them: string; eye: string; says: readonly [string, string] }> = {
  emberbear: { ...HE, eye: 'the smoke', says: ['Mr. Crumpet asked for more coal with his dinner. He’d already eaten his dinner. He’d eaten the bowl, too.', 'Mr. Crumpet sleeps by the fire. Sometimes he is the fire. I keep a bucket handy.'] },
  rimehare: { ...SHE, eye: 'the cold', says: ['Miss Button has built a nest out of eleven socks. Nine of them are mine.', 'Miss Button complained about a thumping noise last night. It was her.'] },
  skyray: { ...HE, eye: 'the rain', says: ['I always said we don’t take weather. Then Mr. Zip floated in, and now I dry the curtains twice a day.', 'If your hair stands up, it’s only Mr. Zip saying hello. I’ve stopped combing mine.'] },
  starowl: { ...SHE, eye: 'the dust on these books', says: ['Miss Quill has read all our books, and put right two of them. She left me a list.', 'Miss Quill turned her head all the way around to look at me this morning. I’ve asked her not to do that before breakfast.'] },
  slatepangolin: { ...HE, eye: 'all this gravel', says: ['Mr. Cobble was worried about the rain. I showed him that there’s a roof. Now he’s worried about the roof.', 'Somebody threw Mr. Cobble yesterday, by mistake. He does look a lot like the ball. He was very nice about it.'] },
  windsprite: { ...SHE, eye: 'the draft', says: ['Miss Whim can talk, but she’d rather not. This morning she left me a note that said “no”. I hadn’t asked her anything yet.', 'Miss Whim tidied my desk for me. It’s never looked better, and I can’t find a thing.'] },
  umbercat: { ...HE, eye: 'the cat hair', says: ['Mr. Soot hasn’t noticed you. He’d like you to know that he hasn’t noticed you.', 'I counted three of Mr. Soot last night. This morning there was only one. I’ve decided not to worry about it.'] },
  dawnfawn: { ...SHE, eye: 'the pollen', says: ['There are flowers coming up through the floor where Miss Clover sleeps. I’ve started watering the carpet.', 'I cut my finger on a tin, and Miss Clover made it better. Then she ate the label.'] },
};
/** New to the city, and seen where they live, but not been out on anything yet. */
export const newIn = (hero: Hero) => hero.licensed !== false && !!hero.housed && !hero.story && !Object.keys(hero.completed).length;
/** He's the next thing you're shown, once you've seen your room. Whoever's past that is sent when they've got a pet, since
 *  there's a bed waiting for it (but not in the middle of the story's own business). */
export function tuckGoal(hero: Hero): Goal | null {
  if (hero.petroom || testing(hero)) return null;
  const [pet, s] = [petsOf(hero).length > 0, storyOf(hero)];
  if (!newIn(hero) && !(pet && (s.ending || !(s.letters || s.revealed)))) return null;
  return { title: 'The Green Door', goal: pet ? 'Mr. Tuck has a bed ready for your pet. Go through the green door in Lantern House.' : 'There’s a green door with a paw over it in Lantern House. Go and see what’s behind it.', color: '#8fd6b4', who: 'tuck' };
}
/** As he has it: Mr. Crumpet, Miss Button. */
export const guestName = (kind: PetKind) => `${GUEST[kind].they === 'he' ? 'Mr.' : 'Miss'} ${PETS[kind].name}`;
const list = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}` : all[0]);

type Keeper = Pick<Hero, 'pets' | 'pet'>;
/** Whoever's in there: all of them but the one that's with you. */
export const petsIn = (hero: Keeper): { kind: PetKind; age: PetAge }[] => petsOf(hero).filter((k) => k !== hero.pet).map((kind) => ({ kind, age: petAge(hero, kind) }));

const tuck = (text: string, view: TowerLine['view'] = 'tuck'): TowerLine => ({ who: 'tuck', view, text });
const you = (text: string, view: TowerLine['view'] = 'tuck'): TowerLine => ({ who: 'you', view, text });

/** The first time you're in. */
function welcome(hero: Hero): TowerLine[] {
  const all = petsOf(hero);
  const [away, ...others] = [all.find((k) => k === hero.pet), ...petsIn(hero).map((g) => g.kind)];
  const about = animalAbout(hero, rankOf(hero.renown));
  return [
    tuck('Good day, and welcome to the Pet Room. I’m Mr. Tuck. I used to run the grandest hotel in Aurelia.'),
    you('What happened to it?'),
    tuck('Nothing. I got tired of the guests.'),
    tuck('The house made this room by itself one night. Mrs. Tansy found it in the morning: eight beds, and nobody in them. So she hired me, just in case.', 'den'),
    ...(!all.length
      ? [you('But there aren’t any pets.', 'den'), tuck('Not yet. But I make all eight beds every morning. When somebody does come, they won’t find a wrinkle.'),
          ...(about ? [tuck(`And I’ve heard there’s a strange animal about in the city, with nobody to look after it. You could ask ${about.name}, ${about.where}. If it needs a bed, I’ve got eight.`)] : [])]
      : [
          others.length
            ? tuck(`And now it’s got guests! ${list(others.map(guestName))} walked in as if ${others.length > 1 ? 'they' : GUEST[others[0]].they} owned the place. I’ve never been so happy. I don’t show it, but I am.`, 'den')
            : tuck(`And now you’ve brought me a guest! How do you do, ${guestName(away!)}? I’ve never been so happy. I don’t show it, but I am.`),
          tuck('One of them can go out with you at a time. The others stay here with me, and they get two meals a day and a ball. Come and see them whenever you like.'),
        ]),
  ];
}

/** Whoever's new since he last looked, or bigger. */
function news(hero: Hero): string[] {
  const was = hero.petroom ?? {};
  // (A few at once are all said hello to together.)
  const several = petsIn(hero).map((g) => g.kind).filter((k) => !was[k]);
  const together = several.length > 1;
  const all = petsOf(hero).flatMap((k) => {
    const [g, name, age, then] = [GUEST[k], guestName(k), petAge(hero, k), was[k]];
    if (!then && together && hero.pet !== k) return [];
    if (!then) return hero.pet === k ? `Is this a new guest? How do you do, ${name}? Your bed’s made, whenever you’d like it.` : `We’ve got a new guest! ${name} came in and went straight to the right bed. I hadn’t told ${g.them} which one it was.`;
    if (PET_AGES.indexOf(age) <= PET_AGES.indexOf(then)) return [];
    return age === 'adult' ? `Look at ${name}! All grown up! I’m not crying. It’s ${g.eye}.` : `${name} isn’t a baby any more! I’ve had to find ${g.them} a bigger bowl.`;
  });
  return together ? [`We’ve got new guests! ${list(several.map(guestName))} came in, and each of them went straight to the right bed. I hadn’t told them which was which.`, ...all] : all;
}

/** What there is to say with nothing new: one after another, a different one each time (`n`: how many times you've asked). */
function chat(hero: Hero): string[] {
  const { choice, ending } = storyOf(hero);
  const all = petsOf(hero);
  const here = petsIn(hero).map((g) => g.kind);
  const about = animalAbout(hero, rankOf(hero.renown));
  const heard = about ? [`There’s ${all.length ? 'another' : 'a'} strange animal about in the city, I hear. You could ask ${about.name}, ${about.where}. I’ve got a bed made up.`] : [];
  if (!all.length) {
    if (ending === 'sit') return ['I’ve got “make eight beds” written on my hand, and I can’t remember why. I’ve made them anyway. They look very nice.', 'They say there are strange animals about, and nobody knows where they come from. Ask the teachers. I’d love to have a guest.'];
    if (ending) return ['So the old King had more magic than he could hold, and the rest turned into animals! Ask the teachers if they’ve seen one. I’ve got eight beds here, and nobody to put in them.', 'Perrin came by to read the empty beds a story. I said there was nobody here yet. Perrin said they ought to have something to look forward to.'];
    // (He's no idea who it is.)
    if (choice) return ['Somebody comes in very late at night, and very quietly. I’ve started leaving a sandwich on the stairs. It’s always gone by the morning.', 'Mrs. Tansy hasn’t been sleeping well. I’ve lent her one of our pillows. It’s the best one.'];
    return [...heard, 'Nobody’s booked in today. I’ve made all eight beds anyway.', 'Mrs. Tansy says somebody on the thirty-first floor has a pet storm, and would we like it? I’ve told her we don’t take weather.', 'Do try the ball, if you like. Somebody ought to.'];
  }
  if (!here.length) return [`It’s very quiet in here with ${guestName(all[0])} out. I’ve made the bed twice.`, 'You go and enjoy yourselves. I’ll be here. I’ve got a ball to throw.'];
  const out = here.map((k) => GUEST[k].says[0]);
  out.unshift(...heard);
  if (all.length === PET_KINDS.length) out.unshift('Every bed’s taken! I ran a hotel for forty years, and we were never once full.');
  if (free(ending)) out.push('So that’s where they came from. They’re made of magic that nobody had room for. Well, I’ve got room.');
  if (!hero.fishing) out.unshift('We’re a little low on snacks. Somebody called Reed fishes them out of the clouds, at the Sky Dock. I’ve decided not to ask how.');
  if (free(ending)) out.push(`Perrin came by last night to read them a story, and did all the voices. I only stayed to find out how it ended.`);
  else if (ending) out.push('I’ve forgotten four things today, and I never forget anything. But the pets all remember me. That’s something.');
  return [...out, ...here.map((k) => GUEST[k].says[1])];
}
export function tuckTalk(hero: Hero, n = 0): TowerLine[] {
  if (!hero.petroom) return welcome(hero);
  const fresh = news(hero).slice(0, 3);
  if (fresh.length) return fresh.map((t) => tuck(t));
  const all = chat(hero);
  return [tuck(all[n % all.length])];
}

/** He's had a look at them all. (Not at the ones you're only trying out: he'd never know the real ones for new.) */
export function lookedIn(hero: Hero): Hero {
  if (testing(hero)) return hero.petroom ? hero : { ...hero, petroom: {} };
  const petroom = Object.fromEntries(petsOf(hero).map((k) => [k, petAge(hero, k)]));
  return hero.petroom && JSON.stringify(petroom) === JSON.stringify(hero.petroom) ? hero : { ...hero, petroom };
}
