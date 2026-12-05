// (v1.3.5) Settles a clip's shoulders: lowers each clavicle to the angle it has in a reference clip, keeping the clip's
// own shoulder motion and the swing of the arms, and carries the neck and head on the chest as the reference does.
// Edits the GLB in place (no dependencies).
//
//   node tools/characters/settle-shoulders.mjs www/characters/cal.glb [clip ...]   (default: walk_fast, against walk)
//
// Cal's brisk street walk (Meshy text-to-motion, retargeted) carried a shrug: his right shoulder joint level with the
// base of his neck and the left nearly so, where his walk has both about 7.5 cm below it. The clavicle points at the
// shoulder joint along its own +Y, in its parent's (Spine02's) frame, where +Y runs up the spine. For each side:
//  - the clavicle's mean direction over the clip, and the reference clip's, give the clip's mean elevation and the
//    target one; one fixed rotation R about the horizontal axis brings the first down to the second, the clip's own
//    forward and back roll of the shoulder kept. R taken first (R * q, in the parent's frame) commutes with the
//    quaternion slerp between keys, so every frame of the clavicle's track is lowered by exactly R;
//  - the upper arm's keys get the inverse, as seen through the clavicle at that moment (q' = qc^-1 R^-1 qc q), so the
//    arm hangs and swings exactly as it did, from a shoulder joint that is now lower;
//  - the shrug had pressed the neck back (15° behind the chest's axis, against 1° in the walk) and dropped the chin
//    (the head 14° further forward than in the walk): the neck's mean direction, and the head's as seen from the
//    chest, are turned to the walk's the same way, every frame by the same fixed rotation, so the head's own bob stays.
import fs from 'node:fs';

const [file, ...want] = process.argv.slice(2);
if (!file) { console.error('usage: node settle-shoulders.mjs <file.glb> [clip ...]'); process.exit(1); }
const clips = want.length ? want : ['walk_fast'], REF = 'walk';

const buf = fs.readFileSync(file);
if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
const jsonLen = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
const binAt = 20 + jsonLen, bin = buf.subarray(binAt + 8, binAt + 8 + buf.readUInt32LE(binAt));
const names = json.nodes.map(n => n.name);

const N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function accessor(i) {
  const a = json.accessors[i], bv = json.bufferViews[a.bufferView], n = N[a.type];
  if (a.componentType !== 5126) throw new Error('accessor ' + i + ' is not float');
  const stride = bv.byteStride || n * 4, off = (bv.byteOffset || 0) + (a.byteOffset || 0);
  return {
    count: a.count,
    get: k => Array.from({ length: n }, (_, c) => bin.readFloatLE(off + k * stride + c * 4)),
    set: (k, v) => v.forEach((x, c) => bin.writeFloatLE(x, off + k * stride + c * 4)),
    a,
  };
}
// quaternions [x, y, z, w]
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const conj = q => [-q[0], -q[1], -q[2], q[3]];
const norm = q => { const l = Math.hypot(...q); return q.map(x => x / l); };
const rot = (q, v) => mul(mul(q, [...v, 0]), conj(q)).slice(0, 3);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
function slerp(a, b, t) {
  let d = dot(a, b); if (d < 0) { b = b.map(x => -x); d = -d; }
  if (d > 0.9995) return norm(a.map((x, i) => x + (b[i] - x) * t));
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return a.map((x, i) => x * wa + b[i] * wb);
}
// a sampled rotation track: its key times and values, and its value at any time (as three.js plays it: slerp)
function track(anim, node) {
  const ch = anim.channels.find(c => names[c.target.node] === node && c.target.path === 'rotation');
  if (!ch) throw new Error(`${anim.name}: no rotation track on ${node}`);
  const s = anim.samplers[ch.sampler], ti = accessor(s.input), out = accessor(s.output);
  if ((s.interpolation || 'LINEAR') !== 'LINEAR') throw new Error(`${anim.name} ${node}: not linear`);
  const T = Array.from({ length: ti.count }, (_, k) => ti.get(k)[0]), Q = Array.from({ length: out.count }, (_, k) => out.get(k));
  const at = t => {
    if (t <= T[0]) return Q[0];
    for (let k = 1; k < T.length; k++) if (t <= T[k]) return slerp(Q[k - 1], Q[k], (t - T[k - 1]) / (T[k] - T[k - 1]));
    return Q[Q.length - 1];
  };
  return { T, Q, out, at, sampler: s };
}
// the clavicle's mean direction over a clip (sampled evenly in time), in its parent's frame
const meanDir = (tr, t0, t1) => unit(Array.from({ length: 60 }, (_, k) => rot(tr.at(t0 + (t1 - t0) * k / 59), [0, 1, 0])).reduce((s, v) => s.map((x, i) => x + v[i]), [0, 0, 0]));
const elev = d => Math.asin(Math.max(-1, Math.min(1, d[1]))) * 180 / Math.PI;
const span = tr => [tr.T[0], tr.T[tr.T.length - 1]];

