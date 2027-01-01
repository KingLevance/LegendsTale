/* Glue between the real-time world and the game rules: each frame it steps the simulation with the hero's current
   stats and loadout, and turns what happened into reducer actions or callbacks for the screen. */
import type { BoonId } from '../engine/climb';
import { ELEMENT_COLOR, SPELLS, STAFFS } from '../engine/content';
import { hangsAt } from '../engine/feather';
import { battleStats, BattleStats, rankOf, scrollFor } from '../engine/game';
import { nightLabel } from './night';
import { COUNTER_Z } from './petroom';
import { siegeLabel } from './siege';
import { causeLabel } from './cause';
import { hushed, stalkLabel } from './stalk';
import { TINT } from './mind';
import { dashless, kingFights, kingLabel } from './king';
import { sunderLabel } from './sunder';
import { type Goal, trackedGoal } from '../engine/goal';
import { type Catch, powerOf, reedWaiting, rollCatch } from '../engine/fishing';
import { ARRIVES, DOCK_YAW, dockAt, pressing, SPOT } from './fishing';
import { lessonFor } from '../engine/forms';
import type { WeatherId } from '../engine/weather';
import { testing } from '../engine/testing';
import { hobAbout, petWaiting, waiting } from '../engine/quests';
import { type Way, wayOf } from './guide';
import type { Ending } from '../engine/after';
import { inCells, type Inmate } from '../engine/cells';
import { callerDue, cellsWaiting, choosing, climbing, type Path, rivalFor, rookInTown, storyOf, towerWaiting, vennWaiting } from '../engine/story';
import { seated } from '../engine/tower';
import type { Fit } from '../engine/affinity';
import { PET_KINDS, type PetKind, petWith } from '../engine/pets';
import { petsIn } from '../engine/petroom';
import { SPELL_ICON, weaponIcon } from '../ui/icons';
import type { Action, ContractDef, Element, GameState, Hero, Loadout, SpellId, StairRun } from '../engine/types';
import { cellAt, CELLAR_GATE, DESK_Z, doorOf, HALL_R, NEIGHBOR, type Station, VENN_AT } from './arena';
import { CHARGE_FULL } from './arms2';
import { BLOODS, LOT, type Blood } from './blood';
import { BLOOD_CUT, READ } from './moves15';
import { lean, WEIGHING } from './scales';
import { DRAW } from './spells6';
import { propsOf } from './ready';
import { examView, heeding, hurry, type ExamView } from './exam';
import { awaits, hurryRival, rivalView, type RivalView } from './rival';
import { clampCamera, makeInput } from './input';
import type { Look } from './scene';
import { SHADE_AGAIN, steepedBy } from './shade';
import { cutDef } from './cutaway';
import { duetBy } from './duets';
import { FIRST_SIGHT, SIGHT } from './firstsight';
import { type ClimbView, climbLabel, climbView } from './climb';
import { huntLabel, huntTalk, huntView, hurryHunt, lastWords } from './hunt';
import type { Marked } from './plate';
import { dealWays } from './arrivals';
import { bringPet, canPay, closeTo, fedPet, fuss, setWaiting, aimTarget, TICKETS, dashesLeft, depart, deploy, duelFoe, type Pop, inYard, lieDown, lockedUnit, makeBattleSim, makeExamSim, makeHubSim, makeLodgeSim, makePetroomSim, makeRoomSim, makeSchoolSim, makeStudySim, makeTowerSim, makeCellarSim, makeCellsSim, unseal, rookLeaves, seatPets, setLock, Sim, specialFor, step, Unit } from './sim';
import { choose, standsAt, tilts } from './zoom';

/** (`from`: just come out of that school.) */
/** What's marked, on the way to your desk, or Perrin's door, or Mrs. Tansy: Lantern House itself, and then whatever's in it. */
const indoorsAt = (who?: string): Record<string, 'step'> => (who === 'tansy' ? { lodge: 'step', tansy: 'step' } : who === 'desk' ? { lodge: 'step', mine: 'step', desk: 'step' } : who === 'door' ? { lodge: 'step', door: 'step' } : who === 'study' ? { lodge: 'step', study: 'step', host: 'step' } : who === 'tuck' ? { lodge: 'step', petroom: 'step', tuck: 'step' } : {});

export type Mode = { kind: 'hub'; from?: Element | 'tower' | 'lodge' | 'cells' } | { kind: 'lodge'; from?: 'room' | 'study' | 'pets' } | { kind: 'pets' } | { kind: 'room' } | { kind: 'study' } | { kind: 'school'; school: Element } | { kind: 'tower'; from?: 'cellar' } | { kind: 'cellar' } | { kind: 'cells'; asking?: boolean } | { kind: 'exam'; seed: number } | { kind: 'battle'; contract: string; seed: number; other?: boolean; from?: number; run?: StairRun; level?: number };

/** What the HUD shows, read a few times a second. */
/** Whether the frame-rate readout is showing: tap the health panel in battle to bring it up or put it away. */
let perfShown = false;
export function togglePerf() {
  perfShown = !perfShown;
}
export const perfOn = () => perfShown;

/** Which of the eight is going by, so far through the roll (0 to 1). */
const passing = (k: number): Blood => BLOODS[Math.floor(16 * (1 - (1 - Math.min(1, k)) ** 2)) % 8];
/** The draw of your own that's under way: going by, or up. (For the rare ones the world's stopped: see moves15.ts.) */
function drawnNow(sim: Sim): { up: boolean; type: Blood } | null {
  const cut = sim.cut && BLOODS.findIndex((k) => BLOOD_CUT[k] === sim.cut!.id);
  const [n, t, up, stay] = sim.cut ? [cut!, sim.cut.t, READ.up, 1.7] : ((a) => [a ? (a.c.count ?? 0) : -1, a?.c.t ?? 0, DRAW, 2] as const)(sim.acts?.find((a) => a.id === 'blooddraw'));
  if (n < 0 || t >= up + stay) return null;
  return { up: t >= up, type: t >= up ? BLOODS[n] : passing(t / up) };
}

