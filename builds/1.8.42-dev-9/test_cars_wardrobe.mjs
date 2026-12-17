import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const WWW = "./extracted/assets/www";
const appSrc = fs.readFileSync(path.join(WWW, "app.js"), "utf8");

console.log("=== 1. Verifying Blender-Upgraded Vehicle Binary Packs ===");
const expectedUpgraded = {
  extras: { audir8: 10000 },
  sportcars: { gclass: 20000 },
  supercars: { renegade: 15000 },
  carpack: {
    compact: 15000, coupe2: 15000, hatch2: 15000, minivan: 15000, offroad: 15000,
    pickup: 15000, sedan: 15000, sport2: 15000, suv2: 15000, wagon: 15000,
  },
};

for (const [packName, minTris] of Object.entries(expectedUpgraded)) {
  const jPath = path.join(WWW, "vehicles", `${packName}.json`);
  const bPath = path.join(WWW, "vehicles", `${packName}.bin`);
  const meta = JSON.parse(fs.readFileSync(jPath, "utf8"));
  const buf = fs.readFileSync(bPath);
  const lay = meta.layout;
  const idxType = lay.index.type || "u16";
  assert.equal(idxType, "u16", `${packName} must use u16 indices for WebGL safety`);

  const endOff = lay.index.offset + lay.index.bytes;
  assert.equal(endOff, buf.byteLength, `${packName}.bin size mismatch: ${endOff} vs ${buf.byteLength}`);

  const totalVerts = lay.position.bytes / 12;
  const totalIdx = lay.index.bytes / 2;
  const pos = new Float32Array(buf.buffer, buf.byteOffset + lay.position.offset, totalVerts * 3);
  const norm = new Int8Array(buf.buffer, buf.byteOffset + lay.normal.offset, totalVerts * 4);
  const uv = new Uint16Array(buf.buffer, buf.byteOffset + lay.uv.offset, totalVerts * 2);
  const part = new Uint8Array(buf.buffer, buf.byteOffset + lay.part.offset, totalVerts);
  const idx = new Uint16Array(buf.buffer, buf.byteOffset + lay.index.offset, totalIdx);

  // Check every car entry in manifest
  const carList = meta.cars || meta.models;
  assert.ok(carList && Object.keys(carList).length > 0, `${packName} manifest has cars/models`);
  for (const [carId, c] of Object.entries(carList)) {
    assert.ok(c.vCount > 0 && c.vCount <= 65535, `${packName}/${carId} vCount=${c.vCount} fits u16`);
    assert.ok(c.iCount > 0 && c.iCount % 3 === 0, `${packName}/${carId} iCount=${c.iCount} multiple of 3`);
    assert.ok(c.vStart + c.vCount <= totalVerts, `${packName}/${carId} verts in bounds`);
    assert.ok(c.iStart + c.iCount <= totalIdx, `${packName}/${carId} idx in bounds`);

    // Spot check indices and vertices
    let maxIdx = 0;
    for (let i = 0; i < c.iCount; i++) {
      const vi = idx[c.iStart + i];
      if (vi > maxIdx) maxIdx = vi;
    }
    assert.ok(maxIdx < c.vCount, `${packName}/${carId} maxIdx ${maxIdx} < vCount ${c.vCount}`);

    // Spot check NaN/Inf positions & normal lengths
    const stride = Math.max(1, Math.floor(c.vCount / 200));
    for (let v = 0; v < c.vCount; v += stride) {
      const gv = c.vStart + v;
      assert.ok(Number.isFinite(pos[gv * 3]) && Number.isFinite(pos[gv * 3 + 1]) && Number.isFinite(pos[gv * 3 + 2]), `${packName}/${carId} finite pos`);
      const nx = norm[gv * 4] / 127, ny = norm[gv * 4 + 1] / 127, nz = norm[gv * 4 + 2] / 127;
      const nl = Math.hypot(nx, ny, nz);
      assert.ok(nl > 0.75 && nl < 1.15, `${packName}/${carId} normal unit length (${nl.toFixed(2)})`);
      assert.ok(uv[gv * 2] <= 65535 && uv[gv * 2 + 1] <= 65535);
      assert.ok(part[gv] <= 255);
    }

    if (minTris[carId]) {
      const tris = c.iCount / 3;
      assert.ok(tris >= minTris[carId], `${packName}/${carId} expected >=${minTris[carId]} tris, got ${tris}`);
    }
  }
  console.log(`  [OK] ${packName}.bin (${(buf.byteLength / 1024 / 1024).toFixed(2)} MB, ${Object.keys(carList).length} cars validated)`);
}

