/* Act five: what comes after the Sundering, on both roads, and Emeric Lorne at the end of each (see STORY.md).

     the pick     overthrow: three nations write to you themselves, and for once none of them wants a war.
                  uphold: you've a chair on the Concord, and which war is next is up to you.
     the summons  the King of Aurelia, who's coming to see you; or who'd like you to come to him
     the fight    in Magacia's square, or at his own empty tomb (how it plays out is in world/king.ts)
     the end      you rewrite the charter, the two of you; and what became of everyone

   This is only what's said, and who by. What it does to your story is in story.ts and game.ts. */
import type { Clue, Path, Said } from './story';
import type { TowerLine } from './tower';
import type { SpellId, StaffId } from './types';

export type Ending = 'finish' | 'spare' | 'sit' | 'open';
/** (There's only the one now. The rest have been put away with the road they were on, for whoever had one of them before.) */
export const ENDINGS: Record<Path, Ending[]> = { overthrow: ['finish', 'spare'], uphold: ['open'] };
/** Where he's waiting: a contract that nobody posted. */
export const KING: Record<Path, string> = { overthrow: 'square', uphold: 'seat' };
export const isKing = (id: string) => id === KING.overthrow || id === KING.uphold;
/** What it's worth; and what your magic gains, once none of it's going to anyone else. */
export const ENDED_GOLD = 5000;
/** And what he carried, which is yours, whichever way it ends. */
export const KINGS_SWORD: StaffId = 'ninecrown';
/** And the scroll that's round the handle of it. */
export const KINGS_SPELL: SpellId = 'blooddraw';
export const WHOLE = { power: 0.1, mana: 40 };

