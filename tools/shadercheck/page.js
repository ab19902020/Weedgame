// Shader-check page: builds every material on a WebGPU renderer so its WGSL can be captured (see run.sh).
import * as THREE from 'three/webgpu';
import { terrainMaterial, groundMaterial, markingMaterial, structMaterial, buildingMaterial, lampMaterial, treeMaterials, waterMaterial } from '../../src/materials.js';
import { loadSurfaces } from '../../src/surfaces.js';
import { crownGeometry, trunkGeometry } from '../../src/vegetation.js';
import { VehicleRenderer, MODELS } from '../../src/vehicles.js';
import { Cockpit } from '../../src/carInterior.js';
import { HeroCars, HERO_CARS } from '../../src/heroCars.js';
import { People } from '../../src/characters.js';
import { AnimalRenderer, MODELS as ANIMAL_MODELS } from '../../src/wildlifeModels.js';
import { crowdMaterial } from '../../src/humans.js';
import { createGrass } from '../../src/grass.js';
import { createPost, createIBL } from '../../src/post.js';
import { createSky } from '../../src/sky.js';
import { Debris } from '../../src/debris.js';
import { CarLights } from '../../src/carLights.js';
import { SignAtlas } from '../../src/signs.js';
import { RaceGate } from '../../src/raceProps.js';
import { U } from '../../src/env.js';
import { vec3 } from 'three/tsl';
import { defaultCustom } from '../../src/carCustom.js';
window.__wgsl = [];
if (window.GPUDevice) { const o = GPUDevice.prototype.createShaderModule; GPUDevice.prototype.createShaderModule = function (d) { window.__wgsl.push(d.code); return o.call(this, d); }; }
const log = (...a) => { console.log(...a); document.body.append(a.join(' ') + '\n'); };
window.onerror = e => log('ERR', e);
(async () => {
  try {
    await loadSurfaces('../assets/tex/');
    const r = new THREE.WebGPURenderer({ forceWebGL: location.search.includes('webgl') });
    await r.init();
    log('backend', r.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2');
    if (r.backend.device) r.backend.device.addEventListener('uncapturederror', e => log('GPUERR', e.error.message.slice(0, 800)));
    r.setSize(320, 200); document.body.append(r.domElement);
    r.shadowMap.enabled = true;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1000); cam.position.set(0, 5, 20);
    const sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(sun, new THREE.HemisphereLight());
    const geo = () => { const g = new THREE.PlaneGeometry(10, 10, 2, 2); const n = g.attributes.position.count;
      g.setAttribute('aslot', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('surf', new THREE.BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('bA', new THREE.BufferAttribute(new Float32Array(n * 4).fill(3), 4)); g.setAttribute('lampHead', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('wDepth', new THREE.BufferAttribute(new Float32Array(n).fill(2), 1)); return g; };
    const mats = { terrain: terrainMaterial(), ground: groundMaterial(), mark: markingMaterial(), struct: structMaterial(), building: buildingMaterial(), lamp: lampMaterial(), water: waterMaterial() };
    for (const [k, m] of Object.entries(mats)) { const me = new THREE.Mesh(geo(), m); me.castShadow = me.receiveShadow = true; me.name = k; scene.add(me); }
    const tm = treeMaterials();
    const cr = new THREE.InstancedMesh(crownGeometry(), tm.crown, 2); cr.castShadow = true; scene.add(cr);
    const tr = new THREE.InstancedMesh(trunkGeometry(), tm.trunk, 2); scene.add(tr);
    // crash debris and sparks, and a knocked-down (dark) lamp post (breakables.js / debris.js)
    const deb = new Debris(scene, () => 0);
    deb.burst('glass', 4, 0, 1, 0, 1, 1, 0); deb.burst('brick', 2, 1, 1, 0, 0, 1, 0, 1, [0.5, 0.2, 0.1]); deb.spark(4, 0, 1, 0, 1, 2, 0); deb.update(0.016);
    const dead = lampMaterial(); dead.emissiveNode = vec3(0); scene.add(new THREE.Mesh(geo(), dead));
    // shop signs, race gate, and vehicle headlight pools (v0.69)
    const sa = new SignAtlas(); sa.alloc('TEST SHOP'); scene.add(new THREE.Mesh(geo(), sa.material));
    const rg = new RaceGate(scene); rg.group.visible = true;
    const vr = new VehicleRenderer(scene, true);
    // the hand-made Range Rover (heroCars.js): wait for its GLB, then draw one with every lamp state on
    HERO_CARS.rangerover.file = '../' + HERO_CARS.rangerover.file;   // this page lives in www/test/
    vr.heroCars = new HeroCars(scene); vr.heroCars.load('rangerover');
    for (let i = 0; i < 100 && !vr.heroCars.assets.get('rangerover'); i++) await new Promise(res => setTimeout(res, 100));
    const rr = { id: 'rr', model: 'rangerover', def: MODELS.rangerover, x: -8, y: 0, z: 0, heading: 0.3, paint: 0, spin: 1, steer: 0.3, player: true, lights: true, brake: true, reversing: true, ind: 1, dmg: [0.4, 0.2, 0.3, 0] };
    vr.draw([rr, ...['hatch', 'hothatch', 'saloon', 'estate', 'suv', 'van', 'coupe', 'sports', 'police', 'bus'].map((model, i) => ({ model, x: i * 6, y: 0, z: 0, heading: 0.3, paint: 0xb5121b, spin: 1, lights: true, brake: i % 2 === 0, siren: model === 'police',
      // (v1.2.6: customised, so the kit's paint, carbon and trim materials and the wheels' special finishes are built too)
      custom: i < 6 ? { ...defaultCustom(0xb5121b), kit: 5, spoiler: 3, kitPaint: i % 5, twoTone: 5 + (i % 4), wheel: 26 + i, rimStyle: 17 + i, rimLip: i } : undefined }))], cam.position, 1000);
    log('range rover drawn', vr.heroCars.active.size);
    // a cabin from the driver's seat (carInterior.js): its one material, the dials, the wet windscreen and the live
    // mirrors (their rear-view render included)
    const ck = new Cockpit({ scene, camera: cam, renderer: r, quality: 'high', Q: new URLSearchParams(''), sun });
    ck.place({ model: 'hatch', def: MODELS.hatch, sp: 3, ph: { rpm: 2500, gear: 2 }, handSkin: 0x895e46, handCloth: 0x294735, lights: true }, new THREE.Matrix4().makeTranslation(0, 0, -6), 0.1);
    ck.finish(); ck.renderMirror();
    log('cabin built', ck.cur?.grp.children.length);
    const ppl = new People(scene, true);
    const act = (x, pose, extra = {}) => ({ x, y: 0, z: 0, heading: 0.3, visible: true, look: People.randomLook(), pose, speed: 1.2, phase: 1, t: 3, ...extra });
    ppl.draw([act(0, 'umbrella'), act(1, 'phone', { hat: true, hiVis: true }), act(60, 'walk', { fall: 0.5 })], cam.position, 1000);
    // textured citizen crowd material (v0.70 cloth normal + AO + gait shader, interleaved like makeBatch)
    const cTex = new THREE.DataTexture(new Uint8Array([180, 160, 140, 255]), 1, 1); cTex.needsUpdate = true;
    const cGeo = new THREE.InstancedBufferGeometry();
    const cSrc = new THREE.BoxGeometry(0.4, 1.7, 0.3); cSrc.translate(0, 0.85, 0);
    cGeo.setIndex(cSrc.index);
    cGeo.setAttribute('position', cSrc.attributes.position);
    cGeo.setAttribute('normal', cSrc.attributes.normal);
    cGeo.setAttribute('uv', cSrc.attributes.uv);
    cGeo.setAttribute('skin', new THREE.BufferAttribute(new Float32Array(cSrc.attributes.position.count * 4), 4));
    const cInstNames = ['iPos', 'iAnim', 'iCol', 'iSty', 'iExt', 'iR1', 'iR2', 'iR3', 'iW0', 'iW1'];
    const cIb = new THREE.InstancedInterleavedBuffer(new Float32Array(cInstNames.length * 4), cInstNames.length * 4, 1);
    cInstNames.forEach((nm, k) => cGeo.setAttribute(nm, new THREE.InterleavedBufferAttribute(cIb, 4, k * 4)));
    cGeo.instanceCount = 1;
    const cMesh = new THREE.Mesh(cGeo, crowdMaterial(cTex));
    cMesh.name = 'citizen-shadercheck'; scene.add(cMesh);
    // wildlife & pets shader (v0.70 jointed legs + fur/feather micro-detail)
    const ar = new AnimalRenderer(scene, true);
    ar.begin();
    ['dogL', 'fox', 'deer', 'cow', 'pigeon'].forEach((model, i) => {
      ar.add(model, { x: -4 + i * 2, y: 0, z: 3, heading: 0.2, phase: 1.2, amp: 0.8, mode: 1, scale: 1, coat: [0x6e4a2e, 0xd8c8b0, 0x302014, 0], seed: 0.3, drop: 0, wag: 0.5, look: 0, pitch: 0, plain: false });
    });
    ar.end();
    scene.add(createSky(4));
    const G = { renderer: r, scene, camera: cam, quality: 'high', Q: new URLSearchParams(''), budget: { post: true, ao: { scale: 0.5, samples: 12 }, bloom: 0.3, ibl: 128, grass: true, ssr: { scale: 0.5, quality: 0.45 }, fsr: true, outPr: 1, scale: [0.5, 0.7, 1] }, tiles: { landcover: () => 0, terrain: () => 0 }, world: { cur: { rain: 1, snow: 0 } } };
    U.night.value = 0.8; U.wet.value = 0.8;
    const cl = new CarLights(G); cl.update([rr], cam.position);
    const grass = createGrass(G);
    const ibl = createIBL(G); ibl.update(1, true);
    const post = createPost(G);
    // WebGPU allows 8 vertex buffers per pipeline (maxVertexBuffers on phones too): count every
    // attribute a mesh carries plus its instancing buffers (an upper bound on what gets bound)
    scene.traverse(o => {
      if (!o.isMesh) return;
      const bufs = new Set(Object.values(o.geometry.attributes).map(a => a.isInterleavedBufferAttribute ? a.data : a));
      const n = bufs.size + (o.isInstancedMesh ? 1 + (o.instanceColor ? 1 : 0) : 0);
      if (n > 8) log('VBLIMIT', o.name || o.material.type, n, Object.keys(o.geometry.attributes).join(','));
    });
    await r.compileAsync(scene, cam);
    log('compiled');
    for (let i = 0; i < 3; i++) post.render();
    await new Promise(res => setTimeout(res, 3000));
    log('DONE');
  } catch (e) { log('EXC', e.message, e.stack?.slice(0, 600)); }
})();