export interface HudSnapshot {
  /** In Magacia's training yard. */
  yard: boolean;
  /** The frame-rate readout, when it's switched on. */
  perf: string | null;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  /** How hard the weapon rings with the spells carried: 0 to 3. */
  resonance: number;
  /** How many slices the souls in the Demon Sword are still good for (0: none). */
  slices: number;
  /** What's in the Demon Sword, of 100 (-1: it's not in hand, or there's no fight on); and whether its wings are feeding on you. */
  souls: number;
  bled: boolean;
  /** At the end of the Sky Dock with a rod: what the button does just now (nothing, for a moment: `idle`), and how the last cast went. */
  fishing: { does: 'cast' | 'wait' | 'pull' | 'idle'; coming: boolean; miss: 'early' | 'late' | null; got: Catch | null; n: number } | null;
  /** Seconds left of Windborne (0: none). */
  winged: number;
  /** What's stored for your next spell of shadow (0.4: four tenths more), down in your own or just up out of it. */
  steeped: number;
  /** You're about as your own shadow, and the same button would bring you up. */
  under: boolean;
  /** How much there is on Holdfast's ball (0: nothing). */
  iron: number;
  /** What the mirror has taken in and not given back (0: nothing). */
  stored: number;
  /** The heavy blow being held is wound all the way. */
  charged: boolean;
  shield: number;
  /** 0 ready .. 1 just used, per spell slot; and for blink. */
  spellCd: [number, number, number];
  spellReady: [boolean, boolean, boolean];
  /** The spells on the three buttons now, and how many are on the wheel in all. */
  spells: (SpellId | null)[];
  wheel: number;
  /** How strong you are at the moment, with whatever you've picked up on the Stair. */
  power: number;
  /** Round the wheel: the spell just before the three on the buttons and the one just after, and how far it's turned. */
  peek: [SpellId | null, SpellId | null];
  turn: number;
  /** How far off the next dash is, with none to spend (0: there's one); how many there are, and out of how many. */
  blinkCd: number;
  dashes: [number, number];
  down: number;
  lives: number;
  tickets: [number, number] | null;
  reserves: number;
  points: { owner: -1 | 0 | 1; progress: number }[];
  wave: number;
  waves: number;
  foesLeft: number;
  kills: number;
  loot: number;
  /** The harm you've done this contract (brought up to date twice a second, not at every blow). */
  dealt: number;
  feed: string[];
  near: Station | null;
  /** Lying on your bed. */
  lying: boolean;
  over: boolean;
  /** The foe you're locked on to. */
  lock: { name: string; element?: Element } | null;
  /** ...or whoever you're only facing, if they're made of anything in particular. */
  facing: { name: string; element: Element } | null;
  /** Travelling by portal: no fighting (and the controls step aside) until you've landed. */
  travel: 'out' | 'drop' | null;
  /** The mana sword's blade is lit (and drinking mana). */
  lit: boolean;
  /** The opening shot of a first drop and the slow turn after it are playing (letterboxed, no HUD). */
  intro: boolean;
  /** The special move: how full its meter is (ready at 1), its name, and while it plays, its cutaway's count. */
  surge: number;
  special: string;
  /** The last spell or special move used, by name. */
  used: string | null;
  /** The License exam: what's being said and asked of you (see exam.ts). */
  exam: ExamView | null;
  /** Perrin Rook on a contract: what they're saying, and their health in a duel (see rival.ts). */
  rival: RivalView | null;
  /** The siege, or any other fight with a script to it: what to say over it; and which papers are in your hands, if any
      are (see `pagesFor` in engine/records.ts). */
  siege: { label: string | null; reading: string | null } | null;
  /** The last of the Sundering: how far you've pushed it (0 to 1). */
  clash: number | null;
  /** What's coming up in Emeric's hand, or has (see blood.ts). */
  lot: { type: Blood; up: boolean } | null;
  /** The same, in yours. */
  drawn: { type: Blood; up: boolean } | null;
  /** The Scales of Truth, while they're weighing you: how they lean (-1 against you, to 1), and seconds to the verdict. */
  scales: { lean: number; left: number } | null;
  /** How many of them have a parasite of yours in them, and what it's brought you. */
  feast: { on: number; atk: number; def: number } | null;
  /** The weather there is, and how long there is of it. */
  weather: { id: WeatherId; left: number } | null;
  /** The King's beaten, and what happens next is up to you. */
  choosing: Path | null;
  /** The King's Stair: what there is to pick from, between one step and the next. */
  climb: ClimbView | null;
  /** One of the King's pages, to be read; and you're being shown his tower. */
  page: number | null;
  tower: boolean;
  /** It's gone dark, for a moment (see stalk.ts). */
  dark: boolean;
  /** There may be an arrow here to put away; and what it says under it, while it's shown. */
  guides: boolean;
  way: string | null;
  /** There's nobody to fight: you're following somebody. */
  sneaking: boolean;
  /** What's to be heard, where it isn't what any fight has (see play.tsx). */
  mood: 'memory' | 'sundering' | 'boss' | 'sneak' | 'king' | 'king2' | 'king3' | null;
  /** Nothing to attack with, just now; and what the whole picture's washed with (see mind.ts). */
  unarmed: boolean;
  /** Nowhere to dash to, and nothing to dash from (see `dashless`). */
  noDash: boolean;
  tint: string | null;
  /** The spell just read off a scroll, for as long as the news of it shows. */
  scroll: SpellId | null;
  /** Another spell that could come in on the one that's playing: on its button (-1: it's round the wheel), for so many seconds more;
   *  and whether you've said so (see duets.ts). */
  duet: { key: string; icon: string; name: string; who?: string; slot: number; seconds: number; taken: boolean }[] | null;
  /** Perrin's on this job with you, on your side (see together.ts). */
  beside: boolean;
  cut: { key: number; icon: string; name: string; note?: string; combo?: boolean; spell: boolean; color: string; dur: number; hits: number; dealt: number; total: boolean } | null;
}

/** Where a point in the world lands on screen (0..1 across and down), or null if it's behind the camera. */
/** A damage number, where it shows on the screen. */
export interface ScreenPop {
  x: number;
  y: number;
  amount: number;
  kind: 'dealt' | 'kill' | 'taken' | 'soak' | 'word';
  element: string;
  /** What it says, if it isn't a number. */
  word?: string;
  /** Strong, or weak; and whether to say so. */
  fit?: Fit;
  say?: boolean;
  /** Off to one side of there. */
  beside?: boolean;
}

export type Projector = (x: number, y: number, z: number) => { x: number; y: number } | null;

/** How far (as a share of the screen's height) a tap can land from a foe and still pick it. */
const TAP_SLACK = 0.045;
/** The camera turns to keep a locked foe within this many radians of straight ahead. */
const LOCK_CONE = 0.08;
/** Seconds after your finger last turned the camera before it's steered for you again: locked on, and not. */
const LOCK_HOLD = 0.25;
const LOOK_HOLD = 0.7;
/** And how long that takes to come back in. */
const LOOK_BACK = 0.35;
/** How fast a drag is paid out (a share a second: within about two frames). */
const LOOK_EASE = 34;
/** The stick pushed right over turns the camera this fast (radians a second), so a run can be steered with one thumb;
    and pushed less than this far over, not at all. */
const STICK_TURN = 1.35;
const STICK_SLACK = 0.22;
/** A lock is taken on someone within this many metres. */
const LOCK_REACH = 44;
/** Within this many radians of the middle of the view, a foe's on the screen. */
const IN_VIEW = 0.8;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** A new run of luck. */
const anew = () => Math.floor(Math.random() * 1e9);

/** The story's own music: the King's memories and his tombs, the hour's truce, both armies (or a fire) all round you, and
    going about where you're not to be seen. */
export function moodOf(b: Sim['battle']): HudSnapshot['mood'] {
  if (b?.king) {
    // (More to it each time there's more to him; and quiet, once it's over.)
    const { stage, phase } = b.king;
    if (['mind', 'wake', 'rest', 'kneel', 'choose', 'after', 'done'].includes(stage)) return 'memory';
    return stage === 'face' || phase === 3 ? 'king3' : stage === 'pour' || phase === 2 ? 'king2' : 'king';
  }
  if (b?.night?.kind === 'records') return 'sneak';
  // (Till you're done with going unseen: and then something quiet, for what's said. Never nothing at all: after the
  // sneaking music, silence sounds like something's broken.)
  if (b?.cause?.stage === 'hunt') return 'sneak';
  if (b?.cause && ['held', 'after', 'done'].includes(b.cause.stage)) return 'memory';
  if (b?.stalk) return b.stalk.stage === 'fight' ? 'boss' : ['stone', 'talk', 'after', 'done'].includes(b.stalk.stage) ? 'memory' : 'sneak';
  if (b?.night?.kind === 'embers') return 'sundering';
  if (b?.night?.kind === 'tombs') return b.night.stage === 'keeper' ? 'boss' : 'memory';
  const s = b?.siege;
  if (s?.day !== 2) return null;
  return s.stage === 'duel' ? 'boss' : s.turned && s.stage !== 'yield' && s.stage !== 'out' ? 'sundering' : 'memory';
}

