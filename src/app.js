import { LocalJobs } from './localJobs.js';
import { SeasonalDrift } from './seasonalDrift.js';
// Run the County · living Berkshire sandbox. Free roam only: no missions, objectives or calls.
import './errorLog.js';   // (v1.7.14) first of all: every error from here on is kept for Settings › Error log
import './fastmath.js';   // first: a non-allocating Math.hypot for everything after it
import * as THREE from 'three/webgpu';
import { cheerCrowd } from './raceDress.js';
import './threePatches.js';   // (v1.2.8) a texture's UV transform rebuilt only when it changes
import { boot } from './main.js';
import { recoverSave } from './saveBackup.js';
import { Controller } from './controller.js';
import { GameRadio } from './radio.js';
import { Motocross } from './motocross.js';
import { setMxActor, clearMxActor } from './mxRider.js';
import { CarDynamics } from './carPhysics.js';
import { seatVehiclePose } from './drivingSurface.js';
import { TyreFx } from './skidmarks.js';
import { Breakables } from './breakables.js';
import { BuildingDamage } from './buildingDamage.js';
import { HeroCars } from './heroCars.js';
import { Cockpit } from './carInterior.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Brothers } from './player.js';
import { Parkour } from './parkour.js';
import { Ladders } from './ladders.js';
import { FootChase } from './footChase.js';
import { Falls } from './falls.js';
import { isCycle } from './propulsion.js';
import { Transit } from './transit.js';
import { Traffic } from './traffic.js';
import { Signals, SignalRenderer } from './signals.js';
import { VehicleRenderer, MODELS } from './vehicles.js';
import { People } from './characters.js';
import { Neighbourhood } from './neighbourhood.js';
import { Peds } from './peds.js';
import { Barks } from './barks.js';
import { Police } from './police.js';
import { Wanted, STATIONS } from './wanted.js';
import { Emergency } from './emergency.js';
import { Forget } from './forget.js';
import { FireFx } from './fireFx.js';
import { VehicleFires } from './vehicleFire.js';
import { Taxis } from './taxis.js';
import { Phone } from './phone.js';
import { Gore } from './gore.js';
import { Carjack } from './carjack.js';
import { Parking, Buses } from './services.js';
import { Atmos } from './atmos.js';
import { SkyFx } from './skyFx.js';
import { loading } from './loading.js';
import { Landmarks } from './landmarks.js';
import { Interiors } from './interiors.js';
import { BreakIns } from './breakIns.js';
import { Heist } from './heist.js';
import { GrowHouses } from './growHouses.js';
import { CoastalResorts } from './coastalResorts.js';
import { COASTAL_SITES, COASTAL_YARDS } from './island.js';
import { Port } from './port.js';
import { Fuel } from './fuel.js';
import { Garage } from './garage.js';
import { Casino } from './casino.js';
import { Estate } from './sonning.js';
import { BuyableHomes } from './buyableHomes.js';
import { Dealers } from './dealers.js';
import { HouseGarages } from './houseGarages.js';
import { CarOrders } from './carOrders.js';
import { MxFx } from './mxFx.js';
import { Graffiti } from './graffiti.js';
import { StreetRaces } from './streetRace.js';
import { sanitizeCustom } from './carCustom.js';
import { Combat } from './combat.js';
import { Audio } from './audio.js';
import { Save } from './save.js';
import { deviceProfile, frameTarget, preferenceKey, presets, qualityFor, tuneGraphics } from './graphics.js';
import { Perf } from './perf.js';
import { RaceBench } from './raceBench.js';
import { GfxLab, ThermalGov } from './gfxLab.js';
import { LoadGov } from './loadGov.js';
import { Trains } from './trains.js';
import { LampGlow } from './lampGlow.js';
import { CarLights } from './carLights.js';
import { DroneRaces } from './droneRace.js';
import { Cones } from './cones.js';
import { Haptics } from './haptics.js';
import { Stations } from './stations.js';
import { Karting } from './karting.js';
import { Skatepark, PARK } from './skatepark.js';
import { SurfWaves } from './surfWaves.js';
import { Boards } from './boards.js';
import { Boat } from './boat.js';   // (v1.4.9) the speedboat off the beaches
import { Underwater } from './underwater.js';   // (v1.6.2) the world under the sea
import { Yachts } from './yachts.js';
import { CraftPaint } from './craftPaint.js';
import { Wreckage } from './wreckage.js';
import { HouseBlast } from './houseBlast.js';
import { Royale } from './royale.js';
import { Physics } from './physics.js';
import { Parachute } from './parachute.js';
import { Airfield } from './airfield.js'; import { Flight } from './flight.js'; import { FlightHud } from './flightHud.js';   // (v1.5.4) the aircraft you fly
import { DistantBoats } from './distantBoats.js';   // (v1.4.9) ships and yachts out at sea
import { BeachProps } from './beachProps.js';   // (v1.4.9) deckchairs, parasols, windbreaks
import { Wildlife } from './wildlife.js';
import { NearTrees } from './nearTrees.js';
import { Drone } from './drone.js';
import { DroneHud } from './droneHud.js';
import { DroneSky } from './droneSky.js';
import { Fishing } from './fishing.js';
import { FishingHud } from './fishingHud.js';
import { Racing } from './racing.js';
import { StreetNos } from './streetNos.js';
import { NavArrows } from './navArrows.js';
import { Thermal } from './thermal.js';
import { Brawl } from './brawl.js';
import { FightFx } from './fightFx.js';
import { PlayerVoice } from './playerVoice.js';
import { PropVehicles } from './propVehicles.js';
import { GlbBikes, BIKE_SKINS } from './glbBikes.js';
import { Farms } from './farms.js';
import { StreetAtms } from './streetAtms.js';
import { Prison } from './prison.js';
import { CashVans } from './cashVans.js';
import { Episodes } from './episodes.js';
import { Flyovers } from './flyovers.js';
import { Ufo } from './ufo.js';
import { Secrets } from './secrets.js';
import { Calls } from './calls.js';
import { Mick } from './mick.js';
import { Trevor } from './trevor.js';
import { Outfits } from './outfits.js';
import { Circuit, F1Drivers } from './circuit.js';
import { Heli } from './heli.js';
import { SpecialAbility } from './specialAbility.js';
import { TechShop } from './techShop.js';
import { START } from './spawn.js';
import { Shipment } from './shipment.js';
import { Threats } from './threats.js';

// (v1.4.8: an event nobody listens for no longer makes a new empty array each time it's sent)
const NO_HANDLERS = Object.freeze([]);
const _actors = [], pushAll = (out, l) => { for (let i = 0; i < l.length; i++) out.push(l[i]); };
class Events { constructor() { this.h = {}; } on(n, f) { (this.h[n] ||= []).push(f); } emit(n, e) { for (const f of this.h[n] || NO_HANDLERS) f(e); } }

// WebGPU devices that fail at runtime fall back to the WebGL2 backend (remembered per device, for this release: the
// next one tries WebGPU again, so a failure that release fixed doesn't keep a phone on WebGL2 for good; up to
// v0.61 the key was fixed at '0.6.0', so one failure, ever, held it there)
const BACKEND_KEY = 'greenCounty.backend', APP_VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';
function guardWebGPU() {
  const q = new URLSearchParams(location.search);
  // v0.80: clear any stale WebGL2 lockout once so Android phones retry WebGPU after BindGroupLayout fix
  try {
    if (localStorage.getItem('greenCounty.webgpuReset') !== '0.80') {
      localStorage.removeItem('greenCounty.renderer');
      localStorage.removeItem(BACKEND_KEY);
      localStorage.removeItem('greenCounty.gpuFail');
      localStorage.setItem('greenCounty.webgpuReset', '0.80');
    }
  } catch { }
  // (WebGL2 when you chose it in the Dev menu, kept across updates; or when WebGPU failed on this device this release)
  if (!q.get('backend')) { try { if (localStorage.getItem('greenCounty.renderer') === 'webgl' || localStorage.getItem(BACKEND_KEY) === 'webgl:' + APP_VERSION) { q.set('backend', 'webgl'); history.replaceState(null, '', '?' + q); } } catch { } }
  const bad = /Instance dropped|valid external Instance|Device lost|GPUDevice|createBuffer failed|createRenderPipeline|WGSL/i;
  const fallback = (msg) => {
    if (new URLSearchParams(location.search).get('backend') === 'webgl' || window.__fellBack) return;
    window.__fellBack = true; console.warn('WebGPU failed, switching to WebGL2:', msg);
    // (and why, for Dev → Quick to show after the reload)
    try { localStorage.setItem(BACKEND_KEY, 'webgl:' + APP_VERSION); localStorage.setItem('greenCounty.gpuFail', APP_VERSION + ' · ' + String(msg).slice(0, 240)); } catch { }
    // ((v1.7.5) the game saved first: a phone's GPU giving up in the middle of a fight shouldn't lose what you'd done)
    try { window.GC?.save?.now?.(); } catch { }
    const q2 = new URLSearchParams(location.search); q2.set('backend', 'webgl'); location.replace('?' + q2);
  };
  window.__gpuFallback = fallback;   // (main.js: repeated WebGPU validation errors, or the device lost)
  addEventListener('error', e => { if (bad.test(String(e.message))) fallback(e.message); });
  addEventListener('unhandledrejection', e => { if (bad.test(String(e.reason && (e.reason.message || e.reason)))) fallback(String(e.reason)); });
}
guardWebGPU();

// the new game's start: Woodley precinct, facing north along the shops (spawn.js)

