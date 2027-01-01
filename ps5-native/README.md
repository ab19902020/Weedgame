# Run the County • Reading Test 01

Private console test based on dev-87. The executable is a native C++ OpenGL application. Node runs the original worker offline at build time. No Android runtime or browser is used on the console.

## Testing the folder

Use a console already set up for native folder homebrew. Extract the archive and transfer the whole PPSA99187 folder to /data/homebrew/ using your existing folder workflow. Check the ID is unused before copying. Launch through your native title manager. An uploader by itself only transfers files. The test expects its assets mounted under /app0 and cannot run as a standalone ELF. There is no Android save import or save writing. If the runtime can open /download0/rtc-native.log it records initialisation and the first frame. A new launch replaces the log.

Start at King's Road. Move with the left stick, turn with the right stick and hold Cross to sprint. Triangle enters the blue compact within 4.2 metres. Steer with the left stick. R2 accelerates and L2 brakes then reverses. Drive within four metres of the amber marker to turn it green. Triangle exits when the space beside the car is clear. Options resets the scene. Close through the system UI.

## Scope

* Phase 1 has a 1920 × 1080 offscreen colour/depth target, presentation and pad polling. Physical console startup, frame rate, axis layout, reconnection and firmware 14.40 compatibility still need verification.
* Phase 2 bakes nine 256 m tiles around -29_-10, terrain heights, building geometry, roads, some plants, structures, water and markings. The preview uses simplified materials, vertex colours and a modified Cal bind pose. Only the compact and Cal are imported. Buildings can show facade artefacts. No interiors or streaming.
* Phase 3 is new test logic. It includes walking, simple acceleration and steering, a coarse wall grid, one pedestrian following the road and a checkpoint. The original simulation, Rapier physics, animations, traffic, AI, missions, menus, audio and saves are pending. Terrain sampling does not handle multiple road levels. The pedestrian can clip or walk through vehicles.

## Build

Use a disposable Linux copy of [native-app boilerplate](https://github.com/BlackBearRevived/ps5-native-app-boilerplate/tree/1b8dc0181f8cbfefdea43985cdc84967f5500ee1). The script changes that copy's build tooling, linker script and SDK imports. Use [PS5 OpenGL 1.0.2](https://github.com/BlackBearRevived/ps5-opengl/releases/tag/v1.0.2) source plus the matching unpacked SDK. Install the boilerplate requirements including LLVM, Ninja and Make, Node 24 and ImageMagick convert. The tested compiler was LLVM 19.1.7 with the LLVM 18 tool names on PATH, and the boilerplate selected payload SDK v0.50. Use a fresh build tree after changing source assets.

```sh
export PS5_OPENGL_PREFIX=/absolute/path/to/ps5-opengl-sdk-1.0.2/sdk
bash ps5-native/build.sh game/www /path/to/disposable-boilerplate /path/to/ps5-opengl-1.0.2
```

Output is dist/PPSA99187.zip inside the disposable copy. The test build used assets/www from Run-the-County-1.9.20-dev-87.apk. To reproduce from that APK, extract assets/www and supply that directory as argument one.

## Linux check

From a temporary directory containing reading.bin from the title's assets, with Mesa installed, run

```sh
g++ -O2 -DHOST -I"$PS5_OPENGL_PREFIX/include" /path/to/ps5-native/main.cpp -o host -l:libEGL.so.1 -l:libGL.so.1
EGL_PLATFORM=surfaceless ./host
```

The test renders walk.ppm and drive.ppm, simulates entry, driving to the goal, exiting, resetting and walking, and checks map bounds. It does not use the console pad, compositor or PS5 graphics driver. Test 01 passed this check and the builder's executable integrity checks.

## Credits

Game data comes from Run the County dev-87. Generic passenger car pack by Comrade1280 (Sketchfab, CC BY 4.0), converted to vertex colours. See the original game credits for map and character sources. The external OpenGL and native boilerplate projects include their own GPL-3.0-or-later licence and third-party notices. The links above identify the dependency source. No console SDK binaries are stored in this branch.
