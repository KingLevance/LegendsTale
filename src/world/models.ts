/* Loads the 3D models (KayKit by Kay Lousberg, CC0: see assets/models/CREDITS.md; packed by scripts/pack-models.mjs). Works
   the same on a phone as on the web: the file's bytes are read straight from the bundle, and its texture (a JPEG) is
   decoded here in JavaScript, because a phone's 3D view has no image decoder. Each model loads once and is shared. */
import { Asset } from 'expo-asset';
import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { Platform } from 'react-native';
import * as THREE from 'three';
import { GLTF, GLTFLoader, GLTFLoaderPlugin, GLTFParser } from 'three/addons/loaders/GLTFLoader.js';
import { unpack, type Picture } from './jpeg';
import { nameOf, PART, Pictures, type Shelf } from './shelf';
import { cutOver, isTwin, TWINS, type TwinName } from './twin';
import { widen } from './widen';

/* eslint-disable @typescript-eslint/no-require-imports */
export const MODEL_FILES = {
  mage: require('../../assets/models/a_mage.glb'),
  // (A plain body, made whole with its own build and its own fingers, to dress: see MADE_WHOLE in characters.ts.)
  mannequin: require('../../assets/models/a_mannequin.glb'),
  // (...and a woman's, which is hers all through: her own build, face and hands, and clothes cut to them.)
  mannequinF: require('../../assets/models/a_mannequin_f.glb'),
  // (...and how to cut his clothes for her, and hers for him: see twin.ts.)
  twins: require('../../assets/models/twins.glb'),
  // (...and both again with half as much to draw, for whoever's about: they've no performances in them, and use those of the others.)
  mannequinLite: require('../../assets/models/a_mannequin_lite.glb'),
  mannequinFLite: require('../../assets/models/a_mannequin_f_lite.glb'),
  // (...and in clothes of their own: who each is for is in scene.ts.)
  // (...and an army's, which are lighter again, with hardly a joint more than they need: see RANKS in characters.ts.)
  menKnight: require('../../assets/models/s_knight.glb'),
  menBlack: require('../../assets/models/s_black.glb'),
  menHooded: require('../../assets/models/s_hooded.glb'),
  menBarb: require('../../assets/models/s_barb.glb'),
  menRogue: require('../../assets/models/s_rogue.glb'),
  menRanger: require('../../assets/models/s_ranger.glb'),
  menPaladin: require('../../assets/models/s_paladin.glb'),
  menOrc: require('../../assets/models/s_orc.glb'),
  bigOrc: require('../../assets/models/big_orc.glb'),
  bigWarchief: require('../../assets/models/big_warchief.glb'),
  bigSnowchief: require('../../assets/models/big_snowchief.glb'),
  bigKarrow: require('../../assets/models/big_karrow.glb'),
  menMage: require('../../assets/models/s_mage.glb'),
  suitRook: require('../../assets/models/o_rook.glb'),
  suitKing: require('../../assets/models/o_king.glb'),
  suitLorne: require('../../assets/models/o_lorne.glb'),
  suitVale: require('../../assets/models/o_vale.glb'),
  suitLoom: require('../../assets/models/o_loom.glb'),
  suitTowns: require('../../assets/models/o_towns.glb'),
  suitVenn: require('../../assets/models/o_venn.glb'),
  suitTuck: require('../../assets/models/o_tuck.glb'),
  suitReed: require('../../assets/models/o_reed.glb'),
  suitMaster: require('../../assets/models/o_master.glb'),
  // (Three of those again, on somebody a good deal older.)
  suitHob: require('../../assets/models/o_hob.glb'),
  suitKeeperOld: require('../../assets/models/o_keeperold.glb'),
  suitTeacherOld: require('../../assets/models/o_teacherold.glb'),
  suitRanger: require('../../assets/models/o_ranger.glb'),
  suitKnight: require('../../assets/models/o_knight.glb'),
  suitDuelist: require('../../assets/models/o_duelist.glb'),
  suitWitch: require('../../assets/models/o_witch.glb'),
  suitWayfarer: require('../../assets/models/o_wayfarer.glb'),
  suitNinja: require('../../assets/models/o_ninja.glb'),
  suitCorsair: require('../../assets/models/o_corsair.glb'),
  suitHighwayman: require('../../assets/models/o_highwayman.glb'),
  suitSandblade: require('../../assets/models/o_sandblade.glb'),
  suitStormWitch: require('../../assets/models/o_stormwitch.glb'),
  suitCleric: require('../../assets/models/o_cleric.glb'),
  suitMagpie: require('../../assets/models/o_magpie.glb'),
  suitTidecaller: require('../../assets/models/o_tidecaller.glb'),
  suitMoondancer: require('../../assets/models/o_moondancer.glb'),
  suitThicket: require('../../assets/models/o_thicket.glb'),
  suitLorekeeper: require('../../assets/models/o_lorekeeper.glb'),
  suitRoseKnight: require('../../assets/models/o_roseknight.glb'),
  suitDruid: require('../../assets/models/o_druid.glb'),
  suitGalerunner: require('../../assets/models/o_galerunner.glb'),
  suitSeraph: require('../../assets/models/o_seraph.glb'),
  suitPaladin: require('../../assets/models/o_paladin.glb'),
  suitVampire: require('../../assets/models/o_vampire.glb'),
  suitBlackIron: require('../../assets/models/o_blackiron.glb'),
  suitRegalia: require('../../assets/models/o_regalia.glb'),
  suitHartKnight: require('../../assets/models/o_hartknight.glb'),
  suitForgehand: require('../../assets/models/o_forgehand.glb'),
  suitPixie: require('../../assets/models/o_pixie.glb'),
  suitMorningstar: require('../../assets/models/o_morningstar.glb'),
  suitFirstfire: require('../../assets/models/o_firstfire.glb'),
  suitStarhorn: require('../../assets/models/o_starhorn.glb'),
  suitHellkin: require('../../assets/models/o_hellkin.glb'),
  suitToySoldier: require('../../assets/models/o_toysoldier.glb'),
  suitStormSkald: require('../../assets/models/o_stormskald.glb'),
  suitThunderguard: require('../../assets/models/o_thunderguard.glb'),
  suitBearLord: require('../../assets/models/o_bearlord.glb'),
  suitCinderhelm: require('../../assets/models/o_cinderhelm.glb'),
  suitPaleKing: require('../../assets/models/o_paleking.glb'),
  suitWildheart: require('../../assets/models/o_wildheart.glb'),
  suitThornling: require('../../assets/models/o_thornling.glb'),
  suitSkywarden: require('../../assets/models/o_skywarden.glb'),
  suitStitched: require('../../assets/models/o_stitched.glb'),
  suitDread: require('../../assets/models/o_dread.glb'),
  suitScribe: require('../../assets/models/o_scribe.glb'),
  suitCraft: require('../../assets/models/o_craft.glb'),
  suitSmock: require('../../assets/models/o_smock.glb'),
  suitSelwyn: require('../../assets/models/o_selwyn.glb'),
  suitRime: require('../../assets/models/o_rime.glb'),
  suitKrane: require('../../assets/models/o_krane.glb'),
  suitKeeper: require('../../assets/models/o_keeper.glb'),
  // (The same clothes on a big woman: see HER in scripts/big-man.py.)
  suitKeeperBig: require('../../assets/models/o_keeper_big.glb'),
  suitTeacher: require('../../assets/models/o_teacher.glb'),
  knight: require('../../assets/models/a_knight.glb'),
  barbarian: require('../../assets/models/a_barbarian.glb'),
  rogueHooded: require('../../assets/models/a_rogue_hooded.glb'),
  skeletonMinion: require('../../assets/models/a_skeleton_minion.glb'),
  skeletonMage: require('../../assets/models/a_skeleton_mage.glb'),
  skeletonWarrior: require('../../assets/models/a_skeleton_warrior.glb'),
  // The other nations' soldiers, and more of the dead (see ROSTERS in characters.ts): loaded only for a battle they're in.
  blackKnight: require('../../assets/models/a_black_knight.glb'),
  orcBrute: require('../../assets/models/a_orc_brute.glb'),
  paladin: require('../../assets/models/a_paladin.glb'),
  ranger: require('../../assets/models/a_ranger.glb'),
  rogue: require('../../assets/models/a_rogue.glb'),
  skeletonRogue: require('../../assets/models/a_skeleton_rogue.glb'),
  necromancer: require('../../assets/models/a_necromancer.glb'),
  // What the hero can wear, and nobody else (see OUTFITS in src/engine/outfits.ts): each loaded when it's first put on.
  ninja: require('../../assets/models/a_ninja.glb'),
  vampire: require('../../assets/models/a_vampire.glb'),
  witch: require('../../assets/models/a_witch.glb'),
  tiefling: require('../../assets/models/a_tiefling.glb'),
  cleric: require('../../assets/models/a_cleric.glb'),
  plantWarrior: require('../../assets/models/a_plant_warrior.glb'),
  avian: require('../../assets/models/a_avian.glb'),
  toySoldier: require('../../assets/models/a_toy_soldier.glb'),
  druid: require('../../assets/models/a_druid.glb'),
  // (...and those made out of others: scripts/mix-models.mjs.)
  forgehand: require('../../assets/models/a_forgehand.glb'),
  lorekeeper: require('../../assets/models/a_lorekeeper.glb'),
  stitched: require('../../assets/models/a_stitched.glb'),
  firstfire: require('../../assets/models/a_firstfire.glb'),
  magpie: require('../../assets/models/a_magpie.glb'),
  thicket: require('../../assets/models/a_thicket.glb'),
  morningstar: require('../../assets/models/a_morningstar.glb'),
  thunderguard: require('../../assets/models/a_thunderguard.glb'),
  galerunner: require('../../assets/models/a_galerunner.glb'),
  bearlord: require('../../assets/models/a_bearlord.glb'),
  frostwolf: require('../../assets/models/a_frostwolf.glb'),
  seraph: require('../../assets/models/a_seraph.glb'),
  pixie: require('../../assets/models/a_pixie.glb'),
  hartknight: require('../../assets/models/a_hartknight.glb'),
  cinderhelm: require('../../assets/models/a_cinderhelm.glb'),
  tidecaller: require('../../assets/models/a_tidecaller.glb'),
  stormwitch: require('../../assets/models/a_stormwitch.glb'),
  sandblade: require('../../assets/models/a_sandblade.glb'),
  whitebishop: require('../../assets/models/a_whitebishop.glb'),
  corsair: require('../../assets/models/a_corsair.glb'),
  moondancer: require('../../assets/models/a_moondancer.glb'),
  roseknight: require('../../assets/models/a_roseknight.glb'),
  paleking: require('../../assets/models/a_paleking.glb'),
  highwayman: require('../../assets/models/a_highwayman.glb'),
  starhorn: require('../../assets/models/a_starhorn.glb'),
  stormskald: require('../../assets/models/a_stormskald.glb'),
  snowchief: require('../../assets/models/a_snowchief.glb'),
  // What the quests end with.
  karrow: require('../../assets/models/a_karrow.glb'),
  boneGolem: require('../../assets/models/a_bone_golem.glb'),
  frostGolem: require('../../assets/models/a_frost_golem.glb'),
  // More of who's on the King's Stair (see climb.ts), each made for it whole (scripts/rig-boss.py): loaded as they're climbed to.
  bNurse: require('../../assets/models/b_nurse.glb'),
  bStove: require('../../assets/models/b_stove.glb'),
  bTailor: require('../../assets/models/b_tailor.glb'),
  bBridge: require('../../assets/models/b_bridge.glb'),
  bAdmiral: require('../../assets/models/b_admiral.glb'),
  bMoth: require('../../assets/models/b_moth.glb'),
  bToad: require('../../assets/models/b_toad.glb'),
  bBell: require('../../assets/models/b_bell.glb'),
  bBoar: require('../../assets/models/b_boar.glb'),
  bKeeper: require('../../assets/models/b_keeper.glb'),
  // Every bare head there is, to be worn by any of them: hair, in other words (see hair.ts).
  heads: require('../../assets/models/h_heads.glb'),
  // ...and hair by itself, for a body made whole: he's the one face, and it goes on over that.
  manHair: require('../../assets/models/h_manhair.glb'),
  herHair: require('../../assets/models/h_herhair.glb'),
  // Every character stands on the same skeleton, so their animation clips are kept once, here.
  anims: require('../../assets/models/anims.glb'),
  // The weapons the hero carries (KayKit Fantasy Weapons Bits): one named piece each.
  weapons: require('../../assets/models/w_weapons.glb'),
  // What stands on the battlefields (see scenery.ts): buildings, walls, trees, graves, one named piece each.
  places: require('../../assets/models/p_places.glb'),
  // The great summons, modelled whole (see meshy.ts): loaded in the background, after everything else.
  mColossus: require('../../assets/models/m_colossus.glb'),
  mStormdrake: require('../../assets/models/m_stormdrake.glb'),
  mWaterwyrm: require('../../assets/models/m_waterwyrm.glb'),
  mSpiritarcher: require('../../assets/models/m_spiritarcher.glb'),
  mPhoenix: require('../../assets/models/m_phoenix.glb'),
  mJudge: require('../../assets/models/m_judge.glb'),
  mReaper: require('../../assets/models/m_reaper.glb'),
  mSnowman: require('../../assets/models/m_snowman.glb'),
  mSnowwolf: require('../../assets/models/m_snowwolf.glb'),
  mYeti: require('../../assets/models/m_yeti.glb'),
  mKrampus: require('../../assets/models/m_krampus.glb'),
  mMammoth: require('../../assets/models/m_mammoth.glb'),
  mEchoes: require('../../assets/models/m_echoes.glb'),
  mEchoesNew: require('../../assets/models/m_echoes_new.glb'),
  // Everything that's only there to be looked at, from horses to frogs (see animals.ts): the first in behind the game.
  mAnimals: require('../../assets/models/m_animals.glb'),
  // The magical pets, by age (see petlook.ts): only the one you've got with you is ever loaded.
  pet_emberbear_baby: require('../../assets/models/pet_emberbear_baby.glb'),
  pet_emberbear_teen: require('../../assets/models/pet_emberbear_teen.glb'),
  pet_emberbear_adult: require('../../assets/models/pet_emberbear_adult.glb'),
  pet_rimehare_baby: require('../../assets/models/pet_rimehare_baby.glb'),
  pet_rimehare_teen: require('../../assets/models/pet_rimehare_teen.glb'),
  pet_rimehare_adult: require('../../assets/models/pet_rimehare_adult.glb'),
  pet_skyray_baby: require('../../assets/models/pet_skyray_baby.glb'),
  pet_skyray_teen: require('../../assets/models/pet_skyray_teen.glb'),
  pet_skyray_adult: require('../../assets/models/pet_skyray_adult.glb'),
  pet_starowl_baby: require('../../assets/models/pet_starowl_baby.glb'),
  pet_starowl_teen: require('../../assets/models/pet_starowl_teen.glb'),
  pet_starowl_adult: require('../../assets/models/pet_starowl_adult.glb'),
  pet_slatepangolin_baby: require('../../assets/models/pet_slatepangolin_baby.glb'),
  pet_slatepangolin_teen: require('../../assets/models/pet_slatepangolin_teen.glb'),
  pet_slatepangolin_adult: require('../../assets/models/pet_slatepangolin_adult.glb'),
  pet_windsprite_baby: require('../../assets/models/pet_windsprite_baby.glb'),
  pet_windsprite_teen: require('../../assets/models/pet_windsprite_teen.glb'),
  pet_windsprite_adult: require('../../assets/models/pet_windsprite_adult.glb'),
  pet_umbercat_baby: require('../../assets/models/pet_umbercat_baby.glb'),
  pet_umbercat_teen: require('../../assets/models/pet_umbercat_teen.glb'),
  pet_umbercat_adult: require('../../assets/models/pet_umbercat_adult.glb'),
  pet_dawnfawn_baby: require('../../assets/models/pet_dawnfawn_baby.glb'),
  pet_dawnfawn_teen: require('../../assets/models/pet_dawnfawn_teen.glb'),
  pet_dawnfawn_adult: require('../../assets/models/pet_dawnfawn_adult.glb'),
} as const;
/* eslint-enable @typescript-eslint/no-require-imports */

