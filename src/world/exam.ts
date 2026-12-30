/* The License exam: how a new mage learns to fight, and where the story starts. Two candidates (you, and Perrin Rook),
   one examiner (Grandmaster Venn), one ring. First each of the things your hands have to know, one at a time and at your
   own pace; then a few constructs that hit back, with Rook beside you; then Rook.

   This holds the script and works out where you are in it. The sim runs it (`stepExam`, in place of a battle's winning
   and losing) and the screen shows what `examView` says. */
import { SPELLS } from '../engine/content';
import { beats, card, defineAct, ground, light, on, prop, seg, sound, sparks, st } from './cutaway';
import { motes, ringOut } from './spells';
import type { BattleStats } from '../engine/game';
import type { Voice } from '../engine/story';
import type { UnitKind } from '../engine/types';
import type { RookMove } from './rook';
import type { Sim, Unit } from './sim';

export type Speaker = Voice;
export const SPEAKER: Record<Speaker, { name: string; color: string }> = {
  venn: { name: 'Grandmaster Venn', color: '#e9c46a' },
  you: { name: 'You', color: '#ffffff' },
  rook: { name: 'Perrin Rook', color: '#b79cff' },
  arbiter: { name: 'Arbiter Selwyn', color: '#ffd36a' },
  captain: { name: 'A captain', color: '#ffb3a0' },
  soldier: { name: 'A soldier', color: '#cfe0ff' },
  marshal: { name: 'Drakmoor’s marshal', color: '#ff9a8a' },
  warden: { name: 'Concord Guard', color: '#fff0c4' },
  villager: { name: 'A villager', color: '#bfe6ff' },
  raider: { name: 'A raider', color: '#ffb3a0' },
  vale: { name: 'Aurelia’s Adviser', color: '#ffd36a' },
  tansy: { name: 'Mrs. Tansy', color: '#ffc46a' },
  tuck: { name: 'Mr. Tuck', color: '#8fd6b4' },
  reed: { name: 'Reed', color: '#8fd0ff' },
  krane: { name: 'Drakmoor’s Adviser', color: '#ff9a8a' },
  loom: { name: 'The League’s Adviser', color: '#8fe0a0' },
  rime: { name: 'Speaker Rime', color: '#9fdcff' },
  king: { name: 'Emeric Lorne', color: '#ffc46a' },
  emeric: { name: 'Young Emeric', color: '#fff0c8' },
  husk: { name: 'What’s left of the King', color: '#a98cff' },
  friend: { name: 'An old friend', color: '#e8cfa0' },
  child: { name: 'A child', color: '#ffe0b0' },
  nan: { name: 'Nan Haddow', color: '#e0b36a' },
  sallow: { name: 'Mr. Sallow', color: '#cf8aff' },
  jory: { name: 'Jory Flint', color: '#d3b4ff' },
};
type Line = [Speaker, string];
/** What the screen should light up for you. */
export type Teach = 'move' | 'look' | 'cast' | 'heavy' | 'blink' | 'jump' | 'target' | 'spell0' | 'special';
type StageId = 'intro' | 'walk' | 'strike' | 'heavy' | 'dash' | 'air' | 'lock' | 'spell' | 'special' | 'ready' | 'trial' | 'face' | 'duel' | 'end';

interface Stage {
  id: StageId;
  say: Line[];
  task?: string;
  need?: number;
  teach?: Teach[];
  /** Said when it's done. */
  well?: Line;
}

