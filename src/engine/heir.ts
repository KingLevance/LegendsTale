/* Act five, between the Sundering and the pick: whoever's behind the orders wants somebody to take their place, and there
   are only two they'd have. You're one. Nobody tells you who the other is: there's a plan with no name on it, and it's for
   you to see whose it must be. The same plan, the same question and the same answer on both roads (see STORY.md).

     overthrow    she's already locked up, and finding her out leaves him with nobody
     uphold       if you don't choose the next war, hers is the one they'll use. You follow her to find out where it's
                  to be, and find out where she goes instead (world/stalk.ts)

   This is only what's said, and who by. */
import type { Clue, Path, Said, Voice } from './story';

export type Told = [Voice | 'venn', string];
export type Adviser = 'vale' | 'krane' | 'loom' | 'rime';

/** The plan. (It's the coats that say it's the same hand as Eskerfell and Hollin, and the names that say whose.) */
export const PLAN = {
  over: 'THE NEXT WAR',
  title: 'Four villages',
  body: [
    'One in each nation, all on the same night, by people in the neighbors’ coats. Leave a coat where they’ll find it, as at Eskerfell and Hollin. Expected losses: four thousand.',
    'I’ve not written down which villages. Somebody got word to the last one.',
    'A stone for each of them afterwards, with the children’s names on it. I can do the Frostmark ones from memory.',
  ],
};
export const ASK = 'Whose plan is it?';
/** The four it could be; and what's wrong with it, if it isn't them. */
export const SUSPECTS: { id: Adviser; name: string; means: string; no?: string }[] = [
  { id: 'vale', name: 'Chancellor Vale', means: 'Thirty-one years at the court of Aurelia.', no: 'Vale’s hardly been outside the palace in thirty-one years. He wouldn’t know the name of one child in one village.' },
  { id: 'krane', name: 'Counsellor Krane', means: 'Twenty-six years with the King of Drakmoor.', no: 'Krane’s never lived anywhere but Drakmoor. How would she know the Frostmark children by name?' },
  { id: 'rime', name: 'Speaker Rime', means: 'Forty years among the Clans.' },
  { id: 'loom', name: 'Treasurer Loom', means: 'Nineteen years doing the League’s books.', no: 'Loom would have put down what the coats cost. And it’s Frostmark names this person knows, not the League’s.' },
];

