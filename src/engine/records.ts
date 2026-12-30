/* The nights and days between the big battles, where one thing at a time gets found out (see STORY.md):

     gate      the courier's bag, day one: the same letter to both armies, and a run back to camp with it
     (hand)    at the fountain: whose handwriting it is
     records   the Record House, at night, past the guards' lanterns, with Perrin (world/search.ts)
     bell      day two: showing both captains, before the evening bell (world/siege.ts)
     embers    overthrow: the Record House again, on fire, with Venn and a cart (world/embers.ts)
     tombs     both roads: the Kings' Hill, tomb by tomb (world/tombs.ts)

   This is only what's said, and who by, and what's written down. */
import type { Clue, Paper, Path, Said } from './story';
import type { Hero } from './types';

export const RECORDS = 'records';
export const BELL = 'bell';
export const EMBERS = 'embers';
export const TOMBS = 'tombs';
/** The four of them. */
export const NIGHT_IDS: string[] = [RECORDS, BELL, EMBERS, TOMBS];

/** What sort of a night it is, and who's with you, for the board. */
export const nightKind = (id: string, path?: Path) =>
  id === RECORDS ? 'With Perrin · no fighting' : id === BELL ? 'With Perrin · both armies' : `${id === EMBERS ? 'With Grandmaster Venn' : path === 'overthrow' ? 'With Perrin' : 'On your own'} · nobody’s hired you for this one`;

// ---- The courier's bag -------------------------------------------------------------------------------------------------

export const gatePapers = (): Paper[] => [
  {
    over: 'COPY · ORDERS FROM THE KING OF DRAKMOOR',
    title: 'Hold the gate until the evening bell tomorrow',
    body: ['Keep fighting until the bell, and don’t fall back. When the bell rings, stop fighting and open the second letter.'],
    sign: 'Copy for the Record House. Lady Krane, the King of Drakmoor’s adviser, will say it’s from him. Expected deaths: four hundred, which is the number we agreed on.',
    rook: 'This is the Concord’s own copy of what Drakmoor’s army was sent this morning. Drakmoor thinks it’s from their King, but he didn’t write it. It’s a fake!',
  },
  {
    over: 'COPY · ORDERS FROM THE COUNCIL OF THE VERDANE LEAGUE',
    title: 'Attack the gate until the evening bell tomorrow',
    body: ['Keep fighting until the bell, and don’t fall back. When the bell rings, stop fighting and open the second letter.'],
    sign: 'Copy for the Record House. Mr. Loom, the League’s adviser, will say it’s from the Council. Expected deaths: four hundred, which is the number we agreed on.',
    rook: 'And this is what our side was sent. It’s word for word the same, with the same note at the bottom! And I’ve seen this handwriting before. It’s the same as the letter from the barrow.',
  },
];
/** Then the Concord's own people come for it, and it's back to your camp with the bag. */
export const RUN: Record<'first' | 'second' | 'home', Said[]> = {
  first: [['warden', 'That bag belongs to the Concord. Hand it over, please.'], 'Those are Concord guards! Take the bag back to our camp, quick! I’ll slow them down!'],
  second: [['warden', 'Stop! You aren’t allowed to read that!'], 'Don’t stop! We’re nearly at the tents!'],
  home: ['We made it. They won’t try anything here, in front of the whole camp.', 'Both letters say to open a second letter tomorrow, when the bell rings.', 'But there’s no second letter in this bag. The armies must already have it. I don’t like that.', 'Keep these safe. I’m going to find out whose handwriting this is. Come and find me by the fountain.'],
};

// ---- Whose hand it is --------------------------------------------------------------------------------------------------

