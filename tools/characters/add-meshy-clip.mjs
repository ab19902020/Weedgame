// (v1.3.7) One more clip from Meshy's animation library on to the hero (Cal) as he is, without building him again
// from all his sources (prepare-meshy-hero.mjs does the whole set): the clip's channels copied on to his bones by
// name, under the name the game asks for, and its root motion taken out the same way.
//
//   npm i --no-save @gltf-transform/core@4.1.1 @gltf-transform/functions@4.1.1
//   node tools/characters/add-meshy-clip.mjs www/characters/cal.glb <clip.glb> <name> <root>
// (v1.3.8) <clip.glb>#<clip> takes that clip out of a file with several (tripo_to_cal.py's), otherwise its first.
//
// root: 'xyz' (the hips pinned where they start; prints the path forward and up, in metres, at 17 even steps, for
// parkour.js to move him along: a climb), 'xz' (forward only taken out) or 'loop' (travel taken out linearly, so it
// loops on the spot; prints the speed it covered, forward and up, in m/s: a ladder, a run).
// A clip of that name already there is replaced.
import { NodeIO } from '@gltf-transform/core';
import { resample, prune } from '@gltf-transform/functions';

const [hero, clip, name, mode = 'loop'] = process.argv.slice(2);
const io = new NodeIO();
const doc = await io.read(hero);
const root = doc.getRoot(), buf = root.listBuffers()[0];
for (const a of root.listAnimations()) if (a.getName() === name) a.dispose();
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
// (his arms and neck were renamed when the fingers were added: Meshy's names on the left)
const RENAME = { neck: 'Neck', LeftShoulder: 'L_Clavicle', LeftArm: 'L_Upperarm', LeftForeArm: 'L_Forearm', LeftHand: 'L_Hand',
  RightShoulder: 'R_Clavicle', RightArm: 'R_Upperarm', RightForeArm: 'R_Forearm', RightHand: 'R_Hand' };
const [file, pick] = clip.split('#');
const all = (await io.read(file)).getRoot().listAnimations(), src = pick ? all.find(a => a.getName() === pick) : all[0];
if (!src) throw new Error('no clip in ' + clip);
const anim = doc.createAnimation(name);
let report = null;
for (const ch of src.listChannels()) {
  const nm = ch.getTargetNode()?.getName(), node = byName.get(nm) || byName.get(RENAME[nm]);
  if (!node) { console.warn('no bone for', nm); continue; }
  const s = ch.getSampler(), I = s.getInput(), O = s.getOutput();
  const inA = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(I.getArray())).setBuffer(buf);
  const outA = doc.createAccessor().setType(O.getType()).setArray(new Float32Array(O.getArray())).setBuffer(buf);
  if (ch.getTargetPath() === 'translation' && node.getName() === 'Hips') {
    // (rig units are centimetres; +z is the way the character faces, +y up)
    const n = inA.getCount(), t0 = inA.getScalar(0), t1 = inA.getScalar(n - 1), a = outA.getElement(0, [0, 0, 0]), b = outA.getElement(n - 1, [0, 0, 0]), v = [0, 0, 0];
    const at = t => { let i = 0; while (i < n - 2 && inA.getScalar(i + 1) < t) i++; const ta = inA.getScalar(i), tb = inA.getScalar(i + 1), k = Math.max(0, Math.min(1, (t - ta) / (tb - ta || 1))), p = outA.getElement(i, [0, 0, 0]), q = outA.getElement(i + 1, [0, 0, 0]); return p.map((x, j) => x + (q[j] - x) * k); };
    if (mode === 'loop') {
      const dur = t1 - t0 || 1;
      for (let i = 0; i < n; i++) { const k = (inA.getScalar(i) - t0) / dur; outA.getElement(i, v); outA.setElement(i, [v[0] - (b[0] - a[0]) * k, v[1] - (b[1] - a[1]) * k, v[2] - (b[2] - a[2]) * k]); }
      report = { dur: +dur.toFixed(3), forward: +((b[2] - a[2]) / 100 / dur).toFixed(3), up: +((b[1] - a[1]) / 100 / dur).toFixed(3) };
    } else {
      const ys = mode.includes('y');
      report = { dur: +(t1 - t0).toFixed(3), f: [], y: [] };
      for (let k = 0; k <= 16; k++) { const p = at(t0 + (t1 - t0) * k / 16); report.f.push(+((p[2] - a[2]) / 100).toFixed(3)); report.y.push(ys ? +((p[1] - a[1]) / 100).toFixed(3) : 0); }
      for (let i = 0; i < n; i++) { outA.getElement(i, v); outA.setElement(i, [a[0], ys ? a[1] : v[1], a[2]]); }
    }
  }
  const sm = doc.createAnimationSampler().setInput(inA).setOutput(outA).setInterpolation(s.getInterpolation());
  anim.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(ch.getTargetPath()).setSampler(sm));
}
await doc.transform(resample(), prune({ keepLeaves: true, keepAttributes: true }));
await io.write(hero, doc);
console.log(name, mode, JSON.stringify(report), 'clips now', root.listAnimations().length);