export interface Heir {
  /** How you come to have it; what's at the bottom of it; and having it out with her. */
  before: Told[];
  sign: string;
  /** (Uphold: she's not there to be asked. She's gone off up the road, and you go after her: see LANTERN.) */
  follow?: Told[];
  face: [Voice, string][];
  note: Clue;
}
export const HEIR: Record<Path, Heir> = {
  overthrow: {
    before: [
      ['venn', 'The Arbiter’s got away. She came back here first, though, and wrote it all up for whoever it is, twelve pages, with you in it. She left it on the chair. I looked this morning, and it’s gone.'],
      ['venn', 'And they’ve brought the cart in. Vale and Speaker Rime are in the cellar till somebody decides what to do with them. There was one bag between them, and neither of them will say whose it is.'],
      ['venn', 'There’s an order in it, in that old handwriting, and it isn’t one I’ve ever copied. “I shall want somebody to take my place soon. There are two of you I’d have, and it will go to whichever chooses the next war.”'],
      ['venn', 'And then there’s this. Somebody had already chosen. It’s all in capitals, so I can’t tell you whose writing it is. Would you read it? I only got as far as the number.'],
    ],
    sign: 'In capitals, and not signed',
    face: [
      ['you', 'It’s yours. You named half the children in the Clans, Perrin told me. And it’s the coats. Eskerfell and Hollin were both done just the same way.'],
      ['rime', 'Hello, dear. Mind your head, it’s a very low ceiling. Yes, they were all mine. I did wonder if anybody would notice.'],
      ['you', 'You cried at the funeral. We thought you’d only been told to break the news.'],
      ['rime', 'I did cry. I’d named most of them. But somebody had to choose a village, and I thought it would be kinder coming from a person who knew them.'],
      ['you', 'And these four?'],
      ['rime', 'That was for Friday. It can’t go ahead without me, I never told anyone which ones. So you’ve stopped it, dear, if that’s what you came to hear.'],
      ['rime', 'It’s him I feel sorry for, whoever he is. He only had the two of us. He’ll have nobody at all now, and he sounded so tired.'],
    ],
    note: { title: 'Nobody left', text: 'Whoever gives the orders wanted somebody to take their place, and there were only two they’d have: you, and Speaker Rime. She planned Eskerfell, and Hollin, and four more villages for Friday. She’s locked up, and you’ve brought the Concord down, so now there’s nobody.' },
  },
  uphold: {
    before: [
      ['arbiter', 'Ah, there you are. I’ve had a new one off the chair this morning, and it’s rather a surprise. He wants somebody to take his place. No, I don’t know who he is. I’ve never asked, it isn’t my department.'],
      ['arbiter', 'He’s got it down to two, both of them ours, and you’re one. It will go to whichever of you chooses the next war. I can’t tell you who the other one is, I’m afraid. That would be irregular.'],
      ['arbiter', 'This is what they’ve sent in. I’ve put a bit of card over the name. You’re to have first go, but if you’d rather not, we’ll simply use this one.'],
      ['arbiter', 'I’d sooner it was yours, if I’m honest. Four fires, and everybody’s cross for a year, and then it all has to be done again. One proper war between two of them, and they’d still be hating each other in a hundred years. It would save us such a lot of work.'],
    ],
    sign: 'There’s a bit of card over the name',
    follow: [
      ['you', 'It’s Speaker Rime. She named half the children in the Clans, Perrin told me. And it’s the coats. Hollin was done exactly the same way as Eskerfell.'],
      ['venn', 'I was in the corridor. Sorry. She’s only just gone by! She had her big coat on, and a lantern, and she said she was off up into the hills to see to something.'],
      ['venn', 'So if she’s gone to look at those four villages, you’d find out which they are. And then somebody could be told, couldn’t they?'],
      ['venn', 'Do keep well back, though. She’s ever so nice, and she frightens the life out of me.'],
    ],
    face: [
      ['rime', 'Hello, dear. I did think I heard somebody. Come into the light, would you?'],
      ['you', 'This isn’t one of the four villages. This is Eskerfell.'],
      ['rime', 'No, I wouldn’t go near those. Somebody might follow me. I come up here once a month to do the stone. The snow gets in the letters.'],
      ['you', 'It’s your plan, the one with the card over the name. And so was Hollin. And so was this.'],
      ['rime', 'Yes, they were all mine. I did wonder if anybody would notice.'],
      ['you', 'You cried at the funeral. Perrin told me. We thought you’d only been told to break the news.'],
      ['rime', 'I did cry. I’d named most of them. But somebody had to choose a village, and I thought it would be kinder coming from a person who knew them.'],
      ['rime', 'There’s a space at the bottom, look. That was for Perrin. I’d already had the P done, and then somebody came and said there was one left.'],
      ['you', 'Which four villages? I could stop you, you know. Right now.'],
      ['rime', 'Stop me? We’re on the same side, dear. We all want the same thing, that nobody ever hunts a mage again. We don’t go round hurting each other. We’re not monsters.'],
      ['rime', 'And if you did, you wouldn’t be one of us any more, would you? You’d have to start all over again. So, will you be choosing one, or shall I? I never mind.'],
    ],
    note: { title: 'You, or Speaker Rime', text: 'Whoever gives the orders wants somebody to take their place, and it’s you or Speaker Rime. You followed her into the hills to find out which four villages she meant, and she’d only gone up to Eskerfell, to look after the stone. She chose Eskerfell, and Hollin, and nobody can warn the next ones. If you don’t choose the next war, hers is the one they’ll use, and she’ll be the one who’s sent for.' },
  },
};

/** Following her: what you say to yourself, and what she says at each place she stops (she thinks she's by herself). */
export const LANTERN: { hello: Said[]; stops: { said: Said[]; then?: Said[] }[]; caught: Said[][]; lost: Said[] } = {
  hello: [['you', 'There’s her lantern. I’ll stay well back, and see which way she goes.']],
  stops: [
    { said: [['rime', 'Evening, Marta. I named all three of yours, do you remember? The little one sneezed on me.']] },
    { said: [['rime', 'That was the baker’s. Nobody’s been up to sweep it. I’ll have to ask somebody.']], then: [['you', 'Nobody lives here. There isn’t a roof on any of it.']] },
    { said: [['rime', 'That bucket never did hang straight. Everybody used to moan about it.']], then: [['you', 'A well with a wonky bucket. Perrin told me about that. This is Eskerfell.']] },
  ],
  caught: [
    [['rime', 'Is somebody there? You’ll catch your death, whoever you are.']],
    [['rime', 'There it is again. I’m sure I heard somebody.']],
    [['rime', 'If you’re a fox, I haven’t got anything for you.']],
  ],
  lost: [['you', 'I’ve lost her. I’ll have to go back to where I last saw the lantern.']],
};