export const HAND: { before: string[]; ask: string; look: string; with: { id: string; name: string; means: string; no?: string }[]; after: Said[] } = {
  before: ['Let me see those two letters again. I’ve brought the one from the barrow. Look, the same person wrote all three.', 'They came from Magacia, so it has to be somebody who lives here. I’ve collected some things that people have written.', 'Have a look at the letter, and tell me which one matches.'],
  ask: 'Whose handwriting is it?',
  look: 'The writing on the forged letters is small and very neat. Every g ends in a little curl.',
  with: [
    { id: 'nan', name: 'Nan’s soup recipe', means: 'The writing is big and round, and it goes uphill.', no: 'It isn’t Nan. Her writing’s twice that size, and her g’s don’t have a curl.' },
    { id: 'sallow', name: 'Mr. Sallow’s library card', means: 'The writing is thin and shaky.', no: 'It isn’t Mr. Sallow. His hand shakes when he writes, and whoever wrote the letters has a steady hand.' },
    { id: 'pell', name: 'Scribe Pell’s homework list', means: 'The letters are big and round, and every i has a little circle over it.', no: 'It isn’t Pell. Pell’s writing is big and round, and the letters are small and neat.' },
    { id: 'license', name: 'Your mage’s license', means: 'The writing is small and neat. The g in “Magacia” ends in a curl.' },
  ],
  after: [
    ['you', 'It’s my license. Look at the g’s. They’re exactly the same.'],
    'It’s the same on mine. I’ve looked at my license a hundred times, and I never saw it! Grandmaster Venn writes the licenses. So Venn’s the one who’s been forging the letters!',
    'Venn always asks me if I’ve eaten. Why would Venn do this?',
    'We can’t just ask Venn. If Venn’s in on it, we’re finished.',
    'But it says “Copy for the Record House” at the bottom of both letters. That’s where the Concord keeps everything Venn writes. It’s out in the woods, an hour from here.',
    'Let’s go tonight. We’ll have to sneak in. If the guards see us, the Concord will know that we know.',
  ],
};

// ---- The Record House --------------------------------------------------------------------------------------------------

export const SEARCH: { hello: Said[]; found: Said[][]; caught: Said[][]; out: Said[] } = {
  hello: ['That’s the Record House. New papers come in by cart all day, and whatever hasn’t been put away yet sits in boxes by the doors.', 'We want the three boxes with a gold light on them.', 'The guards all carry lanterns. Stay out of the light, and they won’t see us. No magic, either. They’d hear it.'],
  // (Once each is read and put away.)
  found: [
    ['Speaker Rime told everybody that Aurelia burned my village. She cried at the funeral! Was she lying the whole time?', 'Let’s keep looking. I want to know everything.'],
    ['Every page says “Copied out by Venn.” So Venn only writes down what somebody else decides.', 'There’s one more building, right at the back. Come on.'],
    ['I was nine. I’ve been angry at Aurelia for eleven years, and they didn’t even do it.', ['you', 'I’m so sorry, Perrin.'], 'I’m taking this page with me. People need to see it.', 'The two armies are still at Drakmoor Gate. They’ll stop fighting when the evening bell rings, and then they’ll open that second letter.', 'So let’s get there before it rings. If we show both captains the same letter, they’ll have to believe us.'],
  ],
  caught: [
    [['warden', 'Hey! Who’s there?'], 'That was too close. Let’s go back and wait until the light’s gone past.'],
    [['warden', 'Is somebody out there?'], 'Sorry! I stepped on a twig. Let’s try that again.'],
    [['warden', 'I’m sure I saw something move.'], 'They’ve gone back to walking around. We can try again.'],
  ],
  out: ['The way out’s clear. Let’s go.'],
};
/** What's in each of the three, in the order you find them (whichever door that's at). */
export function searchPapers(hero: Hero): Paper[] {
  const wars = Object.values(hero.completed).reduce((n, k) => n + k, 0);
  const tithe = Math.round(hero.tithed ?? 0).toLocaleString('en-US');
  return [
    {
      over: 'THE CONCORD · OUR SECRET AGENTS',
      title: 'Beside the four rulers',
      body: ['Lord Vale, who advises King Anselm of Aurelia: 34 years with us. Lady Krane, who advises the King of Drakmoor: 26 years. Mr. Loom, who advises the Verdane League: 19 years. Speaker Rime, who advises the Frostmark Clans: 40 years.', 'Their rulers do whatever they suggest.'],
      sign: 'Copied out by Venn, Grandmaster',
      rook: 'Every ruler’s closest adviser secretly works for the Concord. And Speaker Rime’s one of them! She was a friend of my family. She gave me my name!',
    },
    {
      over: 'THE CONCORD · FILES ON OUR MAGES',
      title: `${hero.name}, and Perrin Rook`,
      body: [`${hero.name}. Contracts won: ${wars}. Our share: ${tithe} gold. Notes: Reliable. Doesn’t ask questions.`, 'Perrin Rook. Notes: Has started asking questions.', 'Both are to be hired for Drakmoor Gate, on the same side, for both days.'],
      sign: 'Copied out by Venn, Grandmaster',
      rook: 'So that’s why they said yes when I asked to fight next to you. They wanted us both there. But what for?',
    },
    {
      over: 'CONTRACT · AURELIA AGAINST THE FROSTMARK CLANS',
      title: 'The next war: the Sundering',
      body: ['The war at Frostmark Pass is nearly over. A bigger one begins in three days, in the valley called the Sundering. Both sides will pay us fifteen percent. Expected deaths: four hundred.', 'To start it, our mages will burn the Frostmark village of Hollin at night, in Aurelian coats. Speaker Rime will tell the Clans that Aurelia did it. We did the same at Eskerfell, eleven years ago.'],
      sign: 'Copied out by Venn, Grandmaster. The original isn’t signed.',
      rook: 'Eskerfell’s my village. I thought Aurelia burned it. It was the Concord! And now they’re going to do it to somebody else!',
    },
  ];
}

