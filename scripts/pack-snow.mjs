/* The snow creatures (scripts/rig-snow.py) packed for the game: points that are the same joined, numbers in as few bytes
   as they need.   node scripts/pack-snow.mjs in.glb assets/models/m_name.glb */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, weld } from '@gltf-transform/functions';
import { statSync } from 'node:fs';

const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
await doc.transform(dedup(), weld(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeWeight: 8 }));
await io.write(dst, doc);
console.log(dst, Math.round(statSync(dst).size / 1024), 'KB');