type FileName = keyof typeof MODEL_FILES;
/** (Those cut over for the other body have no file of their own.) */
export type ModelName = FileName | TwinName;
/** What a great spell calls up: loaded before a battle for whoever carries it, and for the rest once it's begun. */
export const SUMMONED: Record<string, ModelName | ModelName[]> = { colossus: 'mColossus', stormdrake: 'mStormdrake', heavenpiercer: 'mSpiritarcher', pyrebeast: 'mPhoenix', tidewyrm: 'mWaterwyrm', scalesoftruth: 'mJudge', quietharvest: 'mReaper', longwaydown: 'mEchoes', whiteout: ['mSnowman', 'mSnowwolf', 'mYeti', 'mMammoth', 'mKrampus'] };

// GLTFLoader reads a GLB's JSON with TextDecoder, which not every JavaScript engine on a phone has.
const g = globalThis as { TextDecoder?: unknown };
if (typeof g.TextDecoder === 'undefined') {
  g.TextDecoder = class {
    decode(input?: ArrayBufferView | ArrayBuffer): string {
      if (!input) return '';
      const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
      let out = '';
      for (let i = 0; i < bytes.length; ) {
        const b = bytes[i++];
        let c = b;
        if (b >= 0xf0) c = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
        else if (b >= 0xe0) c = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
        else if (b >= 0xc0) c = ((b & 31) << 6) | (bytes[i++] & 63);
        out += String.fromCodePoint(c);
      }
      return out;
    }
  };
}