// ---- The evening bell --------------------------------------------------------------------------------------------------

export const TRUCE: Record<'hello' | 'captain' | 'marshal' | 'turn', Said[]> = {
  hello: ['They’ve stopped for an hour to carry off the wounded. When the bell rings, they’ll open that second letter.', 'Show the League’s captain first. We were fighting for the League yesterday, so they ought to listen to us.'],
  captain: [
    ['you', 'Captain, this is a copy of your orders from yesterday. And this one went to Drakmoor.'],
    ['captain', 'They’re the same, word for word. They’ve even got the same number of dead at the bottom. Who wrote this?'],
    'The Concord did! They wrote both of them. Please, whatever the second letter says, don’t do it.',
    ['captain', 'Show it to Drakmoor’s marshal, over there. If they’ll stop, so will we.'],
  ],
  marshal: [
    ['marshal', 'You’ve got a nerve, walking over here. What do you want?'],
    ['you', 'This is a copy of the orders you were sent yesterday, and this one went to the League. The same person wrote them both.'],
    ['marshal', 'It does look like the same writing. But that’s the King’s own seal on it.'],
    ['marshal', 'There’s the bell. I’m sorry, but I have my orders. I have to open the second letter now.'],
  ],
  turn: [
    'No, wait! Don’t open it!',
    ['marshal', '“Two mages will come to you with false letters. They have betrayed us all. Don’t believe anything they show you. Kill them both.”'],
    ['captain', 'Ours says the same thing. It said they’d come with letters, and here they are. Get those mages!'],
    'It knew what we’d do! That’s why they wanted us both here!',
  ],
};

/** Which pages those are, by the name the field gives them (see `page` in world/night.ts). */
export function pagesFor(which: string, hero: Hero): Paper[] {
  if (which === 'gate') return gatePapers();
  if (which === 'order') return [FIRE.order];
  const n = Number(which.replace('search', ''));
  return [searchPapers(hero)[n]];
}

// ---- What's found out, for the pay slip and the notebook -----------------------------------------------------------------

export type Found = 'letters' | 'searched' | 'saved' | 'tombed';
export const FOUND: Record<Found, Clue> = {
  letters: { title: 'The same letter, twice', text: 'Both armies at Drakmoor Gate were sent the same orders, in the same handwriting. They’re to fight until the evening bell, and then open a second letter. A note at the bottom says how many soldiers are expected to die: four hundred on each side. Neither ruler wrote them.' },
  searched: { title: 'What’s in the Record House', text: 'The Concord secretly has an adviser next to every ruler. It burned down Eskerfell, Perrin’s village, and it’s going to burn another village to start its next war. It also made sure that you and Perrin would both be at Drakmoor Gate.' },
  saved: { title: 'Somebody to take over', text: 'Selwyn’s people tried to burn the Concord’s records, and you and Venn got most of them out. One is an order in that old-fashioned handwriting. Whoever’s in charge of the Concord wants somebody to take over, and is watching two people. One of them has a plan for the next war. The other one is you.' },
  tombed: { title: 'The empty tombs', text: 'Every king’s tomb is empty, and every stone is in the handwriting from the Concord’s orders. It’s been one man all along. He’s the King of Aurelia, he’s in charge of the Concord, and he’s Emeric Lorne, the mage who founded Magacia three hundred years ago.' },
};
export const MATCHED: Clue = { title: 'Venn’s handwriting', text: 'The forged letters are in the same handwriting as your license. Grandmaster Venn wrote them.' };

