// Enterable buildings: the sites (www/world/interiors.json, picked by tools/interiors/pick.mjs), the Enter and
// Leave prompts at their front doors, walking about inside (floors, stairs, walls and furniture), an indoor camera
// that stays in the room, a glowing marker and a real door outside each one, and the list the maps draw.
// The building's own shell stays as the world draws it; the interior sits inside it, faces turned inwards, so
// it can't be seen from outside and you see the street through its windows.
import * as THREE from 'three/webgpu';
import { atmScreenTex, atmSignTex, bankBandTex } from './atmScreen.js';
import { parodySite } from './brandParody.js';
import { makePlan, frontDoor } from './interiorPlan.js';
import { doorParts, doorMeshes, DOOR_KIND, splitLeaf } from './doorModel.js';
import { breakable, lived } from './breakInData.js';
import { hingedLeaf, restLeaf } from './breakIns.js';
import { buildInterior, buildInteriorSteps, setDaylight, loadFurniture } from './interiorMesh.js';
import { HomeTV } from './homeTV.js';
import { Restaurants } from './restaurants.js';
import { PubGames } from './pubGames.js';
import { Robbery } from './robbery.js';
import { Banks } from './bank.js';
import { BankJobs } from './bankJobs.js';
import { Shopping } from './shopping.js';
import { HomeLife } from './homeLife.js';
import { IndoorHurt } from './indoorHurt.js';
import { markGrowSites } from './growSites.js';
import { AutoSites } from './autoSites.js';
import { windowAt, windowOutsideAt, jumpOut, jumpIn } from './houseWindows.js';
import { pointInRing } from './tiles.js';
// (v1.2.8) a site's plan, made the first time it's asked for and kept from then on (a non-enumerable property, so a
// site still copies and saves as it did)
export function lazyPlan(s) {
  Object.defineProperty(s, 'plan', {
    configurable: true, enumerable: false,
    get() { const p = makePlan(this); Object.defineProperty(this, 'plan', { value: p, writable: true, configurable: true, enumerable: false }); return p; },
    set(v) { Object.defineProperty(this, 'plan', { value: v, writable: true, configurable: true, enumerable: false }); },
  });
}

export const KIND_LABEL = { trap: 'Trap house', nice: 'House', terrace: 'Terraced house', semi: 'Semi-detached house', detached: 'Detached house', bungalow: 'Bungalow',
  cottage: 'Cottage', warehouse: 'Warehouse', office: 'Offices', shop: 'Shop', pub: 'Pub', church: 'Church', mall: 'Shopping centre', food: 'Takeaway', gadget: 'TechZone',
  hotel: 'Coastal hotel', restaurant: 'Seaside restaurant', bank: 'Bank' };
export const KIND_COLOUR = { gadget: '#ff7a1a', trap: '#e5483b', nice: '#e8b33a', mall: '#8e5bd6', warehouse: '#5f7d95', office: '#2f8cff', shop: '#1fa37a', pub: '#b0703a', church: '#7c6bd1', food: '#f08a24',
  hotel: '#00a8b5', restaurant: '#e85d4a', bank: '#d4a017' };
const HOME = new Set(['terrace', 'semi', 'detached', 'bungalow', 'cottage']);
const SHOWCASE = new Set(['shop', 'food', 'pub', 'gadget', 'restaurant', 'bank']);   // (their rooms show through their windows: showcase())

export class Interiors {
  constructor(G) {
    this.G = G; this.homeTV=new HomeTV(this); this.sites = []; this.byId = new Map(); this.built = new Map();
    this.prompt = null; this.ready = false; this._pendingExtra = [];
    this.group = new THREE.Group(); this.group.name = 'interiors'; G.scene.add(this.group);
    this.outside = new THREE.Group(); this.outside.name = 'interior doors'; G.scene.add(this.outside);
    this.near = new Map();          // id -> { group, ring } outside: door and marker for nearby sites
    this.fade = { t: 0, dir: 0, then: null };
    this.fadeEl = Object.assign(document.createElement('div'), { id: 'fadeBlack' });
    Object.assign(this.fadeEl.style, { position: 'fixed', inset: '0', background: '#000', opacity: '0', pointerEvents: 'none', zIndex: '7', transition: 'none' });
    document.body.appendChild(this.fadeEl);
    this.ringMat = new THREE.MeshBasicNodeMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.ringGeo = new THREE.RingGeometry(0.55, 0.78, 40).rotateX(-Math.PI / 2);
    this.discGeo = new THREE.CircleGeometry(0.55, 32).rotateX(-Math.PI / 2);
    this.food = new Restaurants(G, this);
    this.rob = G.robbery = new Robbery(G, this);
    // (v0.93) what Cal can do: the bank's account and its jobs, buying in a shop, sleeping and the fridge at home
    this.bankJobs = new BankJobs(G, this); this.shopping = new Shopping(G, this); this.home = new HomeLife(G, this);
    this.banks = G.banks = new Banks(G, this);   // (v0.91) the banks' staff and customers (bank.js)   // the shopkeepers and their tills (robbery.js)
    this.auto = new AutoSites(G, this);   // (v1.7.19) almost every house, shop, office and warehouse open (autoSites.js)
    this.hurt = new IndoorHurt(G, this);   // (v1.4.6) the people in here can be shot (indoorHurt.js)
    G.events?.on?.('gunfire', e => this.hurt.gunfire(e.x, e.z));
    this.games = new PubGames(G);           // darts, pool and the fruit machine in the pubs (pubGames.js)   // staff, diners and ordering in the fast-food places (restaurants.js)
    // the supplied furniture library, before the first room is built (a room built without it uses the hand-built pieces)
    fetch('interiors/furniture.json').then(r => r.ok ? r.json() : null).then(j => j && loadFurniture(j)).catch(() => {});
    fetch('world/interiors.json').then(r => r.json()).then(j => { this.load(j.sites); G.fuel?.load(j.fuel || []); }).catch(e => console.warn('interiors', e));
  }
  _registerSite(s) {
    if (this.byId.has(s.id)) return;
    parodySite(s);   // a chain's real name becomes its parody (brandParody.js), before the plan or the title use it
    // the plan is cheap (no meshes): it fixes the front door's place along the wall
    if (s.kind === 'pub') s.food = 'pub';   // the bar's menu
    if (s.kind === 'hotel') s.food = 'hotelbar';
    if (s.kind === 'restaurant' && !s.food) s.food = 'seaside';
    s.brothersHome=s.id===2 && s.district==='Woodley';
    // (v1.2.8) the plan is made now for the few things the street needs from it (the front door's place and size, a
    // bank's colours), and then let go: it's made again, the same (it's all from the site's seed), the first time
    // anything needs the inside (lazyPlan). Before, all 337 plans were kept from the start, every room, wall and
    // piece of furniture of every building: 380 thousand objects, a fifth of what the garbage collector had to walk
    // through on every full collection
    const plan = makePlan(s);
    // (v1.7.23) a house found on the map: its door outside goes over the one painted on its front (autoSites.js paint),
    // which the plan's hall has been laid out to meet (within half a metre where the house is too narrow for it)
    const dx = s.auto && s.paint != null && Math.abs(s.paint - plan.site.doorX) < 0.6 ? s.paint : plan.site.doorX, out = (s.door.wall || 0) + 0.75;
    s.front = { w: plan.frontW, top: plan.frontTop, brand: plan.bank?.brand, techUnit: !!plan.techUnit };
    // (v1.7.8) a house you can break into: its back door (breakIns.js), where you stand outside it (the back wall's
    // outer face is found properly once the street's built round it: outsideBits)
    if (breakable(s) && plan.back) { s.backX = plan.back.x; s.bface = s.D + (s.door.wall || 0); [s.bx, s.bz] = this.toWorld(s, s.backX, s.bface + 0.75); }
    lazyPlan(s);
    [s.dx, s.dz] = this.toWorld(s, dx, -out);           // where you stand to go in
    [s.wx, s.wz] = this.toWorld(s, dx, -(s.door.wall || 0)); // the outside face of the front wall
    s.title = this.title(s);
    this.byId.set(s.id, s);
    this.sites.push(s);
  }
  // (v1.7.19) a site let go (autoSites.js: one well behind you): off the lists, its door outside taken down
  removeSite(s) {
    const b = this.built.get(s.id); if (b) this.drop(b);
    const n = this.near.get(s.id); if (n) this.dropNear(s.id, n);
    this.byId.delete(s.id); const j = this.sites.indexOf(s); if (j >= 0) this.sites.splice(j, 1);
  }
  addSites(extra) {
    if (!this.ready) { this._pendingExtra.push(...extra); return; }
    for (const s of extra) this._registerSite(s);
    this.G.events?.emit?.('interiors', { n: this.sites.length });
  }
  load(sites) {
    this.sites = []; this.byId.clear();
    markGrowSites(sites);   // (v1.6.6) thirty of the houses are cannabis grows (growSites.js), before their plans are made
    for (const s of sites) this._registerSite(s);
    for (const s of this._pendingExtra) this._registerSite(s);
    this._pendingExtra.length = 0;
    this.ready = true;
    this.G.events?.emit?.('interiors', { n: this.sites.length });
  }
  title(s) {
    if(s.brothersHome)return "Brothers’ home, "+s.street;
    if (s.kind === 'trap') return `Trap house, ${s.street}`;
    if (s.kind === 'nice') return `The nicer house, ${s.street}`;
    if (s.kind === 'mall') return 'The Oracle';
    if (s.kind === 'gadget') return `TechZone, ${s.town || s.district}`;
    if (s.kind === 'hotel' || s.kind === 'restaurant' || s.kind === 'bank') return `${s.name}, ${s.district}`;
    if (s.kind === 'food') return s.name + (s.street && !/^A\d|^M\d/.test(s.street) ? ', ' + s.street : ', ' + s.district);
    if (s.name && !HOME.has(s.kind)) return s.name;
    return `${KIND_LABEL[s.kind] || 'Building'}${s.street ? ', ' + s.street : ''}`;
  }
  toWorld(s, lx, ly) { return [s.o[0] + s.ax[0] * lx + s.ay[0] * ly, s.o[1] + s.ax[1] * lx + s.ay[1] * ly]; }
  toLocal(s, x, z) { const dx = x - s.o[0], dz = z - s.o[1]; return [dx * s.ax[0] + dz * s.ax[1], dx * s.ay[0] + dz * s.ay[1]]; }