export const STAGES: Stage[] = [
  {
    id: 'intro',
    say: [
      ['venn', 'Right, is this everyone? Two of you. Lovely, we might even finish before lunch.'],
      ['venn', 'I’m Venn. I work for the Concord, the people in charge of all the mages. When a nation goes to war, it hires mages from us. Do what I ask, don’t set fire to the audience, and you’ll go home with a license.'],
      ['rook', 'Hi! I’m Perrin. I’ve been up since four, so if I fall over, just step around me.'],
    ],
  },
  { id: 'walk', say: [['venn', 'We’ll start easy. See those lights? Go and stand in them, one after the other.']], task: 'Left thumb moves you. Drag on the right to look around.', need: 3, teach: ['move', 'look'] },
  { id: 'strike', say: [['venn', 'Practice dummies. Somebody spent all week making them, so naturally I’d like you to hit them.'], ['rook', 'You can just hold it down, by the way. It took me ages to work that out.']], task: 'Hold the attack button to land blows.', need: 6, teach: ['cast'] },
  { id: 'heavy', say: [['venn', 'Now a big one. Hold it until it glows, then let go. It’ll break right through a guard.']], task: 'Hold the heavy button until it glows, then let go.', need: 1, teach: ['heavy'], well: ['rook', 'Ow. I felt that from over here.'] },
  { id: 'dash', say: [['rook', 'If something nasty’s coming, don’t stand there being brave. Get out of the way. That’s what I do.']], task: 'Flick your left thumb, or tap the dash button.', need: 2, teach: ['blink'] },
  { id: 'air', say: [['venn', 'Now jump, and hit something on the way down. It does count, I checked.']], task: 'Tap jump, then attack in the air.', need: 1, teach: ['jump', 'cast'] },
  { id: 'lock', say: [['venn', 'Pick one and keep your eyes on it, then swap to another. You’ll be glad of this when there are forty of them.']], task: 'Tap the lock button. Then flick the view sideways to switch.', need: 2, teach: ['target'] },
  { id: 'spell', say: [['venn', 'Go on then, let’s see a spell. Anything you like. Well, not at me.']], task: 'Cast a spell. It costs mana, which comes back by itself.', need: 1, teach: ['spell0'] },
  { id: 'special', say: [['venn', 'Every weapon has one really ridiculous thing it can do. You’d normally have to earn it, but I’ve filled yours up.']], task: 'Use your special move.', need: 1, teach: ['special'], well: ['rook', 'Whoa! I hope I never have to fight you.'] },
  { id: 'ready', say: [['venn', 'Good. The next lot do hit back, I’m afraid. Perrin, go and give them a hand, would you?'], ['rook', 'Coming! You start on the left, I’ll start on the right, and we’ll meet in the middle.']] },
  { id: 'trial', say: [], task: 'Beat the practice golems. They hit back.', need: 7, well: ['venn', 'Very nice, both of you. Nobody’s even bleeding.'] },
  {
    id: 'face',
    say: [
      ['venn', 'Last bit, and then I can have my lunch. You two have to fight each other. I know. I don’t write the rules.'],
      ['rook', 'I’m not going to go easy on you, all right? I need this license. My village burned down, so I haven’t got a home to go back to.'],
    ],
  },
  { id: 'duel', say: [], task: 'Beat Perrin Rook.' },
  {
    id: 'end',
    say: [
      ['rook', 'All right, all right, I’m done! That was brilliant. Where did you learn to do that?'],
      ['rook', 'Venn, can I ask you something? Soldiers from Aurelia burned down my village. Why did they do it? Nobody will ever tell me.'],
      ['venn', 'Oh, that was a long time ago, Perrin. Come on, let’s get you two your licenses. Don’t worry about the small print. Nobody ever reads it.'],
      ['venn', 'Nobody reads the old charter on the wall behind me, either. Emeric Lorne wrote that three hundred years ago, when he founded this city. I walk past it every day.'],
    ],
  },
];

/** The first time Rook tries each thing on you: what to do about it. */
const ANSWER: Partial<Record<RookMove, string>> = {
  lunge: 'A line on the ground: dash out of it.',
  flurry: 'Two thrusts, then a wide sweep. Back away, then hit back.',
  bolts: 'Lightning lands in the rings. Keep moving.',
  leap: 'Get out of the big ring before the landing.',
  guard: 'Rook is guarding. A heavy blow breaks it.',
};
const FELL: string[] = ['Oh no, are you all right? Take your time, I’ll wait.', 'You keep leaving your left side open. Come on, have another go.', 'We can stop for a minute if you want. No? All right then.'];

