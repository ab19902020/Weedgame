// Procedural, instanced vehicles. Simulation owns vehicle state; this module only draws.
import { markDynamic } from './sunShadow.js';
import { measureLamps, calibratedLamps } from './lampMeasure.js';
import { LAMP_TABLE } from './lampTable.js';
import * as THREE from 'three/webgpu';
import { attribute, vec2, vec3, float, mix, step, sin, fract, floor, positionGeometry, abs, length, smoothstep, positionWorld, normalWorld, cameraPosition, normalize, pow, max, min, texture, uv, dot, uniform, normalMap } from 'three/tsl';
import { motorcycleMesh } from './motorcycles.js';
import { BIKE_SKINS, skinFor } from './glbBikes.js';
import { U, cloudShadow } from './env.js';
import { burntShell } from './burntShell.js';
import { mergeGeos } from './tiles.js';
import { lightPool } from './materials.js';
import { buildCar, vehicleMaterial, wheelGeometry, wheelMaterial, CAR_SPECS, plateAnchors, F1_DESIGN } from './carModel.js';
import { measureKit, buildKit } from './bodyKits.js';
import { customBodyNodes, resetCustomSlots, registerCustomSlot, neonGeometry, neonMaterial, NEON_COLOURS, RIM_STYLES, STANCE_MODES, makePlateTexture } from './carCustom.js';

const FAR_LOD = 70;   // metres: beyond this cars use the light body
export const MODELS = {
  evsaloon:{ L:4.77,W:1.87,H:1.49,wb:2.88,wr:.34,prof:'saloon',max:60,mass:1850 },
  evsuv:{ L:4.56,W:1.91,H:1.77,wb:2.75,wr:.36,prof:'suv',max:50,mass:2090 },
  // (v0.90) a BMX: the supplied model (Drive Assets, bmxModel.js), a 20-inch street bike, low and quick off the mark
  bmx:{ L:1.62,W:.66,H:.95,wb:1.11,wr:.255,prof:'cycle',max:30,mass:80,wheels:2,tyre:.055 },
  bicycle:{ L:1.79,W:.59,H:1.06,wb:1.08,wr:.35,prof:'cycle',max:45,mass:90,wheels:2,tyre:.035 },
  ebike:{ L:1.85,W:.63,H:1.10,wb:1.14,wr:.355,prof:'cycle',max:36,mass:108,wheels:2,tyre:.053 },
  hatch: { L: 4.05, W: 1.74, H: 1.47, wb: 2.5, wr: 0.31, prof: 'hatch', max: 220, mass: 1150 },
  saloon: { L: 4.65, W: 1.8, H: 1.45, wb: 2.75, wr: 0.32, prof: 'saloon', max: 160, mass: 1400 },
  estate: { L: 4.75, W: 1.8, H: 1.5, wb: 2.8, wr: 0.32, prof: 'estate', max: 120, mass: 1500 },
  suv: { L: 4.45, W: 1.85, H: 1.66, wb: 2.65, wr: 0.36, prof: 'suv', max: 100, mass: 1700 },
  van: { L: 5.3, W: 2.02, H: 2.35, wb: 3.3, wr: 0.34, prof: 'van', max: 60, mass: 2200 },
  // (v1.5.3) the emergency services in the owner's Meshy models (www/vehicles/services.*, tools/vehicles/bake-services.sh),
  // each in its own livery with its blue roof lights as beacons: a box ambulance, a police SUV and a police van. Until
  // the set has loaded, the hand-built ones stand in (`stand`)
  ambulance: { L: 6.3, W: 2.68, H: 2.78, wb: 3.93, wr: 0.37, wx: 0.34, track: 1.95, prof: 'van', max: 10, mass: 3800, pack: 'ambulance', like: 'van', set: 'services', keepTex: true, noTraffic: true, stand: 'ambulance_std' },
  ambulance_std: { L:5.3,W:2.02,H:2.55,wb:3.3,wr:.35,prof:"van",max:10,mass:3600,livery:3,noTraffic:true },   // (v1.4.5: room for every crew out at once, and parked ones)
  // (v0.99.3) the fire engine: the project owner's supplied model, painted as a Green County Fire & Rescue pump
  // (www/vehicles/fireengine.*, tools/vehicles/bake-fireengine.py): keeps its own livery; its roof lamps are blue beacons
  // (v1.4.5: the brigade sends up to five; at three, the fourth and fifth came with only their blue lights drawn)
  fire: { L: 7.6, W: 2.35, H: 2.86, wb: 3.96, wr: 0.57, wx: 0.19, track: 1.99, prof: 'van', max: 9, mass: 8000, pack: 'fire', like: 'van', set: 'fireengine', keepTex: true, noTraffic: true },
  police: { L: 4.95, W: 2.05, H: 1.74, wb: 2.9, wr: 0.39, wx: 0.09, track: 1.6, prof: 'suv', max: 16, mass: 2100, pack: 'police', like: 'suv', set: 'services', keepTex: true, noTraffic: true, stand: 'police_std' },
  policevan: { L: 5.94, W: 2.48, H: 2.66, wb: 3.64, wr: 0.38, wx: 0.09, track: 1.82, prof: 'van', max: 6, mass: 2900, pack: 'policevan', like: 'van', set: 'services', keepTex: true, noTraffic: true, stand: 'police_std' },
  police_std: { L: 4.75, W: 1.8, H: 1.5, wb: 2.8, wr: 0.32, prof: 'estate', max: 16, mass: 1550, livery: 1, noTraffic: true },
  hothatch: { L: 4.28, W: 1.79, H: 1.45, wb: 2.63, wr: 0.33, prof: 'hatch', max: 40, mass: 1350 },
  coupe: { L: 4.64, W: 1.83, H: 1.38, wb: 2.81, wr: 0.34, prof: 'saloon', max: 30, mass: 1550 },
  sports: { L: 4.52, W: 1.95, H: 1.2, wb: 2.62, wr: 0.35, prof: 'saloon', max: 12, mass: 1450 },
  // Cal's own car: a hand-made model drawn by heroCars.js (wheelbase centre 0.12 m ahead of the body centre)
  rangerover: { L: 4.95, W: 2.02, H: 1.9, wb: 2.91, wr: 0.42, prof: 'glb', max: 6, mass: 2450, glb: 'rangerover', wx: 0.12 },
  // (v0.93) a farmer's backhoe loader (www/props/backhoe.glb, drawn by propVehicles.js): slow, heavy, the digging arm
  // at the back for dragging cash machines out of walls (streetAtms.js); only found parked in farm fields (farms.js)
  backhoe: { L: 5.9, W: 2.35, H: 3.2, wb: 2.2, wr: 0.62, prof: 'prop', prop: 'backhoe', max: 6, mass: 7600, work: true, driver: { fwd: -0.35, side: 0, eye: 2.45 } },
  // (v0.98, rebuilt v1.1) a rental kart (built piece by piece by kartModel.js, drawn through propVehicles.js): only at the karting
  // centres (karting.js), never in the traffic
  kart: { L: 1.88, W: 1.28, H: 1.15, wb: 1.134, wr: 0.215, prof: 'prop', prop: 'kart', open: true, max: 16, mass: 235, noTraffic: true, driver: { fwd: -0.26, side: 0, eye: 0.84 } },
  // (v1.7.16) a Formula One car (the owner's Meshy model, baked by tools/vehicles/bake-f1.sh): an open cockpit under a
  // halo, no lamps, no cabin built round you (you look out of its own cockpit); only at Silverstone Circuit's Grand Prix
  // (circuit.js) and the Dev menu
  f1: { L: 5.2, W: 2.03, H: 1.13, wb: 3.355, wr: 0.341, wx: -0.184, track: 1.828, prof: 'saloon', max: 10, mass: 800, pack: 'f1', like: 'sports', f1Wheels: true, tyre: 0.3, tyreR: 0.4, set: 'f1car', hueMask: true, hueDeep: true, noTraffic: true, open: true, driver: { fwd: 0.36, side: 0, eye: 0.97 }, helmet: [0.3, 0.72] },
  // (v1.7.18) the owner's second F1 car (white and carbon black): its white panels take each car's paint
  f1b: { L: 5.3, W: 1.86, H: 1.16, wb: 3.467, wr: 0.335, wx: -0.253, track: 1.755, prof: 'saloon', max: 10, mass: 800, pack: 'f1b', like: 'sports', f1Wheels: true, tyre: 0.3, tyreR: 0.4, set: 'f1car2', noTraffic: true, open: true, driver: { fwd: 0.06, side: 0, eye: 0.97 }, helmet: [0.0, 0.7] },
  bus: { L: 10.6, W: 2.55, H: 4.3, wb: 5.6, wr: 0.5, prof: 'decker', max: 30, mass: 12000 },
  busS: { L: 11.2, W: 2.5, H: 3.05, wb: 5.9, wr: 0.5, prof: 'single', max: 20, mass: 10000 },
  // town two-wheelers: drawn as a frame plus a rider, two wheels on the centreline
  dirtbike: { L:2.15,W:.82,H:1.22,wb:1.47,wr:.335,prof:'enduro',max:28,mass:200,wheels:2,tyre:.105 },
  motorcycle: { L:2.18,W:.84,H:1.1,wb:1.53,wr:.315,prof:'roadbike',max:40,mass:295,wheels:2,tyre:.145 },
  moped: { L: 1.85, W: 0.72, H: 1.15, wb: 1.25, wr: 0.28, prof: 'moped', max: 70, mass: 180, wheels: 2, tyre: 0.07 },
  escooter: { L: 1.15, W: 0.55, H: 1.2, wb: 0.85, wr: 0.15, prof: 'scooter', max: 50, mass: 30, wheels: 2, tyre: 0.045 },
  // the supplied car pack ("Generic passenger car pack" by Comrade1280, CC-BY-4.0; tools/vehicles/bake-car-pack.py):
  // textured bodies drawn by their own material, our wheels at the measured axles and track. `like`: the fleet car
  // each one drives, sounds and fills up like (carPhysics.js HANDLING, audio.js engines, fuel.js tanks)
  compact: { L: 3.26, W: 1.61, H: 1.32, wb: 2.08, wr: 0.24, wx: -0.07, track: 1.13, prof: 'hatch', max: 70, mass: 1050, pack: 'compact', like: 'hatch' },
  coupe2: { L: 4.24, W: 1.88, H: 1.28, wb: 2.41, wr: 0.3, wx: -0.02, track: 1.33, prof: 'saloon', max: 40, mass: 1400, pack: 'coupe2', like: 'hothatch' },
  hatch2: { L: 3.96, W: 1.74, H: 1.35, wb: 2.4, wr: 0.3, wx: -0.04, track: 1.38, prof: 'hatch', max: 90, mass: 1150, pack: 'hatch2', like: 'hatch' },
  minivan: { L: 4.61, W: 1.87, H: 1.76, wb: 2.84, wr: 0.32, wx: 0.07, track: 1.41, prof: 'van', max: 60, mass: 1800, pack: 'minivan', like: 'estate' },
  offroad: { L: 3.94, W: 1.96, H: 1.57, wb: 2.32, wr: 0.36, wx: 0.06, track: 1.47, prof: 'suv', max: 30, mass: 1900, pack: 'offroad', like: 'suv' },
  pickup: { L: 5.18, W: 2.07, H: 1.7, wb: 3.19, wr: 0.38, wx: 0.12, track: 1.46, prof: 'suv', max: 30, mass: 2100, pack: 'pickup', like: 'suv' },
  sedan: { L: 4.36, W: 1.94, H: 1.34, wb: 2.62, wr: 0.3, wx: 0.01, track: 1.4, prof: 'saloon', max: 80, mass: 1450, pack: 'sedan', like: 'saloon' },
  sport2: { L: 3.91, W: 1.77, H: 1.04, wb: 2.45, wr: 0.31, wx: -0.12, track: 1.37, prof: 'saloon', max: 16, mass: 1300, pack: 'sport2', like: 'sports' },
  suv2: { L: 4.61, W: 2.07, H: 1.73, wb: 2.73, wr: 0.38, wx: 0.07, track: 1.46, prof: 'suv', max: 70, mass: 1900, pack: 'suv2', like: 'suv' },
  wagon: { L: 4.38, W: 1.95, H: 1.38, wb: 2.63, wr: 0.3, wx: 0.02, track: 1.4, prof: 'estate', max: 70, mass: 1500, pack: 'wagon', like: 'estate' },
  // the supplied real cars (ActsOfDoge, Sketchfab Standard licence; tools/vehicles/bake-real-cars.py, simplified with
  // gltfpack to about 11,000 triangles): drawn in full near you, as the matching fleet body beyond 45 m (`far`)
  bmwx3: { L: 4.64, W: 2.11, H: 1.7, wb: 2.82, wr: 0.36, wx: 0.06, track: 1.6, prof: 'suv', max: 40, mass: 1850, pack: 'bmwx3', like: 'suv', set: 'realcars', far: 'suv' },
  bmwm3: { L: 4.62, W: 2.0, H: 1.46, wb: 2.78, wr: 0.34, wx: 0.12, track: 1.5, prof: 'saloon', max: 24, mass: 1600, pack: 'bmwm3', like: 'coupe', set: 'realcars', far: 'saloon' },
  volvos60: { L: 4.77, W: 2.05, H: 1.47, wb: 2.88, wr: 0.34, wx: 0.07, track: 1.56, prof: 'saloon', max: 36, mass: 1700, pack: 'volvos60', like: 'saloon', set: 'realcars', far: 'saloon' },
  mercedeseqc: { L: 4.76, W: 2.15, H: 1.65, wb: 2.88, wr: 0.4, wx: 0.03, track: 1.55, prof: 'suv', max: 30, mass: 2400, pack: 'mercedeseqc', like: 'evsuv', set: 'realcars', far: 'suv' },
  // the supplied sports cars (tools/vehicles/sportcars_blender.py, then bake-sport-cars.py): a classic Porsche 911, an
  // Audi TT RS, a Maserati GranTurismo, the Jaguar XKR GT2 racer and a Mercedes-AMG G63. Rare in the traffic, on the
  // grid at every race (racing.js), and handled each its own way (carPhysics.js HANDLING)
  porsche911: { L: 4.52, W: 1.98, H: 1.39, wb: 2.4, wr: 0.34, wx: 0.07, track: 1.59, prof: 'saloon', max: 12, mass: 1450, pack: 'porsche911', like: 'sports', set: 'sportcars', far: 'saloon' },
  audittrs: { L: 4.19, W: 1.98, H: 1.36, wb: 2.5, wr: 0.34, wx: -0.02, track: 1.57, prof: 'saloon', max: 12, mass: 1450, pack: 'audittrs', like: 'hothatch', set: 'sportcars', far: 'saloon' },
  // (retired in v0.65: a rough, half-modelled source; kept so a saved one still loads, but no longer in traffic, on a
  // race grid or in the garage. The F40 takes its place)
  maseratigt: { L: 4.88, W: 2.15, H: 1.46, wb: 2.92, wr: 0.36, wx: 0.06, track: 1.58, prof: 'saloon', max: 8, mass: 1880, pack: 'maseratigt', like: 'sports', set: 'sportcars', far: 'saloon', retired: true },
  jaguargt2: { L: 4.79, W: 1.96, H: 1.42, wb: 2.67, wr: 0.35, wx: 0.04, track: 1.61, prof: 'saloon', max: 8, mass: 1250, pack: 'jaguargt2', like: 'sports', set: 'sportcars', far: 'saloon' },
  // v0.65 (www/vehicles/supercars.*, tools/vehicles/bake-new-cars.sh): a Ferrari F40, a Lamborghini-style wedge and a
  // Jeep Renegade, the Jeep in its own texture
  f40: { L: 4.36, W: 2.07, H: 1.17, wb: 2.47, wr: 0.33, wx: -0.06, track: 1.72, prof: 'saloon', max: 8, mass: 1250, pack: 'f40', like: 'sports', set: 'supercars', far: 'saloon' },
  lambo: { L: 4.14, W: 1.96, H: 1.15, wb: 2.57, wr: 0.32, wx: -0.07, track: 1.75, prof: 'saloon', max: 8, mass: 1490, pack: 'lambo', like: 'sports', set: 'supercars', far: 'saloon' },
  renegade: { L: 4.24, W: 1.94, H: 1.93, wb: 2.66, wr: 0.37, wx: -0.02, track: 1.53, prof: 'suv', max: 56, mass: 1400, pack: 'renegade', like: 'suv', set: 'supercars', far: 'suv' },
  // (v1.7.7: its texture coordinates put right, bake-sport-cars.py; it keeps its own obsidian finish and painted
  // windows, keepTex: it has no glass tags, so a repaint by brightness took its windows for paint)
  gclass: { L: 4.87, W: 2.14, H: 2.03, wb: 2.89, wr: 0.43, wx: 0.16, track: 1.64, prof: 'suv', max: 14, mass: 2560, pack: 'gclass', like: 'rangerover', set: 'sportcars', far: 'suv', keepTex: true },
  // v0.95 (www/vehicles/trucks.*, tools/vehicles/bake-trucks.sh): the Bentley Mulsanne, and the Fuso Canter's cab and
  // chassis as Sentinel's armoured cash truck (cashVans.js; its steel strongbox body is built on in cashVanModel.js, so
  // never in the traffic mix or the races). H is the box's roof, not the cab's
  bentley: { L: 5.58, W: 2.0, H: 1.56, wb: 3.47, wr: 0.37, wx: 0.2, track: 1.59, prof: 'saloon', max: 10, mass: 2700, pack: 'bentley', like: 'saloon', set: 'trucks', far: 'saloon' },
  // v0.98 (www/vehicles/extras.*, tools/vehicles/bake-extras.sh): the Audi R8 (a low-poly body that keeps its own
  // texture, repainted where its paint is) and the VW T1 camper van (two-tone: cream above the waist, its paint below;
  // its track set by hand: its wheels come as axle pairs, which the bake can't measure across)
  audir8: { L: 4.43, W: 1.94, H: 1.26, wb: 2.61, wr: 0.34, wx: -0.11, track: 1.61, prof: 'saloon', max: 8, mass: 1620, pack: 'audir8', like: 'sports', set: 'extras', hueMask: true, far: 'saloon' },
  vwt1: { L: 4.28, W: 1.75, H: 1.83, wb: 2.35, wr: 0.31, wx: -0.05, track: 1.38, prof: 'van', max: 14, mass: 1150, pack: 'vwt1', like: 'van', set: 'extras', far: 'van' },
  // v1.3.3 (www/vehicles/meshycars.*, tools/vehicles/bake-meshy-cars.sh): three cars made with Meshy's text-to-3D; v1.3.4
  // made again from scratch at 300,000 triangles with PBR maps and baked at 52,000-60,000 (6,000 beyond the far-LOD
  // distance), each with its own colour, normal and metallic-roughness maps and its paint sorted triangle by triangle
  // (part 3): a W16 hypercar (blue, its carbon stays black), a long-wheelbase luxury saloon (black, chrome trim) and a
  // luxury grand tourer (silver). No stand-in model far away (def.far): each has its own light body for that
  hyperw16: { L: 4.47, W: 2.09, H: 1.21, wb: 2.55, wr: 0.36, wx: -0.09, track: 1.72, prof: 'saloon', max: 6, mass: 1990, pack: 'hyperw16', like: 'sports', set: 'meshycars', hueMask: true },
  lux_saloon: { L: 5.27, W: 2.18, H: 1.64, wb: 3.37, wr: 0.43, wx: 0.16, track: 1.77, prof: 'saloon', max: 10, mass: 2600, pack: 'lux_saloon', like: 'saloon', set: 'meshycars' },
  lux_tourer: { L: 4.81, W: 2.12, H: 1.4, wb: 2.76, wr: 0.4, wx: 0.13, track: 1.73, prof: 'saloon', max: 8, mass: 2250, pack: 'lux_tourer', like: 'sports', set: 'meshycars' },
  // (v1.7.7: their maps re-baked from the full-detail models onto the game bodies, tools/vehicles/meshy_rebake_hi.py;
  // the two in coloured paint repaint by the texel's hue (hueMask), which follows the paint's own edge, not the triangles')
  // (v1.3.6) the owner's orange supercar (a Meshy model they supplied): mid-engined, twin-turbo, rear drive
  orange_super: { L: 4.55, W: 2.2, H: 1.31, wb: 2.71, wr: 0.38, wx: -0.08, track: 1.82, prof: 'saloon', max: 6, mass: 1500, pack: 'orange_super', like: 'sports', set: 'meshycars', hueMask: true },
  cashtruck: { L: 6.52, W: 2.34, H: 3.05, wb: 3.99, wr: 0.44, wx: -0.2, track: 1.68, prof: 'van', max: 2, mass: 9500, pack: 'cashtruck', like: 'van', set: 'trucks', armoured: true, work: true, noTraffic: true },
};
// the car pack joins the traffic mix once it has loaded (VehicleRenderer.loadPack)
export const PACK = { ready: false, names: Object.keys(MODELS).filter(k => MODELS[k].pack && !MODELS[k].noTraffic), weights: { compact: 1, coupe2: 0.5, hatch2: 1.4, minivan: 0.8, offroad: 0.4, pickup: 0.35, sedan: 1.2, sport2: 0.15, suv2: 1, wagon: 1, bmwx3: 0.6, bmwm3: 0.35, volvos60: 0.5, mercedeseqc: 0.4, porsche911: 0.08, audittrs: 0.1, jaguargt2: 0.03, gclass: 0.12, f40: 0.03, lambo: 0.03, renegade: 0.8, bentley: 0.07, audir8: 0.05, vwt1: 0.12, hyperw16: 0.02, lux_saloon: 0.08, lux_tourer: 0.07, orange_super: 0.03, cashtruck: 0 }, loaded: new Set() };
PACK.total = PACK.names.reduce((a, k) => a + PACK.weights[k], 0);   // (randomModel picks only among loaded models: see below)

