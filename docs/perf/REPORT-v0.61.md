# v0.61 performance report: the lag since v0.60, and racing speed

Every figure below says where it came from. Nothing here is a phone measurement unless it says **device**: this
container has no GPU. The browser here renders in software (lavapipe through ANGLE for WebGL2, SwiftShader for
WebGPU), so its frame times and GPU costs say nothing about a phone. What does carry over: draw calls, triangles,
how many shaders and pipelines get built and when, bytes sent to the GPU, the main thread's own work (layout, style,
canvas, JavaScript), and whether the GPU device survives loading.

## What was wrong, in order of impact

1. **WebGPU lost its device while loading, and the game then stayed on WebGL2 for good** (*software WebGPU,
   SwiftShader*). v0.60 added a warm-up that drew one frame with every hidden effect showing. That frame built about
   340 GPU pipelines at once, synchronously. v0.59 built about 145 as things came into view. On WebGPU, v0.60.1 lost
   its device 75 s after Play, every run; v0.59 never did. The game's fallback then reloaded it on WebGL2 and saved that
   under a key fixed at `0.6.0`, so one failure kept a device on WebGL2 for every later version, v0.59 included. That
   matches "0.59 might not be good either since today".
2. **Shaders built as the town streamed in** (*software WebGPU: pipelines counted per material and object*). three.js
   r186 gives each instanced mesh its own shader: the instance matrices are a uniform array whose name carries the
   mesh's id (`NodeBuffer_161603` vs `NodeBuffer_174479` in otherwise identical WGSL). So every tile's trees, trunks,
   bushes and lamps needed new pipelines (and shadow pipelines) when it arrived: a stall per tile, more the faster you
   drive. The same rule built the 89 KB car shader once per car model. The arrays were also re-sent to the GPU every
   frame, though trees never move.
3. **The shop-sign atlas re-uploaded whole** (*code: 2048 x 4096 RGBA canvas*). Every tile that streamed in with a new
   shop board sent all 32 MB again.
4. **The race screen worked the page every frame** (*code and Chrome trace*): about 20 text and style writes a frame
   whether changed or not; a drop-shadow filter over the bar whose clock ticks every frame; four full-screen overlays
   (speed lines, nitro edge, tow tint, checkpoint flash) left in the page while clear, so they were composited every
   frame; the speed lines making 90 gradient objects a frame; and the minimap reading its size off the page every frame
   after those writes, which forced a layout.
5. **Minimap redraws** (*code*): its cached map was redrawn whenever any map tile arrived (at speed, all the time),
   though most land outside it.

## What changed

| Fix | Files |
|---|---|
| Shaders built by `compileAsync` alone, one pipeline at a time, the loading bar following it; no all-showing warm frame; hidden things restored as soon as the list is taken; no frames drawn behind the loading screen meanwhile; it stays up while the build progresses (2 min at most) | `src/app.js`, `src/prewarm.js` |
| The WebGPU fallback remembered per release (the real version, from `package.json`) | `tools/build.mjs`, `src/app.js` |
| Tile trees, bushes, lamps, every car model and the riders take instance matrices as vertex attributes (one shared shader each; uploads only on change) | `src/main.js`, `src/tiles.js`, `src/vehicles.js` |
| Sign atlas: only newly painted rows, copied in on the GPU, at most every 250 ms | `src/signs.js` |
| Race screen, overlays, speed lines, minimap size, steering wheel: write on change, out of the page while clear, one pre-drawn streak | `src/racing.js`, `src/raceFx.js`, `src/hud.js`, `www/hud.css` |
| Minimap redrawn only for a tile it was missing; the ring beyond fetched ahead | `src/mapView.js` |
| Tiles built 24 ms a frame behind the loading screen | `src/app.js` |
| Half as many pedestrians; no running commentary feed (asked for) | `src/peds.js`, `src/police.js`, `src/emergency.js`, `src/wanted.js`, `src/vehicleFire.js`, `src/homeTV.js` |

## Measurements

<!-- MEASUREMENTS -->

## Still to measure on the phone (**device**)

Install the v0.61.0 APK, then:

1. **Dev → Renderer line**: it should read WebGPU. If it reads WebGL2, the fallback fired again this release; please
   send a screenshot of the Dev panel.
2. **Dev → Race benchmark + GPU timing** (three passes round Woodley Streets: parked, 30 mph, 70 mph with nitro): the
   toast gives the 70 mph average, 1% low and worst frame, and the full log is saved to the app's files folder
   (`adb pull /sdcard/Android/data/uk.greencounty.game/files/`). That log has GPU time per pass on WebGPU, which this
   container cannot measure.
