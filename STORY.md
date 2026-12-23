# LegendsTale: the story

The agreed plan. Built so far: act 1 (the License exam), act 2 (Rising) and act 3 (the reveal). Everything else is planned.

## The world
- **Magacia**: the city where every mage of note lives. It runs on a tithe: a share of every contract a mage takes.
- **The Concord** (the name means "peace"): Magacia's governing body. It licenses mages and posts the nations' requests for help. No license, no contracts.
- **The nations** (Aurelia, Drakmoor, the Verdane League, the Frostmark Clans) fight each other and hire mages to do it.

## The secret
For about 300 years, since Magacia was founded, the Concord has started the wars it profits from.

The motive: mages were once hunted. The founders kept the nations at each other's throats so they would never unite against magic. It began as survival and became a business.

Clues from the first day:
- Every payout shows a Concord tithe, and `hero.tithed` keeps the total for the reveal.
- You fight for a nation, then against it. Nobody ever seems to win.
- You are always hired by the outnumbered side.

## The rival: Perrin Rook (they/them)
A spear fighter in a worn dark coat, with storm magic: precise in a fight, and warm, awkward and a bit too talkative out of one. War burned their village when they were nine and Magacia took them in, so they carry a reason for each side of the choice from the start.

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
4. **The choice**: overthrow or uphold. The Sundering plays differently on each path and ends in a duel with Rook.
5. **After.** Overthrow: the nations hire you directly and the world starts to heal. Uphold: a seat on the Concord, and you choose which wars happen next.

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
- Both ultimates colliding in a duel.
- Rook using your own spells and specials against you.
- Sparing or finishing Rook at the end.
