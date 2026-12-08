// Camera post-processing and image-based lighting.
//   post: one scene pass (colour + view normals) -> GTAO at reduced resolution, denoised -> HDR bloom
//         -> tone map -> FXAA.  Off on 'low' quality or with ?post=0.
//   ibl:  the live sky (clouds included) rendered into a small cube every few seconds and
//         prefiltered (PMREM) as scene.environment, so every PBR surface picks up sky light
//         and glossy reflections that follow the weather.
import * as THREE from 'three/webgpu';
import { pass, mrt, output, normalView, vec2, vec3, vec4, float, uniform, mix, renderOutput, screenUV, positionWorld, Fn, smoothstep, max, metalness, roughness, rtt, textureSize, cameraViewMatrix, dot, If, sin, fract } from 'three/tsl';
import { depthAwareBlur } from 'three/examples/jsm/tsl/display/depthAwareBlur.js';
import { ssr } from 'three/examples/jsm/tsl/display/SSRNode.js';
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { fxaa } from 'three/examples/jsm/tsl/display/FXAANode.js';
import { fsr1 } from 'three/examples/jsm/tsl/display/FSR1Node.js';
import { gsr } from './gsr.js';
import { thermalView } from './thermal.js';
import { createSky } from './sky.js';
import { U } from './env.js';

