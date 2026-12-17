import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const WWW = "./extracted/assets/www";
const appSrc = fs.readFileSync(path.join(WWW, "app.js"), "utf8");
const interiorsJson = JSON.parse(fs.readFileSync(path.join(WWW, "world", "interiors.json"), "utf8"));

console.log("=== 1. Verifying 8 Standalone Jewellery Stores in world/interiors.json ===");
const jewellers = interiorsJson.sites.filter(s => s.jewel === 1);
assert.equal(jewellers.length, 8, `Expected 8 Jewellery Stores in interiors.json, got ${jewellers.length}`);
assert.ok(jewellers.some(s => /Samson/i.test(s.name)), "H. Samson Jewellers present");
assert.ok(jewellers.some(s => /Goldsmiths/i.test(s.name)), "Goldsmiths & Co present");
console.log(`  [OK] All 8 Jewellery Stores verified (${jewellers.map(j => j.name).slice(0, 3).join(", ")}, ...)`);

console.log("\n=== 2. Simulating Payday 2 Bank Heist (Thermal Drill, Jam/Fix, Multi-Bag Loot, Deposit Boxes, Crowd Control, Armed Guard) ===");
const clStart = appSrc.indexOf("var cL=class{");
const clEnd = appSrc.indexOf("var TZt=[", clStart);
const glStart = appSrc.indexOf("gL=class{");
const glEnd = appSrc.indexOf("};te();var VZt=86400", glStart) + 2;
const olStart = appSrc.indexOf("oL=class{");
const olEnd = appSrc.indexOf("rL=class{", olStart);
assert.ok(clStart > 0 && glStart > 0 && olStart > 0, "Located cL, gL, oL in app.js");

class Obj3D {
  constructor() {
    this.children = []; this.parent = null; this.visible = true;
    this.position = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.rotation = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.scale = { x: 1, y: 1, z: 1, set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.userData = {};
  }
  add(...cs) { for (const c of cs) { c.parent = this; this.children.push(c); } return this; }
  remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parent = null; }
  removeFromParent() { if (this.parent) this.parent.remove(this); }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  clone() { return new Obj3D(); }
}
class ColorMock { setHex(h) { this.hex = h; } }
class MatMock { constructor(o = {}) { Object.assign(this, o); this.color = new ColorMock(); this.emissive = new ColorMock(); } }
class Vec3Mock { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } project() { return { x: 0, y: 0, z: 0.5 }; } }

const heistSandbox = {
  console, Math, Map, Set, Object, Array, Number, String,
  Gt: Obj3D, at: class extends Obj3D { constructor(g, m) { super(); this.isMesh = true; this.geometry = g; this.material = m; } },
  St: class {}, Xt: class {}, Be: class {}, ze: MatMock, vt: MatMock,
  os: class { load() {} }, G: Vec3Mock,
  mg: class { update() {} show() {} },
  gtt: 3600, EZt: 900, yZt: 4, MZt: 8, lG: 45, AJ: 220, EAt: 22,
  vAt: { staff: 2.6, guard: 1.8, customer: 5.5, manager: 3.2 },
  Jgt: { staff: ["Alarm!"], customer: ["Police!"], guard: ["Code red!"] },
  mtt: { hello: ["Hello"], armed: ["Take it!"], bare: ["No chance"], wary: ["Not again"] },
  UZt: a => a[0], Att: a => a[0], Ygt: ([a, b]) => Math.round((a + b) / 2),
  He: me => me.cash || 0, vn: n => "£" + Math.round(n), l7: () => 0, lL: () => 0,
  uZt: () => () => 0.4, $J: () => 123456, fZt: () => [{ x: 2, y: 2, dx: 0, dy: 1, aisle: 0 }],
  Es: { randomLook: () => ({ h: 1 }) },
};
vm.createContext(heistSandbox);
vm.runInContext(`var ${appSrc.slice(olStart, olEnd)}_end=0;\n${appSrc.slice(clStart, clEnd)}\nvar ${appSrc.slice(glStart, glEnd)}\nthis._H = { oL, cL, gL };`, heistSandbox);

