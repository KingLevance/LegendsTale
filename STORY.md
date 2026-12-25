# LegendsTale: the story

All five acts are built. This is the story as it is in the game.

## How it's paced
One turn of the story to a fight, time to feel it before the next, and something quiet between any two big battles. What can be found, seen or done isn't told. In order (the words of the newer ones are in `src/engine/records.ts`):

| # | Where | What it's for |
|---|---|---|
| 1 | The exam | You, Perrin and Venn |
| 2–7 | Border Skirmish, Marsh Road Bones, The Dune Line, Crypt of the Hollow King, Frostmark Pass, The Frozen Barrow (any order) | One clue each |
| 8 | **Siege of Drakmoor Gate**, day one | Both armies have the same letter; the Concord's guards want it back |
| – | *The fountain* | You match the handwriting: it's Venn's |
| 9 | **The Record House** (sneaking, with Perrin) | The four advisers; the Concord's file on you; Eskerfell, and the Sundering to come |
| 10 | **The Evening Bell**, day two | Both armies turn on you; Arbiter Selwyn, and why the Concord does it |
| – | *The fountain* | The choice |

| Overthrow | What it's for | Uphold | What it's for |
|---|---|---|---|
| **The Night at Hollin** | Keep the houses standing | **An Errand at Hollin** | Light them |
| **The Sundering** | Stop the war; fight Perrin | **The Sundering** | Start it again; fight Perrin |
| *Venn's room* | The King's handwriting | *Venn's room* | The King's handwriting |
| **Burning the Records** (carrying boxes, with Venn) | He's in charge of it, and he's chosen two people | *The tower* | He's chosen two people, and one of them has a plan |
| *Venn's room* | It was Rime | **After Speaker Rime** (following her) | It was Rime |
| One of three jobs, with Perrin | What canceling the licenses does | One of three wars | What it costs you |
| **The Kings' Hill** (with Perrin) | Nine tombs, one man: he's Emeric Lorne | **The Kings' Hill** (alone) | The same |
| **The King in the Square** | The end | **The Empty Tomb** | The end |

A save from before any of the newer ones is moved on past whatever it had already been told (`catchUp` in `src/engine/saveFormat.ts`; every old step of both roads is played on to the end in `src/world/__tests__/oldsaves.test.ts`).

## The world
- **Magacia**: the city where every mage of note lives. It runs on a tithe: a share of every contract a mage takes.
- **The Concord** (the name means "peace"): Magacia's governing body. It licenses mages and posts the nations' requests for help. No license, no contracts.
- **Lantern House** (words in `src/engine/lodge.ts`, the place in `src/world/lodge.ts`): where every mage for hire lives, kept by Mrs. Tansy. It's one ordinary building from the street, and forty floors and eleven hundred rooms inside, because the city only gave them room for one. You've a room with a desk in it, and Perrin's is next door. Somebody new is sent there first, and Perrin comes out to say hello. Straight across from the way in is **Venn's room**, a good deal bigger than yours: two floors of books, a bed with curtains, the lunch cupboard, and the desk where the letters are forged, with the wet ones hung on a string. Venn could have had rooms in the castle, but this is handier for the Guild Board, and says so the first time you're in there and look surprised.
- **The nations** (Aurelia, Drakmoor, the Verdane League, the Frostmark Clans) fight each other and hire mages to do it. Each has one strong trait, and what it did with the weapon Emeric gave it shows that trait (see "The other three weapons"):

  | Nation | Motto | Run by | What it's like |
  | --- | --- | --- | --- |
  | **Aurelia** | By sun and shield | A king | **Proud.** It believes its own story, and is sure it's always the innocent side. It was Karrow once, and doesn't know. Knights. |
  | **Drakmoor** | Iron remembers | A king | **Never lets go.** Tough and disciplined, and it never forgets a grudge. A great iron gate, and people who go hungry. Black knights and orc champions. |
  | **The Verdane League** | Many roots, one tree | A council | **Clever, and trusts nobody.** Trading towns: everything's a deal. Food and money. Rogues and rangers. |
  | **The Frostmark Clans** | Winter keeps its own | Their chiefs, with a Speaker | **Loyal and stubborn.** Mountain people. They look after each other, and bury their dead by name. Barbarians. Perrin's people. |

