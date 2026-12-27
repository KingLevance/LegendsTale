/* Packs what stands on the battlefields: buildings, walls, trees, rocks, graves and wreckage from the free (CC0) KayKit
   sets by Kay Lousberg, into assets/models/p_places.glb, one named piece each. Their pictures are only swatches of
   colour, so each corner takes its colour from its swatch and the pictures are left out: everything is drawn with one
   plain material, and a map can repaint a piece (snow on the roofs, sandstone for grey) as it loads.
   - A tree is two pieces, trunk and `.leaf`, so its leaves can scatter when it's felled.
   - A corner in a nation's colour (the blue of the blue set) has an alpha of 0: the game paints those itself.
   The packs aren't kept in the repository (GeorgeQLe/assets-kaykit-3d-environments and -props): KAYKIT_ROOT is the
   folder that holds both.
     node scripts/pack-places.mjs
   Then run shade-places.mjs, which puts the shade of each piece in. */
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, quantize, simplify, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { execSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import sharp from 'sharp';

const ROOT = process.env.KAYKIT_ROOT ?? '/home/user/georgeqle';
const ENV = `${ROOT}/assets-kaykit-3d-environments/assets/kaykit`;
const SETS = {
  hex: `${ENV}/medieval-hexagon-pack-1.0.1`,
  wild: `${ENV}/forest-nature-pack-1.0/Assets/gltf/Color1`,
  dun: `${ENV}/dungeon-remastered-1.1/Assets/gltf`,
  dead: `${ROOT}/assets-kaykit-3d-props/assets/kaykit/halloween-bits-1.0`,
};
/** The name the game asks for, and the pack's file ([file, most triangles it should weigh, which of its parts]). */
const WANT = {
  hex: {
    home: 'building_home_A_blue', house: 'building_home_B_blue', church: 'building_church_blue', tavern: ['building_tavern_blue', 2000], townhall: ['building_townhall_blue', 2200], market: ['building_market_blue', 2000],
    windmill: ['building_windmill_blue', 2000, (n) => !/fan/.test(n)], sails: ['building_windmill_blue', 700, (n) => /fan/.test(n)], watermill: 'building_watermill_blue', smithy: ['building_blacksmith_blue', 1800], stables: ['building_stables_blue', 1800], well: 'building_well_blue', mine: 'building_mine_blue',
    barracks: ['building_barracks_blue', 2600], castle: ['building_castle_blue', 4200], tower: ['building_tower_A_blue', 1600], towerB: ['building_tower_B_blue', 1800], towerbase: ['building_tower_base_blue', 1200], watchtower: 'building_watchtower_blue',
    yurt: ['building_tent_blue', 1500], icespire: 'building_shrine_blue', ruin: 'building_destroyed', scaffold: ['building_scaffolding', 1500], docks: 'building_docks_blue',
    palisade: 'fence_wood_straight', palgate: 'fence_wood_straight_gate', stonefence: 'fence_stone_straight', rampart: 'wall_straight', rampgate: 'wall_straight_gate',
    cart: ['cart', 1000], merchant: ['cart_merchant', 1500], catapult: ['catapult', 1200], cannon: ['cannon', 900], ship: 'ship', boat: 'boat',
    horse: 'horse_D', lumber: 'resource_lumber', stonepile: 'resource_stone', rack: 'weaponrack', target: 'target', ladder: 'ladder', sack: 'sack', crate: 'crate_A_big', trough: 'trough_long',
    lily: 'waterlily_A', reed: 'waterplant_C', stump: 'tree_single_B_cut', crag: 'mountain_A', cragB: 'mountain_B', cragC: 'mountain_C',
  },
  wild: {
    tree1a: 'Tree_1_A', tree1b: 'Tree_1_B', tree1c: 'Tree_1_C', tree3b: 'Tree_3_B', tree7b: 'Tree_7_B', fir1: 'Tree_5_A', fir2: 'Tree_5_B', fir3: 'Tree_5_C', pine: 'Tree_4_C', bare1: 'Tree_Bare_1_C', bare2: 'Tree_Bare_1_B', bare3: 'Tree_Bare_2_B',
    bush1: 'Bush_1_E', bush2: 'Bush_1_C', bush3: 'Bush_3_B', rock1: 'Rock_3_G', rock2: 'Rock_6_E', rock3: 'Rock_5_F', rock4: 'Rock_1_G', menhir: 'Rock_4_D', menhirs: 'Rock_4_G', cairn: 'Rock_5_H',
  },
  dun: {
    wall: 'wall_half', wallbroken: 'wall_broken', wallarch: 'wall_archedwindow_open', wallslope: 'wall_sloped', column: 'pillar', columnflag: 'pillar_decorated', post: 'column', rail: 'barrier', rubble: 'rubble_half', stones: 'rocks',
    torch: 'torch_lit', barrel: 'barrel_large', keg: 'keg', crates: ['crates_stacked', 900], chest: ['chest_gold', 900], stairs: 'stairs_wide', shieldrack: 'sword_shield',
  },
  dead: {
    arch: 'arch', archgate: 'arch_gate', bench: 'bench', bones: 'bone_A', coffin: 'coffin', coffinopen: ['coffin_decorated', 900], crypt: 'crypt', fence: 'fence', fencebroken: 'fence_broken', fencepost: 'fence_pillar', graveA: 'grave_A', graveB: 'grave_B', graveC: 'grave_A_destroyed',
    marker: 'gravemarker_A', headstone: 'gravestone', hay: 'haybale', wheat: 'maze_short', lantern: 'lantern_standing', postlantern: 'post_lantern', postskull: 'post_skull', paving: 'path_A', pumpkin: 'pumpkin_orange', ribs: ['ribcage', 900], scarecrow: ['scarecrow', 900],
    shrine: 'shrine', shrinecandles: 'shrine_candles', altar: 'plaque_candles', sign: 'sign_both', skull: 'skull', dead1: 'tree_dead_large', dead2: 'tree_dead_medium', autumn: 'tree_pine_orange_large', wagon: ['wagon', 1200], wagonhay: ['wagon_hay', 1800], woodgate: 'wooden_gate',
  },
};
/** Trees whose leaves come away. */
const ROOTED = /^(tree|fir|pine|autumn|bare|dead|post|windmill)/;
const LEAFY = /^(tree|fir|pine|autumn)/;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;
const paths = {};
for (const k in SETS) for (const f of execSync(`find "${SETS[k]}" -name '*.gltf'`, { maxBuffer: 1e8 }).toString().trim().split('\n')) (paths[k] ??= {})[basename(f, '.gltf').replace(/_Color1$/, '')] ??= f;
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const pictures = new Map();
async function picture(file) {
  if (!pictures.has(file)) pictures.set(file, await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }));
  return pictures.get(file);
}

