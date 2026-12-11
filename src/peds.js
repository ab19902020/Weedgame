// Pedestrians: pavement navigation, crossings, routines, groups, queues and reactions.
// People spread across the whole pavement (or a footway's or pedestrian street's own width), drifting as they go
// and stepping aside to pass; each sets out for somewhere of their own (a shop, work, home, a park, a bus stop,
// the station, or just a walk) by a route of their own; in a park they wander the grass, sit on the benches or
// jog; at a bus stop they queue along the kerb and walk to the bus's door; at the station they climb to the
// platform and wait for the train. Gunfire sends everyone in earshot running, and they don't come back to the
// spot they ran from: they carry on from wherever they got to, often straight indoors.
import { People } from './characters.js';
import { mulberry, lerpAngle } from './traffic.js';
import { F_DRIVE } from './network.js';
import { WalkGraph } from './walkgraph.js';
import { COASTAL_SITES } from './island.js';

// Hourly footfall profiles (0..1, index = hour). Town centres peak on Saturday afternoons; residential
// streets are near-empty at dawn and busiest around the school run and early evening. Simulated, not counted.
export const PROFILES = {
  centre: {
    weekday: [.04, .02, .01, .01, .01, .02, .05, .15, .45, .55, .65, .75, .9, .85, .75, .75, .8, .85, .6, .45, .35, .3, .2, .1],
    saturday: [.08, .05, .03, .02, .01, .02, .04, .08, .2, .45, .75, .95, 1, 1, 1, 1, .95, .8, .55, .45, .45, .4, .3, .15],
    sunday: [.06, .04, .02, .01, .01, .01, .03, .05, .1, .25, .45, .6, .7, .7, .7, .65, .5, .35, .25, .2, .15, .1, .06, .04],
  },
  local: {
    weekday: [.02, .01, .005, .005, .01, .03, .12, .35, .6, .35, .3, .3, .35, .35, .3, .55, .6, .55, .45, .35, .25, .15, .08, .04],
    saturday: [.03, .02, .01, .005, .005, .01, .04, .1, .25, .4, .5, .55, .55, .5, .5, .5, .45, .4, .35, .3, .2, .15, .08, .05],
    sunday: [.03, .02, .01, .005, .005, .01, .03, .06, .15, .3, .45, .5, .5, .45, .45, .4, .35, .3, .25, .2, .15, .1, .06, .04],
  },
};
export function footfall(kind, dow, hour) {
  const P = PROFILES[kind] || PROFILES.local, day = dow === 6 ? P.saturday : dow === 0 ? P.sunday : P.weekday;
  const h0 = Math.floor(((hour % 24) + 24) % 24), f = hour - Math.floor(hour), h1 = (h0 + 1) % 24;
  return day[h0] * (1 - f) + day[h1] * f;
}

// people are kept within R of you and dropped (out of sight) past KILL: R follows the preset's draw distance for
// people (peopleDist), so the pedestrians a preset can afford are the ones you can actually see
let R = 190, KILL = 240;
// the town centres, busier towards the middle: where the shops are (the world build's core discs, tools/pipeline/
// build_world.py, in game coordinates; Woodley's drawn over the precinct on Crockhamwell Road), [x, z, radius]
const CORES = [[-7425, -2449, 820], [7990, 1707, 560], [2051, 2361, 430], [-2790, -2215, 330]];
export function coreAt(x, z) { let k = 0; for (const [cx, cz, r] of CORES) k = Math.max(k, 1 - Math.hypot(x - cx, z - cz) / r); return k; }

// how many of the people the place, hour and preset call for are out: half (v0.61, asked for: the streets were too busy)
export const CROWD = 0.5;

