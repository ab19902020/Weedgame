# Hand-off · car lamps lined up (work in progress, for 1.3.3)

Branch `ccr-ab550917-8c9hr1`. It was fast-forwarded onto `ccr-c7609a6c-s1b1v0` (1.3.2, which already holds the garage commit), so this work sits on the latest game code. **No game code has changed yet:** this commit adds the audit, a lamp-finding tool and the plan. No APK.

## What the user asked for
> Go over every car and find where the headlights, the brake lights and the reverse lights are, and nail them in properly so they are perfectly matched up. I've got new cars going in which have a brake light strip; that needs to line up as well.

## How lamps work now
* **Glows** (`src/carLights.js`) are camera-facing quads placed from `lampsOf(model, def)`:
  * `def.lamps` comes from `measureLamps` (`src/lampMeasure.js`), measured from a baked car's lamp triangles (part 2).
  * `CALIBRATED_LAMPS` holds fixed positions for `gclass`, `renegade`, `lambo` and `rangerover`.
  * The code-built cars use a layout formula (`carLayout`).
  * Everything is then clamped by `fitLamps` onto `def.kitFit`.
  * There are exactly two sockets a side per kind (`fx/fy/fz`, `rx/ry/rz`, `drl`, `brake`, `indF`, `indR`). There are no arrays and no strips.
* **Lens light on the body:**
  * Baked cars: `packMaterial` in `src/vehicles.js`. A lamp part (2) at the front glows as a headlamp; a red one at the back glows as a tail lamp, brighter on the brakes.
  * Code-built cars: the `vehicleMaterial` regions `inHL`/`inTL`/`revL`/`indR` in `src/carModel.js`.
  * The Range Rover: its own lens masks in `heroCars.js`.

## Audit findings
These come from `tools/vehicles/lamp-table.py --check` and night shots (EQC and 911 confirmed in game).

1. **Light strips don't light.**
   * The Mercedes EQC has a full-width rear bar at x −2.31..−1.89, y 0.98..1.09, z ±0.86. Its texture is dark red (69,14,24 sRGB). The pack shader's red test `step(0.22, t.r)` (linear) misses it, so the bar stays dark.
   * The Porsche 911 bar (y 0.57..0.67, z ±0.80) does light. Its brake glows, though, sit at the corners below it.
   * A strip needs glows along its length, not two at the ends.
2. **Reverse lamps.**
   * The pack shader never lights white rear lenses. Many cars have them: suv2, sedan, wagon, hatch2, coupe2, minivan, pickup, compact, offroad, sport2, bmwx3, bmwm3 and volvos60.
   * The reverse glow is a guess at `rx, ry−0.05, rz·0.6` (`carLights.js`, `if (rev)`), so it lands on bare bumper.
3. **Indicators.**
   * Baked cars: the pack shader doesn't blink amber lenses. The `iState` bits 4, 8 and 16 are only read by the code-built shader.
   * Front amber lenses and side repeaters light steadily as headlamps when the lights are on. Examples: compact, coupe2, 911 (bumper and wing repeaters), volvos60 (mirror repeaters).
4. **`measureLamps` averages different lenses.** On the 911 the round headlamps (y 0.63–0.75) and the bumper lamps (y 0.39–0.47) are both in the "outer" band, so the glow lands between them. The same happens on any car with fog lamps or DRL strips near the front face.
5. **Code-built cars: glows don't match their own shader regions.**
   * Reverse region: the inner 20% of the tail cluster (`revL`). The glow sits at `rz·0.6`, up to 9 cm inboard. On a full-width bar (`tlZ0 ≤ 0.05`) the region is the middle 12 cm, but the glow is at about 0.4 m.
   * Rear indicator region: the outer 18% (`indR`). The glow sits at `rz+0.08`, about 10 cm out.
6. **Painted lamps: no lamp triangles, so nothing lights on the body and only the calibrated glows show.**
   * These cars have no lamp triangles at all: lambo, renegade, gclass, bentley, audir8, vwt1, cashtruck, fire.
   * Searching their whole texture by colour fails wherever the paint is lamp-coloured: the R8 and the fire engine are red, the T1's top is cream. They need hand calibration (see below).
7. **CHMSLs** (high-level brake lights, on the brakes only):
   * bmwx3: x −1.86, y 1.54.
   * mercedeseqc: x −2.28, y 1.07.
   * jaguargt2: x −2.30, y 0.98.
   * bmwm3: inside the rear screen, x −1.23, y 1.32, a dark texture.

   They are currently skipped (|z| < 0.2) or lit as tail lamps all the time.

## The tool: `tools/vehicles/lamp-table.py`
`python3 tools/vehicles/lamp-table.py --check` prints, for every baked car, each lens with its kind, centre and box:

| Kind | Lamp |
|---|---|
| `h` | head |
| `t` | tail or bar |
| `s` | high stop |
| `r` | reverse |
| `i` | indicator |

**How it works:**
1. Sample the lamp triangles every 1.2 cm.
2. Colour each sample from the texture: amber, then red, then white or clear.
3. Group touching samples into lenses (2 cm cells).
4. Fold the lenses to one side; a lens straddling the middle is a bar.

