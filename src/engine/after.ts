/* Act five: what comes after the Sundering, on both roads, and Emeric Lorne at the end of each (see STORY.md).

     the pick     overthrow: three nations write to you themselves, and for once none of them wants a war.
                  uphold: you've a chair on the Concord, and which war is next is up to you.
     the summons  the King of Aurelia, who's coming to see you; or who'd like you to come to him
     the fight    in Magacia's square, or at his own empty tomb (how it plays out is in world/king.ts)
     the end      two ways it can go on each road, and what became of everyone

   This is only what's said, and who by. What it does to your story is in story.ts and game.ts. */
import type { Clue, Path, Said } from './story';
import type { SpellId, StaffId } from './types';

export type Ending = 'finish' | 'spare' | 'sit' | 'open';
export const ENDINGS: Record<Path, [Ending, Ending]> = { overthrow: ['finish', 'spare'], uphold: ['sit', 'open'] };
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
  'And Venn told me about Speaker Rime. She gave me my name, and then she picked my village to burn. I can’t talk about that yet. Let’s just work.',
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
        3: ['That’s Treasurer Loom driving the first one! He told the League he’s been working for the Concord for nineteen years. Now he wants to help put it right.'],
      },
      done: { title: 'The marsh road, open', text: 'Food is getting through to Drakmoor for the first time in nineteen years. Loom confessed everything to the League, and drove the first cart himself. They’ve let him go on doing the books, with somebody watching him.' },
      later: 'There’s an inn on the marsh road now. They’ve named it after you, and the soup’s terrible.',
    },
    {
      id: 'crypt',
      label: 'Open up the crypt, for Drakmoor',
      means: 'The carvings down there show how mages were hunted, and how mages started the wars. Drakmoor wants everybody to see them, but the dead are in the way.',
      hello: ['I still hate this place. I’m back on your side, though, so that’s something.', ...SORRY],
      waves: {
        2: ['There’s a line of people outside, waiting to see the carvings. They’re soldiers from every nation, all standing around together!'],
        3: ['Ilse Krane brought them here. She stood up in front of everybody and told the King of Drakmoor that she’d been spying on him for the Concord for twenty-six years.'],
        4: ['He’s making her show people around and explain what it all means. After that, he’ll decide what to do with her.'],
      },
      done: { title: 'The crypt, open to visitors', text: 'People come from every nation to see the carvings and learn what really happened. Ilse Krane confessed to the King of Drakmoor, and now she gives the tours. Mr. Sallow’s copy hangs where the last picture used to be.' },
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
      done: { title: 'The patrols, brought home', text: 'All twenty-six soldiers are buried at the foot of the pass, under their own names. The Clans made Speaker Rime read every name out loud, because it was her order that sent them there.' },
      later: 'The Clans keep a lamp lit in the pass for the lost patrols. There’s a second one next to it, and that one’s for you.',
    },
  ],
  uphold: [
    {
      id: 'border',
      label: 'Aurelia against Drakmoor',
      means: 'They’ll fight over a river crossing. The Concord expects three thousand people to die.',
      note: 'The river crossing, on Thursday. Send home everyone you can.',
      hello: ['You chose this war. I’ve seen the form, and it’s got your name on it.', 'Somebody warned me it was coming, so I’ve spent two days telling soldiers to go home. A lot of them did.'],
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
      hello: ['You chose this war. I’ve seen the form, and it’s got your name on it.', 'It’s about salt, and they’ve both got loads of salt! I’ve been telling everybody that for two days, and a lot of them went home.'],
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
      hello: ['You chose this war. There were three to choose from, and you picked the one with my people in it.', 'I’ve sent home everybody who’d listen to me. A lot of them have known me since I was little.', 'They’re fighting over Hollin. I told them it wasn’t really Aurelia, it was only somebody wearing the coat. They won’t believe me.'],
      yield: ['Okay. I’m done.', 'I keep looking at everybody’s boots. I never saw the face of whoever burned Hollin. I just remember their boots.'],
      toll: 'eighty-eight',
      done: { title: 'The war you chose', text: 'You chose a war between the Clans and Aurelia. The Concord expected two and a half thousand deaths. You warned Perrin, and Perrin got most of the soldiers to go home, so there were eighty-eight.' },
      later: 'The Clans and Aurelia have stopped fighting over Hollin, now that they both know it was you.',
    },
  ],
};
export const jobOf = (path: Path | undefined, id: string | undefined) => (path && id ? JOBS[path].find((j) => j.id === id) : undefined);

