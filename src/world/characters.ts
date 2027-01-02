/* The animated people and skeletons. Each is a KayKit character (see assets/models/CREDITS.md) with its own skeleton
   and clips, shaded in the game's toon style, its cloth dyed, and a weapon made here put in
   its hand. Its animation runs in two halves: the legs keep walking or running while the arms cast or swing, so the
   mage can fire on the move. */
import * as THREE from 'three';
import { STRIDE, swingArms, swings } from './armswing';
import { shed } from './bones';
import { hangCloak, type Cloak } from './cloak';
import { Loose } from './loose';
import { Footing, type Land, type Mood } from './plant';
import { evened, evenly, Handover } from './handover';
import { outlined, Poser } from './poser';
import { standIn } from './post';
import { apart, between, blank, FORWARD, laidOver, REST, toward, type Stance, type Three, UPHEAD } from './stance';
import { reading, type Tome } from './tome';
import { cocked, CUTS, cutAt, type CutName, LETTING_GO, roundAt } from './cuts';
import { Footwork, type Going, LEAVES } from './footwork';
import { type Aside, GAITS, type GaitName, goesIn, groundOf, isGait, paced, paceOf, SIDELONG, strideOf, topOf } from './gait';
import { closeIn, type Lower, measure, refit, SOLES } from './refit';
import { gownOn } from './gown';
import { tint } from './blocks';
import { headOf } from './hair';
import { flat } from './quick';
import { Leg, legLift, rebuild } from './rig';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { glow, paint, plastic } from './art';
import { type Seat, seatOf, settle } from './surface';
import { makeHilt } from './gear';
import { holder, HOLDS } from './hold';
import { type FormWings, formWings, WING_WAY, type WingKind } from './formwings';
import { type Gale, galeWings } from './galewings';
import { aloft, bear, CARRIES, floats, heldUp, type Kept, lower as lowered, MANNERS, type Now } from './manners';
import { liveRing, ringInHand, type LiveRing } from './commonwood';
import { flailHaft, liveFlail, type LiveFlail } from './holdfast';
import { frostAxe } from './frostaxe';
import { girthOf } from './girth';
import { easeJoints } from './joints';
import { capeOf, hangCapes, hangSkirts, skirtsOf } from './skirts';
import { roomUnder } from './under';
import { tipOf, toesOf } from './toes';
import { DUSK_AT, longShadow, tenthStep } from './stairarms';
import { makeStaff } from './staffs';
import { Wrists } from './wrists';
import { acts, Human } from './human';
import { banded, Locks } from './locks';
import { mellowCloth, mellowHair } from './mellow';
import { Cape, Tails } from './tails';
import { Yoke } from './yoke';
import { faceOf } from './coats';
import type { HairId, OutfitId, StaffId, WeaponKind } from '../engine/types';
import { ModelName, modelNow } from './models';
import { cutFrom, isTwin, type TwinName, TWINS } from './twin';
import { unpack } from './unpack';
import { inRanks } from './ranked';

export { inRanks };

export type CharacterKind = 'mage' | 'knight' | 'archer' | 'champion' | 'minion' | 'boneMage' | 'warlord' | 'warMage';

const MODEL_OF: Record<CharacterKind, ModelName> = {
  mage: 'mage',
  knight: 'knight',
  archer: 'rogueHooded',
  champion: 'barbarian',
  minion: 'skeletonMinion',
  boneMage: 'skeletonMage',
  warlord: 'skeletonWarrior',
  warMage: 'mage',
};

/** Clothes of their own, for those on the bodies made whole. */
/** What one or another of them has on, and nobody else. (Only fetched for where they are: see `suitsFor` in scene.ts.) */
export const SUITS: ModelName[] = ['suitRook', 'suitKing', 'suitLorne', 'suitVale', 'suitLoom', 'suitTowns', 'suitSelwyn', 'suitRime', 'suitKrane', 'suitKeeper', 'suitTeacher', 'suitVenn', 'suitTuck', 'suitReed', 'suitHob', 'suitKeeperOld', 'suitKeeperBig', 'suitTeacherOld', 'suitMaster', 'suitRanger', 'suitKnight', 'suitDuelist', 'suitWitch', 'suitWayfarer', 'suitNinja', 'suitCorsair', 'suitHighwayman', 'suitSandblade', 'suitStormWitch', 'suitCleric', 'suitMagpie', 'suitTidecaller', 'suitMoondancer', 'suitThicket', 'suitLorekeeper', 'suitRoseKnight', 'suitDruid', 'suitGalerunner', 'suitSeraph', 'suitPaladin', 'suitVampire', 'suitBlackIron', 'suitRegalia', 'suitHartKnight', 'suitForgehand', 'suitPixie', 'suitMorningstar', 'suitFirstfire', 'suitStarhorn', 'suitHellkin', 'suitToySoldier', 'suitStormSkald', 'suitThunderguard', 'suitBearLord', 'suitCinderhelm', 'suitPaleKing', 'suitWildheart', 'suitThornling', 'suitSkywarden', 'suitStitched', 'suitDread', 'suitScribe', 'suitCraft', 'suitSmock'];
/** ...and those of them that the story can send along at any moment. (The rest are only anybody's who's wearing them.) */
export const CAST_SUITS = SUITS.slice(0, SUITS.indexOf('suitMaster') + 1);
/** Everything a battle draws its figures from: the characters, the clips they all share, and the weapons. */
export const CHARACTER_MODELS: ModelName[] = ['anims', 'weapons', 'heads', ...new Set(Object.values(MODEL_OF))];
/** What Magacia and its rooms are drawn from: everybody there's a mage, but for Perrin, in a hood. (Anybody new who lives
    there in something else goes here, or they'll be stood in for by a plain shape.) And the training yard's dummies. */
export const TOWN_MODELS: ModelName[] = ['anims', 'weapons', 'heads', 'mage', 'rogueHooded'];
export const YARD_MODELS: ModelName[] = ['knight', 'barbarian', 'rogueHooded'];

/** Each nation fields soldiers of its own, and each haunt its own dead: the model for a kind of figure there, where it
    isn't the usual one. By nation for an army (see NATIONS in content.ts), by contract for a raid's monsters. */
const ROSTERS: Record<string, Partial<Record<CharacterKind, ModelName>>> = {
  aurelia: { champion: 'paladin' },
  drakmoor: { knight: 'blackKnight', champion: 'orcBrute' },
  verdane: { knight: 'rogue', archer: 'ranger' },
  frostmark: { knight: 'barbarian', archer: 'ranger' },
  crypt: { minion: 'skeletonRogue', boneMage: 'necromancer' },
  nest: { minion: 'skeletonRogue' },
};
/** ...and so for anybody made after one of them: an echo, a ghost, somebody's shape in light. (There are often a good few at once.) */
export const ready = (n: ModelName, alone = false): ModelName => [inRanks(n, alone), inRanks(n)].find((m) => modelNow(m)) ?? n;
/** The model `who` (a nation, or a raid's contract) fields for that kind of figure. */
/** A hunt's haunt is the dead of the place it's like; and the one that's hunted has a figure of its own. */
export const rosterModel = (who: string | undefined, kind: CharacterKind): ModelName => ready((who ? ROSTERS[who]?.[kind] : undefined) ?? MODEL_OF[kind]);
/** The models a battle needs beyond the usual ones (which are always loaded): those of the two sides and the haunt. */
export const rosterModels = (...who: (string | undefined)[]): ModelName[] => [...new Set(who.flatMap((w) => Object.values(ROSTERS[w ?? ''] ?? {})))];

/** The models are 2.6 units tall without hats; the game's figures about 2.1 (a little more once stretched, below). */
const MODEL_SCALE = 0.8;
/** Some of the collection's characters are built on its larger skeleton (the same bones, near twice the size): brought
    down to stand among the rest. What they hold keeps its own size (see the hand slots, below). */
const MODEL_FIT: Partial<Record<ModelName, number>> = { blackKnight: 0.56, bearlord: 0.56, snowchief: 0.58, stitched: 0.57, menOrc: 1.24, bigOrc: 1.24, bigWarchief: 1.24, bigSnowchief: 1.19, bigKarrow: 1.155, orcBrute: 0.62, boneGolem: 0.6, karrow: 0.6, frostGolem: 0.6, bNurse: 0.6, bStove: 0.6, bTailor: 0.6, bBridge: 0.6, bAdmiral: 0.6, bMoth: 0.6, bToad: 0.6, bBell: 0.6, bBoar: 0.6, bKeeper: 0.6 };
/** Those with fists of their own to fight with, and nothing in them. */
const BARE = new Set<ModelName>(['bNurse', 'bStove', 'bTailor', 'bBridge', 'bAdmiral', 'bMoth', 'bToad', 'bBell', 'bBoar', 'bKeeper']);
export const ownBody = (name: ModelName) => BARE.has(name);
/** As made: they've joints where their own bodies have them. */
const AS_MADE: Proportions = { legs: 1, torso: 1, head: 1 };

/** The larger figures aren't chibi to begin with: the stretch the rest are given would draw them out to a pin's head on a
    maypole. These have builds of their own. */
const OWN_BUILD: Partial<Record<ModelName, Proportions>> = {
  orcBrute: { legs: 1.12, torso: 0.94, head: 1.5 },
  blackKnight: { legs: 1.25, torso: 1, head: 1.22 },
  bearlord: { legs: 1.25, torso: 1, head: 1.3 },
  stitched: { legs: 1.22, torso: 0.97, head: 1.3 },
  snowchief: { legs: 1.2, torso: 0.95, head: 1.38 },
  // (The golems, ten feet tall and hunted, are the same case: all shoulders, and a head like a pea on top of them. Drawn out as the
  // rest are now, they'd come to be men on stilts. Yours have another build again, below.)
  boneGolem: { legs: 1.35, torso: 1, head: 1.08 },
  frostGolem: { legs: 1.32, torso: 1, head: 1.08 },
  karrow: { legs: 1.35, torso: 1, head: 1.08 },
  bNurse: AS_MADE, bStove: AS_MADE, bTailor: AS_MADE, bBridge: AS_MADE, bAdmiral: AS_MADE, bMoth: AS_MADE, bToad: AS_MADE, bBell: AS_MADE, bBoar: AS_MADE, bKeeper: AS_MADE,
};
/** ...and these have another for when it's you in there: a golem ten feet tall can be all shoulders with a head like a
    pea, but at your own height it has to be thick in the leg, and have a face you can see. */
const HERO_BUILD: Partial<Record<ModelName, Proportions>> = {
  frostGolem: { legs: 1.2, torso: 0.92, head: 1.3 },
  boneGolem: { legs: 1.22, torso: 0.92, head: 1.3 },
  karrow: { legs: 1.22, torso: 0.92, head: 1.3 },
};

/** How the bodies are stretched from the models' own chibi build: legs and torso longer, head smaller (1 = as made). */
export interface Proportions {
  legs: number;
  torso: number;
  head: number;
  /** Breadth of the trunk and legs (1 = as made; under 1 is leaner). */
  width?: number;
}
export const PROPORTIONS: Proportions = { legs: 2.2, torso: 1.36, head: 0.62, width: 0.7 };
// Tests and previews can try other proportions without a rebuild.
const proportions = (): Proportions => (globalThis as { __PROPORTIONS?: Proportions }).__PROPORTIONS ?? PROPORTIONS;

/**
 * Where each model's cloth colour sits in its texture (a grid of colour swatches, 8 across and 4 down: u0, v0, u1, v1).
 * Those swatches take the dye colour: a mage's robe and hat, a soldier's tabard and cape.
 */
const DYE_AREAS: Partial<Record<ModelName, [number, number, number, number][]>> = {
  mage: [[0, 0.25, 0.25, 0.5]],
  knight: [
    [0, 0.25, 0.125, 0.5],
    [0.25, 0.5, 0.375, 0.75],
  ],
  barbarian: [
    [0, 0.25, 0.25, 0.5],
    [0.25, 0.5, 0.375, 0.75],
  ],
  rogueHooded: [
    [0, 0.25, 0.25, 0.5],
    [0.125, 0.5, 0.25, 0.75],
  ],
  ninja: [[0, 0.25, 0.125, 0.5]],
  vampire: [[0, 0.25, 0.125, 0.5], [0.125, 0.25, 0.25, 0.5]],
  witch: [[0.125, 0.25, 0.25, 0.5], [0.125, 0.5, 0.25, 0.75], [0, 0.25, 0.125, 0.5]],
  cleric: [[0.125, 0.25, 0.25, 0.5]],
  plantWarrior: [[0.625, 0, 0.75, 0.25]],
  avian: [[0.625, 0, 0.75, 0.25]],
  toySoldier: [[0.5, 0.5, 0.625, 0.75]],
  druid: [[0, 0.25, 0.125, 0.5], [0.125, 0.25, 0.25, 0.5], [0.125, 0.5, 0.25, 0.75]],
  tiefling: [[0.875, 0, 1, 0.25]],
};

/** Gloves for those whose hands come in the very same plate as their arms, with no cuff between: from any way off that's an
    arm with no hand to it. From this part of the texture (as above), and how far over in it their own second colour is. */
const GLOVES: Partial<Record<ModelName, { from: [number, number, number, number]; by: [number, number] }>> = {
  knight: { from: [0.375, 0, 0.5, 0.25], by: [0.375, 0] },
  roseknight: { from: [0.6875, 0, 0.75, 0.25], by: [-0.125, 0.25] },
  paladin: { from: [0.375, 0, 0.5, 0.25], by: [-0.25, 0.25] },
  hartknight: { from: [0.6875, 0, 0.75, 0.125], by: [0.1875, 0] },
  seraph: { from: [0.375, 0, 0.5, 0.25], by: [-0.25, 0.25] },
  thunderguard: { from: [0.1875, 0, 0.25, 0.25], by: [-0.125, 0.25] },
};

/** (A triangle at a time, so none is left half one and half the other; and any with a corner on the hand, or the edge is
    all teeth.) */
function gloved(mesh: THREE.SkinnedMesh, { from, by }: { from: [number, number, number, number]; by: [number, number] }) {
  const { uv, skinIndex, skinWeight } = mesh.geometry.attributes;
  if (!uv || !skinIndex || mesh.geometry.index) return;
  const hand = mesh.skeleton.bones.map((b) => /^(hand|wrist)[lr]$/.test(b.name));
  for (let i = 0; i + 2 < uv.count; i += 3) {
    let share = 0;
    let within = true;
    for (let k = i; k < i + 3; k++) {
      for (let c = 0; c < 4; c++) if (hand[skinIndex.getComponent(k, c)]) share += skinWeight.getComponent(k, c);
      const [u, v] = [uv.getX(k), uv.getY(k)];
      within &&= u >= from[0] && v >= from[1] && u <= from[2] && v <= from[3];
    }
    if (within && share > 0.5) for (let k = i; k < i + 3; k++) uv.setXY(k, uv.getX(k) + by[0], uv.getY(k) + by[1]);
  }
}

/** Where the bare skin is, in the textures of those that show any (a mage's hands are a swatch apart from the face). */
const SKIN_AREAS: Partial<Record<ModelName, [number, number, number, number][]>> = {
  mage: [
    [0, 0, 0.125, 0.25],
    [0.875, 0.5, 1, 0.75],
  ],
  knight: [[0, 0, 0.125, 0.25]],
  barbarian: [[0, 0, 0.125, 0.25]],
  rogueHooded: [[0, 0, 0.125, 0.25]],
  rogue: [[0, 0, 0.125, 0.25]],
  ranger: [[0, 0, 0.125, 0.25]],
  ninja: [[0, 0, 0.125, 0.25]],
  vampire: [[0, 0, 0.125, 0.25]],
  witch: [[0, 0, 0.125, 0.25]],
  cleric: [[0, 0, 0.125, 0.25]],
  toySoldier: [[0, 0, 0.125, 0.25]],
  druid: [[0, 0, 0.125, 0.25]],
  tiefling: [[0, 0, 0.125, 0.25]],
  forgehand: [[0, 0, 0.125, 0.25]],
  lorekeeper: [[0, 0, 0.125, 0.25]],
  morningstar: [[0, 0, 0.125, 0.25]],
  firstfire: [[0, 0, 0.125, 0.25]],
  magpie: [[0, 0, 0.125, 0.25]],
  // (Their pictures have more than one figure's paint in them, side by side: see mix-models.mjs.)
  galerunner: [[0, 0, 0.0625, 0.125]],
  thicket: [[0, 0, 0.0625, 0.25], [0.5, 0, 0.5625, 0.25]],
  bearlord: [[0, 0, 0.0625, 0.25]],
  seraph: [[0, 0, 0.125, 0.25]],
  pixie: [[0, 0, 0.0625, 0.25], [0.5, 0, 0.5625, 0.25]],
  hartknight: [[0, 0, 0.0625, 0.125], [0.5, 0, 0.5625, 0.125]],
  cinderhelm: [[0, 0, 0.0625, 0.125], [0.5, 0, 0.5625, 0.125]],
  tidecaller: [[0, 0, 0.0625, 0.25], [0.9375, 0.5, 1, 0.75]],
  stormwitch: [[0, 0, 0.0625, 0.25], [0.9375, 0.5, 1, 0.75]],
  sandblade: [[0, 0, 0.0625, 0.25], [0.5, 0, 0.5625, 0.25]],
  corsair: [[0, 0, 0.0625, 0.125], [0.5, 0, 0.5625, 0.125]],
  moondancer: [[0, 0, 0.0625, 0.125], [0.5, 0, 0.5625, 0.125]],
  highwayman: [[0, 0, 0.0625, 0.25], [0.5, 0, 0.5625, 0.25]],
  stormskald: [[0, 0, 0.0625, 0.125], [0.5, 0, 0.5625, 0.125]],
  mannequin: [[0, 0, 0.5, 0.6666]],
  mannequinF: [[0, 0, 0.5, 0.6666]],
  mannequinLite: [[0, 0, 0.5, 0.6666]],
  mannequinFLite: [[0, 0, 0.5, 0.6666]],
  suitRook: [[0, 0, 0.5, 0.6666]],
  suitKing: [[0, 0, 0.5, 0.6666]],
  suitLorne: [[0, 0, 0.5, 0.6666]],
  suitVale: [[0, 0, 0.5, 0.6666]],
  suitLoom: [[0, 0, 0.5, 0.6666]],
  suitTowns: [[0, 0, 0.5, 0.6666]],
  suitHob: [[0, 0, 0.5, 0.6666]],
  suitVenn: [[0, 0, 0.5, 0.6666]],
  suitTuck: [[0, 0, 0.5, 0.6666]],
  suitReed: [[0, 0, 0.5, 0.6666]],
  suitMaster: [[0, 0, 0.5, 0.6666]],
  suitRanger: [[0, 0, 0.5, 0.6666]],
  suitKnight: [[0, 0, 0.5, 0.6666]],
  suitDuelist: [[0, 0, 0.5, 0.6666]],
  suitWitch: [[0, 0, 0.5, 0.6666]],
  suitWayfarer: [[0, 0, 0.5, 0.6666]],
  suitNinja: [[0, 0, 0.5, 0.6666]],
  suitCorsair: [[0, 0, 0.5, 0.6666]],
  suitHighwayman: [[0, 0, 0.5, 0.6666]],
  suitSandblade: [[0, 0, 0.5, 0.6666]],
  suitStormWitch: [[0, 0, 0.5, 0.6666]],
  suitCleric: [[0, 0, 0.5, 0.6666]],
  suitMagpie: [[0, 0, 0.5, 0.6666]],
  suitTidecaller: [[0, 0, 0.5, 0.6666]],
  suitMoondancer: [[0, 0, 0.5, 0.6666]],
  suitThicket: [[0, 0, 0.5, 0.6666]],
  suitLorekeeper: [[0, 0, 0.5, 0.6666]],
  suitRoseKnight: [[0, 0, 0.5, 0.6666]],
  suitDruid: [[0, 0, 0.5, 0.6666]],
  suitGalerunner: [[0, 0, 0.5, 0.6666]],
  suitSeraph: [[0, 0, 0.5, 0.6666]],
  suitPaladin: [[0, 0, 0.5, 0.6666]],
  suitVampire: [[0, 0, 0.5, 0.6666]],
  suitBlackIron: [[0, 0, 0.5, 0.6666]],
  suitRegalia: [[0, 0, 0.5, 0.6666]],
  suitHartKnight: [[0, 0, 0.5, 0.6666]],
  suitForgehand: [[0, 0, 0.5, 0.6666]],
  suitPixie: [[0, 0, 0.5, 0.6666]],
  suitMorningstar: [[0, 0, 0.5, 0.6666]],
  suitFirstfire: [[0, 0, 0.5, 0.6666]],
  suitStarhorn: [[0, 0, 0.5, 0.6666]],
  suitHellkin: [[0, 0, 0.5, 0.6666]],
  suitToySoldier: [[0, 0, 0.5, 0.6666]],
  suitStormSkald: [[0, 0, 0.5, 0.6666]],
  suitThunderguard: [[0, 0, 0.5, 0.6666]],
  suitBearLord: [[0, 0, 0.5, 0.6666]],
  suitCinderhelm: [[0, 0, 0.5, 0.6666]],
  suitPaleKing: [[0, 0, 0.5, 0.6666]],
  suitWildheart: [[0, 0, 0.5, 0.6666]],
  suitThornling: [[0, 0, 0.5, 0.6666]],
  suitSkywarden: [[0, 0, 0.5, 0.6666]],
  suitStitched: [[0, 0, 0.5, 0.6666]],
  suitDread: [[0, 0, 0.5, 0.6666]],
  suitScribe: [[0, 0, 0.5, 0.6666]],
  suitCraft: [[0, 0, 0.5, 0.6666]],
  suitSmock: [[0, 0, 0.5, 0.6666]],
  suitSelwyn: [[0, 0, 0.5, 0.6666]],
  suitRime: [[0, 0, 0.5, 0.6666]],
  suitKrane: [[0, 0, 0.5, 0.6666]],
  suitKeeper: [[0, 0, 0.5, 0.6666]],
  suitKeeperBig: [[0, 0, 0.5, 0.6666]],
  suitKeeperOld: [[0, 0, 0.5, 0.6666]],
  suitTeacher: [[0, 0, 0.5, 0.6666]],
  suitTeacherOld: [[0, 0, 0.5, 0.6666]],
  menKnight: [[0, 0, 0.5, 0.6666]],
  menHooded: [[0, 0, 0.5, 0.6666]],
  menBarb: [[0, 0, 0.5, 0.6666]],
  menRogue: [[0, 0, 0.5, 0.6666]],
  menRanger: [[0, 0, 0.5, 0.6666]],
  menOrc: [[0, 0, 0.5, 0.6666]],
  bigOrc: [[0, 0, 0.5, 0.6666]],
  bigWarchief: [[0, 0, 0.5, 0.6666]],
  bigSnowchief: [[0, 0, 0.5, 0.6666]],
  bigKarrow: [[0, 0, 0.5, 0.6666]],
  menMage: [[0, 0, 0.5, 0.6666]],
};

/** How far out an arm has to hang for the hand on it to be clear of a skirt, or a coat, or whatever's on his belt, standing and walking
    (radians: measured, a stride through). The clips were acted in tights, and everybody's hands were in their clothes to the wrist. A man's no further than this: past it he's walking like a penguin. */
const CLEAR: Partial<Record<ModelName, number>> = {
  suitRook: 0.1, suitRanger: 0.1, suitDuelist: 0.1, suitLorne: 0.1, suitVale: 0.1,
  suitTowns: 0.2, suitMaster: 0.2, suitHob: 0.2, suitTuck: 0.2, suitVenn: 0.2, suitWayfarer: 0.2, suitSandblade: 0.2, suitHartKnight: 0.2, suitPaladin: 0.2, suitDruid: 0.2, suitCleric: 0.2,
  suitSkywarden: 0.2, suitStitched: 0.2, suitDread: 0.2, suitCraft: 0.2, suitSmock: 0.2, suitSelwyn: 0.2, suitRime: 0.2, suitKrane: 0.2,
  suitKeeper: 0.25, suitKeeperBig: 0.3, suitKeeperOld: 0.25, suitTeacher: 0.25, suitTeacherOld: 0.25, suitThornling: 0.2, suitBlackIron: 0.2, suitCorsair: 0.2, suitNinja: 0.2, suitLorekeeper: 0.25, suitSeraph: 0.25, suitThicket: 0.25,
  suitWitch: 0.32, suitLoom: 0.2, suitStormWitch: 0.3, suitMoondancer: 0.3, suitTidecaller: 0.3, suitGalerunner: 0.32, suitRoseKnight: 0.32,
};
/** Bodies made as they're to be seen, long legs, hands and all: nothing of theirs is drawn out or leaned down, and the clips are fitted
    to them as to anybody who has been. Where the eyes are, from the joint of the neck. */
const MADE_WHOLE: Partial<Record<ModelName, { eyes: [number, number, number]; hair: ModelName; comes?: HairId; moves?: ModelName; shut?: boolean; ranks?: boolean; faces?: boolean; stocky?: boolean; bald?: boolean }>> = {
  // (One of an army: all of him's the one piece, hat, cape and all, as the rest of them are. See RANKS.)
  menKnight: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  menBlack: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true },
  menHooded: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  menBarb: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  menRogue: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  menRanger: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  menPaladin: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true },
  menOrc: { eyes: [0.076, 0.05, 0.29], hair: 'manHair', moves: 'mannequin', ranks: true, stocky: true },
  bigOrc: { eyes: [0.076, 0.05, 0.29], hair: 'manHair', moves: 'mannequin', ranks: true, stocky: true },
  // (And those of that build you can be: their heads are their own, and no hair of anybody's goes on them.)
  bigWarchief: { eyes: [0.076, 0.05, 0.29], hair: 'manHair', moves: 'mannequin', bald: true, stocky: true },
  bigSnowchief: { eyes: [0.076, 0.05, 0.29], hair: 'manHair', moves: 'mannequin', bald: true, stocky: true },
  bigKarrow: { eyes: [0.076, 0.05, 0.29], hair: 'manHair', moves: 'mannequin', bald: true, stocky: true },
  menMage: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', ranks: true, faces: true },
  mannequin: { eyes: [0.07, 0.1, 0.149], hair: 'manHair' },
  mannequinF: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose' },
  mannequinLite: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  mannequinFLite: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF' },
  suitRook: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitKing: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitLorne: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitVale: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitLoom: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitTowns: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitHob: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitVenn: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitTuck: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitReed: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitMaster: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitRanger: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitKnight: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitDuelist: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitWayfarer: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitNinja: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitCorsair: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitHighwayman: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitSandblade: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitWitch: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitStormWitch: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitCleric: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitMagpie: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF' },
  suitTidecaller: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitMoondancer: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitThicket: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF' },
  suitLorekeeper: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitRoseKnight: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF' },
  suitDruid: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitGalerunner: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitSeraph: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitPaladin: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitVampire: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitBlackIron: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitRegalia: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitHartKnight: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitForgehand: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitPixie: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'buns', moves: 'mannequinF', shut: true },
  suitMorningstar: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitFirstfire: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'short', moves: 'mannequinF', shut: true },
  suitStarhorn: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitHellkin: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitToySoldier: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitStormSkald: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitThunderguard: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitBearLord: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitCinderhelm: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitPaleKing: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitWildheart: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitThornling: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitSkywarden: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitStitched: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin' },
  suitDread: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitScribe: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitCraft: { eyes: [0.07, 0.1, 0.149], hair: 'manHair', moves: 'mannequin', shut: true },
  suitSmock: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitSelwyn: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitRime: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitKrane: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF' },
  suitKeeper: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitKeeperBig: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitKeeperOld: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitTeacher: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
  suitTeacherOld: { eyes: [0.069, 0.099, 0.141], hair: 'herHair', comes: 'loose', moves: 'mannequinF', shut: true },
};

