// (v1.5.5) Cut a clip of the hero's short, and make a held pose from where it's cut:
//   node tools/characters/trim-clip.mjs www/characters/cal.glb <clip> <seconds> <new clip> [<pose clip>]
// <new clip>: <clip> from its start to <seconds>; <pose clip>: every channel held at its value at <seconds> (two keys,
// a second apart: it loops still). Used for the slide that ends down on one knee (slide_low, kneel).
import { NodeIO } from '@gltf-transform/core';
import { prune } from '@gltf-transform/functions';

const [hero, from, T, name, pose] = process.argv.slice(2), t = +T;
const io = new NodeIO(), doc = await io.read(hero), root = doc.getRoot(), buf = root.listBuffers()[0];
const src = root.listAnimations().find(a => a.getName() === from);
if (!src) throw new Error('no clip ' + from);
for (const a of root.listAnimations()) if (a !== src && (a.getName() === name || a.getName() === pose)) a.dispose();
const cut = doc.createAnimation(name), held = pose ? doc.createAnimation(pose) : null;
for (const ch of src.listChannels()) {
  const s = ch.getSampler(), I = s.getInput().getArray(), O = s.getOutput(), w = O.getElementSize(), v = O.getArray();
  // the value at t (linear between keys; a quaternion renormalised)
  let i = 0; while (i < I.length - 2 && I[i + 1] < t) i++;
  const k = Math.max(0, Math.min(1, (t - I[i]) / ((I[i + 1] - I[i]) || 1)));
  const val = Array.from({ length: w }, (_, j) => v[i * w + j] + (v[(i + 1) * w + j] - v[i * w + j]) * k);
  if (w === 4) { const n = Math.hypot(...val) || 1; for (let j = 0; j < 4; j++) val[j] /= n; }
  const keep = []; for (let j = 0; j < I.length && I[j] < t; j++) keep.push(j);
  const inC = new Float32Array([...keep.map(j => I[j]), t]), outC = new Float32Array([...keep.flatMap(j => Array.from(v.slice(j * w, j * w + w))), ...val]);
  const add = (anim, input, output) => {
    const sm = doc.createAnimationSampler().setInput(doc.createAccessor().setType('SCALAR').setArray(input).setBuffer(buf))
      .setOutput(doc.createAccessor().setType(O.getType()).setArray(output).setBuffer(buf)).setInterpolation('LINEAR');
    anim.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(ch.getTargetNode()).setTargetPath(ch.getTargetPath()).setSampler(sm));
  };
  add(cut, inC, outC);
  if (held) add(held, new Float32Array([0, 1]), new Float32Array([...val, ...val]));
}
if (name === from) src.dispose();
await doc.transform(prune({ keepLeaves: true, keepAttributes: true }));
await io.write(hero, doc);
console.log(name, 'to', t, 's;', pose || '', 'clips now', root.listAnimations().length);
