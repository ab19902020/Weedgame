import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const WWW = "./extracted/assets/www";
const workerSrc = fs.readFileSync(path.join(WWW, "worker.js"), "utf8");
const appSrc = fs.readFileSync(path.join(WWW, "app.js"), "utf8");

console.log("=== 1. Testing worker.js ei() Conforming River/Lake Subdivision & Bathymetry ===");
const eiStart = workerSrc.indexOf("function ei(");
const eiEnd = workerSrc.indexOf("function Ve(", eiStart);
assert.ok(eiStart >= 0 && eiEnd > eiStart, "Located ei() in worker.js");
const eiCode = workerSrc.slice(eiStart, eiEnd);

// Minimal earcut mock for a quad + octagon polygon
const workerSandbox = {
  P: 65,
  kt: 4,
  Math, Map, Float32Array, Uint32Array,
  Yo(coords) {
    // Fan triangulation for convex test polygon
    const n = coords.length / 2;
    const out = [];
    for (let i = 1; i < n - 1; i++) out.push(0, i, i + 1);
    return out;
  },
};
vm.createContext(workerSandbox);
vm.runInContext(eiCode, workerSandbox);

// Build a 120m x 80m lake centered at (128, 128) with water surface at y=15m
// Terrain bowls down to 8.5m at center (6.5m deep!) and rises to 14.9m at bank
const P = 65;
const wl = new Int16Array(P * P).fill(1500); // 15.00m
const wtC = new Int16Array([
  680, 880,   // (68, 88)
  1880, 880,  // (188, 88)
  1880, 1680, // (188, 168)
  680, 1680,  // (68, 168)
]);
const wtR = new Uint16Array([4]);
const wtP = new Uint16Array([1]);
const terrainFn = (x, z) => {
  const dx = (x - 128) / 60, dz = (z - 128) / 40;
  const r2 = Math.min(1, dx * dx + dz * dz);
  return 8.5 + 6.4 * r2; // 8.5m deep center -> 14.9m shallow shore
};

const t0 = performance.now();
const mesh = workerSandbox.ei({ wl, wtC, wtR, wtP }, terrainFn);
const dtMs = performance.now() - t0;
assert.ok(mesh && mesh.position.length > 0 && mesh.index.length > 0, "Subdivided lake mesh produced");
const vCount = mesh.position.length / 3;
const triCount = mesh.index.length / 3;
assert.ok(vCount > 40, `Expected >40 subdivided lake verts (was 4), got ${vCount}`);
assert.ok(triCount > 60, `Expected >60 subdivided lake tris (was 2), got ${triCount}`);
assert.ok(dtMs < 25, `Subdivision fast (<25ms), took ${dtMs.toFixed(2)}ms`);

// Verify max interior depth actually captures the deep 6.5m center!
let maxDepth = 0, minDepth = 999;
for (let i = 0; i < mesh.depth.length; i++) {
  if (mesh.depth[i] > maxDepth) maxDepth = mesh.depth[i];
  if (mesh.depth[i] < minDepth) minDepth = mesh.depth[i];
}
assert.ok(maxDepth > 5.8, `Lake center depth captured accurately (>5.8m), got ${maxDepth.toFixed(2)}m`);
assert.ok(minDepth < 0.5, `Lake shore depth captured accurately (<0.5m), got ${minDepth.toFixed(2)}m`);

// Verify every index in bounds and no NaN
for (let i = 0; i < mesh.index.length; i++) {
  assert.ok(mesh.index[i] < vCount, "Index in bounds");
}
for (let i = 0; i < mesh.position.length; i++) {
  assert.ok(Number.isFinite(mesh.position[i]), "Finite vertex coordinate");
}
console.log(`  [OK] 120x80m lake subdivided 4 -> ${vCount} verts, 2 -> ${triCount} tris in ${dtMs.toFixed(2)}ms (depth ${minDepth.toFixed(2)}m..${maxDepth.toFixed(2)}m)`);

console.log("\n=== 2. Testing NN Spherical Water Droplets (Zero Minecraft Cubes!) ===");
const nnStart = appSrc.indexOf("lK={");
const nnEnd = appSrc.indexOf("var Wqt=14", nnStart);
assert.ok(nnStart > 0 && nnEnd > nnStart, "Located lK + NN in app.js");
const nnCode = appSrc.slice(nnStart, nnEnd);

