// (v1.7.15) Trevor: the man with a container coming in.
//
// A while into the game an unknown number rings: Trevor. He moves things in and out of the docks. He's got a shipment
// landing at one of the five container ports (island.js COASTAL_YARDS, port.js), and one container on it is his, only
// the paperwork says otherwise. He gives you the port, the container's number and its colour, and what's inside.
// Get there, find it among the stacks (every box on the ground has its number painted on its doors: read them), break
// the seal, take the gear and get it to his van (one of the yards by the body shops, carOrders.js DROPS) for the money.
//
// The port's watched: security guards on patrol and on the gate (the Shipment soldier's body, shipment.js, in a guard's
// grey), and, on the later jobs, dogs. They see you in front of them, nearer and quicker by day, much less at night and
// less still crouched (parkour.js); a '?' over a guard's head is him not sure, '!' is him sure. Seen, he shouts it in
// and they all come: they shoot, the dogs are let go, and if one of them gets on the radio long enough the police are
// rung (wanted.js reportIn). Go in quiet (round the back of them, a takedown from behind, a suppressed gun: nobody
// hears it), or go in loud. A guard who finds a body raises the alarm too.
// Twenty jobs (JOBS), harder as they go: more guards, then the dogs, better shots. The first three he rings you with
// himself; after that it's ring him (the phone's Contacts) and he'll say if something's come in that day.
import * as THREE from 'three/webgpu';
import { COASTAL_YARDS } from './island.js';
import { layoutOf } from './port.js';
import { YardGrid } from './shipment.js';
import { DROPS } from './carOrders.js';
import { cash } from './food.js';

const DAY = 86400;
const FIRST = 900;              // seconds of free play before his first call
const AGAIN = 4 * 3600;         // game time between his own calls (the first three jobs)
const RECALL = 8 * 60;          // a missed call: he tries again this much later
const OFFERED = 3;              // jobs he rings you with before it's 'ring me'
const NEAR = 300, FAR = 700;    // guards turn out within NEAR m of the port; packed away past FAR
const CL = 6.06, CH = 2.59;
const GUARD_TINT = 0x6d7480;
const COLOURS = ['blue', 'red', 'yellow'];   // (port.js: the containers' three meshes, sorted by name)
const PREFIX = ['MSKU', 'TGHU', 'CMAU', 'HLXU', 'OOLU', 'MEDU', 'SEGU', 'TCLU', 'CAIU', 'FCIU', 'GESU', 'TRHU'];
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const money = n => '£' + Math.round(n).toLocaleString('en-GB');
const pick = a => a[Math.floor(Math.random() * a.length) % a.length];
const portHash = n => ((Math.imul(n | 0, 2654435761) ^ 0x9e3779b9) >>> 0) / 4294967296;
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 2654435761); n ^= n >>> 15; n = Math.imul(n, 0x85ebca6b); return ((n ^ n >>> 13) >>> 0) / 4294967296; }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Vector3(), _d = new THREE.Vector3(), _w = new THREE.Vector3();

// the twenty jobs: what's in it, at which port (COASTAL_YARDS index), how it's watched, what he pays
// guards: on foot (one always on the gate); dogs; acc: how well they shoot; dmg: a round's hurt
export const JOBS = [
  { what: 'designer trainers', yard: 0, guards: 3, dogs: 0, acc: 0.7, dmg: 11, pay: 4000 },
  { what: 'cartons of cigarettes', yard: 1, guards: 3, dogs: 0, acc: 0.75, dmg: 11, pay: 5000 },
  { what: 'flat-screen tellies', yard: 2, guards: 4, dogs: 0, acc: 0.8, dmg: 12, pay: 6000 },
  { what: 'cases of vodka', yard: 3, guards: 4, dogs: 1, acc: 0.8, dmg: 12, pay: 7000 },
  { what: 'phones, still boxed', yard: 4, guards: 4, dogs: 1, acc: 0.85, dmg: 12, pay: 8500 },
  { what: 'perfume', yard: 0, guards: 5, dogs: 1, acc: 0.85, dmg: 13, pay: 9000 },
  { what: 'games consoles', yard: 2, guards: 5, dogs: 1, acc: 0.9, dmg: 13, pay: 10000 },
  { what: 'laptops', yard: 1, guards: 5, dogs: 1, acc: 0.9, dmg: 13, pay: 11500 },
  { what: 'designer handbags', yard: 4, guards: 5, dogs: 2, acc: 0.95, dmg: 14, pay: 12500 },
  { what: 'power tools', yard: 3, guards: 6, dogs: 1, acc: 0.95, dmg: 14, pay: 13000 },
  { what: 'alloy wheels', yard: 0, guards: 6, dogs: 2, acc: 1, dmg: 14, pay: 15000 },
  { what: 'e-bikes', yard: 1, guards: 6, dogs: 2, acc: 1, dmg: 15, pay: 16500 },
  { what: 'sunglasses and watches', yard: 2, guards: 6, dogs: 2, acc: 1.05, dmg: 15, pay: 18000 },
  { what: 'whisky, the good stuff', yard: 3, guards: 7, dogs: 2, acc: 1.05, dmg: 15, pay: 20000 },
  { what: 'camera drones', yard: 4, guards: 7, dogs: 2, acc: 1.1, dmg: 16, pay: 22000 },
  { what: 'catalytic converters', yard: 0, guards: 7, dogs: 3, acc: 1.1, dmg: 16, pay: 24000 },
  { what: 'Swiss watches', yard: 1, guards: 8, dogs: 2, acc: 1.15, dmg: 16, pay: 27000 },
  { what: 'paintings, wrapped', yard: 2, guards: 8, dogs: 3, acc: 1.15, dmg: 17, pay: 30000 },
  { what: 'a classic motorbike in a crate', yard: 3, guards: 8, dogs: 3, acc: 1.2, dmg: 17, pay: 34000 },
  { what: 'gold bars', yard: 4, guards: 9, dogs: 3, acc: 1.25, dmg: 18, pay: 40000 },
];