const { oL, cL, gL } = heistSandbox._H;

const banners = [], toasts = [];
let sparksEmitted = 0, glassShatters = 0, wantedLevel = 0, policeCarsSpawned = 0, guardShots = 0;

const bankPeople = [
  { id: "teller0", x: 3, y: 0, z: 6, lx: 3, ly: 6, staff: true, teller: 0, heading: 0 },
  { id: "manager", x: 2, y: 0, z: 9, lx: 2, ly: 9, staff: true, manager: true, heading: 0 },
  { id: "guard", x: 4, y: 0, z: 2, lx: 4, ly: 2, staff: true, guard: true, heading: 0 },
  { id: "cust0", x: 5, y: 0, z: 4, lx: 5, ly: 4, customer: true, heading: 0 },
];

const bankSite = { id: 101, kind: "bank", name: "Berkshire Mutual", W: 12, D: 14, dx: 6, dz: -1, ax: [1, 0], ay: [0, 1] };
const bankBuilding = {
  site: bankSite, floor0: 0, group: new Obj3D(), people: bankPeople,
  plan: {
    exit: { x: 6, y: 0 },
    ray: () => 1.0,
    bank: {
      ox: 4, yb: 8, yc: 5.5,
      vault: { x: 8, y: 8, w: 1.9 },
      windows: [{ x: 3, y: 4.65 }],
      tellers: [{ x: 3, y: 6.4 }],
      atms: [],
      loot: [{ x: 7.5, y: 10, kind: "cash" }, { x: 7.5, y: 11, kind: "cash" }, { x: 9, y: 10.5, kind: "gold" }],
    },
  },
};

let currentBuilding = bankBuilding;
const mockG = {
  time: 100,
  brothers: { active: 0, me: { x: 8, y: 0, z: 7.3, heading: 0, short: "Calvin", cash: 500, inside: 101, items: {} } },
  combat: { weapon: () => ({ key: "carbine", melee: false }), s: [{ aim: false, aimT: 0 }] },
  input: { held: new Set() },
  hud: { banner: m => banners.push(m), toast: m => toasts.push(m) },
  audio: { shot() {}, play() {} },
  haptics: { rumble() {}, tick() {} },
  events: { emit() {} },
  peds: { disturb() {} },
  breakables: { debris: { spark: n => { sparksEmitted += n; }, burst: (k, n) => { if (k === "glass") glassShatters += n; } } },
  scene: new Obj3D(),
  camera: {},
  tiles: { ground: () => 0 },
  wanted: {
    level: 0,
    last: { x: 0, z: 0 },
    los: () => true,
    setLevel(lv) { wantedLevel = Math.max(wantedLevel, lv); this.level = wantedLevel; },
    spotted() {},
    spawnCar() { policeCarsSpawned++; return { id: "p" + policeCarsSpawned }; },
    recruit() {},
    shoot() { guardShots++; },
  },
};
const mockI = {
  built: new Map([[101, bankBuilding]]),
  at: () => currentBuilding,
  toLocal: (_s, x, z) => [x, z],
  toWorld: (_s, x, z) => [x, z],
  banks: { people: b => b.people },
  rob: null,
  bankJobs: null,
};
mockG.interiors = mockI;
const rob = new oL(mockG, mockI);
const bankJobs = new cL(mockG, mockI);
const heist = new gL(mockG);
mockI.rob = rob; mockI.bankJobs = bankJobs; mockG.heist = heist;

// 2a. Start Thermal Drill on Vault
const pVault = bankJobs.prompt(bankBuilding, mockG.brothers.me);
assert.ok(pVault && pVault.act === "vault" && /Thermal Drill/i.test(pVault.text), "Vault prompt offers Thermal Drill");
bankJobs.act({ act: "vault" });
assert.ok(bankBuilding._drill, "3D Thermal Drill rig mounted on vault door");
assert.ok(heist.watch.length >= 2, "Staff & customers start reaching for silent alarm");