## The secret
For about 300 years, since Magacia was founded, the Concord has started the wars it profits from.

The motive: mages were once hunted. The founders kept the nations at each other's throats so they would never unite against magic. It began as survival and became a business.

How it's done (an army doesn't take orders from a guild that rents out mages, so nobody asks it to):
- **The advisers.** Long ago the Concord sent four of its own to the four courts, and they've worked their way up since: **Chancellor Vale** (Aurelia), **Counselor Krane** (Drakmoor), **Treasurer Loom** (the Verdane League) and **Speaker Rime** (Frostmark). Everyone trusts them, and nobody at home knows who they write to. The Concord's file on them is headed "Our secret agents".
- **The forged letters.** Venn writes each side a letter from its own king or chiefs, or one it seems to have caught from the enemy. The adviser is the one who says it's genuine, and what ought to be done about it.
- **The cause.** Where a war needs a reason, the Concord makes one: a village burned in somebody else's coats. **Eskerfell**, Perrin's village in Frostmark, was one of these. Perrin finds that out in act 3, at the Record House, from the contract for the Sundering, which says the same was done there.
- **The thirty-one.** The little kids who live at Magacia's school. They're not from Eskerfell: Perrin is the only one who lived from there. They're from other places the wars burned, and the school took them in the way it took Perrin in, so Perrin looks after them and reads to them at bedtime. Perrin says so after Frostmark Pass (`after`), and again when you choose.

Clues from the first day:
- Every payout shows a Concord tithe, and `hero.tithed` keeps the total for the reveal.
- You fight for a nation, then against it. Nobody ever seems to win.
- You are always hired by the outnumbered side.

## The two letters
That's twice it's done. At Drakmoor Gate both armies are sent the same letter, down to the number of dead, and a second one, sealed, that isn't to be opened till the evening bell. Both armies have the same letter at the Sundering, too, but for who's blamed, and both end "March to the Sundering, and don't listen to any messengers". The proof is the contract from the Record House: it names the cause ("a Frostmark village, by night, in Aurelian coats") and the losses (four hundred) before Hollin burned.

## The rival: Perrin Rook (they/them)
A spear fighter in a worn dark coat, with storm magic: precise in a fight, and warm, awkward and a bit too talkative out of one. War (they thought) burned their village, Eskerfell, when they were nine and Magacia took them in, so they carry a reason for each side of the choice from the start.

Rook always takes the opposite path to yours:
- You overthrow the Concord: Rook defends it, and the life it gave mages.
- You uphold it: Rook sets out to destroy it, and you with it. They can come through their own portal into any contract, stronger each time.

## Acts
1. **The exam** (built). You and Rook sit for a license together. It ends with the two of you sparring.
2. **Rising** (built). Perrin turns up on six contracts: hired against you on the fronts (Border Skirmish, The Dune Line, Frostmark Pass) and with you on the raids (Marsh Road Bones, Crypt of the Hollow King, The Frozen Barrow). Each gives one clue for the notebook, in any order. (At the border it's luck: you drop your contract in the fight, Perrin picks it up, and sees it was sealed the same day as theirs.) They stand by the fountain in Magacia in between. After all six, Perrin points you to Drakmoor Gate; the handwriting on the order from the barrow is the one to be recognised there.
3. **The reveal** (built), over two days at Drakmoor Gate and the night between.
   - **Day one** (the Siege of Drakmoor Gate, once you have all six clues; `src/world/siege.ts`). Perrin fights beside you; a courier goes down with a Concord seal on the bag. There are two letters in it, copies of what each army was sent that morning, on their way to be filed, and they're the same. Concord guards come for the bag, and you run it back to camp. Both armies already have a second letter, sealed, that isn't to be opened till the next evening's bell. You've won, and nobody's turned on you yet.
   - **The handwriting.** At the fountain Perrin puts the letter next to four things that you've been given in Magacia, and it's you who sees which it is: your own license. It's **Venn's**. Venn copies out what's already been decided. Perrin knows where Venn sends the copies.
   - **The Record House** (`src/world/search.ts`), that night: a walled yard in the woods, with three doors to get to, and guards whose lanterns you keep out of. Nobody fights. Behind the first door is the list of advisers, behind the second your own file with your exact tithe in it, and behind the third the contract for The Sundering (a war that starts in nineteen days, "cause: to be arranged"), which is how Perrin finds out about Eskerfell.
   - **Day two, The Evening Bell** (`src/world/siege.ts` again). The two armies have stopped for an hour to carry off their wounded. You show the League's captain both letters, then walk across and show Drakmoor's marshal, and they're starting to believe you when the bell goes and they open the second one: kill both mages. They stand round you. Two rounds of them come at you, from both sides; then Arbiter Selwyn, who'd rather see to it herself. Beaten, she tells you why, and goes. The soldiers don't stop you leaving: nobody's told them what to do.
   - Selwyn brings her own seal down on her own soldiers. They stop obeying her after the second.
   - Nobody comes after you: Selwyn won't act without a new order, she's asked for one, and nobody's answered. (He's waiting to see what you do.)
   - Back in Magacia everything looks the same. Venn won't meet your eye, each teacher knows a bit more or a bit less than the others, and Mr. Sallow gives you a scroll and his rubbing of the crypt's missing panel: the founders on their knees, handing the leader of every nation a weapon, the chains on the floor behind them. The Sundering goes up on the board that morning.
   - It ends with Perrin asking what you're going to do.