await recoverSave().catch(e => console.warn('save recovery', e));   // (v1.7.14) a missing or broken save back from its backup
const G = await boot();
loading.set(0.42, 'Bringing the town to life…');
G.loading = loading;
// (v0.91) the start's models fetched straight away, so they're in before the loading screen lifts: Cal, the street
// people's rigs, Cal's Range Rover
setTimeout(() => { for (const r of ['cal', 'casual', 'woman', 'officer', 'officer2', 'sophia', 'builder', 'lace']) G.people?.rigs?.load(r); G.heroCars?.load('rangerover'); }, 0);
G.events = new Events();
G.setQuality = choice => {
  if (!presets.includes(choice)) return;
  if (!G.save.now()) { G.hud.toast('Could not save before changing graphics'); return; }
  const url = new URL(location.href);
  try { localStorage.setItem(preferenceKey,choice); url.searchParams.delete('quality'); }
  catch { url.searchParams.set('quality',choice); }
  url.searchParams.set('graphicsMenu','1');
  location.replace(url.href);
};
// (v1.0) Medium's boost above 60: only while the phone isn't warm (no thermal reading counts as cool: one try)
const target = () => frameTarget(G.device,G.Q.get('fps'),G.budget?.targetFps,!!G.budget?.boost && G.thermalGov?.cool !== false);
// (a boost preset starts at 60 and earns the higher rate: six quiet windows in a row)
const startFps = () => G.budget?.boost ? Math.min(60, target()) : target();
const tuning = {fps:startFps(),quiet:0};
G._fps = tuning.fps;
addEventListener('gcdevicechange', () => {
  const previous = target();
  G.device = deviceProfile();
  if (previous !== target()) { G._fps = tuning.fps = startFps(); tuning.quiet = 0; }
  if (G.hud && qualityFor(G.choice,G.device,G.touch) !== G.quality) G.setQuality(G.choice);
});
G.version = APP_VERSION;
G.retryWebGPU = () => { try { localStorage.removeItem(BACKEND_KEY); localStorage.setItem('greenCounty.renderer', 'webgpu'); } catch { } const q = new URLSearchParams(location.search); q.set('backend', 'webgpu'); G.save.now(); location.replace('?' + q); };
G.useWebGL = () => { try { localStorage.setItem(BACKEND_KEY, 'webgl:' + APP_VERSION); localStorage.setItem('greenCounty.renderer', 'webgl'); } catch { } const q = new URLSearchParams(location.search); q.set('backend', 'webgl'); G.save.now(); location.replace('?' + q); };
G.time = 0; G.dt = 0;
G.save = new Save(G);
// world clock & weather continue from the save
if (G.save.world) { Object.assign(G.world.s, G.save.world); G.world.update(0); }
if (G.Q.get('time')) G.world.setHour(Number(G.Q.get('time')));
if (G.Q.get('weather')) G.world.force(G.Q.get('weather')), G.world.s.seg.start -= 3600;
if (G.Q.get('scale')) G.world.s.scale = Number(G.Q.get('scale'));
G.input = new Input(document.body);
G.signals = new Signals(G.net);
G.traffic = new Traffic(G.net, G.signals, { seed: (Math.random() * 1e9) | 0 });
G.traffic.tiles = G.tiles;   // exact road/bridge mesh heights for nearby NPC vehicles
G.carDyn = new CarDynamics(G);   // player driving, collisions, struck cars sliding (carPhysics.js)
G.traffic.dyn = G.carDyn;   // (for cars retiring out of sight, traffic.retire)
G.tyreFx = new TyreFx(G.scene);   // skid marks and tyre smoke
G.lampGlow = new LampGlow(G);       // far street lights at night (lampGlow.js)
G.carLights = new CarLights(G);     // car lamps glowing, red pools behind brakes, the headlights' light (carLights.js)
G.breakables = new Breakables(G);   // street furniture, trees, hedges and walls that give way; crash debris
G.buildingDamage = new BuildingDamage(G); G.wreckage = new Wreckage(G);   // (v1.5.5) aircraft crashing on buildings (wreckage.js)
G.royale = new Royale(G);   // (v1.7.22) Drop Zone: the battle royale (royale.js)
G.houseBlast = new HouseBlast(G);   // (v1.7.21) rockets into houses: the people in them, the house flattened (houseBlast.js)
// (v1.7.21) Rapier for the solid debris (physics.js): fetched a few seconds in, its own file (www/rapier.js)
G.physics = new Physics(G); G.breakables.debris.phys = G.physics; setTimeout(() => G.physics.load(), 4000);
   // (v1.2) cars through walls: the hole, the room behind, the door thrown
G.traffic.maxVehicles = G.budget.vehicles; G.traffic.drawDist = G.budget.vehicleDist; G.traffic.setRadius?.(G.budget.bubble);
G.vehicleRenderer = new VehicleRenderer(G.scene, G.renderer.shadowMap.enabled && G.budget.shadow?.traffic !== false);
G.vehicleRenderer.bikes = new GlbBikes(G.scene);   // (v1.1.4) the dirt bikes' own models (glbBikes.js)
G.vehicleRenderer.props = new PropVehicles(G.scene);   // (v0.93) the farm's backhoe (propVehicles.js)
G.vehicleRenderer.heroCars = G.heroCars = new HeroCars(G.scene); G.heroCars.G = G; G.heroCars.castShadows = G.vehicleRenderer.shadowsOn;   // the Range Rovers drawn up close (heroCars.js)
G.vehicleRenderer.tiles = G.tiles;   // (ground under the cars, for their neon underglow)
G.vehicleRenderer.cockpit = G.cockpit = new Cockpit(G);   // every other car's cabin from the driver's seat (carInterior.js)
G.people = new People(G.scene, G.renderer.shadowMap.enabled);
G.signalRenderer = new SignalRenderer(G.scene, G.net, G.signals);
G.peds = new Peds(G);
G.barks = new Barks(G);   // voices in the street and the police (v0.69)
// what the camera can see (filled in each frame; the police, taxis, buses, emergency and render culling use it)
const camInfo = { night: 0, rain: 0, hour: 12, fx: 0, fz: 0, vx: 0, vz: 0, speed: 0, visible: (x, y, z, r) => { sph.center.set(x,y,z); sph.radius = r+2; return frustum.intersectsSphere(sph); } };
G.camInfo = camInfo;
G.police = new Police(G);
G.wanted = new Wanted(G, camInfo);   // coming after you, only for a killing (wanted.js; updated from police.update)
G.cones = new Cones(G);              // traffic cones at police scenes (cones.js)
G.haptics = new Haptics(G);          // controller rumble and DualSense triggers (haptics.js)
G.neighbourhood=new Neighbourhood(G);
G.emergency = new Emergency(G);      // ambulances and fire engines, all over the map (emergency.js)
G.fireFx = new FireFx(G);            // flames, smoke, explosions and their light (fireFx.js)
G.forget = new Forget(G);
G.vfire = new VehicleFires(G);       // vehicles catching fire and blowing up (vehicleFire.js)
G.taxis = new Taxis(G, camInfo);      // cabs on the streets and Kerb rides (taxis.js)
G.carjack = new Carjack(G);           // taking anyone's car or bike; riders thrown off bikes (carjack.js)
G.parking = new Parking(G);
G.buses = new Buses(G);
G.transit = new Transit(G);
G.traffic.busStop = v => G.buses.stopFor(v);
G.trains = new Trains(G);
G.stations = new Stations(G);   // platforms at every station of the lines passengers ride (stations.js)
G.karting = new Karting(G);     // (v0.98) the karting centres: three indoor halls and an outdoor circuit (karting.js)
G.karting.hook();
G.casino = new Casino(G);
G.landmarks = new Landmarks(G);
G.atmos = new Atmos(G);
G.skyFx = new SkyFx(G);   // lightning bolts, thunder, shooting stars
G.fuel = new Fuel(G);             // every car's tank, the fuel gauge and the petrol stations (fuel.js)
G.garage = new Garage(G);         // car customisation garages in every town (garage.js)
G.houseGarages = new HouseGarages(G);   // (v1.7.14) garages on the side of houses (houseGarages.js)
G.carOrders = new CarOrders(G);         // (v1.7.14) Dex's orders: cars stolen to order (carOrders.js)
G.dealers = new Dealers(G);       // (v1.3.4) the car dealerships: prestige showrooms, approved used, back-street lots (dealers.js)
G.mxFx = new MxFx(G);             // (v1.3.5) motocross: trick and landing call-outs, the landing gauge, rumble, dust and roost (mxFx.js)
G.graffiti = new Graffiti(G);     // street art murals on bridge walls & town-centre alleyways (graffiti.js)
G.interiors = new Interiors(G);   // enterable buildings: doors, interiors, the indoor camera (interiors.js)
G.circuit = new Circuit(G);       // (v1.7.16) Silverstone Circuit: the Grand Prix track in the fields east of the county (circuit.js)
G.f1Drivers = new F1Drivers(G);   // (v1.7.16) the helmets in the F1 cars' open cockpits
G.estate = new Estate(G);         // (v1.6.8) Sonning House: the gated estate on the Thames, its garage for ten cars (sonning.js)
G.breakIns = new BreakIns(G);   // (v1.7.8) kicking doors in, the people inside, searching houses (breakIns.js)
G.heist = new Heist(G);           // (v1.7.8) a bank's alarm and the sixty seconds till the police get there (heist.js)
G.grow = new GrowHouses(G);       // (v1.6.6) the cannabis grows: found by the drone's thermal camera, cut, bagged, sold (growHouses.js)
G.coastalResorts = new CoastalResorts(G);   // seaside hotels & restaurants with terraces, infinity pools & interiors (coastalResorts.js)
G.buyableHomes = new BuyableHomes(G);       // (v1.8.1) 28 pre-built Blender 5.1.2 buyable homes across Berkshire & all 6 coasts
if (G.save.data?.ownedHomes) G.buyableHomes.deserialize(G.save.data.ownedHomes);
G.port = new Port(G);   // (v1.5.2) North Bay Container Port: the quay, the ship, cranes and the container maze (port.js)
G.ports = COASTAL_YARDS.map(s => s === G.port.site ? G.port : new Port(G, s));   // (v1.7.15) and four more round the island, each its own layout
G.shelteredAt = (x, y, z) => !!G.brothers?.me?.inside || !!G.estate?.sheltered(x, y, z) || G.atmos.sheltered(x, y, z);
G.coverNear = (x, z, r) => G.atmos.coverNear(x, z, r);
G.perf = new Perf(G);
G.raceBench = new RaceBench(G);   // the race benchmark (Dev → Race benchmark, ?bench=race; raceBench.js)
G.loadGov = new LoadGov(G);   // (v1.7.4) the heavy-scene governor: sheds the background before the resolution (loadGov.js)
G.gfxLab = new GfxLab(G);   // the graphics lab: A/B switches and the frame breakdown (gfxLab.js)
G.thermalGov = new ThermalGov(G);   // (Android) a little less resolution as the phone heats
if (G.Q.get('lab') === '1') setTimeout(() => G.gfxLab.toggle(true), 2500);   // (back from the lab's GPU-timing reload: the overlay up again)
G.audio = new Audio(G);