export interface Job {
  /** The contract it's played on. */
  id: string;
  /** On the button, and what it's about. */
  label: string;
  means: string;
  /** Perrin, beside you (`waves`), or against you (`yield`). */
  hello: string[];
  waves?: Record<number, string[]>;
  yield?: string[];
  /** How many it cost, in the end; and what you leave for Perrin before it (see UNDER). */
  toll?: string;
  note?: string;
  /** What came of it; and what came of it later. */
  done: Clue;
  later: string;
}
/** Perrin, whichever of them it is: they stood in front of the Concord for the infants' sake, and it was living on them. */
const SORRY = [
  'Venn told me about the licenses. They’ve been taking magic from everybody, even the little kids. I fought you to protect the very thing that was hurting them.',
  'I said sorry to all thirty-one of them. They didn’t know what I was talking about. One of them gave me half a biscuit.',
  'And I keep hearing Speaker Rime, down in that cell. She gave me my name, and then she picked my village to burn. I can’t talk about that yet. Let’s just work.',
];
export const JOBS: Record<Path, Job[]> = {
  overthrow: [
    {
      id: 'bog',
      label: 'Clear the marsh road, for the League',
      means: 'People in Drakmoor are hungry, and the League has food to send them. The dead are blocking the road.',
      hello: ['Hello. Wren said you’d gone out on your own, so I came to help.', 'I brought sandwiches again. I’m not dropping them this time.', ...SORRY],
      waves: {
        2: ['See those carts waiting behind us? They’re full of food. There aren’t any weapons in there, I checked.'],
        3: ['That’s Mr. Loom driving the first one, the League’s adviser! He stood up and told them he’s been working for the Concord for nineteen years. Now he wants to help put it right.'],
      },
      done: { title: 'The marsh road, open', text: 'Food is getting through to Drakmoor for the first time in nineteen years. Mr. Loom, the League’s adviser, confessed everything, and drove the first cart himself. They’ve let him go on doing the books, with somebody watching him.' },
      later: 'There’s an inn on the marsh road now. They’ve named it after you, and the soup’s terrible.',
    },
    {
      id: 'crypt',
      label: 'Open up the crypt, for Drakmoor',
      means: 'The crypt is in Aurelia. Its carvings show how mages were hunted, and how mages started the wars. Drakmoor’s King wants everybody to see them, but the dead are in the way.',
      hello: ['I still hate this place. I’m back on your side, though, so that’s something.', ...SORRY],
      waves: {
        2: ['There’s a line of people outside, waiting to see the carvings. They’re soldiers from every nation, all standing around together!'],
        3: ['Lady Krane, Drakmoor’s adviser, brought them here. She stood up in front of everybody and told her King that she’d been spying on him for the Concord for twenty-six years.'],
        4: ['He’s making her show people around and explain what it all means. After that, he’ll decide what to do with her.'],
      },
      done: { title: 'The crypt, open to visitors', text: 'People come from every nation to see the carvings and learn what really happened. Lady Krane, Drakmoor’s adviser, confessed to her King, and now she gives the tours. Mr. Sallow’s copy hangs where the smashed picture used to be.' },
      later: 'The crypt gets so many visitors that they’ve put in a second staircase. Mr. Sallow brings the biscuits.',
    },
    {
      id: 'nest',
      label: 'Bring the patrols home, for the Clans',
      means: 'A forged letter sent four patrols to die in the old barrow. Their families want to bury them.',
      hello: ['They’re my people, so I thought I’d better come.', ...SORRY],
      waves: {
        2: ['I’ve got a list of the soldiers we’re looking for. There are twenty-six of them. One of them’s named Perrin, too.'],
        3: ['I told the chiefs who really burned Eskerfell. Nobody said anything for a long time, and then somebody gave me a hug.'],
        5: ['That’s everybody on the list. Let’s carry them down slowly, okay?'],
      },
      done: { title: 'The patrols, brought home', text: 'All twenty-six soldiers are buried at the foot of the pass, under their own names. The Clans had Speaker Rime brought from her cell to read every name out loud, because it was her order that sent them there.' },
      later: 'The Clans keep a lamp lit in the pass for the lost patrols. Every spring they ask you to come and light it.',
    },
  ],
  uphold: [
    {
      id: 'border',
      label: 'Aurelia against Drakmoor',
      means: 'They’ll fight over a river crossing. The Concord expects three thousand people to die.',
      note: 'The river crossing, on Thursday. Send home everyone you can.',
      hello: ['You chose this war. Venn showed me the form, and it’s got your name on it.', 'Somebody warned me it was coming, so I’ve spent two days telling soldiers to go home. A lot of them did.'],
      yield: ['Okay. You win.', 'They expected three thousand people to die here. It won’t be that many now, because so many of them went home. But some of them are still going to die, and you chose that.'],
      toll: 'ninety-one',
      done: { title: 'The war you chose', text: 'You chose a war between Aurelia and Drakmoor. The Concord expected three thousand deaths. You warned Perrin, and Perrin got most of the soldiers to go home, so there were ninety-one.' },
      later: 'You found out the names of all ninety-one people who died at the river crossing. You visit their families, when they’ll let you.',
    },
    {
      id: 'dunes',
      label: 'Drakmoor against the League',
      means: 'They’ll fight over salt. The Concord expects two thousand people to die.',
      note: 'The salt flats, on Thursday. Send home everyone you can.',
      hello: ['You chose this war. Venn showed me the form, and it’s got your name on it.', 'It’s about salt, and they’ve both got loads of salt! I’ve been telling everybody that for two days, and a lot of them went home.'],
      yield: ['Okay. You win. I’ve got sand in everything.', 'There’s a cook over there who’s been in three of these wars. She asked me what this one was for. What am I supposed to tell her?'],
      toll: 'sixty-four',
      done: { title: 'The war you chose', text: 'You chose a war between Drakmoor and the Verdane League. The Concord expected two thousand deaths. You warned Perrin, and Perrin got most of the soldiers to go home, so there were sixty-four.' },
      later: 'The army cook wrote to ask you what the war was for, and you told her the truth. She hasn’t written back.',
    },
    {
      id: 'pass',
      label: 'The Clans against Aurelia',
      means: 'They’ll fight over Hollin, the village you burned. The Concord expects two and a half thousand people to die.',
      note: 'The Pass, on Thursday. Send home everyone you can.',
      hello: ['You chose this war. Venn showed me the form, and it’s got your name on it. Of all the places you could have picked, you picked my people.', 'I’ve sent home everybody who’d listen to me. A lot of them have known me since I was little.', 'They’re fighting over Hollin. I told them it wasn’t really Aurelia, it was only somebody wearing the coat. The ones who are left don’t believe me.'],
      yield: ['Okay. I’m done.', 'I keep looking at everybody’s boots. I never saw the face of whoever burned Hollin. I just remember their boots.'],
      toll: 'eighty-eight',
      done: { title: 'The war you chose', text: 'You chose a war between the Clans and Aurelia. The Concord expected two and a half thousand deaths. You warned Perrin, and Perrin got most of the soldiers to go home, so there were eighty-eight.' },
      later: 'The Clans and Aurelia have stopped fighting over Hollin, now that they both know it was you.',
    },
  ],
};
export const jobOf = (path: Path | undefined, id: string | undefined) => (path && id ? JOBS[path].find((j) => j.id === id) : undefined);

