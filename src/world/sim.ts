/* The real-time world: the mage, the armies, spells in flight. It knows nothing about three.js or React, so it can be
   tested. In Magacia (the hub) there is no battle, only walking and talking; on a contract, `battle` holds the fight.
   Each step returns events for the runtime to act on (a station talked to, a contract finished). */
import { bite, parOf, through } from '../engine/levels';
import { calls, inWeather, reachOf, WADE, type Weather } from '../engine/weather';
import { asJob, atLevel } from '../engine/harder';
import { rolledFar, ROLL_FAR, ROLL_TIME } from './roll';
import { bound, keenness, makeWits, watch, type Wits } from './wits';
import { STAIR, stepAt, SUMMIT } from '../engine/climb';
import { CONTRACT_BY_ID, CONTRACTS, ELEMENT_COLOR, ELEMENT_CORE, NATIONS, SPECIALS_READY, SPELLS, STAFFS, UNITS } from '../engine/content';
import { type BattleStats, LEECH_MOST } from '../engine/game';
import { isKing, KING } from '../engine/after';
import { BELL, EMBERS, NIGHT_IDS, RECORDS } from '../engine/records';
import { GATE, isCause, LANTERN_ID, POSTS, type RivalCall } from '../engine/story';
import type { View } from '../engine/tower';
import { makeEmbers } from './embers';
import { calmNight, type Night, type NightKit, stepNight } from './night';
import { makeSearch } from './search';
import { behind, calmStalk, makeStalk, type Stalk, type StalkKit, stepStalk } from './stalk';
import { makeTombs } from './tombs';
import { calmCause, makeCause, stepCause, type Cause, type CauseKit } from './cause';
import { calmSunder, floorOfRook, LIVES, makeSunder, stepSunder, type Sunder, type SunderKit } from './sunder';
import { rng } from '../engine/rng';
import { against, borne, CONCORD, fit, type Fit, foeElement, inForm, WHEEL } from '../engine/affinity';
import type { BattleReport, ContractDef, ContractResult, Element, HuntDef, Loadout, SpellDef, SpellId, StaffDef, StaffId, UnitDef, UnitKind, WeaponKind, StairRun } from '../engine/types';
import { BED, Arena, CELLAR_GATE, crater, keepInHub, keptGround, makeBattlefield, makeCellar, makeCells, makeHub, makeLodge, makeRoom, makeSchool, makeStudy, makeTower, Obstacle, Station, TOPPLES } from './arena';
import { castFrom, type Fish, press, stepFish } from './fishing';
import { atHour, GROW, HALLS, PLAZA } from './places';
import { Act, actDef, ActKit, Cue, Cut, cutDef, CutDef, MoveKit, emptyFeel, emptyProps, emptyShot, Feel, runAct, runCut } from './cutaway';
import { command, Order, station } from './command';
import { EXAM_RING, EXAM_START, Exam, ExamKit, fell as examFell, makeExam, ROOK_START, SPEAKER, stageOf, stepExam, warn } from './exam';
import { makeArb, stepArb, strikeArb } from './arbiter';
import { calmKing, dashless, floorOfKing, type King, KING_LIVES, kingFights, type KingKit, makeKing, stepKing, strikeKing } from './king';
import { FIRST_SIGHT } from './firstsight';
import { boosted, type Climb, type ClimbKit, hardAt, makeClimb, resumed, STAIR_R, stepClimb, wonSteps } from './climb';
import { pullFrom } from '../engine/feather';
import { type FeatherPost, makePost, stepPost } from './featherpost';
import { BROKEN, FIRST_JOBS, guardHunt, LAIR_NEAR, makeHunt, say, shielders, stepHunt, strikeHunt, talkHunt, fierce, tough, type Hunt } from './hunt';
import { calmSiege, floorOf, makeSiege, RING, SECOND_WINDS, Siege, SiegeKit, stepSiege, takeBag, warnSiege } from './siege';
import { lastStand, lastWord, makeRival, owed, Rival, RivalKit, stepRival, warnRival, wellDone } from './rival';
import { findFeet, makeMind, RookKit, RookMind, stepRook, strikeRook } from './rook';
import { Input, makeInput } from './input';
import { ARRIVED, comingBy, isComing, ROOM, SHORT, type Way } from './arrivals';
import './arms';
import { CHARGE_FULL } from './arms2';
import { MOVE_OF } from './moves';
import { Nav } from './nav';
import './arms3';
import './moves2';
import './moves11';
import './moves12';
import './moves13';
import './moves14';
import './afraid';
import './mindthestep';
import { BREAK_WIDE, KEEPS, KEPT, KEPT_MOST } from './axeblows';
import './winterkeeps';
import './manyroots';
import './ringblows';
import type { BallAt } from './holdfast';
import { IRON_MOST, TAKES, weighed, wind as windFlail } from './flailblows';
import type { Disc } from './ringblows';
import { shareOut, stepTies, tieUp, type Tie } from './rootties';
import './ironremembers';
import { climbed, climbOn, cooled, type Lit } from './stairblows';
import { BLOOD_CUT } from './moves15';
import './moves5';
import './moves6';
import './moves8';
import './moves9';
import './moves10';
import './moves7';
import './tidewyrm';
import './whiteout';
import './stillwind';
import './bladechoir';
import { drain, type Flood, floodAt, SOAKS, waded } from './floodwater';
import { freshSnow, LIES as SNOW_LIES, lord, melt, MELTS, type Snow } from './snowfield';
import './spellcuts4';
import './pyrebeast';
import './longwaydown';
import { type Fate, fateOf, KNEEL_TIME, PAUSE, toGo } from './subjugate';
import './fangs';
import './palms';
import './spellcuts6';
import './spellcuts7';
import './blackpyre';
import './nightmother';
import './thunderdeep';
import './wyrmglass';
import './cinderspire';
import './crownofmoons';
import './skyshear';
import './titanfold';
import './quietharvest';
import './stormcage';
import './longsecond';
import './starsnow';
import './blackhalo';
import './moonpitch';
import './shadowplay';
import './runninghills';
import './bottomless';
import './stormwaltz';
import './littlesnow';
import './happilynever';
import { type Duet, duetsOf, JOINS, TOGETHER } from './duets';
import { atYourSide, holdsHim, joinsIn, standsOff, wayIn } from './together';
import './backtoback';
import { VOICED } from '../audio/voices';
import './heavenbreak';
import './eclipse';
import './rend';
import './spells';
import './spells2';
import './spells3';
import './spells4';
import type { RodId } from '../engine/fishing';
import { PET_ELEMENT, type PetAge, type PetKind, PETS } from '../engine/pets';
import './petacts';
import { credit, type KnackKit, type KnackState, momentsOf, newKnack } from './knack';
import { type Den, fussOver, makeDen, makePetroom, seat, stepDen } from './petroom';
import { begin, lentBy, makeMate, type Mate, PET_HP, type PetKit, petSize, savedBy, stage, stepMate } from './pet';
import { BLOOD, BLOODS, RED, rollBlood } from './blood';
import './spells5';
import './spells6';
import './spells7';
import './spells8';
import './spells9';
import './spells10';
import './spells11';
import './spells12';
import './slipcut';
import './spells13';
import './spells14';
import './spells15';
import { actorOf, blankCut, caughtIn, standIn, stageFor, stepFoeCut, weaving } from './foecut';
import { knows, makeCast, stepFoeCast, type FoeCast, type Great } from './foecast';
import { type Gravity, HEAVY_JUMP, makeGravity, stepGravity } from './gravity';
import { FAR, nextWay, sideOf, SLIP, type Slipping } from './slip';
import { SHADE_AGAIN, SHADE_KEEPS, SHADE_MOST, SHADE_PACE, type Shade, type Steeped, steepedBy, SURFACES } from './shade';
import { CAUGHT, caught, type Gather, MOTE, startGather, stepGathers } from './gather';
import { SWARM_GREAT, whim } from './locusts';
import { clear, defenseLeft, type Feast, infect, mightLeft, newFeast, oddsOf, type Parasite, stepFeast } from './parasite';
import { bladeFed, burn, burnWings, canFly, SOULS_SLICE, SOULS_START, WINGS_OPEN } from './soulblade';
import { CRUISE, makeWings, ROLL, soar, wingButton, type Wings } from './wings';
import { type Scales, setScales, verdict, WEIGHING, weigh, weighDone, weighTaken } from './scales';
import { SHOCK_GREAT } from './shocked';
import { GRUDGE_FULL, Grudge, grudgeBurst, grudgeDrain, moveGrudge, raiseGrudge } from './grudge';
import { BALL, BALL_DRAIN, BALL_UP, endLattice, isShut, Lattice, latticeUp, makeScreen, PLATE_OUT, raiseLattice, Screen, screenUp, stepLattice, strikeScreen, takeBlow, turnScreen } from './lattice';

const GRAVITY = 24;
/** Thrown by a blow, they come down harder than they went up (and hang at the top only a beat): struck, not floating
    down like a leaf, even with the moment slowed round them. */
const FALL_PULL = 2.6;
const MAX_HANG = 0.08;
const JUMP_SPEED = 9;
/** On the wing (see wings.ts): how much further a dash goes; how far off a foe may be to be stooped on, how fast you go at
    them over the ground, and how you're thrown up off them again. */
const WING_DASH = 1.6;
const STOOP_REACH = 18;
const STOOP_SPEED = 40;
const STOOP_BOUNCE = 17;
/** Windborne: how hard it throws you up, and how fast you come down once it's gone. */
const WIND_LIFT = 24;
const LET_DOWN = 5.5;
/** A dash: this far, over this long (off like a shot, easing into your run), and this soon again. */
const BLINK_DISTANCE = 8.5;
const BLINK_TIME = 0.24;
/** Pressed a little too soon (still in the air, or not quite ready), a jump or a dash waits this long for its moment. */
const EARLY = 0.22;
/** And a great move, which is worth more to you than a dash: a press this long (seconds) before it's ready is kept. */
const EARLY_GREAT = 0.6;
/** How quickly you come up to speed, and pull up (a share a second). */
const PICK_UP = 16;
const PULL_UP = 20;
/** In the air you carry on the way you were going, and pull up only slowly. */
const DRIFT = 2.5;
/** A dash with nothing steering goes the way you were last steering, this recently (your thumb has just left the stick
    for the button). */
const STEERED = 0.45;
/** Locked on, you keep your face to a foe within this far (unless you're running from it). */
const SQUARE_UP = 18;
const BLINK_SAFE = 0.36; // seconds nothing can hit you after a blink
const CAST_POSE = 0.3; // how long the casting pose is held
const AIM_RANGE = 42; // about as far as you can see through the mist
const NEAR_AIM_RANGE = 16;
const NEAR_AIM_COS = 0.42; // within about 65 degrees of straight ahead
/** When the foe you're locked on to falls, the lock passes to the nearest other within this of it. */
const RELOCK_RANGE = 18;
const AIM_CONE = 0.32; // radians either side of where the camera looks
export const LOCK_RANGE = 60; // a lock lets go beyond this
const POINT_RADIUS = 7;
const RESPAWN = 5;
const PLAYER_RADIUS = 0.45;
export const WARD_TIME = 6;
// Grimoires: pages home in on foes; every fourth cast (when it's ready) lets loose a storm of them.
const PAGE_SPEED = 22;
const PAGE_TURN = 7;
const STORM_EVERY = 4;
const STORM_COOLDOWN = 6;
/** What a form's own wings take to stay up on in a battle, as a share of all your mana each second (and what you'd be getting
    back, on top); and how much of it there has to be to open them. */
const FLAP_COST = 0.05;
const FLAP_LEAST = 0.08;
// The mana sword: lighting it costs a little, keeping it lit drains mana (and stops it coming back), each swing and
// each missile turned aside costs a bit more. It goes out when you leave it idle or run dry.
const IGNITE_MANA = 10;
const BLADE_DRAIN = 4;
const SWING_MANA = 2;
const DEFLECT_MANA = 4;
const BLADE_IDLE = 4;
/** The Demon Sword with souls in it (Rend Reality; see SLICES_PER_SOUL): what each slice it hurls is worth in your power, how
    fast it goes and for how long. */
const SLICE_DAMAGE = 6;
const SLICE_SPEED = 36;
const SLICE_LIFE = 1.1;
const SWINGS = [
  { damage: 1.5, reach: 3.3, arc: 1.7, delay: 0.14, rate: 1 },
  { damage: 1.6, reach: 3.3, arc: 1.7, delay: 0.14, rate: 1 },
  { damage: 2.4, reach: 4, arc: Math.PI, delay: 0.22, rate: 1.6 },
];
/** The arms: each fights in a chain of blows of its own. A blow is a script (`arm.<kind><step>`, in arms.ts) that both
    shows it and lands it; here is only its timing (as a multiple of the weapon's rate) and its footwork: `dash` closes
    on a foe a few steps off, stopping that far short; `behind` steps through space to stand at their back. */
interface ArmStep {
  rate: number;
  dash?: number;
  behind?: boolean;
}
export const ARMS: Partial<Record<WeaponKind, ArmStep[]>> = {
  gauntlets: [{ rate: 1, dash: 1.3 }, { rate: 1, dash: 1.3 }, { rate: 1.1, dash: 1.3 }, { rate: 2.2, dash: 1.5 }],
  daggers: [{ rate: 1, dash: 1.4 }, { rate: 1, dash: 1.4 }, { rate: 2, behind: true }],
  fans: [{ rate: 1 }, { rate: 1 }, { rate: 1.8 }],
  chains: [{ rate: 1 }, { rate: 1 }, { rate: 1.7 }],
  bow: [{ rate: 1 }, { rate: 1 }, { rate: 1.5 }],
  talismans: [{ rate: 1 }, { rate: 1 }, { rate: 1.6 }],
  spear: [{ rate: 1, dash: 3.4 }, { rate: 1, dash: 3.4 }, { rate: 1.6, dash: 2.6 }],
  scythe: [{ rate: 1, dash: 2.4 }, { rate: 1, dash: 2.4 }, { rate: 1.7, dash: 2.4 }],
  flail: [{ rate: 1, dash: 3.4 }, { rate: 1, dash: 3.4 }, { rate: 1.8, dash: 3.4 }],
  ring: [{ rate: 1 }, { rate: 1 }, { rate: 1.75 }],
  axe: [{ rate: 1, dash: 2.4 }, { rate: 1, dash: 2.4 }, { rate: 1.7, dash: 2.4 }],
  hammer: [{ rate: 1, dash: 2.2 }, { rate: 1, dash: 2.2 }, { rate: 1.6, dash: 2.6 }],
  cannon: [{ rate: 1 }, { rate: 1 }, { rate: 1.5 }],
  drum: [{ rate: 1, dash: 3 }, { rate: 1, dash: 3 }, { rate: 1.9, dash: 2.6 }],
  mirror: [{ rate: 1, dash: 1.6 }, { rate: 1, dash: 1.6 }, { rate: 1.8 }],
  strings: [{ rate: 1 }, { rate: 1 }, { rate: 1.9 }],
};
// Travel by portal: how long Magacia's portal takes to pull you in, how long the fight runs before you arrive, how high
// the portal over the field opens, and how hard you land.
export const PULL_TIME = 2.6;
// You arrive once the fight is properly joined: at least HEAD_START seconds in, then as soon as a good knot of them are
// at each other's throats (CLASH foes round one of yours), or by HEAD_START_MAX whatever happens.
const HEAD_START = 7;
const HEAD_START_MAX = 30;
const CLASH = 4;
/** The armies muster this far either side of the middle of the field (well forward of their camps), so they meet soon. */
/** How much faster anyone covers ground with no foe near. */
const STRIDE = 1.4;
const MUSTER = 27;
export const DROP_HEIGHT = 90;
// Part-way down the first drop, time all but stops while the camera circles you (SPIN_TIME seconds, from SPIN_AT above
// the ground), then you dive the rest of the way at full tilt.
export const SPIN_TIME = 3.0;
// The arrival, first seen through one of your soldiers' eyes: he fights on a moment, stops and looks up (LOOK_UP in),
// the portal tears open overhead (GATE_OPEN in), and you fall out of it (INTRO_TIME in).
export const LOOK_UP = 3.4;
export const GATE_OPEN = 4.0;
export const INTRO_TIME = 5.25;
/** ...having been seen coming, from far down inside it, for this long. */
export const EMERGE = 0.75;
const SPIN_AT = 46;
const SPIN_PACE = 0.12;
/** Seconds over which the dive (and the world's clock) gets back up to speed afterwards. */
const DIVE_EASE = 1.1;
const LAND_RADIUS = 6;
// Falling in battle: you come apart into light and are drawn up a beam into a portal overhead (BEAM_TIME), wait out the
// rest of RESPAWN up there, then drop back in through a portal over your side's muster point, from lower down.
export const BEAM_TIME = 1.9;
export const BEAM_GATE = 12;
const RETURN_HEIGHT = 22;
/** How many dashes there are to be had just now. */
export const dashesLeft = (cd: number, s: Pick<BattleStats, 'dashes' | 'dashBack'>) => s.dashes - Math.ceil(cd / s.dashBack - 1e-6);
/** One held back and let go: the slow weapons make up less of the difference on these than they do blow for blow. */
const heavyHit = (s: BattleStats, w: Pick<StaffDef, 'hit'>) => s.hit / Math.sqrt(w.hit);
// The special move's meter fills by this many times your power in harm done (and a little more for each foe felled).
const SURGE_DAMAGE = 80;
const SURGE_KILL = 0.03;
/** ...and never quicker than this, however many of them there are to hit at once: so many seconds from empty to full. What
    can be saved up toward the next blow, as a share of the meter. */
const SURGE_SOONEST = 30;
const SURGE_SAVED = 0.15;
/** The level everybody's at in this battle (see engine/levels.ts), whoever's come to it: come back strong enough, and the first
    of the great ones go down in one. */
const levelOf = (sim: Sim) => sim.battle?.hunt?.level ?? sim.battle?.contract.level ?? sim.worn?.level ?? 1;
/** What a mage who's ready for it has got: the great ones' health is so many times their attack, and what the great ones do to
    you is such a share of their health, before your defense comes into it. */
const parHere = (sim: Sim) => parOf(levelOf(sim));
/** What a blow that'd do this much to one of theirs does to you, for things that hit everybody. */
const asHarm = (sim: Sim, damage: number, by?: Unit) => {
  if (by) return (damage * by.harm) / by.damage;
  const level = levelOf(sim);
  const par = parOf(level);
  return ((damage * par.health) / par.attack) * (UNITS.soldier.harm / UNITS.soldier.damage) * bite(level);
};
/** Perrin Rook's health in the exam: this many times your power. */
const ROOK_HP = 60;
/** ...against you on a front, and more each time you've beaten them; and beside you on a raid: this many times a
    champion's. */
const ROOK_WAR_HP = 76;
/** How much harder your blows land on them once they're the last one standing. */
const ROOK_SPENT = 1.5;
/** Arbiter Selwyn's. */
const ARB_HP = 100;
/** ...and the King's, over all three parts of it. */
const KING_HP = 750;
const ROOK_WAR_GROW = 0.25;
/** ...and how much harder he hits beside you, for each of those. */
const ROOK_ALLY_GROW = 0.15;
/** ...and in the war you picked, over what he'd have on any other day. */
const ROOK_LAST = 1.3;
const ROOK_BEST = 46;
const ROOK_ALLY_HP = 2.2;
/** What a whole health bar's worth of one of their moves does to a foe, in blows of a champion. */
const ROOK_ALLY_BLOW = 4.5;
let surgeRate = 1 / (10 * SURGE_DAMAGE);

export type Team = 0 | 1;

/** A number to pop up over someone: the harm you did (`dealt`, the finishing blow `kill`), the harm done to you
    (`taken`), or what your ward soaked up (`soak`). */
export interface Pop {
  x: number;
  y: number;
  z: number;
  amount: number;
  kind: 'dealt' | 'kill' | 'taken' | 'soak' | 'word';
  element: string;
  /** Not a number: what has just happened (two elements meeting). */
  word?: string;
  /** What hit them was strong against them, or weak (see engine/affinity.ts); and whether to say so in a word as well. */
  fit?: Fit;
  say?: boolean;
}

export interface Player {
  /** Lying on your bed: for how long, and, getting up again, how long since you began to. */
  bed?: { t: number; up: number | null } | null;
  x: number;
  y: number;
  z: number;
  vy: number;
  yaw: number;
  onGround: boolean;
  hp: number;
  mana: number;
  shield: number;
  shieldTime: number;
  /** Seconds until the staff can fire again, and until each spell slot is ready. */
  staffCd: number;
  spellCd: [number, number, number];
  /** Seconds left of the casting pose. */
  casting: number;
  /** What was cast last (the staff, or a spell's id), and how many casts so far: a new count is a new cast. */
  castWhat: string;
  casts: number;
  /** Until every dash is back. (They come back one after another: see `dashesLeft`.) */
  blinkCd: number;
  safe: number;
  speed: number;
  /** Seconds until you're back on your feet (0 when alive). */
  down: number;
  /** Raids: how many times you can still fall. */
  lives: number;
  /** Seconds of the red flash after being hit. */
  flash: number;
  /** The knack of the form you're in, and what it's got in mind (see knack.ts); and seconds left of nobody knowing where you went. */
  knack?: KnackState;
  unseen?: number;
  /** Who this dash has gone by. */
  passed?: number[];
  /** Whoever (or wherever) the last of them came from, where there's knowing: for how he's rocked by it. */
  struckBy?: { x: number; z: number } | null;
  /** Grimoire pages and sword swings come in chains: the step you're on, and how long before it starts over. */
  combo: number;
  comboTime: number;
  /** Grimoires: casts towards the next page storm, and seconds until a storm can come again. */
  pages: number;
  stormCd: number;
  /** The mana sword: lit or not, seconds since it was last used, seconds until a swing lands, a short dash at the foe,
      seconds before it can be lit again after guttering out, and missiles turned aside so far. */
  lit: boolean;
  litIdle: number;
  swingHit: number;
  lunge: number;
  lungeX: number;
  lungeZ: number;
  sputter: number;
  deflects: number;
  /** Arriving or leaving by portal (nothing can touch you, and you can't fight, meanwhile). */
  travel: Travel | null;
  /** The special move's meter (0..1: ready at 1), filled by the harm you do. */
  surge: number;
  /** How much more could go in it just now (see SURGE_SOONEST). */
  surgeRoom: number;
  /** The Demon Sword: how many slices are left in it from the souls it took in Rend Reality (each swing hurls one). They
      keep until they're used, it's put away, or you fall. */
  slices: number;
  /** The Demon Sword: how many souls are in it (see soulblade.ts); whether it's in hand; and whether, with none in it, its wings are feeding on you. */
  souls: number;
  eater?: boolean;
  bled?: boolean;
  /** Holdfast: how many have left their swords and helmets on the ball this fight; and, while a blow has it, where it is. */
  iron: number;
  ball?: BallAt | null;
  /** The Commonwood: where it is while it's thrown (none: in the hand), and which throw has it (see ringblows.ts). */
  disc?: Disc | null;
  thrown?: number;
  /** How fast the blow under way is gone through (1: as it's written). */
  pace?: number;
  /** The mirror: what has gone into it and not come out yet (see `guarded`). */
  stored: number;
  /** Is it a mirror you carry? */
  behind?: boolean;
  /** Who the swing under way was aimed at (a uid; 0 for nobody). */
  mark: number;
  /** A heavy blow being wound up: for how many seconds (0: none is). */
  charge: number;
  /** Seconds since you last blinked: a blow soon after is a blow of its own (once a blink). */
  blinked: number;
  /** Your own way over the ground, so it's come up to and pulled up from, not switched on and off. */
  vx: number;
  vz: number;
  /** A dash under way: which way, and how long it's been going. */
  dash: { x: number; z: number; t: number } | null;
  /** Asked for a moment too soon: seconds left of remembering a dash, a jump; and whether to strike as the dash ends. */
  /** (`great`: the special, or a great spell, asked for a moment before it was ready.) */
  early: { blink: number; jump: number; cast: boolean; x: number; z: number; great?: { id: SpellId | 'special'; left: number } };
  /** The way you were last steering, and how long ago. */
  steer: { x: number; z: number; age: number };
  /** Coming down out of the air on a foe, weapon first: seconds into it (0: not). And whether this jump's blow from the
      air has been struck; and seconds left of hanging there while you do. */
  plunge: number;
  aired: boolean;
  /** With the Demon Sword (or Windborne), and off the ground: the wings, open or folded. */
  wings?: Wings | null;
  /** Seconds left of Windborne's; and they're gone, and you're being let down gently. */
  winged?: number;
  settling?: boolean;
  /** Down in your own shadow (see shade.ts); seconds left of coming up out of it; and what you've brought up with you. */
  shade?: Shade | null;
  rising?: number;
  steeped?: Steeped | null;
  /** Slipstream: while it's going, nothing that would have hit you does (see slip.ts). */
  slip?: Slipping | null;
  hover: number;
  /** The shield of hexagons, while it's up and for a moment after (see lattice.ts). */
  lattice?: Lattice | null;
  /** The star that takes your blows for you, while it's up (see grudge.ts). */
  grudge?: Grudge | null;
  /** What's being brought to you off the ground (see gather.ts). */
  gathers?: Gather[];
  /** The scales you and they are being weighed in, while they are (see scales.ts). */
  scales?: Scales | null;
  /** Held where you stand by the Arbiter's seal: seconds left of it. */
  bound?: number;
  /** How much longer you're weighed down, and can't open your wings (see gravity.ts). */
  weighed?: number;
  /** With the Tenth Step in hand: how many of its steps are lit, and how long since the last was (see stairblows.ts). */
  steps?: Lit;
}

/** Leaving Magacia ('out': pulled into the portal), beamed up off the field after falling ('up'), not on the field
    ('away'), falling from a portal over the fight ('drop'), and the moment after hitting the ground ('land'). `amount`
    is how far along it is, 0..1. ('come': one of the other ways in, all of it in its script: see arrivals.ts.) `back` marks a return after falling, from `height` up. */
export interface Travel {
  kind: 'out' | 'up' | 'away' | 'drop' | 'land' | 'come';
  t: number;
  amount: number;
  x0: number;
  z0: number;
  back?: boolean;
  height?: number;
  /** The first drop's slow turn in mid-air: how far through it (0..1), once it's begun. */
  spin?: number;
  /** Seconds since the turn ended and the dive began. */
  dive?: number;
  /** The first drop opens on the fight from one of your soldiers' eyes: seconds into that, before you fall. */
  intro?: number;
  /** Those below have seen you coming down on them (see scatter). */
  cleared?: boolean;
}

/** A portal: Magacia's beside the board (upright), or one torn open in the sky over a fight. `power` 0..1 is how
    awake it is. */
export interface Gate {
  x: number;
  y: number;
  z: number;
  yaw: number;
  sky: boolean;
  power: number;
  closing: boolean;
  /** Magacia's: where it's been turned to, once you've somewhere to go. */
  to?: Pick<Arena, 'biome' | 'contract'>;
}

export type UnitState = 'move' | 'windup' | 'recover' | 'dead';

export interface Unit {
  uid: number;
  team: Team;
  def: UnitDef;
  /** What they're made of, if they're anything in particular (see engine/affinity.ts). */
  element?: Element;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** How fast it's moving, so missiles can be aimed ahead of it. */
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  damage: number;
  state: UnitState;
  timer: number;
  target: Unit | 'player' | null;
  retarget: number;
  /** Seconds left of being slowed, of burning (and how hard), and of the hit flash. */
  slow: number;
  /** Tied to somebody by a root, and slow for it: till then (see rootties.ts). */
  tied?: number;
  burn: number;
  burnDps: number;
  /** Their level; what gets in the way of a blow at them; and what one of theirs does to you, before yours does (see
      engine/levels.ts). (`damage`: what it does to anybody else.) */
  level: number;
  defense: number;
  harm: number;
  flash: number;
  /** Seconds left frozen solid (drawn in ice; it does nothing till it thaws). */
  frozen?: number;
  /** Felled by Winterkeep: seconds left of standing there in ice, though it's dead (less than nothing: broken, and there's
      nothing left of it to see). */
  kept?: number;
  /** Gone, and nothing of it left to lie there: it's in Krampus's sack. */
  sacked?: boolean;
  /** Seconds left soaked (it has waded, or the ice on it was melted): lightning goes through it to the next. */
  wet?: number;
  /** When (sim time) one element last met another on it. */
  metAt?: number;
  /** Perrin Rook: what's on their mind (see rook.ts); and how far off the ground a leap of their own has them. */
  rook?: RookMind;
  leap?: number;
  /** Your pet, which goes about as pet.ts has it. */
  pet?: true;
  /** Called up by a spell to fight beside you: it isn't of the army, and doesn't come back. */
  sworn?: boolean;
  /** One of the Concord's own; and one with a seal to look after. */
  warden?: boolean;
  keeper?: boolean;
  /** Told to go somewhere, and not to stop and fight on the way (`near`: how close will do); and carrying a torch. */
  going?: { x: number; z: number; near: number };
  torch?: boolean;
  /** Somebody in particular, who isn't dressed as the rest are. */
  look?: 'rime' | 'friend' | 'faded' | 'kid' | 'husk' | 'blank' | 'venn' | 'you';
  /** ...at the top of the King's Stair, the way he saw you. */
  dread?: boolean;
  /** A figure that isn't what its kind usually has (on the King's Stair, where there's somebody new on every step). */
  figure?: Pick<HuntDef, 'model' | 'as' | 'dye' | 'holds' | 'floats'> & { name?: string };
  /** Only a statue, so far (see tombs.ts); and made of stone, up and about or not. */
  statue?: boolean;
  stone?: boolean;
  /** ...and which of them (nobody in particular: whichever comes next). */
  who?: number;
  /** One of theirs on your puppet strings: seconds left of it (its `team` is yours meanwhile), and what it's hurt by when
      they snap. */
  strung?: number;
  snap?: number;
  /** The siege, once it's turned (see siege.ts): whose army it came with; and, for those standing round the ring, their
      place in it (nobody fights them there). */
  side?: Team;
  post?: { x: number; z: number };
  /** Only standing round it, to see how it comes out: nobody to fight, and nobody to help you (see `coatOf`). */
  watching?: boolean;
  /** An enemy mage's plate of hexagons (see lattice.ts); and when it last stopped a blow. */
  screen?: Screen;
  screened?: number;
  /** Seconds left of having locusts all over him (see locusts.ts): he's after nobody, and swats. */
  pester?: number;
  /** What you've put in him, if you have (see parasite.ts). */
  parasite?: Parasite;
  /** How far down in the ground he is, in steps (it's only drawn: he's still where he is), and how long it's got hold of him. */
  sunk?: number;
  mired?: number;
  /** Seconds left of lightning going through him (see shocked.ts): he can't lift a finger. */
  shocked?: number;
  /** Seconds left of being kept on one knee by a look from you (see subjugate.ts). */
  cowed?: number;
  /** Down on their knees, seeing to whoever's lying here. */
  tends?: { x: number; z: number };
  /** Hurt, but sitting up. */
  sits?: boolean;
  /** How long they've been outside the ring you're kept in, on their way into it (see `fence`). */
  outside?: number;
  /** One of yours who can hear your drum: seconds left of hitting harder and faster. */
  roused?: number;
  /** A training dummy in Magacia's yard: where it stands (it walks back there, and gets up again there). */
  home?: { x: number; z: number };
  /** Seconds he's to be left alone before he starts mending. */
  rest?: number;
  /** When stuck on something, step sideways for a moment. */
  sidestep: number;
  sideDir: number;
  moving: boolean;
  /** A hop aside from an incoming missile: seconds left, which way, and how long before it can dodge again. */
  dodge: number;
  dodgeX: number;
  dodgeZ: number;
  dodgeCd: number;
  /** Rolling clear of something (see roll.ts), the same way: seconds left of it, and how far it takes him. */
  roll?: number;
  rollFar?: number;
  /** Badly hurt: seconds left of falling back to regroup (once per life). */
  retreat: number;
  fled: boolean;
  /** Just come back in as a reinforcement: seconds left of waiting for a few more to go forward with. */
  rally: number;
  /** Fronts: which company it marches with, and so where across the field (x) it fights. */
  lane: number;
  /** The harm you've done it that hasn't been shown yet: a burst of hits close together shows as one number. */
  popAmt?: number;
  popAt?: number;
  popEl?: string;
  popFit?: Fit;
  /** Only burning (a slow trickle, shown every so often). */
  popTick?: boolean;
  /** The step this one last took a turn in, and how many steps apart its turns are just now (see LOD_MID). */
  stepped?: number;
  every?: number;
  /** Seconds left of a blow just caught on its shield or blade (a parry): what the scene shows as a block. */
  guard: number;
  /** Cut off and outnumbered: seconds before it can pull back to its friends again. */
  regroupCd: number;
  /** Bosses: seconds left of a charge, and before the next; and whether the dead have been called up yet. */
  charge: number;
  chargeCd: number;
  summoned: boolean;
  /** Seconds left reeling from a blow (a landing): it can't do anything. */
  stun: number;
  /** Thrown through the air by a special move: how high off the ground, rising (or falling) how fast, seconds left
      hanging at the top, and how fast it's carried along the ground. */
  air: number;
  vy: number;
  hang: number;
  kvx: number;
  kvz: number;
  /** Swordplay (see stepUnit). Which blow the one it's winding up is: 0 a plain one, 1 the quick second of a pair, 2 a
      heavy one that puts a man on his back, 3 the answer out of a parry. `blows` counts them (so the scene can tell a
      new one from the last), and `chain` is how many more are to follow this one without a pause. */
  swing: number;
  blows: number;
  /** What they have going of their own magic, if they've any (see foecast.ts). */
  casts?: FoeCast;
  chain: number;
  /** A stone in the way that's about to be struck (see `hew`); and how long they've been trying to get somewhere and not. */
  hew?: Obstacle;
  stuck?: number;
  /** How much of the way their legs would take them they're really getting (1: all of it), and where they were last. */
  gets?: number;
  wasX?: number;
  wasZ?: number;
  /** What the foe it's striking at will do about it, settled as the blow starts so both can play their part: 0 take
      it (or not be there), 1 catch it on shield or blade, 2 hop back out of its way (3 once he has, and it cuts air). */
  fate: number;
  /** Seconds left with its guard up, waiting for a blow it has seen coming. */
  brace: number;
  /** Seconds left on its back (knocked flat, or landed from a throw) before it's on its feet again. */
  down: number;
  /** Footwork between blows: seconds left of a step to the side of its foe (-2 once it has had this pause's), and
      which way (-1, 1). */
  shift: number;
  shiftDir: number;
  /** Its next blow answers one it has just caught (a riposte). */
  riposte: boolean;
  /** Seconds left of crowing over a foe it has just cut down. */
  cheer: number;
  /** Their champion's just been cut down in front of them: seconds of backing off from whoever did it. */
  daunt?: number;
  /** An archer up on a tower: which. (It stays there until it's shot down, or the tower is.) */
  perch?: Obstacle;
  /** The next spot to make for on the way to where it's going, when it can't go straight (`wayAt`: when to look again). */
  wayAt?: number;
  way?: { x: number; z: number } | null;
}

/** Something on its way down (it lands on whatever is beside it), or a keg about to go up. */
interface Doom {
  o: Obstacle;
  t: number;
  boom: boolean;
  /** It was your doing. */
  mine: boolean;
}
/** A catapult or a cannon, and whose it is. */
interface Engine {
  o: Obstacle;
  team: Team;
  gun: boolean;
  t: number;
}

export interface Projectile {
  id: number;
  team: Team;
  fromPlayer: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  /** Burst radius (0 hits only what it touches). */
  radius: number;
  element: Element | 'arrow' | 'spit';
  size: number;
  life: number;
  /** A grimoire's page (drawn as paper), the foe it's homing in on, and (for those that go through foes) who it's hit. */
  page?: boolean;
  seek?: number;
  pierce?: number[];
  /** A slice off the Demon Sword: it keeps to the lie of the land and cuts down any cover in its way (only what can't
      be broken stops it). */
  cleave?: boolean;
  /** Who shot it, so a deflected one can go back to them. */
  owner?: number;
  /** A spell's missile: which spell (how it's drawn in flight, and the script `<spell>.hit` played where it lands),
      whether the landing is all the script's doing (`inert`), and (an Arcane Orb) how long till it next lashes out. */
  spell?: string;
  inert?: boolean;
  /** Loosed by a heavy blow: it breaks what those break. */
  heavy?: boolean;
  lash?: number;
  /** A stone from a siege engine: how fast it's drawn down (it's lobbed), and what it does to what's built. */
  fall?: number;
  wreck?: number;
  /** Lobbed clean over whatever stands between: nothing stops it till there's only this much of its life left. */
  over?: number;
}

export type EffectKind = 'burst' | 'nova' | 'zap' | 'heal' | 'blink' | 'ward' | 'slash' | 'land' | 'deflect';

/** Something to draw for a moment: a burst, a ring, a lightning arc. */
export interface Effect {
  id: number;
  kind: EffectKind;
  element: Element | 'arrow' | 'spit';
  x: number;
  y: number;
  z: number;
  /** Zaps run from (x,y,z) to here. */
  x2: number;
  y2: number;
  z2: number;
  radius: number;
  age: number;
  life: number;
  /** Slashes: which way it faces, and how wide it sweeps (radians). */
  yaw?: number;
  arc?: number;
}

export interface Pickup {
  id: number;
  /** (`scroll`: a spell, to whoever picks it up.) */
  kind: 'gold' | 'mana' | 'health' | 'scroll' | 'bag';
  x: number;
  y: number;
  z: number;
  amount: number;
  life: number;
  /** On its way to you, and for how long it has been (see gather.ts). */
  drawn?: number;
}

export interface CapturePoint {
  x: number;
  z: number;
  /** -1 nobody's, else the team holding it. */
  owner: -1 | Team;
  /** +1 fully yours, -1 fully theirs. */
  progress: number;
}

export interface Battle {
  /** The harder level it's been taken at, if it has (see engine/harder.ts). */
  harder?: number;
  contract: ContractDef;
  /** Fronts: reinforcements left to each side. */
  tickets: [number, number];
  points: CapturePoint[];
  /** Raids: the wave being fought (1-based) of how many, and the pause before the next. */
  wave: number;
  waves: number;
  waveTimer: number;
  drain: number;
  result: 'victory' | 'defeat' | null;
  kills: number;
  loot: number;
  /** News from the field, newest first. */
  feed: string[];
  /** How you fought, for the grade at the end (see engine/grade.ts). */
  report: BattleReport;
  /** Fronts: what each side's companies have been told to do (see command.ts), when they'll next be told, and when
      word of it last reached you. */
  orders?: [Order[], Order[]];
  ordersAt?: number;
  toldAt?: number;
  /** The License exam, if that's what this is (see exam.ts). */
  exam?: Exam;
  /** Perrin Rook, when they're on this contract too (see rival.ts). */
  rival?: Rival;
  /** The siege where it all comes out (see siege.ts), and the war where it's settled (see sunder.ts). */
  siege?: Siege;
  sunder?: Sunder;
  /** Emeric Lorne, at the end of it (see king.ts). */
  king?: King;
  /** The night the village burns (see cause.ts). */
  cause?: Cause;
  /** Speaker Rime, somewhere up ahead of you (see stalk.ts). */
  stalk?: Stalk;
  /** One of the nights between the big battles (see night.ts). */
  night?: Night;
  /** What this contract's out to put down, if it's one of its own (see hunt.ts). */
  hunt?: Hunt;
  gravity?: Gravity;
  /** A gate that's shut for as long as they've got hold of it: what's in your way (broken, once it's up). */
  shut?: Obstacle[];
  /** What's left of Elderhay's tree. */
  stump?: Obstacle;
  /** Somewhere to hang Pell's feather, if you've got it with you. */
  feather?: FeatherPost;
  /** The King's Stair (see climb.ts). */
  climb?: Climb;
  /** A scroll one of their champions is carrying: the spell on it, and what's become of it. It falls when you fell one. */
  scroll?: { id: SpellId; is: 'held' | 'lying' | 'read'; at: number };
}


export type SimEvent = { type: 'interact'; station: Station } | { type: 'hooked' } | { type: 'finished'; result: ContractResult } | { type: 'departed' } | { type: 'scroll'; id: SpellId } | { type: 'stepWon'; step: number; run: StairRun } | { type: 'watch'; x: number; z: number; now?: boolean } | { type: 'recalled' } | { type: 'trailed' };

export interface Sim {
  /** The pet that's with you, if one is; and one that's waiting in the city to be made friends with (see pet.ts). */
  pet?: Mate | null;
  /** The Pet Room: all the others, and what they're up to (see petroom.ts). */
  den?: Den;
  meet?: Mate | null;
  /** Snow lying on the field (snowfield.ts); and water (floodwater.ts). */
  snow?: Snow;
  /** Seconds till his bells are heard again, a long way off; and the notes of them still to come (see distantBells). */
  bells?: number;
  pealing?: { at: number; x: number; z: number; vol: number }[];
  flood?: Flood;
  /** What there is to fish with, off the end of the Sky Dock; and the cast that's out, if one is (see fishing.ts). */
  tackle?: { rod: RodId; lure: number } | null;
  fish?: Fish | null;
  casts?: number;
  pushing?: boolean;
  /** Who in the city has something to say to you (see `waiting` in engine/quests.ts), by station and school. */
  marks?: Record<string, 'step' | 'offer' | 'busy'>;
  /** Up in the tower, while they're talking: who, who's looked at, and where the order is. */
  council?: { n: number; who: string; view: View; order?: 'chair' | 'hand' | 'door' | 'knock' | 'write' | 'press' | 'open' } | null;
  /** The city seen from the air, going slowly round over it, and you not in it (what came after is told over this). */
  aloft?: boolean;
  /** Perrin's gone from the fountain. */
  rookGone?: boolean;
  /** What the mage brings to the fight, as of this step. */
  worn?: BattleStats;
  /** When the training yard's ground is to start filling in, and (as it does) the next bit of it. */
  mendAt?: number;
  mendNext?: number;
  /** Playtesting: how many times you've drawn blood (see castSpell). */
  lots?: number;
  /** Your power, while the scales are up (see scales.ts) and in Magacia. */
  power?: number;
  /** Your spells that are round the wheel just now and not on a button: when each is ready (by `time`). */
  aside?: Partial<Record<SpellId, number>>;
  /** The name of the last spell or special move you used (shown small on the HUD, to tell them apart). */
  used?: string;
  arena: Arena;
  player: Player;
  units: Unit[];
  projectiles: Projectile[];
  effects: Effect[];
  pickups: Pickup[];
  battle: Battle | null;
  /** Hub: the station close enough to talk to. */
  near: Station | null;
  /** The foe you've locked on to (its uid), if any: spells go to it wherever the camera looks. */
  lock: number | null;
  /** Whoever you were aiming at a moment ago, without a lock: it stays on them unless somebody's clearly more in the way. */
  aimed?: number;
  /** The portal you're travelling by, if there is one. */
  gate: Gate | null;
  /** A special move playing (the world all but held while it does), what it has for the scene to show, and the
      moment's feel (shake, flash...). */
  cut: Cut | null;
  /** One that's been called for up in the air: you come down first, fast, and it begins where you land. */
  due?: { args: [id: string, def: CutDef, element: Element, color: string, full: number, spell: boolean, blade: string]; camYaw: number; t: number; /** What it really took out of you. */ paid?: { mana: number; hp: number } } | null;
  cues: Cue[];
  feel: Feel;
  time: number;
  random: () => number;
  /** How long the step being worked out is. */
  dt?: number;
  nextId: number;
  /** How much harm you've been doing lately (it fades): the more, the more of them come after you. */
  menace: number;
  /** What anybody can tell about you by watching (see wits.ts). */
  wits?: Wits;
  /** 0..1: how sharp those against you are (see `keenness`). */
  keen?: number;
  /** How much more a blow of any of theirs is worth against you, past the first few jobs (see `fierce` in hunt.ts). */
  fierce?: number;
  /** The soldier of yours whose eyes the arrival is first seen through (he stops fighting to look up). */
  witness: number | null;
  /** Where the portal has dropped you this battle, and where you last fell: it opens somewhere else each time. */
  drops?: { x: number; z: number }[];
  /** The ways you come to this one: the first, then for each time you come back (none: out of the sky, always). */
  coming?: { ways: Way[]; staff: StaffId };
  /** Where the last firestorm went up, and when. */
  whirl?: { x: number; z: number; at: number };
  /** The last thing said over a foe, and when. */
  said?: { w: string; at: number };
  /** Blows traded so far by the pair in the opening shot (every third one lands; the rest are caught). */
  duelBlows?: number;
  /** Damage numbers waiting to be shown (see Pop), and the foes whose numbers are still adding up. */
  pops?: Pop[];
  popWait?: Unit[];
  /** When (by `clock`) it was last said that a blow was strong, or weak. */
  fitSaid?: number;
  /** Seconds passed, not slowed by a special move or the drop (the numbers keep their own time). */
  clock?: number;
  /** Who stands where, as of the last step (see Tactics.grid): for missiles looking for whoever they've hit. */
  grid?: Map<number, Unit[]>;
  /** Steps taken (far-off soldiers take turns to think: see LOD_EVERY). */
  tick?: number;
  /** Spells under way (each a script: see cutaway.ts and spells.ts), and seconds for which the world hangs because a
      great blow has just landed. */
  acts?: Act[];
  /** Who of theirs is tied to whom, by the Commonwood's roots. */
  ties?: Tie[];
  /** Everybody with a parasite of yours in him, and what it's brought you so far (see parasite.ts). */
  feast?: Feast<Unit>;
  /** What weather a mage has called down, if one has (see engine/weather.ts). */
  weather?: Weather;
  hitstop?: number;
  /** When (by `clock`) a blow of yours last made the world catch (so a flurry doesn't hold it still). */
  punchAt?: number;
  /** The ways across the field, what's coming down, what's burning, and the siege engines (see stepField). */
  nav?: Nav;
  doom?: Doom[];
  blaze?: Obstacle[];
  blazeAt?: number;
  engines?: Engine[];
}

function makePlayer(arena: Arena, stats: BattleStats, lives: number): Player {
  const s = arena.spawns[0];
  return {
    x: s.x,
    y: arena.heightAt(s.x, s.z),
    z: s.z,
    vy: 0,
    yaw: Math.PI,
    onGround: true,
    hp: stats.maxHp,
    mana: stats.maxMana,
    shield: 0,
    shieldTime: 0,
    staffCd: 0,
    spellCd: [0, 0, 0],
    casting: 0,
    charge: 0,
    blinked: 9,
    vx: 0,
    vz: 0,
    dash: null,
    early: { blink: 0, jump: 0, cast: false, x: 0, z: 0 },
    steer: { x: 0, z: 1, age: 9 },
    plunge: 0,
    aired: false,
    hover: 0,
    castWhat: '',
    casts: 0,
    blinkCd: 0,
    safe: 0,
    speed: 0,
    down: 0,
    lives,
    flash: 0,
    combo: 0,
    comboTime: 0,
    pages: 0,
    stormCd: 0,
    lit: false,
    slices: 0,
    souls: SOULS_START,
    iron: 0,
    stored: 0,
    mark: 0,
    litIdle: 0,
    swingHit: 0,
    lunge: 0,
    lungeX: 0,
    lungeZ: 0,
    sputter: 0,
    deflects: 0,
    travel: null,
    surge: 0,
    surgeRoom: 0,
  };
}

/** On the field and on your feet: something the other side can see, aim at and hit. */
const present = (p: Player) => p.down === 0 && !p.travel;
/** Somebody they could go for: there, and not a shadow on the ground. (The great ones know where you are all the same.) */
const seen = (p: Player, by?: Unit) => present(p) && ((!p.shade && !((p.unseen ?? 0) > 0)) || !!by && (by.def.kind === 'boss' || !!by.rook));
/** What a spell of this kind of magic is worth to you now, for what you've brought up out of your shadow. */
const steep = (p: Player, element: Element) => 1 + (element !== 'shadow' ? 0 : p.shade ? steepedBy(p.shade.t) : (p.steeped?.more ?? 0));
/** Up you come. (It's not ready again till a while after.) */
function surface(sim: Sim, loadout: Loadout, stats: BattleStats) {
  const p = sim.player;
  if (!p.shade) return;
  const more = steepedBy(p.shade.t);
  p.shade = null;
  p.steeped = more > 0 ? { more, left: SHADE_KEEPS } : null;
  p.rising = SURFACES;
  p.safe = Math.max(p.safe, 0.5);
  const slot = loadout.spells.indexOf('shadowtravel');
  if (slot >= 0) p.spellCd[slot] = SPELLS.shadowtravel.cooldown * (1 - stats.ease);
  startAct(sim, 'shadowtravel.up', 'shadow', { x: p.x, y: p.y, z: p.z, pow: more });
}
/** Spent, on something of shadow. */
function spendSteeped(sim: Sim) {
  const p = sim.player;
  if (!p.steeped) return;
  if (sim.battle) feed(sim.battle, `Out of the shadows: +${Math.round(p.steeped.more * 100)}%`);
  p.steeped = null;
}

const PET_STATIONS = new Map<PetKind, Station>();
const petStation = ({ kind }: Mate) => {
  let s = PET_STATIONS.get(kind);
  if (!s) PET_STATIONS.set(kind, (s = { id: 'pet', name: PETS[kind].name, keeper: PETS[kind].name, x: 0, z: 0, rot: 0, color: '#fff', pet: kind }));
  return s;
};

/** Magacia: nobody to fight, four stations to visit. (`seed`: a new one each visit, or its luck runs the same way every time: the same blood drawn, in the same
    order, whenever you go to the yard.) */
export function makeHubSim(stats: BattleStats, rook = false, from?: Element | 'tower' | 'lodge' | 'cells', seed = 1, hob = false, vennHome = false): Sim {
  return visit(makeHub(rook, from, hob, vennHome), stats, seed);
}
/** Inside one of its schools. */
export function makeSchoolSim(stats: BattleStats, school: Element, seed = 1): Sim {
  return visit(makeSchool(school), stats, seed);
}
/** Up in the Concord's tower, with whoever's at the table. */
export function makeTowerSim(stats: BattleStats, council: string[], seed = 1, stairs = false, from?: 'cellar', laid = false): Sim {
  return visit(makeTower(council, stairs, from, laid), stats, seed);
}
export const makeCellsSim = (stats: BattleStats, cells: NonNullable<Arena['cells']>, seed = 1): Sim => visit(makeCells(cells), stats, seed);
export const makeCellarSim = (stats: BattleStats, open: boolean, seed = 1): Sim => visit(makeCellar(open), stats, seed);
/** The King's portal's no longer sealed: it's as Magacia's own from here on. */
export function unseal(sim: Sim) {
  if (sim.arena.cellar !== 'shut') return;
  Object.assign(sim.arena, { cellar: 'open', portal: CELLAR_GATE });
  sim.gate = { ...CELLAR_GATE, sky: false, power: 0, closing: false };
  for (const s of sim.arena.stations) if (s.id === 'seal') s.name = 'The King’s Portal';
}
/** In Lantern House: its hall, your own room, Venn's, or the pets'. */
export const makeLodgeSim = (stats: BattleStats, perrin: boolean, from?: 'room' | 'study' | 'pets', seed = 1): Sim => visit(makeLodge(perrin, from), stats, seed);
export const makeRoomSim = (stats: BattleStats, seed = 1): Sim => visit(makeRoom(), stats, seed);
export const makeStudySim = (stats: BattleStats, seed = 1, home = true, caller = false): Sim => visit(makeStudy(home, caller), stats, seed);
export const makePetroomSim = (stats: BattleStats, seed = 1): Sim => visit(makePetroom(), stats, seed);
function visit(arena: Arena, stats: BattleStats, seed: number): Sim {
  const gate: Gate | null = arena.portal ? { ...arena.portal, sky: false, power: 0, closing: false } : null;
  const sim: Sim = { arena, player: makePlayer(arena, stats, 0), units: [], projectiles: [], effects: [], pickups: [], battle: null, near: null, lock: null, gate, cut: null, cues: [], feel: emptyFeel(), time: 0, random: rng(seed), nextId: 1, menace: 0, witness: null };
  // The training yard's dummies: a Champion in the middle, soldiers and an archer round it.
  const y = arena.yard;
  if (y) {
    const kinds: UnitKind[] = ['brute', 'soldier', 'soldier', 'archer', 'soldier', 'soldier', 'mage'];
    kinds.forEach((kind, i) => {
      const a = i === 0 ? 0 : (i / 6) * Math.PI * 2 + 0.4;
      const d = i === 0 ? 0 : 8.5;
      const u = spawnUnit(sim, 1, kind, y.x + Math.sin(a) * d, y.z + Math.cos(a) * d, 1);
      u.home = { x: u.x, z: u.z };
      u.yaw = Math.atan2(-y.x, -y.z);
      // (One of each to try things on, as far as they go; and the Champion's nothing in particular.)
      if (i > 0) u.element = WHEEL[i - 1];
    });
  }
  return sim;
}

/** Perrin, off from beside the fountain (if that's where they were). */
export function rookLeaves(sim: Sim) {
  const s = sim.arena.stations.find((q) => q.id === 'rook');
  if (!s) return;
  sim.arena.stations = sim.arena.stations.filter((q) => q !== s);
  sim.rookGone = true;
  startAct(sim, 'rook.vanish', 'storm', { x: s.x * 1.08, y: sim.arena.heightAt(s.x * 1.08, s.z * 1.08), z: s.z * 1.08, pow: 0 });
}

/** At the end of the dock: the one button casts, and pulls, and brings the line in; and there's nothing else to do there with
    what's in your hands. Set off anywhere, and the line comes in by itself. */
function stepLine(sim: Sim, lure: number, input: Input, events: SimEvent[], dt: number) {
  const p = sim.player;
  const f = sim.fish;
  if (!f && sim.near?.id !== 'fish') return;
  const down = input.interact || input.cast || input.heavy;
  const push = down && !sim.pushing;
  sim.pushing = down;
  input.interact = input.cast = input.heavy = input.special = false;
  input.spells.fill(false);
  if (f && (Math.hypot(input.moveX, input.moveY) > 0.35 || input.jump || input.blink || p.travel)) {
    sim.fish = null;
    return;
  }
  let what = f && push ? press(f) : null;
  if (push && !f && p.onGround) what = 'cast';
  if (what === 'in') sim.fish = null;
  else if (what === 'cast') sim.fish = castFrom(p.x, p.z, f ? f.yaw : p.yaw, sim.random, (f?.n ?? sim.casts ?? 0) + 1);
  else if (what === 'hook') events.push({ type: 'hooked' });
  const now = sim.fish;
  if (!now) return;
  sim.casts = now.n;
  // (Round to face it.)
  p.yaw += Math.atan2(Math.sin(now.yaw - p.yaw), Math.cos(now.yaw - p.yaw)) * (1 - Math.exp(-14 * dt));
  if (stepFish(now, dt, lure, sim.random) === 'over') sim.fish = null;
}

/** Standing in Magacia's training yard. */
export function inYard(sim: Sim): boolean {
  const y = sim.arena.yard;
  return !!y && !sim.battle && Math.hypot(sim.player.x - y.x, sim.player.z - y.z) < y.r + 0.5;
}

/** Locusts all over him: he staggers this way and that, whichever way he was going, and has no eyes for anybody. */
function flail(sim: Sim, u: Unit, dt: number) {
  Object.assign(u, { target: null, retarget: 0.15, brace: 0, chain: 0, charge: 0, retreat: 0 });
  if (u.state !== 'move') u.state = 'move';
  const turn = Math.floor(sim.time / 0.8 + whim(u.uid, 3));
  const way = whim(u.uid, turn) * Math.PI * 2;
  if (!u.perch && whim(u.uid, turn + 0.5) < 0.62) {
    const v = u.def.speed * 0.34 * (u.slow > 0 ? 0.5 : 1) * dt;
    moveBody(sim.arena, u, Math.sin(way) * v, Math.cos(way) * v, 0.45 * u.def.scale);
    u.moving = true;
  }
  u.yaw = way + 0.6 * Math.sin(sim.time * 3 + u.uid);
}

/** Let go of by the ground, he comes up out of it (at once, if he's been thrown). */
function climbOut(u: Unit, dt: number) {
  if (!u.sunk || u.state === 'dead') return;
  if ((u.mired = Math.max(0, (u.mired ?? 0) - dt)) > 0 && u.air <= 0) return;
  u.sunk = u.air > 0 ? 0 : Math.max(0, u.sunk - 2.2 * dt);
}

/** How much there is to one in Magacia's yard, in blows of yours (the Champion, more); and the seconds he's left alone before he mends. */
const YARD_HEALTH = 20;
const YARD_CHAMPION = 32;
const YARD_LULL = 2.5;
/** A training dummy: takes what it's given, goes flying, falls, gets up, walks back to its spot; never fights. */
function stepDummy(sim: Sim, u: Unit, dt: number) {
  // (In the yard he's as tough as whoever's come to hit him needs: there's nothing to be learnt from one who's gone at a touch.)
  if (!sim.battle && sim.power) {
    const most = Math.round(sim.power * (u.def.kind === 'brute' ? YARD_CHAMPION : YARD_HEALTH));
    if (u.maxHp !== most) Object.assign(u, { hp: (u.hp / u.maxHp) * most, maxHp: most });
  }
  climbOut(u, dt);
  u.flash = Math.max(0, u.flash - dt);
  u.slow = Math.max(0, u.slow - dt);
  if (u.frozen) u.frozen = Math.max(0, u.frozen - dt);
  if (u.kept !== undefined && u.state !== 'dead') u.kept = undefined;
  if (u.wet) u.wet = Math.max(0, u.wet - dt);
  u.moving = false;
  if (fly(sim, u, dt)) return;
  const home = u.home!;
  if (u.state === 'dead') {
    if (stillKept(u, dt)) return;
    u.timer = Math.min(u.timer, 2) - dt;
    if (u.timer <= 0) Object.assign(u, { x: home.x, z: home.z, hp: u.maxHp, state: 'move', timer: 0, burn: 0, down: 0, stun: 0, slow: 0 });
    u.y = sim.arena.heightAt(u.x, u.z);
    return;
  }
  if (u.burn > 0) {
    u.burn -= dt;
    damageUnit(sim, u, u.burnDps * dt, true, 'arcane', true);
    if ((u.state as UnitState) === 'dead') return;
  }
  if (u.pester) u.pester = Math.max(0, u.pester - dt);
  if (u.cowed) u.cowed = Math.max(0, u.cowed - dt);
  if (u.shocked && u.down <= 0) u.shocked = Math.max(0, u.shocked - dt);
  if (u.down > 0) u.down -= dt;
  else if (u.stun > 0) u.stun -= dt;
  else if (u.pester) flail(sim, u, dt);
  else {
    const dx = home.x - u.x;
    const dz = home.z - u.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.3) {
      const s = Math.min(d, u.def.speed * 0.6 * dt);
      u.x += (dx / d) * s;
      u.z += (dz / d) * s;
      u.yaw = Math.atan2(dx, dz);
      u.moving = true;
    } else u.yaw = Math.atan2(sim.player.x - u.x, sim.player.z - u.z);
  }
  u.y = sim.arena.heightAt(u.x, u.z);
  // (Left alone a while, he's himself again.)
  if ((u.rest ?? 0) > 0) u.rest = u.rest! - dt;
  else u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (sim.battle ? 0.08 : 0.35) * dt);
}

/** The cover near a spot, looked up rather than searched for: with hundreds on the field, checking every soldier
    against every rock on it, every step, is most of what a battle costs. Each square of the field lists the cover
    within COVER_REACH of it (so anything asking about cover closer than that need only look in its own square). */
const COVER_CELL = 8;
const COVER_REACH = 6;
interface CoverGrid {
  n: number;
  cols: number;
  rows: number;
  x0: number;
  z0: number;
  cells: Obstacle[][];
}
const coverGrids = new WeakMap<Obstacle[], CoverGrid>();
let lastCover: CoverGrid | null = null;
let lastCoverOf: Obstacle[] | null = null;
export function coverNear(arena: Arena, x: number, z: number): Obstacle[] {
  const all = arena.obstacles;
  // (Nearly always the same field as last time.)
  let g = lastCover && lastCoverOf === all ? lastCover : coverGrids.get(all);
  if (!g || g.n !== all.length) {
    const hx = arena.halfX + (arena.yard ? 40 : 24);
    const hz = (arena.round ? arena.halfX : arena.halfZ) + (arena.yard ? 40 : 24);
    const cols = Math.ceil((hx * 2) / COVER_CELL);
    const rows = Math.ceil((hz * 2) / COVER_CELL);
    g = { n: all.length, cols, rows, x0: -hx, z0: -hz, cells: Array.from({ length: cols * rows }, () => []) };
    for (const o of all) {
      // (A tree's crown is wider than its trunk.)
      const reach = Math.max(o.r, 1.5 * o.s) + COVER_REACH;
      const c0 = Math.max(0, Math.floor((o.x - reach - g.x0) / COVER_CELL));
      const c1 = Math.min(cols - 1, Math.floor((o.x + reach - g.x0) / COVER_CELL));
      const r0 = Math.max(0, Math.floor((o.z - reach - g.z0) / COVER_CELL));
      const r1 = Math.min(rows - 1, Math.floor((o.z + reach - g.z0) / COVER_CELL));
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) g.cells[c * rows + r].push(o);
    }
    coverGrids.set(all, g);
  }
  lastCover = g;
  lastCoverOf = all;
  const c = Math.floor((x - g.x0) / COVER_CELL);
  const r = Math.floor((z - g.z0) / COVER_CELL);
  // (Off the edge of the map, somehow: the long way.)
  if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return all;
  return g.cells[c * g.rows + r];
}

function blocked(arena: Arena, x: number, z: number, radius: number, cover = coverNear(arena, x, z)): boolean {
  for (const o of cover) {
    if (o.broken) continue;
    const dx = o.x - x;
    const dz = o.z - z;
    const rr = o.r + radius;
    if (dx < rr && dx > -rr && dz < rr && dz > -rr && dx * dx + dz * dz < rr * rr) return true;
  }
  return false;
}

/** The nearest clear ground to (x, z): nothing should ever be placed inside a rock, where it could neither move nor be hit. */
function freeSpot(arena: Arena, x: number, z: number, radius: number): { x: number; z: number } {
  if (arena.round) ({ x, z } = keepInHub(arena, x, z, 3));
  else {
    x = Math.min(arena.halfX - 3, Math.max(-arena.halfX + 3, x));
    z = Math.min(arena.halfZ - 3, Math.max(-arena.halfZ + 3, z));
  }
  for (let ring = 0; ring < 12; ring++) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + ring;
      const px = x + Math.sin(a) * ring * 1.2;
      const pz = z + Math.cos(a) * ring * 1.2;
      if (!blocked(arena, px, pz, radius + 0.3)) return { x: px, z: pz };
      if (ring === 0) break;
    }
  }
  return { x, z };
}

/** (`tough`: so many times the health and the blow of any other of their level.) */
export function spawnUnit(sim: Sim, team: Team, kind: UnitKind, x: number, z: number, level = levelOf(sim), tough = 1): Unit {
  const def = UNITS[kind];
  ({ x, z } = freeSpot(sim.arena, x, z, 0.5 * def.scale));
  const par = parOf(level);
  const maxHp = Math.round(par.attack * def.hp * tough);
  const u: Unit = {
    uid: sim.nextId++,
    team,
    def,
    element: sim.battle ? foeElement(sim.battle.contract, team, kind) : undefined,
    x,
    y: sim.arena.heightAt(x, z),
    z,
    yaw: team === 0 ? Math.PI : 0,
    vx: 0,
    vz: 0,
    hp: maxHp,
    maxHp,
    level,
    defense: par.defense * def.guard,
    damage: par.attack * def.damage * tough,
    harm: par.health * def.harm * bite(level) * tough * (team === 1 ? sim.fierce ?? 1 : 1),
    state: 'move',
    timer: 0,
    target: null,
    retarget: sim.random() * 0.5,
    slow: 0,
    burn: 0,
    burnDps: 0,
    flash: 0,
    sidestep: 0,
    sideDir: 1,
    moving: false,
    dodge: 0,
    dodgeX: 0,
    dodgeZ: 0,
    dodgeCd: 0,
    retreat: 0,
    fled: false,
    rally: 0,
    lane: 0,
    guard: 0,
    regroupCd: 0,
    charge: 0,
    chargeCd: 2,
    summoned: false,
    stun: 0,
    swing: 0,
    blows: 0,
    chain: 0,
    fate: 0,
    brace: 0,
    down: 0,
    shift: 0,
    shiftDir: 1,
    riposte: false,
    cheer: 0,
    air: 0,
    vy: 0,
    hang: 0,
    kvx: 0,
    kvz: 0,
  };
  if (kind === 'mage') u.screen = makeScreen(maxHp, u.yaw);
  sim.units.push(u);
  return u;
}

/** A side's line-up: mostly soldiers, some archers, a champion or two in bigger armies. */
/** A war, not a skirmish: each side fields this many times the contract's count (up to a limit a phone can draw). */
const ARMY_SCALE = 6;
const ARMY_MAX = 80;
/** With more than this many on the field, those further off think less often (and make up the time in one go): one
    step in three for the shapes in the mist beyond LOD_MID metres of you, one in eight for those past LOD_FAR, whom
    the mist hides altogether (it closes in at about 56). */
const LOD_ARMY = 80;
const LOD_MID = 32;
const LOD_MID_EVERY = 3;
const LOD_FAR = 60;
const LOD_FAR_EVERY = 8;
export const armySize = (n: number) => Math.min(ARMY_MAX, Math.round(n * ARMY_SCALE));
/** You're hired by the side that's outnumbered: on a front it fields this share of what the enemy does (the reserves
    are even, so the line can still be held: the mage they hired has to make up the difference). */
export const UNDERDOG = 0.7;
/** Fewer, but the better soldiers: each of yours on a front is this much hardier and hits this much harder, or the line
    would be gone before you landed. (Set, with HERO_KILL, by the bot that plays every contract: see bot.test.ts. The
    last front is the touchiest: a little either way and the bot is knocked down there and loses its grade.) */
const VETERANS = 1.27;
export const alliedArmy = (c: ContractDef) => Math.max(4, Math.round(armySize(c.enemies) * UNDERDOG));

/** A front is fought by companies spread across the field, each up its own stretch of it, not one block in the middle:
    where across the field (x) each marches. */
export const LANES = [-50, -17, 17, 50];
/** A front's reserves: this many soldiers for each one the contract counts (armies are that much bigger too). */
export const TICKETS = 7;
/** What shortens a front without thinning the armies. A foe you fell yourself costs their side this many of its
    reserves, not one: the mage they hired is what the line is afraid of. And the banners are worth holding: each one
    you hold more than they do bleeds this share of their starting reserves every second (and theirs bleed yours). */
const HERO_KILL = 4;
const BANNER_BLEED = 0.0022;
/** Each company drawn up this many abreast. */
const COMPANY_FILE = 6;

/** (`mages`: a few of the archers are mages instead, spread among the companies. Theirs only: yours hired you.) */
function armyKinds(n: number, mages = false): UnitKind[] {
  return Array.from({ length: n }, (_, i) => (mages && i % 15 === 5 ? 'mage' : i % 9 === 8 ? 'brute' : i % 3 === 2 ? 'archer' : 'soldier'));
}

function feed(b: Battle, line: string) {
  b.feed.unshift(line);
  if (b.feed.length > 6) b.feed.length = 6;
}

function spawnWave(sim: Sim, b: Battle) {
  const c = b.contract;
  // (A hunt's last of them come whether or not you've dealt with the first: fewer, by however many are still about.)
  const n = Math.max(0, Math.round((c.enemies + (b.wave - 1) * 2) * 1.6) - (b.hunt ? sim.units.filter((u) => u.team === 1 && u.state !== 'dead').length : 0));
  const s = sim.arena.spawns[1];
  const p = sim.player;
  const apart = (x: number, z: number) => {
    const d = Math.hypot(x - p.x, z - p.z);
    return d > 18 && d < 58;
  };
  const beds: { x: number; z: number }[] = sim.arena.obstacles.filter((o) => o.kind === 'grave' && !o.of && o.r < 1.5 && apart(o.x, o.z));
  if (sim.arena.land?.wet) for (let i = 0; i < 40; i++) {
    const x = p.x + (sim.random() - 0.5) * 80;
    const z = p.z + (sim.random() - 0.5) * 80;
    const h = Math.abs(x) < sim.arena.halfX - 4 && Math.abs(z) < sim.arena.halfZ - 4 ? sim.arena.heightAt(x, z) : 9;
    if (h < 0.1 && h > -0.35 && apart(x, z)) beds.push({ x, z });
  }
  for (let i = 0; i < n; i++) {
    const kind: UnitKind = i % 3 === 2 ? 'spitter' : 'fiend';
    // Some of them were here all along: up out of the graves (or the water), not far from you.
    const bed = i % 5 > 2 ? beds[Math.floor(sim.random() * beds.length)] : undefined;
    if (bed) {
      const u = spawnUnit(sim, 1, kind, bed.x + (sim.random() - 0.5) * 2, bed.z + (sim.random() - 0.5) * 2, c.level, 1 + 0.08 * (b.wave - 1));
      u.down = 1.2 + sim.random() * 2.2;
      if (sim.time > 0) sim.cues.push({ type: 'sparks', x: u.x, y: u.y + 0.2, z: u.z, count: 12, speed: 5, emit: { life: 0.9, size: 0.4, color: '#6f5a44', gravity: 14, drag: 1, glow: false }, ring: false });
      continue;
    }
    const u = spawnUnit(sim, 1, kind, s.x + (sim.random() - 0.5) * 60, s.z + sim.random() * 16 + 94, c.level, 1 + 0.08 * (b.wave - 1));
    // (Some of their mages have the trick of the lattice.)
    if (kind === 'spitter' && i % 6 === 5) u.screen = makeScreen(u.maxHp, u.yaw);
  }
  if (b.wave === b.waves) {
    if (b.hunt) {
      arrive(sim, b.hunt, b, b.hunt.lair.x, b.hunt.lair.z);
      return;
    }
    const u = spawnUnit(sim, 1, 'boss', s.x, s.z + 88, c.level);
    // (In his own crypt, it's him.)
    const king = c.id === 'crypt';
    if (king) u.def = { ...u.def, name: 'Hollow King' };
    // (Only in a job that's just what it says it is: the Stair, the King's own and the like have whoever's theirs.)
    const { stair, harm, blow, quick, hp } = tough(c.level);
    if (stair && sim.fierce) {
      u.harm *= blow / fierce(c.level);
      u.hp = u.maxHp = Math.round(u.maxHp * hp);
      const def: HuntDef = { name: u.def.name, element: u.element ?? 'shadow', model: 'boneGolem', as: 'warlord', scale: u.def.scale, hp: 0, moves: ['ring', 'marks', 'lines', 'grasp'], at: [0, 0], seek: '', sign: '', hello: [], half: [], end: [] };
      b.hunt = { ...makeHunt({ ...c, hunt: def }, { x: u.x, z: u.z }), who: u, harm, quick, stair, horde: true };
    }
    feed(b, king ? 'The Hollow King’s got up!' : 'Something huge is coming!');
  } else feed(b, `Wave ${b.wave} of ${b.waves}!`);
}

/** The warband gets back on its feet, between waves. */
function onTheirFeet(sim: Sim) {
  const p = sim.player;
  for (const u of sim.units) {
    if (u.state !== 'dead' || u.team !== 0) continue;
    const s = freeSpot(sim.arena, p.x + (sim.random() - 0.5) * 6, p.z + 3, 0.5 * u.def.scale);
    Object.assign(u, { state: 'move', hp: u.maxHp, x: s.x, z: s.z });
  }
}
/** Whoever's on this step of the King's Stair is on it. */
function arriveStep(sim: Sim, b: Battle, n: number, x: number, z: number) {
  const def = stepAt(n);
  const hard = hardAt(n);
  b.hunt = { ...makeHunt({ ...b.contract, hunt: def }, { x, z }), wait: 2.6, harm: hard.harm, quick: hard.quick, stair: n, level: hard.level };
  // (They get to know you better all the way up.)
  sim.keen = Math.min(1, 0.2 + 0.04 * n);
  const up = (o: Pick<HuntDef, 'name' | 'element' | 'model' | 'as' | 'scale' | 'floats'>, x: number, z: number, share: number, you = false, person?: 'rime') => {
    const u = spawnUnit(sim, 1, 'boss', x, z, hard.level);
    // (Nothing's strong against you.)
    Object.assign(u, { element: you ? undefined : o.element, def: { ...u.def, name: o.name, scale: o.scale }, summoned: true, yaw: Math.atan2(sim.player.x - u.x, sim.player.z - u.z), stun: 1.6, harm: hard.blow * share, damage: parOf(hard.level).attack * share });
    u.hp = u.maxHp = Math.round(hard.hp * share);
    if (you) Object.assign(u, { look: 'you', dread: n === SUMMIT });
    else if (person) u.look = person;
    else u.figure = { model: o.model, as: o.as, floats: o.floats, name: o.name };
    startAct(sim, 'hunt.arrive', def.element, { x: u.x, y: u.y, z: u.z, pow: 0 });
    return u;
  };
  const u = (b.hunt.who = up(def, x, z, 1, def.you, def.person));
  setLock(sim, u.uid);
  def.with?.forEach((w, i) => up(w, x + (i ? -6 : 6), z + 2, def.with!.length > 1 ? 0.32 : 0.45));
  say(b.hunt, def.hello);
}
/** What going up it asks of the world (see climb.ts). */
function climbKit(sim: Sim, b: Battle, own: BattleStats, stats: BattleStats, events: SimEvent[]): ClimbKit {
  const p = sim.player;
  return {
    show() {
      const yaw = p.yaw;
      sim.cut = blankCut(sim.nextId++, {
        id: FIRST_SIGHT, name: '', element: 'light', color: ELEMENT_COLOR_OF.light, core: CORE_OF.light, dur: cutDef(FIRST_SIGHT)!.dur, swept: true,
        px: p.x, py: p.y, pz: p.z, ph: HERO_HEIGHT, yaw, ax: 0, ay: sim.arena.heightAt(0, 0), az: 0, victims: [],
      });
      p.casting = p.speed = 0;
    },
    come: (n, x, z) => arriveStep(sim, b, n, x, z),
    clear: () => b.hunt?.who?.state === 'dead' && !b.hunt.line && !b.hunt.queue.length,
    gone() {
      sim.units = sim.units.filter((u) => u.pet);
      sim.projectiles = [];
      sim.lock = null;
      b.hunt = undefined;
    },
    act: (id) => void startAct(sim, id, 'light', { x: 0, y: sim.arena.heightAt(0, 0), z: 0, pow: 0 }),
    mend: () => rebuild(sim),
    heal(share) {
      p.hp = Math.min(stats.maxHp, p.hp + stats.maxHp * share);
      p.mana = stats.maxMana;
      // (And your pet's seen to: if it was knocked out, it's up again.)
      const pet = sim.pet?.body;
      if (pet && pet.state !== 'dead') pet.hp = pet.maxHp;
      else if (pet) sim.pet!.out = 0;
    },
    life: () => void p.lives++,
    feed: (line) => feed(b, line),
    won(step) {
      const c = b.climb!;
      events.push({ type: 'stepWon', step, run: { from: c.from, to: step, boons: [...c.boons], lives: p.lives, hp: Math.max(0, p.hp / stats.maxHp), swaps: c.swaps, kills: b.kills, loot: b.loot } });
    },
  };
}
/** Everything that's been knocked down stands up again, and the ground fills in. */
function rebuild(sim: Sim) {
  const { arena } = sim;
  for (const o of arena.obstacles) {
    if (!o.broken) continue;
    Object.assign(o, { broken: false, hp: o.maxHp, blown: false, fire: undefined });
    (arena.gaps ??= []).push({ x: o.x, z: o.z, r: o.r });
  }
  for (const o of arena.obstacles) if (o.maxHp !== undefined) o.hp = o.maxHp;
  arena.felled = (arena.felled ?? 0) + 1;
  arena.rebuilt = (arena.rebuilt ?? 0) + 1;
  sim.doom = [];
  sim.blaze = [];
  sim.mendAt = sim.time;
}

/** (What `HuntDef.hp` comes to, in blows.) */
const HUNT_LONG = 1.08;
/** What's being hunted turns up. */
function arrive(sim: Sim, h: Hunt, b: Battle, x: number, z: number) {
  const { def } = h;
  const u = spawnUnit(sim, 1, 'boss', x, z);
  u.def = { ...u.def, name: def.name, scale: def.scale };
  u.element = def.element;
  u.hp = u.maxHp = Math.round(Math.max(u.maxHp * 0.6, parHere(sim).attack * def.hp * HUNT_LONG * tough(levelOf(sim)).hp));
  u.summoned = true;
  u.yaw = Math.atan2(sim.player.x - u.x, sim.player.z - u.z);
  u.stun = 1.6;
  u.harm *= tough(levelOf(sim)).blow / (sim.fierce ?? 1);
  h.who = u;
  say(h, def.hello);
  startAct(sim, 'hunt.arrive', def.element, { x: u.x, y: u.y, z: u.z, pow: 0 });
}
/** And is put down: whatever was with them goes too. */
function huntOver(sim: Sim, h: Hunt, u: Unit) {
  h.over = true;
  h.waits = !sim.battle?.climb;
  if (sim.battle?.shut) {
    for (const o of sim.battle.shut) o.broken = true;
    sim.cues.push({ type: 'sound', id: 'chain', x: sim.battle.shut[1].x, z: sim.battle.shut[1].z, reach: 120, vol: 1 });
  }
  Object.assign(h, { marks: [], lines: [], waves: [], grasp: null, move: 'none', hint: null });
  say(h, h.def.end);
  if (!h.horde) for (const o of sim.units) if (o !== u && o.team === 1 && o.state !== 'dead') damageUnit(sim, o, o.hp + 1, false, h.def.element, true); // (no shield keeps it off)
  startAct(sim, 'hunt.fall', h.def.element, { x: u.x, y: u.y, z: u.z, pow: 0 });
}

/** A battlefield with both sides mustered for the given contract. */
export function makeBattleSim(contractId: string, seed: number, stats: BattleStats, call: RivalCall | null = null, scroll: SpellId | null = null, from = 1, feather = false, run?: StairRun, level?: number): Sim {
  const posted = atLevel(CONTRACT_BY_ID[contractId], level);
  const contract = call?.job ? asJob(posted) : posted;
  const arena = makeBattlefield(contract, seed);
  const front = contract.kind === 'front';
  const last = arena.points.length - 1;
  const battle: Battle = {
    contract,
    tickets: front ? [contract.reserves * TICKETS, contract.reserves * TICKETS] : [contract.reserves, contract.reserves],
    points: arena.points.map((p, i) => ({ ...p, owner: i === 0 ? 0 : i === last ? 1 : -1, progress: i === 0 ? 1 : i === last ? -1 : 0 })),
    wave: front ? 0 : 1,
    waves: front ? 0 : contract.reserves,
    waveTimer: 0,
    drain: 0,
    result: null,
    ...(level && { harder: level }),
    kills: 0,
    loot: 0,
    feed: [],
    report: { dealt: 0, best: 0, taken: 0, falls: 0, time: 0 },
  };
  const sim: Sim = { arena, player: makePlayer(arena, stats, front ? 0 : 3), units: [], projectiles: [], effects: [], pickups: [], battle, near: null, lock: null, gate: null, cut: null, cues: [], feel: emptyFeel(), time: 0, random: rng(seed ^ 0x9e3779b9), nextId: 1, menace: 0, witness: null };
  if (SPECIALS_READY || contract.id === STAIR) sim.player.surge = 1;
  // (The first jobs stay as they are, whoever goes back to them; and the Stair goes by its own steps.)
  if (contract.tier > 1 && contract.id !== STAIR) sim.keen = keenness(contract.tier);
  if (front || contract.hunt || CONTRACTS.some((c) => c.id === contract.id)) sim.fierce = fierce(contract.level);
  // Your side's of the same level as theirs, and there are fewer of them, so they're picked troops (see VETERANS): but the mage
  // for hire should make the difference.
  const steady = front ? VETERANS : 1.3;
  const [a, e] = arena.spawns;
  if (front) {
    // Drawn up in companies across the width of the field, each in a few short ranks (dealt out in turn, so every
    // company gets its share of archers and champions).
    const muster = (team: Team, kinds: UnitKind[], z: number, dir: number, tough: number) =>
      kinds.forEach((k, i) => {
        const c = i % LANES.length;
        const j = Math.floor(i / LANES.length);
        const lane = LANES[c] + (team === 0 ? a.x : e.x);
        const u = spawnUnit(sim, team, k, lane + ((j % COMPANY_FILE) - (COMPANY_FILE - 1) / 2) * 2.8, z + dir * Math.floor(j / COMPANY_FILE) * 2.8, contract.level, tough);
        u.lane = lane;
      });
    muster(0, armyKinds(alliedArmy(contract)), MUSTER, 1, steady);
    muster(1, armyKinds(armySize(contract.enemies), true), -MUSTER, -1, 1);
    feed(battle, 'Take the banners. Break their line!');
    garrison(sim);
  } else {
    garrison(sim);
    // A raid starts with your warband already well down the field.
    // (Drakmoor's gate is half way up it already, and you come to that by the road.)
    const down = contractId === 'chainhouse' ? 54 : 20;
    Object.assign(sim.player, freeSpot(arena, 0, down, PLAYER_RADIUS));
    sim.player.y = arena.heightAt(sim.player.x, sim.player.z);
    const band = contract.allies * 2;
    armyKinds(band).forEach((k, i) => spawnUnit(sim, 0, k, (i - (band - 1) / 2) * 3, down - 10, contract.level, steady));
    spawnWave(sim, battle);
  }
  if (call) battle.rival = makeRival(call);
  if (call?.contract === GATE) battle.siege = makeSiege(1, arena.spawns[0]);
  if (call?.contract === BELL) startTruce(sim, battle, stats);
  if (call && NIGHT_IDS.includes(contractId) && contractId !== BELL) startNight(sim, battle, call);
  else if (call?.path) (isKing(contractId) ? startKing : isCause(contractId) ? startCause : contractId === LANTERN_ID ? startStalk : startSunder)(sim, battle, stats, call);
  if (contract.hunt) {
    const [x, z] = contract.hunt.at;
    battle.hunt = makeHunt(contract, freeSpot(arena, x * GROW * (arena.place?.mirrored ? -1 : 1), z * GROW, 2));
    const { stair, harm, quick } = tough(contract.level);
    Object.assign(battle.hunt, { stair, harm, quick });
    battle.feed = []; // (what you're to do is at the top of the screen: see huntLabel)
    // (Drakmoor's gate, shut till whoever's got its chain lets go.)
    if (contractId === 'chainhouse') {
      battle.shut = [-2.6, 0, 2.6].map((dx) => ({ kind: 'part', x: dx, z: -14 * GROW, r: 1.45, h: 9, rot: 0, s: 1 }));
      arena.obstacles.push(...battle.shut);
    }
    if (contractId === 'elderhay') arena.obstacles.push((battle.stump = { kind: 'part', x: 0, z: -60 * GROW, r: 5, h: 4.5, rot: 0, s: 1 }));
  }
  if (contractId === STAIR) {
    battle.climb = run ? resumed(run, stats.climber) : makeClimb(from, stats.climber);
    sim.player.lives += stats.climber?.life ?? 0;
    if (run) {
      // (With no fewer lives than anybody starts with, if it's going up again from one that kept.)
      sim.player.lives = run.from > run.to ? Math.max(run.lives, sim.player.lives) : run.lives;
      sim.player.hp = Math.max(1, boosted(battle.climb, stats).maxHp * run.hp);
      Object.assign(battle, { kills: run.kills, loot: run.loot });
    }
    battle.feed = [];
    sim.units = [];
    arena.ring = STAIR_R;
    Object.assign(sim.player, freeSpot(arena, 0, 12, PLAYER_RADIUS));
    sim.player.y = arena.heightAt(sim.player.x, sim.player.z);
    return sim;
  }
  // (Not far from where you come down, and off to the side of the way everybody's going.)
  if (feather) battle.feather = makePost(front ? freeSpot(arena, a.x + 13, a.z - 24, 3) : freeSpot(arena, -12, 9, 3), pullFrom(contractId));
  if (scroll) battle.scroll = { id: scroll, is: 'held', at: 0 };
  return sim;
}

/** Perrin Rook, on either side: named, and with a mind of their own. */
/** (`blows`: his health, in those of a mage who's ready for him.) */
function spawnRook(sim: Sim, team: Team, x: number, z: number, blows: number, level = levelOf(sim)): Unit {
  const u = spawnUnit(sim, team, 'soldier', x, z, level);
  const { attack } = parOf(level);
  u.def = { ...u.def, name: 'Perrin Rook', speed: 5.5, range: 3.4, rate: 0.9, scale: 1 };
  u.maxHp = u.hp = Math.round(attack * blows);
  u.damage = attack * 1.5;
  u.element = 'storm';
  u.rook = makeMind(u.x, u.z);
  return u;
}

/** Perrin's as good as you are: he trains till he's caught up, whatever the job is. (Nobody else in the game goes by you.) */
const rivalLevel = (sim: Sim, yours = sim.worn?.level ?? 1) => Math.max(levelOf(sim), yours);
/** What Rook on a contract asks of the world (see rival.ts). */
function rivalKit(sim: Sim, b: Battle, stats: BattleStats): RivalKit {
  const { contract } = b;
  return {
    spawn(team, x, z) {
      const s = freeSpot(sim.arena, x, z, 0.6);
      // (In the war you picked, he's as good as he's ever going to be, on whatever field it is.)
      const job = !!b.rival?.call.job;
      if (team === 1) return spawnRook(sim, 1, s.x, s.z, (job ? ROOK_LAST : 1) * ROOK_WAR_HP * (1 + ROOK_WAR_GROW * (b.rival?.call.grown ?? 0)), Math.max(job ? ROOK_BEST : 1, rivalLevel(sim, stats.level)));
      const u = spawnRook(sim, 0, s.x, s.z, UNITS.brute.hp * 1.3 * ROOK_ALLY_HP, rivalLevel(sim, stats.level));
      u.damage = parOf(u.level).attack * UNITS.brute.damage * 1.3 * (1 + ROOK_ALLY_GROW * (b.rival?.call.grown ?? 0));
      return u;
    },
    remove(u) {
      sim.units = sim.units.filter((o) => o !== u);
    },
    // (Never the first time: after that, sharper for every time you've beaten him, and wherever it is.)
    keen: (grown) => (grown > 0 ? Math.min(1, 0.12 * grown + (sim.keen ?? 0)) : 0),
    act: (id, x, z, u) => void startAct(sim, id, 'storm', { x, y: sim.arena.heightAt(x, z), z, pow: 0, targets: u ? [u] : undefined }),
    lock: (u) => setLock(sim, u.uid),
    put(u, x, z) {
      const s = freeSpot(sim.arena, x, z, 0.6);
      Object.assign(u, { x: s.x, z: s.z, y: sim.arena.heightAt(s.x, s.z) });
    },
    room: (x, z, r) => clearRing(sim, x, z, r, sim.dt ?? 0, (u) => !!u.rook || u.def.kind === 'boss'),
    feed: (text) => feed(b, text),
    dismay(share) {
      const lost = Math.min(b.tickets[1], Math.round(contract.reserves * TICKETS * share));
      b.tickets[1] -= lost;
      return lost;
    },
    hirer: contract.enemy ? NATIONS[contract.enemy].name : 'Somebody',
  };
}

/** Arbiter Selwyn. */
function spawnArbiter(sim: Sim, x: number, z: number, stats: BattleStats): Unit {
  const u = spawnRook(sim, 1, x, z, ARB_HP);
  u.def = { ...u.def, name: 'Arbiter Selwyn', scale: 1.06 };
  u.element = 'light';
  u.rook!.arb = makeArb();
  u.rook!.keen = sim.keen;
  return u;
}

function stepArbiter(sim: Sim, u: Unit, stats: BattleStats, dt: number) {
  const s = ringOf(sim) ?? { x: 0, z: 0, r: 60 };
  const shown = stepArb(sim, u, dt, {
    move: (who, dx, dz) => void moveBody(sim.arena, who, dx * (who.slow > 0 ? 0.6 : 1), dz * (who.slow > 0 ? 0.6 : 1), 0.45),
    hurt: (share, by) => damagePlayer(sim, parOf(by.level).health * share, stats, by, by),
    act: (id, element, o) => void startAct(sim, id, element, o),
    put: (who, x, z) => putDown(sim, who, x, z),
    hold(sec) {
      // (Not through a shield, and not if you've only just dashed.)
      if (sim.player.safe <= 0 && !sim.player.travel) sim.player.bound = sec;
    },
    ring: s,
  });
  if (shown) warnSiege(sim.battle!.rival!, shown);
}
/** Somewhere else, on their feet (and inside the ring, if they're in one). */
function putDown(sim: Sim, u: Unit, x: number, z: number) {
  const s = ringOf(sim);
  if (s?.turned) {
    const d = Math.hypot(x - s.x, z - s.z);
    const far = s.r - 1.5;
    if (d > far) {
      x = s.x + ((x - s.x) * far) / d;
      z = s.z + ((z - s.z) * far) / d;
    }
  }
  const at = freeSpot(sim.arena, x, z, 0.6);
  Object.assign(u, { x: at.x, z: at.z, y: sim.arena.heightAt(at.x, at.z) });
}

/** The ring everyone's stood round, on the two days there is one. */
const ringOf = (sim: Sim): { x: number; z: number; r: number; t: number; turned: boolean } | undefined => sim.battle?.siege ?? sim.battle?.sunder ?? sim.battle?.king;

/** Standing round the ring: to your place in it, and face the middle. */
function standRound(sim: Sim, u: Unit, dt: number) {
  const s = ringOf(sim)!;
  const post = u.post!;
  u.target = null;
  u.brace = u.chain = 0;
  if (u.down > 0) u.down -= dt;
  else if (u.stun > 0) u.stun -= dt;
  else {
    if (u.state !== 'move') u.state = 'move';
    const dx = post.x - u.x;
    const dz = post.z - u.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.4 && s.t < 8) {
      const v = Math.min(d, 3 * dt);
      moveBody(sim.arena, u, (dx / d) * v, (dz / d) * v, 0.4);
      // (Something's in the way: this'll do. He isn't to walk on the spot against it.)
      if (d - Math.hypot(post.x - u.x, post.z - u.z) < v * 0.15) u.post = { x: u.x, z: u.z };
      else u.moving = true;
    }
    const to = u.tends ?? s;
    u.yaw = Math.atan2(to.x - u.x, to.z - u.z);
  }
  u.y = sim.arena.heightAt(u.x, u.z);
}

/** You can't get out of the ring, so whoever's to be beaten has to be in it: they come in from their places round it, an
    archer too, and nobody's knocked back out or stands off past the line where you couldn't reach them. */
const IN_BY = 1.2;
function fence(sim: Sim, s: { x: number; z: number; r: number }, dt: number) {
  for (const u of sim.units) {
    // (Perrin's kept in it already, by whichever script they're in.)
    if (u.team !== 1 || u.post || u.state === 'dead' || (u.rook && !u.rook.arb)) continue;
    // (Up in the middle of her own seal, nothing throws her about.)
    if (u.rook?.arb?.sealing) Object.assign(u, { air: 0, vy: 0, vx: 0, vz: 0 });
    const dx = u.x - s.x;
    const dz = u.z - s.z;
    const d = Math.hypot(dx, dz);
    const over = d - (s.r - IN_BY);
    if (over <= 0) {
      u.outside = 0;
      continue;
    }
    u.outside = (u.outside ?? 0) + dt;
    // (Thrown at the line, they come up against it.)
    const out = (u.vx * dx + u.vz * dz) / d;
    if (out > 0) Object.assign(u, { vx: u.vx - (out * dx) / d, vz: u.vz - (out * dz) / d });
    // (A rock in the way: round it, then.)
    const at = u.outside > 1.2 && over > 0.5 ? freeSpot(sim.arena, s.x + (dx / d) * (s.r - 4), s.z + (dz / d) * (s.r - 4), 0.5 * u.def.scale) : null;
    const k = 1 - Math.min(over, Math.max(7, over * 2) * dt) / d;
    Object.assign(u, at ?? { x: s.x + dx * k, z: s.z + dz * k });
    if (over > 0.5) u.moving = true;
    u.y = sim.arena.heightAt(u.x, u.z) + (u.leap ?? 0) + u.air;
  }
}

/** So many of the Concord's own, about a spot, and after you. */
function wardens(sim: Sim, x: number, z: number, n: number, r: number): Unit[] {
  const men: Unit[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const kind: UnitKind = i % 5 === 4 ? 'brute' : i % 3 === 1 ? 'mage' : 'soldier';
    const u = spawnUnit(sim, 1, kind, x + Math.sin(a) * r, z + Math.cos(a) * r);
    Object.assign(u, { def: { ...u.def, name: kind === 'mage' ? 'Concord Mage' : 'Concord Guard' }, element: CONCORD, warden: true, target: 'player', lane: 0 });
    men.push(u);
  }
  return men;
}
/** ...and off they go, whoever's left. */
function sendOff(sim: Sim, from: { x: number; z: number }) {
  for (const u of sim.units) {
    if (!u.warden || u.team !== 1 || u.state === 'dead') continue;
    const d = Math.hypot(u.x - from.x, u.z - from.z) || 1;
    Object.assign(u, { team: 0, side: 1, target: null, state: 'move', going: { x: u.x + ((u.x - from.x) / d) * 50, z: u.z + ((u.z - from.z) / d) * 50, near: 1 } });
    if (sim.lock === u.uid) sim.lock = null;
  }
}

/** The second day at Drakmoor Gate: the two armies stood facing each other over the field, nobody fighting, and somebody in
    front of each to speak for it. */
function startTruce(sim: Sim, b: Battle, stats: BattleStats) {
  const { arena } = sim;
  const p = sim.player;
  const s = (b.siege = makeSiege(2, arena.spawns[0]));
  Object.assign(p, { x: 0, z: 14 });
  Object.assign(s, siegeKit(sim, b, stats).open());
  b.contract = { ...b.contract, kind: 'raid' };
  b.orders = undefined;
  b.feed = [];
  sim.engines = [];
  p.lives = SECOND_WINDS;
  const n: [number, number] = [0, 0];
  const place = (u: Unit, x: number, z: number) => {
    Object.assign(u, { x, z, y: arena.heightAt(x, z), post: { x, z }, side: u.side ?? u.team, team: 0, perch: undefined, target: null, yaw: Math.atan2(s.x - x, s.z - z) });
  };
  // (A spot each, near that one: two sent to the same would shove each other off it, and back, for as long as anybody looked.)
  const taken: { x: number; z: number; r: number }[] = [];
  const seat = (x: number, z: number, r: number, least: number) => {
    for (let ring = 0; ring < 12; ring++)
      for (let k = 0; k < (ring ? 6 + ring * 2 : 1); k++) {
        const a = (k / (6 + ring * 2)) * Math.PI * 2 + ring;
        const q = { x: x + Math.sin(a) * ring * 0.9, z: z + Math.cos(a) * ring * 0.9, r };
        if (Math.abs(q.x) > arena.halfX - 3 || Math.abs(q.z) > arena.halfZ - 3 || Math.hypot(q.x - s.x, q.z - s.z) < least) continue;
        if (blocked(arena, q.x, q.z, r + 0.2) || taken.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < o.r + r + 0.05)) continue;
        taken.push(q);
        return q;
      }
    return null;
  };
  const speaks = [12.5, -12.5].map((z) => seat(s.x, s.z + z, 1.4, 0) ?? { x: s.x, z: s.z + z });
  const none = new Set<Unit>();
  for (const u of sim.units) {
    // (In an arc behind whoever's speaking for them: yours at your end, and Drakmoor's in front of its gate.)
    const side = u.team;
    let i = n[side]++;
    let row = 0;
    const WIDE = 1.15;
    const seats = (k: number) => Math.floor((2 * WIDE * (RING + 4 + k * 2.6)) / 2.5);
    while (i >= seats(row)) i -= seats(row++);
    const a = (side === 0 ? 0 : Math.PI) + ((i + (row % 2) / 2) / seats(row) - 0.5) * 2 * WIDE;
    const R = RING + 4 + row * 2.6;
    const at = seat(s.x + Math.sin(a) * R, s.z + Math.cos(a) * R, 0.72 * u.def.scale, RING + 2);
    if (at) place(u, at.x, at.z);
    else none.add(u);
  }
  sim.units = sim.units.filter((u) => !none.has(u));
  // Those who can't walk yet, and somebody seeing to each.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    const at = seat(s.x + Math.sin(a) * 10, s.z + Math.cos(a) * 10, 1.9, 6);
    if (!at) continue;
    const [hurt, helper] = [0, 1].map(() => spawnUnit(sim, i % 2 ? 1 : 0, i % 3 ? 'soldier' : 'archer', at.x, at.z, 1));
    place(hurt, at.x, at.z);
    hurt.down = WOUNDED;
    hurt.sits = i % 3 === 2;
    // (Laid out with their feet to the middle; and knelt at one side of them or the other.)
    const way = i % 2 ? 1 : -1;
    const [fx, fz] = [Math.sin(hurt.yaw), Math.cos(hurt.yaw)];
    const up = hurt.sits ? 0 : CHEST;
    const chest = { x: at.x - fx * up, z: at.z - fz * up };
    place(helper, chest.x + fz * way * BESIDE, chest.z - fx * way * BESIDE);
    helper.tends = chest;
    helper.yaw = Math.atan2(chest.x - helper.x, chest.z - helper.z);
  }
  const speaker = (team: Team, name: string, at: { x: number; z: number }) => {
    const u = spawnUnit(sim, team, 'brute', at.x, at.z, 1);
    u.def = { ...u.def, name };
    u.keeper = true;
    place(u, at.x, at.z);
    return u;
  };
  s.captain = speaker(0, SPEAKER.captain.name, speaks[0]);
  s.marshal = speaker(1, SPEAKER.marshal.name, speaks[1]);
}
/** Not getting up today; how far up from where they fell their chest is, and how near whoever's seeing to them kneels. */
export const WOUNDED = 1e6;
const CHEST = 0.5;
const BESIDE = 1.05;

/** One of the nights between (see night.ts): nobody there but whoever its script puts there. */
function startNight(sim: Sim, b: Battle, call: RivalCall | null) {
  const { arena } = sim;
  const p = sim.player;
  b.feed = [];
  sim.units = [];
  const spots = Object.fromEntries(Object.entries(arena.place!.spots!).map(([k, all]) => [k, all.map(([x, z]) => freeSpot(arena, x, z, 0.6))]));
  if (b.contract.id === RECORDS) {
    // (Nothing here's going to be knocked down tonight.)
    for (const o of arena.obstacles) {
      delete o.hp;
      delete o.maxHp;
      delete o.burns;
    }
    const guards = Object.keys(spots).filter((k) => /^r\d$/.test(k)).map((k) => {
      const u = spawnUnit(sim, 0, 'soldier', spots[k][0].x, spots[k][0].z, 1);
      Object.assign(u, { def: { ...u.def, name: 'Concord Guard', speed: 3.4 }, warden: true, torch: true });
      return u;
    });
    b.night = makeSearch(spots, guards);
  } else if (b.contract.id === EMBERS) {
    const homes = arena.obstacles.filter((o) => !o.of && (o.model === 'house' || o.model === 'townhall')).sort((q, w) => w.z - q.z);
    b.night = makeEmbers(spots, homes);
  } else {
    const statues = spots.guards.map((q, i) => {
      const u = spawnUnit(sim, 0, i % 4 === 3 ? 'brute' : 'soldier', q.x, q.z, b.contract.level, 1.3);
      Object.assign(u, { def: { ...u.def, name: 'Stone Guard' }, warden: true, statue: true, stone: true, yaw: Math.atan2(-q.x, 0.001) });
      return u;
    });
    b.night = makeTombs(call?.road ?? 'uphold', spots, statues);
  }
  const look = b.night.things[0];
  Object.assign(p, freeSpot(arena, b.night.x, b.night.z, PLAYER_RADIUS));
  p.y = arena.heightAt(p.x, p.z);
  p.yaw = Math.atan2(look.x - p.x, look.z - p.z);
}
/** What they ask of the world. */
function nightKit(sim: Sim, b: Battle, stats: BattleStats): NightKit {
  const { arena } = sim;
  return {
    ...sneakKit(sim),
    rook(x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnRook(sim, 0, at.x, at.z, 50, rivalLevel(sim));
      u.rook!.home = { x: u.x, z: u.z };
      return u;
    },
    warden: (x, z, i) => {
      const [u] = wardens(sim, x, z, 1, 0);
      return i % 3 === 0 ? u : Object.assign(u, { hp: u.maxHp * 0.8 });
    },
    someone(name, look, x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnUnit(sim, 0, 'mage', at.x, at.z, 1);
      return Object.assign(u, { def: { ...u.def, name }, look, keeper: true, screen: undefined });
    },
    left: () => sim.units.reduce((n, u) => n + (u.team === 1 && u.state !== 'dead' ? 1 : 0), 0),
    dismiss: () => sendOff(sim, sim.player),
    burn(at) {
      const o = at as Obstacle;
      if (o.broken || o.fire) return;
      o.burns = true;
      o.hp ??= o.maxHp;
      ignite(sim, o);
      startAct(sim, 'cause.fire', 'fire', { x: o.x, y: arena.heightAt(o.x, o.z), z: o.z, pow: 0, rad: o.r, count: o.h });
      sim.cues.push({ type: 'sound', id: 'cast_fire', x: o.x, z: o.z, reach: 90, vol: 1 });
    },
    keeper() {
      b.wave = b.waves;
      onTheirFeet(sim);
      spawnWave(sim, b);
    },
    act: (id, x, z) => void startAct(sim, id, id.startsWith('cause') ? 'fire' : 'light', { x, y: arena.heightAt(x, z), z, pow: 0, rad: 1.2, count: 2 }),
    sound: (id, x, z) => void sim.cues.push({ type: 'sound', id: id as 'page', x, z, reach: 60, vol: 0.9 }),
    feed: (text) => feed(b, text),
  };
}

/** What the siege asks of the world (see siege.ts). */
function siegeKit(sim: Sim, b: Battle, stats: BattleStats): SiegeKit {
  const { arena } = sim;
  const s0 = () => b.siege ?? sim.player;
  const p = sim.player;
  return {
    open() {
      // Somewhere a ring of people could stand: near you, level, dry, and with as little as can be in the way.
      let best = { x: p.x, z: p.z };
      let least = Infinity;
      for (let k = 0; k < 160; k++) {
        const a = sim.random() * Math.PI * 2;
        const far = 14 + sim.random() * 30;
        const x = p.x + Math.sin(a) * far;
        const z = p.z + Math.cos(a) * far;
        if (Math.abs(x) > arena.halfX - RING - 6 || Math.abs(z) > arena.halfZ - RING - 6) continue;
        const y = arena.heightAt(x, z);
        let cost = far * 0.05 + (y < 0.2 ? 30 : 0);
        for (const o of arena.obstacles) if (!o.broken && Math.hypot(o.x - x, o.z - z) < RING + o.r) cost += 0.5 + o.r * (o.r > 1.5 ? 4 : 1);
        // (The burnt-out houses have no body to walk into, but they stand in the way of the view.)
        for (const q of arena.place?.decor ?? []) if (q.m === 'ruin') cost += Math.max(0, RING + q.s - Math.hypot(q.x - x, q.z - z)) * 1.5;
        // (Nor round a banner: its pole would be in the middle of everything.)
        for (const pt of b.points) cost += Math.max(0, 12 - Math.hypot(pt.x - x, pt.z - z)) * 4;
        for (let i = 0; i < 10; i++) {
          const h = arena.heightAt(x + Math.sin(i * 0.63) * RING * 0.8, z + Math.cos(i * 0.63) * RING * 0.8);
          cost += Math.abs(h - y) * 1.2 + (h < -0.1 ? 4 : 0);
        }
        if (cost < least) {
          least = cost;
          best = { x, z };
        }
      }
      return freeSpot(arena, best.x, best.z, 0.6);
    },
    bag(x, z) {
      sim.pickups.unshift({ id: sim.nextId++, kind: 'bag', x, y: arena.heightAt(x, z), z, amount: 1, life: 1e6 });
    },
    surround(s) {
      // The fighting's over, all at once: whoever's left (and whoever'd have come back) stands round you, theirs and yours
      // together.
      b.contract = { ...b.contract, kind: 'raid' };
      b.orders = undefined;
      p.lives = SECOND_WINDS;
      p.mana = stats.maxMana;
      p.hp = Math.max(p.hp, stats.maxHp * 0.7);
      sim.projectiles = [];
      sim.pickups = sim.pickups.filter((k) => k.kind === 'scroll');
      sim.lock = null;
      // (The wounded have been carried off.)
      const men = sim.units.filter((u) => !u.rook && !u.sworn && u.down < WOUNDED / 2);
      sim.units = sim.units.filter((u) => u.rook || u.sworn);
      men.sort((q, w) => (q.uid * 7919) % 101 - ((w.uid * 7919) % 101));
      // (Whoever speaks for each of them, in front.)
      const first = men.filter((u) => u.keeper);
      if (first.length) men.splice(0, men.length, ...first, ...men.filter((u) => !u.keeper));
      let n = 0;
      for (let row = 0; row < 3; row++) {
        const R = RING + 2.2 + row * 2.3;
        const seats = Math.floor((Math.PI * 2 * R) / 2.5);
        for (let i = 0; i < seats && n < men.length; i++) {
          const a = ((i + (row % 2) / 2) / seats) * Math.PI * 2;
          const x = s.x + Math.sin(a) * R;
          const z = s.z + Math.cos(a) * R;
          if (Math.abs(x) > arena.halfX - 3 || Math.abs(z) > arena.halfZ - 3) continue;
          const u = men[n++];
          if (u.strung) unstring(u);
          u.side ??= u.team;
          u.team = 0;
          u.tends = undefined;
          u.post = { x, z };
          u.watching = true;
          // (Closing in as you look up.)
          const at = freeSpot(arena, s.x + Math.sin(a) * (R + 4), s.z + Math.cos(a) * (R + 4), 0.5 * u.def.scale);
          Object.assign(u, { x: at.x, z: at.z, hp: u.maxHp, state: 'move', timer: 0, target: null, perch: undefined, wayAt: undefined, way: null, slow: 0, burn: 0, frozen: 0, stun: 0, down: 0, air: 0, vy: 0, hang: 0, dodge: 0, retreat: 0, rally: 0, charge: 0, cheer: 0 });
          u.y = arena.heightAt(u.x, u.z);
          sim.units.push(u);
        }
      }
      if (b.rival?.rook) putDown(sim, b.rival.rook, p.x + 2.4, p.z + 1);
    },
    call(n) {
      // Some of each, from all the way round (and one in five a champion).
      const men = sim.units.filter((u) => u.post && !u.warden && !u.keeper && u.state !== 'dead' && u.down <= 0);
      const by = (list: Unit[], m: number) => list.filter((_, i) => i % Math.max(1, Math.floor(list.length / m)) === 0).slice(0, m);
      const big = by(men.filter((u) => u.def.kind === 'brute'), Math.round(n / 5));
      const rest = by(men.filter((u) => u.def.kind !== 'brute'), n - big.length);
      for (const u of [...big, ...rest]) {
        // (Yours were the better soldiers, for being fewer. They're all alike now.)
        if (u.side === 0) u.maxHp = u.hp = Math.round(u.maxHp / VETERANS);
        Object.assign(u, { post: undefined, team: 1, cheer: 0, watching: false });
      }
    },
    called: () => sim.units.reduce((n, u) => n + (u.team === 1 && !u.rook && u.state !== 'dead' ? 1 : 0), 0),
    arbiter: (x, z) => spawnArbiter(sim, x, z, stats),
    remove(u) {
      sim.units = sim.units.filter((o) => o !== u);
      if (sim.lock === u.uid) sim.lock = null;
    },
    act: (id, x, z, u) => void startAct(sim, id, id.startsWith('rook') ? 'storm' : 'light', { x, y: arena.heightAt(x, z), z, pow: 0, targets: u ? [u] : undefined }),
    lock: (u) => setLock(sim, u.uid),
    put: (u, x, z) => putDown(sim, u, x, z),
    hurt: (share, by) => damagePlayer(sim, parOf(by.level).health * share, stats, by, by),
    guards: (x, z, n) => void wardens(sim, x, z, n, 2.6),
    dismiss: () => sendOff(sim, p),
    bell: () => void sim.cues.push({ type: 'sound', id: 'bell', x: s0().x, z: s0().z - 20, reach: 200, vol: 1 }),
    topple(x, z, r) {
      let n = 0;
      for (const u of sim.units) {
        if (!u.post || u.state === 'dead' || Math.hypot(u.x - x, u.z - z) > r) continue;
        if (n++ % 6 === 0) Object.assign(u, { state: 'dead', timer: 1e9 });
        else u.down = 2 + sim.random() * 2.5;
      }
    },
    feed: (text) => feed(b, text),
  };
}

/** Hollin: the village, its five houses, and whoever's with you there. */
function startCause(sim: Sim, b: Battle, stats: BattleStats, call: RivalCall) {
  const { arena } = sim;
  const up = call.path === 'uphold';
  const homes = arena.obstacles.filter((o) => o.burns && !o.of && o.z > 0 && (o.model === 'tavern' || o.model === 'house' || o.model === 'home')).slice(0, 5);
  const s = (b.cause = makeCause(call.path!, homes));
  // (Nothing but a torch will do for them, on the road where you're there to save them.)
  if (!up) for (const o of homes) o.hp = o.burns = undefined;
  sim.units = [];
  const band = up ? 4 : 7;
  for (let i = 0; i < band; i++) {
    const a = (i / band) * Math.PI * 2;
    const at = freeSpot(arena, s.x + Math.sin(a) * 6, s.z + Math.cos(a) * 6, 0.6);
    const u = spawnUnit(sim, 0, i % 3 === 2 ? 'archer' : 'soldier', at.x, at.z, b.contract.level, 1.3);
    u.def = { ...u.def, name: up ? 'Raider' : 'Villager' };
  }
  Object.assign(sim.player, freeSpot(arena, s.x, s.z, PLAYER_RADIUS));
  sim.player.y = arena.heightAt(sim.player.x, sim.player.z);
}

/** What that night asks of the world (see cause.ts). */
function causeKit(sim: Sim, b: Battle, stats: BattleStats): CauseKit {
  const { arena } = sim;
  const s = b.cause!;
  const up = s.path === 'uphold';
  return {
    ...sneakKit(sim),
    hold: (sec) => void (sim.player.bound = Math.max(sim.player.bound ?? 0, sec)),
    alone() {
      sim.units = sim.units.filter((u) => u === b.rival!.rook);
      sim.lock = null;
    },
    raid(n, big) {
      const men: Unit[] = [];
      const turn = sim.random() * Math.PI * 2;
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * Math.PI * 2;
        const far = up ? 26 : 38;
        const x = Math.max(4 - arena.halfX, Math.min(arena.halfX - 4, s.x + Math.sin(a) * far));
        const z = Math.max(4 - arena.halfZ, Math.min(arena.halfZ - 4, s.z + Math.cos(a) * far));
        const at = freeSpot(arena, x, z, 0.6);
        const kind: UnitKind = big && i === n - 1 ? 'brute' : i % 4 === 3 ? (up ? 'archer' : 'mage') : 'soldier';
        const u = spawnUnit(sim, 1, kind, at.x, at.z);
        u.def = { ...u.def, name: up ? (kind === 'brute' ? 'Hollin Smith' : 'Villager') : 'Raider' };
        men.push(u);
      }
      // (Yours are back on their feet.)
      for (const u of sim.units) if (u.team === 0 && u.state === 'dead' && !u.sworn) Object.assign(u, { ...freeSpot(arena, s.x + (sim.random() - 0.5) * 10, s.z + (sim.random() - 0.5) * 10, 0.6), state: 'move', hp: u.maxHp, down: 0, stun: 0, burn: 0, target: null });
      return men;
    },
    called: () => sim.units.reduce((n, u) => n + (u.team === 1 && !u.rook && u.state !== 'dead' ? 1 : 0), 0),
    burn(o) {
      if (o.broken || o.fire) return;
      o.burns = true;
      o.hp ??= o.maxHp;
      if ((sim.blaze?.length ?? 0) >= BLAZE_MOST) sim.blaze!.shift()!.fire = 0;
      ignite(sim, o);
      startAct(sim, 'cause.fire', 'fire', { x: o.x, y: arena.heightAt(o.x, o.z), z: o.z, pow: 0, rad: o.r, count: o.h });
      sim.cues.push({ type: 'sound', id: 'cast_fire', x: o.x, z: o.z, reach: 90, vol: 1 });
    },
    rook(x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnRook(sim, 0, at.x, at.z, 50, rivalLevel(sim));
      u.rook!.home = { x: u.x, z: u.z };
      return u;
    },
    remove(u) {
      sim.units = sim.units.filter((o) => o !== u);
      if (sim.lock === u.uid) sim.lock = null;
    },
    scatter() {
      sim.lock = null;
      for (const u of sim.units) {
        if (u.team !== 1 || u.state === 'dead') continue;
        const d = Math.hypot(u.x - s.x, u.z - s.z) || 1;
        u.side ??= u.team;
        Object.assign(u, { team: 0, target: null, going: { x: u.x + ((u.x - s.x) / d) * 60, z: u.z + ((u.z - s.z) / d) * 60, near: 1 } });
      }
    },
    act: (id, x, z, u) => void startAct(sim, id, 'storm', { x, y: arena.heightAt(x, z), z, pow: 0, targets: u ? [u] : undefined }),
    feed: (text) => feed(b, text),
  };
}

/** The road up to Eskerfell: Speaker Rime with her lantern, you some way behind, and nobody else. */
function startStalk(sim: Sim, b: Battle, _: BattleStats, call: RivalCall) {
  const { arena } = sim;
  b.feed = [];
  sim.units = [];
  // (Nothing here's going to be knocked down again.)
  for (const o of arena.obstacles) {
    delete o.hp;
    delete o.maxHp;
    delete o.burns;
  }
  const stops = arena.place!.holds.map(([x, z]) => freeSpot(arena, x, z, 0.6));
  sim.player.lives = LIVES;
  // (Been here before? She's where you left her, and you're on the road up to it.)
  const from = stops[call.trailed ? stops.length - 1 : 0];
  const u = spawnUnit(sim, 0, 'mage', from.x, from.z, 1);
  Object.assign(u, { def: { ...u.def, name: SPEAKER.rime.name, speed: 3.5 }, look: 'rime', screen: undefined, torch: true, going: { x: u.x, z: u.z - 0.5, near: 1 } });
  b.stalk = makeStalk(u, stops, call.trailed);
  const back = call.trailed ? stops[stops.length - 2] : behind(b.stalk);
  standBack(sim, back.x, back.z, u);
}
/** What going unseen asks of the world, whoever it's from. */
const sneakKit = (sim: Sim): Pick<StalkKit, 'put' | 'back' | 'clear'> => ({
  put: (u, x, z) => putDown(sim, u, x, z),
  back: (x, z, to) => standBack(sim, x, z, to),
  clear: (a, b) => clearShot(sim.arena, a.x, a.z, b.x, b.z),
});
/** What following her does, and what comes of it. */
const stalkKit = (sim: Sim, b: Battle, events: SimEvent[]): StalkKit => ({
  ...sneakKit(sim),
  found: () => void events.push({ type: 'trailed' }),
  square(old, fight) {
    const u = spawnUnit(sim, 1, 'boss', old.x, old.z, b.contract.level);
    u.def = { ...u.def, name: fight.name, scale: fight.scale };
    u.maxHp = u.hp = Math.round(parOf(b.contract.level).attack * fight.hp);
    Object.assign(u, { look: 'rime', element: fight.element, yaw: old.yaw, stun: 1.2, summoned: true }); // (she's no dead to call up)
    sim.units = sim.units.filter((o) => o !== old);
    // (By herself, with nobody watching, she doesn't hold back: she fights as they do well up the Stair. At her level, whoever
    // stands there and swings is beaten, and whoever gets out of the way isn't.)
    squareUp(sim, b, u, fight, 6.5, 0.32, 92);
    // (She gets out of the way of things. She doesn't stand behind her arms and take them.)
    b.hunt!.bare = true;
    // (And nobody ever told her which school to keep to.)
    u.casts = { ...makeCast('frost'), schools: ['frost', 'shadow', 'storm'], wait: 4 };
    return u;
  },
  giveUp: (u) => standDown(sim, b, u),
});
function standBack(sim: Sim, x: number, z: number, to: { x: number; z: number }) {
  const at = freeSpot(sim.arena, x, z, PLAYER_RADIUS);
  Object.assign(sim.player, { x: at.x, z: at.z, y: sim.arena.heightAt(at.x, at.z), vx: 0, vz: 0, yaw: Math.atan2(to.x - at.x, to.z - at.z) });
}
/** Somebody in the story with a fight of their own in them: it starts. */
function squareUp(sim: Sim, b: Battle, u: Unit, fight: HuntDef, harm = 1.25, quick = 0.85, stair = 10) {
  // (As they fight at the bottom of the King's Stair: get clear of all of it, and there's your opening.)
  b.hunt = { ...makeHunt({ ...b.contract, hunt: fight }, { x: u.x, z: u.z }), who: u, wait: 2.6, harm, quick, stair };
  setLock(sim, u.uid);
  startAct(sim, 'hunt.arrive', fight.element, { x: u.x, y: u.y, z: u.z, pow: 0 });
  say(b.hunt, fight.hello);
}
/** Over to the other side, and on their feet. */
function turnCoat(u: Unit, team: Team) {
  if (u.strung) unstring(u);
  u.side ??= u.team;
  Object.assign(u, { team, target: null, retarget: 0, stun: 0, retreat: 0, charge: 0 });
  if (u.state !== 'dead') Object.assign(u, { state: 'move', timer: 0.4, hp: u.maxHp, cheer: 1.2 });
}
/** ...and they've had enough: down on one knee for a moment, and nobody's enemy. */
function standDown(sim: Sim, b: Battle, u: Unit) {
  if (b.hunt?.who === u) b.hunt = undefined;
  // (Counted, either way.)
  if (u.state === 'dead') u.state = 'move';
  else b.kills++;
  turnCoat(u, 0);
  Object.assign(u, { hp: Math.max(1, u.maxHp * 0.1), cheer: 0, down: 2.4 });
  if (sim.lock === u.uid) sim.lock = null;
}

/** The Sundering, on the road you've chosen: who keeps each seal, and who's on whose side to begin with. */
function startSunder(sim: Sim, b: Battle, stats: BattleStats, call: RivalCall) {
  const { contract } = b;
  const up = call.path === 'uphold';
  const s = (b.sunder = makeSunder(call.path!, b.points));
  sim.player.lives = LIVES;
  if (up) {
    // Both armies are against you, but for a few of the Concord's own.
    sim.units.forEach((u, i) => {
      if (u.team !== 0) return;
      if (i % 3 === 0) Object.assign(u, { side: 0, team: 1, maxHp: Math.round(u.maxHp / VETERANS), hp: Math.round(u.maxHp / VETERANS) });
      else u.warden = true;
    });
    const p = sim.player;
    s.arbiter = spawnArbiter(sim, p.x - 3, p.z + 1, stats);
    s.arbiter.team = 0;
  }
  for (const [n, q] of s.posts.entries()) {
    Object.assign(q, freeSpot(sim.arena, q.x, q.z, 1.2));
    const kinds: UnitKind[] = up ? ['brute', 'archer', 'soldier'] : ['mage', 'brute', 'soldier'];
    q.by = kinds.map((k, i) => {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      const { fight } = POSTS[call.path!][n];
      const u = spawnUnit(sim, 1, fight && !i ? 'boss' : k, q.x + Math.sin(a) * 3, q.z + Math.cos(a) * 3, contract.level, i ? 0.9 : fight ? 1 : up ? 1.5 : 3.2);
      u.def = { ...u.def, name: i ? (up ? u.def.name : 'Royal Guard') : POSTS[call.path!][n].keeper };
      u.keeper = true;
      // (Aurelia's at your end of the field, the Clans at the other, and some of each in the middle.)
      if (n < 2 && (n === 0 || i % 2)) u.side = 0;
      if (!up && !i) Object.assign(u, { warden: true, element: CONCORD });
      if (fight && !i) {
        u.def = { ...u.def, scale: fight.scale };
        u.maxHp = u.hp = Math.round(parOf(contract.level).attack * fight.hp);
        Object.assign(u, { look: 'rime', element: fight.element });
      }
      return u;
    });
  }
}

/** The square at nightfall, or the empty tomb: how far you can go in each, and where you're put down. */
const KING_AT: Record<string, { x: number; z: number; r: number; mid: { x: number; z: number } }> = {
  [KING.overthrow]: { x: 0, z: 0, r: 20.5, mid: { x: 0, z: 11 } },
  [KING.uphold]: { x: 0, z: -66, r: 17, mid: { x: 0, z: -68 } },
};
function startKing(sim: Sim, b: Battle, _: BattleStats, call: RivalCall) {
  const { arena } = sim;
  const at = KING_AT[b.contract.id];
  b.feed = [];
  b.king = makeKing(call.path!, at, call.again, call.toll, arena.place?.holds.map(([x, z]) => ({ x, z })), call.recalled);
  sim.units = [];
  // (Nothing in either place is going to be knocked down tonight.)
  for (const o of arena.obstacles) {
    delete o.hp;
    delete o.maxHp;
    delete o.burns;
  }
  Object.assign(sim.player, freeSpot(arena, at.mid.x, at.mid.z + 8.5, PLAYER_RADIUS), { lives: KING_LIVES });
  sim.player.y = arena.heightAt(sim.player.x, sim.player.z);
}

/** What he asks of the world (see king.ts). */
function kingKit(sim: Sim, b: Battle, stats: BattleStats, loadout: Loadout, events: SimEvent[]): KingKit {
  const { arena } = sim;
  const p = sim.player;
  return {
    king(look, x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnRook(sim, 1, at.x, at.z, look === 'shade' ? 6 : KING_HP);
      const dark = look === 'husk' || look === 'blank' || (look === 'shade' && b.king!.mind);
      u.def = { ...u.def, name: SPEAKER[dark ? 'husk' : 'king'].name, scale: 1.4 };
      u.element = undefined; // (he's got all eight)
      if (dark) u.look = look === 'blank' || b.king!.phase === 3 ? 'blank' : 'husk';
      Object.assign(u.rook!, { king: look === 'lorne' || look === 'shade' ? look : 'king', home: { x: u.x, z: u.z }, role: look === 'shade' ? 'duel' : 'still' });
      return u;
    },
    rook(x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnRook(sim, 0, at.x, at.z, 50, rivalLevel(sim));
      u.rook!.home = { x: u.x, z: u.z };
      return u;
    },
    arbiter(x, z) {
      const u = spawnArbiter(sim, x, z, stats);
      u.team = 0;
      return u;
    },
    folk(look, x, z, scale, who) {
      const u = spawnUnit(sim, 0, look === 'soldier' ? 'soldier' : 'mage', x, z);
      u.def = { ...u.def, name: look === 'soldier' ? 'Karrow Soldier' : 'Somebody he knew', scale: u.def.scale * scale };
      if (look === 'soldier') u.side = 1;
      else Object.assign(u, { look, screen: undefined, who: who ?? u.uid });
      return u;
    },
    fall: (u) => void Object.assign(u, { state: 'dead', timer: 1e9, going: undefined, hp: 0 }),
    you(x, z, look) {
      const at = freeSpot(arena, x, z, PLAYER_RADIUS);
      Object.assign(p, { ...at, y: arena.heightAt(at.x, at.z), vx: 0, vz: 0, vy: 0, dash: null, yaw: Math.atan2(look.x - at.x, look.z - at.z) });
      sim.lock = null;
      b.feed = [];
    },
    recalled: () => void events.push({ type: 'recalled' }),
    remove(u) {
      sim.units = sim.units.filter((o) => o !== u);
      if (sim.lock === u.uid) sim.lock = null;
    },
    act: (id, element, x, z, o = {}) => void startAct(sim, id, id === 'sunder.clash' ? STAFFS[loadout.staff].element : element, { x, y: arena.heightAt(x, z), z, pow: 0, ...o }),
    lock: (u) => setLock(sim, u.uid),
    put(u, x, z) {
      putDown(sim, u, x, z);
      if (u.rook) u.rook.home = { x: u.x, z: u.z };
    },
    walk: (u, dx, dz) => walkOn(sim, u, dx * (u.slow > 0 ? 0.6 : 1), dz * (u.slow > 0 ? 0.6 : 1), 0.45),
    drag: (dx, dz) => void moveBody(arena, p, dx, dz, PLAYER_RADIUS),
    hurt: (share, by) => damagePlayer(sim, parOf(by.level).health * share, stats, by, by),
    hold(sec) {
      if (!p.travel) p.bound = Math.max(p.bound ?? 0, sec);
    },
    drain: (share) => (p.mana = Math.max(0, p.mana - stats.maxMana * share)),
    feed: (text) => feed(b, text),
  };
}

/** What the Sundering asks of the world (see sunder.ts). */
function sunderKit(sim: Sim, b: Battle, stats: BattleStats, loadout: Loadout): SunderKit {
  const { arena } = sim;
  const s = b.sunder!;
  return {
    ...siegeKit(sim, b, stats),
    act: (id, x, z, u) => void startAct(sim, id, id.startsWith('rook') || id === 'sunder.bolt' ? 'storm' : id === 'sunder.clash' ? STAFFS[loadout.staff].element : 'light', { x, y: arena.heightAt(x, z), z, pow: 0, targets: u ? [u] : undefined }),
    rook(x, z, coat) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnRook(sim, 1, at.x, at.z, ROOK_WAR_HP * ROOK_LAST * (1 + ROOK_WAR_GROW * 3), rivalLevel(sim, stats.level));
      Object.assign(u.rook!, { grown: 3, coat });
      return u;
    },
    over(share) {
      // (The blue ones first, on the road where they'd joined up: it's the same war again, then.)
      const men = sim.units.filter((u) => u.team === 1 && !u.rook && !u.keeper && !u.warden && !u.sworn).sort((q, w) => (q.side ?? 1) - (w.side ?? 1) || ((q.uid * 7919) % 101) - ((w.uid * 7919) % 101));
      men.slice(0, Math.ceil(men.length * share)).forEach((u) => turnCoat(u, 0));
      for (const q of s.posts) if (q.done) for (const u of q.by.slice(1)) if (u.state !== 'dead') turnCoat(u, 0);
    },
    face(u, fight) {
      if (!b.hunt) squareUp(sim, b, u, fight);
    },
    giveUp(u) {
      standDown(sim, b, u);
      u.post = { x: u.x, z: u.z };
    },
    adviser(name, x, z) {
      const at = freeSpot(arena, x, z, 0.6);
      const u = spawnUnit(sim, 0, 'mage', at.x, at.z);
      Object.assign(u, { def: { ...u.def, name }, look: name === SPEAKER.rime.name ? 'rime' : undefined, warden: true, keeper: true, post: { x: at.x, z: at.z } });
      startAct(sim, 'arbiter.flit', 'light', { x: u.x, y: u.y, z: u.z, pow: 0 });
    },
    forward(name, x, z) {
      let u = sim.units.find((o) => o.def.name === name && o.state !== 'dead');
      if (!u) {
        this.adviser(name, x, z);
        u = sim.units[sim.units.length - 1];
      }
      Object.assign(u, { team: 0, post: freeSpot(arena, x, z, 0.6), cheer: 0, down: 0, stun: 0 });
    },
    wardens(n) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + s.wave;
        const kind: UnitKind = i % 4 === 0 ? 'brute' : i % 2 ? 'mage' : 'soldier';
        const u = spawnUnit(sim, 1, kind, s.x + Math.sin(a) * (s.r - 3), s.z + Math.cos(a) * (s.r - 3));
        u.def = { ...u.def, name: kind === 'mage' ? 'Concord Mage' : 'Concord Guard' };
        u.element = CONCORD;
        u.warden = true;
        if (i % 2 === 0) startAct(sim, 'arbiter.flit', 'light', { x: u.x, y: u.y, z: u.z, pow: 0 });
      }
    },
    rally(n) {
      const men = sim.units.filter((u) => u.post && u.state !== 'dead');
      const skip = Math.max(1, Math.floor(men.length / n));
      for (let i = 0; i < men.length && i < n * skip; i += skip) Object.assign(men[i], { post: undefined, team: 0, cheer: 0.8, watching: false });
    },
    stand() {
      for (const u of sim.units) {
        if (u.rook || u.post || u.state === 'dead') continue;
        const a = Math.atan2(u.x - s.x, u.z - s.z);
        u.side ??= u.team;
        u.team = 0;
        const at = freeSpot(arena, s.x + Math.sin(a) * (s.r + 2.2), s.z + Math.cos(a) * (s.r + 2.2), 0.5);
        u.post = at;
        u.watching = true;
      }
      s.t = 0;
    },
    end(cheer) {
      for (const u of sim.units) {
        if (u.rook || u.state === 'dead') continue;
        u.watching = false;
        if (cheer) u.cheer = 6;
        else {
          u.post = undefined;
          u.team = (u.side ?? 0) as Team;
        }
      }
      if (!cheer) sim.player.safe = 1e3;
    },
    smite(x, z, r) {
      for (const u of sim.units) if (u.team === 1 && !u.rook && u.state !== 'dead' && Math.hypot(u.x - x, u.z - z) < r) damageUnit(sim, u, stats.power * 3, false, 'light', true);
    },
    walk: (u, dx, dz) => walkOn(sim, u, dx, dz, 0.5),
  };
}

/** The License exam: you, the ring, and Perrin Rook. (Everyone's strength is set by yours, so it's as hard for a mage who
    comes back to it as for one just off the road.) */
export function makeExamSim(seed: number, stats: BattleStats): Sim {
  const contract = { ...CONTRACT_BY_ID.exam, level: stats.level };
  const arena = makeBattlefield(contract, seed);
  arena.ring = EXAM_RING;
  const battle: Battle = { contract, tickets: [1, 1], points: [], wave: 1, waves: 1, waveTimer: 0, drain: 0, result: null, kills: 0, loot: 0, feed: [], report: { dealt: 0, best: 0, taken: 0, falls: 0, time: 0 } };
  const sim: Sim = { arena, player: makePlayer(arena, stats, 0), units: [], projectiles: [], effects: [], pickups: [], battle, near: null, lock: null, gate: null, cut: null, cues: [], feel: emptyFeel(), time: 0, random: rng(seed ^ 0x9e3779b9), nextId: 1, menace: 0, witness: null };
  const p = sim.player;
  Object.assign(p, EXAM_START, { yaw: Math.PI });
  p.y = arena.heightAt(p.x, p.z);
  const u = spawnRook(sim, 0, ROOK_START.x, ROOK_START.z, ROOK_HP);
  u.maxHp = u.hp = stats.power * ROOK_HP;
  u.element = undefined; // (there's enough to learn today)
  battle.exam = makeExam(u);
  return sim;
}

/** What the exam asks of the world. */
function examKit(sim: Sim, stats: BattleStats, loadout: Loadout): ExamKit {
  const show = (id: string, x: number, z: number) => startAct(sim, id, 'arcane', { x, y: sim.arena.heightAt(x, z), z, pow: 0 });
  return {
    spells: loadout.spells.some((s) => !!s),
    spawn(kind, x, z, name, dummy) {
      const u = spawnUnit(sim, 1, kind, x, z, stats.level);
      const big = kind === 'brute';
      u.def = { ...u.def, name, speed: u.def.speed * (big ? 0.8 : 0.85) };
      u.maxHp = u.hp = Math.round(stats.power * (dummy ? 9 : big ? 20 : 5));
      u.harm = stats.maxHp * (big ? 0.12 : 0.05);
      if (dummy) u.home = { x: u.x, z: u.z };
      return u;
    },
    remove(units) {
      sim.units = sim.units.filter((u) => !units.includes(u));
      if (sim.lock !== null && !lockedUnit(sim)) sim.lock = null;
    },
    light: (x, z) => void show('exam.light', x, z),
    puff: (x, z) => void show('exam.puff', x, z),
    lock: (u) => setLock(sim, u ? u.uid : null),
  };
}

const topOf = (arena: Arena, o: Obstacle) => arena.heightAt(o.x, o.z) + Math.max(o.h, o.of?.h ?? 0);
/** The tallest thing standing at (x, z), if there is one. */
function roofAt(arena: Arena, x: number, z: number): { o: Obstacle; top: number } | null {
  let best: { o: Obstacle; top: number } | null = null;
  for (const o of coverNear(arena, x, z)) {
    if (o.broken || Math.hypot(o.x - x, o.z - z) >= o.r + PLAYER_RADIUS) continue;
    const top = topOf(arena, o);
    if (!best || top > best.top) best = { o, top };
  }
  return best;
}

/** Move by (dx, dz), sliding along obstacles and staying inside the arena. Returns how far it actually got. */
function moveBody(arena: Arena, b: { x: number; z: number }, dx: number, dz: number, radius: number, over?: number): number {
  // Anything that has ended up inside an obstacle (shoved there, say) is put back at its edge first.
  // (One look-up does for the whole move: nobody goes further in a step than the squares' lists reach.)
  // (`over`: as high up as this, and whatever doesn't reach it isn't in the way.)
  const all = coverNear(arena, b.x, b.z);
  const cover = over === undefined ? all : all.filter((o) => topOf(arena, o) > over);
  const short = over !== undefined || (dx < 3 && dx > -3 && dz < 3 && dz > -3) ? cover : undefined;
  for (const o of cover) {
    if (o.broken) continue;
    const ox = b.x - o.x;
    const oz = b.z - o.z;
    const rr = o.r + radius;
    if (ox > rr || ox < -rr || oz > rr || oz < -rr) continue;
    const d = Math.hypot(ox, oz);
    if (d >= rr) continue;
    b.x = o.x + (d > 1e-3 ? ox / d : 1) * (rr + 0.01);
    b.z = o.z + (d > 1e-3 ? oz / d : 0) * (rr + 0.01);
  }
  const x0 = b.x;
  const z0 = b.z;
  let nx = b.x + dx;
  let nz = b.z + dz;
  if (arena.round) ({ x: nx, z: nz } = keepInHub(arena, nx, nz, 2));
  else {
    nx = Math.min(arena.halfX - 2, Math.max(-arena.halfX + 2, nx));
    nz = Math.min(arena.halfZ - 2, Math.max(-arena.halfZ + 2, nz));
    if (arena.ring) ({ x: nx, z: nz } = inRing(arena.ring, nx, nz));
  }
  if (!blocked(arena, nx, b.z, radius, short)) b.x = nx;
  if (!blocked(arena, b.x, nz, radius, short)) b.z = nz;
  return Math.hypot(b.x - x0, b.z - z0);
}

/** Moved by whatever script they're in. (Those of the story have no step of their own that'd say how fast they're going,
 *  and without it their legs don't know: they'd glide.) */
function walkOn(sim: Sim, u: Unit, dx: number, dz: number, radius: number) {
  const { x, z } = u;
  moveBody(sim.arena, u, dx, dz, radius);
  if (!u.rook || !sim.dt) return;
  Object.assign(u, { vx: (u.x - x) / sim.dt, vz: (u.z - z) / sim.dt, moving: true });
}

/** The nearest place to (x,z) inside the exam's ring. */
function inRing(R: number, x: number, z: number): { x: number; z: number } {
  const d = Math.hypot(x, z);
  return d <= R ? { x, z } : { x: (x * R) / d, z: (z * R) / d };
}

function effect(sim: Sim, kind: EffectKind, element: Effect['element'], x: number, y: number, z: number, radius: number, life: number, to?: { x: number; y: number; z: number }) {
  sim.effects.push({ id: sim.nextId++, kind, element, x, y, z, x2: to?.x ?? x, y2: to?.y ?? y, z2: to?.z ?? z, radius, age: 0, life });
}

/** A step of the weather: it goes by itself; and while it snows, it lies deeper and further out. */
function brew(sim: Sim, w: Weather, dt: number) {
  w.t += dt;
  if ((w.left -= dt) <= 0) {
    sim.weather = undefined;
    if (sim.snow) sim.snow.age = Math.max(sim.snow.age, SNOW_LIES);
    return;
  }
  // (Over the top of itself, so there's no gap in it.)
  if (w.id !== 'drought' && Math.floor(w.t / 2.5) !== Math.floor((w.t - dt) / 2.5)) sim.cues.push({ type: 'sound', id: w.id === 'downpour' ? 'rain' : 'cast_wind', x: sim.player.x, z: sim.player.z, reach: 60, vol: w.id === 'downpour' ? 1 : 0.4 });
  if (w.id !== 'snowstorm') return;
  const s = (sim.snow ??= Object.assign(freshSnow(w.x, w.z), { heap: 0 }));
  Object.assign(s, { reach: Math.max(s.reach, reachOf(w)), deep: Math.max(s.deep, Math.min(1, w.t / 3.5)), fall: Math.min(1, w.t / 1.2), age: 0, wind: [9, 4.5], wild: true });
}
const raining = (sim: Sim) => sim.weather?.id === 'downpour';

/** Whether a parasite could get into them: anybody who's fighting you. */
const hostable = (sim: Sim, u: Unit) => u.team === 1 && u.state !== 'dead' && !u.pet && !u.statue && !u.watching && !u.post && !beyond(sim, u);
/** A step of yours feeding on them. (On the King's Stair everybody's a fight of his own; and in the yard it's till you leave.) */
function feast(sim: Sim, f: Feast<Unit>, stats: BattleStats, dt: number) {
  if (f.at !== (sim.battle?.climb?.at ?? 0) || (!sim.battle && !inYard(sim))) {
    clear(f);
    sim.feast = undefined;
    return;
  }
  const here = f.on.length ? new Set(sim.units) : null;
  stepFeast(f, dt, {
    random: sim.random,
    level: stats.level,
    gone: (u) => u.state === 'dead' || !here!.has(u) || !!u.watching || !!u.post || (u.team !== 1 && !u.strung),
    died: (u) => u.state === 'dead',
    waits: (u) => !!u.strung || beyond(sim, u),
    open: () => sim.units.filter((u) => hostable(sim, u)),
  });
}
/** Your numbers, with what's come of it. */
const fed = (f: Feast, own: BattleStats): BattleStats => (f.atk || f.def ? { ...own, power: own.power + f.atk, hit: own.hit + f.atk * (own.hit / own.power), defense: own.defense + f.def } : own);

/** What a blow of yours is worth against somebody, for what gets through to them, what it's made of, what they are and what
    you're wearing. */
const worthOn = (sim: Sim, u: Unit, element: string, id?: string) => inWeather(sim.weather?.id, element, id) * through(sim.worn?.level ?? u.level, defenseLeft(u)) * against(element, u.element) * inForm(element, sim.worn?.form) * (petted ? 1 : knackMore(sim, u, element));
function knackMore(sim: Sim, u: Unit, element: string): number {
  const at = knackOf(sim);
  return at?.m.more?.(at.k, at.kit, u, element) ?? 1;
}

/** What a form's knack has to do things with (see knack.ts). One a sim, made the first time it's wanted. */
const kits = new WeakMap<Sim, KnackKit>();
/** What it does isn't to set it off again. */
let knacking = false;
function knackKit(sim: Sim): KnackKit {
  const had = kits.get(sim);
  if (had) return had;
  const p = sim.player;
  const alone = (go: () => void) => {
    const was = knacking;
    knacking = true;
    go();
    knacking = was;
  };
  const small = (u: Unit) => u.def.kind !== 'boss' && !u.rook && !u.post && !duelling(sim, u);
  const kit: KnackKit = {
    p,
    get stats() {
      return sim.worn!;
    },
    random: () => sim.random(),
    foes: (x, z, r) =>
      sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead' && !beyond(sim, u) && Math.hypot(u.x - x, u.z - z) < r + u.def.scale * 0.5)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)),
    friends: (r) => sim.units.filter((u) => u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < r),
    small,
    hurt: (u, amount, element, how) => alone(() => damageUnit(sim, u, amount, true, element, how === 'tick', how === 'exact')),
    blast: (x, y, z, r, amount, element, toss) => alone(() => void burst(sim, 0, true, x, y, z, r, amount, element, sim.worn!, { toss })),
    shove(u, x, z, by) {
      if (!small(u) || u.state === 'dead') return;
      const d = Math.hypot(u.x - x, u.z - z) || 1;
      const k = by * (u.def.kind === 'brute' ? 0.4 : 1);
      moveBody(sim.arena, u, ((u.x - x) / d) * k, ((u.z - z) / d) * k, 0.45 * u.def.scale);
    },
    stun(u, sec) {
      if (!small(u) || u.state === 'dead') return;
      u.stun = Math.max(u.stun, sec);
      if (u.state === 'windup') u.state = 'move';
    },
    freeze(u, sec) {
      if (u.state === 'dead') return;
      u.slow = Math.max(u.slow, sec + 1);
      if (!small(u)) return;
      u.frozen = Math.max(u.frozen ?? 0, sec);
      kit.stun(u, sec);
    },
    chill: (u, sec) => void (u.slow = Math.max(u.slow, sec)),
    daunt(u, sec) {
      if (!small(u) || u.def.kind === 'brute' || u.perch) return;
      u.daunt = Math.max(u.daunt ?? 0, sec);
      if (u.state === 'windup') u.state = 'move';
    },
    lose(u) {
      u.target = null;
      u.retarget = 0;
      if (u.state === 'windup') u.state = 'move';
    },
    heal(share) {
      if (p.hp > 0) p.hp = Math.min(sim.worn!.maxHp, p.hp + sim.worn!.maxHp * share);
    },
    shield(share, most) {
      const { maxHp } = sim.worn!;
      // (Never less than there was, if something else put it there.)
      p.shield = Math.max(p.shield, Math.min(maxHp * most, p.shield + maxHp * share));
      p.shieldTime = Math.max(p.shieldTime, 10);
    },
    mana: (n) => void (p.mana = Math.min(sim.worn!.maxMana, p.mana + n)),
    ready: (sec, but) => p.spellCd.forEach((c, i) => i !== but && (p.spellCd[i] = Math.max(0, c - sec))),
    drop: (kind, u) => void sim.pickups.push({ id: sim.nextId++, kind, x: u.x, y: sim.arena.heightAt(u.x, u.z), z: u.z, amount: 1, life: 25 }),
    pickups: () => sim.pickups,
    rise(u) {
      // (Not where who's fighting for whom is the story's business.)
      if (!sim.battle || !petsGo(sim.battle)) return null;
      const { power, level } = sim.worn!;
      const o = spawnUnit(sim, 0, 'fiend', u.x, u.z, level);
      o.def = { ...o.def, name: 'One of Yours', speed: 6 };
      o.maxHp = o.hp = power * 6;
      o.damage = power * 0.4;
      o.sworn = true;
      o.lane = u.x;
      return o;
    },
    dismiss(u) {
      sim.units = sim.units.filter((o) => o !== u);
      for (const o of sim.units) if (o.target === u) o.target = null;
    },
    high: () => (p.onGround ? 0 : p.y - sim.arena.heightAt(p.x, p.z)),
    show: (kind, element, x, y, z, r, to) => effect(sim, kind, element, x, y, z, r, kind === 'zap' ? 0.25 : kind === 'heal' ? 0.8 : 0.5, to),
    puff: (x, y, z, color, count) => void sim.cues.push({ type: 'sparks', x, y, z, count, speed: 3.5, emit: { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: color, drag: 3, gravity: 0.5 }, ring: false }),
    say(w, element) {
      if (sim.said?.w === w && sim.time - sim.said.at < 0.5) return;
      sim.said = { w, at: sim.time };
      pop(sim, { x: p.x, y: p.y + 2.8, z: p.z, amount: 1, kind: 'word', element, word: w });
    },
  };
  kits.set(sim, kit);
  return kit;
}
/** What the form they're in has to say about something, if there's a fight on (or it's the yard) and it's you that's asking. */
const knackOf = (sim: Sim) => {
  const k = sim.player.knack;
  const m = momentsOf(k);
  return k && m ? { k, m, kit: knackKit(sim) } : null;
};
/** Which knack it is, seen to every step; and your numbers as it has them. */
function tuned(sim: Sim, stats: BattleStats): BattleStats {
  const p = sim.player;
  const id = sim.battle || inYard(sim) ? stats.knack : undefined;
  if (p.knack?.id !== id) p.knack = id && newKnack(id);
  const more = p.knack && momentsOf(p.knack)?.tuned?.(p.knack, stats);
  return more ? { ...stats, ...more } : stats;
}
/** What a spell asks of you just now. */
export function spellCost(sim: Sim, id: SpellId, stats: BattleStats): number {
  const at = knackOf(sim);
  return SPELLS[id].mana * (1 - stats.thrift) * (at?.m.cost?.(at.k, at.kit) ?? 1);
}
/** Whether you've got it, one way or another. */
export const canPay = (sim: Sim, id: SpellId, stats: BattleStats) => {
  const cost = spellCost(sim, id, stats);
  return sim.player.mana >= cost || credit(sim.player.knack, sim.player, cost, stats) !== null;
};
/** A blow with the weapon is about to be struck: your numbers, with what it's worth to the one. */
function struckWith(sim: Sim, stats: BattleStats): BattleStats {
  const at = knackOf(sim);
  const more = at?.m.blow?.(at.k, at.kit) ?? 1;
  return more === 1 ? stats : { ...stats, hit: stats.hit * more };
}

/** The least health somebody in the story can be left with, just now. */
const leastOf = (sim: Sim, u: Unit) => (sim.battle?.king ? floorOfKing(sim.battle.king, u) : sim.battle?.sunder ? floorOfRook(sim.battle.sunder, u) : u.rook?.arb && sim.battle?.siege ? floorOf(sim.battle.siege, u) : 1);
/** Nothing you do can touch them at the moment: they're talking, or in the middle of turning into something worse, or as
    beaten as they'll get till the story's moved on. */
const beyond = (sim: Sim, u: Unit) => !!u.post || (!!u.rook && !!sim.battle?.rival && (u.rook.role === 'still' || u.hp <= leastOf(sim, u) + 0.5));

/** (`tick`: a trickle, not a blow. `fitted`: what it's made of has been allowed for already.) */
export function damageUnit(sim: Sim, u: Unit, amount: number, fromPlayer: boolean, element: Effect['element'], tick = false, fitted = false) {
  if (u.state === 'dead' || u.post) return;
  if (u.team === 0 && !fromPlayer && amount > 0 && sheltered(sim, u, amount)) return;
  if (u.screen && amount > 0 && !tick && !sim.cut) {
    amount = screened(sim, u, amount, fromPlayer);
    if (amount <= 0) return;
  }
  if (fromPlayer && u.team === 1 && !tick && amount > 0 && !sim.cut) amount = meet(sim, u, amount, element);
  // (Rook, with their spear down: talking, or on one knee. Nobody strikes them then.)
  if (u.rook && sim.battle?.rival && u.rook.role === 'still') return;
  // (Your pet's as well covered as you are; and its health is measured the way yours is.)
  if (u.pet && !fromPlayer && amount > 0) amount = asHarm(sim, amount) * through(levelOf(sim), sim.worn?.defense ?? u.defense);
  if (fromPlayer && u.team === 1 && !tick && !fitted) amount *= worthOn(sim, u, element);
  // (And in the middle of a war it's between the two of you.)
  if (u.rook && u.team === 1 && !fromPlayer) amount *= 0.12;
  if (u.rook?.king && sim.battle?.king) amount = fromPlayer ? strikeKing(sim.battle.king, u, amount, sim.cut?.key) : 0;
  else if (u.rook?.arb && fromPlayer && amount > 0) amount = strikeArb(u, amount);
  else if (u.rook && u.team === 1 && fromPlayer && amount > 0 && !tick) {
    if (sim.battle?.rival?.last) amount *= ROOK_SPENT;
    const s = strikeRook(u, amount, heavy, !!sim.cut);
    if (s.broke) word(sim, u, 'GUARD BROKEN', 'storm');
    amount = s.through;
  }
  const h = sim.battle?.hunt;
  if (h && h.who === u && amount > 0) {
    // (Whoever's in front of them takes it, one after another; what's too much for all of them goes through.)
    for (const g of shielders(h)) {
      const had = g.hp;
      damageUnit(sim, g, amount, fromPlayer, element, tick, true);
      amount -= had - Math.max(0, g.hp);
      if (amount > 0.5) continue;
      if (fromPlayer && !tick && sim.time > h.told + 0.8) {
        h.told = sim.time;
        word(sim, u, 'GUARDED', 'light');
      }
      return;
    }
    if (fromPlayer && sim.cut) h.struck = true;
    if (fromPlayer && !tick && !sim.cut && (h.shut ?? 0) > 0) {
      const s = guardHunt(h, u, amount, heavy);
      if (s.broke) {
        word(sim, u, 'GUARD BROKEN', 'storm');
        foeOpen(sim, u, BROKEN);
      }
      amount = s.through;
    }
    amount = strikeHunt(h, u, amount, fromPlayer);
  }
  // (In the yard it's a share of him, more for a greater blow and never the whole of him: what it's really worth is the number over his head.)
  if (u.home && !sim.battle) {
    u.hp -= amount / (1 + amount / u.maxHp);
    if (!tick) u.rest = YARD_LULL;
  } else u.hp -= amount;
  // (Whoever's keeping a post gives up before it comes to that.)
  if (u.keeper && sim.battle?.sunder?.stage === 'posts' && sim.battle.sunder.posts.some((q) => q.by[0] === u)) u.hp = Math.max(1, u.hp);
  if (u.rook) u.hp = Math.max(leastOf(sim, u), u.hp); // (nobody dies in the ring)
  if (fromPlayer && u.team === 1 && amount > 0 && !faints) {
    if (!u.popAmt) {
      u.popAmt = 0;
      u.popAt = sim.clock ?? 0;
      u.popTick = tick;
      (sim.popWait ??= []).push(u);
    }
    if (!tick) {
      u.popTick = false;
      u.popEl = element;
      u.popFit = fit(element, u.element);
    } else if (!u.popEl) u.popEl = 'fire';
    // (No more than it had left.)
    const real = Math.min(amount, u.hp + amount);
    u.popAmt += real;
    if (sim.player.scales) weighDone(sim.player.scales, real, sim.power ?? 1);
    const r = sim.battle?.report;
    if (r && !sim.battle!.rival?.last) {
      r.dealt += real;
      r.best = Math.max(r.best, real);
    }
    // (Some clothes drink.)
    const { worn, player: p } = sim;
    const at = petted || p.down > 0 ? null : knackOf(sim);
    if (worn?.leech && p.down <= 0 && !petted) {
      const drunk = Math.min(real * worn.leech, worn.maxHp * LEECH_MOST);
      const over = p.hp + drunk - worn.maxHp;
      p.hp = Math.min(worn.maxHp, p.hp + drunk);
      if (over > 0) at?.m.brim?.(at.k, at.kit, over / worn.maxHp);
    }
    if (at?.m.hit && !tick && !sim.cut && !knacking) at.m.hit(at.k, at.kit, u, real, element as Element);
    // (That may have been the end of them, one way or another.)
    if ((u.state as UnitState) === 'dead') return;
  }
  if (u.hp <= 0 && duelling(sim, u)) u.hp = 1; // (the fight the opening shot is about doesn't end before it's seen)
  if (fromPlayer && u.team === 1 && amount > 0 && !tick && !sim.cut) punchy(sim, u, Math.min(amount, u.hp + amount));
  // The harm you do fills your special move's meter (not the move's own, though).
  if (fromPlayer && u.team === 1 && !faints && !petted) sim.menace += Math.min(amount, u.hp + amount) / u.maxHp;
  if (fromPlayer && u.team === 1 && !sim.cut && !petted) {
    const more = Math.min(Math.min(amount, u.hp + amount) * surgeRate + (u.hp <= 0 ? SURGE_KILL : 0), sim.player.surgeRoom, 1 - sim.player.surge);
    sim.player.surge += more;
    sim.player.surgeRoom -= more;
  }
  // (Not for burning, which would be one long flash of it.)
  if (!tick) u.flash = fromPlayer ? 0.26 : 0.18;
  if (element === 'frost') u.slow = 3.5;
  if (element === 'fire') {
    u.burn = 3;
    u.burnDps = Math.max(u.burnDps, amount * 0.12);
  }
  // (Roots carry it on to whoever they're tied to.)
  if (fromPlayer && !tick && !sim.cut && sim.ties?.length) shareOut(sim.ties, u, amount, (o, n) => damageUnit(sim, o, n, true, element, true));
  if (u.hp > 0) return;
  u.state = 'dead';
  if (fromPlayer && !tick && keepable(sim, u)) keep(sim, u);
  if (fromPlayer && takes && !sim.cut && u.team === 1) take(sim, u);
  if (fromPlayer && !faints && u.team === 1 && (u.def.kind === 'brute' || u.def.kind === 'boss')) dishearten(sim, u);
  if (fromPlayer && !faints && !petted && u.team === 1 && !u.home && sim.player.down <= 0) {
    const at = knackOf(sim);
    at?.m.felled?.(at.k, at.kit, u);
  }
  if (h && h.who === u) huntOver(sim, h, u);
  u.timer = RESPAWN + sim.random() * 3;
  u.target = null;
  u.burn = 0;
  if (u.strung) unstring(u); // (it was theirs all along)
  if (u.sworn || u.keeper || (u.warden && !sim.battle?.night)) return; // (it was never one of the army: nobody's reserves pay for it)
  const b = sim.battle;
  if (!b) return;
  if (b.contract.kind === 'front') b.tickets[u.team] = Math.max(0, b.tickets[u.team] - (fromPlayer && u.team === 1 && !faints ? HERO_KILL : 1));
  if (fromPlayer && u.team === 1) {
    b.kills++;
    if (!faints && (u.def.kind === 'boss' || u.def.kind === 'brute')) feed(b, `You felled ${b.climb && u.def.kind === 'boss' ? u.def.name : `a ${u.def.name}`}!`);
    if (b.scroll?.is === 'held' && SCROLL_BEARERS.has(u.def.kind)) {
      const s = freeSpot(sim.arena, u.x, u.z, 0.5);
      b.scroll.is = 'lying';
      sim.pickups.unshift({ id: sim.nextId++, kind: 'scroll', x: s.x, y: sim.arena.heightAt(s.x, s.z), z: s.z, amount: 1, life: 1e6 });
      feed(b, 'They dropped a spell scroll!');
    }
  }
  if (u.team === 1 && !b.exam) {
    // The fallen leave something behind: mostly coin, sometimes a mote of mana or health.
    const roll = sim.random();
    const kind: Pickup['kind'] = roll < 0.5 ? 'gold' : roll < 0.75 ? 'mana' : roll < 0.9 ? 'health' : 'gold';
    if (roll < 0.9 || fromPlayer) sim.pickups.push({ id: sim.nextId++, kind, x: u.x, y: u.y, z: u.z, amount: kind === 'gold' ? Math.round(u.def.bounty * b.contract.tier * (0.6 + sim.random() * 0.8)) : 1, life: 25 });
  }
}

/** You've cut down one of their champions where they could all see it: those nearest lose their nerve a moment, and yours
    get theirs up. */
function dishearten(sim: Sim, by: Unit) {
  for (const o of sim.units) {
    if (o.state === 'dead' || o.rook || o.post || o.perch || o.def.kind === 'boss' || o.def.kind === 'brute' || Math.hypot(o.x - by.x, o.z - by.z) > 11) continue;
    if (o.team === 1) {
      o.daunt = 1.3 + sim.random() * 0.9;
      if (o.state === 'windup') o.state = 'move';
    } else if (o.state !== 'windup') o.cheer = Math.max(o.cheer, 0.9);
  }
}

/** Nobody's being struck: they're fainting (see `subdue`). It's no harm done, and the line isn't as afraid of it as of a blow. */
let faints = false;
/** It's your pet's doing: it counts as yours, but it's not to win you your special move, nor heal you, nor turn them on you. */
let petted = false;
/** One look at them (see subjugate.ts): what came of it. (`power`: yours.) */
function subdue(sim: Sim, u: Unit, power: number): Fate | null {
  if (u.state === 'dead' || u.team !== 1 || u.post || u.statue || u.look === 'husk') return null;
  const h = sim.battle?.hunt;
  const king = !!u.rook?.king;
  const paired = !!duelling(sim, u);
  const somebody = !!u.rook || !!u.keeper || !!u.look || !!u.figure || h?.who === u || paired;
  // (Whoever's only there because somebody shouted for guards isn't staying for this.)
  const fate: Fate = king ? 'stood' : h?.guards.includes(u) ? 'out' : fateOf(u.maxHp / Math.max(1, power), somebody);
  if (fate === 'out') {
    faints = true;
    damageUnit(sim, u, u.hp + 1, true, 'arcane', true, true);
    faints = false;
    u.flash = 0;
    if ((u.state as UnitState) === 'dead') return fate;
  }
  // (A king it doesn't trouble: he's king.ts's to move. Nor two who are locked blade to blade.)
  if (king || paired) return 'stood';
  const scene = toGo(sim.cut?.t ?? Infinity);
  Object.assign(u, { state: 'move', timer: 0, charge: 0, brace: 0, chain: 0, roll: 0, stun: Math.max(u.stun, scene + (fate === 'stood' ? PAUSE : KNEEL_TIME)) });
  if (fate !== 'stood') u.cowed = scene + KNEEL_TIME;
  if (h?.who === u) Object.assign(h, { move: 'none', wait: Math.max(h.wait, u.stun + 0.3) });
  return fate === 'out' ? 'knelt' : fate;
}

/** A blow of Winterkeep's is landing. (Whose blow is being struck: see stepActs.) */
let keeps = false;
/** Whether it's one that would be kept: no great one, nor anybody in particular. */
const keepable = (sim: Sim, u: Unit) => keeps && !sim.cut && u.team === 1 && u.def.kind !== 'boss' && !u.rook && !u.look && !u.perch && !duelling(sim, u);
/** Dead, and stood there all the same. (No more than so many: the one who's stood longest goes over.) */
function keep(sim: Sim, u: Unit) {
  const all = sim.units.filter((o) => (o.kept ?? 0) > 0);
  if (all.length >= KEPT_MOST) all.sort((a, b) => a.kept! - b.kept!)[0].kept = 0;
  u.kept = KEPT;
  u.frozen = u.stun = u.down = 0;
}

/** A blow of Holdfast's is landing (the same way). */
let takes = false;
/** Their sword's on the ball now, and so is their helmet. */
function take(sim: Sim, u: Unit) {
  const p = sim.player;
  if (p.iron >= IRON_MOST) return;
  p.iron++;
  startAct(sim, 'flail.take', 'earth', { x: u.x, y: u.y, z: u.z, pow: 0, rad: Math.min(1.6, u.def.scale) });
}

/** Who might be carrying one: champions, monsters and mages. */
const SCROLL_BEARERS = new Set<UnitKind>(['boss', 'brute', 'mage', 'spitter']);

/** The strings gone, one of theirs is theirs again. */
function unstring(u: Unit) {
  u.strung = 0;
  u.team = 1;
  u.target = null;
}

/** How long someone stays wet; how far lightning leaps from one who is to the next, and to how many. */
const WET_TIME = 6;
const LEAP = 9;
const LEAPS = 5;
/** Two elements never meet on the same foe oftener than this. */
const MEET_REST = 0.7;
/** What you've got going just now is a heavy blow (see stepActs). */
let heavy = false;
let meeting = false;

/** Where one element meets what another has left. Ice breaks under a heavy blow, and flies; lightning goes through the
    wet to whoever else is; fire on ice leaves water; wind on fire is a firestorm. Returns what the blow is now worth. */
function meet(sim: Sim, u: Unit, amount: number, element: Effect['element']): number {
  if (meeting) return amount;
  if ((u.frozen ?? 0) > 0 && element === 'fire') {
    u.frozen = 0;
    u.slow = Math.min(u.slow, 0.3);
    u.wet = WET_TIME;
    startAct(sim, 'meet.melt', 'fire', { x: u.x, y: u.y, z: u.z, pow: amount, rad: u.def.scale });
    return amount;
  }
  if (sim.time - (u.metAt ?? -9) < MEET_REST) return amount;
  if ((u.frozen ?? 0) > 0 && (heavy || element === 'earth' || (element !== 'frost' && amount > u.maxHp * 0.25))) {
    u.metAt = sim.time;
    u.frozen = 0;
    word(sim, u, 'SHATTER', 'frost');
    startAct(sim, 'meet.shatter', 'frost', { x: u.x, y: u.y, z: u.z, pow: amount * 0.35, rad: 4.5, targets: [u] });
    return amount * 2;
  }
  if ((u.wet ?? 0) > 0 && element === 'storm') {
    const near = sim.units
      .filter((o) => o !== u && o.team === 1 && o.state !== 'dead' && (o.wet ?? 0) > 0 && sim.time - (o.metAt ?? -9) >= MEET_REST && Math.hypot(o.x - u.x, o.z - u.z) < LEAP)
      .sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))
      .slice(0, LEAPS);
    u.metAt = sim.time;
    u.stun = u.def.kind === 'boss' ? u.stun : Math.max(u.stun, 0.6);
    word(sim, u, 'CONDUCT', 'storm');
    startAct(sim, 'meet.conduct', 'storm', { x: u.x, y: u.y, z: u.z, pow: amount, targets: [u, ...near] });
    meeting = true;
    for (const o of near) {
      o.metAt = sim.time;
      damageUnit(sim, o, amount * 0.5, true, 'storm');
      if (o.def.kind !== 'boss') o.stun = Math.max(o.stun, 0.6);
    }
    meeting = false;
    return amount * 1.25;
  }
  if (u.burn > 0 && element === 'wind') whirl(sim, u.x, u.z, amount);
  return amount;
}

/** Wind on something burning: it goes up in a whirl of fire. (One at a time in any one place.) */
function whirl(sim: Sim, x: number, z: number, amount: number) {
  const last = sim.whirl;
  if (last && sim.time - last.at < 2.6 && Math.hypot(last.x - x, last.z - z) < 9) return;
  sim.whirl = { x, z, at: sim.time };
  pop(sim, { x, y: sim.arena.heightAt(x, z) + 3.4, z, amount: 1, kind: 'word', element: 'fire', word: 'FIRESTORM' });
  startAct(sim, 'meet.firestorm', 'fire', { x, y: sim.arena.heightAt(x, z), z, pow: amount, rad: 6 });
}

/** Say so over them: once, however many it has just happened to. */
function word(sim: Sim, u: Unit, w: string, element: string) {
  if (sim.said?.w === w && sim.time - sim.said.at < 0.5) return;
  sim.said = { w, at: sim.time };
  pop(sim, { x: u.x, y: u.y + u.def.scale * 2.25 + 0.7, z: u.z, amount: 1, kind: 'word', element, word: w });
}

/** A blow of yours is felt: the one struck is knocked back a step, the lens jolts, and for an instant the world
    catches (the harder the blow against what they had, the more of each). One that fells them throws the body off its
    feet, with a burst and a crack. */
function punchy(sim: Sim, u: Unit, real: number) {
  const p = sim.player;
  const share = Math.min(1, real / u.maxHp);
  const dead = u.hp <= 0;
  const dx = u.x - p.x;
  const dz = u.z - p.z;
  const d = Math.hypot(dx, dz) || 1;
  const light = u.def.kind === 'boss' ? 0 : u.def.kind === 'brute' ? 0.4 : 1;
  const f = sim.feel;
  f.shake = Math.max(f.shake, dead ? 0.5 : 0.12 + 0.35 * share);
  f.punch = Math.max(f.punch, dead ? 0.35 : 0.3 * share);
  // (No oftener than eight times a second: a storm of small hits mustn't run the fight in slow motion.)
  const now = sim.clock ?? 0;
  if (now - (sim.punchAt ?? -1) > 0.12) {
    sim.punchAt = now;
    sim.hitstop = Math.max(sim.hitstop ?? 0, dead ? 0.07 : 0.02 + 0.04 * share);
  }
  if (!light || duelling(sim, u)) return;
  if (dead && keepable(sim, u)) {
    // (Not off its feet: it's gone hard where it stands.)
    const y = u.y + u.def.scale * 1.1;
    sim.cues.push({ type: 'card', card: { tile: 'spikes', x: u.x, y, z: u.z, size: 1.5 * u.def.scale, grow: 1.8, life: 0.22, color: '#dff6ff', hot: 1, rot: real * 2 } });
    sim.cues.push({ type: 'sparks', x: u.x, y, z: u.z, count: 12, speed: 4, emit: { life: 0.6, size: 0.22, color: '#ffffff', fadeTo: '#8fdcff', gravity: 6, drag: 2 }, ring: false });
    sim.cues.push({ type: 'sound', id: 'cast_ice', x: u.x, z: u.z, reach: 40, vol: 0.8 });
  } else if (dead) {
    // Off their feet and away from you.
    u.vy = 6.5 + 3 * share;
    u.hang = 0;
    u.kvx = (dx / d) * 6 * light;
    u.kvz = (dz / d) * 6 * light;
    u.air = Math.max(u.y - sim.arena.heightAt(u.x, u.z), 0.01);
    const y = u.y + u.def.scale * 1.1;
    sim.cues.push({ type: 'card', card: { book: 'hit', x: u.x, y, z: u.z, size: 2.6 * u.def.scale, life: 0.3, color: '#ffffff', hot: 1, rot: real } });
    sim.cues.push({ type: 'card', card: { tile: 'spikes', x: u.x, y, z: u.z, size: 1.3 * u.def.scale, grow: 2.4, life: 0.2, color: '#ffe9a8', hot: 1, rot: real * 2 } });
    sim.cues.push({ type: 'sparks', x: u.x, y, z: u.z, count: 14, speed: 8, emit: { life: 0.5, size: 0.26, color: '#ffffff', fadeTo: '#ffb040', gravity: 9, drag: 2 }, ring: false });
    sim.cues.push({ type: 'sound', id: 'hit_heavy', x: u.x, z: u.z, reach: 40, vol: 0.7 });
  } else if (u.air === 0) moveBody(sim.arena, u, (dx / d) * (0.18 + 0.6 * share) * light, (dz / d) * (0.18 + 0.6 * share) * light, 0.45 * u.def.scale);
}

/** What your side's reserves pay when you fall on a front, the `nth` time (from 1): a quarter of what it came with, and more of
    it each time, so a third fall is the battle, and a second can be. (The first jobs let you off with a tenth to begin with.) */
export const fallCost = (c: ContractDef, nth: number) => Math.round(c.reserves * TICKETS * (c.level > FIRST_JOBS ? 0.25 + 0.15 * (nth - 1) : 0.1 + 0.05 * (nth - 1)));

/** Behind the mirror (held up as long as its heavy blow is being wound): what comes at you from in front goes into it. */
const STORE_MOST = 22;
function guarded(sim: Sim, amount: number, stats: BattleStats, from?: { x: number; z: number }): boolean {
  const p = sim.player;
  if (!p.behind || p.charge <= 0) return false;
  if (from) {
    const d = Math.hypot(from.x - p.x, from.z - p.z);
    if (d > 0.3 && ((from.x - p.x) * Math.sin(p.yaw) + (from.z - p.z) * Math.cos(p.yaw)) / d < -0.2) return false;
  }
  p.stored = Math.min(stats.power * STORE_MOST, p.stored + amount);
  p.casting = Math.max(p.casting, 0.12);
  pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount, kind: 'soak', element: 'light' });
  const a = from ?? { x: p.x + Math.sin(p.yaw), z: p.z + Math.cos(p.yaw) };
  startAct(sim, 'mirror.catch', 'light', { x: a.x, y: p.y, z: a.z, yaw: p.yaw, pow: amount });
  return true;
}

/** The star takes it instead, all of it, and is that much bigger. */
function begrudged(sim: Sim, amount: number, stats: BattleStats, from?: { x: number; z: number }): boolean {
  const p = sim.player;
  const g = p.grudge;
  if (!g) return false;
  const took = Math.max(1, amount);
  g.held = Math.min(GRUDGE_FULL, g.held + took / stats.maxHp);
  pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: took, kind: 'soak', element: 'storm' });
  if (sim.time - g.rang > 0.08) {
    g.rang = sim.time;
    const yaw = from && Math.hypot(from.x - p.x, from.z - p.z) > 0.05 ? Math.atan2(from.x - p.x, from.z - p.z) : p.yaw;
    startAct(sim, 'grudgestar.feed', 'storm', { x: p.x + Math.sin(yaw) * 0.6, y: p.y + 1.2, z: p.z + Math.cos(yaw) * 0.6, pow: 0, rad: took / stats.maxHp });
  }
  return true;
}

/** It goes off, at the size it is. */
function letGrudgeGo(sim: Sim, loadout: Loadout) {
  const p = sim.player;
  const g = p.grudge!;
  const { reach, worth } = grudgeBurst(g);
  p.grudge = null;
  const slot = loadout.spells.indexOf('grudgestar');
  if (slot >= 0) p.spellCd[slot] = SPELLS.grudgestar.cooldown;
  startAct(sim, 'grudgestar.burst', 'storm', { x: g.x, y: g.y, z: g.z, pow: g.pow * worth, rad: reach, count: Math.round(g.r * 100) });
}

/** Round you it goes, drinking your mana, till there's none. */
function holdGrudge(sim: Sim, input: Input, loadout: Loadout, stats: BattleStats, dt: number) {
  const p = sim.player;
  const g = p.grudge!;
  if (p.down > 0 || sim.battle?.result) {
    p.grudge = null;
    return;
  }
  moveGrudge(g, dt, p.x, p.y, p.z, input.camYaw);
  // (In the training yard nobody means you harm and mana never runs out: it's shown growing, and going off.)
  if (inYard(sim)) {
    g.held += dt * 0.22;
    if (g.held > 3) letGrudgeGo(sim, loadout);
    return;
  }
  p.mana -= grudgeDrain(g.r) * dt;
  if (p.mana > 0) return;
  p.mana = 0;
  if (sim.battle) feed(sim.battle, 'Grudgestar has nothing left to drink!');
  letGrudgeGo(sim, loadout);
}

/** You're weighed, till it's time; and then it finds for you or against you, and the world stops to see it done. */
function beWeighed(sim: Sim, input: Input, loadout: Loadout, stats: BattleStats, dt: number) {
  const p = sim.player;
  const s = p.scales!;
  const b = sim.battle;
  if (p.down > 0 || b?.result) {
    p.scales = null;
    return;
  }
  sim.power = stats.power;
  // (It's come: now it stands there.)
  if (s.t === 0) startAct(sim, 'scalesoftruth', 'light', { x: p.x, y: p.y, z: p.z, pow: 0 });
  weigh(s, dt, p.x, p.z, input.camYaw);
  s.y = sim.arena.heightAt(s.x, s.z);
  if (s.t < WEIGHING || b?.sunder?.clash || b?.king?.clash) return;
  p.scales = null;
  // (Nobody strikes you in the training yard, so there it's doing nothing at all that it holds against you.)
  const v = verdict(inYard(sim) && s.done < 0.03 ? { done: 0, taken: 0.6 } : s);
  if (!v) {
    if (b) feed(b, 'The scales found nothing to weigh.');
    return;
  }
  // (The judge that's been standing there steps into the scene: there's only one of it.)
  sim.acts = sim.acts?.filter((a) => a.id !== 'scalesoftruth');
  const id = v.kind === 'for' ? 'scales.for' : 'scales.against';
  const def = cutDef(id)!;
  if (b) feed(b, v.kind === 'for' ? 'The scales find for you!' : 'The scales find against you!');
  beginCut(sim, id, def, 'light', ELEMENT_COLOR_OF.light, v.kind === 'for' ? stats.power * v.worth : 0, input.camYaw, true, loadout.staff);
  if (v.kind === 'for') return;
  // (It's you it's come for: you're the heart of it, looking up at it, and nobody else is caught.)
  const c = sim.cut!;
  p.yaw = c.yaw = Math.atan2(s.x - p.x, s.z - p.z);
  Object.assign(c, { ax: p.x, ay: p.y, az: p.z, dist: 0, victims: [], count: v.worth });
}

/** The lattice, if it's up: how much of the blow gets past it. (`by`: whoever struck it, to be answered.) */
function latticed(sim: Sim, amount: number, stats: BattleStats, from?: { x: number; z: number }, by?: Unit): number {
  const p = sim.player;
  const l = p.lattice;
  if (!latticeUp(l)) return amount;
  const yaw = from && Math.hypot(from.x - p.x, from.z - p.z) > 0.05 ? Math.atan2(from.x - p.x, from.z - p.z) : p.yaw;
  const heavy = !!by && !by.def.ranged && (by.swing === 2 || by.def.kind === 'brute' || by.def.kind === 'boss');
  const got = takeBlow(l, sim.time, yaw, amount, heavy);
  const out = got.how === 'ball' ? BALL : PLATE_OUT;
  const at = { x: p.x + Math.sin(yaw) * out, y: p.y + 1.2, z: p.z + Math.cos(yaw) * out, yaw };
  if (got.how === 'open') return amount;
  if (got.how === 'perfect') {
    // Thrown back: at whoever struck, or whoever's nearest that way.
    const mark = by && by.state !== 'dead' ? by : nearestFoe(sim, at.x, at.z, 9);
    pop(sim, { x: p.x, y: p.y + 2.7, z: p.z, amount: 1, kind: 'word', element: 'frost', word: 'PERFECT' });
    startAct(sim, 'lattice.riposte', 'arcane', { ...at, pow: stats.power * 3 + amount * 2, targets: mark ? [mark] : [] });
    return 0;
  }
  if (got.through < amount) pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: amount - got.through, kind: 'soak', element: 'frost' });
  if (got.how !== 'broke' && !heavy && sim.time - (l.rang ?? -9) < 0.08) {
    p.mana -= got.cost;
    return got.through;
  }
  l.rang = sim.time;
  startAct(sim, got.how === 'broke' ? 'lattice.break' : 'lattice.hit', 'arcane', { ...at, pow: amount, rad: got.how === 'ball' ? 1 : 0, count: heavy ? 2 : 1 });
  if (got.cost > 0) p.mana -= got.cost;
  return got.through;
}

function nearestFoe(sim: Sim, x: number, z: number, reach: number): Unit | null {
  let best: Unit | null = null;
  let bd = reach;
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead') continue;
    const d = Math.hypot(u.x - x, u.z - z);
    if (d < bd) (bd = d), (best = u);
  }
  return best;
}

/** One of yours inside the ball: what's meant for him rings on it instead, and costs you a little. */
function sheltered(sim: Sim, u: Unit, amount: number): boolean {
  const p = sim.player;
  const l = p.lattice;
  if (!l || !isShut(l) || sim.cut || Math.hypot(u.x - p.x, u.z - p.z) > BALL) return false;
  p.mana -= takeBlow(l, sim.time, Math.atan2(u.x - p.x, u.z - p.z), amount, false).cost * 0.5;
  return true;
}

/** A mage's plate in the way of a blow: how much of it gets past. Yours it stops from the side it's turned to; a heavy
    blow breaks it. (Among the rest of them it's only so much more to get through, from any side.) */
function screened(sim: Sim, u: Unit, amount: number, mine: boolean): number {
  const s = u.screen!;
  const now = sim.time;
  if ((u.frozen ?? 0) > 0 || u.down > 0 || u.air > 0.5) return amount;
  const was = s.hit;
  const p = sim.player;
  const got = strikeScreen(s, now, amount, !mine ? 'even' : heavy ? 'heavy' : 'light', mine ? Math.atan2(p.x - u.x, p.z - u.z) : undefined);
  if (!got) return amount;
  u.screened = now;
  const at = { x: u.x + Math.sin(s.yaw) * 1.1, y: u.y + 1.15 * u.def.scale, z: u.z + Math.cos(s.yaw) * 1.1, yaw: s.yaw };
  if (got.broke) {
    if (u.def.kind !== 'boss') u.stun = Math.max(u.stun, 1.3);
    if (u.state === 'windup') u.state = 'move';
    if (mine) word(sim, u, 'BROKEN', 'frost');
    startAct(sim, 'lattice.foebreak', 'arcane', { ...at, pow: mine ? 1 : 0 });
  } else if (mine && now - was > 0.12) {
    pop(sim, { x: u.x, y: u.y + u.def.scale * 2.25, z: u.z, amount, kind: 'soak', element: 'frost' });
    startAct(sim, 'lattice.foehit', 'arcane', { ...at, pow: 0 });
  }
  return got.through;
}

/** A mage keeps its plate turned to you when you're near, or else to whoever it's fighting. */
function stepScreen(sim: Sim, u: Unit, dt: number) {
  const p = sim.player;
  const near = seen(p) && Math.hypot(p.x - u.x, p.z - u.z) < 20;
  const t = near ? p : u.target === 'player' || !u.target ? null : u.target;
  turnScreen(u.screen!, t ? Math.atan2(t.x - u.x, t.z - u.z) : u.yaw, dt);
}

/** What's left of any harm to you, for the form you're in. */
const lessened = (sim: Sim) => {
  const at = knackOf(sim);
  return at?.m.less?.(at.k, at.kit) ?? 1;
};

/** `amount`: before your defense comes into it. (`from`: where it came from, for what only guards the front. `by`: whose blow it was.) */
function damagePlayer(sim: Sim, amount: number, stats: BattleStats, from?: { x: number; z: number }, by?: Unit) {
  const p = sim.player;
  if (p.down > 0 || p.safe > 0 || p.shade || p.travel || sim.battle?.result || sim.cut) return;
  if (p.slip) return slipBy(sim, from ?? by, by);
  // (There's only so much left in him: see parasite.ts. With none at all, he may as well not have.)
  if (by?.parasite) amount *= mightLeft(by);
  if (amount <= 0) return;
  amount *= through(by?.level ?? levelOf(sim), stats.defense);
  if (guarded(sim, amount, stats, from)) return;
  if (begrudged(sim, amount, stats, from)) return;
  amount = latticed(sim, amount, stats, from, by);
  amount *= (1 - (stats.guard ?? 0)) * lessened(sim);
  if (amount <= 0) return;
  const at = knackOf(sim);
  if (at?.m.stops?.(at.k, at.kit, amount / stats.maxHp)) return;
  // (And some bite whoever's close enough to hit you.)
  if (by && stats.thorns && !by.rook && Math.hypot(by.x - p.x, by.z - p.z) < 4.5) damageUnit(sim, by, amount * stats.thorns, true, 'earth');
  // (And whoever it is, there's what they're made of and what you're wearing: see engine/affinity.ts.)
  let left = Math.max(1, amount) * borne(by?.element, stats.form);
  if (p.shield > 0) {
    const soaked = Math.min(p.shield, left);
    p.shield -= soaked;
    left -= soaked;
    if (soaked >= 1 && left <= 0) pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: soaked, kind: 'soak', element: 'frost' });
  }
  if (left <= 0) return;
  pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: left, kind: 'taken', element: '' });
  if (sim.battle) sim.battle.report.taken += Math.min(left, p.hp);
  if (p.scales) weighTaken(p.scales, Math.min(left, p.hp), stats.maxHp);
  p.hp -= left;
  p.flash = 0.25;
  const whence = from ?? by;
  p.struckBy = whence ? { x: whence.x, z: whence.z } : null;
  if (p.hp > 0) return at?.m.hurt?.(at.k, at.kit, left / stats.maxHp, by);
  const b = sim.battle;
  if (b?.exam) {
    b.report.falls++;
    examFell(b.exam, sim, stats);
    return;
  }
  if (b && at?.m.saves?.(at.k, at.kit)) return;
  // (The deer won't hear of it.)
  if (b && sim.pet && savedBy(sim.pet)) {
    p.hp = Math.round(stats.maxHp * 0.45);
    p.safe = Math.max(p.safe, 2.5);
    startAct(sim, 'pet.save', 'light', { x: p.x, y: p.y, z: p.z, pow: 0 });
    feed(b, `${PETS.dawnfawn.name} saved you!`);
    return;
  }
  p.hp = 0;
  p.down = RESPAWN;
  if (!b) return;
  b.report.falls++;
  // Not a body on the ground: you come apart into light and are drawn up into a portal that opens overhead.
  p.travel = { kind: 'up', t: 0, amount: 0, x0: p.x, z0: p.z };
  p.lit = false;
  p.slices = p.stored = 0;
  p.souls = SOULS_START;
  p.lattice = p.grudge = p.scales = p.slip = null;
  p.casting = p.bound = 0;
  sim.gate = { x: p.x, y: p.y + BEAM_GATE, z: p.z, yaw: 0, sky: true, power: 0, closing: false };
  if (b.contract.kind === 'front' && !b.sunder) {
    // An army that sees its mage go down loses heart, and more of it each time (see fallCost).
    const cost = fallCost(b.contract, b.report.falls);
    b.tickets[0] = Math.max(0, b.tickets[0] - cost);
    feed(b, b.tickets[0] > 0 ? `You fell! Your army loses heart: ${cost} reserves gone.${b.tickets[0] <= fallCost(b.contract, b.report.falls + 1) ? ' Fall again and it breaks.' : ''}` : 'You fell, and your army breaks...');
  } else {
    p.lives--;
    feed(b, p.lives > 0 ? `You fell! ${p.lives} ${p.lives === 1 ? 'life' : 'lives'} left.` : 'You fell, and the portal takes you home...');
  }
}

/** How long nothing else lands after one's been let by, and how long between one looked at slowly and the next. */
const SLIP_SAFE = 0.36;
const NEAR_AGAIN = 3.2;
/** With Slipstream going, a blow that would have landed: you're beside it. (`from`: where it came from. `by`: whose it was.) The first,
    and one of a great one's every few seconds, is seen slowly. */
function slipBy(sim: Sim, from?: { x: number; z: number }, by?: Unit) {
  const p = sim.player;
  const s = p.slip!;
  const way = nextWay(s.n);
  const yaw = from && Math.hypot(from.x - p.x, from.z - p.z) > 0.1 ? Math.atan2(from.x - p.x, from.z - p.z) : p.yaw;
  const side = sideOf(way, s.n % 2 ? 1 : -1);
  // (Off the line of it: to your left as you face it, or your right.)
  const far = p.wings?.open ? 0 : FAR[way] * 0.8;
  s.on = { way, t: 0, side, x: Math.cos(yaw) * side * far, z: -Math.sin(yaw) * side * far };
  s.n++;
  p.safe = Math.max(p.safe, SLIP_SAFE);
  startAct(sim, 'slipstream.past', 'wind', { x: p.x, y: p.y, z: p.z, yaw, pow: 0, count: s.n });
  const b = sim.battle;
  if (s.near > 0 || !b || b.result || sim.cut || sim.due || p.travel || p.y - sim.arena.heightAt(p.x, p.z) > 0.9 || b.sunder?.clash || b.king || !(s.hung === 0 || (by && lord(by)))) return;
  const def = cutDef('slipstream.near')!;
  s.near = NEAR_AGAIN;
  s.hung++;
  const who = by && by.state !== 'dead' && Math.hypot(by.x - p.x, by.z - p.z) < 14 ? by : null;
  const at = who ?? { x: p.x + Math.sin(yaw) * 5, z: p.z + Math.cos(yaw) * 5 };
  sim.cut = blankCut(sim.nextId++, {
    id: 'slipstream.near', name: def.name, spell: true, element: 'wind', color: ELEMENT_COLOR_OF.wind, core: CORE_OF.wind, dur: def.dur, swept: true,
    px: p.x, py: p.y, pz: p.z, ph: HERO_HEIGHT, yaw, ax: at.x, ay: sim.arena.heightAt(at.x, at.z), az: at.z,
    victims: who ? [caughtIn(who, 0, lord(who))] : [], count: s.hung,
  });
  s.on = null;
  p.casting = p.speed = 0;
  p.yaw = yaw;
}

/** What Slipstream does as it goes: carries you aside, and has you moving before what's coming gets there. */
function stepSlip(sim: Sim, stats: BattleStats, dt: number) {
  const p = sim.player;
  const s = p.slip!;
  s.left -= dt;
  s.near = Math.max(0, s.near - dt);
  p.bound = 0;
  if (s.on) {
    const was = Math.min(1, s.on.t / 0.2);
    s.on.t += dt;
    const k = Math.min(1, s.on.t / 0.2) - was;
    if (k > 0) moveBody(sim.arena, p, s.on.x * k, s.on.z * k, PLAYER_RADIUS);
    if (s.on.t >= SLIP) s.on = null;
  }
  if (s.left <= 0) {
    p.slip = null;
    return;
  }
  if (p.safe > 0.06 || p.down > 0) return;
  // (A missile a moment off, or somebody's blow on its way down.)
  for (const m of sim.projectiles) {
    if (m.team !== 1 || m.life <= 0 || m.inert) continue;
    const v2 = m.vx * m.vx + m.vz * m.vz || 1;
    const t = ((p.x - m.x) * m.vx + (p.z - m.z) * m.vz) / v2;
    if (t < 0 || t > 0.13 || Math.hypot(m.x + m.vx * t - p.x, m.z + m.vz * t - p.z) > 0.8 + m.radius * 0.5) continue;
    return slipBy(sim, { x: m.x - m.vx, z: m.z - m.vz }, sim.units.find((u) => u.uid === m.owner));
  }
  for (const u of sim.units) if (u.team === 1 && u.target === 'player' && u.state === 'windup' && u.timer < 0.12 && u.stun <= 0 && !u.def.ranged && Math.hypot(u.x - p.x, u.z - p.z) < u.def.range + 0.8) return slipBy(sim, u, u);
}

/** What one of the great ones' own magic hits for: `share` of all the health of somebody who's ready for them, whoever it is that's come. It's as
    strong as they are, and there's no most to it: come up short of that, or hurt already, and it's the end of you. */
const foeWorth = (by: Unit, share: number) => parOf(by.level).health * share;

/** One of their smaller spells, begun: the same script as yours, from where they are. */
function foeSpell(sim: Sim, by: Unit, el: Element, id: SpellId, x: number, z: number, wide: number, worth: number) {
  const p = sim.player;
  if (!startAct(sim, id, el, { x, y: sim.arena.heightAt(x, z), z, pow: 1, rad: wide, count: SPELLS[id].jumps })) return;
  const a = sim.acts![sim.acts!.length - 1];
  const actor = actorOf(p, by);
  Object.assign(a.c, { px: by.x, py: by.y, pz: by.z, yaw: Math.atan2(x - by.x, z - by.z), dist: Math.hypot(x - by.x, z - by.z) });
  a.foe = { by, actor, you: standIn(p, by, p.hp), stage: stageFor(sim, actor), wide, worth, took: 0 };
  if (sim.battle) feed(sim.battle, `${by.def.name} casts ${SPELLS[id].name}!`);
}

/** The world stops for one of theirs, and you're who it's thrown at. */
function beginFoeCut(sim: Sim, by: Unit, el: Element, g: Great, stats: BattleStats) {
  const def = cutDef(g.id);
  const p = sim.player;
  if (!def || sim.cut || sim.due) return;
  // (Down on your feet for it, whatever you were doing.)
  p.y = sim.arena.heightAt(p.x, p.z);
  Object.assign(p, { vx: 0, vy: 0, vz: 0, onGround: true, aired: false, dash: null, casting: 0, charge: 0, plunge: 0, hover: 0, lunge: 0, swingHit: 0, speed: 0 });
  if (p.wings) p.wings.open = false;
  p.yaw = Math.atan2(by.x - p.x, by.z - p.z);
  // (What said it was coming has said it.)
  sim.acts = sim.acts?.filter((a) => !SWUNG.test(a.id) && !a.foe && !a.id.startsWith('foecast.'));
  sim.projectiles = [];
  const actor = actorOf(p, by);
  const you = standIn(p, by, stats.maxHp);
  const yaw = Math.atan2(p.x - by.x, p.z - by.z);
  const look = { element: el, color: ELEMENT_COLOR_OF[el], core: CORE_OF[el], px: by.x, py: by.y, pz: by.z, yaw, ax: p.x, ay: p.y, az: p.z, dur: def.dur };
  const full = Math.max(1, foeWorth(by, g.worth) * inWeather(sim.weather?.id, el, g.id) * mightLeft(by) * through(by.level, stats.defense) * (1 - (stats.guard ?? 0)) * lessened(sim)) * borne(by.element, stats.form);
  const small = Math.min(1, FOE_TALL / by.def.scale);
  sim.cut = blankCut(sim.nextId++, {
    ...look, id: g.id, name: g.name, spell: true, pace: (def.speed ?? 1) * g.pace, ph: HERO_HEIGHT * by.def.scale * small, victims: [caughtIn(you, full, false)], swept: true,
    foe: { by, actor, you, stage: stageFor(sim, actor), size: small, pose: blankCut(0, { ...look, id: 'foe.you', name: '', ph: HERO_HEIGHT, victims: [] }), weave: p.slip ? weaving(g.id) : null, owed: 0, took: 0, full, floored: false },
  });
  if (sim.battle) feed(sim.battle, `${by.def.name}: ${g.name}!`);
}
/** How big one of the great ones is drawn in a scene that's framed for somebody your size, at most. */
const FOE_TALL = 1.4;

/** A frame of that. */
function stepTheirs(sim: Sim, stats: BattleStats, dt: number): SimEvent[] {
  const c = sim.cut!;
  const f = c.foe!;
  const p = sim.player;
  const kit: MoveKit = {
    // (Their own health is nothing to do with it, and nobody else is.)
    smite: () => {},
    restore: () => {},
    jolt: () => [],
    subdue: () => null,
    hurt(_, amount) {
      if (f.weave) return 0;
      amount = Math.min(amount, f.full * 1.05 - f.took);
      if (amount <= 0) return 0;
      f.took += amount;
      let left = amount;
      const soaked = Math.min(p.shield, left);
      p.shield -= soaked;
      left -= soaked;
      if (left <= 0) return amount;
      p.flash = 0.18;
      pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: left, kind: 'taken', element: '' });
      // (Never the last of you while it's still going on: that's for when it's over.)
      const take = Math.min(left, Math.max(0, p.hp - 1));
      p.hp -= take;
      f.owed += left - take;
      if (sim.battle) sim.battle.report.taken += take;
      if (p.scales) weighTaken(p.scales, take, stats.maxHp);
      return amount;
    },
    launch(u, vy, hang, kx, kz) {
      Object.assign(u, { vy: Math.min(vy, 16), hang: Math.min(hang, MAX_HANG), kvx: kx, kvz: kz, air: Math.max(u.y - sim.arena.heightAt(u.x, u.z), 0.01) });
    },
    ground: (x, z) => sim.arena.heightAt(x, z),
    crush(x, z, R) {
      for (const o of sim.arena.obstacles) if (Math.hypot(o.x - x, o.z - z) < R + o.r * 0.5) damageObstacle(sim, o, Infinity, x, z);
    },
    dig(x, z, r, tiers, way) {
      const gave = tiers === undefined ? dig(sim, x, z, r) : tiers > 0 && dig(sim, x, z, r, { deep: tiers, cap: 5.5, tiers: true, way });
      c.ay = sim.arena.heightAt(c.ax, c.az);
      c.py = sim.arena.heightAt(c.px, c.pz);
      return gave;
    },
  };
  // (What it has the caster do is theirs to do, and what it does to whoever's caught is yours.)
  const cues: Cue[] = [];
  const over = stepFoeCut(sim, c, kit, cues, sim.feel, dt);
  // (However hard it throws you, there's a wall.)
  if (sim.arena.ring) Object.assign(p, inRing(sim.arena.ring, p.x, p.z));
  for (const q of cues) {
    if (q.type !== 'anim') sim.cues.push(q);
    else if (!f.weave || q.who === 'hero') sim.cues.push({ ...q, who: q.who === 'hero' ? f.by.uid : 'hero' });
  }
  if (f.weave) c.hits = c.dealt = 0;
  p.flash = Math.max(0, p.flash - dt);
  p.speed = 0;
  p.onGround = true;
  runOn(sim, stats, dt * c.scale, new Set([f.by]));
  if (!over) return [];
  sim.cut = null;
  const { by, weave } = f;
  for (const o of [p, by]) {
    if (sim.arena.ring) Object.assign(o, inRing(sim.arena.ring, o.x, o.z));
    Object.assign(o, freeSpot(sim.arena, o.x, o.z, PLAYER_RADIUS));
    if (sim.arena.ring) Object.assign(o, inRing(sim.arena.ring, o.x, o.z));
    o.y = sim.arena.heightAt(o.x, o.z);
  }
  Object.assign(by, { state: 'recover', timer: 1.4, air: 0, vy: 0, vx: 0, vz: 0, stun: 0 });
  const h = sim.battle?.hunt;
  if (h?.who === by) Object.assign(h, { move: 'none', wait: Math.max(h.wait, 2.4), marks: [], lines: [], waves: [], grasp: null });
  if (weave) {
    if (p.slip) p.slip.left = Math.max(p.slip.left, 1.5);
    foeOpen(sim, by, 3.4);
  } else if (f.owed > 0) {
    // (There was more of it than there was of you.)
    p.safe = 0;
    p.shield = 0;
    p.hp = 1;
    p.slip = null;
    damagePlayer(sim, 1e6, stats, by, by);
  }
  p.safe = Math.max(p.safe, 1.3);
  return [];
}
/** One of the great ones, with nothing left for a moment. */
function foeOpen(sim: Sim, u: Unit, sec: number) {
  u.stun = Math.max(u.stun, sec);
  Object.assign(u, { state: 'move', timer: 0 });
  const h = sim.battle?.hunt;
  if (h?.who === u) h.open = Math.max(h.open ?? 0, sec);
  // (However sure of his feet he was.)
  if (u.rook) Object.assign(u.rook, { move: 'rest', t: 0, wait: 0.3, sure: 0, steady: sec + 3.5 });
  startAct(sim, 'hunt.open', u.element ?? 'light', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u] });
}

/** Perrin has the same spells you do, and knows more of them each time you've beaten him: the smaller ones after the first,
    a great one after the second, and time to call it twice after that. True while he's casting and nothing else. */
function rookCasts(sim: Sim, u: Unit, stats: BattleStats, dt: number): boolean {
  const m = u.rook!;
  const r = sim.battle?.rival;
  if (!r || m.role !== 'duel' || u.team !== 1 || !m.grown) {
    if (u.casts) u.casts.stage = 'none';
    return false;
  }
  const f = (u.casts ??= makeCast('storm'));
  const free = m.move === 'idle' && !m.bolts.length && !u.leap && !((u.roll ?? 0) > 0);
  const busy = stepFoeCast(sim, f, u, dt, m.grown, free, {
    spell: (id, x, z, wide, worth) => foeSpell(sim, u, f.el, id, x, z, wide, worth),
    great: (g) => beginFoeCut(sim, u, f.el, g, stats),
    act: (id, o) => void startAct(sim, id, f.el, o),
    hint: (text, sec) => void Object.assign(r, { hint: text, hintLeft: sec }),
    open: (sec) => foeOpen(sim, u, sec),
  });
  if (busy) u.y = sim.arena.heightAt(u.x, u.z);
  return busy;
}
/** Whether they're one of those that cast, and a step of it (see foecast.ts). True while they're doing that and nothing else. */
function foeCasts(sim: Sim, u: Unit, stats: BattleStats, dt: number): boolean {
  const b = sim.battle!;
  const h = b.hunt;
  const mine = h?.who === u;
  if (u.team !== 1 || u.def.kind !== 'boss' || b.result || (h ? !mine || h.over : b.contract.kind !== 'raid') || b.king || (b.sunder && !mine)) return false;
  const rank = knows(b.contract.tier, b.climb ? h?.stair : undefined);
  if (!rank) return false;
  const f = (u.casts ??= makeCast(u.element ?? h?.def.element ?? 'fire'));
  const free = !h || (h.move === 'none' && !((h.shut ?? 0) > 0) && !h.ends && (h.open ?? 0) <= 0 && !h.grasp && !h.marks.length && !h.lines.length && !h.waves.length);
  const busy = stepFoeCast(sim, f, u, dt, rank, free, {
    spell: (id, x, z, wide, worth) => foeSpell(sim, u, f.el, id, x, z, wide, worth),
    great: (g) => beginFoeCut(sim, u, f.el, g, stats),
    act: (id, o) => void startAct(sim, id, f.el, o),
    hint(text, sec) {
      if (h) Object.assign(h, { hint: text, hintLeft: sec });
      else feed(b, text);
    },
    open: (sec) => foeOpen(sim, u, sec),
  });
  if (busy && h) h.wait = Math.max(h.wait, 1);
  return busy;
}

/** Hurt everything of the other side within a radius. */
function pop(sim: Sim, n: Pop) {
  const list = (sim.pops ??= []);
  n.amount = Math.max(1, Math.round(n.amount));
  list.push(n);
  if (list.length > 40) list.splice(0, list.length - 40);
}

/** A burst of hits on one foe within this long shows as one number; burning, a number this often. */
const POP_GATHER = 0.1;
const POP_BURN = 0.6;
/** Whether to say of the next number that it was strong or weak: no oftener than this, however many a spell catches. (All
    of them show it.) */
const SAY_FIT = 1.2;
function sayFit(sim: Sim): boolean {
  const now = sim.clock ?? 0;
  if (now - (sim.fitSaid ?? -9) < SAY_FIT) return false;
  sim.fitSaid = now;
  return true;
}
/** Show the numbers whose hits have finished adding up. */
function flushPops(sim: Sim, dt: number) {
  sim.clock = (sim.clock ?? 0) + dt;
  const wait = sim.popWait;
  if (!wait?.length) return;
  sim.popWait = wait.filter((u) => {
    const dead = u.state === 'dead';
    if (!dead && sim.clock! - (u.popAt ?? 0) < (u.popTick ? POP_BURN : POP_GATHER)) return true;
    if ((u.popAmt ?? 0) >= 0.5) pop(sim, { x: u.x, y: u.y + u.def.scale * 2.25, z: u.z, amount: u.popAmt!, kind: dead ? 'kill' : 'dealt', element: u.popEl ?? '', ...(u.popFit && { fit: u.popFit, say: sayFit(sim) }) });
    u.popAmt = 0;
    u.popEl = undefined;
    u.popFit = 0;
    return false;
  });
}

/** Blasts at least this wide (a fireball, a meteor: not a bolt) throw people about; the widest, this many times as
    hard as the least. */
const BLAST_MIN = 1.5;
const TOSS_MOST = 2.5;
function burst(sim: Sim, team: Team, fromPlayer: boolean, x: number, y: number, z: number, radius: number, damage: number, element: Effect['element'], stats: BattleStats, o: { show?: boolean; toss?: number; flat?: boolean; inner?: number; by?: Unit } = {}): Unit[] {
  // (A spell's own script shows its blast: see spells.ts.)
  if (o.show !== false) effect(sim, 'burst', element, x, y, z, radius, 0.45);
  const toss = o.toss ?? (radius >= BLAST_MIN ? 1 : 0);
  const inner = o.inner ?? 0;
  const caught: Unit[] = [];
  for (const u of sim.units) {
    if (u.team === team || u.state === 'dead') continue;
    const d = Math.hypot(u.x - x, u.z - z);
    if (d >= radius + u.def.scale * 0.5 || d < inner) continue;
    if (!fromPlayer && (u.roll ?? 0) > 0) continue; // (rolling clear of it)
    damageUnit(sim, u, damage * (o.by ? mightLeft(o.by) : 1) * (o.flat ? 1 : 1 - 0.4 * Math.min(1, d / radius)), fromPlayer, element);
    if (u.screened === sim.time && (u.state as UnitState) !== 'dead' && screenUp(u.screen!, sim.time)) continue; // (none of it reached him)
    caught.push(u);
    // Your blasts have weight: whoever is caught in one is thrown off their feet, away from it (the dead, further).
    // (Not the pair the opening shot is on, nor a Warlord; a champion only staggers.)
    if (!fromPlayer || toss <= 0 || sim.cut || u.def.kind === 'boss' || duelling(sim, u)) continue;
    // (The greater the blast, the further: a fireball knocks them down, a meteor sends them over the treetops.)
    const k = toss * (1 - 0.6 * Math.min(1, d / radius)) * (u.def.kind === 'brute' ? 0.45 : 1) * Math.min(TOSS_MOST, 0.6 + radius * 0.2);
    const dead = (u.state as UnitState) === 'dead';
    const nx = d > 0.05 ? (u.x - x) / d : Math.sin(u.uid);
    const nz = d > 0.05 ? (u.z - z) / d : Math.cos(u.uid);
    u.vy = Math.max(u.vy, (dead ? 8.5 : 5.5) * k);
    u.kvx = nx * (dead ? 9 : 5) * k;
    u.kvz = nz * (dead ? 9 : 5) * k;
    if (!dead && u.state === 'windup') u.state = 'move'; // (the blow it was about to strike is knocked out of it)
  }
  if (team === 1 && Math.hypot(sim.player.x - x, sim.player.z - z) < radius) damagePlayer(sim, asHarm(sim, damage, o.by) * inWeather(sim.weather?.id, element), stats, { x, z }, o.by);
  for (const o2 of sim.arena.obstacles) {
    const d = Math.hypot(o2.x - x, o2.z - z);
    if (d < radius + o2.r && d >= inner) damageObstacle(sim, o2, damage * (1 - 0.4 * Math.min(1, d / radius)), x, z, fromPlayer, element);
  }
  if (fromPlayer && element === 'wind' && !sim.cut) for (const o2 of sim.blaze ?? []) if (Math.hypot(o2.x - x, o2.z - z) < radius + o2.r) whirl(sim, o2.x, o2.z, damage);
  return caught;
}

/** Knock a piece of cover about; enough and it breaks (falling away from the blow), and no longer blocks anything. */
export function damageObstacle(sim: Sim, o: Obstacle, amount: number, fromX: number, fromZ: number, mine = true, element?: string) {
  // (Any part of a long thing is all of it; and one blow that catches several parts of it is still one blow.)
  if (o.of || o.parts) {
    o = o.of ?? o;
    const from = fromX * 7.13 + fromZ;
    if (o.hitAt === sim.time && o.hitFrom === from) return;
    o.hitFrom = from;
  }
  if (o.broken || o.hp === undefined || (o.raised && mine)) return;
  o.hp -= amount;
  o.hitAt = sim.time;
  o.fallYaw = Math.atan2(o.x - fromX, o.z - fromZ);
  if (element === 'fire' && amount > 8 && o.burns) ignite(sim, o);
  if (o.hp > 0) return;
  o.hp = 0;
  o.broken = true;
  if (o.raised) return; // (its spell shows it go: see spells4.ts)
  const { arena } = sim;
  for (const q of o.parts ?? []) q.broken = true;
  arena.felled = (arena.felled ?? 0) + 1;
  for (const q of [o, ...(o.parts ?? [])]) (arena.gaps ??= []).push({ x: q.x, z: q.z, r: q.r });
  if (sim.battle) {
    const loud = o.kind === 'building' || o.kind === 'keep' || o.kind === 'rampart';
    if (loud || o.kind === 'fence' || o.kind === 'grave') sim.cues.push({ type: 'sound', id: loud ? 'rumble' : 'slam', x: o.x, z: o.z, reach: loud ? 80 : 30, vol: loud ? 0.9 : 0.3 });
    if (o.kind === 'keg') (sim.doom ??= []).push({ o, t: 0.14, boom: true, mine });
    else if (TOPPLES.has(o.kind)) (sim.doom ??= []).push({ o, t: FALLING, boom: false, mine });
    if (o.perch) for (const u of sim.units) if (u.perch === o) thrown(sim, u, o);
  }
  // A shattered crystal spills its mana.
  if (o.kind === 'crystal') {
    for (let i = 0; i < 3; i++) {
      const a = sim.random() * Math.PI * 2;
      const x = o.x + Math.cos(a) * 1.2;
      const z = o.z + Math.sin(a) * 1.2;
      sim.pickups.push({ id: sim.nextId++, kind: 'mana', x, y: sim.arena.heightAt(x, z), z, amount: 1, life: 25 });
    }
  }
}

/** How long something tall takes to come down (as rubble.ts shows it), and how hard it lands on whoever is there. */
const FALLING = 0.9;
const FALL_HARM: Partial<Record<Obstacle['kind'], number>> = { tree: 0.9, pillar: 1.9, keep: 3.8, cactus: 0.5 };
/** A keg's blast: how wide, and how much harm. */
const KEG_WIDE = 6.5;
const KEG_HARM = 1.9;
/** No more than this many things burning at once. */
const BLAZE_MOST = 14;

function ignite(sim: Sim, o: Obstacle) {
  const list = (sim.blaze ??= []);
  if (o.fire || o.broken || list.length >= BLAZE_MOST) return;
  o.fire = o.kind === 'building' || o.kind === 'keep' ? 24 : o.kind === 'tree' ? 8 : 6;
  list.push(o);
}

/** The tower's gone from under them. */
function thrown(sim: Sim, u: Unit, o: Obstacle) {
  u.perch = undefined;
  u.way = undefined;
  const a = o.fallYaw ?? 0;
  u.air = Math.max(0.5, u.y - sim.arena.heightAt(u.x, u.z));
  u.vy = 3.5;
  u.kvx = Math.sin(a) * 7;
  u.kvz = Math.cos(a) * 7;
}

/** The field itself, each step: what's falling lands, what's lit burns and spreads, and the siege engines let fly. */
function stepField(sim: Sim, stats: BattleStats, dt: number) {
  const b = sim.battle;
  if (!b) return;
  const { arena } = sim;
  const hard = parHere(sim).attack;
  const falling = sim.doom;
  if (falling?.length) {
    sim.doom = [];
    for (const d of falling) {
      d.t -= dt;
      if (d.t > 0) sim.doom.push(d);
      else if (d.boom) explode(sim, d, hard, stats);
      else comeDown(sim, d, hard, stats);
    }
  }
  if (sim.blaze?.length && sim.time >= (sim.blazeAt ?? 0)) {
    // (Twice a second is often enough for a fire.)
    sim.blazeAt = sim.time + 0.5;
    for (const o of sim.blaze.slice()) {
      o.fire = (o.fire ?? 0) - (raining(sim) ? 4 : 0.5);
      const built = o.kind === 'building' || o.kind === 'keep';
      if (!o.broken) damageObstacle(sim, o, (o.maxHp ?? 100) * (built ? (b.night ? 0.013 : 0.03) : 0.07), o.x + Math.sin(o.x), o.z + Math.cos(o.z), false);
      // (At Hollin, people have the sense to keep back.)
      if (!b.cause) for (const u of sim.units) if (u.state !== 'dead' && !u.perch && Math.abs(u.x - o.x) < o.r + 1.3 && Math.abs(u.z - o.z) < o.r + 1.3) damageUnit(sim, u, 0.17 * hard, false, 'fire', true);
      if (o.fire > 0 && sim.random() < 0.28) {
        const next = arena.obstacles.find((q) => q.burns && !q.broken && !q.fire && q !== o && Math.hypot(q.x - o.x, q.z - o.z) < q.r + o.r + (q.kind === 'tree' ? 3.4 : 2.2));
        if (next) ignite(sim, next);
      }
      if (o.kind === 'keg' && !o.broken) damageObstacle(sim, o, Infinity, o.x - 1, o.z, false);
    }
    sim.blaze = sim.blaze.filter((o) => {
      if ((o.fire ?? 0) > 0) return true;
      o.fire = 0;
      // (A tree that's burnt through comes down.)
      if (!o.broken && o.kind === 'tree') damageObstacle(sim, o, Infinity, o.x - Math.sin(o.rot), o.z - Math.cos(o.rot), false);
      return false;
    });
  }
  if (b.result) return;
  for (const e of sim.engines ?? []) {
    e.t -= dt;
    if (e.t > 0 || e.o.broken) continue;
    e.t = (e.gun ? 7 : 9) + sim.random() * 5;
    bombard(sim, e, hard);
  }
}

/** A keg goes up: everyone near, on either side, and whatever else is stacked there. */
function explode(sim: Sim, d: Doom, hard: number, stats: BattleStats) {
  const { o } = d;
  const y = sim.arena.heightAt(o.x, o.z);
  burst(sim, 0, d.mine, o.x, y + 1, o.z, KEG_WIDE, KEG_HARM * hard, 'fire', stats, { toss: 1.6 });
  burst(sim, 1, false, o.x, y + 1, o.z, KEG_WIDE * 0.8, KEG_HARM * 0.55 * hard, 'fire', stats, { show: false });
  dig(sim, o.x, o.z, 3.4);
  sim.cues.push({ type: 'sound', id: 'explosion', x: o.x, z: o.z, reach: 90, vol: 1 });
  sim.cues.push({ type: 'light', x: o.x, y: y + 2, z: o.z, color: '#ffb050', power: 40, reach: 22, life: 0.5 });
  sim.cues.push({ type: 'sparks', x: o.x, y: y + 1, z: o.z, count: 26, speed: 15, emit: { life: 1, size: 0.4, color: '#fff0b0', fadeTo: '#ff4a10', gravity: 12, drag: 1.2 }, ring: false });
}

/** Something tall comes down across whatever's beside it: harm to whoever is under it, and a blow to anything that
    stands in the way (so one column can take the next with it, and that the next). */
function comeDown(sim: Sim, d: Doom, hard: number, stats: BattleStats) {
  const { o } = d;
  if (o.blown) return; // (blown to pieces before it got there)
  const a = o.fallYaw ?? 0;
  const dx = Math.sin(a);
  const dz = Math.cos(a);
  const long = o.h * 0.92;
  const wide = o.kind === 'tree' ? 0.9 * o.s : o.r;
  const under = (x: number, z: number, r: number) => {
    const along = (x - o.x) * dx + (z - o.z) * dz;
    return along > 0.4 && along < long + r && Math.abs((x - o.x) * dz - (z - o.z) * dx) < wide + r;
  };
  const harm = (FALL_HARM[o.kind] ?? 0.7) * hard;
  for (const u of sim.units) {
    if (u.state === 'dead' || u.air > 1.5 || u.perch || duelling(sim, u) || !under(u.x, u.z, 0.45 * u.def.scale)) continue;
    damageUnit(sim, u, harm, d.mine, 'arcane');
    if (floors(u) && (u.state as UnitState) !== 'dead') u.down = Math.max(u.down, DOWN_TIME);
  }
  const p = sim.player;
  if (present(p) && p.onGround && under(p.x, p.z, PLAYER_RADIUS)) damagePlayer(sim, parHere(sim).health * (o.kind === 'keep' ? 0.2 : o.kind === 'pillar' ? 0.1 : 0.06), stats);
  const blow = o.kind === 'keep' ? 700 : o.kind === 'pillar' ? 250 : 45;
  for (const q of sim.arena.obstacles) if (q !== o && !q.broken && q.hp !== undefined && under(q.x, q.z, q.r)) damageObstacle(sim, q, blow, q.x - dx, q.z - dz, d.mine);
  if (o.kind === 'keep') dig(sim, o.x + dx * long * 0.75, o.z + dz * long * 0.75, 3.2);
  sim.cues.push({ type: 'sound', id: o.kind === 'keep' ? 'boom' : 'slam', x: o.x, z: o.z, reach: o.kind === 'keep' ? 90 : 36, vol: o.kind === 'keep' ? 1 : 0.4 });
}

/** Up on the towers: an archer or two of whichever side holds each, from those already on the field. And the engines. */
function garrison(sim: Sim) {
  const sideOf = (o: Obstacle): Team => (o.side as Team | undefined) ?? (o.z > 0 ? 0 : 1);
  sim.nav = new Nav(sim.arena);
  if (sim.battle?.contract.kind !== 'front') return;
  sim.engines = sim.arena.obstacles.filter((o) => o.model === 'catapult' || o.model === 'cannon').map((o, i) => ({ o, team: (o.z > 0 ? 0 : 1) as Team, gun: o.model === 'cannon', t: 4 + ((i * 2.7) % 9) }));
  const posts: [number, number] = [0, 0];
  for (const o of sim.arena.obstacles) {
    if (!o.perch) continue;
    const team = sideOf(o);
    if (posts[team] >= 6) continue;
    let best: Unit | null = null;
    let bd = Infinity;
    for (const u of sim.units) {
      const d = Math.hypot(u.x - o.x, u.z - o.z);
      if (u.team === team && u.def.kind === 'archer' && !u.perch && d < bd) (bd = d), (best = u);
    }
    if (!best) continue;
    posts[team]++;
    Object.assign(best, { x: o.x, z: o.z, y: sim.arena.heightAt(o.x, o.z) + o.perch, perch: o });
  }
}

/** A siege engine looks for the thickest knot of foes it can reach (or, now and then, the wall they're behind). */
function bombard(sim: Sim, e: Engine, hard: number) {
  const { o } = e;
  const foe = (1 - e.team) as Team;
  // (With foes among them, its crew have other things to think about.)
  if (sim.units.some((u) => u.team === foe && u.state !== 'dead' && Math.hypot(u.x - o.x, u.z - o.z) < 7)) return;
  if (foe === 1 ? false : present(sim.player) && Math.hypot(sim.player.x - o.x, sim.player.z - o.z) < 7) return;
  let at: { x: number; z: number } | null = null;
  if (!e.gun && sim.random() < 0.35) {
    let bd = 60;
    for (const q of sim.arena.obstacles) {
      if (q.kind !== 'rampart' || q.of || q.broken || q.side !== foe) continue;
      const d = Math.hypot(q.x - o.x, q.z - o.z);
      if (d < bd) (bd = d), (at = q);
    }
  }
  if (!at) {
    let most = 2;
    for (let i = 0; i < 12; i++) {
      const u = sim.units[Math.floor(sim.random() * sim.units.length)];
      if (!u || u.team !== foe || u.state === 'dead') continue;
      const d = Math.hypot(u.x - o.x, u.z - o.z);
      if (d < 14 || d > 66) continue;
      let n = 0;
      let own = 0;
      for (const q of sim.units) if (q.state !== 'dead' && Math.abs(q.x - u.x) < 6 && Math.abs(q.z - u.z) < 6) q.team === foe ? n++ : own++;
      if (n - own * 1.5 > most) (most = n - own * 1.5), (at = u);
    }
  }
  if (!at) return;
  const x = at.x + (sim.random() - 0.5) * 5;
  const z = at.z + (sim.random() - 0.5) * 5;
  const y0 = sim.arena.heightAt(o.x, o.z) + 2.6;
  const d = Math.hypot(x - o.x, z - o.z);
  const T = e.gun ? 0.5 + d / 60 : 1.5 + d / 40;
  const g = e.gun ? 10 : 15;
  sim.projectiles.push({ id: sim.nextId++, team: e.team, fromPlayer: false, x: o.x, y: y0, z: o.z, vx: (x - o.x) / T, vy: (sim.arena.heightAt(x, z) - y0) / T + (g * T) / 2, vz: (z - o.z) / T, damage: (e.gun ? 0.55 : 0.75) * hard, radius: e.gun ? 2.6 : 3.6, element: 'arrow', size: e.gun ? 0.3 : 0.6, life: T + 2, fall: g, wreck: e.gun ? 130 : 240, owner: 0 });
  sim.cues.push({ type: 'sound', id: e.gun ? 'explosion' : 'swing_heavy', x: o.x, z: o.z, reach: e.gun ? 60 : 30, vol: e.gun ? 0.5 : 0.5 });
  if (e.gun) sim.cues.push({ type: 'sparks', x: o.x + Math.sin(o.rot) * 1.6, y: y0 - 0.8, z: o.z + Math.cos(o.rot) * 1.6, count: 12, speed: 5, emit: { life: 1.2, size: 1.1, grow: 2, color: '#e8e2d8', alpha: 0.6, gravity: -0.5, drag: 2, glow: false }, ring: false });
}

/** The training yard's ground lies as it's left for this long after the last crater, then fills in over this long. */
const YARD_REST = 5;
const YARD_MEND = 1.6;
function mendYard(sim: Sim) {
  const y = sim.arena.yard ?? (sim.battle?.climb && { x: 0, z: 0, r: STAIR_R + 3 });
  const grid = sim.arena.grid;
  if (!y || !grid?.h0 || sim.mendAt === undefined || sim.time < sim.mendAt) return;
  // (A bit at a time, ten times a second.)
  if (sim.time - sim.mendAt > YARD_MEND) sim.mendAt = undefined;
  else if (sim.time < (sim.mendNext ?? 0)) return;
  sim.mendNext = sim.time + 0.1;
  const wide = grid.cols + 1;
  for (let j = Math.max(0, Math.floor((y.z - y.r * 1.3 - grid.z0) / grid.cell)); j <= Math.min(grid.rows, (y.z + y.r * 1.3 - grid.z0) / grid.cell); j++)
    for (let i = Math.max(0, Math.floor((y.x - y.r * 1.3 - grid.x0) / grid.cell)); i <= Math.min(grid.cols, (y.x + y.r * 1.3 - grid.x0) / grid.cell); i++) {
      const n = j * wide + i;
      grid.h[n] = sim.mendAt === undefined ? grid.h0[n] : grid.h[n] + (grid.h0[n] - grid.h[n]) * 0.24;
    }
  (sim.arena.dug ??= []).push({ x: y.x, z: y.z, r: y.r, mend: true });
}

/** Blows this wide and wider break the ground itself. */
const DIG_MIN = 3;
/** A great blow leaves a crater (see `crater` in arena.ts): the ground is dug out, cover standing in the bowl goes to
    pieces whatever it had left, and whoever and whatever lay there finds the new floor. Not in the camps, nor under
    what can't be broken. `cut`: a stretch of a cut along the ground, shallow (see `crater`). The scene is told through
    `arena.dug`. Says whether the ground gave. */
export function dig(sim: Sim, x: number, z: number, r: number, cut?: { deep: number; cap: number; tiers?: boolean; way?: number }): boolean {
  const arena = sim.arena;
  if (!arena.grid || r < DIG_MIN) return false;
  if (arena.kind === 'hub') {
    // Magacia's own ground never gives, but for the training yard's: that does, and mends itself (see `mendYard`).
    const y = arena.yard;
    if (!y) return false;
    if (!cut?.tiers) r = Math.min(r, (y.r - Math.hypot(x - y.x, z - y.z)) / 1.2);
    if (r < DIG_MIN) return false;
    sim.mendAt = sim.time + YARD_REST;
  }
  if (crater(arena, x, z, r, keptGround(arena), cut) < (cut ? 0.05 : 0.2)) return false;
  // (A cut along the ground leaves what it fells lying, instead of blowing it to pieces.)
  if (!cut || cut.tiers) for (const o of arena.obstacles) {
    if (o.maxHp === undefined || Math.hypot(o.x - x, o.z - z) > r * 0.95 + o.r * 0.5) continue;
    if (!o.broken) damageObstacle(sim, o, Infinity, x, z);
    o.blown = true;
  }
  const reach = r * 1.5 + 2;
  for (const u of sim.units) if (u.air === 0 && u.vy <= 0 && Math.hypot(u.x - x, u.z - z) < reach) u.y = arena.heightAt(u.x, u.z);
  for (const q of sim.pickups) if (Math.hypot(q.x - x, q.z - z) < reach) q.y = arena.heightAt(q.x, q.z);
  const dug = (arena.dug ??= []);
  dug.push(cut?.tiers ? { x, z, r, tiers: true, way: cut.way } : cut ? { x, z, r, cut: true } : { x, z, r });
  if (dug.length > 24) dug.shift();
  return true;
}

/** The foe you're locked on to, while it's standing and within reach of your spells. */
export function lockedUnit(sim: Sim): Unit | null {
  if (sim.lock === null) return null;
  const u = sim.units.find((o) => o.uid === sim.lock);
  if (!u || u.state === 'dead' || u.team !== 1 || Math.hypot(u.x - sim.player.x, u.z - sim.player.z) > LOCK_RANGE) return null;
  return u;
}

/** Whoever it's you against, if there's anybody: their name and health are up all the while (see plate.ts). */
export function duelFoe(sim: Sim): Unit | null {
  const b = sim.battle;
  if (!b || b.result) return null;
  const hunted = b.hunt?.who && !b.hunt.over ? b.hunt.who : null;
  const r = b.rival;
  const rook = r && r.call.side === 'foe' && (r.stage === 'here' || r.stage === 'arrive') ? r.rook : null;
  const u = b.exam ? (stageOf(b.exam).id === 'duel' ? b.exam.rook : null) : b.night && hunted ? hunted : r ? (b.king ? (kingFights(b.king) ? b.king.who : rook) : b.siege?.stage === 'duel' ? b.siege.boss : (b.sunder || b.stalk) && hunted ? hunted : rook) : hunted;
  return u && u.state !== 'dead' ? u : null;
}

/** Lock on to a foe (or let go, with null). Only the other side can be locked on to. */
export function setLock(sim: Sim, uid: number | null) {
  const u = uid === null ? undefined : sim.units.find((o) => o.uid === uid);
  sim.lock = u && u.team === 1 && u.state !== 'dead' ? u.uid : null;
}

/** What being the one it's on already is worth (radians; and as a share of how near they are): with two of them side by side
    it isn't to go to and fro. */
const AIM_KEEP = 0.07;
const NEAR_KEEP = 0.75;
/** The foe the camera is pointed at, if any: closest to the centre of view wins, nearer breaking ties. */
export function aimTarget(sim: Sim, camYaw: number, cone = AIM_CONE): Unit | null {
  const locked = lockedUnit(sim);
  if (locked) return locked;
  const p = sim.player;
  const fx = -Math.sin(camYaw);
  const fz = -Math.cos(camYaw);
  let best: Unit | null = null;
  let bestScore = Infinity;
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead') continue;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > AIM_RANGE || d < 0.01) continue;
    const angle = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / d)));
    // Wide things and close things are easier to aim at.
    const slack = cone + Math.atan2(u.def.scale * 0.6, d);
    if (angle > slack) continue;
    const score = angle + d * 0.004 - (u.uid === sim.aimed ? AIM_KEEP : 0);
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  }
  if (best || cone !== AIM_CONE) return best;
  // Nobody in the middle of the view: whoever's closest and roughly ahead will do, so a foe on top of you is never
  // ignored for want of careful aim.
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead') continue;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > NEAR_AIM_RANGE || d < 0.01 || (dx * fx + dz * fz) / d < NEAR_AIM_COS) continue;
    const score = d * (u.uid === sim.aimed ? NEAR_KEEP : 1);
    if (score < bestScore) {
      bestScore = score;
      best = u;
    }
  }
  return best;
}

function shoot(sim: Sim, team: Team, fromPlayer: boolean, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, speed: number, damage: number, radius: number, element: Projectile['element'], size: number): Projectile {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const m: Projectile = { id: sim.nextId++, team, fromPlayer, x: from.x, y: from.y, z: from.z, vx: (dx / d) * speed, vy: (dy / d) * speed, vz: (dz / d) * speed, damage, radius, element, size, life: Math.min(4, 70 / speed + 0.3) };
  sim.projectiles.push(m);
  return m;
}

/** Where a player's missile leaves from, and where it's headed. */
function aimPoints(sim: Sim, camYaw: number, target: Unit | null, speed: number) {
  const p = sim.player;
  // Missiles leave from the hand on the side you're throwing to (where the camera looks, or the target if there is one).
  const tl = target ? Math.hypot(target.x - p.x, target.z - p.z) || 1 : 0;
  const ox = target ? (target.x - p.x) / tl : -Math.sin(camYaw);
  const oz = target ? (target.z - p.z) / tl : -Math.cos(camYaw);
  const from = { x: p.x + ox * 0.6, y: p.y + 1.5, z: p.z + oz * 0.6 };
  if (!target) return { from, to: { x: p.x - Math.sin(camYaw) * 40, y: p.y + 1.2, z: p.z - Math.cos(camYaw) * 40 } };
  // Aim where the target will be when the missile gets there.
  const lead = Math.hypot(target.x - p.x, target.z - p.z) / speed;
  const x = target.x + target.vx * lead;
  const z = target.z + target.vz * lead;
  return { from, to: { x, y: sim.arena.heightAt(x, z) + target.def.scale * 0.9, z } };
}

/** Somewhere there's room to fly. */
const skyOver = ({ arena }: Sim) => !arena.school && !arena.tower && !arena.lodge && !arena.cellar && !arena.cells;

/** Spells that do something for you, whoever's about. */
const FOR_YOU = new Set<SpellDef['kind']>(['heal', 'ward', 'raise', 'gather', 'wings', 'shade', 'slip']);
/** The world isn't stopped for a move that nobody'd feel: it's not begun, it says so, and it costs nothing. (Anywhere but in a
    fight they're only being looked at, and go ahead.) */
function wasted(sim: Sim, id: string, def: CutDef, camYaw: number): boolean {
  const p = sim.player;
  if (!sim.battle || sim.battle.result) return false;
  const [bx, bz] = def.around ? [p.x, p.z] : [p.x - Math.sin(camYaw) * 8, p.z - Math.cos(camYaw) * 8];
  const wide = def.duel ? 0 : (def.blast ?? def.area * 1.5);
  const near = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && (Math.hypot(u.x - p.x, u.z - p.z) <= def.reach || Math.hypot(u.x - bx, u.z - bz) <= wide + 0.45 * u.def.scale));
  // (And a king doesn't faint.)
  if (near.some((u) => !beyond(sim, u) && !(id === 'subjugate' && u.rook?.king))) return false;
  const proof = near.sort((a, b) => Number(!!b.rook) - Number(!!a.rook))[0];
  if (proof) {
    word(sim, proof, 'NULLIFIED!', 'arcane');
    const yaw = Math.atan2(p.x - proof.x, p.z - proof.z);
    startAct(sim, 'lattice.foehit', 'arcane', { x: proof.x + Math.sin(yaw) * 1.1, y: proof.y + 1.15 * proof.def.scale, z: proof.z + Math.cos(yaw) * 1.1, yaw, pow: 0 });
  } else if (sim.said?.w !== 'TOO FAR!' || sim.time - sim.said.at > 0.5) {
    sim.said = { w: 'TOO FAR!', at: sim.time };
    pop(sim, { x: p.x, y: p.y + 3, z: p.z, amount: 1, kind: 'word', element: 'arcane', word: 'TOO FAR!' });
  }
  return true;
}

function castSpell(sim: Sim, spell: SpellDef, camYaw: number, stats: BattleStats, blade: string): boolean {
  // Every spell is a script (spells.ts): this only says where it's aimed, at whom, and what it's worth.
  const p = sim.player;
  const at0 = knackOf(sim);
  const pow = stats.power * spell.potency * steep(p, spell.element) * (at0?.m.spell?.(at0.k, at0.kit) ?? 1);
  // The great spells are cutaways of their own (spellcuts.ts): the world stops for them as for a special move.
  const show = cutDef(spell.id);
  if (show) {
    if (sim.cut || !present(p) || (!FOR_YOU.has(spell.kind) && wasted(sim, spell.id, show, camYaw))) return false;
    beginCut(sim, spell.id, show, spell.element, ELEMENT_COLOR_OF[spell.element], pow, camYaw, true, blade);
    if (sim.battle) feed(sim.battle, `${show.name}!`);
    return true;
  }
  const target = aimTarget(sim, camYaw);
  const reach = spell.sky ? 20 : 14;
  const ax = p.x - Math.sin(camYaw) * reach;
  const az = p.z - Math.cos(camYaw) * reach;
  let at = target ? { x: target.x, y: target.y, z: target.z } : { x: ax, y: sim.arena.heightAt(ax, az), z: az };
  let targets: Unit[] = target ? [target] : [];
  const yaw = target ? Math.atan2(target.x - p.x, target.z - p.z) : Math.atan2(-Math.sin(camYaw), -Math.cos(camYaw));
  const living = (u: Unit) => u.team === 1 && u.state !== 'dead';
  if (spell.kind === 'nova' || spell.kind === 'heal' || spell.kind === 'ward' || spell.kind === 'raise' || spell.kind === 'gather' || spell.kind === 'wings' || spell.kind === 'shade' || spell.kind === 'slip') at = { x: p.x, y: p.y, z: p.z };
  else if (spell.kind === 'chain') {
    // Lightning needs something to strike (a wider look around than a missile gets), then leaps to whoever is nearest
    // the one it last struck.
    const first = target ?? aimTarget(sim, camYaw, 0.9);
    if (!first || Math.hypot(first.x - p.x, first.z - p.z) > 34) return false;
    targets = [first];
    for (let i = 0; i < spell.jumps; i++) {
      const last = targets[targets.length - 1];
      let next: Unit | null = null;
      let nd = spell.radius;
      for (const u of sim.units) {
        if (!living(u) || targets.includes(u)) continue;
        const d = Math.hypot(u.x - last.x, u.z - last.z);
        if (d < nd) {
          nd = d;
          next = u;
        }
      }
      if (!next) break;
      targets.push(next);
    }
    at = { x: first.x, y: first.y, z: first.z };
  } else if (spell.kind === 'volley' && target) {
    // Its missiles each seek their own: the one aimed at, and those nearest it.
    const near = sim.units.filter((u) => living(u) && u !== target && Math.hypot(u.x - target.x, u.z - target.z) < 12).sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z));
    targets = [target, ...near.slice(0, 3)];
  }
  const had = p.hp;
  if (spell.blood) p.hp = Math.max(Math.min(p.hp, 1), p.hp - stats.maxHp * spell.blood);
  // (Nobody's mind is on you any more.)
  if (spell.id === 'locustswarm' || spell.kind === 'shade') sim.menace = 0;
  if (spell.kind === 'shade') {
    Object.assign(p, { shade: { t: 0, held: true }, steeped: null, rising: 0, wings: null, winged: 0, charge: 0, plunge: 0, hover: 0, lunge: 0, swingHit: 0, dash: null, lit: false });
    return startAct(sim, spell.id, spell.element, { ...at, yaw, pow: 0 });
  }
  if (spell.id === 'scalesoftruth') {
    const s = (p.scales = setScales(p.x, p.z, camYaw));
    s.y = sim.arena.heightAt(s.x, s.z);
    // (The world stops to see it come; not for those already locked blade to blade.)
    const def = cutDef('scales.rise');
    if (!def || sim.battle?.sunder?.clash || sim.battle?.king?.clash) return true;
    s.come = true;
    beginCut(sim, 'scales.rise', def, 'light', ELEMENT_COLOR_OF.light, 0, camYaw, true, blade);
    return true;
  }
  if (spell.kind === 'slip') {
    p.slip = { left: spell.slips!, on: null, n: 0, near: 0, hung: 0 };
    p.bound = 0;
  }
  if (spell.id === 'parasite') {
    // (One at a time, and not to somebody who's got it: whoever's next to him, then.)
    const far = 34;
    const can = (u: Unit) => hostable(sim, u) && !u.parasite;
    const first = target ?? aimTarget(sim, camYaw, 0.9);
    const mark = !first || can(first) ? first : (sim.units.filter((u) => can(u) && Math.hypot(u.x - first.x, u.z - first.z) < 9).sort((a, b) => Math.hypot(a.x - first.x, a.z - first.z) - Math.hypot(b.x - first.x, b.z - first.z))[0] ?? null);
    if (!mark || Math.hypot(mark.x - p.x, mark.z - p.z) > far) {
      if (first?.parasite) pop(sim, { x: first.x, y: first.y + 2.4 * first.def.scale, z: first.z, amount: 1, kind: 'word', element: 'arcane', word: 'HE’S GOT IT ALREADY' });
      return false;
    }
    // (What you've brought up out of your shadow makes it likelier.)
    return startAct(sim, spell.id, spell.element, { x: mark.x, y: mark.y, z: mark.z, pow: oddsOf(stats.level) * steep(p, 'shadow'), targets: [mark] });
  }
  if (spell.id === 'grudgestar') p.grudge = raiseGrudge(sim.time, pow, p.x, p.y, p.z, p.yaw + Math.PI / 2);
  if (spell.id === 'blooddraw') {
    // (Playtesting, you're shown each in turn, the rarest first.)
    const kind = sim.lots === undefined ? rollBlood(sim.random) : BLOODS[BLOODS.length - 1 - (sim.lots++ % BLOODS.length)];
    const cut = BLOOD_CUT[kind];
    const def = cut && cutDef(cut);
    if (!def) return startAct(sim, spell.id, spell.element, { ...at, yaw, pow, count: BLOODS.indexOf(kind), targets, color: RED, core: '#ffd0d4' });
    // (The rare ones are worth stopping for.)
    if (wasted(sim, cut, def, camYaw)) {
      p.hp = had;
      if (sim.lots) sim.lots--;
      return false;
    }
    beginCut(sim, cut, def, spell.element, RED, pow * def.worth, camYaw, true, blade);
    if (sim.battle) feed(sim.battle, `${BLOOD[kind].name}!`);
    return true;
  }
  return startAct(sim, spell.id, spell.element, { ...at, yaw, pow, rad: spell.radius, count: spell.jumps, targets });
}

/** Begin a spell's script (see cutaway.ts: Act). Its heart is where it's aimed, or where its missile landed. */
export function startAct(sim: Sim, id: string, element: Element, o: { x: number; y: number; z: number; yaw?: number; pow: number; rad?: number; count?: number; targets?: Unit[]; color?: string; core?: string }): boolean {
  const def = actDef(id);
  if (!def) return false;
  const p = sim.player;
  const dist = Math.hypot(o.x - p.x, o.z - p.z);
  const c: Cut = {
    id,
    name: id,
    element,
    color: o.color ?? ELEMENT_COLOR_OF[element],
    core: o.core ?? CORE_OF[element],
    key: sim.nextId++,
    t: 0,
    prev: 0,
    dur: def.dur,
    scale: 1,
    px: p.x,
    py: p.y,
    pz: p.z,
    ph: HERO_HEIGHT,
    yaw: o.yaw ?? (dist > 0.05 ? Math.atan2(o.x - p.x, o.z - p.z) : p.yaw),
    ax: o.x,
    ay: o.y,
    az: o.z,
    dist,
    victims: (o.targets ?? []).map((u) => ({ u, full: o.pow, dealt: 0, hx: u.x, hy: u.y, hz: u.z, big: u.def.kind === 'boss', held: false, x: u.x, y: u.y, z: u.z, spin: 0, flat: false, scale: 1, iced: false })),
    shot: emptyShot(),
    props: emptyProps(),
    lift: 0,
    tilt: 0,
    star: -1,
    alone: false,
    roll: 0,
    hidden: false,
    bare: false,
    blaze: 0,
    dark: 0,
    tint: '#07050f',
    drained: 0,
    hits: 0,
    dealt: 0,
    total: false,
    mem: [],
    pow: o.pow,
    rad: o.rad ?? 0,
    count: o.count ?? 0,
  };
  (sim.acts ??= []).push({ id, c });
  return true;
}

/** The scripts whose blows are heavy enough to break ice: any weapon's heavy blow or one out of the air, and whatever the
    hammer and the gauntlets do. */
const HEAVY_ACT = /^(heavy|air)\.|\.(hammer|gauntlets|axe|flail)$|^(hammer|gauntlets)/;

/** Everything a weapon throws out ahead of it as it's swung: each lasts no longer than the swing. */
const SWUNG = /^(arm|heavy|air|dash|blade\d|shade|charge|echo)(\.|$)/;

/** What stands on the field has changed: work out afresh what's near where. */
function regrid(arena: Arena) {
  coverGrids.delete(arena.obstacles);
  lastCover = lastCoverOf = null;
}

/** A frame of one that's theirs: its script has them for its caster, and you for all it can hit; and it never hits you outside its ring. */
function theirAct(sim: Sim, yours: ActKit, a: Act, stats: BattleStats, dt: number) {
  const f = a.foe!;
  const { by, actor, you } = f;
  const p = sim.player;
  Object.assign(actor, { x: by.x, y: by.y, z: by.z, yaw: by.yaw });
  Object.assign(you, { x: p.x, y: p.y, z: p.z, hp: p.hp });
  const x = a.c.ax;
  const z = a.c.az;
  const within = (x: number, z: number, r: number) => seen(p) && Math.hypot(p.x - x, p.z - z) <= r + 0.2 && p.y - sim.arena.heightAt(p.x, p.z) < 3;
  const inIt = () => within(x, z, f.wide);
  const land = (part: number) => {
    const share = Math.min(part, 1 - f.took);
    if (share < 0.004 || p.safe > 0 || !inIt()) return;
    if (!p.slip) f.took += share;
    damagePlayer(sim, foeWorth(by, f.worth) * inWeather(sim.weather?.id, a.c.element, a.id) * share, stats, { x: by.x, z: by.z }, by);
  };
  const held = (sec: number) => {
    if (inIt() && p.safe <= 0 && !p.slip && !p.travel) p.bound = Math.max(p.bound ?? 0, Math.min(sec, 0.9));
  };
  const kit: ActKit = {
    ...yours,
    hurt: (_, part) => (land(part), part),
    blast(bx, _y, bz, r, part) {
      // (Yours who are standing in it, too.)
      for (const u of sim.units.slice()) if (u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - bx, u.z - bz) < Math.min(r, f.wide)) damageUnit(sim, u, by.damage * mightLeft(by) * 2 * part, false, a.c.element);
      if (!within(bx, bz, r) || !inIt()) return [];
      land(part);
      return [you];
    },
    foes: (bx, bz, r) => (within(bx, bz, r) && inIt() ? [you] : []),
    freeze: (_, sec) => held(sec),
    stun: (_, sec) => held(sec * 0.6),
    pull(_, tx, tz, by) {
      const d = Math.hypot(tx - p.x, tz - p.z);
      if (d > 0.6 && inIt() && p.safe <= 0 && !p.slip) moveBody(sim.arena, p, ((tx - p.x) / d) * by * 0.35, ((tz - p.z) / d) * by * 0.35, PLAYER_RADIUS);
    },
    mire: () => 0,
    launch: () => {},
    shove: () => {},
    shoot: () => {},
    leap: () => {},
    sweep: () => [],
  };
  const cues: Cue[] = [];
  runAct(f.stage, kit, cues, sim.feel, a, actDef(a.id)!, dt);
  for (const q of cues) sim.cues.push(q.type === 'anim' && q.who === 'hero' ? { ...q, who: by.uid } : q);
}

/** A frame of every spell under way. */
function stepActs(sim: Sim, stats: BattleStats, dt: number) {
  const acts = sim.acts;
  if (!acts?.length) return;
  const p = sim.player;
  let el: Element = 'arcane';
  // (Which blow it is that's playing, if it's one that climbs: once each.)
  let counts: string | null = null;
  // (Nor one whose plate has just stopped the blow.)
  const movable = (u: Unit) => u.def.kind !== 'boss' && !duelling(sim, u) && !(u.screen && u.screened === sim.time && screenUp(u.screen, sim.time));
  const kit: ActKit = {
    hurt(u, amount) {
      if (u.state === 'dead') return 0;
      damageUnit(sim, u, amount, true, el);
      return amount;
    },
    launch(u, vy, hang, kx, kz) {
      if (!movable(u)) return;
      u.vy = vy;
      u.hang = Math.min(hang, MAX_HANG);
      u.kvx = kx;
      u.kvz = kz;
      u.air = Math.max(u.y - sim.arena.heightAt(u.x, u.z), 0.01);
    },
    ground: (x, z) => sim.arena.heightAt(x, z),
    crush(x, z, R) {
      for (const o of sim.arena.obstacles) if (Math.hypot(o.x - x, o.z - z) < R + o.r * 0.5) damageObstacle(sim, o, Infinity, x, z);
    },
    dig: (x, z, r) => dig(sim, x, z, r),
    blast: (x, y, z, r, damage, toss = 0, flat = false, inner = 0) => burst(sim, 0, true, x, y, z, r, damage, el, stats, { show: false, toss, flat, inner }),
    shoot(from, to, speed, damage, radius, size, o = {}) {
      const m = shoot(sim, 0, true, from, to, speed, damage, radius, el, size);
      m.spell = o.spell;
      m.inert = o.inert;
      m.heavy = heavy;
      if (o.seek) m.seek = o.seek.uid;
      if (o.pierce) m.pierce = [];
      if (o.life) m.life = o.life;
    },
    foes: (x, z, r) =>
      sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - x, u.z - z) < r + u.def.scale * 0.5)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)),
    freeze(u, sec) {
      if (u.state === 'dead') return;
      u.slow = Math.max(u.slow, sec + 2);
      if (!movable(u)) return;
      u.frozen = Math.max(u.frozen ?? 0, sec);
      u.stun = Math.max(u.stun, sec);
      if (u.state === 'windup') u.state = 'move';
    },
    stun(u, sec) {
      if (u.state === 'dead' || !movable(u)) return;
      u.stun = Math.max(u.stun, sec);
      if (u.state === 'windup') u.state = 'move';
    },
    pester(u, sec) {
      // (A king they don't trouble.)
      if (u.state === 'dead' || u.rook?.king || u.look === 'husk' || duelling(sim, u)) return false;
      const great = u.def.kind === 'boss' || !!u.rook;
      u.pester = Math.max(u.pester ?? 0, great ? Math.min(sec, SWARM_GREAT) : sec);
      return true;
    },
    infect(u, odds) {
      if (!hostable(sim, u) || u.parasite) return false;
      const took = sim.random() < odds;
      if (took) infect((sim.feast ??= newFeast(sim.battle?.climb?.at)), u);
      pop(sim, { x: u.x, y: u.y + 2.4 * u.def.scale, z: u.z, amount: 1, kind: 'word', element: took ? 'shadow' : 'arcane', word: took ? 'INFECTED' : 'DIDN’T TAKE' });
      return took;
    },
    weather(id) {
      // (Not indoors.)
      const { arena } = sim;
      if (arena.school || arena.tower || arena.cellar || arena.cells || arena.lodge) return;
      sim.weather = calls(id, p.x, p.z);
      // (Any snow that was lying goes, if it isn't to be snow.)
      if (id !== 'snowstorm' && sim.snow) sim.snow.age = Math.max(sim.snow.age, SNOW_LIES + MELTS * 0.7);
    },
    mire(u, by, most, great) {
      if (u.state === 'dead') return 0;
      if (by < 0) return (u.mired = u.sunk = 0);
      if (u.perch || u.air > 0 || u.kept) return 0;
      const s = u.def.scale;
      const big = !movable(u) || u.def.kind === 'brute' || !!u.rook;
      u.sunk = Math.min((big ? great : most) * s, (u.sunk ?? 0) + by * s);
      u.mired = 0.25;
      u.slow = Math.max(u.slow, 0.3);
      return u.sunk / s;
    },
    pull(u, x, z, by) {
      if (u.state === 'dead' || !movable(u)) return;
      const dx = x - u.x;
      const dz = z - u.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.6) return;
      const k = Math.min(by, d - 0.5) * (u.def.kind === 'brute' ? 0.4 : 1);
      moveBody(sim.arena, u, (dx / d) * k, (dz / d) * k, 0.45 * u.def.scale);
    },
    sweep(x, z, yaw, reach, arc, damage) {
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      const inArc = (ux: number, uz: number, r: number) => {
        const dx = ux - x;
        const dz = uz - z;
        const d = Math.hypot(dx, dz);
        if (d > reach + r) return false;
        return d < r + 0.6 || Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (d || 1)))) <= arc;
      };
      const caught: Unit[] = [];
      for (const u of sim.units) {
        if (u.team !== 1 || u.state === 'dead' || !inArc(u.x, u.z, u.def.scale * 0.5)) continue;
        damageUnit(sim, u, damage, true, el);
        caught.push(u);
      }
      for (const o of sim.arena.obstacles) if (!o.broken && inArc(o.x, o.z, o.r)) damageObstacle(sim, o, damage * 1.5, x, z);
      return caught;
    },
    shove(u, x, z, by) {
      if (u.state === 'dead' || !movable(u)) return;
      const d = Math.hypot(u.x - x, u.z - z) || 1;
      const k = by * (u.def.kind === 'brute' ? 0.4 : 1);
      moveBody(sim.arena, u, ((u.x - x) / d) * k, ((u.z - z) / d) * k, 0.45 * u.def.scale);
    },
    mend(amount, r) {
      p.hp = Math.min(stats.maxHp, p.hp + amount);
      const healed = sim.units.filter((u) => u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < r);
      for (const u of healed) u.hp = Math.min(u.maxHp, u.hp + amount);
      return healed;
    },
    gather(d) {
      const g = startGather(d);
      (p.gathers ??= []).push(g);
      return g;
    },
    wings(sec) {
      if (!skyOver(sim)) return;
      p.winged = sec;
      p.settling = p.onGround = false;
      p.plunge = 0;
      p.wings = { ...makeWings(), open: true, beats: 1, rush: 0.4 };
      p.vy = WIND_LIFT;
    },
    ward(amount) {
      p.shield = amount;
      p.shieldTime = WARD_TIME;
    },
    lattice(worth) {
      p.lattice = raiseLattice(sim.time, worth);
    },
    raise(x, z, r, h, hp) {
      const o: Obstacle = { kind: 'rock', x, z, r, h, rot: 0, s: 1, hp, maxHp: hp, raised: true };
      sim.arena.obstacles.push(o);
      regrid(sim.arena);
      const clear = (b: { x: number; z: number }, own: number) => {
        const d = Math.hypot(b.x - x, b.z - z);
        if (d >= r + own) return;
        // (Out on the side it was on, or whichever is clear.)
        const k = (r + own + 0.1) / (d || 1);
        const s = freeSpot(sim.arena, d ? x + (b.x - x) * k : x + r + own, z + (b.z - z) * k, own);
        b.x = s.x;
        b.z = s.z;
      };
      for (const u of sim.units) if (u.state !== 'dead' && !u.perch) clear(u, 0.5 * u.def.scale);
      clear(p, PLAYER_RADIUS);
      return o;
    },
    lower(stones) {
      const all = sim.arena.obstacles;
      for (const o of stones) {
        const i = all.lastIndexOf(o);
        if (i >= 0) all.splice(i, 1);
      }
      regrid(sim.arena);
    },
    summon(x, z, name, size, hp, damage) {
      const u = spawnUnit(sim, 0, 'soldier', x, z, stats.level);
      u.def = { ...u.def, name, scale: size, speed: 6, rate: 1, range: 1.8 * size };
      u.maxHp = u.hp = hp;
      u.damage = damage;
      u.sworn = true;
      u.lane = x;
      return u;
    },
    dismiss(u) {
      sim.units = sim.units.filter((o) => o !== u);
      for (const o of sim.units) if (o.target === u) o.target = null;
    },
    string(u, sec) {
      if (u.state === 'dead' || u.team !== 1 || u.sworn) return false;
      if (u.def.kind === 'boss' || u.rook || duelling(sim, u)) {
        u.stun = Math.max(u.stun, 1.2);
        return false;
      }
      u.strung = sec;
      u.snap = stats.power * 4;
      u.team = 0;
      Object.assign(u, { target: null, retarget: 0, state: 'move', timer: 0.3, stun: 0, frozen: 0, retreat: 0, rally: 0, perch: undefined, lane: u.x });
      for (const o of sim.units) if (o.target === u) o.target = null;
      startAct(sim, 'strung', 'shadow', { x: u.x, y: u.y, z: u.z, pow: 0, targets: [u] });
      return true;
    },
    rouse(r, sec) {
      const heard = sim.units.filter((u) => u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < r);
      for (const u of heard) u.roused = Math.max(u.roused ?? 0, sec);
      return heard;
    },
    landed() {
      if (counts !== null && p.eater) bladeFed(p, counts);
      if (p.steps && counts !== null && climbOn(p.steps, counts)) startAct(sim, 'echo.tenth', 'light', { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pow: stats.power });
      counts = null;
    },
    tie(a, b, sec) {
      tieUp((sim.ties ??= []), a, b, sec);
    },
    breakKept(x, z, r, damage) {
      const far = (u: Unit) => Math.hypot(u.x - x, u.z - z);
      const all = sim.units.filter((u) => u.state === 'dead' && (u.kept ?? 0) > 0 && far(u) < r).sort((a, b) => far(a) - far(b));
      // (One after another, outward; and none of them thaws while it's waiting.)
      all.forEach((u, i) => {
        u.kept = Math.max(u.kept!, 2.5);
        startAct(sim, 'axe.break', 'frost', { x: u.x, y: u.y, z: u.z, pow: damage, rad: BREAK_WIDE, count: 0.1 + 0.018 * far(u) + 0.03 * i, targets: [u] });
      });
      return all.length;
    },
    stop(sec) {
      sim.hitstop = Math.max(sim.hitstop ?? 0, sec);
    },
    leap(x, z) {
      if (p.down > 0 || p.travel) return;
      if (sim.arena.round) ({ x, z } = keepInHub(sim.arena, x, z, 2));
      else {
        x = Math.max(-sim.arena.halfX + 2, Math.min(sim.arena.halfX - 2, x));
        z = Math.max(-sim.arena.halfZ + 2, Math.min(sim.arena.halfZ - 2, z));
        if (sim.arena.ring) ({ x, z } = inRing(sim.arena.ring, x, z));
      }
      const spot = freeSpot(sim.arena, x, z, PLAYER_RADIUS);
      p.x = spot.x;
      p.z = spot.z;
      p.y = sim.arena.heightAt(p.x, p.z);
      p.vy = 0;
      p.safe = Math.max(p.safe, 0.5);
    },
  };
  // (A script may start another: it plays from the next step.)
  for (const a of acts.slice()) {
    el = a.c.element;
    counts = a.id;
    heavy = HEAVY_ACT.test(a.id);
    keeps = KEEPS.test(a.id);
    takes = TAKES.test(a.id);
    petted = a.id.startsWith('pet.');
    if (a.foe) theirAct(sim, kit, a, stats, dt);
    else runAct(sim, kit, sim.cues, sim.feel, a, actDef(a.id)!, dt);
  }
  heavy = keeps = takes = petted = false;
  sim.acts = acts.filter((a) => a.c.t < a.c.dur);
}

/** Where a side's fallen come back: its forward-most banner that isn't under attack, else its base. */
/** Is anyone of the other side within `reach` of a banner? (Asked by every soldier with nobody to fight, every step:
    with the field's squares to hand, only those standing round the banner are looked at.) */
function foesBy(sim: Sim, pt: { x: number; z: number }, team: Team, reach: number): boolean {
  const near = (u: Unit) => u.team !== team && u.state !== 'dead' && Math.hypot(u.x - pt.x, u.z - pt.z) < reach;
  const grid = sim.grid;
  if (!grid) return sim.units.some(near);
  // (A square further than it need be: the squares are as of the start of the step.)
  const n = Math.ceil(reach / CELL) + 1;
  const cx = Math.floor(pt.x / CELL) + 512;
  const cz = Math.floor(pt.z / CELL) + 512;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const cell = grid.get((cx + i) * 2048 + cz + j);
      if (cell) for (const u of cell) if (near(u)) return true;
    }
  return false;
}

function musterPoint(sim: Sim, team: Team): { x: number; z: number } {
  const b = sim.battle;
  const base = sim.arena.spawns[team];
  if (!b) return base;
  let best = base;
  for (const pt of b.points) {
    if (pt.owner !== team || Math.abs(pt.progress) < 1) continue;
    if (foesBy(sim, pt, team, 16)) continue;
    // Forward means towards the other side's base: -z for you, +z for them.
    if (team === 0 ? pt.z < best.z : pt.z > best.z) best = pt;
  }
  return best;
}

/** Where a unit's reinforcements gather: level with its side's muster point, but up its own company's stretch of the
    field (a held banner's company musters on it). */
function laneMuster(sim: Sim, u: Unit): { x: number; z: number } {
  const m = musterPoint(sim, u.team);
  if (sim.battle?.contract.kind !== 'front' || Math.abs(m.x - u.lane) < 22) return m;
  return { x: u.lane, z: m.z };
}

// The other three ways to strike (arms2.ts): a heavy blow wound up (worth WEAK of itself let go at once, all of it at
// CHARGE_FULL seconds), one out of the air, one out of a blink. Each leaves you RECOVER seconds before the next blow.
const WEAK = 0.35;
const CHARGE_MOST = 4;
/** (The mirror's is a guard: held up for longer.) */
const GUARD_MOST = 8;
const HEAVY_MANA = 6;
const RECOVER = 0.42;
const DASH_WINDOW = 0.55;
export const PLUNGE_HANG = 0.14;
export const PLUNGE_SPEED = 42;
const PLUNGE_REACH = 9;
/** The weapons that fight close: they come down with you, and close on a foe with a heavy blow or out of a blink. How
    near each wants to be. (The rest loose theirs from where you are.) */
const CLOSE: Partial<Record<WeaponKind, number>> = { gauntlets: 1.5, daggers: 1.6, spear: 3, scythe: 2.6, hammer: 2.4, axe: 2.6, flail: 3.6, chains: 4, sword: 2, drum: 2.6, mirror: 1.8 };

/** One of those three, struck: aimed as any blow is, its script started. `far`: how far off a foe may be to be closed on. */
function strikeOut(sim: Sim, how: 'heavy' | 'air' | 'dash', weapon: StaffDef, camYaw: number, pow: number, k: number, far: number): number {
  const p = sim.player;
  const near = CLOSE[weapon.kind];
  const target = lockedUnit(sim) ?? aimTarget(sim, camYaw, near ? 0.7 : undefined);
  let yaw = Math.atan2(-Math.sin(camYaw), -Math.cos(camYaw));
  p.lunge = 0;
  if (target) {
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    yaw = Math.atan2(dx, dz);
    const gap = d - target.def.scale * 0.5 - (near ?? 0);
    if (near && how !== 'air' && gap > 0.3 && gap < far) {
      p.lunge = gap;
      p.lungeX = dx / d;
      p.lungeZ = dz / d;
    }
  }
  const color = weapon.kind === 'sword' ? (weapon.color ?? ELEMENT_COLOR_OF[weapon.element]) : undefined;
  startAct(sim, `${how}.${weapon.kind}`, weapon.element, { x: target ? target.x : p.x + Math.sin(yaw) * 8, y: p.y, z: target ? target.z : p.z + Math.cos(yaw) * 8, yaw, pow: pow * climbed(p.steps) * (weapon.kind === 'flail' ? weighed(p.iron) : 1), rad: k, count: how === 'heavy' ? p.stored : 0, color, core: color && paler(color, 0.75), targets: target ? [target] : [] });
  if (weapon.id === 'longshadow') startAct(sim, `shade.${how}`, 'shadow', { x: p.x, y: p.y, z: p.z, yaw, pow, rad: k });
  p.yaw = yaw;
  p.staffCd = RECOVER;
  p.combo = 0;
  return yaw;
}

/** Can this weapon strike so just now? (A mana sword must be lit, or lightable.) */
function armed(p: Player, weapon: StaffDef): boolean {
  if (weapon.kind !== 'sword') return true;
  if (!p.lit) {
    if (p.slices <= 0 && (p.sputter > 0 || p.mana < IGNITE_MANA)) return false;
    p.lit = true;
  }
  p.litIdle = 0;
  if (p.slices <= 0) p.mana = Math.max(0, p.mana - HEAVY_MANA);
  return true;
}

/** How long it takes to lie down, and to get up. */
export const LIES = 0.9;
const RISES = 0.8;
/** Down on your bed; or, if you're on it, up. */
export function lieDown(sim: Sim) {
  const p = sim.player;
  if (p.bed) p.bed.up ??= 0;
  else if (sim.arena.lodge?.place === 'room') p.bed = { t: 0, up: null };
}
/** On your bed: you stay there till you go to do anything else. */
function stepLying(p: Player, input: Input, dt: number) {
  const b = p.bed!;
  b.t += dt;
  if (b.up !== null) b.up += dt;
  else if (b.t > LIES && (Math.hypot(input.moveX, input.moveY) > 0.3 || input.jump || input.blink || input.cast || input.heavy || input.special || input.spells.some(Boolean))) b.up = 0;
  input.jump = input.blink = input.special = false;
  input.spells.fill(false);
  // (Over the side of it: up first and then across, going; the other way about, getting up.)
  const k = b.up === null ? Math.min(1, b.t / (LIES * 0.7)) : 1 - Math.min(1, b.up / RISES);
  const e = k * k * (3 - 2 * k);
  Object.assign(p, { x: BED.x + (BED.lie.x - BED.x) * e, z: BED.z + (BED.lie.z - BED.z) * e, y: BED.lie.y * Math.min(1, e * 1.8), yaw: BED.lie.yaw, vx: 0, vz: 0, vy: 0, speed: 0, dash: null, charge: 0, lit: false, onGround: true });
  if (b.up !== null && b.up >= RISES) Object.assign(p, { bed: null, y: 0, yaw: Math.PI / 2 });
}

function stepPlayer(sim: Sim, input: Input, stats: BattleStats, loadout: Loadout, dt: number): SimEvent[] {
  const p = sim.player;
  const arena = sim.arena;
  p.flash = Math.max(0, p.flash - dt);
  p.unseen = Math.max(0, (p.unseen ?? 0) - dt);
  p.safe = Math.max(0, p.safe - dt);
  p.casting = Math.max(0, p.casting - dt);
  if (p.bed) {
    stepLying(p, input, dt);
    return [];
  }
  p.staffCd = Math.max(0, p.staffCd - dt);
  p.blinkCd = Math.max(0, p.blinkCd - dt);
  p.stormCd = Math.max(0, p.stormCd - dt);
  p.blinked += dt;
  p.hover = Math.max(0, p.hover - dt);
  p.rising = Math.max(0, (p.rising ?? 0) - dt);
  if (p.steeped && (p.steeped.left -= dt) <= 0) p.steeped = null;
  p.comboTime = Math.max(0, p.comboTime - dt);
  if (p.comboTime === 0) p.combo = 0;
  stepGate(sim, dt);
  if (p.travel || p.down > 0 || sim.cut) {
    p.charge = p.plunge = p.hover = p.vx = p.vz = 0;
    p.dash = p.wings = null;
    p.shade = null;
    if (!sim.cut) p.winged = 0;
    if (p.travel || p.down > 0) p.steeped = null;
  }
  if (p.travel) {
    p.lit = false;
    p.grudge = p.scales = null;
    const events = stepTravel(sim, input, stats, dt);
    if (p.travel) return events;
  }
  // (The lattice held shut: its spell isn't getting any readier meanwhile.)
  const shutBy = latticeUp(p.lattice) && p.lattice.held ? loadout.spells.indexOf('latticeward') : -1;
  for (let i = 0; i < 3; i++) if (i !== shutBy) p.spellCd[i] = Math.max(0, p.spellCd[i] - dt);
  if (p.lattice) holdLattice(sim, input, loadout, dt);
  if (p.grudge) holdGrudge(sim, input, loadout, stats, dt);
  if (p.scales) {
    beWeighed(sim, input, loadout, stats, dt);
    if (sim.cut) return [];
  }
  if (p.shieldTime > 0) {
    p.shieldTime = Math.max(0, p.shieldTime - dt);
    if (p.shieldTime === 0) p.shield = 0;
  }

  // Down: wait, then get back up at the muster point (if the fight is still on and you have a life to spend).
  if (p.down > 0) {
    input.jump = input.blink = false;
    input.spells.fill(false);
    p.speed = 0;
    p.down -= dt;
    if (p.down <= 0) {
      const b = sim.battle;
      if (b && !b.result && ((b.contract.kind === 'front' && !b.sunder) || p.lives > 0)) {
        const m = musterPoint(sim, 0);
        const s = freeSpot(arena, m.x, m.z + 2, PLAYER_RADIUS);
        Object.assign(p, { x: s.x, z: s.z, y: arena.heightAt(s.x, s.z), hp: stats.maxHp, mana: stats.maxMana, down: 0, safe: 2, vy: 0 });
      } else p.down = 0.01; // stay down until the battle is called
    }
    p.lit = false;
    return [];
  }

  // The special move: once its meter is full, a press unleashes it.
  const quick = SPECIALS_READY;
  surgeRate = ((quick ? 4 : 1) * (1 + stats.surge)) / (stats.power * SURGE_DAMAGE);
  p.surgeRoom = quick ? 1 : Math.min(SURGE_SAVED, p.surgeRoom + (dt * (1 + stats.surge)) / SURGE_SOONEST);
  // (One asked for a moment too soon is kept till it's ready, not thrown away: in the thick of it you'd not know it was.)
  const { great } = p.early;
  if (great && (great.left -= dt) <= 0) p.early.great = undefined;
  if (input.special && p.surge < 1) p.early.great = { id: 'special', left: EARLY_GREAT };
  if (input.special || (p.early.great?.id === 'special' && p.surge >= 1)) {
    input.special = false;
    if (p.surge >= 1) p.early.great = undefined;
    if ((sim.battle ? !sim.battle.result : inYard(sim)) && p.surge >= 1 && startCut(sim, stats, loadout, input.camYaw)) return [];
  }

  // Mana comes back on its own, except while the sword's lit: that drinks it instead.
  const weapon = STAFFS[loadout.staff];
  if (weapon.kind !== 'sword') p.lit = false;
  p.eater = weapon.id === 'demonblade';
  if (!p.eater) p.slices = 0;
  if (weapon.kind !== 'flail') p.iron = 0;
  else if (p.charge > 0) windFlail(p, p.charge);
  else if (p.plunge > 0) p.ball = { x: -Math.sin(p.yaw) * 0.6, y: 3.6, z: -Math.cos(p.yaw) * 0.6 };
  p.behind = weapon.kind === 'mirror';
  if (!p.behind) p.stored = 0;
  p.steps = weapon.id === 'tenthstep' ? cooled(p.steps, dt) : undefined;
  if (p.lit) {
    // (Fed on souls, it asks nothing of you.)
    if (p.slices <= 0 && weapon.id !== 'ninecrown') p.mana -= BLADE_DRAIN * dt;
    p.litIdle += dt;
    if (p.mana <= 0 && p.slices <= 0) {
      p.mana = 0;
      p.lit = false;
      p.sputter = 1.2;
    } else if (p.litIdle > BLADE_IDLE && p.swingHit <= 0) p.lit = false;
  } else {
    p.sputter = Math.max(0, p.sputter - dt);
    if (!(latticeUp(p.lattice) && p.lattice.held) && !p.grudge) p.mana = Math.min(stats.maxMana, p.mana + stats.manaRegen * dt);
  }

  // Down in your shadow: any blow brings you up (and is struck); so does a jump, or the time running out.
  const s = p.shade;
  if (s) {
    s.t += dt;
    const blow = input.cast || input.heavy;
    if (!blow) s.held = false;
    if ((blow && !s.held) || (input.jump && s.t > SHADE_AGAIN) || s.t >= SHADE_MOST + 0.05) surface(sim, loadout, stats);
    else input.cast = input.heavy = input.jump = p.early.cast = false;
  }

  // The Demon Sword's wings, or the wind's, or a form's own: yours whenever you're off the ground out of doors. (Not with Perrin about: he'd
  // know you by them.)
  const had = p.winged ?? 0;
  p.winged = sim.battle?.cause?.hush ? 0 : Math.max(0, had - dt);
  if (p.onGround) p.settling = false;
  else if ((had > 0 && !p.winged && weapon.id !== 'demonblade' && !stats.flies) || (sim.battle?.cause?.hush && p.wings)) p.settling = true;
  if (!(weapon.id === 'demonblade' || stats.flies || p.winged || p.settling) || p.onGround || p.shade || (p.weighed ?? 0) > 0 || !skyOver(sim)) p.wings = null;
  else p.wings ??= makeWings();
  const wings = p.wings;
  if (wings && p.settling) wings.open = false;
  // (The Demon Sword's are fed on the souls in it; then on you. Not the wind's, nor anywhere there's no fight on.)
  const costs = !!wings && !p.winged && !p.settling && !!sim.battle && !sim.battle.result;
  // (A form's own take mana to hold you up, and a little of it to start with. They're what you're on, if you've both.)
  const tires = costs && !!stats.flies;
  const eats = costs && !!p.eater && !tires;
  const fed = tires ? wings!.open || p.mana > stats.maxMana * FLAP_LEAST : !eats || canFly(p, stats.maxHp);
  const beats = wings?.open;
  if (wings) {
    if (!fed && !wings.open) input.jump = false;
    else if (p.plunge === 0 && !p.settling) {
      if (wingButton(wings, p, input.jump, input.jumpHeld, dt)) sim.cues.push({ type: 'sound', id: input.jump ? 'cast_whoosh' : 'swing_heavy', x: p.x, z: p.z, reach: 40, vol: input.jump ? 0.5 : 0.28 });
      input.jump = false;
    }
    if (wings.roll && (wings.roll.t += dt) >= ROLL) wings.roll = null;
  }
  p.bled = false;
  if (tires && wings?.open) {
    p.mana = Math.max(0, p.mana - (FLAP_COST * stats.maxMana + (p.lit ? 0 : stats.manaRegen)) * dt);
    if (p.mana <= 0) {
      wings.open = false;
      sim.cues.push({ type: 'sound', id: 'swing_heavy', x: p.x, z: p.z, reach: 40, vol: 0.5 });
    }
  }
  if (eats && wings?.open) {
    if (!fed) {
      wings.open = false;
      sim.cues.push({ type: 'sound', id: 'cast_dark', x: p.x, z: p.z, reach: 40, vol: 0.7 });
    } else p.bled = burnWings(p, stats.maxHp, beats ? dt : WINGS_OPEN); // (Opening them costs as much as a moment on them, or you'd only have to keep doing that.)
  }
  // (How high up you are, for what's too low to be in your way: only on the wing, or just off it.)
  const over = wings ? p.y + 0.05 : undefined;

  // --- Movement, relative to where the camera looks.
  const sy = Math.sin(input.camYaw);
  const cy = Math.cos(input.camYaw);
  const mag = Math.min(1, Math.hypot(input.moveX, input.moveY));
  let wx = cy * input.moveX - sy * input.moveY;
  let wz = -sy * input.moveX - cy * input.moveY;
  const wl = Math.hypot(wx, wz);
  if (wl > 1e-3) {
    wx /= wl;
    wz /= wl;
  }
  if (wl > 0.1) p.steer = { x: wx, z: wz, age: 0 };
  else p.steer.age += dt;
  if (input.blink) {
    p.early.x = cy * input.blinkX - sy * input.blinkY;
    p.early.z = -sy * input.blinkX - cy * input.blinkY;
    input.blinkX = input.blinkY = 0;
  }
  p.early.blink = input.blink ? EARLY : Math.max(0, p.early.blink - dt);
  p.early.jump = input.jump ? EARLY * 0.7 : Math.max(0, p.early.jump - dt);
  p.bound = Math.max(0, (p.bound ?? 0) - dt);
  if (p.slip) stepSlip(sim, stats, dt);
  if (p.bound > 0) p.early.blink = p.early.jump = 0;
  if (sim.battle && dashless(sim.battle)) p.early.blink = 0;
  input.blink = input.jump = false;
  if (p.early.blink > 0 && !p.dash && dashesLeft(p.blinkCd, stats) > 0) {
    // A dash the way you're steering (or, standing still, the way you're looking), stopping short of anything solid.
    p.early.blink = 0;
    const l = Math.hypot(p.early.x, p.early.z);
    if (l > 0.1) p.dash = { x: p.early.x / l, z: p.early.z / l, t: 0 };
    else p.dash = p.steer.age < STEERED ? { x: p.steer.x, z: p.steer.z, t: 0 } : { x: -sy, z: -cy, t: 0 };
    effect(sim, 'blink', 'arcane', p.x, p.y + 1, p.z, 1.2, 0.35);
    p.blinkCd += stats.dashBack;
    // (It breaks off whatever was being wound up; a blow straight after it is a blow of its own.)
    p.charge = p.plunge = p.lunge = 0;
    p.casting = 0;
    p.early.cast = false;
    p.safe = Math.max(p.safe, BLINK_SAFE);
    const at = knackOf(sim);
    at?.m.dash?.(at.k, at.kit);
    if (wings?.open) {
      // (On the wing it's one hard stroke, and over you go.)
      const side = p.dash.x * cy - p.dash.z * sy;
      wings.roll = { t: 0, side: side > 0.2 ? 1 : side < -0.2 ? -1 : wings.beats % 2 ? 1 : -1 };
      wings.beats++;
      wings.rush = 1;
      sim.cues.push({ type: 'sound', id: 'cast_whoosh', x: p.x, z: p.z, reach: 40, vol: 0.7 });
    }
  }
  if (p.dash) {
    const d = p.dash;
    const far = (t: number) => 1 - (1 - Math.min(1, t / BLINK_TIME)) ** 1.8;
    const go = BLINK_DISTANCE * (wings?.open ? WING_DASH : 1) * (far(d.t + dt) - far(d.t));
    d.t += dt;
    // (In short steps, so nothing thin is gone through.)
    const n = Math.max(1, Math.ceil(go / 0.8));
    let went = 0;
    for (let i = 0; i < n; i++) went += moveBody(arena, p, (d.x * go) / n, (d.z * go) / n, PLAYER_RADIUS, over);
    p.vy = Math.max(0, p.vy);
    const at = knackOf(sim);
    if (at?.m.through) {
      const past = (p.passed = d.t <= dt * 1.01 || !p.passed ? [] : p.passed);
      for (const u of at.kit.foes(p.x, p.z, 1.5)) {
        if (past.includes(u.uid)) continue;
        past.push(u.uid);
        at.m.through(at.k, at.kit, u);
      }
    }
    if (input.cast) p.early.cast = true;
    if (d.t >= BLINK_TIME || went < go * 0.25) p.dash = null;
    // (Out of it at a run.)
    const out = stats.speed * (wings?.open ? CRUISE * 1.4 : 1);
    p.vx = d.x * out;
    p.vz = d.z * out;
    p.blinked = 0;
  }
  if (p.lunge > 0) {
    // A sword swing's dash at the foe.
    const step = Math.min(p.lunge, 22 * dt);
    p.lunge = moveBody(arena, p, p.lungeX * step, p.lungeZ * step, PLAYER_RADIUS, over) < step * 0.5 ? 0 : p.lunge - step;
  }
  // Out of the fight you run: it comes on as the last of them falls behind, and goes as the next comes near.
  let near = sim.battle ? 1e9 : 0;
  if (sim.battle) for (const u of sim.units) if (u.team === 1 && u.state !== 'dead') near = Math.min(near, Math.hypot(u.x - p.x, u.z - p.z));
  const stride = 1 + (STRIDE - 1) * Math.min(1, Math.max(0, (near - 13) / 9));
  const flying = !!wings?.open && p.plunge === 0;
  const going = mag > 0.05;
  const v = going ? stats.speed * mag * (p.casting > 0 || isShut(p.lattice) ? 0.7 : 1) * stride * (p.bound > 0 ? 0.12 : 1) * (p.shade ? SHADE_PACE : 1) : 0;
  const dashing = p.blinked === 0;
  const take = dashing ? 0 : 1 - Math.exp(-(going ? PICK_UP : p.onGround ? PULL_UP : DRIFT) * dt);
  if (flying && !dashing) {
    // (The ground just ahead counts too, and a roof you'd all but clear: they lift you over.)
    const [ax, az] = [p.x + p.vx * 0.35, p.z + p.vz * 0.35];
    const roofs = [roofAt(arena, p.x, p.z), roofAt(arena, ax, az)].filter((r) => r && r.top - p.y < 3).map((r) => r!.top);
    soar(wings, p, { dt, speed: stats.speed * (p.bound > 0 ? 0.12 : 1), wx, wz, mag, lookX: -sy, lookZ: -cy, pitch: input.camPitch, held: input.jumpHeld, busy: p.casting > 0, ground: Math.max(arena.heightAt(p.x, p.z), arena.heightAt(ax, az)), roof: roofs.length ? Math.max(...roofs) : null });
  } else if (!dashing) {
    p.vx += (wx * v - p.vx) * take;
    p.vz += (wz * v - p.vz) * take;
  }
  if (!going && Math.hypot(p.vx, p.vz) < 0.15) p.vx = p.vz = 0;
  if ((p.vx || p.vz) && !dashing) moveBody(arena, p, p.vx * dt, p.vz * dt, PLAYER_RADIUS, over);
  if (p.casting === 0) {
    const u = lockedUnit(sim);
    const dx = u ? u.x - p.x : 0;
    const dz = u ? u.z - p.z : 0;
    const d = Math.hypot(dx, dz);
    // (Locked on: squared up to them and stepping round, unless you've turned to run.)
    if (flying && !p.dash && Math.hypot(p.vx, p.vz) > 3) p.yaw = Math.atan2(p.vx, p.vz);
    else if (u && d > 0.5 && d < SQUARE_UP && (!going || (wx * dx + wz * dz) / d > -0.6)) p.yaw = Math.atan2(dx, dz);
    else if (p.dash) p.yaw = Math.atan2(p.dash.x, p.dash.z);
    else if (going) p.yaw = Math.atan2(wx, wz);
  }
  p.speed = Math.min(1, Math.hypot(p.vx, p.vz) / (stats.speed * stride * 0.7 + 1e-3)) * (dashing ? 1 : mag) * stats.speed * stride;
  if (flying) p.speed = Math.hypot(p.vx, p.vz);

  const ground = arena.heightAt(p.x, p.z);
  if (p.early.jump > 0 && p.onGround) {
    p.early.jump = 0;
    p.vy = JUMP_SPEED * ((p.weighed ?? 0) > 0 ? HEAVY_JUMP : 1);
    p.onGround = false;
  }
  if (p.plunge > 0) {
    // Weapon first: a beat hung in the air, then down like a stone, toward whoever it's meant for.
    p.plunge += dt;
    p.safe = Math.max(p.safe, 0.2);
    p.vy = p.plunge < PLUNGE_HANG ? 3 : -PLUNGE_SPEED;
    let pace = 34;
    const u = p.mark ? sim.units.find((o) => o.uid === p.mark && o.state !== 'dead') : undefined;
    if (u) {
      const dx = u.x - p.x;
      const dz = u.z - p.z;
      const d = Math.hypot(dx, dz);
      const gap = Math.max(0, d - u.def.scale * 0.5 - (CLOSE[weapon.kind] ?? 2) * 0.6);
      if (wings?.open && p.plunge >= PLUNGE_HANG && p.plunge < 1.2) {
        // (Off the wing: one straight line down to them, there and on the ground at the same moment.)
        const h = Math.max(0.1, p.y - ground);
        const time = Math.max(h / PLUNGE_SPEED, gap / STOOP_SPEED, dt);
        p.vy = -h / time;
        pace = gap / time;
      }
      const go = Math.min(gap, pace * dt);
      if (go > 0) moveBody(arena, p, (dx / d) * go, (dz / d) * go, PLAYER_RADIUS, over);
      if (d > 0.5) p.yaw = Math.atan2(dx, dz);
    }
  } else if (p.hover > 0) p.vy += (1.2 - p.vy) * Math.min(1, 12 * dt);
  else if (!p.dash && !flying) p.vy -= GRAVITY * (p.shade ? 3 : 1) * dt;
  if (p.settling && p.plunge === 0) p.vy = Math.max(p.vy, -LET_DOWN);
  p.y += p.vy * dt;
  const roof = wings && !flying ? roofAt(arena, p.x, p.z) : null;
  const onRoof = !!roof && p.y <= roof.top && p.y - p.vy * dt >= roof.top - 0.6;
  if (onRoof) {
    // Come down on a roof: there's nowhere to stand up there, so off you slide.
    const d = Math.hypot(p.x - roof.o.x, p.z - roof.o.z) || 1;
    p.y = roof.top;
    p.vy = 0;
    p.vx = ((p.x - roof.o.x) / d) * 9;
    p.vz = ((p.z - roof.o.z) / d) * 9;
  }
  if (wings && p.plunge > 0 && (onRoof || (wings.open && p.y <= ground))) {
    // A stoop: struck, and thrown back up off it, on the wing again.
    if (!onRoof) p.y = ground;
    p.plunge = 0;
    p.aired = false;
    strikeOut(sim, 'air', weapon, input.camYaw, struckWith(sim, stats).hit, 1, 0);
    Object.assign(wings, { fresh: true, held: 0, rush: Math.max(wings.rush, 0.5), beats: wings.beats + 1 });
    p.vy = STOOP_BOUNCE;
    p.vx = Math.sin(p.yaw) * stats.speed;
    p.vz = Math.cos(p.yaw) * stats.speed;
    sim.cues.push({ type: 'sound', id: 'cast_whoosh', x: p.x, z: p.z, reach: 40, vol: 0.5 });
  } else if (p.y <= ground) {
    p.y = ground;
    p.vy = 0;
    if (!p.onGround) {
      const at = knackOf(sim);
      at?.m.landed?.(at.k, at.kit);
    }
    p.onGround = true;
    p.aired = false;
    p.wings = null;
    if (p.plunge > 0) {
      p.plunge = 0;
      strikeOut(sim, 'air', weapon, input.camYaw, struckWith(sim, stats).hit, 1, 0);
    }
  }

  // --- Casting. While casting you face where the camera looks.
  const face = (what: string) => {
    const locked = lockedUnit(sim);
    p.yaw = locked ? Math.atan2(locked.x - p.x, locked.z - p.z) : Math.atan2(-sy, -cy);
    p.casting = CAST_POSE;
    p.castWhat = what;
    p.casts++;
  };
  for (let i = 0; i < 3; i++) {
    const id = loadout.spells[i];
    const ready = !!id && p.spellCd[i] === 0 && canPay(sim, id, stats);
    if (!input.spells[i] && !(id && ready && p.early.great?.id === id)) continue;
    input.spells[i] = false;
    if (id && cutDef(id)) p.early.great = ready ? undefined : { id, left: EARLY_GREAT };
    if (id === 'grudgestar' && p.grudge) {
      letGrudgeGo(sim, loadout);
      continue;
    }
    if (id === 'shadowtravel' && p.shade) {
      if (p.shade.t > SHADE_AGAIN) surface(sim, loadout, stats);
      continue;
    }
    if (!id || p.spellCd[i] > 0) continue;
    if (SPELLS[id].kind === 'wings' && (p.weighed ?? 0) > 0) continue;
    const spell = SPELLS[id];
    const cost = spellCost(sim, id, stats);
    const owed = credit(p.knack, p, cost, stats);
    if (p.mana < cost && owed === null) continue;
    if (!castSpell(sim, spell, input.camYaw, stats, loadout.staff)) continue;
    sim.used = spell.name;
    const had = p.mana;
    p.mana = Math.max(0, p.mana - cost);
    if (owed) p.hp -= owed;
    // (The star's begins when it's gone.)
    if (spell.kind !== 'shade') {
      surface(sim, loadout, stats);
      if (spell.element === 'shadow') spendSteeped(sim);
    }
    p.spellCd[i] = id === 'grudgestar' || id === 'shadowtravel' ? 0 : spell.cooldown * (1 - stats.ease);
    const at = knackOf(sim);
    if (at?.m.cast?.(at.k, at.kit, i, cost)) p.spellCd[i] = 0;
    if (sim.due) sim.due.paid = { mana: had - p.mana, hp: owed ?? 0 };
    joining(sim, loadout, stats);
    face(spell.id);
    p.charge = 0;
  }
  // The heavy blow: wound up while it's held, struck when it's let go.
  // (Not in the middle of a dash: a blow asked for then lands as it ends.)
  const fight = !p.travel && p.plunge === 0 && !p.dash;
  const cast = input.cast || p.early.cast;
  if (!p.dash) p.early.cast = false;
  if (p.charge > 0) {
    p.charge += dt;
    p.casting = Math.max(p.casting, 0.12);
    const u = lockedUnit(sim);
    p.yaw = u ? Math.atan2(u.x - p.x, u.z - p.z) : Math.atan2(-sy, -cy);
    if (!input.heavy || p.charge > (p.behind ? GUARD_MOST : CHARGE_MOST)) {
      const k = Math.min(1, p.charge / CHARGE_FULL);
      p.charge = 0;
      if (armed(p, weapon)) {
        const yaw = strikeOut(sim, 'heavy', weapon, input.camYaw, heavyHit(struckWith(sim, stats), weapon) * (WEAK + (1 - WEAK) * k), k, 6);
        face(`heavy.${weapon.kind}`);
        p.stored = 0;
        p.yaw = yaw;
      }
    }
  } else if (input.heavy && fight && p.staffCd === 0) {
    p.charge = dt;
    face(`charge.${weapon.kind}`);
    startAct(sim, 'charge', weapon.element, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pow: 0, color: weapon.kind === 'sword' ? weapon.color : undefined });
  }
  // (On the wing, a blow is a stoop on whoever's in reach of one; there being nobody, it's a cut at the air.)
  const stooped = () => {
    const u = lockedUnit(sim) ?? aimTarget(sim, input.camYaw, 0.9);
    return !!u && Math.hypot(u.x - p.x, u.z - p.z) < STOOP_REACH;
  };
  const aloft = cast && !p.onGround && !p.aired && p.y - ground > 0.9 && !(wings && (p.slices > 0 || (wings.open && (!CLOSE[weapon.kind] || !stooped()))));
  if (cast && p.staffCd === 0 && fight && p.charge === 0 && (aloft || p.blinked < DASH_WINDOW) && armed(p, weapon)) {
    if (aloft) {
      p.aired = true;
      if (CLOSE[weapon.kind]) {
        const u = lockedUnit(sim) ?? aimTarget(sim, input.camYaw, wings?.open ? 0.9 : 0.7);
        p.mark = u && Math.hypot(u.x - p.x, u.z - p.z) < (wings?.open ? STOOP_REACH : PLUNGE_REACH) ? u.uid : 0;
        p.plunge = dt;
        p.staffCd = RECOVER;
        face(`air.${weapon.kind}`);
      } else {
        p.hover = 0.45;
        const yaw = strikeOut(sim, 'air', weapon, input.camYaw, struckWith(sim, stats).hit, 1, 0);
        face(`air.${weapon.kind}`);
        p.yaw = yaw;
      }
    } else {
      p.blinked = 9;
      const yaw = strikeOut(sim, 'dash', weapon, input.camYaw, struckWith(sim, stats).hit, 1, 7);
      face(`dash.${weapon.kind}`);
      p.yaw = yaw;
    }
  } else if (input.cast && p.staffCd === 0 && fight && p.charge === 0) {
    if (weapon.kind === 'grimoire') face(castPages(sim, input.camYaw, struckWith(sim, stats), weapon.element));
    else if (weapon.kind === 'sword') {
      const what = swing(sim, input.camYaw, stats, weapon);
      if (what) {
        face(what);
        // Swing at the foe you dashed for, not where the camera happens to look.
        if (p.lunge > 0) p.yaw = Math.atan2(p.lungeX, p.lungeZ);
      }
    } else if (ARMS[weapon.kind]) {
      const blow = armAttack(sim, weapon, input.camYaw, struckWith(sim, stats));
      face(blow.what);
      // (At the foe you struck at, not where the camera happens to look.)
      p.yaw = blow.yaw;
    } else {
      const { from, to } = aimPoints(sim, input.camYaw, aimTarget(sim, input.camYaw), 50);
      shoot(sim, 0, true, from, to, 50, struckWith(sim, stats).hit, 0, weapon.element, 0.2).spell = 'staff';
      p.staffCd = stats.rate;
      face('staff');
    }
  }
  if (p.swingHit > 0) {
    p.swingHit -= dt;
    if (p.swingHit <= 0) landSwing(sim, struckWith(sim, stats), weapon.element);
  }
  return [];
}

/** Where a grimoire floats: at your left shoulder. */
function bookAt(p: Player, yaw: number) {
  return { x: p.x + Math.cos(yaw) * 0.75 + Math.sin(yaw) * 0.2, y: p.y + 1.75, z: p.z - Math.sin(yaw) * 0.75 + Math.cos(yaw) * 0.2 };
}

function page(sim: Sim, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, damage: number, element: Element, seek: Unit | null, speed = PAGE_SPEED) {
  const m = shoot(sim, 0, true, from, to, speed, damage, 0, element, 0.3);
  m.page = true;
  m.seek = seek?.uid ?? 0;
  return m;
}

/** A grimoire's cast: a page, another, then a fan of three that each seek a different foe; every fourth, a storm of
    them all around you. Returns what was cast, for the scene. */
function castPages(sim: Sim, camYaw: number, stats: BattleStats, element: Element): string {
  const p = sim.player;
  const target = aimTarget(sim, camYaw);
  const yaw = target ? Math.atan2(target.x - p.x, target.z - p.z) : Math.atan2(-Math.sin(camYaw), -Math.cos(camYaw));
  const from = bookAt(p, yaw);
  p.pages++;
  if (p.pages >= STORM_EVERY && p.stormCd === 0) {
    // Page Storm: the book bursts open and its pages fly out in a ring, slicing through everything close.
    p.pages = 0;
    p.stormCd = STORM_COOLDOWN;
    p.staffCd = stats.rate * 1.6;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const c = { x: p.x, y: p.y + 1.2, z: p.z };
      const m = page(sim, c, { x: c.x + Math.sin(a), y: c.y, z: c.z + Math.cos(a) }, stats.hit * 1.2, element, null, i % 2 ? 16 : 13);
      m.pierce = [];
      m.life = 0.55;
    }
    effect(sim, 'nova', element, p.x, p.y + 0.3, p.z, 8, 0.5);
    for (const o of sim.arena.obstacles) if (Math.hypot(o.x - p.x, o.z - p.z) < 7 + o.r) damageObstacle(sim, o, stats.power, p.x, p.z);
    return 'storm';
  }
  const step = p.combo;
  p.combo = (p.combo + 1) % 3;
  p.comboTime = 1.2;
  const { to } = aimPoints(sim, camYaw, target, PAGE_SPEED);
  if (step < 2) {
    page(sim, from, to, stats.hit, element, target);
    p.staffCd = stats.rate;
    return 'page';
  }
  // The third: three at once, splayed, each after its own foe (the nearest others to your target).
  const others = target
    ? sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead' && u !== target && Math.hypot(u.x - target.x, u.z - target.z) < 14)
        .sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))
    : [];
  const seeks = [others[0] ?? target, target, others[1] ?? target];
  for (let k = -1; k <= 1; k++) {
    const a = yaw + k * 0.32;
    const d = Math.hypot(to.x - from.x, to.z - from.z);
    page(sim, from, { x: from.x + Math.sin(a) * d, y: to.y + 1, z: from.z + Math.cos(a) * d }, stats.hit * 0.8, element, seeks[k + 1]);
  }
  p.staffCd = stats.rate * 1.4;
  return 'fan';
}

/** A swing of the mana sword (lighting it first if need be). Returns which swing, or null if it can't be lit. */
/** A colour taken `k` of the way to white (a blade's bright core). */
function paler(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

function swing(sim: Sim, camYaw: number, stats: BattleStats, weapon: StaffDef): string | null {
  const p = sim.player;
  if (!p.lit) {
    if (p.slices <= 0 && (p.sputter > 0 || p.mana < IGNITE_MANA)) return null;
    p.lit = true;
  }
  const step = p.combo;
  const sw = SWINGS[step];
  p.combo = (p.combo + 1) % 3;
  p.comboTime = 1.1;
  if (p.slices <= 0) p.mana = Math.max(0, p.mana - SWING_MANA);
  p.litIdle = 0;
  p.swingHit = sw.delay;
  p.staffCd = stats.rate * sw.rate;
  // Close the gap on a foe a few steps off.
  const target = lockedUnit(sim) ?? aimTarget(sim, camYaw, 0.7);
  p.mark = target?.uid ?? 0;
  p.lunge = 0;
  if (target) {
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const d = Math.hypot(dx, dz);
    const gap = d - target.def.scale * 0.5 - 1.6;
    if (gap > 0.3 && d < 8) {
      p.lunge = Math.min(gap, 4);
      p.lungeX = dx / d;
      p.lungeZ = dz / d;
    }
  }
  // The swing's look: a great swirl of the blade's colour round you (see arms.ts: blade<step>).
  const color = weapon.color ?? ELEMENT_COLOR_OF[weapon.element];
  startAct(sim, `blade${step}`, weapon.element, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pow: 0, color, core: paler(color, 0.75) });
  return `sword${step}`;
}

/** A blow with one of the arms: the next in its chain. Says which (for the scene) and which way it was struck. */
function armAttack(sim: Sim, weapon: StaffDef, camYaw: number, stats: BattleStats): { what: string; yaw: number } {
  const p = sim.player;
  const steps = ARMS[weapon.kind]!;
  const step = p.combo % steps.length;
  const s = steps[step];
  p.combo = (step + 1) % steps.length;
  p.comboTime = 1.4;
  p.staffCd = stats.rate * s.rate;
  const close = s.dash !== undefined || s.behind;
  const target = lockedUnit(sim) ?? aimTarget(sim, camYaw, close ? 0.7 : undefined);
  let yaw = Math.atan2(-Math.sin(camYaw), -Math.cos(camYaw));
  p.lunge = 0;
  if (target) {
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    yaw = Math.atan2(dx, dz);
    if (s.behind && d < 11) {
      // Gone from in front of them, there at their back.
      const r = target.def.scale * 0.5 + 1.3;
      const spot = freeSpot(sim.arena, target.x + (dx / d) * r, target.z + (dz / d) * r, PLAYER_RADIUS);
      effect(sim, 'blink', weapon.element, p.x, p.y + 1, p.z, 1.2, 0.35);
      p.x = spot.x;
      p.z = spot.z;
      p.y = Math.max(p.y, sim.arena.heightAt(p.x, p.z));
      p.safe = Math.max(p.safe, 0.4);
      yaw = Math.atan2(target.x - p.x, target.z - p.z);
    } else if (s.dash !== undefined) {
      const gap = d - target.def.scale * 0.5 - s.dash;
      if (gap > 0.3 && d < 9) {
        p.lunge = Math.min(gap, 5);
        p.lungeX = dx / d;
        p.lungeZ = dz / d;
      }
    }
  }
  startAct(sim, `arm.${weapon.kind}${step}`, weapon.element, { x: target ? target.x : p.x + Math.sin(yaw) * 8, y: p.y, z: target ? target.z : p.z + Math.cos(yaw) * 8, yaw, pow: stats.hit * climbed(p.steps) * (weapon.kind === 'flail' ? weighed(p.iron) : 1), targets: target ? [target] : [] });
  if (weapon.id === 'longshadow') startAct(sim, `shade.arm${step}`, 'shadow', { x: p.x, y: p.y, z: p.z, yaw, pow: stats.hit });
  return { what: `${weapon.kind}${step}`, yaw };
}

/** The moment a swing connects: everything of theirs in the arc is cut (and so is cover: the blade goes through it). */
function landSwing(sim: Sim, stats: BattleStats, element: Element) {
  const p = sim.player;
  const sw = SWINGS[(p.combo + 2) % 3];
  const fx = Math.sin(p.yaw);
  const fz = Math.cos(p.yaw);
  const inArc = (x: number, z: number, r: number) => {
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > sw.reach + r) return false;
    return d < r + 0.6 || Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (d || 1)))) <= sw.arc;
  };
  const damage = stats.hit * sw.damage;
  let cut = 0;
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead' || !inArc(u.x, u.z, u.def.scale * 0.5)) continue;
    if (p.wings && p.y - u.y > 2.5 + u.def.scale * 2) continue; // (from up there it only cuts air)
    if (cut++ < 6) {
      // The cut seen on them: a slash of light across the chest, and sparks.
      const y = u.y + u.def.scale * 1.1;
      sim.cues.push({ type: 'card', card: { tile: 'crescent', x: u.x, y, z: u.z, size: 2.6 * u.def.scale, grow: 1.4, life: 0.22, color: '#ffffff', hot: 1, rot: sim.nextId * 1.7 + cut } });
      sim.cues.push({ type: 'card', card: { book: 'hit', x: u.x, y, z: u.z, size: 1.8 * u.def.scale, life: 0.26, color: '#ffffff', hot: 0.9, rot: cut * 2.1 } });
      sim.cues.push({ type: 'sparks', x: u.x, y, z: u.z, count: 7, speed: 7, emit: { life: 0.3, size: 0.2, color: '#ffffff', fadeTo: '#9fe8ff', drag: 4 }, ring: false });
    }
    damageUnit(sim, u, damage, true, element);
    if (sw.arc > 3 && u.def.kind !== 'boss' && (u.state as UnitState) !== 'dead') {
      // The spinning cut throws them back.
      const d = Math.hypot(u.x - p.x, u.z - p.z) || 1;
      moveBody(sim.arena, u, ((u.x - p.x) / d) * 1.5, ((u.z - p.z) / d) * 1.5, 0.45 * u.def.scale);
    }
  }
  for (const o of sim.arena.obstacles) if (!o.broken && inArc(o.x, o.z, o.r)) damageObstacle(sim, o, damage * 1.5, p.x, p.z);
  if (cut) sim.cues.push({ type: 'sound', id: sw.arc > 3 ? 'hit_heavy' : 'hit', x: p.x, z: p.z, reach: 40, vol: 0.9 });
  if (p.slices > 0) {
    p.slices--;
    burn(p, SOULS_SLICE);
    hurlSlice(sim, stats, (p.combo + 2) % 3);
  } else if (cut && p.eater) bladeFed(p);
}

/** With souls in the blade a swing doesn't stop at its reach: the cut itself flies on, through everyone and all the
    cover in its way (see `cleave`). At whoever the swing was aimed at, or the way you face. */
function hurlSlice(sim: Sim, stats: BattleStats, step: number) {
  const p = sim.player;
  const u = p.mark ? sim.units.find((o) => o.uid === p.mark && o.state !== 'dead') : undefined;
  const far = u ? Math.hypot(u.x - p.x, u.z - p.z) : 0;
  const yaw = u && far > 0.5 ? Math.atan2(u.x - p.x, u.z - p.z) : p.yaw;
  const sx = Math.sin(yaw);
  const cz = Math.cos(yaw);
  const from = { x: p.x + sx * 1.2, y: p.y + 1.3, z: p.z + cz * 1.2 };
  // (From the air, down at them; else at someone 22 steps off.)
  const d = Math.max(4, u ? far : 22);
  const to = { x: p.x + sx * d, y: sim.arena.heightAt(p.x + sx * d, p.z + cz * d) + SLICE_HIGH, z: p.z + cz * d };
  const wide = step === 2;
  const m = shoot(sim, 0, true, from, to, SLICE_SPEED, stats.hit * SLICE_DAMAGE * (wide ? 1.4 : 1), 0, 'shadow', wide ? 3 : 1.6);
  m.spell = `soulslice.${'abc'[step]}`;
  m.pierce = [];
  m.cleave = true;
  m.life = SLICE_LIFE;
  startAct(sim, 'soulslice', 'shadow', { x: from.x, y: from.y, z: from.z, yaw, pow: 0, rad: wide ? 1.4 : 1, color: '#ff2438', core: '#ffd6da' });
}
/** How high off the ground a slice flies; how far out either side it fells cover (about as far as it's drawn: the last
    of the three is flat and wide); and the cut it leaves in the ground. */
const SLICE_HIGH = 1.3;
const SLICE_HALF = 3.2;
const SLICE_HALF_WIDE = 4.8;
const SLICE_CUT = { deep: 0.75, cap: 1.4 };
/** (It bites this far out from you, so you're not left standing in it.) */
const SLICE_BITE = 6;
const wideSlice = (m: Projectile) => m.spell === 'soulslice.c';

/** A portal wakes up while someone's travelling by it, and (once they're through) fades away. */
function stepGate(sim: Sim, dt: number) {
  const g = sim.gate;
  if (!g) return;
  if (g.closing) {
    g.power = Math.max(0, g.power - dt * 0.7);
    if (g.power === 0) {
      if (g.sky) sim.gate = null;
      else g.closing = false;
    }
  } else if (sim.player.travel) g.power = Math.min(1, g.power + dt * 1.6);
}

const smooth = (k: number) => k * k * (3 - 2 * k);

/** Leaving Magacia through its portal, and arriving over a fight. */
/** Left to fall, you drift towards the nearest place where your side and theirs are actually trading blows (the fight
    you were dropped over moves on in the time it takes to come down). */
const DRIFT_REACH = 32;
const DRIFT_SPEED = 7;
function drift(sim: Sim, dt: number) {
  const p = sim.player;
  let best: { x: number; z: number } | null = null;
  let bd = DRIFT_REACH;
  for (const a of sim.units) {
    if (a.team !== 0 || a.state === 'dead' || Math.abs(a.x - p.x) > DRIFT_REACH + 6 || Math.abs(a.z - p.z) > DRIFT_REACH + 6) continue;
    for (const e of sim.units) {
      if (e.team !== 1 || e.state === 'dead' || Math.abs(e.x - a.x) > 6 || Math.abs(e.z - a.z) > 6) continue;
      const x = (a.x + e.x) / 2;
      const z = (a.z + e.z) / 2;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < bd) {
        bd = d;
        best = { x, z };
      }
    }
  }
  // (Not right on top of them: alongside.)
  if (!best || bd < 2.5) return;
  const v = Math.min(DRIFT_SPEED * dt, bd - 2.5);
  moveBody(sim.arena, p, ((best.x - p.x) / bd) * v, ((best.z - p.z) / bd) * v, PLAYER_RADIUS);
}

/** The lattice as time goes by: closing while its button is held, drinking mana, holding them off; and gone. */
function holdLattice(sim: Sim, input: Input, loadout: Loadout, dt: number) {
  const p = sim.player;
  const l = p.lattice!;
  if (l.over !== undefined || p.down > 0) {
    if (p.down > 0 || sim.time - l.over! > 1) p.lattice = null;
    return;
  }
  const slot = loadout.spells.indexOf('latticeward');
  const was = l.held;
  stepLattice(l, sim.time, dt, slot >= 0 && !!input.spellHeld[slot] && p.mana > 0);
  if (l.held && !was) startAct(sim, 'lattice.shut', 'arcane', { x: p.x, y: p.y, z: p.z, pow: 0 });
  if (l.held) p.mana -= BALL_DRAIN * dt;
  if (l.shut > 0 && p.mana <= 0) {
    p.mana = 0;
    endLattice(l, sim.time, true);
    startAct(sim, 'lattice.fail', 'arcane', { x: p.x, y: p.y, z: p.z, pow: 0 });
    return;
  }
  if (!isShut(l)) return;
  // Nobody of theirs is left inside it.
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead' || u.def.kind === 'boss' || u.perch) continue;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz);
    const out = BALL + 0.4 * u.def.scale;
    if (d < out) moveBody(sim.arena, u, ((d ? dx : 1) / (d || 1)) * Math.min(out - d, 9 * dt), ((d ? dz : 0) / (d || 1)) * Math.min(out - d, 9 * dt), 0.45 * u.def.scale);
  }
}

function stepTravel(sim: Sim, input: Input, stats: BattleStats, dt: number): SimEvent[] {
  const p = sim.player;
  const tr = p.travel!;
  const g = sim.gate;
  const arena = sim.arena;
  tr.t += dt;
  input.cast = input.heavy = input.jump = input.blink = false;
  input.spells.fill(false);
  p.speed = 0;
  p.casting = 0;
  p.swingHit = p.lunge = 0;
  if (tr.kind === 'drop' && tr.intro !== undefined && tr.intro < INTRO_TIME) {
    // Held in the sky, unseen, while the scene sets: the portal opens a moment before you come through.
    tr.intro += dt;
    tr.t = 0;
    p.vy = 0;
    if (!sim.gate && tr.intro >= GATE_OPEN) {
      const ground = arena.heightAt(p.x, p.z);
      sim.gate = { x: p.x, y: ground + DROP_HEIGHT + 2, z: p.z, yaw: 0, sky: true, power: 1, closing: false };
    }
    return [];
  }
  switch (tr.kind) {
    case 'up': {
      // Up the beam and gone: the portal shuts behind you, and you wait out the rest of being down.
      tr.amount = Math.min(1, tr.t / BEAM_TIME);
      p.down = Math.max(0.01, p.down - dt);
      p.y = arena.heightAt(p.x, p.z);
      p.onGround = true;
      if (tr.t >= BEAM_TIME) {
        if (g) g.closing = true;
        p.travel = { kind: 'away', t: 0, amount: 0, x0: p.x, z0: p.z, back: true };
      }
      return [];
    }
    case 'away':
      if (tr.back) comeBack(sim, stats, dt, input);
      return [];
    case 'out': {
      if (!g) {
        p.travel = null;
        return [];
      }
      // The portal wakes, then pulls you off your feet and in along a tightening spiral, shrinking as you go.
      const k = smooth(Math.min(1, Math.max(0, (tr.t - 0.5) / (PULL_TIME - 0.8))));
      tr.amount = k;
      const spiral = (1 - k) * 1.4 * Math.min(1, tr.t * 2);
      const a = k * Math.PI * 4;
      const hx = g.x - tr.x0;
      const hz = g.z - tr.z0;
      p.x = tr.x0 + hx * k + Math.cos(a) * spiral * Math.min(1, k * 4);
      p.z = tr.z0 + hz * k + Math.sin(a) * spiral * Math.min(1, k * 4);
      // (Up from the ground you stood on: Magacia's isn't at nought.)
      const ground = arena.heightAt(tr.x0, tr.z0);
      p.y = Math.max(arena.heightAt(p.x, p.z), ground + (g.y - 0.9 - ground) * Math.sqrt(k));
      p.yaw = Math.atan2(hx, hz) + k * k * Math.PI * 6;
      p.onGround = false;
      if (tr.t >= PULL_TIME && tr.t - dt < PULL_TIME) {
        g.closing = true;
        return [{ type: 'departed' }];
      }
      return [];
    }
    case 'drop': {
      // Out of the portal and falling, steered with the stick (skydiving), then diving for the ground.
      const ground = arena.heightAt(p.x, p.z);
      tr.amount = Math.min(1, Math.max(0, 1 - (p.y - ground) / (tr.height ?? DROP_HEIGHT)));
      const spinning = tr.spin !== undefined && tr.spin < 1;
      if (!tr.back && tr.spin === undefined && p.y - ground < SPIN_AT) tr.spin = 0;
      if (spinning) {
        // Hanging in the air while the world crawls below.
        tr.spin = Math.min(1, tr.spin! + dt / SPIN_TIME);
        p.vy += (-2.2 - p.vy) * Math.min(1, 6 * dt);
      } else if (!tr.back && tr.t < EMERGE) {
        // (Not out of it yet: then all at once.)
        p.vy = 0;
        if (tr.t + dt >= EMERGE) p.vy = -22;
      } else if (tr.back && tr.t < 0.45) p.vy = -3;
      else {
        const sy = Math.sin(input.camYaw);
        const cy = Math.cos(input.camYaw);
        const wx = cy * input.moveX - sy * input.moveY;
        const wz = -sy * input.moveX - cy * input.moveY;
        const wl = Math.hypot(wx, wz);
        if (wl > 0.05) {
          const v = 9 * Math.min(1, wl) * dt;
          moveBody(arena, p, (wx / wl) * v, (wz / wl) * v, PLAYER_RADIUS);
          p.yaw += Math.atan2(Math.sin(Math.atan2(wx, wz) - p.yaw), Math.cos(Math.atan2(wx, wz) - p.yaw)) * Math.min(1, 5 * dt);
        } else if (!tr.back) drift(sim, dt);
        // After the turn: straight down, faster and faster.
        if (tr.spin === 1) tr.dive = (tr.dive ?? 0) + dt;
        // (Gathering speed gently at first, then harder: no lurch out of the hang.)
        p.vy = tr.spin === 1 ? Math.max(-70, p.vy - (6 + 110 * smooth(Math.min(1, tr.dive! / DIVE_EASE))) * dt) : p.y - ground < 7 ? Math.min(p.vy, -32) : Math.max(-24, p.vy - GRAVITY * 0.6 * dt);
      }
      p.y += p.vy * dt;
      if (p.y <= ground) {
        p.y = ground;
        p.vy = 0;
        p.onGround = true;
        land(sim, stats, tr.back);
      }
      return [];
    }
    case 'come':
      return [];
    case 'land':
      tr.amount = Math.min(1, tr.t / 0.6);
      if (tr.t >= 0.6) p.travel = null;
      return [];
  }
}

/** Hitting the ground from the sky: a shockwave that hurts and flattens everything of theirs close by (half as hard
    coming back after a fall, but with a couple of seconds' grace to get your bearings). */
function land(sim: Sim, stats: BattleStats, back = false, way: Way = 'sky') {
  const p = sim.player;
  const damage = stats.power * (back ? 2 : 4);
  p.travel = { kind: 'land', t: 0, amount: 0, x0: p.x, z0: p.z };
  sim.witness = null;
  p.safe = back ? 2 : 0.3; // and the landing itself (0.6s) can't be touched
  if (sim.gate) sim.gate.closing = true;
  effect(sim, 'land', 'storm', p.x, p.y + 0.5, p.z, LAND_RADIUS, 0.9);
  effect(sim, 'nova', 'storm', p.x, p.y + 0.3, p.z, LAND_RADIUS + 1.5, 0.6);
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead') continue;
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d > LAND_RADIUS + u.def.scale * 0.5) continue;
    damageUnit(sim, u, damage * (1 - 0.5 * Math.min(1, d / LAND_RADIUS)), true, 'arcane');
    if ((u.state as UnitState) === 'dead' || u.def.kind === 'boss') continue;
    const push = LAND_RADIUS + 1.5 - d;
    // (In short steps, so a rock in the way stops it there instead of holding it where it stood.)
    for (let k = 0; k < 4; k++) moveBody(sim.arena, u, ((dx / (d || 1)) * push) / 4, ((dz / (d || 1)) * push) / 4, 0.45 * u.def.scale);
    u.y = sim.arena.heightAt(u.x, u.z);
    u.stun = 1.1;
    u.state = 'move';
    u.charge = 0;
  }
  for (const o of sim.arena.obstacles) if (Math.hypot(o.x - p.x, o.z - p.z) < LAND_RADIUS + o.r) damageObstacle(sim, o, damage, p.x, p.z);
  if (sim.battle) feed(sim.battle, back ? 'Back through the portal!' : ARRIVED[way]);
}

/** Somewhere to drop back in: by one of your side, wherever they are on the field, not into the middle of a crowd of foes,
    and well away from where you fell and from where the portal has opened before. */
const DROP_TRIES = 28;
function returnSpot(sim: Sim) {
  if (!sim.battle?.climb) return anySpot(sim);
  // (On the King's Stair: across it from whoever's on it.)
  const who = sim.battle.hunt?.who;
  const a = who ? Math.atan2(-who.x, -who.z) + (sim.random() - 0.5) : 0;
  return { x: Math.sin(a) * 13, z: Math.cos(a) * 13 };
}
function anySpot(sim: Sim): { x: number; z: number } {
  const { arena } = sim;
  // (Surrounded, there's only the one place to come back to.)
  const ring = ringOf(sim);
  if (ring?.turned) return freeSpot(arena, ring.x + (sim.random() - 0.5) * 14, ring.z + (sim.random() - 0.5) * 14, PLAYER_RADIUS);
  const mine = sim.units.filter((u) => u.team === 0 && u.state !== 'dead');
  const foes = sim.units.filter((u) => u.team === 1 && u.state !== 'dead');
  const before = [...(sim.drops ?? []).slice(-3), { x: sim.player.x, z: sim.player.z }];
  const m = musterPoint(sim, 0);
  let best = { x: m.x, z: m.z + 2 };
  let most = -Infinity;
  for (let k = 0; k < DROP_TRIES; k++) {
    // (Now and then, and always if there's nobody left to land by, it's round the muster point.)
    const by = mine.length && k % 7 ? mine[Math.floor(sim.random() * mine.length)] : m;
    const a = sim.random() * Math.PI * 2;
    const r = 4 + sim.random() * 10;
    const at = freeSpot(arena, by.x + Math.sin(a) * r, by.z + Math.cos(a) * r, PLAYER_RADIUS);
    if (arena.heightAt(at.x, at.z) < 0.3) continue;
    let crowd = 0;
    let near = Infinity;
    for (const e of foes) {
      const d = Math.hypot(e.x - at.x, e.z - at.z);
      if (d < 12) crowd++;
      near = Math.min(near, d);
    }
    const fresh = Math.min(45, ...before.map((q) => Math.hypot(q.x - at.x, q.z - at.z)));
    const score = fresh - Math.max(0, crowd - 4) * 6 - (near < Infinity ? Math.max(0, near - 25) * 0.6 : 0) + sim.random() * 14;
    if (score > most) {
      most = score;
      best = at;
    }
  }
  return best;
}

/** Waiting in the portal after a fall. Once the time's up (if the fight's still on, and on a raid you've a life left), a
    portal opens somewhere over your side (never the same place twice running) and you drop back in. */
function comeBack(sim: Sim, stats: BattleStats, dt: number, input: Input) {
  const p = sim.player;
  const b = sim.battle;
  p.down = Math.max(0.01, p.down - dt);
  if (p.down > 0.01 || !b || b.result || ((b.contract.kind !== 'front' || b.sunder) && p.lives <= 0)) return;
  const arena = sim.arena;
  const m = returnSpot(sim);
  const s = freeSpot(arena, m.x, m.z, PLAYER_RADIUS);
  (sim.drops ??= []).push(s);
  const ground = arena.heightAt(s.x, s.z);
  Object.assign(p, { x: s.x, z: s.z, y: ground + RETURN_HEIGHT, vy: 0, onGround: false, hp: stats.maxHp, mana: stats.maxMana, down: 0 });
  const way = sim.coming?.ways[(sim.drops.length - 1) % sim.coming.ways.length] ?? 'sky';
  if (sim.coming) return come(sim, way, input, true);
  p.travel = { kind: 'drop', t: 0, amount: 0, x0: s.x, z0: s.z, back: true, height: RETURN_HEIGHT };
  sim.gate = { x: s.x, y: ground + RETURN_HEIGHT + 2, z: s.z, yaw: 0, sky: true, power: 1, closing: false };
}

/** In by one of the other ways (see arrivals.ts): where you stand, toward the thick of them. */
function come(sim: Sim, way: Way, input: Input | null, back = false) {
  const p = sim.player;
  const id = comingBy(way);
  const s = STAFFS[sim.coming!.staff];
  let [x, z, n] = [0, 0, 0];
  for (const u of sim.units) if (u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 30) [x, z, n] = [x + u.x, z + u.z, n + 1];
  const camYaw = n ? Math.atan2(p.x - x / n, p.z - z / n) : p.yaw + Math.PI;
  beginCut(sim, id, cutDef(id)!, s.element, ELEMENT_COLOR_OF[s.element], 0, camYaw, false, s.id);
  const c = sim.cut!;
  p.y = sim.arena.heightAt(p.x, p.z);
  // (Toward all of them, not whoever's nearest: and it takes hold of nobody who won't be thrown.)
  Object.assign(c, { py: p.y, yaw: camYaw + Math.PI, voice: id });
  c.victims = c.victims.filter((v) => !v.big && !v.u.rook && !v.u.look && !v.u.perch);
  if (back) c.t = SHORT[id];
  p.travel = { kind: 'come', t: 0, amount: 0, x0: p.x, z0: p.z, back };
  sim.gate = null;
  sim.witness = null;
  if (input) input.camYaw = camYaw;
}

/** Magacia: step into the guild's portal. It pulls you in, and a 'departed' event follows once you're through. */
export function depart(sim: Sim): boolean {
  const p = sim.player;
  if (!sim.gate || p.travel) return false;
  p.travel = { kind: 'out', t: 0, amount: 0, x0: p.x, z0: p.z };
  return true;
}

/** How many foes crowd round the most beset of your side (within 12 m). */
function clash(sim: Sim): number {
  let most = 0;
  for (const a of sim.units) {
    if (a.team !== 0 || a.state === 'dead') continue;
    let n = 0;
    for (const e of sim.units) if (e.team === 1 && e.state !== 'dead' && Math.abs(e.x - a.x) < 12 && Math.abs(e.z - a.z) < 12 && Math.hypot(e.x - a.x, e.z - a.z) < 12) n++;
    most = Math.max(most, n);
  }
  return most;
}

/** Where to drop you in: beside any one of your side who's hard pressed (or among them all, if nobody's met yet). Whichever
    clash it is, it's a real one, but it isn't always the same: down the middle one time, out on a flank the next. */
function hotSpot(sim: Sim): { x: number; z: number } {
  const beset: { a: Unit; n: number }[] = [];
  let most = 0;
  for (const a of sim.units) {
    if (a.team !== 0 || a.state === 'dead') continue;
    let n = 0;
    for (const e of sim.units) if (e.team === 1 && e.state !== 'dead' && Math.hypot(e.x - a.x, e.z - a.z) < 12) n++;
    if (n === 0) continue;
    // (Not right out by the shore.)
    if (Math.abs(a.x) > sim.arena.halfX - 14) n *= 0.4;
    most = Math.max(most, n);
    beset.push({ a, n });
  }
  // (Any with half as many round them as the most hard pressed, and a friend or two by them.)
  const fit = beset.filter(({ a, n }) => n >= Math.min(3, most) && n >= most * 0.5 && sim.units.filter((u) => u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - a.x, u.z - a.z) < 12).length > 2);
  const from = fit.length ? fit : beset.filter((q) => q.n === most);
  const best = from.length ? from[Math.floor(sim.random() * from.length)].a : null;
  if (best) {
    // Between them and the nearest of their foes.
    let near: Unit | null = null;
    let nd = Infinity;
    for (const e of sim.units) {
      if (e.team !== 1 || e.state === 'dead') continue;
      const d = Math.hypot(e.x - best.x, e.z - best.z);
      if (d < nd) {
        nd = d;
        near = e;
      }
    }
    if (near) return { x: (best.x + near.x) / 2, z: (best.z + near.z) / 2 };
  }
  const allies = sim.units.filter((u) => u.team === 0 && u.state !== 'dead');
  if (!allies.length) return sim.arena.spawns[0];
  const x = allies.reduce((s, u) => s + u.x, 0) / allies.length;
  const z = allies.reduce((s, u) => s + u.z, 0) / allies.length;
  return { x, z: z - 6 };
}

/** Arriving on a contract: the fight starts without you, and a few seconds in a portal tears open in the sky over the
    thick of it and drops you in. */
export function deploy(sim: Sim, stats: BattleStats, loadout: Loadout, ways?: Way[], input: Input | null = null) {
  // (You don't come out of the sky behind somebody you're trying not to be noticed by. You walked.)
  if (sim.battle?.stalk || sim.battle?.night?.kind === 'records') return;
  const p = sim.player;
  p.travel = { kind: 'away', t: 0, amount: 0, x0: p.x, z0: p.z };
  const idle = makeInput();
  // (There's nobody on the King's Stair till you are.)
  const stair = sim.battle?.climb && { x: 0, z: 12 };
  for (let t = 0; t < HEAD_START_MAX && !stair; t += 1 / 30) {
    step(sim, idle, stats, loadout, 1 / 30);
    if (t >= HEAD_START && Math.round(t * 30) % 15 === 0 && clash(sim) >= CLASH) break;
  }
  sim.effects = [];
  const day2 = sim.battle?.siege?.day === 2 ? sim.battle.siege : undefined;
  const hot = stair ?? sim.battle?.cause ?? sim.battle?.night ?? day2 ?? hotSpot(sim);
  const at = freeSpot(sim.arena, hot.x, hot.z, PLAYER_RADIUS);
  const ground = sim.arena.heightAt(at.x, at.z);
  Object.assign(p, { x: at.x, z: at.z, y: ground + DROP_HEIGHT, vy: 0, onGround: false, yaw: Math.PI });
  sim.drops = [at];
  sim.coming = ways && { ways, staff: loadout.staff };
  // (The first time at the King's Stair you're there already: it opens with a look at the place, not at you coming in.)
  if (sim.battle?.climb?.read === 0) {
    Object.assign(p, { y: ground, onGround: true, travel: null });
    sim.gate = null;
    if (input) input.camYaw = 0;
    return;
  }
  if (ways && ways[0] !== 'sky') return come(sim, ways[0], input);
  p.travel = { kind: 'drop', t: 0, amount: 0, x0: at.x, z0: at.z, intro: 0 };
  // (The portal opens part-way through the opening shot.)
  sim.gate = null;
  // Whose eyes it's seen through: one of yours in the thick of it, as near where you'll land as can be.
  let best: Unit | null = null;
  let bd = Infinity;
  for (const u of sim.units) {
    if (u.team !== 0 || u.rook || u.state === 'dead' || u.def.ranged || !u.target || u.target === 'player' || u.target.def.ranged) continue;
    // (Not right under a banner: its pole would cut across the view up at the sky.)
    // Nor under a tree: looking almost straight up, its crown would fill the view.
    const overhead = sim.arena.obstacles.some((o) => !o.broken && o.h >= 2.5 && Math.hypot(o.x - u.x, o.z - u.z) < (o.kind === 'tree' ? 1.5 * o.s : o.r) + 2.5);
    // (And an ordinary soldier, eye to eye with his foe, rather than a towering champion.)
    const d = Math.hypot(u.x - at.x, u.z - at.z) + (sim.battle?.points.some((pt) => Math.hypot(pt.x - u.x, pt.z - u.z) < 8) ? 45 : 0) + (overhead ? 40 : 0) + (u.def.kind === 'soldier' ? 0 : 12);
    if (d < bd && d > 3) {
      bd = d;
      best = u;
    }
  }
  sim.witness = best ? best.uid : null;
  // (On your own there's nobody to see it through the eyes of, nor a fight for him to look up from: it opens at the sky.)
  if (!best) p.travel.intro = LOOK_UP;
  // The shot opens mid-exchange, toe to toe: he's already swinging, his foe's answer follows, then his again (each
  // caught on shield or blade, so sparks fly), all inside the time the shot is on them.
  const foe = best?.target;
  if (best && foe && foe !== 'player') {
    const d = Math.hypot(foe.x - best.x, foe.z - best.z) || 1;
    const gap = 1.7;
    const s = freeSpot(sim.arena, best.x + ((foe.x - best.x) / d) * gap, best.z + ((foe.z - best.z) / d) * gap, 0.45 * foe.def.scale);
    // (His foe sees this first one coming, and has his shield up for it.)
    Object.assign(foe, { x: s.x, z: s.z, y: sim.arena.heightAt(s.x, s.z), yaw: Math.atan2(best.x - s.x, best.z - s.z), target: best, state: 'recover', timer: 0.55, brace: 0.57, stun: 0, dodge: 0, retreat: 0, rally: 0 });
    Object.assign(best, { yaw: Math.atan2(s.x - best.x, s.z - best.z), state: 'windup', timer: 0.45, stun: 0, dodge: 0, retreat: 0, rally: 0 });
    keepClear(sim, [best, foe], 0, true);
    fireball(sim, best, foe);
  }
}

/** Behind the pair the opening shot is on, two more fights are going on; and a ball of fire comes down out of the sky on
    them, and they all dive clear of it. */
const FIRE_FALL = 1.1;
function fireball(sim: Sim, a: Unit, b: Unit) {
  const d = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  const fx = (b.x - a.x) / d;
  const fz = (b.z - a.z) / d;
  // (The way the picture looks past them: see introShot.)
  const wx = (fx + fz) * Math.SQRT1_2;
  const wz = (fz - fx) * Math.SQRT1_2;
  // (Out in the open to the right of them, not behind them.)
  const at = freeSpot(sim.arena, (a.x + b.x) / 2 + wx * 6.8 - wz * 2.9, (a.z + b.z) / 2 + wz * 6.8 + wx * 2.9, 1.5);
  const near = (team: Team) => sim.units.filter((u) => u.team === team && u !== a && u !== b && !u.rook && !u.perch && u.state !== 'dead' && (u.def.kind === 'soldier' || u.def.kind === 'fiend') && Math.hypot(u.x - at.x, u.z - at.z) < 26).sort((p, q) => Math.hypot(p.x - at.x, p.z - at.z) - Math.hypot(q.x - at.x, q.z - at.z));
  const [ours, theirs] = [near(0), near(1)];
  for (let i = 0; i < Math.min(2, ours.length, theirs.length); i++) {
    const s = i ? 1.7 : -1.7;
    for (const [u, t, k] of [[ours[i], theirs[i], -0.8], [theirs[i], ours[i], 0.8]] as [Unit, Unit, number][]) {
      const q = freeSpot(sim.arena, at.x + wz * s + wx * k, at.z - wx * s + wz * k, 0.45 * u.def.scale);
      Object.assign(u, { x: q.x, z: q.z, y: sim.arena.heightAt(q.x, q.z), target: t, retarget: 1.5, state: 'recover', timer: 0.2 + (k > 0 ? 0.5 : 0), yaw: Math.atan2(wx * -k, wz * -k), stun: 0, down: 0, brace: 0, dodge: 0, dodgeCd: 0, retreat: 0, rally: 0 });
    }
  }
  for (const u of sim.units) if (Math.hypot(u.x - at.x, u.z - at.z) < 5) u.dodgeCd = 0;
  const x = at.x + wx * 20;
  const z = at.z + wz * 20;
  const g = 16;
  const rise = sim.arena.heightAt(at.x, at.z) - (sim.arena.heightAt(x, z) + 13);
  sim.projectiles.push({ id: sim.nextId++, team: 1, fromPlayer: false, x, y: sim.arena.heightAt(x, z) + 13, z, vx: (at.x - x) / FIRE_FALL, vy: rise / FIRE_FALL + (g * FIRE_FALL) / 2, vz: (at.z - z) / FIRE_FALL, damage: 12, radius: 3, element: 'fire', size: 1.15, life: FIRE_FALL + 1, over: 1.2, fall: g, owner: 0 });
}

/** How likely each kind is to hop aside from a missile it sees coming (skeletons are nimble; champions and bosses don't bother). */
const DODGE: Partial<Record<UnitKind, number>> = { soldier: 0.3, archer: 0.45, mage: 0.15, fiend: 0.4, spitter: 0.35, brute: 0.12 };
/** Melee fighters spread out: past this many on one foe, the rest look for another. */
const CROWD = 3;

/** Is there a clear line between two spots? Missiles fly about chest high, so rocks and walls block them as well as trunks. */
function clearShot(arena: Arena, x1: number, z1: number, x2: number, z2: number, from?: Obstacle): boolean {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return true;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minZ = Math.min(z1, z2);
  const maxZ = Math.max(z1, z2);
  for (const o of arena.obstacles) {
    // (From up on a tower, only what's as tall gets in the way.)
    if (o.broken || o.h < (from ? 6 : 1.2) || o === from) continue;
    // (Nowhere near the line: skip the sums.)
    if (o.x < minX - o.r || o.x > maxX + o.r || o.z < minZ - o.r || o.z > maxZ + o.r) continue;
    const t = Math.max(0, Math.min(1, ((o.x - x1) * dx + (o.z - z1) * dz) / len2));
    const px = x1 + dx * t - o.x;
    const pz = z1 + dz * t - o.z;
    const r = o.r * 0.85;
    if (px * px + pz * pz < r * r) return false;
  }
  return true;
}

/** Which way to walk towards (dx, dz) without walking into cover: lean round whatever is ahead, on the side already nearer. */
function steer(arena: Arena, u: Unit, dx: number, dz: number, radius: number): [number, number] {
  const d = Math.hypot(dx, dz);
  if (d < 1e-4) return [0, 0];
  const fx = dx / d;
  const fz = dz / d;
  const probe = Math.min(d, 4.5);
  let lean = 0;
  let nearest = Infinity;
  for (const o of coverNear(arena, u.x, u.z)) {
    if (o.broken) continue;
    const ox = o.x - u.x;
    const oz = o.z - u.z;
    const along = ox * fx + oz * fz;
    if (along <= 0 || along > probe + o.r || along > nearest) continue;
    // How far the obstacle sits to the right (+) or left (-) of the path, and how much room is needed to pass it.
    const side = ox * fz - oz * fx;
    const room = o.r + radius + 0.35;
    if (Math.abs(side) >= room) continue;
    nearest = along;
    const away = side > 0.05 ? -1 : side < -0.05 ? 1 : u.uid % 2 ? 1 : -1;
    lean = away * (1.8 - Math.abs(side) / room);
  }
  if (lean === 0) return [fx, fz];
  // Right of the path is (fz, -fx).
  const sx = fx + fz * lean;
  const sz = fz - fx * lean;
  const l = Math.hypot(sx, sz);
  return [sx / l, sz / l];
}

// ---------------------------------------------------------------------------------------------------------------
// Tactics: what each side knows about the whole fight, worked out once a step, so every soldier can act as part of an
// army rather than alone. Where the bulk of each side stands, a rough count of who is where, and how hard you're hitting.

/** A coarse census of the field: how many of each side stand in each square of this size. */
const CELL = 8;
/** Seconds a reinforcement waits at its muster point for company (unless a foe comes close). */
const RALLY_TIME = 6;
/** How many must gather before reinforcements go forward together. */
const RALLY_SIZE = 3;
/** On a front, nobody pushes more than this far ahead of the middle of their own side's line without a foe in reach. */
const LINE_SLACK = 9;
/** Raids: no skeleton runs this far ahead of the pack. */
const PACK_SLACK = 10;

export interface Tactics {
  /** Each side's line: the middle (median) of how far forward its fighters stand, along the field. */
  line: [number, number];
  /** Raids: how far the pack (the middle of them) is from you. */
  pack: number;
  /** Where the bulk of each side is. */
  centre: [{ x: number; z: number }, { x: number; z: number }];
  cells: Map<number, [number, number]>;
  /** Each square's count with the eight round it added in (filled in as it's asked for). */
  about: Map<number, [number, number]>;
  /** Who stands in each of those squares (as of the start of the step), for finding whoever is near a spot. */
  grid: Map<number, Unit[]>;
  /** How many fighters are already toe to toe with each foe (in reach of it): the rest wait their turn round it. */
  engaged: Map<Unit, number>;
  /** Warlords in the middle of winding up a slam (everyone near gets clear). */
  slams: Unit[];
  /** How many of them are after you (and how many may be at once). */
  hunters: number;
  huntCap: number;
  /** The fighters who are after you and near enough to be at it; whose turn it is to come in (the rest go round you and
      wait for one); and how many blows are on their way to you already, of how many at once. */
  ring: Unit[];
  turn: Set<Unit>;
  swings: number;
  swingCap: number;
  /** 0..1: how badly you're doing (your own side look to it). */
  peril: number;
  /** The fight the first drop's opening shot is on (nobody else joins in). */
  duel: [Unit, Unit] | null;
}

const cellKey = (x: number, z: number) => (Math.floor(x / CELL) + 512) * 2048 + Math.floor(z / CELL) + 512;

function median(xs: number[]): number {
  if (!xs.length) return 0;
  xs.sort((a, b) => a - b);
  return xs[xs.length >> 1];
}

export function tactics(sim: Sim): Tactics {
  const cells = new Map<number, [number, number]>();
  const grid = new Map<number, Unit[]>();
  const slams: Unit[] = [];
  const engaged = new Map<Unit, number>();
  const zs: [number[], number[]] = [[], []];
  const sum = [
    { x: 0, z: 0, n: 0 },
    { x: 0, z: 0, n: 0 },
  ];
  const dists: number[] = [];
  const p = sim.player;
  let hunters = 0;
  let swings = 0;
  const ring: Unit[] = [];
  for (const u of sim.units) {
    if (u.state === 'dead') continue;
    const k = cellKey(u.x, u.z);
    const c = cells.get(k) ?? [0, 0];
    c[u.team]++;
    cells.set(k, c);
    const g = grid.get(k);
    if (g) g.push(u);
    else grid.set(k, [u]);
    if (u.def.kind === 'boss' && u.state === 'windup') slams.push(u);
    const t = u.target;
    if (t && t !== 'player' && !u.def.ranged && t.state !== 'dead') {
      const r = u.def.range + t.def.scale * 0.4 + 0.6;
      const dx = t.x - u.x;
      const dz = t.z - u.z;
      if (dx * dx + dz * dz <= r * r) engaged.set(t, (engaged.get(t) ?? 0) + 1);
    }
    if (u.rally > 0 || u.retreat > 0) continue;
    zs[u.team].push(u.z);
    const m = sum[u.team];
    m.x += u.x;
    m.z += u.z;
    m.n++;
    if (u.team === 1) {
      dists.push(Math.hypot(u.x - p.x, u.z - p.z));
      if (u.target === 'player' && !u.def.ranged) {
        hunters++;
        if (u.state === 'windup') swings++;
        if (u.def.kind !== 'boss' && !u.rook && dists[dists.length - 1] < 9) ring.push(u);
      }
    }
  }
  const centre = sum.map((m) => (m.n ? { x: m.x / m.n, z: m.z / m.n } : { x: 0, z: 0 })) as Tactics['centre'];
  // The more harm you do, the more come for you: three at first, up to eight when you're tearing through them.
  // (Past the first jobs they know who's doing it all, and a good many more of them come for you.)
  const huntCap = (sim.fierce ?? 1) > 1 ? Math.min(16, 7 + Math.floor(sim.menace * 2)) : Math.min(8, 3 + Math.floor(sim.menace * 1.2));
  // Two at once, or three, or four: and the next to come in are those who are ready and nearest (so whoever's just had
  // a swing at you gives way to somebody who hasn't).
  const swingCap = 2 + (sim.menace > 1.5 ? 1 : 0) + ((sim.battle?.contract.tier ?? 1) >= 3 ? 1 : 0) + ((sim.keen ?? 0) >= 0.5 ? 1 : 0);
  const due = (u: Unit) => Math.hypot(u.x - p.x, u.z - p.z) + (u.state === 'recover' ? 4 + u.timer * 4 : 0) + (u.stun > 0 || u.down > 0 ? 20 : 0);
  const turn = new Set(ring.length > swingCap + 1 ? [...ring].sort((a, b) => due(a) - due(b)).slice(0, swingCap + 1) : ring);
  const peril = present(p) ? 1 - Math.min(1, p.hp / (sim.worn?.maxHp ?? p.hp)) : 0;
  return { ring, turn, swings, swingCap, peril, line: [median(zs[0]), median(zs[1])], pack: median(dists), centre, cells, about: new Map(), grid, engaged, slams, hunters, huntCap, duel: duel(sim) };
}

/** Roughly how many of a side stand within about a dozen metres of a spot. */
function around(tac: Tactics, team: Team, x: number, z: number): number {
  const cx = Math.floor(x / CELL) + 512;
  const cz = Math.floor(z / CELL) + 512;
  // (Counted once for each square, each step: every soldier weighing up every foe asks this.)
  const key = cx * 2048 + cz;
  let n = tac.about.get(key);
  if (!n) {
    n = [0, 0];
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const c = tac.cells.get((cx + i) * 2048 + cz + j);
        if (c) {
          n[0] += c[0];
          n[1] += c[1];
        }
      }
    tac.about.set(key, n);
  }
  return n[team];
}

/** How far ahead of its own side's line a soldier stands (forward is -z for yours, +z for theirs). */
const aheadOfLine = (tac: Tactics, u: Unit) => (u.team === 0 ? tac.line[0] - u.z : u.z - tac.line[1]);

/** Count the melee fighters already on each foe, so the next one can pick someone less mobbed. */
function crowding(sim: Sim): Map<Unit | 'player', number> {
  const m = new Map<Unit | 'player', number>();
  for (const u of sim.units) if (u.state !== 'dead' && !u.def.ranged && u.target) m.set(u.target, (m.get(u.target) ?? 0) + 1);
  return m;
}

/** Who to fight: nearby, wounded, and dangerous foes first; melee fighters avoid piling onto one; archers want a clear shot. */
function chooseTarget(sim: Sim, u: Unit, stats: BattleStats, crowd: Map<Unit | 'player', number>, tac: Tactics): Unit | 'player' | null {
  const p = sim.player;
  const b = sim.battle!;
  const sight = u.sworn || u.strung ? 16 : u.perch ? 40 : u.def.ranged ? 32 : b.contract.kind === 'raid' && u.team === 1 ? 200 : 22;
  // You're noticed from further off the more harm you're doing.
  const menace = Math.min(12, sim.menace * 2.5);
  let best: Unit | 'player' | null = null;
  let bs = Infinity;
  const consider = (o: Unit | 'player', x: number, z: number, hurt: number, threat: number) => {
    // (Nobody can get at an archer up on a tower with a sword.)
    if (o !== 'player' && o.perch && !u.def.ranged) return;
    const d = Math.hypot(x - u.x, z - u.z);
    if (d > sight + (o === 'player' ? menace * 2 : 0)) return;
    let s = d - threat - Math.max(0, hurt) * 5;
    // (Leave the pair in the opening shot to their own fight.)
    if (tac.duel && o !== 'player' && (o === tac.duel[0] || o === tac.duel[1]) && u !== tac.duel[0] && u !== tac.duel[1]) s += 40;
    if (o === u.target) s -= 3; // don't flit from foe to foe
    // (Everything below only ever counts against a foe: one already no better than the best so far is out.)
    if (s >= bs) return;
    if (!u.def.ranged) {
      const n = (crowd.get(o) ?? 0) - (o === u.target ? 1 : 0);
      // (You can be mobbed by more of them at once when you've made yourself the biggest threat on the field.)
      const cap = o === 'player' ? tac.huntCap : CROWD;
      if (n >= cap) s += (n - cap + 1) * 5;
      // (And rather one nobody is fighting yet than one with no room left round it.)
      if (o !== 'player' && o !== u.target && (tac.engaged.get(o) ?? 0) >= 2) s += 4;
      // Don't wade alone into a knot of them: weigh how many of each side stand round a foe before going for it.
      // (Except you: the hired mage is worth the risk.)
      if (o !== 'player') {
        const odds = around(tac, o.team, x, z) - around(tac, u.team, x, z);
        if (odds > 1) s += (odds - 1) * 2.5;
      }
      // (Over the river, or the other side of a wall: rather someone it can get to.)
      if (s < bs && d > 4 && sim.nav && !sim.nav.clear(u.x, u.z, x, z)) s += 9;
    } else if (!clearShot(sim.arena, u.x, u.z, x, z, u.perch)) s += 8;
    if (s < bs) {
      bs = s;
      best = o;
    }
  };
  const weigh = (o: Unit) => {
    if (o.team === u.team || o.state === 'dead' || o.post || o.look === 'venn') return;
    // (Out of sight: no need for the sums.)
    const dx = o.x - u.x;
    const dz = o.z - u.z;
    if (dx > sight || dx < -sight || dz > sight || dz < -sight) return;
    // (Yours come to your side: whoever's on you is worth going for, and more so the worse you're doing.)
    const saving = u.team === 0 && o.target === 'player' && !u.def.ranged === !o.def.ranged ? 1.5 + 6 * Math.max(0, tac.peril - 0.3) : 0;
    // (No use hitting what somebody else is standing in front of.)
    const shut = b.hunt?.who === o && b.hunt.guards.some((g) => g.state !== 'dead') ? -20 : 0;
    consider(o, o.x, o.z, 1 - o.hp / o.maxHp, saving + shut + (o.torch ? 9 : o.pet ? -2 : o.sworn || o.strung ? 5 : o.def.kind === 'boss' || o.def.kind === 'brute' ? 1.5 : 0));
  };
  if (sight <= 40) {
    // Only the squares of the field within sight.
    const reach = Math.ceil(sight / CELL);
    const ux = Math.floor(u.x / CELL) + 512;
    const uz = Math.floor(u.z / CELL) + 512;
    for (let i = -reach; i <= reach; i++)
      for (let j = -reach; j <= reach; j++) {
        const cell = tac.grid.get((ux + i) * 2048 + uz + j);
        if (cell) for (const o of cell) weigh(o);
      }
  } else for (const o of sim.units) weigh(o);
  // The hired mage is the one they most want dead.
  if (u.team === 1 && seen(p, u)) consider('player', p.x, p.z, 1 - p.hp / stats.maxHp, 3 + menace);
  return best;
}

/** See a missile coming close and, sometimes, hop out of its way. */
/** Off he goes, rolling towards (dx, dz), or as near that way as there's room for: whatever he was doing is dropped. */
function rollAway(sim: Sim, u: Unit, dx: number, dz: number, far = ROLL_FAR) {
  const d = Math.hypot(dx, dz) || 1;
  const r = 0.45 * u.def.scale;
  let best: [number, number] = [dx / d, dz / d];
  let most = -1;
  // (Straight there; or, with a rock or a wall in the way, bent round to one side of it.)
  for (const a of [0, 0.7, -0.7, 1.3, -1.3]) {
    const x = (dx * Math.cos(a) - dz * Math.sin(a)) / d;
    const z = (dx * Math.sin(a) + dz * Math.cos(a)) / d;
    let clear = far;
    for (const o of coverNear(sim.arena, u.x, u.z)) {
      if (o.broken) continue;
      const along = (o.x - u.x) * x + (o.z - u.z) * z;
      if (along > 0 && along - o.r < clear && Math.abs((o.x - u.x) * z - (o.z - u.z) * x) < o.r + r) clear = Math.max(0, along - o.r - r);
    }
    if (clear <= most + 0.4) continue;
    most = clear;
    best = [x, z];
    if (clear >= far) break;
  }
  u.roll = ROLL_TIME;
  u.rollFar = far;
  u.dodge = 0;
  [u.dodgeX, u.dodgeZ] = best;
  u.dodgeCd = 3 + (u.uid % 4) * 0.5;
  u.yaw = Math.atan2(best[0], best[1]);
  u.brace = u.chain = 0;
  if (u.state === 'windup') u.state = 'move';
}
/** Whoever is watching the battle open from the sky sees it at its liveliest. */
const opening = (sim: Sim) => sim.player.travel?.kind === 'drop' && sim.player.travel.intro !== undefined;
/** Who rolls (not champions, nor Warlords: nor a mage in his robes), and how often from something about to come down on
    their heads that they've time to see. */
const rolls = (u: Unit) => u.def.kind === 'soldier' || u.def.kind === 'fiend' || u.def.kind === 'archer' || u.def.kind === 'spitter';
const ROLL_CLEAR = 0.7;
/** A stone (or a ball of fire) on its way down to him, or a Warlord's slam: he throws himself clear. */
function rollClear(sim: Sim, u: Unit, slams: Unit[]) {
  if (u.dodgeCd > 0 || (u.every ?? 1) > 1 || (u.roll ?? 0) > 0 || !rolls(u)) return;
  const from = (x: number, z: number) => {
    const d = Math.hypot(u.x - x, u.z - z);
    if (!opening(sim) && sim.random() >= ROLL_CLEAR) u.dodgeCd = 1.2;
    else rollAway(sim, u, d > 0.1 ? u.x - x : Math.sin(u.uid), d > 0.1 ? u.z - z : Math.cos(u.uid));
  };
  for (const m of sim.projectiles) {
    if (!m.fall) continue;
    // Where it comes down, and when.
    const up = m.y - u.y;
    const t = (m.vy + Math.sqrt(Math.max(0, m.vy * m.vy + 2 * m.fall * up))) / m.fall;
    if (t < 0.12 || t > (m.over ? 0.38 : 0.5)) continue;
    const x = m.x + m.vx * t;
    const z = m.z + m.vz * t;
    if (Math.hypot(u.x - x, u.z - z) < m.radius + 0.6) return from(x, z);
  }
  for (const o of slams) if (o.team !== u.team && o.state === 'windup' && o.timer < 0.42 && Math.hypot(u.x - o.x, u.z - o.z) < 6.6) return from(o.x, o.z);
}
/** You, coming down out of the sky: your own side dive out from under you, and those of theirs quick enough. */
function scatter(sim: Sim) {
  const p = sim.player;
  const tr = p.travel;
  if (tr?.kind !== 'drop' || tr.cleared || p.vy > -15 || p.y - sim.arena.heightAt(p.x, p.z) > -p.vy * 0.5) return;
  tr.cleared = true;
  for (const u of sim.units) {
    const d = Math.hypot(u.x - p.x, u.z - p.z);
    if (d > LAND_RADIUS || u.state === 'dead' || !rolls(u) || u.stun > 0 || u.down > 0 || u.air > 0 || u.uid === sim.witness || sim.random() >= (u.team === 0 ? 0.85 : 0.25)) continue;
    rollAway(sim, u, d > 0.1 ? u.x - p.x : 1, u.z - p.z);
  }
}

function dodgeMissiles(sim: Sim, u: Unit) {
  const skill = DODGE[u.def.kind];
  // (Nor does anyone too far off for you to see it bother.)
  if (!skill || u.dodgeCd > 0 || u.state === 'windup' || (u.every ?? 1) > 1) return;
  for (const m of sim.projectiles) {
    if (m.team === u.team || m.fall) continue;
    const rx = u.x - m.x;
    const rz = u.z - m.z;
    if (rx > 14 || rx < -14 || rz > 14 || rz < -14) continue;
    const v2 = m.vx * m.vx + m.vz * m.vz;
    if (v2 < 1) continue;
    // When it passes closest, and how close.
    const tt = (rx * m.vx + rz * m.vz) / v2;
    if (tt <= 0 || tt > 0.55) continue;
    const mx = rx - m.vx * tt;
    const mz = rz - m.vz * tt;
    if (Math.hypot(mx, mz) > u.def.scale * 0.6 + m.size + 0.5 + m.radius * 0.6) continue;
    u.dodgeCd = 1.2;
    if (sim.random() >= skill) return;
    const vl = Math.sqrt(v2);
    let sx = -m.vz / vl;
    let sz = m.vx / vl;
    if (sx * mx + sz * mz < 0) {
      sx = -sx;
      sz = -sz;
    }
    // (Something with a blast to it, or now and then a plain arrow, he goes right down and over to get clear of.)
    if (rolls(u) && (m.radius > 0 || (u.uid + m.id) % 2 === 0)) {
      rollAway(sim, u, sx, sz);
      return;
    }
    u.dodge = 0.3;
    u.dodgeX = sx;
    u.dodgeZ = sz;
    u.dodgeCd = 2.5 + sim.random() * 1.5;
    return;
  }
}

/** How deep the water that's been left on the field is where someone is; and what's left of their pace in it. (It's your water:
    it's no hindrance to you, nor to whoever's with you.) */
const inFlood = (sim: Sim, u: Unit) => (sim.flood ? floodAt(sim.flood, sim.arena, u.x, u.z) : 0);
const wades = (sim: Sim, u: Unit) => (sim.flood && u.team === 1 ? waded(inFlood(sim, u), u.def.scale) : 1);

/** Walk towards a spot (going round cover), stopping short of it. Returns whether it moved. */
function walk(sim: Sim, u: Unit, gx: number, gz: number, stopAt: number, pace: number, dt: number): boolean {
  const dx = gx - u.x;
  const dz = gz - u.z;
  const d = Math.hypot(dx, dz);
  if (d <= stopAt) return false;
  const radius = 0.45 * u.def.scale;
  // Too far to be sure of going straight: over the bridge, through the gate, round the house (looked at again a few
  // times a second).
  let hx = dx;
  let hz = dz;
  if (sim.nav && d > 5) {
    if (u.wayAt === undefined || sim.time >= u.wayAt || (u.way && Math.hypot(u.way.x - u.x, u.way.z - u.z) < 1.2)) {
      u.wayAt = sim.time + 0.3 + (u.uid % 5) * 0.05;
      const w = u.way ?? { x: 0, z: 0 };
      u.way = !sim.nav.clear(u.x, u.z, gx, gz) && sim.nav.next(u.x, u.z, gx, gz, w) ? w : null;
    }
    if (u.way) (hx = u.way.x - u.x), (hz = u.way.z - u.z);
  }
  // (Wading is slow.)
  const wet = sim.nav && sim.arena.heightAt(u.x, u.z) < -0.3 ? 0.6 : wades(sim, u);
  const quick = u.roused ? 1.2 : 1;
  // (With no foe to mind, at the double: it's a long field.)
  const free = sim.battle && !u.target ? STRIDE : 1;
  const v = u.def.speed * (u.team === 1 && sim.weather?.id === 'snowstorm' ? 1 - WADE : 1) * (u.slow > 0 || (u.tied ?? 0) > sim.time ? 0.5 : 1) * wet * pace * free * quick * dt;
  let [fx, fz] = steer(sim.arena, u, hx, hz, radius);
  if (u.sidestep > 0) {
    // Stuck a moment ago: go round.
    u.sidestep -= dt;
    [fx, fz] = [(-dz / d) * u.sideDir, (dx / d) * u.sideDir];
  }
  const got = moveBody(sim.arena, u, fx * v, fz * v, radius);
  if (got < v * 0.4 && u.sidestep <= 0) {
    u.sidestep = 0.5 + sim.random() * 0.4;
    u.sideDir = sim.random() < 0.5 ? -1 : 1;
  }
  u.yaw = Math.atan2(fx, fz);
  u.moving = true;
  return true;
}

/** Where a unit heads with nobody to fight: with you on a raid; on a front, a banner to take or one of ours to hold. */
const POST = { x: 0, z: 0 };
/** What its company has been told to do. */
function orderOf(b: Battle, u: Unit): Order | undefined {
  const own = b.orders?.[u.team];
  if (!own) return undefined;
  let best = 0;
  for (let i = 1; i < LANES.length; i++) if (Math.abs(LANES[i] - u.lane) < Math.abs(LANES[best] - u.lane)) best = i;
  return own[best];
}
/** How far off a foe is worth breaking off for, by what they've been told to do. */
const LEASH: Record<Order['kind'], number> = { take: 17, push: 22, hold: 13, back: 8, flank: 9 };

function objective(sim: Sim, u: Unit): { x: number; z: number; stopAt: number } {
  const b = sim.battle!;
  const p = sim.player;
  // (Yours, and not the army's: at your side.)
  if (u.sworn || u.strung) return { x: p.x + (u.uid % 2 ? 2.6 : -2.6), z: p.z, stopAt: 2.5 };
  const told = b.contract.kind === 'front' ? orderOf(b, u) : undefined;
  if (told) {
    station(told, u.uid, !!u.def.ranged, POST);
    // (On the banner itself: near enough to it to count.)
    const k = told.kind === 'take' ? 0.6 : 1;
    return { x: told.x + (POST.x - told.x) * k, z: told.z + (POST.z - told.z) * k, stopAt: 1.2 };
  }
  if (b.contract.kind === 'raid') return { x: p.x, z: p.z, stopAt: u.team === 0 ? 5 + (u.uid % 3) * 1.5 : 1 };
  const sign = u.team === 0 ? 1 : -1;
  // One in four guards: the nearest of our banners that's slipping or has foes about.
  if (u.uid % 4 === 0) {
    let bd = Infinity;
    let guard: CapturePoint | null = null;
    for (const pt of b.points) {
      if (pt.owner !== u.team) continue;
      const slipping = pt.progress * sign < 1 || foesBy(sim, pt, u.team, 14);
      const d = Math.hypot(pt.x - u.x, pt.z - u.z);
      if (slipping && d < bd) {
        bd = d;
        guard = pt;
      }
    }
    if (guard) return { x: guard.x + ((u.uid % 5) - 2) * 1.4, z: guard.z + ((u.uid % 3) - 1) * 1.6, stopAt: 1.5 };
  }
  // The nearest banner that isn't ours yet; when we hold them all, their base.
  const base = sim.arena.spawns[u.team === 0 ? 1 : 0];
  let goal = { x: base.x, z: base.z, stopAt: 1.5 };
  let bd = Infinity;
  for (const pt of b.points) {
    if (pt.owner === u.team && Math.abs(pt.progress) >= 1) continue;
    // (Measured mostly along the field, so a company out on a flank goes for the banner that's next up the field.)
    const d = Math.abs(pt.z - u.z) + Math.abs(pt.x - u.x) * 0.3;
    if (d < bd) {
      bd = d;
      goal = { x: pt.x + ((u.uid % 5) - 2) * 1.2, z: pt.z + ((u.uid % 3) - 1) * 1.5, stopAt: 1.5 };
    }
  }
  // Only the company whose stretch of the field the banner stands in goes to take it; the others push up their own
  // stretch level with it, fighting whoever comes up theirs (and so the war is spread across the whole field).
  if (Math.abs(goal.x - u.lane) > 22) goal = { x: u.lane + ((u.uid % 5) - 2) * 1.6, z: goal.z + ((u.uid % 3) - 1) * 2, stopAt: 1.5 };
  return goal;
}

/** How often each kind catches a blow from in front on its shield or blade. */
const PARRY: Partial<Record<UnitKind, number>> = { soldier: 0.35, brute: 0.25, fiend: 0.2 };

/** One fighter's blow landing on another. The striker steps into it; the one struck either catches it (a parry, for
    little harm, and is barely moved) or is rocked back a step. */
/** How long a fighter draws back before a blow. */
const WINDUP_TIME = 0.5;
/** A fight between two soldiers is more than swing, wait, swing. A blow may be the first of two or three (`COMBO`: the
    chance of each further one), the last of three a heavy one that floors whoever it lands on. The one struck at sees
    it coming: he may catch it (PARRY), or hop back so it cuts air (`EVADE`), and either leaves him the opening. And
    between blows they shift round each other rather than stand and wait. */
const COMBO: Partial<Record<UnitKind, number>> = { soldier: 0.38, fiend: 0.3, brute: 0.3 };
const EVADE: Partial<Record<UnitKind, number>> = { soldier: 0.14, fiend: 0.22, archer: 0.3, spitter: 0.2, mage: 0.2 };
/** ...and how often he rolls right out from under a heavy one. */
const ROLL_HEAVY = 0.42;
/** How long each blow takes to land from its start, as a share of the kind's usual windup: plain, quick, heavy, riposte. */
const SWING_TIME = [1, 0.66, 1.3, 0.6];
/** Flat on its back for this long (the last part of it getting up). */
const DOWN_TIME = 1.5;
/** Blows between soldiers come thick and fast, so each counts for less than its figure (the same harm over time as
    when they took turns at a walk). */
const MELEE_PACE = 0.72;
/** How far apart two fighters stand to trade blows, as a share of the striker's reach: room to swing a sword in. */
const FIGHT_AT = 0.76;
/** Who can be knocked flat. */
const floors = (u: Unit) => u.def.kind !== 'boss' && u.def.kind !== 'brute';
/** Swordplay as an exchange rather than two fighters hacking at once: the one struck answers after a beat (sooner if
    it caught the blow, later if it reels), and the striker holds off, guard up, until that answer has come. Returns how
    long the striker should wait before its next blow (0: no exchange, as when the foe was busy with someone else). */
function answer(sim: Sim, u: Unit, t: Unit, parried: boolean): number {
  if (t.state === 'dead' || t.def.ranged || (t.target !== u && t.target !== null) || t.state === 'windup' || t.down > 0 || duelling(sim, u)) return 0;
  // (A blow that lands rocks him back first, see strike: this is the wait after that.)
  const beat = parried ? 0.06 + sim.random() * 0.14 : 0.04 + sim.random() * 0.16;
  t.state = 'recover';
  t.timer = beat;
  t.target = u;
  t.riposte = parried;
  // (The answer: its windup, the blow landing, then a moment to see it land.)
  return beat + (parried ? WINDUP_TIME * SWING_TIME[3] : 0.28 + WINDUP_TIME) + 0.12 + sim.random() * 0.2;
}

function strike(sim: Sim, u: Unit, t: Unit, td: number): number {
  const d = td || 1;
  const dx = (t.x - u.x) / d;
  const dz = (t.z - u.z) / d;
  // (A last half-step into it, if he's at the end of his reach: never so close they're on top of each other.)
  if (td > u.def.range * 0.9) moveBody(sim.arena, u, dx * Math.min(0.3, td - u.def.range * 0.8), dz * Math.min(0.3, td - u.def.range * 0.8), 0.45 * u.def.scale);
  const facing = Math.cos(t.yaw - Math.atan2(u.x - t.x, u.z - t.z)) > 0.5;
  // (The pair in the opening shot: that fight is for show. Two blows caught, shield or blade, then one that lands and
  // rocks him back; neither falls, see damageUnit.)
  const staged = duelling(sim, u) === t;
  // (Whether it's caught was settled as the blow began, see startAttack: he has had his guard up for it since.)
  const caught = staged ? duelCaught(sim, true) : u.fate === 1 && facing && t.state !== 'windup' && t.stun <= 0 && t.down <= 0;
  const heavy = u.swing === 2;
  const last = u.chain <= 0;
  t.brace = 0;
  if (caught) {
    t.guard = 0.45;
    damageUnit(sim, t, u.damage * mightLeft(u) * MELEE_PACE * (heavy ? 0.35 : 0.2), false, 'arrow');
    // (Sparks off the shield, and he's jarred by it: but he doesn't light up white as one cut does. That's for a hit.)
    if (t.state !== 'dead') t.flash = 0;
    moveBody(sim.arena, t, dx * (heavy ? 0.5 : 0.15), dz * (heavy ? 0.5 : 0.15), 0.45 * t.def.scale);
    // (Caught, the rest of what was coming is off: it's the other one's turn.)
    u.chain = 0;
    return answer(sim, u, t, true);
  }
  damageUnit(sim, t, u.damage * mightLeft(u) * (u.roused ? 1.5 : 1) * MELEE_PACE * (heavy ? 1.5 : u.swing === 1 ? 0.8 : 1), false, 'arrow');
  if (t.state === 'dead') {
    // (Cut down: a moment to crow about it, now and then.)
    u.chain = 0;
    if (!staged && sim.random() < 0.4) u.cheer = 0.9;
    return 0;
  }
  if (t.def.kind !== 'boss') moveBody(sim.arena, t, dx * (heavy ? 1.3 : 0.45), dz * (heavy ? 1.3 : 0.45), 0.45 * t.def.scale);
  if (heavy && floors(t) && !duelling(sim, t)) {
    // A heavy one home: flat on his back, and a while getting up.
    t.down = DOWN_TIME;
    t.state = 'move';
    // (And the one who threw it has put everything into it: he's a while gathering himself too, so it's no free kill.)
    return DOWN_TIME - WINDUP_TIME + 0.1;
  }
  // (Rocked back a moment by it: a champion barely, a Warlord not at all.)
  if (t.def.kind !== 'boss' && !duelling(sim, t)) t.stun = Math.max(t.stun, t.def.kind === 'brute' ? 0.12 : 0.28);
  // (More to come: he gets no answer in until it has.)
  return last ? answer(sim, u, t, false) : 0;
}

/** How fast the fight goes while you're on the way in: all but stopped while you hang in the air (slowing into the
    hang over a moment, and picking up again as you dive, rather than snapping either way), and at its own pace
    otherwise, the opening shot included. The soldiers are moved by it and drawn by it (see the scene): a figure
    animated at any other pace than the fight it's in swings in slow motion at blows that have long since landed. */
export function fightPace(sim: Sim): number {
  const tr = sim.player.travel;
  if (tr?.kind !== 'drop' || tr.spin === undefined) return 1;
  const k = tr.spin < 1 ? 1 - smooth(Math.min(1, (tr.spin * SPIN_TIME) / 0.5)) : smooth(Math.min(1, (tr.dive ?? 0) / DIVE_EASE));
  return SPIN_PACE + (1 - SPIN_PACE) * k;
}

/** The opening shot of the first drop is about one fight: the soldier it's seen through and the foe in front of him.
    Until he looks up they stay on each other, and neither falls. Returns the other one of the pair, if u is in it. */
function duelling(sim: Sim, u: Unit, pair = duel(sim)): Unit | null {
  if (!pair) return null;
  return u === pair[0] ? pair[1] : u === pair[1] ? pair[0] : null;
}

/** What comes of the next blow of that fight: two caught, the third (a great overhead one) rolled out from under, and
    the answer to that one gets home; and so on. */
const DUEL = ['caught', 'caught', 'roll', 'lands'] as const;
const duelNext = (sim: Sim) => DUEL[(sim.duelBlows ?? 0) % DUEL.length];
/** Is it one that's caught? `count`: it's landing now, so count it. */
function duelCaught(sim: Sim, count = false): boolean {
  const caught = duelNext(sim) === 'caught';
  if (count) sim.duelBlows = (sim.duelBlows ?? 0) + 1;
  return caught;
}

/** That pair (the soldier, then his foe), while the shot is on them. */
export function duel(sim: Sim, until = LOOK_UP): [Unit, Unit] | null {
  const tr = sim.player.travel;
  if (sim.witness === null || tr?.kind !== 'drop' || tr.intro === undefined || tr.intro >= until) return null;
  const w = sim.units.find((o) => o.uid === sim.witness);
  if (!w || w.state === 'dead' || !w.target || w.target === 'player' || w.target.state === 'dead') return null;
  return [w, w.target];
}

/** The pair in the opening shot fight in a clearing of this radius: in a war of hundreds, the shot would otherwise be
    a wall of backs. Everyone else is kept out of it until the view has gone up to the sky. */
const DUEL_RING = 6.5;
function keepClear(sim: Sim, pair: [Unit, Unit], dt: number, at = false) {
  const cx = (pair[0].x + pair[1].x) / 2;
  const cz = (pair[0].z + pair[1].z) / 2;
  clearRing(sim, cx, cz, DUEL_RING, dt, (u) => u === pair[0] || u === pair[1], at);
}

/** Everyone but those `kept` stands back from a spot. */
function clearRing(sim: Sim, cx: number, cz: number, R: number, dt: number, kept: (u: Unit) => boolean, at = false) {
  for (const u of sim.units) {
    if (u.state === 'dead' || kept(u)) continue;
    const dx = u.x - cx;
    const dz = u.z - cz;
    if (dx > R || dx < -R || dz > R || dz < -R) continue;
    const d = Math.hypot(dx, dz);
    if (d >= R) continue;
    const nx = d > 0.01 ? dx / d : 1;
    const nz = d > 0.01 ? dz / d : 0;
    if (at) {
      // (As the shot opens: stood back at once, wherever there's room.)
      const s = freeSpot(sim.arena, cx + nx * (R + 0.5 + sim.random() * 2.5), cz + nz * (R + 0.5 + sim.random() * 2.5), 0.45 * u.def.scale);
      u.x = s.x;
      u.z = s.z;
      u.y = sim.arena.heightAt(u.x, u.z);
    } else moveBody(sim.arena, u, nx * Math.min(R - d, 7 * dt), nz * Math.min(R - d, 7 * dt), 0.45 * u.def.scale);
  }
}

function startAttack(u: Unit, tx: number, tz: number, windup: number, swing = 0) {
  u.state = 'windup';
  u.swing = swing;
  u.timer = windup * SWING_TIME[swing];
  u.blows++;
  u.fate = 0;
  u.shift = 0;
  u.yaw = Math.atan2(tx - u.x, tz - u.z);
}

/** The stones a spell's put up that are within arm's length of them (`more`), the nearest first. */
const raisedBy = (sim: Sim, u: Unit, more: number) => {
  const off = (o: Obstacle) => Math.hypot(o.x - u.x, o.z - u.z) - o.r - 0.45 * u.def.scale;
  return coverNear(sim.arena, u.x, u.z).filter((o) => o.raised && !o.broken && off(o) < more).sort((a, b) => off(a) - off(b));
};
/** Striking one: a soldier takes a few blows at it, and anything the size of a boss puts its way through in one. */
function hew(sim: Sim, u: Unit, dt: number) {
  const o = u.hew!;
  u.yaw = Math.atan2(o.x - u.x, o.z - u.z);
  if ((u.timer -= dt) > 0) return;
  const huge = u.def.kind === 'boss' || sim.battle?.hunt?.who === u;
  if (!o.broken) {
    for (const q of huge ? raisedBy(sim, u, 1.6) : [o]) damageObstacle(sim, q, huge ? Infinity : Math.max(u.damage, (q.maxHp ?? 0) * 0.25), u.x, u.z, false);
    sim.cues.push({ type: 'sound', id: huge ? 'slam' : 'hit_heavy', x: o.x, z: o.z, reach: 40, vol: huge ? 0.8 : 0.4 });
  }
  u.hew = undefined;
  u.stuck = 0;
  u.state = 'recover';
  u.timer = u.def.rate * 0.6;
}
/** Whoever's walking and getting nowhere (drawn back by a spell as fast as they come on, or up against something) stops
    running on the spot: their feet are planted till they're getting somewhere again. */
function plant(sim: Sim, dt: number) {
  if (dt <= 0) return;
  for (const u of sim.units) {
    const { wasX = u.x, wasZ = u.z } = u;
    [u.wasX, u.wasZ] = [u.x, u.z];
    if (u.state === 'dead' || u.home || (u.every ?? 1) > 1 || u.air > 0 || u.down > 0 || !u.moving) {
      u.gets = 1;
      u.stuck = Math.max(0, (u.stuck ?? 0) - dt);
      continue;
    }
    // (Counted along the way they're going: dragged off backwards isn't getting there. And with nowhere at all to put a
    // foot, it's no better.)
    const own = Math.hypot(u.vx, u.vz);
    const got = own > 0.15 * u.def.speed ? ((u.x - wasX) * u.vx + (u.z - wasZ) * u.vz) / (own * own * dt) : 0;
    const was = u.gets ?? 1;
    u.gets = was + (Math.max(-1, Math.min(1, got)) - was) * Math.min(1, dt * 7);
    if (u.gets < (u.stuck ? 0.5 : 0.3)) {
      u.stuck = Math.min(1, (u.stuck ?? 0) + dt);
      u.moving = false;
      u.vx = u.vz = 0;
    } else u.stuck = 0;
  }
}
/** Hung up his bells: with Whiteout to hand and somebody worth bringing him out for close by, you can hear him. */
const NEAR_HIM = 45;
function distantBells(sim: Sim, stats: BattleStats, loadout: Loadout, dt: number) {
  const p = sim.player;
  const i = loadout.spells.indexOf('whiteout');
  const at = i < 0 || p.spellCd[i] > 0 || p.mana < SPELLS.whiteout.mana * (1 - stats.thrift) || !present(p) ? undefined : sim.units.find((u) => u.team === 1 && u.state !== 'dead' && lord(u) && !beyond(sim, u) && Math.hypot(u.x - p.x, u.z - p.z) < NEAR_HIM);
  if (!at) sim.bells = undefined;
  else if ((sim.bells = (sim.bells ?? 1.2) - dt) <= 0) {
    // (Somewhere behind whoever it's for, and never quite in the same place.)
    const a = Math.atan2(at.x - p.x, at.z - p.z) + (sim.random() - 0.5) * 1.6;
    for (let k = 0; k < 3; k++) sim.pealing = [...(sim.pealing ?? []), { at: sim.time + k * 0.42, x: p.x + Math.sin(a) * 30, z: p.z + Math.cos(a) * 30, vol: 0.34 - k * 0.09 }];
    sim.bells = 15 + sim.random() * 5;
  }
  if (sim.pealing?.length) sim.pealing = sim.pealing.filter((b) => sim.time < b.at || (sim.cues.push({ type: 'sound', id: 'bell', x: b.x, z: b.z, reach: 90, vol: b.vol }), false));
}

/** A soldier's blow at another: which it is (and what's to follow), and what the other will do about it. */
function openAttack(sim: Sim, u: Unit, t: Unit | 'player', tx: number, tz: number) {
  const more = COMBO[u.def.kind] ?? 0;
  // (An answer out of a parry is one quick blow. Otherwise: one, or two, or two and a heavy one to finish.)
  const riposte = u.riposte;
  u.riposte = false;
  u.chain = riposte ? 0 : sim.random() < more ? (sim.random() < 0.45 ? 2 : 1) : 0;
  // (And now and then, from those who throw them, the heavy one on its own: everything behind one great swing.)
  const lone = !riposte && u.chain === 0 && more > 0 && sim.random() < 0.12;
  startAttack(u, tx, tz, WINDUP_TIME, riposte ? 3 : lone ? 2 : 0);
  if (t !== 'player') foresee(sim, u, t);
}

/** The one struck at sees it coming and makes up his mind: guard up to catch it, a hop back out of reach, or neither. */
function foresee(sim: Sim, u: Unit, t: Unit) {
  u.fate = 0;
  if (duelling(sim, u) || t.state === 'dead' || t.state === 'windup' || t.stun > 0 || t.down > 0 || t.air > 0 || (t.frozen ?? 0) > 0 || t.pester) return;
  // (Only one who's looking his way; and a heavy blow is harder to turn, a quick second one harder to see.)
  if (Math.cos(t.yaw - Math.atan2(u.x - t.x, u.z - t.z)) <= 0.5) return;
  const r = sim.random();
  const parry = (PARRY[t.def.kind] ?? 0) * (u.swing === 2 ? 0.6 : u.swing === 1 ? 0.7 : 1);
  // (A great overhead blow he'd sooner be nowhere near.)
  const slip = Math.max(EVADE[t.def.kind] ?? 0, u.swing === 2 && rolls(t) ? ROLL_HEAVY : 0) * (opening(sim) ? 1.6 : 1);
  if (r < parry) {
    u.fate = 1;
    t.brace = u.timer + 0.12;
  } else if (r < parry + slip && t.dodgeCd <= 0) u.fate = 2;
}

/** Whether it's standing there in ice yet (and that much nearer thawing). */
function stillKept(u: Unit, dt: number): boolean {
  if (!((u.kept ?? 0) > 0)) return false;
  u.kept = Math.max(0, u.kept! - dt);
  return u.kept > 0;
}
/** What's been done to your pet: it's burning, or stunned, or down. (The rest of it's in pet.ts.) */
function stepFelt(sim: Sim, u: Unit, dt: number) {
  if (u.state === 'dead') return;
  u.stun = Math.max(0, u.stun - dt);
  u.down = Math.max(0, u.down - dt);
  if (u.burn > 0) {
    u.burn -= dt;
    damageUnit(sim, u, u.burnDps * dt * 0.5, false, 'arcane', true);
  }
}
/** Your pet comes along: nowhere to be seen yet, but on its way. */
export function bringPet(sim: Sim, pet: { kind: PetKind; age: PetAge } | null, stats: BattleStats) {
  const was = sim.pet;
  if (!pet) {
    sim.pet = null;
    return;
  }
  if (was?.kind === pet.kind && was.age === pet.age) return;
  const p = sim.player;
  // (Not where there's an order to things, or somewhere it'd be seen: the exam, the story's own battles.)
  const b = sim.battle;
  if (b && !petsGo(b)) return;
  const m = makeMate(pet.kind, pet.age, was?.x ?? p.x, was?.z ?? p.z);
  // (The same one, only bigger: it's where it was.)
  if (was?.kind === pet.kind) Object.assign(m, { yaw: was.yaw, hidden: was.hidden, high: was.high });
  if (b) {
    const u = spawnUnit(sim, 0, 'soldier', p.x, p.z, 1);
    const n = stage(m);
    u.def = { ...u.def, name: PETS[pet.kind].name, scale: Math.max(0.45, petSize(m) * 0.6), ranged: false, speed: 6 };
    u.maxHp = u.hp = Math.round(stats.maxHp * PET_HP[n]);
    u.sworn = u.pet = true;
    u.element = PET_ELEMENT[pet.kind];
    m.body = u;
    m.hp = u.hp;
  }
  sim.pet = m;
}
const petsGo = (b: Battle) => !(b.exam || b.siege || b.sunder || b.king || b.cause || b.stalk || b.night);
/** There's one in the city waiting to be said hello to. */
export function setWaiting(sim: Sim, kind: PetKind | null) {
  const { arena } = sim;
  arena.stations = arena.stations.filter((s) => s.id !== 'meet');
  if (!kind) {
    sim.meet = null;
    return;
  }
  const hall = HALLS.find((q) => q.school === PET_ELEMENT[kind])!;
  const [hx, hz] = atHour(hall.at, PLAZA.door - 6.5, -3.4);
  const at = freeSpot(arena, hx, hz, 0.8);
  const m = makeMate(kind, 'baby', at.x, at.z);
  Object.assign(m, { stays: true, hidden: false, y: arena.heightAt(at.x, at.z), yaw: Math.atan2(-at.x, -at.z) });
  sim.meet = m;
  arena.stations.push({ id: 'meet', name: `Say hello to the ${PETS[kind].species}`, keeper: PETS[kind].species, x: at.x, z: at.z, rot: 0, color: hall.dye });
}
/** In the Pet Room: everybody that isn't with you (`others`) is there, and whoever's just been swapped has changed places. (Before
    `bringPet`, which has nothing left to do if whoever's coming was in here.) */
export function seatPets(sim: Sim, others: readonly { kind: PetKind; age: PetAge }[], mine: PetKind | null) {
  if (sim.arena.lodge?.place !== 'pets') return;
  const den = (sim.den ??= makeDen());
  const { mine: given } = seat(den, others, sim.pet, mine, sim);
  if (given || (sim.pet && sim.pet.kind !== mine)) sim.pet = given;
}
/** Whichever of them you're having a moment with. */
export const attended = (sim: Sim): Mate | null => sim.den?.guests.find((g) => g.m.watched)?.m ?? sim.pet ?? null;
/** Whichever you've gone up to, in there. */
export const closeTo = (sim: Sim): Mate | null => {
  const { den, pet } = sim;
  if (!den) return null;
  return den.guests.find((g) => g.m.kind === den.close || g.m.watched)?.m ?? (pet && den.close === pet.kind ? pet : null);
};
/** Make a fuss of it (or of one of those in the Pet Room). */
export function fuss(sim: Sim, kind?: PetKind) {
  const g = sim.den?.guests.find((o) => o.m.kind === kind);
  if (g) return void (!g.m.moment && fussOver(g.m, sim));
  const m = sim.pet;
  if (m && !m.moment && !sim.battle && !m.hidden) begin(m, sim, true);
}
/** Given something to eat. */
export function fedPet(sim: Sim, kind: PetKind) {
  const m = sim.pet?.kind === kind ? sim.pet : sim.den?.guests.find((g) => g.m.kind === kind)?.m;
  if (!m || m.hidden) return;
  m.moment = null;
  m.you = null;
  m.act = 'eat';
  m.acts++;
  m.actLeft = 1.8;
  startAct(sim, 'pet.love', PET_ELEMENT[m.kind], { x: m.x, y: m.y + m.high, z: m.z, pow: 0, rad: petSize(m) });
}
function stepPets(sim: Sim, stats: BattleStats, dt: number) {
  const p = sim.player;
  const you = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, moving: Math.hypot(p.vx, p.vz) > 0.4 || !p.onGround || p.casting > 0, here: present(p) && !sim.council && !sim.aloft , hp: p.hp / stats.maxHp, pow: stats.power, eyes: sim.fish ? { x: sim.fish.x, z: sim.fish.z, joy: sim.fish.stage === 'pull' && !!sim.fish.got && sim.fish.got.kind !== 'junk' && sim.fish.t > 0.9 } : undefined };
  const kit: PetKit = {
    move: (m, dx, dz, r) => void moveBody(sim.arena, m, dx, dz, r),
    ground: (x, z) => sim.arena.heightAt(x, z),
    spot: (x, z) => freeSpot(sim.arena, x, z, 0.6),
    // (Nobody that's only standing there, or that somebody else is standing in front of.)
    foes: (x, z, r) => {
      const h = sim.battle?.hunt;
      const shut = h?.who && h.guards.some((g) => g.state !== 'dead') ? h.who : null;
      return sim.units
        .filter((u) => u.team === 1 && u.state !== 'dead' && !u.post && !u.statue && !u.perch && u !== shut && u.rook?.role !== 'still' && u.look !== 'venn' && Math.hypot(u.x - x, u.z - z) < r)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    },
    yours: () => lockedUnit(sim) ?? null,
    act: (id, element, o) => void startAct(sim, id, element, o),
    lure(u, by) {
      if (u.rook || u.def.kind === 'boss' || duelling(sim, u)) return;
      u.target = by;
      u.retarget = 4 + sim.random();
    },
    shield(share) {
      p.shield = Math.max(p.shield, stats.maxHp * share);
      p.shieldTime = Math.max(p.shieldTime, 8);
    },
    mana(share, cool) {
      p.mana = Math.min(stats.maxMana, p.mana + stats.maxMana * share);
      if (cool) p.spellCd.forEach((c, i) => (p.spellCd[i] = Math.max(0, c - cool)));
    },
    heal(share, r) {
      if (p.hp <= 0) return;
      const n = Math.min(stats.maxHp - p.hp, stats.maxHp * share);
      p.hp += n;
      if (r) for (const u of sim.units) if (u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < r) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * share);
    },
    sound: (id, x, z, vol) => void sim.cues.push({ type: 'sound', id, x, z, reach: 30, vol }),
    random: () => sim.random(),
    fell: () => sim.battle && feed(sim.battle, `${PETS[sim.pet!.kind].name} is knocked out for a bit.`),
  };
  const b = sim.battle;
  if (sim.pet) {
    // (Yours waits its turn, while you're seeing to another.)
    if (sim.den && closeTo(sim) && closeTo(sim) !== sim.pet) sim.pet.still = Math.min(sim.pet.still, 1);
    stepMate(sim.pet, kit, you, dt, !!b && !b.result, b?.result === 'victory');
  }
  if (sim.den) stepDen(sim.den, kit, you, dt, sim.pet ?? null);
  const m = attended(sim);
  if (m) {
    // (You turn to it, to make a fuss of it.)
    if (m.you && !b && !m.moment?.[m.beat]?.round) {
      const by = Math.atan2(m.x - p.x, m.z - p.z) - p.yaw;
      if (m.you !== 'perch' && m.you !== 'hat') p.yaw += Math.atan2(Math.sin(by), Math.cos(by)) * (1 - Math.exp(-6 * dt));
    }
  }
  if (sim.meet) stepMate(sim.meet, kit, you, dt, false, false);
}
/** With her about, you're quicker (see `lentBy`). */
function lent(sim: Sim, own: BattleStats): BattleStats {
  const m = sim.pet!;
  const by = lentBy(m, sim.player);
  if (!by) return own;
  if (m.lent?.own === own && m.lent.key === by.hard) return m.lent.stats as BattleStats;
  const stats = { ...own, speed: own.speed * by.fast, rate: own.rate / by.quick, power: own.power * by.hard };
  m.lent = { own, key: by.hard, stats };
  return stats;
}

function stepUnit(sim: Sim, u: Unit, stats: BattleStats, dt: number, crowd: Map<Unit | 'player', number>, tac: Tactics) {
  // (A roll that's caught by something after all is over.)
  if (u.roll && (u.state === 'dead' || u.down > 0 || u.stun > 0 || u.air > 0 || u.vy > 0 || (u.frozen ?? 0) > 0 || u.pester || u.shocked)) u.roll = 0;
  climbOut(u, dt);
  u.flash = Math.max(0, u.flash - dt);
  u.slow = Math.max(0, u.slow - dt);
  if (u.frozen) u.frozen = Math.max(0, u.frozen - dt);
  if (u.kept !== undefined && u.state !== 'dead') u.kept = undefined;
  // (Nothing goes on burning in the rain.)
  if (u.burn > 0 && raining(sim)) u.burn = Math.max(0, u.burn - 4 * dt);
  // (Wading soaks it.)
  if (u.air === 0 && !u.perch && ((sim.nav && sim.arena.heightAt(u.x, u.z) < -0.3) || inFlood(sim, u) > SOAKS || raining(sim))) u.wet = WET_TIME;
  else if (u.wet) u.wet = Math.max(0, u.wet - dt);
  if (u.roused) u.roused = Math.max(0, u.roused - dt);
  if (u.pester) u.pester = u.state === 'dead' ? 0 : Math.max(0, u.pester - dt);
  if (u.shocked && u.state === 'dead') u.shocked = 0;
  if (u.cowed) u.cowed = u.state === 'dead' ? 0 : Math.max(0, u.cowed - dt);
  if (u.strung && u.state !== 'dead' && (u.strung -= dt) <= 0) {
    unstring(u);
    startAct(sim, 'strung.snap', 'shadow', { x: u.x, y: u.y, z: u.z, pow: u.snap ?? 0, targets: [u] });
  }
  u.dodgeCd = Math.max(0, u.dodgeCd - dt);
  u.chargeCd = Math.max(0, u.chargeCd - dt);
  u.regroupCd = Math.max(0, u.regroupCd - dt);
  u.guard = Math.max(0, u.guard - dt);
  u.cheer = Math.max(0, u.cheer - dt);
  u.moving = false;
  if (u.rook && u.team === 1 && !sim.cut) findFeet(u, dt);
  if (fly(sim, u, dt)) return;
  if (u.pet) return stepFelt(sim, u, dt);
  if (u.rook && u.rook.role !== 'ally') {
    if (u.burn > 0) {
      u.burn -= dt;
      damageUnit(sim, u, u.burnDps * dt, true, 'arcane', true);
    }
    u.target = u.rook.role === 'duel' ? 'player' : null;
    if (u.rook.king) {
      // (He's told what to do from king.ts: this is only standing there, and looking at you.)
      const { mark, home } = u.rook;
      // (And he isn't to be shouldered off across the crypt while he's talking.)
      if (u.rook.role === 'still' && !u.rook.clash) Object.assign(u, { x: home.x, z: home.z });
      const turn = Math.atan2(mark.x - u.x, mark.z - u.z) - u.yaw;
      if (u.rook.role === 'still' && !u.rook.clash) u.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 6 * dt);
      Object.assign(u, { y: sim.arena.heightAt(u.x, u.z) + (u.leap ?? 0), down: 0, stun: 0, air: 0, vy: 0 });
      if (u.rook.king === 'shade' && u.state !== 'move' && (u.timer -= dt) <= 0) u.state = 'move';
      return;
    }
    if (u.shocked) return convulse(sim, u, dt);
    // (Swatting: whatever they'd in mind waits. In the middle of something, or up in the air, they see it through first.)
    if (u.pester && u.state === 'move' && !u.leap) {
      flail(sim, u, dt);
      u.y = sim.arena.heightAt(u.x, u.z);
      return;
    }
    if (u.rook.arb) {
      stepArbiter(sim, u, stats, dt);
      return;
    }
    if (rookCasts(sim, u, stats, dt)) return;
    const kit: RookKit = {
      move(who, dx, dz) {
        const k = (who.slow > 0 ? 0.6 : 1) * wades(sim, who);
        moveBody(sim.arena, who, dx * k, dz * k, 0.45);
      },
      hurt: (share, by) => damagePlayer(sim, parOf(by.level).health * share, stats, by, by),
      act: (id, element, o) => void startAct(sim, id, element, o),
      foes: () => sim.units.filter((o) => o.team === 1 && o.state !== 'dead' && !o.home),
      harm(foe, share, by) {
        damageUnit(sim, foe, by.damage * ROOK_ALLY_BLOW * share, false, 'storm');
        if ((foe.state as UnitState) !== 'dead' && foe.def.kind !== 'boss') foe.stun = Math.max(foe.stun, 0.5);
      },
      rap(at) {
        const it = sim.units.find((o) => o.home && Math.hypot(o.home.x - at.x, o.home.z - at.z) < 0.5);
        if (it) it.flash = 0.18;
      },
      put(who, x, z) {
        const s = freeSpot(sim.arena, x, z, 0.6);
        Object.assign(who, { x: s.x, z: s.z, y: sim.arena.heightAt(s.x, s.z) });
      },
    };
    const shown = stepRook(sim, u, dt, kit);
    if (shown && sim.battle?.exam) warn(sim.battle.exam, shown);
    if (shown && sim.battle?.rival) warnRival(sim.battle.rival, shown);
    return;
  }
  stepUnitOnFeet(sim, u, stats, dt, crowd, tac);
}

/** Rooted there, with lightning going through him. */
function convulse(sim: Sim, u: Unit, dt: number) {
  u.shocked = Math.max(0, u.shocked! - dt);
  u.stun = Math.max(0, u.stun - dt);
  u.brace = u.chain = 0;
  u.y = u.perch ? sim.arena.heightAt(u.perch.x, u.perch.z) + (u.perch.perch ?? 3) : sim.arena.heightAt(u.x, u.z);
}

/** Thrown by a special move: up, hanging at the top, and down, carried along; then reeling for a moment. (False if on
 *  the ground.) */
function fly(sim: Sim, u: Unit, dt: number): boolean {
  const arena = sim.arena;
  if (!(u.air > 0 || u.vy > 0)) return false;
  if (u.perch) {
    // (Blown off its tower: it has that much further to fall.)
    u.air = Math.max(u.air, u.y - arena.heightAt(u.x, u.z));
    u.perch = undefined;
  }
  {
    if (u.hang > 0 && u.vy <= 0) {
      u.hang -= dt;
      u.vy = 0;
    } else u.vy -= GRAVITY * (u.vy > 0 ? 1 : FALL_PULL) * dt;
    u.air = Math.max(0, u.air + u.vy * dt);
    if (u.kvx || u.kvz) moveBody(arena, u, u.kvx * dt, u.kvz * dt, 0.45 * u.def.scale);
    const drag = Math.exp(-1.2 * dt);
    u.kvx *= drag;
    u.kvz *= drag;
    u.y = arena.heightAt(u.x, u.z) + u.air;
    if (u.air === 0) {
      u.vy = u.kvx = u.kvz = u.hang = 0;
      // (Down in a heap, and a moment getting up: a champion or a Warlord only staggers.)
      if (u.state !== 'dead') {
        if (floors(u) && !duelling(sim, u)) {
          u.down = Math.max(u.down, DOWN_TIME * 0.8);
          u.state = 'move';
        } else u.stun = Math.max(u.stun, 0.6);
      }
    }
    return true;
  }
}

function stepUnitOnFeet(sim: Sim, u: Unit, stats: BattleStats, dt: number, crowd: Map<Unit | 'player', number>, tac: Tactics) {
  if (u.statue) return;
  if (u.post && u.state !== 'dead') {
    standRound(sim, u, dt);
    return;
  }
  const b = sim.battle!;
  const p = sim.player;
  const arena = sim.arena;
  if (u.state === 'dead') {
    if (stillKept(u, dt)) return;
    if (u.sworn || u.keeper || (u.warden && u.team === 1)) return;
    u.timer -= dt;
    // Fronts send in reinforcements while a side has any left.
    if (u.timer <= 0 && b.contract.kind === 'front' && b.tickets[u.team] > 0 && !(u.team === 1 && b.rival?.last)) {
      const m = laneMuster(sim, u);
      u.perch = undefined;
      u.wayAt = undefined;
      const s = freeSpot(arena, m.x + (sim.random() - 0.5) * 8, m.z + (sim.random() - 0.5) * 6, 0.5 * u.def.scale);
      Object.assign(u, { x: s.x, z: s.z, hp: u.maxHp, state: 'move', timer: 0, slow: 0, burn: 0, target: null, dodge: 0, retreat: 0, fled: false, charge: 0, rally: RALLY_TIME, sacked: false });
      u.y = arena.heightAt(u.x, u.z);
    }
    return;
  }
  if (u.burn > 0) {
    u.burn -= dt;
    damageUnit(sim, u, u.burnDps * dt, true, 'arcane', true);
    if ((u.state as UnitState) === 'dead') return;
  }
  const playerUp = seen(p, u);
  const boss = u.def.kind === 'boss';
  const radius = 0.45 * u.def.scale;
  const done = () => (u.y = arena.heightAt(u.x, u.z));

  // --- Lightning going through him: he can't so much as turn his head.
  if (u.shocked && u.down <= 0) return convulse(sim, u, dt);

  // --- Locusts all over him: nothing else matters till they've gone.
  if (u.pester && u.down <= 0 && u.stun <= 0) {
    flail(sim, u, dt);
    u.y = u.perch ? arena.heightAt(u.perch.x, u.perch.z) + (u.perch.perch ?? 3) : arena.heightAt(u.x, u.z);
    return;
  }

  // --- Up on a tower: it looks for a target, and shoots; and that's all. (Unless something has dragged it off there.)
  if (u.perch && Math.hypot(u.x - u.perch.x, u.z - u.perch.z) > 1.2) u.perch = undefined;
  if (u.perch) {
    u.y = arena.heightAt(u.perch.x, u.perch.z) + (u.perch.perch ?? 3);
    u.retarget -= dt;
    const gone = u.target === 'player' ? !playerUp : !u.target || u.target.state === 'dead';
    if (gone) u.target = null;
    if (u.retarget <= 0) {
      u.retarget = 0.8 + sim.random() * 0.6;
      u.target = chooseTarget(sim, u, stats, crowd, tac);
    }
    if (u.state !== 'move') u.timer -= dt;
    const q = u.target === 'player' ? p : u.target;
    if (q) u.yaw = Math.atan2(q.x - u.x, q.z - u.z);
    if (u.state === 'recover' && u.timer <= 0) u.state = 'move';
    if (u.state === 'move' && q && Math.hypot(q.x - u.x, q.z - u.z) < u.def.range * 1.35 && clearShot(arena, u.x, u.z, q.x, q.z, u.perch)) startAttack(u, q.x, q.z, 0.7);
    else if (u.state === 'windup' && u.timer <= 0) {
      u.state = 'recover';
      u.timer = u.def.rate * (0.8 + sim.random() * 0.8);
      if (q) {
        const d = Math.hypot(q.x - u.x, q.z - u.z) || 1;
        // (Over the rail.)
        const out = u.perch.r + 0.4;
        shoot(sim, u.team, false, { x: u.x + ((q.x - u.x) / d) * out, y: u.y + 1.5, z: u.z + ((q.z - u.z) / d) * out }, { x: q.x, y: q.y + 1.1, z: q.z }, 34, u.damage, 0, 'arrow', 0.16).owner = u.uid;
      }
    }
    return;
  }

  // --- The soldier you arrive through: once he's seen the portal he stands and stares until you're down.
  const intro = p.travel?.kind === 'drop' ? p.travel.intro : undefined;
  // (And so does the foe he was fighting: whatever that is in the sky, it's not a moment for swordplay.)
  const witness = sim.witness !== null && intro !== undefined && intro >= LOOK_UP ? sim.units.find((o) => o.uid === sim.witness) : undefined;
  if (witness && (witness === u || (witness.target === u && !u.def.ranged))) {
    if (u.state !== 'move') u.state = 'move'; // (the swing he was in the middle of is forgotten)
    u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
    return done();
  }

  // --- Knocked reeling, or flat on its back: nothing at all until it passes.
  if (u.down > 0) {
    u.down -= dt;
    u.brace = u.chain = 0;
    return done();
  }
  if (u.stun > 0) {
    u.stun -= dt;
    u.brace = u.chain = 0;
    return done();
  }

  // --- Rolling clear: over and up again, and nothing else.
  rollClear(sim, u, tac.slams);
  if ((u.roll ?? 0) > 0) {
    const k = 1 - u.roll! / ROLL_TIME;
    u.roll = Math.max(0, u.roll! - dt);
    if (u.state === 'recover') u.timer -= dt;
    const v = (rolledFar(1 - u.roll / ROLL_TIME) - rolledFar(k)) * u.rollFar! * (u.slow > 0 ? 0.7 : 1);
    moveBody(arena, u, u.dodgeX * v, u.dodgeZ * v, radius);
    // (Up again, and round to face whoever it was.)
    const at = u.target === 'player' ? p : u.target;
    if (u.roll < ROLL_TIME * 0.14 && at) u.yaw = Math.atan2(at.x - u.x, at.z - u.z);
    return done();
  }

  // --- Guard up for a blow it has seen coming: squared up to whoever is throwing it, and nothing else.
  if (u.brace > 0 && u.state !== 'windup' && !(b.hunt?.who === u && (b.hunt.shut ?? 0) > 0)) {
    u.brace -= dt;
    const at = u.target;
    if (at && at !== 'player' && at.state === 'windup') u.yaw = Math.atan2(at.x - u.x, at.z - u.z);
    else if (!at || at === 'player' || at.state === 'dead') u.brace = 0;
    if (u.state === 'recover') u.timer -= dt;
    return done();
  }

  // --- Lost their nerve: backing off, eyes on you.
  if ((u.daunt ?? 0) > 0 && u.state !== 'windup') {
    u.daunt! -= dt;
    if (u.state === 'recover') u.timer -= dt;
    const d = Math.hypot(u.x - p.x, u.z - p.z) || 1;
    if (d < 13) walk(sim, u, u.x + ((u.x - p.x) / d) * 4, u.z + ((u.z - p.z) / d) * 4, 0, 0.55, dt);
    u.yaw = Math.atan2(p.x - u.x, p.z - u.z);
    return done();
  }

  // --- You're winding up something heavy, and they're in front of it: some of them have the sense not to be.
  if (u.target === 'player' && p.charge > 0.3 && u.state !== 'windup' && rolls(u) && u.dodgeCd <= 0 && (u.every ?? 1) === 1 && (u.uid + p.casts) % 5 < 2) {
    const dx = u.x - p.x;
    const dz = u.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d < 6.5 && (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / d > 0.5) {
      const s = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw) > 0 ? 1 : -1;
      rollAway(sim, u, Math.cos(p.yaw) * s + (dx / d) * 0.6, -Math.sin(p.yaw) * s + (dz / d) * 0.6);
      return done();
    }
  }

  // --- Mid-dodge: a quick hop aside, and nothing else.
  dodgeMissiles(sim, u);
  if (u.dodge > 0) {
    // (No further than the hop is long, however coarsely a far-off soldier's time is counted.)
    const hop = Math.min(dt, u.dodge);
    u.dodge -= dt;
    if (u.state === 'recover') u.timer -= dt;
    const v = u.def.speed * 2.4 * (u.slow > 0 ? 0.6 : 1) * hop;
    moveBody(arena, u, u.dodgeX * v, u.dodgeZ * v, radius);
    u.moving = true;
    return done();
  }

  // --- Told to go somewhere: straight there, whoever's in the way.
  if (u.going) {
    u.target = null;
    if (u.state !== 'move') u.state = 'move';
    if (walk(sim, u, u.going.x, u.going.z, u.going.near, 0.62, dt)) u.moving = true;
    else u.yaw = Math.atan2(u.going.x - u.x, u.going.z - u.z);
    return done();
  }

  // --- The better ones cast.
  if (foeCasts(sim, u, stats, dt)) {
    u.hew = undefined;
    return done();
  }
  // --- What's hunted has ways of its own.
  const h = b.hunt;
  if (h && h.who === u) {
    const busy = stepHunt(sim, h, u, dt, {
      hurt: (share, by) => damagePlayer(sim, parHere(sim).health * share * (h.harm ?? 1), stats, by, by),
      act: (id, o) => void startAct(sim, id, h.def.element, o),
      clear: (x, z) => freeSpot(arena, x, z, 0.5 * u.def.scale),
      hold(sec) {
        if (p.safe <= 0 && !p.travel) p.bound = sec;
      },
      guard(x, z, name) {
        const g = spawnUnit(sim, 1, 'brute', x, z, levelOf(sim), 0.55);
        if (b.climb) Object.assign(g, { hp: Math.round(h.who!.maxHp * 0.045), maxHp: Math.round(h.who!.maxHp * 0.045), damage: h.who!.damage * 0.5, harm: h.who!.harm * 0.5 });
        setLock(sim, g.uid); // (they're who to fight now)
        g.def = { ...g.def, name };
        g.element = h.def.element;
        startAct(sim, 'hunt.mark', h.def.element, { x: g.x, y: g.y, z: g.z, pow: 0 });
        return g;
      },
      away(dx, dz) {
        if (u.def.scale < 2.2 && !h.def.floats) return rollAway(sim, u, dx, dz, ROLL_FAR * 1.25);
        const l = Math.hypot(dx, dz) || 1;
        Object.assign(u, { dodge: 0.3, dodgeX: dx / l, dodgeZ: dz / l, state: 'move', timer: 0, brace: 0 });
      },
    });
    if (busy) {
      u.hew = undefined;
      done();
      // (Up off the ground, in the middle of a jump.)
      u.y += h.high ?? 0;
      return;
    }
  }

  // --- A wall raised against them, and no way round it so far: they go through it.
  if (u.hew && u.state === 'windup') {
    hew(sim, u, dt);
    return done();
  }
  if ((u.stuck ?? 0) > 0.3 && u.state === 'move' && !u.def.ranged) {
    const stone = raisedBy(sim, u, 0.9)[0];
    if (stone) {
      startAttack(u, stone.x, stone.z, WINDUP_TIME);
      u.hew = stone;
      return done();
    }
  }

  // --- The Warlord, half beaten on a raid, calls up the dead.
  if (boss && !u.summoned && b.contract.kind === 'raid' && u.hp < u.maxHp * 0.5) {
    u.summoned = true;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + u.yaw;
      spawnUnit(sim, 1, 'fiend', u.x + Math.sin(a) * 4, u.z + Math.cos(a) * 4);
    }
    effect(sim, 'nova', 'arcane', u.x, u.y + 0.3, u.z, 6, 0.6);
    feed(b, 'The Warlord calls up the dead!');
  }

  // --- Choose who to fight, a couple of times a second.
  u.retarget -= dt;
  const t0 = u.target;
  if (t0 === 'player' ? !playerUp : t0 && t0.state === 'dead') u.target = null;
  const foe = duelling(sim, u, tac.duel);
  if (foe) u.target = foe;
  else if (u.retarget <= 0) {
    // (Those too far off to see look round less often.)
    u.retarget = (0.4 + sim.random() * 0.3) * ((u.every ?? 1) > 1 ? 3 : 1);
    u.target = chooseTarget(sim, u, stats, crowd, tac);
    // On its way somewhere, a company doesn't chase after whoever it sees. (You're another matter.)
    const told = b.contract.kind === 'front' && !boss && u.target && u.target !== 'player' && u.state === 'move' ? orderOf(b, u) : undefined;
    if (told && u.target && u.target !== 'player') {
      const near = Math.hypot(told.x - u.x, told.z - u.z) < 11;
      if (Math.hypot(u.target.x - u.x, u.target.z - u.z) > LEASH[told.kind] * (u.def.ranged ? 1.5 : 1) * (near && told.kind === 'flank' ? 2 : 1)) u.target = null;
    }
  }

  const t = u.target;
  const tx = t === 'player' ? p.x : t ? t.x : 0;
  const tz = t === 'player' ? p.z : t ? t.z : 0;
  const reach = u.def.range + (t && t !== 'player' ? t.def.scale * 0.4 : 0);
  const td = t ? Math.hypot(tx - u.x, tz - u.z) : Infinity;

  let hold = 0;
  if (u.state === 'windup') {
    u.timer -= dt;
    if (t) u.yaw = Math.atan2(tx - u.x, tz - u.z);
    if (t && !u.def.ranged && !boss && t !== 'player') {
      // A blow is thrown stepping in, not from where one happened to be standing.
      if (td > reach * FIGHT_AT) {
        const v = Math.min(td - reach * FIGHT_AT, u.def.speed * 0.7 * (u.slow > 0 ? 0.5 : 1) * dt);
        moveBody(arena, u, ((tx - u.x) / td) * v, ((tz - u.z) / td) * v, radius);
        u.moving = true;
      }
      // (And the one who means to slip it goes just as it comes in.)
      const pair = duelling(sim, u, tac.duel) === t;
      const over = (pair ? duelNext(sim) === 'roll' : u.swing === 2 || (t.uid + t.blows) % 3 === 1) && rolls(t);
      if ((pair ? over : u.fate === 2 && over) && u.fate !== 3 && u.timer < 0.3 && (t.roll ?? 0) <= 0 && t.dodge <= 0 && t.state !== 'windup' && t.stun <= 0 && t.down <= 0) {
        // Down and out from under it, off to one side, and it hits the ground where he was.
        u.fate = 3;
        u.chain = 0;
        const bx = (t.x - u.x) / (td || 1);
        const bz = (t.z - u.z) / (td || 1);
        // (In the opening shot, across the front of the picture.)
        const s = pair ? -1 : t.uid % 2 ? 1 : -1;
        rollAway(sim, t, bz * s + bx * 0.45, -bx * s + bz * 0.45, pair ? 2.5 : ROLL_FAR * 0.85);
        if (pair) sim.duelBlows = (sim.duelBlows ?? 0) + 1;
      } else if (!over && u.fate === 2 && u.timer < 0.17 && t.dodge <= 0 && t.state !== 'windup' && t.stun <= 0 && t.down <= 0) {
        u.fate = 3;
        const side = (t.uid + t.blows) % 3 === 0 ? (t.uid % 2 ? 0.8 : -0.8) : 0;
        const bx = (t.x - u.x) / (td || 1);
        const bz = (t.z - u.z) / (td || 1);
        const n = Math.hypot(bx - bz * side, bz + bx * side) || 1;
        t.dodge = 0.11;
        t.dodgeX = (bx - bz * side) / n;
        t.dodgeZ = (bz + bx * side) / n;
        t.dodgeCd = 2.2 + sim.random() * 1.5;
        t.yaw = Math.atan2(u.x - t.x, u.z - t.z);
        // (Slipped: the opening is his.)
        if (t.state === 'recover') t.timer = Math.min(t.timer, 0.35);
        u.chain = 0;
      }
    }
    if (u.timer <= 0) {
      if (t) {
        if (u.def.ranged) {
          // Lead a moving soldier a little; the shot is quick enough that you have to keep moving to slip it.
          // (Those who've been at it a while shoot in pairs: one at where you are, and one at where you're going.)
          const lead = t === 'player' ? 0 : (td / 32) * 0.6;
          const at = t === 'player' ? ((b.contract.tier >= 3 || (sim.keen ?? 0) >= 0.5) && u.uid % 2 ? bound(sim, (td / 32) * 0.8) : p) : { x: tx + t.vx * lead, z: tz + t.vz * lead };
          const ax = at.x;
          const az = at.z;
          const from = { x: u.x, y: u.y + 1.3 * u.def.scale, z: u.z };
          const to = { x: ax, y: (t === 'player' ? p.y : t.y) + 1.1, z: az };
          shoot(sim, u.team, false, from, to, 32, u.damage, 0, u.def.kind === 'spitter' ? 'spit' : u.def.kind === 'mage' ? 'arcane' : 'arrow', u.def.kind === 'mage' ? 0.26 : 0.16).owner = u.uid;
        } else if (boss) {
          burst(sim, u.team, false, u.x, u.y + 0.3, u.z, 6, u.damage, 'fire', stats, { by: u });
        } else if (td < reach + 0.8 && u.fate !== 3 && (t === 'player' || (t.roll ?? 0) <= 0)) {
          if (t === 'player') damagePlayer(sim, u.harm, stats, u, u);
          else hold = strike(sim, u, t, td);
        } else u.chain = 0; // (cut air: out of reach by now, or slipped)
        // One blow into the next, while there's more to come and somebody still there to take it.
        if (u.chain > 0 && t !== 'player' && t.state !== 'dead' && !duelling(sim, u, tac.duel)) {
          u.chain--;
          startAttack(u, tx, tz, WINDUP_TIME, u.chain === 0 && u.swing === 1 ? 2 : 1);
          foresee(sim, u, t);
          return;
        }
      }
      u.chain = 0;
      u.state = 'recover';
      // (Give or take a little, so a fight isn't two fighters swinging in time with each other.)
      u.timer = u.def.rate * (boss && u.team === 1 ? 1 - 0.3 * (sim.keen ?? 0) : 1) * (u.slow > 0 ? 1.5 : 1) * (u.roused ? 0.6 : 1) * (0.6 + sim.random() * 0.8);
      if (hold) u.timer = Math.max(u.timer * 0.6, hold);
      // The pair in the opening shot trade blows in turn, briskly: the one struck comes straight back (a beat later
      // if it landed), and the one who struck holds until that answer has come.
      const partner = duelling(sim, u, tac.duel);
      if (partner) {
        u.timer = WINDUP_TIME + 0.55;
        if (partner.state !== 'windup') {
          // (A beat first, for the blow to be seen going through and what it did to him: then his answer.)
          partner.state = 'recover';
          partner.timer = partner.guard > 0.3 ? 0.14 : 0.26;
          // (Rolled clear of it: he comes up off the ground and straight back in, before the other's sword is free.)
          if ((partner.roll ?? 0) > 0) {
            partner.timer = partner.roll! + 0.02;
            u.timer = 1.7;
          }
        }
      }
    }
    return;
  }
  if (u.state === 'recover') {
    u.timer -= dt;
    if (u.timer <= 0) u.state = 'move';
  }
  // The pair in the opening shot: a set piece. They close on each other and strike in turn, never both at once.
  if (foe && u.state === 'move' && !u.def.ranged) {
    u.yaw = Math.atan2(tx - u.x, tz - u.z);
    if (td > reach) walk(sim, u, tx, tz, 0, 1, dt);
    else if (foe.state !== 'windup') {
      startAttack(u, tx, tz, WINDUP_TIME, duelNext(sim) === 'roll' ? 2 : 0);
      // (One he's to catch, he sees coming: his shield is up before it lands, not after.)
      if (duelCaught(sim)) foe.brace = u.timer + 0.12;
    }
    return done();
  }
  const ready = u.state === 'move';

  // --- A boss charge: barrel in, and slam on arrival.
  if (u.charge > 0) {
    u.charge -= dt;
    if (!t || td <= reach + 0.3 || u.charge <= 0) {
      u.charge = 0;
      u.chargeCd = 6 + sim.random() * 3;
      if (t && td <= reach + 1.5) startAttack(u, tx, tz, 0.45);
    } else walk(sim, u, tx, tz, 0, 2.4, dt);
    return done();
  }

  // --- Clear out of a Warlord's slam.
  for (const o of tac.slams) {
    if (o.team === u.team || o.state !== 'windup') continue;
    const d = Math.hypot(u.x - o.x, u.z - o.z);
    if (d < 7.5 && d > 0.01) {
      walk(sim, u, u.x + ((u.x - o.x) / d) * 4, u.z + ((u.z - o.z) / d) * 4, 0, 1.2, dt);
      return done();
    }
  }

  // --- Badly hurt on a front: some fall back towards their lines to catch their breath, once.
  // (Neither of the pair in the opening shot, though: that fight stays where it's being looked at.)
  if (!foe && b.contract.kind === 'front' && !boss && !u.sworn && !u.strung && !u.fled && u.hp < u.maxHp * 0.3 && u.uid % 2 === 0 && td < 8) {
    u.fled = true;
    u.retreat = 3 + sim.random() * 1.5;
  }
  if (u.retreat > 0 && !foe) {
    u.retreat -= dt;
    u.hp = Math.min(Math.max(u.hp, u.maxHp * 0.5), u.hp + u.maxHp * 0.06 * dt);
    // (Falling back to catch their breath: to the muster point. Cut off: to the thick of their own side.)
    // (On a front, the line in its own company's stretch of the field.)
    const m = u.regroupCd > 0 && b.contract.kind === 'front' ? { x: u.lane, z: tac.line[u.team] } : laneMuster(sim, u);
    walk(sim, u, m.x, m.z, 2, 1.1, dt);
    return done();
  }

  // --- Fresh reinforcements wait at the muster point for a few more, then go forward together (unless a foe comes close).
  if (u.rally > 0) {
    u.rally -= dt;
    if ((t && td < 10) || around(tac, u.team, u.x, u.z) >= RALLY_SIZE + 1) u.rally = 0;
    else {
      const m = laneMuster(sim, u);
      walk(sim, u, m.x + ((u.uid % 5) - 2) * 1.6, m.z + ((u.uid % 3) - 1) * 1.6, 1.2, 0.8, dt);
      return done();
    }
  }

  // --- Cut off: hurt, with foes all round and no friends near? Pull back to the bulk of its side before it's swamped.
  if (!foe && !boss && !u.sworn && !u.strung && u.regroupCd === 0 && u.hp < u.maxHp * 0.6 && around(tac, u.team, u.x, u.z) <= 1 && around(tac, u.team === 0 ? 1 : 0, u.x, u.z) + (u.team === 1 && playerUp && Math.hypot(p.x - u.x, p.z - u.z) < 12 ? 1 : 0) >= 3) {
    u.regroupCd = 8;
    u.retreat = 1.8;
  }

  if (!t) {
    const g = objective(sim, u);
    // Keep the line: well ahead of the rest of its side, with nobody to fight, it eases off and lets them catch up.
    const pace = b.contract.kind === 'front' && aheadOfLine(tac, u) > LINE_SLACK ? 0.3 : 1;
    walk(sim, u, g.x, g.z, g.stopAt, pace, dt);
    return done();
  }

  if (u.def.ranged) {
    // --- Archers and bone mages: keep their distance, find a clear line, shoot, and shift about between shots.
    const shot = td <= u.def.range && clearShot(arena, u.x, u.z, tx, tz);
    if (ready && shot) {
      startAttack(u, tx, tz, 0.7);
      return done();
    }
    // Anyone with a blade close by? Back off.
    let fx = 0;
    let fz = 0;
    let close = Infinity;
    // (Only those within a couple of squares matter: further off than that, a blade is no worry yet.)
    const ux = Math.floor(u.x / CELL) + 512;
    const uz = Math.floor(u.z / CELL) + 512;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const cell = tac.grid.get((ux + i) * 2048 + uz + j);
        if (!cell) continue;
        for (const o of cell) {
          if (o.team === u.team || o.state === 'dead' || o.def.ranged) continue;
          const d = Math.hypot(o.x - u.x, o.z - u.z);
          if (d < close) {
            close = d;
            fx = o.x;
            fz = o.z;
          }
        }
      }
    if (u.team === 1 && playerUp && Math.hypot(p.x - u.x, p.z - u.z) < Math.min(close, 4)) {
      close = Math.hypot(p.x - u.x, p.z - u.z);
      fx = p.x;
      fz = p.z;
    }
    const side = Math.sin(sim.time * 0.7 + u.uid * 1.7) > 0 ? 1 : -1;
    const px = (-(tz - u.z) / (td || 1)) * side;
    const pz = ((tx - u.x) / (td || 1)) * side;
    // Archers keep behind their own fighters: too far out in front with a foe in range, they drop back.
    const exposed = b.contract.kind === 'front' && aheadOfLine(tac, u) > 2 && close < 14;
    if (exposed && !shot) {
      walk(sim, u, u.x, u.z + (u.team === 0 ? 4 : -4), 0, 0.9, dt);
      u.yaw = Math.atan2(tx - u.x, tz - u.z);
      return done();
    }
    if (close < 5) {
      const d = close || 1;
      walk(sim, u, u.x + ((u.x - fx) / d) * 3 + px, u.z + ((u.z - fz) / d) * 3 + pz, 0, 1, dt);
    } else if (td > u.def.range * 0.9) walk(sim, u, tx, tz, 0, 1, dt);
    else if (!shot) walk(sim, u, u.x + px * 3, u.z + pz * 3, 0, 0.9, dt); // step out from behind cover
    else if (td < u.def.range * 0.4) walk(sim, u, u.x - ((tx - u.x) / td) * 3, u.z - ((tz - u.z) / td) * 3, 0, 0.8, dt);
    else walk(sim, u, u.x + px * 2, u.z + pz * 2, 0, 0.45, dt); // shuffle sideways while reloading
    u.yaw = Math.atan2(tx - u.x, tz - u.z);
    return done();
  }

  // --- Fighters: close in from an angle so a crowd fans out round its foe, and strike when in reach.
  // (But not into a blow that's already on its way to him: he sees that one out first, and then it's his turn. It's
  // two fighters hacking at each other at the same moment that makes a fight look like nobody's in it.)
  // --- After you, and not his turn: round you with the rest of them, apart, eyes on you, till it is. So they come at you
  // two or three at a time and from every side, not all from the front in a heap.
  if (t === 'player' && !boss && (u.every ?? 1) === 1 && tac.ring.length > 2 && td < 9) {
    const mine = tac.turn.has(u) && !(u.state === 'recover' && u.timer > 0.5);
    if (!mine || (ready && td <= reach && tac.swings >= tac.swingCap)) {
      const at = Math.atan2(u.x - p.x, u.z - p.z);
      let push = 0;
      for (const o of tac.ring) {
        if (o === u) continue;
        const off = Math.atan2(o.x - p.x, o.z - p.z) - at;
        const da = Math.atan2(Math.sin(off), Math.cos(off));
        if (Math.abs(da) < 1) push -= (da === 0 ? (u.uid > o.uid ? 1 : -1) : Math.sign(da)) * (1 - Math.abs(da));
      }
      const round = at + Math.max(-0.9, Math.min(0.9, push * 0.7));
      // (And further off while there's something heavy coming.)
      const far = reach + 1.9 + (u.uid % 3) * 0.45 + (p.charge > 0.2 ? 1.6 : 0);
      walk(sim, u, p.x + Math.sin(round) * far, p.z + Math.cos(round) * far, 0.45, 0.8, dt);
      u.yaw = Math.atan2(tx - u.x, tz - u.z);
      return done();
    }
  }
  const theirs = !boss && t !== null && t !== 'player' && t.state === 'windup' && t.target === u && !t.def.ranged && (u.every ?? 1) === 1;
  if (ready && td <= reach && !theirs) {
    if (boss) startAttack(u, tx, tz, 1.2);
    else {
      openAttack(sim, u, t, tx, tz);
      if (t === 'player') tac.swings++;
    }
    return done();
  }
  if (boss && ready && td > 6 && td < 18 && u.chargeCd === 0) {
    u.charge = 1.6;
    return done();
  }
  // Already as many on that foe as can get at it: wait a step back, round it, for a turn (rather than shoving into a
  // scrum), squared up to it; looking round meanwhile for someone else to fight.
  if (t && t !== 'player' && !boss && td > reach + 0.3) {
    const room = t.def.kind === 'brute' || t.def.kind === 'boss' ? 3 : 2;
    if ((tac.engaged.get(t) ?? 0) >= room) {
      const ring = reach + 2.2;
      const bearing = Math.atan2(u.x - tx, u.z - tz) + ((u.uid % 7) - 3) * 0.12;
      if (td < ring - 0.4) walk(sim, u, u.x + ((u.x - tx) / td) * 2, u.z + ((u.z - tz) / td) * 2, 0, 0.5, dt);
      else if (td > ring + 1.5) walk(sim, u, tx + Math.sin(bearing) * ring, tz + Math.cos(bearing) * ring, 0.4, 1, dt);
      u.yaw = Math.atan2(tx - u.x, tz - u.z);
      if (u.retarget > 0.25) u.retarget = 0.25;
      return done();
    }
  }
  // Aim a little ahead of a foe on the move.
  const lead = Math.min(0.5, td / (u.def.speed * 2));
  const ax = tx + (t === 'player' ? 0 : t.vx * lead);
  const az = tz + (t === 'player' ? 0 : t.vz * lead);
  if (td > reach + 4) {
    // Raids: the dead come as a pack, not one at a time (the quickest wait for the rest).
    const runaway = b.contract.kind === 'raid' && u.team === 1 && t === 'player' && td > 14 && tac.pack - td > PACK_SLACK;
    walk(sim, u, ax, az, reach * 0.9, runaway ? 0.35 : 1, dt);
  } else if (td <= reach) {
    // In reach, between blows: squared up to them, waiting for the next opening. A step back if they're right on top
    // of it; and now and then one quick step to the side, eyes on the foe, looking for a way in (a single step, feet
    // planted again after it: not jogging round each other).
    const nx = (tx - u.x) / (td || 1);
    const nz = (tz - u.z) / (td || 1);
    if (td < reach * (FIGHT_AT - 0.14)) {
      moveBody(arena, u, -nx * u.def.speed * 0.4 * dt, -nz * u.def.speed * 0.4 * dt, radius);
      u.moving = true;
    } else if (!boss && t !== 'player' && (u.every ?? 1) === 1) {
      if (u.shift > 0) {
        u.shift -= dt;
        if (u.shift <= 0) u.shift = -2;
        // (Round them, and easing out towards arm's length if it has got in close.)
        const out = td < reach * FIGHT_AT ? -0.5 : 0;
        const v = u.def.speed * 0.42 * (u.slow > 0 ? 0.5 : 1) * dt;
        const got = moveBody(arena, u, (-nz * u.shiftDir + nx * out) * v, (nx * u.shiftDir + nz * out) * v, radius);
        if (got < v * 0.4) u.shiftDir = -u.shiftDir;
        u.moving = true;
      } else if (u.shift > -1 && u.state === 'recover' && u.timer > 0.45) {
        // (Once in a pause, perhaps; then feet planted until the next.)
        u.shift = sim.random() < 0.4 ? Math.min(u.timer - 0.25, 0.22 + sim.random() * 0.16) : 0;
        if (u.shift > 0 && sim.random() < 0.4) u.shiftDir = -u.shiftDir;
        if (u.shift <= 0) u.shift = -2;
      } else if (u.state !== 'recover') u.shift = 0;
    }
    u.yaw = Math.atan2(tx - u.x, tz - u.z);
  } else {
    const bearing = Math.atan2(u.x - tx, u.z - tz) + ((u.uid % 5) - 2) * 0.35;
    walk(sim, u, tx + Math.sin(bearing) * reach * 0.75, tz + Math.cos(bearing) * reach * 0.75, 0.2, 1, dt);
    if (td <= reach + 1) u.yaw = Math.atan2(tx - u.x, tz - u.z);
  }
  done();
}

const tended = (u: Unit) => !!u.tends || u.down > WOUNDED / 2;
/** Bodies don't stand inside each other. */
function separate(sim: Sim, grid: Map<number, Unit[]>) {
  // Each against those in its own square of the field and the ones round it (not against everyone on it).
  const tick = sim.tick;
  for (const a of sim.units) {
    // (Those who sat this step out haven't moved: nothing to untangle, unless a neighbour walked into them.)
    if (a.perch || a.state === 'dead' || a.stepped !== tick) continue;
    const ax = Math.floor(a.x / CELL) + 512;
    const az = Math.floor(a.z / CELL) + 512;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = grid.get((ax + i) * 2048 + az + j);
        if (!cell) continue;
        for (const c of cell) {
          // (Each pair once.)
          if (c === a || c.perch || c.state === 'dead' || (c.uid < a.uid && c.stepped === tick)) continue;
          const dx = c.x - a.x;
          const dz = c.z - a.z;
          const min = (a.def.scale + c.def.scale) * 0.72; // (elbow room: a battle line, not a scrum)
          if (dx > min || dx < -min || dz > min || dz < -min) continue;
          const d = Math.hypot(dx, dz);
          if (d >= min || d < 1e-4) continue;
          // (Somebody lying hurt isn't to be shoved along the ground, nor whoever's seeing to them: it's the other who goes round.)
          const [ha, hc] = [tended(a), tended(c)];
          if (ha && hc) continue;
          const push = min - d;
          if (!ha) moveBody(sim.arena, a, (-dx / d) * push * (hc ? 1 : 0.5), (-dz / d) * push * (hc ? 1 : 0.5), 0.45 * a.def.scale);
          if (!hc) moveBody(sim.arena, c, (dx / d) * push * (ha ? 1 : 0.5), (dz / d) * push * (ha ? 1 : 0.5), 0.45 * c.def.scale);
        }
      }
  }
}

/** What a missile is touching where it is now: the ground, a piece of cover, a body, or you. */
function missileHits(sim: Sim, m: Projectile): [Unit | 'player' | 'world' | null, Obstacle | null] {
  const p = sim.player;
  if (m.y <= sim.arena.heightAt(m.x, m.z)) return ['world', null];
  for (const o of coverNear(sim.arena, m.x, m.z)) {
    if (o.broken || (o.raised && m.team === 0)) continue;
    // (Nowhere near it: skip the sums. Working out the ground's height under every piece of cover for every missile,
    // every step, was most of what a battle cost.)
    const far = o.kind === 'tree' ? 1.5 * o.s : o.r;
    if (o.x - m.x > far || m.x - o.x > far || o.z - m.z > far || m.z - o.z > far) continue;
    // A tree's leafy crown is wider than its trunk.
    const g = sim.arena.heightAt(o.x, o.z);
    const reach = o.kind === 'tree' && m.y > g + 2.2 * o.s ? 1.5 * o.s : o.r * 0.85;
    if (Math.abs(o.x - m.x) < reach && Math.abs(o.z - m.z) < reach && m.y < g + o.h && Math.hypot(o.x - m.x, o.z - m.z) < reach) return ['world', o];
  }
  const touches = (u: Unit) => {
    if (u.team === m.team || u.state === 'dead' || (!m.fromPlayer && (u.roll ?? 0) > 0.1) || m.pierce?.includes(u.uid)) return false;
    const r = u.def.scale * 0.6 + m.size;
    return Math.abs(u.x - m.x) < r && Math.abs(u.z - m.z) < r && m.y > u.y - 0.2 && m.y < u.y + u.def.scale * 2.1;
  };
  const grid = sim.grid;
  if (grid) {
    // (Only whoever stands in the squares round it.)
    const mx = Math.floor(m.x / CELL) + 512;
    const mz = Math.floor(m.z / CELL) + 512;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const cell = grid.get((mx + i) * 2048 + mz + j);
        if (cell) for (const u of cell) if (touches(u)) return [u, null];
      }
  } else for (const u of sim.units) if (touches(u)) return [u, null];
  if (m.team === 1 && present(p) && !p.shade) {
    if (isShut(p.lattice)) {
      // (The ball stops it at its skin, whoever inside it was meant for.)
      if (Math.hypot(p.x - m.x, p.y + BALL_UP - m.y, p.z - m.z) < BALL + m.size * 0.5) return ['player', null];
    } else if (Math.hypot(p.x - m.x, p.z - m.z) < (latticeUp(p.lattice) ? PLATE_OUT : 0.6 + m.size) && m.y > p.y - 0.2 && m.y < p.y + 2.2) return ['player', null];
  }
  return [null, null];
}

function stepProjectiles(sim: Sim, stats: BattleStats, dt: number) {
  for (const m of sim.projectiles) {
    // (What a heavy blow looses is as heavy.)
    heavy = !!m.heavy;
    m.life -= dt;
    if (m.fall) m.vy -= m.fall * dt;
    if (m.seek) home(sim, m, dt);
    if (m.spell === 'arcaneorb') lash(sim, m, dt);
    if (m.cleave) furrow(sim, m, dt);
    // In short hops (half a unit at most), so a fast missile can't skip through a thin trunk or a body on a slow frame.
    const hops = Math.max(1, Math.ceil((Math.hypot(m.vx, m.vy, m.vz) * dt) / 0.5));
    let hit: Unit | 'player' | 'world' | null = null;
    let struck: Obstacle | null = null;
    for (let hop = 0; hop < hops && !hit; hop++) {
      m.x += (m.vx * dt) / hops;
      m.y += (m.vy * dt) / hops;
      m.z += (m.vz * dt) / hops;
      if (m.cleave) {
        // Once it's down near the ground it runs along it, up hill and down.
        const floor = sim.arena.heightAt(m.x, m.z) + SLICE_HIGH;
        if (m.y - floor < 1.5) {
          m.y = floor;
          m.vy = 0;
        }
      }
      [hit, struck] = m.over && m.life > m.over ? [null, null] : missileHits(sim, m);
      if (m.cleave && struck && struck.hp !== undefined) {
        damageObstacle(sim, struck, Infinity, m.x - m.vx, m.z - m.vz);
        hit = struck = null;
      }
      if (hit === 'player' && deflect(sim, m)) break;
      if (hit && hit !== 'player' && hit !== 'world' && m.pierce) {
        // Goes straight through, marking each foe it cuts.
        damageUnit(sim, hit, m.damage, m.fromPlayer, m.element);
        m.pierce.push(hit.uid);
        if (m.spell) startAct(sim, `${m.spell}.hit`, m.element as Element, { x: hit.x, y: m.y, z: hit.z, yaw: Math.atan2(m.vx, m.vz), pow: m.damage, targets: [hit] });
        hit = null;
      }
    }
    if (m.cleave) fell(sim, m, dt);
    if (hit === 'player' && m.team === 0) hit = null; // just turned aside
    if (!hit && m.life > 0) continue;
    m.life = 0;
    // (An orb that has gone as far as it can goes off where it is.)
    if (!hit && !(m.inert && m.spell)) continue;
    const my = Math.max(m.y, sim.arena.heightAt(m.x, m.z) + 0.3);
    // A spell's missile: its script shows the landing (and, if the missile is inert, does all of it).
    if (m.spell) startAct(sim, `${m.spell}.hit`, m.element as Element, { x: m.x, y: m.radius > 0 ? my : m.y, z: m.z, yaw: Math.atan2(m.vx, m.vz), pow: m.damage, rad: m.radius, targets: hit && hit !== 'player' && hit !== 'world' ? [hit] : [] });
    if (m.inert || !hit) continue;
    if (m.wreck) {
      // A stone from an engine: earth thrown up, whoever's near thrown down, and what's built knocked about.
      burst(sim, m.team, false, m.x, my, m.z, m.radius, m.damage, 'arrow', stats, { show: false });
      for (const o of sim.arena.obstacles) if (Math.hypot(o.x - m.x, o.z - m.z) < m.radius * 0.6 + o.r) damageObstacle(sim, o, m.wreck * (o.side === m.team && !o.of ? 0.2 : 1), m.x - m.vx * 0.1, m.z - m.vz * 0.1, false);
      if (m.radius > 3) dig(sim, m.x, m.z, 3);
      sim.cues.push({ type: 'sparks', x: m.x, y: my, z: m.z, count: 14, speed: 9, emit: { life: 0.9, size: 0.45, color: '#8a7355', gravity: 16, drag: 1, glow: false }, ring: false });
      sim.cues.push({ type: 'sparks', x: m.x, y: my, z: m.z, count: 7, speed: 4, emit: { life: 1.8, size: 1.8, grow: 2.2, color: '#cbbfa8', alpha: 0.5, gravity: -0.5, drag: 2, glow: false }, ring: false });
      sim.cues.push({ type: 'sound', id: 'boom', x: m.x, z: m.z, reach: 55, vol: 0.6 });
    } else if (m.over) {
      // The one the battle opens on: a great gout of fire, earth and smoke.
      burst(sim, m.team, false, m.x, my, m.z, m.radius, m.damage, 'fire', stats);
      const y = my + 0.3;
      sim.cues.push({ type: 'sparks', x: m.x, y, z: m.z, count: 16, speed: 8, emit: { life: 0.65, size: 1.25, grow: 0.8, color: '#ffb347', fadeTo: '#c8321a', gravity: -3, drag: 2.6 }, ring: false });
      sim.cues.push({ type: 'sparks', x: m.x, y, z: m.z, count: 22, speed: 13, emit: { life: 1, size: 0.34, color: '#ffd27a', fadeTo: '#d8301a', gravity: 15, drag: 0.8 }, ring: false });
      sim.cues.push({ type: 'sparks', x: m.x, y, z: m.z, count: 14, speed: 9, emit: { life: 1, size: 0.45, color: '#7a6248', gravity: 17, drag: 0.8, glow: false }, ring: false });
      sim.cues.push({ type: 'sparks', x: m.x, y: y + 0.6, z: m.z, count: 14, speed: 4.5, emit: { life: 2.2, size: 2.2, grow: 2.2, color: '#6d645e', fadeTo: '#c9c2bb', alpha: 0.5, gravity: -1.2, drag: 1.8, glow: false }, ring: false });
      sim.cues.push({ type: 'light', x: m.x, y: y + 1, z: m.z, color: '#ffa040', power: 34, reach: 20, life: 0.5 });
      sim.cues.push({ type: 'scorch', x: m.x, z: m.z, r: 2.4 });
      sim.cues.push({ type: 'sound', id: 'explosion', x: m.x, z: m.z, reach: 60, vol: 0.8 });
    } else if (m.radius > 0) burst(sim, m.team, m.fromPlayer, m.x, my, m.z, m.radius, m.damage, m.element, stats, { show: !m.spell });
    else {
      if (m.element !== 'arrow' && !m.spell) effect(sim, 'burst', m.element, m.x, m.y, m.z, 0.9, 0.25);
      const by = hit === 'player' ? sim.units.find((u) => u.uid === m.owner) : undefined;
      if (hit === 'player') damagePlayer(sim, asHarm(sim, m.damage, by) * inWeather(sim.weather?.id, m.element), stats, { x: m.x - m.vx, z: m.z - m.vz }, by);
      else if (hit !== 'world') {
        // (And there's only so much left in some of those who shoot: see parasite.ts.)
        const spent = !m.fromPlayer && sim.feast?.on.find((u) => u.uid === m.owner);
        damageUnit(sim, hit, m.damage * (spent ? mightLeft(spent) : 1), m.fromPlayer, m.element);
        // A bolt of yours shoves whoever it hits back half a step.
        const v = Math.hypot(m.vx, m.vz);
        if (m.fromPlayer && v > 1 && hit.def.kind !== 'boss' && !duelling(sim, hit)) moveBody(sim.arena, hit, (m.vx / v) * 0.4, (m.vz / v) * 0.4, 0.45 * hit.def.scale);
      }
      else if (struck && m.fromPlayer) damageObstacle(sim, struck, m.damage, m.x - m.vx, m.z - m.vz, true, m.element);
    }
  }
  heavy = false;
  sim.projectiles = sim.projectiles.filter((m) => m.life > 0);
}

/** A slice cuts down whatever cover stands across its whole breadth, not only under the middle of it. */
function fell(sim: Sim, m: Projectile, dt: number) {
  const sp = Math.hypot(m.vx, m.vz) || 1;
  const ux = m.vx / sp;
  const uz = m.vz / sp;
  const half = wideSlice(m) ? SLICE_HALF_WIDE : SLICE_HALF;
  for (const o of sim.arena.obstacles) {
    if (o.broken || o.hp === undefined) continue;
    const dx = o.x - m.x;
    const dz = o.z - m.z;
    const along = dx * ux + dz * uz;
    if (along > 0.5 || along < -sp * dt - 0.5 || Math.abs(dx * uz - dz * ux) > half + o.r * 0.5) continue;
    if (m.y < sim.arena.heightAt(o.x, o.z) + o.h) damageObstacle(sim, o, Infinity, o.x - ux, o.z - uz);
  }
}

/** What a slice leaves behind it: a trench cut in the ground, burnt, earth and embers thrown up either side. */
function furrow(sim: Sim, m: Projectile, dt: number) {
  m.lash = (m.lash ?? 0.03) - dt;
  if (m.lash > 0) return;
  m.lash = 0.1;
  const y = sim.arena.heightAt(m.x, m.z);
  if (m.y - y > 3) return;
  // (Close to you, and where the ground can't be dug, in the camps, it's only scorched.)
  const p = sim.player;
  if (Math.hypot(m.x - p.x, m.z - p.z) < SLICE_BITE || !dig(sim, m.x, m.z, wideSlice(m) ? 3.6 : 3, SLICE_CUT)) sim.cues.push({ type: 'scorch', x: m.x, z: m.z, r: 0.9 });
  sim.cues.push({ type: 'sparks', x: m.x, y: y + 0.2, z: m.z, count: 9, speed: 7, emit: { life: 0.5, size: 0.26, color: '#ffd6da', fadeTo: '#ff2438', gravity: 10, drag: 1.5 }, ring: false });
  sim.cues.push({ type: 'light', x: m.x, y: m.y, z: m.z, color: '#ff2438', power: 4, reach: 12, life: 0.15 });
}

/** An Arcane Orb in flight lashes out at those it passes, and draws them in after it. */
function lash(sim: Sim, m: Projectile, dt: number) {
  m.lash = (m.lash ?? 0.12) - dt;
  if (m.lash > 0) return;
  m.lash = 0.22;
  const near = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && Math.hypot(u.x - m.x, u.z - m.z) < 6.5).sort((a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z));
  for (const u of near.slice(0, 3)) {
    effect(sim, 'zap', m.element, m.x, m.y, m.z, 0, 0.18, { x: u.x, y: u.y + u.def.scale * 0.9, z: u.z });
    damageUnit(sim, u, m.damage * 0.09, true, m.element);
    if (u.def.kind === 'boss' || duelling(sim, u)) continue;
    const d = Math.hypot(m.x - u.x, m.z - u.z);
    if (d > 1.2) moveBody(sim.arena, u, ((m.x - u.x) / d) * 0.5, ((m.z - u.z) / d) * 0.5, 0.45 * u.def.scale);
  }
}

/** A page bends towards the foe it was sent after. */
function home(sim: Sim, m: Projectile, dt: number) {
  const u = sim.units.find((o) => o.uid === m.seek);
  if (!u || u.state === 'dead') {
    m.seek = 0;
    return;
  }
  const sp = Math.hypot(m.vx, m.vy, m.vz) || 1;
  const dx = u.x - m.x;
  const dy = u.y + u.def.scale * 0.9 - m.y;
  const dz = u.z - m.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  const k = Math.min(1, PAGE_TURN * dt);
  m.vx += ((dx / d) * sp - m.vx) * k;
  m.vy += ((dy / d) * sp - m.vy) * k;
  m.vz += ((dz / d) * sp - m.vz) * k;
  const n = Math.hypot(m.vx, m.vy, m.vz) || 1;
  m.vx *= sp / n;
  m.vy *= sp / n;
  m.vz *= sp / n;
}

/** A lit mana sword turns aside a missile coming at you from the front, back at whoever loosed it. */
function deflect(sim: Sim, m: Projectile): boolean {
  const p = sim.player;
  if (!p.lit || p.mana < DEFLECT_MANA || m.radius > 0) return false;
  const sp = Math.hypot(m.vx, m.vz) || 1;
  // Coming from in front: against the way you face.
  if (-(m.vx * Math.sin(p.yaw) + m.vz * Math.cos(p.yaw)) / sp < -0.17) return false;
  p.mana -= DEFLECT_MANA;
  p.litIdle = 0;
  p.deflects++;
  const owner = sim.units.find((u) => u.uid === m.owner && u.state !== 'dead');
  const speed = Math.hypot(m.vx, m.vy, m.vz) * 1.3;
  const to = owner ? { x: owner.x, y: owner.y + owner.def.scale * 0.9, z: owner.z } : { x: m.x - m.vx, y: m.y, z: m.z - m.vz };
  const dx = to.x - m.x;
  const dy = to.y - m.y;
  const dz = to.z - m.z;
  const d = Math.hypot(dx, dy, dz) || 1;
  Object.assign(m, { team: 0, fromPlayer: true, damage: m.damage * 1.5, vx: (dx / d) * speed, vy: (dy / d) * speed, vz: (dz / d) * speed, life: 2.5, seek: owner?.uid ?? 0 });
  effect(sim, 'deflect', 'arcane', m.x, m.y, m.z, 0.8, 0.25);
  return true;
}

/** Each side's commander looks the field over and tells its companies what to do. */
function giveOrders(sim: Sim, b: Battle) {
  b.ordersAt = sim.time + 2.5;
  const { arena } = sim;
  const view = { units: sim.units, points: b.points, lanes: LANES, halfX: arena.halfX, bases: arena.spawns, tickets: b.tickets, holds: (arena.place?.holds ?? []).map(([x, z]) => ({ x, z })), you: undefined as { x: number; z: number; worth: number } | undefined };
  // (You're worth a few men to whoever's reckoning up a fight; more, when you're on form.)
  const p = sim.player;
  const you = present(p) ? { x: p.x, z: p.z, worth: Math.round(3 + Math.min(6, sim.menace * 2)) } : undefined;
  view.you = you;
  const was = b.orders;
  b.orders = [command(view, 0, was?.[0]), command(view, 1, was?.[1])];
  // Word of what they're up to reaches you now and then.
  if (!was || sim.time < (b.toldAt ?? 12)) return;
  const wing = (i: number) => (i === 0 ? 'left' : i === LANES.length - 1 ? 'right' : 'centre');
  for (const team of [1, 0] as Team[]) {
    const i = b.orders[team].findIndex((o, k) => o.kind !== was[team][k].kind && (o.kind === 'flank' || o.kind === 'back'));
    if (i < 0) continue;
    b.toldAt = sim.time + 22;
    const back = b.orders[team][i].kind === 'back';
    feed(b, team === 1 ? (back ? `Their ${wing(i)} is giving ground!` : `They're coming round on the ${wing(i)}!`) : back ? `Our ${wing(i)} is falling back!` : `Our ${wing(i)} is turning their flank.`);
    return;
  }
}

/** Nobody's fighting, or about to: what's said waits for you to go on. (Everything else is said over the noise.) */
function unhurried(b: Battle, r: Rival): boolean {
  if (b.siege) return calmSiege(b.siege);
  if (b.sunder) return calmSunder(b.sunder);
  if (b.king) return calmKing(b.king);
  if (b.cause) return calmCause(b.cause);
  if (b.night) return calmNight(b.night);
  if (b.stalk) return calmStalk(b.stalk);
  return !!r.told;
}

function stepBattle(sim: Sim, b: Battle, stats: BattleStats, own: BattleStats, loadout: Loadout, dt: number): SimEvent[] {
  const p = sim.player;
  if (b.exam) {
    b.report.time += dt;
    if (!stepExam(b.exam, sim, stats, dt, examKit(sim, stats, loadout))) return [];
    b.result = 'victory';
    return [{ type: 'finished', result: { contract: b.contract.id, victory: true, kills: b.kills, loot: 0, report: { ...b.report } } }];
  }
  // (What's given back below, for the talking, is never more than was counted here.)
  const counted = !b.result && p.travel?.kind !== 'drop' ? dt : 0;
  b.report.time += counted;
  sim.dt = dt;
  if (b.feather && !b.result && !p.travel && p.down <= 0) {
    const at = stepPost(b.feather, p, Math.hypot(p.vx, p.vz) < 0.6, dt);
    if (at) feed(b, at === 'read' ? 'It’s pointing at something far away. That’s one line for Pell!' : 'You’ve hung up Pell’s feather. Stand still till it stops swinging...');
    if (at === 'read') sim.cues.push({ type: 'sparks', x: b.feather.x, y: sim.arena.heightAt(b.feather.x, b.feather.z) + 2.4, z: b.feather.z, count: 26, speed: 4, emit: { life: 0.9, size: 0.3, color: '#ffe27a', gravity: -1, drag: 1.5 }, ring: false });
  }
  if (b.hunt) {
    talkHunt(b.hunt, dt);
    // It's where it is: go there, and it comes out.
    const { who, lair } = b.hunt;
    if (!who && !b.night && !b.climb && !b.result && !p.travel && p.down <= 0 && Math.hypot(p.x - lair.x, p.z - lair.z) < LAIR_NEAR) {
      b.wave = b.waves;
      onTheirFeet(sim);
      spawnWave(sim, b);
    }
  }
  if (b.rival) b.rival.calm = p.down === 0 && !p.travel && unhurried(b, b.rival);
  if (b.rival && !b.result) stepRival(b.rival, sim, dt, rivalKit(sim, b, stats));
  // (The field's won, and graded as it was won: what's left is between you and Perrin.)
  if (b.rival?.last) b.report.time -= counted;
  const events: SimEvent[] = [];
  if (b.siege && b.rival && !b.result) {
    const look = stepSiege(b.siege, b.rival, sim, dt, siegeKit(sim, b, stats));
    if (look) events.push({ type: 'watch', ...look });
    if (b.siege.turned) fence(sim, b.siege, dt);
    // (The talking isn't held against you, nor her seals; and there's only the one of her to hit, where the grade looks for a
    // whole army.)
    const s = b.siege;
    if (s.day === 2) b.report.time -= counted * (s.stage === 'waves' ? 0.6 : s.stage === 'duel' && s.seal < 0 && !s.away ? 0.9 : 1);
  }
  if (b.sunder && !b.result) {
    const look = stepSunder(b.sunder, b.rival!, sim, dt, sunderKit(sim, b, stats, loadout));
    if (look) events.push({ type: 'watch', ...look });
    if (b.sunder.turned) fence(sim, b.sunder, dt);
    // (Nobody's reserves run out: it isn't that sort of war any more. And talk isn't held against you.)
    b.tickets = [Math.max(40, b.tickets[0]), Math.max(40, b.tickets[1])];
    const { stage } = b.sunder;
    if (stage !== 'posts' && stage !== 'waves') b.report.time -= counted * (stage === 'duel' && !b.sunder.away ? 0.5 : 1);
  }
  if (b.king && !b.result) {
    const look = stepKing(b.king, b.rival!, sim, dt, kingKit(sim, b, stats, loadout, events));
    if (look) events.push({ type: 'watch', ...look });
    const { stage, away } = b.king;
    b.report.time -= counted * (stage === 'duel' && !away ? 0.5 : 1);
  }
  if (b.cause && !b.result) {
    const look = stepCause(b.cause, b.rival!, sim, dt, causeKit(sim, b, stats));
    if (look) events.push({ type: 'watch', ...look });
    if (b.cause.stage !== 'raid') b.report.time -= counted;
  }
  const { night } = b;
  if (night && !b.result) {
    const look = stepNight(night, b.rival!, sim, dt, nightKit(sim, b, stats));
    if (look) events.push({ type: 'watch', ...look });
    // (Only while there's somebody to fight.)
    if (!sim.units.some((u) => u.team === 1 && u.state !== 'dead')) b.report.time -= counted;
  }
  if (night) {
    if (night.stage === 'done') b.result = 'victory';
    else if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat';
  } else if (b.stalk) {
    if (!b.result) {
      const look = stepStalk(b.stalk, b.rival!, sim, dt, stalkKit(sim, b, events));
      if (look) events.push({ type: 'watch', ...look });
    }
    if (b.stalk.stage !== 'fight') b.report.time -= counted;
    if (b.stalk.stage === 'done') b.result = 'victory';
    else if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat';
  } else if (b.king) {
    if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat';
    else if (b.king.stage === 'done') b.result = 'victory';
  } else if (b.cause) {
    if (b.cause.failed || (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up')) b.result = 'defeat';
    else if (b.cause.stage === 'done') b.result = 'victory';
  } else if (b.sunder) {
    if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat';
    else if (b.sunder.stage === 'done') b.result = 'victory';
  } else if (b.siege?.turned || b.siege?.day === 2) {
    if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat';
    else if (b.siege.stage === 'done') b.result = 'victory';
  } else if (b.climb) {
    const c = b.climb;
    if (c.quit || (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up')) b.result = 'defeat';
    else if (!p.travel && !(p.down > 0) && stepClimb(c, p, dt, sim.random, climbKit(sim, b, own, stats, events))) b.result = 'victory';
  } else if (b.contract.kind === 'front') {
    // Banners swing towards whichever side has more bodies standing by them.
    let held0 = 0;
    let held1 = 0;
    for (const pt of b.points) {
      let n = present(p) && Math.hypot(p.x - pt.x, p.z - pt.z) < POINT_RADIUS ? 1.5 : 0; // a mage counts for more
      for (const u of sim.units) {
        if (u.state === 'dead') continue;
        const dx = u.x - pt.x;
        const dz = u.z - pt.z;
        if (dx * dx + dz * dz < POINT_RADIUS * POINT_RADIUS) n += u.team === 0 ? 1 : -1;
      }
      if (n !== 0) {
        const before = pt.progress;
        pt.progress = Math.max(-1, Math.min(1, pt.progress + Math.sign(n) * Math.min(3, Math.abs(n)) * 0.07 * dt));
        if (pt.progress >= 1 && pt.owner !== 0) {
          pt.owner = 0;
          feed(b, 'Your side took a banner!');
        } else if (pt.progress <= -1 && pt.owner !== 1) {
          pt.owner = 1;
          feed(b, 'The enemy took a banner!');
        } else if (pt.owner !== -1 && before !== 0 && Math.sign(before) !== Math.sign(pt.progress)) pt.owner = -1;
      }
      if (pt.owner === 0) held0++;
      else if (pt.owner === 1) held1++;
    }
    // Holding more banners bleeds the other side's reinforcements: the more of them, the faster.
    const lead = held0 - held1;
    if (lead !== 0) {
      b.drain += dt * b.contract.reserves * TICKETS * BANNER_BLEED * Math.abs(lead);
      const lost = Math.floor(b.drain);
      if (lost > 0) {
        b.drain -= lost;
        const side = lead > 0 ? 1 : 0;
        b.tickets[side] = Math.max(0, b.tickets[side] - lost);
      }
    }
    // (Rook, beaten, is let finish what they're saying.)
    if (b.rival?.stage === 'yield') return [];
    // (Nor is the siege won before you've seen what's in the courier's bag.)
    if (b.siege) b.tickets = [b.siege.stage === 'front' ? b.tickets[0] : Math.max(1, b.tickets[0]), Math.max(1, b.tickets[1])];
    // (Nor a front Perrin's on, before they've told you what they came to.)
    if (b.rival && owed(b.rival)) {
      if (b.tickets[1] <= 0) lastStand(b.rival, rivalKit(sim, b, stats));
      if (b.rival.last) b.tickets = [Math.max(1, b.tickets[0]), Math.max(1, b.tickets[1])];
    }
    if (b.tickets[1] <= 0 || b.siege?.stage === 'done') b.result = 'victory';
    else if (b.tickets[0] <= 0) b.result = 'defeat';
  } else {
    if (p.lives <= 0 && p.hp <= 0 && p.travel?.kind !== 'up') b.result = 'defeat'; // once the portal has you
    else if (!sim.units.some((u) => (u.team === 1 || u.strung) && u.state !== 'dead')) {
      // (Not till they've said the last of it.)
      // (Nor till you've been to look for it.)
      if (b.hunt && (!b.hunt.who || b.hunt.line || b.hunt.queue.length)) return [];
      if (b.wave >= b.waves) {
        // (Nor till Perrin's shown you what they found: it's quiet now, and there's time to look.)
        if (b.rival && lastWord(b.rival)) return [];
        b.result = 'victory';
      } else if (b.waveTimer <= 0) {
        b.waveTimer = 4;
        feed(b, 'Wave cleared. Catch your breath...');
      } else {
        b.waveTimer -= dt;
        if (b.waveTimer <= 0) {
          b.wave++;
          sim.units = sim.units.filter((u) => u.team === 0);
          onTheirFeet(sim);
          spawnWave(sim, b);
        }
      }
    }
  }
  if (!b.result) return events;
  const calm = (b.stalk && !b.rival?.call.again && b.result === 'victory') || night?.kind === 'records';
  if (!calm) feed(b, b.result === 'victory' ? 'Victory!' : 'Defeat.');
  return [...events, { type: 'finished', result: { contract: b.contract.id, victory: b.result === 'victory', kills: b.kills, loot: b.loot, ...(b.harder && { level: b.harder }), ...(!calm && { report: { ...b.report } }), ...(b.climb && { climb: { from: b.climb.from, to: wonSteps(b.climb) } }), rival: b.rival?.outcome, papers: b.siege?.read, ...(b.feather && b.feather.read >= 0 && { feather: true }), ending: b.king?.ending ?? undefined, scroll: b.scroll && (b.scroll.is === 'read' || (b.scroll.is === 'lying' && b.result === 'victory')) ? b.scroll.id : undefined } }];
}

export function step(sim: Sim, input: Input, stats: BattleStats, loadout: Loadout, dt: number): SimEvent[] {
  const own = stats;
  sim.player.ball = sim.player.disc = null; // (a blow says where it is every step it has it)
  // (On the King's Stair there's what you've been given, too.)
  if (sim.battle?.climb) stats = boosted(sim.battle.climb, stats);
  if (sim.pet) stats = lent(sim, stats);
  stats = tuned(sim, stats);
  if (sim.feast) stats = fed(sim.feast, stats);
  sim.worn = stats;
  flushPops(sim, dt);
  if (sim.cut) return stepCut(sim, input, stats, dt);
  if (sim.due) return dropDown(sim, input, stats, loadout, dt);
  if (sim.weather) brew(sim, sim.weather, dt);
  if (sim.snow && !melt(sim.snow, dt)) sim.snow = undefined;
  if (sim.flood && !drain(sim.flood, dt)) sim.flood = undefined;
  // The courier's papers: nothing moves till you've read them.
  const reading = sim.battle?.siege;
  if ((reading?.stage === 'reading' && !reading.read) || sim.battle?.night?.page) return [];
  // (Nor till you've said what's to become of him.)
  if (sim.battle?.king?.stage === 'choose' && !sim.battle.king.ending) return [];
  if (sim.battle?.climb?.stage === 'choose' && !sim.battle.climb.picked) return [];
  // (Nor with one of the King's pages to be read.)
  if ((sim.battle?.climb?.page ?? null) !== null) return [];
  // (He'd know you by anything you cast. Whatever's in your hands, it's a torch tonight.)
  if (sim.battle?.cause?.hush) {
    input.cast = input.heavy = input.special = input.jumpHeld = false;
    input.spells.fill(false);
    sim.lock = null;
    if (sim.player.shade) Object.assign(sim.player, { shade: null, rising: SURFACES });
  }
  // The last of the Sundering, or of the King: all there is to do is push.
  const sunder = sim.battle?.sunder ?? sim.battle?.king;
  if (sunder?.stage === 'clash') {
    // (It's the pressing that counts, not the holding.)
    const down = input.cast || input.heavy || input.spells.some(Boolean);
    if (down && !sunder.held) sunder.tapped = true;
    sunder.held = down;
    input.cast = input.heavy = input.special = input.jump = input.blink = false;
    input.spells.fill(false);
    input.moveX = input.moveY = 0;
  }
  // A great blow has just landed: for an instant the world all but hangs.
  if ((sim.hitstop ?? 0) > 0) {
    sim.hitstop = Math.max(0, sim.hitstop! - dt);
    dt *= 0.06;
  }
  const events: SimEvent[] = [];
  sim.time += dt;
  const p = sim.player;
  const b = sim.battle;
  const over = !!b?.result;

  if (over) {
    // The fight is decided: everyone lowers their weapons.
    input.cast = false;
    input.spells.fill(false);
  }
  if (sim.mendAt !== undefined) mendYard(sim);
  if (sim.arena.yard) sim.power = stats.power; // (what its soldiers are as tough as)
  if (inYard(sim)) {
    // The training yard: everything ready, always.
    p.surge = 1;
    p.spellCd.fill(0);
    p.mana = stats.maxMana;
    p.hp = stats.maxHp;
  }
  if (sim.tackle && sim.arena.dock) stepLine(sim, sim.tackle.lure, input, events, dt);
  events.push(...stepPlayer(sim, input, stats, loadout, dt));
  if (present(p) && !sim.cut && !over) {
    const at = knackOf(sim);
    at?.m.step?.(at.k, at.kit, dt);
  }
  stepActs(sim, stats, dt);
  if (sim.feast && !over) feast(sim, sim.feast, stats, dt);
  if (sim.ties?.length) stepTies(sim.ties, dt, sim.time, (u) => u.def.kind === 'boss' || !!duelling(sim, u), (u, dx, dz) => moveBody(sim.arena, u, dx, dz, 0.45 * u.def.scale));
  // While you hang in the air on the way in, the fight below all but stops.
  dt *= fightPace(sim);
  if (b) scatter(sim);

  sim.menace *= Math.exp(-dt / 8);
  if (b) {
    // (No dash left, and none for half a second.)
    const left = dashesLeft(sim.player.blinkCd, stats);
    watch((sim.wits ??= makeWits()), sim.player, left <= 0 && sim.player.blinkCd - (stats.dashes - 1) * stats.dashBack > 0.5, dt);
  }
  if (b && !over) {
    const crowd = crowding(sim);
    const tac = tactics(sim);
    sim.grid = tac.grid;
    sim.tick = (sim.tick ?? 0) + 1;
    sim.nav?.step();
    if (b.contract.kind === 'front' && sim.time >= (b.ordersAt ?? 0)) giveOrders(sim, b);
    // A big war: only the fighting round you is worked out every step. Further off than the mist lets you see, each
    // soldier takes a turn every few steps (and makes up the time in one go), which nobody can tell from here.
    const thin = sim.units.length > LOD_ARMY;
    // Units called up mid-step (a boss's summons) start moving next step.
    for (const u of sim.units.slice()) {
      if (u.home) {
        stepDummy(sim, u, dt);
        continue;
      }
      let udt = dt;
      u.every = 1;
      if (thin && u.state !== 'dead' && u.air === 0 && u.vy === 0 && !u.rook && u !== tac.duel?.[0] && u !== tac.duel?.[1]) {
        const ux = u.x - p.x;
        const uz = u.z - p.z;
        const d2 = ux * ux + uz * uz;
        const every = d2 > LOD_FAR * LOD_FAR ? LOD_FAR_EVERY : d2 > LOD_MID * LOD_MID ? LOD_MID_EVERY : 1;
        u.every = every;
        if (every > 1) {
          if ((sim.tick + u.uid) % every) continue;
          udt = dt * every;
        }
      }
      const x0 = u.x;
      const z0 = u.z;
      u.stepped = sim.tick;
      stepUnit(sim, u, stats, udt, crowd, tac);
      if (u.screen && u.state !== 'dead') stepScreen(sim, u, udt);
      // (A frame of no length tells nothing about how fast anyone is going.)
      if (udt <= 0) continue;
      u.vx = u.state === 'dead' ? 0 : (u.x - x0) / udt;
      u.vz = u.state === 'dead' ? 0 : (u.z - z0) / udt;
    }
    if (!b.exam && !sim.cut)
      stepGravity(sim, (b.gravity ??= makeGravity()), dt, {
        // (Any of the great ones who's here to fight you, and not in the middle of telling you something.)
        who: () =>
          sim.units
            .filter((u) => u.team === 1 && u.def.kind === 'boss' && u.state !== 'dead' && !u.post && u.stun <= 0 && u.air <= 0 && (!u.rook || (u.rook.role === 'duel' && !(b.king && calmKing(b.king)))) && !(b.hunt?.who === u && b.hunt.over))
            .sort((q, o) => Math.hypot(q.x - p.x, q.z - p.z) - Math.hypot(o.x - p.x, o.z - p.z))[0] ?? null,
        hurt: (share, by) => damagePlayer(sim, parHere(sim).health * share, stats, by, by),
        act: (id, o) => void startAct(sim, id, 'arcane', o),
        hint(text, sec) {
          if (b.hunt) Object.assign(b.hunt, { hint: text, hintLeft: sec });
          else if (b.rival) Object.assign(b.rival, { hint: text, hintLeft: sec });
          else feed(b, text);
        },
      });
    separate(sim, tac.grid);
    const staged = duel(sim, GATE_OPEN + 0.6);
    if (staged) keepClear(sim, staged, dt);
  } else {
    sim.grid = undefined;
    for (const u of sim.units) {
      if (u.home) stepDummy(sim, u, dt);
      if (u.screen && u.home) stepScreen(sim, u, dt);
    }
  }
  if (sim.pet || sim.meet || sim.den) stepPets(sim, stats, dt);
  // A lock lets go when its foe falls or gets too far away (or, with no battle on, you leave the yard).
  if (!sim.battle && sim.lock !== null && !inYard(sim)) sim.lock = null;
  if (sim.lock !== null && !lockedUnit(sim)) {
    // ...and when it falls, the lock passes straight on to the nearest foe beside it.
    const was = sim.units.find((o) => o.uid === sim.lock);
    let next: Unit | null = null;
    if (was && was.state === 'dead' && present(p)) {
      // (Near you as well as near it: not to someone the camera has to whip round for.)
      let nd = RELOCK_RANGE;
      for (const u of sim.units) {
        if (u.team !== 1 || u.state === 'dead' || Math.hypot(u.x - p.x, u.z - p.z) > LOCK_RANGE) continue;
        const d = Math.hypot(u.x - was.x, u.z - was.z) * 0.6 + Math.hypot(u.x - p.x, u.z - p.z) * 0.4 + (u.target === 'player' ? -2 : 0);
        if (d < nd) {
          nd = d;
          next = u;
        }
      }
    }
    sim.lock = next ? next.uid : null;
  }
  stepProjectiles(sim, stats, dt);
  stepField(sim, stats, dt);
  if (b && !over) {
    plant(sim, dt);
    distantBells(sim, stats, loadout, dt);
  }
  for (const e of sim.effects) e.age += dt;
  sim.effects = sim.effects.filter((e) => e.age < e.life);

  // --- Things left on the field: walk over them, or have them brought.
  if (!present(p)) {
    // (Nobody there to bring them to: they're let drop.)
    p.gathers = undefined;
    for (const k of sim.pickups) if (k.drawn !== undefined) Object.assign(k, { drawn: undefined, y: sim.arena.heightAt(k.x, k.z) });
  } else if (p.gathers?.length || sim.pickups.some((k) => k.drawn !== undefined)) p.gathers = stepGathers(p.gathers ?? [], sim.pickups, p, { health: 1 - p.hp / stats.maxHp, mana: 1 - p.mana / stats.maxMana }, dt);
  for (const k of sim.pickups) {
    k.life -= dt;
    if (!present(p) || Math.hypot(k.x - p.x, k.z - p.z) > (k.drawn === undefined ? 2.2 : CAUGHT)) continue;
    k.life = 0;
    if (k.drawn !== undefined) caught(p.gathers ?? [], k);
    const at = knackOf(sim);
    const worth = at?.m.got?.(at.k, at.kit, k.kind) ?? 1;
    if (k.kind === 'gold' && b) b.loot += Math.round(k.amount * worth);
    else if (k.kind === 'scroll') {
      if (b?.scroll) {
        Object.assign(b.scroll, { is: 'read', at: sim.time });
        events.push({ type: 'scroll', id: b.scroll.id });
      }
    } else if (k.kind === 'bag') {
      if (b?.siege) takeBag(b.siege);
    } else if (k.kind === 'mana') p.mana = Math.min(stats.maxMana, p.mana + stats.maxMana * MOTE.mana * worth);
    else if (k.kind === 'health') p.hp = Math.min(stats.maxHp, p.hp + stats.maxHp * MOTE.health * worth);
  }
  sim.pickups = sim.pickups.filter((k) => k.life > 0);

  if (b && !over) events.push(...stepBattle(sim, b, stats, own, loadout, dt));

  // --- Magacia: who's close enough to talk to?
  if (sim.arena.kind === 'hub') {
    sim.near = null;
    let best = 5;
    for (const s of sim.arena.stations) {
      if (s.id === 'fish' && !sim.tackle) continue;
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < best) [best, sim.near] = [d, s];
    }
    // (In the Pet Room, whichever of them's right by you, before anybody at a counter.)
    if (sim.den) {
      let nearest = 2 * Math.min(1.6, best - 0.6);
      for (const { m } of sim.den.guests) {
        const d = Math.hypot(m.x - p.x, m.z - p.z) - petSize(m) * 0.4;
        if (d < nearest && !m.moment) [nearest, sim.near] = [d, petStation(m)];
      }
    }
    // (And with nobody else to see, there's who came with you.)
    const m = sim.pet;
    if (!sim.near && m && !m.hidden && !m.moment && m.still > 0.7 && Math.hypot(m.x - p.x, m.z - p.z) < 4.5) sim.near = petStation(m);
    if (input.interact && sim.near && !p.travel) events.push({ type: 'interact', station: sim.near });
  }
  input.interact = false;
  return events;
}

// ---------------------------------------------------------------------------------------------------------------
// Special moves (see cutaway.ts and moves.ts).

/** The special move your weapon gives you: the sword's, the grimoire's, or a staff's by its element. */
export function specialFor(loadout: Loadout): string {
  const w = STAFFS[loadout.staff];
  return w.special ?? (w.kind === 'staff' ? MOVE_OF[w.element] : MOVE_OF[w.kind]);
}

const HERO_HEIGHT = 2.3;
/** How far its blast goes from its heart: as far as it's drawn. */
const blastOf = (def: CutDef, c?: Cut | null) => (def.duel ? 0 : (c?.blast ?? def.blast ?? def.area * 1.5));
/** Somebody has to have this much more round them for it to be thrown at them, and not at who you're looking at. */
const THICKER = 1.25;
/** Where it's worth throwing something that wide, when you've nobody in particular in mind: at whoever's in the thick of them. (Not
    behind you; and not if who you're looking at has nearly as many round them.) */
function thickOf(sim: Sim, def: CutDef, foes: Unit[], aimed: Unit, camYaw: number): Unit {
  const p = sim.player;
  const R = blastOf(def);
  const worth = (o: Unit) => {
    let n = 0;
    for (const u of foes) {
      const d = Math.hypot(u.x - o.x, u.z - o.z);
      n += d <= def.area ? 2 : d <= R ? 1 : 0;
    }
    return n;
  };
  let best = aimed;
  let most = worth(aimed) * THICKER;
  for (const o of foes) {
    const [dx, dz] = [o.x - p.x, o.z - p.z];
    const d = Math.hypot(dx, dz);
    if (d > def.reach || (d > 4 && -dx * Math.sin(camYaw) - dz * Math.cos(camYaw) < 0)) continue;
    const n = worth(o);
    if (n > most) [best, most] = [o, n];
  }
  return best;
}

/** What could come in on the move just begun (see duets.ts). */
function joining(sim: Sim, loadout: Loadout, stats: BattleStats) {
  if (sim.cut) sim.cut.duet = pairing(sim, sim.cut.id, loadout, stats);
}

/** Unleash your special move at the foe you're locked on to (or the one you're looking at, or the nearest in reach,
    or the spot ahead if there's none). */
export function startCut(sim: Sim, stats: BattleStats, loadout: Loadout, camYaw: number): boolean {
  const p = sim.player;
  const id = specialFor(loadout);
  const def = cutDef(id);
  if (!def || !present(p) || sim.cut || wasted(sim, id, def, camYaw)) return false;
  const w = STAFFS[loadout.staff];
  const color = ELEMENT_COLOR_OF[w.element];
  beginCut(sim, id, def, w.element, w.kind === 'sword' ? (w.color ?? color) : color, stats.power * def.worth * steep(p, w.element), camYaw, false, loadout.staff);
  joining(sim, loadout, stats);
  surface(sim, loadout, stats);
  if (w.element === 'shadow') spendSteeped(sim);
  p.surge = 0;
  sim.used = def.name;
  if (sim.battle) feed(sim.battle, `${def.name}!`);
  return true;
}

/** The world stops for a move (a weapon's special, or one of the great spells): who it's thrown at, who else is
    caught, and what it's worth against each. */
function beginCut(sim: Sim, id: string, def: CutDef, element: Element, color: string, full: number, camYaw: number, spell: boolean, blade: string) {
  const p = sim.player;
  // (They're all made for somebody stood on the ground. Those that bring you in see to it themselves.)
  if (!isComing(id) && !p.travel && p.y - sim.arena.heightAt(p.x, p.z) > 0.9) {
    sim.due = { args: [id, def, element, color, full, spell, blade], camYaw, t: 0 };
    p.casting = p.charge = p.plunge = p.hover = p.lunge = p.swingHit = 0;
    p.dash = null;
    if (p.wings) p.wings.open = false;
    return;
  }
  const foes = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !beyond(sim, u));
  const dist = (u: Unit) => Math.hypot(u.x - p.x, u.z - p.z);
  let target = lockedUnit(sim) ?? aimTarget(sim, camYaw, 0.6);
  // (Not at somebody nothing can touch, if there's anybody else.)
  if (target && (dist(target) > def.reach || (beyond(sim, target) && foes.length))) target = null;
  if (!target) target = foes.filter((u) => dist(u) <= def.reach).sort((a, b) => dist(a) - dist(b))[0] ?? null;
  if (target && !def.duel && !def.around && !isComing(id) && !lockedUnit(sim) && !lord(target) && !target.rook && sim.battle?.hunt?.who !== target) target = thickOf(sim, def, foes, target, camYaw);
  // (Some are for a boss, if there's one anywhere near whoever it's thrown at: it turns out it was thrown at them.)
  const from = target;
  if (def.boss && from && !lord(from)) target = foes.filter((u) => lord(u) && Math.hypot(u.x - from.x, u.z - from.z) <= def.boss!).sort((a, b) => dist(a) - dist(b))[0] ?? from;
  const ahead = { x: p.x - Math.sin(camYaw) * 8, z: p.z - Math.cos(camYaw) * 8 };
  const ax = target ? target.x : ahead.x;
  const az = target ? target.z : ahead.z;
  // (The scales are looked at, not whoever's nearest.)
  const see = id === 'scales.rise' && p.scales ? p.scales : { x: ax, z: az };
  const yaw = Math.atan2(see.x - p.x, see.z - p.z);
  const cx = def.around ? p.x : ax;
  const cz = def.around ? p.z : az;
  const caught = foes
    .filter((u) => u === target || (!def.duel && Math.hypot(u.x - cx, u.z - cz) <= def.area + 0.45 * u.def.scale))
    .sort((a, b) => (a === target ? -1 : b === target ? 1 : Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)));
  // (Whatever your weapon was in the middle of is over with: held still for all of this, it'd be left hanging in the air.)
  sim.acts = sim.acts?.filter((a) => !SWUNG.test(a.id));
  sim.cut = {
    id,
    name: def.name,
    spell,
    blade,
    element,
    color,
    core: CORE_OF[element],
    key: sim.nextId++,
    t: 0,
    prev: 0,
    dur: def.dur,
    scale: 0.04,
    px: p.x,
    py: p.y,
    pz: p.z,
    ph: HERO_HEIGHT,
    yaw,
    ax,
    ay: sim.arena.heightAt(ax, az),
    az,
    dist: Math.hypot(ax - p.x, az - p.z),
    victims: caught.map((u) => ({ u, full: full * worthOn(sim, u, element, id), fits: worthOn(sim, u, element, id), dealt: 0, hx: u.x, hy: u.y, hz: u.z, big: u.def.kind === 'boss', held: false, x: u.x, y: u.y, z: u.z, spin: 0, flat: false, scale: 1, iced: false })),
    shot: emptyShot(),
    props: emptyProps(),
    lift: 0,
    tilt: 0,
    star: -1,
    alone: false,
    roll: 0,
    hidden: false,
    bare: false,
    blaze: 0,
    dark: 0,
    tint: '#07050f',
    drained: 0,
    hits: 0,
    dealt: 0,
    total: false,
    mem: [],
  };
  takeIn(sim, sim.cut, def, full, cx, cz);
  p.casting = 0;
  p.speed = 0;
  p.vy = 0;
  p.lunge = p.swingHit = 0;
  p.yaw = yaw;
  sim.projectiles = sim.projectiles.filter((m) => m.team !== 1); // what was coming at you is swept away
}

const ELEMENT_COLOR_OF: Record<Element, string> = ELEMENT_COLOR;
const CORE_OF: Record<Element, string> = ELEMENT_CORE;

/** A great blow going through the trees, rocks and walls within `R`: hit as hard as anyone standing there. */
function levelCover(sim: Sim, x: number, z: number, R: number, full: number, element?: string) {
  for (const o of sim.arena.obstacles) {
    const d = Math.hypot(o.x - x, o.z - z);
    if (d <= R + o.r) damageObstacle(sim, o, full * (1 - 0.3 * Math.min(1, d / R)), x, z, true, element);
  }
}

/** What a move's worth against nobody in particular. */
function worthOf(sim: Sim, c: Cut, def: CutDef, stats: BattleStats): number {
  const v = c.victims[0];
  return v ? v.full / (v.fits ?? worthOn(sim, v.u, c.element, c.id)) / (lord(v.u) ? (c.grudge ?? 1) : 1) : stats.power * (c.spell ? (SPELLS[c.id as SpellId]?.potency ?? def.worth) : def.worth);
}

/** Less of it the further from its heart they are, down to this much at its edge. */
const EDGE = 0.7;
/** Everyone in it that it hasn't hold of (see `rest`). */
function takeIn(sim: Sim, c: Cut, def: CutDef, full: number, x: number, z: number) {
  const R = blastOf(def, c);
  if (!R || !full || isComing(c.id)) return;
  const held = new Set(c.victims.map((v) => v.u));
  c.rest = new Map();
  c.blows = [];
  for (const u of sim.units) {
    const d = Math.hypot(u.x - x, u.z - z);
    if (u.team !== 1 || u.state === 'dead' || held.has(u) || beyond(sim, u) || d > R + 0.45 * u.def.scale) continue;
    c.rest.set(u, { full: full * (1 - (1 - EDGE) * Math.min(1, d / R)) * worthOn(sim, u, c.element, c.id), dealt: 0, had: 0, lag: 0.03 + 0.32 * sim.random() });
  }
}
/** What a blow that isn't a move's last can take of whatever somebody has left. (They have the rest of what it's worth from the last.) */
const MOST_AT_ONCE = 0.3;
/** This many gone at once is worth saying. */
const MANY = 5;

/** A move's blast going through everyone in its reach that it wasn't holding (those who stood further off when it
    began, or who walked in since): hit as hard as those it held, and thrown clear. */
function aftershock(sim: Sim, c: Cut, def: CutDef, stats: BattleStats) {
  const held = new Set(c.victims.map((v) => v.u));
  const full = worthOf(sim, c, def, stats);
  // (From where its greatest crater was blown, if it dug any: a blow often lands well past where the foe stood.)
  const x = c.pit?.x ?? (def.around ? c.px : c.ax);
  const z = c.pit?.z ?? (def.around ? c.pz : c.az);
  const R = blastOf(def, c) || def.blast || def.area * 1.5;
  levelCover(sim, x, z, R, full, c.element);
  if (def.duel) return;
  for (const u of sim.units) {
    if (u.team !== 1 || u.state === 'dead' || held.has(u)) continue;
    const d = Math.hypot(u.x - x, u.z - z);
    // (Whoever was in it when it began has the rest of what they'd coming, wherever it's gone since.)
    const r = c.rest?.get(u);
    if (!r && d > R + 0.45 * u.def.scale) continue;
    const owed = r ? Math.max(1, r.full - r.dealt) : full * (1 - (1 - EDGE) * Math.min(1, d / R));
    damageUnit(sim, u, owed, true, c.element, false, !!r);
    c.hits++;
    c.dealt += owed;
    if (u.def.kind === 'boss') continue;
    const k = (1.3 - 0.6 * Math.min(1, d / R)) * (u.def.kind === 'brute' ? 0.45 : 1);
    const dead = (u.state as UnitState) === 'dead';
    u.vy = Math.max(u.vy, (dead ? 15 : 10) * k);
    u.kvx = ((u.x - x) / (d || 1)) * 8 * k;
    u.kvz = ((u.z - z) / (d || 1)) * 8 * k;
    u.air = Math.max(u.air, 0.01);
  }
}

/** Everything but you (and those that are `held`), for this long. */
function runOn(sim: Sim, stats: BattleStats, w: number, held: Set<Unit>) {
  sim.time += w;
  if (w > 0) {
    const crowd = sim.battle && crowding(sim);
    const tac = sim.battle && tactics(sim);
    for (const u of sim.units.slice()) {
      if (held.has(u)) continue;
      if (crowd) stepUnit(sim, u, stats, w, crowd, tac!);
      // (The training yard's dummies, thrown about by it.)
      else if (u.home) stepDummy(sim, u, w);
    }
    stepProjectiles(sim, stats, w);
  }
  stepField(sim, stats, w);
  for (const e of sim.effects) e.age += w;
  sim.effects = sim.effects.filter((e) => e.age < e.life);
}

/** Down out of the air like a stone, with the world slowing round you, for a move that's begun from the ground. */
function dropDown(sim: Sim, input: Input, stats: BattleStats, loadout: Loadout, dt: number): SimEvent[] {
  const d = sim.due!;
  const p = sim.player;
  input.cast = input.heavy = input.jump = input.blink = input.special = false;
  input.spells.fill(false);
  input.moveX = input.moveY = 0;
  d.t += dt;
  p.vx *= Math.exp(-9 * dt);
  p.vz *= Math.exp(-9 * dt);
  moveBody(sim.arena, p, p.vx * dt, p.vz * dt, PLAYER_RADIUS);
  p.vy = -(6 + 150 * d.t);
  p.y += p.vy * dt;
  p.safe = Math.max(p.safe, 0.3);
  p.onGround = false;
  runOn(sim, stats, dt * 0.12, new Set());
  const ground = sim.arena.heightAt(p.x, p.z);
  if (p.y > ground) return [];
  const hard = Math.min(1, -p.vy / 50);
  Object.assign(p, { y: ground, vx: 0, vy: 0, vz: 0, onGround: true, aired: false, wings: null });
  sim.due = null;
  sim.cues.push({ type: 'sound', id: 'hit_heavy', x: p.x, z: p.z, reach: 40, vol: 0.3 + 0.5 * hard });
  sim.cues.push({ type: 'card', card: { tile: 'ring', x: p.x, y: ground + 0.12, z: p.z, size: 2 + 3 * hard, grow: 2, life: 0.35, color: d.args[3], hot: 0.6, face: 'ground' } });
  sim.cues.push({ type: 'sparks', x: p.x, y: ground + 0.2, z: p.z, count: Math.round(8 + 14 * hard), speed: 4 + 5 * hard, emit: { life: 0.5, size: 0.5, color: '#d8c8a8', fadeTo: '#b8a888', drag: 4 }, ring: true });
  const [id, def, element, color, full, spell, blade] = d.args;
  // (They were there when you started down, and now they can't be touched: you get it back.)
  const cast = spell ? SPELLS[(id.startsWith('blood.') ? 'blooddraw' : id) as SpellId] : null;
  if (full > 0 && !(cast && FOR_YOU.has(cast.kind)) && wasted(sim, id, def, d.camYaw)) {
    if (!spell) p.surge = 1;
    else if (cast) {
      p.mana = Math.min(stats.maxMana, p.mana + (d.paid?.mana ?? 0));
      p.hp = Math.min(stats.maxHp, p.hp + (d.paid?.hp ?? 0));
      loadout.spells.forEach((s, i) => s === cast.id && (p.spellCd[i] = 0));
    }
    return [];
  }
  beginCut(sim, id, def, element, color, full, d.camYaw, spell, blade);
  joining(sim, loadout, stats);
  return [];
}

/** A frame of a special move: the script runs on real time, the rest of the world at its pace (all but held). */
/** The spells you're carrying that this one could turn into something else with (see duets.ts), on a button or round the wheel. */
function pairing(sim: Sim, first: string, loadout: Loadout, stats: BattleStats): Cut['duet'] {
  const all = duetsOf(first, [...loadout.spells, ...(Object.keys(sim.aside ?? {}) as SpellId[])]).filter((of) => cutDef(of.cut));
  const mate = rookToo(sim, first);
  if (!all.length && !mate) return null;
  const pair = (of: Duet) => {
    const s = SPELLS[of.second];
    return { of, cost: s.mana * (1 - stats.thrift), cool: s.cooldown * (1 - stats.ease), pow: stats.power * s.potency * steep(sim.player, s.element) * of.more, slot: loadout.spells.indexOf(of.second), open: false, taken: false };
  };
  const on = all.map(pair);
  if (!mate) return on;
  // (His is on the first button that isn't one of theirs; or, with none left, only to be tapped.)
  const press = [0, 1, 2].find((i) => !on.some((d) => d.slot === i) && (i > 0 || !on.some((d) => d.slot < 0))) ?? -1;
  return [...on, { ...pair(mate), cool: 0, slot: -1, press }];
}
/** Perrin, if he's there to come in on it, and it's a blow. Right up till it lands. */
function rookToo(sim: Sim, first: string): Duet | null {
  const c = sim.cut;
  if (!c || c.id.startsWith('blood.') || isComing(c.id) || !c.victims.some((v) => v.full > 0) || !atYourSide(sim)) return null;
  const lands = VOICED[c.voice ?? first]?.blow ?? c.dur * 0.55;
  return { ...TOGETHER, first, till: Math.max(TOGETHER.asks + 1, lands - 0.5) };
}
/** While there's still time to say so, and it's ready, and you can pay for it: its button (or, if it's not on one, any that isn't
    another's), and it's coming. Then, when the time comes, the scene's its own. */
function askAfter(sim: Sim, c: Cut, input: Input, stats: BattleStats) {
  const all = c.duet!;
  const p = sim.player;
  const said = all.some((d) => d.taken);
  for (const d of all) {
    const ready = d.slot >= 0 ? p.spellCd[d.slot] === 0 : (sim.aside?.[d.of.second] ?? 0) <= sim.time;
    d.open = !said && c.t >= d.of.asks && c.t < d.of.till && (d.of.friend ? !c.total && !!atYourSide(sim) : ready) && p.mana >= d.cost && c.victims.some((v) => v.u.state !== 'dead');
  }
  const open = all.filter((d) => d.open);
  const on = (d: (typeof all)[number]) => (d.press ?? d.slot) >= 0 && input.spells[d.press ?? d.slot];
  const pick = open.find((d) => d.said || on(d)) ?? (input.spells.some((down, i) => down && !all.some((d) => (d.press ?? d.slot) === i)) || (open.length === all.length && input.spells.some(Boolean)) ? open.find((d) => d.slot < 0 && (all.length === 1 || d.press === undefined)) : undefined);
  const d = pick ?? all.find((o) => o.taken);
  if (!d) return;
  const { of } = d;
  if (pick) {
    d.taken = true;
    for (const o of all) o.open = false;
    p.mana -= d.cost;
    if (of.friend) of.turns = c.t + JOINS;
    else if (d.slot >= 0) p.spellCd[d.slot] = d.cool;
    else sim.aside![of.second] = sim.time + d.cool;
    sim.used = of.name;
  }
  if (c.t < of.turns) return;
  const def = cutDef(of.cut)!;
  const one = of.friend ? worthOf(sim, c, cutDef(c.id)!, stats) : 0;
  Object.assign(c, { id: of.cut, name: def.name, key: sim.nextId++, t: 0, prev: 0, dur: def.dur, mem: [], duet: null, voice: undefined, blast: undefined, pace: undefined, lasts: undefined, note: undefined });
  if (of.friend) return teamUp(sim, c, def, one, d.pow * (c.swell ?? 1));
  // (What's made the first of them worth more makes them both.)
  for (const v of c.victims) v.full += d.pow * (c.swell ?? 1) * worthOn(sim, v.u, c.element, c.id);
  if (sim.battle) feed(sim.battle, `${def.name}!`);
}

/** The two of you: whatever was under way is let go of where it stood, and everybody near is in this instead. It's worth all the first was
    (`one`) and his as well (`two`), less what they've had already. */
function teamUp(sim: Sim, c: Cut, def: CutDef, one: number, two: number) {
  const p = sim.player;
  const mate = atYourSide(sim) ?? sim.battle!.rival!.rook!;
  const had = new Map<Unit, number>();
  for (const v of c.victims) {
    had.set(v.u, v.dealt);
    Object.assign(v.u, { x: v.hx, z: v.hz, y: sim.arena.heightAt(v.hx, v.hz), air: 0, vy: 0, kvx: 0, kvz: 0, hang: 0 });
  }
  for (const [u, r] of c.rest ?? []) had.set(u, r.dealt);
  const foes = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !beyond(sim, u));
  const off = (u: Unit) => Math.hypot(u.x - c.ax, u.z - c.az);
  const first = c.victims.find((v) => v.u.state !== 'dead')?.u;
  // (It's for whoever's greatest, if there's anyone great about.)
  const mark = foes.filter((u) => lord(u) && off(u) < def.area).sort((a, b) => off(a) - off(b))[0] ?? first ?? foes.sort((a, b) => off(a) - off(b))[0];
  const near = mark && off(mark) < 30 ? mark : null;
  if (near) [c.ax, c.az] = [near.x, near.z];
  const size = near?.def.scale ?? 1;
  const way = wayIn(sim, c.ax, c.az, size, Math.hypot(c.ax - c.px, c.az - c.pz) > 1 ? Math.atan2(c.ax - c.px, c.az - c.pz) : c.yaw);
  const [x, z] = [c.ax - Math.sin(way.yaw) * standsOff(size), c.az - Math.cos(way.yaw) * standsOff(size)];
  const worth = (u: Unit) => (one * (lord(u) ? (c.grudge ?? 1) : 1) + two) * worthOn(sim, u, c.element, c.id);
  const caught = foes.filter((u) => u === near || off(u) <= def.area + 0.45 * u.def.scale).sort((a, b) => (a === near ? -1 : b === near ? 1 : off(a) - off(b)));
  Object.assign(c, { yaw: way.yaw, ay: sim.arena.heightAt(c.ax, c.az), px: x, py: sim.arena.heightAt(x, z), pz: z, dist: standsOff(size), color: ELEMENT_COLOR_OF[c.element], core: CORE_OF[c.element], lift: 0, blaze: 0, dark: 0, pit: undefined, total: false, swept: undefined, sweptAt: undefined, said: undefined, after: undefined, lasts: def.dur, voice: 'stormcage', friend: joinsIn(sim, mate, way.side) });
  c.victims = caught.map((u) => ({ u, full: worth(u), fits: worthOn(sim, u, c.element, c.id), dealt: had.get(u) ?? 0, hx: u.x, hy: u.y, hz: u.z, big: u.def.kind === 'boss', held: false, x: u.x, y: u.y, z: u.z, spin: 0, flat: false, scale: 1, iced: false }));
  takeIn(sim, c, def, one + two, c.ax, c.az);
  for (const [u, r] of c.rest ?? []) r.dealt = had.get(u) ?? 0;
  Object.assign(p, { x, z, y: c.py, yaw: way.yaw });
  if (sim.battle) feed(sim.battle, `${def.name}!`);
}
/** ...and it's over: he's let go again somewhere there's ground to stand on, with something to say about it. */
function partWays(sim: Sim, c: Cut) {
  const { u } = c.friend!;
  Object.assign(u, freeSpot(sim.arena, u.x, u.z, 0.6));
  u.y = sim.arena.heightAt(u.x, u.z);
  const r = sim.battle?.rival;
  if (r) wellDone(r, sim.player.surge);
}

function stepCut(sim: Sim, input: Input, stats: BattleStats, dt: number): SimEvent[] {
  const c = sim.cut!;
  if (c.foe) {
    input.cast = input.heavy = input.jump = input.blink = input.special = false;
    input.spells.fill(false);
    input.moveX = input.moveY = 0;
    return stepTheirs(sim, stats, dt);
  }
  if (c.duet) askAfter(sim, c, input, stats);
  const def = cutDef(c.id)!;
  const p = sim.player;
  input.cast = input.heavy = input.jump = input.blink = input.special = false;
  input.spells.fill(false);
  input.moveX = input.moveY = 0;
  const kit: MoveKit = {
    smite(share) {
      const take = Math.min(p.hp - 1, stats.maxHp * share);
      if (take <= 0) return;
      p.hp -= take;
      p.flash = 0.25;
      pop(sim, { x: p.x, y: p.y + 2.3, z: p.z, amount: take, kind: 'taken', element: '' });
      if (sim.battle) sim.battle.report.taken += take;
    },
    jolt(x, z, r, sec, live) {
      // (A king it doesn't trouble: he's king.ts's to move.)
      const caught = sim.units.filter((u) => u.team === 1 && u.state !== 'dead' && !u.rook?.king && u.look !== 'husk' && Math.hypot(u.x - x, u.z - z) < r);
      for (const u of caught) {
        const s = u.def.kind === 'boss' || u.rook ? sec * SHOCK_GREAT : sec;
        Object.assign(u, { state: 'move', timer: 0, down: 0, air: 0, vy: 0, kvx: 0, kvz: 0, hang: 0, charge: 0, stun: Math.max(u.stun, s) });
        if (live) u.shocked = Math.max(u.shocked ?? 0, s);
        const h = sim.battle?.hunt;
        if (h?.who === u) Object.assign(h, { move: 'none', wait: Math.max(h.wait, 1.2) });
      }
      return caught.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    },
    subdue: (u) => subdue(sim, u, stats.power),
    restore(share) {
      p.hp = Math.min(stats.maxHp, p.hp + stats.maxHp * share);
      for (const u of sim.units) if (u.team === 0 && u.state !== 'dead' && Math.hypot(u.x - p.x, u.z - p.z) < 40) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * share);
    },
    hurt(u, amount, spare) {
      if (u.state === 'dead') return 0;
      // (One that's not to fell them takes only so much of what they've left: the last of it is to have something to do.)
      const take = spare ? Math.min(amount, Math.max(0, Math.floor(u.hp) - 1), Math.ceil(u.hp * MOST_AT_ONCE)) : amount;
      if (take <= 0) {
        u.flash = 0.18;
        return 0;
      }
      damageUnit(sim, u, take, true, c.element, false, true); // (`full` has it in: see beginCut)
      if (c.id === 'tidewyrm') u.wet = WET_TIME; // (it comes out of a wave)
      return take;
    },
    launch(u, vy, hang, kx, kz) {
      u.vy = vy;
      u.hang = Math.min(hang, MAX_HANG);
      u.kvx = kx;
      u.kvz = kz;
      u.air = Math.max(u.y - sim.arena.heightAt(u.x, u.z), 0.01);
    },
    ground: (x, z) => sim.arena.heightAt(x, z),
    crush(x, z, R) {
      for (const o of sim.arena.obstacles) if (Math.hypot(o.x - x, o.z - z) < R + o.r * 0.5) damageObstacle(sim, o, Infinity, x, z);
    },
    dig(x, z, r, tiers, way) {
      // A special move's finishing blow goes half as wide again, and takes more than the ground: everyone near who
      // wasn't its mark is thrown clear of it and hurt, cover comes down, and the move and those it holds stand on the
      // new floor. (Where the ground won't break, in a camp or by a crag, the rest of it still happens.)
      // (Ten rings of steps go exactly so far and so deep; where they can't, they're drawn on the ground.)
      const wide = tiers === undefined ? r * 1.5 : r;
      if (!c.pit || r > c.pit.r) c.pit = { x, z, r };
      const gave = tiers === undefined ? dig(sim, x, z, wide) : tiers > 0 && dig(sim, x, z, r, { deep: tiers, cap: 5.5, tiers: true, way });
      if (tiers !== undefined && !gave) (sim.arena.dug ??= []).push({ x, z, r, tiers: true, flat: true, way });
      const held = new Set(c.victims.map((v) => v.u));
      const full = worthOf(sim, c, def, stats);
      for (const u of sim.units) {
        if (u.team !== 1 || u.state === 'dead' || held.has(u) || u.def.kind === 'boss') continue;
        const d = Math.hypot(u.x - x, u.z - z);
        if (d > wide * 1.4) continue;
        // (Whoever's in it has it out of what they're to have anyway, and isn't done with till it is.)
        const r = c.swept ? undefined : c.rest?.get(u);
        const hit = full * 0.3 * (1 - 0.5 * (d / (wide * 1.4)));
        if (r) r.dealt += kit.hurt(u, Math.round(hit), true);
        else damageUnit(sim, u, hit, true, c.element);
        const k = (1.5 - d / (wide * 1.4)) * (u.def.kind === 'brute' ? 0.45 : 1);
        const dead = (u.state as UnitState) === 'dead';
        u.vy = Math.max(u.vy, (dead ? 17 : 11) * k);
        u.kvx = ((u.x - x) / (d || 1)) * 9 * k;
        u.kvz = ((u.z - z) / (d || 1)) * 9 * k;
        u.air = Math.max(u.air, 0.01);
      }
      levelCover(sim, x, z, wide * 1.4, full);
      c.ay = sim.arena.heightAt(c.ax, c.az);
      c.py = sim.arena.heightAt(c.px, c.pz);
      return gave;
    },
  };
  runCut(sim, kit, sim.cues, sim.feel, def, dt);
  // (On the way in: down, and it goes through them just as falling on them would.)
  const coming = isComing(c.id);
  if (coming) {
    if (c.total && !c.swept) {
      c.swept = true;
      const { travel } = p;
      land(sim, stats, travel?.back, c.id.slice(5) as Way);
      p.travel = travel;
    } else if (!c.swept) clearRing(sim, c.px, c.pz, ROOM[c.id], dt, (u) => c.id === 'come.rise' && u.team === 1);
  }
  // The finisher lands (or the move ends without one): its blast takes everyone in reach, not only those it held.
  if (!c.swept && (c.total || c.t >= c.dur)) {
    c.swept = true;
    c.sweptAt = c.t;
    aftershock(sim, c, def, stats);
  }
  // (And when they've all had it, how many that was.)
  if (c.sweptAt !== undefined && !c.said && c.rest && c.t > c.sweptAt + Math.min(0.5, (c.dur - c.sweptAt) / 4)) {
    c.said = true;
    const gone = c.victims.filter((v) => v.u.state === 'dead').length + [...c.rest.keys()].filter((u) => u.state === 'dead').length;
    if (gone >= MANY && !c.note) c.note = `Swept away\n${gone} FELLED`;
  }
  // A blow's flash on those caught passes in real time (the world's own clock is all but stopped).
  for (const v of c.victims) v.u.flash = Math.max(0, v.u.flash - dt);
  if (c.rest) for (const u of c.rest.keys()) u.flash = Math.max(0, Math.min(0.1, u.flash) - dt); // (a flicker each: there are a lot of them)
  // (And the red of a blow taken just before it: the world's all but stopped, so it'd stay for the whole of it.)
  sim.player.flash = Math.max(0, sim.player.flash - dt);
  p.speed = 0;
  p.onGround = true;
  // Those it holds are where it says; everything else runs on, at its pace.
  const w = dt * c.scale;
  for (const v of c.victims) {
    if (!v.held) continue;
    v.u.x = v.x;
    v.u.y = v.y;
    v.u.z = v.z;
    v.u.air = 0;
    v.u.vy = 0;
  }
  const held = new Set(c.victims.filter((v) => v.held).map((v) => v.u));
  const mate = c.friend;
  const hp = mate?.u.hp ?? 0;
  if (mate) held.add(mate.u);
  runOn(sim, stats, w, held);
  if (mate) holdsHim(sim, c, hp);
  if (c.t < c.dur) return [];
  // Over: the world takes up where it was, and you're given a moment.
  sim.cut = null;
  if (c.after) startAct(sim, c.after, c.element, { x: c.ax, y: c.ay, z: c.az, yaw: c.yaw, pow: 0 });
  // (A move can carry you, or whoever it takes, out over the edge of a ring: it sets them down inside.)
  if (sim.arena.ring) {
    Object.assign(p, inRing(sim.arena.ring, p.x, p.z));
    for (const u of sim.units) Object.assign(u, inRing(sim.arena.ring, u.x, u.z));
  }
  if (coming) {
    Object.assign(p, freeSpot(sim.arena, p.x, p.z, PLAYER_RADIUS));
    p.travel = null;
  }
  if (c.friend) {
    Object.assign(p, freeSpot(sim.arena, p.x, p.z, PLAYER_RADIUS));
    partWays(sim, c);
  }
  p.y = sim.arena.heightAt(p.x, p.z);
  p.safe = Math.max(p.safe, 0.8);
  for (const v of c.victims) if (v.u.state !== 'dead' && v.u.air === 0) v.u.y = sim.arena.heightAt(v.u.x, v.u.z);
  return [];
}
