import test from 'node:test';
import assert from 'node:assert/strict';
import { Adj } from '../../../src/compactIndex.js';
import { Traffic } from '../../../src/traffic.js';
import { Police } from '../../../src/police.js';
import { Peds } from '../../../src/peds.js';
import { Buses } from '../../../src/services.js';

function makeMockTraffic() {
  const net = {
    nEdges: 2,
    nNodes: 3,
    cls: [0, 0],
    classes: ['primary'],
    len: [120, 120],
    width: [7, 7],
    flags: [16, 16],
    speed: [48, 48],
    lanesF: [1, 1],
    lanesB: [1, 1],
    ea: [0, 1],
    eb: [1, 2],
    nodes: new Float32Array([0, 0, 0, 120, 0, 0, 240, 0, 0]),
    outD: Adj.from([[0], [2, 1], [3]]),
    inD: Adj.from([[1], [0, 3], [2]]),
    grid: new Map(),
    stopAt: new Map(),
    crossByEdge: new Map(),
    ctrlA: [0, 0],
    ctrlB: [0, 0],
    busStops: [[20, 0, 0, 0], [180, 0, 0, 0]],
    routes: [],
    laneCount: () => 1,
    clsName: () => 'primary',
    startNode: (h) => (h & 1) ? net.eb[h >> 1] : net.ea[h >> 1],
    endNode: (h) => (h & 1) ? net.ea[h >> 1] : net.eb[h >> 1],
    at: (h, s, out = [0, 0, 0, 0, 0]) => {
      out[0] = (h >> 1) * 120 + ((h & 1) ? 120 - s : s);
      out[1] = 0; out[2] = 0; out[3] = (h & 1) ? -1 : 1; out[4] = 0;
      return out;
    },
  };
  const sig = { t: 0, aspect: () => 'G' };
  return new Traffic(net, sig, { seed: 42 });
}

test('v0.71: Traffic.spawnSafe blocks close, visible, and high-speed forward-corridor spawns', () => {
  const traffic = makeMockTraffic();
  const focus = { x: 0, z: 0 };
  const infoFast = {
    fx: 1, fz: 0, vx: 30, vz: 0, speed: 30,
    visible: (x, _y, z) => x > 0 && Math.abs(z) < x * 0.6,
  };
  // Too close behind player at 30 m/s (safeR = 114 m)
  assert.equal(traffic.spawnSafe(-80, 0, 0, focus, infoFast, 4.5, 95), false);
  // Ahead in forward driving corridor at 170 m (fwdDot = 1.0, < 210 m) -> MUST BE BLOCKED
  assert.equal(traffic.spawnSafe(170, 0, 5, focus, infoFast, 4.5, 95), false);
  // Inside camera frustum at 300 m -> MUST BE BLOCKED
  assert.equal(traffic.spawnSafe(300, 0, 20, focus, infoFast, 4.5, 95), false);
  // Well behind camera at 220 m -> SAFE
  assert.equal(traffic.spawnSafe(-220, 0, 0, focus, infoFast, 4.5, 95), true);
  // Far to the side outside frustum & forward corridor -> SAFE
  assert.equal(traffic.spawnSafe(0, 0, 230, focus, infoFast, 4.5, 95), true);
  // Blocked if too close to player obstacle
  traffic.obstacles = [{ x: -215, z: 0, r: 2.2, v: 0 }];
  assert.equal(traffic.spawnSafe(-220, 0, 0, focus, infoFast, 4.5, 95), false);
});

test('v0.71: Police.yieldForSirens makes same-direction NPC cars ahead pull over and slow for fire/police/ambulance', () => {
  const events = { on() {}, emit() {} };
  const police = new Police({ events, net: {}, manifest: { districts: [] }, traffic: { list: [] }, peds: { list: [] } });
  const fireEngine = { id: 'fire-1', kind: 'fire', x: 0, z: 0, heading: 0, siren: true, v: 16 };
  const carAhead = { id: 'c1', kind: 'traffic', x: 42, z: 2, heading: 0.05, siren: false, v: 12, latT: 0, yieldTo: 0 };
  const carOppositeFar = { id: 'c2', kind: 'traffic', x: 42, z: -9, heading: Math.PI, siren: false, v: 12, latT: 0, yieldTo: 0 };
  const carBehindFar = { id: 'c3', kind: 'traffic', x: -30, z: 0, heading: 0, siren: false, v: 12, latT: 0, yieldTo: 0 };

  police.yieldForSirens([fireEngine, carAhead, carOppositeFar, carBehindFar]);
  assert.ok(carAhead.yieldTo >= 3, 'car ahead of siren should yield');
  assert.ok(carAhead.slow <= 0.2, 'car ahead of siren should slow sharply');
  assert.equal(carOppositeFar.yieldTo, 0, 'opposing lane across carriageway should keep moving');
  assert.equal(carBehindFar.yieldTo, 0, 'car well behind siren should not yield');

  // Once siren passes and yield timer runs out, normal speed and lane offset restore
  carAhead.yieldTo = 0;
  carAhead.latT = 1.0;
  police.yieldForSirens([carAhead]);
  assert.equal(carAhead.slow, null);
  assert.equal(carAhead.latT, 0);
});

