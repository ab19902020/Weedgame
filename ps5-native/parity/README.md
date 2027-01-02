# Run the County • PS5 WGPU Preview 12

The current work is the [full port, Preview 13](../full/README.md). This page covers the earlier native previews.

Partial port from 1.9.20 dev-87. This is a separate native title, PPSA99198. Test 01 remains PPSA99187. Use your working folder-title workflow. Check that the new ID is unused. Keep assets and sce_module next to eboot.bin. The title reads assets from /app0/assets and the runtime attempts to log to /download0/rtc-wgpu12.log. It keeps its own progress file and never reads or changes an Android save.

## New in Preview 12

![Grid, slipstream, second lap and result on Linux](../Races-12-Linux.jpg)

**Races.** All 22 venues run against five rivals. Set Mode to Race, pick a route and a car, and set Rivals to Five rivals or Solo time attack. Circle uses nitro, which refills slowly and faster in a slipstream. Down puts you back on the road. First place pays the full prize, second 40%, third 20%. Solo pays by medal. race12.js holds the race loop. The driver, racing line, skill tiers, slipstream, catch-up and medal code are extracted from app.js by drive.cjs, and races.cjs bakes the lines with the game's own solver. Differences: rivals beyond 240 m follow the line (Android does so from 500 m), because only nine tiles are loaded. Rivals who finish far ahead park at the side behind the line. Motocross, drag and created events are absent.

**Bridges.** Earlier previews put cars on the river bed or the road below at 61 places on the race routes, up to 20 m too low. decks.cjs now bakes every road surface that is off the terrain, and surface.hpp applies dev-87's rule for which surface you stand on. There are no parapets, so a car can go over the edge.

**Map loading.** loader.hpp reads and unpacks tiles on a thread. The main thread uploads at most one a frame. Starting a game still loads in place.

**Progress.** Cash, race records, Swarm best, car, camera and radio volume are kept in /download0/rtc-save12.dat with a checksum. It is written between races and in menus. A damaged file is set aside, not overwritten.

Tests: `node tests/race12.cjs ../../game/www races.bin` for races on flat ground. Substitute tests/race12.cpp or tests/ground12.cpp for main.cpp in the host build. See [races](tests/races12.txt) and [host run](tests/host12.txt). Nothing here has run on a PS5.

## Driving


Use Triangle beside the vehicle. R2 accelerates, L2 brakes into reverse, the left stick steers and Square applies the handbrake. Hold R2 and Square with steering at low speed to test a donut. The instrument panel shows gear, speed, RPM, tyre slip and low grip. Engine pitch follows revs. See the [Reading host capture](../Driving-11-Linux.jpg).

drive.cjs checks the original app.js Git blob and extracts the ten carpack definitions in model order, stock performance specifications and dev-87 four-wheel functions for engine torque, gears, tyre forces, surface resistance, steering and spin45. It generates a header consumed by QuickJS. drive.js maps the coordinate frame, grade, race flag, controller and raster landcover. The driving code uses the original 120 Hz target step. Surface categories are limited by the native map. The input adapter combines triggers into a signed value. The controller now also extracts the original four-wheel ground probes and finish step, flight44, chase44, cqt, pair61 and the impact, crush and tip helpers. The native bridge supplies terrain and nearby lane poses. Vehicles already tracked in free roam can stay within five metres of the player. The shader uses the same tilt and directional dent weights for the body and its shadow. AIRBORNE indicates a jump. DENT reports the largest crush coefficient as a percentage, independent of engine health.

The terrain grid approximates the original collision surface. Traffic uses a nominal 8 m/s velocity for contacts, native lane sampling and simplified drag after impact. Wreck state is local and can reset on stream changes or re-entry. The player uses a nine-point raster wall stop. Other vehicle damage, complex collision geometry, per-wheel suspension rendering, persistent repairs, dynamic weather and upgrades remain incomplete. Console performance has not been tested.

Run `node ps5-native/parity/tests/drive10.cjs game/www` and `node ps5-native/parity/tests/contact11.cjs game/www`. For the native test substitute tests/car11.cpp for main.cpp in the host build below. A synthetic ramp climbs four metres, then levels off. A separate test puts a minivan in the sports car's path and checks both damage and displacement. See [results](tests/driving11.txt) and [host run](tests/host11.txt). The Reading screenshot is from normal driving on Linux. It does not show the test fixtures.

## Phone, radio and street life

D-pad Up opens the phone during play and pauses the simulation. L1 and R1 cycle Radio, Places and Sound. Circle closes the phone. Radio continues during play, louder in the vehicle. Up and Down select, Cross tunes, Left and Right skip tracks on the active station, Square switches off. Places opens the district map with Cross. Sound uses Left and Right for radio volume and Cross for mute. Each station keeps its position until the process closes. No other Android phone apps are implemented here.

