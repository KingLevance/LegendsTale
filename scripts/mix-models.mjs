/* Makes the forms that are put together out of more than one of KayKit's characters (CC0), or that are one of them in other
   colours: every one of them stands on the same skeleton (there are two sizes of it), so a head off one sits on the body of
   another. For each: whose parts, which of them, and what colour each swatch of that character's paint is to be. (The
   paint's a grid of swatches, 8 across and 4 down, counted from 0 along the top row. A swatch keeps its light and dark.)
   What comes out is what pack-models.mjs makes of the rest: one figure, one skeleton, one picture.
     KAYKIT_COLLECTION=... node scripts/mix-models.mjs [a_name ...] */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, mergeDocuments, prune, quantize, simplify, unpartition, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { statSync } from 'node:fs';
import sharp from 'sharp';

const COLLECTION = process.env.KAYKIT_COLLECTION ?? '/home/user/georgeqle/assets-kaykit-3d-characters/assets/kaykit';
const OUT = process.env.OUT ?? 'assets/models';
const S4 = 'mystery-monthly-series-4';
const S5 = 'mystery-monthly-series-5';
const S6 = 'mystery-monthly-series-6';
const FROM = {
  paladin: `${S4}/10 - April 2024 - Paladin/characters/gltf/Paladin_with_Helmet.glb`,
  wolf: `${S4}/4 - October 2023 - Werewolf/characters/gltf/Werewolf_Wolf.glb`,
  monstrosity: `${S6}/4 - October 2025 - Monstrosity/characters/Monstrosity.glb`,
  hero: `${S5}/2 - August 2024 - Superhero/characters/Superhero.glb`,
  blackKnight: `${S5}/3 - September 2024 - Black Knight/characters/BlackKnight.glb`,
  caveman: `${S5}/8 - February 2025 - Caveman/characters/Caveman.glb`,
  lorekeeper: `${S6}/1 - July 2025 - Lorekeeper/characters/Lorekeeper.glb`,
  hoarder: `${S6}/8 - February 2026 - Hoarder/characters/Hoarder.glb`,
  magicalGirl: `${S6}/11 - May 2026 - Magical Girl/characters/MagicalGirl.glb`,
  barbarian: 'adventurers-2.0/Characters/gltf/Barbarian.glb',
  bearBarbarian: 'adventurers-2.0/Characters/gltf/Barbarian_Large.glb',
  marksman: `${S6}/10 - April 2026 - Marksman/characters/Marksman.glb`,
  ranger: 'adventurers-2.0/Characters/gltf/Ranger.glb',
  engineer: 'adventurers-2.0/Characters/gltf/Engineer.glb',
  skeletonWarrior: 'skeletons-1.1/characters/gltf/Skeleton_Warrior.glb',
  skeletonMage: 'skeletons-1.1/characters/gltf/Skeleton_Mage.glb',
  skeletonRogue: 'skeletons-1.1/characters/gltf/Skeleton_Rogue.glb',
  necromancer: 'skeletons-1.1/characters/gltf/Necromancer.glb',
  bare: `${S4}/10 - April 2024 - Paladin/characters/gltf/Paladin.glb`,
  ninja: `${S4}/8 - February 2024 - Ninja/character/Ninja.glb`,
  vampire: `${S5}/4 - October 2024 - Vampire/characters/Vampire.glb`,
  witch: `${S5}/5 - November 2024 - Witch/characters/Witch.glb`,
  tiefling: `${S5}/12 - June 2025 - Tiefling/characters/Tiefling.glb`,
  orcBrute: `${S6}/2 - August 2025 - Orc Brute/characters/OrcBrute.glb`,
  cleric: `${S6}/3 - September 2025 - Cleric/characters/Cleric.glb`,
  plant: `${S6}/5 - November 2025 - Plant Warrior/characters/PlantWarrior.glb`,
  avian: `${S6}/9 - March 2026 - Avian Swordsman/characters/AvianSwordsman.glb`,
  druid: 'adventurers-2.0/Characters/gltf/Druid.glb',
  knight: 'adventurers-2.0/Characters/gltf/Knight.glb',
  mage: 'adventurers-2.0/Characters/gltf/Mage.glb',
  hooded: 'adventurers-2.0/Characters/gltf/Rogue_Hooded.glb',
  golem: 'skeletons-1.1/characters/gltf/Skeleton_Golem.glb',
};
const FUR = '#dbe8f4';
/** `eyes`: what colour glows, where something does. */
const MIXES = {
  a_thunderguard: { of: [['paladin', /Helmet|Arm|Body|Leg/, { 3: '#3f5fa8', 4: '#f2c14e', 5: '#1b2140', 6: '#2a3358', 7: '#eef4ff', 9: '#16245c', 28: '#1a2a6b', 29: '#1a2a6b', 30: '#1a2a6b' }], ['hero', /Cape/, { 9: '#2f5fe0' }]] },
  a_galerunner: { of: [['hoarder', /Head|FaceMask|CollarArmor/, { 1: '#eef6f4', 9: '#1fae9a', 3: '#cfe3df' }], ['hero', /Arm|Body|Leg/, { 8: '#f0f4ee', 9: '#178f80', 10: '#ffcf5a' }], ['hero', /Cape/, { 9: '#25b8a4' }]] },
  a_bearlord: { of: [['bearBarbarian', /BearHat|BearPelt|Head|Shoulderpad/, { 7: '#6e4c30', 8: '#a87f55', 14: '#7d5a34', 1: '#8c5a34' }], ['blackKnight', /Arm|Body|Leg/, { 0: '#4b6b45', 1: '#d79a35', 3: '#2f4030', 6: '#6b4427' }]] },
  a_forgehand: { of: [['engineer', /./, { 7: '#5b3a2c', 8: '#7a4a34', 15: '#c65a24', 17: '#e08a2e', 23: '#e08a2e', 4: '#33302f' }]] },
  a_frostwolf: { of: [['wolf', /Head|Arm|Leg/, { 9: FUR, 5: '#24508f', 15: '#2a3f66' }], ['barbarian', /Body/, { 0: FUR, 6: '#24508f', 14: '#3c5f92', 15: '#a9c4dc', 3: '#6f8fb0' }], ['skeletonWarrior', /Cloak/, { 18: '#3f86cf' }]] },
  a_lorekeeper: { of: [['lorekeeper', /./, { 11: '#5a3fae', 15: '#e2a93a', 12: '#7e3fd0', 14: '#3f7fd0' }]] },
  a_firstfire: { of: [['caveman', /./, { 1: '#4a2a20', 7: '#4a2a20', 4: '#ff8a1e', 5: '#d9742a', 6: '#3a2620' }]] },
  // (No goggles, and none of the webbing: only the hood and the leaves.)
  a_thicket: { of: [['marksman', /^(Head|Head_GhillieSuit|Body_GhillieSuit)$/, { 13: '#7a6a35', 14: '#6f9a3a', 11: '#8fb64a', 1: '#5a3a26' }], ['ranger', /Arm|Body|Leg/, { 7: '#8a5a32', 8: '#d98a2c', 5: '#a7793f', 15: '#5c4630', 19: '#6a4a30', 6: '#7a4a2c', 23: '#7a4a2c', 9: '#8c6a44' }]] },
  // (Without what she's collected.)
  a_magpie: { of: [['hoarder', /^(?!Backpack)/, { 1: '#e07a34', 9: '#3f6f9c', 14: '#5f8a4a' }]] },
  a_morningstar: { of: [['magicalGirl', /./, { 1: '#ff9ec6', 14: '#f3b02c', 13: '#fff1da', 12: '#ffe0ea', 15: '#e79a1c', 11: '#ffffff' }]] },
  // (Its wings are made in the game: see characters.ts.)
  a_seraph: { of: [['bare', /Head|Arm|Body|Leg/, { 26: '#f0cf78', 1: '#f0cf78', 3: '#f6efdf', 4: '#eeb63a', 28: '#8fc3f0', 29: '#8fc3f0', 30: '#8fc3f0', 9: '#8fc3f0', 5: '#7b86a8', 6: '#b98a4a' }]] },
  a_pixie: { of: [['magicalGirl', /Head/, { 1: '#7fd8a0', 14: '#f27ab0' }], ['druid', /Arm|Body|Leg/, { 9: '#2fa07c', 17: '#54c490', 8: '#b8d858', 5: '#e8b84a', 15: '#9a6a3c', 6: '#9a6a3c' }]] },
  a_hartknight: { of: [['druid', /Head/, { 9: '#96401c', 8: '#d8822c', 10: '#f0e2c4' }], ['knight', /Arm|Body|Leg/, { 3: '#b98a4c', 7: '#f0c860', 10: '#d8b070', 15: '#4a3226', 4: '#4a3226', 6: '#6b4427', 8: '#96401c', 9: '#efe3bc' }], ['plant', /Cloak/, { 5: '#d8822c' }]] },
  a_cinderhelm: { of: [['barbarian', /^(Head|BearHat)$/, { 7: '#7c2a1c', 8: '#a8442a', 25: '#ffb44a', 10: '#ffd9a0', 1: '#c8562a' }], ['knight', /Arm|Body|Leg/, { 3: '#4a3b3e', 7: '#e8692a', 10: '#67474a', 15: '#2d2326', 4: '#2d2326', 6: '#6b3424', 8: '#ff8f2a', 9: '#ffd08a' }], ['skeletonWarrior', /Cloak/, { 18: '#d03c20' }]] },
  a_tidecaller: { of: [['druid', /Head/, { 9: '#2a7f9f', 8: '#57b6c4', 10: '#eaf6f4', 5: '#e0b35a', 1: '#eaf6f4' }], ['mage', /Arm|Body|Leg|Cape/, { 8: '#2a6f9c', 15: '#1d4a6e', 4: '#dff2f2', 3: '#a5d6de', 5: '#e0b35a', 18: '#57c0c8', 19: '#3f6478', 10: '#4fb9c6' }]] },
  a_stormwitch: { of: [['witch', /Head|Hat|Glasses/, { 9: '#3a3f8f', 18: '#ffd640', 8: '#2b2f6c', 1: '#8f8fc0', 3: '#e0b33a', 19: '#e0b33a' }], ['mage', /Arm|Body|Leg|Cape/, { 8: '#3a3f8f', 15: '#23265a', 4: '#e8ecff', 3: '#b9c0e8', 5: '#ffd640', 18: '#ffd640', 19: '#4a4468', 10: '#ffd640' }]] },
  a_sandblade: { of: [['ninja', /Head|Mask|Headband/, { 1: '#2a1c16', 8: '#dd5a2a', 4: '#efdcae', 6: '#c85a2a', 3: '#e0ac3c' }], ['ranger', /Arm|Body|Leg|Cape/, { 7: '#c89a5a', 3: '#dcb060', 8: '#dd5a2a', 5: '#f2e2b6', 6: '#f2e2b6', 15: '#7a4a2c', 19: '#b08040', 23: '#8a5a32', 9: '#7a4a2c' }]] },
  a_whitebishop: { of: [['skeletonMage', /Skull|Jaw|Eyes/, { 9: '#f3ead6', 15: '#3f5f9c' }], ['skeletonRogue', /Hood/, { 18: '#f8f3e6' }], ['cleric', /Arm|Body|Leg/, { 9: '#f8f3e6', 10: '#efe6d0', 3: '#d9ac45', 11: '#d9ac45', 4: '#8a8296', 15: '#8a6a4c', 8: '#c0303a', 7: '#7a4f2c', 12: '#eeb63a' }]], eyes: '#ffe28a' },
  a_corsair: { of: [['ranger', /Head/, { 1: '#4a2c1e' }], ['vampire', /Arm|Body|Leg/, { 0: '#f6bd99', 9: '#1f7a72', 8: '#e8b64a', 5: '#f4efe2', 10: '#fff8e8', 12: '#d9c7a0', 7: '#4a3222' }], ['hoarder', /^(FrontPouch|CollarArmor)$/, { 5: '#7a4a2c', 3: '#c8643a' }]] },
  a_moondancer: { of: [['magicalGirl', /Head/, { 1: '#d4d8ff', 14: '#8a62f0' }], ['ninja', /Arm|Leg|Chest/, { 8: '#a88cff', 4: '#343070', 12: '#221f4a', 9: '#e6eaff', 10: '#e6eaff', 7: '#45408c', 6: '#cbb8ff', 14: '#e6eaff', 3: '#e6eaff', 0: '#f6bd99' }], ['avian', /Tail|Cloak/, { 0: '#8a62f0', 13: '#4b46a8' }]] },
  a_roseknight: { of: [['plant', /Head|Cloak/, { 6: '#cf2f5f', 5: '#3f7f45', 4: '#f27a9c' }], ['bare', /Arm|Body|Leg|Cape/, { 3: '#efd9dc', 4: '#e2a93a', 28: '#b02850', 29: '#b02850', 30: '#b02850', 9: '#b02850', 5: '#4a3340', 6: '#3f7f45' }]] },
  a_paleking: { of: [['necromancer', /Head|Crown/, { 1: '#e6ebf0', 29: '#f2f2ee', 28: '#e3e4db', 9: '#d9b657', 10: '#ffe9a8' }], ['bare', /Arm|Body|Leg|Cape/, { 3: '#565a80', 4: '#d9b657', 28: '#4a2474', 29: '#4a2474', 30: '#4a2474', 9: '#4a2474', 5: '#2a2c44', 6: '#4a4458' }]], eyes: '#c79aff' },
  a_highwayman: { of: [['hooded', /Head|Mask|Cape/, { 9: '#352d42', 8: '#8f2438', 1: '#3a2a20' }], ['vampire', /Arm|Body|Leg/, { 0: '#f6bd99', 9: '#463a5a', 8: '#8f2438', 5: '#e6dcc8', 10: '#d8cfba', 12: '#3a3140', 7: '#2a2028' }]] },
  a_starhorn: { of: [['tiefling', /Head|Tail/, { 0: '#7f7fe0', 1: '#262a5e', 9: '#ffe08a' }], ['lorekeeper', /Arm|Body|Leg/, { 0: '#7f7fe0', 11: '#262a5e', 9: '#4b4fae', 6: '#d9b04a', 3: '#cfd6ff', 5: '#d9b04a', 15: '#ffe08a', 7: '#3a3560' }]] },
  a_stormskald: { of: [['barbarian', /^Head$/, { 1: '#e8c25a' }], ['tiefling', /Arm|Body|Leg/, { 0: '#f6bd99', 3: '#a9b6cc', 4: '#2f4470', 7: '#3a62b0', 5: '#4a4a58', 6: '#7a5236', 8: '#ffd640' }], ['skeletonWarrior', /Cloak/, { 18: '#2f55c8' }]] },
  a_snowchief: { of: [['orcBrute', /./, { 0: '#86b4d0', 1: '#eef5fb', 8: '#f2ead8', 3: '#8396ac', 5: '#3f6a9c', 6: '#5f5250', 14: '#466a98', 23: '#a9c0d4', 10: '#cfe0ec', 7: '#4a4a58' }], ['bearBarbarian', /BearHat|BearPelt/, { 7: '#e9f1f8', 25: '#ffffff', 8: '#c8d8e6', 10: '#f7f3e6', 11: '#8396ac' }]] },
  // (All one grey as it comes: bone, plate, trim and cloth told apart, so there's a thing in there to look at.)
  a_karrow: { of: [['golem', /./, { 9: '#f3e8cc', 3: '#4d4169', 11: '#d9a53a', 18: '#6a2fb0', 14: '#6a2fb0', 6: '#7c2436', 22: '#3a2c44', 21: '#c0405a' }]], eyes: '#dba2ff' },
  a_stitched: { of: [['monstrosity', /./, { 6: '#4b4f86', 3: '#f0c23c', 9: '#5a3c34', 7: '#6a4a3c' }]] },
};

