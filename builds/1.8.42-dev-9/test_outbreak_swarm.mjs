import fs from "fs";

const scratch = ".";
const obCode = fs.readFileSync(`${scratch}/outbreak_improved.js`, "utf8");

const wrapped = `
const book28 = {};
const save28 = () => {};
const badge28 = () => {};
const club28 = () => "";
const lastCast = { signal: ["R1","Nia","Hello"] };
const reels28 = ["a — b", "c — d", "e — f"];
const chime28 = () => {};
const clear28 = () => {};
const compass28 = () => "N 10 m";
const spot28 = (g, p, a, r) => ({ x: p.x + Math.cos(a)*r, y: p.y, z: p.z + Math.sin(a)*r });
const token28 = () => ({ root: { visible: true, scale: { setScalar(){} } }, tick(){}, clear(){} });
const fc = {
  pistol: { key: "pistol", mag: 15 },
  shotgun: { key: "shotgun", mag: 8 },
  uzi: { key: "uzi", mag: 32 },
  carbine: { key: "carbine", mag: 30 },
  ak: { key: "ak", mag: 30 }
};
class G { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z} }
const makeEl = () => {
  const el = {
    id:"", className:"", innerHTML:"", textContent:"", hidden:false, dataset:{}, children:[],
    style:{}, offsetWidth:1, _parent:null,
    get firstChild(){ return this.children[0]; },
    classList:{ _s:new Set(), add(...a){a.forEach(x=>this._s.add(x))}, remove(...a){a.forEach(x=>this._s.delete(x))}, toggle(x,v){v?this._s.add(x):this._s.delete(x)} },
    append(...a){ for(const x of a){ if(x && typeof x==="object") x._parent=el; el.children.push(x); } },
    remove(){ if(el._parent){ const i=el._parent.children.indexOf(el); if(i>=0) el._parent.children.splice(i,1); } },
    querySelector(){ return makeEl(); }
  };
  return el;
};
globalThis.document = {
  createElement: () => makeEl(),
  getElementById: () => null,
  body: makeEl()
};
globalThis.window = { addEventListener(){}, removeEventListener(){} };
globalThis.localStorage = { getItem: () => null, setItem(){} };
${obCode}
return { sD, Swarm35, book28 };
`;

const { sD, book28 } = new Function(wrapped)();

let equippedWeapon = null;
const mockG = {
  _fps: 60,
  thermalGov: { pacing: { limit: 60 }, cool: true },
  brothers: { active: 0, me: { x: 0, y: 0, z: 0, hp: 100, inside: false, vehicle: null, swimming: false } },
  combat: {
    s: [{ mag: { pistol: 15, shotgun: 8, uzi: 32 }, reloadT: 0 }],
    key: () => equippedWeapon,
    select: (w) => { equippedWeapon = w; }
  },
  royale: { canStart: () => null },
  localJobs: { job: null, busy: () => false },
  taxis: { job: null },
  save: { now: () => true },
  phone: { open: false, toggle(){} },
  peds: { list: [], hold: false },
  traffic: { hold: false },
  world: { setHour(){}, force(){} },
  hud: { toast(){}, banner(){}, nav: { set(){} } },
  tiles: { ground: () => 0, bodyClear: () => true },
  people: { constructor: { randomLook: () => ({ skin: 1, top: 1, legs: 1, h: 1 }) } },
  audio: { ctx: null },
  haptics: { rumble(){}, tick(){} },
  gore: { hit(){} },
  fireFx: { puff(){}, flame(){} }
};

const ob = new sD(mockG);
ob.act("swarm");
if (!ob.active || !ob.swarm35) throw new Error("Swarm mode failed to start");
if (equippedWeapon !== "pistol") throw new Error(`Expected auto-armed pistol, got ${equippedWeapon}`);
if (ob.armour !== 50) throw new Error(`Expected starting 50 armour, got ${ob.armour}`);

// Verify endless survival past 720s curfew does NOT auto-end!
ob.time = 750;
ob.update(0.1);
if (ob.over) throw new Error("BUG: Endless Swarm ended at 720s curfew!");
ob.time = 0;
ob.next = 0;

// Simulate through Wave 1, Wave 2, and Wave 3 (Boss Wave!)
let seenBoss = false, seenBloater = false;
for (let step = 0; step < 3000; step++) {
  ob.update(0.1);
  // Collect crate if present
  if (ob.bus27.crate) {
    mockG.brothers.me.x = ob.bus27.crate.x;
    mockG.brothers.me.z = ob.bus27.crate.z;
    ob.update(0.1);
  }
  // Collect any drop
  if (ob.bus27.drops.length) {
    const d = ob.bus27.drops[0];
    mockG.brothers.me.x = d.x;
    mockG.brothers.me.z = d.z;
    ob.update(0.1);
  }
  // Shoot live infected (mix of headshots & body shots)
  const alive = mockG.peds.list.filter(z => z.infected && !z.dead);
  if (alive.length) {
    const z = alive[0];
    if (z.boss35) seenBoss = true;
    if (z.bloater35) seenBloater = true;
    ob.hit(z, 0.5, 45, { zone: step % 2 === 0 ? "head" : "torso", push: 1.5 }, "shot");
  }
  if (ob.bus27.wave >= 4) break;
}

if (ob.bus27.wave < 4) throw new Error(`Expected to reach Wave 4, stuck at Wave ${ob.bus27.wave}`);
if (!seenBoss) throw new Error("Wave 3 Boss Juggernaut never spawned!");
if (!seenBloater) throw new Error("Hazmat Bloater never spawned!");
if (ob.bus27.bosses < 1) throw new Error("Boss kill not counted!");
if (ob.bus27.headshots < 5) throw new Error("Headshots not counted!");
if (ob.bus27.bestCombo < 3) throw new Error("Combo streak not chaining!");

// Test Armour absorption when taking zombie damage
mockG.brothers.me.hp = 100;
ob.armour = 50;
ob.damagePlayer(20); // 65% = 13 absorbed by armour, 7 HP damage
if (ob.armour !== 37 || mockG.brothers.me.hp !== 93) {
  throw new Error(`Armour math wrong: armour=${ob.armour}, hp=${mockG.brothers.me.hp}`);
}

// Test Overrun finish + persistent record saving + instant replay!
mockG.brothers.me.hp = 0;
ob.update(0.1);
if (!ob.over) throw new Error("Player death did not finish swarm run!");
if (book28.swarmBestWave < 4 || book28.swarmBestKills < 40) {
  throw new Error(`Records not saved: ${JSON.stringify(book28)}`);
}

// Instant replay (Fight Swarm Again)
ob.launchRun([{ x: 0, y: 0, z: 0, name: "Swarm Zone" }]);
if (ob.over || !ob.active || ob.bus27.wave !== 1 || mockG.brothers.me.hp !== 100) {
  throw new Error("Instant replay launchRun did not cleanly reset state!");
}

console.log(`ALL ENDLESS SWARM & OUTBREAK TESTS PASSED! (Reached Wave ${book28.swarmBestWave}, ${book28.swarmBestKills} kills, ${book28.swarmBestScore} score, Bosses & Bloaters verified, Armour & Instant Replay verified!)`);