/** The models somebody is waiting for, with a loading screen up. Whatever else is still coming in is coming in behind the
    game. */
const awaited = new Map<string, number>();
/** Those being unpacked behind the game, the last asked for at the end: it goes first, and the others wait their turn, so
    however many are wanted it's one sliver a frame between them. */
const behind: string[] = [];

/** Do something for a model (unpack its picture, say) without holding up the screen: a slice of it at a time, and behind the
    game only a sliver, once a frame (until a loading screen comes up that's waiting for that very one). */
async function aside<T>(work: Iterator<unknown, T>, name: string): Promise<T> {
  const now = () => (globalThis as { performance?: { now?: () => number } }).performance?.now?.() ?? Date.now();
  let since = now();
  behind.push(name);
  try {
    for (;;) {
      const r = work.next();
      if (r.done) return r.value;
      if (now() - since < (awaited.has(name) ? 30 : 3)) continue;
      do await new Promise<void>((go) => (awaited.has(name) ? setTimeout(go, 0) : requestAnimationFrame(() => go())));
      while (!awaited.has(name) && behind[behind.length - 1] !== name);
      since = now();
    }
  } finally {
    behind.splice(behind.lastIndexOf(name), 1);
  }
}

const unpacked = (jpeg: Uint8Array, name: string): Promise<Picture> => aside(unpack(jpeg), name);