export class Trevor {
  constructor(G) {
    this.G = G; this.freeT = 0; this._t = 1; this.run = null; this.guards = []; this.dogs = []; this.plates = []; this.beam = null;
    G.events?.on?.('gunfire', e => this.heard(e.x, e.z, 75));
  }
  get me() { return this.G.brothers.me; }
  get S() { const me = this.me; return (me.trevor ||= { calls: 0, jobs: 0, done: 0, next: 0, day: -1, job: null, offer: null, paid: 0 }); }
  get day() { return Math.floor((this.G.world.time || 0) / DAY); }
  // ---------------------------------------------------------------- the jobs
  // the next one: in order the first time round, then any of them again (a bit more in it)
  makeOffer() {
    const S = this.S, n = S.done, i = n < JOBS.length ? n : Math.floor(Math.random() * JOBS.length);
    const J = JOBS[i], site = COASTAL_YARDS[J.yard], box = this.targetBox(site, n * 7 + i), drop = this.dropFor(site);
    if (!box || !drop) return null;
    return { i, n, site: site.id, box, drop, what: J.what, pay: Math.round(J.pay * (n >= JOBS.length ? 1.1 : 1) / 50) * 50 };
  }
  siteOf(job) { return COASTAL_YARDS.find(s => s.id === job.site) || COASTAL_YARDS[0]; }
  // every container on the ground at a port, with a door end you can stand at
  boxesAt(site) {
    const L = layoutOf(site), grid = this.gridFor(site), out = [];
    let k = 0;
    for (const [u, v, alongV, , seed0] of [...L.maze, ...L.blocks]) {
      const seed = seed0 + (site.layout ? site.id : 0), colour = COLOURS[Math.floor(portHash(seed * 13) * 3)];
      for (const s of [-1, 1]) {
        const du = alongV ? 0 : s, dv = alongV ? s : 0, au = u + du * (CL / 2 + 0.9), av = v + dv * (CL / 2 + 0.9);
        if (grid ? !grid.free(au, av) || !grid.inside(au, av) : false) continue;
        out.push({ k: k, u, v, du, dv, colour, code: codeOf(site.id * 1000 + k) });
        break;
      }
      k++;
    }
    return out;
  }
  targetBox(site, seed) {
    const all = this.boxesAt(site); if (!all.length) return null;
    // not right by the gate: somewhere in among them
    const deep = all.filter(b => Math.abs(b.u) > 9 || b.v < site.D / 2 - 14);
    const L = deep.length ? deep : all, b = L[Math.floor(hash(seed * 131 + site.id) * L.length) % L.length];
    return { k: b.k, code: b.code, colour: b.colour };
  }
  dropFor(site) {
    const ds = DROPS.map(d => ({ d, k: Math.hypot(d.x - site.cx, d.z - site.cz) })).sort((a, b) => a.k - b.k);
    const d = (ds.find(q => q.k > 700 && q.k < 3500) || ds.find(q => q.k > 400) || ds[0])?.d; if (!d) return null;
    return { x: d.x, z: d.z, name: 'Trevor’s van, ' + (d.name.split(', ')[1] || d.area) };
  }
  gridFor(site) {
    const G = this.G, port = (G.ports || []).find(p => p.site === site); if (!port) return null;
    const toUV = (x, z) => { const dx = x - site.cx, dz = z - site.cz; return [dx * site.ax[0] + dz * site.ax[1], -(dx * site.ay[0] + dz * site.ay[1])]; };
    return (this._grids ||= {})[site.id] ||= new YardGrid(port.footprints, toUV, site);
  }
  job() { return this.S.job; }
  // ---------------------------------------------------------------- the calls
  pitch(o, first) {
    const site = COASTAL_YARDS.find(s => s.id === o.site), b = o.box, J = JOBS[o.i];
    const watch = J.dogs ? `Security on it, ${J.guards} or so, and dogs.` : `Security on it. ${J.guards} of them, give or take.`;
    return first ? [
      ['them', 'You don’t know me. Trevor. I move things in and out of the docks.'],
      ['me', 'How’d you get this number?'],
      ['them', 'Doesn’t matter. I hear you’re handy, and you keep your mouth shut.'],
      ['them', `There’s a shipment come in at ${site.name}. One of the boxes on it is mine, only the paperwork says different.`],
      ['them', `A ${b.colour} container, number ${b.code}. Inside: ${o.what}.`],
      ['them', `${watch} Go in quiet if you’ve any sense. After dark’s better. Or don’t, your funeral.`],
      ['them', `Get it to ${o.drop.name}. ${money(o.pay)} when it’s in my van. You in?`],
    ] : [
      ['them', pick(['Trevor. Got one for you.', 'It’s Trevor. Something’s come in.', 'Trevor here. You busy?'])],
      ['them', `${site.name}. A ${b.colour} box, ${b.code}. ${o.what[0].toUpperCase() + o.what.slice(1)}.`],
      ['them', `${watch} ${o.drop.name}, ${money(o.pay)}. Well?`],
    ];
  }
  ringWithJob() {
    const G = this.G, S = this.S, o = this.makeOffer(); if (!o) return false;
    const first = !G.calls.knows('trevor');
    S.offer = o; S.calls++;
    G.calls.ring('trevor', this.pitch(o, first), {
      unknown: 'Unknown number',
      onAnswer: () => G.calls.meet('trevor'),
      onMiss: () => { S.offer = null; S.next = G.world.time + RECALL; },
      choice: [
        ['I’m in', () => { this.take(o); return [['me', 'Go on then.'], ['them', S.jobs >= OFFERED ? 'Good. After this one, you ring me when you want work.' : 'Good. Don’t hang about, it won’t sit there for ever.']]; }],
        ['Not now', () => { S.offer = null; S.next = G.world.time + AGAIN; return [['me', 'Not this time.'], ['them', 'Plenty who’ll do it. I’ll be in touch.']]; }],
      ],
    });
    return true;
  }
  dial() {
    const G = this.G, S = this.S, day = this.day;
    G.calls.dial('trevor', () => {
      if (S.job) return [['me', 'Trevor.'], ['them', S.job.stage === 'deliver' ? 'You’ve got my gear. Get it in the van.' : `You’ve got ${this.siteOf(S.job).name} to see to. ${S.job.box.code}. Get on with it.`]];
      if (S.done < OFFERED && S.jobs < OFFERED) return [['me', 'Trevor. Anything?'], ['them', 'I’ll ring you. Don’t ring me.']];
      const ready = S.day !== day && hash(day * 11 + 5) < 0.6;
      if (!ready) return [['me', 'Trevor. Anything come in?'], ['them', pick(['Nothing today. Try tomorrow.', 'Nothing worth having. Ring me tomorrow.', 'Ship’s late. Tomorrow.'])]];
      const o = this.makeOffer(); if (!o) return [['me', 'Trevor. Anything come in?'], ['them', 'Nothing today. Try tomorrow.']];
      this._dialOffer = o;
      return [['me', 'Trevor. Anything come in?'], ...this.pitch(o, false)];
    }, {
      onEnd: () => { this._dialOffer = null; },
      choice: () => { const o = this._dialOffer; return o ? [
        ['Yes', () => { this.take(o); this._dialOffer = null; return [['me', 'I’ll have it.'], ['them', 'Good. Number’s on the doors. Don’t open the wrong one.']]; }],
        ['No', () => { this._dialOffer = null; return [['me', 'Not this one.'], ['them', 'Suit yourself.']]; }],
      ] : null; },
    });
  }
  take(o) {
    const G = this.G, S = this.S, site = this.siteOf(o);
    S.offer = null; S.jobs++; S.day = this.day;
    S.job = { ...o, stage: 'go', until: G.world.time + 2 * DAY, dead: [] };
    G.hud?.nav?.set?.({ x: site.cx, z: site.cz, name: site.name });
    G.hud?.banner?.(`Trevor’s container: ${o.box.code} (${o.box.colour}) at ${site.name}`, 'mission', 5);
    G.save?.now?.();
  }
  status() {
    const S = this.S, j = S.job;
    if (j) return j.stage === 'deliver' ? `Take it to ${j.drop.name}` : `${j.box.code} · ${j.box.colour} · ${this.siteOf(j).name}`;
    return S.done >= OFFERED || S.jobs >= OFFERED ? 'Ring him for work' : 'Shipments';
  }
  // ---------------------------------------------------------------- at the port
  inYard() {
    const j = this.S.job, R = this.run; if (!j || !R) return false;
    const [u, v] = this.toUV(this.me.x, this.me.z);
    return Math.abs(u) < R.site.W / 2 + 15 && Math.abs(v) < R.site.D / 2 + 15;
  }
  toWorld(u, v) { const s = this.run.site; return [s.cx + s.ax[0] * u - s.ay[0] * v, s.cz + s.ax[1] * u - s.ay[1] * v]; }
  toUV(x, z) { const s = this.run.site, dx = x - s.cx, dz = z - s.cz; return [dx * s.ax[0] + dz * s.ax[1], -(dx * s.ay[0] + dz * s.ay[1])]; }
  // the guards and dogs out, the numbers on the doors
  async turnOut(j) {
    const G = this.G, site = this.siteOf(j), Sh = G.shipment, port = (G.ports || []).find(p => p.site === site);
    if (!Sh || !port || this._turning) return;
    this._turning = true;
    try { await Sh.loadSoldier(); } catch (e) { console.warn('Trevor: soldier load failed', e); this._turning = false; return; }
    this._turning = false;
    if (this.S.job !== j || this.run) return;
    const grid = this.gridFor(site), J = JOBS[j.i];
    const R = this.run = { j, site, grid, port, J, gy: G.tiles.ground(site.cx, site.cz) ?? site.padY, alarm: 0, rung: false, open: null, t: 0, barkT: 0 };
    const rnd = (() => { let n = (j.n * 977 + 13) >>> 0 || 1; return () => (n = Math.imul(n ^ (n >>> 15), 2246822519) + 0x6d2b79f5 >>> 0, ((n ^ (n >>> 13)) >>> 0) / 4294967296); })();
    const W2 = site.W / 2, D2 = site.D / 2;
    // one on the gate, inside it, looking out; the rest walk rounds of four or five points about the yard
    for (let i = 0; i < J.guards; i++) {
      if (j.dead.includes(i)) continue;
      let route, u, v, post = null;
      if (i === 0) { [u, v] = grid.nearestFree(3.5, D2 - 4); post = Math.PI / 2; route = [[u, v]]; }
      else {
        route = [];
        for (let k = 0; k < 4 + (i % 2); k++) route.push(grid.nearestFree(-W2 + 8 + rnd() * (W2 * 2 - 16), -D2 + 16 + rnd() * (D2 * 2 - 22)));
        [u, v] = route[0];
      }
      const g = { id: i, guard: true, name: 'Security', hp: 100, dead: false, gone: false, alpha: 1, u, v, x: 0, y: R.gy, z: 0, heading: post ?? 0, post, route, ri: 1,
        state: 'patrol', sus: 0, seen: null, seenAt: -99, sees: false, path: null, pi: 0, goal: null, pathT: 0, thinkT: rnd() * 0.2, fireT: 0, burst: 0, crouch: false, waitT: 0, firedT: 0, hitT: 0 };
      g.body = Sh.makeBody(-1, GUARD_TINT);
      g.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: markTex('?'), depthTest: false, transparent: true, opacity: 0 }));
      g.mark.scale.set(0.42, 0.42, 1); g.mark.position.y = 2.15; g.mark.renderOrder = 10; g.body.root.add(g.mark);
      this.pose(g); Sh.play(g, 'idle', 0);
      this.guards.push(g);
    }
    // the dogs: each at a guard's heel (one with a round), loosed when it's gone off
    for (let i = 0; i < J.dogs; i++) {
      const h = this.guards[1 + i] || this.guards[0];
      const d = { key: 'dog', dogT: true, breed: 8.5 / 14, seed: rnd(), scale: 1.05, u: h.u + 1, v: h.v, x: 0, y: R.gy, z: 0, heading: 0, phase: 0, amp: 0, mode: 0, S: { draw: 140 }, handler: h, wag: 0.3, offLead: true, state: 'heel', sus: 0, biteT: 0, path: null, pi: 0, pathT: 0 };
      [d.x, d.z] = this.toWorld(d.u, d.v);
      this.dogs.push(d);
    }
    this.platesOn(R);
  }
  packAway() {
    const G = this.G, Sh = G.shipment;
    for (const g of this.guards) { Sh?.holster?.(g); g.body.root.removeFromParent(); g.mark?.material?.dispose?.(); }
    this.guards = []; this.dogs = [];
    for (const p of this.plates) { p.removeFromParent(); p.material.map?.dispose(); p.material.dispose(); }
    this.plates = []; this.run = null;
  }
  // every box on the ground near the gate side gets its number on its doors; the one you're after is among them
  platesOn(R) {
    const all = this.boxesAt(R.site), geo = this._plateGeo ||= new THREE.PlaneGeometry(1.7, 0.52);
    R.boxes = all; R.target = all.find(b => b.k === R.j.box.k) || null;
    for (const b of all) {
      const tex = plateTex(b.code), m = new THREE.Mesh(geo, new THREE.MeshBasicNodeMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(b.u + b.du * (CL / 2 + 0.03), 2.02, b.v + b.dv * (CL / 2 + 0.03));
      m.rotation.y = Math.atan2(b.du, b.dv);
      R.port.group.add(m); this.plates.push(m);
    }
  }
  // ---------------------------------------------------------------- the player, as the guards see him
  player() {
    const G = this.G, me = this.me, R = this.run, P = this._P ||= {};
    [P.u, P.v] = this.toUV(me.x, me.z); P.x = me.x; P.z = me.z;
    P.crouch = !!G.parkour?.crouch && !me.vehicle; P.car = !!me.vehicle;
    P.h = (me.y - R.gy) + (P.crouch ? 0.9 : 1.5); P.speed = G.brothers.speedNow || 0; P.moving = P.speed > 1.2;
    P.alive = (me.hp ?? 100) > 0 && !G.wanted?.hold;
    return P;
  }
  canSee(g, P) {
    const R = this.run; if (!P.alive) return false;
    const du = P.u - g.u, dv = P.v - g.v, d = Math.hypot(du, dv); g.sd = d;
    // out on the road past the fence you're nobody to them: only inside it (or once the alarm's up) are you trouble
    if (!R.alarm && g.state !== 'combat' && (Math.abs(P.u) > R.site.W / 2 - 0.3 || P.v > R.site.D / 2 - 0.3)) return false;
    const night = this.G.U?.night?.value ?? 0;
    let range = (30 - 13 * night) * (P.crouch ? 0.6 : 1) * (P.car ? 1.4 : 1) * (g.state === 'combat' || R.alarm ? 1.8 : 1);
    if (d > range) return false;
    const ang = Math.abs(wrap(Math.atan2(dv, du) - g.heading));
    // outside his eyeline only a step away, or footsteps near (crouched behind him, he never knows: the takedown)
    if (ang > (g.state === 'combat' ? 1.6 : 1.0) && !(g.state === 'combat' || R.alarm) && (P.crouch || d > (P.moving ? 2.6 : 1.1))) return false;
    if (ang > 1.6 && d > 2.6) return false;
    return R.grid.sight(g.u, g.v, 1.6, P.u, P.v, P.h);
  }
  // a shot heard (not a suppressed one: combat.js only reports those it hears)
  heard(x, z, r) {
    const R = this.run; if (!R) return;
    const [u, v] = this.toUV(x, z);
    for (const g of this.guards) if (!g.dead && Math.hypot(u - g.u, v - g.v) < r && g.state !== 'combat') { g.seen = [u, v]; g.state = 'search'; g.searchT = 10; g.path = null; g.sus = Math.max(g.sus, 0.6); }
    if (Math.hypot(u, v) < r) this.raise('gunfire');
  }
  // the alarm: everyone comes, the dogs go, and a while after, someone rings the police
  raise(why) {
    const R = this.run; if (!R || R.alarm) return;
    R.alarm = this.G.time;
    const P = this.player();
    for (const g of this.guards) if (!g.dead && g.state !== 'combat') { g.state = 'search'; g.seen = [P.u, P.v]; g.searchT = 14; g.path = null; }
    for (const d of this.dogs) if (!d.dead) d.state = 'attack';
    this.G.hud?.banner?.(why === 'body' ? 'They’ve found a body: the alarm’s up' : why === 'gunfire' ? 'Shots heard: the alarm’s up' : 'You’ve been seen: the alarm’s up', 'pursuit', 3.5);
    this.G.audio?.tap?.('metal', 0.25, 0.6);
  }
  alert(g, P) {
    g.state = 'combat'; g.sus = 1.2; g.react = 0.35 + Math.random() * 0.3; g.seen = [P.u, P.v]; g.seenAt = this.G.time; g.path = null;
    if (!this.run.alarm) this.G.hud?.toast?.(`Security: “${pick(['Oi! Stop right there!', 'Intruder! By the containers!', 'We’ve got one! Over here!', 'Hold it!'])}”`, 2.4);
    this.raise('seen');
  }
  // ---------------------------------------------------------------- moving them
  pose(g) {
    const [x, z] = this.toWorld(g.u, g.v); g.x = x; g.z = z;
    const s = this.run.site, c = Math.cos(g.heading), sn = Math.sin(g.heading), wx = s.ax[0] * c - s.ay[0] * sn, wz = s.ax[1] * c - s.ay[1] * sn;
    const Rt = g.body.root; Rt.position.set(x, this.run.gy, z); Rt.rotation.set(0, Math.atan2(wx, wz), 0);
    g.y = this.run.gy - (g.crouch ? 0.42 : 0);
  }
  // along the grid to (u, v); true once there
  goTo(g, u, v, sp, dt) {
    const R = this.run;
    if (!g.path || (g.pathT -= dt) <= 0 || !g.goal || Math.hypot(g.goal[0] - u, g.goal[1] - v) > 1.5) {
      g.path = R.grid.path(g.u, g.v, u, v); g.pi = 0; g.goal = [u, v]; g.pathT = 1.2;
      if (!g.path) { g.speed = 0; return true; }
    }
    const p = g.path[g.pi]; if (!p) { g.speed = 0; return true; }
    const du = p[0] - g.u, dv = p[1] - g.v, d = Math.hypot(du, dv);
    if (d < 0.25) { g.pi++; if (g.pi >= g.path.length) { g.speed = 0; return true; } return false; }
    const step = Math.min(d, sp * dt); g.u += du / d * step; g.v += dv / d * step; g.speed = sp;
    g.heading += clamp(wrap(Math.atan2(dv, du) - g.heading), -6 * dt, 6 * dt);
    return false;
  }
  face(g, u, v, dt, k = 5) { g.heading += clamp(wrap(Math.atan2(v - g.v, u - g.u) - g.heading), -k * dt, k * dt); }
  guardStep(g, dt, P) {
    const G = this.G, R = this.run, Sh = G.shipment;
    g.body.mixer.update(dt);
    if (g.dead) return;
    g.hitT = Math.max(0, g.hitT - dt); g.firedT = Math.max(0, g.firedT - dt);
    if ((g.thinkT -= dt) <= 0) {
      g.thinkT = 0.12; g.sees = this.canSee(g, P);
      // a body where he can see it
      if (!R.alarm && (g.bodyT = (g.bodyT || 0) - 0.12) <= 0) {
        g.bodyT = 0.6;
        for (const o of this.guards) if (o.dead && Math.hypot(o.u - g.u, o.v - g.v) < 15 && R.grid.sight(g.u, g.v, 1.6, o.u, o.v, 0.3)) { G.hud?.toast?.('Security: “Man down! Man down!”', 2.5); this.raise('body'); break; }
      }
    }
    if (g.sees) {
      g.seen = [P.u, P.v]; g.seenAt = G.time;
      const range = Math.max(4, 30 - 13 * (G.U?.night?.value ?? 0));
      const rate = g.state === 'combat' ? 9 : (0.45 + 2.4 * clamp(1 - g.sd / range, 0, 1)) * (P.crouch ? 0.55 : 1) * (P.moving ? 1.25 : 0.8) * (g.sd < 3 && !P.crouch ? 4 : 1);
      g.sus = Math.min(1.2, g.sus + rate * dt);
    } else g.sus = Math.max(0, g.sus - (g.state === 'combat' ? 0.03 : 0.18) * dt);
    if (g.sus >= 1 && g.state !== 'combat' && g.sees) this.alert(g, P);
    else if (g.sus > 0.3 && g.state === 'patrol') { g.state = 'suspicious'; g.waitT = 1.1; G.hud?.toast?.(`Security: “${pick(['Hello? Who’s there?', 'What was that?', 'Someone there?', 'Hang on…'])}”`, 2); }
    let sp = 0;
    switch (g.state) {
      case 'patrol': {
        if (g.post != null) { g.heading = g.post + Math.sin(G.time * 0.35 + g.id) * 0.9; break; }
        if (g.waitT > 0) { g.waitT -= dt; break; }
        const t = g.route[g.ri % g.route.length];
        if (this.goTo(g, t[0], t[1], 1.35, dt)) { g.ri++; g.waitT = 1.5 + Math.random() * 2.5; }
        sp = g.speed; break;
      }
      case 'suspicious': {
        if (g.seen) this.face(g, g.seen[0], g.seen[1], dt, 3);
        if ((g.waitT -= dt) <= 0 && g.seen) { if (this.goTo(g, g.seen[0], g.seen[1], 1.1, dt)) g.seen = null; sp = g.speed; }
        if (g.sus <= 0.02) { g.state = 'patrol'; g.path = null; G.hud?.toast?.(`Security: “${pick(['Must be the wind.', 'Probably a fox.', 'Nothing. Getting jumpy.'])}”`, 2); }
        break;
      }
      case 'search': {
        if (g.seen && this.goTo(g, g.seen[0], g.seen[1], R.alarm ? 3.4 : 1.8, dt)) { g.seen = null; g.searchT = R.alarm ? 6 : 5; }
        sp = g.speed;
        if (!g.seen) {
          g.heading += dt * 1.4 * Math.sin(G.time * 0.8 + g.id);
          if ((g.searchT -= dt) <= 0) {
            if (R.alarm) { const [u, v] = R.grid.nearestFree(P.u + (Math.random() - 0.5) * 16, P.v + (Math.random() - 0.5) * 16); g.seen = [u, v]; }
            else { g.state = 'patrol'; g.path = null; }
          }
        }
        break;
      }
      case 'combat': {
        const lost = G.time - g.seenAt;
        if (g.sees) {
          this.face(g, P.u, P.v, dt, 8);
          if ((g.react -= dt) <= 0) {
            g.crouch = g.sd > 14 && (g.id % 2 === 0);
            if ((g.fireT -= dt) <= 0) {
              if (g.burst <= 0) g.burst = 2 + Math.floor(Math.random() * 4);
              this.fire(g, P); g.burst--; g.fireT = g.burst > 0 ? 0.11 : 0.7 + Math.random() * 0.8;
            }
          }
          // close the distance if he's far, back off a step if he's on top of them
          if (g.sd > 22) { this.goTo(g, P.u, P.v, 2.4, dt); sp = g.speed; g.crouch = false; this.face(g, P.u, P.v, dt, 8); }
        } else {
          g.crouch = false; g.react = Math.max(g.react, 0.25);
          if (g.seen && lost > 1.5) { if (this.goTo(g, g.seen[0], g.seen[1], 3.6, dt)) { g.state = 'search'; g.seen = null; g.searchT = 5; } sp = g.speed; }
        }
        break;
      }
    }
    Sh.anim(g, sp, g.crouch);
    this.pose(g);
    // the mark over his head
    const m = g.mark;
    if (m) {
      const k = g.state === 'combat' ? '!' : g.sus > 0.05 ? '?' : null;
      if (k && m._k !== k) { m.material.map = markTex(k); m.material.needsUpdate = true; m._k = k; }
      m.material.opacity = k === '!' ? (g.sees ? 1 : 0.55) : k ? 0.35 + 0.65 * Math.min(1, g.sus) : 0;
      m.material.color.setRGB(1, k === '!' ? 0.25 : 1 - 0.6 * Math.min(1, g.sus), k === '!' ? 0.2 : 0.3);
    }
    // run down by a car
    const me = this.me, v = me.vehicle && G.traffic.byId.get(me.vehicle);
    const vSp = v ? Math.max(Math.abs(v.sp || 0), Math.hypot(v.ph?.vx || 0, v.ph?.vz || 0)) : 0;
    if (v && vSp > 3.5 && Math.hypot(v.x - g.x, v.z - g.z) < (v.def?.L || 4.4) * 0.5 + 0.65) this.kill(g, true, false);
  }
  // a guard fires at you
  fire(g, P) {
    const G = this.G, me = this.me, R = this.run, J = R.J;
    const Rf = g.body.rifle; let o;
    if (Rf) { Rf.updateWorldMatrix(true, false); o = _o.set(0, 0, 0.345).applyMatrix4(Rf.matrixWorld); } else o = _o.set(g.x, R.gy + 1.4, g.z);
    const ty = me.y + (P.crouch ? 0.8 : 1.2), d = Math.hypot(P.u - g.u, P.v - g.v);
    let p = clamp(0.5 - d * 0.009, 0.08, 0.5) * J.acc * (P.moving ? 0.7 : 1) * (P.crouch ? 0.85 : 1) * (P.car ? 0.75 : 1) * (g.crouch ? 1.1 : 1);
    if (!R.grid.sight(g.u, g.v, 1.5, P.u, P.v, Math.max(0.4, P.h - 0.9))) p *= 0.6;
    const hit = Math.random() < p, miss = hit ? 0 : 0.6 + Math.random() * 1.2, ma = Math.random() * Math.PI * 2;
    _d.set(me.x + Math.cos(ma) * miss - o.x, ty + (hit ? 0 : (Math.random() - 0.3) * 0.8) - o.y, me.z + Math.sin(ma) * miss - o.z);
    const L = _d.length(); _d.divideScalar(L);
    G.combat.fx.tracer(o, _d, L + (hit ? 0 : 6));
    G.combat.fx.flash(o, _d, 0.22);
    G.combat.sample('ak', o.x, o.y, o.z, 0.7, 0.97 + Math.random() * 0.06);
    g.firedT = 1.5;
    if (!hit) { if (L < 40 && Math.random() < 0.3) G.combat.sample('ricochet', me.x + Math.cos(ma), ty, me.z + Math.sin(ma), 0.35); return; }
    const dmg = J.dmg * (Math.random() < 0.08 ? 2 : 1) * (0.85 + Math.random() * 0.3) * (P.car ? 0.5 : 1);
    G.wanted.hurt(dmg, g.x, g.z, 'a security guard');
  }
  // ---------------------------------------------------------------- the dogs
  dogStep(dg, dt, P) {
    const G = this.G, R = this.run;
    if (dg.dead) return;
    const s = R.site, toHead = (du, dv) => { const wx = s.ax[0] * du - s.ay[0] * dv, wz = s.ax[1] * du - s.ay[1] * dv; return Math.atan2(wz, wx); };
    let sp = 0, du = 0, dv = 0;
    const d = Math.hypot(P.u - dg.u, P.v - dg.v);
    if (dg.state === 'heel') {
      const h = dg.handler;
      if (h && !h.dead) {
        const hx = h.u + Math.cos(h.heading) * 0.5 - Math.sin(h.heading) * 0.8, hv = h.v + Math.sin(h.heading) * 0.5 + Math.cos(h.heading) * 0.8;
        du = hx - dg.u; dv = hv - dg.v; const k = Math.hypot(du, dv); sp = k > 0.15 ? Math.min(5, k * 3) : 0;
        if (k > 0.15) { du /= k; dv /= k; } else { du = Math.cos(h.heading); dv = Math.sin(h.heading); }
        dg.u += du * sp * dt; dg.v += dv * sp * dt;
        if (h.state === 'combat' || h.state === 'search') dg.state = 'attack';
      } else dg.state = 'attack';
      // its nose: near, and it knows; a bit further with a clear line, and it soon will
      if (P.alive) {
        const smell = P.crouch ? 4 : 7, sees = d < 16 && R.grid.sight(dg.u, dg.v, 0.6, P.u, P.v, P.h);
        if (d < smell || sees) dg.sus += dt * (d < smell ? 1.6 : 0.8); else dg.sus = Math.max(0, dg.sus - dt * 0.3);
        if (dg.sus > 0.8) { dg.state = 'attack'; this.raise('seen'); }
      }
    }
    if (dg.state === 'attack') {
      if (!P.alive || d > 70) { dg.state = 'heel'; dg.sus = 0; dg.path = null; }
      else {
        let tu = P.u, tv = P.v;
        if (R.grid.inside(dg.u, dg.v) && R.grid.inside(P.u, P.v) && !R.grid.walkLine(dg.u, dg.v, P.u, P.v)) {
          if (!dg.path || (dg.pathT -= dt) <= 0) { dg.path = R.grid.path(dg.u, dg.v, P.u, P.v); dg.pi = 0; dg.pathT = 0.5; }
          const p = dg.path?.[dg.pi]; if (p) { tu = p[0]; tv = p[1]; if (Math.hypot(tu - dg.u, tv - dg.v) < 0.4) dg.pi++; }
        } else dg.path = null;
        du = tu - dg.u; dv = tv - dg.v; const k = Math.hypot(du, dv) || 1; du /= k; dv /= k;
        sp = d > 1.3 ? (P.car ? 6 : 7.2) : 0;
        dg.u += du * sp * dt; dg.v += dv * sp * dt;
        if (d <= 1.3) { du = (P.u - dg.u) / (d || 1); dv = (P.v - dg.v) / (d || 1); }
        if (d < 1.5 && !P.car && (dg.biteT -= dt) <= 0) { dg.biteT = 0.9; G.wanted.hurt(R.J.dmg * 0.6, dg.x, dg.z, 'a guard dog'); }
        if ((dg.barkT = (dg.barkT || 0) - dt) <= 0) { dg.barkT = 0.9 + Math.random() * 0.8; G.wildlife?.sim?.say?.(dg, 'bark', 1); }
      }
    }
    if (sp > 0 || du || dv) dg.heading = toHead(du, dv);
    [dg.x, dg.z] = this.toWorld(dg.u, dg.v);
    dg.y = G.tiles.ground(dg.x, dg.z, R.gy + 1) ?? R.gy;
    dg.phase = (dg.phase + dt * (sp > 4 ? sp * 2.4 : sp * 4.2)) % 6.283; dg.amp = sp > 0.2 ? (sp > 4 ? 1 : 0.6) : 0; dg.mode = 0;
    dg.wag = dg.state === 'attack' ? 0.1 : 0.3 + 0.2 * Math.sin(G.time * 3);
  }
  // ---------------------------------------------------------------- shooting them (combat.js)
  targets() { return this.run ? this.guards : null; }
  rayHit(o, d, maxT, seg) {
    if (!this.run) return null;
    let best = null, bt = maxT; const gy = this.run.gy;
    for (const g of this.guards) {
      if (g.dead) continue;
      const dx = g.x - o.x, dz = g.z - o.z; if (dx * dx + dz * dz > (bt + 1) ** 2) continue;
      const k = g.crouch ? 0.72 : 1;
      const body = seg(o, d, _a.set(g.x, gy + 0.25, g.z), _b.set(g.x, gy + 1.3 * k, g.z), 0.28);
      const head = seg(o, d, _a.set(g.x, gy + 1.48 * k, g.z), _b.set(g.x, gy + 1.66 * k, g.z), 0.13);
      const hf = head != null && (body == null || head < body), t = hf ? head : body;
      if (t != null && t < bt) { bt = t; best = { t, s: g, head: hf }; }
    }
    return best;
  }
  shotByPlayer(g, w, head, p, d) {
    if (g.dead) return;
    const G = this.G;
    G.combat.fx.puff(p, _w.set(-d.x * 0.6, 0.3, -d.z * 0.6), [0.42, 0.02, 0.02], 0.85, 0.05, 0.32, 0.55);
    this.damage(g, (w.damage || 30) * (head ? (w.headMult || 2.5) : 1), head);
  }
  damage(g, dmg, head) {
    const G = this.G, C = G.combat;
    g.hp -= dmg; g.hitT = 0.35;
    C.hitMarkerT = 0.22; C.hitMarkerCrit = head || g.hp <= 0; G.audio?.tap?.('tile', head || g.hp <= 0 ? 0.24 : 0.15, head ? 2.6 : 1.9);
    if (g.hp <= 0) { this.kill(g, false, head); return; }
    // hit and up: he knows where it came from
    if (g.state !== 'combat') this.alert(g, this.player());
    if (Math.random() < 0.5) G.shipment.play(g, 'hit', 0.05, true);
  }
  blast(pos, radius, dmg) {
    if (!this.run) return;
    for (const g of this.guards) { if (g.dead) continue; const d = Math.hypot(g.x - pos.x, this.run.gy + 1 - pos.y, g.z - pos.z); if (d < radius) this.damage(g, dmg * (1 - d / radius) * 1.1 + 25, false); }
  }
  kill(g, quiet, head) {
    const G = this.G, R = this.run; if (g.dead) return;
    g.dead = true; g.hp = 0; g.state = 'dead'; g.crouch = false;
    if (g.mark) g.mark.material.opacity = 0;
    G.shipment.play(g, Math.random() < 0.5 ? 'death' : 'death_back', 0.12, true);
    R.j.dead.push(g.id);
    for (const dg of this.dogs) if (dg.handler === g) dg.handler = null;
    G.events?.emit?.('guardKilled', { x: g.x, z: g.z, quiet, head });
  }
  // a takedown from behind: him not knowing you're there
  takedownTarget(P) {
    if (!this.run || P.car) return null;
    for (const g of this.guards) {
      if (g.dead || g.state === 'combat' || g.sus > 0.7) continue;
      const du = P.u - g.u, dv = P.v - g.v, d = Math.hypot(du, dv);
      if (d < 1.8 && Math.abs(wrap(Math.atan2(dv, du) - g.heading)) > 1.9) return g;
    }
    return null;
  }
  // ---------------------------------------------------------------- the prompts (interiors.js)
  promptFor(me) {
    const R = this.run, j = this.S.job; if (!R || !j || me.vehicle) return null;
    const P = this.player();
    if (R.open) return { text: `Breaking the seal… ${Math.round(R.open.t / 3 * 100)}%`, act: 'none' };
    const tg = this.takedownTarget(P); if (tg) return { text: 'Take him down (quietly)', act: 'trevor-takedown', g: tg };
    if (j.stage !== 'go') return null;
    for (const b of R.boxes || []) {
      const au = b.u + b.du * (CL / 2 + 0.7), av = b.v + b.dv * (CL / 2 + 0.7);
      if (Math.hypot(P.u - au, P.v - av) < 1.5 && me.y - R.gy < 1.2) {
        if (b === R.target) return { text: `Break the seal · ${b.code}`, act: 'trevor-open' };
        return { text: `${b.code} · not this one`, act: 'none' };
      }
    }
    return null;
  }
  act(p) {
    if (p.act === 'trevor-open') { if (this.run && !this.run.open) this.run.open = { t: 0 }; return true; }
    if (p.act === 'trevor-takedown') {
      const g = p.g; if (!g || g.dead) return true;
      this.kill(g, true, false);
      this.G.audio?.tap?.('tile', 0.22, 0.7); this.G.haptics?.rumble?.(0.6, 0.4, 200);
      this.G.hud?.toast?.('Down, quietly', 1.6);
      return true;
    }
    return false;
  }
  openStep(dt, P) {
    const G = this.G, R = this.run, O = R.open; if (!O) return;
    const b = R.target, au = b.u + b.du * (CL / 2 + 0.7), av = b.v + b.dv * (CL / 2 + 0.7);
    if (Math.hypot(P.u - au, P.v - av) > 2.2 || P.car || !P.alive) { R.open = null; G.hud?.toast?.('Stopped', 1.2); return; }
    O.t += dt;
    // the bolt cutters: a guard near enough hears it
    if ((O.tickT = (O.tickT || 0) - dt) <= 0) {
      O.tickT = 0.6; G.audio?.tap?.('metal', 0.18, 1.2 + Math.random() * 0.3);
      for (const g of this.guards) if (!g.dead && g.state !== 'combat' && Math.hypot(g.u - P.u, g.v - P.v) < 11) { g.sus = Math.max(g.sus, 0.45); g.seen = [P.u, P.v]; if (g.state === 'patrol') { g.state = 'suspicious'; g.waitT = 0.6; } }
    }
    if (O.t >= 3) {
      R.open = null; const j = R.j; j.stage = 'deliver';
      G.hud?.banner?.(`Got the ${j.what}. Get it to ${j.drop.name}`, 'mission', 5);
      G.hud?.nav?.set?.({ x: j.drop.x, z: j.drop.z, name: j.drop.name });
      G.audio?.play?.('Car_Trunk_Open', this.me.x, this.me.y + 1, this.me.z, 0.4);
      G.save?.now?.();
    }
  }
  // ---------------------------------------------------------------- the end of it
  deliver() {
    const G = this.G, S = this.S, j = S.job, me = this.me;
    me.cash = Math.round((cash(me) + j.pay) * 100) / 100;
    S.done++; S.paid += j.pay; S.job = null; S.next = G.world.time + AGAIN * (0.7 + Math.random() * 0.6);
    G.hud?.banner?.(`Trevor’s gear delivered: ${j.what} · ${money(j.pay)}`, 'mission', 5);
    G.audio?.play?.('cash', me.x, me.y, me.z);
    G.hud?.nav?.set?.(null);
    if (S.done === OFFERED) G.hud?.toast?.('Trevor: “Good work. You want more, you ring me.” · Contacts', 4.5);
    this.markerOff(); if (this.run && !this.inYard()) this.packAway();
    G.save?.now?.();
  }
  fail(why) {
    const G = this.G, S = this.S; if (!S.job) return;
    S.job = null; S.next = G.world.time + AGAIN;
    G.hud?.toast?.(`Trevor: “${why === 'dead' ? 'You got yourself done, and my gear with you. Forget it.' : why === 'nicked' ? 'You got nicked? Forget my gear then.' : 'Too slow. Somebody else has had it.'}”`, 4);
    this.markerOff();
  }
  showMarker(x, z) {
    let m = this.beam;
    if (!m) {
      const geo = new THREE.CylinderGeometry(1.6, 1.6, 26, 24, 1, true).translate(0, 13, 0);
      const mat = new THREE.MeshBasicNodeMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
      m = this.beam = new THREE.Mesh(geo, mat); m.frustumCulled = false; this.G.scene.add(m);
    }
    m.position.set(x, (this.G.tiles.ground(x, z) ?? 0) + 0.06, z);
  }
  markerOff() { const m = this.beam; if (!m) return; m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); this.beam = null; }
  blips() {
    const j = this.S.job; if (!j) return [];
    if (j.stage === 'deliver') return [{ id: 'trevor-drop', cat: 'theft', icon: 'buyer', x: j.drop.x, z: j.drop.z, name: j.drop.name, sub: `Trevor’s ${j.what}`, big: true }];
    const s = this.siteOf(j);
    return [{ id: 'trevor-box', cat: 'theft', icon: 'port', x: s.cx, z: s.cz, name: `Trevor’s container · ${s.name}`, sub: `${j.box.code} · ${j.box.colour} · ${j.what}`, big: true }];
  }
  // ---------------------------------------------------------------- per frame
  update(dt) {
    const G = this.G, me = this.me; if (!me || !G.calls) return;
    const S = this.S, j = S.job;
    if (j) this.jobStep(dt, j);
    else if (this.run) { if (!this.inYardLoose() || G.shipment?.active) this.packAway(); else this.runStep(dt); }   // (the job's over, the guards are still about)
    if ((this._t -= dt) > 0) return; this._t = 1;
    if (S.jobs >= OFFERED || j || G.calls.busy() || S.offer) return;
    if (!G.calls.free(me)) return;
    if (S.calls === 0) { this.freeT += 1; if (this.freeT < FIRST) return; }
    else if (G.world.time < S.next) return;
    this.ringWithJob();
  }
  runStep(dt) {
    const G = this.G, R = this.run, P = this.player(), site = R.site;
    for (const g of this.guards) this.guardStep(g, dt, P);
    for (const dg of this.dogs) this.dogStep(dg, dt, P);
    if (this.S.job) this.openStep(dt, P);
    // the alarm up a while with one of them still standing: someone gets the police
    if (R.alarm && !R.rung && G.time - R.alarm > 9 && this.guards.some(g => !g.dead)) { R.rung = true; G.wanted?.reportIn?.(site.cx, site.cz, 2, `an armed break-in at ${site.name}`, 10); }
  }
  inYardLoose() { if (!this.run) return false; const [u, v] = this.toUV(this.me.x, this.me.z); return Math.hypot(u, v) < FAR; }
  jobStep(dt, j) {
    const G = this.G, me = this.me, site = this.siteOf(j);
    if (G.world.time > j.until) { this.fail('late'); return; }
    const hold = G.wanted?.hold?.kind;
    if (hold === 'wasted' || (me.hp ?? 100) <= 0) { if (!G.shipment?.active) { this.fail('dead'); return; } }
    if (hold === 'busted') { this.fail('nicked'); return; }
    const d = Math.hypot(me.x - site.cx, me.z - site.cz);
    if (G.shipment?.active) { if (this.run) this.packAway(); return; }
    if (!this.run && d < NEAR) this.turnOut(j);
    else if (this.run && d > FAR) this.packAway();
    if (this.run) this.runStep(dt);
    if (j.stage === 'deliver') {
      this.showMarker(j.drop.x, j.drop.z);
      const v = me.vehicle && G.traffic.byId.get(me.vehicle), x = v ? v.x : me.x, z = v ? v.z : me.z;
      if (Math.hypot(j.drop.x - x, j.drop.z - z) < 7) {
        if (G.wanted?.level > 0) { if (!this._hot) { this._hot = true; G.hud?.toast?.('Trevor: “Not with the police on you. Lose them.”', 3); } }
        else if (!v || Math.abs(v.sp || 0) < 2) this.deliver();
      } else this._hot = false;
    }
  }
}
// ---------------------------------------------------------------- the painted numbers
function codeOf(n) {
  const p = PREFIX[Math.floor(hash(n * 17 + 1) * PREFIX.length) % PREFIX.length];
  const num = String(100000 + Math.floor(hash(n * 29 + 5) * 899999)), chk = Math.floor(hash(n * 41 + 9) * 10) % 10;
  return `${p} ${num} ${chk}`;
}
function plateTex(code) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 156; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,20,22,.18)'; x.fillRect(0, 0, 512, 156);
  x.fillStyle = '#f4f2ea'; x.font = 'bold 74px GCSans,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const [p, num, chk] = code.split(' ');
  x.lineWidth = 7; x.strokeStyle = 'rgba(30,28,26,.55)'; x.lineJoin = 'round'; x.strokeText(`${p} ${num}`, 236, 64, 440);   // (readable on a yellow box in the sun)
  x.fillText(`${p} ${num}`, 236, 64, 440);
  x.strokeStyle = '#f4f2ea'; x.lineWidth = 5; x.strokeRect(446, 30, 50, 68); x.fillText(chk, 471, 66);
  x.font = 'bold 34px GCSans,system-ui,sans-serif'; x.fillText('22G1', 120, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const MARKS = {};
function markTex(k) {
  if (MARKS[k]) return MARKS[k];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.font = 'bold 56px GCSans,system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(k, 32, 35); x.fillText(k, 32, 35);
  return (MARKS[k] = new THREE.CanvasTexture(c));
}