// ---------------------------------------------------------------- helpers
const districts = G.manifest.districts.map(d => ({ ...d, core: /town centre|Woodley|Wokingham/.test(d.name), coreR: d.name === 'Woodley' ? 300 : 700 }));
G.districtAt = (x, z) => { let best = null, bd = 1e9; for (const d of districts) { const k = Math.hypot(x - d.x, z - d.z) / d.r; if (k < bd) { bd = k; best = d; } } return best; };
// the district or village you're in, or the nearest one in open country ('near Hurst'), or coastal resort name on the shore
G.districtName = (x, z) => {
  for (const s of COASTAL_SITES) if (Math.hypot(x - s.cx, z - s.cz) < 260) return s.district;
  for (const s of COASTAL_YARDS) if (Math.hypot(x - s.cx, z - s.cz) < 160) return s.name;
  const tx = Math.floor(x / 256), tz = Math.floor(z / 256);
  if (G.island?.isCoastTile(`${tx}_${tz}`)) return 'Green County Coast';
  const d = G.districtAt(x, z); if (!d) return 'Green County';
  const k = Math.hypot(x - d.x, z - d.z) / d.r; return k < 1.25 ? d.name : k < 4 ? 'near ' + d.name : 'Green County';
};
G.roadName = (x, z) => { const n = G.net.nearest(x, z, 30, e => !!G.net.roadName(e)); return n ? G.net.roadName(n.e) : ''; };
const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere();
G.wildlife = new Wildlife(G, camInfo);   // wildlife, farm animals and pets: dogs out with their people, cats (wildlife.js)
G.nearTrees = new NearTrees(G);   // the Blender-grown trees near you, the leaf-card crowns beyond (nearTrees.js)
function kerbPlace(x, z, filter) {
  const n = G.net.nearest(x, z, 200, filter || (e => (G.net.flags[e] & 16) && !/primary|trunk|motorway/.test(G.net.classes[G.net.cls[e]])));
  if (!n) return { x, z, heading: 0 };
  const off = G.net.width[n.e] / 2 - 1.0;
  return { x: n.x + n.dz * off, z: n.z - n.dx * off, heading: Math.atan2(n.dz, n.dx), e: n.e };
}
G.kerbPlace = kerbPlace;
G.teleport = (x, z, heading) => {
  const B = G.brothers, me = B.me, v = B.vehicleOf(me), net = G.net;
  // Direct placement on coastal resort promenades / beaches so jumping to a seaside hotel or beach drops you right on the coast
  const coastKey = `${Math.floor(x / 256)}_${Math.floor(z / 256)}`;
  const nearCoastSite = COASTAL_SITES.find(s => Math.hypot(x - s.cx, z - s.cz) < s.padR + 40);
  if (nearCoastSite || G.island?.isCoastTile(coastKey)) {
    let tx = x, tz = z, hd = heading ?? 0;
    if (nearCoastSite) {
      // Place cleanly on the sunny promenade facing the hotel/restaurant entrance
      const d = G.coastalResorts?.resorts?.find(r => r.cfg.id === nearCoastSite.id)?.site?.door;
      const nx = -nearCoastSite.ay[0], nz = -nearCoastSite.ay[1];
      const off = v ? 11 : 5.5;
      tx = (d?.x ?? nearCoastSite.cx) + nx * off;
      tz = (d?.z ?? nearCoastSite.cz) + nz * off;
      hd = heading ?? Math.atan2(-nz, -nx);
    }
    if (v) { v.x = tx; v.z = tz; v.heading = hd; v.y = 0; v.sp = 0; me.x = tx; me.z = tz; B.cam.yaw = hd + Math.PI; }
    else { me.x = tx; me.z = tz; me.heading = hd; B.cam.yaw = hd + Math.PI; }
    me.y = 0; G._needGround = true;
    G.hud.fade(nearCoastSite ? nearCoastSite.name + ' · ' + nearCoastSite.district : G.districtName(tx, tz));
    return;
  }
  const n = net.nearest(x, z, 250, e => (net.flags[e] & 16) && !/motorway|trunk/.test(net.classes[net.cls[e]]));
  if (!n) return;
  let hd = Math.atan2(n.dz, n.dx), dir = 1;
  if (heading != null && Math.cos(hd - heading) < 0 && !(net.flags[n.e] & 1)) { hd += Math.PI; dir = -1; }
  const w = net.width[n.e] / 2;
  // left of the travel direction: (dz,-dx) * dir
  const lx = n.dz * dir, lz = -n.dx * dir;
  if (v) { const o = w - 1.0; v.x = n.x + lx * o; v.z = n.z + lz * o; v.heading = hd; v.y = 0; v.sp = 0; me.x = v.x; me.z = v.z; B.cam.yaw = hd + Math.PI; }
  else { const o = net.pav[n.e] ? w + 1.3 : w + 0.6; me.x = n.x + lx * o; me.z = n.z + lz * o; me.heading = hd; B.cam.yaw = hd + Math.PI; }
  me.y = 0; G._needGround = true;
  G.hud.fade(G.districtName(x, z));
};

