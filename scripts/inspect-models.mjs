import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f);
  const r = doc.getRoot();
  console.log('==', f.split('/').pop());
  console.log(' clips:', r.listAnimations().map((a) => `${a.getName()}(${a.listSamplers()[0]?.getInput()?.getMax([])?.[0]?.toFixed(2)})`).join(' '));
  console.log(' meshes:', r.listNodes().filter((n) => n.getMesh()).map((n) => n.getName() + (n.getSkin() ? '*' : '')).join(' '));
  console.log(' bones w/ hand/slot:', r.listNodes().filter((n) => /hand|slot|head|chest/i.test(n.getName())).map((n) => n.getName()).join(' '));
  console.log(' mats:', r.listMaterials().map((m) => m.getName()).join(' '), '| tex:', r.listTextures().map((t) => t.getMimeType() + ' ' + t.getImage()?.length).join(' '));
}
