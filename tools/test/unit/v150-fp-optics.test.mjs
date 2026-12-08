import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { OPTICS, GUN_OPTIC, ADS_TIME, sightOf } from '../../../src/optics.js';
import { BY_KEY } from '../../../src/weaponsData.js';

// a GLB's JSON and binary chunk
function glb(path) {
  const b = fs.readFileSync(path), jl = b.readUInt32LE(12), json = JSON.parse(b.slice(20, 20 + jl));
  const bin = b.slice(20 + jl + 8);
  const read = (ai) => {
    const a = json.accessors[ai], v = json.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    return new Float32Array(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * n);
  };
  return { json, read };
}

test('v1.5.0 optics: five sights modelled in Blender, each eyepiece facing the eye, front lenses facing forward', () => {
  assert.ok(fs.existsSync('tools/weapons/optics_blender.py'));
  const { json, read } = glb('www/weapons/optics.glb');
  const names = json.nodes.map(n => n.name);
  for (const k of ['reddot', 'holo', 'tube', 'acog', 'scope']) {
    assert.ok(names.includes(k), `optic ${k}`);
    assert.ok(names.includes(k + '_lens'), `${k}_lens`);
    assert.ok(names.includes(k + '_body'), `${k}_body`);
  }
  // the game draws the front of a face only: the glass the reticle (or the scope's picture) is on must face back, to
  // the eye (-Z, the bore being +Z), and a front lens forward, so the sky it reflects is the right way up
  for (const n of json.nodes) {
    if (!/_lens$|_front$/.test(n.name)) continue;
    const prim = json.meshes[n.mesh].primitives[0], N = read(prim.attributes.NORMAL);
    const want = n.name.endsWith('_lens') ? -1 : 1;
    assert.ok(Math.abs(N[2] - want) < 1e-3 && Math.abs(N[0]) < 1e-3 && Math.abs(N[1]) < 1e-3, `${n.name} faces ${want < 0 ? 'back' : 'forward'}: ${[...N.slice(0, 3)]}`);
  }
});

test('v1.5.0 optics: every gun with a rail has its sight; aimed, the sight\'s axis is the eye\'s', () => {
  for (const k of ['pistol', 'heavy', 'uzi', 'smg', 'shotgun', 'ak', 'carbine', 'sniper']) assert.ok(GUN_OPTIC[k] && OPTICS[GUN_OPTIC[k].o], k);
  assert.equal(GUN_OPTIC.sniper.o, 'scope'); assert.equal(GUN_OPTIC.carbine.o, 'acog');
  for (const k of Object.keys(GUN_OPTIC)) {
    const w = BY_KEY[k], s = sightOf(w), g = GUN_OPTIC[k], o = OPTICS[g.o];
    assert.ok(Math.abs(s.axisY - (g.at[1] * w.scale + o.H)) < 1e-9);
    // posed at full aim (combat.js): the gun's origin at (0, -axisY, lensZ - er) in the camera's space, its bore down
    // the view: the eyepiece's middle lands dead ahead of the eye, er away (and clear of the near plane, 0.06)
    const adsY = -s.axisY, adsZ = s.lensZ - s.er, lens = [0, adsY + s.axisY, adsZ - s.lensZ];
    assert.ok(Math.abs(lens[1]) < 1e-9 && Math.abs(lens[2] + s.er) < 1e-9 && s.er > 0.065, `${k}: eyepiece at ${lens}`);
  }
  const combat = fs.readFileSync('src/combat.js', 'utf8');
  assert.match(combat, /if \(sight\) \{ adsX = 0; adsY = -sight\.axisY; adsZ = sight\.lensZ - sight\.er; \}/);
  // quicker to the eye with a pistol than a rifle, slowest behind a scope
  assert.ok(ADS_TIME.pistol < ADS_TIME.rifle && ADS_TIME.rifle < OPTICS.scope.ads && ADS_TIME.rifle < OPTICS.acog.ads);
});

test('v1.5.0 optics: a magnifying sight\'s picture never takes in its own housing', () => {
  const tan = d => Math.tan(d * Math.PI / 360);
  // the picture through the eyepiece is the scene along directions within qEdge/m of the axis; those must pass inside
  // the objective lens (else it'd show the sight's own body, which is in the frame it's taken from)
  const check = (k, fovNow, lensR, objR, length) => {
    const o = OPTICS[k], m = Math.max(1, o.mag * tan(fovNow) / tan(60)), cone = (lensR / o.er) / m, aperture = objR / (o.er + length);
    assert.ok(cone < aperture, `${k}: ${cone.toFixed(3)} < ${aperture.toFixed(3)} rad at fov ${fovNow}`);
  };
  check('acog', OPTICS.acog.fov, 0.0118, 0.0158, 0.141);
  // the scope as it comes up, up to where the full-screen scope takes over (0.7 of the way: the view's barely zoomed)
  const k = ((0.7 - 0.55) / 0.45) ** 2; check('scope', 60 + (16 - 60) * k, 0.0172, 0.0258, 0.288);
  check('scope', 60, 0.0172, 0.0258, 0.288);
  const player = fs.readFileSync('src/player.js', 'utf8');
  assert.match(player, /scopeActive = isScoped && ab > \(fpView \? 0\.7 : 0\.16\)/);
  assert.match(player, /\(ab - 0\.55\) \/ 0\.45\)\) \*\* 2/);
});

test('v1.5.0 optics: the lens shaders, the fitting and the first-person handling are wired in', () => {
  const optics = fs.readFileSync('src/optics.js', 'utf8'), combat = fs.readFileSync('src/combat.js', 'utf8');
  const player = fs.readFileSync('src/player.js', 'utf8'), hud = fs.readFileSync('src/hud.js', 'utf8'), css = fs.readFileSync('www/hud.css', 'utf8');
  for (const r of ['dot', 'holo', 'chevron', 'duplex']) assert.ok(optics.includes(`'${r}'`), `reticle ${r}`);
  assert.match(optics, /viewportSharedTexture\(suv\)/);              // the scope's picture
  assert.match(optics, /modelWorldMatrixInverse\.mul\(vec4\(cameraPosition, 1\)\)/);   // the reticle at infinity, from the eye
  assert.match(optics, /m\.iridescence = /);                          // coated glass
  assert.match(optics, /LENS_MATS\.set\(o\.geometry/);                // (not userData: copied as JSON by clone())
  assert.match(optics, /mm\.side = THREE\.FrontSide/);
  assert.match(combat, /fitOptic\(w, m, root, os\)/);
  assert.match(combat, /lensMode\(s\.gun, true\)/); assert.match(combat, /lensMode\(s\.gun, false\)/);
  assert.match(combat, /this\.fpKick\(s, w\)/);
  assert.match(combat, /line\.d\.set\(0, 0, 1\)\.applyQuaternion\(s\.gunQ\)/);   // aimed: rounds down the sight
  for (const k of ['sprint', 'drawE', 'reloadCues(w)', 'lagY', 'tilt', "S(380, 0.58, 'rz', 0)"]) assert.ok(combat.includes(k), k);
  assert.match(player, /C\.recoilYaw/); assert.match(player, /sight\?\.ads \|\| ADS_TIME/);
  assert.match(hud, /cls \+= ' fpo'/); assert.match(css, /#reticle\.fpo \.c/);
  assert.match(css, /@keyframes scopeIn/);
});