const byX = (a, b) => a.x - b.x;
// (v1.4.8) every field a person in the street picks up as they go, there from the start (undefined, as before): a
// person given them one at a time, in whatever order their day went, was a different kind of object to the JS engine
// from the next, and the code that walks, draws and hurts them slowed down for it
const PED_FIELDS = ["x", "z", "y", "lastStepX", "lastStepZ", "gaitSpeed", "gaitPhase", "goal", "reactT", "reactPose", "reactHeading", "door", "activity", "gone", "dayPath", "brace", "stopIdx", "planAfter", "fall", "partner", "leader", "impact", "fallT", "corner", "nextH", "latT", "doorWalkT", "sceneT", "react", "park", "umb", "timer", "thenFlee", "scenePose", "phoneT", "hp", "bus", "wound", "sceneZ", "sceneX", "rig", "plat", "panicked", "medicFall", "fleeSp", "fled", "doorT", "deadT", "dead", "crossT", "crossProg", "crossCool", "boardT", "boardDelay", "awayFrom", "sheltered", "shelterUntil", "outT", "latAt", "job", "hurryUntil", "fleeTurn", "cross", "cdz", "cdx", "callAfter", "briskUntil", "boardTo", "boardSide", "boardId", "awaySince", "speedNow", "pose", "_rk", "_busChk", "kerbT"];
const shapePed = p => { for (const k of PED_FIELDS) if (!(k in p)) p[k] = undefined; return p; };
export class Peds {
  constructor(G) {
    this.G = G; this.net = G.net; this.list = []; this.nextId = 1;
    this.rand = mulberry(99);
    this.tmp = [0, 0, 0, 0, 0];
    this.timer = 0;
    this.walkEdges = null;
    this.residents=new Map();
    this.events = [];
    this.graph = G.walkGraph = new WalkGraph(G.net);
    G.events.on('horn', e => this.horn(e));
    G.events.on('vehicleSweep', e => this.sweep(e));
    G.events.on('impact', e => this.disturb(e.x, e.z, 45, 'crash'));
    G.events.on('noise', e => this.disturb(e.x, e.z, e.r || 30, e.kind));
  }
  // footfall by place / time / weather: how many people are about, on the scale the wildlife reads (wildlifeSpecies
  // busyFactor: a quiet close at night ~0.2, a Woodley street at 13:00 on a weekday ~38, Broad Street on a Saturday
  // afternoon ~300)
  busy(x, z) {
    const G = this.G, hr = G.world.hours(), dow = new Date(G.world.time * 1000).getDay();
    return (110 * footfall('local', dow, hr) + coreAt(x, z) * 300 * footfall('centre', dow, hr)) * (1 - Math.max(G.world.cur.rain, (G.world.cur.snow || 0) * 0.7, (G.world.cur.bolt || 0)) * 0.55);
  }
  // how many pedestrians to keep about you. streets (0..1): how built-up the place is, from the walkable streets and
  // paths around it (1 in any town or suburb; open country ~0.15), so a few country lanes aren't crowded like a high
  // street. e.g. Broad Street on a Saturday at 14:00 -> ~500 (the preset caps it: 110 / 190 / 280); a Woodley street
  // at 13:00 on a weekday -> ~80, at 16:00 ~140; and in a town never fewer than a couple of dozen about, even in the
  // small hours (v0.41.1: about twice as many again, so a town feels lived in)
  density(x, z, streets = 1) {
    const G = this.G, hr = G.world.hours(), dow = new Date(G.world.time * 1000).getDay();
    const wet = 1 - G.world.cur.rain * 0.55;
    return Math.max(22 * streets, (230 * streets * footfall('local', dow, hr) + coreAt(x, z) * 520 * footfall('centre', dow, hr)) * wet);
  }
  pickWalkEdge(focus) {
    // collect walkable edges in range (and, among them, the paths through parks, pitches and churchyards)
    const net = this.net, out = [], park = this._parkEdges = [], seenE = new Set();
    for (let cx = Math.floor((focus.x - R) / 50); cx <= Math.floor((focus.x + R) / 50); cx++)
      for (let cz = Math.floor((focus.z - R) / 50); cz <= Math.floor((focus.z + R) / 50); cz++) {
        const l = net.grid.get(cx * 65536 + cz); if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          const e = l[k]; if (!net.walkable(e)) continue;
          if (this.graph && this.graph.hasMappedSidewalk(e)) continue;     // the mapped footway alongside is used instead
          if (!seenE.has(e)) { seenE.add(e); if (net.walkCls.has(net.cls[e])) { const t = net.at(e * 2, net.len[e] / 2, this.tmp), c = this.G.tiles.landcover(t[0], t[2]); if (c === 7 || c === 13 || c === 16) park.push(e); } }
          out.push(e); if (net.cls[e] === this._pedCls) out.push(e, e);     // pedestrianised streets are busier
        }
      }
    return out;
  }
  // more people out than the place and hour call for (evening coming on, or somewhere quieter): a few at a time go
  // indoors. Out of sight and not close by, they're simply gone; in view, they walk in at a door near them. Only
  // ordinary passers-by going about their day: nobody hurt, fleeing, queueing, at an incident, in uniform or with
  // company (a pair or a group keeps together)
  thin(focus, info, surplus) {
    const L = this.list; if (surplus <= 0 || !L.length) return;
    let n = Math.min(surplus, 3);
    for (let k = 0, kn = Math.min(L.length, 40); k < kn && n > 0; k++) {   // (a few dozen looked at per tick, in turn)
      const p = L[this._thinAt = ((this._thinAt || 0) + 1) % L.length];
      if (p.gone || p.dead || p.officer || p.hiVis || p.carried || p.awaitingMedic || p.medicFall || p.impact || p.react || p.reactT > 0 || p.wound) continue;
      if ((p.leader && !p.leader.gone) || (p.partner && !p.partner.gone) || !String(p.id).startsWith('p')) continue;
      if (!(p.mode === 'walk' || (p.mode === 'scene' && p.activity))) continue;
      if (Math.hypot(p.x - focus.x, p.z - focus.z) > 30 && !this.seen(p, focus)) { p.gone = true; n--; continue; }
      if (p.goal?.kind === 'door' || p.goal?.kind === 'away') continue;   // (already on their way)
      // in view: in at a door near them, or with none about, off away from you (and gone once out of sight)
      const D = this.doorsNear(p.x, p.z, 80);
      p.mode = 'walk'; p.dayPath = null; p.leader = null; p.partner = null; n--;
      if (D.length) { const door = D[Math.floor(this.rand() * D.length)]; p.goal = { kind: 'door', x: door.x, z: door.z }; }
      else { const a = Math.atan2(p.z - focus.z, p.x - focus.x); p.goal = { kind: 'away', x: focus.x + Math.cos(a) * (KILL + 60), z: focus.z + Math.sin(a) * (KILL + 60) }; }
    }
  }
  // could you see this person now: in view, and near enough to be drawn (people further off than the preset's
  // draw distance for people aren't drawn at all, so taking them away can't be seen)
  seen(p, focus) { return Math.hypot(p.x - focus.x, p.z - focus.z) < (this.G.budget?.peopleDist || 170) + 14 && this.info.visible(p.x, p.y + 1, p.z, 2.0); }
  side(e) { return this.net.walkCls.has(this.net.cls[e]) ? 0 : 1; }
  get _pedCls() { return this.__pc ?? (this.__pc = this.net.classes.indexOf('pedestrian')); }
  // true when (x, z) lies on a drivable carriageway (landcover === 1)
  isRoad(x, z) { return this.G.tiles?.landcover?.(x, z) === 1; }
  // geometric + landcover carriageway check so NPCs never spawn on road centrelines or wide junction mouths even before tile landcover decodes
  onCarriageway(x, z) {
    if (this.isRoad(x, z)) return true;
    const hit = this.net.nearest(x, z, 10, this._driveF ||= (e => !!(this.net.flags[e] & F_DRIVE)));
    return !!(hit && hit.d < this.net.width[hit.e] * 0.5 + 0.22);
  }
  // (v1.7.13) a person's whole body, not just their middle, clear of every building and wall at (x, z)
  bodyOK(x, z, r = 0.32) { const T = this.G.tiles; return T?.bodyClear ? T.bodyClear(x, z, r) : !T?.insideBuilding?.(x, z); }
  // true when (x, z) is carriageway (1) or water (4)
  isBlockedGround(x, z) { const c = this.G.tiles?.landcover?.(x, z); return c === 1 || c === 4; }
  // the way out of the road from (x, z): the unit normal off the nearest drivable link, towards its nearer side
  kerbOut(x, z, sideSign = 1) {
    const net = this.net, hit = net.nearest(x, z, 18, this._driveF ||= (e => !!(this.net.flags[e] & F_DRIVE)));
    if (!hit) return null;
    const vx = x - hit.x, vz = z - hit.z, d = Math.hypot(vx, vz);
    return d > 0.05 ? { nx: vx / d, nz: vz / d, hit, d } : { nx: hit.dz * (sideSign || 1), nz: -hit.dx * (sideSign || 1), hit, d };
  }
  // Gently pull any normal walking/idle pedestrian who strayed onto carriageway asphalt back onto the pavement kerb
  keepOffRoad(p) {
    if (!this.onCarriageway(p.x, p.z)) return false;
    const net = this.net;
    const hit = net.nearest(p.x, p.z, 18, this._driveF ||= (e => !!(this.net.flags[e] & F_DRIVE)));
    if (!hit) return false;
    const minOff = net.width[hit.e] * 0.5 + 0.72;
    const vx = p.x - hit.x, vz = p.z - hit.z;
    const d = Math.hypot(vx, vz);
    let nx, nz;
    if (d > 0.05) { nx = vx / d; nz = vz / d; }
    else { nx = hit.dz * (p.sideSign || 1); nz = -hit.dx * (p.sideSign || 1); }
    // (v1.6.4) the near kerb walled off (a building, a railing's ground, water): the far one, then a little further
    // out on either: before, nothing was found and they stood in the road for good
    let tx = hit.x + nx * minOff, tz = hit.z + nz * minOff;
    const ok = (x, z) => !this.G.tiles?.insideBuilding?.(x, z) && !this.isBlockedGround(x, z);
    if (!ok(tx, tz)) {
      const alt = [[1, 0.8], [-1, 0], [-1, 0.8], [1, 1.8], [-1, 1.8]].find(([sg, ex]) => ok(hit.x + nx * sg * (minOff + ex), hit.z + nz * sg * (minOff + ex)));
      if (alt) { tx = hit.x + nx * alt[0] * (minOff + alt[1]); tz = hit.z + nz * alt[0] * (minOff + alt[1]); }
    }
    if (ok(tx, tz)) {
      // (v1.2.9) a step towards the kerb, not a jump to it: put straight there, someone a metre out was snapped a
      // metre sideways, and the walk (easing back to its line) took them out again, so they jittered at the kerb
      const mx = tx - p.x, mz = tz - p.z, md = Math.hypot(mx, mz), k = md > 0.22 ? 0.22 / md : 1;
      p.x += mx * k; p.z += mz * k;
      const up = p.wallE === (p.h >> 1) ? Math.min(0.58, Math.max(0, p.wallCap)) : 0.58;
      p.lat01 = Math.max(p.lat01 ?? 0.5, up);
      p.latT = Math.max(p.latT ?? p.lat01, up);
      return true;
    }
    return false;
  }
  // Spawn-safety guard: never pop NPCs into view, inside the speed-scaled safety bubble, in the forward camera cone, or on a road/water
  spawnSafe(x, y, z, focus, info, allowVisibleStartup = false) {
    if (this.isBlockedGround(x, z) || this.onCarriageway(x, z)) return false;
    if (this.G.tiles?.insideBuilding?.(x, z)) return false;
    const dx = x - focus.x, dz = z - focus.z, d = Math.hypot(dx, dz);
    if (d > R) return false;
    if (!allowVisibleStartup) {
      const sp = info?.speed ?? Math.hypot(info?.vx || 0, info?.vz || 0);
      const minDist = Math.max(38, sp * 2.5);
      if (d < minDist) return false;
      if (info && (info.fx || info.fz)) {
        const camDot = (dx * info.fx + dz * info.fz) / Math.max(1, d);
        if (camDot > 0.42 && d < Math.max(96, sp * 4.4)) return false;
      }
      if (info?.visible && info.visible(x, y + 1, z, 2.5) && d < (this.G.budget?.peopleDist || 170) + 18) return false;
    } else if (d < 32) {
      return false;
    }
    return true;
  }
  // how far from the street's centre line someone walks: comfortably back from the kerb on pavements
  // (0.48 m kerb margin keeps shoulders/feet strictly off the tarmac while still spreading naturally across the pavement)
  latOff(p, e) {
    const net = this.net, f = p.lat01 ?? (p.lane + 0.5);
    if (this.side(e)) return net.width[e] / 2 + 0.42 + f * Math.max(0.5, this.paveW(e) - 0.74);
    return (f - 0.5) * Math.max(0.3, net.width[e] - 0.9);
  }
  latSpan(e) { return this.side(e) ? Math.max(0.5, this.paveW(e) - 0.74) : Math.max(0.3, this.net.width[e] - 0.9); }
  paveW(e) { const W = this._pw ||= this.net.classes.map(c => /^(primary|secondary|trunk)$/.test(c) ? 2.6 : 2.0); return W[this.net.cls[e]]; }
  // a walking pace: most 1.15-1.55 m/s, some slower (the elderly, a stroll), some brisk
  walkSpeed() { const r = this.rand(); return r < 0.1 ? 0.85 + this.rand() * 0.2 : r < 0.88 ? 1.15 + this.rand() * 0.4 : 1.55 + this.rand() * 0.3; }
  pos(p) {
    const net = this.net, t = net.at(p.h, p.s, this.tmp), e = p.h >> 1;
    const off = this.latOff(p, e);
    const ox = t[4] * off * p.sideSign, oz = -t[3] * off * p.sideSign;
    // (one scratch array: every caller unpacks it at once; a new one per person per frame was garbage)
    const o = this._pa ||= [0, 0, 0, 0]; o[0] = t[0] + ox; o[1] = t[2] + oz; o[2] = t[3]; o[3] = t[4];
    return o;
  }
  spawn(focus, info, startup = false) {
    const edges = this._edges; if (!edges || !edges.length) return;
    const net = this.net;
    const e1 = edges[Math.floor(this.rand() * edges.length)], e2 = edges[Math.floor(this.rand() * edges.length)];
    const dE = e => { const a = net.ea[e], N = net.nodes; return Math.hypot(N[a * 3] - focus.x, N[a * 3 + 2] - focus.z); };
    const e = dE(e1) <= dE(e2) ? e1 : e2;
    if (!net.walkable(e)) return;
    const h = e * 2 + (this.rand() < 0.5 ? 1 : 0);
    const s = this.rand() * net.len[e];
    const p = { id: 'p' + this.nextId++, h, s, sideSign: this.rand() < 0.5 ? 1 : -1, lane: this.rand() * 0.8 - 0.4, lat01: 0.1 + this.rand() * 0.8, look: People.randomLook(this.rand),
      speed: this.walkSpeed(), mode: 'walk', t: 0, phase: this.rand() * 6, heading: 0, y: 0, visible: true, alpha: 0 };
    shapePed(p);
    if (!net.pav[e] && !net.walkCls.has(net.cls[e])) return;
    const [x, z, dx, dz] = this.pos(p);
    const gy = this.G.tiles.ground(x, z); if (gy == null) return;
    if (!this.spawnSafe(x, gy, z, focus, info, startup)) return;
    p.x = x; p.z = z; p.lastStepX = x; p.lastStepZ = z;
    p.heading = Math.atan2(dz, dx);
    p.gaitSpeed = p.speed; p.gaitPhase = p.phase;
    p.y = gy;
    this.list.push(p);
    // in a park, some are already out on the grass (or on a bench)
    if (net.walkCls.has(net.cls[e]) && this._parkEdges?.includes(e) && this.rand() < 0.45) { p.activity = this.rand() < 0.15 ? 'Out for a run' : 'In the park'; this.startPark(p); return p; }
    // purposeful routines: pairs walking together, brief pavement conversations, or immediate real destinations
    const r = this.rand();
    if (r < 0.08 && this.list.length < 260) {
      this.planDay(p);
      const q = { ...p, id: 'p' + this.nextId++, look: People.randomLook(this.rand), lane: p.lane + 0.5, leader: p, phase: p.phase + 1 };
      this.list.push(q);
    } else if (r < 0.14) {
      const qx = p.x + Math.cos(p.heading) * 1.05, qz = p.z + Math.sin(p.heading) * 1.05;
      if (!this.isBlockedGround(qx, qz) && !this.G.tiles.insideBuilding(qx, qz)) {
        p.mode = 'talk'; p.timer = 12 + this.rand() * 24; p.activity = 'Chatting with a friend';
        const q = { ...p, id: 'p' + this.nextId++, look: People.randomLook(this.rand), mode: 'talk', partner: p, timer: p.timer, x: qx, z: qz };
        this.list.push(q); p.partner = q;
      } else {
        this.planDay(p);
      }
    } else {
      this.planDay(p);
      if (!p.goal) this.toDoor(p);
    }
    return p;
  }
  toBusStop(p) {
    const stops = this.G.net.busStops;
    const transitSvc = this.G.transit?.services, busSvc = this.G.buses?.servedStops;
    let best = -1, bd = 280;
    for (let i = 0; i < stops.length; i++) {
      if (!(transitSvc?.has(i) || busSvc?.has(i))) continue;
      if ((this.queues?.get(i)?.length || 0) >= 7) continue;
      const d = Math.hypot(stops[i][0] - p.x, stops[i][1] - p.z);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) return;
    if (!this.routeTo(p, stops[best][0], stops[best][1], { kind: 'stop', i: best }, 45)) p.goal = { kind: 'stop', i: best, x: stops[best][0], z: stops[best][1] };
    p.activity = 'Catching a bus';
  }
  // a walking route from where p is to the pavement nearest (x, z): p.dayPath, and p.goal there
  routeTo(p, x, z, goal, snapR = 65) {
    const snap = this.net.nearest(x, z, snapR, e => this.net.walkable(e)); if (!snap) return false;
    const h = snap.e * 2, path = this.net.route(this.net.endNode(p.h), this.net.startNode(h), { walk: true, limit: 2500 });
    if (!path) return false;
    p.dayPath = [...path, h]; p.goal = { ...goal, x: snap.x, z: snap.z };
    return true;
  }
  // the station: the foot of the nearest platform ramp, within 700 m
  toStation(p) {
    const S = this.G.stations; if (!S?.platforms?.length) return false;
    let best = null, bd = 700;
    for (const pl of S.platforms) for (const r of pl.ramps || []) {
      const low = r.ya <= r.yb, foot = low ? r.a : r.b, top = low ? r.b : r.a, d = Math.hypot(foot[0] - p.x, foot[1] - p.z);
      if (d < bd) { bd = d; best = { pl, foot, top }; }
    }
    if (!best || !this.routeTo(p, best.foot[0], best.foot[1], { kind: 'station', pl: best.pl, foot: best.foot, top: best.top }, 60)) return false;
    p.activity = 'Going for a train'; return true;
  }
  // a park, pitch or churchyard path within 700 m
  toPark(p) {
    const E = this._parkEdges; if (!E?.length) return false;
    for (let k = 0; k < 4; k++) {
      const e = E[Math.floor(this.rand() * E.length)], t = this.net.at(e * 2, this.net.len[e] / 2, this.tmp);
      if (Math.hypot(t[0] - p.x, t[2] - p.z) > 700) continue;
      if (this.routeTo(p, t[0], t[2], { kind: 'park' }, 40)) { p.activity = this.rand() < 0.15 ? 'Out for a run' : 'In the park'; return true; }
    }
    return false;
  }
  // ---------------- the station: up the ramp onto the platform, to wait for the train there (stations.js)
  startPlatform(p) {
    const g = p.goal, pl = g.pl, S = this.G.stations; p.goal = null;
    if (!pl?.pts?.length || !S) { this.reattach(p); return; }
    const i = Math.max(0, Math.min(pl.pts.length - 1, Math.floor(pl.pts.length * (0.15 + this.rand() * 0.7)))), spot = S.across(pl, i, 0.4 + this.rand() * 0.4);
    p.mode = 'toPlatform'; p.plat = { pl, i, k: 0, path: [[g.foot[0], g.foot[1]], [g.top[0], g.top[1]], [spot[0], spot[2]]] };
  }
  toPlatformStep(p, dt) {
    const P = p.plat; if (!P) { p.mode = 'walk'; return; }
    const [tx, tz] = P.path[P.k], dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.4) {
      if (++P.k < P.path.length) return;
      // on the platform: one of the people waiting there now (stations.js puts them on the next train)
      const q = P.pl.pts[P.i];
      (P.pl.people ||= []).push({ id: 'rail-' + p.id, x: p.x, y: p.y, z: p.z, heading: Math.atan2(-q.nz * P.pl.side, -q.nx * P.pl.side) + (this.rand() - 0.5) * 0.8,
        look: p.look, visible: true, speed: 0, t: 0, phase: p.phase, pose: this.rand() < 0.3 ? 'phone' : 'idle' });
      if (P.pl.served) { const last = P.pl.people.at(-1); last.board = this.G.stations.nearestDoor(P.pl, last.x, last.z); last.delay = 0.3; }
      p.gone = true; p.visible = false; p.plat = null; return;
    }
    const st = Math.min(d, p.speed * dt); p.x += dx / d * st; p.z += dz / d * st;
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 8)); p.speedNow = p.speed; p.pose = 'walk'; p.phase = (p.phase + p.speed * dt * 3.6) % 6.283;
    this.ground(p);
  }
  // someone off a train (stations.js) now on foot in the street
  adopt(a) {
    const p = { id: 'p' + this.nextId++, h: 0, s: 0, sideSign: 1, lane: 0, lat01: 0.5, look: a.look, speed: this.walkSpeed(), mode: 'walk', t: 0, phase: a.phase || 0,
      heading: a.heading || 0, x: a.x, y: a.y, z: a.z, visible: true, alpha: 1 };
    shapePed(p);
    this.list.push(p); this.reattach(p);
    return p;
  }
  // ---------------- parks: wandering the grass, a sit on a bench, a jog round
  startPark(p) {
    p.mode = 'park'; p.dayPath = null; p.goal = null;
    p.park = { legs: 2 + Math.floor(this.rand() * 5), cx: p.x, cz: p.z, tgt: null, pause: 0, jog: p.activity === 'Out for a run' };
  }
  parkStep(p, dt, rain) {
    const k = p.park; if (!k) { p.mode = 'walk'; return; }
    if (k.pause > 0) {
      k.pause -= dt; p.speedNow = 0; p.pose = k.pose;
      if (k.seat) { p.heading = k.seat.face; p.y = k.seat.y; if (rain > 0.5) k.pause = Math.min(k.pause, 2); }
      else this.ground(p);
      if (k.pause <= 0 && k.seat) { k.seat.ref.taken = Math.max(0, (k.seat.ref.taken || 1) - 1); k.seat = null; }
      return;
    }
    if (!k.tgt) {
      if (k.legs-- <= 0 || rain > 0.6) { this.reattach(p); return; }
      const b = !k.jog && rain < 0.3 && this.rand() < 0.35 ? this.benchNear(p.x, p.z, 35) : null;
      k.tgt = b || this.parkSpot(p.x, p.z, k.cx, k.cz, k.jog ? 60 : 40);
      if (!k.tgt) { this.reattach(p); return; }
    }
    const dx = k.tgt.x - p.x, dz = k.tgt.z - p.z, d = Math.hypot(dx, dz), sp = k.jog ? 2.9 : p.speed * 0.85;
    if (d < 0.3) {
      if (k.tgt.ref && (k.tgt.ref.taken || 0) < 2 && !k.tgt.ref.broken) {
        // sat on the bench: the body's root goes where the crowd renderer's seated pose rests on a 0.45 m seat
        k.seat = { ...k.tgt, y: (this.G.tiles.ground(p.x, p.z) ?? p.y) + 0.445 + 0.55 - 0.87 * (p.look?.h || 1) };
        k.tgt.ref.taken = (k.tgt.ref.taken || 0) + 1; k.pause = 25 + this.rand() * 70; k.pose = 'seated';
      } else { k.pause = k.jog ? (this.rand() < 0.25 ? 4 + this.rand() * 6 : 0.01) : 3 + this.rand() * 18; k.pose = !k.jog && this.rand() < 0.3 ? 'phone' : 'idle'; }
      k.tgt = null; return;
    }
    const st = Math.min(d, sp * dt); p.x += dx / d * st; p.z += dz / d * st;
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 6));
    p.speedNow = sp; p.phase = (p.phase + sp * dt * 3.6) % 6.283; p.pose = p.umb === 1 && !k.jog ? 'umbrella' : 'walk';
    this.ground(p);
  }
  // somewhere on the grass within r of the park visit's centre, reached in a straight line over grass, paths or pitch
  parkSpot(x, z, cx, cz, r) {
    const ok = c => c === 0 || c === 7 || c === 10 || c === 13 || c === 16;
    for (let k = 0; k < 10; k++) {
      const a = this.rand() * 6.283, d = 6 + this.rand() * r, tx = cx + Math.cos(a) * d, tz = cz + Math.sin(a) * d;
      let good = true;
      for (let q = 1; q <= 6 && good; q++) { const f = q / 6; if (!ok(this.G.tiles.landcover(x + (tx - x) * f, z + (tz - z) * f))) good = false; }
      if (good && !this.G.tiles.insideBuilding(tx, tz)) return { x: tx, z: tz };
    }
    return null;
  }
  // a free bench near (x, z) (benches are street furniture, breakables.js): a seat on it, facing out
  benchNear(x, z, r) {
    const out = this._bq ||= []; out.length = 0;
    this.G.breakables?.gather?.(x, z, this.G.tiles.ground(x, z) ?? 0, r, out);
    let best = null, bd = r;
    for (const c of out) {
      const b = c.b; if (!b || b.kind !== 4 || b.broken || (b.taken || 0) >= 2) continue;
      const mx = (b.ax + b.bx) / 2, mz = (b.az + b.bz) / 2, d = Math.hypot(mx - x, mz - z); if (d >= bd) continue;
      const a = Math.atan2(b.bz - b.az, b.bx - b.ax), fx = -Math.sin(a), fz = Math.cos(a), along = (b.taken ? 0.38 : -0.38);
      best = { x: mx + fx * 0.12 + Math.cos(a) * along, z: mz + fz * 0.12 + Math.sin(a) * along, face: Math.atan2(fz, fx), ref: b }; bd = d;
    }
    return best;
  }
  // back onto the nearest pavement or path from wherever p got to (after a run from gunfire, a park visit, getting off
  // a train), heading on away from p.awayFrom if there's one, the day's plan started afresh
  reattach(p) {
    const net = this.net, hit = net.nearest(p.x, p.z, 70, e => net.walkable(e) && !this.graph.hasMappedSidewalk(e));
    this.queueRemove(p); p.stopIdx = null; p.park = null; p.leader = null; p.partner = null; p.corner = null; p.nextH = null; p.dayPath = null; p.goal = null;
    if (!hit) { p.mode = 'walk'; p.gone = !this.seen(p, this.focus || p); return; }
    let fwd = true;
    if (p.awayFrom) { const ax = p.x - p.awayFrom.x, az = p.z - p.awayFrom.z; fwd = ax * hit.dx + az * hit.dz >= 0; }
    else fwd = this.rand() < 0.5;
    p.h = hit.e * 2 + (fwd ? 0 : 1); p.s = fwd ? hit.s : net.len[hit.e] - hit.s;
    p.sideSign = (hit.side >= 0 ? 1 : -1) * (fwd ? 1 : -1); p.lat01 = 0.25 + this.rand() * 0.55; p.latT = p.lat01;
    const [tx, tz] = this.pos(p);
    if (Math.hypot(tx - p.x, tz - p.z) < 1.2 || this.isRoad((p.x + tx) * 0.5, (p.z + tz) * 0.5)) {
      p.mode = 'walk'; p.door = null;
    } else {
      p.mode = 'fromDoor'; p.door = { x: tx, z: tz }; p.doorWalkT = 0;
    }
    p.planAfter = p.t + 20 + this.rand() * 30; p.awayFrom = null;
  }
  update(dt, focus, info) {
    const G = this.G, net = this.net; this.info = info; this.focus = focus;
    R = Math.min(190, (G.budget?.peopleDist || 170) + 30); KILL = R + 50;
    this.timer -= dt;
    if (!this._ef || Math.hypot(this._ef.x - focus.x, this._ef.z - focus.z) > 40) {
      this._edges = this.pickWalkEdge(focus); this._ef = { x: focus.x, z: focus.z };
      // how built-up it is here: the walkable streets in range, as if within 190 m (town centres ~1300, suburbs
      // 600-1200, villages 200-950, hamlets and open country 0-250)
      const n = this._edges.length * (190 / R) ** 2;
      this.streets = Math.min(1, Math.max(0.15, (n - 100) / 500));
    }
    if (this.timer <= 0 && !this.hold) {   // (a race on: nobody about till it's over, racing.js)
      this.timer = 0.3;
      this.panicSpread();
      const target = Math.round(CROWD * Math.min(G.budget?.people || 170, this.density(focus.x, focus.z, this.streets ?? 1)) * (this.raceScale ?? 1) * (this.loadScale ?? 1));   // (v1.7.4 loadScale: loadGov.js)   // (v1.4.3 raceScale: a race with a few people about, racing.js)
      const startup = !!G.loading?.active && this.list.length < 18;
      for(const [id,p] of this.residents){
        if(this.list.length>=target)break;
        if(this.G.tiles.terrain(p.x,p.z)==null || !this.spawnSafe(p.x, p.y, p.z, focus, info, false))continue;
        p.t+=Math.max(0,G.time-p.awaySince);p.planAfter=0;p.mode='walk';p.goal=null;
        this.list.push(p);this.residents.delete(id);
      }
      const tries = this.list.length < target * 0.6 ? 7 : 3;
      if (this.list.length < target) for (let i = 0; i < tries; i++) { if (this.rand() < 0.22) this.spawnAtDoor(focus, info); else this.spawn(focus, info, startup); }
      else this.thin(focus, info, this.list.length - Math.ceil(target * 1.1) - 3);
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i];
        const d = Math.hypot(p.x - focus.x, p.z - focus.z);
        if ((!p.officer && !p.carried && !p.awaitingMedic && d > KILL && !this.seen(p, focus)) || p.gone) { this.list.splice(i, 1); this.queueRemove(p);
          if(!p.gone && !p.dead && p.job && !p.officer){
            p.awaySince=G.time;p.leader=null;p.partner=null;p.stopIdx=null;
            this.residents.set(p.id,p);
            if(this.residents.size>400)this.residents.delete(this.residents.keys().next().value);
          } }
      }
    }
    const rain = G.world.cur.rain;
    for (const p of this.list) {
      // (v0.90) about a third of the people out walking are drawn up close by a rigged figure (riggedPeople.js), so
      // the street near you walks, runs and sits with real animation; dressed from their own look (no citizen texture)
      if (p._rk == null) { p._rk = 1; if (p.officer && !p.carried) p.rig = this.rand() < 0.5 ? 'officer' : 'officer2'; else if (p.look && !p.officer && !p.hiVis && !p.look.work && !p.carried && this.rand() < 0.35) { { const r = this.rand(); p.rig = p.look.female ? (r < 0.2 ? 'sophia' : r < 0.4 ? 'lace' : 'woman') : (r < 0.17 ? 'builder' : 'casual'); } p.look.citizen = null; } }
      p.lastStepX = p.x; p.lastStepZ = p.z;
      p.t += dt;
      if (p.alpha < 1) p.alpha = Math.min(1, p.alpha + dt);
      if (p.carried) continue;   // on a stretcher: the paramedics move them (emergency.js)
      if (p.mode === 'inCar') { this.inCarStep(p, dt); continue; }   // (v0.90) still in the seat of a crashed car
      if (p.impact) { this.updateImpact(p, dt); continue; }
      if (p.mode === 'fight' && p.fight) continue;   // (v0.91) squared up to Cal: brawl.js moves them
      // hurt and waiting for the ambulance (a crash, knocked down): lying on the ground until the paramedics come;
      // if none can, they get up again slowly in the end
      if (p.awaitingMedic) { p.pose = 'brace'; p.brace = 0.5; p.speedNow = 0; p.medicFall = true; p.fall = Math.min(0.999, (p.fall || 0) + dt * 0.9); continue; }
      if (p.medicFall) { p.fall = Math.max(0, p.fall - dt * 0.7); p.pose = 'brace'; p.speedNow = 0; if (p.fall > 0) continue; p.medicFall = false; p.brace = 0; }
      if ((p.lostLimbs & 12) && !p.dead) {
        // (v1.6.3) not for ever: a leg gone, they bleed out within a quarter of a minute, face down where they've
        // dragged themselves (the reaction set to its settled end, so there's no getting up to fall again)
        p.crawlT = (p.crawlT || 0) + dt; p.crawlLife ??= 9 + Math.random() * 9;
        if (p.crawlT > p.crawlLife) {
          p.crawling = false; p.hp = 0;
          this.hurt(p, p.heading, 'shot', 999, { lethal: true, zone: 'torso', how: 'bled' });
          if (p.react) Object.assign(p.react, { t: 2, dir: p.heading, back: -1, fallTurn: 0, stumble: false, twitch: false, style: 'knees' });
          p.impact = null; p.fall = 1; p.fallT = 0;
          continue;
        }
        p.crawling = true;
        p.heading = p.escapeYaw; p.pose = 'idle'; p.reactT = 0;
        p.phase = ((p.phase || 0) + dt * 4.8) % (Math.PI * 2);
        const speed = 0.18 + 0.25 * Math.max(0, Math.sin(p.phase));
        const nx = p.x + Math.cos(p.heading) * speed * dt, nz = p.z + Math.sin(p.heading) * speed * dt;
        const y = G.tiles.ground(nx, nz, p.y + 0.3);
        p.speedNow = 0;
        // (blocked: turn and try another way. Stuck a while in every direction is a stale height: settle them on the
        // ground where they are. Already over the edge of a building's footprint, they may drag themselves out of it)
        if (p.crawlStuck > 1.5) { const y0 = G.tiles.ground(p.x, p.z, p.y + 0.6); if (y0 != null) p.y = y0; p.crawlStuck = 0; }
        if (y != null && Math.abs(y - p.y) < 0.3 && (!G.tiles.insideBuilding(nx, nz, y + 0.25) || G.tiles.insideBuilding(p.x, p.z, p.y + 0.25))) {
          p.x = nx; p.z = nz; p.y = y; p.speedNow = speed;
        } else { p.escapeYaw += dt * 2; p.crawlStuck = (p.crawlStuck || 0) + dt; }
        continue;
      }
      if (p.wound) { p.wound.t += dt; if (p.wound.t > p.wound.life) p.wound = null; }
      if (p.reactT > 0) {
        // running off (a wound to the leg makes it a limp, one to the body a hunched jog), each at their own pace:
        // most sprint, the slow walkers can only manage a trot
        const sp = p.wound?.zone === 'leg' ? 1.5 : p.wound ? 2.6 : (p.fleeSp ||= p.speed < 1.05 ? 2.3 + this.rand() * 0.5 : 3.3 + this.rand() * 1.4);
        // (heading holds the way to the threat; a 'flee' figure is drawn turned round from it, humans.js and riggedPeople.js)
        p.reactT -= dt; p.heading = lerpAngle(p.heading, p.reactHeading, dt * 6); p.pose = p.reactPose; p.speedNow = p.reactPose === 'flee' ? sp : 0;
        if (p.reactT <= 0 && p.thenFlee) { p.thenFlee = false; p.brace=0; p.reactPose = 'flee'; p.reactT = 5 + this.rand() * 3; }
        // (v1.6.4) nobody stands about in the road: someone stopped to point or ring it in on the carriageway (say
        // caught mid-crossing) hurries to the kerb first, and anyone running for it there makes for the nearer kerb
        if (!p.story && (p.kerbT = (p.kerbT ?? 0) - dt) <= 0 && p.reactPose !== 'hands' && p.reactPose !== 'brace') {   // (a story runner, episodes.js, keeps his own line)
          p.kerbT = 0.35;
          const k = this.onCarriageway(p.x, p.z) ? this.kerbOut(p.x, p.z, p.sideSign) : null;
          if (k) {
            if (p.reactPose !== 'flee') { if (p.reactPose === 'phone') p.callAfter = true; p.reactPose = 'flee'; p.reactT = Math.max(p.reactT, 1.4); }
            // (v1.7.13) out by whichever kerb they're already running for: the nearer one turned someone halfway over
            // back round, and at the crown of the road (where the nearer kerb swaps) they ran to and fro on the spot
            const along = Math.cos(p.reactHeading + Math.PI) * k.nx + Math.sin(p.reactHeading + Math.PI) * k.nz;
            const sg = along < -0.2 ? -1 : 1;
            if (Math.abs(along) < 0.5 || along < -0.2) p.reactHeading = Math.atan2(-k.nz * sg, -k.nx * sg) + (p.fleeTurn || 0) * 0.35 * sg;
          }
        }
        if (p.reactPose === 'flee') {
          p.fled = true; p.phase = (p.phase + dt * sp * 2.85) % 6.283;
          const nx = p.x + Math.cos(p.reactHeading + Math.PI) * sp * dt, nz = p.z + Math.sin(p.reactHeading + Math.PI) * sp * dt;
          if (this.G.tiles.insideBuilding(nx,nz) || (!this.bodyOK(nx,nz) && this.bodyOK(p.x,p.z))) {
            const sign=p.fleeTurn ||= this.rand()<.5?1:-1;
            let moved=false;
            for(const turn of [.68,-.68,1.35,-1.35,2.1,-2.1]){
              const angle=p.reactHeading+turn*sign, dx=-Math.cos(angle), dz=-Math.sin(angle);
              if(!this.bodyOK(p.x+dx*.55,p.z+dz*.55)||this.G.tiles.insideBuilding(p.x+dx*.55,p.z+dz*.55))continue;
              p.reactHeading=angle; p.x+=dx*sp*dt; p.z+=dz*sp*dt; moved=true; break;
            }
            if(!moved){p.speedNow=0; p.reactHeading+=sign*dt*4;}
          } else {p.x=nx;p.z=nz;}
        }
        this.ground(p);
        // the run's over: on from wherever they got to (not back to the spot on the pavement they ran from); some
        // go straight indoors, and the one who's calling it in does so now
        if (p.reactT <= 0 && p.fled) {
          p.fled = false; p.fleeSp = 0; p.awayFrom = { x: p.x + Math.cos(p.reactHeading) * 10, z: p.z + Math.sin(p.reactHeading) * 10 };
          this.reattach(p); p.briskUntil = p.t + 25;
          if (p.callAfter) { p.callAfter = false; p.phoneT = 9; }
          else if (this.rand() < 0.35) { const D = this.doorsNear(p.x, p.z, 40); if (D.length) { const d0 = D.reduce((a, b) => Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b); p.goal = { kind: 'door', x: d0.x, z: d0.z }; } }
        }
        continue;
      }
      if (p.phoneT > 0) {
        // (v1.6.4) not stood in the road on the phone: off to the kerb first, the call after
        if ((p.kerbT = (p.kerbT ?? 0) - dt) <= 0) { p.kerbT = 0.5; if (this.onCarriageway(p.x, p.z)) { const k = this.kerbOut(p.x, p.z, p.sideSign); if (k) { p.reactPose = 'flee'; p.reactT = 1.6; p.reactHeading = Math.atan2(-k.nz, -k.nx); p.callAfter = true; p.phoneT = 0; p.fleeSp = 2.4; continue; } } }
        p.phoneT -= dt; p.pose = 'phone'; p.speedNow = 0; continue;
      }
      if(p.mode==='greeting'){
        p.timer-=dt;p.speedNow=0;p.pose='talk';
        if(p.partner)p.heading=Math.atan2(p.partner.z-p.z,p.partner.x-p.x);
        if(p.timer<=0||p.partner?.gone){p.mode='walk';p.partner=null;}
        continue;
      }
      if (p.mode === 'talk') { this.talk(p, dt); continue; }
      if (p.mode === 'park') { this.parkStep(p, dt, rain); continue; }
      if (p.mode === 'boarding') { this.boardWalk(p, dt); continue; }
      if (p.mode === 'toPlatform') { this.toPlatformStep(p, dt); continue; }
      if (p.mode === 'queue') { this.queue(p, dt); continue; }
      if (p.mode === 'shelter') { if (rain < 0.15 || p.t > p.shelterUntil) p.mode = 'walk'; p.pose = 'idle'; p.speedNow = 0; continue; }
      if (p.mode === 'cross') { this.cross(p, dt); continue; }
      if (p.mode === 'waitCross') { this.waitCross(p, dt); continue; }
      if (p.mode === 'scene') { this.atScene(p, dt); continue; }
      if (p.mode === 'board') { this.boardStep(p, dt); continue; }
      if (p.mode === 'chase') continue;    // moved by police.js (foot chase)
      if (p.mode === 'toDoor' || p.mode === 'atDoor' || p.mode === 'fromDoor' || p.mode === 'link') { this.doorWalk(p, dt); continue; }
      if (p.corner) { this.corner(p, dt, rain); continue; }
      if (p.leader && !p.leader.gone && p.leader.mode === 'walk') { this.follow(p, dt); continue; }
      if(!p.officer && p.id.startsWith('p') && !p.goal && !(p.planAfter>p.t)){
        this.planDay(p);p.planAfter=p.t+25;
      }
      this.walk(p, dt, rain);
    }
    // Drive the gait smoothly from actual travel without dt-spike or separation jitter.
    const tau = Math.PI * 2;
    const gUp = 1 - Math.exp(-10 * Math.max(dt, 1e-4));
    const gDn = 1 - Math.exp(-14 * Math.max(dt, 1e-4));
    for (const p of this.list) {
      if (p.mode === 'chase') { p.gaitPhase = p.gaitSpeed = undefined; continue; }
      const travel = Math.hypot(p.x - p.lastStepX, p.z - p.lastStepZ);
      const distance = Math.min(travel, dt * 5.2);
      let rawSp = p.impact || !dt ? 0 : distance / dt;
      // Blend toward intended locomotion speed during normal walking so micro-dt wobbles never dip legs to idle
      const wantSp = p.impact || p.fallT > 0 || p.awaitingMedic ? 0 : (p.speedNow ?? 0);
      if (wantSp > 0.25 && rawSp > 0.15) rawSp = rawSp * 0.55 + wantSp * 0.45;
      else if (wantSp === 0 && rawSp < 0.25) rawSp = 0;
      const prevSp = p.gaitSpeed ?? wantSp;
      const sp = p.gaitSpeed = prevSp + (rawSp - prevSp) * (rawSp < prevSp ? gDn : gUp);
      const stride = (p.look?.h || 1) * (1.27 + .25*Math.min(1,sp/1.65) + .76*Math.min(1,Math.max(0,(sp-1.8)/1.5)));
      const nextPh = ((p.gaitPhase ?? p.phase ?? 0) + (distance > .0001 && !p.impact ? distance * tau / stride : 0)) % tau;
      p.gaitPhase = nextPh < 0 ? nextPh + tau : nextPh;
      p.phase = p.gaitPhase;
    }
    // Sort references along the street grid so distant pairs never reach the contact test.
    const ordered = this.separationOrder ||= [];
    ordered.length = this.list.length;
    for (let i = 0; i < ordered.length; i++) ordered[i] = this.list[i];
    ordered.sort(byX);   // (one comparator for good, not a new one each frame)
    const sepK = Math.min(0.38, Math.max(0.06, dt * 5.5));
    for (let i=0; i<ordered.length; i++) {
      const a = ordered[i];
      for (let j=i+1; j<ordered.length; j++) {
        const b=ordered[j], dx=b.x-a.x;
        if (dx>1.8) break;
        const dz=b.z-a.z, d2=dx*dx+dz*dz;
        if (d2 < 3.24 && (a.h >> 1) === (b.h >> 1)) this.giveWay(a, b);
        if (dx>.65) continue;
        if (d2>=.36 || d2<=1e-6 || a.mode==='talk' || b.mode==='talk') continue;
        const d=Math.sqrt(d2), k=(.6-d)*sepK/d;
        const ax = a.x - dx * k, az = a.z - dz * k, bx = b.x + dx * k, bz = b.z + dz * k;
        // Never shove a pedestrian off the kerb onto the carriageway, or into a wall. (v1.7.13) Nor anyone crossing:
        // cross() walks them on a set line and puts them back on it next frame, so a push only made them shudder
        if (a.mode !== 'cross' && !this.isRoad(ax, az) && (this.bodyOK(ax, az) || !this.bodyOK(a.x, a.z))) { a.x = ax; a.z = az; }
        if (b.mode !== 'cross' && !this.isRoad(bx, bz) && (this.bodyOK(bx, bz) || !this.bodyOK(b.x, b.z))) { b.x = bx; b.z = bz; }
      }
    }
    // Safety guard: keep normal non-crossing pedestrians strictly off carriageway asphalt
    // (v0.99: each person checked every fourth frame, a quarter of them a frame: the road search was a pedestrian's
    // biggest cost, and at a walk nobody gets 20 cm off the kerb in that time)
    const ph = (this._kerbPh = ((this._kerbPh || 0) + 1) & 3);
    for (let i = ph; i < this.list.length; i += 4) {
      const p = this.list[i];
      if (p.officer || p.impact || p.carried || p.awaitingMedic || p.reactT > 0 || p.corner) continue;
      if (p.mode === 'walk' || p.mode === 'talk' || p.mode === 'scene' || p.mode === 'park' || p.mode === 'queue') {
        if (this.keepOffRoad(p)) this.ground(p);
      }
    }
  }
  // what someone out and about sets off to do next: by the hour, by chance and by their job, so the people in one
  // street aren't all heading for the same few places: a shop, work, home, a park, a bus stop, the station, or
  // a coastal resort promenade when near the seafront; each by their own walking route
  // two people close on the same pavement or path: someone quicker coming up behind goes round, and two coming
  // towards each other on the same line each keep to their own side
  giveWay(a, b) {
    if (a.mode !== 'walk' || b.mode !== 'walk' || a.corner || b.corner || a.lat01 == null || b.lat01 == null || a.leader || b.leader) return;
    const e = a.h >> 1, side = this.side(e), sa = a.sideSign * ((a.h & 1) ? -1 : 1), sb = b.sideSign * ((b.h & 1) ? -1 : 1);
    if (side && sa !== sb) return;                                     // the far side of the road
    const la = side ? a.lat01 : sa * (a.lat01 - 0.5), lb = side ? b.lat01 : sb * (b.lat01 - 0.5);
    if (Math.abs(la - lb) > 0.3) return;
    const set = (q, sq, l) => { q.latT = Math.min(0.94, Math.max(0.08, side ? l : sq * l + 0.5)); q.latAt = q.t + 4; };
    if (a.h === b.h) {
      const [back, front, lf] = a.s < b.s ? [a, b, lb] : [b, a, la], sk = back === a ? sa : sb;
      if (back.speed > front.speed + 0.05 && Math.abs(front.s - back.s) < 2.5) set(back, sk, lf + ((side ? lf < 0.5 : lf < 0) ? 0.4 : -0.4));
    } else {
      const L = this.net.len[e], bInA = L - b.s;
      if (bInA <= a.s) return;                                          // already past each other
      const dir = la <= lb ? -1 : 1; set(a, sa, la + dir * 0.22); set(b, sb, lb - dir * 0.22);
    }
  }
  planDay(p){
    const hour=this.G.world.hours(), role=p.job ||= ['shop assistant','courier','office worker','barista','student'][Number(p.id.slice(1))%5||0], r=this.rand();
    // Near a coastal resort or seaside restaurant: send locals & visitors toward the promenade
    for (const s of COASTAL_SITES) {
      if (Math.hypot(s.cx - p.x, s.cz - p.z) < 420 && this.rand() < 0.42) {
        if (this.routeTo(p, s.roadX, s.roadZ, { kind: 'routine' }, 90)) {
          p.activity = s.kind === 'hotel' ? 'Visiting ' + s.name : 'Dining at ' + s.name;
          return;
        }
      }
    }
    let kind;
    if(hour<6||hour>=22)kind=r<0.68?'home':r<0.84?'stop':'shop';
    else if((hour>=7&&hour<9.5)||(hour>=16.5&&hour<18.75))kind=r<0.34?'work':r<0.58?'stop':r<0.72?'station':r<0.88?'home':'shop';
    else if(hour>=18.75)kind=r<0.40?'home':r<0.68?'shop':r<0.82?'stop':r<0.92?'park':'station';
    else kind=r<0.34?'shop':r<0.50?'stop':r<0.65?'park':r<0.80?(role==='shop assistant'||role==='barista'?'shop':'work'):r<0.90?'station':'home';
    if(kind==='stop'){this.toBusStop(p);if(p.goal){p.activity='Catching a bus';return;}kind='shop';}
    if(kind==='station'&&this.toStation(p))return;
    if(kind==='park'&&this.toPark(p))return;
    if(kind==='station'||kind==='park')kind='shop';
    const places=[], far=160+this.rand()*480;
    for(const tile of this.G.tiles.tiles.values())for(const site of tile.data?.buildings?.destinations||[]){
      if(site.kind===kind && Math.hypot(site.x-p.x,site.z-p.z)<far)places.push(site);
    }
    for(let attempt=0;attempt<6 && places.length;attempt++){
      const site=(attempt===0 && p[kind+'Site']) || places[Math.floor(this.rand()*places.length)];
      const snap=this.net.nearest(site.x,site.z,65,e=>this.net.walkable(e));
      if(!snap)continue;
      const h=snap.e*2,path=this.net.route(this.net.endNode(p.h),this.net.startNode(h),{walk:true,limit:2500});
      if(!path)continue;
      p[kind+'Site']=site;p.dayPath=[...path,h];p.goal={kind:'routine',x:snap.x,z:snap.z};
      p.activity=kind==='home'?'Heading home':kind==='work'?'Commuting to work':kind==='shop'&&hour>=12&&hour<14?'Lunch & shopping':kind==='shop'?'Shopping':role;
      return;
    }
    // Purposeful fallback: head to a nearby building entrance or bus stop instead of wandering aimlessly
    if (this.toBusStop(p), p.goal) return;
    this.toDoor(p);
    if (p.goal) p.activity = 'Running errands';
    else { p.activity = 'Out for a brisk walk'; p.planAfter = p.t + 35 + this.rand() * 45; }
  }
  ground(p, dt = 0) { const g = this.G.tiles.ground(p.x, p.z, p.y + 0.3); if (g != null) p.y += (g - p.y) * (dt > 0 ? Math.min(1, 1 - Math.exp(-14 * dt)) : 0.5); }
  walk(p, dt, rain) {
    const net = this.net, e = p.h >> 1, L = net.len[e];
    const hurry = rain > 0.3 ? 1.35 : 1;
    if (rain > 0.35 && !p.umb) { p.umb = this.rand() < 0.55 ? 1 : -1; }
    if (rain < 0.15) p.umb = 0;
    // shelter seeking in heavy rain when no umbrella
    if (rain > 0.6 && p.umb === -1 && !p.sheltered && this.G.coverNear) {
      const c = this.G.coverNear(p.x, p.z, 40);
      if (c) { p.goal = { kind: 'shelter', x: c[0], z: c[1] }; p.sheltered = true; }
    }
    // Commuters heading for a bus stop break into a jog when their bus is approaching!
    if (p.goal?.kind === 'stop' && p.goal.i != null && !(p._busChk > p.t)) {
      p._busChk = p.t + 0.8;
      const gd = Math.hypot(p.goal.x - p.x, p.goal.z - p.z);
      if (gd > 6 && gd < 70 && this.G.buses?.approachingStop?.(p.goal.i, 75)) {
        p.hurryUntil = Math.max(p.hurryUntil || 0, p.t + 3.2);
      }
    }
    let sp = p.hurryUntil>p.t ? 3.5 : p.speed*hurry*(p.briskUntil>p.t ? 1.35 : 1);
    // drifting across the pavement now and then, staying comfortably back from the kerb
    if (p.lat01 == null) { p.lat01 = 0.08 + this.rand() * 0.84; p.latT = p.lat01; }
    if (!(p.latAt > p.t)) { p.latAt = p.t + 5 + this.rand() * 15; p.latT = Math.min(0.92, Math.max(0.08, (p.latT ?? p.lat01) + (this.rand() - 0.5) * 0.48)); }
    // (v1.7.13) a building front or wall nearer the kerb than the line they'd walk: kept off it for the rest of the
    // street (p.wallCap, the widest they may go: on a footpath, how far either side of its middle)
    if (p.wallE !== e) p.wallE = -1;
    else if (this.side(e)) p.latT = Math.min(p.latT ?? p.lat01, p.wallCap);
    else p.latT = Math.min(0.5 + p.wallCap, Math.max(0.5 - p.wallCap, p.latT ?? p.lat01));
    { const k = dt * (p.wallT > p.t ? 1.1 : 0.25) / this.latSpan(e); p.lat01 += Math.max(-k, Math.min(k, (p.latT ?? p.lat01) - p.lat01)); }
    // crossings on this edge: maybe cross the road
    const crs = net.crossByEdge.get(e);
    if (crs && !p.crossCool && !this.noCross) for (const c of crs) {
      const cs = (p.h & 1) ? L - c.s : c.s; const d = cs - p.s;
      if (d > 0 && d < sp * dt + 0.05 && (this.rand() < 0.35 || this.wantsOtherSide(p))) { p.mode = 'waitCross'; p.cross = c; p.crossT = 0; this.G.signalsDemand?.(c); return; }
    }
    p.crossCool = Math.max(0, (p.crossCool || 0) - dt);
    p.s += sp * dt;
    // choose the next edge a little before the junction so the corner can be rounded
    const off = this.side(e) ? net.width[e] / 2 + 1.05 : 0, cr = this.side(e) ? Math.min(off + 1.5, L * 0.45) : 0;
    if (p.s >= L - cr && p.nextH == null) p.nextH = this.chooseNext(p);
    if (p.nextH != null && p.nextH.link != null) { if (p.s >= L) { p.mode = 'link'; p.door = { ...p.nextH }; p.nextH = null; } }
    else if (p.nextH != null && cr > 0 && p.s >= L - cr && this.side(p.nextH >> 1) && this.startCorner(p, p.nextH, cr)) { p.nextH = null; return; }
    if (p.s >= L) {
      let next = p.nextH != null && p.nextH.link == null ? p.nextH : this.chooseNext(p); p.nextH = null;
      if (p.goal && p.dayPath?.length && net.startNode(p.dayPath[0]) === net.endNode(p.h)) next = p.dayPath.shift();
      if (next && next.link != null) { p.mode = 'link'; p.door = { ...next }; p.s = L; return; }
      const prevH = p.h;
      p.s = Math.max(0, p.s - L); p.h = next;
      if (!net.walkable(p.h >> 1)) { p.h = prevH ^ 1; p.s = 0; p.sideSign *= -1; }
      else if ((p.h >> 1) === (prevH >> 1)) { p.sideSign *= -1; }
      else if (this.side(p.h >> 1)) {
        // Preserve physical side of the next street so NPCs never cut diagonally across a live junction
        const a = net.at(p.h, Math.min(1, net.len[p.h >> 1]), this.tmp);
        const dotL = (p.x - a[0]) * a[4] + (p.z - a[2]) * (-a[3]);
        if (Math.abs(dotL) > 0.25) p.sideSign = dotL >= 0 ? 1 : -1;
      }
    }
    const [x, z, dx, dz] = this.pos(p);
    const kPos = 1 - Math.exp(-9 * dt), kHd = 1 - Math.exp(-8 * dt);
    const nx = p.x + (x - p.x) * kPos, nz = p.z + (z - p.z) * kPos;
    if (!this.isRoad(nx, nz) || this.isRoad(p.x, p.z)) {
      p.x = nx; p.z = nz;
    } else {
      p.lat01 = Math.min(0.94, (p.lat01 ?? 0.5) + dt * 1.4); p.latT = p.lat01;
      const [x2, z2] = this.pos(p);
      const nx2 = p.x + (x2 - p.x) * kPos, nz2 = p.z + (z2 - p.z) * kPos;
      if (!this.isRoad(nx2, nz2)) { p.x = nx2; p.z = nz2; }
      else { p.x += dx * sp * dt; p.z += dz * sp * dt; }
    }
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), kHd);
    // (v1.7.13) a look a couple of strides ahead along their line, a few times a second: a shopfront, a garden wall
    // or a house built out to the pavement there, and they ease over towards the kerb in good time to pass it, not
    // walk half into it
    if (((p._wk = ((p._wk || 0) + 1) & 3)) === 0) {
      const s0 = p.s; p.s = Math.min(L, s0 + 1.5); const q = this.pos(p), ax = q[0], az = q[1]; p.s = s0;
      if (!this.bodyOK(ax, az) || !this.bodyOK(p.x, p.z)) {
        const side = this.side(e), cur = side ? p.lat01 : Math.abs(p.lat01 - 0.5);
        p.wallCap = Math.max(0, (p.wallE === e ? Math.min(p.wallCap, cur) : cur) - 0.22);
        p.wallE = e; p.wallT = p.t + 1.5; p.latAt = p.t + 4 + this.rand() * 6;
        p.latT = side ? p.wallCap : 0.5 + Math.sign(p.lat01 - 0.5) * p.wallCap;
      }
    }
    this.ground(p, dt);
    p.speedNow = sp; p.phase = (p.phase + sp * dt * 3.6) % (Math.PI * 2);
    p.pose = p.umb === 1 ? 'umbrella' : 'walk';
    if (p.goal) {
      const gd = Math.hypot(p.goal.x - p.x, p.goal.z - p.z);
      if (gd < (p.goal.kind === 'door' ? 14 : 6)) {
        if (p.goal.kind === 'door') { p.mode = 'toDoor'; return; }
        p.dayPath = null;
        if (p.goal.kind === 'park') { p.goal = null; this.startPark(p); return; }
        if (p.goal.kind === 'station') { this.startPlatform(p); return; }
        if(p.goal.kind==='routine'){
          // home, or at work: in at a door (once nobody's looking), not stood about in the street for hours. Out
          // shopping: a look in a window for a bit, and then most go in
          const shopping=p.activity==='Shopping'||(p.activity==='shop assistant'&&this.rand()<0.4);
          if(!shopping||this.rand()<0.55){const D=this.doorsNear(p.x,p.z,45);if(D.length){const door=D[Math.floor(this.rand()*D.length)];p.goal={kind:'door',x:door.x,z:door.z};p.planAfter=p.t+120;return;}}
          const B=this.doorsNear(p.x,p.z,20)[0];
          p.mode='scene';p.sceneT=shopping?6+this.rand()*16:25+this.rand()*45;
          p.scenePose=shopping?'idle':p.job==='courier'?'phone':'talk';
          p.sceneX=B?B.x:p.x+1;p.sceneZ=B?B.z:p.z;p.planAfter=p.t+p.sceneT+1;
        }
        if (p.goal.kind === 'stop') this.joinQueue(p);
        else if (p.goal.kind === 'shelter') { p.mode = 'shelter'; p.shelterUntil = p.t + 60 + this.rand() * 60; p.x = p.goal.x + (this.rand() - 0.5) * 1.5; p.z = p.goal.z + (this.rand() - 0.5) * 1.5; }
        p.goal = null;
      }
    }
  }
  wantsOtherSide(p) { return p.goal && this.rand() < 0.6; }
  // next half-edge at the end of p.h: mapped footways beat pavements that duplicate them, links join
  // dangling footway ends to the pavement network, goals bias the choice
  chooseNext(p) {
    const net = this.net, e = p.h >> 1, end = net.endNode(p.h), W = this.graph;
    let outs = net.outW.get(end).filter(h => (h >> 1) !== e);
    const pref = outs.filter(h => !W.hasMappedSidewalk(h >> 1)); if (pref.length) outs = pref;
    const links = W.links.get(end) || [];
    if (links.length && !(p.linkBlock > p.t) && (!outs.length || this.rand() < 0.3)) { const [to] = links[Math.floor(this.rand() * links.length)]; const [x, z] = W.nodeXZ(to); return { link: to, x, z }; }
    let next = outs.length ? outs[Math.floor(this.rand() * outs.length)] : (p.h ^ 1);
    if (p.goal) { let bd = 1e9; for (const h of outs) { net.at(h, Math.min(net.len[h >> 1], 30), this.tmp); const d = Math.hypot(this.tmp[0] - p.goal.x, this.tmp[2] - p.goal.z); if (d < bd) { bd = d; next = h; } } }
    return next;
  }
  // round the pavement corner at a junction mouth: quadratic curve through the kerb corner (mitre point)
  startCorner(p, nh, cr) {
    const net = this.net, h = p.h, L = net.len[h >> 1];
    const a = net.at(h, L, [0, 0, 0, 0, 0]), b = net.at(nh, 0, [0, 0, 0, 0, 0]);
    const ss = p.sideSign, n1x = a[4] * ss, n1z = -a[3] * ss, n2x = b[4] * ss, n2z = -b[3] * ss, k = 1 + n1x * n2x + n1z * n2z;
    if (k < 0.35 || (h >> 1) === (nh >> 1)) return false;                     // too sharp: just walk it
    // (v1.7.13) the corner's walled (a building on the corner plot): round it tight by the kerb instead, or not at all
    for (let tight = 0; tight < 2; tight++) {
      const keep = p.lat01; if (tight) p.lat01 = 0;
      const o1 = this.latOff(p, h >> 1), o2 = this.latOff(p, nh >> 1), o = (o1 + o2) / 2;
      p.lat01 = keep;
      const cx = a[0] + (n1x + n2x) * o / k, cz = a[2] + (n1z + n2z) * o / k;
      const r2 = Math.min(o2 + 1.5, net.len[nh >> 1] * 0.45), bb = net.at(nh, r2, [0, 0, 0, 0, 0]);
      const B = [bb[0] + bb[4] * o2 * ss, bb[2] - bb[3] * o2 * ss], A = [p.x, p.z];
      const len = (Math.hypot(cx - A[0], cz - A[1]) + Math.hypot(B[0] - cx, B[1] - cz) + Math.hypot(B[0] - A[0], B[1] - A[1])) / 2;
      if (len > 40) return false;
      // the curve's middle (a quarter of the way from the mitre point to the chord) and its end, clear of walls
      const mx = 0.25 * A[0] + 0.5 * cx + 0.25 * B[0], mz = 0.25 * A[1] + 0.5 * cz + 0.25 * B[1];
      if (!this.side(nh >> 1) || (this.bodyOK(mx, mz) && this.bodyOK(B[0], B[1]))) {
        if (tight) { p.lat01 = 0; p.latT = 0; }
        p.corner = { A, C: [cx, cz], B, t: 0, len: Math.max(0.5, len), nh, s2: r2 };
        return true;
      }
    }
    return false;
  }
  corner(p, dt, rain) {
    const c = p.corner, sp = p.speed * (rain > 0.3 ? 1.35 : 1);
    c.t = Math.min(1, c.t + sp * dt / c.len);
    const t = c.t, u = 1 - t;
    const x = u * u * c.A[0] + 2 * u * t * c.C[0] + t * t * c.B[0], z = u * u * c.A[1] + 2 * u * t * c.C[1] + t * t * c.B[1];
    const hd = Math.atan2(z - p.z, x - p.x); if (Math.hypot(x - p.x, z - p.z) > 1e-4) p.heading = lerpAngle(p.heading, hd, Math.min(1, dt * 8));
    p.x = x; p.z = z; this.ground(p);
    p.speedNow = sp; p.phase = (p.phase + sp * dt * 3.6) % 6.283; p.pose = p.umb === 1 ? 'umbrella' : 'walk';
    if (t >= 1) { p.h = c.nh; p.s = c.s2; p.corner = null; }
  }
  // ---------------- buildings: doors (Astra's tile doors when present, else the frontage midpoint)
  doorsNear(x, z, r = 80) {
    const G = this.G, out = [], t = G.tiles.tileAt(x, z);
    const D = t && t.data && t.data.doors;
    if (D && D.length >= 4) {
      for (let i = 0; i + 3 < D.length; i += 4) {
        let dx = D[i], dz = D[i + 1]; if (Math.abs(dx) < 400 && Math.abs(dz) < 400) { dx += t.data.ox; dz += t.data.oz; }   // tile-local -> world
        if (Math.hypot(dx - x, dz - z) < r) out.push({ x: dx, z: dz, shop: !!D[i + 3] });
      }
      if (out.length) return out;
    }
    let n = 0;
    G.tiles.buildingsNear(x, z, r, (P, s, cnt) => {
      if (n++ > 10) return false;
      let best = null, bd = 1e9;
      for (let i = 0, j = cnt - 1; i < cnt; j = i++) {
        const ax = P[(s + j) * 2], az = P[(s + j) * 2 + 1], bx = P[(s + i) * 2], bz = P[(s + i) * 2 + 1], l = Math.hypot(bx - ax, bz - az);
        if (l < 3) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2, hit = this.net.nearest(mx, mz, 30, e => this.net.walkable(e));
        if (hit && hit.d < bd) { bd = hit.d; const nx = -(bz - az) / l, nz = (bx - ax) / l, sgn = Math.sign((hit.x - mx) * nx + (hit.z - mz) * nz) || 1; best = { x: mx + nx * sgn * 0.6, z: mz + nz * sgn * 0.6 }; }
      }
      if (best) out.push(best);
    });
    return out;
  }
  toDoor(p) {
    const d = this.doorsNear(p.x, p.z); if (!d.length) return;
    // Prefer a door on the same side of the road so walking to it never crosses live traffic
    const sameSide = d.filter(door => !this.isRoad((p.x + door.x) * 0.5, (p.z + door.z) * 0.5));
    const list = sameSide.length ? sameSide : d;
    const door = list[Math.floor(this.rand() * list.length)];
    p.goal = { kind: 'door', x: door.x, z: door.z };
  }
  // someone comes out of a building (strictly out of view & outside safety bubble) and joins the pavement
  spawnAtDoor(focus, info) {
    const a = this.rand() * 6.283, r = 42 + this.rand() * Math.max(20, R - 50);
    const d = this.doorsNear(focus.x + Math.cos(a) * r, focus.z + Math.sin(a) * r, 40);
    if (!d.length) return;
    const door = d[Math.floor(this.rand() * d.length)];
    const gy = this.G.tiles.ground(door.x, door.z); if (gy == null) return;
    if (!this.spawnSafe(door.x, gy, door.z, focus, info, false)) return;
    const hit = this.net.nearest(door.x, door.z, 40, e => this.net.walkable(e) && !this.graph.hasMappedSidewalk(e)); if (!hit) return;
    const h = hit.e * 2 + (this.rand() < 0.5 ? 1 : 0), s = (h & 1) ? this.net.len[hit.e] - hit.s : hit.s;
    const p = { id: 'p' + this.nextId++, h, s, sideSign: hit.side >= 0 ? ((h & 1) ? -1 : 1) : ((h & 1) ? 1 : -1), lane: this.rand() * 0.8 - 0.4, lat01: 0.15 + this.rand() * 0.75, look: People.randomLook(this.rand),
      speed: this.walkSpeed(), mode: 'fromDoor', t: 0, phase: this.rand() * 6, heading: 0, x: door.x, y: gy, z: door.z, visible: true, alpha: 0, planAfter: 0 };
    shapePed(p);
    const [tx, tz] = this.pos(p); p.door = { x: tx, z: tz };
    this.list.push(p);
  }
  doorWalk(p, dt) {
    const tgt = p.mode === 'atDoor' ? null : p.mode === 'toDoor' ? p.goal : p.door;
    if (p.mode === 'atDoor') {
      // Never pop out of existence while the player can see them; enter only when out of view, otherwise walk on naturally
      p.speedNow = 0; p.pose = 'idle'; p.doorT = (p.doorT || 0) + dt;
      const f = this.focus;
      if (!(f ? this.seen(p, f) : this.info.visible(p.x, p.y + 1, p.z, 2.0))) { p.gone = true; this.entered = (this.entered || 0) + 1; }
      else if (p.doorT > 8) { p.mode = 'walk'; p.goal = null; p.doorT = 0; this.planDay(p); }
      return;
    }
    if (!tgt) { p.mode = 'walk'; p.doorWalkT = 0; return; }
    p.doorWalkT = (p.doorWalkT || 0) + dt;
    const dx = tgt.x - p.x, dz = tgt.z - p.z, d = Math.hypot(dx, dz), sp = p.speed;
    if (d < 0.4) {
      p.doorWalkT = 0;
      if (p.mode === 'toDoor') { p.mode = 'atDoor'; p.goal = null; return; }
      if (p.mode === 'link') { p.mode = 'walk'; const outs = this.net.outW.get(p.door.link) || []; if (outs.length) { p.h = outs[Math.floor(this.rand() * outs.length)]; p.s = 0; } p.door = null; return; }
      p.mode = 'walk'; p.door = null;
      if (!p.officer && !p.goal && !(p.planAfter > p.t)) { this.planDay(p); p.planAfter = p.t + 30; }
      return;
    }
    const k = Math.min(d, sp * dt);
    const nx = p.x + dx / d * k, nz = p.z + dz / d * k;
    // (v1.7.13) the door's in the wall: up to it, face on, not into it. Before, they walked until their middle
    // reached the door point (half of them in the wall) and stood there till nobody was looking
    const walled = !this.bodyOK(nx, nz) && this.bodyOK(p.x, p.z);
    if (walled && p.mode === 'toDoor' && d < 3) { p.doorWalkT = 0; p.mode = 'atDoor'; p.goal = null; p.heading = Math.atan2(dz, dx); return; }
    // Never march across live tarmac or into a building wall, and never re-enter fromDoor via reattach
    if (p.doorWalkT > 9 || walled || this.G.tiles?.insideBuilding?.(nx, nz) || (p.mode !== 'link' && this.isRoad(nx, nz) && !this.isRoad(p.x, p.z))) {
      // (a path link that runs into a wall: back the way they came, and no links for a while, instead of turning
      // round at the end of the street, taking the same link and walking into the same wall again)
      if (p.mode === 'link') { p.linkBlock = p.t + 40; p.h ^= 1; p.s = 0; p.sideSign *= -1; }
      p.mode = 'walk'; p.goal = null; p.door = null; p.doorWalkT = 0;
      return;
    }
    p.x = nx; p.z = nz;
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 8));
    p.speedNow = sp; p.phase = (p.phase + sp * dt * 3.6) % 6.283; p.pose = p.umb === 1 ? 'umbrella' : 'walk';
    this.ground(p);
  }
  follow(p, dt) {
    const l = p.leader;
    // Walk slightly behind/beside on the wall side rather than stepping out into the carriageway
    const sideA = l.heading + Math.PI / 2 * (l.sideSign || 1);
    const tx = l.x + Math.cos(sideA) * 0.65 - Math.cos(l.heading) * 0.35;
    const tz = l.z + Math.sin(sideA) * 0.65 - Math.sin(l.heading) * 0.35;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const sp = Math.min(2.2, d * 2);
    if (d > 0.05) {
      const nx = p.x + dx / d * sp * dt, nz = p.z + dz / d * sp * dt;
      if (!this.isRoad(nx, nz) || this.isRoad(p.x, p.z)) { p.x = nx; p.z = nz; }
    }
    p.heading = lerpAngle(p.heading, l.heading, dt * 5);
    p.speedNow = sp; p.phase = (p.phase + sp * dt * 3.6) % 6.283; p.pose = l.pose; p.umb = l.umb;
    this.ground(p);
    p.h = l.h; p.s = l.s;
  }
  talk(p, dt) {
    p.timer -= dt; p.pose = 'talk'; p.speedNow = 0;
    if (p.partner) p.heading = Math.atan2(p.partner.z - p.z, p.partner.x - p.x);
    if (p.timer <= 0) { p.mode = 'walk'; if (p.partner && !p.partner.leader && p.partner.partner === p) p.partner.leader = p; p.partner = null; }
  }
  // ---------------- bus stop queues
  joinQueue(p) {
    const g = p.goal; this.queues = this.queues || new Map();
    let q = this.queues.get(g.i); if (!q) this.queues.set(g.i, q = []);
    q.push(p); p.mode = 'queue'; p.stopIdx = g.i;
  }
  // a stop's frame: along the kerb (u) and from the kerb towards the back of the pavement (n)
  stopFrame(i) {
    const F = this._sf ||= new Map(); if (F.has(i)) return F.get(i);
    const st = this.net.busStops[i], hit = this.net.nearest(st[0], st[1], 30, e => !!(this.net.flags[e] & F_DRIVE));
    let f;
    if (hit && hit.d > 0.3) { const nx = (st[0] - hit.x) / hit.d, nz = (st[1] - hit.z) / hit.d; f = { ux: hit.dx, uz: hit.dz, nx, nz }; }
    else { const a = (i * 1.7) % 6.28; f = { ux: Math.cos(a), uz: Math.sin(a), nx: -Math.sin(a), nz: Math.cos(a) }; }
    F.set(i, f); return f;
  }
  queue(p, dt) {
    const q = this.queues.get(p.stopIdx) || [];
    const k = q.indexOf(p), st = this.net.busStops[p.stopIdx], F = this.stopFrame(p.stopIdx);
    const bus = this.G.buses?.approachingStop?.(p.stopIdx, 65);
    // a loose line along the kerb from the stop's pole, back from the edge, facing the road (or looking toward an approaching bus)
    const along = 0.9 + k * 0.85, back = (bus ? 0.28 : 0.45) + ((k * 7) % 3) * 0.18;
    const tx = st[0] - F.ux * along + F.nx * back, tz = st[1] - F.uz * along + F.nz * back;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > 0.1) { p.x += dx / d * Math.min(d, 1.3 * dt); p.z += dz / d * Math.min(d, 1.3 * dt); p.speedNow = 1.3; p.heading = Math.atan2(dz, dx); }
    else {
      p.speedNow = 0;
      const lookAt = bus ? Math.atan2(bus.z - p.z, bus.x - p.x) : Math.atan2(-F.nz, -F.nx) + ((k % 3) - 1) * 0.35;
      p.heading = lerpAngle(p.heading, lookAt, dt * (bus ? 5 : 3));
    }
    p.pose = this.G.world.cur.rain > 0.35 && !st[3] ? 'umbrella' : (!bus && p.t % 30 < 8 ? 'phone' : 'idle');
    this.ground(p);
    p.phase = (p.phase + p.speedNow * dt * 3.6) % 6.283;
  }
  queueRemove(p) { if (this.queues && p.stopIdx != null) { const q = this.queues.get(p.stopIdx); if (q) { const i = q.indexOf(p); if (i >= 0) q.splice(i, 1); } } }
  // a bus arrived at stop i: board everyone queued, return count
  board(i, bus) {
    const q=this.queues?.get(i)||[], st=this.net.busStops[i];
    bus.passengers ||= [];
    const here=bus.nextStop, remaining=bus.busData.stops.length-1-here;
    const road=this.net.nearest(st[0],st[1],65,e=>this.net.walkable(e));
    for(const trip of bus.passengers.filter(t=>t.to<=here)){
      if(!road)continue;
      const p=trip.actor, door=this.busDoor(bus), j=(this.rand()-0.5)*0.6;
      // off at the door, a step down and onto the pavement, then immediately head to work/shop/home
      Object.assign(p,{h:road.e*2,s:road.s,sideSign:road.side>=0?1:-1,lane:0,lat01:0.25+this.rand()*0.55,x:door[0]+j,z:door[1]+j,y:bus.y,
        mode:'fromDoor',doorWalkT:0,goal:null,stopIdx:null,leader:null,partner:null,visible:true,gone:false,crossCool:4,dayPath:null,planAfter:0});
      const [tx,tz]=this.pos(p);
      if (this.onCarriageway(p.x, p.z)) { p.x = tx; p.z = tz; p.mode = 'walk'; p.door = null; }
      else p.door={x:tx,z:tz};
      if (!this.list.includes(p)) this.list.push(p);
    }
    bus.passengers=bus.passengers.filter(t=>t.to>here);
    if(!remaining)return 0;
    let boarded=0;
    // the queue walks to the front door in turn and gets on there (boardWalk)
    for(const p of q.splice(0)){
      if(p.gone || !this.list.includes(p))continue;
      p.mode='boarding';p.bus=bus;p.boardDelay=0.3+boarded*1.1;p.boardTo=here+1+Math.floor(this.rand()*Math.min(remaining,5));p.stopIdx=null;
      boarded++;
    }
    return boarded;
  }
  // a bus's front door, on the kerb side (UK: the nearside, to the left of its heading)
  busDoor(b) {
    const c = Math.cos(b.heading), sn = Math.sin(b.heading), fwd = (b.len || 11) / 2 - 1.3;
    return [b.x + c * fwd + sn * 1.5, b.z + sn * fwd - c * 1.5];
  }
  boardWalk(p, dt) {
    const b = p.bus;
    // the bus has gone without them (or was taken): back to the pavement
    if (!b || b.gone || b.player || !b.served || b.v > 0.6) { p.bus = null; this.reattach(p); return; }
    const [dx0, dz0] = this.busDoor(b), dx = dx0 - p.x, dz = dz0 - p.z, d = Math.hypot(dx, dz);
    if ((p.boardDelay -= dt) > 0) { p.speedNow = 0; p.pose = 'idle'; p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 4)); this.ground(p); return; }
    if (d < 0.45) { p.visible = false; p.gone = true; p.mode = 'rode'; (b.passengers ||= []).push({ actor: p, to: p.boardTo }); p.bus = null; return; }
    const st = Math.min(d, 1.3 * dt); p.x += dx / d * st; p.z += dz / d * st;
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 8)); p.speedNow = 1.3; p.pose = 'walk'; p.phase = (p.phase + 1.3 * dt * 3.6) % 6.283;
    this.ground(p);
  }
  // ---------------- crossings
  waitCross(p, dt) {
    const c = p.cross; p.crossT += dt; p.speedNow = 0; p.pose = 'idle';
    { const [, , tdx, tdz] = this.pos(p); p.heading = Math.atan2(p.sideSign * tdx, -p.sideSign * tdz); }
    const G = this.G;
    let go = false;
    if (c.kind === 'signal') {
      const ci = this.controllerFor(c);
      if (ci >= 0) { const a = G.signals.ped(ci); go = a === 'walk'; if (!go) G.signals.press(ci); }
      else go = this.clearRoad(p, c);
    } else if (c.kind === 'zebra') {
      G.traffic.zebraBusy.set((p.h >> 1) + ':' + Math.round(c.s), G.signals.t + 1);
      go = this.clearRoad(p, c, 14);
    } else go = this.clearRoad(p, c, 28);

    if (go) { p.mode = 'cross'; p.crossProg = 0; p.cx0 = p.x; p.cz0 = p.z; const w = this.latOff(p, p.h >> 1); const [, , tdx, tdz] = this.pos(p); p.cdx = -2 * w * p.sideSign * tdz; p.cdz = 2 * w * p.sideSign * tdx; if (c.kind === 'zebra' || c.kind === 'uncontrolled') G.traffic.zebraBusy.set((p.h >> 1) + ':' + Math.round(c.s), G.signals.t + 12); }
  }
  cross(p, dt) {
    const c = p.cross;
    this.G.traffic.zebraBusy.set((p.h >> 1) + ':' + Math.round(c.s), this.G.signals.t + 1);
    const len = Math.hypot(p.cdx, p.cdz) || 1;
    p.crossProg += p.speed * 1.1 * dt / len;
    // (v1.7.13) each keeps a little to their own right over the middle of the road, so two coming from either kerb
    // pass shoulder to shoulder; before, both walked the same line and the crowd push and this (which puts them back
    // on it every frame) fought, and they shuddered in the road where they met
    const u = Math.min(1, p.crossProg), off = 0.42 * Math.sin(Math.PI * u);
    p.x = p.cx0 + p.cdx * u - p.cdz / len * off; p.z = p.cz0 + p.cdz * u + p.cdx / len * off;
    p.heading = Math.atan2(p.cdz, p.cdx); p.speedNow = p.speed * 1.1; p.phase = (p.phase + p.speedNow * dt * 3.6) % 6.283; p.pose = p.umb === 1 ? 'umbrella' : 'walk';
    this.ground(p);
    if (p.crossProg >= 1) { p.mode = 'walk'; p.sideSign *= -1; p.crossCool = 4; }
  }
  controllerFor(c) {
    if (c._ci !== undefined) return c._ci;
    let best = -1, bd = 70;
    this.net.controllers.forEach((k, i) => { for (const [x,z] of k.peds) { const d=Math.hypot(x-c.x,z-c.z); if(d<bd){bd=d;best=i;} } });
    return (c._ci = best);
  }
  clearRoad(p, c, dist = 22) {
    for (const v of this.G.traffic.list) {
      if (v.parked) continue;
      const d = Math.hypot(v.x - c.x, v.z - c.z);
      if (d < dist && (v.v || Math.abs(v.sp || 0)) > 0.8) return false;
    }
    return true;
  }
  // (v1.2.9) back to a car and in (an officer to the patrol car, a driver to theirs, police.js): walked to the door
  // on their side, and gone as the door shuts. With no car to go to they stand till nobody's looking
  boardCar(p, v) {
    if (!p || p.gone) return;
    p.mode = 'board'; p.boardId = v?.id ?? null; p.boardT = 0; p.sceneT = 0;
    if (v) { const rx = -Math.sin(v.heading), rz = Math.cos(v.heading); p.boardSide = (p.x - v.x) * rx + (p.z - v.z) * rz >= 0 ? 1 : -1; }
  }
  boardStep(p, dt) {
    const v = p.boardId != null ? this.G.traffic.byId.get(p.boardId) : null;
    p.boardT = (p.boardT || 0) + dt;
    if (!v || v.dead || v.hidden || p.boardT > 40) {
      p.speedNow = 0; p.pose = 'idle';
      if (!this.info?.visible?.(p.x, (p.y || 0) + 1, p.z, 1.5) || p.boardT > 120) p.gone = true;
      return;
    }
    const W = v.def?.W || 1.8, sd = p.boardSide || 1, rx = -Math.sin(v.heading) * sd, rz = Math.cos(v.heading) * sd;
    const tx = v.x + rx * (W / 2 + 0.45), tz = v.z + rz * (W / 2 + 0.45), dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.45) { p.gone = true; this.G.audio?.play?.('Car_Door_Close', v.x, (v.y || 0) + 1, v.z, 0.35); return; }
    const sp = 1.35, st = Math.min(d, sp * dt);
    p.x += dx / d * st; p.z += dz / d * st;
    p.heading = lerpAngle(p.heading, Math.atan2(dz, dx), Math.min(1, dt * 8));
    p.speedNow = sp; p.pose = 'walk'; p.scenePose = 'walk'; p.phase = (p.phase + sp * dt * 3.6) % (Math.PI * 2);
    this.ground(p);
  }
  atScene(p, dt) {
    p.speedNow = 0; p.pose = p.scenePose || 'idle';
    if (Math.hypot((p.sceneX ?? p.x) - p.x, (p.sceneZ ?? p.z) - p.z) > 0.12) {
      p.heading = lerpAngle(p.heading, Math.atan2(p.sceneZ - p.z, p.sceneX - p.x), Math.min(1, dt * 6));
    }
    p.sceneT -= dt; if (p.sceneT <= 0) p.mode = 'walk';
  }
  // ---------------- reactions
  horn({ x, z, v }) {
    let near = null, nd = 12;
    for (const p of this.list) {
      const d = Math.hypot(p.x - x, p.z - z); if (d > 18) continue;
      if (d < nd && !p.dead && !p.officer && !p.impact) { near = p; nd = d; }
      p.reactT = 1.2 + this.rand(); p.reactHeading = Math.atan2(z - p.z, x - p.x); p.reactPose = d < 6 ? 'flee' : 'point';
    }
    if (near) this.G.barks?.say(near, 'horn');
  }
  disturb(x, z, r, kind) {
    for (const p of this.list) {
      const d = Math.hypot(p.x - x, p.z - z); if (d > r || p.fallT > 0 || p.mode === 'chase' || p.mode === 'inCar' || p.dead || p.officer || p.carried || p.awaitingMedic || p.impact || p.medicFall) continue;
      // gunfire (or a killing): everyone in earshot runs, a good long way, each a little off straight away from it;
      // anything else, only those close by. ('blaze': a car alight or blowing up near them, vehicleFire.js: they run as
      // from gunfire, but nobody puts their hands up to a fire)
      const gun = kind === 'gun' || kind === 'fatal' || kind === 'blaze';
      if(!gun && p.reactPose==='flee' && p.reactT>0)continue;
      if (gun && p.reactPose === 'flee' && p.reactT > 2) {
        if((x-p.x)*Math.cos(p.reactHeading)+(z-p.z)*Math.sin(p.reactHeading)<0)
          p.reactHeading=Math.atan2(z-p.z,x-p.x);
         p.reactT = Math.max(p.reactT, 6 + this.rand() * 4); continue; }   // already running
      if (p.mode === 'boarding' || p.mode === 'park' || p.mode === 'queue' || p.mode === 'toPlatform' || p.mode === 'scene' || p.mode === 'talk') p.mode = 'walk';
      p.reactT = gun ? 7 + this.rand() * 5 : 2 + this.rand() * 2; p.reactHeading = Math.atan2(z - p.z, x - p.x) + (gun ? (this.rand() - 0.5) * 0.9 : 0); p.reactPose = d < 8 || gun ? 'flee' : this.rand() < 0.3 ? 'phone' : 'point';
      if (p.park?.seat) { p.park.seat.ref.taken = Math.max(0, (p.park.seat.ref.taken || 1) - 1); p.park = null; }
      if(gun){
        p.phoneT=0; p.brace=0; p.thenFlee=false;
        if(kind!=='gun' && d<14 && this.rand()<.18){
          p.reactPose='brace'; p.brace=.7; p.reactT=.2+this.rand()*.22; p.thenFlee=true;
        }
      }
      if (gun) p.panicked = p.t;
      if (gun && d < 30) this.G.barks?.say(p, 'flee');
    }
  }
  // (v0.90) panic spreads: someone walking along who sees people near them running for it runs too (a few at a time,
  // so a crowd breaks up in waves rather than all turning at once)
  panicSpread() {
    const runners = []; for (const p of this.list) if (p.reactPose === 'flee' && p.reactT > 1.5 && p.panicked != null && p.t - p.panicked < 8) runners.push(p);
    if (!runners.length) return;
    for (const p of this.list) {
      if (p.reactT > 0 || p.dead || p.officer || p.carried || p.awaitingMedic || p.impact || p.mode === 'inCar' || p.mode === 'chase' || p.fallT > 0) continue;
      for (const q of runners) {
        const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz > 144 || this.rand() > 0.35) continue;
        if (p.mode === 'boarding' || p.mode === 'park' || p.mode === 'queue' || p.mode === 'toPlatform' || p.mode === 'scene' || p.mode === 'talk') p.mode = 'walk';
        if (p.park?.seat) { p.park.seat.ref.taken = Math.max(0, (p.park.seat.ref.taken || 1) - 1); p.park = null; }
        // (they run the way the runner's going, give or take, not back towards whatever it was)
        p.reactHeading = q.reactHeading + (this.rand() - 0.5) * 0.8; p.reactPose = 'flee'; p.reactT = 4 + this.rand() * 4; p.panicked = q.panicked;
        if (this.rand() < 0.3) this.G.barks?.say?.(p, 'flee');
        break;
      }
    }
  }
  // (v0.90) someone in the driver's seat of a crashed car (police.js): killed in it, they stay there, slumped; hurt,
  // they wait in it for the ambulance; the paramedics lift them out (emergency.js)
  seatIn(v, o = {}) {
    const p = { id: o.id || 'occ-' + v.id + '-' + (this._occ = (this._occ || 0) + 1), look: o.look, h: v.h, s: v.s, sideSign: 1, lane: 0, mode: 'inCar', carId: v.id, t: 0, phase: 0, speed: 0,
      alpha: 1, visible: true, x: v.x, y: v.y || 0, z: v.z, heading: v.heading, pose: 'seated', dead: !!o.dead, hp: o.dead ? 0 : 35, awaitingMedic: true, outT: 25 + this.rand() * 20, trapped: !!o.trapped };
    this.inCarStep(p, 0); this.list.push(p); return p;
  }
  inCarStep(p, dt) {
    const v = this.G.traffic.byId.get(p.carId);
    if (!v || v.hidden) { p.gone = true; return; }
    const h = v.heading, fx = Math.cos(h), fz = Math.sin(h), rx = -fz, rz = fx, L = v.def?.L || 4.4, W = v.def?.W || 1.8, H = v.def?.H || 1.45;
    // (the driver's seat: a little back of the middle, on the right, sat low; slumped forward against the belt)
    const along = -L * 0.06, side = W * 0.22;
    p.x = v.x + fx * along + rx * side; p.z = v.z + fz * along + rz * side;
    p.y = (v.y || 0) + Math.max(0.42, H * 0.3 + 0.12) - 0.87 * (p.look?.h || 1);
    p.heading = h + (p.dead ? 0.12 : 0); p.pose = 'seated'; p.speedNow = 0; p.fall = 0; p.brace = 0;
    if (v.burnt && p.dead) p.visible = false;
    // hurt but alive and nobody came (or the crew stood down): in the end they get themselves out
    if (!p.dead && !p.awaitingMedic && !p.trapped && (p.outT -= dt) <= 0) {
      const d = W / 2 + 0.7; p.x = v.x + rx * d; p.z = v.z + rz * d; p.y = v.y || 0;
      p.mode = 'scene'; p.sceneX = v.x; p.sceneZ = v.z; p.sceneT = 40; p.scenePose = 'phone';
    }
  }
  // a blow or a round (combat.js): kind 'jab' | 'body' | 'stagger' | 'down' | 'shot'; dir the heading of the force,
  // dmg the health it takes (people start with 100). A shot that takes the last of it kills; a beating that does
  // knocks them out. hitReactions.js draws the reaction; here the body is pushed and the person stops what they
  // were doing, then (if they can) runs from whoever did it
  hurt(p, dir, kind, dmg = 0, o = {}) {
    if (p.carried) return;
    if (p.mode === 'inCar') { p.hp = (p.hp ?? 100) - dmg; if (p.hp <= 0) p.dead = true; return; }   // (belted in: they don't go anywhere)
    if (p.dead) { if (p.react) p.react.jolt = 0.2; return; }
    p.hp = (p.hp ?? 100) - dmg;
    const lethal = p.hp <= 0 && (kind === 'shot' || o.lethal);
    if (kind === 'shot' && !lethal) return this.shotWound(p, dir, o);
    const type = lethal ? 'shot' : p.hp <= 0 || kind === 'down' ? 'down' : kind;
    const lie = p.hp <= 0 ? 5 + this.rand() * 4 : 2.2 + this.rand();
    const dur = { jab: 0.55, body: 1.0, stagger: 0.95, down: lie + 1.3, shot: lethal ? 1e9 : 0.6 }[type] ?? 0.6;
    // how a fatal round takes them (hitReactions.js): a head shot drops them; a shotgun or a big round close in throws
    // them back; from behind they go down forwards; otherwise backwards, down on to their knees and forwards, or
    // spun round and down sideways (and some stagger a step or two first)
    let style = null, fallTurn = 0;
    if (lethal && kind === 'shot') {
      const r = this.rand();
      style = o.zone === 'head' ? (r < 0.72 ? 'crumple' : 'drop') : o.big ? 'thrown' : o.fromBack ? 'back' : r < 0.34 ? 'back' : r < 0.62 ? 'knees' : r < 0.84 ? 'spin' : 'crumple';
      fallTurn = style === 'spin' ? (o.sideHit || (this.rand() < 0.5 ? -1 : 1)) * (0.95 + this.rand() * 0.65) : (this.rand() - 0.5) * 0.95;
    }
    const push = ({ jab: 0.5, body: 0.9, stagger: 2.4, down: 3, shot: lethal ? (style === 'thrown' ? 4.6 : style === 'crumple' ? 0.55 : 1.55) : 0.45 }[type] ?? 0.5) * (o.push ?? 1);
    this.queueRemove(p);
    p.stopIdx = null; p.goal = null; p.corner = null; p.dayPath = null; p.leader = null; p.mode = 'walk'; p.reactT = 0;
    if (p.react && !p.react.dead && p.react.type === 'down' && type !== 'shot') { p.react.t = Math.min(p.react.t, 0.6); p.hp = Math.min(p.hp, 0); }   // a kick while they're down keeps them there
    else p.react = { type, t: 0, dir, s: o.s ?? 1, side: o.side ?? o.sideHit ?? (this.rand() < 0.5 ? -1 : 1), dead: lethal, lie, back: style === 'knees' ? -1 : 1, zone: o.zone, stumble: lethal && style === 'back' && this.rand() < 0.38,
      style, fallTurn, twitch: lethal && this.rand() < 0.65 };
    const pushK = p.react.stumble ? 2.4 : 1;
    p.impact = { elapsed: 0, duration: dur, knockdown: type === 'down' || lethal, vx: Math.cos(dir) * push * pushK, vz: Math.sin(dir) * push * pushK, react: true, from: dir + Math.PI };
    if (!lethal && type !== 'shot') p.heading = dir + Math.PI;
    p.fallT = dur;
    if (lethal) { p.dead = true; p.deadT = 0; this.G.events?.emit('pedKilled', { p, by: o.by || null, how: o.how || kind }); }
    else if (type === 'down' && p.hp <= 0 && !p.officer) this.G.events?.emit('casualty', { p, label: 'Assault · one unconscious' });   // knocked out cold
    else if (type === 'shot') this.G.barks?.say?.(p, p.officer ? 'police_hit' : 'shot', { force: true });   // (v0.94) they cry out
  }
  // a round that doesn't kill: how they take it depends on where it hit (o.zone head/torso/arm/leg, o.fromBack,
  // o.sideHit +1 their right) and then they run, limp or hunch off, or go down and lie there hurt for a while
  shotWound(p, dir, o) {
    const r = this.rand(), side = o.sideHit || (r < 0.5 ? -1 : 1), zone = o.zone === 'head' ? 'torso' : o.zone || 'torso';
    let type, dur, push, then, lie;
    if (zone === 'leg') { type = 'shotKnee'; lie = 0.8 + this.rand() * 0.9; dur = lie + 0.7; push = 0.25; then = r < 0.3 ? 'drop' : 'flee'; }
    else if (zone === 'arm') { type = 'shotSpin'; dur = 0.8; push = 0.5; then = r < 0.12 ? 'drop' : 'flee'; }
    else if (o.fromBack) { type = 'shotArch'; dur = 0.85; push = 1.9; then = r < 0.4 ? 'drop' : 'flee'; }
    else { type = 'shotClutch'; dur = 1.1; push = 0.55; then = r < 0.35 ? 'drop' : 'flee'; }
    if (p.hp < 35 && then === 'flee' && this.rand() < 0.6) then = 'drop';
    this.queueRemove(p);
    p.stopIdx = null; p.goal = null; p.corner = null; p.dayPath = null; p.leader = null; p.mode = 'walk'; p.reactT = 0;
    // shot again while still reacting: the new one takes over
    p.react = { type, t: 0, dir, s: o.s ?? 1, side, dead: false, lie, back: 1, dur, then, zone, fromBack: !!o.fromBack };
    p.impact = { elapsed: 0, duration: dur, knockdown: false, vx: Math.cos(dir) * push, vz: Math.sin(dir) * push, react: true, from: dir + Math.PI };
    p.wound = { zone, side, t: 0, life: 40 + this.rand() * 30 };
    p.fallT = dur;
  }
  strike(p, heading, speed = 0) {
    if (p.impact) return;
    const knockdown = speed >= 4.5;
    const push = knockdown ? Math.min(7, speed * .55) : 1.8;
    const duration = knockdown ? 2.8 : .62;
    this.queueRemove(p);
    p.stopIdx = null;
    p.goal = null; p.corner = null; p.dayPath = null;
    p.leader = null;
    p.mode = 'walk';
    p.reactT = 0;
    p.impact = {elapsed: 0, duration, knockdown, vx: Math.cos(heading)*push, vz: Math.sin(heading)*push};
    this.G.barks?.say(p, knockdown ? 'hit' : 'bump', { force: true });
    p.heading = heading + Math.PI;
    p.fallT = duration;
  }
  updateImpact(p, dt) {
    const k = p.impact;
    k.elapsed = Math.min(k.duration, k.elapsed + dt);
    if (!k.react && k.knockdown && p.awaitingMedic) k.elapsed = Math.min(k.elapsed, Math.max(0.5, k.duration - 1));   // down, waiting for the ambulance
    const t = k.elapsed;
    if (k.react && p.react) {
      const R = p.react; R.t += dt;
      if (p.awaitingMedic && !R.dead && R.type === 'down') { R.lie = Math.max(R.lie ?? 0, R.t + 1); k.duration = Math.max(k.duration, k.elapsed + 2); }
      const drift = (1 - Math.exp(-4 * dt)) / 4;
      const x = p.x + k.vx * drift, z = p.z + k.vz * drift;
      if (!this.G.tiles.insideBuilding(x, z) && this.G.tiles.ground(x, z, p.y) != null) { p.x = x; p.z = z; this.ground(p); }
      k.vx *= Math.exp(-4 * dt); k.vz *= Math.exp(-4 * dt);
      p.fallT = k.duration - t;
      // for the crowd renderer (no skeleton): the same fall, and a brace while it lasts
      const down = R.type === 'down' || R.dead;
      const fallUp = down ? (R.dead ? 1 : Math.max(0, 1 - Math.max(0, R.t - R.lie) / 1.1)) : 0;
      p.fall = down ? Math.min(1, Math.max(0, (R.t - (R.dead ? 0.30 : 0.1)) / 0.45)) * fallUp : 0;
      p.brace = down ? Math.min(1, R.t / 0.14) : Math.sin(Math.PI * Math.min(1, R.t / Math.max(0.3, k.duration)));
      p.pose = 'brace'; p.speedNow = 0;
      if (R.dead) {
        // Weighty body-thud sound when they hit the pavement
        const thudAt = R.style === 'thrown' ? 0.32 : R.style === 'crumple' ? 0.46 : R.style === 'knees' ? 1.15 : 0.72;
        if (!R.thud && R.t >= thudAt) {
          R.thud = true;
          this.G.audio?.play?.('punch', p.x, p.y + 0.15, p.z, 0.28);
        }
        // A wet arterial blood pool spreads out from beneath the wound soon after impact
        if (!R.pooled && R.t >= thudAt + 0.12) {
          R.pooled = true;
          const fd = R.dir + (R.back >= 0 ? 0 : Math.PI) + (R.fallTurn || 0), along = R.zone === 'head' ? 1.35 : 0.75;
          const x = p.x + Math.cos(fd) * along, z = p.z + Math.sin(fd) * along, gy = (this.G.tiles.ground(x, z, p.y + 0.5) ?? p.y) + 0.004;
          if (this.G.gore) this.G.gore.pool(x, gy, z, 1.7 + this.rand() * 0.95, 18 + this.rand() * 10);
          else this.G.combat?.fx?.stain?.(x, gy, z, 1.2 + this.rand() * 0.5);
        }
        p.deadT += dt; if (p.deadT > 70 && !p.awaitingMedic && !(this.info?.visible?.(p.x, p.y + 0.5, p.z, 1))) p.gone = true; return;
      }
      if (p.fallT <= 0 && R.then === 'drop') {
        // the wound takes them down: they lie there hurt, writhing, then get up and limp or hunch away
        const lie = 5 + this.rand() * 7, back = 1;   // onto their back, knees drawn up
        p.react = { type: 'down', t: 0.05, dir: R.dir, s: 1, side: R.side, dead: false, lie, back, writhe: 1, zone: R.zone };
        p.impact = { elapsed: 0, duration: lie + 1.3, knockdown: true, vx: 0, vz: 0, react: true, from: k.from };
        p.fallT = lie + 1.3; if (p.wound) p.wound.life += lie;
        if (!p.officer) this.G.events?.emit('casualty', { p, label: 'Shooting · one injured' });   // a 999 call: an ambulance for them
        return;
      }
      if (p.fallT <= 0) {
        // up again: off, away from whoever did it
        p.impact = null; p.react = null; p.brace = 0; p.fall = 0;
        p.reactT = 6 + this.rand() * 4; p.reactHeading = k.from; p.reactPose = 'flee';
      }
      return;
    }
    const drift = (1 - Math.exp(-4 * dt)) / 4;
    const x = p.x + k.vx * drift, z = p.z + k.vz * drift;
    if (!this.G.tiles.insideBuilding(x,z) && this.G.tiles.ground(x,z,p.y) != null) {
      p.x = x; p.z = z; this.ground(p);
    }
    k.vx *= Math.exp(-4*dt); k.vz *= Math.exp(-4*dt);
    p.fallT = k.duration - t;
    const recover = Math.min(1, p.fallT / .95);
    p.fall = k.knockdown ? Math.min(1,(t/.48)**2)*recover*recover*(3-2*recover) : 0;
    p.brace = k.knockdown ? Math.min(1,t/.14)*Math.min(1,p.fallT/.45) : Math.sin(Math.PI*t/k.duration);
    p.pose = 'brace'; p.speedNow = 0;
    if (p.fallT === 0) {
      p.impact = null; p.brace = 0; p.fall = 0; p.phoneT = 2;
    }
  }
  sweep({ v, x, z, speed }) {
    if (speed < 1.5) return;
    for (const p of this.list) {
      const dx = p.x - x, dz = p.z - z; if (Math.abs(p.y-v.y)>2.2 || dx*dx+dz*dz > (v.def.L/2+.3)**2+(v.def.W/2+.3)**2) continue;
      const c = Math.cos(v.heading), s = Math.sin(v.heading);
      const lx = dx * c + dz * s, lz = -dx * s + dz * c;
      if (Math.abs(lx) < v.def.L / 2 + 0.3 && Math.abs(lz) < v.def.W / 2 + 0.3 && !(p.fallT > 0)) {
        // your car hard (36 mph and up) kills; slower, or a police car in a pursuit (they'd brake), they're knocked down
        // and hurt (paramedics come)
        const fatal = speed >= 16 && !!v.player;
        if (fatal) this.hurt(p, Math.atan2(dz, dx), 'down', 1000, { lethal: true, push: Math.min(3, speed / 6), by: 'player', how: 'car' });
        else this.strike(p, Math.atan2(dz,dx), speed);
        this.G.events.emit('pedHit', { p, v, speed, fatal });
        this.disturb(p.x, p.z, 35, 'hit');
      }
    }
  }
  // witnesses near (x,z)
  near(x, z, r) { return this.list.filter(p => Math.hypot(p.x - x, p.z - z) < r && !(p.fallT > 0)); }
  draw(people, extra, cam, dt) {
    const arr = this._drawBuf ||= [];
    arr.length = 0;
    for (let i = 0; i < this.list.length; i++) arr.push(this.list[i]);
    if (extra) for (let i = 0; i < extra.length; i++) arr.push(extra[i]);
    return people.draw(arr, cam, this.G.budget?.peopleDist || 170, dt, this.G.camInfo, this.G.budget);
  }
}
