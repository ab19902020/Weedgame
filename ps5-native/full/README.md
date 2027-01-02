# Run the County • full port, Preview 13

Title **PPSA99199**, separate from every earlier preview. It runs the game's own 1.9.20 dev-87 script (`game/www/app.js`) on the console, with native code standing in for the browser underneath. Missions, menus, phone, shops, saves, traffic and so on are the original code, not rewrites.

![The game's opening, run on Linux from the assembled title](../Full-13-Linux.jpg)

**It has never run on a PS5.** Everything below was checked on Linux with software graphics. Whether a 14.40 loader starts it is unknown.

## Get the title

```sh
python3 ps5-native/assemble13.py /tmp/rtc13
```

This needs only Python 3.11 and this repository. It joins the overlay in `packages/` with `game/www`, checks all 11,634 files and leaves a 715 MB folder, `PPSA99199`. Copy the folder the way you installed the earlier previews. There is no signed PKG. The log is `/download0/rtc-full.log`, and saves are kept in `/download0`. It never touches an Android save.

## How it works

| Browser part | Here |
|---|---|
| JavaScript | QuickJS 2026-06-04, one engine per worker thread |
| WebGL 2 | `src/gl.cpp` on ps5-opengl (GL 4.6). The game's Three.js and shaders run unchanged |
| Page, CSS, HUD, menus | `web/tree.js` mirrored into Blitz (`ui/`), drawn on its own thread |
| Canvas 2D | `ui/`, tiny-skia and parley |
| Web Audio | `src/sound.cpp`, with Opus, MP3, Vorbis and WAV |
| WebAssembly (Rapier physics, mesh decoding) | translated to C by `wasm.cjs` and compiled in |
| localStorage, IndexedDB | files, `web/store.js` |
| Gamepads | `src/pad.hpp`. Left half of the touchpad is Share |
| Reload | `endPage` in `src/main.cpp` starts a new engine inside the same process |

`prepare.cjs` makes the few build-time changes to the script: road network and other fixed results are worked out beforehand (`capture.cjs`), and two shader-building helpers are native (`src/hot.cpp`).

## Checked on Linux

* From the assembled folder: title, Cross on Fresh start, restart, the town loads with the HUD, Cal walks with the stick, saves are written.
* `tests/sound.js`, `tests/wasm.js` and `tests/hot.js` pass. Copy one into the run folder and start with `TEST=<file>`. The third compares the native helpers with the game's own code.
* The console executable links with no missing symbols.

## Known gaps

* **Speed.** In town the script takes about 70 ms a frame at the lowest settings on a 2.1 GHz server core, without drawing. The console's core should be faster, but by how much is unmeasured. Expect a low frame rate, and a wait of a minute or so while the town loads.
* The character maker and the two mini-games that open as separate pages do not run. Typing has no on-screen keyboard. Online play has no connection.
* Missions, shops and most menus have not been played through here.
* `audio: traffic TypeError` in the log comes from the original game and is harmless.

## Build

`build-host.sh` makes the Linux version, then `build-ps5.sh` the console one. `quickjs.sh` builds the script engine and `opus.sh` Opus. The paths at the top of `build-host.sh` are those of the machine it was written on. `package13.py` makes the overlay, with licences collected by `licences.py`.
