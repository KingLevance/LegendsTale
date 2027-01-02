/* Everybody on the King's Stair, carved: the figures The Long Way Down puts on its steps (see tower.ts), one mesh each with
   its weapon in its hand, a third of the corners, and no picture: how light or dark each part was painted is in the corners.
   They're taken from the game itself, as it builds them, so they're the ones you've fought. Build the web version, serve it,
   and run `node scripts/pack-echoes.mjs http://localhost:8766` (it writes assets/models/m_echoes.glb). With `new` after that
   it's the two of them who are people, as they are in the new look (assets/models/m_echoes_new.glb). */
/* global globalThis, document, localStorage, sessionStorage, __scene */
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';

const ALL = [['champion', 'orcBrute', 'champion'], ['captain', 'menBlack', 'warlord'], ['bramble', 'plantWarrior', 'warlord'], ['warden', 'frostGolem', 'warlord'], ['scholar', 'necromancer', 'boneMage'], ['maw', 'boneGolem', 'warlord']];
const TRIS = 2100;
const MADE_OVER = process.argv[3] === 'new';
const WHO = MADE_OVER ? ALL.filter(([n]) => n === 'captain' || n === 'bramble') : ALL;
const [url, kept] = process.argv.slice(2).filter((a) => a !== 'new');

/** Each figure's corners and bones, out of the running game. */
async function taken() {
  if (kept && existsSync(kept)) return JSON.parse(readFileSync(kept, 'utf8'));
  const { chromium } = createRequire(import.meta.url)('playwright');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 420, height: 300 } })).newPage();
  p.setDefaultTimeout(60000);
  await p.addInitScript(() => Object.assign(globalThis, { __LEGENDSTALE_TEST__: true, __MODE: { kind: 'battle', contract: 'stair', seed: 7, from: 1 } }));
  if (MADE_OVER) await p.addInitScript(() => localStorage.setItem('legendstale.newlook', 'him'));
  await p.goto(url);
  await p.waitForSelector('input');
  await p.fill('input', 'Aria');
  await p.click('text=School of Embers');
  await p.click('text=Begin');
  await p.waitForFunction(() => !!localStorage.getItem('legendstale.save'));
  const save = await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('legendstale.save'));
    Object.assign(s.hero, { licensed: true, level: 60, renown: 40000, stair: 9 });
    return JSON.stringify(s);
  });
  await p.addInitScript((v) => sessionStorage.x || (localStorage.setItem('legendstale.save', v), (sessionStorage.x = 1)), save);
  await p.goto(url);
  await p.click('text=Continue');
  await p.waitForFunction(() => globalThis.__runtime && globalThis.__scene && !document.body.innerText.includes('TIP'), null, { timeout: 90000 });
  // (Some come in after the doors are open.)
  await p.waitForFunction((who) => who.every(([, model, as]) => __scene.buildView('boss', 1, 1, 7, false, undefined, false, { model, as, scale: 1 }).body.ch), WHO, { polling: 2000, timeout: 90000 });
  const out = await p.evaluate((who) => {
    const all = {};
    for (const [n, model, as] of who) {
      const { root } = __scene.buildView('boss', 1, 1, 7, false, undefined, false, { model, as, scale: 1 }).body;
      root.updateMatrixWorld(true);
      const e = { meshes: [] };
      let sk = null;
      root.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        const { geometry: g, material: m } = o;
        const attr = {};
        for (const k of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) {
          const a = g.attributes[k];
          if (!a) continue;
          attr[k] = [];
          for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) attr[k].push(a.getComponent(i, c));
        }
        // (What's painted at each corner.)
        const im = m.map?.image;
        const paint = [];
        for (let i = 0; im && i < attr.uv.length / 2; i++) {
          const wrap = (v) => v - Math.floor(v);
          const [u, w] = [wrap(attr.uv[i * 2] * m.map.repeat.x + m.map.offset.x), wrap(attr.uv[i * 2 + 1] * m.map.repeat.y + m.map.offset.y)];
          const q = (Math.min(im.height - 1, Math.floor(w * im.height)) * im.width + Math.min(im.width - 1, Math.floor(u * im.width))) * 4;
          paint.push(im.data[q], im.data[q + 1], im.data[q + 2]);
        }
        const r = { glow: /glow/i.test(o.name) || (!!m.emissive && m.emissiveIntensity > 1) || !m.emissive, attr, paint, index: g.index ? [...g.index.array] : null };
        if (o.isSkinnedMesh) [sk, r.bind] = [o.skeleton, o.bindMatrix.elements.slice()];
        else {
          let q = o.parent;
          while (q && !q.isBone) q = q.parent;
          // (What isn't on him at all: a light on the ground, or a cloth that's hung fresh every frame.)
          if (!q) return;
          Object.assign(r, { on: q.name, local: q.matrixWorld.clone().invert().multiply(o.matrixWorld).elements.slice() });
        }
        e.meshes.push(r);
      });
      const b0 = sk.bones[0];
      e.bones = sk.bones.map((x) => x.name);
      e.inv = sk.boneInverses.map((x) => x.elements.slice());
      e.under = sk.bones.map((x) => (x.parent?.isBone ? x.parent.name : null));
      e.out = root.matrixWorld.clone().invert().multiply(b0.matrixWorld).multiply(sk.boneInverses[0]).elements.slice();
      e.hold = root.getObjectByName('handslotr').children[0]?.quaternion.toArray() ?? [0, 0, 0, 1];
      all[n] = e;
    }
    return JSON.stringify(all);
  }, WHO);
  await b.close();
  if (kept) writeFileSync(kept, out);
  return JSON.parse(out);
}