test('v0.71: Buses.stopFor pulls bus toward kerb with left indicator on approach and signals right before departing', () => {
  const G = {
    dt: 1.0,
    audio: { departure() {} },
    peds: { board: () => 2 },
    net: { busStops: [], routes: [], flags: [], width: [], len: [], clsName: () => 'primary', nearest: () => null },
    traffic: { list: [] },
  };
  const buses = new Buses(G);
  const route = { cum: [0, 100], stops: [{ si: 0, d: 80 }] };
  const bus = { kind: 'bus', busData: route, ri: 0, s: 60, v: 8, s0: 2, nextStop: 0, latT: 0, busInd: 0, x: 0, y: 0, z: 0 };

  // 20 m from stop -> indicate left and start easing to kerb
  const dApproach = buses.stopFor(bus);
  assert.equal(dApproach, 20);
  assert.equal(bus.busInd, 1);
  assert.ok(bus.latT > 0.15, 'bus should ease toward kerb on approach');

  // Stopped at kerb -> dwell and board
  bus.s = 79.5; bus.v = 0.1;
  buses.stopFor(bus);
  assert.equal(bus.served, true);
  assert.ok(bus.latT >= 0.5);
  assert.equal(bus.busInd, 0);

  // Near end of dwell -> signal right before pulling back out
  bus.dwell = (bus.dwellFor || 10) - 1.5;
  buses.stopFor(bus);
  assert.equal(bus.busInd, 2, 'bus should signal right before pulling out');

  // Finished dwell -> clears indicator and returns to travel lane
  bus.dwell = (bus.dwellFor || 10) + 1;
  buses.stopFor(bus);
  assert.equal(bus.busInd, 0);
  assert.equal(bus.latT, 0);
  assert.equal(bus.nextStop, 1);
});

test('v0.71: Peds commuter routines hurry for approaching bus and search 280 m across served stops', () => {
  const stops = [[240, 0, 0, 0]]; // 240 m away (previously missed by 160 m cutoff!)
  const net = {
    busStops: stops,
    walkable: () => true,
    nearest: () => null,
    len: [300],
    width: [6],
    cls: [0],
    classes: ['primary'],
    flags: [16],
    pav: [1],
    walkCls: new Set(),
    crossByEdge: new Map(),
    outW: Adj.from([[0], [1]]),
    endNode: () => 1,
    startNode: () => 0,
    at: (_h, s, out = [0, 0, 0, 0, 0]) => { out[0] = s; out[1] = 0; out[2] = 0; out[3] = 1; out[4] = 0; return out; },
  };
  const busApproaching = { kind: 'bus', x: 195, z: 0, notInService: false, nextStop: 0, busData: { stops: [{ si: 0, d: 240 }] } };
  const G = {
    net,
    world: { hours: () => 8.2, cur: { rain: 0 } },
    transit: { services: new Set() },
    buses: { servedStops: new Set([0]), approachingStop: (si, maxD) => (si === 0 && maxD >= 45 ? busApproaching : null) },
    tiles: { tiles: new Map(), ground: () => 0, insideBuilding: () => false },
    events: { on() {} },
    traffic: { list: [busApproaching] },
  };
  const peds = new Peds(G);
  const p = { id: 'p1', h: 0, s: 0, x: 0, y: 0, z: 0, t: 10, sideSign: 1, lane: 0, lat01: 0.5, speed: 1.3, heading: 0, phase: 0 };
  peds.toBusStop(p);
  assert.equal(p.goal?.kind, 'stop', 'commuter should route to served bus stop at 240 m');
  assert.equal(p.goal?.i, 0);

  // Move pedestrian within 40 m of stop while bus approaches -> breaks into a jog (hurryUntil > t)
  p.x = 200; p.s = 200;
  peds.walk(p, 0.05, 0);
  assert.ok(p.hurryUntil > p.t, 'commuter should jog to catch an approaching bus');
});

test('v0.71: traffic lights and wet-road ground reflections stay off in daytime/dry and stay capped at wet night', async () => {
  const { SignalRenderer } = await import('../../../src/signals.js');
  const { U } = await import('../../../src/env.js');
  const fakeRenderer = Object.create(SignalRenderer.prototype);
  fakeRenderer.sig = { aspect: () => 'R' };
  fakeRenderer.heads = Array.from({ length: 10 }, (_, i) => ({ ci: 0, g: 0, x: i * 5, z: 0, gy: 0, ped: false }));

  const outDay = [];
  fakeRenderer.nearLights({ x: 0, z: 0 }, outDay, 24, 0.05);
  assert.equal(outDay.length, 0, 'traffic lights must not reflect on the ground in daylight');

  const outNight = [];
  fakeRenderer.nearLights({ x: 0, z: 0 }, outNight, 24, 0.9);
  assert.ok(outNight.length > 0 && outNight.length <= 4, 'traffic light ground reflections should be capped at 4 heads');
  assert.ok(outNight.every(l => l[3] <= 0.35), 'traffic light ground reflection intensity must stay restrained');
  assert.equal(typeof U.wetLightN.value, 'number');
});