export interface Exam {
  stage: number;
  /** Seconds into it; how much of it is done. */
  t: number;
  count: number;
  /** What's being said, and for how much longer; what's to be said after. */
  line: Line | null;
  lineLeft: number;
  /** They've pressed Next on it. */
  read: boolean;
  queue: Line[];
  /** It's done, and the next is about to start. */
  leaving: number;
  rook: Unit;
  dummies: Unit[];
  foes: Unit[];
  waves: number;
  /** The light to walk to. */
  mark: { x: number; z: number } | null;
  /** Where Venn stands (the scene walks them there). */
  venn: { x: number; z: number };
  /** A word on what Rook is doing, and how long it stays up. */
  hint: string;
  hintLeft: number;
  falls: number;
  /** How things were a step ago, to see what you've just done. */
  was: { dealt: number; casts: number; blink: number; lock: number | null; surge: number; dealtAt: number };
  over: boolean;
}

/** What the exam may ask of the sim. */
export interface ExamKit {
  /** Whether you carry any spell at all. */
  spells: boolean;
  spawn(kind: UnitKind, x: number, z: number, name: string, dummy: boolean): Unit;
  remove(units: Unit[]): void;
  light(x: number, z: number): void;
  puff(x: number, z: number): void;
  lock(u: Unit | null): void;
}

export const EXAM_START = { x: 0, z: 15 };
export const ROOK_START = { x: 3.4, z: 5.5 };
/** Out of the ring's middle: nobody goes past this. */
export const EXAM_RING = 27;
const LIGHTS = [{ x: 8, z: 3 }, { x: -8, z: -3 }, { x: 0, z: -3 }];
const POST = { x: 13, z: -5 };
const ROOKS = { x: 14.8, z: -7.1 };

export const makeExam = (rook: Unit): Exam => ({
  stage: 0,
  t: 0,
  count: 0,
  line: null,
  lineLeft: 0,
  read: false,
  queue: [...STAGES[0].say],
  leaving: 0,
  rook,
  dummies: [],
  foes: [],
  waves: 0,
  mark: null,
  venn: { x: -3.4, z: 5 },
  hint: '',
  hintLeft: 0,
  falls: 0,
  was: { dealt: 0, casts: 0, blink: 0, lock: null, surge: 0, dealtAt: 0 },
  over: false,
});

export const stageOf = (e: Exam): Stage => STAGES[e.stage];
/** Long enough to be read. */
export const reading = (text: string) => 1.5 + text.length * 0.043;

function say(e: Exam, ...lines: Line[]) {
  e.queue = lines;
  e.line = null;
  e.lineLeft = 0;
  e.read = false;
}
/** On to the next thing being said. */
export function hurry(e: Exam) {
  e.read = !!e.line;
}
/** Whether what's said waits to be read, with you stood still for it. (Not in the middle of a fight: that passes by itself.) */
const waits = (e: Exam) => stageOf(e).id !== 'duel' && (stageOf(e).id !== 'trial' || e.leaving > 0);
/** You've only just done it: a moment to see it land, before anybody says anything. */
const landing = (e: Exam) => e.leaving > 1e-6 && !!stageOf(e).need;
/** What's being said, or is just about to be. */
const saying = (e: Exam) => e.line ?? (landing(e) ? null : (e.queue[0] ?? null));
/** They're talking to you: nothing you press moves you until you've heard them. */
export const heeding = (e: Exam) => !e.over && waits(e) && !!saying(e);

const living = (list: Unit[]) => list.filter((u) => u.state !== 'dead').length;

/** Rook has shown you something new. */
export function warn(e: Exam, move: RookMove | null) {
  const text = move && ANSWER[move];
  if (!text) return;
  e.hint = text;
  e.hintLeft = 5;
}

