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
  'Venn told me about the licenses. I fought you to keep that place open, for the infants, and it was taking bits off them the whole time.',
  'I went and said sorry to all thirty-one of them. They didn’t know what I was on about. One of them gave me half a biscuit.',
  'And Venn told me about Speaker Rime. She gave me my name, and then she picked us. I can’t think about that one yet. Let’s just hit something.',
];
export const JOBS: Record<Path, Job[]> = {
  overthrow: [
    {
      id: 'bog',
      label: 'Clear the marsh road, for the League',
      means: 'There’s grain at one end of it and hungry people in Drakmoor at the other, and the dead are in between.',
      hello: ['Hello. Don’t make a fuss. I’m only here because Wren said you’d gone on your own.', 'I brought sandwiches again. I’m holding them up really high this time.', ...SORRY],
      waves: {
        2: ['There are carts waiting back there, look. It’s all turnips. Nobody’s hidden a single sword in them, I checked.'],
        3: ['That’s Treasurer Loom driving the front one! He’s told the League everything. He says he’s signed for nineteen years of the wrong crates, and he’d like to deliver some of the right ones.'],
      },
      done: { title: 'The marsh road, open', text: 'Grain’s going through to Drakmoor for the first time in nineteen years, with Loom driving the first cart. The League has made him carry on doing the books, with somebody sitting next to him, because nobody else can read them.' },
      later: 'The marsh road’s got an inn on it now. They’ve named it after you, and the soup’s terrible.',
    },
    {
      id: 'crypt',
      label: 'Open up the crypt, for Drakmoor',
      means: 'Drakmoor’s heard there are carvings down there, and wants everybody to be able to see them. The dead don’t want visitors.',
      hello: ['I still hate this place. I’m back on your side of it, though, so that’s something.', ...SORRY],
      waves: {
        2: ['There’s a queue outside, did you see? It’s soldiers, from all of them, just standing about sharing a flask.'],
        3: ['Ilse Krane brought them. She went up to the King of Drakmoor in front of everybody and told him what she was. She said it’d been twenty-six years and she was tired.'],
        4: ['He’s asked her to show people round! He says she can explain it to every single one of them, and after that he’ll decide what to do with her.'],
      },
      done: { title: 'The crypt, open to visitors', text: 'People are coming from every nation to see what’s carved down there. Ilse Krane has owned up to the King of Drakmoor, and until he’s made up his mind about her she gives the tour, nine times a day. Mr. Sallow’s rubbing is pinned up in the gap.' },
      later: 'The crypt’s so busy they’ve put in a second staircase. Mr. Sallow does the biscuits.',
    },
    {
      id: 'nest',
      label: 'Bring the patrols home, for the Clans',
      means: 'Four of them were sent up to the old barrow on the strength of a letter. Their families would like them back.',
      hello: ['They’re my clans, so I thought I’d better come. And you’ll need somebody who can read the name tags.', ...SORRY],
      waves: {
        2: ['I’ve got a list. There’s twenty-six of them. One of them’s called Perrin as well, which I didn’t enjoy.'],
        3: ['I told the chiefs about Eskerfell. I read them the page with the date on it. Nobody said anything for ages, and then somebody gave me a hat.'],
        5: ['That’s everyone. That’s everybody on the list. Can we carry them down slowly? I’d like to do it slowly.'],
      },
      done: { title: 'The patrols, brought home', text: 'All twenty-six of them are buried at the foot of the pass, under their own names. The Clans made Speaker Rime stand there and read them out, every one, because she’d given most of them their names in the first place. Perrin held the list.' },
      later: 'The Clans keep a lamp lit in the pass for the patrols. There’s a second one next to it, and nobody will tell you who it’s for, but it’s got your hat on it.',
    },
  ],
  uphold: [
    {
      id: 'border',
      label: 'Aurelia against Drakmoor',
      means: 'It’ll be about a ford. The form says three thousand, and that they’ll be teaching it to their grandchildren.',
      note: 'The ford, on Thursday. Send home whoever you can.',
      hello: ['You picked this one. I’ve seen the form. You’ve got really nice handwriting, did you know that?', 'Somebody told me where it’d be, so I’ve been round both camps since Tuesday. You’d be amazed how many of them have got a bad back.'],
      yield: ['Ow. Right. That’s me, then.', 'It says three thousand on the form, and it’s not going to be. I got most of them to go home. But one of the ones who stayed was only here because his brother’s got a cold.'],
      toll: 'ninety-one',
      done: { title: 'The one you picked', text: 'Aurelia and Drakmoor fought over a ford because you ticked a box. The form said three thousand. It was ninety-one, because Perrin had been round both camps first. Krane has written to ask why so many people had bad backs.' },
      later: 'The brother with the cold got better. He goes down to the ford on Sundays, and you go with him when he lets you.',
    },
    {
      id: 'dunes',
      label: 'Drakmoor against the League',
      means: 'It’ll be about salt. The form says two thousand, and the League has only just finished burying the last lot.',
      note: 'The salt flats, on Thursday. Send home whoever you can.',
      hello: ['You picked this one. I’ve seen the form. You did the tick really neatly.', 'It’s about salt. They’ve both got loads of salt! I’ve been telling everyone that for two days, and a lot of them have gone home to check.'],
      yield: ['Ow. I’ve got sand in it now as well.', 'There’s a cook over there who’s been in three of these, and she’s never found out what one of them was for. I said I’d ask you.'],
      toll: 'sixty-four',
      done: { title: 'The one you picked', text: 'Drakmoor and the League fought over salt because you ticked a box. The form said two thousand. It was sixty-four, because Perrin had been round both camps first. Loom has written to say he’s been left with a great many sandwiches, and he’s put an invoice in.' },
      later: 'The cook found out what it was for. She wrote to you about it, and it’s a very short letter.',
    },
    {
      id: 'pass',
      label: 'The Clans against Aurelia',
      means: 'It’ll be about Hollin. The form says two and a half thousand, and they’re cross enough already that it hardly needs a letter.',
      note: 'The Pass, on Thursday. Send home whoever you can.',
      hello: ['You picked this one. There were three on the table, and you picked mine.', 'I’ve sent home everybody who’d listen. It’s easier when they’ve known you since you were small.', 'They’re fighting about Hollin. I keep telling them it was only somebody in a coat. I was there! They don’t want it to be, though. They want it to be Aurelia.'],
      yield: ['All right. All right, I’m done.', 'I keep looking at everybody’s boots. Isn’t that stupid? I never saw a face, up at Hollin. I just remember they had really good boots.'],
      toll: 'eighty-eight',
      done: { title: 'The one you picked', text: 'The Clans and Aurelia fought over Hollin because you ticked a box. The form said two and a half thousand. It was eighty-eight, because Perrin had been round both camps first. Speaker Rime has written to say how moved everyone was by the service.' },
      later: 'The Clans and Aurelia have stopped fighting over Hollin, now that they both know it was you.',
    },
  ],
};
export const jobOf = (path: Path | undefined, id: string | undefined) => (path && id ? JOBS[path].find((j) => j.id === id) : undefined);

