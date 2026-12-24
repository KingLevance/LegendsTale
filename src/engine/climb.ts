/* The King's Stair: something to do once the story's told. The old King of Aurelia kept a tower to practice in, and on
   every step of it there's an echo of somebody he was scared of. You go up it a step at a time, and each time you've
   won one you're given something to take on with you, for as long as you're up there. It never ends; it gets worse.

   This is who's on each step, what they say, what you can be given, and what it pays. How it's fought is in
   world/climb.ts (and what each of them does besides, in world/hunt.ts). How people talk is in STORY.md. */
import type { HuntDef } from './types';

export const STAIR = 'stair';

/** One step: who's on it, and anybody who's come with them. (`you`: they look like you do.) */
export interface StairStep extends HuntDef {
  you?: boolean;
  with?: Pick<HuntDef, 'name' | 'model' | 'as' | 'scale'>;
}
const on = (s: Omit<StairStep, 'at' | 'seek' | 'sign'>): StairStep => ({ ...s, at: [0, 0], seek: '', sign: '#ffffff' });

export const STEPS: StairStep[] = [
  on({ name: 'The Pit Champion', element: 'fire', model: 'orcBrute', as: 'champion', scale: 1.9, hp: 55, moves: ['ring', 'lines'],
    hello: ['The King came to watch me once. He left before the end.'], half: ['Now it’s a fight!'], end: ['Go on up, then. It gets worse.'] }),
  on({ name: 'The Captain of the Ridge', element: 'storm', model: 'blackKnight', as: 'warlord', scale: 1.8, hp: 62, moves: ['marks', 'ring', 'marks'],
    hello: ['Halt! Nobody goes up without the King’s say.'], half: ['Hold the line!'], end: ['You may pass.'] }),
  on({ name: 'The Count', element: 'light', model: 'vampire', as: 'knight', scale: 1.5, hp: 66, moves: ['lines', 'grasp', 'marks'],
    hello: ['The King and I had dinner every winter for ninety years. He never once turned his back on me.'], half: ['That was my good coat.'], end: ['Tell him he still owes me a dinner.'] }),
  on({ name: 'The Bramble', element: 'earth', model: 'plantWarrior', as: 'warlord', scale: 2.3, hp: 70, moves: ['marks', 'lines', 'grasp'],
    hello: ['He burned my forest down. I grew back.'], half: ['I always grow back!'], end: ['I’ll be here again by spring.'] }),
  on({ name: 'The Cold Warden', element: 'frost', model: 'frostGolem', as: 'warlord', scale: 2.5, hp: 74, moves: ['ring', 'marks', 'grasp'],
    guards: { name: 'Frozen Guard', say: 'Get up, all of you.', tell: 'The Warden can’t be hurt while the guards are standing!' },
    hello: ['He couldn’t beat me, so he shut a door on me.'], half: ['You’re letting the warm in.'], end: ['You didn’t need a door.'] }),
  on({ name: 'The Bone Scholar', element: 'arcane', model: 'necromancer', as: 'boneMage', scale: 1.7, hp: 74, moves: ['marks', 'grasp', 'lines', 'marks'],
    guards: { name: 'Footnote', say: 'See to this for me, please.', tell: 'Nothing gets through to the Scholar while the footnotes are up!' },
    hello: ['He asked me how to live forever. I told him I was busy reading.'], half: ['I’ll have to write this down.'], end: ['How interesting.'] }),
  on({ name: 'The King’s Keeper', element: 'light', model: 'blackKnight', as: 'knight', scale: 2.3, hp: 80, moves: ['ring', 'lines', 'marks'],
    with: { name: 'The Captain of the Ridge', model: 'blackKnight', as: 'warlord', scale: 1.6 },
    hello: ['He told me to stop anybody who got this far. He didn’t think anybody would.'], half: ['Captain! Stay with me!'], end: ['You’d better see what’s at the top.'] }),
  on({ name: 'What Ate Karrow', element: 'shadow', model: 'boneGolem', as: 'warlord', scale: 2.5, hp: 84, moves: ['marks', 'ring', 'grasp', 'lines'],
    guards: { name: 'Sworn King', say: 'Come here, my kings. We’ve got company.', tell: 'It can’t be hurt while its kings are standing!' },
    hello: ['I ate the whole country he was born in. He still dreams about me.'], half: ['I can still taste it.'], end: ['Tell him I’m gone. He won’t believe you.'] }),
  on({ name: 'The Two Champions', element: 'fire', model: 'orcBrute', as: 'champion', scale: 2.2, hp: 88, moves: ['lines', 'ring', 'marks'],
    with: { name: 'The Bramble', model: 'plantWarrior', as: 'warlord', scale: 2 },
    hello: ['There’s two of us this time. That seems fair.'], half: ['Together! Now!'], end: ['There’s only one step left. You won’t like it.'] }),
  on({ name: 'You', element: 'arcane', model: 'blackKnight', as: 'knight', scale: 1.35, hp: 92, you: true, moves: ['lines', 'marks', 'grasp', 'ring'],
    hello: ['He was more scared of you than of anybody.', 'I know everything you’re about to do.'], half: ['I’d have done that too.'], end: ['Good. I’d have been embarrassed otherwise.'] }),
];