/** You'd have fallen. Nobody dies in the ring: you're let up, and it goes on. */
export function fell(e: Exam, sim: Sim, stats: BattleStats) {
  const p = sim.player;
  p.safe = 2.5;
  if (stageOf(e).id !== 'duel') {
    p.hp = stats.maxHp * 0.6;
    say(e, ['venn', 'Up you get. Out there a portal would have grabbed you by now, but in here you’ve only got me.']);
    return;
  }
  p.hp = stats.maxHp;
  p.mana = stats.maxMana;
  say(e, ['rook', FELL[Math.min(e.falls, FELL.length - 1)]]);
  e.falls++;
  // They have the better of it, and know it: a step back, and a little less behind the next one.
  const m = e.rook.rook!;
  m.ease = Math.max(0.45, m.ease * 0.8);
  m.bolts = [];
  Object.assign(m, { move: 'rest', wait: 2.6, t: 0 });
  Object.assign(e.rook, { hp: Math.min(e.rook.maxHp, e.rook.hp + e.rook.maxHp * 0.12), state: 'move', timer: 0, leap: 0, brace: 0 });
}

function enter(e: Exam, sim: Sim, stats: BattleStats, kit: ExamKit) {
  const s = stageOf(e);
  const r = e.rook;
  const m = r.rook!;
  e.t = e.count = e.leaving = 0;
  e.hint = '';
  e.mark = null;
  say(e, ...s.say);
  if (s.id === 'walk') {
    e.mark = LIGHTS[0];
    kit.light(LIGHTS[0].x, LIGHTS[0].z);
    m.home = POST;
    e.venn = { x: -9, z: 6 };
  } else if (s.id === 'strike') {
    e.dummies = [kit.spawn('soldier', 0, -10, 'Construct', true), kit.spawn('soldier', -5, -12, 'Construct', true), kit.spawn('soldier', 5, -12, 'Construct', true), kit.spawn('soldier', ROOKS.x, ROOKS.z, 'Construct', true)];
    // (The last of them is Rook's: they get on with their own while you do yours.)
    m.role = 'post';
    m.mark = ROOKS;
    for (const u of e.dummies) kit.puff(u.x, u.z);
  } else if (s.id === 'lock') kit.lock(null);
  else if (s.id === 'ready') {
    for (const u of e.dummies) kit.puff(u.x, u.z);
    kit.remove(e.dummies);
    e.dummies = [];
    m.role = 'still';
    m.home = { x: 4, z: 6 };
    m.mark = { x: 0, z: -14 };
    e.venn = { x: -28.2, z: 4 };
  } else if (s.id === 'trial') {
    m.role = 'ally';
    e.waves = 1;
    e.foes = [];
    for (let i = 0; i < 6; i++) e.foes.push(kit.spawn(i === 5 ? 'archer' : 'soldier', -10 + i * 4, -15 - (i % 2) * 3, 'Construct', false));
    for (const u of e.foes) kit.puff(u.x, u.z);
  } else if (s.id === 'face') {
    kit.remove(e.foes);
    m.role = 'still';
    m.home = { x: 0, z: -7 };
    r.hp = r.maxHp;
    r.target = null;
  } else if (s.id === 'duel') {
    r.team = 1;
    r.hp = r.maxHp;
    Object.assign(m, { role: 'duel', move: 'rest', wait: 1, t: 0 });
    sim.player.hp = stats.maxHp;
    sim.player.mana = stats.maxMana;
    kit.lock(r);
  } else if (s.id === 'end') {
    r.team = 0;
    Object.assign(r, { state: 'move', timer: 0, brace: 0, leap: 0, stun: 0, burn: 0, slow: 0, hp: r.maxHp * 0.3 });
    m.role = 'still';
    m.bolts = [];
    m.home = { x: r.x, z: r.z };
    kit.lock(null);
  }
  const p = sim.player;
  e.was = { dealt: sim.battle!.report.dealt, casts: p.casts, blink: p.blinkCd, lock: sim.lock, surge: p.surge, dealtAt: 0 };
}

