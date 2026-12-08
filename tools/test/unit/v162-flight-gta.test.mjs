// (v1.6.2) flying the way GTA V does it (flightHud.js, flight.js): L2 slows the aeroplanes, as the wheel brakes on the
// ground and as an air brake up in the air, in the arcade handling and in the full flight model (src/flightModel.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeState, step } from '../../../src/flightModel.js';

const env = arcade => ({ ground: () => 50, water: () => null, solid: () => false, arcade });
// level at height, nose along +x, at a fair speed, the engine running
const cruise = (type, arcade, ctl, secs) => {
  const st = makeState(type, 0, 450, 0, 0);
  st.engine = true; st.onGround = false; st.rpm = 1; st.throttle = ctl.throttle; st.v.set(type === 'jet' ? 150 : 50, 0, 0);
  for (let t = 0; t < secs; t += 1 / 60) { step(st, ctl, env(arcade), 1 / 60); if (st.crashed) break; }
  return st;
};
const hands = { pitch: 0, roll: 0, yaw: 0, throttle: 0.6 };

test('L2 up in the air is the air brake: it slows the jet and the light plane in either handling', () => {
  for (const type of ['jet', 'lightplane']) for (const arcade of [true, false]) {
    const free = cruise(type, arcade, { ...hands, brake: 0 }, 6), braked = cruise(type, arcade, { ...hands, brake: 1 }, 6);
    const what = `${type} (${arcade ? 'arcade' : 'realistic'}): ${braked.v.length().toFixed(1)} m/s braked against ${free.v.length().toFixed(1)}`;
    assert.ok(!free.crashed && !braked.crashed, what);
    assert.ok(braked.v.length() < free.v.length() - 3, what);
  }
});

test('the arcade air brake slows her only to her gliding speed: held, with the height held on the stick, she flies on', () => {
  const st = makeState('lightplane', 0, 450, 0, 0);
  st.engine = true; st.onGround = false; st.rpm = 1; st.throttle = 0.3; st.v.set(50, 0, 0);
  let least = 1e9;
  for (let t = 0; t < 40; t += 1 / 60) {
    step(st, { roll: 0, yaw: 0, throttle: 0.3, brake: 1, pitch: st.v.y < 0 ? Math.min(1, -st.v.y * 0.3 + 0.1) : 0.05 }, env(true), 1 / 60);
    if (st.crashed) break; if (t > 10) least = Math.min(least, st.spd);
  }
  assert.ok(!st.crashed, st.crashed);
  assert.ok(st.p.y > 300, 'height ' + st.p.y.toFixed(0));
  assert.ok(least > st.spec.arc.vMin * 0.8, 'slowest ' + least.toFixed(1) + ' against vMin ' + st.spec.arc.vMin);
});

test('L2 on the ground brings a rolling aeroplane to a stop', () => {
  for (const arcade of [true, false]) {
    const st = makeState('lightplane', 0, 50, 0, 0); st.engine = true; st.rpm = 1; st.v.set(20, 0, 0); st.spd = 20;
    for (let t = 0; t < 12; t += 1 / 60) step(st, { pitch: 0, roll: 0, yaw: 0, throttle: 0, brake: 1 }, env(arcade), 1 / 60);
    assert.ok(!st.crashed, st.crashed);
    assert.ok(st.v.length() < 1, (arcade ? 'arcade' : 'realistic') + ': still rolling at ' + st.v.length().toFixed(2));
  }
});