export class WorldRuntime {
  readonly sim: Sim;
  readonly input = makeInput();
  /** The foe under the crosshair, for the scene's aim ring. */
  aim: Unit | null = null;
  /** While a shop or the board is open, the world holds still. */
  paused = false;
  /** How the hero should look: the scene picks up a new one (by its version) on the next frame. */
  look: Look | null = null;
  lookVersion = 0;
  /** In the wardrobe: the world holds still but the hero keeps moving, faced by the camera and framed to one side
      (`shift`, a share of the screen) to make room for the panel. */
  posing = false;
  /** What's being followed, and whether they want an arrow to it. */
  private goal: Goal | null = null;
  /** They've a new shape to try out on a dummy (see engine/forms.ts). */
  private trying = false;
  private guided = true;
  /** Where the arrow points, if there is one just now. */
  way(): Way | null {
    return this.guided && !this.posing ? wayOf(this.sim, this.goal) : null;
  }
  shift: number | null = null;
  private savedCamera: { yaw: number; pitch: number; distance: number } | null = null;
  private stats: BattleStats;
  loadout: Loadout;
  /** The loadout as the battle sees it: the three spells turned up on the wheel in its three slots. */
  private view: Loadout;
  /** How far the wheel is turned, and when each spell off the buttons will be ready again (by the battle's clock). */
  private turn = 0;
  private readyAt = new Map<SpellId, number>();
  private spellCooldowns: [number, number, number] = [1, 1, 1];
  private project: Projector | null = null;
  private aspect = 1;
  /** How fast the camera is being turned for you just now (radians a second). */
  private turning = 0;
  /** Something the camera is to come round to, and for how much longer. */
  private watch: { x: number; z: number; time: number } | null = null;
  /** You've told Perrin what you're going to do: they don't hang about. */
  private told = false;
  /** Called once you're through Magacia's portal. */
  private onDeparted: (() => void) | null = null;

  constructor(
    readonly mode: Mode,
    state: GameState,
    private dispatch: (a: Action) => void,
    private onInteract: (station: Station) => void,
  ) {
    this.hero = state.hero;
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    this.view = { ...this.loadout, spells: [null, null, null] };
    this.sim = mode.kind === 'hub' ? makeHubSim(this.stats, rookInTown(state.hero), mode.from, anew(), hobAbout(state.hero, rankOf(state.hero)), vennWaiting(state.hero)) : mode.kind === 'school' ? makeSchoolSim(this.stats, mode.school, anew()) : mode.kind === 'tower' ? makeTowerSim(this.stats, seated(state.hero), anew(), !!storyOf(state.hero).ending, mode.from, climbing(state.hero)) : mode.kind === 'cells' ? makeCellsSim(this.stats, { inside: inCells(state.hero), over: !!storyOf(state.hero).ending, asking: !!mode.asking }, anew()) : mode.kind === 'cellar' ? makeCellarSim(this.stats, storyOf(state.hero).cellar === 'open', anew()) : mode.kind === 'lodge' ? makeLodgeSim(this.stats, !state.hero.housed && rookInTown(state.hero), mode.from, anew()) : mode.kind === 'room' ? makeRoomSim(this.stats, anew()) : mode.kind === 'study' ? makeStudySim(this.stats, anew(), vennWaiting(state.hero), callerDue(state.hero)) : mode.kind === 'pets' ? makePetroomSim(this.stats, anew()) : mode.kind === 'exam' ? makeExamSim(mode.seed, this.stats) : makeBattleSim(mode.contract, mode.seed, this.stats, rivalFor(state.hero, mode.contract, mode.seed, mode.other), scrollFor(state.hero, mode.contract, mode.seed), mode.from, !mode.other && hangsAt(state.hero, mode.contract), mode.run, mode.level);
    if (testing(state.hero)) this.sim.lots = 0;
    if (this.sim.battle?.climb) this.sim.battle.climb.read = state.hero.pages ?? 0;
    this.pets(state.hero);
    this.kit(state.hero);
    this.turnUp();
    // Out of a school's door, looking across the plaza.
    if (mode.kind === 'hub' && mode.from) {
      const p = this.sim.player;
      p.yaw = Math.atan2(-p.x, -p.z);
      this.input.camYaw = Math.atan2(p.x, p.z);
    }
    // You arrive by portal over a fight that's already started.
    if (mode.kind === 'battle') deploy(this.sim, this.stats, this.view, dealWays(), this.input);
  }

  /** Who's with you; and, in the city, who's waiting to be. */
  private pets(hero: Hero) {
    const { sim } = this;
    const was = sim.pet;
    const waits = sim.arena.kind === 'hub' && sim.arena.yard ? (petWaiting(hero)?.pet ?? null) : null;
    const met = sim.meet;
    if ((met?.kind ?? null) !== waits) setWaiting(sim, waits);
    // (Who comes into a fight comes for all of it.)
    seatPets(sim, petsIn(hero), petWith(hero)?.kind ?? null);
    if (!sim.battle || !was) bringPet(sim, petWith(hero), this.stats);
    // (Made friends with: it's the one that was sitting there.)
    if (met && !sim.meet && sim.pet?.kind === met.kind) Object.assign(sim.pet, { x: met.x, z: met.z, y: met.y, yaw: met.yaw, hidden: false, still: 0.01, act: 'joy', acts: 1, actLeft: 1.2 });
    const ate = this.fed && PET_KINDS.find((k) => (hero.pets?.[k] ?? 0) > (this.fed![k] ?? 0));
    if (ate) fedPet(sim, ate);
    this.fed = hero.pets ?? {};
  }
  /** What they've got to fish with. */
  private kit(hero: Hero) {
    this.hero = hero;
    const was = this.sim.tackle;
    const { fishing } = hero;
    if (!fishing || !this.sim.arena.dock) this.sim.tackle = null;
    else if (was?.rod !== fishing.rod || was.lure !== powerOf(fishing).lure) this.sim.tackle = { rod: fishing.rod, lure: powerOf(fishing).lure };
  }
  private hero: Hero;
  /** What came up last, and with which cast. */
  private got: { what: Catch; n: number; at: number } | null = null;
  /** The button, by way of the screen. */
  fish() {
    this.input.interact = true;
  }
  private fishing(): HudSnapshot['fishing'] {
    const { fish: f, near, tackle, council } = this.sim;
    if (!tackle || council || (!f && near?.id !== 'fish')) return null;
    // (Up as long as it takes to read, or till something else comes up.)
    // (Not told before it's in your hands.)
    const since = this.got ? this.sim.time - this.got.at : 0;
    const got = this.got && since > ARRIVES && since < (this.got.what.kind === 'snack' ? 3.2 : 4.6) ? this.got : null;
    return { does: pressing(f ?? null) ?? 'idle', coming: f?.stage === 'wake', miss: (f?.stage === 'miss' && f.why) || null, got: got?.what ?? null, n: got?.n ?? f?.n ?? 0 };
  }
  private fed: NonNullable<Hero['pets']> | null = null;
  /** Make a fuss of whoever's with you (or of that one, in the Pet Room). */
  fuss(kind?: PetKind) {
    fuss(this.sim, kind);
  }
  /** In the Pet Room, you've gone up to one of them; or you've done. */
  goUp(kind: PetKind | null) {
    const { den, player: p } = this.sim;
    if (!den) return;
    den.close = kind;
    const m = closeTo(this.sim);
    if (m) Object.assign(p, { yaw: Math.atan2(m.x - p.x, m.z - p.z), vx: 0, vz: 0 });
  }