// a car-pack body: its own texture, repainted per car where the texture shows the original paint (ref, linear; null
// keeps the texture's colours), dark glass, and lamps that light with the car's lights and brakes (front +x)
// (full: the real/sports/super cars, whose 'paint' part (3) takes the car's paint in full, keeping its light and shade)
// (maps, v1.3.4: a car with its own normal map and metallic-roughness map (green roughness, blue metalness, as glTF):
// the normal map is read without tangents (three.js builds the frame from screen-space derivatives: no 9th vertex
// buffer), and the trim takes the map's roughness and metalness, the paint keeping the game's own finishes)
function packMaterial(tex, ref, full = false, def = null, hasPart3 = true, lamps = null, maps = null) {
  // v0.69/v0.75: MeshPhysicalNodeMaterial so every pack car supports Solid, Metallic, Pearlescent, Matte, Satin & Chrome
  const m = new THREE.MeshPhysicalNodeMaterial({
    roughness: full ? 0.34 : 0.44,
    metalness: full ? 0.2 : 0.1,
    clearcoat: full ? 0.72 : 0.25,
    clearcoatRoughness: full ? 0.09 : 0.22,
  });
  const part = attribute('part', 'float'), t = texture(tex, uv()).rgb, ip = attribute('iPaint', 'vec3'), st = attribute('iState', 'vec4');
  // (part 4, v0.99.3: an emergency vehicle's beacons, flashing blue with its siren)
  const glassPart = step(0.5, part).mul(step(part, 1.5)), lamp = step(1.5, part).mul(step(part, 2.5)), paintPart = step(2.5, part).mul(step(part, 3.5)), beacon = step(3.5, part);
  // (glassMap, v1.3.6: a Meshy car's windows, found texel by texel by the bake (tools/vehicles/meshycars_blender.py
  // glass_of), are the red of its metal-rough map: each window's edge is the texture's, not its triangles')
  const mr = maps?.mr ? texture(maps.mr, uv()) : null;
  const keyG = maps?.glassMap && mr ? smoothstep(0.35, 0.65, mr.r) : float(0);
  const glass = glassPart.add(keyG.mul(float(1).sub(glassPart).sub(lamp).sub(beacon).max(0))).min(1);
  const body = float(1).sub(glass).sub(lamp).sub(paintPart).sub(beacon).max(0);
  const custSlot = floor(st.z.add(0.5).mul(0.5));
  const beltY = (def?.H || 1.45) * 0.62, roofY = def?.H || 1.45, halfW = (def?.W || 1.85) * 0.5;
  const cu = customBodyNodes(custSlot, positionGeometry, normalWorld, float(beltY), float(roofY), float(halfW), float((def?.L || 4.4) / 2), float(0.3));
  const targetPaint = cu.mixPaint(ip);
  const finalPaint = mix(targetPaint, cu.pearlCol, cu.pearlFactor);
  const lum = c => c.x.mul(0.2126).add(c.y.mul(0.7152)).add(c.z.mul(0.0722));
  let paint = t;
  let paintMask = paintPart;
  // (hueMask: a low-poly textured car whose big triangles straddle paint and trim (the R8): paint by the texel's hue)
  // (keepTex: a vehicle in its own livery, the fire engine: never repainted)
  if (def?.keepTex) { paint = t; paintMask = float(0); }
  else if (ref && full && hasPart3 && !def?.hueMask) {
    const P = vec3(ref[0], ref[1], ref[2]);
    paint = mix(t, finalPaint.mul(lum(t).div(lum(P).max(0.004)).clamp(0.35, 1.6)), paintPart);
    paintMask = paintPart;
  } else if (ref && (!full || def?.hueMask)) {
    // texels near the original paint colour (compared in display space) take the car's paint, keeping their light and
    // shade as a brightness ratio (a per-channel ratio blew dark reds up into white)
    // (by hue: the textures' tops are lighter than their sides, so a match on the colour itself missed bonnets and roofs)
    const P = vec3(ref[0], ref[1], ref[2]), g = vec3(1 / 2.2);
    const tS = t.max(0).pow(g), pS = P.pow(g), mean = c => c.x.add(c.y).add(c.z).div(3);
    const cT = tS.sub(mean(tS)), cP = pS.sub(mean(pS));
    const satT = length(cT), satP = length(cP), same = cT.dot(cP).div(satT.mul(satP).max(1e-5));   // (grey texels: no hue, no NaN)
    // (hueDeep, v1.7.17: the F1 car, whose dark bodywork is the same hue as its bright livery stripes: the dark panels
    // take the paint too, as a deeper shade, the brightness ratio eased by a square root so they keep their shading)
    const deep = !!def?.hueDeep, sat = deep ? smoothstep(0.06, 0.16, satT.div(satP.max(0.01))) : smoothstep(0.2, 0.45, satT.div(satP.max(0.01)));
    const w = smoothstep(deep ? 0.75 : 0.82, deep ? 0.9 : 0.94, same).mul(sat).mul(def?.hueMask ? body.add(paintPart) : body);
    const ratio = lum(t).div(lum(P).max(0.004));
    paint = mix(t, finalPaint.mul(deep ? ratio.sqrt().clamp(0.18, 1.5) : ratio.clamp(0.35, 1.8)), w);
    paintMask = w;
  } else {
    // Models without part=3 paint tags (gclass, renegade) or neutral-texture pack cars (offroad, suv2, wagon):
    // mask bright body panels above dark trim/tyres so they repaint cleanly in the garage (and in traffic for gclass/renegade)
    const brightBody = body.mul(smoothstep(0.11, 0.24, lum(t)));
    const w = full ? brightBody : brightBody.mul(cu.isCust);
    const refLum = ref ? Math.max(0.12, ref[0] * 0.2126 + ref[1] * 0.7152 + ref[2] * 0.0722) : 0.48;
    paint = mix(t, finalPaint.mul(lum(t).div(float(refLum)).clamp(0.38, 1.65)), w);
    paintMask = w;
  }
  // burnt out (iState flag 32: fireFx.js): soot black, blistered rust on the panels, the glass gone, the lamps dead;
  // on fire (64): the flames inside light the windows from within
  const fl = floor(st.x.add(0.5)), burnt = step(0.5, fract(floor(fl.div(32)).mul(0.5))), burning = step(0.5, fract(floor(fl.div(64)).mul(0.5)));
  const pw = positionGeometry, rust = fract(sin(dot(floor(pw.mul(14)), vec3(12.9898, 78.233, 37.719))).mul(43758.5453));
  const charCol = mix(vec3(0.022, 0.02, 0.019).add(rust.mul(0)), burntShell(pw, normalWorld.y, paint, float(1), pw.y.div(1.45).clamp(0, 1)), float(1).sub(glass).mul(float(1).sub(lamp)));   // (v1.2.3 burntShell.js)
  // refined dark tinted automotive glass (rich blue-slate tint, balanced with reflections + custom tint)
  const glassTint = mix(vec3(0.014, 0.019, 0.025), vec3(0.002, 0.003, 0.004), cu.tint);
  const col = mix(mix(mix(paint, glassTint, glass), t, lamp), mix(charCol, vec3(0.006), glass), burnt);
  m.colorNode = col.mul(cloudShadow(positionWorld));
  const wetGloss = U.wet.mul(paintMask.add(body.mul(0.5))).mul(0.08);
  const custPaint = paintMask.mul(cu.isCust);
  if (maps?.n) m.normalNode = normalMap(texture(maps.n, uv()), vec2(maps.nScale ?? 1));
  const baseRough = mix(mr ? mr.g.max(0.06) : float(full ? 0.48 : 0.46), float(0.34), paintMask);
  m.roughnessNode = mix(mix(mix(mix(baseRough, cu.rough, custPaint).sub(wetGloss).max(0.08), float(0.10), glass), float(0.18), lamp), float(0.93), burnt);
  const baseMetal = mix(mr ? mr.b : float(full ? 0.12 : 0.10), float(0.24), paintMask);
  m.metalnessNode = mix(mix(baseMetal, cu.metal, custPaint), float(0.0), glass.add(lamp).min(1)).mul(float(1).sub(burnt.mul(0.85)));
  const baseCoat = full ? paintMask.mul(0.45).add(glass.mul(0.65)).add(lamp.mul(0.45)).add(body.mul(0.14)).min(1) : paintMask.mul(0.22).add(glass.mul(0.55)).min(1);
  m.clearcoatNode = mix(baseCoat, cu.coat, custPaint).mul(float(1).sub(burnt));
  m.clearcoatRoughnessNode = mix(mix(float(0.18), cu.coatRough, custPaint), float(0.09), glass.add(lamp).min(1));
  // from the driver's seat (iState flag 128): whatever the model has inside its cabin goes, so the cockpit built for it
  // (carInterior.js, which sets the cabin's box here: cabA back x, floor, roof, half width; cabB the windscreen's foot
  // and top x, the scuttle's and the top's height) is all you see; the shell, the glass and the bonnet stay
  const cabA = m.userData.cabA = uniform(new THREE.Vector4(0, 0, -1, 0)), cabB = m.userData.cabB = uniform(new THREE.Vector4(0, 0, 0, 1));
  const seated = step(0.5, fract(floor(fl.div(128)).mul(0.5))), pg = positionGeometry;
  const rake = cabB.x.sub(cabB.y).div(cabB.w.sub(cabB.z).max(0.05)), xFront = cabB.x.sub(0.04).sub(pg.y.sub(cabB.z).max(0).mul(rake));
  const inCab = step(cabA.x, pg.x).mul(step(pg.x, xFront)).mul(step(cabA.y, pg.y)).mul(step(pg.y, cabA.z)).mul(step(abs(pg.z), cabA.w));
  // (v1.4.4) and its glass round the cabin, the windscreen and the side windows: from inside, only an inner layer facing
  // in is ever drawn (some models have one), opaque dark tint that blacked out half the windscreen (the Lamborghini's,
  // the F40's, the W16's); the outer glass faces away from you anyway
  const glassCab = step(0.5, glass).mul(step(cabA.x.sub(0.35), pg.x)).mul(step(pg.x, cabB.x.add(0.2))).mul(step(cabB.z.sub(0.15), pg.y)).mul(step(abs(pg.z), cabA.w.add(0.25)));
  const portFlag=mix(float(512),float(256),step(0,pg.z));
  const rolled=step(.5,fract(floor(fl.div(portFlag)).mul(.5)));
  const frontSide=step(.48,abs(pg.z)).mul(step(-.36,pg.x)).mul(step(pg.x,1.05)).mul(step(.65,pg.y));
  m.maskNode = seated.mul(inCab.add(glassCab).min(1)).add(rolled.mul(frontSide).mul(glass)).lessThan(0.5);
  // the lamp lenses (part 2) by their colour, as tools/vehicles/lamp-table.py sorts them (v1.3.3): white or clear at
  // the front, headlamps, with the lights on; red at the back, tail lamps, brighter on the brakes, lit in a fixed red
  // scaled by the lens's own brightness (a dark-red lens, the EQC's light bar, glowed a dull brown or not at all);
  // the high-level stop lamp (a red lens across the middle above the tail lamps: the lamp table's 's' box) on the
  // brakes only; white at the back, reversing lamps, when reversing; amber anywhere, indicators, blinking on their
  // side (flag 4 the left, the body's -z; 8 the right; 16 both, hazards)
  const bit = b => step(0.5, fract(floor(fl.div(b)).mul(0.5)));
  const brake = bit(1), reversing = bit(2), lights = st.y, front = step(0, positionGeometry.x), rear = float(1).sub(front);
  const sC = t.max(0).pow(vec3(1 / 2.2)), sMx = max(max(sC.x, sC.y), sC.z), sMn = min(min(sC.x, sC.y), sC.z);
  const amber = step(0.2, sC.x).mul(step(sC.x.mul(0.27), sC.y)).mul(step(sC.y, sC.x.mul(0.85))).mul(step(sC.z, sC.y.mul(0.5)));
  const red = step(0.2, sC.x).mul(step(sC.y, sC.x.mul(0.5))).mul(step(sC.z, sC.x.mul(0.75))).mul(float(1).sub(amber));
  const neutral = step(sMx.sub(sMn), sMx.mul(0.3).max(0.004));
  const stopBox = lamps?.s ? step(lamps.s[0][5] - 0.03, pw.y).mul(step(abs(pw.z), lamps.s[0][8] + 0.03)).mul(step(pw.x, lamps.s[0][4] + 0.05)) : float(0);
  const head = lamp.mul(front).mul(float(1).sub(red)).mul(float(1).sub(amber)).mul(lights).mul(2.6);
  const redLamp = lamp.mul(rear).mul(red), stopLamp = redLamp.mul(stopBox);
  const tail = vec3(1, 0.06, 0.03).mul(sC.x.mul(0.55).add(0.45)).mul(redLamp.sub(stopLamp).mul(lights.mul(0.7).add(brake.mul(2.0))).add(stopLamp.mul(brake).mul(2.4)));
  const revLamp = vec3(1, 0.98, 0.94).mul(lamp.mul(rear).mul(neutral).mul(step(0.43, sMx)).mul(reversing).mul(2.2));
  const side = step(0, positionGeometry.z), blinkOn = step(0.5, fract(U.t.mul(1.5)));
  const indOn = bit(16).add(bit(4).mul(float(1).sub(side))).add(bit(8).mul(side)).min(1);
  const indLamp = vec3(1, 0.45, 0.05).mul(lamp.mul(amber).mul(indOn).mul(blinkOn).mul(2.6));
  const flick = float(0.72).add(sin(U.t.mul(23).add(pw.x.mul(3.1))).mul(0.16)).add(sin(U.t.mul(41).add(pw.z.mul(5.3))).mul(0.12));
  // subtle clearcoat Fresnel glint from streetlamps and oncoming headlights along body curves
  const vDir = normalize(cameraPosition.sub(positionWorld));
  const fres = pow(float(1).sub(max(dot(normalWorld, vDir), 0)), 3.2).mul(float(1).sub(burnt));
  const lp = lightPool(positionWorld);
  const bodyGlint = lp.mul(col.add(vec3(0.24).mul(fres).mul(paintMask.add(glass).add(body.mul(0.35)).min(1))));
  const siren = fract(floor(st.z.add(0.5)).mul(0.5)).mul(2), bflash = step(0.5, fract(U.t.mul(2.6).add(step(0, positionGeometry.z).mul(0.5))));
  m.emissiveNode = t.mul(head).add(tail).add(revLamp).add(indLamp).mul(float(1).sub(burnt)).add(vec3(0.12, 0.3, 1).mul(beacon).mul(siren).mul(bflash).mul(9).mul(float(1).sub(burnt))).add(vec3(1, 0.42, 0.09).mul(glass).mul(burning).mul(flick).mul(2.2)).add(bodyGlint);
  return m;
}

