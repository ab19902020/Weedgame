import fs from "fs";

const scratch = ".";
const raw = fs.readFileSync(`${scratch}/shipment_improved.js`, "utf8");
const sStart = raw.indexOf("var l6={");
const sEnd = raw.indexOf("var tyt=86400");
const slice = raw.slice(sStart, sEnd);

// Minimal Three.js + DOM mock to run oS + WH + q3t + aS for real!
class Vec3 {
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this}
  copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
  clone(){return new Vec3(this.x,this.y,this.z)}
  length(){return Math.hypot(this.x,this.y,this.z)||1}
  normalize(){const l=this.length();this.x/=l;this.y/=l;this.z/=l;return this}
  divideScalar(s){this.x/=s;this.y/=s;this.z/=s;return this}
  addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this}
  distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}
  cross(v){return new Vec3(this.y*v.z-this.z*v.y,this.z*v.x-this.x*v.z,this.x*v.y-this.y*v.x)}
  applyMatrix4(){return this}
  applyQuaternion(){return this}
  project(){this.x=0;this.y=0;this.z=0.5;return this}
}
class Mat4 {
  copy(){return this}
  invert(){return this}
  multiplyMatrices(){return this}
  lookAt(){return this}
  makeBasis(){return this}
}
class Quat {
  copy(){return this}
  clone(){return new Quat}
  setFromRotationMatrix(){return this}
  setFromEuler(){return this}
}
class Euler { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z} }
class Color { constructor(c){this.c=c} set(c){this.c=c;return this} setRGB(){return this} }
class Box3 {
  constructor(){this.min=new Vec3(0,0,0);this.max=new Vec3(1,1,1)}
  isEmpty(){return false}
  union(){return this}
  setFromObject(){return this}
}
class Obj3D {
  constructor(){
    this.position=new Vec3; this.rotation=new Vec3; this.quaternion=new Quat; this.scale=new Vec3(1,1,1);
    this.children=[]; this.visible=true; this.matrixWorld=new Mat4; this.material={color:new Color(0),opacity:1,dispose(){},clone(){return {...this}}};
  }
  add(c){c.parent=this;this.children.push(c)}
  remove(c){const i=this.children.indexOf(c);if(i>=0)this.children.splice(i,1)}
  attach(c){this.add(c)}
  traverse(fn){fn(this);for(const c of this.children)c.traverse?.(fn)}
  updateMatrixWorld(){}
  updateWorldMatrix(){}
  getWorldPosition(v){return v.copy(this.position)}
  getObjectByName(){return null}
  lookAt(){}
  rotateX(){return this}
  rotateY(){return this}
  rotateZ(){return this}
  clone(){return new Obj3D}
}
class Geo { rotateX(){return this} dispose(){} computeBoundingBox(){this.boundingBox=new Box3} }
class Mat { constructor(o={}){Object.assign(this,o);this.color=new Color(o.color||0)} dispose(){} clone(){return new Mat(this)} }
class Tex { constructor(){this.colorSpace=0} dispose(){} }
class Mixer {
  update(){}
  clipAction(){return {reset(){return this},setEffectiveTimeScale(){return this},play(){return this},crossFadeFrom(){return this},stop(){return this},setLoop(){return this},timeScale:1,time:0}}
}
class Loader {
  setMeshoptDecoder(){return this}
  load(url, ok){ ok({ scene: new Obj3D, animations: [{ name: "idle", duration: 1 }, { name: "run", duration: 1 }, { name: "walk", duration: 1 }, { name: "death", duration: 2 }, { name: "death_back", duration: 2 }, { name: "hit", duration: 0.5 }] }); }
}