/** Venn, with the three of them; and then with one more letter. (And what there is to settle first, on the one road: it's the city that wants rid of the licenses, and you who says so.) */
export const STAMP = {
  lines: [
    'Pell’s worked out where the missing magic goes. It’s the licenses! Every license takes a little of its owner’s magic every day, and sends it to the King’s palace in Aurelia. Even the little kids’ learner’s licenses do it.',
    'It’s my stamp that does it. They told me never to ask why it got warm, so I never did. It was even in the small print, and I told you that nobody reads it. I stamped yours. I’m so sorry.',
    'The teachers had a vote, and they all want the licenses canceled. Nan’s hands have hurt for thirty years, and it turns out it was her license all along.',
    'I can cancel every one of them at once. Whoever’s been taking the magic is going to notice, and they might come here. But it’s your license too, so I wanted you to be the one to say it.',
  ],
  over: 'EVERY LICENSE IN MAGACIA',
  title: 'Canceled',
  text: 'From now on, everybody keeps their own magic. Whoever’s been taking it, at the King’s palace in Aurelia, will get nothing, and they’ll want to know who stopped it.',
  button: 'Cancel them',
};
export const PICKING: Record<Path, { lines: string[]; ask: string; note: string }> = {
  overthrow: {
    lines: [
      'Everybody can still do magic without a license! I checked! It was only ever a piece of paper.',
      'And three letters came this morning, and they’re real ones! They’re from the King of Drakmoor, the Verdane League and the Frostmark Clans. I didn’t write any of them.',
      'None of them wants a war. They each need help with something, and they’ve asked for you by name.',
      'You can’t be in three places at once, though. Who do you want to help first?',
    ],
    ask: 'Who do you help first?',
    note: 'Venn will find somebody to help the other two.',
  },
  uphold: {
    // (It isn't Venn who asks: it's done up in the tower. See WAR in tower.ts.)
    lines: [],
    ask: 'Which war is next?',
    note: 'The Concord drops the other two, and Speaker Rime’s plan with them. Now warn Perrin, before you go. There’s a desk in your room, in Lantern House.',
  },
};
export const SUMMONS: Record<Path, { lines: string[]; given: Clue }> = {
  overthrow: {
    lines: [
      'You’d better sit down. There’s a letter for you, in that same old handwriting, and this time he’s signed it. It says “Emeric Lorne.” You were right about him!',
      'Our magic is what’s kept him alive for three hundred years. We stopped it when we canceled the licenses, so now he’s dying.',
      'And he’s coming here tonight. He told me to clear the square, so nobody gets hurt. The kids are hiding in the Undercroft with Nan.',
    ],
    given: { title: 'A letter from the King', text: '“I will be in the square at nightfall, and I will come alone. You have cut off the magic that keeps me alive, and I have to take it back. I’m sorry. Emeric Lorne.”' },
  },
  uphold: {
    lines: [
      'Is the door shut? Good. This came for you. It’s that same old handwriting, but this time he’s signed it. It says “Emeric Lorne.” You were right about him!',
      'He wants you to meet him tonight, at the old crypt.',
      'And Scribe Pell’s found something out. Our licenses take a little of our magic every day, and it all goes to the King of Aurelia. That’s how he’s lived for three hundred years!',
      'It’s my stamp that does it. They told me never to ask why it got warm, so I never did. It was even in the small print! I stamped yours. I’m so sorry.',
      'You don’t have to go. But this is what you did it all for, isn’t it? Please be careful.',
    ],
    given: { title: 'An invitation', text: '“You have done everything I asked. Come to the old crypt tonight, and I’ll tell you who I am and what I want from you. Emeric Lorne.”' },
  },
};

/** (Overthrow, the same evening, with the King's letter still in your hand.) Selwyn, come back by herself. Nobody's ever left
    her to decide anything before, and this is what she decides. */
export const RETURNS: TowerLine[] = [
  { who: 'venn', view: 'venn', order: 'knock', text: 'Somebody’s knocking! Nobody ever knocks here. Come in!' },
  { who: 'arbiter', view: 'caller', text: 'Good evening. I’ve left my staff downstairs with Mrs. Tansy, so nobody needs to be frightened.' },
  { who: 'venn', view: 'venn', text: 'Selwyn! We thought you’d run away!' },
  { who: 'arbiter', view: 'caller', text: 'I did. When I got to the border, I stopped and waited for somebody to tell me where to go next. I waited all day, and nobody came.' },
  { who: 'arbiter', view: 'caller', order: 'hand', text: 'So I came back, and I wrote this. It’s a list of everything I ever did for the Concord. It’s forty-one pages long. I’d had the Record House burned down, so I did it all from memory.' },
  { who: 'venn', view: 'venn', text: 'We saved most of the records, actually.' },
  { who: 'arbiter', view: 'caller', order: 'hand', text: 'Did you? Good. Then please check it for me. I don’t want to have left anything out.' },
  { who: 'you', view: 'guest', text: 'We know who left your orders on the chair. It was the King of Aurelia. He’s coming here tonight.' },
  { who: 'arbiter', view: 'caller', text: 'I worked for him for twenty years, and I never asked who he was. What’s his name?' },
  { who: 'venn', view: 'venn', text: 'Emeric Lorne. He’s three hundred years old!' },
  { who: 'you', view: 'guest', text: 'Will you help me fight him?' },
  { who: 'arbiter', view: 'caller', text: 'I’d better not. I’ve never said no to him. If he gave me an order tonight, I think I’d still do it.' },
  { who: 'venn', view: 'venn', text: 'Well, somebody has to go to every house, and tell people to stay inside until it’s over.' },
  { who: 'arbiter', view: 'caller', text: 'Is that an order?' },
  { who: 'you', view: 'guest', text: 'No. It’s up to you.' },
  { who: 'arbiter', view: 'caller', text: 'Then I’d like to do it. I’ll start with the houses by the square.' },
];
export const RETURNED: Clue = { title: 'Selwyn came back', text: 'Selwyn ran as far as the border, and then she came back on her own. She gave you a list of everything she ever did for the Concord. Then she went to every house, to tell people to stay inside until the King was gone. Nobody ordered her to.' };

