# Porting Green County to Godot: plan

Status: proposal (v0.93.0). Nothing here has been started. This plan covers moving the whole game from Three.js in a browser (wrapped as an Android APK) to **Godot 4** (the current stable 4.x), keeping every feature and the 1:1 Berkshire map.

## 1. Summary

* **It's a rewrite of the game code and a re-export of the world. It isn't a port.**
  * The game is 160 JavaScript modules: 3.7 MB of source, about 52,500 lines as written and roughly 90,000 in normal formatting.
  * The engine work it does itself has to be redone in Godot: generating the city's meshes at runtime, the shaders in Three.js's shading language (TSL), the HTML/CSS interface, and the Web Audio mixer.
* **Almost all of the data, assets and tools carry over.** That covers the map pipeline, the world tiles' contents, every GLB model, every sound and voice line, every JSON script, the Fish Audio and mastering tools, and the design written up in `README.md` and `docs/`.
* **Why Godot rather than Unreal:**
  * Its Android export is light: a small runtime, a Vulkan mobile renderer and a GLES3 fallback.
  * Its scene model is close to how this game is already built.
  * It's open source, so no royalties.
  * It runs headless on Linux, so imports, tests and APK builds can be scripted and run in CI or a cloud session.
  * It's roughly half the effort of an Unreal rebuild.
* **Estimate, to full parity:**
  * One experienced developer working with Claude: about **8–12 months**.
  * Two or three developers: about **4–6 months**.
  * The 3-week technical spike (Phase 0) is the go / no-go point: it proves the map, a car and 30 fps on the Honor Magic 6 Pro before anything else is committed to.

## 2. Target stack

| Area | Choice | Why |
|---|---|---|
| Engine | Godot 4 (latest stable 4.x), standard build | Mobile renderer, `MultiMesh`, `WorkerThreadPool`, `AudioServer` buses, Android export |
| Gameplay code | **GDScript** | Fast to write and iterate; most of the game's systems are logic, not hot loops |
| Hot paths | **C# or a C++ GDExtension** | Tile mesh building, the traffic and pedestrian simulation, car physics, wildlife sim (see §5) |
| Renderer | Mobile (Vulkan) on Android; Forward+ on desktop; Compatibility (GLES3) as the fallback | The same split the game has now (WebGPU with a WebGL fallback) |
| Terrain | Baked height tiles as meshes (or the Terrain3D add-on) | The terrain already comes as per-tile height grids |
| Tests | GUT (Godot Unit Test), run headless | Ports the 79 unit test files (377 tests) |
| Build | `godot --headless --export-release` in CI | Replaces `tools/android/build.sh` |

Decide in Phase 0 between C# and C++ for the hot paths:
* **C#** is easier and quick enough, but adds the .NET runtime to the APK (about 20–30 MB more) and builds a little more slowly.
* **C++ (GDExtension)** is the fastest and smallest, but has the longest build loop.

## 3. What carries over unchanged

