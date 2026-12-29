/* The King's Stair: something to do once the story's told. The old King of Aurelia kept a tower to practice in, and on
   every step of it there's an echo of somebody he was scared of. You go up it a step at a time, and each time you've
   won one you're given something to take on with you, for as long as you're up there. It never ends; it gets worse.

   This is who's on each step, what they say, what you can be given, and what it pays. How it's fought is in
   world/climb.ts (and what each of them does besides, in world/hunt.ts). How people talk is in STORY.md. */
import type { HuntDef, HuntMove, StairRun } from './types';

export const STAIR = 'stair';

/** One step: who's on it, and anybody who's come with them. (`you`: they look like you do.) */
type Figure = Pick<HuntDef, 'name' | 'element' | 'model' | 'as' | 'scale' | 'floats'>;
export interface StairStep extends HuntDef {
  you?: boolean;
  /** They look like somebody out of the story, and which time round they're first met on (the second, if not said). */
  person?: 'rime';
  from?: number;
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
  on({ name: 'The Cold Warden', grand: 'The Warden of All Winter', element: 'frost', model: 'frostGolem', as: 'warlord', scale: 2.5, floats: true, hp: 74, moves: ['ring', 'marks', 'grasp'],
    guards: { name: 'Frozen Guard', say: 'Get up, all of you.', tell: 'The guards take your hits for the Warden! Hit hard enough and it goes right through.' },
    hello: ['He couldn’t beat me, so he shut a door on me.'], half: ['You’re letting the warm in.'], end: ['You didn’t need a door.'],
    again: ['You again. Wipe your feet.', 'It’s colder up here. I like it better.', 'I’ve told the guards about you.'] }),
  on({ name: 'The Bone Scholar', grand: 'The Bone Professor', element: 'arcane', model: 'necromancer', as: 'boneMage', scale: 1.7, hp: 74, moves: ['marks', 'grasp', 'lines', 'marks'],
    guards: { name: 'Footnote', say: 'See to this for me, please.', tell: 'The footnotes take your hits for the Scholar! Hit hard enough and it goes right through.' },
    hello: ['He asked me how to live forever. I told him I was busy reading.'], half: ['I’ll have to write this down.'], end: ['How interesting.'],
    again: ['Ah, chapter two.', 'I’ve read up on you. It didn’t take long.', 'You’ve got a whole shelf to yourself now.'] }),
  on({ name: 'The King’s Keeper', grand: 'The Keeper of Every Door', element: 'light', model: 'bKeeper', as: 'warlord', scale: 2.3, hp: 80, moves: ['ring', 'bars', 'marks'],
    with: [{ name: 'The Captain of the Ridge', element: 'storm', model: 'blackKnight', as: 'warlord', scale: 1.6 }],
    hello: ['He told me to stop anybody who got this far. He didn’t think anybody would.'], half: ['Captain! Stay with me!'], end: ['I’m going to have to tell him about this.'],
    again: ['He asked me how you got past last time. I said stairs.', 'I had one job.', 'I’ve moved my chair up here. It saves time.'] }),
  on({ name: 'What Ate Karrow', grand: 'What Ate Four Countries', element: 'shadow', model: 'karrow', as: 'warlord', scale: 2.5, hp: 84, moves: ['marks', 'ring', 'grasp', 'lines'],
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

/** The ones he left out, the first time he told it: every other time round it's them (and you, always, at the end of it). */
export const LEFT_OUT: StairStep[] = [
  on({ name: 'His Nurse', grand: 'Everybody’s Nurse', element: 'light', model: 'bNurse', as: 'warlord', scale: 2, hp: 55, moves: ['rush', 'grasp', 'marks'],
    hello: ['He’s not coming down. He hasn’t washed his hands.'], half: ['That’s enough! Go and stand in the corner!'], end: ['Well. Mind your step on the way up.'],
    again: ['Have you eaten? You look thin.', 'I taught him to tie his shoes. He cried.', 'No running on my stairs.'] }),
  on({ name: 'The Stove', grand: 'The Whole Kitchen', element: 'fire', model: 'bStove', as: 'champion', scale: 2.1, hp: 62, moves: ['marks', 'bars', 'ring'],
    hello: ['When he was little he thought I was looking at him. I was.'], half: ['Now I’m warm.'], end: ['Leave the door open, would you?'],
    again: ['Somebody’s put more coal in.', 'Don’t touch. It’s hot.', 'He has his dinner cold now, because of me.'] }),
  on({ name: 'The Tailor', grand: 'The Royal Tailor', element: 'wind', model: 'bTailor', as: 'knight', scale: 2.1, hp: 66, moves: ['bars', 'marks', 'grasp'],
    hello: ['Arms out, please. It won’t hurt if you hold still.'], half: ['You’ve put a crease in it!'], end: ['I’ll have to start again.'],
    again: ['I’ve still got your measurements.', 'He never could stand pins.', 'You’ve grown. I’ll have to let it out.'] }),
  on({ name: 'The Bridge', grand: 'The Longest Bridge', element: 'earth', model: 'bBridge', as: 'warlord', scale: 2.4, hp: 70, moves: ['leap', 'lines', 'ring'],
    hello: ['He crossed me a thousand times and never once said thank you.'], half: ['Watch out. Loose stones.'], end: ['Go on, then. Cross.'],
    again: ['Oh, it’s you. That’ll be one coin.', 'I’ve had some work done.', 'Everybody walks all over me.'] }),
  on({ name: 'The Drowned Admiral', grand: 'The Whole Drowned Fleet', element: 'frost', model: 'bAdmiral', as: 'champion', scale: 2.2, hp: 74, moves: ['toll', 'marks', 'grasp'],
    guards: { name: 'Drowned Sailor', say: 'All hands on deck!', tell: 'The crew take your hits for the Admiral! Hit hard enough and it goes right through.' },
    hello: ['He told us the ice would hold.'], half: ['We’re not sunk yet!'], end: ['Down we go again.'],
    again: ['I found the rest of my crew.', 'You never do get the salt out.', 'He says the ice will hold this time.'] }),
  on({ name: 'The Moth', grand: 'Every Moth There Is', element: 'shadow', model: 'bMoth', as: 'knight', scale: 2.1, hp: 74, moves: ['leap', 'marks', 'bars'],
    hello: ['He always left a candle burning at night. So I always came.'], half: ['Don’t put it out!'], end: ['It’s dark now. Good night.'],
    again: ['You’re very bright, from up here.', 'I ate his best coat. He never said a word.', 'I only wanted to look at it.'] }),
  on({ name: 'The Toad Prince', grand: 'The Toad King', element: 'arcane', model: 'bToad', as: 'warlord', scale: 2.2, hp: 80, moves: ['leap', 'ring', 'leap', 'grasp'],
    hello: ['I was a prince. He said he’d turn me back after dinner.'], half: ['Do you know who my father is?'], end: ['Fine. I didn’t want to be a prince anyway.'],
    again: ['Still a toad, as you can see.', 'Nobody’s kissing anybody. I’ve asked.', 'I’ve started to like the pond.'] }),
  on({ name: 'The Bell', grand: 'Every Bell in the City', element: 'storm', model: 'bBell', as: 'warlord', scale: 2.4, hp: 84, moves: ['toll', 'lines', 'marks'],
    hello: ['Every time he did something terrible, I rang. I never got a day off.'], half: ['Louder!'], end: ['That’s the hour, then.'],
    again: ['Can you hear that? So can he.', 'It’s later than you think.', 'They tried to melt me down. I’m still ringing.'] }),
  on({ name: 'The Boar', grand: 'The King of the Woods', element: 'earth', model: 'bBoar', as: 'champion', scale: 2.4, hp: 88, moves: ['rush', 'ring', 'rush', 'lines'],
    hello: ['He hunted me for thirty years. I was right behind him for most of it.'], half: ['Run, then!'], end: ['Good hunt.'],
    again: ['He shot me once. I kept the arrow.', 'You run well. I like that.', 'The apple’s a joke. He didn’t laugh.'] }),
  STEPS[STEPS.length - 1],
];
/** The one he only thought of late: his other choice, on the step before yours from the sixth time round. (You might have
    stopped him, and she never would: he was scared of both.) */
export const RIME = on({ name: 'Speaker Rime', grand: 'Everybody’s Speaker', element: 'frost', model: 'necromancer', as: 'boneMage', scale: 1.6, hp: 88, person: 'rime', from: 5, moves: ['marks', 'toll', 'grasp', 'lines'],
  guards: { name: 'Clan Guard', say: 'Come along, dears. Stand in front of me.', tell: 'The guards take your hits for Rime! Hit hard enough and it goes right through.' },
  hello: ['He was choosing between the two of us, dear.', 'He was scared of you, because you might stop him. He was scared of me, because I never would.'], half: ['I’m sorry about this, dear. I always am.'], end: ['He always liked you best. Go on, you’re up next.'],
  again: ['I named all the echoes, dear. Somebody had to.', 'It’s down to the two of us again.', 'You’ll catch a cold up here, dear.'] });
const LATER = [...LEFT_OUT.slice(0, -2), RIME, LEFT_OUT[LEFT_OUT.length - 1]];
/** Who's on it that time round. */
export const castOn = (lap: number) => (lap % 2 ? (lap >= RIME.from! ? LATER : LEFT_OUT) : STEPS);

/** Ten times round, and it isn't the same twice: each time it's how the King remembered them later, and he never told it
    the same way or made anybody smaller. (`as`: what that does to whoever's name it is; the second time you meet them, it's their `grand` one. `extra`: how many of the things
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
  { name: 'And the Ones He Left Out', as: '', size: 1.12, extra: 1, friends: 0 },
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
const MOVES: HuntMove[] = ['marks', 'rush', 'ring', 'bars', 'lines', 'leap', 'grasp', 'toll'];
const GUARDS = { name: 'Stair Guard', say: 'Guards! Over here!', tell: 'Their guards take your hits for them! Hit hard enough and it goes right through.' };

/** What else they can learn, from a different place on the list for everybody. */
const learnt = (n: number) => MOVES.map((_, k) => MOVES[(k + n * 3) % MOVES.length]);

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
  const base = castOn(lap)[i];
  const r = ROUNDS[Math.min(ROUNDS.length - 1, lap)];
  const last = n === SUMMIT;
  const met = !base.you && lap === (base.from ?? 1);
  // (Whoever's a few steps down comes too: never you, and never the same one twice.)
  const others = [...STEPS, ...LEFT_OUT].filter((s) => !s.you && s.name !== base.name && s.model !== base.model && !base.with?.some((w) => w.model === s.model));
  const friends: Figure[] = Array.from({ length: last ? 0 : r.friends }, (_, k) => others[(i + lap + k * 3) % others.length]).map((s) => ({ name: s.name, element: r.dark ? 'shadow' : s.element, model: s.model, as: s.as, scale: s.scale * 0.85 }));
  const size = last ? 1.75 : Math.min(r.size, 3.5 / base.scale);
  const step: StairStep = {
    ...base,
    // (Whoever it is's only just been met: it's their own name. The next time, it's what he'd made of them by then.)
    name: base.you && lap === 1 ? base.grand : met ? base.name : lap < 4 && !base.you ? base.grand : `${base.name} ${r.as}`,
    scale: Math.round(base.scale * size * 100) / 100,
    element: r.dark ? 'shadow' : base.element,
    moves: [...base.moves, ...learnt(i + lap).filter((m) => !base.moves.includes(m))].slice(0, base.moves.length + r.extra),
    ...((base.with || friends.length) && { with: [...(base.with ?? []), ...friends].slice(0, 2) }),
    ...(r.guards && !base.guards && { guards: last ? { ...GUARDS, name: 'Broken Crown', say: 'He gave me all of these. Get up.', tell: 'The crowns take your hits! Hit hard enough and it goes right through.' } : GUARDS }),
    hello: last ? ['This is the one he couldn’t sleep after.', 'He didn’t dream about you as you are. He dreamed about this.'] : met ? base.hello : [base.again[((lap >> 1) + (base.you ? lap : 0)) % base.again.length]],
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
