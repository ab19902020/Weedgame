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
// Then run tools/characters/settle-shoulders.mjs on the result (v1.3.5): it takes the shrug out of the brisk walk
// (walk_fast), its clavicles lowered and its neck and head carried as in the walk.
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
const ROOT = { vault: 'xz', slide: 'xz', land_roll: 'xz', wall_flip: 'xz', climb_wall: 'xyz', jump_grab: 'xyz', jump_down: 'xyz',
  // (v1.1.3) knocked off his feet and up again (falls.js moves him along these, away from what hit him)
  knock_down: 'xz', knock_down1: 'xz', blown_back: 'xz', fly_up: 'xz', falling_down: 'xz', shot_back_fall: 'xz',
  stand_up1: 'xz', stand_up2: 'xz', stand_up3: 'xz',
  // (v1.3.1) tasered (stiffens, shakes, drops face down) and thrown off a motorbike (falls.js, mxRider.js)
  tased: 'xz', bike_crash: 'xz' };
// (v1.3.1) clips that sit him off the ground (text-to-motion's own floor): lowered this far, in metres (bike_crash
// ends in its roll 12 cm up; it starts with his feet at peg height, as it should)
const DROP = { bike_crash: 0.1 };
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
      for (let i = 0; i < n; i++) { outA.getElement(i, v); outA.setElement(i, [a[0], (ys ? a[1] : v[1]) - (DROP[name] || 0) * 100, a[2]]); }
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
// 5. (v1.1.3) fingers. Meshy's hands are one bone each, so he held every gun with a flat, open palm. His hands are
// modelled with the four fingers side by side and the thumb apart, so real joints are added under each hand (three
// per finger and thumb, the names armIK.js curls) and the hand's vertices are shared out to them: across the hand by
// which finger they belong to, along it by phalanx, blended over each knuckle so the skin bends rather than creases.
// Positions come from his own mesh in the rest (T) pose: the hand bone at the wrist, the knuckles 11 cm out, the
// fingertips 19-22 cm out, the index forward, the thumb forward and out from the base of the palm.
{
  const pos = m => [m[12], m[13], m[14]];
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k) => a.map(v => v * k);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const mm = (a, b) => { const r = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) for (let k = 0; k < 4; k++) r[c * 4 + rr] += a[k * 4 + rr] * b[c * 4 + k]; return r; };
  const xf = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
  const inv = m => {   // general 4x4 inverse (column-major)
    const r = new Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
    const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    r[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; r[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; r[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; r[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    r[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; r[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; r[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; r[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    r[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; r[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; r[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; r[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    r[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; r[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; r[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; r[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return r;
  };
  const by = new Map(root.listNodes().map(n => [n.getName(), n]));
  const head = pos(by.get('Head').getWorldMatrix()), front = pos(by.get('headfront').getWorldMatrix());
  const skinN = root.listSkins()[0], ibmA = skinN.getInverseBindMatrices();
  const ibms = skinN.listJoints().map((j, i) => ibmA.getElement(i, []));
  const prims = root.listMeshes().flatMap(m => m.listPrimitives()).filter(p => p.getAttribute('JOINTS_0'));
  const FING = [['Index', 0.031, 0.207], ['Mid', 0.009, 0.217], ['Ring', -0.013, 0.208], ['Pinky', -0.035, 0.189]];   // across (m), tip (m)
  const KNUCKLE = 0.112, SEG = [0.45, 0.30, 0.25];
  const plan = [];   // per hand: the vertex weights to share out once the joints exist
  for (const s of ['L', 'R']) {
    const hand = by.get(s + '_Hand'), fore = by.get(s + '_Forearm'), hw = hand.getWorldMatrix(), hp = pos(hw);
    const out = norm(sub(hp, pos(fore.getWorldMatrix())));
    let fwd = sub(front, head); fwd = norm(sub(fwd, mul(out, dot(fwd, out))));
    let up = norm(cross(out, fwd)); if (up[1] < 0) up = mul(up, -1);
    const at = (a, b, c) => add(hp, add(mul(out, a), add(mul(fwd, b), mul(up, c))));
    const toLocal = inv(hw);
    const joint = (name, parent, world) => {
      const pw = parent.getWorldMatrix(), local = xf(inv(pw), world);
      const node = doc.createNode(name).setTranslation(local); parent.addChild(node); skinN.addJoint(node); return node;
    };
    const chains = {};
    for (const [f, b, tip] of FING) {
      const len = tip - KNUCKLE; let parent = hand, a = KNUCKLE; chains[f] = [];
      for (let k = 0; k < 3; k++) { parent = joint(`${s}_${f}${k + 1}`, parent, at(a, b, 0.012)); chains[f].push({ node: parent, a }); a += len * SEG[k]; }
    }
    // the thumb leaves the palm 2.5 cm from the wrist and points forward and a little out, its tip on the palm side
    const T0 = [0.022, 0.034, -0.002], T1 = [0.082, 0.088, -0.008];
    chains.Thumb = [];
    { let parent = hand; for (let k = 0; k < 3; k++) { const t = [0, 0.4, 0.72][k]; const p = T0.map((v, i) => v + (T1[i] - v) * t); parent = joint(`${s}_Thumb${k + 1}`, parent, at(...p)); chains.Thumb.push({ node: parent, t }); } }
    plan.push({ s, hand, out, fwd, up, hp, chains, T0, T1 });
  }
  // inverse-bind matrices for the new joints: at rest each moves its vertices exactly as the hand did
  const joints = skinN.listJoints(), jIndex = new Map(joints.map((j, i) => [j, i]));
  const arr = new Float32Array(joints.length * 16);
  joints.forEach((j, i) => arr.set(i < ibms.length ? ibms[i] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], i * 16));
  for (const P of plan) {
    const hi = jIndex.get(P.hand), B = mm(P.hand.getWorldMatrix(), ibms[hi]);
    for (const ch of Object.values(P.chains)) for (const { node } of ch) arr.set(mm(inv(node.getWorldMatrix()), B), jIndex.get(node) * 16);
    P.hi = hi; P.B = B;
  }
  skinN.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(arr).setBuffer(buf));
  // share the hand's weight out: smoothstep across each knuckle, a soft edge between neighbouring fingers
  const ramp = (x, c, w) => { const t = Math.max(0, Math.min(1, (x - c + w) / (2 * w))); return t * t * (3 - 2 * t); };
  for (const prim of prims) {
    const PA = prim.getAttribute('POSITION'), JA = prim.getAttribute('JOINTS_0'), WA = prim.getAttribute('WEIGHTS_0');
    const Jn = new Uint16Array(JA.getCount() * 4), Wn = new Float32Array(WA.getCount() * 4);
    let moved = 0;
    for (let v = 0; v < PA.getCount(); v++) {
      const j = JA.getElement(v, []), w = WA.getElement(v, []);
      const infl = new Map(); j.forEach((x, k) => { if (w[k] > 0) infl.set(x, (infl.get(x) || 0) + w[k]); });
      for (const P of plan) {
        const hwt = infl.get(P.hi); if (!hwt) continue;
        const p = xf(P.B, PA.getElement(v, [])), d = sub(p, P.hp), a = dot(d, P.out), b = dot(d, P.fwd), c = dot(d, P.up);
        const share = new Map();   // joint -> fraction of the hand's weight
        // the thumb: forward of the fingers' edge, short of the knuckles
        const tAx = sub(P.T1, P.T0), tl = Math.hypot(...tAx), t = ((a - P.T0[0]) * tAx[0] + (b - P.T0[1]) * tAx[1] + (c - P.T0[2]) * tAx[2]) / (tl * tl);
        const thumbW = ramp(b, 0.043, 0.004) * (1 - ramp(a, 0.10, 0.01)) * ramp(t, 0.12, 0.08);
        if (thumbW > 0) {
          const ch = P.chains.Thumb, k1 = ramp(t, 0.4, 0.06), k2 = ramp(t, 0.72, 0.05);
          share.set(ch[0].node, thumbW * (1 - k1)); share.set(ch[1].node, thumbW * k1 * (1 - k2)); share.set(ch[2].node, thumbW * k2);
        }
        const fingerW = (1 - thumbW) * ramp(a, KNUCKLE, 0.014);
        if (fingerW > 0) {
          // which finger: nearest centre, blended over the last 3 mm before the halfway line to the next
          const ws = FING.map(([, fb]) => Math.max(0, 0.011 + 0.003 - Math.abs(b - fb)));
          const sum = ws.reduce((x, y) => x + y, 0) || 1;
          FING.forEach(([f, fb, tip], i) => {
            let wf = sum ? ws[i] / sum : 0;
            if (!ws.some(x => x > 0)) wf = (i === (b > 0 ? 0 : 3)) ? 1 : 0;   // beyond the outer fingers
            if (wf <= 0) return;
            const ch = P.chains[f], k1 = ramp(a, ch[1].a, 0.009), k2 = ramp(a, ch[2].a, 0.007);
            share.set(ch[0].node, (share.get(ch[0].node) || 0) + fingerW * wf * (1 - k1));
            share.set(ch[1].node, (share.get(ch[1].node) || 0) + fingerW * wf * k1 * (1 - k2));
            share.set(ch[2].node, (share.get(ch[2].node) || 0) + fingerW * wf * k2);
          });
        }
        let taken = 0;
        for (const [n, f] of share) if (f > 1e-3) { infl.set(jIndex.get(n), (infl.get(jIndex.get(n)) || 0) + hwt * f); taken += f; }
        if (taken > 0) { infl.set(P.hi, hwt * (1 - taken)); moved++; }
      }
      const top = [...infl].filter(([, x]) => x > 1e-4).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((x, y) => x + y[1], 0) || 1;
      top.forEach(([ji, x], k) => { Jn[v * 4 + k] = ji; Wn[v * 4 + k] = x / tot; });
    }
    prim.setAttribute('JOINTS_0', doc.createAccessor().setType('VEC4').setArray(Jn).setBuffer(buf));
    prim.setAttribute('WEIGHTS_0', doc.createAccessor().setType('VEC4').setArray(Wn).setBuffer(buf));
    console.log('finger skinning: vertices moved to finger joints', moved);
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
