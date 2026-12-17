import fs from "fs";

const scratch = ".";
const ep1Code = fs.readFileSync(`${scratch}/ep1_improved.js`, "utf8");

// Minimal Three.js + DOM stubs for testing LH camera/state/cutscene math in Node
const wrapped = `
const te = () => {};
class G { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z} copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this} set(x,y,z){this.x=x;this.y=y;this.z=z;return this} addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this} applyMatrix4(){return this} transformDirection(){return this} normalize(){return this} }
class zt { copy(){return this} compose(){return this} multiplyMatrices(){return this} makeBasis(){return this} }
class Vt { setFromEuler(){return this} setFromRotationMatrix(){return this} }
class Is { set(){return this} }
class Gt { constructor(){this.position=new G;this.rotation={x:0,y:0,z:0};this.matrix=new zt;this.children=[]} add(...a){this.children.push(...a)} removeFromParent(){} }
class at extends Gt { constructor(){super()} }
class St { translate(){return this} } class ne {} class ze {} class Lt { multiplyScalar(){return this} } class Ml extends Gt {} class Ae {}
const ie = "srgb";
const Es = { randomLook: () => ({ skin: 1 }) };
const uJ = () => 0.4;
const countyText = () => {};
const makeEl = () => ({
  className:"", innerHTML:"", textContent:"", style:{ setProperty(){} },
  classList:{ _s:new Set(), add(...a){a.forEach(x=>this._s.add(x))}, remove(...a){a.forEach(x=>this._s.delete(x))}, toggle(x,v){v?this._s.add(x):this._s.delete(x)}, contains(x){return this._s.has(x)} },
  children:[{textContent:""},{textContent:""},{textContent:""},{textContent:""},{innerHTML:"",appendChild(){}}],
  get firstChild(){return { children: this.children }},
  querySelector(){return makeEl()}, querySelectorAll(){return [makeEl(),makeEl()]}, appendChild(){}, onclick:null
});
globalThis.document = {
  createElement: (tag) => tag==="canvas" ? { width:0, height:0, getContext:()=>null } : makeEl(),
  head: { appendChild(){} },
  body: makeEl()
};
globalThis.addEventListener = () => {};
globalThis.requestAnimationFrame = fn => fn();
globalThis.location = { search: "" };
${ep1Code}
return { LH, G };
`;

const { LH, G } = new Function(wrapped)();

// Mock Game object
let selectedWeapon = null;
const mockG = {
  camera: { fov: 62, position: new G(), lookAt(x,y,z){ this._look = {x,y,z}; }, updateProjectionMatrix(){} },
  scene: { add(){} },
  input: { aimLatch: false, pressed: new Set(), held: new Set() },
  combat: { select(w){ selectedWeapon = w; }, update(){}, fx:{ flash(){} } },
  brothers: {
    active: 0,
    me: { x: 100, y: 10, z: 200, heading: 0.5, vehicle: null },
    actor: [{ id: "brother0", visible: true, look: { skin: 1 } }],
    vel: { x: 0, z: 0 },
    cam: { foot: 0, yaw: 0, pitch: 0, x: 0, y: 0, z: 0 },
    update(){},
    vehicleOf(){ return null; },
    collideCircle(x,z){ return [x,z]; }
  },
  tiles: {
    ground(x,z){ return 10; },
    insideBuilding(){ return false; }
  },
  hud: { banner(){}, nav:{ set(){} } },
  audio: { on: false, play(){}, shot(){} },
  people: { rigs: { load(){}, active: new Map(), templates: new Map() } },
  traffic: { remove(){}, retire(){}, byId: new Map() },
  breakables: { scrape(){} },
  haptics: { rumble(){} },
  save: { now(){} },
  events: { on(){} }
};

const ep = new LH(mockG);
ep.lines = new Map([
  ["EP1_call_01", { id:"EP1_call_01", who:"OLLIE", text:"Cuz...", call:true }],
  ["EP1_call_03", { id:"EP1_call_03", who:"OLLIE", text:"They bagged me", call:true }],
  ["EP1_call_05", { id:"EP1_call_05", who:"OLLIE", text:"Motorway", call:true }],
  ["EP1_call_07", { id:"EP1_call_07", who:"CAL", text:"Hold tight" }],
  ["EP1_free_01", { id:"EP1_free_01", who:"CAL", text:"Ollie!" }],
  ["EP1_free_03", { id:"EP1_free_03", who:"CAL", text:"Get your head down!" }],
  ["EP1_free_04", { id:"EP1_free_04", who:"OLLIE", text:"Cuz!" }],
  ["EP1_free_05", { id:"EP1_free_05", who:"CAL", text:"You're alright." }],
  ["EP1_end_01", { id:"EP1_end_01", who:"OLLIE", text:"I owe you." }],
  ["EP1_end_02", { id:"EP1_end_02", who:"CAL", text:"Keep your phone on." }],
]);

