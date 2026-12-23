# LegendsTale: the story

The agreed plan. Built so far: acts 1 to 4 (the License exam, Rising, the reveal, the choice). Act 5 is a plan, and not to be built until it's agreed.

## The world
- **Magacia**: the city where every mage of note lives. It runs on a tithe: a share of every contract a mage takes.
- **The Concord** (the name means "peace"): Magacia's governing body. It licenses mages and posts the nations' requests for help. No license, no contracts.
- **The nations** (Aurelia, Drakmoor, the Verdane League, the Frostmark Clans) fight each other and hire mages to do it.

## The secret
For about 300 years, since Magacia was founded, the Concord has started the wars it profits from.

The motive: mages were once hunted. The founders kept the nations at each other's throats so they would never unite against magic. It began as survival and became a business.

How it's done (an army doesn't take orders from a guild that rents out mages, so nobody asks it to):
- **The advisers.** Long ago the Concord sent four of its own to the four courts, and they've worked their way up since: **Chancellor Vale** (Aurelia), **Quartermaster Krane** (Drakmoor), **Factor Loom** (the Verdane League) and **Speaker Rime** (Frostmark). Everyone trusts them, and nobody at home knows who they write to. The Concord's file on them is headed "Long postings".
- **The forged letters.** Venn writes each side a letter from its own king or chiefs, or one it seems to have caught from the enemy. The adviser is the one who says it's genuine, and what ought to be done about it.
- **The cause.** Where a war needs a reason, the Concord makes one: a village burned in somebody else's coats. **Eskerfell**, Perrin's village in Frostmark, was one of these. Perrin finds that out in act 3, from the words "as at Eskerfell".

Clues from the first day:
- Every payout shows a Concord tithe, and `hero.tithed` keeps the total for the reveal.
- You fight for a nation, then against it. Nobody ever seems to win.
- You are always hired by the outnumbered side.

## The rival: Perrin Rook (they/them)
A spear fighter in a worn dark coat, with storm magic: precise in a fight, and warm, awkward and a bit too talkative out of one. War (they thought) burned their village, Eskerfell, when they were nine and Magacia took them in, so they carry a reason for each side of the choice from the start.

Rook always takes the opposite path to yours:
- You overthrow the Concord: Rook defends it, and the life it gave mages.
- You uphold it: Rook sets out to destroy it, and you with it. They can come through their own portal into any contract, stronger each time.

## Acts
1. **The exam** (built). You and Rook sit for a license together. It ends with the two of you sparring.
2. **Rising** (built). Perrin turns up on six contracts: hired against you on the fronts (Border Skirmish, The Dune Line, Frostmark Pass) and with you on the raids (Marsh Road Bones, Crypt of the Hollow King, The Frozen Barrow). Each gives one clue for the notebook, in any order. They stand by the fountain in Magacia in between. After all six, Perrin points you to Drakmoor Gate; the handwriting on the order from the barrow is the one to be recognised there.
3. **The reveal** (built), at the Siege of Drakmoor Gate, once you have all six clues. Perrin fights beside you; a courier goes down with a Concord seal on the bag. In it: the same order to both armies in one hand, the contract for The Sundering (a war that starts in nineteen days, "cause: to be arranged"), and your own account with your exact tithe on it and "close both accounts at the gate". You look up and both armies have stopped fighting and are standing round you. Two rounds of them come at you, from both sides; then Arbiter Selwyn, who'd rather see to it herself. Beaten, she tells you why, and goes. The soldiers don't stop you leaving: nobody's told them what to do.
   - The handwriting is **Venn's**: the license, the barrow letter, all of it. Venn copies out what's already been decided.
   - Selwyn brings her own seal down on her own soldiers. They stop obeying her after the second.
   - Back in Magacia everything looks the same. Venn won't meet your eye, each teacher knows a bit more or a bit less than the others, and Mr. Sallow gives you a scroll and his rubbing of the crypt's missing panel: the founders handing every king a sword, the chains on the floor behind them. The Sundering goes up on the board that morning.
   - It ends with Perrin asking what you're going to do.
4. **The choice** (built). Perrin's waiting by the fountain for an answer: bring the Concord down, or keep it. It can't be taken back. Perrin goes the other way, whichever it is, and stops turning up in the city.
   - **Venn** then has something for you: all the letters, if you're against the Concord, or an Aurelian coat, if you're for it.
   - **Hollin**, the Frostmark village that's to be the cause of the Sundering (`src/world/cause.ts`), at night. *Overthrow*: raiders in Aurelian coats come with torches in three waves, and you keep the houses standing. *Uphold*: you're the one in the coat, with five houses to light. Everyone gets out, because Perrin goes in for them. The war's on either way.
   - **The Sundering** (`src/world/sunder.ts`): three command posts. *Overthrow*: beat the adviser at each and show the officers both sides' letters; both armies stop, and the Concord's people come for you. *Uphold*: Perrin has already shown them the letters and stopped the war, and you put the advisers back and start it again. Both end in a duel with Perrin between the two armies, and in the middle of it both your spells meet and it's whoever pushes harder.
   - After: no more tithe if you brought them down. If you kept them, Perrin comes back into contracts as an enemy. "The other road" on the board plays the Sundering the way you didn't choose; it changes nothing.
   - Then Venn shows you one letter that isn't in Venn's hand. It's from the King of Aurelia, in the handwriting of Magacia's founding charter.