/** What you do about the war you've picked, before you go (its title's the job's `note`). */
export const UNDER = { over: 'UNDER THE BISCUIT, BY THE FOUNTAIN', text: 'Venn leaves one out every night, in case, and every morning it’s gone. You haven’t signed this one either, and it’s in capitals again, with the wrong hand.', button: 'Leave it there' };
/** Venn, with the three of them; and then with one more letter. (And what there is to settle first, on the one road: it's the city that wants rid of the licenses, and you who says so.) */
export const STAMP = {
  lines: [
    'Pell’s traced it, all the way to the end. It’s the licenses. Every one of them takes a bit of somebody’s magic, every day, and sends it to the palace in Aurelia. The infants have only got the little learner’s ones, and it’s doing it to them as well.',
    'It’s in the stamp. It’s older than the building, and it goes warm every time. When they gave it to me they said never change a word and never ask why, so I didn’t. I’ve done eleven hundred of them. I did yours.',
    'So the teachers had a meeting, and everybody voted, and they all want rid of them. Nan cried. She’s had sore hands for thirty years, and it was the license.',
    'I’ve got it here. It’ll cancel them as well, it’s got a side for that. But I’ve stamped an awful lot of things because somebody told me to, and I don’t want to do this one like that. And whoever’s on the other end is going to notice. So I’m asking you. Should I?',
  ],
  over: 'EVERY LICENSE IN MAGACIA',
  title: 'Cancelled',
  text: 'Everybody’s magic goes back to being their own. Whoever’s been living on it in Aurelia gets nothing from today, and will want to know who did it.',
  button: 'Cancel them',
};
export const PICKING: Record<Path, { lines: string[]; ask: string; note: string }> = {
  overthrow: {
    lines: [
      'Look, everybody can still do magic! I checked! It turns out it was only ever a piece of paper.',
      'And there were three letters this morning, and they’re real! There’s one from the actual King of Drakmoor, and one from the League, and one from the chiefs. I’ve checked them all twice, and I didn’t write any of them.',
      'And nobody wants a war. They’ve each got something that needs doing, and they’ve asked for you by name, and I haven’t got a form for it.',
      'You can’t be in three places, though. Which one do you want to do first?',
    ],
    ask: 'Who do you help first?',
    note: 'Venn’s put the other two on the pile. Somebody will get to them.',
  },
  uphold: {
    lines: [
      'So you’ve got a chair now! Not the one at the end, nobody sits in that one. Yours wobbles a bit, so I’ve put some card under it.',
      'So she wasn’t going to any of them. No. I did hope. Well, there are three on the table, and they’re all horrible. But they’ve got a place written on them, and a day. Somebody could be told. Nobody can be told about hers.',
      'If you don’t pick one, it’s hers, and then it’s her in that chair, and nobody’s ever going to change anything. I’ll go back out to the corridor.',
    ],
    ask: 'Which war is next?',
    note: 'The other two go back in the drawer, and so does Speaker Rime’s.',
  },
};
export const SUMMONS: Record<Path, { lines: string[]; given: Clue }> = {
  overthrow: {
    lines: [
      'Could you sit down? There’s another letter in that old handwriting, and it’s addressed to you.',
      'It’s him. It’s who was on the other end of the licenses. We thought that when it stopped, he’d just stop too.',
      'It’s Emeric Lorne. He founded the place, and he’s still alive. He’s King Anselm of Aurelia, and Pell thinks he’s been the eight before that as well.',
      'And he’s coming here, tonight. He’s asked me to clear the square so nobody gets hurt, and he said please. I’ve put the infants in the Undercroft with Nan.',
    ],
    given: { title: 'A letter from the King', text: '“I shall be in the square at nightfall, and I’ll come alone. You have closed something I can’t do without, and I’m afraid I must ask for it back. Do have some supper first. E. Lorne.”' },
  },
  uphold: {
    lines: [
      'It’s come. The King’s sending for you, only it isn’t to the palace, it’s to a crypt. Who sends for somebody to a crypt?',
      'And Pell’s got to the end of it. It’s the licenses. They take a bit of your magic, every day, off every one of us, and it all goes to one name. You were right, it’s the same person.',
      'It’s in the stamp. It’s always gone warm, and they told me never to ask why, so I didn’t. I’ve done eleven hundred of them. I did yours. I’m so sorry.',
      'It’s Emeric Lorne. He founded the place, and he’s still alive. He’s King Anselm of Aurelia. Pell thinks he’s been the eight before that as well.',
      'You don’t have to go. You’re going to, aren’t you? Will you come back and tell me what he’s like?',
    ],
    given: { title: 'An invitation', text: '“You have done everything we’ve asked, and you’ve never once wanted to know who ‘we’ is. Come to the old crypt tonight, and I’ll show you the only seat that matters. Bring a coat, it’s damp. E. Lorne.”' },
  },
};

