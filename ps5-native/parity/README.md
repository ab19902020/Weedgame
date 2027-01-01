# Run the County • PS5 WGPU Preview 08

Partial port from 1.9.20 dev-87. This is a separate native title, PPSA99194. Test 01 remains PPSA99187. Use your working folder-title workflow. Check that the new ID is unused. Keep assets and sce_module next to eboot.bin. The title reads assets from /app0/assets and the runtime attempts to log to /download0/rtc-wgpu08.log. It does not import, change or persist saves.

## Endless Swarm

Press Options, choose Mode, select Endless Swarm and press Cross. Fight on foot. Hold L2 to aim, press R2 to fire, Down to reload and L1 for the wheel. Collect crates to unlock guns. R1 throws a grenade once supplied. Open-world Outbreak remains a separate mode.

swarm.cjs extracts Swarm35 and its dependencies from dev-87 app.js during conversion. QuickJS runs wave progression, variants, damage, armour, scoring, pickups and bosses. swarm.js bridges inputs and native state. The port still approximates grenade trajectory, hit detection, movement, weather, effects and the HUD. Records and achievements are not persisted. The infected converter samples 12 clips from the original skeletons. Native animation uses a subset for locomotion and attacks, with a maximum of four high-detail infected nearby. Other characters still use simpler motion.

Run `node ps5-native/parity/swarm.test.cjs game/www` from the repository root. The [scripted test](tests/swarm08.txt) forces kills through eight waves. The [Linux host test](tests/host08.txt) checks three waves including a boss and reset. These tests do not assess difficulty or console performance. See [first person](../Infected-08-Linux.jpg), [third person](../Swarm-08-Linux.jpg) and [image verification](tests/package08.txt).

## Native Outbreak changes

The seven firearms use the original Swarm order and quantised models. The converter reads dev-87 magazine capacity, reload time, rate, damage, pellet count, spread, range, head multiplier, aim FOV, sensitivity and kick. Each starts unlocked with a loaded magazine and three spares for testing. Weapon switching cancels reload. The wheel pauses simulation. Aim switches to first person. The renderer adds a camera-space model, recoil, a day/night sky and moving cloud cover. Shot and reload effects are grouped by weapon class.

These are native approximations. The test loadout, 68 HP infected, aim transition, spread distribution, body and head bounds, full-magazine reloads and control shortcuts differ from the full game. Occlusion uses terrain and rasterised walls. Vehicles and props do not yet block shots. The viewmodel has no hands or third-person attachment. Inventory persistence, grenade handling, pickups and the complete wave system remain open.

## Graphics

This preview uses wgpu 30.0.1, a native WebGPU implementation, with the GL backend on the existing console EGL context. Rust creates the device, loads WGSL for both pipelines, uploads geometry and textures and submits render passes at 1920×1080. The C++ presentation step blits the result to the screen. There is no direct-render fallback. This does not expose navigator.gpu to the original Three.js runtime. The Linux test used Mesa llvmpipe software rendering. Hardware status is unknown.

For console testing check the log for “native wgpu ready”, “County loaded” and “RTC first frame”, then open Options and check the menu and movement. If it exits, keep the last log before retrying. The compatibility code delegates versioned FreeBSD stat functions to the SDK and disables module enumeration for panic backtraces.

## Player animation

The build converts eight clips in characters/cal.glb to sampled joint matrices. The native player uses 54 joints, 22,444 weighted vertices and the original 1024-pixel base texture. The conversion centres root motion and places the lowest vertex on the ground. The native game blends and skins poses on the CPU and updates the wgpu vertex buffer. NPCs retain simplified procedural movement. Outbreak melee uses approximate timing and damage. It does not implement the complete Android combat system.

## Controls

The title uses the original menu/home.webp artwork. Use up/down and Cross for Free Roam, Play Options or Controls. Circle returns from Controls. During play, D-pad Up opens the district map. Use up/down to select, left/right to skip ten, L1/R1 for zoom, Cross to mark a district, Square to clear or Circle to cancel. A marker on the minimap shows the direction and distance. There is no turn-by-turn routing. The map is drawn from 559,917 original road segments. It pauses the simulation.


Options opens the play menu and cancels pending changes when pressed again. Use up/down to select and left/right to change. L2 skips ten destinations. Cross starts the selected mode from scratch. Choose free roam, time trial, open-world outbreak or Endless Swarm. Select a district in free roam or outbreak and a route in time trial.

