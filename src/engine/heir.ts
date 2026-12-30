/* Act five, between the Sundering and the pick: whoever's behind the orders wants somebody to take their place, and there
   are only two they'd have. You're one, and Speaker Rime's the other, and she's written her plan already (see STORY.md).

     overthrow    (put away: see story.ts) there's no name on it, and it's for you to see whose it must be. She's already locked up, and finding her out leaves him with nobody. You go down to the cells to ask her
                  (see cells.ts)
     uphold       she's gone off into the hills by herself. You follow her to see where she goes (world/stalk.ts), and she
                  tells you there: choose the next war, or hers is the one they'll use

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
export const AFTER_HER = { over: 'WHAT YOU DON’T TELL SELWYN', title: 'Follow her', text: 'Speaker Rime has gone up into the hills by herself, in the middle of the night. Follow her lantern without being seen, and find out where she goes.', button: 'Go after her' };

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
      ['arbiter', 'There was a new order on the chair this morning. It says you did very good work. Whoever’s in charge wants somebody to take his place, and he’s picked two people: you and Speaker Rime.'],
      ['you', 'Can I see it? That’s very old-fashioned handwriting. Whose is it?'],
      ['arbiter', 'I don’t know. They’ve all been in the same handwriting, for as long as I’ve worked here, and he’s never signed one.'],
      ['arbiter', 'Whichever of you plans the next war gets the chair. Speaker Rime’s finished her plan already. I think you’d better read it.'],
    ],
    sign: 'Speaker Rime',
    follow: [
      ['you', 'Four villages, all in one night! And she planned Eskerfell, too. That’s where Perrin’s from. Where is she now?'],
      ['arbiter', 'I don’t know. When I sent her out, she took a lantern and went off up into the hills by herself.'],
      ['arbiter', 'She’s always so nice to everybody. I don’t know why she frightens me.'],
    ],
    face: [
      ['rime', 'Hello, dear. I thought I heard somebody. Come into the light, so I can see you.'],
      ['you', 'This is Eskerfell, where Perrin grew up. What are you doing here?'],
      ['rime', 'I come here every month to clean the memorial stone. The snow gets into the letters.'],
      ['you', 'You planned this, didn’t you? And Hollin. And now you want to burn four more villages.'],
      ['rime', 'Yes, dear, I planned all of them. I’d named most of these children, and I cried at the funeral. But somebody had to choose a village, and I thought it should be somebody who’d be sorry about it.'],
      ['rime', 'See the space at the bottom of the stone? That was for Perrin’s name. They’d already carved the P when I heard that one child had lived.'],
      ['you', 'I could stop you right now.'],
      ['rime', 'You could, dear. But then the Concord would throw you out, and you’d never meet whoever’s in charge.'],
      ['rime', 'So you’d better choose a war. If you haven’t by Friday, we’ll burn my four villages, and I’ll get the chair. And I won’t tell you which villages, so you can’t warn them.'],
      ['you', '(Then I’ll have to choose one. At least I’ll know where it is, so I can warn people.)'],
    ],
    note: { title: 'You or Speaker Rime', text: 'Whoever’s in charge wants somebody to take his place, and it will be you or Speaker Rime. She planned the burning of Eskerfell and Hollin. If you don’t choose the next war by Friday, the Concord will burn four more villages for her, and she’ll be the one in charge. She won’t say which villages, so nobody can warn them.' },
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
