# Run the County • full port, Preview 14

Title **PPSA99200**, separate from every earlier preview. It runs the game's own 1.9.20 dev-87 script (`game/www/app.js`) on the console, with native code standing in for the browser underneath. Missions, menus, phone, shops, saves, traffic and so on are the original code, not rewrites.

![A street in the town, drawn on Linux with the console's High preset](../Street-14-Linux.jpg)

**It has never run on a PS5.** Everything below was checked on Linux with software graphics. Whether a 14.40 loader starts it is unknown.

## Get the title

```sh
python3 ps5-native/assemble14.py /tmp/rtc14
```

This needs only Python 3.11 and this repository. It joins the overlay in `packages/` with `game/www`, checks every file and leaves the folder `PPSA99200`. Copy the folder the way you installed the earlier previews. There is no signed PKG. The log is `/download0/rtc-full.log`, and saves are kept in `/download0`. It never touches an Android save.

Three empty files in `assets` change the picture if the television or the speed asks for it: `1080p`, `1440p` and `60hz`.

## New since Preview 13

**Play**

* No touch controls anywhere. The developer menu opens from the game's settings as well as from the map.
* The pages that open inside the game take the controller: casino tables, the home console's games, the character maker. Typing brings up a keyboard.
* The home console's own racer and football are drawn in 3D, which Preview 13 could not do.
* DualSense (`dualsense.cjs`, `src/feel.hpp`, `src/pad.hpp`). The brake, the throttle, each kind of gun and the fishing line have their own trigger resistance, and the throttle shakes at the red line. Engine, road, gear changes, skids, steps, landings and shots are felt in the grips. The phone, magazines, bolts and the crack of a shot are heard from the controller. Settings: *Trigger resistance*, *Haptic feedback*, *Controller speaker*.

**Picture** (`graphics.cjs`, `surfaces.cjs`, `houses.cjs`)

* 4K output, drawn inside at 40 to 75 per cent of that a side and sharpened up, as the frame time allows. 120 Hz where the television takes it.
* *Extra pictures for smoother motion* (a setting, on). While the script works on the next picture, the last one is drawn again from where the camera has got to, using its depth. These are shown pictures, not game frames: controls answer at the script's own rate. People and cars that move by themselves do not move in between.
* Walls, roofs and paving from pictures four times the size, with true depth: joints are sunk and shade themselves.
* Houses get built sills, lintels, surrounds, hoods, plinths, courses, quoins, pipes, vents and dishes in place of painted ones, and the loose bits that hung on bare walls are gone.
* Buyable houses are made of brick, slate, boards and render in place of plain paint, and no longer stand inside another house.
* Light that has bounced once off sunlit ground and walls, light shafts, softer and longer shadows, more contact shadow, wet streets that mirror what stands in them.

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

`prepare.cjs` makes the build-time changes to the script: road network and other fixed results are worked out beforehand (`capture.cjs`), two shader-building helpers are native (`src/hot.cpp`), and the changes above are patched in. The files in `game/www` stay as they are. About 2,700 of the script's busiest functions are translated to C (`aot/`).

## Checked on Linux

* Driving, shooting, races, casino roulette, the home console's menus, the character maker, saves and the developer menu, all with a simulated controller.
* Trigger effects change with brake, throttle and weapon, and the haptic and speaker sounds are written and not silent. Nobody has felt or heard them on a real controller.
* Streets, houses, a rainy night and a buyable townhouse were looked at in still pictures at High.
* An in-between picture is nearer to the picture that follows than the one before it is.
* The console executable links with no missing symbols.

## Known gaps

* **Speed.** Standing in the busy town at the lowest settings, the script alone takes 50 to 60 ms for a typical frame and about 75 ms on average on a 2.1 GHz server core, without drawing. That is 13 to 20 real frames a second there. The console's core should be faster, but by how much is unmeasured, and so is the time the graphics take. 120 real frames a second at 4K is not to be expected.
* Online play has no connection.
* Text fields inside the framed pages and a restart after changing the graphics preset were not tested.
* Missions have not been played through here from beginning to end.
* `audio: traffic TypeError` in the log comes from the original game and is harmless.

## Build

`build-host.sh` makes the Linux version, then `build-ps5.sh` the console one. `quickjs.sh` builds the script engine and `opus.sh` Opus. The paths at the top of `build-host.sh` are those of the machine it was written on. `package14.py` makes the overlay, with licences collected by `licences.py`.