type KingSaid = Record<'hello' | 'pour' | 'face' | 'seal' | 'rook' | 'help' | 'fell' | 'lost' | 'won' | 'kneel', Said[]> & { rest?: Said[]; after?: Said[] };
export const LORNE: Record<Path, KingSaid> = {
  overthrow: {
    hello: [
      ['king', 'Good evening. Thank you for clearing the square. I laid some of these stones myself, you know, and that one’s always been crooked.'],
      ['king', 'I’m Emeric. I’m King Anselm as well, just now. I’ve been nine kings of Aurelia. Poor Vale’s no idea. He was sent to whisper in my ear, and it’s been thirty-one years of my own advice.'],
      ['king', 'Every license gave me a little of somebody’s magic, so that I’d still be here to keep the nations busy with each other. You’ve shut that off, and I’ve got about a week. I’m frightened of it, I don’t mind saying.'],
      ['you', 'Why, though? Why did you do any of it?'],
      ['king', 'There was a reason, and it was a very good one. I’ve lost it somewhere. I grow back, you see, and a bit always gets left out. But I wrote myself a note. It says, “If you stop, they’ll start again.” It’s in my handwriting, so it must be true.'],
      ['king', 'There were two of you I might have left it to. I gave the order for you at the gate, and nobody who’s fit for this would be killed as easily as that. You came home. And now Selwyn writes to say that the other one’s locked up.'],
      ['king', 'So there’s only me, and I’ll have to take it back from the people in those houses, all in one go. I’m so sorry. I did try to think of something else.'],
      ['king', 'I’d better warn you about the blood. It’s my own magic, and I never taught it to anybody. It’s what’s in the stamp on your license. I can’t choose what comes up, though, so do be careful.'],
    ],
    pour: [['king', 'You’re very good. Give me a moment, would you?'], ['king', 'All this light is theirs. That’s every license I ever signed. I used to know all the names. One of them had something to do with bread.']],
    face: [['king', 'Oh, bother. There goes the face, and that’s the last name off the sword. I’d had that one for twenty years.'], ['king', 'This one’s mine. I was thirty-four, and I’d have quite liked to be thirty-five.']],
    seal: [['king', 'That’s enough, I think. Hold still, please, and I promise I’ll be quick about it.']],
    rook: ['Sorry! Sorry I’m late, I was counting the infants! There’s thirty-one, they’re all there!', 'I asked you who’d look after them if the Concord went, didn’t I? It turns out it’s me! Now push!'],
    help: [['nan', 'You let go of that one, love, and take your hands off my students while you’re at it.'], ['sallow', 'I kept quiet for thirty years. I think I’d like to make some noise now, please.'], ['jory', 'I said stand near my roof, didn’t I? Here it comes!']],
    fell: [['king', 'Do stay down. There’s no shame in it. I’ve beaten better, and I was sorry about them as well.']],
    lost: [['king', 'I’ve had such a lot of practice at this, you see. Please don’t get up.']],
    won: [['king', 'Oh. Well done.']],
    kneel: [
      ['king', 'It’s gone quiet. Wait. Oh, there it is. I remember why.'],
      ['king', 'They used to hunt us. We’d all promised never to use magic on a person, so everybody in my village just stood there and held hands. I broke it. I told them to stay as they were, and I’d be the other thing.'],
      ['king', 'And when I was dying, each of them gave me a little, so that I could go on doing it. I asked them. I did ask, that first time.'],
      ['king', 'It’s all coming back. Karrow. Eskerfell. You had a well, Perrin, and the bucket never hung straight.'],
      'You don’t get to say that. You don’t get to remember the bucket.',
      'They had your coats on! You’re their king! Why didn’t you just send your own soldiers?',
      ['king', 'They’d have known, you see. You can’t get an army to march for something it knows it did. They had to be as angry as the Clans were.'],
      ['king', 'They’ve all come out to look. There are some of those soldiers there too, they must have followed me. And nobody’s so much as picked up a rope.'],
      ['king', 'I never waited to see, you know. Not once. I had it in writing that they’d start again.'],
      ['king', 'And you all stood up to me! Every one of you, even poor Mr. Sallow. I did it so that none of you would ever have to, and you’d have been perfectly all right.'],
      'You took it off the infants. Some of them are five! I stood in front of a door for you, and I got hurt doing it, and they were on the wrong side of it the whole time.',
      ['king', 'Yes. It was only ever a little bit each, you see. That’s what I used to say to myself. It’s a dreadful thing to be able to say.'],
      'He only looks about thirty. I really thought I’d feel better than this.',
      ['king', 'You’d better have the sword. We gave one to every king there was, to keep them busy, and I kept the best one for myself. It’s got nine names on it, and none of them’s mine.'],
      ['king', 'There’s a scroll round the handle. That’s the blood one, how I wrote it out at the very beginning, when it only took from whoever was casting it. I ought to have left it like that.'],
      ['king', 'There’s still some magic left in me. You can take it now, and that’ll be that. Or you can leave it to run out by itself, which I’d think would be about a winter. It’s up to you.'],
    ],
  },
  // (In the crypt; and then in his head: see mind.ts. What's fought is what's left of him when the rest has gone.)
  uphold: {
    hello: [
      ['king', 'You came, and you’ve brought a coat! Good. Do mind the step. I had it put in, and I still trip on it.'],
      ['king', 'That big tomb’s mine. I’m King Anselm at the moment. I’ve been nine kings of Aurelia, and you do have to pretend to die in between. Poor Vale’s no idea. It’s been thirty-one years of him whispering my own advice in my ear.'],
      ['king', 'Every license takes a little magic from whoever holds it, and it all comes to the seat. I’d like somebody else to have it now. I gave the order for you at the gate, and nobody who’s fit for this would be killed as easily as that. You came home. The other one frightens me, to be honest.'],
      ['king', 'And somebody’s been leaving notes for your friend. No, I didn’t mind. I used to leave notes, at the start.'],
      ['you', 'Why, though? Why did you do any of it?'],
      ['king', 'There was a reason. It was a very good one. I’ve lost it somewhere, that’s the trouble. You’d have to come and look.'],
    ],
    pour: [['husk', 'All accounts to be collected. Everybody’s. It doesn’t matter whose.'], ['emeric', 'It’s calling in the licenses! That light’s all people! And do mind the blood, it never knows what’s going to come up!']],
    face: [['husk', 'There is no face on file.'], ['emeric', 'That’s all nine of them off, and there’s nobody under there. I did wonder.']],
    seal: [['husk', 'This account is closed. All accounts are closed.']],
    rook: [
      ['emeric', 'No. That’s enough. You let go of them.'],
      ['emeric', 'I’ve been frightened of you for three hundred years, and you’re only me with nobody to look after.'],
      'He’s got his hands up! He’s actually helping! Come on, push!',
    ],
    help: [['arbiter', 'On three, please. I’ve never done this without a form.']],
    fell: [['emeric', 'Up you get, please! It isn’t real in here. It only hurts!']],
    lost: [['emeric', 'No, no, you nearly had it! Get up, quickly, before it notices!']],
    won: [['emeric', 'Oh. Listen to that. It’s gone quiet.']],
    kneel: [
      ['king', 'It’s all come back. Goodness, that’s a lot of people. Karrow. Eskerfell. You had a well, Perrin, and the bucket never hung straight. Hollin was the last, and everybody got out of that one.'],
      ['king', 'I know why it can be you, now. You can make a hard decision. There was Hollin, and that page at the Sundering, and then the war you picked.'],
      ['king', 'But anybody can make a hard decision. I got very good at it. You left a note, every time. I stopped doing that, and I never noticed the day I stopped.'],
      'What does he mean, Hollin? What note?',
      ['you', 'It was me at Hollin. In the coat.'],
      'No, it wasn’t. I was right there, I’d have... I’d have known.',
      'I shouted at you! I carried Hanne’s boys up that hill, and I came back down, and I shouted at you, and it was you!',
      ['you', 'I know. I put a note under your door before I went.'],
      'That... That note was you? And the one under the biscuit? They looked like a spider had written them!',
      ['you', 'I did them with the wrong hand. You’re good at handwriting.'],
      'I might have been asleep! I might have been out! You could have been wrong!',
      ['you', 'I know.'],
      'And the Sundering? You looked right at me and said I’d made it up. And then the one you picked. People died in those.',
      ['you', 'Sixty-one at the Sundering, and {toll} at the one I picked. Nobody knew who gave the orders, and there was no getting near him unless he sent for me. I couldn’t tell you.'],
      ['you', 'And it was my war or somebody else’s. Speaker Rime’s was four villages in one night. Eskerfell was hers as well. She didn’t just tell everybody about it, Perrin. She chose it.'],
      'But she gave me my name.',
      ['arbiter', 'I carried the order for that one. I put it in the tray marked “done”. I’d like to sit down, if nobody minds.'],
      'You had reasons, all of you. I’ve just been round his, and they were really good ones. It’s still what you did.',
      ['king', 'Yes. It is. Thank you for saying it.'],
    ],
    rest: [
      ['king', 'There are three of you. I only ever had me, and I thought that was the kind way to do it. I expect that’s where it went wrong.'],
      ['king', 'It goes to whoever sits down next, and so does the crown. It’s all in the founding charter. I’ve brought it with me, and a pen.'],
      ['king', 'And do have the sword. We gave one to every king there was, to keep them busy, and I kept the best one for myself. It’s got nine names on it, and none of them’s mine.'],
      ['king', 'There’s a scroll round the handle. That’s the blood one, how I wrote it out at the very beginning, when it only took from whoever was casting it. I ought to have left it like that.'],
      ['king', 'I don’t think I’ve got to do it any more, have I? I’d like to go now, if nobody needs me. I’m not frightened at all. How funny.'],
    ],
    after: [
      'He’s gone. He only looked about thirty.',
      'Right. So now it’s you and me and that chair. Tell me what you’re going to do with it. And don’t make it sound nice.',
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
    means: 'He stops, here and now, and everyone gets back what he took from them.',
    said: [['king', 'Thank you. Do be quick, please. I’m not as brave as I look.'], 'It’s going back! Look, it’s going in at all the windows!', ['nan', 'Well, I never. My hands have stopped aching.']],
    told: { title: 'The lights in the windows', text: 'You took it out of Emeric Lorne, all three hundred years of it, and it went home. Every window in Magacia lit up at once. He’d gone by the time the last one did.' },
  },
  spare: {
    label: 'Let him have his winter',
    means: 'He’ll live it out as an ordinary man, and answer for all of it.',
    said: [['king', 'Are you sure? I don’t know how to be an ordinary one. What do people have for breakfast?'], ['nan', 'Porridge. Come on, love, up you get. You can make a start on the carrots.'], 'I’m still really angry with him. I’m going to be angry with him every day till spring.'],
    told: { title: 'A winter', text: 'You left Emeric Lorne what he had in him, and took away everything else. He’s got a room over the Undercroft, a very old name, and a great many people coming to ask him questions.' },
  },
  sit: {
    label: 'Keep it as it is',
    means: 'You’ll live as long as the licenses do, wear the crown, and choose the wars. You’ve seen what it does to a person. Perrin will never forgive you.',
    said: [['arbiter', 'Oh, don’t. Please don’t. You saw what was in there.'], 'No. No, get up! We’ve only just got him out of it! You can’t just...', 'I’ll stop you. I don’t care how long it takes, I’m going to... Sorry, this is really strange. I was about to say your name.'],
    told: { title: 'The seat', text: 'Emeric Lorne finally got to stop, and you sat down where he’d been. You can feel every license in Magacia, like a hand in yours. Perrin walked home furious, and by the time they got there they couldn’t remember who with.' },
  },
  open: {
    label: 'Change it, out in the open',
    means: 'You take the crown, Perrin runs the Concord, and every nation gets a chair at the table. No more secrets, and no more taking.',
    said: [
      ['you', 'I’ll take the crown, and I’d like you to run the Concord. It’s too much for one person. That’s all that went wrong with him, he tried to do it by himself.'],
      ['you', 'Everybody gets a chair, and anybody who starts a war has all the rest of us to answer to.'],
      'Then you tell everyone what you did first. Hollin, and calling me a liar, and the one you picked. You, out loud.',
      'And the license stops taking things off people. And if you ever start sounding like him, I get to throw you out.',
      ['you', 'That’s why I’m asking you.'],
      'I haven’t forgiven you. I want you to know that. Give me the pen.',
      ['arbiter', 'I’ll witness it. I’d like to have signed one good one.'],
    ],
    told: { title: 'The new charter', text: 'Emeric Lorne finally got to stop. You crossed out the line in his charter that takes and the line that hides, and wrote the rest again, with Perrin checking your spelling. Every mage in Magacia sat down for a moment, and felt a good deal better.' },
  },
};
/** Everyone's magic is their own again, and nobody's selling wars. */
export const free = (e: Ending | undefined) => !!e && e !== 'sit';

/** What became of everyone, a page at a time. */
export function epilogue(ending: Ending, path: Path, pick?: string): Clue[] {
  const job = jobOf(path, pick);
  const advisers = 'Vale and Rime are both in prison. Vale’s written to complain about the paper. Rime’s allowed visitors from the Clans, and there haven’t been any.';
  const kraneLoom = 'Ilse Krane shows people round the crypt, and tells every one of them what she did. Loom still does the League’s books, with somebody sitting next to him.';
  if (ending === 'sit')
    return [
      { title: 'Emeric Lorne', text: 'He’s in the tomb he’d already paid for. He went thinking it was all over, and nobody’s liked to tell him.' },
      { title: 'Perrin Rook', text: 'They turn up at every war, on the other side, and they’re furious with you. They’ve written why on the back of their hand, because otherwise it goes. It says “THEY TOLD ME WHY AND THEN THEY SAT DOWN”.' },
      { title: 'Guildmaster Venn', text: 'Venn has forgotten your name and is mortified about it. It says “LIKES THE BISCUITS” at the top of all your forms.' },
      { title: 'Arbiter Selwyn', text: 'She’s looked you up in the files twice, and the front page is blank both times. She finds it most irregular. She does as you say, though. She isn’t sure why.' },
      { title: 'Speaker Rime', text: 'She’s doing very well. She’s sent in another plan, and it’s beautifully laid out. You’ll be sending for her, one of these days.' },
      { title: 'The nations', text: `There are fewer wars now, and you choose them with great care. They’re still on a form, and the form still has a number on it. ${path === 'uphold' && job ? 'You’ve kept the first one you ever ticked.' : ''}`.trim() },
      { title: 'You', text: 'You don’t get tired any more. In the spring, somebody comes to paint the new King of Aurelia, and says they’re sure they know your face from somewhere.' },
    ];
  const pages: Clue[] = [
    {
      title: 'Emeric Lorne',
      text:
        ending === 'finish'
          ? 'He’s buried in the crypt, in the tomb he’d already paid for. Lots of people went, some of them to make sure. It’s the only one of his funerals he’s ever turned up to.'
          : ending === 'spare'
            ? 'He lived till April. He peeled carrots in the Undercroft, badly, and if anybody asked what he’d done, he told them all of it. In February he caught a cold, his first in three hundred years, and he was delighted with it.'
            : 'He’s in the tomb he’d already paid for, with his own name on it this time. It says he was thirty-four. Perrin’s still angry with him, and goes up there on Sundays to tell him so, and generally stays for lunch.',
    },
    {
      title: 'Perrin Rook',
      text:
        path === 'uphold'
          ? 'They run the Concord now, and there’s a letter in the desk that throws you out of it. It only wants a date. They say they haven’t forgiven you, and that they’ve left you a biscuit. In the summer they went back to Eskerfell and mended the well, and they let you carry the bucket.'
          : 'Perrin’s taken on the infants, all thirty-one of them, and gets their names wrong when they’re in a hurry. They’ll still come out on a job if somebody else can do bedtime. In the summer they went back to Eskerfell and mended the well.',
    },
    { title: 'Guildmaster Venn', text: 'Venn’s writing to every family there’s an address for, to say what really happened, and signing each one with their own name. It’ll take about six years. They stop for lunch.' },
    {
      title: 'Arbiter Selwyn',
      text:
        path === 'uphold'
          ? 'She stood up at the first open meeting and read out everything she’d done, in date order, with an index. It took until supper. She’s asked for a cell with a desk.'
          : 'She got as far as the border, and then she came back by herself. She handed in her staff, her seal, and a list of everything she’d done, in date order, with an index. She’s offered to help the court with its filing.',
    },
    { title: 'The advisers', text: path === 'overthrow' ? `${advisers} ${kraneLoom}` : 'All four of them were found out within the week, because Venn had kept copies. Krane and Loom owned up. Vale said it was all a forgery, which it was, but it was his. Perrin read Speaker Rime’s four villages out to the Clans, and nobody’s called her Speaker since.' },
    ...(path === 'uphold'
      ? [
          { title: 'Hollin', text: 'You told everyone all of it, from the palace steps: the coat, the page you said was forged, and the war you picked. You read out the names. Then you walked up to the Clans and asked them to judge you, and they said you’d build it again with your own hands. You have. Nobody there has said thank you, and you haven’t asked them to.' },
          { title: 'The crown', text: 'Emeric always named the next King of Aurelia himself. This time he wrote down your name. The coronation took four hours, and nobody had warned you about the shoes.' },
          { title: 'The nations', text: 'The Clans have the first chair at the new table, and there’s one for everybody. Drakmoor’s building a wall, because a king with a city full of mages makes them nervous. They send somebody to every meeting, though, and he’s started bringing a cake.' },
        ]
      : [{ title: 'The nations', text: 'Aurelia hasn’t got a king, so they’re trying out having a meeting instead. There’s one person from every town, and the captain who read that letter out loud at the Sundering, who keeps asking if it’ll be done by harvest. In March there was a row about a fence, and both sides came to Magacia for help. What they wanted was a fence. Nobody’s hunted anybody.' }]),
    { title: 'You', text: `${job ? `${job.later} ` : ''}Your magic’s all your own now, for the first time since you signed for that license.${path === 'uphold' ? ' You’ll get old like everybody else. You found a grey hair on Tuesday, and Perrin laughed for about a minute.' : ' It turns out there was a good deal more of it than you’d thought.'}` },
  ];
  return pages;
}

/** Perrin, back at the fountain. (On the one ending they aren't.) */
export const PERRIN_AFTER: Record<Ending, string[]> = {
  finish: ['It’s so quiet, isn’t it? I keep waiting for somebody to come and tell us off.', 'I had thirty-one infants in here this morning, on the edge, with their feet in it. We only lost one shoe.', 'If you’re going out on a job, shout, and I’ll see if Wren can do bedtime.'],
  spare: ['He’s in there now, doing carrots. He asked me how I was. I said I was fine, and then I had to go and stand outside for a bit.', 'I think you did the right thing. I didn’t want you to. I still think so, though.', 'If you’re going out on a job, shout, and I’ll see if Wren can do bedtime.'],
  sit: [],
  open: ['I’ve got an office now. There’s a big chair in it, and I’m not sitting in it. I’m using it for coats.', 'I’m still cross with you. I think I’m going to be for years, so don’t wait for it. Drakmoor’s coming at four, though, so could you wear the crown?', 'I read the letter in the desk every morning. I haven’t put a date on it. If you’re going out on a job, shout.'],
};
/** Venn, the rest of the time. */
export const VENN_AFTER_ALL: Record<'free' | 'sit', string[]> = {
  free: ['I’ve just written “yours sincerely, Venn”, and it’s me! I’m Venn!', 'These are all real, you know. Real people, wanting real things. This one’s about a goose.', 'I took the whole hour for lunch. I didn’t know what to do with the second half, so I had another lunch.'],
  sit: ['Hello! I’m so sorry, I know we’ve met. It’s on the tip of my tongue.', 'You’re the one who likes the biscuits. I’ve got it written down here. It doesn’t say who you are.', 'That’s funny, I’ve put a name on this form and it’s come off again.'],
};