/** What a figure of the hero's may weigh, in triangles (there's one of them about, not an army). */
const LEAN = 8000;
const SIZE = 512;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const GLOWS = /glow/i;

/** The paint, with some of its swatches made other colours. */
async function painted(png, to) {
  const { data, info } = await sharp(Buffer.from(png)).flatten({ background: '#ffffff' }).resize(SIZE, SIZE, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const lum = (i) => (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) / 255;
  for (const [cell, hex] of Object.entries(to)) {
    const [cx, cy] = [(cell % 8) * (SIZE / 8), Math.floor(cell / 8) * (SIZE / 4)];
    const rgb = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
    let sum = 0;
    for (let y = cy; y < cy + SIZE / 4; y++) for (let x = cx; x < cx + SIZE / 8; x++) sum += lum((y * SIZE + x) * info.channels);
    const mean = sum / (SIZE / 4) / (SIZE / 8);
    for (let y = cy; y < cy + SIZE / 4; y++) {
      for (let x = cx; x < cx + SIZE / 8; x++) {
        const i = (y * SIZE + x) * info.channels;
        const k = Math.min(1.7, Math.max(0.35, lum(i) / Math.max(0.05, mean)));
        for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 * Math.min(1, k <= 1 ? rgb[c] * k : rgb[c] + (1 - rgb[c]) * (k - 1) * 0.6));
      }
    }
  }
  return sharp(data, { raw: info }).png().toBuffer();
}