// (Those cut over for the other body have that body's eyes, hair and moves, and the rest's as it was for the one they were cut from.)
/** Hers that wear a helmet or a pack, which long loose hair would come out round in tatters: it's cut short, or tied up. */
const KEPT: Partial<Record<TwinName, HairId>> = {
  suitPaladinHers: 'short', suitThunderguardHers: 'short', suitHartKnightHers: 'short', suitSkywardenHers: 'short', suitDreadHers: 'short', suitBearLordHers: 'short', suitWildheartHers: 'short', suitBlackIronHers: 'short', suitForgehandHers: 'buns',
  // (The plate on his shoulder's up by her cheek, and what hangs at her side would be lifted across her face by it.)
  suitKnightHers: 'tied',
};
for (const [name, { of, hers }] of Object.entries(TWINS) as [TwinName, (typeof TWINS)[TwinName]][]) {
  const to = MADE_WHOLE[hers ? 'mannequinF' : 'mannequin']!;
  MADE_WHOLE[name] = { eyes: to.eyes, hair: to.hair, comes: KEPT[name] ?? (hers ? 'loose' : 'short'), moves: hers ? 'mannequinF' : 'mannequin', shut: MADE_WHOLE[of]?.shut };
  SKIN_AREAS[name] = SKIN_AREAS[of];
  CLEAR[name] = CLEAR[of];
}

/** ...and everything they hold was made for a figure with fists like hams: so much of its size in a hand like yours. */
const SLIM: Partial<Record<NonNullable<CharacterOpts['weapon']>, number>> = { staff: 0.8, sword: 0.78, gauntlets: 0.56, hammer: 0.72, axe: 0.78, flail: 0.8, scythe: 0.82, spear: 0.86, bow: 0.84, daggers: 0.76, fans: 0.74, talismans: 0.8, mirror: 0.7, strings: 0.76, drum: 0.72, cannon: 0.64, ring: 0.8, chains: 0.72 };

/** ...and the hair, in all of them. */
const HAIR_AREA = [0.125, 0, 0.25, 0.25] as const;
/** Where a body made whole has its clothes, in its picture: of what's there, whatever's blue is the cloth that takes dye (the gold and the
    lining stay as they are). And its hair. */
const MADE_CLOTH: [number, number, number, number][] = [[0, 0.6667, 0.5, 1]];
const MADE_HAIR = [0.75, 0.5, 1, 0.5834] as const;
/** ...as dark as it comes, if nobody's chosen; and where it is in the picture that comes with the other kinds: all of it. */
const HAIR_COMES = '#1d1740';
const ALL_HAIR = [0, 0, 1, 1] as const;

// ---------------------------------------------------------------------------------------------------------------
// Getting a model ready, once: body parts merged into one mesh, clips split into upper and lower halves.

interface Prepared {
  scene: THREE.Group;
  /** The clips for a body of this build (every body of the same build has the same). */
  upper: Clips;
  lower: Clips;
  /** Those that'll be wanted before long whoever it is, and aren't ready yet: one's made a frame, or the first he runs he stops dead. */
  soon: string[];
}
/** Clips by name, each made ready when it's first wanted: there are sixty of them, and most figures only ever play a few. */
class Clips {
  /** Every bone that any of them has a say in, his legs' and all. */
  moves = new Set<string>();
  private made = new Map<string, THREE.AnimationClip>();
  constructor(
    private names: Set<string>,
    private make: (name: string) => THREE.AnimationClip,
  ) {}
  has(name: string) {
    return this.names.has(name);
  }
  get(name: string): THREE.AnimationClip | undefined {
    let c = this.made.get(name);
    if (!c && this.names.has(name)) this.made.set(name, (c = this.make(name)));
    return c;
  }
}
/** By build (how far apart every joint is, and which there are): what's been made ready for it. */
const fitted = new Map<string, Omit<Prepared, 'scene'>>();
const WHOLE: [number, number, number, number][] = [[0, 0, 1, 1]];
/** Whose headgear's a circlet or a wreath: it's fitted to whatever hair it's on. */
const BANDED = new Set<ModelName>(['suitSeraph', 'suitDruid', 'suitMorningstar', 'suitStarhorn', 'suitPaleKing', 'suitRegalia']);
for (const [name, { of }] of Object.entries(TWINS)) if (BANDED.has(of)) BANDED.add(name as TwinName);
// (Not the paladin's helm: there's no head under it, it is the head.)
const HEADGEAR = /^(?!Paladin_).*_(Hat|Helmet|Hood|Crown)$/;
const CAPE = /_(Cape|Cloak)$/;
const OWN_PIECE = /^(?!Paladin_Helmet$).*_(Hat|Helmet|Hood|Crown|Cape|Cloak|Quiver|Hair|Tucked|Shawl|Mask)$/;
const prepared = new Map<string, Prepared | null>();

/** The shared clips in two halves, for a figure that stands like this one: each fitted to its legs (see refit.ts), and the ways of
    going made for them (gait.ts). `made`: its measures as it was modelled; `moved`: how far the rebuild moved each joint from
    where it was in the bone before it; `big`: how much larger a skeleton it's on than the clips'; `tip`: how far its toes stick out. */
function clipsFor(scene: THREE.Group, made: Lower | undefined, moved: Map<string, THREE.Vector3>, big: number, tip = 0): Omit<Prepared, 'scene'> {
  const bones: THREE.Object3D[] = [];
  scene.traverse((o) => (o as THREE.Bone).isBone && bones.push(o));
  const key = `${big.toFixed(3)}|${tip.toFixed(1)}|${bones.map((o) => `${o.name}:${o.position.toArray().map((x) => x.toFixed(3)).join()}`).join(' ')}`;
  const has = fitted.get(key);
  if (has) return has;
  const library = modelNow('anims')!;
  const byName = new Map(library.animations.filter((c) => !c.tracks.some((t) => t.name.endsWith('.scale'))).map((c) => [c.name, c]));
  const theirs = measure(library.scene);
  const ours = measure(scene, made);
  if (tip) for (const l of ours?.legs ?? []) l.tip = tip;
  const slim = ours ? slimness(ours.half / ours.long) : 0;
  // The bones of the upper body: the spine and everything hung from it (arms, head).
  const above = new Set<string>();
  scene.getObjectByName('spine')?.traverse((o) => above.add(o.name));
  const names = new Set(bones.map((o) => o.name));
  const boneOf = (t: THREE.KeyframeTrack) => t.name.slice(0, t.name.lastIndexOf('.'));
  // (The clips that set a joint's place set it for the old build: moved on by as much as the joint was. A larger skeleton keeps its
  // own places, and moves from there by as much for its size: else a cast that sets the shoulders draws them in to a slight figure's,
  // and the arms with them into the chest.)
  const shifted = (t: THREE.KeyframeTrack) => {
    if (!t.name.endsWith('.position')) return t;
    const bone = boneOf(t);
    const own = scene.getObjectByName(bone)?.position;
    const was = library.scene.getObjectByName(bone)?.position;
    if (!own || !was || (!moved.has(bone) && big === 1)) return t;
    const c = t.clone();
    for (let i = 0; i < c.values.length; i++) c.values[i] = own.getComponent(i % 3) + (c.values[i] - was.getComponent(i % 3)) * big;
    return c;
  };
  // (And what a clip has nothing to say about, others do, is held where it is at rest. Left out, it's let go of by three.js when the last
  // clip to move it stops, and put back to how it was when that one started: as some blow had him then, bent double, and there he stayed
  // for as long as he only stood about.)
  const moving = new Set<string>();
  for (const clip of byName.values()) for (const t of clip.tracks) if (names.has(boneOf(t)) && !t.name.endsWith('.scale') && !boneOf(t).startsWith('toes')) moving.add(t.name);
  const whole = (clip: THREE.AnimationClip, top: boolean) => {
    const has = new Set(clip.tracks.map((t) => t.name));
    for (const name of moving) {
      const bone = name.slice(0, name.lastIndexOf('.'));
      if (has.has(name) || above.has(bone) !== top) continue;
      const o = scene.getObjectByName(bone)!;
      clip.tracks.push(name.endsWith('.position') ? new THREE.VectorKeyframeTrack(name, [0], o.position.toArray()) : new THREE.QuaternionKeyframeTrack(name, [0], o.quaternion.toArray()));
    }
    return clip;
  };
  const upper: Clips = new Clips(new Set([...byName.keys(), ...Object.keys(GAITS)]), (name) => {
    const clip = byName.get(isGait(name) ? topOf(name) : name)!;
    const top = closeIn(new THREE.AnimationClip(`${name}#up`, clip.duration, clip.tracks.filter((t) => above.has(boneOf(t))).map(shifted)), scene, Math.max(0.8, slim));
    const made = isGait(name) ? paced(top, GAITS[name].time) : top;
    return whole((swings(name) && swingArms(scene, name, made, lower.get(name)!)) || made, true);
  });
  for (const clip of byName.values()) for (const t of clip.tracks) if (names.has(boneOf(t))) upper.moves.add(boneOf(t));
  const lower: Clips = new Clips(new Set([...byName.keys(), ...Object.keys(GAITS)]), (name) => {
    const clip = byName.get(name);
    const legs = theirs && ours ? (isGait(name) ? strideOf(GAITS[name], ours) : refit(clip!, theirs, ours)) : null;
    const time = isGait(name) ? GAITS[name].time : clip!.duration;
    const kept = (t: THREE.KeyframeTrack) => (legs ? boneOf(t) === 'root' : true);
    // (His toes are his feet's own business: see toes.ts.)
    // (Which way the whole of him's turned to go sideways is in the clip it's made from.)
    const from = clip ?? (isGait(name) && SIDEWAYS.test(name) ? paced(byName.get(topOf(name))!, time) : undefined);
    const rest = from?.tracks.filter((t) => !above.has(boneOf(t)) && names.has(boneOf(t)) && kept(t)) ?? [];
    return whole(new THREE.AnimationClip(`${name}#low`, time, [...(legs ?? []), ...rest]), false);
  });
  const out = { upper, lower, soon: ['Running_A', 'Jogging', 'Walking_A', 'Jump_Idle'] };
  fitted.set(key, out);
  return out;
}

/** `hero`: the hat (or helm) and cape (or cloak) stay pieces of their own, so the wardrobe can take them off or dye them
    apart, and so does a quiver, which goes over the cape; everyone else's are merged into the body, to draw a whole army cheaply. */
function prepare(name: ModelName, hero = false, worn: Worn | null = null): Prepared | null {
  const key = hero ? `${name}:hero${worn ? `:${worn.hair}:${worn.covered}:${worn.specs}` : ''}` : name;
  if (prepared.has(key)) return prepared.get(key)!;
  // (With another head on, all but the head is as it was: the clips are the same ones.)
  const plain = worn ? prepare(name, hero) : null;
  if (worn && !plain) return null;
  const gltf = modelNow(name);
  // (Not without the clips: a figure prepared before they've loaded would stand frozen for good.)
  if (!gltf || !modelNow('anims')) return null;
  let out: Prepared | null = null;
  try {
    // (A copy: the two ways of preparing a model mustn't share one.)
    const scene = cloneSkinned(gltf.scene) as THREE.Group;
    scene.updateMatrixWorld(true);
    // (And each with a list of its own of where its bones lie. A copy has the one it was copied from's, and a cape's bone or a skirt's
    // is put on the end of that below: got ready a second time, he'd more of them than bones, and came apart.)
    if (MADE_WHOLE[name]) scene.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && ((o as THREE.SkinnedMesh).skeleton.boneInverses = [...(o as THREE.SkinnedMesh).skeleton.boneInverses]));
    // (The clips are made for the collection's smaller skeleton: on its larger one (the orc, the black knight) the hips
    // they set would stand them knee-deep in the ground, so where the hips go is scaled up to its own legs.)
    const ownHips = scene.getObjectByName('hips')?.position.y ?? 0;
    const clipHips = modelNow('anims')?.scene.getObjectByName('hips')?.position.y ?? 0;
    const whole = MADE_WHOLE[name];
    const big = !whole && clipHips > 0 && ownHips / clipHips > 1.15 ? ownHips / clipHips : 1;
    if (worn) behead(scene, headOf(worn.hair, worn.covered, worn.specs));
    mergeSkinnedParts(scene, hero || (whole && !whole.ranks) ? OWN_PIECE : null);
    // Smooth shading: the low-poly facets blend into round, toy-like surfaces (only really sharp corners stay crisp).
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      // (One made whole comes with how it's to be lit worked out: a face as if it were smooth.)
      if (m.isMesh && !whole) m.geometry = toCreasedNormals(m.geometry, (80 * Math.PI) / 180);
      else if (m.isMesh && /_(Hair|Tucked)$/.test(m.name)) m.geometry = mellowHair(m.geometry);
      else if (m.isMesh) mellowCloth(m.geometry, SKIN_AREAS[name] ?? []);
      const gloves = GLOVES[name];
      if (gloves && (m as THREE.SkinnedMesh).isSkinnedMesh) gloved(m as THREE.SkinnedMesh, gloves);
    });
    // Taller and leaner, made into the model's own rest pose (no bone is scaled, so nothing shears as it moves).
    const made = measure(scene) ?? undefined;
    if (made && whole) made.size = measure(modelNow('anims')!.scene)?.size ?? made.size;
    const build = (hero && HERO_BUILD[name]) || OWN_BUILD[name] || proportions();
    const moved = whole ? new Map<string, THREE.Vector3>() : rebuild(scene, build);
    if (whole) scene.traverse((o) => (o as THREE.Bone).isBone && moved.set(o.name, o.position.clone()));
    // (Where the eyes are, for whatever's to light in them: on the head, so they're there whatever size it's made. See `eyes` in cutaway.ts.)
    const [ex, ey, ez] = whole ? whole.eyes : big > 1 ? [0.17, 0.16, 0.63] : [0.21, 0.355, 0.43];
    for (const s of [-1, 1]) {
      const at = new THREE.Object3D();
      at.name = s < 0 ? 'eyer' : 'eyel';
      at.position.set(s * ex, ey, ez).multiplyScalar(whole ? 1 : build.head);
      scene.getObjectByName('head')?.add(at);
    }
    hangSkirts(scene);
    hangCapes(scene);
    if (!whole) easeJoints(scene);
    roomUnder(scene);
    const tip = tipOf(scene);
    // (What carries how high the clips have its feet: see `legLift`.)
    const soles = new THREE.Object3D();
    soles.name = SOLES;
    if (made) Object.assign(soles.userData, { tip, girth: girthOf(scene), flat: made.legs[0].ankleAt.y, low: made.legs[0].ballAt.y, balls: made.legs.map((l) => l.ball), fore: made.legs.map((l) => new THREE.Vector3(0, 0, 1).applyQuaternion(l.lies[2].clone().invert())), square: made.legs.map((l) => l.down[1].angleTo(new THREE.Vector3(0, 0, 1))) });
    scene.getObjectByName('hips')?.parent?.add(soles);
    out = { scene, ...(plain ?? clipsFor(scene, made, moved, big, tip)) };
  } catch (e) {
    console.warn(`could not prepare model ${name}`, e);
  }
  prepared.set(key, out);
  return out;
}

/** Hair of another kind, on a head to go with it (see hair.ts); whether there's a hat over it; and glasses. */
interface Worn {
  hair: HairId;
  covered: boolean;
  specs: boolean;
}
/** Those with a bare head to change for another, and the hair each comes with. */
const OWN_HAIR: Partial<Record<ModelName, HairId>> = { mage: 'tied', knight: 'short', rogue: 'waves', ranger: 'goatee', witch: 'loose', vampire: 'mane', ninja: 'high', barbarian: 'beard' };
/** Put another head on it: every point of it tied to the head bone, and set where that head's own points were told from. */
function behead(scene: THREE.Group, head: THREE.BufferGeometry | null) {
  if (!head) return;
  scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || !/_Head(_Hooded)?$/.test(m.name)) return;
    const k = m.skeleton.bones.findIndex((b) => b.name === 'head');
    if (k < 0) return;
    const g = head.clone().applyMatrix4(m.skeleton.boneInverses[k].clone().multiply(m.bindMatrix).invert());
    const n = g.attributes.position.count;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : k)), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
    m.geometry = g;
  });
}

/** By part of a model: the same, in plain numbers and every corner on its own. */
const unpackedParts = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/**
 * The arms, legs, body and head are separate skinned meshes on one skeleton: one mesh draws them in one go. Each part
 * comes with its own inverse bind matrices (its compression is folded into them), so each part's vertices are first
 * moved into the frame of the first part's skin.
 */
function mergeSkinnedParts(scene: THREE.Group, keep: RegExp | null) {
  const byMat = new Map<THREE.Material, THREE.SkinnedMesh[]>();
  scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || Array.isArray(m.material) || keep?.test(m.name)) return;
    const list = byMat.get(m.material) ?? [];
    list.push(m);
    byMat.set(m.material, list);
  });
  const toFloat = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => new THREE.BufferAttribute(flat(a), a.itemSize);
  const toUint16 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => new THREE.BufferAttribute(Uint16Array.from(flat(a)), a.itemSize);
  for (const parts of byMat.values()) {
    if (parts.length < 2) continue;
    const first = parts[0];
    const ref = first.skeleton;
    const ok = parts.every(
      (p) => p.parent === first.parent && p.matrix.equals(first.matrix) && p.bindMatrix.equals(first.bindMatrix) && p.skeleton.bones.length === ref.bones.length && p.skeleton.bones.every((b, i) => b === ref.bones[i]),
    );
    if (!ok) continue;
    const refInv0 = ref.boneInverses[0].clone().invert();
    const geos: THREE.BufferGeometry[] = [];
    let consistent = true;
    for (const p of parts) {
      // ref.inverse[i] * M = p.inverse[i] for every bone: M carries this part's vertices into the reference's frame.
      const M = refInv0.clone().multiply(p.skeleton.boneInverses[0]);
      for (let i = 1; i < ref.bones.length && consistent; i++) {
        const check = ref.boneInverses[i].clone().multiply(M);
        consistent = check.elements.every((v, k) => Math.abs(v - p.skeleton.boneInverses[i].elements[k]) < 1e-3);
      }
      if (!consistent) break;
      // (Unpacked once: a dozen townsfolk with a dozen heads of hair all have the one body.)
      let whole = unpackedParts.get(p.geometry);
      if (!whole) {
        const src = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry;
        whole = new THREE.BufferGeometry();
        for (const k of ['position', 'normal', 'uv', 'skinWeight']) {
          const a = src.getAttribute(k);
          if (a) whole.setAttribute(k, toFloat(a));
        }
        const si = src.getAttribute('skinIndex');
        if (si) whole.setAttribute('skinIndex', toUint16(si));
        unpackedParts.set(p.geometry, whole);
      }
      const g = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(whole.attributes)) g.setAttribute(k, k === 'position' || k === 'normal' ? a.clone() : a);
      g.applyMatrix4(M);
      geos.push(g);
    }
    if (!consistent) continue;
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    // (Which corners were whose: what's clothes and what's a leg inside them is told by it. See scripts/measure-figures.mjs.)
    merged.userData.parts = parts.map((p, i) => ({ name: p.name, count: geos[i].attributes.position.count }));
    const mesh = new THREE.SkinnedMesh(merged, first.material);
    mesh.name = first.name.replace(/_[A-Za-z]+$/, '') + '_Merged';
    mesh.position.copy(first.position);
    mesh.quaternion.copy(first.quaternion);
    mesh.scale.copy(first.scale);
    first.parent!.add(mesh);
    mesh.bind(ref, first.bindMatrix);
    for (const p of parts) p.removeFromParent();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Materials

/** Dye, on those made whole. Where the gold of a trim runs into the blue of the cloth in the picture there's a mud of the two, which is
    neither, and was left as it was: a dark line down both sides of all of it. So it's told how much of each there is, and is that much
    gold and that much whatever the cloth's been dyed. And his jumper, under the robe, is the robe's colour behind and over the
    shoulders, where there's nothing else to cover it if he's no cape on. */
const MADE_DYE = `vec3 dyed = uDye * clamp(lum * 9.0 + 0.55, 0.0, 1.25);
    vec3 was = max(diffuseColor.rgb, vec3(0.0001));
    float q = was.b / was.r;
    float some = clamp((0.855 * q - 0.058) / (0.04 + 0.838 * q), 0.0, 1.0);
    // (Gold in shadow's only darker, and keeps its shadow; and a pale cloth's far brighter than such a mud could be.)
    float trim = inDye * smoothstep(0.4, 0.46, was.g / was.r) * smoothstep(0.02, 0.1, some) * (1.0 - smoothstep(0.15, 0.4, (was.r - 0.855 + 0.838 * some) / was.r));
    inDye *= smoothstep(0.42, 0.66, 1.0 - max(was.r, was.g) / was.b);
    #ifdef SF_JUMPER
    if (vMapUv.x > 0.53 && vMapUv.x < 0.97 && vMapUv.y > 0.118 && vMapUv.y < 0.334)
      inDye = max(1.0 - smoothstep(-0.03, 0.0, vRest.z), smoothstep(0.082, 0.09, abs(vRest.x)));
    #endif
    diffuseColor.rgb = mix(mix(was, mix(vec3(0.855, 0.434, 0.058), dyed, some), trim), dyed, inDye);`;
/** Each of an army has one of four faces (see `faceOf`): there are four in the picture, and the first's shifted over to his (and his hair to
    its own color of the four that are side by side). Nothing more's drawn for it; and far off it's told from a number each of them has anyway. */
const HAIRS = 'vMapUv.x > 0.5 && vMapUv.x < 0.625 && vMapUv.y < 0.0417';
function faced(mat: THREE.Material, seed: number) {
  const own = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  const uFace = { value: faceOf(seed) };
  mat.userData.face = uFace;
  mat.onBeforeCompile = (shader, renderer) => {
    own.call(mat, shader, renderer);
    shader.uniforms.uFace = uFace;
    shader.vertexShader = `uniform float uFace;\n${shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
	float face = uFace;
	if ( vMapUv.x < 0.25 && vMapUv.y < 0.3333 ) vMapUv += vec2( 0.25 * mod( face, 2.0 ), 0.33333 * floor( face * 0.5 ) );
	else if ( ${HAIRS} ) vMapUv.x += 0.125 * face;`,
    )}`;
  };
  mat.customProgramCacheKey = () => `${key}-faced`;
}
/** What's between one strand and the next, a little darker than they are: with the light as soft as it is, a head of one bright color was
    flat from behind. (Darker, and next to no lighter: it's none the shinier for it.) */
const STRANDS = ' + clamp(dot(texture2D( map, vMapUv ).rgb - texture2D( map, vMapUv, 5.0 ).rgb, vec3(0.299, 0.587, 0.114)) * 30.0, -0.32, 0.04)';
/** How light a head of hair is at any point of it: its own painted light and dark, and the dark of it gentler the paler the hair. (The
    tips of white hair, as dark as a black head's, were blotches on it.) */
const SHADE = (strands: string) => `mix(1.0, clamp(lum * 9.0 + 0.45, 0.0, 1.5)${strands}, mix(1.0, 0.45, smoothstep(0.3, 0.75, dot(uHair, vec3(0.2126, 0.7152, 0.0722)))))`;
/** Their clothes' picture a size down, so a line on it's as broad as the lines on everything round them; and their face as it is. */
const blurred = (by: string) =>
  THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${by} )`).replace('diffuseColor *= sampledDiffuseColor;', `if (${by} > 1.0) sampledDiffuseColor = mix(sampledDiffuseColor, texture2D( map, vMapUv, 2.2 ), 0.22 * SF_MELLOW);
	diffuseColor *= sampledDiffuseColor;`);
function plasticFrom(src: THREE.Material, dye?: string, areas?: [number, number, number, number][], skin?: string, bare?: [number, number, number, number][], hair?: string, made = false, locks: readonly [number, number, number, number] = made ? MADE_HAIR : HAIR_AREA, who = ''): THREE.MeshPhongMaterial {
  const s = src as THREE.MeshStandardMaterial;
  const glowing = /glow/i.test(s.name);
  const mat = new THREE.MeshPhongMaterial({
    // (Whatever's alight inside a thing of ours is the color it's painted: the skulls' eyes come with a picture of theirs.)
    color: glowing && s.map ? '#ffffff' : s.color,
    map: s.map,
    // A soft satin sheen, like a vinyl toy: smooth, but not wet.
    shininess: 22,
    specular: new THREE.Color('#111111'),
    emissive: glowing ? (s.map ? new THREE.Color('#7df9ff') : s.color.clone()) : new THREE.Color('#000000'),
    emissiveIntensity: glowing ? 1.2 : 0,
  });
  mat.name = s.name; // (some armour's told by it: see surface.ts)
  // (The new bodies' clothes are cut from one layer: you can see into a shoulder plate, or up a sleeve, and there has to be
  // an inside to see. Their shadows are still cast by their backs, as everybody's are, or they'd fall on themselves.)
  if (made && s.side === THREE.DoubleSide) {
    mat.side = THREE.DoubleSide;
    mat.shadowSide = THREE.BackSide;
  }
  plastic(mat, true);
  const lit = cutFrom(who) === 'suitPaleKing';
  if (made) {
    mat.defines = { ...mat.defines, SF_MADE: '', ...(/^mannequin/.test(who) ? { SF_JUMPER: '' } : lit ? { SF_LIT: '' } : /Orc$|^big/.test(who) ? { SF_OWN: '' } : {}) };
    (mat.userData.seat as Seat).soft.value = seatOf(cutFrom(who)).soft.value;
  }
  const cloth = !!(dye && areas?.length && s.map);
  const tone = !!((skin || hair) && bare?.length && s.map);
  if (cloth || tone) {
    const gloss = mat.onBeforeCompile;
    // Recolour the cloth swatches, keeping their light-to-dark shading; and the skin, which is given as it should look
    // at the middle of its own (so it keeps its warmer shadows, but not its colour).
    const rects = (from: [number, number, number, number][] | undefined, n: number) => Array.from({ length: n }, (_, i) => new THREE.Vector4(...(from?.[i] ?? [-1, -1, -1, -1])));
    const uDye = { value: new THREE.Color(dye ?? '#ffffff') };
    if (cloth) mat.userData.dye = uDye; // (so a soldier's can be changed on his back: see `coatOf` in coats.ts)
    const uRects = { value: rects(cloth ? areas : undefined, 4) };
    // (Lifted, the dark ones most: what light there is on a face takes them darker than they were chosen, and the eyes
    // and the lines of the face are lost in them.)
    const lifted = new THREE.Color(skin ?? '#ffffff');
    lifted.setRGB(Math.pow(lifted.r, 0.72), Math.pow(lifted.g, 0.74), Math.pow(lifted.b, 0.76));
    const uSkin = { value: lifted };
    const uBare = { value: rects(skin ? bare : undefined, 2) };
    // (Hair's in the same place in all of them; its own shading, from light at the top to dark, is put back.)
    const uHair = { value: new THREE.Color(hair ?? '#ffffff') };
    const uLocks = { value: new THREE.Vector4(...(hair ? locks : ([-1, -1, -1, -1] as const))) };
    mat.onBeforeCompile = (shader, renderer) => {
      gloss.call(mat, shader, renderer);
      shader.uniforms.uDye = uDye;
      shader.uniforms.uRects = uRects;
      if (tone) {
        shader.uniforms.uSkin = uSkin;
        shader.uniforms.uBare = uBare;
        shader.uniforms.uHair = uHair;
        shader.uniforms.uLocks = uLocks;
      }
      shader.fragmentShader = `uniform vec3 uDye;
uniform vec4 uRects[4];
${tone ? 'uniform vec3 uSkin;\nuniform vec4 uBare[2];\nuniform vec3 uHair;\nuniform vec4 uLocks;' : ''}
float within(vec4 r, vec2 p) { return step(r.x, p.x) * step(p.x, r.z) * step(r.y, p.y) * step(p.y, r.w); }
` + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `${made ? blurred(locks === ALL_HAIR ? '1.25' : '(vMapUv.x < 0.5 && vMapUv.y < 0.6666 ? 0.25 : 1.25)') : '#include <map_fragment>'}
  {
    float inDye = 0.0;
    for (int i = 0; i < 4; i++) inDye = max(inDye, within(uRects[i], vMapUv));
    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
    ${tone ? 'float inSkin = max(within(uBare[0], vMapUv), within(uBare[1], vMapUv));\n    diffuseColor.rgb = mix(diffuseColor.rgb, uSkin * clamp(lum / 0.587, 0.6, 1.3), inSkin);\n    diffuseColor.rgb = mix(diffuseColor.rgb, ' + (made ? `uHair * ${SHADE(locks === ALL_HAIR ? STRANDS : '')}` : 'uHair * (1.16 - 2.0 * vMapUv.y)') + ', within(uLocks, vMapUv));' : ''}
    ${made ? `#ifdef SF_LIT
    if (vMapUv.x > 0.5 && vMapUv.x < 0.75 && vMapUv.y > 0.5 && vMapUv.y < 0.5834) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.85, 1.0), smoothstep(0.02, 0.2, lum));
    #endif
    ` + MADE_DYE : 'diffuseColor.rgb = mix(diffuseColor.rgb, uDye * clamp(lum * 2.6 + 0.16, 0.0, 1.25), inDye);'}
  }`,
      );
      // (A king's eyes, that were alight on his old body too.)
      if (lit)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  if (vMapUv.x > 0.5 && vMapUv.x < 0.75 && vMapUv.y > 0.5 && vMapUv.y < 0.5834) totalEmissiveRadiance += diffuseColor.rgb * 1.5 * smoothstep(0.2, 0.7, diffuseColor.g);',
        );
    };
    mat.customProgramCacheKey = () => (tone ? 'legendstale-plastic-dye-skin' : 'legendstale-plastic-dye') + (made ? (locks === ALL_HAIR ? '-locks' : '-made') : '');
  }
  return mat;
}