const anim = name => json.animations.find(a => a.name === name) || (() => { throw new Error('no clip ' + name); })();
const ref = anim(REF), uses = new Map();
for (const a of json.animations) for (const s of a.samplers) uses.set(s.output, (uses.get(s.output) || 0) + 1);
const fromTo = (u, v) => { const ax = cross(u, v), l = Math.hypot(...ax), ang = Math.atan2(l, dot(u, v)); return l < 1e-9 ? [0, 0, 0, 1] : [...ax.map(x => x / l * Math.sin(ang / 2)), Math.cos(ang / 2)]; };
const deg = q => 2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180 / Math.PI;
// One bone and its child, seen from the bone's parent (Spine02). The bone is turned by a fixed R (R * q); the child
// either keeps the orientation it had, seen from there (keep), or is turned so its own mean direction matches the
// reference clip's (match): child' = qp^-1 R^-1 Rc qp child, so that qp' child' = Rc qp child.
function settle(A, bone, child, goalOf, match) {
  const P = track(A, bone), C = track(A, child), Pr = track(ref, bone), Cr = track(ref, child);
  for (const tr of [P, C]) if (uses.get(tr.sampler.output) > 1) throw new Error(`${A.name}: a shared output accessor (${tr.sampler.output})`);
  const d = meanDir(P, ...span(P)), dRef = meanDir(Pr, ...span(Pr)), goal = goalOf(d, dRef), R = fromTo(d, goal), Ri = conj(R);
  const both = (p, c) => { const [t0, t1] = span(c); return unit(Array.from({ length: 60 }, (_, k) => { const t = t0 + (t1 - t0) * k / 59; return rot(mul(p.at(t), c.at(t)), [0, 1, 0]); }).reduce((s, v) => s.map((x, i) => x + v[i]), [0, 0, 0])); };
  const e = match ? both(P, C) : null, eRef = match ? both(Pr, Cr) : null, Rc = match ? fromTo(e, eRef) : [0, 0, 0, 1];
  let prev = null;
  C.Q.forEach((q, k) => {
    const qp = P.at(C.T[k]);
    let v = norm(mul(mul(mul(mul(conj(qp), Ri), Rc), qp), q));
    if (prev && dot(prev, v) < 0) v = v.map(x => -x);
    C.out.set(k, prev = v);
  });
  prev = null;
  P.Q.forEach((q, k) => { let v = norm(mul(R, q)); if (prev && dot(prev, v) < 0) v = v.map(x => -x); P.out.set(k, prev = v); });
  for (const tr of [P, C]) { delete tr.out.a.min; delete tr.out.a.max; }
  return { d, goal, dRef, R, e, eRef, Rc };
}
// the clavicle: down to the reference's elevation, round the spine where this clip has it
const elevOnly = (d, dRef) => { const h = Math.hypot(d[0], d[2]), e = Math.asin(Math.max(-1, Math.min(1, dRef[1]))); return [d[0] / h * Math.cos(e), Math.sin(e), d[2] / h * Math.cos(e)]; };
const pitch = d => Math.atan2(d[2], d[1]) * 180 / Math.PI;   // (forward, +z, of the spine's axis)
for (const name of clips) {
  const A = anim(name);
  for (const side of ['L', 'R']) {
    const r = settle(A, side + '_Clavicle', side + '_Upperarm', elevOnly, false);
    console.log(`${name} ${side}: clavicle ${elev(r.d).toFixed(1)}° -> ${elev(r.goal).toFixed(1)}° (${REF} ${elev(r.dRef).toFixed(1)}°), lowered ${deg(r.R).toFixed(1)}°; the arm's swing kept`);
  }
  // the neck and head: carried on the chest as in the reference (the shrug had the neck pressed back and the chin down)
  const n = settle(A, 'Neck', 'Head', (d, dRef) => dRef, true);
  console.log(`${name} neck: ${pitch(n.d).toFixed(1)}° -> ${pitch(n.goal).toFixed(1)}° forward of the chest; head ${pitch(n.e).toFixed(1)}° -> ${pitch(n.eRef).toFixed(1)}°`);
}
// the JSON chunk again (padded with spaces to 4 bytes); the binary chunk is edited in place
let js = Buffer.from(JSON.stringify(json), 'utf8');
if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
const rest = buf.subarray(binAt), head = Buffer.alloc(20);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + rest.length, 8);
head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
fs.writeFileSync(file, Buffer.concat([head, js, rest]));
