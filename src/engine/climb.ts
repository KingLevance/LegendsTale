/* The King's Stair: something to do once the story's told. The old King of Aurelia kept a tower to practice in, and on
   every step of it there's an echo of somebody he was scared of. You go up it a step at a time, and each time you've
   won one you're given something to take on with you, for as long as you're up there. It never ends; it gets worse.

   This is who's on each step, what they say, what you can be given, and what it pays. How it's fought is in
   world/climb.ts (and what each of them does besides, in world/hunt.ts). How people talk is in STORY.md. */
import type { HuntDef, HuntMove, StairRun } from './types';

export const STAIR = 'stair';

/** One step: who's on it, and anybody who's come with them. (`you`: they look like you do.) */
type Figure = Pick<HuntDef, 'name' | 'element' | 'model' | 'as' | 'scale'>;
export interface StairStep extends HuntDef {
  you?: boolean;
  with?: Figure[];
  /** Who the King said they were, once he'd told it a few times: nobody he was scared of was ever only a captain. */
  grand: string;
  /** What they say when you meet them again, further up. */
  again: string[];
}
const on = (s: Omit<StairStep, 'at' | 'seek' | 'sign'>): StairStep => ({ ...s, at: [0, 0], seek: '', sign: '#ffffff' });

export const STEPS: StairStep[] = [
  on({ name: 'The Pit Champion', grand: 'The Champion of Every Pit', element: 'fire', model: 'orcBrute', as: 'champion', scale: 1.9, hp: 55, moves: ['ring', 'lines'],
    hello: ['The King came to watch me once. He left before the end.'], half: ['Now it’s a fight!'], end: ['Go on up, then. It gets worse.'],
    again: ['You came back! Nobody comes back!', 'I’ve been practicing.', 'Somebody’s feeding me better up here.'] }),
  on({ name: 'The Captain of the Ridge', grand: 'The General of the Ridge', element: 'storm', model: 'blackKnight', as: 'warlord', scale: 1.8, hp: 62, moves: ['marks', 'ring', 'marks'],
    hello: ['Halt! Nobody goes up without the King’s say.'], half: ['Hold the line!'], end: ['You may pass.'],
    again: ['Halt! Oh. It’s you.', 'I wrote a report about you. It was mostly swearing.', 'I have to say halt. You know how this goes.'] }),
  on({ name: 'The Count', grand: 'The Archduke', element: 'light', model: 'vampire', as: 'knight', scale: 1.5, hp: 66, moves: ['lines', 'grasp', 'marks'],
    hello: ['The King and I had dinner every winter for ninety years. He never once turned his back on me.'], half: ['That was my good coat.'], end: ['Tell him he still owes me a dinner.'],
    again: ['I had the coat mended. Please be careful.', 'You look tired. Have you been climbing long?', 'I’ve started looking forward to this.'] }),
  on({ name: 'The Bramble', grand: 'The Whole Forest', element: 'earth', model: 'plantWarrior', as: 'warlord', scale: 2.3, hp: 70, moves: ['marks', 'lines', 'grasp'],
    hello: ['He burned my forest down. I grew back.'], half: ['I always grow back!'], end: ['I’ll be here again by spring.'],
    again: ['I said I’d grow back.', 'It’s spring again already.', 'Every time you cut me down, there’s more of me.'] }),
  on({ name: 'The Cold Warden', grand: 'The Warden of All Winter', element: 'frost', model: 'frostGolem', as: 'warlord', scale: 2.5, hp: 74, moves: ['ring', 'marks', 'grasp'],
    guards: { name: 'Frozen Guard', say: 'Get up, all of you.', tell: 'The guards take your hits for the Warden! Hit hard enough and it goes right through.' },
    hello: ['He couldn’t beat me, so he shut a door on me.'], half: ['You’re letting the warm in.'], end: ['You didn’t need a door.'],
    again: ['You again. Wipe your feet.', 'It’s colder up here. I like it better.', 'I’ve told the guards about you.'] }),
  on({ name: 'The Bone Scholar', grand: 'The Bone Professor', element: 'arcane', model: 'necromancer', as: 'boneMage', scale: 1.7, hp: 74, moves: ['marks', 'grasp', 'lines', 'marks'],
    guards: { name: 'Footnote', say: 'See to this for me, please.', tell: 'The footnotes take your hits for the Scholar! Hit hard enough and it goes right through.' },
    hello: ['He asked me how to live forever. I told him I was busy reading.'], half: ['I’ll have to write this down.'], end: ['How interesting.'],
    again: ['Ah, chapter two.', 'I’ve read up on you. It didn’t take long.', 'You’ve got a whole shelf to yourself now.'] }),
  on({ name: 'The King’s Keeper', grand: 'The Keeper of Every Door', element: 'light', model: 'blackKnight', as: 'knight', scale: 2.3, hp: 80, moves: ['ring', 'lines', 'marks'],
    with: [{ name: 'The Captain of the Ridge', element: 'storm', model: 'blackKnight', as: 'warlord', scale: 1.6 }],
    hello: ['He told me to stop anybody who got this far. He didn’t think anybody would.'], half: ['Captain! Stay with me!'], end: ['I’m going to have to tell him about this.'],
    again: ['He asked me how you got past last time. I said stairs.', 'I had one job.', 'I’ve moved my chair up here. It saves time.'] }),
  on({ name: 'What Ate Karrow', grand: 'What Ate Four Countries', element: 'shadow', model: 'boneGolem', as: 'warlord', scale: 2.5, hp: 84, moves: ['marks', 'ring', 'grasp', 'lines'],
    guards: { name: 'Sworn King', say: 'Come here, my kings. We’ve got company.', tell: 'Its kings take your hits for it! Hit hard enough and it goes right through.' },
    hello: ['I ate the whole country he was born in. He still dreams about me.'], half: ['I can still taste it.'], end: ['Tell him I’m gone. He won’t believe you.'],
    again: ['I’m hungry again.', 'I kept a crown back for you.', 'You smell of all the others.'] }),
  on({ name: 'The Two Champions', grand: 'The Two Grand Champions', element: 'fire', model: 'orcBrute', as: 'champion', scale: 2.2, hp: 88, moves: ['lines', 'ring', 'marks'],
    with: [{ name: 'The Bramble', element: 'earth', model: 'plantWarrior', as: 'warlord', scale: 2 }],
    hello: ['There’s two of us this time. That seems fair.'], half: ['Together! Now!'], end: ['Wait till you see who’s next.'],
    again: ['We’ve been working on a move.', 'He says hello. He’s shy.', 'Two against one, again. We’re not proud of it.'] }),
  on({ name: 'You', grand: 'You, but Taller', element: 'arcane', model: 'blackKnight', as: 'knight', scale: 1.35, hp: 92, you: true, moves: ['lines', 'marks', 'grasp', 'ring'],
    hello: ['He was more scared of you than of anybody.', 'I know everything you’re about to do.'], half: ['I’d have done that too.'], end: ['Good. Keep going. He dreamed up a lot more than ten of us.'],
    again: ['I hoped it’d be you.', 'You’ve got better. So have I.', 'I can do this all day. So can you, I suppose.'] }),
];

