# Run the County • PS5 Preview 02

Partial port from 1.9.20 dev-87. This is a separate native title, PPSA99188. Test 01 remains PPSA99187. Use your working folder-title workflow. Check that the new ID is unused. Keep assets and sce_module next to eboot.bin. The title reads assets from /app0/assets and the runtime attempts to log to /download0/rtc-native02.log. It does not import, change or persist saves.

## Controls

Options opens the play menu and cancels pending changes when pressed again. Use up/down to select and left/right to change. L2 skips ten destinations. Cross starts the selected mode from scratch. The three modes are free roam, time trial and open-world outbreak. Select a district in free roam or outbreak and a route in time trial.

Left stick moves or steers. Right stick turns the horizontal camera. R3 cycles the camera distance. Cross sprints. Triangle enters the selected vehicle or exits at low speed. R2 accelerates and L2 brakes or reverses. Square is the handbrake. In outbreak R2 on foot fires at the nearest infected within a forward cone. Cross restarts after death or the finish.

## What runs

* A native OpenGL scene streams a 3 by 3 tile neighbourhood from all 6,035 manifest entries. The converter reads the dev-87 road network, heights, tree and lamp samples, paths, land cover, water polygons and building footprints. It uses the worker's polygon triangulation function. The result simplifies materials, bridges, roofs and vegetation. The 206 district spawns use nearby road points. Each original race line also paints a traversable corridor on the simplified terrain.
* The native menu, minimap, basic time trials, movement, ambient vehicles, damage, walkers and rendering are separate implementations. The trials use all 22 dev-87 route lines and lap counts. There is no opponent AI or economy. Cal, 10 vehicle models, 12 pedestrian models, three infected models and the far airliner mesh are imported. Traffic follows short sections with no collision response or junction AI. Characters have limited procedural motion. The audio mixer uses four original effects.
* The executable includes QuickJS. It runs the original Incidents87 class extracted directly from dev-87 app.js, with bindings in events.js. This handles timing, escalating pressure, noise, skids and airliner events. Patrol, supply, full physics, flight effects and the original combat system are incomplete. Current outbreak combat is approximate and line-of-sight through buildings is not tested.
* No Android WebView is running. Story, full phone and HUD, interiors, original saves, multiplayer, complete physics, other sports and activities, most audio and the full JS game loop remain unavailable. The new title has not been tested on console.

## Original runtime check

Run `bash probe.sh /path/to/game/www /path/to/quickjs-2026-06-04` after building qjs and qjsc. The five top-level scripts compile to QuickJS bytecode on Linux. The unmodified app stops in app.js at line 1870 on window. Adding window and self aliases still leaves window.addEventListener unavailable. The probe intentionally returns the real failure. A working browser interface and WebGPU renderer, workers, Web Audio, WebAssembly physics and compatible storage are needed for the original runtime. Compiling the modules alone does not supply those services. The probe outputs are excluded from the title.

## Build

Use a disposable Linux copy of [native-app boilerplate](https://github.com/BlackBearRevived/ps5-native-app-boilerplate/tree/1b8dc0181f8cbfefdea43985cdc84967f5500ee1). The script changes that copy's build tooling, linker script and SDK imports. Use [PS5 OpenGL 1.0.2](https://github.com/BlackBearRevived/ps5-opengl/releases/tag/v1.0.2) source plus the matching unpacked SDK. Install the boilerplate requirements including LLVM, Ninja and Make, Node 24 and ImageMagick convert. The tested compiler was LLVM 19.1.7 with the LLVM 18 tool names on PATH, and the boilerplate selected payload SDK v0.50. Use a fresh build tree after changing source assets.

```sh
export PS5_OPENGL_PREFIX=/absolute/path/to/ps5-opengl-sdk-1.0.2/sdk
export RTC_PAC=/path/to/pacbrew/sysroot/user/homebrew
export RTC_FONT=/path/to/Inter_700Bold.ttf
bash ps5-native/preview02/build.sh game/www /path/to/disposable-boilerplate /path/to/ps5-opengl-1.0.2
```

Output is dist/PPSA99188.zip inside the disposable copy. The test build used assets/www from Run-the-County-1.9.20-dev-87.apk. To reproduce from that APK, extract assets/www and supply that directory as argument one.


Additional dependencies include Python 3 with Pillow, FFmpeg, Inter Bold and the QuickJS headers and static library from PacBrew v0.40.2. The test used QuickJS 2026-06-04. See [QuickJS](https://bellard.org/quickjs/) and the dependency licences. CREDITS.txt and the font licence are included with the assets. Map data © OpenStreetMap contributors under ODbL, heights include Environment Agency public sector data. Generic passenger car pack by Comrade1280 and Citizen NPC Pack 1 by 00amza on Sketchfab under CC BY 4.0, converted to vertex colours.

## Checks

From the built title's assets directory, set SRC to the absolute preview02 source folder and Q to a Linux QuickJS source folder after building libquickjs.a. Use Mesa and zlib on Linux.

```sh
python3 "$SRC/audit.py" county.bin
g++ -std=c++20 -O2 -DHOST -I"$PS5_OPENGL_PREFIX/include" -I"$Q" "$SRC/main.cpp" "$Q/libquickjs.a" -lz -o /tmp/rtc-host -l:libEGL.so.1 -l:libGL.so.1
EGL_PLATFORM=surfaceless /tmp/rtc-host
```

The audit inflates every tile and checks all 37,307 race samples. The host test renders scenes, tests movement and the mixer, advances through the route samples in sequence by setting positions, loads all district spawns, and simulates 155 seconds of outbreak with health restored each step. It does not prove that a human can finish each race or verify console audio, controller, memory and frame rate. The packaged executable passed the builder's integrity check.

Tested eboot.bin SHA-256 is e90358284148a80b4f977af5a804f5794d9ede9a349c6f336d119ee30c37a29d.