5. **After** (planned, not agreed in detail). Overthrow: the nations hire you directly and the world starts to heal. Uphold: a seat on the Concord, and you choose which wars happen next. Both roads lead to the same person:
   - **Emeric Lorne**, the mage who stopped the hunts 300 years ago and founded Magacia. The record books don't say what became of him. He's the **King of Aurelia**, and it isn't his first reign: the Crypt of the Hollow King is the empty tomb of an earlier one.
   - He lives on because the license takes a tithe of more than gold: a little of every mage's magic, for as long as they hold it.
   - Chancellor Vale isn't fooling the king. Vale reports to him.
   - He isn't simply a villain. He saw what the nations did to mages when they were at peace with each other, and he's never believed they'd changed.
   - He's the last fight on both roads. Overthrow: with no licenses he's dying, and he comes for you. Uphold: he invites you in, and you find out what the seat costs.
   - To settle: what becomes of the advisers (Vale and Rime are caught, if you overthrow; Krane and Loom are still at court), and where Perrin stands in that fight.
   - Hints already in the game: Scribe Pell on the founder, the empty tomb, the face in Mr. Sallow's rubbing, and Venn's last letter.

## How people talk
The first draft was all clipped one-liners and sounded written by a machine. Write what a person would say out loud: whole sentences, contractions, small complaints, something on their mind other than the plot. No aphorisms, no "X. Y. Z." lists, no cryptic hints for their own sake.
- **Venn**: harried, kindly, always behind schedule and thinking about lunch. The kindness is real, which is why it matters when they change the subject.
- **Perrin**: friendly, nervous, chatty, honest to a fault. Notices things and can't leave them alone. Gets quieter when it's about home.

- **Selwyn**: courteous, tidy, treats all of it as paperwork that's got a bit behind. Never raises her voice. Believes it, too.

## The eight schools (built)
Teachers, one to a hall on the plaza: fire, the Kiln, Odile Marrow (has set fire to most things); frost, the Stillwater Rooms, Ivo Thaw (patient, his tea's always frozen); storm, the Lightning House, Jory Flint (struck eleven times, feels great); earth, the Undercroft, Nan Haddow (soup); wind, the Weathercock, Wren Tolliver (has lost the lesson plan); shadow, the Long Dark, Mr. Sallow (gentle, lonely, biscuits); light, the Morning Room, Amity Bell (a lot before breakfast); arcane, the Gilded Grimoire, Scribe Pell (it's on the floor somewhere). The Concord pays their wages, which will matter when it comes to choosing.

## The weapons nobody sells (built)
Eight quests, one to a teacher (`src/engine/quests.ts`), each ending with a weapon that's "storied": it hits harder because you know where it came from. All of them are about somebody who's been waiting, or hanging on to something, for too long.
- **Wren, The Lesson Plan** (Gale Fans): find the pages that blew out of the window.
- **Odile, Second Place** (Titan Gauntlets): get them back from Grusk, who beat Odile six years ago and can't take them off.
- **Nan, Something Warm** (Stoneheart Staff): its coal's been taken by the Bramble King, who was cold.
- **Jory, The One That Missed** (Skypiercer): Captain Harrow has held the ridge for sixty years, because nobody sent word that the war was over.
- **Amity, Nobody in the Glass** (Dawnglass Mirror): Count Vesper has taken every mirror in the city and isn't in any of them.
- **Mr. Sallow, With the Compliments of the City** (Demon Sword, and the Hellkin outfit): see below.
- **Ivo, Keep the Tea Warm** (Archmage's Staff): the last archmage, Hesper Vane, went up to the barrow forty years ago and told Ivo to keep the tea warm. That's why it's always frozen.
- **Pell, Two Hundred Years Overdue** (Abyssal Grimoire): Mortimer has been about to finish the chapter for two centuries.

**The fifth kingdom.** There were five nations when Magacia was founded. Its founders gave the King of Karrow a sword that wins any fight and only wants feeding. He fed it his enemies, then his own country, and is buried as the Hollow King of the crypt. The sword got up: Karrowmaw. Magacia crossed Karrow out of its records. It fits the last panel of the crypt's carvings (the founders handing a sword to every king), whichever of the two you come across first.

## Ideas kept for later
- Battlefields keep their scars.
- Grudges can turn to trust, which decides who stands with you.
- Concord hunting parties after the choice.
- Rook using your own spells and specials against you.
- Sparing or finishing Rook at the end.