// ---- Burning the records (overthrow) -------------------------------------------------------------------------------------

export const FIRE: { hello: Said[]; first: Said[]; boxes: Said[][]; waves: Said[][]; last: Said[]; order: Paper; end: Said[] } = {
  hello: [['venn', 'They’ve set fire to all of it! Bring any boxes you can find to my cart, and I’ll load them up!'], ['venn', 'I’m no good in a fight, so please don’t let them get near me!']],
  first: [['warden', 'Put that box down! Arbiter Selwyn wants everything in here burned!']],
  // (As each goes on the cart.)
  boxes: [
    [['venn', 'This one’s about Eskerfell. I copied it out myself. I’m so glad you found it.']],
    [['venn', 'This is every lunch I’ve ever claimed for. Never mind, put it on anyway!']],
    [['venn', 'Look out, that one’s still smoking! Put it at the back!']],
  ],
  waves: [[['warden', 'They’ve got a cart! Stop them!']], [['warden', 'Nobody leaves here with those records!']]],
  last: [['venn', 'Hold on. This one’s different. Come and look at this.']],
  order: {
    over: 'AN ORDER · NOT SIGNED',
    title: 'Somebody to take my place',
    body: ['I am tired, and I forget things. I need somebody strong to take my place.', 'I am watching two people. One of them has a plan for the next war. The other one has just saved a village, and I want to see what they do next.'],
    sign: 'In the same old-fashioned handwriting as the order to burn Eskerfell',
    rook: 'It’s that handwriting again. Whoever’s in charge of the Concord wrote this! And look at the second one. Somebody who’s just saved a village. That’s you!',
    by: 'venn',
  },
  end: [['you', 'Then who’s the other one? Who’s got a plan for the next war?'], ['venn', 'It doesn’t say. But there are a lot more boxes to go through. Let’s get out of here, and come up to my room when you’re ready.']],
};

// ---- The Kings' Hill -----------------------------------------------------------------------------------------------------

