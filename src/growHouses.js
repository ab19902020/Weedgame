// (v1.6.6) The cannabis grows (growSites.js picks the thirty houses; interiorPlan.js growRoom fills the bedrooms).
//   Finding them: fly the drone over the houses with its thermal camera on (thermal.js). A grow's lights make the top of
//     the house glow; hold the crosshair on one for a moment and it's tagged: on the maps from then on.
//   Inside: every bedroom on the top floor is plants under LED panels. (v1.7.8) Getting in: kick the front or back door
//     in; whoever's minding the crop comes for you, and fights (breakIns.js).
//   Cut each plant down (a second and a half), bag up what you've cut (two plants to a sealed bag), carry the bags
//     away (on Cal's back) and sell them to a buyer: Tank outside the trap house in Woodley, Remy outside Windy's in
//     Reading, Jonno outside the kebab shop in Bracknell. A house stripped bare goes cold, and grows back in three days.
// The state (which houses are tagged, which plants are cut, the bags carried) is on Cal (me.grow), so it's saved.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { People } from './characters.js';
import { BAG_PRICE, PLANTS_PER_BAG, CARRY_MAX, REGROW_DAYS } from './growSites.js';
import { doorOf } from './interiorPlan.js';

const DAY = 86400, CUT_T = 1.5, BAG_T = 0.9;
const PACK = { W: 0.3, H: 0.4, D: 0.15 }, Y_UP = new THREE.Vector3(0, 1, 0);
const pick = a => a[Math.floor(Math.random() * a.length)];
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LINES = {
  see: ['Oi! Who the hell are you?', 'Woah, woah. You can\'t be up here.', 'Who let you in? This ain\'t a drop-in centre.', 'Turn round and walk out, mate.'],
  warn: ['These belong to some serious people, you know.', 'Touch them plants and you\'re a dead man.', 'I just water them, alright? It\'s not my gaff.', 'Put that down! That\'s six weeks off!'],
  armed: ['Alright, alright! Take it! I just water them!', 'Don\'t shoot! I\'m only the gardener!', 'Please, man. Take what you want.'],
  buyer: ['What you got for me?', 'Quick, before anyone clocks us.', 'Let\'s have a look then.'],
  sold: ['Pleasure doing business.', 'Nice. Same again whenever you\'re ready.', 'Proper stuff, that. Bring me more.', 'Sweet. Now jog on before the feds roll past.'],
  none: ['Come back when you\'ve got something to sell.', 'You\'re empty-handed, bruv.', 'No bags, no money.'],
};
// the buyers: who, outside which building (an interiors.json site), and what they pay for a bag
const BUYERS = [
  { name: 'Tank', site: 1, side: 2.6, pay: 1.0, where: 'outside the trap house, Woodley' },
  { name: 'Remy', site: 72, side: 2.8, pay: 1.05, where: 'outside Windy\'s, Reading' },
  { name: 'Jonno', site: 79, side: -2.8, pay: 0.95, where: 'outside the kebab shop, Bracknell' },
];