await MeshoptSimplifier.ready;
const all = await taken();
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
const mat = doc.createMaterial('stone');
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

for (const [name] of WHO) {
  const e = all[name];
  // Everything in the figure's own measure (its feet at 0, facing +z), at rest, and no bone with a size of its own.
  const out = new THREE.Matrix4().fromArray(e.out);
  const world = e.inv.map((m) => {
    const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    out.clone().multiply(new THREE.Matrix4().fromArray(m).invert()).decompose(at, turn, size);
    return new THREE.Matrix4().compose(at, turn, new THREE.Vector3(1, 1, 1));
  });
  const pos = [];
  const nor = [];
  const col = [];
  const ji = [];
  const jw = [];
  const idx = [];
  const known = new Map();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (const m of e.meshes) {
    const bone = m.on ? e.bones.indexOf(m.on) : -1;
    // (A piece hung on a bone is set where that has it at rest: the bones' own sizes were taken off, so by its whole place.)
    const T = m.on ? out.clone().multiply(new THREE.Matrix4().fromArray(e.inv[bone]).invert()).multiply(new THREE.Matrix4().fromArray(m.local)) : out.clone().multiply(new THREE.Matrix4().fromArray(m.bind));
    const N = new THREE.Matrix3().getNormalMatrix(T);
    const { attr, paint } = m;
    const count = attr.position.length / 3;
    const mine = [];
    for (let i = 0; i < count; i++) {
      v.fromArray(attr.position, i * 3).applyMatrix4(T);
      n.fromArray(attr.normal, i * 3).applyMatrix3(N).normalize();
      const c = attr.color ? lum(...attr.color.slice(i * 3, i * 3 + 3)) : 1;
      const l = m.glow ? 1 : (paint.length ? lum(paint[i * 3], paint[i * 3 + 1], paint[i * 3 + 2]) / 255 : 1) * c;
      const J = m.on ? [bone, 0, 0, 0] : attr.skinIndex.slice(i * 4, i * 4 + 4);
      const W = m.on ? [1, 0, 0, 0] : attr.skinWeight.slice(i * 4, i * 4 + 4);
      const key = [...v.toArray().map((x) => Math.round(x * 2000)), ...n.toArray().map((x) => Math.round(x * 3)), Math.round(l * 9), m.glow].join();
      if (!known.has(key)) {
        known.set(key, pos.length / 3);
        pos.push(...v.toArray());
        nor.push(...n.toArray());
        col.push(l, m.glow ? 1 : 0, 0, 1);
        ji.push(...J.map((j, k) => (W[k] > 0 ? j : 0)));
        const sum = W[0] + W[1] + W[2] + W[3] || 1;
        jw.push(...W.map((w) => w / sum));
      }
      mine.push(known.get(key));
    }
    for (const i of m.index ?? mine.keys()) idx.push(mine[i]);
  }
  // A third of it, keeping the lines of the face.
  const extra = new Float32Array((pos.length / 3) * 5);
  for (let i = 0; i < pos.length / 3; i++) extra.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], col[i * 4], col[i * 4 + 1]], i * 5);
  const [less, error] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), new Float32Array(pos), 3, extra, 5, [0.12, 0.12, 0.12, 0.4, 1], null, TRIS * 3, 0.05, []);
  const [remap, count] = MeshoptSimplifier.compactMesh(less);
  const pick = (from, size, Kind) => {
    const a = new Kind(count * size);
    for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < size; k++) a[remap[i] * size + k] = from[i * size + k];
    return a;
  };
  const acc = (type, a, normal = false) => doc.createAccessor().setType(type).setArray(a).setNormalized(normal).setBuffer(buffer);
  const prim = doc.createPrimitive().setMaterial(mat)
    .setIndices(acc('SCALAR', new Uint16Array(less)))
    .setAttribute('POSITION', acc('VEC3', pick(pos, 3, Float32Array)))
    .setAttribute('NORMAL', acc('VEC3', pick(nor, 3, Float32Array)))
    .setAttribute('COLOR_0', acc('VEC4', Uint8Array.from(pick(col, 4, Float32Array), (x) => Math.round(Math.min(1, x) * 255)), true))
    .setAttribute('JOINTS_0', acc('VEC4', pick(ji, 4, Uint8Array)))
    .setAttribute('WEIGHTS_0', acc('VEC4', pick(jw, 4, Float32Array)));
  const nodes = e.bones.map((b) => doc.createNode(`${b}`));
  const holder = doc.createNode(name);
  e.bones.forEach((b, i) => {
    const up = e.under[i] ? e.bones.indexOf(e.under[i]) : -1;
    const local = up >= 0 ? world[up].clone().invert().multiply(world[i]) : world[i];
    const [at, turn, size] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    local.decompose(at, turn, size);
    nodes[i].setTranslation(at.toArray()).setRotation(turn.toArray());
    (up >= 0 ? nodes[up] : holder).addChild(nodes[i]);
    // (How what's in the hand lies in it, for whoever's to point it.)
    if (b === 'handslotr') nodes[i].addChild(doc.createNode('held').setRotation(e.hold));
  });
  const skin = doc.createSkin(name).setInverseBindMatrices(acc('MAT4', new Float32Array(world.flatMap((m) => m.clone().invert().toArray()))));
  for (const x of nodes) skin.addJoint(x);
  holder.addChild(doc.createNode(`${name}_body`).setMesh(doc.createMesh(name).addPrimitive(prim)).setSkin(skin));
  scene.addChild(holder);
  console.log(name, idx.length / 3, '->', less.length / 3, 'triangles,', count, 'corners, off by', error.toFixed(4));
}
await doc.transform(quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeWeight: 8 }));
const dst = new URL(MADE_OVER ? '../assets/models/m_echoes_new.glb' : '../assets/models/m_echoes.glb', import.meta.url).pathname;
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(dst, doc);
console.log(Math.round(statSync(dst).size / 1024), 'KB');