/** One model as a plain list of corners: where, which way it faces, and its colour (in its nation's, alpha 0). */
async function read(file, only) {
  const doc = await io.read(file);
  const out = { p: [], n: [], c: [], uv: [] };
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh || (only && !only(node.getName()))) continue;
    const M = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const P = prim.getAttribute('POSITION');
      const N = prim.getAttribute('NORMAL');
      const T = prim.getAttribute('TEXCOORD_0');
      const I = prim.getIndices();
      const tex = prim.getMaterial()?.getBaseColorTexture();
      const base = prim.getMaterial()?.getBaseColorFactor() ?? [1, 1, 1, 1];
      const pic = tex ? await picture(join(dirname(file), decodeURIComponent(tex.getURI()))) : null;
      for (let k = 0; k < (I ? I.getCount() : P.getCount()); k++) {
        const i = I ? I.getScalar(k) : k;
        const [x, y, z] = P.getElement(i, []);
        const [a, b, c] = N.getElement(i, []);
        out.p.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
        const n = [M[0] * a + M[4] * b + M[8] * c, M[1] * a + M[5] * b + M[9] * c, M[2] * a + M[6] * b + M[10] * c];
        const l = Math.hypot(...n) || 1;
        out.n.push(n[0] / l, n[1] / l, n[2] / l);
        const [u, v] = T ? T.getElement(i, []) : [0, 0];
        out.uv.push(u, v);
        if (pic) {
          const { data, info } = pic;
          const px = Math.min(info.width - 1, Math.max(0, Math.floor((u - Math.floor(u)) * info.width)));
          const py = Math.min(info.height - 1, Math.max(0, Math.floor((v - Math.floor(v)) * info.height)));
          const q = (py * info.width + px) * info.channels;
          out.c.push(lin(data[q] / 255), lin(data[q + 1] / 255), lin(data[q + 2] / 255), 1);
        } else out.c.push(base[0], base[1], base[2], 1);
      }
    }
  }
  return out;
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
const mat = doc.createMaterial('plain');
let total = 0;
const box = {};
async function put(name, g, pick, most) {
  const keep = [];
  for (let t = 0; t < g.p.length / 9; t++) if (!pick || pick(t)) keep.push(t);
  if (!keep.length) return;
  const take = (a, w) => new Float32Array(keep.flatMap((t) => a.slice(t * 3 * w, (t + 1) * 3 * w)));
  const one = new Document();
  const buf = one.createBuffer();
  const acc = (type, a) => one.createAccessor().setType(type).setArray(a).setBuffer(buf);
  const prim = one.createPrimitive().setAttribute('POSITION', acc('VEC3', take(g.p, 3))).setAttribute('NORMAL', acc('VEC3', take(g.n, 3))).setAttribute('COLOR_0', acc('VEC4', take(g.c, 4))).setMaterial(one.createMaterial());
  one.createScene().addChild(one.createNode(name).setMesh(one.createMesh(name).addPrimitive(prim)));
  await one.transform(weld());
  if (most && keep.length > most * 1.1) await one.transform(simplify({ simplifier: MeshoptSimplifier, ratio: most / keep.length, error: 0.02 }));
  // (Copied over corner by corner: one file, one material.)
  const q = one.getRoot().listMeshes()[0].listPrimitives()[0];
  const copy = (a) => doc.createAccessor().setType(a.getType()).setArray(a.getArray().slice()).setBuffer(buffer);
  const to = doc.createPrimitive().setMaterial(mat).setIndices(copy(q.getIndices()));
  for (const s of q.listSemantics()) to.setAttribute(s, copy(q.getAttribute(s)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(to)));
  total += q.getIndices().getCount() / 3;
}
for (const [set, list] of Object.entries(WANT)) {
  if (!existsSync(SETS[set])) throw new Error(`${set}: pack not found`);
  for (const [name, w] of Object.entries(list)) {
    const [file, most, only] = [w].flat();
    const at = paths[set][file];
    if (!at) throw new Error(`no ${file}`);
    const g = await read(at, only);
    const red = file.endsWith('_blue') && paths[set][file.replace(/_blue$/, '_red')];
    if (red) {
      const o = await read(red, only && ((n) => only(n)));
      if (o.uv.length === g.uv.length) for (let i = 0; i < g.uv.length / 2; i++) if (Math.abs(o.c[i * 4] - g.c[i * 4]) + Math.abs(o.c[i * 4 + 2] - g.c[i * 4 + 2]) > 0.12) g.c[i * 4 + 3] = 0;
      if (o.uv.length !== g.uv.length) console.log(`  ${name}: its red is another shape; not repainted`);
    }
    // Fences run along x like everything else long, and whatever isn't rooted stands on its own middle.
    if (/^(palisade|palgate|stonefence)$/.test(name)) for (const a of [g.p, g.n]) for (let i = 0; i < a.length; i += 3) [a[i], a[i + 2]] = [a[i + 2], -a[i]];
    // (A windmill's sails, on their own hub: they turn.)
    if (!ROOTED.test(name)) for (const k of name === 'sails' ? [0, 1, 2] : [0, 2]) {
      let [a, b] = [1e9, -1e9];
      for (let i = k; i < g.p.length; i += 3) (a = Math.min(a, g.p[i])), (b = Math.max(b, g.p[i]));
      for (let i = k; i < g.p.length; i += 3) g.p[i] -= (a + b) / 2;
    }
    const lo = [0, 1, 2].map((k) => g.p.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), 1e9));
    const hi = [0, 1, 2].map((k) => g.p.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -1e9));
    box[name] = [...lo, ...hi].map((v) => +v.toFixed(2));
    if (LEAFY.test(name)) {
      // Leaves: whatever isn't bark (redder than it is green, and dark).
      const leaf = (t) => {
        const [r, gg, b] = [0, 1, 2].map((k) => (g.c[t * 12 + k] + g.c[t * 12 + 4 + k] + g.c[t * 12 + 8 + k]) / 3);
        return name === 'autumn' ? r > 0.25 : gg > r * 1.02 && gg > b;
      };
      await put(name, g, (t) => !leaf(t), most);
      await put(`${name}.leaf`, g, leaf, most);
    } else await put(name, g, null, most);
  }
}
await doc.transform(prune({ keepLeaves: true, keepAttributes: true, keepSolidTextures: true }), quantize({ cleanup: true, quantizeColor: 8, quantizeNormal: 8 }), unpartition());
await io.write('assets/models/p_places.glb', doc);
console.log(`p_places.glb: ${Object.keys(box).length} pieces, ${Math.round(total)} triangles, ${Math.round(statSync('assets/models/p_places.glb').size / 1024)} KB`);
if (process.argv.includes('--sizes')) console.log(JSON.stringify(box));
