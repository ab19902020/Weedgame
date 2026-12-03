// Builds the hero (Cal) from a character rigged by Meshy (v0.99.4): the rigged GLB, plus one GLB per animation from
// Meshy's animation library (each the same 24-bone skeleton with its skin), merged into one file with every clip
// named as the game asks for it (riggedPeople.js ROLES.cal).
//
//   npm i --no-save @gltf-transform/core@4.1.1 @gltf-transform/functions@4.1.1 sharp@0.33.5
//   node tools/characters/prepare-meshy-hero.mjs <rigged.glb> <anims dir> www/characters/cal.glb
//
// <anims dir> holds <clip name>.glb for each clip (walk.glb, run.glb, standing_relax.glb, ...).
// What it does:
//  1. Drops the rigged file's own placeholder clip and copies each animation's channels on to the matching bones.
//  2. Makes travelling clips loop on the spot: the hips' net ground travel over the clip is removed linearly (the
//     game moves the character), and reports the speed each clip covered, for ROLES.cal walkSpeed / runSpeed.
//     Parkour clips that carry the body somewhere (a vault, a slide, a climb: ROOT below) instead have their root
//     motion taken out entirely, the hips pinned where they start, and print the path they took (forward and up, in
//     metres, 16 steps) for parkour.js to move the character along, so feet and hands stay where the clip puts them.
//  3. Drops redundant keyframes and re-encodes the texture as a 1024 px JPEG.
import { NodeIO } from '@gltf-transform/core';
import { resample, prune, dedup, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [rigged, dir, out] = process.argv.slice(2);
const io = new NodeIO();
const doc = await io.read(rigged);
const root = doc.getRoot(), buf = root.listBuffers()[0];
for (const a of root.listAnimations()) a.dispose();
const byName = new Map(root.listNodes().map(n => [n.getName(), n]));
// (the hips' height in the rest pose, to scale travel into metres in the report)
const travelled = {}, paths = {};
// root motion taken out whole: forward (and, for the climbs, up) is the game's to do (parkour.js PATHS)
const ROOT = { vault: 'xz', slide: 'xz', land_roll: 'xz', wall_flip: 'xz', climb_wall: 'xyz', jump_grab: 'xyz', jump_down: 'xyz' };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.glb')).sort()) {
  const name = path.basename(f, '.glb');
  const src = (await io.read(path.join(dir, f))).getRoot().listAnimations()[0];
  if (!src) { console.warn('no clip in', f); continue; }
  const anim = doc.createAnimation(name);
  for (const ch of src.listChannels()) {
    const node = byName.get(ch.getTargetNode()?.getName()); if (!node) continue;
    const s = ch.getSampler(), I = s.getInput(), O = s.getOutput();
    const inA = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(I.getArray())).setBuffer(buf);
    const outA = doc.createAccessor().setType(O.getType()).setArray(new Float32Array(O.getArray())).setBuffer(buf);
    if (ch.getTargetPath() === 'translation' && node.getName() === 'Hips' && ROOT[name]) {
      const n = inA.getCount(), t0 = inA.getScalar(0), t1 = inA.getScalar(n - 1), a = outA.getElement(0, [0, 0, 0]), v = [0, 0, 0], ys = ROOT[name].includes('y');
      const at = t => { let i = 0; while (i < n - 2 && inA.getScalar(i + 1) < t) i++; const ta = inA.getScalar(i), tb = inA.getScalar(i + 1), k = Math.max(0, Math.min(1, (t - ta) / (tb - ta || 1))), p = outA.getElement(i, [0, 0, 0]), q = outA.getElement(i + 1, [0, 0, 0]); return p.map((x, j) => x + (q[j] - x) * k); };
      // (rig units are centimetres; +z is the way the character faces)
      paths[name] = { dur: +(t1 - t0).toFixed(3), f: [], y: [] };
      for (let k = 0; k <= 16; k++) { const p = at(t0 + (t1 - t0) * k / 16); paths[name].f.push(+((p[2] - a[2]) / 100).toFixed(3)); paths[name].y.push(ys ? +((p[1] - a[1]) / 100).toFixed(3) : 0); }
      for (let i = 0; i < n; i++) { outA.getElement(i, v); outA.setElement(i, [a[0], ys ? a[1] : v[1], a[2]]); }
    } else if (ch.getTargetPath() === 'translation' && node.getName() === 'Hips') {
      // in place: the net ground travel taken out linearly (height kept: the bob, a crouch, a jump's arc)
      const n = inA.getCount(), t0 = inA.getScalar(0), t1 = inA.getScalar(n - 1), a = outA.getElement(0, [0, 0, 0]), b = outA.getElement(n - 1, [0, 0, 0]), v = [0, 0, 0];
      travelled[name] = { d: Math.hypot(b[0] - a[0], b[2] - a[2]), t: t1 - t0 };
      for (let i = 0; i < n; i++) {
        const k = (inA.getScalar(i) - t0) / Math.max(1e-6, t1 - t0);
        outA.getElement(i, v); outA.setElement(i, [v[0] - (b[0] - a[0]) * k, v[1], v[2] - (b[2] - a[2]) * k]);
      }
    }
    const smp = doc.createAnimationSampler().setInput(inA).setOutput(outA).setInterpolation(s.getInterpolation());
    anim.addSampler(smp).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath(ch.getTargetPath()).setSampler(smp));
  }
}
// 4. the game's bone names (combat.js and armIK.js pose the arms, spine and head by name, as on the old hero's
// rig): Meshy's spine runs Spine02 (lowest) > Spine01 > Spine (chest), the old one Spine > Spine01 > Spine02 (chest)
const RENAME = { Spine02: 'Spine', Spine: 'Spine02', neck: 'Neck', LeftShoulder: 'L_Clavicle', RightShoulder: 'R_Clavicle', LeftArm: 'L_Upperarm', RightArm: 'R_Upperarm',
  LeftForeArm: 'L_Forearm', RightForeArm: 'R_Forearm', LeftHand: 'L_Hand', RightHand: 'R_Hand' };
