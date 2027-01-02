/* Everything drawn. It reads the simulation each frame and never changes it: the ground and props are built once, the
   figures, missiles and effects are moved to match the sim. */
import { GATE_UP, ironGate } from './holdfast';
import { pitOut } from './spells13';
import { YOU, yourCut, type FoeSide } from './foecut';
import { slipped } from './slip';
import { oldStump } from './woodprops';
import { namesLeft } from './king';
import { nextFrame, once, place } from './bones';
import { GLOW_LAYER, GLOWING, PostFx, isLight, lying, setGround, soften, standsUp } from './post';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { stepsLit } from './stairfall';
import { drawnAt, StoneRings, UNDER } from './stonerings';
import { litSteps } from './stairarms';
import { pointed, WEARER } from './shadeway';
import { STAFF_SPILL } from './staffs';
import { swatting } from './swat';
import { convulsing, sheathe } from './shocked';
import { emptyHanded, type Hold, holdOf, lettingGo, pouring, type Spot } from './pouring';
import { between, blank, kneeling, type Stance, tending } from './stance';
import { ROLL_TIME, rolling } from './roll';
import type { Tome } from './tome';
import { ELEMENT_COLOR, ELEMENT_CORE, HAIR_COLORS, HAIRED, OUTFITS, SKIN_TONES, SPELLS, STAFFS } from '../engine/content';
import { hushed } from './stalk';
import type { Appearance, Biome, ContractDef, HatId, OutfitId, StaffId, TrailId, UnitKind, WeaponKind } from '../engine/types';
import { DockView } from './dock';
import { DOCK, DOCK_YAW, dockAt } from './fishing';
import { BED, cellAt, CELLAR_GATE, CHAIR_Z, DESK_Z, doorOf, HALL_R, NEIGHBOR, SEA_LEVEL, SEATS, STUDY_R, VENN_AT, whoAt } from './arena';
import { crest } from './crest';
import { type Inmate, INMATES } from '../engine/cells';
import { Cellar } from './cellar';
import { Cells } from './cells';
import { Chamber } from './chamber';
import { FeatherView } from './featherview';
import { NightView } from './nightview';
import { Lodge } from './lodge';
import type { View } from '../engine/tower';
import { Hall } from './halls';
import { huntedAs } from './hunted';
import { atHour, HALLS, PLAZA } from './places';
import type { Arena, Crater, Obstacle } from './arena';
import { warmFx } from './fxkit';
import { endVoice, playSfx, playVoice, SfxId } from '../audio/sound';
import { HUSH, riseAt, VOICED } from '../audio/voices';
import { sunk } from './shade';
import { FADING, GALE, GALE_CORE, ROLL } from './wings';
import { jolt, nope, quake, thump, tick, tremble } from '../ui/haptics';
import { Backdrop } from './backdrop';
import { Life } from './life';
import { BREEZE, Falling } from './foliage';
import { beamsOf, Sunbeams } from './sunbeams';
import { fallsOf, Scenery } from './scenery';
import { Contact, plainShade } from './contact';
import { BUMPS, Grass, GROUNDS, GroundMap, groundPaint, cloudPaint, waterPaint } from './terrain';
import { FINE } from './surface';
import { CloudDeck, DECK_REACH, Mist } from './mist';
import { type DashFrame, Dashes } from './dashes';
import { forgetModel, modelNow, preloadModels } from './models';
import type { ModelName } from './models';
import { paletteOf } from './palettes';
import { buildDressing, buildHubProps, buildObstacles, figureGeometry, glow, HubPortal, monsterRig, part, plastic, Rig, soldierRig, paint, wizardRig } from './art';
import { Book, BLADE_LENGTH, makeBook, PAGE_GEOMETRY, pageMaterial, SwingTrail } from './gear';
import { Downhill } from './plant';
import { Portal, type Vista } from './portals';
import { isComing } from './arrivals';
import { WING_LIGHT, WINGS_OF } from './formwings';
import { Aura, AURA_SIZE, dreaded, enchantBurst, type Enchantment, enchantPaint, hasAura, Shade, shedGlow, starlit, STARS_TIME } from './aura';
import { floats, MANNERS } from './manners';
import { gild, GOLD_TIME, leaveTrail } from './finery';
import { angled, Character, CharacterKind, inRanks, makeCharacter, ownBody, PACKED_GLOW, ready, rosterModel, twistOf } from './characters';
import { stepAt } from '../engine/climb';
import { CROWNING, RISE, stairModels } from './climb';
import { READING, SAID, speaking } from './speak';
import { SpearLight } from './spearlight';
import { CLEARING, solid } from './clearing';
import { away as putAway, bowed, portrait, type PortraitOpts } from './portrait';
import { coatOf, fadeOf, sideOf } from './coats';
import { Crowd, stockOf } from './crowd';
import { DOES, FALLS, type Habits, HOP, HOPS, tumbling } from './drill';
import { GONE, goOn, handOn, keepUp, midway, type Ranker, ranker, takeOn } from './ranks';
import { Glow, Lighting } from './lighting';
import type { Input } from './input';
import type { Way } from './guide';
import { Guide } from './guideview';
import { type Marked, Plates, tallness } from './plate';
import { ARMS, BEAM_GATE, BEAM_TIME, DROP_HEIGHT, Effect, EMERGE, Gate, INTRO_TIME, LIES, LOOK_UP, closeTo, attended, type Pickup, PLUNGE_HANG, PLUNGE_SPEED, PULL_TIME, Sim, Team, Unit, WOUNDED, fightPace } from './sim';
import { CASTS } from './casts';
import { type CutName, CUTS, isCut } from './cuts';
import { type Mate, petSize } from './pet';
import { PetRoom } from './petden';
import { PETS_R, TUCK_AT } from './petroom';
import type { PetFrost } from './petfrost';
import { makePet, petModel, type PetView } from './petlook';
import { ACTS } from './petway';
import { deedOf, type DeedId, Doing, FIDGETS, glanceAt, LISTENS, over, regard, withRod } from './deeds';
import { drawnUp, falling, type Fallen, type FallWay, LANDS, rising, RISES } from './falls';
import { lunging } from './footwork';
import { ParasiteView } from './parasiteview';
import { TieView } from './tieview';
import { WeatherView } from './weatherview';
import { Rubble } from './rubble';
import type { Cut, CutProp, CutVictim, PropKind } from './cutaway';
import { CutStage, warmCutMaterials } from './cutscene';
import { Bolts, Particles } from './vfx';
import { Snowfall } from './snow';
import { FloodView } from './flood';
import { floodAt } from './floodwater';
import { LatticeView } from './latticeview';
import { upTo } from './clearshot';
import { isTrying, trying } from './newlook';
import { cutFor, cutFrom } from './twin';

/** What the scene needs to know that the sim doesn't: colours. */
/** Changing shape: when the light opens, and when it's over, in seconds. */
const MORPH = [0.42, 1.15] as const;

/** Which figure each outfit puts on the hero. */
const OUTFIT_MODEL: Record<OutfitId, ModelName> = { wizard: 'mage', knight: 'knight', ranger: 'rogueHooded', wildheart: 'barbarian', lich: 'skeletonMage', dread: 'skeletonWarrior', duelist: 'rogue', wayfarer: 'ranger', paladin: 'paladin', blackiron: 'blackKnight', gravecrown: 'necromancer', warchief: 'orcBrute', regalia: 'mage', witch: 'witch', ninja: 'ninja', cleric: 'cleric', toysoldier: 'toySoldier', druid: 'druid', vampire: 'vampire', thornling: 'plantWarrior', skywarden: 'avian', hellkin: 'tiefling', forgehand: 'forgehand', lorekeeper: 'lorekeeper', stitched: 'stitched', firstfire: 'firstfire', thicket: 'thicket', magpie: 'magpie', morningstar: 'morningstar', thunderguard: 'thunderguard', galerunner: 'galerunner', bearlord: 'bearlord', frostwolf: 'frostwolf', seraph: 'seraph', pixie: 'pixie', hartknight: 'hartknight', cinderhelm: 'cinderhelm', tidecaller: 'tidecaller', stormwitch: 'stormwitch', sandblade: 'sandblade', whitebishop: 'whitebishop', corsair: 'corsair', moondancer: 'moondancer', roseknight: 'roseknight', paleking: 'paleking', highwayman: 'highwayman', starhorn: 'starhorn', stormskald: 'stormskald', snowchief: 'snowchief', coldwarden: 'frostGolem', karrow: 'karrow', oldking: 'mage', starself: 'mage', kingsfear: 'mage' };
/** ...and on the new bodies (those that are done). */
const MADE_OF: Partial<Record<OutfitId, ModelName>> = { warchief: 'bigWarchief', snowchief: 'bigSnowchief', karrow: 'bigKarrow', ranger: 'suitRanger', knight: 'suitKnight', duelist: 'suitDuelist', witch: 'suitWitch', wayfarer: 'suitWayfarer', ninja: 'suitNinja', corsair: 'suitCorsair', highwayman: 'suitHighwayman', sandblade: 'suitSandblade', stormwitch: 'suitStormWitch', cleric: 'suitCleric', magpie: 'suitMagpie', tidecaller: 'suitTidecaller', moondancer: 'suitMoondancer', thicket: 'suitThicket', lorekeeper: 'suitLorekeeper', roseknight: 'suitRoseKnight', druid: 'suitDruid', galerunner: 'suitGalerunner', seraph: 'suitSeraph', paladin: 'suitPaladin', vampire: 'suitVampire', blackiron: 'suitBlackIron', regalia: 'suitRegalia', hartknight: 'suitHartKnight', forgehand: 'suitForgehand', pixie: 'suitPixie', morningstar: 'suitMorningstar', firstfire: 'suitFirstfire', starhorn: 'suitStarhorn', hellkin: 'suitHellkin', toysoldier: 'suitToySoldier', stormskald: 'suitStormSkald', thunderguard: 'suitThunderguard', bearlord: 'suitBearLord', cinderhelm: 'suitCinderhelm', paleking: 'suitPaleKing', wildheart: 'suitWildheart', thornling: 'suitThornling', skywarden: 'suitSkywarden', stitched: 'suitStitched', dread: 'suitDread', oldking: 'suitKing' };
/** ...and the dye some of those look best in, where it's not the one the outfit's always had. */
const PAINTED: Partial<Record<ModelName, string>> = { suitSandblade: '#d8693a', suitNinja: '#3c3f4c', suitDruid: '#6b8f3a', suitPaladin: '#3f7fd0', suitVampire: '#8f2138', suitBlackIron: '#5a55a0', suitToySoldier: '#c8272f', suitWildheart: '#3f6fa8', suitThornling: '#3f9a50', suitSkywarden: '#2f8a4a', suitDread: '#93304a', bigWarchief: '#a03a24', bigSnowchief: '#4a68a0', bigKarrow: '#5a3592' };
/** And the skin and hair some of them are known for, if none's been chosen. (Starhorn is blue whatever's chosen, as it always was.) */
const BORN: Partial<Record<ModelName, { skin?: string; hairColor: string; always?: boolean }>> = {
  suitPixie: { hairColor: '#6fd0a0' },
  suitMorningstar: { hairColor: '#f29ac0' },
  suitFirstfire: { hairColor: '#4a3030' },
  suitStarhorn: { skin: '#626ae3', hairColor: '#2a2c58', always: true },
  suitHellkin: { skin: '#d9655a', hairColor: '#2d6b66' },
  suitPaleKing: { hairColor: '#f1f0f4' },
  suitWildheart: { hairColor: '#9b999a' },
  suitThornling: { hairColor: '#3c5a34' },
  suitStitched: { skin: '#93c9b4', hairColor: '#26242c', always: true },
};
/** What the hero's drawn as in one of them (hers, if she's a woman: see twin.ts), if that's being tried; nothing for any not made yet, who's as he always was. */
const madeFor = (own: OutfitId): ModelName | undefined => (!isTrying() ? undefined : own === 'wizard' || own === 'starself' || own === 'kingsfear' ? (trying.look === 'her' ? 'mannequinF' : 'mannequin') : MADE_OF[own] && cutFor(MADE_OF[own], trying.look === 'her'));
/** What everybody on those bodies has their moves and their hair from. */
const BARE: ModelName[] = ['mannequin', 'mannequinF', 'manHair', 'herHair'];
/** Whose head each hat comes off (or which is made in characters.ts); none for the outfit's own. */
const HAT_FROM: Record<HatId, ModelName | 'crown' | 'straw' | undefined> = { own: undefined, wizard: 'mage', helm: 'knight', furs: 'barbarian', hood: 'skeletonRogue', ragged: 'skeletonMage', horned: 'skeletonWarrior', crown: 'crown', straw: 'straw' };
/** The hat an appearance puts on, if not its outfit's own (only on an outfit whose head is bare under its hat). */
const hatOf = (app: Appearance | undefined) => (app && OUTFITS[app.outfit ?? 'wizard']?.hats ? HAT_FROM[app.headwear ?? 'own'] : undefined);
/** The models a look's hero is made from, beyond the usual ones: to be loaded before the hero is built. */
export function heroModels(look: Look | null | undefined): ModelName[] {
  const hat = hatOf(look?.appearance);
  const made = madeFor(look?.appearance?.outfit ?? 'wizard');
  return [OUTFIT_MODEL[look?.appearance?.outfit ?? 'wizard'] ?? 'mage', ...(made ? [...BARE, made] : []), ...(hat && hat !== 'crown' && hat !== 'straw' ? [hat] : [])];
}

/** Each battlefield is an island: the colour of its beach, and of the sea round it. */
const SHORE: Record<Biome, string> = { plains: '#e6d59a', desert: '#f0d7a0', snow: '#dfeaf2', ruins: '#b8b39a' };
const SEA: Record<Biome, string> = { plains: '#2b8fd6', desert: '#22b3b0', snow: '#3f7aa6', ruins: '#2f8f86' };
/** Bare ground: what shows where a bank is too steep to hold grass (or sand, or snow), and along the trodden way from
    one camp to the other. */
const BANK: Record<Biome, string> = { plains: '#8f7448', desert: '#c1844f', snow: '#9db0c9', ruins: '#6f6a70' };
const ROAD: Record<Biome, string> = { plains: '#c2a468', desert: '#f6dcae', snow: '#cfd9e8', ruins: '#b0a794' };

export interface Look {
  /** Its cloth (null: as the figure comes). */
  robe: string | null;
  /** Staff tip colour. */
  orb: string;
  /** Banner colours of your side and theirs. */
  teams: [string, string];
  /** What the hero fights with: a staff, a grimoire or the mana sword (a staff if not given). */
  weapon?: StaffId;
  /** The wardrobe: hat, cape and weapon shown or hidden, and a hat dye. */
  appearance?: Appearance;
  /** How hard the weapon rings with the spells carried: 0 to 3 (resonanceOf in game.ts). */
  resonance?: number;
  /** It's been kingforged (see stairgifts.ts). */
  forged?: boolean;
  /** The form's been enchanted (see enchant.ts). */
  enchant?: Enchantment;
  /** The form that's doing the work, if it flies: they've its wings, whatever they've been made to look like. */
  flies?: OutfitId;
}

const SHOT_COLOR: Record<string, string> = { ...ELEMENT_COLOR, arrow: '#f4ead2', spit: '#9be35a' };
/** The pale hot centre of each element's glow. */
const CORE_COLOR: Record<string, string> = { ...ELEMENT_CORE, arrow: '#ffffff', spit: '#e8ffc8' };
/** How a spell's missile is drawn in flight (see the missiles in update): which prop, how big (and how long), and how
    far it swells and shrinks. A staff's own shot goes by its element. */
const VIOLET = new THREE.Color('#a44dff');

/** `n` places along the length of something held (its longest side, through its middle), fixed to it. */
function alongArm(arm: THREE.Object3D, n: number): THREE.Object3D[] {
  arm.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(arm.matrixWorld).invert();
  const box = new THREE.Box3();
  const one = new THREE.Box3();
  const m = new THREE.Matrix4();
  arm.traverse((o) => {
    const g = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry : null;
    if (!g) return;
    if (!g.boundingBox) g.computeBoundingBox();
    box.union(one.copy(g.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)));
  });
  if (box.isEmpty()) return [arm];
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const axis = size.x > size.y && size.x > size.z ? 'x' : size.z > size.y ? 'z' : 'y';
  return Array.from({ length: n }, (_, i) => {
    const o = new THREE.Object3D();
    o.position.copy(mid);
    o.position[axis] = box.min[axis] + (size[axis] * (i + 0.5)) / n;
    arm.add(o);
    return o;
  });
}
const SHOT_LOOK: Record<string, { kind: PropKind; r: number; h?: number; pulse?: number; color?: string }> = {
  'staff.fire': { kind: 'comet', r: 0.2 },
  'staff.frost': { kind: 'shard', r: 0.15, h: 0.9 },
  'staff.storm': { kind: 'orb', r: 0.2, pulse: 0.25 },
  'staff.arcane': { kind: 'orb', r: 0.2, pulse: 0.12 },
  staff: { kind: 'orb', r: 0.2 },
  firebolt: { kind: 'comet', r: 0.4 },
  fireball: { kind: 'comet', r: 1.0, pulse: 0.08 },
  frostshard: { kind: 'shard', r: 0.24, h: 1.6 },
  icelance: { kind: 'shard', r: 1.15, h: 9 },
  volley: { kind: 'orb', r: 0.42, pulse: 0.2 },
  arcaneorb: { kind: 'orb', r: 1.2, pulse: 0.12 },
  // What the arms throw (arms.ts).
  arrow: { kind: 'arrow', r: 0.09, h: 1.8 },
  gale: { kind: 'slash', r: 3.6, h: 0 },
  'gale.up': { kind: 'slash', r: 3.6, h: 0.9 },
  'vacuum': { kind: 'slash', r: 5.6, h: 0 },
  'vacuum.up': { kind: 'slash', r: 5.6, h: 0.9 },
  'vacuum.great': { kind: 'slash', r: 9.5, h: 0.12 },
  reap: { kind: 'slash', r: 6.4, h: 0 },
  // The Demon Sword's, with souls in it: slanting one way, the other, and flat and wide (see hurlSlice in sim.ts).
  'soulslice.a': { kind: 'slash', r: 9.5, h: 0.55, color: '#ff2438' },
  'soulslice.b': { kind: 'slash', r: 9.5, h: -0.55, color: '#ff2438' },
  'soulslice.c': { kind: 'slash', r: 10.5, h: 0, color: '#ff2438' },
  seal: { kind: 'tag', r: 1.45, h: 0.6 },
  swordwave: { kind: 'slash', r: 8, h: 0.35, color: '#4fd8ff' },
  'swordwave.red': { kind: 'slash', r: 8, h: 0.35, color: '#ff2438' },
  shell: { kind: 'orb', r: 0.5, pulse: 0.15 },
  'shell.big': { kind: 'orb', r: 0.9, pulse: 0.12 },
  winterspear: { kind: 'shard', r: 0.36, h: 3.4 },
};
const MAX_SHOTS = 80;
const MAX_EFFECTS = 28;
const MAX_PICKUPS = 40;
/** What each leaves behind it in the air, on its way to you. */
const DRAWN: Record<Pickup['kind'], [string, string]> = { gold: ['#fff0b0', '#ffb01e'], mana: ['#d8ecff', '#4a94ff'], health: ['#ffe0e8', '#ff4f7c'], scroll: ['#fff3c4', '#ff9d2e'], bag: ['#fff3c4', '#ffb02e'] };
const NEUTRAL = new THREE.Color('#f2f2f2');

/** Which shelf a figure is put away on: its kind and side (and one of its own for a knight of light). */
const shelfOf = (u: Unit) => (u.figure ? `${u.figure.model}:${u.figure.as}:${u.def.scale}` : u.look ? `${u.look}:${u.def.scale}:${u.look in MANY ? u.who! % MANY[u.look as 'kid'].length : ''}` : `${u.def.kind}:${sideOf(u)}${u.sworn ? ':sworn' : u.warden ? ':warden' : u.rook?.king ? `:${u.rook.king === 'lorne' ? 'lorne' : 'king'}` : u.rook?.arb ? ':arbiter' : u.rook ? ':rook' : ''}`);

const CHARACTER_OF: Record<UnitKind, CharacterKind> = {
  soldier: 'knight',
  archer: 'archer',
  brute: 'champion',
  fiend: 'minion',
  spitter: 'boneMage',
  boss: 'warlord',
  mage: 'warMage',
};

/** Each kind's attack: which clip, how long it plays, and whether the whole body swings (or only the arms). */
const ATTACK: Record<UnitKind, { clip: string; hit: number; whole: boolean }> = {
  soldier: { clip: '1H_Melee_Attack_Chop', hit: 0.45, whole: false },
  archer: { clip: '1H_Ranged_Shoot', hit: 0.5, whole: false },
  brute: { clip: '2H_Melee_Attack_Slice', hit: 0.45, whole: true },
  fiend: { clip: '1H_Melee_Attack_Slice_Diagonal', hit: 0.45, whole: false },
  spitter: { clip: 'Spellcast_Shoot', hit: 0.45, whole: false },
  mage: { clip: 'Spellcast_Shoot', hit: 0.45, whole: false },
  boss: { clip: '2H_Melee_Attack_Chop', hit: 0.55, whole: true },
};
/** Swordsmen don't throw the same blow every time: a chop, then a slash down across. (Not a thrust: side on, across
    a field, a blade that only goes forward and back doesn't read as a blow at all.) */
const SWINGS = ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'];
const VARIED: Partial<Record<UnitKind, boolean>> = { soldier: true, fiend: true };
/** The other blows of a fight (see `swing` in sim.ts): the quick second of a pair (the cut straight across: it lands
    soonest of them all), the heavy one that ends three, and the answer out of a parry. */
const SECOND: Partial<Record<UnitKind, string>> = { soldier: '1H_Melee_Attack_Slice_Horizontal', fiend: '1H_Melee_Attack_Slice_Horizontal', brute: '2H_Melee_Attack_Chop' };
/** Where in each clip the weapon meets its mark, as a share of the clip (measured: the end of the blade's fastest
    stretch). They differ a great deal, and a blow has to be timed by its own: timed by another's, the blade comes
    down after the hit has been felt, or is already back at rest when it is. */
const HIT_AT: Record<string, number> = {
  '1H_Melee_Attack_Chop': 0.55,
  '1H_Melee_Attack_Slice_Diagonal': 0.42,
  '1H_Melee_Attack_Slice_Horizontal': 0.27,
  '1H_Melee_Attack_Stab': 0.4,
  Melee_1H_Attack_Jump_Chop: 0.56,
  Block_Attack: 0.41,
  '2H_Melee_Attack_Slice': 0.38,
  '2H_Melee_Attack_Chop': 0.51,
  '2H_Melee_Attack_Spin': 0.4,
  '2H_Melee_Attack_Stab': 0.4,
};
/** How one of a kind a good way off stands when there's somebody to fight, and what he throws: everything he'd throw close to. */
function habitsOf(kind: UnitKind): Habits {
  const a = ATTACK[kind];
  return { guard: ON_GUARD[kind], blows: FOE_BLOWS[kind] ?? [[{ clip: a.clip, at: a.hit }]] };
}
/** ...and which of them it is this time. (`turn`: how many he's thrown: he varies them.) */
function throws(u: Unit, turn: number): string {
  const all = FOE_BLOWS[u.def.kind];
  const ours = all?.[u.swing ?? 0] ?? all?.[0];
  return ours ? ours[turn % ours.length] : ATTACK[u.def.kind].clip;
}
/** The same, by a whole one a good way off. */
function thrown(u: Unit, turn: number): string {
  const kind = u.def.kind;
  return (u.swing === 1 ? SECOND[kind] : u.swing === 2 ? HEAVY[kind] : u.swing === 3 ? RIPOSTE[kind] : undefined) ?? (VARIED[kind] ? SWINGS[turn % SWINGS.length] : ATTACK[kind].clip);
}
/** How long before a blow lands its blade begins to leave a streak in the air, and how long after. */
const STREAK = [0.1, 0.07];
/** Seconds after a blow lands that nothing but being struck takes the swing's follow-through away. */
const FOLLOW_THROUGH = 0.3;
const HEAVY: Partial<Record<UnitKind, string>> = { soldier: 'Melee_1H_Attack_Jump_Chop', fiend: 'Melee_1H_Attack_Jump_Chop', brute: '2H_Melee_Attack_Spin' };
const RIPOSTE: Partial<Record<UnitKind, string>> = { soldier: 'Block_Attack', fiend: '1H_Melee_Attack_Stab', brute: '2H_Melee_Attack_Stab' };
/** Perrin Rook (see rook.ts): a worn dark coat, long red hair, a storm spear; and the clip for each blow (a thrust, the wide
    sweep, the spear raised to call the storm down). */
const ROOK_LOOK = { suit: 'suitRook' as const, dye: '#3a3450', tip: '#b79cff', weapon: 'spear' as const, staff: 'skypiercer' as const, blade: STAFFS.skypiercer.color, trim: STAFFS.skypiercer.trim, outfit: 'rogueHooded' as const, hat: false, hair: 'waves' as const, hairColor: '#c9602a', skin: '#f8d8c4', capeDye: '#2b2740', seed: 0.4 };
/** ...and in the coat the Concord gave them (see sunder.ts). */
const ROOK_COAT = { ...ROOK_LOOK, dye: '#f1e8d6', capeDye: '#c9962f' };
/** Arbiter Selwyn (see arbiter.ts): the Concord's white and gold, long white hair and a gown to the ground, and an archmage's staff. */
const ARBITER_LOOK = { woman: true, suit: 'suitSelwyn' as const, dye: '#ffffff', tip: '#ffd36a', weapon: 'staff' as const, staff: 'archstaff' as const, blade: STAFFS.archstaff.color, trim: STAFFS.archstaff.trim, capeDye: '#c9962f', hat: false, hair: 'waves' as const, gown: ['#e9dfcc', '#d9a63c'] as [string, string], hairColor: '#f3f4f8', skin: '#5f3722', seed: 0.7 };
/** The King of Aurelia (see king.ts): royal blue, and a crown he never liked. And who's under it: a young man in a robe that
    was old three hundred years ago. */
const KING_LOOK = { suit: 'suitKing' as const, dye: '#2c4a9e', tip: '#ffe9a8', weapon: 'sword' as const, staff: 'ninecrown' as const, blade: '#ffd98a', trim: '#e0b13c', headwear: 'crown' as const, hair: 'mane' as const, hairColor: '#c3c6cf', skin: '#c2855a', capeDye: '#8c1f3c', seed: 0.2 };
const LORNE_LOOK = { suit: 'suitLorne' as const, dye: '#e9dfc8', tip: '#ffffff', weapon: 'sword' as const, staff: 'ninecrown' as const, blade: '#fff6e0', trim: '#c9a85a', hat: false, hair: 'curls' as const, hairColor: '#241a1c', skin: '#c2855a', capeDye: '#6b5a8f', seed: 0.2 };
/** Speaker Rime (see stalk.ts): an old woman in the Clans' pale blue. */
const RIME_LOOK = { woman: true, suit: 'suitRime' as const, dye: '#7fa6c2', tip: '#ffd98a', weapon: 'staff' as const, staff: 'archstaff' as const, blade: '#ffd98a', trim: '#dfeaf2', capeDye: '#3f5f80', hatDye: '#cfe2ee', hair: 'loose' as const, hairColor: '#f3f4f8', skin: '#f8d8c4', seed: 0.55 };
/** Who there is in Emeric's head (see mind.ts): his own people, as well as he can remember them; what's left when he
    can't; and what's in the middle of it, in nine crowns' worth of black, and then in nothing. */
const FRIEND_LOOK = { suit: 'suitTowns' as const, dye: '#b98a56', tip: '#ffe3a0', weapon: 'staff' as const, staff: 'archstaff' as const, blade: '#ffe3a0', trim: '#8a6a44', hat: false, hair: 'high' as const, hairColor: '#6e4128', skin: '#a2683f', capeDye: '#7d8f5a', seed: 0.4 };
const FADED_LOOK = { ...FRIEND_LOOK, hairColor: '#b9bdc9', skin: '#dcdfe8', dye: '#c9ccd6', capeDye: '#b4b8c6', trim: '#d8dbe6', seed: 0.9 };
const HUSK_LOOK = { ...KING_LOOK, hairColor: '#3a2a55', dye: '#1c1526', capeDye: '#3a1258', trim: '#6a4a9a', tip: '#a98cff', blade: '#a98cff' };
const BLANK_LOOK = { ...LORNE_LOOK, dye: '#d9d4ea', capeDye: '#2a1840', trim: '#8f7ac0', tip: '#a98cff', blade: '#a98cff' };
/** The other three who sit round the Concord's table, each in the colours of whoever they advise. */
const COUNCIL: Record<string, NonNullable<Parameters<typeof makeCharacter>[1]>> = {
  vale: { suit: 'suitVale', dye: '#2f5fb8', weapon: 'none', capeDye: '#e6c25a', hat: false, hair: 'beard', hairColor: '#e6e2da', seed: 0.15 },
  krane: { woman: true, suit: 'suitKrane', dye: '#a8322a', weapon: 'none', capeDye: '#3a2024', hat: false, hair: 'high', hairColor: '#1d1a20', seed: 0.35, skin: SKIN_TONES[4].color },
  loom: { suit: 'suitLoom', dye: '#2f8a4a', weapon: 'none', capeDye: '#8a6a2a', hatDye: '#e0c060', hair: 'goatee', hairColor: '#8f3b22', glasses: true, seed: 0.8, skin: SKIN_TONES[2].color },
  rime: { ...RIME_LOOK, weapon: 'none', staff: undefined },
};
/** Those who keep the shops and teach the schools, and Mrs. Tansy: nobody in Magacia looks like anybody else. (A school's
    teacher is the same outside its door as in.) */
type Person = Pick<NonNullable<Parameters<typeof makeCharacter>[1]>, 'woman' | 'suit' | 'hair' | 'hairColor' | 'skin' | 'glasses' | 'hat' | 'headwear' | 'hatDye'>;
const PEOPLE: Record<string, Person> = {
  contracts: { suit: 'suitVenn', hat: false, hair: 'tied', hairColor: '#aeb4c0', skin: '#a2683f', glasses: true },
  staffs: { woman: true, suit: 'suitKeeper', hat: false, hair: 'high', hairColor: '#8f3b22', skin: '#7f4d2f' },
  robes: { woman: true, suit: 'suitKeeper', hat: false, hair: 'buns', hairColor: '#ec7fa6', skin: '#f8d8c4' },
  tansy: { woman: true, suit: 'suitKeeperOld', hat: false, hair: 'loose', hairColor: '#aeb4c0', skin: '#c2855a', glasses: true },
  fire: { woman: true, suit: 'suitTeacher', hair: 'loose', hairColor: '#d0672a', skin: '#f4b993' },
  frost: { suit: 'suitMaster', hair: 'goatee', hairColor: '#f0e6cf', skin: '#f8d8c4' },
  storm: { suit: 'suitMaster', hat: false, hair: 'waves', hairColor: '#ecc46a', skin: '#a2683f' },
  earth: { woman: true, suit: 'suitTeacherOld', headwear: 'straw', hair: 'loose', hairColor: '#f3f4f8', skin: '#7f4d2f' },
  wind: { suit: 'suitMaster', hair: 'curls', hairColor: '#b98443', skin: '#dda36c' },
  shadow: { suit: 'suitMaster', hair: 'mane', hairColor: '#1d1a20', skin: '#f8d8c4' },
  light: { woman: true, suit: 'suitTeacher', hat: false, hair: 'curls', hairColor: '#3f2a20', skin: '#5f3722' },
  arcane: { suit: 'suitScribe', hair: 'beard', hairColor: '#8a5be0', skin: '#c2855a', glasses: true },
  hob: { suit: 'suitHob', headwear: 'straw', hair: 'beard', hairColor: '#f3f4f8', skin: '#dda36c' },
};
const HAIR_KINDS = ['curls', 'tied', 'loose', 'short', 'waves', 'high', 'goatee', 'buns', 'beard'] as const;
/** ...and which of the town's who are women have. */
const WOMENS = new Set<(typeof HAIR_KINDS)[number]>(['loose', 'waves', 'high', 'buns']);
/** Everybody in the plain robe there was, or near enough to it, on the new bodies, if those are being tried. (Not the ranks of an army:
    there's nothing made for them yet, and there are a great many of them.) */
const PLAINLY = new Set<string | undefined>([undefined, 'mage', 'rogueHooded', 'vampire', 'ranger']);
const madeOver = (o: Parameters<typeof makeCharacter>[1], fight: boolean): Parameters<typeof makeCharacter>[1] =>
  isTrying() && !(fight && !o?.suit) && !(o && 'form' in o) && PLAINLY.has(o?.outfit) ? { ...o, outfit: (o?.suit && modelNow(o.suit) ? o.suit : undefined) ?? (o?.woman ? 'mannequinFLite' : 'mannequinLite'), gown: undefined, headwear: o?.headwear === 'crown' || o?.headwear === 'straw' || o?.headwear === 'floppy' ? o.headwear : undefined } : o;
/** Who's come to watch the exam, in the new look (they'd all the one robe, and their hoods up). */
const WATCHERS = [
  { suit: 'suitMaster', hair: 'tied', hairColor: '#1d1a20', skin: SKIN_TONES[4].color },
  { woman: true, suit: 'suitTeacher', hair: 'high', hairColor: '#8f3b22', skin: SKIN_TONES[0].color },
  { suit: 'suitTowns', hair: 'goatee', hairColor: '#b98443', skin: SKIN_TONES[2].color },
  { woman: true, suit: 'suitTeacher', hair: 'curls', hairColor: '#3f2a20', skin: SKIN_TONES[5].color },
  { suit: 'suitMaster', hair: 'waves', hairColor: '#ecc46a', skin: SKIN_TONES[1].color },
  { suit: 'suitTowns', hair: 'short', hairColor: '#3f2a20', skin: SKIN_TONES[3].color },
] as const;
/** The clothes of whoever's here, that have to be here with them. (Anybody else who turns up is in a plain robe, if theirs haven't come in yet.) */
export function suitsFor(sim: Sim): ModelName[] {
  if (!isTrying()) return [];
  const on: (ModelName | undefined)[] = [...BARE, 'mannequinLite', 'mannequinFLite'];
  const b = sim.battle;
  if (b) {
    on.push('suitRook');
    if (b.rival || b.climb || b.hunt) on.push('suitRook', 'suitSelwyn', 'suitKing', 'suitLorne', 'suitRime', 'suitTowns', 'suitKeeper', 'suitVenn');
    // (His people and their children, for what he remembers; and whoever's come to watch the exam.)
    if (b.king) on.push('suitHob', 'suitCraft', 'suitSmock');
    if (b.exam) on.push('suitVenn', ...WATCHERS.map((w) => w.suit));
    return [...new Set(on)] as ModelName[];
  }
  const { stations, tower, cells, lodge, school, cellar } = sim.arena;
  for (const s of stations) if (!s.away) on.push(s.id === 'rook' ? 'suitRook' : s.id === 'arbiter' ? 'suitSelwyn' : s.id === 'tuck' ? 'suitTuck' : s.id === 'reed' ? 'suitReed' : PEOPLE[s.school ?? (s.id === 'venn' ? 'contracts' : s.id)]?.suit);
  for (const who of [...(tower ?? []), ...(cells?.inside ?? [])]) on.push(COUNCIL[who]?.suit);
  if (cells?.asking) on.push('suitVenn', 'suitRook');
  if (lodge?.caller) on.push('suitSelwyn');
  if (lodge?.perrin) on.push('suitRook');
  // (And whoever's been asked round.)
  if (sim.units.some((u) => u.look === 'friend')) on.push('suitTowns', 'suitKeeper', 'suitHob');
  if (sim.units.some((u) => u.def.kind === 'mage' && !u.look)) on.push(inRanks('mage'));
  if (!school && !tower && !cells && !cellar && !lodge) on.push('suitTowns', 'suitKeeper', 'suitKeeperBig', 'suitTeacher', 'suitLoom', 'suitCraft', 'suitSmock');
  if (lodge?.place === 'hall') on.push('suitCraft', 'suitSmock');
  return [...new Set(on.filter((n) => !!n))] as ModelName[];
}
/** Who's about in the town, in the new look: each with clothes, a head of hair and (most of them) a color of their own. In order: six who
    walk round, and three pairs who've stopped to talk. (No `suit`: a mage, in a robe of their hall's color.) */
const TOWNSFOLK: (Person & { dye?: string })[] = [
  { suit: 'suitCraft', headwear: 'straw', hair: 'tied', hairColor: '#b98443', skin: SKIN_TONES[2].color, dye: '#4f7f8f' },
  { woman: true, suit: 'suitSmock', hair: 'buns', hairColor: '#d0672a', skin: SKIN_TONES[0].color, dye: '#7a5f9c' },
  { suit: 'suitTowns', hair: 'goatee', hairColor: '#1d1a20', skin: SKIN_TONES[4].color },
  { woman: true, suit: 'suitKeeper', hair: 'loose', hairColor: '#3f2a20', skin: SKIN_TONES[5].color, dye: '#b0503f' },
  { suit: 'suitLoom', hair: 'short', hairColor: '#ecc46a', skin: SKIN_TONES[1].color, dye: '#3c8a5c', glasses: true },
  { woman: true, suit: 'suitTeacher', hair: 'high', hairColor: '#8f3b22', skin: SKIN_TONES[3].color },
  { suit: 'suitCraft', hair: 'curls', hairColor: '#1d1a20', skin: SKIN_TONES[6].color, dye: '#a4653c' },
  { woman: true, suit: 'suitSmock', headwear: 'straw', hair: 'waves', hairColor: '#1d1a20', skin: SKIN_TONES[2].color, dye: '#3f8a78' },
  { suit: 'suitTowns', hair: 'waves', hairColor: '#6e4128', skin: SKIN_TONES[1].color, dye: '#7d8a4a' },
  { woman: true, hair: 'curls', hairColor: '#ec7fa6', skin: SKIN_TONES[4].color },
  { hair: 'mane', hairColor: '#6e4128', skin: SKIN_TONES[0].color },
  { woman: true, suit: 'suitKeeperBig', hair: 'tied', hairColor: '#b98443', skin: SKIN_TONES[5].color, dye: '#4a6fae' },
];
/** How high the council are in their chairs, and how far forward. (See chamber.ts, where the chairs are made to go with it.) */
const seatHigh = () => (isTrying() ? 0.03 : 0.14);
const seatOut = () => (isTrying() ? 0.45 : 0);
const reedUp = () => (isTrying() ? -0.06 : 0.1);
/** What each thing on the end of a line sounds like. */
const FISHY: Record<string, [SfxId, number][]> = {
  whoosh: [['cast_whoosh', 0.8]],
  land: [['poof', 0.55]],
  wake: [['shimmer', 0.35]],
  bite: [['dive', 0.8], ['pickup', 1]],
  hook: [['swing', 0.9], ['gather', 0.8]],
  catch: [['pickup', 1]],
  cake: [['pickup', 0.9], ['appear', 0.8]],
  bottle: [['open', 0.9], ['appear', 0.9]],
  coins: [['coin', 1]],
  junk: [['tap', 1]],
  miss: [['poof', 0.8]],
};
/** Doors, and desks, with nobody standing at them. */
/** What's taken off to lie down in. */
const WORN = /^(?!Paladin_Helmet$).*_(Hat|Helmet|Hood|Crown|Cape|Cloak)$/;
const UNKEPT = new Set(['meet', 'school', 'leave', 'tower', 'lodge', 'mine', 'neighbor', 'desk', 'bed', 'study', 'petroom', 'fish', 'cellar', 'seal', 'cells', 'inmate']);
/** Mr. Tuck, who's dressed as he always was, and has never been seen with a hair out of place. */
export const TUCK_LOOK = { suit: 'suitTuck' as const, outfit: 'vampire' as const, weapon: 'none' as const, dye: '#2f7a62', hair: 'goatee' as const, hairColor: '#aeb4c0', skin: '#dda36c', cape: false, seed: 0.3 };
/** So far out along the dock, to the right of it, and up off its planks. */
function onDock(along: number, side: number, up: number): [number, number, number] {
  const [x, z] = dockAt(along, side);
  return [x, DOCK.y + up, z];
}
/** Reed, of the Sky Dock: whatever was nearest the bed, and a hat that's been rained on (see dock.ts). */
export const REED_LOOK = { suit: 'suitReed' as const, outfit: 'ranger' as const, weapon: 'none' as const, dye: '#e0a24a', capeDye: '#e0a24a', cape: false, headwear: 'floppy' as const, hair: 'waves' as const, hairColor: '#7a5a48', skin: '#c2855a', seed: 0.62 };
/** Where Selwyn stands, and where she stands to pick something up off the chair. */
const SELWYN_AT = [2.7, -8] as const;
const FETCH = [1.35, -8.7] as const;
/** ...and in Venn's room, the once: from just inside the door, to where she says it. */
const CALLS_FROM = [0.2, STUDY_R - 1.9] as const;
const CALLS_AT = [3.9, -0.6] as const;
/** From so far out along somebody's side of the cells (and so far to the right), looking to so far along it. */
const overBars = (who: Inmate, from: number, side: number, up: number, to: number, side2: number, at: number): [number, number, number, number, number, number] => {
  const [[x, z], [lx, lz]] = [cellAt(who, from, side), cellAt(who, to, side2)];
  return [x, up, z, lx, at, lz];
};
/** Where each of them's seen from, and what's looked at: x, y, z, and x, y, z. */
const COUNCIL_VIEW: Record<View, [number, number, number, number, number, number]> = {
  room: [1.5, 3, 8.4, -0.1, 0.4, -6],
  selwyn: [0.9, 1.75, -4.7, 2.55, 0.72, -8],
  chair: [0, 2, -3.4, 0, 1.2, CHAIR_Z],
  order: [-1.3, 1.9, -3.5, 0.75, 0.85, -9],
  vale: [0.6, 1.8, -2.7, -2.4, 0.72, -3.9],
  krane: [-0.6, 1.8, -2.7, 2.4, 0.72, -3.9],
  loom: [0.6, 1.8, 0.7, -2.4, 0.72, -0.5],
  rime: [-0.6, 1.8, 0.7, 2.4, 0.72, -0.5],
  you: [1, 1.8, 0.4, 0, 0.8, 3.9],
  // (In Lantern House: up the middle of it, whoever keeps it, the two doors, and your desk; and a note, at the foot of one.)
  tansy: [2.6, 1.8, -5, 5.1, 0.8, -9.3],
  up: [1.5, 0.9, 6.5, -1.5, 15, -9],
  neighbor: [-3.4, 1.8, -8.4, -6.7, 0.5, -12.7],
  mine: [-7.6, 2, -5.2, -13, 1.1, -7.7],
  // (Those two from his left: that's the hand that does it.)
  slip: [-8.95, 1.3, -9.3, -6.85, 0.6, -11.9],
  knock: [-9.1, 1.55, -9.3, -6.9, 0.7, -11.9],
  paper: [-0.05, 1.8, DESK_Z - 1.55, 0.05, 0.78, DESK_Z + 1],
  // (And in Venn's room: Venn, the room, and you.)
  venn: [0.7, 1.8, VENN_AT[1] + 3.2, 2.45, 0.78, VENN_AT[1]],
  study: [4.3, 3.6, STUDY_R - 3.4, -0.7, 1.6, -6.4],
  caller: [CALLS_AT[0] - 1, 1.75, CALLS_AT[1] - 3.5, CALLS_AT[0] - 0.1, 0.74, CALLS_AT[1]],
  guest: [2.3, 1.85, VENN_AT[1] + 1, -0.4, 0.78, VENN_AT[1] + 3.6],
  // (And in the Pet Room: Mr. Tuck behind his counter, and all of it.)
  tuck: [1.5, 1.85, TUCK_AT[1] + 4.8, -0.05, 0.85, TUCK_AT[1] + 0.2],
  den: [2.8, 4.6, PETS_R - 2.2, 0, 0.2, -4.8],
  // (And out on the Sky Dock: Reed, nearer; you, past Reed's shoulder; and what there is to see from there.)
  reed: [...onDock(53.7, -3.2, 1.75), ...onDock(49.2, -4.6, 0.95)],
  reedclose: [...onDock(51.75, -6.2, 1.5), ...onDock(49.2, -4.75, 1.12)],
  reedyou: [...onDock(52.5, -4.9, 1.5), ...onDock(50.1, -1.75, 0.95)],
  dock: [...onDock(43.6, 4.4, 4.6), ...onDock(60, -3.5, -1.2)],
  // (And under the tower: the King's coats, his portal, and the seal on it.)
  pegs: [1.2, 1.9, 0.6, -6.6, 1.55, -0.2],
  arch: [2.3, 2, -0.4, -0.1, 1.85, CELLAR_GATE.z],
  seal: [0.55, 2.2, CELLAR_GATE.z + 2.7, 0, 2.1, CELLAR_GATE.z],
  // (And in the cells: all of it, each of them through the bars, and you, from in there with her.)
  cells: [2.6, 2.7, 5.4, -0.5, 1.1, -5],
  guests: overBars('rime', 8.7, -1.5, 1.6, 3.9, -0.1, 0.95),
  ...(Object.fromEntries(INMATES.map((who) => [`cell_${who}`, overBars(who, 4.75, 1.15, 1.6, 8.9, -0.2, 0.95)])) as Record<`cell_${Inmate}`, [number, number, number, number, number, number]>),
};
/** His own people, not all the same; and the children, with nothing in their hands. */
const FRIENDS = [
  FRIEND_LOOK,
  { ...FRIEND_LOOK, dye: '#8d7a4c', capeDye: '#5f6f8a', hair: 'loose' as const, hairColor: '#3f2a20', skin: '#f4b993', seed: 0.15, woman: true, suit: 'suitKeeper' as const },
  { ...FRIEND_LOOK, dye: '#a5674a', capeDye: '#8a6a44', hair: 'beard' as const, hairColor: '#aeb4c0', skin: '#dda36c', seed: 0.65, suit: 'suitHob' as const },
  { ...FRIEND_LOOK, dye: '#7d8a6a', capeDye: '#a5674a', hair: 'curls' as const, hairColor: '#1d1a20', skin: '#5f3722', seed: 0.8 },
  { ...FRIEND_LOOK, dye: '#c7a86a', capeDye: '#6b5a48', hair: 'tied' as const, hairColor: '#d0672a', skin: '#f8d8c4', seed: 0.3 },
];
const KID_LOOK = { tip: '#ffe3a0', weapon: 'none' as const, staff: undefined, blade: '#ffe3a0', trim: '#8a6a44', hat: false, cape: false, child: true };
const KIDS = [
  { ...KID_LOOK, dye: '#c98a4a', capeDye: '#c98a4a', hair: 'short' as const, hairColor: '#ecc46a', skin: '#f8d8c4', seed: 0.2, suit: 'suitTowns' as const },
  { ...KID_LOOK, dye: '#6f8a9a', capeDye: '#6f8a9a', hair: 'buns' as const, hairColor: '#3f2a20', skin: '#a2683f', seed: 0.5, woman: true, suit: 'suitSmock' as const },
  { ...KID_LOOK, dye: '#93a05c', capeDye: '#93a05c', hair: 'curls' as const, hairColor: '#d0672a', skin: '#f4b993', seed: 0.75, suit: 'suitCraft' as const },
];
const MANY = { friend: FRIENDS, kid: KIDS };
const lookOf = (u: Unit) => (u.look === 'friend' || u.look === 'kid' ? MANY[u.look][u.who! % MANY[u.look].length] : LOOKS[u.look as Exclude<Unit['look'], 'kid' | 'you' | undefined>]);
/** Grandmaster Venn, out of the city for once (see embers.ts). */
const VENN_LOOK = { suit: 'suitVenn' as const, dye: '#e9c46a', tip: '#ffe27a', weapon: 'none' as const, staff: undefined, blade: '#ffe27a', trim: '#e0b13c', capeDye: '#8a6a44', hat: false, hair: 'tied' as const, hairColor: '#aeb4c0', skin: '#a2683f', glasses: true, seed: 0 };
const LOOKS = { venn: VENN_LOOK, rime: RIME_LOOK, friend: FRIEND_LOOK, faded: FADED_LOOK, husk: HUSK_LOOK, blank: BLANK_LOOK };
const MIDNIGHT = new THREE.Color('#141848');
const LOOK_GLOW = { venn: '#c09a60', rime: '#5f8fb8', friend: '#c09a60', kid: '#c09a60', faded: '#cfd4e4', husk: '#6a38c8', blank: '#ece6ff', you: '#8a6cff' };
type RookLook = (typeof LOOKS)[keyof typeof LOOKS] | (typeof FRIENDS)[number] | (typeof KIDS)[number] | typeof RIME_LOOK | typeof VENN_LOOK | typeof ROOK_LOOK | typeof ARBITER_LOOK | typeof KING_LOOK | typeof LORNE_LOOK;
/** (The first three are the King's, with a sword in his hand.) */
const ARBITER_BLOWS: Record<number, string> = { 0: '1H_Melee_Attack_Slice_Diagonal', 1: '1H_Melee_Attack_Slice_Horizontal', 2: '2H_Melee_Attack_Spin', 3: 'Spellcast_Raise', 4: 'Spellcast_Shoot' };
/** Rook, hired with you: on a contract, on your side (not in the exam). */
const besideYou = (u: Unit) => !!u.rook && u.team === 0 && (u.rook.role === 'fight' || u.brace > 1);
/** What the camera looks past, even in town: it thins out in front of you instead. */
const THIN = new Set<Obstacle['kind']>(['tree', 'prop', 'pillar', 'fence', 'grave', 'part']);
/** What the blows of whoever's near enough to be watched are, in place of those clips (see foeblows.ts): by `swing`. */
const FOE_BLOWS: Partial<Record<UnitKind, CutName[][]>> = {
  soldier: [['foe.chop', 'foe.slash'], ['foe.back'], ['foe.leap'], ['foe.bash']],
  fiend: [['foe.slash', 'foe.chop'], ['foe.back'], ['foe.leap'], ['foe.chop']],
  brute: [['axe0', 'heavy.axe'], ['heavy.axe'], ['heavy.scythe'], ['axe0']],
  boss: [['heavy.hammer', 'hammer0'], ['axe0'], ['heavy.scythe'], ['heavy.hammer']],
  mage: [['phoenix']],
  spitter: [['phoenix']],
};
const ARBITER_CUTS: CutName[] = ['scythe0', 'scythe1', 'heavy.scythe', 'stormwrath', 'phoenix'];
const ROOK_CUTS: CutName[] = ['spear0', 'spear1', 'heavy.scythe', 'stormwrath'];
const KING_CUTS: CutName[] = ['sword0', 'sword1', 'sword2'];
/** ...and how near that is. */
const WATCHED = 18;
const ROOK_BLOWS: Record<number, string> = { 0: '2H_Melee_Attack_Stab', 2: '2H_Melee_Attack_Spin', 3: 'Spellcast_Raise' };
/** The opening shot's camera: how far behind the soldier it's seen through, and how far out to one side of him. */
/** How far off the portal is seen from, when nobody of yours is there to look up at it. */
const SOLO_BACK = 16;
const INTRO_BACK = 2.5;
const INTRO_OUT = 3.3;
/** How a fighter stands with a foe in front of him and no blow in hand: on guard, not at ease. (Not a champion:
    his long axe held out at the ready would be through the man in front of him.) */
/** How long after a shot he goes on being drawn facing what he shot at (seconds): long enough for the next. */
const AIMS = 0.35;
const ON_GUARD: Partial<Record<UnitKind, string>> = { soldier: 'Unarmed_Idle', fiend: 'Unarmed_Idle' };

/** A blow that has the whole of him, struck on the run: what the arms and the trunk do over legs that go on running. (One he'd
    turn right round for is brought across him instead; and there's no kicking without a leg to do it with.) */
const onTheRun = (clip: string) => (clip.includes('Kick') ? null : clip.includes('Spin') ? '2H_Melee_Attack_Slice' : clip.includes('Jump_Chop') ? '2H_Melee_Attack_Chop' : clip);

/** The mage's casts: which clip, over how long. */
/** (`from`: the clip is joined part-way through, this share of it already gone; `then`: another follows it at once;
    `kick`: a shoulder cannon's recoil, that long after the cast begins: when its shot leaves.) */
const CAST: Record<string, { clip: string; time: number; whole?: boolean; from?: number; then?: { clip: string; time: number }; kick?: number; hold?: number }> = {
  staff: { clip: 'Spellcast_Shoot', time: 0.42 },
  page: { clip: 'Spellcast_Shoot', time: 0.4 },
  fan: { clip: 'Spellcast_Shoot', time: 0.5 },
  storm: { clip: 'Spellcast_Raise', time: 0.65 },
  sword0: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.42 },
  sword1: { clip: '1H_Melee_Attack_Slice_Horizontal', time: 0.42 },
  sword2: { clip: '2H_Melee_Attack_Spin', time: 0.62, whole: true },
  // The arms: each blow of each chain (see ARMS in sim.ts, and arms.ts for what it does).
  gauntlets0: { clip: 'Unarmed_Melee_Attack_Punch_A', time: 0.26 },
  gauntlets1: { clip: 'Unarmed_Melee_Attack_Punch_B', time: 0.26 },
  gauntlets2: { clip: 'Unarmed_Melee_Attack_Punch_A', time: 0.3 },
  gauntlets3: { clip: 'Unarmed_Melee_Attack_Kick', time: 0.5, whole: true },
  daggers0: { clip: 'Dualwield_Melee_Attack_Slice', time: 0.3 },
  daggers1: { clip: 'Dualwield_Melee_Attack_Stab', time: 0.3 },
  daggers2: { clip: 'Dualwield_Melee_Attack_Chop', time: 0.45, whole: true },
  fans0: { clip: '1H_Melee_Attack_Slice_Horizontal', time: 0.36 },
  fans1: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.36 },
  fans2: { clip: '2H_Melee_Attack_Spin', time: 0.6, whole: true },
  chains0: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.4 },
  chains1: { clip: '1H_Melee_Attack_Slice_Horizontal', time: 0.4 },
  chains2: { clip: '2H_Melee_Attack_Spin', time: 0.62, whole: true },
  // (The bow is brought up and drawn, quickly, and then let go: the arrow leaves as the string does.)
  bow0: { clip: 'Ranged_Bow_Draw', time: 0.11, from: 0.45, then: { clip: 'Ranged_Bow_Release', time: 0.4 } },
  bow1: { clip: 'Ranged_Bow_Draw', time: 0.11, from: 0.45, then: { clip: 'Ranged_Bow_Release', time: 0.4 } },
  bow2: { clip: 'Ranged_Bow_Draw', time: 0.15, from: 0.35, then: { clip: 'Ranged_Bow_Release', time: 0.5 } },
  talismans0: { clip: 'Throw', time: 0.4 },
  talismans1: { clip: 'Throw', time: 0.4 },
  talismans2: { clip: 'Throw', time: 0.55 },
  // (A thrust or a sweep of a long weapon is the whole body's: the hips turn and the legs lunge, or it's hardly a blow. Not on
  // the run, though: see `onTheRun`.)
  spear0: { clip: '2H_Melee_Attack_Stab', time: 0.45, whole: true, from: 0.15 },
  spear1: { clip: '2H_Melee_Attack_Stab', time: 0.45, whole: true, from: 0.15 },
  spear2: { clip: '2H_Melee_Attack_Spin', time: 0.6, whole: true },
  scythe0: { clip: '2H_Melee_Attack_Slice', time: 0.58, whole: true },
  scythe1: { clip: '2H_Melee_Attack_Chop', time: 0.5, whole: true, from: 0.2 },
  scythe2: { clip: '2H_Melee_Attack_Spin', time: 0.75, whole: true },
  hammer0: { clip: '2H_Melee_Attack_Chop', time: 0.6 },
  hammer1: { clip: '2H_Melee_Attack_Slice', time: 0.55 },
  hammer2: { clip: 'Melee_1H_Attack_Jump_Chop', time: 0.85, whole: true },
  flail0: { clip: '1H_Melee_Attack_Slice_Horizontal', time: 0.52 },
  flail1: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.52 },
  flail2: { clip: '1H_Melee_Attack_Chop', time: 0.72, whole: true },
  axe0: { clip: '2H_Melee_Attack_Slice', time: 0.62, whole: true },
  axe1: { clip: '2H_Melee_Attack_Chop', time: 0.6, whole: true, from: 0.1 },
  axe2: { clip: '2H_Melee_Attack_Spin', time: 0.75, whole: true },
  cannon0: { clip: '2H_Ranged_Shoot', time: 0.4, kick: 0.14 },
  cannon1: { clip: '2H_Ranged_Shoot', time: 0.4, kick: 0.14 },
  cannon2: { clip: '2H_Ranged_Shoot', time: 0.6, kick: 0.32 },
  drum0: { clip: '1H_Melee_Attack_Chop', time: 0.38, kick: 0.1 },
  drum1: { clip: 'Dualwield_Melee_Attack_Stab', time: 0.38, kick: 0.1 },
  drum2: { clip: 'Dualwield_Melee_Attack_Chop', time: 0.62, whole: true, kick: 0.24 },
  mirror0: { clip: 'Block_Attack', time: 0.36, whole: true },
  mirror1: { clip: 'Unarmed_Melee_Attack_Punch_B', time: 0.36, whole: true },
  mirror2: { clip: 'Blocking', time: 0.7 },
  strings0: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.36 },
  strings1: { clip: 'Dualwield_Melee_Attack_Slice', time: 0.4 },
  strings2: { clip: 'Spellcast_Raise', time: 0.6 },
  // The other three ways to strike with each (arms2.ts): the wind-up is held at its top until it's let go.
  'charge.staff': { clip: 'Spellcast_Raise', time: 0.9, hold: 0.45 },
  'charge.grimoire': { clip: 'Spellcast_Raise', time: 0.9, hold: 0.45 },
  'charge.sword': { clip: '2H_Melee_Attack_Slice', time: 0.9, hold: 0.24 },
  'charge.gauntlets': { clip: 'Unarmed_Melee_Attack_Punch_A', time: 0.9, hold: 0.25 },
  'charge.daggers': { clip: 'Dualwield_Melee_Attack_Slice', time: 0.9, hold: 0.22 },
  'charge.fans': { clip: '2H_Melee_Attack_Slice', time: 0.9, hold: 0.24 },
  'charge.chains': { clip: '2H_Melee_Attack_Chop', time: 0.9, hold: 0.28 },
  'charge.bow': { clip: 'Ranged_Bow_Draw', time: 0.9, hold: 0.9 },
  'charge.talismans': { clip: 'Throw', time: 0.9, hold: 0.3 },
  'charge.spear': { clip: '2H_Melee_Attack_Stab', time: 0.9, hold: 0.24 },
  'charge.scythe': { clip: '2H_Melee_Attack_Slice', time: 0.9, hold: 0.24 },
  'charge.hammer': { clip: '2H_Melee_Attack_Chop', time: 0.9, hold: 0.3 },
  'charge.flail': { clip: 'Spellcast_Raise', time: 0.9, hold: 0.45 },
  'charge.axe': { clip: '2H_Melee_Attack_Chop', time: 0.9, hold: 0.3 },
  'charge.cannon': { clip: '2H_Ranged_Aiming', time: 0.9, hold: 0.5 },
  'heavy.staff': { clip: 'Spellcast_Shoot', time: 0.5, whole: true },
  'heavy.grimoire': { clip: 'Spellcast_Shoot', time: 0.7, whole: true },
  'heavy.sword': { clip: '2H_Melee_Attack_Slice', time: 0.5, whole: true, from: 0.24 },
  'heavy.gauntlets': { clip: 'Unarmed_Melee_Attack_Punch_A', time: 0.5, whole: true, from: 0.25 },
  'heavy.daggers': { clip: 'Dualwield_Melee_Attack_Slice', time: 0.35, whole: true, from: 0.2, then: { clip: 'Dualwield_Melee_Attack_Stab', time: 0.4 } },
  'heavy.fans': { clip: '2H_Melee_Attack_Slice', time: 0.5, whole: true, from: 0.24 },
  'heavy.chains': { clip: '2H_Melee_Attack_Chop', time: 0.8, whole: true, from: 0.2 },
  'heavy.bow': { clip: 'Ranged_Bow_Release', time: 0.6 },
  'heavy.talismans': { clip: 'Throw', time: 0.45, whole: true, from: 0.3 },
  'heavy.spear': { clip: '2H_Melee_Attack_Stab', time: 0.55, whole: true, from: 0.24 },
  'heavy.scythe': { clip: '2H_Melee_Attack_Spin', time: 0.6, whole: true },
  'heavy.hammer': { clip: '2H_Melee_Attack_Chop', time: 0.55, whole: true, from: 0.3 },
  'heavy.flail': { clip: '1H_Melee_Attack_Chop', time: 0.55, whole: true, from: 0.25 },
  'heavy.axe': { clip: '2H_Melee_Attack_Chop', time: 0.55, whole: true, from: 0.3 },
  'heavy.cannon': { clip: '2H_Ranged_Aiming', time: 0.95, kick: 0.02 },
  'air.staff': { clip: 'Spellcast_Raise', time: 0.5 },
  'air.grimoire': { clip: 'Spellcast_Raise', time: 0.6 },
  'air.sword': { clip: '2H_Melee_Attack_Chop', time: 0.55, whole: true },
  'air.gauntlets': { clip: 'Unarmed_Melee_Attack_Punch_B', time: 0.5, whole: true },
  'air.daggers': { clip: 'Dualwield_Melee_Attack_Chop', time: 0.5, whole: true },
  'air.fans': { clip: '2H_Melee_Attack_Chop', time: 0.5 },
  'air.chains': { clip: '2H_Melee_Attack_Chop', time: 0.55, whole: true },
  'air.bow': { clip: 'Ranged_Bow_Draw', time: 0.11, from: 0.45, then: { clip: 'Ranged_Bow_Release', time: 0.5 } },
  'air.talismans': { clip: 'Throw', time: 0.45 },
  'air.spear': { clip: '2H_Melee_Attack_Chop', time: 0.5, whole: true },
  'air.scythe': { clip: '2H_Melee_Attack_Chop', time: 0.55, whole: true },
  'air.hammer': { clip: '2H_Melee_Attack_Chop', time: 0.6, whole: true },
  'air.flail': { clip: '1H_Melee_Attack_Chop', time: 0.6, whole: true },
  'air.axe': { clip: '2H_Melee_Attack_Chop', time: 0.6, whole: true },
  'air.cannon': { clip: '2H_Ranged_Shoot', time: 0.4, kick: 0 },
  'dash.staff': { clip: '2H_Melee_Attack_Spin', time: 0.45, whole: true },
  'dash.grimoire': { clip: 'Spellcast_Shoot', time: 0.4, whole: true },
  'dash.sword': { clip: '1H_Melee_Attack_Slice_Horizontal', time: 0.4, whole: true },
  'dash.gauntlets': { clip: 'Unarmed_Melee_Attack_Punch_B', time: 0.4, whole: true },
  'dash.daggers': { clip: 'Dualwield_Melee_Attack_Slice', time: 0.4, whole: true },
  'dash.fans': { clip: '2H_Melee_Attack_Spin', time: 0.45, whole: true },
  'dash.chains': { clip: '2H_Melee_Attack_Spin', time: 0.45, whole: true },
  'dash.bow': { clip: 'Ranged_Bow_Release', time: 0.4 },
  'dash.talismans': { clip: 'Throw', time: 0.4 },
  'dash.spear': { clip: '2H_Melee_Attack_Stab', time: 0.4, whole: true, from: 0.2 },
  'dash.scythe': { clip: '2H_Melee_Attack_Slice', time: 0.45, whole: true, from: 0.15 },
  'dash.hammer': { clip: '2H_Melee_Attack_Slice', time: 0.5, whole: true, from: 0.15 },
  'dash.flail': { clip: '2H_Melee_Attack_Spin', time: 0.45, whole: true },
  'dash.axe': { clip: '2H_Melee_Attack_Slice', time: 0.5, whole: true, from: 0.15 },
  'dash.cannon': { clip: '2H_Ranged_Shoot', time: 0.45, kick: 0 },
  'charge.drum': { clip: 'Dualwield_Melee_Attack_Chop', time: 0.9, hold: 0.28 },
  'charge.mirror': { clip: 'Blocking', time: 0.9, hold: 0.5 },
  'charge.strings': { clip: 'Spellcast_Raise', time: 0.9, hold: 0.45 },
  'heavy.drum': { clip: 'Dualwield_Melee_Attack_Chop', time: 0.6, whole: true, from: 0.28, kick: 0.12 },
  'heavy.mirror': { clip: 'Block_Attack', time: 0.75, whole: true },
  'heavy.strings': { clip: 'Dualwield_Melee_Attack_Slice', time: 0.6, whole: true, from: 0.15 },
  'air.drum': { clip: 'Dualwield_Melee_Attack_Chop', time: 0.55, whole: true, kick: 0 },
  'air.mirror': { clip: 'Block_Attack', time: 0.5, whole: true },
  'air.strings': { clip: 'Dualwield_Melee_Attack_Chop', time: 0.55 },
  'dash.drum': { clip: 'Dualwield_Melee_Attack_Stab', time: 0.4, whole: true, kick: 0.08 },
  'dash.mirror': { clip: 'Block_Attack', time: 0.4, whole: true },
  'dash.strings': { clip: '2H_Melee_Attack_Spin', time: 0.45, whole: true },
  firebolt: { clip: 'Spellcast_Shoot', time: 0.5 },
  frostshard: { clip: 'Spellcast_Shoot', time: 0.5 },
  spark: { clip: 'Spellcast_Shoot', time: 0.45 },
  fireball: { clip: 'Spellcast_Shoot', time: 0.6 },
  meteor: { clip: 'Spellcast_Raise', time: 0.9 },
  flamewave: { clip: 'Spellcast_Raise', time: 0.6 },
  icelance: { clip: 'Spellcast_Raise', time: 0.55 },
  blizzard: { clip: 'Spellcast_Raise', time: 0.9 },
  thunderclap: { clip: 'Spellcast_Raise', time: 0.6 },
  volley: { clip: 'Spellcasting', time: 0.7 },
  arcaneorb: { clip: 'Spellcast_Long', time: 0.7 },
  frostnova: { clip: 'Spellcast_Raise', time: 0.7 },
  chainlightning: { clip: 'Spellcasting', time: 0.6 },
  mend: { clip: 'Spellcast_Long', time: 1.0 },
  ward: { clip: 'Spellcast_Long', time: 0.8 },
  // The second book (spells2.ts).
  phoenix: { clip: 'Spellcast_Shoot', time: 0.6 },
  hellgate: { clip: 'Spellcast_Raise', time: 0.9 },
  dragonbreath: { clip: 'Spellcast_Long', time: 1.7 },
  supernova: { clip: 'Spellcast_Raise', time: 1.6 },
  glacierpath: { clip: 'Spellcast_Raise', time: 0.6 },
  absolutezero: { clip: 'Spellcast_Raise', time: 1.2 },
  frozencoffin: { clip: 'Spellcast_Long', time: 1.4 },
  winterspears: { clip: 'Spellcasting', time: 0.9 },
  judgment: { clip: 'Spellcast_Raise', time: 0.9 },
  lightningstep: { clip: 'Spellcast_Shoot', time: 0.4 },
  tempestorb: { clip: 'Spellcast_Shoot', time: 0.6 },
  stormwrath: { clip: 'Spellcast_Raise', time: 1.2 },
  singularity: { clip: 'Spellcast_Long', time: 1.2 },
  prismray: { clip: 'Spellcast_Long', time: 2 },
  thousandblades: { clip: 'Spellcast_Raise', time: 1.1 },
  chronolock: { clip: 'Spellcast_Long', time: 1.2 },
  earthenfangs: { clip: 'Spellcast_Raise', time: 0.6 },
  titansthrow: { clip: 'Throw', time: 1 },
  quicksand: { clip: 'Spellcast_Raise', time: 0.8 },
  worldshaker: { clip: 'Spellcast_Raise', time: 1.5 },
  bulwark: { clip: 'Spellcast_Raise', time: 0.7 },
  vacuumblades: { clip: 'Spellcast_Shoot', time: 0.6 },
  cyclone: { clip: 'Spellcast_Long', time: 1.2 },
  downburst: { clip: 'Spellcast_Raise', time: 0.9 },
  eyeofstorm: { clip: 'Spellcast_Long', time: 1.4 },
  graspingdark: { clip: 'Spellcast_Long', time: 1.2 },
  nestofnight: { clip: 'Spellcast_Raise', time: 0.9 },
  shadowtravel: { clip: 'Spellcast_Shoot', time: 0.3 },
  slipstream: { clip: 'Spellcast_Raise', time: 0.45 },
  nightpiercer: { clip: 'Throw', time: 0.7 },
  eclipse: { clip: 'Spellcast_Raise', time: 1.6 },
  riftrend: { clip: '1H_Melee_Attack_Slice_Diagonal', time: 0.5 },
  genesis: { clip: 'Spellcast_Raise', time: 1.4 },
  galecrescent: { clip: 'Spellcast_Shoot', time: 0.35 },
  rampart: { clip: 'Spellcast_Raise', time: 0.6 },
  dawnsentinel: { clip: 'Spellcast_Raise', time: 0.9 },
  latticeward: { clip: 'Spellcast_Shoot', time: 0.35 },
  scalesoftruth: { clip: 'Spellcast_Raise', time: 0.9 },
  locustswarm: { clip: 'Spellcast_Raise', time: 0.7 },
  parasite: { clip: 'Throw', time: 0.6 },
  downpour: { clip: 'Spellcast_Raise', time: 0.8 },
  snowstorm: { clip: 'Spellcast_Raise', time: 0.8 },
  drought: { clip: 'Spellcast_Raise', time: 0.8 },
  grudgestar: { clip: 'Spellcast_Raise', time: 0.6 },
  blooddraw: { clip: 'Spellcast_Raise', time: 0.9 },
  longwaydown: { clip: 'Walking_A', time: 0.6 },
  subjugate: { clip: 'Idle', time: 0.6 },
  mercenary: { clip: 'Spellcast_Raise', time: 0.6 },
  medic: { clip: 'Spellcast_Raise', time: 0.6 },
  dowser: { clip: 'Spellcast_Raise', time: 0.6 },
  quartermaster: { clip: 'Spellcast_Raise', time: 0.6 },
  pyrebeast: { clip: 'Spellcast_Raise', time: 1.4 },
  skyspiral: { clip: 'Unarmed_Melee_Attack_Kick', time: 0.5 },
  thunderfang: { clip: 'Spellcast_Shoot', time: 0.4 },
  hundredpalms: { clip: 'Unarmed_Melee_Attack_Punch_A', time: 0.3 },
  tidewyrm: { clip: 'Spellcast_Raise', time: 1.2 },
  whiteout: { clip: 'Spellcast_Raise', time: 1.2 },
  stillwind: { clip: 'Idle', time: 0.6 },
  bladechoir: { clip: 'Spellcast_Raise', time: 1.4 },
  blackpyre: { clip: 'Spellcast_Shoot', time: 0.5 },
  gravemoon: { clip: 'Spellcast_Raise', time: 1.4 },
  stormdrake: { clip: 'Spellcast_Raise', time: 1.4 },
  abyssorbs: { clip: 'Spellcast_Shoot', time: 0.6 },
  heavenbreak: { clip: 'Spellcast_Raise', time: 0.6 },
  reaperstoll: { clip: 'Spellcast_Raise', time: 1 },
  dawnlances: { clip: 'Spellcast_Raise', time: 1.1 },
  sanctuary: { clip: 'Spellcast_Long', time: 1.4 },
  starfall: { clip: 'Spellcast_Raise', time: 1.4 },
  halo: { clip: 'Spellcast_Raise', time: 1 },
};

/** A figure on screen: an animated character, or (if its model didn't load) the simple stand-in. */
interface Body {
  root: THREE.Object3D;
  ch: Character | null;
  rig: Rig | null;
  flash: THREE.MeshPhongMaterial[];
}

/** A war of hundreds, drawn for a phone (see crowd.ts): at most this many whole animated figures, the nearest, within
    FULL_RANGE metres; the next few out are copies of the models, all drawn together; everyone else in sight, lighter copies of those in
    the mist (which closes in at about 52 metres). Figures are handed on from whoever falls back out of range to
    whoever comes in, rather than made anew. */
const FULL_RANGE = 18;
const STAMP_RANGE = 40;
/** How much is drawn, from everything (0) down: stepped down by itself on a phone that can't keep up (see pace()).
    `full` whole figures and `stamps` copies at most; the `near` nearest figures move every frame and the rest
    every other one; the shadows are redrawn every `shadows` frames; and how hard the ground's `bumps` catch the light
    (and how much of the unevenness in the figures' paint is worked out). */
/** How strongly bright things glow, and how much darker the corners are (see post.ts). */
const GLOW = 0.05;
const VIGNETTE = 0.16;
const QUALITY = [
  { full: 10, stamps: 30, near: 4, shadows: 2, bumps: 1 },
  { full: 8, stamps: 16, near: 3, shadows: 2, bumps: 1 },
  { full: 6, stamps: 8, near: 3, shadows: 3, bumps: 0.6 },
  { full: 4, stamps: 4, near: 2, shadows: 4, bumps: 0 },
];
/** How thick the mist is (a share of its banks) at full detail; less as the detail steps down. */
const MIST = 0.7;
/** How near a health bar stops growing. */
const BAR_NEAR = 8;
/** Health bars drawn at once, at most. */
const BARS_MAX = 48;
const SEEN_RANGE = 56;
/** Stood in a special move's reach, though it isn't holding them: however far apart from the battle it is, they're there. */
const inIt = (cut: Cut, uid: number) => {
  if (cut.rest) for (const u of cut.rest.keys()) if (u.uid === uid) return true;
  return false;
};
/** No more new figures than this are built in one frame (each takes a moment: a stutter if a company arrives at once). */
const BUILD_PER_FRAME = 3;
/** How strongly each figure glows its side's colour. */
const TEAM_HUE = 0.12;
/** The one color anybody is for the moment a great blow lands on them (see CutVictim.struck). */
const STRUCK = new THREE.Color('#ff2340');

interface UnitView {
  body: Body;
  /** The coat he's in (see `coatOf`); none yet, for one just brought out. */
  coat?: number;
  /** Just brought into the scene: placed this frame whatever its turn. */
  fresh: boolean;
  /** ...and taken over from how he was drawn till then, as he stood. */
  handed?: boolean;
  /** What it holds is out of sight (struck from its hands in a special move). */
  bare?: boolean;
  state: string;
  flash: number;
  deadFor: number;
  frameSkip: number;
  pendingDt: number;
  /** How many blows it has thrown (so a soldier varies its swings), and its guard last frame (a new parry shows). */
  swings: number;
  guard: number;
  /** As it was last frame, to see what's new: the blows it had thrown, its guard raised for one coming, a hop aside, a
      cheer; how many times it has been struck; and where it has got to in being knocked flat (0 on its feet, 1 down,
      2 getting up). */
  blows: number;
  /** The way it's shown facing: it turns to where the sim has it facing over a moment, not in a frame. */
  yaw: number;
  brace: number;
  dodge: number;
  cheer: number;
  hits: number;
  floored: number;
  /** Hopping aside, and held so. */
  hop?: { ahead: number; left: number } | null;
  /** Going down (or down) the way falls.ts has it: which way, and for how long now. Nothing: as the clips do it. */
  fall?: { way: FallWay; t: number } | null;
  /** How far into swatting at locusts it is (0..1). */
  swat?: number;
  /** How far he's floating (0..1): see `afloat`. */
  float?: number;
  /** How far locked up he is, with lightning going through him (0..1). */
  volts?: number;
  /** How far down on one knee (0..1). */
  knelt?: number;
  /** In the last push of it (see pouring.ts): how far in, how they have themselves, and what they're letting go of. */
  poured?: { k: number; s: Stance; off: Stance };
  /** How far through a roll it was, last frame (0: not rolling). */
  rolls?: number;
  /** When (by the scene's clock) the blow it is throwing lands. */
  strikeAt: number;
  /** Where the point of its blade was when it last left a streak, and when. */
  tip?: [number, number, number];
  tipAt: number;
  /** Its size as built (a special move can shrink it). */
  size: number;
}

interface BannerView {
  group: THREE.Group;
  x: number;
  z: number;
  cloth: THREE.Mesh;
  ring: THREE.Mesh;
  mat: THREE.MeshPhongMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

/** A soft glowing bubble, brightest at its rim. */
function wardMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uTime; uniform float uAlpha;
      varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main() {
        float rim = pow(1.0 - abs(dot(vN, vV)), 2.2);
        float bands = 0.5 + 0.5 * sin(vP.y * 9.0 - uTime * 4.0);
        float a = (rim * 0.85 + 0.08 + bands * 0.07) * uAlpha;
        gl_FragColor = vec4(uColor * (0.7 + rim), a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

/** A shaft of light: bright down its middle and soft at the edges (not a glowing tube), faint at its foot, with
    streaks running up it. */
function beamMaterial(color: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mv.xyz;
        vUv = uv;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec2 vUv;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float streak = 0.7 + 0.3 * sin(vUv.y * 55.0 - uTime * 16.0 + sin(vUv.x * 31.4) * 2.0);
        float a = pow(facing, 2.2) * streak * smoothstep(0.0, 0.12, vUv.y) * uOpacity;
        gl_FragColor = vec4(uColor, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

const NOT_TAKEN = { hidden: false, lift: 0, tilt: 0, roll: 0, turn: 0 };
const smooth01 = (k: number) => {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
};

/** Bring the scene's matrices up to date for drawing, as three.js would itself, but passing over whatever is hidden
    (pools of spare shots, rings and sparks: most of the scene, most of the time) and, but for where it stands, any
    figure that isn't animated this frame (see drawUnit). Bones are hidden only from the drawing, so they're still followed. */
const casters = new Set<THREE.Skeleton>();
const moved = new THREE.Matrix4();
/** Move along whatever is drawn of a figure that's resting this frame, by as much as the figure itself has `moved`. (Its
    bones needn't be: the skin is measured from them as they last were, and then moved with it.) */
function carry(o: THREE.Object3D, lit: boolean) {
  if (!o.visible && !(o as THREE.Bone).isBone) return;
  if ((o as THREE.Mesh).material) {
    o.matrixWorld.premultiply(moved);
    if (!lit && (o.layers.mask & (1 << GLOW_LAYER)) !== 0) {
      GLOWING.push(o);
      lit = true;
    }
  }
  for (const c of o.children) carry(c, lit);
}
function sweep(o: THREE.Object3D, force: boolean, lit = false) {
  if (!o.visible && !(o as THREE.Bone).isBone) {
    o.matrixWorldNeedsUpdate = true; // (all of it, when it's next looked at)
    return;
  }
  const { rest } = o.userData;
  if (rest) {
    // Not animated this frame, but still going where it's going: the figure as it was posed is moved along whole.
    o.matrixWorldNeedsUpdate = true;
    const at = o.userData.at as THREE.Matrix4 | undefined;
    if (!at) return;
    place(o, true);
    moved.copy(at).invert().premultiply(o.matrixWorld);
    at.copy(o.matrixWorld);
    for (const c of o.children) carry(c, lit);
    return;
  }
  if (o.matrixAutoUpdate) {
    place(o, o.matrixWorldAutoUpdate);
    // (Where it was last drawn: see above. `rest` is only ever set, true or false, on a soldier.)
    if (rest === false) ((o.userData.at as THREE.Matrix4 | undefined) ??= o.userData.at = new THREE.Matrix4()).copy(o.matrixWorld);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  } else if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix);
      else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    }
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  // Whatever is drawn as light glows (see post.ts), and a shape of light fades toward its outline.
  const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
  if (mat && !Array.isArray(mat)) {
    const basic = (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial && (o as THREE.Mesh).isMesh;
    if (isLight(mat) && !lying(o)) {
      o.layers.enable(GLOW_LAYER);
      if (!lit) GLOWING.push(o);
      lit = true;
    } else o.layers.disable(GLOW_LAYER);
    // (Three.js draws a see-through thing with two sides twice, its far side and then its near, and settles its shader
    // afresh each time. Light only adds up, whichever comes first: once will do.)
    if (mat.blending === THREE.AdditiveBlending && !mat.depthWrite) mat.forceSinglePass = true;
    if (basic && isLight(mat)) soften(mat as THREE.MeshBasicMaterial, standsUp((o as THREE.Mesh).geometry));
  }
  const skinned = o as THREE.SkinnedMesh;
  if (skinned.isSkinnedMesh) {
    skinned.bindMatrixInverse.copy(skinned.bindMode === THREE.DetachedBindMode ? skinned.bindMatrix : skinned.matrixWorld).invert();
    once(skinned.skeleton);
    if (skinned.castShadow) casters.add(skinned.skeleton); // (see render)
  } else if ((o as THREE.Camera).isCamera) (o as THREE.Camera).matrixWorldInverse.copy(o.matrixWorld).invert();
  const children = o.children;
  for (let i = 0, n = children.length; i < n; i++) sweep(children[i], force, lit);
}

export class WorldScene {
  private post: PostFx | null = null;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private light: Lighting;
  private glows: Glow[] = [];
  private geo = figureGeometry();
  private hero!: Body;
  /** Which form they're seen in; how long since it last changed (-1: a while ago), and the light it happens in. */
  private shape: OutfitId = 'wizard';
  private morph = -1;
  private cocoon: Record<'shell' | 'ring', THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>> | null = null;
  private downhill = new Downhill();
  /** What he last let fly at: which way that was, how long he's still to be drawn facing it, and which of the ways of going sideways his
      legs are in for it. */
  private aimed: { yaw: number; for: number; off: boolean; dir: 'back' | 'left' | 'right' | undefined } = { yaw: 0, for: 0, off: false, dir: undefined };
  private heroState = { rooted: false, casts: 0, down: false, blinkCd: 0, flash: 0, castColor: new THREE.Color(), castGlow: 0, blade: 0, lit: false, swing: 0, flip: 1, spin: 0, squash: 0, travel: '', slam: false, deflects: 0, fell: 0, yaw: NaN, air: false, charge: 0, shut: false, lying: false, pose: '', faced: NaN };
  /** What the hero fights with, and its colours. */
  private weapon: WeaponKind = 'staff';
  private staffId: StaffId = 'wand';
  /** The weapon's only out while it's in use (a choice of theirs): how far out it is (0..1), how much longer it's wanted, and
      the hole in the air it comes out of and goes back into, one to a hand. */
  private stowed = false;
  private out = 1;
  private wanted = 0;
  private slits: Portal[] = [];
  private bladeColor = new THREE.Color('#4fd8ff');
  private book: Book | null = null;
  /** He's on one of the new bodies; and there's a battle on. */
  private newBody = false;
  private fighting = false;
  /** What hangs about a form from the King's Stair. */
  private aura: Aura | null = null;
  /** Under a form that floats (see `floats` in manners.ts). */
  private shade: Shade | null = null;
  /** ...and about whoever's at the top of the King's Stair, till it's yours. */
  private dread: { aura: Aura; uid: number; x: number; y: number; z: number; t: number } | null = null;
  /** How the form they're in dashes, if it isn't the usual way (see dashes.ts). */
  private dashes = new Dashes();
  private ties = new TieView();
  private feast = new ParasiteView();
  private ownDashes = new Set<number>();
  private arena: Arena;
  private landAt = (x: number, z: number) => this.arena.heightAt(x, z);
  private dashing: DashFrame = { dt: 0, clock: 0, x: 0, y: 0, z: 0, yaw: 0, dash: null, ground: this.landAt, root: this.scene };
  private forged = false;
  private enchant: Enchantment | undefined;
  private leaving: TrailId | null = null;
  private bookGlow = new THREE.Color();
  private bookPos = new THREE.Vector3();
  private bookVel = new THREE.Vector3();
  private bookPlaced = false;
  /** What's being cast from it; how long the hand stays under it after (where there's no fight on); and how far out its
      place at your shoulder is, for the breadth of you. */
  private bookCast: Tome | null = null;
  private bookUse = 0;
  private bookOut: number | null = null;
  /** The hero's head bone (null if the stand-in figure has none; undefined until looked for). */
  private heroHead: THREE.Object3D | null | undefined = undefined;
  private heroLeft: THREE.Object3D | null | undefined = undefined;
  private swingTrail: SwingTrail | null = null;
  /** Magacia's portal, and the one torn open over a fight. */
  private hubPortal: HubPortal | null = null;
  private cellar: Cellar | null = null;
  private cells: Cells | null = null;
  /** Magacia: the schools' crests, who's walking about; or the inside of a school. */
  /** Over whoever in the city has something to say to you: gold if you came to ask, blue if they did. */
  private guide = new Guide();
  /** Over the heads of whoever you're on: who has one now, and how much of the top of the screen to keep clear of (in points). */
  private plates = new Plates();
  marked: readonly Marked[] = [];
  busy = 62;
  sides: readonly [number, number] = [0, 0];
  private marks: { who: string; mark: THREE.Group; ink: THREE.MeshBasicMaterial; y: number; bang: THREE.Object3D; hook: THREE.Object3D }[] = [];
  private crests: { sign: THREE.Mesh; y: number; rot: number; ring: THREE.Mesh }[] = [];
  /** Those of them out of the way of a special move's shot. */
  private cleared = new Set<THREE.Object3D>();
  private folk: { body: Body; walk?: { r: number; a: number; v: number }; wait: number; lag: number; pair?: number; turn?: number; said?: number; doing?: Doing }[] = [];
  private hall: Hall | null = null;
  /** ...or the Concord's room, up its tower. */
  private chamber: Chamber | null = null;
  /** ...or Lantern House. */
  private lodge: Lodge | null = null;
  private den: PetRoom | null = null;
  private night: NightView | null = null;
  private feather: FeatherView | null = null;
  /** How far the picture's gone over to your bed. */
  private abed = 0;
  private dear = 0;
  private dearSide = 0;
  private dearAt = new THREE.Vector3();
  private dearOf = new THREE.Vector3();
  private homage = 0;
  private shotAt = new THREE.Vector3();
  private shotOf = new THREE.Vector3();
  private skyGate: Portal | null = null;
  /** What fills Magacia's gate, and where it's been turned to. */
  private hubGate: Portal | null = null;
  private bound: Gate['to'];
  private there: Vista | undefined;
  private gateOpen = 0;
  /** Whether a sky portal is open now (each new one opens with a flash). */
  private gateLive = false;
  /** How long you've been coming down it, on the first drop. */
  private gateDown = 0;
  /** Falling in battle: the column of light that draws you up into the portal, and how bright it is. */
  private beam: { group: THREE.Group; core: THREE.ShaderMaterial; haze: THREE.ShaderMaterial } | null = null;
  private beamGlow = 0;
  /** How far the camera has come round to watch you go up the beam, and how far it has looked up it after you. */
  private upView = 0;
  private upLook = 0;
  /** 0..1: how far the camera has pulled back and up to watch you fall. */
  private dropView = 0;
  private spinView = 0;
  /** The opening shot of a first drop: how much of the view is his (1) rather than the game's own camera (0), and how
      far it's turned up at the sky (for the mist to part). */
  private introWeight = 0;
  /** Which side of the soldier it's seen through the opening shot is filmed from: -1 his sword arm's, 1 his shield's. */
  private introSide = -1;
  private warm: THREE.Group | null = null;
  private introSky = 0;
  private introEye = new THREE.Vector3();
  /** Which way the opening shot looks across the fight, and the frame's time step (for easing it). */
  private introYaw = 0;
  /** The middle of the fight it's on. */
  private introPair = new THREE.Vector3();
  private cutLook = new THREE.Vector3();
  private introDt = 0;
  private introLook = new THREE.Vector3();
  private tmp3 = new THREE.Vector3();
  private introUp = 0;
  private mist: Mist | null = null;
  /** The cloud you fall in through (hiding the edges of the field), and how much of it there is just now. */
  private deck: CloudDeck | null = null;
  private deckK = 0;
  private water: THREE.Mesh | null = null;
  private paperMat = pageMaterial();
  private slashGeo = new Map<number, THREE.BufferGeometry>();
  private tipColor = new THREE.Color();
  /** What a burning weapon's flame cools to: its own colour, toward violet. */
  private auraColor = new THREE.Color();
  /** Resonance: how hard the weapon rings (0 to 3), the places on it the light comes off, its element's colour and
      white-hot heart, and those of the weapon's own materials that glow with it. */
  private resonance = 0;
  private resAt: THREE.Object3D[] = [];
  private resMats: THREE.MeshPhongMaterial[] = [];
  private resColor = new THREE.Color();
  private resCore = new THREE.Color();
  private resBeat = 0;
  /** (Somewhere to put the ground's slope under a figure.) */
  private slope: [number, number] = [0, 0];
  private ward: THREE.Mesh;
  private wardMat: THREE.ShaderMaterial;
  private lattice = new LatticeView();
  private snowfall = new Snowfall();
  private weather = new WeatherView();
  private flood = new FloodView();
  private units = new Map<number, UnitView>();
  /** Figures nobody is using just now, by kind and side. */
  private spare = new Map<string, UnitView[]>();
  /** Who gets a whole figure (chosen every few frames). */
  private full = new Set<number>();
  private nearest = new Set<number>();
  private fullAge = 0;
  private fullCut = false;
  private built = 0;
  /** Everyone else in sight (see crowd.ts), and which of them are near enough to be copies of the models. */
  private crowd: Crowd;
  /** The battle's contract (none in Magacia): whose soldiers these are, and so what they look like. */
  private contract?: ContractDef;
  private mid = new Set<number>();
  /** What each of the others is in the middle of (see ranks.ts). */
  private ranks = new WeakMap<Unit, Ranker>();
  /** Counts the times they've been seen to. */
  private turn = 0;
  private shots: THREE.Mesh[] = [];
  private halos: THREE.Mesh[] = [];
  private haloMats = new Map<string, THREE.MeshBasicMaterial>();
  private shotMats = new Map<string, THREE.MeshBasicMaterial>();
  private effects: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private pickups: THREE.Mesh[] = [];
  private pickupMats = { bag: paint('#fff0c4', { emissive: '#ffb93a', emissiveIntensity: 0.7 }), gold: paint('#ffd24a', { emissive: '#c98a00', emissiveIntensity: 0.5 }), mana: glow('#6fb6ff'), health: glow('#ff6b8a'), scroll: paint('#ffedbe', { emissive: '#ffb93a', emissiveIntensity: 0.55 }) };
  private banners: BannerView[] = [];
  private aimRing: THREE.Mesh;
  /** The lock-on marker: arrowheads closing round the foe, and a gem over its head. */
  private lockMarks = new THREE.Group();
  private lockGem: THREE.Mesh;
  /** Where the camera follows: the hero, smoothed, so a blink or a respawn glides instead of jumping. */
  private focus = new THREE.Vector3();
  private focusV = new THREE.Vector3();
  /** How far the lens has opened for a dash. */
  private rush = 0;
  /** On the wing: how far into it (0..1), how near to full speed, how far over (nose down, and into the turn), and the
      light off the points of the wings. */
  private wing = { k: 0, fast: 0, tilt: 0, roll: 0, own: false, gale: false, light: null as [string, string] | null, trails: [] as SwingTrail[] };
  private spin: THREE.Object3D[] = [];
  private saidN = -1;
  private saidFor = 0;
  /** Selwyn's list, in her hand. (All forty-one pages.) */
  private pages: THREE.Mesh | null = null;
  private keepers: { body: Body; station: string; cheer: number; examiner?: boolean; lag?: number; sits?: boolean; said?: number; point?: number; turn?: number; doing?: Doing; reads?: number }[] = [];
  /** How far through the exam they'd got when they last cheered. */
  private cheered = 0;
  private spearlight?: SpearLight;
  private teamColors: [THREE.Color, THREE.Color, THREE.Color];
  /** The glow each side's figures carry, so you can tell them apart at a glance (see TEAM_HUE). */
  private teamHue: [THREE.Color, THREE.Color, THREE.Color];
  private particles = new Particles();
  private rubble: Rubble | null = null;
  /** The battlefield's ground as drawn (craters are dug into it: see `redig`), its colours as first painted, how
      burnt each corner of it is, and the grass and stones strewn over it. */
  private land: { geo: THREE.BufferGeometry; base: Float32Array; burn: Float32Array; burnt: THREE.Color; earth: string; under?: Float32Array } | null = null;
  /** The steps Mind the Step leaves in it (see stonerings.ts); `land.under`: how far under them the bare ground's drawn. */
  private rings = new StoneRings();
  private dressing: THREE.Group | null = null;
  /** What stands on the field, its grass, its horizon, and what lives there (see scenery.ts, terrain.ts, life.ts). */
  private scenery: Scenery | null = null;
  private map: GroundMap | null = null;
  /** The shade on the ground round the foot of all that (see contact.ts). */
  private contact: Contact | null = null;
  private grass: Grass | null = null;
  private falling: Falling | null = null;
  private beams: Sunbeams | null = null;
  private life: Life | null = null;
  private backdrop: Backdrop | null = null;
  private misty = MIST;
  private seaClock = { value: 0 };
  private bolts = new Bolts();
  private lastEffect = 0;
  /** What was so last frame, for the sounds that mark a change (a portal opening, a special move beginning...). */
  private irongate?: THREE.Group;
  private gateUp = 0;
  private stump?: THREE.Object3D;
  private heard = { travel: '', gate: false, intro: 0, spin: -1, cut: '', at: 0, shook: 0, hits: 0, total: false, flash: 0, casts: 0 };
  private shake = 0;
  private emitCarry = 0;
  private fx = {
    sphere: new THREE.SphereGeometry(1, 14, 10),
    ring: new THREE.TorusGeometry(1, 0.06, 6, 32).rotateX(Math.PI / 2),
    disc: new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2),
    shot: new THREE.SphereGeometry(1, 10, 8),
    shard: new THREE.OctahedronGeometry(1, 0).scale(0.6, 0.6, 1.9),
    rock: new THREE.DodecahedronGeometry(1, 0),
    arrow: new THREE.BoxGeometry(0.5, 0.5, 5),
    coin: new THREE.CylinderGeometry(0.32, 0.32, 0.09, 12).rotateX(Math.PI / 2),
    mote: new THREE.OctahedronGeometry(0.34, 0),
    scroll: mergeGeometries([new THREE.CylinderGeometry(0.3, 0.3, 1.1, 14), new THREE.CylinderGeometry(0.4, 0.4, 0.12, 14).translate(0, 0.6, 0), new THREE.CylinderGeometry(0.4, 0.4, 0.12, 14).translate(0, -0.6, 0), new THREE.CylinderGeometry(0.33, 0.33, 0.16, 14)])!.rotateZ(1.1),
    bar: new THREE.PlaneGeometry(1, 0.13),
  };
  private stoneMat = paint('#8f877b');
  private rockMat = paint('#5a3a2e', { emissive: '#ff4a10', emissiveIntensity: 0.55 });
  private barBack = glow('#1c1c28', 0.7);
  private barMats = [glow('#5fe07a'), glow('#ff5a4a')];
  /** Everyone's health bars, drawn in three goes: the dark backs, and each side's fill. */
  private bars!: { back: THREE.InstancedMesh; fill: [THREE.InstancedMesh, THREE.InstancedMesh]; n: number; fills: [number, number] };
  private barM = new THREE.Matrix4();
  private barS = new THREE.Vector3();
  private barP = new THREE.Vector3();
  /** Frames drawn, and how much is being drawn (an index into QUALITY). */
  private frameNo = 0;
  /** What the camera takes in, and the figures it doesn't (see lookAway). */
  private view = new THREE.Frustum();
  private viewM = new THREE.Matrix4();
  private ball = new THREE.Sphere();
  private unseen: THREE.Object3D[] = [];
  private quality = 0;
  /** The phone's pace: its frame time lately (ms), and how long it has run slow or easily. */
  private paceMs = 16.7;
  private slowFor = 0;
  private easyFor = 0;
  private holdFor = 0;
  /** How long since a step back up, and how long to stay down after the next step down. */
  private upFor = 1e9;
  private wary = 20;
  private clock = 0;
  /** (0: it's not been stood anywhere yet.) */
  private camDistance = 0;
  /** Where the camera you play by is, whoever has it now; and how far those in front of you have opened up (see clearing.ts). */
  private behind = new THREE.Vector3();
  private gap = 0;
  private lanternAt = 0;
  private size: [number, number] = [1, 1];
  private shift = 0;
  private turned = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  /** Special moves: their cutaways, shown. */
  private stage: CutStage;
  private hooks = {
    anim: (who: 'hero' | number, clip: string, dur: number, hold: boolean) => this.cueAnim(who, clip, dur, hold),
    scorch: (x: number, z: number, r: number) => this.rubble?.scorch(x, z, r),
    sound: (id: string, x: number, z: number, reach: number, vol: number) => this.sound(id as SfxId, x, z, reach, vol),
  };
  /** How each spell's missile in flight is shown: as a prop of the special moves' kind (see cutscene.ts). */
  private shotProps: CutProp[] = [];
  private inCut = false;
  private fov = 62;

  /** `behind`: only the picture behind a menu, where nobody casts anything. */
  constructor(sim: Sim, look: Look, width: number, height: number, behind = false) {
    const arena = (this.arena = sim.arena);
    this.contract = sim.battle?.contract;
    this.fighting = !!sim.battle;
    const pal = paletteOf(arena);
    this.teamColors = [new THREE.Color(look.teams[0]), new THREE.Color(look.teams[1]), new THREE.Color('#7b818d')];
    this.teamHue = [new THREE.Color('#2a5cff'), new THREE.Color('#ff2a1a'), new THREE.Color('#5d6470')];
    if (sim.battle?.exam) {
      // (Conjured armour, not anyone's army: grey, with the violet of what moves it showing through.)
      this.teamColors[1].set('#6a6f8c');
      this.teamHue[1].set('#7a5cff');
    }
    const haze = new THREE.Color('#8b8f9a');
    this.crowd = new Crowd(
      this.scene,
      this.teamColors.map((c) => c.clone().lerp(haze, 0.35)),
      this.teamColors,
      (kind, team) => {
        const k = kind as UnitKind;
        const monster = k === 'fiend' || k === 'spitter' || k === 'boss';
        const ch = makeCharacter(CHARACTER_OF[k], { dye: monster ? undefined : '#' + this.teamColors[team].getHexString(), outfit: this.modelOf(k, team as Team) });
        for (const m of ch?.flash ?? []) {
          m.emissive.copy(this.teamHue[team]);
          m.emissiveIntensity = TEAM_HUE;
        }
        return ch;
      },
      (kind) => habitsOf(kind as UnitKind),
      this.teamHue,
      TEAM_HUE,
      (plain) => plastic(plain, true),
    );
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 400);
    this.size = [width, height];
    this.particles.setScale(height, this.camera.fov);
    this.light = new Lighting(this.scene, pal);
    setGround((x, z) => arena.heightAt(x, z), arena.halfX, arena.halfZ);
    this.stage = new CutStage(this.scene, this.camera, behind);

    // (The scene's matrices are brought up to date by sweep(), below, which passes over whatever is hidden.)
    this.scene.matrixWorldAutoUpdate = false;
    const barMesh = (mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(this.fx.bar, mat, BARS_MAX);
      m.frustumCulled = false;
      m.count = 0;
      return m;
    };
    this.bars = { back: barMesh(this.barBack), fill: [barMesh(this.barMats[0]), barMesh(this.barMats[1])], n: 0, fills: [0, 0] };
    this.bars.fill[0].renderOrder = this.bars.fill[1].renderOrder = 1;
    this.scene.add(this.bars.back, ...this.bars.fill);

    this.scene.add(this.buildGround(sim), this.rings.group);
    if (pal.mist) {
      this.mist = new Mist(pal.mist.color);
      this.mist.setDensity((this.misty = pal.banks ?? MIST));
      this.scene.add(this.mist.group);
    }
    if (arena.kind === 'battle') {
      // (Sunlit white, with a little of the field's haze in it.)
      this.deck = new CloudDeck(new THREE.Color('#ffffff').lerp(new THREE.Color(pal.mist?.color ?? '#dbe7ee'), 0.3));
      this.scene.add(this.deck.group);
    }
    if (arena.kind === 'battle' && arena.obstacles[0]?.kind === 'fountain') {
      const props = buildHubProps(arena.obstacles, arena.heightAt);
      this.spin = props.spin;
      this.scene.add(props.group);
    }
    if (arena.kind === 'hub') {
      if (arena.school) this.scene.add((this.hall = new Hall(arena.school)).group);
      if (arena.lodge?.place === 'pets') this.scene.add((this.den = new PetRoom()).group);
      else if (arena.lodge) this.scene.add((this.lodge = new Lodge(arena.lodge.place, look.robe ?? undefined)).group);
      else if (arena.tower) this.scene.add((this.chamber = new Chamber(!!arena.stairs, !!arena.laid)).group);
      else if (arena.cellar) {
        this.scene.add((this.cellar = new Cellar(arena.cellar === 'open')).group);
        this.hubPortal = this.cellar.gate;
      } else if (arena.cells) this.scene.add((this.cells = new Cells(arena.cells.inside, arena.cells.over)).group);
      else {
        const props = buildHubProps(arena.obstacles, arena.heightAt);
        this.spin = props.spin;
        this.hubPortal = props.portal;
        this.scene.add(props.group);
        this.raiseCrests(arena);
        if (arena.dock) this.scene.add((this.dock = new DockView(arena.dock.floor)).group);
      }
      this.raiseMarks(arena);
      this.gatherFolk(arena);
      // A keeper stands at each station, facing the plaza.
      arena.stations.forEach((s, i) => {
        if (UNKEPT.has(s.id) || s.away) return;
        const body = this.makeBody('mage', s.id === 'rook' ? ROOK_LOOK : s.id === 'arbiter' ? ARBITER_LOOK : s.id === 'tuck' ? TUCK_LOOK : s.id === 'reed' ? REED_LOOK : { dye: s.color, tip: s.school ? ELEMENT_COLOR[s.school] : '#ffe27a', seed: i * 0.37, ...PEOPLE[s.school ?? (s.id === 'venn' ? 'contracts' : s.id)] }, () => wizardRig(this.geo, s.color, '#ffe27a', ['#ffd9b5', '#c98d5e', '#f1c08f', '#8d5a3b'][i % 4]));
        const [x, z] = s.stand ?? [s.x * 1.08, s.z * 1.08];
        body.root.position.set(x, arena.heightAt(x, z) + (s.id === 'teacher' ? 0.1 : 0), z);
        body.root.rotation.y = Math.atan2(-x, -z);
        this.keepers.push({ body, station: s.id, cheer: 0, sits: s.id === 'reed' });
        this.scene.add(body.root);
        if (s.id !== 'reed') return;
        // (Up on the crate, looking out.)
        body.root.position.y += reedUp();
        body.root.rotation.y = DOCK_YAW;
      });
    }
    for (const who of arena.tower ?? []) {
      // The four advisers, in their places at the Concord's table.
      const [x, z] = SEATS[who];
      const look = COUNCIL[who];
      const body = this.makeBody('mage', look, () => wizardRig(this.geo, look.dye!, '#ffe27a'));
      body.root.position.set(x - Math.sign(x) * seatOut(), seatHigh(), z);
      body.root.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      this.keepers.push({ body, station: who, cheer: 0, sits: true });
      this.scene.add(body.root);
    }
    if (arena.cells) {
      // (Whoever's in them, a step back from the bars; and the two who've come down with you to hear what she says.)
      const stand = (look: NonNullable<Parameters<typeof makeCharacter>[1]>, station: string, [x, z]: [number, number], yaw: number, sits = false) => {
        const body = this.makeBody('mage', look, () => wizardRig(this.geo, look.dye ?? '#ffffff', '#ffe27a'));
        body.root.position.set(x, 0, z);
        body.root.rotation.y = yaw;
        this.keepers.push({ body, station, cheer: 0, sits });
        this.scene.add(body.root);
      };
      for (const who of arena.cells.inside) {
        const [x, z] = cellAt(who, 8.9);
        stand(COUNCIL[who], who, [x, z], Math.atan2(-x, -z));
      }
      if (arena.cells.asking) {
        const [vx, vz] = cellAt('rime', 3.7, -1.7);
        const [rx, rz] = cellAt('rime', 4, 1.1);
        stand(VENN_LOOK, 'venn', [vx, vz], Math.PI - 0.35);
        stand(ROOK_LOOK, 'rook', [rx, rz], Math.PI + 0.25);
      }
    }
    if (arena.lodge?.caller) {
      // (Not to be seen till she's knocked. She's left her staff downstairs.)
      const body = this.makeBody('mage', { ...ARBITER_LOOK, weapon: 'none', staff: undefined }, () => wizardRig(this.geo, '#ffffff', '#ffd36a'));
      body.root.visible = false;
      this.keepers.push({ body, station: 'arbiter', cheer: 0 });
      this.pages = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.41, 0.05), new THREE.MeshBasicMaterial({ color: '#fff3d0' }));
      this.pages.visible = false;
      this.scene.add(body.root, this.pages);
    }
    if (arena.lodge?.perrin) {
      // (Out at their own door, to say hello.)
      const body = this.makeBody('mage', ROOK_LOOK, () => wizardRig(this.geo, '#4a4f96', '#ffe27a'));
      const [x, z] = doorOf(NEIGHBOR, HALL_R - 1.7);
      body.root.position.set(x + 1.1, 0, z - 0.6);
      body.root.rotation.y = Math.atan2(3.4, 4);
      this.keepers.push({ body, station: 'rook', cheer: 0 });
      this.scene.add(body.root);
    }
    if (arena.school || arena.tower || arena.lodge || arena.cellar || arena.cells) this.scene.add((this.life = new Life(arena, this.particles)).group);
    if (arena.grid) {
      if (sim.battle?.exam) this.seatExam(sim);
      this.scenery = new Scenery(arena, look.teams);
      // (What it has no model for, or all of it if the models never came, is drawn as simple shapes.)
      const cover = buildObstacles(this.scenery.left, arena.heightAt, arena.biome, look.teams);
      for (const [o, p] of this.scenery.parts) cover.parts.set(o, p);
      for (const [o, c] of this.scenery.colors) cover.colors.set(o, c);
      cover.wrecks = this.scenery.wrecks;
      this.scene.add(this.scenery.group);
      // (A banner's foot is as round as it's drawn: see buildBanner.)
      this.contact?.stand([...this.scenery.feet, ...(sim.battle?.points ?? []).map((q) => ({ shade: plainShade(1.4, 1.4, 1, true), x: q.x, z: q.z, rot: 0, k: 1 }))]);
      const ground = GROUNDS[arena.contract ?? ''];
      if (ground && this.map && this.land) {
        const land = this.land;
        this.grass = new Grass(arena, this.map, ground, (x, z, out) => this.groundAt(arena, land, x, z, out));
        this.scene.add(this.grass.mesh);
      }
      this.life = new Life(arena, this.particles);
      this.backdrop = new Backdrop(arena.contract ?? '', arena.seed ?? 1, this.light.sky.material as THREE.ShaderMaterial, new THREE.Color(pal.mist?.color ?? pal.horizon));
      this.scene.add(this.life.group, this.backdrop.group);
      this.rubble = new Rubble(cover, arena, this.particles);
      const falls = fallsOf(arena);
      if (falls) this.scene.add((this.falling = new Falling(falls, arena.kind === 'hub' ? 90 : 50)).mesh);
      const beams = beamsOf(arena, pal.sunAt);
      if (beams.length) this.scene.add((this.beams = new Sunbeams(beams, pal.sun, 1.35)).mesh);
      this.dressing = buildDressing(arena);
      this.scene.add(cover.group, this.rubble.group, this.dressing);
      for (const pt of sim.battle?.points ?? []) this.banners.push(this.buildBanner(pt.x, arena.heightAt(pt.x, pt.z), pt.z));
    }

    this.scene.add(this.weather.group, this.lattice.mesh, this.snowfall.mesh, this.dashes.group, this.ties.group, this.feast.group);
    this.wardMat = wardMaterial('#ffe27a');
    this.ward = new THREE.Mesh(this.fx.sphere, this.wardMat);
    this.ward.scale.set(1.5, 1.6, 1.5);
    this.ward.position.y = 1.1;
    this.ward.renderOrder = 5;
    this.buildHero(look);

    this.aimRing = part(new THREE.TorusGeometry(1, 0.07, 6, 28).rotateX(Math.PI / 2), glow('#ffffff', 0.9));
    this.scene.add(this.aimRing);
    const lockMat = glow('#ff6a4a', 0.95);
    lockMat.depthTest = false;
    const head = new THREE.ConeGeometry(0.22, 0.5, 3).rotateX(Math.PI / 2).rotateY(Math.PI);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const m = part(head, lockMat, Math.sin(a), 0, Math.cos(a));
      m.rotation.y = a;
      m.renderOrder = 9;
      this.lockMarks.add(m);
    }
    this.lockGem = part(new THREE.OctahedronGeometry(0.24, 0).scale(1, 1.5, 1), lockMat);
    this.lockGem.renderOrder = 9;
    this.lockMarks.visible = this.lockGem.visible = false;
    this.scene.add(this.lockMarks, this.lockGem, this.guide.group, this.plates.group);
    this.focus.set(sim.player.x, sim.player.y, sim.player.z);

    for (let i = 0; i < MAX_SHOTS; i++) {
      const m = part(this.fx.shot, glow('#ffffff'));
      m.visible = false;
      this.shots.push(m);
      const h = part(this.fx.sphere, glow('#ffffff'));
      h.visible = false;
      h.renderOrder = 3;
      this.halos.push(h);
      this.scene.add(m, h);
    }
    for (let i = 0; i < MAX_EFFECTS; i++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const mesh = part(this.fx.sphere, mat);
      mesh.visible = false;
      this.effects.push({ mesh, mat });
      this.scene.add(mesh);
    }
    for (let i = 0; i < MAX_PICKUPS; i++) {
      const m = part(this.fx.coin, this.pickupMats.gold);
      m.visible = false;
      this.pickups.push(m);
      this.scene.add(m);
    }
    this.scene.add(this.particles.smoke, this.particles.points, this.bolts.group);
  }

  /** The hero, dressed and armed as the look says: their robe and hat dyes, hat and cape on or off, and their weapon
      (in hand, floating at their side, or put away till it's wanted: see drawArms). */
  private buildHero(look: Look) {
    this.wears = look;
    const app = look.appearance;
    if (this.morph < 0) this.shape = app?.outfit ?? 'wizard';
    this.tipColor.set(look.orb);
    this.auraColor.set(look.orb).lerp(VIOLET, 0.5);
    if (look.weapon === 'longshadow') this.auraColor.set(STAFFS.longshadow.color!); // (that one burns like a sunset)
    const gear = STAFFS[look.weapon ?? 'wand'];
    this.weapon = gear.kind;
    this.staffId = gear.id;
    this.forged = !!look.forged;
    // (Bim's only just done it: the same form, and more on it than there was.)
    if (look.enchant && this.heroDress?.form === (app?.outfit ?? 'wizard') && look.enchant.n > (this.enchant?.color === look.enchant.color ? this.enchant.n : 0) && this.hero) {
      const { x, y, z } = this.hero.root.position;
      enchantBurst(look.enchant, x, y, z, this.particles);
    }
    this.enchant = look.enchant;
    this.leaving = app?.trail ?? null;
    this.stowed = app?.weapon === false;
    this.out = this.stowed ? 0 : 1;
    this.wanted = 0;
    if (gear.color) this.bladeColor.set(gear.color);
    const weapon = gear.kind === 'grimoire' ? 'none' : gear.kind;
    // (Those from the King's Stair are bigger than most, and have more about them: see aura.ts.)
    const own = app?.outfit;
    const king = own === 'oldking';
    const wings = WINGS_OF[own ?? 'wizard'] ?? (look.flies && WINGS_OF[look.flies]);
    this.heroDress = { form: own ?? 'wizard', size: hasAura(own) ? AURA_SIZE[own] : undefined, starlit: own === 'starself' ? starlit : own === 'kingsfear' ? dreaded : look.enchant ? enchantPaint(look.enchant) : undefined, gild: look.forged ? gild : undefined, dye: look.robe ?? undefined, tip: look.orb, weapon, staff: gear.id, blade: gear.color, trim: gear.trim, demon: gear.id === 'demonblade', wings, hat: app?.hat, cape: app?.cape, hatDye: app?.hatColor ?? undefined, capeDye: app?.capeColor ?? (king ? KING_LOOK.capeDye : undefined), skin: app?.skin ?? (king ? KING_LOOK.skin : undefined), hair: (HAIRED.has(app?.outfit ?? 'wizard') && app?.hair) || (king ? KING_LOOK.hair : undefined), hairColor: app?.hairColor ?? (king ? '#3a2620' : undefined), outfit: OUTFIT_MODEL[app?.outfit ?? 'wizard'], headwear: hatOf(app) };
    WEARER.hat = pointed(this.heroDress);
    // (On one of the new bodies, if they're being tried and there's one in that: dyed as it was painted to be, if he's not chosen.)
    const suit = madeFor(own ?? 'wizard');
    const plain = suit && (!look.robe || look.robe === OUTFITS[own ?? 'wizard']?.color) ? PAINTED[cutFrom(suit)] : undefined;
    const born = suit && BORN[cutFrom(suit)];
    this.newBody = !!suit;
    this.heroMade = suit ? { ...this.heroDress, ...(plain && { dye: plain }), ...(born && { skin: born.always ? born.skin : (app?.skin ?? born.skin), hairColor: app?.hairColor ?? born.hairColor }), outfit: suit, headwear: king ? 'crown' : this.heroDress.headwear, shawlDye: app?.capeColor ?? undefined } : this.heroDress;
    this.hero = this.makeBody('mage', this.heroMade, () => wizardRig(this.geo, look.robe ?? '#5b6fd8', look.orb, app?.skin ?? undefined));
    solid(this.hero.root);
    this.dashes.dress(own ?? 'wizard', this.hero.ch);
    if (this.aura?.form === own) this.aura?.moved();
    else {
      if (this.aura?.mesh) this.scene.remove(this.aura.mesh);
      this.aura?.dispose();
      this.aura = hasAura(own) ? new Aura(own) : null;
      if (this.aura?.mesh) this.scene.add(this.aura.mesh);
    }
    this.shade?.dispose();
    this.shade = floats(own && MANNERS[own]) ? new Shade(own === 'pixie' ? 0.5 : 0.72) : null;
    if (this.shade) this.scene.add(this.shade.mesh);
    this.heroHead = undefined;
    this.heroLeft = undefined;
    this.hero.root.rotation.order = 'YXZ'; // so a skydive can tip you forward whichever way you face
    this.book = null;
    this.swingTrail = null;
    if (gear.kind === 'grimoire') {
      this.bookGlow.set(ELEMENT_COLOR[gear.element]);
      this.book = makeBook(gear.color ?? '#7a4e2c', gear.trim ?? '#d6a35c', ELEMENT_COLOR[gear.element]);
      if (look.forged) gild(this.book.group);
      this.bookPlaced = false;
      this.bookCast = null;
      this.bookUse = 0;
      this.bookOut = null;
      this.scene.add(this.book.group);
    } else if (gear.kind === 'sword') {
      this.swingTrail = new SwingTrail(gear.color ?? '#4fd8ff');
      this.scene.add(this.swingTrail.mesh);
      if (gear.id === 'demonblade' && !wings) {
        this.wing.own = true;
        this.wing.trails = [0, 1].map(() => new SwingTrail(gear.color ?? '#ff2438'));
        for (const t of this.wing.trails) this.scene.add(t.mesh);
      }
    }
    if (wings) {
      this.wing.own = true;
      this.wing.light = WING_LIGHT[wings];
      this.wing.trails = [0, 1].map(() => new SwingTrail(WING_LIGHT[wings][1]));
      for (const t of this.wing.trails) this.scene.add(t.mesh);
    }
    this.hero.root.add(this.ward);
    this.scene.add(this.hero.root);
    // Resonance: light is hung along whatever's in each hand (or on the book at your side).
    this.resonance = Math.max(0, Math.min(3, Math.round(look.resonance ?? 0)));
    this.resColor.set(ELEMENT_COLOR[gear.element]);
    this.resCore.set(ELEMENT_CORE[gear.element]);
    this.resAt = [];
    this.resMats = [];
    for (const arm of this.hero.ch?.arms ?? []) {
      this.resAt.push(...alongArm(arm, 4));
      arm.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshPhongMaterial | undefined;
        if (m?.userData?.resonant && !this.resMats.includes(m)) this.resMats.push(m);
      });
    }
    if (this.book) this.resAt.push(this.book.group);
    for (const m of this.resMats) m.emissiveIntensity = PACKED_GLOW; // (the last hero's may have left it turned up)
  }

  /** A weapon in resonance with the spells carried. It glows with its element and sheds light, more with each level:
      motes at the first, a haze about it and flares at the second, and at the third light climbs off the ground at
      your feet and a ring of it goes out on every beat. */
  private resonate(dt: number, x: number, y: number, z: number, busy: boolean) {
    const L = this.resonance;
    const pulse = 0.5 + 0.5 * Math.sin(this.clock * (2.4 + L));
    for (const m of this.resMats) m.emissiveIntensity = PACKED_GLOW + L * (0.14 + 0.1 * pulse);
    const n = this.resAt.length;
    if (!n) return;
    const P = this.particles;
    const at = () => this.resAt[Math.floor(Math.random() * n)].getWorldPosition(this.tmp);
    // A haze of its colour that clings to it (so a staff or a book glows as one of the forged arms does), and motes
    // that climb off it: more of both with each level, and while it's in use.
    let due = [0, 16, 24, 32][L] * (busy ? 1.5 : 1) * dt;
    for (; due > 0 && (due >= 1 || Math.random() < due); due--) {
      const q = at();
      if (Math.random() < 0.4) P.emit({ x: q.x, y: q.y, z: q.z, vy: 0.3, spread: 0.12, life: 0.42, size: 0.5 + 0.2 * L, grow: 1.25, color: this.resColor, alpha: 0.06 + 0.03 * L, drag: 1.5 });
      else P.emit({ x: q.x, y: q.y, z: q.z, vy: 1 + L * 0.4, spread: 0.35, life: 0.55 + Math.random() * 0.45, size: 0.18 + 0.05 * L, grow: 0.15, color: this.resCore, fadeTo: this.resColor, alpha: 0.8, drag: 1.3 });
    }
    // From the second, it flares on a beat; from the third, a ring of light goes out along the ground with it.
    this.resBeat -= dt;
    if (L >= 2 && this.resBeat <= 0) {
      this.resBeat = L >= 3 ? 1.4 : 1.1;
      const q = at();
      P.emit({ x: q.x, y: q.y, z: q.z, life: 0.25, size: 1 + 0.3 * L, grow: 1.5, color: this.resCore, fadeTo: this.resColor, alpha: 0.4 });
      if (L >= 3) {
        // Flat on the ground, starting out round the feet: all thirty from one point at shin height, rising, made a
        // bright blob about the legs rather than a ring.
        for (let n = 0; n < 30; n++) {
          const a = (n / 30) * Math.PI * 2;
          P.emit({ x: x + Math.cos(a) * 0.55, y: y + 0.06, z: z + Math.sin(a) * 0.55, vx: Math.cos(a) * 5, vz: Math.sin(a) * 5, life: 0.55, size: 0.32, grow: 0.3, color: this.resCore, fadeTo: this.resColor, alpha: 0.75, drag: 2.4 });
        }
      }
    }
    // And at the third, light climbs off the ground about your feet the whole time.
    if (L >= 3) {
      let up = 16 * dt;
      for (; up > 0 && (up >= 1 || Math.random() < up); up--) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.5 + Math.random() * 0.6;
        const haze = Math.random() < 0.25;
        P.emit({ x: x + Math.sin(a) * r, y: y + 0.1, z: z + Math.cos(a) * r, vy: haze ? 0.8 : 3 + Math.random() * 1.6, spread: 0.1, life: haze ? 0.6 : 0.6, size: haze ? 1.5 : 0.3, grow: haze ? 1.3 : 0.1, color: haze ? this.resColor : this.resCore, fadeTo: this.resColor, alpha: haze ? 0.07 : 0.7, drag: 0.6 });
      }
    }
  }

  /** Change how the hero looks (the wardrobe, new gear) without rebuilding the world. */
  setLook(look: Look) {
    const shape = look.appearance?.outfit ?? 'wizard';
    if (shape !== this.shape) this.morph = 0;
    // (And a look down at it, once they're in it.)
    if (shape !== this.shape) this.fresh = true;
    this.shape = shape;
    this.scene.remove(this.hero.root);
    if (this.book) this.scene.remove(this.book.group);
    if (this.swingTrail) this.scene.remove(this.swingTrail.mesh);
    for (const t of this.wing.trails.splice(0)) this.scene.remove(t.mesh);
    this.wing.gale = this.wing.own = false;
    this.wing.light = null;
    this.heroState.lit = false;
    this.heroState.blade = 0;
    this.buildHero(look);
  }

  /** How the hero's dressed. */
  wears!: Look;
  /** Whether you're only standing about (2), or going about on your feet with nothing much on (1), or neither (0). */
  atRest({ player: p, aloft, council }: Sim): 0 | 1 | 2 {
    const ch = this.hero.ch;
    if (!ch || ch.busy() || this.morph >= 0 || this.inCut || !this.hero.root.visible || aloft || council || p.travel || p.bed || p.down > 0 || p.wings || !p.onGround || p.flash > 0) return 0;
    // (With their chin up: people look at their feet now and then. See `bowed`.)
    return Math.hypot(p.vx, p.vz) < 0.3 && bowed(this.hero.root) < 0.16 ? 2 : 1;
  }
  /** Your picture, a step to a frame (see portrait.ts): to be asked for right after the world's been drawn. */
  sit(renderer: THREE.WebGLRenderer, opts: PortraitOpts, who: Body = this.hero) {
    return portrait(renderer, this.scene, { root: who.root, without: [...(who.ch?.arms ?? []), this.ward] }, { span: who === this.hero && this.heroDress?.form === 'pixie' ? 0.3 : undefined, ...opts });
  }

  /** Changing shape: they're gone into a turning column of light, and out of it steps somebody else. */
  private stepMorph(dt: number, root: THREE.Object3D, spun = { by: 0, size: 1 }) {
    [spun.by, spun.size] = [0, 1];
    if (this.morph < 0) return;
    const was = this.morph;
    const t = (this.morph += dt);
    const { x, y, z } = root.position;
    if (!this.cocoon) {
      const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false } as const;
      // (A column of light, brightest at the foot and gone by the top, one inside another.)
      const walls = [1, 0.72, 0.42].map((r) => new THREE.CylinderGeometry(r, r * 0.86, 1, 28, 6, true).translate(0, 0.5, 0));
      const tube = mergeGeometries(walls)!;
      for (const g of walls) g.dispose();
      const at = tube.getAttribute('position');
      tube.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: at.count * 3 }, (_, i) => (1 - at.getY(Math.floor(i / 3))) ** 1.4), 3));
      const shell = new THREE.Mesh(tube, new THREE.MeshBasicMaterial({ color: '#ff52cc', vertexColors: true, ...add }));
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd0f6', ...add }));
      this.cocoon = { shell, ring };
      this.scene.add(shell, ring);
    }
    const { shell, ring } = this.cocoon;
    const [open, end] = MORPH;
    if (t >= end || !root.visible) {
      this.morph = -1;
      shell.visible = ring.visible = false;
      return;
    }
    // (Shut round them for the first part; then it bursts, and they come up out of it a little too big and settle.)
    const k = Math.max(0, (t - open) / (end - open));
    const up = Math.min(1, k * 1.7);
    const grown = t < open ? 0.02 : 1 + 2.7 * (up - 1) ** 3 + 1.7 * (up - 1) ** 2;
    root.scale.multiplyScalar((spun.size = Math.max(0.02, grown)));
    root.rotation.y += spun.by = (1 - up) ** 2 * 9;
    shell.visible = ring.visible = true;
    const shut = Math.min(1, t / (open * 0.7));
    shell.position.set(x, y + 0.03, z);
    shell.rotation.y = t * 5;
    shell.scale.set(0.85 * shut + 0.9 * k, 4.6 * shut + 2.5 * k, 0.85 * shut + 0.9 * k);
    shell.material.opacity = t < open ? 0.8 * shut : 0.8 * (1 - k) ** 2;
    ring.position.set(x, y + 0.07, z);
    ring.scale.setScalar(t < open ? 1.7 - 0.8 * shut : 0.9 + 3 * Math.sqrt(k));
    ring.material.opacity = t < open ? shut : (1 - k) ** 2;
    if (dt <= 0) return;
    const P = this.particles;
    if (was === 0) playSfx('gather');
    if (t < open) {
      // Ribbons of it winding up round them.
      for (let n = 0; n < 5; n++) {
        const a = t * 17 + (n % 3) * ((Math.PI * 2) / 3);
        P.emit({ x: x + Math.cos(a) * 1.05, y: y + 0.1 + 2.2 * shut * ((n + Math.random()) / 5), z: z + Math.sin(a) * 1.05, vx: -Math.sin(a) * 2.2, vy: 1.2, vz: Math.cos(a) * 2.2, life: 0.4, size: 0.3, grow: 0.2, color: '#ffffff', fadeTo: n % 2 ? '#ff6ad5' : '#ffd24a', alpha: 0.95, drag: 1 });
      }
    } else if (was < open) {
      playSfx('poof');
      playSfx('shimmer');
      P.burst(x, y + 1.1, z, 46, 5.5, { life: 0.75, size: 0.3, grow: 0.15, color: '#ffffff', fadeTo: '#ff6ad5', alpha: 0.95, drag: 2.6 });
      P.burst(x, y + 1.1, z, 18, 3, { life: 1.1, size: 0.24, grow: 0.1, color: '#fff2b0', fadeTo: '#ffb01a', alpha: 0.95, drag: 1.8, gravity: 2 });
    }
  }

  private makeBody(kind: CharacterKind, opts: Parameters<typeof makeCharacter>[1], fallback: () => Rig): Body {
    const ch = makeCharacter(kind, kind === 'mage' ? madeOver(opts, this.fighting) : opts);
    if (ch) return { root: ch.root, ch, rig: null, flash: ch.flash };
    const rig = fallback();
    if (opts?.scale) rig.root.scale.setScalar(opts.scale);
    return { root: rig.root, ch: null, rig, flash: [rig.tint] };
  }

  private raiseMarks(arena: Arena) {
    for (const s of arena.stations) {
      const who = s.id === 'rook' ? 'rook' : whoAt(s);
      if (!who || s.id === 'leave') continue;
      const ink = glow('#ffd24a');
      const mark = new THREE.Group();
      const stem = part(new THREE.CylinderGeometry(0.2, 0.09, 0.8, 10), ink);
      const dot = part(new THREE.SphereGeometry(0.13, 12, 10), ink);
      const rim = new THREE.MeshBasicMaterial({ color: '#2a1d05', side: THREE.BackSide });
      stem.position.y = 0.62;
      for (const m of [stem, dot]) {
        const edge = part(m.geometry, rim);
        edge.scale.setScalar(m === dot ? 1.5 : 1.18);
        edge.scale.x = edge.scale.z = 1.5;
        m.add(edge);
      }
      // (Or a question mark, in gray, from somebody who's waiting to hear how you got on.)
      const hook = new THREE.Group();
      const bow = part(new THREE.TorusGeometry(0.23, 0.092, 8, 16, Math.PI * 1.28), ink);
      bow.position.y = 0.84;
      bow.rotation.z = -Math.PI * 0.42;
      const foot = part(new THREE.CylinderGeometry(0.092, 0.08, 0.24, 8), ink);
      foot.position.y = 0.41;
      for (const m of [bow, foot]) {
        const edge = part(m === bow ? new THREE.TorusGeometry(0.23, 0.145, 8, 16, Math.PI * 1.28) : new THREE.CylinderGeometry(0.145, 0.133, 0.3, 8), rim);
        m.add(edge);
      }
      hook.add(bow, foot);
      mark.add(stem, dot, hook);
      // (Over whoever's standing there, and that's a step behind where you'd stop to talk to them.)
      const [mx, mz] = s.stand ?? (UNKEPT.has(s.id) ? [s.x, s.z] : [s.x * 1.08, s.z * 1.08]);
      const y = arena.heightAt(mx, mz) + (s.id === 'school' ? 3.4 : 3.1);
      mark.position.set(mx, y, mz);
      mark.visible = false;
      this.marks.push({ who, mark, ink, y, bang: stem, hook });
      this.scene.add(mark);
    }
  }

  /** Each school's crest over its roof, and a ring of its light before the door. */
  private raiseCrests(arena: Arena) {
    for (const s of arena.stations) {
      if (!s.school) continue;
      const color = ELEMENT_COLOR[s.school];
      const sign = part(crest(s.school), paint(color, { emissive: color, emissiveIntensity: 0.6 }));
      const k = (PLAZA.door + 1.6) / PLAZA.door;
      const y = arena.heightAt(s.x, s.z) + 7.7;
      sign.position.set(s.x * k, y, s.z * k);
      sign.scale.setScalar(2.1);
      const ring = part(new THREE.RingGeometry(1.9, 2.25, 48).rotateX(-Math.PI / 2), glow(color, 0.8));
      ring.position.set(s.x, arena.heightAt(s.x, s.z) + 0.06, s.z);
      this.crests.push({ sign, y, rot: s.rot, ring });
      this.scene.add(sign, ring);
    }
  }

  /** Who else is about: people walking round the plaza and stopping to talk, or a school's students. */
  private gatherFolk(arena: Arena) {
    if (arena.tower || arena.cellar || arena.cells || (arena.lodge && arena.lodge.place !== 'hall')) return;
    const add = (color: string, x: number, z: number, yaw: number, walk?: { r: number; a: number; v: number }, pair?: number) => {
      const n = this.folk.length;
      const body = this.makeBody('mage', { dye: color, weapon: arena.school ? undefined : 'none', tip: '#ffe27a', seed: 0.13 + n * 0.61, hat: n % 3 !== 1, cape: n % 4 !== 2, skin: SKIN_TONES[(n * 3) % SKIN_TONES.length].color, hair: HAIR_KINDS[(n * 4 + 1) % HAIR_KINDS.length], woman: WOMENS.has(HAIR_KINDS[(n * 4 + 1) % HAIR_KINDS.length]), hairColor: HAIR_COLORS[(n * 5) % HAIR_COLORS.length].color, ...(isTrying() && { woman: false, glasses: false, hat: true, ...TOWNSFOLK[n % TOWNSFOLK.length], ...(arena.school && { dye: color }), ...((arena.school || arena.lodge) && { headwear: undefined }) }) }, () => wizardRig(this.geo, color, '#ffe27a'));
      body.root.position.set(x, arena.heightAt(x, z), z);
      body.root.rotation.y = yaw;
      // (Their hats and capes go without shadows of their own: it can't be told, and there are a good many of them.)
      body.root.traverse((o) => void (o.castShadow &&= !!(o as THREE.SkinnedMesh).isSkinnedMesh));
      this.folk.push({ body, walk, wait: 0, lag: 0, pair });
      this.scene.add(body.root);
    };
    if (arena.lodge) {
      // (A few of the others who live there, by the fire and over by the door.)
      const kin = HALLS.map((q) => q.dye);
      for (const [i, [x, z, a]] of ([[7.2, 3.4, 1.4], [7.6, 5.2, 1.9], [-7.4, 6, -2.2], [-8, 3.2, -0.6]] as const).entries()) add(kin[(i * 3 + 1) % kin.length], x, z, a);
      return;
    }
    if (arena.school) {
      const dye = HALLS.find((q) => q.school === arena.school)!.dye;
      for (const [x, z] of [[-7.6, 3.4], [7.6, 1.8], [7.5, -3]]) add(dye, x, z, Math.atan2(-x, -8 - z));
      return;
    }
    const dyes = HALLS.map((q) => q.dye);
    for (let i = 0; i < 6; i++) add(dyes[(i * 3) % dyes.length], 0, 0, 0, { r: i % 2 ? 32.3 : 33.7, a: i * 1.05 + 0.4, v: (i % 2 ? 1 : -1) * (1.25 + (i % 3) * 0.2) });
    // Three pairs who've stopped to talk, out on the lawns.
    for (const [h, out] of [[1.5, 19.2], [6.62, 20], [9.5, 19.4]]) {
      const [x, z] = atHour(h, out);
      const [x2, z2] = atHour(h, out, 1.5);
      add(dyes[Math.floor(h * 2) % dyes.length], x, z, Math.atan2(x2 - x, z2 - z), undefined, this.folk.length - 6);
      add(dyes[Math.floor(h * 2 + 3) % dyes.length], x2, z2, Math.atan2(x - x2, z - z2), undefined, this.folk.length - 6);
    }
  }

  /** A little light over somebody's palm, while they've one there (`spark` in deeds.ts). */
  private sparkle(doing: Doing, who: THREE.Object3D, dt: number, color: string | THREE.Color = '#ffd98a') {
    if (dt <= 0 || !doing.has('glow') || !who.visible) return;
    const hand = who.getObjectByName('handslotl');
    if (!hand) return;
    const { x, y, z } = hand.getWorldPosition(this.tmp);
    const about = this.clock * 5;
    this.particles.emit({ x: x + Math.sin(about) * 0.05, y: y + 0.2, z: z + Math.cos(about) * 0.05, vy: 0.35, spread: 0.12, life: 0.4, size: 0.2, grow: 0.3, color: '#ffffff', fadeTo: color, drag: 1 });
    if (Math.random() < dt * 9) this.particles.emit({ x, y: y + 0.22, z, vy: 0.9, spread: 0.7, life: 0.6, size: 0.09, color, drag: 1.5 });
  }

  private stepFolk(sim: Sim, dt: number) {
    const p = sim.player;
    for (const [i, f] of this.folk.entries()) {
      const ch = f.body.ch;
      const at = f.body.root.position;
      const far = Math.hypot(at.x - p.x, at.z - p.z);
      f.body.root.visible = far < 48;
      let pace = 0;
      if (f.walk) {
        const w = f.walk;
        // (They stop to let you by, and now and then to look at something.)
        if (far > 2.2 && f.wait <= 0) {
          pace = Math.abs(w.v);
          w.a += (w.v * dt) / w.r;
          if (Math.random() < dt * 0.03) f.wait = 2 + Math.random() * 4;
        } else f.wait -= dt;
        at.set(Math.sin(w.a) * w.r, 0, Math.cos(w.a) * w.r);
        at.y = sim.arena.heightAt(at.x, at.z);
        f.body.root.rotation.y = w.a + (Math.PI / 2) * Math.sign(w.v);
      }
      if (!ch || far >= 48) continue;
      // (Those far off move a little less smoothly.)
      f.lag += dt;
      if ((far > 26 - this.quality * 8 && (this.frameNo + i) % 3) || (f.body.root.userData.unseen && (this.frameNo + i) % 12)) continue;
      ch.locomote(pace, false);
      ch.far = far > 14;
      // (Two who've stopped to talk do it turn about; somebody on his own looks about him.)
      const doing = (f.doing ??= new Doing());
      if (f.pair !== undefined) {
        const turn = Math.floor(this.clock / 3.4 + (f.pair >> 1) * 0.37);
        const mine = (turn + f.pair) % 2 === 0;
        if (turn !== f.turn) {
          f.turn = turn;
          f.said = mine ? 0 : undefined;
          doing.start(mine ? null : LISTENS[(turn * 5 + f.pair) % LISTENS.length]);
        }
        if (f.said !== undefined) f.said += f.lag;
      } else if (pace) doing.start(null);
      else if (!doing.id && Math.random() < f.lag * (f.walk ? 0.8 : 0.16)) doing.start(f.walk ? 'gaze' : FIDGETS[Math.floor(Math.random() * FIDGETS.length)]);
      const does = doing.update(f.lag);
      ch.aside = over(does, f.said === undefined ? null : speaking(f.said, f.turn! + i));
      this.sparkle(doing, f.body.root, f.lag);
      ch.update(f.lag);
      f.lag = 0;
    }
  }

  /** The exam's examiner, and the few mages who've come to watch from between the columns. */
  private seatExam(sim: Sim) {
    const { arena } = sim;
    const add = (color: string, x: number, z: number, seed: number, examiner = false, who?: (typeof WATCHERS)[number]) => {
      const body = this.makeBody('mage', { dye: color, tip: '#ffe27a', seed, ...(isTrying() && (examiner ? PEOPLE.contracts : who)) }, () => wizardRig(this.geo, color, '#ffe27a'));
      body.root.position.set(x, arena.heightAt(x, z), z);
      body.root.rotation.y = Math.atan2(-x, -z);
      this.keepers.push({ body, station: 'exam', cheer: 0, examiner });
      this.scene.add(body.root);
    };
    const v = sim.battle!.exam!.venn;
    add('#e9c46a', v.x, v.z, 0, true);
    ['#7b4fd0', '#d8433a', '#3fae5a', '#3f7fe0', '#c96aa8', '#5cc8c0'].forEach((color, i) => {
      const a = [0.4, 0.45, 0.55, 0.6, 0.3, 0.7][i] * Math.PI * 2;
      add(color, Math.sin(a) * 30.6, Math.cos(a) * 30.6, 0.21 + i * 0.17, false, WATCHERS[i]);
    });
  }

  private buildGround(sim: Sim) {
    const arena = sim.arena;
    const pal = paletteOf(arena);
    const a = new THREE.Color(pal.groundA);
    const b = new THREE.Color(pal.groundB);
    const c = new THREE.Color();
    let geo: THREE.BufferGeometry;
    if (arena.school || arena.tower || arena.lodge || arena.cellar || arena.cells) return new THREE.Group(); // (its floor is its own)
    const look = arena.grid ? GROUNDS[arena.contract ?? ''] : undefined;
    if (!arena.grid) {
      // Somewhere with no ground of its own: rings of pale stone, with a darker rim where the houses stand.
      geo = new THREE.CircleGeometry(arena.halfX + 14, 64, 0, Math.PI * 2);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const d = Math.hypot(pos.getX(i), pos.getZ(i));
        c.copy(d > arena.halfX - 4 ? b : a);
        colors.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    } else {
      // The island and the sea bed round it (the sea itself is laid over them below): the arena's own mesh, corner
      // for corner, so that what's stood on is what's seen.
      const grid = arena.grid!;
      const biome = arena.biome as Biome;
      const wide = grid.cols + 1;
      const count = wide * (grid.rows + 1);
      const sand = new THREE.Color(pal.shore ?? SHORE[biome]);
      const bank = new THREE.Color(pal.bank ?? BANK[biome]);
      const road = new THREE.Color(ROAD[biome]);
      const way = [arena.spawns[0], ...arena.points, arena.spawns[1]];
      const at = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const hAt = (i: number, j: number) => grid.h[Math.min(grid.rows, Math.max(0, j)) * wide + Math.min(grid.cols, Math.max(0, i))];
      const reachOf = (o: Obstacle) => (o.kind === 'tree' ? 1.6 * o.s : o.r) + 1.8;
      for (let j = 0; j <= grid.rows; j++) {
        const z = grid.z0 + j * grid.cell;
        // (What stands anywhere along this row, where the ground has no better way of being shaded by it: see contact.ts.)
        const along = look ? [] : arena.obstacles.filter((o) => Math.abs(z - o.z) <= reachOf(o));
        for (let i = 0; i <= grid.cols; i++) {
          const n = j * wide + i;
          const x = grid.x0 + i * grid.cell;
          const y = grid.h[n];
          at.set([x, y, z], n * 3);
          const inside = Math.abs(x) < arena.halfX - 2 && Math.abs(z) < arena.halfZ - 2;
          // Broad soft patches of the second ground colour.
          const t = 0.5 + 0.5 * Math.sin(x * 0.09 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.06 + x * 0.03);
          c.copy(a).lerp(b, t);
          // The way worn between the camps, by the banners.
          if (inside && !arena.place) {
            let near = 99;
            for (let w = 0; w + 1 < way.length; w++) {
              const ax = way[w].x;
              const az = way[w].z;
              const bx = way[w + 1].x - ax;
              const bz = way[w + 1].z - az;
              const k = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
              near = Math.min(near, Math.hypot(x - ax - bx * k, z - az - bz * k) + 1.1 * Math.sin(x * 0.31 + z * 0.23));
            }
            if (near < 4.2) c.lerp(road, 0.62 * (1 - smooth01((near - 1.6) / 2.6)));
          }
          // Banks: bare earth or rock where it's steep.
          const steep = Math.hypot(hAt(i + 1, j) - hAt(i - 1, j), hAt(i, j + 1) - hAt(i, j - 1)) / (2 * grid.cell);
          if (inside && steep > 0.2) c.lerp(bank, 0.8 * smooth01((steep - 0.2) / 0.28));
          // Down by the water (the sea's, or a pool's), a beach.
          const wet = inside ? 0.62 : 1.6;
          if (y < wet) c.lerp(sand, Math.min(1, (wet - y) / (inside ? 0.6 : 1.2)));
          // Soft shade in hollows, and pooled round the foot of cover (a crown's width for trees).
          let ao = 0.9 + 0.1 * Math.min(1, Math.max(0, (y + 1.5) / 3));
          for (const o of along) {
            const reach = reachOf(o);
            const dx = x - o.x;
            const dz = z - o.z;
            if (dx > reach || dx < -reach || dz > reach || dz < -reach) continue;
            const d = Math.hypot(dx, dz) / reach;
            if (d < 1) ao = Math.min(ao, 0.62 + 0.38 * d * d * (3 - 2 * d));
          }
          c.multiplyScalar(ao);
          colors.set([c.r, c.g, c.b], n * 3);
        }
      }
      const index = new Uint16Array(grid.cols * grid.rows * 6);
      for (let j = 0, k = 0; j < grid.rows; j++) {
        for (let i = 0; i < grid.cols; i++) {
          const n = j * wide + i;
          index.set([n, n + wide, n + 1, n + 1, n + wide, n + wide + 1], k);
          k += 6;
        }
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      this.land = { geo, base: colors.slice(), burn: new Float32Array(count), burnt: bank.clone().multiplyScalar(0.42), earth: pal.bank ?? BANK[biome] };
      geo.setAttribute('burn', new THREE.BufferAttribute(this.land.burn, 1));
    }
    if (look) {
      this.map = new GroundMap(arena);
      this.contact = new Contact(arena.halfX, arena.halfZ);
      BUMPS.value = FINE.value = QUALITY[this.quality].bumps; // (the last place may have been let down)
    }
    const ground = new THREE.Mesh(geo, look ? groundPaint(arena, this.map!, look, this.contact!, pal.sunAt[1]) : paint('#ffffff', { vertexColors: true }));
    ground.receiveShadow = true;
    const group = new THREE.Group();
    group.add(ground);
    if (arena.grid) {
      // The sea, out to the horizon.
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), look ? (look.cloud ? cloudPaint : waterPaint)(arena, this.map!, look, this.seaClock) : new THREE.MeshPhongMaterial({ color: SEA[arena.biome as Biome], specular: '#ffffff', shininess: 120, transparent: true, opacity: 0.86 }));
      water.position.y = SEA_LEVEL;
      water.receiveShadow = true;
      this.water = water;
      group.add(water);
    }
    return group;
  }

  /** The ground's own colour there; and how far it's been burnt bare (the answer). */
  private groundAt(arena: Arena, land: { base: Float32Array; burn: Float32Array }, x: number, z: number, out: THREE.Color): number {
    const g = arena.grid!;
    const i = Math.min(g.cols, Math.max(0, Math.round((x - g.x0) / g.cell)));
    const n = Math.min(g.rows, Math.max(0, Math.round((z - g.z0) / g.cell))) * (g.cols + 1) + i;
    out.setRGB(land.base[n * 3], land.base[n * 3 + 1], land.base[n * 3 + 2]).multiplyScalar(0.36 + 0.64 * (1 - (this.contact?.at(x, z) ?? 0)) ** 3);
    return land.burn[n];
  }

  private buildBanner(x: number, y: number, z: number): BannerView {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const mat = paint('#f2f2f2', { side: THREE.DoubleSide });
    const ringMat = glow('#f2f2f2', 0.8);
    const cloth = part(new THREE.PlaneGeometry(2.4, 1.5), mat, 1.3, 5.6, 0, true);
    const ring = part(new THREE.RingGeometry(6.6, 7, 48).rotateX(-Math.PI / 2), ringMat, 0, 0.12, 0);
    g.add(part(new THREE.CylinderGeometry(0.12, 0.16, 7, 8), paint('#8a5a34'), 0, 3.5, 0, true), part(new THREE.SphereGeometry(0.25, 8, 6), paint('#ffd24a'), 0, 7.1, 0), cloth, ring);
    g.add(part(new THREE.CylinderGeometry(1.3, 1.5, 0.4, 12), paint('#cfc8ba'), 0, 0.2, 0, true));
    this.scene.add(g);
    return { cloth, ring, mat, ringMat, group: g, x, z };
  }

  /** Ten rings of steps, laid on ground that's just been let down for them (or, where it wouldn't go, drawn on it). */
  private layTiers(arena: Arena, d: Crater) {
    const { land } = this;
    const { grid } = arena;
    if (!land || !grid) return;
    const P = land.geo.attributes.position.array as Float32Array;
    const was = d.flat ? arena.heightAt : (x: number, z: number) => drawnAt(grid, (n) => P[n * 3 + 1] + (land.under?.[n] ?? 0), x, z);
    this.rings.lay(d, was, arena.heightAt);
    if (d.flat) return;
    const under = (land.under ??= new Float32Array(grid.h.length));
    for (let j = 0, n = 0; j <= grid.rows; j++) for (let i = 0; i <= grid.cols; i++, n++) if (Math.hypot(grid.x0 + i * grid.cell - d.x, grid.z0 + j * grid.cell - d.z) < d.r * 1.03) under[n] = UNDER;
  }

  /** A crater has been blown in the field (see `dig` in sim.ts): the ground there is drawn again as it now lies,
      burnt bare, what grew on it is gone, and the rubble has its say. A banner caught in one keeps its footing, its
      ring laid over the broken ground. */
  private redig(arena: Arena, d: Crater) {
    const land = this.land;
    const grid = arena.grid;
    if (!land || !grid) return;
    const wide = grid.cols + 1;
    const reach = d.r * 1.5 + grid.cell;
    const i0 = Math.max(0, Math.floor((d.x - reach - grid.x0) / grid.cell));
    const i1 = Math.min(grid.cols, Math.ceil((d.x + reach - grid.x0) / grid.cell));
    const j0 = Math.max(0, Math.floor((d.z - reach - grid.z0) / grid.cell));
    const j1 = Math.min(grid.rows, Math.ceil((d.z + reach - grid.z0) / grid.cell));
    const pos = land.geo.attributes.position as THREE.BufferAttribute;
    const col = land.geo.attributes.color as THREE.BufferAttribute;
    const nor = land.geo.attributes.normal as THREE.BufferAttribute;
    const P = pos.array as Float32Array;
    const C = col.array as Float32Array;
    const N = nor.array as Float32Array;
    const h0 = grid.h0 ?? grid.h;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const n = j * wide + i;
        // (Whatever steps were laid there are blown up with it, or gone as it fills in; and the ground's drawn where it is.)
        const { under } = land;
        if (under?.[n] && !d.tiers) under[n] = d.mend ? Math.min(under[n], Math.max(0, h0[n] - grid.h[n])) : Math.hypot(grid.x0 + i * grid.cell - d.x, grid.z0 + j * grid.cell - d.z) < d.r * 1.1 ? 0 : under[n];
        P[n * 3 + 1] = grid.h[n] - (under?.[n] ?? 0);
        // Burnt where it was dug (and a little way out over the lip), and where it's been dug before.
        const k = Math.hypot(grid.x0 + i * grid.cell - d.x, grid.z0 + j * grid.cell - d.z) / d.r;
        // (Bare earth right over the thrown-up lip, its edge ragged, so the hole stands out from the grass round it.)
        const moved = Math.min(1, Math.abs(h0[n] - grid.h[n]) / 0.15);
        const ragged = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
        const burn = (land.burn[n] = d.mend ? land.burn[n] * Math.min(1, moved * 2) : Math.max(land.burn[n], moved * (1 - smooth01((k - 1.1 - 0.12 * (ragged - Math.floor(ragged))) / 0.3))));
        const shade = 0.94 * burn;
        C[n * 3] = land.base[n * 3] * (1 - shade) + land.burnt.r * shade;
        C[n * 3 + 1] = land.base[n * 3 + 1] * (1 - shade) + land.burnt.g * shade;
        C[n * 3 + 2] = land.base[n * 3 + 2] * (1 - shade) + land.burnt.b * shade;
        N[n * 3] = N[n * 3 + 1] = N[n * 3 + 2] = 0;
      }
    }
    // The lie of each corner again, from the faces that meet at it (as the whole mesh's were worked out).
    const inside = (i: number, j: number) => i >= i0 && i <= i1 && j >= j0 && j <= j1;
    const face = (a: number, b: number, c: number) => {
      const ux = P[b * 3] - P[a * 3];
      const uy = P[b * 3 + 1] - P[a * 3 + 1];
      const uz = P[b * 3 + 2] - P[a * 3 + 2];
      const vx = P[c * 3] - P[a * 3];
      const vy = P[c * 3 + 1] - P[a * 3 + 1];
      const vz = P[c * 3 + 2] - P[a * 3 + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      for (const n of [a, b, c]) {
        if (!inside(n % wide, Math.floor(n / wide))) continue;
        N[n * 3] += nx;
        N[n * 3 + 1] += ny;
        N[n * 3 + 2] += nz;
      }
    };
    for (let j = Math.max(0, j0 - 1); j <= Math.min(grid.rows - 1, j1); j++) {
      for (let i = Math.max(0, i0 - 1); i <= Math.min(grid.cols - 1, i1); i++) {
        const n = j * wide + i;
        face(n, n + wide, n + 1);
        face(n + 1, n + wide, n + wide + 1);
      }
    }
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const n = (j * wide + i) * 3;
        const l = Math.hypot(N[n], N[n + 1], N[n + 2]) || 1;
        N[n] /= l;
        N[n + 1] /= l;
        N[n + 2] /= l;
      }
    }
    pos.needsUpdate = col.needsUpdate = nor.needsUpdate = true;
    if (land.geo.attributes.burn) land.geo.attributes.burn.needsUpdate = true;
    this.map?.survey(d.x, d.z, reach);
    if (d.mend) this.rings.mend(d.x, d.z, reach, arena.heightAt);
    else if (!d.tiers) this.rings.gone(d.x, d.z, d.r * 1.05);
    if (d.mend) return; // (filling in: nothing new's been blown up)
    this.grass?.dig(d.x, d.z, reach);
    this.scenery?.dig(d.x, d.z, d.r);
    this.contact?.dig(d.x, d.z, d.r);
    // What grew there, and the stones that lay there, are gone.
    for (const im of (this.dressing?.children ?? []) as THREE.InstancedMesh[]) {
      const M = im.instanceMatrix.array as Float32Array;
      let touched = false;
      for (let k = 0; k < im.count; k++) {
        if (M[k * 16] === 0 || Math.hypot(M[k * 16 + 12] - d.x, M[k * 16 + 14] - d.z) > d.r * 1.2) continue;
        M[k * 16] = M[k * 16 + 5] = M[k * 16 + 10] = 0;
        touched = true;
      }
      if (touched) im.instanceMatrix.needsUpdate = true;
    }
    for (const b of this.banners) {
      if (Math.hypot(b.x - d.x, b.z - d.z) > reach + 8) continue;
      const y = arena.heightAt(b.x, b.z);
      b.group.position.y = y;
      const ring = b.ring.geometry.attributes.position as THREE.BufferAttribute;
      for (let k = 0; k < ring.count; k++) ring.setY(k, arena.heightAt(b.x + ring.getX(k), b.z + ring.getZ(k)) - y);
      ring.needsUpdate = true;
    }
    this.rubble?.dig(d.x, d.z, d.r, land.earth, d.cut, d.tiers ? d.way : undefined);
  }

  /** Who is drawn as a whole figure for the next few frames: the nearest to you (or to the camera, when it's off
      somewhere else), and anyone a shot or a special move is about. */
  private chooseFull(sim: Sim, victims?: CutVictim[]) {
    this.fullAge = 5;
    const p = sim.player;
    const cam = this.camera.position;
    const near: [number, number, boolean][] = [];
    for (const u of sim.units) {
      if (u.pet) continue;
      const has = this.units.has(u.uid);
      const r = this.ranks.get(u);
      const seen = !!r && this.turn - r.seen < 1;
      if (u.state === 'dead' && !has && !(seen && r.dead < GONE)) continue;
      // (Whoever has one already keeps it a little longer, so nobody flickers at the edge.)
      // (And whoever's behind the camera waits their turn: there are few to go round, and those would be wasted.)
      const behind = this.ahead(u.x, u.y + 1, u.z) < -1.5 ? 8 : 0;
      const d = Math.min(Math.hypot(u.x - p.x, u.z - p.z), Math.hypot(u.x - cam.x, u.z - cam.z)) + behind - (has ? 3 : this.mid.has(u.uid) ? 1.5 : 0) - (u.def.kind === 'boss' || u.look || u.sworn || u.strung || u.rook ? 100 : 0);
      // (Nor is he made a whole figure half-way over from one thing to another, or going down, or up: it'd be seen. In a moment he'll be
      // done. And there's no making one of the fallen: they're after everybody who's to be.)
      const late = u.state === 'dead' && !has;
      if (d < STAMP_RANGE) near.push([late ? Math.max(d, FULL_RANGE) : d, u.uid, !has && seen && (late || midway(r))]);
    }
    near.sort((a, b) => a[0] - b[0]);
    this.full.clear();
    this.mid.clear();
    const q = QUALITY[this.quality];
    // (The few nearest move every frame; the rest of the whole figures, every other one.)
    this.nearest.clear();
    // (With a great many caught in a special move, they're the ones to look at: fewer of anybody else.)
    const most = victims ? Math.max(2, Math.min(q.full, q.full + 12 - victims.length)) : q.full;
    // (Whoever's to wait keeps his place among them: given to the next man along, it'd only be taken off him again.)
    near.forEach(([d, uid, busy], i) => {
      if (i < most && d < FULL_RANGE && !busy) {
        this.full.add(uid);
        if (i < q.near) this.nearest.add(uid);
      } else if (this.mid.size < q.stamps) this.mid.add(uid);
    });
    // (Somebody in particular is always themselves: there's no one else's figure to draw them with.)
    for (const u of sim.units) if (u.rook || (u.look && Math.hypot(u.x - p.x, u.z - p.z) < 60)) this.full.add(u.uid);
    if (sim.lock !== null) {
      this.full.add(sim.lock);
      this.nearest.add(sim.lock);
    }
    if (sim.witness !== null && sim.player.travel?.kind === 'drop') {
      this.full.add(sim.witness);
      const foe = sim.units.find((o) => o.uid === sim.witness)?.target;
      if (foe && foe !== 'player') this.full.add(foe.uid);
    }
    if (victims) for (const c of victims) this.full.add(c.u.uid);
  }

  /** How far in front of the camera somewhere is (less than nothing: behind it). */
  private ahead(x: number, y: number, z: number) {
    const c = this.camera;
    const f = this.tmp.set(0, 0, -1).applyQuaternion(c.quaternion);
    return (x - c.position.x) * f.x + (y - c.position.y) * f.y + (z - c.position.z) * f.z;
  }

  /** On the King's Stair, whoever's on the next step (and anybody with them) is made while you're choosing, with the
      world held still, and not as they come up out of the stone. */
  private readyStep(sim: Sim, dt: number) {
    const c = sim.battle?.climb;
    if (!c || c.stage === 'fight' || c.stage === 'won') return;
    const n = c.owed || c.stage === 'come' ? c.at : c.at + 1;
    if (this.readied === n) return;
    const def = stepAt(n);
    // (Not without their bodies: if those aren't in yet they go to the front of the queue, and the climb waits.)
    const short = stairModels(n, 1).filter((m) => !modelNow(m));
    c.wait = short.length > 0 && this.waited < 25;
    if (c.wait) {
      if (this.fetched !== n) void preloadModels(short);
      this.fetched = n;
      this.waited += dt;
      return;
    }
    this.readied = n;
    this.waited = 0;
    void preloadModels(stairModels(n + 1, 3), undefined, true);
    for (const f of [...(def.you || def.person ? [] : [def]), ...(def.with ?? [])]) {
      const key = `${f.model}:${f.as}:${f.scale}`;
      if (!this.spare.get(key)?.length) this.spare.set(key, [this.buildView('boss', 1, f.scale, 7, false, undefined, false, f)]);
    }
  }
  private readied = -1;
  private fetched = -1;
  private waited = 0;
  /** The top of the King's Stair: the crowns go round behind whoever's there; and once they're beaten, they come over to
      you. */
  private lookOut(sim: Sim, dt: number, hero: THREE.Object3D, yaw: number) {
    const u = sim.units.find((o) => o.dread);
    if (!u && !this.dread) return;
    if (u && this.dread?.uid !== u.uid) {
      this.endDread();
      this.dread = { aura: new Aura('kingsfear'), uid: u.uid, x: u.x, y: u.y, z: u.z, t: 0 };
      this.scene.add(this.dread.aura.mesh!);
    }
    const d = this.dread!;
    const v = u && this.units.get(u.uid);
    const base = { dt, clock: this.clock, onGround: true, dashing: false, cut: !!sim.cut };
    if (u && u.state !== 'dead') {
      Object.assign(d, { x: u.x, y: u.y, z: u.z });
      if (v) d.aura.update({ ...base, root: v.body.root, yaw: v.body.root.rotation.y, speed: Math.hypot(u.vx, u.vz), shown: v.body.root.visible }, this.particles);
      return;
    }
    // (They hang where he fell till he's finished talking.)
    const c = sim.battle?.climb;
    if (!sim.cut && c?.stage !== 'fight') d.t += dt;
    const k = Math.min(1, d.t / CROWNING);
    d.aura.update({ ...base, root: hero, yaw, speed: 0, shown: true, from: { x: d.x, y: d.y, z: d.z, k } }, this.particles);
    if (d.t > CROWNING + 1.6 && !sim.units.some((o) => o.dread)) this.endDread();
  }
  private endDread() {
    if (!this.dread) return;
    this.scene.remove(this.dread.aura.mesh!);
    this.dread.aura.dispose();
    this.dread = null;
  }
  private dusk = new THREE.Color();
  /** What you're wearing, as your figure's made from it. */
  private heroDress!: Parameters<typeof makeCharacter>[1];
  /** ...and as they're drawn: the same, or what that comes to on one of the new bodies. */
  private heroMade!: Parameters<typeof makeCharacter>[1];

  /** He's not to be a whole figure any more: one of those further off from here, and just as that had him. */
  private fallBack(u: Unit, v: UnitView) {
    const d = v.body.ch?.animated && !u.look && !u.rook && this.crowd.drill(u.def.kind, sideOf(u));
    if (!d || v.fresh) return;
    let r = this.ranks.get(u);
    if (!r) this.ranks.set(u, (r = ranker(u)));
    // (Going over, or rolling, or hopping aside, he's set so by what's done to him, and the clips don't know it.)
    const f = v.fall;
    const rises = f && v.floored === 2;
    takeOn(r, u, d, u.x, u.y, u.z, v.yaw, f ? { clip: rises ? DOES.rise : DOES[f.way], u: rises ? 1 - u.down / RISES : f.t / FALLS } : v.rolls ? { clip: DOES.roll, u: v.rolls } : v.body.ch!.where(), v.deadFor);
    [r.seen, r.swings, r.hits] = [this.turn - 1, v.swings, v.hits];
  }

  /** Put a figure away for the next soldier of its kind and side who needs one. */
  private shelve(uid: number, v: UnitView, u?: Unit) {
    this.scene.remove(v.body.root);
    this.units.delete(uid);
    if (!u) return;
    const key = shelfOf(u);
    const spare = this.spare.get(key);
    if (spare) spare.push(v);
    else this.spare.set(key, [v]);
  }

  private viewOf(u: Unit): UnitView {
    let v = this.units.get(u.uid);
    if (v) return v;
    const kind = u.def.kind;
    // One somebody else has finished with, if there is one.
    v = this.spare.get(shelfOf(u))?.pop();
    if (v) {
      Object.assign(v, { state: '', flash: u.flash, deadFor: 0, pendingDt: 0, guard: u.guard, blows: u.blows, brace: 0, dodge: 0, cheer: 0, floored: 0, fall: null, hop: null, knelt: 0, strikeAt: -9, fresh: true, coat: undefined });
      v.body.ch?.release();
      v.body.root.rotation.set(0, u.yaw, 0);
      this.scene.add(v.body.root);
      this.units.set(u.uid, v);
      this.handOver(u, v);
      return v;
    }
    this.built++;
    v = this.buildView(kind, sideOf(u), u.def.scale, u.uid, u.sworn, u.look === 'you' ? ((u.dread ? { ...this.heroMade, form: 'kingsfear', outfit: madeFor('kingsfear') ?? 'mage', shawlDye: undefined, starlit: dreaded, size: undefined, headwear: undefined, hat: true, cape: true, dye: undefined, hatDye: undefined, capeDye: undefined } : this.heroMade) as RookLook) : u.look ? lookOf(u) : u.rook ? (u.rook.king ? (u.rook.king === 'lorne' ? LORNE_LOOK : KING_LOOK) : u.rook.arb ? ARBITER_LOOK : u.rook.coat ? ROOK_COAT : ROOK_LOOK) : undefined, u.warden, u.figure);
    this.scene.add(v.body.root);
    this.units.set(u.uid, v);
    this.handOver(u, v);
    return v;
  }

  /** He was one of those further off till this frame: the whole figure takes it up where that left him, in the same place in his stride. */
  private handOver(u: Unit, v: UnitView) {
    const r = this.ranks.get(u);
    v.body.ch?.named?.(u.uid);
    v.handed = false;
    if (!r || this.turn - r.seen > 1 || u.look || u.rook || !v.body.ch?.animated) return;
    const d = this.crowd.drill(u.def.kind, sideOf(u));
    const at = d && handOn(r, d, ON_GUARD[u.def.kind]);
    if (!at) return;
    v.body.ch.take(at.clip, at.u, at.cut);
    if (at.cut?.left) v.strikeAt = this.clock + at.cut.wait + at.cut.left;
    v.handed = true;
    // (And what's new of him is whatever's become of him since.)
    const { yaw, swings, hits, state, blows, flash, guard, brace, dodge, cheer } = r;
    Object.assign(v, { yaw, swings, hits, state, blows, flash, guard, brace, dodge, cheer });
  }

  /** Whose soldier it is decides what it looks like: each nation has its own, and each haunt its own dead. */
  private modelOf(kind: UnitKind, side: Team) {
    const c = this.contract;
    const monster = kind === 'fiend' || kind === 'spitter' || kind === 'boss';
    if (kind === 'boss' && c?.hunt) return ready(c.hunt.model, true);
    return rosterModel(monster ? (c?.like ?? c?.id) : side === 0 ? c?.employer : c?.enemy, CHARACTER_OF[kind]);
  }

  private buildView(kind: UnitKind, side: Team, scale: number, seed: number, sworn = false, rook?: RookLook, warden = false, figure: Unit['figure'] = kind === 'boss' ? this.contract?.hunt : undefined): UnitView {
    const monster = kind === 'fiend' || kind === 'spitter' || kind === 'boss';
    const team = '#' + this.teamColors[side].getHexString();
    const body = rook ? this.makeBody('mage', 'child' in rook || 'starlit' in rook || (rook === RIME_LOOK && kind === 'boss') ? ({ ...rook, scale } as Parameters<typeof makeCharacter>[1]) : rook, () => soldierRig(this.geo, kind, rook.dye, seed)) : this.makeBody(figure?.as ?? CHARACTER_OF[kind], { staff: figure?.holds, floats: figure?.floats, scale, seed: seed * 0.618, ...(figure && !sworn && !warden ? huntedAs(figure.model, figure.dye ?? (monster ? undefined : team), ready(figure.model, true), figure.name) : { dye: sworn ? '#f2c14e' : warden ? '#f1e8d6' : (figure?.dye ?? (monster ? undefined : team)), outfit: (sworn || (warden && kind !== 'mage')) && modelNow(inRanks('paladin')) ? inRanks('paladin') : (figure?.model ?? this.modelOf(kind, side)) }) }, () =>
      monster ? monsterRig(this.geo, kind) : soldierRig(this.geo, kind, team, seed),
    );
    if (body.rig) body.root.scale.setScalar(scale);
    // (A sword that's in anybody's hand but yours is always lit.)
    if (body.ch?.blade) {
      body.ch.blade.visible = true;
      body.ch.blade.scale.y = 1;
    }
    body.root.rotation.order = 'YXZ'; // (turned head over heels about its own side, by a special move)
    // On a frame that isn't its turn to move (see drawUnit), its bones aren't worked out again either.
    const root = body.root;
    const skeletons = new Set<THREE.Skeleton>();
    root.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (m.isSkinnedMesh) skeletons.add(m.skeleton);
    });
    for (const sk of skeletons) once(sk, () => !!root.userData.rest);
    return { body, fresh: true, state: '', flash: 0, deadFor: 0, frameSkip: seed % 3, pendingDt: 0, swings: 0, guard: 0, blows: 0, yaw: NaN, brace: 0, dodge: 0, cheer: 0, hits: 0, floored: 0, strikeAt: -9, tipAt: -9, size: body.root.scale.x };
  }

  /** Every figure this place will need near you made now, while the loading screen is up, and the far ranks' poses
      worked out (see stockOf); so the opening shot is whole from its first frame and nothing stalls while a company, or
      the training yard, comes into view. */
  private stock(sim: Sim) {
    let seed = 1;
    for (const { key, kind, team, scale, n } of stockOf(sim, QUALITY[0].full)) {
      this.spare.set(key, Array.from({ length: n }, () => this.buildView(kind, team, scale, seed++)));
      this.crowd.prepare(kind, team);
    }
  }

  private haloMat(element: string) {
    let m = this.haloMats.get(element);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color: SHOT_COLOR[element] ?? '#ffffff', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false });
      this.haloMats.set(element, m);
    }
    return m;
  }

  private shotMat(element: string) {
    let m = this.shotMats.get(element);
    if (!m) {
      m = glow(SHOT_COLOR[element] ?? '#ffffff');
      this.shotMats.set(element, m);
    }
    return m;
  }

  /** The lasting part of an effect: a flash, a shock ring, a column of light. (Lightning is drawn by the bolts.) */
  private drawEffect(slot: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }, e: Effect) {
    const { mesh, mat } = slot;
    const t = e.age / e.life;
    mat.color.set(SHOT_COLOR[e.element] ?? '#ffffff');
    mat.opacity = 0.75 * (1 - t);
    mesh.rotation.set(0, 0, 0);
    mesh.visible = true;
    if (e.kind === 'zap') {
      mesh.visible = false;
      const fade = 1 - t * 0.7;
      const seed = e.id * 7919 + Math.floor(this.clock * 24) * 104729;
      this.bolts.draw(e.x, e.y, e.z, e.x2, e.y2, e.z2, SHOT_COLOR[e.element] ?? '#c79bff', 0.09, (seed % 2147483646) + 1, fade);
    } else if (e.kind === 'nova' || e.kind === 'heal') {
      mesh.geometry = this.fx.ring;
      mesh.position.set(e.x, e.y, e.z);
      const r = e.radius * (0.15 + 0.85 * Math.sqrt(t));
      mesh.scale.set(r, 1 + (e.kind === 'heal' ? 8 * t : 3), r);
      mat.opacity = 0.9 * (1 - t);
    } else if (e.kind === 'slash') {
      // A crescent of light along the cut (a whole ring for the spin).
      const arc = e.arc ?? 1.3;
      const key = Math.round(arc * 100);
      let geo = this.slashGeo.get(key);
      if (!geo) this.slashGeo.set(key, (geo = new THREE.TorusGeometry(1, 0.045, 4, 40, Math.min(Math.PI * 2, arc * 2)).rotateZ(Math.PI / 2 - Math.min(Math.PI, arc)).rotateX(Math.PI / 2)));
      mesh.geometry = geo;
      mesh.position.set(e.x, e.y, e.z);
      mesh.rotation.set(0, e.yaw ?? 0, 0);
      const r = e.radius * (0.7 + 0.4 * t);
      mesh.scale.set(r, 1 + 4 * (1 - t), r);
      mat.color.copy(this.bladeColor);
      mat.opacity = 0.95 * (1 - t);
    } else if ((e.kind === 'burst' && e.radius > 1.5) || e.kind === 'land') {
      // A big blast: a ground shock ring (the flash itself is particles).
      mesh.geometry = this.fx.ring;
      mesh.position.set(e.x, e.y - 0.4, e.z);
      const r = e.radius * (0.3 + 0.9 * Math.sqrt(t));
      mesh.scale.set(r, 2.5, r);
      mat.opacity = 0.9 * (1 - t);
    } else if (e.kind === 'ward') {
      mesh.geometry = this.fx.sphere;
      mesh.position.set(e.x, e.y, e.z);
      mesh.scale.setScalar(1.6 + t * 1.2);
      mat.opacity = 0.4 * (1 - t);
    } else {
      mesh.geometry = this.fx.sphere;
      mesh.position.set(e.x, e.y, e.z);
      mesh.scale.setScalar(e.radius * (0.3 + 0.7 * t));
      mat.opacity = 0.55 * (1 - t);
    }
  }

  /** The moment an effect begins: sparks, embers, frost, smoke; and a shake if it's big and close. */
  /** A sound from somewhere on the field: quieter the further it is from the camera, silent past `reach` metres. */
  private sound(id: SfxId, x: number, z: number, reach = 26, vol = 1) {
    const d = Math.hypot(x - this.camera.position.x, z - this.camera.position.z);
    if (d < reach) playSfx(id, vol * (1 - d / reach) * (1 - d / reach * 0.5));
  }

  /** The sounds that go with what just changed: your casts and hurts, the portals, the drop, a special move's beats. */
  private hear(sim: Sim) {
    const p = sim.player;
    const h = this.heard;
    const tr = p.travel;
    const kind = tr?.kind ?? '';
    // Your own casting: the element's voice for a spell, a whoosh for the staff, steel for the mana sword, paper for a
    // grimoire.
    if (p.casts !== h.casts && !sim.cut) {
      const what = p.castWhat;
      const el = SPELLS[what as keyof typeof SPELLS]?.element;
      if (what.includes('.')) void 0; // (the other ways to strike: arms2.ts makes their sounds)
      else if (what.startsWith('sword')) playSfx(what === 'sword2' ? 'swing_heavy' : 'swing', 1);
      else if (ARMS[this.weapon] && !el) void 0; // (a blow with one of the arms: its script makes its own sounds)
      else if (what === 'page' || what === 'fan' || what === 'storm') playSfx('page', 1);
      else if (el === 'fire') playSfx('cast_fire');
      else if (el === 'frost') playSfx('cast_ice');
      else if (el === 'storm') playSfx('cast_lightning');
      else if (el === 'arcane' || el === 'light') playSfx('cast_light');
      else if (el === 'wind') playSfx('cast_wind');
      else if (el === 'shadow') playSfx('cast_dark');
      else if (el === 'earth') playSfx('rumble', 0.7);
      else playSfx('cast_whoosh', 0.8);
    }
    h.casts = p.casts;
    if (p.flash > h.flash + 0.05) playSfx('hurt', 0.9);
    h.flash = p.flash;
    // Portals and the drop.
    if (kind !== h.travel) {
      if (kind === 'out') playSfx('portal_open');
      else if (kind === 'up') playSfx('shimmer');
      else if (kind === 'drop' && tr?.intro === undefined) playSfx('appear');
    }
    const intro = tr?.kind === 'drop' && tr.intro !== undefined ? tr.intro : 0;
    if (intro > 0) {
      // (The light that stops the fight; the sky tearing open; you coming through.)
      if (h.intro < LOOK_UP - 0.15 && intro >= LOOK_UP - 0.15) playSfx('rumble');
      if (h.intro < INTRO_TIME && intro >= INTRO_TIME) playSfx('appear');
    }
    h.intro = intro;
    const gate = !!sim.gate?.sky;
    if (gate && !h.gate) playSfx('portal_open');
    h.gate = gate;
    const spin = tr?.kind === 'drop' && tr.spin !== undefined ? tr.spin : -1;
    if (h.spin < 0 && spin >= 0) playSfx('gather');
    if (h.spin < 1 && spin >= 1) playSfx('dive');
    h.spin = spin;
    h.travel = kind;
    // A special move: power gathering, each blow inside it, and the finisher.
    const cut = sim.cut;
    const id = cut ? (cut.voice ?? cut.id) : '';
    const own = cut && VOICED[id];
    if (h.cut && id !== h.cut) endVoice(h.cut);
    if (cut && id !== h.cut) {
      if (!own && !isComing(cut.id)) playSfx('charge');
      h.hits = 0;
      h.total = false;
      h.at = -1;
    }
    if (cut && own) {
      // Its own rise, a beat of nothing, and its blow (see voices.ts); and all three felt in the hand.
      const from = riseAt(id);
      const till = own.blow - HUSH;
      const now = (t: number) => h.at < t && cut.t >= t;
      if (own.still !== undefined && now(own.still)) playVoice(id, 'hush', from - own.still);
      if (now(from)) playVoice(id, 'rise', till - from);
      if (now(till)) playVoice(id, 'hush', HUSH);
      if (now(own.blow)) {
        playVoice(id, 'hit');
        quake();
      } else if (cut.t > from && cut.t < till) tremble((cut.t - from) / (till - from));
      else if (cut.t < from || cut.t > own.blow + 0.8) {
        if (sim.feel.impact > 0 || (cut.still ?? 0) > 0.05) jolt(true);
        else if (sim.feel.shake > 0.8 && h.shook <= 0.8) jolt();
      }
      h.at = cut.t;
    } else if (sim.feel.shake > 0.55 && h.shook <= 0.55) jolt(sim.feel.shake > 0.85);
    h.shook = sim.feel.shake;
    if (cut) {
      if (cut.hits > h.hits) playSfx('hit_spell', 0.8);
      h.hits = cut.hits;
      if (cut.total && !h.total && !own) {
        playSfx('finisher');
        if (cut.element === 'storm') playSfx('thunder');
        else if (cut.element === 'fire') playSfx('explosion');
      }
      h.total = !!cut.total;
    }
    h.cut = id;
  }

  private startEffect(e: Effect, sim: Sim) {
    // What it sounds like.
    if (!sim.cut) {
      if (e.kind === 'burst') {
        if (e.element === 'arrow') this.sound('hit', e.x, e.z, 18, 0.6);
        else if (e.radius > 2.5) this.sound(e.element === 'fire' ? 'explosion' : 'boom', e.x, e.z, 60);
        else this.sound('hit_spell', e.x, e.z, 40);
      } else if (e.kind === 'nova') this.sound(e.element === 'frost' ? 'cast_ice' : 'boom', e.x, e.z, 50, 0.8);
      else if (e.kind === 'zap') {
        // (An Arcane Orb's lashes are many and quick: quiet.)
        if (e.element !== 'arcane') this.sound('cast_lightning', e.x, e.z, 50);
      }
      else if (e.kind === 'heal' || e.kind === 'ward') this.sound('shimmer', e.x, e.z, 40);
      else if (e.kind === 'blink') {
        // (The hero's own dash, done as their form does it: nothing of the usual puff.)
        const own = this.dashes.own && !!sim.player.dash && !sim.player.wings?.open;
        if (own) {
          if (this.ownDashes.size > 8) this.ownDashes.clear();
          this.ownDashes.add(e.id);
        }
        if (own) for (const [id, vol] of this.dashes.def.sound ?? [['blink', 1]]) this.sound(id as SfxId, e.x, e.z, 40, vol);
        else this.sound('blink', e.x, e.z, 40);
      }
      else if (e.kind === 'land') this.sound('slam', e.x, e.z, 80);
      else if (e.kind === 'deflect') this.sound('block', e.x, e.z, 40);
    }
    const P = this.particles;
    const col = SHOT_COLOR[e.element] ?? '#ffffff';
    const core = CORE_COLOR[e.element] ?? '#ffffff';
    const near = Math.hypot(e.x - sim.player.x, e.z - sim.player.z);
    const L = this.light;
    switch (e.kind) {
      case 'burst': {
        const big = e.radius > 1.5;
        if (e.element !== 'arrow') L.flash(e.x, e.y + 0.8, e.z, col, big ? 45 + e.radius * 10 : 12, big ? e.radius * 4 : 6, big ? 0.6 : 0.25);
        P.emit({ x: e.x, y: e.y, z: e.z, life: big ? 0.3 : 0.16, size: big ? e.radius * 2.6 : 2.2, grow: 1.6, color: core, fadeTo: col });
        P.burst(e.x, e.y, e.z, big ? 40 : 12, big ? 9 + e.radius : 6, { life: big ? 0.6 : 0.35, size: big ? 0.55 : 0.35, color: core, fadeTo: col, gravity: 6, drag: 2 });
        if (e.element === 'fire') {
          P.burst(e.x, e.y, e.z, big ? 26 : 6, big ? 6 : 3, { life: big ? 1.1 : 0.6, size: 0.4, color: '#ffb347', fadeTo: '#b8240c', gravity: -1.5, drag: 2.5 });
          if (big) P.burst(e.x, e.y + 0.5, e.z, 16, 3, { life: 1.6, size: e.radius * 0.9, grow: 2.2, color: '#c9c0ba', fadeTo: '#f4f0ec', alpha: 0.3, gravity: -2, drag: 2, glow: false });
        } else if (e.element === 'frost') {
          P.burst(e.x, e.y, e.z, big ? 24 : 8, big ? 8 : 5, { life: 0.7, size: 0.28, color: '#ffffff', fadeTo: '#6fd3ff', gravity: 12, drag: 1 });
          P.burst(e.x, e.y, e.z, 6, 1.5, { life: 0.9, size: big ? 2.4 : 1.2, grow: 2, color: '#cfefff', alpha: 0.35, gravity: -0.5, drag: 2, glow: false });
        } else if (e.element === 'storm') {
          P.burst(e.x, e.y, e.z, big ? 20 : 8, 14, { life: 0.18, size: 0.22, color: '#ffffff', fadeTo: col, drag: 6 });
        }
        if (big && e.element !== 'spit') this.rubble?.scorch(e.x, e.z, e.radius * 0.55);
        if (big && near < 30) this.shake = Math.max(this.shake, Math.min(0.55, e.radius * 0.09) * (1 - near / 30));
        break;
      }
      case 'nova':
        L.flash(e.x, e.y + 0.8, e.z, col, 28, e.radius * 2.5, 0.5);
        P.ring(e.x, e.y, e.z, 48, e.radius * 2.4, { life: 0.45, size: 0.9, grow: 2.4, color: core, fadeTo: col, alpha: 0.8, drag: 3 });
        P.ring(e.x, e.y + 0.2, e.z, 32, e.radius * 1.6, { life: 0.8, size: 0.3, vy: 5, color: '#ffffff', fadeTo: col, gravity: 12, drag: 1 });
        P.burst(e.x, e.y + 0.5, e.z, 10, 2, { life: 1.1, size: 2.4, grow: 2, color: '#d9f4ff', alpha: 0.3, gravity: -0.6, drag: 2, glow: false });
        if (near < 2) this.shake = Math.max(this.shake, 0.18);
        break;
      case 'zap':
        L.flash(e.x2, e.y2, e.z2, col, 18, 7, 0.25);
        P.burst(e.x2, e.y2, e.z2, 10, 10, { life: 0.2, size: 0.25, color: '#ffffff', fadeTo: col, drag: 5 });
        P.emit({ x: e.x2, y: e.y2, z: e.z2, life: 0.2, size: 2.4, grow: 1.4, color: core, fadeTo: col });
        break;
      case 'heal':
        L.flash(e.x, e.y + 1, e.z, col, 12, 6, 0.7);
        for (let i = 0; i < 46; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * e.radius;
          P.emit({ x: e.x + Math.cos(a) * r, y: e.y + Math.random() * 0.6, z: e.z + Math.sin(a) * r, vy: 2 + Math.random() * 3, life: 1.0, size: 0.35, color: '#ffffff', fadeTo: col, gravity: -1, drag: 1.2 });
        }
        P.emit({ x: e.x, y: e.y + 1, z: e.z, life: 0.5, size: 4, grow: 1.5, color: core, fadeTo: col, alpha: 0.6 });
        break;
      case 'ward':
        P.burst(e.x, e.y, e.z, 30, 4, { life: 0.6, size: 0.3, color: '#ffffff', fadeTo: col, drag: 3, gravity: -1 });
        break;
      case 'land': {
        // Hitting the ground from the sky: a flash, a ring of dust and light, a crater, and a hard shake.
        L.flash(e.x, e.y + 1, e.z, '#c9a8ff', 70, e.radius * 4, 0.7);
        P.emit({ x: e.x, y: e.y + 0.5, z: e.z, life: 0.3, size: e.radius * 2.4, grow: 1.6, color: '#ffffff', fadeTo: '#a46bff' });
        P.ring(e.x, e.y + 0.2, e.z, 56, e.radius * 2.6, { life: 0.55, size: 0.9, grow: 2.2, color: '#f2e6ff', fadeTo: '#7b4fd0', alpha: 0.8, drag: 3 });
        P.ring(e.x, e.y + 0.3, e.z, 30, e.radius * 1.4, { life: 1.6, size: 1.6, grow: 2.6, color: '#b8a690', fadeTo: '#e8e0d4', alpha: 0.4, gravity: -0.6, drag: 2.5, glow: false });
        P.burst(e.x, e.y + 0.3, e.z, 30, 9, { life: 0.8, size: 0.3, color: '#ffffff', fadeTo: '#c79bff', gravity: 14, drag: 1 });
        P.burst(e.x, e.y + 0.2, e.z, 18, 7, { life: 1.1, size: 0.35, color: '#7a6a58', fadeTo: '#4a3e32', gravity: 18, drag: 0.6, glow: false });
        this.rubble?.scorch(e.x, e.z, e.radius * 0.5);
        this.shake = Math.max(this.shake, 0.75);
        break;
      }
      case 'deflect':
        L.flash(e.x, e.y, e.z, '#fff2a8', 14, 5, 0.18);
        P.burst(e.x, e.y, e.z, 16, 9, { life: 0.25, size: 0.2, color: '#ffffff', fadeTo: '#ffd23a', gravity: 10, drag: 3 });
        P.emit({ x: e.x, y: e.y, z: e.z, life: 0.12, size: 1.6, grow: 1.4, color: '#ffffff', fadeTo: this.bladeColor });
        break;
      case 'slash':
        break;
      case 'blink':
        if (this.ownDashes.has(e.id)) break;
        L.flash(e.x, e.y, e.z, '#b48cff', 9, 5, 0.3);
        P.burst(e.x, e.y, e.z, 26, 5, { life: 0.5, size: 0.45, color: '#ffffff', fadeTo: '#a46bff', drag: 4 });
        P.emit({ x: e.x, y: e.y, z: e.z, life: 0.25, size: 3, grow: 0.3, color: '#e6d4ff', fadeTo: '#7b4fd0' });
        break;
    }
  }

  /** Missiles leave trails: embers, glitter, crackle, slime. */
  private trail(s: Sim['projectiles'][number], dt: number) {
    const P = this.particles;
    const col = SHOT_COLOR[s.element] ?? '#ffffff';
    const core = CORE_COLOR[s.element] ?? '#ffffff';
    const big = s.size > 0.5;
    const rate = (big ? 90 : 45) * dt + this.emitCarry;
    const n = Math.floor(rate);
    this.emitCarry = rate - n;
    for (let i = 0; i < n; i++) {
      const f = Math.random();
      const x = s.x - s.vx * dt * f;
      const y = s.y - s.vy * dt * f;
      const z = s.z - s.vz * dt * f;
      switch (s.element) {
        case 'fire':
          P.emit({ x, y, z, spread: big ? 1.6 : 0.8, life: big ? 0.6 : 0.32, size: s.size * (big ? 1.6 : 2.2), color: '#ffd27a', fadeTo: '#d8301a', gravity: -3, drag: 3 });
          // (The great one the battle opens on burns all over.)
          if (s.over) for (let j = 0; j < 2; j++) P.emit({ x: x + (Math.random() - 0.5) * 1.3, y: y + (Math.random() - 0.4) * 1.3, z: z + (Math.random() - 0.5) * 1.3, spread: 1.2, life: 0.55, size: s.size * 1.5, grow: -0.6, color: '#ffbe5c', fadeTo: '#e8481c', gravity: -4, drag: 2.5 });
          if (big && Math.random() < 0.35) P.emit({ x, y, z, spread: 0.8, life: 1.2, size: s.size * 2.5, grow: 2.2, color: '#c4bab4', fadeTo: '#f2eeea', alpha: 0.28, gravity: -1.5, drag: 2, glow: false });
          break;
        case 'frost':
          P.emit({ x, y, z, spread: 0.7, life: 0.45, size: s.size * 0.9, color: '#ffffff', fadeTo: col, gravity: 3, drag: 2 });
          break;
        case 'storm':
          P.emit({ x, y, z, spread: 4, life: 0.12, size: s.size * 0.9, color: '#ffffff', fadeTo: col, drag: 8 });
          break;
        case 'arcane':
          P.emit({ x, y, z, spread: 0.6, life: 0.4, size: s.size * 1.2, color: core, fadeTo: col, drag: 2 });
          break;
        case 'spit':
          if (Math.random() < 0.5) P.emit({ x, y, z, spread: 0.4, life: 0.4, size: s.size * 1.4, color: '#c8ff8a', fadeTo: '#3a7a2a', gravity: 9, glow: false });
          break;
        default:
          break;
      }
    }
  }

  /** (`way`: where the arrow points, if there's to be one.) */
  update(sim: Sim, input: Input, aim: Unit | null, dt: number, way: Way | null = null) {
    // (With two of you at it, a blow that lands holds everything for a moment: see backtoback.ts.)
    if (sim.cut?.friend) dt *= sim.cut.pace ?? 1;
    // (A move that's stood still on a blow: all there is to see stands there with it, or as good as.)
    const held = sim.cut?.held ?? 0;
    dt *= 1 - 0.93 * held;
    this.clock += dt;
    // The sea breathes.
    if (this.water) this.water.position.y = SEA_LEVEL + Math.sin(this.clock * 0.7) * (this.map ? 0.03 : 0.07);
    this.seaClock.value = this.clock;
    const p = sim.player;
    const cam = this.camera;
    // A special move: what its script asked for this frame, and the moment it's over.
    const cut = sim.cut;
    this.shake = Math.max(this.shake, this.stage.take(sim, dt, this.particles, this.light, this.hooks) * 0.75);
    if (!cut && this.inCut) this.endCut();
    this.inCut = !!cut;

    for (const o of this.spin) o.rotation.y += dt * 0.6;
    for (const [i, c] of this.crests.entries()) {
      c.sign.rotation.y = c.rot + Math.sin(this.clock * 0.8 + i) * 0.55;
      c.sign.position.y = c.y + Math.sin(this.clock * 1.2 + i) * 0.25;
      c.ring.scale.setScalar(1 + 0.04 * Math.sin(this.clock * 2.4 + i));
    }
    for (const [i, m] of this.marks.entries()) {
      const why = sim.marks?.[m.who];
      m.mark.visible = !!why && !sim.council && !sim.aloft;
      if (!why) continue;
      const busy = why === 'busy';
      m.ink.color.set(busy ? '#b9bcc9' : why === 'step' ? '#ffd24a' : '#7fd4ff');
      m.bang.visible = !busy;
      m.hook.visible = busy;
      // (The gray one keeps still, more or less, and faces you: it isn't asking for anything, and reads the one way round.)
      m.mark.position.y = m.y + (busy ? Math.sin(this.clock * 1.3 + i) * 0.05 : Math.abs(Math.sin(this.clock * 2.2 + i)) * 0.28);
      m.mark.rotation.y = busy ? Math.atan2(cam.position.x - m.mark.position.x, cam.position.z - m.mark.position.z) + Math.sin(this.clock * 0.9 + i) * 0.18 : this.clock * 1.4;
    }
    this.stepFolk(sim, dt);
    const exam = sim.battle?.exam;
    for (const [i, k] of this.keepers.entries()) {
      if (sim.rookGone && k.station === 'rook') k.body.root.visible = false;
      if (k.said !== undefined && k.body.ch) {
        // (With the empty hand: see speak.ts.)
        if (!k.said) k.point = (k.point ?? i) + 1;
        k.said += dt;
        k.body.ch.aside = speaking(k.said, k.point!);
        if (!k.body.ch.aside) k.said = undefined;
      }
      if (exam && k.body.ch) {
        const at = k.body.root.position;
        let pace = 0;
        if (k.examiner) {
          // Venn walks to wherever they're next to stand, and faces you when they get there.
          const dx = exam.venn.x - at.x;
          const dz = exam.venn.z - at.z;
          const far = Math.hypot(dx, dz);
          if (far > 0.15) {
            pace = Math.min(3.4, far * 3);
            const s = Math.min(far, pace * dt) / far;
            at.set(at.x + dx * s, 0, at.z + dz * s);
            at.y = sim.arena.heightAt(at.x, at.z);
          }
          const to = far > 0.6 ? Math.atan2(dx, dz) : Math.atan2(p.x - at.x, p.z - at.z);
          const r = k.body.root.rotation;
          r.y += Math.atan2(Math.sin(to - r.y), Math.cos(to - r.y)) * Math.min(1, 6 * dt);
          if (exam.line?.[0] === 'venn' && !pace && !k.body.ch.busy() && k.said === undefined && Math.random() < dt * 0.5) k.said ??= 0;
        } else if ((exam.stage !== this.cheered && i % 2) || (!k.body.ch.busy() && Math.random() < dt * 0.04)) k.body.ch.gesture('Cheer', 1.7, { easy: true });
        k.body.ch.locomote(pace, false);
        k.body.ch.update(dt);
        continue;
      }
      if ((sim.arena.tower || sim.council || (sim.arena.lodge?.caller && k.station === 'arbiter')) && k.body.ch) {
        // (Whoever's got something to say says it with their hands, too.)
        const c = sim.council;
        if (c && c.n !== k.cheer && c.who === k.station && c.order !== 'hand') {
          if (c.order && c.order !== 'chair' && c.order !== 'knock') k.body.ch.gesture('Spellcast_Raise', 1.7, { easy: true });
          else k.said ??= 0;
        }
        k.cheer = c ? c.n : -1;
        // (And everybody else at the table looks at whoever it is.)
        const at = k.body.root;
        const who = c && c.who !== k.station ? (c.who === 'you' ? p : this.keepers.find((o) => o.station === c.who)?.body.root.position) : null;
        k.turn = (k.turn ?? 0) + ((who ? glanceAt(at.position.x, at.position.z, at.rotation.y, who.x, who.z) : 0) - (k.turn ?? 0)) * (1 - Math.exp(-(3 + (i % 3)) * dt));
        if (k.station !== 'arbiter') {
          const says = k.said === undefined ? null : speaking(k.said, k.point ?? 0);
          const sees = regard(k.turn);
          k.body.ch.aside = Math.abs(k.turn) > 0.002 ? over(sees, says) : says;
        }
        if (k.station === 'arbiter') {
          // (With the page in her other hand, she reads from it: out of whatever that hand was doing.)
          k.reads = Math.min(1, Math.max(0, (k.reads ?? 0) + (c?.order === 'hand' ? dt : -dt) / 0.5));
          const r = k.reads * k.reads * (3 - 2 * k.reads);
          const says = k.said === undefined ? null : speaking(k.said, k.point ?? 0);
          k.body.ch.aside = !r ? says : says ? { pose: between(says.pose, READING, r), k: says.k + (1 - says.k) * r } : { pose: READING, k: r };
        }
        // (She goes over to the chair for what's been left on it; and the picture cuts back to her with it in her hand.)
        let walk = 0;
        if (sim.arena.tower && !k.sits) {
          const goes = c?.order === 'chair';
          const [hx, hz] = SELWYN_AT;
          const far = goes ? Math.hypot(FETCH[0] - at.position.x, FETCH[1] - at.position.z) : 0;
          if (far > 0.05) {
            walk = Math.min(1.9, far * 4);
            const s = Math.min(1, (walk * dt) / far);
            at.position.x += (FETCH[0] - at.position.x) * s;
            at.position.z += (FETCH[1] - at.position.z) * s;
          } else if (!goes) at.position.set(hx, 0, hz);
          const out = Math.hypot(at.position.x, at.position.z - CHAIR_Z);
          at.position.y = out < 2.3 ? 0.36 : out < 2.9 ? 0.18 : 0;
          at.rotation.y = !goes ? Math.atan2(-2.7, 11) : far > 0.3 ? Math.atan2(FETCH[0] - at.position.x, FETCH[1] - at.position.z) : Math.atan2(-FETCH[0], CHAIR_Z - FETCH[1]);
        }
        if (k.station === 'reed') k.body.ch.aside = withRod(k.body.ch.aside);
        if (sim.arena.lodge?.caller && k.station === 'arbiter') walk = this.calls(at, c, dt);
        k.body.ch.locomote(walk, false, k.sits ? { idle: 'Sit_Chair_Idle' } : undefined);
        k.body.ch.update(dt);
        continue;
      }
      if (k.body.ch) {
        // A keeper greets you when you come over, and fidgets now and then.
        const close = !!sim.near && (sim.near.who ?? sim.near.id) === k.station;
        k.cheer -= dt;
        if (close && k.cheer < -4) {
          k.said ??= 0;
          k.cheer = SAID;
        }
        // (With nobody to talk to, they do what anybody does. They used to cheer.)
        const doing = (k.doing ??= new Doing());
        if (k.said !== undefined) doing.start(null);
        else if (!doing.id && Math.random() < dt * 0.09) doing.start(FIDGETS[Math.floor(Math.random() * (FIDGETS.length - (k.station === 'rook' ? 1 : 0)))]);
        // (Behind you, a keeper stirs only now and then: enough to be mid-way through something when you turn.)
        k.lag = (k.lag ?? 0) + dt;
        if (k.body.root.userData.unseen && (this.frameNo + i) % 12) continue;
        k.body.ch.locomote(0, false, k.sits ? { idle: 'Sit_Chair_Idle' } : undefined);
        const does = doing.update(k.lag);
        k.body.ch.aside = over(does, k.said === undefined ? null : speaking(k.said, k.point ?? 0));
        if (k.station === 'reed') k.body.ch.aside = withRod(k.body.ch.aside);
        this.sparkle(doing, k.body.root, k.lag);
        k.body.ch.update(k.lag);
        k.lag = 0;
      } else if (k.body.rig) k.body.rig.body.position.y = Math.sin(this.clock * 2 + i) * 0.04;
    }

    if (exam) this.cheered = exam.stage;

    // --- Third-person camera, a little over the right shoulder so you can see what you're aiming at. It follows a
    // smoothed point, on a spring: it falls in behind as you set off, is let out a little by a dash and comes up after
    // you, and never starts or stops short; a cut, when you're carried far (a respawn).
    const gap = this.focus.distanceTo(this.tmp.set(p.x, p.y, p.z));
    if (gap > 30) {
      this.focus.copy(this.tmp);
      this.focusV.set(0, 0, 0);
    } else if (dt > 0) {
      for (const k of ['x', 'y', 'z'] as const) {
        // (Up and down, softer: the ground's every bump isn't the camera's business.)
        // (Coming down out of the air for a great move, it's right behind you.)
        const w = 2 / (sim.due ? 0.02 : k === 'y' && p.onGround ? 0.12 : 0.055);
        const e = Math.exp(-w * dt);
        const off = this.focus[k] - this.tmp[k];
        const j = (this.focusV[k] + w * off) * dt;
        this.focusV[k] = (this.focusV[k] - w * j) * e;
        this.focus[k] = this.tmp[k] + (off + j) * e;
      }
    }
    const f = this.focus;
    // Part-way down the drop the world slows and the camera swings once right round you, close in and level.
    const tr0 = p.travel;
    // (On the first drop the camera waits below you for the turn: the opening shot hands over to it there.)
    const introDrop = tr0?.kind === 'drop' && tr0.intro !== undefined;
    const spin = tr0?.kind === 'drop' && tr0.spin !== undefined ? tr0.spin : introDrop ? 0 : -1;
    const hanging = spin >= 0 && spin < 1;
    this.spinView += ((hanging ? 1 : 0) - this.spinView) * Math.min(1, (hanging ? 3.5 : 6) * dt);
    const camYaw = input.camYaw + (spin >= 0 ? smooth01(spin) * Math.PI * 2 : 0);
    const sy = Math.sin(camYaw);
    const cy = Math.cos(camYaw);
    // Pull the camera in (smoothly) rather than let a tree or a house come between it and you.
    const want = this.clearDistance(sim, sy * Math.cos(input.camPitch), cy * Math.cos(input.camPitch), input.camDistance + 3 * this.wing.fast);
    this.camDistance ||= want;
    this.camDistance += (want - this.camDistance) * Math.min(1, (want < this.camDistance ? 14 : 4) * Math.max(dt, 0.016));
    // Falling in from the sky, the camera hangs back and above, looking down on where you'll land.
    this.dropView += ((p.travel?.kind === 'drop' ? 1 : 0) - this.dropView) * Math.min(1, 2.5 * dt);
    // Drawn up into a portal after falling, it stands back and looks up the beam after you.
    // First on you as you come apart, then following the sparks up to the portal.
    const goingUp = tr0?.kind === 'up' || (tr0?.kind === 'away' && !!tr0.back);
    const gone = tr0?.kind === 'up' ? smooth01((tr0.t - 0.6) / 1.0) : goingUp ? 1 : 0;
    this.upView += ((goingUp ? 1 : 0) - this.upView) * Math.min(1, 3 * dt);
    this.upLook += (gone - this.upLook) * Math.min(1, 4 * dt);
    const up = this.upView;
    const sv = this.spinView;
    // (Not a flat circle: on the way round it sinks below you and looks up, then climbs to look down as you dive.)
    const spinPitch = spin >= 0 ? -0.8 + 1.4 * smooth01((spin - 0.45) / 0.55) : 0.1;
    const pitch = (input.camPitch + (0.95 - input.camPitch) * this.dropView + (0.2 - input.camPitch) * up) * (1 - sv) + spinPitch * sv;
    const d = (this.camDistance + (13 - this.camDistance) * this.dropView) * (1 - sv) + 6.5 * sv;
    // (Following somebody, it stands further out to the side, so you're not in the way of them.)
    const side = (hushed(sim.battle?.stalk) || sim.battle?.night?.kind === 'records' ? Math.min(2.5, d * 0.27) : Math.min(1.4, d * 0.14)) * (1 - this.dropView) * (1 - up);
    const cx = f.x + sy * Math.cos(pitch) * d + cy * side;
    const cz = f.z + cy * Math.cos(pitch) * d - sy * side;
    // (Brought right in, it comes down to his middle: looking over his head from there, he was off the bottom of the picture from the waist down.)
    const eye = 1.7 - 0.55 * smooth01((4.3 - d) / 1.9) * (1 - up) * (1 - sv);
    const camY = Math.max(f.y + eye + Math.sin(pitch) * d, sim.arena.heightAt(cx, cz) + 0.8 + 0.5 * floodAt(sim.flood, sim.arena, cx, cz));
    cam.position.set(cx, camY, cz);
    this.behind.copy(cam.position);
    const ahead = 6 * (1 - up) * (1 - sv);
    cam.lookAt(f.x + cy * side - sy * ahead, f.y + eye + (1 + 5 * this.upLook) * up - 0.5 * sv, f.z - sy * side - cy * ahead);
    // During a special move the script places the camera (and it glides back after).
    if (sim.council) {
      // (They're talking, up in the tower: whoever it is has the picture, closing in on them slowly.)
      if (sim.council.n !== this.saidN) [this.saidN, this.saidFor] = [sim.council.n, 0];
      if (sim.council.order === 'knock') for (const t of [0.15, 0.37, 0.59]) if (this.saidFor < t && this.saidFor + dt >= t) this.sound('tap', p.x, p.z, 40, 1);
      this.saidFor += dt;
      const [x, y, z, lx, ly, lz] = COUNCIL_VIEW[sim.council.view];
      const k = 0.09 * (1 - Math.exp(-this.saidFor * 0.35));
      cam.position.set(x + (lx - x) * k, y + (ly - y) * k, z + (lz - z) * k);
      cam.lookAt(lx, ly, lz);
    } else this.saidN = -1;
    if (sim.aloft) {
      // (Over the roofs, slowly round, the castle behind them to begin with.)
      const a = 0.5 + this.clock * 0.045;
      cam.position.set(Math.sin(a) * 40, 28 + 2 * Math.sin(this.clock * 0.13), Math.cos(a) * 40);
      cam.lookAt(-Math.sin(a) * 16, 6, -Math.cos(a) * 16);
    }
    // (On your bed: from the foot of it, looking down on you, and swaying a little.)
    this.abed += ((p.bed && p.bed.up === null ? 1 : 0) - this.abed) * (1 - Math.exp(-(p.bed ? 2.6 : 4) * dt));
    if (this.abed > 0.002) {
      const k = this.abed;
      const [sx, sz] = [0.25 * Math.sin(this.clock * 0.21), 0.2 * Math.sin(this.clock * 0.16)];
      const look = cam.getWorldDirection(this.tmp).multiplyScalar(5).add(cam.position);
      look.set(look.x + (BED.lie.x + 0.35 - look.x) * k, look.y + (0.95 - look.y) * k, look.z + (-0.75 - look.z) * k);
      cam.position.set(cam.position.x + (-2.2 + sx - cam.position.x) * k, cam.position.y + (3 - cam.position.y) * k, cam.position.z + (1.7 + sz - cam.position.z) * k);
      cam.lookAt(look);
    }
    // (Gone up to one of the pets: the two of you, from the side there's more room on, and the pet well up out of the way of
    // what's written under it.)
    const dear = sim.den && !sim.council ? closeTo(sim) : null;
    if (dear) {
      const [ox, oz] = [dear.x - p.x, dear.z - p.z];
      const o = Math.hypot(ox, oz) || 1;
      const size = petSize(dear);
      const r = Math.hypot(dear.x, dear.z) || 1;
      this.dearSide ||= (oz / o) * -dear.x + (-ox / o) * -dear.z >= 0 ? 1 : -1;
      const [vx, vz] = [(oz / o) * this.dearSide * 0.85 - (ox / o) * 0.35 - (dear.x / r) * 0.3, (-ox / o) * this.dearSide * 0.85 - (oz / o) * 0.35 - (dear.z / r) * 0.3];
      const v = Math.hypot(vx, vz) || 1;
      const far = 2.5 + size * 1.35;
      const mid = dear.y + dear.high + size * 0.45;
      const ease = this.dear < 0.02 ? 1 : 1 - Math.exp(-3 * dt);
      this.dearAt.lerp(this.tmp.set(dear.x + (vx / v) * far, mid + 0.75, dear.z + (vz / v) * far), ease);
      this.dearOf.lerp(this.tmp.set(dear.x - ox * 0.2, mid - 0.28 - size * 0.12, dear.z - oz * 0.2), ease);
    } else if (this.dear < 0.05) this.dearSide = 0;
    this.dear += ((dear ? 1 : 0) - this.dear) * (1 - Math.exp(-(dear ? 4 : 5) * dt));
    if (this.dear > 0.002) {
      const look = cam.getWorldDirection(this.tmp).multiplyScalar(5).add(cam.position).lerp(this.dearOf, this.dear);
      cam.position.lerp(this.dearAt, this.dear);
      cam.lookAt(look);
    }
    // (With your line out: from over your shoulder, and high enough up to see the float past you. Turn it yourself, and it's
    // the ordinary view again, for a while.)
    const line = sim.council ? null : sim.fish;
    if (line) {
      const [dx, dz] = [Math.sin(line.yaw), Math.cos(line.yaw)];
      this.lineAt.set(p.x - dx * 4 - dz * 2.3, p.y + 3.7, p.z - dz * 4 + dx * 2.3);
      this.lineOf.set(p.x + dx * 4 - dz * 0.75, p.y + 0.15, p.z + dz * 4 + dx * 0.75);
    }
    this.lined += ((line && input.lookAge > 4 ? 1 : 0) - this.lined) * (1 - Math.exp(-(line ? 3 : 5) * dt));
    if (this.lined > 0.002) {
      const look = cam.getWorldDirection(this.tmp).multiplyScalar(8).add(cam.position).lerp(this.lineOf, this.lined);
      cam.position.lerp(this.lineAt, this.lined);
      cam.lookAt(look);
    }
    // (Selwyn, on one knee to the King: from the side, with the two of them in it, and whichever side you aren't.)
    const court = sim.battle?.king;
    const homage = !!court?.arbiter?.rook?.kneel && !!court.who;
    this.homage += ((homage ? 1 : 0) - this.homage) * (1 - Math.exp(-(homage ? 3.2 : 4.5) * dt));
    if (homage) {
      const { arbiter: s, who: u } = court;
      const [mx, mz] = [(s!.x + u!.x) / 2, (s!.z + u!.z) / 2];
      const far = Math.hypot(u!.x - s!.x, u!.z - s!.z) || 1;
      const [ox, oz] = [(u!.z - s!.z) / far, -(u!.x - s!.x) / far];
      const near = (p.x - mx) * ox + (p.z - mz) * oz > 0 ? -1 : 1;
      const out = 3.6 + far * 0.42;
      this.shotAt.set(mx + ox * near * out, sim.arena.heightAt(mx, mz) + 1.5, mz + oz * near * out);
      this.shotOf.set(mx, sim.arena.heightAt(mx, mz) + 1.5, mz);
    }
    if (this.homage > 0.002) {
      const k = this.homage;
      const look = cam.getWorldDirection(this.tmp).multiplyScalar(6).add(cam.position).lerp(this.shotOf, k);
      cam.position.lerp(this.shotAt, k);
      cam.lookAt(look);
    }
    // (All you have against all they have: close on you as you draw it in, and then low down beside you, with the whole
    // length of it in the picture.)
    const push = sim.battle?.sunder?.clash ?? court?.clash;
    if (push && !sim.cut) {
      const { you, them } = push;
      const far = Math.hypot(them.x - you.x, them.z - you.z) || 1;
      const [fx, fz] = [(them.x - you.x) / far, (them.z - you.z) / far];
      const s = push.side ?? 1;
      const k = smooth01((push.t - 0.26) / 0.44);
      const [on, out] = [3 + (-2 - 3) * k, (2.3 + (3.7 - 2.3) * k) * s];
      const y0 = sim.arena.heightAt(you.x, you.z);
      this.shotAt.set(p.x + fx * on - fz * out, y0 + 1.25 + 0.55 * k, p.z + fz * on + fx * out);
      this.shotOf.set(p.x + fx * 3.6 * k, y0 + 0.95 - 0.05 * k, p.z + fz * 3.6 * k);
      // (Out of the ground, whatever's become of it: a blast can have left you down in a hole with the edge of it round you.)
      this.shotAt.y = Math.max(this.shotAt.y, sim.arena.heightAt(this.shotAt.x, this.shotAt.z) + 0.9);
      this.pushView = 1;
    } else this.pushView *= Math.exp(-4 * dt);
    if (this.pushView > 0.002) {
      const k = this.pushView;
      const look = cam.getWorldDirection(this.tmp).multiplyScalar(6).add(cam.position).lerp(this.shotOf, k);
      cam.position.lerp(this.shotAt, k);
      cam.lookAt(look);
    }
    let fov = this.stage.aim(sim, cam, dt);
    // (The opening shot of the first drop takes the camera over, lens and all.)
    this.introDt = dt;
    const shot = this.introShot(sim, cam, fov);
    this.rush += ((p.dash && !cut ? 1 : 0) - this.rush) * (1 - Math.exp(-(p.dash ? 16 : 6) * dt));
    if (this.rush > 0.01 && !cut && this.introWeight === 0) {
      cam.fov = fov + 7 * this.rush;
      cam.updateProjectionMatrix();
    }
    // On the wing: the lens opens with speed, and the horizon leans a little into the turn.
    if (this.wing.fast > 0.01 && !cut && this.introWeight === 0) {
      cam.fov = fov + 7 * this.rush + 9 * this.wing.fast ** 2;
      cam.updateProjectionMatrix();
      cam.rotateZ(-0.13 * this.wing.roll * this.wing.fast);
    }
    if (shot !== fov || this.introWeight > 0) {
      fov = cam.fov = shot;
      cam.updateProjectionMatrix();
    }
    // (Wherever a script or the opening shot has put it, it stays above the ground: the land isn't flat.)
    if (sim.battle) cam.position.y = Math.max(cam.position.y, sim.arena.heightAt(cam.position.x, cam.position.z) + 0.45);
    if (Math.abs(fov - this.fov) > 0.05) {
      this.fov = fov;
      this.particles.setScale(this.size[1], fov);
    }
    // (Whoever's in front of you opens up, for as long as this is the camera you play by: in anybody else's picture they're meant to be there.)
    const yours = !cut && !sim.cut && this.introWeight === 0 && !p.travel && p.down === 0 && this.hero.root.visible && cam.position.distanceToSquared(this.behind) < 0.3;
    this.gap += ((yours ? 1 - Math.max(this.dropView, this.upView, this.spinView) : 0) - this.gap) * (1 - Math.exp(-(yours ? 6 : 30) * dt));
    if (this.shake > 0.002) {
      const k = this.shake * (1 - 0.8 * (sim.cut?.still ? 1 : held));
      cam.position.x += (Math.random() * 2 - 1) * k;
      cam.position.y += (Math.random() * 2 - 1) * k;
      cam.position.z += (Math.random() * 2 - 1) * k;
      this.shake *= Math.exp(-dt * 7);
    } else this.shake = 0;

    // --- You.
    this.drawHero(sim, dt);
    if (dt > 0) this.hear(sim);

    // --- Soldiers and monsters: the nearest as whole figures, the rest of those in sight as shapes in the mist.
    if (--this.fullAge <= 0 || !!cut !== this.fullCut) this.chooseFull(sim, cut?.victims);
    this.fullCut = !!cut;
    this.built = 0;
    const seen = new Set<number>();
    const crowd = this.crowd;
    // (Animated at the pace the fight is going at, and no other: the opening shot's fight is at full speed, and only the
    // hang in the air slows it.)
    const pace = fightPace(sim);
    crowd.begin();
    this.turn++;
    this.bars.n = this.bars.fills[0] = this.bars.fills[1] = 0;
    this.nines = sim.battle?.king ? namesLeft(sim.battle.king) : undefined;
    this.drawPets(sim, cut ? dt * cut.scale : dt * pace, !!cut && (cut.alone || !!p.travel));
    for (const u of sim.units) {
      if (u.pet) continue;
      seen.add(u.uid);
      const dead = u.state === 'dead';
      let v = this.units.get(u.uid);
      if (v && (!this.full.has(u.uid) || (dead && v.deadFor > 3.4))) {
        this.fallBack(u, v);
        this.shelve(u.uid, v, u);
        v = undefined;
      }
      if (!v && !dead && this.full.has(u.uid) && (this.built < BUILD_PER_FRAME || this.units.size < 8 || this.introWeight > 0 || this.spare.get(`${u.def.kind}:${sideOf(u)}`)?.length)) v = this.viewOf(u);
      if (v) {
        // In a cutaway the world all but stops; those caught in it move as it says.
        const caught = cut?.foe?.by === u ? this.foeCaster(cut) : cut?.friend?.u === u ? cut.friend : cut?.victims.find((c) => c.u === u);
        this.drawUnit(sim, u, v, p, cut && !caught ? dt * cut.scale : dt * pace, caught, !!cut);
        if (caught?.look && !dead) {
          const head = v.body.root.getObjectByName('head');
          if (head) angled(head).y += caught.look;
        }
        if (!dead && v.body.root.visible) crowd.blob(u.x, u.y - u.air - (u.leap ?? 0), u.z, 1.25 * u.def.scale * Math.max(0.4, 1 - (u.air + (u.leap ?? 0)) * 0.15), sim.arena.slopeAt?.(u.x, u.z, this.slope));
        continue;
      }
      if ((this.full.has(u.uid) && (u.look || u.rook)) || u.kept || u.sacked) continue; // (or they'd be anybody at all, till they're ready)
      const far = Math.min(Math.hypot(u.x - p.x, u.z - p.z), Math.hypot(u.x - cam.position.x, u.z - cam.position.z));
      if (far > SEEN_RANGE) continue;
      // --- What he's in the middle of. (Kept up with whether he's to be seen or not: he may be, the next moment.)
      let r = this.ranks.get(u);
      if (dead && (!r || this.turn - r.seen > 1 || r.dead >= GONE)) continue;
      if (!r) this.ranks.set(u, (r = ranker(u)));
      const fresh = this.turn - r.seen > 1;
      r.seen = this.turn;
      const step = cut ? dt * cut.scale : dt * pace;
      goOn(r, u, step, (u.every ?? 1) > 1 && !dead ? ((sim.tick ?? 0) - (u.stepped ?? 0)) * step : 0, fresh);
      const s = u.def.scale;
      const drill = crowd.drill(u.def.kind, sideOf(u));
      if (drill) {
        const foe = u.target;
        const engaged = !u.def.ranged && foe && (foe === 'player' ? far < 9 : (foe.x - u.x) * (foe.x - u.x) + (foe.z - u.z) * (foe.z - u.z) < 64);
        keepUp(r, u, drill, step, s, engaged ? ON_GUARD[u.def.kind] : undefined, (turn) => throws(u, turn), fresh);
      }
      // (In the opening shot, nobody right up against the lens or across the view of the two of them.)
      if (this.introWeight > 0.15 && (Math.hypot(u.x - cam.position.x, u.z - cam.position.z) < 2.2 || (this.introSky < 0.5 && this.inShot(cam.position, this.introPair, this.tmp.set(u.x, u.y, u.z))))) continue;
      if (cut && ((cut.alone && !cut.rest?.has(u)) || Math.hypot(u.x - cam.position.x, u.z - cam.position.z) < (p.travel?.kind === 'come' ? 5.5 : 3) || this.inShot(cam.position, this.cutLook.set(cut.shot.x, cut.shot.y, cut.shot.z), this.tmp.set(u.x, u.y, u.z)))) continue;
      if (this.ahead(r.x, u.y + 1, r.z) < -4) continue; // (nothing of him, nor his shadow, to be seen)
      if (!dead) crowd.blob(r.x, r.y - u.air, r.z, 1.25 * s * Math.max(0.4, 1 - u.air * 0.15), sim.arena.slopeAt?.(r.x, r.z, this.slope));
      else if (r.dead >= GONE) continue;
      const y = r.y - (u.sunk ?? 0) - r.under;
      if (!crowd.stamp(this.mid.has(u.uid), u.def.kind, sideOf(u), r.row, r.x, y, r.z, r.yaw, s, coatOf(u), u.flash / 0.14, u.uid) && !dead) crowd.pawn(coatOf(u), r.x, y, r.z, r.yaw, 0, s);
    }
    crowd.end();
    for (const [uid, v] of this.units) if (!seen.has(uid)) this.shelve(uid, v);
    const pairFoe = sim.witness !== null ? sim.units.find((o) => o.uid === sim.witness)?.target : undefined;
    const foeUid = pairFoe && pairFoe !== 'player' ? pairFoe.uid : -1;
    // (No health bars in the opening shot: through the long lens they'd fill the sky.)
    if (this.introWeight > 0.15) this.bars.n = this.bars.fills[0] = this.bars.fills[1] = 0;
    this.bars.back.count = this.bars.n;
    this.bars.back.instanceMatrix.needsUpdate = true;
    this.bars.fill.forEach((m, i) => {
      m.count = this.bars.fills[i];
      m.instanceMatrix.needsUpdate = true;
    });
    if (this.introWeight > 0.15)
      for (const [uid, v] of this.units) {
        // Nor anyone right up against the lens, or standing between it and the two of them (in the thick of it, the
        // backs of your own side would be all you saw).
        const r = v.body.root.position;
        if (uid === sim.witness || uid === foeUid) continue;
        if (Math.hypot(r.x - cam.position.x, r.z - cam.position.z) < 1.8 || (this.introSky < 0.5 && this.inShot(cam.position, this.introPair, r))) v.body.root.visible = false;
      }
    // (Nor in the last push of a fight: only the ones in it are kept in, with nobody's back between you and the lens.)
    if (this.pushView > 0.3 && !cut)
      for (const v of this.units.values()) {
        const r = v.body.root.position;
        const at = sim.player;
        if (v.poured) continue;
        if (Math.hypot(r.x - cam.position.x, r.z - cam.position.z) < 4 || Math.hypot(r.x - at.x, r.z - at.z) < 2.4 || this.inShot(cam.position, this.hero.root.position, r)) v.body.root.visible = false;
      }
    // (Arriving, the lens is down in the field looking up at you: whoever's by it would fill the side of the picture.)
    const close = sim.player.travel?.kind === 'come' ? 5.5 : 0;
    if (cut)
      for (const [uid, v] of this.units) {
        // Likewise in a special move: nobody but those caught in it right up against the lens or between it and what
        // it's on (in a crowd the close shots would be all shoulders).
        const r = v.body.root.position;
        // (Whose it is, when it's not yours: they're seen when it says they are.)
        if (uid === cut.foe?.by.uid) {
          if (cut.hidden) v.body.root.visible = false;
          continue;
        }
        if (uid === cut.friend?.u.uid) {
          if (cut.friend.hidden) v.body.root.visible = false;
          continue;
        }
        if (cut.star < 0 ? cut.victims.some((c) => c.u.uid === uid) : uid === cut.star) {
          // Those caught are kept in, but not one pressed to the lens or well in front of the mark, blocking it.
          if (cut.aside) {
            v.body.root.visible = false;
            continue;
          }
          if (cut.shown || cut.star >= 0 || cut.victims[0]?.u.uid === uid) continue;
          const eye = cam.position;
          const sh = cut.shot;
          const dx = sh.x - eye.x;
          const dz = sh.z - eye.z;
          const len = Math.hypot(dx, dz) || 1;
          const along = ((r.x - eye.x) * dx + (r.z - eye.z) * dz) / len;
          const side = Math.abs((r.x - eye.x) * dz - (r.z - eye.z) * dx) / len;
          // (A big one fills the lens from much further off: measured by its size.)
          const sz = Math.max(1, v.body.root.scale.y);
          if (Math.hypot(r.x - eye.x, r.y + sz - eye.y, r.z - eye.z) < 2.6 * sz || (along > 0 && along < len - 1.2 * sz && side < 1.3 * sz)) v.body.root.visible = false;
          continue;
        }
        if ((cut.alone && !inIt(cut, uid)) || Math.hypot(r.x - cam.position.x, r.z - cam.position.z) < Math.max(close, cut.star < 0 ? 2.2 : 3) || this.inShot(cam.position, this.cutLook.set(cut.shot.x, cut.shot.y, cut.shot.z), r)) v.body.root.visible = false;
      }
    // (The same goes for whoever's only standing about: Venn and the exam's onlookers, a keeper, townsfolk by the yard.)
    for (const { body } of [...this.keepers, ...this.folk]) {
      const { root } = body;
      const r = root.position;
      const blocks = !!cut && (Math.hypot(r.x - cam.position.x, r.z - cam.position.z) < 5 || this.inShot(cam.position, this.cutLook.set(cut.shot.x, cut.shot.y, cut.shot.z), r));
      if (blocks && root.visible) {
        root.visible = false;
        this.cleared.add(root);
      } else if (!blocks && this.cleared.delete(root)) root.visible = true;
    }
    if (this.introWeight > 0.15 && sim.witness !== null) {
      const v = this.units.get(sim.witness);
      if (v) {
        // ...and he tips his head back to stare up at the sky.
        const head = v.body.root.getObjectByName('head');
        if (head && this.introUp > 0) angled(head).x -= 0.75 * this.introUp;
        // (His foe stares up too.)
        const w = sim.units.find((o) => o.uid === sim.witness);
        const foe = w && w.target && w.target !== 'player' ? this.units.get(w.target.uid) : undefined;
        const fhead = foe?.body.root.getObjectByName('head');
        if (fhead && this.introUp > 0) angled(fhead).x -= 0.6 * this.introUp;
      }
    }

    // --- The ring under whatever you're aiming at; or, when you've locked on, the lock marker.
    const locked = !!aim && aim.uid === sim.lock && !cut;
    this.aimRing.visible = !!aim && !locked && !cut;
    this.lockMarks.visible = locked;
    this.lockGem.visible = locked && !this.marked.some((m) => m.u === aim);
    if (aim && locked) {
      const s = aim.def.scale * (0.7 + Math.sin(this.clock * 6) * 0.08);
      this.lockMarks.position.set(aim.x, aim.y + aim.def.scale * 1.05, aim.z);
      this.lockMarks.scale.setScalar(s);
      this.lockMarks.rotation.y = this.clock * 1.6;
      this.lockGem.position.set(aim.x, aim.y + tallness(aim) + 0.85 + Math.sin(this.clock * 4) * 0.1, aim.z);
      this.lockGem.rotation.y = this.clock * 3;
    } else if (aim) {
      const s = aim.def.scale * (0.8 + Math.sin(this.clock * 8) * 0.06);
      this.aimRing.position.set(aim.x, aim.y + 0.12, aim.z);
      this.aimRing.scale.set(s, 1, s);
    }

    // --- Missiles, and their trails.
    let shown = 0;
    this.shots.forEach((mesh, i) => {
      const s = sim.projectiles[i];
      const halo = this.halos[i];
      mesh.visible = !!s;
      halo.visible = !!s && s.element !== 'arrow';
      if (!s) return;
      // (With the rest of the field out of the picture, so's whatever they'd loosed: it'd hang there, stopped, like a plank.)
      if (sim.cut?.alone && !s.spell) {
        mesh.visible = halo.visible = false;
        return;
      }
      const look = s.spell ? SHOT_LOOK[s.spell] ?? SHOT_LOOK[`staff.${s.element}`] : undefined;
      if (look && s.spell) {
        // A spell's missile: a falling star, a spear of ice, a ball of power (not the plain shot).
        mesh.visible = halo.visible = false;
        let pr = this.shotProps[shown];
        if (!pr) this.shotProps.push((pr = { on: false, kind: 'orb', x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, r: 1, h: 1, a: 1, color: '#ffffff', nx: 0, ny: 1, nz: 0, k: 0, m: 0 }));
        shown++;
        const lk = (s.spell === 'staff' ? SHOT_LOOK[`staff.${s.element}`] : undefined) ?? look; // (earth, wind... have no look of their own)
        pr.on = true;
        pr.kind = lk.kind;
        pr.x = s.x;
        pr.y = s.y;
        pr.z = s.z;
        pr.tx = s.x + s.vx;
        pr.ty = s.y + s.vy;
        pr.tz = s.z + s.vz;
        pr.r = lk.r * (lk.pulse ? 1 + Math.sin(this.clock * 9 + s.id) * lk.pulse : 1);
        pr.h = lk.h ?? lk.r;
        pr.a = 1;
        pr.m = lk.color ? 0.75 : lk.kind === 'slash' ? 0.4 : 0; // (tipped up, to be seen from behind)
        pr.color = lk.color ?? SHOT_COLOR[s.element] ?? '#ffffff';
        if (dt > 0 && !lk.color) this.trail(s, dt);
        return;
      }
      if (halo.visible) {
        // A soft glow around the missile.
        halo.material = this.haloMat(s.element);
        halo.position.set(s.x, s.y, s.z);
        halo.scale.setScalar(s.size * (s.size > 1 ? 1.35 : 2.4) * (1 + Math.sin(this.clock * 24 + s.id) * 0.08));
      }
      mesh.position.set(s.x, s.y, s.z);
      mesh.rotation.set(0, 0, 0);
      if (s.page) {
        // A page, fluttering end over end.
        mesh.material = this.paperMat;
        mesh.geometry = PAGE_GEOMETRY;
        mesh.scale.setScalar(0.85);
        const t = this.clock;
        mesh.rotation.set(Math.sin(t * 9 + s.id) * 0.9, Math.atan2(s.vx, s.vz) + Math.sin(t * 6 + s.id * 2) * 0.6, t * 7 + s.id);
        halo.scale.setScalar(1);
      } else if (s.wreck) {
        // A stone from a catapult (or a cannon's ball), turning over as it comes.
        mesh.material = this.stoneMat;
        mesh.geometry = this.fx.rock;
        mesh.scale.setScalar(s.size);
        mesh.rotation.set(this.clock * 5 + s.id, this.clock * 3, 0);
      } else if (s.element === 'arrow') {
        mesh.material = this.shotMat(s.element);
        mesh.geometry = this.fx.arrow;
        mesh.scale.setScalar(s.size);
        mesh.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz);
      } else if (s.size > 1) {
        // A meteor: a glowing rock, tumbling.
        mesh.material = this.rockMat;
        mesh.geometry = this.fx.rock;
        mesh.scale.setScalar(s.size * (s.over ? 0.5 : 0.85));
        mesh.rotation.set(this.clock * 3, this.clock * 2, 0);
      } else if (s.element === 'frost') {
        mesh.material = this.shotMat('frostCore');
        (mesh.material as THREE.MeshBasicMaterial).color.set('#e6f8ff');
        mesh.geometry = this.fx.shard;
        mesh.scale.setScalar(s.size * 0.9);
        mesh.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz);
        mesh.rotateZ(this.clock * 12);
      } else {
        mesh.material = this.shotMat(s.element === 'storm' || s.element === 'arcane' ? s.element + 'Core' : s.element);
        if (s.element === 'storm' || s.element === 'arcane') (mesh.material as THREE.MeshBasicMaterial).color.set(CORE_COLOR[s.element]);
        mesh.geometry = this.fx.shot;
        mesh.scale.setScalar(s.size * (1 + Math.sin(this.clock * 30 + s.id) * 0.15));
      }
      if (dt > 0) this.trail(s, dt);
    });

    // --- Bursts, rings and lightning.
    for (const e of sim.effects) {
      if (e.id > this.lastEffect) {
        this.lastEffect = e.id;
        if (dt > 0) this.startEffect(e, sim);
      }
    }
    this.bolts.begin();
    this.effects.forEach((slot, i) => {
      const e = sim.effects[i];
      slot.mesh.visible = !!e;
      if (e && !(e.kind === 'blink' && this.ownDashes.has(e.id))) this.drawEffect(slot, e);
      else slot.mesh.visible = false;
    });
    for (let i = shown; i < this.shotProps.length; i++) this.shotProps[i].on = false;
    const cutGlows = this.stage.update(sim, cam, this.bolts, this.particles, dt, this.clock, this.shotProps);
    this.lodge?.update(dt, this.clock, sim.council);
    this.cellar?.update(dt, this.clock, this.particles, sim.council, sim.arena.cellar === 'open');
    this.den?.update(dt, this.clock, sim.den);
    this.hall?.update(dt, this.clock, this.particles, this.bolts);
    // (Lightning going through whoever it has hold of.)
    let live = 0;
    for (const u of sim.units) {
      if (!u.shocked || u.state === 'dead' || live > 40) continue;
      const d = Math.hypot(u.x - cam.position.x, u.z - cam.position.z);
      if (d < 45) sheathe(this.bolts, this.clock, u.uid, u.x, u.y, u.z, u.def.scale, live++ < 14 && d < 28);
    }
    if (this.pages) {
      // (Held by the bottom edge, and tipped back to be read, as an order is: see chamber.ts.)
      const her = this.keepers.find((k) => k.station === 'arbiter')!.body.root;
      const hand = her.getObjectByName('handl');
      this.pages.visible = sim.council?.order === 'hand' && !!hand;
      if (this.pages.visible) {
        hand!.getWorldPosition(this.pages.position);
        this.pages.rotation.set(-0.55, her.rotation.y, 0, 'YXZ');
        this.pages.position.add(this.tmp.set(0, 0.15, 0.02).applyEuler(this.pages.rotation));
      }
    }
    if (this.chamber) {
      const her = this.keepers.find((k) => k.station === 'arbiter')?.body;
      this.chamber.update(this.clock, sim.council, her?.root.getObjectByName('handl'), her?.root.rotation.y);
    }
    this.bolts.end();
    // (In a special move, whatever stands between the camera and what it's looking at steps aside.)
    this.life?.update(dt, this.clock, sim, cam.position, this.size[1] / (2 * Math.tan((cam.fov * Math.PI) / 360)), this.stage.darkness().k);
    const dug = sim.arena.dug;
    if (dug?.length) {
      this.flood.dug();
      for (const d of dug) {
        if (d.tiers) this.layTiers(sim.arena, d);
        if (!d.flat) this.redig(sim.arena, d);
        else if (d.way !== undefined) this.rubble?.sweep(d.x, d.z, d.r, d.way, d.clear);
        if (d.clear) this.scenery?.clear(d.x, d.z, d.clear);
      }
      dug.length = 0;
    }
    // (Whatever's come down since: its shade goes from the ground, and from the grass. Looked over a few times a second: a blast that
    // fells a whole street has it all shaded again at once, and sent to the graphics chip once.)
    const bare = this.frameNo % 8 === 0 && this.contact?.update(sim.arena.obstacles);
    if (bare) this.grass?.dig((bare.x0 + bare.x1) / 2, (bare.z0 + bare.z1) / 2, (bare.x1 - bare.x0 + bare.z1 - bare.z0) / 4);
    this.rings.update(dt, cut?.id === 'mindthestep' ? cut.t : null, sim.arena.kind === 'hub');
    this.rubble?.update(dt, this.clock, cut ? { x: cut.shot.x, z: cut.shot.z } : p, (a) => (this.shake = Math.max(this.shake, a)), this.camera.position, !!cut);
    this.scenery?.update(dt, cam.position.x, cam.position.z, p, 1 - this.quality * 0.1);
    this.grass?.update(this.clock, cam.position, p, this.frameNo < 3, !!cut);
    const pit = this.grass && sim.acts?.find((a) => a.id === 'quicksand');
    this.grass?.bare(pit ? pit.c.ax : 0, pit ? pit.c.az : 0, pit ? pitOut(pit.c.t, pit.c.rad || 9) : 0);
    if (this.grass) this.grass.mesh.visible = this.quality < 3;
    BREEZE.value = this.clock;
    if (this.falling) {
      this.falling.mesh.visible = this.quality < 3 && !cut;
      this.falling.update(cam.position);
    }
    // (None once the light's gone out of the sky.)
    this.beams?.set(this.quality < 3 && !cut ? 1 - Math.min(1, this.light.dark * 1.6) : 0);
    this.drawGates(sim, dt);
    this.particles.update(dt);

    // --- Light from magic: missiles in flight, and the glow of your staff (brighter as you cast).
    const glows = this.glows;
    glows.length = 0;
    for (const m of sim.projectiles) {
      if (m.element === 'arrow' || m.element === 'spit') continue;
      const big = m.radius > 0;
      glows.push({ x: m.x, y: m.y, z: m.z, color: SHOT_COLOR[m.element], power: big ? 28 + m.size * 20 : 9, reach: big ? 11 : 6 });
    }
    const hs = this.heroState;
    if (p.down === 0 && this.hero.root.visible) {
      if (this.out < 0.5) void 0; // (put away)
      else if (this.book) glows.push({ x: this.bookPos.x, y: this.bookPos.y, z: this.bookPos.z, color: this.bookGlow, power: 3 + hs.castGlow * 10, reach: 5 });
      else if (this.weapon === 'sword') {
        // (Out where the blade is: nearer, it was his own face it lit, and bleached it to a blank.)
        if (hs.blade > 0.05) glows.push({ x: p.x + Math.sin(p.yaw) * 1.4, y: p.y + 1.2, z: p.z + Math.cos(p.yaw) * 1.4, color: this.bladeColor, power: (5 + hs.swing * 8) * hs.blade, reach: 6 });
      } else if (!yourCut(sim)?.bare && !p.bed) glows.push({ x: p.x, y: p.y + 2.1, z: p.z, color: this.tipColor, power: 2.5 + hs.castGlow * 9, reach: 5 });
    }
    if (this.beamGlow > 0.02) glows.push({ x: p.x, y: p.y + 2, z: p.z, color: '#c9a8ff', power: 30 * this.beamGlow, reach: 10 });
    const g = sim.gate;
    if (g && g.power > 0.02) glows.push({ x: g.x, y: g.y, z: g.z, color: '#a46bff', power: g.sky ? 40 * this.gateOpen : 4 + 36 * g.power, reach: g.sky ? 30 : 9 });
    // The opening shot: a violet light falls on the two fighters from above a moment before the sky opens (what stops
    // them mid-fight).
    const trI = p.travel;
    if (trI?.kind === 'drop' && trI.intro !== undefined && trI.intro < INTRO_TIME && trI.intro > LOOK_UP - 0.15 && sim.witness !== null)
      glows.push({ x: this.introPair.x, y: sim.arena.heightAt(this.introPair.x, this.introPair.z) + 5, z: this.introPair.z, color: '#b48cff', power: 26 * smooth01((trI.intro - (LOOK_UP - 0.15)) / 0.3), reach: 13 });
    // Speaker Rime's lantern: a warm light that can be followed from a long way back.
    const { who: lit, lamp } = sim.battle?.stalk ?? {};
    if (lit) {
      // (Put down in the snow, once she's better things to do with her hands.)
      const at = lamp ? { x: lamp.x, y: sim.arena.heightAt(lamp.x, lamp.z) + 0.45, z: lamp.z } : { x: lit.x + Math.sin(lit.yaw) * 0.7 + Math.cos(lit.yaw) * 0.5, y: lit.y + 1.5, z: lit.z + Math.cos(lit.yaw) * 0.7 - Math.sin(lit.yaw) * 0.5 };
      glows.push({ ...at, color: '#ffb858', power: 55, reach: 16 });
      if (dt > 0 && this.clock > this.lanternAt) {
        this.lanternAt = this.clock + 0.05;
        this.particles.emit({ ...at, spread: 0, life: 0.16, size: 2.7, grow: 0, color: '#ffc46a', fadeTo: '#ff9a3a', alpha: 0.32, drag: 1 });
        this.particles.emit({ ...at, spread: 0, life: 0.16, size: 0.7, grow: 0, color: '#fff3cc', fadeTo: '#ffd98a', alpha: 0.9, drag: 1 });
      }
    }
    // The nights between have a few things of their own (see nightview.ts).
    const { night: errand } = sim.battle ?? {};
    if (errand) (this.night ??= new NightView(this.scene, sim, errand)).update(sim, errand, dt, this.clock, glows, (e) => this.particles.emit(e));
    const hollin = sim.battle?.cause;
    if (hollin?.chase) (this.spearlight ??= new SpearLight(this.scene)).update(sim, hollin.chase, sim.battle!.rival!.rook, dt, this.clock, glows);
    const post = sim.battle?.feather;
    if (post) (this.feather ??= new FeatherView(this.scene, post, sim.arena.heightAt(post.x, post.z))).update(post, dt, this.clock, glows);
    const shut = sim.battle?.shut;
    if (shut) {
      const [, at] = shut;
      if (!this.irongate) {
        this.irongate = ironGate();
        this.irongate.position.set(at.x, sim.arena.heightAt(at.x, at.z), at.z);
        this.scene.add(this.irongate);
        this.gateUp = 0;
      }
      if (at.broken && this.gateUp < 1) {
        // (Up by jerks, a pull at a time.)
        this.gateUp = Math.min(1, this.gateUp + dt * 0.4 * (0.35 + Math.abs(Math.sin(this.clock * 5))));
        this.irongate.position.y = sim.arena.heightAt(at.x, at.z) + GATE_UP * this.gateUp;
        if (dt > 0) this.particles.emit({ x: at.x + (Math.random() - 0.5) * 7, y: this.irongate.position.y + 0.2, z: at.z, vy: -1, spread: 0.6, life: 0.7, size: 0.5, grow: 1.4, color: '#a89478', alpha: 0.4, drag: 1, glow: false });
      }
    }
    const left = sim.battle?.stump;
    if (left && !this.stump) {
      this.stump = oldStump(left.x, sim.arena.heightAt(left.x, left.z), left.z);
      this.scene.add(this.stump);
    }
    // What's being hunted, till it's found: something going up from where it is, to be seen over the trees.
    const den = sim.battle?.hunt;
    if (sim.battle?.climb) this.readyStep(sim, dt);
    if (den && !den.who && !errand && !sim.battle?.climb) {
      const { x, z } = den.lair;
      const y = sim.arena.heightAt(x, z);
      const color = den.def.sign;
      glows.push({ x, y: y + 2, z, color, power: 40, reach: 18 });
      if (dt > 0 && this.clock > this.lanternAt) {
        this.lanternAt = this.clock + 0.11;
        this.particles.emit({ x, y: y + 0.6, z, vy: 7, spread: 0.7, life: 4.4, size: 4.6, grow: 2.8, color, fadeTo: color, alpha: 0.55, drag: 0.12, glow: false });
        this.particles.emit({ x, y: y + 0.4, z, vy: 8, spread: 0.4, life: 2.6, size: 1.6, grow: 1.6, color, fadeTo: color, alpha: 0.35, drag: 0.1 });
      }
    }
    if (this.hall) glows.push(this.hall.glow);
    if (this.chamber) glows.push(this.chamber.glow);
    if (this.cellar) glows.push(this.cellar.glow);
    if (this.cells) glows.push(this.cells.glow);
    if (this.lodge) glows.push(this.lodge.glow);
    if (this.den) glows.push(this.den.glow);
    glows.push(...cutGlows);
    this.snowfall.update(sim.snow, dt);
    this.weather.update(sim.weather, dt, this.clock, cam.position, this.focus, sim.arena.heightAt, this.particles, !!sim.cut?.alone);
    if (sim.flood && !this.flood.mesh.parent) this.scene.add(this.flood.mesh);
    this.flood.update(sim, dt, this.clock, this.focus, this.particles, this.hooks.sound);
    let night = this.stage.darkness();
    // (Under a cloud, it's that dark at least.)
    const { light: sky } = this.weather;
    if (sky.k > night.k) night = { k: sky.k, tint: sky.tint, drain: night.drain };
    // (Up the King's Stair the day goes, a step at a time: into violet, and then it's midnight, and stays that way.)
    const { climb } = sim.battle ?? {};
    if (climb) {
      const high = Math.min(1, (climb.at - 1 + (climb.stage === 'rise' ? Math.min(1, climb.t / RISE) : 0)) / 9);
      this.light.dim(Math.max(night.k, 0.62 * high ** 0.8), night.k > 0.62 * high ? night.tint : this.dusk.set('#7a3f9e').lerp(MIDNIGHT, high), night.drain, sky.hot);
    } else this.light.dim(night.k, night.tint, night.drain, sky.hot);
    this.backdrop?.update(night.k, !!sim.cut?.alone && sim.cut.dark > 0.5);
    this.light.update(dt, cut ? this.tmp2.set(cut.ax, cut.ay, cut.az) : this.introWeight > 0.5 ? this.introEye : this.focus, cam.position, glows);
    // The haze closes the view in (thinning as the camera goes up); nothing past it is drawn at all.
    // (Looking up from the ground at the portal, the mist parts enough to see it and you come out of it.)
    const seeing = this.light.reach(cam.position.y - sim.arena.heightAt(cam.position.x, cam.position.z), 140 * this.introSky);
    // Coming down from on high, you fall through a hole in a deck of cloud that hides the edges of the field: it gathers
    // as the soldier looks up at the portal, and clears once you're down. (Not for the short drop back in after a
    // fall: that starts below it.)
    const trD = p.travel;
    const deckOn = trD?.kind === 'drop' && (trD.height ?? DROP_HEIGHT) > 40 && (trD.intro === undefined || trD.intro > LOOK_UP);
    this.deckK += ((deckOn ? 1 : 0) - this.deckK) * Math.min(1, (deckOn ? 2.5 : 1.2) * dt);
    if (this.deckK < 0.005) this.deckK = 0;
    this.deck?.update(dt, this.deckK, p.x, p.z, sim.arena.heightAt(p.x, p.z), this.clock);
    // (While it's there the view reaches out to its far edge, so it runs on to the horizon.)
    const far = Math.min(400, Math.max(seeing + 25, this.deckK > 0 ? DECK_REACH + 40 : 0));
    if (Math.abs(cam.far - far) > 1) {
      cam.far = far;
      cam.updateProjectionMatrix();
    }
    this.mist?.update(dt, this.focus, cam.position, cam.quaternion, sim.arena.heightAt, night.k, this.clock);
    this.guide.update(sim, push ? null : way, cam, dt);
    this.plates.update(this.marked, cam, dt, this.busy, !!cut || this.introWeight > 0.15 || !!sim.player.travel, this.sides);

    // --- Coins and motes left on the field.
    // (Nor banners nor coins, while a move has taken them somewhere dark apart from the battle.)
    // (Nor for a creature of the snow's to come up under, or the lens to be put behind.)
    const apart = !!sim.cut?.alone && (sim.cut.dark > 0.5 || !!sim.snow);
    if (this.life) this.life.group.visible = !apart;
    this.pickups.forEach((mesh, i) => {
      const k = sim.pickups[i];
      mesh.visible = !!k && !apart && !(cut && (k.x - cam.position.x) ** 2 + (k.z - cam.position.z) ** 2 < 36) && (k.life > 4 || Math.sin(this.clock * 14) > 0); // blink before vanishing
      if (!k) return;
      mesh.geometry = k.kind === 'gold' ? this.fx.coin : k.kind === 'scroll' || k.kind === 'bag' ? this.fx.scroll : this.fx.mote;
      mesh.material = this.pickupMats[k.kind];
      mesh.position.set(k.x, k.y + (k.kind === 'scroll' || k.kind === 'bag' ? 1.3 : 0.7) + Math.sin(this.clock * 3 + k.id) * 0.15, k.z);
      // (On its way to you: it leaves a streak of itself behind.)
      if (k.drawn !== undefined) {
        const [color, fadeTo] = DRAWN[k.kind];
        for (let n = Math.floor(dt * 55 + Math.random()); n > 0; n--) this.particles.emit({ x: k.x + (Math.random() - 0.5) * 0.25, y: mesh.position.y + (Math.random() - 0.5) * 0.25, z: k.z + (Math.random() - 0.5) * 0.25, vy: 0.4, life: 0.4, size: 0.34, color, fadeTo, gravity: 0 });
      }
      // (A scroll's light can be seen from right across the field.)
      if (k.kind === 'scroll' && k.drawn === undefined) for (let n = Math.floor(dt * 70 + Math.random()); n > 0; n--) this.particles.emit({ x: k.x + (Math.random() - 0.5) * 0.7, y: k.y + 0.2 + Math.random() * Math.random() * 7, z: k.z + (Math.random() - 0.5) * 0.7, vy: 3, life: 0.9, size: 0.5, color: '#fff3c4', fadeTo: '#ff9d2e', gravity: -1 });
      // (And the courier's bag from further yet: it's what you're there for.)
      if (k.kind === 'bag') for (let n = Math.floor(dt * 150 + Math.random()); n > 0; n--) this.particles.emit({ x: k.x + (Math.random() - 0.5) * 1.1, y: k.y + 0.2 + Math.random() * 22, z: k.z + (Math.random() - 0.5) * 1.1, vy: 5, life: 1, size: 0.8, color: '#fff3c4', fadeTo: '#ffb02e', gravity: -1 });
      mesh.rotation.y = this.clock * 3 + k.id;
    });

    // --- Banners take the colour of whoever holds them, and rise as they're taken.
    const pts = sim.battle?.points ?? [];
    this.banners.forEach((b, i) => {
      const pt = pts[i];
      if (!pt) return;
      b.group.visible = !apart;
      const side = pt.progress >= 0 ? this.teamColors[0] : this.teamColors[1];
      b.mat.color.copy(NEUTRAL).lerp(side, Math.abs(pt.progress));
      b.ringMat.color.copy(b.mat.color);
      b.cloth.position.y = 3.2 + 2.6 * Math.abs(pt.progress);
      b.cloth.rotation.y = Math.sin(this.clock * 2 + i) * 0.25;
    });
  }

  /** Your hat and cape off for the night, or on again. */
  private undress(off: boolean) {
    this.hero.root.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh || !WORN.test(o.name)) return;
      if (off) {
        o.userData.worn = o.visible;
        o.visible = false;
      } else if (o.userData.worn !== undefined) o.visible = o.userData.worn;
    });
  }

  private drawHero(sim: Sim, dt: number) {
    const p = sim.player;
    const h = this.hero;
    const hs = this.heroState;
    const tr = p.travel;
    // Travelling by portal: shrinking into Magacia's, gone while away, skydiving (tipped forward) out of the one over the
    // fight, then squashed flat for a moment by the landing.
    // After a fall: lifted off your feet, then drawn thin and up into the beam as you come apart into light.
    const fade = tr?.kind === 'up' ? smooth01((tr.t - 0.35) / 1.0) : 0;
    // In a special move: raised as it says, and gone when moving too fast to see. (A boss's: where it has whoever's caught.)
    const cut = yourCut(sim);
    // (With Slipstream going, out of the way of something.)
    const slip = !cut && !tr && p.down <= 0 && p.slip?.on && !p.wings?.open ? slipped(p.slip.on) : null;
    // (A dash their form has its own way of doing: where that has them, before they're put anywhere.)
    const dashes = this.dashes;
    const at = this.dashing;
    at.dt = dt;
    at.clock = this.clock;
    at.x = p.x;
    at.y = p.y;
    at.z = p.z;
    at.yaw = Number.isNaN(hs.yaw) ? p.yaw : hs.yaw;
    at.dash = cut || tr || p.shade || p.down > 0 || p.wings?.open ? null : p.dash;
    at.root = h.root;
    // (Down in your shadow, or on your way there.)
    const under = tr ? 0 : sunk(p.shade, cut ? 0 : p.rising);
    const held = dashes.update(at, this.particles, this.light);
    const gone = cut || tr ? NOT_TAKEN : dashes.taken;
    const waiting = tr?.kind === 'drop' && tr.intro !== undefined && tr.intro < INTRO_TIME;
    h.root.visible = !(tr && (tr.kind === 'away' || waiting || (tr.kind === 'out' && tr.t >= PULL_TIME) || fade >= 0.99)) && !cut?.hidden && !sim.aloft && !gone.hidden && under < 0.98;
    // (On your bed there's nothing in your hands, and your hat and cape are off.)
    const lying = !!p.bed;
    // All you have against all they have (see pouring.ts): braced behind it for as long as it lasts, and a moment to let go.
    const push = sim.battle?.sunder?.clash ?? sim.battle?.king?.clash;
    const mine = push && push.won === null ? push : null;
    this.pushK = cut || tr || p.down > 0 || (p.flash > 0.05 && !mine) ? 0 : mine ? 1 : Math.max(0, this.pushK - dt / 0.7);
    this.pushing = !!mine;
    this.drawArms(sim, dt, !cut?.bare && !lying && !(mine && emptyHanded(this.weapon, this.staffId)));
    if (lying !== hs.lying) {
      hs.lying = lying;
      this.undress(lying);
    }
    h.root.position.set(p.x, p.y + (tr?.kind === 'up' ? Math.min(1, tr.t / 0.6) * 0.5 + fade * 1.6 : 0) + (cut?.lift ?? 0) + gone.lift - 2.4 * under, p.z);
    h.root.position.y -= this.downhill.update(dt, p.y, sim.arena.heightAt(p.x, p.z), Math.hypot(p.vx, p.vz) * dt, !cut && !tr && !lying && p.down === 0 && p.onGround && p.vy <= 0 && !p.dash && !p.plunge && !p.wings?.open);
    // (Turning takes a moment, not a frame, unless a script or a journey has you.)
    if (cut || tr || Number.isNaN(hs.yaw)) hs.yaw = p.yaw;
    else {
      // (Some dashes have to be faced; it's round to it at once, and back after as ever.)
      const faced = dashes.on && dashes.own && !dashes.back && !dashes.def.glides;
      // (Between one shot and the next he's reckoned to turn and run: seven frames of it, and round again. He was drawn whipping round
      // and back at every shot, his legs a stride behind him all the way. He's drawn facing what he's at till he's done with it.)
      const { aimed } = this;
      if (p.casting > 0) [aimed.yaw, aimed.for] = [p.yaw, AIMS];
      else if (p.dash || !p.onGround || p.wings?.open || p.down > 0 || lying) aimed.for = 0;
      else aimed.for = Math.max(0, aimed.for - dt);
      const to = faced ? dashes.yaw : aimed.for > 0 ? aimed.yaw : p.yaw;
      hs.yaw += Math.atan2(Math.sin(to - hs.yaw), Math.cos(to - hs.yaw)) * (1 - Math.exp(-(faced ? 60 : 20) * dt));
    }
    h.root.rotation.y = hs.yaw + fade * fade * 5 + (cut && !cut.friend ? 0 : (h.ch?.round ?? 0));
    // (Coming down inside the portal on the first drop: as far off as it's deep, and straight down the middle of it as
    // he sees it who's looking up at it from below.)
    const deep = !cut && tr?.kind === 'drop' && tr.intro !== undefined && tr.t < EMERGE ? 1 - tr.t / EMERGE : 0;
    const near = 1 / (1 + 11 * deep);
    if (deep) {
      h.root.position.x += (this.introEye.x - p.x) * (1 - near);
      h.root.position.z += (this.introEye.z - p.z) * (1 - near);
      h.root.rotation.y += deep * deep * 7;
    }
    const shrink = tr?.kind === 'out' ? 1 - 0.92 * tr.amount * tr.amount : near;
    if (tr?.kind === 'land' && hs.travel === 'drop') {
      hs.squash = 1;
      // Stuck: down into a crouch on impact, then up.
      h.ch?.whole('Jump_Land', 0.6);
    }
    hs.squash *= Math.exp(-7 * dt);
    const thin = 1 - 0.9 * fade;
    h.root.scale.set(shrink * thin * (1 + 0.18 * hs.squash), shrink * (1 + 0.6 * fade) * (1 - 0.32 * hs.squash), shrink * thin * (1 + 0.18 * hs.squash));
    this.stepMorph(dt, h.root, h.ch?.spun);
    this.drawBeam(sim, dt, fade);
    const height = p.y - sim.arena.heightAt(p.x, p.z);
    // (Hanging in the slow turn you float upright, arms out; then tip over into the dive.)
    // (Upright again by the time-to-impact, not a height: at full dive speed 5m goes by in a blink, and they'd land
    // still head first and tip up after. On the ground they're square at once.)
    const ttg = tr?.kind === 'drop' && p.vy < -1 ? height / -p.vy : 9;
    const dive = tr?.kind === 'drop' && (tr.t > 0.3 || deep) ? Math.min(1, Math.max(0, (height - 5) / 5)) * Math.min(1, Math.max(0, (ttg - 0.35) / 0.3)) * (1.3 - 1.1 * this.spinView) : 0;
    if (tr?.kind === 'drop') h.root.rotation.x += (dive - h.root.rotation.x) * Math.min(1, 14 * dt);
    else h.root.rotation.x = 0;
    const off = this.turned.set(0, 0, 0); // (how far turning them over has moved where they're drawn from)
    if (cut && (cut.tilt || cut.roll)) {
      // In a special move the script may turn them head over heels: about their middle, not their feet.
      const mid = cut.ph * 0.5;
      h.root.rotation.set(cut.tilt, p.yaw, cut.roll, 'YXZ');
      this.tmp.set(0, mid, 0).applyEuler(h.root.rotation);
      h.root.position.add(off.set(-this.tmp.x, mid - this.tmp.y, -this.tmp.z));
    } else if (slip) {
      h.root.rotation.set(0, hs.yaw + slip.yaw, slip.roll, 'YXZ');
      this.tmp.set(0, 1.1, 0).applyEuler(h.root.rotation);
      h.root.position.add(off.set(-this.tmp.x, 1.1 - this.tmp.y + slip.lift, -this.tmp.z));
    } else if (this.leanInto(p, dt, !!cut)) {
      // On the wing: tipped over the way they're going, and into the turn, about the middle.
      const roll = p.wings?.roll;
      const u = roll ? roll.t / ROLL : 0;
      h.root.rotation.set(this.wing.tilt, hs.yaw, this.wing.roll + (roll ? roll.side * Math.PI * 2 * (1 - (1 - u) ** 2) : 0), 'YZX');
      this.tmp.set(0, 0.95, 0).applyEuler(h.root.rotation);
      h.root.position.add(off.set(-this.tmp.x, 0.95 - this.tmp.y, -this.tmp.z));
    } else if (gone.tilt || gone.roll || gone.turn) {
      // Tipped over by a dash, about the middle.
      h.root.rotation.set(gone.tilt, hs.yaw + gone.turn, gone.roll, 'YXZ');
      this.tmp.set(0, 0.95, 0).applyEuler(h.root.rotation);
      h.root.position.add(off.set(-this.tmp.x, 0.95 - this.tmp.y, -this.tmp.z));
    } else if (h.root.rotation.order !== 'XYZ') h.root.rotation.set(0, hs.yaw + (h.ch?.round ?? 0), 0, 'XYZ');
    if (tr?.kind !== 'drop') hs.slam = false;
    const down = p.down > 0;
    // (Struck down: over he goes, and the beam has him before he's landed; or, where there's none to, flat on his back.)
    hs.fell = down ? hs.fell + dt : 0;
    const fell = !down || cut || !h.ch ? null : tr?.kind === 'up' ? drawnUp(tr.t) : tr ? null : falling('back', hs.fell);
    if (fell) {
      const y = h.root.rotation.y;
      h.root.rotation.set(fell.tilt, y + fell.turn, 0, 'YXZ');
      h.root.position.x += Math.sin(y) * fell.along;
      h.root.position.y += fell.up + this.flood.lift(sim, p.x, p.z, 1, 0) * Math.min(1, hs.fell * 1.5);
      h.root.position.z += Math.cos(y) * fell.along;
      h.ch!.raised = fell.up;
    }
    const ch = h.ch;
    if (ch) {
      if (tr?.kind === 'drop' && !hs.slam && tr.t > 0.5 && height < -p.vy * 0.22) {
        // Coming down weapon first.
        hs.slam = true;
        ch.whole('2H_Melee_Attack_Chop', 0.7);
      }
      if (down && !hs.down) {
        // (Standing, as far as the clips know: see falls.ts for the rest of it.)
        ch.whole('Idle', 1, true);
        ch.jolt(-1.6);
      } else if (!down && hs.down) ch.release();
      else if (p.bed) {
        const pose = p.bed.up !== null ? 'up' : p.bed.t < LIES ? 'down' : 'still';
        if (pose !== hs.pose) {
          if (pose === 'still') ch.release();
          else ch.whole(pose === 'up' ? 'Lie_StandUp' : 'Lie_Down', pose === 'up' ? 0.8 : LIES, true);
        }
        hs.pose = pose;
        ch.locomote(0, false, { idle: 'Lie_Idle' });
      } else if (!down) {
        if (hs.pose) {
          hs.pose = '';
          ch.release();
        }
        if (p.casts !== hs.casts) {
          const c = CAST[p.castWhat] ?? CAST.staff;
          // (A staff fires three ways, one after another. With a book open on his arm, or a cannon on his shoulder, spells are left to
          // the clips, that keep that arm where it's wanted.)
          const as = p.castWhat === 'staff' ? `staff${p.casts % 3}` : p.castWhat;
          const cutIt = isCut(as) && !((this.book || this.weapon === 'cannon') && as in CASTS) ? CUTS[as] : null;
          if (cutIt && isCut(as)) {
            if (cutIt.over && c.hold !== undefined) ch.wind(c.clip, c.time, c.hold);
            else if (cutIt.over) ch.gesture(c.clip, c.time, { from: c.from, then: c.then });
            // (Weapon first out of the air: down on them at the moment they're down.)
            const falls = p.plunge > 0 && !p.wings?.open ? PLUNGE_HANG + (height + 0.4) / PLUNGE_SPEED : undefined;
            ch.cut(as, falls && Math.min(0.6, Math.max(0.12, falls)), ch.ring ? p.pace : 1);
          } else if (c.hold !== undefined) ch.wind(c.clip, c.time, c.hold);
          else if (c.whole && !(p.onGround && p.speed > 1.2 && onTheRun(c.clip))) {
            ch.whole(c.clip, c.time, false, c.from);
            hs.rooted = p.onGround && !!onTheRun(c.clip);
          } else if (c.whole) ch.gesture(onTheRun(c.clip)!, c.time, { from: c.from });
          else ch.gesture(c.clip, c.time, { from: c.from, then: c.then });
          if (this.book) this.bookCast = { way: c.hold !== undefined || c.clip === 'Spellcast_Raise' ? 'raise' : p.castWhat === 'fan' ? 'sweep' : 'throw', t: 0, time: Math.max(0.36, c.time), hold: c.hold !== undefined };
          if (c.kick !== undefined) ch.kick(c.kick);
          // The weight goes into it: a blow is drawn back and driven through, a shot kicks back, a spell is thrown
          // from the chest.
          if (cutIt) void 0; // (all in the cut)
          else if (c.clip.includes('Melee')) ch.push(c.time * 0.4, c.whole ? 1 : 0.7, twistOf(c.clip));
          else if (c.clip.includes('Ranged')) ch.jolt(-0.35);
          else ch.jolt(0.4);
          const el = SPELLS[p.castWhat as keyof typeof SPELLS]?.element;
          hs.castColor.set(el ? SHOT_COLOR[el] : this.tipColor);
          hs.castGlow = 1;
          if (p.castWhat.includes('sword')) hs.swing = 1;
          if (p.castWhat === 'page' || p.castWhat === 'fan' || p.castWhat === 'storm') hs.flip = 0;
          if (p.castWhat === 'storm') hs.spin = 1;
          if (!p.castWhat.startsWith('charge')) {
            this.castSparks(ch, hs.castColor);
            if (!cut) this.aura?.cast(h.root, this.particles);
          }
        } else if (hs.charge > 0 && p.charge === 0) ch.release();
        // (The lattice held shut: the hand stays up to it.)
        else if (!!p.lattice?.held !== hs.shut) {
          if ((hs.shut = !!p.lattice?.held)) ch.wind('Spellcast_Raise', 0.25, 0.45);
          else ch.release();
        }
        else if (p.deflects !== hs.deflects && !ch.busy()) ch.gesture('Block', 0.3);
        else if (p.blinkCd > hs.blinkCd + 0.5 && !p.wings) {
          hs.rooted = false;
          const d = p.dash ?? { x: Math.sin(p.yaw), z: Math.cos(p.yaw) };
          const fwd = d.x * Math.sin(p.yaw) + d.z * Math.cos(p.yaw);
          const left = d.x * Math.cos(p.yaw) - d.z * Math.sin(p.yaw);
          // (Held in a shape of the form's own, it's laid over standing still: see `dash` in characters.ts.)
          // (With none of its own, it's laid over the run, that he comes out of it into: see footwork.ts.)
          if (held) ch.whole('Idle', 0.3);
          else if (p.dash) ch.stride();
          else ch.whole(Math.abs(fwd) >= Math.abs(left) ? (fwd < 0 ? 'Dodge_Backward' : 'Dodge_Forward') : left > 0 ? 'Dodge_Left' : 'Dodge_Right', 0.38);
        }
        else if (p.flash > hs.flash + 0.05 && !ch.busy() && this.book) ch.gesture('Hit_A', 0.4);
        if (p.flash > hs.flash + 0.05) {
          // (Rocked away from wherever it came from: a blow in the back throws him forward onto his toes.)
          const by = p.struckBy;
          const [bx, bz] = by ? [by.x - p.x, by.z - p.z] : [Math.sin(hs.yaw), Math.cos(hs.yaw)];
          const far = Math.hypot(bx, bz) || 1;
          const ahead = (bx * Math.sin(hs.yaw) + bz * Math.cos(hs.yaw)) / far;
          const left = (bx * Math.cos(hs.yaw) - bz * Math.sin(hs.yaw)) / far;
          if (!ch.busy() && !this.book) ch.cut(ahead > 0.6 ? 'hurt.ahead' : ahead < -0.6 ? 'hurt.behind' : left > 0 ? 'hurt.left' : 'hurt.right');
          ch.jolt(-0.9 * ahead, 0.7 * left);
        }
        // (Down out of the air: the weight drops into the knees and the spine.)
        if (p.onGround && hs.air) ch.jolt(0.7);
        hs.air = !p.onGround;
        // (Squared up to a foe you're locked on to, or striking one way and going another: feet the way you're going, face the
        // way you're looking.)
        // (By the way he's drawn, and till he's drawn facing the way he's going; and once they're at it, not out of it for a hair.)
        const { aimed } = this;
        let dir: 'back' | 'left' | 'right' | undefined;
        const v = Math.hypot(p.vx, p.vz);
        const at = sim.lock !== null || p.casting > 0 || p.charge > 0 || aimed.for > 0;
        if ((at || aimed.off) && v > 1) {
          const fwd = (p.vx * Math.sin(hs.yaw) + p.vz * Math.cos(hs.yaw)) / v;
          const left = (p.vx * Math.cos(hs.yaw) - p.vz * Math.sin(hs.yaw)) / v;
          const was = aimed.dir;
          if (fwd < (was === 'back' ? -0.6 : was ? -0.83 : -0.75)) dir = 'back';
          else if (Math.abs(left) > (was === 'left' || was === 'right' ? 0.55 : 0.7)) dir = left > 0 ? 'left' : 'right';
        }
        aimed.dir = dir;
        aimed.off = at || !!dir;
        // (Off at a run in the middle of a blow: the legs go, and the rest of him finishes it.)
        if (hs.rooted && !ch.busy()) hs.rooted = false;
        if (hs.rooted && p.speed > 1.2) {
          hs.rooted = false;
          ch.stride();
        }
        // (By the ground they're really covering. `p.speed` falls short of it with the stick part-way over, and the legs strolled
        // while the rest of them slid.)
        ch.locomote(cut || tr || p.dash ? p.speed : v, !p.onGround, { dir });
        // A dash leaves light behind it.
        if (p.dash && dt > 0 && (!dashes.own || p.wings?.open)) for (let i = 0; i < 5; i++) this.particles.emit({ x: p.x - p.dash.x * i * 0.35 + (Math.random() - 0.5) * 0.5, y: p.y + 0.3 + Math.random() * 1.6, z: p.z - p.dash.z * i * 0.35 + (Math.random() - 0.5) * 0.5, vx: p.dash.x * 5, vz: p.dash.z * 5, spread: 0.3, life: 0.32, size: 0.32, color: '#ffffff', fadeTo: '#a46bff', drag: 5 });
      }
      const grip = holdOf(this.weapon, this.staffId);
      if (mine) pouring(grip, { c: mine }, this.clock, 0, this.pushed);
      ch.stance = cut?.stance ?? fell?.stance ?? (mine ? this.pushed : this.pushK > 0 ? lettingGo(this.pushed, this.pushK * 1.6, this.pushOff) : null) ?? slip?.stance ?? null;
      ch.gait = cut?.gait ?? null;
      ch.dash = held ?? (p.dash && !cut && !tr && !down && !dashes.own && !p.wings?.open ? lunging(p.dash.x * Math.sin(hs.yaw) + p.dash.z * Math.cos(hs.yaw), p.dash.x * Math.cos(hs.yaw) - p.dash.z * Math.sin(hs.yaw), p.dash.t / 0.24) : null);
      const [sin, cos] = [Math.sin(hs.yaw), Math.cos(hs.yaw)];
      if (cut || tr || down || lying || p.wings?.open || Number.isNaN(hs.faced)) ch.motion = null;
      else {
        const m = (ch.motion ??= { ahead: 0, left: 0, up: 0, ground: true, turning: 0 });
        [m.ahead, m.left, m.up, m.ground] = [p.vx * sin + p.vz * cos, p.vx * cos - p.vz * sin, p.vy, p.onGround || p.plunge > 0];
        if (dt > 0) m.turning = Math.atan2(Math.sin(hs.yaw - hs.faced), Math.cos(hs.yaw - hs.faced)) / dt;
      }
      ch.land = ch.motion && sim.arena.slopeAt ? sim.arena : null;
      hs.faced = hs.yaw;
      ch.wing = !cut && !p.travel && p.wings ? { open: p.wings.open && p.plunge === 0, beats: p.wings.beats, fast: p.wings.fast } : this.wing.light && dashes.on ? { open: true, beats: 0, fast: 0.7 } : null;
      ch.ease = !cut && !p.travel && p.down === 0 && !lying;
      ch.gale = p.winged && !p.travel && p.down === 0 ? 0.12 + 0.88 * Math.min(1, p.winged / FADING) : 0;
      if (this.book) {
        const k = this.bookCast;
        if (k) {
          k.t += dt;
          // (Wound up, till it's let go: what it lets go of is a cast of its own.)
          if (k.hold && p.charge === 0 && k.t > 0.1) k.hold = false;
          if (!k.hold && k.t > k.time + 0.4) this.bookCast = null;
          this.bookUse = 1.6;
        } else this.bookUse = Math.max(0, this.bookUse - dt);
        ch.tome = ch.ease && !sim.cut && (sim.battle || this.bookUse > 0) ? { cast: this.bookCast } : null;
      }
      if (ch.steps) litSteps(ch.steps, cut ? (cut.id === 'mindthestep' ? stepsLit(cut.t) : 0) : (p.steps?.n ?? 0));
      if (ch.ring) ch.ring.at = p.disc ?? null;
      if (ch.flail) {
        const f = ch.flail;
        [f.at, f.iron, f.hidden] = [p.ball ?? null, p.iron, !!cut?.bare || lying || this.out < 0.5];
        // (Dragged along behind: a furrow of dust, and sparks off the stones.)
        if (f.drag > 2.5 && dt > 0 && Math.random() < dt * 26) {
          this.particles.emit({ x: f.spot.x, y: f.spot.y + 0.12, z: f.spot.z, vx: 0, vz: 0, spread: 0.6, life: 0.6, size: 0.55, grow: 1.8, color: '#b09a78', alpha: 0.4, drag: 2, glow: false });
          if (Math.random() < 0.4) this.particles.emit({ x: f.spot.x, y: f.spot.y + 0.1, z: f.spot.z, vx: 0, vy: 2.5, vz: 0, spread: 1.6, life: 0.3, size: 0.12, color: '#ffffff', fadeTo: '#ff9a3c', gravity: 9, drag: 1 });
        }
      }
      this.busyHands(sim, ch, hs.yaw, dt, !cut && !tr && !down && !lying && !mine && this.morph < 0);
      ch.update(dt);
      if (mine) this.leaves(ch, grip, hs.yaw, h.root.scale.x, (mine.at ??= { x: 0, y: 0, z: 0 }));
      if (ch.feet && ch.feet.dug > 0) {
        this.dust(sim, ch.feet.dug, p.x + p.vx * 0.03, p.y, p.z + p.vz * 0.03, p.vx, p.vz);
        ch.feet.dug = 0;
      }
      this.holdLeaf(hs.yaw);
      this.drawFishing(sim, hs.yaw, dt);
      this.wingLight(ch, p, dt);
      if (cut) {
        // (For a script that puts something in their hand: where that is now.)
        const slot = h.root.getObjectByName('handslotr');
        if (slot) {
          slot.getWorldPosition(this.tmp).sub(h.root.position).add(off);
          cut.hand = { x: this.tmp.x, y: this.tmp.y, z: this.tmp.z };
        }
        const other = h.root.getObjectByName('handslotl');
        if (other) {
          other.getWorldPosition(this.tmp).sub(h.root.position).add(off);
          cut.left = { x: this.tmp.x, y: this.tmp.y, z: this.tmp.z };
        }
        cut.eyes = this.eyesOf(h.root, (v) => v.sub(h.root.position).add(off));
      }
      if (cut && ch.flail) {
        this.tmp.copy(ch.flail.top).sub(h.root.position).add(off);
        cut.tip = { x: this.tmp.x, y: this.tmp.y, z: this.tmp.z };
      }
      if (ch.blade) {
        this.drawBlade(p, ch, dt, Math.max(cut?.blaze ?? 0, p.slices > 0 ? 0.35 + 0.45 * Math.min(1, p.slices / 12) : 0));
        if (cut) {
          ch.blade.localToWorld(this.tmp.set(0, BLADE_LENGTH, 0)).sub(h.root.position).add(off);
          cut.tip = { x: this.tmp.x, y: this.tmp.y, z: this.tmp.z };
        }
        // None in it, and on the wing: it's you it's drinking.
        if (p.bled && dt > 0 && !cut) {
          for (let i = 0; i < 2; i++) {
            const at = ch.blade.localToWorld(this.tmp.set(0, BLADE_LENGTH * (0.2 + 0.6 * Math.random()), 0));
            const [x, y, z] = [p.x + (Math.random() - 0.5) * 0.7, p.y + 0.7 + Math.random() * 0.8, p.z + (Math.random() - 0.5) * 0.7];
            this.particles.emit({ x, y, z, vx: (at.x - x) * 3 + p.vx, vy: (at.y - y) * 3 + p.vy, vz: (at.z - z) * 3 + p.vz, spread: 0.1, life: 0.34, size: 0.3, color: '#ff5a68', fadeTo: '#a00018', alpha: 0.95 });
          }
        }
        // Souls in it: they burn along the blade, and pale wisps of them get loose and are drawn back.
        if (p.slices > 0 && dt > 0 && p.down === 0 && !cut?.bare) {
          // (It dims as it empties; at the last few, it gutters.)
          const k = p.slices > 3 ? 0.5 + 0.5 * Math.min(1, p.slices / 12) : 0.35 + 0.65 * Math.max(0, Math.sin(this.clock * 18));
          for (let i = 0; i < 2; i++) {
            const at = ch.blade.localToWorld(this.tmp.set((Math.random() - 0.5) * 0.2, BLADE_LENGTH * Math.random(), (Math.random() - 0.5) * 0.2));
            this.particles.emit({ x: at.x, y: at.y, z: at.z, vy: 1.1, spread: 0.12, life: 0.45, size: 0.34 * k, grow: 0.4, color: i ? '#ffe0e4' : '#ff5a68', fadeTo: '#a00018', alpha: 0.9, drag: 1.5 });
          }
        }
      }
      // The staff glows, brighter and in the spell's colour as you cast (and blazes in a special move).
      hs.castGlow = Math.max(0, hs.castGlow - dt * 3);
      if (cut && cut.blaze * 0.4 > hs.castGlow) {
        hs.castGlow = cut.blaze * 0.4;
        hs.castColor.set(cut.color);
      }
      if (ch.tipHalo) ch.tipHalo.visible = !cut; // (close up in a special move, its flat halo would show)
      if (ch.tip && ch.tipHalo) {
        const m = ch.tip.material as THREE.MeshBasicMaterial;
        m.color.copy(this.tipColor).lerp(hs.castColor, hs.castGlow);
        (ch.tipHalo.material as THREE.MeshBasicMaterial).color.copy(m.color);
        ch.tipHalo.scale.setScalar(1 + Math.sin(this.clock * 5) * 0.12 + hs.castGlow * 1.6 + this.resonance * 0.1);
        (ch.tipHalo.material as THREE.MeshBasicMaterial).opacity = 0.3 + hs.castGlow * 0.4 + this.resonance * 0.02;
        // (Each sheds something of its own: flame off a brazier, sparks, frost.)
        const s = STAFF_SPILL[this.staffId] ?? { rate: 8, vy: 0.8, size: 0.18, life: 0.6, spread: 0.3 };
        if (dt > 0 && !lying && this.out > 0.6 && Math.random() < dt * s.rate) {
          ch.tip.getWorldPosition(this.tmp);
          this.particles.emit({ x: this.tmp.x, y: this.tmp.y, z: this.tmp.z, vy: s.vy, spread: s.spread, life: s.life, size: s.size, color: '#ffffff', fadeTo: m.color, drag: 1 });
        }
      }
      // (Nor does a weapon that's been put away glow or burn where it would have been.)
      if (this.resonance > 0 && dt > 0 && !down && !lying && !cut?.bare && this.out > 0.6) this.resonate(dt, h.root.position.x, h.root.position.y, h.root.position.z, ch.busy());
      // A scythe burns: flame licking up off the blade, more of it while it's being swung.
      if (ch.aura && dt > 0 && !down && !lying && !cut?.bare && this.out > 0.6) {
        // (In a cinematic's close shots a full fire of it would hide whoever holds it: as much as the move asks for.)
        const hot = (ch.busy() ? 34 : 17) * (cut ? 0.12 + 0.88 * cut.blaze : 1);
        for (const at of ch.aura) {
          if (Math.random() > dt * hot) continue;
          at.getWorldPosition(this.tmp);
          const big = Math.random() < 0.3;
          this.particles.emit({ x: this.tmp.x, y: this.tmp.y, z: this.tmp.z, vy: big ? 0.7 : 1.3, spread: 0.3, life: 0.45 + Math.random() * 0.35, size: big ? 0.75 : 0.3 + Math.random() * 0.2, grow: 0.1, color: big ? this.auraColor : '#f6e4ff', fadeTo: this.auraColor, alpha: big ? 0.35 : 0.85, drag: 1.5 });
        }
      }
    } else if (h.rig) {
      const run = Math.min(1, p.speed / 6);
      h.rig.body.rotation.x = down ? -Math.PI / 2 : run * 0.14;
      h.rig.body.position.y = down ? 0.45 : Math.abs(Math.sin(this.clock * 11)) * 0.12 * run;
      h.rig.arm.rotation.x = p.casting > 0 ? 1.25 : Math.sin(this.clock * 11) * 0.25 * run;
      if (h.rig.orb) h.rig.orb.scale.setScalar(p.casting > 0 ? 1.7 : 1 + Math.sin(this.clock * 4) * 0.1);
    }
    if (this.book) this.drawBook(sim, shrink, dt);
    STARS_TIME.value = GOLD_TIME.value = this.clock % 1000;
    const round = { dt, clock: this.clock, ground: sim.arena.heightAt, root: h.root, yaw: hs.yaw, speed: Math.hypot(p.vx, p.vz), onGround: p.onGround, dashing: !!p.dash, shown: h.root.visible && !down && !lying && !tr && !cut?.bare && this.morph < 0, cut: !!cut };
    this.aura?.update(round, this.particles);
    this.shade?.update(round);
    if (this.enchant && !this.aura) shedGlow(this.enchant, round, this.particles);
    const about = dt > 0 && h.root.visible && !down && !lying && !cut && this.morph < 0;
    if (this.leaving && about && !tr) leaveTrail(this.leaving, this.particles, { dt, clock: this.clock, x: h.root.position.x, y: h.root.position.y, z: h.root.position.z, speed: Math.hypot(p.vx, p.vz), vx: p.vx, vz: p.vz, dashing: !!p.dash });
    // (Gold dust off a kingforged weapon, now and then.)
    if (this.forged && about && this.resAt.length && Math.random() < dt * 20) {
      const q = this.resAt[Math.floor(Math.random() * this.resAt.length)].getWorldPosition(this.tmp);
      this.particles.emit({ x: q.x, y: q.y, z: q.z, vy: -0.25, spread: 0.18, life: 0.9, size: 0.2, grow: 0.3, color: '#fff6cf', fadeTo: '#ffb52e', alpha: 1, drag: 1 });
    }
    this.lookOut(sim, dt, h.root, hs.yaw);
    hs.casts = p.casts;
    hs.charge = p.charge;
    hs.deflects = p.deflects;
    hs.travel = tr?.kind ?? '';
    hs.down = down;
    hs.blinkCd = p.blinkCd;
    hs.flash = p.flash;
    const shine = tr?.kind === 'up' ? Math.min(1.4, tr.t * 2.4) : 0;
    for (const m of h.flash) {
      m.emissive.set(shine > 0 ? '#e6d6ff' : p.flash > 0 ? '#ff2020' : '#000000');
      m.emissiveIntensity = shine > 0 ? shine : p.flash > 0 ? 0.3 : 0;
    }
    this.lattice.update(sim, this.camera.position, !!sim.cut);
    this.ties.update(sim.cut && sim.cut.id !== 'manyroots' ? undefined : sim.ties, this.clock);
    this.feast.update(sim.cut ? undefined : sim.feast, p, this.camera.position, this.clock);
    // (A form with a dash of its own is seen doing it: what keeps it safe for that long isn't drawn over it.)
    const warded = (p.shield > 0 || (p.safe > 0.3 && !p.slip && !(dashes.own && (dashes.on || dashes.since < 0.1)))) && !sim.cut;
    this.ward.visible = warded;
    if (warded) {
      this.wardMat.uniforms.uTime.value = this.clock;
      this.wardMat.uniforms.uColor.value.set(p.shield > 0 ? ELEMENT_COLOR.arcane : '#c79bff');
      this.ward.scale.setScalar(1.55 + Math.sin(this.clock * 6) * 0.04);
      this.ward.scale.y *= 1.1;
    }
  }

  /** What you're doing with yourself besides fighting: what the story has you at, or what you're saying or looking at; and, left
      alone for a while with nobody about to be fought, whatever anybody does. (All of it in deeds.ts.) */
  private doing = new Doing();
  private asked: DeedId | null = null;
  private still = 0;
  private fresh = false;
  private turned2 = 0;
  private spoke = -1;
  private spokeN = -1;
  private leaf: THREE.Mesh | null = null;
  /** Your pet; and whichever's waiting in the city to be. */
  private pets = new Map<Mate, { view: PetView | null; acts: number; drawn: number }>();
  private mine: Mate | null = null;
  private drawPets(sim: Sim, dt: number, hide: boolean) {
    this.mine = sim.pet ?? null;
    const here = [sim.pet, sim.meet, ...(sim.den?.guests.map((g) => g.m) ?? [])];
    for (const [m, v] of this.pets) {
      if (here.includes(m)) continue;
      // (Grown: the one it was stays till the one it is has loaded.)
      const now = here.find((o) => o?.kind === m.kind);
      if (now && !this.pets.get(now)?.view) {
        if (v.view) this.setPet(sim, now, v.view, v, dt, hide);
        continue;
      }
      if (v.view) {
        this.scene.remove(v.view.obj);
        if (v.view.frost) this.scene.remove(v.view.frost.mesh);
        v.view.dispose();
        if (this.den) forgetModel(petModel(m.kind, m.age));
      }
      this.pets.delete(m);
    }
    for (const m of here) {
      if (!m) continue;
      let v = this.pets.get(m);
      if (!v) {
        const fresh: { view: PetView | null; acts: number; drawn: number } = { view: null, acts: -1, drawn: 0 };
        v = fresh;
        this.pets.set(m, fresh);
        void this.fetchPet(m, fresh);
      }
      if (v.view) this.setPet(sim, m, v.view, v, dt, hide);
    }
  }
  private async fetchPet(m: Mate, fresh: { view: PetView | null; acts: number; drawn: number }) {
    const view = await makePet(m.kind, m.age);
    if (!view) return;
    if (this.pets.get(m) !== fresh) return view.dispose();
    fresh.view = view;
    this.scene.add(view.obj);
    if (view.frost) this.scene.add(view.frost.mesh);
  }
  /** Everybody who's in the Pet Room, there before the door's opened. */
  async callPets(sim: Sim) {
    for (const { m } of sim.den?.guests ?? []) {
      const fresh = { view: null, acts: -1, drawn: 0 };
      this.pets.set(m, fresh);
      await this.fetchPet(m, fresh).catch(() => {});
    }
  }
  private setPet(sim: Sim, m: Mate, view: PetView, v: { acts: number }, dt: number, hide: boolean) {
    const s = view.obj.scale.x;
    view.obj.visible = !m.hidden && !hide;
    if (view.frost) this.freezeUnder(sim, m, view.frost, view.body.moves.phase, dt, hide);
    if (!view.obj.visible) return;
    const air = m.body?.air ?? 0;
    view.obj.position.set(m.x, m.y + m.high + air, m.z);
    view.obj.rotation.y = m.yaw;
    if (v.acts !== m.acts) {
      v.acts = m.acts;
      view.body.act(m.act);
    } else if (m.act === null && view.body.moves.act && ACTS[view.body.moves.act] === Infinity) view.body.act(null);
    const { body } = m;
    if (sim.den) {
      // (A room full of them: those behind you can wait, and only yours has a shadow with a shape to it.)
      const cam = this.camera;
      const to = cam.getWorldDirection(this.tmp);
      view.obj.visible = (m.x - cam.position.x) * to.x + (m.y + m.high - cam.position.y) * to.y + (m.z - cam.position.z) * to.z > -s;
      // (Nor is anybody to stand with their nose against the glass, while you're with one of the others.)
      if (this.dear > 0.4 && sim.den.close && m.kind !== sim.den.close && Math.hypot(m.x - cam.position.x, m.y + m.high - cam.position.y, m.z - cam.position.z) < 1.5 + petSize(m)) view.obj.visible = false;
      view.obj.traverse((o) => void ((o as THREE.SkinnedMesh).isSkinnedMesh && (o.castShadow = m === sim.pet)));
      if (!view.obj.visible) return;
    }
    // (Frozen, or knocked silly: it's as it was.)
    view.update(body && ((body.frozen ?? 0) > 0 || body.stun > 0) ? 0 : dt, { speed: m.speed, turning: m.turning, aloft: Math.min(1, m.high / 0.5), look: m.look, nod: m.nod }, body ? Math.max(0, body.flash / 0.26) : 0);
    this.crowd.blob(m.x, m.y, m.z, (view.kind === 'skyray' ? 0.8 : 0.9) * s * Math.max(0.35, 1 - (m.high + air) * 0.18), sim.arena.slopeAt?.(m.x, m.z, this.slope));
  }

  /** The ice the hare leaves, wherever she comes down on dry land. */
  private freezeUnder(sim: Sim, m: Mate, frost: PetFrost, phase: number, dt: number, hide: boolean) {
    const { heightAt } = sim.arena;
    const off = m.hidden || m.high + (m.body?.air ?? 0) > 0.05 || m.y < SEA_LEVEL || floodAt(sim.flood, sim.arena, m.x, m.z) > 0.04;
    frost.update(dt, hide ? null : { x: m.x, z: m.z, speed: m.speed, phase, great: m.great, off }, heightAt);
  }

  /** Selwyn, at Venn's: in at the door once she's been asked, and out of it again when it's all been said. (How fast she's walking.) */
  private calls(her: THREE.Object3D, c: Sim['council'], dt: number) {
    if (!her.visible) {
      if (c?.view !== 'caller') return 0;
      her.visible = true;
      // (Most of the way in already, by the time the picture gets to her.)
      her.position.set(CALLS_AT[0] - 0.75, 0, CALLS_AT[1] + 3.3);
    }
    const [x, z] = c ? CALLS_AT : CALLS_FROM;
    const [dx, dz] = [x - her.position.x, z - her.position.z];
    const far = Math.hypot(dx, dz);
    const walk = far > 0.05 ? Math.min(2.1, far * 3.5) : 0;
    if (walk) {
      const s = Math.min(1, (walk * dt) / far);
      her.position.x += dx * s;
      her.position.z += dz * s;
    } else if (!c) her.visible = false;
    // (Facing the two of them, once she's there.)
    const to = far > 0.5 ? Math.atan2(dx, dz) : c ? Math.atan2(-2.4, -4) : her.rotation.y;
    her.rotation.y += Math.atan2(Math.sin(to - her.rotation.y), Math.cos(to - her.rotation.y)) * Math.min(1, 7 * dt);
    return walk;
  }

  private busyHands(sim: Sim, ch: Character, yaw: number, dt: number, free: boolean) {
    const p = sim.player;
    const d = this.doing;
    const c = sim.council;
    const asked = free ? deedOf(sim) : null;
    const was = d.t;
    if (asked !== this.asked) d.start((this.asked = asked));
    else if (asked) void 0;
    else if (this.fresh && free && !sim.battle) {
      this.fresh = false;
      d.start('tryOn');
    } else if (free && d.id === 'stow') this.still = 0;
    else if (!free || sim.battle || c || Math.hypot(p.vx, p.vz) > 0.4 || !p.onGround || ch.busy()) {
      this.still = 0;
      d.start(null);
    } else if ((this.still += dt) > 12 && !d.id) {
      // (Now and then: a quarter of a minute apart, or more. Every five seconds he was hardly ever just standing there, arms down.)
      this.still = -4 - Math.random() * 10;
      d.start(FIDGETS[Math.floor(Math.random() * FIDGETS.length)]);
    }
    const does = d.update(dt);
    // (Talking, or looking at whoever is.)
    if (c?.who === 'you' && c.n !== this.spokeN && !asked) this.spoke = 0;
    this.spokeN = c ? c.n : -1;
    const says = this.spoke < 0 ? null : speaking(this.spoke, this.spokeN);
    this.spoke = says ? this.spoke + dt : -1;
    // (Or watching what your pet's up to.)
    const at = c ? (c.who !== 'you' ? this.keepers.find((k) => k.station === c.who)?.body.root.position : null) : !sim.battle && attended(sim)?.watched && Math.hypot(p.vx, p.vz) < 0.4 ? attended(sim) : null;
    this.turned2 += ((at ? glanceAt(p.x, p.z, yaw, at.x, at.z) : 0) - this.turned2) * (1 - Math.exp(-4 * dt));
    ch.aside = over(over(does, Math.abs(this.turned2) > 0.002 ? regard(this.turned2) : null), says);
    if (d.id === 'knock') for (const t of [0.52, 0.74, 0.96]) if (was < t && d.t >= t) this.sound('tap', p.x, p.z, 40, 1);
    this.sparkle(d, this.hero.root, dt, this.tipColor);
    // What's in the hand, if it's a page.
    const holds = d.has('leaf');
    if (holds && !this.leaf) {
      const g = new THREE.PlaneGeometry(0.34, 0.44, 1, 6);
      this.leaf = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#f6ead0', side: THREE.DoubleSide }));
      this.scene.add(this.leaf);
    }
    if (this.leaf) this.leaf.visible = holds;
  }
  /** (After the figure's been put as it's to be: it goes where the hand's got to.) */
  private holdLeaf(yaw: number) {
    if (!this.leaf?.visible) return;
    const hand = this.hero.root.getObjectByName('handslotl');
    if (!hand) return;
    const { x, y, z } = hand.getWorldPosition(this.tmp);
    // (Folded, for the note: and laid flat as it goes down.)
    const note = this.doing.id === 'slip';
    const flat = note ? Math.min(1, Math.max(0, (this.doing.t - 1) / 0.45)) : 0;
    this.leaf.scale.setScalar(note ? 0.72 : 1);
    this.leaf.position.set(x + Math.sin(yaw) * 0.08, y + 0.14 * (1 - flat), z + Math.cos(yaw) * 0.08);
    this.leaf.rotation.set(-0.5 - (Math.PI / 2 - 0.5) * flat, yaw + Math.PI, 0, 'YXZ');
  }

  /** Kicked up from under a foot driven into the ground: `k` as hard as that gets, the way he was going. */
  private dust(sim: Sim, k: number, x: number, y: number, z: number, vx: number, vz: number) {
    if (y - sim.arena.heightAt(x, z) > 0.3 || floodAt(sim.flood, sim.arena, x, z) > 0.04) return;
    const n = Math.round(2 + 5 * k);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      this.particles.emit({ x: x + Math.sin(a) * 0.22, y: y + 0.08, z: z + Math.cos(a) * 0.22, vx: vx * 0.22 + Math.sin(a) * (0.5 + 1.1 * k), vy: 0.3 + 0.5 * k, vz: vz * 0.22 + Math.cos(a) * (0.5 + 1.1 * k), spread: 0.25, life: 0.32 + 0.2 * k, size: 0.22 + 0.2 * k, grow: 1.7, color: '#c9b792', alpha: 0.3 + 0.18 * k, drag: 4, glow: false });
    }
  }

  /** How far over they are on the wing. False when they're upright (and off it). */
  private leanInto(p: Sim['player'], dt: number, cut: boolean): boolean {
    const w = this.wing;
    const on = !!p.wings?.open && !p.travel && p.down === 0 && !cut;
    const ease = (r: number) => 1 - Math.exp(-r * dt);
    w.k += ((on ? 1 : 0) - w.k) * ease(on ? 8 : 14);
    w.fast += ((on ? Math.min(1, p.wings!.fast) : 0) - w.fast) * ease(5);
    // (Flat out they lie along it; climbing they come up, going down they go over further; striking, half upright.)
    const steep = on ? Math.atan2(p.vy, Math.max(6, Math.hypot(p.vx, p.vz))) : 0;
    const want = !on ? 0 : p.plunge > 0 ? 0.55 : (0.08 + 1.12 * w.fast ** 1.3 - steep * (0.25 + 0.75 * w.fast)) * (p.casting > 0 ? 0.45 : 1);
    w.tilt += (Math.max(-0.25, Math.min(2, want)) - w.tilt) * ease(8);
    w.roll += ((on ? -Math.max(-0.85, Math.min(0.85, p.wings!.bank * 0.27)) : 0) - w.roll) * ease(9);
    return w.k > 0.01;
  }

  /** The light the points of the wings draw through the air, and what comes off them at a stroke. */
  private beaten = 0;
  private wingLight(ch: Character, p: Sim['player'], dt: number) {
    const { trails, fast } = this.wing;
    // (The wind's own, while those are what he's on.)
    const gale = ch.gale > 0;
    if (gale !== this.wing.gale) {
      this.wing.gale = gale;
      for (const t of trails.splice(0)) this.scene.remove(t.mesh);
      if (gale || this.wing.own) {
        trails.push(...[0, 1].map(() => new SwingTrail(gale ? GALE : (this.wing.light?.[1] ?? `#${this.bladeColor.getHexString()}`))));
        for (const t of trails) this.scene.add(t.mesh);
      }
    }
    if (!trails.length || !ch.tips || dt <= 0) return;
    const [pale, shade] = gale ? ['#ffffff', GALE] : (this.wing.light ?? ['#ffd0d4', this.bladeColor]);
    const open = !!ch.wing?.open && !!p.wings;
    if (open || this.wing.k > 0.01) ch.root.updateMatrixWorld(true);
    const stroke = open && p.wings!.beats !== this.beaten;
    this.beaten = p.wings?.beats ?? 0;
    trails.forEach((t, i) => {
      const at = ch.tips![i];
      const tip = at.getWorldPosition(this.tmp2);
      const base = at.parent!.localToWorld(this.tmp.copy(at.position).multiplyScalar(0.86));
      t.push(base, tip, open && (fast > 0.55 || p.wings!.roll) ? 0.8 : 0, dt);
      if (!open) return;
      if (stroke) this.particles.burst(tip.x, tip.y, tip.z, 7, 3.2, { life: 0.5, size: 0.17, color: pale, fadeTo: shade, drag: 3 });
      else if (Math.random() < dt * (gale && p.winged! < FADING ? 40 : 5 + 22 * fast)) this.particles.emit({ x: tip.x, y: tip.y, z: tip.z, spread: 0.6, life: 0.7, size: 0.15, color: gale ? GALE_CORE : (this.wing.light?.[0] ?? '#ff9aa4'), fadeTo: shade, gravity: gale ? 0.5 : -0.6, drag: 1.5 });
    });
  }

  /** The mana sword: the blade grows out of the hilt when lit (and gutters when it runs dry), hums, and leaves a ribbon
      of light behind a swing. */
  private drawBlade(p: Sim['player'], ch: Character, dt: number, blaze = 0) {
    const hs = this.heroState;
    const blade = ch.blade!;
    const lit = (p.lit || blaze > 0.05) && p.down === 0;
    // (Unlit, a stub of it still burns at the hilt, so long as there's mana to light it with.)
    const stub = p.down === 0 && p.mana > 4 ? 0.2 + 0.03 * Math.sin(this.clock * 9) : 0;
    hs.blade += ((lit ? 1 : stub) - hs.blade) * Math.min(1, (lit ? 16 : 10) * dt);
    if (lit && !hs.lit) {
      ch.root.updateMatrixWorld(true);
      blade.getWorldPosition(this.tmp);
      this.particles.burst(this.tmp.x, this.tmp.y, this.tmp.z, 14, 3, { life: 0.3, size: 0.2, color: '#ffffff', fadeTo: this.bladeColor, drag: 4 });
    }
    hs.lit = lit;
    hs.swing = Math.max(0, hs.swing - dt * 2.6);
    // Running dry, it splutters as it dies.
    const flicker = !lit && p.sputter > 0.5 ? (Math.random() < 0.45 ? 0.15 : 1) : 1;
    const hum = 1 + Math.sin(this.clock * 47) * 0.05 + hs.swing * 0.35;
    blade.visible = hs.blade > 0.02;
    blade.scale.set(hum, Math.max(0.001, hs.blade * flicker), hum);
    if (!this.swingTrail) return;
    ch.root.updateMatrixWorld(true);
    const base = blade.localToWorld(this.tmp.set(0, 0.15, 0));
    const tip = blade.localToWorld(this.tmp2.set(0, BLADE_LENGTH, 0));
    this.swingTrail.push(base, tip, hs.blade > 0.3 && (ch.landing ?? hs.swing > 0) ? 1 : 0, dt);
  }

  /** What's in your hands: there, or (if they'd rather it wasn't on show) only while it's in use. A slit opens in the air at the
      hand, and the weapon's drawn out of it, in no time at all; and a couple of seconds after the last blow, back in it goes. */
  /** What's on the end of a line: yours, and Reed's (see dock.ts). And how far the view's come round to it (0..1). */
  private lined = 0;
  private lineAt = new THREE.Vector3();
  private lineOf = new THREE.Vector3();
  private dock: DockView | null = null;
  private hands = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  private handOf(root: THREE.Object3D, name: 'handslotr' | 'handslotl', out: THREE.Vector3): THREE.Vector3 | null {
    const slot = root.getObjectByName(name);
    return slot ? slot.getWorldPosition(out) : null;
  }
  private drawFishing(sim: Sim, yaw: number, dt: number) {
    const dock = this.dock;
    if (!dock) return;
    const reed = this.keepers.find((k) => k.station === 'reed')?.body.root;
    // (From across the plaza nobody'd see a line.)
    const near = !!reed && !sim.aloft && Math.hypot(this.camera.position.x - reed.position.x, this.camera.position.z - reed.position.z) < 60;
    const theirs = near ? this.handOf(reed, 'handslotr', this.hands[2]) : null;
    dock.reed(theirs ?? this.hands[2], DOCK_YAW, !!theirs);
    const f = sim.fish ?? null;
    const out = this.angling && this.hero.root.visible;
    const right = out ? this.handOf(this.hero.root, 'handslotr', this.hands[0]) : null;
    const left = this.handOf(this.hero.root, 'handslotl', this.hands[1]);
    dock.update(f, sim.tackle?.rod ?? null, right, left, yaw, dt, this.camera.position, this.particles, this.fishy);
  }
  private fishy = (what: Parameters<Parameters<DockView['update']>[8]>[0], x: number, z: number) => {
    const s = FISHY[what];
    for (const [id, vol] of s) this.sound(id, x, z, 40, vol);
    if (what === 'bite') thump(true);
    else if (what === 'catch' || what === 'coins' || what === 'land') tick();
    else if (what === 'cake' || what === 'bottle') thump();
    else if (what === 'miss') nope();
  };
  /** The rod's in your hand, and what you fight with isn't. */
  private angling = false;
  private drawArms(sim: Sim, dt: number, shown: boolean) {
    const ch = this.hero.ch;
    const p = sim.player;
    const hs = this.heroState;
    const { cut } = sim;
    this.angling = !!sim.tackle && !sim.council && !p.travel && (!!sim.fish || sim.near?.id === 'fish');
    if (this.angling || (!this.stowed && this.out < 1)) this.out = this.angling ? Math.max(0, this.out - dt / 0.25) : Math.min(1, this.out + dt / 0.2);
    else if (this.stowed) {
      const struck = p.casts !== hs.casts && !(p.castWhat in SPELLS);
      const scene = !!cut && !(cut.id in SPELLS);
      if (struck || scene || this.pushing || p.charge > 0 || p.disc || p.ball || p.slices > 0 || p.deflects !== hs.deflects) this.wanted = 2.4;
      else this.wanted = Math.max(0, this.wanted - dt);
      const was = this.out;
      this.out = scene ? 1 : this.wanted > 0 ? Math.min(1, this.out + dt / 0.13) : Math.max(0, this.out - dt / 0.34);
      if (dt > 0 && shown && !scene && was === 1 && this.out < 1 && ch && !ch.busy() && !this.book) this.doing.start('stow');
      if (dt > 0 && shown && ((was === 0 && this.out > 0 && !scene) || (was === 1 && this.out < 1))) this.sound(was ? 'cast_whoosh' : 'portal_open', p.x, p.z, 14, was ? 0.35 : 0.5);
    }
    const k = this.out * this.out * (3 - 2 * this.out);
    if (ch) ch.empty = (this.stowed || this.angling) && this.out < 0.5;
    const arms = ch?.arms ?? [];
    for (const arm of arms) {
      const own = (arm.userData.own ??= arm.scale.x) as number;
      arm.scale.setScalar(own * Math.max(0.001, k));
      arm.visible = shown && this.out > 0.01;
    }
    // (Open as it goes through, and shut behind it.)
    const open = this.stowed && shown && this.out > 0 && this.out < 1 && !cut && this.hero.root.visible ? Math.sin(Math.PI * Math.min(1, 0.25 + this.out * 0.6)) : 0;
    const at = this.book && !arms.length ? [this.book.group] : arms;
    for (let i = 0; i < Math.max(at.length, this.slits.length); i++) {
      if (!at[i] || open <= 0) {
        if (this.slits[i]) this.slits[i].obj.visible = false;
        continue;
      }
      const slit = (this.slits[i] ??= new Portal(false));
      if (!slit.obj.parent) this.scene.add(slit.obj);
      slit.obj.visible = true;
      // (Across the way it points, so that it comes up out of the middle of it.)
      at[i].updateWorldMatrix(true, false);
      const from = at[i].getWorldPosition(this.tmp);
      const way = this.tmp2.set(0, 1, 0).transformDirection(at[i].matrixWorld);
      if (this.book) way.set(Math.sin(p.yaw), 0.4, Math.cos(p.yaw));
      slit.show({ x: from.x, y: from.y, z: from.z, nx: way.x, ny: way.y, nz: way.z, r: 0.42, open, power: 0.8, color: this.tipColor, marks: 0 }, this.clock, this.camera);
      if (dt > 0) for (let n = 0; n < 2; n++) this.particles.emit({ x: from.x + way.x * 0.5 * n, y: from.y + way.y * 0.5 * n, z: from.z + way.z * 0.5 * n, spread: 1.6, life: 0.3, size: 0.16, color: '#ffffff', fadeTo: this.tipColor, gravity: 0, drag: 3 });
    }
  }

  /** The grimoire floats at your left shoulder on a spring: open in a fight, shut and tucked behind you in town, swung
      out in front as you cast. Its page turns with each cast, and it whirls round for a page storm. */
  private bookOpen = 0;
  private drawBook(sim: Sim, scale: number, dt: number) {
    const b = this.book!;
    const p = sim.player;
    const hs = this.heroState;
    // (In a move that puts the book in your hand, or makes something else of it, it isn't at your shoulder too.)
    b.group.visible = this.hero.root.visible && p.down === 0 && !yourCut(sim)?.bare && !p.bed && this.out > 0.01;
    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);
    const lx = Math.cos(p.yaw);
    const lz = -Math.sin(p.yaw);
    const fighting = !!sim.battle;
    const casting = p.casting > 0;
    const bob = Math.sin(this.clock * 2.1) * 0.08;
    // Out past the shoulder: the open book is wider than the head, and its pages spread toward it.
    // (And further out by as much as you're broader than most.)
    const ch = this.hero.ch;
    if (this.bookOut === null) {
      const [l, r] = ['upperarml', 'upperarmr'].map((n) => ch?.root.getObjectByName(n));
      this.bookOut = l && r ? Math.min(0.6, Math.max(0, (l.getWorldPosition(this.tmp).distanceTo(r.getWorldPosition(this.tmp2)) / Math.max(0.01, scale) - 0.75) * 0.9)) : 0;
    }
    const side = (fighting ? 1.3 : 1.1) + this.bookOut;
    const [fwd, up] = fighting ? [0.25, 1.75 + bob] : [0, 1.6 + bob * 0.5];
    // Over the left hand, when it's being read from.
    const on = ch?.reading ?? 0;
    const want = this.tmp.set(p.x + (lx * side + fx * fwd) * scale, p.y + up * scale, p.z + (lz * side + fz * fwd) * scale);
    const step = Math.min(dt, 0.05);
    if (!this.bookPlaced || this.bookPos.distanceTo(want) > 6 || p.travel) {
      this.bookPos.copy(want);
      this.bookVel.set(0, 0, 0);
      this.bookPlaced = true;
    } else {
      this.bookVel.addScaledVector(this.tmp2.copy(want).sub(this.bookPos), 81 * step).multiplyScalar(Math.max(0, 1 - 9 * step) * (1 - on));
      this.bookPos.addScaledVector(this.bookVel, step);
      // The spring lags as you walk, and turning swings it across from one side to the other: keep it out of a ring
      // around the head and hat (from the shoulders up), so it goes round them, never through.
      const head = this.heroHead === undefined ? (this.heroHead = this.hero.root.getObjectByName('head') ?? null) : this.heroHead;
      const hx = head ? head.getWorldPosition(this.tmp2).x : p.x;
      const hz = head ? this.tmp2.z : p.z;
      if (on < 0.5 && this.bookPos.y > p.y + 1.0 * scale) {
        const clear = 1.05 * scale;
        let dx = this.bookPos.x - hx;
        let dz = this.bookPos.z - hz;
        let d = Math.hypot(dx, dz);
        if (d < clear) {
          if (d < 1e-3) [dx, dz, d] = [want.x - hx, want.z - hz, Math.max(1e-3, Math.hypot(want.x - hx, want.z - hz))];
          const nx = dx / d;
          const nz = dz / d;
          this.bookPos.x = hx + nx * clear;
          this.bookPos.z = hz + nz * clear;
          // Lose the push inward, keep the slide around.
          const inward = this.bookVel.x * nx + this.bookVel.z * nz;
          if (inward < 0) {
            this.bookVel.x -= inward * nx;
            this.bookVel.z -= inward * nz;
          }
        }
      }
    }
    if (on > 0.01 && !p.travel) {
      const hand = (this.heroLeft ??= this.hero.root.getObjectByName('handslotl') ?? null);
      if (hand) {
        hand.getWorldPosition(this.tmp2);
        this.tmp2.x += (fx * 0.14 + lx * 0.06) * scale;
        this.tmp2.y += (0.34 + bob * 0.35) * scale;
        this.tmp2.z += (fz * 0.14 + lz * 0.06) * scale;
        this.bookPos.lerp(this.tmp2, on > 0.98 ? 1 : 1 - Math.pow(1 - on, step * 30));
      }
    }
    b.group.position.copy(this.bookPos);
    b.group.scale.setScalar((this.newBody ? 0.7 : 1) * scale * (1.15 - 0.4 * on) * Math.max(0.05, this.out));
    hs.spin = Math.max(0, hs.spin - dt * 2);
    const whirl = hs.spin > 0 ? (1 - hs.spin) * (1 - hs.spin) * Math.PI * 4 : 0;
    b.group.rotation.order = 'YXZ';
    b.group.rotation.set(-0.5 + Math.sin(this.clock * 1.3) * 0.05, p.yaw + whirl + Math.sin(this.clock * 0.9) * 0.12, Math.sin(this.clock * 1.7) * 0.08);
    this.bookOpen += ((fighting || casting ? 1 : 0.4) - this.bookOpen) * Math.min(1, 5 * dt);
    hs.flip = Math.min(1, hs.flip + dt / 0.3);
    b.setOpen(this.bookOpen, hs.flip * hs.flip * (3 - 2 * hs.flip));
    b.rings[0].rotation.y += dt * 1.5;
    b.rings[1].rotation.y -= dt * 2.3;
    for (const r of b.rings) r.visible = this.bookOpen > 0.4;
    b.ringMat.opacity = 0.25 + 0.45 * this.bookOpen + hs.castGlow * 0.3;
    // A glittering of loose magic about it.
    if (dt > 0 && this.bookOpen > 0.5 && Math.random() < dt * 6) this.particles.emit({ x: this.bookPos.x, y: this.bookPos.y + 0.1, z: this.bookPos.z, vy: 0.6, spread: 0.35, life: 0.7, size: 0.14, color: '#ffffff', fadeTo: this.bookGlow, drag: 1 });
  }

  /** Magacia's portal wakes as you step through it (spinning faster, burning brighter, drawing everything in); over a
      fight, the one you drop out of tears open in the sky and closes again once you've landed. */
  private drawGates(sim: Sim, dt: number) {
    const g = sim.gate;
    const P = this.particles;
    const hp = this.hubPortal;
    if (hp && g && !g.sky) {
      const power = g.power;
      hp.seam.emissiveIntensity = 0.8 + power * 2.2 + Math.sin(this.clock * 2.4) * 0.15;
      // (A school at a time, round it, till all eight are lit: and then it clears, and there's the place.)
      hp.gems.forEach((m, i) => (m.emissiveIntensity = 0.3 + 2.4 * smooth01(power * 9 - i)));
      this.hubGate ??= new Portal(false);
      if (!this.hubGate.obj.parent) this.scene.add(this.hubGate.obj);
      if (g.to && this.bound !== g.to) {
        this.bound = g.to;
        const there = paletteOf(g.to as Arena);
        this.there = { high: there.skyTop, low: there.horizon, land: `#${new THREE.Color(there.groundA).multiplyScalar(0.55).getHexString()}`, towers: false };
      }
      this.hubGate.show({ x: g.x, y: g.y, z: g.z, nx: Math.sin(g.yaw), ny: 0, nz: Math.cos(g.yaw), r: 1.56 + 0.05 * power, open: this.cellar?.opened ?? 1, power: 0.12 + 0.75 * power, color: this.tipColor, clear: g.to ? smooth01((power - 0.35) / 0.5) : 0, vista: this.there, marks: 0 }, this.clock, this.camera);
      if (g && power > 0.05 && dt > 0) {
        const c = Math.cos(g.yaw);
        const sn = Math.sin(g.yaw);
        const n = Math.floor(power * 70 * dt + Math.random());
        for (let i = 0; i < n; i++) {
          // Motes spiral in across its face.
          const a = Math.random() * Math.PI * 2;
          const r = 2.4 + Math.random() * 1.6;
          const lx = Math.cos(a) * r;
          const ly = Math.sin(a) * r;
          const k = 1 / 0.5;
          const ux = -lx * k - ly * 0.9;
          const uy = -ly * k + lx * 0.9;
          P.emit({ x: g.x + lx * c, y: g.y + ly, z: g.z - lx * sn, vx: ux * c, vy: uy, vz: -ux * sn, life: 0.5, size: 0.24, color: '#ffffff', fadeTo: '#9b6bff' });
        }
        const p = sim.player;
        if (p.travel?.kind === 'out' && p.travel.t < PULL_TIME) {
          // And you come apart into sparkles as it draws you in.
          const hx = p.x;
          const hy = p.y + 1;
          const hz = p.z;
          for (let i = 0; i < 3; i++) P.emit({ x: hx, y: hy, z: hz, vx: (g.x - hx) * 2, vy: (g.y - hy) * 2, vz: (g.z - hz) * 2, spread: 1.2, life: 0.45, size: 0.3, color: '#ffffff', fadeTo: this.tipColor });
        }
      }
    }
    if (g && g.sky) {
      const sg = (this.skyGate ??= new Portal());
      if (!sg.obj.parent) this.scene.add(sg.obj);
      if (!this.gateLive) {
        // Each one tears open with a flash.
        this.gateLive = true;
        this.light.flash(g.x, g.y - 2, g.z, '#c9a8ff', 60, 40, 0.8);
        P.burst(g.x, g.y, g.z, 40, 10, { life: 0.8, size: 0.6, color: '#ffffff', fadeTo: '#9b6bff', drag: 2 });
      }
      this.gateOpen = g.closing ? Math.min(this.gateOpen, g.power) : Math.min(1, this.gateOpen + dt * 2.2);
      const k = this.gateOpen * this.gateOpen * (3 - 2 * this.gateOpen);
      sg.obj.visible = k > 0.01;
      // (The first arrival's portal is a great tear in the sky, to be seen from the ground.)
      const wide = 3 * (sim.player.travel?.intro !== undefined ? 3 : 1);
      // (It works harder and harder as you come down it, and lets go as you're through.)
      const trS = sim.player.travel;
      const down = trS?.kind === 'drop' && trS.intro !== undefined && trS.intro >= INTRO_TIME ? trS.t : 0;
      const surge = down < EMERGE ? (down / EMERGE) ** 2 : Math.exp(-(down - EMERGE) * 3);
      sg.show({ x: g.x, y: g.y, z: g.z, nx: 0, ny: -1, nz: 0, r: wide * (1 + 0.1 * surge), open: k, power: g.closing ? 0.9 : 0.5 + 0.7 * surge, color: this.tipColor }, this.clock, this.camera);
      if (down >= EMERGE && this.gateDown < EMERGE) {
        playSfx('dive', 0.8);
        this.light.flash(g.x, g.y - 3, g.z, '#e6d8ff', 90, 60, 0.7);
        for (let i = 0; i < 70; i++) {
          const a = i * 2.39996;
          const r = wide * (0.25 + 0.7 * Math.sqrt(Math.random()));
          P.emit({ x: g.x + Math.cos(a) * r, y: g.y - 0.5, z: g.z + Math.sin(a) * r, vx: Math.cos(a) * 7, vy: -10 - Math.random() * 18, vz: Math.sin(a) * 7, spread: 2, life: 1.1, size: 0.9, color: '#ffffff', fadeTo: i % 2 ? this.tipColor : '#9b6bff', drag: 0.7 });
        }
      }
      this.gateDown = down;
      if (dt > 0 && k > 0.2 && sim.player.travel?.kind !== 'up' && Math.random() < dt * 30) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * 2.8 * k;
        P.emit({ x: g.x + Math.cos(a) * r, y: g.y - 0.2, z: g.z + Math.sin(a) * r, vy: -5, spread: 0.5, life: 1.2, size: 0.3, color: '#ffffff', fadeTo: '#9b6bff', drag: 0.5 });
      }
    } else {
      this.gateLive = false;
      if (this.skyGate) this.skyGate.obj.visible = false;
    }
  }

  /** The column of light that draws you up after a fall, and the sparks you come apart into, streaming up it. */
  private drawBeam(sim: Sim, dt: number, fade: number) {
    const p = sim.player;
    const tr = p.travel;
    const on = tr?.kind === 'up';
    // Up fast, held while you go, and gone as the portal shuts.
    const want = on ? Math.min(1, tr.t / 0.3) * (1 - smooth01((tr.t - (BEAM_TIME - 0.5)) / 0.5)) : 0;
    this.beamGlow += (want - this.beamGlow) * Math.min(1, 12 * dt);
    if (!this.beam && want > 0) {
      const group = new THREE.Group();
      const core = beamMaterial('#f4ecff');
      const haze = beamMaterial('#a97bff');
      const tube = (r0: number, r1: number) => new THREE.CylinderGeometry(r1, r0, 1, 28, 1, true).translate(0, 0.5, 0);
      const coreMesh = new THREE.Mesh(tube(0.3, 0.55), core);
      const hazeMesh = new THREE.Mesh(tube(1.1, 2.4), haze);
      coreMesh.renderOrder = hazeMesh.renderOrder = 3;
      group.add(hazeMesh, coreMesh);
      this.scene.add(group);
      this.beam = { group, core, haze };
    }
    const beam = this.beam;
    if (!beam) return;
    beam.group.visible = this.beamGlow > 0.01;
    if (!beam.group.visible || !tr) return;
    const ground = sim.arena.heightAt(tr.x0, tr.z0);
    beam.group.position.set(tr.x0, ground, tr.z0);
    beam.group.scale.set(1 + Math.sin(this.clock * 9) * 0.06, BEAM_GATE + 0.5, 1 + Math.sin(this.clock * 9) * 0.06);
    for (const [m, o] of [
      [beam.core, 0.8],
      [beam.haze, 0.4],
    ] as const) {
      m.uniforms.uOpacity.value = o * this.beamGlow;
      m.uniforms.uTime.value = this.clock;
    }
    if (!on || dt <= 0) return;
    // You come apart from the feet up into sparks that rise into the portal; a few still trail after you're gone.
    const P = this.particles;
    const n = Math.floor((fade < 0.99 ? 30 + 170 * fade : 25) * dt + Math.random());
    const top = ground + BEAM_GATE;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.55 * (1 - 0.6 * fade);
      const y = ground + 0.5 + fade * 1.6 + Math.random() * 2.2;
      const vy = 9 + Math.random() * 7;
      P.emit({ x: tr.x0 + Math.cos(a) * r, y, z: tr.z0 + Math.sin(a) * r, vx: -Math.cos(a) * r * 0.6, vy, vz: -Math.sin(a) * r * 0.6, life: Math.max(0.3, (top - y) / vy), size: 0.18 + Math.random() * 0.2, color: '#ffffff', fadeTo: i % 3 ? '#b48cff' : this.tipColor, drag: 0 });
    }
    if (tr.t - dt < 0.02) {
      // The blow that fells you: a burst of light where you stood.
      P.burst(p.x, ground + 1.2, p.z, 30, 6, { life: 0.5, size: 0.35, color: '#ffffff', fadeTo: '#b48cff', drag: 3 });
      this.light.flash(p.x, ground + 2, p.z, '#d9c2ff', 40, 14, 0.5);
    }
  }

  /** A puff of sparks from the staff (or the grimoire) as a spell goes off. */
  private castSparks(ch: Character, color: THREE.Color) {
    if (this.book) {
      const b = this.bookPos;
      this.particles.burst(b.x, b.y, b.z, 16, 4, { life: 0.4, size: 0.28, color: '#ffffff', fadeTo: color, drag: 4 });
      this.particles.emit({ x: b.x, y: b.y, z: b.z, life: 0.2, size: 2, grow: 1.6, color: '#ffffff', fadeTo: color });
      return;
    }
    if (!ch.tip) return;
    ch.root.updateMatrixWorld(true);
    ch.tip.getWorldPosition(this.tmp);
    this.particles.burst(this.tmp.x, this.tmp.y, this.tmp.z, 14, 4, { life: 0.35, size: 0.3, color: '#ffffff', fadeTo: color, drag: 4 });
    this.particles.emit({ x: this.tmp.x, y: this.tmp.y, z: this.tmp.z, life: 0.18, size: 2.2, grow: 1.6, color: '#ffffff', fadeTo: color });
  }

  /** How many of the names on the King's sword are lit, if he's here. */
  private nines: number | undefined = undefined;
  /** How far up off the ground the water has him: all the way when he's lying in it (`on`), and let down as he gets his feet under him. */
  private afloat(sim: Sim, u: Unit, v: UnitView, on: number, dt: number): number {
    if (!sim.flood) return (v.float = 0);
    const f = (v.float = (v.float ?? 0) + (on - (v.float ?? 0)) * (1 - Math.exp(-(on ? 5 : 9) * dt)));
    return f < 0.01 ? 0 : f * this.flood.lift(sim, u.x, u.z, u.def.scale, u.uid);
  }
  /** Your own last push, while it's going on: whether it is, how far you're still in it after, and how you have yourself. */
  private pushing = false;
  /** How much of the picture its own shot has (0..1). */
  private pushView = 0;
  private pushK = 0;
  private pushed: Stance = blank();
  private pushOff: Stance = blank();
  private drawUnit(sim: Sim, u: Unit, v: UnitView, p: Sim['player'], dt: number, caught?: CutVictim, cutting = false) {
    const cam = this.camera;
    const alive = u.state !== 'dead';
    const dist = Math.hypot(u.x - p.x, u.z - p.z);
    const { body } = v;
    const ch = body.ch;
    body.root.userData.rest = false;
    // (The names on the King's sword go out one at a time.)
    if (ch?.names && this.nines !== undefined) for (let i = 0; i < 9; i++) ch.names[i].visible = i < this.nines;
    if (!alive && u.kept && ch) {
      // (Kept by Winterkeep: stood as the blow left him, in ice; and once that's broken there's nothing of him left.)
      body.root.visible = u.kept > 0;
      body.root.position.set(u.x, u.y, u.z);
      v.deadFor = u.kept < 0 ? v.deadFor + dt : 0;
      if (u.kept < 0) v.state = 'dead';
      body.root.userData.rest = true;
      for (const m of body.flash) {
        m.emissive.set('#7fdcff');
        m.emissiveIntensity = 0.62;
      }
      if (u.kept > 0 && dt > 0 && dist < 30 && Math.random() < dt * 5) this.particles.emit({ x: u.x + (Math.random() - 0.5) * u.def.scale, y: u.y + Math.random() * 2 * u.def.scale, z: u.z + (Math.random() - 0.5) * u.def.scale, vy: -0.4, life: 0.9, size: 0.2, color: '#ffffff', fadeTo: '#8fdcff', gravity: 0.6 });
      return;
    }
    if (!alive) {
      // (Not while something still has hold of him that isn't done with him.)
      v.deadFor = u.sacked ? 9 : caught?.keeps ? Math.min(v.deadFor + dt, 1) : v.deadFor + dt;
      // The fallen lie a while, then sink away.
      const gone = !ch || v.deadFor > 3.2;
      body.root.visible = !gone;
      if (ch && !gone) {
        if (v.state !== 'dead') {
          // (Near enough to be watched, he goes over the way he was hit; one already down only stays there.)
          const watched = dist < WATCHED && !caught && u.air <= 0.3 && !v.floored;
          if (watched) {
            const toYou = (p.x - u.x) * Math.sin(v.yaw) + (p.z - u.z) * Math.cos(v.yaw);
            v.fall = { way: u.uid % 3 === 0 ? 'crumple' : u.uid % 3 === 1 && toYou < dist * 0.5 ? 'spun' : toYou < -dist * 0.4 ? 'crumple' : 'back', t: 0 };
            ch.whole('Idle', 1, true);
          } else if (v.floored === 2 && v.fall) v.fall = { way: 'crumple', t: LANDS.crumple * 0.4 }; // (half-way up: down again)
          else if (!v.fall && !caught?.keeps) { // (what has hold of him sees to how he falls)
            ch.whole(u.uid % 2 ? 'Death_B' : 'Death_A', 0.8, true);
            ch.jolt(-1.6, u.uid % 2 ? 0.5 : -0.5);
          }
          v.floored = Math.min(1, v.floored);
        }
        // (Thrown by a special move, they fly before they lie.)
        // (In water, they float; till they go under.)
        body.root.position.set(u.x, u.y - (u.sunk ?? 0) - Math.max(0, v.deadFor - 2.2) * 1.2 * u.def.scale + (u.air > 0 || caught ? 0 : this.afloat(sim, u, v, 1, dt)), u.z);
        body.root.rotation.x = u.air > 0 ? -Math.min(1.2, u.air * 0.25) : 0;
        body.root.scale.setScalar(v.size);
        // (Felled while a special move still holds them: they stay as it has them till it lets go.)
        ch.stance = caught?.held ? caught.stance ?? null : null;
        if (caught && ch.stance) {
          body.root.rotation.x = 0;
          this.poseCaught(u, v, caught);
        } else if (v.fall) this.layDown(u, v, dt, dist);
        // (Once he's down and lying there, there's nothing more of him to be worked out: he's only to be let sink.)
        if (!caught && u.air <= 0 && v.deadFor > 1.4) body.root.userData.rest = true;
        else ch.update(dt);
        this.struck(body, caught?.struck ?? 0, true);
        // (The blow that fells him lights him up as any other does, and goes out again: he's not to lie there white.)
        if (!caught?.struck) for (const m of body.flash) {
          if (u.flash > 0) m.emissive.set('#ffffff');
          else if (m.userData.lit) m.emissive.copy(this.teamHue[coatOf(u)]);
          else continue;
          m.emissiveIntensity = u.flash > 0 ? 0.85 * Math.min(1, u.flash / 0.14) : TEAM_HUE;
          m.userData.lit = u.flash > 0;
        }
      }
      v.state = 'dead';
      return;
    }
    body.root.visible = true;
    body.root.position.set(u.x, u.y - (u.sunk ?? 0) + (caught ? 0 : this.afloat(sim, u, v, v.floored === 1 && u.air <= 0 ? 1 : 0, dt)), u.z);
    const was = Number.isNaN(v.yaw) ? u.yaw : v.yaw;
    // (Turning takes a moment, not a frame; caught up in a special move, it faces as the script says.)
    if (caught || cutting || (v.fresh && !v.handed) || Number.isNaN(v.yaw)) v.yaw = u.yaw;
    else v.yaw += Math.atan2(Math.sin(u.yaw - v.yaw), Math.cos(u.yaw - v.yaw)) * (1 - Math.exp(-13 * dt));
    body.root.rotation.y = v.yaw + (body.ch?.round ?? 0);
    body.root.rotation.x = 0;
    body.root.scale.setScalar(v.size);
    body.root.rotation.z = 0;
    if (caught) this.poseCaught(u, v, caught);
    if (sim.cut?.foe?.by === u) body.root.position.y += sim.cut.lift;
    // Rolling clear of something: over and up again (0..1).
    const rolls = !caught && (u.roll ?? 0) > 0 && u.air <= 0 && u.down <= 0 ? 1 - u.roll! / ROLL_TIME : 0;
    if (rolls > 0) this.tumble(u, v, rolls, dt);
    v.rolls = rolls;
    if (ch) {
      v.swat = Math.min(1, Math.max(0, (v.swat ?? 0) + (u.pester && !v.floored && !(u.frozen ?? 0) ? dt * 5 : -dt * 7)));
      v.volts = Math.min(1, Math.max(0, (v.volts ?? 0) + (u.shocked && !v.floored ? dt * 14 : -dt * 5)));
      v.knelt = Math.min(1, Math.max(0, (v.knelt ?? 0) + (u.tends ? 1 : u.rook?.kneel ? dt : u.cowed ? dt * 3 : -dt) / 0.9));
      const pour = u.rook?.pour;
      const arms: WeaponKind = u.look === 'you' ? this.weapon : u.rook?.king ? 'sword' : u.rook?.arb || u.look === 'rime' ? 'staff' : 'spear';
      const grip = pour ? holdOf(arms, u.look === 'you' ? this.staffId : undefined) : 'palms';
      if (pour) {
        v.poured ??= { k: 1, s: blank(), off: blank() };
        v.poured.k = 1;
        pouring(grip, pour, this.clock, u.uid, v.poured.s);
      } else if (v.poured && (v.poured.k -= dt / 0.7) <= 0) v.poured = undefined;
      ch.stance = caught?.stance ?? (pour ? v.poured!.s : v.poured && !v.floored ? lettingGo(v.poured.s, v.poured.k * 1.6, v.poured.off) : rolls > 0 && !v.floored ? rolling(rolls) : v.volts > 0.01 && !v.floored ? convulsing(this.clock, u.uid, v.volts) : v.swat > 0.01 && !v.floored ? swatting(this.clock, u.uid, v.swat) : v.knelt > 0.005 ? (u.tends ? tending(v.knelt, this.clock + u.uid * 1.7) : kneeling(v.knelt)) : null);
      // (Hands free, to see to somebody.)
      const bare = !!caught?.bare || !!u.tends || (!!pour && u.look === 'you' && emptyHanded(arms, this.staffId));
      if (v.bare !== bare) {
        v.bare = bare;
        // (A soldier's arms are drawn in one with him, carried on these two bones: shrunk to nothing, so are they.)
        for (const n of ['handslotr', 'handslotl']) ch.root.getObjectByName(n)?.scale.setScalar(v.bare ? 1e-4 : 1);
      }
      if (v.state === 'dead') {
        v.deadFor = 0;
        v.floored = 0;
        v.fall = null;
        ch.release();
      }
      const kind = u.def.kind;
      /** Its own blow still going through. */
      const swinging = this.clock < v.strikeAt + FOLLOW_THROUGH;
      // Knocked flat (or thrown, and down in a heap): on its back, then up again.
      const flat = u.down > 0 || u.air > 0.5;
      if (flat && v.floored === 0) {
        // (Off its feet where it stood, it goes down; out of the air, it's down already.)
        // (Hurt, and being seen to: laid out flat; or well enough to sit up for it.)
        if (u.down > WOUNDED / 2) ch.whole(u.sits ? 'Sit_Floor_Idle' : 'Death_A', u.sits ? 4 : 0.05, true);
        else if (u.air > 0.5 || v.state === '') ch.whole('Lie_Idle', 1, true);
        else if (dist < WATCHED && !caught && !u.rook?.kneel) {
          // (Standing, as far as the clips know: all the rest of it's in how he's set.)
          ch.whole('Idle', 1, true);
          v.fall = { way: 'back', t: 0 };
        } else ch.whole('Lie_Down', 0.4, true);
        v.floored = 1;
      } else if (v.floored === 1 && u.air <= 0 && u.down < RISES) {
        // (Out of the air he lay as the clip has it, and it's the clip that has him up again.)
        if (v.fall) ch.release();
        else ch.whole('Lie_StandUp', Math.max(0.3, u.down), false);
        v.floored = 2;
      } else if (v.floored === 2 && u.down <= 0) {
        v.floored = 0;
        v.fall = null;
      }
      // (Thrown about, or taken hold of, on the way down: that's the whole of it.)
      if (v.fall && (caught || u.air > 0.5 || !v.floored)) v.fall = null;
      if (v.fall) this.layDown(u, v, dt, dist);
      if (v.floored) {
        // (Nothing else shows while it's down.)
      } else if (u.state === 'windup' && !pour && (u.blows !== v.blows || v.state !== 'windup')) {
        const a = ATTACK[kind];
        // (From now to the blow landing: a quick one is quicker, a heavy one slower.)
        const windup = Math.max(0.2, Math.min(u.timer, 2));
        const turn = v.swings++ + u.uid;
        let clip = thrown(u, turn);
        if (u.rook?.arb || u.rook?.king) clip = ARBITER_BLOWS[u.swing] ?? ARBITER_BLOWS[3];
        else if (u.rook) clip = ROOK_BLOWS[u.swing] ?? ROOK_BLOWS[0];
        // Feet planted (or the whole of him in it, for a heavy one), the body goes into the blow; stepping in, just the
        // arms. The blade meets its mark as the blow lands, and then carries on through at the clip's own pace.
        const mine = u.rook ? (u.rook.king ? KING_CUTS : u.rook.arb ? ARBITER_CUTS : ROOK_CUTS)[u.swing] : undefined;
        const ours = u.rook || dist > WATCHED ? undefined : FOE_BLOWS[kind]?.[u.swing] ?? FOE_BLOWS[kind]?.[0];
        const blow = mine ?? ours?.[turn % ours.length];
        if (blow) ch.cut(blow, windup, 1, true);
        else ch.strike(clip, windup, HIT_AT[clip] ?? a.hit, a.whole || u.swing === 2 || !u.moving);
        v.strikeAt = u.def.ranged ? -9 : this.clock + windup;
        if (dt > 0) this.sound(u.def.ranged ? (kind === 'archer' ? 'bow' : 'cast_whoosh') : a.whole || u.swing === 2 ? 'swing_heavy' : 'swing', u.x, u.z, 18, 0.7);
      } else if (u.guard > v.guard + 0.05) {
        // Caught it: the blow lands on shield (or blade), and a clang of sparks where it met.
        if (dist < WATCHED) ch.cut('foe.caught');
        else ch.whole('Block_Hit', 0.4);
        ch.jolt(-0.6);
        if (dt > 0 && dist < 40) this.clash(u, true);
      } else if (u.dodge > 0 && v.dodge <= 0) {
        // A hop out of the way: back, or to one side, as it's going.
        const fwd = u.dodgeX * Math.sin(u.yaw) + u.dodgeZ * Math.cos(u.yaw);
        const left = u.dodgeX * Math.cos(u.yaw) - u.dodgeZ * Math.sin(u.yaw);
        // (A real one, near enough to be watched: off the ground, and stretched out along the way he's going.)
        if (dist < WATCHED) {
          v.hop = { ahead: fwd, left };
          ch.stride();
        } else ch.whole(Math.abs(fwd) >= Math.abs(left) ? (fwd < 0 ? 'Dodge_Backward' : 'Dodge_Forward') : left > 0 ? 'Dodge_Left' : 'Dodge_Right', 0.4);
      } else if (u.flash > v.flash + 0.05 && u.state !== 'windup') {
        // Struck: rocked back (not the same way every time).
        // (Whoever's a head taller than a man doubles up over it, or hardly notices.)
        if (dist < WATCHED && (!u.rook || !ch.busy())) ch.cut(`foe.reel${v.hits++ % 3 as 0 | 1 | 2}`);
        else ch.whole(v.hits++ % 2 ? 'Hit_B' : 'Hit_A', 0.35);
        // (Rocked by it, not only shown the clip of it: the spine takes the knock and settles.)
        ch.jolt(-1.1, v.hits % 2 ? 0.6 : -0.6);
        if (dt > 0 && dist < 40) this.clash(u, false);
      } else if (u.brace > 0 && v.brace <= 0 && !swinging) {
        // Sees it coming: guard up, and held there until it lands. (Once his own blow has gone through, not before.)
        ch.whole('Blocking', u.brace + 0.2, true);
      } else if (u.brace <= 0 && v.brace > 0 && u.guard <= 0) ch.release();
      else if (u.cheer > 0 && v.cheer <= 0 && !ch.busy()) ch.gesture('Cheer', 0.9);
      if (v.hop && (u.dodge <= 0 || v.floored || caught)) v.hop = null;
      ch.dash = v.hop ? lunging(v.hop.ahead, v.hop.left, 1 - u.dodge / HOP) : null;
      if (v.hop) body.root.position.y += HOPS * v.size * Math.sin(Math.PI * Math.min(1, u.dodge / HOP));
      // Its feet: forward as a rule; but squared up to a foe and stepping round him, or giving ground, it goes sideways
      // or backwards without turning its back.
      const speed = u.moving ? Math.hypot(u.vx, u.vz) : 0;
      let dir: 'back' | 'left' | 'right' | undefined;
      if (speed > 0.4) {
        const fwd = (u.vx * Math.sin(u.yaw) + u.vz * Math.cos(u.yaw)) / speed;
        const left = (u.vx * Math.cos(u.yaw) - u.vz * Math.sin(u.yaw)) / speed;
        if (fwd < -0.5) dir = 'back';
        else if (Math.abs(left) > 0.75) dir = left > 0 ? 'left' : 'right';
      }
      const foe = u.target;
      const engaged = !u.def.ranged && foe && (foe === 'player' ? dist < 9 : (foe.x - u.x) * (foe.x - u.x) + (foe.z - u.z) * (foe.z - u.z) < 64);
      ch.locomote(speed, false, { dir, idle: engaged && !u.rook ? ON_GUARD[kind] : undefined });
      // (Those right by you have the use of their feet, too: they pull up, plant to turn, and step round. See footwork.ts.)
      if (caught || cutting || v.floored || !this.nearest.has(u.uid)) ch.motion = null;
      else {
        const m = (ch.motion ??= { ahead: 0, left: 0, up: 0, ground: true, turning: 0 });
        const [sin, cos] = speed > 0 ? [Math.sin(v.yaw), Math.cos(v.yaw)] : [0, 0];
        [m.ahead, m.left] = [u.vx * sin + u.vz * cos, u.vx * cos - u.vz * sin];
        [m.up, m.ground] = [u.vy, u.air < 0.05];
        if (dt > 0) m.turning = Math.atan2(Math.sin(v.yaw - was), Math.cos(v.yaw - was)) / dt;
      }
      ch.land = ch.motion && sim.arena.slopeAt ? sim.arena : null;
      // Only the nearest few are animated every frame: the rest of those close by every other one (half on each frame),
      // and on the frame between a figure is only moved along, posed as it was (see sweep). Further off, every third
      // frame; across the field, or behind you, every sixth.
      v.pendingDt += dt;
      const every = caught || cutting || pour || v.fresh || this.introWeight > 0 ? 1 : body.root.userData.unseen ? 6 : this.nearest.has(u.uid) ? 1 : dist < 26 ? 2 : dist < 60 ? 3 : 6;
      // (A statue's posed once.)
      const carved = u.statue && !v.fresh;
      v.fresh = false;
      const theirs = sim.cut?.foe?.by === u ? sim.cut : null;
      if (theirs) ch.gait = theirs.gait ?? null;
      else if (sim.cut?.friend?.u === u) ch.gait = sim.cut.friend.gait;
      else if (ch.gait) ch.gait = null;
      if (!carved && (this.frameNo + u.uid) % every === 0) {
        // (Nor is it worth keeping each foot where it's down, and a fist a hand's breadth off a hip, for whoever's a thumbnail high.)
        ch.far = every > 1 && dist > 11;
        ch.update(v.pendingDt);
        v.pendingDt = 0;
        if (pour) this.leaves(ch, grip, v.yaw, v.size, (pour.at ??= { x: u.x, y: u.y + 1.45, z: u.z }));
        if (theirs) this.foeHands(theirs.foe!, theirs, v);
      } else body.root.userData.rest = true;
      // Close by, a blade going through its blow leaves a streak in the air along its way: the swing is seen as one
      // movement, there and through, however small the figure is on the screen.
      if (ch.hand && dt > 0 && dist < 18 && !v.floored && this.clock > v.strikeAt - STREAK[0] && this.clock < v.strikeAt + STREAK[1]) {
        ch.hand.updateWorldMatrix(true, false);
        const e = ch.hand.matrixWorld.elements;
        const k = (0.95 * v.size) / (Math.hypot(e[4], e[5], e[6]) || 1);
        const tint = u.team === 0 ? '#8fc4ff' : '#ff9a86';
        const tx = e[12] + e[4] * k;
        const ty = e[13] + e[5] * k;
        const tz = e[14] + e[6] * k;
        // (Filled in from where its point was a moment ago, so a fast blade draws a line and not a row of dots.)
        const joined = v.tip && this.clock - v.tipAt < 0.08;
        const n = joined ? 4 : 1;
        for (let i = 1; i <= n; i++) {
          const f = i / n;
          const px = joined ? v.tip![0] + (tx - v.tip![0]) * f : tx;
          const py = joined ? v.tip![1] + (ty - v.tip![1]) * f : ty;
          const pz = joined ? v.tip![2] + (tz - v.tip![2]) * f : tz;
          this.particles.emit({ x: px, y: py, z: pz, life: 0.18, size: 0.36 * v.size, grow: 0.25, color: '#ffffff', fadeTo: tint, alpha: 0.8, drag: 0 });
        }
        (v.tip ??= [0, 0, 0])[0] = tx;
        v.tip[1] = ty;
        v.tip[2] = tz;
        v.tipAt = this.clock;
      }
      // (Soldiers' shadows are the soft spots drawn under them all at once: see crowd.ts.)
      if (ch.casters[0]?.castShadow) for (const m of ch.casters) m.castShadow = false;
    } else if (body.rig) {
      const rig = body.rig;
      const step = u.moving ? Math.abs(Math.sin(this.clock * 10 + u.uid)) : 0;
      rig.body.position.y = step * 0.14;
      const wind = u.state === 'windup';
      rig.body.rotation.x = wind ? -0.25 : u.state === 'recover' && u.timer > u.def.rate - 0.2 ? 0.35 : 0;
      rig.arm.rotation.x = wind ? -2.2 : u.state === 'recover' && u.timer > u.def.rate - 0.25 ? 1.1 : u.moving ? Math.sin(this.clock * 10 + u.uid) * 0.4 : 0;
    }
    v.state = u.state;
    v.flash = u.flash;
    v.guard = u.guard;
    v.blows = u.blows;
    // (A guard he hasn't raised yet, his own swing not being done, is still to raise.)
    v.brace = u.brace > 0 && v.brace <= 0 && this.clock < v.strikeAt + FOLLOW_THROUGH ? 0 : u.brace;
    v.dodge = u.dodge;
    v.cheer = u.cheer;
    // One of theirs winding up a blow at you glows a warning (the rest of the war doesn't flicker with it).
    const warn = !caught && u.state === 'windup' && u.team === 1 && !u.rook?.king && (u.target === 'player' || u.def.kind === 'boss');
    const coat = coatOf(u);
    // (A change of coat washes over him; one just brought out has it on already.)
    const wash = v.coat === undefined ? 1 : 1 - Math.exp(-7 * dt);
    const plain = !u.rook && !u.look && !u.sworn && !u.warden && !u.figure && u.def.kind !== 'boss';
    const figure = (u.figure ?? (u.def.kind === 'boss' ? this.contract?.hunt : undefined))?.model;
    v.coat = coat;
    for (const m of body.flash) {
      if (plain && m.userData.dye) (m.userData.dye as { value: THREE.Color }).value.lerp(this.teamColors[coat], wash);
      const fade = m.userData.fade as { value: number } | undefined;
      if (fade) fade.value += ((plain ? fadeOf(sideOf(u), coat) : coat === 2 ? fadeOf(0, 2) : 0) - fade.value) * wash;
      if (u.stone) m.color.set('#6c6e74');
      if (caught?.iced) m.emissive.set('#7fdcff');
      else if (caught?.silver) m.emissive.set('#b4cdf5');
      else if (u.flash > 0) m.emissive.set('#ffffff');
      else if (warn) m.emissive.set('#ff8a00');
      else if (u.sworn) m.emissive.set('#ffb84a'); // (made of light)
      else if (u.look) m.emissive.set(LOOK_GLOW[u.look]);
      else if (u.stone) m.emissive.set('#8b8d92');
      else if (u.torch) m.emissive.set('#ff8a2a');
      else if (u.warden && !u.slow && !u.burn) m.emissive.set('#ffd36a');
      else if (u.shocked) m.emissive.set('#5fd0ff');
      else if (u.slow > 0 && !u.sunk) m.emissive.set('#3aa8ff');
      else if (u.burn > 0) m.emissive.set('#ff5a10');
      else if (u.strung) m.emissive.set('#ff5d8f');
      else if (u.rook) m.emissive.set(u.rook.king === 'lorne' ? '#fff0c8' : u.rook.arb || u.rook.king ? '#ffb84a' : '#7a4cff');
      // (One with a body of its own is seen in its own colours: there's nobody it could be taken for.)
      else if (figure && (ownBody(figure) || (figure === 'karrow' && isTrying()))) {
        m.emissive.set('#241d2c');
        m.color.setScalar(1.45);
      } else if (figure === 'karrow') {
        // (Dark, in dark places: lit enough to see what it is, and less of the red, that hid its bones and its gold.)
        m.emissive.set('#8c2050');
        m.color.setScalar(2.3);
      }
      else if (figure === 'frostGolem') {
        // (Ice, and not pink.)
        m.emissive.set('#0f4a78');
        m.color.setScalar(1.1);
      }
      else m.emissive.copy(this.teamHue[coat]); // (a wash of the same colour: blue for yours, red for theirs)
      // (A blow landing is a quick pale flash that dies away, not a body gone red.)
      m.emissiveIntensity = u.shocked && u.state !== 'dead' ? 0.12 + 0.5 * Math.abs(Math.sin(this.clock * 31 + u.uid) * Math.sin(this.clock * 11 + u.uid * 2)) : caught?.iced ? 0.8 : caught?.silver ? 0.75 : u.flash > 0 ? 0.85 * Math.min(1, u.flash / 0.14) : warn ? 0.3 + 0.2 * Math.sin(this.clock * 20) : u.look === 'faded' || u.look === 'blank' ? 0.8 : u.strung ? 0.34 + 0.1 * Math.sin(this.clock * 6) : u.stone ? 0.34 : u.sworn ? 0.2 + 0.05 * Math.sin(this.clock * 3) : (u.slow > 0 && !u.sunk) || u.burn > 0 ? 0.3 : u.rook ? (besideYou(u) ? 0.16 + 0.06 * Math.sin(this.clock * 3) : 0.03) : TEAM_HUE;
    }
    this.struck(body, caught?.struck ?? 0);
    // A torch, held up where it can be seen.
    if (u.torch && !u.look && u.state !== 'dead') for (let n = Math.floor(dt * 45 + Math.random()); n > 0; n--) this.particles.emit({ x: u.x + Math.cos(u.yaw) * 0.5, y: u.y + 2, z: u.z - Math.sin(u.yaw) * 0.5, vy: 2.2, spread: 0.22, life: 0.5, size: 0.62, grow: 0.3, color: '#ffd67a', fadeTo: '#ff4a10', alpha: 0.95, drag: 1.2 });
    // Burning and frozen foes show it.
    if (dt > 0 && dist < 40) {
      if (u.burn > 0 && Math.random() < dt * 14)
        this.particles.emit({ x: u.x + (Math.random() - 0.5) * 0.8 * u.def.scale, y: u.y + Math.random() * 1.6 * u.def.scale, z: u.z + (Math.random() - 0.5) * 0.8 * u.def.scale, vy: 2, life: 0.5, size: 0.4, color: '#ffd27a', fadeTo: '#d8301a', gravity: -2 });
      if ((u.wet ?? 0) > 0 && Math.random() < dt * 9)
        this.particles.emit({ x: u.x + (Math.random() - 0.5) * 0.9 * u.def.scale, y: u.y + (0.5 + Math.random() * 1.4) * u.def.scale, z: u.z + (Math.random() - 0.5) * 0.9 * u.def.scale, life: 0.5, size: 0.17, color: '#d8f4ff', fadeTo: '#3a9ad8', gravity: 9 });
      if (u.shocked && Math.random() < dt * 12)
        this.particles.emit({ x: u.x + (Math.random() - 0.5) * u.def.scale, y: u.y + (0.3 + Math.random() * 1.5) * u.def.scale, z: u.z + (Math.random() - 0.5) * u.def.scale, vx: (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 3, vz: (Math.random() - 0.5) * 5, life: 0.35, size: 0.16, color: '#ffffff', fadeTo: '#4fc8ff', gravity: 12 });
      if (u.slow > 0 && !u.sunk && Math.random() < dt * 6)
        this.particles.emit({ x: u.x + (Math.random() - 0.5) * u.def.scale, y: u.y + Math.random() * 1.8 * u.def.scale, z: u.z + (Math.random() - 0.5) * u.def.scale, life: 0.7, size: 0.22, color: '#ffffff', fadeTo: '#6fd3ff', gravity: 1 });
    }
    // (Rook beside you, picked out from your soldiers: the storm comes off them.)
    if (besideYou(u) && dist < 45 && Math.random() < dt * 16)
      this.particles.emit({ x: u.x + (Math.random() - 0.5) * 0.9, y: u.y + 0.3 + Math.random() * 1.7, z: u.z + (Math.random() - 0.5) * 0.9, vy: 1.4, life: 0.6, size: 0.24, color: '#ffffff', fadeTo: ROOK_LOOK.tip, gravity: -1 });
    // Health bar over the head, facing the camera; hidden far away so the field stays readable.
    // (Whoever you're on has theirs with their name: see plate.ts.)
    if (dist <= (besideYou(u) ? 40 : 26) && !this.marked.some((m) => m.u === u) && (u.hp < u.maxHp || besideYou(u)) && (!u.rook || besideYou(u)) && !cutting && this.bars.n < BARS_MAX) {
      const b = this.bars;
      const f = Math.max(0.02, u.hp / u.maxHp);
      const at = this.barP.set(u.x, u.y - (u.sunk ?? 0) + tallness(u) + 0.3, u.z);
      // (No bigger on the screen than it is from BAR_NEAR: with the camera close in, one over somebody passing in front of it was a plank.)
      const size = (u.def.kind === 'boss' ? 3 : u.rook ? 1.7 : 1.1) * Math.min(1, at.distanceTo(cam.position) / BAR_NEAR);
      b.back.setMatrixAt(b.n++, this.barM.compose(at, cam.quaternion, this.barS.set(size, size, size)));
      // (The fill: a touch nearer the eye than its back, and shrunk towards its left end.)
      this.tmp2.set((-(1 - f) / 2) * size, 0, 0.01 * size).applyQuaternion(cam.quaternion).add(at);
      b.fill[u.team].setMatrixAt(b.fills[u.team]++, this.barM.compose(this.tmp2, cam.quaternion, this.barS.set(size * f, size, size)));
    }
  }

  /** Whether something stands in the way of the opening shot: near the line from the lens to the fight it's on, and
      short of it. */
  private inShot(eye: THREE.Vector3, at: THREE.Vector3, r: THREE.Vector3): boolean {
    const dx = at.x - eye.x;
    const dz = at.z - eye.z;
    const len = Math.hypot(dx, dz) || 1;
    const along = ((r.x - eye.x) * dx + (r.z - eye.z) * dz) / len;
    if (along < 0 || along > len - 0.6) return false;
    return Math.abs((r.x - eye.x) * dz - (r.z - eye.z) * dx) / len < 1.1;
  }

  /** Where a blow lands on someone (just in front of their chest, where they face): sparks off a parry, or a puff and a
      flicker of red off a hit. */
  private clash(u: Unit, parried: boolean) {
    const s = u.def.scale;
    const x = u.x + Math.sin(u.yaw) * 0.5 * s;
    const y = u.y + 1.25 * s;
    const z = u.z + Math.cos(u.yaw) * 0.5 * s;
    this.sound(parried ? 'block' : 'hit', u.x, u.z, parried ? 24 : 18, parried ? 1 : 0.7);
    if (parried) {
      this.particles.burst(x, y, z, 12, 6, { life: 0.28, size: 0.12, color: '#fffbe0', fadeTo: '#ffa828', drag: 2, gravity: 6 });
      this.particles.emit({ x, y, z, life: 0.1, size: 1.1, grow: 1.4, color: '#fff3c4', fadeTo: '#ffb040' });
      if (Math.hypot(x - this.camera.position.x, z - this.camera.position.z) < 22) this.light.flash(x, y, z, '#ffd27a', 8, 4, 0.12);
    } else {
      this.particles.burst(x, y, z, 7, 3, { life: 0.3, size: 0.2, color: '#ffffff', fadeTo: '#d8483a', drag: 4 });
    }
  }

  /** Someone caught in a special move: laid out, turned head over heels (about their middle), shrunk, as it says. */
  /** Head over heels, this far through it (see roll.ts): turned about his middle, near enough, as he goes along. */
  private tumble(u: Unit, v: UnitView, k: number, dt: number) {
    const root = v.body.root;
    const { turn, up, ahead } = tumbling(k);
    root.rotation.x = turn;
    root.position.y += up * u.def.scale;
    root.position.x += Math.sin(v.yaw) * ahead * u.def.scale;
    root.position.z += Math.cos(v.yaw) * ahead * u.def.scale;
    if (dt <= 0) return;
    const was = v.rolls ?? 0;
    if (was === 0) this.sound('swing', u.x, u.z, 16, 0.45);
    // The dust off the ground, as his back meets it and as his feet do.
    for (const at of [0.32, 0.78])
      if (was < at && k >= at) for (let i = 0; i < 5; i++) this.particles.emit({ x: u.x + (Math.random() - 0.5) * 0.7, y: u.y + 0.15, z: u.z + (Math.random() - 0.5) * 0.7, spread: 1.4, life: 0.7, size: 0.55, grow: 1.8, color: '#cbbfa8', alpha: 0.35, gravity: -0.4, drag: 2.5, glow: false });
  }

  /** Knocked off his feet, or killed: tipped over about them as falls.ts says, and up again if he's to get up. */
  private layDown(u: Unit, v: UnitView, dt: number, dist: number) {
    const { root, ch } = v.body;
    const f = v.fall!;
    const was = f.t;
    f.t += dt;
    const at: Fallen = v.floored === 2 ? rising(1 - Math.max(0, u.down) / RISES, ch!.acted) : falling(f.way, f.t, ch!.acted);
    const s = v.size;
    root.rotation.set(at.tilt, v.yaw + at.turn, 0, 'YXZ');
    root.position.y += at.up * s;
    ch!.raised = at.up * s;
    root.position.x += Math.sin(v.yaw + at.turn) * at.along * s;
    root.position.z += Math.cos(v.yaw + at.turn) * at.along * s;
    ch!.stance = at.stance;
    const lands = LANDS[f.way];
    if (dt > 0 && dist < 18 && was < lands && f.t >= lands) {
      const way = f.way === 'back' ? -0.7 : 0.7;
      const [sx, sz] = [u.x + Math.sin(v.yaw + at.turn) * way * s, u.z + Math.cos(v.yaw + at.turn) * way * s];
      for (let i = 0; i < 6; i++) this.particles.emit({ x: sx + (Math.random() - 0.5) * 1.1, y: u.y + 0.12, z: sz + (Math.random() - 0.5) * 1.1, vy: 0.5, spread: 1.5, life: 0.6, size: 0.5, grow: 1.8, color: '#cbbfa8', alpha: 0.34, drag: 2.6, glow: false });
    }
  }

  /** A boss whose scene it is, as their script has its caster: told to `drawUnit` as if they were caught in it. */
  private foeCaster(cut: Cut): CutVictim {
    const f = cut.foe!;
    return { u: f.by, full: 0, dealt: 0, hx: 0, hy: 0, hz: 0, big: true, held: true, x: f.by.x, y: f.by.y, z: f.by.z, spin: cut.tilt, roll: cut.roll, flat: false, scale: f.size, iced: false, stance: cut.stance, bare: cut.bare };
  }
  /** ...and where their hands are, for what it puts in them. */
  private foeHands(f: FoeSide, cut: Cut, v: UnitView) {
    const { root, ch } = v.body;
    if (!ch) return;
    root.updateMatrixWorld(true);
    const at = (o: THREE.Object3D | undefined) => {
      if (!o) return undefined;
      o.getWorldPosition(this.tmp);
      return { x: this.tmp.x - f.by.x, y: this.tmp.y - f.by.y, z: this.tmp.z - f.by.z };
    };
    cut.hand = at(root.getObjectByName('handslotr'));
    cut.left = at(root.getObjectByName('handslotl'));
    cut.tip = ch.tip ? at(ch.tip) : cut.hand;
    cut.eyes = this.eyesOf(root, (v) => v.sub(f.by as unknown as THREE.Vector3));
  }
  /** Where the eyes of whoever this is are, the right and the left, told from wherever `from` tells it. */
  private eyesOf(root: THREE.Object3D, from: (v: THREE.Vector3) => THREE.Vector3): Cut['eyes'] {
    const [r, l] = [root.getObjectByName('eyer'), root.getObjectByName('eyel')];
    return r && l ? [r, l].map((o) => { const { x, y, z } = from(o.getWorldPosition(this.tmp)); return { x, y, z }; }) : undefined;
  }

  /** Struck in a move: one flat hot red all over, by `k` (see CutVictim); and his own paint back after it. */
  private struck(body: UnitView['body'], k: number, fallen = false) {
    for (const m of body.flash) {
      const own = m.userData.own as THREE.Color | undefined;
      if (own) m.color.copy(own);
      if (k <= 0) {
        // (One who's fallen isn't painted again every frame, as the rest are.)
        if (own && fallen) m.emissiveIntensity = 0;
        m.userData.own = undefined;
        continue;
      }
      m.userData.own ??= m.color.clone();
      m.color.multiplyScalar(1 - k);
      m.emissive.lerp(STRUCK, Math.min(1, k * 1.5));
      m.emissiveIntensity += (1 - m.emissiveIntensity) * k;
    }
  }

  private poseCaught(u: Unit, v: UnitView, c: CutVictim) {
    const root = v.body.root;
    root.scale.setScalar(v.size * c.scale);
    const turn = c.spin + (c.flat ? -Math.PI / 2 : 0);
    if (c.roll || c.stance) {
      const mid = u.def.scale * 1.1 * c.scale;
      root.rotation.set(turn, u.yaw, c.roll ?? 0, 'YXZ');
      const m = this.tmp.set(0, mid, 0).applyEuler(root.rotation);
      root.position.x -= m.x;
      root.position.y += mid - m.y;
      root.position.z -= m.z;
      return;
    }
    if (root.rotation.order !== 'XYZ') root.rotation.set(0, u.yaw, 0, 'XYZ');
    if (Math.abs(turn) < 1e-3) return;
    root.rotation.x = turn;
    // Turn about the middle, not the feet.
    const m = u.def.scale * 1.1 * c.scale;
    root.position.y += m - m * Math.cos(turn);
    root.position.x -= Math.sin(u.yaw) * m * Math.sin(turn);
    root.position.z -= Math.cos(u.yaw) * m * Math.sin(turn);
  }

  /** Where a push of theirs leaves them: the end of what they're pointing, or between their hands. */
  private leaves(ch: Character, hold: Hold, yaw: number, size: number, out: Spot) {
    const { root } = ch;
    root.updateWorldMatrix(true, true);
    const at = this.tmp;
    if (hold === 'palms') {
      const [r, l] = ['handslotr', 'handslotl'].map((n) => root.getObjectByName(n));
      if (!r || !l) return;
      r.getWorldPosition(at).add(l.getWorldPosition(this.tmp2)).multiplyScalar(0.5);
      at.x += Math.sin(yaw) * 0.35 * size;
      at.z += Math.cos(yaw) * 0.35 * size;
    } else if (ch.blade) ch.blade.localToWorld(at.set(0, BLADE_LENGTH, 0));
    else if (ch.tip) ch.tip.getWorldPosition(at);
    else if (ch.hand) {
      const e = ch.hand.matrixWorld.elements;
      const k = (1.35 * size) / (Math.hypot(e[4], e[5], e[6]) || 1);
      at.set(e[12] + e[4] * k, e[13] + e[5] * k, e[14] + e[6] * k);
    }
    Object.assign(out, { x: at.x, y: at.y, z: at.z });
  }

  /** An animation a special move's script asked for, on the caster or someone caught. */
  private cueAnim(who: 'hero' | number, clip: string, dur: number, hold: boolean) {
    const v = who === 'hero' ? undefined : this.units.get(who);
    const ch = who === 'hero' || who === YOU ? this.hero.ch : v?.body.ch;
    // (Or one of the blows they'd strike in a fight, to land that long from now: see cuts.ts.)
    if (ch && isCut(clip)) {
      if (v) v.strikeAt = this.clock + dur;
      return ch.cut(clip, dur);
    }
    ch?.whole(clip, dur, hold, 0, true);
  }

  /** A special move is over: everyone comes out of the poses it held them in. */
  private endCut() {
    this.hero.ch?.release();
    for (const v of this.units.values()) if (v.state !== 'dead') v.body.ch?.release();
  }

  /** How far back the camera can sit along its line from the hero before something tall gets in the way. */
  private clearDistance(sim: Sim, dx: number, dz: number, max: number): number {
    // On a battlefield the cover is thin (trunks, pillars) or low, so the camera stays well back and looks past it.
    if (sim.battle) return max;
    const p = sim.player;
    let best = max;
    if (sim.arena.school || sim.arena.tower || sim.arena.lodge || sim.arena.cellar || sim.arena.cells) {
      // (Indoors: never through the wall.)
      const R = (sim.arena.walk ?? HALL_R) - (sim.arena.lodge?.place === 'room' || sim.arena.cellar || sim.arena.cells ? 0.7 : 1.7);
      const m = p.x * dx + p.z * dz;
      const q = dx * dx + dz * dz || 1;
      return Math.max(2.4, Math.min(max, (-m + Math.sqrt(Math.max(0, m * m - q * (p.x * p.x + p.z * p.z - R * R)))) / q));
    }
    for (const o of sim.arena.obstacles) {
      if (o.kind === 'fountain') {
        // (Low to stand on, but there's a second bowl over it, and the camera went in under that. The bowl's all there is to
        // keep out of, so it needn't stop as far short of it as of a house; told along the line it's really on, off to the side.)
        const c = Math.hypot(dx, dz) || 1;
        best = Math.min(best, Math.max(2, upTo(o.x - p.x, o.z - p.z, dx + (0.14 * dz) / c, dz - (0.14 * dx) / c, 2.6 * o.s)));
        continue;
      }
      if (o.h < 2.5 || o.broken || THIN.has(o.kind)) continue; // low cover (or what's been knocked down) doesn't block the view
      const ox = o.x - p.x;
      const oz = o.z - p.z;
      const r = (o.kind === 'tree' ? 1.5 * o.s : o.r) + 0.7;
      const along = ox * dx + oz * dz;
      if (along <= 0 || along - r > best) continue;
      if (Math.abs(ox * dz - oz * dx) < r) best = Math.min(best, Math.max(3.5, along - r));
    }
    return best;
  }

  /** The first drop, seen first through the eyes of one of your soldiers: he's fighting; he stops and looks up; the
      portal tears open far overhead and you fall out of it; the view zooms in on you as you come down, then flies up
      to meet you, underneath, for the slow turn in the air. Returns the field of view. */
  private introShot(sim: Sim, cam: THREE.PerspectiveCamera, fov: number): number {
    const p = sim.player;
    const tr = p.travel;
    const intro = tr?.kind === 'drop' ? tr.intro : undefined;
    if (intro === undefined) {
      this.introWeight = this.introSky = this.introUp = 0;
      return fov;
    }
    const ground = sim.arena.heightAt(p.x, p.z);
    const falling = intro >= INTRO_TIME;
    const height = p.y - ground;
    // Through his eyes until you're well on your way down; then the view rises to meet you as the turn begins.
    const w = falling ? 1 - smooth01((DROP_HEIGHT - 26 - height) / 16) : 1;
    const first = this.introWeight === 0 && !falling;
    this.introWeight = w;
    if (w <= 0) {
      this.introSky = 0;
      return fov;
    }
    // Over his sword-arm shoulder (kept where it was if he falls), at head height: from his shield side, the shield is
    // all there is to see of him, and it hides his blows and half his foe. As he looks up it comes in to his back
    // and tips up with him.
    const u = sim.witness !== null ? sim.units.find((o) => o.uid === sim.witness) : undefined;
    // (He stops and tips his head back first; a beat later the view follows his eyes up.)
    const headK = smooth01((intro - LOOK_UP) / 0.45);
    const upK = smooth01((intro - LOOK_UP - 0.35) / 1.15);
    const foe = u?.target && u.target !== 'player' ? u.target : null;
    if (u && u.state !== 'dead') {
      const s = u.def.scale;
      // Framed along the line from him to his foe (eased, so the picture doesn't jerk as they shift about): he fills
      // the left of it, his foe faces us on the right.
      const want = foe && !falling ? Math.atan2(foe.x - u.x, foe.z - u.z) : u.yaw;
      if (intro < 0.05) this.introYaw = want;
      else this.introYaw += Math.atan2(Math.sin(want - this.introYaw), Math.cos(want - this.introYaw)) * Math.min(1, 3 * this.introDt);
      const fx = Math.sin(this.introYaw);
      const fz = Math.cos(this.introYaw);
      // (His sword side, unless a banner or a rock stands in the way there and not on the other.)
      if (intro < 0.05 && foe) this.introSide = this.shotClear(sim, u, foe, fx, fz, -1) || !this.shotClear(sim, u, foe, fx, fz, 1) ? -1 : 1;
      // The fight, from behind him and well out to that side, far enough off to take in both of them head to foot;
      // then, as he looks up, in to his shoulder to look where he's looking.
      const back = (INTRO_BACK - 1.3 * upK) * s;
      const out = (INTRO_OUT - 1.9 * upK) * s * this.introSide;
      this.introEye.set(u.x - fx * back + fz * out, u.y + (1.45 + 0.2 * upK) * s, u.z - fz * back - fx * out);
    } else if (first) {
      // Nobody of yours here: from the ground nearby, wherever there's nothing overhead.
      let a = 0.8;
      for (let k = 0; k < 12; k++, a += 0.52) {
        const [x, z] = [p.x + Math.sin(a) * SOLO_BACK, p.z + Math.cos(a) * SOLO_BACK];
        this.introEye.set(x, Math.max(0, sim.arena.heightAt(x, z)) + 1.8, z);
        if (!sim.arena.obstacles.some((o) => !o.broken && o.h >= 2.5 && [1, 0.8, 0.6].some((f) => Math.hypot(o.x - p.x - (x - p.x) * f, o.z - p.z - (z - p.z) * f) < (o.kind === 'tree' ? 1.5 * o.s : o.r) + 2))) break;
      }
    }
    // What he's looking at: the two of them fighting, then (stopping, looking up) the sky where the portal opens, then
    // you.
    if (foe && u) this.introPair.set((u.x + foe.x) / 2, 0, (u.z + foe.z) / 2);
    const fight = foe && u ? this.tmp.set((u.x + foe.x) / 2, (u.y + foe.y) / 2 + 1.1 * foe.def.scale, (u.z + foe.z) / 2) : u ? this.tmp.set(this.introEye.x + Math.sin(u.yaw) * 4, this.introEye.y - 0.2, this.introEye.z + Math.cos(u.yaw) * 4) : this.tmp.set(p.x, this.introEye.y + 1, p.z);
    const sky = this.tmp2.set(p.x, ground + DROP_HEIGHT + 1, p.z);
    const look = this.introLook.copy(fight).lerp(sky, u ? upK : upK * upK);
    if (falling) look.set(p.x, p.y + 1, p.z);
    // A hand-held sway in the thick of it, stilling as he stares.
    const sway = (1 - upK) * 0.06;
    const eye = this.tmp3.copy(this.introEye);
    eye.x += Math.sin(this.clock * 7.3) * sway;
    eye.y += Math.sin(this.clock * 9.1) * sway;
    this.introSky = falling ? w : upK;
    this.introUp = falling ? 1 : headK;
    // Zoom: a wide lens on the fight, a long one as he looks up, longer still on you as you fall.
    const zoomed = falling ? 18 - 3 * smooth01(tr!.t / EMERGE) : 46 - 28 * upK;
    if (w >= 1) {
      cam.position.copy(eye);
      cam.lookAt(look);
      return zoomed;
    }
    // Rising to meet you: from his eyes to the camera's place below you, looking at you all the way.
    const k = smooth01(1 - w);
    cam.position.lerpVectors(eye, cam.position, k);
    cam.lookAt(look);
    return zoomed + (fov - zoomed) * k;
  }

  /** Is the view of the opening shot's pair clear from this side of him (-1 his sword arm's, 1 his shield's): no
      banner and nothing tall standing between the lens and the two of them, or right on top of it? */
  private shotClear(sim: Sim, u: Unit, foe: Unit, fx: number, fz: number, side: number): boolean {
    const s = u.def.scale;
    const ex = u.x - fx * INTRO_BACK * s + side * fz * INTRO_OUT * s;
    const ez = u.z - fz * INTRO_BACK * s - side * fx * INTRO_OUT * s;
    const dx = (u.x + foe.x) / 2 - ex;
    const dz = (u.z + foe.z) / 2 - ez;
    const len = dx * dx + dz * dz || 1;
    const near = (x: number, z: number, r: number) => {
      const t = Math.max(0, Math.min(1, ((x - ex) * dx + (z - ez) * dz) / len));
      return Math.hypot(x - ex - dx * t, z - ez - dz * t) < r;
    };
    if (sim.battle?.points.some((pt) => near(pt.x, pt.z, 2.4))) return false;
    return !sim.arena.obstacles.some((o) => !o.broken && o.h >= 1 && near(o.x, o.z, (o.kind === 'tree' ? 0.6 * o.s : o.r) + 0.7));
  }

  /** Before the first frame: everything a fight shows later (every soldier put by, the special moves' props and
      effects, the portal overhead, and their pictures) is handed to the graphics chip now, behind the loading screen,
      and drawn for real: a phone only truly readies a shader, a mesh or a texture the first
      time it's drawn with, and that is a stall of up to a second if it happens in the middle of the opening shot. */
  prewarm(renderer: THREE.WebGLRenderer, battle: boolean, sim?: Sim, props: [PropKind, number][] = []) {
    if (sim) this.stock(sim);
    if (props.some(([k]) => k === 'lightstair')) this.rings.stock();
    if (props.some(([k]) => k === 'sea')) this.scene.add(this.flood.mesh);
    this.stage.ready(props, this.camera);
    // (The figures in stock aren't in the scene: in for a moment, every one, so their meshes and bones are ready too.)
    const stocked: THREE.Object3D[] = [];
    for (const list of this.spare.values())
      for (const v of list) {
        stocked.push(v.body.root);
        this.scene.add(v.body.root);
      }
    // What's only made when it's first wanted: one of each kind of paint, on a speck. (Kept, never thrown away, so the
    // shaders stay ready for the real ones.)
    if (!this.warm) {
      this.warm = new THREE.Group();
      const speck = new THREE.PlaneGeometry(0.01, 0.01);
      for (const m of warmCutMaterials()) this.warm.add(new THREE.Mesh(speck, m));
      this.warm.add(new Portal().obj);
      this.warm.position.set(0, -50, 0);
      this.warm.scale.setScalar(0.01);
    }
    this.scene.add(this.warm);
    const textures = new Set<THREE.Texture>(battle ? warmFx() : []);
    const hidden: THREE.Object3D[] = [];
    const culled: THREE.Object3D[] = [];
    this.scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o);
        o.visible = true;
      }
      if (o.frustumCulled && ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine)) {
        culled.push(o);
        o.frustumCulled = false;
      }
      const m = (o as THREE.Mesh).material;
      for (const x of Array.isArray(m) ? m : m ? [m] : []) {
        const map = (x as THREE.MeshBasicMaterial).map;
        if (map) textures.add(map);
        const uniforms = (x as THREE.ShaderMaterial).uniforms;
        if (uniforms) for (const u of Object.values(uniforms)) if ((u.value as THREE.Texture | null)?.isTexture) textures.add(u.value as THREE.Texture);
      }
    });
    // (A crowd drawn in one go with nobody in it yet, or sparks with none alight, isn't drawn at all: one of each.)
    const empty: THREE.InstancedMesh[] = [];
    const unlit: THREE.BufferGeometry[] = [];
    this.scene.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (m.isInstancedMesh && m.count === 0) {
        empty.push(m);
        m.count = 1;
      }
      const g = (o as THREE.Points).geometry as THREE.BufferGeometry | undefined;
      if (g?.drawRange && g.drawRange.count === 0) {
        unlit.push(g);
        g.setDrawRange(0, 3);
      }
    });
    try {
      renderer.compile(this.scene, this.camera);
      for (const t of textures) renderer.initTexture(t);
      // Drawn (shadows and all) just as a real frame is, twice: the first real frame paints over it.
      sweep(this.scene, true);
      for (let i = 0; i < 2; i++) {
        this.frameNo = 0;
        this.render(renderer, true);
      }
    } catch {
      // (Whatever wouldn't draw like this is readied when it's first shown, as before.)
    } finally {
      for (const m of empty) m.count = 0;
      for (const g of unlit) g.setDrawRange(0, 0);
      for (const o of hidden) o.visible = false;
      for (const o of culled) o.frustumCulled = true;
      for (const o of stocked) this.scene.remove(o);
      this.scene.remove(this.warm);
      this.frameNo = 0;
    }
  }

  /** (`all`: figures behind the camera too, to have them ready: see prewarm.) */
  render(renderer: THREE.WebGLRenderer, all = false) {
    this.light.render(renderer);
    // The shadows are redrawn every other frame or so (the close shots, the opening scene and a special move, included:
    // redrawn every frame there, they were what tipped the graphics chip over).
    renderer.shadowMap.autoUpdate = false;
    if (this.frameNo % QUALITY[this.quality].shadows === 0) renderer.shadowMap.needsUpdate = true;
    this.frameNo++;
    const away = all ? [] : this.lookAway();
    const { x, y, z } = this.hero.root.position;
    CLEARING.uFeet.value.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    CLEARING.uCrown.value.set(x, y + 1.8 * this.hero.root.scale.y, z).applyMatrix4(this.camera.matrixWorldInverse);
    CLEARING.uGap.value = this.gap;
    GLOWING.length = 0;
    nextFrame();
    sweep(this.scene, false);
    // A figure that casts a real shadow (the hero) has its bones worked out here, every frame. Left to three.js they
    // are worked out once "per frame", but it counts a new frame from the shadow pass on: so with the shadows redrawn
    // only every other frame, a shadow-caster's bones were done on those frames alone, and on the frames between it was
    // drawn where it stood a frame ago. Walking, the hero shuddered a step back and forth sixty times a second against
    // a smoothly moving world, and whatever is fastened to him and placed afresh each frame (cape, hat, staff) cut into
    // him. (Soldiers cast no real shadows, and were never caught by it.)
    for (const sk of casters) sk.update();
    casters.clear();
    // The finish: light spilling round bright things (not when the phone is struggling), and the lens's corners.
    this.post ??= new PostFx();
    this.post.before(renderer, this.scene, this.camera, this.quality >= 3 ? 0 : GLOW);
    renderer.render(this.scene, this.camera);
    this.post.render(renderer, VIGNETTE);
    for (const o of away) o.visible = true;
  }

  /** Put by, for this picture, every figure the camera can't see (three.js draws them all: their bounds are only their
      rest pose, so it's told not to go by them). Most of a town or a company is behind you, and a figure is the dearest
      thing there is to draw: forty bones and four thousand triangles. Returns them, to be brought back after. */
  private lookAway(): THREE.Object3D[] {
    const cam = this.camera;
    cam.updateMatrixWorld();
    this.view.setFromProjectionMatrix(this.viewM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const out = this.unseen;
    out.length = 0;
    // (`round`: how much of what's about them counts as them: a weapon swung out; or, for those who cast one, a shadow.)
    const look = (o: THREE.Object3D, round: number) => {
      const { x, y, z } = o.position;
      const s = Math.max(1, o.scale.y);
      this.ball.center.set(x, y + 1.1 * s, z);
      this.ball.radius = round * s;
      const seen = this.view.intersectsSphere(this.ball);
      o.userData.unseen = !seen;
      if (seen || !o.visible) return;
      o.visible = false;
      out.push(o);
    };
    for (const v of this.units.values()) look(v.body.root, 2.8);
    for (const f of this.folk) look(f.body.root, 5);
    for (const k of this.keepers) look(k.body.root, 5);
    return out;
  }

  /** How much is being drawn: 0 everything, up to 3 the least (see QUALITY). */
  get qualityLevel(): number {
    return this.quality;
  }
  setQuality(level: number) {
    this.quality = Math.max(0, Math.min(QUALITY.length - 1, Math.round(level)));
    this.fullAge = 0;
    this.mist?.setDensity(this.misty * (1 - this.quality * 0.2));
    BUMPS.value = FINE.value = QUALITY[this.quality].bumps;
  }

  /** Told how long each frame really took: when the phone can't keep up for a second or two, less is drawn (fewer
      whole figures, shadows redrawn less often); when it has run easily for a good while, a little more again.
      `busy` is how much of that time was the game's own. */
  pace(ms: number, steady: boolean, busy = ms) {
    if (!steady || ms > 250) return; // (a stall, a loading screen, a special move's close-up: not the phone's pace)
    // (Ready in plenty of time, and still the picture's late: it's the screen that's slow, as an iPhone's is on Low
    // Power, at thirty a second. Drawing less wouldn't hurry it.)
    if (busy < 12) ms = Math.min(ms, 16.7);
    this.paceMs += (ms - this.paceMs) * 0.06;
    const dt = ms / 1000;
    this.holdFor = Math.max(0, this.holdFor - dt);
    this.upFor += dt;
    this.slowFor = this.paceMs > 21 ? this.slowFor + dt : 0;
    this.easyFor = this.paceMs < 17.6 ? this.easyFor + dt : 0;
    if (this.slowFor > 1.5 && this.quality < QUALITY.length - 1) {
      // (Slow again not long after a step back up: that was too much for it, and it stays down longer each time, rather
      // than have things come and go before your eyes.)
      this.wary = this.upFor < 90 ? Math.min(600, this.wary * 4) : 20;
      this.holdFor = this.wary;
      this.setQuality(this.quality + 1);
      this.slowFor = this.easyFor = 0;
      this.paceMs = 17;
    } else if (this.easyFor > 10 && this.holdFor === 0 && this.quality > 0) {
      this.setQuality(this.quality - 1);
      this.slowFor = this.easyFor = this.upFor = 0;
      this.holdFor = 15;
    }
  }

  resize(width: number, height: number) {
    this.size = [width, height];
    this.camera.aspect = width / height;
    if (this.shift) this.camera.setViewOffset(width, height, this.shift * width, 0, width, height);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  }

  /** Slide the picture sideways by a share of its width (positive: the subject moves left), to leave room for a menu. */
  setShift(shift: number) {
    this.shift = shift;
    this.resize(this.size[0], this.size[1]);
  }

  /** Where a point in the world lands on screen (0..1 each way), or null if it's behind the camera. */
  project(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = this.tmp.set(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
  }

  dispose() {
    for (const v of this.pets.values()) v.view?.dispose();
    // (None of those left behind in the Pet Room is wanted anywhere else.)
    if (this.den) for (const m of this.pets.keys()) if (m !== this.mine) forgetModel(petModel(m.kind, m.age));
    this.pets.clear();
    const mats = new Set<THREE.Material>();
    const geos = new Set<THREE.BufferGeometry>();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) mats.add(x);
    });
    Object.values(this.geo).forEach((g) => geos.add(g));
    Object.values(this.fx).forEach((g) => geos.add(g));
    // (Figures put away aren't in the scene to be found.)
    for (const list of this.spare.values())
      for (const v of list)
        v.body.root.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.geometry) geos.add(m.geometry);
          for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) mats.add(x);
        });
    this.particles.dispose();
    this.shade?.dispose();
    this.aura?.dispose();
    this.dashes.dispose();
    this.endDread();
    this.post?.dispose();
    putAway();
    this.crowd.dispose();
    this.stage.dispose();
    this.light.dispose();
    this.rings.dispose();
    this.rubble?.dispose();
    this.scenery?.dispose();
    this.map?.dispose();
    this.contact?.dispose();
    this.dock?.dispose();
    this.mist?.dispose();
    this.deck?.dispose();
    this.bolts.dispose();
    this.snowfall.dispose();
    this.weather.dispose();
    this.flood.dispose();
    this.guide.dispose();
    this.plates.dispose();
    geos.forEach((g) => g.dispose());
    this.haloMats.forEach((m) => mats.add(m));
    // (The pictures on them too, though the next world will want most of them again: each has been listening for its end
    // on behalf of this world's renderer, and through that would keep the whole of it.)
    const maps = new Set<THREE.Texture>();
    const map = (x: unknown) => (x as THREE.Texture | null)?.isTexture && maps.add(x as THREE.Texture);
    mats.forEach((m) => {
      Object.values(m).forEach(map);
      Object.values((m as THREE.ShaderMaterial).uniforms ?? {}).forEach((u) => map(u.value));
      m.dispose();
    });
    maps.forEach((t) => t.dispose());
  }
}
