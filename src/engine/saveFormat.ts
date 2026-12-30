/* Turning a game into text and back, kept apart from storage so it can be tested. Old or broken saves come back as
   null (a fresh start) rather than crashing the app. When GameState changes shape, bump `version` and migrate here. */
import { KINGS_SPELL, KINGS_SWORD } from './after';
import { MAX_LEVEL, OUTFITS, SCHOOLS, SPELLS } from './content';
import { rankOf, xpToNext } from './game';
import { FROM_ROBE } from './outfits';
import { stockUp } from './testing';
import type { Story } from './story';
import type { GameState, Hero, OutfitId } from './types';

/** A hero from when robes did the work and outfits were only for show. */
interface Robed {
  robes?: string[];
  outfits?: OutfitId[];
  loadout: { robe?: string; outfit?: OutfitId };
  appearance?: { outfit?: OutfitId | null };
}
/** They keep what they were seen in, and what each of their robes has become. */
function dress(h: Robed) {
  if (h.outfits) return;
  const seen = h.appearance?.outfit;
  const worn = FROM_ROBE[h.loadout.robe ?? ''] ?? 'wizard';
  h.outfits = [...new Set<OutfitId>(['wizard', ...(h.robes ?? []).map((r) => FROM_ROBE[r]).filter(Boolean), worn, ...(seen && seen in OUTFITS ? [seen] : [])])];
  h.loadout.outfit = seen && seen in OUTFITS && seen !== 'wizard' ? seen : worn;
  if (h.appearance) h.appearance.outfit = null;
  delete h.robes;
  delete h.loadout.robe;
}

/** Ranks used to go by renown, which was won along with experience and did nothing else. They go by level now, and whoever
    had got further than their level would put them keeps what they'd got to. */
const RENOWN = [0, 120, 400, 1000, 2200, 4500, 8000, 14000, 23000, 36000];
function promote(h: Hero & { renown?: number }) {
  if (h.renown === undefined) return;
  const had = RENOWN.filter((n) => h.renown! >= n).length - 1;
  // (Or just what their level would, part of the way along: what's in the shops and the schools comes a bit at a time now.)
  if (had > rankOf(h) || (had && had === rankOf(h) && h.level < 50)) h.rank = had;
  delete h.renown;
}

/** Levels used to run out at about seventeen by the end of the first arc, with all the rest left for after it. They go up to
    fifty by then now, and everything there is to fight with them; so whoever was part of the way along is as far along as
    they were. (What a level was, and what it is.) */
const SPREAD: [number, number][] = [[1, 1], [3, 5], [5, 11], [6, 17], [8, 22], [10, 29], [11, 33], [12, 38], [13, 42], [15, 47], [17, 50], [100, 100]];
/** What it used to take to get from one to the next. */
const TOOK = (level: number) => Math.round(level <= 20 ? 60 * level ** 1.5 : 60 * 20 ** 1.5 + 60 * (level - 20));
function spread(h: Hero) {
  if (h.arc) return;
  h.arc = 1;
  const i = SPREAD.findIndex(([was]) => was >= h.level);
  // (Past the top already: they stay where they are.)
  if (i < 0) return;
  const [[a, b], [c, d]] = [SPREAD[Math.max(0, i - 1)], SPREAD[i]];
  const to = Math.round(a === c ? b : b + ((d - b) * (h.level - a)) / (c - a));
  const part = Math.min(0.99, h.xp / TOOK(h.level));
  // (And whoever's beaten the King's as good as he was, whatever they were when they did it.)
  h.level = h.story?.ending ? Math.max(50, to) : to;
  h.xp = h.level >= MAX_LEVEL ? 0 : Math.floor(part * xpToNext(h.level));
}

/** The story used to be told over fewer nights than it is now (see records.ts). Whoever's already heard what one of the
    new ones tells isn't sent back for it. (And whoever hasn't goes on from the first thing they haven't heard: nothing
    they've done is undone.) */
function catchUp(at: Story) {
  // (Whoever was part of the way down the road that's been put away goes back to where it left this one: at the fountain, with
  // everything they'd found out by then. Whoever had finished it keeps how it ended.)
  if (at.choice === 'overthrow' && !at.ending) for (const k of SINCE) delete at[k];
  if (at.revealed) at.letters = at.matched = at.searched = true;
  if (at.choice === 'overthrow' && (at.rime || at.pick || at.helped || at.summoned || at.ending)) at.saved = true;
  if (at.summoned || at.ending) at.stones = at.tombed = true;
}

/** Everything of the story there is to have done since the fountain. */
const SINCE = ['choice', 'invited', 'heard', 'wrote', 'warned', 'caused', 'settled', 'founder', 'saved', 'traced', 'rime', 'pick', 'helped', 'stones', 'tombed', 'summoned'] as const satisfies readonly (keyof Story)[];

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<GameState>;
    if (s.version !== 2 || !s.hero || !(s.hero.school in SCHOOLS) || !s.hero.loadout) return null;
    // (Archived spells come out of the loadout.)
    // (Empty slots from the days of three fixed slots go too: the wheel holds only what's carried.)
    s.hero.loadout.spells = s.hero.loadout.spells.filter((id) => id && SPELLS[id] && !SPELLS[id].archived);
    dress(s.hero as unknown as Robed);
    spread(s.hero);
    promote(s.hero);
    // (Whoever saw the end of it before there was a sword to be given, or a scroll with it, has them now.)
    if (s.hero.story?.ending) {
      if (!s.hero.staffs.includes(KINGS_SWORD)) s.hero.staffs.push(KINGS_SWORD);
      if (!s.hero.spells.includes(KINGS_SPELL)) {
        s.hero.spells.push(KINGS_SPELL);
        s.hero.loadout.spells.push(KINGS_SPELL);
      }
    }
    // (Step 90 of the Stair had something else on it before Subjugate: whoever's won it already is owed that.)
    const { gifts } = s.hero;
    if (gifts?.[90] && gifts[90] !== 'subjugate' && gifts[90] !== 'gold') delete gifts[90];
    // (Told about Hollin at the board, before there was a tower to be told it in, and not been yet: asked up there now.)
    const at = s.hero.story;
    if (at?.choice === 'uphold' && at.heard && !at.invited && !at.caused) delete at.heard;
    if (at) catchUp(at);
    s.hero = stockUp(s.hero);
    return s as GameState;
  } catch {
    return null;
  }
}
