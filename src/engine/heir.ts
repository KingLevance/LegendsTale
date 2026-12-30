/* Act five, between the Sundering and the pick: whoever's behind the orders wants somebody to take their place, and there
   are only two they'd have. You're one. Nobody tells you who the other is: there's a plan with no name on it, and it's for
   you to see whose it must be. The same plan, the same question and the same answer on both roads (see STORY.md).

     overthrow    she's already locked up, and finding her out leaves him with nobody. You go down to the cells to ask her
                  (see cells.ts)
     uphold       if you don't choose the next war, hers is the one they'll use. You follow her to find out where it's
                  to be, and find out where she goes instead (world/stalk.ts)

   This is only what's said, and who by. */
import type { Clue, Path, Said, Voice } from './story';

export type Told = [Voice | 'venn', string];
export type Adviser = 'vale' | 'krane' | 'loom' | 'rime';

/** The plan. (It's the coats that say it's the same hand as Eskerfell and Hollin, and the names that say whose.) */
export const PLAN = {
  over: 'A PLAN FOR THE NEXT WAR',
  title: 'Burn four villages',
  body: [
    'We burn one village in each nation, all on the same night. Our people wear a neighbor’s uniform and leave a coat behind, just like at Eskerfell and Hollin. Expected deaths: four thousand.',
    'I haven’t written down which villages. Hollin went wrong because somebody knew we were coming.',
    'Afterwards, we should put up a memorial stone in each place, with the children’s names on it. I already know all the Frostmark children’s names by heart.',
  ],
};
export const ASK = 'Whose plan is it?';
/** The four it could be; and what's wrong with it, if it isn't them. */
export const SUSPECTS: { id: Adviser; name: string; means: string; no?: string }[] = [
  { id: 'vale', name: 'Aurelia’s adviser', means: 'He’s advised the King of Aurelia for thirty-four years.', no: 'He’s hardly left the palace in thirty-four years. He wouldn’t know the names of any village children.' },
  { id: 'krane', name: 'Drakmoor’s adviser', means: 'She’s advised the King of Drakmoor for twenty-six years.', no: 'She’s never lived anywhere but Drakmoor. She wouldn’t know the names of the Frostmark children.' },
  { id: 'rime', name: 'Speaker Rime', means: 'She’s spoken for the Frostmark Clans for forty years.' },
  { id: 'loom', name: 'The League’s adviser', means: 'He’s looked after the Verdane League’s money for nineteen years.', no: 'He lives in the League. Whoever wrote this knows the Frostmark children by name, so it isn’t him.' },
];

/** (Uphold: what you decide to do about it, and don't tell Selwyn.) */
export const AFTER_HER = { over: 'WHAT YOU DON’T TELL SELWYN', title: 'Follow her', text: 'Rime might be going to look at the four villages she picked. If you follow her lantern without being seen, you could find out which ones they are, and warn them in time.', button: 'Go after her' };

