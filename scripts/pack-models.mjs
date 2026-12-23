/* Packs the free (CC0) KayKit models by Kay Lousberg for the game:
     assets/models/anims.glb      one library of animation clips, shared by every character (they all stand on the same
                                  skeleton, so a clip is stored once rather than once per character)
     assets/models/a_*.glb        the characters, with any clips of their own taken out
     assets/models/w_weapons.glb  the weapons the hero can carry, one named node each, one shared texture
   The packs themselves aren't kept in the repository. Download them and say where they are:
     KAYKIT_ADVENTURERS  KayKit Adventurers 1.0 (github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)
     KAYKIT_ANIMATIONS   KayKit Character Animations 1.1: the Animations/gltf/Rig_Medium folder
     KAYKIT_WEAPONS      KayKit Fantasy Weapons Bits 1.0: the Assets/gltf folder
     KAYKIT_COLLECTION   The Complete KayKit Collection's characters (its assets/kaykit folder): the armies' other
                         soldiers, see RECRUITS
     node scripts/pack-models.mjs */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, mergeDocuments, prune, quantize, resample, simplify, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { existsSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const ADV = process.env.KAYKIT_ADVENTURERS ?? '/home/user/kaykit-game-assets/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf';
const ANIM = process.env.KAYKIT_ANIMATIONS ?? '/home/user/georgeqle/assets-kaykit-3d-characters/assets/kaykit/character-animations-1.1/Animations/gltf/Rig_Medium';
const WEAPONS = process.env.KAYKIT_WEAPONS ?? '/home/user/georgeqle/assets-kaykit-3d-props/assets/kaykit/fantasy-weapons-bits-1.0/Assets/gltf';
const COLLECTION = process.env.KAYKIT_COLLECTION ?? '/home/user/georgeqle/assets-kaykit-3d-characters/assets/kaykit';
const OUT = 'assets/models';

// The clips the game plays, by the names the Adventurers pack gives them.
const CLIPS = [
  'Idle', 'Walking_A', 'Running_A', 'Running_B', 'Jump_Start', 'Jump_Idle', 'Jump_Land', 'Walking_Backwards', 'Running_Strafe_Left', 'Running_Strafe_Right',
  'Hit_A', 'Hit_B', 'Death_A', 'Death_A_Pose', 'Death_B', 'Death_B_Pose', 'Lie_Down', 'Lie_Idle', 'Lie_StandUp',
  'Sit_Chair_Idle', 'Sit_Floor_Idle', 'Cheer', 'Interact', 'Use_Item',
  'Block', 'Blocking', 'Block_Hit', 'Block_Attack', 'Dodge_Forward', 'Dodge_Backward', 'Dodge_Left', 'Dodge_Right',
  '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Stab',
  '2H_Melee_Idle', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Spin', '2H_Melee_Attack_Spinning', '2H_Melee_Attack_Stab',
  'Dualwield_Melee_Attack_Chop', 'Dualwield_Melee_Attack_Slice', 'Dualwield_Melee_Attack_Stab',
  'Unarmed_Idle', 'Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B', 'Unarmed_Melee_Attack_Kick',
  '1H_Ranged_Shoot', '2H_Ranged_Aiming', '2H_Ranged_Shoot', 'Spellcast_Raise', 'Spellcast_Shoot', 'Spellcast_Long', 'Spellcasting', 'Throw',
];
// More from the newer Character Animations pack (the same skeleton): file, the pack's name for the clip.
const EXTRA = [
  ['Rig_Medium_CombatMelee.glb', 'Melee_1H_Attack_Jump_Chop'],
  ['Rig_Medium_CombatRanged.glb', 'Ranged_Bow_Draw'],
  ['Rig_Medium_CombatRanged.glb', 'Ranged_Bow_Release'],
  ['Rig_Medium_CombatRanged.glb', 'Ranged_Bow_Aiming_Idle'],
  ['Rig_Medium_CombatRanged.glb', 'Ranged_Magic_Summon'],
  ['Rig_Medium_General.glb', 'Spawn_Air'],
  ['Rig_Medium_General.glb', 'Idle_B'],
  ['Rig_Medium_Special.glb', 'Skeletons_Taunt'],
];
// The bones that move a character's body (the older pack's rig also carries handles for its animator, which move nothing).
const BONES = ['root', 'hips', 'spine', 'chest', 'head', ...['upperarm', 'lowerarm', 'wrist', 'hand', 'handslot', 'upperleg', 'lowerleg', 'foot', 'toes'].flatMap((b) => [`${b}.l`, `${b}.r`])];
// The hero's weapons: the name the game asks for, and the pack's file.
const HELD = {
  scythe: 'scythe', fistA: 'fistweapon_A', fistL: 'fistweapon_C_left', fistR: 'fistweapon_C_right', bow: 'bow_A_withString', bowGreat: 'bow_C_withString', arrow: 'arrow_A',
  spear: 'spear_A', halberd: 'halberd', dagger: 'dagger_A', daggerFine: 'dagger_C', hammer: 'hammer_B', hammerGreat: 'hammer_D',
};

// More characters on the same skeleton, from the Complete KayKit Collection: the file the game loads, and the pack's.
const RECRUITS = {
  a_black_knight: 'mystery-monthly-series-5/3 - September 2024 - Black Knight/characters/BlackKnight.glb',
  a_orc_brute: 'mystery-monthly-series-6/2 - August 2025 - Orc Brute/characters/OrcBrute.glb',
  a_paladin: 'mystery-monthly-series-4/10 - April 2024 - Paladin/characters/gltf/Paladin_with_Helmet.glb',
  a_ranger: 'adventurers-2.0/Characters/gltf/Ranger.glb',
  a_rogue: 'adventurers-2.0/Characters/gltf/Rogue.glb',
  a_skeleton_rogue: 'skeletons-1.1/characters/gltf/Skeleton_Rogue.glb',
  a_necromancer: 'skeletons-1.1/characters/gltf/Necromancer.glb',
  // What the hero can wear (see OUTFITS in src/engine/content.ts).
  a_ninja: 'mystery-monthly-series-4/8 - February 2024 - Ninja/character/Ninja.glb',
  a_vampire: 'mystery-monthly-series-5/4 - October 2024 - Vampire/characters/Vampire.glb',
  a_witch: 'mystery-monthly-series-5/5 - November 2024 - Witch/characters/Witch.glb',
  a_tiefling: 'mystery-monthly-series-5/12 - June 2025 - Tiefling/characters/Tiefling.glb',
  a_cleric: 'mystery-monthly-series-6/3 - September 2025 - Cleric/characters/Cleric.glb',
  a_plant_warrior: 'mystery-monthly-series-6/5 - November 2025 - Plant Warrior/characters/PlantWarrior.glb',
  a_avian: 'mystery-monthly-series-6/9 - March 2026 - Avian Swordsman/characters/AvianSwordsman.glb',
  a_toy_soldier: 'mystery-monthly-series-6/6 - December 2025 - Toy Soldier/characters/ToySoldier.glb',
  a_druid: 'adventurers-2.0/Characters/gltf/Druid.glb',
  // What the quests' last fights are with.
  a_bone_golem: 'skeletons-1.1/characters/gltf/Skeleton_Golem.glb',
  a_frost_golem: 'mystery-monthly-series-5/7 - January 2025 - FrostGolem/characters/FrostGolem.glb',
};
/** `RECRUITS=a_ninja,a_druid node scripts/pack-models.mjs` packs only those, and nothing else. */
const ONLY = process.env.RECRUITS?.split(',');

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`;

function dropAnimation(a) {
  // (Its samplers go too, or they keep its keyframes alive in the file.)
  for (const s of a.listSamplers()) s.dispose();
  a.dispose();
}

/** Channels that hold a bone still where it rests anyway cost an entry each in the file's index, and a bone no clip
    moves stays at rest regardless. */
function dropStill(root) {
  for (const a of root.listAnimations()) {
    for (const ch of a.listChannels()) {
      const node = ch.getTargetNode();
      const path = ch.getTargetPath();
      const rest = path === 'translation' ? node?.getTranslation() : path === 'rotation' ? node?.getRotation() : path === 'scale' ? node?.getScale() : null;
      const out = ch.getSampler()?.getOutput();
      if (!node || !BONES.includes(node.getName()) || !rest || !out) {
        ch.getSampler()?.dispose();
        ch.dispose();
        continue;
      }
      const v = [];
      let still = true;
      for (let i = 0; i < out.getCount() && still; i++) {
        out.getElement(i, v);
        // (A rotation and its negation are the same turn.)
        const d = Math.min(Math.max(...v.map((x, k) => Math.abs(x - rest[k]))), path === 'rotation' ? Math.max(...v.map((x, k) => Math.abs(x + rest[k]))) : Infinity);
        if (d > 1e-4) still = false;
      }
      if (still) {
        ch.getSampler().dispose();
        ch.dispose();
      }
    }
  }
}

function sweep(root) {
  // (Left behind by the steps before: nothing uses them.)
  for (const acc of root.listAccessors()) if (acc.listParents().every((p) => p === root)) acc.dispose();
}

// ---- The clip library.
async function anims() {
  const doc = await io.read(`${ADV}/Knight.glb`);
  const root = doc.getRoot();
  for (const a of root.listAnimations()) if (!CLIPS.includes(a.getName())) dropAnimation(a);
  const missing = CLIPS.filter((c) => !root.listAnimations().some((a) => a.getName() === c));
  if (missing.length) console.log('  not in the pack:', missing.join(', '));
  // Only the skeleton is wanted: no body, no held items, no pictures.
  for (const n of root.listNodes()) {
    n.setMesh(null);
    n.setSkin(null);
  }
  for (const s of root.listSkins()) s.dispose();
  for (const m of root.listMeshes()) m.dispose();
  for (const m of root.listMaterials()) m.dispose();
  for (const t of root.listTextures()) t.dispose();
  const bone = new Map(root.listNodes().map((n) => [n.getName(), n]));
  for (const b of BONES) {
    if (!bone.has(b)) throw new Error(`no bone ${b}`);
    const parent = bone.get(b).getParentNode();
    if (parent && !BONES.includes(parent.getName()) && b !== 'root') console.log(`  ${b} hangs from ${parent.getName()}, which the library leaves out`);
  }
  // The newer pack's clips, moved onto this skeleton bone by bone.
  for (const file of [...new Set(EXTRA.map((e) => e[0]))]) {
    const src = await io.read(`${ANIM}/${file}`);
    const want = EXTRA.filter((e) => e[0] === file).map((e) => e[1]);
    for (const a of src.getRoot().listAnimations()) if (!want.includes(a.getName())) dropAnimation(a);
    for (const n of src.getRoot().listNodes()) {
      n.setMesh(null);
      n.setSkin(null);
    }
    for (const s of src.getRoot().listSkins()) s.dispose();
    for (const m of src.getRoot().listMeshes()) m.dispose();
    const before = new Set(root.listNodes());
    const beforeScenes = new Set(root.listScenes());
    mergeDocuments(doc, src);
    for (const a of root.listAnimations()) {
      for (const ch of a.listChannels()) {
        const n = ch.getTargetNode();
        if (!n || before.has(n)) continue;
        const to = bone.get(n.getName());
        if (to && BONES.includes(n.getName())) ch.setTargetNode(to);
        else {
          ch.getSampler()?.dispose();
          ch.dispose();
        }
      }
    }
    for (const s of root.listScenes()) if (!beforeScenes.has(s)) s.dispose();
    for (const n of root.listNodes()) if (!before.has(n)) n.dispose();
  }
  dropStill(root);
  await doc.transform(resample({ tolerance: 1e-3 }), prune({ keepLeaves: true }), dedup(), quantize({ cleanup: true }), unpartition());
  sweep(root);
  await io.write(`${OUT}/anims.glb`, doc);
  console.log(`anims.glb: ${root.listAnimations().length} clips, ${root.listNodes().length} nodes, ${kb(`${OUT}/anims.glb`)}`);
}

// ---- The characters: their own clips out (the library has them).
async function characters() {
  for (const f of readdirSync(OUT).filter((f) => /^a_.*\.glb$/.test(f))) {
    const doc = await io.read(`${OUT}/${f}`);
    const root = doc.getRoot();
    const n = root.listAnimations().length;
    if (!n) continue;
    const was = kb(`${OUT}/${f}`);
    for (const a of root.listAnimations()) dropAnimation(a);
    sweep(root);
    await doc.transform(prune({ keepLeaves: true }));
    await io.write(`${OUT}/${f}`, doc);
    console.log(`${f}: ${n} clips out, ${was} -> ${kb(`${OUT}/${f}`)}`);
  }
}

// ---- The weapons.
/** The armies' other soldiers: as the pack made them, but with the texture a JPEG (all a phone's 3D view is given the
    means to read, see models.ts) and the numbers packed small. */
/** About what one of an army's figures should weigh, in triangles. */
const LEAN = 5600;

async function recruits() {
  if (!existsSync(COLLECTION)) return console.log('recruits: collection not found, skipped');
  for (const [name, file] of Object.entries(RECRUITS)) {
    if (ONLY && !ONLY.includes(name)) continue;
    const doc = await io.read(`${COLLECTION}/${file}`);
    const root = doc.getRoot();
    for (const a of root.listAnimations()) dropAnimation(a);
    for (const t of root.listTextures()) {
      if (t.getMimeType() !== 'image/png') continue;
      t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).flatten({ background: '#ffffff' }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer()));
      t.setMimeType('image/jpeg');
      t.setURI(`${name}.jpg`);
    }
    if (!root.listTextures().length) throw new Error(`${name}: no texture in the pack's file`);
    // Materials that differ only in their shine (which the game replaces with its own) become one, and each part one
    // piece of it: the game folds a figure's parts into a single mesh to draw it in one go, and can't otherwise.
    const paint = root.listMaterials().filter((m) => !/glow/i.test(m.getName()));
    for (const m of root.listMeshes()) {
      const same = m.listPrimitives().filter((p) => paint.includes(p.getMaterial()));
      for (const p of same) p.setMaterial(paint[0]);
      if (same.length < 2) continue;
      const one = joinPrimitives(same);
      for (const p of same) m.removePrimitive(p);
      m.addPrimitive(one);
    }
    // A part still in two materials (a skull with glowing eyes) becomes two parts side by side: the loader would
    // otherwise wrap the pair in a group of its own, and parts under different parents can't be folded together.
    for (const n of root.listNodes()) {
      const m = n.getMesh();
      if (!m) continue;
      for (const p of m.listPrimitives().slice(1)) {
        m.removePrimitive(p);
        const part = doc.createNode(`${n.getName()}_${p.getMaterial().getName()}`).setMesh(doc.createMesh(`${m.getName()}_${p.getMaterial().getName()}`).addPrimitive(p)).setSkin(n.getSkin());
        part.setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale());
        (n.getParentNode() ?? root.listScenes()[0]).addChild(part);
      }
    }
    // The newer packs' figures are finer than the first ones (up to 12,000 triangles to their 4,700), and an army is
    // drawn hundreds at a time: thinned to about the same weight as the rest.
    const count = () => root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
    const full = count();
    if (full > LEAN * 1.1) {
      await MeshoptSimplifier.ready;
      await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: LEAN / full, error: 0.02 }));
    }
    await doc.transform(prune({ keepLeaves: true }), dedup(), quantize({ cleanup: true }), unpartition());
    sweep(root);
    await io.write(`${OUT}/${name}.glb`, doc);
    const tris = root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
    console.log(`${name}.glb: ${root.listMeshes().length} parts in ${root.listMeshes().reduce((n, m) => n + m.listPrimitives().length, 0)} pieces, ${Math.round(tris)} tris, ${kb(`${OUT}/${name}.glb`)}`);
  }
}

