/* Inside Emeric Lorne's head (act five, uphold; world/mind.ts is where you walk through it). He can't tell you why he did
   any of it, because he's lost it. So he takes your hand, and you go and look.

     tomb      Perrin's come to stop you, and Selwyn to arrest Perrin
     hunts     three hundred years ago. The mages had all promised never to use magic on a person, and they kept to it. He
               was the first who didn't
     license   the first one: his friends gave it to him, and he'd asked. They could stay as they were; he'd be the other thing
     crowns    the same street, over and over. Each time he grows himself back there's a bit more missing
     seat      what's left of him in the middle of it all, and what won't let him go */
import type { Said } from './story';

export const MEMORIES = {
  tomb: {
    label: 'The empty tomb',
    rook: [
      'Don’t you dare sit in that! I followed you all the way here, and I had a whole speech, and now I’m out of breath!',
    ],
    arbiter: [
      ['arbiter', 'Perrin Rook, you’re under arrest. I’ve got the form. Good evening. Is that the King of Aurelia? What’s he doing in the... Oh.'],
      ['king', 'Is that Selwyn? How lovely. We’ve never met, have we?'],
      ['arbiter', 'Twenty years I’ve taken my orders off an empty chair, sir. I did always wonder who dusted it.'],
      ['king', 'You’d better all come. It’s joined to everybody who’s ever had a license, so there’s plenty of room. Would you take my hand?'],
    ],
    hint: 'Take his hand.',
  },
  hunts: {
    label: 'Three hundred years ago',
    hello: [
      ['king', 'This is Karrow, before there was any Concord. We lived in villages, and mended things for people.'],
      'They’re burning it. That’s just what it was like. That’s exactly what Eskerfell was like.',
      ['king', 'That’s me, there, with all the hair. There were three children still out by the houses. I went and got them. You’d better do it, I think, or it won’t go on.'],
    ],
    hint: 'Find the three children.',
    back: 'Take them back to Emeric.',
    children: ['Is it finished? I’ve been counting, but I only know up to twenty.', 'I could have stopped them. I’m not allowed, though. We promised.', 'I’ve lost a shoe. Don’t tell Mum.'],
    beg: [
      ['emeric', 'There are twenty of you! Any one of you could stop this!'],
      ['friend', 'We promised, Emeric. We don’t ever use it on a person. If we start, then they were right about us.'],
      ['emeric', 'They’re going to kill you!'],
      ['friend', 'Yes, love. Come and hold my hand.'],
      ['king', 'They’d have stood there and let it happen, every one of them. They were the best people I ever knew. So I broke the promise. You’ll have to do it, I’m afraid.'],
    ],
    strike: 'Break the promise. Attack!',
    after: [
      ['friend', 'Oh, Emeric. What have you done?'],
      ['king', 'It worked, you see. That was the awful part. I’d saved all of them, and not one of them would look at me.'],
      'I’d have done it. I think I’d have done it as well.',
    ],
  },
  license: {
    label: 'The first license',
    hello: [
      ['king', 'I went and killed the King of Karrow after that, and sat in his chair so there’d never be another one. And then I came home to die. I’d got a hole in me.'],
      ['emeric', 'It’ll all start again, the minute I’m gone. Somebody will come up that road, and you’ll all just hold hands.'],
      ['emeric', 'And I don’t want to die. I might as well say so. I’m really frightened of it.'],
    ],
    hint: 'Go round and see what they say.',
    friends: ['Have a bit of my magic, then. I only use it for the bread.', 'Take some every year, if it helps. I shan’t miss it.', 'Will it hurt? Oh! No, it’s rather warm, isn’t it?', 'You look after us, and we’ll look after you. Write it down, so that it’s fair.'],
    after: [
      ['arbiter', 'That’s the first form. That’s Form One! It’s got a thumbprint on it, and a bit of jam.'],
      ['king', 'That isn’t jam. It’s blood magic, a license. I never taught it to anybody else. I didn’t like it much.'],
      ['emeric', 'You stay just as you are, then, all of you. I’ll be the other thing. I’ll do it so that none of you ever has to.'],
      'He asked them. They all said yes.',
      ['king', 'I did ask, didn’t I? I wonder when I stopped.'],
    ],
  },
  crowns: {
    labels: ['The first crown', 'The fourth crown', 'The ninth crown'],
    hint: 'Walk down to the end of the street.',
    folk: [
      ['Evening, Emeric! Your boots want mending!', 'You look better, Emeric. You’ve got your color back.', 'Emeric! We’ve named the baby after you. Sorry about that.'],
      ['Good evening, Your Majesty.', 'Mind your backs, it’s the King.'],
      [],
    ],
    hello: [
      [['king', 'This was the first time I came back. I used to walk down here of an evening. I knew everybody.']],
      [['king', 'The same street. It goes a bit each time, when you have to grow a head back. It was the names that went first.']],
      [['king', 'I can’t make any of them out. Can you?'], ['you', 'They haven’t got any faces.']],
    ],
    end: [
      [
        ['king', 'There was going to be a fire in the hills that night. I’d ordered it. It was to stop a bigger one. So I put a note under the door, and they all got out.'],
        'You left notes? You did?',
        ['king', 'Every time, at the start.'],
      ],
      [
        ['king', 'There ought to be a note here. I was very busy that week. I meant to do one the next time.'],
        ['arbiter', 'There wasn’t a next time, sir. I’ve done the filing.'],
      ],
      [
        ['king', 'There’s a sign, look, and I can’t read it. Was it somewhere important?'],
        'It’s Eskerfell. It’s called Eskerfell. I was nine. We had a well with a wonky bucket, and you don’t even know what it says on the sign.',
        ['king', 'No. I’m so sorry. I don’t even remember minding.'],
        'They had your coats on. Your own country’s coats! Why didn’t you just send your own soldiers?',
        ['king', 'They can’t march off angry about something they know they did. And they’d have been ashamed of me. I think that’s why I never told them. So I must have minded, once.'],
      ],
    ],
  },
  seat: {
    label: 'The seat',
    hello: [
      ['emeric', 'Oh, hello! Are you real? I’ve been in here ever such a long time.'],
      ['emeric', 'I’m the bit that used to mind about things. There isn’t much of me. I’d like to stop now, and I’ve said so, but it won’t let me.'],
      ['you', 'What’s that, over there?'],
    ],
    hint: 'Go and see who’s by the barrel.',
    venn: [
      ['you', 'That’s the plaza. That’s the morning I got my license, and that’s Venn with the biscuits. Why hasn’t Venn got a face?'],
      ['emeric', 'It’s started on you, I’m afraid. It doesn’t wait till you’ve sat down.'],
      'So that’s what you’d be signing for. You’d be in here, and there’d be something out there with your hat on.',
    ],
    husk: [
      ['husk', 'Send it to both of them. Don’t sign it. Expected losses, four hundred.'],
      ['emeric', 'That’s the bit that went hard, so nobody else would have to. It’s forgotten there was ever anybody else. Would you mind stopping it for me? I can’t. I’m only the nice half.'],
      ['arbiter', 'Is that an order, sir?'],
      ['emeric', 'I suppose it is, yes.'],
      ['arbiter', 'Do you know, that’s the first one anybody’s ever given me in person. Stand back, please.'],
    ],
    /** Back again, having seen all that. */
    skip: [['husk', 'Send it to both of them. Don’t sign it. Expected losses, four hundred.']],
  },
} satisfies Record<string, Record<string, string | string[] | string[][] | Said[] | Said[][]>>;