// ---------------------------------------------------------------------------------------------------------------
// The halves of the animation

/** How long an arm takes to go up into a wave or a shrug, and down again. */
const RAISED = 0.3;
const LOWERED = 0.6;
/** Coming to a stand, his legs are quick to know how they'll stand: his feet are on their way there (see plant.ts). */
const SETTLES = 0.16;
/** So many times quicker than it was made, a clip's blow is by between two frames. */
const SQUEEZED = 1.6;
/** On the floor, or on the way down to it, or up from it. */
const LAID_OUT = /^(Lie|Sit|Death)/;

class Layer {
  cur: THREE.AnimationAction | null = null;
  curName = '';
  /** Seconds left of a one-off (a cast, a swing); while it runs, the feet don't take this half over. */
  busy = 0;
  /** A one-off that holds its last frame (a fall) until released. */
  held = false;
  /** A change of pace to come: once the clip has got this far (in its own seconds), it goes on at this speed. */
  private shift: { at: number; speed: number } | null = null;
  /** The clips it's played: two of each it's had to go from to itself. */
  private actions = new Map<string, THREE.AnimationAction[]>();
  /** Every one there's still any of, the last the one it's going to; how much of each there was when it was sent for; and how far
      over to it it's got. (Its own sums, and not the mixer's: they always come to one. A clip sent for again part-way through, or
      twice running, used to come to less than that, and what's put in to make it up is how the figure was made to begin with, its arms
      stuck out to the sides: there was a flash of it at the start of every fall.) */
  private live: { a: THREE.AnimationAction; from: number }[] = [];
  private over = 1;
  private fade = 0;
  constructor(
    private mixer: THREE.AnimationMixer,
    private clips: Clips,
  ) {}
  /** One of a clip's own that isn't in use, or is least. */
  private action(name: string, spare: boolean) {
    let all = this.actions.get(name);
    if (!all) {
      const clip = this.clips.get(name);
      if (!clip) return undefined;
      this.actions.set(name, (all = [this.mixer.clipAction(clip)]));
    }
    if (!spare || !this.live.some((l) => l.a === all[0])) return all[0];
    if (all.length < 2) {
      const clip = all[0].getClip();
      // (The same tracks, under another name.)
      all.push(this.mixer.clipAction(new THREE.AnimationClip(clip.name, clip.duration, clip.tracks)));
    }
    return all.find((a) => !this.live.some((l) => l.a === a)) ?? all.find((a) => a !== this.cur)!;
  }

  /** The one it's on got through by how far he moves in it, and not by the clock (see handover.ts): how far in, of how long, and how. */
  private even: { t: number; of: number; way: Float32Array } | null = null;
  /** (Each frame, before the clips move on.) */
  pace(dt: number) {
    if (this.even && this.cur) {
      this.even.t += dt;
      this.cur.time = evened(this.even.way, this.even.t / this.even.of) * this.cur.getClip().duration;
    }
    if (this.shift && this.cur && this.cur.time >= this.shift.at) {
      this.cur.timeScale = this.shift.speed;
      this.shift = null;
    }
    if (this.over >= 1 || dt <= 0) return;
    this.over = this.fade > 0 ? Math.min(1, this.over + dt / this.fade) : 1;
    this.weigh();
  }
  private weigh() {
    const k = this.over;
    const last = this.live.length - 1;
    if (k >= 1) {
      for (let i = 0; i < last; i++) this.live[i].a.stop();
      this.live.splice(0, last);
      this.live[0]?.a.setEffectiveWeight(1);
      return;
    }
    this.live.forEach(({ a, from }, i) => a.setEffectiveWeight(from * (1 - k) + (i === last ? k : 0)));
  }

  has(name: string) {
    return this.clips.has(name);
  }

  play(name: string, opts: { loop: boolean; duration?: number; fade?: number; at?: number; speed?: number; shift?: { at: number; speed: number }; even?: Float32Array }) {
    const clip = this.clips.get(name);
    if (!clip) return;
    this.shift = opts.shift ?? null;
    this.even = null;
    const scale = opts.duration ? clip.duration / opts.duration : (opts.speed ?? 1);
    if (name === this.curName && opts.loop && this.cur?.loop === THREE.LoopRepeat) {
      this.cur.timeScale = scale;
      return;
    }
    // (Back to one it's not quite left: it's taken up where it is. Otherwise it's from the start of it, or wherever's asked.)
    const back = opts.loop && opts.at === undefined ? this.live.find((l) => l.a.loop === THREE.LoopRepeat && l.a.getClip().name === clip.name) : undefined;
    const a = back?.a ?? this.action(name, true)!;
    const had = this.live.find((l) => l.a === a);
    for (const l of this.live) l.from = l.a.getEffectiveWeight();
    if (had) this.live.splice(this.live.indexOf(had), 1);
    this.live = this.live.filter((l) => l.from > 1e-3 || void l.a.stop());
    if (!back) {
      if (had) had.from = 0;
      a.reset();
      a.setLoop(opts.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      a.clampWhenFinished = !opts.loop;
      if (opts.at !== undefined) a.time = opts.at;
      a.play();
    }
    a.timeScale = scale;
    if (opts.even && opts.duration && scale > SQUEEZED) {
      this.even = { t: 0, of: opts.duration, way: opts.even };
      a.timeScale = 0;
    }
    this.live.push(had ?? { a, from: 0 });
    this.fade = opts.fade ?? 0.18;
    this.over = this.live.length > 1 && this.fade > 0 ? 0 : 1;
    // (Whatever there was of one that's had to be started over goes to the rest.)
    const all = this.live.reduce((n, l) => n + l.from, 0);
    if (all > 0) for (const l of this.live) l.from /= all;
    else this.over = 1;
    this.weigh();
    this.cur = a;
    this.curName = name;
  }

  time() {
    return this.cur?.time ?? 0;
  }

  /** Straight to a clip, this far through it (0..1), with nothing left of whatever there was. */
  cut(name: string, u: number) {
    this.over = 1;
    this.weigh();
    this.play(name, { loop: true, fade: 0, at: u * this.length(name) });
    this.seek(u * this.length(name));
  }
  /** Put it there. */
  seek(t: number) {
    if (this.cur) this.cur.time = t;
  }
  /** How long a clip is, played as it was made. */
  length(name: string) {
    return this.clips.get(name)?.duration ?? 0;
  }
}

// ---------------------------------------------------------------------------------------------------------------

export interface Character {
  root: THREE.Group;
  /** False when the model wasn't there and the simple figure stands in. */
  animated: boolean;
  /** Materials to flash when hit (their emissive is free to set). */
  flash: THREE.MeshPhongMaterial[];
  /** The glowing end of a staff, if it holds one. */
  tip?: THREE.Mesh;
  tipHalo?: THREE.Mesh;
  /** The meshes that cast shadows (turned off far away). */
  casters: THREE.Mesh[];
  /** The mana sword's blade (scaled along y to light it), if it holds one. */
  blade?: THREE.Group;
  /** The nine names up a king's sword, the first by the hand: which of them are lit is up to the scene. */
  names?: THREE.Object3D[];
  /** The lights up the back of the Tenth Step's blade: how many of them show is up to the scene, too. */
  steps?: THREE.Mesh;
  /** The ball on its chain, if that's what it holds: where a blow has it, and how much is stuck to it, are up to the scene. */
  flail?: LiveFlail;
  /** The ring, if that's what's thrown: where a blow has it. */
  ring?: LiveRing;
  /** Places on a weapon that burns (along a scythe's blade): the scene lights wisps of flame at them. */
  aura?: THREE.Object3D[];
  /** What it has in its hands, the right then the left (whichever there are): a resonant weapon's light is hung on them. */
  arms: THREE.Object3D[];
  /** Feet: standing, walking, running or in the air (speed in units a second). */
  /** The legs' gait for this speed. `how.dir`: going backwards or sideways while facing ahead; `how.idle`: the clip to
      stand in when still (on guard, say) in place of the usual one. */
  locomote(speed: number, airborne: boolean, how?: { dir?: Aside; idle?: string }): void;
  /** The arms only: a cast or a swing, over this many seconds. `from`: joined part-way through (that share of the
      clip already gone, the rest played over the time given); `then`: another to follow it at once. */
  gesture(clip: string, duration: number, opts?: { at?: number; fade?: number; from?: number; then?: { clip: string; time: number }; easy?: boolean }): void;
  /** A cut with a sword (see cuts.ts), over whatever the legs are doing. (`windup`: how long till it lands, if not its own.
      `tell`: drawn back early and held there, and let go with only just time to land when it's to: how a foe shows you one.) */
  cut(name: CutName, windup?: number, pace?: number, tell?: boolean): void;
  /** How far round a cut has turned it, past the way it faces. */
  readonly round: number;
  /** The blow itself is going through (not drawn back for it, nor done with it); null when there's no cut. */
  readonly landing: boolean | null;
  /** The whole body: a dodge, a fall. `hold` keeps its last frame until release(). `from`: as for a gesture. `even`: a cinematic's, with no
      moment of its own to land at: if there's little time for it, that's spread evenly over it. */
  whole(clip: string, duration: number, hold?: boolean, from?: number, even?: boolean): void;
  /** A blow, timed to land: the clip is hurried or held back so that the moment its weapon meets its mark (`hitAt`, as
      a share of the clip: each clip's own, they differ widely) comes `windup` seconds from now, and from there it
      goes on at its own pace (`follow` times it), so the swing carries on through and isn't snapped back from.
      `body`: the whole of him in it, not just the arms. Returns how long it all takes. */
  strike(clip: string, windup: number, hitAt: number, body: boolean, follow?: number): number;
  /** The right hand's slot (what it holds lies along its y): for a trail off a swung blade. */
  hand?: THREE.Object3D;
  /** Drawn back for a blow and held there: the clip runs to `to` of itself over `time` and stops, until something else plays. */
  wind(clip: string, time: number, to: number): void;
  release(): void;
  /** A knock to the spine (it rocks and settles): `k` > 0 forward, < 0 back; `side` > 0 to its right. */
  jolt(k: number, side?: number): void;
  /** Its weight into a blow of its own landing this long from now: drawn back, then driven through. */
  push(windup: number, k?: number, turn?: number): void;
  /** True while a gesture or whole-body move is playing. */
  busy(): boolean;
  /** What its legs are in the middle of, and how far through it (0..1); and put there, with no easing into it: somebody who's been drawn
      some other way till this moment (see drill.ts). */
  where(): { clip: string; u: number };
  take(clip: string, u: number, cut?: { name: CutName; t: number; /** Seconds more he's to hold it, and then till it lands. */ wait: number; left: number }): void;
  /** How fast it goes over the ground in a way of going, played as made; and how long its legs are, to most people's. */
  covers(gait: GaitName): number;
  readonly reach: number;
  /** One of an army: which of them he is, and so which face he has. */
  named?(uid: number): void;
  /** Stands and goes as somebody acted it (see human.ts), which is another man altogether from the clips: he's to be learnt so, too. */
  readonly acted?: boolean;
  /** Nothing to do but stand there (not in a cinematic, nor falling out of the sky): what's held may be carried at rest. */
  ease: boolean;
  /** What's held has been put away (see `drawArms` in scene.ts): he stands and goes about as if there were nothing in his hands. */
  empty: boolean;
  /** The legs let go of a blow that had the whole of him, to walk: the rest of him goes on with it. */
  stride(): void;
  /** On crystal wings, and off the ground: how they're doing (null: they're only at his back). */
  wing: Aloft | null;
  /** Near the points of those wings, left and right (for the light they leave behind). */
  tips?: [THREE.Object3D, THREE.Object3D];
  /** How much there is of Windborne's wings (0: none): they're made when they're first wanted (see galewings.ts). */
  gale: number;
  /** Something done with one hand (talking, holding a page up) over however they're standing, `k` of the way into it. */
  aside: { pose: Stance; k: number } | null;
  /** How far round something else has him, and how much of his size (see loose.ts). */
  spun?: Loose['spun'];
  /** With a grimoire, and a use for it: held open over the left hand (see tome.ts), and what's being cast from it. */
  tome: { cast: Tome | null } | null;
  /** How far the left hand is up under it (0..1). */
  readonly reading: number;
  /** Set by a special move's script: the body held in this stance, over whatever clip plays (null: let go). */
  stance: Stance | null;
  /** How it's going just now, for what its feet do between one way of going and the next (see footwork.ts); null: nothing's to be
      done about it. */
  motion: Going | null;
  /** The ground he's on, if it isn't flat (null: it is, or he isn't on it). */
  land: Land | null;
  /** ...and once there's been any, the feet themselves. */
  feet: Footwork | null;
  /** Dashing, and held so (null: not, or not any more: it's let go of over the next moment). */
  dash: Stance | null;
  /** Set by a scripted move: walking or running, this far along (metres), the feet kept to the ground covered. */
  gait?: { clip: string; metres: number } | null;
  update(dt: number): void;
  /** Set by whoever lays him down, for the one update: how far up off the ground it's lifted him (metres). */
  raised: number;
  /** Too far off for his cape to be worth moving every frame. */
  far?: boolean;
  /** A shoulder cannon's recoil, this long from now (nothing, for anyone without one). */
  kick(delay: number): void;
}

/** What the wings are doing: open or folded, how many strokes they've beaten, and how near they are to full speed (0..1). */
export interface Aloft {
  open: boolean;
  beats: number;
  fast: number;
}

export interface CharacterOpts {
  /** A woman: she's on a body of her own, and not a man's with other hair (see MADE_WHOLE). */
  woman?: boolean;
  /** Hat and cape colour (or the tabard of a nation's soldier). */
  dye?: string;
  /** Staff tip colour, for those who hold staffs. */
  tip?: string;
  /** The hero's weapon: a staff (the default), nothing in hand (a grimoire floats beside), the mana sword's hilt, or one
      of the arms. */
  weapon?: Exclude<WeaponKind, 'grimoire'> | 'none';
  /** Which staff it is, for one who carries one of the hero's. */
  staff?: StaffId;
  /** The mana sword's blade colour (or the main colour of a fan, a tag, a cannon), and a second for its trim. */
  blade?: string;
  trim?: string;
  /** The mage's hat and cape (shown unless false), and a dye for each alone. */
  hat?: boolean;
  cape?: boolean;
  hatDye?: string;
  capeDye?: string;
  /** ...and one chosen for what the new bodies have on their backs (which otherwise comes as it was made). */
  shawlDye?: string;
  /** The hero's skin (as the figure comes, if not given). */
  skin?: string;
  /** Hair of another kind, and its colour (as the figure comes, if not given); and a pair of glasses. */
  hair?: HairId;
  hairColor?: string;
  glasses?: boolean;
  /** Eyes that burn this color in a dark face (on one made whole). */
  glare?: string;
  /** Without the beard an outfit comes with (on one made whole). */
  shaven?: boolean;
  /** One of theirs that never sets a foot down (see `floats` in manners.ts). */
  floats?: boolean;
  /** The hero only: wear another figure altogether (a knight's plate, a skeleton's bones) in place of the mage's. */
  outfit?: ModelName;
  /** What they've on, where they're on a body made whole (see `madeOver` in scene.ts). */
  suit?: ModelName;
  /** The hero only: in place of the outfit's own hat, the one off this figure's head, or one made here. */
  headwear?: ModelName | MadeHat;
  /** Which form it is, for how it moves (see manners.ts); as everybody does, if not given. */
  form?: OutfitId;
  /** Overall size (the sim's unit scale). */
  scale?: number;
  /** The hero only: the figure this much bigger than it'd be, and what's in its hands the same as ever. */
  size?: number;
  /** Made of night sky (see `starlit` in aura.ts), whoever they are. */
  starlit?: (m: THREE.Material) => void;
  /** What's in their hands has been kingforged (see `gild` in finery.ts). */
  gild?: (o: THREE.Object3D) => void;
  /** A long skirt, and the colour round its hem (see gown.ts). */
  gown?: [cloth: string, trim: string];
  /** A child: the head's bigger for the rest of them. */
  child?: boolean;
  seed?: number;
  /** The hero only: a demon's sword (a black blade with teeth of crystal) and wings of red crystal at the back. */
  demon?: boolean;
  /** ...and wings of their own, whatever they're holding. */
  wings?: WingKind;
}

/** Wings of red crystal: on each side a fan of long shards out of the shoulder blades, each a glowing core in a
    softer glow. One drawing for both glows and one for both cores; they're turned by the caller (a slow beat). */
function crystalWings(color: string): { group: THREE.Group; left: THREE.Group; right: THREE.Group } {
  const group = new THREE.Group();
  const shard = new THREE.OctahedronGeometry(1, 0);
  const halves: THREE.Group[] = [];
  const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const coreMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.12) });
  for (const side of [1, -1]) {
    const half = new THREE.Group();
    const glows: THREE.BufferGeometry[] = [];
    const cores: THREE.BufferGeometry[] = [];
    // (A leading spar goes up and out from the shoulder blade; seven blades hang off it like a bat's fingers, the first
    // swept up along it and the last pointing down and out, the middle ones longest, so the half reads as a wing from
    // in front as well as behind.)
    const add = (rx: number, ry: number, a: number, len: number, w: number, back: number) => {
      const m = new THREE.Matrix4().makeTranslation(rx, ry, 0).multiply(new THREE.Matrix4().makeRotationZ(-side * a)).multiply(new THREE.Matrix4().makeRotationX(-back)).multiply(new THREE.Matrix4().makeTranslation(0, len * 0.5, 0));
      glows.push(shard.clone().scale(w, len * 0.5, w * 0.45).applyMatrix4(m));
      cores.push(shard.clone().scale(w * 0.4, len * 0.46, w * 0.2).applyMatrix4(m));
    };
    const spar = 0.95;
    const sa = 0.95;
    add(0, 0, sa, spar * 1.25, 0.09, 0.25);
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const along = spar * (0.25 + 0.75 * k);
      add(side * Math.sin(sa) * along, Math.cos(sa) * along, 1.05 + k * 1.35, 0.55 + 0.6 * Math.sin(Math.PI * (0.15 + 0.7 * k)), 0.085, 0.3 + 0.1 * k);
    }
    const g = new THREE.Mesh(mergeGeometries(glows)!, glowMat);
    const c = new THREE.Mesh(mergeGeometries(cores)!, coreMat);
    g.renderOrder = 4;
    half.add(g, c);
    half.position.x = side * 0.08;
    halves.push(half);
    group.add(half);
  }
  return { group, left: halves[0], right: halves[1] };
}

/** Which way a blow carries the trunk round (+ from its right across to its left), by its clip: a level slice most, a
    slanting one less, a chop or a thrust not at all (a spin turns the whole of him already). */
export function twistOf(clip: string): number {
  if (clip.includes('Slice_Horizontal') || clip.endsWith('2H_Melee_Attack_Slice') || clip.includes('Dualwield_Melee_Attack_Slice')) return 1;
  if (clip.includes('Slice_Diagonal')) return 0.7;
  if (clip.includes('Punch_B')) return -0.6;
  if (clip.includes('Punch')) return 0.6;
  return 0;
}

/** The ninja's run: bent low into it, both arms streaming out behind, down and a little apart (the legs, and with JOG
 *  everything, left as the clip has them). They get there down past the hips (DROP), never straight through. */
/** How slight a figure is for the length of its legs, by how far each hip is from the middle (in legs): see `Now` in manners.ts. The
    larger ones aren't at all. */
const slimness = (near: number) => Math.min(1, Math.max(0, (0.28 - near) / 0.12));
/** ...and how far that is. */
const hipsOf = ([l, r]: Leg[]) => Math.abs(l[0].position.x - r[0].position.x) / 2 / (l[1].position.length() + l[2].position.length());
/** How long it takes to go from one blow into the next (seconds), if it's no distance. */
const TAKEN_UP = 0.075;
/** How fast each of it's going, so much of a second apart; and it gone on that way for so much longer. (Not his feet: those are where they're put.) */
const GO_ON = ['drop', 'hip', 'lean', 'twist', 'tip', 'nod', 'look'] as const;
const ROUND_ON = ['r', 'l', 'rt', 'lt'] as const;
function speedOf(out: Stance, was: Stance, now: Stance, dt: number) {
  if (dt <= 0) return;
  for (const n of GO_ON) out[n] = (now[n] - was[n]) / dt;
  for (const w of ROUND_ON) for (let j = 0; j < 3; j++) out[w][j] = (now[w][j] - was[w][j]) / dt;
}
function onFrom(s: Stance, speed: Stance, by: number) {
  for (const n of GO_ON) s[n] += Math.max(-8, Math.min(8, speed[n])) * by;
  for (const w of ROUND_ON) {
    const long = Math.hypot(s[w][0], s[w][1], s[w][2]);
    if (long < 1e-3) continue;
    for (let j = 0; j < 3; j++) s[w][j] += Math.max(-9, Math.min(9, speed[w][j])) * by;
    // (Round, at the length it was: an arm's as long as it is.)
    const now = Math.hypot(s[w][0], s[w][1], s[w][2]) || 1;
    for (let j = 0; j < 3; j++) s[w][j] *= long / now;
  }
}
/** As fast as a foot's put anywhere in a blow (leg's lengths a second). */
const LUNGES = 12;
/** ...and how high off the ground, on its way (the same). */
const PICKED_UP = 0.13;
/** A foot on from where it was (`was`, written over) to where it's to be (`to`, and that too), by no more than `most`. */
function stepped(was: Three, to: Three, most: number) {
  const far = Math.hypot(to[0] - was[0], to[1] - was[1], to[2] - was[2]);
  const k = far > most ? most / far : 1;
  for (let i = 0; i < 3; i++) to[i] = was[i] += (to[i] - was[i]) * k;
}
const JOG: Stance = { ...REST, drop: 0, walk: 1, rs: 1, ls: 1 };
/** A walk with a wand: down at the side and swinging a little, its tip ahead (the clip would have it up on the shoulder
 *  like a hoe). */
/** ...and at a run: pumped with the arm, the tip ahead of it and out from the face. */
const DASHING: Stance = { ...JOG, pump: 1, r: [-0.26, -0.68, 0.16], rs: 0.99, rt: [-0.32, 0.16, 0.92] };
const AMBLE: Stance = { ...JOG, pump: 1, r: [-0.26, -0.9, 0.12], rs: 0.8, rt: [-0.08, -0.45, 0.9] };
/** A tall staff at either: level at the side, its head up ahead, the arm hardly swinging (it'd sweep it through a hat). */
const LEVEL: Stance = { ...JOG, pump: 1, r: [-0.36, -0.74, 0.1], rs: 0.3, rt: [-0.16, 0.24, 0.95] };
/** Which way whatever's in the right hand points, in the air. */
const AIMED: Three = [-0.4, 0.3, 0.86];
/** Fists the size of buckets: kept apart, or they'd knock together. */
const APART: Stance = { ...JOG, pump: 1, r: [-0.52, -0.6, 0.24], l: [0.52, -0.6, 0.24], rs: 0.45, ls: 0.45 };
/** Two blades: out from the hips, and out of the face. */
const BLADES: Stance = { ...JOG, pump: 1, r: [-0.44, -0.68, 0.14], l: [0.44, -0.68, 0.14], rs: 0.6, ls: 0.6, rt: [-0.35, 0.05, 0.92] };
/** A sword: the arm pumps, the blade stays low, ahead and out to the side. */
const SABRE: Stance = { ...JOG, pump: 1, r: [-0.38, -0.72, 0.1], rs: 0.7, rt: [-0.5, -0.12, 0.86] };
/** Two open fans: held wide and low, clear of the chest and chin. */
const FANNED: Stance = { ...JOG, pump: 1, r: [-0.58, -0.62, 0.06], l: [0.58, -0.62, 0.06], rs: 0.55, ls: 0.55 };
/** How what's in the hands is carried on the move, where the arms' own swing won't do: walking, and running. */
const onTheMove = (weapon: CharacterOpts['weapon'], staff: CharacterOpts['staff']): [Stance, Stance] | null =>
  weapon === 'staff' ? (staff === 'wand' ? [AMBLE, DASHING] : [LEVEL, LEVEL]) : weapon === 'gauntlets' ? [APART, APART] : weapon === 'daggers' ? [BLADES, BLADES] : weapon === 'fans' ? [FANNED, FANNED] : weapon === 'sword' ? [SABRE, SABRE] : null;
const SPRINT: Stance = { ...REST, drop: 0, walk: 1, lean: 0.42 - FORWARD, nod: -0.42 + UPHEAD * FORWARD, r: [-0.42, -0.24, -0.86], l: [0.42, -0.24, -0.86], rt: [-0.36, -0.1, -0.92] };
/** On the wing, hanging there; and flat out. (The whole of him is tipped over into it by the scene.) */
const HANGING: Stance = { ...REST, drop: 0, hang: 1, lean: 0.06, nod: 0.12, r: [-0.52, -0.72, 0.2], l: [0.56, -0.66, 0.22], rt: [-0.5, -0.5, 0.7], rf: [-0.14, -0.96, -0.12], lf: [0.16, -0.72, -0.1] };
const STREAMING: Stance = { ...REST, drop: 0, hang: 1, lean: -0.12, nod: -0.62, r: [-0.42, -0.84, -0.3], l: [0.42, -0.84, -0.3], rt: [-0.2, -0.95, -0.2], rf: [-0.1, -0.98, -0.16], lf: [0.12, -0.94, -0.3] };
const DROP: Stance = { ...REST, drop: 0, walk: 1, lean: 0.24 - FORWARD, nod: -0.24 + UPHEAD * FORWARD, r: [-0.36, -0.88, -0.1], l: [0.36, -0.88, -0.1] };
const sprinting = (k: number) => (k < 0.45 ? between(JOG, DROP, k / 0.45) : between(DROP, SPRINT, (k - 0.45) / 0.55));

/** The legs these paces were first set by: whoever has longer goes further at a stroll before he breaks into a jog. (Thigh and shin, in
 *  the smaller skeleton's own terms, and what the foot at the end of it adds to a stride.) */
const CLIP_LEG = 0.376;
const FOOT = 0.2;
const SIDEWAYS = /^(Left|Right)_/;
/** The ways of going forward: from one to another, the legs go on from the same place in the stride. */
const STRIDES = new Set(['Walking_A', 'Jogging', 'Running_A']);
/** Those that are stood on two feet, with the weight on one and then the other. */
const STANDS = new Set(['Idle', 'Unarmed_Idle', '2H_Melee_Idle']);
const nearer = (k: number, to: number, rate: number, dt: number) => k + (to - k) * (1 - Math.exp(-rate * dt));
const soft = (k: number) => k * k * (3 - 2 * k);
/** Whatever's held in the right hand alone, and leaves the left with nothing to do. */
const ONE_HANDED = new Set<Kept>(['staff', 'wand', 'sword', 'hammer', 'axe', 'flail', 'ring', 'talismans', 'scythe']);
/** How the hero stands with a weapon that isn't simply let hang: the clip, and the one it's carried in on the move. */
const STANCE: Partial<Record<NonNullable<CharacterOpts['weapon']>, { idle: string; carry?: string; air?: boolean }>> = {
  // (Stood, it's planted beside him, in the one hand: the other had gone on holding the end of a spear that wasn't there.)
  spear: { idle: 'Idle', carry: '2H_Melee_Idle' },
  // (`air`: kept up off the ground too. A jump or a fall throws the arms wide with the hands trailing behind, and fists
  // the size of these then show their cuffs to the front and their knuckles to the back.)
  gauntlets: { idle: 'Unarmed_Idle', air: true },
};
/** Roughly where a figure is, in its own mesh's space (see where it's used). */
const BOUNDS = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 2);

