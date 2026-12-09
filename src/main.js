// Run the County (formerly Green County) · Berkshire sandbox bootstrap.
import * as THREE from 'three/webgpu';
import { fog, vec3, float, positionWorld, cameraPosition, length, exp, max, dot, pow, mix, normalize, smoothstep, uniform, select } from 'three/tsl';
import { asyncPipelines } from './threePatches.js';
import { fetchContainer } from './data.js';
import { Network } from './network.js';
import { repairGaps, alignRoads } from './roadProfile.js';
import { cleanSignals, motorwayLayout, kerbBusStops, applyStops, barriers, applyWidths } from './roadDetail.js';
import { Tiles } from './tiles.js';
import { Trains } from './trains.js';
import { Stations } from './stations.js';
import { U, lightPos, lightCol, NL } from './env.js';
import { createSky } from './sky.js';
import { World } from './weather.js';
import { SignAtlas, signFar } from './signs.js';
import { markFar, propFar } from './materials.js';
import { createPost, createIBL } from './post.js';
import { createGrass } from './grass.js';
import { createSkyBake } from './skybake.js';
import { loadSurfaces } from './surfaces.js';
import { deviceProfile, presets, preferenceKey, qualityFor } from './graphics.js';
import { budgetFor, outputRatio } from './perf.js';
import { loadLab } from './gfxLab.js';
import { TwoLevelShadowNode, DYN_LAYER } from './sunShadow.js';
import { treeFar } from './vegetation.js';
import { IslandModel, IslandOcean, PAD_SITES, COASTAL_BEACHES } from './island.js';
import { clipToIsland } from './coastClip.js';
import { connectCoast } from './coastRoads.js';

const Q = new URLSearchParams(location.search);
// Instanced meshes marked userData.attrInstancing take their instance matrices as vertex attributes rather than a
// uniform array: three.js picks the array whenever it fits the uniform limit, writing its name (with the node's own
// id) and length into the shader, so no two such meshes ever share a shader or pipeline, and it uploads the whole array
// every frame. The streamed tiles' trees, bushes and lamps (tiles.js) need neither: a limit of 0 sends them down the
// attribute path, the same shader for every tile, the matrices sent only when they change.
{
  const P = THREE.NodeBuilder.prototype, limit = P.getUniformBufferLimit;
  P.getUniformBufferLimit = function () { return this.object?.isInstancedMesh && this.object.userData?.attrInstancing ? 0 : limit.call(this); };
}
import { loading } from './loading.js';
import { ensureWorldPack } from './worldPack.js';