export function createPost(G) {
  const B = G.budget || { post: G.quality !== 'low', ao: { scale: G.quality === 'high' ? 0.5 : 0.4, samples: G.quality === 'high' ? 12 : 6 }, bloom: G.quality === 'high' ? 0.3 : 0.22 };
  if (!B.post || G.Q.get('post') === '0') return null;
  const { renderer, scene, camera } = G;
  const scenePass = pass(scene, camera);
  // internal render scale (FSR path): the scene and its effects render at s x the output size and are
  // upscaled to the device resolution, instead of shrinking the whole canvas (which looked pixelated)
  const useFSR = !!B.fsr && G.Q.get('fsr') !== '0';
  let s = useFSR ? (Number(G.Q.get('scale')) || B.scale[1]) : 1;
  scenePass.setResolutionScale(s);
  const useSSR = !!B.ssr && G.Q.get('ssr') !== '0';
  // the normals target is only for GTAO and SSR: without them (medium) the scene pass writes colour alone (a whole
  // screen-sized buffer less to write every frame, which a phone's tiled GPU pays for in bandwidth)
  const wantAO = B.ao.scale > 0 && G.Q.get('ao') !== '0';
  if (useSSR) scenePass.setMRT(mrt({ output, normal: normalView, metalrough: vec2(metalness, roughness) }));
  else if (wantAO) scenePass.setMRT(mrt({ output, normal: normalView }));
  const colour = scenePass.getTextureNode('output');
  const depth = scenePass.getTextureNode('depth');
  const normal = useSSR || wantAO ? scenePass.getTextureNode('normal') : null;
  const useAO = B.ao.scale > 0 && G.Q.get('ao') !== '0';
  const aoPass = useAO ? ao(depth, normal, camera) : null;
  if (aoPass) {
  aoPass.resolutionScale = B.ao.scale * s;
  aoPass.samples.value = B.ao.samples;
  aoPass.radius.value = 1.1;          // metres: contact shadows at kerbs, eaves, window reveals, under cars
  aoPass.distanceExponent.value = 1.4;
  aoPass.thickness.value = 1.2;
  aoPass.scale.value = 1.15;
  }
  // GTAO leaves its 5x5 noise pattern in the result; drawn as it was, at a third of the screen's resolution, the
  // pattern crawled over walls, windows and kerbs whenever the camera moved. Two depth-aware blur passes at the
  // AO's own resolution smooth it out without bleeding across silhouettes.
  let aoBlurH = null, aoBlurV = null;
  if (aoPass) {
    const aoTex = aoPass.getTextureNode(), texel = vec2(1).div(vec2(textureSize(aoTex, 0)));
    aoBlurH = rtt(depthAwareBlur(aoTex, depth, vec2(texel.x, 0), camera, 2, 0.6), null, null, { resolutionScale: B.ao.scale * s });
    aoBlurV = rtt(depthAwareBlur(aoBlurH, depth, vec2(0, texel.y), camera, 2, 0.6), null, null, { resolutionScale: B.ao.scale * s });
  }
  const strength = uniform(0.9);
  let c = aoPass ? colour.rgb.mul(mix(float(1), aoBlurV.sample(screenUV).r, strength)) : colour.rgb;
  // screen-space reflections ('fake ray tracing'): wet roads and puddles, glass, car paint and chrome
  // reflect what is actually on screen; the sky PMREM still covers rays that leave the screen
  let ssrPass = null;
  if (useSSR) {
    const mr = scenePass.getTextureNode('metalrough');
    ssrPass = ssr(colour, depth, normal, { metalnessNode: mr.r, roughnessNode: mr.g, reflectNonMetals: true, camera });
    ssrPass.resolutionScale = (B.ssr.scale ?? 0.5) * s;
    ssrPass.quality.value = B.ssr.quality ?? 0.45;
    ssrPass.maxDistance.value = 60;
    ssrPass.thickness.value = 0.35;
    ssrPass.intensity.value = 0.9;
    ssrPass.screenEdgeFade.value = 0.25;
    if (G.Q.get('ssrdbg')) { const pipe = new THREE.RenderPipeline(renderer); pipe.outputNode = G.Q.get('ssrdbg') === 'mr' ? vec4(mr.rg, 0, 1) : vec4(ssrPass.rgb.add(vec3(0, 0, ssrPass.a.mul(0.3))), 1); return { pipe, render() { pipe.render(); } }; }
    // energy weighting the node leaves to us: only smooth surfaces reflect (puddles and glass most,
    // wet tarmac and paint less, rough walls not at all), metals more strongly than dielectrics
    const rough = mr.g, metal = mr.r;
    // rays that miss come back black (the node's env fallback needs an equirect map, not our live PMREM):
    // drop them so the material's own sky/IBL reflection shows instead
    const hitLum = max(max(ssrPass.r, ssrPass.g), ssrPass.b);
    // only truly glossy upward-facing surfaces (standing puddles & wet tarmac), restrained so bonnets never smear with screen-space ghosting
    const up = dot(normal.xyz, cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz);
    const w = smoothstep(0.24, 0.03, rough).mul(mix(float(0.22), float(0.42), metal)).mul(ssrPass.a).mul(smoothstep(0.008, 0.06, hitLum)).mul(smoothstep(0.65, 0.9, up)).clamp(0, 0.45);
    c = mix(c, ssrPass.rgb, w);
  }
  // (v1.7.5) the scene's light held to a sane ceiling before the bloom: a dozen rocket flashes and fireballs drawn over
  // each other (additive, all far above 1) could add up past what the half-float target holds, to infinity, and the
  // bloom's blur then spread that (and the NaN it turns into in the tone map) over the whole frame: a black screen. 40
  // is still a blinding white after the tone map; a NaN or a negative from anywhere upstream goes to black, alone.
  c = c.max(0).min(40);
  // HDR bloom: lamps, headlights, lit shopfronts, sun glints on wet roads
  // (v0.99: below High the glow is worked out at a quarter of the scene's resolution, not half: a quarter of the pixels
  // through its eleven passes, for a soft glow that looks the same at a phone's size)
  if (B.bloom > 0) { const bl = bloom(vec4(c, 1), B.bloom, 0.45, 1.6); if (B.bloomScale) bl.setResolutionScale?.(B.bloomScale); c = c.add(bl.rgb); }
  // (v0.90) Dead Eye and Focus Drive (specialAbility.js): in Focus the edges of the view smear in towards the centre
  // like a lens zoomed mid-shot; in Dead Eye the colour splits at the edges like old film. Only sampled while one is on.
  { const base = c;
    c = Fn(() => {
      const out = base.toVar(), d = screenUV.sub(0.5), r = d.mul(vec2(1.25, 1)).length();
      If(U.foK.greaterThan(0.01), () => {
        const z = vec3(0).toVar(), k = U.foK.mul(0.022).add(U.spKick.mul(0.03));
        for (let i = 1; i <= 4; i++) z.addAssign(colour.sample(screenUV.sub(d.mul(k.mul(i)))).rgb);
        out.assign(mix(out, z.mul(0.25), smoothstep(0.18, 0.62, r).mul(U.foK)));
      });
      If(U.deK.greaterThan(0.01), () => {
        const o = d.mul(U.deK.mul(0.007).add(U.spKick.mul(0.012))).mul(smoothstep(0.1, 0.7, r).add(0.2));
        out.assign(vec3(colour.sample(screenUV.add(o)).r, out.g, colour.sample(screenUV.sub(o)).b));
      });
      return out;
    })();
  }
  const pipe = new THREE.RenderPipeline(renderer);
  pipe.outputColorTransform = false;
  // subtle lens vignette after tone mapping
  const vig = float(1).sub(smoothstep(0.58, 1.08, screenUV.sub(0.5).mul(vec3(1.25, 1, 0).xy).length().mul(1.42)).mul(0.11));
  const disp = renderOutput(vec4(c, 1)).rgb;
  const lum = disp.dot(vec3(0.2126, 0.7152, 0.0722));
  // grade on top of AgX: vibrant coastal sky/foliage saturation, crisp contrast, clean cool shadows / sunlit warm highlights
  let g = mix(vec3(lum), disp, 1.26);
  g = g.add(g.sub(0.5).mul(0.095));
  g = g.mul(mix(vec3(0.975, 1.005, 1.05), vec3(1.045, 1.015, 0.96), smoothstep(0.18, 0.82, lum))).clamp(0, 1);
  // the drone's thermal camera (thermal.js): the scene's light as temperature, white-hot or ironbow, when it's on
  // (v0.90) the grades: Dead Eye an old warm film, sepia with the reds kept, crushed blacks, grain, and a vignette that
  // tightens with the heartbeat; Focus cool and clear in the middle, steel-blue and dim towards the edges
  { const d = screenUV.sub(0.5), r = d.mul(vec2(1.25, 1)).length(), l2 = g.dot(vec3(0.2126, 0.7152, 0.0722));
    const beat = sin(U.t.mul(6.8)).max(0).pow(8);
    const red = smoothstep(0.08, 0.3, g.r.sub(max(g.g, g.b)));
    let film = mix(vec3(l2).mul(vec3(1.16, 0.95, 0.68)), g, red.mul(0.85).add(0.12));
    film = film.sub(0.5).mul(1.22).add(0.5).sub(0.03).clamp(0, 1);
    const grain = fract(sin(dot(screenUV.mul(vec2(1731.3, 977.7)).add(U.t.mul(61.7)), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5).mul(0.07);
    film = film.add(grain).mul(float(1).sub(smoothstep(0.32, 0.95, r).mul(beat.mul(0.12).add(0.62))));
    g = mix(g, film, U.deK);
    const cool = mix(vec3(l2), g, 0.55).mul(vec3(0.82, 0.98, 1.14));
    g = mix(g, mix(g.mul(vec3(0.97, 1.0, 1.04)), cool.mul(float(1).sub(smoothstep(0.3, 1.0, r).mul(0.45))), smoothstep(0.15, 0.6, r)), U.foK);
    g = g.add(U.spKick.mul(U.spKick).mul(mix(vec3(0.35, 0.22, 0.05), vec3(0.08, 0.28, 0.4), U.foK)));   // (the flash as it lights)
  }
  const th = thermalView(c, depth.r, U.t);
  const graded = vec4(mix(g.mul(vig), th.node, th.on), 1);
  let lowA = null, lowB = null;
  const useGSR = (G.Q.get('upscaler') || G.lab?.upscaler || 'gsr') !== 'fsr1';
  if (useFSR) {
    // grade at internal resolution, then FSR 1 (edge-adaptive upsampling + contrast-adaptive sharpening) to full size.
    // On Medium (no AO/SSR), feed graded output directly into FSR 1 to avoid an extra full-screen RTT copy and FXAA pass
    // every frame; High keeps FXAA before FSR for maximum edge polish.
    lowA = rtt(graded, null, null, { resolutionScale: s });
    if (useAO || useSSR) {
      lowB = rtt(fxaa(lowA), null, null, { resolutionScale: s });
      pipe.outputNode = useGSR ? gsr(lowB) : fsr1(lowB, 0.66);   // RCAS: crisp detail without haloing edges
    } else {
      pipe.outputNode = useGSR ? gsr(lowA) : fsr1(lowA, 0.62);
    }
  } else pipe.outputNode = fxaa(graded);
  // (v1.0) the graphics lab's upscaler: Snapdragon GSR in the final draw (gsr.js) or FSR 1's two extra passes
  const upscaler = useFSR ? (useGSR ? 'GSR' : 'FSR 1') : 'FXAA (native)';
  return {
    pipe, aoPass, ssrPass, strength, fsr: useFSR, thermal: th, upscaler,
    get scale() { return s; },
    setScale(v) {
      if (!useFSR || Math.abs(v - s) < 0.005) return;
      s = v; scenePass.setResolutionScale(v); lowA.setResolutionScale(v); if (lowB) lowB.setResolutionScale(v);
      if (aoPass) { aoPass.resolutionScale = B.ao.scale * v; aoBlurH.setResolutionScale(B.ao.scale * v); aoBlurV.setResolutionScale(B.ao.scale * v); }
      if (ssrPass) ssrPass.resolutionScale = (B.ssr.scale ?? 0.5) * v;
    },
    render() { pipe.render(); },
  };
}

export function createIBL(G) {
  const cube = G.budget ? G.budget.ibl : (G.quality === 'high' ? 128 : G.quality === 'medium' ? 64 : 0);
  if (!cube || G.Q.get('ibl') === '0') return null;
  const { renderer, scene } = G;
  const envScene = new THREE.Scene();
  const sky = createSky(4);
  sky.scale.setScalar(0.45);
  envScene.add(sky);
  // ground hemisphere: lively sunlit ground bounce, brightness follows the daylight
  const groundLum = uniform(0.14);
  const gm = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  gm.colorNode = Fn(() => {
    const d = positionWorld.sub(sky.position).normalize();
    return vec3(0.42, 0.44, 0.38).mul(groundLum).mul(smoothstep(0.02, -0.15, d.y));
  })();
  gm.transparent = true;
  gm.opacityNode = Fn(() => smoothstep(0.0, -0.08, positionWorld.sub(sky.position).normalize().y))();
  const ground = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gm);
  ground.renderOrder = 1;
  envScene.add(ground);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const size = cube;
  let rt = null, t = 0;
  const pos = new THREE.Vector3();
  scene.environmentIntensity = 1;
  // (v1.0) a refresh in steps, a frame each, so no one frame pays for it (it was a hitch every 12-30 s on a phone):
  // the sky into a second ("back") target, then its blur levels one a frame, then one copy into the target the scene
  // reflects. The scene's reflections never see a half-made one, and its environment texture never changes (a new
  // one would rebuild every material).
  let back = null, step = -1, nSteps = 0;
  const swap = () => {
    if (scene.environment !== rt.texture) {
      // objects drawn before the first environment existed compiled without it: rebuild their materials once,
      // or tiles loaded in the first seconds lack sky reflections their later neighbours have (a seam on water)
      const first = !scene.environment;
      scene.environment = rt.texture;
      if (first) { const seen = new Set(); scene.traverse(o => { for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.needsUpdate = true; } }); }
    }
    U.ibl.value = 1;
  };
  const sliced = () => G.lab?.iblSlice !== false && typeof pmrem._applyGGXFilter === 'function' && typeof renderer.copyTextureToTexture === 'function';
  const api = {
    groundLum,
    get stage() { return step < 0 ? 'idle' : `${step + 1}/${nSteps + 1}`; },
    update(dt, force = false) {
      // a refresh under way: its next step
      if (step >= 0) { api.step(); return; }
      t -= dt;
      if (t > 0 && !force) return;
      // Avoid sky PMREM refreshes mid-race once an environment already exists
      // (v1.4.0: not in a motocross race: its light follows the sky as the open world's does)
      if (!force && scene.environment && G.racing?.race?.state === 'racing') { t = 2; return; }   // (v1.6.3: every race: the light barely moves in a few minutes)   // (v1.4.3 full: street races too)
      t = G.budget?.iblEvery || 8;
      pos.copy(G.camera.position);
      sky.position.copy(pos); ground.position.copy(pos);
      // the first one (nothing to reflect yet), or the lab's switch off: all in one go, as before
      if (!rt || !sliced() || force) {
        const prevTM = renderer.toneMapping;
        rt = pmrem.fromScene(envScene, 0, 1, 2500, { size, position: pos, renderTarget: rt });
        renderer.toneMapping = prevTM;
        swap(); return;
      }
      step = 0; api.step();
    },
    step() {
      const P = pmrem, prev = renderer.getRenderTarget(), face = renderer.getActiveCubeFace(), mip = renderer.getActiveMipmapLevel(), prevTM = renderer.toneMapping;
      try {
        if (step === 0) {
          // the sky's six faces (a few thousand pixels: cheap) into the back target
          P._setSize(size);
          back ||= P._allocateTarget(true);
          back.scissorTest = true;
          P._init(back);
          P._sceneToCubeUV(envScene, 1, 2500, back, pos);
          nSteps = P._lodMeshes.length;   // (blur levels 1..n-1, then the copy)
          step = 1;
        } else if (step < nSteps) {
          // one roughness level's GGX filter (two small passes)
          const a = renderer.autoClear; renderer.autoClear = false;
          P._applyGGXFilter(back, step - 1, step);
          renderer.autoClear = a;
          step++;
        } else {
          back.scissorTest = false; P._setViewport(back, 0, 0, back.width, back.height);
          renderer.copyTextureToTexture(back.texture, rt.texture);
          step = -1; swap();
        }
      } catch (e) {
        // anything unexpected (a three update changing its insides): back to the one-go refresh for good
        console.warn('ibl step', e); step = -1; if (G.lab) G.lab.iblSlice = false;
      }
      renderer.setRenderTarget(prev, face, mip); renderer.toneMapping = prevTM;
    },
  };
  return api;
}
