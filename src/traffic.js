import {isCycle} from './propulsion.js';
// Vehicle simulation. Vehicles have stable ids and state independent of rendering.
// Near the focus they run full car-following (IDM) with lanes, signals and give-way rules;
// further away they keep moving along their routes at reduced cost, so nothing pops or U-turns
// at a streaming boundary.
import { MODELS, randomModel, paintFor } from './vehicles.js';
import { F_ONEWAY, F_ROUNDABOUT, F_DRIVE } from './network.js';
import { lightsWanted, driverThreshold } from './lightsOn.js';
import { CellGrid } from './compactIndex.js';

// the simulation bubble round the focus (the player, or the drone in flight): full simulation inside FULL_R, cars kept
// up to BUBBLE_R (frozen beyond it near an anchor: Cal himself while the drone is away), removed past KILL_R. Set per quality preset (perf.js `bubble`, setRadius).
let FULL_R = 480, BUBBLE_R = 650, KILL_R = 820;
export const KEEP_R = 250;        // the fleet within this radius of the player is saved with the game
const RANK = { motorway: 10, trunk: 9, primary: 8, secondary: 7, tertiary: 6, motorway_link: 8, trunk_link: 7, primary_link: 7, secondary_link: 6, tertiary_link: 5, unclassified: 4, residential: 3, living_street: 2, service: 1, busway: 3 };
// (v0.97) the motorways and dual carriageways twice as full as they were: the M4 was all but empty
const DENS = { motorway: 1 / 55, trunk: 1 / 70, primary: 1 / 95, secondary: 1 / 160, tertiary: 1 / 220, motorway_link: 1 / 300, trunk_link: 1 / 300, primary_link: 1 / 240, secondary_link: 1 / 300, tertiary_link: 1 / 400, unclassified: 1 / 520, residential: 1 / 1040, living_street: 1 / 1800 };