export class GrowHouses {
  constructor(G) {
    this.G = G; this.src = {}; this.job = null; this.actors = []; this.buyers = null; this.aim = null; this.aimT = 0;
    const L = new GLTFLoader();
    for (const k of ['plant', 'bag']) L.load(`props/weed/${k}.glb`, g => {
      let mesh = null; g.scene.updateMatrixWorld(true);
      g.scene.traverse(n => { if (n.isMesh && !mesh) mesh = n; });
      if (!mesh) return;
      const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      if (mesh.material) { mesh.material.side = THREE.DoubleSide; if (k === 'plant') { mesh.material.alphaTest = Math.max(mesh.material.alphaTest || 0, 0.4); } }
      this.src[k] = { geo, mat: mesh.material, scene: g.scene };
    }, undefined, e => console.warn('weed model', k, e));
    this.potGeo = new THREE.CylinderGeometry(0.155, 0.12, 0.3, 10).translate(0, 0.15, 0);
    this.potMat = new THREE.MeshStandardMaterial({ color: 0xb8693d, roughness: 0.85 });
    this.stubGeo = new THREE.CylinderGeometry(0.012, 0.02, 0.16, 5).translate(0, 0.38, 0);
    this.stubMat = new THREE.MeshStandardMaterial({ color: 0x6b7a3a, roughness: 0.9 });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3();
  }
  // ---------------------------------------------------------------- the state (saved with Cal)
  get st() {
    const me = this.G.brothers.me, g = me.grow ||= {};
    g.tagged ||= []; g.cut ||= {}; g.done ||= {}; g.loose ||= 0; g.bags ||= 0;
    return g;
  }
  get sites() { const I = this.G.interiors; if (!I?.ready) return []; return this._sites?.n === I.sites.length ? this._sites.list : (this._sites = { n: I.sites.length, list: I.sites.filter(s => s.grow) }).list; }
  now() { return this.G.world?.s?.t ?? 0; }
  // a house stripped bare is cold until its plants grow back (REGROW_DAYS later: then it's all to cut again)
  growing(s) {
    const st = this.st, t = st.done[s.id];
    if (t == null) return true;
    if (this.now() - t > REGROW_DAYS * DAY) { delete st.done[s.id]; delete st.cut[s.id]; return true; }
    return false;
  }
  cutOf(s) { return this.st.cut[s.id] ||= []; }
  // where the top floor of a grow house is in the world (no need to build it): its middle, the floor's height and the
  // roof's, for thermal.js
  heatBox(s) {
    const lv = s.kind === 'bungalow' ? 1 : (s.lvT || s.lv || 2), fh = s.floorH || 2.6;
    const y0 = (s.base ?? 0) + 0.12 + (lv - 1) * fh, y1 = (s.base ?? 0) + 0.12 + lv * fh + Math.min(2.6, Math.min(s.W, s.D) * 0.42);
    const cx = s.o[0] + s.ax[0] * s.W / 2 + s.ay[0] * s.D / 2, cz = s.o[1] + s.ax[1] * s.W / 2 + s.ay[1] * s.D / 2;
    return { cx, cz, y0, y1, W: s.W, D: s.D, yaw: Math.atan2(-s.ax[1], s.ax[0]) };
  }
  // the hot houses near a point (thermal.js draws them)
  hotNear(x, z, R) {
    const out = [];
    for (const s of this.sites) { if (Math.abs(s.dx - x) > R || Math.abs(s.dz - z) > R || !this.growing(s)) continue; out.push(s); }
    return out;
  }

