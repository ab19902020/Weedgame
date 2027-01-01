# Agent handoff for dev-87 PS5 parity

**[Preview 08](parity/README.md) adds the original dev-87 Endless Swarm controller and animated infected.** Run `python3 ps5-native/assemble08.py /tmp/rtc08` from the branch root for PPSA99194. Optionally append the path to an existing PPSA99193 folder to reuse the verified map. Recompile changes with parity/build.sh. Use package08.py to build a mountable .ffpkg. Keep earlier releases and Android unchanged.

Start with Options → Mode → Endless Swarm → Cross. Compare swarm.js with the controller extracted by swarm.cjs before changing any wave rules. Run the eight-wave script and native host tests after edits. Check /download0/rtc-wgpu08.log on hardware. Measure frame time and memory with a near crowd and at tile crossings. There are no hardware results yet.

Next focus on free roam. Trace one original input frame through the main game, vehicle entry and driving in the Linux runtime test. Bind missing browser services and validate the resulting transforms and menu state against dev-87 before promoting changes to the native target. The original main loop and interface are still absent from the packaged title.

Start from ps5-parity-dev87 at the latest commit. Preserve earlier previews. Branch off this work for parallel changes and coordinate before merging. Follow the root AGENTS.md and use [skip ci] for development commits. Keep credentials, SDK installations and test saves local.

## Baseline

* Original Android dev-87 is on the inherited main history at 7539a03b1acba6ee083a45ce7a81f492c4831629. Git blob IDs matched for app.js, worker.js, hud.css, index.html and world/manifest.json against the local APK extraction.
* [Preview 06](parity) is the playable native code path. It uses C++ simulation, QuickJS Incidents87 and Rust wgpu on the console GL backend. It has free roam, a basic time trial and outbreak. Map coverage measures converted tiles only. It does not establish visual or game parity.
* [The scene bridge](parity/runtime) is the experimental path for original gameplay. It captures the running JS scene on Linux and submits a subset to native wgpu. It is not linked into the console executable.
* Assemble the title with the [branch instructions](README.md). The tested assembly used the already generated map as argument two. Generation was run separately with six workers and a retry, reusing 301 prior tiles. Three regenerated tile samples matched byte for byte. A clean end-to-end checkout rebuild still needs verification.

## Preview 06 changes

Cal uses the original dev-87 albedo, skeleton and eight clips in the native renderer. The character is skinned on the CPU and uploaded every visible frame. Profile this before applying it to crowds. The QuickJS diagnostic renders a textured skinned Cal and loads the helicopter through a build-time decoder. It still lacks general texture handling, IndexedDB, WebAssembly physics and the original HUD. See parity/tests for separate run logs. Do not infer PS5 runtime support from Linux readbacks.

## Parallel tasks and acceptance tests

| Area | Start here | Next test |
|---|---|---|
| Original simulation | parity/runtime/runtime.cpp, host.js, poly.js | The helicopter now uses a decoded copy. Load the missing modules, implement WebAssembly physics or a compatible binding, and maintain a controlled input replay for 600 ticks with no unhandled rejection. |
| Original rendering | parity/runtime/scene.js, scene.hpp, parity/gpu/src | Replace CPU expansion with resident indexed buffers and instance draws. Extend the Cal-specific texture path to general materials, verify groups and support batched meshes. Compare fixed-camera captures with dev-87 from the same position and time. |
| UI and input | parity/hud.hpp, atlas.hpp, play.hpp and game/www/hud.css | Add a real UI event and layout path for the original phone and game menu. Test every focus transition, back action, controller reconnect and HUD interaction. |
| Streaming and collision | parity/detail.cjs, detail.hpp, world.hpp | Unify bridge decks, road heights and collision with the original geometry. Test crossings in both directions, measure streaming stalls and peak memory. |
| Saves and sound | parity/runtime/host.js and parity/audio.hpp | Implement storage with test fixtures, verify a save and reload without changing schema, and check voice, effects and radio lifecycles. |
| Gameplay | game/www and builds/1.9.20-dev-87 | After runtime integration exercise story, interiors, character switching, combat, police, businesses and every minigame against the original. Record each gap. |
| Hardware | PPSA99192 and /download0/rtc-wgpu06.log | Check adapter creation and first frame, then controller, audio, tile crossings and sustained frame times. Report firmware, build digest and log. |

## Verification boundaries

The Linux harness moves incrementally through race samples and teleports between district spawns. It restores health during the outbreak test. It does not prove human race completion, real-time performance or PS5 operation. The original runtime test uses simplified browser services and samples two frames. [Evidence](parity/tests) includes known failures. Do not mark the project one-to-one until game behaviour, graphics and hardware tests agree.
