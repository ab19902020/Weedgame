# Run the County 1.8.81 dev-48

The full signed Android build uses version code 10888 and package uk.greencounty.county1812. The signing certificate matches dev-47. This snapshot carries forward the dev-47 game, including its earlier vehicle, railway, sport and character updates. It contains the exact runtime bundles and the editable changes to dev-47. The older root source tree is separate.

## Restore the signed installer

In a clean directory, choose either the original dev-31 APK or the original dev-47 APK as the base. Use Python 3.10 or later. No signing key or Android SDK is required for this operation.

```sh
python3 restore.py /path/to/Run-the-County-1.8.80-dev-47.apk
```

The script also accepts Run-the-County-1.8.64-dev-31.apk. It checks the input, copies matching byte ranges from the base, inserts the new signed data and validates the result. Both inputs were tested and produced the same installer. The full installer is distributed separately. Its SHA-256 is

```
e4e1771a5220f11dc4516b35e8e045c6a8de9671432ddd61f44df0bf76d7cd51
```

## Changes

- Nearby traffic uses up to 14 detailed seated drivers in a shared batch with the existing citizen atlas. Drivers turn their heads and move their arms under steering and braking. Impact reaction transitions to a slumped pose on fatal hits. Cabin visibility continues through the handoff to the incident system and the broken window stays clear after extraction within the detailed range. Distant vehicles use simpler geometry. The original citizen source is Citizen NPC Pack 1 Character Lowpoly Mobile by 00amza, Sketchfab, CC BY 4.0. The seated pose adapts the meshes bundled in the game.
- Street pedestrians use a higher share of detailed rigs and textured characters. Changes include garment colour, seam and stripe treatments, a longer close detail range for procedural pedestrians, idle weight shifts and glances.
- The first-person road camera uses wheel clearance, the lower windscreen edge and headroom to set its position and pitch. A cap corrects abnormally high dashboard edges. The fire engine has additional room for its short cab. The rear view and the specialised seats retain their own controls.
- Five stars now call up to nine pursuit cars, with faster initial dispatch, spread out approaches, closer following, more frequent route decisions and earlier roadblocks. Nine search sectors use the last observed heading. The five-star map circle expands from 435 to 525 metres in 30 seconds. The four-star circle is 335 metres.

## Development

Use a clean checkout of this directory, Python 3.11, unzip, Node 24 and the original dev-47 APK. The patch is applied to the runtime bundle. The main inputs are patch81.py, drivers81.js and pursuit81.js.

```sh
bash prep
unzip -p Run-the-County-1.8.80-dev-47.apk assets/www/app.js >base80.js
python3 patch81.py
python3 stage74.py
node test81.cjs
node motion81.cjs
node test80.cjs
node test79.cjs
node place76.cjs
node test78.cjs
node test75.cjs
node test73.cjs
bash regress72
node test74.cjs
```

For a fresh local build use bash build81 with Android build tools on PATH, RTC_PASS supplied securely and a disposable copy of the matching keystore in .key. The script removes that copy on exit. Signing credentials are excluded. make81.py regenerates the recovery data with dev-31, dev-47 and the signed dev-48 files together.

## Checks

camera81.log lists the 47 model projections, using packed vehicle geometry where available. Columns after the name show projected roof, steering rim, windscreen base, dash, limiting edge and a flat road point at 14 m, then estimated near-road cutoff in metres, cluster position and roof clearance in metres. The model assumes a level surface at 70 degrees vertical field of view. Four specialised seats have separate basic bounds checks. Other logs cover steering, driver geometry, collision and glass tests, simulated dispatch, game regression tests, signing and restoration. These are computational tests. Device rendering, real pursuit timing, FPS, heating and installation still need an Android playtest.