function profile(kind, L, H) {
  const l = L / 2;
  switch (kind) {
    case 'hatch': return [[-l, 0.28], [-l, 0.95], [-l + 0.12, 1.12], [-l + 0.35, H], [l - 1.75, H], [l - 0.95, 1.02], [l - 0.12, 0.88], [l, 0.62], [l, 0.28]];
    case 'saloon': return [[-l, 0.3], [-l, 0.9], [-l + 0.5, 1.0], [-l + 1.15, H], [l - 1.85, H], [l - 1.05, 1.0], [l - 0.1, 0.86], [l, 0.62], [l, 0.3]];
    case 'estate': return [[-l, 0.3], [-l, 0.95], [-l + 0.12, H - 0.05], [-l + 0.3, H], [l - 1.85, H], [l - 1.05, 1.0], [l - 0.1, 0.86], [l, 0.62], [l, 0.3]];
    case 'suv': return [[-l, 0.38], [-l, 1.05], [-l + 0.12, H - 0.05], [-l + 0.3, H], [l - 1.6, H], [l - 0.95, 1.1], [l - 0.1, 0.98], [l, 0.72], [l, 0.38]];
    case 'van': return [[-l, 0.32], [-l, H - 0.05], [-l + 0.1, H], [l - 1.25, H], [l - 0.55, 1.25], [l - 0.08, 1.05], [l, 0.75], [l, 0.32]];
    case 'decker': return [[-l, 0.32], [-l, H - 0.15], [-l + 0.2, H], [l - 0.2, H], [l, H - 0.15], [l, 0.32]];
    default: return [[-l, 0.32], [-l, H - 0.12], [-l + 0.2, H], [l - 0.25, H], [l, H - 0.25], [l, 0.32]];
  }
}

