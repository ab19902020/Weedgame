# Agent handoff for dev-87 PS5 parity

**[Preview 12](parity/README.md) adds dev-87 races against five rivals, road decks on bridges and flyovers, background map loading and saved progress.** Run `python3 ps5-native/assemble12.py /tmp/rtc12` from the branch root for PPSA99198. Optionally append the path to an existing PPSA99197 folder. The result is a verified application directory. This release has no signed installer PKG. Preserve Android and earlier releases.

Check /download0/rtc-wgpu12.log on hardware. Verify title boot, audio device, free roam, phone navigation, station resume after entering the car, pedestrian greetings, Swarm, tile streaming and frame times. Measure heap usage with the resident 106 MB audio bank. Test low memory and long drives before expanding audio coverage. All current gameplay results are Linux only.

Races: motocross, drag, street and created events, the pre-race screen, grid camera, commentary and replay are not ported. Race lines skip the lane offset that Android derives from the road network.

Next verify console frame times in busy junctions. Track traffic across tile changes and after exiting a damaged car. Active traffic follows short lane samples. Address discontinuities and the estimated lane velocity before integrating parked vehicles and traffic signals. Walls still use raster collision. The original main loop and interface are still absent from the packaged title.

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
| Streaming and collision | parity/detail.cjs, detail.hpp, world.hpp | Preview 12 has road decks and a loading thread. Add bridge parapets and the original building collision. Measure frame times and peak memory on hardware. |
| Saves and sound | parity/runtime/host.js and parity/audio.hpp | Implement storage with test fixtures, verify a save and reload without changing schema, and check voice, effects and radio lifecycles. |
| Gameplay | game/www and builds/1.9.20-dev-87 | After runtime integration exercise story, interiors, character switching, combat, police, businesses and every minigame against the original. Record each gap. |
| Hardware | PPSA99192 and /download0/rtc-wgpu06.log | Check adapter creation and first frame, then controller, audio, tile crossings and sustained frame times. Report firmware, build digest and log. |

## Verification boundaries

The Linux harness moves incrementally through race samples and teleports between district spawns. It restores health during the outbreak test. It does not prove human race completion, real-time performance or PS5 operation. The original runtime test uses simplified browser services and samples two frames. [Evidence](parity/tests) includes known failures. Do not mark the project one-to-one until game behaviour, graphics and hardware tests agree.