/** Hats made here, in the space of a head bone (the neck at 0, the crown of the head near 1, its widest about 0.6). */
export function crownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.47, 0.44, 0.16, 18, 1, true).toNonIndexed()];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(new THREE.ConeGeometry(0.1, 0.3, 4).toNonIndexed().translate(Math.sin(a) * 0.45, 0.2, Math.cos(a) * 0.45));
    parts.push(new THREE.SphereGeometry(0.055, 6, 5).toNonIndexed().translate(Math.sin(a) * 0.45, 0.37, Math.cos(a) * 0.45));
  }
  return mergeGeometries(parts);
}
function strawGeometry(): THREE.BufferGeometry {
  return mergeGeometries([new THREE.ConeGeometry(1.02, 0.56, 22, 1, true).toNonIndexed(), new THREE.SphereGeometry(0.08, 8, 6).toNonIndexed().translate(0, 0.28, 0), new THREE.TorusGeometry(1.0, 0.03, 5, 22).toNonIndexed().rotateX(Math.PI / 2).translate(0, -0.28, 0)]);
}
/** Soft, blue and out of shape, with a spare float pinned to it: Reed's, on the Sky Dock. */
function floppyGeometry(): THREE.BufferGeometry {
  const brim = new THREE.CylinderGeometry(0.62, 1.06, 0.3, 22, 3, true);
  const at = brim.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + 0.16 * Math.sin(Math.atan2(at.getX(i), at.getZ(i)) * 3 + 0.8) * Math.max(0, Math.hypot(at.getX(i), at.getZ(i)) - 0.62));
  return mergeGeometries([
    tint(brim, '#4f86a8'),
    tint(new THREE.SphereGeometry(0.65, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.76, 1).translate(0, 0.13, 0), '#4f86a8'),
    tint(new THREE.CylinderGeometry(0.65, 0.662, 0.13, 20, 1, true).translate(0, 0.21, 0), '#f0d9a8'),
    tint(new THREE.SphereGeometry(0.12, 9, 7).translate(0.45, 0.3, 0.52), '#e8503a'),
    tint(new THREE.SphereGeometry(0.075, 8, 6).translate(0.47, 0.19, 0.56), '#ffffff'),
  ]);
}
/** A straw hat with a round crown and a brim to it, for the smaller heads of those made whole (in their heads' own size, from where the brim starts). */
function sunhatGeometry(): THREE.BufferGeometry {
  const plait = (y: number[], r: number[]) => {
    const to = 26;
    const g = new THREE.LatheGeometry(Array.from({ length: to }, (_, i) => {
      const at = (i / (to - 1)) * (r.length - 1);
      const n = Math.min(r.length - 2, Math.floor(at));
      return new THREE.Vector2(r[n] + (r[n + 1] - r[n]) * (at - n), y[n] + (y[n + 1] - y[n]) * (at - n));
    }), 26);
    // (Plaited, and sewn round and round.)
    const colors = new Float32Array(g.attributes.position.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < colors.length / 3; i++) {
      c.set((i % to) % 2 ? '#e6c877' : '#cfa955');
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.deleteAttribute('uv');
    return g.toNonIndexed();
  };
  const edge = tint(new THREE.TorusGeometry(0.383, 0.011, 5, 26).rotateX(Math.PI / 2).translate(0, -0.06, 0), '#b98f43');
  const band = tint(new THREE.CylinderGeometry(0.212, 0.218, 0.05, 24, 1, true).translate(0, 0.032, 0), '#a8503c');
  for (const g of [edge, band]) g.deleteAttribute('uv');
  return mergeGeometries([plait([-0.062, -0.048, -0.029, -0.013, 0, 0.1, 0.165, 0.212, 0.232, 0.236], [0.385, 0.355, 0.31, 0.26, 0.212, 0.206, 0.184, 0.13, 0.06, 0.001]), edge, band]);
}
type MadeHat = 'crown' | 'straw' | 'floppy';
/** How those two sit on a head made whole: where, how big, how far back; and the room there is for hair inside (from so high up it, so
    far out, and so far up). */
type Fitted = 'straw' | 'floppy' | 'mage' | 'knight' | 'barbarian' | 'skeletonRogue' | 'skeletonMage' | 'skeletonWarrior';
const ON_WHOLE: Record<Fitted, { at: Three; size: Three; tilt: number; room: Three }> = {
  straw: { at: [0, 0.218, -0.016], size: [1, 1, 1], tilt: -0.21, room: [0, 0.2, 0.222] },
  floppy: { at: [0, 0.165, -0.012], size: [0.345, 0.46, 0.345], tilt: -0.16, room: [0.06, 0.212, 0.212] },
  // (And those off the older figures' heads, which are a good deal bigger.)
  mage: { at: [0, -0.01, 0.0], size: [0.74, 0.84, 0.76], tilt: 0.06, room: [0.2, 0.195, 0.2] },
  knight: { at: [0, -0.055, 0], size: [0.84, 0.79, 0.9], tilt: 0, room: [0.2, 0.21, 0.2] },
  barbarian: { at: [0, 0.0, 0.0], size: [0.83, 0.83, 0.88], tilt: 0, room: [0.2, 0.2, 0.2] },
  skeletonRogue: { at: [0, 0.0, 0.0], size: [0.83, 0.84, 0.88], tilt: 0, room: [0.15, 0.2, 0.22] },
  skeletonMage: { at: [0, -0.01, 0.0], size: [0.76, 0.84, 0.78], tilt: 0.06, room: [0.2, 0.195, 0.2] },
  skeletonWarrior: { at: [0, 0.01, 0.0], size: [0.82, 0.82, 0.86], tilt: 0, room: [0.2, 0.2, 0.2] },
};
const isFitted = (hat: ModelName | MadeHat | undefined): hat is Fitted => !!hat && hat in ON_WHOLE;
const pressed = new Map<string, THREE.BufferGeometry>();
/** Hair with one of those hats on it: what'd be out through the crown of it or its brim goes up inside. (`to`: from how it's kept into the
    head it's on.) */
function underHat(g: THREE.BufferGeometry, to: THREE.Matrix4, hat: Fitted): THREE.BufferGeometry {
  const key = `${hat} ${g.uuid}`;
  const had = pressed.get(key);
  if (had) return had;
  const { at, tilt, room: [low, out, up] } = ON_WHOLE[hat];
  const m = new THREE.Matrix4().makeRotationX(tilt).setPosition(...at).invert().multiply(to);
  const back = m.clone().invert();
  const P = g.attributes.position;
  const next = new Float32Array(P.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(m);
    const y = v.y - low;
    const r = Math.hypot(v.x, v.z);
    if (y > 0) {
      const over = Math.hypot(r / out, y / up);
      if (over > 1) v.set(v.x / over, low + y / over, v.z / over);
    } else if (y > -0.1) {
      const most = out - y * 1.1;
      if (r > most) v.set((v.x * most) / r, v.y, (v.z * most) / r);
    }
    v.applyMatrix4(back).toArray(next, i * 3);
  }
  const made = g.clone();
  made.setAttribute('position', new THREE.BufferAttribute(next, 3));
  pressed.set(key, made);
  return made;
}
/** (`own`: it's coloured already.) */
const MADE_HATS: Record<MadeHat, { geo: () => THREE.BufferGeometry; color: string; y: number; tilt: number; shine: number; own?: boolean }> = {
  // (Well down on the head: it's over the hair, not sat on it.)
  floppy: { geo: floppyGeometry, color: '#ffffff', y: 0.62, tilt: -0.1, shine: 8, own: true },
  crown: { geo: crownGeometry, color: '#f0c23c', y: 0.9, tilt: -0.08, shine: 70 },
  straw: { geo: strawGeometry, color: '#dcbb6a', y: 0.98, tilt: -0.12, shine: 10 },
};
const madeHats = new Map<string, THREE.BufferGeometry>();

const unasked = () => {};
/** A bone's turn as three angles, as it is now: to be changed, and the bone's changed with it. */
export const angled = (bone: THREE.Object3D) => bone.rotation.setFromQuaternion(bone.quaternion, undefined, false);

/** A crown, drawn in to the hair it's on, to all sides of it: as big as the one and the same would do for everybody, it stood off anyone
    with less than most. */
function crowned(ring: THREE.Object3D, hair: THREE.BufferGeometry, to: THREE.Matrix4) {
  const P = hair.attributes.position;
  const v = new THREE.Vector3();
  const [x, z]: number[][] = [[], []];
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(to);
    if (Math.abs(v.y - ring.position.y) > 0.035) continue;
    x.push(Math.abs(v.x));
    z.push(v.z);
  }
  if (x.length < 20) return;
  for (const l of [x, z]) l.sort((a, b) => a - b);
  const [wide, back, front] = [x[Math.floor(x.length * 0.97)], z[Math.floor(z.length * 0.03)], z[Math.floor(z.length * 0.97)]];
  // (Its band's 0.455 out, as it's made.)
  const fit = (r: number) => Math.min(0.53, Math.max(0.36, (r + 0.008) / 0.455));
  ring.scale.set(fit(wide), ring.scale.y, fit((front - back) / 2));
  ring.position.z = (front + back) / 2;
}

/** A hat to wear in place of an outfit's own: off another figure's head (`from`), or made here. A hat with cloth marked
    out for dye takes the hat's dye or else the robe's; any other is itself unless the hat is given a dye of its own. */
function headwear(from: ModelName | MadeHat, hatDye: string | undefined, dye: string | undefined, whole = false): THREE.Mesh | null {
  if (whole && (from === 'straw' || from === 'floppy')) {
    const { at, size, tilt } = ON_WHOLE[from];
    const key = from === 'straw' ? 'sunhat' : from;
    let geo = madeHats.get(key);
    if (!geo) madeHats.set(key, (geo = from === 'straw' ? sunhatGeometry() : floppyGeometry()));
    const hat = new THREE.Mesh(geo, paint(hatDye ?? '#ffffff', { shininess: 9, side: THREE.DoubleSide, vertexColors: true }));
    hat.position.set(...at);
    hat.scale.set(...size);
    hat.rotation.x = tilt;
    hat.castShadow = true;
    hat.name = 'Made_Hat';
    return hat;
  }
  if (from === 'crown' || from === 'straw' || from === 'floppy') {
    const h = MADE_HATS[from];
    let geo = madeHats.get(from);
    if (!geo) madeHats.set(from, (geo = h.geo()));
    const hat = new THREE.Mesh(geo, paint(hatDye ?? h.color, { shininess: h.shine, side: THREE.DoubleSide, vertexColors: !!h.own }));
    // (Made to the models' own heads: the rebuild has made every head smaller.)
    const head = proportions().head;
    hat.position.set(0, h.y * head, 0);
    hat.scale.setScalar(head);
    hat.rotation.x = h.tilt;
    hat.castShadow = true;
    hat.name = 'Made_Hat';
    return hat;
  }
  let src: THREE.Mesh | undefined;
  prepare(from, true)?.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && HEADGEAR.test(m.name)) src = m;
  });
  if (!src) return null;
  const hat = src.clone();
  const areas = DYE_AREAS[from];
  hat.material = areas ? plasticFrom(src.material as THREE.Material, hatDye ?? dye, areas) : plasticFrom(src.material as THREE.Material, hatDye, WHOLE);
  hat.castShadow = true;
  hat.frustumCulled = false;
  if (whole && isFitted(from)) {
    src.updateMatrix();
    const geo = madeHats.get(from) ?? unpack(src.geometry.clone()).applyMatrix4(src.matrix);
    madeHats.set(from, geo);
    const { at, size, tilt } = ON_WHOLE[from];
    hat.geometry = geo;
    hat.position.set(...at);
    hat.scale.set(...size);
    hat.rotation.set(tilt, 0, 0);
  }
  return hat;
}

/** A pair of round glasses, for a head made whole: wire rims before the eyes, and an arm back over either ear. */
const pairs = new Map<string, THREE.BufferGeometry>();
function spectacles([x, y, z]: [number, number, number]): THREE.BufferGeometry {
  const key = `${x}:${y}:${z}`;
  const had = pairs.get(key);
  if (had) return had;
  const wire = (a: [number, number, number], b: [number, number, number]) => new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)), 1, 0.004, 5);
  const [r, out] = [0.05, z + 0.022];
  const parts: THREE.BufferGeometry[] = [wire([-x + r, y + 0.006, out], [x - r, y + 0.006, out])];
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(r, 0.0045, 5, 20).rotateY(s * 0.16).translate(s * x, y - 0.006, out - 0.004));
    parts.push(wire([s * (x + r - 0.002), y + 0.004, out - 0.012], [s * 0.158, y + 0.012, z - 0.17]));
  }
  const made = mergeGeometries(parts);
  pairs.set(key, made);
  return made;
}

/** Two eyes with nothing in them but light, over the ones that are painted. */
function glaring([x, y, z]: [number, number, number]): THREE.BufferGeometry {
  const one = (s: number) => new THREE.SphereGeometry(1, 10, 8).scale(0.031, 0.036, 0.012).rotateY(s * 0.38).translate(x * s, y, z - 0.004);
  return mergeGeometries([one(-1), one(1)])!;
}

/** Fingers closed round what's in a hand, or hanging a little curled with nothing in it (radians, from the knuckle on). */
const CLOSED = { finger: [1.15, 1.45, 0.9], thumb: [0.2, 0.6, 0.6] };
const LOOSELY = { finger: [0.28, 0.34, 0.22], thumb: [0.05, 0.12, 0.1] };
const ACROSS = new THREE.Vector3(1, 0, 0);
function grip(body: THREE.Object3D, side: 'l' | 'r', full: boolean) {
  const by = full ? CLOSED : LOOSELY;
  const curl = (n: string, a: number) => {
    const b = body.getObjectByName(n + side);
    b?.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(ACROSS, -a));
  };
  for (let k = 0; k < 3; k++) {
    for (let i = 1; i < 5; i++) curl(`finger${i}${k + 1}`, by.finger[k] * (full ? 1 : 0.8 + i * 0.1));
    curl(`thumb${k + 1}`, by.thumb[k]);
  }
}