const stDyOf = v => (v.custom?.stance > 0 ? (STANCE_MODES[v.custom.stance]?.dy || 0) : 0);
// wheel x offset per model (front-engined cars sit their wheels forward of the body centre)
for (const [k, d] of Object.entries(MODELS)) if (!d.glb && !d.pack) d.wx = CAR_SPECS[k] ? (CAR_SPECS[k].wheelX || 0) * d.L / 2 : 0;
const MODEL_LIST = Object.entries(MODELS);
// traffic mix (UK-ish), and paints: sports models get brighter colours
export function randomModel(r) {
  // about four cars in ten from the car pack, by how common each kind is (once it's loaded)
  // (v1.3.1) every private car from the modelled sets once they've loaded (the cars made in code only until then)
  if (PACK.ready) {
    let t = ((r * 53.7) % 1) * PACK.total, pick = null;
    for (const k of PACK.names) { t -= PACK.weights[k]; if (t <= 0) { pick = k; break; } }
    if (pick && PACK.loaded.has(pick)) return pick;
    for (let i = 0; i < PACK.names.length; i++) { const k = PACK.names[(Math.floor(r * 997) + i) % PACK.names.length]; if (PACK.weights[k] > 0.3 && PACK.loaded.has(k)) return k; }
  }
  return r < .065 ? 'evsaloon' : r < .115 ? 'evsuv' : r < 0.31 ? 'hatch' : r < 0.52 ? 'saloon' : r < 0.65 ? 'estate' : r < 0.8 ? 'suv' : r < 0.9 ? 'van' : r < 0.95 ? 'hothatch' : r < 0.985 ? 'coupe' : 'sports';
}
const SPORT_PAINTS = [0xc8141c, 0xf4f5f0, 0x121316, 0x1552c8, 0xf5c400, 0xf26419, 0x0d4a2b, 0x7c828a, 0x00a8e8, 0x3a145c, 0x7ce018, 0xd49b24];
export function paintFor(model, r) { return (model === 'sports' || model === 'coupe' || model === 'hothatch') ? SPORT_PAINTS[Math.floor(r * SPORT_PAINTS.length)] : PAINTS[Math.floor(r * PAINTS.length)]; }

function buildModel(def, key, lod = 0) {
  if (def.wheels === 2) return motorcycleMesh(key === 'dirtbike', false, key);
  if (CAR_SPECS[key]) { const g = mergeGeos(buildCar(def, key, MODEL_LIST.findIndex(([k]) => k === key) + 1, lod).parts); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }
  const { L, W, H, prof } = def;
  const isBus = prof === 'decker' || prof === 'single';
  const belt = isBus ? 1.25 : prof === 'van' ? 1.2 : 0.98;
  let body;
  if (true) {   // buses and the fire engine: extruded side profile (cars come from carModel.js)
    const shape = new THREE.Shape(profile(prof, L, H).map(([x, y]) => new THREE.Vector2(x, y)));
    body = new THREE.ExtrudeGeometry(shape, { depth: W - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, steps: 1 });
    body.translate(0, 0, -(W - 0.08) / 2);
    body = body.toNonIndexed(); body.computeVertexNormals();
  }
  // per-vertex classification: paint / glass / trim / lights
  const pos = body.attributes.position, nor = body.attributes.normal, n = pos.count;
  const col = new Float32Array(n * 3), paint = new Float32Array(n), lit = new Float32Array(n), liv = new Float32Array(n);
  for (let t = 0; t < n; t += 3) {
    let cy = 0, cx = 0, cz = 0, ny = 0, nx = 0, nz = 0;
    for (let k = 0; k < 3; k++) { cy += pos.getY(t + k) / 3; cx += pos.getX(t + k) / 3; cz += pos.getZ(t + k) / 3; ny += nor.getY(t + k) / 3; nx += nor.getX(t + k) / 3; nz += nor.getZ(t + k) / 3; }
    let glass = false;
    if (isBus) {
      const bands = prof === 'decker' ? [[1.3, 2.05], [2.55, 3.85]] : [[1.25, 2.55]];
      glass = Math.abs(ny) < 0.5 && bands.some(([a, b]) => cy > a && cy < b) && Math.abs(cx) < L / 2 - 0.15;
      if (Math.abs(nx) > 0.6 && cx > 0 && cy > 0.9 && cy < H - 0.3) glass = true; // windscreen
    } else if (body.attributes.glassQ) {
      glass = body.attributes.glassQ.getX(t) > 0.5 && !(prof === 'van' && Math.abs(nz) > 0.6 && cx < L / 2 - 1.3);
    } else {
      glass = cy > belt && cy < H - 0.04 && ny < 0.85 && !(prof === 'van' && Math.abs(nz) > 0.6 && cx < L / 2 - 1.3);
    }
    for (let k = 0; k < 3; k++) {
      const v = t + k;
      if (glass) { col[v * 3] = 0.05; col[v * 3 + 1] = 0.07; col[v * 3 + 2] = 0.09; paint[v] = 0; lit[v] = 14; }
      else if (cy < (isBus ? 0.42 : def.prof === 'suv' ? 0.5 : 0.36)) { col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = 0.05; paint[v] = 0; }
      else { paint[v] = 1; col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = 1; liv[v] = def.livery && Math.abs(nz) > 0.5 && cy < belt && cy > 0.45 ? 1 : 0; }
    }
  }
  // per-vertex flags packed into one vec4 (paint, lit, livery, model index + 1): WebGPU allows only
  // 8 vertex buffers per pipeline and instancing already takes three (matrix, iState, iPaint)
  const vdat = new Float32Array(n * 4), mi = isBus ? 0 : Object.values(MODELS).indexOf(def) + 1;
  for (let v = 0; v < n; v++) { vdat[v * 4] = paint[v]; vdat[v * 4 + 1] = lit[v]; vdat[v * 4 + 2] = liv[v]; vdat[v * 4 + 3] = mi; }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.setAttribute('vdat', new THREE.BufferAttribute(vdat, 4));
  body.deleteAttribute('glassQ');
  const parts = [body];
  const add = (g, rgb, p, l, lv = 0) => {
    g = g.toNonIndexed(); const c = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).map((_, i) => rgb[i % 3]), 3));
    g.setAttribute('vdat', new THREE.BufferAttribute(new Float32Array(c * 4).map((_, i) => [p, l, lv, 0][i % 4]), 4));
    parts.push(g);
  };
  const l = L / 2, hy = isBus ? 0.75 : prof === 'van' ? 0.95 : 0.78;
  for (const s of [-1, 1]) {
    const inset = isBus ? 0.01 : -0.11;
    add(new THREE.BoxGeometry(0.12, 0.13, 0.36).translate(l + inset, hy, s * (W / 2 - 0.3)), [0.9, 0.9, 0.85], 0, 1);      // headlights
    add(new THREE.BoxGeometry(0.12, 0.15, 0.3).translate(-l - inset, hy + 0.08, s * (W / 2 - 0.27)), [0.5, 0.04, 0.03], 0, 2); // tail / brake
    if (!isBus) add(new THREE.BoxGeometry(0.22, 0.12, 0.06).translate(l - (prof === 'van' ? 1.1 : 1.75), belt + 0.06, s * (W / 2 + 0.03)), [0.08, 0.08, 0.08], 0, 0); // mirrors
  }
  add(new THREE.BoxGeometry(0.05, 0.11, 0.52).translate(-l - 0.01, 0.45, 0), [0.95, 0.8, 0.1], 0, 0); // rear plate
  add(new THREE.BoxGeometry(0.05, 0.11, 0.52).translate(l + 0.01, 0.45, 0), [0.95, 0.95, 0.92], 0, 0); // front plate
  if (!isBus) add(new THREE.BoxGeometry(0.05, 0.16, W * 0.42).translate(l + 0.0, hy - 0.16, 0), [0.03, 0.03, 0.035], 0, 0); // grille
  if (def.livery) {
    add(new THREE.BoxGeometry(0.35, 0.1, 1.2).translate(-0.4, H + 0.05, 0), [0.1, 0.1, 0.12], 0, 3); // light bar
  }
  if(def.livery===2){
    for(const side of [-1,1]){
      add(new THREE.BoxGeometry(4.1,1.25,.04).translate(-.65,1.62,side*W/2),[.54,.56,.58],0,0);
      add(new THREE.BoxGeometry(4.9,.12,.04).translate(-.65,.88,side*W/2),[.95,.82,.19],0,0);
      add(new THREE.BoxGeometry(4.9,.10,.10).translate(-.65,H+.12,side*.4),[.62,.64,.67],0,0);
    }
    for(let x=-2.9;x<1.8;x+=.48)add(new THREE.BoxGeometry(.07,.08,.82).translate(x,H+.12,0),[.55,.57,.59],0,0);
  }
  if (isBus) for(const side of [-1,1]){
    for(const y of (prof==='decker'?[1.64,3.16]:[1.90])){
      for(let bay=0;bay<6;bay++){
        const x=-l+.95+bay*(L-1.9)/5;
        add(new THREE.BoxGeometry((L-1.9)/5-.10,.82,.034).translate(x,y,side*(W/2+.006)),[.075,.12,.15],0,14);
      }
    }
    if(side<0)for(const offset of [-.59,0,.59]){
      add(new THREE.BoxGeometry(.046,1.9,.06).translate(l-1.5+offset,1.37,side*(W/2+.03)),[.045,.056,.061],0,0);
    }
    add(new THREE.BoxGeometry(.14,.26,.11).translate(l-.67,2.15,side*(W/2+.13)),[.09,.11,.12],0,0);
  }
  if(def.livery===2) for(const side of [-1,1]){
    for(let row=0;row<8;row++)add(new THREE.BoxGeometry(4.05,.019,.035).translate(-.65,1.12+row*.14,side*(W/2+.02)),[.29,.32,.34],0,0);
    for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.045,1.22,.054).translate(-2.63+i*1.31,1.62,side*(W/2+.018)),[.24,.28,.30],0,0);
    add(new THREE.BoxGeometry(3.95,.08,.19).translate(-.68,.69,side*W/2),[.54,.57,.6],0,0);
  }
  if (isBus) add(new THREE.BoxGeometry(0.06, 0.28, 1.6).translate(l + 0.01, H - 0.45, 0), [0.05, 0.05, 0.05], 0, 4); // destination blind
  const g = mergeGeos(parts);
  if (g.attributes.uv) g.deleteAttribute('uv');   // WebGPU: 8 vertex buffers per pipeline, instancing uses four
  return g;
}