// ---------------------------------------------------------------- Cal and his car
const init = G.save.initialBrothers(START);
G.brothers = new Brothers(G, init);
G.parkour = new Parkour(G);
G.ladders = new Ladders(G);
G.footChase = new FootChase(G);   // (v1.3.7) the police on foot over walls, fences, roofs and ladders   // (v1.3.7) access ladders up flat roofs: Cal and the police climb them
G.skatepark = new Skatepark(G);   // (v1.1.4) Sonning Bay Skatepark (skatepark.js)
G.surf = new SurfWaves(G);         // (v1.1.4) surf on the surf beaches (surfWaves.js)
G.boards = new Boards(G);         // (v1.1.4) skateboards and surfboards (boards.js)
G.boat = new Boat(G);             // (v1.4.9) the speedboat you can drive (boat.js)
G.underwater = new Underwater(G); // (v1.6.2) the camera under the water: the haze, the light, the fish (underwater.js)
G.yachts = new Yachts(G);         // (v1.5.4) motor yachts at anchor off the resorts (yachts.js)
G.craftPaint = new CraftPaint(G);   // (v1.5.5) paint for the aircraft and the boats (craftPaint.js)
G.parachute = new Parachute(G);   // (v1.5.5) bailing out of an aircraft (parachute.js)
G.airfield = new Airfield(G); G.flight = new Flight(G); G.flightHud = new FlightHud(G);   // (v1.5.4) Loddon Vale Airfield and the aircraft you fly
G.distantBoats = new DistantBoats(G); G.beachProps = new BeachProps(G);   // (v1.4.9) boats out at sea, deckchairs on the sand
G.falls = new Falls(G);   // (v1.1.3) Cal knocked down, blown back, and up again (falls.js)
G.hud = new Hud(G);
G.localJobs = new LocalJobs(G);
G.drift = new SeasonalDrift(G);
G.phone = new Phone(G);              // the phone: Kerb, the atlas, the radio (phone.js)
// the Kestrel drone (drone.js), its screen and controls (droneHud.js), the sky and far land it flies in (droneSky.js)
// and its thermal camera (thermal.js)
G.drone = new Drone(G); G.droneRace = new DroneRaces(G);   // drone races (droneRace.js)
G.droneHud = new DroneHud(G); G.droneSky = new DroneSky(G); G.thermal = new Thermal(G);
// fishing at the lakes (fishing.js): the rods, the fish and the fight; its screen and controls (fishingHud.js)
G.fishing = new Fishing(G); G.fishingHud = new FishingHud(G);
G.streetNos = new StreetNos(G);     // (v1.7.9) nitrous on the street, from a mod shop (streetNos.js)
G.racing = new Racing(G);            // street races on six routes round the county, against five rivals (racing.js)
G.motocross = new Motocross(G);      // (v1.3.1) the motorbike venues: Hollow Wood Scramble, Winnersh Supercross, Smallmead Speedway (motocross.js)
G.streetRaces = new StreetRaces(G);   // (v0.97) a sports car in the traffic flashes you: flash back and race it (streetRace.js)
G.navArrows = new NavArrows(G);      // green floor guidance chevrons for map waypoints (navArrows.js)
G.techShop = new TechShop(G);        // TechZone, the gadget shops in every town (techShop.js)
G.controller=new Controller(G);
G.radio = new GameRadio(G);
G.brawl = new Brawl(G);
G.fightFx = new FightFx(G);   // (v1.6.7) what a blow looks like landing (fightFx.js)
G.calVoice = new PlayerVoice(G);
G.farms = new Farms(G);              // (v0.93) farm fields with the farmer's backhoe (farms.js)
G.prison = new Prison(G);            // (v0.95) HMP Shinfield: the wall, the wing, officers, dogs, visits, remand (prison.js)
G.atms = new StreetAtms(G);          // (v0.93) cash machines in the street: the account, hacking, the ram raid (streetAtms.js)   // (v0.93) Cal's own lines: chases, races, fights, jobs (playerVoice.js)
G.episodes = new Episodes(G);      // (v1.7.6) the story: Episode One, Ollie in the boot (episodes.js)
// a new game (no save; the title screen's New game wipes it) starts with Episode One; a URL with any options (the
// tests, the benches) doesn't
if (!G.save.data && !location.search) G.episodes.newGame();
G.cashVans = new CashVans(G);     // (v0.95) armoured cash vans on their rounds: chase, ram, crack the back (cashVans.js)
G.combat = new Combat(G);                 // weapons, fists, Cal's arms (combat.js)
G.ufo = new Ufo(G);                    // (v1.6.8) a UFO on the odd night (ufo.js)
G.secrets = new Secrets(G);              // (v1.7.14) the secrets: gnomes, the stranger, the thing in the Thames (secrets.js)
G.calls = new Calls(G);                  // (v1.7.15) phone calls from the people you work for, and calls to them (calls.js)
G.mick = new Mick(G);                    // (v1.7.15) Mick rings with garage jobs (mick.js)
G.trevor = new Trevor(G);                // (v1.7.15) Trevor rings with containers to empty at the ports (trevor.js)
G.flyovers = new Flyovers(G);           // (v0.90) airliners crossing the sky now and then (flyovers.js)
G.threats = new Threats(G);            // (v1.5.4) which way the police and the shots are coming from (threats.js)
G.shipment = new Shipment(G);          // (v1.5.3) the 4v4 mini-game at the container port (shipment.js)
G.heli = new Heli(G, 'police');         // (v1.5.3) police air support at five stars, in police colours (heli.js)
G.airAmb = new Heli(G, 'ambulance');   // (v1.6.8) the yellow air ambulance: out to scenes with more than one dead, lands near them
G.special = new SpecialAbility();         // Dead Eye (RDR2) & Focus Drive (GTA V) slow-mo special abilities
G.gore = new Gore(G);                     // blood: spray, spatter, wounds, pools (gore.js)
G.outfits = new Outfits(G); G.people.rigs.outfits = G.outfits;   // (v1.7.16: the wardrobe: track jacket or bomber)
G.people.rigs.onHero = (slot, a, dt) => { const r = G.combat.pose(slot, a, dt); G.grow?.rig(slot, a); if (G.fishing?.active) G.fishing.poseArms(slot, a, slot.arms); G.episodes?.poseArms?.(slot, a, slot.arms, dt); if (G.parachute?.state || G.parachute?.drop) G.parachute.rig(slot, a, slot.arms); return r; };
// Cal's own car is a Range Rover (very old saves had a hatch under this id). A save from the two-brother game keeps
// Leon's white one and his road bike, now Cal's too
const OWN = { 'cal-car': 'rangerover', 'leon-car': 'rangerover' };
for (const sv of G.save.vehicles) {
  const cust = sanitizeCustom(sv.custom, sv.paint);
  const paint = cust ? cust.paint : (sv.id === 'cal-car' ? 0x1e4d38 : sv.id === 'leon-car' ? 0xffffff : sv.paint);
  const v = G.traffic.add({ id: sv.id, kind: 'parked', model: OWN[sv.id] || sv.model, paint, custom: cust || undefined, x: sv.x, y: sv.y, z: sv.z, heading: sv.heading, parked: true, free: true, owner: sv.owner === 'Leon' ? 'Cal' : sv.owner, parkedBy: sv.parkedBy, dmg: Array.isArray(sv.dmg) ? sv.dmg.slice(0, 4) : undefined, tune: sv.tune, fuel: typeof sv.fuel === 'number' ? sv.fuel : undefined, skin: BIKE_SKINS[sv.skin] ? sv.skin : undefined, bought: sv.bought || (/^sale-/.test(sv.id) && !!sv.owner) || undefined });
  if (sv.id.startsWith('p:')) G.save.taken.add(sv.id);
}
if (!G.traffic.byId.has('cal-car')) {
  // on the service road at the north end of the precinct, in view from the start: British racing green
  const a = kerbPlace(START.x, START.z - 33);
  G.traffic.add({ id: 'cal-car', kind: 'parked', model: 'rangerover', paint: 0x1e4d38, x: a.x, y: 0, z: a.z, heading: a.heading, parked: true, free: true, owner: 'Cal' });
}
// his scrambler, across the bay from the car, nose in (added to older saves too)
if (!G.traffic.byId.has('cal-bike')) {
  const c = G.traffic.byId.get('cal-car');
  if (c) {
    const k = kerbPlace(c.x + Math.cos(c.heading) * 12, c.z + Math.sin(c.heading) * 12);
    G.traffic.add({ id: 'cal-bike', kind: 'parked', model: 'dirtbike', skin: 'mx_orange', paint: 0xe0601c, x: k.x, y: 0, z: k.z, heading: k.heading + 0.25, parked: true, free: true, owner: 'Cal' });
  }
}
// ((v1.7.5) where Cal's car and bike live: left somewhere and you're a long way off for a minute, back they come
// (forget.js); a bought car comes back to a bay along the kerb from here)
{ const a = kerbPlace(START.x, START.z - 33), car = G.traffic.byId.get('cal-car'), bike = G.traffic.byId.get('cal-bike');
  if (car) car.home = { x: a.x, z: a.z, heading: a.heading, y: null };
  if (bike) { const k = kerbPlace(a.x + Math.cos(a.heading) * 12, a.z + Math.sin(a.heading) * 12); bike.home = { x: k.x, z: k.z, heading: k.heading + 0.25, y: null }; } }
// (v1.1.4) four more of the Meshy dirt bikes, free to ride, in a row on the sand behind Sonning Bay Skatepark
['mx_green', 'mx_redwhite', 'mx_scrambler', 'mx_yellow'].forEach((skin, i) => {
  const id = 'park-bike-' + skin; if (G.traffic.byId.has(id)) return;
  G.traffic.add({ id, kind: 'parked', model: 'dirtbike', skin, paint: BIKE_SKINS[skin].paint, x: PARK.x - 6 + i * 4, y: 0, z: PARK.z + PARK.D / 2 + PARK.apron + 2.5, heading: -Math.PI / 2 + 0.3, parked: true, free: true });
});
// (v1.5.4) a police motorbike (glbBikes.js 'police_bike', a road motorcycle) on the kerb outside each police station
STATIONS.forEach(([, x, z], i) => {
  const id = 'police-bike-' + i; if (G.traffic.byId.has(id)) return;
  const k = kerbPlace(x, z);
  G.traffic.add({ id, kind: 'parked', model: 'motorcycle', skin: 'police_bike', paint: BIKE_SKINS.police_bike.paint, x: k.x, y: 0, z: k.z, heading: k.heading + 0.3, parked: true, free: true });
});
// the simulated fleet that was around him comes back with the same ids
G.traffic.anchors = G.brothers.b;
G.traffic.restoreFleet(G.save.fleet, i => G.buses.routes.find(r => r.i === i));
// driving when the game closed: back at the wheel
{ const v = G.brothers.vehicleOf(G.brothers.me); if (v) { v.parked = false; v.player = true; } }
G._needGround = true;

// ---------------------------------------------------------------- loop
G.focus = { x: G.brothers.me.x, z: G.brothers.me.z };
let last = performance.now(), started = false;
G.tiles.update(G.focus.x, G.focus.z);
G.police.init();
addEventListener('visibilitychange', () => { if (document.hidden) G.save.now(); });
addEventListener('pagehide', () => G.save.now());
G.events.on('impact', e => {
  G.audio.crash(e.x, e.z, Math.min(1, e.speed / 10));
  // a big smash in your own car plays out in slow motion for a moment (?slowmo=0 turns it off)
  if (e.v && e.v.player && e.speed > 13 && !(G.slowmo > 0) && G.Q.get('slowmo') !== '0') G.slowmo = 1.1;
});
G.events.on('horn', e => { G.audio.horn(e.x, e.z, e.v); G.traffic.onHorn?.(e); });
G.events.on('parked', () => G.save.now());

