/* Packs the free (CC0) KayKit models by Kay Lousberg for the game:
     assets/models/anims.glb      one library of animation clips, shared by every character (they all stand on the same
                                  skeleton, so a clip is stored once rather than once per character)
     assets/models/a_*.glb        the characters, with any clips of their own taken out
     assets/models/w_weapons.glb  the weapons the hero can carry, one named node each, one shared texture
   The packs themselves aren't kept in the repository. Download them and say where they are:
     KAYKIT_ADVENTURERS  KayKit Adventurers 1.0 (github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0)
     KAYKIT_ANIMATIONS   KayKit Character Animations 1.1: the Animations/gltf/Rig_Medium folder
     KAYKIT_WEAPONS      KayKit Fantasy Weapons Bits 1.0: the Assets/gltf folder
     node scripts/pack-models.mjs */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, mergeDocuments, prune, quantize, resample, unpartition } from '@gltf-transform/functions';
import { existsSync, readdirSync, statSync } from 'node:fs';
import sharp from 'sharp';

const ADV = process.env.KAYKIT_ADVENTURERS ?? '/home/user/kaykit-game-assets/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures/Characters/gltf';
const ANIM = process.env.KAYKIT_ANIMATIONS ?? '/home/user/georgeqle/assets-kaykit-3d-characters/assets/kaykit/character-animations-1.1/Animations/gltf/Rig_Medium';
const WEAPONS = process.env.KAYKIT_WEAPONS ?? '/home/user/georgeqle/assets-kaykit-3d-props/assets/kaykit/fantasy-weapons-bits-1.0/Assets/gltf';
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

await anims();
await characters();
await weapons();