/** Where unpacked pictures are kept (see shelf.ts): with what the phone may clear away when it's short of room, never with
    your save. (The number goes up if they ever come to be unpacked differently.) */
function phoneShelf(): Shelf {
  const on = new Directory(Paths.cache, 'pictures-1');
  if (!on.exists) on.create({ intermediates: true, idempotent: true });
  return {
    list: () => on.list().flatMap((f) => (f instanceof File ? [{ name: f.name, size: f.size }] : [])),
    read: (name) => new File(on, name).bytes(),
    start(name) {
      const part = new File(on, name + PART);
      part.create({ overwrite: true });
      const to = part.open(FileMode.WriteOnly);
      return {
        add: (piece) => to.writeBytes(piece),
        done() {
          to.close();
          part.moveSync(new File(on, name), { overwrite: true });
        },
      };
    },
    remove: (name) => new File(on, name).delete(),
    room: () => Paths.availableDiskSpace,
  };
}
let pictures: Pictures | null | undefined;
/** (None on the web: a browser's quick at unpacking, and it isn't ours to fill.) */
function kept(): Pictures | null {
  if (pictures !== undefined) return pictures;
  try {
    pictures = Platform.OS === 'web' ? null : new Pictures(phoneShelf(), () => new Promise<void>((go) => requestAnimationFrame(() => go())));
  } catch {
    pictures = null;
  }
  return pictures;
}
/** A model's picture: off the shelf if it's been unpacked before, and put there if it hasn't. */
async function picture(jpeg: Uint8Array, model: string, which: number): Promise<Picture> {
  const hash = model in MODEL_FILES ? Asset.fromModule(MODEL_FILES[model as FileName]).hash : null;
  const shelf = hash ? kept() : null;
  if (!hash || !shelf) return unpacked(jpeg, model);
  const key = nameOf(model, hash, which);
  const had = await shelf.take(key);
  if (had) return had;
  const raw = await unpacked(jpeg, model);
  void shelf.keep(key, raw);
  return raw;
}