console.log("\n=== 2. Verifying Alloy Rims (40), Finishes (42), Shaders & Interiors in app.js ===");
function extractArray(src, marker) {
  const i = src.indexOf(marker);
  assert.ok(i >= 0, `Marker ${marker} found`);
  const start = src.indexOf("[", i);
  let depth = 0;
  for (let p = start; p < src.length; p++) {
    if (src[p] === "[") depth++;
    else if (src[p] === "]") {
      depth--;
      if (depth === 0) return vm.runInNewContext(src.slice(start, p + 1));
    }
  }
  throw new Error(`Unclosed array for ${marker}`);
}
const dmArr = extractArray(appSrc, ",DM=[");
assert.equal(dmArr.length, 41, `Expected 41 entries (Stock + 40 alloy designs) in DM, got ${dmArr.length}`);
const huArr = extractArray(appSrc, "var Hu=[");
assert.equal(huArr.length, 42, `Expected 42 rim finishes in Hu, got ${huArr.length}`);
assert.ok(dmArr.some(d => /BBS RS/i.test(d.name)), "BBS RS Deep-Dish alloy present");
assert.ok(dmArr.some(d => /TE37/i.test(d.name)), "TE37 Concave alloy present");
assert.ok(dmArr.some(d => /Brabus/i.test(d.name)), "Brabus Monoblock alloy present");
assert.ok(appSrc.includes("BZ=28"), "F1 wheel index BZ=28 preserved");
assert.ok(appSrc.includes("_stkRim"), "Per-car stock alloy rim mapping present");
assert.ok(appSrc.includes("Diamond Cut"), "New metallic rim finishes present");
assert.ok(appSrc.includes("sleeveHex"), "First-person driving sleeve color synced to outfits");
console.log(`  [OK] DM has ${dmArr.length} alloys, Hu has ${huArr.length} finishes, BZ=28 preserved, stock rim presets & interior upgrades verified`);

console.log("\n=== 3. Verifying Blender-Baked Outfit Textures & Zone Mask ===");
const looksDir = path.join(WWW, "characters", "looks");
for (const fn of ["cal_zones.png", "track.jpg", "county.jpg", "dark.jpg", "mx.jpg", "regent.jpg", "ridge.jpg", "west.jpg", "woodley.jpg"]) {
  const fp = path.join(looksDir, fn);
  assert.ok(fs.existsSync(fp), `Missing outfit asset: ${fn}`);
  const sz = fs.statSync(fp).size;
  assert.ok(sz > 5000, `Outfit asset ${fn} too small (${sz} bytes)`);
}
console.log("  [OK] All 9 outfit assets + cal_zones.png present and valid");

console.log("\n=== 4. Executing UK Roadman Wardrobe (RM45, buildHat45, buildGear45, JH, s_wardrobe40) ===");
const jhStart = appSrc.indexOf('var my={\n  track:{name:"Crimson original"');
assert.ok(jhStart > 0, "Found upgraded JH module start");
const jhEnd = appSrc.indexOf('te();var tne=[["S",300,0,"Hamilton Straight"]', jhStart);
assert.ok(jhEnd > jhStart, "Found upgraded JH module end");
const jhCode = appSrc.slice(jhStart, jhEnd);

const uiStart = appSrc.indexOf("s_wardrobe40(){");
const uiEnd = appSrc.indexOf("s_homes(){", uiStart);
const uiMethodCode = appSrc.slice(uiStart, uiEnd);

// Minimal Three.js + DOM mock sandbox
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  applyMatrix4() { return this; }
}
class Quat {
  constructor(x = 0, y = 0, z = 0, w = 1) { this.x = x; this.y = y; this.z = z; this.w = w; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w; return this; }
  clone() { return new Quat(this.x, this.y, this.z, this.w); }
  invert() { return this; }
  multiply() { return this; }
  premultiply() { return this; }
}
class Mat4 {
  copy() { return this; }
  invert() { return this; }
  decompose(p, q, s) { p.set(0, 1.54, 0); q.copy(new Quat()); s.set(1, 1, 1); return this; }
  multiplyMatrices() { return this; }
}
class Obj3D {
  constructor() {
    this.children = []; this.parent = null; this.visible = true;
    this.position = new Vec3(); this.rotation = new Vec3(); this.scale = new Vec3(1, 1, 1);
    this.quaternion = new Quat(); this.matrixWorld = new Mat4(); this.matrix = new Mat4();
  }
  add(c) { if (c.parent) c.removeFromParent(); c.parent = this; this.children.push(c); return this; }
  remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
  removeFromParent() { if (this.parent) this.parent.remove(this); }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  updateMatrixWorld() {}
  updateMatrix() {}
  getWorldPosition(v) { return v.copy(this.position); }
  getWorldQuaternion(q) { return q.copy(this.quaternion); }
  getObjectByName(n) {
    if (this.name === n) return this;
    for (const c of this.children) { const f = c.getObjectByName(n); if (f) return f; }
    return null;
  }
}
class Group extends Obj3D { constructor() { super(); this.isGroup = true; } }
class Mesh extends Obj3D {
  constructor(geo, mat) { super(); this.isMesh = true; this.geometry = geo; this.material = mat; }
}
class Geo {
  dispose(){}
  constructor(...a) {
    this.args = a;
    this.attributes = { position: { count: 4, getX: () => 0.05, getY: () => 0, getZ: () => 0.05, setZ() {}, setY() {} } };
  }
  scale() { return this; }
  translate() { return this; }
  computeVertexNormals() { return this; }
}
class Mat { constructor(opts) { Object.assign(this, opts); } clone() { return new Mat(this); } dispose() {} }
class CanvasTex { constructor(c) { this.canvas = c; } dispose() {} }