media.py reads the dev-87 playlists, levels and recordings. The six stations use 36 distinct music and podcast recordings across 51 entries. There are also 54 Cal, pedestrian and DJ recordings. This conversion is mono, 24 kHz IMA ADPCM. The mixer doubles samples to 48 kHz. Music ducks during speech. Event selection and DJ timing differ from Android. The bank is resident in memory and the native allocator requests 512 MiB. Rebuild using Python 3.11 with audioop and FFmpeg 7.1.6, or use the built bank in the verified assembly.

Nearby pedestrians track a lane and walk toward its moving sample. They can stop to greet, turn away from fast cars and melee, and check nearby obstacles. This is limited local behaviour. Lane paths, jobs, persistent identities and the full Android AI remain incomplete.

The new directional pass draws streamed geometry, cars and characters to a 1920 by 1080 light buffer with a 120 m footprint. The world shader filters four depth comparisons and fades shadows at the edges. The sun angle is fixed. Windows glow at night. The phone and lighting are native implementations and still differ from the original.

Earlier Preview 09 Linux captures show [the phone](../Phone-09-Linux.jpg), [daylight](../Street-09-Linux.jpg) and [night](../Night-09-Linux.jpg). See [gameplay](tests/host09.txt), [interaction checks](tests/interaction09.txt) and [archive verification](tests/zip09.txt). The last test checks the folder archive. To repeat the interaction checks, recompile the host command below with tests/interaction09.cpp in place of main.cpp and run from the same assets directory.

## Endless Swarm

Press Options, choose Mode, select Endless Swarm and press Cross. Fight on foot. Hold L2 to aim, press R2 to fire, Down to reload and L1 for the wheel. Collect crates to unlock guns. R1 throws a grenade once supplied. Open-world Outbreak remains a separate mode.

swarm.cjs extracts Swarm35 and its dependencies from dev-87 app.js during conversion. QuickJS runs wave progression, variants, damage, armour, scoring, pickups and bosses. swarm.js bridges inputs and native state. The port still approximates grenade trajectory, hit detection, movement, weather, effects and the HUD. Records and achievements are not persisted. The infected converter samples 12 clips from the original skeletons. Native animation uses a subset for locomotion and attacks, with a maximum of four high-detail infected nearby. Other characters still use simpler motion.

Run `node ps5-native/parity/swarm.test.cjs game/www` from the repository root. The [scripted test](tests/swarm08.txt) forces kills through eight waves. The earlier [Linux host test](tests/host08.txt) checks three waves including a boss and reset. These tests do not assess difficulty or console performance. See [first person](../Infected-08-Linux.jpg), [third person](../Swarm-08-Linux.jpg) and [image verification](tests/package08.txt).

## Native Outbreak changes

The seven firearms use the original Swarm order and quantised models. The converter reads dev-87 magazine capacity, reload time, rate, damage, pellet count, spread, range, head multiplier, aim FOV, sensitivity and kick. Each starts unlocked with a loaded magazine and three spares for testing. Weapon switching cancels reload. The wheel pauses simulation. Aim switches to first person. The renderer adds a camera-space model, recoil, a day/night sky and moving cloud cover. Shot and reload effects are grouped by weapon class.

These are native approximations. The test loadout, 68 HP infected, aim transition, spread distribution, body and head bounds, full-magazine reloads and control shortcuts differ from the full game. Occlusion uses terrain and rasterised walls. Vehicles and props do not yet block shots. The viewmodel has no hands or third-person attachment. Inventory persistence, grenade handling, pickups and the complete wave system remain open.

## Graphics

This preview uses wgpu 30.0.1, a native WebGPU implementation, with the GL backend on the existing console EGL context. Rust creates the device, loads WGSL for the world, shadow and UI pipelines, uploads geometry and textures and submits render passes at 1920×1080. The C++ presentation step blits the result to the screen. There is no direct-render fallback. This does not expose navigator.gpu to the original Three.js runtime. The Linux test used Mesa llvmpipe software rendering. Hardware status is unknown.

For console testing check the log for “native wgpu ready”, “County loaded” and “RTC first frame”, then open Options and check the menu and movement. If it exits, keep the last log before retrying. The compatibility code delegates versioned FreeBSD stat functions to the SDK and disables module enumeration for panic backtraces.

## Player animation

The build converts eight clips in characters/cal.glb to sampled joint matrices. The native player uses 54 joints, 22,444 weighted vertices and the original 1024-pixel base texture. The conversion centres root motion and places the lowest vertex on the ground. The native game blends and skins poses on the CPU and updates the wgpu vertex buffer. NPCs retain simplified procedural movement. Outbreak melee uses approximate timing and damage. It does not implement the complete Android combat system.

## Controls