L3 toggles crouch on foot. Circle punches and Square kicks. Only infected take melee damage. Left stick moves or steers. Right stick turns and tilts the camera. R3 cycles the camera distance. Cross sprints. Triangle enters the selected vehicle or exits at low speed. R2 accelerates and L2 brakes or reverses. Square is the handbrake. In Outbreak on foot, L2 aims and R2 fires. Hold L1 and point the right stick to select a weapon. Release L1 to equip or press Circle to cancel. D-pad Left/Right cycles weapons and Down reloads. Cross restarts after death or the finish.

## What runs

Preview 08 requires all 6,035 world tiles. The dev-87 worker generated 500,574,981 vertices and 28,637 sign records for the five geometry categories in detail.cjs. The native loader streams a 3 by 3 neighbourhood. Meshes use centimetre quantisation and simplified colours, materials, signs and windows. Terrain, vegetation, collision and elevation still rely in part on the earlier base conversion. Bridge heights may disagree with collision. Loading is synchronous and can stall on crossing a tile boundary. No console performance measurements exist.
* A native wgpu scene streams a 3 by 3 tile neighbourhood from all 6,035 manifest entries. The converter reads the dev-87 road network, heights, tree and lamp samples, paths, land cover, water polygons and building footprints. It uses the worker's polygon triangulation function. The result simplifies materials, bridges, roofs and vegetation. The 206 district spawns use nearby road points. Each original race line also paints a traversable corridor on the simplified terrain.
* The native menu, minimap, basic time trials, movement, ambient vehicles, damage, walkers and rendering are separate implementations. The trials use all 22 dev-87 route lines and lap counts. There is no opponent AI or economy. Cal, 10 vehicle models, 12 pedestrian models, 11 infected models and the far airliner mesh are imported. Traffic follows short sections with no collision response or junction AI. Characters have limited procedural motion. The audio mixer uses four original effects.
* The executable includes QuickJS. It runs the original Incidents87 class extracted directly from dev-87 app.js, with bindings in events.js. This handles timing, escalating pressure, noise, skids and airliner events. Patrol, supply, full physics, flight effects and the original combat system are incomplete. Current outbreak combat is approximate and line-of-sight through buildings is not tested.
* No Android WebView is running. Story, full phone and HUD, interiors, original saves, multiplayer, complete physics, other sports and activities, most audio and the full JS game loop remain unavailable. The new title has not been tested on console.

## Original runtime check

Run `bash probe.sh /path/to/game/www /path/to/quickjs-2026-06-04` after building qjs and qjsc. The five top-level scripts compile to QuickJS bytecode on Linux. The unmodified app stops in app.js at line 1870 on window. Adding window and self aliases still leaves window.addEventListener unavailable. The probe intentionally returns the real failure. A working browser interface and WebGPU renderer, workers, Web Audio, WebAssembly physics and compatible storage are needed for the original runtime. Compiling the modules alone does not supply those services. The probe outputs are excluded from the title.

For a more advanced experiment, see [the live scene test](runtime/README.md). This is independent of the older probe.

## Build

The [branch instructions](../README.md) restore Preview 06. Reuse its assets/detail.bin for Preview 08 and rebuild from source below. For recompiling from source, first use the same instructions to generate detail.bin. The 301-tile file from Preview 04 is incompatible. For a new map or a converter change, use a clean cache and rebuild the base map before generating detail.