type KingSaid = Record<'hello' | 'pour' | 'face' | 'seal' | 'rook' | 'help' | 'fell' | 'lost' | 'won' | 'kneel', Said[]> & { rest?: Said[]; after?: Said[] };
export const LORNE: Record<Path, KingSaid> = {
  overthrow: {
    hello: [
      ['king', 'Good evening. Thank you for clearing the square. I don’t want anybody else to get hurt.'],
      ['you', 'That was Selwyn. She went to every house.'],
      ['king', 'Did she? I never told her to.'],
      ['you', 'Nobody did. And we had somebody watching every gate. How did you get in?'],
      ['king', 'I’ve always had my own way in. Magacia is my city, too.'],
      ['king', 'I’m Emeric Lorne. I founded this city. I’ve also been the last nine kings of Aurelia. Each time one of them got old, I pretended to die, and came back as the next.'],
      ['king', 'I stayed alive by taking a little magic through every license. Now you’ve stopped that, and what I’ve got left will run out by spring. I’m afraid of dying. I won’t pretend I’m not.'],
      ['you', 'Selwyn told me you started the wars to stop the nations from hunting us. Is that true?'],
      ['king', 'That’s what I’ve always written in my orders. But I can’t remember if it’s true. I lose some of my memory each time I come back. All I have is a note that I wrote to myself. It says, “If you stop, they’ll start again.” So I can’t stop.'],
      ['king', 'I wanted you or Speaker Rime to take my place. Selwyn thought the trap at the gate was to keep you quiet. It was my test, to see if you could survive it, and you did. But then you turned against me, and now Rime’s in prison.'],
      ['king', 'So I have to go on, and I need magic to do it. I’m going to take it from everybody in this city, all at once. Most of them won’t live through it. I’m so sorry.'],
      ['king', 'Be careful of my blood magic. I never taught it to anybody. Even I can’t choose which spell comes out.'],
    ],
    pour: [['king', 'You’re very strong. I’ll have to use what I’ve taken.'], ['king', 'All this light is magic that I took from people. I used to know every one of their names.']],
    face: [['king', 'There goes the last face I borrowed.'], ['king', 'This is what I really look like. I was thirty-four.']],
    seal: [['king', 'That’s enough. Hold still, please, and I’ll make it quick.']],
    rook: ['I’m here! Sorry I’m late, I had to make sure all the kids were safe!', 'I kept asking who’d protect them. It turns out it’s us! Now push!'],
    help: [['nan', 'You let go of that one, love, and leave my students alone!'], ['sallow', 'I kept quiet for thirty years. I’m not going to be quiet anymore!'], ['jory', 'Stand back, everyone! Here comes the lightning!']],
    fell: [['king', 'Stay down. There’s no shame in it.']],
    lost: [['king', 'I’ve had three hundred years of practice. Please don’t get up.']],
    won: [['king', 'Oh. Well done.']],
    kneel: [
      ['king', 'It’s so quiet. Wait. I remember now. I remember why I did it.'],
      ['king', 'The nations hunted us. Mages had promised never to hurt anybody, so they just stood there and died. I broke that promise to save them.'],
      ['king', 'I couldn’t fight four armies. So I told each ruler that the mages gave up, and I gave each one a magic weapon as a present. I told each of them that nobody else had one.'],
      'So they each thought they could beat the others, and they fought each other and left mages alone. That’s what the smashed picture showed. It was a trap!',
      ['king', 'Yes. And I’ve kept them fighting ever since. I decided I’d do the terrible things, so that no other mage would ever have to.'],
      ['king', 'I remember all of it now. I remember Eskerfell. You had a well there, Perrin, and the bucket hung crooked.'],
      'Don’t. You don’t get to talk about our well.',
      'Why were they wearing your coats? You’re the King of Aurelia! Why didn’t you just send your own soldiers?',
      ['king', 'Because my soldiers had to believe that Aurelia was innocent. Nobody marches off to war over something they did themselves. Even Lord Vale, my own adviser, never knew it was me.'],
      ['king', 'Look, people are coming out of their houses. There are soldiers here, too. Some of mine must have followed me from Aurelia. They all know what mages did. They’ve known since the Sundering. And nobody’s hunting you.'],
      ['king', 'My note was wrong. I was so sure they’d start again that I never stopped to find out. And you all stood up to me, even Mr. Sallow. You never needed me to protect you.'],
      'You stole magic from little kids! I fought for the Concord because I thought it was keeping them safe!',
      ['king', 'I know. My first friends gave me their magic to keep me alive, and I asked them first. Later on, I stopped asking. It was stealing.'],
      ['king', 'I still have some of the magic I took. You can take it back now, and I’ll die tonight. Or you can let it run out by itself, and I’ll live until spring. It’s up to you.'],
    ],
  },
  // (In the crypt; and then in his head: see mind.ts. What's fought is what's left of him when the rest has gone.)
  uphold: {
    hello: [
      ['king', 'You came. Good. Watch the step.'],
      ['king', 'I’m Emeric Lorne. I founded Magacia, and I’ve been the last nine kings of Aurelia. Each time one of them got old, I pretended to die, and came back as the next. That empty tomb was one of mine.'],
      ['king', 'Every license sends me a little magic, and that’s what keeps me alive. But I’m tired, and I want you to take my place. Selwyn thought the trap at the gate was to keep you quiet. It was my test, to see if you could survive it, and you did.'],
      ['king', 'I know you’ve been leaving warnings for your friend. I don’t mind. I used to do that too, a long time ago.'],
      ['you', 'Selwyn told me you started the wars to stop the nations from hunting us. Is that true?'],
      ['king', 'That’s what I’ve always written in my orders. But I can’t remember if it’s true. The real reason must still be in my memory somewhere. You could come in and help me look.'],
    ],
    pour: [['husk', 'Collect all the magic. Take it from everybody.'], ['emeric', 'It’s draining the licenses! All that light is people’s magic! And watch out for the blood!']],
    face: [['husk', 'This king has no face.'], ['emeric', 'That’s all nine kings gone, and there’s nobody left underneath. Keep going!']],
    seal: [['husk', 'Take everything. Leave nobody.']],
    rook: [
      ['emeric', 'No. That’s enough. Let go of them!'],
      ['emeric', 'I’ve been scared of you for three hundred years, and you’re only a part of me!'],
      'He’s helping us! He’s actually helping! Come on, push!',
    ],
    help: [['arbiter', 'I’m with you! On three!'], 'She tried to kill us, and now she’s counting for us! Fine! Three!'],
    fell: [['emeric', 'Get up, please! We’re only in my memory! It hurts, but it can’t kill you!']],
    lost: [['emeric', 'No, you nearly had it! Get up, quickly!']],
    won: [['emeric', 'Oh. Listen. It’s gone quiet.']],
    kneel: [
      ['king', 'It’s all come back to me. Everybody I hurt. I remember Eskerfell, and the well with the crooked bucket. And I remember Hollin, but everybody got out of Hollin.'],
      ['king', 'Now I know why it should be you. You can do hard things. You did it at Hollin, and at the Sundering, and with the war you chose.'],
      ['king', 'But each time, you left a warning, so that people could get away. I used to do that. When I stopped, I turned into that thing you just fought.'],
      'What does he mean, Hollin? What warning?',
      ['you', 'It was me at Hollin. I was the one in the coat.'],
      'No, it wasn’t. I had hold of that coat. I would have known.',
      'I shouted at you! I carried Hanne’s boys up that hill, and I came back down and chased you all the way to the trees, and it was you!',
      ['you', 'I know. I put the note under your door before I went.'],
      'That was you? And the second one, too? The handwriting was terrible!',
      ['you', 'I used my wrong hand, so you wouldn’t recognize it.'],
      'What if I’d been asleep? What if I’d been out? All those people would have died!',
      ['you', 'I know.'],
      'And at the Sundering, you looked right at me and called me a liar. And then you chose another war. People died, both times.',
      ['you', 'Sixty-one at the Sundering, and {toll} in the war I chose. It was the only way to get close to him. And I couldn’t tell you. You can’t hide anything, Perrin. Selwyn would have seen it on your face.'],
      ['you', 'And if I hadn’t chosen a war, they’d have used Speaker Rime’s plan. She was going to burn four villages in one night. She’s the one who picked Eskerfell, Perrin.'],
      'But she gave me my name.',
      ['arbiter', 'I delivered the order to burn Eskerfell. I was so proud to serve that I never asked what it was for. I’m ashamed of that.'],
      'So he gave the order, Rime picked my village, and you carried the letter. You all had reasons. It’s still what you did.',
      ['king', 'Yes. It is. Thank you for saying it.'],
    ],
    rest: [
      ['king', 'There are three of you. I tried to do it all on my own. I think that was my mistake.'],
      'Did you ever think about picking me? I’d have said no. I’m only asking.',
      ['king', 'I did, once. But you’re kind, you can’t keep a secret, and you’d never have done the terrible things. So I crossed out your name.'],
      ['king', 'I should have wondered why I thought those were bad things.'],
      ['arbiter', 'And me? I served you for so many years. You never sent for me.'],
      ['king', 'I never had anybody better, Selwyn, or more loyal. But a leader has to stop and ask if it’s right. You only ever asked me what time.'],
      ['arbiter', 'Yes. That’s true. I’ll have to learn how to do that.'],
      ['king', 'Whoever sits in this chair next takes my place, as the head of the Concord and the ruler of Aurelia. The rules are all in the city’s charter. You can change them. Here’s a pen.'],
      ['king', 'Take my sword, too. It’s the fifth weapon, the one I kept for myself. It’s called the Sword of Nine Kings, after the nine I pretended to be. My blood magic is on the scroll tied to it.'],
      ['king', 'I don’t have to do this anymore, do I? Then I’d like to go now. I’m not scared at all.'],
      ['arbiter', 'Goodbye, Your Majesty. You can rest now. We’ll look after the city.'],
    ],
    after: [
      'He’s gone. He looked young again, at the end.',
      'So now it’s you, me and that chair. What are you going to do with it? And tell me the truth this time.',
    ],
  },
};

