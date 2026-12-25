/* Inside Emeric Lorne's head (act five, uphold; world/mind.ts is where you walk through it). He can't tell you why he did
   any of it, because he's lost it. So he takes your hand, and you go and look.

     tomb      Perrin's come to stop you, and Selwyn to arrest Perrin
     hunts     three hundred years ago. The mages had all promised never to use magic on a person, and they kept to it. He
               was the first who didn't
     license   how he stopped the hunts: a weapon for every ruler, that looked like giving in and was a trap. Then the first
               license: his friends gave it to him, and he'd asked. They could stay as they were; he'd be the other thing
     crowns    the same street, over and over. Each time he grows himself back there's a bit more missing
     seat      what's left of him in the middle of it all, and what won't let him go */
import type { Said } from './story';

export const MEMORIES = {
  tomb: {
    label: 'The empty tomb',
    rook: [
      'Stop! Don’t you dare sit in that chair! I followed you all the way here! I had a whole speech ready, and now I’m out of breath!',
    ],
    arbiter: [
      ['arbiter', 'Perrin Rook, you’re under arrest. I followed you here, and I’ve got the form. Wait. Is that the King of Aurelia? Forgive me, Your Majesty. I didn’t see you there.'],
      ['king', 'You must be Arbiter Selwyn. I’m the one who leaves your orders on the chair. It’s nice to meet you at last.'],
      ['arbiter', 'Then it’s you I’ve been serving, Your Majesty. I’ve carried out every one of your orders for twenty years, and I never knew your name. It’s the greatest honor of my life to meet you.'],
      ['king', 'Please, stand up. When you’ve seen what those orders were for, you may wish you’d never knelt to me.'],
      ['arbiter', 'As you wish, Your Majesty.'],
      'Hold on. He gives the orders? The King does? And you’re kneeling to him?',
      ['king', 'You’d better all come. I’m going to take you into my memory, to find out why I started this. Would you take my hand?'],
    ],
    hint: 'Take his hand.',
  },
  hunts: {
    label: 'Three hundred years ago',
    hello: [
      ['king', 'This is my first memory. It’s three hundred years ago, before there was a Concord. Mages lived in villages like this one, and the King of Karrow sent soldiers to hunt us.'],
      'They’re burning it down! This is just what happened to Eskerfell!',
      ['king', 'That young man with all the hair is me. Three children were still hiding by the houses, and I went to get them. I think you’ll have to do it now, or the memory won’t go on.'],
    ],
    hint: 'Find the three children.',
    back: 'Take them back to Emeric.',
    children: ['Is it over? I’ve been counting, but I only know up to twenty.', 'I could have stopped the soldiers with magic. But I’m not allowed to. We all promised.', 'I lost a shoe. Don’t tell Mom.'],
    beg: [
      ['emeric', 'There are twenty of you! Any one of you could stop these soldiers!'],
      ['friend', 'We promised, Emeric. Mages never use magic to hurt a person. If we start now, they were right to be afraid of us.'],
      ['emeric', 'But they’re going to kill you!'],
      ['friend', 'I know. Come and hold my hand.'],
      ['king', 'They would have stood there and died. They were the best people I ever knew, and I couldn’t let it happen. So I broke the promise. You’ll have to do it, too.'],
    ],
    strike: 'Break the promise. Attack the soldiers!',
    after: [
      ['friend', 'Oh, Emeric. What have you done?'],
      ['king', 'I saved every one of them. And after that, none of them would look at me.'],
      'I’d have done the same thing. I really think I would.',
    ],
  },
  license: {
    label: 'The first license',
    hello: [
      ['king', 'I’d saved one village, but I couldn’t fight four armies. So I went to the rulers of all four nations, and told each one that the mages surrendered. As a gift, I gave each of them a weapon that would win any fight.'],
      'You gave them weapons? They were killing you!',
      ['king', 'They thought it was a surrender, but it was a trap. I told each ruler that nobody else had a weapon like that. So they all thought they could beat the other three, and they stopped hunting us to fight each other.'],
      ['king', 'My friends helped me make the weapons, because they thought we were buying peace. I didn’t tell them that the weapons had to be fed with people’s lives. It was the first lie I ever told them.'],
      ['king', 'The King of Karrow’s was a sword, and he fed it nearly everybody in his own country. So I killed him, and took his throne. Then I came home, badly hurt. I was dying.'],
      ['emeric', 'If I die, there’ll be another king, and he’ll send more soldiers. And you’ll all just stand there and let them kill you!'],
      ['emeric', 'And I don’t want to die. I’m really scared.'],
    ],
    hint: 'Go and talk to his friends.',
    friends: ['You can have a little of my magic, if it’ll keep you alive. I only use it for baking bread.', 'Take a little from me every year. I won’t miss it.', 'Will it hurt? Oh! No, it feels nice and warm.', 'You protect us, and we’ll keep you alive. Let’s write it down, so that it’s fair.'],
    after: [
      ['arbiter', 'So that was the very first license! It has a thumbprint on it.'],
      ['king', 'I made it with blood magic. It sent me a little of their magic, and that kept me alive. Every license since then has done the same thing.'],
      ['emeric', 'You can all keep your promise, and stay kind. I’ll be the one who does the terrible things, so that none of you ever has to.'],
      'He asked them first. And they all said yes.',
      ['king', 'I did ask, didn’t I? I wonder when I stopped asking.'],
    ],
  },
  crowns: {
    labels: ['The first crown', 'The fourth crown', 'The ninth crown'],
    hint: 'Walk to the end of the street.',
    folk: [
      ['Good evening, Emeric! Your boots need mending!', 'You look better, Emeric. You’re not so pale.', 'Emeric! We named the baby after you!'],
      ['Good evening, Your Majesty.', 'Move aside, everyone, it’s the King.'],
      [],
    ],
    hello: [
      [['king', 'This is when I was the first king. I’d pretended to die, and come back with a new face. I used to walk down this street every evening, and I knew everybody.']],
      [['king', 'This is the same street, when I was the fourth king. Every time I came back, I lost some of my memory. People’s names went first.']],
      [['king', 'And this is me now, the ninth king. I can’t see who anybody is. Can you?'], ['you', 'They haven’t got any faces.']],
    ],
    end: [
      [
        ['king', 'I’d ordered a village to be burned that night, to start a small war and stop a bigger one. But I put a note under the door first, so that everybody could get out.'],
        'You left them a warning? Really?',
        ['king', 'Yes. In the beginning, I did it every time.'],
      ],
      [
        ['king', 'There should be a note here, too. I was very busy that week. I meant to leave one the next time.'],
        ['arbiter', 'I’m afraid you didn’t, Your Majesty. I’ve read all the files. There was never another warning.'],
      ],
      [
        ['king', 'There’s a sign here, but I can’t read it. Was this place important?'],
        'It says Eskerfell! This is my village! I was nine! You burned it down, and you don’t even remember its name!',
        ['king', 'No. I’m so sorry. I don’t remember it at all.'],
        'The people who did it were wearing your country’s coats! Why didn’t you just send your own soldiers?',
        ['king', 'Because my soldiers had to believe that Aurelia was innocent. Nobody marches off to war over something they did themselves. So I sent mages, in Aurelian coats. My own soldiers never knew.'],
      ],
    ],
  },
  seat: {
    label: 'The seat',
    hello: [
      ['emeric', 'Hello! Are you real? I’ve been stuck in here for such a long time.'],
      ['emeric', 'I’m the good part of Emeric, the part that still cares about people. There isn’t much of me left. I want to stop the wars, but the rest of him won’t let me.'],
      ['you', 'What’s that, over there?'],
    ],
    hint: 'Go and see who’s by the barrel.',
    venn: [
      ['you', 'This is one of my memories. It’s the morning I got my license, and that’s Venn. But why doesn’t Venn have a face?'],
      ['emeric', 'You’re starting to forget people, too. It happens to anybody who comes near that chair.'],
      'So if you took his place, this would happen to you! You’d forget everybody! You’d forget me!',
    ],
    husk: [
      ['husk', 'Send the letters to both armies. Don’t sign them. Expected deaths: four hundred.'],
      ['emeric', 'That’s the part of him that gives the orders. It’s forgotten why it started, so it just keeps going. Please stop it. I’m not strong enough to do it by myself.'],
      ['arbiter', 'Your Majesty, I’m Arbiter Selwyn. I came into your memory with these two, from the tomb. I only met you today, but I’ve carried out your orders for twenty years. Is that an order?'],
      ['emeric', 'Yes. I suppose it is.'],
      ['arbiter', 'Then I’ll carry it out gladly. All the others were notes, left for me on a chair. This is the first one I’ve heard you say out loud, and it’s the first one I’ve been proud of. Stand back, please.'],
    ],
    /** Back again, having seen all that. */
    skip: [['husk', 'Send the letters to both armies. Don’t sign them. Expected deaths: four hundred.']],
  },
} satisfies Record<string, Record<string, string | string[] | string[][] | Said[] | Said[][]>>;