export function makeCharacter(kind: CharacterKind, opts: CharacterOpts = {}): Character | null {
  const name = opts.outfit ?? MODEL_OF[kind];
  // (A hooded one with hair given has the hood down.)
  const comes = kind === 'mage' ? (OWN_HAIR[name] ?? (name === 'rogueHooded' && opts.hair ? 'none' : undefined)) : undefined;
  const hair = opts.hair ?? comes;
  // (A crown sits on top of whatever's there.)
  const covered = opts.hat !== false && (opts.headwear ? opts.headwear !== 'crown' : name === 'mage');
  const prep = prepare(name, kind === 'mage', comes && hair && hair !== 'none' && (hair !== comes || opts.glasses) ? { hair, covered, specs: !!opts.glasses } : null);
  if (!prep) return null;
  const root = new THREE.Group();
  const body = cloneSkinned(prep.scene) as THREE.Group;
  shed(body);
  // (Every turn a bone's given was worked out as three angles too, and there are thirty or forty given it a frame, and nobody asks. Whoever
  // does want to turn one by its angles has them brought up to date first: see `angled`.)
  body.traverse((o) => (o as THREE.Bone).isBone && o.quaternion._onChange(unasked));
  const own = MODEL_FIT[name] ?? 1;
  const fit = own * (opts.size ?? 1);
  body.scale.setScalar(MODEL_SCALE * fit);
  // (The feet kept as high as the clips have them, from one to the next: see the tick, below.)
  const hipsBone = body.getObjectByName('hips');
  const legs = ['l', 'r'].map((s) => ['upperleg', 'lowerleg', 'foot'].map((n) => body.getObjectByName(n + s))).filter((b) => b.every((o) => o)) as unknown as Leg[];
  const soles = body.getObjectByName(SOLES);
  const stretch = hipsBone && soles && legs.length === 2 ? { hips: hipsBone, legs, soles } : null;
  const cape = capeOf(body);
  const toes = soles ? toesOf(body, soles.userData.low ?? 0, soles.userData.tip ?? 0.05) : null;
  root.add(body);
  root.scale.setScalar(opts.scale ?? 1);

  const flash: THREE.MeshPhongMaterial[] = [];
  const casters: THREE.Mesh[] = [];
  const mats = new Map<THREE.Material, THREE.MeshPhongMaterial>();
  const made = !!MADE_WHOLE[name];
  const areas = made ? MADE_CLOTH : DYE_AREAS[name];
  const meshes: THREE.Mesh[] = [];
  body.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
  });
  for (const m of meshes) {
    const src = m.material as THREE.Material;
    const hat = HEADGEAR.test(m.name);
    const cape = CAPE.test(m.name);
    // The hat and cape share the body's material (and so its dye) unless they're given their own.
    // (A figure with no cloth of its own marked out for dye still has its cape in your colour.)
    const own = hat ? opts.hatDye : made && /_Shawl$/.test(m.name) ? opts.shawlDye : cape ? opts.capeDye ?? (areas ? undefined : opts.dye) : undefined;
    let mat = mats.get(src);
    if (own) {
      // (A cape is dyed whole, whatever cloth or fur the model gave it; a hat keeps its band and buckle.)
      mat = plasticFrom(src, own, cape || /_Shawl$/.test(m.name) ? WHOLE : areas, undefined, undefined, undefined, made);
      flash.push(mat);
    } else if (!mat) {
      mat = plasticFrom(src, opts.dye, areas, opts.skin, SKIN_AREAS[name], comes || made ? opts.hairColor : undefined, made, undefined, name);
      if (MADE_WHOLE[name]?.faces) faced(mat, opts.seed ?? 0);
      mats.set(src, mat);
      if (!/glow/i.test(src.name)) flash.push(mat);
    }
    // (A soldier's hat is about to be folded into his body, and stays in the body's own paint.)
    m.material = kind === 'mage' && !own && !(m as THREE.SkinnedMesh).isSkinnedMesh ? standIn(mat) : mat;
    if ((hat && opts.hat === false) || ((cape || /_Shawl$/.test(m.name)) && opts.cape === false)) m.visible = false;
    // (Hair up inside the hat; or the hat's off, and it's all there.)
    if (made && /_(Hair|Tucked)$/.test(m.name)) m.visible = /_Hair$/.test(m.name) === (opts.hat === false || !!opts.headwear || !meshes.some((x) => /_Tucked$/.test(x.name)));
    // (Made in pieces that share their paint, it's the one that goes down to the ground that says how big they are.)
    if (!made || !OWN_PIECE.test(m.name)) settle(m, SKIN_AREAS[name]);
    m.castShadow = true;
    m.receiveShadow = false;
    m.frustumCulled = false; // a skinned mesh's bounds are its rest pose: an arm swung out would wink out at the edge
    // (Its bounds are only wanted to sort what's drawn by distance: given, so three.js doesn't work them out from every
    // vertex and bone the first time each figure is shown, which is a stutter as a company comes into view.)
    (m as THREE.SkinnedMesh).boundingSphere = BOUNDS.clone();
    casters.push(m);
  }

  const like = opts.gown && meshes.find((m) => (m as THREE.SkinnedMesh).isSkinnedMesh && !OWN_PIECE.test(m.name));
  const gown = like && gownOn(like as THREE.SkinnedMesh, ...opts.gown!);
  const skirts = skirtsOf(body);
  if (gown) {
    gown.castShadow = true;
    gown.frustumCulled = false;
    gown.boundingSphere = BOUNDS.clone();
    like.parent!.add(gown);
    flash.push(gown.material as THREE.MeshPhongMaterial);
    casters.push(gown);
  }

  // Hair of another kind on a body made whole: his own's put away, and this goes on his head as it was fitted to it.
  const whole = MADE_WHOLE[name];
  const skull = whole ? (meshes.find((m) => (m as THREE.SkinnedMesh).isSkinnedMesh && !OWN_PIECE.test(m.name)) as THREE.SkinnedMesh | undefined) : undefined;
  const top = skull?.skeleton?.bones.findIndex((o) => o.name === 'head') ?? -1;
  const kindOf = (cut: string) => (whole && modelNow(whole.hair)?.scene.getObjectByName(`Hair_${cut}`)) as THREE.Mesh | undefined;
  // (One that's cut over has no hair of its own under this: where there's none of a kind for her, or for him, they have what they come with.)
  const style = whole?.bald ? undefined : opts.hair && (!isTwin(name) || kindOf(opts.hair)) ? opts.hair : whole?.comes;
  const brimmed = whole && opts.hat !== false && isFitted(opts.headwear) ? opts.headwear : undefined;
  if (brimmed && skull && top >= 0) for (const m of meshes) if (/_Hair$/.test(m.name)) m.geometry = underHat(m.geometry, skull.skeleton.boneInverses[top], brimmed);
  // A hat from another wardrobe: the outfit's own comes off, and the other is set on the same head (every figure stands
  // on the same skeleton, so it sits there as it did on its own; the larger ones' heads are that much bigger).
  const head = body.getObjectByName('head');
  let atop: THREE.Mesh | null = null;
  if (opts.headwear && opts.hat !== false && head) {
    const worn = headwear(opts.headwear, opts.hatDye, opts.dye, !!whole);
    if (worn) {
      for (const m of meshes) if (HEADGEAR.test(m.name)) m.visible = false;
      if (!brimmed) {
        worn.position.multiplyScalar(1 / own);
        worn.scale.multiplyScalar(1 / own);
      }
      // (A crown's as big round as their hair is, on those made whole, and down over the top of it.)
      if (whole && opts.headwear === 'crown') {
        worn.position.set(0, 0.25, -0.005);
        worn.scale.set(0.49, 0.49, 0.53);
      }
      head.add(worn);
      if (!brimmed && opts.headwear !== 'crown') atop = worn;
      casters.push(worn);
      flash.push(worn.material as THREE.MeshPhongMaterial);
    }
  }

  // (Hung: what's long enough of it swings, and lies over his collar or in under his helm. See locks.ts.)
  let locks: Locks | null = null;
  if (whole && skull && top >= 0 && style) {
    const on = meshes.filter((m) => m.visible && !HEADGEAR.test(m.name) && !/_(Hair|Tucked|Mask|Quiver)$/.test(m.name));
    const worn = meshes.filter((m) => m.visible && (HEADGEAR.test(m.name) || /_Mask$/.test(m.name)));
    if (atop) worn.push(atop);
    body.updateMatrixWorld(true);
    const sort = `${name} ${on.length} ${worn.map((m) => m.name).join()} ${atop ? opts.headwear : ''}`;
    const from = kindOf(style);
    if (from) {
      const paint = plasticFrom(from.material as THREE.Material, undefined, undefined, undefined, [[0, 0, 0, 0]], opts.hairColor ?? HAIR_COMES, true, ALL_HAIR);
      paint.side = THREE.DoubleSide;
      paint.defines = { ...paint.defines, SF_LOCKS: '' };
      const shape = (cut: string) => {
        const g = mellowHair((kindOf(cut) ?? from).geometry);
        return brimmed ? underHat(g, skull.skeleton.boneInverses[top], brimmed) : g;
      };
      const { mesh, hung } = Locks.of(sort, style, shape, paint, body, skull, top, on, worn);
      for (const m of meshes) if (/_Hair$/.test(m.name)) m.visible = false;
      if (opts.headwear === 'crown' && opts.hat !== false) {
        const ring = head?.getObjectByName('Made_Hat');
        if (ring) crowned(ring, mesh.geometry, skull.skeleton.boneInverses[top]);
      }
      if (BANDED.has(name)) {
        const to = skull.skeleton.boneInverses[top];
        for (const m of worn) if (HEADGEAR.test(m.name) && (m as THREE.SkinnedMesh).isSkinnedMesh) m.geometry = banded(m.geometry, to.clone().multiply((m as THREE.SkinnedMesh).bindMatrix), mesh.geometry, to);
      }
      mesh.name = 'Made_Locks';
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      locks = hung;
      flash.push(paint);
      casters.push(mesh);
    }
  }

  if (whole && opts.glasses && head) {
    const specs = new THREE.Mesh(spectacles(whole.eyes), paint('#3a2c20', { shininess: 90 }));
    specs.name = 'Made_Specs';
    specs.frustumCulled = false;
    head.add(specs);
    flash.push(specs.material as THREE.MeshPhongMaterial);
  }

  if (whole && opts.shaven) for (const m of meshes) if (/_Mask$/.test(m.name)) m.visible = false;
  if (whole && opts.glare && head) {
    const lit = new THREE.Mesh(glaring(whole.eyes), new THREE.MeshBasicMaterial({ color: opts.glare }));
    lit.name = 'Made_Glare';
    lit.frustumCulled = false;
    head.add(lit);
  }

  if (opts.starlit) for (const m of flash) opts.starlit(m);

  // A mage's cape is cloth (see cloak.ts). (A soldier's, one of a crowd, is folded into his body below, and stays as made.)
  let cloak: Cloak | null = null;
  let owed = 0;
  let idleFrames = 2;
  const cloth = kind === 'mage' ? meshes.find((m) => /_Cape$/.test(m.name) && m.visible) : undefined;
  const back = body.getObjectByName('chest');
  if (cloth && back) {
    cloak = hangCloak(cloth, back, root, body, ((opts.seed ?? 0) * 0.37) % 1, meshes.find((m) => /_Quiver$/.test(m.name)));
    if (cloak) {
      cloth.removeFromParent();
      casters.splice(casters.indexOf(cloth), 1, cloak.mesh);
      back.add(cloak.mesh);
    }
  }
  // A demon's wings, out of the back of the chest (whose y runs up the spine and z out of the front), at the figure's
  // own size whatever the bone's.
  const tips: THREE.Object3D[] = [];
  let wings: { group: THREE.Group; left: THREE.Group; right: THREE.Group } | null = null;
  const chest = kind === 'mage' ? body.getObjectByName('chest') : undefined;
  /** Hung on his back; says how big that makes them. */
  const hang = (w: NonNullable<typeof wings>, size = 1.15): number => {
    root.updateMatrixWorld(true);
    const ws = new THREE.Vector3();
    const rs = new THREE.Vector3();
    chest!.getWorldScale(ws);
    root.getWorldScale(rs);
    const f = rs.x / (ws.x || 1);
    w.group.scale.setScalar(f * size);
    // (Nearer, on a back there's less of.)
    w.group.position.set(0, (made ? -0.02 : 0.02) * f, (made ? -0.13 : -0.24) * f);
    chest!.add(w.group);
    return f * size;
  };
  let wide = 1;
  const mine = opts.wings ? WING_WAY[opts.wings] : { size: 1.15, quick: 1 };
  const worn: FormWings | null = opts.wings && chest ? formWings(opts.wings) : null;
  if (worn) {
    wings = worn;
    wide = hang(worn, mine.size * (made ? 0.84 : 1));
    tips.push(...worn.tips);
    worn.group.traverse((o) => (o as THREE.Mesh).isMesh && casters.push(o as THREE.Mesh));
  }
  const crystal = !worn && opts.demon && chest ? crystalWings(opts.blade ?? '#ff2438') : null;
  if (crystal) {
    wings = crystal;
    wide = hang(crystal);
    [crystal.left, crystal.right].forEach((half, i) => {
      const tip = new THREE.Object3D();
      tip.position.set((i ? -1 : 1) * 1.42, 0.62, -0.3);
      half.add(tip);
      tips.push(tip);
    });
  }
  let gale: Gale | null = null;
  let blown = 0;
  /** Windborne's come, or gone again: the figure's own (if it has any) are put away for them. */
  const wear = (on: boolean) => {
    if (on === !!gale || !chest) return;
    if (on) {
      gale = galeWings();
      wide = hang(gale);
      wings = gale;
      if (crystal) crystal.group.visible = false;
      if (worn) worn.group.visible = false;
      ch.tips = gale.tips as [THREE.Object3D, THREE.Object3D];
      // (Bones with nothing on them are hidden: see below.)
      for (let o: THREE.Object3D | null = chest; o && o !== root; o = o.parent) o.visible = true;
      return;
    }
    gale!.group.removeFromParent();
    gale!.dispose();
    gale = null;
    wings = worn ?? crystal;
    if (worn) {
      worn.group.visible = true;
      wide = hang(worn, mine.size * (made ? 0.84 : 1));
    }
    if (crystal) {
      crystal.group.visible = true;
      wide = hang(crystal);
    }
    ch.tips = tips.length ? (tips as [THREE.Object3D, THREE.Object3D]) : undefined;
  };
  let beat = 0;
  // In the air on them: how far into it he is, how fast that is, and the stroke under way.
  let soar = 0;
  let swift = 0;
  let spread = 0;
  let sweep = 0.35;
  let flex = 0;
  let stroke = 9;
  let beaten = 0;

  // Weapons in hand.
  const right = body.getObjectByName('handslotr');
  const left = body.getObjectByName('handslotl');
  const held = BARE.has(name) ? {} as Held : weaponsFor(kind, opts);
  if (MADE_WHOLE[name]) for (const [s, full] of [['r', !!held.right], ['l', !!held.left]] as const) grip(body, s, full);
  if (opts.gild) for (const o of [held.right, held.left, held.shoulder?.g, held.slung]) if (o) opts.gild(o);
  let bowHold: THREE.Group | null = null;
  let aim = 0;
  let acrossHold: THREE.Group | null = null;
  for (const [slot, w, upright] of [
    [right, held.right, held.upright],
    [left, held.left, false],
  ] as const) {
    if (!slot || !w) continue;
    // A hand slot's x axis runs the way the fist points (down at rest, forward in a swing) and its y axis out of the
    // thumb. A soldier's sword or axe comes out of the thumb, as a real grip holds it (along the fist it would point at
    // the ground whenever the arm hangs), and a shield's face looks out from the back of the hand. A crossbow and the
    // mage's mana sword lie along the fist; a staff the other way up, its head along -x.
    const holder = new THREE.Group();
    // (A piece from the weapons pack is made for these hands: as its maker hangs them, the right one turned about.)
    if (held.packed) holder.rotation.y = slot === right ? Math.PI : 0;
    else if (upright) holder.rotation.z = Math.PI / 2;
    else if (kind === 'mage' || kind === 'archer') holder.rotation.z = -Math.PI / 2;
    else if (slot === left) holder.rotation.y = -Math.PI / 2;
    if (slot === left && held.leftTurn) {
      holder.quaternion.copy(held.leftTurn);
      if (held.leftAim) bowHold = holder;
    }
    if (slot === right && held.across) acrossHold = holder;
    const slim = made ? SLIM[opts.weapon ?? 'staff'] ?? 1 : 1;
    if (opts.weapon === 'sword') holder.scale.set(slim, 1, slim).multiplyScalar(1 / fit);
    else holder.scale.setScalar(slim / fit);
    // (A sword's held up by its guard, by a hand that size; and its grip's no longer than one, or the end of it's through his cape.)
    if (whole?.ranks && kind === 'knight' && slot === right) {
      const [haft, pommel] = w.children.slice(-2);
      w.position.y -= 0.11;
      haft.scale.y = 0.66;
      haft.position.y = 0.105;
      pommel.position.y = -0.09;
      pommel.scale.setScalar(0.85);
    }
    holder.add(w);
    slot.add(holder);
    if (cloak && slot === right && kind === 'mage' && opts.weapon === 'staff') {
      // (A staff's butt sticks out behind him at the hip: the cape goes over it.)
      let low = 0;
      w.traverse((o) => {
        const g = (o as THREE.Mesh).geometry;
        if (!g) return;
        if (!g.boundingBox) g.computeBoundingBox();
        low = Math.min(low, g.boundingBox!.min.y + o.position.y);
      });
      cloak.over(w, new THREE.Vector3(0, low, 0), new THREE.Vector3());
    }
  }
  // (They were gold to begin with: made over, the links are white-hot and the hooks on the ends are gold.)
  const chains = held.chains && right && left ? liveChains(root, [right, left], opts.gild ? '#fff4d2' : held.chains) : null;
  if (opts.gild) chains?.meshes.slice(1).forEach(opts.gild);
  const wrists = new Wrists(body);
  const yoke = MADE_WHOLE[name] ? new Yoke(body) : null;
  const young = opts.child && whole ? (['spine', 'upperarml', 'upperarmr'] as const).flatMap((n) => { const o = body.getObjectByName(n); return o ? [[o, n === 'spine' ? 1.12 : 0.88] as const] : []; }) : [];
  const human = MADE_WHOLE[name] && !(globalThis as { __STIFF?: boolean }).__STIFF ? new Human(body, modelNow(MADE_WHOLE[name]?.moves ?? name)?.animations ?? [], MADE_WHOLE[name]?.hair === 'herHair', !!MADE_WHOLE[name]?.ranks, MADE_WHOLE[name]?.ranks ? 0 : CLEAR[name] ?? 0.15, !!MADE_WHOLE[name]?.stocky) : null;
  const tails = MADE_WHOLE[name] ? Tails.of(name, body, MADE_WHOLE[name]?.shut) : null;
  const drape = MADE_WHOLE[name] ? Cape.of(name, body) : null;
  // (A sword swings at the end of an arm as it would of anybody's; the rest are held as they have to be.)
  const plainly = !opts.weapon || opts.weapon === 'none' || opts.weapon === 'sword';
  let fast = 0;
  const carry = acrossHold && right ? backCarry(root, body, acrossHold, right) : null;
  if (chains) casters.push(...chains.meshes);
  const threads = held.threads && held.right && held.left ? liveThreads(root, [held.right, held.left], held.threads) : null;
  const flail = held.flail ? liveFlail(root, held.flail, opts.blade ?? '#ff9a3c', opts.gild) : null;
  const ring = held.ring ? liveRing(root, held.ring, opts.blade ?? '#9dea4e') : null;
  // How it's held at rest (see hold.ts). (Slid within the hand by what it's hung from: a thrust moves the piece itself.)
  // (And a form may have its own way with it: see manners.ts.)
  const manner = kind === 'mage' ? (opts.form ? MANNERS[opts.form] : null) : opts.floats ? lowered(MANNERS.coldwarden, 0.45) : null;
  const afloat = floats(manner);
  const kept: Kept | null = !opts.weapon || opts.weapon === 'none' ? null : opts.weapon === 'staff' && opts.staff === 'wand' ? 'wand' : opts.weapon;
  const way = manner?.carry && kept && opts.staff !== 'tenthstep' ? CARRIES[manner.carry][kept] : undefined;
  // (Whoever's been given no weapon to speak of has a staff all the same, and on a body of the new make it's stood on the ground like anybody's:
  // left to the clips, its foot was in her skirts, and it went from one side of her wrist to the other like a flag.)
  const hold = kind === 'mage' && opts.weapon ? (way?.hold ?? HOLDS[opts.staff ?? ''] ?? HOLDS[opts.weapon]) : kind === 'mage' && made && held.right && !opts.weapon ? HOLDS.archstaff : undefined;
  const rest = hold ? holder(root, body, hold, held.right?.parent ?? undefined) : null;
  let going = false;
  /** Getting anywhere (which going up and down on the spot isn't). */
  let travels = false;
  /** How it was being held up, before anything else was laid over it. */
  let hung: Stance | null = null;
  const strung = [...(chains?.meshes ?? []), ...(threads?.meshes ?? [])];
  const spin = (held.spin ?? []).map((s) => ({ ...s, y: s.o.position.y, t: 0 }));
  const slung = held.slung ? slungDrum(root, body, held.slung, made ? SLIM.drum : 1) : null;
  const gun = held.shoulder ? shoulderGun(root, body, held.shoulder.g, held.shoulder.grip, made ? SLIM.cannon : 1) : null;

  // A soldier or a monster (one of a crowd): everything held or worn rigidly (sword, shield, helmet, cape) folded into
  // its skinned body, so the phone draws each figure in two or three goes rather than a dozen.
  if (kind !== 'mage') {
    try {
      const keep = new Set<THREE.Object3D>([held.tip, held.tipHalo, held.blade].filter((o): o is THREE.Mesh | THREE.Group => !!o));
      for (const slot of [right, left]) for (const o of slot?.children ?? []) o.userData.outline = outlined(o);
      const baked = bakeRigid(body, keep, WHITE[name]);
      if (baked) {
        baked.frustumCulled = false; // (as the body's: its bounds are its rest pose)
        baked.boundingSphere = BOUNDS.clone();
        flash.push(baked.material as THREE.MeshPhongMaterial);
        casters.push(baked);
      }
      for (let i = casters.length - 1; i >= 0; i--) if (!casters[i].parent) casters.splice(i, 1);
      // With nothing left to draw on its bones, they're hidden from the drawing (which would otherwise walk all forty
      // of them, every figure, every frame); they move as before (see sweep() in scene.ts).
      body.traverse((o) => {
        if (!(o as THREE.Bone).isBone || (o.parent as THREE.Bone | null)?.isBone) return;
        let drawn = false;
        o.traverse((c) => {
          if ((c as THREE.Mesh).isMesh || (c as THREE.Points).isPoints || (c as THREE.Light).isLight) drawn = true;
        });
        if (!drawn) o.visible = false;
      });
    } catch {
      // (Some model this can't read: it's drawn as it was, only dearer.)
    }
  }

  // The animation, in two halves.
  const mixer = new THREE.AnimationMixer(body);
  const upper = new Layer(mixer, prep.upper);
  const lower = new Layer(mixer, prep.lower);
  let over: Handover | null = null;
  let base = '';
  /** Which way he's going, if it's not the way he's facing. */
  let sidelong: Aside | undefined;
  let baseSpeed = 1;
  const stance = kind === 'mage' && opts.weapon ? STANCE[opts.weapon] : undefined;
  // The clips set the hips' height each frame (or leave it, if it's no different): take off our lift, let them, then put it back.
  let lifted = 0;
  // (A moth's wings, if it's a moth: slowly, and quicker as it moves.)
  const fans = (['wingl', 'wingr'] as const).map((n) => body.getObjectByName(n));
  let fan = opts.seed ?? 0;
  // What the clips leave out: lean, follow-through, breath, and a spine that takes knocks.
  const loose = new Loose(body, opts.seed ?? 0);
  const usual = kind === 'mage' ? onTheMove(opts.weapon, opts.staff) : null;
  const carried: typeof usual = way?.hold?.moving ? null : usual && way?.move ? [{ ...usual[0], ...way.move }, { ...usual[1], ...way.move }] : usual;
  const shinobi = kind === 'mage' && name === 'ninja' && !held.slung && !held.shoulder;
  // (Told from the leg it's got, and not from the build most are given: a troll's is its own, and so is its stride.)
  const leg = legs.length ? (legs[0][1].position.length() + legs[0][2].position.length()) * MODEL_SCALE * fit : 0;
  const reach = (opts.scale ?? 1) * (leg ? (leg + FOOT * MODEL_SCALE) / ((CLIP_LEG * 1.5 + FOOT) * MODEL_SCALE) : proportions().legs / 1.5);
  /** How fast it goes over the ground in each way of going, played as made: its feet stay where they're put (see gait.ts). */
  const covers = (g: GaitName) => groundOf(GAITS[g], leg || 0.5) * (opts.scale ?? 1);
  // (Standing about, no two quite in step nor at quite the same pace; on the move, the pace is the ground's.)
  const pace = 0.94 + 0.12 * (((((opts.seed ?? 0) * 0.618) % 1) + 1) % 1);
  const tick = (dt: number) => {
    if (stretch) stretch.hips.position.y -= lifted;
    upper.pace(dt);
    lower.pace(dt);
    over?.before();
    mixer.update(dt);
    over?.after(dt);
    if (fans[0] && fans[1]) {
      fan += dt * (base === 'Idle' ? 2.6 : 9);
      const w = 0.22 + 0.3 * Math.sin(fan);
      fans[0].rotation.y = w;
      fans[1].rotation.y = -w;
    }
    if (stretch) stretch.hips.position.y += (lifted = legLift(stretch.hips, stretch.legs, stretch.soles));
  };

  // The cut being made, how far into it, and what it began from; and whether the legs are under way.
  let cutting: { name: CutName; t: number; slow: number; pace: number; off?: number; from: Stance | null; age: number; lead: number; into: number } | null = null;
  // ...and the last of one that something else has broken in on: it's come out of over the next moment, not dropped in one.
  let broken = 0;
  /** Where his feet have got to in it, if they've been put anywhere. */
  const strode: [Three, Three] = [[0, 0, 0], [0, 0, 0]];
  /** Where each foot last was in it, and how far he's got it up. */
  const trod = [[0, 0, 0], [0, 0, 0]];
  let lunged = false;
  // (Written over, and each made the first time it's wanted: most of a crowd never strike a blow by hand.)
  let lastCut: Stance = REST;
  let hadCut: Stance | null = null;
  const goingCut: Stance = blank();
  let wentCut: Stance | null = null;
  let atCut: Stance | null = null;
  let fromCut: Stance | null = null;
  // What he was held in last, and whether by a script; and how far he's yet to go out of that into one (1: all the way).
  let wore: Stance | null = null;
  let scripted = false;
  let entering = 0;
  let cameFrom: Stance | null = null;
  let entered: Stance | null = null;
  let stride = 0;
  const breakOff = () => {
    if (cutting) broken = 1;
    cutting = null;
  };
  // A gesture to follow the one that's playing, as soon as it's done.
  let next: { clip: string; time: number } | null = null;
  // A spear thrust: besides what the body does, the spear is driven forward through the hands and drawn back.
  const lance = held.thrust ?? null;
  let stab = 0;
  let stabFor = 0;
  const struck = (clip: string, time: number) => {
    if (lance && clip.includes('Stab')) {
      stab = 0;
      stabFor = time;
    }
  };

  /** Where in one stride's clip the legs are when they're at `t` in another's. */
  const inStep = (was: string, t: number, clip: string) => {
    // (That's found out as they're made ready: see armswing.ts.)
    for (const n of [was, clip]) if (!(n in STRIDE)) prep.upper.get(n);
    const u = t / Math.max(0.01, lower.length(was)) + ((STRIDE[clip] ?? 0) - (STRIDE[was] ?? 0)) / (Math.PI * 2);
    return (u - Math.floor(u)) * lower.length(clip);
  };
  /** The last thing done with the arms was nothing urgent: they come up into it, and go down again, in their own time. */
  let leisurely = false;
  let poser: Poser | null = null;
  /** Where its feet are down (see plant.ts): for whoever has any that touch the ground. */
  const plants = !opts.floats && !!stretch;
  let toed = 1;
  const planted = { it: new Footing(), dt: 0, mood: { going: false, quick: false, off: true } as Mood };
  // How far into the ninja's run it is, and whether a script has it walking (see `gait`).
  let sprint = 0;
  let amble = 0;
  let hurry = 0;
  let marching = false;
  let open = 0;
  // A form's own way of going about (see manners.ts): how much of its run there is just now, how much of its standing about,
  // and how much of the arms and the trunk it has; and how far into a dash's own shape the body is.
  const now: Now = { t: (opts.seed ?? 0) * 3.7, f: 0, df: 0, moving: 0, still: 0, arms: 0, trunk: 1, right: !kept, left: !kept || ONE_HANDED.has(kept), both: !!kept && !ONE_HANDED.has(kept), slim: legs.length === 2 ? slimness(hipsOf(legs)) : 0 };
  const share = { moving: 0, still: 0, feet: 0, arms: 0, air: 0, steps: 0 };
  // Off the ground: which arms are free to go out for balance, which way what's in the right hand points meanwhile, and
  // whether it's on its way up.
  const held2 = !!hold?.moving || !!stance?.air;
  const balance = { r: !(held2 && (hold?.r || !hold)) && !carry && !gun, l: !(held2 && (hold?.l || !hold)) && opts.weapon !== 'bow', points: kept ? AIMED : undefined, up: 1, y: 0 };
  const borne = blank();
  const dashed = blank();
  let into = 0;
  let shape: Stance | null = null;
  const ch: Character = {
    root,
    animated: true,
    stance: null,
    gait: null,
    dash: null,
    raised: 0,
    motion: null,
    land: null,
    feet: null,
    flash,
    tip: held.tip,
    tipHalo: held.tipHalo,
    casters,
    blade: held.blade,
    names: held.names,
    steps: held.steps,
    flail: flail ?? undefined,
    ring: ring ?? undefined,
    aura: held.aura,
    arms: [held.right, held.left, held.shoulder?.g, held.slung].filter((o): o is THREE.Object3D => !!o),
    hand: right,
    ease: true,
    empty: false,
    tome: null,
    wing: null,
    gale: 0,
    aside: null,
    spun: loose.spun,
    tips: tips.length ? (tips as [THREE.Object3D, THREE.Object3D]) : undefined,
    get reading() {
      return open;
    },
    get round() {
      // (One he turns round in as it was acted isn't turned round again on top of that.)
      return cutting && !human?.performs(cutting.name) ? roundAt(CUTS[cutting.name], cutting.t) : 0;
    },
    get landing() {
      if (!cutting) return null;
      const { hit, off } = CUTS[cutting.name];
      return off !== undefined && cutting.t > hit * 0.6 && cutting.t < off;
    },
    cut(name, windup, pace = 1, tell = false) {
      const c = CUTS[name];
      if (lower.held) ch.release();
      if (!c.over) {
        next = null;
        upper.busy = 0;
      }
      lower.busy = 0;
      // (From wherever the last one had got to.)
      const from = cutting || broken > 0 ? toward((fromCut ??= blank()), lastCut, lastCut, 0) : null;
      if (made) toward((wentCut ??= blank()), goingCut, goingCut, 0);
      // (Shown first: drawn back, and held there till there's only just time.)
      const back = tell && windup ? cocked(c) : 0;
      const lead = tell && windup ? Math.max(0, windup - (c.hit - back)) : 0;
      cutting = { name, t: back, slow: windup ? (c.hit - back) / (windup - lead) : 1, pace, off: c.off, from, age: 0, lead, into: TAKEN_UP };
      // (The further his hands are from where it begins, the longer they're about it: but he's in it well before it lands.)
      if (made && !(lead > 0.08)) cutting.into = Math.max(TAKEN_UP, Math.min(0.17, (c.hit - back) * pace * 0.85));
      else if (from) cutting.into = Math.max(TAKEN_UP, Math.min((c.hit - back) * pace * 0.8, TAKEN_UP + 0.06 * apart(from, cutAt(c, back, (atCut ??= blank()), made))));
      broken = 0;
      loose.swing(windup ?? c.hit, 0.5, 0);
    },
    locomote(speed, airborne, how) {
      going = speed > 0.4 || airborne;
      fast = speed;
      travels = speed > 0.4;
      let clip = how?.idle && upper.has(how.idle) ? how.idle : (!ch.empty && stance?.idle) || 'Idle';
      let rate = pace;
      if (airborne) clip = 'Jump_Idle';
      else {
        // (And so to a stand: he doesn't turn to walk the last foot of it.)
        sidelong = speed > 0.4 ? how?.dir ?? (speed < 1.2 ? sidelong : undefined) : undefined;
        const gait = goesIn(speed, sidelong, base, reach);
        if (gait) [clip, rate] = [gait, paceOf(gait, speed, covers(gait))];
      }
      // (There's no running in it, for the arms either.)
      if (opts.floats) [clip, rate] = [how?.idle && upper.has(how.idle) ? how.idle : stance?.idle || 'Idle', pace];
      base = clip;
      baseSpeed = rate;
      if (lower.busy <= 0 && !lower.held) lower.play(clip, { loop: true, speed: rate, fade: STRIDES.has(lower.curName) && !STRIDES.has(clip) ? SETTLES : 0.26, at: (STRIDES.has(clip) && STRIDES.has(lower.curName)) || (sidelong && (SIDELONG[sidelong] as string[]).includes(lower.curName)) ? inStep(lower.curName, lower.time(), clip) : undefined });
      if (upper.busy <= 0 && !upper.held) {
        // A long weapon is carried in both hands while the legs run under it; anything else swings with the stride.
        const both = ch.empty ? undefined : airborne ? stance?.air && stance.idle : travels ? stance?.carry : undefined;
        if (both && upper.has(both)) upper.play(both, { loop: true, fade: 0.25 });
        else {
          // Back in step with the legs.
          const resync = upper.curName !== clip;
          upper.play(clip, { loop: true, speed: rate, fade: leisurely ? LOWERED : 0.26, at: resync ? lower.time() : undefined });
        }
      }
    },
    gesture(clip, duration, o = {}) {
      breakOff();
      if (lower.held || !upper.has(clip)) return;
      next = o.then ?? null;
      leisurely = !!o.easy;
      if (o.from) {
        upper.play(clip, { loop: false, duration: duration / (1 - o.from), fade: o.fade ?? 0.08, at: o.from * upper.length(clip) });
        upper.busy = duration;
      } else {
        upper.play(clip, { loop: false, duration, fade: o.fade ?? (leisurely ? RAISED : 0.08), at: o.at });
        upper.busy = duration * (1 - (o.at ?? 0) / Math.max(0.01, (upper.cur?.getClip().duration ?? 1)));
      }
      struck(clip, upper.busy);
    },
    whole(clip, duration, hold = false, from = 0, even = false) {
      leisurely = false;
      breakOff();
      next = null;
      if (!ch.far && upper.has(clip)) {
        if (!over) {
          const names = prep.upper.moves;
          const bones: THREE.Object3D[] = [];
          body.traverse((o) => void (names.has(o.name) && bones.push(o)));
          over = new Handover(bones, body.getObjectByName('hips'));
        }
        over.ask(duration);
      }
      const way = even && upper.has(clip) ? evenly(prep.upper.get(clip)!, prep.lower.get(clip)) : undefined;
      for (const l of [upper, lower]) {
        l.play(clip, { loop: false, duration: duration / (1 - from), fade: ch.far ? 0.1 : 0, at: from ? from * l.length(clip) : undefined, even: way });
        l.busy = duration;
        l.held = hold;
      }
      struck(clip, duration);
    },
    strike(clip, windup, hitAt, wholeBody, follow = 1) {
      leisurely = false;
      breakOff();
      if (!upper.has(clip) || (!wholeBody && lower.held)) return 0;
      next = null;
      const len = upper.length(clip);
      const at = hitAt * len;
      const total = windup + (len - at) / follow;
      for (const l of wholeBody ? [upper, lower] : [upper]) {
        l.play(clip, { loop: false, speed: at / Math.max(0.05, windup), fade: 0.08, shift: { at, speed: follow } });
        l.busy = total;
        l.held = false;
      }
      loose.swing(windup, wholeBody ? 1 : 0.6, twistOf(clip));
      return total;
    },
    wind(clip, time, to) {
      leisurely = false;
      breakOff();
      if (!upper.has(clip)) return;
      next = null;
      const at = to * upper.length(clip);
      upper.play(clip, { loop: false, speed: at / Math.max(0.05, time), fade: 0.15, shift: { at, speed: 0.0001 } });
      upper.busy = 5;
    },
    release() {
      breakOff();
      for (const l of [upper, lower]) {
        l.held = false;
        l.busy = 0;
      }
      lower.play(base || 'Idle', { loop: true, speed: baseSpeed, fade: 0.3 });
      upper.play(base || 'Idle', { loop: true, speed: baseSpeed, fade: 0.3, at: lower.time() });
    },
    jolt(k, side = 0) {
      loose.jolt(k, side);
    },
    push(windup, k = 1, turn = 0) {
      loose.swing(windup, k, turn);
    },
    stride() {
      if (!lower.held && !cutting) lower.busy = 0;
    },
    busy() {
      return upper.busy > 0 || lower.busy > 0 || lower.held || !!cutting;
    },
    where() {
      if (cutting) {
        const c = CUTS[cutting.name];
        return { clip: cutting.name, u: Math.min(1, cutting.t / ((c.off ?? c.line[c.line.length - 1][0]) + (c.ease ?? LETTING_GO))) };
      }
      const u = lower.time() / Math.max(0.01, lower.length(lower.curName));
      return { clip: lower.curName, u: lower.busy > 0 || lower.held ? Math.min(1, u) : u - Math.floor(u) };
    },
    take(clip, u, cut) {
      if (!lower.has(clip)) return;
      breakOff();
      broken = 0;
      next = null;
      // (Nothing of whoever had this figure last is left in it: not what it was playing, nor how it was leaning.)
      stabFor = 0;
      if (lance) lance.position.y = 0;
      yoke?.undo();
      human?.undo();
      wrists.undo();
      poser?.undo();
      rest?.undo();
      loose.undo();
      if (stretch) stretch.hips.position.y -= lifted;
      lifted = 0;
      over?.drop();
      for (const l of [upper, lower]) {
        l.held = false;
        l.busy = 0;
        l.cut(clip, u);
      }
      base = clip;
      going = travels = isGait(clip);
      stride = going ? 1 : 0;
      hurry = clip === 'Running_A' ? 1 : clip === 'Jogging' ? 0.6 : 0;
      wore = null;
      scripted = false;
      entering = into = 0;
      planted.it.forget();
      wrists.forget();
      poser?.forget();
      lunged = false;
      loose.settle();
      ch.feet?.settle();
      if (!cut) return;
      // (His legs were in it with the rest of him: he goes off into a run again as he comes to it, and not all at once.)
      hurry = stride = 0;
      // (Well into it, as far as how he came to be there goes: and so long yet to hold it.)
      const { hit, off } = CUTS[cut.name];
      cutting = { name: cut.name, t: cut.t, slow: cut.t < hit && cut.left > 0 ? (hit - cut.t) / cut.left : 1, pace: 1, off, from: null, age: 1, lead: 1 + cut.wait, into: TAKEN_UP };
    },
    covers,
    reach,
    acted: !!human,
    named(uid) {
      for (const m of mats.values()) if (m.userData.face) m.userData.face.value = faceOf(uid);
    },
    update(dt) {
      if (prep.soon.length) prep.upper.get(prep.soon.pop()!);
      yoke?.undo();
      human?.undo();
      wrists.undo();
      poser?.undo();
      rest?.undo();
      loose.undo();
      upper.busy -= dt;
      lower.busy -= dt;
      if (next && upper.busy <= 0 && !lower.held) {
        const n = next;
        ch.gesture(n.clip, n.time, { fade: 0.05 });
      }
      if (lance && stabFor > 0) {
        stab += dt;
        const u = stab / stabFor;
        const out = Math.min(1, u / 0.3);
        const back = Math.min(1, Math.max(0, (u - 0.55) / 0.4));
        lance.position.y = u >= 1 ? 0 : 0.75 * out * out * (3 - 2 * out) * (1 - back * back * (3 - 2 * back));
        if (u >= 1) stabFor = 0;
      }
      if (ch.gait) {
        // (Its place in the stride is the ground it's covered: the feet can't slide.)
        const { clip, metres } = ch.gait;
        const steps = metres / covers(isGait(clip) ? clip : 'Walking_A');
        for (const l of [upper, lower]) {
          if (l.curName !== clip) l.play(clip, { loop: true, speed: 0, fade: 0.15 });
          if (l.cur) {
            l.cur.timeScale = 0;
            l.cur.time = steps % l.length(clip);
          }
          l.held = true;
        }
      } else if (marching && (lower.curName === 'Walking_A' || lower.curName === 'Running_A')) ch.release();
      marching = !!ch.gait;
      tick(dt);
      if (opts.child) {
        // (One made whole is as slight as a grown-up is: shorter in the leg and the arm, then, for the rest of them.)
        head?.scale.setScalar(whole ? 1.24 : 1.2);
        for (const [o, by] of young) o.scale.setScalar(by);
      }
      loose.update(dt, root, lower.held, upper.busy > 0 || lower.busy > 0 || !!cutting, STANDS.has(lower.curName) && !afloat, !!kept && !ch.empty && !ONE_HANDED.has(kept));
      if (bowHold) {
        // (Turned upright in the hand as it comes up to shoot, and level again as it's lowered.)
        const up = upper.curName.startsWith('Ranged_Bow') && (upper.busy > 0 || lower.held);
        aim += ((up ? 1 : 0) - aim) * Math.min(1, dt * 18);
        bowHold.quaternion.slerpQuaternions(held.leftTurn!, held.leftAim!, aim);
      }
      if (carry) {
        // (Down into the hands for a blow or a cast, and for anything the whole body is held in; not for a flinch.)
        const cur = upper.curName;
        carry.update(dt, !!cutting || ch.empty || lower.held || ((upper.busy > 0 || lower.busy > 0) && cur !== 'Hit_A' && cur !== 'Block' && !cur.startsWith('Dodge')));
      }
      now.right = !kept || ch.empty;
      now.left = !kept || ch.empty || ONE_HANDED.has(kept);
      now.both = !now.left;
      now.spare = now.left || kept === 'spear';
      // (One of theirs has its own weapon to hold, and its own way of holding it.)
      if (opts.floats) [now.right, now.left, now.both] = [false, false, true];
      if (cutting) {
        const c = CUTS[cutting.name];
        cutting.age += dt;
        const on = Math.min(dt, cutting.age - cutting.lead);
        if (on > 0) cutting.t += (on * (cutting.t < c.hit ? cutting.slow : 1)) / cutting.pace;
        if (lance && c.thrust) {
          const [a, b, d, e] = c.thrust;
          const t = cutting.t;
          lance.position.y = 0.75 * soft(Math.min(1, Math.max(0, (t - a) / (b - a)))) * (1 - soft(Math.min(1, Math.max(0, (t - d) / (e - d)))));
        }
        if (ch.stance || (c.off !== undefined && cutting.t >= c.off + (c.ease ?? LETTING_GO))) cutting = null;
        if (!cutting && lance) lance.position.y = 0;
      } else if (broken > 0) {
        broken = ch.stance ? 0 : Math.max(0, broken - dt / 0.12);
        if (lance && stabFor <= 0) lance.position.y *= broken;
      }
      const free = ch.ease && !cutting && !ch.stance && !lower.held && upper.busy <= 0 && lower.busy <= 0;
      // (A bow's kept upright off the ground too: let go with the arm, it lies across his middle.)
      rest?.update(dt, (free || (!!cutting && !ch.stance)) && !ch.empty, going && !(opts.weapon === 'bow' && base === 'Jump_Idle'), leisurely, !!cutting);
      for (const s of spin) {
        s.t += dt;
        s.o.rotation.y = s.t * s.rate;
        if (s.bob) s.o.position.y = s.y + Math.sin(s.t * 1.7) * s.bob;
      }
      for (const m of strung) m.visible = !ch.empty;
      if (ch.gale > 0) wear(true);
      if (gale) {
        blown += (ch.gale - blown) * (1 - Math.exp(-(ch.gale > blown ? 7 : 4) * dt));
        if (!ch.gale && blown < 0.02) wear(false);
      } else blown = 0;
      if (wings) {
        // At his back, a slow beat. In the air they're thrown wide: fanning while he hangs there, held out flat at
        // speed, and at each stroke hauled up and driven down; folded, they're swept right back.
        const w = ch.wing;
        const up = !!w?.open;
        // (Kept up by them, a foot or so off the ground, when it isn't flying.)
        const buzz = !up && afloat && !!worn && wings === worn && ch.ease && !ch.stance && !LAID_OUT.test(lower.curName);
        if (w && w.beats !== beaten) [beaten, stroke] = [w.beats, 0];
        stroke += dt / 0.46;
        swift += (Math.min(1, w?.fast ?? 0) - swift) * (1 - Math.exp(-8 * dt));
        spread += ((up ? 1 : buzz ? 0.6 : 0) - spread) * (1 - Math.exp(-(up ? 13 : 9) * dt));
        const calm = 1 - swift;
        // (Feathers are kept folded, low and close to the back; gauze is never quite still.)
        const folds = !!worn && wings === worn;
        beat += dt * (1.6 + spread * (1.5 + 5.5 * calm)) * (folds ? mine.quick : 1);
        let to = w && !up ? 1.15 : (gale ? 0.95 : folds ? (opts.wings === 'gauze' ? 0.75 : 1.2) : 0.35) + (folds && opts.wings !== 'gauze' ? 0.04 : 0.1) * Math.sin(beat);
        if (buzz) to = 0.34 + 0.4 * Math.sin(beat);
        if (up) {
          to = 0.12 + 0.18 * calm + (0.07 + 0.36 * calm) * Math.sin(beat);
          if (stroke < 1) {
            const k = stroke < 0.28 ? 1 : stroke < 0.62 ? Math.cos((Math.PI * (stroke - 0.28)) / 0.34) : -0.5 - 0.5 * Math.cos((Math.PI * (stroke - 0.62)) / 0.38);
            to = 0.12 + (k > 0 ? 0.85 : 0.6) * k;
          }
        }
        const from = sweep;
        sweep += (to - sweep) * (1 - Math.exp(-(up || buzz ? 22 : 9) * dt));
        // (The ends of the feathers come after the rest.)
        if (dt > 0) flex += (Math.max(-0.34, Math.min(0.34, ((sweep - from) / dt) * 0.055)) - flex) * (1 - Math.exp(-14 * dt));
        gale?.update(dt, blown, flex);
        // (The +x half is swept back by turning it positively about y, the -x half negatively; raised, about z.)
        const droop = 0.22 * spread * swift + (folds && opts.wings !== 'gauze' ? 0.95 * (1 - spread) : 0);
        wings.left.rotation.set(0, sweep, -droop);
        wings.right.rotation.set(0, -sweep, droop);
        // (And stood as straight as they do now, hung lower: they stuck out behind like a shelf.)
        if (made && folds && opts.wings !== 'gauze') wings.group.rotation.x = -0.55 * (1 - spread);
        wings.group.scale.setScalar(wide * (1 + (folds ? 0.3 : 0.45) * spread));
        // (They're the sword's: put away with it, unless he's up on them.)
        if (crystal && wings === crystal) crystal.group.visible = !ch.empty || up || spread > 0.05;
      }
      const flat = shinobi && base === 'Running_A' && !ch.stance && !carry && !lower.held && upper.busy <= 0 && lower.busy <= 0;
      sprint += ((flat ? 1 : 0) - sprint) * (1 - Math.exp(-(flat ? 8 : 13) * dt));
      const quick = base === 'Running_A';
      hurry += ((quick ? 1 : base === 'Jogging' ? 0.6 : 0) - hurry) * (1 - Math.exp(-8 * dt));
      const easy = carried && !ch.empty && (base === 'Walking_A' || base === 'Jogging' || (quick && !shinobi)) && !ch.stance && !lower.held && upper.busy <= 0 && lower.busy <= 0;
      // (Stopped, he goes from the one way of carrying it to the other, as `standing` has it: let go of any sooner, what he had in his hand
      // went to wherever the clip would have it and back in between.)
      amble += ((easy ? 1 : 0) - amble) * (1 - Math.exp(-(easy || (!ch.stance && !cutting && upper.busy <= 0 && lower.busy <= 0) ? 7 : 16) * dt));
      // (A book's held through a blow of its own, though the legs go with it; not through a tumble, or a script.)
      const casting = !!ch.tome?.cast && (ch.tome.cast.hold || ch.tome.cast.t < ch.tome.cast.time);
      const held1 = !!ch.tome && !ch.stance && !lower.held && (lower.busy <= 0 || casting);
      open += ((held1 ? 1 : 0) - open) * (1 - Math.exp(-(held1 ? 11 : 16) * dt));
      // On the wing: hanging from them, one knee up; or stretched out along the way he's going, arms swept back.
      const fly = !!ch.wing?.open && !ch.stance && !lower.held && upper.busy <= 0 && lower.busy <= 0;
      soar += ((fly ? 1 : 0) - soar) * (1 - Math.exp(-(fly ? 8 : 16) * dt));
      let under = ch.stance;
      if (!under && soar > 0.01) under = between(JOG, between(HANGING, STREAMING, swift), soar);
      if (!under && carried && sprint <= 0.01 && amble > 0.01) under = between(JOG, between(carried[0], carried[1], hurry), soft(amble));
      else if (!under && sprint > 0.01) under = sprinting(sprint);
      if (manner && !ch.stance) {
        // (Off the ground, on the wing, in a tumble or a script, it's as everybody is.)
        const own = ch.ease && !fly && (afloat ? !LAID_OUT.test(lower.curName) && !(lower.held && lower.curName !== 'Blocking') : !lower.held && lower.busy <= 0);
        const strides = STRIDES.has(base);
        // (One that's up off the ground already is no different for having jumped.)
        const moves = own && (afloat ? travels : going && base !== 'Jump_Idle');
        const stands = own && !moves && base !== 'Lie_Idle';
        const drifts = afloat || !!manner.run?.drift;
        now.t += dt;
        // (Laid out, there's no more of how he stands at all: it'd have his feet down to the floor under him.)
        const gone = LAID_OUT.test(lower.curName) && lower.held ? 60 : 18;
        // (Let go of slowly at first, and taken up so: it's the eased share that's worn.)
        share.moving = nearer(share.moving, moves ? (base === 'Running_A' || drifts ? 1 : base === 'Jogging' ? 0.85 : 0.6) : 0, own ? 9 : gone, dt);
        share.still = nearer(share.still, stands ? 1 : 0, stands ? 7 : own ? 10 : gone, dt);
        share.feet = nearer(share.feet, stands ? 1 : 0, stands ? 16 : own ? 10 : gone, dt);
        share.arms = nearer(share.arms, own && upper.busy <= 0 && !cutting ? 1 : 0, upper.busy > 0 ? 20 : 7, dt);
        now.moving = soft(share.moving);
        now.still = soft(share.still);
        now.feet = soft(share.feet);
        now.arms = soft(share.arms);
        now.trunk = nearer(now.trunk, upper.busy > 0 || cutting ? 0.35 : 1, 9, dt);
        const turned = strides ? (lower.time() / Math.max(0.01, lower.length(base))) * Math.PI * 2 - (STRIDE[base] ?? 0) : 0;
        // (Out of its stride, the swing it had dies away: it isn't dropped.)
        const dying = Math.exp(-9 * dt);
        share.steps = nearer(share.steps, strides ? 1 : 0, 11, dt);
        // (And into it he goes by degrees too, wherever in it his legs already are.)
        const taken = strides ? soft(share.steps) : 0;
        now.f = now.f * dying * (1 - taken) + Math.cos(turned) * taken;
        now.df = now.df * dying * (1 - taken) - Math.sin(turned) * taken;
        share.air = nearer(share.air, own && base === 'Jump_Idle' ? 1 : 0, own ? 13 : 18, dt);
        const y = root.position.y;
        balance.up = nearer(balance.up, y >= balance.y ? 1 : 0, 6, dt);
        balance.y = y;
        const air = soft(share.air) * now.arms;
        if (now.moving > 0.004 || now.still > 0.004) under = bear(toward(borne, under ?? JOG, JOG, 0), manner, now);
        if (air > 0.004) under = aloft(under === borne ? borne : toward(borne, under ?? JOG, JOG, 0), air, balance.up, balance.r, balance.l, balance.points);
      }
      if (ch.motion && !ch.stance && !afloat) {
        const feet = (ch.feet ??= new Footwork());
        const turned = STRIDES.has(lower.curName) ? (lower.time() / Math.max(0.01, lower.length(lower.curName))) * Math.PI * 2 - (STRIDE[lower.curName] ?? 0) : 0;
        feet.update(dt, ch.motion, Math.cos(turned) >= 0 ? 1 : -1, !lower.held && (lower.busy <= 0 || !ch.motion.ground) && !fly && !cutting && !ch.dash, root.rotation.y);
        // (Whichever hand's got something in it that's held just so is left to it.)
        const worn = under === borne ? borne : toward(borne, under ?? JOG, JOG, 0);
        if (feet.lay(worn, now.right && upper.busy <= 0, now.left && upper.busy <= 0, plants && !ch.far)) under = worn;
      } else ch.feet?.settle();
      // (Whatever it stops to look at, or reads, or hits: it doesn't come down to do it.)
      const up = under && under.hang > 0.01 && under === borne && !ch.stance ? heldUp((hung ??= blank()), under) : null;
      if (ch.aside && ch.aside.k > 0.001 && !ch.stance) under = laidOver(borne, under ?? JOG, ch.aside.pose, ch.aside.k);
      if (open > 0.01 && !ch.stance) under = reading(under, open, ch.tome?.cast ?? null);
      if (up && under) under = heldUp(under === borne ? borne : toward(borne, under, JOG, 0), up);
      stride += ((going ? 1 : 0) - stride) * (1 - Math.exp(-14 * dt));
      if (!cutting) lunged = false;
      if (cutting) {
        const c = CUTS[cutting.name];
        const t = cutting.t;
        const pose = cutAt(c, t, (atCut ??= blank()), made);
        // (On the move the legs go on running, bent as low as he was going to be, and the rest of him is in the blow.)
        pose.walk = stride;
        pose.sink = Math.max(0, pose.drop) * 0.55;
        if (afloat && up) {
          const dip = pose.drop * 0.3;
          heldUp(pose, up).drop += dip;
        }
        // (Bent as far as the blow bends him, and not that and a run's as well: his back came out through his cape.)
        pose.lean = pose.lean * (1 - 0.2 * stride) - FORWARD * hurry;
        pose.nod += UPHEAD * FORWARD * hurry;
        // (Nothing of that length in a hand to be taken hold of.)
        if (kept === 'wand') pose.both = 0;
        // (Held back at the top of it, he shakes with the strain, more the longer it is.)
        const taut = c.strain ?? (c.off === undefined ? c.hit : Infinity);
        if (t > taut) {
          const k = Math.min(1, (t - taut) / 0.8) * 0.012;
          pose.r[1] += Math.sin(t * 47) * k;
          pose.twist += Math.sin(t * 39) * k;
          pose.lean += Math.sin(t * 43 + 1) * k * 0.7;
        }
        const { age, lead } = cutting;
        if (lead > 0 && age < lead) {
          // (Drawn back, he goes on sinking into it: he's never quite still, and it's never quite time.)
          const more = age / lead;
          pose.drop += 0.05 * more;
          pose.sink += 0.03 * more;
          pose.twist *= 0.9 + 0.16 * more;
        }
        const came = lead > 0.08 ? Math.min(1, age / Math.max(0.08, lead * 0.62)) : Math.min(1, age / cutting.into);
        const left = c.off === undefined ? 1 : 1 - Math.min(1, Math.max(0, (t - c.off) / (c.ease ?? LETTING_GO)));
        const k = came < 1 ? came : left;
        const about = (came < 1 && cutting.from) || under || JOG;
        // (What he was in the middle of goes on a bit as it's left: he was moving.)
        if (made && came < 1 && cutting.from && wentCut) onFrom(cutting.from, wentCut, dt * Math.exp(-age / 0.05));
        // (Taken up in four or five frames, at an even rate: see `brisk` in cuts.ts.)
        const soft = k * k * (3 - 2 * k);
        const had = made && lastCut !== REST && (age > dt * 1.5 || cutting.from) ? toward((hadCut ??= blank()), lastCut, lastCut, 0) : null;
        lastCut = toward(lastCut === REST ? blank() : lastCut, about, pose, came < 1 && lead <= 0.08 && !made ? (soft + k) / 2 : soft);
        if (had) speedOf(goingCut, had, lastCut, dt);
        // (His hands are there when it lands. His feet are after them as fast as feet go, and no faster.)
        if (lastCut.walk < 0.5 && lastCut.hang < 0.5) {
          stepped(strode[0], lastCut.rf, lunged ? LUNGES * dt : Infinity);
          stepped(strode[1], lastCut.lf, lunged ? LUNGES * dt : Infinity);
          // (One of an army picks up whichever foot he's to put somewhere else: they went there along the ground.)
          if (whole?.ranks)
            [lastCut.rf, lastCut.lf].forEach((f, i) => {
              const at = trod[i];
              const off = lunged && dt > 0 ? Math.min(1, Math.hypot(f[0] - at[0], f[2] - at[1]) / dt / 3) : 0;
              [at[0], at[1]] = [f[0], f[2]];
              at[2] += (off - at[2]) * (1 - Math.exp(-28 * dt));
              f[1] += PICKED_UP * at[2];
            });
          lunged = true;
        } else lunged = false;
        under = lastCut;
      } else if (broken > 0 && !ch.stance) under = toward((atCut ??= blank()), under ?? JOG, lastCut, soft(broken));
      if (ch.dash) {
        shape = ch.dash;
        // (The run waits for him under it, where its legs will be as he comes out: he goes straight on into it.)
        if (STRIDES.has(lower.curName) && lower.busy <= 0) {
          const long = lower.length(lower.curName);
          const u = (STRIDE[lower.curName] ?? 0) / (Math.PI * 2) + LEAVES;
          lower.seek((u - Math.floor(u)) * long);
          if (upper.curName === lower.curName) upper.seek(lower.time());
        }
      }
      // (A tenth of a second to get down into it: no quicker than that, or he's bent double between one frame and the next.)
      into = ch.dash && !ch.stance ? Math.min(1, into + dt * 10) : into * Math.exp(-9 * dt);
      if (ch.stance) into = 0;
      if (shape && into > 0.004) {
        under = toward(dashed, under ?? JOG, shape, soft(into));
        // (The same for a dash: it's bent as it's bent.)
        dashed.lean -= FORWARD * hurry * soft(into);
        dashed.nod += UPHEAD * FORWARD * hurry * soft(into);
      }
      // (Taken hold of by a script, he goes into it out of the way he was standing, and out of it again: neither's done between one
      // frame and the next.)
      if (!!ch.stance !== scripted && (wore || scripted)) [entering, cameFrom] = [1, toward(cameFrom ?? blank(), wore ?? JOG, JOG, 0)];
      if (entering > 0 && cameFrom) {
        entering = Math.max(0, entering - dt / 0.12);
        if (entering > 0) under = toward((entered ??= blank()), cameFrom, under ?? JOG, soft(1 - entering));
      }
      scripted = !!ch.stance;
      wore = under;
      // (One of an army who's stood or going as somebody acted it has his feet seen to there, and it'd only be done over again.)
      const acting = !!whole?.ranks && !!human && !ch.stance && !cutting && !ch.dash && !lower.held && lower.busy <= 0;
      const feet = plants && !ch.far && !ch.gait && !acting ? planted : null;
      if (feet) {
        const { mood } = feet;
        feet.dt = dt;
        mood.faces = root.rotation.y;
        mood.going = going && !cutting;
        mood.runs = quick;
        mood.quick = !!cutting || broken > 0 || lower.busy > 0;
        mood.off = !!ch.dash || fly || afloat || (!!ch.motion && !ch.motion.ground) || base === 'Jump_Idle' || (lower.held && LAID_OUT.test(lower.curName));
      } else planted.it.forget();
      if (under || feet) {
        poser ??= new Poser(root, body);
        poser.raised = ch.raised;
        poser.limber = made;
        poser.broad = !!MADE_WHOLE[name]?.stocky;
        poser.scripted = !!ch.stance;
        poser.apply(under ?? JOG, ch.stance || cutting ? undefined : loose.flung, feet);
      }
      ch.raised = 0;
      // (Off the ground they trail; and they're up again to meet it as he comes down.)
      const flies = !!ch.motion && !ch.motion.ground;
      const level = flies ? Math.min(1, Math.max(0, -ch.motion!.up / 4)) : planted.mood.off ? 0 : 1;
      toed += Math.max(-10 * dt, Math.min(10 * dt, level - toed));
      toes?.(ch.far || ch.gait ? 0 : toed);
      // (And then the ground as it lies: his toes are bent as they'd be on the level, and his coat hangs about his legs as they are.)
      if (feet && ch.land) poser!.stand(dt, ch.land, !feet.mood.off && !(under && under.hang > 0.5), !!toes && !ch.gait && toed > 0);
      skirts?.();
      cape?.();
      // (On the shoulder: wherever all that has put it.)
      gun?.update(dt, free && !ch.empty);
      if (ch.far) wrists.forget();
      else wrists.update(!ch.empty, dt, !!cutting);
      // (What's cast is cast with the hand that's got nothing in it: not the one with a book open over it, nor the one with the staff.)
      const spareHand = ch.tome ? 'r' as const : 'l' as const;
      human?.update(dt, {
        speed: travels ? fast : 0,
        aside: !travels ? 0 : ch.motion && Math.hypot(ch.motion.ahead, ch.motion.left) > 0.8 ? Math.atan2(ch.motion.left, ch.motion.ahead) : sidelong ? { back: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[sidelong] : 0,
        air: base === 'Jump_Idle', sits: base === 'Sit_Chair_Idle', cut: cutting && !ch.stance ? { name: cutting.name, t: cutting.t, hit: CUTS[cutting.name].hit } : null,
        free: !ch.far && !ch.stance && !cutting && !lower.held && lower.busy <= 0 && !ch.gait && !ch.dash && !afloat && !fly,
        act: ch.far || ch.stance ? null : lower.held || lower.busy > 0 ? { name: lower.curName, u: lower.time() / Math.max(0.01, lower.length(lower.curName)), hand: spareHand } : upper.busy > 0 && acts(upper.curName) ? { name: upper.curName, u: upper.time() / Math.max(0.01, upper.length(upper.curName)), hand: spareHand } : null, top: upper.busy > 0 || upper.held,
        turning: ch.motion?.turning ?? 0, land: ch.land,
        keeps: { l: (!plainly && !now.left) || (!opts.weapon && !!held.left), r: (!plainly || (!opts.weapon && !!held.right)) && !ch.empty }, armed: !plainly || opts.weapon === 'sword',
      }, MODEL_SCALE * fit * (opts.scale ?? 1));
      yoke?.update({ l: !held.left || ch.empty, r: !held.right || ch.empty });
      rest?.settle();
      if (!ch.far) {
        tails?.update(dt);
        drape?.update(dt);
        locks?.update(dt, drape);
      } else locks?.still();
      if (cloak) {
        owed += dt;
        if (!ch.far || ++idleFrames % 3 === 0 || !owed) {
          cloak.tuck = under ? Math.min(1, under.back) * (1 - Math.min(under.ls, 1)) : 0;
          cloak.update(owed);
          owed = 0;
        }
      }
      // (Last: they hang from wherever all that has put the hands. A chain hung from where the clip had his was left swinging at his belt with
      // his arms over his head.)
      chains?.update(dt);
      flail?.update(dt);
      slung?.update(dt);
      threads?.update(dt);
      ring?.update(dt);
    },
    kick(delay) {
      gun?.kick(delay);
      slung?.beat();
    },
  };
  // Not everyone in step.
  ch.locomote(0, false);
  tick((opts.seed ?? 0) % 1.07);
  chains?.update(0);
  flail?.update(0);
  threads?.update(0);
  gun?.update(0, false);
  slung?.update(0);
  return ch;
}