  // ---------------------------------------------------------------- the house you're in: its plants
  plants(b) {
    if (b.growPlants) return b.growPlants;
    const P = b.plan, out = [];
    P.items.forEach(it => { if (it.type === 'weedpot') out.push({ it, k: out.length, lv: it.lv, h: P.levels[it.lv].h }); });
    return (b.growPlants = out);
  }
  // the meshes: every plant still standing (the supplied model, instanced), a pot and a stalk where one's been cut
  dress(b) {
    if (!b.site.grow) return;
    const src = this.src.plant, ps = this.plants(b), cut = new Set(this.growing(b.site) ? this.cutOf(b.site) : ps.map(p => p.k));
    if (!b.growMesh) {
      if (!src) return;
      const n = Math.max(1, ps.length);
      const plant = new THREE.InstancedMesh(src.geo.clone(), src.mat, n), pot = new THREE.InstancedMesh(this.potGeo.clone(), this.potMat, n), stub = new THREE.InstancedMesh(this.stubGeo.clone(), this.stubMat, n);
      for (const m of [plant, pot, stub]) { m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; b.group.add(m); }
      b.growMesh = { plant, pot, stub, key: '' };
    }
    const key = [...cut].join(',') + '|' + (this.job?.b === b && this.job.kind === 'cut' ? this.job.p.k + ':' + this.job.t.toFixed(2) : '');
    if (b.growMesh.key === key) return;
    b.growMesh.key = key;
    const M = b.growMesh; let np = 0, nc = 0;
    for (const p of ps) {
      const it = p.it, sc = it.size || 0.9;
      if (cut.has(p.k)) {
        this.put(M.pot, nc, it.x, p.h, it.y, it.turn, 1, 1, 1); this.put(M.stub, nc, it.x, p.h, it.y, it.turn, 1, 1, 1); nc++;
      } else {
        // being cut: it shakes, then leans over
        let lean = 0, sy = sc;
        if (this.job?.b === b && this.job.kind === 'cut' && this.job.p === p) { const f = this.job.t / CUT_T; lean = Math.sin(f * 40) * 0.05 * (1 - f) + f * f * 0.5; sy = sc * (1 - 0.15 * f); }
        this.put(M.plant, np++, it.x, p.h, it.y, it.turn, sc, sy, sc, lean);
      }
    }
    M.plant.count = np; M.pot.count = nc; M.stub.count = nc;
    for (const m of [M.plant, M.pot, M.stub]) m.instanceMatrix.needsUpdate = true;
  }
  put(mesh, i, x, y, z, yaw, sx, sy, sz, lean = 0) {
    (this._e ||= new THREE.Euler()).set(lean, yaw || 0, 0, 'YXZ'); this.q.setFromEuler(this._e);
    this.p.set(x, y, z); this.s.set(sx, sy, sz); this.m.compose(this.p, this.q, this.s); mesh.setMatrixAt(i, this.m);
  }
  // the plant standing nearest Cal on the floor he's on (within reach), or null
  nearPlant(b, me) {
    if (!this.growing(b.site)) return null;
    const [lx, ly] = this.G.interiors.toLocal(b.site, me.x, me.z), hy = me.y - b.floor0, cut = this.cutOf(b.site);
    let best = null, bd = 0.95;
    for (const p of this.plants(b)) {
      if (Math.abs(hy - p.h) > 0.9 || cut.includes(p.k)) continue;
      const d = Math.hypot(lx - p.it.x, ly - p.it.y); if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  // ---------------------------------------------------------------- the one tending them
  people(b) {
    if (b.growPeople) return b.growPeople;
    const s = b.site, P = b.plan, I = this.G.interiors, R = mulberry((s.seed || s.id) ^ 0x51ed);
    const out = [];
    if (this.growing(s)) {
      // in the biggest grow room, in the path in from its door: a spot by the door and one at the far end
      let room = null, lvl = null;
      for (const lv of P.levels) for (const r of lv.rooms) if (r.grow && (!room || (r.plants || 0) > (room.plants || 0))) { room = r; lvl = lv; }
      if (room) {
        const d = doorOf(P, lvl, room) || [(room.x0 + room.x1) / 2, room.y0], cx = (room.x0 + room.x1) / 2, cy = (room.y0 + room.y1) / 2;
        const alongY = Math.abs(d[1] - room.y0) < 0.05 || Math.abs(d[1] - room.y1) < 0.05;
        const dir = alongY ? [0, Math.sign(cy - d[1]) || 1] : [Math.sign(cx - d[0]) || 1, 0];
        const span = alongY ? room.y1 - room.y0 : room.x1 - room.x0;
        const a0 = [d[0] + dir[0] * 0.9, d[1] + dir[1] * 0.9], a1 = [d[0] + dir[0] * Math.max(1.0, span - 0.55), d[1] + dir[1] * Math.max(1.0, span - 0.55)];
        const [x, z] = I.toWorld(s, a1[0], a1[1]);
        out.push({ id: `grower-${s.id}`, x, y: b.floor0 + lvl.h, z, heading: 0, base: 0, look: { ...People.randomLook(R), umbrella: 0, bag: false, cap: R() < 0.5 },
          visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: 0, pose: 'idle', grower: true, lv: lvl.i, a0, a1, leg: 1, wait: 2 + R() * 4, said: 0 });
      }
    }
    return (b.growPeople = out);
  }
  tend(b, dt) {
    const G = this.G, I = G.interiors, me = G.brothers.me, s = b.site;
    for (const a of this.people(b)) {
      if (a.gone || a.dead || a.indoor) continue;   // (shot or frightened: indoorHurt.js has them)
      const [lx, ly] = I.toLocal(s, a.x, a.z), [mx, my] = I.toLocal(s, me.x, me.z);
      const sameFloor = Math.abs(me.y - a.y) < 1.2, dMe = Math.hypot(mx - lx, my - ly);
      const w = G.combat?.weapon?.(G.brothers.active), armed = !!w && !w.melee;
      if (sameFloor && dMe < 6.5) {
        // he's seen you: faces you; cowers from a gun, otherwise tells you where to go
        a.heading = Math.atan2(me.z - a.z, me.x - a.x); a.speedNow = 0;
        if (!a.seen) { a.seen = true; this.say(a, armed ? 'armed' : 'see'); a.said = G.time; }
        if (armed) { if (a.pose !== 'shelter') { a.pose = 'shelter'; if (!a.cowered) { a.cowered = true; this.say(a, 'armed'); G.barks?.say?.(a, 'shot', { force: false }); } } }
        else { a.pose = dMe < 3 ? 'point' : 'idle'; if (G.time - a.said > 9) { a.said = G.time; this.say(a, 'warn'); } }
        continue;
      }
      a.seen = false; a.pose = 'idle';
      // tending: up and down the path between the plants, a pause at each end
      if ((a.wait -= dt) > 0) { a.speedNow = 0; continue; }
      const to = a.leg ? a.a1 : a.a0, dx = to[0] - lx, dy = to[1] - ly, d = Math.hypot(dx, dy);
      if (d < 0.08) { a.leg = 1 - a.leg; a.wait = 3 + Math.random() * 5; a.speedNow = 0; continue; }
      const k = Math.min(d, 0.85 * dt), [x, z] = I.toWorld(s, lx + dx / d * k, ly + dy / d * k);
      a.heading = Math.atan2(z - a.z, x - a.x); a.x = x; a.z = z; a.speedNow = 0.85;
    }
  }
  say(a, kind) { this.G.hud?.toast?.(`${a.grower ? 'Grower' : a.name}: “${pick(LINES[kind])}”`, 3.2); }

  // ---------------------------------------------------------------- prompts and actions
  // inside a grow house (interiors.js asks)
  prompt(b, me) {
    const st = this.st, J = this.job;
    if (J?.b === b) return { text: J.kind === 'cut' ? `Cutting… ${Math.round(J.t / CUT_T * 100)}%` : `Bagging up… ${J.done}/${J.n}`, act: 'none', site: b.site, busy: true };
    const p = this.nearPlant(b, me);
    if (p) return st.loose + st.bags * PLANTS_PER_BAG >= CARRY_MAX * PLANTS_PER_BAG ? { text: 'You can’t carry any more', act: 'none', site: b.site } : { text: 'Cut down plant', act: 'growCut', site: b.site, plant: p };
    if (st.loose > 0) return { text: `Bag up (${st.loose} cut)`, act: 'growBag', site: b.site };
    return null;
  }
  // outside: the buyers (interiors.js asks before the doors)
  promptFor(me) {
    for (const B of this.buyers || []) {
      if (Math.hypot(B.a.x - me.x, B.a.z - me.z) > 2.2 || Math.abs((B.a.y ?? me.y) - me.y) > 2) continue;
      // (v1.7.8) and whatever you've lifted from houses (breakIns.js): watches, jewellery, laptops
      const n = this.st.bags, BI = this.G.breakIns, g = BI?.st.goods.length || 0, gv = BI?.goodsValue(B.pay) || 0;
      if (!n && !g) return { text: `${B.name} buys weed and anything you’ve lifted · £${Math.round(BAG_PRICE * B.pay)} a bag`, act: 'growNone', buyer: B };
      const what = [n ? `${n} bag${n > 1 ? 's' : ''}` : '', g ? `${g} item${g > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
      return { text: `Sell ${what} to ${B.name} · £${(n * Math.round(BAG_PRICE * B.pay) + gv).toLocaleString('en-GB')}`, act: 'growSell', buyer: B };
    }
    return null;
  }
  act(p) {
    const G = this.G, me = G.brothers.me, st = this.st;
    if (p.act === 'growCut') { const b = G.interiors.at(me); if (b) this.job = { kind: 'cut', b, p: p.plant, t: 0 }; return true; }
    if (p.act === 'growBag') { const b = G.interiors.at(me), n = Math.ceil(st.loose / PLANTS_PER_BAG); if (b) this.job = { kind: 'bag', b, t: 0, n, done: 0 }; return true; }
    if (p.act === 'growNone') { this.buyerSay(p.buyer, 'none'); return true; }
    if (p.act === 'growSell') {
      const B = p.buyer, n = st.bags, each = Math.round(BAG_PRICE * B.pay), goods = G.breakIns?.sellGoods(B.pay) || { v: 0, n: 0 }, take = n * each + goods.v;
      st.bags = 0; me.cash = Math.round(((me.cash ?? 1500) + take) * 100) / 100;
      B.a.heading = Math.atan2(me.z - B.a.z, me.x - B.a.x); B.a.phoneT = 0;
      const what = [n ? `${n} bag${n > 1 ? 's' : ''}` : '', goods.n ? `${goods.n} item${goods.n > 1 ? 's' : ''}` : ''].filter(Boolean).join(' and ');
      G.hud?.banner?.(`+£${take.toLocaleString('en-GB')} from ${B.name} for ${what} · ${me.short || 'Cal'} has £${Math.round(me.cash).toLocaleString('en-GB')} on him (bank it)`, 'clear', 5);
      this.buyerSay(B, 'sold');
      G.save?.now?.();
      return true;
    }
    return false;
  }
  buyerSay(B, kind) { this.G.hud?.toast?.(`${B.name}: “${pick(LINES[kind])}”`, 3); }

  // ---------------------------------------------------------------- the buyers, outside
  makeBuyers() {
    const G = this.G, I = G.interiors; if (!I?.ready || this.buyers) return;
    this.buyers = [];
    for (const def of BUYERS) {
      const s = I.byId.get(def.site); if (!s) continue;
      // on the pavement beside the door, a step out from the wall, facing the street
      const [x, z] = I.toWorld(s, s.plan.site.doorX + def.side, -(s.door?.wall || 0) - 1.1);
      const R = mulberry(def.site * 7919), look = { ...People.randomLook(R), umbrella: 0, hood: R() < 0.6, cap: true, bag: false };
      const a = { id: 'buyer-' + def.name, x, y: G.tiles.ground(x, z) ?? s.base, z, heading: Math.atan2(-s.ay[1], -s.ay[0]), look, visible: true, speed: 0, speedNow: 0, t: R() * 9, phase: 0, pose: 'idle', name: def.name, buyer: true };
      this.buyers.push({ ...def, a, s });
      this.actors.push(a);
    }
  }
  blips() {
    const out = [];
    for (const s of this.sites) {
      if (!this.st.tagged.includes(s.id)) continue;
      const hot = this.growing(s), left = this._leftOf(s);
      out.push({ id: 'grow' + s.id, cat: 'grow', icon: hot ? 'grow' : 'growcut', x: s.dx, z: s.dz, name: hot ? 'Grow house' : 'Grow house (stripped)', sub: [s.street, s.district, hot ? `${left} plant${left === 1 ? '' : 's'} left` : 'grows back in a few days'].filter(Boolean).join(' · ') });
    }
    for (const B of this.buyers || []) out.push({ id: 'buyer' + B.name, cat: 'grow', icon: 'buyer', x: B.a.x, z: B.a.z, name: `${B.name} · buyer`, sub: `Buys bags of weed and stolen goods · £${Math.round(BAG_PRICE * B.pay)} a bag · ${B.where}` });
    return out;
  }
  _leftOf(s) { const n = s.plan.items.reduce((k, it) => k + (it.type === 'weedpot'), 0); return Math.max(0, n - this.cutOf(s).length); }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, I = G.interiors; if (!I?.ready) return;
    this.makeBuyers();
    const me = G.brothers.me, st = this.st, b = I.at(me);
    // the job in hand: cutting a plant, bagging up
    const J = this.job;
    if (J) {
      if (J.b !== b || G.brothers.vehicleOf?.(me)) this.job = null;
      else if (J.kind === 'cut') {
        J.t += dt;
        if (J.t >= CUT_T) {
          this.job = null; const cut = this.cutOf(b.site);
          if (!cut.includes(J.p.k)) { cut.push(J.p.k); st.loose++; }
          if (cut.length >= this.plants(b).length) { st.done[b.site.id] = this.now(); G.hud?.toast?.(`That’s the lot. Bag it up and get it sold.`, 3.5); }
        }
      } else if (J.kind === 'bag') {
        J.t += dt;
        while (J.t >= BAG_T && J.done < J.n) { J.t -= BAG_T; J.done++; const k = Math.min(PLANTS_PER_BAG, st.loose); st.loose -= k; st.bags++; }
        if (J.done >= J.n || st.loose <= 0) { this.job = null; G.hud?.toast?.(`${st.bags} bag${st.bags === 1 ? '' : 's'} of weed · worth about £${(st.bags * BAG_PRICE).toLocaleString('en-GB')} to a buyer`, 4); G.save?.now?.(); }
      }
    }
    if (b?.site.grow) this.dress(b);   // (v1.7.8: whoever's in there is breakIns.js's now: they fight)
    // the buyers: now and then on the phone
    for (const B of this.buyers || []) { const a = B.a; if ((a.phoneT || 0) > 0) a.phoneT -= dt; else if (Math.random() < dt / 25) a.phoneT = 4 + Math.random() * 5; }
    this.tagging(dt);
    this.carry();
  }
  // the drone's thermal camera on a hot house: held under the crosshair a moment, it's tagged
  tagging(dt) {
    const G = this.G, D = G.drone, on = D?.active && D.cam && D.cam !== 'normal';
    if (!on) { this.aim = null; this.aimT = 0; return; }
    const cam = G.camera, d = cam.getWorldDirection(this._d ||= new THREE.Vector3()), o = cam.position;
    let best = null, bc = -1;
    for (const s of this.hotNear(o.x, o.z, 420)) {
      const H = this.heatBox(s), vx = H.cx - o.x, vy = H.y1 - 0.8 - o.y, vz = H.cz - o.z, l = Math.hypot(vx, vy, vz);
      if (l < 2) continue;
      const c = (vx * d.x + vy * d.y + vz * d.z) / l, tol = Math.cos(Math.atan2(Math.max(H.W, H.D) * 0.55, l));
      if (c > tol && c > bc) { bc = c; best = s; }
    }
    if (best !== this.aim) { this.aim = best; this.aimT = 0; }
    if (!best) return;
    const st = this.st;
    if (st.tagged.includes(best.id)) return;
    this.aimT += dt;
    if (this.aimT > 1.2) {
      st.tagged.push(best.id);
      G.hud?.toast?.(`Heat signature: a cannabis grow · ${[best.street, best.district].filter(Boolean).join(', ')} · marked on the map`, 4.5);
      G.save?.now?.();
    }
  }
  // the temperature the crosshair reads on a grow house's roof (thermal.js spot)
  roofTemp() { return this.aim ? 31 + (this.aimT > 0 ? Math.min(8, this.aimT * 6) : 0) : null; }

  // the bags on Cal's back, while he's carrying any and on foot
  carry() {
    const G = this.G, me = G.brothers.me, n = this.st.bags + this.st.loose + (G.breakIns?.st.goods.length || 0);
    this.packWant = n > 0 && !G.brothers.vehicleOf?.(me) && !G.drone?.active && me.visible !== false && !me.hidden;
    // (shown only once rig() has put it on him this frame: in first person, or with his figure not drawn, it isn't)
    if (this.pack && (!this.packWant || (G.frame || 0) - (this.packF ?? -9) > 1)) { this.pack.visible = false; for (const s of this.pack.userData.straps) s.visible = false; }
  }
  // (v1.6.6) the rucksack he's carrying the weed in: a small black pack on his upper back, its straps over his
  // shoulders, a sealed bag (the supplied model) poking out of the top. Put on his own bones every frame (app.js onHero,
  // after his clip), so it rides with his back as he runs, crouches and turns, as the parachute's container does
  rig(slot, a) {
    const G = this.G;
    if (!this.packWant || a.id !== 'brother' + G.brothers.active) return;
    const g = n => slot.body.getObjectByName(n);
    const K = slot.weedPack ||= { cl: g('L_Clavicle'), cr: g('R_Clavicle'), ul: g('L_Upperarm'), ur: g('R_Upperarm'), nk: g('Neck'), s2: g('Spine02'), hp: g('Hips') };
    if (!(K.cl && K.cr && K.ul && K.ur && K.nk && K.s2 && K.hp)) return;
    const P = this.pack || this.makePack(); if (!P) return;
    const t = this._t ||= { cl: new THREE.Vector3(), cr: new THREE.Vector3(), ul: new THREE.Vector3(), ur: new THREE.Vector3(), nk: new THREE.Vector3(), sp: new THREE.Vector3(), hp: new THREE.Vector3(),
      bu: new THREE.Vector3(), br: new THREE.Vector3(), bk: new THREE.Vector3(), m: new THREE.Matrix4(), a: new THREE.Vector3(), b: new THREE.Vector3() };
    slot.root.updateMatrixWorld(true);
    K.cl.getWorldPosition(t.cl); K.cr.getWorldPosition(t.cr); K.ul.getWorldPosition(t.ul); K.ur.getWorldPosition(t.ur);
    K.nk.getWorldPosition(t.nk); K.s2.getWorldPosition(t.sp); K.hp.getWorldPosition(t.hp);
    // his back's own frame: up the spine, across the shoulders, out of his back
    t.bu.subVectors(t.nk, t.hp).normalize();
    t.br.subVectors(t.ur, t.ul); t.br.addScaledVector(t.bu, -t.br.dot(t.bu)).normalize();
    t.bk.crossVectors(t.br, t.bu).normalize();
    const k = a.look?.h || 1, D = PACK.D * k;
    P.position.copy(t.sp).addScaledVector(t.bu, -0.06 * k).addScaledVector(t.bk, 0.075 * k + D / 2);
    t.m.makeBasis(t.br, t.bu, t.bk); P.quaternion.setFromRotationMatrix(t.m); P.scale.setScalar(k);
    P.visible = true; P.updateMatrixWorld(true);
    // the straps: from the top of the pack over each shoulder (just in front of the collarbone), and from the bottom
    // corners round under his arms
    for (let q = 0; q < 2; q++) {
      const side = q ? 1 : -1, cl = q ? t.cr : t.cl;
      t.a.set(side * PACK.W * 0.3, PACK.H * 0.46, -PACK.D / 2 + 0.01).applyMatrix4(P.matrixWorld);
      t.b.copy(cl).addScaledVector(t.bu, 0.025 * k).addScaledVector(t.bk, -0.07 * k).addScaledVector(t.br, side * 0.02 * k);
      this.strap(P.userData.straps[q], t.a, t.b, k);
      t.a.set(side * PACK.W * 0.42, -PACK.H * 0.42, -PACK.D / 2 + 0.01).applyMatrix4(P.matrixWorld);
      t.b.copy(q ? t.ur : t.ul).addScaledVector(t.bu, -0.2 * k).addScaledVector(t.bk, -0.02 * k).addScaledVector(t.br, -side * 0.05 * k);
      this.strap(P.userData.straps[q + 2], t.a, t.b, k);
    }
    P.userData.bag.visible = this.st.bags > 0;
    this.packF = G.frame || 0;
  }
  // a strap as a thin flat band from a to b (world)
  strap(m, a, b, k) {
    const d = this._sd ||= new THREE.Vector3(); d.subVectors(b, a); const L = d.length(); if (L < 1e-3) { m.visible = false; return; }
    m.visible = true; m.position.addVectors(a, b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(Y_UP, d.multiplyScalar(1 / L)); m.scale.set(0.045 * k, L, 0.012 * k);
  }
  makePack() {
    const G = this.G;
    const fab = new THREE.MeshStandardMaterial({ color: 0x1d2023, roughness: 0.85 }), trim = new THREE.MeshStandardMaterial({ color: 0x2f3a2c, roughness: 0.8 }), zip = new THREE.MeshStandardMaterial({ color: 0x9a9da0, roughness: 0.35, metalness: 0.8 });
    const P = new THREE.Group(); P.name = 'weed rucksack';
    const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; P.add(o); return o; };
    const { W, H, D } = PACK;
    // the body (rounded with a rounded top and a softer bottom), the front pocket, the top flap, the zip, a grab loop
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(W / 2, H - W, 6, 14), fab); body.scale.set(1, 1, D / W); body.castShadow = true; P.add(body);
    box(W * 0.72, H * 0.38, 0.05, 0, -H * 0.18, D / 2 + 0.005, trim);
    box(W * 0.6, 0.012, 0.012, 0, -H * 0.02, D / 2 + 0.03, zip);
    const flap = new THREE.Mesh(new THREE.SphereGeometry(W * 0.52, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), trim); flap.scale.set(1, 0.35, D / W * 1.05); flap.position.set(0, H / 2 - W * 0.2, 0.0); P.add(flap);
    box(0.06, 0.05, 0.012, 0, H / 2 + 0.03, -D * 0.25, fab);
    // the bag poking out under the flap, at the back
    const src = this.src.bag; let bag;
    if (src) { bag = new THREE.Mesh(src.geo, src.mat); bag.scale.setScalar(0.34); bag.rotation.set(Math.PI / 2 - 0.25, 0, 0.12); bag.position.set(0.04, H / 2 - 0.02, D * 0.12); P.add(bag); }
    else bag = box(0.18, 0.1, 0.06, 0.04, H / 2 - 0.01, D * 0.1, new THREE.MeshStandardMaterial({ color: 0x8a9a7a, roughness: 0.4 }));
    // the straps (placed in the world each frame: rig)
    const straps = [];
    const sg = new THREE.BoxGeometry(1, 1, 1);
    for (let q = 0; q < 4; q++) { const s = new THREE.Mesh(sg, fab); s.castShadow = true; s.visible = false; G.scene.add(s); straps.push(s); }
    P.userData = { straps, bag };
    P.visible = false; G.scene.add(P);
    this.pack = P;
    return P;
  }
  // the HUD chip: what you're carrying
  hud() {
    const st = this.st, me = this.G.brothers.me;
    if (!this.chip) {
      const c = this.chip = document.createElement('div'); c.id = 'weedChip'; c.hidden = true;
      document.getElementById('hud')?.appendChild(c);
    }
    const g = this.G.breakIns?.st.goods.length || 0;
    const parts = [st.bags ? `${st.bags} bag${st.bags === 1 ? '' : 's'}` : '', st.loose ? `${st.loose} cut` : '', g ? `${g} item${g === 1 ? '' : 's'} · £${this.G.breakIns.goodsValue().toLocaleString('en-GB')}` : ''].filter(Boolean);
    const want = parts.length ? `<i>${st.bags || st.loose ? LEAF : BAG}</i><span>${parts.join(' · ')}</span>` : '';
    if (this.chip.dataset.v !== want) { this.chip.dataset.v = want; this.chip.innerHTML = want; this.chip.hidden = !want; }
    void me;
  }
}
const BAG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>';
const LEAF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21v-6M12 15Q11 8 12 3q1 5 0 12M12 15Q6 12 4 7q5 1 8 8M12 15q6-3 8-8-5 1-8 8"/></svg>';