const byId = new Map();
const makeEl = (tag = "div") => {
  const el = {
    tagName: tag.toUpperCase(), _id: "", className: "", innerHTML: "", textContent: "",
    hidden: false, disabled: false, dataset: {}, children: [], style: {}, width: 128, height: 128, _parent: null,
    get id(){ return this._id; },
    set id(v){ this._id = v; if (v) byId.set(v, this); },
    get firstChild(){ return this.children[0]; },
    get lastChild(){ return this.children[this.children.length - 1]; },
    getContext: () => ({
      fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "", textBaseline: "",
      fillRect(){}, strokeRect(){}, fillText(){}, beginPath(){}, moveTo(){}, lineTo(){}, closePath(){},
      fill(){}, stroke(){}, clearRect(){}, save(){}, restore(){}, translate(){}, rotate(){}, scale(){},
      arc(){}, clip(){}, setTransform(){}
    }),
    classList: {
      _s: new Set(),
      add(...a){ a.forEach(x => this._s.add(x)); },
      remove(...a){ a.forEach(x => this._s.delete(x)); },
      toggle(x, v){ v ? this._s.add(x) : this._s.delete(x); }
    },
    appendChild(c){ c._parent = el; el.children.push(c); return c; },
    remove(){ if (el._id) byId.delete(el._id); if (el._parent) { const i = el._parent.children.indexOf(el); if (i >= 0) el._parent.children.splice(i, 1); } },
    addEventListener(){},
    querySelector(){ return makeEl(); },
    querySelectorAll(){ return []; },
    focus(){}
  };
  return el;
};

globalThis.document = {
  createElement: (t) => makeEl(t),
  getElementById: (id) => byId.get(id) || null,
  body: makeEl("body"),
  head: makeEl("head")
};
globalThis.window = { addEventListener(){}, removeEventListener(){}, innerWidth: 1280, innerHeight: 720 };
globalThis.innerWidth = 1280;
globalThis.innerHeight = 720;

const wrapped = `
const G = Vec3, zt = Mat4, Vt = Quat, Is = Euler, Gt = Obj3D, at = Obj3D, Gi = Obj3D;
const wa = Geo, Yi = Geo, ai = Geo, St = Geo, ne = Geo, Xt = Geo, Cc = Geo;
const ps = Mat, ze = Mat, gn = Mat, Ae = Tex, Lt = Color, qi = Box3, fp = Mixer, os = Loader;
const ie = 1, Ot = 2, ts = 3, P2 = 1, Ra = {};
const im = (s) => new Obj3D;
const vL = { id: 0, name: "Port", W: 120, D: 72, cx: 0, cz: 0, ax: [1, 0], ay: [0, 1], padY: 0 };
const m7 = () => ({ flip: 1, sites: { A: [-25, -10], B: [25, 10] } });
const dock28 = () => {};
const badge28 = () => {};
${slice}
return { oS, WH, wh, c8s, aS, vL };
`;

const { oS, wh, c8s, vL } = new Function("Vec3","Mat4","Quat","Euler","Obj3D","Geo","Mat","Tex","Color","Box3","Mixer","Loader", wrapped)(
  Vec3, Mat4, Quat, Euler, Obj3D, Geo, Mat, Tex, Color, Box3, Mixer, Loader
);

function makeMockG() {
  let activeWeapon = "carbine";
  const st = { mag: { carbine: 30, pistol: 15, smg: 30, heavy: 8, shotgun: 8, uzi: 32, ak: 30, sniper: 5 }, reloadT: 0, shake: 0 };
  const meObj = { x: 0, y: 0, z: 0, hp: 100, heading: 0, cash: 100, short: "Cal", vehicle: null };
  return {
    time: 10,
    scene: new Obj3D,
    camera: { position: new Vec3(0, 2, 0), quaternion: new Quat, fov: 60, far: 500, updateProjectionMatrix(){}, updateMatrixWorld(){}, getWorldDirection(v){ return v.set(0, 0, -1); } },
    port: { site: vL, footprints: [] },
    ports: [{ site: vL, footprints: [] }],
    tiles: { ground: () => 0 },
    brothers: { active: 0, me: meObj, b: [{ weapon: "carbine" }], cam: { foot: 0, yaw: 0 }, actor: [{ down: 0 }], speedNow: 0 },
    combat: {
      s: [st],
      hitMarkerT: 0, hitMarkerCrit: false, lastShotAt: -9,
      select(k){ activeWeapon = k; },
      status(){ return { key: activeWeapon, melee: false }; },
      fx: { tracer(){}, flash(){}, puff(){} },
      sample(){}
    },
    wanted: { clear(){}, lastHurt: -9, hurt(dmg){ meObj.hp = Math.max(0, meObj.hp - dmg); } },
    falls: { reset(){}, start(){} },
    hud: { toast(){}, banner(){} },
    audio: { tap(){}, raceGo(){}, raceFinish(){}, checkpoint(){}, explosion(){}, step(){}, heli(){} },
    haptics: { rumble(){}, shot(){} },
    input: { keys: new Set(), axis: () => ({ x: 0, y: 0 }), takeLook: () => ({ dx: 0, dy: 0 }), release(){} },
    parkour: { crouch: false },
    getWeapon: () => activeWeapon
  };
}