  /** The spells carried, round the wheel. */
  private ring(): SpellId[] {
    return this.loadout.spells.filter((s): s is SpellId => !!s);
  }

  /** What the hero's own magic wants made ahead, wherever there's anybody to use it on (see ready.ts). */
  needs() {
    return this.sim.battle || this.sim.units.length ? propsOf(this.loadout.staff, this.ring(), this.firstSight(), this.sim.battle?.rival?.call.side === 'ally') : [];
  }

  /** You're about to be shown the King's Stair for the first time. */
  firstSight() {
    return this.sim.battle?.climb?.read === 0;
  }

  /** Put the three spells the wheel has turned up on the buttons. Each keeps its own cooldown, on the buttons or off. */
  private turnUp() {
    const p = this.sim.player;
    const now = this.sim.time;
    // (One that's off the buttons may have been used from there: see duets.ts.)
    for (const [id, at] of Object.entries(this.sim.aside ?? {}) as [SpellId, number][]) this.readyAt.set(id, at);
    this.view.spells.forEach((id, i) => id && this.readyAt.set(id, now + p.spellCd[i]));
    const ring = this.ring();
    const n = ring.length;
    this.turn = n > 3 ? ((this.turn % n) + n) % n : 0;
    const up = [0, 1, 2].map((i) => (n > 3 ? ring[(this.turn + i) % n] : (ring[i] ?? null)));
    this.view = { ...this.loadout, spells: up };
    up.forEach((id, i) => {
      p.spellCd[i] = id ? Math.max(0, (this.readyAt.get(id) ?? now) - now) : 0;
      this.spellCooldowns[i] = (id && SPELLS[id].cooldown * (1 - this.stats.ease)) || 1;
    });
    this.sim.aside = Object.fromEntries(ring.filter((id) => !up.includes(id)).map((id) => [id, this.readyAt.get(id) ?? 0]));
  }

  /** The spells either side of the three turned up (only with more than three on the wheel). */
  private peek(): [SpellId | null, SpellId | null] {
    const ring = this.ring();
    const n = ring.length;
    return n > 3 ? [ring[(this.turn + n - 1) % n], ring[(this.turn + 3) % n]] : [null, null];
  }

  /** Turn the spell wheel: +1 brings the next spell up onto the buttons, -1 the one before. */
  spin(by: number): boolean {
    if (this.ring().length <= 3 || !by) return false;
    this.turn += by;
    this.turnUp();
    return true;
  }

  /** Magacia: into the guild's portal, then `then` once it has you. */
  depart(then: () => void, to?: ContractDef): boolean {
    if (!depart(this.sim)) return false;
    if (to) this.sim.gate!.to = { biome: to.biome, contract: to.like ?? to.id };
    this.onDeparted = then;
    // Turn the camera to watch from behind as you're pulled in.
    const g = this.sim.gate!;
    this.watch = { x: g.x, z: g.z, time: 1.5 };
    return true;
  }

  /** The screen hands over each new game state so the world uses the hero's current gear. */
  setState(state: GameState) {
    this.sim.lots = testing(state.hero) ? (this.sim.lots ?? 0) : undefined;
    const before = this.loadout;
    this.stats = battleStats(state.hero);
    this.loadout = state.hero.loadout;
    if (!this.sim.battle) this.pets(state.hero);
    this.kit(state.hero);
    this.sim.marks = this.sim.battle ? undefined : { ...(lessonFor(state.hero) && { bim: lessonFor(state.hero) === 'first' ? 'offer' : 'step' }), ...waiting(state.hero, rankOf(state.hero)), ...(choosing(state.hero) && { rook: 'step' }), ...(towerWaiting(state.hero) && { arbiter: 'step' }), ...(cellsWaiting(state.hero) && { cells: 'step' }), ...(vennWaiting(state.hero) && indoorsAt('study')), ...indoorsAt(trackedGoal(state.hero)?.who), ...(reedWaiting(state.hero) && { reed: 'offer' }) };
    this.told = !!storyOf(state.hero).choice;
    this.goal = trackedGoal(state.hero);
    this.trying = state.hero.shaping === 1;
    this.guided = !state.hero.unguided;
    this.turnUp();
    if (this.posing && before !== this.loadout) this.showOff(before);
  }

  setLook(look: Look) {
    this.look = look;
    this.lookVersion++;
  }

  /** The wardrobe opens (the camera comes round to face the hero) or closes (it goes back where it was). */
  pose(open: boolean) {
    const i = this.input;
    const p = this.sim.player;
    if (open && !this.savedCamera) {
      this.savedCamera = { yaw: i.camYaw, pitch: i.camPitch, distance: i.camDistance };
      Object.assign(i, { camYaw: p.yaw, camPitch: 0.1, camDistance: 5.4 });
      this.posing = true;
      this.shift = 0.2;
      p.lit = STAFFS[this.loadout.staff].kind === 'sword';
    } else if (!open && this.savedCamera) {
      Object.assign(i, { camYaw: this.savedCamera.yaw, camPitch: this.savedCamera.pitch, camDistance: this.savedCamera.distance });
      this.savedCamera = null;
      this.posing = false;
      this.shift = null;
      p.lit = false;
    }
  }

  /** Up over the city, to look down on it; or back to where you're standing. */
  survey(on: boolean) {
    this.sim.aloft = on;
  }

  /** Down on your bed, or up off it. */
  lie() {
    lieDown(this.sim);
  }

  /** Up in the tower: they're talking, and this is what's to be seen of it (nothing: they've finished). */
  attend(council: Sim['council']) {
    const p = this.sim.player;
    // (You're at the foot of the table for it, looking up it at the chair.)
    const lodge = this.sim.arena.lodge?.place;
    if (council && this.sim.arena.cellar) {
      // (Up in front of the portal, and a little to one side of it.)
      if (!this.sim.council) Object.assign(p, { x: -0.9, z: CELLAR_GATE.z + 2.5, yaw: Math.atan2(0.9, -2.5), vx: 0, vz: 0 });
      if (council.order === 'open') unseal(this.sim);
    } else if (council && this.sim.arena.cells) {
      // (Back from the bars a way, so it's them the picture's of, and not your hat.)
      const who = this.sim.arena.cells.asking ? 'rime' : (council.view.slice(5) as Inmate);
      const [x, z] = cellAt(who, this.sim.arena.cells.asking ? 3.9 : 3.2, -0.3);
      if (!this.sim.council) Object.assign(p, { x, z, yaw: Math.atan2(x, z), vx: 0, vz: 0 });
    } else if (council?.view === 'slip' || council?.view === 'knock') {
      // (At Perrin's door, near enough to knock on it.)
      const [x, z] = doorOf(NEIGHBOR, HALL_R - (council.view === 'slip' ? 1.75 : 1.2));
      const a = (NEIGHBOR / 12) * Math.PI * 2;
      Object.assign(p, { x, z, yaw: a, vx: 0, vz: 0 });
    } else if (council && this.sim.arena.dock) {
      // (Out on the dock, in front of Reed, however you'd come up.)
      const [x, z] = dockAt(SPOT.along - 4.2, SPOT.side - 3.2);
      const reed = this.sim.arena.stations.find((s) => s.id === 'reed')!;
      if (!this.sim.council) Object.assign(p, { x, z, y: this.sim.arena.heightAt(x, z), yaw: Math.atan2(reed.x - x, reed.z - z), vx: 0, vz: 0 });
      this.sim.fish = null;
    } else if (council && !this.sim.council && lodge === 'study') Object.assign(p, { x: VENN_AT[0] - 3, z: VENN_AT[1] + 3.5, yaw: Math.atan2(3, -3.5), vx: 0, vz: 0 });
    else if (council && !this.sim.council) Object.assign(p, { x: 0, z: lodge === 'room' ? DESK_Z + 1.25 : lodge === 'pets' ? COUNTER_Z + 5.7 : lodge ? 0.4 : 3.9, yaw: Math.PI, vx: 0, vz: 0 });
    // (Off the dock's side of it, looking out to where you'd fish.)
    if (!council && this.sim.council) Object.assign(this.input, { camYaw: (this.sim.arena.dock ? DOCK_YAW : p.yaw) + Math.PI, camPitch: 0.2 });
    this.sim.council = council;
  }

