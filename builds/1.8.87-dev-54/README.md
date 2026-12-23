# Run the County 1.8.87 dev-54

Built on the exact 1.8.86 dev-53 release (SHA-256 `284b78c4012fd242ae6d74531aba8ebbd9e341b6beef71a1b2eea0366ebfce58`).
Android version code 10894, package `uk.greencounty.county1812`, same signing certificate as dev-53, so it installs as an update.
Only `assets/www/app.js`, `assets/www/worker.js` and the manifest's version fields differ from dev-53.

## Restore the signed installer

The APK is 394 MB, over GitHub's file limit, so this folder holds the difference from dev-53. With the original dev-53 APK:

    python3 restore.py /path/to/Run-the-County-1.8.86-dev-53.apk

It checks the input, rebuilds the signed APK and checks the result (no key or Android SDK needed). SHA-256 of the result:

    889cb9affe53883630c8ab766bdbfdfa9cc6e2cd7de22d8a7291a95e40aa3c0c

## Changes

- **Doors.** One front door on every building. In dev-53, 184 of 260 enterable buildings drew a second front door; all 256 now have
  one. The back doors on houses are gone, so houses are entered from the front only. Four Reading shops are no longer enterable.
- **House fronts.** Better door styles, porches, steps and paths; brick, render and window detail.
- **House interiors.** Light from the real windows and lamps, sun patches on floors, better floors, rugs and furniture, more sensible
  bedrooms and bathrooms, blinds in kitchens and bathrooms. Signs and menus in the seaside hotels, restaurants and homes no longer
  read backwards.
- **Water.** Clear blue sea without the white streaks, softer foam, a splash on diving and surfacing. Underwater: rippling surface
  overhead, light shafts, caustics, coral, kelp and seagrass, dolphins, turtles and a whale. The reef stays out of the lakes.
  Buildings no longer turn cyan after a dive.
- **Formula One.** The steering wheel is joined to the car by a column, with a detailed wheel, dash and mirrors. Wet races have
  spray, reflections and rain lights.
- **Car cabins at night.** The wheel, dash and pillars keep their shape instead of merging into black.
- **Roads.** Kerb-high steps where bridge slabs cross lanes are ramped (58 to 6). Roads that run through a building go through a
  lined archway, and walls that stood in a lane are pulled back to the kerb.

## Checks

Run on a computer, not on a phone.

- Road audit of all 3,730 map tiles: no solid wall or building stands in a lane (3 walls and 1 building before the last pass).
- Building walls drawn in a lane edge: 97, from about 1,948. They are not solid.
- The seven dev-53 regression scripts that report results pass on this build and on dev-53 (`tests/kit-*.log`); the eighth draws
  the football squads, and its picture is identical on both.
- Streets, a house, the sea, underwater and a wet F1 start drawn on WebGPU (software) and WebGL2 without renderer errors.
- APK signature v1, v2 and v3 verified; certificate unchanged.

Drawing cost at the same cameras, medium quality (`tests/cost.sh`):

| Place | dev-53 | dev-54 |
|---|---|---|
| Reading centre | 147 calls, 931k triangles | 138 calls, 801k triangles |
| Hungerford Drive | 230 calls, 1064k triangles | 230 calls, 1091k triangles |
| Estate | 119 calls, 590k triangles | 100 calls, 577k triangles |
| Suburb | 147 calls, 830k triangles | 133 calls, 885k triangles |
| Beach | 125 calls, 435k triangles | 124 calls, 404k triangles |

Building a map tile takes about 5 to 12% longer than dev-53, in the background worker.

## Not checked

- Any Android phone, and real frame rates. The figures above count drawing work; they are not frames per second.
- A full Formula One lap, and the low quality setting.

## Known leftovers

- Six kerb-high lips where roads join at different heights in the source map: Lindisfarne Way (-7857, 245), service roads at
  (-7006, -2709), (-7008, -2695), (5431, -1475) and (-4327, -5740), and the M4 at (11035, -7661). They are drawn only, not solid.
- 29 of the 97 walls above belong to buildings you can enter, which were left alone to keep their rooms and doors lined up.

## Build it again

Python 3.11, Node and the original dev-53 APK, extracted with its `Open-County-53.py`.

    python3 build54.py DEV53_FILES OUT          # applies patches/*.py with src/*.js to app.js and worker.js
    python3 pack54.py DEV53.apk TREE unsigned.apk 1.8.87 10894
    java -cp apksig-8.7.3.jar Sign54.java KEYSTORE unsigned.apk signed.apk
    python3 recovery54.py DEV53.apk signed.apk . # writes layout54.json and signed54.dat

`tests/` holds the road audit, the test page (`rig.cjs`) and the camera scripts. Never commit the signing key.