const store = new Map();
const sandbox = {
  console, Math, Object, Array, Map, Set, WeakMap, String, JSON, Promise,
  G: Vec3, Vt: Quat, zt: Mat4, Gt: Group, at: Mesh,
  Be: Geo, Xt: Geo, St: Geo, Ds: Geo, ze: Mat, Ae: CanvasTex, ie: "srgb", Ot: 2,
  M0: x => x, im: x => x, os: class {},
  localStorage: {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => store.set(k, String(v)),
  },
  document: {
    createElement(tag) {
      assert.equal(tag, "canvas");
      const cv = { width: 512, height: 512 };
      const data = new Uint8ClampedArray(512 * 512 * 4).fill(180);
      cv.getContext = () => ({
        drawImage() {},
        getImageData: () => ({ data }),
        putImageData(img) { cv._lastImg = img; },
      });
      return cv;
    },
  },
  Image: class { set src(v) { this._src = v; } },
};
vm.createContext(sandbox);
vm.runInContext(`${jhCode}\nthis._exports = { my, RM45, buildHat45, buildGear45, JH };`, sandbox);

const { my, RM45, buildHat45, buildGear45, JH } = sandbox._exports;

// Verify catalogue counts
assert.equal(Object.keys(RM45.tops).length, 14, "14 UK Roadman tops");
assert.equal(Object.keys(RM45.trousers).length, 10, "10 trousers");
assert.equal(Object.keys(RM45.trainers).length, 10, "10 trainers");
assert.equal(Object.keys(RM45.hats).length, 11, "11 hat/balaclava options");
assert.equal(Object.keys(RM45.gear).length, 7, "7 gear options");
assert.equal(Object.keys(RM45.presets).length, 6, "6 UK Roadman presets");
assert.equal(Object.keys(my).length, 9, "9 classic outfits preserved");

// Verify every 3D headwear builder
assert.equal(buildHat45("none"), null);
for (const [k, cfg] of Object.entries(RM45.hats)) {
  if (k === "none") continue;
  const g = buildHat45(k);
  assert.ok(g && g.isGroup, `buildHat45(${k}) returns Group`);
  let meshes = 0;
  g.traverse(n => { if (n.isMesh) meshes++; });
  assert.ok(meshes >= 3, `buildHat45(${k}) has >=3 3D meshes (got ${meshes})`);
}

// Verify every 3D gear builder
assert.equal(buildGear45("none"), null);
for (const k of Object.keys(RM45.gear)) {
  if (k === "none") continue;
  const g = k.startsWith("watch_") ? sandbox.watch9(k==="watch_gold") : buildGear45(k);
  assert.ok(g && g.isGroup, `buildGear45(${k}) returns Group`);
  let meshes = 0;
  g.traverse(n => { if (n.isMesh) meshes++; });
  assert.ok(meshes >= 2, `buildGear45(${k}) has >=2 3D meshes (got ${meshes})`);
}
console.log("  [OK] All 10 3D hats/balaclavas & 6 3D gear meshes built cleanly");

// Test JH state machine, persistence, UV compositor, 3D attachment & helmet auto-hide
const toasts = [];
const mockG = {
  brothers: { me: { x: 0, z: 0 } },
  hud: { toast: msg => toasts.push(msg) },
  audio: { shot: () => {} },
  phone: { toggle: () => {} },
};
const outfits = new JH(mockG);

// Seed synthetic zone data: pixel 0 = skin (0,0,0), pixel 1 = top (255,0,0), pixel 2 = trousers (0,255,0), pixel 3 = trainers (0,0,255)
const zBuf = new Uint8ClampedArray(512 * 512 * 4);
zBuf[4] = 255;       // top
zBuf[9] = 255;       // trousers
zBuf[14] = 255;      // trainers
outfits._baseImg = {};
outfits._zoneData = zBuf;

