// Headless checks of the Chapter 1 opening's driving (v0.60), on the real road network in Node with the real car
// physics (carPhysics.js) and the real chase code (src/story/chase.js, chaseScript.js). The ground is flat and there
// are no buildings, kerbs or other traffic, and the "player" is a bot that follows a route, so these are indications,
// not playtests. Usage:
//   node tools/story/sim.mjs drives          drive times pub → Smudge → drop 1 … drop 6 in the basic car
//   node tools/story/sim.mjs chase [runs]    the chase, bot drivers of a few skill levels, attempts until escape
import { loadNet } from '../test/unit/world.mjs';
import fs from 'node:fs';
import { CarDynamics, paramsFor } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
import { Chase, followPath } from '../../src/story/chase.js';
import { Path, routePoints, snapRoad, kerbOf, keepLeft } from '../../src/story/util.js';

const net = await loadNet();
const D = JSON.parse(fs.readFileSync(new URL('../../www/data/story/chapter1_opening.json', import.meta.url)));
const sites = JSON.parse(fs.readFileSync(new URL('../../www/data/story/sites.json', import.meta.url))).sites;
const interiors = JSON.parse(fs.readFileSync(new URL('../../www/world/interiors.json', import.meta.url))).sites;
const DT = 1 / 60;
let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

function world() {
  const list = [], byId = new Map();
  const G = {
    net, time: 0, dt: DT, world: { s: { wet: 1, puddle: 0.8 }, cur: { rain: 0.8 }, day: 0 }, events: { emit() { } },
    tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() { } },
    traffic: { list, byId, add(o) { const v = { ...o, def: MODELS[o.model], v: 0, sp: o.sp || 0 }; list.push(v); byId.set(v.id, v); return v; }, remove(v) { v.dead = true; const i = list.indexOf(v); if (i >= 0) list.splice(i, 1); byId.delete(v.id); } },
    hud: { toast() { } },
    roadName(x, z) { const n = net.nearest(x, z, 30, e => !!net.roadName(e)); return n ? net.roadName(n.e) : ''; },
  };
  G.carDyn = new CarDynamics(G);
  G.brothers = { me: { vehicle: 'dez' }, vehicleOf: b => byId.get(b.vehicle) };
  return G;
}
function playerCar(G, x, z, heading) {
  const v = G.traffic.add({ id: 'dez', model: 'hatch', tune: 'banger', x, y: 0, z, heading, player: true });
  return v;
}
// the bot: follows a route at a share of what the car can do (skill), with a little wobble
function botDrive(G, v, path, st, skill, cap) {
  // (knocked off its line by a police car: find it again, as a player would)
  if ((st.off || 0) > 12) st.i = path.nearestAll(v.x, v.z, 0).i;
  if ((st.off || 0) > 25 && st.replan) { st.replan(); }
  const ph = G.carDyn.ph(v), ctl = followPath(path, st, v, ph, cap, skill, DT);
  ctl.steer = Math.max(-1, Math.min(1, ctl.steer + (rnd() - 0.5) * 0.06 * (1.1 - skill)));
  G.carDyn.drive(v, DT, ctl); G.carDyn.flush(v);
  return ctl;
}

// ---------------------------------------------------------------- drive times
function drives() {
  const pub = sites.find(s => s.id === D.pub.site), wh = interiors.find(s => s.id === D.whitley.site);
  const stops = [['pub', pub.door.x, pub.door.z], ['Smudge (Northumberland Ave)', wh.door?.x ?? wh.o[0], wh.door?.z ?? wh.o[1]]];
  for (const d of D.drops) { stops.push([`drop ${d.n} ${d.name}`, d.at[0], d.at[1]]); if (d.redirect) stops.push([`drop ${d.n} redirect: ${d.redirect.name}`, d.redirect.at[0], d.redirect.at[1]]); }
  const rows = [];
  for (let i = 1; i < stops.length; i++) {
    const a = snapRoad(net, stops[i - 1][1], stops[i - 1][2]), b = snapRoad(net, stops[i][1], stops[i][2]);
    const pts = routePoints(net, a, b), path = Path.from(pts, 2.5);
    const G = world(); G.world.s.wet = 0;
    const h0 = Math.atan2(path.z[2] - path.z[0], path.x[2] - path.x[0]);
    const v = playerCar(G, path.x[0], path.z[0], h0), st = { i: 0, stopAtEnd: true };
    // a law-abiding drive: 30 mph (13.4 m/s) at most, the bends taken at a comfortable speed, a pause at junctions
    let t = 0;
    while (t < 900) { botDrive(G, v, path, st, 0.92, 13.4); t += DT; if (path.length - path.s[st.i] < 6 && Math.abs(v.sp) < 1) break; }
    const turns = countTurns(path);
    rows.push({ from: stops[i - 1][0], to: stops[i][0], metres: Math.round(path.length), simSecs: Math.round(t), withJunctions: Math.round(t + turns * 4), turns });
  }
  return rows;
}
function countTurns(path) { let n = 0; for (let i = 8; i < path.n - 8; i += 4) { const a = Math.atan2(path.z[i] - path.z[i - 8], path.x[i] - path.x[i - 8]), b = Math.atan2(path.z[i + 8] - path.z[i], path.x[i + 8] - path.x[i]); let d = Math.abs(b - a); if (d > Math.PI) d = 2 * Math.PI - d; if (d > 0.9) { n++; i += 12; } } return n; }