/** What you do about the war you've picked, before you go (its title's the job's `note`). */
export const UNDER = { over: 'UNDER THE BISCUIT, BY THE FOUNTAIN', text: 'Venn leaves a biscuit by the fountain for Perrin every night. You put your warning under it, so Perrin can get people out before the fighting starts. You haven’t signed this one either.', button: 'Leave it there' };
/** Venn, with the three of them; and then with one more letter. (And what there is to settle first, on the one road: it's the city that wants rid of the licenses, and you who says so.) */
export const STAMP = {
  lines: [
    'Pell’s worked out where the missing magic goes. It’s the licenses! Every license takes a little of its owner’s magic every day, and sends it to the King’s palace in Aurelia. Even the little kids’ learner’s licenses do it.',
    'It’s my stamp that does it. They told me never to ask why it got warm, so I never did. I’ve stamped eleven hundred licenses. I stamped yours. I’m so sorry.',
    'The teachers had a vote, and they all want the licenses canceled. Nan’s hands have hurt for thirty years, and it turns out it was her license all along.',
    'I can cancel every one of them at once. But whoever’s been taking the magic is going to notice, and they might come here. So I wanted to ask you first. Should I do it?',
  ],
  over: 'EVERY LICENSE IN MAGACIA',
  title: 'Cancelled',
  text: 'From now on, everybody keeps their own magic. Whoever’s been taking it, over in Aurelia, will get nothing, and they’ll want to know who stopped it.',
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
    lines: [
      'So you have a seat on the Concord now. That means you have to choose the next war.',
      'I’m sorry you couldn’t find out which villages Rime’s going to burn. These three wars are horrible too, but we know where and when they’ll happen, so somebody could be warned.',
      'If you don’t choose one, they’ll use Rime’s plan. Then she’ll be the one who takes over, and nothing will ever change.',
    ],
    ask: 'Which war is next?',
    note: 'The Concord drops the other two, and Speaker Rime’s plan with them.',
  },
};
export const SUMMONS: Record<Path, { lines: string[]; given: Clue }> = {
  overthrow: {
    lines: [
      'You’d better sit down. There’s a letter for you, in that same old handwriting.',
      'It’s from the person who was taking our magic. It’s Emeric Lorne. He’s the mage who founded this city, three hundred years ago, and he’s still alive!',
      'He’s the King of Aurelia. He’s been the last nine kings of Aurelia, one after the other. Our magic is what’s been keeping him alive.',
      'And he’s coming here tonight. He told me to clear the square, so nobody gets hurt. The kids are hiding in the Undercroft with Nan.',
    ],
    given: { title: 'A letter from the King', text: '“I will be in the square at nightfall, and I will come alone. You have cut off the magic that keeps me alive, and I have to take it back. I’m sorry. Emeric Lorne.”' },
  },
  uphold: {
    lines: [
      'It’s here. The King of Aurelia is sending for you. He wants you to meet him tonight, at the old crypt.',
      'And Pell’s worked out where the missing magic goes. It’s the licenses! Each one takes a little of our magic every day, and it all goes to him.',
      'It’s my stamp that does it. They told me never to ask why it got warm, so I never did. I stamped yours. I’m so sorry.',
      'His real name’s Emeric Lorne. He’s the mage who founded this city, three hundred years ago. He’s been the last nine kings of Aurelia, and our magic is what’s kept him alive.',
      'You don’t have to go. But this is what you did it all for, isn’t it? Please be careful.',
    ],
    given: { title: 'An invitation', text: '“You have done everything I asked. Come to the old crypt tonight, and I’ll tell you who I am and what I want from you. Emeric Lorne.”' },
  },
};