  // ---------------------------------------------------------------- the interior you're in
  ensure(s) {
    let b = this.built.get(s.id);
    if (b) { b.used = performance.now(); return b; }
    const g = this.G.tiles.ground(s.dx, s.dz);
    const floor0 = Math.max(s.base, g ?? s.base) + 0.12;
    // (v1.4.8) built ahead a piece a frame (prebuild), or here and now (walking in)
    const J = this._job; let group;
    if (J?.s === s) { this._job = null; if (J.group) group = J.group; else { let r; while (!(r = J.it.next()).done); group = r.value; } }
    else group = buildInterior(s.plan);
    // the plan's frame: x along ax, up, y along ay (right-handed, so faces keep their facing)
    group.matrixAutoUpdate = false;
    group.matrix.set(s.ax[0], 0, s.ay[0], s.o[0], 0, 1, 0, floor0, s.ax[1], 0, s.ay[1], s.o[1], 0, 0, 0, 1);
    group.matrixWorldNeedsUpdate = true;
    this.group.add(group);
    b = { site: s, plan: s.plan, floor0, group, used: performance.now() };
    const self = this;
    b.collide = (x, z, r, y) => { const [lx, ly] = self.toLocal(s, x, z); const [px, py] = s.plan.collide(lx, ly, r, y - floor0); return self.toWorld(s, px, py); };
    b.floorAt = (x, z, y) => { const [lx, ly] = self.toLocal(s, x, z); return floor0 + s.plan.floorAt(lx, ly, y - floor0); };
    b.camera = (c, dt, tx, ty, tz) => self.camera(b, c, dt, tx, ty, tz);
    this.built.set(s.id, b);
    // keep the two most recent
    if (this.built.size > 4) { const old = [...this.built.values()].sort((p, q) => p.used - q.used)[0]; if (old !== b) this.drop(old); }
    return b;
  }
  // (v1.4.8) a building's rooms built ahead, a few milliseconds a frame (update), for the shop windows (showcase):
  // true once they're ready for ensure
  prebuild(s) {
    if (this._job?.s !== s) this._job = { s, it: buildInteriorSteps(s.plan), group: null };
    return !!this._job.group;
  }
  stepJob(ms = 3) {
    const J = this._job; if (!J || J.group) return;
    const t0 = performance.now();
    do { const r = J.it.next(); if (r.done) { J.group = r.value; this._showT = 0; return; } } while (performance.now() - t0 < ms);
  }
  drop(b) { this.group.remove(b.group); b.group.traverse(o => o.geometry?.dispose()); this.built.delete(b.site.id); }
  // the built interior a brother is in (for walking and the camera), or null
  at(bro) {
    if (bro?.inside === 'casino') { const C = this.G.casino?.at(bro); if (!C) this.G.casino?.eject(bro); return C; }   // (v1.6.3: Kiln & Crown, casino.js)
    if (bro?.inside === 'sonning') { const E = this.G.estate?.at(bro); if (!E && this.G.estate?.ready) this.G.estate.eject(bro); return E; }   // (v1.6.8: Sonning House, sonning.js)
    if (!bro?.inside || !this.ready) return null;
    const s = this.byId.get(bro.inside) || this.auto?.resolve(bro.inside);
    if (!s && bro.inside >= 1e6 && (this._autoWait = (this._autoWait || 0) + 1) < 600) return null;   // (an auto site whose tile isn't in yet: wait for it)
    this._autoWait = 0;
    // (a save from another version might name a building he isn't standing in: then he's simply outside)
    if (s) { const [lx, ly] = this.toLocal(s, bro.x, bro.z); if (lx > -2 && lx < s.W + 2 && ly > -2 && ly < s.D + 2) return this.ensure(s); }
    bro.inside = null; return null;
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (!this.ready) return;
    this.stepJob();
    const G = this.G, B = G.brothers, me = B.me;
    this.fadeStep(dt);
    const IN = this.at(me);
    if (!IN) this.auto.update(dt, me);
    // outside: the nearest two shops, takeaways and pubs within 30 m show their real rooms through their windows
    const show = this.showcase(IN, dt);
    for (const b of this.built.values()) b.group.visible = b === IN || show.includes(b);
    const U0 = G.U;
    if (U0?.shOn0) for (let k = 0; k < 2; k++) {
      const b = show[k], on = U0['shOn' + k];
      if (!b) { on.value = 0; continue; }
      const s = b.site; U0['shO' + k].value.set(s.o[0], s.o[1]); U0['shX' + k].value.set(s.ax[0], s.ax[1]); U0['shY' + k].value.set(s.ay[0], s.ay[1]);
      // (v1.7.21) a house: every floor shows (the rooms upstairs through the upstairs windows), a shop just its own floor
      const L = b.plan.levels, top = SHOWCASE.has(s.kind) ? L[0].ceil - 0.05 : L[L.length - 1].h + L[L.length - 1].ceil - 0.05;
      U0['shWD' + k].value.set(s.W, s.D, b.floor0, top); on.value = 1;
    }
    for (const b of show) {
      if (b.site.kind === 'shop') this.rob.update(dt, b, me);
      else if (b.site.kind === 'bank') this.banks.update(dt, b, me);
      else if (b.site.kind === 'gadget') { this.G.techShop?.decorate(b); for (const a of this.G.techShop?.people(b) || []) a.t += dt; if (b.techDemo) b.techDemo.rotation.y += dt * 0.35; }
      else if (SHOWCASE.has(b.site.kind)) this.food.update(dt, b, me, true);
    }
    if ((IN?.site.id ?? null) !== (this._vegFor ?? null)) {
      this._vegFor = IN?.site.id ?? null; if (IN) this.hideVeg(IN.site); else this.showVeg();
      // and cut the terrain, paths and walls out of its footprint (a hillside ran through some upstairs rooms)
      const U = G.U;
      if (U?.inOn) { if (IN) { const s = IN.site; U.inO.value.set(s.o[0], s.o[1]); U.inX.value.set(s.ax[0], s.ax[1]); U.inY.value.set(s.ay[0], s.ay[1]); U.inWD.value.set(s.W, s.D, IN.floor0); U.inOn.value = 1; } else U.inOn.value = 0; }
    }
    // brighter by day, warmer at night
    setDaylight(1 - (G.U?.night?.value ?? 0));
    this.prompt = null;
    if (!this.fade.dir && !B.vehicleOf(me) && !G.transit?.ride) {
      const story = G.episodes?.promptFor?.(me) || G.calls?.promptFor?.(me);   // (v1.7.6: the phone ringing, the boot: episodes.js)   // (v1.7.15: or someone else ringing: calls.js)
      if (story) this.prompt = story;
      else if (IN) {
        const [lx, ly] = this.toLocal(IN.site, me.x, me.z), P = IN.plan;
        if (IN.site.kind === 'casino' || IN.site.kind === 'estate') this.prompt = IN.prompt(me);
        else if (Math.hypot(lx - P.exit.x, ly - P.exit.y) < 1.3 && me.y - IN.floor0 < 0.8) this.prompt = this.G.prison?.exitLocked?.(IN) ? { text: 'The door’s locked', act: 'none', site: IN.site } : { text: 'Leave', act: 'leave', site: IN.site };
        else if(me.y-IN.floor0<.9 && P.items.some(i=>(i.type==='radio'||i.type==='jukebox')&&Math.hypot(lx-i.x,ly-i.y)<(i.type==='jukebox'?1.3:1.45)))this.prompt={text:P.items.some(i=>i.type==='jukebox')?'Jukebox':'Use radio',act:'radio',site:IN.site};
        else if(P.levels[0].rooms.some(r=>r.name==='living') && !this.homeTV.seated && me.y-IN.floor0<.9 && (()=>{const sofa=P.items.find(it=>it.type.startsWith('sofa'));return sofa && Math.hypot(lx-sofa.x,ly-sofa.y)<2.2;})())this.prompt={text:'Sit on sofa',act:'sit',site:IN.site};
        // (v1.4.6) shots fired in here: nobody's serving, selling or banking for a while
        else if (IN.panic && G.time - IN.panic < 240 && !IN.site.prison && !HOME.has(IN.site.kind) && (IN.site.kind !== 'shop' || !this.rob.prompt(IN, me) || this.rob.prompt(IN, me).act !== 'rob')) this.prompt = { text: 'Nobody’s serving', act: 'none', site: IN.site };
        else if (IN.site.kind === 'food' || IN.site.kind === 'pub' || IN.site.kind === 'restaurant' || IN.site.kind === 'hotel') {
          const till = this.food.tillAt(IN, me);
          if (till != null) this.prompt = { text: IN.site.kind === 'pub' || IN.site.kind === 'hotel' ? 'Buy a drink' : 'Order', act: 'order', site: IN.site, till };
          else for (const gm of IN.plan.games || []) if (Math.hypot(lx - gm.x, ly - gm.y) < 1.1) { this.prompt = { text: { darts: 'Play darts', pool: 'Play pool', fruit: 'Fruit machine' }[gm.type], act: 'game', site: IN.site, game: gm }; break; }
        }
        else if (IN.site.kind === 'shop') { const pr = this.rob.prompt(IN, me); if (pr) this.prompt = pr; }
        else if (IN.site.kind === 'bank') { const pr = this.bankJobs.prompt(IN, me); if (pr) this.prompt = pr; }
        else if (IN.site.prison) { const pr = this.G.prison?.prompt(IN, me); if (pr) this.prompt = pr; }   // (v0.95: HMP Shinfield, prison.js)
        else if ((IN.site.brothersHome || IN.site.buyableHome) && this.G.outfits?.prompt(IN, me)) this.prompt = this.G.outfits.prompt(IN, me);   // (v1.7.16: the wardrobe, outfits.js)
        else if (breakable(IN.site) && this.G.breakIns?.prompt(IN, me)) this.prompt = this.G.breakIns.prompt(IN, me);   // (v1.7.8: the back door, searching the place: breakIns.js)
        else if (IN.site.grow && this.G.grow?.prompt(IN, me)) this.prompt = this.G.grow.prompt(IN, me);   // (v1.6.6: cut, bag up: growHouses.js)
        else if (HOME.has(IN.site.kind) || IN.site.kind === 'trap' || IN.site.kind === 'nice') { const pr = this.home.prompt(IN, me); if (pr) this.prompt = pr; }
        // TechZone (techShop.js): the till and the demo drone, in its own stores and The Oracle's unit
        else if (IN.site.kind === 'gadget' || IN.site.kind === 'mall') { const pr = this.G.techShop?.prompt(IN, me); if (pr) this.prompt = pr; }
        // (v1.7.21) at a window in an outside wall: out through it (houseWindows.js); right up against the glass, before
        // anything else in reach (a chest of drawers under the window)
        { const lp = this.G.royale?.promptIn?.(IN, me); if (lp) this.prompt = lp; }   // (v1.7.22: Drop Zone's loot crate inside the door, royale.js)
        if (!this.homeTV.seated) { const w = windowAt(this, IN, me); if (w && (!this.prompt || w.d < 0.75)) this.prompt = { text: w.upstairs ? 'Jump out of window [□ / △]' : 'Climb out of window [□ / △]', act: 'window', site: IN.site, win: w }; }
      } else {
        let best = null, bd = 2.3;
        for (const s of this.sites) { if (s.razed) continue; const d = Math.hypot(s.dx - me.x, s.dz - me.z); if (d < bd) { bd = d; best = s; } }
        // (v0.93) a cash machine in the street comes before a door (streetAtms.js)
        const atm = G.estate?.promptFor?.(me) || G.buyableHomes?.promptFor?.(me) || G.grow?.promptFor?.(me) || G.trevor?.promptFor?.(me) || G.shipment?.promptFor?.(me) || G.cashVans?.promptFor?.(me) || G.atms?.promptFor?.(me);   // (v1.5.3: the Shipment terminal, the bomb)   // (v0.95: a cash truck's back doors first)
        const back = !atm && this.G.breakIns?.backNear(me);   // (v1.7.8: round the back of a house: breakIns.js)
        const winOut = !atm && !best && !back ? windowOutsideAt(this, me) : null;
        if (atm) this.prompt = { ...atm, d: 0 };
        else if (back && (!best || back.d < bd)) this.prompt = { ...this.G.breakIns.promptAt(back.s, true), d: back.d };
        else if (best && breakable(best) && this.G.breakIns) this.prompt = { ...this.G.breakIns.promptAt(best, false), d: bd };
        else if (best) this.prompt = { text: 'Enter', act: 'enter', site: best, d: bd };
        else if (winOut) this.prompt = { text: 'Climb in window [□ / △]', act: 'windowIn', site: winOut.site, win: winOut, d: winOut.d };
      }
    }
    // doors and markers outside the buildings near you
    if ((this._nearT = (this._nearT || 0) - dt) <= 0) { this._nearT = 0.5; this.refreshNear(me); }
    // the restaurant you're in: staff, your order; the menu closes when you walk off; the takeaway bag on the HUD
    if (IN && IN.site.kind === 'shop') this.rob.update(dt, IN, me); else if (this.rob.job) this.rob.job = null;
    if (IN && IN.site.kind === 'bank' && !show.includes(IN)) this.banks.update(dt, IN, me);
    this.bankJobs.update(dt); this.shopping.counter.update();
    if (IN?.site.prison) this.G.prison?.updateInside(dt, IN);
    if (IN?.site.kind === 'casino' || IN?.site.kind === 'estate') IN.update(dt);
    if (IN && (IN.site.kind === 'food' || IN.site.kind === 'pub' || IN.site.kind === 'restaurant' || IN.site.kind === 'hotel')) { this.food.update(dt, IN, me); if (this.food.panel && this.food.tillAt(IN, me) == null) this.food.close(); }
    else if (this.food.panel) this.food.close();
    if (this.food.order && !this.food.order.done && (!IN || IN.site !== this.food.order.site) && G.time > this.food.order.readyAt + 2) { const o = this.food.order; o.ready = true; this.food.takeAway(o); }
    this.food.hud();
    const t = G.time || performance.now() / 1000;
    // (forEach: iterating a Map's entries makes a [key, value] array for each one, every frame)
    this.near.forEach((n, id) => {
      const s = this.byId.get(id);
      if (n.ringY == null) { const g = G.tiles.ground(s.dx, s.dz); if (g != null) { n.ringY = g; n.group.position.y = g; } }
      const k = 1 + 0.08 * Math.sin(t * 2.4 + id);
      n.ring.scale.set(k, 1, k); n.ring.visible = n.disc.visible = !IN && !s.auto;   // (v1.7.19: the ordinary houses: just their door)
    });
    this.hurt.update(dt);   // (v1.4.6: after the places' own code: the hurt and the frightened)
  }
  // the people inside the place you're in (staff, diners), drawn with the street's crowd
  // the enterable shops, takeaways, pubs and TechZones near the camera outside whose real rooms show through their windows
  // (re-picked twice a second; built on the way, one a frame)
  showcase(IN, dt) {
    // (not from a car or a bus: going past at speed you'd only have time to see a hitch as each one was built)
    const B = this.G.brothers;
    if (IN || B.vehicleOf(B.me) || this.G.transit?.ride) return (this._show = []);
    this._showT = (this._showT || 0) - dt;
    if (this._showT > 0 && this._show) return this._show.filter(b => this.built.get(b.site.id) === b);
    this._showT = 0.5;
    const c = this.G.camera.position, near = [], me = B.me;
    // a new one's built (10-40 ms) only at walking pace and with it in front of the camera: never while running past
    const pace = this._showP ? Math.hypot(me.x - this._showP[0], me.z - this._showP[1]) / 0.5 : 0;
    this._showP = [me.x, me.z];
    const fwd = this.G.camera.getWorldDirection(this._fwd ??= new THREE.Vector3());
    for (const s of this.sites) {
      if (!SHOWCASE.has(s.kind) && !HOME.has(s.kind) && s.kind !== 'trap' && s.kind !== 'nice') continue;   // (v1.7.21: the houses too, the people in them seen through the windows)
      if (s.prison || s.brothersHome || s.razed) continue;
      const d = Math.hypot(s.dx - c.x, s.dz - c.z);
      if (d < 30) near.push([d, s]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const out = []; let builtOne = false;
    for (const [d, s] of near.slice(0, 2)) {
      if (!this.built.has(s.id)) {
        const inView = d < 10 || ((s.dx - c.x) * fwd.x + (s.dz - c.z) * fwd.z) / d > 0.35;
        if (builtOne || pace > 3.2 || !inView) continue;
        builtOne = true;
        if (!this.prebuild(s)) continue;   // (v1.4.8: over the next few frames, then shown)
      }
      out.push(this.ensure(s));
    }
    return (this._show = out);
  }
  // (v1.7.21) a round or a rocket reaching the outside wall of a building whose rooms are showing through its windows
  // (showcase): in through the glass, if it's at a window's height in its storey (the panes the street sees are the
  // building shader's own, in a band up each storey: a shop's front from near the floor, a house's from waist height).
  // The building, or null
  glassAt(x, y, z) {
    for (const b of this._show || []) {
      const s = b.site, [lx, ly] = this.toLocal(s, x, z);
      if (lx < -1.2 || lx > s.W + 1.2 || ly < -1.2 || ly > s.D + 1.2) continue;
      const L = b.plan.levels, h = y - b.floor0, shopK = SHOWCASE.has(s.kind), last = L[L.length - 1];
      if (h < 0.1 || h > (shopK ? L[0].ceil : last.h + last.ceil) + 0.6) continue;
      // (v1.7.23) by the façade's own storeys (its floor height and base, as the building shader paints its windows:
      // materials.js fh, fv, winBot/winTop): the plan's storeys inside are lower, so a shot through an upstairs window
      // you could see a person through was stopped as the wall under it
      const F = this.facadeAt(x, z);
      if (F) {
        const fh = Math.max(2.4, F.fh || 2.7), uy = y - F.base, fi = Math.floor(uy / fh), fv = uy / fh - fi;
        const [lo, hi] = shopK ? (fi === 0 ? [0.1, 0.78] : [0.42, 0.74]) : [0.35, 0.81];
        if (uy > 0 && fv > lo && fv < hi) return b;
        continue;
      }
      const lv = L[b.plan.levelAt(h + 0.05)], k = (h - lv.h) / Math.max(2.2, lv.ceil);
      if (shopK ? k > 0.06 && k < 0.8 : k > 0.3 && k < 0.86) return b;
    }
    return null;
  }
  // the footprint (x, z) is in, as the tiles drew it: { fh: its storey height, base } (tileWorker.js colMeta)
  facadeAt(x, z) {
    let hit = null;
    this.G.tiles?.buildingsNear?.(x, z, 1, (P, s, n, top, base, meta, bi) => {
      if (!meta || n < 3 || top <= -9000) return;
      if (pointInRing(P, s, n, x, z)) { hit = { fh: meta[bi * 9 + 1], base }; return false; }
    });
    return hit;
  }
  // inside the rooms of a building (its plan's box, floor to the top ceiling)
  inRooms(b, x, z, y) {
    const s = b.site, [lx, ly] = this.toLocal(s, x, z), L = b.plan.levels, last = L[L.length - 1], h = y - b.floor0;
    return lx > -1.2 && lx < s.W + 1.2 && ly > -1.2 && ly < s.D + 1.2 && h > -0.3 && h < last.h + last.ceil + 0.3;
  }
  peopleOf(b) {
    const k = b.site.kind;
    if (k === 'casino' || k === 'estate') return b.people();
    if (lived(b.site)) return this.G.breakIns?.people(b) || [];   // (v1.7.8: whoever's in a house you've broken into: breakIns.js; v1.7.21: and the houses opened on the way)
    return k === 'food' || k === 'pub' ? this.food.people(b) : k === 'shop' ? this.rob.people(b) : k === 'bank' ? this.banks.people(b) : k === 'gadget' || k === 'mall' ? (this.G.techShop?.people(b) || []) : b.site.prison ? (this.G.prison?.peopleIn(b) || []) : [];
  }
  // (v1.4.8) made once a frame into the same list (it was read several times a frame, a new filtered array each time)
  get people() {
    const out = this._people ||= [], f = this.G.frame;
    if (this._peopleF === f) return out;
    this._peopleF = f; out.length = 0;
    const add = b => { for (const a of this.peopleOf(b)) if (!a.gone) out.push(a); };   // (v1.4.6: not those who've run out of the door)
    const b = this.at(this.G.brothers.me);
    if (b) add(b);
    else for (const s of this._show || []) add(s);   // outside: the people in the rooms showing through the windows
    return out;
  }
  refreshNear(me) {
    const R = 140;
    for (const s of this.sites) {
      const d = Math.hypot(s.dx - me.x, s.dz - me.z), have = this.near.get(s.id);
      if (s.razed) { if (have) this.dropNear(s.id, have); continue; }   // (v1.7.21: rocketed flat: houseBlast.js)
      if (d < R && !have) this.near.set(s.id, this.outsideBits(s));
      else if (d > R + 40 && have) this.dropNear(s.id, have);
    }
  }
  dropNear(id, have) { this.outside.remove(have.group); have.group.traverse(o => { if (o.geometry && o.geometry !== this.ringGeo && o.geometry !== this.discGeo && o.geometry !== this._stepGeo && o.geometry !== this._holeGeo && o.geometry !== this._punchGeo) o.geometry.dispose(); }); this.near.delete(id); }
  // a glowing ring on the pavement at the door, and a real front door on the building's front wall
  outsideBits(s) {
    const group = new THREE.Group();
    const col = new THREE.Color(KIND_COLOUR[s.kind] || '#e9f2ff');
    const mat = this.ringMat.clone(); mat.color.copy(col);
    const ring = new THREE.Mesh(this.ringGeo, mat); ring.position.set(s.dx, 0.06, s.dz); ring.renderOrder = 3;
    const dm = this.ringMat.clone(); dm.color.copy(col).multiplyScalar(0.35); dm.opacity = 0.35;
    const disc = new THREE.Mesh(this.discGeo, dm); disc.position.set(s.dx, 0.05, s.dz); disc.renderOrder = 3;
    group.add(ring, disc);
    // the front door (doorModel.js: a proper door for the kind of building, the same one you see from inside), on
    // the front wall at the floor's height, with a step up to it from the pavement
    const w = s.front.w ? s.front.w * 2 : 0.94, h = s.front.top || 2.05;
    const g = this.G.tiles.ground(s.dx, s.dz), gy = g ?? s.base;
    const lift = Math.max(0.06, Math.min(0.6, Math.max(s.base, gy) + 0.12 - gy));
    const yaw = Math.atan2(-s.ay[0], -s.ay[1]);   // facing out (-ay)
    const holder = new THREE.Group();
    holder.position.set(s.wx, 0, s.wz); holder.rotation.y = yaw;
    const door = new THREE.Group(); door.position.y = lift; holder.add(door);
    let leaf = null, backLeaf = null;
    this._stepGeo ??= new THREE.BoxGeometry(1, 1, 1); this._stepMat ??= new THREE.MeshStandardNodeMaterial({ color: 0x9a9690, roughness: 0.9 });
    if (breakable(s)) {
      // (v1.7.8) the frame in the wall, the leaf on its hinge, kicked in or not (breakIns.js); the same door seen from
      // inside (interiorMesh.js draws only the frame there)
      const parts = splitLeaf(doorParts(DOOR_KIND(s), w, h, frontDoor(s) ?? 0x2a2d31, s.id), w, h);
      for (const m of doorMeshes(parts.frame)) door.add(m);
      leaf = hingedLeaf(parts.leaf, w); door.add(leaf.pivot); restLeaf(leaf, this.G.breakIns?.door(s, false));
      leaf.hole = this.doorHole(door, leaf, w, h);
      if (s.backX != null) backLeaf = this.backDoorBits(s, group, w, h);
    } else for (const m of doorMeshes(doorParts(DOOR_KIND(s), w, h, frontDoor(s) ?? 0x2a2d31, s.id))) door.add(m);
    this._stepGeo ??= new THREE.BoxGeometry(1, 1, 1); this._stepMat ??= new THREE.MeshStandardNodeMaterial({ color: 0x9a9690, roughness: 0.9 });
    const step = new THREE.Mesh(this._stepGeo, this._stepMat); step.scale.set(w + 0.4, lift, 0.45); step.position.set(0, lift / 2, 0.22); holder.add(step);
    if (s.kind === 'bank') this.bankFront(s, holder, lift, h, w);
    holder.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    group.add(holder);
    this.outside.add(group);
    const n = { group, ring, disc, holder, ringY: null, leaf, backLeaf };
    // the door's base on the ground in front of the wall
    if (g != null) { group.position.y = g; n.ringY = g; }
    return n;
  }

  // (v1.7.8) the hall behind a kicked-in door, seen from the street. The houses' outer walls are solid (the door on
  // them is the tiles' facade), so a leaf swung in would vanish into the wall: instead the hall (a dim box behind the
  // wall) and the leaf are drawn first, then an unseen pane in the opening writes its depth, so the wall drawn after
  // it is held off there and the hall shows through. Shown only while the door's open and you're outside it.
  doorHole(door, leaf, w, h) {
    this._holeMats ||= (() => {
      const m = (c, r = 1) => new THREE.MeshStandardNodeMaterial({ color: c, roughness: r, side: THREE.BackSide });
      const wall = m(0x7d776d), punch = new THREE.MeshBasicNodeMaterial({ colorWrite: false });
      return { list: [wall, wall, m(0x8d8980), m(0x3f2d20, 0.8), wall, m(0x5f5a52)], punch };
    })();
    const g = new THREE.Group(), D = 1.7, W = w + 1.3, H = h + 0.35;
    const hall = new THREE.Mesh(this._holeGeo ||= new THREE.BoxGeometry(1, 1, 1), this._holeMats.list);
    hall.scale.set(W, H, D); hall.position.set(0.25, H / 2 - 0.005, -D / 2 - 0.05);
    const punch = new THREE.Mesh(this._punchGeo ||= new THREE.PlaneGeometry(1, 1), this._holeMats.punch);
    punch.scale.set(w - 0.004, h - 0.02); punch.position.set(0, 0.015 + (h - 0.02) / 2, 0.004);
    hall.renderOrder = -200; punch.renderOrder = -199; leaf.pivot.traverse(o => { if (o.isMesh) o.renderOrder = -200; });
    for (const o of [hall, punch]) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; }
    g.add(hall, punch); door.add(g); g.visible = false;
    return g;
  }
  // (v1.7.8) a house's back door (breakIns.js): on the back wall's outer face (found by stepping out from the plan's
  // back edge until clear of the building), at the floor's height, a step down to the garden
  backDoorBits(s, group, w, h) {
    const G = this.G, T = G.tiles;
    let face = s.D;
    for (let k = 0; k < 40; k++) { const [x, z] = this.toWorld(s, s.backX, s.D + k * 0.05 + 0.03); if (!T.insideBuilding?.(x, z)) { face = s.D + k * 0.05; break; } }
    s.bface = face; [s.bx, s.bz] = this.toWorld(s, s.backX, face + 0.75);
    const gF = T.ground(s.dx, s.dz) ?? s.base, floor = Math.max(s.base, gF) + 0.12, gb = T.ground(s.bx, s.bz, floor + 0.5) ?? gF; s.bgy = gb;
    const lift = Math.max(0.06, Math.min(0.9, floor - gb));
    const holder = new THREE.Group(), [wx, wz] = this.toWorld(s, s.backX, face);
    holder.position.set(wx, gb - gF, wz); holder.rotation.y = Math.atan2(s.ay[0], s.ay[1]);   // facing out the back (+ay)
    const door = new THREE.Group(); door.position.y = lift; holder.add(door);
    // the back door: a plain white uPVC one, half glazed (frosted), whatever's at the front
    const parts = splitLeaf(doorParts('house', w, h, 0xf1f0ea, s.id * 3 + 1), w, h);
    for (const m of doorMeshes(parts.frame)) door.add(m);
    const leaf = hingedLeaf(parts.leaf, w); door.add(leaf.pivot); restLeaf(leaf, this.G.breakIns?.door(s, true));
    leaf.hole = this.doorHole(door, leaf, w, h);
    const step = new THREE.Mesh(this._stepGeo, this._stepMat); step.scale.set(w + 0.4, lift, 0.5); step.position.set(0, lift / 2, 0.25); holder.add(step);
    holder.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    group.add(holder);   // (the group sits at the ground by the front door: this is placed relative to that)
    return leaf;
  }
  // (v0.91) a bank's frontage: the lit fascia over the doors with its name and emblem in the bank's colours, a hanging
  // blade sign, and a cash machine in the wall beside the doors
  bankFront(s, holder, lift, h, w) {
    const brand = s.front.brand ?? 0x1f4e79, hex = '#' + brand.toString(16).padStart(6, '0');
    const key = 'bankfascia:' + s.id; this._tex ||= new Map();
    let tex = this._tex.get(key);
    if (!tex && typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
      g.fillStyle = hex; g.fillRect(0, 0, 1024, 128); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, 1024, 10); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 118, 1024, 10);
      // the emblem: a stylised column-and-pediment in a ring
      g.strokeStyle = '#f5e7b8'; g.lineWidth = 6; g.beginPath(); g.arc(80, 64, 42, 0, 7); g.stroke();
      g.fillStyle = '#f5e7b8'; g.beginPath(); g.moveTo(52, 52); g.lineTo(80, 34); g.lineTo(108, 52); g.fill(); for (const x of [58, 74, 90]) g.fillRect(x, 56, 10, 30); g.fillRect(52, 88, 56, 6);
      g.fillStyle = '#ffffff'; g.font = '700 64px Georgia, "Times New Roman", serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText((s.name || 'Bank').toUpperCase(), 150, 68, 850);
      tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; this._tex.set(key, tex);
    }
    const fw = Math.min(Math.max(4, s.W - 1.2), 8.5), fy = lift + h + 0.55;
    const box = (sx, sy, sz, x, y, z, m) => { const o = new THREE.Mesh(this._stepGeo, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); holder.add(o); return o; };
    this._bankMats ||= { frame: new THREE.MeshStandardNodeMaterial({ color: 0x1c1f24, roughness: 0.4, metalness: 0.6 }), steel: new THREE.MeshStandardNodeMaterial({ color: 0x8a9096, roughness: 0.3, metalness: 0.8 }) };
    const M = this._bankMats;
    box(fw + 0.16, 0.9, 0.16, 0, fy, 0.08, M.frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(fw, 0.76), new THREE.MeshBasicNodeMaterial({ map: tex || null, color: tex ? 0xffffff : brand }));
    face.position.set(0, fy, 0.165); holder.add(face);
    // the blade sign, out over the pavement at the fascia's end
    const bx = fw / 2 + 0.2; box(0.06, 0.06, 0.9, bx, fy + 0.3, 0.45, M.frame);
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.62), new THREE.MeshBasicNodeMaterial({ map: tex || null, color: tex ? 0xffffff : brand, side: THREE.DoubleSide }));
    if (tex) { blade.material.map = tex.clone(); blade.material.map.repeat.set(0.14, 1); blade.material.map.needsUpdate = true; }
    blade.rotation.y = Math.PI / 2; blade.position.set(bx, fy - 0.12, 0.62); holder.add(blade);
    // (v0.95) the grand front: a stone cornice with dentils over the fascia, brass lanterns hung from its ends, a stone
    // threshold, a warm light washing down from under the fascia
    const BM = this._bankMats; BM.stone ||= new THREE.MeshStandardNodeMaterial({ color: 0xe4dccb, roughness: 0.72 });
    BM.brass ||= new THREE.MeshStandardNodeMaterial({ color: 0xb8913a, roughness: 0.28, metalness: 0.9 });
    BM.lamp ||= new THREE.MeshBasicNodeMaterial({ color: 0xffe2a8 }); BM.led ||= new THREE.MeshBasicNodeMaterial({ color: 0xfff6e2 });
    const px = w / 2 + 0.42;
    // brass lanterns hung from either end of the fascia on short chains, lit
    for (const sx of [-1, 1]) {
      const lx = sx * (fw / 2 - 0.25), ly = fy - 0.78;
      box(0.03, 0.3, 0.03, lx, ly + 0.28, 0.42, BM.brass); box(0.05, 0.03, 0.3, lx, fy - 0.42, 0.3, BM.brass);
      box(0.26, 0.05, 0.26, lx, ly + 0.15, 0.42, BM.brass); box(0.2, 0.26, 0.2, lx, ly - 0.02, 0.42, BM.lamp); box(0.24, 0.04, 0.24, lx, ly - 0.17, 0.42, BM.brass);
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.025, 0.28, 0.025, lx + dx * 0.105, ly - 0.02, 0.42 + dz * 0.105, BM.brass);
    }
    box(fw + 0.6, 0.14, 0.34, 0, fy + 0.52, 0.17, BM.stone); box(fw + 0.4, 0.06, 0.26, 0, fy + 0.62, 0.13, BM.stone);
    for (let x = -fw / 2 - 0.2; x <= fw / 2 + 0.2; x += 0.3) box(0.12, 0.08, 0.08, x, fy + 0.41, 0.3, BM.stone);    // (dentils)
    if (lift < 0.06) box(w + 1.5, 0.05, 0.7, 0, 0.025, 0.35, BM.stone);                                              // the threshold (or the step, raised)
    box(fw - 0.3, 0.025, 0.05, 0, fy - 0.47, 0.2, BM.led);                                                          // the light under the fascia
    // the window band: the bank's colour and what it does, on the glass across the window beside the doors
    const bandTex = bankBandTex(brand), bx0 = -fw / 2 + 0.2, bx1 = -px - 0.4;
    if (bandTex && bx1 - bx0 > 0.8) { const band = new THREE.Mesh(new THREE.PlaneGeometry(bx1 - bx0, 0.3), new THREE.MeshBasicNodeMaterial({ map: bandTex })); band.position.set((bx0 + bx1) / 2, lift + 1.1, 0.03); holder.add(band); }
    // the cash machine in the wall beside the doors: a steel fascia, the bank's colour over it with a lit sign, the
    // screen (lit, the bank's welcome), the keypad, the card slot and the cash slot, a canopy light over it
    const ax = Math.min(Math.max(w / 2 + 1.25, px + 0.85), s.W / 2 - 0.6);
    box(0.84, 1.35, 0.12, ax, lift + 1.08, 0.06, M.steel);
    box(0.84, 0.2, 0.15, ax, lift + 1.66, 0.075, new THREE.MeshStandardNodeMaterial({ color: brand, roughness: 0.5 }));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.16), new THREE.MeshBasicNodeMaterial({ map: atmSignTex() || null, color: atmSignTex() ? 0xffffff : 0x2fb86a })); sign.position.set(ax, lift + 1.66, 0.152); holder.add(sign);
    box(0.84, 0.03, 0.3, ax, lift + 1.78, 0.15, M.frame); box(0.7, 0.012, 0.04, ax, lift + 1.763, 0.27, BM.led);
    const st = atmScreenTex(brand, s.name), scr = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.3), new THREE.MeshBasicNodeMaterial({ map: st || null, color: st ? 0xffffff : 0x3a7ac8 }));
    box(0.48, 0.38, 0.03, ax, lift + 1.3, 0.125, M.frame); scr.position.set(ax, lift + 1.3, 0.142); holder.add(scr);
    box(0.4, 0.05, 0.16, ax, lift + 1.04, 0.15, M.frame);                                                      // the shelf
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) box(0.045, 0.03, 0.012, ax - 0.06 + k * 0.06, lift + 1.065, 0.17 + r * 0.035, M.steel);   // the keypad
    box(0.14, 0.03, 0.02, ax + 0.26, lift + 1.2, 0.13, M.frame); box(0.1, 0.008, 0.005, ax + 0.26, lift + 1.2, 0.141, BM.lamp);   // the card slot, lit
    box(0.3, 0.04, 0.02, ax, lift + 0.86, 0.13, M.frame);                                                       // the cash slot
  }
  // ---------------------------------------------------------------- going in and coming out
  use() {
    const p = this.prompt; if (!p || this.fade.dir) return false;
    if (p.act === 'none') return false;
    if (p.act === 'window') { jumpOut(this.G, this, p.win); return true; }
    if (p.act === 'windowIn') { jumpIn(this.G, this, p.win); return true; }
    if (p.act === 'casino') { this.G.casino.play(p.st); return true; }
    if (p.act === 'casinoLeave') { this.G.casino.leaveHall(); return true; }
    if (p.act === 'rob') { this.rob.start(this.at(this.G.brothers.me)); return true; }
    if (p.act === 'shop') { this.shopping.open(this.at(this.G.brothers.me)); return true; }
    if (this.G.royale?.act?.(p) || this.G.episodes?.act?.(p) || this.G.calls?.act?.(p) || this.G.estate?.act?.(p) || this.G.buyableHomes?.act?.(p) || this.G.breakIns?.act?.(p) || this.G.grow?.act?.(p) || this.G.trevor?.act?.(p) || this.G.outfits?.act?.(p) || this.G.shipment?.act?.(p) || this.bankJobs.act(p) || this.home.act(p) || this.G.atms?.act?.(p) || this.G.cashVans?.act?.(p) || this.G.prison?.act?.(p)) return true;
    if (p.act === 'tech') { this.G.techShop?.open(); return true; }
    if (p.act === 'radio') this.G.radio?.toggle(); else if (p.act === 'sit') this.homeTV.sit(this.ensure(p.site)); else if (p.act === 'enter') this.enter(p.site); else if (p.act === 'order') this.food.open(p.site, p.till); else if (p.act === 'game') this.games.start(p.game.type, p.site); else this.leave(p.site);
    return true;
  }
  // trees and shrubs whose leaves reach into the building (the shell hides them from outside; inside it doesn't)
  hideVeg(s) {
    this.showVeg();
    const T = this.G.tiles, m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0), hidden = [];
    const cx = s.o[0] + s.ax[0] * s.W / 2 + s.ay[0] * s.D / 2, cz = s.o[1] + s.ax[1] * s.W / 2 + s.ay[1] * s.D / 2, R0 = Math.hypot(s.W, s.D) / 2 + 12;
    const inRect = (x, z, r) => { const [lx, ly] = this.toLocal(s, x, z); return lx > -r && lx < s.W + r && ly > -r && ly < s.D + r; };
    for (const t of T.tiles.values()) {
      if (Math.abs(t.data.ox + 128 - cx) > 128 + R0 || Math.abs(t.data.oz + 128 - cz) > 128 + R0) continue;
      if (t.treeMesh && t.trees) t.trees.forEach(([x, z, H], i) => { if (!inRect(x, z, H * 0.42)) return; for (const im of [t.treeMesh.crowns, t.treeMesh.trunks]) { im.getMatrixAt(i, m); hidden.push([im, i, m.clone(), t]); im.setMatrixAt(i, zero); im.instanceMatrix.needsUpdate = true; } });
      if (t.bushMesh && t.bushPos) for (let q = 0; q < t.bushPos.length; q += 4) { if (!inRect(t.bushPos[q], t.bushPos[q + 1], t.bushPos[q + 2])) continue; const i = t.bushPos[q + 3]; t.bushMesh.getMatrixAt(i, m); hidden.push([t.bushMesh, i, m.clone(), t]); t.bushMesh.setMatrixAt(i, zero); t.bushMesh.instanceMatrix.needsUpdate = true; }
    }
    this.hidden = hidden;
  }
  showVeg() { for (const [im, i, m, t] of this.hidden || []) { if (t && t.treeMesh?.crowns !== im && t.treeMesh?.trunks !== im && t.bushMesh !== im) continue; im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } this.hidden = []; }   // (v1.4.8: not into a tile gone since: its meshes are another tile's now, tiles.js takeInstances)
  // via: 'front', or 'back' (v1.7.8: a house's back door, breakIns.js); kicked: straight in through a door you've just
  // kicked in (no door shut behind you)
  enter(s, via = 'front', kicked = false) {
    const G = this.G, B = G.brothers, me = B.me, back = via === 'back' && s.backX != null;
    if (!kicked) G.audio?.play?.('Car_Door_Close', back ? s.bx : s.dx, me.y, back ? s.bz : s.dz, 0.25);
    this.fadeOut(() => {
      me.inside = s.id;
      const b = this.ensure(s), P = s.plan;
      this.hideVeg(s);
      const [x, z] = back && P.back ? this.toWorld(s, P.back.x, P.back.y - 0.35) : this.toWorld(s, P.exit.x, P.exit.y + 0.35);
      me.x = x; me.z = z; me.y = b.floor0; me.heading = Math.atan2(back ? -s.ay[1] : s.ay[1], back ? -s.ay[0] : s.ay[0]);
      B.vel.x = B.vel.z = 0; B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.2; B.cam.dist = 2.2;
      G.hud?.toast?.(kicked ? `${s.title} · you’re in` : s.title);
    });
  }
  leave(s, via = 'front') {
    const G = this.G, B = G.brothers, me = B.me, back = via === 'back' && s.bx != null;
    // (v1.7.8) out through a locked door of a house you broke into: you open it (it's left open)
    if (breakable(s) && G.breakIns && !G.breakIns.door(s, back)) { const D = G.breakIns.st.doors[s.id] ||= {}; D[back ? 'b' : 'f'] = { t: G.breakIns.now(), off: false, open: true }; const n = this.near.get(s.id), L = back ? n?.backLeaf : n?.leaf; if (L) { L.want = 1.1; L.moving = true; } }
    this.fadeOut(() => {
      me.inside = null; this.showVeg();
      const x = back ? s.bx : s.dx, z = back ? s.bz : s.dz;
      me.x = x; me.z = z; me.y = G.tiles.ground(x, z, me.y + 1) ?? me.y; me.heading = Math.atan2(back ? s.ay[1] : -s.ay[1], back ? s.ay[0] : -s.ay[0]);
      B.vel.x = B.vel.z = 0; B.cam.yaw = me.heading + Math.PI; B.cam.pitch = 0.28;
      G.audio?.play?.('Car_Door_Close', x, me.y, z, 0.25);
    });
  }
  fadeOut(then) { this.fade = { t: this.fade.t, dir: 1, then }; }
  fadeStep(dt) {
    const f = this.fade; if (!f.dir) return;
    f.t = Math.max(0, Math.min(1, f.t + f.dir * dt / (f.dir > 0 ? 0.28 : 0.4)));
    if (f.dir > 0 && f.t >= 1) { const t = f.then; f.then = null; t?.(); f.dir = -1; }
    else if (f.dir < 0 && f.t <= 0) f.dir = 0;
    this.fadeEl.style.opacity = f.t.toFixed(3);
  }

  // ---------------------------------------------------------------- the indoor camera: in the room, under the ceiling
  camera(b, c, dt, tx, ty, tz) {
    const G = this.G, s = b.site, P = b.plan;
    const big = !HOME.has(s.kind) && !['trap', 'nice', 'food', 'shop', 'pub'].includes(s.kind);
    const want = big ? [4.2, 6.5, 9][c.foot] ?? 4.2 : [2.3, 3.0, 3.6][c.foot] ?? 2.3;
    c.dist += (want - c.dist) * Math.min(1, dt * 3);
    c.pitch = Math.max(-0.15, Math.min(big ? 0.9 : 0.5, c.pitch));
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const [lx, ly] = this.toLocal(s, tx, tz);
    const hRel = ty - b.floor0;
    // between the floor and well clear of the ceiling (and of a pub's beams) of the floor you're on: right up
    // under it the near plane cut through it and you saw the roof, or a beam filled the screen
    const li = P.levelAt(hRel - 1.3), lv = P.levels[li];
    const top = b.floor0 + lv.h + (lv.camTop ?? lv.ceil - 0.35), flo = b.floor0 + lv.h + 0.4;
    const place = (yaw) => {
      const ex = Math.cos(yaw) * cp, ez = Math.sin(yaw) * cp;
      const [cx, cy] = this.toLocal(s, tx + ex * c.dist, tz + ez * c.dist);
      const yWant = Math.max(flo, Math.min(top, ty + sp * c.dist));
      // walls, and anything tall between you and the camera (furniture, the bar, racking, a hanging lamp)
      const f = Math.min(P.ray(lx, ly, cx, cy, hRel, yWant - b.floor0, li, sp * c.dist), P.rayItems(li, lx, ly, cx, cy, hRel, yWant - b.floor0));
      const d = Math.max(0.3, c.dist * f - (f < 1 ? 0.3 : 0));
      let x = tx + ex * d, z = tz + ez * d, y = Math.max(flo, Math.min(top, ty + sp * d));
      // and inside the shell, far enough from its walls that the near plane doesn't reach through them
      const [qx, qy] = this.toLocal(s, x, z), m = 0.3;
      let [kx, ky] = P.camClear(li, qx, qy, 0.25, y - b.floor0);
      kx = Math.max(m, Math.min(P.W - m, kx)); ky = Math.max(m, Math.min(P.D - m, ky));
      if (kx !== qx || ky !== qy) [x, z] = this.toWorld(s, kx, ky);
      // a lamp hanging right over you: duck under it
      let hit = P.camInside(li, kx, ky, y - b.floor0);
      if (hit && hit.b0 - lv.h > 0.9) { y = Math.max(flo, Math.min(y, b.floor0 + hit.b0 - 0.12)); hit = P.camInside(li, kx, ky, y - b.floor0); }
      return { x, y, z, ok: !hit };
    };
    // backed up against something tall: swing round to the nearest clear side (and keep turning that way)
    let q = place(c.yaw);
    if (!q.ok) for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { const r = place(c.yaw + o); if (r.ok) { q = r; c.yaw += o * Math.min(1, dt * 2.5); break; } }
    let { x, y, z } = q;
    c.x = x; c.y = y; c.z = z;
    G.camera.position.set(x, y, z);
    G.camera.lookAt(tx, Math.min(ty, top - 0.05), tz);
  }
}