Without `--check` it writes `src/lampTable.js`. That file is not generated or imported yet.

**Results:**
* **Lamp-tagged cars** (carpack ×10, realcars ×4, 911, TT RS, Jaguar GT2, F40): the results are right.
* **Painted cars:** the results are junk. Mark them `painted` and calibrate them by hand.

**Filters still to add:**
* `h` only within 0.75 m of the front end. Further back, amber is a repeater (`i`) and anything else is dropped. Example: the X3's grey side markers came out as `h` at x 1.07.
* `t`/`r` only within 0.75 m of the rear end.
* A centred, high, narrow rear lens is `s`, whatever its colour. Example: the M3's CHMSL came out as `r`.

## Plan (what's left)
1. **Lamp table.**
   * Add the filters above.
   * Hand-calibrate the 8 painted cars in `OVERRIDES` or `CALIBRATED_LAMPS`, from night shots (method below).
   * Generate `src/lampTable.js`.
2. **Lamps data.**
   * `lampsRaw` takes the table first.
   * Turn each kind into arrays of sockets: `{x, y, z, r, w}`, where `w` is a bar's half-length.
   * Keep `fx/fy/fz/rx/ry/rz` for the beams and pools.
   * Code-built cars: work their sockets out from the same `carLayout` numbers the shader uses (inner 20% reverse, outer 18% indicator, bars when `tlZ0 ≤ 0.05`).
3. **Glows** (`carLights.js`):
   * Head: one glow per side, on the biggest `h` lens.
   * Tail and brake: on every `t` lens. A bar gets small glows every ~0.16 m along its length.
   * `s` lenses: on the brakes only.
   * Reverse: on the `r` lenses.
   * Indicators: on the `i` lenses, by side. `ind` 1 is left (mesh −z), 2 is right.
4. **Pack shader** (`packMaterial`):
   * Classify lamp texels with the same colour rules as the tool.
   * Light them by kind:
     * red: tail, plus brake;
     * white at the rear: when reversing (`iState` bit 2);
     * amber: blinking, the side by `positionGeometry.z` sign (bit 4 for z<0, bit 8 for z>0, 16 for hazards);
     * the CHMSL box: on the brakes.
   * Glow in a fixed red or amber scaled by the texel's luminance, so dark-red lenses still glow red.
   * For painted cars, test the calibrated boxes AND the colour.
   * **Careful:** `beacon = step(3.5, part)` treats any part ≥ 4 as a beacon. Make it an exact test if you add part codes.
5. **New cars with brake-light bars.**
   * Bake them with the lamp material tagged as part 2 ("Optics" in `bake-car-pack.py`), then rerun the tool.
   * The bar comes out as a centred `t` lens, which steps 3 and 4 light end to end.
   * Note this in the bake docs.
6. **Verify.**
   * Night shots of every model (rear with brake and reverse, rear three-quarter, front three-quarter, front).
   * Run `npm test` and the shader check (`tools/shadercheck`: run `capture.js`/`glsl.js` with the global playwright).
   * Bump the version and build the APK.

## Night-shot rig (to recreate)
* URL: `?backend=webgl&fixedres=1&quality=low&qa=1&time=23`.
* Teleport to the `garage-reading` site's road point. Hide the other traffic.
* Hold the camera by replacing `GC.perf.fly` with a stub `{active:true, update(){ camera.position/lookAt; hide GC.brothers.actor }, record(){}, progress(){return 0}}`.
* Set up `cal-car` with `GC.swapModel('cal-car', model)`, `parked = true`, then set `lights`, `brake`, `reversing` and `ind` as wanted.
* Clip each screenshot to the car's projected box.
* About 4 s per view under the software renderer.

## Done (v1.3.4)
* `lamp-table.py` has the filters, the painted cars' boxes (`PAINTED`: read off end-on views of each car), per-car
  `OVERRIDES`, points along every wide lens (a bar), and writes `src/lampTable.js` (30 cars, the three Meshy cars too).
  A red lens across the middle counts as a high-level stop lamp only when it sits clear above the tail lamps; at their
  height it's the middle of a light bar (EQC, hypercar).
* The Meshy cars' lamps were re-tagged in `meshycars_blender.py` (per-car lamp bands; the saloon's chrome grille no
  longer lights as a headlamp; the hypercar's whole rear strip is tagged) and re-baked.
* `carLights.js` takes the table first (`lampsFromTable`): tail and brake glows on every tail lens, a bar lit end to
  end by a row of small, drawn-out glows (no separate brake blobs at its corners), the stop lamp on the brakes only,
  reversing lamps and indicators on their own lenses (fallbacks: the tail lamps' inner end / the lenses' outer ends).
* `packMaterial` sorts lamp texels by colour like the tool: dark-red lenses glow red, white rear lenses reverse, amber
  lenses blink by side, the 's' box lights on the brakes only.
* Not done: the code-built cars' sockets (no longer in traffic or the dev menu).
* Baking a new car with a light bar: tag its lamp material as part 2, rerun `lamp-table.py`, and the bar lights end to end.