// ======================================================
// 1. DOMINATION 3-FLAG CONQUEST + 6v6 + CLASSES
// ======================================================
{
  const G = makeMockG();
  const ship = new oS(G);
  await ship.start({ mode: "dom", team: 0, skill: "regular", cls: "breacher", size: 6 });

  if (!ship.active || ship.mode !== wh.dom) throw new Error("Domination failed to start");
  if (ship.bots.length !== 11) throw new Error(`Expected 11 bots for 6v6, got ${ship.bots.length}`);
  if (ship.flags.length !== 3) throw new Error(`Expected 3 Domination flags (A/B/C), got ${ship.flags.length}`);
  if (G.getWeapon() !== "shotgun") throw new Error(`Expected Breacher primary shotgun, got ${G.getWeapon()}`);
  if (ship.me.frags !== 2) throw new Error(`Expected 2 frags on deploy, got ${ship.me.frags}`);

  // Quick-swap should toggle shotgun <-> uzi!
  ship.quickSwap();
  if (G.getWeapon() !== "uzi") throw new Error(`Expected Breacher secondary uzi on quickSwap, got ${G.getWeapon()}`);
  ship.quickSwap();
  if (G.getWeapon() !== "shotgun") throw new Error(`Expected toggle back to shotgun, got ${G.getWeapon()}`);

  // Stand on Flag B and capture it!
  const flagB = ship.flags.find(f => f.id === "B");
  const [bx, bz] = ship.toWorld(flagB.u, flagB.v);
  G.brothers.me.x = bx;
  G.brothers.me.z = bz;
  // Move enemy bots away from Flag B so it doesn't contest
  for (const b of ship.bots) { b.u = -45; b.v = -20; }
  for (let i = 0; i < 60; i++) {
    G.time += 0.1;
    ship.updateFlags(0.1);
  }
  if (flagB.owner !== 0) throw new Error(`Expected team 0 to capture Flag B, owner=${flagB.owner}`);
  if (ship.score[0] <= 0) throw new Error(`Expected Domination ticket tick > 0 after holding Flag B, got ${ship.score[0]}`);

  // Test Quick Frag throw + detonation kills nearby enemy + [FRAG] killfeed!
  const enemy = ship.bots.find(b => b.team === 1);
  enemy.dead = false; enemy.hp = 100; enemy.spawnT = 0;
  // Throw frag straight in camera dir (0, 0, -1)
  const threw = ship.throwFrag();
  if (!threw || ship.me.frags !== 1 || ship.frags.length !== 1) throw new Error("Frag throw failed");
  // Simulate until frag lands & detonates right next to enemy
  for (let i = 0; i < 16; i++) ship.updateFrags(0.1);
  const fObj = ship.frags[0];
  enemy.x = fObj.x; enemy.z = fObj.z;
  const [eu, ev] = ship.toUV(enemy.x, enemy.z);
  enemy.u = eu; enemy.v = ev;
  ship.updateFrags(0.3);
  if (!enemy.dead) throw new Error("Frag blast did not kill enemy right next to detonation");
  if (!ship.feed[0]?.html?.includes("[FRAG]")) throw new Error(`Expected [FRAG] tag in killfeed, got: ${ship.feed[0]?.html}`);

  // Test Hitmarker + Damage Arc + Respawn Mag & Frag Refill + Pending Class Swap
  const enemy2 = ship.bots.find(b => b.team === 1 && !b.dead);
  enemy2.spawnT = 0;
  ship.shotByPlayer(enemy2, { key: "shotgun", damage: 40, headMult: 2 }, true, new Vec3(), new Vec3(0,0,1));
  if (!(ship.hitX > 0 && ship.hitCrit)) throw new Error("Headshot did not trigger crit X-hitmarker");

  // Hurt player -> directional damage arc + suppression
  ship.me.spawnT = 0;
  ship.hurtMe(30, enemy2);
  if (ship.dmgArcs.length < 1 || ship.suppT <= 0) throw new Error("hurtMe did not record damage arc / suppression");

  // Cycle class while alive (after spawn protection) -> queued for next respawn
  ship.cycleClass();
  if (ship.nextCls !== "marksman") throw new Error(`Expected nextCls=marksman after cycle from breacher, got ${ship.nextCls}`);
  // Drain mags & frags, respawn -> should switch to marksman (sniper 5 / ak 30 / 2 frags)!
  G.combat.s[0].mag.sniper = 0;
  ship.me.frags = 0;
  ship.spawnMe(false);
  if (G.getWeapon() !== "sniper" || G.combat.s[0].mag.sniper !== 5 || G.combat.s[0].mag.ak !== 30 || ship.me.frags !== 2) {
    throw new Error(`Respawn loadout refill failed: weap=${G.getWeapon()}, sniper=${G.combat.s[0].mag.sniper}, frags=${ship.me.frags}`);
  }

  // Scavenger pack pickup test
  ship.dropPack(ship.me.u, ship.me.v);
  G.combat.s[0].mag.sniper = 1;
  G.brothers.me.hp = 50;
  ship.me.frags = 1;
  ship.updatePacks(0.1);
  if (G.combat.s[0].mag.sniper !== 5 || G.brothers.me.hp !== 90 || ship.me.frags !== 2) {
    throw new Error(`Scavenger pack failed: mag=${G.combat.s[0].mag.sniper} hp=${G.brothers.me.hp} frags=${ship.me.frags}`);
  }

  // Minimap draw smoke test
  const miniCtx = makeEl("canvas").getContext("2d");
  ship.drawMini(miniCtx, 160, 1);

  ship.end(true);
  if (ship.flags.length !== 0 || ship.frags.length !== 0 || ship.packs.length !== 0) {
    throw new Error("end() leaked flags/frags/packs!");
  }
  console.log("  [PASS] Shipment Domination 6v6, 4 Classes, Quick Frag, Scavenger, Hitmarker/DmgArc, Minimap, Cleanup OK");
}