G.simSteps = Number(G.Q.get('sim')) || 1;   // extra simulation substeps per rendered frame (dev/testing)
// Frame pacing (v0.36). The screen's own vsync time (the rAF timestamp) drives everything, so motion steps evenly.
// The limiter only runs when the target is below the screen's rate (60 on a 120 Hz phone, 30 on High), and lets a
// frame through up to a third of an interval early: callbacks wobble by a millisecond or two, and the old limiter
// (0.8 ms) threw those frames away, turning a 16.7 ms frame into a 33 ms one now and then: the jitter at any setting.
let _hzT = [], _lastCb = 0;
// (v0.91) the two-wheelers whose riders are drawn as rigged people up close: seat height and the hips' place along the
// bike (from motorcycles.js's riders), a helmet on the motorbikes; the scooter's rider stands on its deck
// (v1.4.8: a helmet on the mopeds too, and on Cal on any of them, his own clothes on underneath)
const RIDDEN = { moped: { seat: 0.82, hx: -0.19, helmet: true }, motorcycle: { seat: 0.82, hx: -0.19, helmet: true }, dirtbike: { seat: 1.0, hx: -0.19, helmet: true }, escooter: { stand: true, deck: 0.2, hx: -0.12 } };
function frame(time) {
  const now = time || performance.now();
  // the screen's refresh interval: the median gap between callbacks
  if (_lastCb) { _hzT.push(now - _lastCb); if (_hzT.length > 61) _hzT.shift(); if (_hzT.length > 20 && (G.frame & 31) === 0) { const s2 = _hzT.slice().sort((a, b) => a - b); G._displayMs = s2[s2.length >> 1]; } }
  _lastCb = now;
  const interval = 1000 / G._fps, displayMs = G._displayMs || 16.67;
  if (interval > displayMs * 1.25) {
    if (now < (G._nextFrame || 0) - interval * 0.34) return;
    G._nextFrame = now - (G._nextFrame || now) > interval ? now + interval : (G._nextFrame || now) + interval;
  }
  const elapsed = now-last;
  let dt = Math.min(0.05,elapsed/1000); last = now;
  G._renderMs = elapsed;
  if (G.casino.frame) return;
  G.radio.update();
  G.controller.poll(dt);
  if (loading.active) loading.hold(G.radio.opened || !G.hud.menu.el.hidden);
  if (G.radio.opened || !G.hud.menu.el.hidden || document.hidden) { G._ema = 0; G._resT = 0; tuning.quiet = 0; return; }
  // a pub game on screen: the world waits (and the phone gets all its time for the game)
  if (G.interiors?.games?.open) { last = now; return; }
  if (G.Q.get('fixeddt')) dt = Number(G.Q.get('fixeddt'));
  const rawDt = dt; G.rawDt = rawDt;
  const spScale = G.special ? G.special.update(G, rawDt) : 1;
  // (v1.6.7) hit-stop: a blow landing catches the world for a few hundredths of a second (fightFx.js)
  if (G.hitstop > 0) { G.hitstop -= rawDt; dt *= 0.08; }
  if (G.slowmo > 0) { G.slowmo -= dt; dt *= G.slowmo > 0.35 ? 0.3 : 1 - 0.7 * Math.max(0, G.slowmo) / 0.35; }
  dt *= spScale;
  // (v0.91) the weapon wheel open: the world all but stops (3% speed) so you can choose without being shot or
  // arrested; eased in and out over a fifth of a second so it doesn't jolt
  { const want = G.hud.wheelOpen ? 0.03 : 1; G.wheelScale = (G.wheelScale ?? 1) + (want - (G.wheelScale ?? 1)) * Math.min(1, rawDt * 14); if (G.wheelScale > 0.995) G.wheelScale = 1; dt *= G.wheelScale; }
  G.driveSeconds = Math.min(.5,elapsed/1000)/Math.max(1,Math.ceil(G.simSteps));
  for (let k = 1; k < G.simSteps; k++) step(dt, false);
  step(dt, true);
}
const _fwd = new THREE.Vector3();
// at a fishing peg on foot, Use starts fishing (unless a car or a door is nearer)
function fishUse() {
  G.fishing.scan();
  if (!G.fishing.here || !G.input.pressed.has('use') || G.interiors?.prompt || G.brothers.nearestVehicle()) return false;
  G.input.consume('use'); G.fishing.tryStart(); return true;
}
function step(dt, render) {
  G.dt = dt; G.time += dt;
  const B = G.brothers, me = B.me;
  // until the ground under the active brother has streamed in, hold position
  if (G._needGround) {
    const gy = G.tiles.terrain(me.x, me.z);
    if (gy != null) {
      for (const b of B.b) { const g = G.tiles.ground(b.x, b.z); if (g != null) b.y = g; }
      for (const v of G.traffic.list) if (v.free || v.owner) {
        if (v.parked && seatVehiclePose(G.tiles, v, v.def)) continue;
        const g = G.tiles.ground(v.x, v.z, v.y || gy + 1);
        if (g != null && (!v.y || Math.abs(v.y - g) > 1.5)) v.y = g;
      }
      G._needGround = false;
      G.parkour?.reset?.();   // (a teleport ends any fall he was in: off a roof, or a parachute cut away 400 m up, it isn't a drop onto where he's landed)
      if (!started) { started = true; B.cam.yaw = me.heading + Math.PI; }   // (v0.91: the loading screen stays until the rest is in too)
    }
  }
  pm.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  G.world.update(dt);
  G.skyFx.update(dt);
  // in fog, snow and heavy rain nothing much past the visibility is seen at all: pull the camera's far plane in to
  // it (squared-exponential fog is all but solid by 3.2 / density), so the far streets aren't drawn for nothing.
  // (The drone sets its own far plane up high; the sky is the background and isn't clipped.)
  if (!G.drone.active && !G.flight.active && !G.parachute?.active) {   // (the parachute: droneSky.js sees to it, as the aircraft's)
    const far = Math.round(Math.min(2600, Math.max(380, 3.2 / Math.max(1e-5, G.U.fogDensity.value))) / 20) * 20;
    if (G.camera.far !== far) { G.camera.far = far; G.camera.updateProjectionMatrix(); }
  }
  // (drivers put their lights on in rain, snow and fog alike)
  { const c = G.world.cur; camInfo.night = G.U.night.value; camInfo.rain = Math.max(c.rain, c.snow || 0); camInfo.fog = c.fog || 0; camInfo.hour = G.world.hours(); }
  G.brawl.update(dt);   // (v0.91) fist fights: people who fight back, counters, throws (brawl.js); first, so a Counter takes the Use press
  if (!G._needGround && G.casino.approach()) return;
  if (!G._needGround) { if (G.raceBench?.driving) G.raceBench.drive(dt); else if (G.perf.fly.active) G.perf.fly.update(); else if (G.garage?.open || G.dealers?.open) { /* held in customisation bay, or looking round a car for sale */ } else if (G.shipment?.streaks?.cam) G.shipment.streaks.control(dt); else if (G.flight.active) G.flight.fly(dt, G.flightHud.input(dt)); else if (G.drone.active) { G.drone.update(dt, G.droneHud.input(dt)); G.droneRace.update(dt); } else if (G.fishing.active) G.fishing.update(dt, G.fishingHud.input(dt)); else if (G.ufo?.scene) G.ufo.sceneStep(dt); else if (G.episodes.hold) G.episodes.holdStep(dt); else if (fishUse()) { /* at a peg: Use goes fishing */ } else if (!G.transit.update(dt) && !G.taxis.ride(dt) && !G.carjack.update(dt)) { B.update(dt, G.input); if (!G.interiors.homeTV.seated && !G.estate?.care?.mode) G.controller.actions(dt); else { G.controller.hitPressed = false; G.controller.hitHeld = false; } if(!G.estate?.care?.mode) G.combat.update(dt, G.controller.hitPressed, G.controller.hitHeld); } }
  if (!G._needGround && G.combat._projAt !== G.time) G.combat.updateProjectiles(dt);   // (v1.6.0: bombs fall and stickies ride along while you fly the drone or drive)
  // the world streams around the drone while it flies (anywhere on the map), otherwise around Cal
  const F = G.drone.focus() || me;
  G.focus.x = F.x; G.focus.z = F.z;
  G.mxFx.update(dt);   // (v1.3.5: in races too)
  // standing at a signalised crossing presses the button (calls the pedestrian stage)
  // (four times a second, squared distances: it ran over every signal head in the loaded world every frame)
  if (!me.vehicle && (G.brothers.speedNow || 0) < 0.3 && ((G._xingT = (G._xingT || 0) - dt) <= 0)) {
    G._xingT = 0.25;
    const H = G.signalRenderer.heads;
    for (let k = 0; k < H.length; k++) { const h = H[k]; if (!h.ped) continue; const dx = h.x - me.x, dz = h.z - me.z; if (dx * dx + dz * dz >= 25) continue;
      if (!G.signals.ctl[h.ci].demand && G.signals.ped(h.ci) === 'wait') { G.signals.press(h.ci); if (G._pressT !== h.ci) G.hud.toast('Pressed the crossing button · wait for the green man'); G._pressT = h.ci; }
      break;
    }
  }
  { // streaming look-ahead: camera forward and travel velocity
    const fwd = G.camera.getWorldDirection(_fwd), v = G.brothers.vehicleOf(me);
    const sp = v ? (v.sp || 0) : (G.brothers.speedNow || 0), hd = v ? v.heading : me.heading;
    const fl = Math.hypot(fwd.x, fwd.z) || 1;
    const L = G._look ||= { x: 0, z: 0, vx: 0, vz: 0 }; L.x = fwd.x / fl; L.z = fwd.z / fl; L.vx = Math.cos(hd) * sp; L.vz = Math.sin(hd) * sp;
    if (G.drone.active) { L.vx = G.drone.v.x; L.vz = G.drone.v.z; } else if (G.flight.active) { L.vx = G.flight.v.x; L.vz = G.flight.v.z; }
    camInfo.fx = L.x; camInfo.fz = L.z; camInfo.vx = L.vx; camInfo.vz = L.vz; camInfo.speed = Math.hypot(L.vx, L.vz);
    // (v1.6.3) in the air (a plane, the helicopter, the drone, under a canopy): the streamer loads for it (tiles.js)
    { const D = G.flight.active ? G.flight : G.drone.active ? G.drone : G.parachute?.active ? G.parachute : null;
      const agl = D ? D.p.y - (D.groundY ?? D.p.y) : 0;
      G.tiles.air = D && (agl > 25 || camInfo.speed > 30) ? (G._air ||= {}) : null;
      if (G.tiles.air) { G.tiles.air.agl = agl; G.tiles.air.sp = camInfo.speed; } }
    G.tiles.fadeOn = !G._needGround && started;   // (v1.7.2: tiles fade in during play; whole while loading, tileFade.js)
    G.tiles.update(F.x, F.z, L);
  }
  G.nearTrees.update(dt);
  G.signals.update(dt);
  // player as an obstacle for NPC traffic
  const pv = B.vehicleOf(me);
  { const O = G._obst ||= [{ x: 0, z: 0, r: 0, v: 0 }], o = O[0];
    if (pv) { o.x = pv.x; o.z = pv.z; o.r = pv.def.L / 2; o.v = Math.abs(pv.sp || 0); } else { o.x = me.x; o.z = me.z; o.r = 0.5; o.v = 0; }
    G.traffic.obstacles = G.transit.ride ? (G._noObst ||= []) : O; }
  const inRace = G.racing?.race?.state === 'racing', fullRace = inRace && !!G.racing.race.full;   // (v1.4.3 fullRace: street races at open-world fidelity too)
  G.traffic.update(dt, G.focus, camInfo);
  G.karting.update(dt);
  G.skatepark.update(dt); G.surf.update(dt); G.boards.update(dt); G.boat.update(dt); G.yachts.update(dt); G.distantBoats.update(dt); G.beachProps.update();
  G.motocross.update(dt);
  G.racing.update(dt);
  G.streetNos.update(dt);
  G.streetRaces.update(dt);
  G.carDyn.update(dt);
  G.tyreFx.update(dt, G.world.wind);
  G.breakables.update(dt);
  G.buildingDamage.update(dt); G.wreckage.update(dt);
  G.peds.update(dt, G.focus, camInfo);   // (v1.2.9: in a race too: the pavements stay peopled, racing.js)
  if (!inRace) {
    G.buses.update(dt, G.focus, camInfo);
    G.barks.update(dt); G.calVoice.update(dt); G.farms.update(dt);
    if (!G.atms.atms.length && G.interiors.ready) G.atms.load(G.interiors.sites); G.atms.update(dt); G.prison.update(dt);
    G.gore.update(dt); G.fightFx.update(dt);
    G.wildlife.update(dt);
    G.police.update(dt);
    G.cashVans.update(dt);
    G.episodes.update(dt);
    G.cones.update(dt);
  } else if (fullRace) G.wildlife.update(dt);   // (v1.4.0: the woods and fields round a scramble stay alive)
  G.haptics.update(dt);
  G.circuit?.update(dt); G.f1Drivers?.update();   // (v1.7.16: in a race too: it's the Grand Prix's track)
  if (!inRace || (G.frame & 1) === 0) G.trains.update(inRace ? dt * 2 : dt);
  if (!inRace) {
    G.neighbourhood.update(dt);
    G.emergency.update(dt);
    G.vfire.update(dt);
    G.forget.update(dt);   // ((v1.7.5) what you've left a long way behind for a minute stops happening: forget.js)
  }
  G.fireFx.update(dt);   // (after everything that keeps a fire going this frame)
  if (!inRace) G.taxis.update(dt);
  G.atmos.updateCover(me.x, me.z);
  G.atmos.updateLights(me.x, me.z);
  G.atmos.updateNearLights(G.camera.position);
  if (!inRace) {
    G.landmarks.update();
    G.interiors.update(dt);
    G.breakIns.update(dt); G.heist.update(dt);
    G.grow.update(dt); G.grow.hud();
    G.estate.update(dt);
    G.buyableHomes.update(dt);
    G.houseGarages.update(dt); G.carOrders.update(dt); G.calls.update(dt); G.mick.update(dt); G.trevor.update(dt); G.royale.update(dt);
    G.coastalResorts?.update(G.camera.position, me);
    for (const p of G.ports) p.update(G.camera.position);
    G.techShop.update(dt);
    G.fuel.update(dt);
    G.garage.update(dt);
    G.dealers.update(dt);
    G.graffiti.update(dt);
    G.ocean?.update?.(G.camera.position, dt, G.camera);
  }
  G.underwater?.update(dt);   // (v1.6.2: after the camera's moved this frame)
  if ((G._treeT = (G._treeT || 0) - dt) <= 0) {
    G._treeT = 1; let n = 0;
    // (indexed, not destructured: `for (const [x, z] of trees)` made an iterator per tree, thousands at a time)
    for (const t of G.tiles.tiles.values()) if (t.trees && Math.abs(t.data.ox + 128 - me.x) < 300 && Math.abs(t.data.oz + 128 - me.z) < 300) { const T = t.trees; for (let k = 0; k < T.length; k++) { const tr = T[k]; if (Math.abs(tr[0] - me.x) < 25 && Math.abs(tr[1] - me.z) < 25) n++; } }
    G.treesNear = Math.min(1, n / 8);
  }
  if (!render) return;
  // draw dynamic actors
  G.transit.syncCabins(dt);
  if(G.transit.ride)G.transit.riderView(dt,G.transit.riderLook||{dx:0,dy:0});
  if (G.taxis.riding) G.taxis.view(dt);   // in the back of a cab
  G.royale.view();   // (v1.7.22: in the drop plane, royale.js)
  const cam = G.camera.position;
  G.vehicleRenderer.draw(G.traffic.list, cam, G.budget.vehicleDist, camInfo, G.budget);
  G.cashVans.sync(dt); G.episodes.sync(dt);
  G.carLights.update(G.traffic.list, cam);
  G.trains.draw(cam, Math.max(600, G.budget.vehicleDist * 2));
  // (v1.4.8) one list, refilled each frame: it was a new array built from seven spreads every frame
  const actors = _actors; actors.length = 0; actors.push(B.actor[B.active]);
  pushAll(actors, G.transit.people); pushAll(actors, G.neighbourhood.actors); pushAll(actors, G.emergency.actors); pushAll(actors, G.cashVans.actors); pushAll(actors, G.episodes.actors); pushAll(actors, G.interiors.people);
  for (const a of G.grow.actors) if (Math.abs(a.x - me.x) < 160 && Math.abs(a.z - me.z) < 160) actors.push(a);   // (the buyers)
  if (G.prison.group.visible) pushAll(actors, G.prison.people);
  const rigs = G.people.rigs;
  // (v1.2.8) behind the loading screen, one of each street character stands in front of the camera for a few frames,
  // so the passes they're really drawn in (the scene pass, the sun's shadow maps) build their shaders then: warmup's
  // compile is for the screen, and each one met for the first time in play was a stall on a phone.
  // Each figure's shaders are its own (three.js names its bone buffer after it), so two of the commonest are built:
  // once loading ends they wait in the figures' pool (riggedPeople.remove) for the first passers-by of their kind
  if (loading.active && (G._rigWarm || 0) < 12) {
    const roles = ['casual', 'woman', 'officer', 'officer2', 'sophia', 'builder', 'lace'];
    if (roles.every(r => rigs.templates.get(r))) {
      G._rigWarm = (G._rigWarm || 0) + 1;
      const fw = G.camera.getWorldDirection(_fwd), fl = Math.hypot(fw.x, fw.z) || 1, fx = fw.x / fl, fz = fw.z / fl, cp = G.camera.position;
      const P = G.people.constructor;
      roles.forEach((role, i) => {
        const w = G._warmActors ||= {}, a = w[i] ||= { id: 'warm-' + role + i, previewRole: role, visible: true, look: P.randomLook(Math.random), speed: 0, phase: 0, t: 0 };
        const side = (i - 3) * 0.8, x = cp.x + fx * 4 - fz * side, z = cp.z + fz * 4 + fx * side;
        a.x = x; a.z = z; a.y = G.tiles.ground(x, z, me.y + 1) ?? me.y; a.heading = Math.atan2(-fz, -fx);
        actors.push(a);
      });
    }
  }
  if (rigs.previewRole) {
    const heading = B.cam.yaw;
    actors.push({ id:'rig-preview', previewRole:rigs.previewRole, previewClip:rigs.previewClip,
      x:me.x - 1.7*Math.sin(heading), z:me.z + 1.7*Math.cos(heading), y:me.y, heading, visible:true,
      look:B.actor[B.active].look });
  }
  // (v0.99.5) Cal on a two-wheeler, seen from outside: his own rig sat on it ('ride' on a motorbike or a moped,
  // 'ride_cycle' pedalling a push bike, standing on a scooter), leant with it into bends, instead of the bike's blocky
  // rider (vehicles.js _rigShown). The clips are posed with the bike's origin at the rig's (ride_meshy.py): hips over
  // a motorbike seat 0.82 m up and a push bike's saddle 0.95 m, so other seats move him up or down by the difference
  const rv = me.vehicle ? G.traffic.byId.get(me.vehicle) : null, hero = B.actor[B.active];
  if (rv && rv.def?.wheels === 2 && !rv.camInside && !B.firstPerson) {
    const cyc = isCycle(rv.model), stand = rv.model === 'escooter', sp = Math.abs(rv.sp || 0);
    const lift = stand ? 0.2 : cyc ? (rv.model === 'bmx' ? -0.14 : 0) : (RIDDEN[rv.model]?.seat ?? 0.82) - 0.82;
    const back = stand ? -0.12 : 0;
    hero.visible = true; hero.x = rv.x + Math.cos(rv.heading) * back; hero.z = rv.z + Math.sin(rv.heading) * back; hero.y = (rv.y || 0) + lift; hero.heading = rv.heading;
    hero.pose = stand ? 'ridestand' : cyc ? 'ride_cycle' : 'ride'; hero.bank = stand ? 0 : (rv._sus?.bank || 0); hero.act = null;
    // (one turn of the cranks a second at time-scale 1; vehicles.js turns the blocky rider's at 2 + speed rad/s)
    hero.pedal = sp > 0.35 && !rv.brake && !rv.reversing ? Math.min(9, 2 + sp) / (2 * Math.PI) : 0;
    hero.speed = hero.speedNow = hero.gaitSpeed = 0; hero.ridingId = rv.id;
    if(rv.model==='dirtbike')setMxActor(hero,rv,G._mxGround||=(x,z)=>G.motocross?.heightAt(x,z)??G.tiles.ground(x,z));else { if(hero.mxBike)clearMxActor(hero); hero.helmet = !!RIDDEN[rv.model]?.helmet; }
  } else if (hero.ridingId) { const ov = G.traffic.byId.get(hero.ridingId); if (ov) ov._rigShown = false; hero.ridingId = null; hero.bank = 0; hero.helmet = false; if(hero.mxBike)clearMxActor(hero); if (hero.pose === 'ride' || hero.pose === 'ride_cycle' || hero.pose === 'ridestand') hero.pose = 'walk'; }
  G.combat.beginFrame();
  // (v0.91) the people on the nearest mopeds, motorbikes and scooters as rigged figures (riggedPeople.js 'ride'), each
  // sat on their seat; while a rig is drawing one, the bike's own blocky rider isn't (vehicles.js _rigShown)
  const riders = G._riders ||= []; riders.length = 0;
  for (const v of G.traffic.list) {
    if (!RIDDEN[v.model] || v.player || v.id === me.vehicle || v.parked || v.fallenBike || v.hidden || v.burnt || !v.def) { if (v._rigShown && v !== rv) v._rigShown = false; continue; }   // (v1.6.5: never a stranger on the bike you're riding)
    const d2 = (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2; if (d2 < (v.racer && v.model==='dirtbike' ? 70*70 : 35*35)) riders.push([d2, v]); else if (v._rigShown) v._rigShown = false;
  }
  riders.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < riders.length; i++) {
    const v = riders[i][1]; if (i >= (G.racing?.race?.V?.mx ? 5 : 4)) { v._rigShown = false; continue; }
    const R = RIDDEN[v.model], a = v._rider ||= (() => { const look = G.people.constructor.randomLook(Math.random); look.citizen = null; return { id: 'rider-' + v.id, rig: look.female ? 'woman' : 'casual', look, visible: true, speed: 0, speedNow: 0, gaitSpeed: 0, t: 0, phase: 0, helmet: R.helmet }; })();
    const c = Math.cos(v.heading), s = Math.sin(v.heading), k = 0.95 * (a.look.h || 1);
    // (the sit pose's hips are 0.43 m behind the rig's origin and 0.54 m up: so the origin goes that far ahead of the
    // seat and that far below it; standing on a scooter, on its deck)
    const fwd = R.stand ? R.hx : R.hx + 0.428 * k, up = R.stand ? R.deck : R.seat - 0.541 * k;
    a.x = v.x + c * fwd; a.z = v.z + s * fwd; a.y = (v.y || 0) + up; a.heading = v.heading; a.pose = R.stand ? 'ridestand' : 'ride';
    if(v.model==='dirtbike')setMxActor(a,v,G._mxGround||=(x,z)=>G.motocross?.heightAt(x,z)??G.tiles.ground(x,z));
    actors.push(a);
  }
  // (v1.4.3) a street race's crowd (racing.js, raceDress.js): cheering the cars going by
  if (G.racing?.crowd) { const R = G.racing.race; if (R) cheerCrowd(G.racing.crowd, R.racers.map(r => r.v), dt); for (const c of G.racing.crowd) actors.push(c); }
  G.peds.draw(G.people, actors, cam, dt);
  for (let i = 0; i < Math.min(G.racing?.race?.V?.mx ? 5 : 4, riders.length); i++) { const v = riders[i][1]; v._rigShown = G.people.rigs.active.has('rider-' + v.id); }
  if (hero.ridingId && rv) rv._rigShown = G.people.rigs.active.has(hero.id);
  if (inRace && !fullRace) {
    if (!G._raceWildHidden) { G._raceWildHidden = true; G.wildlife.R.begin(); G.wildlife.R.end(); G.wildlife.leads.count = 0; }
  } else { G._raceWildHidden = false; G.wildlife.draw(cam); }
  G.signalRenderer.draw(cam, G._groundAt ||= (x, z) => G.tiles.ground(x, z), G.time);
  G.lampGlow.update();
  G.hud.update(dt);
  G.navArrows.update(dt);
  G.droneHud.update(dt); G.fishingHud.update(dt); G.flightHud.update(dt);
  G.phone.update(dt);
  G.localJobs.update(dt);
  G.drift.update(dt);
  G.combat?.updateAircraftCrashes(dt);
  G.flyovers?.update(dt); G.ufo?.update(dt); G.secrets?.update(dt); G.heli?.update(dt); G.airAmb?.update(dt); G.audio?.heli?.(Math.max(G.heli?.vol || 0, G.airAmb?.vol || 0)); G.airfield.update(dt); G.flight.update(dt); G.shipment?.update(dt); G.threats?.update();
  G.audio.update(dt, G);
  G.updateLighting(); G.placeSun(me.x, me.y, me.z);
  G.U.t.value = G.time;
  G.tiles.signAtlas.flush(G.renderer);
  G.save.tick();
  G.perf.frame(dt);
  G.perf.render.update();   // batching + distance culling within the quality budget
  // dynamic resolution. With FSR the internal render scale moves (the canvas stays at device resolution);
  // otherwise the canvas pixel ratio does. Reacts faster (1.2 s window) when frames drop over budget in dense
  // areas or races, while keeping recovery calm (3.0 s) to avoid oscillation.
  G.loadGov.update(dt);   // (v1.7.4) the heavy-scene governor (loadGov.js)
  if (!G.Q.get('fixedres')) {
    const ms = Math.min(250,G._renderMs);
    if (ms > 0) {
      const fastRes = G.lab?.dynres !== 'classic';
      G._ema = G._ema ? G._ema*(fastRes ? .85 : .92) + ms*(fastRes ? .15 : .08) : ms;
      G._resT = (G._resT || 0) + ms/1000;
    }
    const overBudget = G._ema > (1000 / Math.max(1, tuning.fps)) * 1.15;
    const fastRes = G.lab?.dynres !== 'classic';
    if (G._resT >= (fastRes ? (overBudget ? 0.5 : 1.5) : (overBudget ? 1.2 : 3))) {
      G._resT = 0;
      const fsr = G.post?.fsr;
      const [min,,max] = fsr ? G.budget.scale : G.budget.pixelRatio;
      // (v1.0) the thermal governor's trim: a little less resolution as the phone heats, before Android throttles it
      const trim = G.lab?.thermal !== false ? (G.thermalGov?.trim ?? 1) : 1;
      const hi = Math.max(fsr ? min : 0.35, (fsr ? max : Math.min(devicePixelRatio,max)) * trim);
      const current = fsr ? G.post.scale : G.renderer.getPixelRatio();
      // (v0.91) a drone high up: the view is a still landscape and the street detail is shed, so the resolution holds
      // near full (a blurred view of the whole map was the worst of it)
      // (v1.4.0) a motocross race: the resolution held at least at the quality's starting point (the middle of its
      // range), so the dirt, the riders and the crowd stay sharp; it went down to the bottom of the range there, the
      // biggest part of a race looking worse than riding the same track free
      const mid = fsr ? G.budget.scale[1] : G.budget.pixelRatio[1];
      // (v1.6.3: a race's floor half way between the bottom and the middle: held at the middle, a heavy stretch of town
      // had nowhere to go but a slower frame, and races lagged)
      const floor = G.droneHigh ? hi : G.racing?.race?.full && G.racing.race.state === 'racing' ? Math.min(min + (mid - min) * 0.5,hi) : Math.min(min,hi);   // (v0.94: full resolution up there: any less and it read as grain)
      let next = tuneGraphics(tuning,G._ema,target(),current,floor,hi,fsr ? .06 : .1,fastRes);
      if (next > hi) next = hi;   // (a trim coming in pulls the scale down at once)
      // (v1.7.4) the picture at its lowest and the frames still over: the heavy-scene governor sheds the crowd, the
      // effects and the shadow redraws (loadGov.js) rather than everything else going on getting slower
      G._resFloored = overBudget && next <= floor + 1e-3;
      G._fps = tuning.fps;
      // (v1.0) the display told the frame rate the game is pacing to: a 120 Hz screen running a 60 fps game drops to
      // 60 Hz (even frame pacing, and battery), and back up when the game goes for 90 or 120 (Main.java)
      if (G._hzHint !== tuning.fps) { G._hzHint = tuning.fps; try { globalThis.GCNative?.setFrameRate?.(tuning.fps); } catch { } }
      if (next !== current) {
        if (fsr) G.post.setScale(next);
        else { G.renderer.setPixelRatio(next); G.renderer.setSize(innerWidth,innerHeight); }
      }
    }
  }
  // first time the world is in: let tiles copy landcover blocks straight to the GPU, and compile every
  // material (all car models, both people LODs, trees, grass, post) up front instead of mid-play
  if (!G._warm && !G._needGround && G.tiles.pending.size === 0 && G.frame > 3) { G._warm = true; G.tiles.gpuReady = true; warmup(); }
  // the loading screen: the streets streaming in around you, then the shaders; it lifts when both are done (or, at
  // the very latest, a while after the ground is in, so a slow device is never left behind it)
  if (loading.active) {
    const now = performance.now();
    // (behind the loading screen nothing hitches: tiles arriving are built 24 ms / up to 6 tiles a frame, not the 1-tile play cap)
    G.tiles.drainMs = 24;
    G.tiles.maxCommitsPerFrame = 6;
    // (v0.91) everything the first minute needs, each a share of the bar: the ground, the streets round you, Cal's
    // model and the street people's rigs and the cars (preloaded at the start, below), every shader, and then the frame
    // rate settling (a second and a half of frames within budget) so the first thing you see isn't a stutter
    const P = G.tiles.pending.size; G._pend0 = Math.max(G._pend0 || 0, P);
    const tilesK = G._needGround ? 0 : G._pend0 ? 1 - P / G._pend0 : 1;
    const want = ['cal', 'casual', 'woman', 'officer', 'officer2', 'sophia', 'builder', 'lace'], rigsK = want.filter(r => G.people.rigs.templates.get(r)).length / want.length;
    const hero = G.heroCars?.assets?.get('rangerover'), carK = hero && !hero.uploading ? 1 : 0;
    const assetsK = rigsK * 0.8 + carK * 0.2;
    const ready = !G._needGround && P === 0 && assetsK >= 1 && G._warmDone && (G._fxWarm || 0) >= 10;   // (v1.7.4: the chase's effects built too, below)
    const budgetMs = 1000 / Math.max(24, tuning.fps || 30);
    G._settleT = ready && (G.Q.get('qa') || (G._ema || 99) < budgetMs * 1.35) ? (G._settleT || 0) + Math.min(0.1, G.rawDt || 0.016) : 0;
    // (a slow phone may never quite get within budget: everything in for 6 s is enough)
    if (ready) G._readyAt ||= now; else G._readyAt = 0;
    if (ready && now - G._readyAt > 6000) G._settleT = Math.max(G._settleT, 1.5);
    const settleK = Math.min(1, (G._settleT || 0) / 1.5);
    const frac = 0.08 + 0.22 * (G._needGround ? 0 : 1) + 0.25 * tilesK + 0.2 * assetsK + 0.17 * (G._warmDone ? 1 : 0) + 0.08 * settleK;
    loading.set(frac, G._needGround ? 'Streaming the streets around you…' : P ? 'Streaming the town…' : assetsK < 1 ? 'Loading the people and cars…' : !G._warmDone ? 'Building the shaders…' : 'Getting up to speed…');
    if (!G._needGround) G._groundAt ||= now;
    G._loadFrom ||= now;
    // (and never for ever: 60 s after the ground is in unless the shaders are still coming steadily, 2 minutes at most)
    const building = G._warm && !G._warmDone && now - (G._warmProgressAt || 0) < 15000;
    if ((ready && settleK >= 1) || (G._groundAt && now - G._groundAt > 60000 && !building) || now - G._loadFrom > 120000) loading.done();
  } else if (G.tiles.drainMs !== undefined || G.tiles.maxCommitsPerFrame !== 1) {
    G.tiles.drainMs = undefined;
    G.tiles.maxCommitsPerFrame = 1;
  }
  // the drone's sky first: above the cloud deck it clears the baked sky's clouds, in cloud it thickens the fog
  G.droneSky.update(dt); G.thermal.update(dt);
  G.skyBake?.update(dt);
  G.ibl?.update(dt);
  G.thermalGov.update(G.rawDt || dt);
  // (v1.0) Medium's boost: back to 60 the moment the phone warms; another try only after three cool minutes
  { const tg = G.thermalGov;
    if (tg.cool === false && tuning.fps > 60) { tuning.fps = G._fps = 60; tuning.noProbe = true; tuning.heat = true; tuning.quiet = 0; }
    else if (tg.cool === true && tuning.heat && tg.coolFor > 180) { tuning.heat = false; tuning.noProbe = false; tuning.quiet = 0; } }
  G.grass?.update(G.camera.position);
  G.heroCars?.upload?.(G.renderer);   // (v1.4.8: a loaded car model's textures, one a frame: heroCars.js upload)
  // (v1.7.4) and the effects a chase brings, built behind the loading screen the same way: for ten frames a flame, a puff
  // of smoke, a fragment of debris, a spark, a blown-off wheel, a scorch mark and the police helicopter (searchlight and
  // all) are drawn in front of the camera, so the scene pass and the shadow maps build their shaders now. Each was first
  // built the moment it was first needed: nine at once as the first car went up, a stall on a phone just as the action
  // got going. The loading screen waits for it (ready, below)
  if (loading.active && G._warmDone && (G._fxWarm || 0) < 10) {
    const H = G.heli; if (H && !H.model) H.load();
    // (the helicopter: up to eight seconds for it to load; past that, everything else is built without it)
    if (!H || H.model || performance.now() - (G._fxWarmT0 ||= performance.now()) > 8000) {
      G._fxWarm = (G._fxWarm || 0) + 1;
      const fw = G.camera.getWorldDirection(_fwd), cp = G.camera.position, x = cp.x + fw.x * 6, y = cp.y + fw.y * 6, z = cp.z + fw.z * 6;
      const last = G._fxWarm >= 10;
      if (G.fireFx) { G.fireFx.build(); if (!last) { G.fireFx.flame(0, x, y, z, 0, 0, 0, 1.5, 0.02, 0.02, 1, 0, 0.1); G.fireFx.puff(x, y, z, 0, 0, 0, 1.5, 0.02, 0.02, 0.5, 0, 0.1); } }   // (alive a second and a half: at a slow loading frame rate a shorter one was gone before it was drawn)
      const D = G.breakables?.debris; if (D) { D.burst('drop', 1, x, y, z, 0, 0, 0, 0); D.spark(1, x, y, z, 0, 0, 0, 0); }
      // (and what came first in play once loaded: every car model again, the car pack's included (it may not have been
      // in when the first compile ran), a car lamp's glow, a skid mark and a puff of tyre smoke)
      if (!last) {
        const models = Object.keys(MODELS);
        G.vehicleRenderer.draw(models.map((model, i) => ({ model, x: cp.x + 2 * i, y: cp.y - 30, z: cp.z, heading: 0, paint: 0x808080, spin: 0, dmg: [0.2, 0, 0, 0] })), cp, 1e6);
        const gl = G.carLights?.glow; if (gl) { gl.geometry.instanceCount = Math.max(1, gl.geometry.instanceCount); gl.visible = true; }
        const TF = G.tyreFx; if (TF) { TF.marks.count = Math.max(1, TF.marks.count); TF.smoke.count = Math.max(1, TF.smoke.count); TF.smoke.visible = true; }
        // ((v1.7.5) and the sparks off metal scraping metal: the one spark above can be out before it's drawn at a
        // loading frame rate, and then its shader was built at the first scrape: a race's start, as the pack bunched up)
        if (D?.sparks) { D.sparks.count = Math.max(1, D.sparks.count); D.sparks.visible = true; }
      }
      const grp = G._fxWarmGrp ||= (() => { const g = new THREE.Group(); for (const m of G.vfire?.warmMeshes?.() || []) g.add(m); G.scene.add(g); return g; })();
      grp.position.set(x, y, z); grp.visible = !last; if (last) G.scene.remove(grp);
      if (H?.model && H.mode === 'off') {
        const m = H.model; m.visible = !last; m.scale.setScalar(last ? 1 : 0.05); m.position.set(x + fw.x * 12, y + fw.y * 12, z + fw.z * 12); m.updateMatrixWorld(true);
        if (H.beam) { H.beam.visible = H.pool.visible = !last; H.beam.position.copy(m.position); H.pool.position.copy(m.position); H.beam.scale.setScalar(0.05); H.pool.scale.setScalar(0.05); }
      }
    }
  }
  G.cockpit?.renderMirror();   // (the rear view in your car's mirrors, drawn first)
  if (G.post) G.post.render(); else G.renderer.render(G.scene, G.camera);
  G.frame++;
}
async function warmup() {
  // As up to v0.59: every car model and both people LODs drawn once out of sight, then the scene's shaders built in the
  // background while the game goes on drawing. (v0.60's preload, every hidden effect shown and built before play, made
  // the GPU build a few hundred pipelines in one go: on WebGPU that could get the GPU process killed, and its loading
  // screen held every frame till it was done. Taken out in v0.61.1.)
  const c = G.camera.position, models = Object.keys(MODELS);
  G.vehicleRenderer.draw(models.map((model, i) => ({ model, x: c.x + 2 * i, y: c.y - 30, z: c.z, heading: 0, paint: 0x808080, spin: 0 })), c, 1e6);
  const P = G.people.constructor;
  G.people.draw([0, 1].map(k => ({ x: c.x + k * 80, y: c.y - 30, z: c.z, heading: 0, visible: true, look: P.randomLook(), pose: 'umbrella', speed: 1, phase: 0, t: 0 })), c, 1e6);
  try { await G.renderer.compileAsync(G.scene, G.camera); } catch (e) { console.warn('precompile', e); }
  G._warmDone = true;
}
if (G.Q.has('graphicsMenu')) {
  const url = new URL(location.href); url.searchParams.delete('graphicsMenu'); history.replaceState(null,'',url);
  G.hud.menu.close(); G.hud.toggleDev(true); G.hud.devMenu.show('graphics');
}
G.renderer.setAnimationLoop(frame);