// ---------------------------------------------------------------------------------------------------------------
// Weapons, made of a few simple shapes, each built along +y from the grip (turned to fit the hand above).

/** Fold every rigid piece hung from a skinned figure's bones into skinned meshes of its own: the pieces sharing the
    body's painted material into the body itself, the plain-coloured ones (most of what's held) into one new mesh
    coloured by its vertices. Each vertex is tied wholly to the bone its piece hung from, so it moves just as it did.
    Returns the new plain-coloured mesh, if any. */
/** A pale patch in each model's texture (u, v), clear of the swatches that take dye: where a plain-coloured piece (a
    sword, a shield) points when it's folded into the painted body, so that its own colour shows as it is. */
const WHITE: Partial<Record<ModelName, [number, number]>> = {
  knight: [0.1353, 0.2603],
  barbarian: [0.2661, 0.2661],
  rogueHooded: [0.0083, 0.5083],
  skeletonMinion: [0.0083, 0.2583],
  skeletonMage: [0.0083, 0.2583],
  skeletonWarrior: [0.0083, 0.2583],
  blackKnight: [0.5078, 0.0078],
  orcBrute: [0.0078, 0.2578],
  paladin: [0.8828, 0.0078],
  ranger: [0.2578, 0.2578],
  rogue: [0.0078, 0.5078],
  skeletonRogue: [0.0078, 0.0078],
  necromancer: [0.0078, 0.0078],
  menKnight: [0.9375, 0.9479],
  menBlack: [0.9375, 0.9479],
  menHooded: [0.9375, 0.9479],
  menBarb: [0.9375, 0.9479],
  menMage: [0.9375, 0.9479],
  menRogue: [0.9375, 0.9479],
  menRanger: [0.9375, 0.9479],
  menPaladin: [0.9375, 0.9479],
  menOrc: [0.9375, 0.9479],
  bigOrc: [0.9375, 0.9479],
  bigWarchief: [0.9375, 0.9479],
  bigSnowchief: [0.9375, 0.9479],
  bigKarrow: [0.9375, 0.9479],
};

/** Whether the texture really is pale there (if its picture can be read). */
function paleAt(map: THREE.Texture | null, uv: [number, number]): boolean {
  const img = map?.image as { data?: ArrayLike<number>; width: number; height: number } | undefined;
  if (!img?.data || !img.width) return false;
  const i = (Math.floor(uv[1] * img.height) * img.width + Math.floor(uv[0] * img.width)) * 4;
  return Math.min(img.data[i], img.data[i + 1], img.data[i + 2]) >= 236;
}