export interface EndingSaid {
  /** On the button, and what it means. */
  label: string;
  means: string;
  /** What's said, once you've done it. */
  said: Said[];
  /** For the pay slip and the notebook. */
  told: Clue;
}
export const ENDING: Record<Ending, EndingSaid> = {
  finish: {
    label: 'Take it back now',
    means: 'Emeric dies tonight, and the magic he’s still holding goes back to the mages of Magacia.',
    said: [['king', 'Thank you. Take my sword. It’s called the Sword of Nine Kings, and I never want to see it again. Please be quick. I’m not as brave as I look.'], 'It’s going back! Look, it’s going in at all the windows!', ['nan', 'Well, I never. My hands have stopped hurting.']],
    told: { title: 'The lights in the windows', text: 'You took back the magic Emeric Lorne was still holding, and it went home to the mages of Magacia. Every window in the city lit up at once. When the last one did, he was gone.' },
  },
  spare: {
    label: 'Let him live until spring',
    means: 'He keeps the last of the magic he took, and lives as an ordinary man until spring. Nobody gets that part back, but he’ll have to answer for everything he did.',
    said: [['king', 'Are you sure? Then take my sword. It’s called the Sword of Nine Kings, and ordinary men don’t carry one. I’ve forgotten how to be ordinary. What do people eat for breakfast?'], ['nan', 'Porridge. Come on, love, up you get. You can start by peeling some carrots.'], 'I’m still really angry with him. I’m going to be angry with him every day till spring.'],
    told: { title: 'One last winter', text: 'You let Emeric Lorne live out the little magic he had left. He has a room above the Undercroft, and people come there every day to ask him about what he did.' },
  },
  sit: {
    label: 'Keep it as it is',
    means: 'You become the new Emeric. You’ll live for hundreds of years on other people’s magic, wear the crown and choose the wars. You’ve seen what that did to him, and Perrin will never forgive you.',
    said: [['arbiter', 'Please don’t. You saw what it did to him.'], 'No! Get up! We only just got him out of that chair!', 'I’ll stop you. I don’t care how long it takes, I’m going to... That’s strange. I can’t remember your name.'],
    told: { title: 'The new king', text: 'Emeric Lorne is dead, and you’ve taken his place. You can feel the magic from every license in Magacia flowing into you. People are already forgetting who you are. Perrin walked home furious, and by the time he got there, he couldn’t remember why.' },
  },
  open: {
    label: 'Change it, out in the open',
    means: 'You take the crown, Perrin runs the Concord, and every nation gets a say. The licenses stop taking people’s magic, and there are no more secrets.',
    said: [
      ['you', 'I went back to work for the Concord so that I could change it. So let’s change it. We’ll rewrite the whole charter, tonight.'],
      ['you', 'I’ll take the crown, and I want you to run the Concord. It’s too much for one person. He tried to do it all alone, and look what happened.'],
      ['you', 'Every nation gets a seat at the table. If one of them starts a war, it has to answer to all the others.'],
      ['you', 'He crossed you out because you can’t keep a secret. That’s why it should be you.'],
      'Then first you tell everybody what you did. Hollin, and calling me a liar, and the war you chose. You have to say it yourself, out loud.',
      'And the licenses stop taking people’s magic. And if you ever start acting like him, I get to throw you out.',
      ['you', 'That’s why I’m asking you.'],
      'I haven’t forgiven you. I want you to know that. Now give me the pen.',
      ['arbiter', 'I’ll sign as the witness. I’d like to have signed one good thing.'],
    ],
    told: { title: 'The new charter', text: 'Emeric Lorne is at rest. You and Perrin crossed out the rules in his charter that took people’s magic and kept the secrets, and wrote new ones together. All over Magacia, mages felt their magic coming back.' },
  },
};
/** Everyone's magic is their own again, and nobody's selling wars. */
export const free = (e: Ending | undefined) => !!e && e !== 'sit';

