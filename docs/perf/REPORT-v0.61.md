# v0.61 performance report: the lag since v0.60, and racing speed (updated for v0.61.1)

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
| The v0.60 preload and loading screen removed: the warm-up is v0.59's again (cars and people drawn once, `compileAsync` in the background while the game draws) | `src/app.js`, `src/loading.js`, `www/index.html` (`src/prewarm.js` deleted) |
| WebGPU errors and a lost device recorded (Dev → Quick) and, repeated, a fallback to WebGL2 for the release instead of a blank screen; Low/Medium/High and the renderer in Dev → Quick | `src/main.js`, `src/app.js`, `src/devMenu.js` |
| The WebGPU fallback remembered per release (the real version, from `package.json`) | `tools/build.mjs`, `src/app.js` |
| Tile trees, bushes, lamps, every car model and the riders take instance matrices as vertex attributes (one shared shader each; uploads only on change) | `src/main.js`, `src/tiles.js`, `src/vehicles.js` |
| Sign atlas: only newly painted rows, copied in on the GPU, at most every 250 ms | `src/signs.js` |
| Race screen, overlays, speed lines, minimap size, steering wheel: write on change, out of the page while clear, one pre-drawn streak | `src/racing.js`, `src/raceFx.js`, `src/hud.js`, `www/hud.css` |
| Minimap redrawn only for a tile it was missing; the ring beyond fetched ahead | `src/mapView.js` |
| Half as many pedestrians; no running commentary feed (asked for) | `src/peds.js`, `src/police.js`, `src/emergency.js`, `src/wanted.js`, `src/vehicleFire.js`, `src/homeTV.js` |

## Measurements

### v0.49 against now (the biggest difference)

The Android wrapper, the post-processing chain, the quality budgets and the presets are unchanged since v0.49
(`tools/android`, `src/post.js`, `src/perf.js`, `src/graphics.js`). Per frame the world costs the same: *software
render (lavapipe, WebGL2), same frame on foot, medium*: v0.49 148 draw calls, 557k triangles, 18.1 ms main thread;
v0.59 147, 558k, 17.0 ms; v0.60.1 148, 575k, 15.4 ms. Driving the flythrough: v0.49 105 draws, 453k triangles, 43.5 ms;
v0.59 101, 447k, 37.5 ms; v0.60.1 107, 446k, 40.8 ms.

What did change is how shaders were built. *Software WebGPU (SwiftShader), Chrome's GPU watchdog on, as on a phone:*

| Build | Shader build | Result |
|---|---|---|
| v0.49 | a few pipelines a frame as things come into view (152 by 200 s), drawing all the while | ran throughout, no device loss |
| v0.59 | the same (145 by 100 s) | ran throughout |
| v0.60.1 | the preload: one frame with every hidden effect shown, ~340 pipelines at once | device lost 75 s after Play, every run; the game reloaded on WebGL2 |
| v0.61.0 | preload built asynchronously, but the loading screen held every frame until it lifted | device lost on the first frame after the loading screen lifted |
| **v0.61.1** | **as v0.49 (preload and loading screen removed)** | **in and playing 40 s after Play; a race at 70 mph with nitro, 83 frames, ~164 draws a frame; no GPU errors, no device loss** |

Shader sizes have grown since v0.49 (*software WebGPU, WGSL characters*): the building shader 89,948 → 105,770, the car
paint 83,653 → 89,084; but the car paint was built 41 times in v0.49 (once per car mesh) and now once (shared, below).

### Loading (software render, WebGL2, from Play until the game is playable)

v0.60.1: 117.6 s (the loading screen's 2-minute cap). v0.61.0: 52.4 s. v0.61.1 has no loading screen; on software
WebGPU it was playing 40 s after Play.

### Uploads to the GPU, race benchmark before (v0.60.1, software render, WebGL2)

Parked: 349 MB in 301 frames (1.16 MB a frame, ~545 buffer writes a frame). 30 mph: 1,071 MB in 902 frames. 70 mph:
1,178 MB in 901 frames, plus the whole 32 MB sign atlas once (82 ms on the main thread). Most of the per-frame bytes are
instance arrays re-sent every frame by the uniform-array instancing path, which the tiles and cars no longer use.
(The matching after run was stopped to chase the WebGPU failures; it is the next thing to re-run.)


## Still to measure on the phone (**device**)

Install the v0.61.1 APK, then:

1. **Dev → Quick**: the first line should read WebGPU. If it reads WebGL2, the fallback fired; the Live box then shows
   "WebGPU fell back: …" with the reason. A screenshot of that is what's needed to fix it.
2. **Dev → Race benchmark + GPU timing** (three passes round Woodley Streets: parked, 30 mph, 70 mph with nitro): the
   toast gives the 70 mph average, 1% low and worst frame, and the full log is saved to the app's files folder
   (`adb pull /sdcard/Android/data/uk.greencounty.game/files/`). That log has GPU time per pass on WebGPU, which this
   container cannot measure.