// Test 1: Call cutscene multi-beat camera + FOV save/restore
ep.go("ring");
ep.answer();
if (mockG.camera.fov !== 62) throw new Error("Initial FOV changed prematurely");
for (const [lineId, expBeat] of [["EP1_call_01",0],["EP1_call_03",1],["EP1_call_05",2],["EP1_call_07",3]]) {
  ep.cur = { line: ep.lines.get(lineId), dur: 2, el: 0 };
  ep.s_call();
  ep.camera(0.1);
  if (ep.cam.beat !== expBeat) throw new Error(`Expected beat ${expBeat} for ${lineId}, got ${ep.cam.beat}`);
  if (mockG.camera.position.y < 10.45) throw new Error(`Camera dipped near ground: ${mockG.camera.position.y}`);
}
if (mockG.camera.fov >= 60) throw new Error(`Expected cinematic FOV (<60), got ${mockG.camera.fov}`);
ep.cinema(false);
if (mockG.camera.fov !== 62) throw new Error(`FOV not restored on cinema(false): ${mockG.camera.fov}`);
console.log("EP1 Call Cutscene multi-shot & FOV restore: PASSED");

// Test 2: Boot rescue cutscene — spacing, pistol holster on open, skipScene
const kidnapCar = { x: 50, y: 10, z: 50, heading: 0.4, def: { L: 4.5, W: 1.85, H: 1.45 }, ph: { vx: 0, vz: 0, w: 0 } };
ep.car = kidnapCar;
ep.go("boot");
ep.bootScene();
if (selectedWeapon !== "pistol") throw new Error("Pistol should be selected at start of bootScene");
if (ep.cam.kind !== "bootIntro") throw new Error(`Expected bootIntro, got ${ep.cam.kind}`);
ep.cur = { line: ep.lines.get("EP1_free_03"), dur: 2, el: 0 };
ep.s_bootScene(0.05, mockG.brothers.me);
if (ep.cam.kind !== "shoulder") throw new Error(`Expected shoulder cut on EP1_free_03, got ${ep.cam.kind}`);
// Simulate aim + fire + boot opening
ep.flags.aimAt = 0;
ep.stT = 1.0;
ep.s_bootScene(0.05, mockG.brothers.me);
if (!ep.flags.fired || !(ep.camShake > 0)) throw new Error("Expected gunshot & camera recoil shake");
ep.stT = 1.4;
ep.s_bootScene(0.05, mockG.brothers.me);
if (selectedWeapon !== null) throw new Error("BUG: Pistol was NOT holstered when boot opened!");
ep.skipScene();
if (ep.st !== "board" || !ep.ollie || ep.ollie.mode !== "follow" || mockG.camera.fov !== 62) {
  throw new Error("skipScene on bootScene did not cleanly enter board state");
}
console.log("EP1 Boot Rescue Cutscene (beats, recoil, pistol holster, skip): PASSED");

// Test 3: Goodbye cutscene — verify camera is STRICTLY OUTSIDE car bounding box!
const playerCar = { x: 10, y: 10, z: 20, heading: 0.8, sp: 1.8, def: { L: 4.4, W: 1.8, H: 1.45 }, ph: { vx: 1.2, vz: 1.3, w: 0.2 } };
ep.arrive(playerCar, { dx: 18, dz: 12 }, { x: 16, z: 14 });
if (playerCar.sp !== 0 || playerCar.ph.vx !== 0) throw new Error("Car was not halted cleanly on arrive!");
for (const walkOff of [null, 2.0]) {
  ep.flags.walkOff = walkOff;
  ep.stT = walkOff ? 3.5 : 1.0;
  ep.cam.snap = true;
  ep.camera(0.05);
  const cx = mockG.camera.position.x - playerCar.x;
  const cz = mockG.camera.position.z - playerCar.z;
  const fwd = cx * Math.cos(playerCar.heading) + cz * Math.sin(playerCar.heading);
  const side = -cx * Math.sin(playerCar.heading) + cz * Math.cos(playerCar.heading);
  const insideCar = Math.abs(fwd) < playerCar.def.L / 2 + 0.2 && Math.abs(side) < playerCar.def.W / 2 + 0.2;
  if (insideCar) throw new Error(`CAMERA CLIPPED INSIDE CAR! walkOff=${walkOff} local=(${fwd.toFixed(2)}, ${side.toFixed(2)})`);
  console.log(`  Goodbye camera (walkOff=${walkOff}): local=(${fwd.toFixed(2)}, ${side.toFixed(2)}) — CLEAR OF CAR!`);
}
console.log("ALL EP1 CUTSCENE TESTS PASSED!");
