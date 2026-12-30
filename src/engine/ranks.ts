/* How far a mage can go, and what they're called on the way. (By itself, so that anything can ask: content.ts is made of what
   quests.ts has in it.) */
import type { RankDef } from './types';

/** As far as a mage can go. (Anybody who'd got further before there was an end to it keeps what they have.) */
export const MAX_LEVEL = 100;

/** What a mage gets better by, a step at a time, and what the guild calls them on the way. The first few steps open the next
    contract, and what's in the shops and the schools, so they come as the story goes along; the last four are for after the
    King, each is worth something of its own, and the last is at the top. (Two steps to a name, mostly. `rank`, on a thing or
    a contract, is which of these it takes.) */
export const RANKS: RankDef[] = [
  { name: 'Novice', level: 1 },
  { name: 'Novice', level: 3 },
  { name: 'Novice', level: 8 },
  { name: 'Apprentice', level: 14 },
  { name: 'Adept', level: 25 },
  { name: 'Adept', level: 35 },
  { name: 'Magus', level: 50, perk: 'Your spells cost 8% less mana.' },
  { name: 'Magus', level: 60, perk: 'Your special move is ready 15% sooner.' },
  { name: 'Archmage', level: 75, perk: 'Your spells come back 10% sooner.' },
  { name: 'Legend', level: MAX_LEVEL, perk: 'Everything you cast is 10% stronger.' },
];