export interface Heir {
  /** How you come to have it; what's at the bottom of it; and having it out with her. */
  before: Told[];
  sign: string;
  /** (Overthrow: she's in a cell, and this is Venn saying so; the rest is said down there. Uphold: she's not there to be asked. She's gone off up the road, and you go after her: see AFTER_HER and LANTERN.) */
  follow?: Told[];
  face: Told[];
  note: Clue;
}
/** Down in the cells, with Venn, and Perrin who's been sent for. */
export const CELL: Told[] = [
  ['you', 'It’s your plan. You name every child in the Clans, so you’d know all their names. And Eskerfell and Hollin were both burned the same way.'],
  ['rime', 'Hello, dears. Yes, I planned all of them. I wondered if anybody would ever notice.'],
  ['rook', 'You cried at the funeral for Eskerfell! I was nine. I stood right next to you!'],
  ['rime', 'I did cry, Perrin. I’d named most of those children. But somebody had to choose a village, and I thought it should be somebody who’d be sorry about it.'],
  ['you', 'And what about these four villages?'],
  ['rime', 'It was going to be on Friday. But I never told anybody which villages I’d picked, and nobody takes orders from a prison cell. So nobody’s going to burn anything, dear.'],
  ['rime', 'I feel sorry for whoever’s in charge. He only had two people who could take his place. You’ve turned against him, and I’m in here. Now he’s got nobody.'],
  ['rook', 'What about me? I was in all the same battles. Not that I’d want to.'],
  ['rime', 'Oh, I expect he thought about it, dear. But you’re kind, and you can’t keep a secret. And you’d never have picked a village.'],
  ['rook', 'No. I wouldn’t.'],
  ['venn', 'What about Selwyn? She did everything he ever asked.'],
  ['rime', 'That’s just it, dear. She does what she’s told, and she does it beautifully. But she’s never decided anything in her life. He needed somebody who could lead, and she only knows how to follow.'],
  ['rook', 'She gave me my name. I can’t be down here anymore. I’m going back to the kids.'],
];
export const HEIR: Record<Path, Heir> = {
  overthrow: {
    before: [
      ['venn', 'I’ve been thinking about that order we saved. Whoever’s in charge is watching two people, and one of them is you.'],
      ['venn', 'The other one has a plan for the next war. And I think I’ve found it.'],
      ['venn', 'The teachers are running the castle now. They’ve locked up Speaker Rime and Aurelia’s adviser underneath it. The two of them had one bag, and neither will say whose it is. This was inside.'],
      ['venn', 'It’s a plan for a war, and there’s no name on it. Could you read it, and work out who wrote it? I couldn’t get past the number of deaths.'],
    ],
    sign: 'In capital letters, with no name',
    follow: [['venn', 'Speaker Rime? I knew she told lies for the Concord. I never knew she picked the villages! Come on, let’s go down to the cells and ask her. I’ve sent for Perrin. He ought to hear this.']],
    face: CELL,
    note: { title: 'Nobody to take his place', text: 'Whoever’s in charge wanted somebody to take his place, and he was watching two people: you and Speaker Rime. Rime planned the burning of Eskerfell and Hollin, and she was going to burn four more villages on Friday. Now she’s in prison and you’re against him, so he has nobody left.' },
  },
  uphold: {
    before: [
      ['arbiter', 'Shut the door, please. I’ve sent the four advisers out, so nobody can hear us.'],
      ['arbiter', 'There was a new order on the chair this morning. Whoever’s in charge wants somebody to take his place. I don’t know who he is. I’ve never met him.'],
      ['arbiter', 'He’s picked two people from the Concord, and you’re one of them. He’ll take whichever of you plans the next war. I’m not allowed to tell you who the other person is.'],
      ['arbiter', 'This is the other person’s plan. I’ve covered up their name. You get to go first, but if you don’t choose a war, we’ll use this one.'],
      ['arbiter', 'I’d rather use yours, to be honest. Burning four villages makes people angry for a year, and then we have to do it all again. One big war lasts much longer.'],
    ],
    sign: 'The name has been covered up',
    follow: [
      ['you', 'It’s Speaker Rime. She names every child in the Clans, so she’d know all their names. And Hollin was burned the same way as Eskerfell.'],
      ['arbiter', 'I’m not allowed to tell you if you’re right. But when I sent her out, she took a lantern and went off up into the hills by herself.'],
      ['arbiter', 'She’s always so nice to everybody. I don’t know why she frightens me.'],
    ],
    face: [
      ['rime', 'Hello, dear. I thought I heard somebody. Come into the light, so I can see you.'],
      ['you', 'This isn’t one of the four villages. This is Eskerfell, where Perrin grew up.'],
      ['rime', 'That’s right. I’d never go near the four villages, in case somebody followed me. I come here every month to clean the memorial stone. The snow gets into the letters.'],
      ['you', 'The plan to burn four villages is yours. So was Hollin. And so was this.'],
      ['rime', 'Yes, I planned all of them. I wondered if anybody would ever notice.'],
      ['you', 'You cried at the funeral! Perrin told me. We thought the Concord had only told you what to say afterwards.'],
      ['rime', 'I did cry. I’d named most of those children. But somebody had to choose a village, and I thought it should be somebody who’d be sorry about it.'],
      ['rime', 'See the space at the bottom of the stone? That was for Perrin’s name. They’d already carved the P when I heard that one child had lived.'],
      ['you', 'Tell me which four villages. I could stop you right now.'],
      ['rime', 'You won’t, dear. We’re on the same side. We both want to keep mages safe, and the Concord doesn’t hurt its own people.'],
      ['rime', 'If you hurt me, they’d throw you out, and you’d never meet whoever’s in charge. So, will you choose the next war, or shall I? I don’t mind.'],
    ],
    note: { title: 'You or Speaker Rime', text: 'Whoever’s in charge wants somebody to take his place, and it will be you or Speaker Rime. She planned the burning of Eskerfell and Hollin, and she wants to burn four more villages. She won’t say which, so nobody can warn them. If you don’t choose the next war, the Concord will use her plan, and she’ll be the one in charge.' },
  },
};

/** Following her: what you say to yourself, and what she says at each place she stops (she thinks she's by herself). */
export const LANTERN: { hello: Said[]; stops: { said: Said[]; then?: Said[] }[]; caught: Said[][]; lost: Said[] } = {
  hello: [['you', 'There’s her lantern. I’ll stay well back and see where she goes.']],
  stops: [
    { said: [['rime', 'Good evening, Marta. I named all three of your children, do you remember? The little one sneezed on me.']] },
    { said: [['rime', 'This was the bakery. Nobody’s come to clean it up. I’ll have to ask somebody.']], then: [['you', 'She’s talking to people who aren’t there. Nobody lives here. All the houses have burned down.']] },
    { said: [['rime', 'That bucket always did hang crooked. Everybody complained about it.']], then: [['you', 'A well with a crooked bucket. Perrin told me about that. This is Eskerfell!']] },
  ],
  caught: [
    [['rime', 'Is somebody there? You’ll catch a cold out here, whoever you are.']],
    [['rime', 'There it is again. I’m sure I heard somebody.']],
    [['rime', 'If you’re a fox, I haven’t got any food for you.']],
  ],
  lost: [['you', 'I’ve lost her. I’ll go back to where I last saw the lantern.']],
};