  /** Something new put on in the wardrobe: the hero tries it out (a swing, a page, a spell's gesture). */
  private showOff(before: GameState['hero']['loadout']) {
    const p = this.sim.player;
    const kind = STAFFS[this.loadout.staff].kind;
    p.lit = kind === 'sword';
    let what: string | null = null;
    if (before.staff !== this.loadout.staff) what = kind === 'sword' ? 'sword0' : kind === 'grimoire' ? 'page' : 'staff';
    else {
      const added = this.loadout.spells.find((s) => s && !before.spells.includes(s));
      if (added) what = added;
    }
    if (!what) return;
    p.castWhat = what;
    p.casts++;
  }

  /** The scene tells the runtime how to find things on screen, so a tap can pick a foe. */
  setProjector(project: Projector | null, aspect: number) {
    this.project = project;
    this.aspect = aspect;
  }

  /** A tap on the world at (nx, ny), each 0..1 across the screen: lock on to the foe under it. (On nobody, nothing: a
      lock isn't lost to a stray touch.) */
  tap(nx: number, ny: number): Unit | null {
    const { sim, project } = this;
    // (On what somebody's saying, at the foot of the screen: go on.)
    if ((sim.battle?.rival?.line || sim.battle?.hunt?.line) && ny > 0.74 && nx < 0.7) {
      this.hurryExam();
      return null;
    }
    if (!(sim.battle || inYard(sim)) || !project || sim.player.down > 0) return null;
    let best: Unit | null = null;
    let bs = Infinity;
    for (const u of sim.units) {
      if (u.team !== 1 || u.state === 'dead') continue;
      const dist = Math.hypot(u.x - sim.player.x, u.z - sim.player.z);
      if (dist > LOCK_REACH) continue;
      // Anywhere on the body counts: test its middle, and allow for how big it looks.
      const mid = project(u.x, u.y + u.def.scale * 0.9, u.z);
      const top = project(u.x, u.y + u.def.scale * 1.9, u.z);
      if (!mid || !top) continue;
      const half = Math.max(Math.abs(top.y - mid.y), 0.02);
      const gap = Math.hypot((mid.x - nx) * this.aspect, mid.y - ny);
      if (gap > half + TAP_SLACK) continue;
      const score = gap + dist * 0.002;
      if (score < bs) {
        bs = score;
        best = u;
      }
    }
    if (best) setLock(sim, best.uid);
    return best;
  }

  unlock() {
    setLock(this.sim, null);
  }