// ---- the controls (flightHud.js input / padInput), on a stand-in for the HUD (no page needed)
import { FlightHud } from '../../../src/flightHud.js';
const hud = (type, padOn = true) => Object.assign(Object.create(FlightHud.prototype), {
  G: { padActive: padOn, padInputT: padOn ? 2 : 0, hud: { lastTouch: 1 } }, F: { type },
  keys: new Set(), throttle: 0, keyT: 0, drag: { x: 0, y: 0 },
  touch: { l: { x: 0, y: 0 }, r: { x: 0, y: 0 }, look: { id: null } },
  pad: { lx: 0, ly: 0, rx: 0, ry: 0, r2: 0, l2: 0, l1: 0, r1: 0, cross: 0, back: false },
  btn: { brake: false, rl: false, rr: false }, taps: { engine: false, view: false, exit: false, gear: false },
});
// a DualSense in the standard mapping: buttons by index (value), the sticks' axes
const padOf = (btn = {}, axes = [0, 0, 0, 0]) => ({ buttons: Array.from({ length: 18 }, (_, k) => ({ pressed: (btn[k] || 0) > 0.5, value: btn[k] || 0 })), axes });
const feed = (H, btn, axes, taps = []) => { const P = padOf(btn, axes); H.padInput(P, k => taps.includes(k), i => P.axes[i]); };

test('the pad flies the aeroplanes as GTA V: R2 throttle, L2 brake, L1 / R1 rudder, the left stick pitch and roll', () => {
  const H = hud('lightplane');
  feed(H, { 7: 0.7 }, [0, 1, 0, 0]);            // R2 most of the way, the left stick pulled back
  let c = H.input(1 / 60);
  assert.equal(c.throttle, 0.7); assert.ok(c.pitch > 0.99, 'pulled back is nose up: ' + c.pitch); assert.equal(c.brake, 0);
  feed(H, { 6: 1, 4: 1 }, [1, 0, 0, 0]);        // R2 let go, L2 held, L1, the stick right
  c = H.input(1 / 60);
  assert.equal(c.throttle, 0, 'let go of R2 and the throttle closes'); assert.equal(c.brake, 1); assert.equal(c.yaw, -1); assert.equal(c.roll, 1);
  feed(H, { 5: 1 }); assert.equal(H.input(1 / 60).yaw, 1, 'R1: right rudder');
});

test('the jet lights its afterburner with R2 all the way down, not before', () => {
  const H = hud('jet');
  feed(H, { 7: 0.9 }); assert.equal(H.input(1 / 60).ab, false);
  feed(H, { 7: 1 }); assert.equal(H.input(1 / 60).ab, true);
});

test('the helicopter: R2 climbs, L2 comes down, neither (or both) holds the height', () => {
  const H = hud('heli');
  feed(H, { 7: 1 }); assert.equal(H.input(1 / 60).throttle, 1);
  feed(H, { 6: 1 }); assert.equal(H.input(1 / 60).throttle, -1);
  feed(H, { 6: 1, 7: 1 }); assert.equal(H.input(1 / 60).throttle, 0);
  feed(H, {}); const c = H.input(1 / 60); assert.equal(c.throttle, 0); assert.equal(c.brake, 0, 'L2 is the collective here, not a brake');
});

test('L3 the gear, the touchpad the camera, Triangle out, Square the engine; R3 looks behind and the right stick looks round', () => {
  const H = hud('jet');
  feed(H, {}, [0, 0, 0, 0], [10, 17, 3, 2]);
  let c = H.input(1 / 60);
  assert.ok(c.gear && c.view && c.exit && c.engine, JSON.stringify(c));
  c = H.input(1 / 60);
  assert.ok(!c.gear && !c.view && !c.exit && !c.engine, 'each press once');
  feed(H, { 11: 1 }, [0, 0, 0.8, -0.5]);
  c = H.input(1 / 60);
  assert.equal(c.look.back, true); assert.equal(c.look.rx, 0.8); assert.equal(c.look.ry, 0.5, 'the right stick pushed up looks up'); assert.equal(c.look.held, true);
});

test('with the screen or the keyboard used since, an idle pad no longer holds the throttle shut', () => {
  const H = hud('lightplane');
  H.G.hud.lastTouch = 5; H.throttle = 0.6;   // (touched since the pad: the lever's setting stands)
  feed(H, {}); assert.equal(H.input(1 / 60).throttle, 0.6);
  H.G.hud.lastTouch = 1; H.keyT = 9; H.keys.add('ShiftLeft');
  const c = H.input(0.5); assert.ok(c.throttle > 0.6, 'Shift opens it up: ' + c.throttle);
});