The Rust build used nightly 1.103.0 (6537fe452) with rust-src in a dedicated toolchain. In that copy of library/std/src/sys/fs/unix.rs the FreeBSD initializer was changed to `d_ino: (*entry_ptr).d_fileno as u64,` for FreeBSD 11. The unmodified target specification comes from [Ruffle-Flash-PS5](https://github.com/ZiZc3/Ruffle-Flash-PS5) with the project licence in gpu/TARGET-LICENSE.txt.

Use a disposable Linux copy of [native-app boilerplate](https://github.com/BlackBearRevived/ps5-native-app-boilerplate/tree/1b8dc0181f8cbfefdea43985cdc84967f5500ee1). The script changes that copy's build tooling, linker script and SDK imports. Use [PS5 OpenGL 1.0.5](https://github.com/BlackBearRevived/ps5-opengl/releases/tag/v1.0.5) source plus the matching unpacked SDK. Install the boilerplate requirements including LLVM, Ninja and Make, Node 24 and ImageMagick convert. The tested compiler was LLVM 19.1.7 with the LLVM 18 tool names on PATH, and the boilerplate selected payload SDK v0.50. Use a fresh build tree after changing source assets.

```sh
# For the quickest rebuild extract assets/detail.bin from the PS5 folder.
export RTC_DETAIL=/absolute/path/to/PPSA99194/assets/detail.bin
export PS5_OPENGL_PREFIX=/absolute/path/to/ps5-opengl-sdk-1.0.5/sdk
export RTC_PAC=/path/to/pacbrew/sysroot/user/homebrew
export RTC_FONT=/path/to/Inter_700Bold.ttf
bash ps5-native/parity/build.sh game/www /path/to/disposable-boilerplate /path/to/ps5-opengl-1.0.5
```

Output is dist/PPSA99194.zip inside the disposable copy. The test build used assets/www from Run-the-County-1.9.20-dev-87.apk. To reproduce from that APK, extract assets/www and supply that directory as argument one.


Additional dependencies include Python 3 with NumPy, SciPy and Pillow, FFmpeg, Inter Bold and the QuickJS headers and static library from PacBrew v0.40.2. The test used QuickJS 2026-06-04. See [QuickJS](https://bellard.org/quickjs/) and the dependency licences. CREDITS.txt and the font licence are included with the assets. Map data © OpenStreetMap contributors under ODbL, heights include Environment Agency public sector data. Generic passenger car pack by Comrade1280 and Citizen NPC Pack 1 by 00amza on Sketchfab under CC BY 4.0, converted to vertex colours.

## Checks

From the built title's assets directory, set SRC to the absolute parity source folder and Q to a Linux QuickJS source folder after building libquickjs.a. Use Mesa and zlib on Linux.

```sh
python3 "$SRC/audit.py" county.bin
(cd "$SRC/gpu" && cargo build --locked --lib)
python3 "$SRC/weapons.py" /path/to/game/www ./stats.hpp /tmp/rtc-check-guns.bin
cmp guns.bin /tmp/rtc-check-guns.bin
python3 "$SRC/infected.py" /path/to/game/www /tmp/rtc-check-infected.bin
cmp infected.bin /tmp/rtc-check-infected.bin
g++ -I. -std=c++20 -O2 -DHOST -I"$PS5_OPENGL_PREFIX/include" -I"$Q" "$SRC/main.cpp" "$Q/libquickjs.a" "$SRC/gpu/target/debug/libcounty_gpu.a" -ldl -lpthread -lz -o /tmp/rtc-host -l:libEGL.so.1 -l:libGL.so.1
EGL_PLATFORM=surfaceless /tmp/rtc-host
```

The audit inflates every tile and checks all 37,307 race samples. The host test renders scenes, tests movement and the mixer, advances through the route samples in sequence by setting positions, loads all district spawns, and simulates 155 seconds of outbreak with health restored each step. It does not prove that a human can finish each race or verify console audio, controller, memory and frame rate. The packaged executable passed the builder's integrity check.

## Mountable image

Use UFS2Tool v4.1 CLI. The Linux x64 self-contained release ZIP used here has SHA-256 5a0cd3f89a9a1255640f19e81eb213bcffbd274e14d4c402189aa3d18bd068af. From the repository root after the source build run

```sh
export UFS2TOOL=/absolute/path/to/UFS2Tool
python3 ps5-native/parity/package08.py /path/to/disposable-boilerplate/dist/PPSA99194 Run-the-County-PS5-Preview-08.ffpkg
```

The script creates a UFS2 filesystem image for compatible mount tools. It checks the title and version, complete map hash, filesystem magic and SHA-256 of every extracted file. Allow space for both the image and temporary extraction. This is a different format from an installer PKG. No physical console run has been verified.

Earlier Preview 07 evidence — [Street](../Street-07-Linux.jpg) · [Aiming](../Aim-07-Linux.jpg) · [Weapon wheel](../Wheel-07-Linux.jpg) · [Full Linux test](tests/host07.txt) · [Image verification](tests/package07.txt)

The Preview 07 captures came from a Linux smoke test with the nine local spawn tiles. The final run repeated the gameplay checks with all 6,035 tiles. The packaging test uses maxbpcg=1024 and density=32768 because automatic sizing in UFS2Tool v4.1 produced an unreadable root directory at full map size. Check the completed image with `UFS2Tool fsck_ufs -n Run-the-County-PS5-Preview-08.ffpkg`. Creation timestamps can change the image digest between builds. Compare extracted files against CONTENTS08.sha256.