The title uses the original menu/home.webp artwork. Use up/down and Cross for Free Roam, Play Options or Controls. Circle returns from Controls. During play, D-pad Up opens the phone. Touchpad opens the district map. Use up/down to select, left/right to skip ten, L1/R1 for zoom, Cross to mark a district, Square to clear or Circle to cancel. A marker on the minimap shows the direction and distance. There is no turn-by-turn routing. The map is drawn from 559,917 original road segments. It pauses the simulation.


Options opens the play menu and cancels pending changes when pressed again. Use up/down to select and left/right to change. L2 skips ten destinations. Cross starts the selected mode from scratch. Choose free roam, time trial, open-world outbreak or Endless Swarm. Select a district in free roam or outbreak and a route in time trial.

L3 toggles crouch on foot. Circle punches and Square kicks. Only infected take melee damage. Left stick moves or steers. Right stick turns and tilts the camera. R3 cycles the camera distance. Cross sprints. Triangle enters the selected vehicle or exits at low speed. R2 accelerates and L2 brakes or reverses. Square is the handbrake. In Outbreak on foot, L2 aims and R2 fires. Hold L1 and point the right stick to select a weapon. Release L1 to equip or press Circle to cancel. D-pad Left/Right cycles weapons and Down reloads. Cross restarts after death or the finish.

## What runs

Preview 12 requires all 6,035 world tiles. The dev-87 worker generated 500,574,981 vertices and 28,637 sign records for the five geometry categories in detail.cjs. The native loader streams a 3 by 3 neighbourhood. Meshes use centimetre quantisation and simplified colours, materials, signs and windows. Terrain, vegetation, collision and elevation still rely in part on the earlier base conversion. No console performance measurements exist.
* A native wgpu scene streams a 3 by 3 tile neighbourhood from all 6,035 manifest entries. The converter reads the dev-87 road network, heights, tree and lamp samples, paths, land cover, water polygons and building footprints. It uses the worker's polygon triangulation function. The result simplifies materials, bridges, roofs and vegetation. The 206 district spawns use nearby road points. Each original race line also paints a traversable corridor on the simplified terrain.
* The native menu, minimap, basic time trials, movement, ambient vehicles, damage, walkers and rendering are separate implementations. The trials use all 22 dev-87 route lines and lap counts. Cal, 10 vehicle models, 12 pedestrian models, 11 infected models and the far airliner mesh are imported. Traffic follows short sections and lacks full junction AI. Characters have limited procedural motion. The audio mixer combines ten effects with the radio and speech bank.
* The executable includes QuickJS. It runs the original Incidents87 class extracted directly from dev-87 app.js, with bindings in events.js. This handles timing, escalating pressure, noise, skids and airliner events. Patrol, supply, full physics, flight effects and the original combat system are incomplete. Current outbreak combat is approximate and line-of-sight through buildings is not tested.
* No Android WebView is running. Story, full phone and HUD, interiors, original saves, multiplayer, complete physics, other sports and activities, full dialogue coverage and the full JS game loop remain unavailable. The new title has not been tested on console.

## Original runtime check

Run `bash probe.sh /path/to/game/www /path/to/quickjs-2026-06-04` after building qjs and qjsc. The five top-level scripts compile to QuickJS bytecode on Linux. The unmodified app stops in app.js at line 1870 on window. Adding window and self aliases still leaves window.addEventListener unavailable. The probe intentionally returns the real failure. A working browser interface and WebGPU renderer, workers, Web Audio, WebAssembly physics and compatible storage are needed for the original runtime. Compiling the modules alone does not supply those services. The probe outputs are excluded from the title.

For a more advanced experiment, see [the live scene test](runtime/README.md). This is independent of the older probe.

## Build

The [branch instructions](../README.md) restore Preview 06. Reuse its assets/detail.bin for Preview 11 and rebuild from source below. For recompiling from source, first use the same instructions to generate detail.bin. The 301-tile file from Preview 04 is incompatible. For a new map or a converter change, use a clean cache and rebuild the base map before generating detail.