/** The leaves on a hunter's cloak: rows of them drawn on strips with the rest see-through, which a phone would have to be
    asked for specially. Cut out along the drawing instead, both sides, and in two of the plain greens. */
async function cutLeaves(p, paint) {
  const { data, info } = await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).raw().toBuffer({ resolveWithObject: true });
  const tip = (u) => {
    const x = Math.min(info.width - 1, Math.max(0, Math.round(u * info.width)));
    let y = 0;
    while (y < info.height - 1 && data[(y * info.width + x) * info.channels + 3] < 128) y++;
    return y / info.height;
  };
  // Where to cut: the point of every leaf, the notch between it and the next, and once between those.
  const turns = [0.016];
  const step = 1 / 128;
  for (let u = 0.03; u < 0.97; u += step) {
    const [a, b, c] = [tip(u - 0.02), tip(u), tip(u + 0.02)];
    if (((b <= a && b < c) || (b >= a && b > c)) && u - turns.at(-1) > 0.035) turns.push(u);
  }
  turns.push(0.984);
  const cuts = turns.flatMap((u, i) => (i ? [(u + turns[i - 1]) / 2, u] : [u]));
  const [uv, P, N, J, W] = ['TEXCOORD_0', 'POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'].map((s) => p.getAttribute(s));
  const ix = p.getIndices();
  const own = Array.from({ length: P.getCount() }, (_, i) => i);
  const find = (i) => (own[i] === i ? i : (own[i] = find(own[i])));
  const tris = Array.from({ length: ix.getCount() / 3 }, (_, i) => [0, 1, 2].map((k) => ix.getScalar(i * 3 + k)));
  for (const [a, b, c] of tris) own[find(b)] = own[find(c)] = find(a);
  const strips = Map.groupBy(tris, ([a]) => find(a));
  const out = { TEXCOORD_0: [], POSITION: [], NORMAL: [], JOINTS_0: [], WEIGHTS_0: [] };
  const index = [];
  const at = (acc, i) => acc.getElement(i, []);
  for (const strip of strips.values()) {
    const point = (u, v, back, cell) => {
      let best = null;
      for (const t of strip) {
        const [a, b, c] = t.map((i) => at(uv, i));
        const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-9) continue;
        const k0 = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (v - c[1])) / det;
        const k1 = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (v - c[1])) / det;
        const k = [k0, k1, 1 - k0 - k1];
        const bad = -Math.min(...k);
        if (!best || bad < best.bad) best = { bad, k, t };
      }
      const mix = (acc) => at(acc, 0).map((_, q) => best.t.reduce((s, i, n) => s + at(acc, i)[q] * best.k[n], 0));
      const bones = new Map();
      best.t.forEach((i, n) => at(J, i).forEach((j, q) => bones.set(j, (bones.get(j) ?? 0) + Math.max(0, best.k[n]) * at(W, i)[q])));
      const four = [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4);
      while (four.length < 4) four.push([0, 0]);
      const sum = four.reduce((s, x) => s + x[1], 0);
      const n = mix(N);
      out.POSITION.push(...mix(P));
      out.NORMAL.push(...n.map((x) => (back ? -x : x)));
      out.JOINTS_0.push(...four.map((x) => x[0]));
      out.WEIGHTS_0.push(...four.map((x) => x[1] / sum));
      // (Light at the point, dark where the row above lies over it.)
      out.TEXCOORD_0.push(((cell % 8) + 0.5) / 8, (Math.floor(cell / 8) + 0.06 + 0.88 * Math.min(1, Math.max(0, (v - 0.28) / 0.72))) / 4);
      return out.POSITION.length / 3 - 1;
    };
    // Which way round the strip is: as it was made.
    const [a, b, c] = strip[0].map((i) => at(uv, i));
    const way = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0;
    for (let i = 1; i < cuts.length; i++) {
      const cell = Math.floor((i - 1) / 4) % 2 ? 11 : 14;
      for (const back of [false, true]) {
        const [u0, u1] = [cuts[i - 1], cuts[i]];
        const q = [point(u0, tip(u0), back, cell), point(u1, tip(u1), back, cell), point(u1, 1, back, cell), point(u0, 1, back, cell)];
        index.push(...(way !== back ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
      }
    }
  }
  for (const s of p.listSemantics()) if (!out[s]) p.setAttribute(s, null);
  for (const [s, acc] of Object.entries({ TEXCOORD_0: uv, POSITION: P, NORMAL: N, JOINTS_0: J, WEIGHTS_0: W })) {
    const mine = acc.clone();
    mine.setNormalized(false).setArray(s === 'JOINTS_0' ? new Uint16Array(out[s]) : new Float32Array(out[s]));
    p.setAttribute(s, mine);
  }
  p.setIndices(ix.clone().setArray(new Uint32Array(index)));
  p.setMaterial(paint);
}