/** Decodes a model's JPEG texture into raw pixels the GPU takes as they are. */
function jpegTextures(parser: GLTFParser) {
  return {
    name: 'LEGENDSTALE_jpeg_textures',
    loadTexture(index: number): Promise<THREE.Texture> | null {
      const json = parser.json as { textures: { source?: number }[]; images: { bufferView?: number; mimeType?: string }[] };
      const def = json.textures[index];
      const img = def.source !== undefined ? json.images[def.source] : undefined;
      if (!img || img.bufferView === undefined || img.mimeType !== 'image/jpeg') return null;
      return parser.getDependency('bufferView', img.bufferView).then(async (buf: ArrayBuffer) => {
        const raw = await picture(new Uint8Array(buf), (parser.options as { path?: string }).path ?? '', def.source!);
        const tex = new THREE.DataTexture(raw.data, raw.width, raw.height, THREE.RGBAFormat);
        tex.flipY = false; // glTF's texture coordinates start at the image's top row, as the decoded rows do
        tex.colorSpace = THREE.SRGBColorSpace;
        // Smooth sampling (and smaller copies for far away), so nothing looks pixelated.
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
      });
    },
  };
}

const loader = new GLTFLoader();
loader.register(jpegTextures);
// (The newer ones come with their numbers packed small: put back in full before anything else sees them.)
loader.register(() => ({ name: 'LEGENDSTALE_widen', afterRoot: (gltf: GLTF) => (widen(gltf), null) }) as unknown as GLTFLoaderPlugin);

