// only the named clips kept in a GLB (the rest pruned):  node glb_keep_clips.mjs <in.glb> <out.glb> <clip>...
import { NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';
const [src, out, ...keep] = process.argv.slice(2);
const io = new NodeIO(), doc = await io.read(src);
for (const a of doc.getRoot().listAnimations()) if (!keep.includes(a.getName())) a.dispose();
await doc.transform(prune());
await io.write(out, doc);
console.log('kept', doc.getRoot().listAnimations().map(a => a.getName()).join(' '));
