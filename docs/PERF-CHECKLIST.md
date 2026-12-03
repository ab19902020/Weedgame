# Performance checklist · collecting real device numbers

Nobody has measured Green County on a phone yet. The target is the **Honor Magic 6 Pro at 30 fps**. The quality budgets in `src/perf.js` (`BUDGETS.low / medium / high`) are design targets, not measurements. This checklist turns them into real numbers.

Figures from the development container (SwiftShader software GL on a Xeon VM) are useful only for counting draw calls and triangles, which don't depend on the GPU. Its frame times say nothing about phones.

## Before you start

1. Install the APK you built after merging (`npm run apk`) and uninstall older Green County builds first.
2. Charge to at least 50 %, turn off battery saver, close other apps, and let the phone cool to room temperature. Note the room temperature and whether the phone was on charge.
3. Launch the game and open **Dev**. The line near the bottom says `Renderer WebGPU` or `Renderer WebGL2` and the quality preset. **Write down the backend shown.** If WebGPU failed, the game falls back to WebGL2 and remembers that.

## Run the flythrough

The flythrough drives a fixed road route, **Woodley precinct → A3290 → Reading town centre** (7.0 km at 14 m/s, about 8½ minutes), in wall-clock time. Every run covers the same streets in the same time, so you can compare runs directly.

1. Open **Dev → World → Perf flythrough**. A toast shows the route length. Don't touch the screen until it finishes. **Stop flythrough** on the same row aborts it, and a partial log is still saved.
2. When it finishes, a toast shows `Saved /storage/emulated/0/Android/data/uk.greencounty.game/files/perf-<timestamp>.json` with average fps, p95 frame time and stalls. Your brother returns to where he was. The flythrough position is never saved.
3. Do **three runs** per configuration. The first run warms the shader cache, so report runs 2 and 3:
   * medium + WebGPU (the default, if WebGPU works)
   * medium + WebGL2 (**Dev → Use WebGL2**)
   * low + whichever backend is faster (start a browser build with `?quality=low`; on the APK, see "Quality on the APK" below)
4. Optional: tap **Perf overlay** to watch fps, p95, draws, triangles, heap and pixel ratio live, and use **Save perf log** for a free-roam session log.

## Get the files

```bash
adb pull /sdcard/Android/data/uk.greencounty.game/files/ ./perf-logs/
node tools/test/perf-summary.js perf-logs/perf-*.json     # Markdown table of every log
```

## What to read in each log

| Field | Meaning | Target (medium) |
|---|---|---|
| `backend`, `gpu`, `userAgent` | what produced the numbers; quote these with every figure | — |
| `summary.fps` | mean fps over the whole route | ≥ 30 |
| `summary.p95` / `p99` | 95th / 99th percentile frame time (ms) | p95 ≤ 40 ms |
| `summary.stalls` | frames over 100 ms (hitches; mostly tile streaming and shader compiles) | ≤ 1 per km after warm-up |
| `summary.heapMaxMB` | peak JS heap (Chrome/WebView only; null elsewhere) | < 450 MB |
| `summary.drawCallsP95`, `trisP95` | render cost incl. shadow pass | ≤ 220 draws, ≤ 600k tris |
| `legs[]` | the same stats per leg (residential Woodley vs A3290 vs town centre) | — |
| `samples[]` | every 2 s: position, fps, p95, draws, tris, heap, pixel ratio, tiles loaded and pending, cars, people | — |

The dynamic resolution moves the pixel ratio between the preset's min and max to hold about 30 fps. A run that "holds 30 fps" at `pr` 0.7 isn't the same as one at 1.35, so read `samples[].pr` alongside fps.

## Report back

Fill in one row per run and put it in `docs/COVERAGE.md` (performance section) with the date:

| Date | Phone | Backend | Quality | Run | fps | p95 ms | stalls | heap max MB | draws p95 | min pr | Notes (temp, charging) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| | Honor Magic 6 Pro | | | | | | | | | | |

## If it's too slow

In order of payoff (all in `src/perf.js` budgets unless noted):

1. Drop `pixelRatio` min/start for the preset.
2. Reduce `shadow.size` / `shadow.extent`, or switch shadows off.
3. Reduce `r1` (LOD1 radius) and `r0` (LOD0 radius).
4. Reduce `treeDist`, `lampDist`, `markDist`, `signDist`.
5. Lower `vehicles` / `people` (simulation cost; look for high frame times where `samples[].vehicles` is high).
6. Lower `cloudSteps` (sky raymarch, fill-rate bound).

## Quality on the APK

The APK opens `index.html` without query parameters, so touch devices start on **medium**. To try `low` or `high` on the phone, connect Chrome DevTools (`chrome://inspect`) to the WebView and run `location.search = '?quality=low'`. The setting lasts until the app restarts.

## v0.99 pass (measured in the container: per-system timers, draw lists, GL call and allocation sampling)