/** What Venn's noticed, before you go. */
export const STONES: Record<Path, { lines: string[]; given: Clue }> = {
  overthrow: {
    lines: [
      'I’ve been going through the boxes we saved, and I found these, right next to that order. They’re drawings of tombs, one for every king of Aurelia since our city was founded.',
      'Why would the Concord keep drawings of kings’ tombs? There’s writing on every stone, but it’s too small to read in a drawing.',
      'Most of them are on the Kings’ Hill, above the old crypt. Nobody’s allowed up there, so nobody’s ever looked. Would you go and read them for me?',
      'I told Perrin about it. I hope that’s all right. He said he’d meet you there.',
    ],
    given: { title: 'Drawings of nine tombs', text: 'The Concord kept drawings of the tombs of nine kings of Aurelia, and Venn doesn’t know why. One is King Aldwin’s, the empty tomb that Perrin found in the old crypt. The other eight are on the Kings’ Hill.' },
  },
  uphold: {
    lines: [
      'I had to take some forms out to the Record House, and I found these in the box where the orders are kept. They’re drawings of tombs, one for every king of Aurelia since our city was founded.',
      'Why would the Concord keep drawings of kings’ tombs? There’s writing on every stone, but it’s too small to read in a drawing.',
      'Most of them are on the Kings’ Hill, above the old crypt. Nobody’s allowed up there, so nobody’s ever looked. Somebody ought to go and read them.',
      'Go by yourself, and please don’t tell Selwyn. If she asks, I’ll say you’re having lunch with me.',
    ],
    given: { title: 'Drawings of nine tombs', text: 'The Concord kept drawings of the tombs of nine kings of Aurelia, and Venn doesn’t know why. One is King Aldwin’s, the empty tomb that Perrin found in the old crypt. The other eight are on the Kings’ Hill.' },
  },
};
type Hill = { hello: Said[]; stones: Said[][]; wake: Said[]; top: Said[]; end: Said[] };
/** The eight, from the bottom of the hill to the top: what's on each. (The first king's is the empty one in the crypt.) */
const CARVED = [
  '“King Osric. He had no children.” There, the seal’s broken. Wait. There’s nobody in it!',
  '“King Bertrand. He had no children.” This one’s empty, too.',
  '“King Halden. He was a stranger here, and the old king chose him.” It’s empty.',
  '“King Leofric. He was a stranger here, and the old king chose him.” That’s the same as the last one.',
  '“King Edmund. He asked for no funeral.” So nobody ever saw a body.',
  '“King Corwin. He asked for no funeral.” It’s empty again.',
  '“King Tobias. He forgot a great many things.” There’s nobody in here, either.',
  '“King Anselm.” But Anselm’s the King of Aurelia right now, and he’s alive! Why has he already got a tomb?',
];
const stones = (more: Record<number, Said[]> = {}): Said[][] => CARVED.map((text, i) => [['you', text], ...(more[i] ?? [])]);
export const HILL: Record<Path, Hill> = {
  overthrow: {
    hello: ['Hi. Venn told me about the tombs. The one in the crypt was empty, so I’ve been wondering about the others.', 'There are eight of them, all the way up the hill, and every lid’s been shut with a magic seal. Why would you lock a tomb?', 'You’re better at seals than me. You break them, and I’ll help you look inside.'],
    stones: stones({ 0: [['you', 'I know this handwriting. It’s the same as the orders Venn found.']], 1: ['None of them had any children? Then who got to be the next king?'], 4: ['No children, no funeral, and no body. This is really strange.'] }),
    wake: ['The statues are moving! So that’s what happens if you open the tombs. Look out!'],
    top: [
      'They’re all empty. Eight kings, and nobody was ever buried here. So where did they all go?',
      ['you', 'And it’s the same handwriting on every stone. But the first one’s nearly three hundred years old. How could one person have carved them all?'],
      'Unless he never died. What if there weren’t eight kings? What if they’re all the same man?',
      ['you', 'So he gets old, and he pretends to die. Then a stranger turns up, and he’s the next king. Could a mage do that? Could you give yourself a new face?'],
      'A really strong one could. But this is the writing on the Concord’s orders, too! Then the person in charge of the Concord is… the King of Aurelia?',
      ['you', 'He’d have to be three hundred years old. That’s as old as Magacia.'],
      'Hang on. I’ve seen this writing somewhere else. The city’s first charter hangs by the Contract Board, and at school we had to copy it out every year. Emeric Lorne wrote it!',
      'Something’s getting up. It’s the big one!',
    ],
    end: ['So Emeric Lorne is the King of Aurelia, and he runs the Concord. The man who founded our city is the one who burned down my village.', ['you', 'We have to tell Venn.'], 'You go. I’m going to stay with the kids tonight. If he’s lived that long, I don’t know what he can do.'],
  },
  uphold: {
    hello: [['you', 'There are eight tombs, all the way up the hill, and every lid’s been shut with a magic seal. Why would you lock a tomb?'], ['you', 'I can break a seal like that. I’ll start with this one.']],
    stones: stones({ 0: [['you', 'I know this handwriting. It’s the same as the orders on the empty chair.']], 1: [['you', 'If neither of them had any children, who got to be the next king?']], 4: [['you', 'No children, no funeral, and no body.']] }),
    wake: [['you', 'Those statues are moving! They must be here to stop anybody who opens the tombs.']],
    top: [
      ['you', 'They’re all empty. Eight kings, and nobody was ever buried here. So where did they all go?'],
      ['you', 'And it’s the same handwriting on every stone. But the first one’s nearly three hundred years old. How could one person have carved them all?'],
      ['you', 'Unless he never died. What if there weren’t eight kings? What if they’re all the same man?'],
      ['you', 'He gets old, and he pretends to die. Then a stranger turns up, and he’s the next king. A strong enough mage could give himself a new face.'],
      ['you', 'But this is the writing on the Concord’s orders, too. Then the person in charge of the Concord is… the King of Aurelia?'],
      ['you', 'Three hundred years. That’s as old as Magacia. Wait. I’ve seen this writing in one more place: on the city’s first charter, by the Contract Board. Emeric Lorne wrote that!'],
      ['you', 'What’s that noise? The big one’s getting up!'],
    ],
    end: [['you', 'So Emeric Lorne is the King of Aurelia, and he’s the one who’s been giving the Concord its orders.'], ['you', 'He’s going to find out that I’ve been here. I’d better go and tell Venn who he is.']],
  },
};