async function weapons() {
  if (!existsSync(WEAPONS)) return console.log('weapons: pack not found, skipped');
  let doc = null;
  for (const [name, file] of Object.entries(HELD)) {
    const src = await io.read(`${WEAPONS}/${file}.gltf`);
    const node = src.getRoot().listNodes().find((n) => n.getMesh());
    node.setName(name).setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]);
    if (!doc) doc = src;
    else {
      mergeDocuments(doc, src);
      const [first, ...rest] = doc.getRoot().listScenes();
      for (const s of rest) {
        for (const c of s.listChildren()) first.addChild(c);
        s.dispose();
      }
    }
  }
  const root = doc.getRoot();
  await doc.transform(dedup());
  // (A phone's 3D view can't decode PNG: the game decodes JPEG itself, see models.ts.)
  for (const t of root.listTextures()) {
    if (t.getMimeType() !== 'image/png') continue;
    t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).flatten({ background: '#ffffff' }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer()));
    t.setMimeType('image/jpeg');
    t.setURI((t.getURI() || 'weapons.png').replace(/\.png$/i, '.jpg'));
  }
  // (Not squeezed into whole numbers as the characters are: the game takes these meshes as they come, at their own size.)
  await doc.transform(prune(), dedup(), unpartition());
  sweep(root);
  await io.write(`${OUT}/w_weapons.glb`, doc);
  const tris = root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
  console.log(`w_weapons.glb: ${root.listMeshes().length} weapons, ${root.listTextures().length} texture(s), ${root.listMaterials().length} material(s), ${Math.round(tris)} tris, ${kb(`${OUT}/w_weapons.glb`)}`);
}

if (!ONLY) await anims();
await recruits();
if (!ONLY) {
  await characters();
  await weapons();
}
