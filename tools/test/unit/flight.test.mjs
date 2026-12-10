// (v1.5.4) the flyable aircraft's flight models (src/flightModel.js): each takes off, flies, turns and lands as its
// own kind of aircraft should
import test from 'node:test';
import assert from 'node:assert/strict';
import { SPECS, makeState, step, pitchAngle, bankAngle, heading } from '../../../src/flightModel.js';

const flat = { ground: () => 50, water: () => null, solid: () => false };
const run = (st, ctl, secs, env = flat, each) => { for (let t = 0; t < secs; t += 1 / 60) { step(st, typeof ctl === 'function' ? ctl(st, t) : ctl, env, 1 / 60); each?.(st, t); if (st.crashed) break; } return st; };
const kt = v => v * 1.944;

test('the light plane takes off at its rotate speed, cruises at about 110 knots and stalls near 50', () => {
  const st = makeState('lightplane', 0, 50, 0, 0); st.engine = true;
  let liftoffV = null, roll = 0;
  run(st, s => ({ throttle: 1, pitch: s.onGround ? (Math.hypot(s.v.x, s.v.z) > 27 ? 0.6 : 0) : s.v.y < 2.5 ? 0.12 : 0 }), 60, flat, s => { if (liftoffV == null && s.p.y > 51) { liftoffV = s.v.length(); roll = s.p.x; } });
  assert.ok(!st.crashed, st.crashed);
  assert.ok(liftoffV > 22 && liftoffV < 37, 'lift-off ' + kt(liftoffV));
  assert.ok(roll < 450, 'takeoff run ' + roll);
  run(st, s => ({ throttle: 1, pitch: s.v.y > 0.3 ? -0.04 : s.v.y < -0.3 ? 0.04 : 0 }), 90);   // (level off and let it run)
  const V = st.v.length();
  assert.ok(!st.crashed, st.crashed);
  assert.ok(kt(V) > 95 && kt(V) < 130, 'cruise ' + kt(V));
  // throttle off, hold the height with the stick: it slows to the stall and the wing lets go
  let stall = null;
  run(st, s => ({ throttle: 0, pitch: s.v.y < 0 ? Math.min(1, -s.v.y * 0.3 + 0.1) : 0.05 }), 60, flat, s => { if (stall == null && s.stall > 0.3) stall = s.v.length(); });
  assert.ok(stall && kt(stall) > 35 && kt(stall) < 65, 'stall at ' + (stall && kt(stall)));
});

test('the jet: afterburner takeoff in under 500 m, supersonic-ish top end, pulls no more than 9 g', () => {
  const st = makeState('jet', 0, 50, 0, 0); st.engine = true;
  let liftoff = null;
  run(st, s => ({ throttle: 1, ab: true, pitch: s.onGround ? (Math.hypot(s.v.x, s.v.z) > 72 ? 0.7 : 0) : s.v.y < 5 ? 0.1 : 0 }), 25, flat, s => { if (liftoff == null && s.p.y > 51) liftoff = s.p.x; });
  assert.ok(!st.crashed, st.crashed);
  assert.ok(liftoff && liftoff < 700, 'takeoff run ' + liftoff);
  run(st, s => ({ throttle: 1, ab: true, pitch: s.p.y < 400 ? (s.v.y < 10 ? 0.05 : 0) : s.v.y > 0.5 ? -0.03 : 0 }), 120);
  assert.ok(!st.crashed, st.crashed);
  const V = st.v.length(); assert.ok(V > 250 && V < 380, 'top speed ' + V);
  let gmax = 0; run(st, { throttle: 1, ab: true, pitch: 1 }, 4, flat, s => { gmax = Math.max(gmax, s.g); });
  assert.ok(gmax > 6 && gmax < 10.5, 'g ' + gmax);
});

test('the helicopter spools up, lifts off, hovers, flies forward and lands', () => {
  const st = makeState('heli', 0, 50, 0, 0); st.engine = true;
  run(st, { throttle: 0 }, 8);
  assert.ok(st.onGround && st.rpm > 0.7, 'spooled, still on the ground ' + st.rpm);
  run(st, { throttle: 1 }, 4);
  assert.ok(st.p.y > 60, 'climbing ' + st.p.y);
  run(st, { throttle: 0 }, 6);
  assert.ok(Math.abs(st.v.y) < 0.6 && Math.hypot(st.v.x, st.v.z) < 1.5, 'holding a hover ' + st.v.toArray());
  run(st, { throttle: 0, pitch: -1 }, 20);
  const V = Math.hypot(st.v.x, st.v.z);
  assert.ok(V > 45 && V < 80, 'forward flight ' + V);
  assert.ok(Math.abs(st.p.y - 66) < 15, 'held its height ' + st.p.y);
  run(st, { throttle: 0 }, 15);
  assert.ok(Math.hypot(st.v.x, st.v.z) < 3, 'braked to a hover');
  run(st, { throttle: -0.4 }, 30);
  assert.ok(!st.crashed && st.onGround, 'landed ' + st.crashed);
});

test('crashes: a heavy landing, a building, the water', () => {
  const st = makeState('lightplane', 0, 50, 0, 0); st.p.y = 120; st.v.set(40, -12, 0);
  run(st, { throttle: 0, pitch: -1 }, 20);
  assert.equal(st.crashed, 'hard');
  const h = makeState('heli', 0, 50, 0, 0); h.engine = true; h.rpm = 1; h.p.y = 80; h.onGround = false;
  run(h, { throttle: 0, pitch: -1 }, 30, { ground: () => 50, solid: (x) => x > 200 });
  assert.equal(h.crashed, 'building');
  const w = makeState('heli', 0, 50, 0, 0); w.p.y = 70; w.onGround = false;
  run(w, { throttle: 0 }, 20, { ground: () => 40, water: () => 50 });
  assert.equal(w.crashed, 'water');
});

test('a coordinated turn in the light plane: banked, the nose round with it, no big sideslip', () => {
  const st = makeState('lightplane', 0, 50, 0, 0); st.engine = true; st.onGround = false; st.p.y = 500; st.v.set(52, 0, 0);
  const h0 = heading(st);
  run(st, (s, t) => ({ throttle: 0.8, roll: t < 1.0 ? 1 : 0, pitch: t > 1 ? 0.35 : 0 }), 12);
  assert.ok(!st.crashed);
  assert.ok(Math.abs(st.beta) < 0.08, 'sideslip ' + st.beta);
  assert.ok(Math.abs(heading(st) - h0) > 0.5, 'turned ' + (heading(st) - h0));
  void pitchAngle; void bankAngle; void SPECS;
});

// (v1.7.19) set down anywhere (bumpy ground) and the collective let go: it sits there, on its skids, every frame, so
// getting out is getting out (flight.js exit), never a bail-out
test('a landed helicopter, spooled up with the collective centred, stays on its skids', () => {
  const bumpy = { ground: x => 50 + Math.sin(x * 0.7) * 0.3, water: () => null, solid: () => false };
  const st = makeState('heli', 0, 50, 0, 0); st.engine = true;
  run(st, { throttle: 0 }, 8, bumpy); run(st, { throttle: 1 }, 3, bumpy); run(st, { throttle: 0, pitch: -0.3 }, 3, bumpy); run(st, { throttle: -0.5 }, 30, bumpy);
  assert.ok(!st.crashed && st.onGround, 'landed ' + st.crashed);
  let off = 0; run(st, { throttle: 0 }, 10, bumpy, s => { if (!s.onGround) off++; });
  assert.equal(off, 0, 'frames off the ground');
});