// ======================================================
// 2. SEARCH & DESTROY REMATCH BUG FIX (matchWinner reset!)
// ======================================================
{
  const G = makeMockG();
  const ship = new oS(G);
  await ship.start({ mode: "snd", team: 0, skill: "regular", cls: "assault", size: 4 });
  ship.state = "live";
  // Win 4 rounds to set matchWinner = 0
  ship.rounds = [3, 0];
  ship.roundOver(0, "Defenders wiped");
  if (ship.matchWinner !== 0) throw new Error("Expected matchWinner=0 after 4th round win");

  // Now replay S&D! Previously matchWinner stayed 0 so round 1 ended the match immediately!
  await ship.start({ mode: "snd", team: 0, skill: "regular", cls: "assault", size: 4 });
  if (ship.matchWinner !== null) throw new Error(`BUG: matchWinner not reset on rematch (${ship.matchWinner})`);
  ship.state = "live";
  ship.roundOver(0, "Round 1 win");
  if (ship.matchWinner !== null) throw new Error("Round 1 win should NOT finish S&D match");
  // Tick past roundEnd timer -> must start Round 2, NOT finish!
  ship.endT = 0.05;
  ship.update(0.1);
  if (ship.state === "over" || ship.round !== 2) {
    throw new Error(`S&D rematch failed to advance to Round 2: state=${ship.state}, round=${ship.round}`);
  }
  ship.end(true);
  console.log("  [PASS] Shipment S&D Rematch Bug Fix (matchWinner cleanly reset, Round 2 starts properly)");
}

console.log("\nALL SHIPMENT COD/BATTLEFIELD SIMULATION TESTS PASSED!");