// ---------------------------------------------------------------- the chase
// the bot's getaway: a loop of real roads round Stanhope Road (from the data: the spawn roads and escape zones), out
// past where car 2 and car 3 come in, finishing at an escape zone (or carrying on for a distance escape)
function chaseRun(skill, plan, attempt) {
  const G = world(), d6 = D.drops[5];
  const s0 = snapRoad(net, d6.at[0], d6.at[1], d6.road), k = kerbOf(net, s0, s0.heading);
  const v = playerCar(G, k.x, k.z, k.heading);
  const S = { G, vo: { play() { } }, result: null, onChaseEscaped(ch) { this.result = ch.attempt.result; }, onChaseFailed(ch, why) { this.result = why; } };
  const ch = new Chase(S, D.chase);
  ch.attempts = attempt - 1;
  // the bot's route: through each waypoint in turn
  const wps = plan.map(([x, z, road]) => snapRoad(net, x, z, road || ''));
  let pts = [{ x: v.x, z: v.z }]; let from = { x: v.x, z: v.z };
  for (const w of wps) { pts = pts.concat(routePoints(net, from, w).slice(1)); from = w; }
  let path = Path.from(keepLeft(pts, 1.8), 2.5); const st = { i: 0 };
  // lost the plot (way off the route): a new route from here through the waypoints still to come, as a player would
  st.replan = () => { const rest = wps.filter(w => Math.hypot(w.x - v.x, w.z - v.z) > 40 && path.nearestAll(w.x, w.z, st.i).i >= st.i); if (!rest.length) return; let q = [{ x: v.x, z: v.z }], f = q[0]; for (const w of rest) { q = q.concat(routePoints(net, f, w).slice(1)); f = w; } path = Path.from(keepLeft(q, 1.8), 2.5); st.i = 0; st.off = 0; G._path = path; };
  ch.start({ x: v.x, z: v.z, heading: v.heading });
  const cap = paramsFor(v).vmax;
  let t = 0, minGap = Infinity, contacts = 0;
  while (t < 240 && !S.result) {
    botDrive(G, v, path, st, skill, cap); if (G._path) { path = G._path; G._path = null; }
    G.time += DT; t += DT;
    ch.update(DT);
    for (const g of ch.gaps()) { minGap = Math.min(minGap, g); }
    if (process.env.TRACE && Math.round(t * 60) % (+process.env.TRACE * 60) === 0) console.error(t.toFixed(0), 'beat', ch.script.beat, 'sp', v.sp.toFixed(1), 'cars', ch.cars.map(c => c ? c.mode[0] + Math.hypot(c.v.x - v.x, c.v.z - v.z).toFixed(0) + '@' + c.v.sp.toFixed(0) : '-').join(' '), 'bust', ch.script.bustT.toFixed(1), ch.script.boxT.toFixed(1), 'gaps', ch.gaps().map(g => g.toFixed(0)).join('/'), 'left', (path.length - path.s[st.i]).toFixed(0), 'zone', ch.inZone()?.id || '-', 'esc', ch.script.escapeT.toFixed(1), 'pos', v.x.toFixed(0), v.z.toFixed(0));
  }
  return { skill, attempt, result: S.result || 'timeout', secs: +t.toFixed(1), beats: ch.attempt.beats.join(','), spawns: ch.attempt.spawns.map(s => `car${s.car}:${s.why}`).join(' '), minGap: +minGap.toFixed(1) };
}
const ZONE = Object.fromEntries(D.chase.escapeZones.map(z => [z.id, z.at]));
const SP = Object.fromEntries(D.chase.spawnOptions.map(o => [o.id, [o.at[0], o.at[1], o.road]]));
const PLANS = {
  // east to Cressingham Rd and back west into the back lane off Windermere Rd (an escape zone)
  backlane: [[-5800, -150], [-5950, 40], ZONE.windermere_backlane, [-6600, -150]],
  // west along the main roads, then the garages off Hexham Rd (an escape zone)
  garages: [[-7250, -380], [-7050, 150], ZONE.hexham_garages, [-6300, -700]],
  // a long run north-east for a distance escape
  long: [[-6100, -900], [-5600, -700], [-5200, -500], [-4800, -300]],
};
const mode = process.argv[2] || 'drives';
if (mode === 'one') { seed = +process.argv[5] || 1085; console.log(JSON.stringify(chaseRun(+process.argv[3] || 0.85, PLANS[process.argv[4] || 'windermere'], 1))); process.exit(0); }
if (mode === 'drives') console.log(JSON.stringify(drives(), null, 1));
else {
  const runs = [];
  for (const [skill, plan] of [[0.97, 'backlane'], [0.92, 'garages'], [0.9, 'long'], [0.85, 'backlane'], [0.8, 'garages'], [0.75, 'long']]) {
    const tries = [];
    for (let a = 1; a <= 5; a++) { seed = 1000 * a + Math.round(skill * 100); const r = chaseRun(skill, PLANS[plan], a); tries.push(r); if (/escaped/.test(r.result)) break; }
    runs.push({ skill, plan, attemptsToEscape: tries.findIndex(r => /escaped/.test(r.result)) + 1 || null, tries });
  }
  console.log(JSON.stringify(runs, null, 1));
}