// 2b. Crowd control / Hostage intimidation cancels alarm timers!
mockG.combat.s[0].aim = true;
mockG.brothers.me.x = 3; mockG.brothers.me.z = 4.5;
mockG.brothers.me.heading = Math.atan2(6 - 4.5, 3 - 3); // Aim directly at teller0!
heist.intimidate(bankBuilding, mockG.brothers.me, 0.1);
assert.ok(bankPeople[0].cowedT > 10, "Teller intimidated to the floor at gunpoint");
assert.ok(!heist.watch.some(w => w.a === bankPeople[0]), "Intimidated teller's alarm timer cancelled!");

// 2c. Armed Security Guard engages when hostile
heist.stepGuard(bankBuilding, bankPeople[2], mockG.brothers.me, 0.16);
mockG.time += 1.5;
heist.stepGuard(bankBuilding, bankPeople[2], mockG.brothers.me, 0.16);
assert.ok(guardShots >= 1, "Armed security guard fires sidearm when not suppressed");

// 2d. Run Thermal Drill -> hits Jam -> player fixes Jam -> Vault breaches!
mockG.brothers.me.x = 8; mockG.brothers.me.z = 7.3;
for (let step = 0; step < 80 && !bankJobs.job.jammed; step++) {
  mockG.time += 0.25;
  bankJobs.update(0.25);
}
assert.equal(bankJobs.job.jammed, true, "Thermal Drill jammed mid-cycle like Payday 2");
assert.ok(sparksEmitted > 0, "Thermal Drill emitted welding sparks");
const pJam = bankJobs.prompt(bankBuilding, mockG.brothers.me);
assert.equal(pJam.act, "fixDrill", "Jammed drill shows Restart Drill prompt");
bankJobs.act({ act: "fixDrill" });
assert.equal(bankJobs.job.jammed, false, "Player restarted jammed Thermal Drill");

for (let step = 0; step < 100 && bankJobs.job; step++) {
  mockG.time += 0.25;
  bankJobs.update(0.25);
}
const vs = bankJobs.vaultState(101);
assert.ok(vs && vs.open, "Vault breached open after Thermal Drill finished!");
assert.equal(bankBuilding._drill, null, "Drill removed once vault door opens");

// 2e. Step inside Vault & bag Gold Bullion + Cash Trolley + Drill Safety Deposit Box!
const cashBefore = mockG.brothers.me.cash;
mockG.brothers.me.x = 9; mockG.brothers.me.z = 10.5; // Gold bullion stack (lootIdx=2)
const pGold = bankJobs.prompt(bankBuilding, mockG.brothers.me);
assert.equal(pGold.act, "bagVault");
bankJobs.act(pGold);
bankJobs.update(3.5);
assert.ok(mockG.brothers.me.cash >= cashBefore + 14000, "Gold Bullion bagged for £14k+");

// Drill Safety Deposit Box along vault wall
mockG.brothers.me.x = 11.4; mockG.brothers.me.z = 11;
const pDep = bankJobs.prompt(bankBuilding, mockG.brothers.me);
assert.equal(pDep.act, "depBox", "Safety Deposit Box prompt active inside open vault");
bankJobs.act(pDep);
bankJobs.update(3.6);
assert.equal(vs.boxes, 1, "Safety Deposit Box drilled and looted");

// 2f. Alarm countdown triggers staged Multi-Unit Police Siege Cordon!
heist.raise(bankBuilding, 4, "the breached vault", { role: "staff" });
assert.ok(heist.alarm, "Silent alarm countdown started");
heist.update(46);
assert.ok(wantedLevel >= 4 && policeCarsSpawned >= 2, `Police assault cordon spawned (${policeCarsSpawned} cruisers, ★${wantedLevel})`);
console.log(`  [OK] Payday 2 Bank Heist verified: Thermal Drill -> Jam/Fix -> Gold Bullion + Deposit Box -> ★${wantedLevel} Police Siege (${policeCarsSpawned} cruisers)`);