/** Ten times round, and it isn't the same twice: each time it's how the King remembered them later, and he never told it
    the same way or made anybody smaller. (`as`: what that does to whoever's name it is; the first time, it's their `grand` one. `extra`: how many of the things
    they don't usually do they've learned.) Past the tenth it goes on as the tenth. */
export interface Round {
  name: string;
  as: string;
  size: number;
  extra: number;
  /** Others from the Stair who've come along; and whether they've all got guards to call. */
  friends: number;
  guards?: boolean;
  dark?: boolean;
}
export const ROUNDS: Round[] = [
  { name: 'As It Happened', as: '', size: 1, extra: 0, friends: 0 },
  { name: 'As He Told It Later', as: '', size: 1.12, extra: 1, friends: 0 },
  { name: 'And They Weren’t Alone', as: 'and a Friend', size: 1.1, extra: 0, friends: 1 },
  { name: 'And There Were Guards', as: 'and the Guards', size: 1.12, extra: 1, friends: 0, guards: true },
  { name: 'And It Was Dark', as: 'in the Dark', size: 1.15, extra: 2, friends: 0, dark: true },
  { name: 'And They Were Giants', as: 'Grown Up', size: 1.5, extra: 1, friends: 0 },
  { name: 'And They Never Got Tired', as: 'Wide Awake', size: 1.2, extra: 3, friends: 0 },
  { name: 'And They All Came at Once', as: 'and Company', size: 1.2, extra: 2, friends: 2 },
  { name: 'And Nobody Would Help Him', as: 'in a Mood', size: 1.3, extra: 3, friends: 1, guards: true },
  { name: 'And He Still Dreams About It', as: 'at Last', size: 1.4, extra: 3, friends: 1, guards: true, dark: true },
];
/** The top of it: past here nobody's got anything new to show you. */
export const SUMMIT = STEPS.length * ROUNDS.length;
const MOVES: HuntMove[] = ['marks', 'ring', 'lines', 'grasp'];
const GUARDS = { name: 'Stair Guard', say: 'Guards! Over here!', tell: 'Their guards take your hits for them! Hit hard enough and it goes right through.' };