export async function boot(extra = {}) {
  loading.set(0.04, 'Loading Run the County…');
  await ensureWorldPack();   // (v1.7.14: the Android app's first launch downloads the map)
  const surfaces = loadSurfaces().catch(e => console.warn('surface textures', e));
  const manifest = await (await fetch('world/manifest.json')).json();
  // roads: rejoin dropped motorway spans, then align bridges, flyovers and their approaches (roadProfile.js)
  const json = url => fetch(url).then(r => r.ok ? r.json() : null).catch(() => null);
  const [netData, rail, stops, widths, coastEdges] = await Promise.all([
    fetchContainer('world/network.bin'), json('world/rail.json'), json('world/stops.json'), json('world/widths.json'), json('world/coast_edges.json'),
  ]);
  loading.set(0.16, 'Laying out the roads, bridges and coastline…');
  const addedBridges = repairGaps(netData);
  cleanSignals(netData);
  const net = new Network(netData);
  net.addedBridges = addedBridges;
  alignRoads(net, rail);
  motorwayLayout(net); kerbBusStops(net); applyStops(net, stops); barriers(net); applyWidths(net, widths);
  const island = new IslandModel(manifest, coastEdges);
  clipToIsland(net, island);
  connectCoast(net,island,PAD_SITES,COASTAL_BEACHES);   // (the resorts' and the harbours' roads)
  // ---------------------------------------------------------------- renderer
  const wantWebGL = Q.get('backend') === 'webgl';
  let forceWebGL = wantWebGL || !navigator.gpu;
  let gpuPowerPref = 'high-performance';
  if (!forceWebGL && navigator.gpu) {
    try {
      let ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!ad) {
        ad = await navigator.gpu.requestAdapter();
        gpuPowerPref = undefined;
      }
      if (!ad) {
        forceWebGL = true;
        try { localStorage.setItem('greenCounty.gpuFail', 'WebGPU adapter unavailable in Android WebView'); } catch {}
      }
    } catch (e) {
      forceWebGL = true;
      try { localStorage.setItem('greenCounty.gpuFail', 'WebGPU adapter error: ' + String(e?.message || e).slice(0, 160)); } catch {}
    }
  } else if (!wantWebGL && !navigator.gpu) {
    try { localStorage.setItem('greenCounty.gpuFail', 'navigator.gpu missing — update Android System WebView'); } catch {}
  }
  let saved;
  try { saved = localStorage.getItem(preferenceKey); } catch {}
  const requested = Q.get('quality'), choice = presets.includes(requested) ? requested : presets.includes(saved) ? saved : (typeof __DEFAULT_QUALITY__ === 'string' ? __DEFAULT_QUALITY__ : 'auto');
  const device = deviceProfile(), touch = matchMedia('(pointer:coarse)').matches;
  const quality = qualityFor(choice,device,touch);
  const budget = budgetFor(quality);   // explicit low / medium / high budgets (perf.js)
  const lab = loadLab(Q);   // the graphics lab's A/B switches (gfxLab.js)
  // with post-processing on, the scene renders into an offscreen pass and FXAA smooths edges, so canvas MSAA is wasted
  const msaa = budget.antialias && (!budget.post || Q.get('post') === '0');
  loading.set(0.24, 'Starting the graphics…');
  // (?gputime=1: GPU timestamp queries, for the race benchmark's per-frame GPU time where the device offers them)
  const renderer = new THREE.WebGPURenderer({ antialias: msaa, forceWebGL, ...(gpuPowerPref ? { powerPreference: gpuPowerPref } : {}), trackTimestamp: Q.get('gputime') === '1' });
  await renderer.init();
  asyncPipelines(renderer);   // (v1.4.3 threePatches.js: new pipelines built off the frame: a rocket into a car no longer freezes a phone)
  // (v0.99) an instanced mesh with no instances (an empty pool: no cones out, no shells on the floor) costs a whole
  // draw call to draw nothing: its uniforms uploaded, its pipeline bound, in every pass. Left out of the lists here.
  { const proj = renderer._projectObject;
    // and a see-through, two-sided effect (a marker's ring, a beam, a glow card, a sign's glass) is drawn twice by
    // three, back faces then front, to sort a closed shape against itself: an unlit or additive one is flat or
    // order-free, so once is the same picture for half the draws
    const fx = m => m && m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass && (m.isMeshBasicMaterial || m.blending === THREE.AdditiveBlending);
    if (typeof proj === 'function') renderer._projectObject = function (o, ...a) {
      if (o.isInstancedMesh && o.count === 0 && !o.children.length) return;
      const m = o.material; if (m && !m._sp1) { m._sp1 = 1; if (fx(m)) m.forceSinglePass = true; }
      return proj.call(this, o, ...a);
    }; }
  // WebGPU's own errors: a pipeline or a pass the device rejects draws nothing (a black or frozen screen, not an
  // exception), and a lost device draws nothing at all. Each is kept (window.__gpuLog, shown in Dev → Quick); a lost
  // device, or three errors inside ten seconds, sends the game to WebGL2 for this release (app.js) rather than leave it
  // blank.
  if (renderer.backend.isWebGPUBackend && renderer.backend.device) {
    try { localStorage.removeItem('greenCounty.gpuFail'); } catch {}
    const dev = renderer.backend.device, log = window.__gpuLog = [];
    dev.addEventListener('uncapturederror', e => {
      const m = String(e.error?.message || e.error).replace(/\s+/g, ' ').slice(0, 300), now = performance.now();
      log.push({ t: now, m }); if (log.length > 20) log.shift();
      console.error('WebGPU error: ' + m);
      if (log.filter(x => now - x.t < 10000).length >= 3) window.__gpuFallback?.('WebGPU errors: ' + m);
    });
    dev.lost.then(i => { const m = 'device lost (' + i.reason + '): ' + String(i.message).slice(0, 200); log.push({ t: performance.now(), m }); if (i.reason !== 'destroyed') window.__gpuFallback?.(m); });
  }
  loading.set(0.3, 'Loading surfaces and textures…');
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
  // with FSR the canvas runs at device resolution (capped) and only the 3D scene is rendered smaller
  const fsrOn = budget.fsr && budget.post && Q.get('post') !== '0' && Q.get('fsr') !== '0';
  // the output resolution of the preset (720p / 1080p / 1440p on the screen's short side): with FSR the canvas runs at
  // it and the scene below it; without, the canvas pixel ratio moves between three quarters of it and it
  const outPr = outputRatio(budget);
  // (without FSR the canvas itself would have to be resized to change resolution, a hitch every time: it stays put)
  budget.outPr = outPr; budget.pixelRatio = [outPr, outPr, outPr];
  renderer.setPixelRatio(fsrOn ? outPr : budget.pixelRatio[1]);
  renderer.setSize(innerWidth, innerHeight);
  // AgX: filmic highlight roll-off without ACES's hue shifts and over-saturation (?tm=aces to compare)
  renderer.toneMapping = Q.get('tm') === 'aces' ? THREE.ACESFilmicToneMapping : THREE.AgXToneMapping;
  renderer.shadowMap.enabled = budget.shadow.size > 0 && Q.get('shadows') !== '0';
  // (v0.89) soft-filtered: hard PCF on a phone-sized map drew stair-stepped shadows across the cars' bodywork
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.prepend(renderer.domElement);
  renderer.domElement.id = 'view';
  const scene = new THREE.Scene();
  // aerial perspective: squared-exponential distance fog, thinner with height above the viewer,
  // warmed by sunlight scattered forward around the sun's direction
  const fogEdge = uniform(1);
  {
    const rel = positionWorld.sub(cameraPosition), d = length(rel), v = rel.div(d.max(0.01));
    const hAtt = exp(max(positionWorld.y.sub(cameraPosition.y).add(3), 0).mul(-0.006));
    // (v0.91) the haze lives near the ground (a 300 m scale height above U.fogBase): along the ray the air is averaged
    // between the camera's height and the point's, so from a drone high up the land below is seen through thin, clear
    // air and only the far horizon fades, instead of the whole view being veiled as if at street level
    const B = 1 / 300, hc = max(cameraPosition.y.sub(U.fogBase), 0), hp = max(positionWorld.y.sub(U.fogBase), 0);
    const dh = hp.sub(hc), flat = dh.abs().lessThan(0.5);
    const avg = exp(hc.mul(-B)).sub(exp(hp.mul(-B))).div(select(flat, float(1), dh.mul(B)));
    const thin = select(flat, exp(hc.mul(-B)), avg).clamp(0, 1);
    const dd = U.fogDensity.mul(d);
    // and the edge of the streamed world (budget.r1) fades into the haze over its last third, as in GTA: what's
    // further out isn't loaded at all
    // (fogEdge 0: a drone high up sees the far terrain beyond the streamed tiles instead, droneSky.js)
    const R1 = Number(Q.get('r1')) || budget.r1, edge = smoothstep(R1 * 0.58, R1 * 0.95, d).mul(0.94).mul(hAtt.mul(0.5).add(0.5)).mul(fogEdge);
    const f = max(float(1).sub(exp(dd.mul(dd).mul(hAtt.min(thin.mul(1.4))).negate())), edge);
    const scatter = pow(max(dot(v, normalize(U.sunDir)), 0), 6).mul(float(1).sub(U.cover.mul(0.7))).mul(float(1).sub(U.night));
    const col = mix(vec3(U.fogCol), vec3(U.sunCol).mul(0.9).add(vec3(U.fogCol).mul(0.4)), scatter.mul(0.6));
    // (v1.6.2) under the water (underwater.js): a thick sea-green haze over the distance, and over depth too, as the
    // light's come down through the water to reach things deeper (U.uw switches it, so nothing's built again)
    const uwD = d.mul(U.uwDen).add(max(U.uwTop.sub(positionWorld.y), 0).mul(U.uwDen.mul(0.5)));
    const uwF = max(float(1).sub(exp(uwD.negate())), smoothstep(100, 140, d));   // (all of it by the veil's 150 m: underwater.js)
    scene.fogNode = fog(mix(col, vec3(U.uwCol), U.uw), mix(f, uwF, U.uw));
  }
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.4, 2600);
  const sky = createSky(budget.cloudSteps);
  sky.scale.setScalar(0.45);
  scene.add(sky);
  const hemi = new THREE.HemisphereLight(0xcbe2ff, 0x45503a, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = renderer.shadowMap.enabled;
  // shadow distance and resolution are capped per preset
  const S = budget.shadow.size || 512, E = budget.shadow.extent || 60;
  sun.shadow.mapSize.set(S, S);
  const sc = sun.shadow.camera; sc.left = -E; sc.right = E; sc.top = E; sc.bottom = -E; sc.near = 10; sc.far = budget.shadow.far || 450;
  // normal offset of about two shadow texels (it was 0.6 m: shadows started a hand's breadth from feet and wheels,
  // and nothing shorter than 60 cm cast one; with the map snapped to its texels, two texels show no acne)
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = Math.max(0.05, (2 * E / S) * 0.9);
  scene.add(hemi, sun, sun.target);
  // (v1.0, the graphics lab's 'cascades') a second, wider and cached sun shadow map (sunShadow.js); not on Low
  // (v1.7.5) and the moving things (cars, people) in a third map of their own, drawn every frame, so the buildings' and
  // trees' maps are only drawn when their box steps (sunShadow.js); ?dynshadow=0 or the graphics lab's 'dynShadow' off
  // for the old way. With it, Balanced's traffic casts shadows again (it was off to spare the every-frame near map)
  const dynOn = lab.dynShadow !== false && Q.get('dynshadow') !== '0';
  const levels = sun.castShadow && quality !== 'low' && lab.cascades !== false && Q.get('cascades') !== '0'
    ? new TwoLevelShadowNode(sun, { nearExtent: E, farExtent: E * 3, farSize: S, dyn: dynOn ? { size: S } : null }) : null;
  if (levels) { sun.shadow.shadowNode = levels; levels.attach(scene); }
  if (levels?.dyn && quality === 'balanced' && Q.get('trafficshadow') !== '0') budget.shadow.traffic = true;
  camera.layers.enable(DYN_LAYER);   // (the moving things are drawn on their own layer: sunShadow.js markDynamic)
  // ---------------------------------------------------------------- world
  // station platforms: the tile worker cuts the ground under them down to the track (stations.js)
  const platforms = rail ? new Stations({ trains: Object.assign(new Trains(null).setup(rail), { ready: true }) }).footprints() : [];
  const tiles = new Tiles(scene, manifest, net, {
    renderer, platforms, railLines: (rail?.lines || []).map(L => ({ p: L.p, off: L.off })), island,
    shadows: renderer.shadowMap.enabled, r0: Number(Q.get('r0')) || budget.r0, r1: Number(Q.get('r1')) || budget.r1,
    workers: Math.min(3, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)),
  });
  tiles.signAtlas = new SignAtlas();
  tiles.budget = budget;   // bush density per quality (tiles.addBushes)
  treeFar.value = budget.treeDist;   // trees fade out short of where perf.js stops drawing them (vegetation.js)
  markFar.value = budget.markDist;   // road markings dissolve smoothly before tile cutoff
  propFar.value = Math.max(budget.signDist, 140);   // street props dissolve smoothly at distance
  signFar.value = budget.signDist;   // shop signs dissolve smoothly before cutoff
  const world = new World(extra.weather);
  const G = { THREE, renderer, scene, camera, net, tiles, island, world, manifest, sun, hemi, sky, backend, quality, choice, device, touch, budget, lab, Q, U, lightPos, lightCol, NL, rail, fogEdge, frame: 0 };
  window.GC = G;
  if (Q.has('dbg')) { G.TSL = await import('three/tsl'); G.SURF = await import('./surfaces.js'); }
  await surfaces;
  loading.set(0.38, 'Building the sky, ocean and streets…');
  G.ocean = new IslandOcean(G);
  G.U = U;   // (the shared uniforms, for modules that run under node tests too: specialAbility.js)
  G.post = createPost(G);
  G.ibl = createIBL(G);
  G.grass = createGrass(G);
  G.skyBake = createSkyBake(G);
  const _moonCol = new THREE.Color(0.6, 0.68, 0.9), _hemiTint = new THREE.Color(0.78, 0.86, 0.96);
  G.updateLighting = () => {
    sun.intensity = 4.8 * world.sunIntensity + 0.14 * U.night.value;   // AgX rolls off highlights, so daylight runs bright, sunny and crisp
    sun.color.copy(U.sunCol.value).lerp(_moonCol, U.night.value);
    hemi.intensity = (0.30 + world.skyIntensity * 1.18) * (G.ibl ? 0.38 + U.night.value * 0.62 : 1) + U.flash.value * 1.4;   // (a lightning flash lights everything)
    if (G.ibl) { scene.environmentIntensity = 0.34 + world.skyIntensity * 0.58; G.ibl.groundLum.value = 0.14 + world.day * 0.62; }
    // inside a karting hall (G.karting.hall, 0..1): under a roof, no sky to reflect and little sun; its own lamps light it
    const hall = G.karting?.hall || 0;
    if (hall) { sun.intensity *= 1 - hall * 0.72; hemi.intensity *= 1 - hall * 0.35; if (G.ibl) scene.environmentIntensity = scene.environmentIntensity * (1 - hall * 0.6) + hall * 0.12; }
    hemi.color.copy(U.zenith.value).lerp(_hemiTint, 0.52);
    hemi.groundColor.setRGB(0.28, 0.30, 0.23).multiplyScalar(0.30 + world.day * 0.70);
    renderer.toneMappingExposure = (0.90 + U.night.value * 0.88 + U.cover.value * 0.22) * (renderer.toneMapping === THREE.AgXToneMapping ? 1.24 : 1);
  };
  // The shadow box follows the player in whole shadow-map texels, measured in the light's own frame, so the map
  // no longer slides under the world as you move (every shadow edge used to crawl and flicker); and it turns with
  // the sun in discrete steps rather than a little every frame. Updates are also throttled when the sun angle
  // barely moves and skipped completely at deep night when the sun contributes no direct light.
  const lightDir = new THREE.Vector3(), lx = new THREE.Vector3(), ly = new THREE.Vector3(), lc = new THREE.Vector3(), upY = new THREE.Vector3(0, 1, 0);
  const texel = (2 * E) / S, stepCos = Math.cos((quality === 'high' ? 0.25 : 0.45) * Math.PI / 180);
  const every = budget.shadow.every || 1;
  if (sun.castShadow) sun.shadow.autoUpdate = false;
  let shadowTick = 0, lastPx = 1e9, lastPy = 1e9, shadowInit = false; const _lead = new THREE.Vector3();
  const farTexel = (2 * E * 3) / S, farC = new THREE.Vector3(); let farPx = 1e9, farPy = 1e9, farInit = false;
  const dynTexel = (2 * E * 1.5) / S, dynC = new THREE.Vector3();
  G.placeSun = (fx, fy, fz) => {
    sky.position.copy(camera.position);
    if (!sun.castShadow) return;
    // (v0.91: a drone high up: the shadow map's few dozen metres round the focus can't be seen from there; v0.94: and
    // what's left in it is faded out, as a low sun's stale map striped the ground below in dark bands)
    const want = G.droneHigh ? 0 : 1;
    if (sun.shadow.intensity !== want) sun.shadow.intensity = sun.shadow.intensity + Math.max(-0.05, Math.min(0.05, want - sun.shadow.intensity));
    levels?.setIntensity(sun.shadow.intensity);
    if (G.droneHigh) return;
    // Skip expensive shadow map passes at deep night when the sun is below the horizon
    if (world.sunIntensity <= 0.015) {
      if (!shadowInit) { shadowInit = true; sun.shadow.needsUpdate = true; }
      return;
    }
    // ((v1.7.5) driving, the sharp near box is led out ahead of the car, the way you're looking, up to 45% of its
    // half-width at speed: centred on the car, half of it was behind you, and crisp shadows visibly arrived out of
    // the coarse far ones 36 m ahead, a line of them moving with you down the road)
    { const car = G.brothers?.vehicleOf?.(G.brothers.me), sp = Math.abs(car?.sp || 0);
      if (car && sp > 4) { camera.getWorldDirection(_lead); const l = Math.hypot(_lead.x, _lead.z) || 1, k = Math.min(E * 0.45, (sp - 4) * 0.9);
        fx += _lead.x / l * k; fz += _lead.z / l * k; } }
    const d = U.sunDir.value;
    const sunMoved = lightDir.lengthSq() === 0 || lightDir.dot(d) < stepCos * d.length();
    if (sunMoved) lightDir.copy(d).normalize();
    lx.crossVectors(upY, lightDir); if (lx.lengthSq() < 1e-8) lx.set(1, 0, 0); lx.normalize();
    ly.crossVectors(lightDir, lx);
    lc.set(fx, fy, fz);
    const px = Math.round(lc.dot(lx) / texel) * texel, py = Math.round(lc.dot(ly) / texel) * texel, pz = lc.dot(lightDir);
    const focusMoved = Math.abs(px - lastPx) > texel * 0.5 || Math.abs(py - lastPy) > texel * 0.5;
    const tick = shadowTick++;
    // Cadence: always update on first frame or sun-angle step; otherwise follow preset cadence,
    // relaxing by +1 frame when stationary on Low/Medium or during active high-speed racing to keep dense town corners smooth.
    // (v1.4.0: not a motocross race: its shadows keep the open world's cadence, riders and bikes moving in them)
    const inRace = G.racing?.race?.state === 'racing' && !G.racing.race.full;   // (v1.4.3 full: street races too)
    // (v0.89) while your car is moving the map is redrawn every frame: on a 2- or 3-frame cadence the car's own
    // shadow was drawn where the car had been (3 m back at 30 m/s and 30 fps), a blocky shadow sliding over it
    // ((v1.7.5) only if your car's in that map at all: with the moving map (levels.dyn) it isn't, and on presets where
    // cars cast no shadow it never was, and the whole near box was drawn every frame for nothing)
    const myCar = G.brothers?.vehicleOf?.(G.brothers.me), moving = myCar && Math.abs(myCar.sp || 0) > 1.5, driving = moving && !levels?.dyn && G.vehicleRenderer?.shadowsOn !== false;
    const cadence0 = driving ? 1 : inRace ? every + 1 : (!sunMoved && !focusMoved && quality !== 'high') ? every + 1 : every;
    // (v1.7.4) on foot in a heavy scene on a phone that's struggling, a frame less often (loadGov.js)
    const cadence = driving ? 1 : cadence0 + (G.shadowSlack || 0);
    // the far level: snapped to its own (3x coarser) texels, redrawn when the sun steps, after you've moved one of
    // its texels (every 2nd/6th frame, off the near map's frames), and every 24 frames regardless for what moves in it
    if (levels) {
      const fx2 = Math.round(lc.dot(lx) / farTexel) * farTexel, fy2 = Math.round(lc.dot(ly) / farTexel) * farTexel;
      // ((v1.7.5) driving, it's redrawn once you're 8 m on, not every other frame: what's in it is the buildings and
      // the trees, which stay put in it however far its box lags; a whole shadow pass saved most frames at speed)
      const farGo = moving ? Math.max(farTexel * 0.5, 8) : farTexel * 0.5;
      const farMoved = Math.abs(fx2 - farPx) > farGo || Math.abs(fy2 - farPy) > farGo;
      const farEvery = moving ? 1 : 6;
      // (every 24 frames regardless, for what moves in it: not when what moves has its own map)
      if (!farInit || sunMoved || (farMoved && tick % farEvery === (moving ? 0 : 1)) || (!levels.dyn && tick % 24 === 13)) {
        farInit = true; farPx = fx2; farPy = fy2;
        farC.copy(lx).multiplyScalar(fx2).addScaledVector(ly, fy2).addScaledVector(lightDir, pz);
        levels.place(1, farC, lightDir);
      }
    }
    if (levels?.dyn) {
      const t3 = dynTexel, dx3 = Math.round(lc.dot(lx) / t3) * t3, dy3 = Math.round(lc.dot(ly) / t3) * t3;
      dynC.copy(lx).multiplyScalar(dx3).addScaledVector(ly, dy3).addScaledVector(lightDir, pz);
      levels.place(2, dynC, lightDir);
    }
    if (shadowInit && !sunMoved && (tick % cadence) !== 0) return;
    shadowInit = true; lastPx = px; lastPy = py;
    lc.copy(lx).multiplyScalar(px).addScaledVector(ly, py).addScaledVector(lightDir, pz);
    sun.position.copy(lc).addScaledVector(lightDir, 300);
    sun.target.position.copy(lc);
    sun.shadow.needsUpdate = true;
    if (levels) { levels.place(0, lc, lightDir); levels.uC.value.copy(lc); levels.uX.value.copy(lx); levels.uY.value.copy(ly); }
  };
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  return G;
}