| Kept as is | Where | Godot side |
|---|---|---|
| Map pipeline: OS/OSM extraction, terrain, LiDAR buildings, canopies, the coverage report | `tools/pipeline/*.py`, `tools/world`, `tools/roads`, `tools/rail` | Adds a **Godot exporter** at the end (Phase 1) |
| The map's frame: EPSG:27700 (OSTN15), 1 unit = 1 m, 256 m tiles, x = east, z = south, y = up | `www/world/manifest.json` | Same units and axes; Godot is y-up, −z forward |
| Road network, rail, races, interiors, fishing lakes, coast | `network.bin`, `rail.json`, `races.json`, `interiors.json`, `fishing/` | Read as-is (a small `.bin` reader in GDScript or C#) |
| Models | `www/vehicles`, `www/characters`, `www/props`, `www/weapons` (GLB) | Godot imports glTF natively |
| Music, voices, sound effects | `www/radio`, `www/audio`, `www/sfx` (mastered MP3/OGG) | Imported as is; `audioCal.json` still applies |
| Scripts and data | `www/data/vo/*.json`, `www/data/story`, cue sheets `src/*Cues.json` | Loaded with `JSON.parse_string` |
| Content tools | `fish_vo.py`, `master_music.py`, `calibrate.py`, `level_voices.py`, `tools/props/convert_blender.py` | Unchanged |
| Design and behaviour | `README.md`, `docs/*.md`, the comments at the top of every module | The spec for each system's rewrite |
| Saves | `localStorage` key `greenCounty.sandbox.v1` | Same JSON in `user://save.json`, with a one-time importer for web saves |

## 4. How each system maps

| Today (JavaScript) | Size | Godot |
|---|---|---|
| **World**: `tiles.js`, `tileWorker.js` (3,481 lines: builds roads, buildings, kerbs, pavements, walls and terrain meshes from tile data at runtime), `farCity.js`, `roadProfile.js`, `roadDetail.js`, `drivingSurface.js`, `vegetation.js`, `streetDressing.js`, `signs.js`, `landmarks.js`, `buildingSeat.js` | about 9k lines | **Bake** each 256 m tile offline to a Godot scene (`.scn`): meshes, collision shapes, `MultiMesh` instances for trees, lamps and street furniture, with LODs. Stream them with a tile manager using `ResourceLoader.load_threaded_request`. Port `tileWorker.js`'s mesh building to Python (in the pipeline) or C++, not to GDScript. |
| **Rendering**: `materials.js` (956), `sky.js`, `atmos.js`, `atmosphere.js`, `weather.js`, `env.js`, `post.js`, `lampGlow.js`, `carLights.js`, `skyFx.js`, `grass.js`, `fx.js`, `fireFx.js`, `gore.js` | about 6k | Godot shading language (`.gdshader`), `WorldEnvironment` with its sky shader, `Environment` fog and tonemapping, `GPUParticles3D`, decals. The TSL node graphs become hand-written shaders, one for each `materials.js` material. |
| **People**: `humans.js` (1,067: one shader-driven crowd), `peds.js`, `riggedPeople.js`, `characters.js`, `faceBake.js`, `walkgraph.js`, `hitReactions.js`, `armIK.js` | about 3.5k | Crowds as `MultiMesh` with vertex-animation textures (baked walk, idle, run and pose clips) far off, and rigged `Skeleton3D` characters close up (the existing rigs are GLB). Pathing on the existing pavement walk graph, with `NavigationServer3D` indoors. |
| **Vehicles**: `carPhysics.js` (794: tyre model, gearbox, assists, impulse collisions), `vehicles.js`, `carModel.js`, `heroCars.js`, `propVehicles.js`, `motorcycles.js`, `carInterior.js`, `passengerCabin.js`, `carCustom.js`, `bodyKits.js`, `garage.js`, `vehicleFire.js`, `breakables.js`, `debris.js`, `skidmarks.js`, `engineVoice.js` | about 8k | Port `carPhysics.js` as is (C# or C++) on top of `RigidBody3D` with custom integration. Godot's `VehicleBody3D` is too simple for this handling, and the game's feel is tuned in this model. Procedural car bodies become baked GLBs, built once by a script. `garage.js` customisation becomes material parameters. |
| **Traffic and the city's life**: `traffic.js`, `network.js`, `signals.js`, `navigation.js`, `taxis.js`, `transit.js`, `trains.js`, `stations.js`, `emergency.js`, `police.js`, `fuel.js`, `services.js` | about 4.5k | The simulation in C# or C++ on its own thread (it's already independent of rendering), drawn through `MultiMesh` far off and pooled car scenes close up. Signal phases and lane logic are ported as they are. |
| **Player and combat**: `player.js`, `controller.js`, `input.js`, `combat.js`, `brawl.js`, `wanted.js`, `carjack.js`, `robbery.js`, `specialAbility.js`, `weaponsData.js`, `haptics.js` | about 4k | `CharacterBody3D` for Cal; `InputMap` for keyboard and gamepad; a touch overlay built from `Control` nodes; `Input.vibrate_handheld` and joypad rumble. DualSense adaptive triggers (WebHID) have no built-in equivalent, so drop them or use a plugin. |
| **Interiors and activities**: `interiors.js`, `interiorPlan.js` (1,283), `interiorMesh.js` (1,261), `bank.js`, `bankJobs.js`, `shopping.js`, `homeLife.js`, `restaurants.js`, `food.js`, `pubGames.js`, `homeTV.js`, `techShop.js`, `counter.js` | about 5k | `interiorPlan.js` is pure layout logic and ports almost line for line. `interiorMesh.js` becomes a `SurfaceTool` builder, or rooms baked by the same Python step. Pub games become small 2D scenes. Home TV becomes `VideoStreamPlayer` (Ogg Theora; re-encode the MP4 episodes). |
| **Street crime**: `streetAtms.js`, `farms.js`, `propVehicles.js` | about 300 | Scenes per ATM housing and pier; the backhoe as a vehicle scene; the same rules. |
| **Story**: `story/*.js` (Chapter 1, cutscenes, chase, markers, voice-over and lip sync) | about 2k | `AnimationPlayer` and `Camera3D` tracks for cutscenes. The voice-over player and `lipsync.json` map to a mouth blend shape or jaw bone. Same JSON data. |
| **Side activities**: `racing.js`, `raceFx.js`, `raceTrack.js`, `raceProps.js`, `raceFeel.js`, `drone.js`, `droneRace.js`, `droneHud.js`, `droneSky.js`, `fishing.js`, `fishingHud.js`, `fishModels.js`, `wildlifeSim.js` (1,446), `wildlife.js`, `wildlifeModels.js`, `graffiti.js`, `flyovers.js`, `thermal.js` | about 9k | Direct rewrites. The wildlife simulation goes to C# or C++ with the traffic. |
| **Sound**: `audio.js` (889), `radio.js`, `barks.js`, `playerVoice.js`, `story/vo.js`, `audioCal.json` | about 1.8k | `AudioServer` buses map one to one onto v0.93's mix: engine, sfx, amb, voice, dry, ambDry, voiceDry, dialogue, radio, each feeding Master with a compressor and limiter. Ducking uses the buses' compressor side-chains, or scripted volumes as now. Engine banks become `AudioStreamPlayer3D` loops with `pitch_scale`. The radio is an `AudioStreamPlayer` on the radio bus. |
| **Interface**: `hud.js`, `phone.js`, `mapView.js`, `raceMap.js`, `devMenu.js`, `gameMenu.js`, `loading.js`, `navArrows.js`, plus `www/hud.css` | about 3.5k | `Control` scenes with one `Theme` resource (fonts and colours from `hud.css`). The phone, radio wheel, counter menus and map become scenes. The map draws from the existing overview tiles. |
| **App shell**: `app.js`, `main.js`, `perf.js`, `graphics.js`, `save.js`, `data.js`, `kit.js` | about 1.5k | Autoloads: `Game` (the `G` object), `Save`, `Settings`, `Perf`. The graphics presets map to `RenderingServer` and `Viewport` settings. |

## 5. The hard parts, and what to decide

1. **The world: bake it or keep generating it.**
   * The browser generates every tile's geometry on the fly in a worker (`tileWorker.js`) from compact tile data.
   * In Godot, **baking offline is strongly recommended**. Loading is faster, the meshes can be inspected in the editor, and lighting, collision and LODs are done once.
   * Cost: the baked world will be larger than today's 58 MB of tiles. Expect 300–600 MB before compression, which needs PCK compression and texture atlases, or an expansion download from Play.
   * Alternative: port `tileWorker.js` to a C++ GDExtension and keep generating at runtime (small download, more code).
   * Decide in Phase 0 by baking Woodley both ways and measuring.
2. **Precision over a 30 km map.**
   * The map spans about 33 × 20 km. Single-precision floats start to jitter beyond about 8 km from the origin.
   * Fix: use **floating-origin rebasing** (shift the world when Cal is more than 2 km from the origin), or a Godot double-precision build (`precision=double`, which means compiling custom export templates).
   * Rebasing is cheaper on Android.
3. **Car feel.** The handling is the game's character.
   * Port `carPhysics.js` and `engineVoice.js` first, unchanged.
   * Then check them against recorded traces from the web build: speed, rpm and slip over a scripted lap (`raceBench.js` already produces these).
4. **Crowds on a phone.**
   * Today one shader draws hundreds of pedestrians.
   * In Godot: `MultiMesh` plus vertex-animation textures far off, and a capped pool of rigged characters (8–12) close up.
5. **Shaders.**
   * About 40 materials and effects need rewriting by hand from TSL to `.gdshader`.
   * Keep the same uniforms and names, so the visuals can be compared side by side.
6. **Interface parity on touch.**
   * The HTML HUD is fully touch-driven.
   * Rebuild it as `Control` nodes, and test at the Honor's aspect ratio and safe areas from day one.
7. **Things with no direct equivalent:**
   * WebHID DualSense triggers.
   * The camera/phone pass-through features.
   * `localStorage` (replaced by `user://`).
   * Anything that used the browser's own media pipeline (HLS or MP4 for the TV, which needs re-encoding to Ogg Theora).

## 6. Phases

Each phase ends with something playable and a short acceptance list. Weeks assume one developer working with Claude.

**Phase 0: spike, go / no-go (3 weeks)**
* Godot project skeleton, folder layout and autoloads; headless CI importing and exporting an APK.
* Bake 9 tiles around Woodley (roads, buildings, terrain, trees) through a first Godot exporter.
* Cal walking; the Range Rover with `carPhysics.js` ported.
* Floating origin; the Mobile renderer on the Honor Magic 6 Pro.
* *Accept:* walk and drive across the 9 tiles at a steady 30 fps on the phone, with frame time and memory recorded. Tile streaming with no hitch over 50 ms. Baked size per tile known.

**Phase 1: the whole map (5–7 weeks)**
* The Godot exporter for every tile: meshes, collisions, LODs, `MultiMesh` dressing, the far city from `www/world/far`.
* The tile streamer; the road network and signals' data; the minimap and full map from the overview tiles.
* *Accept:* drive Reading to Bracknell on the A329(M) with no pop-in or gaps. Map, minimap and road names match the web build. Landmarks pass `verification.json`'s checks.

**Phase 2: player, cars and cameras (4–6 weeks)**
* All vehicle models (baked GLBs), damage, lights, customisation and the garage.
* Bikes and the backhoe; in-car and chase cameras; touch and pad controls; fuel and parking.
* *Accept:* handling traces within 5% of the web build on the race benchmark. Every vehicle drivable.

**Phase 3: the living city (6–8 weeks)**
* Traffic simulation and junctions; pedestrians and crowds; buses, trains and taxis; emergency services and police patrols.
* Weather and the day/night cycle.
* *Accept:* the acceptance runs from `CLAUDE-PROMPT.md` (signals, a bus completing a junction, a police response) at 30 fps on the phone.

**Phase 4: crime and combat (4–5 weeks)**
* Weapons, brawling, carjacking, the wanted system and pursuits.
* Robbery, banks and the vault; street ATMs, the Flapper One, farms and the ram raid.
* *Accept:* every job in the v0.93 README works end to end, with the same payouts and star levels.

**Phase 5: interiors and life (4–5 weeks)**
* Interior plans and meshes; shops, takeaways, pubs (games, jukebox, drinking), banks.
* Homes (TV, radio, sleep, fridge); the TechZone.
* *Accept:* every interior kind enterable, with every activity in it.

**Phase 6: sound and radio (2–3 weeks)**
* The bus layout and calibration from v0.93; engines, tyres and ambience.
* All radio stations, Gaz, Green County News with live crime reports, Talking History; barks, Cal's voice.
* *Accept:* the bus levels measured in game match the v0.93 measurements (README, "Audio mastering & more voices") within 2 dB: idle -27, full throttle -20, the radio -18 to -20 dBFS.

**Phase 7: story (3–4 weeks)**
* Chapter 1: markers, cutscenes, the chase, voice-over with lip sync.
* *Accept:* Chapter 1 played start to finish with the same checkpoints and saves.

**Phase 8: side activities (5–7 weeks)**
* Street races and the race editor; the drone and drone races; fishing; wildlife; graffiti; flyovers; special abilities.
* *Accept:* every dev-menu activity playable.

**Phase 9: parity, performance and release (4–6 weeks)**
* A parity checklist across every README section; the performance pass on the phone; save import from the web build.
* Store listing, signing and an expansion file if needed.
* *Accept:* the parity checklist is fully ticked, a sustained 30 fps, and a release APK or AAB is signed.

**Total: about 40–54 weeks for one developer with Claude; about 18–26 weeks for two or three developers working in parallel from Phase 2 on.**

## 7. Running both builds during the port

* The web build stays the live game until Godot reaches parity, so the user keeps a playable game throughout.
* New content (voice lines, songs, interiors data, races) goes into the shared data files that both builds read.
* Freeze new web features once Phase 4 starts, or every feature costs twice.
* Keep the existing unit tests as the logic spec, and port them to GUT system by system. The pure functions port directly: radio picking, news, scratchcards, sleep hours, chase cues, bank deposits, the race lap logic and so on.

## 8. Risks

| Risk | Effect | Mitigation |
|---|---|---|
| Baked world too big for one APK | Store limits, long install | PCK compression, texture atlases, Play Asset Delivery, or runtime generation in C++ (§5.1) |
| Car feel drifts in the rewrite | The game feels different | Port `carPhysics.js` first and compare traces automatically |
| Phone performance with crowds, traffic and full-res shadows | Below 30 fps | Mobile renderer, MultiMesh, aggressive LODs, the same graphics presets as now; measure every phase |
| Shader look differs | Visual regression | Side-by-side captures from fixed camera positions, compared in CI |
| Two codebases during the port | Double work | Freeze web features from Phase 4; shared data files |
| Godot version churn | Breakages mid-port | Pin one 4.x minor version for the whole port |

## 9. What Claude can do, and what needs your machine

* **Can do in a cloud session:** write the GDScript, C# and C++; build the Python Godot exporter; port and run the tests headless; script the headless import and the Android export.
* **Needs network access** to download Godot and its export templates (github.com, or godotengine.org's downloads). This environment currently allows package registries and Fish Audio only.
* **Needs you, in the Godot editor:** visual tuning, material look-dev, UI layout feel, and playtesting on the phone.

## 10. First steps

1. Agree the plan and the Phase 0 decisions: C# or C++ for the hot paths, and baking versus runtime generation (decided by the spike).
2. Allow network access for Godot downloads, or install Godot locally.
3. Phase 0: a new `godot/` folder in this repo with the project, the first tile exporter and the ported `carPhysics.js`.
