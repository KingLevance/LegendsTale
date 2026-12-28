/* The last of it for the reaper (see rig-reaper.py): its picture made smaller, and its numbers.
     node scripts/pack-reaper.mjs <from rig-reaper.py>.glb assets/models/m_reaper.glb */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, quantize, unpartition } from '@gltf-transform/functions';
import sharp from 'sharp';

const [from, to] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(from);
for (const t of doc.getRoot().listTextures()) t.setImage(new Uint8Array(await sharp(Buffer.from(t.getImage())).resize(1024, 1024).jpeg({ quality: 80 }).toBuffer())).setMimeType('image/jpeg');
// (Where each point of it is stays as it was: reaperprops.ts reads that in the reaper's own measure.)
await doc.transform(prune(), quantize({ pattern: /^(NORMAL|TEXCOORD|JOINTS|WEIGHTS)/, quantizeNormal: 8, quantizeWeight: 8 }), unpartition());
await io.write(to, doc);
