// Every car's numbers as the game's own physics gives them (src/carPhysics.js): 0-60 mph, 0-100 mph, flat-out top
// speed, the stop from 60 mph, and the steady grip at 60 mph on full lock. Run: node tools/handling/measure.mjs [--json]
import { CarDynamics, params } from '../../src/carPhysics.js';
import { MODELS } from '../../src/vehicles.js';
const world = () => new CarDynamics({ world: { s: { wet: 0 }, cur: { rain: 0 }, day: 1 }, events: { emit: () => {} },
  tiles: { landcover: () => 1, ground: () => 0, tileAt: () => null, buildingsNear() {} }, traffic: { list: [] } });
const car = m => ({ id: m, model: m, def: MODELS[m], x: 0, y: 0, z: 0, heading: 0, sp: 0, v: 0, player: true });
const MPH = 2.23694, dt = 1 / 60;
export function measure(m) {
  let dyn = world(), v = car(m), t = 0, t60 = null, t100 = null, top = 0, last = 0, flat = 0;
  while (t < 90) { dyn.drive(v, dt, { throttle: 1, steer: 0, assists: 1 }); t += dt; const mph = v.sp * MPH;
    if (t60 == null && mph >= 60) t60 = t; if (t100 == null && mph >= 100) t100 = t;
    top = Math.max(top, mph); if (mph - last < 0.002 && t > 5) { if ((flat += dt) > 2) break; } else flat = 0; last = mph; }
  // braking from 60
  dyn = world(); v = car(m); dyn.ph(v); v.ph.vx = 60 / MPH; v.ph.gear = Math.min(params(m).gears, 4);
  let bt = 0; while (Math.hypot(v.ph.vx, v.ph.vz) > 0.3 && bt < 20) { dyn.drive(v, dt, { throttle: 0, brake: 1, steer: 0, assists: 1 }); bt += dt; }
  const stop = Math.hypot(v.x, v.z) * 3.281;
  // steady lateral g at 60 mph
  dyn = world(); v = car(m); dyn.ph(v); const sp = 60 / MPH; v.ph.vx = sp; v.ph.gear = Math.min(params(m).gears, 4);
  let w = 0; for (let i = 0; i < 240; i++) { dyn.drive(v, dt, { throttle: v.sp < sp ? 0.6 : 0.1, steer: 1, assists: 1 }); if (i >= 180) w += Math.abs(v.ph.w) / 60; }
  const P = params(m);
  return { m, name: MODELS[m].name || m, kg: Math.round(P.m), hp: Math.round(P.kw * 1.341), t60, t100, top: Math.round(top), designTop: Math.round(P.vmax * MPH), stopFt: Math.round(stop), latG: +(v.sp * w / 9.81).toFixed(2) };
}
const list = Object.keys(MODELS).filter(k => { const d = MODELS[k]; return d.wheels !== 2 && !d.retired && d.wb && !/bmx|bicycle|ebike|escooter|kart/.test(k); });
if (process.argv[1].endsWith('measure.mjs')) {
  const rows = list.map(measure);
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
  else for (const r of rows) console.log(`${r.m.padEnd(16)} ${String(r.kg).padStart(5)}kg ${String(r.hp).padStart(5)}hp  0-60 ${r.t60 ? r.t60.toFixed(1).padStart(5) : '  -  '}s  0-100 ${r.t100 ? r.t100.toFixed(1).padStart(5) : '  -  '}s  top ${String(r.top).padStart(3)}/${String(r.designTop).padStart(3)} mph  60-0 ${String(r.stopFt).padStart(4)} ft  ${r.latG} g`);
}