/** A step of it. Returns true once it's over. */
export function stepExam(e: Exam, sim: Sim, stats: BattleStats, dt: number, kit: ExamKit): boolean {
  if (e.over) return false;
  const p = sim.player;
  const s = stageOf(e);
  e.t += dt;
  e.hintLeft = Math.max(0, e.hintLeft - dt);

  // --- What's being said.
  if (e.line && (e.read || ((e.lineLeft -= dt) <= 0 && !waits(e)))) e.line = null;
  e.read = false;
  if (!e.line && e.queue.length && !landing(e)) {
    e.line = e.queue.shift()!;
    e.lineLeft = reading(e.line[1]);
  }

  // Everyone facing whoever they're talking to.
  const m = e.rook.rook!;
  if (m.role === 'still') m.mark = { x: p.x, z: p.z };

  // --- What you've done since the last step.
  const w = e.was;
  const cast = p.casts !== w.casts ? p.castWhat : '';
  const dealt = sim.battle!.report.dealt;
  let done = 0;
  if (s.id === 'walk' && e.mark && Math.hypot(p.x - e.mark.x, p.z - e.mark.z) < 2.4) {
    done = 1;
    kit.puff(e.mark.x, e.mark.z);
    e.mark = LIGHTS[e.count + 1] ?? null;
  } else if (s.id === 'strike' && dealt > w.dealt && e.t - w.dealtAt > 0.15) {
    done = 1;
    w.dealtAt = e.t;
  } else if (s.id === 'heavy' && cast.startsWith('heavy.')) done = 1;
  else if (s.id === 'dash' && p.blinkCd > w.blink) done = 1;
  else if (s.id === 'air' && cast.startsWith('air.')) done = 1;
  else if (s.id === 'lock' && sim.lock !== null && sim.lock !== w.lock) done = 1;
  else if (s.id === 'spell' && (cast in SPELLS || !kit.spells)) done = 1;
  else if (s.id === 'special' && w.surge >= 1 && p.surge < 1) done = 1;
  if (s.id === 'trial') {
    if (e.waves === 1 && living(e.foes) <= 1) {
      // The last of them down to one, and here's the big one.
      e.waves = 2;
      const u = kit.spawn('brute', 0, -17, 'Great Construct', false);
      kit.puff(u.x, u.z);
      e.foes.push(u);
      say(e, ['venn', 'Oh, and there’s a big one. Sorry, I should have said.']);
    }
    e.count = e.foes.length - living(e.foes);
  } else e.count = Math.min(s.need ?? 0, e.count + done);
  Object.assign(w, { dealt, casts: p.casts, blink: p.blinkCd, lock: sim.lock, surge: p.surge });

  // (Until the fighting starts, nothing runs short.)
  if (e.stage < STAGES.findIndex((q) => q.id === 'trial')) {
    p.mana = stats.maxMana;
    p.hp = stats.maxHp;
    p.surge = s.id === 'special' && !e.leaving ? 1 : 0;
    w.surge = p.surge;
  }
  if (m.role === 'ally') e.rook.hp = Math.max(e.rook.hp, e.rook.maxHp * 0.25);

  // --- On to the next.
  const talked = !e.line && !e.queue.length;
  const passed = s.id === 'duel' ? e.rook.hp <= e.rook.maxHp * 0.08 : s.need ? e.count >= s.need : talked;
  if (!passed && !e.leaving) return false;
  if (!e.leaving) {
    if (s.id === 'end') {
      e.over = true;
      return true;
    }
    // (Done before they'd finished reading what to do: that stays, and this is said after it.)
    if (s.well && s.id === 'trial') say(e, s.well);
    else if (s.well) e.queue.push(s.well);
    // (A moment to see it land; or none, if it was only talk.)
    e.leaving = s.id === 'duel' ? 0.6 : s.need ? 0.9 : 0.01;
    if (s.id === 'duel') Object.assign(m, { role: 'still', bolts: [], home: { x: e.rook.x, z: e.rook.z } });
  }
  // Nobody's moved on until they've read what's been said.
  e.leaving = Math.max(1e-6, e.leaving - dt);
  if (e.leaving > 1e-6 || (s.id !== 'duel' && (e.line || e.queue.length))) return false;
  e.stage++;
  enter(e, sim, stats, kit);
  return false;
}