const byS = (a, b) => a.s - b.s;
// a junction arc (cubic Hermite through the lane ends) and its derivative
const hermite = (u, w, tangent, start, end, d0, d1) => w * w * (1 + 2 * u) * start + u * u * (3 - 2 * u) * end + tangent * u * w * (w * d0 - u * d1);
const hermiteD = (u, w, tangent, start, end, d0, d1) => 6 * u * w * (end - start) + tangent * (w * (1 - 3 * u) * d0 + u * (3 * u - 2) * d1);
export class Traffic {
  setRadius(bubble) { if (bubble > 0) setTrafficRadius(bubble); }
  cellWeights() { return this._cw || (this._cw = _cellWeights(this.net, DENS, F_DRIVE)); }
  constructor(net, signals, opts = {}) {
    this.net = net; this.sig = signals;
    this.list = []; this.byId = new Map(); this.nextId = 1;
    this.rand = mulberry(opts.seed || 1234);
    this.tmp = [0, 0, 0, 0, 0];
    this.routeBudget = 0;
    this.zebraBusy = new Map();      // crossing key -> time until free
    this.rank = new Uint8Array(net.nEdges);
    for (let e = 0; e < net.nEdges; e++) this.rank[e] = RANK[net.classes[net.cls[e]]] || 0;
    this.onCollision = null;
    this.spawnTimer = 0;
    this.density = 1;            // road classes above are already half the old spacing; the vehicle cap is halved too
    this.focus = { x: 0, z: 0 };
  }
  // ----------------------------------------------------------------- creation
  add(v) {
    v.id = v.id || 'v' + (this.nextId++);
    Object.assign(v, { v: v.v ?? 0, lat: v.lat ?? 0, latT: 0, brake: false, lights: false, spin: 0, wait: 0, stuck: 0, y: v.y ?? 0 });
    const def = MODELS[v.model]; v.len = def.L; v.def = def;
    this.list.push(v); this.byId.set(v.id, v);
    if (v.h != null) this.place(v);
    return v;
  }
  remove(v) { const i = this.list.indexOf(v); if (i >= 0) this.list.splice(i, 1); this.byId.delete(v.id); v.dead = true; this.retiring?.delete(v); }
  // (v1.2.9) done with (a race's rivals at the finish, a roadblock once you've got away): taken away once out of sight
  // instead of on the spot, where they vanished in front of you. One still under physics (a racer) brakes to a stop
  // meanwhile; one you get into is yours and stays
  retire(v) { if (v && this.byId.has(v.id) && !v.player) (this.retiring ||= new Map()).set(v, 0); }
  retireTick(dt, focus, info) {
    for (const [v, t] of this.retiring) {
      if (v.dead || v.player || v.owner || v.free || !this.byId.has(v.id)) { this.retiring.delete(v); continue; }
      const T = t + dt; this.retiring.set(v, T);
      if (v.driven && this.dyn) { this.dyn.drive(v, dt, { throttle: 0, brake: 0.6, steer: 0, handbrake: false, assists: 1 }); this.dyn.flush(v); }
      const d = Math.hypot(v.x - focus.x, v.z - focus.z);
      if (d > KILL_R || (d > 25 || T > 30) && !info?.visible?.(v.x, (v.y || 0) + 1.5, v.z, 4.5)) this.remove(v);
    }
  }
  randomModel() {
    return randomModel(this.rand());
  }
  // mopeds and electric scooters mix in with the cars, more of them on the town streets than on the A-roads
  pickModel(h) {
    const name = this.net.clsName(h >> 1);
    const town = name === 'residential' || name === 'living_street' || name === 'service' || name === 'unclassified' || name === 'tertiary';
    const r = this.rand();
    if (r < (town ? .22 : .055)) {
      const type=this.rand();
      if (!town && /motorway|trunk/.test(name)) return 'motorcycle';
      if (!town) return type<.55 ? 'motorcycle' : 'moped';
      return type<.18 ? 'dirtbike' : type<.36 ? 'motorcycle' : type<.49 ? 'moped' : type<.59 ? 'bicycle' : type<.67 ? 'bmx' : type<.83 ? 'ebike' : 'escooter';
    }
    return this.randomModel();
  }
  // the driver's temperament: most drive at about the limit and keep a sensible gap; some are cautious (under the
  // limit, long gaps, gentle on the pedals, slow away from the lights, an amber is a stop), some press on (a
  // little over, close up, quick away, through on the amber, short of patience at a right turn). Everyone takes a
  // moment to move off once the way ahead clears (so a queue pulls away one car at a time, not all at once),
  // wanders a little within the lane and lets the speed drift
  driver(v) {
    const R = () => this.rand(), r = R(), style = r < 0.18 ? 'cautious' : r < 0.84 ? 'normal' : 'assertive';
    const c = style === 'cautious', a = style === 'assertive';
    v.style = style;
    v.v0f = c ? 0.82 + R() * 0.1 : a ? 1.04 + R() * 0.12 : 0.9 + R() * 0.16;        // desired speed factor
    if (v.model === 'moped') v.v0f *= 0.62;
    if (isCycle(v.model) || v.model==='escooter') { v.v0f*=.55; v.citySpeed = v.model==='bicycle'?5.3:v.model==='bmx'?5.8:v.model==='ebike'?7.5:6.3; v.v=Math.min(v.v,v.citySpeed); }
    v.T = c ? 1.8 + R() * 0.6 : a ? 0.95 + R() * 0.3 : 1.25 + R() * 0.45; v.s0 = c ? 2.6 + R() : a ? 1.5 + R() * 0.5 : 2 + R();
    v.amax = v.model.startsWith('bus') ? 1.0 : v.model === 'escooter' ? 1.1 : v.model === 'moped' ? 1.4 : c ? 1.2 + R() * 0.4 : a ? 2.2 + R() * 0.6 : 1.6 + R() * 0.6;
    v.bc = c ? 1.8 : a ? 2.8 : 2.2;
    v.react = c ? 0.9 + R() * 0.6 : a ? 0.3 + R() * 0.3 : 0.5 + R() * 0.5;        // seconds to move off
    v.amberDec = c ? 2.4 : a ? 4.8 : 3.5;                                          // braking they'll accept to stop for an amber
    v.patience = c ? 32 : a ? 9 : 20;                                             // at a right turn, waiting on oncoming traffic
    v.wanderA = 0.05 + R() * 0.12; v.wanderF = 0.04 + R() * 0.07; v.wanderP = R() * 6.283;
  }
  spawnAt(h, s, opts = {}) {
    const model = opts.model || this.pickModel(h);
    const v = this.add({ kind: opts.kind || 'traffic', model, paint: opts.paint ?? paintFor(model, this.rand()), h, s, lane: 0, route: [h], ri: 0, v: opts.v ?? Math.min(12, this.net.speed[h >> 1] / 3.6 * 0.8), _fade: opts.fade ?? 0 });
    this.driver(v);
    if (opts.route) { v.route = opts.route; v.ri = opts.ri || 0; v.h = v.route[v.ri]; }
    v.lane = Math.floor(this.rand() * this.net.laneCount(v.h));
    if (v.model === 'moped' || v.citySpeed) v.lane = 0;   // nearside, with the kerb
    this.place(v);
    return v;
  }
  // ----------------------------------------------------------------- geometry
  laneOffset(h, lane) {
    const e = h >> 1, w = this.net.width[e], nl = Math.max(1, this.net.lanesF[e] + this.net.lanesB[e]);
    const hs = this.net.shoulder ? this.net.shoulder[e] : 0;
    // motorway carriageway: lanes start inside the nearside hard shoulder and stop at the offside hard strip
    if (hs > 0) return w / 2 - hs - (w - hs - (this.net.strip[e] || 0)) / nl * ((lane | 0) + 0.5);
    const oneway = this.net.flags[e] & F_ONEWAY;
    // each direction owns only its left half (UK). laneCount already splits a one-sided tag in two.
    const n = this.net.laneCount(h);
    const lw = (oneway ? w : w * 0.5) / n;
    const i = Math.min(Math.max(0, lane | 0), n - 1);
    return w * 0.5 - lw * (i + 0.5);
  }
  // A Hermite arc connects the two lane centres with tangents parallel to each road.
  // Route distance still governs signals, stop lines, bus stops and right of way.
  junctionArc(v,from,to,lane,nextLane) {
    // (v1.6.4: a turn back at a dead end too: it was a jump across the road and a 180 in one frame. The same Hermite
    // between the two lane ends makes a tight loop out past the end, taken at a crawl like any sharp corner)
    if(to==null || from===to || ((from>>1)===(to>>1) && (from^1)!==to)) return null;
    const L=this.net.len[from>>1];
    const span=(from^1)===to ? Math.min(5, L*.42) : Math.min(8, Math.max(4,v.len*1.4), L*.42,this.net.len[to>>1]*.42);
    if(span<.6)return null;
    const point=(h,s,i)=>{
      const t=this.frameAt(h,s,[0,0,0,0,0]), off=this.laneOffset(h,i);
      return {x:t[0]+t[4]*off,z:t[2]-t[3]*off,dx:t[3],dz:t[4]};
    };
    const a=point(from,L-span,lane), b=point(to,span,nextLane);
    const angle=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)));
    return {from,to,lane,nextLane,span,a,b,angle};
  }
  // (v1.6.4) the road at s with its direction taken over a short chord either side, not the one polyline segment's:
  // a lane's offset off the centre line swung round at each vertex in one step, so a car on the outside of a kinked
  // bend hopped sideways up to a metre at every point in the line (and its heading snapped with it)
  frameAt(h, s, out) {
    const net = this.net, L = net.len[h >> 1], t = net.at(h, s, out);
    // (symmetric, so it narrows to nothing at the ends where the junction arcs take over: the point is the chord's
    // middle, which on a straight is the road itself and at a kink rounds the corner off by a few centimetres)
    const k = Math.min(2.5, s, L - s);
    if (!(k > 0.05)) return t;
    const a = this._fa || (this._fa = [0, 0, 0, 0, 0]), b = this._fb || (this._fb = [0, 0, 0, 0, 0]);
    net.at(h, s - k, a); net.at(h, s + k, b);
    const cx = b[0] - a[0], cz = b[2] - a[2], d = Math.hypot(cx, cz);
    if (d > k * 0.8 && cx * t[3] + cz * t[4] > 0) { t[0] = (a[0] + b[0]) * 0.5; t[2] = (a[2] + b[2]) * 0.5; t[3] = cx / d; t[4] = cz / d; }
    return t;
  }
  place(v,dt=0) {
    const t = this.frameAt(v.h, v.s, this.tmp);
    const dx = t[3], dz = t[4];
    // (a little wander within the lane on the straight, none near a junction where the turning arc takes over)
    const wk = v.wanderA && !v.siren ? Math.max(0, Math.min(1, (Math.min(v.s, this.net.len[v.h >> 1] - v.s) - 10) / 10)) * Math.min(1, v.v / 4) : 0;
    const off = this.laneOffset(v.h, v.lane) + v.lat + (wk ? v.wanderA * wk * Math.sin(v.wanderP + (this.clock || 0) * v.wanderF * 6.283) : 0);
    let tx=t[0]+dz*off, tz=t[2]-dx*off, hd=Math.atan2(dz,dx) + (v.latV && v.v > 0.5 ? Math.atan2(-v.latV, Math.max(2.5, v.v)) : 0);
    const remain=this.net.len[v.h>>1]-v.s;
    let arc=v.exitArc, offset=v.s;
    if(!arc || arc.to!==v.h || v.s>arc.span){
      arc=v.entryArc; offset=-remain;
      if(arc?.from!==v.h || arc.to!==v.route?.[v.ri+1] || arc.lane!==v.lane)arc=null;
    }
    if(arc && Math.abs(offset)<=arc.span){
      const u=.5+.5*offset/arc.span, w=1-u, {a,b}=arc;
      const tangent=2*arc.span;
      hd=Math.atan2(hermiteD(u,w,tangent,a.z,b.z,a.dz,b.dz),hermiteD(u,w,tangent,a.x,b.x,a.dx,b.dx));
      tx=hermite(u,w,tangent,a.x,b.x,a.dx,b.dx)+Math.sin(hd)*v.lat;
      tz=hermite(u,w,tangent,a.z,b.z,a.dz,b.dz)-Math.cos(hd)*v.lat;
    }
    // a car knocked off its line (carPhysics.js) eases back into lane instead of snapping
    if (v._offLane && v.x != null) {
      const d = Math.hypot(tx - v.x, tz - v.z);
      if (d < 0.25 || d > 40) v._offLane = false;
      else { const k = Math.min(1, 0.6 / d) * 0.25; v.x += (tx - v.x) * k; v.z += (tz - v.z) * k; }
    }
    if (!v._offLane) { v.x = tx; v.z = tz; }
    const baseY = t[1] + 0.045;
    const prevHd = v.heading;
    v.heading = !dt || v.heading == null ? hd : lerpAngle(v.heading, hd, 1 - Math.exp(-dt * 11));
    const L = this.net.len[v.h >> 1];
    const halfWb = Math.max(0.7, (v.def?.wb ?? 2.6) * 0.5);
    const s0 = Math.max(0, v.s - halfWb), s1 = Math.min(L, v.s + halfWb);
    const y0 = this.net.at(v.h, s0, this.tmp)[1], y1 = this.net.at(v.h, s1, this.tmp)[1];
    let ty = baseY;
    let gradePitch = Math.atan2(y1 - y0, Math.max(0.5, s1 - s0));
    let roadRoll = 0;
    // Nearby visible NPC cars, buses, police, ambulances, and fire engines conform directly
    // to the rendered road/bridge triangles so tyres never sink or float on hills or cambers.
    if (v.near && this.tiles?.vehicleGround) {
      const refY = Number.isFinite(v.y) && Math.abs(v.y - baseY) < 1.5 ? v.y : baseY;
      const gC = this.tiles.vehicleGround(v.x, v.z, refY);
      if (gC != null && Math.abs(gC - baseY) < 1.2) {
        const fx = Math.cos(v.heading), fz = Math.sin(v.heading);
        const gF = this.tiles.vehicleGround(v.x + fx * halfWb, v.z + fz * halfWb, gC);
        const gR = this.tiles.vehicleGround(v.x - fx * halfWb, v.z - fz * halfWb, gC);
        if (gF != null && gR != null && Math.abs(gF - gR) < 1.4) {
          ty = Math.max(gC, (gF + gR) * 0.5);
          gradePitch = Math.atan2(gF - gR, halfWb * 2);
        } else {
          ty = gC;
        }
        if (v.def?.wheels !== 2) {
          const rx = -fz, rz = fx, hw = Math.max(0.4, (v.def?.W ?? v.def?.w ?? 1.8) * 0.42);
          const gL = this.tiles.vehicleGround(v.x - rx * hw, v.z - rz * hw, ty);
          const gRt = this.tiles.vehicleGround(v.x + rx * hw, v.z + rz * hw, ty);
          if (gL != null && gRt != null && Math.abs(gL - gRt) < 0.7) {
            roadRoll = Math.max(-0.22, Math.min(0.22, Math.atan2(gL - gRt, hw * 2)));
            ty = Math.max(ty, (gL + gRt) * 0.5);
          }
        }
      }
    }
    const dy = Number.isFinite(v.y) ? Math.abs(ty - v.y) : 99;
    v.y = dy < 0.08 || dy >= 1.5 || !dt ? ty : v.y + (ty - v.y) * Math.min(1, dt * 22);
    // pitch from actual road grade + gentle acceleration squat / braking nose-dive
    const dive = v.accSmooth != null ? Math.max(-0.04, Math.min(0.025, -v.accSmooth * 0.0055)) : 0;
    const targetPitch = Math.max(-0.32, Math.min(0.32, gradePitch + dive));
    v.pitch = !dt || v.pitch == null ? targetPitch : v.pitch + (targetPitch - v.pitch) * Math.min(1, dt * 16);
    // road camber roll + subtle cornering body roll so vehicles hug cambered hills naturally
    let bodyRoll = 0;
    if (dt > 0.001 && prevHd != null) {
      let dH = v.heading - prevHd;
      while (dH > Math.PI) dH -= Math.PI * 2;
      while (dH < -Math.PI) dH += Math.PI * 2;
      bodyRoll = Math.max(-0.07, Math.min(0.07, -(dH / dt) * Math.min(v.v || 0, 22) * 0.009));
      v.yawR = (v.yawR || 0) + (Math.max(-1.5, Math.min(1.5, dH / dt)) - (v.yawR || 0)) * Math.min(1, dt * 6);
    }
    const targetRoll = Math.max(-0.26, Math.min(0.26, roadRoll + bodyRoll));
    v.roll = !dt || v.roll == null ? targetRoll : v.roll + (targetRoll - v.roll) * Math.min(1, dt * 10);
  }
  // ----------------------------------------------------------------- routing
  extend(v) {
    // ensure the route has a next half-edge after the current one
    if (v.ri + 1 < v.route.length) return;
    if (v.fixedRoute) return;
    const end = this.net.endNode(v.h);
    if (!v.citySpeed && v.dest != null && this.routeBudget > 0 && end !== v.dest) {
      this.routeBudget--;
      const r = this.net.route(end, v.dest, { limit: v.kind === 'police' ? 40000 : 9000 });
      if (r && r.length) { v.route = [v.h, ...r]; v.ri = 0; return; }
      v.dest = null;
    }
    // weighted random continuation, no U-turns
    const outs = this.net.outD.get(end).filter(h => (!v.citySpeed || !/motorway|trunk/.test(this.net.clsName(h>>1))) && ((h >> 1) !== (v.h >> 1) || this.net.outD.get(end).length===1));
    if (!outs.length) {
      // a one-way carriageway that runs out (the motorway at the edge of the mapped area) is never driven
      // back against its traffic: the car waits at the end and is recycled as soon as nobody can see it
      if (this.net.flags[v.h >> 1] & F_ONEWAY) { v.route = [v.h]; v.ri = 0; v.deadEnd = true; return; }
      v.route = [v.h, v.h ^ 1]; v.ri = 0; return;
    }
    let tot = 0; const w = outs.map(h => { const r = this.rank[h >> 1]; const x = r <= 1 ? 0.15 : r * r; tot += x; return x; });
    let r = this.rand() * tot, pick = outs[0];
    for (let i = 0; i < outs.length; i++) { r -= w[i]; if (r <= 0) { pick = outs[i]; break; } }
    v.route = [v.h, pick]; v.ri = 0;
    // entering a roundabout: choose the exit now so the approach lane can match it
    if ((this.net.flags[pick >> 1] & F_ROUNDABOUT) && !(this.net.flags[v.h >> 1] & F_ROUNDABOUT)) this.planRoundabout(v);
  }
  planRoundabout(v) {
    const net = this.net; let h = v.route[v.route.length - 1];
    for (let k = 0; k < 12; k++) {
      const end = net.endNode(h), outs = net.outD.get(end).filter(o => (o >> 1) !== (h >> 1));
      const ring = outs.find(o => net.flags[o >> 1] & F_ROUNDABOUT), exits = outs.filter(o => !(net.flags[o >> 1] & F_ROUNDABOUT) && this.rank[o >> 1] > 1);
      if (exits.length && (!ring || this.rand() < 0.45)) { v.route.push(exits[Math.floor(this.rand() * exits.length)]); return; }
      if (!ring) return;
      v.route.push(ring); h = ring;
    }
  }
  // turn at the end of half-edge h into nh: 'left' | 'right' | 'through' (UK: left is nearside)
  turnOf(h, nh) {
    const net = this.net, a = net.at(h, net.len[h >> 1] - 0.5, this.tmpT || (this.tmpT = [0, 0, 0, 0, 0])), dx = a[3], dz = a[4];
    const b = net.at(nh, Math.min(net.len[nh >> 1], 6), this.tmpT2 || (this.tmpT2 = [0, 0, 0, 0, 0]));
    const ex = b[0] - a[0], ez = b[2] - a[2], l = Math.hypot(ex, ez) || 1;
    const left = (ex * dz - ez * dx) / l;   // component along (dz,-dx), the left of travel
    if ((h >> 1) === (nh >> 1)) return 'right';   // U-turn
    return left > 0.5 ? 'left' : left < -0.5 ? 'right' : 'through';
  }
  // exit direction for a planned route through a roundabout (relative to the approach)
  roundaboutTurn(v) {
    const net = this.net; let i = v.ri + 1;
    while (i < v.route.length && (net.flags[v.route[i] >> 1] & F_ROUNDABOUT)) i++;
    if (i >= v.route.length) return null;
    const a = net.at(v.h, net.len[v.h >> 1] - 0.5, [0, 0, 0, 0, 0]), b = net.at(v.route[i], 2, [0, 0, 0, 0, 0]);
    // component of the exit direction along the approach's left (dz,-dx), as in turnOf
    return { exitIndex: i, left: b[3] * a[4] - b[4] * a[3], dot: a[3] * b[3] + a[4] * b[4] };
  }
  // lane wanted for the coming manoeuvre on a multi-lane approach, or null for no preference
  wantedLane(v) {
    const net = this.net, h = v.h, e = h >> 1, nl = net.laneCount(h), nh = v.route[v.ri + 1];
    const psv = net.psv && net.psv[e] && nl > 1;
    if (v.kind === 'bus' && psv) return 0;                      // buses keep to the nearside bus lane
    if (nl < 2 || nh == null) return psv ? Math.max(1, Math.min(v.lane, nl - 1)) : null;
    let turn;
    if ((net.flags[nh >> 1] & F_ROUNDABOUT) && !(net.flags[e] & F_ROUNDABOUT)) {
      const r = this.roundaboutTurn(v);
      // UK: left or straight ahead (up to 12 o'clock) from the left lane, further round from the right lane
      turn = !r ? null : (r.left > 0.3 ? 'left' : r.dot > 0.5 ? 'through' : 'right');
      if (turn === 'through') return 0;
    } else if (net.flags[e] & F_ROUNDABOUT) {
      // on the ring: move to the outer (left) lane before taking the exit
      return !(net.flags[nh >> 1] & F_ROUNDABOUT) ? 0 : null;
    } else turn = this.turnOf(h, nh);
    const tl = this.turnLanesOf(h);
    if (tl) {
      const ok = tl.map((t, i) => [t, i]).filter(([t]) => turn === 'left' ? /left/.test(t) : turn === 'right' ? /right/.test(t) : /through|^none$|^$/.test(t)).map(([, i]) => i);
      if (ok.length) return ok.includes(v.lane) ? v.lane : ok.reduce((a, b) => Math.abs(b - v.lane) < Math.abs(a - v.lane) ? b : a);
    }
    if (turn === 'left') return 0;
    if (turn === 'right') return nl - 1;                        // UK: right turns from the offside lane
    if (psv && v.lane === 0) return 1;                          // others stay out of the bus lane
    return null;
  }
  // OSM turn:lanes for half-edge h, left to right (lane 0 is the nearside), when Astra's data has it
  turnLanesOf(h) {
    const net = this.net; if (!net.turnLanes) return null;
    const k = net.turnLanes[h]; if (k == null || k < 0) return null;
    const c = this._tl || (this._tl = new Map()); if (c.has(k)) return c.get(k);
    const str = net.names[k]; const arr = typeof str === 'string' && str.length ? str.split('|').map(x => x.trim()) : null;
    const res = arr && arr.length === net.laneCount(h) ? arr : null; c.set(k, res); return res;
  }
  // move into lane `to` if there is room; the lateral offset eases across instead of snapping
  changeLane(v, to, occ) {
    if (to === v.lane) return true;
    const l = occ.get(v.h) || [];
    if (l.some(o => o !== v && o.lane === to && o.s > v.s - 10 && o.s < v.s + 8)) return false;
    const before = this.laneOffset(v.h, v.lane);
    v.lane = to; v.lat += before - this.laneOffset(v.h, to);
    return true;
  }
  // right turns give way to oncoming traffic going ahead or turning left (not at signals with a red for them)
  oncoming(v, node, occ) {
    const net = this.net, a = net.at(v.h, net.len[v.h >> 1] - 0.5, this.tmpO || (this.tmpO = [0, 0, 0, 0, 0])), dx = a[3], dz = a[4];
    const ID = net.inD;
    for (let ii = ID.off[node], iEnd = ID.off[node + 1]; ii < iEnd; ii++) {
      const h = ID.list[ii];
      if (h === v.h || (h >> 1) === (v.h >> 1)) continue;
      const L = net.len[h >> 1], b = net.at(h, L - 0.5, this.tmpO2 || (this.tmpO2 = [0, 0, 0, 0, 0]));
      if (b[3] * dx + b[4] * dz > -0.7) continue;             // not opposing
      const l = occ.get(h); if (!l) continue;
      for (let i = l.length - 1; i >= 0; i--) {
        const o = l[i], d = L - o.s;
        if (d > 45) break;
        if (o.v > 1.2 && d / Math.max(o.v, 1) < 4.5) { const onh = o.route[o.ri + 1]; if (onh == null || this.turnOf(h, onh) !== 'right') return true; }
      }
    }
    return false;
  }
  // ----------------------------------------------------------------- 2D spatial index (zero-allocation per frame)
  buildSpatial(focus) {
    const sp = this.spatial ||= new Map(), spare = this._spSpare ||= [];
    for (const l of sp.values()) { l.length = 0; spare.push(l); }
    sp.clear();
    const R2 = 360 * 360;
    for (let i = 0; i < this.list.length; i++) {
      const v = this.list[i];
      if (v.dead || v.hidden || v.raceHidden || v.x == null) continue;
      const dx = v.x - focus.x, dz = v.z - focus.z;
      if (dx * dx + dz * dz > R2) continue;
      const key = (Math.floor(v.x / 16) * 65536) + Math.floor(v.z / 16);
      let l = sp.get(key); if (!l) sp.set(key, l = spare.pop() || []);
      l.push(v);
    }
    return sp;
  }
  vehiclePriority(v) {
    const r = v.h != null ? (this.rank[v.h >> 1] || 0) : 0;
    const idNum = parseInt(String(v.id || '0').replace(/\D+/g, ''), 10) || 0;
    return (v.player ? 1e8 : 0) + (v.siren ? 1e7 : 0) + (v.kind === 'bus' ? 1e6 : 0) + r * 1e4 - (idNum % 9999);
  }
  // Full 2D spatial swept-box + crossing-intersection gap check across all edges, merges, roundabouts & parked cars.
  // Prevents vehicles from ever driving through one another at junctions, bends, lane changes or merges.
  spatialGap(v, gap, lv, lead) {
    const sp = this.spatial;
    if (!sp || !sp.size || v.x == null) return { gap, lv, lead };
    const hd = v.heading || 0, c = Math.cos(hd), s = Math.sin(hd);
    const vLen = v.len || 4.4, vW = v.def?.W || 1.9, vv = v.v || 0;
    const look = Math.min(34, Math.max(12, vv * 2.3 + vLen));
    const cx0 = Math.floor((Math.min(v.x, v.x + c * look) - 6) / 16);
    const cx1 = Math.floor((Math.max(v.x, v.x + c * look) + 6) / 16);
    const cz0 = Math.floor((Math.min(v.z, v.z + s * look) - 6) / 16);
    const cz1 = Math.floor((Math.max(v.z, v.z + s * look) + 6) / 16);
    const myPrio = this.vehiclePriority(v);
    const vy = v.y || 0;

    for (let cx = cx0; cx <= cx1; cx++) for (let cz = cz0; cz <= cz1; cz++) {
      const cell = sp.get(cx * 65536 + cz); if (!cell) continue;
      for (let i = 0; i < cell.length; i++) {
        const o = cell[i];
        if (o === v || o.dead || o.hidden || o.raceHidden) continue;
        if (v.thru === o && v.thruT > 0) continue;   // (gridlock: this one is crept past, update)
        if (Math.abs(vy - (o.y || 0)) > 2.4) continue; // separate bridge/flyover level
        const dx = o.x - v.x, dz = o.z - v.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > (look + 10) * (look + 10)) continue;
        const ahead = dx * c + dz * s;
        // (v1.6.4) the corridor bends with the road (the car's own turn rate): a straight one swept across the next lane
        // or the oncoming side on every bend, and cars braked hard for traffic they were never going to meet
        const kc = vv > 2 && v.yawR ? v.yawR / vv : 0;
        const lat = -dx * s + dz * c - Math.max(-4, Math.min(4, 0.5 * kc * Math.max(0, ahead) * Math.max(0, ahead)));
        const oLen = o.len || 4.4, oW = o.def?.W || 1.9;
        const ohd = o.heading || 0, oc = Math.cos(ohd), os = Math.sin(ohd);
        const dotDir = c * oc + s * os;
        const absCos = Math.abs(dotDir), absSin = Math.abs(-s * oc + c * os);
        const oHalfAhead = oLen * 0.5 * absCos + oW * 0.5 * absSin;
        const oHalfLat = oW * 0.5 * absCos + oLen * 0.5 * absSin;
        const latMargin = o.parked ? 0.14 : 0.34;
        const clearLat = vW * 0.5 + oHalfLat + latMargin;

        // 1. Direct swept corridor ahead (same lane, merge, angled car blocking junction, or encroaching parked car)
        if (ahead > -0.3 && ahead < look + oHalfAhead && Math.abs(lat) < clearLat) {
          // Don't brake for oncoming vehicles cleanly in the opposite lane
          const oncomingClean = dotDir < -0.65 && Math.abs(lat) > (vW + oW) * 0.48;
          if (!oncomingClean) {
            // Siren vehicles squeeze past yielding cars pulling onto the kerb
            if (v.siren && o.yieldTo > 0 && Math.abs(lat) > (vW + oW) * 0.42) continue;
            const g = ahead - vLen * 0.5 - oHalfAhead;
            // Deterministic deadlock breaker: if two cars at a junction are mutually stopped facing each other at an angle
            const bothStopped = vv < 0.45 && (o.v || 0) < 0.45 && !o.parked && !o.player && !o.crashed && !o.brokenDown && !o.atStop;
            const deadlocked = bothStopped && (v.wait || 0) > 2.0 && (o.wait || 0) > 2.0 && dotDir < 0.55 && myPrio > this.vehiclePriority(o);
            if (!deadlocked && g > -vLen * 0.65 && g < gap) {
              gap = Math.max(0.01, g);
              lv = o.parked ? 0 : Math.max(0, (o.v || 0) * Math.max(0, dotDir));
              lead = o;
            }
          }
        }

        // 2. Predictive crossing-path check (vehicles intersecting at junctions/roundabouts before entering the box)
        if (!o.parked && (o.v || 0) > 0.8 && Math.abs(dotDir) < 0.72 && ahead > 0.5 && ahead < look) {
          const ov = o.v || 0;
          const vvx = c * Math.max(vv, 4.5), vvz = s * Math.max(vv, 4.5);
          const ovx = oc * ov, ovz = os * ov;
          const rvx = ovx - vvx, rvz = ovz - vvz;
          const rv2 = rvx * rvx + rvz * rvz;
          if (rv2 > 0.25) {
            const tCpa = Math.max(0, Math.min(2.6, -(dx * rvx + dz * rvz) / rv2));
            if (tCpa > 0.05) {
              const cx2 = dx + rvx * tCpa, cz2 = dz + rvz * tCpa;
              const minSep = (vLen + oLen) * 0.34 + 0.85;
              if (cx2 * cx2 + cz2 * cz2 < minSep * minSep) {
                // Who arrives first? Yield if the other vehicle is closer/faster, is the player, or has higher priority
                const oAheadToUs = (-dx) * oc + (-dz) * os;
                const tMe = ahead / Math.max(vv, 3.5);
                const tOther = Math.max(0, oAheadToUs) / Math.max(ov, 2.5);
                const shouldYield = o.player || o.siren || (tOther < tMe + 0.35) || (Math.abs(tOther - tMe) <= 0.35 && this.vehiclePriority(o) > myPrio);
                if (shouldYield) {
                  const stopG = Math.max(0.05, ahead - vLen * 0.5 - oW * 0.65 - 1.8);
                  if (stopG < gap) { gap = stopG; lv = 0; lead = o; }
                }
              }
            }
          }
        }
      }
    }
    return { gap, lv, lead };
  }
  // ----------------------------------------------------------------- main update
  update(dt, focus, camInfo) {
    this.focus = focus; this.clock = (this.clock || 0) + dt;
    this.routeBudget = 3;
    const net = this.net;
    // occupancy buckets per half-edge
    // (one map and its lists reused every frame: rebuilding them made garbage for every car, every frame)
    const occ = this.occ ||= new Map(), spare = this._occSpare ||= [];
    for (const l of occ.values()) { l.length = 0; spare.push(l); }
    occ.clear();
    for (const v of this.list) {
      if (v.parked || v.h == null || v.player || v.driven) continue;
      let l = occ.get(v.h); if (!l) occ.set(v.h, l = spare.pop() || []); l.push(v);
    }
    for (const l of occ.values()) if (l.length > 1) l.sort(byS);
    this.buildSpatial(focus);
    const R2 = FULL_R * FULL_R;
    for (const v of this.list) {
      if (v.parked || v.player || v.h == null || v.raceHidden) continue;
      const dx = v.x - focus.x, dz = v.z - focus.z, d2 = dx * dx + dz * dz;
      v.near = d2 < R2;
      // traffic around the inactive brother waits where it is until he is played again
      v.frozen = v.kind !== 'police' && d2 > BUBBLE_R * BUBBLE_R && this.nearAnchor(v);
      // (v1.6.3) on fire or burnt out: it stays where it is, whoever was driving it
      if ((v.burning || v.burnt) && !v.armoured) { v.v = 0; v.crashed = true; v.siren = false; if (!v.driven && !v.offroad) continue; }
      if (v.frozen || v.offroad || v.driven) continue;     // off-road police are moved by police.js, pursuit cars by wanted.js
      if (v.crashed || v.brokenDown) { v.v = 0; v.brake = true; v.hazard = true; continue; }
      v.tick=(v.tick||0)+dt;
      if(v.near || v.tick>=.35 || v.s+v.v*dt>=net.len[v.h>>1]){
        this.drive(v,v.tick,occ,dt); v.tick=0;
      } else {
        // Even on cheap far ticks, never telescope into a slower/stopped car ahead on the same edge
        this.leaderGap(v, occ);
        const step = Math.min(v.v * dt, Math.max(0, this.lgGap - 1.6));
        v.s += step;
        if (step < v.v * dt * 0.5) v.v = Math.min(v.v, this.lgV);
        this.place(v, dt);
      }
      v.spin = (v.spin + v.v * dt / v.def.wr) % (Math.PI * 2);
      v.lights = lightsWanted(!!v.lights, camInfo.night, camInfo.rain, camInfo.fog || 0, driverThreshold(v));   // (v1.2.8: lightsOn.js)
    }
    // (v1.6.4) gridlock: a ring of cars at a junction each waiting on the next (their look-ahead corridors cross), so
    // nobody ever moves. Every half second a car stood a while follows who it's waiting on; when the chain comes back
    // round to it, the one in the ring with the most room in front creeps past the car its corridor caught
    if ((this.glT = (this.glT || 0) - dt) <= 0) {
      this.glT = 0.5;
      for (const v of this.list) {
        if (v.thruT > 0) { v.thruT -= 0.5; if (v.thruT <= 0) v.thru = null; }
        if (!(v.wait > 5) || !v.leadObj || v.parked || v.player) continue;
        const ring = [v]; let c = v.leadObj;
        for (let k = 0; k < 10 && c && c !== v && c.leadObj && !(c.thruT > 0); k++) { ring.push(c); c = c.leadObj; }
        if (c !== v || ring.length < 2) continue;
        let best = null; for (const r of ring) if (r.spLead && !r.player && (!best || (r.leadGap ?? 0) > (best.leadGap ?? 0))) best = r;
        if (best) { best.thru = best.spLead; best.thruT = 4; }
      }
    }
    if (this.retiring?.size) this.retireTick(dt, focus, camInfo);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) { this.spawnTimer = 0.4; this.maintain(focus, camInfo); }
    for (const [k, t] of this.zebraBusy) { if (t < this.sig.t) this.zebraBusy.delete(k); }
  }
  leaderGap(v, occ) {
    const net = this.net, L = net.len[v.h >> 1];
    let gap = 1e9, lv = 0, lead = null;
    const l = occ.get(v.h);
    if (l) for (const o of l) {
      if (o === v || o.s <= v.s) continue;
      if (v.siren && o.yieldTo > 0 && o.v < 8) continue;        // blue lights squeeze past cars pulling over
      if (o.lane !== v.lane && Math.abs(o.lat - v.lat) < 1.2 && net.laneCount(v.h) > 1) continue;
      if (v.passing && Math.abs((o.lat || 0) - (v.lat || 0)) > 1.6) continue;   // overtaking in the opposing lane
      const g = o.s - v.s - o.len / 2 - v.len / 2;
      if (g < gap) { gap = g; lv = o.v; lead = o; }
      break;
    }
    if (gap > 60 || gap === 1e9) {
      const nh = v.route[v.ri + 1];
      if (nh != null) {
        const l2 = occ.get(nh);
        if (l2 && l2.length) { const o = l2[0]; const g = L - v.s + o.s - o.len / 2 - v.len / 2; if (g < gap) { gap = g; lv = o.v; lead = o; } }
      }
    }
    // (the result in fields, not a new array per car per frame)
    this.lgGap = gap; this.lgV = lv; this.lgLead = lead;
  }
  // Is the stationary thing ahead something to drive round, rather than the back of a queue? Only a car that has
  // crashed or broken down, a bus at its stop, a police car at a scene, a parked car or the player in the lane.
  // (Overtaking anything stationary sent whole queues at red lights down the wrong side of the road.)
  blocking(lead) {
    if (!lead) return false;
    if (lead === 'obstacle') return true;
    return !!(lead.crashed || lead.brokenDown || lead.hazard || lead.parked || lead.status === 'onscene' || lead.atStop);
  }
  drive(v, dt, occ, moveDt=dt) {
    const net = this.net, e = v.h >> 1, L = net.len[e];
    this.extend(v);
    let vmax = Math.max(4, (net.speed[e] / 3.6) * (v.v0f || 1) * (v.siren ? 1.35 : 1)) * (v.slow || 1);
    // (v1.4.5) a police car in pursuit on the lanes isn't held to a 35% margin over the limit: it goes as fast as the
    // road allows (bends still slow it, below), and faster the further it is from you (wanted.js sets v.chase)
    if (v.siren && v.law?.mode === 'road') vmax = Math.max(vmax * 1.45, 22 * (v.slow || 1)) * (v.chase || 1);
    else if (v.citySpeed) vmax = Math.min(vmax,v.citySpeed);
    if (v.wanderP != null && !v.siren && !v.busData) vmax *= 1 + 0.035 * Math.sin((this.clock || 0) * 0.45 + v.wanderP * 1.7);
    // Natural mid-edge road curvature speed adaptation: ease off into bends and accelerate smoothly out
    if (v.near && L > 18 && v.v > 5) {
      const p0 = net.at(v.h, Math.min(L, v.s + 2), this.tmp);
      const d0x = p0[3], d0z = p0[4];
      const p1 = net.at(v.h, Math.min(L, v.s + 16), this.tmp2 || (this.tmp2 = [0, 0, 0, 0, 0]));
      const cos1 = Math.max(-1, Math.min(1, d0x * p1[3] + d0z * p1[4]));
      if (cos1 < 0.985) {
        const ang = Math.acos(cos1);
        const curv = ang / 14;
        vmax = Math.min(vmax, Math.max(4.5, Math.sqrt(3.6 / Math.max(0.005, curv))));
      }
    }
    this.leaderGap(v, occ); let gap = this.lgGap, lv = this.lgV, lead = this.lgLead; const laneLead = lead;
    // Full 2D spatial vehicle-to-vehicle check (catches cross-traffic, merges, roundabouts, parked cars & overlapping lanes)
    if (v.near && this.spatial?.size) {
      const sg = this.spatialGap(v, gap, lv, lead);
      gap = sg.gap; lv = sg.lv; lead = sg.lead;
    }
    let stopAt = 1e9;
    const rem = L - v.s;
    const next=v.route[v.ri+1];
    if(next!=null && rem<36){
      const arc=v.entryArc;
      if(!arc || arc.from!==v.h || arc.to!==next || arc.lane!==v.lane)
        v.entryArc=this.junctionArc(v,v.h,next,v.lane,Math.min(v.lane,net.laneCount(next)-1));
      if(v.entryArc?.angle>.25){
        const cornerSpeed=Math.sqrt(2.8*v.entryArc.span / v.entryArc.angle);
        vmax=Math.min(vmax,Math.sqrt(cornerSpeed**2+4.4*Math.max(0,rem-v.entryArc.span)));
      }
    }
    // signals
    const approaches = net.stopAt.get(v.h);
    if (approaches && !v.siren) for (const [ci,g,stop] of approaches) {
      const a = this.sig.aspect(ci, g);
      const dStop = stop - v.s;
      if (dStop > -0.5 && (a === 'R' || a === 'RA' || (a === 'A' && dStop > v.v * v.v / (2 * (v.amberDec || 3.5))))) stopAt = Math.min(stopAt, dStop);
    }
    // give way / stop / roundabout entry at the end of this half-edge
    const ctrl = (v.h & 1) ? net.ctrlA[e] : net.ctrlB[e];
    if (ctrl && ctrl !== 3 && rem < 30 && !v.siren) {
      const end = net.endNode(v.h);
      if (ctrl === 2 && !v.stopped) { if (v.v < 0.3 && rem < 3) v.stopped = true; else stopAt = Math.min(stopAt, rem - 1.5); }
      if (this.conflict(v, end, occ)) stopAt = Math.min(stopAt, rem - 1.5);
    }
    if (rem > 30) v.stopped = false;
    // lane choice for the next turn (turn:lanes, else UK rules), roundabout lanes and bus lanes
    if (rem < 90 && rem > 10 && !v.passing) { const wl = this.wantedLane(v); if (wl != null && wl !== v.lane) this.changeLane(v, wl, occ); }
    // right turns give way to oncoming traffic (patience runs out after ~20 s, then they nose through a gap)
    const nhT = v.route[v.ri + 1];
    if (nhT != null && rem < 22 && !v.siren && !(net.flags[e] & F_ROUNDABOUT) && net.inD.get(net.endNode(v.h)).length > 2 && this.turnOf(v.h, nhT) === 'right') {
      v.rtWait = v.v < 0.5 ? (v.rtWait || 0) + dt : (v.rtWait || 0);
      if (this.oncoming(v, net.endNode(v.h), occ) && v.rtWait < (v.patience || 20)) stopAt = Math.min(stopAt, rem - 2);
    } else if (rem > 30) v.rtWait = 0;
    // indicators: siren kerb pull-over, bus kerb pull-in/out, overtaking, or coming turn from ~40 m out (UK left = nearside)
    const nhI = v.route[v.ri + 1];
    if (nhI != null && (v._ih !== v.h || v._inh !== nhI)) { v._ih = v.h; v._inh = nhI; v._turn = (net.flags[e] & F_ROUNDABOUT) ? null : this.turnOf(v.h, nhI); }
    v.ind = v.yieldTo > 0 ? 1 : v.busInd ? v.busInd : v.passing && Math.abs(v.lat - v.latT) > 0.3 ? 2 : nhI != null && rem < 40 && v._turn === 'left' ? 1 : nhI != null && rem < 40 && v._turn === 'right' ? 2 : 0;
    // demand-actuated signals: approaching vehicles register on the detector
    if (approaches && this.sig.detect) for (const [ci, g, stop] of approaches) if (stop - v.s < 60 && stop - v.s > -2) this.sig.detect(ci, g);
    // don't block the junction: next half-edge jammed at its entry
    const nh = v.route[v.ri + 1];
    if (nh != null && rem < 25) {
      const l2 = occ.get(nh);
      if (l2 && l2.length && l2[0].s < l2[0].len + 2 && l2[0].v < 1 && l2[0] !== v) stopAt = Math.min(stopAt, rem - 1.5);
    }
    // zebra / crossing occupancy (look 38 m ahead so drivers brake early and politely)
    const crs = net.crossByEdge.get(e);
    if (crs && !v.siren) for (const c of crs) {
      const cs = (v.h & 1) ? L - c.s : c.s; const d = cs - v.s;
      if (d > 0 && d < 38 && this.zebraBusy.has(e + ':' + Math.round(c.s))) stopAt = Math.min(stopAt, d - 3);
    }
    // overtake / change lane when blocked by a stationary obstacle
    if (gap < 14 && lv < (v.siren ? 3 : 0.5) && stopAt > gap + 2 && (v.siren || this.blocking(lead))) {
      v.stuck += dt;
      if (v.stuck > (v.siren ? 1 : 4)) this.tryPass(v, occ);
    } else { v.stuck = Math.max(0, v.stuck - dt); if (v.passing) { v.passT = (v.passT || 0) + dt; if ((gap > 18 && v.s > (v.passUntil ?? -1e9)) || v.passT > 7) { v.passing = false; v.latT = 0; v.passT = 0; } } }
    // responding police: pull up ~10 m short of the scene when it lies ahead on this road; a taxi picking up or
    // dropping off (taxis.js): right at its spot
    if (v.target && (v.status === 'responding' || v.status === 'pickup')) {
      const cab = v.status === 'pickup', step = cab ? 1.5 : 6, near = cab ? 2.6 : 16, short = cab ? 0.5 : 10;
      for (let k = 0; k <= 90; k += step) {
        const t = this.net.at(v.h, Math.min(L, v.s + k), this.tmp2 || (this.tmp2 = [0, 0, 0, 0, 0]));
        if (Math.hypot(t[0] - v.target.x, t[2] - v.target.z) < near) { stopAt = Math.min(stopAt, Math.max(0.5, k - short)); break; }
        if (v.s + k >= L) break;
      }
    }
    // bus stops
    if (v.busData && this.busStop) { const bs = this.busStop(v); stopAt = Math.min(stopAt, bs); v.atStop = bs < 2.5 && v.v < 0.5; }
    // player vehicle / people standing in the carriageway ahead
    if (this.obstacles) {
      const c = Math.cos(v.heading), sn = Math.sin(v.heading);
      for (const o of this.obstacles) {
        const dx = o.x - v.x, dz = o.z - v.z; if (dx * dx + dz * dz > 50 * 50) continue;
        const ahead = dx * c + dz * sn, lat = -dx * sn + dz * c;
        if (ahead > 0 && Math.abs(lat) < (o.r || 1) + 1.1) { const g = ahead - v.len / 2 - (o.r || 1); if (g < gap) { gap = Math.max(0.01, g); lv = o.v || 0; lead = 'obstacle'; } }
      }
    }
    const carGap = gap, carLead = lead;
    v.leadObj = lead && typeof lead === 'object' ? lead : null; v.spLead = v.leadObj && v.leadObj !== laneLead ? v.leadObj : null; v.leadGap = gap;
    if (stopAt < gap) { gap = Math.max(0.01, stopAt); lv = 0; lead = null; }
    // emergency sirens (police, fire, ambulance): pull cleanly to the left kerb with left indicator
    if (v.yieldTo > 0) {
      v.yieldTo -= dt;
      const kerb = Math.min(1.2, Math.max(0.8, (net.width[e] || 6) * 0.2));
      v.latT = Math.max(v.latT, kerb);
      v.ind = 1;
    }
    // IDM with jerk-limited smooth pedal response (human-like braking/acceleration, urgent braking stays instant)
    const s0 = v.s0 || 2, T = v.T || 1.4, a = v.amax || 1.8, b = v.bc || 2.2;
    const dv = v.v - lv;
    const sStar = s0 + Math.max(0, v.v * T + v.v * dv / (2 * Math.sqrt(a * b)));
    let acc = a * (1 - Math.pow(v.v / vmax, 4) - Math.pow(sStar / Math.max(0.1, gap), 2));
    acc = Math.max(-8.5, Math.min(a, acc));
    // standing: a moment's reaction before moving off once the way clears (not for blue lights)
    if (v.v < 0.3 && !v.siren && v.react) { if (acc > 0.15) { v.goT = (v.goT || 0) + dt; if (v.goT < v.react) acc = Math.min(acc, 0); } else v.goT = 0; }
    else if (v.v > 1) v.goT = 0;
    const smoothRate = acc < -3.5 || gap < 4 ? 16 : 4.5;
    v.accSmooth = v.accSmooth == null ? acc : v.accSmooth + (acc - v.accSmooth) * Math.min(1, dt * smoothRate);
    v.v = Math.max(0, v.v + v.accSmooth * dt);
    if (gap < 0.35 && lv < 0.15) { v.v = 0; v.accSmooth = Math.min(0, v.accSmooth); }
    v.brake = v.accSmooth < -0.65 || (v.v < 0.2 && gap < 20) || (v.yieldTo > 0 && v.v > 1.5);
    v.wait = v.v < 0.3 ? v.wait + dt : 0;
    // Hard anti-penetration guard: never advance physically into another vehicle's bounding box
    let stepDist = v.v * moveDt;
    if (carLead && carGap < 2.2) {
      const safeAdvance = Math.max(0, carGap - 0.25);
      if (stepDist > safeAdvance) {
        stepDist = safeAdvance;
        if (carGap < 0.5) v.v = Math.min(v.v, lv);
      }
    }
    v.s += stepDist;
    // (v1.6.4) a lane change or a pull-in is steered at a human rate (about a lane in three seconds, quicker on blue
    // lights), and the car points the way it's moving (place, below): before, a 3 m change started at near 5 m/s sideways
    // with the body still square to the road, so cars crabbed across
    { const want = (v.latT - v.lat) * Math.min(1, dt * 1.6), cap = (v.siren ? 3 : Math.min(1.3, 0.35 + v.v * 0.09)) * dt, d = Math.max(-cap, Math.min(cap, want));
      v.lat += d; v.latV = dt > 1e-4 ? d / dt : 0; }
    // advance across half-edges
    let guard = 0;
    while (v.s >= net.len[v.h >> 1] && guard++ < 6) {
      v.s -= net.len[v.h >> 1];
      if (v.fixedRoute && v.ri + 1 >= v.route.length) { v.fixedRoute = false; v.busData = null; v.notInService = true; } // bus route left the map area: carry on as traffic
      this.extend(v);
      v.ri++;
      if (v.ri >= v.route.length) { v.ri = v.route.length - 1; v.s = net.len[v.h >> 1] - 0.1; v.v = 0; break; }
      const nh2 = v.route[v.ri];
      v.exitArc = v.entryArc?.to===nh2 ? v.entryArc : null; v.entryArc=null;
      v.h = nh2;
      v.lane = Math.min(v.lane, net.laneCount(v.h) - 1);
      // a pass that wasn't finished does not carry onto the next street (that left cars on the wrong side)
      // (v1.6.4: steered back over the next few metres, not jumped: zeroing lat here moved a car mid lane change or
      // pulled over for a siren up to a lane sideways in one frame)
      if ((nh2 >> 1) !== e) { v.latT = 0; v.passing = false; v.passT = 0; }
      if (v.fixedRoute && v.onEdge) v.onEdge(v);
      if (!v.fixedRoute && v.route.length > 64 && v.ri > 32) { v.route = v.route.slice(v.ri); v.ri = 0; }
    }
    this.place(v,moveDt);
  }
  conflict(v, node, occ) {
    // any higher-priority approaching vehicle within 35 m of the node (or on the roundabout)
    const net = this.net;
    const ID = net.inD, OD = net.outD;
    for (let ii = ID.off[node], iEnd = ID.off[node + 1]; ii < iEnd; ii++) {
      const h = ID.list[ii];
      if (h === v.h) continue;
      const e = h >> 1;
      const ctrl = (h & 1) ? net.ctrlA[e] : net.ctrlB[e];
      const ring = net.flags[e] & F_ROUNDABOUT;
      if (ctrl !== 0 && !ring) continue;  // they also have to give way
      const l = occ.get(h); if (!l) continue;
      const L = net.len[e];
      for (const o of l) {
        const d = L - o.s;
        if (d < (ring ? 22 : 38) && d > -2 && o.v > 1.2 && d / Math.max(o.v, 1) < 4.5) return true;
      }
    }
    // vehicles currently crossing the junction box
    for (let ii = OD.off[node], iEnd = OD.off[node + 1]; ii < iEnd; ii++) {
      const l = occ.get(OD.list[ii]); if (!l) continue;
      for (const o of l) { if (o.s < 6 && o !== v && o.v > 0.5 && (o.route[o.ri - 1] ?? -1) !== v.h) return true; break; }
    }
    return false;
  }
  tryPass(v, occ) {
    const net = this.net, e = v.h >> 1, nl = net.laneCount(v.h);
    if (nl > 1) { // change lane within the same direction
      const target = v.lane === 0 ? 1 : v.lane - 1;
      const l = occ.get(v.h) || [];
      if (!l.some(o => o !== v && o.lane === target && Math.abs(o.s - v.s) < 12)) { const b0 = this.laneOffset(v.h, v.lane); v.lane = target; v.lat += b0 - this.laneOffset(v.h, target); v.stuck = 0; return; }
    }
    if (!(net.flags[e] & F_ONEWAY)) { // overtake into the opposing lane when it is clear
      const name = net.clsName(e);
      // only the big one-way and primary roads: a pass on a town street put the car on the right and left it there
      if (name !== 'motorway' && name !== 'motorway_link' && name !== 'trunk' && name !== 'trunk_link' && name !== 'primary' && name !== 'primary_link') return;
      const opp = occ.get(v.h ^ 1) || [];
      const L = net.len[e], myOpp = L - v.s;
      // never across a junction, on a road too narrow for two, or without a long clear view of oncoming traffic
      if (L - v.s < 35 || v.s < 8 || net.width[e] < 5.5) return;
      if (!opp.some(o => o.s > myOpp - 90 && o.s < myOpp + 15)) { v.latT = -this.net.width[e] * 0.5; v.passing = true; v.stuck = 0; const l = occ.get(v.h) || []; const ahead = l.filter(o => o !== v && o.s > v.s && o.s - v.s < 45); v.passUntil = ahead.length ? Math.max(...ahead.map(o => o.s + o.len)) + 4 : v.s + 20; }
    }
  }
  // ----------------------------------------------------------------- persistence
  // anchors: positions to keep traffic around (Cal: the traffic round him waits while the drone flies far off)
  nearAnchor(v, r = KEEP_R) {
    const A = this.anchors; if (!A) return false;
    for (const a of A) { const dx = v.x - a.x, dz = v.z - a.z; if (dx * dx + dz * dz < r * r) return true; }
    return false;
  }
  // compact record of one simulated vehicle (ids, route, edge and position)
  fleetRecord(v) {
    const r = { id: v.id, k: v.kind, m: v.model, p: v.paint, h: v.h, s: +v.s.toFixed(1), l: v.lane, v: +(v.v || 0).toFixed(1) };
    if (v.custom) r.cu = v.custom;
    if (v.kind === 'bus' && v.busRoute != null && v.fixedRoute) { r.br = v.busRoute; r.ri = v.ri; r.ns = v.nextStop; r.ref = v.ref; }
    else { r.r = v.route.slice(v.ri, v.ri + 12); if (v.dest != null) r.d = v.dest; if (v.notInService) r.nis = 1; if (v.ref) r.ref = v.ref; }
    return r;
  }
  // the moving fleet within r of any anchor, nearest first, capped (a record is ~150 bytes)
  snapshotFleet(anchors = this.anchors || [], r = KEEP_R, max = 600) {
    const out = [];
    for (const v of this.list) {
      if (v.parked || v.player || v.crashed || v.h == null || v.dead || v.free || v.owner) continue;
      if (v.kind !== 'traffic' && v.kind !== 'bus') continue;
      let d = 1e9; for (const a of anchors) d = Math.min(d, Math.hypot(v.x - a.x, v.z - a.z));
      if (d < r) out.push([d, v]);
    }
    out.sort((a, b) => a[0] - b[0]);
    return { v: 1, nextId: this.nextId, cars: out.slice(0, max).map(([, v]) => this.fleetRecord(v)) };
  }
  // recreate saved vehicles with their ids; busRoute(i) resolves a bus route index to its data
  restoreFleet(fleet, busRoute = null) {
    if (!fleet || !Array.isArray(fleet.cars)) return 0;
    const net = this.net; let n = 0;
    for (const r of fleet.cars) {
      if (this.byId.has(r.id) || !MODELS[r.m] || r.h == null || r.h >> 1 >= net.nEdges || net.dead?.[r.h >> 1]) continue;
      const v = this.add({ id: r.id, kind: r.k, model: r.m, paint: r.p, custom: r.cu || undefined, h: r.h, s: Math.min(r.s, net.len[r.h >> 1]), lane: Math.min(r.l || 0, net.laneCount(r.h) - 1), route: [r.h], ri: 0, v: r.v || 0 });
      this.driver(v);
      const bd = r.br != null && busRoute ? busRoute(r.br) : null;
      if (bd && bd.hs[r.ri] === r.h) { v.route = bd.hs; v.ri = r.ri; v.fixedRoute = true; v.busRoute = r.br; v.ref = r.ref; v.persistent = true; v.v0f = 0.85; v.nextStop = r.ns; v.busData = bd; }
      else {
        if (Array.isArray(r.r) && r.r[0] === r.h) v.route = r.r.filter(h => h >> 1 < net.nEdges && !net.dead?.[h >> 1]);
        if (r.d != null) v.dest = r.d; if (r.nis) v.notInService = true; if (r.ref) v.ref = r.ref;
        if (r.k === 'bus') v.notInService = true;
      }
      this.place(v); n++;
      const m = /^v(\d+)$/.exec(r.id); if (m) this.nextId = Math.max(this.nextId, +m[1] + 1);
    }
    if (fleet.nextId) this.nextId = Math.max(this.nextId, fleet.nextId);
    return n;
  }
  // player horn wakes up hesitating/stalled traffic immediately ahead
  onHorn({ x, z }) {
    for (const v of this.list) {
      if (v.parked || v.player || v.crashed || v.brokenDown || v.siren) continue;
      const d = Math.hypot(v.x - x, v.z - z);
      if (d > 24) continue;
      if (v.v < 1) { v.goT = (v.react || 1) + 0.5; v.stuck = Math.max(v.stuck || 0, 2.5); }
    }
  }
  // ----------------------------------------------------------------- density bubble
  // Spawn-safety guard (v0.71): nothing spawns inside the camera frustum, within a speed-scaled minimum bubble,
  // or anywhere in the player's forward driving corridor where high speed would cause an unavoidable pop-in crash.
  spawnSafe(x, y, z, focus, info, radius = 4.5, minDist = 95, h = null, s = null) {
    const dx = x - focus.x, dz = z - focus.z, d = Math.hypot(dx, dz);
    const vx = info?.vx || 0, vz = info?.vz || 0, sp = info?.speed ?? Math.hypot(vx, vz);
    const safeR = Math.max(minDist, sp * 3.8);
    if (d < safeR) return false;
    if (sp > 3) {
      const fwdDot = (dx * vx + dz * vz) / (Math.max(1, d) * sp);
      if (fwdDot > 0.45 && d < Math.max(210, sp * 6.5)) return false;
    }
    if (info && (info.fx || info.fz)) {
      const camDot = (dx * info.fx + dz * info.fz) / Math.max(1, d);
      if (camDot > 0.55 && d < Math.max(185, sp * 5.5)) return false;
    }
    // (in view, but past where cars are drawn: it can appear there unseen, so a motorway ahead fills up)
    if (info?.visible && d < Math.min(540, (this.drawDist || 520) + 30) && info.visible(x, y + 1.5, z, radius)) return false;
    if (this.obstacles) {
      const minObst = Math.max(30, sp * 2.0) + radius;
      for (const o of this.obstacles) if (Math.hypot(o.x - x, o.z - z) < minObst) return false;
    }
    if (h != null && s != null && this.occ) {
      const l = this.occ.get(h);
      if (l && l.some(o => Math.abs(o.s - s) < Math.max(18, radius * 2.5))) return false;
      const opp = this.occ.get(h ^ 1);
      if (opp && this.net?.len) {
        const L = this.net.len[h >> 1], myOpp = L - s;
        if (opp.some(o => Math.abs(o.s - myOpp) < 12)) return false;
      }
    }
    return true;
  }
  maintain(focus, info) {
    if (this.hold) return;   // (a race on: no traffic till it's over, racing.js)
    const net = this.net;
    // remove far ordinary traffic that nobody can see (generous sphere so roofs never pop out at screen edge)
    for (let i = this.list.length - 1; i >= 0; i--) {
      const v = this.list[i];
      if ((v.kind !== 'traffic' && !v.retiredCrew) || v.parked || v.player || v.crashed || v.brokenDown || v.frozen || v.towing) continue;
      const d = Math.hypot(v.x - focus.x, v.z - focus.z);
      if ((d > KILL_R || v.deadEnd) && !info.visible(v.x, v.y + 1.5, v.z, 4.5)) this.remove(v);
    }
    // target count from network around the focus
    // where cars can appear: the drivable roads round you, weighted by class, lanes and length. Each road's weight
    // is worked out once, filed under one 50 m cell (cellWeights); moving on just gathers the cells in range and
    // builds a running total, so picking a road is a binary search. (It used to rescan every road in a 900 m
    // square every 80 m, and add the whole list up again on every try: a 10-17 ms stall every few seconds at speed.)
    if (!this._edgeCache || Math.hypot(this._edgeCache.x - focus.x, this._edgeCache.z - focus.z) > 80) {
      const CW = this.cellWeights(), CG = CW.grid, CE = CG.items, CWt = CW.w;
      const e = [], cum = [], fe = [], fcum = []; let target = 0, ft = 0;
      const c0x = Math.floor((focus.x - BUBBLE_R) / 50), c1x = Math.floor((focus.x + BUBBLE_R) / 50), c0z = Math.floor((focus.z - BUBBLE_R) / 50), c1z = Math.floor((focus.z + BUBBLE_R) / 50);
      for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) {
        const c = CG.find(cx * 65536 + cz); if (c < 0) continue;
        for (let k = CG.off[c], kEnd = CG.off[c + 1]; k < kEnd; k++) { const ek = CE[k], wk = CWt[k]; target += wk; e.push(ek); cum.push(target); if (this.rank[ek] >= 9) { ft += wk; fe.push(ek); fcum.push(ft); } }
      }
      this._edgeCache = { x: focus.x, z: focus.z, e, cum, target, fe, fcum, ft };
    }
    const hr = info.hour;
    const tod = hr < 5 ? 0.12 : hr < 6.5 ? 0.3 : hr < 9.5 ? 1.15 : hr < 16 ? 0.85 : hr < 18.5 ? 1.15 : hr < 22 ? 0.55 : 0.25;
    const target = Math.min(this.maxVehicles || 130, this.raceCap ?? Infinity, this._edgeCache.target * tod * this.density * (this.loadScale ?? 1));   // (v1.7.4 loadScale: loadGov.js)   // (v1.4.3 raceCap: a race with light traffic, racing.js)
    let count = 0;
    for (const v of this.list) if (!v.parked && Math.hypot(v.x - focus.x, v.z - focus.z) < BUBBLE_R) count++;
    let tries = 12;
    while (count < target && tries-- > 0) {
      const EC = this._edgeCache; if (!EC.e.length) break;
      // (v0.97) at speed near a motorway or dual carriageway, most of the new cars go on it: that's where you are
      const fast = EC.fe.length && (info?.speed ?? 0) > 18 && this.rand() < 0.7, E = fast ? EC.fe : EC.e, CUM = fast ? EC.fcum : EC.cum;
      const r = this.rand() * (fast ? EC.ft : EC.target); let lo = 0, hi = CUM.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (CUM[mid] < r) lo = mid + 1; else hi = mid; }
      const e = E[lo];
      let h = e * 2;
      if (!(net.flags[e] & F_ONEWAY) && this.rand() < 0.5) h++;
      const s = this.rand() * net.len[e];
      net.at(h, s, this.tmp);
      const d = Math.hypot(this.tmp[0] - focus.x, this.tmp[2] - focus.z);
      if (d > BUBBLE_R) continue;
      if (!this.spawnSafe(this.tmp[0], this.tmp[1], this.tmp[2], focus, info, 4.5, 95, h, s)) continue;
      const v = this.spawnAt(h, s);
      if (this.rand() < 0.55) { v.dest = Math.floor(this.rand() * net.nNodes); }
      this.onSpawn?.(v);   // (taxis.js: some of them are cabs)
      count++;
    }
  }
}