// Mock Three.js + TSL chainable node proxy for NN
const tslProxy = () => {
  const fn = new Proxy(function () { return tslProxy(); }, {
    get: (_t, prop) => prop === "then" ? undefined : tslProxy(),
    apply: () => tslProxy(),
  });
  return fn;
};
class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
}
class Quat {
  set() { return this; }
  setFromEuler() { return this; }
  setFromUnitVectors() { return this; }
}
class Euler { set() { return this; } }
class Mat4 { makeScale() { return this; } compose() { return this; } }
class Col { setRGB() { return this; } }
class InstMesh {
  constructor(geo, mat, count) {
    this.geometry = geo; this.material = mat; this.maxCount = count; this.count = 0;
    this.instanceMatrix = { setUsage() {}, needsUpdate: false };
    this.instanceColor = { setUsage() {}, needsUpdate: false };
    this.matrices = 0;
  }
  setMatrixAt() { this.matrices++; }
  setColorAt() {}
}
const sceneAdded = [];
const nnSandbox = {
  Math, Float32Array, Uint8Array, Number,
  Sr: 64, xm: 32, ve: 1, Ot: 2,
  St: class { constructor() { this.type = "BoxGeometry"; } },
  Be: class { constructor(r, w, h) { this.type = "SphereGeometry"; this.r = r; this.w = w; this.h = h; } },
  vt: class { constructor() { this.colorNode = null; } },
  Qt: class { constructor(o) { Object.assign(this, o); this.colorNode = null; } },
  we: InstMesh, zt: Mat4, Vt: Quat, Is: Euler, G: Vec3, Lt: Col,
  ws: tslProxy(), Z: tslProxy(), Rt: tslProxy(), yt: tslProxy(), Ve: tslProxy(),
  Dt: tslProxy(), kt: tslProxy(), $t: tslProxy(), le: tslProxy(), H: tslProxy(),
  z: tslProxy(), K: tslProxy(), ke: tslProxy(),
};
vm.createContext(nnSandbox);
vm.runInContext(`var ${nnCode}\nthis._NN = NN;`, nnSandbox);

const nn = new nnSandbox._NN({ add: m => sceneAdded.push(m) }, () => 0);
assert.equal(nn.drops.geometry.type, "SphereGeometry", "Water droplets use smooth SphereGeometry (NOT BoxGeometry!)");
assert.equal(nn.drops.material.transparent, true, "Water droplets are translucent");
assert.equal(nn.drops.material.depthWrite, false, "Water droplets disable depthWrite for clean blending");

// Trigger swimming water splash
nn.burst("drop", 24, 10, 12, 20, 1.2, 2.0, -0.5, 0.8);
assert.equal(nn.n, 0, "drop burst spawned ZERO opaque Minecraft cubes in nn.mesh!");
nn.update(0.05);
assert.equal(nn.drops.count, 180, "Spherical water droplets active after burst");
assert.equal(nn.mesh.count, 0, "Opaque box debris count remains 0 during water splashes");

// Advance past droplet lifetime -> droplets cleanly deactivate
for (let k = 0; k < 25; k++) nn.update(0.08);
assert.equal(nn.drops.count, 0, "Water droplets deactivate cleanly when finished");

// Verify normal solid debris (brick) still works on nn.mesh
nn.burst("brick", 3, 0, 1, 0, 0, 2, 0, 1);
assert.equal(nn.n, 3, "Solid brick debris still spawns normally");
console.log("  [OK] NN routes 'drop' to translucent velocity-stretched SphereGeometry pool (0 cubes!)");

console.log("\n=== 3. Testing KK Persistent Swimmer Foam Wake in Il Buffer ===");
const kkStart = appSrc.indexOf("KK=class{");
const kkEnd = appSrc.indexOf(",NI=class{", kkStart);
assert.ok(kkStart > 0 && kkEnd > kkStart, "Located KK wake class");
const kkCode = appSrc.slice(kkStart, kkEnd);

