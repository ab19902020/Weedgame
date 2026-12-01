// Smooth NPC gait kinematics, crowded separation damping, wildlife continuous phase, and removed cow head (v0.70).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decode, inflate } from '../../../src/data.js';
import { Network } from '../../../src/network.js';
import { Peds } from '../../../src/peds.js';
import { WildSim } from '../../../src/wildlifeSim.js';
import { CowHead, makeCowHead } from '../../../src/story/cowHead.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const raw = fs.readFileSync(path.join(root, 'www/world/network.bin'));
const net = new Network(decode(await inflate(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))));

function pedWorld() {
  const G = {
    net, events: { on() {} }, budget: { people: 200, peopleDist: 170 }, time: 0,
    world: { hours: () => 12, time: Date.UTC(2026, 10, 25, 12) / 1000, cur: { rain: 0 }, s: { scale: 1 } },
    tiles: { landcover: () => 0, insideBuilding: () => false, ground: () => 0, terrain: () => 0, tileAt: () => null, tiles: new Map(), buildingsNear() {} },
    traffic: { list: [], zebraBusy: new Map() }, signals: { t: 0 }, transit: { services: new Map() },
  };
  const peds = new Peds(G); G.peds = peds; peds.timer = 1e9;
  peds.info = { visible: () => true }; peds.focus = { x: 0, z: 0 };
  return { G, peds };
}

const street = (() => {
  let best = null;
  for (let e = 0; e < net.nEdges; e++) {
    if (net.pav[e] && net.clsName(e) === 'residential' && net.len[e] > 120 && (!best || net.len[e] > net.len[best])) {
      const t = net.at(e * 2, 0, [0, 0, 0, 0, 0]);
      if (Math.hypot(t[0] + 3300, t[2] + 1330) < 1500) best = e;
    }
  }
  return best;
})();

test('pedestrian gaitSpeed stays smooth across variable dt and close-passing separation without jitter', () => {
  const { peds } = pedWorld(), e = street;
  const makePed = (s, lane = 0) => {
    const p = { id: 'p' + peds.nextId++, h: e * 2, s, sideSign: 1, lane, look: { h: 1 }, speed: 1.35, gaitSpeed: 1.35, gaitPhase: 0, mode: 'walk', t: 0, phase: 0, heading: 0, y: 0, visible: true, alpha: 1, planAfter: 1e9 };
    [p.x, p.z] = peds.pos(p);
    p.lastStepX = p.x; p.lastStepZ = p.z;
    peds.list.push(p);
    return p;
  };
  const a = makePed(20, 0);
  // Put two pedestrians passing right alongside each other to trigger crowd separation
  const b = makePed(20.25, 0);
  const dts = [1 / 60, 1 / 25, 1 / 60, 1 / 18, 1 / 45, 1 / 60];
  let prevPhase = a.gaitPhase, maxStepJump = 0, minGait = Infinity, maxGait = 0;
  for (let i = 0; i < 90; i++) {
    const dt = dts[i % dts.length];
    const ox = a.x, oz = a.z;
    peds.update(dt, { x: a.x, z: a.z }, peds.info);
    const stepD = Math.hypot(a.x - ox, a.z - oz);
    maxStepJump = Math.max(maxStepJump, stepD);
    if (i > 5) {
      minGait = Math.min(minGait, a.gaitSpeed);
      maxGait = Math.max(maxGait, a.gaitSpeed);
      const dPh = (a.gaitPhase - prevPhase + Math.PI * 2) % (Math.PI * 2);
      assert.ok(dPh > 0.01 && dPh < 1.2, `gaitPhase must advance smoothly without stalls or jumps (frame ${i}, dPh=${dPh.toFixed(3)})`);
    }
    prevPhase = a.gaitPhase;
  }
  assert.ok(minGait > 0.7, `gaitSpeed should never collapse toward idle while walking (min ${minGait.toFixed(2)})`);
  assert.ok(maxGait < 2.2, `gaitSpeed should never spike to running during normal walk (max ${maxGait.toFixed(2)})`);
  assert.ok(maxStepJump < 0.25, `separation must stay smooth with no snap-teleport (max step ${maxStepJump.toFixed(3)} m)`);
});

test('wildlife phase advances continuously even at far LOD distances (no 2 fps stepped stutter)', () => {
  const focus = { x: 0, y: 0, z: 0, speed: 0, vehicle: false, vspeed: 0 };
  const sim = new WildSim({
    lc: () => 2, ground: () => 0, water: () => null, trees: () => [], treesLoaded: () => true,
    busy: () => 0, bigRoad: () => false, blocked: () => false, visible: () => true,
    time: () => 1000, clock: () => 12, rain: () => 0, wind: () => ({ x: 0, z: 0 }),
    focus: () => focus, peds: () => [], cars: () => [],
  }, { max: 20, seed: 42 });
  // Place a site-anchored roe deer at 150 m (lod = 4) and verify phase advances smoothly on every 1/60s tick
  const a = sim.make('roe', 150, 0, 0, { site: { x: 150, z: 0 } });
  a.init = true; a.state = 'walk'; a.target = { x: 190, z: 0 }; a.mode = 1; a.speed = 2.0; a.amp = 0.6; a.phase = 0; a.t = 10;
  let advancingTicks = 0;
  for (let i = 0; i < 12; i++) {
    const before = a.phase;
    sim.update(1 / 60);
    const dPh = (a.phase - before + Math.PI * 2) % (Math.PI * 2);
    if (dPh > 0.005 && dPh < 2) advancingTicks++;
  }
  assert.ok(advancingTicks >= 10, `far animal phase should advance smoothly every frame, not only on LOD ticks (advanced ${advancingTicks}/12)`);
});

test('Chapter 1 cow head is permanently disabled', () => {
  assert.equal(makeCowHead(), null);
  const cow = new CowHead();
  assert.equal(cow.on, false);
  cow.set(true);
  assert.equal(cow.on, false);
});