// (v1.2.8: kept compact, a CellGrid of the roads with their weights alongside in one array, w[k] for grid.items[k]:
// it was a Map of 30 thousand cells, two arrays each)
function _cellWeights(net, DENS_, F_DRIVE_) {
  const E = new Map(), W = [], seen = new Uint8Array(net.len.length);
  for (const [key, l] of net.grid) {
    let c = null;
    for (let k = 0; k < l.length; k += 2) {
      const e = l[k]; if (seen[e]) continue; seen[e] = 1;
      if (!(net.flags[e] & F_DRIVE_)) continue;
      const d = DENS_[net.classes[net.cls[e]]]; if (!d) continue;
      const lanes = Math.max(1, net.lanesF[e] + net.lanesB[e]);
      if (!c) { E.set(key, c = []); W.push(c.w = []); }
      c.push(e); c.w.push(d * net.len[e] * Math.min(lanes, 4) * 0.5);
    }
  }
  const grid = new CellGrid(E), w = new Float64Array(grid.items.length);
  let o = 0; for (const ws of W) for (let i = 0; i < ws.length; i++) w[o++] = ws[i];
  return { grid, w };
}
export function setTrafficRadius(bubble) { BUBBLE_R = bubble; FULL_R = Math.max(250, bubble - 170); KILL_R = bubble + 170; }
export function lerpAngle(a, b, t) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * t; }
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