4. **The choice** (built). Perrin's waiting by the fountain for an answer: bring the Concord down, or keep it. It can't be taken back. Perrin goes the other way, whichever it is, and stops turning up in the city.
   - **Venn** then has something for you: all the letters, if you're against the Concord, or an invitation up to the Concord's tower, if you're for it.
   - **The tower** (uphold only; words in `src/engine/tower.ts`, the room in `src/world/chamber.ts`). Its door is under the castle, behind the Guild Board, and it's by invitation only. Selwyn and the four advisers meet there, round a table with the nations laid out on it, and at the end is the empty chair. You're there when an order appears on it: burn Hollin tonight, in Aurelian coats, and send the mage you spared. Selwyn reads it out, and says that whoever does good work gets to meet the person it comes from. All the Concord's own business is done up there, and none of it at the board: Hollin, the order about who's next in the chair (the advisers are sent out for that one), and choosing the war. What Venn tells you is Venn's own, and nobody else is to hear it, so it's never said at the board: Venn only says to come up to Lantern House, and all of it (the copies or the invitation, the King's handwriting, the plan, the licenses, the three letters, Emeric's name) is told in Venn's room. (Venn has never been let in: the letters are handed over to Selwyn on the step, and she brings the orders down to be copied, which is how Venn knows that handwriting.) You can go back up any time before the end.
   - **Hollin**, the Frostmark village that's to be the cause of the Sundering (`src/world/cause.ts`), at night. *Overthrow*: raiders in Aurelian coats come with torches in three waves, and you keep the houses standing. *Uphold*: you're the one in the coat, with five houses to light. Everyone gets out, because Perrin goes in for them, and shouts at whoever's in the coat. They never see a face: you've a hood and a scarf on. The war's on either way.
   - **The Sundering** (`src/world/sunder.ts`): three command posts. *Overthrow*: beat the adviser at each and show the officers both sides' letters; both armies stop, and the Concord's people come for you. *Uphold*: Perrin has already shown them the letters and stopped the war, and you put the advisers back, call the proof a forgery, and start it again. Both end in a duel with Perrin between the two armies, and in the middle of it both your spells meet and it's whoever pushes harder.
   - After: no more tithe if you brought them down. If you kept them, Perrin comes back into contracts as an enemy. "The other road" on the board plays the Sundering the way you didn't choose; it changes nothing.
   - Then Venn shows you one letter that isn't in Venn's hand. It's from the King of Aurelia, in the handwriting of Magacia's founding charter.