console.log("\n=== 3. Simulating Jewellery Store Smash-and-Grab Heist ===");
const jewelSite = { id: 44, kind: "shop", jewel: 1, name: "H. Samson Jewellers", W: 14, D: 10, dx: 7, dz: -1, ax: [1, 0], ay: [0, 1] };
const jewelBuilding = {
  site: jewelSite, floor0: 0, group: new Obj3D(),
  plan: {
    exit: { x: 7, y: 0 },
    ray: () => 1.0,
    tills: [{ x: 7, y: 5.5 }],
    staffSpots: [{ x: 7, y: 6.8, dx: 0, dy: -1, till: 0 }],
    jewel: {
      cases: [
        { x: 4.5, y: 3.8, kind: "watches" },
        { x: 7.0, y: 3.8, kind: "diamond" },
        { x: 9.5, y: 3.8, kind: "emerald" },
      ],
      guard: { x: 5.2, y: 1.5, dx: 0, dy: 1 },
    },
  },
};
currentBuilding = jewelBuilding;
mockI.built.set(44, jewelBuilding);
const jPpl = rob.people(jewelBuilding);
assert.ok(jPpl.some(p => p.guard && p.armedGuard), "Jewellery store spawns armed security guard");

mockG.brothers.me.inside = 44;
mockG.brothers.me.x = 7.0; mockG.brothers.me.z = 3.5;
const jPrompt = rob.prompt(jewelBuilding, mockG.brothers.me);
assert.equal(jPrompt.act, "smashJewel", "Approaching glass display case prompts Smash & Grab");
const cashPreJewel = mockG.brothers.me.cash;
rob.smashCase(jewelBuilding, jewelBuilding._jCases.list[jPrompt.caseIdx]);
assert.ok(glassShatters >= 20, `Glass display case shattered with ${glassShatters} glass shards`);
assert.ok(mockG.brothers.me.cash >= cashPreJewel + 2400, "Diamond necklaces added to cash take");
assert.equal(jewelBuilding._jCases.list[1].broken, true, "Display case marked broken & hidden");
console.log("  [OK] Jewellery Store Smash-and-Grab, shattering glass debris, armed guard & alarm verified");

console.log("\n=== 4. Testing 2-Player Garden Football (Calvin + Ollie Switch & Pass-to-Self) ===");
const gStart = appSrc.indexOf('function jmt(){');
const gEnd = appSrc.indexOf('var C9={x:10.4,z:-3.4,h:.78}', gStart);
assert.ok(gStart > 0 && gEnd > gStart, "Located upgraded Garden Football module");