- **Empty instanced pools aren't drawn** (`main.js`, renderer `_projectObject`): an `InstancedMesh` with `count === 0` cost a full draw call (uniform uploads, pipeline bind) in every pass.
- **Two-sided unlit / additive effects draw once** (`forceSinglePass`): three draws a transparent `DoubleSide` material twice, back then front. Markers, beams, glow cards and similar are flat or order-free, so once gives the same picture. Main-pass draw calls in the test scene went from 95 to 78.
- **Bloom at quarter resolution on Medium** (`bloomScale` in the budget): its 13 passes now cover a quarter of the pixels they did. High keeps half.
- **Minimap at about 30 Hz** (`hud.js`) instead of every frame: it was the HUD's biggest cost (about 1 ms a frame). The HUD's buttons are also written only when they change.
- **Sky light integration twice a second** (`weather.js`), down from five times, with no new `Color` objects each frame.
- **Pedestrian kerb check on a quarter of the crowd each frame** (`peds.js`). `network.nearest` no longer allocates a result object for each closer segment it finds.
- Still to do on a device: three's per-draw uniform uploads (about 3 to 4 per draw) are the largest CPU cost in `renderer.render`. Fewer draw calls is the lever.

## v1.0: the graphics lab (Dev → Graphics → Lab · compare on this phone)

Every new feature has an A/B switch, saved on the phone (`gfxLab.js`; for automated runs, `?lab_<name>=…`). Switches marked ↻ restart the renderer.

| Switch | Default | What it does |
|---|---|---|
| Upscaler ↻ | GSR | Snapdragon Game Super Resolution (`gsr.js`, Qualcomm's SGSR 1, BSD-3) inside the final draw, instead of FSR 1's two extra full-screen passes. Flat areas cost one sample; edges get a 12-tap Lanczos-shaped luma reconstruction. Looks the same as FSR 1 at 60% scale. |
| Sun shadows ↻ | two levels | `sunShadow.js`: the old sharp box plus a 3× wider map that is redrawn every 6th frame (every 2nd while driving), when the sun steps, and every 24 frames regardless. Before, there was no sun shadow past the box (36 m on Medium); now it reaches the end of the street. Not on Low. |
| Contact AO | on | `contactAO.js`: soft darkening at the foot of walls, in alleys and yards, and under canopies. Baked on the CPU from the shelter raster (1 m cells, 256 m around you), which is now kept up in dry weather too. Darkens only sky and ambient light. |
| Sky reflections | one step a frame | The sky cube is redrawn and prefiltered over about 9 frames instead of one (no hitch every 12 to 30 s). Identical result. |
| Resolution | fast | About 1 s windows. Drops at once when more than 30% over budget, in steps sized to the overrun, quantised to 0.02. |
| Thermal governor | on | Android `getThermalHeadroom`: trims the top render scale to 85–80% as the phone nears throttling, and recovers slowly. |

- **Frame breakdown** (the Lab's first button): fps, CPU ms by group (traffic and people, player, world and sky, HUD and sound, render), GPU ms where the device exposes timestamps (GPU timing button), render scale, upscaler, thermal headroom and the sky step.
- **Android side** (`tools/android/src/.../Main.java`, rebuilt with the SDK at `/opt/android-sdk`): `GCNative.thermalHeadroom()` and `GCNative.setFrameRate(fps)`. The latter picks the lowest same-resolution display mode whose refresh rate is a multiple of the target, so a 60 fps game doesn't judder on a 120 Hz panel.

## v1.0: the presets and heat

Every preset ran well on the phone. Each just got hot: Medium ran at 120 fps flat out, and High ran GTAO, SSR and grass. v1.0 adds **Balanced** between them, and it is what Auto picks on a phone (a computer still gets High):

| Preset | Output | Scene drawn at | Frame rate | What's on |
|---|---|---|---|---|
| Low | 480p | native | up to 120 | no post-processing |
| Medium | 720p | 55–100% | 60, more while cool | v0.99's picture |
| **Balanced** | **1080p** | **50–82%** (≈540–885 lines) | **60, more while cool** | High's sky reflections (48 px cube), tree shadows, fuller streets (180 people, 30 cars), the far shadow level, contact AO, richer bloom; no GTAO, SSR or grass |
| High | 1080p | 55–100% | 60 | everything |

- **"More while cool"** (`boost`): the game starts at 60. After six quiet windows it tries the screen's rate (90 or 120), but only while Android's thermal headroom is under 45%. It drops back to 60, without lowering the resolution, as soon as headroom reaches 60% or the frames can't hold. It doesn't try again until the phone has been cool for three minutes. The display is told the rate each time (`setFrameRate`), so a 120 Hz screen runs at 60 Hz alongside the game.
- **The thermal governor** works on every preset: it trims the top of the render scale to 85–80% as the phone nears throttling.