The Rust build used nightly 1.103.0 (6537fe452) with rust-src in a dedicated toolchain. In that copy of library/std/src/sys/fs/unix.rs the FreeBSD initializer was changed to `d_ino: (*entry_ptr).d_fileno as u64,` for FreeBSD 11. The unmodified target specification comes from [Ruffle-Flash-PS5](https://github.com/ZiZc3/Ruffle-Flash-PS5) with the project licence in gpu/TARGET-LICENSE.txt.

Use a disposable Linux copy of [native-app boilerplate](https://github.com/BlackBearRevived/ps5-native-app-boilerplate/tree/1b8dc0181f8cbfefdea43985cdc84967f5500ee1). The script changes that copy's build tooling, linker script and SDK imports. Use [PS5 OpenGL 1.0.5](https://github.com/BlackBearRevived/ps5-opengl/releases/tag/v1.0.5) source plus the matching unpacked SDK. Install the boilerplate requirements including LLVM, Ninja and Make, Node 24 and ImageMagick convert. The tested compiler was LLVM 19.1.7 with the LLVM 18 tool names on PATH, and the boilerplate selected payload SDK v0.50. Use a fresh build tree after changing source assets.

```sh
# For the quickest rebuild extract assets/detail.bin from the PS5 folder.
export RTC_DETAIL=/absolute/path/to/PPSA99197/assets/detail.bin
export PS5_OPENGL_PREFIX=/absolute/path/to/ps5-opengl-sdk-1.0.5/sdk
export RTC_PAC=/path/to/pacbrew/sysroot/user/homebrew
export RTC_FONT=/path/to/Inter_700Bold.ttf
bash ps5-native/parity/build.sh game/www /path/to/disposable-boilerplate /path/to/ps5-opengl-1.0.5
```

Output is dist/PPSA99198.zip inside the disposable copy. The test build used assets/www from Run-the-County-1.9.20-dev-87.apk. To reproduce from that APK, extract assets/www and supply that directory as argument one.


Additional dependencies include Python 3 with NumPy, SciPy and Pillow, FFmpeg, Inter Bold and the QuickJS headers and static library from PacBrew v0.40.2. The test used QuickJS 2026-06-04. See [QuickJS](https://bellard.org/quickjs/) and the dependency licences. CREDITS.txt and the font licence are included with the assets. Map data © OpenStreetMap contributors under ODbL, heights include Environment Agency public sector data. Generic passenger car pack by Comrade1280 and Citizen NPC Pack 1 by 00amza on Sketchfab under CC BY 4.0, converted to vertex colours.

## Checks

From the built title's assets directory, set SRC to the absolute parity source folder and Q to a Linux QuickJS source folder after building libquickjs.a. Use Mesa and zlib on Linux.

```sh
python3 "$SRC/audit.py" county.bin
(cd "$SRC/gpu" && cargo build --locked --lib)
node "$SRC/drive.cjs" /path/to/game/www ./drive10.hpp
python3 "$SRC/weapons.py" /path/to/game/www ./stats.hpp /tmp/rtc-check-guns.bin
cmp guns.bin /tmp/rtc-check-guns.bin
python3 "$SRC/infected.py" /path/to/game/www /tmp/rtc-check-infected.bin
cmp infected.bin /tmp/rtc-check-infected.bin
g++ -I. -std=c++20 -O2 -DHOST -I"$PS5_OPENGL_PREFIX/include" -I"$Q" "$SRC/main.cpp" "$Q/libquickjs.a" "$SRC/gpu/target/debug/libcounty_gpu.a" -ldl -lpthread -lz -o /tmp/rtc-host -l:libEGL.so.1 -l:libGL.so.1
EGL_PLATFORM=surfaceless /tmp/rtc-host
```

The audit inflates every tile and checks all 37,307 race samples. The host test renders scenes, tests movement and the mixer, advances through the route samples in sequence by setting positions, loads all district spawns, and simulates 155 seconds of outbreak with health restored each step. It does not prove that a human can finish each race or verify console audio, controller, memory and frame rate. The packaged executable passed the builder's integrity check.

## Verified application folder

Run `python3 ps5-native/assemble12.py /tmp/rtc12` from the branch root. To reuse a verified Preview 11, pass its PPSA99197 directory as a second argument. The script combines the unchanged map with the executable and media chunks and verifies all 20 files against CONTENTS12.sha256. The source build also outputs PPSA99198.zip. Keep the folder structure intact. A ZIP is a transport archive. No installer PKG has been produced or tested. The old package08.py targets Preview 08 only.

Use the [Preview 12 checker](../County-PS5-Check-12.html) only with the ZIP identified in [the release checks](tests/zip12.txt), made by makezip12.py. To check a fresh build, run `python3 ps5-native/check12.py /path/to/PPSA99198.zip /tmp/check12.html`. The archive is a folder transport ZIP. Previous image and ZIP packaging scripts target earlier builds.

## How the Preview 12 executable was built

PS5 OpenGL 1.0.5, its Mesa 26.2.8, payload SDK 0.50 and the 2026-06-04 QuickJS were compiled from their tagged sources, because the release downloads were not reachable. The library used the release profile (PS5_SCANOUT_HEIGHT=2160, PS5_SCANOUT_FPS=120, PS5_DYNAMIC_SCANOUT=1). libc.prx came out identical to Preview 11, and the executable imports the same system functions plus pread and fsync. RTC_BASE reuses unchanged Preview 11 assets after checking their hashes. RTC_RUST names the patched Rust toolchain.