function bakeRigid(body: THREE.Object3D, keep: Set<THREE.Object3D>, white?: [number, number]): THREE.SkinnedMesh | null {
  body.updateMatrixWorld(true);
  let skin: THREE.SkinnedMesh | null = null;
  body.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    // (The body is the skinned mesh with the most to it: not a skeleton's glowing eyes, which come first in some models.)
    const more = (a: THREE.SkinnedMesh, b: THREE.SkinnedMesh) => a.skeleton.bones.length - b.skeleton.bones.length || a.geometry.attributes.position.count - b.geometry.attributes.position.count;
    if (!skin || more(m, skin) > 0) skin = m;
  });
  const S = skin as THREE.SkinnedMesh | null;
  if (!S) return null;
  const bones = S.skeleton.bones;
  const boneIndex = new Map<THREE.Object3D, number>(bones.map((b, i) => [b, i]));
  const kept = (o: THREE.Object3D) => {
    for (let p: THREE.Object3D | null = o; p; p = p.parent) if (keep.has(p)) return true;
    return false;
  };
  // One draw for the whole figure, where it can be had: the plain-coloured pieces coloured by their corners and
  // pointed at a pale patch of the body's own texture, and the body's corners white.
  const skinMat = S.material as THREE.MeshPhongMaterial;
  const unify = !!white && !Array.isArray(S.material) && !!S.geometry.attributes.uv && paleAt(skinMat.map, white);
  let base = S.geometry;
  if (unify && !base.attributes.color) {
    base = base.clone();
    base.setAttribute('color', new THREE.BufferAttribute(new Float32Array(base.attributes.position.count * 3).fill(1), 3));
  }
  const bodyParts: THREE.BufferGeometry[] = [];
  const colorParts: THREE.BufferGeometry[] = [];
  const gone: THREE.Mesh[] = [];
  const bmInv = S.bindMatrix.clone().invert();
  const v = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  body.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || !m.visible || kept(m)) return;
    const mat = m.material as THREE.MeshPhongMaterial;
    if (Array.isArray(m.material) || mat.transparent || !mat.color) return;
    const onBody = mat === S.material;
    if (!onBody && mat.map) return; // (a painted piece of some other material: left as it is)
    let bone: THREE.Object3D | null = m.parent;
    while (bone && !boneIndex.has(bone)) bone = bone.parent;
    if (!bone) return;
    const bi = boneIndex.get(bone)!;
    // Where the piece sits on its bone, carried into the body's bind pose for that bone.
    const L = bone.matrixWorld.clone().invert().multiply(m.matrixWorld);
    const T = bmInv.clone().multiply(S.skeleton.boneInverses[bi].clone().invert()).multiply(L);
    nm.getNormalMatrix(T);
    const src = m.geometry;
    const pos = src.attributes.position;
    const n = pos.count;
    const fold = onBody || unify;
    const like = fold ? base : null;
    const g = new THREE.BufferGeometry();
    const attr = (name: string, size: number, from?: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
      const proto = like?.attributes[name] as THREE.BufferAttribute | undefined;
      const Arr = (proto ? proto.array.constructor : Float32Array) as new (n: number) => THREE.TypedArray;
      const a = new THREE.BufferAttribute(new Arr(n * size), size, proto?.normalized ?? false);
      if (from) for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) a.setComponent(i, k, from.getComponent(i, k));
      g.setAttribute(name, a);
      return a;
    };
    const P = attr('position', 3);
    const N = attr('normal', 3);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(T);
      P.setXYZ(i, v.x, v.y, v.z);
      if (src.attributes.normal) nrm.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(nm).normalize();
      else nrm.set(0, 1, 0);
      N.setXYZ(i, nrm.x, nrm.y, nrm.z);
    }
    const si = attr('skinIndex', 4);
    const sw = attr('skinWeight', 4);
    for (let i = 0; i < n; i++) {
      si.setXYZW(i, bi, 0, 0, 0);
      sw.setXYZW(i, 1, 0, 0, 0);
    }
    if (fold) {
      // Whatever else the body carries, the piece gets too (its own where it has them).
      for (const name of Object.keys(base.attributes)) {
        if (g.attributes[name]) continue;
        const proto = base.attributes[name] as THREE.BufferAttribute;
        if (!onBody && (name === 'uv' || name === 'color')) {
          // (A plain-coloured piece: its colour at every corner, over the pale patch.)
          const a = attr(name, proto.itemSize);
          for (let i = 0; i < n; i++) {
            if (name === 'uv') a.setXY(i, white![0], white![1]);
            else a.setXYZ(i, mat.color.r, mat.color.g, mat.color.b);
          }
          continue;
        }
        const own = src.attributes[name] as THREE.BufferAttribute | undefined;
        const a = attr(name, proto.itemSize, own && own.itemSize === proto.itemSize ? own : undefined);
        if (!own) for (let i = 0; i < n; i++) for (let k = 0; k < proto.itemSize; k++) a.setComponent(i, k, name === 'color' ? 1 : 0);
      }
    } else {
      const c = attr('color', 3);
      for (let i = 0; i < n; i++) c.setXYZ(i, mat.color.r, mat.color.g, mat.color.b);
    }
    g.setIndex(src.index ? Array.from(src.index.array as ArrayLike<number>) : Array.from({ length: n }, (_, i) => i));
    (fold ? bodyParts : colorParts).push(g);
    gone.push(m);
  });
  if (!gone.length) return null;
  if (bodyParts.length) {
    // (All joined with a list of corners, or all without.)
    const parts = base.index ? bodyParts : bodyParts.map((g) => g.toNonIndexed());
    const merged = mergeGeometries([base, ...parts], false);
    if (base !== S.geometry) base.dispose();
    if (merged) {
      // (What was whose, still; and all that's been joined on, after.)
      const all = merged.attributes.position.count;
      const his = base.attributes.position.count;
      merged.userData.parts = [...((S.geometry.userData.parts as object[] | undefined) ?? [{ name: S.name, count: his }]), { name: 'Held', count: all - his }];
      S.geometry = merged; // (the old one is the model's, shared with every other figure: left alone)
      if (unify && !skinMat.vertexColors) {
        skinMat.vertexColors = true;
        skinMat.needsUpdate = true;
        // (Anything else in this paint has corners to colour by, too: white.)
        body.traverse((o) => {
          const other = o as THREE.Mesh;
          if (other.isMesh && other !== S && other.material === skinMat && !other.geometry.attributes.color)
            other.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(other.geometry.attributes.position.count * 3).fill(1), 3));
        });
      }
    } else {
      // (Couldn't be joined: these pieces stay as they were.)
      for (const g of bodyParts) g.dispose();
      const back = new Set(bodyParts);
      for (let i = gone.length - 1; i >= 0; i--) if ((gone[i].material as THREE.Material) === S.material && back.size) gone.splice(i, 1);
    }
  }
  let out: THREE.SkinnedMesh | null = null;
  if (colorParts.length) {
    const geo = colorParts.length > 1 ? mergeGeometries(colorParts, false) : colorParts[0];
    colorParts.forEach((g) => g !== geo && g.dispose());
    if (geo) {
      const mat = new THREE.MeshPhongMaterial({ vertexColors: true });
      plastic(mat, true);
      out = new THREE.SkinnedMesh(geo, mat);
      out.position.copy(S.position);
      out.quaternion.copy(S.quaternion);
      out.scale.copy(S.scale);
      out.frustumCulled = false;
      out.castShadow = true;
      S.parent!.add(out);
      out.updateMatrixWorld(true);
      out.bind(S.skeleton, S.bindMatrix);
    } else for (let i = gone.length - 1; i >= 0; i--) if ((gone[i].material as THREE.Material) !== S.material) gone.splice(i, 1);
  }
  for (const m of gone) m.removeFromParent();
  return out;
}

// Shapes and paints are made once and shared by every character that holds them.
const shapes = new Map<string, THREE.BufferGeometry>();
const shape = (key: string, make: () => THREE.BufferGeometry) => {
  let g = shapes.get(key);
  if (!g) shapes.set(key, (g = make()));
  return g;
};
const paints = new Map<string, THREE.MeshPhongMaterial>();
const shared = (color: string, shiny = 80) => {
  const key = color + shiny;
  let m = paints.get(key);
  if (!m) paints.set(key, (m = paint(color, { shininess: shiny, specular: shiny > 90 ? '#6a6a6a' : '#1a1a1a' })));
  return m;
};
const wood = () => shared('#8a5a34', 40);
const steel = () => shared('#dfe6ef', 120);
const gold = () => shared('#ffd24a', 110);
const dark = () => shared('#4a4058', 60);

function piece(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

/** The dead's mages: a crook with a cold light in it. (The hero's own staffs are in staffs.ts.) */
function staff(tipColor: string) {
  const g = new THREE.Group();
  g.add(piece(shape('staff-pole', () => new THREE.CylinderGeometry(0.07, 0.09, 2.7, 14)), wood(), 0, 0.7, 0));
  g.add(piece(shape('staff-band', () => new THREE.TorusGeometry(0.11, 0.045, 10, 20).rotateX(Math.PI / 2)), gold(), 0, 1.75, 0));
  const head = piece(shape('staff-crook', () => new THREE.TorusGeometry(0.28, 0.07, 10, 24, Math.PI * 1.3)), wood(), 0.2, 2.25, 0);
  g.add(head);
  const tip = piece(shape('staff-tip', () => new THREE.SphereGeometry(0.24, 24, 16)), glow(tipColor), 0, 2.35, 0);
  tip.castShadow = false;
  const halo = new THREE.Mesh(shape('staff-halo', () => new THREE.SphereGeometry(0.36, 20, 14)), new THREE.MeshBasicMaterial({ color: tipColor, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.copy(tip.position);
  g.add(tip, halo);
  return { g, tip, halo };
}

function sword(big = false) {
  const g = new THREE.Group();
  const len = big ? 2.0 : 1.4;
  const w = big ? 0.28 : 0.2;
  g.add(piece(shape(`blade${len}`, () => new RoundedBoxGeometry(w, len, 0.07, 2, 0.03)), steel(), 0, 0.35 + len / 2, 0));
  g.add(piece(shape(`point${len}`, () => new THREE.SphereGeometry(w / 2, 8, 6).scale(1, 2.2, 0.35)), steel(), 0, 0.35 + len, 0));
  g.add(piece(shape('guard', () => new RoundedBoxGeometry(0.62, 0.12, 0.16, 2, 0.05)), gold(), 0, 0.3, 0));
  g.add(piece(shape('grip', () => new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8)), dark(), 0, 0.02, 0));
  g.add(piece(shape('pommel', () => new THREE.SphereGeometry(0.1, 10, 8)), gold(), 0, -0.26, 0));
  return g;
}

function axe(big: boolean, color = '#dfe6ef') {
  const g = new THREE.Group();
  const h = big ? 2.4 : 1.6;
  const r = big ? 0.62 : 0.42;
  g.add(piece(shape(`haft${h}`, () => new THREE.CylinderGeometry(0.07, 0.08, h, 8)), wood(), 0, h / 2 - 0.3, 0));
  // Each blade a thick rounded half-moon.
  const blade = shape(`axe${r}`, () => {
    const moon = new THREE.Shape();
    moon.absarc(0, 0, r, -Math.PI / 2.4, Math.PI / 2.4, false);
    moon.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(moon, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 12 });
    return geo.translate(0, 0, -0.03);
  });
  const m = shared(color, 120);
  const b1 = piece(blade, m, 0, h - 0.55, 0);
  const b2 = piece(blade, m, 0, h - 0.55, 0);
  b2.rotation.y = Math.PI;
  g.add(b1, b2);
  return g;
}

function shield(color: string) {
  const g = new THREE.Group();
  const face = piece(shape('shield', () => new THREE.SphereGeometry(0.66, 18, 10).scale(0.22, 1, 1)), shared(color, 70), 0.15, 0.2, 0);
  const rim = piece(shape('shield-rim', () => new THREE.TorusGeometry(0.62, 0.06, 6, 20).rotateY(Math.PI / 2)), gold(), 0.15, 0.2, 0);
  const boss = piece(shape('shield-boss', () => new THREE.SphereGeometry(0.18, 10, 8)), gold(), 0.3, 0.2, 0);
  g.add(face, rim, boss);
  return g;
}

function crossbow() {
  // Built along +y, the way it shoots: the stock, the bolt lying along its top (-x, which is up as it's held), and the
  // bow across its front, lying flat (in the y-z plane), its tips swept back toward the archer.
  const g = new THREE.Group();
  g.add(piece(shape('stock', () => new RoundedBoxGeometry(0.14, 1.1, 0.16, 3, 0.05)), wood(), 0, 0.35, 0));
  const arms = piece(shape('xbow-prod', () => new THREE.TorusGeometry(0.5, 0.045, 10, 24, Math.PI * 0.8).rotateZ(Math.PI * 0.1)), dark(), 0, 0.42, 0);
  arms.rotation.y = Math.PI / 2;
  g.add(arms, piece(shape('xbow-bolt', () => new THREE.CylinderGeometry(0.03, 0.03, 0.95, 10)), steel(), -0.1, 0.5, 0));
  // (Held at the middle of the stock, where a crossbow's grip is, and a size that clears the ground at the archer's side.)
  for (const c of g.children) c.position.y -= 0.2;
  g.scale.setScalar(0.8);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// The arms: the hero's weapons that aren't a staff. Those from the weapons pack (KayKit Fantasy Weapons Bits) are
// painted like the figures and lit a little from inside with the weapon's colour; the rest are made here.

/** How much of its element's colour a weapon from the pack glows with, at rest. */
export const PACKED_GLOW = 0.14;

/** A piece of the weapons pack, by the name scripts/pack-models.mjs gave it. */
function packed(name: string, tint: string, scale = 1): THREE.Object3D | undefined {
  const src = modelNow('weapons')?.scene.getObjectByName(name) as THREE.Mesh | undefined;
  if (!src?.isMesh) return undefined;
  const key = `packed:${name}:${tint}`;
  let mat = paints.get(key);
  if (!mat) {
    mat = plasticFrom(src.material as THREE.Material);
    mat.emissive.set(tint);
    mat.emissiveIntensity = PACKED_GLOW;
    mat.userData.resonant = true; // (only the hero carries these: the scene may turn their glow up, see resonance there)
    paints.set(key, mat);
  }
  const m = new THREE.Mesh(shape(`packed:${name}`, () => toCreasedNormals(src.geometry, (60 * Math.PI) / 180)), mat);
  m.scale.setScalar(scale);
  m.castShadow = true;
  return m;
}
const lit = (color: string) => {
  const key = 'lit' + color;
  let m = paints.get(key);
  if (!m) paints.set(key, (m = paint(color, { shininess: 90, specular: '#555555', emissive: color, emissiveIntensity: 0.75 })));
  return m;
};

/** The cuff a spirit chain hangs from (the chain itself is alive: see liveChains): round the end of his sleeve, and no wider than it
    need be to go there. (Round his fist, it was a hoop hung off his fingers, and in his coat whenever his arm hung.) `side`: which
    wrist (1: the left). */
function cuff(side: number) {
  const g = new THREE.Group();
  g.add(piece(shape('chain-cuff', () => new THREE.TorusGeometry(0.138, 0.032, 8, 18).rotateX(Math.PI / 2)), gold(), 0.03 * -side, 0.13 * side, 0.04));
  return g;
}

const CHAIN_LINKS = 14;
/** A link's length along the chain, in the hand's own units. */
const CHAIN_SEG = 0.15;
/** How a chain is carried at rest, as a curve from the wrist (out to its side, up, forward): down to the ground beside
    you, round, and up again in front, its head raised like a snake's. */
const CHAIN_REST = [
  [0.18, -1.0, -0.08],
  [0.95, -1.05, 0.6],
  [0.5, 0.15, 0.78],
];
const cX = new THREE.Vector3();
const cY = new THREE.Vector3();
const cZ = new THREE.Vector3();
const cO = new THREE.Vector3();
const cH = new THREE.Vector3();
const cT = new THREE.Vector3();
const cD = new THREE.Vector3();
const cPrev = new THREE.Vector3();
const cV = new THREE.Vector3();
const cW = new THREE.Vector3();
const cS = new THREE.Vector3();
const cQ = new THREE.Quaternion();
const cQ2 = new THREE.Quaternion();
const cTurn = new THREE.Quaternion();
const cQuarter = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
const cM = new THREE.Matrix4();
const cInv = new THREE.Matrix4();

/** The spirit chains, alive. Each is a string of points in the world, the first at its wrist: every frame each point
    is drawn toward its place on a curve that slithers (a wave running down it to the head), the far ones more slowly
    than the near, and then set a link's length from the one before. Standing, the curve is the one above; on the move
    it gives way to a line streaming out behind (above you, in a fall). So a chain sways where you stand, swims after
    you as you run, and whips after a swung hand. All the links of both are one drawing, and the two heads another. */
function liveChains(root: THREE.Group, hands: THREE.Object3D[], color: string) {
  const n = CHAIN_LINKS;
  const links = new THREE.InstancedMesh(shape('chain-link', () => new THREE.TorusGeometry(0.085, 0.03, 6, 12).scale(1, 1.35, 1)), lit(color), hands.length * n);
  const heads = new THREE.InstancedMesh(shape('chain-head', () => new THREE.ConeGeometry(0.1, 0.36, 4).translate(0, 0.2, 0)), steel(), hands.length);
  for (const m of [links, heads]) {
    m.frustumCulled = false;
    m.castShadow = true;
    root.add(m);
  }
  const pts = hands.map(() => Array.from({ length: n + 1 }, () => new THREE.Vector3()));
  // (The cuff each hangs from.)
  const from: THREE.Object3D[] = [];
  let clock = 0;
  let fresh = true;
  const was = new THREE.Vector3();
  const vel = new THREE.Vector3();
  return {
    meshes: [links, heads] as THREE.Mesh[],
    update(dt: number) {
      clock += dt;
      root.updateWorldMatrix(true, false);
      const e = root.matrixWorld.elements;
      cX.set(e[0], e[1], e[2]).normalize();
      cY.set(e[4], e[5], e[6]).normalize();
      cZ.set(e[8], e[9], e[10]).normalize();
      cO.setFromMatrixPosition(root.matrixWorld);
      cInv.copy(root.matrixWorld).invert();
      // How fast you're going, and which way (eased: a stride isn't a change of course).
      if (fresh || was.distanceToSquared(cO) > 16) vel.set(0, 0, 0);
      else if (dt > 1e-4) vel.lerp(cV.subVectors(cO, was).divideScalar(dt), 1 - Math.exp(-dt * 7));
      was.copy(cO);
      const speed = vel.length();
      const go = Math.min(1, Math.max(0, (speed - 1.2) / 3.3));
      const stream = go * go * (3 - 2 * go);
      // (Behind you, and across that, level: what a streaming chain waves along.)
      if (speed > 0.01) cV.copy(vel).divideScalar(-speed);
      else cV.copy(cZ).negate();
      cW.set(cV.z, 0, -cV.x);
      if (cW.lengthSq() < 0.01) cW.copy(cX);
      cW.normalize();
      for (let c = 0; c < hands.length; c++) {
        const hand = hands[c];
        hand.updateWorldMatrix(true, false);
        (from[c] ??= hand.children[0]?.children[0]?.children[0] ?? hand).updateWorldMatrix(true, false);
        cH.setFromMatrixPosition(from[c].matrixWorld);
        const unit = hand.matrixWorld.getMaxScaleOnAxis();
        const seg = CHAIN_SEG * unit;
        // (Each to its own side: whichever side of you its hand is on.)
        const side = cT.subVectors(cH, cO).dot(cX) >= 0 ? 1 : -1;
        const p = pts[c];
        // (New, or you've been carried somewhere else in one go: laid out afresh, not dragged across the map.)
        const snap = fresh || p[0].distanceToSquared(cH) > 16 * unit * unit;
        // (Standing, it never lies under the ground; tipped over in a dive there's no ground to mind.)
        const floor = cY.y > 0.9 ? cO.y + 0.07 * unit : -Infinity;
        // (The curve dips to just clear of the ground, however high or low the hand is; no further than it can reach.)
        const dip = floor > -Infinity ? Math.min(-0.2, Math.max(-1.3, (-((cH.y - floor) / unit - 0.1) - 0.125 * CHAIN_REST[2][1]) / 0.75)) : CHAIN_REST[0][1];
        p[0].copy(cH);
        for (let i = 1; i <= n; i++) {
          const k = i / n;
          const a = 3 * (1 - k) * (1 - k) * k;
          const b = 3 * (1 - k) * k * k;
          const d = k * k * k;
          // The slither: a wave that runs down the chain to its head, wider the further along, and the head's slow sway.
          const ph = clock * 2.3 - k * 8.5 + c * 1.9;
          const w = 0.2 * Math.pow(k, 0.9);
          const out = a * CHAIN_REST[0][0] + b * CHAIN_REST[1][0] + d * CHAIN_REST[2][0] + w * Math.sin(ph);
          const up = (a + b) * dip + d * CHAIN_REST[2][1] + 0.08 * k * Math.sin(ph * 0.5 + 1.3) + 0.08 * k * k * Math.sin(clock * 1.1 + c * 2.4);
          const fwd = a * CHAIN_REST[0][2] + b * CHAIN_REST[1][2] + d * CHAIN_REST[2][2] + w * 0.6 * Math.cos(ph + 0.8);
          cT.copy(cH).addScaledVector(cX, side * out * unit).addScaledVector(cY, up * unit).addScaledVector(cZ, fwd * unit);
          if (stream > 0) {
            // Streaming: straight out behind, sagging a little, the wave across it quicker and wider.
            const far = k * n * seg * 0.92;
            const sway = 0.3 * k * unit * Math.sin(clock * 9 - k * 9 + c * 1.9);
            cD.copy(cH).addScaledVector(cV, far).addScaledVector(cW, sway + side * 0.25 * k * unit);
            cD.y -= far * 0.28 * (1 - Math.abs(cV.y));
            cT.lerp(cD, stream);
          }
          if (snap) p[i].copy(cT);
          else p[i].lerp(cT, 1 - Math.exp(-dt * (26 - 19 * k)));
          cD.subVectors(p[i], p[i - 1]);
          const len = cD.length();
          if (len > 1e-6) p[i].copy(p[i - 1]).addScaledVector(cD, seg / len);
          else p[i].copy(p[i - 1]).addScaledVector(cY, -seg);
          if (p[i].y < floor) {
            // On the ground it lies along it, still a link's length from the last (not bunched up where it came down).
            const dy = floor - p[i - 1].y;
            const flat = Math.sqrt(Math.max(0, seg * seg - dy * dy));
            const h = Math.hypot(cD.x, cD.z);
            if (h > 1e-6) p[i].set(p[i - 1].x + (cD.x / h) * flat, floor, p[i - 1].z + (cD.z / h) * flat);
            else p[i].set(p[i - 1].x + cZ.x * flat, floor, p[i - 1].z + cZ.z * flat);
          }
        }
        // The links, each turned to lie along its stretch of the chain and every other one a quarter turn about it. (The
        // turn is carried from link to link, each from the last, so none of them spins on the spot as the chain moves.)
        cS.setScalar(unit);
        for (let i = 0; i < n; i++) {
          cD.subVectors(p[i + 1], p[i]).normalize();
          if (i === 0) {
            const ref = Math.abs(cD.dot(cZ)) < 0.9 ? cZ : cX;
            cT.crossVectors(ref, cD).normalize();
            cM.makeBasis(cT, cD, cPrev.crossVectors(cT, cD));
            cQ.setFromRotationMatrix(cM);
          } else cQ.premultiply(cTurn.setFromUnitVectors(cPrev, cD));
          cPrev.copy(cD);
          cT.addVectors(p[i], p[i + 1]).multiplyScalar(0.5);
          cM.compose(cT, i % 2 ? cQ2.copy(cQ).multiply(cQuarter) : cQ, cS).premultiply(cInv);
          links.setMatrixAt(c * n + i, cM);
        }
        cM.compose(p[n], cQ, cS).premultiply(cInv);
        heads.setMatrixAt(c, cM);
      }
      links.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      if (dt > 0) fresh = false;
    },
  };
}

/** A war fan, open: paper leaves on dark ribs, a band of colour along its edge. Built up from its pivot. */
function fan(paper: string, band: string) {
  const g = new THREE.Group();
  const spread = 2.3;
  const leaf = new THREE.Mesh(shape('fan-leaf', () => new THREE.RingGeometry(0.22, 0.78, 18, 1, Math.PI / 2 - spread / 2, spread)), paint(paper, { side: THREE.DoubleSide, shininess: 20 }));
  const edge = new THREE.Mesh(shape('fan-edge', () => new THREE.RingGeometry(0.78, 0.9, 18, 1, Math.PI / 2 - spread / 2, spread)), paint(band, { side: THREE.DoubleSide, emissive: band, emissiveIntensity: 0.5 }));
  leaf.castShadow = edge.castShadow = true;
  g.add(leaf, edge);
  for (let i = 0; i < 6; i++) {
    const a = -spread / 2 + (i / 5) * spread;
    const rib = piece(shape('fan-rib', () => new THREE.BoxGeometry(0.03, 0.9, 0.03).translate(0, 0.45, 0)), dark());
    rib.rotation.z = -a;
    g.add(rib);
  }
  g.add(piece(shape('fan-pin', () => new THREE.SphereGeometry(0.06, 8, 6)), gold()));
  return g;
}

/** A drumstick: a stick with a head of felt. */
function mallet(band: string) {
  const g = new THREE.Group();
  g.add(
    piece(shape('mallet-stick', () => new THREE.CylinderGeometry(0.028, 0.036, 0.72, 10).translate(0, 0.24, 0)), wood()),
    piece(shape('mallet-head', () => new THREE.SphereGeometry(0.115, 14, 10).scale(1, 1.2, 1).translate(0, 0.62, 0)), shared('#f3ead2', 20)),
    piece(shape('mallet-band', () => new THREE.TorusGeometry(0.05, 0.022, 6, 14).rotateX(Math.PI / 2).translate(0, 0.49, 0)), shared(band, 90)),
  );
  return g;
}

/** A war drum: a barrel of lacquered wood with a skin stretched over each end, laced and studded, standing on its lower
    skin. In the figure's own units; its middle at 0. */
function drum(body: string, trim: string) {
  const g = new THREE.Group();
  const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28);
  g.add(
    piece(shape('drum-shell', () => lathe([[0.33, -0.2], [0.375, -0.1], [0.39, 0], [0.375, 0.1], [0.33, 0.2]])), shared(body, 110)),
    piece(shape('drum-skins', () => mergeGeometries([new THREE.CylinderGeometry(0.335, 0.335, 0.03, 28).translate(0, 0.205, 0), new THREE.CylinderGeometry(0.335, 0.335, 0.03, 28).translate(0, -0.205, 0)])!), shared('#f6e8c8', 25)),
    piece(shape('drum-hoops', () => mergeGeometries([0.185, -0.185].map((y) => new THREE.TorusGeometry(0.35, 0.03, 8, 28).rotateX(Math.PI / 2).translate(0, y, 0)))!), shared(trim, 110)),
    piece(shape('drum-mark', () => new THREE.RingGeometry(0.1, 0.17, 28).rotateX(-Math.PI / 2).translate(0, 0.223, 0)), shared(body, 60)),
  );
  const lace = piece(
    shape('drum-lace', () =>
      mergeGeometries(
        Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return new THREE.CylinderGeometry(0.011, 0.011, 0.37, 5).rotateX(i % 2 ? 0.3 : -0.3).translate(0, 0, 0.388).rotateY(a);
        }),
      )!,
    ),
    shared('#f6e8c8', 25),
  );
  g.add(lace);
  return g;
}

/** A round mirror for a shield: its face looks along +x. What it shows is a dawn that isn't there: sky, a bright line of
    horizon, and gold under it; and two bars of sheen across. */
function mirror(glass: string, trim: string) {
  const g = new THREE.Group();
  const face = shape(`mirror-face:${glass}`, () => {
    const geo = new THREE.SphereGeometry(0.66, 28, 18).scale(0.12, 1, 1);
    const p = geo.getAttribute('position');
    const col = new Float32Array(p.count * 3);
    const stops: [number, string][] = [[-1, '#b06a3c'], [-0.35, '#ffc46a'], [-0.08, '#fff3cf'], [0.05, '#ffffff'], [0.35, glass], [1, '#4f8fd8']];
    const c = new THREE.Color();
    const d = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 0.66;
      let k = 0;
      while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
      c.set(stops[k][1]).lerp(d.set(stops[k + 1][1]), Math.max(0, Math.min(1, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))));
      c.toArray(col, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  });
  const key = 'mirror-glass';
  let mat = paints.get(key);
  if (!mat) paints.set(key, (mat = paint('#ffffff', { shininess: 160, specular: '#ffffff', emissive: '#8a93a0', emissiveIntensity: 0.35, vertexColors: true })));
  const sheen = piece(
    shape('mirror-sheen', () =>
      mergeGeometries(
        [[-0.12, 0.13, 0.8], [0.12, 0.05, 0.86]].map(([z, w, h]) => new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2).translate(0.085, 0, z).rotateX(-0.6)),
      )!,
    ),
    glow('#ffffff'),
  );
  sheen.castShadow = false;
  g.add(
    piece(face, mat, 0.3, 0.1, 0),
    sheen,
    piece(shape('mirror-rim', () => new THREE.TorusGeometry(0.66, 0.065, 10, 32).rotateY(Math.PI / 2)), shared(trim, 120), 0.3, 0.1, 0),
    piece(
      shape('mirror-rays', () =>
        mergeGeometries(Array.from({ length: 12 }, (_, i) => new THREE.ConeGeometry(0.055, i % 2 ? 0.14 : 0.22, 6).translate(0, 0.77, 0).rotateX((i / 12) * Math.PI * 2)))!,
      ),
      shared(trim, 120),
      0.28,
      0.1,
      0,
    ),
  );
  sheen.position.set(0.3, 0.1, 0);
  return g;
}

/** Where the threads are tied to a puppeteer's cross, in its own space, and how long each is. */
const THREADS: [number, number, number][] = [[-0.28, 0, 0.62], [0.28, 0, 0.54], [0.12, 0.23, 0.7], [0.12, -0.23, 0.66], [0, 0, 0.46]];
/** The pieces each thread is made of. */
const THREAD_BITS = 6;
/** A puppeteer's cross: two bars of wood lying flat across the hand (in x and y). The threads are alive (see
    liveThreads). */
function crossbar(timber: string) {
  const g = new THREE.Group();
  g.add(piece(shape('cross-bars', () => mergeGeometries([new RoundedBoxGeometry(0.62, 0.075, 0.06, 2, 0.025), new RoundedBoxGeometry(0.075, 0.5, 0.06, 2, 0.025).translate(0.12, 0, 0)])!), shared(timber, 60)));
  return g;
}

/** The threads that hang from a puppeteer's crosses, a bead of light on the end of each. Every one is a string of points
    in the world, the first tied to its cross and the rest falling freely, each held to its distance from the one before:
    so they hang straight down however the hand is turned, swing as you walk, trail as you run and whip round after a
    blow. They lie against you and on the ground, and go through neither. */