/** Who's on step `n` (from 1). Past the last of them it's the first again, and none of them have got any nicer. */
export const stepAt = (n: number): StairStep => STEPS[(n - 1) % STEPS.length];
/** How many times round that is. */
export const lapOf = (n: number) => Math.floor((n - 1) / STEPS.length);

export type BoonId = 'might' | 'heart' | 'spring' | 'thirst' | 'haste' | 'feet' | 'fury' | 'swift' | 'chance';
export interface Boon {
  id: BoonId;
  name: string;
  means: string;
  /** No more than this many of it. */
  most: number;
}
export const BOONS: Record<BoonId, Boon> = {
  might: { id: 'might', name: 'Might', means: 'All your magic hits 12% harder.', most: 99 },
  heart: { id: 'heart', name: 'Heart', means: '15% more health.', most: 99 },
  spring: { id: 'spring', name: 'Spring', means: 'Mana comes back 30% faster.', most: 6 },
  thirst: { id: 'thirst', name: 'Thirst', means: '2% of the harm you do comes back to you as health.', most: 3 },
  haste: { id: 'haste', name: 'Haste', means: 'Your weapon’s 12% quicker.', most: 5 },
  feet: { id: 'feet', name: 'Quick Feet', means: 'One more dash.', most: 2 },
  fury: { id: 'fury', name: 'Fury', means: 'Your special move fills up 30% faster.', most: 5 },
  swift: { id: 'swift', name: 'Second Wind', means: 'Dashes come back 20% sooner.', most: 3 },
  chance: { id: 'chance', name: 'Another Chance', means: 'One more life.', most: 99 },
};
/** Three to pick from. (`have`: what they've got; a life's only on offer to whoever's lost one.) */
export function offerOf(have: BoonId[], lives: number, random: () => number): BoonId[] {
  const pool = (Object.keys(BOONS) as BoonId[]).filter((id) => have.filter((h) => h === id).length < BOONS[id].most && (id !== 'chance' || lives < 3));
  const out: BoonId[] = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}

/** Once you've won five steps you needn't start from the bottom again. */
export const REST = 5;
export const startFrom = (best: number) => Math.floor(best / REST) * REST + 1;
/** Whoever starts part-way up is given this many things to begin with. */
export const owedAt = (from: number) => Math.floor(((from - 1) * 3) / REST);

/** What step `n` pays. */
export const payAt = (n: number) => ({ gold: 160 + 40 * Math.min(n, 30), renown: 50 + 12 * Math.min(n, 30), xp: 120 + 45 * Math.min(n, 30) });
/** ...and the steps from `from` to `to`, together. */
export function payFor(from: number, to: number) {
  const all = { gold: 0, renown: 0, xp: 0 };
  for (let n = from; n <= to; n++) {
    const p = payAt(n);
    all.gold += p.gold;
    all.renown += p.renown;
    all.xp += p.xp;
  }
  return all;
}
/** The first time you ever stand at the top of the ten. */
export const TOP_GOLD = 5000;