/** How many times round that is. */
export const lapOf = (n: number) => Math.floor((n - 1) / STEPS.length);
const made = new Map<number, StairStep>();
/** Who's on step `n` (from 1), the way they are that time round. */
export function stepAt(n: number): StairStep {
  const lap = lapOf(n);
  if (!lap) return STEPS[n - 1];
  const had = made.get(n);
  if (had) return had;
  const i = (n - 1) % STEPS.length;
  const base = STEPS[i];
  const r = ROUNDS[Math.min(ROUNDS.length - 1, lap)];
  const last = n === SUMMIT;
  // (Whoever's a few steps down comes too: never you, and never the same one twice.)
  const others = STEPS.filter((s, k) => !s.you && k !== i && s.model !== base.model && !base.with?.some((w) => w.model === s.model));
  const friends: Figure[] = Array.from({ length: last ? 0 : r.friends }, (_, k) => others[(i + lap + k * 3) % others.length]).map((s) => ({ name: s.name, element: r.dark ? 'shadow' : s.element, model: s.model, as: s.as, scale: s.scale * 0.85 }));
  const size = last ? 1.75 : Math.min(r.size, 3.5 / base.scale);
  const step: StairStep = {
    ...base,
    name: r.as ? `${base.name} ${r.as}` : base.grand,
    scale: Math.round(base.scale * size * 100) / 100,
    element: r.dark ? 'shadow' : base.element,
    moves: [...base.moves, ...MOVES.filter((m) => !base.moves.includes(m)), ...MOVES].slice(0, base.moves.length + r.extra),
    ...((base.with || friends.length) && { with: [...(base.with ?? []), ...friends].slice(0, 2) }),
    ...(r.guards && !base.guards && { guards: last ? { ...GUARDS, name: 'Broken Crown', say: 'He gave me all of these. Get up.', tell: 'The crowns take your hits! Hit hard enough and it goes right through.' } : GUARDS }),
    hello: last ? ['This is the one he couldn’t sleep after.', 'He didn’t dream about you as you are. He dreamed about this.'] : [base.again[(lap - 1) % base.again.length]],
    ...(last && { half: ['You’re not scared? He was.'], end: ['Then you’d better have it. It was always you.'] }),
  };
  made.set(n, step);
  return step;
}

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
/** Three to pick from (or more, for whoever's won that). (`have`: what they've got; a life's only on offer to whoever's lost one.) */
export function offerOf(have: BoonId[], lives: number, random: () => number, n = 3): BoonId[] {
  const pool = (Object.keys(BOONS) as BoonId[]).filter((id) => have.filter((h) => h === id).length < BOONS[id].most && (id !== 'chance' || lives < 3));
  const out: BoonId[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}

/** Once you've won five steps you needn't start from the bottom again. */
export const REST = 5;
export const startFrom = (best: number) => Math.floor(best / REST) * REST + 1;
/** Going up again from one that kept: from the step after it, with whatever they had there, on their feet and with no fewer
    lives than anybody starts with. (What they won on the way to it has been paid for.) */
export const upAgain = (r: StairRun): StairRun => ({ ...r, from: r.to + 1, hp: 1, kills: 0, loot: 0 });
/** Whether a step keeps (they all do, for whoever's got the key: see stairgifts.ts). */
export const keeps = (step: number, key = false) => key || step % REST === 0;
/** Whoever starts part-way up is given this many things to begin with. */
export const owedAt = (from: number) => Math.floor(((from - 1) * 3) / REST);
/** ...and picks this many of them, at the most: nobody wants to choose sixty times before they've begun. The rest are dealt
    out evenly. */
export const PICKS = 6;
const DEAL: BoonId[] = ['might', 'heart', 'haste', 'spring', 'might', 'heart', 'fury', 'swift', 'might', 'heart', 'thirst', 'feet'];
export function dealt(n: number): BoonId[] {
  const out: BoonId[] = [];
  for (let i = 0; out.length < n; i++) {
    const id = DEAL[i % DEAL.length];
    if (out.filter((b) => b === id).length < BOONS[id].most) out.push(id);
  }
  return out;
}

/** What step `n` pays. */
export const payAt = (n: number) => ({ gold: 160 + 40 * Math.min(n, 30) + 15 * Math.min(70, Math.max(0, n - 30)), renown: 50 + 12 * Math.min(n, 30), xp: 120 + 45 * Math.min(n, 30) });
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
/** The first time you ever beat yourself, on the tenth (it isn't the last: see SUMMIT). */
export const TOP_GOLD = 5000;