5. **After** (built; words in `src/engine/after.ts`, the fight in `src/world/king.ts`). Both roads lead to **Emeric Lorne**, the mage who stopped the hunts 300 years ago and founded Magacia. He's the **King of Aurelia**, and has been nine of them: he names the next king each time, and it's always him. The license takes a little of every mage's magic daily, and so do the infants' learner's licenses (it's in the small print; Nan's hands ache), and it all goes to whoever has the seat, which is how he's lived so long. The crown goes with the seat.
   - **The Sword of Nine Kings.** It's what he carries on both roads. He made five weapons: one for the ruler of each nation (the Hollow King's was one; see "Why the nations got weapons"), and kept the best for himself. It has the name of every king he's been on the blade: Aldwin, Osric, Bertrand, Halden, Leofric, Edmund, Corwin, Tobias and Anselm. He's **King Anselm** just now; Emeric is the mage's own name, and it isn't on there. The names go dark one at a time over the first two parts of the fight, and by the third only Emeric's left. He gives you the sword, whichever way it ends. Its special move is The Nine Kings.
   - **Blood magic** (`src/world/blood.ts`). His own school, a ninth, which he never taught to anybody. It's what's in the stamp, and it's why there's a thumbprint on a license. He can't choose what comes up: it's a blood type, as often as people have them, and the rarer it is the worse it is for you. In the last part he rolls twice and keeps the rarer. He gives you the scroll with the sword (**Blood Draw**, `src/world/spells6.ts`): it's how he wrote it at the very beginning, when it only took from whoever was casting it, so it costs you a little of your own health and nobody else's.
   - **Why the raiders had Aurelian coats on.** They were mages from the Concord. He couldn't use his own soldiers: an army can't be got to march for something it knows it did, and they had to be as angry as the Clans were. He never told them, either. They'd have been ashamed of him. (He says so in the square on one road, and at the Eskerfell sign on the other.)
   - **The stamp.** Emeric wrote the license's wording and made the stamp when he founded the city, and the drain's in the stamp. Every Grandmaster is handed it with the same rule: never change a word, and never ask why it goes warm. Venn mentions it at the board early on, and never asked. So Venn knew something was wrong with it, but not what, or who. It's the same stamp that cancels them.
   - **Pell's feather** is the trail to him, on both roads. Scribe Pell weighs people's magic and finds everyone's a little lighter (acts one and two). You do the finding out: once you've got your first clue, Pell weighs you and gives you a feather on a string, and you hang it up on any two of the six contracts you share with Perrin. Each place gives a line on Pell's map, and the two cross in Aurelia (act three, before Drakmoor Gate). After the choice Pell has hung it in three more places, and every line goes to the King's palace; Pell's also noticed there's no record of Emeric Lorne dying (act four, before Venn's letter). What's said is in `src/engine/feather.ts`; then it's traced to the licenses.
   - **Burning the Records** (overthrow only; `src/world/embers.ts`), as soon as Venn's shown you the King's letter. Selwyn has had the Record House set on fire, so that nobody can prove anything. Venn has a cart, and isn't any good in a fight. You carry four boxes to it, one at a time, while her guards keep coming. In the last one there's an order in the King's handwriting: he wants somebody to take his place, and he's chosen two people. So he isn't only helping the Concord, he's in charge of it. (On the other road the Record House is still standing, and it's Selwyn who tells you.)
   - **The heir** (`src/engine/heir.ts`), on both roads, straight after that. Whoever gives the orders wants somebody to take his place. There are two he'd have, and it goes to whichever chooses the next war. You're one. Nobody tells you who the other is: there's a plan with no name on it (four villages, one night, four thousand dead, and it doesn't say where). The coats match Eskerfell and Hollin, and whoever wrote it knows the Frostmark children's names, so it's **Speaker Rime**, who named them. She chose Eskerfell. It's the same plan and question on both roads.
     - *Overthrow*: she's already in the cellar, and the plan can't go ahead without her. With you against him as well, Emeric has nobody to leave it to. Selwyn gets away, but first she writes the whole thing up and leaves it on the empty chair, and by morning it's gone. That's how he knows what you've done, though she still doesn't know who reads it.
     - Why you, when he'd ordered you killed: because anybody fit for the seat wouldn't be killed that easily, and you came home. He says so on both roads.
     - *Uphold*: Selwyn brings it, and doesn't know who he is or who'll win. If you don't choose, Rime's plan is used and she gets the seat. That's the reason you pick a war at all. You can't just stop her: the Concord thinks it's protecting mages, and its people don't turn on each other. Do that and you're not one of them any more, and you'd never be sent for.
     - *Uphold, after Speaker Rime* (`src/world/stalk.ts`): she's not there to be asked. Selwyn lets slip that she went off up into the hills with a lantern. If she's off to look at the four villages you'd find out which they are, so you follow her, at night, staying far enough back not to be noticed. There's no fighting. She goes to Eskerfell instead, to clean the snow out of the children's stone, and you have it out with her there. So you never do find out which villages, nobody can be warned about them, and you still have to pick.
     - Why Selwyn would sooner have yours: four fires make everybody cross for a year, and then it has to be done again. One big war between two nations is hated for a century, and saves the Concord a lot of work. It's as bad as Rime's on paper. The difference is that yours has a place and a day on it, so Perrin can be told.
     - Who knows what: Selwyn, that he wants a successor; Venn, that the orders are in the King's hand; Rime, that she's up for it; Pell, only at the end, that he's Emeric; Perrin, none of it till you say. Emeric knows about the notes: he used to leave them himself, at the start.
   - **The Kings' Hill** (`src/world/tombs.ts`), on both roads, after the job or the war, and before he sends for you. Venn has drawings of nine tombs, one for every king since Magacia was founded, and all the words on them are in one handwriting. The first is the empty one next to the Hollow King's. The other eight are up a hill above the crypt. You read them from the bottom to the top (no children; a stranger the old king chose; no funeral; one who forgot things; and Anselm, who isn't dead) and every one's empty. The statues don't like it, and nor does **the Kings' Keeper**, who's been waiting two hundred years for the King to come back and say that will do. So you work out for yourselves that the nine are one man, and that he's Emeric Lorne, and his letter only confirms it. On overthrow Perrin's with you, and goes home to sit with the kids. On uphold you go alone, and Venn covers for you.
   - **Overthrow.** The teachers vote to be rid of the licenses, and Venn, who's done stamping things because somebody said so, asks you. You cancel them, knowing whoever's at the other end will notice. Three nations write to you themselves, and none of them wants a war: you pick which to help first, with Perrin beside you. Without the licenses he's dying, so he comes to the square at nightfall to take everyone's magic back at once, the thirty-one infants' included. He's the same man as on the other road, so he can't tell you why he's doing it: he's only got a note in his own handwriting, "If you stop, they'll start again", and he trusts it. Beating him brings it all back, and then he tells you about the hunts, and that he asked his friends first, and he remembers Eskerfell by name. That's why Perrin fights him: the children were all they were ever defending, and the place they defended was living on them. They tell you so on the job you pick, and they tell him so at the end. *Finish him*, or *let him have one last winter*. No more Concord, and Aurelia tries having a meeting instead of a king (Emeric only ever left it to himself): one person from every town, and the captain who read the letter out at the Sundering.
   - **Uphold.** You're getting close to whoever gives the orders, and you can't tell Perrin.
     - Hints first, in the tower: the orders aren't signed, Selwyn's never met him, and they turn up on a chair nobody sits in. Whoever does well gets sent for.
     - Hollin is the test. You write an unsigned note at the desk in your room, and slip it under Perrin's door in Lantern House before you go, so everyone gets out. (You can't take the job till it's done.) (It's in capitals, with the wrong hand: Perrin knows handwriting.) They come and shout at you there, but you've a hood and a scarf on, and they don't know it was you until you tell them in the tomb.
     - At the Sundering, Perrin reads out the page written before the fire. You beat them, and tell the captain they forged it. Half the soldiers believe Perrin and go home: sixty-one die, not four hundred.
     - It's your war or Rime's, and yours has a place written on it. So you pick one, and leave Perrin a second unsigned note, the same way: Perrin's not been seen in days, but Mrs. Tansy says the bed's slept in. Perrin sends most of both armies home (ninety-one die, or fewer, by which war, where the form said up to three thousand). Then he sends for you.
     - **Selwyn kneels.** She's served whoever leaves the orders for twenty years, and when he says it's him she goes down on one knee and calls it the greatest honor of her life. He asks her to stand: once she's seen what the orders were for she may wish she hadn't. She does it again to say goodbye to him, and it means something else by then.
     - **Into his mind** (`src/engine/mind.ts`, `src/world/mind.ts`). Emeric can't tell you why he did it: he's lost it. The seat's joined to everybody with a license, so when he takes your hand Perrin (who followed you) and Selwyn (who came to arrest Perrin) go in too. Four memories, with one thing to do in each:
       1. *The hunts.* The mages had promised never to use magic on a person, and kept to it while their village burned. You fetch three children, and then you break the promise, because he did. It works, and nobody he saved will look at him.
       2. *The first license.* He's dying, and frightened of it, and sure it'll all start again. His friends each give him a little, and they're asked. "You stay just as you are. I'll be the other thing."
       3. *Nine crowns.* The same street three times. Growing himself back costs him something each time: names, then faces, then why he minded. He used to leave notes, and stopped. Perrin has to read him the sign at the end: Eskerfell.
       4. *The seat.* What's left of him that minds would like to stop, and the rest won't let it. One of your own memories has lost its face already.
     - **What's left of the King** is who you fight, with Perrin and Selwyn beside you: nine kings at once, then no face at all, still giving orders. Emeric himself breaks its hold at the end, and it's him who asks Selwyn to help (the first order anybody's given her in person).
     - He wakes clear for the first time in two hundred years. He knows why it can be you: anybody can make a hard decision, but you left a note every time, and he never noticed the day he stopped. He says "Hollin" in front of Perrin, so you own up. Perrin: they were good reasons, and it's still what he did. Then he lets go, and dies at thirty-four, not frightened. His mistake was doing it alone.
     - Then Perrin asks what you're going to do with the chair. (If you lose the fight, you aren't walked through it all again.)
     - *Change it, out in the open*: you wear the crown, Perrin runs the Concord and can throw you out, every nation has a chair, and the license takes nothing. You own up to all of it (Hollin, the page, the war you picked), the Clans judge you, and you build it again by hand. Perrin hasn't forgiven you. *Keep it as it is*: you're the next Emeric, and nobody remembers your name.
   - The advisers: Vale and Rime go to prison if you overthrow, and Krane and Loom own up. On the other road Venn's copies find out all four.
   - **Emeric and Karrow.** The King of Karrow led the hunts. Emeric gave him the sword, let him feed it most of his own country, then killed him, took his throne, and called what was left Aurelia. He's the Hollow King you put down in the crypt. The big empty tomb beside his is one of Emeric's own.
   - Either fight can be had again from the board afterwards. It changes nothing.
   - After peace, the old fronts on the board are war games with blunted swords.

## How people talk
It has to be easy to follow on a phone, in the middle of a fight, by somebody who hasn't played for a week. In this order:
1. **Say it plainly.** A clue says what was found, and then what it means ("Look at the date. The dead hadn't woken up yet." "So whoever wrote it knew, and sent them to die."). Never leave the player to work out the point.
2. **Say who.** A name comes with what they do until everybody knows them: "Ilse Krane, the King of Drakmoor's closest adviser". Not "they", "somebody" or "the other one" if it can be a name.
3. **Keep jokes out of the lines that carry the plot.** One before or after is fine.
4. Short, whole sentences with contractions, the way a person talks out loud. Everyday American words. No sayings, no hints for their own sake, no understatement that hides what happened, no em dashes, no lists of clipped fragments.

The notebook starts with "The story so far" (`storySoFar` in `src/engine/story.ts`): change it whenever the plot changes.

- **Venn**: harried, kindly, always behind schedule and thinking about lunch. The kindness is real, which is why it matters when they change the subject.
- **Perrin**: friendly, nervous, chatty, honest to a fault. Notices things and can't leave them alone. Gets quieter when it's about home.

- **Selwyn**: courteous, tidy, treats all of it as paperwork that's got a bit behind. Never raises her voice. Believes it, too.

## Changing shape (built)
**Shaper Bim** at the Changing Room (`src/engine/forms.ts`) used to be a tailor, until everybody kept asking for a coat that made them braver. A mage's magic runs all through them, so a different shape changes that too: a knight's shape is hard to knock over, a skeleton's has a lot of magic and falls down easily. It's why what you look like decides your numbers. The rules, which the rest of the story has to keep to:
- It's still you in there, and you can put it down whenever you like.
- A held shape hums, and any trained mage can feel it from across a table. So it's no good for passing as somebody else in front of mages, and that's why the Concord uses real coats.
- Nobody can hold one for long: four years is the most Bim's heard of. "You'd need a whole city's worth of magic to go any longer than that." That's Emeric: nine kings, nine faces, three hundred years, on every license in the city. Bim says so as a joke, long before anybody knows.
- The King of Aurelia won't see Bim, and has somebody at the door to say so. (He'd feel the hum.) Once it's all come out, Bim works out why.