async function mix(name, { of, eyes }) {
  const cols = of.length > 1 ? 2 : 1;
  const rows = Math.ceil(of.length / cols);
  const tiles = [];
  let doc = null;
  for (let n = 0; n < of.length; n++) {
    const [who, which, to] = of[n];
    const src = await io.read(`${COLLECTION}/${FROM[who]}`);
    const root = src.getRoot();
    for (const a of root.listAnimations()) {
      for (const s of a.listSamplers()) s.dispose();
      a.dispose();
    }
    const paint = root.listMaterials().find((m) => m.getBaseColorTexture() && !GLOWS.test(m.getName()));
    tiles.push({ input: await painted(paint.getBaseColorTexture().getImage(), to), left: (n % cols) * SIZE, top: Math.floor(n / cols) * SIZE });
    const [u, v] = [(n % cols) / cols, Math.floor(n / cols) / rows];
    const moved = new Set();
    for (const node of root.listNodes()) {
      const m = node.getMesh();
      if (!m) continue;
      if (!which.test(node.getName().replace(/^.*?_(?=[A-Z])/, ''))) {
        node.setMesh(null).setSkin(null);
        if (!node.listChildren().length) node.dispose();
        continue;
      }
      for (const p of m.listPrimitives()) {
        const mat = p.getMaterial();
        // (No glass in anybody's glasses: it's a second kind of paint, and see-through.)
        if (/glass/i.test(mat.getName())) {
          m.removePrimitive(p);
          continue;
        }
        if (/ghillie$/i.test(mat.getName())) await cutLeaves(p, paint);
        const at = p.getAttribute('TEXCOORD_0');
        if (moved.has(at)) continue;
        moved.add(at);
        const uv = new Float32Array(at.getCount() * 2);
        const e = [];
        for (let i = 0; i < at.getCount(); i++) {
          at.getElement(i, e);
          uv[i * 2] = u + e[0] / cols;
          uv[i * 2 + 1] = v + e[1] / rows;
        }
        at.setArray(uv).setNormalized(false);
      }
    }
    if (!doc) {
      doc = src;
      continue;
    }
    // Onto the first one's bones: the same ones by name, in whatever order they come.
    const d = doc.getRoot();
    const skin = d.listSkins()[0];
    const bones = skin.listJoints();
    const here = new Set(d.listNodes());
    const scene = d.listScenes()[0];
    mergeDocuments(doc, src);
    const body = d.listNodes().find((x) => here.has(x) && x.getMesh() && x.getSkin())?.getParentNode();
    for (const node of d.listNodes()) {
      if (here.has(node) || !node.getMesh()) continue;
      if (node.getSkin()) {
        const order = node.getSkin().listJoints().map((j) => bones.findIndex((b) => b.getName() === j.getName()));
        for (const p of node.getMesh().listPrimitives()) {
          const j = p.getAttribute('JOINTS_0');
          if (moved.has(j)) continue;
          moved.add(j);
          const e = [];
          for (let i = 0; i < j.getCount(); i++) {
            j.getElement(i, e);
            j.setElement(i, e.map((k) => order[k]));
          }
        }
        node.setSkin(skin);
        body.addChild(node);
      } else {
        const bone = node.getParentNode().getName();
        d.listNodes().find((x) => here.has(x) && x.getName() === bone).addChild(node);
      }
    }
    for (const s of d.listScenes()) if (s !== scene) s.dispose();
    for (const s of d.listSkins()) if (s !== skin) s.dispose();
    for (const node of d.listNodes()) {
      let top = node;
      while (top.getParentNode()) top = top.getParentNode();
      if (!scene.listChildren().includes(top)) node.setMesh(null);
    }
  }
  const root = doc.getRoot();
  await doc.transform(prune({ keepLeaves: true }));
  for (const node of root.listNodes()) {
    let top = node;
    while (top.getParentNode()) top = top.getParentNode();
    if (!root.listScenes()[0].listChildren().includes(top)) node.dispose();
  }
  // One picture for all of it (a JPEG: all a phone's 3D view is given the means to read).
  const all = await sharp({ create: { width: SIZE * cols, height: SIZE * rows, channels: 3, background: '#ffffff' } }).composite(tiles).jpeg({ quality: 93, chromaSubsampling: '4:4:4' }).toBuffer();
  const paint = root.listMaterials().find((m) => m.getBaseColorTexture() && !GLOWS.test(m.getName()));
  paint.getBaseColorTexture().setImage(new Uint8Array(all)).setMimeType('image/jpeg').setURI(`${name}.jpg`);
  const glow = root.listMaterials().find((m) => GLOWS.test(m.getName()));
  if (glow && eyes) {
    const c = [1, 3, 5].map((k) => (parseInt(eyes.slice(k, k + 2), 16) / 255) ** 2.2);
    glow.setBaseColorTexture(null).setEmissiveTexture(null).setBaseColorFactor([...c, 1]).setEmissiveFactor(c);
  }
  for (const m of root.listMeshes()) {
    const same = m.listPrimitives().filter((p) => p.getMaterial() !== glow);
    for (const p of same) p.setMaterial(paint);
    if (same.length < 2) continue;
    for (const p of same) for (const s of p.listSemantics()) if (!/POSITION|NORMAL|TEXCOORD_0|JOINTS_0|WEIGHTS_0/.test(s)) p.setAttribute(s, null);
    const one = joinPrimitives(same);
    for (const p of same) m.removePrimitive(p);
    m.addPrimitive(one);
  }
  for (const n of root.listNodes()) {
    const m = n.getMesh();
    if (!m) continue;
    for (const p of m.listPrimitives().slice(1)) {
      m.removePrimitive(p);
      const part = doc.createNode(`${n.getName()}_Glow`).setMesh(doc.createMesh(`${m.getName()}_Glow`).addPrimitive(p)).setSkin(n.getSkin());
      part.setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale());
      n.getParentNode().addChild(part);
    }
  }
  const count = () => root.listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + (p.getIndices()?.getCount() ?? 0) / 3, 0), 0);
  const full = count();
  if (full > LEAN * 1.1) {
    await MeshoptSimplifier.ready;
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: LEAN / full, error: 0.02 }));
  }
  await doc.transform(prune({ keepLeaves: true }), dedup(), quantize({ cleanup: true }), unpartition());
  for (const acc of root.listAccessors()) if (acc.listParents().every((p) => p === root)) acc.dispose();
  const file = `${OUT}/${name}.glb`;
  await io.write(file, doc);
  console.log(`${name}: ${root.listNodes().filter((n) => n.getMesh()).map((n) => n.getName()).join(' ')} | ${root.listSkins().length} skin, ${root.listMaterials().length} paint, ${root.listTextures().length} picture, ${Math.round(count())} of ${full} tris, ${Math.round(statSync(file).size / 1024)} KB`);
}

const only = process.argv.slice(2);
for (const [name, def] of Object.entries(MIXES)) if (!only.length || only.includes(name)) await mix(name, def);