/** Where the animals came from (see petquests.ts), which nobody could have told you till now. */
const OVERFLOW = (ending: Ending): Clue => ({
  title: 'Where the animals came from',
  text: `${ending === 'sit' ? 'It’s all written down, in the papers that come with the chair.' : 'Venn found it in the old King’s papers.'} Three hundred years ago there were only a few mages, and Emeric could hold all the magic he took from them. But every year there were more mages, and they got stronger, till it was too much for one person. So he had the rest sent away, out under the city, and never asked what became of it. Some of it got lonely, and turned into animals.`,
});
/** The last page: what there is to do now. */
const NOW = (ending: Ending): Clue => ({
  title: 'What’s new',
  text: `${ending === 'sit' ? '' : 'If you want to know how the four advisers are getting on, the way down to the cells is next to the castle door. '}Venn’s found something under the big chair in the Concord’s tower${ending === 'sit' ? ', though he can’t remember finding it' : ''}. He’s in his room, in Lantern House. And if there’s a strange animal you haven’t met yet, ask the teachers. You might end up with another pet.`,
});
/** What became of everyone, a page at a time; and then what's new. */
export const epilogue = (ending: Ending, path: Path, pick?: string): Clue[] => [...became(ending, path, pick), OVERFLOW(ending), NOW(ending)];
function became(ending: Ending, path: Path, pick?: string): Clue[] {
  const job = jobOf(path, pick);
  const kept = 'All four knew how many people each lie would kill, and they told it anyway, to people who trusted them. So they’re in the cells under the castle now. Lady Krane is let out in the mornings, to show people around the crypt and tell them what she did. Mr. Loom does the League’s books in there, with somebody checking every page.';
  const locked = 'Hers is the only cell they keep locked all day. She picked the villages, and she’s the only one who says she’d do it again.';
  // (She did carry the orders, and he did forge the letters. This is why they're neither of them down there as well.)
  const delivers = 'They didn’t lock her up, because she never planned a war, and nobody had to catch her. But she isn’t the Arbiter anymore. She used to deliver the orders, so now she delivers Venn’s letters. She takes every one by hand, and waits at the door while they read it. Nobody told her to wait.';
  if (ending === 'sit')
    return [
      { title: 'Emeric Lorne', text: 'He’s buried in the crypt. He died thinking that it was all finally over.' },
      { title: 'Perrin Rook', text: 'Perrin turns up at every war to fight against you, and can’t remember who you are. He’s written it on the back of his hand, so he doesn’t forget why he’s angry: “MY FRIEND TOOK THE CHAIR.”' },
      { title: 'Grandmaster Venn', text: 'Venn’s forgotten your name, and is very embarrassed about it. It says “LIKES THE BISCUITS” at the top of all your forms.' },
      { title: 'Arbiter Selwyn', text: 'She gets her orders from the chair again. She’s looked you up in the files twice, and the page is always blank.' },
      { title: 'Speaker Rime', text: 'She’s doing very well. She’s sent you another plan, with more villages in it. One day you’ll need somebody to take your place, and she’s ready.' },
      { title: 'The nations', text: `There are fewer wars now, and you choose each one carefully. People still die in them. ${path === 'uphold' && job ? 'You’ve kept the form from the first one you ever chose.' : ''}`.trim() },
      { title: 'You', text: 'You don’t get tired anymore, and you don’t get older. When a painter came to paint the new ruler of Aurelia, you couldn’t remember what your own face used to look like.' },
    ];
  const pages: Clue[] = [
    {
      title: 'Emeric Lorne',
      text:
        ending === 'finish'
          ? 'He’s buried in the crypt, in the tomb he’d kept for himself. A lot of people went to the funeral, and some of them only went to make sure.'
          : ending === 'spare'
            ? 'He has a room above the Undercroft, and he won’t see the summer. He peels carrots, badly, and whenever anybody asks him what he did, he tells them all of it.'
            : 'He’s buried in the crypt, with his real name on the tomb this time. Perrin’s still angry with him, and goes up there every Sunday to tell him so.',
    },
    {
      title: 'Perrin Rook',
      text:
        path === 'uphold'
          ? 'Perrin runs the Concord now, and has a letter in his desk that can throw you out of it. He still hasn’t forgiven you. But in the summer he went back to Eskerfell to mend the well, and he asked you to come and carry the bucket.'
          : 'Perrin looks after all thirty-one kids at the school now. He’ll still come on a job with you, if somebody else can do bedtime. In the summer they’re all going back to Eskerfell, to mend the well.',
    },
    { title: 'Grandmaster Venn', text: 'Venn forged all of those letters, and he asked to be locked up for it. The nations said no. He’d kept a copy of every one, and those copies proved what the Concord had done. So he’s writing to every family that lost somebody, to tell them the truth, and he signs each letter with his own name. It’ll take about six years.' },
    {
      title: 'Arbiter Selwyn',
      text:
        path === 'uphold'
          ? 'Selwyn stood up at the first open meeting and read out a list of everything she’d ever done for the Concord. It took all day. ' + delivers
          : 'Selwyn ran as far as the border, and then she came back on her own. She handed in her staff, and a list of everything she’d ever done for the Concord. On the night the King came, she went to every house and kept people safe inside. ' + delivers,
    },
    { title: 'The advisers', text: path === 'overthrow' ? `Two of them were caught at the Sundering, and the other two owned up. ${kept}` : `All four of them were caught within a week, because Venn had kept copies of everything. ${kept}` },
    { title: 'Speaker Rime', text: `Perrin read her plan out loud to the Clans, and told them who’d really burned Eskerfell. Nobody has called her Speaker since. ${locked}` },
    ...(path === 'uphold'
      ? [
          { title: 'Hollin', text: 'You told everybody the truth from the palace steps: that you burned Hollin, that you lied about Perrin’s page, and that you chose a war. You asked the Clans to decide your punishment. They made you rebuild Hollin with your own hands, and you did.' },
          { title: 'The crown', text: 'Emeric always chose the next ruler of Aurelia, and this time he chose you. The coronation took four hours, and nobody had warned you about the shoes.' },
          { title: 'The nations', text: 'Everybody knows what mages did now, and nobody has hunted one. It was mages who told them the truth, and they remember that. Every nation has a seat at the table, and the Clans have the first one. Drakmoor’s building a wall, just in case. But they send somebody to every meeting, and lately he’s been bringing a cake.' },
        ]
      : [{ title: 'The nations', text: 'Aurelia doesn’t have a king anymore. Each town sends one person to a big meeting, and they decide things together. In March two nations had an argument about a fence, and they came to Magacia to ask for help with it, and not for an army. Everybody knows what mages did, and nobody’s hunting them. It was a mage who told them the truth and stopped the war, and they remember that.' }]),
    { title: 'You', text: `${job ? `${job.later} ` : ''}Your magic’s all your own now, for the first time since you got your license.${path === 'uphold' ? ' You’ll get old, like everybody else. You found a gray hair on Tuesday, and Perrin laughed about it for a whole minute.' : ' There’s a lot more of it than you thought.'}` },
  ];
  return pages;
}