const nodesNow = root.listNodes();
for (const n of nodesNow) if (RENAME[n.getName()]) n.setName('§' + RENAME[n.getName()]);
for (const n of nodesNow) if (n.getName().startsWith('§')) n.setName(n.getName().slice(1));
// 5. finger anchors: Meshy's hands are one bone, but the arm IK reads the hand's axes (wrist to knuckles, index to
// little finger, the palm's side) from finger joints. Unskinned joints are added under each hand where the fingers
// are in the rest (T) pose: knuckles 8.5 cm out along the hand, index forward, little finger back, the thumb forward
// and below. Nothing is weighted to them, so they only steer the IK.
{
  const W = n => n.getWorldMatrix();
  const pos = m => [m[12], m[13], m[14]];
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k);
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const invAffine = m => {   // inverse of a column-major affine 4x4
    const a = m[0], b = m[4], c = m[8], d = m[1], e = m[5], f = m[9], g = m[2], h = m[6], i = m[10];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
    const r = [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map(v => v / det);
    const t = [m[12], m[13], m[14]];
    const tr = [-(r[0] * t[0] + r[1] * t[1] + r[2] * t[2]), -(r[3] * t[0] + r[4] * t[1] + r[5] * t[2]), -(r[6] * t[0] + r[7] * t[1] + r[8] * t[2])];
    return p => [r[0] * p[0] + r[1] * p[1] + r[2] * p[2] + tr[0], r[3] * p[0] + r[4] * p[1] + r[5] * p[2] + tr[1], r[6] * p[0] + r[7] * p[1] + r[8] * p[2] + tr[2]];
  };
  const by = new Map(root.listNodes().map(n => [n.getName(), n]));
  const head = pos(W(by.get('Head'))), front = pos(W(by.get('headfront')));
  const fwd = norm([front[0] - head[0], 0, front[2] - head[2]]), down = [0, -1, 0];
  const skinN = root.listSkins()[0];
  for (const s of ['L', 'R']) {
    const hand = by.get(s + '_Hand'), fore = by.get(s + '_Forearm');
    const hp = pos(W(hand)), out = norm(sub(hp, pos(W(fore)))), toLocal = invAffine(W(hand));
    const add3 = (name, parent, world) => {
      const local = toLocal(world), pw = parent === hand ? null : parent;
      const node = doc.createNode(name).setTranslation(pw ? sub(local, toLocal(pos(W(pw)))) : local);
      parent.addChild(node); skinN.addJoint(node); return node;
    };
    // (identity inverse-bind matrices would be wrong for joints, but nothing is weighted to these; three.js still
    // wants one per joint, so the skin's matrix list is padded below)
    [['Index', 0.03], ['Mid', 0.01], ['Ring', -0.01], ['Pinky', -0.03]].forEach(([f, side]) => {
      let parent = hand;
      for (let k = 1; k <= 3; k++) {
        const p = add(add(hp, mul(out, 0.085 + 0.028 * (k - 1))), mul(fwd, side));
        parent = add3(`${s}_${f}${k}`, parent, p);
      }
    });
    let parent = hand; const tdir = norm(add(out, mul(fwd, 0.9)));
    const t0 = add(add(add(hp, mul(out, 0.03)), mul(fwd, 0.03)), mul(down, 0.012));
    for (let k = 1; k <= 3; k++) parent = add3(`${s}_Thumb${k}`, parent, add(t0, mul(tdir, 0.03 * (k - 1))));
  }
  // pad the inverse-bind matrices for the added joints (identity: they deform nothing)
  const ibm = skinN.getInverseBindMatrices(), have = ibm.getCount(), need = skinN.listJoints().length;
  if (need > have) {
    const arr = new Float32Array(need * 16); arr.set(ibm.getArray());
    for (let i = have; i < need; i++) arr.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16);
    skinN.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(arr).setBuffer(buf));
  }
}
// 6. (v1.1.3) the textures. Meshy's atlas packs hundreds of small pieces edge to edge, so the mip levels a phone
// samples him at blended neighbouring pieces (white trainers, the T-shirt, Meshy's silvery seam streaks) into his
// jeans and jacket: white blotches, as if you could see through him. tools/characters/rebake-atlas.py re-packs the
// same pieces with wide margins and bakes his colour and normal maps on to that layout (margins filled with each
// piece's own colour), apply-atlas-uv.mjs puts the new UVs on the rigged GLB, and BASE / NORMAL (env) are the baked
// maps: colour at 2048 px, the normal map at 1024
if (process.env.BASE) {
  const mat = root.listMaterials()[0], tex = mat.getBaseColorTexture();
  tex.setImage(fs.readFileSync(process.env.BASE)).setMimeType('image/jpeg');
  if (process.env.NORMAL) mat.setNormalTexture(doc.createTexture('normal').setImage(fs.readFileSync(process.env.NORMAL)).setMimeType('image/jpeg'));
}
await doc.transform(dedup(), resample({ tolerance: 1e-4 }), prune(), textureCompress({ encoder: sharp, targetFormat: 'jpeg', resize: [2048, 2048], quality: 88 }));
await io.write(out, doc);
const r = (await io.read(out)).getRoot();
console.log(`clips ${r.listAnimations().length}: ${r.listAnimations().map(a => a.getName()).join(', ')}`);
console.log('ground travel per clip (rig units / s):', Object.fromEntries(Object.entries(travelled).filter(([, v]) => v.d > 0.05).map(([k, v]) => [k, +(v.d / v.t).toFixed(3)])));
console.log('root paths (parkour.js PATHS):', JSON.stringify(paths));
console.log('size', fs.statSync(out).size);