// headless checks: ?fp=cal closes the menu and sits Cal in his car's driver's seat (?fp=<vehicle id> another)
if (G.Q.get('fp') || G.Q.get('qa')) {
  globalThis.GC = G;
  G.sitIn = (id) => {
    const v = G.traffic.byId.get(id); if (!v) return false;
    const B = G.brothers, me = B.me;
    const other = B.vehicleOf(me);
    if (other && other !== v) { other.player = false; other.parked = true; other.camInside = false; other.seat = null; }
    me.x = v.x; me.z = v.z; me.y = v.y; me.vehicle = v.id;
    v.parked = false; v.player = true; v.free = true; v.hidden = false; v.occupied = null; v.sp = 0;
    B.cam.car = 3; B.cam.lastUser = -10; B.cam.yaw = v.heading + Math.PI;
    return true;
  };
  // (a car of another model in its place, to look at each cabin)
  G.swapModel = (id, m) => { const v = G.traffic.byId.get(id); if (!v || !MODELS[m]) return false; v.model = m; v.def = MODELS[m]; v.len = v.def.L; v.ph = null; v._sus = null; return true; };
}
// ?bench=race: straight into the race benchmark once the world is in (raceBench.js)
if (G.Q.get('bench') === 'race') {
  const go = () => { if (!G.hud.menu.el.hidden) G.hud.menu.close(); if (!G._needGround && G.racing.ready && G.frame > 30) G.raceBench.run(); else setTimeout(go, 500); };
  setTimeout(go, 1000);
}
if (G.Q.get('fp')) {
  const fp = G.Q.get('fp'), id = fp === 'cal' || fp === '1' ? 'cal-car' : fp;
  const tick = () => {
    if (!G.hud.menu.el.hidden) G.hud.menu.close();
    if (!G._needGround && G.sitIn(id)) return;
    setTimeout(tick, 250);
  };
  setTimeout(tick, 300);
}