type KingSaid = Record<'hello' | 'pour' | 'face' | 'seal' | 'rook' | 'help' | 'fell' | 'lost' | 'won' | 'kneel', Said[]> & { rest?: Said[]; after?: Said[] };
export const LORNE: Record<Path, KingSaid> = {
  overthrow: {
    hello: [
      ['king', 'Good evening. Thank you for clearing the square. I don’t want anybody else to get hurt.'],
      ['king', 'I’m Emeric Lorne. I founded this city. I’ve also been the last nine kings of Aurelia. Each time one of them got old, I pretended to die, and came back as the next.'],
      ['king', 'I stayed alive by taking a little magic through every license. Now you’ve stopped that, and I have about a week left. I’m afraid of dying. I won’t pretend I’m not.'],
      ['you', 'Why did you do all this? Why did you start the wars?'],
      ['king', 'I had a very good reason, but I’ve forgotten it. I lose some of my memory each time I come back. All I have is a note that I wrote to myself. It says, “If you stop, they’ll start again.” So I can’t stop.'],
      ['king', 'I wanted you or Speaker Rime to take my place. I ordered your death at the gate to see if you could survive it, and you did. But now you’ve turned against me, and she’s in prison.'],
      ['king', 'So I have to go on, and I need magic to do it. I’m going to take it from everybody in this city, all at once. I’m so sorry.'],
      ['king', 'Be careful of my blood magic. I never taught it to anybody. Even I can’t choose which spell comes out.'],
    ],
    pour: [['king', 'You’re very strong. I’ll have to use what I’ve taken.'], ['king', 'All this light is magic that I took from people. I used to know every one of their names.']],
    face: [['king', 'There goes the last face I borrowed. All nine kings’ names have gone from the sword.'], ['king', 'This is what I really look like. I was thirty-four.']],
    seal: [['king', 'That’s enough. Hold still, please, and I’ll make it quick.']],
    rook: ['I’m here! Sorry I’m late, I had to make sure all the kids were safe!', 'I asked you who’d protect them if the Concord was gone. It turns out it’s us! Now push!'],
    help: [['nan', 'You let go of that one, love, and leave my students alone!'], ['sallow', 'I kept quiet for thirty years. I’m not going to be quiet anymore!'], ['jory', 'Stand back, everyone! Here comes the lightning!']],
    fell: [['king', 'Stay down. There’s no shame in it.']],
    lost: [['king', 'I’ve had three hundred years of practice. Please don’t get up.']],
    won: [['king', 'Oh. Well done.']],
    kneel: [
      ['king', 'It’s so quiet. Wait. I remember now. I remember why I did it.'],
      ['king', 'The nations hunted us. Mages had sworn never to hurt anybody, so they just stood there and died. I broke that promise to save them. I decided I’d do the terrible things, so that nobody else would have to.'],
      ['king', 'When I was dying, my friends each gave me a little of their magic to keep me alive. I asked them first. Later on, I stopped asking.'],
      ['king', 'I remember all of it now. I remember Eskerfell. You had a well there, Perrin, and the bucket hung crooked.'],
      'Don’t. You don’t get to talk about our well.',
      'Why were they wearing your coats? You’re the King of Aurelia! Why didn’t you just send your own soldiers?',
      ['king', 'Because my soldiers had to believe that Aurelia was innocent. Nobody marches off to war over something they did themselves. Both sides had to think that they were in the right.'],
      ['king', 'Look, people are coming out of their houses. There are soldiers here, too, from Aurelia. They know you’re mages, and nobody’s hunting you.'],
      ['king', 'My note was wrong. I was so sure they’d start again that I never stopped to find out.'],
      ['king', 'And you all stood up to me, even Mr. Sallow. You didn’t need me to protect you at all.'],
      'You stole magic from little kids! I fought for the Concord because I thought it was keeping them safe!',
      ['king', 'I know. I told myself that it was only a little from each of them. It was still stealing.'],
      'He only looks about thirty. I really thought I’d feel better than this.',
      ['king', 'Take my sword. I gave a sword to every king, to keep them fighting, and I kept the best one. It’s called the Sword of Nine Kings, after the nine I pretended to be.'],
      ['king', 'There’s a scroll with it. That’s my blood magic, the way I first wrote it, when it only hurt the person casting it.'],
      ['king', 'I still have some of the magic I took. You can take it back now, and I’ll die. Or you can let it run out by itself, and I’ll live until spring. It’s up to you.'],
    ],
  },
  // (In the crypt; and then in his head: see mind.ts. What's fought is what's left of him when the rest has gone.)
  uphold: {
    hello: [
      ['king', 'You came. Good. Watch the step.'],
      ['king', 'I’m Emeric Lorne. I founded Magacia, and I’ve been the last nine kings of Aurelia. Each time one of them got old, I pretended to die, and came back as the next. That empty tomb was one of mine.'],
      ['king', 'Every license sends me a little magic, and that’s what keeps me alive. But I’m tired, and I want you to take my place. I ordered your death at the gate to see if you could survive it, and you did.'],
      ['king', 'I know you’ve been leaving warnings for your friend. I don’t mind. I used to do that too, a long time ago.'],
      ['you', 'Why did you do all this? Why did you start the wars?'],
      ['king', 'I had a very good reason, but I’ve forgotten it. It must still be in my memory somewhere. You could come in and help me look.'],
    ],
    pour: [['husk', 'Collect all the magic. Take it from everybody.'], ['emeric', 'It’s draining the licenses! All that light is people’s magic! And watch out for the blood!']],
    face: [['husk', 'This king has no face.'], ['emeric', 'That’s all nine kings gone, and there’s nobody left underneath. Keep going!']],
    seal: [['husk', 'Take everything. Leave nobody.']],
    rook: [
      ['emeric', 'No. That’s enough. Let go of them!'],
      ['emeric', 'I’ve been scared of you for three hundred years, and you’re only a part of me!'],
      'He’s helping us! He’s actually helping! Come on, push!',
    ],
    help: [['arbiter', 'I’m with you! On three!']],
    fell: [['emeric', 'Get up, please! We’re only in my memory! It hurts, but it can’t kill you!']],
    lost: [['emeric', 'No, you nearly had it! Get up, quickly!']],
    won: [['emeric', 'Oh. Listen. It’s gone quiet.']],
    kneel: [
      ['king', 'It’s all come back to me. Everybody I hurt. I remember Eskerfell, and the well with the crooked bucket. And I remember Hollin, but everybody got out of Hollin.'],
      ['king', 'Now I know why it should be you. You can do hard things. You did it at Hollin, and at the Sundering, and with the war you chose.'],
      ['king', 'But each time, you left a warning, so that people could get away. I used to do that. When I stopped, I turned into that thing you just fought.'],
      'What does he mean, Hollin? What warning?',
      ['you', 'It was me at Hollin. I was the one in the coat.'],
      'No, it wasn’t. I was standing right there. I would have known.',
      'I shouted at you! I carried Hanne’s boys up that hill, and I came back down and shouted at you, and it was you!',
      ['you', 'I know. I put the note under your door before I went.'],
      'That was you? And the one by the fountain, too? The handwriting was terrible!',
      ['you', 'I used my wrong hand, so you wouldn’t recognize it.'],
      'What if I’d been asleep? What if I’d been out? All those people would have died!',
      ['you', 'I know.'],
      'And at the Sundering, you looked right at me and called me a liar. And then you chose another war. People died, both times.',
      ['you', 'Sixty-one at the Sundering, and {toll} in the war I chose. It was the only way to get close to him. If I’d told you, it would have all been for nothing.'],
      ['you', 'And if I hadn’t chosen a war, they’d have used Speaker Rime’s plan. She was going to burn four villages in one night. She’s the one who picked Eskerfell, Perrin.'],
      'But she gave me my name.',
      ['arbiter', 'I delivered the order to burn Eskerfell. I never even asked what it was for. I’d like to sit down.'],
      'You all had reasons. I just saw his, and they were really good ones. It’s still what you did.',
      ['king', 'Yes. It is. Thank you for saying it.'],
    ],
    rest: [
      ['king', 'There are three of you. I tried to do it all on my own. I think that was my mistake.'],
      ['king', 'Whoever sits in this chair next takes my place, as the head of the Concord and the ruler of Aurelia. The rules are all in the city’s charter. You can change them. Here’s a pen.'],
      ['king', 'Take my sword, too. I gave a sword to every king, to keep them fighting, and I kept the best one. It’s called the Sword of Nine Kings, after the nine I pretended to be.'],
      ['king', 'There’s a scroll with it. That’s my blood magic, the way I first wrote it, when it only hurt the person casting it.'],
      ['king', 'I don’t have to do this anymore, do I? Then I’d like to go now. I’m not scared at all.'],
    ],
    after: [
      'He’s gone. He only looked about thirty.',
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
    means: 'Emeric dies tonight, and everybody gets back the magic he took from them.',
    said: [['king', 'Thank you. Please be quick. I’m not as brave as I look.'], 'It’s going back! Look, it’s going in at all the windows!', ['nan', 'Well, I never. My hands have stopped hurting.']],
    told: { title: 'The lights in the windows', text: 'You took back all the magic Emeric Lorne had stolen in three hundred years, and it went home to the people it came from. Every window in Magacia lit up at once. When the last one did, he was gone.' },
  },
  spare: {
    label: 'Let him live until spring',
    means: 'He’ll live as an ordinary man for one last winter, and answer for everything he did.',
    said: [['king', 'Are you sure? I’ve forgotten how to be ordinary. What do people eat for breakfast?'], ['nan', 'Porridge. Come on, love, up you get. You can start by peeling some carrots.'], 'I’m still really angry with him. I’m going to be angry with him every day till spring.'],
    told: { title: 'One last winter', text: 'You let Emeric Lorne live out the little magic he had left. He has a room above the Undercroft, and people come there every day to ask him about what he did.' },
  },
  sit: {
    label: 'Keep it as it is',
    means: 'You become the new Emeric. You’ll live for hundreds of years on other people’s magic, wear the crown and choose the wars. You’ve seen what that did to him, and Perrin will never forgive you.',
    said: [['arbiter', 'Please don’t. You saw what it did to him.'], 'No! Get up! We only just got him out of that chair!', 'I’ll stop you. I don’t care how long it takes, I’m going to... That’s strange. I can’t remember your name.'],
    told: { title: 'The new king', text: 'Emeric Lorne is dead, and you’ve taken his place. You can feel the magic from every license in Magacia flowing into you. People are already forgetting who you are. Perrin walked home furious, and by the time they got there, they couldn’t remember why.' },
  },
  open: {
    label: 'Change it, out in the open',
    means: 'You take the crown, Perrin runs the Concord, and every nation gets a say. The licenses stop taking people’s magic, and there are no more secrets.',
    said: [
      ['you', 'I’ll take the crown, and I want you to run the Concord. It’s too much for one person. He tried to do it all alone, and look what happened.'],
      ['you', 'Every nation gets a seat at the table. If one of them starts a war, it has to answer to all the others.'],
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

/** What became of everyone, a page at a time. */
export function epilogue(ending: Ending, path: Path, pick?: string): Clue[] {
  const job = jobOf(path, pick);
  const advisers = 'Vale and Rime are both in prison. Rime’s allowed visitors from the Clans, but nobody has come.';
  const kraneLoom = 'Ilse Krane shows people around the crypt and tells every one of them what she did. Loom still does the League’s books, with somebody watching him.';
  if (ending === 'sit')
    return [
      { title: 'Emeric Lorne', text: 'He’s buried in the crypt. He died thinking that it was all finally over.' },
      { title: 'Perrin Rook', text: 'Perrin turns up at every war to fight against you, and can’t remember who you are. They’ve written it on the back of their hand, so they don’t forget why they’re angry: “MY FRIEND TOOK THE CHAIR.”' },
      { title: 'Guildmaster Venn', text: 'Venn’s forgotten your name, and is very embarrassed about it. It says “LIKES THE BISCUITS” at the top of all your forms.' },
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
            ? 'He lived until April. He peeled carrots in the Undercroft, badly, and whenever anybody asked him what he’d done, he told them all of it.'
            : 'He’s buried in the crypt, with his real name on the tomb this time. Perrin’s still angry with him, and goes up there every Sunday to tell him so.',
    },
    {
      title: 'Perrin Rook',
      text:
        path === 'uphold'
          ? 'Perrin runs the Concord now, and has a letter in their desk that can throw you out of it. They still haven’t forgiven you. But in the summer they went back to Eskerfell to mend the well, and they asked you to come and carry the bucket.'
          : 'Perrin looks after all thirty-one kids at the school now. They’ll still come on a job with you, if somebody else can do bedtime. In the summer they went back to Eskerfell and mended the well.',
    },
    { title: 'Guildmaster Venn', text: 'Venn’s writing to every family that lost somebody because of a forged letter, to tell them the truth. They sign every one with their own name. It’ll take about six years.' },
    {
      title: 'Arbiter Selwyn',
      text:
        path === 'uphold'
          ? 'Selwyn stood up at the first open meeting and read out a list of everything she’d ever done for the Concord. It took all day. Then she asked to be sent to prison.'
          : 'Selwyn got as far as the border, and then she came back on her own. She handed in her staff, and a list of everything she’d ever done for the Concord.',
    },
    { title: 'The advisers', text: path === 'overthrow' ? `${advisers} ${kraneLoom}` : 'All four of them were caught within a week, because Venn had kept copies of everything. Perrin read Speaker Rime’s plan out loud to the Clans, and told them who’d really burned Eskerfell. Nobody has called her Speaker since.' },
    ...(path === 'uphold'
      ? [
          { title: 'Hollin', text: 'You told everybody the truth from the palace steps: that you burned Hollin, that you lied about Perrin’s page, and that you chose a war. You asked the Clans to decide your punishment. They made you rebuild Hollin with your own hands, and you did.' },
          { title: 'The crown', text: 'Emeric always chose the next ruler of Aurelia, and this time he chose you. The coronation took four hours, and nobody had warned you about the shoes.' },
          { title: 'The nations', text: 'Every nation has a seat at the table now, and the Clans have the first one. Drakmoor’s building a wall, because a ruler with a whole city of mages makes them nervous. But they send somebody to every meeting, and lately he’s been bringing a cake.' },
        ]
      : [{ title: 'The nations', text: 'Aurelia doesn’t have a king anymore. Each town sends one person to a big meeting, and they decide things together. In March two nations had an argument about a fence, and they came to Magacia to ask for help with it, and not for an army. Nobody’s hunting mages.' }]),
    { title: 'You', text: `${job ? `${job.later} ` : ''}Your magic’s all your own now, for the first time since you got your license.${path === 'uphold' ? ' You’ll get old, like everybody else. You found a gray hair on Tuesday, and Perrin laughed about it for a whole minute.' : ' There’s a lot more of it than you thought.'}` },
  ];
  return pages;
}

/** Perrin, back at the fountain. (On the one ending they aren't.) */
export const PERRIN_AFTER: Record<Ending, string[]> = {
  finish: ['It’s so quiet, isn’t it? I keep waiting for somebody to come and tell us off.', 'I brought all thirty-one kids here this morning to put their feet in the fountain. We only lost one shoe.', 'If you’re going out on a job, tell me, and I’ll ask Wren to do bedtime.'],
  spare: ['He’s in there peeling carrots right now. He asked me how I was. I said I was fine, and then I had to go and stand outside for a while.', 'I didn’t want you to let him live. But I think you did the right thing.', 'If you’re going out on a job, tell me, and I’ll ask Wren to do bedtime.'],
  sit: [],
  open: ['I’ve got an office now. There’s a big chair in it, and I won’t sit in it. I just hang my coat on it.', 'I’m still angry with you. I think I will be for years. But Drakmoor’s coming at four, so could you wear the crown?', 'If you’re going out on a job, tell me. I’d still like to come.'],
};
/** Venn, the rest of the time. */
export const VENN_AFTER_ALL: Record<'free' | 'sit', string[]> = {
  free: ['I just signed a letter “Venn”, and it really is from me! I’m Venn!', 'These are all real, you know. They’re from real people who need real help. This one’s about a goose.', 'I took the whole hour for lunch today. I didn’t know what to do with the second half, so I had another lunch.'],
  sit: ['Hello! I’m so sorry, I know we’ve met. I just can’t remember your name.', 'You’re the one who likes the biscuits. I’ve got that written down here. It doesn’t say who you are.', 'That’s funny. I wrote a name on this form, and it’s disappeared.'],
};