## The eight schools (built)
Teachers, one to a hall on the plaza: fire, the Kiln, Odile Marrow (has set fire to most things); frost, the Stillwater Rooms, Ivo Thaw (patient, his tea's always frozen); storm, the Lightning House, Jory Flint (struck eleven times, feels great); earth, the Undercroft, Nan Haddow (soup); wind, the Weathercock, Wren Tolliver (has lost the lesson plan); shadow, the Long Dark, Mr. Sallow (gentle, lonely, biscuits); light, the Morning Room, Amity Bell (a lot before breakfast); arcane, the Gilded Grimoire, Scribe Pell (it's on the floor somewhere). The Concord pays their wages, which will matter when it comes to choosing.

## The weapons nobody sells (built)
Ten quests, one to a teacher and a second each for Ivo and Nan (`src/engine/quests.ts`), each ending with a weapon that's "storied": it hits harder because you know where it came from. All of them are about somebody who's been waiting, or hanging on to something, for too long.
- **Wren, The Lesson Plan** (Gale Fans): find the pages that blew out of the window.
- **Odile, Second Place** (Titan Gauntlets): get them back from Grusk, who beat Odile six years ago and can't take them off.
- **Nan, Something Warm** (Stoneheart Staff): its coal's been taken by the Bramble King, who was cold.
- **Jory, The One That Missed** (Skypiercer): Captain Harrow has held the ridge for sixty years, because nobody sent word that the war was over.
- **Amity, Nobody in the Glass** (Dawnglass Mirror): Count Vesper has taken every mirror in the city and isn't in any of them.
- **Mr. Sallow, With the Compliments of the City** (Demon Sword, and the Hellkin form): see below.
- **Ivo, Keep the Tea Warm** (Archmage's Staff): the last archmage, Hesper Vane, went up to the barrow forty years ago and told Ivo to keep the tea warm. That's why it's always frozen.
- **Ivo again, They Said No** (Winterkeep; once Ivo's first is done): there's a second door behind the Warden, which Hesper had left on guard. Three hundred years ago the Clans were sent an axe that wins any fight, asked what it eats, and said no. Chief Hild sat down in front of it so nobody could ever pick it up, and all three hundred and twelve of the clan went in with her. She gives it to you because you don't ask what it does. (Orla says how it was made. Nobody says who sent it.)
- **Nan again, Bread for Drakmoor** (Holdfast; once Nan's first is done): Nan's sister Bess cooks for Drakmoor's gatekeepers, and this month the bread cart came back full, because the great gate won't open. Orla says the weight on its chain is a flail that a king of Drakmoor was given three hundred years ago; it got too heavy to lift, so they hung it on the gate and forgot it. Pell finds that it's killed a gatekeeper a year ever since. The last one, Dunstan, worked that out, and has held on for nineteen years so it can't have anybody else. You make him let go. (Again, nobody says who sent it.)
- **Pell, Two Hundred Years Overdue** (Abyssal Grimoire): Mortimer has been about to finish the chapter for two centuries.

**Why the nations got weapons.** All four nations were hunting mages, together, and Emeric couldn't fight four armies. So he went to each of their rulers and gave in: you've won, here's a gift, a weapon that wins any fight. (Say "rulers" or "leaders", never "kings": Karrow, now Aurelia, and Drakmoor have a king, but the Verdane League and the Frostmark Clans don't. And "weapons", not "swords": Karrow's was a sword.) They took it because it looked like a surrender, and because they'd wanted magic of their own all along. He told each one that nobody else had one, so each thought they could beat the other three, and the hunt stopped within a week. The weapons want feeding with people's lives, so whoever had one couldn't stop. The other mages helped make them, thinking they were buying peace; he never told them about the feeding, which was his first lie to his own people. The order: the hunts, the weapons, Karrow eaten, Emeric kills its king and takes the throne, the first license, Magacia. It's said in his memories (uphold), when he gives you his sword (overthrow), on Mr. Sallow's copy of the carving, and by Pell and Orla in the black sword quest.

**The other three weapons.** One's still to make, the Verdane League's: nobody in the game says anything about it yet, so what's here is only the plan.

| Given to | Weapon | What it is | Where it is now |
| --- | --- | --- | --- |
| The King of Karrow (now Aurelia) | Karrowmaw, the Demon Sword (`demonblade`) | A sword that ate a country | Built: the black sword quest |
| The King of Drakmoor | Holdfast (`holdfast`) | An iron flail. The swords and helmets of everybody it beats stick to the ball, so it grows all fight; its special move drops it, as big as a house | Built: Nan's second quest. It was the weight on the chain that held Drakmoor's gate shut |
| The Verdane League | *To come.* A throwing ring, cut from the heart of a giant tree | It goes from one enemy to the next and roots them together; its special move grows the whole tree | The council couldn't agree who should hold it, so they cut it up, and each town has a piece. The quest is to collect them |
| The chief of the Frostmark Clans | Winterkeep (`winterkeep`) | A great axe of black ice. Whoever it fells stays standing, frozen, till you shatter them all | Built: the Clans' quest. They never used it |
| Himself | The Sword of Nine Kings (`ninecrown`) | The fifth, and the best | Built: he gives it to you at the end |

What each of them has to keep to: Emeric made it, with the other mages helping; it wins any fight; it has to be fed with people's lives; and whoever took it thought theirs was the only one. They needn't be swords. Each wants a special move and a quest of its own, as the Demon Sword has.

**The crossed-out kingdom.** There have always been four nations, but one of them used to be called Karrow. Emeric Lorne gave the King of Karrow a sword that wins any fight and only wants feeding. He fed it his enemies, then his own country, and Emeric killed him for his throne. He's buried as the Hollow King of the crypt, and what was left of Karrow is Aurelia. The sword got up: Karrowmaw. Magacia crossed Karrow out of its records. It fits the last panel of the crypt's carvings (the founders handing a weapon to the leader of every nation), whichever of the two you come across first.

## The King’s Stair (built)
Something to do once it's all over, on either road (`src/engine/climb.ts` for who's there and what it pays, `src/world/climb.ts` for how it goes). Emeric had a tower in the clouds that nobody knew about. There's an echo on every step of it, of somebody he was scared of, and he went up there to practice on them. You go up alone, one step at a time, and pick something to take on with you after each. Who's there: the Pit Champion, the Captain of the Ridge, the Count, the Bramble, the Cold Warden, the Bone Scholar, the King's Keeper (and the Captain), What Ate Karrow, the Two Champions, and last of all you: he was more scared of you than of anybody. Then it's round again, and worse. They're echoes, so it doesn't matter who's already been beaten, or how.

Every step has something on it to keep, whatever happens on the next one (`src/engine/stairgifts.ts`). Most of it's small: a good breakfast, a heavier hand, a name to go by that somebody up there came up with. Every fifth is something worth climbing for. There's a forge up there where the King had things made over in gold, and four shapes nobody can teach: the Cold Warden, What Ate Karrow (with other people's crowns still following it about), the Old King at his best with nine lights at his back, and your own echo, which is you made out of the night sky. Bim walks all round you looking for the seam, and has to sit down.

Each time round is how the King told it afterwards. The first is **As It Happened**. Then it's **As He Told It Later**, and there are more of them, and they had guards, and it was dark, and they were giants, and nobody would help him. The second time round he promotes them (the Count is an Archduke, the Bramble is the Whole Forest: `grand` in climb.ts), and nobody's ever just themselves "again". By the tenth he still dreams about it. So it isn't the same ten people ten times. It's one frightened old man making it worse every time he tells it.

**The hundredth step** is you, the way he dreamed about you: black as the inside of a chimney, fire in the cracks, and all nine of his crowns broken and going round behind you. He never had a word for it. Beat that and the crowns come over to you, one at a time. It's the best shape there is and it's the one that was always yours (**What Scared the King**), and you can go by “Who Scared the King” if you like. Bim asks you to stand a bit further off. Past that there's nothing new up there, only more of it, for whoever wants it.

## Ideas kept for later
- Battlefields keep their scars.
- Grudges can turn to trust, which decides who stands with you.
- Concord hunting parties after the choice.
- Rook using your own spells and specials against you.
- Sparing or finishing Rook at the end.