/** What the screen shows of it. */
export interface ExamView {
  who: string | null;
  color: string;
  text: string;
  /** It stays up until they go on (see `heeding`). */
  waits: boolean;
  task: string | null;
  count: number;
  need: number;
  /** Done: about to move on. */
  done: boolean;
  teach: Teach[];
  hint: string | null;
  /** Rook's health (0 to 1) while you're fighting them. */
  foe: number | null;
  /** How far through the whole of it. */
  part: number;
  parts: number;
  /** The fight's begun: more than practice. */
  fight: 'none' | 'trial' | 'duel';
}
export function examView(e: Exam): ExamView {
  const s = stageOf(e);
  const line = saying(e);
  const done = e.leaving > 0 && !!s.need;
  const talk = STAGES.slice(0, e.stage + 1).filter((q) => q.need || q.id === 'duel').length;
  return {
    who: line ? SPEAKER[line[0]].name : null,
    color: line ? SPEAKER[line[0]].color : '',
    text: line ? line[1] : '',
    waits: heeding(e),
    task: s.task ?? null,
    count: e.count,
    need: s.need ?? 0,
    done,
    teach: done ? [] : (s.teach ?? []),
    hint: e.hintLeft > 0 ? e.hint : null,
    foe: s.id === 'duel' ? Math.max(0, Math.round((e.rook.hp / e.rook.maxHp) * 100) / 100) : null,
    part: talk,
    parts: STAGES.filter((q) => q.need || q.id === 'duel').length,
    fight: s.id === 'duel' ? 'duel' : s.id === 'trial' ? 'trial' : 'none',
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// What it conjures.

const GOLD = '#ffd878';
/** The light you're to walk to: it goes on to the next as you reach it, and out after the last. */
defineAct('exam.light', 600, () => {
  const at = st.sim.battle?.exam?.mark;
  if (!at) {
    st.c.t = st.c.dur;
    return;
  }
  const y = ground(at.x, at.z);
  const beat = 0.5 + 0.5 * Math.sin(st.t * 4);
  prop(0, 'circle', at.x, y + 0.1, at.z, 1.9 + 0.15 * beat, 0.9, GOLD);
  prop(1, 'pillar', at.x, y, at.z, 0.9, 0.45 + 0.2 * beat, GOLD).h = 7;
  if (Math.floor(st.t * 5) !== Math.floor((st.t - st.dt) * 5)) motes(at.x, at.z, 1.7, 2, Math.floor(st.t * 5), GOLD, 2.4);
});
/** Something conjured, or put away again. */
defineAct('exam.puff', 0.6, () => {
  const { ax: x, ay: y, az: z } = st.c;
  if (on(0)) {
    sound('appear', x, z, 40, 0.6);
    ringOut(x, z, 0.4, 4.5, 0.4, { color: GOLD });
    sparks(x, y + 1, z, 14, 5, { life: 0.5, size: 0.24, color: '#fff6da', fadeTo: GOLD, gravity: -1, drag: 3 });
    light(x, y + 1.4, z, 4, 9, 0.4, GOLD);
  }
  beats(0, 0.2, 3, (i) => card({ tile: 'smoke', x, y: y + 0.5 + i * 0.6, z, size: 1.7, grow: 1.6, life: 0.45, rot: i * 2, color: '#ffe9bd', alpha: 0.5 * (1 - seg(0, 0.6)) }));
});
