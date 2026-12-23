/* Act five, between the Sundering and the pick: whoever's behind the orders wants somebody to take their place, and there
   are only two they'd have. You're one. Nobody tells you who the other is: there's a plan with no name on it, and it's for
   you to see whose it must be. The same plan, the same question and the same answer on both roads (see STORY.md).

     overthrow    she's already locked up, and finding her out leaves him with nobody
     uphold       if you don't choose the next war, hers is the one they'll use

   This is only what's said, and who by. */
import type { Clue, Path, Voice } from './story';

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
  face: Told[];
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
    face: [
      ['you', 'It’s yours. You named half the children in the Clans, Perrin told me. And it’s the coats. Hollin was done exactly the same way as Eskerfell.'],
      ['rime', 'Hello, dear. I did wonder if you’d notice. Yes, they were both mine.'],
      ['you', 'You cried at the funeral. We thought you’d only been told to break the news.'],
      ['rime', 'I did cry. I’d named most of them. But somebody had to choose a village, and I thought it would be kinder coming from a person who knew them.'],
      ['rime', 'You mustn’t feel you have to do this, you know. It’s a lot, the first time. If it’s too much for you, just say, and we’ll use mine. I never mind.'],
      ['you', 'Which four villages? I could stop you, you know. Right now.'],
      ['rime', 'Stop me? We’re on the same side, dear. We all want the same thing, that nobody ever hunts a mage again. We don’t go round hurting each other. We’re not monsters.'],
      ['rime', 'And if you did, you wouldn’t be one of us any more, would you? You’d have to start all over again. So, will you be choosing one, or shall I?'],
    ],
    note: { title: 'You, or Speaker Rime', text: 'Whoever gives the orders wants somebody to take their place, and it’s you or Speaker Rime. She planned Eskerfell, and Hollin, and she’s got four more villages ready that nobody could warn. If you don’t choose the next war, hers is the one they’ll use, and she’ll be the one who’s sent for.' },
  },
};