const NG_N = 2;   // (env.js NG)
const CYCLE_LEG = { cx: -.055, cy: .36, r: .15, hx: -.19, hy: .99, seg: .43 }, BMX_LEG = { cx: -.145, cy: .296, r: .155, hx: -.2, hy: .82, seg: .36 };
export class VehicleRenderer {
  // the car pack (tools/vehicles/bake-car-pack.py): geometries, one material per car (its own paint reference), then
  // it joins the traffic mix
  loadPack() { this.loadSet('carpack', false); this.loadSet('realcars', true); this.loadSet('sportcars', true); this.loadSet('supercars', true); this.loadSet('trucks', true); this.loadSet('extras', true); this.loadSet('fireengine', true); this.loadSet('meshycars', true); this.loadSet('services', true); this.loadSet('f1car', true); this.loadSet('f1car2', true); }
  async loadSet(name, full) {
    try {
      const J = await fetch(`vehicles/${name}.json`).then(r => r.json());
      // (v1.3.4) a set's cars each in their own maps (c.tex, and c.ntex / c.mrtex: normal and metallic-roughness), or all
      // in the set's atlas
      const tl = new THREE.TextureLoader(), load = (f, srgb) => tl.loadAsync(`vehicles/${f}`).then(t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = srgb ? 4 : 2; return t; });
      const files = new Map();
      const want = (f, srgb) => f && (files.has(f) || files.set(f, load(f, srgb)), files.get(f));
      const atlasP = J.cars.some(c => !c.tex) ? want(`${name}.jpg`, true) : null;
      const [buf] = await Promise.all([fetch(`vehicles/${name}.bin`).then(r => r.arrayBuffer()), atlasP]);
      const L = J.layout, V = J.vertices;
      const pos = new Float32Array(buf, L.position.offset, V * 3), nq = new Int8Array(buf, L.normal.offset, V * 4), uq = new Uint16Array(buf, L.uv.offset, V * 2);
      const pt = new Uint8Array(buf, L.part.offset, V), idx = L.index.type === 'u32' ? new Uint32Array(buf, L.index.offset, J.indices) : new Uint16Array(buf, L.index.offset, J.indices);
      const geometry = e => {
        const n = e.vCount, v0 = e.vStart, N = new Float32Array(n * 3), UV = new Float32Array(n * 2), T = new Float32Array(n);
        for (let i = 0; i < n; i++) { const j = v0 + i; N[i * 3] = nq[j * 4] / 127; N[i * 3 + 1] = nq[j * 4 + 1] / 127; N[i * 3 + 2] = nq[j * 4 + 2] / 127; UV[i * 2] = uq[j * 2] / 65535; UV[i * 2 + 1] = uq[j * 2 + 1] / 65535; T[i] = pt[j]; }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos.slice(v0 * 3, (v0 + n) * 3), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
        g.setAttribute('part', new THREE.BufferAttribute(T, 1));
        g.setIndex(new THREE.BufferAttribute(idx.slice(e.iStart, e.iStart + e.iCount), 1));
        return { g, T, n };
      };
      for (const c of J.cars) {
        const def = MODELS[c.name]; if (!def) continue;
        const [tex, nTex, mrTex] = await Promise.all([c.tex ? want(c.tex, true) : atlasP, want(c.ntex, false), want(c.mrtex, false)]);
        const { g, T, n } = geometry(c);
        // (v0.66/v0.69) where its lamps really are, for glows, DRLs, beams and pools (carLights.js)
        const lm = measureLamps(g.attributes.position.array, T, c.L ?? def.L, c.W ?? def.W) || calibratedLamps(c.name); if (lm) def.lamps = lm;
        def.kitFit = measureKit(g.attributes.position.array, def, g.index?.array);   // (v0.89) body kits fitted to this body
        const ref = c.paint ? new THREE.Color().setRGB(c.paint[0], c.paint[1], c.paint[2], THREE.SRGBColorSpace) : null;
        let hasPart3 = false;
        for (let i = 0; i < n; i++) if (T[i] === 3) { hasPart3 = true; break; }
        const mat = packMaterial(tex, ref && [ref.r, ref.g, ref.b], full, def, hasPart3, LAMP_TABLE[c.name], nTex || mrTex ? { n: nTex, mr: mrTex, glassMap: !!c.glassMap } : null);
        this.meshes[c.name] = this.make(def, g, this.shadowsOn, mat);
        // (v1.3.4) a light body of its own beyond the far-LOD distance, in the same material
        this.far[c.name] = c.far ? this.make(def, geometry(c.far).g, false, mat) : this.meshes[c.name];
        PACK.loaded.add(c.name);
      }
      PACK.ready = true;
    } catch (e) { console.warn('car pack', name, e); }
  }
  constructor(scene, shadows) {
    this.meshes = {}; this.idx = {};
    const mat = vehicleMaterial(MODEL_LIST);
    this.mat = mat;
    const wheelGeo = wheelGeometry();
    this.iWheel = new THREE.InstancedBufferAttribute(new Float32Array(1500 * 4), 4); this.iWheel.setUsage(THREE.DynamicDrawUsage);
    wheelGeo.setAttribute('iWheel', this.iWheel);
    const wm = wheelMaterial();
    this.wheels = new THREE.InstancedMesh(wheelGeo, wm, 1500);
    this.wheels.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.wheels.frustumCulled = false; this.wheels.count = 0; scene.add(this.wheels);
    // two levels of detail per car model: full detail near the camera, a light body beyond FAR_LOD m
    this.far = {};
    const make = (def, g, shadow, material = mat) => {
      const st = new THREE.InstancedBufferAttribute(new Float32Array(def.max * 4), 4); st.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iState', st);
      const pa = new THREE.InstancedBufferAttribute(new Float32Array(def.max * 3), 3); pa.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iPaint', pa);
      const dg = new THREE.InstancedBufferAttribute(new Float32Array(def.max * 4), 4); dg.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('iDmg', dg);
      const m = new THREE.InstancedMesh(g, material, def.max);
      // (matrices as vertex attributes, main.js: every model's mesh then shares one car shader and pipeline, not one
      // build of the 89 KB paint shader per model; and only the cars drawn go up each frame, not the whole array.
      // 7 attributes + the instance buffer: 8 vertex buffers, within WebGPU's guaranteed 8)
      m.userData.attrInstancing = Object.keys(g.attributes).length <= 7;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = false;
      scene.add(markDynamic(m)); return m;   // (v1.7.5: cars cast into the moving shadow map, sunShadow.js)
    };
    this.make = make; this.shadowsOn = shadows; this.scene = scene;
    this.loadPack();
    for (const [name, def] of Object.entries(MODELS)) {
      if (def.glb || def.pack || def.prop) continue;   // drawn by heroCars.js / loaded with the car pack / propVehicles.js
      this.meshes[name] = make(def, buildModel(def, name), shadows);
      if (def.wheels !== 2 && this.meshes[name]?.geometry) def.kitFit = measureKit(this.meshes[name].geometry.attributes.position.array, def);   // (body kits fitted to this body, bodyKits.js)
      this.far[name] = CAR_SPECS[name] ? make(def, buildModel(def, name, 1), false) : this.meshes[name];
    }
    this.riders = {};
    const riderMaterial = new THREE.MeshStandardMaterial({vertexColors:true,roughness:.83});
    for(const name of ['dirtbike','motorcycle','bicycle','ebike','bmx','escooter','moped']){
      const geometry=motorcycleMesh(name==='dirtbike',true,name);
      const riders=new THREE.InstancedMesh(geometry,riderMaterial,MODELS[name].max);
      riders.count=0;riders.frustumCulled=false;riders.castShadow=shadows;riders.userData.attrInstancing=true;   // (one shader for all six: main.js)
      riders.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(riders);this.riders[name]=riders;
    }
    // Cycle legs follow opposite pedals. All riders share the same two limb meshes.
    this.legs = [0x324151,0x40505e].map(colour => {
      const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.059,.047,1,7),new THREE.MeshStandardMaterial({color:colour}),2*(MODELS.bicycle.max+MODELS.ebike.max+MODELS.bmx.max));
      mesh.count=0; mesh.frustumCulled=false; mesh.userData.attrInstancing=true; scene.add(mesh); return mesh;
    });
    const shoeGeometry=new THREE.BoxGeometry(.22,.085,.095).translate(.045,.025,0);
    this.feet=new THREE.InstancedMesh(shoeGeometry,new THREE.MeshStandardMaterial({color:0x2c3033}),this.legs[0].instanceMatrix.count);
    this.feet.count=0;this.feet.frustumCulled=false;scene.add(this.feet);
    this.legMatrix=new THREE.Matrix4(); this.legQuat=new THREE.Quaternion();
    this.legDir=new THREE.Vector3(); this.legMid=new THREE.Vector3(); this.legScale=new THREE.Vector3(); this.legUp=new THREE.Vector3(0,1,0);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3(1, 1, 1); this._c = new THREE.Color(); this._w = new THREE.Matrix4();
    this._g = new THREE.Matrix4(); this._sm = new THREE.Matrix4(); this._steer = new THREE.Matrix4();
    // soft contact shadow under every nearby car (one draw call)
    this.shadows = new THREE.InstancedMesh(contactGeometry(), contactMaterial(), 400);
    this.shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadows.frustumCulled = false; this.shadows.count = 0; this.shadows.renderOrder = 1;
    scene.add(this.shadows);
    // underglow neon lights under customised cars (v0.75: single instanced draw call, hidden when unused)
    const neonGeo = neonGeometry();
    this.iNeon = new THREE.InstancedBufferAttribute(new Float32Array(32 * 4), 4); this.iNeon.setUsage(THREE.DynamicDrawUsage);
    neonGeo.setAttribute('iNeon', this.iNeon);
    this.neons = new THREE.InstancedMesh(neonGeo, neonMaterial(), 32);
    this.neons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.neons.frustumCulled = false; this.neons.count = 0; this.neons.visible = false; this.neons.renderOrder = 2;
    this._tm = new THREE.Matrix4(); this._ts = new THREE.Matrix4();
    scene.add(this.neons);

    // Custom 3D number plates (v0.77): crisp canvas-textured front/rear plates for customised vehicles
    this.plateGroup = new THREE.Group();
    this.plateGroup.name = 'custom plates';
    this.plateGeo = new THREE.PlaneGeometry(0.52, 0.112);
    this.plateEntries = new Map();
    scene.add(this.plateGroup);
    // Custom 3D rear spoilers / GT wings (v0.80)
    this.spoilerGroup = new THREE.Group();
    this.spoilerGroup.name = 'custom spoilers';
    this.spoilerBox = new THREE.BoxGeometry(1, 1, 1);
    this.spoilerMat = new THREE.MeshStandardNodeMaterial({ color: 0x161920, roughness: 0.28, metalness: 0.55 });
    // (v1.2.6) the kit's shared finishes: gloss carbon weave, piano black and satin black trim (kitPaintMaterial: the
    // car's own paint, per car)
    this.kitCarbonMat = kitCarbonMaterial();
    this.kitBlackMat = new THREE.MeshPhysicalNodeMaterial({ color: 0x0b0c0e, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
    this.kitTrimMat = new THREE.MeshStandardNodeMaterial({ color: 0x141518, roughness: 0.55, metalness: 0.3, side: THREE.DoubleSide });
    this.spoilerEntries = new Map();
    scene.add(this.spoilerGroup);
    for (const o of [this.wheels, ...Object.values(this.riders), ...this.legs, this.feet, this.plateGroup, this.spoilerGroup]) markDynamic(o);
    // (the headlights' light and wet-road ground light-cone pools live in carLights.js; this stays a stand-in)
    this.drivingLamp = { position: new THREE.Vector3(), target: { position: new THREE.Vector3() }, intensity: 0, distance: 0, angle: 0 };
    this.t0 = performance.now();
  }
  // sprung body: pitch under braking and acceleration, roll in corners, with a little overshoot
  suspension(v, dt) {
    const sdt = Math.min(0.05, Math.max(0.001, dt));
    const S = v._sus || (v._sus = { p: 0, r: 0, vp: 0, vr: 0, s: v.v ?? Math.abs(v.sp || 0), h: v.heading, steer: 0 });
    const sp = v.v ?? Math.abs(v.sp || 0);
    let along, lat;
    if (v.ph && v.player) { along = v.ph.ax; lat = v.ph.ay; }
    else {
      let dh = v.heading - S.h; while (dh > Math.PI) dh -= 2 * Math.PI; while (dh < -Math.PI) dh += 2 * Math.PI;
      along = Math.max(-11, Math.min(6, (sp - S.s) / sdt)); lat = Math.max(-9, Math.min(9, sp * dh / sdt));
      // AI front wheels steer with the path's curvature
      if (!v.player && sp > 0.5) S.steer += (Math.max(-0.5, Math.min(0.5, Math.atan(dh / sdt * MODELS[v.model].wb / sp))) - S.steer) * Math.min(1, sdt * 6);
      if (!v.player) v.steerVis = S.steer;
    }
    if(MODELS[v.model].wheels===2){
      const lateral=v.player && v.ph ? sp*v.ph.w : lat;
      const limit=v.model==='dirtbike'?.72:.58;
      const target=v.model==='dirtbike'&&v._mx?.crash>0 ? (v._mx.side||1)*Math.min(1.25,v._mx.crash*1.1) : v.model==='dirtbike'&&v._mx?.air ? (S.bank||0)*.96 : Math.max(-limit,Math.min(limit,Math.atan2(lateral,9.81)));
      S.bank=(S.bank||0)+(target-(S.bank||0))*(1-Math.exp(-sdt*7));
    }
    S.s = sp; S.h = v.heading;
    // (v1.1: a kart has no springs: the chassis flexes a little and that's all, so it barely rolls or pitches)
    const big = MODELS[v.model].mass > 5000 ? 0.6 : MODELS[v.model].prop === 'kart' ? 0.3 : 1;
    const tp = Math.max(-0.05, Math.min(0.05, along * 0.0042 * big)), tr = Math.max(-0.065, Math.min(0.065, -lat * 0.0058 * big));
    // collisions jolt the body: a frontal hit pitches the nose down, a side hit rolls it away (carPhysics.kick)
    if (v._kick) { S.vp += v._kick[0] * 0.055 * big; S.vr -= v._kick[1] * 0.07 * big; v._kick = null; }
    // substep spring-damper integration so frame hitches never overshoot or bounce the body
    const steps = sdt > 0.02 ? 2 : 1, h = sdt / steps;
    for (let k = 0; k < steps; k++) {
      S.vp += ((tp - S.p) * 70 - S.vp * 9) * h; S.p += S.vp * h;
      S.vr += ((tr - S.r) * 55 - S.vr * 8) * h; S.r += S.vr * h;
    }
    S.p = Math.max(-0.14, Math.min(0.14, S.p)); S.r = Math.max(-0.16, Math.min(0.16, S.r));
  }
  // (v0.90b) the underglow of the two cars with neon nearest the camera, as light on the world round them (env.js ng*)
  neonLights(vehicles, cam) {
    const lit = this._ngLit ||= new Set(), pick = this._ngPick ||= []; lit.clear(); pick.length = 0;
    for (const v of vehicles) {
      if (!(v.custom?.neon > 0) || v.neonOff || v.burnt || v.hidden || !v.def) continue;
      const nc = NEON_COLOURS[v.custom.neon]; if (!nc || (nc.hex == null && !nc.rainbow)) continue;
      const d2 = (v.x - cam.x) ** 2 + (v.z - cam.z) ** 2; if (d2 > 90 * 90) continue;
      pick.push([d2, v, nc]);
    }
    pick.sort((a, b) => a[0] - b[0]);
    const n = Math.min(NG_N, pick.length), night = U.night.value, t = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      const [, v, nc] = pick[i], def = v.def; lit.add(v);
      if (nc.rainbow) this._c.setHSL((t * 0.12 + i * 0.3) % 1, 1, 0.5); else this._c.setHex(nc.hex);
      const k = 0.6 + night * 2.0;   // (v0.98: colours the road and the kerbs round the car, as a real kit does; v1.7.11: a quarter as strong, it was a floodlight)
      U['ngP' + i].value.set(v.x, (v.y || 0) + 0.2, v.z, v.heading);
      U['ngS' + i].value.set(def.L / 2 + 0.85, def.W / 2 + 0.8, 0, 0);
      U['ngC' + i].value.set(this._c.r * k, this._c.g * k, this._c.b * k, 0);
    }
    for (let i = n; i < NG_N; i++) U['ngC' + i].value.set(0, 0, 0, 0);
    U.ngN.value = n;
  }
  draw(vehicles, cam, maxDist = 700, camInfo = null, budget = null) {
    const counts = this._cn ||= {}, countsFar = this._cf ||= {}, hasShadow = this._hs ||= {}, riderShadow = this._rs ||= {};
    for (const k in MODELS) { counts[k] = 0; countsFar[k] = 0; hasShadow[k] = false; }
    for (const k in this.riders) { this.riders[k].count = 0; riderShadow[k] = false; }
    this.feet.count=0;this.drivingLamp.intensity=0;
    for(const mesh of this.legs) mesh.count=0;
    let wn = 0, sn = 0, nn = 0;
    this.neonLights(vehicles, cam);
    resetCustomSlots();
    if (this.plateEntries?.size) { for (const pe of this.plateEntries.values()) pe.grp.visible = false; }
    if (this.spoilerEntries?.size) { for (const se of this.spoilerEntries.values()) se.grp.visible = false; }
    this.frameNo = (this.frameNo || 0) + 1;
    const now = performance.now(), dt = Math.min(0.05, Math.max(0.001, (now - this.t0) / 1000)); this.t0 = now;
    const FAR2 = FAR_LOD * FAR_LOD;
    const md2 = maxDist * maxDist;
    const shadowReach = (budget?.shadow?.extent || 40) + 16, shadowReach2 = shadowReach * shadowReach;
    const packFar = maxDist <= 300 ? 28 : maxDist <= 420 ? 36 : 48, packFar2 = packFar * packFar;
    const wheelNear = maxDist <= 300 ? 85 : maxDist <= 420 ? 115 : 155, wheelNear2 = wheelNear * wheelNear;
    const wheelFar = maxDist <= 300 ? 62 : maxDist <= 420 ? 82 : 110, wheelFar2 = wheelFar * wheelFar;
    const fadeBand = 24, fadeStart = Math.max(40, maxDist - fadeBand), fadeStart2 = fadeStart * fadeStart;
    const visFn = camInfo?.visible;
    this.props?.begin(); this.bikes?.begin();
    for (const v of vehicles) {
      if (v.hidden) continue;
      const dx = v.x - cam.x, dz = v.z - cam.z, d2 = dx * dx + dz * dz;
      const md = MODELS[v.model];
      if (v.model === 'dirtbike' && v.skin === undefined && this.bikes) { v.skin = skinFor(v.id); v.paint = BIKE_SKINS[v.skin].paint; }   // (v1.1.4: glbBikes.js)
      // (v1.6.8) and a road motorcycle one of the Meshy sports bikes
      if (v.model === 'motorcycle' && v.skin === undefined && this.bikes) { v.skin = skinFor(v.id, true); v.paint = BIKE_SKINS[v.skin].paint; }
      if (d2 > md2) { if (md?.glb) this.heroCars?.hide(v); if (md?.prop) this.props?.hide(v); continue; }
      // Frustum-cull off-screen vehicles behind the camera (outside the sun shadow box) to slash CPU, wheel & GPU cost
      if (visFn && !v.player && !v.camInside && d2 > shadowReach2 && !visFn(v.x, (v.y || 0) + 1.5, v.z, (md.L || 4.5) * 0.85)) {
        if (md.glb) this.heroCars?.hide(v); if (md.prop) this.props?.hide(v);
        continue;
      }
      // Smooth spawn entry & far-horizon ease so cars/buses never hard-pop on straight roads
      if (v._fade != null && v._fade < 1) v._fade = Math.min(1, v._fade + dt * 2.5);
      let visScale = v._fade ?? 1;
      if (!v.player && !v.camInside && d2 > fadeStart2) {
        const ef = Math.max(0.01, Math.min(1, (maxDist - Math.sqrt(d2)) / fadeBand));
        visScale *= ef * ef * (3 - 2 * ef);
      }
      // a hand-made model (the Range Rovers, 85,000 triangles) past 35 m: the instanced SUV stands in for it,
      // as GTA swaps a car for its low-detail model at a distance
      // (v1.2.9) each swap with a margin either side, so a car keeping its distance (one ahead on the motorway, one
      // following) doesn't flick between its two models every few frames: it changes once on the way out, once back
      const lo = v._lod | 0;
      const glbFar = md.glb && !v.camInside && this.meshes.suv && d2 > (lo & 1 ? 32 * 32 : 38 * 38);
      const packOut = md.far && !v.camInside && this.meshes[md.far] && d2 > (lo & 2 ? packFar2 * 0.84 : packFar2 * 1.17);
      const mk = glbFar ? 'suv' : packOut ? md.far : md.stand && !this.meshes[v.model] ? md.stand : v.model;   // (stand: a stand-in until its set has loaded)
      if (md.glb && mk !== v.model) this.heroCars?.hide(v);   // (kept, hidden: rebuilding it on the way back would stall a frame)
      const def = MODELS[mk], farM = this.far[mk], isFar = d2 > (lo & 4 ? FAR2 * 0.86 : FAR2 * 1.16) && farM !== this.meshes[mk];
      v._lod = (glbFar ? 1 : 0) | (packOut ? 2 : 0) | (isFar ? 4 : 0);
      const mesh = isFar ? farM : this.meshes[mk], C = isFar ? countsFar : counts, i = C[mk];
      if ((!mesh && !def.glb && !def.prop) || i >= def.max) continue;   // (the hand-made models have no instanced body: heroCars.js draws them below)
      const inShadowBox = d2 <= shadowReach2;
      // (v1.7.15) where the car throws its own sun shadow, the soft contact shadow under it is drawn inside its footprint:
      // a touch bigger than the car (as it is with no sun shadows), its rim showed round the real shadow, a dark outline
      // following the car about. Here it's only the dark right under it, where the sun's shadow map can't resolve
      const realSh = this.shadowsOn && inShadowBox, cL = realSh ? SHADOW_L_REAL : SHADOW_L, cW = realSh ? SHADOW_W_REAL : SHADOW_W;
      if (d2 < 140 * 140) this.suspension(v, dt);
      const S = v._sus;
      // ground pose (wheels), then the sprung body on top of it
      const bank=def.wheels===2 ? (S?.bank || 0) : 0;
      // shot-out tyres (combat.js): that corner sits down on its rim (0 front-left, 1 front-right, 2 rear-left, 3 rear-right)
      const F = v.flat, fr = F ? (F[1] + F[3] - F[0] - F[2]) * 0.045 : 0, fp = F ? (F[2] + F[3] - F[0] - F[1]) * 0.03 : 0, fy = F ? (F[0] + F[1] + F[2] + F[3]) * 0.035 : 0;
      // (v1.3.5) a dirt bike in the air: whipped (laid over, its front swung out), turned about its middle rather than
      // its tyres (a flip goes round the rider, not the ground it left), and wobbling after a sketchy landing
      const mx = v.model === 'dirtbike' ? v._mx : null, air = !!mx?.air;
      const wob = mx?.wobble > 0 ? Math.sin(performance.now() * 0.019) * 0.11 * Math.min(1, mx.wobble / 0.6) : 0;
      const wr = (mx?.whip || 0) + wob, wy = mx?.yaw || 0;
      const at = (y, q) => { if (!air) return this._v.set(v.x, y, v.z); const c = (this._cm ||= new THREE.Vector3()).set(0, 0.62, 0).applyQuaternion(q); return this._v.set(v.x - c.x, y + 0.62 - c.y, v.z - c.z); };
      this._e.set((v.roll || 0)+bank+fr+wr, -v.heading - wy, (v.pitch || 0)+fp, 'YXZ');
      this._q.setFromEuler(this._e);
      this._g.compose(at(v.y - fy, this._q), this._q, this._s.set(visScale, visScale, visScale));
      if (S && d2 < 140 * 140) {
        this._e.set((v.roll || 0) + bank + S.r + fr + wr, -v.heading - wy, (v.pitch || 0) + S.p + fp, 'YXZ'); this._q.setFromEuler(this._e);
        this._m.compose(at(v.y - fy - Math.abs(S.r) * 0.25 - Math.abs(S.p) * 0.4, this._q), this._q, this._s.set(visScale, visScale, visScale));
      } else this._m.copy(this._g);
      // (v0.69.2) the sprung body's pose this frame, for the lamp glows (carLights.js): they sat on the ground pose, so
      // under braking (the nose dips, the tail rises 10 cm and more), on a hill or rolling in a corner, the brake and
      // head lamp glows hung below or beside the lamps on the body
      (v._bm ||= new THREE.Matrix4()).copy(this._m); v._bmF = this.frameNo;
      // your car from the driver's seat: its cabin on the sprung body (carInterior.js; the Range Rovers and the buses
      // bring their own), and the camera fixed to that same body, so the dash never swims against the view
      if (v.camInside && def.wheels !== 2) {
        if ((!def.glb || !this.heroCars?.hasCabin?.(v.model)) && !def.prop && !v.hasCabin) this.cockpit?.place(v, this._m, v.player ? (v.steer || 0) : (v.steerVis || 0));
        if (v.seat) this.cockpit?.seatCamera(v, this._g, this._m);
      }
      if(v.player && v.lights && !(v.dmg?.[0]>.6)){
        const lamp=this.drivingLamp, bike=def.wheels===2, high=!!v.fullBeam;
        const reach=high?(bike?68:115):(bike?32:58);
        lamp.position.set(def.L*.48,bike?.85:.76,0).applyMatrix4(this._g);
        lamp.target.position.set(reach,high?-.8:-2.0,high?0:-.65).applyMatrix4(this._g);
        lamp.distance=reach; lamp.angle=high?.31:.48;
        lamp.intensity=0;
      }
      const riders=this.riders[mk];
      if(riders && !v.camInside && (!v.parked || v.occupied) && !v._rigShown){   // (v0.91: or a rigged rider, app.js)
        riders.setMatrixAt(riders.count++,this._m);
        if (inShadowBox) riderShadow[mk] = true;
        if(def.prof==='cycle'){
          const moving=Math.abs(v.player?v.sp||0:v.v||0)>.35 && !v.brake;
          v.pedalPhase=(v.pedalPhase||0)+(moving ? dt*Math.min(9,2+Math.abs(v.player?v.sp||0:v.v||0)) : 0);
          // (the crank and the hip: the BMX's low cranks and seat, bmxModel.js, or the town bikes')
          const K=mk==='bmx'?BMX_LEG:CYCLE_LEG;
          for(const side of [-1,1]){
            const phase=v.pedalPhase+(side===1?0:Math.PI);
            const px=K.cx+K.r*Math.cos(phase), py=K.cy+K.r*Math.sin(phase);
            this.legMatrix.makeTranslation(px,py-.03,side*.11).premultiply(this._m);
            this.feet.setMatrixAt(this.feet.count++,this.legMatrix);
            const dx=px-K.hx, dy=py-K.hy, dist=Math.hypot(dx,dy), bend=Math.sqrt(Math.max(0,K.seg**2-dist**2/4));
            const kx=K.hx+dx/2-dy/dist*bend, ky=K.hy+dy/2+dx/dist*bend;
            for(let j=0;j<2;j++){
              const x=j?kx:K.hx,y=j?ky:K.hy, ex=j?px:kx, ey=j?py:ky;
              this.legDir.set(ex-x,ey-y,0);const len=this.legDir.length();
              this.legQuat.setFromUnitVectors(this.legUp,this.legDir.normalize());
              this.legMatrix.compose(this.legMid.set((x+ex)/2,(y+ey)/2,side*.11),this.legQuat,this.legScale.set(1,len,1)).premultiply(this._m);
              const mesh=this.legs[j];mesh.setMatrixAt(mesh.count++,this.legMatrix);
            }
          }
        }
      }
      // Underglow neon (v0.90): a soft oval of light locked under the car, on the same steady ground pose its wheels sit
      // on (v0.89 re-fitted it to the road under it every frame, so it rocked and slid about as the car drove over
      // bumps and camber), lifted clear of the tarmac; no tubes (they read as boxes)
      // (v0.90b) the nearest two are lit as real light on the ground instead (neonLights, materials.js lightPool), so it
      // lies on the kerb, the pavement and every bump the way light does; the quad is for the ones further off
      if (v.custom?.neon > 0 && !v.neonOff && !v.burnt && d2 < 120 * 120 && nn < 32 && visScale > 0.3 && !this._ngLit.has(v)) {
        const nc = NEON_COLOURS[v.custom.neon];
        if (nc && (nc.hex != null || nc.rainbow)) {
          this._sm.makeScale(def.L * 1.5, 1, def.W * 1.75).premultiply(this._g);
          this._sm.elements[13] += 0.05;
          this.neons.setMatrixAt(nn, this._sm);
          this._c.setHex(nc.hex ?? 0xff00ff);
          const na = this.iNeon.array;
          na[nn * 4] = this._c.r; na[nn * 4 + 1] = this._c.g; na[nn * 4 + 2] = this._c.b; na[nn * 4 + 3] = nc.rainbow ? 1 : 0;
          nn++;
        }
      }
      // Custom 3D UK Number Plates (v0.77/v0.80): exact bumper anchor placement on every car
      if ((v.custom?.plateText || v.custom?.plateStyle > 0) && def.wheels !== 2 && !v.burnt && !v.camInside && d2 < 85 * 85 && visScale > 0.4) {
        this._placeCustomPlate(v, def, this._m);
      }
      // Custom 3D Rear Spoilers / GT Wings (v0.80)
      if ((v.custom?.spoiler > 0 || v.custom?.kit > 0) && def.wheels !== 2 && !v.burnt && !v.camInside && d2 < 100 * 100 && visScale > 0.4) {
        this._placeCustomSpoiler(v, def, this._m);
      }
      // Custom Stance / Ride Height offset (v0.80): Street Drop, Slammed, or Off-Road Lift
      const stDy = v.custom?.stance > 0 ? (STANCE_MODES[v.custom.stance]?.dy || 0) : 0;
      if (stDy) this._m.elements[13] += stDy;
      // (v1.1.4) a dirt bike with its own model (glbBikes.js) up close: its shadow here, the bike there; the rider was
      // placed above. Further off (or until it has loaded) the instanced stand-in in its colour
      if (v.skin && (mk === 'dirtbike' || mk === 'motorcycle') && d2 < 120 * 120 && !v.burnt && this.bikes?.place(v, this._m)) {
        if (sn < 400) { this._sm.makeScale(def.L * cL, 1, def.W * cW).premultiply(this._g); this._sm.elements[13] += 0.014; this.shadows.setMatrixAt(sn++, this._sm); }
        continue;
      } else if (v.skin) this.bikes?.hide(v);
      if (def.prop) {   // (v0.93) a supplied model (the backhoe): its shadow here, the model in propVehicles.js
        if (d2 < 90 * 90 && sn < 400) { this._sm.makeScale(def.L * cL, 1, def.W * cW).premultiply(this._g); this._sm.elements[13] += 0.014; this.shadows.setMatrixAt(sn++, this._sm); }
        this.props?.place(v, this._m);
        continue;
      }
      if (def.glb) {
        // hand-made models: contact shadow and headlight pool here, the car itself in heroCars.js
        if (d2 < 90 * 90 && sn < 400) { this._sm.makeScale(def.L * cL, 1, def.W * cW).premultiply(this._g); this._sm.elements[13] += 0.014; this.shadows.setMatrixAt(sn++, this._sm); }
        this.heroCars?.place(v, this._g, this._m, d2);
        continue;
      }
      // Ground-flush contact shadow for every car (including vehicles with active interior cabins)
      if (d2 < 95 * 95 && sn < 400 && visScale > 0.3) {
        this._sm.makeScale(def.L * cL, 1, def.W * cW).premultiply(this._g);
        this._sm.elements[13] += 0.014;
        this.shadows.setMatrixAt(sn++, this._sm);
      }
      if (!v.hasCabin) {
      C[mk]++;
      if (!isFar && inShadowBox) hasShadow[mk] = true;
      mesh.setMatrixAt(i, this._m);
      this._c.setHex(v.paint).toArray(mesh.geometry.attributes.iPaint.array, i * 3);
      const dmg = v.dmg, dga = mesh.geometry.attributes.iDmg.array;
      if (dmg) { dga[i * 4] = dmg[0]; dga[i * 4 + 1] = dmg[1]; dga[i * 4 + 2] = dmg[2]; dga[i * 4 + 3] = dmg[3]; } else dga.fill(0, i * 4, i * 4 + 4);
      const st = mesh.geometry.attributes.iState;
      const flags = (v.brake ? 1 : 0) | (v.reversing ? 2 : 0) | (v.ind === 1 ? 4 : 0) | (v.ind === 2 ? 8 : 0) | (v.hazard || v.alarmT > 0 ? 16 : 0) | (v.burnt ? 32 : 0) | (v.burning ? 64 : 0) | (v.camInside ? 128 : 0) | (v.player && v.windowSide ? (v.windowSide>0 ? 256 : 512) : 0);
      // (one slot a car a frame: the body kit, drawn above, and the wheels below read the same one)
      if (v.custom && v._csF !== this.frameNo) { v._cs = registerCustomSlot(v); v._csF = this.frameNo; }
      const custSlot = v.custom ? v._cs || 0 : 0;
      st.array[i * 4] = flags; st.array[i * 4 + 1] = v.fullBeam && v.lights ? 1.35 : v.lights ? 1 : 0; st.array[i * 4 + 2] = (v.siren || v.lightsOnly ? 1 : 0) + custSlot * 2; st.array[i * 4 + 3] = v.heading;
      }
      // wheels: two, on the centreline, for a moped or scooter (adaptive distance culling)
      if (d2 < (isFar ? wheelFar2 : wheelNear2) && visScale > 0.35 && wn < 1496) {
        // (each model's wheel style and positions worked out once, not as fresh arrays for every car every frame)
        const W = WHEELS[mk] ||= wheelsOf(mk, def), r = def.wr, posts = W.posts, tyre = def.tyre || 0.22, spin = v.spin || 0, iw = this.iWheel.array;
        // (v1.2.6) the car's customisation slot rides along, for body-colour rims and the lip's finish (carModel.js)
        if (v.custom && v._csF !== this.frameNo) { v._cs = registerCustomSlot(v); v._csF = this.frameNo; }
        const wPaintCode = (v.custom?.wheel || 0) * 4 + (v.custom ? (v._cs || 0) * 1024 : 0);
        const rs = v.custom?.rimStyle > 0 ? RIM_STYLES[v.custom.rimStyle] : null;
        const rimR = rs && rs.rim > 0 ? rs.rim : W.sty[0];
        const rimDesign = rs && rs.design >= 0 ? rs.design : W.sty[1];
        // (v1.7.19) an F1 car's wheels: the rears wider than the fronts, and a motion blur that grows with the wheel's speed
        const blur = def.f1Wheels ? Math.min(0.9, Math.max(0, (Math.abs(v.sp ?? v.v ?? 0) / r - 6) / 40)) : 0;
        for (let k = 0; k < posts.length; k += 3) {
          if (v.lostW && (v.lostW >> (k / 3)) & 1) continue;   // (v1.2.3 blown off: vehicleFire.js wheelsOff)
          const wx = posts[k], wz = posts[k + 1], steer = posts[k + 2];
          iw[wn * 4] = rimR; iw[wn * 4 + 1] = rimDesign; iw[wn * 4 + 2] = spin; iw[wn * 4 + 3] = (v.burnt ? 2 : W.sty[3]) + wPaintCode + blur;
          this._w.makeRotationZ(-(v.spin || 0));
          const sa = v.player ? v.steer : v.steerVis;
          if (steer && sa) this._w.premultiply(this._steer.makeRotationY(-sa));
          this._w.scale(this._v.set(r, r, def.tyreR && !steer ? def.tyreR : tyre)).setPosition(wx, r, wz);
          this.wheels.setMatrixAt(wn++, this._w.premultiply(this._g));
        }
      }
    }
    for (const k in this.riders) {
      const riders = this.riders[k];
      riders.visible = riders.count > 0;
      riders.castShadow = this.shadowsOn && !!riderShadow[k];
      if (riders.visible) riders.instanceMatrix.needsUpdate = true;
    }
    for (const riders of this.legs) { riders.visible = riders.count > 0; if (riders.visible) riders.instanceMatrix.needsUpdate = true; }
    this.feet.visible = this.feet.count > 0; if (this.feet.visible) this.feet.instanceMatrix.needsUpdate = true;
    this.heroCars?.finish();
    this.cockpit?.finish();
    // (v1.4.8) three.js builds an instanced mesh's shader for that mesh alone (its uuid is in the cache key), on the frame
    // it's first drawn: a car model loaded after the warm-up (warmup, app.js), or its far body, was built the moment
    // the first one came into view (50-110 ms on a desktop). Each one not drawn yet is drawn once, one a frame, as a
    // single car shrunk to nothing (no triangle has any area: nothing on screen or in the shadows), so it's built then
    const primed = this._primed ||= new WeakSet();
    let prime = 1;
    for (const k in MODELS) {
      if (!this.meshes[k]) continue;
      this.meshes[k].castShadow = this.shadowsOn && !!hasShadow[k];
      commit(this.meshes[k], counts[k]);
      if (this.far[k] !== this.meshes[k]) commit(this.far[k], countsFar[k]);
      for (let j = 0; j < 2; j++) {
        const m = j ? this.far[k] : this.meshes[k];
        if (!m || (j && m === this.meshes[k]) || primed.has(m)) continue;
        if (m.count) { primed.add(m); continue; }
        if (!prime) continue;
        prime--; primed.add(m);
        m.instanceMatrix.array.fill(0, 0, 16); commit(m, 1);
        if (!j) m.castShadow = this.shadowsOn;
      }
    }
    this.wheels.count = wn; this.wheels.visible = wn > 0;
    if (wn) {
      this.wheels.instanceMatrix.clearUpdateRanges(); this.wheels.instanceMatrix.addUpdateRange(0, wn * 16); this.wheels.instanceMatrix.needsUpdate = true;
      this.iWheel.clearUpdateRanges(); this.iWheel.addUpdateRange(0, wn * 4); this.iWheel.needsUpdate = true;
    }
    this.shadows.count = sn; this.shadows.visible = sn > 0;
    if (sn) { this.shadows.instanceMatrix.clearUpdateRanges(); this.shadows.instanceMatrix.addUpdateRange(0, sn * 16); this.shadows.instanceMatrix.needsUpdate = true; }
    this.neons.count = nn; this.neons.visible = nn > 0;

    if (nn) {
      this.neons.instanceMatrix.clearUpdateRanges(); this.neons.instanceMatrix.addUpdateRange(0, nn * 16); this.neons.instanceMatrix.needsUpdate = true;
      this.iNeon.clearUpdateRanges(); this.iNeon.addUpdateRange(0, nn * 4); this.iNeon.needsUpdate = true;
    }
  }
  // the neon light pool's matrix: centred under the car's body, on a plane through the ground beneath its four
  // corners (falls back to the car's own ground pose when the ground isn't loaded there)
  _neonGround(v, def, out) {
    const c = Math.cos(v.heading), sn = Math.sin(v.heading), L = def.L * 0.5, W = def.W * 0.5;
    const cx = v.x, cz = v.z, T = this.tiles, ref = v.y + 0.5;   // (the model's origin is the body's centre)
    const at = (lx, lz) => T?.ground?.(cx + c * lx - sn * lz, cz + sn * lx + c * lz, ref);
    const hf = at(L, 0), hb = at(-L, 0), hl = at(0, -W), hr = at(0, W);
    this._q.setFromEuler(this._e.set(0, -v.heading, 0, 'YXZ'));
    if ([hf, hb, hl, hr].every(h => Number.isFinite(h) && Math.abs(h - v.y) < 1.2)) {
      // the plane's pitch and roll, and its height at the centre
      this._e.set(Math.atan2(hl - hr, def.W), -v.heading, Math.atan2(hf - hb, def.L), 'YXZ');   // (a +x roll lowers the +z side)
      this._q.setFromEuler(this._e);
      out.compose(this._v.set(cx, (hf + hb + hl + hr) / 4 + 0.035, cz), this._q, this._s.set(def.L * 1.22, 1, def.W * 1.4));
    } else {
      out.makeScale(def.L * 1.22, 1, def.W * 1.4).premultiply(this._g); out.elements[13] += 0.035;
    }
    return out;
  }

  _placeCustomPlate(v, def, bodyM) {
    const key = `${v.custom.plateText || ''}|${v.custom.plateStyle || 0}`;
    let pe = this.plateEntries.get(v.id);
    if (!pe || pe.key !== key) {
      if (pe) {
        this.plateGroup.remove(pe.grp);
        pe.fMat.map?.dispose?.(); pe.fMat.dispose();
        pe.rMat.map?.dispose?.(); pe.rMat.dispose();
      }
      const fTex = makePlateTexture(v.custom.plateText, v.custom.plateStyle || 0, false);
      const rTex = makePlateTexture(v.custom.plateText, v.custom.plateStyle || 0, true);
      if (!fTex || !rTex) return;
      const fMat = new THREE.MeshBasicNodeMaterial({ map: fTex });
      const rMat = new THREE.MeshBasicNodeMaterial({ map: rTex });
      const grp = new THREE.Group();
      grp.matrixAutoUpdate = false;
      const fMesh = new THREE.Mesh(this.plateGeo, fMat);
      fMesh.rotation.y = Math.PI / 2;
      const rMesh = new THREE.Mesh(this.plateGeo, rMat);
      rMesh.rotation.y = -Math.PI / 2;
      grp.add(fMesh, rMesh);
      this.plateGroup.add(markDynamic(grp));
      pe = { key, grp, fMesh, rMesh, fMat, rMat };
      this.plateEntries.set(v.id, pe);
    }
    if (!def.kitFit && def.glb) def.kitFit = this.heroCars?.kitFit?.(v.model) || undefined;   // (a hand-made model, once it's loaded)
    const anc = plateAnchors(def, v.model);
    const stDy = v.custom?.stance > 0 ? (STANCE_MODES[v.custom.stance]?.dy || 0) : 0;
    pe.fMesh.position.set(anc.fx, anc.fy, 0);
    pe.rMesh.position.set(anc.rx, anc.ry, 0);
    // (v0.99) leaning with the face it's on: the plate's normal tipped up (or down) by the face's own rake
    pe.fMesh.rotation.set(0, Math.PI / 2, anc.ft || 0, 'ZYX');
    pe.rMesh.rotation.set(0, -Math.PI / 2, -(anc.rt || 0), 'ZYX');
    pe.grp.matrix.copy(bodyM);
    if (stDy) pe.grp.matrix.elements[13] += stDy;
    pe.grp.visible = true;
  }
  // spoilers and body kits (v0.89), fitted to the car's own measured body (bodyKits.js); one cached geometry per
  // model, spoiler and kit. (v1.2.6) the aero and body parts are sprayed in the car's own paint (its colour, finish,
  // pearl and two-tone, the same shader as the body, kitPaintMaterial) or carbon, black or the two-tone colour
  // (carCustom.KIT_PAINTS); the trim stays satin black
  _placeCustomSpoiler(v, def, bodyM) {
    const spoiler = v.custom.spoiler | 0, kit = v.custom.kit | 0, kp = v.custom.kitPaint | 0;
    // (a hand-made model is measured from its own body once it has loaded, heroCars.js)
    if (!def.kitFit && def.glb) def.kitFit = this.heroCars?.kitFit?.(v.model) || null;
    const fit = def.kitFit; if (!fit) return;
    const key = `${v.model}|${spoiler}|${kit}`;
    this._kitGeo ||= new Map();
    let geo = this._kitGeo.get(key);
    if (!geo) { geo = buildKit(fit, spoiler, kit, v.model); this._kitGeo.set(key, geo); }
    let se = this.spoilerEntries.get(v.id);
    if (!se || se.key !== key || se.kp !== kp) {
      if (se) { this.spoilerGroup.remove(se.grp); se.paintMat?.dispose(); }
      const grp = new THREE.Group();
      grp.matrixAutoUpdate = false;
      const paintMat = kp === 0 || kp === 1 || kp === 4 ? kitPaintMaterial(fit, kp === 4) : null;
      const aeroMat = kp === 0 || kp === 4 ? paintMat : kp === 3 ? this.kitBlackMat : this.kitCarbonMat;
      const bodyMat = kp === 2 ? this.kitCarbonMat : kp === 3 ? this.kitBlackMat : paintMat;
      for (const [g, m] of [[geo.aero, aeroMat], [geo.body, bodyMat], [geo.trim, this.kitTrimMat]]) {
        if (!g) continue;
        const mesh = new THREE.Mesh(g, m); mesh.castShadow = true; grp.add(mesh);
      }
      this.spoilerGroup.add(markDynamic(grp));
      se = { key, kp, grp, paintMat };
      this.spoilerEntries.set(v.id, se);
    }
    if (se.paintMat) {
      const u = se.paintMat.userData;
      if (v._csF !== this.frameNo) { v._cs = registerCustomSlot(v); v._csF = this.frameNo; }
      u.slot.value = v._cs || 0;
      u.paint.value.setHex(v.paint ?? 0xe8e8e8);
    }
    const stDy = v.custom?.stance > 0 ? (STANCE_MODES[v.custom.stance]?.dy || 0) : 0;
    se.grp.matrix.copy(bodyM);
    if (stDy) se.grp.matrix.elements[13] += stDy;
    se.grp.visible = true;
  }
}
// (v1.2.6) a body kit sprayed to match its car: the car body's own paint nodes (carCustom.customBodyNodes) over the
// kit's parts, which are built in the same frame as the body, so a two-tone split or a fade runs on across them
function kitPaintMaterial(fit, secondary) {
  const m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.35, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
  const slot = uniform(0), paint = uniform(new THREE.Color(0xe8e8e8));
  const roof = Math.max(0.9, fit.roofY || 1.4), cu = customBodyNodes(slot, positionGeometry, normalWorld, float(roof * 0.68), float(roof), float(fit.half || 0.9), float((fit.L || 4.4) / 2), float((fit.sill || 0.25) + 0.04));
  const base = secondary ? cu.secCol : cu.mixPaint(paint);
  const col = mix(base, cu.pearlCol, cu.pearlFactor);
  m.colorNode = col;
  m.roughnessNode = mix(float(0.38), cu.rough, cu.isCust);
  m.metalnessNode = mix(float(0.26), cu.metal, cu.isCust);
  m.clearcoatNode = mix(float(0.5), cu.coat, cu.isCust);
  m.clearcoatRoughnessNode = mix(float(0.17), cu.coatRough, cu.isCust);
  m.emissiveNode = lightPool(positionWorld).mul(col);
  m.userData = { slot, paint };
  return m;
}
// gloss carbon fibre: a 2x2 twill weave from the part's own coordinates, under clear lacquer
function kitCarbonMaterial() {
  const m = new THREE.MeshPhysicalNodeMaterial({ roughness: 0.32, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, side: THREE.DoubleSide });
  const p = positionGeometry, wu = p.x.add(p.y).add(p.z.mul(0.5)).mul(55), wv = p.x.sub(p.y).add(p.z).mul(55);
  const weave = step(0.5, abs(fract(wu.mul(0.5)).sub(fract(wv.mul(0.5))))).mul(0.55).add(fract(wu).mul(0.25)).add(0.2);
  const col = mix(vec3(0.008, 0.009, 0.011), vec3(0.06, 0.064, 0.072), weave);
  m.colorNode = col;
  m.emissiveNode = lightPool(positionWorld).mul(col);
  return m;
}
// an instanced model's count and the ranges of its per-car attributes to upload (empty ones cost a draw call: hidden)
function commit(m, n) {
  m.count = n; m.visible = n > 0;
  if (!n) return;
  const A = m.geometry.attributes;
  for (const attr of [m.instanceMatrix, A.iPaint, A.iState, A.iDmg]) { attr.clearUpdateRanges(); attr.addUpdateRange(0, n * attr.itemSize); attr.needsUpdate = true; }
}
// wheel style [rim, kind, (spin), caliper] and positions [x, z, steers] x n for a model
const WHEELS = {};
// (v1.2.3) where a vehicle's wheels are, in its own frame: [along, across, steers] for each (vehicleFire.js)
export function wheelPosts(v) { return (WHEELS[v.model] ||= wheelsOf(v.model, v.def)).posts; }
function wheelsOf(mk, def) {
  const sp = CAR_SPECS[mk], hw = def.track ? def.track / 2 + 0.06 : def.W / 2 - 0.105 + (sp?.flare || 0) * 0.8, a = def.wb / 2, o = def.wx || 0;
  const sty = def.f1Wheels ? [0.64, F1_DESIGN, 0, 0] : def.prof === 'cycle' ? [.91, 4, 0, 0] : mk === 'dirtbike' ? [.77, 4, 0, 0] : mk === 'motorcycle' ? [.72, 1, 0, 1] : sp ? [sp.rim || 0.66, sp.wheel || 0, 0, sp.caliper ? 1 : 0] : [0.62, 2, 0, 0];
  const posts = def.wheels === 2 ? [a + o, 0, 1, -a + o, 0, 0] : [a + o, hw, 1, a + o, -hw, 1, -a + o, hw, 0, -a + o, -hw, 0];
  return { sty, posts };
}
// unit quad on the ground (x along the car, z across); opacity: a soft rounded rectangle, darkest under the tyres
function contactGeometry() { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }
// (v0.66) the quad is the car's own length and a touch over its width, and the shadow a soft oval (a power-2.6
// superellipse, fading from its middle) instead of a power-6 rounded box half a metre wider than the car, whose
// square dark ends showed past the bumpers; the tyres' darker contact patches under the four corners stay
const SHADOW_L = 1.04, SHADOW_W = 1.08, SHADOW_L_REAL = 0.9, SHADOW_W_REAL = 0.8;
function contactMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
  const p = positionGeometry, q = vec2(abs(p.x).mul(2), abs(p.z).mul(2));
  const d = q.x.pow(2.8).add(q.y.pow(2.8)).pow(1 / 2.8);
  const body = smoothstep(1.0, 0.34, d);
  const core = smoothstep(0.84, 0.16, d);
  const tyres = smoothstep(0.14, 0.0, length(vec2(abs(p.x).sub(0.32).mul(2.3), abs(p.z).sub(0.39).mul(3.1))));
  m.colorNode = vec3(0, 0, 0);
  m.opacityNode = body.mul(0.46).add(core.mul(0.28)).add(tyres.mul(0.34)).min(0.86).mul(float(1).sub(U.night.mul(0.42)));
  return m;
}
export const PAINTS = [
  0xf4f5f0, 0x16171a, 0x9a9da0, 0x3a3d42, 0x6e7378, 0xa8161e, 0x154496, 0x145233,
  0xb8b3a6, 0x4a2f22, 0xc8cdd4, 0x10254a, 0x5b6770, 0xd4d0c8, 0x7a1f2e, 0x2f2f33,
  0x0a6c7a, 0x9e5428, 0x3a145c, 0xcfb997,
];
