# Hand-off · garage overhaul (for 1.2.6)

Branch `ccr-ab550917-8c9hr1`, one commit on top of `acc59c8d` (1.2.5). **No APK was built and `package.json` is still 1.2.5.** That was the brief: pass the work on. The next agent bumps the version, builds and signs the APK, and checks it on the phone (see *For the next agent*).

## What the user asked for

> When I'm looking at the car there's two pillars either side of the car, they need to be gone so you get full view of the car. Then the paint jobs need improving: the two-tone gradient back to front, top to bottom, the mix doesn't look great. Body kits need their own custom one for each car, and they need to be sprayed the same colour as the car. The rims need improving: go around the web, find custom rims which are really cool, make them available for each car, and make the spray jobs on them better. Make sure the car sits at the right height inside the garage so you can see the neon glow; sometimes the cars are a bit sunken into the ground.

## What changed

### 1 · Pillars gone (`src/garage.js`)
The two-post lift either side of the bay is removed: its posts, its crossbeam, its base plates and its hazard pads. Nothing else stands between the orbit camera and the car.

### 2 · The car sits on the turntable, and the neon shows (`src/garage.js`)
There were two causes of the sunken look:
* **The floor was too low.** The floor was set from the ground height at the plot's centre only. Where the land or a car park's surface rose across the plot, the outside tarmac came up through the epoxy floor, and the car looked sunk into it. At the Reading shop the floor was 13 cm too low.
  * Fix: `_floorLevel(s, y0)` samples `tiles.ground` on a 7 × 7 grid over the building's footprint and takes the highest surface, ignoring anything over 1.2 m up, such as decks. `refreshNear` uses it when it builds the shop. `enter()` levels it again once the ground nearby is fully loaded, and never lowers it.
  * A concrete slab (`'plinth'`) under the floor fills any step at the door.
* **The car didn't stand on the turntable.** It was placed 3.5 cm above the turntable and off its centre.
  * Fix: it now stands on the turntable's top at its centre (`TURNTABLE_Z = 0.7`, `TURNTABLE_TOP = 0.085`; `v.y` is where the tyres touch).
* **Neon:** the floor and turntable materials now add `lightPool(positionWorld)`, so the underglow, which is drawn as light on the world for the nearest two cars, lights the garage floor round the car.

### 3 · Two-tone and gradient paint (`src/carCustom.js`, `carModel.js`, `vehicles.js`, `heroCars.js`)
* **Colour storage:** the slot texture stored colours as **8-bit linear**, so a dark second colour lost nearly all its precision (`0x121316` became 2/255) and fades into it banded and went muddy.
  * Colours are now stored as **sRGB bytes** and decoded in the shader (`srgbToLinear`).
  * The texture is 16 × 4. Its new fourth row holds the car's own paint and kit finish, for body-colour rims. The lip finish is in row 2's alpha.
* **Blending:** the two colours now meet in **OKLab** (`paintMix`), not linear RGB. A red-to-black fade passes through deep red, not brown-grey.
  * `customBodyNodes(...)` returns `mixPaint(base)`.
  * The body, pack and hero-car materials all use it.
* **Gradient shape:**
  * The fades are laid over the car's **own length and height**: `halfL` and `sillY` are new parameters. Before, they ran over a fixed ±1.9 m and down to a fixed 28 cm.
  * They are eased with smootherstep and dithered slightly against banding.
* **Two new styles:** *Diagonal Fade* and *Shadow Fade (Ends)*. The two-tone menu shows a swatch of each style in the car's two colours.

### 4 · Body kits: a signature kit for each car, sprayed to match (`src/bodyKits.js`, `vehicles.js`, `garage.js`)
* **Kit 5, *Signature Kit*.** Each model maps to a family, and a seed from the model's name varies the lip depth, the canard and fin counts, the flare width and the extras within it. Each car has its own design and name (*Signature: DTM Evo Aero*, *Corsa Aero*, *Expedition Pack* and so on). The families:
  * **super:** deep splitter with endplates and dive planes, side blades, a tall 5- or 7-fin diffuser, rear vents, ducktail.
  * **euro:** three-piece lip with corner canards, skirts with an under-blade, a 4-fin diffuser with valances, a ducktail (or a roof wing on a hatch).
  * **jdm:** riveted over-fenders, a strutted splitter with two canards a side, wide skirts, a diffuser, a big roof wing.
  * **offroad:** faceted arch flares, bash plate, rock sliders, bull bar, roof rack with light bar, mud flaps.
  * **van:** lip, low skirts, rear valance, roof spoiler.
* **Three groups of parts.** `buildKit(k, spoiler, kit, model)` now returns `{ aero, body, trim }`, which replaces `{ carbon, paint }`.
* **New option: Body & Aero › Kit & Wing Finish** (`KIT_PAINTS`, saved as `custom.kitPaint`):

  | Finish | Aero parts | Body parts |
  |---|---|---|
  | **Body Colour** (default) | car's paint | car's paint |
  | Carbon Accents | carbon | car's paint |
  | Full Carbon | carbon | carbon |
  | Gloss Black | gloss black | gloss black |
  | Secondary Colour | two-tone colour | two-tone colour |

  Trim (vents, rivets, uprights, sliders, racks, flaps) stays satin black.