function liveThreads(root: THREE.Group, crosses: THREE.Object3D[], color: string) {
  const each = THREADS.length;
  const n = THREAD_BITS;
  const lines = new THREE.InstancedMesh(shape('thread-bit', () => new THREE.CylinderGeometry(0.01, 0.01, 1, 5)), glow(color), crosses.length * each * n);
  const beads = new THREE.InstancedMesh(shape('thread-bead', () => new THREE.SphereGeometry(0.034, 8, 6)), glow('#ffffff'), crosses.length * each);
  for (const m of [lines, beads]) {
    m.frustumCulled = false;
    root.add(m);
  }
  const strands = crosses.flatMap((cross) => THREADS.map(([x, y, long]) => ({ cross, x, y, long, p: Array.from({ length: n + 1 }, () => new THREE.Vector3()), o: Array.from({ length: n + 1 }, () => new THREE.Vector3()), tied: new THREE.Vector3() })));
  let fresh = true;
  return {
    meshes: [lines, beads] as THREE.Mesh[],
    update(dt: number) {
      const shown = crosses[0].visible;
      lines.visible = beads.visible = shown;
      if (!shown) {
        fresh = true;
        return;
      }
      root.updateWorldMatrix(true, false);
      const e = root.matrixWorld.elements;
      const unit = Math.hypot(e[4], e[5], e[6]);
      const upright = e[5] / unit > 0.9;
      cO.setFromMatrixPosition(root.matrixWorld);
      cInv.copy(root.matrixWorld).invert();
      for (const c of crosses) c.updateWorldMatrix(true, false);
      // (In short steps, all of a length: a slow frame mustn't make them stiffer or wilder than a quick one.)
      const steps = Math.min(5, Math.ceil(dt * 120 - 0.01));
      const h = steps ? Math.min(dt, 0.05) / steps : 0;
      let i = 0;
      strands.forEach((s, j) => {
        cH.set(s.x, s.y, 0).applyMatrix4(s.cross.matrixWorld);
        const seg = (s.long * s.cross.matrixWorld.getMaxScaleOnAxis()) / n;
        const p = s.p;
        const o = s.o;
        // (New, or carried somewhere else in one go: hung afresh, not dragged across the map.)
        if (fresh || s.tied.distanceToSquared(cH) > 9 * unit * unit) {
          for (let k = 0; k <= n; k++) o[k].copy(p[k].set(cH.x, cH.y - seg * k, cH.z));
          s.tied.copy(cH);
        }
        for (let q = 1; q <= steps; q++) {
          p[0].lerpVectors(s.tied, cH, q / steps);
          const drag = Math.exp(-h * 3.5);
          // (Partly carried along with the hand they're tied to, and up and down nearly all the way: they swing after it, but
          // aren't flung about by every step, nor thrown up over it by a jump.)
          cV.subVectors(cH, s.tied).divideScalar(steps);
          cV.set(cV.x * 0.6, cV.y * 0.93, cV.z * 0.6);
          for (let k = 1; k <= n; k++) {
            cT.copy(p[k]);
            // (And no faster than a thread flicks: a sharp turn doesn't send them over the top.)
            p[k].addScaledVector(cD.subVectors(p[k], o[k]).clampLength(0, 3.2 * unit * h), drag).add(cV);
            p[k].y -= 17 * unit * h * h;
            o[k].copy(cT).add(cV);
          }
          // (A thread under a weight bends in a curve: any crinkle is drawn out of it.)
          for (let k = 1; k < n; k++) p[k].lerp(cT.addVectors(p[k - 1], p[k + 1]).multiplyScalar(0.5), Math.min(0.5, h * 30));
          for (let it = 0; it < 6; it++) {
            for (let k = 1; k <= n; k++) {
              cD.subVectors(p[k], p[k - 1]);
              const len = cD.length();
              // (Slack is let be; only a stretch is drawn in: it's thread, not wire. The bead is the heavy end.)
              if (len <= seg || len < 1e-6) continue;
              const over = (len - seg) / len;
              if (k === 1) p[1].addScaledVector(cD, -over);
              else {
                const w = k === n ? 0.3 : 0.5;
                p[k].addScaledVector(cD, -over * w);
                p[k - 1].addScaledVector(cD, over * (1 - w));
              }
            }
          }
          if (upright)
            for (let k = 1; k <= n; k++) {
              // Round your legs and coat, and on the ground.
              const dx = p[k].x - cO.x;
              const dz = p[k].z - cO.z;
              const r = Math.hypot(dx, dz);
              const up = (p[k].y - cO.y) / unit;
              const girth = (up < 1.3 ? 0.36 : 0) * unit;
              if (up > 0 && r < girth && r > 1e-4) {
                p[k].x = cO.x + (dx / r) * girth;
                p[k].z = cO.z + (dz / r) * girth;
              }
              if (up < 0.04) p[k].y = cO.y + 0.04 * unit;
            }
        }
        // (Whatever stretch is left is taken up from the cross down, so that a hard swing never pulls one long.)
        p[0].copy(cH);
        for (let k = 1; k <= n; k++) {
          cD.subVectors(p[k], p[k - 1]);
          const len = cD.length();
          if (len > seg * 1.02) p[k].copy(p[k - 1]).addScaledVector(cD, (seg * 1.02) / len);
        }
        s.tied.copy(cH);
        for (let k = 0; k < n; k++) {
          cD.subVectors(p[k + 1], p[k]);
          const len = Math.max(1e-4, cD.length());
          cQ.setFromUnitVectors(cPrev.set(0, 1, 0), cD.divideScalar(len));
          cM.compose(cT.addVectors(p[k], p[k + 1]).multiplyScalar(0.5), cQ, cS.set(unit, len, unit)).premultiply(cInv);
          lines.setMatrixAt(i++, cM);
        }
        cM.compose(p[n], cQ, cS.setScalar(unit)).premultiply(cInv);
        beads.setMatrixAt(j, cM);
      });
      lines.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
      fresh = false;
    },
  };
}

/** Where a slung drum hangs, from between the shoulders (up, forward), and how its top is tipped toward you. */
const SLUNG = { up: -0.62, on: 0.46, tip: -0.22 };
/** A drum slung before the waist: it rides with the trunk, jumps when it's struck, and settles. */
function slungDrum(root: THREE.Group, body: THREE.Object3D, d: THREE.Group, size = 1) {
  const r = body.getObjectByName('upperarmr');
  const l = body.getObjectByName('upperarml');
  if (!r || !l) return null;
  root.add(d);
  d.scale.setScalar(size);
  let hit = 0;
  let v = 0;
  return {
    beat() {
      v = -2.2;
    },
    update(dt: number) {
      root.updateWorldMatrix(true, false);
      gInv.copy(root.matrixWorld).invert();
      r.updateWorldMatrix(true, false);
      l.updateWorldMatrix(true, false);
      gS.setFromMatrixPosition(r.matrixWorld).add(gE.setFromMatrixPosition(l.matrixWorld)).multiplyScalar(0.5).applyMatrix4(gInv);
      v += (-hit * 420 - v * 16) * Math.min(dt, 0.04);
      hit += v * Math.min(dt, 0.04);
      d.position.set(gS.x, gS.y + SLUNG.up + hit, gS.z + SLUNG.on * (0.35 + 0.65 * size));
      d.rotation.x = SLUNG.tip + hit * 1.6;
    },
  };
}

/** A hand of paper seals, fanned like cards: each a slip of paper with a mark inked down it. */
function tags(paper: string, ink: string) {
  const g = new THREE.Group();
  const slip = shape('tag-slip', () => new THREE.PlaneGeometry(0.2, 0.56).translate(0, 0.36, 0));
  const mark = shape('tag-mark', () => new THREE.PlaneGeometry(0.07, 0.4).translate(0, 0.36, 0.004));
  const paperMat = paint(paper, { side: THREE.DoubleSide, shininess: 10 });
  const inkMat = paint(ink, { side: THREE.DoubleSide, emissive: ink, emissiveIntensity: 0.9 });
  for (let i = -1; i <= 1; i++) {
    const t = new THREE.Group();
    const back = new THREE.Mesh(mark, inkMat);
    back.rotation.y = Math.PI;
    t.add(new THREE.Mesh(slip, paperMat), new THREE.Mesh(mark, inkMat), back);
    t.rotation.z = -i * 0.36;
    t.position.z = i * 0.012;
    g.add(t);
  }
  return g;
}

/** A shoulder cannon: a long tube with a flared mouth and a vent behind, banded, its bore lit, a grip under it for the
    hand. Built as it's carried (see shoulderGun): along +z, the way you face, with +y up and its power cell on the
    outer side; it lies on the shoulder where z is 0. In the figure's own units, not a hand's. */
function cannon(body: string, trim: string, glowColor: string) {
  const g = new THREE.Group();
  const along = (geo: THREE.BufferGeometry, z: number) => geo.rotateX(Math.PI / 2).translate(0, 0, z);
  // (Some of these shapes list their corners and some don't: all made the same, to be joined.)
  const join = (geos: THREE.BufferGeometry[]) => mergeGeometries(geos.map((geo) => (geo.index ? geo.toNonIndexed() : geo)))!;
  const tube = shape('cannon-tube', () =>
    join([
      along(new THREE.CylinderGeometry(0.15, 0.16, 1.6, 16), 0.27),
      along(new THREE.CylinderGeometry(0.155, 0.22, 0.2, 16), -0.6),
      new RoundedBoxGeometry(0.2, 0.07, 0.3, 2, 0.03).translate(0, -0.17, 0),
    ]),
  );
  const fittings = shape('cannon-fittings', () =>
    join([
      along(new THREE.CylinderGeometry(0.21, 0.165, 0.17, 16), 1.12),
      ...[-0.38, 0.2, 0.72].map((z) => new THREE.TorusGeometry(0.165, 0.035, 8, 20).translate(0, 0, z)),
      new THREE.CylinderGeometry(0.035, 0.03, 0.2, 8).translate(0, -0.24, 0.26),
      new THREE.BoxGeometry(0.03, 0.09, 0.03).translate(0, 0.2, 0.72),
    ]),
  );
  const bore = piece(shape('cannon-bore', () => along(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), 1.2)), glow(glowColor));
  bore.castShadow = false;
  g.add(piece(tube, shared(body, 100)), piece(fittings, shared(trim, 110)), bore, piece(shape('cannon-cell', () => new THREE.SphereGeometry(0.09, 12, 8)), lit(glowColor), -0.17, 0.03, 0.2));
  // (Where the hand closes on the grip.)
  const grip = new THREE.Object3D();
  grip.position.set(0, -0.27, 0.26);
  g.add(grip);
  return { g, grip };
}

/** Where a shoulder cannon lies, from the shoulder joint (out to the right, up, forward), and how its mouth is tipped up. */
const GUN_AT = new THREE.Vector3(-0.27, 0.26, 0);
const GUN_PITCH = 0.05;
/** And at rest: down at the hip, its mouth a little low. */
const GUN_HIP = new THREE.Vector3(-0.22, -0.5, 0.1);
const GUN_LOW = -0.12;
const gS = new THREE.Vector3();
const gE = new THREE.Vector3();
const gW = new THREE.Vector3();
const gG = new THREE.Vector3();
const gD = new THREE.Vector3();
const gP = new THREE.Vector3();
const gInv = new THREE.Matrix4();

/** A cannon carried on the right shoulder. It isn't in the hand (a fist points at the ground, and so would the cannon):
    it lies on the shoulder, wherever the body's movement takes that, always pointing the way you face, and the right
    arm is bent to bring its hand to the grip under the barrel whatever the rest of the body is doing. Fired, it kicks
    back and up. */
function shoulderGun(root: THREE.Group, body: THREE.Object3D, gun: THREE.Group, grip: THREE.Object3D, size = 1) {
  const upper = body.getObjectByName('upperarmr');
  const lower = body.getObjectByName('lowerarmr');
  const wrist = body.getObjectByName('wristr');
  if (!upper || !lower || !wrist) return null;
  root.add(gun);
  gun.scale.setScalar(size);
  let kick = 0;
  let wait = -1;
  let up = 0;
  let calm = 1;
  return {
    /** Fired: the kick comes after this long (when the shot leaves). */
    kick(delay: number) {
      wait = delay;
    },
    /** `free`: not firing, nor anything else: let down to the hip. */
    update(dt: number, free: boolean) {
      calm = free ? calm + dt : 0;
      up += ((calm > 0.9 ? 0 : 1) - up) * Math.min(1, dt * (calm > 0.9 ? 6 : 26));
      if (dt === 0) up = free ? 0 : 1;
      const k = up * up * (3 - 2 * up);
      if (wait >= 0 && (wait -= dt) < 0) kick = 1;
      kick *= Math.exp(-dt * 6);
      root.updateWorldMatrix(true, false);
      gInv.copy(root.matrixWorld).invert();
      upper.updateWorldMatrix(true, true);
      gS.setFromMatrixPosition(upper.matrixWorld);
      gun.position.copy(gS).applyMatrix4(gInv).add(gE.lerpVectors(GUN_HIP, GUN_AT, k).multiplyScalar(0.3 + 0.7 * size));
      gun.position.z -= 0.22 * kick;
      gun.rotation.x = -(GUN_LOW + (GUN_PITCH - GUN_LOW) * k + 0.16 * kick);
      gun.updateMatrix();
      // The arm: shoulder to elbow to wrist, the wrist at the grip and the elbow down and a little out.
      gG.copy(grip.position).applyMatrix4(gun.matrix).applyMatrix4(root.matrixWorld);
      gE.setFromMatrixPosition(lower.matrixWorld);
      gW.setFromMatrixPosition(wrist.matrixWorld);
      const l1 = gE.distanceTo(gS);
      const l2 = gW.distanceTo(gE);
      gD.subVectors(gG, gS);
      const far = gD.length();
      if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) return;
      gD.divideScalar(far);
      const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, far));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const e = root.matrixWorld.elements;
      gP.set(-e[4] - 0.5 * e[0] - 0.3 * e[8], -e[5] - 0.5 * e[1] - 0.3 * e[9], -e[6] - 0.5 * e[2] - 0.3 * e[10]);
      gP.addScaledVector(gD, -gP.dot(gD)).normalize();
      gP.multiplyScalar(h).addScaledVector(gD, a).add(gS); // (the elbow)
      aimBone(upper, gS, gE, gP);
      upper.updateWorldMatrix(false, true);
      gE.setFromMatrixPosition(lower.matrixWorld);
      gW.setFromMatrixPosition(wrist.matrixWorld);
      aimBone(lower, gE, gW, gG);
    },
  };
}

/** A bow in the left hand. Hanging at your side it lies level along the leg, limbs fore and aft (along the thumb);
    held out to shoot, when the fist is palm-down, it is turned in the hand to stand upright, its belly the way the fist
    points and its string back toward the archer. As the pack hangs it, it would lie along the arm like a lance. (A left
    hand's own x runs back up the arm, its y out of the thumb, its z out of the back of the hand.) */
/** A shield's face, out from the back of the left hand. */
const FACE_OUT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
const HALF_TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
const BOW_REST = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
const BOW_AIM = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));

const kS = new THREE.Vector3();
const kE = new THREE.Vector3();
const kW = new THREE.Vector3();
const kG = new THREE.Vector3();
const kD = new THREE.Vector3();
const kP = new THREE.Vector3();
const kA = new THREE.Vector3();
const kB = new THREE.Vector3();
const kX = new THREE.Vector3();
const kY = new THREE.Vector3();
const kZ = new THREE.Vector3();
const kDir = new THREE.Vector3();
const kQ = new THREE.Quaternion();
const kQw = new THREE.Quaternion();
const kQp = new THREE.Quaternion();
const kM = new THREE.Matrix4();

/** Turn a bone (about its own joint, at `from`) so that what was toward `cur` is toward `want`: all in the world. */
function aimBone(bone: THREE.Object3D, from: THREE.Vector3, cur: THREE.Vector3, want: THREE.Vector3) {
  kA.subVectors(cur, from).normalize();
  kB.subVectors(want, from).normalize();
  kQ.setFromUnitVectors(kA, kB);
  bone.getWorldQuaternion(kQw).premultiply(kQ);
  bone.parent!.getWorldQuaternion(kQp);
  bone.quaternion.copy(kQp.invert().multiply(kQw));
}

/** Where the right hand takes the shaft of a scythe carried across the shoulders, from the right shoulder's joint
    (toward the other shoulder, up, forward), and the way the shaft runs from there (the same three). */
const CARRY_GRIP = [-0.36, 0.018, -0.143];
const CARRY_RUN = [1, 0.16, -0.13];
/** And how far the shaft is let slip through that hand toward its foot, so that most of it and all of the blade stand
    out past the other shoulder. */
const CARRY_SLIP = 0.62;

/** A scythe at rest, carried the way a reaper carries one: across the back of the shoulders, the right hand up on its
    shaft, the blade hanging down past the other shoulder. It rides on the shoulders whatever the body is doing (the
    right arm is bent to it after the clips have had their say), comes down into the hands for a blow or a cast, and
    goes back up a moment after the last one. */
function backCarry(root: THREE.Group, body: THREE.Object3D, holder: THREE.Group, slot: THREE.Object3D) {
  const upper = body.getObjectByName('upperarmr');
  const lower = body.getObjectByName('lowerarmr');
  const hand = body.getObjectByName('handr');
  const other = body.getObjectByName('upperarml');
  if (!upper || !lower || !hand || !other) return null;
  const inHand = holder.quaternion.clone();
  const scythe = holder.children[0];
  const was = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()];
  const bones = [upper, lower, hand];
  let on = 1;
  let idle = 1;
  return {
    update(dt: number, acting: boolean) {
      idle = acting ? 0 : idle + dt;
      const want = idle > 0.3 ? 1 : 0;
      // (Up again by degrees; and off them in a tenth of a second, and not in the one frame.)
      on = want ? on + (1 - on) * Math.min(1, dt * 8) : Math.max(0, on - dt * 10);
      const k = on * on * (3 - 2 * on);
      scythe.position.y = CARRY_SLIP * k;
      if (on < 0.002) {
        holder.quaternion.copy(inHand);
        return;
      }
      root.updateWorldMatrix(true, false);
      upper.updateWorldMatrix(true, true);
      other.updateWorldMatrix(true, false);
      for (let i = 0; i < 3; i++) was[i].copy(bones[i].quaternion);
      const e = root.matrixWorld.elements;
      kY.set(e[4], e[5], e[6]);
      const unit = kY.length();
      kY.divideScalar(unit);
      kZ.set(e[8], e[9], e[10]).normalize();
      // (Across the shoulders, right to left, as they are this moment: it turns and tips with them.)
      kS.setFromMatrixPosition(upper.matrixWorld);
      kX.setFromMatrixPosition(other.matrixWorld).sub(kS).normalize();
      kDir.set(0, 0, 0).addScaledVector(kX, CARRY_RUN[0]).addScaledVector(kY, CARRY_RUN[1]).addScaledVector(kZ, CARRY_RUN[2]).normalize();
      kG.copy(kS).addScaledVector(kX, CARRY_GRIP[0] * unit).addScaledVector(kY, CARRY_GRIP[1] * unit).addScaledVector(kZ, CARRY_GRIP[2] * unit);
      // The arm: shoulder to elbow to hand, the hand at that place on the shaft and the elbow down and out. (Twice:
      // closing the fist about the shaft moves the palm, which the second go allows for. Left at one, the shaft sat a
      // hand's breadth forward of where it was meant to, through the back of the neck.)
      for (let pass = 0; pass < 2; pass++) {
        kE.setFromMatrixPosition(lower.matrixWorld);
        kW.setFromMatrixPosition(slot.matrixWorld);
        const l1 = kE.distanceTo(kS);
        const l2 = kW.distanceTo(kE);
        kD.subVectors(kG, kS);
        const far = kD.length();
        if (far < 1e-5 || l1 < 1e-5 || l2 < 1e-5) break;
        kD.divideScalar(far);
        const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, far));
        const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
        kP.set(0, 0, 0).addScaledVector(kY, -1).addScaledVector(kX, -0.75).addScaledVector(kZ, 0.3);
        kP.addScaledVector(kD, -kP.dot(kD)).normalize();
        kP.multiplyScalar(h).addScaledVector(kD, a).add(kS); // (the elbow)
        aimBone(upper, kS, kE, kP);
        upper.updateWorldMatrix(false, true);
        kE.setFromMatrixPosition(lower.matrixWorld);
        kW.setFromMatrixPosition(slot.matrixWorld);
        aimBone(lower, kE, kW, kG);
        lower.updateWorldMatrix(false, true);
        // (And the fist closed about the shaft: the thumb's way along it.)
        kE.setFromMatrixPosition(hand.matrixWorld);
        kW.setFromMatrixColumn(slot.matrixWorld, 1).normalize().add(kE);
        aimBone(hand, kE, kW, kP.copy(kE).add(kDir));
        hand.updateWorldMatrix(false, true);
      }
      for (let i = 0; i < 3; i++) {
        kQ.copy(bones[i].quaternion);
        bones[i].quaternion.copy(was[i]).slerp(kQ, k);
      }
      upper.updateWorldMatrix(false, true);
      // The scythe: its shaft along that line through the hand, its blade turned to hang down.
      kB.copy(kY).multiplyScalar(-1).addScaledVector(kZ, -0.25);
      kB.addScaledVector(kDir, -kB.dot(kDir)).normalize();
      kA.copy(kB).multiplyScalar(-1);
      kM.makeBasis(kA, kDir, kP.crossVectors(kA, kDir));
      kQ.setFromRotationMatrix(kM);
      slot.getWorldQuaternion(kQp);
      holder.quaternion.copy(inHand).slerp(kQp.invert().multiply(kQ), k);
    },
  };
}

interface Held {
  /** What turns about a staff's head. */
  spin?: { o: THREE.Object3D; rate: number; bob?: number }[];
  right?: THREE.Object3D;
  left?: THREE.Object3D;
  upright?: boolean;
  /** From the weapons pack: hung on the hand as its maker meant. */
  packed?: boolean;
  tip?: THREE.Mesh;
  tipHalo?: THREE.Mesh;
  blade?: THREE.Group;
  names?: THREE.Object3D[];
  /** The lights up the back of the Tenth Step's blade (see stairarms.ts). */
  steps?: THREE.Mesh;
  /** Spirit chains: the colour of the live chain that hangs from each hand. */
  chains?: string;
  /** A flail: the place at the top of the haft that its chain hangs from. */
  flail?: THREE.Object3D;
  /** A throwing ring: the piece that leaves the hand. */
  ring?: THREE.Group;
  /** A puppeteer's crosses: the colour of the threads that hang from them. */
  threads?: string;
  /** A spear: the piece that's driven through the hands in a thrust. */
  thrust?: THREE.Object3D;
  /** How what's in the left hand is turned there, if not as its maker hung it, and how while it's shot (a bow). */
  leftTurn?: THREE.Quaternion;
  leftAim?: THREE.Quaternion;
  /** A scythe: carried across the back of the shoulders when it isn't being swung (see backCarry). */
  across?: boolean;
  /** Where it burns (see Character.aura). */
  aura?: THREE.Object3D[];
  /** A cannon, carried on the shoulder and not in a hand, and where its grip is. */
  shoulder?: { g: THREE.Group; grip: THREE.Object3D };
  /** A drum, slung before the waist. */
  slung?: THREE.Group;
}

function armsFor(opts: CharacterOpts): Held | null {
  const tint = opts.tip ?? '#ffffff';
  switch (opts.weapon) {
    case 'scythe':
    {
      if (opts.staff === 'longshadow') {
        const dusk = longShadow(opts.blade ?? tint, opts.trim ?? '#c08a3e');
        const at = DUSK_AT.map(([x, y]) => new THREE.Object3D().translateX(x).translateY(y));
        dusk.add(...at);
        return { right: dusk, packed: true, across: true, aura: at };
      }
      const scythe = packed('scythe', tint, 1.25);
      // (It burns along the blade's edge, out to its point.)
      const aura = [[-0.2, 1.2], [-0.5, 1.22], [-0.8, 1.15], [-1.08, 1.03], [-1.33, 0.91], [0.05, 0.75], [0.05, 0.2]].map(([x, y]) => new THREE.Object3D().translateX(x).translateY(y));
      scythe?.add(...aura);
      return { right: scythe, packed: true, across: true, aura: scythe ? aura : undefined };
    }
    case 'gauntlets':
      // (The left one turned about like the right: as its maker hangs it on this hand, its cuff faces forward.)
      return { right: packed('fistR', tint, 1.5), left: packed('fistL', tint, 1.5), packed: true, leftTurn: HALF_TURN };
    case 'bow':
      return { left: packed('bow', tint, 1.3), packed: true, leftTurn: BOW_REST, leftAim: BOW_AIM };
    case 'spear': {
      if (opts.staff === 'tenthstep') {
        const { g, steps } = tenthStep(opts.blade ?? tint, opts.trim ?? '#e6b84a');
        return { right: g, thrust: g, packed: true, steps };
      }
      const spear = packed('spear', tint, 1.15);
      return { right: spear, thrust: spear, packed: true };
    }
    case 'daggers':
      return { right: packed('dagger', tint, 1.25), left: packed('dagger', tint, 1.25), packed: true };
    case 'hammer':
      return { right: packed('hammerGreat', tint, 1.3), packed: true };
    case 'axe':
      return { right: frostAxe(opts.blade ?? '#bdf0ff', opts.trim ?? '#7b1f2b'), packed: true };
    case 'flail': {
      const { g, tip } = flailHaft(opts.trim ?? '#7d1f1a');
      return { right: g, packed: true, flail: tip };
    }
    case 'ring': {
      const { g, ring } = ringInHand(opts.blade ?? '#9dea4e');
      return { right: g, packed: true, ring };
    }
    case 'chains':
      return { right: cuff(-1), left: cuff(1), chains: opts.blade ?? tint };
    case 'fans':
      return { right: fan(opts.blade ?? '#e9fff6', opts.trim ?? tint), left: fan(opts.blade ?? '#e9fff6', opts.trim ?? tint), packed: true };
    case 'talismans':
      return { right: tags(opts.blade ?? '#f3ead2', opts.trim ?? tint), packed: true };
    case 'cannon':
      return { shoulder: cannon(opts.blade ?? '#3a4a6a', opts.trim ?? '#ffe27a', tint) };
    case 'drum':
      return { right: mallet(opts.trim ?? tint), left: mallet(opts.trim ?? tint), slung: drum(opts.blade ?? '#8e2b1f', opts.trim ?? '#e8b64a'), packed: true };
    case 'mirror':
      return { left: mirror(opts.blade ?? '#cfeaff', opts.trim ?? '#e8b64a'), packed: true, leftTurn: FACE_OUT };
    case 'strings':
      return { right: crossbar(opts.blade ?? '#6e4326'), left: crossbar(opts.blade ?? '#6e4326'), threads: opts.trim ?? '#ff5d8f', packed: true };
  }
  return null;
}

function weaponsFor(kind: CharacterKind, opts: CharacterOpts): Held {
  switch (kind) {
    case 'mage': {
      if (opts.weapon === 'none') return {};
      if (opts.weapon === 'sword') {
        const { hilt, blade, names } = makeHilt(opts.blade ?? '#4fd8ff', opts.demon, opts.staff === 'ninecrown');
        return { right: hilt, blade, names };
      }
      const arms = armsFor(opts);
      if (arms) return arms;
      const s = makeStaff(opts.staff ?? 'oakstaff', opts.tip ?? '#9ad8ff');
      return { right: s.g, upright: true, tip: s.tip, tipHalo: s.halo, spin: s.spin };
    }
    case 'boneMage': {
      const s = staff('#7dff9a');
      return { right: s.g, upright: true, tip: s.tip, tipHalo: s.halo };
    }
    case 'warMage': {
      const s = staff('#ff8fae');
      return { right: s.g, upright: true, tip: s.tip, tipHalo: s.halo };
    }
    case 'knight':
      return { right: sword(), left: shield(opts.dye ?? '#3f7fe0') };
    case 'champion':
      if (opts.staff === 'holdfast') {
        const { g, tip } = flailHaft('#7d1f1a');
        return { right: g, flail: tip };
      }
      return { right: opts.staff === 'winterkeep' ? frostAxe('#bdf0ff', '#7b1f2b') : axe(true) };
    case 'archer':
      return { right: crossbow() };
    case 'minion':
      return { right: sword() };
    case 'warlord':
      return { right: axe(true, '#9aa3b5'), left: shield('#3a3348') };
  }
}