const Fu = 128, um = 2, Uk = Fu * um;
const Il = { data: new Uint8Array(Fu * Fu * 4), tex: { needsUpdate: false }, origin: { value: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } } } };
const kkSandbox = {
  Math, ujt: 40, um, Uk, Il, Vl: { bow: 3, stern: -3, beam: 2 },
  kM(x, z, r, s) {
    const ox = Il.origin.value.x, oz = Il.origin.value.y;
    const ax = (x - ox) / um - 0.5, az = (z - oz) / um - 0.5;
    const rad = Math.max(0.75, r / um);
    const x0 = Math.max(0, Math.floor(ax - rad)), x1 = Math.min(Fu - 1, Math.ceil(ax + rad));
    const z0 = Math.max(0, Math.floor(az - rad)), z1 = Math.min(Fu - 1, Math.ceil(az + rad));
    for (let f = z0; f <= z1; f++) for (let p = x0; p <= x1; p++) {
      const m = Math.hypot(p - ax, f - az) / rad;
      if (m >= 1) continue;
      const idx = (f * Fu + p) * 4, g = Math.round(255 * s * (1 - m * m));
      if (g > Il.data[idx]) Il.data[idx] = g;
    }
  },
};
vm.createContext(kkSandbox);
vm.runInContext(`var ${kkCode};\nthis._KK = KK;`, kkSandbox);

const mockG = { brothers: { me: { x: 50, z: 80, swimming: true, under: false }, vel: { x: 2.2, z: 0.4 } } };
const kk = new kkSandbox._KK(mockG);
for (let step = 0; step < 8; step++) {
  mockG.brothers.me.x += 0.35;
  kk.update(0.16, null);
}
assert.ok(kk.sPts.length >= 6, `Swimmer wake recorded trail points (got ${kk.sPts.length})`);
let maxFoam = 0;
for (let i = 0; i < Il.data.length; i += 4) if (Il.data[i] > maxFoam) maxFoam = Il.data[i];
assert.ok(maxFoam > 100, `Swimmer stamped visible foam into Il wake texture (max=${maxFoam})`);
assert.equal(Il.tex.needsUpdate, true, "Il.tex flagged for GPU upload");

// Exit water -> trail fades cleanly back to 0
mockG.brothers.me.swimming = false;
for (let step = 0; step < 40; step++) kk.update(0.2, null);
assert.equal(kk.sPts.length, 0, "Swimmer wake trail expired cleanly");
assert.equal(kk.clean, true, "Il wake buffer cleared cleanly after swimming");
console.log(`  [OK] KK swimmer wake stamped persistent foam (peak=${maxFoam}/255) & cleared cleanly`);

console.log("\n=== 4. Verifying Udt() River/Lake, HF Ocean & wP Underwater Shader Upgrades ===");
assert.ok(appSrc.includes("o14.positionNode=H(ws.x,ws.y.add(wDisp),ws.z)"), "Udt() has 3D vertex wave swell");
assert.ok(appSrc.includes("caust=oM(t.xz,e)"), "Udt() renders sunlit underwater caustics");
assert.ok(appSrc.includes("wkFoam=ds.mul("), "Udt() samples persistent Il swimmer/boat wake foam");
assert.ok(appSrc.includes("e.maskNode=f.g.mul(l).lessThan(.92)"), "HF eliminates 4m blocky coastline hard-cut");
assert.ok(appSrc.includes("shFeather=K(-.12,.26,p)"), "HF uses smooth depth-feathered shoreline alpha");
assert.ok(appSrc.includes("shCaust=oM(s.xz,i)"), "HF renders sunlit shallow ocean seabed caustics");
assert.ok(appSrc.includes("let Bs=224,Pn=34e3"), "HF upgraded to 224x224 high-res near-field mesh");
assert.ok(appSrc.includes("Math.round(t.x/4)*4"), "HF uses smooth 4m tracking snap");
assert.ok(appSrc.includes("let i=new ne(2,2,72,72)"), "wP underwater lid upgraded to 72x72");
assert.ok(appSrc.includes(".mul(d).mul(.28)"), "wP brighter volumetric god-rays");
assert.ok(appSrc.includes("n.ocean?.spray?.emit?.("), "Swimming dive & strokes emit soft spray mist");
console.log("  [OK] All river/lake, ocean, splash, wake & underwater upgrades verified");
console.log("\nALL PHOTOREALISTIC WATER & SWIMMING OVERHAUL TESTS PASSED!");