* **How the paint matches.** `kitPaintMaterial` runs the same `customBodyNodes` as the body: colour, finish, pearl and two-tone. The kit's parts are built in the body's own frame, so a fade or split runs on across them. There is one small material per customised car, with uniforms for the slot and the paint.
* **Carbon:** carbon parts use a real twill-weave material (`kitCarbonMaterial`), not the flat dark grey from before.

### 5 · Rims (`src/carCustom.js`, `carModel.js`, `vehicles.js`, `heroCars.js`, `garage.js`)
* **12 new designs** (`RIM_STYLES` 17–28, `RIM_DESIGNS` 16–27), after the classics of the aftermarket, from a web search of the most iconic wheels and the 2026 trends (sources below). Generic names, no maker's marks:
  * **Classics:** Lattice Mesh 2-Piece, Race Turbofan, Laced Wire, Muscle 5-Slot, Drag Torque 5, Classic 8-Spoke Rally, Stepped Lip 3-Piece, Forged Race 6.
  * **2026 trends:** Concave Split 10, Floating Spoke 5, Directional Blade 10.
  * **Old school:** Deep Dish Banana 4.
  * Every design is available on every car.
* **Four new shader parameters for each design:**
  * lip width (deep and stepped lips);
  * bolts round a multi-piece lip;
  * slots (holes that run out from the hub);
  * a concave face (shaded deeper into the hub, the spokes' sides falling away).
  * Every rim also gets five lug nuts and a centre cap.
  * The brake disc behind the spokes is darker, so the spoke patterns stand out.
* **New rim finishes** (`WHEEL_PAINTS` 26–37, by `mode`):
  * Machined (bright cut faces over painted pockets): black, gunmetal, red.
  * Body Colour and Two-Tone Colour.
  * Neo Chrome (an oil-slick sweep with the viewing angle).
  * Candy over chrome: red, green.
  * Gold Chrome, Matte Bronze, Hyper Silver, Satin Black.
* **New option: Wheels › Rim Lip** (`RIM_LIPS`, saved as `custom.rimLip`): Matched, Polished, Gloss Black, Gold, Body Colour, Chrome.
* **How the wheel shader finds the car's colours.** `iWheel.w` now packs flags + paint × 4 + the car's customisation slot × 1024, so the wheel shader can read the car's colours and lip finish from the slot texture. Each car registers one slot a frame, shared by the body, the kit and the wheels (`v._cs` / `v._csF`). The hand-made cars (Range Rover) take body-colour and two-tone rims through their own wheel colour uniform.

## Checks run here (software renderer: looks only, no phone timings)
* `npm test`: **437 pass, 0 fail**. New: `tools/test/unit/v126-garage.test.mjs`. Updated:
  * v0.76 test: the lift is now asserted *absent*.
  * v0.80 test: the slot texture is 16 × **4**.
* **WebGPU/WGSL and GLSL validation** (`tools/shadercheck`, extended to build customised cars with signature kits, every kit finish, the new rims and finishes): **253 WGSL modules valid, 0 GLSL programs failing**. The new OKLab, wheel-slot and carbon-weave code was in the captured modules.
* **In-game screenshots** in the Reading garage: BMW M3, Lamborghini, hot hatch, G-Class, van, Range Rover, and a close-up of every new rim. They show:
  * no pillars;
  * a clean floor;
  * cars on the turntable with the neon glowing round them;
  * gradients that run cleanly;
  * kits in the body colour;
  * each rim design and finish.
* **Leaving the garage** puts the car back where it was, as before.

## For the next agent
1. Bump `package.json` to 1.2.6 and build the APK with the usual signing. Never commit the key or cert.
2. On the phone, check:
   * the garage at a few shops, especially any where the ground slopes across the plot;
   * frame rate in the garage with a signature kit, a body-colour kit (one extra material for each customised car) and the new rims;
   * that old saves load: `kitPaint` and `rimLip` default to 0, and colours saved before still read correctly, because only the texture's encoding changed, not the saved hex values.
3. Optional:
   * The Laced Wire rim is busy at a distance, as wire wheels are. If it shimmers on the phone, drop it to 12 spokes (`RIM_DESIGNS[18][0]`).
   * The kit families are in `FAMILY` in `bodyKits.js`. A model not listed gets the euro kit.

## Sources (rim research)
* [Hagerty: the 10 coolest wheels](https://hagerty.com/media/?p=2445) · [Hagerty: 11 of the best-ever wheel designs](https://hagerty.com/media/?p=8474) · [Hagerty: favourite modern wheel designs](https://hagerty.com/media/?p=401321)
* [evo: the greatest alloy wheel designs ever](https://www.evo.co.uk/features/15778/the-greatest-alloy-wheel-designs-ever) · [Hooniverse: the greatest iconic aftermarket wheel](https://www.hooniverse.com/hooniverse-asks-whats-the-greatest-iconic-aftermarket-wheel)
* [Performance Plus: custom wheel trends 2026](https://www.performanceplustire.com/Blog/Automotive-Industry-Trends-Custom-Wheel-Edition-2026) · [Performance Plus: custom wheel design options](https://www.performanceplustire.com/Blog/custom-wheel-design-options) · [Discount Tire: wheel design trends](https://www.discounttire.com/blog/wheel-design-trends)