async function readBytes(source: number): Promise<ArrayBuffer> {
  const asset = Asset.fromModule(source);
  if (Platform.OS === 'web') return (await fetch(asset.uri)).arrayBuffer();
  await asset.downloadAsync();
  return new File(asset.localUri ?? asset.uri).arrayBuffer();
}

const loading = new Map<ModelName, Promise<GLTF>>();
const ready = new Map<ModelName, GLTF>();

const read = async (name: FileName): Promise<GLTF> => loader.parseAsync(await readBytes(MODEL_FILES[name]), name);
/** A suit cut over for the other body: read for itself alone, as it's what's cut. */
async function cut(name: TwinName): Promise<GLTF> {
  const { of, hers } = TWINS[name];
  const [suit, to, ways] = await Promise.all([read(of), loadModel(hers ? 'mannequinF' : 'mannequin'), loadModel('twins')]);
  return aside(cutOver(name, suit, to, ways), name);
}

export function loadModel(name: ModelName): Promise<GLTF> {
  let p = loading.get(name);
  if (!p) {
    p = (isTwin(name) ? cut(name) : read(name))
      .then((gltf) => {
        ready.set(name, gltf);
        return gltf;
      });
    p.catch((e) => console.warn(`model ${name} failed to load`, e));
    loading.set(name, p);
  }
  return p;
}

/** Done with, and not wanted again for a while: its picture and its points let go of. (Asked for again, it's read again.) */
export function forgetModel(name: ModelName) {
  const gltf = ready.get(name);
  if (!gltf) return;
  ready.delete(name);
  loading.delete(name);
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const map = (m.material as THREE.MeshStandardMaterial | undefined)?.map;
    map?.dispose();
  });
}

/** The model if it has loaded (null if not, or if it failed: the game then draws its simple figure instead). */
export function modelNow(name: ModelName): GLTF | null {
  return ready.get(name) ?? null;
}

/** Load models (a few at a time); resolves when all have finished or failed. (`quietly`: behind the game, one at a time,
    taking care not to be noticed.) */
export async function preloadModels(names: ModelName[], onProgress?: (done: number, total: number) => void, quietly = false): Promise<void> {
  const list = [...new Set(names)];
  const total = list.length;
  let done = 0;
  const next = async (): Promise<void> => {
    const n = list.shift();
    if (!n) return;
    await loadModel(n).catch(() => {});
    onProgress?.(++done, total);
    return next();
  };
  if (quietly) return next();
  // (Whoever's waiting for one that's cut over is waiting for what it's cut from.)
  const mine = list.flatMap((n) => (isTwin(n) ? [n, TWINS[n].of] : [n]));
  for (const n of mine) awaited.set(n, (awaited.get(n) ?? 0) + 1);
  await Promise.all([next(), next(), next()]);
  for (const n of mine) if (awaited.get(n) === 1) awaited.delete(n);
    else awaited.set(n, awaited.get(n)! - 1);
}