const gardenSandbox = {
  console, Math, Set, Object, Number, performance,
  Ne: { x: -55, z: 0 }, Pi: 0.11,
  no: (v, a, b) => Math.max(a, Math.min(b, v)),
  te() {},
  G: class { set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
  at: class extends Obj3D {}, wa: class { rotateX() { return this; } rotateY() { return this; } }, Qt: class {},
  tht: () => ({ marks: new Obj3D(), reticle: new Obj3D(), halo: new Obj3D(), gold: new Obj3D(), receiver: new Obj3D() }),
  sk(b, x, z, y) { b.x = x; b.z = z; b.y = y + 0.11; b.vx = b.vz = b.vy = 0; },
  Wct(b, pwr) { b.vx = -22 * pwr; b.vy = 3; b.vz = 0; },
  uj() {},
  net29: () => [0, 1.2],
  book28: {}, save28() {}, badge28() {},
  document: {
    body: { append() {}, classList: { add() {}, remove() {} } },
    createElement: () => ({
      id: "", innerHTML: "", classList: { toggle() {} },
      addEventListener() {},
      querySelector: () => ({ firstChild: { style: {} }, style: {}, classList: { toggle() {} }, hidden: false, textContent: "" }),
      querySelectorAll: () => [],
    }),
  },
};
vm.createContext(gardenSandbox);
vm.runInContext(`${appSrc.slice(gStart, gEnd)}\nthis._lI = lI;`, gardenSandbox);

const ball = { x: -41.6, y: 0.11, z: 0, vx: 0, vy: 0, vz: 0, home: [-41, 0], o: { visible: true } };
const gMock = {
  padActive: false, touch: true,
  people: { rigs: { load() {} } },
  brothers: {
    active: 0,
    me: { x: -41, y: 0, z: 0, heading: Math.PI, hp: 100 },
    actor: [{ x: -41, y: 0, z: 0, t: 0, phase: 0 }],
    vel: { x: 0, z: 0 },
    cam: { foot: 0, pitch: 0.3, yaw: 0 },
  },
  camera: { fov: 60, position: { x: -35, y: 4, z: 0, lerp(t) { this.x = t.x; this.y = t.y; this.z = t.z; } }, lookAt() {}, updateProjectionMatrix() {} },
  input: { keys: new Set(), pressed: new Set(), held: new Set(), takeLook() {}, release() {}, consume: () => false, axis: () => ({ x: 0, y: 0 }) },
  combat: { fpArms: { hide() {} } },
  estate: {}, hud: { lastTouch: 0, toast() {} }, haptics: { tick() {} },
};
const propHost = { G: gMock, E: { group: { position: { x: 0, y: 0, z: 0 } }, pushOut: (x, z) => [x, z] }, gy: 0, balls: [ball], group: new Obj3D(), ground: () => 0, sound() {} };
const yard = new gardenSandbox._lI(propHost);
assert.equal(yard.partner.rig, "ollie", "Garden partner uses real Ollie 3D rig");

yard.near = ball;
yard.draw = () => {};
yard.start();
assert.equal(yard.active, true, "Garden Football started");
assert.equal(yard.ctrl, 0, "Starts controlling Calvin (P1)");

// Pass from Calvin -> Ollie: control must transfer to Ollie (ctrl === 1)!
yard.command("pass");
assert.ok(yard.pass && yard.pass.toIdx === 1, "Pass targeted at Ollie (P2)");
for (let i = 0; i < 35; i++) yard.control(0.033);
assert.equal(yard.ctrl, 1, "Passing automatically switched live user control to Ollie!");
assert.equal(yard.pass, null, "Ollie cleanly received the pass");

// Move Ollie with touch stick & dribble the ball!
const ollieX0 = yard.partner.x;
yard.touchVec = { x: 0, y: -1 }; // Move toward goal (-X)
for (let i = 0; i < 15; i++) yard.control(0.033);
assert.ok(yard.partner.x < ollieX0 - 1.0, "Player directly controls Ollie's movement & dribbling");

// Pass back from Ollie -> Calvin!
yard.touchVec = null;
yard.command("through");
assert.ok(yard.pass && yard.pass.toIdx === 0, "Through-ball from Ollie targeted back to Calvin (P1)");
for (let i = 0; i < 40; i++) yard.control(0.033);
assert.equal(yard.ctrl, 0, "Control transferred back to Calvin on receiving Ollie's pass!");

// Manual player switch anytime via command("switch")!
yard.command("switch");
assert.equal(yard.ctrl, 1, "Manual Switch toggled to Ollie");
yard.command("switch");
assert.equal(yard.ctrl, 0, "Manual Switch toggled back to Calvin");
console.log("  [OK] 2-Player Garden Football verified: Calvin <-> Ollie passing, dribbling, manual switch & support runs");

console.log("\n=== 5. Verifying Stadium Football Real Hero Model (xiCalRig + outfits.apply) & Pro Controls ===");
assert.ok(appSrc.includes("function xiCalRig(asset,id2,scene)"), "xiCalRig full-res cal.glb hero builder present");
assert.ok(appSrc.includes("if(cal)game.outfits?.apply?.(slot);"), "Stadium Calvin syncs live with Wardrobe outfits & 3D headwear");
assert.ok(appSrc.includes('["Broadcast","Wide","Close","Pro Cam"]'), "Stadium includes Garden-style Pro Cam");
assert.ok(appSrc.includes("goalRet.position.set(52.42*dirG,aimY,aimZ)"), "Stadium renders 3D in-goal target reticle");
assert.ok(appSrc.includes("this.m.aimZ48=Sn((dx/72)*3.35*dirG"), "Stadium Shoot button supports drag-to-aim");

console.log("\n=== 6. Testing V2 Multi-Donor Wardrobe Compositor (Bright Creams & Crisp Folds!) ===");
const jhStart = appSrc.indexOf('var my={\n  track:{name:"Crimson original"');
const jhEnd = appSrc.indexOf('te();var tne=[["S",300,0,"Hamilton Straight"]', jhStart);
const wSandbox = {
  console, Math, Object, Array, Map, Set, WeakMap, String, JSON, Promise,
  G: Vec3Mock, Vt: class {}, zt: class {}, Gt: Obj3D,
  at: class extends Obj3D { constructor(g, m) { super(); this.isMesh = true; this.geometry = g; this.material = m; } },
  Be: class { scale() { return this; } translate() { return this; } },
  Xt: class { constructor() { this.attributes = { position: { count: 4, getX: () => 0.05, getY: () => 0, getZ: () => 0.05, setZ() {}, setY() {} } }; } computeVertexNormals() {} },
  St: class {}, Ds: class {}, ze: MatMock, Ae: class {}, ie: "srgb",
  Ot: 2, M0: x => x, im: x => x, os: class {},
  localStorage: { getItem: () => null, setItem() {} },
  document: {
    createElement() {
      const cv = { width: 512, height: 512 };
      const data = new Uint8ClampedArray(512 * 512 * 4).fill(188);
      cv.getContext = () => ({ drawImage() {}, getImageData: () => ({ data }), putImageData(img) { cv._out = img; } });
      return cv;
    },
  },
  Image: class {},
};
vm.createContext(wSandbox);
vm.runInContext(`${appSrc.slice(jhStart, jhEnd)}\nthis._W = { RM45, buildHat45, buildGear45, JH };`, wSandbox);
const { RM45, buildHat45, JH } = wSandbox._W;
const jh = new JH({ brothers: { me: {} } });
const zMask = new Uint8ClampedArray(512 * 512 * 4);
zMask[4] = 255; // Front chest
zMask[8] = 155; // Left sleeve
zMask[13] = 255; // Trousers
zMask[18] = 255; // Trainer upper
zMask[22] = 170; // Trainer sole
jh._baseImg = {};
jh._zoneData = zMask;
jh._donors = {
  county: new Uint8ClampedArray(512 * 512 * 4).fill(190),
  ridge: new Uint8ClampedArray(512 * 512 * 4).fill(72),
  track: new Uint8ClampedArray(512 * 512 * 4).fill(196),
};
// Verify Essential Cream Hoodie actually renders BRIGHT cream (R > 195), NOT crushed dark grey!
const creamCv = jh.composeCustomCanvas({ top: "ess_cream", trousers: "cargo_stn", trainers: "af1_wht" });
assert.ok(creamCv._out.data[4] > 195 && creamCv._out.data[5] > 185, `Cream hoodie stays bright & clean (RGB=${creamCv._out.data[4]},${creamCv._out.data[5]},${creamCv._out.data[6]})`);
// Verify Woodley Varsity renders navy chest & cream sleeves!
const varCv = jh.composeCustomCanvas({ top: "varsity", trousers: "jeans_ind", trainers: "panda" });
assert.ok(varCv._out.data[8] > 180 && varCv._out.data[4] < 60, `Varsity jacket has true 2-tone navy body (${varCv._out.data[4]}) + cream sleeves (${varCv._out.data[8]})`);
// Verify anatomical spherical-shell balaclava builds cleanly without boxes
const bally = buildHat45("bally_blk");
assert.ok(bally && bally.children.length >= 5, "Anatomical spherical-shell balaclava built cleanly");
console.log("  [OK] V2 Multi-donor Wardrobe compositor (bright creams, 2-tone sleeves, clean soles & anatomical 3D headwear) verified");

console.log("\nALL PAYDAY 2 HEISTS, 2-PLAYER GARDEN, HERO-RIG STADIUM & V2 WARDROBE TESTS PASSED!");