for (const pk of Object.keys(RM45.presets)) {
  outfits.applyPreset(pk);
  assert.equal(outfits.wear, "custom");
  const cv = outfits.composeCustomCanvas(outfits.fit);
  assert.ok(cv._lastImg, `Preset ${pk} composited canvas`);
  const d = cv._lastImg.data;
  // Skin pixel (0) must remain completely untouched (180, 180, 180)
  assert.equal(d[0], 180, `Preset ${pk} left face/skin pixel R untouched`);
  assert.equal(d[1], 180, `Preset ${pk} left face/skin pixel G untouched`);
  assert.equal(d[2], 180, `Preset ${pk} left face/skin pixel B untouched`);
  // Top pixel (1) must be recolored away from flat 180,180,180
  assert.ok(d[4] !== 180 || d[5] !== 180 || d[6] !== 180, `Preset ${pk} recolored top`);
}

// Test layering a balaclava on top of a classic look
outfits.put("regent");
assert.equal(outfits.wear, "regent");
outfits.setPart("hat", "bally_blk");
assert.equal(outfits.wear, "regent", "Adding hat preserves classic look");
assert.equal(outfits.fit.hat, "bally_blk");

// Test setting custom top switches mode to custom
outfits.setPart("top", "trap_hood");
assert.equal(outfits.wear, "custom");
assert.equal(outfits.sleeveHex(), RM45.tops.trap_hood.hex);

// Test randomFit
outfits.randomFit();
assert.equal(outfits.wear, "custom");
assert.ok(RM45.tops[outfits.fit.top]);
assert.ok(RM45.trousers[outfits.fit.trousers]);
assert.ok(RM45.trainers[outfits.fit.trainers]);

// Test 3D bone attachment + motorbike helmet auto-hide
const scene = new Group();
const root = new Group();
scene.add(root);
const body = new Group();
root.add(body);
const headBone = new Obj3D(); headBone.name = "Head"; headBone.position.set(0, 1.54, 0);
const spineBone = new Obj3D(); spineBone.name = "Spine02"; spineBone.position.set(0, 1.387, 0);
body.add(headBone); body.add(spineBone);
const skinned = new Mesh(new Geo(), new Mat({ map: { clone: () => ({ source: { constructor: class {} } }) } }));
skinned.isSkinnedMesh = true;
skinned.skeleton = { bones: [headBone, spineBone], boneInverses: [new Mat4(), new Mat4()] };
body.add(skinned);

const rig = { root, body, head: headBone, helmet: { visible: false } };
outfits.applyPreset("ends"); // bally_blk + pouch
outfits.apply(rig);
assert.ok(rig.hat45 && rig.hat45.parent === scene, "3D balaclava attached to scene");
assert.ok(rig.gear45 && rig.gear45.parent === scene, "3D crossbody pouch attached to scene");
assert.equal(rig.hat45.visible, true, "Balaclava visible when no helmet");
assert.equal(rig.gear45.visible, true, "Pouch visible");

// Equip motorbike helmet -> hat must auto-hide, pouch stays visible
rig.helmet.visible = true;
outfits.apply(rig);
assert.equal(rig.hat45.visible, false, "Balaclava auto-hides when wearing motorbike helmet");
assert.equal(rig.gear45.visible, true, "Pouch stays visible with helmet");
console.log("  [OK] JH state, UV compositing, classic layering, 3D bone attachment & helmet auto-hide verified");

// Test s_wardrobe40() UI rendering across all 6 tabs
const phoneObj = vm.runInContext(`({ G: null, wTab45: "presets", ${uiMethodCode} })`, sandbox);
phoneObj.G = { outfits };
for (const tab of ["presets", "top", "trousers", "trainers", "hat", "gear"]) {
  phoneObj.wTab45 = tab;
  const html = phoneObj.s_wardrobe40();
  assert.ok(html.includes("Wardrobe") && html.includes("data-act="), `Tab ${tab} rendered interactive buttons`);
  assert.ok(!html.includes("undefined"), `Tab ${tab} has no undefined strings`);
}
console.log("  [OK] s_wardrobe40() Phone & Home Wardrobe UI rendered cleanly for all 6 tabs");

// Verify rig remove() patch is present in app.js
assert.ok(appSrc.includes("e.hat45&&(e.hat45.visible=false),e.gear45&&(e.gear45.visible=false)"), "Rig remove() hides hat45 & gear45 when entering cars");
console.log("  [OK] Rig remove() hides hat45 & gear45 cleanly on vehicle entry");
console.log("\nALL CARS, RIMS, INTERIORS & UK ROADMAN WARDROBE TESTS PASSED!");