/** Perrin, back at the fountain. (On the one ending they aren't.) */
export const PERRIN_AFTER: Record<Ending, string[]> = {
  finish: ['It’s so quiet, isn’t it? I keep waiting for somebody to come and tell us off.', 'I brought all thirty-one kids here this morning to put their feet in the fountain. We only lost one shoe.', 'If you’re going out on a job, tell me, and I’ll ask Wren to do bedtime.', 'The old fronts are only war games now, so I signed up. Come to the Border, the Dune Line or Frostmark Pass, and we’ll see who’s better!'],
  spare: ['He’s in there peeling carrots right now. He asked me how I was. I said I was fine, and then I had to go and stand outside for a while.', 'I didn’t want you to let him live. But I think you did the right thing.', 'If you’re going out on a job, tell me, and I’ll ask Wren to do bedtime.', 'The old fronts are only war games now, so I signed up. Come to the Border, the Dune Line or Frostmark Pass, and we’ll see who’s better!'],
  sit: [],
  open: ['I’ve got an office now. There’s a big chair in it, and I won’t sit in it. I just hang my coat on it.', 'I’m still angry with you. I think I will be for years. But Drakmoor’s coming at four, so could you wear the crown?', 'If you’re going out on a job, tell me. I’d still like to come.', 'I’ve signed up for the war games, at the Border, the Dune Line and Frostmark Pass. Come and fight me. It might help.'],
};
/** Venn at the board, with something for you to come and hear about (see cellar.ts); and then waiting to hear about it. */
export const VENN_FOUND: Record<'free' | 'sit' | 'told', string> = {
  free: 'I’ve found something in the Concord’s tower, and I want to show you. Come to my room, in Lantern House.',
  sit: 'I found a note that says you should come to my room, in Lantern House. It’s in my handwriting. I don’t know what it’s about.',
  told: 'Have you been down the stairs yet? They’re under the big chair, up in the tower. Take a lamp!',
};
/** Venn, once you've opened it, till you've been up the Stair. */
export const VENN_STAIR: Record<'free' | 'told' | 'sit', string> = {
  free: 'A secret portal, all this time, right under our feet! I’ve given the King’s Stair a page of its own on the board, so you don’t have to go down there every time.',
  // (To whoever's heard about it from Pell.)
  told: 'So that’s why Pell’s feather pointed up! I’ve given the King’s Stair a page of its own on the board, so you don’t have to go down to the cellar every time.',
  sit: 'There’s a new page on the board. It’s called the King’s Stair. I’m sure I’d remember if I’d put it there.',
};
/** Venn, the rest of the time. */
export const VENN_AFTER_ALL: Record<'free' | 'sit', string[]> = {
  free: ['I just signed a letter “Venn”, and it really is from me! I’m Venn!', 'These are all real, you know. They’re from real people who need real help. This one’s about a goose.', 'I took the whole hour for lunch today. I didn’t know what to do with the second half, so I had another lunch.', 'Selwyn’s just been in for this week’s letters. She takes every one herself. I told her we could post them, and she said no, that’s too easy.'],
  sit: ['Hello! I’m so sorry, I know we’ve met. I just can’t remember your name.', 'You’re the one who likes the biscuits. I’ve got that written down here. It doesn’t say who you are.', 'That’s funny. I wrote a name on this form, and it’s disappeared.'],
};