  /** Everyone who could be locked on to, how far off each is, and how far round from the middle of the view (> 0: to the
      left). */
  private marks() {
    const { sim } = this;
    if (!(sim.battle || inYard(sim)) || sim.player.down > 0 || sim.player.travel) return [];
    const p = sim.player;
    const yaw = this.input.camYaw;
    return sim.units
      .filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < LOCK_REACH)
      .map((u) => ({ u, d: Math.hypot(u.x - p.x, u.z - p.z), off: wrap(Math.atan2(-(u.x - p.x), -(u.z - p.z)) - yaw) }));
  }

  /** The lock-on button: on to whoever matters most just now (in front of you and near, those after you first; with
      nobody in front, the nearest of all); again, and it lets go. Returns whether it did anything. */
  toggleLock(): boolean {
    if (lockedUnit(this.sim)) {
      this.unlock();
      return true;
    }
    const worth = (f: { u: Unit; d: number; off: number }) => Math.abs(f.off) + f.d * 0.035 - (f.u.target === 'player' && f.d < 14 ? 0.25 : 0);
    const all = this.marks();
    const ahead = all.filter((f) => Math.abs(f.off) < 1).sort((a, b) => worth(a) - worth(b));
    const best = ahead[0] ?? all.filter((f) => f.d < 30).sort((a, b) => a.d - b.d)[0];
    if (best) setLock(this.sim, best.u.uid);
    return !!best;
  }

  /** Pass the lock to the next foe over, on that side (1 right, -1 left) of the one it's on. Those you can see come first,
      and those near you, about as far off as that one, or after you. */
  switchLock(side: 1 | -1): boolean {
    const now = lockedUnit(this.sim);
    if (!now) return false;
    const p = this.sim.player;
    const at = Math.atan2(-(now.x - p.x), -(now.z - p.z));
    const far = Math.max(1, Math.hypot(now.x - p.x, now.z - p.z));
    let best: Unit | null = null;
    let bs = Infinity;
    for (const f of this.marks()) {
      if (f.u === now) continue;
      const along = -side * wrap(Math.atan2(-(f.u.x - p.x), -(f.u.z - p.z)) - at);
      const across = Math.abs(0.35 * Math.log(Math.max(1, f.d) / far));
      if (along < 0.03) continue;
      const score = along + across * (along > across * 0.6 ? 0.7 : 4) + Math.max(0, f.d - Math.max(far, 12)) * 0.03 + (Math.abs(f.off) > IN_VIEW ? 1.5 : 0) - (f.u.target === 'player' && f.d < 14 ? 0.12 : 0);
      if (score < bs) {
        bs = score;
        best = f.u;
      }
    }
    if (best) {
      setLock(this.sim, best.uid);
      // (The view sets off after them at once.)
      this.input.lookAge = LOCK_HOLD + LOOK_BACK;
    }
    return !!best;
  }

  /** The lock-on key: lock on to the foe nearest the middle of the view (or, with nobody in view, the nearest of all);
      again, and it passes to the next one; with nobody else to pass to, it lets go. */
  cycleLock() {
    const { sim } = this;
    if (!(sim.battle || inYard(sim)) || sim.player.down > 0 || sim.player.travel) return;
    const p = sim.player;
    const yaw = this.input.camYaw;
    const all = sim.units
      .filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 44)
      .map((u) => ({ u, d: Math.hypot(u.x - p.x, u.z - p.z), off: Math.abs(wrap(Math.atan2(-(u.x - p.x), -(u.z - p.z)) - yaw)) }));
    let foes = all.filter((f) => f.off < 1.1).sort((a, b) => a.off + a.d * 0.012 - (b.off + b.d * 0.012));
    if (!foes.length) foes = all.filter((f) => f.d < 30).sort((a, b) => a.d - b.d).slice(0, 1);
    const at = foes.findIndex((f) => f.u.uid === sim.lock);
    if (!foes.length || (at >= 0 && foes.length === 1)) return setLock(sim, null);
    setLock(sim, foes[(at + 1) % foes.length].u.uid);
  }

  /** The exam: on to the next thing being said. */
  /** One more push, with your light against theirs (see PushBack.tsx). */
  pushBack() {
    const s = this.sim.battle?.sunder ?? this.sim.battle?.king;
    if (s?.stage === 'clash') s.tapped = true;
  }

  /** Yes: the other spell too (see Duet.tsx). */
  duet(key: string) {
    const c = this.sim.cut;
    const d = c?.duet?.find((o) => `${c.key}${o.of.cut}` === key);
    if (d?.open) d.said = true;
  }

  hurryExam() {
    const e = this.sim.battle?.exam;
    if (e) hurry(e);
    const r = this.sim.battle?.rival;
    if (r) hurryRival(r);
    const h = this.sim.battle?.hunt;
    if (h) hurryHunt(h);
  }

  /** The courier's papers have been read, and put away. */
  putAway() {
    const { siege, night } = this.sim.battle ?? {};
    if (siege) siege.read = true;
    if (night) night.page = null;
  }

  /** What's to become of him, or of the seat. */
  /** The King's Stair: down again, now, with whatever you've won. */
  comeDown() {
    const b = this.sim.battle;
    if (b?.climb && !b.result) b.climb.quit = true;
  }

  /** The King's Stair: one of his pages has been read. */
  turnPage() {
    const c = this.sim.battle?.climb;
    if (!c || (c.page ?? null) === null) return;
    c.read = c.page! + 1;
    c.page = null;
    this.dispatch({ type: 'pageRead', n: c.read });
  }

  /** The King's Stair: that one; or enough, and home with what you've won. */
  pick(what: BoonId | 'leave' | 'again') {
    const c = this.sim.battle?.climb;
    if (c?.stage === 'choose') c.picked ??= what;
  }

  decide(ending: Ending) {
    const k = this.sim.battle?.king;
    if (k?.stage === 'choose') k.ending ??= ending;
  }

  setPaused(paused: boolean) {
    this.paused = paused;
  }

  frame(dt: number) {
    const i = this.input;
    if (this.paused) {
      i.moveX = i.moveY = 0;
      i.heavy = i.cast = i.jump = i.jumpHeld = i.blink = i.interact = false;
      i.spells.fill(false);
      i.spellHeld.fill(false);
      i.spin = 0;
      i.camYaw += i.lookYaw;
      i.camPitch += i.lookPitch;
      i.lookYaw = i.lookPitch = 0;
      clampCamera(i);
      // (The pets don't stop for you to read something: you do.)
      if (!this.sim.den) return;
      i.special = false;
    }
    if (this.told) rookLeaves(this.sim);
    // (Somebody at the exam is talking to you: it all goes on, but for you.)
    // (And so is somebody in the middle of a truce.)
    const { exam, rival, hunt } = this.sim.battle ?? {};
    if ((exam && heeding(exam)) || (((rival && awaits(rival)) || (hunt && lastWords(hunt))) && !this.sim.battle!.result)) {
      i.moveX = i.moveY = i.lookYaw = i.lookPitch = i.spin = 0;
      i.heavy = i.cast = i.jump = i.jumpHeld = i.blink = i.special = i.interact = false;
      i.spells.fill(false);
      i.spellHeld.fill(false);
    }
    if (i.spin) {
      this.spin(i.spin);
      i.spin = 0;
    }
    const p = this.sim.player;
    this.steerCamera(dt);
    for (const e of step(this.sim, i, this.stats, this.view, dt)) {
      if (e.type === 'interact') this.onInteract(e.station);
      // (The exam pays in paper: the screen sees it's over, and hands you your license.)
      else if (e.type === 'finished' && this.mode.kind !== 'exam') this.dispatch({ type: 'contractFinished', result: e.result });
      else if (e.type === 'hooked') {
        // (Theirs from this moment, though it's still on its way up.)
        const what = rollCatch(this.hero, this.sim.random, this.got?.what);
        this.got = { what, n: this.sim.fish?.n ?? 0, at: this.sim.time };
        if (this.sim.fish) this.sim.fish.got = what;
        this.dispatch({ type: 'caught', what });
      } else if (e.type === 'scroll') this.dispatch({ type: 'foundScroll', id: e.id });
      else if (e.type === 'stepWon') this.dispatch({ type: 'stepWon', step: e.step, run: e.run });
      else if (e.type === 'recalled' || e.type === 'trailed') this.dispatch({ type: e.type });
      else if (e.type === 'watch') {
        this.watch = { x: e.x, z: e.z, time: 1.5 };
        if (e.now) i.camYaw = Math.atan2(p.x - e.x, p.z - e.z);
      }
      else if (e.type === 'departed') {
        const then = this.onDeparted;
        this.onDeparted = null;
        then?.();
      }
    }
    if (this.trying && this.sim.units.some((u) => u.home && u.hp < u.maxHp)) {
      this.trying = false;
      this.dispatch({ type: 'lesson' });
    }
    this.aim = (this.sim.battle || inYard(this.sim)) && this.sim.player.down === 0 && !this.sim.player.travel ? aimTarget(this.sim, i.camYaw) : null;
    this.sim.aimed = this.aim?.uid;
    this.face();
    this.mark();
  }

  /** Who the screen says you're facing. (It stays up a moment after you've turned away, and one Soldier's as good as the
      next: it isn't to flicker as the crosshair goes along a line of them.) */
  /** Who has their name and their health over their head: whoever it's a duel with, and whoever else you're on. */
  marked: Marked[] = [];
  /** How far down from the top of the screen it's taken up, in points: by the score, by what's been happening, by somebody
      talking. (`taken` is what the screen says it is, once it's been laid out.) */
  busy = 62;
  private taken = 62;
  /** How far in from the left and the right of the screen it's clear of the notch, in the same points. */
  sides: [number, number] = [0, 0];
  /** (As a share of how tall the screen is: 402 points of it, as the plates have it.) */
  take(share: number, sides: [number, number] = [0, 0]) {
    this.taken = Math.min(170, share * 402);
    this.sides = [sides[0] * 402, sides[1] * 402];
  }
  private mark() {
    const { sim } = this;
    const duel = duelFoe(sim);
    const lock = lockedUnit(sim);
    const on = lock ?? (this.facing && this.faced?.state !== 'dead' ? this.faced : null);
    const was = this.marked;
    // (The same list as long as it's the same people: it's looked at for everybody on the field.)
    const now: Marked[] = [];
    if (duel) now.push({ u: duel, duel: true, locked: lock === duel });
    if (on && on !== duel) now.push({ u: on, duel: false, locked: lock === on });
    if (now.length !== was.length || now.some((m, i) => m.u !== was[i].u || m.duel !== was[i].duel || m.locked !== was[i].locked)) this.marked = now;
    this.busy = sim.player.scales ? Math.max(this.taken, 122) : this.taken;
  }
  private faced: Unit | null = null;
  private facing: HudSnapshot['facing'] = null;
  private facedAt = 0;
  private face() {
    const now = this.sim.clock ?? 0;
    const u = this.aim;
    if (u?.element && u.team === 1) {
      const was = this.facing;
      // (Somebody else has to be there for a moment before it changes to them.)
      if (was?.element === u.element && was.name === u.def.name) {
        this.facedAt = now;
        this.faced = u;
      }
      else if (!was || now - this.facedAt > 0.3) {
        this.facing = { name: u.def.name, element: u.element };
        this.faced = u;
        this.facedAt = now;
      }
    } else if (this.facing && now - this.facedAt > 1.2) this.facing = null;
  }

  /** Stand the camera as far off as it's to be (see zoom.ts): once it's known who you are and where you last had it. */
  stand() {
    if (this.savedCamera) return;
    const fight = !!this.sim.battle;
    this.input.camDistance = this.stood = standsAt(fight);
    this.input.camPitch = tilts(fight) ?? this.input.camPitch;
  }
  /** (Null: nobody's stood it, as on the title screen, which has a view of its own.) */
  private stood: number | null = null;

  /** The camera's turning: what your finger has asked for, paid out smoothly; and, when it's not asking, some help. */
  private steerCamera(dt: number) {
    const i = this.input;
    const p = this.sim.player;
    const pay = 1 - Math.exp(-LOOK_EASE * dt);
    i.camYaw += i.lookYaw * pay;
    i.camPitch += i.lookPitch * pay;
    i.lookYaw *= 1 - pay;
    i.lookPitch *= 1 - pay;
    clampCamera(i);
    // (You've pinched it in or out: that's where you like it.)
    if (!this.savedCamera && this.stood !== null && i.camDistance !== this.stood) choose((this.stood = i.camDistance));
    // Your own hand on the camera comes first: while you're turning it (and for a moment after) nothing pulls against
    // you, and then the help comes back in gently, not with a jerk.
    i.lookAge += dt;
    const locked = p.down === 0 && !p.travel && !this.sim.cut ? lockedUnit(this.sim) : null;
    const ease = Math.min(1, Math.max(0, (i.lookAge - (locked ? LOCK_HOLD : LOOK_HOLD)) / LOOK_BACK));
    let want = 0;
    const toward = (x: number, z: number, cone: number, rate: number, most: number) => {
      const off = wrap(Math.atan2(-(x - p.x), -(z - p.z)) - i.camYaw);
      const over = Math.abs(off) - cone;
      // (Right on top of you, the least step puts them somewhere else altogether: follow that less closely.)
      const near = Math.min(1, Math.hypot(x - p.x, z - p.z) / 3.5);
      return over > 0 ? Math.sign(off) * Math.min(most, over * rate) * near : 0;
    };
    if (this.watch) {
      want = toward(this.watch.x, this.watch.z, 0, 4, 3);
      if ((this.watch.time -= dt) <= 0) this.watch = null;
    } else if (locked) want = toward(locked.x, locked.z, LOCK_CONE, 6.5, 7);
    else if (p.down === 0 && !p.travel && !this.sim.cut) {
      const u = i.cast || i.heavy ? this.aim : null;
      // Striking at someone: the view drifts round to keep them in it.
      if (u && u.state !== 'dead') want = toward(u.x, u.z, 0.16, 2.6, 1.6);
      else {
        // Running to one side: it comes round with you, and so a run bends the way you push.
        const push = Math.max(0, Math.abs(i.moveX) - STICK_SLACK) / (1 - STICK_SLACK);
        want = -Math.sign(i.moveX) * push * STICK_TURN * (p.wings?.open ? 1.35 : 1) * (1 - 0.6 * Math.max(0, -i.moveY));
      }
    }
    this.turning += (want * ease - this.turning) * (1 - Math.exp(-12 * dt));
    if (ease === 0) this.turning = 0;
    i.camYaw += this.turning * dt;
  }

  /** The damage numbers that have come up since last asked, placed on the screen (0 to 1 across and down). Those
      off screen are dropped. */
  takePops(): ScreenPop[] {
    const list = this.sim.pops;
    if (!list?.length) return [];
    this.sim.pops = [];
    const project = this.project;
    if (!project) return [];
    const out: ScreenPop[] = [];
    // (To one side of whoever has a name over their head, so it can still be read.)
    const named = (n: Pop) => (n.kind === 'dealt' || n.kind === 'kill') && this.marked.some(({ u }) => Math.hypot(u.x - n.x, u.z - n.z) < u.def.scale * 0.8);
    for (const n of list) {
      let at = project(n.x, n.y, n.z);
      // (Why your move wasn't begun is said across the middle of whoever it's about, clear of their name; or over you, if they can't be seen.)
      if (n.word === 'NULLIFIED!') {
        const foot = this.sim.arena.heightAt(n.x, n.z);
        at = project(n.x, foot + (n.y - foot) * 0.5, n.z);
      }
      if (n.word === 'NULLIFIED!' && !(at && at.x > 0.12 && at.x < 0.88 && at.y > 0.16 && at.y < 0.9)) at = project(this.sim.player.x, this.sim.player.y + 2.6, this.sim.player.z);
      if (!at || at.x < -0.05 || at.x > 1.05 || at.y < -0.05 || at.y > 1.05) continue;
      out.push({ x: at.x, y: at.y, amount: n.amount, kind: n.kind, element: n.element, word: n.word, fit: n.fit, say: n.say, beside: named(n) });
    }
    return out;
  }

  /** What a frame has been costing lately (see GameCanvas): frames a second, and the milliseconds the battle, the
      scene and the drawing each take; and how much is being drawn (0 everything .. 3 the least). */
  perf = { fps: 0, sim: 0, scene: 0, draw: 0, gpu: 0, quality: 0, stalls: '' };

  private dealtWas = 0;
  private dealtAt = -1;
  /** Your harm done so far, as the display shows it: a running count that redraws the display at every blow would cost
      the fight its frames, so it's read off twice a second (and at once when the fight is decided). */
  private dealtShown() {
    const b = this.sim.battle;
    if (!b) return 0;
    const t = this.sim.clock ?? 0;
    if (b.result || t < this.dealtAt || t - this.dealtAt >= 0.5) {
      this.dealtAt = t;
      this.dealtWas = Math.round(b.report.dealt);
    }
    return this.dealtWas;
  }

  hud(): HudSnapshot {
    const stats = ((this.sim.battle?.climb || this.sim.feast) && this.sim.worn) || this.stats;
    const foes = () => this.sim.units.reduce((n, u) => n + (u.team === 1 && !u.rook && u.state !== 'dead' ? 1 : 0), 0);
    const { player: p, battle: b } = this.sim;
    // (In steps, so the display is only redrawn when something on it has changed.)
    const steps = (x: number) => Math.round(x * 25) / 25;
    const cd = p.spellCd.map((c, i) => steps(Math.min(1, c / this.spellCooldowns[i]))) as [number, number, number];
    // (He's beaten, and there's only talking left to do.)
    const beaten = !!b?.king && ['kneel', 'rest', 'choose', 'after'].includes(b.king.stage);
    return {
      hp: Math.ceil(p.hp),
      maxHp: stats.maxHp,
      mana: Math.floor(p.mana),
      maxMana: this.stats.maxMana,
      resonance: this.stats.resonance,
      power: stats.power,
      slices: p.slices,
      souls: p.eater && this.sim.battle ? Math.ceil(p.souls) : -1,
      bled: !!p.bled,
      fishing: this.fishing(),
      winged: Math.ceil(p.winged ?? 0),
      under: !!p.shade && p.shade.t > SHADE_AGAIN,
      steeped: p.shade ? Math.max(0.001, steepedBy(p.shade.t)) : (p.steeped?.more ?? 0),
      iron: p.iron,
      stored: Math.round(p.stored),
      charged: p.charge >= CHARGE_FULL,
      shield: Math.ceil(p.shield),
      spellCd: cd,
      spellReady: p.spellCd.map((c, i) => c === 0 && ((!!this.view.spells[i] && canPay(this.sim, this.view.spells[i]!, stats)) || (!!p.grudge && this.view.spells[i] === 'grudgestar') || (!!p.shade && this.view.spells[i] === 'shadowtravel'))) as [boolean, boolean, boolean],
      spells: this.view.spells,
      wheel: this.ring().length,
      peek: this.peek(),
      turn: this.turn,
      blinkCd: steps(Math.max(0, Math.min(1, p.blinkCd / stats.dashBack - stats.dashes + 1))),
      dashes: [Math.max(0, dashesLeft(p.blinkCd, stats)), stats.dashes],
      perf: perfShown ? `${this.perf.fps} fps · battle ${this.perf.sim.toFixed(1)} · scene ${this.perf.scene.toFixed(1)} · draw ${this.perf.draw.toFixed(1)} · gpu ${this.perf.gpu.toFixed(1)} ms · detail ${4 - this.perf.quality}/4${this.perf.stalls ? `\nstalls ${this.perf.stalls}` : ''}` : null,
      down: p.down,
      lives: p.lives,
      tickets: b && b.contract.kind === 'front' && !b.sunder ? [b.tickets[0], b.tickets[1]] : null,
      // (What they came with: the bars are how much of it's left.)
      reserves: (b?.contract.reserves ?? 0) * TICKETS,
      points: b ? b.points.map((pt) => ({ owner: pt.owner, progress: steps(pt.progress) })) : [],
      wave: b?.wave ?? 0,
      waves: b?.waves ?? 0,
      foesLeft: this.sim.units.reduce((n, u) => n + ((u.team === 1 || u.strung) && u.state !== 'dead' ? 1 : 0), 0),
      kills: b?.kills ?? 0,
      loot: b?.loot ?? 0,
      dealt: this.dealtShown(),
      // (In a duel only the newest: the rest would come down over whoever it's with.)
      feed: b ? b.feed.slice(0, duelFoe(this.sim) ? 1 : 3) : [],
      near: this.sim.near,
      lying: !!p.bed,
      over: !!b?.result,
      lock: ((u) => (u ? { name: u.def.name, element: u.element } : null))(lockedUnit(this.sim)),
      facing: this.facing,
      travel: p.travel?.kind === 'out' || p.travel?.kind === 'away' ? 'out' : p.travel?.kind === 'drop' || p.travel?.kind === 'come' ? 'drop' : null,
      lit: p.lit,
      intro: p.travel?.kind === 'drop' && p.travel.intro !== undefined && (p.travel.spin === undefined || p.travel.spin < 1),
      surge: Math.floor(p.surge * 50) / 50,
      special: b || inYard(this.sim) ? (cutDef(specialFor(this.loadout))?.name ?? '') : '',
      yard: inYard(this.sim),
      used: this.sim.used ?? null,
      exam: b?.exam ? examView(b.exam) : null,
      scroll: b?.scroll?.is === 'read' && this.sim.time - b.scroll.at < 5 ? b.scroll.id : null,
      rival: (b?.night || b?.sunder || b?.stalk) && b.hunt?.who && !b.result ? huntTalk(b.rival!, huntView(b.hunt, ELEMENT_COLOR[b.hunt.def.element])!) : b?.rival && !b.result ? (b.king ? rivalView(b.rival, kingFights(b.king) ? b.king.who : null, b.king.mind ? 'husk' : 'king') : rivalView(b.rival, b.siege?.stage === 'duel' ? b.siege.boss : null)) : b?.hunt ? huntView(b.hunt, ELEMENT_COLOR[b.hunt.def.element]) : null,
      siege: ((s) => (b?.climb ? { label: climbLabel(b.climb), reading: null } : b?.night ? { label: nightLabel(b.night), reading: b.night.page } : b?.king ? { label: kingLabel(b.king), reading: null } : b?.cause ? { label: causeLabel(b.cause), reading: null } : b?.stalk ? { label: stalkLabel(b.stalk), reading: null } : b?.hunt && !b.sunder ? { label: huntLabel(b.hunt, foes()), reading: null } : s?.turned || (s && !b?.result) ? { label: siegeLabel(s, foes()), reading: s.stage === 'reading' && !s.read ? 'gate' : null } : b?.sunder ? { label: sunderLabel(b.sunder, foes()), reading: null } : null))(b?.siege),
      clash: ((c) => (c && c.won === null ? Math.round(c.k * 50) / 50 : null))(b?.sunder?.clash ?? b?.king?.clash),
      // (It goes by slower and slower, till it stops.)
      lot: ((l) => (l ? { up: l.up, type: l.up ? l.type : passing(l.t / LOT) } : null))(b?.king?.lot),
      drawn: drawnNow(this.sim),
      feast: ((f) => (f && (f.on.length || f.atk || f.def) ? { on: f.on.length, atk: Math.round(f.atk), def: Math.round(f.def) } : null))(this.sim.feast),
      weather: this.sim.weather ? { id: this.sim.weather.id, left: Math.ceil(this.sim.weather.left) } : null,
      scales: p.scales ? { lean: Math.round(lean(p.scales) * 40) / 40, left: Math.max(0, Math.ceil(WEIGHING - p.scales.t)) } : null,
      dark: !!b?.stalk?.dark || !!b?.cause?.chase?.dark || !!b?.night?.dark || !!(b?.king?.mind?.veil && !b.king.mind.veil.over),
      guides: !hushed(b?.stalk) && !b?.king && !b?.climb,
      way: ((w) => (w && Math.hypot(w.x - p.x, w.z - p.z) > w.near + 0.75 ? w.say : null))(this.way()),
      mood: moodOf(b),
      sneaking: hushed(b?.stalk) || b?.cause?.stage === 'hunt' || b?.cause?.stage === 'held' || b?.night?.kind === 'records' || b?.king?.stage === 'mind' || beaten,
      noDash: !!b && dashless(b),
      unarmed: hushed(b?.stalk) || !!b?.cause?.hush || b?.night?.kind === 'records' || (b?.king?.stage === 'mind' && !b.king.mind!.armed) || beaten,
      tint: b?.king?.mind ? TINT[b.king.mind.room] : null,
      climb: b?.climb && !b.result ? climbView(b.climb) : null,
      page: b?.climb && !b.result ? (b.climb.page ?? null) : null,
      tower: this.sim.cut?.id === FIRST_SIGHT && this.sim.cut.t < SIGHT.near,
      choosing: b?.king?.stage === 'choose' && !b.king.ending ? b.king.path : null,
      beside: b?.rival?.call.side === 'ally',
      duet: ((c) => {
        const on = c?.duet?.filter((d) => d.open || d.taken);
        return c && on?.length ? on.map((d) => ({ key: `${c.key}${d.of.cut}`, ...(d.of.friend ? { icon: 'head_rook', name: d.of.name, who: 'With Perrin' } : { icon: SPELL_ICON(d.of.second), name: SPELLS[d.of.second].name }), slot: d.press ?? d.slot, seconds: Math.max(0, d.of.till - c.t), taken: d.taken })) : null;
      })(this.sim.cut),
      // (A near miss with Slipstream isn't a move: nothing's said about it. A boss's own is named for what it's made of.)
      cut: ((c) => (c && c.id !== 'slipstream.near' ? { key: c.key, icon: c.foe && !(c.id in SPELLS) ? SPELL_ICON(c.element === 'fire' ? 'meteor' : 'dawnlances') : c.friend ? 'head_rook' : duetBy(c.id) || (c.spell && c.id in SPELLS) ? SPELL_ICON(duetBy(c.id)?.second ?? (c.id as SpellId)) : weaponIcon(STAFFS[this.loadout.staff]), name: c.name, note: c.note, combo: !!duetBy(c.id), spell: !!c.spell, color: c.color, dur: c.lasts ?? c.dur / (c.pace ?? cutDef(c.id)?.speed ?? 1), hits: c.hits, dealt: Math.round(c.dealt), total: c.total } : null))(this.sim.cut),
    };
  }
}
